/**
 * W09 forgatókönyv-tesztek: AI köridő vs sebességprofil-jóslat (W09-G3),
 * determinizmus FPS-függetlenül (QG-SIM-01), gumiszalag-mentesség
 * (SC-RACE-NOBAND), előzés, visszatérés, mezőnypróba (QG-AI-01).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { skillFromLevel } from '../../src/sim/ai/params';
import { RaceHarness, type RaceEntryConfig } from '../../src/sim/race/harness';
import { TrackQuery } from '../../src/sim/track/query';
import type { TrackData } from '../../src/sim/track/types';
import { loadClassParams } from './maneuvers/pad';

const root = join(__dirname, '..', '..');

function loadTrack(id: string): TrackData {
  return JSON.parse(readFileSync(join(root, 'data/tracks', id, 'track.json'), 'utf8')) as TrackData;
}

function aiEntries(count: number, skillFor: (index: number) => number): RaceEntryConfig[] {
  const params = loadClassParams(root, 'gt3');
  return Array.from({ length: count }, (_, i) => ({
    carId: i + 1,
    params,
    skill: skillFromLevel(skillFor(i)),
  }));
}

describe('W09-G3: AI köridő vs profiljóslat', () => {
  it('GT3 ace mindkét kontrollpályán tiszta kör, eltérés < 3%', { timeout: 300_000 }, () => {
    for (const trackId of ['apex-oval', 'apex-test']) {
      const query = new TrackQuery(loadTrack(trackId));
      const harness = new RaceHarness(query, {
        laps: 2,
        seed: 42,
        entries: aiEntries(1, () => 1),
        maxSimSec: 600,
      });
      const result = harness.run();
      expect(result.finishedAll).toBe(true);
      expect(result.contacts).toBe(0);
      expect(result.wallHits).toBe(0);
      expect(result.resets).toBe(0);
      const laps = result.lapTimesSec.get(1) ?? [];
      expect(laps).toHaveLength(2);
      const profile = result.profiles.get('gt3');
      const predicted = profile?.predictedLapSec ?? 0;
      const best = Math.min(...laps);
      const deviation = Math.abs(best - predicted) / predicted;
      console.log(
        trackId,
        'predicted',
        predicted.toFixed(2),
        'laps',
        laps.map((l) => l.toFixed(2)).join('/'),
        'dev%',
        (deviation * 100).toFixed(2),
      );
      expect(deviation).toBeLessThan(0.03);
    }
  });

  it('képesség monoton: 0.92 < 0.96 < 1.00 köridőben', { timeout: 300_000 }, () => {
    const bestBySkill: number[] = [];
    for (const skill of [0.92, 0.96, 1]) {
      const query = new TrackQuery(loadTrack('apex-oval'));
      const harness = new RaceHarness(query, {
        laps: 2,
        seed: 42,
        entries: aiEntries(1, () => skill),
        maxSimSec: 600,
      });
      const result = harness.run();
      expect(result.finishedAll).toBe(true);
      bestBySkill.push(Math.min(...(result.lapTimesSec.get(1) ?? [Infinity])));
    }
    console.log('skill best laps', bestBySkill.map((l) => l.toFixed(2)).join(' '));
    expect(bestBySkill[0] as number).toBeGreaterThan(bestBySkill[1] as number);
    expect(bestBySkill[1] as number).toBeGreaterThan(bestBySkill[2] as number);
  });
});

describe('QG-SIM-01 / SC-RACE-DET: determinizmus', () => {
  it('azonos hash 30/60/144 FPS és ismétlés mellett', { timeout: 600_000 }, () => {
    const hashes: string[] = [];
    for (const renderFps of [30, 60, 144, 60]) {
      const query = new TrackQuery(loadTrack('apex-oval'));
      const harness = new RaceHarness(query, {
        laps: 1,
        seed: 20261222,
        entries: aiEntries(6, (i) => 1 - i * 0.01),
        renderFps,
        maxSimSec: 600,
      });
      const result = harness.run();
      expect(result.finishedAll).toBe(true);
      hashes.push(`${result.logHash}/${result.stateHash}`);
    }
    console.log('det hashes', hashes.join(' '));
    expect(new Set(hashes).size).toBe(1);
  });
});

describe('SC-RACE-NOBAND: nincs gumiszalag', () => {
  it('távoli szellem-autó nem változtatja az AI köridőket', { timeout: 600_000 }, () => {
    const baseQuery = new TrackQuery(loadTrack('apex-oval'));
    const base = new RaceHarness(baseQuery, {
      laps: 1,
      seed: 777,
      entries: aiEntries(6, (i) => 1 - i * 0.01),
      maxSimSec: 600,
    }).run();
    const params = loadClassParams(root, 'gt3');
    const ghostQuery = new TrackQuery(loadTrack('apex-oval'));
    const withGhost = new RaceHarness(ghostQuery, {
      laps: 1,
      seed: 777,
      entries: [
        ...aiEntries(6, (i) => 1 - i * 0.01),
        {
          carId: 99,
          params,
          ghost: true,
          startSM: 1200,
          startLateralM: 25,
          scripted: (_tick, _self, out) => {
            out.throttle = 0;
            out.brake = 1;
            out.steer = 0;
          },
        },
      ],
      maxSimSec: 900,
    }).run();
    for (let carId = 1; carId <= 6; carId++) {
      expect(withGhost.lapTimesSec.get(carId)).toEqual(base.lapTimesSec.get(carId));
    }
  });
});

describe('forgalom és visszatérés', () => {
  it('gyorsabb AI megelőzi a lassabbat (legfeljebb enyhe érintéssel)', { timeout: 300_000 }, () => {
    const query = new TrackQuery(loadTrack('apex-oval'));
    const harness = new RaceHarness(query, {
      laps: 2,
      seed: 42,
      entries: aiEntries(2, (i) => (i === 0 ? 0.9 : 1)),
      maxSimSec: 600,
    });
    const result = harness.run();
    expect(result.finishedAll).toBe(true);
    expect(result.contacts).toBeLessThanOrEqual(3);
    const results = result.director.results();
    expect(results[0]?.carId).toBe(2);
  });

  it(
    'pályán kívülről induló AI teleport nélkül visszatér és kört teljesít',
    { timeout: 300_000 },
    () => {
      const query = new TrackQuery(loadTrack('apex-oval'));
      const params = loadClassParams(root, 'gt3');
      const harness = new RaceHarness(query, {
        laps: 1,
        seed: 42,
        entries: [
          {
            carId: 1,
            params,
            skill: skillFromLevel(1),
            startLateralM: 14,
            startSpeedMps: 8,
          },
        ],
        maxSimSec: 600,
      });
      const result = harness.run();
      expect(result.finishedAll).toBe(true);
      expect(result.resets).toBe(0);
    },
  );
});

describe('QG-AI-01: mezőnypróba 20 autó', () => {
  it('apex-oval 20x2 érintés és reset nélkül', { timeout: 600_000 }, () => {
    const query = new TrackQuery(loadTrack('apex-oval'));
    const harness = new RaceHarness(query, {
      laps: 2,
      seed: 20261222,
      entries: aiEntries(20, (i) => 1 - i * 0.004),
      maxSimSec: 900,
    });
    const result = harness.run();
    console.log(
      'field oval contacts',
      result.contacts,
      'wall',
      result.wallHits,
      'resets',
      result.resets,
      'stuck',
      result.stuckEpisodes,
    );
    expect(result.finishedAll).toBe(true);
    expect(result.contacts).toBe(0);
    expect(result.resets).toBe(0);
  });

  it('apex-test 20x2 célba érés (érintésszám evidence-ben jelentve)', { timeout: 600_000 }, () => {
    const query = new TrackQuery(loadTrack('apex-test'));
    const harness = new RaceHarness(query, {
      laps: 2,
      seed: 20261222,
      entries: aiEntries(20, (i) => 1 - i * 0.004),
      maxSimSec: 900,
    });
    const result = harness.run();
    console.log(
      'field test contacts',
      result.contacts,
      'perCarLap',
      (result.contacts / 20).toFixed(2),
      'wall',
      result.wallHits,
      'resets',
      result.resets,
      'stuck',
      result.stuckEpisodes,
    );
    expect(result.finishedAll).toBe(true);
  });
});
