/**
 * Kalibrációs konvenció számai (W11 4.1, W11-G2 gépi része).
 *
 * Konvenció: a nappali preset 1,0 expozícióján a kalibrációs jelenet
 * 18%-os szürke gömbjének megvilágított oldala a megjelenített képen
 * 110–128 közötti sRGB-értéket ad; a többi preseten a rögzített
 * célérték ±8 (lásd presets.ts `greyTargetSrgb`).
 *
 * Itt csak a CPU-n számolható modell van: lineáris fénysűrűség →
 * expozíció-szorzó → sRGB kódolás. Ez a konvenció belső konzisztenciáját
 * bizonyítja (egységnyi megvilágítás + 18% szürke ≈ középszürke), de
 * NEM helyettesíti az arany-kép mérést: a valódi gömb megjelenített
 * értéke a HDRI-től, a tónusleképezéstől (ADR-005, HOLD) és a GPU-tól
 * függ — W11-G2 ezért itt NOT RUN, a tulaj D-REF mérésére vár.
 */

/** A kalibrációs szürke albedója (18%-os szürke). */
export const GREY_ALBEDO = 0.18;

/** Nappali cél-sáv sRGB-ben (W11 4.1). */
export const GREY_DAY_TARGET_MIN_SRGB = 110;
export const GREY_DAY_TARGET_MAX_SRGB = 128;

/** Lineáris érték sRGB-kódolása 0–255 skálán (IEC 61966-2-1). */
export function linearToSrgb255(linear: number): number {
  if (!Number.isFinite(linear)) throw new Error(`Nem véges lineáris érték: ${linear}`);
  const clamped = Math.max(0, linear);
  const encoded = clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * clamped ** (1 / 2.4) - 0.055;
  return Math.min(255, encoded * 255);
}

/** sRGB 0–255 érték lineárisra dekódolása. */
export function srgb255ToLinear(srgb255: number): number {
  if (!Number.isFinite(srgb255)) throw new Error(`Nem véges sRGB érték: ${srgb255}`);
  const c = Math.min(255, Math.max(0, srgb255)) / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/**
 * A 18%-os szürke felület megjelenített sRGB-értéke adott relatív
 * megvilágítás és expozíció mellett, tónusleképezés nélküli modellben:
 * `sRGB(albedó × megvilágítás × 2^EV)`.
 */
export function greyDisplaySrgb(illuminance: number, exposureEv: number): number {
  if (!Number.isFinite(illuminance) || illuminance < 0) {
    throw new Error(`Érvénytelen megvilágítás: ${illuminance}`);
  }
  if (!Number.isFinite(exposureEv)) throw new Error(`Érvénytelen expozíció: ${exposureEv}`);
  return linearToSrgb255(GREY_ALBEDO * illuminance * 2 ** exposureEv);
}

/**
 * Milyen relatív megvilágítás-sáv adja a nappali 110–128 cél-sávot
 * 0 EV expozíción. A preset-intenzitások ehhez kalibrálandók a HDRI
 * metaadatából (nem kézi becslésből) — a sáv itt rögzített szám.
 */
export function illuminanceRangeForDayGreyTarget(): { min: number; max: number } {
  return {
    min: srgb255ToLinear(GREY_DAY_TARGET_MIN_SRGB) / GREY_ALBEDO,
    max: srgb255ToLinear(GREY_DAY_TARGET_MAX_SRGB) / GREY_ALBEDO,
  };
}
