import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  blankTireForce,
  combinedTireForce,
  pacejkaShape,
  relaxSlip,
  slipKinematics,
  tireForce,
  tirePeakMu,
} from '../../src/sim/tire/tire-model';
import type { TireParams } from '../../src/sim/tire/tire-model';
import { parseTireParams } from '../../src/sim/vehicle/params-parse';

const gameRoot = process.cwd();

function loadTire(id: string): TireParams {
  return parseTireParams(
    JSON.parse(readFileSync(join(gameRoot, 'data/tires', `${id}.json`), 'utf8')) as unknown,
  );
}

const gt3Tire = loadTire('slick-gt3');

describe('gumigorbe alakja (W06 4.5, T-W06-04)', () => {
  it('nulla csuszasnal nulla ero', () => {
    const out = blankTireForce();
    combinedTireForce(gt3Tire, 3200, 0, 0, 1, out);
    expect(out.fxN).toBe(0);
    expect(out.fyN).toBe(0);
  });

  it('a csucs a megadott csuszasnal van, erteke mu*Fz', () => {
    const out = blankTireForce();
    combinedTireForce(gt3Tire, 3200, gt3Tire.slipRatioPeak, 0, 1, out);
    const peakN = gt3Tire.mu0 * 3200 * gt3Tire.muLongFactor;
    expect(out.fxN).toBeGreaterThan(peakN * 0.97);
    expect(out.fxN).toBeLessThan(peakN * 1.01);
    // A csucs ket oldalan kisebb az ero.
    const below = blankTireForce();
    combinedTireForce(gt3Tire, 3200, gt3Tire.slipRatioPeak * 0.5, 0, 1, below);
    const above = blankTireForce();
    combinedTireForce(gt3Tire, 3200, gt3Tire.slipRatioPeak * 3, 0, 1, above);
    expect(below.fxN).toBeLessThan(out.fxN);
    expect(above.fxN).toBeLessThan(out.fxN);
    // Blokkolasi ertek a csucs 65-90%-a (nem esik ossze).
    const locked = blankTireForce();
    combinedTireForce(gt3Tire, 3200, -1, 0, 1, locked);
    expect(Math.abs(locked.fxN) / peakN).toBeGreaterThan(0.65);
    expect(Math.abs(locked.fxN) / peakN).toBeLessThan(0.9);
  });

  it('szimmetria: ellentetes csuszas ellentetes ero', () => {
    const pos = blankTireForce();
    const neg = blankTireForce();
    combinedTireForce(gt3Tire, 3000, 0.08, 0.05, 1, pos);
    combinedTireForce(gt3Tire, 3000, -0.08, -0.05, 1, neg);
    expect(neg.fxN).toBeCloseTo(-pos.fxN, 6);
    expect(neg.fyN).toBeCloseTo(-pos.fyN, 6);
  });

  it('oldalero elojele: jobbra csuszasnal balra hat', () => {
    const out = blankTireForce();
    // alpha < 0 felel meg a jobbra csuszasnak (vy > 0).
    combinedTireForce(gt3Tire, 3200, 0, -gt3Tire.slipAnglePeakRad, 1, out);
    expect(out.fyN).toBeLessThan(0);
    expect(Math.abs(out.fyN)).toBeGreaterThan(gt3Tire.mu0 * 3200 * 0.95);
  });

  it('terheleserzekenyseg: a terheles duplazasa nem duplazza az erot', () => {
    const single = blankTireForce();
    const double = blankTireForce();
    combinedTireForce(gt3Tire, 3200, gt3Tire.slipRatioPeak, 0, 1, single);
    combinedTireForce(gt3Tire, 6400, gt3Tire.slipRatioPeak, 0, 1, double);
    expect(double.fxN).toBeGreaterThan(single.fxN);
    expect(double.fxN).toBeLessThan(single.fxN * 1.95);
    expect(tirePeakMu(gt3Tire, 6400, 1)).toBeLessThan(tirePeakMu(gt3Tire, 3200, 1));
    expect(tirePeakMu(gt3Tire, 1600, 1)).toBeGreaterThan(tirePeakMu(gt3Tire, 3200, 1));
  });

  it('kombinalt csuszas: az eredo nem lepi tul a csucserot (surlodasi kor)', () => {
    const out = blankTireForce();
    for (const kappa of [-0.3, -0.13, -0.05, 0.05, 0.13, 0.3, 0.8]) {
      for (const alpha of [-0.3, -0.15, -0.05, 0.05, 0.15, 0.3]) {
        combinedTireForce(gt3Tire, 3500, kappa, alpha, 1, out);
        const resultant = Math.sqrt(
          (out.fxN / gt3Tire.muLongFactor) ** 2 + (out.fyN / gt3Tire.muLatFactor) ** 2,
        );
        const peakN = out.muEffective * 3500;
        expect(resultant).toBeLessThanOrEqual(peakN * 1.001);
      }
    }
  });

  it('fekezes es kanyarodas ugyanazon a tartalekon osztozik', () => {
    const pureLat = blankTireForce();
    combinedTireForce(gt3Tire, 3200, 0, gt3Tire.slipAnglePeakRad, 1, pureLat);
    const combined = blankTireForce();
    combinedTireForce(gt3Tire, 3200, -gt3Tire.slipRatioPeak, gt3Tire.slipAnglePeakRad, 1, combined);
    expect(Math.abs(combined.fyN)).toBeLessThan(Math.abs(pureLat.fyN) * 0.85);
    expect(combined.fxN).toBeLessThan(0);
  });

  it('felulet-szorzó skalazza a csucsot', () => {
    const dry = blankTireForce();
    const grass = blankTireForce();
    combinedTireForce(gt3Tire, 3200, gt3Tire.slipRatioPeak, 0, 1, dry);
    combinedTireForce(gt3Tire, 3200, gt3Tire.slipRatioPeak, 0, 0.45, grass);
    expect(grass.fxN).toBeCloseTo(dry.fxN * 0.45, 4);
  });

  it('pacejkaShape csucsa u=1 kornyeken 1', () => {
    let peakU = 0;
    let peakV = 0;
    for (let u = 0; u <= 3; u += 0.005) {
      const v = pacejkaShape(u, gt3Tire);
      if (v > peakV) {
        peakV = v;
        peakU = u;
      }
    }
    expect(peakU).toBeGreaterThan(0.85);
    expect(peakU).toBeLessThan(1.2);
    expect(peakV).toBeCloseTo(1, 2);
  });
});

