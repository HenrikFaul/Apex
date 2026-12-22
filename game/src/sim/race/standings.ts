/**
 * Rangsor és eredmény számítása (W09 4.1): igazolt kapukból, nem
 * nyers s-pozícióból. Célba ért autók elöl befagyasztott sorrendben,
 * majd befejezett körök, elfogadott kapuk sorszáma, utolsó érvényes
 * kapu utáni (következő kapuig sapkázott) haladás, korábbi kapuidő,
 * végül carId determinisztikus tie-breakként.
 */

import type { TrackQuery } from '../track/query';
import { hashNumbers, hashToHex } from '../../core/hash';
import type {
  CarRaceState,
  RaceEvent,
  RaceEventType,
  RaceHudBlock,
  RaceResultEntry,
  SessionPhase,
} from './types';

/** Eseménykibocsátó aláírás (bíró -> segédmodulok). */
export type EmitFn = (
  type: RaceEventType,
  carId: number,
  gateIndex: number,
  lap: number,
  valueSec: number,
  valid: boolean,
  detail: string,
  timeSec?: number,
) => void;

export interface CarInternal {
  readonly state: CarRaceState;
  prevSM: number;
  currentSM: number;
  gridXM: number;
  gridZM: number;
  gridRegistered: boolean;
  jumpStartPenalized: boolean;
  acceptedGateSeq: number;
  lastGateSM: number;
  startedLap: boolean;
  lapStartTimeSec: number;
  sectorStartTimeSec: number;
  lapClean: boolean;
  readonly bestSectorSec: number[];
  /** Áthaladási idő elfogadott kapu-sorszámonként (különbségekhez). */
  readonly gateTimesSec: number[];
  offTrackTimerSec: number;
  excursionStartPosition: number;
  excursionGainedPosition: boolean;
  pendingExcursion: boolean;
  wrongWayTimerSec: number;
  slowTimerSec: number;
  ghostUntilTimeSec: number;
  expectTeleport: boolean;
  finishOrder: number;
  rawFinishTimeSec: number;
}

export function progressBeyondGate(query: TrackQuery, car: CarInternal): number {
  if (car.acceptedGateSeq === 0) {
    return -query.distanceAhead(car.currentSM, 0);
  }
  const nextGateS = query.track.timing.gates[car.state.nextGateIndex]?.sM ?? 0;
  const cap = query.distanceAhead(car.lastGateSM, nextGateS);
  const beyond = query.distanceAhead(car.lastGateSM, car.currentSM);
  return Math.min(beyond, cap);
}

export function compareCars(query: TrackQuery, a: CarInternal, b: CarInternal): number {
  if (a.state.finished !== b.state.finished) return a.state.finished ? -1 : 1;
  if (a.state.finished && b.state.finished) return a.finishOrder - b.finishOrder;
  if (a.state.lapsCompleted !== b.state.lapsCompleted) {
    return b.state.lapsCompleted - a.state.lapsCompleted;
  }
  if (a.acceptedGateSeq !== b.acceptedGateSeq) return b.acceptedGateSeq - a.acceptedGateSeq;
  const progressDiff = progressBeyondGate(query, b) - progressBeyondGate(query, a);
  if (Math.abs(progressDiff) > 1e-9) return progressDiff;
  if (a.state.lastGateTimeSec !== b.state.lastGateTimeSec) {
    return a.state.lastGateTimeSec - b.state.lastGateTimeSec;
  }
  return a.state.carId - b.state.carId;
}

export function updateGaps(order: readonly CarInternal[]): void {
  const leader = order[0] as CarInternal;
  order.forEach((car, index) => {
    car.state.lapsBehindLeader = Math.max(0, leader.state.lapsCompleted - car.state.lapsCompleted);
    car.state.gapToLeaderSec = gapAtSameGate(leader, car);
    const ahead = index > 0 ? (order[index - 1] as CarInternal) : null;
    car.state.gapToAheadSec = ahead ? gapAtSameGate(ahead, car) : 0;
  });
}

export function buildResults(order: readonly CarInternal[]): RaceResultEntry[] {
  const winner = order[0] as CarInternal;
  return order.map((car, index) => ({
    position: index + 1,
    carId: car.state.carId,
    lapsCompleted: car.state.lapsCompleted,
    totalTimeSec: car.state.finished ? car.state.finishTimeSec : -1,
    gapToWinnerSec:
      car.state.finished && winner.state.finished
        ? car.state.finishTimeSec - winner.state.finishTimeSec
        : -1,
    lapsBehind: Math.max(0, winner.state.lapsCompleted - car.state.lapsCompleted),
    bestLapSec: car.state.bestLapSec,
    penaltiesSec: car.state.penaltiesSec,
    finished: car.state.finished,
    classified: car.state.classified,
  }));
}

