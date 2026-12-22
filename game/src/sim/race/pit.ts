/**
 * Boxutca és kiállás-állapotgép (W10 4.7, T-W10-06).
 *
 * Autónkénti állapotgép:
 *   OnTrack → Approach (Közelítés) → Limiter (Korlátozó) → Stopping
 *   (Megállás) → Service (Szolgáltatás) → Release (Elengedés) → Exit
 *   (Kihajtás) → OnTrack.
 * Foglalt boxhely esetén a Limiter helyett Waiting (várakozás a kijelölt
 * várakozóhelyen) lép be, amíg a box fel nem szabadul és a sor elejére
 * nem kerül az autó.
 *
 * Koordináták: a bemenet pálya-s [m] és oldaltávolság [m] (pozitív = bal,
 * a W05 konvenciója). Belül boxutca-lokális `d` koordinátára váltunk:
 * d = 0 a bejárati vonal, növekvő a haladás irányában, körbefordulást
 * kezelve. A boxhelyek, a kijárat és a várakozóhelyek d-ben értendők.
 *
 * Holtpont-mentesség (W10-G3): egy boxhelyet egyszerre egy autó foglal;
 * a boxra várakozó autó nem tart fogva boxhelyet, és a várakozóhely a
 * gyorssáv folyosóján kívül van, ezért az elengedési feltétel a
 * várakozókat nem számítja akadálynak. A szolgáltatás véges idejű, a
 * gyorssáv autói csak előre haladnak és kilépnek, így körkörös várakozás
 * nem alakulhat ki: a szolgáltatásban lévő autó legfeljebb a sáv
 * kiürüléséig vár, a várakozó pedig a box felszabadulásáig.
 *
 * Determinisztikus: a kerékcsere seedelt szórása autónként és
 * kiállásonként külön PRNG-részfolyamból jön (hívási sorrendtől
 * független), Math.random nincs.
 */

import { Prng } from '../../core/prng';
import { ApexError, ErrorCode } from '../../core/result';
import {
  pitLaneClearForRelease,
  pitSnapshotOf,
  pitSpeedingCheck,
  pitTargetFor,
  createPitCarRecord,
  pitWaitingSpot,
  resetPitCarRecord,
  type PitCarRecord,
  type PitBoxSnapshot,
  type PitCarObservation,
  type PitCarSnapshot,
  type PitEvent,
  type PitEventType,
  type PitGeometry,
} from './pit-geometry';
import {
  EMPTY_PIT_SERVICE,
  serviceBreakdown,
  validateServiceRequest,
  type PitParams,
  type PitServiceRequest,
} from './pit-params';

export * from './pit-params';
export * from './pit-geometry';

function fail(message: string): never {
  throw new ApexError({
    code: ErrorCode.SimInvalidArgument,
    category: 'sim',
    message: `pit: ${message}`,
  });
}

type CarRecord = PitCarRecord;

/**
 * Boxutca-vezérlő: minden autó állapotgépe, boxfoglaltság és sor,
 * elengedési feltétel, büntetések. A mozgást nem ő végzi: a hívó
 * (járműfizika/AI/játékos) a pillanatkép célpontja és holdStop jelzése
 * alapján vezet; a vezérlő a megfigyelésekből dönt.
 */
export class PitController {
  private timeSec = 0;
  private readonly cars = new Map<number, CarRecord>();
  /** Boxonkénti sor: carId-k igénylés sorrendjében. */
  private readonly queues: number[][];

  constructor(
    readonly geometry: PitGeometry,
    readonly params: PitParams,
    private readonly seed: number,
  ) {
    this.queues = geometry.boxes.map(() => []);
  }

  get time(): number {
    return this.timeSec;
  }

  private sign(): number {
    return this.geometry.side === 'left' ? 1 : -1;
  }

  /** Pálya-s → boxutca-lokális d (bejárat = 0, körbefordulással). */
  dFromS(sM: number): number {
    const length = this.geometry.trackLengthM;
    return (((sM - this.geometry.entrySM) % length) + length) % length;
  }

