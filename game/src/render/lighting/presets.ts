/**
 * Napszak-presetek adatként (W11 4.2): tiszta nappal, borult, aranyóra,
 * alkony, éjszakai város.
 *
 * Őszinte korlát: licencelt HDRI még nincs (W04 beszerzés + licenc-
 * nyilvántartás hátravan), ezért minden preset `hdriStatus:
 * 'not-acquired'` és `hdriAssetId: null`. A napirány/intenzitás/
 * színhőmérséklet/expozíció értékek a kalibrációs konvenció szerinti
 * kiinduló adatok, amelyeket a HDRI metaadatával és D-REF/M-REF
 * arany-kép méréssel kell véglegesíteni (W11-G2: NOT RUN itt, GPU nélkül).
 * Kódból generált környezettérkép és vászon-textúra tilos (DEF-020/023).
 *
 * Ugyanez az adat `data/graphics/lighting-presets.json`-ban is szerepel;
 * az egyezést egységteszt ellenőrzi.
 */
import type { LightingPreset, LightingPresetId } from './types';

export const LIGHTING_PRESETS: readonly LightingPreset[] = [
  {
    id: 'day-clear',
    hdriAssetId: null,
    hdriStatus: 'not-acquired',
    // Azimut 35°, magasság 55°.
    sunDirection: [0.32899, 0.819152, 0.469846],
    sunIntensity: 3.0,
    envIntensity: 1.0,
    sunColorTempK: 5800,
    exposureEv: 0,
    autoExposureRangeEv: 1,
    autoBrightenEvPerSec: 0.6,
    autoDarkenEvPerSec: 1.2,
    // W11 4.1 kalibrációs konvenció: 110–128 sRGB, középpont 119.
    greyTargetSrgb: 119,
    greyToleranceSrgb: 9,
    gradeLutAssetId: null,
    gradeMaxDeviation: 0.15,
  },
  {
    id: 'overcast',
    hdriAssetId: null,
    hdriStatus: 'not-acquired',
    // Azimut 35°, magasság 60°; a kulcsfény gyenge, a környezet dominál.
    sunDirection: [0.286788, 0.866025, 0.409576],
    sunIntensity: 0.6,
    envIntensity: 1.1,
    sunColorTempK: 7000,
    exposureEv: 0.3,
    autoExposureRangeEv: 1,
    autoBrightenEvPerSec: 0.6,
    autoDarkenEvPerSec: 1.2,
    greyTargetSrgb: 119,
    greyToleranceSrgb: 8,
    gradeLutAssetId: null,
    gradeMaxDeviation: 0.15,
  },
  {
    id: 'golden-hour',
    hdriAssetId: null,
    hdriStatus: 'not-acquired',
    // Azimut -70°, magasság 12°: hosszú, lágy szélű árnyékok.
    sunDirection: [-0.919158, 0.207912, 0.334546],
    sunIntensity: 2.4,
    envIntensity: 0.55,
    sunColorTempK: 3500,
    exposureEv: 0.2,
    autoExposureRangeEv: 1,
    autoBrightenEvPerSec: 0.5,
    autoDarkenEvPerSec: 1.0,
    greyTargetSrgb: 112,
    greyToleranceSrgb: 8,
    gradeLutAssetId: null,
    gradeMaxDeviation: 0.15,
  },
  {
    id: 'dusk',
    hdriAssetId: null,
    hdriStatus: 'not-acquired',
    // Azimut -85°, magasság 4°: a nap a horizonton, a mesterséges fény erősödik.
    sunDirection: [-0.993768, 0.069756, 0.086943],
    sunIntensity: 0.5,
    envIntensity: 0.3,
    sunColorTempK: 3200,
    exposureEv: 0.6,
    autoExposureRangeEv: 1,
    autoBrightenEvPerSec: 0.5,
    autoDarkenEvPerSec: 1.0,
    greyTargetSrgb: 88,
    greyToleranceSrgb: 8,
    gradeLutAssetId: null,
    gradeMaxDeviation: 0.15,
  },
  {
    id: 'night-city',
    hdriAssetId: null,
    hdriStatus: 'not-acquired',
    // Holdirány: azimut 120°, magasság 35°; a kulcsfényt a helyi lámpák adják (ADR-006).
    sunDirection: [0.709406, 0.573576, -0.409576],
    sunIntensity: 0.15,
    envIntensity: 0.12,
    sunColorTempK: 4500,
    exposureEv: 1.0,
    autoExposureRangeEv: 1,
    autoBrightenEvPerSec: 0.4,
    autoDarkenEvPerSec: 0.8,
    greyTargetSrgb: 52,
    greyToleranceSrgb: 8,
    gradeLutAssetId: null,
    gradeMaxDeviation: 0.15,
  },
];

export function presetById(id: LightingPresetId): LightingPreset {
  const preset = LIGHTING_PRESETS.find((p) => p.id === id);
  if (!preset) throw new Error(`Ismeretlen világítási preset: ${id}`);
  return preset;
}

