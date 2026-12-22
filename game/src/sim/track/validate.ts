/**
 * Szemantikus palya-validacio (W05 4.1, 4.3, 4.7). Minden szabaly
 * kulon, nevezett, onalloan tesztelheto fuggveny; a hibauzenet megadja
 * a palya azonositojat, az s erteket es a mert/elvart mennyiseget.
 * Hibas adatot nem javitunk csendben: a validalo csak jelent.
 */

import { BakedTrack, F, bakeTrack } from './bake';
import {
  validateCurvatureJump,
  validateGradient,
  validateMinRadius,
  validateNominalLength,
  validateBoundaries,
  validateCrossings,
  validateOccupancySpec,
  validateParallelSpacing,
  validatePitLane,
  validateSelfIntersection,
} from './validate-geometry';
import { RULES, validationIssue } from './validate-rules';

export { RULES } from './validate-rules';
import type { TrackData, ValidationIssue } from './types';

/** Koruljarasi irany felulrol nezve (x kelet, z del): pozitiv terulet = ora jarasa. */
export function windingOf(track: TrackData): 'clockwise' | 'counterclockwise' {
  const pts = track.centerline.controlPoints;
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i] as (typeof pts)[number];
    const b = pts[(i + 1) % pts.length] as (typeof pts)[number];
    area += a.x * b.z - b.x * a.z;
  }
  return area > 0 ? 'clockwise' : 'counterclockwise';
}

export function validateClosedLoop(track: TrackData): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const pts = track.centerline.controlPoints;
  if (pts.length < 8) {
    issues.push(
      validationIssue(
        track,
        'closed-loop',
        null,
        'Tul keves kontrollpont zart hurokhoz.',
        pts.length,
        '>= 8',
      ),
    );
    return issues;
  }
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i] as (typeof pts)[number];
    const b = pts[(i + 1) % pts.length] as (typeof pts)[number];
    const dist = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
    if (dist < 4) {
      issues.push(
        validationIssue(
          track,
          'closed-loop',
          null,
          `Kontrollpont ${i} tul kozel a kovetkezohoz.`,
          dist,
          '>= 4 m',
        ),
      );
    }
    if (!Number.isFinite(a.x + a.y + a.z)) {
      issues.push(
        validationIssue(track, 'closed-loop', null, `Kontrollpont ${i} nem veges.`, null, 'veges'),
      );
    }
  }
  if (windingOf(track) !== track.meta.direction) {
    issues.push(
      validationIssue(
        track,
        'winding-direction',
        null,
        `A koruljaras ${windingOf(track)}, a meta ${track.meta.direction}-t mond.`,
        null,
        track.meta.direction,
      ),
    );
  }
  return issues;
}

export function validateWidths(track: TrackData): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  track.centerline.controlPoints.forEach((p, i) => {
    const total = p.widthLeftM + p.widthRightM;
    if (total < RULES.minTotalWidthM || total > RULES.maxTotalWidthM) {
      issues.push(
        validationIssue(
          track,
          'width',
          null,
          `Kontrollpont ${i} teljes szelessege kivul esik a savon.`,
          total,
          `${RULES.minTotalWidthM}..${RULES.maxTotalWidthM} m`,
        ),
      );
    }
    if (p.widthLeftM <= 0 || p.widthRightM <= 0) {
      issues.push(
        validationIssue(
          track,
          'width',
          null,
          `Kontrollpont ${i} oldalszelessege nem pozitiv.`,
          total,
          '> 0 m',
        ),
      );
    }
  });
  return issues;
}

export function validateGates(track: TrackData, baked: BakedTrack): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const gates = track.timing.gates;
  if (gates.length < 2 || (gates[0] as (typeof gates)[number]).sM !== 0) {
    issues.push(
      validationIssue(
        track,
        'gate-order',
        0,
        'Az elso kapu a celvonal (s = 0) kell legyen.',
        gates.length,
        's = 0',
      ),
    );
    return issues;
  }
  for (let i = 0; i < gates.length; i++) {
    const current = gates[i] as (typeof gates)[number];
    const following = gates[(i + 1) % gates.length] as (typeof gates)[number];
    const gap =
      i + 1 < gates.length ? following.sM - current.sM : baked.lengthM - current.sM + following.sM;
    if (i + 1 < gates.length && gap <= 0) {
      issues.push(
        validationIssue(
          track,
          'gate-order',
          current.sM,
          'A kapuk sorrendje nem szigoruan novekvo.',
          gap,
          '> 0 m',
        ),
      );
    } else if (gap < RULES.minGateGapM || gap > RULES.maxGateGapM) {
      issues.push(
        validationIssue(
          track,
          'gate-spacing',
          current.sM,
          'Ket szomszedos kapu tavolsaga kivul esik a savon.',
          gap,
          `${RULES.minGateGapM}..${RULES.maxGateGapM} m`,
        ),
      );
    }
  }
  issues.push(...validateSectorBoundaries(track));
  return issues;
}