describe('csuszas-kinematika es relaxacio', () => {
  it('kappa es alpha keplete', () => {
    const out = new Float64Array(2);
    slipKinematics(20, 0, 20 / 0.35, 0.35, out);
    expect(out[0]).toBeCloseTo(0, 9);
    expect(out[1]).toBeCloseTo(0, 9);
    slipKinematics(20, 2, (20 * 1.1) / 0.35, 0.35, out);
    expect(out[0]).toBeCloseTo(0.1, 9);
    expect(out[1] as number).toBeLessThan(0);
  });

  it('relaxacio idoallandoja sigma/v', () => {
    // v = 20 m/s, sigma = 0,4 m -> tau = 20 ms; tau ido alatt 63%.
    let value = 0;
    const dt = 1 / 1200;
    for (let i = 0; i < 24; i++) {
      value = relaxSlip(value, 1, 20, 20 / 0.35, 0.35, 0.4, dt);
    }
    expect(value).toBeGreaterThan(0.58);
    expect(value).toBeLessThan(0.68);
  });
});

describe('kis sebessegu ag', () => {
  it('allo kerekre hato ero a csuszassal szemben, korlatozva', () => {
    const out = blankTireForce();
    // Auto 0,5 m/s-mal csuszik elore, kerek all (blokkolva).
    tireForce(gt3Tire, 3200, -0.25, 0, 0.5, 0, 0, 0.35, 1, 1 / 240, out);
    expect(out.fxN).toBeLessThan(0);
    expect(Math.abs(out.fxN)).toBeLessThanOrEqual(gt3Tire.mu0 * 3200 * 1.01);
  });

  it('az atmenet folytonos 1 es 3 m/s kozott', () => {
    let prevFx = Number.NaN;
    for (let v = 0.2; v <= 5; v += 0.2) {
      const out = blankTireForce();
      const omega = (v * 0.9) / 0.35;
      tireForce(gt3Tire, 3200, -0.1, 0, v, 0, omega, 0.35, 1, 1 / 240, out);
      if (!Number.isNaN(prevFx)) {
        expect(Math.abs(out.fxN - prevFx)).toBeLessThan(1200);
      }
      prevFx = out.fxN;
    }
  });

  it('nincs ero erintkezes nelkul', () => {
    const out = blankTireForce();
    tireForce(gt3Tire, 0, 0.2, 0.1, 20, 1, 60, 0.35, 1, 1 / 240, out);
    expect(out.fxN).toBe(0);
    expect(out.fyN).toBe(0);
  });
});

describe('mindharom keverek betoltodik es ertelmes', () => {
  it('slick-gt3 / slick-formula / slick-hypercar', () => {
    for (const id of ['slick-gt3', 'slick-formula', 'slick-hypercar']) {
      const tire = loadTire(id);
      expect(tire.mu0).toBeGreaterThan(1.4);
      expect(tire.mu0).toBeLessThan(2.1);
      expect(tire.relaxationLongM).toBeGreaterThanOrEqual(0.2);
      expect(tire.relaxationLongM).toBeLessThanOrEqual(0.6);
      expect(tire.sourceNote.length).toBeGreaterThan(10);
    }
  });
});
