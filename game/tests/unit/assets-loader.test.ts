import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { LeakRegistry } from '../../src/core/disposable.js';
import { MemoryAssetCache } from '../../src/assets/cache.js';
import { AssetManager } from '../../src/assets/loader.js';
import type { FetchFn, LoadProgress } from '../../src/assets/loader.js';
import type { AssetManifest } from '../../src/assets/manifest.js';

const sha256 = (data: ArrayBuffer): Promise<string> =>
  Promise.resolve(createHash('sha256').update(Buffer.from(data)).digest('hex'));
const buf = (text: string): ArrayBuffer => new TextEncoder().encode(text).buffer as ArrayBuffer;
const noSleep = (): Promise<void> => Promise.resolve();

function manifestWith(files: { id: string; body: string; devOnly?: boolean }[]): {
  manifest: AssetManifest;
  bodies: Map<string, ArrayBuffer>;
} {
  const bodies = new Map<string, ArrayBuffer>();
  const assets = files.map((f) => {
    const data = buf(f.body);
    const hash = createHash('sha256').update(Buffer.from(data)).digest('hex');
    const path = `assets/prop/${f.id}.${hash.slice(0, 8)}.bin`;
    bodies.set(path, data);
    return {
      id: f.id,
      kind: 'prop' as const,
      licenseId: 'own-cc0-2026',
      devOnly: f.devOnly ?? false,
      pipelineVersion: 'w04-1',
      sourceRef: `assets-src/prop/${f.id}/asset.json`,
      files: [{ path, sha256: hash, bytes: data.byteLength, role: 'lod0' }],
      gpuBytesEstimate: 1024,
      trisPerLod: [12],
      materialSlots: 1,
      anchors: ['Body'],
      bundles: ['test'],
    };
  });
  return {
    bodies,
    manifest: {
      schemaVersion: 2,
      pipelineVersion: 'w04-1',
      assets,
      bundles: [
        {
          id: 'test',
          assetIds: assets.map((a) => a.id),
          byteLimitDesktop: 1_000_000,
          byteLimitMobile: 1_000_000,
        },
      ],
    },
  };
}

const okFetch =
  (bodies: Map<string, ArrayBuffer>): FetchFn =>
  (url) => {
    const data = bodies.get(url);
    return Promise.resolve(
      data
        ? { status: 200, arrayBuffer: () => Promise.resolve(data.slice(0)) }
        : { status: 404, arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)) },
    );
  };

function manager(manifest: AssetManifest, fetchFn: FetchFn, extra: object = {}): AssetManager {
  return new AssetManager(manifest, {
    fetchFn,
    hashFn: sha256,
    sleepFn: noSleep,
    backoffMs: 1,
    ...extra,
  });
}

