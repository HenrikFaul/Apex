/**
 * Determinisztikus szimulacio gyokere (W02+ tolti fel tartalommal).
 * Szabaly: nem importal three.js-t, DOM-ot, render/ui/audio reteget
 * (gepi ellenorzes: eslint + tools/check-deps.mjs).
 * A megjelenites csak pillanatkepet olvas, soha nem irja a sim allapotat.
 */
export interface SimSnapshot {
  readonly tick: number;
  readonly timeSeconds: number;
}

export const SIM_STEP_HZ = 120;
export const SIM_DT_SECONDS = 1 / SIM_STEP_HZ;
