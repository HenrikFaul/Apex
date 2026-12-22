/**
 * Fekete-kép detektor (W03 4.9, QG-STAB-02): tiszta függvények RGBA
 * pufferen, szintetikus képeken egységtesztelve. A visszaolvasást
 * (160×90 kicsinyítés) a renderer-burok adja; itt csak a mérés van.
 *
 * Küszöb nappali jelenetre: képkockánként ≤ 2% közel fekete pixel a
 * középső 60%-os mezőben, egyetlen mintavételezett képkocka sem > 10%,
 * jelző-magenta 0%.
 */

import { ApexError, ErrorCode } from '../core/result';
import { DETECTOR_HEIGHT, DETECTOR_WIDTH, DEV_CLEAR_COLOR } from '../render/types';
import type { BlackFrameSample } from '../render/types';

export { DETECTOR_HEIGHT, DETECTOR_WIDTH };
export const NEAR_BLACK_LUMA = 0.02;
export const QG_STAB_02_MAX_NEAR_BLACK = 0.02;
export const QG_STAB_02_HARD_MAX_NEAR_BLACK = 0.1;

/** Fénysűrűség megjelenítési (sRGB) térben, 0…1. */
export function displayLuma(r: number, g: number, b: number): number {
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

function isClearColor(r: number, g: number, b: number): boolean {
  // A jelző-magenta pontosan (255,0,255); kis tűrés a tömörítés/átskálázás ellen.
  return (
    Math.abs(r - DEV_CLEAR_COLOR.r) <= 8 &&
    Math.abs(g - DEV_CLEAR_COLOR.g) <= 8 &&
    Math.abs(b - DEV_CLEAR_COLOR.b) <= 8
  );
}

/**
 * Legnagyobb összefüggő, tengelypárhuzamos fekete téglalap területe
 * hisztogram-alapú algoritmussal („legnagyobb téglalap bináris mátrixban").
 */
export function largestBlackRectArea(black: Uint8Array, width: number, height: number): number {
  const heights = new Int32Array(width);
  const stack: number[] = [];
  let best = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      heights[x] = black[y * width + x] === 1 ? (heights[x] ?? 0) + 1 : 0;
    }
    stack.length = 0;
    for (let x = 0; x <= width; x += 1) {
      const current = x === width ? 0 : (heights[x] ?? 0);
      while (stack.length > 0 && current < (heights[stack[stack.length - 1] ?? 0] ?? 0)) {
        const top = stack.pop() as number;
        const h = heights[top] ?? 0;
        const left = stack.length > 0 ? (stack[stack.length - 1] as number) : -1;
        const area = h * (x - left - 1);
        if (area > best) best = area;
      }
      stack.push(x);
    }
  }
  return best;
}

export function analyzeBlackFrame(
  rgba: Uint8Array | Uint8ClampedArray,
  width: number,
  height: number,
): BlackFrameSample {
  const pixelCount = width * height;
  if (width <= 0 || height <= 0 || rgba.length < pixelCount * 4) {
    throw new ApexError({
      code: ErrorCode.Internal,
      category: 'internal',
      message: 'analyzeBlackFrame: a puffer mérete nem egyezik a képmérettel.',
      context: { width, height, bytes: rgba.length },
    });
  }
  const black = new Uint8Array(pixelCount);
  const centerX0 = Math.floor(width * 0.2);
  const centerX1 = Math.ceil(width * 0.8);
  const centerY0 = Math.floor(height * 0.2);
  const centerY1 = Math.ceil(height * 0.8);
  let centerBlack = 0;
  let centerPixels = 0;
  let clearPixels = 0;
  let lumaSum = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = y * width + x;
      const o = i * 4;
      const r = rgba[o] ?? 0;
      const g = rgba[o + 1] ?? 0;
      const b = rgba[o + 2] ?? 0;
      const luma = displayLuma(r, g, b);
      lumaSum += luma;
      const isBlack = luma < NEAR_BLACK_LUMA;
      black[i] = isBlack ? 1 : 0;
      if (isClearColor(r, g, b)) clearPixels += 1;
      if (x >= centerX0 && x < centerX1 && y >= centerY0 && y < centerY1) {
        centerPixels += 1;
        if (isBlack) centerBlack += 1;
      }
    }
  }
  return {
    nearBlackRatioCenter: centerPixels === 0 ? 0 : centerBlack / centerPixels,
    largestBlackRectRatio: largestBlackRectArea(black, width, height) / pixelCount,
    meanLuma: lumaSum / pixelCount,
    clearColorRatio: clearPixels / pixelCount,
  };
}

export interface BlackFrameVerdict {
  readonly pass: boolean;
  readonly reasons: readonly string[];
}

/** Egy képkocka ítélete QG-STAB-02 küszöbökkel (nappali jelenet). */
export function judgeBlackFrame(sample: BlackFrameSample): BlackFrameVerdict {
  const reasons: string[] = [];
  if (sample.nearBlackRatioCenter > QG_STAB_02_HARD_MAX_NEAR_BLACK) {
    reasons.push(
      `közel fekete arány ${(sample.nearBlackRatioCenter * 100).toFixed(2)}% > 10% (kemény küszöb)`,
    );
  } else if (sample.nearBlackRatioCenter > QG_STAB_02_MAX_NEAR_BLACK) {
    reasons.push(`közel fekete arány ${(sample.nearBlackRatioCenter * 100).toFixed(2)}% > 2%`);
  }
  if (sample.clearColorRatio > 0) {
    reasons.push(
      `jelző-magenta arány ${(sample.clearColorRatio * 100).toFixed(3)}% > 0% (a kép nem fedi a vásznat)`,
    );
  }
  return { pass: reasons.length === 0, reasons };
}

/** Körbejáró harness összesítése: a legrosszabb minta dönt, átlag nem ír felül kizáró okot. */
export function judgeBlackFrameRun(samples: readonly BlackFrameSample[]): BlackFrameVerdict {
  if (samples.length === 0) {
    return { pass: false, reasons: ['nincs mintavételezett képkocka'] };
  }
  const reasons: string[] = [];
  let worst = 0;
  let worstClear = 0;
  for (const sample of samples) {
    worst = Math.max(worst, sample.nearBlackRatioCenter);
    worstClear = Math.max(worstClear, sample.clearColorRatio);
  }
  if (worst > QG_STAB_02_MAX_NEAR_BLACK) {
    reasons.push(`legrosszabb képkocka közel fekete aránya ${(worst * 100).toFixed(2)}% > 2%`);
  }
  if (worstClear > 0) {
    reasons.push(`jelző-magenta megjelent (max ${(worstClear * 100).toFixed(3)}%)`);
  }
  return { pass: reasons.length === 0, reasons };
}
