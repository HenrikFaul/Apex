/**
 * sim/race: versenybíró, rajt, körök, rangsor, futam-harness (W09).
 * Determinisztikus, megjelenítés-független; a render/HUD csak olvassa.
 */

export * from './types';
export * from './rules';
export { RaceDirector } from './director';
export { RaceHarness } from './harness';
export type { RaceEntryConfig, RaceHarnessConfig, RaceHarnessResult } from './harness';
export * from './pit';
export * from './pit-data';
export * from './drs';
