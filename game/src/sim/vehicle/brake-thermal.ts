/**
 * Fékhő-részrendszer (W10 4.4, T-W10-03).
 *
 * Kerekenként egy tárcsa-hőmérséklet. A hőbevitel a fékezési teljesítményből
 * származik (a tárcsába jutó hányaddal), a hűlés sebességarányos
 * hőátadási tényezővel történik. A fakulási küszöb fölött a legnagyobb
 * fékezőnyomaték szorzója csökken; küszöb alatt a szorzó pontosan 1
 * (semleges beállításban a W06 mag változatlanul működik).
 *
 * Energiamérleg: heatInJ - heatOutJ - tárolt hő változása = 0 konstrukció
 * szerint (a heatOut a tényleges hőmérséklet-változásból könyvelődik,
 * így a biztonsági hőmérséklet-korlát sem töri meg); a teszt 2%-on belül
 * ellenőrzi (W10-G2).
 *
 * Kereksorrend a W06 szerint: bal első (0), jobb első (1), bal hátsó (2),
 * jobb hátsó (3). Paraméterek: data/vehicle-systems.json "brakeThermal".
 */

import { ApexError, ErrorCode } from '../../core/result';
import type { VehicleClassId } from './fuel';

export interface BrakeThermalParams {
  /** Egy tárcsa tömege [kg]. */
  readonly discMassKg: number;
  /** Tárcsaanyag fajhője [J/(kg*K)] (karbon ~1100, acél ~520). */
  readonly specificHeatJPerKgK: number;
  /** A fékezési teljesítmény tárcsába jutó hányada [-], 0..1
   *  (a többi a betétbe, a levegőbe és a gumiba távozik). */
  readonly heatShareToDisc: number;
  /** Hőátadási tényező álló helyzetben [W/K] tárcsánként. */
  readonly coolingBaseWPerK: number;
  /** Hőátadás sebességarányos része [W/K/(m/s)]: h(v) = base + ez * |v|. */
  readonly coolingPerSpeedWPerKPerMps: number;
  /** Fakulási küszöb [°C]: e fölött csökken a fékezőnyomaték-szorzó. */
  readonly fadeStartTempC: number;
  /** Teljes fakulás hőmérséklete [°C]: itt éri el a szorzó a minimumát. */
  readonly fadeFullTempC: number;
  /** Legnagyobb fékezőnyomaték szorzója teljes fakuláskor [-], 0..1. */
  readonly fadeMinScale: number;
  /** Induló tárcsahőmérséklet [°C] (meleg fékkel induló autó). */
  readonly initialTempC: number;
  /** Biztonsági felső korlát [°C] a numerikus elszállás ellen. */
  readonly maxTempC: number;
}

export const BRAKE_THERMAL_PARAMS: Readonly<Record<VehicleClassId, BrakeThermalParams>> = {
  formula: {
    discMassKg: 1.4,
    specificHeatJPerKgK: 1100,
    heatShareToDisc: 0.92,
    coolingBaseWPerK: 3.5,
    coolingPerSpeedWPerKPerMps: 0.85,
    fadeStartTempC: 850,
    fadeFullTempC: 1150,
    fadeMinScale: 0.6,
    initialTempC: 120,
    maxTempC: 1400,
  },
  gt3: {
    discMassKg: 7.5,
    specificHeatJPerKgK: 520,
    heatShareToDisc: 0.9,
    coolingBaseWPerK: 6,
    coolingPerSpeedWPerKPerMps: 1.1,
    fadeStartTempC: 560,
    fadeFullTempC: 760,
    fadeMinScale: 0.65,
    initialTempC: 80,
    maxTempC: 900,
  },
  hypercar: {
    discMassKg: 1.8,
    specificHeatJPerKgK: 1100,
    heatShareToDisc: 0.92,
    coolingBaseWPerK: 4,
    coolingPerSpeedWPerKPerMps: 0.95,
    fadeStartTempC: 820,
    fadeFullTempC: 1120,
    fadeMinScale: 0.6,
    initialTempC: 120,
    maxTempC: 1350,
  },
};

export interface BrakeThermalState {
  /** Tárcsahőmérséklet kerekenként [°C]. */
  discTempC: [number, number, number, number];
  /** Összes tárcsába jutott hő [J] (energiamérleghez). */
  heatInJ: number;
  /** Összes leadott hő [J] (energiamérleghez). */
  heatOutJ: number;
  /** Induló hőmérsékletek [°C] (a tárolt hő változásának számításához). */
  initialTempC: [number, number, number, number];
}

export function createBrakeThermalState(params: BrakeThermalParams): BrakeThermalState {
  const t = params.initialTempC;
  return {
    discTempC: [t, t, t, t],
    heatInJ: 0,
    heatOutJ: 0,
    initialTempC: [t, t, t, t],
  };
}

/** Egy tárcsa hőkapacitása [J/K]. */
export function discHeatCapacityJPerK(params: BrakeThermalParams): number {
  return params.discMassKg * params.specificHeatJPerKgK;
}

/**
 * Fakulás-szorzó egy tárcsa hőmérsékletére [-]: küszöb alatt pontosan 1,
 * a küszöb és a teljes fakulás között lineárisan csökken a minimumig.
 */
