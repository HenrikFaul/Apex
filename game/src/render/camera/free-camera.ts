/**
 * Szabad kamera ütközés-korláttal (W08 4.8, T-W08-08): a fotómód
 * alapja. Mozgatható, de 0,3 m sugarú gömbként ütközik — nem vihető
 * geometriába és a követett autóba sem. Csak `Paused`, `Finished`,
 * `Results` állapotból nyitható (az állapotgép őrfeltétele, W02;
 * DEF: a legacy fotómód-felülbírálása nem ellenőrizte a játékállapotot),
 * kilépéskor az előző állvány áll vissza (menedzser feladata).
 */

import type { GameState } from '../../core/state-machine';
import { RIG_LAYER_MASKS } from './layers';
import { clampRange, headingFromQuat, headingVector, lookAtQuat, rightVector } from './motion';
import type { CameraSettings } from './settings';
import { obbClearance, type CameraCollisionWorld } from './sweep';
import type { CameraInput, CameraPose, CameraRig, CameraView, MutableVec3, Vec3 } from './types';

/** Állapot-őr: szabad kamera csak ezekből az állapotokból nyitható. */
export function canOpenFreeCamera(state: GameState): boolean {
  return state === 'Paused' || state === 'Finished' || state === 'Results';
}

export interface FreeCameraMoveInput {
  /** Előre/hátra -1…1 a nézési irányban. */
  readonly forward01: number;
  /** Jobbra/balra -1…1. */
  readonly right01: number;
  /** Fel/le -1…1 világ-Y mentén. */
  readonly up01: number;
  /** Sebesség-szorzó (pl. gyors mozgás gombbal). */
  readonly speedScale?: number;
}

export class FreeCameraRig implements CameraRig {
  readonly id = 'free' as const;
  readonly external = true;
  readonly position: MutableVec3 = { x: 0, y: 2, z: 6 };
  yawRad = 0;
  pitchRad = 0;

  private readonly forward: MutableVec3 = { x: 0, y: 0, z: 0 };
  private readonly right: MutableVec3 = { x: 0, y: 0, z: 0 };
  private readonly candidate: MutableVec3 = { x: 0, y: 0, z: 0 };
  private readonly target: MutableVec3 = { x: 0, y: 0, z: 0 };

  constructor(
    private readonly settings: CameraSettings,
    private readonly world: CameraCollisionWorld,
  ) {}

  /** Nyitáskor az autó mögé, az autó irányába nézve áll be. */
  reset(view: CameraView): void {
    const headingRad = headingFromQuat(view.carOrientation);
    headingVector(headingRad, this.forward);
    this.position.x = view.carPosition.x - this.forward.x * 7;
    this.position.y = view.carPosition.y + 2.2;
    this.position.z = view.carPosition.z - this.forward.z * 7;
    this.yawRad = headingRad;
    this.pitchRad = -0.1;
    // Ha a kiinduló hely ütközne, a motorháztető-horgony fölé emeljük.
    if (!this.isFree(view, this.position)) {
      this.position.x = view.carPosition.x;
      this.position.y = view.carPosition.y + 3;
      this.position.z = view.carPosition.z;
    }
  }

  rotate(deltaYawRad: number, deltaPitchRad: number): void {
    this.yawRad += deltaYawRad;
    const maxPitchRad = (85 * Math.PI) / 180;
    this.pitchRad = clampRange(this.pitchRad + deltaPitchRad, -maxPitchRad, maxPitchRad);
  }

  /**
   * Mozgatás ütközés-korláttal: a teljes lépés, ha szabad; különben
   * tengelyenkénti csúszás, végül a legnagyobb szabad hányad.
   * @returns a ténylegesen megtett út hossza [m]
   */
  move(view: CameraView, input: FreeCameraMoveInput, dtSec: number): number {
    const speedMps = this.settings.freeSpeedMps * (input.speedScale ?? 1);
    const stepM = speedMps * clampRange(dtSec, 0, 0.1);
    if (stepM <= 0) return 0;
    headingVector(this.yawRad, this.forward);
    rightVector(this.yawRad, this.right);
    const cosPitch = Math.cos(this.pitchRad);
    const deltaX =
      (this.forward.x * cosPitch * input.forward01 + this.right.x * input.right01) * stepM;
    const deltaY = (Math.sin(this.pitchRad) * input.forward01 + input.up01) * stepM;
    const deltaZ =
      (this.forward.z * cosPitch * input.forward01 + this.right.z * input.right01) * stepM;
    const startX = this.position.x;
    const startY = this.position.y;
    const startZ = this.position.z;
    // Teljes lépés, majd tengelyenkénti csúszás (allokáció nélkül).
    for (let attempt = 0; attempt < 5; attempt++) {
      const ax = attempt === 2 || attempt === 3 ? 0 : deltaX;
      const ay = attempt === 0 || attempt === 2 ? deltaY : 0;
      const az = attempt === 1 || attempt === 2 ? 0 : deltaZ;
      if (ax === 0 && ay === 0 && az === 0) continue;
      this.candidate.x = startX + ax;
      this.candidate.y = startY + ay;
      this.candidate.z = startZ + az;
      if (this.isFree(view, this.candidate)) {
        this.position.x = this.candidate.x;
        this.position.y = this.candidate.y;
        this.position.z = this.candidate.z;
        return Math.hypot(ax, ay, az);
      }
    }
    // Legnagyobb szabad hányad bináris kereséssel a teljes lépés mentén.
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 10; i++) {
      const mid = (lo + hi) / 2;
      this.candidate.x = startX + deltaX * mid;
      this.candidate.y = startY + deltaY * mid;
      this.candidate.z = startZ + deltaZ * mid;
      if (this.isFree(view, this.candidate)) lo = mid;
      else hi = mid;
    }
    this.position.x = startX + deltaX * lo;
    this.position.y = startY + deltaY * lo;
    this.position.z = startZ + deltaZ * lo;
    return Math.hypot(deltaX, deltaY, deltaZ) * lo;
  }

  update(view: CameraView, _frameDtSec: number, _input: CameraInput, out: CameraPose): void {
    void view;
    out.position.x = this.position.x;
    out.position.y = this.position.y;
    out.position.z = this.position.z;
    headingVector(this.yawRad, this.forward);
    const cosPitch = Math.cos(this.pitchRad);
    this.target.x = this.position.x + this.forward.x * cosPitch;
    this.target.y = this.position.y + Math.sin(this.pitchRad);
    this.target.z = this.position.z + this.forward.z * cosPitch;
    lookAtQuat(out.position, this.target, out.orientation);
    out.fovDeg = this.settings.freeFovDeg + this.settings.fovOffsetDeg;
    out.nearM = this.settings.nearExternalM;
    out.farM = this.settings.farM;
    out.layerMask = RIG_LAYER_MASKS.free;
  }

  /** Szabad-e a pont: ≥ sugár minden ütközőtől és a tiltott térfogattól. */
  private isFree(view: CameraView, point: Vec3): boolean {
    const radiusM = this.settings.freeRadiusM;
    return this.world.clearanceAt(point) >= radiusM && obbClearance(view.keepOut, point) >= radiusM;
  }
}
