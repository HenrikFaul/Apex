/**
 * Jarmulepes (W06 4.3-4.8): merev test, sugarveteses felfuggesztes,
 * gumiero, kerekdinamika, hajtaslanc, aero, felimplicit Euler.
 *
 * A kulso lepes fix 1/120 s (core/fixed-loop); belul 2 allepes fut
 * (240 Hz), mert a kerek-gumi rendszer merev (a W06 10. fejezete a
 * felfuggesztes allepeseit elore latja). Seged, bemeneti szuro,
 * megjelenites, veletlen nincs a magban (W06-G6); a parancs
 * kozvetlenul erkezik. Allokacio nincs: minden segedobjektum elore
 * lefoglalt, a munkaterulet az allapot scratch-e.
 */

import { ApexError, ErrorCode } from '../../core/result';
import { integrateBody } from './body';
import { updateDrivetrain } from './drivetrain';
import { S_DRIVE, S_FWD, S_RIGHT, S_TMP, S_UP, clamp, clampedCmd, drivetrainCmd } from './scratch';
import { forwardVector, rightVector, upVector } from './state';
import { applyAntiRoll, suspensionWheel } from './suspension';
import { collideWalls } from './wall-collision';
import { tireWheel, wheelDynamics } from './wheel';
import type {
  GroundQuery,
  SurfaceTable,
  VehicleCommand,
  VehicleParams,
  VehicleState,
} from './types';

export const VEHICLE_SUBSTEPS = 2;

/**
 * Egy fix szimulacios lepes (1/120 s) helyben modositja az allapotot.
 * A sorrend a W06 4.3 szerint rogzitett; teszt vedi.
 */
export function stepVehicle(
  state: VehicleState,
  p: VehicleParams,
  cmd: VehicleCommand,
  ground: GroundQuery,
  surfaces: SurfaceTable,
  dtSec: number,
): void {
  if (!Number.isFinite(dtSec) || dtSec <= 0 || dtSec > 1 / 30) {
    throw new ApexError({
      code: ErrorCode.SimInvalidArgument,
      category: 'sim',
      message: 'stepVehicle: dtSec veges, 0 es 1/30 s kozott kell legyen.',
      context: { dtSec: String(dtSec) },
    });
  }
  clampedCmd.steer = clamp(cmd.steer, -1, 1);
  clampedCmd.throttle = clamp(cmd.throttle, 0, 1);
  clampedCmd.brake = clamp(cmd.brake, 0, 1);
  clampedCmd.handbrake = clamp(cmd.handbrake, 0, 1);
  drivetrainCmd.throttle = clampedCmd.throttle;
  drivetrainCmd.gearRequest = cmd.gearRequest;
  drivetrainCmd.autoShift = cmd.autoShift;
  state.events = 0;
  state.tick += 1;
  state.drsOpen = cmd.drs;
  const scratch = state.scratch;
  scratch[S_TMP] = state.posXM;
  scratch[S_TMP + 1] = state.posYM;
  scratch[S_TMP + 2] = state.posZM;
  scratch[S_TMP + 3] = state.velXMps;
  scratch[S_TMP + 4] = state.velYMps;
  scratch[S_TMP + 5] = state.velZMps;
  const subDt = dtSec / VEHICLE_SUBSTEPS;
  for (let sub = 0; sub < VEHICLE_SUBSTEPS; sub++) {
    const prevX = state.posXM;
    const prevY = state.posYM;
    const prevZ = state.posZM;
    substep(state, p, cmd, ground, surfaces, subDt);
    // 9. Utkozesek allepesenkent: forgas kozben sem jut at a sarok a falon.
    collideWalls(state, p, ground, prevX, prevY, prevZ);
  }
  updateTelemetry(state, dtSec);
}

function updateTelemetry(state: VehicleState, dtSec: number): void {
  const scratch = state.scratch;
  forwardVector(state, scratch, S_FWD);
  rightVector(state, scratch, S_RIGHT);
  upVector(state, scratch, S_UP);
  const vx = state.velXMps;
  const vy = state.velYMps;
  const vz = state.velZMps;
  state.speedMps = Math.sqrt(vx * vx + vy * vy + vz * vz);
  state.forwardSpeedMps =
    vx * (scratch[S_FWD] as number) +
    vy * (scratch[S_FWD + 1] as number) +
    vz * (scratch[S_FWD + 2] as number);
  const ax = (vx - (scratch[S_TMP + 3] as number)) / dtSec;
  const ay = (vy - (scratch[S_TMP + 4] as number)) / dtSec;
  const az = (vz - (scratch[S_TMP + 5] as number)) / dtSec;
  state.longAccelMps2 =
    ax * (scratch[S_FWD] as number) +
    ay * (scratch[S_FWD + 1] as number) +
    az * (scratch[S_FWD + 2] as number);
  state.latAccelMps2 =
    ax * (scratch[S_RIGHT] as number) +
    ay * (scratch[S_RIGHT + 1] as number) +
    az * (scratch[S_RIGHT + 2] as number);
  state.yawRateRadPs = -(
    state.angVelXRadPs * (scratch[S_UP] as number) +
    state.angVelYRadPs * (scratch[S_UP + 1] as number) +
    state.angVelZRadPs * (scratch[S_UP + 2] as number)
  );
}

function substep(
  state: VehicleState,
  p: VehicleParams,
  cmd: VehicleCommand,
  ground: GroundQuery,
  surfaces: SurfaceTable,
  dtSec: number,
): void {
  const scratch = state.scratch;
  // 1. Parancsok -> beavatkozok: kormanymu kesleltetes (30 ms mechanika).
  const steerTarget = clampedCmd.steer * p.steering.maxSteerAngleRad;
  const steerFactor = 1 - Math.exp(-dtSec / p.steering.lagTauSec);
  state.steerAngleRad += (steerTarget - state.steerAngleRad) * steerFactor;
  forwardVector(state, scratch, S_FWD);
  rightVector(state, scratch, S_RIGHT);
  upVector(state, scratch, S_UP);
  // 2. Felfuggesztes sugarvetese kerekenkent.
  for (let i = 0; i < 4; i++) suspensionWheel(state, p, ground, surfaces, i, dtSec);
  applyAntiRoll(state, p);
  // 3-4. Gumi-kinematika, relaxacio, gumierok.
  for (let i = 0; i < 4; i++) tireWheel(state, p, i, dtSec);
  // 5-6. Hajtaslanc es kerekdinamika (fekkel).
  updateDrivetrain(state, p, drivetrainCmd, dtSec, scratch, S_DRIVE);
  for (let i = 0; i < 4; i++) wheelDynamics(state, p, i, dtSec);
  // 7-8. Aero, erok osszegzese, merev test integralasa.
  integrateBody(state, p, cmd, dtSec);
}
