/**
 * Újrakiosztás adatmodellje (W07 4.9, T-W07-10). A beállítás-felület
 * W17; itt a műveletlista, az alapértelmezések, az ütközés-felismerés
 * és a visszaállítás készül el. Billentyűnél fizikai kód (KeyboardEvent.code),
 * kiosztásfüggetlen.
 */

import { INPUT_ACTIONS, type DeviceKind, type InputAction } from './types';

/** Művelet -> hozzárendelt kódok (több kód egy művelethez megengedett). */
export type Bindings = Readonly<Record<InputAction, readonly string[]>>;

export const DEFAULT_KEYBOARD_BINDINGS: Bindings = {
  steerLeft: ['KeyA', 'ArrowLeft'],
  steerRight: ['KeyD', 'ArrowRight'],
  throttle: ['KeyW', 'ArrowUp'],
  brake: ['KeyS', 'ArrowDown'],
  handbrake: ['Space'],
  gearUp: ['KeyE', 'ShiftRight'],
  gearDown: ['KeyQ', 'ShiftLeft'],
  drs: ['KeyF'],
  lookBack: ['KeyC'],
  camera: ['KeyV'],
  pause: ['Escape', 'KeyP'],
  reset: ['KeyR'],
};

/** Szabványos kontroller-kiosztás (W3C standard mapping gombindexek). */
export const DEFAULT_GAMEPAD_BINDINGS: Bindings = {
  steerLeft: ['axis0-'],
  steerRight: ['axis0+'],
  throttle: ['button7'],
  brake: ['button6'],
  handbrake: ['button0'],
  gearUp: ['button5'],
  gearDown: ['button4'],
  drs: ['button3'],
  lookBack: ['button2'],
  camera: ['button1'],
  pause: ['button9'],
  reset: ['button8'],
};

export const DEFAULT_WHEEL_BINDINGS: Bindings = {
  steerLeft: ['axis0-'],
  steerRight: ['axis0+'],
  throttle: ['axis2'],
  brake: ['axis3'],
  handbrake: ['button0'],
  gearUp: ['button5'],
  gearDown: ['button4'],
  drs: ['button3'],
  lookBack: ['button2'],
  camera: ['button1'],
  pause: ['button9'],
  reset: ['button8'],
};

export const DEFAULT_TOUCH_BINDINGS: Bindings = {
  steerLeft: ['zone:steer-'],
  steerRight: ['zone:steer+'],
  throttle: ['zone:throttle'],
  brake: ['zone:brake'],
  handbrake: ['zone:handbrake'],
  gearUp: ['zone:gearUp'],
  gearDown: ['zone:gearDown'],
  drs: ['zone:drs'],
  lookBack: ['zone:lookBack'],
  camera: ['zone:camera'],
  pause: ['zone:pause'],
  reset: ['zone:reset'],
};

export function defaultBindings(device: DeviceKind): Bindings {
  switch (device) {
    case 'keyboard':
      return DEFAULT_KEYBOARD_BINDINGS;
    case 'gamepad':
      return DEFAULT_GAMEPAD_BINDINGS;
    case 'wheel':
      return DEFAULT_WHEEL_BINDINGS;
    case 'touch':
      return DEFAULT_TOUCH_BINDINGS;
  }
}

export interface BindingConflict {
  readonly code: string;
  readonly actions: readonly InputAction[];
}

/** Ütközés: egy kód két vagy több művelethez rendelve. */
export function findBindingConflicts(bindings: Bindings): BindingConflict[] {
  const byCode = new Map<string, InputAction[]>();
  for (const action of INPUT_ACTIONS) {
    for (const code of bindings[action]) {
      const list = byCode.get(code);
      if (list === undefined) byCode.set(code, [action]);
      else if (!list.includes(action)) list.push(action);
    }
  }
  const conflicts: BindingConflict[] = [];
  for (const [code, actions] of byCode) {
    if (actions.length > 1) conflicts.push({ code, actions });
  }
  conflicts.sort((a, b) => a.code.localeCompare(b.code));
  return conflicts;
}

/**
 * Új hozzárendelés: a kódot levesszük minden más műveletről (nincs
 * csendes ütközés), és a művelet elsődleges kódja lesz.
 */
export function rebind(bindings: Bindings, action: InputAction, code: string): Bindings {
  const next = {} as Record<InputAction, readonly string[]>;
  for (const a of INPUT_ACTIONS) {
    const codes = bindings[a].filter((c) => c !== code);
    next[a] = a === action ? [code, ...codes] : codes;
  }
  return next;
}

/** Alapértelmezések visszaállítása (friss másolat, nem a konstans). */
export function resetBindings(device: DeviceKind): Bindings {
  const defaults = defaultBindings(device);
  const copy = {} as Record<InputAction, readonly string[]>;
  for (const action of INPUT_ACTIONS) copy[action] = [...defaults[action]];
  return copy;
}

/** Hozzárendelés-adat validálása (mentésből töltés, W20). */
export function validateBindings(data: unknown): string[] {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return ['bindings: objektum kell'];
  }
  const obj = data as Record<string, unknown>;
  const issues: string[] = [];
  for (const action of INPUT_ACTIONS) {
    const codes = obj[action];
    if (!Array.isArray(codes) || codes.some((c) => typeof c !== 'string' || c.length === 0)) {
      issues.push(`${action}: nem üres kódok listája kell`);
    }
  }
  for (const key of Object.keys(obj)) {
    if (!(INPUT_ACTIONS as readonly string[]).includes(key)) {
      issues.push(`${key}: ismeretlen művelet`);
    }
  }
  return issues;
}
