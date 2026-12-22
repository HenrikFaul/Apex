/**
 * Billentyűprofil (digitális, W07 4.3): a 0/1 jelből szimulációs időben,
 * lineáris rátával képez parancsot. Egyetlen időbeli fokozat irányonként;
 * nincs aluláteresztő, nincs tapadás-alapú levágás (legacy DEF-012/013).
 *
 * Kormány-ráták: felfutás 0,22 s teljes kitérésig, elengedés 0,16 s,
 * ellenirányban nulláig 0,12 s (teljes kitérésről), onnan felfutási ráta.
 * A sebességfüggő tartomány explicit segéd: a célt skálázza, a rátát nem,
 * így nagy sebességnél a (kisebb) cél hamarabb elérhető.
 */

import { moveToward, speedRangeFactor } from './curves';
import type { KeyboardProfileData } from './profile-data';
import type { DriverCommand, InputProfile, RawDeviceFrame } from './types';

const KMH_PER_MPS = 3.6;

export class KeyboardProfile implements InputProfile {
  readonly device = 'keyboard' as const;
  private readonly data: KeyboardProfileData;
  private steer = 0;
  private throttle = 0;
  private brake = 0;
  private handbrake = 0;
  /** Az előző lépésben átment-e a kormány nullán (telemetria, W07 T-W07-02). */
  lastStepZeroCrossed = false;

  constructor(data: KeyboardProfileData) {
    this.data = data;
  }

  reset(): void {
    this.steer = 0;
    this.throttle = 0;
    this.brake = 0;
    this.handbrake = 0;
    this.lastStepZeroCrossed = false;
  }

  get steerValue(): number {
    return this.steer;
  }

  /** Aktuális sebességfüggő kormánytartomány [0, 1] (kikapcsolva 1). */
  steerRangeAt(speedMps: number): number {
    if (!this.data.speedRangeEnabled) return 1;
    return speedRangeFactor(speedMps * KMH_PER_MPS, this.data.speedRangePoints);
  }

  step(raw: RawDeviceFrame, speedMps: number, stepDtSec: number, out: DriverCommand): void {
    const dt = Math.max(stepDtSec, 0);
    this.stepSteer(raw, speedMps, dt);
    this.stepPedals(raw, dt);
    out.steer = this.steer;
    out.throttle = this.throttle;
    out.brake = this.brake;
    out.handbrake = this.handbrake;
    out.gearRequest = raw.gearUpEdge ? 1 : raw.gearDownEdge ? -1 : 0;
    out.drs = raw.drsHeld;
  }

  private steerTarget(raw: RawDeviceFrame, speedMps: number): number {
    // Mindkét irány lenyomva: semleges (W07 4.3).
    if (raw.left === raw.right) return 0;
    const range = this.steerRangeAt(speedMps);
    return raw.right ? range : -range;
  }

  private stepSteer(raw: RawDeviceFrame, speedMps: number, dt: number): void {
    const target = this.steerTarget(raw, speedMps);
    const before = this.steer;
    this.lastStepZeroCrossed = false;
    if (target === 0) {
      this.steer = moveToward(this.steer, 0, dt / this.data.steerReleaseSec);
    } else if (before !== 0 && Math.sign(target) !== Math.sign(before)) {
      // Ellenirány: nulláig ellenirány-ráta, onnan felfutási ráta;
      // a lépésen belüli nullátmenetnél az időt kettéosztjuk.
      const counterRate = 1 / this.data.counterSteerToZeroSec;
      const timeToZero = Math.abs(before) / counterRate;
      if (dt <= timeToZero) {
        this.steer = moveToward(before, 0, counterRate * dt);
      } else {
        const attackRate = 1 / this.data.steerAttackSec;
        this.steer = moveToward(0, target, attackRate * (dt - timeToZero));
        this.lastStepZeroCrossed = true;
      }
      if (this.steer === 0) this.lastStepZeroCrossed = true;
    } else if (Math.abs(target) < Math.abs(before)) {
      // Tartomány szűkült (sebesség nőtt): elengedési rátával követjük.
      this.steer = moveToward(before, target, dt / this.data.steerReleaseSec);
    } else {
      this.steer = moveToward(before, target, dt / this.data.steerAttackSec);
    }
  }

  private rampPedal(
    current: number,
    pressed: boolean,
    attackSec: number,
    releaseSec: number,
    dt: number,
  ): number {
    const target = pressed ? 1 : 0;
    const rate = pressed ? 1 / attackSec : 1 / releaseSec;
    return moveToward(current, target, rate * dt);
  }

  private stepPedals(raw: RawDeviceFrame, dt: number): void {
    const d = this.data;
    let throttlePressed = raw.throttleButton;
    let brakePressed = raw.brakeButton;
    // Gáz+fék együtt: elsőbbség szerint a másik célja 0 (W07 4.3).
    if (throttlePressed && brakePressed) {
      if (d.pedalPriority === 'brake') throttlePressed = false;
      else if (d.pedalPriority === 'throttle') brakePressed = false;
    }
    this.throttle = this.rampPedal(
      this.throttle,
      throttlePressed,
      d.throttleAttackSec,
      d.throttleReleaseSec,
      dt,
    );
    this.brake = this.rampPedal(this.brake, brakePressed, d.brakeAttackSec, d.brakeReleaseSec, dt);
    this.handbrake = this.rampPedal(
      this.handbrake,
      raw.handbrakeButton,
      d.handbrakeAttackSec,
      d.handbrakeReleaseSec,
      dt,
    );
  }
}
