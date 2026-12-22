import { describe, expect, it } from 'vitest';
import { bundleBytes, validateManifest } from '../../src/assets/manifest.js';
import type { AssetManifest } from '../../src/assets/manifest.js';

const sha = 'a'.repeat(64);
const validAsset = {
  id: 'car-sample-grey',
  kind: 'car',
  licenseId: 'own-cc0-2026',
  devOnly: false,
  pipelineVersion: 'w04-1',
  sourceRef: 'assets-src/car/car-sample-grey/asset.json',
  files: [
    {
      path: `assets/car/car-sample-grey.${sha.slice(0, 8)}.glb`,
      sha256: sha,
      bytes: 12345,
      role: 'lod0',
    },
  ],
  gpuBytesEstimate: 4096,
  trisPerLod: [12],
  materialSlots: 1,
  anchors: ['Body', 'Wheel_FL', 'Wheel_FR', 'Wheel_RL', 'Wheel_RR', 'SteeringWheel', 'Cam_Cockpit'],
  bundles: ['start:sample'],
};
const validBundle = {
  id: 'start:sample',
  assetIds: ['car-sample-grey'],
  byteLimitDesktop: 20_000_000,
  byteLimitMobile: 8_000_000,
};
const valid = {
  schemaVersion: 2,
  pipelineVersion: 'w04-1',
  assets: [validAsset],
  bundles: [validBundle],
};

describe('validateManifest v1 (schemaVersion=2, W04 4.7)', () => {
  it('ures manifest ervenyes', () => {
    expect(
      validateManifest({ schemaVersion: 2, pipelineVersion: 'w04-1', assets: [], bundles: [] }),
    ).toEqual([]);
  });
  it('ervenyes bejegyzes koteggel atmeny, bundleBytes osszegez', () => {
    expect(validateManifest(valid)).toEqual([]);
    const m = valid as unknown as AssetManifest;
    const bundle = m.bundles[0];
    expect(bundle && bundleBytes(m, bundle)).toBe(12345);
  });
  it('v0 manifest (schemaVersion=1) ertheto migracios hibat ad', () => {
    const errors = validateManifest({ schemaVersion: 1, assets: [] });
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('assets:build');
  });
  it('hibas sha256, duplikalt id, hianyzo licenc, hash8 nelkuli fajlnev -> hiba', () => {
    const errors = validateManifest({
      ...valid,
      assets: [
        {
          ...validAsset,
          files: [{ path: 'assets/car/x.glb', sha256: 'xyz', bytes: 1, role: 'lod0' }],
        },
        { ...validAsset, licenseId: '' },
      ],
    });
    expect(errors.length).toBeGreaterThanOrEqual(3);
  });
  it('abszolut / .. utvonal es ismeretlen kind tiltott', () => {
    const errors = validateManifest({
      ...valid,
      assets: [
        {
          ...validAsset,
          kind: 'spaceship',
          files: [{ path: '../secret.aaaaaaaa.glb', sha256: sha, bytes: 1, role: 'lod0' }],
        },
      ],
    });
    expect(errors.some((e) => e.includes('path'))).toBe(true);
    expect(errors.some((e) => e.includes('kind'))).toBe(true);
  });
  it('koltsegvetest serto koteg bukik (W04-G2): desktop, mobil es GPU korlat', () => {
    const desktop = validateManifest({
      ...valid,
      bundles: [{ ...validBundle, byteLimitDesktop: 100 }],
    });
    expect(desktop.some((e) => e.includes('desktop korlat'))).toBe(true);
    const mobile = validateManifest({
      ...valid,
      bundles: [{ ...validBundle, byteLimitMobile: 100 }],
    });
    expect(mobile.some((e) => e.includes('mobil korlat'))).toBe(true);
    const gpu = validateManifest({ ...valid, bundles: [{ ...validBundle, gpuByteLimit: 100 }] });
    expect(gpu.some((e) => e.includes('GPU'))).toBe(true);
    const exact = validateManifest({
      ...valid,
      bundles: [
        { ...validBundle, byteLimitDesktop: 12345, byteLimitMobile: 12345, gpuByteLimit: 4096 },
      ],
    });
    expect(exact).toEqual([]);
  });
  it('ismeretlen asset a kotegben es duplikalt szerep hiba', () => {
    const errors = validateManifest({
      ...valid,
      assets: [{ ...validAsset, files: [...validAsset.files, ...validAsset.files] }],
      bundles: [{ ...validBundle, assetIds: ['car-sample-grey', 'ghost'] }],
    });
    expect(errors.some((e) => e.includes('ghost'))).toBe(true);
    expect(errors.some((e) => e.includes('duplikalt szerep'))).toBe(true);
  });
});
