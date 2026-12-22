/**
 * Profil-adatok (W07 4.3-4.4): minden küszöb és ráta névvel,
 * mértékegységgel, adatfájlban (data/input-profiles/<eszköz>.json,
 * séma: schemas/input-profile.schema.json). Itt az alapértékek és a
 * futásidejű validálás; hibás adat explicit hiba, nincs néma tartalék.
 */

import type { SpeedRangePoint } from './curves';
import type { DeviceKind } from './types';

export type PedalPriority = 'brake' | 'throttle' | 'both';

export interface KeyboardProfileData {
  readonly device: 'keyboard';
  /** Kormány felfutása teljes kitérésig, s (W07 4.3). */
  readonly steerAttackSec: number;
  /** Kormány elengedése középre, s. */
  readonly steerReleaseSec: number;
  /** Ellenirány: teljes kitérésről nulláig, s. */
  readonly counterSteerToZeroSec: number;
  readonly throttleAttackSec: number;
  readonly throttleReleaseSec: number;
  readonly brakeAttackSec: number;
  readonly brakeReleaseSec: number;
  readonly handbrakeAttackSec: number;
  readonly handbrakeReleaseSec: number;
  /** Sebességfüggő kormánytartomány: explicit segéd, kikapcsolható. */
  readonly speedRangeEnabled: boolean;
  readonly speedRangePoints: readonly SpeedRangePoint[];
  readonly pedalPriority: PedalPriority;
}

export interface GamepadProfileData {
  readonly device: 'gamepad';
  readonly stickInnerDeadzone: number;
  readonly stickOuterDeadzone: number;
  readonly stickExponent: number;
  readonly triggerDeadzone: number;
  readonly triggerExponent: number;
  /** Egyetlen megengedett simítás irányonként (W07 6); 0 = nincs. */
  readonly smoothingTauSec: number;
  readonly pedalPriority: PedalPriority;
}

export interface AxisCalibration {
  readonly min: number;
  readonly center: number;
  readonly max: number;
}

export interface PedalCalibration {
  readonly min: number;
  readonly max: number;
}

export interface WheelProfileData {
  readonly device: 'wheel';
  readonly steerCalibration: AxisCalibration;
  /** Eszköz forgástartománya, fok (pl. 900). */
  readonly deviceRangeDeg: number;
  /** Jármű kormánytartománya, fok (pl. GT3 540). */
  readonly vehicleRangeDeg: number;
  readonly throttleCalibration: PedalCalibration;
  readonly brakeCalibration: PedalCalibration;
  readonly clutchCalibration: PedalCalibration;
  readonly pedalDeadzone: number;
  readonly pedalExponent: number;
  readonly smoothingTauSec: number;
  readonly pedalPriority: PedalPriority;
  /**
   * Erő-visszacsatolás: a webes kontroller-interfész csak rezgést ad,
   * valódi nyomatékot nem (W07 4.4). Ez a mező őszintén false, amíg
   * fizikai eszközzel nem teszteltük; a kormánynyomaték jele ki van
   * vezetve (analog-profile SteeringTorqueSignal).
   */
  readonly forceFeedbackSupported: false;
}

export interface TouchProfileData {
  readonly device: 'touch';
  readonly steerDeadzone: number;
  readonly steerExponent: number;
  readonly pedalDeadzone: number;
  readonly pedalExponent: number;
  /** Automata gáz: gáz=1, amíg a fék nem aktív (választható, W07 4.4). */
  readonly autoThrottle: boolean;
  /** Döntéses kormányzás a csúszka helyett (választható). */
  readonly tiltSteering: boolean;
  readonly tiltFullLockDeg: number;
  readonly smoothingTauSec: number;
  readonly pedalPriority: PedalPriority;
}

export type InputProfileData =
  KeyboardProfileData | GamepadProfileData | WheelProfileData | TouchProfileData;

