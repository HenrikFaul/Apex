/**
 * W10 gumi ho- es kopasmodell tesztek (T-W10-01/02, W10 7. fejezet):
 * allandosult homerseklet, felmelegedes csuszasnal, hules
 * idoallandoja, haranggorbe szimmetria + also korlat, kopas
 * monotonitas + szakadek helye, semleges szorzo = 1, fuzz nagy
 * csuszasra (a homerseklet korlatos marad).
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { Prng } from '../../src/core/prng';
import {
  COMPOUND_IDS,
  DEFAULT_COMPOUND_DATA,
  isCompoundId,
  parseCompoundData,
} from '../../src/sim/tire/compounds';
import type { CompoundParams } from '../../src/sim/tire/compounds';
import {
  airCoolingWPerK,
  createTireThermalState,
  resetTireThermalState,
  steadyStateTempsC,
  stepTireThermal,
  thermalGripMultiplier,
  tireHeatInputW,
} from '../../src/sim/tire/thermal';
import type { TireThermalState } from '../../src/sim/tire/thermal';
import {
  stepTireThermalWear,
  stepTireWear,
  tireGripMultiplier,
  wearGripMultiplier,
  wearHeatFactor,
  wearSettingScale,
} from '../../src/sim/tire/wear';

const data = DEFAULT_COMPOUND_DATA;
const th = data.thermal;
const wearParams = data.wear;
const soft = data.compounds.soft;
const medium = data.compounds.medium;
const hard = data.compounds.hard;

/** Referencia-allapot: 4 km-es kor atlagos terhelese kerekenkent. */
const REF = { slipPowerW: 4000, normalForceN: 3500, speedMps: 45, ambientTempC: 25 };

function runThermal(
  state: TireThermalState,
  seconds: number,
  slipPowerW: number,
  normalForceN: number,
  speedMps: number,
  ambientTempC: number,
  dtSec = 1 / 60,
): void {
  const steps = Math.round(seconds / dtSec);
  for (let i = 0; i < steps; i++) {
    stepTireThermal(state, th, slipPowerW, normalForceN, speedMps, ambientTempC, dtSec);
  }
}