  /** Előre mért távolság a bejáratig [m] (0 = éppen a bejáratnál). */
  distanceToEntryM(sM: number): number {
    const length = this.geometry.trackLengthM;
    return (((this.geometry.entrySM - sM) % length) + length) % length;
  }

  /** Várakozóhely egy boxhelyhez (a gyorssáv folyosóján kívül). */
  waitingSpot(boxIndex: number): { dM: number; lateralM: number } {
    return pitWaitingSpot(this.geometry, this.params, boxIndex);
  }

  private boxAt(boxIndex: number): { dM: number; lateralM: number } {
    const box = this.geometry.boxes[boxIndex];
    if (box === undefined) fail(`nincs ilyen boxhely: ${boxIndex}.`);
    return box;
  }

  private record(carId: number): CarRecord {
    let rec = this.cars.get(carId);
    if (rec === undefined) {
      rec = createPitCarRecord(carId);
      this.cars.set(carId, rec);
    }
    return rec;
  }

  /**
   * Kiállás igénylése egy boxhelyre. A sorba állás sorrendje az igénylés
   * sorrendje; a boxot egyszerre egy autó használhatja, a többi a
   * várakozóhelyen vár. Új igény csak pályán (OnTrack/Approach) adható.
   */
  requestStop(carId: number, boxIndex: number, request: PitServiceRequest): void {
    this.boxAt(boxIndex);
    validateServiceRequest(request, this.params);
    const rec = this.record(carId);
    if (rec.request !== null) fail(`az autó már kiállást igényelt: ${carId}.`);
    if (rec.phase !== 'OnTrack' && rec.phase !== 'Approach') {
      fail(`kiállás csak pályán igényelhető (állapot: ${rec.phase}).`);
    }
    rec.boxIndex = boxIndex;
    rec.request = request;
    (this.queues[boxIndex] as number[]).push(carId);
  }

  /** Kiállás-igény visszavonása (sorban állás vagy közelítés közben). */
  cancelStop(carId: number): void {
    const rec = this.record(carId);
    if (rec.phase === 'Service' || rec.phase === 'Release' || rec.phase === 'Stopping') {
      fail('szolgáltatás közben a kiállás nem vonható vissza.');
    }
    this.leaveQueue(rec);
    rec.request = null;
    rec.boxIndex = -1;
    if (rec.phase === 'Approach' || rec.phase === 'Waiting') {
      rec.phase = rec.inPitArea ? 'Limiter' : 'OnTrack';
    }
  }

  private leaveQueue(rec: CarRecord): void {
    if (rec.boxIndex < 0) return;
    const queue = this.queues[rec.boxIndex] as number[];
    const index = queue.indexOf(rec.carId);
    if (index >= 0) queue.splice(index, 1);
  }

  /** Igaz, ha az autó a boxsor elején áll (ő mehet a boxba). */
  private isQueueHead(rec: CarRecord): boolean {
    if (rec.boxIndex < 0) return false;
    return (this.queues[rec.boxIndex] as number[])[0] === rec.carId;
  }

  /** A boxot fizikailag elfoglaló autó (Megállás/Szolgáltatás/Elengedés). */
  private occupantOf(boxIndex: number): number {
    const box = this.boxAt(boxIndex);
    for (const rec of this.cars.values()) {
      if (rec.boxIndex !== boxIndex) continue;
      if (rec.phase === 'Stopping' || rec.phase === 'Service' || rec.phase === 'Release') {
        return rec.carId;
      }
      // Kihajtó autó még a boxhely közelében: a box csak utána szabad.
      if (rec.phase === 'Exit' && Math.abs(rec.dM - box.dM) <= 10) {
        return rec.carId;
      }
    }
    return -1;
  }

  boxSnapshot(boxIndex: number): PitBoxSnapshot {
    const box = this.boxAt(boxIndex);
    return {
      boxIndex,
      dM: box.dM,
      lateralM: box.lateralM,
      occupantCarId: this.occupantOf(boxIndex),
      queueCarIds: [...(this.queues[boxIndex] as number[])],
    };
  }

