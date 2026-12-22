/**
 * Késleltetés-mérés modellje (W07 4.8, T-W07-09).
 * Mérőpontok: esemény időbélyege -> tick, amelyben a parancs érvényesül
 * -> tick, amelyben a járműállapot először változik -> képkocka
 * megjelenítése. Itt a lépésszintű rész bizonyítható CI-ben
 * (él -> első szimulációs válasz <= 1 lépés); a képkocka-rész és a
 * D-REF eloszlás a tulaj gépe (QG-HAND-04 HOLD addig).
 */

export interface LatencySample {
  /** Eseményidő a szimuláció kezdetéhez képest, s. */
  readonly eventTimeSec: number;
  /** Tick, amelyben a parancs érvényesül. */
  readonly appliedTick: number;
  /** Tick, amelyben a járműállapot először változik (kerékszög-küszöb). */
  readonly responseTick: number;
}

export interface LatencyStats {
  readonly count: number;
  readonly meanMs: number;
  readonly p50Ms: number;
  readonly p95Ms: number;
  readonly maxMs: number;
  /** Hány minta fért bele 1 lépés + 1 képkocka keretbe. */
  readonly withinBudgetCount: number;
  readonly budgetMs: number;
}

function percentile(sorted: readonly number[], q: number): number {
  if (sorted.length === 0) return 0;
  const index = Math.min(sorted.length - 1, Math.floor(q * sorted.length));
  return sorted[index] as number;
}

/**
 * Lépésszintű késleltetés: az eseménytől a válasz-tick kezdetéig.
 * Keret: 1 szimulációs lépés + 1 képkocka (60 FPS-nél <= 25 ms).
 */
export function latencyStats(
  samples: readonly LatencySample[],
  stepDtSec: number,
  frameDtSec: number,
): LatencyStats {
  const budgetMs = (stepDtSec + frameDtSec) * 1000;
  const latenciesMs = samples
    .map((s) => Math.max(0, (s.responseTick * stepDtSec - s.eventTimeSec) * 1000))
    .sort((a, b) => a - b);
  const count = latenciesMs.length;
  const meanMs = count === 0 ? 0 : latenciesMs.reduce((sum, v) => sum + v, 0) / count;
  return {
    count,
    meanMs,
    p50Ms: percentile(latenciesMs, 0.5),
    p95Ms: percentile(latenciesMs, 0.95),
    maxMs: count === 0 ? 0 : (latenciesMs[count - 1] as number),
    withinBudgetCount: latenciesMs.filter((v) => v <= budgetMs).length,
    budgetMs,
  };
}

/**
 * Esemény -> érvényesülő tick a tick-bélyegzés szabályával: az eseményt
 * tartalmazó lépés a következő lépés elején érvényesül, tehát a válasz
 * legfeljebb 1 lépésnyire van az eseménytől (képkocka-maradék nélkül).
 */
export function appliedTickForEvent(eventTimeSec: number, stepDtSec: number): number {
  return Math.max(0, Math.floor(eventTimeSec / stepDtSec)) + 1;
}
