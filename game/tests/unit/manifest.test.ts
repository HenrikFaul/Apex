import { describe, expect, it } from 'vitest';
import { validateManifest } from '../../src/assets/manifest.js';

const validAsset = {
  id: 'car-hero-01',
  path: 'cars/hero-01.glb',
  sha256: 'a'.repeat(64),
  bytes: 12345,
  licenseId: 'LIC-001',
};

describe('validateManifest v0', () => {
  it('ures manifest ervenyes', () => {
    expect(validateManifest({ schemaVersion: 1, assets: [] })).toEqual([]);
  });
  it('ervenyes bejegyzes atmeny', () => {
    expect(validateManifest({ schemaVersion: 1, assets: [validAsset] })).toEqual([]);
  });
  it('hibas sha256, duplikalt id, hianyzo licenc -> hiba', () => {
    const errors = validateManifest({
      schemaVersion: 1,
      assets: [
        { ...validAsset, sha256: 'xyz' },
        { ...validAsset, licenseId: '' },
      ],
    });
    expect(errors.length).toBeGreaterThanOrEqual(3);
  });
  it('abszolut / .. utvonal tiltott', () => {
    const errors = validateManifest({
      schemaVersion: 1,
      assets: [{ ...validAsset, path: '../secret.glb' }],
    });
    expect(errors.some((e) => e.includes('path'))).toBe(true);
  });
  it('rossz schemaVersion -> hiba', () => {
    expect(validateManifest({ schemaVersion: 2, assets: [] }).length).toBeGreaterThan(0);
    expect(validateManifest(null).length).toBeGreaterThan(0);
  });
});
