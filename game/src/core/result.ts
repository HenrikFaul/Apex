/**
 * Result típus és hibataxonómia (W02).
 *
 * Szabály (KOZOS_ALAP 8/2): nincs üres catch, nincs elnyelt hiba, nincs néma
 * tartalék. A várható hibák `Result`-ként utaznak, a programozói hibák
 * (érvénytelen bemenet a belső API-kon) `ApexError`-t dobnak. Minden hibának
 * van gépi kódja, kategóriája és i18n kulcsa a felhasználói hibaállapothoz.
 */

export type ErrorCategory =
  | 'config'
  | 'state'
  | 'sim'
  | 'asset'
  | 'input'
  | 'io'
  | 'resource'
  | 'internal';

export const ErrorCode = {
  ConfigInvalid: 'CONFIG_INVALID',
  ConfigUnknownKey: 'CONFIG_UNKNOWN_KEY',
  StateInvalidTransition: 'STATE_INVALID_TRANSITION',
  StateGuardRejected: 'STATE_GUARD_REJECTED',
  SimInvalidFrameTime: 'SIM_INVALID_FRAME_TIME',
  SimInvalidArgument: 'SIM_INVALID_ARGUMENT',
  AssetMissing: 'ASSET_MISSING',
  InputInvalid: 'INPUT_INVALID',
  IoFailed: 'IO_FAILED',
  ResourceDisposed: 'RESOURCE_DISPOSED',
  ResourceLeak: 'RESOURCE_LEAK',
  EventHandlerFailed: 'EVENT_HANDLER_FAILED',
  Internal: 'INTERNAL',
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

export type ErrorContextValue = string | number | boolean;

export interface ApexErrorOptions {
  readonly code: ErrorCode;
  readonly category: ErrorCategory;
  readonly message: string;
  /** Igaz, ha a játék folytatható (pl. vissza a menübe), hamis, ha végzetes. */
  readonly recoverable?: boolean;
  /** i18n kulcs a felhasználónak mutatott hibaállapothoz. */
  readonly userMessageKey?: string;
  readonly context?: Readonly<Record<string, ErrorContextValue>>;
  /** Több részhiba egyszerre (pl. konfiguráció-validáció összes problémája). */
  readonly issues?: readonly string[];
  readonly cause?: unknown;
}

export class ApexError extends Error {
  readonly code: ErrorCode;
  readonly category: ErrorCategory;
  readonly recoverable: boolean;
  readonly userMessageKey: string;
  readonly context: Readonly<Record<string, ErrorContextValue>>;
  readonly issues: readonly string[];

  constructor(options: ApexErrorOptions) {
    super(options.message, options.cause !== undefined ? { cause: options.cause } : undefined);
    this.name = 'ApexError';
    this.code = options.code;
    this.category = options.category;
    this.recoverable = options.recoverable ?? false;
    this.userMessageKey = options.userMessageKey ?? `error.${options.code.toLowerCase()}`;
    this.context = options.context ?? {};
    this.issues = options.issues ?? [];
  }

  /** Egysoros, naplózható forma: kód + üzenet + kontextus + részhibák. */
  describe(): string {
    const ctx = Object.entries(this.context)
      .map(([key, value]) => `${key}=${String(value)}`)
      .join(' ');
    const head = `[${this.code}] ${this.message}${ctx.length > 0 ? ` (${ctx})` : ''}`;
    return this.issues.length > 0 ? `${head}\n  - ${this.issues.join('\n  - ')}` : head;
  }
}

export function isApexError(value: unknown): value is ApexError {
  return value instanceof ApexError;
}

/** Ismeretlen dobott értéket ApexError-rá csomagol, az eredetit cause-ként őrzi. */
export function toApexError(
  value: unknown,
  fallback: { code: ErrorCode; category: ErrorCategory; message: string },
): ApexError {
  if (isApexError(value)) return value;
  return new ApexError({
    code: fallback.code,
    category: fallback.category,
    message: fallback.message,
    cause: value,
    context: { causeMessage: value instanceof Error ? value.message : String(value) },
  });
}

export type Result<T, E = ApexError> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: E };

export function ok<T>(value: T): Result<T, never> {
  return { ok: true, value };
}

export function err<E>(error: E): Result<never, E> {
  return { ok: false, error };
}

export function mapResult<T, U, E>(result: Result<T, E>, fn: (value: T) => U): Result<U, E> {
  return result.ok ? ok(fn(result.value)) : result;
}

export function andThen<T, U, E>(
  result: Result<T, E>,
  fn: (value: T) => Result<U, E>,
): Result<U, E> {
  return result.ok ? fn(result.value) : result;
}

export function unwrapOr<T, E>(result: Result<T, E>, fallback: T): T {
  return result.ok ? result.value : fallback;
}

/** Csak ott használd, ahol a hiba programozói hiba lenne; különben kezeld a Result-ot. */
export function unwrap<T>(result: Result<T, ApexError>): T {
  if (!result.ok) throw result.error;
  return result.value;
}

export function matchResult<T, E, U>(
  result: Result<T, E>,
  handlers: { ok: (value: T) => U; err: (error: E) => U },
): U {
  return result.ok ? handlers.ok(result.value) : handlers.err(result.error);
}

/** Dobó kód Result-ba csomagolása; a hiba nem vész el, ApexError lesz belőle. */
export function fromThrowable<T>(
  fn: () => T,
  fallback: { code: ErrorCode; category: ErrorCategory; message: string },
): Result<T, ApexError> {
  try {
    return ok(fn());
  } catch (thrown) {
    return err(toApexError(thrown, fallback));
  }
}

/** Az első hibánál megáll; sikeres esetben az értékek tömbjét adja. */
export function allResults<T, E>(results: readonly Result<T, E>[]): Result<T[], E> {
  const values: T[] = [];
  for (const result of results) {
    if (!result.ok) return result;
    values.push(result.value);
  }
  return ok(values);
}
