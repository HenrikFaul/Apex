/**
 * Jarmu- es gumiparameter-sema, validator es beallitasi lap (W06 4.2,
 * T-W06-01). A parameterek adatok: data/cars/<id>.json es
 * data/tires/<keverek>.json; a sema fajlformaja schemas/car.schema.json
 * es schemas/tire.schema.json. A validator a tartomanyokon tul
 * szarmaztatott ellenorzeseket is vegez (statikus rugosszenyomas,
 * sajatfrekvencia, csillapitasi arany, sulyeloszlas-geometria).
 */

import { ApexError, ErrorCode } from '../../core/result';
import type { SurfaceTable, VehicleParams } from './types';

export const GRAVITY_MPS2 = 9.81;
export const AIR_DENSITY_KGPM3 = 1.225;

/**
 * A data/surfaces.json numerikus tartalma (surfaceId 0..6). A sim nem
 * importal JSON-t; a ket forras egyezeset egysegteszt orzi.
 */
export function defaultSurfaceTable(): SurfaceTable {
  return {
    gripDry: Float64Array.from([1.0, 0.92, 0.45, 0.55, 0.96, 0.9, 0.4]),
    gripWet: Float64Array.from([0.72, 0.55, 0.32, 0.48, 0.68, 0.5, 0.45]),
    rollingResistanceCoeff: Float64Array.from([0.012, 0.016, 0.08, 0.16, 0.011, 0.012, 0.22]),
  };
}

export function surfaceGrip(table: SurfaceTable, surfaceId: number, wetness: number): number {
  const id = Math.min(table.gripDry.length - 1, Math.max(0, Math.floor(surfaceId)));
  const dry = table.gripDry[id] as number;
  const wet = table.gripWet[id] as number;
  const w = Math.min(1, Math.max(0, wetness));
  return dry * (1 - w) + wet * w;
}

export function surfaceRollingCoeff(table: SurfaceTable, surfaceId: number): number {
  const id = Math.min(table.rollingResistanceCoeff.length - 1, Math.max(0, Math.floor(surfaceId)));
  return table.rollingResistanceCoeff[id] as number;
}

export interface SetupSheet {
  readonly id: string;
  readonly staticFrontAxleLoadN: number;
  readonly staticRearAxleLoadN: number;
  readonly staticCompressionFrontM: number;
  readonly staticCompressionRearM: number;
  readonly compressionFrontTravelPct: number;
  readonly compressionRearTravelPct: number;
  readonly rideFrequencyFrontHz: number;
  readonly rideFrequencyRearHz: number;
  readonly dampingRatioBumpFront: number;
  readonly dampingRatioReboundFront: number;
  readonly dampingRatioBumpRear: number;
  readonly dampingRatioReboundRear: number;
  readonly peakWheelPowerKw: number;
  readonly topGearRedlineSpeedKmh: number;
  readonly downforceAt200KmhN: number;
  readonly issues: readonly string[];
}

function axleStaticLoadN(p: VehicleParams, front: boolean): number {
  const share = front
    ? (p.wheelbaseM - p.cgToFrontAxleM) / p.wheelbaseM
    : p.cgToFrontAxleM / p.wheelbaseM;
  return p.massKg * GRAVITY_MPS2 * share;
}

function cornerMassKg(p: VehicleParams, front: boolean): number {
  const share = front
    ? (p.wheelbaseM - p.cgToFrontAxleM) / p.wheelbaseM
    : p.cgToFrontAxleM / p.wheelbaseM;
  return (p.massKg * share) / 2;
}

/** Szarmaztatott mennyisegek es ellenorzesek egy beallitasra. */
export function setupSheet(p: VehicleParams): SetupSheet {
  const s = p.suspension;
  const frontAxleN = axleStaticLoadN(p, true);
  const rearAxleN = axleStaticLoadN(p, false);
  const compFrontM = frontAxleN / 2 / s.springFrontNpm;
  const compRearM = rearAxleN / 2 / s.springRearNpm;
  const freqFrontHz = Math.sqrt(s.springFrontNpm / cornerMassKg(p, true)) / (2 * Math.PI);
  const freqRearHz = Math.sqrt(s.springRearNpm / cornerMassKg(p, false)) / (2 * Math.PI);
  const critFront = 2 * Math.sqrt(s.springFrontNpm * cornerMassKg(p, true));
  const critRear = 2 * Math.sqrt(s.springRearNpm * cornerMassKg(p, false));
  let peakPowerW = 0;
  for (const point of p.drivetrain.torqueCurve) {
    const powerW = point.torqueNm * ((point.rpm * 2 * Math.PI) / 60) * p.drivetrain.efficiency;
    if (powerW > peakPowerW) peakPowerW = powerW;
  }
  const topRatio =
    (p.drivetrain.gearRatios[p.drivetrain.gearRatios.length - 1] as number) *
    p.drivetrain.finalDrive;
  const topSpeedMps = ((p.drivetrain.revLimitRpm * 2 * Math.PI) / 60 / topRatio) * p.wheelRadiusM;
  const v200 = 200 / 3.6;
  const downforceN = 0.5 * AIR_DENSITY_KGPM3 * (p.aero.clAFrontM2 + p.aero.clARearM2) * v200 * v200;
  return {
    id: p.id,
    staticFrontAxleLoadN: frontAxleN,
    staticRearAxleLoadN: rearAxleN,
    staticCompressionFrontM: compFrontM,
    staticCompressionRearM: compRearM,
    compressionFrontTravelPct: (compFrontM / s.travelFrontM) * 100,
    compressionRearTravelPct: (compRearM / s.travelRearM) * 100,
    rideFrequencyFrontHz: freqFrontHz,
    rideFrequencyRearHz: freqRearHz,
    dampingRatioBumpFront: s.damperBumpFrontNsPm / critFront,
    dampingRatioReboundFront: s.damperReboundFrontNsPm / critFront,
    dampingRatioBumpRear: s.damperBumpRearNsPm / critRear,
    dampingRatioReboundRear: s.damperReboundRearNsPm / critRear,
    peakWheelPowerKw: peakPowerW / 1000,
    topGearRedlineSpeedKmh: topSpeedMps * 3.6,
    downforceAt200KmhN: downforceN,
    issues: validateDerived(p, compFrontM, compRearM, freqFrontHz, freqRearHz),
  };
}

