/**
 * Jarmuallapot letrehozasa, elhelyezese es hash-elese (W06 4.2, 4.8).
 * A hash a W02 eszkozevel (core/hash) keszul a nyers float64
 * bitmintabol: bitre azonos allapot azonos hash-t ad (QG-SIM-01).
 */

import { hashNumbers } from '../../core/hash';
import { blankWheelState } from './types';
import type { VehicleParams, VehicleState } from './types';

/** Scratch-meret a lepes belso munkateruletenek (vehicle-step). */
export const VEHICLE_SCRATCH_SIZE = 192;

export function createVehicleState(): VehicleState {
  return {
    posXM: 0,
    posYM: 0,
    posZM: 0,
    quatX: 0,
    quatY: 0,
    quatZ: 0,
    quatW: 1,
    velXMps: 0,
    velYMps: 0,
    velZMps: 0,
    angVelXRadPs: 0,
    angVelYRadPs: 0,
    angVelZRadPs: 0,
    wheels: [blankWheelState(), blankWheelState(), blankWheelState(), blankWheelState()],
    steerAngleRad: 0,
    engineRpm: 0,
    gear: 0,
    shiftTimerSec: 0,
    clutchEngagement: 1,
    shiftCooldownSec: 0,
    drsOpen: false,
    tick: 0,
    events: 0,
    lastImpactImpulseNs: 0,
    lastImpactSpeedMps: 0,
    speedMps: 0,
    forwardSpeedMps: 0,
    latAccelMps2: 0,
    longAccelMps2: 0,
    yawRateRadPs: 0,
    trackHintSM: -1,
    scratch: new Float64Array(VEHICLE_SCRATCH_SIZE),
  };
}

/**
 * Elhelyezes sik talajon: a tomegkozeppont cgHeightM magassagban,
 * headingRad iranyban (0 = -Z, pozitiv = jobbra fordulas az Y tengely
 * korul negativ szoggel, mert a helyi elore -Z). A kerekek statikus
 * osszenyomassal indulnak, hogy ne legyen kezdeti berugozas.
 */
export function placeVehicle(
  state: VehicleState,
  p: VehicleParams,
  xM: number,
  groundHeightM: number,
  zM: number,
  headingRad: number,
): void {
  state.posXM = xM;
  state.posYM = groundHeightM + p.cgHeightM;
  state.posZM = zM;
  const half = -headingRad / 2;
  state.quatX = 0;
  state.quatY = Math.sin(half);
  state.quatZ = 0;
  state.quatW = Math.cos(half);
  state.velXMps = 0;
  state.velYMps = 0;
  state.velZMps = 0;
  state.angVelXRadPs = 0;
  state.angVelYRadPs = 0;
  state.angVelZRadPs = 0;
  state.steerAngleRad = 0;
  state.engineRpm = p.drivetrain.idleRpm;
  state.gear = 0;
  state.shiftTimerSec = 0;
  state.clutchEngagement = 1;
  state.shiftCooldownSec = 0;
  state.drsOpen = false;
  state.tick = 0;
  state.events = 0;
  state.lastImpactImpulseNs = 0;
  state.lastImpactSpeedMps = 0;
  state.speedMps = 0;
  state.forwardSpeedMps = 0;
  state.latAccelMps2 = 0;
  state.longAccelMps2 = 0;
  state.yawRateRadPs = 0;
  state.trackHintSM = -1;
  const frontShare = (p.wheelbaseM - p.cgToFrontAxleM) / p.wheelbaseM;
  const compFrontM = (p.massKg * 9.81 * frontShare) / 2 / p.suspension.springFrontNpm;
  const compRearM = (p.massKg * 9.81 * (1 - frontShare)) / 2 / p.suspension.springRearNpm;
  for (let i = 0; i < 4; i++) {
    const wheel = state.wheels[i] as (typeof state.wheels)[number];
    wheel.compressionM = i < 2 ? compFrontM : compRearM;
    wheel.compressionRateMps = 0;
    wheel.angularSpeedRadPs = 0;
    wheel.steerAngleRad = 0;
    wheel.slipRatio = 0;
    wheel.slipAngleRad = 0;
    wheel.normalForceN = 0;
    wheel.longForceN = 0;
    wheel.latForceN = 0;
    wheel.surfaceId = 0;
    wheel.inContact = true;
    wheel.locked = false;
    wheel.spinning = false;
    wheel.slipPowerW = 0;
  }
}

