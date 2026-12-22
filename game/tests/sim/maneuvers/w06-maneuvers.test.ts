/**
 * W06 manover-tesztpad elfogadasi tesztjei (W06 4.9, 4.10, 8. fejezet).
 * A celsavok a sprintleiras tablazatabol valok; a mert ertekek a
 * pad.ts manover-futtatoibol jonnek (ugyanaz a forras, mint az
 * evidence/W06 bizonyitek).
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { TrackData } from '../../../src/sim/track/types';
import {
  CLASS_IDS,
  STEP_STEER_RAD,
  loadAllClassParams,
  maneuverAccel,
  maneuverBrake,
  maneuverDrift,
  maneuverFpsDeterminism,
  maneuverFuzz,
  maneuverKerb,
  maneuverLiftOff,
  maneuverOnTrack,
  maneuverRest,
  maneuverSkidpad,
  maneuverSlalom,
  maneuverStepSteer,
  maneuverWall,
} from './pad';
import type { ClassId } from './pad';

const gameRoot = process.cwd();
const classes = loadAllClassParams(gameRoot);

/** W06 4.9 celsavok osztalyonkent. */
const BANDS: Record<
  ClassId,
  {
    zeroTo100: [number, number];
    zeroTo200: [number, number];
    topSpeedKmh: [number, number];
    brake200M: [number, number];
    brake100M: [number, number];
    latG150: [number, number];
    step63Ms: [number, number];
  }
> = {
  gt3: {
    zeroTo100: [3.2, 3.8],
    zeroTo200: [9.5, 11.5],
    topSpeedKmh: [280, 300],
    brake200M: [90, 115],
    brake100M: [25, 32],
    latG150: [1.5, 2.0],
    step63Ms: [80, 180],
  },
  formula: {
    zeroTo100: [2.4, 2.9],
    zeroTo200: [4.8, 5.8],
    topSpeedKmh: [320, 340],
    brake200M: [55, 75],
    brake100M: [17, 22],
    latG150: [3.0, 4.0],
    step63Ms: [50, 120],
  },
  hypercar: {
    zeroTo100: [2.7, 3.2],
    zeroTo200: [7.0, 8.5],
    topSpeedKmh: [330, 345],
    brake200M: [75, 95],
    brake100M: [20, 26],
    latG150: [2.2, 2.9],
    step63Ms: [70, 150],
  },
};

function expectInBand(value: number, band: [number, number], label: string): void {
  expect(value, `${label}: ${value} nem a [${band[0]}, ${band[1]}] savban`).toBeGreaterThanOrEqual(
    band[0],
  );
  expect(value, `${label}: ${value} nem a [${band[0]}, ${band[1]}] savban`).toBeLessThanOrEqual(
    band[1],
  );
}

describe('W06-G1 osztalyonkenti celsavok (M-ACC, M-TOP, M-BRK, M-SKID, M-STEP)', () => {
  for (const classId of CLASS_IDS) {
    it(`${classId}: gyorsulas es vegsebesseg`, () => {
      const result = maneuverAccel(classes[classId]);
      expectInBand(result.zeroTo100Sec, BANDS[classId].zeroTo100, '0-100');
      expectInBand(result.zeroTo200Sec, BANDS[classId].zeroTo200, '0-200');
      expectInBand(result.topSpeedKmh, BANDS[classId].topSpeedKmh, 'vegsebesseg');
    });

    it(`${classId}: fekut modulalt fekkel, teljes fekkel hosszabb`, () => {
      const brake200 = maneuverBrake(classes[classId], 200, true);
      const brake100 = maneuverBrake(classes[classId], 100, true);
      const brake200Full = maneuverBrake(classes[classId], 200, false);
      expectInBand(brake200.distanceM, BANDS[classId].brake200M, 'fekut 200');
      expectInBand(brake100.distanceM, BANDS[classId].brake100M, 'fekut 100');
      expect(brake200Full.distanceM).toBeGreaterThan(brake200.distanceM);
      expect(brake200Full.lockSteps).toBeGreaterThan(50);
    });

    it(`${classId}: tartos oldalgyorsulas 150 m sugar`, () => {
      const skid = maneuverSkidpad(classes[classId], 150);
      expectInBand(skid.maxLatAccelG, BANDS[classId].latG150, 'oldalgyorsulas');
    });

    it(`${classId}: kormanyvalasz 120 km/h-nal`, () => {
      const stepResult = maneuverStepSteer(classes[classId], STEP_STEER_RAD[classId]);
      expectInBand(stepResult.timeTo63Ms, BANDS[classId].step63Ms, 'yaw 63%');
      expect(stepResult.overshootPct).toBeLessThanOrEqual(15);
    });
  }
});

