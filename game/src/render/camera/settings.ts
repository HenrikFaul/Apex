/**
 * Kamera-beállítások adatként (W08 4.2, 4.9 és 6. pont): minden
 * távolság, időállandó és szög névvel és mértékegységgel szerepel, a
 * `data/cameras/default.json` tükrözi ezeket az alapértékeket (teszt
 * rögzíti az egyezést). A beállítások mentése a W20 feladata; itt a
 * típus, az alapérték és a validátor készül.
 */

import type { CarAnchors, Vec3 } from './types';

export interface ChaseDistancePreset {
  /** Kar hossza álló helyzetben [m]. */
  readonly distanceAtRestM: number;
  /** Kar hossza a referencia-sebességnél [m]. */
  readonly distanceAtSpeedM: number;
  /** Kameramagasság a tömegközéppont fölött álló helyzetben [m]. */
  readonly heightAtRestM: number;
  /** Kameramagasság a referencia-sebességnél [m]. */
  readonly heightAtSpeedM: number;
}

export interface CameraSettings {
  readonly chasePresets: Readonly<Record<'near' | 'far', ChaseDistancePreset>>;
  readonly chasePreset: 'near' | 'far';
  /** Sebesség, amelynél a sebességfüggő értékek elérik a maximumot [m/s]. */
  readonly speedReferenceMps: number;
  /** Kritikusan csillapított rugó sajátfrekvenciája [rad/s]. */
  readonly springOmegaRadPs: number;
  /** Iránykövetés időállandója [s]: a terv szerint 80–120 ms (DEF-012). */
  readonly headingTauSec: number;
  /** Nézési pont távolsága az autó előtt álló helyzetben / sebességnél [m]. */
  readonly lookAheadAtRestM: number;
  readonly lookAheadAtSpeedM: number;
  /** Oldaleltolás a kanyar külső íve felé: méter oldalgyorsulás-egységenként. */
  readonly lateralOffsetGainMPerMps2: number;
  readonly lateralOffsetMaxM: number;
  /** Nézési pont eltolása a kanyar belseje felé [m/(m/s²)], korláttal. */
  readonly lookInsideGainMPerMps2: number;
  readonly lookInsideMaxM: number;
  readonly fovBaseDeg: number;
  readonly fovMaxDeg: number;
  readonly fovTauSec: number;
  /** Játékos által eltolható látószög-korrekció [fok]. */
  readonly fovOffsetDeg: number;
  /** Forgáspont magassága a tömegközéppont fölött [m] (W08 4.3). */
  readonly pivotHeightM: number;
  /** Gömb-söprés sugara [m] (W08 4.3). */
  readonly sweepRadiusM: number;
  /** Invariáns: legkisebb távolság bármely opak ütközőtől [m] (QG-STAB-03). */
  readonly clearanceM: number;
  /** Rövidített kar ráhagyása az akadály előtt [m] (W08 4.3). */
  readonly shortenedMarginM: number;
  /** Emelési lépcső legnagyobb emelése és lépésköze [m] (W08 4.3). */
  readonly raiseMaxM: number;
  readonly raiseStepM: number;
  /** Tartalék-visszaváltás hiszterézise [s] (W08 4.3). */
  readonly fallbackHysteresisSec: number;
  /** Kar hosszabbodásának / rövidülésének időállandója [s] (W08 4.3). */
  readonly armLengthenTauSec: number;
  readonly armShortenTauSec: number;
  readonly shakeEnabled: boolean;
  readonly shakeMaxM: number;
  readonly shakeMaxDeg: number;
  readonly cockpitFovDeg: number;
  readonly hoodFovDeg: number;
  readonly tcamFovDeg: number;
  readonly freeFovDeg: number;
  /** Közelsík külső állványnál / belső állványnál [m] (W08 4.5, 4.7). */
  readonly nearExternalM: number;
  readonly nearCockpitM: number;
  readonly farM: number;
  /** Fejmozgás korlátja belső nézetben [m] (W08 4.5). */
  readonly headMoveMaxM: number;
  readonly lookIntoCornerEnabled: boolean;
  readonly lookIntoCornerMaxDeg: number;
  readonly horizonLockEnabled: boolean;
  /** Állványváltás elhalványításának hossza [s] (W08 4.7). */
  readonly switchFadeSec: number;
  /** Szabad kamera mozgási sebessége [m/s] és ütközési sugara [m] (W08 4.8). */
  readonly freeSpeedMps: number;
  readonly freeRadiusM: number;
}