  snapshot(carId: number): PitCarSnapshot {
    const rec = this.record(carId);
    const target = pitTargetFor(this.geometry, this.params, rec, this.isQueueHead(rec));
    return pitSnapshotOf(rec, target);
  }

  /** Szabad-e a gyorssáv egy boxhelyből való elengedéshez. */
  isLaneClearForRelease(boxIndex: number): boolean {
    return pitLaneClearForRelease(this.geometry, this.params, boxIndex, this.cars.values());
  }

  private emit(
    events: PitEvent[],
    type: PitEventType,
    rec: CarRecord,
    valueSec = 0,
    detail = '',
  ): void {
    events.push({
      type,
      carId: rec.carId,
      timeSec: this.timeSec,
      boxIndex: rec.boxIndex,
      valueSec,
      detail,
    });
  }

  /** Látogatás lezárása: sor elhagyása, igény törlése, pályára vissza. */
  private finishVisit(rec: CarRecord, events: PitEvent[], served: boolean): void {
    this.leaveQueue(rec);
    if (served) rec.stopsCompleted += 1;
    this.emit(
      events,
      'ExitedPitLane',
      rec,
      0,
      served ? 'szolgáltatás kész' : 'szolgáltatás nélkül',
    );
    resetPitCarRecord(rec);
  }

  /**
   * Egy szimulációs lépés. A megfigyelések sorrendje nem számít (carId
   * szerint dolgozunk fel, determinisztikusan). Visszaadja az eseményeket.
   */
  step(dtSec: number, observations: readonly PitCarObservation[]): PitEvent[] {
    if (!(dtSec > 0) || !Number.isFinite(dtSec)) fail('dtSec pozitív véges szám kell legyen.');
    this.timeSec += dtSec;
    const events: PitEvent[] = [];
    const sorted = [...observations].sort((a, b) => a.carId - b.carId);

    // 1) Megfigyelések rögzítése és terület-tagság.
    for (const obs of sorted) {
      const rec = this.record(obs.carId);
      rec.dM = this.dFromS(obs.sM);
      rec.lateralM = obs.lateralM;
      rec.speedMps = obs.speedMps;
      const pitSideDistM = this.sign() * (obs.lateralM - this.geometry.exitLineLateralM);
      rec.inPitArea = rec.dM <= this.geometry.exitDM && pitSideDistM >= -1.0;
    }

    // 2) Állapotátmenetek autónként.
    for (const obs of sorted) {
      const rec = this.record(obs.carId);
      this.stepCar(rec, obs, dtSec, events);
    }
    return events;
  }

  private stepCar(rec: CarRecord, obs: PitCarObservation, dtSec: number, events: PitEvent[]): void {
    this.checkSpeeding(rec, obs, dtSec, events);
    switch (rec.phase) {
      case 'OnTrack':
        this.stepOnTrack(rec, obs, events);
        break;
      case 'Approach':
        if (rec.inPitArea) this.enterLane(rec, events);
        break;
      case 'Waiting':
        this.stepWaiting(rec, events);
        break;
      case 'Limiter':
        this.stepLimiter(rec, obs, events);
        break;
      case 'Stopping':
        this.stepStopping(rec, obs, events);
        break;
      case 'Service':
        this.stepService(rec, dtSec, events);
        break;
      case 'Release':
        this.maybeRelease(rec, events);
        break;
      case 'Exit':
        this.stepExit(rec, obs, events);
        break;
    }
  }

  /** Büntetés: boxutcai sebességtúllépés (a zónában, boxoldalon). */
  private checkSpeeding(
    rec: CarRecord,
    obs: PitCarObservation,
    dtSec: number,
    events: PitEvent[],
  ): void {
    if (!rec.inPitArea || rec.phase === 'Service' || rec.phase === 'Release') return;
    const result = pitSpeedingCheck(
      this.params,
      this.geometry.speedLimitMps,
      obs.speedMps,
      dtSec,
      rec.speedingLatched,
      rec.speedingCleanSec,
    );
    rec.speedingLatched = result.latched;
    rec.speedingCleanSec = result.cleanSec;
    if (result.penaltySec > 0) {
      rec.penaltiesSec += result.penaltySec;
      this.emit(
        events,
        'SpeedingPenalty',
        rec,
        result.penaltySec,
        `túllépés ${result.excessMps.toFixed(2)} m/s`,
      );
    }
  }

