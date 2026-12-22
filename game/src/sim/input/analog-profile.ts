/**
 * Analóg profilok: kontroller, kormány, érintő (W07 4.4).
 * Alapból nincs simítás; ha be van kapcsolva, irányonként egyetlen
 * exponenciális fokozat lehet (W07 6: második simító réteg tilos).
 */

import {
  applyDeadzoneCurve,
  applyTriggerCurve,
  calibrateAxis,
  calibratePedal,
  clamp,
  mapWheelRange,
  sanitizeAxis,
} from './curves';
import type {
  GamepadProfileData,
  PedalPriority,
  TouchProfileData,
  WheelProfileData,
} from './profile-data';
import type { DriverCommand, InputProfile, RawDeviceFrame } from './types';

/** Egyetlen simító fokozat; tau=0 esetén átlátszó. */
class Smoother {
  private value = 0;
  private initialized = false;

  reset(): void {
    this.value = 0;
    this.initialized = false;
  }

  step(target: number, tauSec: number, dtSec: number): number {
    if (tauSec <= 0 || dtSec <= 0) {
      this.value = target;
      this.initialized = true;
      return target;
    }
    if (!this.initialized) {
      this.value = target;
      this.initialized = true;
      return target;
    }
    const alpha = 1 - Math.exp(-dtSec / tauSec);
    this.value += (target - this.value) * alpha;
    return this.value;
  }
}

function applyPedalPriority(
  throttle: number,
  brake: number,
  priority: PedalPriority,
  out: { throttle: number; brake: number },
): void {
  out.throttle = throttle;
  out.brake = brake;
  if (throttle > 0 && brake > 0) {
    if (priority === 'brake') out.throttle = 0;
    else if (priority === 'throttle') out.brake = 0;
  }
}

function finishCommand(
  raw: RawDeviceFrame,
  steer: number,
  throttle: number,
  brake: number,
  handbrake: number,
  out: DriverCommand,
): void {
  out.steer = clamp(steer, -1, 1);
  out.throttle = clamp(throttle, 0, 1);
  out.brake = clamp(brake, 0, 1);
  out.handbrake = clamp(handbrake, 0, 1);
  out.gearRequest = raw.gearUpEdge ? 1 : raw.gearDownEdge ? -1 : 0;
  out.drs = raw.drsHeld;
}

export class GamepadProfile implements InputProfile {
  readonly device = 'gamepad' as const;
  private readonly data: GamepadProfileData;
  private readonly steerSmoother = new Smoother();
  private readonly pedals = { throttle: 0, brake: 0 };

  constructor(data: GamepadProfileData) {
    this.data = data;
  }

  reset(): void {
    this.steerSmoother.reset();
  }

  step(raw: RawDeviceFrame, _speedMps: number, stepDtSec: number, out: DriverCommand): void {
    const d = this.data;
    const mapped = applyDeadzoneCurve(
      raw.steerAxis,
      d.stickInnerDeadzone,
      d.stickOuterDeadzone,
      d.stickExponent,
    );
    const steer = this.steerSmoother.step(mapped, d.smoothingTauSec, stepDtSec);
    const throttle = applyTriggerCurve(raw.throttleAxis, d.triggerDeadzone, d.triggerExponent);
    const brake = applyTriggerCurve(raw.brakeAxis, d.triggerDeadzone, d.triggerExponent);
    applyPedalPriority(throttle, brake, d.pedalPriority, this.pedals);
    const handbrake = raw.handbrakeButton ? 1 : sanitizeAxis(raw.handbrakeAxis, 0, 1);
    finishCommand(raw, steer, this.pedals.throttle, this.pedals.brake, handbrake, out);
  }
}

/**
 * Kormánynyomaték-jel kivezetése jövőbeli erő-visszacsatoláshoz (W07 4.4):
 * a gumimodell visszatérítő nyomatéka Nm-ben. A webes felület ezt ma nem
 * tudja kijátszani (csak rezgés van); a jel telemetriára és későbbi
 * natív támogatásra szolgál.
 */
