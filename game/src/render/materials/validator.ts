/**
 * Anyagparaméter-validátor (W11 4.5, T-W11-09, W11-G4 gépi része).
 *
 * Minden szabály külön, egységtesztelt `MaterialRule`: megfelelő és sértő
 * mintával. A validátor tiszta függvény, megjelenítő nélkül futtatható
 * (W11 6. pont). A `tools/materials/validate.mjs` ugyanezeket a szabályokat
 * alkalmazza a `data/graphics/materials.json` adatra; a két forrás
 * egyezését egységteszt őrzi.
 */
import { ORM_CHANNEL_ORDER } from './types';
import type { MaterialParams } from './types';

export interface MaterialRule {
  readonly id: string;
  /** `null` = megfelel; egyébként a sértés oka. */
  check(m: MaterialParams): string | null;
}

export interface MaterialViolation {
  readonly materialId: string;
  readonly ruleId: string;
  readonly reason: string;
}

/** sRGB csatorna (0–255) lineáris értéke. */
export function srgbChannelToLinear(channel255: number): number {
  const c = channel255 / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** Alapszín lineáris fénysűrűsége (Rec. 709 súlyokkal). */
export function baseColorLuminance(m: MaterialParams): number {
  const [r, g, b] = m.baseColorSrgb;
  return (
    0.2126 * srgbChannelToLinear(r) +
    0.7152 * srgbChannelToLinear(g) +
    0.0722 * srgbChannelToLinear(b)
  );
}

const inRange = (value: number, min: number, max: number): boolean =>
  Number.isFinite(value) && value >= min && value <= max;

export const MATERIAL_RULES: readonly MaterialRule[] = [
  {
    id: 'finite-params',
    check: (m) => {
      const values = [m.metalness, m.roughness, ...m.baseColorSrgb];
      if (m.emissiveIntensity !== undefined) values.push(m.emissiveIntensity);
      if (m.clearcoat !== undefined) values.push(m.clearcoat);
      if (m.transmission !== undefined) values.push(m.transmission);
      return values.every((v) => Number.isFinite(v)) ? null : 'nem véges paraméter';
    },
  },
  {
    // Nem fém anyag fémessége legfeljebb 0,05 (W11 4.5).
    id: 'dielectric-metalness',
    check: (m) =>
      m.category === 'metal' || m.metalness <= 0.05
        ? null
        : `nem fém anyag fémessége ${m.metalness} > 0,05`,
  },
  {
    id: 'metalness-range',
    check: (m) =>
      inRange(m.metalness, 0, 1) ? null : `fémesség a 0…1 tartományon kívül: ${m.metalness}`,
  },
  {
    // Érdesség legalább 0,05 (tökéletes tükör nincs a játékban).
    id: 'roughness-floor',
    check: (m) => (m.roughness >= 0.05 ? null : `érdesség ${m.roughness} < 0,05`),
  },
  {
    id: 'roughness-range',
    check: (m) =>
      inRange(m.roughness, 0, 1) ? null : `érdesség a 0…1 tartományon kívül: ${m.roughness}`,
  },
  {
    // Nem világító anyagnál az alapszín csatornánként sRGB 30–240
    // (fizikai tartomány: nincs koromfekete és nincs tiszta fehér diffúz).
    id: 'base-color-physical-range',
    check: (m) => {
      if (m.category === 'emissive') return null;
      const bad = m.baseColorSrgb.find((c) => !inRange(c, 30, 240));
      return bad === undefined ? null : `alapszín-csatorna sRGB ${bad} a 30–240 tartományon kívül`;
    },
  },
  {
    // Aszfalt: fémesség pontosan 0 (a legacy fémes aszfaltja tilos).
    id: 'asphalt-metalness-zero',
    check: (m) =>
      m.id !== 'asphalt' || m.metalness === 0 ? null : `aszfalt fémessége ${m.metalness} ≠ 0`,
  },
  {
    id: 'asphalt-luminance',
    check: (m) => {
      if (m.id !== 'asphalt') return null;
      const lum = baseColorLuminance(m);
      return inRange(lum, 0.04, 0.12)
        ? null
        : `aszfalt alapszín-luminancia ${lum.toFixed(4)} a 0,04–0,12 tartományon kívül`;
    },
  },
  {
    id: 'asphalt-roughness-dry',
    check: (m) =>
      m.id !== 'asphalt' || inRange(m.roughness, 0.6, 0.95)
        ? null
        : `aszfalt száraz érdessége ${m.roughness} a 0,6–0,95 tartományon kívül`,
  },
  {
    id: 'asphalt-layers',
    check: (m) => {
      if (m.id !== 'asphalt') return null;
      const layers = m.asphaltLayers;
      if (!layers) return 'aszfalt rétegparaméterek nélkül';
      if (layers.microTileM !== 4)
        return `aszfalt mikroszerkezet-csempe ${layers.microTileM} m ≠ 4 m`;
      if (!inRange(layers.macroScaleM, 60, 120)) {
        return `aszfalt makrolépték ${layers.macroScaleM} m a 60–120 m tartományon kívül`;
      }
      if (!layers.wetnessInputsPrepared)
        return 'aszfalt nedvesség-bemenetei nincsenek előkészítve (W13)';
      return null;
    },
  },
  {
    id: 'tire-wall-params',
    check: (m) => {
      if (m.id !== 'tire-wall') return null;
      const lum = baseColorLuminance(m);
      if (!inRange(lum, 0.02, 0.04)) {
        return `gumifal alapszín-luminancia ${lum.toFixed(4)} a 0,02–0,04 tartományon kívül`;
      }
      if (!inRange(m.roughness, 0.85, 0.95)) {
        return `gumifal érdessége ${m.roughness} a 0,85–0,95 tartományon kívül`;
      }
      return null;
    },
  },
  {
    // A normáltérkép lineáris színterű (W11 4.5).
    id: 'normal-map-linear',
    check: (m) => {
      if (m.textureSetId === null) return null;
      return m.normalMapColorSpace === 'linear'
        ? null
        : `normáltérkép színtere ${m.normalMapColorSpace ?? 'hiányzik'}, lineáris kell`;
    },
  },
  {
    // Az ORM csatornakiosztása helyes: R=takarás, G=érdesség, B=fémesség.
    id: 'orm-channel-order',
    check: (m) => {
      if (m.textureSetId === null) return null;
      return m.ormChannelOrder === ORM_CHANNEL_ORDER
        ? null
        : `ORM csatornakiosztás ${m.ormChannelOrder ?? 'hiányzik'}, szabványos kell`;
    },
  },
  {
    id: 'texture-license-state',
    check: (m) => {
      if (m.textureStatus === 'licensed' && m.textureSetId === null) {
        return 'licensed textúra-státusz készlet-azonosító nélkül';
      }
      if (m.textureStatus === 'not-acquired' && m.textureSetId !== null) {
        return 'not-acquired státusz mellett textúrakészlet-azonosító szerepel';
      }
      return null;
    },
  },
  {
    id: 'emissive-params',
    check: (m) => {
      if (m.category !== 'emissive') return null;
      return m.emissiveIntensity !== undefined && m.emissiveIntensity > 0
        ? null
        : 'világító anyag pozitív emissiveIntensity nélkül';
    },
  },
  {
    id: 'transmission-range',
    check: (m) =>
      m.transmission === undefined || inRange(m.transmission, 0, 1)
        ? null
        : `áteresztés a 0…1 tartományon kívül: ${m.transmission}`,
  },
  {
    id: 'brake-glow-range',
    check: (m) => {
      if (!m.brakeGlowC) return null;
      const { start, full } = m.brakeGlowC;
      return Number.isFinite(start) && Number.isFinite(full) && start > 0 && full > start
        ? null
        : `féktárcsa-izzás tartomány érvénytelen: ${start}–${full} °C`;
    },
  },
];

/** Egy anyag összes sértése; üres lista = megfelel. */
export function validateMaterial(m: MaterialParams): MaterialViolation[] {
  const violations: MaterialViolation[] = [];
  for (const rule of MATERIAL_RULES) {
    const reason = rule.check(m);
    if (reason !== null) violations.push({ materialId: m.id, ruleId: rule.id, reason });
  }
  return violations;
}

/** Anyagkészlet validálása, duplikált azonosító-ellenőrzéssel. */
export function validateMaterials(materials: readonly MaterialParams[]): MaterialViolation[] {
  const violations = materials.flatMap((m) => validateMaterial(m));
  const seen = new Set<string>();
  for (const m of materials) {
    if (seen.has(m.id)) {
      violations.push({
        materialId: m.id,
        ruleId: 'unique-id',
        reason: 'duplikált anyag-azonosító',
      });
    }
    seen.add(m.id);
  }
  return violations;
}
