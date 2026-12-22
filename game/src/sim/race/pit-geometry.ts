/** Boxutca-geometria és pillanatkép-típusok (W10 4.7, T-W10-06). */

import { ApexError, ErrorCode } from '../../core/result';
import type { PitLane } from '../track/types';
import type { PitPhase, PitServiceBreakdown } from './pit-params';

function fail(message: string): never {
  throw new ApexError({
    code: ErrorCode.SimInvalidArgument,
    category: 'sim',
    message: `pit: ${message}`,
  });
}

/** Boxutca-geometria boxutca-lokális d koordinátákkal. */
export interface PitGeometry {
  readonly trackLengthM: number;
  readonly entrySM: number;
  /** Kijárat d-je (a bejárattól mérve) [m]. */
  readonly exitDM: number;
  readonly side: 'left' | 'right';
  readonly speedLimitMps: number;
  /** Gyorssáv-közép oldaltávolsága [m]. */
  readonly laneLateralM: number;
  /** Kijárati vonal oldaltávolsága: ezen túl a pálya oldala van [m]. */
  readonly exitLineLateralM: number;
  readonly boxes: readonly { readonly dM: number; readonly lateralM: number }[];
}

export interface PitGeometryOptions {
  readonly laneLateralM?: number;
  readonly exitLineLateralM?: number;
}

/**
 * Geometria a W05 pályaadat PitLane mezőjéből. Alapértelmezésben a
 * gyorssáv közepe 3,5 m-rel, a kijárati vonal 6,0 m-rel van a boxhelyek
 * oldaltávolságától a pálya felé (a kontrollpályákon ez a pályaszélre
 * esik); a hívó felülírhatja, ha a pályaadat pontosabbat ad.
 */
export function pitGeometryFromLane(
  lane: PitLane,
  trackLengthM: number,
  options: PitGeometryOptions = {},
): PitGeometry {
  if (!(trackLengthM > 0)) fail('trackLengthM pozitív kell legyen.');
  if (lane.boxes.length === 0) fail('legalább egy boxhely kell.');
  if (!(lane.speedLimitMps > 0)) fail('speedLimitMps pozitív kell legyen.');
  const sign = lane.side === 'left' ? 1 : -1;
  const forward = (sM: number): number =>
    (((sM - lane.entrySM) % trackLengthM) + trackLengthM) % trackLengthM;
  const boxes = lane.boxes
    .map((box) => ({ dM: forward(box.sM), lateralM: box.lateralM }))
    .sort((a, b) => a.dM - b.dM);
  const boxLateralM = (boxes[0] as { lateralM: number }).lateralM;
  const exitDM = forward(lane.exitSM);
  if (exitDM <= (boxes[boxes.length - 1] as { dM: number }).dM) {
    fail('a kijáratnak az utolsó boxhely után kell lennie.');
  }
  return {
    trackLengthM,
    entrySM: lane.entrySM,
    exitDM,
    side: lane.side,
    speedLimitMps: lane.speedLimitMps,
    laneLateralM: options.laneLateralM ?? boxLateralM - sign * 3.5,
    exitLineLateralM: options.exitLineLateralM ?? boxLateralM - sign * 6.0,
    boxes,
  };
}

/** Egy autó megfigyelése egy lépésben (pálya-s, oldaltávolság, sebesség). */
export interface PitCarObservation {
  readonly carId: number;
  readonly sM: number;
  readonly lateralM: number;
  readonly speedMps: number;
}

export type PitEventType =
  | 'ApproachStarted'
  | 'EnteredPitLane'
  | 'WaitingForBox'
  | 'BoxAvailable'
  | 'StoppingStarted'
  | 'StoppedInBox'
  | 'StopOutOfTolerance'
  | 'MissedBox'
  | 'ServiceStarted'
  | 'ServiceCompleted'
  | 'Released'
  | 'ExitedPitLane'
  | 'SpeedingPenalty'
  | 'ExitLinePenalty';

export interface PitEvent {
  readonly type: PitEventType;
  readonly carId: number;
  readonly timeSec: number;
  readonly boxIndex: number;
  /** Büntetés [s] vagy szolgáltatás-idő [s], eseménytől függően; egyébként 0. */
  readonly valueSec: number;
  readonly detail: string;
}

/** Egy autó pillanatképe a HUD/AI/mozgás felé (csak olvasásra). */
export interface PitCarSnapshot {
  readonly carId: number;
  readonly phase: PitPhase;
  /** Kijelölt boxhely indexe; -1, ha nincs kiállás-igény. */
  readonly boxIndex: number;
  /** Boxutca-lokális hosszirányú helyzet [m] (bejárat = 0). */
  readonly dM: number;
  readonly lateralM: number;
  readonly speedMps: number;
  /** A mozgás célpontja: hova tartson az autó [m, m]. */
  readonly targetDM: number;
  readonly targetLateralM: number;
  /** Igaz, ha az autónak állva kell maradnia (szolgáltatás/elengedés). */
  readonly holdStop: boolean;
  /** Szolgáltatás hátralévő ideje [s]; 0, ha nem szolgáltatásban van. */
  readonly serviceRemainingSec: number;
  /** Az aktuális szolgáltatás teljes ideje [s]. */
  readonly serviceTotalSec: number;
  /** Az aktuális/utolsó szolgáltatás bontása; null, ha még nem volt. */
  readonly serviceBreakdown: PitServiceBreakdown | null;
  /** Megállási hiba a boxhelyhez képest [m, m]; null, ha még nem állt meg. */
  readonly stopErrorLongitudinalM: number | null;
  readonly stopErrorLateralM: number | null;
  readonly penaltiesSec: number;
  readonly stopsCompleted: number;
  /** Igaz, ha az elengedés engedélyezve van (szabad sáv). */
  readonly releaseGranted: boolean;
}