describe('keverek-adatok (W10 4.3)', () => {
  const rawJson = JSON.parse(
    readFileSync(join(process.cwd(), 'data/tires/compounds.json'), 'utf8'),
  ) as unknown;

  it('a data/tires/compounds.json a beepitett alapertelmezessel egyezik', () => {
    expect(parseCompoundData(rawJson)).toEqual(DEFAULT_COMPOUND_DATA);
  });

  it('a W10 4.3 tabla ertekei: optimum, alaptapadas, szakadek', () => {
    const expected: Record<string, [number, number, number]> = {
      soft: [100, 1.015, 0.7],
      medium: [105, 1.0, 0.75],
      hard: [110, 0.985, 0.8],
      inter: [75, 1.0, 0.75],
      wet: [60, 1.0, 0.75],
    };
    for (const id of COMPOUND_IDS) {
      const c = data.compounds[id];
      const [optimum, baseGrip, cliff] = expected[id] as [number, number, number];
      expect(c.optimumTempC).toBe(optimum);
      expect(c.baseGripScale).toBe(baseGrip);
      expect(c.cliffAt).toBe(cliff);
    }
  });

  it('tempo- es elettartam-sorrend: lagy gyorsabb, de hamarabb kopik', () => {
    expect(soft.baseGripScale).toBeGreaterThan(medium.baseGripScale);
    expect(medium.baseGripScale).toBeGreaterThan(hard.baseGripScale);
    expect(soft.wearRatePerMJ).toBeGreaterThan(medium.wearRatePerMJ);
    expect(medium.wearRatePerMJ).toBeGreaterThan(hard.wearRatePerMJ);
    expect(soft.designLifeLaps4km).toBeLessThan(medium.designLifeLaps4km);
    expect(medium.designLifeLaps4km).toBeLessThan(hard.designLifeLaps4km);
  });

  it('referencia-koron a szakadek a tervezett elettartamnal erkezik', () => {
    // 4 km, 90 s, atlag 4000 W csuszasi teljesitmeny, optimum homerseklet.
    for (const id of COMPOUND_IDS) {
      const compound = data.compounds[id];
      const state = createTireThermalState(compound.optimumTempC);
      stepTireWear(state, compound, wearParams, REF.slipPowerW, 1, 90);
      const lapsToCliff = compound.cliffAt / state.wear;
      expect(Math.abs(lapsToCliff / compound.designLifeLaps4km - 1)).toBeLessThan(0.01);
    }
    // Nagysagrend koronkent: lagy ~5,8%, kozepes ~3,8%, kemeny ~2,5%.
    const perLap = (compound: CompoundParams): number => {
      const state = createTireThermalState(compound.optimumTempC);
      stepTireWear(state, compound, wearParams, REF.slipPowerW, 1, 90);
      return state.wear;
    };
    expect(perLap(soft)).toBeCloseTo(0.0583, 3);
    expect(perLap(medium)).toBeCloseTo(0.0375, 3);
    expect(perLap(hard)).toBeCloseTo(0.025, 3);
  });

  it('isCompoundId csak az ot kevereket fogadja el', () => {
    for (const id of COMPOUND_IDS) expect(isCompoundId(id)).toBe(true);
    expect(isCompoundId('supersoft')).toBe(false);
    expect(isCompoundId(42)).toBe(false);
    expect(isCompoundId(undefined)).toBe(false);
  });

  it('a parser elutasitja a hibas adatot', () => {
    type Mutable = {
      compounds: Array<Record<string, unknown>>;
      thermal: Record<string, unknown>;
      wear: Record<string, unknown>;
    };
    const mutated = (fn: (root: Mutable) => void): unknown => {
      const root = structuredClone(rawJson) as Mutable;
      fn(root);
      return root;
    };
    expect(() => parseCompoundData(null)).toThrow();
    expect(() => parseCompoundData(mutated((r) => (r.compounds = [])))).toThrow();
    expect(() => parseCompoundData(mutated((r) => r.compounds.splice(0, 1)))).toThrow(); // hianyzo keverek
    expect(() =>
      parseCompoundData(mutated((r) => r.compounds.push({ ...r.compounds[0] }))),
    ).toThrow(); // duplikalt id
    expect(() =>
      parseCompoundData(mutated((r) => ((r.compounds[0] as Record<string, unknown>)['id'] = 'x'))),
    ).toThrow(); // ismeretlen id
    expect(() =>
      parseCompoundData(
        mutated((r) => ((r.compounds[0] as Record<string, unknown>)['cliffAt'] = 1)),
      ),
    ).toThrow(); // szakadek nem lehet 1
    expect(() =>
      parseCompoundData(
        mutated((r) => ((r.compounds[0] as Record<string, unknown>)['windowC'] = 0)),
      ),
    ).toThrow();
    expect(() =>
      parseCompoundData(mutated((r) => (r.thermal['surfaceHeatCapacityJPerK'] = 0))),
    ).toThrow();
    expect(() =>
      parseCompoundData(mutated((r) => (r.thermal['slipHeatFraction'] = 1.5))),
    ).toThrow();
    expect(() =>
      parseCompoundData(
        mutated((r) => {
          r.thermal['minTempC'] = 100;
          r.thermal['maxTempC'] = 50;
        }),
      ),
    ).toThrow();
    expect(() => parseCompoundData(mutated((r) => (r.wear['overheatFactorMax'] = 0.5)))).toThrow();
    expect(() =>
      parseCompoundData(
        mutated((r) => ((r.compounds[0] as Record<string, unknown>)['sourceNote'] = '')),
      ),
    ).toThrow();
  });
});

