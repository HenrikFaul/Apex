/**
 * A kamera nem hat a szimulációra (W08-G5): azonos bemeneti sorozat
 * mellett a járműállapot hash-e bitre azonos minden állvánnyal és
 * kamera nélkül is. A kamera csak olvassa a pillanatképet.
 */

import { describe, expect, it } from 'vitest';
import { FlatGround } from '../../src/sim/vehicle/ground';
import { defaultSurfaceTable } from '../../src/sim/vehicle/params';
import { createVehicleState, hashVehicleState, placeVehicle } from '../../src/sim/vehicle/state';
import { blankCommand } from '../../src/sim/vehicle/types';
import { stepVehicle } from '../../src/sim/vehicle/vehicle-step';
import {
  CameraCollisionWorld,
  CameraManager,
  DEFAULT_CAMERA_SETTINGS,
  SAMPLE_CAR_ANCHORS,
  SAMPLE_CAR_HALF_EXTENTS,
  blankCameraPose,
  makeKeepOut,
  type CameraRigId,
  type CameraView,
} from '../../src/render/camera/index';
import { loadAllClassParams } from '../sim/maneuvers/pad';
import { roomWalls } from './camera-helpers';

const gt3 = loadAllClassParams(process.cwd()).gt3;
const SURFACES = defaultSurfaceTable();
const SIM_DT = 1 / 120;

function runWithRig(rigId: CameraRigId | null): number {
  const state = createVehicleState();
  placeVehicle(state, gt3, 0, 0, 0, 0);
  const ground = new FlatGround(0);
  const command = blankCommand();
  const world = new CameraCollisionWorld(roomWalls(40, 400, 1.2), []);
  const manager =
    rigId === null
      ? null
      : new CameraManager(DEFAULT_CAMERA_SETTINGS, world, { initialRig: rigId });
  const pose = blankCameraPose();
  for (let tick = 0; tick < 120 * 8; tick++) {
    const t = tick * SIM_DT;
    command.throttle = t < 4 ? 1 : 0.4;
    command.steer = Math.sin(t * 0.8) * 0.35;
    command.brake = t > 6.5 ? 0.6 : 0;
    stepVehicle(state, gt3, command, ground, SURFACES, SIM_DT);
    if (manager && tick % 2 === 0) {
      const position = { x: state.posXM, y: state.posYM, z: state.posZM };
      const orientation = {
        x: state.quatX,
        y: state.quatY,
        z: state.quatZ,
        w: state.quatW,
      };
      const view: CameraView = {
        carPosition: position,
        carOrientation: orientation,
        carVelocityMps: { x: state.velXMps, y: state.velYMps, z: state.velZMps },
        latAccMps2: state.latAccelMps2,
        longAccMps2: state.longAccelMps2,
        yawRateRadPs: state.yawRateRadPs,
        jumped: false,
        anchors: SAMPLE_CAR_ANCHORS,
        keepOut: makeKeepOut(
          position,
          orientation,
          SAMPLE_CAR_HALF_EXTENTS.z,
          SAMPLE_CAR_HALF_EXTENTS.x,
          SAMPLE_CAR_HALF_EXTENTS.y,
        ),
        shake01: 0.4,
      };
      manager.update(view, 1 / 60, { lookBack: tick % 480 > 420 }, pose);
    }
  }
  return hashVehicleState(state);
}

describe('W08-G5: a kamera nem hat a szimulációra', () => {
  it('hash azonos kamera nélkül és mind a négy állvánnyal', () => {
    const baseline = runWithRig(null);
    for (const rigId of ['chase', 'cockpit', 'hood', 'tcam'] as const) {
      expect(runWithRig(rigId), rigId).toBe(baseline);
    }
  });
});
