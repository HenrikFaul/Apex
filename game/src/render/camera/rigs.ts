/**
 * Kameraállványok (W08 4.2 és 4.5, T-W08-02 és T-W08-05): követő,
 * belső, motorháztető- és tetőkamera. Az állványok tiszta
 * függvényként tesztelhetők: bemenet (nézet, képkockaidő, belső
 * állapot), kimenet (póz); megjelenítő nélkül futnak.
 *
 * A követő kamera kívánt helye az autó keretében: hátra d(v), fel
 * h(v), oldalra a mért oldalgyorsulással arányosan a kanyar külső íve
 * felé (korlátozva ±0,8 m). A rugókar kritikusan csillapított,
 * sebesség-előrecsatolással; az iránykövetés 80–120 ms időállandójú
 * (a legacy 190–250 ms-os késése, DEF-012, ezzel zárul). A kívánt
 * helyet a tartalék-stratégia (fallback.ts) oldja fel ütközésmentes
 * helyre — minimális távolság kényszerítése nincs.
 */

import { lerp } from '../../core/interpolation';
import { RIG_LAYER_MASKS } from './layers';
import {
  CriticalSpring3,
  HeadingFollower,
  anchorToWorld,
  clampRange,
  dampToward,
  forwardFromQuat,
  headingFromQuat,
  headingVector,
  lookAtQuat,
  quatFromHeading,
  rightVector,
  smoothstep01,
} from './motion';
import { ChaseFallback, blankFallbackResult, type FallbackResult } from './fallback';
import type { CameraSettings } from './settings';
import type { CameraCollisionWorld } from './sweep';
import type {
  CameraInput,
  CameraPose,
  CameraRig,
  CameraRigId,
  CameraView,
  FallbackStage,
  MutableQuat,
  MutableVec3,
} from './types';

const DEG_TO_RAD = Math.PI / 180;

/** Kvaternió-szorzás kimeneti paraméterrel: out = a * b. */
export function quatMultiplyInto(a: MutableQuat, b: MutableQuat, out: MutableQuat): void {
  const ax = a.x;
  const ay = a.y;
  const az = a.z;
  const aw = a.w;
  const bx = b.x;
  const by = b.y;
  const bz = b.z;
  const bw = b.w;
  out.x = aw * bx + ax * bw + ay * bz - az * by;
  out.y = aw * by - ax * bz + ay * bw + az * bx;
  out.z = aw * bz + ax * by - ay * bx + az * bw;
  out.w = aw * bw - ax * bx - ay * by - az * bz;
}

export class ChaseRig implements CameraRig {
  readonly id = 'chase' as const;
  readonly external = true;
  /** Aktuális tartalék-lépcső (statisztikához és őrhöz). */
  stage: FallbackStage = 'full';
  /** Utolsó feloldás távolsága a legközelebbi ütközőtől [m]. */
  clearanceM = Infinity;

  private readonly spring: CriticalSpring3;
  private readonly headingFollower = new HeadingFollower();
  private readonly fallback: ChaseFallback;
  private readonly fallbackResult: FallbackResult = blankFallbackResult();
  private initialized = false;
  private smoothedDistanceM = 0;
  private previousLookBack01 = 0;
  private fovDeg: number;

  private readonly desired: MutableVec3 = { x: 0, y: 0, z: 0 };
  private readonly desiredVelocity: MutableVec3 = { x: 0, y: 0, z: 0 };
  private readonly pivot: MutableVec3 = { x: 0, y: 0, z: 0 };
  private readonly lookPoint: MutableVec3 = { x: 0, y: 0, z: 0 };
  private readonly forward: MutableVec3 = { x: 0, y: 0, z: 0 };
  private readonly right: MutableVec3 = { x: 0, y: 0, z: 0 };

  constructor(
    private readonly settings: CameraSettings,
    private readonly world: CameraCollisionWorld,
  ) {
    this.spring = new CriticalSpring3(settings.springOmegaRadPs);
    this.fallback = new ChaseFallback(settings);
    this.fovDeg = settings.fovBaseDeg;
  }

  /** Követett irány [rad] — méréshez (W08-G3) és diagnosztikához. */
  get followedHeadingRad(): number {
    return this.headingFollower.headingRad;
  }

