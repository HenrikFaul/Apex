/**
 * Futasideju asset-betolto (W04 4.9-4.11): prioritasi sor, korlatozott
 * parhuzamossag, idotullepes, ujraprobalkozas (halozati/5xx/timeout: max 2,
 * 404-re soha), meret+hash ellenorzes, gyorsitotar, oszinte folyamatjelzes
 * (letoltes 70% + dekodolas 30%, monoton), szamolt fogantyuk, LeakRegistry.
 * Kimenet: kesz eroforras VAGY tipusos AssetError - harmadik eset nincs,
 * nema tartalek nincs (KOZOS_ALAP 8/2). Dekodolas/GPU-feltoltes injektalt
 * kampo (worker + render-reteg: W03 bekotes, itt nem render-import).
 */
import { LeakRegistry } from '../core/disposable.js';
import { err, ok } from '../core/result.js';
import type { Result } from '../core/result.js';
import { MemoryAssetCache } from './cache.js';
import type { AssetCache } from './cache.js';
import { AssetError } from './errors.js';
import { AssetHandle, BundleHandle } from './handles.js';
import { decodeAssetFile, loadAssetFile } from './transport.js';
import type { AssetManagerDeps } from './transport.js';

export type {
  AssetManagerDeps,
  DecodeFn,
  FetchFn,
  FetchResponseLike,
  HashFn,
  SleepFn,
} from './transport.js';
import type { BundleStat } from './handles.js';
import { bundleBytes, bundleGpuBytes, validateManifest } from './manifest.js';
import type { AssetManifest, ManifestAsset } from './manifest.js';

export { AssetHandle, BundleHandle } from './handles.js';
export type { BundleStat } from './handles.js';

export interface LoadProgress {
  readonly bundleId: string;
  readonly bytesLoaded: number;
  readonly bytesTotal: number;
  readonly decodedRatio: number;
  readonly percent: number;
}

export interface LoadBundleOptions {
  readonly priority?: number;
  readonly signal?: AbortSignal;
  readonly onProgress?: (p: LoadProgress) => void;
  readonly profile?: 'desktop' | 'mobile';
  readonly allowDevOnly?: boolean;
  readonly maxBytes?: number;
  readonly maxGpuBytes?: number;
}

interface QueuedTask<T> {
  readonly priority: number;
  readonly seq: number;
  readonly run: () => Promise<T>;
  readonly resolve: (v: T) => void;
  readonly reject: (e: unknown) => void;
}

export class AssetManager {
  private readonly cache: AssetCache;
  private readonly registry: LeakRegistry;
  private readonly liveBundles = new Set<BundleHandle>();
  private readonly queue: QueuedTask<unknown>[] = [];
  private running = 0;
  private seq = 0;

  constructor(
    private readonly manifest: AssetManifest,
    private readonly deps: AssetManagerDeps,
  ) {
    const errors = validateManifest(manifest);
    if (errors.length > 0) {
      throw new AssetError({
        code: 'NOT_IN_MANIFEST',
        message: `Ervenytelen manifest: ${errors.join('; ')}`,
      });
    }
    this.cache = deps.cache ?? new MemoryAssetCache();
    this.registry = deps.leakRegistry ?? new LeakRegistry();
  }

  stats(): { cpuBytes: number; gpuBytes: number; bundles: readonly BundleStat[] } {
    const bundles = [...this.liveBundles].map((b) => b.stats());
    return {
      cpuBytes: bundles.reduce((s, b) => s + b.cpuBytes, 0),
      gpuBytes: bundles.reduce((s, b) => s + b.gpuBytes, 0),
      bundles,
    };
  }

  cacheStats(): ReturnType<AssetCache['stats']> {
    return this.cache.stats();
  }

