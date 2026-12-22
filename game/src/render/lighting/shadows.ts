/**
 * Kaszkádolt árnyék konfiguráció és stabilitás-matematika (W11 4.3, T-W11-03/04
 * gépi része).
 *
 * A profil-tábla a W11 4.3 specifikációja. A texel-rács illesztés (snap)
 * tiszta függvény: a kaszkád középpontja a fénytérben a texelméret egész
 * többszörösére illeszkedik, így lassú kameramozgásnál az árnyék nem
 * „úszik" (DEF-021). A tényleges árnyék-pass, a villódzás-mérőszám és a
 * költségvetés (W11 4.8) GPU-mérést igényel: W11-G3 itt NOT RUN.
 *
 * Ugyanez az adat `data/graphics/cascade-profiles.json`-ban is szerepel;
 * az egyezést egységteszt ellenőrzi.
 */
import type { LightingProfileName, Vec3 } from './types';

export type ContactShadowStrategy = 'screen-space' | 'projected-blob';

export interface CascadeConfig {
  readonly profile: LightingProfileName;
  readonly count: 2 | 3 | 4;
  readonly resolution: 1024 | 1536 | 2048;
  readonly maxDistanceM: number;
  /** Szűrőmag mérete (5 = 5×5 lágy, 3 = 3×3, 2 = 2×2). */
  readonly filterSize: 2 | 3 | 5;
  /** Gyakorlati felosztás keverési tényezője: 0 = egyenletes, 1 = logaritmikus. */
  readonly splitLambda: number;
  /** Kaszkádonkénti frissítési ütem képkockában (közeli minden kockán, távoli ritkábban). */
  readonly updateEveryFrames: readonly number[];
  /** Kaszkádhatár átmeneti sávja a kaszkád méretének arányában, 0…1. */
  readonly transitionBandRatio: number;
  readonly contactShadow: ContactShadowStrategy;
  /** Árnyék-pass költségkerete ms-ban (W11 4.8); mérés nélkül csak keret, nem eredmény. */
  readonly shadowBudgetMs: number;
  /** Érintkezési árnyék költségkerete ms-ban (W11 4.8). */
  readonly contactBudgetMs: number;
}

/** W11 4.3 tábla: Ultra/magas (D-REF), Közepes, Alacsony (D-MIN), Mobil (M-REF). */
export const CASCADE_CONFIGS: Readonly<Record<LightingProfileName, CascadeConfig>> = {
  ultra: {
    profile: 'ultra',
    count: 4,
    resolution: 2048,
    maxDistanceM: 250,
    filterSize: 5,
    splitLambda: 0.75,
    updateEveryFrames: [1, 1, 2, 4],
    transitionBandRatio: 0.1,
    contactShadow: 'screen-space',
    shadowBudgetMs: 2.5,
    contactBudgetMs: 0.6,
  },
  high: {
    profile: 'high',
    count: 4,
    resolution: 2048,
    maxDistanceM: 250,
    filterSize: 5,
    splitLambda: 0.75,
    updateEveryFrames: [1, 1, 2, 4],
    transitionBandRatio: 0.1,
    contactShadow: 'screen-space',
    shadowBudgetMs: 2.5,
    contactBudgetMs: 0.6,
  },
  medium: {
    profile: 'medium',
    count: 3,
    resolution: 1536,
    maxDistanceM: 180,
    filterSize: 3,
    splitLambda: 0.75,
    updateEveryFrames: [1, 2, 4],
    transitionBandRatio: 0.1,
    // A specifikáció képernyőtéri megoldást magas profilra ír elő;
    // közepesen a vetített folt a költségkereten belüli választás.
    contactShadow: 'projected-blob',
    shadowBudgetMs: 2.5,
    contactBudgetMs: 0.1,
  },
  low: {
    profile: 'low',
    count: 2,
    resolution: 1024,
    maxDistanceM: 120,
    filterSize: 3,
    splitLambda: 0.75,
    updateEveryFrames: [1, 2],
    transitionBandRatio: 0.1,
    contactShadow: 'projected-blob',
    shadowBudgetMs: 2.5,
    contactBudgetMs: 0.1,
  },
  mobile: {
    profile: 'mobile',
    count: 2,
    resolution: 1024,
    maxDistanceM: 100,
    filterSize: 2,
    splitLambda: 0.75,
    updateEveryFrames: [1, 4],
    transitionBandRatio: 0.1,
    contactShadow: 'projected-blob',
    shadowBudgetMs: 4.0,
    contactBudgetMs: 0.1,
  },
};

/**
 * Kaszkád-határtávolságok a gyakorlati felosztási sémával (logaritmikus és
 * egyenletes felosztás lambda-keveréke). Az eredmény `count + 1` elem:
 * az első a közeli sík, az utolsó a maximális árnyéktávolság, szigorúan növő.
 */