export function gapAtSameGate(ahead: CarInternal, car: CarInternal): number {
  if (ahead === car) return 0;
  const seq = car.acceptedGateSeq;
  if (seq === 0) return -1;
  const aheadTime = ahead.gateTimesSec[seq];
  const carTime = car.gateTimesSec[seq];
  if (aheadTime === undefined || carTime === undefined) return -1;
  return carTime - aheadTime;
}

export function blankCar(
  carId: number,
  position: number,
  sectorCount: number,
  gridSM: number,
): CarInternal {
  return {
    state: {
      carId,
      position,
      lapsCompleted: 0,
      nextGateIndex: 0,
      lastGateTimeSec: -1,
      currentLapValid: true,
      missedGate: false,
      wrongWay: false,
      lastLapSec: -1,
      bestLapSec: -1,
      sectorTimesSec: new Array<number>(sectorCount).fill(-1),
      gapToLeaderSec: -1,
      gapToAheadSec: -1,
      lapsBehindLeader: 0,
      penaltiesSec: 0,
      warnings: 0,
      finished: false,
      classified: false,
      finishTimeSec: -1,
      resetCount: 0,
      ghost: false,
      sectorIndex: 0,
    },
    prevSM: gridSM,
    currentSM: gridSM,
    gridXM: 0,
    gridZM: 0,
    gridRegistered: false,
    jumpStartPenalized: false,
    acceptedGateSeq: 0,
    lastGateSM: 0,
    startedLap: false,
    lapStartTimeSec: -1,
    sectorStartTimeSec: -1,
    lapClean: true,
    bestSectorSec: new Array<number>(sectorCount).fill(-1),
    gateTimesSec: [],
    offTrackTimerSec: 0,
    excursionStartPosition: position,
    excursionGainedPosition: false,
    pendingExcursion: false,
    wrongWayTimerSec: 0,
    slowTimerSec: 0,
    ghostUntilTimeSec: -1,
    expectTeleport: false,
    finishOrder: 0,
    rawFinishTimeSec: -1,
  };
}

const EVENT_CODE: Record<RaceEventType, number> = {
  LightOn: 1,
  LightsOut: 2,
  JumpStart: 3,
  GateCrossed: 4,
  GateMissed: 5,
  SectorCompleted: 6,
  LapCompleted: 7,
  PositionChanged: 8,
  PenaltyIssued: 9,
  WarningIssued: 10,
  FlagChanged: 11,
  WrongWay: 12,
  CarReset: 13,
  CarFinished: 14,
  RaceFinished: 15,
};

export function sectorOf(query: TrackQuery, sectorCount: number, sM: number): number {
  let sector = 0;
  for (const boundary of query.track.timing.sectorBoundariesSM) {
    if (sM >= boundary) sector += 1;
  }
  return Math.min(sector, sectorCount - 1);
}

export function sectorIndexBeforeGate(
  query: TrackQuery,
  sectorCount: number,
  gateIndex: number,
): number {
  const gateS = query.track.timing.gates[gateIndex]?.sM ?? 0;
  return Math.max(
    0,
    sectorOf(query, sectorCount, gateS) - 1 + (sectorOf(query, sectorCount, gateS) === 0 ? 1 : 0),
  );
}

export function buildHud(args: {
  phase: SessionPhase;
  lightsOn: number;
  driveEnabled: boolean;
  raceTimeSec: number;
  totalLaps: number;
  yellowSectors: readonly boolean[];
  order: readonly CarInternal[];
}): RaceHudBlock {
  const leader = args.order[0] as CarInternal;
  return {
    phase: args.phase,
    lightsOn: args.lightsOn,
    driveEnabled: args.driveEnabled,
    raceTimeSec: args.raceTimeSec,
    totalLaps: args.totalLaps,
    leaderLap: Math.min(args.totalLaps, leader.state.lapsCompleted + 1),
    yellowSectors: [...args.yellowSectors],
    cars: args.order.map((car) => car.state),
  };
}

/** Futamnapló-hash (QG-SIM-01): eseménytípus, tick, autó, érték. */
export function raceLogHash(events: readonly RaceEvent[]): string {
  const values: number[] = [];
  for (const event of events) {
    values.push(
      EVENT_CODE[event.type],
      event.tick,
      event.carId,
      event.gateIndex,
      event.lap,
      event.valueSec,
      event.valid ? 1 : 0,
    );
  }
  return hashToHex(hashNumbers(values));
}
