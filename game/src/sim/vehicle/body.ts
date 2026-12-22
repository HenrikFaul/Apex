/**
 * Aero es merev test integralasa (W06 4.7-4.8): tengelyenkenti
 * leszoritoero, legellenallas, DRS, Euler-egyenletek helyi keretben,
 * felimplicit Euler, kvaternion-normalizalas.
 */

import { inverseRotateByQuat, rotateByQuat } from './collision';
import { AIR_DENSITY_KGPM3, GRAVITY_MPS2 } from './params';
import {
  S_FWD,
  S_TMP,
  S_UP,
  S_WHEEL,
  W_CONTACT,
  W_FX,
  W_FY,
  W_FZ,
  W_NORMAL,
  WHEEL_STRIDE,
  aeroOut,
} from './scratch';
import type { VehicleCommand, VehicleParams, VehicleState } from './types';

export function integrateBody(
  state: VehicleState,
  p: VehicleParams,
  cmd: VehicleCommand,
  dtSec: number,
): void {
  const scratch = state.scratch;
  let forceX = 0;
  let forceY = -p.massKg * GRAVITY_MPS2;
  let forceZ = 0;
  let torqueX = 0;
  let torqueY = 0;
  let torqueZ = 0;
  for (let i = 0; i < 4; i++) {
    const base = S_WHEEL + i * WHEEL_STRIDE;
    const fzN = scratch[base + W_FZ] as number;
    const fxN = scratch[base + W_FX] as number;
    const fyN = scratch[base + W_FY] as number;
    const wfx = scratch[S_TMP + 20 + i * 6] as number;
    const wfy = scratch[S_TMP + 21 + i * 6] as number;
    const wfz = scratch[S_TMP + 22 + i * 6] as number;
    const wrx = scratch[S_TMP + 23 + i * 6] as number;
    const wry = scratch[S_TMP + 24 + i * 6] as number;
    const wrz = scratch[S_TMP + 25 + i * 6] as number;
    const fx = (scratch[base + W_NORMAL] as number) * fzN + wfx * fxN + wrx * fyN;
    const fy = (scratch[base + W_NORMAL + 1] as number) * fzN + wfy * fxN + wry * fyN;
    const fz = (scratch[base + W_NORMAL + 2] as number) * fzN + wfz * fxN + wrz * fyN;
    forceX += fx;
    forceY += fy;
    forceZ += fz;
    const rx = (scratch[base + W_CONTACT] as number) - state.posXM;
    const ry = (scratch[base + W_CONTACT + 1] as number) - state.posYM;
    const rz = (scratch[base + W_CONTACT + 2] as number) - state.posZM;
    torqueX += ry * fz - rz * fy;
    torqueY += rz * fx - rx * fz;
    torqueZ += rx * fy - ry * fx;
  }
  const aero = aeroForces(state, p, cmd, scratch);
  forceX += aero[0] as number;
  forceY += aero[1] as number;
  forceZ += aero[2] as number;
  torqueX += aero[3] as number;
  torqueY += aero[4] as number;
  torqueZ += aero[5] as number;
  state.velXMps += (forceX / p.massKg) * dtSec;
  state.velYMps += (forceY / p.massKg) * dtSec;
  state.velZMps += (forceZ / p.massKg) * dtSec;
  integrateAngular(state, p, torqueX, torqueY, torqueZ, dtSec);
  state.posXM += state.velXMps * dtSec;
  state.posYM += state.velYMps * dtSec;
  state.posZM += state.velZMps * dtSec;
  integrateQuaternion(state, dtSec);
}

