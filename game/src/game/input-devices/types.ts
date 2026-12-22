/**
 * Eszközréteg (W07 4.2): DOM-függő réteg a game/ alatt. A szerkezeti
 * (structural) interfészek miatt Node-ban, hamis eszközökkel is
 * tesztelhető; a valódi böngészős bekötés a kompozíciós gyökér dolga.
 * Fali óra csak itt lehet; a tick-bélyegzés a sim/input/tick-stamp.
 */

import type { TimedInputEvent } from '../../sim/input/tick-stamp';

export interface KeyEventLike {
  readonly code: string;
  readonly repeat: boolean;
  readonly timeStamp: number;
  preventDefault(): void;
}

export interface PointerEventLike {
  readonly pointerId: number;
  readonly clientX: number;
  readonly clientY: number;
  readonly timeStamp: number;
  preventDefault(): void;
}

export type DeviceEventHandler = (event: never) => void;

export interface EventTargetLike {
  addEventListener(type: string, handler: (event: never) => void): void;
  removeEventListener(type: string, handler: (event: never) => void): void;
}

export interface GamepadButtonLike {
  readonly value: number;
  readonly pressed: boolean;
}

export interface GamepadLike {
  readonly id: string;
  readonly index: number;
  readonly connected: boolean;
  readonly mapping: string;
  readonly axes: readonly number[];
  readonly buttons: readonly GamepadButtonLike[];
  readonly vibrationActuator?: {
    playEffect(
      type: string,
      params: {
        duration: number;
        strongMagnitude: number;
        weakMagnitude: number;
      },
    ): Promise<string>;
  };
}

/** Rezgés-visszajelzés eseményei (W07 4.4): rázókő, blokkolás, kipörgés. */
export type RumbleEvent = 'rumbleStrip' | 'wheelLock' | 'wheelSpin' | 'impact';

export const RUMBLE_PRESETS: Readonly<
  Record<RumbleEvent, { durationMs: number; strong: number; weak: number }>
> = {
  rumbleStrip: { durationMs: 120, strong: 0.25, weak: 0.6 },
  wheelLock: { durationMs: 90, strong: 0.5, weak: 0.3 },
  wheelSpin: { durationMs: 90, strong: 0.15, weak: 0.7 },
  impact: { durationMs: 220, strong: 1, weak: 0.6 },
};

export type { TimedInputEvent };
