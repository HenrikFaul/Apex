/**
 * Stabilitás-segéd (W07 4.5, T-W07-06): a mért yaw-rátát egy
 * referencia-modellhez hasonlítja: psi' = v*delta / (L + K*v^2),
 * a tapadási határral korlátozva (|psi'| <= mu*g/v). Eltérésnél
 * kerekenkénti fékimpulzus és gázelvétel. Egyenesben a referencia 0.
 */

import { clamp } from '../input/curves';
import {
  WHEEL_FL,
  WHEEL_FR,
  WHEEL_RL,
  WHEEL_RR,
  type Assist,
  type AssistLevel,
  type VehicleSensors,
  type WheelTuple,
} from './types';

const GRAVITY_MPS2 = 9.81;

interface EscParams {
  /** Yaw-hiba holtsáv, rad/s. */
  readonly deadbandRadSec: number;
  readonly brakeGain: number;
  readonly throttleCutGain: number;
  readonly maxBrakeAdd: number;
}

const ESC_PARAMS: Readonly<Record<'low' | 'high', EscParams>> = {
  low: { deadbandRadSec: 0.09, brakeGain: 1.6, throttleCutGain: 0.8, maxBrakeAdd: 0.55 },
  high: { deadbandRadSec: 0.04, brakeGain: 2.6, throttleCutGain: 1.4, maxBrakeAdd: 0.85 },
};

/** Referencia yaw-ráta, rad/s (+ = balra). */
export function referenceYawRateRadSec(sensors: VehicleSensors): number {
  const v = Math.max(sensors.speedMps, 0);
  if (v < 0.5) return 0;
  const raw =
    (v * sensors.roadWheelAngleRad) / (sensors.wheelbaseM + sensors.understeerGradient * v * v);
  const limit = (sensors.frictionMu * GRAVITY_MPS2) / v;
  return clamp(raw, -limit, limit);
}

export interface EscOutput {
  active: boolean;
  throttleScale: number;
}

export class EscAssist implements Assist {
  readonly id = 'esc' as const;

  reset(): void {
    // Állapot nélküli szabályozó; a reset az interfész része.
  }

  /**
   * Beavatkozás számítása. outBrakeAdd kerekenkénti hozzáadott fék.
   * Túlkormányzottság (yaw-többlet a kormányzás irányába): külső első
   * kerék fékezése. Alulkormányzottság (yaw-hiány): belső hátsó kerék.
   */
  step(level: AssistLevel, sensors: VehicleSensors, outBrakeAdd: WheelTuple, out: EscOutput): void {
    outBrakeAdd[0] = 0;
    outBrakeAdd[1] = 0;
    outBrakeAdd[2] = 0;
    outBrakeAdd[3] = 0;
    out.active = false;
    out.throttleScale = 1;
    if (level === 'off' || sensors.speedMps < 3) return;
    const params = ESC_PARAMS[level];
    const reference = referenceYawRateRadSec(sensors);
    const error = sensors.yawRateRadSec - reference;
    const excess = Math.abs(error) - params.deadbandRadSec;
    if (excess <= 0) return;
    const brakeAdd = clamp(excess * params.brakeGain, 0, params.maxBrakeAdd);
    // error > 0: balra yaw-többlet. Ha a kormány is balra áll
    // (roadWheelAngle > 0), ez túlkormányzottság: jobb első (külső) fék.
    // Ellenkező esetben alulkormányzottság jellegű hiány: belső hátsó fék.
    const turningLeft = reference >= 0;
    const oversteer = Math.sign(error) === Math.sign(reference === 0 ? error : reference);
    if (oversteer) {
      outBrakeAdd[turningLeft ? WHEEL_FR : WHEEL_FL] = brakeAdd;
    } else {
      outBrakeAdd[turningLeft ? WHEEL_RL : WHEEL_RR] = brakeAdd;
    }
    out.active = true;
    out.throttleScale = clamp(1 - excess * params.throttleCutGain, 0.25, 1);
  }
}