function validateDamping(p: VehicleParams, check: (ok: boolean, message: string) => void): void {
  const s = p.suspension;
  const sheetDamping: Array<[string, number]> = [
    [
      'bump elol',
      s.damperBumpFrontNsPm / (2 * Math.sqrt(s.springFrontNpm * cornerMassKg(p, true))),
    ],
    [
      'rebound elol',
      s.damperReboundFrontNsPm / (2 * Math.sqrt(s.springFrontNpm * cornerMassKg(p, true))),
    ],
    [
      'bump hatul',
      s.damperBumpRearNsPm / (2 * Math.sqrt(s.springRearNpm * cornerMassKg(p, false))),
    ],
    [
      'rebound hatul',
      s.damperReboundRearNsPm / (2 * Math.sqrt(s.springRearNpm * cornerMassKg(p, false))),
    ],
  ];
  for (const [name, ratio] of sheetDamping) {
    check(
      ratio >= 0.3 && ratio <= 0.8,
      `csillapitasi arany (${name}) nem 0,3-0,8: ${ratio.toFixed(2)}`,
    );
  }
}

function validateDerived(
  p: VehicleParams,
  compFrontM: number,
  compRearM: number,
  freqFrontHz: number,
  freqRearHz: number,
): string[] {
  const issues: string[] = [];
  const s = p.suspension;
  const check = (ok: boolean, message: string): void => {
    if (!ok) issues.push(message);
  };
  check(p.massKg > 300 && p.massKg < 3000, `tomeg tartomanyon kivul: ${p.massKg} kg`);
  check(
    compFrontM / s.travelFrontM >= 0.3 && compFrontM / s.travelFrontM <= 0.6,
    `statikus osszenyomas elol nem a rugout 30-60%-a: ${((compFrontM / s.travelFrontM) * 100).toFixed(1)}%`,
  );
  check(
    compRearM / s.travelRearM >= 0.3 && compRearM / s.travelRearM <= 0.6,
    `statikus osszenyomas hatul nem a rugout 30-60%-a: ${((compRearM / s.travelRearM) * 100).toFixed(1)}%`,
  );
  check(
    freqFrontHz >= 2 && freqFrontHz <= 7,
    `sajatfrekvencia elol nem 2-7 Hz: ${freqFrontHz.toFixed(2)}`,
  );
  check(
    freqRearHz >= 2 && freqRearHz <= 7,
    `sajatfrekvencia hatul nem 2-7 Hz: ${freqRearHz.toFixed(2)}`,
  );
  validateDamping(p, check);
  // Geometriai egyezes: statikus egyensulyban a tomegkozeppont a
  // cgHeightM magassagban all, a kocsi vizszintes.
  const mountHeightM = p.cgHeightM + s.mountAboveCgM;
  const geomCompFrontM = s.restLengthFrontM + p.wheelRadiusM - mountHeightM;
  const geomCompRearM = s.restLengthRearM + p.wheelRadiusM - mountHeightM;
  check(
    Math.abs(geomCompFrontM - compFrontM) < 0.01,
    `geometriai osszenyomas elol elter a statikustol: ${geomCompFrontM.toFixed(3)} vs ${compFrontM.toFixed(3)} m`,
  );
  check(
    Math.abs(geomCompRearM - compRearM) < 0.01,
    `geometriai osszenyomas hatul elter a statikustol: ${geomCompRearM.toFixed(3)} vs ${compRearM.toFixed(3)} m`,
  );
  check(
    p.cgToFrontAxleM > 0 && p.cgToFrontAxleM < p.wheelbaseM,
    'cgToFrontAxleM a tengelytavon kivul',
  );
  check(p.tire.mu0 > 0.5 && p.tire.mu0 < 2.2, `gumi mu0 tartomanyon kivul: ${p.tire.mu0}`);
  check(
    p.brake.balanceFront > 0.3 && p.brake.balanceFront < 0.85,
    'fekegyensuly tartomanyon kivul',
  );
  return issues;
}

/** Hibas parameter eseten ApexError a reszhibakkal; egyebkent a beallitasi lap. */
export function assertValidVehicleParams(p: VehicleParams): SetupSheet {
  const sheet = setupSheet(p);
  if (sheet.issues.length > 0) {
    throw new ApexError({
      code: ErrorCode.ConfigInvalid,
      category: 'config',
      message: `Ervenytelen jarmuparameter: ${p.id}`,
      issues: sheet.issues,
    });
  }
  return sheet;
}