describe('gumi-homodell (W10 4.2)', () => {
  it('allandosult homerseklet: a szimulacio az analitikus ertekhez tart', () => {
    const out = { surfaceTempC: 0, carcassTempC: 0 };
    steadyStateTempsC(th, REF.slipPowerW, REF.normalForceN, REF.speedMps, REF.ambientTempC, out);
    // Referencia-terhelesen a futofelulet a kozepes optimuma korul all be.
    expect(out.surfaceTempC).toBeGreaterThan(100);
    expect(out.surfaceTempC).toBeLessThan(108);
    expect(out.carcassTempC).toBeLessThan(out.surfaceTempC);
    expect(out.carcassTempC).toBeGreaterThan(REF.ambientTempC);

    const state = createTireThermalState(REF.ambientTempC);
    runThermal(state, 3600, REF.slipPowerW, REF.normalForceN, REF.speedMps, REF.ambientTempC, 1);
    expect(Math.abs(state.surfaceTempC - out.surfaceTempC)).toBeLessThan(0.2);
    expect(Math.abs(state.carcassTempC - out.carcassTempC)).toBeLessThan(0.2);
  });

  it('bemenet nelkul az allandosult homerseklet a kornyezeti', () => {
    const out = { surfaceTempC: 0, carcassTempC: 0 };
    steadyStateTempsC(th, 0, 0, 0, 25, out);
    expect(out.surfaceTempC).toBe(25);
    expect(out.carcassTempC).toBe(25);
    const state = createTireThermalState(-20);
    runThermal(state, 600, 0, 0, 0, -20, 1);
    expect(state.surfaceTempC).toBe(-20);
    expect(state.carcassTempC).toBe(-20);
  });

  it('hules nelkuli parameterekkel sincs osztas nullaval', () => {
    const noCooling = {
      ...th,
      airCoolingBaseWPerK: 0,
      airCoolingPerSpeedWPerKPerMps: 0,
      carcassCoolingWPerK: 0,
    };
    const out = { surfaceTempC: 0, carcassTempC: 0 };
    steadyStateTempsC(noCooling, REF.slipPowerW, REF.normalForceN, REF.speedMps, 25, out);
    expect(out.surfaceTempC).toBe(25);
  });

  it('felmelegedes csuszasnal: monoton, 1-2 kor alatt kozel az optimumhoz', () => {
    const state = createTireThermalState(REF.ambientTempC);
    const marks: number[] = [];
    for (const seconds of [10, 20, 30, 60, 90]) {
      runThermal(state, seconds, REF.slipPowerW, REF.normalForceN, REF.speedMps, REF.ambientTempC);
      marks.push(state.surfaceTempC);
    }
    // 10, 30, 60, 120, 210 s kumulalt ido
    for (let i = 1; i < marks.length; i++) {
      expect(marks[i] as number).toBeGreaterThan(marks[i - 1] as number);
    }
    expect(state.surfaceTempC).toBeGreaterThan(85);
    expect(thermalGripMultiplier(state.surfaceTempC, medium, th)).toBeGreaterThan(0.98);
    // A karkasz lassabban melegszik, mint a futofelulet.
    expect(state.carcassTempC).toBeLessThan(state.surfaceTempC);
    expect(state.carcassTempC).toBeGreaterThan(REF.ambientTempC);
  });

  it('nagyobb csuszas magasabb homersekletet ad; a hobevitel keplete', () => {
    const calm = createTireThermalState(25);
    const sliding = createTireThermalState(25);
    runThermal(calm, 120, 0, REF.normalForceN, REF.speedMps, 25);
    runThermal(sliding, 120, 8000, REF.normalForceN, REF.speedMps, 25);
    expect(sliding.surfaceTempC).toBeGreaterThan(calm.surfaceTempC + 30);
    // Csak gordulesbol is melegszik, de joval kevesbe.
    expect(calm.surfaceTempC).toBeGreaterThan(25);
    expect(calm.surfaceTempC).toBeLessThan(50);

    expect(tireHeatInputW(th, 4000, 3500, 45)).toBeCloseTo(
      th.slipHeatFraction * 4000 + th.rollingHeatCoeff * 3500 * 45,
      9,
    );
    // Levegoben levo kerek (negativ Fz): nincs gordulesi hobevitel.
    expect(tireHeatInputW(th, 0, -500, 45)).toBe(0);
    // A hules a sebesseggel no, allo helyzetben az alap-ertek.
    expect(airCoolingWPerK(th, 0)).toBe(th.airCoolingBaseWPerK);
    expect(airCoolingWPerK(th, 50)).toBeGreaterThan(airCoolingWPerK(th, 10));
    expect(airCoolingWPerK(th, -50)).toBe(airCoolingWPerK(th, 50));
  });

  it('hules: sebesseggel gyorsabb, kornyezet ala nem megy', () => {
    const after60 = (speedMps: number): number => {
      const state = createTireThermalState(110);
      runThermal(state, 60, 0, 0, speedMps, 25, 0.1);
      return state.surfaceTempC;
    };
    expect(after60(70)).toBeLessThan(after60(40));
    expect(after60(40)).toBeLessThan(after60(10));
    expect(after60(10)).toBeLessThan(after60(0));
    expect(after60(0)).toBeLessThan(110);

    const state = createTireThermalState(110);
    runThermal(state, 3600, 0, 0, 50, 25, 1);
    expect(state.surfaceTempC).toBeGreaterThanOrEqual(25);
    expect(state.surfaceTempC).toBeLessThan(25.1);
    expect(state.carcassTempC).toBeGreaterThanOrEqual(25);
  });

  it('a hules idoallandoja a ketcsomopontos rendszer lassu sajaterteke', () => {
    const speedMps = 40;
    const h = airCoolingWPerK(th, speedMps);
    const kv = th.conductionWPerK;
    const a11 = -(h + kv) / th.surfaceHeatCapacityJPerK;
    const a12 = kv / th.surfaceHeatCapacityJPerK;
    const a21 = kv / th.carcassHeatCapacityJPerK;
    const a22 = -(kv + th.carcassCoolingWPerK) / th.carcassHeatCapacityJPerK;
    const trace = a11 + a22;
    const det = a11 * a22 - a12 * a21;
    const lambdaSlow = (trace + Math.sqrt(trace * trace - 4 * det)) / 2;
    expect(lambdaSlow).toBeLessThan(0);
    const tauSec = -1 / lambdaSlow;
    expect(tauSec).toBeGreaterThan(60);
    expect(tauSec).toBeLessThan(600);

    const state = createTireThermalState(110);
    let excess600 = 0;
    for (let t = 0; t < 900; t += 0.5) {
      stepTireThermal(state, th, 0, 0, speedMps, 25, 0.5);
      if (Math.abs(t + 0.5 - 600) < 0.01) excess600 = state.surfaceTempC - 25;
    }
    const measuredSlope = Math.log((state.surfaceTempC - 25) / excess600) / 300;
    expect(Math.abs(measuredSlope / lambdaSlow - 1)).toBeLessThan(0.03);
  });

  it('haranggorbe: optimumon 1, szimmetrikus, also korlat 0,75', () => {
    expect(thermalGripMultiplier(medium.optimumTempC, medium, th)).toBe(1);
    for (const d of [5, 10, 25, 40]) {
      expect(thermalGripMultiplier(medium.optimumTempC + d, medium, th)).toBe(
        thermalGripMultiplier(medium.optimumTempC - d, medium, th),
      );
    }
    expect(thermalGripMultiplier(th.minTempC, medium, th)).toBe(0.75);
    expect(thermalGripMultiplier(th.maxTempC, medium, th)).toBe(0.75);
    // Az optimumtol tavolodva monoton csokken.
    let prev = 1;
    for (const d of [10, 20, 30, 40, 50]) {
      const mu = thermalGripMultiplier(medium.optimumTempC + d, medium, th);
      expect(mu).toBeLessThan(prev);
      prev = mu;
    }
    // A lagy keverek ablaka szukebb, a kemenye szelesebb.
    const d = 30;
    expect(thermalGripMultiplier(soft.optimumTempC + d, soft, th)).toBeLessThan(
      thermalGripMultiplier(hard.optimumTempC + d, hard, th),
    );
  });

  it('ervenytelen bemenet hibat dob', () => {
    const state = createTireThermalState(25);
    expect(() => stepTireThermal(state, th, 0, 0, 0, 25, 0)).toThrow();
    expect(() => stepTireThermal(state, th, 0, 0, 0, 25, -1)).toThrow();
    expect(() => stepTireThermal(state, th, 0, 0, 0, 25, Number.NaN)).toThrow();
    expect(() => stepTireThermal(state, th, 0, 0, 0, 25, 11)).toThrow();
    expect(() => stepTireThermal(state, th, -1, 0, 0, 25, 0.01)).toThrow();
    expect(() => stepTireThermal(state, th, Number.NaN, 0, 0, 25, 0.01)).toThrow();
    expect(() => stepTireThermal(state, th, 0, 0, 0, Number.NaN, 0.01)).toThrow();
  });

  it('reset: kerekcsere utan friss allapot ugyanabban az objektumban', () => {
    const state = createTireThermalState(25);
    state.surfaceTempC = 130;
    state.carcassTempC = 120;
    state.wear = 0.8;
    resetTireThermalState(state, 30);
    expect(state).toEqual({ surfaceTempC: 30, carcassTempC: 30, wear: 0 });
  });
});