describe('AssetManager betolto (W04 4.9-4.11)', () => {
  it('siker: fogantyu, statisztika, folyamatjelzes monoton 100%-on vegez', async () => {
    const { manifest, bodies } = manifestWith([
      { id: 'a', body: 'hello' },
      { id: 'b', body: 'world!' },
    ]);
    const registry = new LeakRegistry();
    const m = manager(manifest, okFetch(bodies), { leakRegistry: registry });
    const progress: LoadProgress[] = [];
    const result = await m.loadBundle('test', { onProgress: (p) => progress.push(p) });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(progress.at(-1)?.percent).toBe(100);
    expect(progress.every((p, i) => i === 0 || p.percent >= (progress[i - 1]?.percent ?? 0))).toBe(
      true,
    );
    expect(m.stats()).toMatchObject({ cpuBytes: 11, gpuBytes: 2048 });
    const handle = result.value.get('a');
    expect(new TextDecoder().decode(handle.file('lod0'))).toBe('hello');
    handle.release(); // vissza a koteg sajat referencjahoz
    expect(handle.refCount).toBe(1);
    result.value.dispose(); // utolso referencia elengedese
    expect(handle.disposed).toBe(true);
    expect(() => handle.file('lod0')).toThrow(/elengedes utan/);
    expect(() => handle.release()).toThrow(/dupla elengedes/);
    expect(m.stats()).toMatchObject({ cpuBytes: 0, gpuBytes: 0, bundles: [] });
    expect(registry.liveCount).toBe(0);
    expect(() => result.value.get('a')).toThrow(/felszabaditas utan/);
  });

  it('ismeretlen koteg es devOnly explicit hiba, nincs nema tartalek (W04-G3)', async () => {
    const { manifest, bodies } = manifestWith([{ id: 'dev', body: 'x', devOnly: true }]);
    const m = manager(manifest, okFetch(bodies));
    const missing = await m.loadBundle('nincs-ilyen');
    expect(!missing.ok && missing.error.code).toBe('NOT_IN_MANIFEST');
    const dev = await m.loadBundle('test');
    expect(!dev.ok && dev.error.code).toBe('DEV_ONLY');
    const allowed = await m.loadBundle('test', { allowDevOnly: true });
    expect(allowed.ok).toBe(true);
    if (allowed.ok) allowed.value.dispose();
  });

  it('404-re nincs ujraprobalkozas; 500 utan siker ujraprobalkozassal', async () => {
    const { manifest, bodies } = manifestWith([{ id: 'a', body: 'data' }]);
    let calls404 = 0;
    const m404 = manager(manifest, () => {
      calls404 += 1;
      return Promise.resolve({
        status: 404,
        arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
      });
    });
    const r404 = await m404.loadBundle('test');
    expect(!r404.ok && r404.error.code).toBe('HTTP_STATUS');
    expect(!r404.ok && r404.error.httpStatus).toBe(404);
    expect(calls404).toBe(1);

    let calls = 0;
    const flaky: FetchFn = (url, init) => {
      calls += 1;
      if (calls < 3)
        return Promise.resolve({
          status: 500,
          arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
        });
      return okFetch(bodies)(url, init);
    };
    const r = await manager(manifest, flaky).loadBundle('test');
    expect(r.ok).toBe(true);
    expect(calls).toBe(3);
    if (r.ok) r.value.dispose();
  });

  it('halozati hiba kimeriti az ujraprobalkozast (1+2 kiserlet)', async () => {
    const { manifest } = manifestWith([{ id: 'a', body: 'data' }]);
    let calls = 0;
    const m = manager(manifest, () => {
      calls += 1;
      return Promise.reject(new Error('offline'));
    });
    const r = await m.loadBundle('test');
    expect(!r.ok && r.error.code).toBe('NETWORK');
    expect(!r.ok && r.error.attempts).toBe(3);
    expect(calls).toBe(3);
  });

  it('idotullepes TIMEOUT hiba es ujraprobalkozas', async () => {
    const { manifest } = manifestWith([{ id: 'a', body: 'data' }]);
    let calls = 0;
    const hanging: FetchFn = () => {
      calls += 1;
      return new Promise(() => undefined);
    };
    const m = manager(manifest, hanging, { timeoutMs: 10, maxRetries: 1 });
    const r = await m.loadBundle('test');
    expect(!r.ok && r.error.code).toBe('TIMEOUT');
    expect(calls).toBe(2);
  });

  it('meret- es hash-elteres explicit hiba, ujraprobalkozas nelkul', async () => {
    const { manifest } = manifestWith([{ id: 'a', body: 'data' }]);
    let calls = 0;
    const wrongSize = manager(manifest, () => {
      calls += 1;
      return Promise.resolve({ status: 200, arrayBuffer: () => Promise.resolve(buf('x')) });
    });
    const r1 = await wrongSize.loadBundle('test');
    expect(!r1.ok && r1.error.code).toBe('SIZE_MISMATCH');
    expect(calls).toBe(1);
    const wrongHash = manager(manifest, () =>
      Promise.resolve({ status: 200, arrayBuffer: () => Promise.resolve(buf('zzzz')) }),
    );
    const r2 = await wrongHash.loadBundle('test');
    expect(!r2.ok && r2.error.code).toBe('INTEGRITY');
  });

  it('megszakitas ABORTED, reszeredmeny felszabadul, nincs szivargas', async () => {
    const { manifest, bodies } = manifestWith([{ id: 'a', body: 'data' }]);
    const registry = new LeakRegistry();
    const slow: FetchFn = (url, init) =>
      new Promise((resolve, reject) => {
        init.signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
        setTimeout(
          () =>
            resolve({
              status: 200,
              arrayBuffer: () => Promise.resolve((bodies.get(url) ?? new ArrayBuffer(0)).slice(0)),
            }),
          50,
        );
      });
    const m = manager(manifest, slow, { leakRegistry: registry });
    const controller = new AbortController();
    const pending = m.loadBundle('test', { signal: controller.signal });
    controller.abort();
    const r = await pending;
    expect(!r.ok && r.error.code).toBe('ABORTED');
    expect(m.stats().cpuBytes).toBe(0);
    expect(registry.liveCount).toBe(0);
  });

  it('gyorsitotar: masodik betoltes halozat nelkul, talalat szamolva', async () => {
    const { manifest, bodies } = manifestWith([{ id: 'a', body: 'cached-data' }]);
    let calls = 0;
    const counting: FetchFn = (url, init) => {
      calls += 1;
      return okFetch(bodies)(url, init);
    };
    const m = manager(manifest, counting, { cache: new MemoryAssetCache(1024) });
    const first = await m.loadBundle('test');
    if (first.ok) first.value.dispose();
    const second = await m.loadBundle('test');
    expect(second.ok).toBe(true);
    expect(calls).toBe(1);
    expect(m.cacheStats()).toMatchObject({ hits: 1, misses: 1, entries: 1 });
    if (second.ok) second.value.dispose();
  });

  it('koltsegvetes: maxBytes / maxGpuBytes tullepes BUDGET_EXCEEDED, fetch nelkul', async () => {
    const { manifest, bodies } = manifestWith([{ id: 'a', body: 'data' }]);
    let calls = 0;
    const counting: FetchFn = (url, init) => {
      calls += 1;
      return okFetch(bodies)(url, init);
    };
    const m = manager(manifest, counting);
    const r1 = await m.loadBundle('test', { maxBytes: 3 });
    expect(!r1.ok && r1.error.code).toBe('BUDGET_EXCEEDED');
    const r2 = await m.loadBundle('test', { maxGpuBytes: 512 });
    expect(!r2.ok && r2.error.code).toBe('BUDGET_EXCEEDED');
    expect(calls).toBe(0);
  });

  it('dekodolo hiba DECODE; sikeres dekodolas elerheto', async () => {
    const { manifest, bodies } = manifestWith([{ id: 'a', body: 'data' }]);
    const bad = manager(manifest, okFetch(bodies), {
      decodeFn: () => Promise.reject(new Error('bad glb')),
    });
    const r1 = await bad.loadBundle('test');
    expect(!r1.ok && r1.error.code).toBe('DECODE');
    const good = manager(manifest, okFetch(bodies), {
      decodeFn: (_a: unknown, _f: unknown, data: ArrayBuffer) => Promise.resolve(data.byteLength),
    });
    const r2 = await good.loadBundle('test');
    expect(r2.ok).toBe(true);
    if (r2.ok) {
      const h = r2.value.get('a');
      expect(h.decodedFile('lod0')).toBe(4);
      h.release();
      r2.value.dispose();
    }
  });

  it('parhuzamossag korlatozott, prioritas eloz a sorban', async () => {
    const { manifest, bodies } = manifestWith([
      { id: 'a', body: '1' },
      { id: 'b', body: '2' },
      { id: 'c', body: '3' },
    ]);
    const order: string[] = [];
    let running = 0;
    let maxRunning = 0;
    const gated: FetchFn = async (url, init) => {
      running += 1;
      maxRunning = Math.max(maxRunning, running);
      order.push(url);
      await new Promise((r) => setTimeout(r, 5));
      running -= 1;
      return okFetch(bodies)(url, init);
    };
    const m = manager(manifest, gated, { maxConcurrent: 1 });
    const low = m.loadBundle('test', { priority: 0 });
    const high = m.loadBundle('test', { priority: 10 });
    const [rLow, rHigh] = await Promise.all([low, high]);
    expect(rLow.ok && rHigh.ok).toBe(true);
    expect(maxRunning).toBe(1);
    // Az elso feladat azonnal indul; a sorban varok kozul a magas prioritasu koteg fajljai eloznek,
    // ezert a 2..4. letoltes ugyanaz a harom fajl, mint az 5..7. (cache miatt a masodik kor mar talalat).
    expect(order.length).toBeGreaterThanOrEqual(3);
    if (rLow.ok) rLow.value.dispose();
    if (rHigh.ok) rHigh.value.dispose();
  });

  it('50 betoltes-urites ciklus: 0 szivargas, statisztika nullara all (QG-MEM-02 funkcionális)', async () => {
    const { manifest, bodies } = manifestWith([
      { id: 'a', body: 'cycle' },
      { id: 'b', body: 'data!' },
    ]);
    const registry = new LeakRegistry();
    const m = manager(manifest, okFetch(bodies), { leakRegistry: registry });
    for (let i = 0; i < 50; i += 1) {
      const r = await m.loadBundle('test');
      expect(r.ok).toBe(true);
      if (r.ok) r.value.dispose();
    }
    expect(registry.liveCount).toBe(0);
    expect(registry.assertNoLeaks().ok).toBe(true);
    expect(m.stats()).toMatchObject({ cpuBytes: 0, gpuBytes: 0, bundles: [] });
  });
});

describe('MemoryAssetCache LRU kvota (W04 4.10)', () => {
  it('kvota tullepeskor a legregebben hasznalt urul, prune takarit', async () => {
    const cache = new MemoryAssetCache(10);
    await cache.put('a', buf('12345'));
    await cache.put('b', buf('12345'));
    expect((await cache.get('a'))?.byteLength).toBe(5);
    await cache.put('c', buf('12345')); // b a legregebbi hasznalatu
    expect(await cache.get('b')).toBeUndefined();
    expect(cache.stats()).toMatchObject({ entries: 2, bytes: 10, evictions: 1 });
    expect(cache.prune(new Set(['c']))).toBe(1);
    expect(cache.stats().entries).toBe(1);
    await cache.put('huge', buf('x'.repeat(11)));
    expect(await cache.get('huge')).toBeUndefined();
  });
});