export function cascadeSplitDistances(nearM: number, config: CascadeConfig): readonly number[] {
  if (!Number.isFinite(nearM) || nearM <= 0 || nearM >= config.maxDistanceM) {
    throw new Error(`Érvénytelen közeli sík árnyék-felosztáshoz: ${nearM} m`);
  }
  const splits: number[] = [nearM];
  for (let i = 1; i < config.count; i += 1) {
    const ratio = i / config.count;
    const logSplit = nearM * (config.maxDistanceM / nearM) ** ratio;
    const uniformSplit = nearM + (config.maxDistanceM - nearM) * ratio;
    splits.push(config.splitLambda * logSplit + (1 - config.splitLambda) * uniformSplit);
  }
  splits.push(config.maxDistanceM);
  return splits;
}

/**
 * Egy kaszkád ortografikus fél-kiterjedése közelítésként a határtávolság
 * alapján (a kamera-frustum illesztése render-oldali). A texelméret ebből
 * és a felbontásból számolódik.
 */
export function cascadeTexelSizeM(halfExtentM: number, resolution: number): number {
  if (!Number.isFinite(halfExtentM) || halfExtentM <= 0) {
    throw new Error(`Érvénytelen kaszkád-kiterjedés: ${halfExtentM} m`);
  }
  if (!Number.isInteger(resolution) || resolution <= 0) {
    throw new Error(`Érvénytelen árnyék-felbontás: ${resolution}`);
  }
  return (2 * halfExtentM) / resolution;
}

/**
 * Texel-rács illesztés egy tengelyen: az érték a texelméret egész
 * többszörösére kerekítve. Idempotens; texelnél kisebb elmozdulás nem
 * mozdítja a rácsot, amíg határt nem lép át — ez adja a stabilitást.
 */
export function snapToTexelGrid(value: number, texelSizeM: number): number {
  if (!Number.isFinite(value)) throw new Error(`Nem véges snap-bemenet: ${value}`);
  if (!Number.isFinite(texelSizeM) || texelSizeM <= 0) {
    throw new Error(`Érvénytelen texelméret snaphez: ${texelSizeM}`);
  }
  return Math.round(value / texelSizeM) * texelSizeM;
}

/** Kaszkád-középpont illesztése a fénytér texel-rácsára, tengelyenként. */
export function snapCascadeCenter(centerLightSpace: Vec3, texelSizeM: number): Vec3 {
  return [
    snapToTexelGrid(centerLightSpace[0], texelSizeM),
    snapToTexelGrid(centerLightSpace[1], texelSizeM),
    snapToTexelGrid(centerLightSpace[2], texelSizeM),
  ];
}

export interface ShadowBias {
  /** Mélység-eltolás méterben, a texelméretből számolva. */
  readonly depthBiasM: number;
  /** Normálirányú eltolás méterben, a texelméretből számolva. */
  readonly normalBiasM: number;
}

/**
 * Eltolás (bias) a kaszkád texelméretéből (W11 4.3). A szorzók kiinduló
 * értékek; véglegesítésük arany-kép méréssel történik (HOLD, GPU kell).
 */
export function shadowBiasForTexel(texelSizeM: number): ShadowBias {
  if (!Number.isFinite(texelSizeM) || texelSizeM <= 0) {
    throw new Error(`Érvénytelen texelméret bias-számításhoz: ${texelSizeM}`);
  }
  return { depthBiasM: texelSizeM * 0.5, normalBiasM: texelSizeM * 1.0 };
}

/**
 * Deklarált frissítés-ütemező (W11 4.3): a képkocka-gráf ebből kérdezi,
 * melyik kaszkád frissül az adott képkockán — nem szétszórt jelzőkkel.
 * A kaszkádok fázisa eltolva, hogy a távoli frissítések ne egy kockára essenek.
 */
export function cascadeDueOnFrame(
  config: CascadeConfig,
  cascadeIndex: number,
  frameIndex: number,
): boolean {
  const every = config.updateEveryFrames[cascadeIndex];
  if (every === undefined)
    throw new Error(`Nincs ${cascadeIndex}. kaszkád a(z) ${config.profile} profilon`);
  if (!Number.isInteger(frameIndex) || frameIndex < 0) {
    throw new Error(`Érvénytelen képkocka-index: ${frameIndex}`);
  }
  return (frameIndex + cascadeIndex) % every === 0;
}

/**
 * Vetített érintkezési folt erőssége a kocsi talaj feletti magasságából
 * (T-W11-04): talajon a legerősebb, emelkedéssel halványul, de sosem
 * tűnik el teljesen a vizsgált tartományban — a kocsi nem „lebeghet".
 */
export function contactBlobStrength(heightAboveGroundM: number): number {
  if (!Number.isFinite(heightAboveGroundM)) {
    throw new Error(`Nem véges magasság érintkezési árnyékhoz: ${heightAboveGroundM}`);
  }
  const h = Math.max(0, heightAboveGroundM);
  return Math.max(0.15, 0.85 * Math.exp(-h / 0.6));
}