export interface PitBoxSnapshot {
  readonly boxIndex: number;
  readonly dM: number;
  readonly lateralM: number;
  /** A boxot fizikailag elfoglaló autó; -1, ha szabad. */
  readonly occupantCarId: number;
  /** A boxra várakozók sora (első = soron következő). */
  readonly queueCarIds: readonly number[];
}

import type { PitParams } from './pit-params';

/** Egy autó belső állapotának nézete a tiszta segédfüggvényekhez. */
export interface PitCarStateView {
  readonly carId: number;
  readonly phase: PitPhase;
  readonly boxIndex: number;
  readonly dM: number;
  readonly lateralM: number;
  readonly speedMps: number;
  readonly inPitArea: boolean;
  readonly serviceRemainingSec: number;
  readonly serviceTotalSec: number;
  readonly serviceBreakdown: PitServiceBreakdown | null;
  readonly stopErrorLongitudinalM: number | null;
  readonly stopErrorLateralM: number | null;
  readonly penaltiesSec: number;
  readonly stopsCompleted: number;
  readonly releaseGranted: boolean;
}

/** Várakozóhely egy boxhelyhez (a gyorssáv folyosóján kívül). */
export function pitWaitingSpot(
  geometry: PitGeometry,
  params: PitParams,
  boxIndex: number,
): { dM: number; lateralM: number } {
  const box = geometry.boxes[boxIndex];
  if (box === undefined) fail(`nincs ilyen boxhely: ${boxIndex}.`);
  const sign = geometry.side === 'left' ? 1 : -1;
  return { dM: box.dM - params.waitingOffsetM, lateralM: box.lateralM - sign * 1.6 };
}

/** Mozgási célpont az autó állapota szerint. */
export function pitTargetFor(
  geometry: PitGeometry,
  params: PitParams,
  car: PitCarStateView,
  isQueueHead: boolean,
): { dM: number; lateralM: number } {
  const lane = geometry.laneLateralM;
  if (car.boxIndex < 0) return { dM: geometry.exitDM, lateralM: lane };
  const box = geometry.boxes[car.boxIndex] as { dM: number; lateralM: number };
  switch (car.phase) {
    case 'Waiting':
      return pitWaitingSpot(geometry, params, car.boxIndex);
    case 'Stopping':
    case 'Service':
    case 'Release':
      return { dM: box.dM, lateralM: box.lateralM };
    case 'Exit':
      return { dM: geometry.exitDM, lateralM: lane };
    default:
      // Approach/Limiter: sor elején a box, egyébként a várakozóhely
      // felé, de a gyorssávban maradva.
      return isQueueHead
        ? { dM: box.dM, lateralM: lane }
        : { dM: pitWaitingSpot(geometry, params, car.boxIndex).dM, lateralM: lane };
  }
}

/** Pillanatkép összeállítása a belső állapotból. */
export function pitSnapshotOf(
  car: PitCarStateView,
  target: { dM: number; lateralM: number },
): PitCarSnapshot {
  return {
    carId: car.carId,
    phase: car.phase,
    boxIndex: car.boxIndex,
    dM: car.dM,
    lateralM: car.lateralM,
    speedMps: car.speedMps,
    targetDM: target.dM,
    targetLateralM: target.lateralM,
    holdStop: car.phase === 'Service' || car.phase === 'Release',
    serviceRemainingSec: car.phase === 'Service' ? Math.max(0, car.serviceRemainingSec) : 0,
    serviceTotalSec: car.serviceTotalSec,
    serviceBreakdown: car.serviceBreakdown,
    stopErrorLongitudinalM: car.stopErrorLongitudinalM,
    stopErrorLateralM: car.stopErrorLateralM,
    penaltiesSec: car.penaltiesSec,
    stopsCompleted: car.stopsCompleted,
    releaseGranted: car.releaseGranted,
  };
}

function gapBlocksRelease(params: PitParams, boxDM: number, other: PitCarStateView): boolean {
  const aheadM = other.dM - boxDM;
  if (aheadM >= 0 && aheadM <= params.releaseGapAheadM) return true;
  const behindM = boxDM - other.dM;
  if (behindM > 0 && behindM <= params.releaseGapBehindM) return true;
  // Gyorsan közeledő autó mögötte: érkezési idő alapján is blokkol.
  return (
    behindM > 0 && other.speedMps > 0.5 && behindM / other.speedMps < params.releaseMinTimeGapSec
  );
}

