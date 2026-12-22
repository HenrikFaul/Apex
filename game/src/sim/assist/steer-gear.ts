/**
 * Kormánysegéd, automata váltó és fékezési segéd (W07 4.5, T-W07-06).
 * A sebességfüggő kormánytartomány a billentyűprofilban él (explicit
 * segéd, steerHelp 1); itt az ellenkormány-segéd (steerHelp 2) van:
 * nagy úszási szögnél korlátozott ellenkormányt ad a parancshoz.
 */

import { clamp } from '../input/curves';
import type { Assist, VehicleSensors } from './types';

export class SteerHelpAssist implements Assist {
  readonly id = 'steerHelp' as const;

  reset(): void {
    // Állapot nélküli.
  }

  /**
   * Ellenkormány-segéd: ha a karosszéria úszási szöge nagy, a parancsot
   * az úszással ellentétes irányba tolja, legfeljebb maxDelta mértékben.
   * A steer parancs előjele: + = jobbra; bodySlip + = orr balra csúszik
   * a haladási irányhoz képest, tehát jobbra ellenkormány kell.
   * Visszaadja a hozzáadott deltát (telemetria).
   */
  counterSteerDelta(level: 0 | 1 | 2, sensors: VehicleSensors): number {
    if (level < 2 || sensors.speedMps < 5) return 0;
    const slip = sensors.bodySlipRad;
    const deadband = 0.06; // ~3,4 fok alatt nincs beavatkozás
    const excess = Math.abs(slip) - deadband;
    if (excess <= 0) return 0;
    const maxDelta = 0.35;
    return clamp(Math.sign(slip) * excess * 1.8, -maxDelta, maxDelta);
  }
}

export interface AutoGearParams {
  readonly upshiftRpm: number;
  readonly downshiftRpm: number;
  /** Két váltás közti minimális idő, s (vadászás ellen). */
  readonly minShiftIntervalSec: number;
}

export const DEFAULT_AUTO_GEAR_PARAMS: AutoGearParams = {
  upshiftRpm: 7200,
  downshiftRpm: 3200,
  minShiftIntervalSec: 0.45,
};

/**
 * Automata váltó hiszterézissel: felváltás magas fordulaton,
 * visszaváltás alacsony fordulaton (fékezéskor magasabb küszöbbel),
 * váltásközti minimális idővel — állandó sebességnél nem vadászik.
 */
export class AutoGearAssist implements Assist {
  readonly id = 'autoGear' as const;
  private readonly params: AutoGearParams;
  private sinceShiftSec = Number.POSITIVE_INFINITY;

  constructor(params: AutoGearParams = DEFAULT_AUTO_GEAR_PARAMS) {
    this.params = params;
  }

  reset(): void {
    this.sinceShiftSec = Number.POSITIVE_INFINITY;
  }

  step(
    enabled: boolean,
    throttle: number,
    brake: number,
    sensors: VehicleSensors,
    stepDtSec: number,
  ): -1 | 0 | 1 {
    this.sinceShiftSec += stepDtSec;
    if (!enabled || this.sinceShiftSec < this.params.minShiftIntervalSec) return 0;
    if (
      sensors.engineRpm >= this.params.upshiftRpm &&
      throttle > 0.35 &&
      sensors.gear < sensors.maxGear
    ) {
      this.sinceShiftSec = 0;
      return 1;
    }
    const downshiftThreshold =
      brake > 0.25 ? this.params.downshiftRpm * 1.35 : this.params.downshiftRpm;
    if (sensors.engineRpm <= downshiftThreshold && sensors.gear > 1 && sensors.speedMps > 1) {
      this.sinceShiftSec = 0;
      return -1;
    }
    return 0;
  }
}

/**
 * Fékezési segéd (alapból ki): pánikfékezésnél (gyors, erős pedál)
 * a fékparancsot teljesre emeli. Csak bekapcsolva hat.
 */
export class BrakeAssist {
  private previousBrake = 0;

  reset(): void {
    this.previousBrake = 0;
  }

  step(enabled: boolean, brakeCommand: number, stepDtSec: number): number {
    const riseRate = stepDtSec > 0 ? (brakeCommand - this.previousBrake) / stepDtSec : 0;
    this.previousBrake = brakeCommand;
    if (!enabled) return brakeCommand;
    if (brakeCommand > 0.7 && riseRate > 6) return 1;
    return brakeCommand;
  }
}
