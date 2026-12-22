/**
 * Asset-fajl transzport (W04 4.9): gyorsitotar-talalat, idotullepes,
 * ujraprobalkozas (halozati/5xx/429/timeout max 2, 404-re soha), meret+hash
 * ellenorzes, dekodolo kampo. A halozati reteg injektalt (teszt: szimulalt).
 */
import type { LeakRegistry } from '../core/disposable.js';
import type { AssetCache } from './cache.js';
import { AssetError } from './errors.js';
import type { ManifestAsset, ManifestFile } from './manifest.js';

export interface FetchResponseLike {
  readonly status: number;
  arrayBuffer(): Promise<ArrayBuffer>;
}
export type FetchFn = (url: string, init: { signal: AbortSignal }) => Promise<FetchResponseLike>;
export type HashFn = (data: ArrayBuffer) => Promise<string>;
export type DecodeFn = (
  asset: ManifestAsset,
  file: ManifestFile,
  data: ArrayBuffer,
) => Promise<unknown>;
export type SleepFn = (ms: number, signal: AbortSignal) => Promise<void>;

export interface AssetManagerDeps {
  readonly fetchFn: FetchFn;
  readonly baseUrl?: string;
  readonly cache?: AssetCache;
  readonly hashFn?: HashFn;
  /** true: hash mindig; false: csak meret (eles build kapcsolhato, W04 4.9). */
  readonly verifyIntegrity?: boolean;
  readonly decodeFn?: DecodeFn;
  readonly sleepFn?: SleepFn;
  readonly leakRegistry?: LeakRegistry;
  readonly maxConcurrent?: number;
  readonly timeoutMs?: number;
  readonly maxRetries?: number;
  readonly backoffMs?: number;
}

const defaultSleep: SleepFn = (ms, signal) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(new AssetError({ code: 'ABORTED', message: 'Betoltes megszakítva.' }));
      },
      { once: true },
    );
  });

