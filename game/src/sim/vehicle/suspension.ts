/**
 * Felfuggesztes-sugarvetes es stabilizator (W06 4.4): rugo,
 * be-/kirugozasi csillapitas, progressziv utkozo. A sulyathelyezes
 * erokbol adodik, nem kepletbol.
 */

import { surfaceGrip, surfaceRollingCoeff } from './params';
import {
  S_FWD,
  S_RIGHT,
  S_TMP,
  S_UP,
  S_WHEEL,
  W_CONTACT,
  W_FZ,
  W_GRIP,
  W_MOUNT,
  W_NORMAL,
  W_ROLL,
  WHEEL_STRIDE,
  clamp,
  groundSample,
} from './scratch';
import { VehicleEvent } from './types';
import type { GroundQuery, SurfaceTable, VehicleParams, VehicleState } from './types';

export function wheelLocal(
  p: VehicleParams,
  index: number,
  scratch: Float64Array,
  o: number,
): void {
  const front = index < 2;
  const left = index % 2 === 0;
  const trackM = front ? p.trackFrontM : p.trackRearM;
  scratch[o] = (left ? -trackM : trackM) / 2;
  scratch[o + 1] = p.suspension.mountAboveCgM;
  scratch[o + 2] = front ? -p.cgToFrontAxleM : p.wheelbaseM - p.cgToFrontAxleM;
}

interface MountSample {
  mountY: number;
  wheel: VehicleState['wheels'][number] | null;
}

const mountSample: MountSample = { mountY: 0, wheel: null };

function sampleMount(
  state: VehicleState,
  p: VehicleParams,
  ground: GroundQuery,
  surfaces: SurfaceTable,
  index: number,
): MountSample {
  const scratch = state.scratch;
  const base = S_WHEEL + index * WHEEL_STRIDE;
  wheelLocal(p, index, scratch, S_TMP + 10);
  const lx = scratch[S_TMP + 10] as number;
  const ly = scratch[S_TMP + 11] as number;
  const lz = scratch[S_TMP + 12] as number;
  const mountX =
    state.posXM +
    (scratch[S_RIGHT] as number) * lx +
    (scratch[S_UP] as number) * ly -
    (scratch[S_FWD] as number) * lz;
  const mountY =
    state.posYM +
    (scratch[S_RIGHT + 1] as number) * lx +
    (scratch[S_UP + 1] as number) * ly -
    (scratch[S_FWD + 1] as number) * lz;
  const mountZ =
    state.posZM +
    (scratch[S_RIGHT + 2] as number) * lx +
    (scratch[S_UP + 2] as number) * ly -
    (scratch[S_FWD + 2] as number) * lz;
  scratch[base + W_MOUNT] = mountX;
  scratch[base + W_MOUNT + 1] = mountY;
  scratch[base + W_MOUNT + 2] = mountZ;
  ground.sample(mountX, mountY, mountZ, state.trackHintSM, groundSample);
  if (groundSample.sM >= 0) state.trackHintSM = groundSample.sM;
  const wheel = state.wheels[index] as (typeof state.wheels)[number];
  wheel.surfaceId = groundSample.surfaceId;
  scratch[base + W_GRIP] = surfaceGrip(surfaces, groundSample.surfaceId, groundSample.wetness);
  scratch[base + W_ROLL] = surfaceRollingCoeff(surfaces, groundSample.surfaceId);
  scratch[base + W_NORMAL] = groundSample.normalX;
  scratch[base + W_NORMAL + 1] = groundSample.normalY;
  scratch[base + W_NORMAL + 2] = groundSample.normalZ;
  scratch[base + W_CONTACT] = mountX;
  scratch[base + W_CONTACT + 1] = groundSample.heightM;
  scratch[base + W_CONTACT + 2] = mountZ;
  mountSample.mountY = mountY;
  mountSample.wheel = wheel;
  return mountSample;
}

