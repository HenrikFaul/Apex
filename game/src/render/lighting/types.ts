/**
 * Világítás közös típusai (W11 4.1–4.4, 12.1).
 *
 * A világítási beállítások adatok (W11 6. pont): a preset, a kaszkád-tábla
 * és a pályafények sémával validált adatfájlokban is szerepelnek
 * (`data/graphics/`), a kódban nincs pálya-specifikus fényérték.
 * Ez a modul csak típusokat és a kalibrációs konvenció állandóit adja;
 * GPU-erőforrást nem hoz létre (a bekötés a rendereré, a W03 render-ADR
 * HOLD állapota mellett ideiglenes WebGL2 úton).
 */

/** Egységvektor vagy pozíció méterben, jobbkezes koordinátarendszerben. */
export type Vec3 = readonly [number, number, number];

export type LightingPresetId = 'day-clear' | 'overcast' | 'golden-hour' | 'dusk' | 'night-city';

/**
 * HDRI-állapot őszinte jelölése: valódi, licencelt HDRI nélkül nincs
 * képalapú megvilágítás (DEF-020), kódból generált környezettérkép tilos.
 * Amíg `not-acquired`, a preset csak adat — a render-oldali IBL-bekötés
 * a W04 csővezetéken át érkező assetre vár.
 */
export type HdriStatus = 'not-acquired' | 'licensed';

export interface LightingPreset {
  readonly id: LightingPresetId;
  /** W04 manifest-azonosító; `null`, amíg nincs licencelt HDRI. */
  readonly hdriAssetId: string | null;
  readonly hdriStatus: HdriStatus;
  /** A nap (éjszaka a hold) iránya: a jelenetből a fényforrás felé mutató egységvektor. */
  readonly sunDirection: Vec3;
  /** Kulcsfény erőssége a kalibrációs konvenció relatív egységében (lásd calibration.ts). */
  readonly sunIntensity: number;
  /** Környezeti (IBL) erősség ugyanabban a relatív egységben. */
  readonly envIntensity: number;
  /** Kulcsfény színhőmérséklete kelvinben. */
  readonly sunColorTempK: number;
  /** Kézi expozíció-alapérték fényértékben (EV), pálya/preset szinten felülírható. */
  readonly exposureEv: number;
  /** Automata korrekció tartománya ±EV-ben; 0 = kikapcsolva, legfeljebb 1 (W11 4.1). */
  readonly autoExposureRangeEv: number;
  /** Alkalmazkodási sebesség EV/s, amikor a kép világosodik (expozíció nő). */
  readonly autoBrightenEvPerSec: number;
  /** Alkalmazkodási sebesség EV/s, amikor a kép sötétedik (expozíció csökken). */
  readonly autoDarkenEvPerSec: number;
  /**
   * A kalibrációs jelenet 18%-os szürke gömbjének célértéke sRGB-ben
   * (W11-G2): nappal a 110–128 sáv, a többi preseten rögzített célérték.
   * GPU-mérés nélkül ezek előzetes célok, nem mért eredmények.
   */
  readonly greyTargetSrgb: number;
  readonly greyToleranceSrgb: number;
  /** Pályánkénti színkorrekciós LUT (W04 asset); `null` = semleges. */
  readonly gradeLutAssetId: string | null;
  /**
   * A LUT semlegestől mért színeltérésének felső korlátja (W11 4.1:
   * korlátozott erősség). Dimenzió nélküli, 0…1; a mérés GPU-oldali, HOLD.
   */
  readonly gradeMaxDeviation: number;
}

/** Grafikai profil a világítás szempontjából: a W03 profilok + mobil (M-REF). */
export type LightingProfileName = 'low' | 'medium' | 'high' | 'ultra' | 'mobile';

/** Pályafény adatmodellje (W11 4.4): hely, irány, kúpszög, színhőmérséklet, erősség. */
export interface TrackLight {
  readonly id: string;
  readonly position: Vec3;
  /** A fénykúp tengelyiránya, egységvektor. */
  readonly direction: Vec3;
  readonly coneDeg: number;
  readonly colorTempK: number;
  readonly intensity: number;
}
