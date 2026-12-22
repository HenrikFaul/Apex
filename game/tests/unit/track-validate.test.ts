import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { bakeTrack } from '../../src/sim/track/bake';
import type { TrackData } from '../../src/sim/track/types';
import {
  validateBoundaries,
  validateClosedLoop,
  validateCrossings,
  validateCurvatureJump,
  validateGates,
  validateGradient,
  validateGrid,
  validateMinRadius,
  validateNominalLength,
  validateOccupancySpec,
  validateParallelSpacing,
  validatePitLane,
  validateSelfIntersection,
  validateTrack,
  validateWidths,
} from '../../src/sim/track/validate';
import { circlePoints, cp, figureEightPoints, makeTrack, stadiumPoints } from './track-helpers';

const oval = (): TrackData => makeTrack(stadiumPoints(400, 180));
const rules = (issues: { rule: string }[]): string[] => issues.map((i) => i.rule);

describe('valid kontrollpalya', () => {
  it('az oval minden szabalyon atimegy', () => {
    const track = oval();
    expect(validateTrack(track)).toEqual([]);
  }, 30000);

  it('a sema-fajl letezik es a fo blokkokat irja elo', () => {
    const schema = JSON.parse(
      readFileSync(new URL('../../schemas/track.schema.json', import.meta.url), 'utf8'),
    ) as { required: string[]; properties: Record<string, unknown> };
    for (const block of [
      'meta',
      'centerline',
      'boundaries',
      'grid',
      'timing',
      'occupancy',
      'crossings',
    ]) {
      expect(schema.required).toContain(block);
      expect(schema.properties[block]).toBeDefined();
    }
  });
});