/** Elore irany vilagkeretben az orientaciobol; out[0..2] = x, y, z. */
export function forwardVector(state: VehicleState, out: Float64Array, o = 0): void {
  const { quatX: x, quatY: y, quatZ: z, quatW: w } = state;
  // Helyi (0,0,-1) forgatasa: a rotacios matrix harmadik oszlopanak negaltja.
  out[o] = -2 * (x * z + w * y);
  out[o + 1] = -2 * (y * z - w * x);
  out[o + 2] = -(1 - 2 * (x * x + y * y));
}

/** Jobb irany vilagkeretben; out[0..2] = x, y, z. */
export function rightVector(state: VehicleState, out: Float64Array, o = 0): void {
  const { quatX: x, quatY: y, quatZ: z, quatW: w } = state;
  out[o] = 1 - 2 * (y * y + z * z);
  out[o + 1] = 2 * (x * y + w * z);
  out[o + 2] = 2 * (x * z - w * y);
}

/** Fel irany vilagkeretben; out[0..2] = x, y, z. */
export function upVector(state: VehicleState, out: Float64Array, o = 0): void {
  const { quatX: x, quatY: y, quatZ: z, quatW: w } = state;
  out[o] = 2 * (x * y - w * z);
  out[o + 1] = 1 - 2 * (x * x + z * z);
  out[o + 2] = 2 * (y * z + w * x);
}

/** Irany szoge [rad]: 0 = -Z, pozitiv jobbra (a kormany elojele). */
export function headingRad(state: VehicleState, scratch: Float64Array): number {
  forwardVector(state, scratch);
  return Math.atan2(scratch[0] as number, -(scratch[2] as number));
}

/** Allapot-hash (QG-SIM-01): pozicio, orientacio, sebessegek, kerekek, hajtaslanc. */
export function hashVehicleState(state: VehicleState): number {
  const values: number[] = [
    state.posXM,
    state.posYM,
    state.posZM,
    state.quatX,
    state.quatY,
    state.quatZ,
    state.quatW,
    state.velXMps,
    state.velYMps,
    state.velZMps,
    state.angVelXRadPs,
    state.angVelYRadPs,
    state.angVelZRadPs,
    state.steerAngleRad,
    state.engineRpm,
    state.gear,
    state.shiftTimerSec,
  ];
  for (const wheel of state.wheels) {
    values.push(
      wheel.compressionM,
      wheel.angularSpeedRadPs,
      wheel.slipRatio,
      wheel.slipAngleRad,
      wheel.normalForceN,
    );
  }
  return hashNumbers(values);
}

/** Minden allapotmezo veges-e (M-FUZZ ellenorzese). */
export function isVehicleStateFinite(state: VehicleState): boolean {
  const fields = [
    state.posXM,
    state.posYM,
    state.posZM,
    state.quatX,
    state.quatY,
    state.quatZ,
    state.quatW,
    state.velXMps,
    state.velYMps,
    state.velZMps,
    state.angVelXRadPs,
    state.angVelYRadPs,
    state.angVelZRadPs,
    state.engineRpm,
  ];
  for (const value of fields) {
    if (!Number.isFinite(value)) return false;
  }
  for (const wheel of state.wheels) {
    if (
      !Number.isFinite(wheel.angularSpeedRadPs) ||
      !Number.isFinite(wheel.compressionM) ||
      !Number.isFinite(wheel.normalForceN)
    ) {
      return false;
    }
  }
  return true;
}