function blocksRelease(
  geometry: PitGeometry,
  params: PitParams,
  boxDM: number,
  boxIndex: number,
  other: PitCarStateView,
): boolean {
  if (!other.inPitArea) return false;
  // Csak a gyorssávban mozgó autó blokkol; a boxban álló és a
  // várakozóhelyen váró nem (holtpont-kizárás).
  const movingInLane =
    other.phase === 'Limiter' || other.phase === 'Exit' || other.phase === 'Approach';
  if (!movingInLane) return false;
  if (other.boxIndex === boxIndex && other.phase === 'Approach') return false;
  if (Math.abs(other.lateralM - geometry.laneLateralM) > params.laneHalfWidthM) return false;
  return gapBlocksRelease(params, boxDM, other);
}

/**
 * Szabad-e a gyorssáv egy boxhelyből való elengedéshez. Akadály csak a
 * gyorssáv folyosójában mozgó autó lehet; a boxokban álló és a
 * várakozóhelyen váró autók nem blokkolnak — ez zárja ki a holtpontot.
 */
export function pitLaneClearForRelease(
  geometry: PitGeometry,
  params: PitParams,
  boxIndex: number,
  cars: Iterable<PitCarStateView>,
): boolean {
  const box = geometry.boxes[boxIndex];
  if (box === undefined) fail(`nincs ilyen boxhely: ${boxIndex}.`);
  for (const other of cars) {
    if (blocksRelease(geometry, params, box.dM, boxIndex, other)) return false;
  }
  return true;
}

/** Sebességtúllépés-ellenőrzés eredménye egy lépésre. */
export interface PitSpeedingResult {
  /** Kiszabott büntetés [s]; 0, ha nem történt új túllépés. */
  readonly penaltySec: number;
  readonly excessMps: number;
  readonly latched: boolean;
  readonly cleanSec: number;
}

/**
 * Boxutcai sebességtúllépés: epizódonként egyszer büntet, és csak
 * szabályos szakasz után élesedik újra.
 */
export function pitSpeedingCheck(
  params: PitParams,
  speedLimitMps: number,
  speedMps: number,
  dtSec: number,
  latched: boolean,
  cleanSec: number,
): PitSpeedingResult {
  const excessMps = speedMps - speedLimitMps;
  if (excessMps > params.speedToleranceMps) {
    if (latched) return { penaltySec: 0, excessMps, latched, cleanSec: 0 };
    return {
      penaltySec: params.speedingBasePenaltySec + params.speedingPenaltyPerMpsSec * excessMps,
      excessMps,
      latched: true,
      cleanSec: 0,
    };
  }
  if (!latched) return { penaltySec: 0, excessMps, latched, cleanSec };
  const nextCleanSec = cleanSec + dtSec;
  return {
    penaltySec: 0,
    excessMps,
    latched: nextCleanSec < params.speedingRearmSec,
    cleanSec: nextCleanSec < params.speedingRearmSec ? nextCleanSec : 0,
  };
}

import type { PitServiceRequest } from './pit-params';

/** Egy autó teljes belső állapota a vezérlőben. */
export interface PitCarRecord extends PitCarStateView {
  phase: PitPhase;
  boxIndex: number;
  request: PitServiceRequest | null;
  dM: number;
  lateralM: number;
  speedMps: number;
  inPitArea: boolean;
  serviceRemainingSec: number;
  serviceTotalSec: number;
  serviceBreakdown: PitServiceBreakdown | null;
  stopErrorLongitudinalM: number | null;
  stopErrorLateralM: number | null;
  stopRejectedLatched: boolean;
  penaltiesSec: number;
  stopsCompleted: number;
  releaseGranted: boolean;
  speedingLatched: boolean;
  speedingCleanSec: number;
  exitLineLatched: boolean;
  servedThisVisit: boolean;
}

export function createPitCarRecord(carId: number): PitCarRecord {
  return {
    carId,
    phase: 'OnTrack',
    boxIndex: -1,
    request: null,
    dM: 0,
    lateralM: 0,
    speedMps: 0,
    inPitArea: false,
    serviceRemainingSec: 0,
    serviceTotalSec: 0,
    serviceBreakdown: null,
    stopErrorLongitudinalM: null,
    stopErrorLateralM: null,
    stopRejectedLatched: false,
    penaltiesSec: 0,
    stopsCompleted: 0,
    releaseGranted: false,
    speedingLatched: false,
    speedingCleanSec: 0,
    exitLineLatched: false,
    servedThisVisit: false,
  };
}

/** Látogatás utáni visszaállítás pályaállapotba. */
export function resetPitCarRecord(rec: PitCarRecord): void {
  rec.request = null;
  rec.boxIndex = -1;
  rec.phase = 'OnTrack';
  rec.releaseGranted = false;
  rec.serviceRemainingSec = 0;
  rec.serviceTotalSec = 0;
  rec.serviceBreakdown = null;
  rec.servedThisVisit = false;
  rec.speedingLatched = false;
  rec.speedingCleanSec = 0;
}