export function brakeFadeScale(params: BrakeThermalParams, discTempC: number): number {
  if (discTempC <= params.fadeStartTempC) return 1;
  if (discTempC >= params.fadeFullTempC) return params.fadeMinScale;
  const f = (discTempC - params.fadeStartTempC) / (params.fadeFullTempC - params.fadeStartTempC);
  return 1 + f * (params.fadeMinScale - 1);
}

/** Fékezőnyomaték-szorzók kerekenként [-], az out tömbbe írva. */
export function brakeTorqueScales(
  state: BrakeThermalState,
  params: BrakeThermalParams,
  out: [number, number, number, number],
): [number, number, number, number] {
  for (let i = 0; i < 4; i++) {
    out[i] = brakeFadeScale(params, state.discTempC[i] as number);
  }
  return out;
}

export interface BrakeThermalStepInput {
  /** Fékezési teljesítmény kerekenként [W], >= 0: a fék által elnyelt
   *  mechanikai teljesítmény (nyomaték * kerékszögsebesség). */
  readonly brakingPowerW: readonly [number, number, number, number];
  /** Járműsebesség abszolút értéke [m/s] a hűléshez. */
  readonly speedMps: number;
  /** Környezeti hőmérséklet [°C]. */
  readonly ambientTempC: number;
}

/**
 * Egy lépés hőmérlege kerekenként:
 *   dT/dt = (heatShare * P_fék - h(v) * (T - T_környezet)) / C_tárcsa
 */
export function stepBrakeThermal(
  state: BrakeThermalState,
  params: BrakeThermalParams,
  input: BrakeThermalStepInput,
  dtSec: number,
): void {
  const capacityJPerK = discHeatCapacityJPerK(params);
  const coolingWPerK =
    params.coolingBaseWPerK + params.coolingPerSpeedWPerKPerMps * Math.abs(input.speedMps);
  for (let i = 0; i < 4; i++) {
    const tempC = state.discTempC[i] as number;
    const heatInW = params.heatShareToDisc * Math.max(0, input.brakingPowerW[i] as number);
    const heatOutW = coolingWPerK * (tempC - input.ambientTempC);
    const nextTempC = Math.min(
      params.maxTempC,
      tempC + ((heatInW - heatOutW) * dtSec) / capacityJPerK,
    );
    state.discTempC[i] = nextTempC;
    state.heatInJ += heatInW * dtSec;
    // A leadott hőt a tényleges ΔT-ből könyveljük: így a mérleg a
    // maxTempC korlát elérésekor is zárt marad.
    state.heatOutJ += heatInW * dtSec - capacityJPerK * (nextTempC - tempC);
  }
}

/** Tárolt hő változása az induló állapothoz képest [J], mind a 4 tárcsára. */
export function storedHeatChangeJ(state: BrakeThermalState, params: BrakeThermalParams): number {
  const capacityJPerK = discHeatCapacityJPerK(params);
  let sum = 0;
  for (let i = 0; i < 4; i++) {
    sum += capacityJPerK * ((state.discTempC[i] as number) - (state.initialTempC[i] as number));
  }
  return sum;
}

/** Energiamérleg hibája [J]: heatIn - heatOut - tárolt változás; 0 a cél. */
export function brakeEnergyBalanceErrorJ(
  state: BrakeThermalState,
  params: BrakeThermalParams,
): number {
  return state.heatInJ - state.heatOutJ - storedHeatChangeJ(state, params);
}

function fail(message: string): never {
  throw new ApexError({
    code: ErrorCode.SimInvalidArgument,
    category: 'sim',
    message: `parseBrakeThermalParams: ${message}`,
  });
}

function num(obj: Record<string, unknown>, key: string, min: number, max: number): number {
  const value = obj[key];
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    fail(`${key} véges szám kell legyen [${min}, ${max}] tartományban.`);
  }
  return value as number;
}

/** Külső fékhő-adat (data/vehicle-systems.json egy osztálya) validálása. */
export function parseBrakeThermalParams(raw: unknown): BrakeThermalParams {
  if (typeof raw !== 'object' || raw === null) fail('objektum kell.');
  const obj = raw as Record<string, unknown>;
  const params: BrakeThermalParams = {
    discMassKg: num(obj, 'discMassKg', 0.1, 30),
    specificHeatJPerKgK: num(obj, 'specificHeatJPerKgK', 100, 3000),
    heatShareToDisc: num(obj, 'heatShareToDisc', 0, 1),
    coolingBaseWPerK: num(obj, 'coolingBaseWPerK', 0, 100),
    coolingPerSpeedWPerKPerMps: num(obj, 'coolingPerSpeedWPerKPerMps', 0, 10),
    fadeStartTempC: num(obj, 'fadeStartTempC', 100, 1500),
    fadeFullTempC: num(obj, 'fadeFullTempC', 100, 2000),
    fadeMinScale: num(obj, 'fadeMinScale', 0, 1),
    initialTempC: num(obj, 'initialTempC', -50, 1000),
    maxTempC: num(obj, 'maxTempC', 200, 2500),
  };
  if (params.fadeFullTempC <= params.fadeStartTempC) {
    fail('fadeFullTempC nagyobb kell legyen, mint fadeStartTempC.');
  }
  return params;
}
