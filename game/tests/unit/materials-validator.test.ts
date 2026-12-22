import { describe, expect, it } from 'vitest';
import { MASTER_MATERIALS, materialById } from '../../src/render/materials/master-materials';
import {
  MATERIAL_RULES,
  baseColorLuminance,
  validateMaterial,
  validateMaterials,
} from '../../src/render/materials/validator';
import type { MaterialParams } from '../../src/render/materials/types';

const EXPECTED_IDS = [
  'asphalt',
  'track-paint',
  'kerb',
  'concrete',
  'guardrail',
  'tire-wall',
  'grass',
  'gravel',
  'glass',
  'car-paint',
  'carbon',
  'tire',
  'brake-disc',
  'emissive-sign',
  'upholstery',
  'interior-plastic',
];

function ruleIds(m: MaterialParams): string[] {
  return validateMaterial(m).map((v) => v.ruleId);
}

describe('PBR mesteranyagok (W11 4.5)', () => {
  it('mind a 16 mesteranyag megvan', () => {
    expect(MASTER_MATERIALS.map((m) => m.id)).toEqual(EXPECTED_IDS);
  });

  it('W11-G4 gépi része: 0 sértés az összes anyagon', () => {
    expect(validateMaterials(MASTER_MATERIALS)).toEqual([]);
  });

  it('textúra őszintén jelölve: nincs licencelt készlet, nincs hamis azonosító', () => {
    for (const material of MASTER_MATERIALS) {
      expect(material.textureStatus).toBe('not-acquired');
      expect(material.textureSetId).toBeNull();
    }
  });

  it('aszfalt réteges paraméterekkel és nedvesség-bemenetekkel (W13 előkészítés)', () => {
    const asphalt = materialById('asphalt');
    expect(asphalt.metalness).toBe(0);
    expect(baseColorLuminance(asphalt)).toBeGreaterThanOrEqual(0.04);
    expect(baseColorLuminance(asphalt)).toBeLessThanOrEqual(0.12);
    expect(asphalt.asphaltLayers).toMatchObject({
      microTileM: 4,
      rubberLineMask: true,
      wetnessInputsPrepared: true,
    });
    expect(asphalt.asphaltLayers?.macroScaleM).toBeGreaterThanOrEqual(60);
    expect(asphalt.asphaltLayers?.macroScaleM).toBeLessThanOrEqual(120);
    // A festés érdessége eltér az aszfaltétól (felület-tengely elvárása).
    expect(materialById('track-paint').roughness).not.toBe(asphalt.roughness);
  });

  it('gumifal tartományai: luminancia 0,02–0,04, érdesség 0,85–0,95', () => {
    const wall = materialById('tire-wall');
    expect(baseColorLuminance(wall)).toBeGreaterThanOrEqual(0.02);
    expect(baseColorLuminance(wall)).toBeLessThanOrEqual(0.04);
    expect(wall.roughness).toBeGreaterThanOrEqual(0.85);
    expect(wall.roughness).toBeLessThanOrEqual(0.95);
  });
});

describe('paraméter-validátor szabályai sértő mintákkal (W11 4.5)', () => {
  it('nem fém anyag fémessége legfeljebb 0,05', () => {
    const concrete = materialById('concrete');
    expect(ruleIds({ ...concrete, metalness: 0.5 })).toContain('dielectric-metalness');
    expect(ruleIds({ ...concrete, metalness: 0.05 })).not.toContain('dielectric-metalness');
    // Valódi fémnél magas fémesség megengedett.
    expect(ruleIds(materialById('guardrail'))).toEqual([]);
  });

  it('fémes aszfalt tilos, aszfalt-luminancia és érdesség tartományban', () => {
    const asphalt = materialById('asphalt');
    expect(ruleIds({ ...asphalt, metalness: 0.02 })).toContain('asphalt-metalness-zero');
    expect(ruleIds({ ...asphalt, baseColorSrgb: [200, 200, 200] })).toContain('asphalt-luminance');
    expect(ruleIds({ ...asphalt, roughness: 0.3 })).toContain('asphalt-roughness-dry');
    const withoutLayers = Object.fromEntries(
      Object.entries(asphalt).filter(([key]) => key !== 'asphaltLayers'),
    ) as unknown as MaterialParams;
    expect(ruleIds(withoutLayers)).toContain('asphalt-layers');
  });

  it('érdesség alsó korlátja 0,05, tartományok ellenőrzése', () => {
    const glass = materialById('glass');
    expect(glass.roughness).toBe(0.05);
    expect(ruleIds({ ...glass, roughness: 0.01 })).toContain('roughness-floor');
    expect(ruleIds({ ...glass, roughness: 1.5 })).toContain('roughness-range');
    expect(ruleIds({ ...glass, metalness: 2 })).toContain('metalness-range');
    expect(ruleIds({ ...glass, roughness: Number.NaN })).toContain('finite-params');
  });

  it('alapszín fizikai tartománya sRGB 30–240, világító anyag kivétel', () => {
    const tire = materialById('tire');
    expect(ruleIds({ ...tire, baseColorSrgb: [10, 10, 10] })).toContain(
      'base-color-physical-range',
    );
    expect(ruleIds({ ...tire, baseColorSrgb: [250, 250, 250] })).toContain(
      'base-color-physical-range',
    );
    const sign = materialById('emissive-sign');
    expect(ruleIds({ ...sign, baseColorSrgb: [255, 255, 255] })).not.toContain(
      'base-color-physical-range',
    );
    const signWithoutIntensity = Object.fromEntries(
      Object.entries(sign).filter(([key]) => key !== 'emissiveIntensity'),
    ) as unknown as MaterialParams;
    expect(ruleIds(signWithoutIntensity)).toContain('emissive-params');
  });

  it('gumifal sértő mintái', () => {
    const wall = materialById('tire-wall');
    expect(ruleIds({ ...wall, baseColorSrgb: [120, 120, 120] })).toContain('tire-wall-params');
    expect(ruleIds({ ...wall, roughness: 0.5 })).toContain('tire-wall-params');
  });

  it('normáltérkép lineáris, ORM csatornakiosztás szabványos (textúrás anyagon)', () => {
    const textured: MaterialParams = {
      ...materialById('concrete'),
      textureSetId: 'concrete-set',
      textureStatus: 'licensed',
      normalMapColorSpace: 'linear',
      ormChannelOrder: 'occlusion-roughness-metalness',
    };
    expect(validateMaterial(textured)).toEqual([]);
    expect(ruleIds({ ...textured, normalMapColorSpace: 'srgb' })).toContain('normal-map-linear');
    expect(ruleIds({ ...textured, ormChannelOrder: 'metalness-roughness-occlusion' })).toContain(
      'orm-channel-order',
    );
    expect(ruleIds({ ...textured, textureSetId: null })).toContain('texture-license-state');
  });

  it('duplikált azonosító és féktárcsa-izzás tartomány', () => {
    const concrete = materialById('concrete');
    expect(validateMaterials([concrete, concrete]).map((v) => v.ruleId)).toContain('unique-id');
    const brake = materialById('brake-disc');
    expect(ruleIds({ ...brake, brakeGlowC: { start: 800, full: 400 } })).toContain(
      'brake-glow-range',
    );
    expect(MATERIAL_RULES.length).toBeGreaterThanOrEqual(15);
  });
});
