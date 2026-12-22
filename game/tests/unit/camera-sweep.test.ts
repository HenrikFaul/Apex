/**
 * Gömb-söprés és térbeli index tesztek (W08 4.3, T-W08-03):
 * akadály nélkül teljes kar, akadály a kar felénél, akadály közvetlenül
 * a forgáspont mögött, érintő eset; 100 000 véletlen söprés egyezése a
 * nyers erős referenciával.
 */

import { describe, expect, it } from 'vitest';
import { Prng } from '../../src/core/prng';
import {
  CameraCollisionWorld,
  blankSweepHit,
  obbClearance,
  pointInObb,
  wallClearance,
  wallsFromBoundaries,
  type AabbCollider,
  type WallCollider,
} from '../../src/render/camera/index';
import { carObb, wall } from './camera-helpers';

describe('gömb-söprés fal ellen (W08 7.2)', () => {
  const pivot = { x: 0, y: 1.4, z: 0 };

  it('akadály nélkül nincs találat (teljes kar)', () => {
    const world = new CameraCollisionWorld([wall(-10, 20, 10, 20)], []);
    const hit = blankSweepHit();
    expect(world.sweepSphere(pivot, { x: 0, y: 2, z: 7 }, 0.25, hit)).toBe(false);
  });

  it('akadály a kar felénél: találat a megfelelő hányadnál', () => {
    // Fal z = 3,5-nél, a kívánt hely z = 7: érintés z = 3,25-nél.
    const world = new CameraCollisionWorld([wall(-10, 3.5, 10, 3.5, 3)], []);
    const hit = blankSweepHit();
    expect(world.sweepSphere(pivot, { x: 0, y: 1.4, z: 7 }, 0.25, hit)).toBe(true);
    expect(hit.fraction).toBeCloseTo(3.25 / 7, 3);
  });

  it('akadály közvetlenül a forgáspont mögött', () => {
    const world = new CameraCollisionWorld([wall(-10, 0.4, 10, 0.4, 3)], []);
    const hit = blankSweepHit();
    expect(world.sweepSphere(pivot, { x: 0, y: 1.4, z: 7 }, 0.25, hit)).toBe(true);
    expect(hit.fraction).toBeCloseTo(0.15 / 7, 3);
  });

  it('érintő eset: a gömb éppen súrolja a fal végét', () => {
    // Fal vége x = 0,25-nél: a z tengely mentén haladó gömb érint.
    const world = new CameraCollisionWorld([wall(0.25, 3, 10, 3, 3)], []);
    const hit = blankSweepHit();
    expect(world.sweepSphere(pivot, { x: 0, y: 1.4, z: 7 }, 0.25, hit)).toBe(true);
    expect(hit.fraction).toBeCloseTo(3 / 7, 2);
  });

  it('fal fölött átrepülve nincs találat', () => {
    const world = new CameraCollisionWorld([wall(-10, 3.5, 10, 3.5, 1.0)], []);
    const hit = blankSweepHit();
    expect(world.sweepSphere({ x: 0, y: 2, z: 0 }, { x: 0, y: 2, z: 7 }, 0.25, hit)).toBe(false);
  });

  it('pontos távolság falfelülettől', () => {
    expect(wallClearance(-10, 3.5, 10, 3.5, 0, 3, { x: 0, y: 1.4, z: 0 })).toBeCloseTo(3.5, 6);
    expect(wallClearance(-10, 3.5, 10, 3.5, 0, 1, { x: 0, y: 2, z: 3.5 })).toBeCloseTo(1, 6);
    // Szakasz vége mögött: a végponthoz mért távolság.
    expect(wallClearance(0, 0, 10, 0, 0, 3, { x: -3, y: 1, z: 4 })).toBeCloseTo(5, 6);
  });
});

