/**
 * Felbontás-számítás (W03 4.4): tiszta függvény, megjelenítő nélkül
 * egységtesztelhető.
 *
 * megjelenítési felbontás = CSS-méret × eszköz-képpontarány × render-skála,
 * a profil pixel-költségvetésével korlátozva (aránytartó kicsinyítés).
 */

import { ApexError, ErrorCode } from '../core/result';
import type { GraphicsProfile, ResolvedSize, TargetDesc } from './types';

export interface ResolutionInput {
  readonly cssWidth: number;
  readonly cssHeight: number;
  readonly devicePixelRatio: number;
  readonly profile: GraphicsProfile;
}

export interface Resolution extends ResolvedSize {
  /** A költségvetés miatt alkalmazott további skála (1 = nem kellett vágni). */
  readonly budgetScale: number;
  readonly pixelCount: number;
}

function requirePositiveFinite(name: string, value: number): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new ApexError({
      code: ErrorCode.Internal,
      category: 'internal',
      message: `computeResolution: ${name} pozitív véges szám kell legyen.`,
      context: { [name]: String(value) },
    });
  }
}

export function computeResolution(input: ResolutionInput): Resolution {
  requirePositiveFinite('cssWidth', input.cssWidth);
  requirePositiveFinite('cssHeight', input.cssHeight);
  requirePositiveFinite('devicePixelRatio', input.devicePixelRatio);
  const { profile } = input;
  if (!(profile.renderScale > 0 && profile.renderScale <= 1)) {
    throw new ApexError({
      code: ErrorCode.Internal,
      category: 'internal',
      message: 'computeResolution: renderScale (0, 1] tartományban kell legyen.',
      context: { renderScale: profile.renderScale },
    });
  }
  requirePositiveFinite('pixelBudget', profile.pixelBudget);

  const rawWidth = input.cssWidth * input.devicePixelRatio * profile.renderScale;
  const rawHeight = input.cssHeight * input.devicePixelRatio * profile.renderScale;
  const rawPixels = rawWidth * rawHeight;
  const budgetScale =
    rawPixels > profile.pixelBudget ? Math.sqrt(profile.pixelBudget / rawPixels) : 1;
  // Legalább 1×1; a kerekítés lefelé, hogy a költségvetést ne lépjük túl
  // érdemben (legfeljebb a kerekítési maradék, < 0,1%).
  const width = Math.max(1, Math.floor(rawWidth * budgetScale));
  const height = Math.max(1, Math.floor(rawHeight * budgetScale));
  return { width, height, budgetScale, pixelCount: width * height };
}

/** Célpuffer várt mérete a leírója alapján — az átméretezési invariáns alapja. */
export function expectedTargetSize(desc: TargetDesc, display: ResolvedSize): ResolvedSize {
  if (!(desc.scale > 0 && desc.scale <= 1)) {
    throw new ApexError({
      code: ErrorCode.Internal,
      category: 'internal',
      message: 'expectedTargetSize: a célpuffer skálája (0, 1] kell legyen.',
      context: { scale: desc.scale },
    });
  }
  return {
    width: Math.max(1, Math.floor(display.width * desc.scale)),
    height: Math.max(1, Math.floor(display.height * desc.scale)),
  };
}

/** Célpuffer becsült GPU-memóriája bájtban (szín + minták; mélység külön leíró). */
export function estimateTargetBytes(desc: TargetDesc, display: ResolvedSize): number {
  const size = expectedTargetSize(desc, display);
  const bytesPerPixel = desc.format === 'rgba16f' ? 8 : 4;
  const sampleFactor = Math.max(1, desc.samples);
  return size.width * size.height * bytesPerPixel * sampleFactor;
}
