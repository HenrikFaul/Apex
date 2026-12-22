/**
 * Kapu-áthaladások feldolgozása (W09 4.1): sorrendben vett kapuk,
 * kihagyott kapu, levágás, szektor- és köridők, célba érés.
 * A bíró állapotához a GateContext visszahívásokon át fér hozzá.
 */

import type { TrackQuery } from '../track/query';
import type { GateCrossing } from '../track/types';
import { evaluateExcursion } from './director-helpers';
import { sectorIndexBeforeGate, type CarInternal, type EmitFn } from './standings';
import type { RaceCarObservation, RaceConfig, SessionPhase } from './types';

export interface GateContext {
  readonly query: TrackQuery;
  readonly config: RaceConfig;
  readonly gateCount: number;
  readonly sectorCount: number;
  readonly sectorGateIndices: ReadonlySet<number>;
  readonly emit: EmitFn;
  phase(): SessionPhase;
  lightsOutTimeSec(): number;
  nextFinishOrder(): number;
  onLeaderFinish(timeSec: number, bestLapSec: number): void;
  allFinished(): boolean;
  finishRace(): void;
}

export class GateProcessor {
  private readonly crossingBuffer: GateCrossing[] = [];

  constructor(private readonly ctx: GateContext) {
    for (let i = 0; i < 16; i++) {
      this.crossingBuffer.push({ gateIndex: -1, sM: 0, direction: 1, fraction: 0 });
    }
  }

  process(car: CarInternal, obs: RaceCarObservation, stepStartSec: number, dtSec: number): void {
    const count = this.ctx.query.gatesCrossed(car.prevSM, obs.sM, this.crossingBuffer);
    for (let i = 0; i < count; i++) {
      const crossing = this.crossingBuffer[i] as GateCrossing;
      const timeSec = stepStartSec + crossing.fraction * dtSec;
      if (crossing.direction < 0) continue; // rossz irány: nem számít
      // Levágás: a kapu s-helyén a pálya határain kívül haladva a kapu
      // nem teljesül (a belső területen átvágott ív nem érvényes).
      const gateSM = this.ctx.query.track.timing.gates[crossing.gateIndex]?.sM ?? 0;
      const bounds = { leftM: 0, rightM: 0 };
      this.ctx.query.boundsAt(gateSM, bounds);
      if (obs.lateralM > bounds.leftM + 1 || obs.lateralM < bounds.rightM - 1) {
        if (crossing.gateIndex === car.state.nextGateIndex && !car.state.missedGate) {
          car.state.missedGate = true;
          car.state.currentLapValid = false;
          car.lapClean = false;
          this.ctx.emit(
            'GateMissed',
            car.state.carId,
            crossing.gateIndex,
            car.state.lapsCompleted + 1,
            0,
            false,
            'gate crossed off track',
            timeSec,
          );
        }
        continue;
      }
      this.acceptOrRejectGate(car, crossing.gateIndex, timeSec);
      if (car.state.finished) break;
    }
  }

  private acceptOrRejectGate(car: CarInternal, gateIndex: number, timeSec: number): void {
    const state = car.state;
    if (gateIndex !== state.nextGateIndex) {
      const previousGate = (state.nextGateIndex + this.ctx.gateCount - 1) % this.ctx.gateCount;
      if (gateIndex === previousGate && !state.missedGate) return; // dupla érintés / állás a vonalon
      if (!state.missedGate) {
        state.missedGate = true;
        state.currentLapValid = false;
        car.lapClean = false;
        this.ctx.emit(
          'GateMissed',
          state.carId,
          gateIndex,
          state.lapsCompleted + 1,
          0,
          false,
          `expected gate ${state.nextGateIndex}`,
          timeSec,
        );
      }
      if (gateIndex === 0) {
        this.ctx.emit(
          'LapCompleted',
          state.carId,
          0,
          state.lapsCompleted + 1,
          0,
          false,
          'lap rejected: gate missing',
          timeSec,
        );
      }
      return;
    }
    car.acceptedGateSeq += 1;
    car.lastGateSM = this.ctx.query.track.timing.gates[gateIndex]?.sM ?? 0;
    car.gateTimesSec[car.acceptedGateSeq] = timeSec;
    state.lastGateTimeSec = timeSec;
    state.nextGateIndex = (gateIndex + 1) % this.ctx.gateCount;
    if (state.missedGate) {
      state.missedGate = false;
      state.currentLapValid = car.lapClean;
    }
    this.ctx.emit(
      'GateCrossed',
      state.carId,
      gateIndex,
      state.lapsCompleted + 1,
      timeSec,
      true,
      '',
      timeSec,
    );
    if (gateIndex === 0) this.onStartFinish(car, timeSec);
    else if (this.ctx.sectorGateIndices.has(gateIndex)) this.onSector(car, gateIndex, timeSec);
  }

