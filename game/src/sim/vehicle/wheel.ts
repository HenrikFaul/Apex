/**
 * Gumi-kinematika, relaxacio, gumiero es kerekdinamika (W06 4.5-4.6).
 * A kerek szogsebessege felig implicit: a gumiero omega szerinti
 * linearizalt meredeksege a nevezoben szerepel.
 */

import { relaxSlip, slipKinematics, tireForce } from '../tire/tire-model';
import { totalRatio } from './drivetrain';
import {
  S_DRIVE,
  S_FWD,
  S_RIGHT,
  S_TMP,
  S_WHEEL,
  W_CONTACT,
  W_FX,
  W_FY,
  W_FZ,
  W_GRIP,
  W_ROLL,
  W_VX,
  W_VY,
  WHEEL_STRIDE,
  clampedCmd,
  slipOut,
  tireOut,
} from './scratch';
import { VehicleEvent } from './types';
import type { VehicleParams, VehicleState } from './types';

function wheelDirections(state: VehicleState, index: number, steerRad: number): void {
  const scratch = state.scratch;
  const cosSteer = Math.cos(steerRad);
  const sinSteer = Math.sin(steerRad);
  // Kerek elore/jobbra iranya vilagkeretben (kormanyszoggel forgatva).
  const wfx = (scratch[S_FWD] as number) * cosSteer + (scratch[S_RIGHT] as number) * sinSteer;
  const wfy =
    (scratch[S_FWD + 1] as number) * cosSteer + (scratch[S_RIGHT + 1] as number) * sinSteer;
  const wfz =
    (scratch[S_FWD + 2] as number) * cosSteer + (scratch[S_RIGHT + 2] as number) * sinSteer;
  const wrx = (scratch[S_RIGHT] as number) * cosSteer - (scratch[S_FWD] as number) * sinSteer;
  const wry =
    (scratch[S_RIGHT + 1] as number) * cosSteer - (scratch[S_FWD + 1] as number) * sinSteer;
  const wrz =
    (scratch[S_RIGHT + 2] as number) * cosSteer - (scratch[S_FWD + 2] as number) * sinSteer;
  scratch[S_TMP + 20 + index * 6] = wfx;
  scratch[S_TMP + 21 + index * 6] = wfy;
  scratch[S_TMP + 22 + index * 6] = wfz;
  scratch[S_TMP + 23 + index * 6] = wrx;
  scratch[S_TMP + 24 + index * 6] = wry;
  scratch[S_TMP + 25 + index * 6] = wrz;
}

function relaxAndForce(
  state: VehicleState,
  p: VehicleParams,
  index: number,
  vxMps: number,
  vyMps: number,
  dtSec: number,
): void {
  const scratch = state.scratch;
  const base = S_WHEEL + index * WHEEL_STRIDE;
  const wheel = state.wheels[index] as (typeof state.wheels)[number];
  slipKinematics(vxMps, vyMps, wheel.angularSpeedRadPs, p.wheelRadiusM, slipOut);
  wheel.slipRatio = relaxSlip(
    wheel.slipRatio,
    slipOut[0] as number,
    vxMps,
    wheel.angularSpeedRadPs,
    p.wheelRadiusM,
    p.tire.relaxationLongM,
    dtSec,
  );
  wheel.slipAngleRad = relaxSlip(
    wheel.slipAngleRad,
    slipOut[1] as number,
    vxMps,
    wheel.angularSpeedRadPs,
    p.wheelRadiusM,
    p.tire.relaxationLatM,
    dtSec,
  );
  const fzN = scratch[base + W_FZ] as number;
  tireForce(
    p.tire,
    fzN,
    wheel.slipRatio,
    wheel.slipAngleRad,
    vxMps,
    vyMps,
    wheel.angularSpeedRadPs,
    p.wheelRadiusM,
    scratch[base + W_GRIP] as number,
    dtSec,
    tireOut,
  );
  const rollForceN = -(scratch[base + W_ROLL] as number) * fzN * Math.tanh(vxMps / 1.0);
  scratch[base + W_FX] = tireOut.fxN + rollForceN;
  scratch[base + W_FY] = tireOut.fyN;
  scratch[S_TMP + 50 + index] = tireOut.dFxDOmega;
  wheel.longForceN = tireOut.fxN;
  wheel.latForceN = tireOut.fyN;
  wheel.slipPowerW = tireOut.slipPowerW;
}

