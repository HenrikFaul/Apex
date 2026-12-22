/**
 * Arany-kép összehasonlító (W03 4.12): tiszta függvények RGBA pufferen.
 *
 * Elfogadás: az eltérő pixelek aránya (csatornánként 8/255-nél nagyobb
 * eltérés) ≤ 0,5%, és szerkezeti hasonlóság (SSIM fénysűrűségen) ≥ 0,98.
 * Az arany-képek profilhoz és háttérhez kötöttek, a tulaj D-REF gépén
 * generálódnak; CI-ben (szoftveres megjelenítő) arany-kép kapu nem adható
 * ki, ott csak funkcionális állítás fut.
 */

import { ApexError, ErrorCode } from '../core/result';

export interface GoldenComparison {
  readonly diffPixelRatio: number;
  readonly ssim: number;
  readonly pass: boolean;
}

export const GOLDEN_MAX_DIFF_RATIO = 0.005;
export const GOLDEN_MIN_SSIM = 0.98;
export const GOLDEN_CHANNEL_TOLERANCE = 8;

function lumaAt(rgba: Uint8Array | Uint8ClampedArray, offset: number): number {
  const r = rgba[offset] ?? 0;
  const g = rgba[offset + 1] ?? 0;
  const b = rgba[offset + 2] ?? 0;
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

export function compareGolden(
  actual: Uint8Array | Uint8ClampedArray,
  expected: Uint8Array | Uint8ClampedArray,
  width: number,
  height: number,
): GoldenComparison {
  const pixelCount = width * height;
  if (actual.length < pixelCount * 4 || expected.length < pixelCount * 4 || pixelCount === 0) {
    throw new ApexError({
      code: ErrorCode.Internal,
      category: 'internal',
      message: 'compareGolden: a pufferek mérete nem egyezik a képmérettel.',
      context: { width, height, actualBytes: actual.length, expectedBytes: expected.length },
    });
  }
  let diffPixels = 0;
  // SSIM globális (egy ablak) közelítés fénysűrűségen, 0…1 tartományban.
  let sumA = 0;
  let sumB = 0;
  let sumAA = 0;
  let sumBB = 0;
  let sumAB = 0;
  for (let i = 0; i < pixelCount; i += 1) {
    const o = i * 4;
    let differs = false;
    for (let c = 0; c < 3; c += 1) {
      if (Math.abs((actual[o + c] ?? 0) - (expected[o + c] ?? 0)) > GOLDEN_CHANNEL_TOLERANCE) {
        differs = true;
        break;
      }
    }
    if (differs) diffPixels += 1;
    const a = lumaAt(actual, o);
    const b = lumaAt(expected, o);
    sumA += a;
    sumB += b;
    sumAA += a * a;
    sumBB += b * b;
    sumAB += a * b;
  }
  const meanA = sumA / pixelCount;
  const meanB = sumB / pixelCount;
  const varA = Math.max(0, sumAA / pixelCount - meanA * meanA);
  const varB = Math.max(0, sumBB / pixelCount - meanB * meanB);
  const cov = sumAB / pixelCount - meanA * meanB;
  const c1 = 0.01 * 0.01;
  const c2 = 0.03 * 0.03;
  const ssim =
    ((2 * meanA * meanB + c1) * (2 * cov + c2)) /
    ((meanA * meanA + meanB * meanB + c1) * (varA + varB + c2));
  const diffPixelRatio = diffPixels / pixelCount;
  return {
    diffPixelRatio,
    ssim,
    pass: diffPixelRatio <= GOLDEN_MAX_DIFF_RATIO && ssim >= GOLDEN_MIN_SSIM,
  };
}