/**
 * Preset-adat validálása tiszta függvényként (megjelenítő nélkül tesztelhető).
 * Visszaadja a sértések listáját; üres lista = megfelel.
 */
export function validatePreset(preset: LightingPreset): string[] {
  const problems: string[] = [];
  const finite = (name: string, value: number): boolean => {
    if (!Number.isFinite(value)) {
      problems.push(`${preset.id}: ${name} nem véges (${value})`);
      return false;
    }
    return true;
  };
  const [x, y, z] = preset.sunDirection;
  if (finite('sunDirection.x', x) && finite('sunDirection.y', y) && finite('sunDirection.z', z)) {
    const length = Math.hypot(x, y, z);
    if (Math.abs(length - 1) > 1e-3) {
      problems.push(`${preset.id}: sunDirection nem egységvektor (|v|=${length})`);
    }
  }
  if (finite('sunIntensity', preset.sunIntensity) && preset.sunIntensity < 0) {
    problems.push(`${preset.id}: sunIntensity negatív`);
  }
  if (finite('envIntensity', preset.envIntensity) && preset.envIntensity < 0) {
    problems.push(`${preset.id}: envIntensity negatív`);
  }
  if (
    finite('sunColorTempK', preset.sunColorTempK) &&
    (preset.sunColorTempK < 1000 || preset.sunColorTempK > 12000)
  ) {
    problems.push(`${preset.id}: sunColorTempK a 1000–12000 K tartományon kívül`);
  }
  finite('exposureEv', preset.exposureEv);
  if (
    finite('autoExposureRangeEv', preset.autoExposureRangeEv) &&
    (preset.autoExposureRangeEv < 0 || preset.autoExposureRangeEv > 1)
  ) {
    problems.push(`${preset.id}: autoExposureRangeEv a 0…1 EV tartományon kívül (W11 4.1)`);
  }
  for (const [name, value] of [
    ['autoBrightenEvPerSec', preset.autoBrightenEvPerSec],
    ['autoDarkenEvPerSec', preset.autoDarkenEvPerSec],
  ] as const) {
    if (finite(name, value) && value <= 0) problems.push(`${preset.id}: ${name} nem pozitív`);
  }
  if (
    finite('greyTargetSrgb', preset.greyTargetSrgb) &&
    (preset.greyTargetSrgb < 0 || preset.greyTargetSrgb > 255)
  ) {
    problems.push(`${preset.id}: greyTargetSrgb a 0–255 tartományon kívül`);
  }
  if (preset.hdriStatus === 'licensed' && preset.hdriAssetId === null) {
    problems.push(`${preset.id}: licensed HDRI-státusz asset-azonosító nélkül`);
  }
  if (preset.hdriStatus === 'not-acquired' && preset.hdriAssetId !== null) {
    problems.push(`${preset.id}: not-acquired státusz mellett asset-azonosító szerepel`);
  }
  if (
    finite('gradeMaxDeviation', preset.gradeMaxDeviation) &&
    (preset.gradeMaxDeviation < 0 || preset.gradeMaxDeviation > 1)
  ) {
    problems.push(`${preset.id}: gradeMaxDeviation a 0…1 tartományon kívül`);
  }
  return problems;
}

/**
 * Színhőmérséklet (kelvin) közelítő lineáris RGB szorzója, a 6500 K
 * semleges ponthoz normalizálva. Ez adat-átalakítás (nem környezettérkép):
 * a kulcsfény színét adja a preset kelvin-értékéből. A közelítés a
 * Planck-görbe bevett polinomos illesztése; a végleges szín a HDRI
 * metaadatából és arany-kép mérésből rögzítendő (HOLD).
 */
export function colorTempToLinearRgb(kelvin: number): readonly [number, number, number] {
  if (!Number.isFinite(kelvin) || kelvin < 1000 || kelvin > 12000) {
    throw new Error(`Színhőmérséklet a támogatott tartományon kívül: ${kelvin} K`);
  }
  const t = kelvin / 100;
  const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
  const red = t <= 66 ? 255 : clamp01((329.698727446 * (t - 60) ** -0.1332047592) / 255) * 255;
  const green =
    t <= 66
      ? clamp01((99.4708025861 * Math.log(t) - 161.1195681661) / 255) * 255
      : clamp01((288.1221695283 * (t - 60) ** -0.0755148492) / 255) * 255;
  const blue =
    t >= 66
      ? 255
      : t <= 19
        ? 0
        : clamp01((138.5177312231 * Math.log(t - 10) - 305.0447927307) / 255) * 255;
  const toLinear = (srgb255: number): number => {
    const c = srgb255 / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const [r, g, b] = [toLinear(red), toLinear(green), toLinear(blue)];
  const max = Math.max(r, g, b);
  return [r / max, g / max, b / max];
}
