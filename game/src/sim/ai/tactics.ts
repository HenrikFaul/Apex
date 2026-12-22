/**
 * AI v2 taktika (W10 4.8, T-W10-08): előzés-tervező három jelölt ívvel,
 * egymás melletti térhagyás, egylépéses védekezés, kék zászló és
 * torlódás-kezelés szűk/technikai szakaszokon.
 *
 * Információs határ (W10 6): a tervező a többi autóról kizárólag
 * helyzetet (s, oldaleltolás) és sebességet kap; saját állapotot csak a
 * műszerfal-interfészen át (mistakes.ts OwnDashboard). Nincs
 * játékos-jelölés, nincs gumiszalag, nincs rejtett előny: a kimenet
 * ív-eltolás és sebességplafon, amelyet a meglévő vezető ugyanúgy
 * hajt végre, mint a játékos parancsát.
 *
 * A pályát mintavevő interfész (TrackSampler) írja le, így a tervező
 * szintetikus pályán is egységtesztelhető, és nem függ a sütött
 * pályaformátumtól.
 */

import {
  DEFAULT_TACTICS_PARAMS,
  type LineCandidate,
  type TacticalLine,
  type TacticsOther,
  type TacticsParams,
  type TacticsSelf,
  type TrackSampler,
} from './tactics-types';
import { clamp } from './types';

export * from './congestion';
export * from './defend';
export * from './tactics-types';

const LATERAL_RATE_MPS = 1.6; // megegyezik a vezető eltolás-simításával
const FORECAST_DECEL_MPS2 = 9; // előrejelzésben feltételezett fékképesség

/**
 * Oldaljelölt eltolása az ideális ívtől. Ha van autó előttünk, az
 * eltolás hozzá igazodik: a cél-oldalpozíció az előzendő autó
 * középpontjától legalább fél-fél autószélesség + 1,9 m élrésre van,
 * így az ő egyéni íveltérése (lineBias) nem csökkenti a térhagyást
 * autószélesség alá az egymás mellett haladáskor. Autó nélkül a
 * szokásos rögzített mérték az alsó korlát.
 */
function lineOffsetM(
  line: TacticalLine,
  self: TacticsSelf,
  others: readonly TacticsOther[],
  sampler: TrackSampler,
  params: TacticsParams,
): number {
  if (line === 'ideal') return 0;
  const magnitude = self.carWidthM + params.sideOffsetExtraM;
  let reference: TacticsOther | null = null;
  for (const other of others) {
    if (other.dsSignedM <= 0 || other.dsSignedM > 70) continue;
    if (reference === null || other.dsSignedM < reference.dsSignedM) reference = other;
  }
  if (reference === null) return line === 'left' ? magnitude : -magnitude;
  const separationM = (self.carWidthM + reference.widthM) / 2 + 1.9;
  const referenceOffsetM = reference.lateralM - sampler.idealOffsetAt(self.sM);
  return line === 'left'
    ? Math.max(magnitude, referenceOffsetM + separationM)
    : Math.min(-magnitude, referenceOffsetM - separationM);
}

interface TrafficScan {
  allowedMps: number;
  conflict: boolean;
  risk01: number;
  blockedByCarId: number | null;
}

/** Egy előrejelzési lépés forgalmi vizsgálata a jelölt ív helyzetében. */
function scanTraffic(
  self: TacticsSelf,
  others: readonly TacticsOther[],
  lateralM: number,
  travelledM: number,
  tSec: number,
  freeSpeedMps: number,
  params: TacticsParams,
): TrafficScan {
  const scan: TrafficScan = {
    allowedMps: freeSpeedMps,
    conflict: false,
    risk01: 0,
    blockedByCarId: null,
  };
  for (const other of others) {
    const dsM = other.dsSignedM + other.speedMps * tSec - travelledM;
    const latDiffM = Math.abs(other.lateralM - lateralM);
    const corridorM = (self.carWidthM + other.widthM) / 2 + params.sideBySideExtraM;
    if (latDiffM >= corridorM) {
      if (Math.abs(dsM) < self.carLengthM && latDiffM < corridorM + 0.6) {
        scan.risk01 = Math.max(scan.risk01, 0.45); // szűk oldaltér mellette
      }
      continue;
    }
    const overlapM = (self.carLengthM + other.lengthM) / 2 + 0.4;
    if (Math.abs(dsM) < overlapM) {
      scan.conflict = true;
      scan.blockedByCarId = other.carId;
    } else if (dsM > 0) {
      const gapM = dsM - (self.carLengthM + other.lengthM) / 2;
      const capMps =
        other.speedMps + Math.sqrt(Math.max(0, 2 * FORECAST_DECEL_MPS2 * Math.max(0, gapM - 2)));
      if (capMps < scan.allowedMps) {
        scan.allowedMps = capMps;
        scan.blockedByCarId = other.carId;
      }
      if (gapM < 6) scan.risk01 = Math.max(scan.risk01, clamp(1 - gapM / 6, 0, 1) * 0.5);
    }
  }
  return scan;
}

function wallClearanceM(
  sampler: TrackSampler,
  sM: number,
  lateralM: number,
  carWidthM: number,
): number {
  const bounds = sampler.boundsAt(sM);
  return Math.min(bounds.leftM - lateralM, lateralM - bounds.rightM) - carWidthM / 2;
}