export function aeroForces(
  state: VehicleState,
  p: VehicleParams,
  cmd: VehicleCommand,
  scratch: Float64Array,
): Float64Array {
  aeroOut.fill(0);
  const vx = state.velXMps;
  const vy = state.velYMps;
  const vz = state.velZMps;
  const speedSq = vx * vx + vy * vy + vz * vz;
  if (speedSq < 0.01) return aeroOut;
  const speed = Math.sqrt(speedSq);
  const q = 0.5 * AIR_DENSITY_KGPM3 * speedSq;
  const clARear = p.aero.clARearM2 - (cmd.drs ? p.aero.drsClARearDeltaM2 : 0);
  const cdA = p.aero.cdAM2 - (cmd.drs ? p.aero.drsCdADeltaM2 : 0);
  const downFrontN = q * p.aero.clAFrontM2;
  const downRearN = q * Math.max(0, clARear);
  const upX = scratch[S_UP] as number;
  const upY = scratch[S_UP + 1] as number;
  const upZ = scratch[S_UP + 2] as number;
  const fwdX = scratch[S_FWD] as number;
  const fwdY = scratch[S_FWD + 1] as number;
  const fwdZ = scratch[S_FWD + 2] as number;
  // Leszoritoero a tengelyek folott, a jarmu fel iranyaval szemben.
  const fxFront = -upX * downFrontN;
  const fyFront = -upY * downFrontN;
  const fzFront = -upZ * downFrontN;
  const fxRear = -upX * downRearN;
  const fyRear = -upY * downRearN;
  const fzRear = -upZ * downRearN;
  const dragN = q * Math.max(0, cdA);
  aeroOut[0] = fxFront + fxRear - (vx / speed) * dragN;
  aeroOut[1] = fyFront + fyRear - (vy / speed) * dragN;
  aeroOut[2] = fzFront + fzRear - (vz / speed) * dragN;
  const rFront = p.cgToFrontAxleM;
  const rRear = -(p.wheelbaseM - p.cgToFrontAxleM);
  aeroOut[3] =
    fwdY * rFront * fzFront -
    fwdZ * rFront * fyFront +
    (fwdY * rRear * fzRear - fwdZ * rRear * fyRear);
  aeroOut[4] =
    fwdZ * rFront * fxFront -
    fwdX * rFront * fzFront +
    (fwdZ * rRear * fxRear - fwdX * rRear * fzRear);
  aeroOut[5] =
    fwdX * rFront * fyFront -
    fwdY * rFront * fxFront +
    (fwdX * rRear * fyRear - fwdY * rRear * fxRear);
  return aeroOut;
}

export function integrateAngular(
  state: VehicleState,
  p: VehicleParams,
  torqueX: number,
  torqueY: number,
  torqueZ: number,
  dtSec: number,
): void {
  const scratch = state.scratch;
  inverseRotateByQuat(
    state.quatX,
    state.quatY,
    state.quatZ,
    state.quatW,
    state.angVelXRadPs,
    state.angVelYRadPs,
    state.angVelZRadPs,
    scratch,
    S_TMP + 60,
  );
  inverseRotateByQuat(
    state.quatX,
    state.quatY,
    state.quatZ,
    state.quatW,
    torqueX,
    torqueY,
    torqueZ,
    scratch,
    S_TMP + 63,
  );
  const wx = scratch[S_TMP + 60] as number;
  const wy = scratch[S_TMP + 61] as number;
  const wz = scratch[S_TMP + 62] as number;
  const tx = scratch[S_TMP + 63] as number;
  const ty = scratch[S_TMP + 64] as number;
  const tz = scratch[S_TMP + 65] as number;
  const ix = p.inertiaPitchKgM2;
  const iy = p.inertiaYawKgM2;
  const iz = p.inertiaRollKgM2;
  const wxNew = wx + ((tx - (iz - iy) * wy * wz) / ix) * dtSec;
  const wyNew = wy + ((ty - (ix - iz) * wz * wx) / iy) * dtSec;
  const wzNew = wz + ((tz - (iy - ix) * wx * wy) / iz) * dtSec;
  rotateByQuat(
    state.quatX,
    state.quatY,
    state.quatZ,
    state.quatW,
    wxNew,
    wyNew,
    wzNew,
    scratch,
    S_TMP + 60,
  );
  state.angVelXRadPs = scratch[S_TMP + 60] as number;
  state.angVelYRadPs = scratch[S_TMP + 61] as number;
  state.angVelZRadPs = scratch[S_TMP + 62] as number;
}

export function integrateQuaternion(state: VehicleState, dtSec: number): void {
  const wx = state.angVelXRadPs;
  const wy = state.angVelYRadPs;
  const wz = state.angVelZRadPs;
  const qx = state.quatX;
  const qy = state.quatY;
  const qz = state.quatZ;
  const qw = state.quatW;
  const half = 0.5 * dtSec;
  let nx = qx + half * (wx * qw + wy * qz - wz * qy);
  let ny = qy + half * (wy * qw + wz * qx - wx * qz);
  let nz = qz + half * (wz * qw + wx * qy - wy * qx);
  let nw = qw + half * (-wx * qx - wy * qy - wz * qz);
  const len = Math.sqrt(nx * nx + ny * ny + nz * nz + nw * nw) || 1;
  nx /= len;
  ny /= len;
  nz /= len;
  nw /= len;
  state.quatX = nx;
  state.quatY = ny;
  state.quatZ = nz;
  state.quatW = nw;
}
