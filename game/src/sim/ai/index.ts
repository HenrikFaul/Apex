/**
 * sim/ai: AI-vezető ugyanazzal a járműmodellel és segédréteggel, mint a
 * játékos (W09). Nincs rejtett tapadás, nincs gumiszalag: a nehézség a
 * célsebesség-profilt skálázza.
 */

export * from './params';
export { AiDriver, wrapS } from './driver';
export type { AiBehavior, AiDebugState, AiRaceContext, AiSelfState, NearbyCar } from './driver';
export {
  PROFILE_ENVELOPE_USE,
  buildSpeedProfile,
  envelopeFromVehicle,
  predictedSectorSec,
  trackBoundsAt,
} from './speed-profile';
export type { PerformanceEnvelope, SpeedProfile } from './speed-profile';
export * from './tactics';
export * from './congestion';
export * from './defend';
export * from './mistakes';
export * from './strategy';
export * from './driver-hook';
export * from './planner';
