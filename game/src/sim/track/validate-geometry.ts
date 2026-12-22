/**
 * Geometriai palya-validacio (W05 4.2, 4.3): sugar, emelkedo, gorbulet,
 * onmetszes, parhuzamos szakaszok. A szabalyok nevezett fuggvenyek;
 * a validate.ts aggregalja oket a tobbi szaballyal.
 */

import { BakedTrack, F } from './bake';
import { sInRange } from './types';
import type { TrackData, ValidationIssue } from './types';
import { RULES, validationIssue } from './validate-rules';

export function validateMinRadius(track: TrackData, baked: BakedTrack): ValidationIssue[] {
  let worstK = 0;
  let worstS = 0;
  for (let i = 0; i < baked.count; i++) {
    const k = Math.abs(baked.at(i, F.curvature));
    if (k > worstK) {
      worstK = k;
      worstS = i * baked.stepM;
    }
  }
  const radius = worstK > 0 ? 1 / worstK : Infinity;
  if (radius >= RULES.minRadiusM) return [];
  return [
    validationIssue(
      track,
      'min-radius',
      worstS,
      'A legkisebb kanyarsugar a megengedett alatt van.',
      radius,
      `>= ${RULES.minRadiusM} m`,
    ),
  ];
}

export function validateGradient(track: TrackData, baked: BakedTrack): ValidationIssue[] {
  let worst = 0;
  let worstS = 0;
  for (let i = 0; i < baked.count; i++) {
    const grade = Math.abs(baked.at(i, F.grade));
    if (grade > worst) {
      worst = grade;
      worstS = i * baked.stepM;
    }
  }
  if (worst <= RULES.maxGrade) return [];
  return [
    validationIssue(
      track,
      'gradient',
      worstS,
      'A legnagyobb emelkedo tul meredek.',
      worst,
      `<= ${RULES.maxGrade}`,
    ),
  ];
}

export function validateCurvatureJump(track: TrackData, baked: BakedTrack): ValidationIssue[] {
  let worst = 0;
  let worstS = 0;
  for (let i = 0; i < baked.count; i++) {
    const jump = Math.abs(baked.at(i + 1, F.curvature) - baked.at(i, F.curvature));
    if (jump > worst) {
      worst = jump;
      worstS = i * baked.stepM;
    }
  }
  if (worst <= RULES.maxCurvatureJumpPerM) return [];
  return [
    validationIssue(
      track,
      'curvature-jump',
      worstS,
      'A gorbulet ugrasa a kuszob folott van (tores a nyomvonalban).',
      worst,
      `<= ${RULES.maxCurvatureJumpPerM} 1/m mintankent`,
    ),
  ];
}

export function validateNominalLength(track: TrackData, baked: BakedTrack): ValidationIssue[] {
  const nominal = track.meta.nominalLengthM;
  const deviation = Math.abs(baked.lengthM - nominal) / nominal;
  if (deviation <= RULES.nominalLengthTolerance) return [];
  return [
    validationIssue(
      track,
      'nominal-length',
      null,
      'A szamolt hossz elter a nevlegestol (lepték-bizonytalan).',
      baked.lengthM,
      `${nominal} m +-2%`,
    ),
  ];
}

/** AABB eloszures: tavoli szakaszparok nem metszhetik egymast. */
function aabbSeparated(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  cx: number,
  cz: number,
  dx: number,
  dz: number,
): boolean {
  return (
    Math.max(ax, bx) < Math.min(cx, dx) - 0.05 ||
    Math.max(cx, dx) < Math.min(ax, bx) - 0.05 ||
    Math.max(az, bz) < Math.min(cz, dz) - 0.05 ||
    Math.max(cz, dz) < Math.min(az, bz) - 0.05
  );
}

