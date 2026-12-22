/**
 * ERS-részrendszer (W10 4.6, T-W10-05).
 *
 * Formula és hypercar osztályban körönkénti kiadható energiakeret,
 * visszatöltés fékezéskor; a hypercar csak 120 km/h fölött ad nyomatékot.
 * A GT3 osztályban nincs ERS (enabled = false): a leadott teljesítmény
 * mindig 0 kW, azaz a rendszer semleges.
 *
 * A leadott teljesítmény additív kampó: a hívó a motor teljesítményéhez
 * adja hozzá. Kérés nélkül (deployRequest01 = 0) a leadott teljesítmény
 * pontosan 0 kW.
 *
 * Energiamérleg: socMJ változása = összes visszatöltött - összes leadott
 * energia (a könyvelés konstrukció szerint zárt).
 *
 * Paraméterek: data/vehicle-systems.json "ers" szakasza.
 */

import { ApexError, ErrorCode } from '../../core/result';
import type { VehicleClassId } from './fuel';

export interface ErsParams {
  /** Van-e ERS az osztályban; kikapcsolva a rendszer semleges (0 kW). */
  readonly enabled: boolean;
  /** Akkumulátor használható kapacitása [MJ]. */
  readonly batteryCapacityMJ: number;
  /** Induló töltöttség a kapacitás hányadában [-], 0..1. */
  readonly initialSocFraction: number;
  /** Legnagyobb leadható teljesítmény [kW]. */
  readonly maxDeployPowerKw: number;
  /** Legnagyobb visszatöltési teljesítmény [kW] (az akkumulátorba). */
  readonly maxHarvestPowerKw: number;
  /** Körönként kiadható energiakeret [MJ/kör]. */
  readonly lapDeployLimitMJ: number;
  /** Visszatöltési hatásfok [-]: a fékezési teljesítmény ekkora hányada
   *  juthat az akkumulátorba (a maxHarvestPowerKw korláton belül). */
  readonly harvestEfficiency: number;
  /** Leadási sebességküszöb [km/h]: ez alatt nincs ERS-nyomaték
   *  (hypercar: 120, formula: 0). */
  readonly minDeploySpeedKmh: number;
}

export const ERS_PARAMS: Readonly<Record<VehicleClassId, ErsParams>> = {
  formula: {
    enabled: true,
    batteryCapacityMJ: 4,
    initialSocFraction: 1,
    maxDeployPowerKw: 160,
    maxHarvestPowerKw: 120,
    lapDeployLimitMJ: 4,
    harvestEfficiency: 0.85,
    minDeploySpeedKmh: 0,
  },
  gt3: {
    enabled: false,
    batteryCapacityMJ: 0,
    initialSocFraction: 0,
    maxDeployPowerKw: 0,
    maxHarvestPowerKw: 0,
    lapDeployLimitMJ: 0,
    harvestEfficiency: 0,
    minDeploySpeedKmh: 0,
  },
  hypercar: {
    enabled: true,
    batteryCapacityMJ: 6,
    initialSocFraction: 1,
    maxDeployPowerKw: 200,
    maxHarvestPowerKw: 180,
    lapDeployLimitMJ: 6,
    harvestEfficiency: 0.85,
    minDeploySpeedKmh: 120,
  },
};

export interface ErsState {
  /** Akkumulátor töltöttsége [MJ]. */
  socMJ: number;
  /** Induló töltöttség [MJ] (mérleghez). */
  initialSocMJ: number;
  /** Az aktuális körben leadott energia [MJ]. */
  deployedThisLapMJ: number;
  /** Az aktuális körben visszatöltött energia [MJ]. */
  harvestedThisLapMJ: number;
  /** Összes leadott energia [MJ] (mérleghez). */
  totalDeployedMJ: number;
  /** Összes visszatöltött energia [MJ] (mérleghez). */
  totalHarvestedMJ: number;
  /** Az utolsó lépésben leadott teljesítmény [kW] (HUD-hoz). */
  lastDeployPowerKw: number;
  /** Az utolsó lépésben visszatöltött teljesítmény [kW] (HUD-hoz). */
  lastHarvestPowerKw: number;
}

export function createErsState(params: ErsParams): ErsState {
  const socMJ = params.batteryCapacityMJ * params.initialSocFraction;
  return {
    socMJ,
    initialSocMJ: socMJ,
    deployedThisLapMJ: 0,
    harvestedThisLapMJ: 0,
    totalDeployedMJ: 0,
    totalHarvestedMJ: 0,
    lastDeployPowerKw: 0,
    lastHarvestPowerKw: 0,
  };
}

/** Új kör kezdete: a körönkénti keret és könyvelés nullázódik. */
export function ersNewLap(state: ErsState): void {
  state.deployedThisLapMJ = 0;
  state.harvestedThisLapMJ = 0;
}