export const DEFAULT_CAMERA_SETTINGS: CameraSettings = {
  chasePresets: {
    near: {
      distanceAtRestM: 4.8,
      distanceAtSpeedM: 6.2,
      heightAtRestM: 1.65,
      heightAtSpeedM: 1.4,
    },
    far: {
      distanceAtRestM: 5.6,
      distanceAtSpeedM: 7.2,
      heightAtRestM: 1.85,
      heightAtSpeedM: 1.55,
    },
  },
  chasePreset: 'far',
  speedReferenceMps: 70,
  springOmegaRadPs: 10,
  headingTauSec: 0.1,
  lookAheadAtRestM: 8,
  lookAheadAtSpeedM: 15,
  lateralOffsetGainMPerMps2: 0.04,
  lateralOffsetMaxM: 0.8,
  lookInsideGainMPerMps2: 0.05,
  lookInsideMaxM: 1.5,
  fovBaseDeg: 60,
  fovMaxDeg: 72,
  fovTauSec: 0.4,
  fovOffsetDeg: 0,
  pivotHeightM: 1.1,
  sweepRadiusM: 0.25,
  clearanceM: 0.3,
  shortenedMarginM: 0.3,
  raiseMaxM: 1.5,
  raiseStepM: 0.25,
  fallbackHysteresisSec: 0.5,
  armLengthenTauSec: 0.25,
  armShortenTauSec: 0.05,
  shakeEnabled: true,
  shakeMaxM: 0.02,
  shakeMaxDeg: 0.3,
  cockpitFovDeg: 68,
  hoodFovDeg: 62,
  tcamFovDeg: 62,
  freeFovDeg: 55,
  nearExternalM: 0.2,
  nearCockpitM: 0.05,
  farM: 5000,
  headMoveMaxM: 0.03,
  lookIntoCornerEnabled: true,
  lookIntoCornerMaxDeg: 8,
  horizonLockEnabled: false,
  switchFadeSec: 0.12,
  freeSpeedMps: 12,
  freeRadiusM: 0.3,
};

/**
 * Két előre hangolt érzet-profil (W08 10. pont kockázata: a gyorsabb
 * iránykövetés „merevnek" hathat). Mindkettő a 80–120 ms sávban marad.
 */
export const CAMERA_FEEL_PROFILES: Readonly<
  Record<'tight' | 'loose', Pick<CameraSettings, 'headingTauSec' | 'springOmegaRadPs'>>
> = {
  tight: { headingTauSec: 0.085, springOmegaRadPs: 12 },
  loose: { headingTauSec: 0.115, springOmegaRadPs: 8 },
};

const NUMERIC_RANGES: Readonly<Record<string, readonly [number, number]>> = {
  speedReferenceMps: [10, 120],
  springOmegaRadPs: [2, 30],
  headingTauSec: [0.08, 0.12],
  lookAheadAtRestM: [2, 30],
  lookAheadAtSpeedM: [2, 40],
  lateralOffsetMaxM: [0, 0.8],
  fovBaseDeg: [30, 90],
  fovMaxDeg: [30, 100],
  fovOffsetDeg: [-15, 15],
  pivotHeightM: [0.5, 2],
  sweepRadiusM: [0.05, 0.5],
  clearanceM: [0.3, 1],
  shortenedMarginM: [0, 1],
  raiseMaxM: [0, 1.5],
  fallbackHysteresisSec: [0, 2],
  shakeMaxM: [0, 0.02],
  shakeMaxDeg: [0, 0.3],
  nearExternalM: [0.05, 1],
  nearCockpitM: [0.01, 0.5],
  farM: [500, 20000],
  headMoveMaxM: [0, 0.03],
  lookIntoCornerMaxDeg: [0, 8],
  switchFadeSec: [0, 0.5],
  freeRadiusM: [0.3, 1],
};

/** Beállítás-validátor: üres lista = érvényes. A sávok a W08 tervből jönnek. */
export function validateCameraSettings(settings: CameraSettings): string[] {
  const issues: string[] = [];
  const record = settings as unknown as Record<string, unknown>;
  for (const [key, [min, max]] of Object.entries(NUMERIC_RANGES)) {
    const value = record[key];
    if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
      issues.push(`${key}: ${String(value)} kívül esik a [${min}, ${max}] sávon`);
    }
  }
  if (settings.fovMaxDeg < settings.fovBaseDeg) {
    issues.push('fovMaxDeg kisebb, mint fovBaseDeg');
  }
  for (const [name, preset] of Object.entries(settings.chasePresets)) {
    if (!(preset.distanceAtRestM > 0) || !(preset.distanceAtSpeedM >= preset.distanceAtRestM)) {
      issues.push(`chasePresets.${name}: érvénytelen távolság-pár`);
    }
    if (!(preset.heightAtRestM > 0) || !(preset.heightAtSpeedM > 0)) {
      issues.push(`chasePresets.${name}: érvénytelen magasság`);
    }
  }
  return issues;
}

/**
 * Mintaautó horgonyai (GT3-méretű, W08 4.5: ebben a sprintben a
 * mintaautó egyszerű belseje; a hős-autók horgonyai a W14 járműadata).
 * A `data/cameras/sample-car-anchors.json` tükrözi; teszt rögzíti.
 * Helyi keret: előre -Z, jobb +X, fel +Y, origó a tömegközéppont.
 */
export const SAMPLE_CAR_ANCHORS: CarAnchors = {
  cockpit: { x: -0.35, y: 0.85, z: 0.15 },
  hood: { x: 0, y: 0.55, z: -1.9 },
  tcam: { x: 0, y: 1.15, z: 0.55 },
  nearChase: { x: 0, y: 1.9, z: 2.6 },
  // Félhossz 2,35 m (data/cars/gt3.json) + 0,6 m a lökhárító mögött.
  minArmM: 2.95,
};

/** Mintaautó félméretei [m]: hossz / szélesség / magasság fele. */
export const SAMPLE_CAR_HALF_EXTENTS: Vec3 = { x: 1.0, y: 0.65, z: 2.35 };
