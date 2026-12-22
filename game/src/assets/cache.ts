/**
 * Asset-gyorsitotar felulet + memoria LRU implementacio (W04 4.10).
 * Kulcs a tartalom-hash (sha256): a tartalom valtozhatatlan, igy a talalat
 * sosem elavult. A bongeszos Cache Storage adapter a W03/W20 bekotes dolga;
 * a betolto csak ezt a feluletet ismeri.
 */
export interface AssetCache {
  get(key: string): Promise<ArrayBuffer | undefined>;
  put(key: string, data: ArrayBuffer): Promise<void>;
  delete(key: string): Promise<void>;
  stats(): CacheStats;
}

export interface CacheStats {
  readonly entries: number;
  readonly bytes: number;
  readonly quotaBytes: number;
  readonly hits: number;
  readonly misses: number;
  readonly evictions: number;
}

export class MemoryAssetCache implements AssetCache {
  private readonly entries = new Map<string, ArrayBuffer>();
  private bytes = 0;
  private hits = 0;
  private misses = 0;
  private evictions = 0;

  constructor(private readonly quotaBytes: number = 64 * 1024 * 1024) {
    if (!Number.isInteger(quotaBytes) || quotaBytes <= 0) {
      throw new Error('MemoryAssetCache: quotaBytes pozitiv egesz kotelezo');
    }
  }

  get(key: string): Promise<ArrayBuffer | undefined> {
    const hit = this.entries.get(key);
    if (hit === undefined) {
      this.misses += 1;
      return Promise.resolve(undefined);
    }
    this.hits += 1;
    // LRU: frissites a sor vegere.
    this.entries.delete(key);
    this.entries.set(key, hit);
    return Promise.resolve(hit.slice(0));
  }

  put(key: string, data: ArrayBuffer): Promise<void> {
    const previous = this.entries.get(key);
    if (previous !== undefined) {
      this.bytes -= previous.byteLength;
      this.entries.delete(key);
    }
    if (data.byteLength > this.quotaBytes) return Promise.resolve(); // tul nagy: nem taroljuk, nem hiba
    while (this.bytes + data.byteLength > this.quotaBytes) {
      const oldest = this.entries.keys().next();
      if (oldest.done) break;
      const evicted = this.entries.get(oldest.value);
      this.entries.delete(oldest.value);
      this.bytes -= evicted?.byteLength ?? 0;
      this.evictions += 1;
    }
    this.entries.set(key, data.slice(0));
    this.bytes += data.byteLength;
    return Promise.resolve();
  }

  delete(key: string): Promise<void> {
    const previous = this.entries.get(key);
    if (previous !== undefined) {
      this.bytes -= previous.byteLength;
      this.entries.delete(key);
    }
    return Promise.resolve();
  }

  /** Manifest-verziovaltas takaritasa: csak a hivatkozott kulcsok maradnak. */
  prune(keepKeys: ReadonlySet<string>): number {
    let removed = 0;
    for (const key of [...this.entries.keys()]) {
      if (!keepKeys.has(key)) {
        void this.delete(key);
        removed += 1;
      }
    }
    return removed;
  }

  stats(): CacheStats {
    return {
      entries: this.entries.size,
      bytes: this.bytes,
      quotaBytes: this.quotaBytes,
      hits: this.hits,
      misses: this.misses,
      evictions: this.evictions,
    };
  }
}
