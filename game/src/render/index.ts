/**
 * APEX render (W03 renderer-alap) — nyilvános felület.
 * Csak olvassa a sim pillanatképet, soha nem írja; a sim-ből kizárólag
 * típusokat importál. three.js-t csak a render és a game réteg importálhat
 * (gépi ellenőrzés: tools/check-deps.mjs).
 */
export * from './types';
export * from './resolution';
export * from './frame-graph';
export * from './nan-guard';
export * from './golden';
export * from './renderer';
export * from './calibration';
export * from './render-world';
