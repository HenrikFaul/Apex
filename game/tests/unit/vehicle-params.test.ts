import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  assertValidVehicleParams,
  defaultSurfaceTable,
  setupSheet,
  surfaceGrip,
} from '../../src/sim/vehicle/params';
import { parseTireParams, parseVehicleParams } from '../../src/sim/vehicle/params-parse';
import type { VehicleParams } from '../../src/sim/vehicle/types';
import { loadAllClassParams } from '../sim/maneuvers/pad';

const gameRoot = process.cwd();
const classes = loadAllClassParams(gameRoot);

function cloneParams(p: VehicleParams): VehicleParams {
  return JSON.parse(JSON.stringify(p)) as VehicleParams;
}

describe('osztalyparameterek es beallitasi lap (W06 4.2, 4.9)', () => {
  it('mindharom osztaly at megy a validatoron', () => {
    for (const p of Object.values(classes)) {
      const sheet = assertValidVehicleParams(p);
      expect(sheet.issues).toEqual([]);
    }
  });

  it('tomeg, teljesitmeny, aero a 4.9 tablazat szerint', () => {
    const gt3 = setupSheet(classes.gt3);
    expect(classes.gt3.massKg).toBe(1300);
    expect(gt3.peakWheelPowerKw).toBeGreaterThan(350);
    expect(gt3.peakWheelPowerKw).toBeLessThan(390);
    expect(classes.gt3.aero.clAFrontM2 + classes.gt3.aero.clARearM2).toBeCloseTo(2.0, 6);
    expect(classes.gt3.aero.cdAM2).toBeCloseTo(0.95, 6);

    const formula = setupSheet(classes.formula);
    expect(classes.formula.massKg).toBe(780);
    expect(formula.peakWheelPowerKw).toBeGreaterThan(490);
    expect(formula.peakWheelPowerKw).toBeLessThan(550);
    expect(classes.formula.aero.clAFrontM2 + classes.formula.aero.clARearM2).toBeCloseTo(4.0, 6);

    const hyper = setupSheet(classes.hypercar);
    expect(classes.hypercar.massKg).toBe(1050);
    expect(hyper.peakWheelPowerKw).toBeGreaterThan(430);
    expect(hyper.peakWheelPowerKw).toBeLessThan(490);
    expect(classes.hypercar.aero.clAFrontM2 + classes.hypercar.aero.clARearM2).toBeCloseTo(3.2, 6);
    expect(classes.hypercar.aero.cdAM2).toBeCloseTo(0.9, 6);
  });

  it('szarmaztatott ertekek a megadott savokban', () => {
    for (const p of Object.values(classes)) {
      const sheet = setupSheet(p);
      expect(sheet.compressionFrontTravelPct).toBeGreaterThanOrEqual(30);
      expect(sheet.compressionFrontTravelPct).toBeLessThanOrEqual(60);
      expect(sheet.compressionRearTravelPct).toBeGreaterThanOrEqual(30);
      expect(sheet.compressionRearTravelPct).toBeLessThanOrEqual(60);
      expect(sheet.rideFrequencyFrontHz).toBeGreaterThanOrEqual(2);
      expect(sheet.rideFrequencyFrontHz).toBeLessThanOrEqual(7);
      expect(sheet.rideFrequencyRearHz).toBeGreaterThanOrEqual(2);
      expect(sheet.rideFrequencyRearHz).toBeLessThanOrEqual(7);
      for (const ratio of [
        sheet.dampingRatioBumpFront,
        sheet.dampingRatioReboundFront,
        sheet.dampingRatioBumpRear,
        sheet.dampingRatioReboundRear,
      ]) {
        expect(ratio).toBeGreaterThanOrEqual(0.3);
        expect(ratio).toBeLessThanOrEqual(0.8);
      }
    }
  });

  it('leszoritoero 200 km/h-nal az analitikus ertek (W06 4.7)', () => {
    const sheet = setupSheet(classes.gt3);
    const analytic = 0.5 * 1.225 * 2.0 * (200 / 3.6) ** 2;
    expect(sheet.downforceAt200KmhN).toBeCloseTo(analytic, 0);
  });
});

describe('hibas parameterek buknak (T-W06-01)', () => {
  it('negativ tomeg', () => {
    const p = cloneParams(classes.gt3);
    (p as { massKg: number }).massKg = -100;
    expect(setupSheet(p).issues.length).toBeGreaterThan(0);
    expect(() => assertValidVehicleParams(p)).toThrow();
  });

  it('15 Hz sajatfrekvencia (tul merev rugo)', () => {
    const p = cloneParams(classes.gt3);
    const cornerMass = 325;
    const springFor15Hz = (2 * Math.PI * 15) ** 2 * cornerMass;
    (p.suspension as { springFrontNpm: number }).springFrontNpm = springFor15Hz;
    const issues = setupSheet(p).issues.join(' ');
    expect(issues).toContain('sajatfrekvencia');
  });

  it('0,05 csillapitasi arany', () => {
    const p = cloneParams(classes.gt3);
    (p.suspension as { damperBumpFrontNsPm: number }).damperBumpFrontNsPm = 440;
    const issues = setupSheet(p).issues.join(' ');
    expect(issues).toContain('csillapitasi arany');
  });

  it('hianyzo mezo a JSON-ban hibat dob', () => {
    const tire = parseTireParams(
      JSON.parse(readFileSync(join(gameRoot, 'data/tires/slick-gt3.json'), 'utf8')) as unknown,
    );
    expect(() => parseVehicleParams({ id: 'x' }, tire)).toThrow();
    expect(() => parseTireParams({ id: 'x' })).toThrow();
  });
});

describe('felulettabla egyezese a data/surfaces.json fajllal', () => {
  it('grip es gordulesi ellenallas surfaceId szerint', () => {
    const data = JSON.parse(readFileSync(join(gameRoot, 'data/surfaces.json'), 'utf8')) as {
      surfaces: Array<{
        surfaceId: number;
        gripDry: number;
        gripWet: number;
        rollingResistanceCoeff: number;
      }>;
    };
    const table = defaultSurfaceTable();
    for (const surface of data.surfaces) {
      expect(table.gripDry[surface.surfaceId]).toBe(surface.gripDry);
      expect(table.gripWet[surface.surfaceId]).toBe(surface.gripWet);
      expect(table.rollingResistanceCoeff[surface.surfaceId]).toBe(surface.rollingResistanceCoeff);
    }
    // Nedvesseg interpolacio: szaraz aszfalt 1,0, teljesen nedves 0,72.
    expect(surfaceGrip(table, 0, 0)).toBeCloseTo(1, 9);
    expect(surfaceGrip(table, 0, 1)).toBeCloseTo(0.72, 9);
    expect(surfaceGrip(table, 0, 0.5)).toBeCloseTo(0.86, 9);
  });
});
