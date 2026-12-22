/**
 * Bemeneti jelút típusai (W07 4.1, 12.1).
 *
 * Rétegek: eszköz (game/input-devices, DOM) -> tick-bélyegzett nyers minta
 * -> profil (sim/input) -> vezetői parancs -> segédek (sim/assist)
 * -> járműparancs -> fizika (W06). A fizikai mag nem ismeri az eszközt.
 *
 * Előjel-konvenció: steer +1 = jobbra, -1 = balra. Pedálok [0, 1].
 * Minden idő szimulációs idő (másodperc / tick); fali óra itt tilos.
 */

export type DeviceKind = 'keyboard' | 'gamepad' | 'wheel' | 'touch';

export const DEVICE_KINDS: readonly DeviceKind[] = ['keyboard', 'gamepad', 'wheel', 'touch'];

/** Újrakiosztható műveletek (W07 4.9). */
export type InputAction =
  | 'steerLeft'
  | 'steerRight'
  | 'throttle'
  | 'brake'
  | 'handbrake'
  | 'gearUp'
  | 'gearDown'
  | 'drs'
  | 'lookBack'
  | 'camera'
  | 'pause'
  | 'reset';

export const INPUT_ACTIONS: readonly InputAction[] = [
  'steerLeft',
  'steerRight',
  'throttle',
  'brake',
  'handbrake',
  'gearUp',
  'gearDown',
  'drs',
  'lookBack',
  'camera',
  'pause',
  'reset',
];

/** Művelet-bit az InputFrame.actionEdges mezőhöz (replay-kompakt). */
export const ACTION_BIT: Readonly<Record<InputAction, number>> = {
  steerLeft: 1 << 0,
  steerRight: 1 << 1,
  throttle: 1 << 2,
  brake: 1 << 3,
  handbrake: 1 << 4,
  gearUp: 1 << 5,
  gearDown: 1 << 6,
  drs: 1 << 7,
  lookBack: 1 << 8,
  camera: 1 << 9,
  pause: 1 << 10,
  reset: 1 << 11,
};

export type InputEdge = 'down' | 'up' | 'none';

/** Tick-bélyegzett nyers minta (W07 12.1); a parancsnapló egysége. */
export interface RawInputSample {
  readonly tick: number;
  readonly device: DeviceKind;
  readonly action: InputAction;
  /** Nyers érték: digitális 0/1, analóg -1..1 (pedál 0..1). */
  readonly value: number;
  readonly edge: InputEdge;
}

/**
 * Egy tickre érvényes nyers eszközállapot, a profil bemenete.
 * A digitális mezők billentyű/gomb, az analóg mezők tengely/ravasz.
 * Az él-mezőket az eszközréteg / arbitrázs számolja, nem a profil.
 */
export interface RawDeviceFrame {
  left: boolean;
  right: boolean;
  throttleButton: boolean;
  brakeButton: boolean;
  handbrakeButton: boolean;
  /** Analóg kormánytengely nyersen, -1..1 (kalibráció előtt). */
  steerAxis: number;
  throttleAxis: number;
  brakeAxis: number;
  handbrakeAxis: number;
  gearUpEdge: boolean;
  gearDownEdge: boolean;
  drsHeld: boolean;
  lookBackHeld: boolean;
  cameraEdge: boolean;
  pauseEdge: boolean;
  resetEdge: boolean;
}

export function createRawDeviceFrame(): RawDeviceFrame {
  return {
    left: false,
    right: false,
    throttleButton: false,
    brakeButton: false,
    handbrakeButton: false,
    steerAxis: 0,
    throttleAxis: 0,
    brakeAxis: 0,
    handbrakeAxis: 0,
    gearUpEdge: false,
    gearDownEdge: false,
    drsHeld: false,
    lookBackHeld: false,
    cameraEdge: false,
    pauseEdge: false,
    resetEdge: false,
  };
}

