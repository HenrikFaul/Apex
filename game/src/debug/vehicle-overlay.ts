/**
 * Jarmu hibakereso retegek adatai (W06 4.11): kerekenkenti erovektorok
 * (hossz, oldal, normal), csuszasi szog es arany, rugoosszenyomas,
 * tomegkozeppont, sebessegvektor, erintkezesi felulet tipusa.
 * Ez a modul csak adatot ad ki (vonalak + szoveg); a kirajzolas a
 * render/debug felulet dolga. Allokacio csak hivasra tortenik,
 * nem a szimulacios lepesben.
 */

import { forwardVector, rightVector } from '../sim/vehicle/state';
import type { VehicleParams, VehicleState } from '../sim/vehicle/types';

export interface DebugLine {
  readonly kind: 'longForce' | 'latForce' | 'normalForce' | 'velocity';
  readonly wheelIndex: number;
  readonly fromX: number;
  readonly fromY: number;
  readonly fromZ: number;
  readonly toX: number;
  readonly toY: number;
  readonly toZ: number;
}

export interface VehicleDebugSnapshot {
  readonly lines: DebugLine[];
  readonly centerOfMass: { x: number; y: number; z: number };
  readonly wheelText: string[];
  readonly summaryText: string;
}

/** Erovektor-skala: 1 m vonal = 5000 N. */
export const FORCE_LINE_SCALE_M_PER_N = 1 / 5000;

export function vehicleDebugSnapshot(
  state: VehicleState,
  params: VehicleParams,
): VehicleDebugSnapshot {
  const scratch = new Float64Array(6);
  forwardVector(state, scratch, 0);
  rightVector(state, scratch, 3);
  const fwdX = scratch[0] as number;
  const fwdY = scratch[1] as number;
  const fwdZ = scratch[2] as number;
  const rightX = scratch[3] as number;
  const rightY = scratch[4] as number;
  const rightZ = scratch[5] as number;
  const lines: DebugLine[] = [];
  const wheelText: string[] = [];
  for (let i = 0; i < 4; i++) {
    const wheel = state.wheels[i] as (typeof state.wheels)[number];
    const front = i < 2;
    const left = i % 2 === 0;
    const trackM = front ? params.trackFrontM : params.trackRearM;
    const lx = ((left ? -trackM : trackM) / 2) as number;
    const lz = front ? -params.cgToFrontAxleM : params.wheelbaseM - params.cgToFrontAxleM;
    const contactX = state.posXM + rightX * lx - fwdX * lz;
    const contactY = state.posYM - params.cgHeightM;
    const contactZ = state.posZM + rightZ * lx - fwdZ * lz;
    const steerRad = wheel.steerAngleRad;
    const cosSteer = Math.cos(steerRad);
    const sinSteer = Math.sin(steerRad);
    const wfx = fwdX * cosSteer + rightX * sinSteer;
    const wfy = fwdY * cosSteer + rightY * sinSteer;
    const wfz = fwdZ * cosSteer + rightZ * sinSteer;
    const wrx = rightX * cosSteer - fwdX * sinSteer;
    const wry = rightY * cosSteer - fwdY * sinSteer;
    const wrz = rightZ * cosSteer - fwdZ * sinSteer;
    lines.push({
      kind: 'longForce',
      wheelIndex: i,
      fromX: contactX,
      fromY: contactY,
      fromZ: contactZ,
      toX: contactX + wfx * wheel.longForceN * FORCE_LINE_SCALE_M_PER_N,
      toY: contactY + wfy * wheel.longForceN * FORCE_LINE_SCALE_M_PER_N,
      toZ: contactZ + wfz * wheel.longForceN * FORCE_LINE_SCALE_M_PER_N,
    });
    lines.push({
      kind: 'latForce',
      wheelIndex: i,
      fromX: contactX,
      fromY: contactY,
      fromZ: contactZ,
      toX: contactX + wrx * wheel.latForceN * FORCE_LINE_SCALE_M_PER_N,
      toY: contactY + wry * wheel.latForceN * FORCE_LINE_SCALE_M_PER_N,
      toZ: contactZ + wrz * wheel.latForceN * FORCE_LINE_SCALE_M_PER_N,
    });
    lines.push({
      kind: 'normalForce',
      wheelIndex: i,
      fromX: contactX,
      fromY: contactY,
      fromZ: contactZ,
      toX: contactX,
      toY: contactY + wheel.normalForceN * FORCE_LINE_SCALE_M_PER_N,
      toZ: contactZ,
    });
    wheelText.push(
      `kerek ${i}: Fz=${wheel.normalForceN.toFixed(0)}N Fx=${wheel.longForceN.toFixed(0)}N ` +
        `Fy=${wheel.latForceN.toFixed(0)}N kappa=${wheel.slipRatio.toFixed(3)} ` +
        `alpha=${((wheel.slipAngleRad * 180) / Math.PI).toFixed(1)}fok ` +
        `rugo=${(wheel.compressionM * 1000).toFixed(0)}mm felulet=${wheel.surfaceId}` +
        (wheel.inContact ? '' : ' LEVEGOBEN'),
    );
  }
  lines.push({
    kind: 'velocity',
    wheelIndex: -1,
    fromX: state.posXM,
    fromY: state.posYM,
    fromZ: state.posZM,
    toX: state.posXM + state.velXMps * 0.1,
    toY: state.posYM + state.velYMps * 0.1,
    toZ: state.posZM + state.velZMps * 0.1,
  });
  return {
    lines,
    centerOfMass: { x: state.posXM, y: state.posYM, z: state.posZM },
    wheelText,
    summaryText:
      `${params.displayName} ${(state.speedMps * 3.6).toFixed(0)} km/h ` +
      `fokozat=${state.gear} fordulat=${state.engineRpm.toFixed(0)} ` +
      `yaw=${state.yawRateRadPs.toFixed(2)} rad/s ` +
      `lat=${(state.latAccelMps2 / 9.81).toFixed(2)}g long=${(state.longAccelMps2 / 9.81).toFixed(2)}g`,
  };
}
