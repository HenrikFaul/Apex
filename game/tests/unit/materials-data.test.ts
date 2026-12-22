import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LIGHTING_PRESETS, validatePreset } from '../../src/render/lighting/presets';
import { CASCADE_CONFIGS } from '../../src/render/lighting/shadows';
import { MASTER_MATERIALS } from '../../src/render/materials/master-materials';
import { validateMaterials } from '../../src/render/materials/validator';
import type { LightingPreset } from '../../src/render/lighting/types';
import type { CascadeConfig } from '../../src/render/lighting/shadows';
import type { MaterialParams } from '../../src/render/materials/types';

/**
 * Adatfájl–kód egyezés (W11 6. pont: a világítási beállítások adatok,
 * sémával validálva). A JSON a `data/graphics/` alatt, a séma a
 * `schemas/` alatt; a TS-adat és a JSON nem csúszhat szét.
 */
function readJson<T>(relPath: string): T {
  return JSON.parse(readFileSync(new URL(relPath, import.meta.url), 'utf8')) as T;
}

interface SchemaShape {
  properties: Record<string, { items?: { required?: string[] } }>;
}

function expectRequiredFields(
  schemaRelPath: string,
  collectionKey: string,
  rows: readonly Record<string, unknown>[],
): void {
  const schema = readJson<SchemaShape>(schemaRelPath);
  const required = schema.properties[collectionKey]?.items?.required ?? [];
  expect(required.length).toBeGreaterThan(0);
  for (const row of rows) {
    for (const field of required) {
      expect(row, `${String(row.id ?? row.profile)}: hiányzó mező ${field}`).toHaveProperty(field);
    }
  }
}

describe('data/graphics adatfájlok és sémák (W11)', () => {
  it('lighting-presets.json egyezik a TS-presetekkel és valid', () => {
    const data = readJson<{ presets: LightingPreset[] }>(
      '../../data/graphics/lighting-presets.json',
    );
    expect(data.presets).toEqual(JSON.parse(JSON.stringify(LIGHTING_PRESETS)) as unknown);
    for (const preset of data.presets) expect(validatePreset(preset)).toEqual([]);
    expectRequiredFields(
      '../../schemas/lighting-presets.schema.json',
      'presets',
      data.presets as unknown as Record<string, unknown>[],
    );
  });

  it('materials.json egyezik a mesteranyagokkal, 0 validátor-sértés', () => {
    const data = readJson<{ materials: MaterialParams[] }>('../../data/graphics/materials.json');
    expect(data.materials).toEqual(JSON.parse(JSON.stringify(MASTER_MATERIALS)) as unknown);
    expect(validateMaterials(data.materials)).toEqual([]);
    expectRequiredFields(
      '../../schemas/materials.schema.json',
      'materials',
      data.materials as unknown as Record<string, unknown>[],
    );
  });

  it('cascade-profiles.json egyezik a profil-táblával', () => {
    const data = readJson<{ profiles: CascadeConfig[] }>(
      '../../data/graphics/cascade-profiles.json',
    );
    const expected = Object.values(CASCADE_CONFIGS).sort((a, b) =>
      a.profile.localeCompare(b.profile),
    );
    const actual = [...data.profiles].sort((a, b) => a.profile.localeCompare(b.profile));
    expect(actual).toEqual(JSON.parse(JSON.stringify(expected)) as unknown);
    for (const profile of data.profiles) {
      expect(profile.updateEveryFrames).toHaveLength(profile.count);
    }
    expectRequiredFields(
      '../../schemas/cascade-profiles.schema.json',
      'profiles',
      data.profiles as unknown as Record<string, unknown>[],
    );
  });
});
