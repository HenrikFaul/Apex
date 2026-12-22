/**
 * APEX core (W02 motor-mag) — nyilvános felület.
 * Függőségi szabály: core ← sim ← game; a core nem ismer megjelenítést,
 * DOM-ot és fali órát.
 */
export * from './result';
export * from './hash';
export * from './prng';
export * from './disposable';
export * from './fixed-loop';
export * from './math';
export * from './interpolation';
export * from './event-bus';
export * from './state-machine';
export * from './config';
export * from './telemetry';
export * from './scheduler';
export * from './command-queue';
export * from './logger';
