/**
 * Hajtaslanc (W06 4.6): nyomatékgorbe, leszabalyozas, szekvencialis
 * valto valtasi idovel, automata kuplung indulasnal, differencialmu
 * zarasi nyomatekkel. A kiporges es a blokkolas a gumimodellbol
 * adodik, nem kulon jelzobol. Allokaciomentes: a kerekenkenti
 * hajtonyomatek a hivo Float64Array(4) pufferebe ir.
 */

import { VehicleEvent } from './types';
import type { DrivetrainParams, VehicleCommand, VehicleParams, VehicleState } from './types';

const RADPS_TO_RPM = 60 / (2 * Math.PI);

/** Motornyomatek a gorberol [N*m], linearis interpolacioval, vegeken tartva. */
export function engineTorqueAt(d: DrivetrainParams, rpm: number): number {
  const curve = d.torqueCurve;
  const first = curve[0] as { rpm: number; torqueNm: number };
  const last = curve[curve.length - 1] as { rpm: number; torqueNm: number };
  if (rpm <= first.rpm) return first.torqueNm;
  if (rpm >= last.rpm) return last.torqueNm;
  for (let i = 1; i < curve.length; i++) {
    const hi = curve[i] as { rpm: number; torqueNm: number };
    if (rpm <= hi.rpm) {
      const lo = curve[i - 1] as { rpm: number; torqueNm: number };
      const t = (rpm - lo.rpm) / (hi.rpm - lo.rpm);
      return lo.torqueNm + (hi.torqueNm - lo.torqueNm) * t;
    }
  }
  return last.torqueNm;
}

/** Teljes attetel (valto x vegattetel); hatramenetben negativ, uresben 0. */
export function totalRatio(d: DrivetrainParams, gear: number): number {
  if (gear === 0) return 0;
  if (gear < 0) return -d.reverseRatio * d.finalDrive;
  const ratio = d.gearRatios[Math.min(gear, d.gearRatios.length) - 1] as number;
  return ratio * d.finalDrive;
}

function drivenOmegaRadPs(state: VehicleState, d: DrivetrainParams): number {
  const w = state.wheels;
  if (d.drivenAxle === 'front') {
    return ((w[0].angularSpeedRadPs + w[1].angularSpeedRadPs) / 2) as number;
  }
  if (d.drivenAxle === 'rear') {
    return ((w[2].angularSpeedRadPs + w[3].angularSpeedRadPs) / 2) as number;
  }
  return (
    (w[0].angularSpeedRadPs +
      w[1].angularSpeedRadPs +
      w[2].angularSpeedRadPs +
      w[3].angularSpeedRadPs) /
    4
  );
}

function startShift(state: VehicleState, p: VehicleParams, newGear: number): void {
  state.gear = newGear;
  state.shiftTimerSec = p.drivetrain.shiftTimeSec;
  state.shiftCooldownSec = p.drivetrain.shiftTimeSec + 0.12;
  state.events |= VehicleEvent.Shift;
}

function updateGearSelection(
  state: VehicleState,
  p: VehicleParams,
  cmd: VehicleCommand,
  wheelRpm: number,
): void {
  const d = p.drivetrain;
  const maxGear = d.gearRatios.length;
  if (state.shiftCooldownSec > 0) return;
  if (cmd.gearRequest !== 0) {
    const target = Math.min(maxGear, Math.max(-1, state.gear + cmd.gearRequest));
    if (target !== state.gear) startShift(state, p, target);
    return;
  }
  if (!cmd.autoShift) return;
  autoShift(state, p, cmd, wheelRpm, maxGear);
}

function autoShift(
  state: VehicleState,
  p: VehicleParams,
  cmd: VehicleCommand,
  wheelRpm: number,
  maxGear: number,
): void {
  const d = p.drivetrain;
  if (state.gear === 0 && cmd.throttle > 0.02) {
    startShift(state, p, 1);
  } else if (state.gear >= 1 && state.gear < maxGear && wheelRpm > d.upshiftRpm) {
    startShift(state, p, state.gear + 1);
  } else if (state.gear > 1 && wheelRpm < d.downshiftRpm && cmd.throttle < 0.9) {
    startShift(state, p, state.gear - 1);
  }
}

/** Egy tengely nyomatekanak elosztasa a ket kerekre, zarassal. */
function splitAxleTorque(
  state: VehicleState,
  d: DrivetrainParams,
  leftIndex: number,
  axleTorqueNm: number,
  outTorqueNm: Float64Array,
  outOffset: number,
): void {
  const left = state.wheels[leftIndex] as { angularSpeedRadPs: number };
  const right = state.wheels[leftIndex + 1] as { angularSpeedRadPs: number };
  const deltaOmega = left.angularSpeedRadPs - right.angularSpeedRadPs;
  const lockCapNm = 0.45 * Math.abs(axleTorqueNm) + d.diffPreloadNm;
  const lockNm = Math.min(
    d.diffPreloadNm + d.diffLockCoeffNmPerRadPs * Math.abs(deltaOmega),
    lockCapNm,
  );
  // Simitott elojel: a preload bang-bang kapcsolgatasa telitett
  // hatso gumiknal yaw-instabilitast okozna.
  const transferNm = -lockNm * Math.tanh(deltaOmega / 1.5);
  outTorqueNm[outOffset + leftIndex] = axleTorqueNm / 2 + transferNm;
  outTorqueNm[outOffset + leftIndex + 1] = axleTorqueNm / 2 - transferNm;
}