function validateSectorBoundaries(track: TrackData): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  for (const sectorS of track.timing.sectorBoundariesSM) {
    if (!track.timing.gates.some((g) => Math.abs(g.sM - sectorS) <= 0.5)) {
      issues.push(
        validationIssue(
          track,
          'sector-boundary',
          sectorS,
          'A szektorhatar nem esik kapura.',
          sectorS,
          'kapu s erteke',
        ),
      );
    }
  }
  return issues;
}

export function validateGrid(track: TrackData, baked: BakedTrack): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const grid = track.grid;
  if (grid.length < RULES.minGridSlots) {
    issues.push(
      validationIssue(
        track,
        'grid-count',
        null,
        'Tul keves rajthely.',
        grid.length,
        `>= ${RULES.minGridSlots}`,
      ),
    );
  }
  const length = baked.lengthM;
  const rows = new Map<number, number>();
  for (const slot of grid) {
    const behind = ((-slot.sM % length) + length) % length;
    if (behind === 0 || behind > 400) {
      issues.push(
        validationIssue(
          track,
          'grid-position',
          slot.sM,
          'Rajthely nem a celvonal mogott van.',
          behind,
          '1..400 m mogotte',
        ),
      );
    }
    const widthLeft = baked.sampleField(slot.sM, F.widthLeft);
    const widthRight = baked.sampleField(slot.sM, F.widthRight);
    if (slot.lateralM > widthLeft - 1 || slot.lateralM < -widthRight + 1) {
      issues.push(
        validationIssue(
          track,
          'grid-position',
          slot.sM,
          'Rajthely a palyan kivul van.',
          slot.lateralM,
          'palyan belul',
        ),
      );
    }
    const rowKey = Math.round(behind * 10) / 10;
    rows.set(rowKey, (rows.get(rowKey) ?? 0) + 1);
  }
  issues.push(...validateGridRowSpacing(track, rows));
  return issues;
}

function validateGridRowSpacing(
  track: TrackData,
  rows: ReadonlyMap<number, number>,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const rowDistances = [...rows.keys()].sort((a, b) => a - b);
  for (let i = 1; i < rowDistances.length; i++) {
    const gap = (rowDistances[i] as number) - (rowDistances[i - 1] as number);
    if (gap < RULES.minGridRowGapM) {
      issues.push(
        validationIssue(
          track,
          'grid-spacing',
          null,
          'Rajtsorok hossziranyu tavolsaga tul kicsi.',
          gap,
          `>= ${RULES.minGridRowGapM} m`,
        ),
      );
    }
  }
  return issues;
}

export {
  validateCurvatureJump,
  validateGradient,
  validateMinRadius,
  validateNominalLength,
  validateBoundaries,
  validateCrossings,
  validateOccupancySpec,
  validateParallelSpacing,
  validatePitLane,
  validateSelfIntersection,
} from './validate-geometry';

/** Teljes szemantikus validacio; ures tomb = PASS. */
export function validateTrack(track: TrackData, baked?: BakedTrack): ValidationIssue[] {
  const issues = [
    ...validateClosedLoop(track),
    ...validateWidths(track),
    ...validateOccupancySpec(track),
    ...validateBoundaries(track),
  ];
  if (track.centerline.controlPoints.length < 4) return issues;
  const b = baked ?? bakeTrack(track);
  issues.push(
    ...validateMinRadius(track, b),
    ...validateGradient(track, b),
    ...validateCurvatureJump(track, b),
    ...validateNominalLength(track, b),
    ...validateSelfIntersection(track, b),
    ...validateParallelSpacing(track, b),
    ...validateGates(track, b),
    ...validateGrid(track, b),
    ...validatePitLane(track, b),
    ...validateCrossings(track, b),
  );
  return issues;
}
