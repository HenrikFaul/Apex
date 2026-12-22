/**
 * Gumi-homodell (W10 4.2, T-W10-01): kerekenkent ket homerseklet,
 * futofelulet (T_f) es karkasz (T_k).
 *
 *   hobevitel = slipHeatFraction * P_csuszas + k_g * Fz * |vx|   [W]
 *   hules      = h(v) * (T_f - T_levego),  h(v) a sebesseggel no  [W]
 *   vezetes    = k_v * (T_f - T_k)                                [W]
 *   dT_f/dt = (hobevitel - hules - vezetes) / C_f
 *   dT_k/dt = (vezetes - h_k * (T_k - T_levego)) / C_k
 *
 * A P_csuszas a W06 gumimodell kivezetett csuszasi teljesitmenye
 * (TireForceOut.slipPowerW = |Fx * v_csuszas,x| + |Fy * v_csuszas,y|).
 * A tapadasra kizarolag a haranggorbe-szorzo hat (W10 4.1); optimalis
 * homersekleten a szorzo pontosan 1. Determinisztikus, a hot path
 * allokaciomentes: az allapot a hivo objektumaban el es modosul.
 */

import { ApexError, ErrorCode } from '../../core/result';
import type { CompoundParams, TireThermalParams } from './compounds';

/** Kerekenkenti ho- es kopasallapot (W10 12.1 TireThermalState). */
export interface TireThermalState {
  /** Futofelulet homerseklete [degC]. */
  surfaceTempC: number;
  /** Karkasz homerseklete [degC]. */
  carcassTempC: number;
  /** Kopas 0..1 (0 = friss, 1 = teljesen elkopott). */
  wear: number;
}

/** Friss gumikeszlet allapota: kornyezeti homerseklet, nulla kopas. */
export function createTireThermalState(ambientTempC: number): TireThermalState {
  return { surfaceTempC: ambientTempC, carcassTempC: ambientTempC, wear: 0 };
}

/** Kerekcserere: uj keszlet ugyanabban az objektumban (allokacio nelkul). */
export function resetTireThermalState(state: TireThermalState, ambientTempC: number): void {
  state.surfaceTempC = ambientTempC;
  state.carcassTempC = ambientTempC;
  state.wear = 0;
}

function assertFinite(value: number, name: string): void {
  if (!Number.isFinite(value)) {
    throw new ApexError({
      code: ErrorCode.SimInvalidArgument,
      category: 'sim',
      message: `Gumi-homodell: veges ertek varhato: ${name}`,
      context: { value: String(value) },
    });
  }
}

/** Futofelulet levegos hulesi egyutthatoja h(v) [W/K], v = |vx| [m/s]. */
export function airCoolingWPerK(params: TireThermalParams, speedMps: number): number {
  return params.airCoolingBaseWPerK + params.airCoolingPerSpeedWPerKPerMps * Math.abs(speedMps);
}

/**
 * Pillanatnyi hobevitel a futofeluletbe [W]: a csuszasi
 * teljesitmeny gumiba juto hanyada plusz a gordulesi veszteseg
 * (k_g * Fz * |vx|). Negativ Fz (levegoben levo kerek) 0-nak szamit.
 */
export function tireHeatInputW(
  params: TireThermalParams,
  slipPowerW: number,
  normalForceN: number,
  speedMps: number,
): number {
  const rollingW = params.rollingHeatCoeff * Math.max(0, normalForceN) * Math.abs(speedMps);
  return params.slipHeatFraction * slipPowerW + rollingW;
}

/**
 * Ho-tapadasszorzo: haranggorbe a keverek optimuma korul (W10 4.2),
 *   mu_ho = max(gripFloor, 1 - bellCoeff * ((T_f - T_opt) / windowC)^2).
 * Az optimumon pontosan 1, szimmetrikus, also korlatja 0,75.
 */
export function thermalGripMultiplier(
  surfaceTempC: number,
  compound: CompoundParams,
  params: TireThermalParams,
): number {
  const x = (surfaceTempC - compound.optimumTempC) / compound.windowC;
  return Math.max(params.gripFloor, 1 - compound.bellCoeff * x * x);
}

export interface SteadyStateTemps {
  surfaceTempC: number;
  carcassTempC: number;
}

