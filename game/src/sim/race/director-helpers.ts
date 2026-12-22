/**
 * A versenybíró segédfüggvényei (W09 4.1): lámpasor, korai rajt,
 * pályaelhagyás/figyelmeztetés, rossz irány, visszahelyezés,
 * időkorlát-besorolás. Saját állapotot nem tartanak; a bíró
 * eseménykibocsátóját kapják meg.
 */

import type { CarInternal, EmitFn } from './standings';
import type { RaceCarObservation, RaceRules } from './types';

export function updateWrongWay(
  rules: RaceRules,
  emit: EmitFn,
  car: CarInternal,
  obs: RaceCarObservation,
  dtSec: number,
): void {
  if (obs.progressSpeedMps < -1) {
    car.wrongWayTimerSec += dtSec;
    if (car.wrongWayTimerSec >= rules.wrongWayMinSec && !car.state.wrongWay) {
      car.state.wrongWay = true;
      emit('WrongWay', obs.carId, -1, car.state.lapsCompleted + 1, 0, false, 'wrong way');
    }
  } else {
    car.wrongWayTimerSec = 0;
    car.state.wrongWay = false;
  }
}

export function updateTrackLimits(
  rules: RaceRules,
  emit: EmitFn,
  car: CarInternal,
  obs: RaceCarObservation,
  dtSec: number,
): void {
  if (obs.wheelsOffTrack >= 4) {
    if (car.offTrackTimerSec === 0) car.excursionStartPosition = car.state.position;
    car.offTrackTimerSec += dtSec;
    if (car.offTrackTimerSec > rules.offTrackMinSec) car.pendingExcursion = true;
    return;
  }
  if (car.offTrackTimerSec > 0) {
    car.excursionGainedPosition = car.state.position < car.excursionStartPosition;
    if (car.pendingExcursion && car.excursionGainedPosition && rules.trackLimitsEnabled) {
      issueWarning(rules, emit, car, 'track limits: position gained');
      car.pendingExcursion = false;
    }
    car.offTrackTimerSec = 0;
  }
}

export function evaluateExcursion(
  rules: RaceRules,
  emit: EmitFn,
  car: CarInternal,
  sectorTime: number,
  previousBest: number,
): void {
  if (!car.pendingExcursion) return;
  car.pendingExcursion = false;
  if (!rules.trackLimitsEnabled) return;
  const gainedTime = previousBest > 0 && sectorTime < previousBest;
  if (gainedTime || car.excursionGainedPosition) {
    issueWarning(rules, emit, car, 'track limits: advantage gained');
  }
  car.excursionGainedPosition = false;
}

export function issueWarning(
  rules: RaceRules,
  emit: EmitFn,
  car: CarInternal,
  detail: string,
): void {
  car.state.warnings += 1;
  emit(
    'WarningIssued',
    car.state.carId,
    -1,
    car.state.lapsCompleted + 1,
    car.state.warnings,
    false,
    detail,
  );
  if (car.state.warnings % rules.warningsBeforePenalty === 0) {
    car.state.penaltiesSec += rules.trackLimitsPenaltySec;
    emit(
      'PenaltyIssued',
      car.state.carId,
      -1,
      car.state.lapsCompleted + 1,
      rules.trackLimitsPenaltySec,
      false,
      detail,
    );
  }
}

export function checkJumpStart(
  rules: RaceRules,
  emit: EmitFn,
  car: CarInternal,
  obs: RaceCarObservation,
): void {
  if (car.jumpStartPenalized) return;
  const dx = obs.posXM - car.gridXM;
  const dz = obs.posZM - car.gridZM;
  if (Math.sqrt(dx * dx + dz * dz) > rules.jumpStartThresholdM) {
    car.jumpStartPenalized = true;
    car.state.penaltiesSec += rules.jumpStartPenaltySec;
    emit('JumpStart', obs.carId, -1, 0, rules.jumpStartPenaltySec, false, 'jump start');
    emit('PenaltyIssued', obs.carId, -1, 0, rules.jumpStartPenaltySec, false, 'jump start');
  }
}

/** Időkorlát után a még nem célba ért autók rangsor szerinti besorolása. */
export function classifyAfterTimeout(
  order: readonly CarInternal[],
  emit: EmitFn,
  currentTimeSec: number,
  lightsOutTimeSec: number,
  finishCounterStart: number,
): number {
  let finishCounter = finishCounterStart;
  for (const car of order) {
    if (car.state.finished) continue;
    car.state.finished = true;
    car.state.classified = true;
    car.finishOrder = ++finishCounter;
    car.rawFinishTimeSec = currentTimeSec;
    car.state.finishTimeSec = currentTimeSec - lightsOutTimeSec + car.state.penaltiesSec;
    emit(
      'CarFinished',
      car.state.carId,
      -1,
      car.state.lapsCompleted,
      car.state.finishTimeSec,
      true,
      'classified after timeout',
    );
  }
  return finishCounter;
}

/** Lámpasor léptetése szimulációs időben; tartás seedelt (W09 4.1). */
export function advanceLights(
  rules: RaceRules,
  emit: EmitFn,
  currentTimeSec: number,
  lightsStartTimeSec: number,
  holdSec: number,
  lightsOn: number,
): { lightsOn: number; lightsOutTimeSec: number } {
  const elapsed = currentTimeSec - lightsStartTimeSec;
  const lightsOutAt = rules.settleSec + 5 * rules.lightIntervalSec + holdSec;
  let on = lightsOn;
  for (let i = 1; i <= 5; i++) {
    const at = rules.settleSec + (i - 1) * rules.lightIntervalSec;
    if (elapsed >= at && on < i) {
      on = i;
      emit('LightOn', -1, -1, 0, i, true, `light ${i}`, lightsStartTimeSec + at);
    }
  }
  if (elapsed >= lightsOutAt) {
    const lightsOutTimeSec = lightsStartTimeSec + lightsOutAt;
    emit('LightsOut', -1, -1, 0, 0, true, 'lights out', lightsOutTimeSec);
    return { lightsOn: 0, lightsOutTimeSec };
  }
  return { lightsOn: on, lightsOutTimeSec: -1 };
}

/** Visszahelyezés az utolsó érvényes kapunál, szellem-idővel. */
export function requestReset(
  car: CarInternal,
  rules: RaceRules,
  emit: EmitFn,
  currentTimeSec: number,
): { sM: number; ghostUntilTimeSec: number } {
  car.state.resetCount += 1;
  car.state.currentLapValid = false;
  car.lapClean = false;
  car.expectTeleport = true;
  car.ghostUntilTimeSec = currentTimeSec + rules.resetGhostSec;
  car.state.ghost = true;
  car.slowTimerSec = 0;
  car.offTrackTimerSec = 0;
  car.pendingExcursion = false;
  emit(
    'CarReset',
    car.state.carId,
    car.state.nextGateIndex,
    car.state.lapsCompleted + 1,
    0,
    false,
    'reset to last valid gate',
  );
  return { sM: car.lastGateSM, ghostUntilTimeSec: car.ghostUntilTimeSec };
}
