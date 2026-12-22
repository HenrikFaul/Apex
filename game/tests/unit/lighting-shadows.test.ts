import { describe, expect, it } from 'vitest';
import {
  CASCADE_CONFIGS,
  cascadeDueOnFrame,
  cascadeSplitDistances,
  cascadeTexelSizeM,
  contactBlobStrength,
  shadowBiasForTexel,
  snapCascadeCenter,
  snapToTexelGrid,
} from '../../src/render/lighting/shadows';

describe('kaszkád-konfiguráció profilonként (W11 4.3 tábla)', () => {
  it('a tábla értékei pontosan a specifikáció szerint', () => {
    expect(CASCADE_CONFIGS.ultra).toMatchObject({
      count: 4,
      resolution: 2048,
      maxDistanceM: 250,
      filterSize: 5,
    });
    expect(CASCADE_CONFIGS.high).toMatchObject({
      count: 4,
      resolution: 2048,
      maxDistanceM: 250,
      filterSize: 5,
    });
    expect(CASCADE_CONFIGS.medium).toMatchObject({
      count: 3,
      resolution: 1536,
      maxDistanceM: 180,
      filterSize: 3,
    });
    expect(CASCADE_CONFIGS.low).toMatchObject({
      count: 2,
      resolution: 1024,
      maxDistanceM: 120,
      filterSize: 3,
    });
    expect(CASCADE_CONFIGS.mobile).toMatchObject({
      count: 2,
      resolution: 1024,
      maxDistanceM: 100,
      filterSize: 2,
    });
  });

  it('frissítés-ütemezés hossza a kaszkádszám, közeli minden képkockán', () => {
    for (const config of Object.values(CASCADE_CONFIGS)) {
      expect(config.updateEveryFrames).toHaveLength(config.count);
      expect(config.updateEveryFrames[0]).toBe(1);
      const far = config.updateEveryFrames[config.count - 1] ?? 0;
      expect(far).toBeGreaterThanOrEqual(2);
      expect(far).toBeLessThanOrEqual(4);
    }
  });

  it('érintkezési árnyék stratégia profilonként (W11 4.3)', () => {
    expect(CASCADE_CONFIGS.high.contactShadow).toBe('screen-space');
    expect(CASCADE_CONFIGS.ultra.contactShadow).toBe('screen-space');
    expect(CASCADE_CONFIGS.low.contactShadow).toBe('projected-blob');
    expect(CASCADE_CONFIGS.mobile.contactShadow).toBe('projected-blob');
  });

  it('költségkeretek a W11 4.8 táblából (keret, nem mért eredmény)', () => {
    expect(CASCADE_CONFIGS.high.shadowBudgetMs).toBe(2.5);
    expect(CASCADE_CONFIGS.mobile.shadowBudgetMs).toBe(4.0);
    expect(CASCADE_CONFIGS.high.contactBudgetMs).toBe(0.6);
    expect(CASCADE_CONFIGS.mobile.contactBudgetMs).toBe(0.1);
  });
});

describe('kaszkád-felosztás és texel-illesztés (W11 4.3, W11-G3 gépi része)', () => {
  it('határok: közeli síktól a maximális távolságig, szigorúan növő', () => {
    for (const config of Object.values(CASCADE_CONFIGS)) {
      const splits = cascadeSplitDistances(0.5, config);
      expect(splits).toHaveLength(config.count + 1);
      expect(splits[0]).toBe(0.5);
      expect(splits[splits.length - 1]).toBe(config.maxDistanceM);
      for (let i = 1; i < splits.length; i += 1) {
        expect(splits[i] ?? 0).toBeGreaterThan(splits[i - 1] ?? 0);
      }
    }
    expect(() => cascadeSplitDistances(0, CASCADE_CONFIGS.high)).toThrow();
    expect(() => cascadeSplitDistances(999, CASCADE_CONFIGS.high)).toThrow();
  });

  it('texelméret a kiterjedésből és felbontásból', () => {
    expect(cascadeTexelSizeM(25, 2048)).toBeCloseTo(50 / 2048, 9);
    expect(() => cascadeTexelSizeM(0, 2048)).toThrow();
  });

  it('snap: az eredmény a texelméret egész többszöröse és idempotens', () => {
    const texel = cascadeTexelSizeM(25, 2048);
    for (const value of [0, 0.001, 1.234, -7.89, 123.456]) {
      const snapped = snapToTexelGrid(value, texel);
      const multiple = snapped / texel;
      expect(Math.abs(multiple - Math.round(multiple))).toBeLessThan(1e-9);
      expect(snapToTexelGrid(snapped, texel)).toBeCloseTo(snapped, 12);
    }
  });

  it('snap-stabilitás: texelnél kisebb kameramozgás nem mozdítja a rácsot', () => {
    const texel = 0.05;
    const base = snapCascadeCenter([10, 3, -5], texel);
    expect(base).toEqual([10, 3, -5]);
    // Lassú svenk: lépésenként a texel tizede, határátlépés nélkül
    // (a fél-texel határ 0,025 m-nél van, a svenk 0,016 m-ig megy).
    for (let step = 1; step <= 4; step += 1) {
      const moved = snapCascadeCenter([10 + step * 0.004, 3, -5], texel);
      expect(moved).toEqual(base);
    }
    // Egy teljes texelnyi mozgás pontosan egy texellel mozdít.
    const shifted = snapCascadeCenter([10 + texel, 3, -5], texel);
    expect(shifted[0] - base[0]).toBeCloseTo(texel, 9);
    expect(() => snapToTexelGrid(Number.NaN, texel)).toThrow();
  });

  it('eltolás (bias) a texelméretből számolt, kaszkádonként skálázódik', () => {
    const near = shadowBiasForTexel(0.01);
    const far = shadowBiasForTexel(0.1);
    expect(far.normalBiasM).toBeCloseTo(near.normalBiasM * 10, 9);
    expect(near.depthBiasM).toBeGreaterThan(0);
    expect(() => shadowBiasForTexel(0)).toThrow();
  });

  it('deklarált ütemező: közeli minden kockán, távoli ritkábban, fázis-eltolással', () => {
    const config = CASCADE_CONFIGS.ultra;
    for (let frame = 0; frame < 8; frame += 1) {
      expect(cascadeDueOnFrame(config, 0, frame)).toBe(true);
    }
    const farDue = [0, 1, 2, 3, 4, 5, 6, 7].filter((f) => cascadeDueOnFrame(config, 3, f));
    expect(farDue).toHaveLength(2);
    expect(() => cascadeDueOnFrame(config, 9, 0)).toThrow();
  });

  it('érintkezési folt: talajon legerősebb, emelkedéssel halványul, nem tűnik el', () => {
    expect(contactBlobStrength(0)).toBeCloseTo(0.85, 6);
    expect(contactBlobStrength(0.3)).toBeLessThan(contactBlobStrength(0));
    expect(contactBlobStrength(5)).toBeGreaterThanOrEqual(0.15);
    expect(() => contactBlobStrength(Number.NaN)).toThrow();
  });
});
