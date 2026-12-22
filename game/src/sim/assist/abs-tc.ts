/**
 * Blokkolásgátló és kipörgésgátló (W07 4.5, T-W07-05).
 * Mindkettő a relaxált csúszási arányra szabályoz; a beavatkozás
 * telemetria-csatornán és HUD-jelzésen látszik. Rejtett tapadás nincs:
 * csak a parancsot módosítják.
 */

import { clamp } from '../input/curves';
import type { Assist, AssistLevel, VehicleSensors, WheelTuple } from './types';

interface AbsParams {
  /** Csúszási arány célablak alsó éle (negatív): ez alatt csökkentünk. */
  readonly slipThreshold: number;
  readonly releaseRatePerSec: number;
  readonly reapplyRatePerSec: number;
  readonly minScale: number;
}

const ABS_PARAMS: Readonly<Record<'low' | 'high', AbsParams>> = {
  // Alacsony: később avatkozik, több csúszást enged (rövidebb fékút
  // laza felületen is, de blokkolás ellen véd).
  low: { slipThreshold: -0.22, releaseRatePerSec: 14, reapplyRatePerSec: 5, minScale: 0.1 },
  // Magas: a csúcs körüli ablakban tart (kb. -0,10..-0,16).
  high: { slipThreshold: -0.14, releaseRatePerSec: 20, reapplyRatePerSec: 7, minScale: 0.15 },
};

export class AbsAssist implements Assist {
  readonly id = 'abs' as const;
  private readonly scale: WheelTuple = [1, 1, 1, 1];

  reset(): void {
    this.scale[0] = 1;
    this.scale[1] = 1;
    this.scale[2] = 1;
    this.scale[3] = 1;
  }

  /**
   * Kerekenkénti fékszorzó számítása. Csak fékezés közben avatkozik;
   * fék nélkül a szorzó visszaáll 1-re. Visszaadja, aktív-e.
   */
  step(
    level: AssistLevel,
    brakeCommand: number,
    sensors: VehicleSensors,
    stepDtSec: number,
    outScale: WheelTuple,
  ): boolean {
    if (level === 'off' || brakeCommand <= 0) {
      this.reset();
      outScale[0] = 1;
      outScale[1] = 1;
      outScale[2] = 1;
      outScale[3] = 1;
      return false;
    }
    const params = ABS_PARAMS[level];
    let active = false;
    for (let wheel = 0; wheel < 4; wheel += 1) {
      const slip = sensors.slipRatio[wheel] as number;
      if (slip < params.slipThreshold) {
        // Túlzott fékezéses csúszás: nyomaték csökkentése a túllépéssel arányosan.
        const excess = params.slipThreshold - slip;
        const target = clamp(1 - excess * 4, params.minScale, 1);
        const current = this.scale[wheel] as number;
        this.scale[wheel] = Math.max(target, current - params.releaseRatePerSec * stepDtSec);
        if ((this.scale[wheel] as number) < 0.999) active = true;
      } else {
        const current = this.scale[wheel] as number;
        this.scale[wheel] = Math.min(1, current + params.reapplyRatePerSec * stepDtSec);
      }
      outScale[wheel] = this.scale[wheel] as number;
    }
    return active;
  }
}

interface TcParams {
  /** Megengedett hajtott-kerék csúszási arány. */
  readonly slipTarget: number;
  readonly kp: number;
  readonly ki: number;
}

const TC_PARAMS: Readonly<Record<'low' | 'high', TcParams>> = {
  low: { slipTarget: 0.22, kp: 2.2, ki: 3.0 },
  high: { slipTarget: 0.12, kp: 3.2, ki: 4.5 },
};

/** Kipörgésgátló: PI szabályozó telítésvédelemmel (anti-windup). */
export class TcAssist implements Assist {
  readonly id = 'tc' as const;
  private integral = 0;

  reset(): void {
    this.integral = 0;
  }

  get integralValue(): number {
    return this.integral;
  }

  /** Gázszorzó [0, 1]; 1 = nincs beavatkozás. */
  step(
    level: AssistLevel,
    throttleCommand: number,
    sensors: VehicleSensors,
    stepDtSec: number,
  ): number {
    if (level === 'off' || throttleCommand <= 0) {
      this.integral = 0;
      return 1;
    }
    const params = TC_PARAMS[level];
    const driven = drivenSlip(sensors);
    const error = driven - params.slipTarget;
    if (error <= 0) {
      // Integráló lecsengése, hogy a következő kipörgésnél ne rúgjon.
      this.integral = Math.max(0, this.integral - params.ki * stepDtSec * 0.5);
      return 1;
    }
    const unsaturated = params.kp * error + this.integral;
    const cut = clamp(unsaturated, 0, 1);
    // Telítésvédelem: csak akkor integrálunk, ha nem telítettünk,
    // vagy az integrálás csökkentené a telítést.
    if (unsaturated < 1) {
      this.integral = clamp(this.integral + params.ki * error * stepDtSec, 0, 1);
    }
    return 1 - cut;
  }
}

/** Legnagyobb csúszási arány a hajtott kerekeken. */
export function drivenSlip(sensors: VehicleSensors): number {
  const s = sensors.slipRatio;
  switch (sensors.drivenAxle) {
    case 'front':
      return Math.max(s[0], s[1]);
    case 'rear':
      return Math.max(s[2], s[3]);
    case 'all':
      return Math.max(s[0], s[1], s[2], s[3]);
  }
}
