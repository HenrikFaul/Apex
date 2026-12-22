/**
 * sim/input: bemeneti profilréteg és szabályok (W07).
 * Determinisztikus, DOM- és fali óra mentes; az eszközréteg a
 * game/input-devices alatt van, a segédek a sim/assist alatt.
 */

export * from './types';
export * from './curves';
export * from './profile-data';
export { KeyboardProfile } from './keyboard-profile';
export {
  GamepadProfile,
  TouchProfile,
  WheelProfile,
  type SteeringTorqueSignal,
} from './analog-profile';
export { InputSystem, type InputSystemEvents } from './arbitration';
export * from './bindings';
export * from './frame';
export * from './tick-stamp';
export * from './latency';
export * from './telemetry-channels';
export * from './probes';

import { GamepadProfile, TouchProfile, WheelProfile } from './analog-profile';
import { KeyboardProfile } from './keyboard-profile';
import {
  DEFAULT_GAMEPAD_PROFILE,
  DEFAULT_KEYBOARD_PROFILE,
  DEFAULT_TOUCH_PROFILE,
  DEFAULT_WHEEL_PROFILE,
} from './profile-data';
import type { DeviceKind, InputProfile } from './types';

/** Alapértelmezett profilkészlet mind a négy eszközre. */
export function createDefaultProfiles(): Record<DeviceKind, InputProfile> {
  return {
    keyboard: new KeyboardProfile(DEFAULT_KEYBOARD_PROFILE),
    gamepad: new GamepadProfile(DEFAULT_GAMEPAD_PROFILE),
    wheel: new WheelProfile(DEFAULT_WHEEL_PROFILE),
    touch: new TouchProfile(DEFAULT_TOUCH_PROFILE),
  };
}
