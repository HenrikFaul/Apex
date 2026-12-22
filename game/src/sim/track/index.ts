/**
 * sim/track: palyaadat, sutes, lekerdezesek, validatorok (W05).
 * Determinisztikus, megjelenites-fuggetlen; a render csak olvassa.
 */

export * from './types';
export { CenterlineCurve, blankPoint } from './curve';
export type { CurvePoint } from './curve';
export { BakedTrack, F, FIELD_COUNT, SAMPLE_STEP_M, bakeTrack } from './bake';
export { TrackQuery, kerbProfile } from './query';
export { WallIndex, WALL_GRID_CELL_M, segmentDistance } from './walls';
export {
  RULES,
  validateBoundaries,
  validateClosedLoop,
  validateCrossings,
  validateCurvatureJump,
  validateGates,
  validateGradient,
  validateGrid,
  validateMinRadius,
  validateNominalLength,
  validateOccupancySpec,
  validateParallelSpacing,
  validatePitLane,
  validateSelfIntersection,
  validateTrack,
  validateWidths,
  windingOf,
} from './validate';
export {
  MIN_OVER_TRACK_CLEARANCE_M,
  bakeOccupancyGrid,
  envItemAt,
  occupancyCellKey,
  occupiedExtentAt,
  rectFootprint,
  validateEnvItem,
  validateEnvItems,
} from './zone';
export type { EnvItem, ZoneViolation } from './zone';
export { computeSpeedProfile, generateRacingLine, lineCurvature } from './racing-line';
export type { RacingLineResult, VehicleClassLimits } from './racing-line';
