import { describe, expect, it } from 'vitest';
import { Prng } from '../../src/core/prng';
import { TrackQuery } from '../../src/sim/track/query';
import { SurfaceId } from '../../src/sim/track/types';
import type { GateCrossing, Projection, SurfacePoint } from '../../src/sim/track/types';
import { circlePoints, figureEightPoints, makeTrack, stadiumPoints } from './track-helpers';

function blankProjection(): Projection {
  return { sM: 0, lateralM: 0, sampleIndex: 0, heightAboveM: 0 };
}
function blankSurface(): SurfacePoint {
  return { heightM: 0, normalX: 0, normalY: 1, normalZ: 0, surfaceId: -1, wetness: 0 };
}
function gateBuffer(n = 8): GateCrossing[] {
  return Array.from({ length: n }, () => ({
    gateIndex: -1,
    sM: 0,
    direction: 1 as const,
    fraction: 0,
  }));
}

describe('project (W05 4.4)', () => {
  const query = new TrackQuery(makeTrack(stadiumPoints(200, 100)));

  it('oda-vissza < 1 cm veletlen (s, lateral) pontokra, seedelve', () => {
    const prng = new Prng(20261222);
    const pos = { x: 0, y: 0, z: 0 };
    const out = blankProjection();
    let worstS = 0;
    let worstLateral = 0;
    for (let k = 0; k < 3000; k++) {
      const s = prng.nextRange(0, query.lengthM);
      const lateral = prng.nextRange(-6.5, 6.5);
      query.positionAt(s, lateral, pos);
      query.project(pos, s, out);
      const sError = Math.min(query.distanceAhead(s, out.sM), query.distanceAhead(out.sM, s));
      worstS = Math.max(worstS, sError);
      worstLateral = Math.max(worstLateral, Math.abs(out.lateralM - lateral));
      expect(Math.abs(out.heightAboveM)).toBeLessThan(0.01);
    }
    expect(worstS).toBeLessThan(0.01);
    expect(worstLateral).toBeLessThan(0.01);
  });

  it('ablakos es teljes kereses egyezik', () => {
    const prng = new Prng(7);
    const pos = { x: 0, y: 0, z: 0 };
    const windowed = blankProjection();
    const full = blankProjection();
    for (let k = 0; k < 500; k++) {
      const s = prng.nextRange(0, query.lengthM);
      query.positionAt(s, prng.nextRange(-6, 6), pos);
      query.project(pos, s, windowed);
      query.project(pos, -1, full);
      expect(Math.abs(windowed.sM - full.sM)).toBeLessThan(0.01);
      expect(Math.abs(windowed.lateralM - full.lateralM)).toBeLessThan(0.01);
    }
  });

  it('nyolcas: a felso szinten halado pont a felso szakaszt kapja', () => {
    const points = figureEightPoints(150, 72);
    const draft = makeTrack(points);
    const length = new TrackQuery(draft).lengthM;
    const track = makeTrack(points, {
      crossings: [
        {
          id: 'bridge',
          sRangeAM: [length - 40, 40],
          sRangeBM: [length / 2 - 40, length / 2 + 40],
          levelDifferenceM: 6,
        },
      ],
    });
    const q = new TrackQuery(track);
    const pos = { x: 0, y: 0, z: 0 };
    const out = blankProjection();
    // s=0 a felso szint (y=6), s=L/2 az also (y=0), mindketto az origo.
    q.positionAt(0, 0, pos);
    expect(pos.y).toBeCloseTo(6, 0);
    q.project(pos, 0, out);
    expect(Math.min(q.distanceAhead(0, out.sM), q.distanceAhead(out.sM, 0))).toBeLessThan(2);
    // Teljes keresesnel is a szintkulonbseg dont.
    q.project(pos, -1, out);
    expect(Math.min(q.distanceAhead(0, out.sM), q.distanceAhead(out.sM, 0))).toBeLessThan(2);
    q.positionAt(length / 2, 0, pos);
    expect(pos.y).toBeCloseTo(0, 0);
    q.project(pos, length / 2, out);
    expect(Math.abs(out.sM - length / 2)).toBeLessThan(2);
  });

  it('magassag a palya folott heightAboveM-ben jelenik meg', () => {
    const pos = { x: 0, y: 0, z: 0 };
    query.positionAt(100, 2, pos);
    pos.y += 1.5;
    const out = blankProjection();
    query.project(pos, 100, out);
    expect(out.heightAboveM).toBeCloseTo(1.5, 2);
    expect(out.lateralM).toBeCloseTo(2, 2);
  });
});

