/**
 * Mérő-statisztika (W03 4.8): gyűrűpufferes képkockaidő-százalékosok az
 * utolsó 600 képkockán, CPU-bontás, rajzolási terhelés, `stats.json`
 * export sémával. GPU-idő csak ha időmérő elérhető, különben „n/a" —
 * becslés tilos. A mérés kikapcsolva nulla többletet okoz: a gyűjtő
 * egyetlen `record` hívás, allokáció nélkül a forró úton.
 */

export const STATS_WINDOW_FRAMES = 600;

export interface FrameSample {
  readonly frameMs: number;
  readonly simMs: number;
  readonly renderPrepMs: number;
  readonly uiMs: number;
  /** GPU-idő ms, vagy null ha nincs időmérő (soha nem becsült érték). */
  readonly gpuMs: number | null;
  readonly drawCalls: number;
  readonly triangles: number;
}

export interface StatsSnapshot {
  readonly schemaVersion: 1;
  readonly frames: number;
  readonly frameMs: {
    readonly p50: number;
    readonly p95: number;
    readonly p99: number;
    readonly max: number;
  };
  readonly cpuMs: { readonly sim: number; readonly renderPrep: number; readonly ui: number };
  readonly gpuMs: number | 'n/a';
  readonly drawCalls: number;
  readonly triangles: number;
  readonly geometries: number;
  readonly textures: number;
  readonly programs: number;
  readonly targetBytesEstimate: number;
  readonly jsHeapBytes: number | 'n/a';
  readonly timeDebtSec: number;
  readonly prewarmMs: number | null;
}

export function percentile(sorted: readonly number[], q: number): number {
  if (sorted.length === 0) return 0;
  const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil(q * sorted.length) - 1));
  return sorted[index] ?? 0;
}

export class FrameStats {
  private readonly frameMsRing = new Float64Array(STATS_WINDOW_FRAMES);
  private head = 0;
  private count = 0;
  private simMsSum = 0;
  private renderPrepMsSum = 0;
  private uiMsSum = 0;
  private last: FrameSample | undefined;
  prewarmMs: number | null = null;

  record(sample: FrameSample): void {
    this.frameMsRing[this.head] = sample.frameMs;
    this.head = (this.head + 1) % STATS_WINDOW_FRAMES;
    if (this.count < STATS_WINDOW_FRAMES) this.count += 1;
    this.simMsSum += sample.simMs;
    this.renderPrepMsSum += sample.renderPrepMs;
    this.uiMsSum += sample.uiMs;
    this.last = sample;
  }

  get frames(): number {
    return this.count;
  }

  framePercentiles(): { p50: number; p95: number; p99: number; max: number } {
    const values = [...this.frameMsRing.slice(0, this.count)].sort((a, b) => a - b);
    return {
      p50: percentile(values, 0.5),
      p95: percentile(values, 0.95),
      p99: percentile(values, 0.99),
      max: values[values.length - 1] ?? 0,
    };
  }

  snapshot(extra: {
    geometries: number;
    textures: number;
    programs: number;
    targetBytesEstimate: number;
    jsHeapBytes: number | 'n/a';
    timeDebtSec: number;
  }): StatsSnapshot {
    const n = Math.max(1, this.count);
    return {
      schemaVersion: 1,
      frames: this.count,
      frameMs: this.framePercentiles(),
      cpuMs: {
        sim: this.simMsSum / n,
        renderPrep: this.renderPrepMsSum / n,
        ui: this.uiMsSum / n,
      },
      gpuMs: this.last?.gpuMs ?? 'n/a',
      drawCalls: this.last?.drawCalls ?? 0,
      triangles: this.last?.triangles ?? 0,
      geometries: extra.geometries,
      textures: extra.textures,
      programs: extra.programs,
      targetBytesEstimate: extra.targetBytesEstimate,
      jsHeapBytes: extra.jsHeapBytes,
      timeDebtSec: extra.timeDebtSec,
      prewarmMs: this.prewarmMs,
    };
  }
}

/** `stats.json` séma-ellenőrzés (a harness ezt menti bizonyítéknak). */
export function validateStatsSnapshot(value: unknown): string[] {
  const issues: string[] = [];
  if (typeof value !== 'object' || value === null) return ['nem objektum'];
  const v = value as Record<string, unknown>;
  if (v['schemaVersion'] !== 1) issues.push('schemaVersion !== 1');
  for (const key of ['frames', 'drawCalls', 'triangles', 'geometries', 'textures', 'programs']) {
    if (typeof v[key] !== 'number' || !Number.isFinite(v[key]))
      issues.push(`${key}: véges szám kell`);
  }
  const frameMs = v['frameMs'] as Record<string, unknown> | undefined;
  if (frameMs === undefined || typeof frameMs !== 'object') {
    issues.push('frameMs hiányzik');
  } else {
    for (const key of ['p50', 'p95', 'p99', 'max']) {
      if (typeof frameMs[key] !== 'number' || !Number.isFinite(frameMs[key])) {
        issues.push(`frameMs.${key}: véges szám kell`);
      }
    }
  }
  if (!(typeof v['gpuMs'] === 'number' || v['gpuMs'] === 'n/a')) {
    issues.push('gpuMs: szám vagy "n/a" kell (becslés tilos)');
  }
  return issues;
}