async function subtleHash(data: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function decodeAssetFile(
  deps: AssetManagerDeps,
  bundleId: string,
  asset: ManifestAsset,
  file: ManifestFile,
  buf: ArrayBuffer,
  signal: AbortSignal,
): Promise<unknown> {
  if (signal.aborted)
    throw new AssetError({
      code: 'ABORTED',
      bundleId,
      assetId: asset.id,
      path: file.path,
      message: 'Megszakítva dekodolas elott.',
    });
  if (!deps.decodeFn) return buf;
  try {
    return await deps.decodeFn(asset, file, buf);
  } catch (thrown) {
    throw new AssetError({
      code: 'DECODE',
      bundleId,
      assetId: asset.id,
      path: file.path,
      message: `Dekodolasi hiba: ${file.path}`,
      cause: thrown,
    });
  }
}

export async function loadAssetFile(
  deps: AssetManagerDeps,
  cache: AssetCache,
  bundleId: string,
  asset: ManifestAsset,
  file: ManifestFile,
  signal: AbortSignal,
): Promise<ArrayBuffer> {
  const cached = await cache.get(file.sha256);
  if (cached !== undefined) {
    await verifyFile(deps, bundleId, asset, file, cached);
    return cached;
  }
  const maxRetries = deps.maxRetries ?? 2;
  let lastError: AssetError | undefined;
  for (let attempt = 1; attempt <= maxRetries + 1; attempt += 1) {
    try {
      const buf = await fetchOnce(deps, bundleId, asset, file, signal, attempt);
      await verifyFile(deps, bundleId, asset, file, buf);
      await cache.put(file.sha256, buf);
      return buf;
    } catch (thrown) {
      lastError =
        thrown instanceof AssetError
          ? thrown
          : new AssetError({
              code: 'NETWORK',
              bundleId,
              assetId: asset.id,
              path: file.path,
              attempts: attempt,
              message: `Halozati hiba: ${file.path}`,
              cause: thrown,
            });
      const retryable =
        lastError.code === 'NETWORK' ||
        lastError.code === 'TIMEOUT' ||
        (lastError.code === 'HTTP_STATUS' &&
          ((lastError.httpStatus ?? 0) >= 500 || lastError.httpStatus === 429));
      if (!retryable || attempt > maxRetries) throw lastError;
      await (deps.sleepFn ?? defaultSleep)(
        (deps.backoffMs ?? 250) * 2 ** (attempt - 1),
        signal,
      ).catch(() => {
        throw new AssetError({
          code: 'ABORTED',
          bundleId,
          assetId: asset.id,
          path: file.path,
          attempts: attempt,
          message: 'Megszakítva ujraprobalkozas kozben.',
        });
      });
    }
  }
  throw (
    lastError ??
    new AssetError({
      code: 'NETWORK',
      bundleId,
      assetId: asset.id,
      path: file.path,
      message: 'Betoltes sikertelen.',
    })
  );
}

async function verifyFile(
  deps: AssetManagerDeps,
  bundleId: string,
  asset: ManifestAsset,
  file: ManifestFile,
  buf: ArrayBuffer,
): Promise<void> {
  if (buf.byteLength !== file.bytes) {
    throw new AssetError({
      code: 'SIZE_MISMATCH',
      bundleId,
      assetId: asset.id,
      path: file.path,
      message: `Meret elteres: manifest ${file.bytes} B, kapott ${buf.byteLength} B (${file.path}).`,
    });
  }
  if (deps.verifyIntegrity === false) return;
  const hashFn =
    deps.hashFn ?? (typeof crypto !== 'undefined' && crypto.subtle ? subtleHash : undefined);
  if (!hashFn)
    throw new AssetError({
      code: 'INTEGRITY',
      bundleId,
      assetId: asset.id,
      path: file.path,
      message: 'Hash-ellenorzes kert, de nincs hashFn/WebCrypto - nem hagyjuk ki csendben.',
    });
  const actual = await hashFn(buf);
  if (actual !== file.sha256) {
    throw new AssetError({
      code: 'INTEGRITY',
      bundleId,
      assetId: asset.id,
      path: file.path,
      message: `sha256 elteres: ${file.path} (vart ${file.sha256.slice(0, 8)}..., kapott ${actual.slice(0, 8)}...).`,
    });
  }
}

function fetchOnce(
  deps: AssetManagerDeps,
  bundleId: string,
  asset: ManifestAsset,
  file: ManifestFile,
  signal: AbortSignal,
  attempt: number,
): Promise<ArrayBuffer> {
  const timeoutMs = deps.timeoutMs ?? 15_000;
  const url = `${deps.baseUrl ?? ''}${file.path}`;
  return new Promise<ArrayBuffer>((resolve, reject) => {
    const controller = new AbortController();
    let settled = false;
    const fail = (e: AssetError): void => {
      if (!settled) {
        settled = true;
        cleanup();
        reject(e);
      }
    };
    const onAbort = (): void => {
      controller.abort();
      fail(
        new AssetError({
          code: 'ABORTED',
          bundleId,
          assetId: asset.id,
          path: file.path,
          attempts: attempt,
          message: `Megszakítva: ${file.path}`,
        }),
      );
    };
    const timer = setTimeout(() => {
      controller.abort();
      fail(
        new AssetError({
          code: 'TIMEOUT',
          bundleId,
          assetId: asset.id,
          path: file.path,
          attempts: attempt,
          message: `Idotullepes (${timeoutMs} ms): ${file.path}`,
        }),
      );
    }, timeoutMs);
    const cleanup = (): void => {
      clearTimeout(timer);
      signal.removeEventListener('abort', onAbort);
    };
    if (signal.aborted) {
      onAbort();
      return;
    }
    signal.addEventListener('abort', onAbort, { once: true });
    deps
      .fetchFn(url, { signal: controller.signal })
      .then(async (res) => {
        if (res.status < 200 || res.status >= 300) {
          fail(
            new AssetError({
              code: 'HTTP_STATUS',
              bundleId,
              assetId: asset.id,
              path: file.path,
              httpStatus: res.status,
              attempts: attempt,
              message: `HTTP ${res.status}: ${file.path}`,
            }),
          );
          return;
        }
        const buf = await res.arrayBuffer();
        if (!settled) {
          settled = true;
          cleanup();
          resolve(buf);
        }
      })
      .catch((thrown: unknown) => {
        if (signal.aborted) {
          onAbort();
          return;
        }
        fail(
          new AssetError({
            code: 'NETWORK',
            bundleId,
            assetId: asset.id,
            path: file.path,
            attempts: attempt,
            message: `Halozati hiba: ${file.path}`,
            cause: thrown,
          }),
        );
      });
  });
}