/**
 * Allandosult homersekletek allando bemenetre, zart alakban.
 * A ket csomopont egyenleteibol:
 *   P = [h(v) + k_v*h_k/(k_v + h_k)] * (T_f - T_levego),
 *   T_k - T_levego = k_v/(k_v + h_k) * (T_f - T_levego).
 * Hangolasi es teszt-celra; a szimulacio a stepTireThermal-t hasznalja.
 */
export function steadyStateTempsC(
  params: TireThermalParams,
  slipPowerW: number,
  normalForceN: number,
  speedMps: number,
  ambientTempC: number,
  out: SteadyStateTemps,
): void {
  const powerW = tireHeatInputW(params, slipPowerW, normalForceN, speedMps);
  const kv = params.conductionWPerK;
  const hk = params.carcassCoolingWPerK;
  const effectiveWPerK = airCoolingWPerK(params, speedMps) + (kv * hk) / (kv + hk);
  const surfaceExcessK = effectiveWPerK > 0 ? powerW / effectiveWPerK : 0;
  out.surfaceTempC = ambientTempC + surfaceExcessK;
  out.carcassTempC = ambientTempC + (kv / (kv + hk)) * surfaceExcessK;
}

/** Egy explicit Euler-al-lepes maximalis hossza [s] (stabilitas). */
const MAX_SUBSTEP_SEC = 0.1;
/** A legnagyobb elfogadott lepeskoz [s]; ennel nagyobb programozoi hiba. */
const MAX_DT_SEC = 10;

/**
 * Egy szimulacios lepes (240 Hz-en dt = 1/240 s). Nagyobb dt-t
 * determinisztikusan al-lepesekre bont, igy a modell nagy csuszasnal
 * es ritka hivassal is korlatos marad; a homersekleteket a
 * [minTempC, maxTempC] savba vagja (W10 10. kockazatkezeles).
 * A kopast nem erinti (lasd wear.ts).
 */
export function stepTireThermal(
  state: TireThermalState,
  params: TireThermalParams,
  slipPowerW: number,
  normalForceN: number,
  speedMps: number,
  ambientTempC: number,
  dtSec: number,
): void {
  assertFinite(slipPowerW, 'slipPowerW');
  assertFinite(normalForceN, 'normalForceN');
  assertFinite(speedMps, 'speedMps');
  assertFinite(ambientTempC, 'ambientTempC');
  if (!Number.isFinite(dtSec) || dtSec <= 0 || dtSec > MAX_DT_SEC) {
    throw new ApexError({
      code: ErrorCode.SimInvalidArgument,
      category: 'sim',
      message: `Gumi-homodell: dtSec 0 es ${MAX_DT_SEC} s kozott kell legyen`,
      context: { dtSec: String(dtSec) },
    });
  }
  if (slipPowerW < 0) {
    throw new ApexError({
      code: ErrorCode.SimInvalidArgument,
      category: 'sim',
      message: 'Gumi-homodell: slipPowerW nem lehet negativ (abszolut teljesitmeny)',
      context: { slipPowerW: String(slipPowerW) },
    });
  }
  const heatInW = tireHeatInputW(params, slipPowerW, normalForceN, speedMps);
  const hAir = airCoolingWPerK(params, speedMps);
  const substeps = Math.max(1, Math.ceil(dtSec / MAX_SUBSTEP_SEC));
  const h = dtSec / substeps;
  for (let i = 0; i < substeps; i++) {
    const surfaceC = state.surfaceTempC;
    const carcassC = state.carcassTempC;
    const conductionW = params.conductionWPerK * (surfaceC - carcassC);
    const dSurface =
      ((heatInW - hAir * (surfaceC - ambientTempC) - conductionW) /
        params.surfaceHeatCapacityJPerK) *
      h;
    const dCarcass =
      ((conductionW - params.carcassCoolingWPerK * (carcassC - ambientTempC)) /
        params.carcassHeatCapacityJPerK) *
      h;
    state.surfaceTempC = clampTemp(surfaceC + dSurface, params);
    state.carcassTempC = clampTemp(carcassC + dCarcass, params);
  }
}

function clampTemp(tempC: number, params: TireThermalParams): number {
  return Math.min(params.maxTempC, Math.max(params.minTempC, tempC));
}