function freeSpeedAt(
  sampler: TrackSampler,
  sM: number,
  desiredSpeedScale: number,
  offsetM: number,
): number {
  return Math.max(
    3,
    sampler.profileSpeedAt(sM) * desiredSpeedScale * (1 - 0.008 * Math.abs(offsetM)),
  );
}

function candidateResult(
  line: TacticalLine,
  offsetM: number,
  feasible: boolean,
  conflict: boolean,
  timeLossSec: number,
  risk01: number,
  minWallClearanceM: number,
  blockedByCarId: number | null,
  params: TacticsParams,
): LineCandidate {
  return {
    line,
    offsetM,
    feasible,
    costSec: timeLossSec + params.riskWeightSec * risk01 + (conflict ? 2 : 0),
    timeLossSec,
    risk01,
    conflict,
    minWallClearanceM,
    blockedByCarId,
  };
}

function stepLateralM(
  sampler: TrackSampler,
  sM: number,
  lateralM: number,
  offsetM: number,
  dt: number,
): number {
  const targetLateralM = sampler.idealOffsetAt(sM) + offsetM;
  return lateralM + clamp(targetLateralM - lateralM, -LATERAL_RATE_MPS * dt, LATERAL_RATE_MPS * dt);
}

function stepTimeLossSec(
  sampler: TrackSampler,
  sM: number,
  desiredSpeedScale: number,
  speedMps: number,
  dt: number,
): number {
  const referenceSpeedMps = Math.max(3, sampler.profileSpeedAt(sM) * desiredSpeedScale);
  return dt * clamp(1 - speedMps / referenceSpeedMps, 0, 1);
}

function wallRisk01(clearanceM: number): number {
  return clearanceM < 1.2 ? clamp(1 - clearanceM / 1.2, 0, 1) * 0.7 : 0;
}

function forecastSpeedMps(allowedMps: number, speedMps: number, dt: number): number {
  return clamp(allowedMps, speedMps - FORECAST_DECEL_MPS2 * dt, speedMps + 6 * dt);
}

function forecastCandidate(args: {
  line: TacticalLine;
  self: TacticsSelf;
  others: readonly TacticsOther[];
  sampler: TrackSampler;
  desiredSpeedScale: number;
  params: TacticsParams;
}): LineCandidate {
  const { line, self, others, sampler, params } = args;
  const offsetM = lineOffsetM(line, self, others, sampler, params);
  let sM = self.sM;
  let lateralM = self.lateralM;
  let speedMps = Math.max(0, self.speedMps);
  let timeLossSec = 0;
  let risk01 = 0;
  let feasible = true;
  let conflict = false;
  let minWallClearanceM = Infinity;
  let blockedByCarId: number | null = null;
  const dt = params.forecastStepSec;
  for (let i = 0; i < Math.max(1, Math.round(params.horizonSec / dt)); i++) {
    lateralM = stepLateralM(sampler, sM, lateralM, offsetM, dt);
    const clearanceM = wallClearanceM(sampler, sM, lateralM, self.carWidthM);
    minWallClearanceM = Math.min(minWallClearanceM, clearanceM);
    if (clearanceM < params.wallMarginM) feasible = false;
    risk01 = Math.max(risk01, wallRisk01(clearanceM));
    const freeSpeedMps = freeSpeedAt(sampler, sM, args.desiredSpeedScale, offsetM);
    const scan = scanTraffic(
      self,
      others,
      lateralM,
      sM - self.sM,
      (i + 1) * dt,
      freeSpeedMps,
      params,
    );
    if (scan.conflict) conflict = true;
    if (scan.conflict) feasible = false;
    if (scan.blockedByCarId !== null) blockedByCarId = scan.blockedByCarId;
    risk01 = Math.max(risk01, scan.risk01);
    // A sebesség nem ugorhat: a késői fékezésből adódó átfedés konfliktus.
    const nextSpeedMps = forecastSpeedMps(scan.allowedMps, speedMps, dt);
    timeLossSec += stepTimeLossSec(sampler, sM, args.desiredSpeedScale, nextSpeedMps, dt);
    speedMps = nextSpeedMps;
    sM += speedMps * dt;
  }
  return candidateResult(
    line,
    offsetM,
    feasible,
    conflict,
    timeLossSec,
    risk01,
    minWallClearanceM,
    blockedByCarId,
    params,
  );
}

/**
 * Három jelölt ív értékelése 2–3 s előrejelzéssel: megvalósíthatóság
 * (pályaszélesség, faltávolság, autószélesség + ráhagyás), konfliktus a
 * közeli autók előrejelzett helyével (állandó sebesség/oldaleltolás —
 * csak helyzetet és sebességet ismerünk róluk), költség =
 * időveszteség + kockázat.
 */
export function evaluateCandidates(
  self: TacticsSelf,
  others: readonly TacticsOther[],
  sampler: TrackSampler,
  desiredSpeedScale: number,
  params: TacticsParams = DEFAULT_TACTICS_PARAMS,
): LineCandidate[] {
  const lines: TacticalLine[] = ['ideal', 'left', 'right'];
  return lines.map((line) =>
    forecastCandidate({ line, self, others, sampler, desiredSpeedScale, params }),
  );
}