/** A körben még kiadható energia [MJ]: a keret és a töltöttség minimuma. */
export function ersDeployableMJ(state: ErsState, params: ErsParams): number {
  return Math.max(0, Math.min(state.socMJ, params.lapDeployLimitMJ - state.deployedThisLapMJ));
}

export interface ErsStepInput {
  /** Leadási kérés [-], 0..1 (a legnagyobb teljesítmény hányada). */
  readonly deployRequest01: number;
  /** Fékezési teljesítmény [kW], >= 0: ebből tölt vissza a rendszer. */
  readonly brakingPowerKw: number;
  /** Járműsebesség [m/s] a hypercar sebességküszöbéhez. */
  readonly speedMps: number;
}

/**
 * Egy lépés: előbb visszatöltés fékezésből, majd leadás a kérés szerint.
 * A leadást korlátozza a legnagyobb teljesítmény, a töltöttség, a
 * körönkénti keret és a sebességküszöb. Visszatérés: a ténylegesen
 * leadott teljesítmény [kW], amelyet a hívó a motorhoz ad hozzá.
 */
export function stepErs(
  state: ErsState,
  params: ErsParams,
  input: ErsStepInput,
  dtSec: number,
): number {
  state.lastDeployPowerKw = 0;
  state.lastHarvestPowerKw = 0;
  if (!params.enabled || dtSec <= 0) return 0;

  // Visszatöltés: a fékezési teljesítmény hatásfokkal vett része,
  // teljesítmény- és kapacitáskorláttal. 1 kW * 1 s = 0.001 MJ.
  const harvestPowerKw = Math.min(
    params.maxHarvestPowerKw,
    params.harvestEfficiency * Math.max(0, input.brakingPowerKw),
    ((params.batteryCapacityMJ - state.socMJ) * 1000) / dtSec,
  );
  if (harvestPowerKw > 0) {
    const harvestedMJ = harvestPowerKw * dtSec * 0.001;
    state.socMJ += harvestedMJ;
    state.harvestedThisLapMJ += harvestedMJ;
    state.totalHarvestedMJ += harvestedMJ;
    state.lastHarvestPowerKw = harvestPowerKw;
  }

  // Leadás.
  const speedKmh = Math.abs(input.speedMps) * 3.6;
  // Az epszilon a km/h <-> m/s átváltás lebegőpontos hibáját nyeli el:
  // pontosan a küszöbön még nincs leadás („csak 120 km/h fölött").
  if (speedKmh <= params.minDeploySpeedKmh + 1e-9) return 0;
  const request01 = Math.min(1, Math.max(0, input.deployRequest01));
  const deployPowerKw = Math.min(
    request01 * params.maxDeployPowerKw,
    (ersDeployableMJ(state, params) * 1000) / dtSec,
  );
  if (deployPowerKw <= 0) return 0;
  const deployedMJ = deployPowerKw * dtSec * 0.001;
  state.socMJ -= deployedMJ;
  state.deployedThisLapMJ += deployedMJ;
  state.totalDeployedMJ += deployedMJ;
  state.lastDeployPowerKw = deployPowerKw;
  return deployPowerKw;
}

/** Energiamérleg hibája [MJ]: induló + töltött - leadott - aktuális; 0 a cél. */
export function ersBalanceErrorMJ(state: ErsState): number {
  return state.initialSocMJ + state.totalHarvestedMJ - state.totalDeployedMJ - state.socMJ;
}

function fail(message: string): never {
  throw new ApexError({
    code: ErrorCode.SimInvalidArgument,
    category: 'sim',
    message: `parseErsParams: ${message}`,
  });
}

function num(obj: Record<string, unknown>, key: string, min: number, max: number): number {
  const value = obj[key];
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    fail(`${key} véges szám kell legyen [${min}, ${max}] tartományban.`);
  }
  return value as number;
}

/** Külső ERS-adat (data/vehicle-systems.json egy osztálya) validálása. */
export function parseErsParams(raw: unknown): ErsParams {
  if (typeof raw !== 'object' || raw === null) fail('objektum kell.');
  const obj = raw as Record<string, unknown>;
  if (typeof obj['enabled'] !== 'boolean') fail('enabled logikai érték kell legyen.');
  return {
    enabled: obj['enabled'] as boolean,
    batteryCapacityMJ: num(obj, 'batteryCapacityMJ', 0, 50),
    initialSocFraction: num(obj, 'initialSocFraction', 0, 1),
    maxDeployPowerKw: num(obj, 'maxDeployPowerKw', 0, 1000),
    maxHarvestPowerKw: num(obj, 'maxHarvestPowerKw', 0, 1000),
    lapDeployLimitMJ: num(obj, 'lapDeployLimitMJ', 0, 50),
    harvestEfficiency: num(obj, 'harvestEfficiency', 0, 1),
    minDeploySpeedKmh: num(obj, 'minDeploySpeedKmh', 0, 300),
  };
}