  private stepOnTrack(rec: CarRecord, obs: PitCarObservation, events: PitEvent[]): void {
    if (rec.request !== null) {
      const toEntry = this.distanceToEntryM(obs.sM);
      if (rec.inPitArea) {
        this.enterLane(rec, events);
      } else if (toEntry <= this.params.approachDistanceM && toEntry > 0) {
        rec.phase = 'Approach';
        this.emit(events, 'ApproachStarted', rec);
      }
    } else if (rec.inPitArea) {
      // Igény nélküli áthaladás (drive-through): korlátozó érvényes.
      rec.phase = 'Limiter';
      rec.exitLineLatched = false;
      this.emit(events, 'EnteredPitLane', rec, 0, 'igény nélküli áthaladás');
    }
  }

  private stepWaiting(rec: CarRecord, events: PitEvent[]): void {
    if (this.isQueueHead(rec) && this.occupantOf(rec.boxIndex) === -1) {
      rec.phase = 'Limiter';
      this.emit(events, 'BoxAvailable', rec);
      this.maybeStartStopping(rec, events);
    }
  }

  private crossedExitLineEarly(rec: CarRecord, obs: PitCarObservation): boolean {
    const pitSideDistM = this.sign() * (obs.lateralM - this.geometry.exitLineLateralM);
    return !rec.exitLineLatched && rec.dM < this.geometry.exitDM - 1 && pitSideDistM < -0.3;
  }

  private penalizeExitLine(rec: CarRecord, events: PitEvent[], served: boolean): void {
    rec.exitLineLatched = true;
    rec.penaltiesSec += this.params.exitLinePenaltySec;
    this.emit(events, 'ExitLinePenalty', rec, this.params.exitLinePenaltySec);
    this.finishVisit(rec, events, served);
  }

  private stepLimiter(rec: CarRecord, obs: PitCarObservation, events: PitEvent[]): void {
    if (rec.request !== null && rec.boxIndex >= 0) {
      if (!this.isQueueHead(rec)) {
        rec.phase = 'Waiting';
        this.emit(events, 'WaitingForBox', rec);
      } else {
        this.maybeStartStopping(rec, events);
      }
      return;
    }
    const lastBoxDM = this.geometry.boxes[this.geometry.boxes.length - 1]?.dM ?? 0;
    if (rec.dM > lastBoxDM && this.crossedExitLineEarly(rec, obs)) {
      this.penalizeExitLine(rec, events, false);
    } else if (rec.dM >= this.geometry.exitDM) {
      this.finishVisit(rec, events, false);
    }
  }

  private stepStopping(rec: CarRecord, obs: PitCarObservation, events: PitEvent[]): void {
    const params = this.params;
    const box = this.boxAt(rec.boxIndex);
    const errLong = rec.dM - box.dM;
    const errLat = rec.lateralM - box.lateralM;
    if (obs.speedMps > params.stoppedSpeedMps) {
      rec.stopRejectedLatched = false;
      if (errLong > params.missedBoxMarginM) {
        // Túlhaladt a boxhelyen megállás nélkül: elszalasztott kiállás.
        this.emit(events, 'MissedBox', rec);
        this.leaveQueue(rec);
        rec.request = null;
        rec.boxIndex = -1;
        rec.phase = 'Exit';
      }
      return;
    }
    rec.stopErrorLongitudinalM = errLong;
    rec.stopErrorLateralM = errLat;
    const within =
      Math.abs(errLong) <= params.stopToleranceLongitudinalM + 1e-9 &&
      Math.abs(errLat) <= params.stopToleranceLateralM + 1e-9;
    if (within) {
      this.startService(rec, events);
    } else if (!rec.stopRejectedLatched && Math.abs(errLong) <= params.missedBoxMarginM) {
      // Tűrésen kívüli megállás: nincs szolgáltatás, korrigálhat.
      rec.stopRejectedLatched = true;
      this.emit(
        events,
        'StopOutOfTolerance',
        rec,
        0,
        `hiba hossz ${errLong.toFixed(2)} m, oldal ${errLat.toFixed(2)} m`,
      );
    }
  }

