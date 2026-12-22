/**
 * Texel-sűrűség szabvány és számító (W11 4.5, T-W11-09, W11-G5 gépi része).
 *
 * Szabvány: pálya közeli felületek 512 képpont/m (LOD0), középtáv 128,
 * távol 32. A szabványtól 2×-nél jobban eltérő felület hibalistára kerül;
 * a kapu a közeli felületek legalább 95%-ának megfelelése.
 *
 * A számító tiszta függvény (UV + textúraméret → sűrűség). A hőtérkép-
 * nézet és a valódi pályafelületek mérése render/tartalom-oldali: W11-G5
 * itt NOT RUN, mert még nincs öltöztetett kontrollpálya textúrával.
 */

export type TexelTier = 'near' | 'mid' | 'far';

/** Texel-sűrűség szabvány képpont/méterben szintenként (W11 4.5). */
export const TEXEL_DENSITY_STANDARD: Readonly<Record<TexelTier, number>> = {
  near: 512,
  mid: 128,
  far: 32,
};

/** Megengedett eltérés a szabványtól, szorzóban (2×-es sáv). */
export const TEXEL_DENSITY_TOLERANCE = 2;

/** W11-G5 küszöb: a közeli felületek legalább ekkora hányada feleljen meg. */
export const TEXEL_NEAR_COMPLIANCE_MIN = 0.95;

export interface SurfaceTexelInput {
  readonly id: string;
  readonly tier: TexelTier;
  /** Textúra mérete képpontban. */
  readonly textureWidthPx: number;
  readonly textureHeightPx: number;
  /** A felület UV-kiterjedése (1 = a teljes textúra egyszer). */
  readonly uvSpanU: number;
  readonly uvSpanV: number;
  /** A felület világméretű kiterjedése méterben. */
  readonly worldWidthM: number;
  readonly worldHeightM: number;
}

export interface SurfaceTexelResult {
  readonly id: string;
  readonly tier: TexelTier;
  /** Tényleges sűrűség képpont/méterben (a két tengely közül a kisebb). */
  readonly densityPxPerM: number;
  readonly standardPxPerM: number;
  /** Sűrűség / szabvány; 1 = pontosan szabványos. */
  readonly ratio: number;
  readonly compliant: boolean;
}

/**
 * Egy felület texel-sűrűsége: tengelyenként
 * `textúra-képpont × UV-kiterjedés / világméret`, a kisebbik tengely dönt
 * (az a szűk keresztmetszet). Ismert UV-jű síklapon pontosan számolható.
 */
export function surfaceTexelDensity(input: SurfaceTexelInput): SurfaceTexelResult {
  const positive = (name: string, value: number): void => {
    if (!Number.isFinite(value) || value <= 0) {
      throw new Error(`${input.id}: ${name} nem pozitív véges szám: ${value}`);
    }
  };
  positive('textureWidthPx', input.textureWidthPx);
  positive('textureHeightPx', input.textureHeightPx);
  positive('uvSpanU', input.uvSpanU);
  positive('uvSpanV', input.uvSpanV);
  positive('worldWidthM', input.worldWidthM);
  positive('worldHeightM', input.worldHeightM);
  const densityU = (input.textureWidthPx * input.uvSpanU) / input.worldWidthM;
  const densityV = (input.textureHeightPx * input.uvSpanV) / input.worldHeightM;
  const density = Math.min(densityU, densityV);
  const standard = TEXEL_DENSITY_STANDARD[input.tier];
  const ratio = density / standard;
  return {
    id: input.id,
    tier: input.tier,
    densityPxPerM: density,
    standardPxPerM: standard,
    ratio,
    compliant: ratio >= 1 / TEXEL_DENSITY_TOLERANCE && ratio <= TEXEL_DENSITY_TOLERANCE,
  };
}

export interface TexelDensityReport {
  readonly results: readonly SurfaceTexelResult[];
  /** Hibalistára kerülő felületek (2×-nél nagyobb eltérés). */
  readonly violations: readonly SurfaceTexelResult[];
  /** Közeli felületek megfelelési aránya 0…1; közeli felület nélkül `null`. */
  readonly nearComplianceRatio: number | null;
  /** W11-G5 gépi feltétele: közeli megfelelés ≥ 95%. */
  readonly nearGatePass: boolean;
}

export function assessTexelDensity(inputs: readonly SurfaceTexelInput[]): TexelDensityReport {
  const results = inputs.map((input) => surfaceTexelDensity(input));
  const violations = results.filter((r) => !r.compliant);
  const near = results.filter((r) => r.tier === 'near');
  const nearComplianceRatio =
    near.length === 0 ? null : near.filter((r) => r.compliant).length / near.length;
  return {
    results,
    violations,
    nearComplianceRatio,
    nearGatePass: nearComplianceRatio !== null && nearComplianceRatio >= TEXEL_NEAR_COMPLIANCE_MIN,
  };
}
