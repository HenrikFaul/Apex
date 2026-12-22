/**
 * W10 sáv B egységtesztek (T-W10-03/04/05): üzemanyag, fékhő, sérülés,
 * ERS, DRS. Kapuk: W10-G2 (mérlegek: üzemanyag ±1 g, fékhő-energia 2%),
 * W10-G6 semlegesség (minden szorzó pontosan 1), 7. fejezet egységtesztjei
 * (fakulás küszöbe, sérülés küszöbök + javítás, DRS négy tiltási eset,
 * ERS keretkimerülés).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  BRAKE_THERMAL_PARAMS,
  brakeEnergyBalanceErrorJ,
  brakeFadeScale,
  brakeTorqueScales,
  createBrakeThermalState,
  parseBrakeThermalParams,
  stepBrakeThermal,
} from '../../src/sim/vehicle/brake-thermal';
import {
  DAMAGE_PARAMS,
  DamageChanged,
  REPAIR_ALL,
  applyImpact,
  blankDamageModifiers,
  createDamageState,
  damageModifiers,
  estimateRepairTimeSec,
  parseDamageParams,
  repairDamage,
} from '../../src/sim/vehicle/damage';
import {
  ERS_PARAMS,
  createErsState,
  ersBalanceErrorMJ,
  ersDeployableMJ,
  ersNewLap,
  parseErsParams,
  stepErs,
} from '../../src/sim/vehicle/ers';
import {
  FUEL_PARAMS,
  blankFuelMassEffect,
  createFuelState,
  estimatedLapsRemaining,
  fuelBalanceErrorKg,
  fuelMassEffect,
  parseFuelParams,
  refuel,
  stepFuel,
  type VehicleClassId,
} from '../../src/sim/vehicle/fuel';
import {
  DRS_PARAMS,
  createDrsState,
  drsOnDetectionPoint,
  evaluateDrsAtDetectionPoint,
  parseDrsParams,
  stepDrs,
  type DrsDetectionInput,
} from '../../src/sim/race/drs';

const root = join(__dirname, '..', '..');
const CLASSES: VehicleClassId[] = ['formula', 'gt3', 'hypercar'];

describe('W10 adatfájl: data/vehicle-systems.json egyezik a kódbeli paraméterekkel', () => {
  const data = JSON.parse(readFileSync(join(root, 'data/vehicle-systems.json'), 'utf8')) as {
    fuel: Record<string, unknown>;
    brakeThermal: Record<string, unknown>;
    damage: Record<string, unknown>;
    ers: Record<string, unknown>;
    drs: unknown;
  };

  it('minden szakasz és osztály egyezik, a parse visszaadja ugyanazt', () => {
    for (const cls of CLASSES) {
      expect(data.fuel[cls]).toEqual(FUEL_PARAMS[cls]);
      expect(data.brakeThermal[cls]).toEqual(BRAKE_THERMAL_PARAMS[cls]);
      expect(data.damage[cls]).toEqual(DAMAGE_PARAMS[cls]);
      expect(data.ers[cls]).toEqual(ERS_PARAMS[cls]);
      expect(parseFuelParams(data.fuel[cls])).toEqual(FUEL_PARAMS[cls]);
      expect(parseBrakeThermalParams(data.brakeThermal[cls])).toEqual(BRAKE_THERMAL_PARAMS[cls]);
      expect(parseDamageParams(data.damage[cls])).toEqual(DAMAGE_PARAMS[cls]);
      expect(parseErsParams(data.ers[cls])).toEqual(ERS_PARAMS[cls]);
    }
    expect(data.drs).toEqual(DRS_PARAMS);
    expect(parseDrsParams(data.drs)).toEqual(DRS_PARAMS);
  });

  it('a parse elutasítja a hibás adatot', () => {
    expect(() => parseFuelParams({ tankCapacityKg: -1 })).toThrow();
    expect(() =>
      parseBrakeThermalParams({ ...BRAKE_THERMAL_PARAMS.formula, fadeFullTempC: 800 }),
    ).toThrow();
    expect(() =>
      parseDamageParams({
        ...DAMAGE_PARAMS.formula,
        aeroImpulseThresholdsNs: [7000, 2500, 14000],
      }),
    ).toThrow();
    expect(() => parseErsParams({ ...ERS_PARAMS.formula, enabled: 'igen' })).toThrow();
    expect(() => parseDrsParams({ gapThresholdSec: 99 })).toThrow();
  });
});

describe('T-W10-03 üzemanyag: mérleg, tömeghatás, kifogyás', () => {
  const params = FUEL_PARAMS.formula;

  it('mérleg zárt ±1 g: 1 óra változó teljesítmény + tankolás', () => {
    const state = createFuelState(params, 110);
    const dt = 1 / 60;
    for (let tick = 0; tick < 3600 * 60; tick++) {
      const t = tick * dt;
      // Determinisztikus teljesítményprofil: egyenesben nagy, kanyarban kicsi.
      const powerKw = 320 + 210 * Math.sin(t * 0.11) + 60 * Math.sin(t * 0.53);
      const scale = stepFuel(state, params, { enginePowerKw: powerKw, engineOn: true }, dt);
      expect(scale).toBe(1);
      if (tick === 1800 * 60) {
        const added = refuel(state, params, 25);
        expect(added).toBeGreaterThan(0);
        expect(added).toBeLessThanOrEqual(25);
      }
    }
    const errorKg = fuelBalanceErrorKg(state);
    console.log(
      'fuel balance: consumed kg',
      state.consumedKg.toFixed(3),
      'remaining kg',
      state.fuelKg.toFixed(3),
      'error g',
      (errorKg * 1000).toExponential(2),
    );
    expect(Math.abs(errorKg)).toBeLessThanOrEqual(0.001);
    expect(state.consumedKg).toBeGreaterThan(50);
  });

  it('fogyasztás teljesítményarányos: fajlagos fogyasztás adatként', () => {
    const burnPerHour = (powerKw: number): number => {
      const state = createFuelState(params, 110);
      stepFuel(state, params, { enginePowerKw: powerKw, engineOn: true }, 3600);
      return state.consumedKg;
    };
    // 1 óra: alapjárat + fajlagos * teljesítmény.
    expect(burnPerHour(0)).toBeCloseTo(params.idleConsumptionKgPerHour, 9);
    expect(burnPerHour(400)).toBeCloseTo(
      params.idleConsumptionKgPerHour + params.specificConsumptionKgPerKwh * 400,
      9,
    );
    expect(burnPerHour(400)).toBeGreaterThan(burnPerHour(200));
    // Leállított motor nem fogyaszt.
    const off = createFuelState(params, 50);
    expect(stepFuel(off, params, { enginePowerKw: 400, engineOn: false }, 60)).toBe(1);
    expect(off.fuelKg).toBe(50);
  });

  it('tömeghatás iránya: tele tank nehezebb, CG hátrafelé, első tengely könnyebb', () => {
    const dry = { massKg: 780, cgToFrontAxleM: 1.98, cgHeightM: 0.25, wheelbaseM: 3.6 };
    const full = fuelMassEffect(
      createFuelState(params, 110),
      params,
      dry.massKg,
      dry.cgToFrontAxleM,
      dry.cgHeightM,
      dry.wheelbaseM,
      blankFuelMassEffect(),
    );
    const empty = fuelMassEffect(
      createFuelState(params, 0),
      params,
      dry.massKg,
      dry.cgToFrontAxleM,
      dry.cgHeightM,
      dry.wheelbaseM,
      blankFuelMassEffect(),
    );
    console.log(
      'mass full/empty kg',
      full.totalMassKg,
      empty.totalMassKg,
      'front fraction full/empty',
      full.frontAxleLoadFraction.toFixed(4),
      empty.frontAxleLoadFraction.toFixed(4),
      'cg shift m',
      full.cgShiftBehindDryCgM.toFixed(4),
    );
    expect(full.totalMassKg).toBe(890);
    expect(empty.totalMassKg).toBe(780);
    expect(full.cgShiftBehindDryCgM).toBeGreaterThan(0);
    expect(empty.cgShiftBehindDryCgM).toBe(0);
    expect(full.frontAxleLoadFraction).toBeLessThan(empty.frontAxleLoadFraction);
    // Azonos vonóerő mellett a tele autó gyorsulása kisebb.
    const forceN = 10000;
    expect(forceN / full.totalMassKg).toBeLessThan(forceN / empty.totalMassKg);
    expect(estimatedLapsRemaining(createFuelState(params, 36), 1.8)).toBeCloseTo(20, 9);
  });

  it('kifogyáskor motorleállás jelzés és 0 szorzó; tankolás újraindítja', () => {
    const state = createFuelState(params, 1);
    let scale = 1;
    for (let i = 0; i < 10000 && scale === 1; i++) {
      scale = stepFuel(state, params, { enginePowerKw: 500, engineOn: true }, 0.1);
    }
    expect(state.fuelKg).toBe(0);
    expect(state.engineStarved).toBe(true);
    expect(scale).toBeLessThan(1);
    expect(stepFuel(state, params, { enginePowerKw: 500, engineOn: true }, 0.1)).toBe(0);
    expect(Math.abs(fuelBalanceErrorKg(state))).toBeLessThanOrEqual(0.001);
    // Kapacitáskorlátos tankolás.
    expect(refuel(state, params, 500)).toBe(params.tankCapacityKg);
    expect(state.engineStarved).toBe(false);
    expect(stepFuel(state, params, { enginePowerKw: 500, engineOn: true }, 0.1)).toBe(1);
  });

  it('semleges: consumptionScale = 0 mellett nincs fogyasztás és kifogyás', () => {
    const neutral = { ...params, consumptionScale: 0 };
    const state = createFuelState(neutral, 0);
    expect(stepFuel(state, neutral, { enginePowerKw: 500, engineOn: true }, 3600)).toBe(1);
    expect(state.fuelKg).toBe(0);
    expect(state.engineStarved).toBe(false);
  });
});

describe('T-W10-03 fékhő: energiamérleg és fakulás', () => {
  const params = BRAKE_THERMAL_PARAMS.formula;

  it('energiamérleg 2%-on belül ismételt fékezési ciklusokban', () => {
    const state = createBrakeThermalState(params);
    const dt = 1 / 60;
    let maxTempC = 0;
    for (let cycle = 0; cycle < 40; cycle++) {
      // Fékezés 3,5 s: első tárcsák 200 kW, hátsók 160 kW átlagteljesítmény.
      for (let i = 0; i < 3.5 / dt; i++) {
        stepBrakeThermal(
          state,
          params,
          { brakingPowerW: [200000, 200000, 160000, 160000], speedMps: 55, ambientTempC: 25 },
          dt,
        );
      }
      maxTempC = Math.max(maxTempC, ...state.discTempC);
      // Hűlés 12 s egyenesben, fékezés nélkül.
      for (let i = 0; i < 12 / dt; i++) {
        stepBrakeThermal(
          state,
          params,
          { brakingPowerW: [0, 0, 0, 0], speedMps: 70, ambientTempC: 25 },
          dt,
        );
      }
    }
    const errorJ = brakeEnergyBalanceErrorJ(state, params);
    const relative = Math.abs(errorJ) / state.heatInJ;
    console.log(
      'brake: max disc temp C',
      maxTempC.toFixed(1),
      'final temps C',
      state.discTempC.map((t) => t.toFixed(1)).join('/'),
      'heatIn MJ',
      (state.heatInJ / 1e6).toFixed(2),
      'balance rel err',
      relative.toExponential(2),
    );
    expect(maxTempC).toBeGreaterThan(600);
    expect(relative).toBeLessThan(0.02);
  });

  it('fakulás küszöbe: küszöb alatt pontosan 1, fölötte csökken a minimumig', () => {
    expect(brakeFadeScale(params, 120)).toBe(1);
    expect(brakeFadeScale(params, params.fadeStartTempC)).toBe(1);
    const mid = (params.fadeStartTempC + params.fadeFullTempC) / 2;
    expect(brakeFadeScale(params, mid)).toBeCloseTo((1 + params.fadeMinScale) / 2, 12);
    expect(brakeFadeScale(params, params.fadeFullTempC)).toBe(params.fadeMinScale);
    expect(brakeFadeScale(params, params.fadeFullTempC + 300)).toBe(params.fadeMinScale);
    // Friss (semleges) állapotban minden szorzó 1.
    const scales = brakeTorqueScales(createBrakeThermalState(params), params, [0, 0, 0, 0]);
    expect(scales).toEqual([1, 1, 1, 1]);
  });

  it('hűlés sebességarányos: gyorsabban haladva gyorsabban hűl', () => {
    const cool = (speedMps: number): number => {
      const state = createBrakeThermalState(params);
      state.discTempC = [800, 800, 800, 800];
      state.initialTempC = [800, 800, 800, 800];
      for (let i = 0; i < 600; i++) {
        stepBrakeThermal(
          state,
          params,
          { brakingPowerW: [0, 0, 0, 0], speedMps, ambientTempC: 25 },
          1 / 60,
        );
      }
      return state.discTempC[0];
    };
    const slow = cool(10);
    const fast = cool(80);
    console.log('brake cooling 10s: slow C', slow.toFixed(1), 'fast C', fast.toFixed(1));
    expect(fast).toBeLessThan(slow);
    expect(slow).toBeLessThan(800);
    expect(fast).toBeGreaterThan(25);
  });
});

describe('T-W10-04 sérülés: küszöbök, hatások, javítás', () => {
  const params = DAMAGE_PARAMS.formula;
  const frontal = (impulseNs: number) => ({ localXM: 0, localZM: -2.85, impulseNs, corner: -1 });

  it('semleges: sérülés nélkül minden módosító 1 / 0', () => {
    const mods = damageModifiers(createDamageState(), params, blankDamageModifiers());
    expect(mods.downforceScale).toBe(1);
    expect(mods.dragScale).toBe(1);
    expect(mods.enginePowerScale).toBe(1);
    expect(mods.cornerGripScales).toEqual([1, 1, 1, 1]);
    expect(mods.steerOffsetRad).toBe(0);
  });

  it('aero küszöbök frontális ütésnél; szint csak nőhet', () => {
    const state = createDamageState();
    expect(applyImpact(state, params, frontal(2000))).toBe(0);
    expect(state.aero).toBe(0);
    expect(applyImpact(state, params, frontal(2500)) & DamageChanged.Aero).not.toBe(0);
    expect(state.aero).toBe(1);
    applyImpact(state, params, frontal(7000));
    expect(state.aero).toBe(2);
    applyImpact(state, params, frontal(14000));
    expect(state.aero).toBe(3);
    // Kisebb ismételt ütés nem csökkenti és nem is halmozódik túl.
    applyImpact(state, params, frontal(3000));
    expect(state.aero).toBe(3);
  });

  it('motor csak erős frontális ütésnél sérül; hátulról nem', () => {
    const front = createDamageState();
    applyImpact(front, params, frontal(9000));
    expect(front.engine).toBe(1);
    applyImpact(front, params, frontal(26000));
    expect(front.engine).toBe(3);
    const rear = createDamageState();
    applyImpact(rear, params, { localXM: 0, localZM: 2.85, impulseNs: 30000, corner: -1 });
    expect(rear.aero).toBe(3);
    expect(rear.engine).toBe(0);
  });

  it('oldalütés: futómű, érintett sarok, összetartás-elállítódás előjellel', () => {
    const state = createDamageState();
    const changed = applyImpact(state, params, {
      localXM: 1,
      localZM: 0.3,
      impulseNs: 5500,
      corner: -1,
    });
    expect(changed & DamageChanged.Suspension).not.toBe(0);
    expect(state.suspension).toBe(2);
    expect(state.suspensionCorner).toBe(3); // jobb hátsó
    expect(state.toeOffsetRad).toBeCloseTo(0.009, 12);
    const mods = damageModifiers(state, params, blankDamageModifiers());
    expect(mods.cornerGripScales).toEqual([1, 1, 1, 0.9]);
    expect(mods.steerOffsetRad).toBeCloseTo(0.009, 12);

    const left = createDamageState();
    applyImpact(left, params, { localXM: -1, localZM: -0.5, impulseNs: 2000, corner: -1 });
    expect(left.suspension).toBe(1);
    expect(left.suspensionCorner).toBe(0); // bal első
    expect(left.toeOffsetRad).toBeCloseTo(-0.004, 12);
  });

  it('80 km/h falérintés: aero-hatás a végsebességre, javítás helyreállít', () => {
    const state = createDamageState();
    // 780 kg, 80 km/h sebességváltozás frontálisan.
    const impulseNs = 780 * (80 / 3.6);
    applyImpact(state, params, frontal(impulseNs));
    const mods = damageModifiers(state, params, blankDamageModifiers());
    // Végsebesség-arány: v ~ (P / CdA)^(1/3).
    const aeroOnlyRatio = Math.cbrt(1 / mods.dragScale);
    const combinedRatio = Math.cbrt(mods.enginePowerScale / mods.dragScale);
    console.log(
      '80 km/h wall: impulse Ns',
      impulseNs.toFixed(0),
      'aero level',
      state.aero,
      'engine level',
      state.engine,
      'dragScale',
      mods.dragScale,
      'downforceScale',
      mods.downforceScale,
      'top speed ratio aero-only',
      aeroOnlyRatio.toFixed(4),
      'combined',
      combinedRatio.toFixed(4),
    );
    expect(state.aero).toBe(3);
    expect(mods.dragScale).toBeGreaterThan(1.1);
    expect(mods.downforceScale).toBeLessThan(0.8);
    expect(aeroOnlyRatio).toBeLessThan(0.97);
    expect(aeroOnlyRatio).toBeGreaterThan(0.9);
    expect(combinedRatio).toBeLessThan(aeroOnlyRatio);

    const costSec = repairDamage(state, params, REPAIR_ALL);
    expect(costSec).toBeGreaterThan(0);
    const restored = damageModifiers(state, params, blankDamageModifiers());
    expect(restored.downforceScale).toBe(1);
    expect(restored.dragScale).toBe(1);
    expect(restored.enginePowerScale).toBe(1);
    expect(restored.cornerGripScales).toEqual([1, 1, 1, 1]);
    expect(restored.steerOffsetRad).toBe(0);
  });

  it('javítás időköltsége részrendszerenként és szintenként; részleges javítás', () => {
    const state = createDamageState();
    state.aero = 3;
    state.suspension = 2;
    state.suspensionCorner = 1;
    state.toeOffsetRad = 0.009;
    state.engine = 2;
    expect(estimateRepairTimeSec(state, params, REPAIR_ALL)).toBe(3 * 6 + 2 * 9 + 2 * 14);
    const cost = repairDamage(state, params, { aero: true, suspension: false, engine: false });
    expect(cost).toBe(18);
    expect(state.aero).toBe(0);
    expect(state.suspension).toBe(2);
    expect(state.engine).toBe(2);
  });

  it('szabálycsomag-skála: 0 = kikapcsolva, 0,5 = csökkentett', () => {
    const off = createDamageState();
    expect(applyImpact(off, { ...params, damageScale: 0 }, frontal(30000))).toBe(0);
    expect(off.aero).toBe(0);
    const reduced = createDamageState();
    applyImpact(reduced, { ...params, damageScale: 0.5 }, frontal(14000));
    expect(reduced.aero).toBe(2); // 14000 * 0,5 = 7000 -> 2. szint
  });
});

describe('T-W10-05 ERS: keret, visszatöltés, hypercar sebességküszöb', () => {
  it('körönkénti keret kimerülése; új körben újra kiadható', () => {
    // Nagyobb akkumulátor, hogy a körkeret fogyjon el előbb, ne a töltöttség.
    const params = { ...ERS_PARAMS.formula, batteryCapacityMJ: 8 };
    const state = createErsState(params);
    let lastPowerKw = -1;
    for (let i = 0; i < 1000 && lastPowerKw !== 0; i++) {
      lastPowerKw = stepErs(
        state,
        params,
        { deployRequest01: 1, brakingPowerKw: 0, speedMps: 60 },
        0.1,
      );
    }
    console.log(
      'ERS lap budget: deployed MJ',
      state.deployedThisLapMJ.toFixed(3),
      'soc MJ',
      state.socMJ.toFixed(3),
    );
    expect(state.deployedThisLapMJ).toBeCloseTo(params.lapDeployLimitMJ, 9);
    expect(state.socMJ).toBeGreaterThan(0);
    expect(ersDeployableMJ(state, params)).toBe(0);
    ersNewLap(state);
    expect(
      stepErs(state, params, { deployRequest01: 1, brakingPowerKw: 0, speedMps: 60 }, 0.1),
    ).toBe(params.maxDeployPowerKw);
  });

  it('visszatöltés fékezéskor hatásfokkal és teljesítménnyel korlátozva', () => {
    const params = ERS_PARAMS.formula;
    const state = createErsState(params);
    // Előbb leadunk 1 s-ot teljes teljesítménnyel.
    stepErs(state, params, { deployRequest01: 1, brakingPowerKw: 0, speedMps: 60 }, 1);
    const socAfterDeploy = state.socMJ;
    expect(socAfterDeploy).toBeCloseTo(4 - 0.16, 9);
    // Fékezés 200 kW: min(120, 0,85*200) = 120 kW tölt vissza.
    stepErs(state, params, { deployRequest01: 0, brakingPowerKw: 200, speedMps: 40 }, 1);
    expect(state.lastHarvestPowerKw).toBe(120);
    expect(state.socMJ).toBeCloseTo(socAfterDeploy + 0.12, 9);
    // Tele akkumulátor nem tölt túl.
    const full = createErsState(params);
    stepErs(full, params, { deployRequest01: 0, brakingPowerKw: 500, speedMps: 40 }, 10);
    expect(full.socMJ).toBe(params.batteryCapacityMJ);
    expect(Math.abs(ersBalanceErrorMJ(state))).toBeLessThan(1e-9);
  });

  it('hypercar csak 120 km/h fölött ad nyomatékot', () => {
    const params = ERS_PARAMS.hypercar;
    const state = createErsState(params);
    const at = (kmh: number): number =>
      stepErs(state, params, { deployRequest01: 1, brakingPowerKw: 0, speedMps: kmh / 3.6 }, 0.1);
    expect(at(119)).toBe(0);
    expect(at(120)).toBe(0);
    expect(at(121)).toBe(params.maxDeployPowerKw);
    expect(at(300)).toBe(params.maxDeployPowerKw);
  });

  it('semleges: kérés nélkül 0 kW; GT3-ban nincs ERS', () => {
    const formula = createErsState(ERS_PARAMS.formula);
    expect(
      stepErs(
        formula,
        ERS_PARAMS.formula,
        { deployRequest01: 0, brakingPowerKw: 0, speedMps: 80 },
        1,
      ),
    ).toBe(0);
    expect(formula.socMJ).toBe(ERS_PARAMS.formula.batteryCapacityMJ);
    const gt3 = createErsState(ERS_PARAMS.gt3);
    expect(
      stepErs(gt3, ERS_PARAMS.gt3, { deployRequest01: 1, brakingPowerKw: 300, speedMps: 80 }, 1),
    ).toBe(0);
    expect(gt3.socMJ).toBe(0);
  });
});

describe('T-W10-05 DRS: engedélyezés, négy tiltási eset, fékezésre zárás', () => {
  const allowedInput: DrsDetectionInput = {
    gapToCarAheadSec: 0.8,
    lapNumber: 5,
    yellowFlag: false,
    trackWetness01: 0,
  };

  it('1,0 s feltétel: határon engedélyezett, fölötte tiltva', () => {
    expect(evaluateDrsAtDetectionPoint(DRS_PARAMS, allowedInput).allowed).toBe(true);
    expect(
      evaluateDrsAtDetectionPoint(DRS_PARAMS, { ...allowedInput, gapToCarAheadSec: 1 }).allowed,
    ).toBe(true);
    const over = evaluateDrsAtDetectionPoint(DRS_PARAMS, {
      ...allowedInput,
      gapToCarAheadSec: 1.000001,
    });
    expect(over.allowed).toBe(false);
    expect(over.reason).toContain('1,0 s');
    const leader = evaluateDrsAtDetectionPoint(DRS_PARAMS, {
      ...allowedInput,
      gapToCarAheadSec: null,
    });
    expect(leader.allowed).toBe(false);
  });

  it('négy tiltási eset indoklással: első két kör, sárga, nedves, távolság', () => {
    const lap1 = evaluateDrsAtDetectionPoint(DRS_PARAMS, { ...allowedInput, lapNumber: 1 });
    const lap2 = evaluateDrsAtDetectionPoint(DRS_PARAMS, { ...allowedInput, lapNumber: 2 });
    const lap3 = evaluateDrsAtDetectionPoint(DRS_PARAMS, { ...allowedInput, lapNumber: 3 });
    expect(lap1.allowed).toBe(false);
    expect(lap2.allowed).toBe(false);
    expect(lap2.reason).toContain('első két kör');
    expect(lap3.allowed).toBe(true);

    const yellow = evaluateDrsAtDetectionPoint(DRS_PARAMS, { ...allowedInput, yellowFlag: true });
    expect(yellow.allowed).toBe(false);
    expect(yellow.reason).toContain('sárga zászló');

    const wet = evaluateDrsAtDetectionPoint(DRS_PARAMS, {
      ...allowedInput,
      trackWetness01: 0.5,
    });
    expect(wet.allowed).toBe(false);
    expect(wet.reason).toContain('nedves');
    // A nedvességküszöbön még száraz számít.
    expect(
      evaluateDrsAtDetectionPoint(DRS_PARAMS, {
        ...allowedInput,
        trackWetness01: DRS_PARAMS.wetnessThreshold01,
      }).allowed,
    ).toBe(true);
  });

  it('nyitás csak jogosultsággal, kéréssel, zónában; fékezésre zár', () => {
    const state = createDrsState();
    // Érzékelőponti döntés nélkül nem nyílik.
    expect(stepDrs(state, { driverRequest: true, braking: false, inActivationZone: true })).toBe(
      false,
    );
    const decision = drsOnDetectionPoint(state, DRS_PARAMS, allowedInput);
    expect(decision.allowed).toBe(true);
    expect(state.reason).toBe('DRS engedélyezve');
    // Zónán kívül és kérés nélkül zárva marad.
    expect(stepDrs(state, { driverRequest: true, braking: false, inActivationZone: false })).toBe(
      false,
    );
    expect(stepDrs(state, { driverRequest: false, braking: false, inActivationZone: true })).toBe(
      false,
    );
    // Zónában kérésre nyílik.
    expect(stepDrs(state, { driverRequest: true, braking: false, inActivationZone: true })).toBe(
      true,
    );
    // Fékezésre azonnal zár.
    expect(stepDrs(state, { driverRequest: true, braking: true, inActivationZone: true })).toBe(
      false,
    );
    // Új érzékelőponti tiltás elveszi a jogosultságot.
    stepDrs(state, { driverRequest: true, braking: false, inActivationZone: true });
    expect(state.open).toBe(true);
    drsOnDetectionPoint(state, DRS_PARAMS, { ...allowedInput, yellowFlag: true });
    expect(state.eligible).toBe(false);
    expect(state.open).toBe(false);
    expect(state.reason).toContain('sárga zászló');
  });
});

describe('W10-G6 semlegesség: minden szorzó pontosan 1', () => {
  it('friss állapotokban üzemanyag-, fék-, sérülés-szorzó 1, ERS/DRS zárt', () => {
    for (const cls of CLASSES) {
      const fuel = createFuelState(FUEL_PARAMS[cls], FUEL_PARAMS[cls].tankCapacityKg);
      expect(stepFuel(fuel, FUEL_PARAMS[cls], { enginePowerKw: 0, engineOn: false }, 1)).toBe(1);
      const scales = brakeTorqueScales(
        createBrakeThermalState(BRAKE_THERMAL_PARAMS[cls]),
        BRAKE_THERMAL_PARAMS[cls],
        [0, 0, 0, 0],
      );
      expect(scales).toEqual([1, 1, 1, 1]);
      const mods = damageModifiers(createDamageState(), DAMAGE_PARAMS[cls], blankDamageModifiers());
      expect(mods.downforceScale).toBe(1);
      expect(mods.dragScale).toBe(1);
      expect(mods.enginePowerScale).toBe(1);
      expect(mods.cornerGripScales).toEqual([1, 1, 1, 1]);
      expect(mods.steerOffsetRad).toBe(0);
      const ers = createErsState(ERS_PARAMS[cls]);
      expect(
        stepErs(ers, ERS_PARAMS[cls], { deployRequest01: 0, brakingPowerKw: 0, speedMps: 50 }, 1),
      ).toBe(0);
    }
    expect(createDrsState().open).toBe(false);
  });
});