export function suspensionWheel(
  state: VehicleState,
  p: VehicleParams,
  ground: GroundQuery,
  surfaces: SurfaceTable,
  index: number,
  dtSec: number,
): void {
  const scratch = state.scratch;
  const base = S_WHEEL + index * WHEEL_STRIDE;
  const mount = sampleMount(state, p, ground, surfaces, index);
  const mountY = mount.mountY;
  const wheel = mount.wheel as VehicleState['wheels'][number];
  const front = index < 2;
  const s = p.suspension;
  const travelM = front ? s.travelFrontM : s.travelRearM;
  const restLengthM = front ? s.restLengthFrontM : s.restLengthRearM;
  const upDotNormal =
    (scratch[S_UP] as number) * groundSample.normalX +
    (scratch[S_UP + 1] as number) * groundSample.normalY +
    (scratch[S_UP + 2] as number) * groundSample.normalZ;
  const distAlongUpM =
    ((mountY - groundSample.heightM) * groundSample.normalY) / Math.max(0.5, upDotNormal);
  const compressionRawM = restLengthM + p.wheelRadiusM - distAlongUpM;
  const compressionM = clamp(compressionRawM, 0, travelM);
  wheel.compressionRateMps = (compressionM - wheel.compressionM) / dtSec;
  wheel.compressionM = compressionM;
  wheel.inContact = compressionRawM > 0;
  if (!wheel.inContact) {
    scratch[base + W_FZ] = 0;
    wheel.normalForceN = 0;
    return;
  }
  const springNpm = front ? s.springFrontNpm : s.springRearNpm;
  const damperNsPm =
    wheel.compressionRateMps > 0
      ? front
        ? s.damperBumpFrontNsPm
        : s.damperBumpRearNsPm
      : front
        ? s.damperReboundFrontNsPm
        : s.damperReboundRearNsPm;
  let forceN = springNpm * compressionM + damperNsPm * wheel.compressionRateMps;
  const bumpStartM = 0.9 * travelM;
  if (compressionM > bumpStartM) {
    const excessM = compressionM - bumpStartM;
    forceN += (s.bumpStopRateNpm * excessM * excessM) / (0.1 * travelM);
  }
  scratch[base + W_FZ] = forceN;
}

export function applyAntiRoll(state: VehicleState, p: VehicleParams): void {
  const scratch = state.scratch;
  const s = p.suspension;
  const comp = (i: number): number =>
    (state.wheels[i] as (typeof state.wheels)[number]).compressionM;
  const frontTransferN = s.antiRollFrontNpm * (comp(0) - comp(1));
  const rearTransferN = s.antiRollRearNpm * (comp(2) - comp(3));
  scratch[S_WHEEL + W_FZ] = (scratch[S_WHEEL + W_FZ] as number) + frontTransferN;
  scratch[S_WHEEL + WHEEL_STRIDE + W_FZ] =
    (scratch[S_WHEEL + WHEEL_STRIDE + W_FZ] as number) - frontTransferN;
  scratch[S_WHEEL + 2 * WHEEL_STRIDE + W_FZ] =
    (scratch[S_WHEEL + 2 * WHEEL_STRIDE + W_FZ] as number) + rearTransferN;
  scratch[S_WHEEL + 3 * WHEEL_STRIDE + W_FZ] =
    (scratch[S_WHEEL + 3 * WHEEL_STRIDE + W_FZ] as number) - rearTransferN;
  let anyContact = false;
  for (let i = 0; i < 4; i++) {
    const base = S_WHEEL + i * WHEEL_STRIDE;
    const wheel = state.wheels[i] as (typeof state.wheels)[number];
    const fz = wheel.inContact ? Math.max(0, scratch[base + W_FZ] as number) : 0;
    scratch[base + W_FZ] = fz;
    wheel.normalForceN = fz;
    if (wheel.inContact) anyContact = true;
  }
  if (!anyContact) state.events |= VehicleEvent.Airborne;
}