describe('doboz-ütközők', () => {
  it('AABB proxy söprése és távolsága', () => {
    const box: AabbCollider = { min: { x: -1, y: 0, z: 3 }, max: { x: 1, y: 3, z: 5 } };
    const world = new CameraCollisionWorld([], [box]);
    const hit = blankSweepHit();
    expect(world.sweepSphere({ x: 0, y: 1.4, z: 0 }, { x: 0, y: 1.4, z: 7 }, 0.25, hit)).toBe(true);
    expect(hit.fraction).toBeCloseTo(2.75 / 7, 3);
    expect(world.clearanceAt({ x: 0, y: 1.4, z: 0 })).toBeCloseTo(2, 6); // cap
    expect(world.clearanceAt({ x: 0, y: 1.4, z: 2 })).toBeCloseTo(1, 6);
    expect(world.clearanceAt({ x: 0, y: 1.4, z: 4 })).toBeLessThan(0); // belül
  });

  it('dinamikus OBB (másik autó) söprése és távolsága', () => {
    const world = new CameraCollisionWorld([], []);
    world.setDynamicObbs([carObb({ x: 0, y: 0.3, z: 6 })]);
    const hit = blankSweepHit();
    expect(world.sweepSphere({ x: 0, y: 0.9, z: 0 }, { x: 0, y: 0.9, z: 7 }, 0.25, hit)).toBe(true);
    // Autódoboz eleje z = 6 - 2,35 = 3,65; gömb érintése 3,4-nél.
    expect(hit.fraction).toBeCloseTo(3.4 / 7, 2);
    expect(world.clearanceAt({ x: 0, y: 0.3, z: 0 })).toBeCloseTo(2, 6);
    expect(obbClearance(carObb({ x: 0, y: 0.3, z: 6 }), { x: 0, y: 0.3, z: 3 })).toBeCloseTo(
      0.65,
      6,
    );
    expect(pointInObb(carObb({ x: 0, y: 0.3, z: 6 }), { x: 0, y: 0.3, z: 6 })).toBe(true);
    expect(pointInObb(carObb({ x: 0, y: 0.3, z: 6 }), { x: 0, y: 0.3, z: 0 })).toBe(false);
  });

  it('W05 határ-polilinekből fal-ütközők épülnek', () => {
    const walls = wallsFromBoundaries([
      {
        id: 'test',
        side: 'left',
        type: 'concrete',
        restitution: 0.2,
        friction: 0.5,
        heightM: 1.1,
        points: [
          { x: 0, y: 0.5, z: 0 },
          { x: 10, y: 0.5, z: 0 },
          { x: 10, y: 0.5, z: 10 },
        ],
      },
    ]);
    expect(walls).toHaveLength(2);
    expect(walls[0]).toEqual({ ax: 0, az: 0, bx: 10, bz: 0, baseYM: 0.5, topYM: 1.6 });
  });
});

describe('rácsos index vs nyers referencia (T-W08-03)', () => {
  it('100 000 véletlen söprés egyezik a nyers erős referenciával', () => {
    const prng = new Prng(0xc0ffee);
    const walls: WallCollider[] = [];
    const boxes: AabbCollider[] = [];
    for (let i = 0; i < 120; i++) {
      const x = prng.nextRange(-200, 200);
      const z = prng.nextRange(-200, 200);
      const angle = prng.nextRange(0, Math.PI * 2);
      const length = prng.nextRange(4, 30);
      walls.push(
        wall(
          x,
          z,
          x + Math.cos(angle) * length,
          z + Math.sin(angle) * length,
          prng.nextRange(0.8, 4),
        ),
      );
    }
    for (let i = 0; i < 40; i++) {
      const x = prng.nextRange(-200, 200);
      const z = prng.nextRange(-200, 200);
      boxes.push({
        min: { x, y: 0, z },
        max: { x: x + prng.nextRange(1, 6), y: prng.nextRange(1, 6), z: z + prng.nextRange(1, 6) },
      });
    }
    const gridWorld = new CameraCollisionWorld(walls, boxes, { useGrid: true });
    const bruteWorld = new CameraCollisionWorld(walls, boxes, { useGrid: false });
    const hitGrid = blankSweepHit();
    const hitBrute = blankSweepHit();
    let hits = 0;
    let maxExamined = 0;
    for (let i = 0; i < 100_000; i++) {
      const from = {
        x: prng.nextRange(-200, 200),
        y: prng.nextRange(0.5, 3),
        z: prng.nextRange(-200, 200),
      };
      const angle = prng.nextRange(0, Math.PI * 2);
      const length = prng.nextRange(2, 9);
      const to = {
        x: from.x + Math.cos(angle) * length,
        y: from.y + prng.nextRange(-0.5, 1.5),
        z: from.z + Math.sin(angle) * length,
      };
      const gridHit = gridWorld.sweepSphere(from, to, 0.25, hitGrid);
      const bruteHit = bruteWorld.sweepSphere(from, to, 0.25, hitBrute);
      expect(gridHit).toBe(bruteHit);
      if (gridHit) {
        hits++;
        expect(hitGrid.fraction).toBeCloseTo(hitBrute.fraction, 9);
      }
      maxExamined = Math.max(maxExamined, gridWorld.lastExaminedStatic);
    }
    expect(hits).toBeGreaterThan(1000);
    // Ritka jelenetben a rács kevés proxyt vizsgál (W08 4.9: ≤ 30).
    expect(maxExamined).toBeLessThanOrEqual(30);
  }, 60_000);

  it('távolság-lekérdezés rácson és nyersen egyezik', () => {
    const prng = new Prng(1234);
    const walls: WallCollider[] = [];
    for (let i = 0; i < 80; i++) {
      const x = prng.nextRange(-100, 100);
      const z = prng.nextRange(-100, 100);
      walls.push(wall(x, z, x + prng.nextRange(-20, 20), z + prng.nextRange(-20, 20), 3));
    }
    const gridWorld = new CameraCollisionWorld(walls, [], { useGrid: true });
    const bruteWorld = new CameraCollisionWorld(walls, [], { useGrid: false });
    for (let i = 0; i < 5000; i++) {
      const point = {
        x: prng.nextRange(-100, 100),
        y: prng.nextRange(0, 3),
        z: prng.nextRange(-100, 100),
      };
      expect(gridWorld.clearanceAt(point)).toBeCloseTo(bruteWorld.clearanceAt(point), 9);
    }
  });
});