describe('surfaceAt / boundsAt / distanceAhead', () => {
  it('sik keresztmetszet: magassag es normal', () => {
    const q = new TrackQuery(makeTrack(stadiumPoints(200, 100)));
    const out = blankSurface();
    q.surfaceAt(100, 3, out);
    expect(out.heightM).toBeCloseTo(0, 6);
    expect(out.normalY).toBeCloseTo(1, 6);
    expect(out.surfaceId).toBe(SurfaceId.Asphalt);
    q.surfaceAt(100, 30, out);
    expect(out.surfaceId).toBe(SurfaceId.Grass);
  });

  it('dontott keresztmetszet: a bal oldal magasabb, a normal dol', () => {
    const q = new TrackQuery(makeTrack(circlePoints(180, 72, () => 0, 9)));
    const out = blankSurface();
    const bankRad = (9 * Math.PI) / 180;
    q.surfaceAt(200, 7, out);
    expect(out.heightM).toBeCloseTo(7 * Math.sin(bankRad), 2);
    expect(out.normalY).toBeCloseTo(Math.cos(bankRad), 3);
    q.surfaceAt(200, -7, out);
    expect(out.heightM).toBeCloseTo(-7 * Math.sin(bankRad), 2);
  });

  it('razoko: magassagprofil es felulettipus a szelen kivul', () => {
    const track = makeTrack(stadiumPoints(200, 100), {
      kerbs: [
        { sStartM: 0, sEndM: 400, side: 'left', profile: 'flat', widthM: 1, heightM: 0.05 },
        { sStartM: 0, sEndM: 400, side: 'right', profile: 'sausage', widthM: 0.8, heightM: 0.08 },
      ],
    });
    const q = new TrackQuery(track);
    const out = blankSurface();
    q.surfaceAt(100, 7.5, out);
    expect(out.surfaceId).toBe(SurfaceId.Kerb);
    expect(out.heightM).toBeCloseTo(0.05, 3);
    q.surfaceAt(100, 7.15, out);
    expect(out.heightM).toBeGreaterThan(0);
    expect(out.heightM).toBeLessThan(0.05);
    expect(Math.abs(out.normalX) + Math.abs(out.normalZ)).toBeGreaterThan(0.01);
    q.surfaceAt(100, -7.4, out);
    expect(out.surfaceId).toBe(SurfaceId.Kerb);
    expect(out.heightM).toBeCloseTo(0.08, 2);
    // A razoko-szakaszon kivul nincs razoko.
    q.surfaceAt(600, 7.5, out);
    expect(out.surfaceId).toBe(SurfaceId.Grass);
  });

  it('felulet-zona es kifuto felulirja az alapertelmezest, nedvesseggel', () => {
    const track = makeTrack(stadiumPoints(200, 100), {
      surfaces: [
        {
          sStartM: 50,
          sEndM: 150,
          lateralMinM: 0,
          lateralMaxM: 7,
          surfaceId: SurfaceId.Concrete,
          wetness: 0.8,
        },
      ],
      runoff: [{ sStartM: 0, sEndM: 400, side: 'left', extentM: 10, surfaceId: SurfaceId.Gravel }],
    });
    const q = new TrackQuery(track);
    const out = blankSurface();
    q.surfaceAt(100, 3, out);
    expect(out.surfaceId).toBe(SurfaceId.Concrete);
    expect(out.wetness).toBeCloseTo(0.8, 9);
    q.surfaceAt(100, 12, out);
    expect(out.surfaceId).toBe(SurfaceId.Gravel);
    q.surfaceAt(500, 12, out);
    expect(out.surfaceId).toBe(SurfaceId.Grass);
  });

  it('boundsAt es distanceAhead korbefordulassal', () => {
    const q = new TrackQuery(makeTrack(stadiumPoints(200, 100)));
    const bounds = { leftM: 0, rightM: 0 };
    q.boundsAt(10, bounds);
    expect(bounds.leftM).toBeCloseTo(7, 6);
    expect(bounds.rightM).toBeCloseTo(-7, 6);
    expect(q.distanceAhead(10, 30)).toBeCloseTo(20, 9);
    expect(q.distanceAhead(q.lengthM - 10, 15)).toBeCloseTo(25, 9);
    expect(q.distanceAhead(50, 50)).toBe(0);
  });
});

