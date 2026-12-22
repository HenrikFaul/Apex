/**
 * Versenybíró (W09 4.1): tiszta állapotgép. Bemenete a kapu-áthaladások
 * (a W05 gatesCrossed-ből, előző/aktuális s alapján) és az autók
 * megfigyelése; kimenete események, rangsor és a HUD versenyblokkja.
 * Megjelenítő nélkül fut; fali órát és véletlent nem olvas — a tartás
 * ideje a seedelt „race" PRNG-folyamból jön.
 *
 * Körszámítás: az autók a célvonal mögül rajtolnak. Az első célvonal-
 * áthaladás indítja az 1. kör mérését (nem teljesít kört); minden
 * további, sorrendben vett kapuk utáni áthaladás zár egy kört. A vezető
 * utolsó körének zárásakor Checkered; a többiek a következő célvonal-
 * áthaladásukkor végeznek, időkorlát után rangsor szerint besorolva.
 */

import { Prng } from '../../core/prng';
import { ApexError, ErrorCode } from '../../core/result';
import type { TrackQuery } from '../track/query';
import type {
  CarRaceState,
  RaceCarObservation,
  RaceConfig,
  RaceEvent,
  RaceEventType,
  RaceHudBlock,
  RaceResultEntry,
  SessionPhase,
} from './types';
import {
  advanceLights,
  checkJumpStart,
  classifyAfterTimeout,
  requestReset,
  updateTrackLimits,
  updateWrongWay,
} from './director-helpers';
import { GateProcessor } from './gates';
import {
  blankCar,
  buildHud,
  buildResults,
  compareCars,
  raceLogHash,
  sectorOf,
  updateGaps,
  type CarInternal,
  type EmitFn,
} from './standings';

export class RaceDirector {
  readonly config: RaceConfig;
  private readonly query: TrackQuery;
  private readonly gateCount: number;
  private readonly sectorGateIndices: ReadonlySet<number>;
  private readonly sectorCount: number;
  private readonly cars = new Map<number, CarInternal>();
  private readonly order: CarInternal[] = [];
  private readonly events: RaceEvent[] = [];
  private readonly emitFn: EmitFn = (...args) => this.emit(...args);
  private readonly gates: GateProcessor;
  private phaseValue: SessionPhase = 'Grid';
  private lightsOnValue = 0;
  private renderReady = false;
  private gridReady = false;
  private lightsStartTimeSec = -1;
  private readonly holdSec: number;
  private lightsOutTimeSec = -1;
  private checkeredTimeSec = -1;
  private finishTimeoutSec = Infinity;
  private finishCounter = 0;
  private currentTick = 0;
  private currentTimeSec = 0;
  private yellow: boolean[] = [];

  constructor(query: TrackQuery, config: RaceConfig) {
    if (!Number.isInteger(config.laps) || config.laps < 1) fail('laps pozitív egész kell.');
    if (config.gridOrder.length === 0) fail('gridOrder nem lehet üres.');
    if (new Set(config.gridOrder).size !== config.gridOrder.length)
      fail('gridOrder: duplikált carId.');
    const gates = query.track.timing.gates;
    if (gates.length < 2) fail('legalább 2 időmérő kapu kell.');
    this.query = query;
    this.config = config;
    this.gateCount = gates.length;
    this.sectorGateIndices = new Set(
      gates.flatMap((gate, i) => (gate.kind === 'sector' ? [i] : [])),
    );
    this.sectorCount = this.sectorGateIndices.size + 1;
    this.yellow = new Array<boolean>(this.sectorCount).fill(false);
    const racePrng = new Prng(config.seed).fork('race');
    this.holdSec = racePrng.nextRange(config.rules.holdMinSec, config.rules.holdMaxSec + 1e-9);
    config.gridOrder.forEach((carId, index) => {
      const slot = query.track.grid[index];
      const internal = blankCar(carId, index + 1, this.sectorCount, slot?.sM ?? 0);
      this.cars.set(carId, internal);
      this.order.push(internal);
    });
    this.gates = new GateProcessor({
      query,
      config,
      gateCount: this.gateCount,
      sectorCount: this.sectorCount,
      sectorGateIndices: this.sectorGateIndices,
      emit: this.emitFn,
      phase: () => this.phaseValue,
      lightsOutTimeSec: () => this.lightsOutTimeSec,
      nextFinishOrder: () => ++this.finishCounter,
      onLeaderFinish: (timeSec, bestLapSec) => {
        this.phaseValue = 'Checkered';
        this.checkeredTimeSec = timeSec;
        this.finishTimeoutSec = timeSec + bestLapSec * config.rules.finishTimeoutBestLapFactor;
      },
      allFinished: () => this.order.every((c) => c.state.finished),
      finishRace: () => this.finishRace(),
    });
  }