export function clearRawDeviceFrame(frame: RawDeviceFrame): void {
  frame.left = false;
  frame.right = false;
  frame.throttleButton = false;
  frame.brakeButton = false;
  frame.handbrakeButton = false;
  frame.steerAxis = 0;
  frame.throttleAxis = 0;
  frame.brakeAxis = 0;
  frame.handbrakeAxis = 0;
  frame.gearUpEdge = false;
  frame.gearDownEdge = false;
  frame.drsHeld = false;
  frame.lookBackHeld = false;
  frame.cameraEdge = false;
  frame.pauseEdge = false;
  frame.resetEdge = false;
}

export function copyRawDeviceFrame(from: RawDeviceFrame, to: RawDeviceFrame): void {
  to.left = from.left;
  to.right = from.right;
  to.throttleButton = from.throttleButton;
  to.brakeButton = from.brakeButton;
  to.handbrakeButton = from.handbrakeButton;
  to.steerAxis = from.steerAxis;
  to.throttleAxis = from.throttleAxis;
  to.brakeAxis = from.brakeAxis;
  to.handbrakeAxis = from.handbrakeAxis;
  to.gearUpEdge = from.gearUpEdge;
  to.gearDownEdge = from.gearDownEdge;
  to.drsHeld = from.drsHeld;
  to.lookBackHeld = from.lookBackHeld;
  to.cameraEdge = from.cameraEdge;
  to.pauseEdge = from.pauseEdge;
  to.resetEdge = from.resetEdge;
}

/** Semleges-e a nyers állapot (eszközváltás csak semlegesben, W07 4.6). */
export function isRawNeutral(frame: RawDeviceFrame, axisEpsilon = 0.05): boolean {
  return (
    !frame.left &&
    !frame.right &&
    !frame.throttleButton &&
    !frame.brakeButton &&
    !frame.handbrakeButton &&
    Math.abs(frame.steerAxis) <= axisEpsilon &&
    frame.throttleAxis <= axisEpsilon &&
    frame.brakeAxis <= axisEpsilon &&
    frame.handbrakeAxis <= axisEpsilon
  );
}

/** A profil kimenete (W07 12.1). Újrahasznosított objektum, forró úton nincs allokáció. */
export interface DriverCommand {
  steer: number;
  throttle: number;
  brake: number;
  handbrake: number;
  gearRequest: -1 | 0 | 1;
  drs: boolean;
}

export function createDriverCommand(): DriverCommand {
  return { steer: 0, throttle: 0, brake: 0, handbrake: 0, gearRequest: 0, drs: false };
}

export function neutralDriverCommand(out: DriverCommand): void {
  out.steer = 0;
  out.throttle = 0;
  out.brake = 0;
  out.handbrake = 0;
  out.gearRequest = 0;
  out.drs = false;
}

export function copyDriverCommand(from: DriverCommand, to: DriverCommand): void {
  to.steer = from.steer;
  to.throttle = from.throttle;
  to.brake = from.brake;
  to.handbrake = from.handbrake;
  to.gearRequest = from.gearRequest;
  to.drs = from.drs;
}

/**
 * Determinisztikus bemeneti keret egy 120 Hz-es szimulációs lépésre:
 * a profil utáni vezetői parancs + rajtzár-állapot + diszkrét élek.
 * Ez a replay rögzítési egysége (frame.ts); a segédek ebből és a
 * járműállapotból determinisztikusan számolnak tovább.
 */
export interface InputFrame {
  tick: number;
  device: DeviceKind;
  steer: number;
  throttle: number;
  brake: number;
  handbrake: number;
  gearRequest: -1 | 0 | 1;
  drs: boolean;
  /** ACTION_BIT maszk: ezen a ticken lenyomott diszkrét műveletek. */
  actionEdges: number;
  /** Rajtzár (W07 4.6): false esetén a gáz pörget, de hajtónyomaték nincs. */
  driveEnabled: boolean;
}

export function createInputFrame(): InputFrame {
  return {
    tick: 0,
    device: 'keyboard',
    steer: 0,
    throttle: 0,
    brake: 0,
    handbrake: 0,
    gearRequest: 0,
    drs: false,
    actionEdges: 0,
    driveEnabled: true,
  };
}

/** Profil-interfész: tiszta lépés szimulációs időben (W07 6). */
export interface InputProfile {
  readonly device: DeviceKind;
  reset(): void;
  step(raw: RawDeviceFrame, speedMps: number, stepDtSec: number, out: DriverCommand): void;
}
