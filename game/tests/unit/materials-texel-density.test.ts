import { describe, expect, it } from 'vitest';
import {
  TEXEL_DENSITY_STANDARD,
  assessTexelDensity,
  surfaceTexelDensity,
} from '../../src/render/materials/texel-density';
import type { SurfaceTexelInput } from '../../src/render/materials/texel-density';

function plane(overrides: Partial<SurfaceTexelInput>): SurfaceTexelInput {
  return {
    id: 'plane',
    tier: 'near',
    textureWidthPx: 2048,
    textureHeightPx: 2048,
    uvSpanU: 1,
    uvSpanV: 1,
    worldWidthM: 4,
    worldHeightM: 4,
    ...overrides,
  };
}

describe('texel-sűrűség szabvány és számító (W11 4.5, W11-G5 gépi része)', () => {
  it('szabvány: közeli 512, középtáv 128, távol 32 képpont/m', () => {
    expect(TEXEL_DENSITY_STANDARD).toEqual({ near: 512, mid: 128, far: 32 });
  });

  it('ismert UV-jű síklapon a számított érték a várt', () => {
    // 2048 px textúra 4 m-es felületen, teljes UV: 512 px/m, pontosan szabványos.
    const result = surfaceTexelDensity(plane({}));
    expect(result.densityPxPerM).toBe(512);
    expect(result.ratio).toBe(1);
    expect(result.compliant).toBe(true);
    // Aszfalt mikroszerkezet-csempe: 4 m, 2048 px → közeli szabvány.
    // Kétszeres UV-ismétlés kétszeres sűrűség.
    expect(surfaceTexelDensity(plane({ uvSpanU: 2, uvSpanV: 2 })).densityPxPerM).toBe(1024);
  });

  it('a kisebbik tengely dönt (szűk keresztmetszet)', () => {
    const result = surfaceTexelDensity(plane({ worldWidthM: 8 }));
    expect(result.densityPxPerM).toBe(256);
    expect(result.compliant).toBe(true); // 0,5× még a 2×-es sávban
  });

  it('2×-nél jobban eltérő felület hibalistára kerül', () => {
    const tooSparse = surfaceTexelDensity(
      plane({ id: 'sparse', worldWidthM: 16, worldHeightM: 16 }),
    );
    expect(tooSparse.densityPxPerM).toBe(128);
    expect(tooSparse.compliant).toBe(false);
    const tooDense = surfaceTexelDensity(plane({ id: 'dense', worldWidthM: 1, worldHeightM: 1 }));
    expect(tooDense.ratio).toBe(4);
    expect(tooDense.compliant).toBe(false);
  });

  it('szintenkénti szabvány: ugyanaz a felület távol megfelel, közel nem', () => {
    const far = surfaceTexelDensity(
      plane({
        tier: 'far',
        textureWidthPx: 512,
        textureHeightPx: 512,
        worldWidthM: 16,
        worldHeightM: 16,
      }),
    );
    expect(far.densityPxPerM).toBe(32);
    expect(far.compliant).toBe(true);
    const near = surfaceTexelDensity(
      plane({
        tier: 'near',
        textureWidthPx: 512,
        textureHeightPx: 512,
        worldWidthM: 16,
        worldHeightM: 16,
      }),
    );
    expect(near.compliant).toBe(false);
  });

  it('jelentés: hibalista és közeli megfelelési arány a 95%-os kapuhoz', () => {
    const good = Array.from({ length: 19 }, (_, i) => plane({ id: `good-${i}` }));
    const bad = plane({ id: 'bad', worldWidthM: 32, worldHeightM: 32 });
    const report = assessTexelDensity([...good, bad]);
    expect(report.violations.map((v) => v.id)).toEqual(['bad']);
    expect(report.nearComplianceRatio).toBeCloseTo(0.95, 6);
    expect(report.nearGatePass).toBe(true);

    const failing = assessTexelDensity([...good.slice(0, 9), bad]);
    expect(failing.nearComplianceRatio).toBeCloseTo(0.9, 6);
    expect(failing.nearGatePass).toBe(false);

    const noNear = assessTexelDensity([plane({ tier: 'mid' })]);
    expect(noNear.nearComplianceRatio).toBeNull();
    expect(noNear.nearGatePass).toBe(false);
  });

  it('érvénytelen bemenet explicit hiba, nem néma javítás', () => {
    expect(() => surfaceTexelDensity(plane({ worldWidthM: 0 }))).toThrow();
    expect(() => surfaceTexelDensity(plane({ textureWidthPx: Number.NaN }))).toThrow();
    expect(() => surfaceTexelDensity(plane({ uvSpanU: -1 }))).toThrow();
  });
});