  get phase(): SessionPhase {
    return this.phaseValue;
  }
  get lightsOn(): number {
    return this.lightsOnValue;
  }
  /** Hajtás engedélyezve: kizárólag a bíró adja, a lámpák kialvásakor. */
  get driveEnabled(): boolean {
    return this.lightsOutTimeSec >= 0;
  }
  get raceTimeSec(): number {
    return this.lightsOutTimeSec >= 0 ? this.currentTimeSec - this.lightsOutTimeSec : 0;
  }
  get lightsOutAtSec(): number {
    return this.lightsOutTimeSec;
  }
  get holdDurationSec(): number {
    return this.holdSec;
  }
  get standings(): readonly CarRaceState[] {
    return this.order.map((car) => car.state);
  }
  get log(): readonly RaceEvent[] {
    return this.events;
  }
  get yellowSectors(): readonly boolean[] {
    return this.yellow;
  }

  carState(carId: number): CarRaceState {
    return this.mustCar(carId).state;
  }

  /** W03 jelzése: a jelenet előmelegítve, első képkocka kész. */
  notifyRenderReady(): void {
    this.renderReady = true;
  }
  /** Rajtrács lehelyezve és nyugalomban (W06 M-REST feltétele). */
  notifyGridReady(): void {
    this.gridReady = true;
  }

  registerGridPosition(carId: number, xM: number, zM: number): void {
    const car = this.mustCar(carId);
    car.gridXM = xM;
    car.gridZM = zM;
    car.gridRegistered = true;
  }

  /** Lights csak GRID_READY + RENDER_READY után indul (W09-G1). */
  tryStartLights(): boolean {
    if (this.phaseValue !== 'Grid' || !this.renderReady || !this.gridReady) return false;
    this.phaseValue = 'Lights';
    this.lightsStartTimeSec = this.currentTimeSec;
    return true;
  }

  /**
   * Egy szimulációs lépés. tick = a lépés utáni tick-sorszám,
   * timeSec = tick * dtSec. A megfigyelések a lépés végi állapotot adják.
   */
  step(tick: number, dtSec: number, observations: readonly RaceCarObservation[]): void {
    this.currentTick = tick;
    this.currentTimeSec = tick * dtSec;
    const stepStartSec = this.currentTimeSec - dtSec;
    this.advanceLights();
    for (const obs of observations) this.observe(obs, stepStartSec, dtSec);
    this.updateYellowAndTimeout(dtSec);
    this.updateStandings();
  }

  private advanceLights(): void {
    if (this.phaseValue !== 'Lights') return;
    const result = advanceLights(
      this.config.rules,
      this.emitFn,
      this.currentTimeSec,
      this.lightsStartTimeSec,
      this.holdSec,
      this.lightsOnValue,
    );
    this.lightsOnValue = result.lightsOn;
    if (result.lightsOutTimeSec >= 0) {
      this.phaseValue = 'Green';
      this.lightsOutTimeSec = result.lightsOutTimeSec;
    }
  }

  private observe(obs: RaceCarObservation, stepStartSec: number, dtSec: number): void {
    const car = this.mustCar(obs.carId);
    if (!car.gridRegistered) this.registerGridPosition(obs.carId, obs.posXM, obs.posZM);
    car.currentSM = obs.sM;
    car.state.sectorIndex = sectorOf(this.query, this.sectorCount, obs.sM);
    car.state.ghost = this.currentTimeSec < car.ghostUntilTimeSec;
    if (!this.driveEnabled) checkJumpStart(this.config.rules, this.emitFn, car, obs);
    if (car.expectTeleport) {
      car.expectTeleport = false;
      car.prevSM = obs.sM;
      return;
    }
    if (this.phaseValue === 'Green' || this.phaseValue === 'Checkered') {
      if (!car.state.finished) this.gates.process(car, obs, stepStartSec, dtSec);
      updateWrongWay(this.config.rules, this.emitFn, car, obs, dtSec);
      updateTrackLimits(this.config.rules, this.emitFn, car, obs, dtSec);
      car.slowTimerSec =
        !car.state.finished &&
        obs.speedMps < this.config.rules.yellowSpeedMps &&
        obs.wheelsOffTrack < 4
          ? car.slowTimerSec + dtSec
          : 0;
    }
    car.prevSM = obs.sM;
  }