function segmentsIntersect2d(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  cx: number,
  cz: number,
  dx: number,
  dz: number,
): boolean {
  if (aabbSeparated(ax, az, bx, bz, cx, cz, dx, dz)) return false;
  const d1 = orient(cx, cz, dx, dz, ax, az);
  const d2 = orient(cx, cz, dx, dz, bx, bz);
  const d3 = orient(ax, az, bx, bz, cx, cz);
  const d4 = orient(ax, az, bx, bz, dx, dz);
  // Vegpontban erintkezes is metszes (keresztezodes mintaponton is lehet);
  // a lebegopontos bizonytalansag miatt 5 cm-en beluli kozelseg is annak szamit.
  if (d1 * d2 > 0 || d3 * d4 > 0) {
    return (
      pointSegmentDistance(ax, az, cx, cz, dx, dz) < 0.05 ||
      pointSegmentDistance(bx, bz, cx, cz, dx, dz) < 0.05 ||
      pointSegmentDistance(cx, cz, ax, az, bx, bz) < 0.05 ||
      pointSegmentDistance(dx, dz, ax, az, bx, bz) < 0.05
    );
  }
  return (
    Math.max(ax, bx) >= Math.min(cx, dx) &&
    Math.max(cx, dx) >= Math.min(ax, bx) &&
    Math.max(az, bz) >= Math.min(cz, dz) &&
    Math.max(cz, dz) >= Math.min(az, bz)
  );
}

function pointSegmentDistance(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const abx = bx - ax;
  const abz = bz - az;
  const lenSq = abx * abx + abz * abz;
  let t = lenSq > 0 ? ((px - ax) * abx + (pz - az) * abz) / lenSq : 0;
  t = Math.min(1, Math.max(0, t));
  return Math.hypot(px - (ax + abx * t), pz - (az + abz * t));
}

function orient(ax: number, az: number, bx: number, bz: number, cx: number, cz: number): number {
  return (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
}

function crossingDeclared(track: TrackData, lengthM: number, sA: number, sB: number): boolean {
  return track.crossings.some(
    (c) =>
      c.levelDifferenceM >= RULES.minCrossingLevelM &&
      ((sInRange(sA, c.sRangeAM[0], c.sRangeAM[1], lengthM) &&
        sInRange(sB, c.sRangeBM[0], c.sRangeBM[1], lengthM)) ||
        (sInRange(sA, c.sRangeBM[0], c.sRangeBM[1], lengthM) &&
          sInRange(sB, c.sRangeAM[0], c.sRangeAM[1], lengthM))),
  );
}

/**
 * Onmetszes: 2D metszes csak bejelentett keresztezodesnel engedelyezett,
 * legalabb 5 m szintkulonbseggel (W05 4.2).
 */
export function validateSelfIntersection(track: TrackData, baked: BakedTrack): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const stride = 2;
  const segCount = Math.floor(baked.count / stride);
  for (let i = 0; i < segCount && issues.length < 8; i++) {
    for (let j = i + 2; j < segCount && issues.length < 8; j++) {
      if (i === 0 && j === segCount - 1) continue;
      const a = i * stride;
      const b = j * stride;
      const hit = segmentsIntersect2d(
        baked.at(a, F.posX),
        baked.at(a, F.posZ),
        baked.at(a + stride, F.posX),
        baked.at(a + stride, F.posZ),
        baked.at(b, F.posX),
        baked.at(b, F.posZ),
        baked.at(b + stride, F.posX),
        baked.at(b + stride, F.posZ),
      );
      if (!hit) continue;
      const sA = a * baked.stepM;
      const sB = b * baked.stepM;
      const levelDiff = Math.abs(baked.at(a, F.posY) - baked.at(b, F.posY));
      if (crossingDeclared(track, baked.lengthM, sA, sB) && levelDiff >= RULES.minCrossingLevelM) {
        continue;
      }
      issues.push(
        validationIssue(
          track,
          'self-intersection',
          sA,
          `Be nem jelentett onmetszes s=${sB.toFixed(0)} m kornyekevel.`,
          levelDiff,
          `bejelentett keresztezodes, >= ${RULES.minCrossingLevelM} m szintkulonbseg`,
        ),
      );
    }
  }
  return issues;
}