describe('hibas mintak szabalyankent (T-W05-01)', () => {
  it('zart hurok: tul keves / tul kozeli kontrollpont, rossz irany', () => {
    const few = makeTrack(circlePoints(100, 6));
    expect(rules(validateClosedLoop(few))).toContain('closed-loop');
    const points = stadiumPoints(200, 100);
    points[3] = { ...(points[2] as (typeof points)[number]) };
    expect(rules(validateClosedLoop(makeTrack(points)))).toContain('closed-loop');
    const wrongDirection = makeTrack(stadiumPoints(200, 100), {
      direction: oval().meta.direction === 'clockwise' ? 'counterclockwise' : 'clockwise',
    });
    // Az oval es a kisebb stadion koruljarasa azonos, igy ez biztosan forditott.
    expect(rules(validateClosedLoop(wrongDirection))).toContain('winding-direction');
  });

  it('szelesseg: 8 m alatt es 20 m folott', () => {
    const narrow = circlePoints(150, 48).map((p) => ({ ...p, widthLeftM: 2, widthRightM: 2 }));
    expect(rules(validateWidths(makeTrack(narrow)))).toContain('width');
    const wide = circlePoints(150, 48).map((p) => ({ ...p, widthLeftM: 12, widthRightM: 12 }));
    expect(rules(validateWidths(makeTrack(wide)))).toContain('width');
    expect(validateWidths(oval())).toEqual([]);
  });

  it('minimalis sugar: R=8 m kor bukik, R=100 atimegy', () => {
    const tight = makeTrack(circlePoints(8, 48));
    const issues = validateMinRadius(tight, bakeTrack(tight));
    expect(rules(issues)).toContain('min-radius');
    expect(issues[0]?.measured).toBeLessThan(12);
    expect(issues[0]?.sM).not.toBeNull();
    const ok = makeTrack(circlePoints(100, 48));
    expect(validateMinRadius(ok, bakeTrack(ok))).toEqual([]);
  });

  it('emelkedo: 12% folott bukik', () => {
    const steep = makeTrack(circlePoints(100, 72, (t) => 20 * Math.sin(t)));
    expect(rules(validateGradient(steep, bakeTrack(steep)))).toContain('gradient');
    const gentle = makeTrack(circlePoints(200, 72, (t) => 10 * Math.sin(t)));
    expect(validateGradient(gentle, bakeTrack(gentle))).toEqual([]);
  });

  it('gorbulet-ugras: eles tores a nyomvonalban', () => {
    const points = stadiumPoints(200, 100);
    const kinked = [...points];
    const p = kinked[10] as (typeof kinked)[number];
    kinked[10] = cp(p.x + 18, p.z + 18);
    const track = makeTrack(kinked);
    expect(rules(validateCurvatureJump(track, bakeTrack(track)))).toContain('curvature-jump');
    expect(validateCurvatureJump(oval(), bakeTrack(oval()))).toEqual([]);
  });

  it('nevleges hossz: 2%-nal nagyobb elteres', () => {
    const track = makeTrack(stadiumPoints(200, 100), { nominalLengthM: 5000 });
    expect(rules(validateNominalLength(track, bakeTrack(track)))).toContain('nominal-length');
  });

  it('onmetszes bejelentett keresztezodes nelkul bukik, bejelentve atimegy', () => {
    const points = figureEightPoints(150, 72);
    const undeclared = makeTrack(points);
    const length = bakeTrack(undeclared).lengthM;
    expect(rules(validateSelfIntersection(undeclared, bakeTrack(undeclared)))).toContain(
      'self-intersection',
    );
    const declared = makeTrack(points, {
      crossings: [
        {
          id: 'bridge',
          sRangeAM: [length - 40, 40],
          sRangeBM: [length / 2 - 40, length / 2 + 40],
          levelDifferenceM: 6,
        },
      ],
    });
    expect(validateSelfIntersection(declared, bakeTrack(declared))).toEqual([]);
    // Bejelentett, de alacsony szintkulonbseg: tovabbra is hiba.
    const low = makeTrack(points, {
      crossings: [
        {
          id: 'bridge',
          sRangeAM: [length - 40, 40],
          sRangeBM: [length / 2 - 40, length / 2 + 40],
          levelDifferenceM: 3,
        },
      ],
    });
    expect(rules(validateSelfIntersection(low, bakeTrack(low)))).toContain('self-intersection');
    expect(rules(validateCrossings(low, bakeTrack(low)))).toContain('crossing-level');
  });

  it('parhuzamos szakaszok tul kozel', () => {
    // Keskeny stadion: az egyenesek 24 m-re vannak, a fel-szelesseg-osszeg + 4 = 18 m.
    const narrow = makeTrack(stadiumPoints(300, 12));
    expect(rules(validateParallelSpacing(narrow, bakeTrack(narrow)))).toContain('parallel-spacing');
    expect(validateParallelSpacing(oval(), bakeTrack(oval()))).toEqual([]);
  });

  it('kapuk: sorrend, tavolsag 100-400 m, szektorhatar kapun', () => {
    const base = oval();
    const length = bakeTrack(base).lengthM;
    const tooFar = makeTrack(stadiumPoints(400, 180), {
      gates: [
        { sM: 0, kind: 'start-finish' },
        { sM: 600, kind: 'checkpoint' },
        { sM: 1200, kind: 'checkpoint' },
        { sM: 1800, kind: 'checkpoint' },
        { sM: 2400, kind: 'checkpoint' },
      ],
      sectorBoundariesSM: [600],
    });
    expect(length).toBeGreaterThan(2400);
    expect(rules(validateGates(tooFar, bakeTrack(tooFar)))).toContain('gate-spacing');
    const unordered = makeTrack(stadiumPoints(400, 180), {
      gates: [
        { sM: 0, kind: 'start-finish' },
        { sM: 400, kind: 'checkpoint' },
        { sM: 300, kind: 'checkpoint' },
      ],
      sectorBoundariesSM: [],
    });
    expect(rules(validateGates(unordered, bakeTrack(unordered)))).toContain('gate-order');
    const noStart = makeTrack(stadiumPoints(400, 180), {
      gates: [
        { sM: 100, kind: 'checkpoint' },
        { sM: 300, kind: 'checkpoint' },
      ],
      sectorBoundariesSM: [],
    });
    expect(rules(validateGates(noStart, bakeTrack(noStart)))).toContain('gate-order');
    const badSector = makeTrack(stadiumPoints(400, 180), { sectorBoundariesSM: [123] });
    expect(rules(validateGates(badSector, bakeTrack(badSector)))).toContain('sector-boundary');
    expect(validateGates(base, bakeTrack(base))).toEqual([]);
  });

  it('rajtracs: darabszam, sor-tavolsag, celvonal mogott, palyan belul', () => {
    const base = oval();
    const length = bakeTrack(base).lengthM;
    const few = makeTrack(stadiumPoints(400, 180), { grid: base.grid.slice(0, 10) });
    expect(rules(validateGrid(few, bakeTrack(few)))).toContain('grid-count');
    const dense = makeTrack(stadiumPoints(400, 180), {
      grid: Array.from({ length: 24 }, (_, i) => ({
        sM: length - 12 - Math.floor(i / 2) * 4,
        lateralM: i % 2 === 0 ? 3 : -3,
        headingOffsetDeg: 0,
      })),
    });
    expect(rules(validateGrid(dense, bakeTrack(dense)))).toContain('grid-spacing');
    const ahead = makeTrack(stadiumPoints(400, 180), {
      grid: base.grid.map((slot, i) => (i === 0 ? { ...slot, sM: 50 } : slot)),
    });
    expect(rules(validateGrid(ahead, bakeTrack(ahead)))).toContain('grid-position');
    const outside = makeTrack(stadiumPoints(400, 180), {
      grid: base.grid.map((slot, i) => (i === 0 ? { ...slot, lateralM: 30 } : slot)),
    });
    expect(rules(validateGrid(outside, bakeTrack(outside)))).toContain('grid-position');
    expect(validateGrid(base, bakeTrack(base))).toEqual([]);
  });

  it('boxutca csak bejelentett nyilasra eshet', () => {
    const pit = {
      entrySM: 100,
      exitSM: 500,
      side: 'right' as const,
      speedLimitMps: 16.7,
      boxes: [{ sM: 300, lateralM: -12 }],
    };
    const noOpening = makeTrack(stadiumPoints(400, 180), { pitLane: pit });
    expect(rules(validatePitLane(noOpening, bakeTrack(noOpening)))).toContain('pit-opening');
    const withOpenings = makeTrack(stadiumPoints(400, 180), {
      pitLane: pit,
      boundaries: [
        {
          id: 'wall-right',
          side: 'right',
          type: 'concrete',
          restitution: 0.2,
          friction: 0.6,
          heightM: 1,
          points: [
            { x: 0, y: 0, z: 0 },
            { x: 10, y: 0, z: 0 },
          ],
          openings: [
            { sStartM: 80, sEndM: 120, purpose: 'pit-entry' },
            { sStartM: 480, sEndM: 520, purpose: 'pit-exit' },
          ],
        },
      ],
    });
    expect(validatePitLane(withOpenings, bakeTrack(withOpenings))).toEqual([]);
    expect(validatePitLane(oval(), bakeTrack(oval()))).toEqual([]);
  });

  it('biztonsagi sav es fal-parameterek', () => {
    const thin = makeTrack(stadiumPoints(200, 100), { safetyMarginM: 1 });
    expect(rules(validateOccupancySpec(thin))).toContain('safety-margin');
    const badWall = makeTrack(stadiumPoints(200, 100), {
      boundaries: [
        {
          id: 'bad',
          side: 'left',
          type: 'tire',
          restitution: 2,
          friction: 0.5,
          heightM: 0,
          points: [{ x: 0, y: 0, z: 0 }],
        },
      ],
    });
    expect(rules(validateBoundaries(badWall)).length).toBeGreaterThanOrEqual(3);
  });

  it('validateTrack osszegzi a hibakat palya-azonositoval', () => {
    const bad = makeTrack(circlePoints(8, 48), { id: 'bad-track', safetyMarginM: 0.5 });
    const issues = validateTrack(bad);
    expect(issues.length).toBeGreaterThan(1);
    expect(issues.every((i) => i.trackId === 'bad-track')).toBe(true);
    expect(issues.every((i) => i.message.length > 0 && i.expected.length > 0)).toBe(true);
  });
});
