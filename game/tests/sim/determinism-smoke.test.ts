import { describe, expect, it } from 'vitest';
import { Prng } from '../../src/core/prng.js';
import { SIM_DT_SECONDS, SIM_STEP_HZ } from '../../src/sim/index.js';

// W01 sim-fustteszt: a determinizmus alapja (seedelt PRNG, fix lepes).
// Valodi szcenario-tesztek W02/W06-tol (QG-SIM-01).
describe('sim determinizmus-vaz', () => {
  it('fix 120 Hz lepes', () => {
    expect(SIM_STEP_HZ).toBe(120);
    expect(SIM_DT_SECONDS).toBeCloseTo(1 / 120, 12);
  });
  it('azonos seed 10000 lepes utan azonos allapot-hash', () => {
    const run = (): number => {
      const p = new Prng(20261222);
      let hash = 0;
      for (let tick = 0; tick < 10_000; tick++) {
        hash = Math.imul(hash ^ Math.floor(p.next() * 1e9), 2654435761) >>> 0;
      }
      return hash;
    };
    expect(run()).toBe(run());
  });
});