describe('W06-G2 nyugalmi stabilitas (M-REST)', () => {
  for (const classId of CLASS_IDS) {
    it(`${classId}: allo auto 60 s alatt 1 cm-nel kevesebbet mozdul`, () => {
      const rest = maneuverRest(classes[classId], 60);
      expect(rest.displacementM).toBeLessThan(0.01);
      expect(rest.maxSpeedMps).toBeLessThan(0.01);
    });
  }
});

describe('QG-SIM-01 determinizmus (M-FPS)', () => {
  it('30/60/144 FPS mellett bitre azonos allapot-hash', () => {
    for (const classId of CLASS_IDS) {
      const result = maneuverFpsDeterminism(classes[classId]);
      expect(result.identical, `${classId}: ${JSON.stringify(result)}`).toBe(true);
    }
  });
});

describe('W06-G3 numerikus robusztussag (M-FUZZ, teszt-meret)', () => {
  it('120 000 seedelt veletlen lepes: nincs nem veges ertek', () => {
    const result = maneuverFuzz(classes.gt3, 120_000);
    expect(result.nonFiniteCount).toBe(0);
    expect(result.maxSpeedMps).toBeGreaterThan(10);
  }, 60_000);
});

describe('W06-G5 utkozes-epseg (M-WALL)', () => {
  it('fal 100 km/h-val 20 fokban: nincs atjutas, sebesseg csokken', () => {
    const result = maneuverWall(classes.gt3, 100, 20);
    expect(result.crossedWall).toBe(false);
    expect(result.maxBeyondM).toBeLessThan(0.02);
    expect(result.speedAfterMps).toBeLessThan(result.speedBeforeMps);
  });

  it('fal 350 km/h-val 45 fokban: nincs atjutas', () => {
    const result = maneuverWall(classes.gt3, 350, 45);
    expect(result.crossedWall).toBe(false);
    expect(result.maxBeyondM).toBeLessThan(0.02);
    expect(result.speedAfterMps).toBeLessThan(result.speedBeforeMps);
  });
});

describe('tovabbi manoverek (M-LIFT, M-KERB, M-SLALOM, drift)', () => {
  it('drift tarthato es visszaallithato (GT3)', () => {
    const drift = maneuverDrift(classes.gt3);
    expect(drift.sustainedSec).toBeGreaterThan(1.5);
    expect(drift.maxSlipAngleDeg).toBeGreaterThan(20);
    expect(drift.maxSlipAngleDeg).toBeLessThan(60);
    expect(drift.minSpeedDuringDriftMps).toBeGreaterThan(13);
    expect(drift.recovered).toBe(true);
  });

  it('gazelvetel terhelt kanyarban: korlatos yaw, visszall', () => {
    const lift = maneuverLiftOff(classes.gt3);
    expect(lift.finite).toBe(true);
    expect(lift.maxSlipAngleDeg).toBeLessThan(25);
    expect(lift.recovered).toBe(true);
  });

  it('razoko 100 km/h-val: nincs elszallas', () => {
    const kerb = maneuverKerb(classes.gt3);
    expect(kerb.maxCgHeightM).toBeLessThan(classes.gt3.cgHeightM + 0.15);
    expect(kerb.airborneSteps).toBeLessThan(30);
    expect(kerb.maxVerticalAccelMps2).toBeLessThan(40);
  });

  it('szlalom 30 m-es bojokkal: hibatlan kor', () => {
    const slalom = maneuverSlalom(classes.gt3);
    expect(slalom.gatesPassed).toBe(slalom.gatesTotal);
    expect(slalom.maxSpeedKmh).toBeGreaterThan(60);
  });
});

describe('integracio a W05 palyarendszerrel', () => {
  it('GT3 az apex-oval meropalyan parancsnaplobol', () => {
    const track = JSON.parse(
      readFileSync(join(gameRoot, 'data/tracks/apex-oval/track.json'), 'utf8'),
    ) as TrackData;
    const result = maneuverOnTrack(classes.gt3, track, 30);
    expect(result.finite).toBe(true);
    expect(result.distanceM).toBeGreaterThan(1000);
    expect(result.maxSpeedKmh).toBeGreaterThan(150);
  });
});
