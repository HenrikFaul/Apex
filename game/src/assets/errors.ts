/**
 * Asset-betolto tipusos hibai (W04 4.9). A terv kodlistaja kiegeszitve
 * TIMEOUT es DEV_ONLY koddal: az idotullepes es a devOnly-kizaras explicit
 * hibaallapot, nem nema tartalek (KOZOS_ALAP 8/2).
 */
export type AssetErrorCode =
  | 'NOT_IN_MANIFEST'
  | 'NETWORK'
  | 'TIMEOUT'
  | 'HTTP_STATUS'
  | 'SIZE_MISMATCH'
  | 'INTEGRITY'
  | 'DECODE'
  | 'BUDGET_EXCEEDED'
  | 'DEV_ONLY'
  | 'ABORTED';

export interface AssetErrorOptions {
  readonly code: AssetErrorCode;
  readonly message: string;
  readonly assetId?: string;
  readonly bundleId?: string;
  readonly path?: string;
  readonly httpStatus?: number;
  readonly attempts?: number;
  readonly cause?: unknown;
}

export class AssetError extends Error {
  readonly code: AssetErrorCode;
  readonly assetId: string | undefined;
  readonly bundleId: string | undefined;
  readonly path: string | undefined;
  readonly httpStatus: number | undefined;
  readonly attempts: number;

  constructor(options: AssetErrorOptions) {
    super(options.message, options.cause !== undefined ? { cause: options.cause } : undefined);
    this.name = 'AssetError';
    this.code = options.code;
    this.assetId = options.assetId;
    this.bundleId = options.bundleId;
    this.path = options.path;
    this.httpStatus = options.httpStatus;
    this.attempts = options.attempts ?? 1;
  }

  describe(): string {
    const where = [this.bundleId, this.assetId, this.path].filter(Boolean).join(' / ');
    return `[${this.code}] ${this.message}${where ? ` (${where})` : ''} attempts=${this.attempts}`;
  }
}

export function isAssetError(value: unknown): value is AssetError {
  return value instanceof AssetError;
}