export const DEFAULT_KEYBOARD_PROFILE: KeyboardProfileData = {
  device: 'keyboard',
  steerAttackSec: 0.22,
  steerReleaseSec: 0.16,
  counterSteerToZeroSec: 0.12,
  throttleAttackSec: 0.2,
  throttleReleaseSec: 0.1,
  brakeAttackSec: 0.12,
  brakeReleaseSec: 0.08,
  handbrakeAttackSec: 0.08,
  handbrakeReleaseSec: 0.08,
  speedRangeEnabled: true,
  speedRangePoints: [
    { speedKmh: 0, range01: 1 },
    { speedKmh: 60, range01: 1 },
    { speedKmh: 120, range01: 0.72 },
    { speedKmh: 180, range01: 0.5 },
    { speedKmh: 250, range01: 0.35 },
    { speedKmh: 320, range01: 0.3 },
  ],
  pedalPriority: 'brake',
};

export const DEFAULT_GAMEPAD_PROFILE: GamepadProfileData = {
  device: 'gamepad',
  stickInnerDeadzone: 0.08,
  stickOuterDeadzone: 0.97,
  stickExponent: 1.6,
  triggerDeadzone: 0.02,
  triggerExponent: 1,
  smoothingTauSec: 0,
  pedalPriority: 'brake',
};

export const DEFAULT_WHEEL_PROFILE: WheelProfileData = {
  device: 'wheel',
  steerCalibration: { min: -1, center: 0, max: 1 },
  deviceRangeDeg: 900,
  vehicleRangeDeg: 540,
  throttleCalibration: { min: 0, max: 1 },
  brakeCalibration: { min: 0, max: 1 },
  clutchCalibration: { min: 0, max: 1 },
  pedalDeadzone: 0.02,
  pedalExponent: 1,
  smoothingTauSec: 0,
  pedalPriority: 'both',
  forceFeedbackSupported: false,
};

export const DEFAULT_TOUCH_PROFILE: TouchProfileData = {
  device: 'touch',
  steerDeadzone: 0.04,
  steerExponent: 1.2,
  pedalDeadzone: 0.02,
  pedalExponent: 1,
  autoThrottle: false,
  tiltSteering: false,
  tiltFullLockDeg: 35,
  smoothingTauSec: 0,
  pedalPriority: 'brake',
};

