/**
 * Gumi-kopasmodell (W10 4.3, T-W10-02): a kopas a csuszasi munkaval
 * aranyos, tulmelegedeskor gyorsul:
 *
 *   dw/dt = wearRatePerMJ(keverek) * P_csuszas[MJ/s] * f_ho(T_f)
 *           * kopas-szorzo (szabalycsomag: ki / 1x / 2x)
 *
 * A tapadas-szorzo a szakadekig (cliffAt) enyhen linearisan csokken,
 * utana meredeken (a legacy "linearis + cliff" alakja, W10 2.).
 * Friss gumin (w = 0) a szorzo pontosan 1. Determinisztikus,
 * allokaciomentes hot path.
 */

import { ApexError, ErrorCode } from '../../core/result';
import type { CompoundParams, TireThermalParams, TireWearParams } from './compounds';
import { stepTireThermal, thermalGripMultiplier } from './thermal';
import type { TireThermalState } from './thermal';

/** Szabalycsomag kopas-beallitasa (W10 4.3: ki / 1x / 2x). */
export type WearSetting = 'off' | '1x' | '2x';

/** A kopas-beallitas szamszeru szorzoja. */
export function wearSettingScale(setting: WearSetting): number {
  switch (setting) {
    case 'off':
      return 0;
    case '1x':
      return 1;
    case '2x':
      return 2;
  }
}

/**
 * Tulmelegedesi kopasgyorsitas f_ho(T_f): az optimum + overheatMarginK
 * sav folott linearisan no, overheatFactorMax korlattal; alatta 1.
 */
export function wearHeatFactor(
  surfaceTempC: number,
  compound: CompoundParams,
  params: TireWearParams,
): number {
  const overK = surfaceTempC - (compound.optimumTempC + params.overheatMarginK);
  if (overK <= 0) return 1;
  return Math.min(params.overheatFactorMax, 1 + params.overheatAccelPerK * overK);
}

/**
 * Kopas-tapadasszorzo mu_kopas(w): enyhe linearis csokkenes a
 * szakadekig, utana meredek; also korlat gripFloor. w = 0-nal
 * pontosan 1, a szakadeknal folytonos.
 */
export function wearGripMultiplier(
  wear: number,
  compound: CompoundParams,
  params: TireWearParams,
): number {
  const w = Math.min(1, Math.max(0, wear));
  const preCliffLoss = compound.wearGripSlopePreCliff * Math.min(w, compound.cliffAt);
  const postCliffLoss = compound.wearGripSlopePostCliff * Math.max(0, w - compound.cliffAt);
  return Math.max(params.gripFloor, 1 - preCliffLoss - postCliffLoss);
}

/**
 * Egy kopas-lepes. wearScale a szabalycsomag szorzoja (0 = kikapcsolva,
 * ekkor a kopas valtozatlan). A kopas monoton no es 1-nel megall.
 * A homersekletet nem erinti (lasd thermal.ts); a tulmelegedesi
 * tenyezo a lepes eleji futofelulet-homersekletbol szamol.
 */
export function stepTireWear(
  state: TireThermalState,
  compound: CompoundParams,
  params: TireWearParams,
  slipPowerW: number,
  wearScale: number,
  dtSec: number,
): void {
  if (!Number.isFinite(slipPowerW) || slipPowerW < 0) {
    throw new ApexError({
      code: ErrorCode.SimInvalidArgument,
      category: 'sim',
      message: 'Gumi-kopasmodell: slipPowerW veges, nem negativ szam kell legyen',
      context: { slipPowerW: String(slipPowerW) },
    });
  }
  if (!Number.isFinite(wearScale) || wearScale < 0) {
    throw new ApexError({
      code: ErrorCode.SimInvalidArgument,
      category: 'sim',
      message: 'Gumi-kopasmodell: wearScale veges, nem negativ szam kell legyen',
      context: { wearScale: String(wearScale) },
    });
  }
  if (!Number.isFinite(dtSec) || dtSec <= 0) {
    throw new ApexError({
      code: ErrorCode.SimInvalidArgument,
      category: 'sim',
      message: 'Gumi-kopasmodell: dtSec pozitiv, veges szam kell legyen',
      context: { dtSec: String(dtSec) },
    });
  }
  if (wearScale === 0 || slipPowerW === 0) return;
  const slipWorkMJ = (slipPowerW * dtSec) / 1e6;
  const dw =
    compound.wearRatePerMJ *
    slipWorkMJ *
    wearHeatFactor(state.surfaceTempC, compound, params) *
    wearScale;
  state.wear = Math.min(1, state.wear + dw);
}

/**
 * A W06 csucstapadasra hato teljes szorzo (W10 4.1):
 *   mu_szorzo = baseGripScale * mu_ho(T_f) * mu_kopas(w).
 * Semleges beallitasban (friss kozepes keverek optimalis
 * homersekleten) pontosan 1, kulon ag nelkul (W10 6.).
 */
export function tireGripMultiplier(
  state: TireThermalState,
  compound: CompoundParams,
  thermalParams: TireThermalParams,
  wearParams: TireWearParams,
): number {
  return (
    compound.baseGripScale *
    thermalGripMultiplier(state.surfaceTempC, compound, thermalParams) *
    wearGripMultiplier(state.wear, compound, wearParams)
  );
}

/**
 * Ho es kopas egy lepesben, kerekenkent: a kopas a lepes eleji
 * homerseklettel szamol (explicit Euler, a homodellel egyezo rendben),
 * utana a homersekletek lepnek. A koordinator ezt hivja 240 Hz-en a
 * W06 kereklepes slipPowerW kimenetevel.
 */
export function stepTireThermalWear(
  state: TireThermalState,
  compound: CompoundParams,
  thermalParams: TireThermalParams,
  wearParams: TireWearParams,
  slipPowerW: number,
  normalForceN: number,
  speedMps: number,
  ambientTempC: number,
  wearScale: number,
  dtSec: number,
): void {
  stepTireWear(state, compound, wearParams, slipPowerW, wearScale, dtSec);
  stepTireThermal(state, thermalParams, slipPowerW, normalForceN, speedMps, ambientTempC, dtSec);
}