  private onSector(car: CarInternal, gateIndex: number, timeSec: number): void {
    const sectorIndex = sectorIndexBeforeGate(this.ctx.query, this.ctx.sectorCount, gateIndex);
    this.completeSector(car, sectorIndex, timeSec);
  }

  private completeSector(car: CarInternal, sectorIndex: number, timeSec: number): void {
    if (!car.startedLap) return;
    const sectorTime = timeSec - car.sectorStartTimeSec;
    car.sectorStartTimeSec = timeSec;
    const previousBest = car.bestSectorSec[sectorIndex] as number;
    car.state.sectorTimesSec[sectorIndex] = sectorTime;
    if (previousBest < 0 || sectorTime < previousBest) car.bestSectorSec[sectorIndex] = sectorTime;
    this.ctx.emit(
      'SectorCompleted',
      car.state.carId,
      -1,
      car.state.lapsCompleted + 1,
      sectorTime,
      true,
      `sector ${sectorIndex}`,
      timeSec,
    );
    evaluateExcursion(this.ctx.config.rules, this.ctx.emit, car, sectorTime, previousBest);
  }

  private onStartFinish(car: CarInternal, timeSec: number): void {
    const state = car.state;
    if (!car.startedLap) {
      car.startedLap = true;
      car.lapStartTimeSec = timeSec;
      car.sectorStartTimeSec = timeSec;
      car.lapClean = true;
      state.currentLapValid = true;
      return;
    }
    this.completeSector(car, this.ctx.sectorCount - 1, timeSec);
    const lapTime = timeSec - car.lapStartTimeSec;
    state.lapsCompleted += 1;
    state.lastLapSec = lapTime;
    if (car.lapClean && (state.bestLapSec < 0 || lapTime < state.bestLapSec)) {
      state.bestLapSec = lapTime;
    }
    this.ctx.emit(
      'LapCompleted',
      state.carId,
      0,
      state.lapsCompleted,
      lapTime,
      true,
      car.lapClean ? 'clean' : 'not clean',
      timeSec,
    );
    car.lapStartTimeSec = timeSec;
    car.lapClean = true;
    state.currentLapValid = true;
    state.sectorTimesSec = new Array<number>(this.ctx.sectorCount).fill(-1);
    this.maybeFinish(car, timeSec);
  }

  private maybeFinish(car: CarInternal, timeSec: number): void {
    const state = car.state;
    const isLeaderFinish =
      this.ctx.phase() === 'Green' && state.lapsCompleted >= this.ctx.config.laps;
    const isCheckeredFinish = this.ctx.phase() === 'Checkered';
    if (!isLeaderFinish && !isCheckeredFinish) return;
    state.finished = true;
    car.finishOrder = this.ctx.nextFinishOrder();
    car.rawFinishTimeSec = timeSec;
    state.finishTimeSec = timeSec - this.ctx.lightsOutTimeSec() + state.penaltiesSec;
    this.ctx.emit(
      'CarFinished',
      state.carId,
      0,
      state.lapsCompleted,
      state.finishTimeSec,
      true,
      '',
      timeSec,
    );
    if (isLeaderFinish) {
      const best = state.bestLapSec > 0 ? state.bestLapSec : 120;
      this.ctx.onLeaderFinish(timeSec, best);
    }
    if (this.ctx.allFinished()) this.ctx.finishRace();
  }
}