describe('gumi-kopasmodell (W10 4.3)', () => {
  it('kopas monoton no es 1-nel megall (seedelt sorozat)', () => {
    const prng = new Prng(20261222);
    const state = createTireThermalState(medium.optimumTempC);
    let prev = 0;
    for (let i = 0; i < 50000; i++) {
      const slipPowerW = prng.nextRange(0, 60000);
      stepTireWear(state, medium, wearParams, slipPowerW, 2, 1 / 240);
      expect(state.wear).toBeGreaterThanOrEqual(prev);
      expect(state.wear).toBeLessThanOrEqual(1);
      prev = state.wear;
    }
    expect(state.wear).toBe(1);
  });

  it('kikapcsolt kopas es nulla csuszas nem koptat', () => {
    const state = createTireThermalState(medium.optimumTempC);
    stepTireWear(state, medium, wearParams, 20000, wearSettingScale('off'), 90);
    expect(state.wear).toBe(0);
    stepTireWear(state, medium, wearParams, 0, 1, 90);
    expect(state.wear).toBe(0);
    expect(wearSettingScale('off')).toBe(0);
    expect(wearSettingScale('1x')).toBe(1);
    expect(wearSettingScale('2x')).toBe(2);
  });

  it('a szabalycsomag 2x szorzoja pontosan ketszeres kopast ad', () => {
    const one = createTireThermalState(medium.optimumTempC);
    const two = createTireThermalState(medium.optimumTempC);
    stepTireWear(one, medium, wearParams, REF.slipPowerW, wearSettingScale('1x'), 90);
    stepTireWear(two, medium, wearParams, REF.slipPowerW, wearSettingScale('2x'), 90);
    expect(two.wear).toBeCloseTo(2 * one.wear, 12);
  });

  it('tulmelegedes gyorsitja a kopast, korlattal', () => {
    expect(wearHeatFactor(medium.optimumTempC, medium, wearParams)).toBe(1);
    expect(
      wearHeatFactor(medium.optimumTempC + wearParams.overheatMarginK, medium, wearParams),
    ).toBe(1);
    expect(wearHeatFactor(medium.optimumTempC + 40, medium, wearParams)).toBeCloseTo(1.6, 12);
    expect(wearHeatFactor(250, medium, wearParams)).toBe(wearParams.overheatFactorMax);

    const normal = createTireThermalState(medium.optimumTempC);
    const overheated = createTireThermalState(medium.optimumTempC + 40);
    stepTireWear(normal, medium, wearParams, REF.slipPowerW, 1, 90);
    stepTireWear(overheated, medium, wearParams, REF.slipPowerW, 1, 90);
    expect(overheated.wear / normal.wear).toBeCloseTo(1.6, 9);
  });

  it('szakadek: folytonos, utana nagysagrenddel meredekebb a romlas', () => {
    expect(wearGripMultiplier(0, medium, wearParams)).toBe(1);
    expect(wearGripMultiplier(medium.cliffAt, medium, wearParams)).toBeCloseTo(0.97, 9);
    expect(wearGripMultiplier(1, medium, wearParams)).toBeCloseTo(0.82, 9);
    const eps = 0.01;
    const slopePre =
      (wearGripMultiplier(medium.cliffAt - eps, medium, wearParams) -
        wearGripMultiplier(medium.cliffAt - 2 * eps, medium, wearParams)) /
      eps;
    const slopePost =
      (wearGripMultiplier(medium.cliffAt + 2 * eps, medium, wearParams) -
        wearGripMultiplier(medium.cliffAt + eps, medium, wearParams)) /
      eps;
    expect(Math.abs(slopePost)).toBeGreaterThan(10 * Math.abs(slopePre));
    // Folytonossag a szakadeknal.
    expect(
      Math.abs(
        wearGripMultiplier(medium.cliffAt - 1e-6, medium, wearParams) -
          wearGripMultiplier(medium.cliffAt + 1e-6, medium, wearParams),
      ),
    ).toBeLessThan(1e-5);
    // Tartomanyon kivuli kopas vagva.
    expect(wearGripMultiplier(-0.5, medium, wearParams)).toBe(1);
    expect(wearGripMultiplier(2, medium, wearParams)).toBe(
      wearGripMultiplier(1, medium, wearParams),
    );
    // Also korlat extrem meredekseggeknel is.
    const brutal: CompoundParams = {
      ...medium,
      wearGripSlopePreCliff: 5,
      wearGripSlopePostCliff: 5,
    };
    expect(wearGripMultiplier(1, brutal, wearParams)).toBe(wearParams.gripFloor);
  });

  it('azonos csuszasi munkara a lagy kopik legjobban, a kemeny legkevesbe', () => {
    const wearOf = (compound: CompoundParams): number => {
      const state = createTireThermalState(compound.optimumTempC);
      stepTireWear(state, compound, wearParams, REF.slipPowerW, 1, 90);
      return state.wear;
    };
    expect(wearOf(soft)).toBeGreaterThan(wearOf(medium));
    expect(wearOf(medium)).toBeGreaterThan(wearOf(hard));
  });

  it('ervenytelen bemenet hibat dob', () => {
    const state = createTireThermalState(medium.optimumTempC);
    expect(() => stepTireWear(state, medium, wearParams, -1, 1, 0.01)).toThrow();
    expect(() => stepTireWear(state, medium, wearParams, 0, -1, 0.01)).toThrow();
    expect(() => stepTireWear(state, medium, wearParams, 0, 1, 0)).toThrow();
    expect(() => stepTireWear(state, medium, wearParams, Number.NaN, 1, 0.01)).toThrow();
  });
});

