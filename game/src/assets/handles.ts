/**
 * Szamolt asset/koteg fogantyuk (W04 4.11): retain/release, dupla elengedes
 * es elengedes utani hasznalat explicit hiba; LeakRegistry regisztracio.
 */
import { DisposableStore, LeakRegistry, toDisposable } from '../core/disposable.js';
import type { Disposable } from '../core/disposable.js';
import { AssetError } from './errors.js';
import { assetBytes } from './manifest.js';
import type { ManifestAsset, ManifestBundle } from './manifest.js';

export interface BundleStat {
  readonly bundleId: string;
  readonly cpuBytes: number;
  readonly gpuBytes: number;
  readonly assets: number;
}

export class AssetHandle implements Disposable {
  private refs = 1;
  private readonly leakToken: Disposable;
  constructor(
    readonly asset: ManifestAsset,
    private data: ReadonlyMap<string, ArrayBuffer> | undefined,
    private decoded: ReadonlyMap<string, unknown> | undefined,
    registry: LeakRegistry,
  ) {
    this.leakToken = registry.register(`asset:${asset.id}`);
  }
  get id(): string {
    return this.asset.id;
  }
  get refCount(): number {
    return this.refs;
  }
  get disposed(): boolean {
    return this.refs === 0;
  }
  get cpuBytes(): number {
    return this.disposed ? 0 : assetBytes(this.asset);
  }
  retain(): this {
    if (this.disposed)
      throw new AssetError({
        code: 'ABORTED',
        assetId: this.id,
        message: `AssetHandle ${this.id}: elengedett fogantyu megtartasa.`,
      });
    this.refs += 1;
    return this;
  }
  release(): void {
    if (this.disposed)
      throw new AssetError({
        code: 'ABORTED',
        assetId: this.id,
        message: `AssetHandle ${this.id}: dupla elengedes.`,
      });
    this.refs -= 1;
    if (this.refs === 0) {
      this.data = undefined;
      this.decoded = undefined;
      this.leakToken.dispose();
    }
  }
  dispose(): void {
    if (!this.disposed) this.release();
  }
  /** Szerep szerinti nyers puffer; elengedes utan explicit hiba. */
  file(role: string): ArrayBuffer {
    if (this.disposed || !this.data)
      throw new AssetError({
        code: 'ABORTED',
        assetId: this.id,
        message: `AssetHandle ${this.id}: hasznalat elengedes utan.`,
      });
    const buf = this.data.get(role);
    if (!buf)
      throw new AssetError({
        code: 'NOT_IN_MANIFEST',
        assetId: this.id,
        message: `AssetHandle ${this.id}: nincs '${role}' szerepu fajl.`,
      });
    return buf;
  }
  decodedFile(role: string): unknown {
    if (this.disposed || !this.decoded)
      throw new AssetError({
        code: 'ABORTED',
        assetId: this.id,
        message: `AssetHandle ${this.id}: hasznalat elengedes utan.`,
      });
    return this.decoded.get(role);
  }
}

export class BundleHandle implements Disposable {
  private isDisposed = false;
  private readonly leakToken: Disposable;
  constructor(
    readonly bundle: ManifestBundle,
    private readonly handles: ReadonlyMap<string, AssetHandle>,
    registry: LeakRegistry,
    private readonly onDispose: (h: BundleHandle) => void,
  ) {
    this.leakToken = registry.register(`bundle:${bundle.id}`);
  }
  get id(): string {
    return this.bundle.id;
  }
  get disposed(): boolean {
    return this.isDisposed;
  }
  get assetIds(): readonly string[] {
    return this.bundle.assetIds;
  }
  get(assetId: string): AssetHandle {
    if (this.isDisposed)
      throw new AssetError({
        code: 'ABORTED',
        bundleId: this.id,
        assetId,
        message: `BundleHandle ${this.id}: hasznalat felszabaditas utan.`,
      });
    const handle = this.handles.get(assetId);
    if (!handle)
      throw new AssetError({
        code: 'NOT_IN_MANIFEST',
        bundleId: this.id,
        assetId,
        message: `Asset '${assetId}' nincs a '${this.id}' kotegben.`,
      });
    return handle.retain();
  }
  stats(): BundleStat {
    const live = [...this.handles.values()].filter((h) => !h.disposed);
    return {
      bundleId: this.id,
      cpuBytes: live.reduce((s, h) => s + h.cpuBytes, 0),
      gpuBytes: live.reduce((s, h) => s + h.asset.gpuBytesEstimate, 0),
      assets: live.length,
    };
  }
  dispose(): void {
    if (this.isDisposed) return;
    this.isDisposed = true;
    const store = new DisposableStore();
    for (const handle of this.handles.values()) store.add(toDisposable(() => handle.dispose()));
    store.add(this.leakToken);
    try {
      store.dispose();
    } finally {
      this.onDispose(this);
    }
  }
}
