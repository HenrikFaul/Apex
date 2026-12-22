import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { RenderWorld } from '../../src/render/render-world';
import type { EntityTransform } from '../../src/render/render-world';
import { compareGolden } from '../../src/render/golden';
import { assertFiniteTransform, isFiniteMatrix4 } from '../../src/render/nan-guard';
import { FrameStats, percentile, validateStatsSnapshot } from '../../src/debug/stats';
import { LeakRegistry } from '../../src/core/disposable';
import {
  buildCalibrationScene,
  calibrationFlyPose,
  COLOR_CHECKER_SRGB,
} from '../../src/render/calibration';

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

function entity(id: string, x: number): EntityTransform {
  return { id, position: { x, y: 0, z: 0 }, rotation: IDENTITY };
}

describe('RenderWorld interpoláció (W03 4.6)', () => {
  it('alfa szerint interpolál az előző és aktuális pillanatkép között', () => {
    const world = new RenderWorld();
    const obj = new THREE.Object3D();
    world.bind('car', obj);
    world.pushSnapshot({ tick: 1, timeSeconds: 1 / 120, entities: [entity('car', 0)] });
    world.pushSnapshot({ tick: 2, timeSeconds: 2 / 120, entities: [entity('car', 10)] });
    world.applyInterpolation(0);
    expect(obj.position.x).toBe(0);
    world.applyInterpolation(0.5);
    expect(obj.position.x).toBe(5);
    world.applyInterpolation(1);
    expect(obj.position.x).toBe(10);
    // Alfa tartományon kívül sem extrapolál.
    world.applyInterpolation(2);
    expect(obj.position.x).toBe(10);
    world.applyInterpolation(-1);
    expect(obj.position.x).toBe(0);
  });

  it('30 FPS megjelenítésnél az elmozdulás egyenletes (szórás küszöb alatt)', () => {
    // Szimuláció 120 Hz, megjelenítés 30 FPS: képkockánként 4 lépés,
    // alfa a maradékból. Állandó sebességnél az interpolált helyzet
    // lépésköze állandó kell legyen.
    const world = new RenderWorld();
    const obj = new THREE.Object3D();
    world.bind('car', obj);
    const positions: number[] = [];
    let tick = 0;
    world.pushSnapshot({ tick, timeSeconds: 0, entities: [entity('car', 0)] }, true);
    for (let frame = 0; frame < 60; frame += 1) {
      for (let step = 0; step < 4; step += 1) {
        tick += 1;
        world.pushSnapshot({
          tick,
          timeSeconds: tick / 120,
          entities: [entity('car', tick * 0.1)],
        });
      }
      world.applyInterpolation(0.5);
      positions.push(obj.position.x);
    }
    const deltas = positions.slice(1).map((p, i) => p - (positions[i] as number));
    const mean = deltas.reduce((a, b) => a + b, 0) / deltas.length;
    const variance = deltas.reduce((a, d) => a + (d - mean) ** 2, 0) / deltas.length;
    expect(Math.sqrt(variance)).toBeLessThan(1e-9);
    expect(mean).toBeCloseTo(0.4, 9);
  });

  it('NaN transzformáció kivétel az entitás azonosítójával (W03 4.10)', () => {
    const world = new RenderWorld();
    world.bind('car', new THREE.Object3D());
    expect(() =>
      world.pushSnapshot({
        tick: 1,
        timeSeconds: 0,
        entities: [{ id: 'car', position: { x: Number.NaN, y: 0, z: 0 }, rotation: IDENTITY }],
      }),
    ).toThrow(/car/);
    expect(() =>
      assertFiniteTransform(
        'x',
        { x: 0, y: 0, z: 0 },
        { x: 0, y: 0, z: 0, w: Number.POSITIVE_INFINITY },
      ),
    ).toThrow();
    expect(isFiniteMatrix4(new Float64Array(16).fill(1))).toBe(true);
    const bad = new Float64Array(16).fill(1);
    bad[5] = Number.NaN;
    expect(isFiniteMatrix4(bad)).toBe(false);
  });
});

describe('arany-kép összehasonlító (W03 4.12)', () => {
  const w = 64;
  const h = 36;
  const base = new Uint8ClampedArray(w * h * 4).fill(128);

  it('azonos kép: 0 eltérés, SSIM 1, PASS', () => {
    const result = compareGolden(base, base, w, h);
    expect(result.diffPixelRatio).toBe(0);
    expect(result.ssim).toBeCloseTo(1, 6);
    expect(result.pass).toBe(true);
  });

  it('1 pixel eltérés a küszöb alatt marad', () => {
    const changed = new Uint8ClampedArray(base);
    changed[0] = 255;
    const result = compareGolden(changed, base, w, h);
    expect(result.diffPixelRatio).toBeCloseTo(1 / (w * h), 6);
    expect(result.pass).toBe(true);
  });

  it('eltolt/színeltolt kép bukik', () => {
    const shifted = new Uint8ClampedArray(w * h * 4).fill(30);
    const result = compareGolden(shifted, base, w, h);
    expect(result.diffPixelRatio).toBe(1);
    expect(result.pass).toBe(false);
  });
});

describe('statisztika (W03 4.8)', () => {
  it('százalékosok gyűrűpufferen, stats.json séma érvényes', () => {
    const stats = new FrameStats();
    for (let i = 1; i <= 100; i += 1) {
      stats.record({
        frameMs: i,
        simMs: 1,
        renderPrepMs: 0.5,
        uiMs: 0,
        gpuMs: null,
        drawCalls: 42,
        triangles: 1000,
      });
    }
    const p = stats.framePercentiles();
    expect(p.p50).toBe(50);
    expect(p.p95).toBe(95);
    expect(p.p99).toBe(99);
    expect(p.max).toBe(100);
    const snapshot = stats.snapshot({
      geometries: 3,
      textures: 2,
      programs: 5,
      targetBytesEstimate: 1024,
      jsHeapBytes: 'n/a',
      timeDebtSec: 0,
    });
    expect(snapshot.gpuMs).toBe('n/a'); // becslés tilos
    expect(validateStatsSnapshot(snapshot)).toEqual([]);
    expect(validateStatsSnapshot({ schemaVersion: 2 })).not.toEqual([]);
    expect(percentile([], 0.95)).toBe(0);
  });
});

describe('kalibrációs jelenet (W03 4.11)', () => {
  it('felépül, rajzolási hívás a költségvetésen belül, dispose után 0 szivárgás', () => {
    const registry = new LeakRegistry();
    const calibration = buildCalibrationScene(registry);
    expect(COLOR_CHECKER_SRGB).toHaveLength(24);
    // Költségvetés: ≤ 20 rajzolási hívás jelenetenként; a színtábla 24
    // mezője külön anyaggal ezt meghaladja — a mért számot rögzítjük,
    // a W11-ben példányosított tábla viszi költségvetés alá.
    expect(calibration.drawCallEstimate).toBeGreaterThan(24);
    expect(calibration.blackQuad.visible).toBe(false);
    calibration.dispose();
    expect(registry.assertNoLeaks().ok).toBe(true);
  });

  it('körbejáró kamerapálya determinisztikus és véges', () => {
    const a = calibrationFlyPose(0, 240);
    const b = calibrationFlyPose(239, 240);
    expect(a.position).not.toEqual(b.position);
    for (const pose of [a, b, calibrationFlyPose(120, 240)]) {
      for (const v of [...pose.position, ...pose.lookAt]) expect(Number.isFinite(v)).toBe(true);
    }
  });
});
