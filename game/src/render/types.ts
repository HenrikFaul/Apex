/**
 * Render-réteg közös típusai (W03, terv 4.1–4.5 és 12.1).
 *
 * A sprintek képességet írnak elő, nem API-nevet: a `RenderCaps` írja le,
 * mit tud a futó háttér (WebGPU vagy WebGL2), a kód sosem ágazik
 * „ha szoftveres megjelenítő" jelleggel (W03 6. pont).
 */

export type RenderBackend = 'webgpu' | 'webgl2';

export interface RenderCaps {
  readonly backend: RenderBackend;
  readonly maxTextureSize: number;
  /** Többmintás célpuffer legnagyobb mintaszáma (0 = nem támogatott). */
  readonly maxSamples: number;
  /** Fél-lebegőpontos (HDR) célpuffer írható-e. */
  readonly floatRenderTarget: boolean;
  /** Támogatott tömörített textúraformátumok nevei (pl. 'astc', 'etc2', 's3tc', 'bptc'). */
  readonly compressedFormats: readonly string[];
  /** Pass-onkénti GPU-időmérés elérhető-e; ha nem, a statisztika „n/a"-t ír, becslés tilos. */
  readonly gpuTimer: boolean;
  readonly maxAnisotropy: number;
  /** Illesztőprogram által jelentett renderer-név (diagnosztika, nem ágazási alap). */
  readonly rendererName: string;
}

export type GraphicsProfileName = 'low' | 'medium' | 'high' | 'ultra';

export interface GraphicsProfile {
  readonly name: GraphicsProfileName;
  /** Pixel-költségvetés: a megjelenítési felbontás képpontszáma legfeljebb ennyi (W03 4.4). */
  readonly pixelBudget: number;
  /** Render-skála a dinamikus felbontáshoz (W12 kampója), (0, 1]. */
  readonly renderScale: number;
  /** Célpuffer-mintaszám élsimításhoz (W12 használja; a váz deklarálja). */
  readonly samples: number;
}

/** Költségvetések a W03 4.4 táblázatából: D-MIN 0,92 MP, M-REF 1,0 MP, D-REF magas 2,07 MP, ultra 3,7 MP. */
export const GRAPHICS_PROFILES: Readonly<Record<GraphicsProfileName, GraphicsProfile>> = {
  low: { name: 'low', pixelBudget: 1280 * 720, renderScale: 1, samples: 0 },
  medium: { name: 'medium', pixelBudget: 1_000_000, renderScale: 1, samples: 2 },
  high: { name: 'high', pixelBudget: 1920 * 1080, renderScale: 1, samples: 4 },
  ultra: { name: 'ultra', pixelBudget: 3_700_000, renderScale: 1, samples: 4 },
};

export type TargetFormat = 'rgba16f' | 'rgba8' | 'depth24';

export interface TargetDesc {
  readonly format: TargetFormat;
  /** A megjelenítési felbontás hányada (1 = teljes). */
  readonly scale: number;
  readonly samples: number;
}

export interface ResolvedSize {
  readonly width: number;
  readonly height: number;
}

/** A fekete-kép detektor mintája (W03 12.1); a számítás a debug rétegben van. */
export interface BlackFrameSample {
  /** Közel fekete pixelek aránya a középső 60%-os képmezőben, 0…1. */
  readonly nearBlackRatioCenter: number;
  /** Legnagyobb összefüggő fekete téglalap területaránya a teljes képhez, 0…1. */
  readonly largestBlackRectRatio: number;
  readonly meanLuma: number;
  /** Jelző-magenta (törlési szín) pixelek aránya a teljes képen, 0…1. */
  readonly clearColorRatio: number;
}

/** Fejlesztői buildben a törlési szín élénk magenta: ha látszik, a kép nem fedi a vásznat. */
export const DEV_CLEAR_COLOR = { r: 255, g: 0, b: 255 } as const;
/** Éles build törlési színe: semleges sötétkék; a jelenetnek így is le kell fednie a vásznat. */
export const PROD_CLEAR_COLOR_HEX = 0x0b1020;

/** Fekete-kép detektor mintavételi mérete (W03 4.9). */
export const DETECTOR_WIDTH = 160;
export const DETECTOR_HEIGHT = 90;
