import { describe, expect, it } from 'vitest';
import {
  computeResolution,
  estimateTargetBytes,
  expectedTargetSize,
} from '../../src/render/resolution';
import { FrameGraph, StateGuard, TargetPool, orderPasses } from '../../src/render/frame-graph';
import type { FramePass, TargetFactory } from '../../src/render/frame-graph';
import { GRAPHICS_PROFILES } from '../../src/render/types';
import type { TargetDesc } from '../../src/render/types';

describe('felbontás-számítás (W03 4.4)', () => {
  it('CSS × DPR × skála költségvetés alatt változatlan', () => {
    const r = computeResolution({
      cssWidth: 1280,
      cssHeight: 720,
      devicePixelRatio: 1,
      profile: GRAPHICS_PROFILES.high,
    });
    expect(r).toMatchObject({ width: 1280, height: 720, budgetScale: 1 });
  });

  it('DPR 2 magas profilon a 2,07 MP költségvetésre vág, aránytartva', () => {
    const r = computeResolution({
      cssWidth: 1920,
      cssHeight: 1080,
      devicePixelRatio: 2,
      profile: GRAPHICS_PROFILES.high,
    });
    expect(r.pixelCount).toBeLessThanOrEqual(1920 * 1080);
    expect(r.width / r.height).toBeCloseTo(16 / 9, 2);
    expect(r.budgetScale).toBeLessThan(1);
  });

  it('páratlan méretek és render-skála', () => {
    const r = computeResolution({
      cssWidth: 1365,
      cssHeight: 767,
      devicePixelRatio: 1.25,
      profile: { ...GRAPHICS_PROFILES.low, renderScale: 0.75 },
    });
    expect(Number.isInteger(r.width)).toBe(true);
    expect(r.pixelCount).toBeLessThanOrEqual(1280 * 720);
  });

  it('érvénytelen bemenet kivétel, nem néma javítás', () => {
    expect(() =>
      computeResolution({
        cssWidth: 0,
        cssHeight: 720,
        devicePixelRatio: 1,
        profile: GRAPHICS_PROFILES.low,
      }),
    ).toThrow();
    expect(() =>
      computeResolution({
        cssWidth: 800,
        cssHeight: 600,
        devicePixelRatio: 1,
        profile: { ...GRAPHICS_PROFILES.low, renderScale: 1.5 },
      }),
    ).toThrow();
  });

  it('célpuffer várt méret és memória-becslés', () => {
    const desc: TargetDesc = { format: 'rgba16f', scale: 0.5, samples: 4 };
    expect(expectedTargetSize(desc, { width: 1920, height: 1080 })).toEqual({
      width: 960,
      height: 540,
    });
    expect(estimateTargetBytes(desc, { width: 1920, height: 1080 })).toBe(960 * 540 * 8 * 4);
  });
});

interface FakeTarget {
  width: number;
  height: number;
  disposed: boolean;
}

function fakeFactory(): TargetFactory<FakeTarget> & { created: number } {
  const factory = {
    created: 0,
    create: (_desc: TargetDesc, size: { width: number; height: number }): FakeTarget => {
      factory.created += 1;
      return { width: size.width, height: size.height, disposed: false };
    },
    resize: (target: FakeTarget, _desc: TargetDesc, size: { width: number; height: number }) => {
      target.width = size.width;
      target.height = size.height;
    },
    dispose: (target: FakeTarget) => {
      target.disposed = true;
    },
    sizeOf: (target: FakeTarget) => ({ width: target.width, height: target.height }),
  };
  return factory;
}