export function defaultProfileData(device: DeviceKind): InputProfileData {
  switch (device) {
    case 'keyboard':
      return DEFAULT_KEYBOARD_PROFILE;
    case 'gamepad':
      return DEFAULT_GAMEPAD_PROFILE;
    case 'wheel':
      return DEFAULT_WHEEL_PROFILE;
    case 'touch':
      return DEFAULT_TOUCH_PROFILE;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function checkNumber(
  issues: string[],
  obj: Record<string, unknown>,
  field: string,
  min: number,
  max: number,
): void {
  const value = obj[field];
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    issues.push(`${field}: véges szám kell [${min}, ${max}] tartományban`);
  }
}

function checkPriority(issues: string[], obj: Record<string, unknown>): void {
  const value = obj['pedalPriority'];
  if (value !== 'brake' && value !== 'throttle' && value !== 'both') {
    issues.push('pedalPriority: brake | throttle | both kell');
  }
}

function validateKeyboard(obj: Record<string, unknown>, issues: string[]): void {
  for (const field of [
    'steerAttackSec',
    'steerReleaseSec',
    'counterSteerToZeroSec',
    'throttleAttackSec',
    'throttleReleaseSec',
    'brakeAttackSec',
    'brakeReleaseSec',
    'handbrakeAttackSec',
    'handbrakeReleaseSec',
  ]) {
    checkNumber(issues, obj, field, 0.01, 2);
  }
  if (typeof obj['speedRangeEnabled'] !== 'boolean') {
    issues.push('speedRangeEnabled: boolean kell');
  }
  const points = obj['speedRangePoints'];
  if (!Array.isArray(points) || points.length < 2) {
    issues.push('speedRangePoints: legalább 2 pont kell');
  } else {
    let prevSpeed = -1;
    for (const point of points) {
      if (!isRecord(point)) {
        issues.push('speedRangePoints: minden pont objektum kell');
        break;
      }
      checkNumber(issues, point, 'speedKmh', 0, 400);
      checkNumber(issues, point, 'range01', 0.05, 1);
      const speed = point['speedKmh'];
      if (typeof speed === 'number') {
        if (speed <= prevSpeed) issues.push('speedRangePoints: sebesség szerint növekvő kell');
        prevSpeed = speed;
      }
    }
  }
  checkPriority(issues, obj);
}

function validateGamepad(obj: Record<string, unknown>, issues: string[]): void {
  checkNumber(issues, obj, 'stickInnerDeadzone', 0, 0.5);
  checkNumber(issues, obj, 'stickOuterDeadzone', 0.5, 1);
  checkNumber(issues, obj, 'stickExponent', 0.3, 4);
  checkNumber(issues, obj, 'triggerDeadzone', 0, 0.5);
  checkNumber(issues, obj, 'triggerExponent', 0.3, 4);
  checkNumber(issues, obj, 'smoothingTauSec', 0, 0.2);
  const inner = obj['stickInnerDeadzone'];
  const outer = obj['stickOuterDeadzone'];
  if (typeof inner === 'number' && typeof outer === 'number' && outer <= inner) {
    issues.push('stickOuterDeadzone: nagyobb kell legyen a belső holtzónánál');
  }
  checkPriority(issues, obj);
}

function validateCalibration(
  issues: string[],
  obj: Record<string, unknown>,
  field: string,
  withCenter: boolean,
): void {
  const cal = obj[field];
  if (!isRecord(cal)) {
    issues.push(`${field}: kalibrációs objektum kell`);
    return;
  }
  checkNumber(issues, cal, 'min', -2, 2);
  checkNumber(issues, cal, 'max', -2, 2);
  if (withCenter) checkNumber(issues, cal, 'center', -2, 2);
  const min = cal['min'];
  const max = cal['max'];
  const center = cal['center'];
  if (typeof min === 'number' && typeof max === 'number' && max <= min) {
    issues.push(`${field}: max > min kell`);
  }
  if (
    withCenter &&
    typeof min === 'number' &&
    typeof max === 'number' &&
    typeof center === 'number' &&
    (center <= min || center >= max)
  ) {
    issues.push(`${field}: center a (min, max) tartományban kell legyen`);
  }
}

function validateWheel(obj: Record<string, unknown>, issues: string[]): void {
  validateCalibration(issues, obj, 'steerCalibration', true);
  validateCalibration(issues, obj, 'throttleCalibration', false);
  validateCalibration(issues, obj, 'brakeCalibration', false);
  validateCalibration(issues, obj, 'clutchCalibration', false);
  checkNumber(issues, obj, 'deviceRangeDeg', 90, 1440);
  checkNumber(issues, obj, 'vehicleRangeDeg', 90, 1440);
  checkNumber(issues, obj, 'pedalDeadzone', 0, 0.5);
  checkNumber(issues, obj, 'pedalExponent', 0.3, 4);
  checkNumber(issues, obj, 'smoothingTauSec', 0, 0.2);
  if (obj['forceFeedbackSupported'] !== false) {
    issues.push('forceFeedbackSupported: weben false (W07 4.4, fizikai teszt nélkül)');
  }
  checkPriority(issues, obj);
}

function validateTouch(obj: Record<string, unknown>, issues: string[]): void {
  checkNumber(issues, obj, 'steerDeadzone', 0, 0.5);
  checkNumber(issues, obj, 'steerExponent', 0.3, 4);
  checkNumber(issues, obj, 'pedalDeadzone', 0, 0.5);
  checkNumber(issues, obj, 'pedalExponent', 0.3, 4);
  checkNumber(issues, obj, 'tiltFullLockDeg', 5, 90);
  checkNumber(issues, obj, 'smoothingTauSec', 0, 0.2);
  if (typeof obj['autoThrottle'] !== 'boolean') issues.push('autoThrottle: boolean kell');
  if (typeof obj['tiltSteering'] !== 'boolean') issues.push('tiltSteering: boolean kell');
  checkPriority(issues, obj);
}

/** Profil-adat validálása; üres lista = érvényes. */
export function validateProfileData(device: DeviceKind, data: unknown): string[] {
  if (!isRecord(data)) return ['profil: objektum kell'];
  const issues: string[] = [];
  if (data['device'] !== device) issues.push(`device: '${device}' kell`);
  switch (device) {
    case 'keyboard':
      validateKeyboard(data, issues);
      break;
    case 'gamepad':
      validateGamepad(data, issues);
      break;
    case 'wheel':
      validateWheel(data, issues);
      break;
    case 'touch':
      validateTouch(data, issues);
      break;
  }
  return issues;
}