  private stepService(rec: CarRecord, dtSec: number, events: PitEvent[]): void {
    rec.serviceRemainingSec -= dtSec;
    if (rec.serviceRemainingSec > 0) return;
    rec.serviceRemainingSec = 0;
    rec.phase = 'Release';
    rec.releaseGranted = false;
    this.emit(events, 'ServiceCompleted', rec, rec.serviceTotalSec);
    this.maybeRelease(rec, events);
  }

  private stepExit(rec: CarRecord, obs: PitCarObservation, events: PitEvent[]): void {
    // Kijárati vonal átlépése a kijárat vége előtt: büntetés.
    if (this.crossedExitLineEarly(rec, obs)) {
      this.penalizeExitLine(rec, events, rec.servedThisVisit);
    } else if (rec.dM >= this.geometry.exitDM) {
      this.finishVisit(rec, events, rec.servedThisVisit);
    }
  }

  private enterLane(rec: CarRecord, events: PitEvent[]): void {
    rec.exitLineLatched = false;
    rec.servedThisVisit = false;
    this.emit(events, 'EnteredPitLane', rec);
    if (this.isQueueHead(rec)) {
      rec.phase = 'Limiter';
      this.maybeStartStopping(rec, events);
    } else {
      rec.phase = 'Waiting';
      this.emit(events, 'WaitingForBox', rec);
    }
  }

  private maybeStartStopping(rec: CarRecord, events: PitEvent[]): void {
    if (rec.boxIndex < 0) return;
    const box = this.boxAt(rec.boxIndex);
    if (
      rec.dM >= box.dM - this.params.stoppingApproachM &&
      rec.dM <= box.dM + this.params.missedBoxMarginM
    ) {
      rec.phase = 'Stopping';
      rec.stopRejectedLatched = false;
      this.emit(events, 'StoppingStarted', rec);
    }
  }

  private startService(rec: CarRecord, events: PitEvent[]): void {
    const request = rec.request ?? EMPTY_PIT_SERVICE;
    // Seedelt kerékcsere-szórás: autónként és kiállásonként külön folyam.
    const rng = new Prng(this.seed).fork(`pit-service-${rec.carId}-${rec.stopsCompleted}`);
    const tireSec = rng.nextRange(this.params.tireChangeMinSec, this.params.tireChangeMaxSec);
    const breakdown = serviceBreakdown(request, this.params, tireSec);
    rec.serviceBreakdown = breakdown;
    rec.serviceTotalSec = breakdown.totalSec;
    rec.serviceRemainingSec = breakdown.totalSec;
    rec.servedThisVisit = true;
    rec.phase = 'Service';
    this.emit(events, 'StoppedInBox', rec);
    this.emit(events, 'ServiceStarted', rec, breakdown.totalSec);
    if (breakdown.totalSec <= 0) {
      rec.phase = 'Release';
      rec.releaseGranted = false;
      this.emit(events, 'ServiceCompleted', rec, 0);
      this.maybeRelease(rec, events);
    }
  }

  private maybeRelease(rec: CarRecord, events: PitEvent[]): void {
    if (rec.phase !== 'Release') return;
    if (!this.isLaneClearForRelease(rec.boxIndex)) {
      rec.releaseGranted = false;
      return;
    }
    rec.releaseGranted = true;
    rec.phase = 'Exit';
    this.emit(events, 'Released', rec);
    // A box felszabadul: a sor következő autója a következő lépésben indul,
    // de a sorból az elengedett autó már most kikerül.
    this.leaveQueue(rec);
  }
}