describe('teljes szorzo es semlegesseg (W10 4.1)', () => {
  it('semleges beallitasban a szorzo pontosan 1', () => {
    const state = createTireThermalState(medium.optimumTempC);
    expect(thermalGripMultiplier(state.surfaceTempC, medium, th)).toBe(1);
    expect(wearGripMultiplier(state.wear, medium, wearParams)).toBe(1);
    expect(tireGripMultiplier(state, medium, th, wearParams)).toBe(1);
  });

  it('friss lagy/kemeny optimalis homersekleten az alaptapadast adja', () => {
    expect(
      tireGripMultiplier(createTireThermalState(soft.optimumTempC), soft, th, wearParams),
    ).toBe(1.015);
    expect(
      tireGripMultiplier(createTireThermalState(hard.optimumTempC), hard, th, wearParams),
    ).toBe(0.985);
  });

  it('kombinalt lepes: egy referencia-kor utan melegszik es kopik', () => {
    const run = (): TireThermalState => {
      const state = createTireThermalState(REF.ambientTempC);
      for (let i = 0; i < 90 * 240; i++) {
        stepTireThermalWear(
          state,
          medium,
          th,
          wearParams,
          REF.slipPowerW,
          REF.normalForceN,
          REF.speedMps,
          REF.ambientTempC,
          1,
          1 / 240,
        );
      }
      return state;
    };
    const state = run();
    expect(state.surfaceTempC).toBeGreaterThan(70);
    expect(state.surfaceTempC).toBeLessThan(90);
    expect(state.wear).toBeCloseTo(0.0375, 3);
    const mu = tireGripMultiplier(state, medium, th, wearParams);
    expect(mu).toBeGreaterThan(0.9);
    expect(mu).toBeLessThan(1);
    // Determinisztikus: azonos bemenet bitre azonos allapot.
    expect(run()).toEqual(state);
  });
});

