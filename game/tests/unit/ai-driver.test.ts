/**
 * AI-vezető és sebességprofil egységtesztek (W09 T-W09-06..10, W09-G3/G4).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { AiDriver, wrapS, type AiSelfState, type NearbyCar } from '../../src/sim/ai/driver';
import {
  AI_DIFFICULTY_PACKS,
  DEFAULT_AI_PARAMS,
  parseAiParams,
  skillFromLevel,
} from '../../src/sim/ai/params';
import {
  buildSpeedProfile,
  conditionOffsets,
  envelopeFromVehicle,
  predictedSectorSec,
} from '../../src/sim/ai/speed-profile';
import { createDriverCommand } from '../../src/sim/input/types';
import { TrackQuery } from '../../src/sim/track/query';
import type { TrackData } from '../../src/sim/track/types';
import { loadClassParams } from '../sim/maneuvers/pad';
import { makeTrack, stadiumPoints } from './track-helpers';

const root = join(__dirname, '..', '..');

function loadTrack(id: string): TrackData {
  return JSON.parse(readFileSync(join(root, 'data/tracks', id, 'track.json'), 'utf8')) as TrackData;
}

function selfState(patch: Partial<AiSelfState> = {}): AiSelfState {
  return {
    sM: 100,
    lateralM: 0,
    posXM: 0,
    posZM: 0,
    headingRad: 0,
    speedMps: 30,
    forwardSpeedMps: 30,
    bodySlipRad: 0,
    yawRateRadPs: 0,
    maxLateralAccelMps2: 14,
    gear: 3,
    wheelbaseM: 2.7,
    maxSteerAngleRad: 0.55,
    carWidthM: 2,
    carLengthM: 4.7,
    offTrack: false,
    ...patch,
  };
}

describe('ívkövetés alapjai', () => {
  it('körbefordulás példa: 4927 m-es körön 4920 + 25 -> 18', () => {
    expect(wrapS(4920 + 25, 4927)).toBe(18);
    expect(wrapS(-5, 4927)).toBe(4922);
  });

  it('nehézség monoton: képesség, fékbátorság, reakció, zaj', () => {
    const low = skillFromLevel(0.9);
    const high = skillFromLevel(1);
    expect(high.skill01).toBeGreaterThan(low.skill01);
    expect(high.brakeCourageM).toBeGreaterThan(low.brakeCourageM);
    expect(high.reactionMaxSec).toBeLessThan(low.reactionMaxSec);
    expect(high.consistencyNoise01).toBeLessThan(low.consistencyNoise01);
    expect(skillFromLevel(0.5).skill01).toBe(0.9);
    expect(skillFromLevel(1.5).skill01).toBe(1);
    expect(AI_DIFFICULTY_PACKS['ace']?.skill01).toBe(1);
  });

  it('data/ai/params.json egyezik a kódbeli alapértékekkel', () => {
    const raw = JSON.parse(readFileSync(join(root, 'data/ai/params.json'), 'utf8')) as {
      params: unknown;
    };
    expect(parseAiParams(raw.params)).toEqual(DEFAULT_AI_PARAMS);
    expect(() => parseAiParams({})).toThrow();
    expect(() => parseAiParams(null)).toThrow();
  });
});

describe('sebességprofil v1', () => {
  it('profil a burkon belül marad mindkét kontrollpályán', () => {
    const gt3 = loadClassParams(root, 'gt3');
    const envelope = envelopeFromVehicle(gt3);
    for (const trackId of ['apex-oval', 'apex-test']) {
      const query = new TrackQuery(loadTrack(trackId));
      const profile = buildSpeedProfile(query.baked, envelope);
      expect(profile.predictedLapSec).toBeGreaterThan(20);
      for (let i = 0; i < profile.speedMps.length; i += 13) {
        const v = profile.speedMps[i] as number;
        const k = Math.abs(profile.curvaturePerM[i] as number);
        expect(v).toBeLessThanOrEqual(envelope.topSpeedMps + 0.01);
        // Oldaligény a burok alatt (dk/ds büntetéssel még szigorúbb).
        expect(v * v * k).toBeLessThanOrEqual(envelope.lateralAccelMps2(v) * 1.02);
      }
      // Szektorjóslatok összege közelíti a körjóslatot.
      const bounds = [0, ...query.track.timing.sectorBoundariesSM, query.lengthM];
      let sum = 0;
      for (let i = 0; i < bounds.length - 1; i++) {
        sum += predictedSectorSec(profile, bounds[i] as number, bounds[i + 1] as number);
      }
      expect(Math.abs(sum - profile.predictedLapSec)).toBeLessThan(1.5);
    }
  });

  it('burok osztályonként eltér és sebességfüggő', () => {
    const gt3 = envelopeFromVehicle(loadClassParams(root, 'gt3'));
    const formula = envelopeFromVehicle(loadClassParams(root, 'formula'));
    expect(formula.topSpeedMps).toBeGreaterThan(gt3.topSpeedMps);
    expect(formula.lateralAccelMps2(50)).toBeGreaterThan(gt3.lateralAccelMps2(50));
    expect(gt3.brakeDecelMps2(50)).toBeGreaterThan(gt3.brakeDecelMps2(10));
    expect(gt3.accelMps2(10)).toBeGreaterThan(gt3.accelMps2(60));
  });

  it('ív-kondicionálás meredekség-korlátot tart', () => {
    const raw = new Float64Array(200);
    for (let i = 0; i < 200; i++) raw[i] = i % 20 < 10 ? 4.4 : -4.4;
    const conditioned = conditionOffsets(raw, 1);
    for (let i = 0; i < 200; i++) {
      const diff = Math.abs((conditioned[(i + 1) % 200] as number) - (conditioned[i] as number));
      expect(diff).toBeLessThanOrEqual(0.141);
    }
  });
});

describe('AI parancs', () => {
  function makeDriver(skill = 1) {
    const query = new TrackQuery(makeTrack(stadiumPoints(200, 100)));
    const gt3 = loadClassParams(root, 'gt3');
    const profile = buildSpeedProfile(query.baked, envelopeFromVehicle(gt3));
    const driver = new AiDriver(query, profile, skillFromLevel(skill), 42, 1);
    const pos = { x: 0, y: 0, z: 0 };
    query.positionAt(100, profile.offsetAt(100), pos);
    const ahead = { x: 0, y: 0, z: 0 };
    query.positionAt(110, profile.offsetAt(110), ahead);
    const heading = Math.atan2(ahead.x - pos.x, -(ahead.z - pos.z));
    const self = selfState({
      sM: 100,
      lateralM: profile.offsetAt(100),
      posXM: pos.x,
      posZM: pos.z,
      headingRad: heading,
    });
    return { query, profile, driver, self };
  }

  it('rajt előtt fék tart, reakcióidő után indul', () => {
    const { driver, self } = makeDriver();
    const out = createDriverCommand();
    driver.step(
      self,
      [],
      { driveEnabled: false, lightsOutAgeSec: -1, yellowAhead: false },
      1 / 120,
      out,
    );
    expect(out.brake).toBeGreaterThan(0);
    expect(driver.debug.behavior).toBe('grid');
    driver.step(
      self,
      [],
      { driveEnabled: true, lightsOutAgeSec: 0, yellowAhead: false },
      1 / 120,
      out,
    );
    expect(out.throttle).toBe(0);
    const stopped = { ...self, speedMps: 0, forwardSpeedMps: 0 };
    driver.step(
      stopped,
      [],
      { driveEnabled: true, lightsOutAgeSec: driver.reactionTimeSec + 0.1, yellowAhead: false },
      1 / 120,
      out,
    );
    expect(out.throttle).toBeGreaterThan(0.5);
    expect(driver.reactionTimeSec).toBeGreaterThanOrEqual(0.15);
    expect(driver.reactionTimeSec).toBeLessThanOrEqual(0.4);
  });

  it('távoli autó nem befolyásolja a parancsot (nincs gumiszalag)', () => {
    const a = makeDriver();
    const b = makeDriver();
    const outA = createDriverCommand();
    const outB = createDriverCommand();
    const context = { driveEnabled: true, lightsOutAgeSec: 30, yellowAhead: false };
    const farCar: NearbyCar = {
      carId: 99,
      sM: a.self.sM + 400,
      lateralM: 0,
      speedMps: 10,
      widthM: 2,
      lengthM: 4.7,
    };
    for (let i = 0; i < 12; i++) {
      a.driver.step(a.self, [], context, 1 / 120, outA);
      b.driver.step(b.self, [farCar], context, 1 / 120, outB);
    }
    expect(outB).toEqual(outA);
  });

  it('közeli lassabb autó forgalmi plafont ad', () => {
    const { driver, self } = makeDriver();
    const out = createDriverCommand();
    // Sárga zászló alatt nincs előzés: forgalmi plafonnak kell jönnie.
    const context = { driveEnabled: true, lightsOutAgeSec: 30, yellowAhead: true };
    const slowAhead: NearbyCar = {
      carId: 2,
      sM: self.sM + 18,
      lateralM: self.lateralM,
      speedMps: 15,
      widthM: 2,
      lengthM: 4.7,
    };
    for (let i = 0; i < 8; i++) driver.step(self, [slowAhead], context, 1 / 120, out);
    expect(driver.debug.trafficCapMps).toBeLessThan(30);
    expect(driver.debug.targetSpeedMps).toBeLessThanOrEqual(driver.debug.trafficCapMps);
  });

  it('sárga zászló lassít', () => {
    const a = makeDriver();
    const b = makeDriver();
    const out = createDriverCommand();
    for (let i = 0; i < 8; i++) {
      a.driver.step(
        a.self,
        [],
        { driveEnabled: true, lightsOutAgeSec: 30, yellowAhead: false },
        1 / 120,
        out,
      );
      b.driver.step(
        b.self,
        [],
        { driveEnabled: true, lightsOutAgeSec: 30, yellowAhead: true },
        1 / 120,
        out,
      );
    }
    expect(b.driver.debug.targetSpeedMps).toBeLessThan(a.driver.debug.targetSpeedMps);
  });

  it('megpördüléskor megáll, beragadáskor tolat', () => {
    const { driver, self } = makeDriver();
    const out = createDriverCommand();
    const context = { driveEnabled: true, lightsOutAgeSec: 30, yellowAhead: false };
    driver.step({ ...self, bodySlipRad: 1.2 }, [], context, 1 / 120, out);
    expect(driver.debug.behavior).toBe('spin-stop');
    expect(out.brake).toBe(1);

    const stuck = makeDriver();
    const stopped = { ...stuck.self, speedMps: 0, forwardSpeedMps: 0 };
    for (let i = 0; i < 120 * 8; i++) stuck.driver.step(stopped, [], context, 1 / 120, out);
    expect(['stuck-reverse', 'reverse', 'race', 'recover']).toContain(stuck.driver.debug.behavior);
  });
});
