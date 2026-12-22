import { describe, expect, it } from 'vitest';
import { Prng } from '../../src/core/prng';
import { TrackQuery } from '../../src/sim/track/query';
import type { Boundary, Vec3, WallHit } from '../../src/sim/track/types';
import { WallIndex } from '../../src/sim/track/walls';
import { makeTrack, stadiumPoints, wallsAround } from './track-helpers';

function blankHit(): WallHit {
  return {
    fraction: -1,
    pointX: 0,
    pointY: 0,
    pointZ: 0,
    normalX: 0,
    normalY: 0,
    normalZ: 0,
    wallType: 'concrete',
    restitution: 0,
    friction: 0,
    boundaryId: '',
    segmentIndex: -1,
  };
}

function straightWall(): Boundary[] {
  return [
    {
      id: 'wall-a',
      side: 'left',
      type: 'guardrail',
      restitution: 0.4,
      friction: 0.5,
      heightM: 1,
      points: [
        { x: -50, y: 0, z: 10 },
        { x: 0, y: 0, z: 10 },
        { x: 50, y: 0, z: 10 },
      ],
    },
  ];
}

describe('sweepWalls alapesetek', () => {
  const walls = new WallIndex(straightWall());
  const out = blankHit();

  it('szembol talalat: fraction, normal, tipus, parameterek', () => {
    const hit = walls.sweep({ x: 0, y: 0.5, z: 0 }, { x: 0, y: 0.5, z: 20 }, 1, out);
    expect(hit).toBe(true);
    expect(out.fraction).toBeCloseTo(9 / 20, 9);
    expect(out.pointZ).toBeCloseTo(10, 9);
    expect(out.normalZ).toBeCloseTo(-1, 9);
    expect(out.wallType).toBe('guardrail');
    expect(out.restitution).toBe(0.4);
    expect(out.boundaryId).toBe('wall-a');
  });

  it('erinto sopres a fallal parhuzamosan, sugarnyi tavolsagban', () => {
    const hit = walls.sweep({ x: -40, y: 0.5, z: 9 }, { x: 40, y: 0.5, z: 9 }, 1, out);
    expect(hit).toBe(true);
    expect(out.fraction).toBe(0);
  });

  it('sarokpont: vegpont koruli kor adja a talalatot', () => {
    const hit = walls.sweep({ x: 55, y: 0.5, z: 4 }, { x: 55, y: 0.5, z: 16 }, 6, out);
    expect(hit).toBe(true);
    // A vegpont (50,10) tavolsaga x=55 vonalon: sqrt(25 + dz^2) = 6 -> dz = sqrt(11)
    expect(out.fraction).toBeCloseTo((6 - Math.sqrt(11)) / 12, 6);
    expect(out.pointX).toBeCloseTo(50, 6);
  });

  it('melle, folotte es ures fal-lista: nincs talalat', () => {
    expect(walls.sweep({ x: 0, y: 0.5, z: 0 }, { x: 0, y: 0.5, z: 8 }, 1, out)).toBe(false);
    expect(walls.sweep({ x: 0, y: 5, z: 0 }, { x: 0, y: 5, z: 20 }, 1, out)).toBe(false);
    expect(new WallIndex([]).sweep({ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 1 }, 1, out)).toBe(false);
  });

  it('indulas a falon belul: fraction 0', () => {
    const hit = walls.sweep({ x: 0, y: 0.5, z: 9.5 }, { x: 0, y: 0.5, z: 0 }, 1, out);
    expect(hit).toBe(true);
    expect(out.fraction).toBe(0);
  });
});

/** Fuggetlen nyers eros referencia: szakaszonkent numerikus minimum + felezes. */
function bruteForce(
  boundaries: readonly Boundary[],
  from: Vec3,
  to: Vec3,
  radiusM: number,
): { hit: boolean; fraction: number } {
  let best = -1;
  for (const b of boundaries) {
    for (let i = 0; i + 1 < b.points.length; i++) {
      const a = b.points[i] as Vec3;
      const c = b.points[i + 1] as Vec3;
      // AABB eloszures: ha a dobozok sugarnyinal tavolabb vannak, nincs talalat.
      if (
        Math.max(a.x, c.x) < Math.min(from.x, to.x) - radiusM ||
        Math.min(a.x, c.x) > Math.max(from.x, to.x) + radiusM ||
        Math.max(a.z, c.z) < Math.min(from.z, to.z) - radiusM ||
        Math.min(a.z, c.z) > Math.max(from.z, to.z) + radiusM
      ) {
        continue;
      }
      const distAt = (t: number): number => {
        const px = from.x + (to.x - from.x) * t;
        const pz = from.z + (to.z - from.z) * t;
        const abx = c.x - a.x;
        const abz = c.z - a.z;
        const lenSq = abx * abx + abz * abz;
        let u = lenSq > 0 ? ((px - a.x) * abx + (pz - a.z) * abz) / lenSq : 0;
        u = Math.min(1, Math.max(0, u));
        return Math.hypot(px - (a.x + abx * u), pz - (a.z + abz * u));
      };
      if (distAt(0) <= radiusM) return { hit: true, fraction: 0 };
      let lo = 0;
      let hi = 1;
      for (let k = 0; k < 70; k++) {
        const m1 = lo + (hi - lo) / 3;
        const m2 = hi - (hi - lo) / 3;
        if (distAt(m1) < distAt(m2)) hi = m2;
        else lo = m1;
      }
      const tMin = (lo + hi) / 2;
      if (distAt(tMin) > radiusM) continue;
      let left = 0;
      let right = tMin;
      for (let k = 0; k < 60; k++) {
        const mid = (left + right) / 2;
        if (distAt(mid) <= radiusM) right = mid;
        else left = mid;
      }
      if (best < 0 || right < best) best = right;
    }
  }
  return best >= 0 ? { hit: true, fraction: best } : { hit: false, fraction: -1 };
}

describe('sweepWalls egyezes nyers erovel (T-W05-05)', () => {
  it('20000 seedelt veletlen sopres oval falai ellen', () => {
    const base = makeTrack(stadiumPoints(200, 100));
    const boundaries = wallsAround(base, 13);
    const track = makeTrack(stadiumPoints(200, 100), { boundaries });
    const query = new TrackQuery(track);
    const prng = new Prng(987654321);
    const out = blankHit();
    const pos = { x: 0, y: 0, z: 0 };
    let hits = 0;
    let compared = 0;
    for (let k = 0; k < 20000; k++) {
      const s = prng.nextRange(0, query.lengthM);
      const lateral = prng.nextRange(-18, 18);
      query.positionAt(s, lateral, pos);
      const angle = prng.nextRange(0, Math.PI * 2);
      const travel = prng.nextRange(2, 35);
      const radius = prng.nextRange(0.4, 2.2);
      const from: Vec3 = { x: pos.x, y: 0.5, z: pos.z };
      const to: Vec3 = {
        x: pos.x + Math.cos(angle) * travel,
        y: 0.5,
        z: pos.z + Math.sin(angle) * travel,
      };
      const expected = bruteForce(boundaries, from, to, radius);
      const actual = query.sweepWalls(from, to, radius, out);
      compared += 1;
      expect(actual).toBe(expected.hit);
      if (expected.hit && actual) {
        hits += 1;
        expect(Math.abs(out.fraction - expected.fraction)).toBeLessThan(1e-3);
      }
    }
    expect(compared).toBe(20000);
    expect(hits).toBeGreaterThan(1000);
  }, 120000);
});
