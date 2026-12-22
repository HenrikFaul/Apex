/**
 * Fuzz- és idősor-tesztek (W08 7.3, T-W08-09, kapu: QG-STAB-03):
 * 10 000 seedelt véletlen helyzet minden állvánnyal, és szkriptelt
 * 60 másodperces idősorok (falat súroló, megpördülő, falba tolató,
 * mezőnyben haladó autó) képkockánkénti invariáns-ellenőrzéssel.
 * Az őr 'throw' módban fut: egyetlen sértés is megbuktatja a tesztet.
 */

import { describe, expect, it } from 'vitest';
import { Prng } from '../../src/core/prng';
import {
  CameraCollisionWorld,
  CameraManager,
  DEFAULT_CAMERA_SETTINGS,
  blankCameraPose,
  type AabbCollider,
  type CameraRigId,
  type FallbackStage,
  type Obb,
  type WallCollider,
} from '../../src/render/camera/index';
import { carObb, makeView, wall } from './camera-helpers';

const DT = 1 / 60;

/** Folyosó-környezet: korlátok, végfalak, környezeti proxyk. */
function fuzzWorld(): CameraCollisionWorld {
  const prng = new Prng(777);
  const walls: WallCollider[] = [];
  for (let z = -70; z < 70; z += 10) {
    walls.push(wall(-7, z, -7, z + 10, 1.2));
    walls.push(wall(7, z, 7, z + 10, 1.2));
  }
  walls.push(wall(-7, -70, 7, -70, 3));
  walls.push(wall(-7, 70, 7, 70, 3));
  const boxes: AabbCollider[] = [];
  for (let i = 0; i < 30; i++) {
    const x = prng.nextRange(-6, 6);
    const z = prng.nextRange(-65, 65);
    boxes.push({
      min: { x, y: 0, z },
      max: {
        x: x + prng.nextRange(0.5, 2),
        y: prng.nextRange(0.5, 3),
        z: z + prng.nextRange(0.5, 2),
      },
    });
  }
  return new CameraCollisionWorld(walls, boxes);
}

describe('Fuzz-P: 10 000 véletlen helyzet (QG-STAB-03)', () => {
  it('minden állvánnyal 0 invariáns-sértés', () => {
    const world = fuzzWorld();
    const rigIds: CameraRigId[] = ['chase', 'cockpit', 'hood', 'tcam'];
    const managers = new Map<CameraRigId, CameraManager>();
    for (const rigId of rigIds) {
      managers.set(rigId, new CameraManager(DEFAULT_CAMERA_SETTINGS, world, { initialRig: rigId }));
    }
    const dynamicCars: Obb[] = [
      carObb({ x: 0, y: 0.3, z: 0 }),
      carObb({ x: 0, y: 0.3, z: 0 }),
      carObb({ x: 0, y: 0.3, z: 0 }),
      carObb({ x: 0, y: 0.3, z: 0 }),
    ];
    world.setDynamicObbs(dynamicCars);
    const prng = new Prng(20261222);
    const pose = blankCameraPose();
    const stageHistogram: Record<FallbackStage, number> = {
      full: 0,
      shortened: 0,
      raised: 0,
      nearChase: 0,
      hood: 0,
    };
    let minExternalClearanceM = Infinity;
    for (let i = 0; i < 10_000; i++) {
      const rigId = rigIds[i % rigIds.length] as CameraRigId;
      const manager = managers.get(rigId) as CameraManager;
      const carX = prng.nextRange(-5.5, 5.5);
      const carZ = prng.nextRange(-65, 65);
      for (const other of dynamicCars) {
        (other.center as { x: number }).x = carX + prng.nextRange(-6, 6);
        (other.center as { z: number }).z = carZ + prng.nextRange(-10, 10);
      }
      const view = makeView({
        position: { x: carX, y: 0.3, z: carZ },
        headingRad: prng.nextRange(-Math.PI, Math.PI),
        speedMps: prng.nextRange(0, 60),
        latAccMps2: prng.nextRange(-25, 25),
        longAccMps2: prng.nextRange(-15, 10),
        yawRateRadPs: prng.nextRange(-1.5, 1.5),
        jumped: true,
        shake01: prng.nextRange(0, 1),
      });
      manager.update(view, DT, { lookBack: false }, pose);
      expect(Number.isFinite(pose.position.x)).toBe(true);
      expect(Number.isFinite(pose.position.y)).toBe(true);
      expect(Number.isFinite(pose.position.z)).toBe(true);
      if (rigId === 'chase' && manager.stage) {
        stageHistogram[manager.stage]++;
        if (manager.stage !== 'hood') {
          minExternalClearanceM = Math.min(minExternalClearanceM, world.clearanceAt(pose.position));
        }
      }
    }
    for (const manager of managers.values()) {
      expect(manager.guard.violations).toBe(0);
    }
    expect(minExternalClearanceM).toBeGreaterThanOrEqual(0.3 - 1e-9);
    // A fuzz valóban gyakorolta a tartalék-létrát, nem csak a full lépcsőt.
    expect(stageHistogram.full).toBeGreaterThan(0);
    expect(
      stageHistogram.shortened + stageHistogram.raised + stageHistogram.nearChase,
    ).toBeGreaterThan(0);
  }, 60_000);
});