export function tireWheel(
  state: VehicleState,
  p: VehicleParams,
  index: number,
  dtSec: number,
): void {
  const scratch = state.scratch;
  const base = S_WHEEL + index * WHEEL_STRIDE;
  const wheel = state.wheels[index] as (typeof state.wheels)[number];
  const steerRad = index < 2 ? state.steerAngleRad : 0;
  wheel.steerAngleRad = steerRad;
  const rx = (scratch[base + W_CONTACT] as number) - state.posXM;
  const ry = (scratch[base + W_CONTACT + 1] as number) - state.posYM;
  const rz = (scratch[base + W_CONTACT + 2] as number) - state.posZM;
  const vcx = state.velXMps + (state.angVelYRadPs * rz - state.angVelZRadPs * ry);
  const vcy = state.velYMps + (state.angVelZRadPs * rx - state.angVelXRadPs * rz);
  const vcz = state.velZMps + (state.angVelXRadPs * ry - state.angVelYRadPs * rx);
  wheelDirections(state, index, steerRad);
  const wfx = scratch[S_TMP + 20 + index * 6] as number;
  const wfy = scratch[S_TMP + 21 + index * 6] as number;
  const wfz = scratch[S_TMP + 22 + index * 6] as number;
  const wrx = scratch[S_TMP + 23 + index * 6] as number;
  const wry = scratch[S_TMP + 24 + index * 6] as number;
  const wrz = scratch[S_TMP + 25 + index * 6] as number;
  const vxMps = vcx * wfx + vcy * wfy + vcz * wfz;
  const vyMps = vcx * wrx + vcy * wry + vcz * wrz;
  scratch[base + W_VX] = vxMps;
  scratch[base + W_VY] = vyMps;
  relaxAndForce(state, p, index, vxMps, vyMps, dtSec);
  wheel.spinning = wheel.inContact && wheel.slipRatio > 0.25;
  if (wheel.spinning) state.events |= VehicleEvent.Wheelspin;
}

function brakeTorqueForWheel(p: VehicleParams, front: boolean): number {
  const brakeAxleShare = front ? p.brake.balanceFront : 1 - p.brake.balanceFront;
  let brakeTorqueNm = (clampedCmd.brake * p.brake.maxTorqueTotalNm * brakeAxleShare) / 2;
  if (!front) brakeTorqueNm += (clampedCmd.handbrake * p.brake.handbrakeRearTorqueNm) / 2;
  return brakeTorqueNm;
}

function effectiveWheelInertia(state: VehicleState, p: VehicleParams, front: boolean): number {
  const driven =
    p.drivetrain.drivenAxle === 'awd' ||
    (p.drivetrain.drivenAxle === 'front' && front) ||
    (p.drivetrain.drivenAxle === 'rear' && !front);
  const ratio = totalRatio(p.drivetrain, state.gear);
  const drivenCount = p.drivetrain.drivenAxle === 'awd' ? 4 : 2;
  const engineInertiaAtWheel = driven
    ? (p.drivetrain.engineInertiaKgM2 * ratio * ratio * state.clutchEngagement) / drivenCount
    : 0;
  const effectiveInertia = p.wheelInertiaKgM2 + engineInertiaAtWheel;
  return effectiveInertia;
}

export function wheelDynamics(
  state: VehicleState,
  p: VehicleParams,
  index: number,
  dtSec: number,
): void {
  const scratch = state.scratch;
  const base = S_WHEEL + index * WHEEL_STRIDE;
  const wheel = state.wheels[index] as (typeof state.wheels)[number];
  const front = index < 2;
  const brakeTorqueNm = brakeTorqueForWheel(p, front);
  const driveTorqueNm = scratch[S_DRIVE + index] as number;
  const omega = wheel.angularSpeedRadPs;
  const fzN = scratch[base + W_FZ] as number;
  const rollingTorqueNm =
    (scratch[base + W_ROLL] as number) * fzN * p.wheelRadiusM * Math.tanh(omega / 3);
  const brakeSignedNm = brakeTorqueNm * Math.sign(omega);
  const tireTorqueNm = (scratch[base + W_FX] as number) * p.wheelRadiusM;
  const slope = scratch[S_TMP + 50 + index] as number;
  const netTorqueNm = driveTorqueNm - brakeSignedNm - tireTorqueNm - rollingTorqueNm;
  // A motor tehetetlensege az attetel negyzetevel vetitodik a hajtott
  // kerekekre (csuszo kuplungnal reszben): ez stabilizalja a
  // kiporges es blokkolas dinamikajat.
  const effectiveInertia = effectiveWheelInertia(state, p, front);
  let omegaNew =
    omega + (dtSec * netTorqueNm) / (effectiveInertia + dtSec * p.wheelRadiusM * slope);
  // A fek megallithatja a kereket, de nem fordithatja vissza.
  wheel.locked = false;
  if (brakeTorqueNm > 0 && Math.abs(driveTorqueNm) <= brakeTorqueNm) {
    if ((omega > 0 && omegaNew <= 0) || (omega < 0 && omegaNew >= 0) || omega === 0) {
      omegaNew = 0;
      wheel.locked = Math.abs(scratch[base + W_VX] as number) > 3;
    }
  }
  if (wheel.locked) state.events |= VehicleEvent.WheelLock;
  wheel.angularSpeedRadPs = omegaNew;
}