describe('fuzz: nagy csuszasnal is korlatos (W10 10.)', () => {
  it('seedelt veletlen bemenet: homerseklet es kopas mindig tartomanyban', () => {
    const prng = new Prng(987654321);
    const state = createTireThermalState(25);
    let prevWear = 0;
    for (let i = 0; i < 30000; i++) {
      const extreme = prng.nextFloat() < 0.1;
      const slipPowerW = extreme ? prng.nextRange(0, 3e6) : prng.nextRange(0, 30000);
      stepTireThermalWear(
        state,
        soft,
        th,
        wearParams,
        slipPowerW,
        prng.nextRange(0, 15000),
        prng.nextRange(-90, 90),
        prng.nextRange(-10, 45),
        2,
        prng.nextRange(1 / 240, 1 / 30),
      );
      expect(Number.isFinite(state.surfaceTempC)).toBe(true);
      expect(Number.isFinite(state.carcassTempC)).toBe(true);
      expect(state.surfaceTempC).toBeGreaterThanOrEqual(th.minTempC);
      expect(state.surfaceTempC).toBeLessThanOrEqual(th.maxTempC);
      expect(state.carcassTempC).toBeGreaterThanOrEqual(th.minTempC);
      expect(state.carcassTempC).toBeLessThanOrEqual(th.maxTempC);
      expect(state.wear).toBeGreaterThanOrEqual(prevWear);
      expect(state.wear).toBeLessThanOrEqual(1);
      prevWear = state.wear;
    }
  });

  it('tartos extrem csuszas: a homerseklet a plafonon all meg, a szorzo a padlon', () => {
    const state = createTireThermalState(25);
    runThermal(state, 60, 2e6, 5000, 30, 25, 1 / 240);
    expect(state.surfaceTempC).toBe(th.maxTempC);
    expect(state.carcassTempC).toBeLessThanOrEqual(th.maxTempC);
    expect(thermalGripMultiplier(state.surfaceTempC, medium, th)).toBe(th.gripFloor);
  });

  it('extrem hideg kornyezetben sem megy az also korlat ala', () => {
    const state = createTireThermalState(25);
    runThermal(state, 600, 0, 0, 90, -100, 1);
    expect(state.surfaceTempC).toBeGreaterThanOrEqual(th.minTempC);
    expect(state.surfaceTempC).toBeLessThan(-35);
    expect(state.carcassTempC).toBeGreaterThanOrEqual(th.minTempC);
  });
});
