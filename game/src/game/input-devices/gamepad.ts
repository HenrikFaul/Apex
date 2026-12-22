/**
 * Kontroller/kormány eszköz (W07 4.2, 4.4): lekérdezés képkockánként,
 * szabványos kiosztás (W3C standard mapping). A kormány is ezen az
 * interfészen át érkezik tengelyekként. Erő-visszacsatolás weben nincs,
 * csak rezgés (vibrationActuator) — ezt a dokumentáció őszintén közli.
 * Fizikai eszköz nélkül a kormány-kapuk NOT RUN.
 */

import { clearRawDeviceFrame, type DeviceKind, type RawDeviceFrame } from '../../sim/input/types';
import { RUMBLE_PRESETS, type GamepadLike, type RumbleEvent } from './types';

/** Szabványos kiosztás indexei. */
export const STANDARD_MAPPING = {
  steerAxis: 0,
  throttleButton: 7,
  brakeButton: 6,
  handbrakeButton: 0,
  gearUpButton: 5,
  gearDownButton: 4,
  drsButton: 3,
  lookBackButton: 2,
  cameraButton: 1,
  pauseButton: 9,
  resetButton: 8,
} as const;

/** Kormány-tengelyek alapértelmezett kiosztása (eszközfüggő, kalibrálandó). */
export const WHEEL_MAPPING = {
  steerAxis: 0,
  throttleAxis: 2,
  brakeAxis: 3,
  clutchAxis: 4,
  handbrakeButton: 0,
  gearUpButton: 5,
  gearDownButton: 4,
} as const;

export class GamepadDevice {
  readonly kind: Extract<DeviceKind, 'gamepad' | 'wheel'>;
  private readonly getGamepads: () => readonly (GamepadLike | null)[];
  private padIndex: number | null = null;
  private previousButtons: boolean[] = [];
  connected = false;
  deviceId = '';
  standardMapping = false;
  /** Kuplungtengely nyers értéke (kormány); feldolgozás a WheelProfile-ban. */
  clutchAxisRaw = 0;
  onDisconnected: (() => void) | null = null;

  constructor(
    kind: Extract<DeviceKind, 'gamepad' | 'wheel'>,
    getGamepads: () => readonly (GamepadLike | null)[],
  ) {
    this.kind = kind;
    this.getGamepads = getGamepads;
  }

  private currentPad(): GamepadLike | null {
    const pads = this.getGamepads();
    if (this.padIndex !== null) {
      const pad = pads[this.padIndex];
      if (pad !== null && pad !== undefined && pad.connected) return pad;
    }
    for (const pad of pads) {
      if (pad !== null && pad.connected) {
        this.padIndex = pad.index;
        return pad;
      }
    }
    return null;
  }

  private buttonValue(pad: GamepadLike, index: number): number {
    return pad.buttons[index]?.value ?? 0;
  }

  private buttonPressed(pad: GamepadLike, index: number): boolean {
    return pad.buttons[index]?.pressed ?? false;
  }

  private edge(pad: GamepadLike, index: number): boolean {
    const pressed = this.buttonPressed(pad, index);
    const was = this.previousButtons[index] ?? false;
    this.previousButtons[index] = pressed;
    return pressed && !was;
  }

  /**
   * Képkockánkénti lekérdezés. Visszaadja, van-e csatlakoztatott eszköz;
   * lecsatlakozáskor semleges állapotot ad és jelez.
   */
  poll(out: RawDeviceFrame): boolean {
    clearRawDeviceFrame(out);
    const pad = this.currentPad();
    if (pad === null) {
      if (this.connected) {
        this.connected = false;
        this.padIndex = null;
        this.previousButtons = [];
        if (this.onDisconnected !== null) this.onDisconnected();
      }
      return false;
    }
    this.connected = true;
    this.deviceId = pad.id;
    this.standardMapping = pad.mapping === 'standard';
    if (this.kind === 'wheel') this.pollWheel(pad, out);
    else this.pollGamepad(pad, out);
    return true;
  }

  private pollGamepad(pad: GamepadLike, out: RawDeviceFrame): void {
    const m = STANDARD_MAPPING;
    out.steerAxis = pad.axes[m.steerAxis] ?? 0;
    out.throttleAxis = this.buttonValue(pad, m.throttleButton);
    out.brakeAxis = this.buttonValue(pad, m.brakeButton);
    out.handbrakeButton = this.buttonPressed(pad, m.handbrakeButton);
    out.gearUpEdge = this.edge(pad, m.gearUpButton);
    out.gearDownEdge = this.edge(pad, m.gearDownButton);
    out.drsHeld = this.buttonPressed(pad, m.drsButton);
    out.lookBackHeld = this.buttonPressed(pad, m.lookBackButton);
    out.cameraEdge = this.edge(pad, m.cameraButton);
    out.pauseEdge = this.edge(pad, m.pauseButton);
    out.resetEdge = this.edge(pad, m.resetButton);
  }

  private pollWheel(pad: GamepadLike, out: RawDeviceFrame): void {
    const m = WHEEL_MAPPING;
    out.steerAxis = pad.axes[m.steerAxis] ?? 0;
    out.throttleAxis = pad.axes[m.throttleAxis] ?? 0;
    out.brakeAxis = pad.axes[m.brakeAxis] ?? 0;
    this.clutchAxisRaw = pad.axes[m.clutchAxis] ?? 0;
    out.handbrakeButton = this.buttonPressed(pad, m.handbrakeButton);
    out.gearUpEdge = this.edge(pad, m.gearUpButton);
    out.gearDownEdge = this.edge(pad, m.gearDownButton);
  }

  /** Rezgés-visszajelzés, ahol a böngésző támogatja; különben néma no-op jelzéssel. */
  rumble(event: RumbleEvent): boolean {
    const pad = this.currentPad();
    const actuator = pad?.vibrationActuator;
    if (pad === null || actuator === undefined) return false;
    const preset = RUMBLE_PRESETS[event];
    void actuator.playEffect('dual-rumble', {
      duration: preset.durationMs,
      strongMagnitude: preset.strong,
      weakMagnitude: preset.weak,
    });
    return true;
  }
}
