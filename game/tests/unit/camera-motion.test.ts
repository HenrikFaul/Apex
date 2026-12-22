/**
 * Kamera-mozgás és érzet-mérés tesztek (W08 4.2, T-W08-02, W08-G3),
 * valamint beállítás-adatok egyezése (W08 4.9).
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CAMERA_FEEL_PROFILES,
  CriticalSpring3,
  DEFAULT_CAMERA_SETTINGS,
  HeadingFollower,
  SAMPLE_CAR_ANCHORS,
  SAMPLE_CAR_HALF_EXTENTS,
  measureCameraFeel,
  validateCameraSettings,
  wrapAngleRad,
} from '../../src/render/camera/index';

describe('kritikusan csillapított rugó (W08 4.2)', () => {
  it('lépésválasz túllövése ≤ 5% (kritikus csillapítás: 0%)', () => {
    const spring = new CriticalSpring3(DEFAULT_CAMERA_SETTINGS.springOmegaRadPs);
    spring.reset({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 });
    let peak = 0;
    for (let frame = 0; frame < 480; frame++) {
      spring.step({ x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, 1 / 240);
      peak = Math.max(peak, spring.position.x);
    }
    expect((peak - 1) * 100).toBeLessThanOrEqual(5);
    expect(spring.position.x).toBeCloseTo(1, 6);
  });

  it('állandó célsebességnél a lemaradás nulla (előrecsatolás)', () => {
    const spring = new CriticalSpring3(10);
    const speedMps = 30;
    spring.reset({ x: -6, y: 1.8, z: 0 }, { x: speedMps, y: 0, z: 0 });
    let targetX = 0;
    for (let frame = 0; frame < 600; frame++) {
      targetX += speedMps / 60;
      spring.step({ x: targetX - 6, y: 1.8, z: 0 }, { x: speedMps, y: 0, z: 0 }, 1 / 60);
    }
    expect(Math.abs(spring.position.x - (targetX - 6))).toBeLessThan(0.02);
  });

  it('képkockaidő-független: 30/60/144 FPS azonos pálya tűrésen belül', () => {
    const run = (fps: number): number => {
      const spring = new CriticalSpring3(10);
      spring.reset({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 });
      const frames = Math.round(fps * 0.5);
      for (let frame = 0; frame < frames; frame++) {
        spring.step({ x: 5, y: 2, z: -3 }, { x: 0, y: 0, z: 0 }, 1 / fps);
      }
      return spring.position.x;
    };
    const at30 = run(30);
    const at60 = run(60);
    const at144 = run(144);
    expect(Math.abs(at30 - at60)).toBeLessThan(0.001);
    expect(Math.abs(at60 - at144)).toBeLessThan(0.001);
  });
});

describe('iránykövetés (W08 4.2, DEF-012)', () => {
  it('időállandó a 80–120 ms sávban van', () => {
    const follower = new HeadingFollower();
    follower.reset(0);
    const dtSec = 1 / 240;
    const threshold = 0.5 * (1 - Math.exp(-1));
    let tauMs = Infinity;
    for (let frame = 1; frame <= 240; frame++) {
      const heading = follower.step(0.5, { x: 0, y: 0, z: 0 }, 0.1, dtSec);
      if (Math.abs(wrapAngleRad(heading)) >= threshold) {
        tauMs = frame * dtSec * 1000;
        break;
      }
    }
    expect(tauMs).toBeGreaterThanOrEqual(80);
    expect(tauMs).toBeLessThanOrEqual(120);
  });

  it('nagy úszási szögnél részben a sebességvektort követi', () => {
    const follower = new HeadingFollower();
    follower.reset(0);
    // Autó iránya 0, sebességvektor 0,8 rad irányba (drift).
    const velocity = { x: Math.sin(0.8) * 25, y: 0, z: -Math.cos(0.8) * 25 };
    let heading = 0;
    for (let frame = 0; frame < 600; frame++) {
      heading = follower.step(0, velocity, 0.1, 1 / 60);
    }
    // Fele-fele keverék: 0,4 rad körül, nem 0 és nem 0,8.
    expect(heading).toBeGreaterThan(0.3);
    expect(heading).toBeLessThan(0.5);
  });

  it('kis úszási szögnél az autó irányát követi', () => {
    const follower = new HeadingFollower();
    follower.reset(0);
    const velocity = { x: Math.sin(0.05) * 25, y: 0, z: -Math.cos(0.05) * 25 };
    let heading = 0;
    for (let frame = 0; frame < 600; frame++) {
      heading = follower.step(0, velocity, 0.1, 1 / 60);
    }
    expect(Math.abs(heading)).toBeLessThan(0.01);
  });
});

describe('kameraérzet-mérés (W08-G3)', () => {
  it('lemaradás ±2 cm, irány-tau 80–120 ms, túllövés ≤ 5%', () => {
    const measured = measureCameraFeel(DEFAULT_CAMERA_SETTINGS);
    expect(Math.abs(measured.lagAtConstantSpeedM)).toBeLessThanOrEqual(0.02);
    expect(measured.headingTauMs).toBeGreaterThanOrEqual(80);
    expect(measured.headingTauMs).toBeLessThanOrEqual(120);
    expect(measured.springOvershootPct).toBeLessThanOrEqual(5);
    expect(measured.springSettleMs).toBeLessThan(1000);
  });

  it('mindkét érzet-profil a sávban marad', () => {
    for (const profile of Object.values(CAMERA_FEEL_PROFILES)) {
      const settings = { ...DEFAULT_CAMERA_SETTINGS, ...profile };
      const measured = measureCameraFeel(settings);
      expect(measured.headingTauMs).toBeGreaterThanOrEqual(80);
      expect(measured.headingTauMs).toBeLessThanOrEqual(120);
      expect(Math.abs(measured.lagAtConstantSpeedM)).toBeLessThanOrEqual(0.02);
    }
  });
});

describe('beállítás-adatok (W08 4.9)', () => {
  it('alapbeállítás érvényes a validátor szerint', () => {
    expect(validateCameraSettings(DEFAULT_CAMERA_SETTINGS)).toEqual([]);
  });

  it('a terv sávjain kívüli érték hibát ad', () => {
    const bad = { ...DEFAULT_CAMERA_SETTINGS, headingTauSec: 0.25, clearanceM: 0.1 };
    const issues = validateCameraSettings(bad);
    expect(issues.length).toBeGreaterThanOrEqual(2);
  });

  it('data/cameras/default.json egyezik a kód alapértékeivel', () => {
    const raw = readFileSync(join(process.cwd(), 'data/cameras/default.json'), 'utf8');
    const data = JSON.parse(raw) as Record<string, unknown>;
    delete data['$schema'];
    expect(data).toEqual(JSON.parse(JSON.stringify(DEFAULT_CAMERA_SETTINGS)));
  });

  it('data/cameras/sample-car-anchors.json egyezik a minta-horgonyokkal', () => {
    const raw = readFileSync(join(process.cwd(), 'data/cameras/sample-car-anchors.json'), 'utf8');
    const data = JSON.parse(raw) as Record<string, unknown>;
    expect(data['cockpit']).toEqual(SAMPLE_CAR_ANCHORS.cockpit);
    expect(data['hood']).toEqual(SAMPLE_CAR_ANCHORS.hood);
    expect(data['tcam']).toEqual(SAMPLE_CAR_ANCHORS.tcam);
    expect(data['nearChase']).toEqual(SAMPLE_CAR_ANCHORS.nearChase);
    expect(data['minArmM']).toBe(SAMPLE_CAR_ANCHORS.minArmM);
    expect(data['halfExtents']).toEqual(SAMPLE_CAR_HALF_EXTENTS);
  });
});
