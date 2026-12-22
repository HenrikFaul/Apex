/**
 * APEX kamera-rendszer (W08) — nyilvános felület.
 * Csak olvassa a sim pillanatképet, soha nem írja; a sim-ből
 * kizárólag típusokat importál. A bekötés a kompozíciós gyökér
 * (`game`) feladata: nézet töltése, ütközők építése W05 proxykból,
 * póz átadása a renderernek (réteg-maszkkal), elhalványítás-overlay.
 */
export * from './types';
export * from './layers';
export * from './settings';
export * from './motion';
export * from './sweep';
export * from './fallback';
export * from './invariant';
export * from './rigs';
export * from './free-camera';
export * from './validate';
export * from './manager';
export * from './measure';