export interface SteeringTorqueSignal {
  aligningTorqueNm: number;
}

export class WheelProfile implements InputProfile {
  readonly device = 'wheel' as const;
  private readonly data: WheelProfileData;
  private readonly steerSmoother = new Smoother();
  private readonly pedals = { throttle: 0, brake: 0 };
  /** Kivezetett nyomatékjel; a fizika/segédréteg írja, az eszközréteg olvassa. */
  readonly torqueSignal: SteeringTorqueSignal = { aligningTorqueNm: 0 };
  /** Kuplung-állás [0, 1]; H-váltó/kuplung csak fizikai teszt után támogatott. */
  clutch01 = 0;

  constructor(data: WheelProfileData) {
    this.data = data;
  }

  reset(): void {
    this.steerSmoother.reset();
    this.clutch01 = 0;
    this.torqueSignal.aligningTorqueNm = 0;
  }

  step(raw: RawDeviceFrame, _speedMps: number, stepDtSec: number, out: DriverCommand): void {
    const d = this.data;
    const cal = d.steerCalibration;
    const calibrated = calibrateAxis(raw.steerAxis, cal.min, cal.center, cal.max);
    const mapped = mapWheelRange(calibrated, d.deviceRangeDeg, d.vehicleRangeDeg);
    const steer = this.steerSmoother.step(mapped, d.smoothingTauSec, stepDtSec);
    const throttle = applyTriggerCurve(
      calibratePedal(raw.throttleAxis, d.throttleCalibration.min, d.throttleCalibration.max),
      d.pedalDeadzone,
      d.pedalExponent,
    );
    const brake = applyTriggerCurve(
      calibratePedal(raw.brakeAxis, d.brakeCalibration.min, d.brakeCalibration.max),
      d.pedalDeadzone,
      d.pedalExponent,
    );
    applyPedalPriority(throttle, brake, d.pedalPriority, this.pedals);
    const handbrake = raw.handbrakeButton ? 1 : sanitizeAxis(raw.handbrakeAxis, 0, 1);
    finishCommand(raw, steer, this.pedals.throttle, this.pedals.brake, handbrake, out);
  }

  /** Kuplungtengely feldolgozása (nyers érték az eszközrétegtől). */
  setClutchAxis(rawValue: number): void {
    const cal = this.data.clutchCalibration;
    this.clutch01 = calibratePedal(rawValue, cal.min, cal.max);
  }
}

export class TouchProfile implements InputProfile {
  readonly device = 'touch' as const;
  private readonly data: TouchProfileData;
  private readonly steerSmoother = new Smoother();
  private readonly pedals = { throttle: 0, brake: 0 };

  constructor(data: TouchProfileData) {
    this.data = data;
  }

  reset(): void {
    this.steerSmoother.reset();
  }

  /** Döntés (gamma, fok) -> kormánytengely [-1, 1], ha tiltSteering aktív. */
  tiltToSteerAxis(gammaDeg: number): number {
    if (!Number.isFinite(gammaDeg)) return 0;
    return clamp(gammaDeg / this.data.tiltFullLockDeg, -1, 1);
  }

  step(raw: RawDeviceFrame, _speedMps: number, stepDtSec: number, out: DriverCommand): void {
    const d = this.data;
    const mapped = applyDeadzoneCurve(raw.steerAxis, d.steerDeadzone, 1, d.steerExponent);
    const steer = this.steerSmoother.step(mapped, d.smoothingTauSec, stepDtSec);
    let throttle = applyTriggerCurve(raw.throttleAxis, d.pedalDeadzone, d.pedalExponent);
    const brake = applyTriggerCurve(raw.brakeAxis, d.pedalDeadzone, d.pedalExponent);
    if (d.autoThrottle && brake <= 0) throttle = 1;
    applyPedalPriority(throttle, brake, d.pedalPriority, this.pedals);
    const handbrake = raw.handbrakeButton ? 1 : sanitizeAxis(raw.handbrakeAxis, 0, 1);
    finishCommand(raw, steer, this.pedals.throttle, this.pedals.brake, handbrake, out);
  }
}