/**
 * Hajtaslanc egy lepesben: fokozat, fordulatszam, kerekenkenti
 * hajtonyomatek [N*m] (elore gordulest segito pozitiv).
 */

function transmittedWheelTorque(
  state: VehicleState,
  p: VehicleParams,
  cmd: VehicleCommand,
  wheelRpmNow: number,
  clutchSlipping: boolean,
  ratioNow: number,
): number {
  const d = p.drivetrain;
  let engineTorqueNm = engineTorqueAt(d, state.engineRpm) * cmd.throttle;
  if (state.engineRpm > d.revLimitRpm) {
    engineTorqueNm *= Math.min(1, Math.max(0, 1 - (state.engineRpm - d.revLimitRpm) / 150));
  }
  const driveEngagement = clutchSlipping
    ? Math.min(1, 0.85 + 0.15 * (wheelRpmNow / d.launchRpm))
    : 1;
  state.clutchEngagement = driveEngagement;
  const brakeEngagement = Math.min(1, wheelRpmNow / d.launchRpm);
  const engineBrakeNm =
    (1 - cmd.throttle) *
    d.engineBrakeTorqueNm *
    Math.min(1, state.engineRpm / d.revLimitRpm) *
    brakeEngagement;
  const transmittedNm = engineTorqueNm * driveEngagement - engineBrakeNm;
  const wheelTorqueNm = transmittedNm * ratioNow * d.efficiency;
  return wheelTorqueNm;
}

function updateEngineRpm(
  state: VehicleState,
  p: VehicleParams,
  cmd: VehicleCommand,
  wheelRpmNow: number,
): boolean {
  const d = p.drivetrain;
  const clutchSlipping = (state.gear === 1 || state.gear === -1) && wheelRpmNow < d.launchRpm;
  const launchRpmNow = clutchSlipping ? d.idleRpm + cmd.throttle * (d.launchRpm - d.idleRpm) : 0;
  state.engineRpm = Math.max(d.idleRpm, wheelRpmNow, launchRpmNow);
  return clutchSlipping;
}

export function updateDrivetrain(
  state: VehicleState,
  p: VehicleParams,
  cmd: VehicleCommand,
  dtSec: number,
  outTorqueNm: Float64Array,
  outOffset = 0,
): void {
  const d = p.drivetrain;
  outTorqueNm[outOffset] = 0;
  outTorqueNm[outOffset + 1] = 0;
  outTorqueNm[outOffset + 2] = 0;
  outTorqueNm[outOffset + 3] = 0;
  if (state.shiftTimerSec > 0) state.shiftTimerSec = Math.max(0, state.shiftTimerSec - dtSec);
  if (state.shiftCooldownSec > 0) {
    state.shiftCooldownSec = Math.max(0, state.shiftCooldownSec - dtSec);
  }
  const ratio = totalRatio(d, state.gear);
  const wheelRpm = Math.abs(drivenOmegaRadPs(state, d) * ratio * RADPS_TO_RPM);
  updateGearSelection(state, p, cmd, wheelRpm);
  const ratioNow = totalRatio(d, state.gear);
  const wheelRpmNow = Math.abs(drivenOmegaRadPs(state, d) * ratioNow * RADPS_TO_RPM);
  // Automata kuplung: indulasnal (1. fokozat, a kerekfordulat a
  // launch-fordulat alatt) a motor a launch-fordulaton marad, a
  // kuplung csuszva ad at nyomatekot; nincs lefulladas. Magasabb
  // fokozatban a kuplung zarva van, a fordulat a kerekrol adodik.
  const clutchSlipping = updateEngineRpm(state, p, cmd, wheelRpmNow);
  if (state.gear === 0 || state.shiftTimerSec > 0) {
    state.clutchEngagement = state.gear === 0 ? 0 : 1;
    return;
  }
  const wheelTorqueNm = transmittedWheelTorque(
    state,
    p,
    cmd,
    wheelRpmNow,
    clutchSlipping,
    ratioNow,
  );
  const frontShare =
    d.drivenAxle === 'front' ? 1 : d.drivenAxle === 'rear' ? 0 : d.frontTorqueShare;
  if (frontShare > 0)
    splitAxleTorque(state, d, 0, wheelTorqueNm * frontShare, outTorqueNm, outOffset);
  if (frontShare < 1)
    splitAxleTorque(state, d, 2, wheelTorqueNm * (1 - frontShare), outTorqueNm, outOffset);
}