  private schedule<T>(priority: number, run: () => Promise<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      this.queue.push({
        priority,
        seq: this.seq++,
        run,
        resolve: resolve as (v: unknown) => void,
        reject,
      });
      this.queue.sort((a, b) => b.priority - a.priority || a.seq - b.seq);
      this.pump();
    });
  }

  private pump(): void {
    const max = this.deps.maxConcurrent ?? 6;
    while (this.running < max && this.queue.length > 0) {
      const task = this.queue.shift();
      if (!task) break;
      this.running += 1;
      task
        .run()
        .then(task.resolve, task.reject)
        .finally(() => {
          this.running -= 1;
          this.pump();
        });
    }
  }

  async loadBundle(
    bundleId: string,
    opts: LoadBundleOptions = {},
  ): Promise<Result<BundleHandle, AssetError>> {
    const bundle = this.manifest.bundles.find((b) => b.id === bundleId);
    if (!bundle)
      return err(
        new AssetError({
          code: 'NOT_IN_MANIFEST',
          bundleId,
          message: `Koteg '${bundleId}' nincs a manifestben.`,
        }),
      );
    const assets = bundle.assetIds.map((id) => this.manifest.assets.find((a) => a.id === id));
    const missing = bundle.assetIds.filter((_, i) => !assets[i]);
    if (missing.length > 0)
      return err(
        new AssetError({
          code: 'NOT_IN_MANIFEST',
          bundleId,
          message: `Hianyzo assetek: ${missing.join(', ')}`,
        }),
      );
    const list = assets.filter((a): a is ManifestAsset => a !== undefined);
    const devOnly = list.filter((a) => a.devOnly);
    if (devOnly.length > 0 && !opts.allowDevOnly) {
      return err(
        new AssetError({
          code: 'DEV_ONLY',
          bundleId,
          assetId: devOnly.map((a) => a.id).join(','),
          message: `devOnly asset eles betoltesben tiltott: ${devOnly.map((a) => a.id).join(', ')}`,
        }),
      );
    }
    const bytes = bundleBytes(this.manifest, bundle);
    const gpu = bundleGpuBytes(this.manifest, bundle);
    const byteLimit =
      opts.maxBytes ??
      (opts.profile === 'mobile' ? bundle.byteLimitMobile : bundle.byteLimitDesktop);
    if (bytes > byteLimit)
      return err(
        new AssetError({
          code: 'BUDGET_EXCEEDED',
          bundleId,
          message: `Koteg ${bytes} B > korlat ${byteLimit} B.`,
        }),
      );
    if (opts.maxGpuBytes !== undefined && gpu > opts.maxGpuBytes) {
      return err(
        new AssetError({
          code: 'BUDGET_EXCEEDED',
          bundleId,
          message: `Koteg GPU ${gpu} B > korlat ${opts.maxGpuBytes} B.`,
        }),
      );
    }
    const signal = opts.signal ?? new AbortController().signal;
    if (signal.aborted)
      return err(
        new AssetError({
          code: 'ABORTED',
          bundleId,
          message: 'Betoltes megszakítva inditas elott.',
        }),
      );

    const totalFiles = list.reduce((s, a) => s + a.files.length, 0);
    let bytesLoaded = 0;
    let decodedFiles = 0;
    let lastPercent = 0;
    const report = (): void => {
      const percent = Math.max(
        lastPercent,
        Math.min(
          100,
          (bytes === 0 ? 70 : 70 * (bytesLoaded / bytes)) +
            (totalFiles === 0 ? 30 : 30 * (decodedFiles / totalFiles)),
        ),
      );
      lastPercent = percent;
      opts.onProgress?.({
        bundleId,
        bytesLoaded,
        bytesTotal: bytes,
        decodedRatio: totalFiles === 0 ? 1 : decodedFiles / totalFiles,
        percent,
      });
    };
    report();

    const handles = new Map<string, AssetHandle>();
    try {
      await Promise.all(
        list.map(async (asset) => {
          const data = new Map<string, ArrayBuffer>();
          const decoded = new Map<string, unknown>();
          await Promise.all(
            asset.files.map(async (file) => {
              const buf = await this.schedule(opts.priority ?? 0, () =>
                loadAssetFile(this.deps, this.cache, bundleId, asset, file, signal),
              );
              data.set(file.role, buf);
              bytesLoaded += file.bytes;
              report();
              decoded.set(
                file.role,
                await decodeAssetFile(this.deps, bundleId, asset, file, buf, signal),
              );
              decodedFiles += 1;
              report();
            }),
          );
          handles.set(asset.id, new AssetHandle(asset, data, decoded, this.registry));
        }),
      );
    } catch (thrown) {
      for (const handle of handles.values()) handle.dispose();
      return err(
        thrown instanceof AssetError
          ? thrown
          : new AssetError({
              code: 'NETWORK',
              bundleId,
              message: 'Ismeretlen betoltesi hiba.',
              cause: thrown,
            }),
      );
    }
    const handle = new BundleHandle(bundle, handles, this.registry, (h) =>
      this.liveBundles.delete(h),
    );
    this.liveBundles.add(handle);
    return ok(handle);
  }
}
