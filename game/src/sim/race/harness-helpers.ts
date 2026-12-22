/**
 * Futam-harness segédfüggvényei (W09 4.5).
 */

import { forwardVector, headingRad } from '../vehicle/state';
import type { RaceDirector } from './director';
import type { DebugSnapshotEntry, HarnessEntry } from './harness-types';
import type { VehicleParams, VehicleState } from '../vehicle/types';

export function wheelsOffTrack(state: VehicleState): number {
  let count = 0;
  for (const wheel of state.wheels) {
    // Fű (2), kavics (3), homok (6): pálya szélén és rázókövön kívül.
    if (wheel.surfaceId === 2 || wheel.surfaceId === 3 || wheel.surfaceId === 6) count += 1;
  }
  return count;
}

export function setRollingSpeed(state: VehicleState, p: VehicleParams, speedMps: number): void {
  const scratch = new Float64Array(3);
  forwardVector(state, scratch);
  state.velXMps = (scratch[0] as number) * speedMps;
  state.velZMps = (scratch[2] as number) * speedMps;
  for (const wheel of state.wheels) wheel.angularSpeedRadPs = speedMps / p.wheelRadiusM;
  const d = p.drivetrain;
  state.gear = d.gearRatios.length;
  for (let gear = d.gearRatios.length; gear >= 1; gear--) {
    const ratio = (d.gearRatios[gear - 1] as number) * d.finalDrive;
    const rpm = (speedMps / p.wheelRadiusM) * ratio * (60 / (2 * Math.PI));
    if (rpm < d.revLimitRpm * 0.92) {
      state.gear = gear;
      break;
    }
  }
}

/** Hibakereső pillanatkép autónként (W09 4.5 rétegek adatforrása). */
export function debugSnapshot(
  entries: readonly HarnessEntry[],
  scratch: Float64Array,
): DebugSnapshotEntry[] {
  return entries.map((entry) => ({
    carId: entry.config.carId,
    sM: entry.projection.sM,
    lateralM: entry.projection.lateralM,
    speedMps: entry.state.speedMps,
    behavior: entry.driver?.debug.behavior ?? 'scripted',
    targetSpeedMps: entry.driver?.debug.targetSpeedMps ?? 0,
    targetLateralM: entry.driver?.debug.targetLateralM ?? 0,
    steer: entry.lastSteer,
    throttle: entry.lastThrottle,
    brake: entry.lastBrake,
    headingRad: headingRad(entry.state, scratch),
    yawRateRadPs: entry.state.yawRateRadPs,
    gear: entry.state.gear,
    engineRpm: entry.state.engineRpm,
  }));
}

/** Beragadási epizódok számlálása (új epizódok száma ebben a lépésben). */
export function trackStuckEpisodes(
  entries: readonly HarnessEntry[],
  director: RaceDirector,
  dt: number,
): number {
  let episodes = 0;
  for (const entry of entries) {
    const finished = director.carState(entry.config.carId).finished;
    if (!finished && entry.state.speedMps < 1) {
      entry.slowTimerSec += dt;
      if (entry.slowTimerSec > 3 && !entry.stuckCounted) {
        entry.stuckCounted = true;
        episodes += 1;
      }
    } else {
      entry.slowTimerSec = 0;
      if (entry.state.speedMps > 5) entry.stuckCounted = false;
    }
  }
  return episodes;
}

/** AI verseny-kontextus a bíró állapotából. */
export function aiContext(
  director: RaceDirector,
  entry: HarnessEntry,
): { driveEnabled: boolean; lightsOutAgeSec: number; yellowAhead: boolean } {
  const lightsOutAt = director.lightsOutAtSec;
  const sectorAhead = director.carState(entry.config.carId).sectorIndex;
  return {
    driveEnabled: director.driveEnabled,
    lightsOutAgeSec: lightsOutAt >= 0 ? director.raceTimeSec : -1,
    yellowAhead: director.yellowSectors[sectorAhead] ?? false,
  };
}
