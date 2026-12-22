import { describe, expect, it } from 'vitest';
import { bakeTrack, F } from '../../src/sim/track/bake';
import { computeSpeedProfile, generateRacingLine } from '../../src/sim/track/racing-line';
import type { VehicleClassLimits } from '../../src/sim/track/racing-line';
import { makeTrack, stadiumPoints } from './track-helpers';

const limits: VehicleClassLimits = {
  maxSpeedMps: 80,
  maxLateralAccelMps2: 16,
  maxBrakeDecelMps2: 14,
  maxAccelMps2: 9,
};

describe('idealis iv v0 (W05 4.8)', () => {
  const baked = bakeTrack(makeTrack(stadiumPoints(400, 180)));
  const result = generateRacingLine(baked, limits);

  it('az iv minden mintan a palyan belul van, biztonsagi tavolsaggal', () => {
    for (let i = 0; i < baked.count; i++) {
      const offset = result.lateralOffsetsM[i] as number;
      expect(offset).toBeLessThanOrEqual(baked.at(i, F.widthLeft) - 1.6 + 1e-9);
      expect(offset).toBeGreaterThanOrEqual(-(baked.at(i, F.widthRight) - 1.6) - 1e-9);
    }
  });

  it('az iv folytonos: szomszedos mintak kozott nincs ugras', () => {
    for (let i = 0; i < baked.count; i++) {
      const next = result.lateralOffsetsM[(i + 1) % baked.count] as number;
      expect(Math.abs(next - (result.lateralOffsetsM[i] as number))).toBeLessThan(0.2);
    }
  });

  it('kanyarban az iv a belso oldal fele huz, egyenesen szelre tart', () => {
    let minOffset = Infinity;
    let maxOffset = -Infinity;
    for (const offset of result.lateralOffsetsM) {
      minOffset = Math.min(minOffset, offset);
      maxOffset = Math.max(maxOffset, offset);
    }
    // A stadion ket iranyban is fordul a ket vegforditoban a kozepvonalhoz
    // kepest azonos oldalon van a belso iv, tehat az offset egyoldalu.
    expect(Math.max(Math.abs(minOffset), Math.abs(maxOffset))).toBeGreaterThan(3);
  });

  it('a profil lassulasa es gyorsulasa a korlaton belul van', () => {
    const step = baked.stepM;
    for (let i = 0; i < baked.count; i++) {
      const v = result.speedMps[i] as number;
      const next = result.speedMps[(i + 1) % baked.count] as number;
      const decel = (v * v - next * next) / (2 * step);
      const accel = (next * next - v * v) / (2 * step);
      expect(decel).toBeLessThanOrEqual(limits.maxBrakeDecelMps2 + 1e-6);
      expect(accel).toBeLessThanOrEqual(limits.maxAccelMps2 + 1e-6);
      expect(v).toBeLessThanOrEqual(limits.maxSpeedMps + 1e-9);
      expect(v).toBeGreaterThan(0);
    }
  });
});

describe('sebessegprofil fekpont (W05 7.2)', () => {
  it('egyenes-kanyar-egyenes: a fekpont a szamolt helyen van', () => {
    // 1400 minta, 1 m lepes; a 600..700 szakasz R=50 m kanyar.
    const curvature = new Float64Array(1400);
    for (let i = 600; i < 700; i++) curvature[i] = 1 / 50;
    const profile = computeSpeedProfile(curvature, 1, limits);
    const cornerSpeed = Math.sqrt(limits.maxLateralAccelMps2 * 50);
    expect(profile[650]).toBeCloseTo(cornerSpeed, 6);
    expect(profile[100]).toBeCloseTo(limits.maxSpeedMps, 6);
    // Fekut 80 -> cornerSpeed 14 m/s^2 lassulassal:
    const brakeDistance =
      (limits.maxSpeedMps ** 2 - cornerSpeed ** 2) / (2 * limits.maxBrakeDecelMps2);
    const brakeStart = 600 - brakeDistance;
    let firstBelowMax = -1;
    for (let i = 300; i < 600; i++) {
      if ((profile[i] as number) < limits.maxSpeedMps - 0.01) {
        firstBelowMax = i;
        break;
      }
    }
    expect(Math.abs(firstBelowMax - brakeStart)).toBeLessThan(3);
    // A kanyar elott kozvetlenul mar a kanyarsebesseg korul jarunk.
    expect(profile[599]).toBeLessThan(cornerSpeed + 1);
    // Gyorsulas a kanyar utan korlatozott.
    const accelDistance = (limits.maxSpeedMps ** 2 - cornerSpeed ** 2) / (2 * limits.maxAccelMps2);
    expect(profile[Math.floor(700 + accelDistance) + 5]).toBeCloseTo(limits.maxSpeedMps, 1);
  });

  it('allando gorbuletu koron allando sebesseg', () => {
    const curvature = new Float64Array(628).fill(1 / 100);
    const profile = computeSpeedProfile(curvature, 1, limits);
    for (const v of profile) expect(v).toBeCloseTo(40, 6);
  });
});