  reset(view: CameraView): void {
    const carHeadingRad = headingFromQuat(view.carOrientation);
    this.headingFollower.reset(carHeadingRad);
    this.fallback.reset();
    this.stage = 'full';
    const preset = this.settings.chasePresets[this.settings.chasePreset];
    this.smoothedDistanceM = this.distanceForSpeed(
      view,
      preset.distanceAtRestM,
      preset.distanceAtSpeedM,
    );
    this.computeDesired(view, carHeadingRad, 0);
    this.spring.reset(this.desired, view.carVelocityMps);
    this.fovDeg = this.settings.fovBaseDeg + this.settings.fovOffsetDeg;
    this.previousLookBack01 = 0;
    this.initialized = true;
  }

  update(view: CameraView, frameDtSec: number, input: CameraInput, out: CameraPose): void {
    if (!this.initialized || view.jumped) this.reset(view);
    const s = this.settings;
    const dtSec = clampRange(frameDtSec, 0, 0.1);
    const carHeadingRad = headingFromQuat(view.carOrientation);
    const followedRad = this.headingFollower.step(
      carHeadingRad,
      view.carVelocityMps,
      s.headingTauSec,
      dtSec,
    );
    // Hátranézés íven: a kívánt hely az autó körül fordul el, a kar
    // hossza változatlan, így a kamera nem halad át a karosszérián.
    const lookBack01 = clampRange(input.lookBack01, 0, 1);
    const effectiveHeadingRad = followedRad + Math.PI * lookBack01;
    // Hátranézés forgási sebessége előrecsatoláshoz: enélkül a rugó
    // levágná az ívet a karosszéria felé.
    const lookBackRatePerSec = dtSec > 0 ? (lookBack01 - this.previousLookBack01) / dtSec : 0;
    this.previousLookBack01 = lookBack01;
    this.computeDesired(view, effectiveHeadingRad, dtSec, lookBackRatePerSec);
    this.spring.step(this.desired, this.desiredVelocity, dtSec);

    this.pivot.x = view.carPosition.x;
    this.pivot.y = view.carPosition.y + s.pivotHeightM;
    this.pivot.z = view.carPosition.z;
    this.fallback.resolve(
      view,
      this.world,
      this.pivot,
      this.spring.position,
      dtSec,
      out.position,
      this.fallbackResult,
    );
    this.stage = this.fallbackResult.stage;
    this.clearanceM = this.fallbackResult.clearanceM;

    this.computeLookPoint(view, carHeadingRad, input.lookBack01);
    lookAtQuat(out.position, this.lookPoint, out.orientation);

    const speed01 = smoothstep01(this.speedMps(view), 0, s.speedReferenceMps);
    const targetFovDeg = clampRange(
      lerp(s.fovBaseDeg, s.fovMaxDeg, speed01) + s.fovOffsetDeg,
      30,
      100,
    );
    this.fovDeg = dampToward(this.fovDeg, targetFovDeg, s.fovTauSec, dtSec);
    out.fovDeg = this.fovDeg;
    out.nearM = s.nearExternalM;
    out.farM = s.farM;
    out.layerMask = RIG_LAYER_MASKS.chase;
  }

  private speedMps(view: CameraView): number {
    return Math.hypot(view.carVelocityMps.x, view.carVelocityMps.z);
  }

  private distanceForSpeed(view: CameraView, atRestM: number, atSpeedM: number): number {
    const speed01 = smoothstep01(this.speedMps(view), 0, this.settings.speedReferenceMps);
    return lerp(atRestM, atSpeedM, speed01);
  }