  private finishRace(): void {
    if (this.phaseValue === 'Finished') return;
    this.phaseValue = 'Finished';
    this.emit('RaceFinished', -1, -1, this.config.laps, this.raceTimeSec, true, 'race finished');
  }

  private updateYellowAndTimeout(dtSec: number): void {
    void dtSec;
    const next = new Array<boolean>(this.sectorCount).fill(false);
    for (const car of this.order) {
      if (car.slowTimerSec > this.config.rules.yellowMinSec) {
        next[car.state.sectorIndex] = true;
      }
    }
    for (let i = 0; i < this.sectorCount; i++) {
      if (next[i] !== this.yellow[i]) {
        this.emit(
          'FlagChanged',
          -1,
          -1,
          0,
          i,
          next[i] as boolean,
          next[i] ? `yellow sector ${i}` : `green sector ${i}`,
        );
      }
    }
    this.yellow = next;
    if (this.phaseValue === 'Checkered' && this.currentTimeSec >= this.finishTimeoutSec) {
      this.updateStandings();
      this.finishCounter = classifyAfterTimeout(
        this.order,
        this.emitFn,
        this.currentTimeSec,
        this.lightsOutTimeSec,
        this.finishCounter,
      );
      this.finishRace();
    }
  }

  /**
   * Visszahelyezés kérése: az utolsó érvényes kapunál, állóhelyzetből.
   * A hívó helyezi le az autót; a bíró szellem-időt ad és a teleportot
   * nem számítja kapu-áthaladásnak. AI-nál ez hibának számít (QG-AI-01).
   */
  requestReset(carId: number): { sM: number; ghostUntilTimeSec: number } {
    return requestReset(this.mustCar(carId), this.config.rules, this.emitFn, this.currentTimeSec);
  }

  private updateStandings(): void {
    if (this.phaseValue === 'Grid' || this.phaseValue === 'Lights') return;
    const sorted = [...this.order].sort((a, b) => compareCars(this.query, a, b));
    sorted.forEach((car, index) => {
      const position = index + 1;
      if (car.state.position !== position) {
        car.state.position = position;
        this.emit(
          'PositionChanged',
          car.state.carId,
          -1,
          car.state.lapsCompleted + 1,
          position,
          true,
          '',
        );
      }
    });
    this.order.length = 0;
    this.order.push(...sorted);
    updateGaps(this.order);
  }

  hudBlock(): RaceHudBlock {
    return buildHud({
      phase: this.phaseValue,
      lightsOn: this.lightsOnValue,
      driveEnabled: this.driveEnabled,
      raceTimeSec: this.raceTimeSec,
      totalLaps: this.config.laps,
      yellowSectors: this.yellow,
      order: this.order,
    });
  }

  logHash(): string {
    return raceLogHash(this.events);
  }

  results(): RaceResultEntry[] {
    return buildResults(this.order);
  }

  private emit(
    type: RaceEventType,
    carId: number,
    gateIndex: number,
    lap: number,
    valueSec: number,
    valid: boolean,
    detail: string,
    timeSec = this.currentTimeSec,
  ): void {
    this.events.push({
      tick: this.currentTick,
      timeSec,
      type,
      carId,
      gateIndex,
      lap,
      valueSec,
      valid,
      detail,
    });
  }

  private mustCar(carId: number): CarInternal {
    const car = this.cars.get(carId);
    if (!car) fail(`ismeretlen carId: ${carId}`);
    return car as CarInternal;
  }
}

function fail(message: string): never {
  throw new ApexError({
    code: ErrorCode.SimInvalidArgument,
    category: 'sim',
    message: `RaceDirector: ${message}`,
  });
}
