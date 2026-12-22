/**
 * Determinisztikus szimulacio gyokere (W02+ tolti fel tartalommal).
 * Szabaly: nem importal three.js-t, DOM-ot, render/ui/audio reteget
 * (gepi ellenorzes: eslint + tools/check-deps.mjs).
 * A megjelenites csak pillanatkepet olvas, soha nem irja a sim allapotat.
 *
 * A lepeskoz egyetlen forrasa a core/fixed-loop (S-05); itt csak
 * ujraexportaljuk, hogy a sim retegen belul is egy nev legyen ra.
 */
import { SIM_STEP_HZ, SIM_STEP_SEC } from '../core/fixed-loop';

export { SIM_STEP_HZ, SIM_STEP_SEC };
/** @deprecated Hasznald a SIM_STEP_SEC nevet (egyetlen forras: core/fixed-loop). */
export const SIM_DT_SECONDS = SIM_STEP_SEC;

export interface SimSnapshot {
  readonly tick: number;
  readonly timeSeconds: number;
}
