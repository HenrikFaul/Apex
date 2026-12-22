/**
 * game/input-devices: eszközréteg (W07 4.2). DOM-események és
 * kontroller-lekérdezés; a tick-bélyegzés és a profilok a sim/input
 * alatt vannak. Bekötés a kompozíciós gyökérben (game/app) történik.
 */

export * from './types';
export { KeyboardDevice } from './keyboard';
export { GamepadDevice, STANDARD_MAPPING, WHEEL_MAPPING } from './gamepad';
export { TouchDevice, DEFAULT_TOUCH_LAYOUT, type TouchLayout, type TouchZone } from './touch';