describe('képkocka-gráf és célpuffer-készlet (W03 4.5)', () => {
  const hdr: TargetDesc = { format: 'rgba16f', scale: 1, samples: 4 };

  it('rendezés függőség szerint', () => {
    const passes: FramePass<FakeTarget>[] = [
      { name: 'out', inputs: ['hdr'], output: 'screen', execute: () => undefined },
      { name: 'scene', inputs: [], output: 'hdr', outputDesc: hdr, execute: () => undefined },
    ];
    expect(orderPasses(passes).map((p) => p.name)).toEqual(['scene', 'out']);
  });

  it('körkörös függés és hiányzó bemenet kivétel', () => {
    const cyclic: FramePass<FakeTarget>[] = [
      { name: 'a', inputs: ['b-out'], output: 'a-out', outputDesc: hdr, execute: () => undefined },
      { name: 'b', inputs: ['a-out'], output: 'b-out', outputDesc: hdr, execute: () => undefined },
    ];
    expect(() => orderPasses(cyclic)).toThrow(/körkörös/);
    const missing: FramePass<FakeTarget>[] = [
      { name: 'out', inputs: ['nope'], output: 'screen', execute: () => undefined },
    ];
    expect(() => orderPasses(missing)).toThrow(/senki nem állítja elő/);
  });

  it('azonos leíró újrahasznosul, eltérő nem; képkocka végén minden visszakerül', () => {
    const factory = fakeFactory();
    const pool = new TargetPool(factory, { width: 1280, height: 720 });
    const first = pool.acquire(hdr);
    pool.release(first);
    const second = pool.acquire(hdr);
    expect(second).toBe(first);
    const other = pool.acquire({ ...hdr, samples: 0 });
    expect(other).not.toBe(first);
    expect(factory.created).toBe(2);
    pool.release(second);
    pool.release(other);
    expect(pool.inUseCount).toBe(0);
    expect(() => pool.release(other)).toThrow();
  });

  it('100 átméretezés után invariáns sértetlen, erőforrásszám változatlan (W03-G3 magja)', () => {
    const factory = fakeFactory();
    const pool = new TargetPool(factory, { width: 1280, height: 720 });
    const held = pool.acquire(hdr);
    const half = pool.acquire({ format: 'rgba8', scale: 0.5, samples: 0 });
    pool.release(held);
    pool.release(half);
    const createdBefore = factory.created;
    let seed = 42;
    const rand = (): number => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };
    for (let i = 0; i < 100; i += 1) {
      const width = 320 + Math.floor(rand() * 2240);
      const height = 240 + Math.floor(rand() * 1200);
      pool.resizeAll({ width, height });
      pool.assertInvariant();
    }
    expect(factory.created).toBe(createdBefore);
    expect(pool.size).toBe(2);
  });

  it('állapot-őr: egymásba ágyazás visszaállít, kiegyensúlyozatlan verem kivétel', () => {
    let state = {
      target: undefined as FakeTarget | undefined,
      viewport: { x: 0, y: 0, width: 10, height: 10 },
      scissorTest: false,
    };
    const guard = new StateGuard<FakeTarget>({
      read: () => state,
      write: (next) => {
        state = { target: next.target, viewport: next.viewport, scissorTest: next.scissorTest };
      },
    });
    const restoreOuter = guard.push({
      target: undefined,
      viewport: { x: 0, y: 0, width: 20, height: 20 },
      scissorTest: true,
    });
    const restoreInner = guard.push({
      target: undefined,
      viewport: { x: 1, y: 1, width: 5, height: 5 },
      scissorTest: false,
    });
    restoreInner();
    expect(state.viewport.width).toBe(20);
    expect(() => guard.assertBalanced()).toThrow(/vissza nem állított/);
    restoreOuter();
    guard.assertBalanced();
    expect(state.viewport.width).toBe(10);
  });

  it('szándékosan vissza nem állító pass képkocka-végén kivételt kap', () => {
    const factory = fakeFactory();
    const pool = new TargetPool(factory, { width: 640, height: 360 });
    let state = {
      target: undefined as FakeTarget | undefined,
      viewport: { x: 0, y: 0, width: 640, height: 360 },
      scissorTest: false,
    };
    const guard = new StateGuard<FakeTarget>({
      read: () => state,
      write: (next) => {
        state = { target: next.target, viewport: next.viewport, scissorTest: next.scissorTest };
      },
    });
    const badPass: FramePass<FakeTarget> = {
      name: 'bad',
      inputs: [],
      output: 'hdr',
      outputDesc: hdr,
      execute: (ctx) => {
        ctx.guard.push({
          target: ctx.output(),
          viewport: { x: 0, y: 0, width: 640, height: 360 },
          scissorTest: false,
        });
        // szándékosan nincs restore()
      },
    };
    const graph = new FrameGraph([badPass], pool, guard);
    expect(() => graph.execute({ width: 640, height: 360 })).toThrow(/vissza nem állított/);
    expect(pool.inUseCount).toBe(0); // hiba esetén is visszakerül a célpuffer
  });
});