describe('Fuzz-T: szkriptelt idősorok 60 s (QG-STAB-03)', () => {
  function runScenario(
    name: string,
    frameView: (frame: number, world: CameraCollisionWorld) => ReturnType<typeof makeView>,
  ): void {
    const world = fuzzWorld();
    const manager = new CameraManager(DEFAULT_CAMERA_SETTINGS, world);
    const pose = blankCameraPose();
    let minClearanceM = Infinity;
    for (let frame = 0; frame < 3600; frame++) {
      const view = frameView(frame, world);
      manager.update(view, DT, { lookBack: frame % 900 > 800 }, pose);
      if (manager.stage && manager.stage !== 'hood') {
        minClearanceM = Math.min(minClearanceM, world.clearanceAt(pose.position));
      }
    }
    expect(manager.guard.violations, name).toBe(0);
    expect(minClearanceM, name).toBeGreaterThanOrEqual(0.3 - 1e-9);
    const snapshot = manager.stats.snapshot(manager.guard.violations);
    expect(snapshot.frames).toBe(3600);
  }

  it('falat súroló autó', () => {
    runScenario('wall-scrape', (frame) => {
      const z = 60 - ((frame * 25 * DT) % 120);
      return makeView({
        position: { x: 5.2, y: 0.3, z },
        headingRad: 0,
        speedMps: 25,
        latAccMps2: Math.sin(frame * 0.05) * 8,
        jumped: frame > 0 && z > 59,
        shake01: 0.5,
      });
    });
  });

  it('megpördülő autó sarok közelében', () => {
    runScenario('spin', (frame) => {
      const t = frame * DT;
      return makeView({
        position: { x: 4 + Math.cos(t * 0.7) * 2, y: 0.3, z: 62 + Math.sin(t * 0.7) * 2 },
        headingRad: t * 1.8,
        speedMps: 6,
        yawRateRadPs: 1.8,
        latAccMps2: Math.sin(t * 3) * 15,
        shake01: 0.8,
      });
    });
  });

  it('falba tolató autó', () => {
    runScenario('reverse', (frame) => {
      const t = frame * DT;
      // Háromszög-hullám: tolatás a végfal felé, majd előre.
      const phase = (t % 8) / 8;
      const z = phase < 0.5 ? 50 + phase * 2 * 13.5 : 63.5 - (phase - 0.5) * 2 * 13.5;
      const reversing = phase < 0.5;
      return makeView({
        position: { x: 0, y: 0.3, z },
        headingRad: 0,
        velocityMps: { x: 0, y: 0, z: reversing ? 3.4 : -3.4 },
        shake01: 0.3,
      });
    });
  });

  it('mezőnyben haladó autó', () => {
    const others: Obb[] = [
      carObb({ x: -2.4, y: 0.3, z: 0 }),
      carObb({ x: 2.4, y: 0.3, z: 0 }),
      carObb({ x: 0, y: 0.3, z: 8 }),
      carObb({ x: 0.8, y: 0.3, z: -9 }),
    ];
    runScenario('pack', (frame, world) => {
      world.setDynamicObbs(others);
      const z = 60 - ((frame * 30 * DT) % 120);
      const t = frame * DT;
      (others[0]?.center as { z: number }).z = z + Math.sin(t * 0.9) * 3;
      (others[1]?.center as { z: number }).z = z + Math.cos(t * 0.7) * 3;
      (others[2]?.center as { z: number }).z = z + 8 + Math.sin(t * 0.5) * 2;
      (others[3]?.center as { z: number }).z = z - 9;
      return makeView({
        position: { x: Math.sin(t * 0.4) * 1.5, y: 0.3, z },
        headingRad: Math.sin(t * 0.4) * 0.08,
        speedMps: 30,
        latAccMps2: Math.cos(t * 0.4) * 6,
        jumped: frame > 0 && z > 59,
        shake01: 0.6,
      });
    });
  });
});