  private computeDesired(
    view: CameraView,
    effectiveHeadingRad: number,
    dtSec: number,
    lookBackRatePerSec = 0,
  ): void {
    const s = this.settings;
    const preset = s.chasePresets[s.chasePreset];
    const speed01 = smoothstep01(this.speedMps(view), 0, s.speedReferenceMps);
    const targetDistanceM = lerp(preset.distanceAtRestM, preset.distanceAtSpeedM, speed01);
    // Kar rövidülése gyors (0,05 s), hosszabbodása lassabb (0,25 s).
    const tauSec =
      targetDistanceM < this.smoothedDistanceM ? s.armShortenTauSec : s.armLengthenTauSec;
    this.smoothedDistanceM =
      dtSec > 0
        ? dampToward(this.smoothedDistanceM, targetDistanceM, tauSec, dtSec)
        : targetDistanceM;
    const heightM = lerp(preset.heightAtRestM, preset.heightAtSpeedM, speed01);
    // Oldaleltolás a kanyar külső íve felé: jobb kanyarban (latAcc > 0)
    // a kamera balra tolódik.
    const lateralM = clampRange(
      -s.lateralOffsetGainMPerMps2 * view.latAccMps2,
      -s.lateralOffsetMaxM,
      s.lateralOffsetMaxM,
    );
    headingVector(effectiveHeadingRad, this.forward);
    rightVector(effectiveHeadingRad, this.right);
    const offsetX = -this.forward.x * this.smoothedDistanceM + this.right.x * lateralM;
    const offsetZ = -this.forward.z * this.smoothedDistanceM + this.right.z * lateralM;
    this.desired.x = view.carPosition.x + offsetX;
    this.desired.y = view.carPosition.y + heightM;
    this.desired.z = view.carPosition.z + offsetZ;
    // Kívánt hely sebessége előrecsatoláshoz: autósebesség + forgásból
    // származó tag (ω = (0, -yawRate, 0), mert az irány jobbra pozitív).
    const omegaY = -view.yawRateRadPs - Math.PI * lookBackRatePerSec;
    this.desiredVelocity.x = view.carVelocityMps.x + omegaY * offsetZ;
    this.desiredVelocity.y = view.carVelocityMps.y;
    this.desiredVelocity.z = view.carVelocityMps.z - omegaY * offsetX;
  }

  private computeLookPoint(view: CameraView, carHeadingRad: number, lookBack01: number): void {
    const s = this.settings;
    const speed01 = smoothstep01(this.speedMps(view), 0, s.speedReferenceMps);
    const lookAheadM = lerp(s.lookAheadAtRestM, s.lookAheadAtSpeedM, speed01);
    const lookHeadingRad = carHeadingRad + Math.PI * clampRange(lookBack01, 0, 1);
    headingVector(lookHeadingRad, this.forward);
    rightVector(carHeadingRad, this.right);
    // Nézési pont enyhén a kanyar belseje felé (hátranézésnél kikapcsol).
    const insideM =
      clampRange(s.lookInsideGainMPerMps2 * view.latAccMps2, -s.lookInsideMaxM, s.lookInsideMaxM) *
      (1 - clampRange(lookBack01, 0, 1));
    this.lookPoint.x = view.carPosition.x + this.forward.x * lookAheadM + this.right.x * insideM;
    this.lookPoint.y = view.carPosition.y + 0.8;
    this.lookPoint.z = view.carPosition.z + this.forward.z * lookAheadM + this.right.z * insideM;
  }
}

export type AnchoredRigId = Extract<CameraRigId, 'cockpit' | 'hood' | 'tcam'>;

/**
 * Horgony-alapú állványok (W08 4.5): belső, motorháztető, tető.
 * Merev rögzítés a járműadat horgonyához; belső nézetben fejmozgás a
 * gyorsulásokból (≤ 3 cm), választható kanyarba nézés (≤ 8°) és
 * horizont-rögzítés. Vágósík-trükk nincs: a kilátást a valódi belső
 * tér és a validált horgony adja (szélvédő-kúp ellenőrzése:
 * validate.ts).
 */
export class AnchoredRig implements CameraRig {
  readonly external = false;
  private readonly headOffset: MutableVec3 = { x: 0, y: 0, z: 0 };
  private readonly anchorLocal: MutableVec3 = { x: 0, y: 0, z: 0 };
  private readonly baseQuat: MutableQuat = { x: 0, y: 0, z: 0, w: 1 };
  private readonly localQuat: MutableQuat = { x: 0, y: 0, z: 0, w: 1 };
  private readonly forward: MutableVec3 = { x: 0, y: 0, z: 0 };
  private readonly yawQuat: MutableQuat = { x: 0, y: 0, z: 0, w: 1 };
  private readonly pitchQuat: MutableQuat = { x: 0, y: 0, z: 0, w: 1 };

  constructor(
    readonly id: AnchoredRigId,
    private readonly settings: CameraSettings,
  ) {}

  reset(): void {
    this.headOffset.x = 0;
    this.headOffset.y = 0;
    this.headOffset.z = 0;
  }

