/**
 * Bemeneti arbitrázs és szabályok (W07 4.6, T-W07-07):
 * - több eszköz egyszerre: az utoljára használt az aktív, váltás csak
 *   semleges állásban;
 * - fókuszvesztés/lapváltás: minden parancs semleges + szünet-kérés;
 * - eszköz lecsatlakozása: semleges parancs, szünet és üzenet-jelzés,
 *   visszacsatlakozáskor megerősítés kell;
 * - rajtzár: driveEnabled=false alatt a gáz pörgeti a motort, de
 *   hajtónyomaték nem jut a kerekekre (a versenybíró oldala W09).
 *
 * Kimenet: determinisztikus InputFrame tickenként (replay-egység).
 */

import {
  ACTION_BIT,
  clearRawDeviceFrame,
  copyRawDeviceFrame,
  createDriverCommand,
  createRawDeviceFrame,
  isRawNeutral,
  neutralDriverCommand,
  type DeviceKind,
  type DriverCommand,
  type InputFrame,
  type InputProfile,
  type RawDeviceFrame,
} from './types';

export interface InputSystemEvents {
  /** Fókuszvesztés vagy aktív eszköz lecsatlakozása: szünetet kérünk. */
  pauseRequested: boolean;
  /** Üzenet-jelzés a UI-nak (W17 jeleníti meg). */
  disconnectNotice: DeviceKind | null;
  /** Korai indulási kísérlet jelzése a versenybírónak (W09 dönt). */
  earlyStartAttempt: boolean;
}

interface DeviceSlot {
  readonly raw: RawDeviceFrame;
  connected: boolean;
  lastActiveTick: number;
}

export class InputSystem {
  private readonly profiles: Readonly<Record<DeviceKind, InputProfile>>;
  private readonly slots: Record<DeviceKind, DeviceSlot>;
  private active: DeviceKind = 'keyboard';
  private suspended = false;
  private awaitingNeutral = false;
  private driveEnabled = true;
  private earlyStartLatched = false;
  private readonly command: DriverCommand = createDriverCommand();
  readonly events: InputSystemEvents = {
    pauseRequested: false,
    disconnectNotice: null,
    earlyStartAttempt: false,
  };

  constructor(profiles: Readonly<Record<DeviceKind, InputProfile>>) {
    this.profiles = profiles;
    const slot = (): DeviceSlot => ({
      raw: createRawDeviceFrame(),
      connected: true,
      lastActiveTick: -1,
    });
    this.slots = { keyboard: slot(), gamepad: slot(), wheel: slot(), touch: slot() };
  }

  get activeDevice(): DeviceKind {
    return this.active;
  }

  get isSuspended(): boolean {
    return this.suspended;
  }

  get isDriveEnabled(): boolean {
    return this.driveEnabled;
  }

  /** Rajtzár vezérlése a versenybírótól (LIGHTS_OUT -> true). */
  setDriveEnabled(enabled: boolean): void {
    this.driveEnabled = enabled;
    if (enabled) this.earlyStartLatched = false;
  }

  /**
   * Eszköz tickre érvényes nyers állapota. Aktivitás esetén az eszköz
   * átveheti az aktív szerepet, de csak ha a jelenlegi aktív semleges
   * (vagy lecsatlakozott) — vezetés közben nincs eszközváltás.
   */
  submit(device: DeviceKind, raw: RawDeviceFrame, tick: number): void {
    const slot = this.slots[device];
    copyRawDeviceFrame(raw, slot.raw);
    if (!isRawNeutral(raw)) slot.lastActiveTick = tick;
    if (device === this.active || !slot.connected || isRawNeutral(raw)) return;
    const current = this.slots[this.active];
    if (!current.connected || isRawNeutral(current.raw)) {
      this.active = device;
      this.profiles[device].reset();
    }
  }

  /** Fókuszvesztés / lapváltás: semleges parancs + szünet-kérés (P-FOCUS). */
  onFocusLost(): void {
    this.suspended = true;
    this.awaitingNeutral = true;
    this.events.pauseRequested = true;
    for (const device of Object.keys(this.slots) as DeviceKind[]) {
      clearRawDeviceFrame(this.slots[device].raw);
    }
    for (const device of Object.keys(this.profiles) as DeviceKind[]) {
      this.profiles[device].reset();
    }
  }

  /** Fókusz visszatérése: csak semleges állapot után fegyverez újra. */
  onFocusGained(): void {
    this.suspended = false;
    this.events.pauseRequested = false;
  }

  onDeviceDisconnected(device: DeviceKind): void {
    const slot = this.slots[device];
    slot.connected = false;
    clearRawDeviceFrame(slot.raw);
    if (device === this.active) {
      this.events.pauseRequested = true;
      this.events.disconnectNotice = device;
      this.awaitingNeutral = true;
      this.profiles[device].reset();
    }
  }

  /** Visszacsatlakozás megerősítéssel (W07 4.6). */
  onDeviceReconnected(device: DeviceKind, confirmed: boolean): void {
    if (!confirmed) return;
    this.slots[device].connected = true;
    if (this.events.disconnectNotice === device) this.events.disconnectNotice = null;
    this.events.pauseRequested = false;
  }

  private actionEdges(raw: RawDeviceFrame): number {
    let edges = 0;
    if (raw.gearUpEdge) edges |= ACTION_BIT.gearUp;
    if (raw.gearDownEdge) edges |= ACTION_BIT.gearDown;
    if (raw.cameraEdge) edges |= ACTION_BIT.camera;
    if (raw.pauseEdge) edges |= ACTION_BIT.pause;
    if (raw.resetEdge) edges |= ACTION_BIT.reset;
    if (raw.drsHeld) edges |= ACTION_BIT.drs;
    if (raw.lookBackHeld) edges |= ACTION_BIT.lookBack;
    return edges;
  }

  /**
   * Egy szimulációs lépés: aktív profil -> InputFrame.
   * Felfüggesztve vagy semlegesre várva a keret semleges (nincs beragadás).
   */
  step(tick: number, speedMps: number, stepDtSec: number, out: InputFrame): void {
    const slot = this.slots[this.active];
    out.tick = tick;
    out.device = this.active;
    out.driveEnabled = this.driveEnabled;
    this.events.earlyStartAttempt = false;
    if (this.suspended || !slot.connected) {
      neutralDriverCommand(this.command);
      this.writeFrame(out, 0);
      return;
    }
    if (this.awaitingNeutral) {
      if (isRawNeutral(slot.raw)) this.awaitingNeutral = false;
      neutralDriverCommand(this.command);
      this.writeFrame(out, 0);
      return;
    }
    this.profiles[this.active].step(slot.raw, speedMps, stepDtSec, this.command);
    this.writeFrame(out, this.actionEdges(slot.raw));
    // Korai indulási kísérlet: rajtzár alatt erős gáz fék/kézifék nélkül.
    // A gáz pörgetése önmagában megengedett (W07 4.6); a büntetés W09.
    if (
      !this.driveEnabled &&
      this.command.throttle > 0.5 &&
      this.command.brake < 0.1 &&
      this.command.handbrake < 0.1 &&
      !this.earlyStartLatched
    ) {
      this.events.earlyStartAttempt = true;
      this.earlyStartLatched = true;
    }
  }

  private writeFrame(out: InputFrame, actionEdges: number): void {
    out.steer = this.command.steer;
    out.throttle = this.command.throttle;
    out.brake = this.command.brake;
    out.handbrake = this.command.handbrake;
    out.gearRequest = this.command.gearRequest;
    out.drs = this.command.drs;
    out.actionEdges = actionEdges;
  }
}