/** Parhuzamos szakaszok: tavolsag > a szelessegek osszege + 4 m (W05 4.3). */
export function validateParallelSpacing(track: TrackData, baked: BakedTrack): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const stride = 4;
  const length = baked.lengthM;
  for (let i = 0; i < baked.count && issues.length < 8; i += stride) {
    for (let j = i + stride; j < baked.count && issues.length < 8; j += stride) {
      const sGap = (j - i) * baked.stepM;
      if (sGap < 60 || sGap > length - 60) continue;
      const dx = baked.at(i, F.posX) - baked.at(j, F.posX);
      const dz = baked.at(i, F.posZ) - baked.at(j, F.posZ);
      const dist = Math.hypot(dx, dz);
      const widthSum =
        baked.at(i, F.widthLeft) +
        baked.at(i, F.widthRight) +
        baked.at(j, F.widthLeft) +
        baked.at(j, F.widthRight);
      if (dist > widthSum + 4) continue;
      const sA = i * baked.stepM;
      const sB = j * baked.stepM;
      if (crossingDeclared(track, length, sA, sB)) continue;
      issues.push(
        validationIssue(
          track,
          'parallel-spacing',
          sA,
          `Tul kozeli parhuzamos szakasz s=${sB.toFixed(0)} m-nel.`,
          dist,
          `> ${(widthSum + 4).toFixed(1)} m`,
        ),
      );
    }
  }
  return issues;
}

export function validatePitLane(track: TrackData, baked: BakedTrack): ValidationIssue[] {
  const pit = track.pitLane;
  if (!pit) return [];
  const issues: ValidationIssue[] = [];
  const openings = track.boundaries
    .filter((b) => b.side === pit.side)
    .flatMap((b) => b.openings ?? []);
  const check = (s: number, purpose: string): void => {
    const ok = openings.some(
      (o) => o.purpose === purpose && sInRange(s, o.sStartM, o.sEndM, baked.lengthM),
    );
    if (!ok) {
      issues.push(
        validationIssue(
          track,
          'pit-opening',
          s,
          `A boxutca ${purpose} nem bejelentett nyilasra esik.`,
          s,
          purpose,
        ),
      );
    }
  };
  check(pit.entrySM, 'pit-entry');
  check(pit.exitSM, 'pit-exit');
  if (pit.speedLimitMps <= 0) {
    issues.push(
      validationIssue(
        track,
        'pit-speed',
        pit.entrySM,
        'A boxutca sebessegkorlatja nem pozitiv.',
        pit.speedLimitMps,
        '> 0 m/s',
      ),
    );
  }
  return issues;
}

export function validateCrossings(track: TrackData, baked: BakedTrack): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  for (const crossing of track.crossings) {
    if (crossing.levelDifferenceM < RULES.minCrossingLevelM) {
      issues.push(
        validationIssue(
          track,
          'crossing-level',
          crossing.sRangeAM[0],
          `A(z) ${crossing.id} keresztezodes szintkulonbsege tul kicsi.`,
          crossing.levelDifferenceM,
          `>= ${RULES.minCrossingLevelM} m`,
        ),
      );
    }
    for (const range of [crossing.sRangeAM, crossing.sRangeBM]) {
      if (range[0] < 0 || range[1] > baked.lengthM) {
        issues.push(
          validationIssue(
            track,
            'crossing-range',
            range[0],
            'Keresztezodes s tartomanya palyan kivul.',
            range[1],
            `0..${baked.lengthM.toFixed(0)} m`,
          ),
        );
      }
    }
  }
  return issues;
}

export function validateOccupancySpec(track: TrackData): ValidationIssue[] {
  if (track.occupancy.safetyMarginM >= RULES.minSafetyMarginM) return [];
  return [
    validationIssue(
      track,
      'safety-margin',
      null,
      'A biztonsagi sav keskenyebb a minimumnal.',
      track.occupancy.safetyMarginM,
      `>= ${RULES.minSafetyMarginM} m`,
    ),
  ];
}

export function validateBoundaries(track: TrackData): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  for (const boundary of track.boundaries) {
    if (boundary.points.length < 2) {
      issues.push(
        validationIssue(
          track,
          'boundary',
          null,
          `A(z) ${boundary.id} fal polilinje tul rovid.`,
          boundary.points.length,
          '>= 2 pont',
        ),
      );
    }
    if (boundary.restitution < 0 || boundary.restitution > 1 || boundary.friction < 0) {
      issues.push(
        validationIssue(
          track,
          'boundary',
          null,
          `A(z) ${boundary.id} fal fizikai parametere ervenytelen.`,
          boundary.restitution,
          'restitution 0..1, friction >= 0',
        ),
      );
    }
    if (boundary.heightM <= 0) {
      issues.push(
        validationIssue(
          track,
          'boundary',
          null,
          `A(z) ${boundary.id} fal magassaga nem pozitiv.`,
          boundary.heightM,
          '> 0 m',
        ),
      );
    }
  }
  return issues;
}