describe('gatesCrossed: a hat alapeset (T-W05-06)', () => {
  const track = makeTrack(stadiumPoints(400, 180));
  const q = new TrackQuery(track);
  const gates = track.timing.gates.map((g) => g.sM);
  const g1 = gates[1] as number;
  const g2 = gates[2] as number;

  it('1. atlepes elore, interpolalt hanyaddal', () => {
    const out = gateBuffer();
    const count = q.gatesCrossed(g1 - 10, g1 + 30, out);
    expect(count).toBe(1);
    expect(out[0]?.gateIndex).toBe(1);
    expect(out[0]?.direction).toBe(1);
    expect(out[0]?.fraction).toBeCloseTo(0.25, 9);
  });

  it('2. atlepes hatra', () => {
    const out = gateBuffer();
    const count = q.gatesCrossed(g1 + 10, g1 - 30, out);
    expect(count).toBe(1);
    expect(out[0]?.direction).toBe(-1);
    expect(out[0]?.fraction).toBeCloseTo(0.25, 9);
  });

  it('3. ket kapu egy lepesben nagy sebessegnel, sorrendben', () => {
    const out = gateBuffer();
    const count = q.gatesCrossed(g1 - 5, g2 + 5, out);
    expect(count).toBe(2);
    expect(out[0]?.gateIndex).toBe(1);
    expect(out[1]?.gateIndex).toBe(2);
    expect(out[0]?.fraction).toBeLessThan(out[1]?.fraction as number);
  });

  it('4. allas a kapu vonalan: nincs atlepes', () => {
    const out = gateBuffer();
    expect(q.gatesCrossed(g1, g1, out)).toBe(0);
    // Elindulas a vonalrol sem szamit atlepesnek.
    expect(q.gatesCrossed(g1, g1 + 20, out)).toBe(0);
    expect(q.gatesCrossed(g1, g1 - 20, out)).toBe(0);
  });

  it('5. raerkezes pontosan a vonalra szamit', () => {
    const out = gateBuffer();
    expect(q.gatesCrossed(g1 - 20, g1, out)).toBe(1);
    expect(out[0]?.fraction).toBeCloseTo(1, 9);
    expect(q.gatesCrossed(g1 + 20, g1, out)).toBe(1);
    expect(out[0]?.direction).toBe(-1);
  });

  it('6. celvonal atlepese korbefordulassal', () => {
    const out = gateBuffer();
    const count = q.gatesCrossed(q.lengthM - 10, 15, out);
    expect(count).toBe(1);
    expect(out[0]?.gateIndex).toBe(0);
    expect(out[0]?.fraction).toBeCloseTo(10 / 25, 9);
    const back = q.gatesCrossed(15, q.lengthM - 10, out);
    expect(back).toBe(1);
    expect(out[0]?.direction).toBe(-1);
  });
});