  update(view: CameraView, frameDtSec: number, input: CameraInput, out: CameraPose): void {
    const s = this.settings;
    const dtSec = clampRange(frameDtSec, 0, 0.1);
    const anchor =
      this.id === 'cockpit'
        ? view.anchors.cockpit
        : this.id === 'hood'
          ? view.anchors.hood
          : view.anchors.tcam;
    if (this.id === 'cockpit') this.stepHeadOffset(view, dtSec);
    this.anchorLocal.x = anchor.x + this.headOffset.x;
    this.anchorLocal.y = anchor.y + this.headOffset.y;
    this.anchorLocal.z = anchor.z + this.headOffset.z;
    anchorToWorld(view.carPosition, view.carOrientation, this.anchorLocal, out.position);

    const lookBackRad = Math.PI * clampRange(input.lookBack01, 0, 1);
    if (this.id === 'cockpit' && s.horizonLockEnabled) {
      this.horizonLockedOrientation(view, lookBackRad, out.orientation);
    } else {
      this.baseQuat.x = view.carOrientation.x;
      this.baseQuat.y = view.carOrientation.y;
      this.baseQuat.z = view.carOrientation.z;
      this.baseQuat.w = view.carOrientation.w;
      const yawRad = this.lookYawRad(view) + lookBackRad;
      // Helyi yaw az irány-konvenció szerint: forgatás Y körül -yaw szöggel.
      const pitchRad = this.id === 'tcam' ? -0.07 : 0;
      this.localQuatFromYawPitch(yawRad, pitchRad, this.localQuat);
      quatMultiplyInto(this.baseQuat, this.localQuat, out.orientation);
    }

    out.fovDeg =
      (this.id === 'cockpit' ? s.cockpitFovDeg : this.id === 'hood' ? s.hoodFovDeg : s.tcamFovDeg) +
      s.fovOffsetDeg;
    out.nearM = this.id === 'cockpit' ? s.nearCockpitM : s.nearExternalM;
    out.farM = s.farM;
    out.layerMask = RIG_LAYER_MASKS[this.id];
  }

  private lookYawRad(view: CameraView): number {
    const s = this.settings;
    if (this.id !== 'cockpit' || !s.lookIntoCornerEnabled) return 0;
    const maxRad = s.lookIntoCornerMaxDeg * DEG_TO_RAD;
    return clampRange(view.latAccMps2 * 0.006, -maxRad, maxRad);
  }

  private stepHeadOffset(view: CameraView, dtSec: number): void {
    const maxM = this.settings.headMoveMaxM;
    // Gyorsulás ellenében mozdul a fej: jobb kanyarban balra, fékezésnél előre.
    const targetX = clampRange(-view.latAccMps2 * 0.0015, -maxM, maxM);
    const targetZ = clampRange(view.longAccMps2 * 0.0015, -maxM, maxM);
    this.headOffset.x = dampToward(this.headOffset.x, targetX, 0.08, dtSec);
    this.headOffset.z = dampToward(this.headOffset.z, targetZ, 0.08, dtSec);
    const lengthM = Math.hypot(this.headOffset.x, this.headOffset.z);
    if (lengthM > maxM) {
      const scale = maxM / lengthM;
      this.headOffset.x *= scale;
      this.headOffset.z *= scale;
    }
  }

  private horizonLockedOrientation(view: CameraView, lookBackRad: number, out: MutableQuat): void {
    const carHeadingRad = headingFromQuat(view.carOrientation);
    forwardFromQuat(view.carOrientation, this.forward);
    const pitchRad = Math.asin(clampRange(this.forward.y, -1, 1));
    quatFromHeading(carHeadingRad + this.lookYawRad(view) + lookBackRad, this.baseQuat);
    this.localQuatFromYawPitch(0, pitchRad, this.localQuat);
    quatMultiplyInto(this.baseQuat, this.localQuat, out);
  }

  /** Helyi orientáció yaw (irány-konvenció) és pitch (fel pozitív) szögből. */
  private localQuatFromYawPitch(yawRad: number, pitchRad: number, out: MutableQuat): void {
    const halfYaw = -yawRad / 2;
    const halfPitch = pitchRad / 2;
    this.yawQuat.x = 0;
    this.yawQuat.y = Math.sin(halfYaw);
    this.yawQuat.z = 0;
    this.yawQuat.w = Math.cos(halfYaw);
    this.pitchQuat.x = Math.sin(halfPitch);
    this.pitchQuat.y = 0;
    this.pitchQuat.z = 0;
    this.pitchQuat.w = Math.cos(halfPitch);
    quatMultiplyInto(this.yawQuat, this.pitchQuat, out);
  }
}
