/**
 * Kozos munkaterulet-elrendezes es elore lefoglalt segedobjektumok a
 * jarmulepes moduljaihoz (W06 4.3). A lepesek sorban futnak, nem
 * reentransak; allokacio a hot path-on nincs.
 */

import { blankTireForce } from '../tire/tire-model';
import type { WallHit } from '../track/types';
import { blankGroundSample } from './types';
import type { VehicleCommand } from './types';

export const groundSample = blankGroundSample();
export const tireOut = blankTireForce();
export const slipOut = new Float64Array(2);
export const aeroOut = new Float64Array(6);
export const wallHit: WallHit = {
  fraction: 0,
  pointX: 0,
  pointY: 0,
  pointZ: 0,
  normalX: 0,
  normalY: 0,
  normalZ: 0,
  wallType: 'concrete',
  restitution: 0,
  friction: 0,
  boundaryId: '',
  segmentIndex: -1,
};

// Scratch-elrendezes (state.scratch): tengelyek, hajtonyomatek, kerekenkenti adatok.
export const S_FWD = 0;
export const S_RIGHT = 3;
export const S_UP = 6;
export const S_DRIVE = 10;
export const S_WHEEL = 20;
export const WHEEL_STRIDE = 16;
// Kerekenkenti mezok: mount(3), contact(3), normal(3), fz, fx, fy, vx, vy, grip, rollCoeff
export const W_MOUNT = 0;
export const W_CONTACT = 3;
export const W_NORMAL = 6;
export const W_FZ = 9;
export const W_FX = 10;
export const W_FY = 11;
export const W_VX = 12;
export const W_VY = 13;
export const W_GRIP = 14;
export const W_ROLL = 15;
export const S_TMP = 100;

export function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

export interface ClampedCommand {
  steer: number;
  throttle: number;
  brake: number;
  handbrake: number;
}

export const clampedCmd: ClampedCommand = { steer: 0, throttle: 0, brake: 0, handbrake: 0 };
export const drivetrainCmd: VehicleCommand = {
  steer: 0,
  throttle: 0,
  brake: 0,
  handbrake: 0,
  gearRequest: 0,
  drs: false,
  autoShift: true,
};
