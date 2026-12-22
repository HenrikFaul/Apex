/**
 * Állvány-, tartalék-, váltás- és validátor-tesztek (W08 4.3–4.8,
 * T-W08-01/04/05/06/07/08, kapuk: W08-G1, W08-G2).
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  AnchoredRig,
  CameraCollisionWorld,
  CameraInvariantError,
  CameraManager,
  DEFAULT_CAMERA_SETTINGS,
  RenderLayer,
  RIG_LAYER_MASKS,
  SAMPLE_CAR_ANCHORS,
  SAMPLE_INTERIOR_BOXES,
  blankCameraPose,
  canOpenFreeCamera,
  obbClearance,
  trackCameraDefFromData,
  validateCockpitAnchor,
  validateTrackCameras,
  type CameraPose,
  type CameraRigId,
  type CameraView,
  type Obb,
} from '../../src/render/camera/index';
import { carObb, makeView, roomWalls, wall } from './camera-helpers';

const DT = 1 / 60;

function settle(
  manager: CameraManager,
  view: CameraView,
  frames = 180,
  lookBack = false,
): CameraPose {
  const pose = blankCameraPose();
  for (let frame = 0; frame < frames; frame++) {
    manager.update(view, DT, { lookBack }, pose);
  }
  return pose;
}

function expectInvariant(world: CameraCollisionWorld, view: CameraView, pose: CameraPose): void {
  expect(world.clearanceAt(pose.position)).toBeGreaterThanOrEqual(0.3);
  expect(obbClearance(view.keepOut, pose.position)).toBeGreaterThan(0);
  expect(Number.isFinite(pose.position.x)).toBe(true);
  expect(Number.isFinite(pose.position.y)).toBe(true);
  expect(Number.isFinite(pose.position.z)).toBe(true);
}

describe('W08-G1: a legacy-hibák helyzetei', () => {
  it('(a) hátsó rész 0,5 m-re a faltól: emelt lépcső, szabad kép', () => {
    const world = new CameraCollisionWorld([wall(-10, 2.85, 10, 2.85, 1.6)], []);
    const manager = new CameraManager(DEFAULT_CAMERA_SETTINGS, world);
    const view = makeView();
    const pose = settle(manager, view);
    expect(manager.stage).toBe('raised');
    expectInvariant(world, view, pose);
  });

  it('(b) 6 m széles boxutca két fal között, keresztben álló autó', () => {
    const walls = [wall(-3, -30, -3, 30, 3), wall(3, -30, 3, 30, 3)];
    const world = new CameraCollisionWorld(walls, []);
    const manager = new CameraManager(DEFAULT_CAMERA_SETTINGS, world);
    const view = makeView({ headingRad: Math.PI / 2 });
    const pose = settle(manager, view);
    expect(manager.stage).toBe('nearChase');
    expectInvariant(world, view, pose);
  });

  it('(c) sarokba szorulva: közeli horgony', () => {
    const walls = [wall(-10, 3.4, 10, 3.4, 3), wall(2, -10, 2, 10, 3)];
    const world = new CameraCollisionWorld(walls, []);
    const manager = new CameraManager(DEFAULT_CAMERA_SETTINGS, world);
    const view = makeView();
    const pose = settle(manager, view);
    expect(manager.stage).toBe('nearChase');
    expectInvariant(world, view, pose);
  });

  it('(d) mezőnyben két autó között', () => {
    const world = new CameraCollisionWorld([], []);
    world.setDynamicObbs([
      carObb({ x: -2.2, y: 0.3, z: 5.6 }),
      carObb({ x: 2.2, y: 0.3, z: 5.6 }),
      carObb({ x: 0, y: 0.3, z: 11 }),
    ]);
    const manager = new CameraManager(DEFAULT_CAMERA_SETTINGS, world);
    const view = makeView();
    const pose = settle(manager, view);
    expect(manager.stage).toBe('full');
    expectInvariant(world, view, pose);
  });

  it('(e) falnak háttal megpördülve, magas fal: végső tartalék', () => {
    const world = new CameraCollisionWorld([wall(-10, 2.85, 10, 2.85, 3)], []);
    const manager = new CameraManager(DEFAULT_CAMERA_SETTINGS, world);
    const view = makeView();
    const pose = settle(manager, view);
    expect(manager.stage).toBe('hood');
    // Szerelt horgony: a motorháztetőn ül, előre néz, véges póz.
    expect(pose.position.z).toBeCloseTo(SAMPLE_CAR_ANCHORS.hood.z, 2);
    expect(Number.isFinite(pose.position.x)).toBe(true);
  });
});

describe('tartalék-létra lépcsői és hiszterézis (T-W08-04)', () => {
  it('shortened: magas fal a kar útjában, minArm fölött rövidül', () => {
    const world = new CameraCollisionWorld([wall(-10, 5, 10, 5, 3)], []);
    const manager = new CameraManager(DEFAULT_CAMERA_SETTINGS, world);
    const view = makeView();
    const pose = settle(manager, view);
    expect(manager.stage).toBe('shortened');
    expectInvariant(world, view, pose);
    const armM = Math.hypot(pose.position.x, pose.position.y - 1.4, pose.position.z);
    expect(armM).toBeGreaterThanOrEqual(SAMPLE_CAR_ANCHORS.minArmM);
  });

  it('hiszterézis: javulás csak 0,5 s folyamatos elérhetőség után', () => {
    const world = new CameraCollisionWorld([], []);
    const truck: Obb = {
      center: { x: 0, y: 1.5, z: 7 },
      orientation: { x: 0, y: 0, z: 0, w: 1 },
      halfExtents: { x: 1.2, y: 1.5, z: 2 },
    };
    world.setDynamicObbs([truck]);
    const manager = new CameraManager(DEFAULT_CAMERA_SETTINGS, world);
    const view = makeView();
    const pose = settle(manager, view);
    expect(manager.stage).toBe('shortened');
    // Akadály eltűnik: 0,3 s múlva még shortened, 0,7 s múlva full.
    (truck.center as { z: number }).z = 40;
    settle(manager, view, 18);
    expect(manager.stage).toBe('shortened');
    settle(manager, view, 30);
    expect(manager.stage).toBe('full');
    expectInvariant(world, view, pose);
  });

  it('romlás azonnali: fal elé kerülve nincs hiszterézis-várakozás', () => {
    const world = new CameraCollisionWorld([], []);
    const truck: Obb = {
      center: { x: 0, y: 1.5, z: 40 },
      orientation: { x: 0, y: 0, z: 0, w: 1 },
      halfExtents: { x: 1.2, y: 1.5, z: 2 },
    };
    world.setDynamicObbs([truck]);
    const manager = new CameraManager(DEFAULT_CAMERA_SETTINGS, world);
    const view = makeView();
    settle(manager, view);
    expect(manager.stage).toBe('full');
    (truck.center as { z: number }).z = 7;
    const pose = blankCameraPose();
    manager.update(view, DT, { lookBack: false }, pose);
    expect(manager.stage).toBe('shortened');
    expectInvariant(world, view, pose);
  });
});

describe('horgony-állványok és rétegek (T-W08-05)', () => {
  it('belső/motorháztető/tető póz, közelsík, látószög', () => {
    const view = makeView();
    const pose = blankCameraPose();
    new AnchoredRig('cockpit', DEFAULT_CAMERA_SETTINGS).update(view, DT, { lookBack01: 0 }, pose);
    expect(pose.position.x).toBeCloseTo(-0.35, 6);
    expect(pose.position.y).toBeCloseTo(1.15, 6);
    expect(pose.position.z).toBeCloseTo(0.15, 6);
    expect(pose.nearM).toBe(0.05);
    expect(pose.fovDeg).toBe(68);

    new AnchoredRig('hood', DEFAULT_CAMERA_SETTINGS).update(view, DT, { lookBack01: 0 }, pose);
    expect(pose.position.z).toBeCloseTo(-1.9, 6);
    expect(pose.nearM).toBe(0.2);

    new AnchoredRig('tcam', DEFAULT_CAMERA_SETTINGS).update(view, DT, { lookBack01: 0 }, pose);
    expect(pose.position.y).toBeCloseTo(1.45, 6);
  });

  it('réteg-maszkok: belső nem rajzol sisakot/héjat, külső nem rajzol belsőt', () => {
    expect(RIG_LAYER_MASKS.cockpit & RenderLayer.OwnHelmet).toBe(0);
    expect(RIG_LAYER_MASKS.cockpit & RenderLayer.CarExterior).toBe(0);
    expect(RIG_LAYER_MASKS.cockpit & RenderLayer.OwnInterior).not.toBe(0);
    expect(RIG_LAYER_MASKS.chase & RenderLayer.OwnInterior).toBe(0);
    expect(RIG_LAYER_MASKS.chase & RenderLayer.CarExterior).not.toBe(0);
    expect(RIG_LAYER_MASKS.free & RenderLayer.Debug).toBe(0);
    for (const mask of Object.values(RIG_LAYER_MASKS)) {
      expect(mask & RenderLayer.World).not.toBe(0);
    }
  });

  it('fejmozgás korlátos (≤ 3 cm), kanyarba nézés ≤ 8°', () => {
    const rig = new AnchoredRig('cockpit', DEFAULT_CAMERA_SETTINGS);
    const pose = blankCameraPose();
    const view = makeView({ latAccMps2: 30, longAccMps2: -20 });
    for (let frame = 0; frame < 240; frame++) {
      rig.update(view, DT, { lookBack01: 0 }, pose);
    }
    const offsetM = Math.hypot(pose.position.x - -0.35, pose.position.z - 0.15);
    expect(offsetM).toBeLessThanOrEqual(0.03 + 1e-9);
    // Előre irány x komponense = sin(kanyarba-nézés szöge) ≤ sin 8°.
    const q = pose.orientation;
    const forwardX = -2 * (q.x * q.z + q.w * q.y);
    expect(forwardX).toBeGreaterThan(0.1);
    expect(forwardX).toBeLessThanOrEqual(Math.sin((8 * Math.PI) / 180) + 1e-6);
  });

  it('horizont-rögzítés: dőlt autónál is vízszintes a kép', () => {
    const settings = { ...DEFAULT_CAMERA_SETTINGS, horizonLockEnabled: true };
    const rig = new AnchoredRig('cockpit', settings);
    const pose = blankCameraPose();
    const view = makeView();
    // Gurulás az előre tengely körül (helyi Z).
    const rolled = {
      ...view,
      carOrientation: { x: 0, y: 0, z: Math.sin(-0.15), w: Math.cos(0.15) },
    };
    rig.update(rolled, DT, { lookBack01: 0 }, pose);
    const q = pose.orientation;
    // Jobb irány y komponense ~0: nincs dőlés a képen.
    const rightY = 2 * (q.x * q.y + q.w * q.z);
    expect(Math.abs(rightY)).toBeLessThan(1e-6);
  });

  it('szélvédő-kúp: mintaautó szabad, karosszéria-héj hibát ad', () => {
    expect(validateCockpitAnchor(SAMPLE_CAR_ANCHORS.cockpit, SAMPLE_INTERIOR_BOXES)).toEqual([]);
    const withShell = [
      ...SAMPLE_INTERIOR_BOXES,
      {
        id: 'body-shell',
        centerLocal: { x: 0, y: 0.6, z: 0 },
        halfExtents: { x: 0.9, y: 0.6, z: 2.3 },
        declaredInterior: false,
      },
    ];
    const issues = validateCockpitAnchor(SAMPLE_CAR_ANCHORS.cockpit, withShell);
    expect(issues.some((issue) => issue.rule === 'windshield-cone')).toBe(true);
    expect(issues.some((issue) => issue.rule === 'anchor-clearance')).toBe(true);
  });
});

describe('követő kamera viselkedése (T-W08-02)', () => {
  it('oldaleltolás a kanyar külső íve felé, ±0,8 m korláttal', () => {
    const world = new CameraCollisionWorld([], []);
    const manager = new CameraManager(DEFAULT_CAMERA_SETTINGS, world);
    // Jobb kanyar: latAcc > 0, a kamera balra (negatív x) tolódik.
    const pose = settle(manager, makeView({ latAccMps2: 30 }));
    expect(pose.position.x).toBeCloseTo(-0.8, 1);
    const poseLeft = settle(manager, makeView({ latAccMps2: -10 }));
    expect(poseLeft.position.x).toBeGreaterThan(0.2);
  });

  it('látószög sebességgel 60°-ról legfeljebb 72°-ra nő', () => {
    const world = new CameraCollisionWorld([], []);
    const manager = new CameraManager(DEFAULT_CAMERA_SETTINGS, world);
    const pose = blankCameraPose();
    let carZ = 0;
    for (let frame = 0; frame < 600; frame++) {
      carZ -= 70 * DT;
      manager.update(
        makeView({ position: { x: 0, y: 0.3, z: carZ }, speedMps: 70 }),
        DT,
        { lookBack: false },
        pose,
      );
    }
    expect(pose.fovDeg).toBeGreaterThan(70);
    expect(pose.fovDeg).toBeLessThanOrEqual(72);
    expect(manager.stage).toBe('full');
  });

  it('hátranézés íven: nem kerül a tiltott térfogatba, elöl ér véget', () => {
    const world = new CameraCollisionWorld([], []);
    const manager = new CameraManager(DEFAULT_CAMERA_SETTINGS, world);
    const view = makeView();
    settle(manager, view);
    const pose = blankCameraPose();
    let minRadiusM = Infinity;
    for (let frame = 0; frame < 240; frame++) {
      manager.update(view, DT, { lookBack: true }, pose);
      expect(obbClearance(view.keepOut, pose.position)).toBeGreaterThan(0);
      minRadiusM = Math.min(minRadiusM, Math.hypot(pose.position.x, pose.position.z));
    }
    expect(minRadiusM).toBeGreaterThan(2.9);
    expect(pose.position.z).toBeLessThan(-5);
  });

  it('rázás korlátos (≤ 2 cm) és távolság-tartalékhoz igazodik', () => {
    const world = new CameraCollisionWorld([], []);
    const calm = new CameraManager(DEFAULT_CAMERA_SETTINGS, world);
    const shaken = new CameraManager(DEFAULT_CAMERA_SETTINGS, world);
    const poseCalm = settle(calm, makeView());
    const poseShaken = blankCameraPose();
    let maxDeviationM = 0;
    for (let frame = 0; frame < 300; frame++) {
      shaken.update(makeView({ shake01: 1 }), DT, { lookBack: false }, poseShaken);
      if (frame > 180) {
        maxDeviationM = Math.max(
          maxDeviationM,
          Math.hypot(
            poseShaken.position.x - poseCalm.position.x,
            poseShaken.position.y - poseCalm.position.y,
            poseShaken.position.z - poseCalm.position.z,
          ),
        );
      }
    }
    expect(maxDeviationM).toBeGreaterThan(0.005);
    expect(maxDeviationM).toBeLessThanOrEqual(0.02 + 1e-9);
  });
});

describe('váltások, teleport, NaN (T-W08-07, W08-G2)', () => {
  it('100 állványváltás: 0 invariáns-sértés, maszk azonnal vált', () => {
    const world = new CameraCollisionWorld(roomWalls(9, 9), []);
    const manager = new CameraManager(DEFAULT_CAMERA_SETTINGS, world);
    const view = makeView();
    const pose = settle(manager, view, 60);
    const rigs: CameraRigId[] = ['cockpit', 'hood', 'tcam', 'chase'];
    for (let i = 0; i < 100; i++) {
      const target = rigs[i % rigs.length] as CameraRigId;
      expect(manager.requestSwitch(target, i % 2 === 0 ? 'cut' : 'fade')).toBe(true);
      manager.update(view, DT, { lookBack: false }, pose);
      expect(manager.activeRigId).toBe(target);
      expect(pose.layerMask).toBe(RIG_LAYER_MASKS[target]);
      if (target === 'chase') expectInvariant(world, view, pose);
      manager.update(view, DT, { lookBack: false }, pose);
      manager.update(view, DT, { lookBack: false }, pose);
    }
    expect(manager.guard.violations).toBe(0);
    expect(manager.stats.rigSwitches).toBe(100);
  });

  it('elhalványítás 120 ms alatt lecseng', () => {
    const world = new CameraCollisionWorld([], []);
    const manager = new CameraManager(DEFAULT_CAMERA_SETTINGS, world);
    const view = makeView();
    const pose = settle(manager, view, 10);
    manager.requestSwitch('cockpit', 'fade');
    manager.update(view, DT, { lookBack: false }, pose);
    expect(manager.fadeAlpha01).toBeGreaterThan(0.8);
    for (let frame = 0; frame < 8; frame++) {
      manager.update(view, DT, { lookBack: false }, pose);
    }
    expect(manager.fadeAlpha01).toBe(0);
  });

  it('teleport: ugyanabban a képkockában a helyén van a kamera', () => {
    const world = new CameraCollisionWorld([], []);
    const manager = new CameraManager(DEFAULT_CAMERA_SETTINGS, world);
    settle(manager, makeView());
    const pose = blankCameraPose();
    const teleported = makeView({
      position: { x: 50, y: 0.3, z: 50 },
      headingRad: 1,
      jumped: true,
    });
    manager.update(teleported, DT, { lookBack: false }, pose);
    const distanceM = Math.hypot(pose.position.x - 50, pose.position.z - 50);
    expect(distanceM).toBeGreaterThan(5);
    expect(distanceM).toBeLessThan(6.2);
    expect(manager.stage).toBe('full');
  });

  it('NaN bemenet: az előző érvényes póz marad, hibajelzéssel', () => {
    const world = new CameraCollisionWorld([], []);
    const manager = new CameraManager(DEFAULT_CAMERA_SETTINGS, world);
    const before = settle(manager, makeView());
    const pose = blankCameraPose();
    manager.update(makeView({ shake01: Number.NaN }), DT, { lookBack: false }, pose);
    expect(pose.position.x).toBeCloseTo(before.position.x, 9);
    expect(pose.position.z).toBeCloseTo(before.position.z, 9);
    expect(manager.stats.nanRecoveries).toBe(1);
    expect(manager.lastError).not.toBeNull();
  });
});

describe('invariáns-őr (T-W08-06)', () => {
  it('falba tett próba-póz fejlesztői módban kivételt dob', () => {
    const world = new CameraCollisionWorld([wall(-10, 3, 10, 3, 3)], []);
    const manager = new CameraManager(DEFAULT_CAMERA_SETTINGS, world, {
      guardMode: 'throw',
      initialRig: 'free',
    });
    const view = makeView();
    manager.freeRig.position.x = 0;
    manager.freeRig.position.y = 1.4;
    manager.freeRig.position.z = 2.9; // 0,1 m-re a faltól
    expect(() => manager.update(view, DT, { lookBack: false }, blankCameraPose())).toThrow(
      CameraInvariantError,
    );
  });

  it('éles módban számlál és a végső tartalékra vált', () => {
    const world = new CameraCollisionWorld([wall(-10, 3, 10, 3, 3)], []);
    const manager = new CameraManager(DEFAULT_CAMERA_SETTINGS, world, {
      guardMode: 'count',
      initialRig: 'free',
    });
    const view = makeView();
    manager.freeRig.position.z = 2.9;
    manager.freeRig.position.y = 1.4;
    const pose = blankCameraPose();
    manager.update(view, DT, { lookBack: false }, pose);
    expect(manager.guard.violations).toBe(1);
    expect(pose.position.z).toBeCloseTo(SAMPLE_CAR_ANCHORS.hood.z, 6);
    const snapshot = manager.stats.snapshot(manager.guard.violations);
    expect(snapshot.invariantViolations).toBe(1);
  });
});

describe('szabad kamera és pályakamerák (T-W08-08)', () => {
  it('állapot-őr: csak Paused/Finished/Results állapotból nyitható', () => {
    expect(canOpenFreeCamera('Paused')).toBe(true);
    expect(canOpenFreeCamera('Finished')).toBe(true);
    expect(canOpenFreeCamera('Results')).toBe(true);
    expect(canOpenFreeCamera('Racing')).toBe(false);
    expect(canOpenFreeCamera('Grid')).toBe(false);
    expect(canOpenFreeCamera('Menu')).toBe(false);
  });

  it('nem vihető falba és a kocsiba; kilépéskor előző állvány áll vissza', () => {
    const world = new CameraCollisionWorld(roomWalls(6, 6, 3), []);
    const manager = new CameraManager(DEFAULT_CAMERA_SETTINGS, world);
    const view = makeView();
    settle(manager, view, 30);
    manager.requestSwitch('cockpit');
    manager.update(view, DT, { lookBack: false }, blankCameraPose());
    expect(manager.openFreeCamera('Racing', view)).toBe(false);
    expect(manager.openFreeCamera('Paused', view)).toBe(true);
    expect(manager.activeRigId).toBe('free');
    // Fal felé mozgatás sok lépésben: sosem kerül 0,3 m-nél közelebb.
    manager.freeRig.yawRad = Math.PI; // +Z felé néz (a fal felé)
    manager.freeRig.pitchRad = 0;
    for (let i = 0; i < 200; i++) {
      manager.freeRig.move(view, { forward01: 1, right01: 0, up01: 0 }, DT);
      expect(world.clearanceAt(manager.freeRig.position)).toBeGreaterThanOrEqual(0.3);
      expect(obbClearance(view.keepOut, manager.freeRig.position)).toBeGreaterThan(0);
    }
    expect(manager.freeRig.position.z).toBeGreaterThan(5);
    // Állapotváltás Racingre: automatikus visszaállás (legacy hiba javítása).
    manager.notifyState('Racing', view);
    expect(manager.activeRigId).toBe('cockpit');
  });

  it('pályakamera-validátor: jó adat átmegy, hibásak jelölve', () => {
    const world = new CameraCollisionWorld([wall(-20, -20, 20, -20, 3)], []);
    const good = trackCameraDefFromData(
      { id: 'cam-1', position: { x: 0, y: 6, z: 10 }, lookAtSM: 0 },
      () => ({ x: 0, y: 0.3, z: 0 }),
    );
    expect(validateTrackCameras([good], world, [])).toEqual([]);
    const bad = [
      { ...good, id: 'bad-fov', fovMinDeg: 80, fovMaxDeg: 40 },
      { ...good, id: 'bad-los', position: { x: 0, y: 1, z: -25 } },
      { ...good, id: 'bad-clearance', position: { x: 0, y: 1, z: -19.9 } },
    ];
    const occupied = [{ min: { x: -1, y: 0, z: 9 }, max: { x: 1, y: 8, z: 11 } }];
    const issues = validateTrackCameras([...bad, good], world, occupied);
    const rules = new Set(issues.map((issue) => `${issue.cameraId}:${issue.rule}`));
    expect(rules.has('bad-fov:fov-range')).toBe(true);
    expect(rules.has('bad-los:line-of-sight')).toBe(true);
    expect(rules.has('bad-clearance:clearance')).toBe(true);
    expect(rules.has('cam-1:occupied-zone')).toBe(true);
  });
});

describe('statikus szabályok (W08 7.1 és 9. pont)', () => {
  it('nincs név szerinti keresés, bejárás, véletlen, időzítő a kamerában', () => {
    const dir = join(process.cwd(), 'src/render/camera');
    for (const file of readdirSync(dir)) {
      if (!file.endsWith('.ts')) continue;
      const source = readFileSync(join(dir, file), 'utf8');
      expect(source, file).not.toContain('getObjectByName');
      expect(source, file).not.toContain('.traverse(');
      expect(source, file).not.toContain('Math.random');
      expect(source, file).not.toContain('setInterval');
      expect(source, file).not.toContain('setTimeout');
    }
  });

  it('a render/camera a sim-ből csak típust importál', () => {
    const dir = join(process.cwd(), 'src/render/camera');
    for (const file of readdirSync(dir)) {
      if (!file.endsWith('.ts')) continue;
      const source = readFileSync(join(dir, file), 'utf8');
      for (const line of source.split('\n')) {
        if (line.includes("from '../../sim/")) {
          expect(line, `${file}: ${line}`).toContain('import type');
        }
      }
    }
  });
});
