/**
 * Futam-harness típusai (W09 4.5).
 */

import type { AssistPipeline } from '../assist/index';
import type { VehicleSensors } from '../assist/types';
import type { AiDriver, AiSelfState } from '../ai/driver';
import type { AiParams, AiSkill } from '../ai/params';
import type { EnvelopeCalibration, SpeedProfile, envelopeFromVehicle } from '../ai/speed-profile';
import type { DriverCommand } from '../input/types';
import type { Projection } from '../track/types';
import type { VehicleParams, VehicleState } from '../vehicle/types';
import type { RaceDirector } from './director';
import type { RaceRules } from './types';

/** A harness onTick visszahívásának minimális felülete. */
export interface DebugSnapshotEntry {
  carId: number;
  sM: number;
  lateralM: number;
  speedMps: number;
  behavior: string;
  targetSpeedMps: number;
  targetLateralM: number;
  steer: number;
  throttle: number;
  brake: number;
  headingRad: number;
  yawRateRadPs: number;
  gear: number;
  engineRpm: number;
}

export interface RaceHarnessLike {
  debugSnapshot(): DebugSnapshotEntry[];
  readonly raceDirector: RaceDirector;
}

export interface RaceEntryConfig {
  readonly carId: number;
  readonly params: VehicleParams;
  /** AI képesség; szkriptelt autónál elhagyható. */
  readonly skill?: AiSkill;
  readonly aiParams?: AiParams;
  /** Szkriptelt vezető (negatív tesztek, játékos-helyettes). */
  readonly scripted?: (tick: number, self: AiSelfState, out: DriverCommand) => void;
  /** Rajthely felülírása (alap: a bíró rajtsorrendje szerinti slot). */
  readonly startSM?: number;
  readonly startLateralM?: number;
  /** Kezdősebesség guruló rajthoz [m/s] (alap: álló rajt). */
  readonly startSpeedMps?: number;
  /** Ütközésmentes (szellem) autó: nem ütközik senkivel. */
  readonly ghost?: boolean;
}

export interface RaceHarnessConfig {
  readonly laps: number;
  readonly seed: number;
  readonly rules?: RaceRules;
  readonly entries: readonly RaceEntryConfig[];
  /** Megjelenítési FPS a FixedLoophoz (determinizmus-mérés). */
  readonly renderFps?: number;
  readonly maxSimSec?: number;
  /** Mintavétel minden tickre (hibakereső rétegek, bizonyíték). */
  readonly onTick?: (tick: number, harness: RaceHarnessLike) => void;
  readonly calibrationOverride?: EnvelopeCalibration;
}

export interface RaceHarnessResult {
  readonly director: RaceDirector;
  readonly finishedAll: boolean;
  readonly simTimeSec: number;
  readonly ticks: number;
  readonly contacts: number;
  readonly contactImpulseNs: number;
  readonly wallHits: number;
  readonly resets: number;
  readonly stuckEpisodes: number;
  readonly logHash: string;
  readonly stateHash: string;
  readonly lapTimesSec: ReadonlyMap<number, readonly number[]>;
  readonly contactLog: ReadonlyArray<{
    tick: number;
    sM: number;
    carA: number;
    carB: number;
    impulseNs: number;
  }>;
  readonly profiles: ReadonlyMap<string, SpeedProfile>;
}

export interface HarnessEntry {
  readonly config: RaceEntryConfig;
  readonly state: VehicleState;
  readonly driver: AiDriver | null;
  readonly assist: AssistPipeline;
  readonly sensors: VehicleSensors;
  readonly projection: Projection;
  prevSM: number;
  progressSpeedMps: number;
  slowTimerSec: number;
  lastSteer: number;
  readonly envelope: ReturnType<typeof envelopeFromVehicle>;
  lastThrottle: number;
  lastBrake: number;
  stuckCounted: boolean;
}
