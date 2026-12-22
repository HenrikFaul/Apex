/**
 * Billentyű-eszköz (W07 4.2): fizikai billentyűkód (KeyboardEvent.code,
 * kiosztásfüggetlen), az ismétlődő lenyomás-események figyelmen kívül
 * maradnak. Az események időbélyeggel gyűlnek a tick-bélyegzéshez;
 * a pillanatnyi állapot RawDeviceFrame-ként olvasható.
 */

import { DEFAULT_KEYBOARD_BINDINGS, type Bindings } from '../../sim/input/bindings';
import type { TimedInputEvent } from '../../sim/input/tick-stamp';
import {
  INPUT_ACTIONS,
  clearRawDeviceFrame,
  createRawDeviceFrame,
  type InputAction,
  type RawDeviceFrame,
} from '../../sim/input/types';
import type { EventTargetLike, KeyEventLike } from './types';

export class KeyboardDevice {
  private readonly bindings: Bindings;
  private readonly actionByCode = new Map<string, InputAction>();
  private readonly held = new Set<string>();
  private readonly events: TimedInputEvent[] = [];
  private target: EventTargetLike | null = null;
  private epochMs: number;
  /** Fókuszvesztés-jelzés a kompozíciós gyökérnek (szünet-kérés). */
  onFocusLost: (() => void) | null = null;

  constructor(bindings: Bindings = DEFAULT_KEYBOARD_BINDINGS, epochMs = 0) {
    this.bindings = bindings;
    this.epochMs = epochMs;
    for (const action of INPUT_ACTIONS) {
      for (const code of bindings[action]) this.actionByCode.set(code, action);
    }
  }

  /** Időalap beállítása (szimuláció kezdete, performance.now() ms). */
  setEpoch(epochMs: number): void {
    this.epochMs = epochMs;
  }

  attach(target: EventTargetLike): void {
    this.target = target;
    target.addEventListener('keydown', this.handleKeyDown as (event: never) => void);
    target.addEventListener('keyup', this.handleKeyUp as (event: never) => void);
    target.addEventListener('blur', this.handleBlur as (event: never) => void);
  }

  detach(): void {
    if (this.target === null) return;
    this.target.removeEventListener('keydown', this.handleKeyDown as (event: never) => void);
    this.target.removeEventListener('keyup', this.handleKeyUp as (event: never) => void);
    this.target.removeEventListener('blur', this.handleBlur as (event: never) => void);
    this.target = null;
    this.held.clear();
  }

  private readonly handleKeyDown = (event: KeyEventLike): void => {
    const action = this.actionByCode.get(event.code);
    if (action === undefined) return;
    event.preventDefault();
    // Ismétlődő lenyomás nem ad új élt (T-W07-01).
    if (event.repeat || this.held.has(event.code)) return;
    this.held.add(event.code);
    this.events.push({
      timeSec: (event.timeStamp - this.epochMs) / 1000,
      device: 'keyboard',
      action,
      value: 1,
      edge: 'down',
    });
  };

  private readonly handleKeyUp = (event: KeyEventLike): void => {
    const action = this.actionByCode.get(event.code);
    if (action === undefined) return;
    event.preventDefault();
    if (!this.held.delete(event.code)) return;
    // Csak akkor adunk felengedés-élt, ha a művelet egyetlen kódja sem tartott.
    if (this.isActionHeld(action)) return;
    this.events.push({
      timeSec: (event.timeStamp - this.epochMs) / 1000,
      device: 'keyboard',
      action,
      value: 0,
      edge: 'up',
    });
  };

  private readonly handleBlur = (): void => {
    this.held.clear();
    if (this.onFocusLost !== null) this.onFocusLost();
  };

  isActionHeld(action: InputAction): boolean {
    return this.bindings[action].some((code) => this.held.has(code));
  }

  /** Gyűjtött események elvétele tick-bélyegzéshez (üríti a sort). */
  drainEvents(): TimedInputEvent[] {
    const drained = this.events.splice(0, this.events.length);
    return drained;
  }

  /** Pillanatnyi nyers állapot (él-mezők nélkül; azokat az eseménysor adja). */
  snapshot(out: RawDeviceFrame): void {
    clearRawDeviceFrame(out);
    out.left = this.isActionHeld('steerLeft');
    out.right = this.isActionHeld('steerRight');
    out.throttleButton = this.isActionHeld('throttle');
    out.brakeButton = this.isActionHeld('brake');
    out.handbrakeButton = this.isActionHeld('handbrake');
    out.drsHeld = this.isActionHeld('drs');
    out.lookBackHeld = this.isActionHeld('lookBack');
  }

  createSnapshot(): RawDeviceFrame {
    const frame = createRawDeviceFrame();
    this.snapshot(frame);
    return frame;
  }
}
