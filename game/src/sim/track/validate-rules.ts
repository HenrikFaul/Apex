/**
 * Validacios kuszobok es hibagyarto (W05 4.1, 4.3, 4.7). Kulon modul,
 * hogy a validate es a validate-geometry ne importalja egymast korkorosen.
 */

import type { TrackData, ValidationIssue } from './types';

export const RULES = {
  minRadiusM: 12,
  minTotalWidthM: 8,
  maxTotalWidthM: 20,
  maxGrade: 0.12,
  minGateGapM: 100,
  maxGateGapM: 400,
  minGridSlots: 24,
  minGridRowGapM: 8,
  minCrossingLevelM: 5,
  minSafetyMarginM: 2.0,
  maxCurvatureJumpPerM: 0.02,
  nominalLengthTolerance: 0.02,
} as const;

export function validationIssue(
  track: TrackData,
  rule: string,
  sM: number | null,
  message: string,
  measured: number | null,
  expected: string,
): ValidationIssue {
  return { rule, trackId: track.meta.id, sM, message, measured, expected };
}
