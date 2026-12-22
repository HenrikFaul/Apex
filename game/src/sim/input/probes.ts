/**
 * Szkriptelt próbák a bemeneti láncon (W07 4.7, T-W07-08).
 *
 * A próbák itt a profil-/rendszer-réteget mérik (szimulált eszköz ->
 * profil -> InputFrame), mert a W06 járműfizika ebben a másolatban még
 * párhuzamos sávban készül: a yaw-alapú kapuk (QG-HAND-01, W07-G1/G2)
 * ezért NOT RUN, a profil-szintű rész bizonyított. Amikor a járműmodell
 * megérkezik, ugyanezek a szkriptek futnak a teljes láncon.
 */

import { SIM_STEP_SEC } from '../../core/fixed-loop';
import { hashFrames } from './frame';
import { stampEvents, buildRawFrames, type TimedInputEvent } from './tick-stamp';
import {
  createDriverCommand,
  createInputFrame,
  createRawDeviceFrame,
  type DriverCommand,
  type InputFrame,
  type InputProfile,
  type RawDeviceFrame,
} from './types';
import type { InputSystem } from './arbitration';

export interface ProbeSeries {
  readonly tick: number[];
  readonly steer: number[];
  readonly throttle: number[];
  readonly brake: number[];
}

export interface ProbeResult {
  readonly id: string;
  readonly series: ProbeSeries;
  readonly metrics: Readonly<Record<string, number>>;
  readonly hash: string;
}

const KMH = 1 / 3.6;

function emptySeries(): ProbeSeries {
  return { tick: [], steer: [], throttle: [], brake: [] };
}

function record(series: ProbeSeries, tick: number, cmd: DriverCommand): void {
  series.tick.push(tick);
  series.steer.push(cmd.steer);
  series.throttle.push(cmd.throttle);
  series.brake.push(cmd.brake);
}

/** Profil futtatása szkriptelt nyers állapotokkal, állandó sebességgel. */
export function runProfileProbe(
  id: string,
  profile: InputProfile,
  script: (tick: number, raw: RawDeviceFrame) => void,
  ticks: number,
  speedKmh: number,
): ProbeResult {
  profile.reset();
  const series = emptySeries();
  const raw = createRawDeviceFrame();
  const cmd = createDriverCommand();
  const frames: InputFrame[] = [];
  for (let tick = 0; tick < ticks; tick += 1) {
    script(tick, raw);
    profile.step(raw, speedKmh * KMH, SIM_STEP_SEC, cmd);
    record(series, tick, cmd);
    const frame = createInputFrame();
    frame.tick = tick;
    frame.device = profile.device;
    frame.steer = cmd.steer;
    frame.throttle = cmd.throttle;
    frame.brake = cmd.brake;
    frame.handbrake = cmd.handbrake;
    frame.gearRequest = cmd.gearRequest;
    frame.drs = cmd.drs;
    frames.push(frame);
  }
  return { id, series, metrics: {}, hash: hashFrames(frames) };
}

/** Első idő (ms), amikor |érték| eléri a cél adott hányadát. */
export function timeToFractionMs(
  values: readonly number[],
  target: number,
  fraction: number,
  stepDtSec: number = SIM_STEP_SEC,
): number {
  const threshold = Math.abs(target) * fraction;
  for (let i = 0; i < values.length; i += 1) {
    if (Math.abs(values[i] as number) >= threshold) return (i + 1) * stepDtSec * 1000;
  }
  return Number.POSITIVE_INFINITY;
}

export function peakAbs(values: readonly number[]): number {
  let peak = 0;
  for (const v of values) peak = Math.max(peak, Math.abs(v));
  return peak;
}

/** Impulzus területe (érték * s) — koppintás erőssége profil-szinten. */
export function impulseArea(values: readonly number[], stepDtSec: number = SIM_STEP_SEC): number {
  return values.reduce((sum, v) => sum + v, 0) * stepDtSec;
}

/** P-TAP80: 80 ms kormánykoppintás (10 tick 120 Hz-en) 120 km/h-nál. */
export function probeTap80(profile: InputProfile, speedKmh = 120): ProbeResult {
  const tapTicks = Math.round(0.08 / SIM_STEP_SEC);
  const result = runProfileProbe(
    'P-TAP80',
    profile,
    (tick, raw) => {
      raw.right = tick < tapTicks;
      raw.left = false;
      raw.steerAxis = tick < tapTicks ? 1 : 0;
    },
    240,
    speedKmh,
  );
  const steer = result.series.steer;
  return {
    ...result,
    metrics: {
      tapTicks,
      peakSteer: peakAbs(steer),
      impulseAreaSteerSec: impulseArea(steer),
      residualSteerAfter1s: Math.abs(steer[120] ?? 0),
    },
  };
}

/** P-STEP: tartós kormányparancs; 63%/90% idő és túllövés profil-szinten. */
export function probeStep(profile: InputProfile, speedKmh = 120): ProbeResult {
  const result = runProfileProbe(
    'P-STEP',
    profile,
    (_tick, raw) => {
      raw.right = true;
      raw.left = false;
      raw.steerAxis = 1;
    },
    240,
    speedKmh,
  );
  const steer = result.series.steer;
  const target = steer[steer.length - 1] as number;
  return {
    ...result,
    metrics: {
      targetSteer: target,
      timeTo63Ms: timeToFractionMs(steer, target, 0.63),
      timeTo90Ms: timeToFractionMs(steer, target, 0.9),
      overshoot01: target === 0 ? 0 : Math.max(0, peakAbs(steer) / Math.abs(target) - 1),
    },
  };
}

/** P-REV: bal-jobb gyors váltás; nullátmenet ideje a váltástól. */
export function probeReverse(profile: InputProfile, speedKmh = 120): ProbeResult {
  const switchTick = 120;
  const result = runProfileProbe(
    'P-REV',
    profile,
    (tick, raw) => {
      raw.left = tick < switchTick;
      raw.right = tick >= switchTick;
      raw.steerAxis = tick < switchTick ? -1 : 1;
    },
    360,
    speedKmh,
  );
  const steer = result.series.steer;
  let zeroCrossMs = Number.POSITIVE_INFINITY;
  for (let i = switchTick; i < steer.length; i += 1) {
    if ((steer[i] as number) >= 0) {
      zeroCrossMs = (i - switchTick + 1) * SIM_STEP_SEC * 1000;
      break;
    }
  }
  return {
    ...result,
    metrics: {
      steerBeforeSwitch: steer[switchTick - 1] as number,
      zeroCrossMs,
      steerAfter: steer[steer.length - 1] as number,
    },
  };
}

/** P-BRAKE: hosszú fék profil-rámpája (fékút járműmodellel mérhető). */
export function probeBrake(profile: InputProfile, speedKmh = 200): ProbeResult {
  const result = runProfileProbe(
    'P-BRAKE',
    profile,
    (_tick, raw) => {
      raw.brakeButton = true;
      raw.brakeAxis = 1;
    },
    240,
    speedKmh,
  );
  const brake = result.series.brake;
  return {
    ...result,
    metrics: {
      timeToFullBrakeMs: timeToFractionMs(brake, 1, 0.999),
      brakeFinal: brake[brake.length - 1] as number,
    },
  };
}

/**
 * P-WS: gáz és fék együtt, majd elengedés minden sorrendben;
 * nincs maradó gáz vagy fék.
 */
export function probeThrottleBrake(profile: InputProfile): ProbeResult {
  const result = runProfileProbe(
    'P-WS',
    profile,
    (tick, raw) => {
      // 0-60: gáz+fék; 60-120: csak fék; 120-180: gáz+fék; 180+: semmi.
      raw.throttleButton = tick < 60 || (tick >= 120 && tick < 180);
      raw.brakeButton = tick < 180;
      raw.throttleAxis = raw.throttleButton ? 1 : 0;
      raw.brakeAxis = raw.brakeButton ? 1 : 0;
    },
    300,
    120,
  );
  const { throttle, brake } = result.series;
  return {
    ...result,
    metrics: {
      throttleDuringBoth: throttle[59] as number,
      brakeDuringBoth: brake[59] as number,
      residualThrottle: Math.abs(throttle[throttle.length - 1] as number),
      residualBrake: Math.abs(brake[brake.length - 1] as number),
    },
  };
}

/** P-FOCUS: fókuszvesztés gázadás közben -> semleges a következő lépésben. */
export function probeFocusLoss(system: InputSystem, speedKmh = 120): ProbeResult {
  const series = emptySeries();
  const raw = createRawDeviceFrame();
  raw.throttleButton = true;
  raw.right = true;
  const frame = createInputFrame();
  const frames: InputFrame[] = [];
  const focusTick = 60;
  for (let tick = 0; tick < 180; tick += 1) {
    if (tick === focusTick) system.onFocusLost();
    if (tick < focusTick) system.submit('keyboard', raw, tick);
    system.step(tick, speedKmh * KMH, SIM_STEP_SEC, frame);
    series.tick.push(tick);
    series.steer.push(frame.steer);
    series.throttle.push(frame.throttle);
    series.brake.push(frame.brake);
    frames.push({ ...frame });
  }
  return {
    id: 'P-FOCUS',
    series,
    metrics: {
      throttleBeforeFocus: series.throttle[focusTick - 1] as number,
      throttleAtFocusTick: series.throttle[focusTick] as number,
      steerAtFocusTick: series.steer[focusTick] as number,
      pauseRequested: system.events.pauseRequested ? 1 : 0,
    },
    hash: hashFrames(frames),
  };
}

/**
 * P-FPS: ugyanaz az eseménysor 30/60/144 FPS képkocka-csoportosítással
 * bélyegezve tickre azonos keretsort kell adjon (W07-G3).
 * A csoportosítás csak azt szimulálja, mikor érkeznek be az események
 * a bélyegzőhöz; a bélyeg az abszolút eseményidőtől függ.
 */
export function probeFpsIndependence(
  profile: InputProfile,
  events: readonly TimedInputEvent[],
  totalTicks: number,
  speedKmh = 120,
): { hashes: Record<string, string>; identical: boolean } {
  const hashes: Record<string, string> = {};
  for (const fps of [30, 60, 144]) {
    const frameDt = 1 / fps;
    const delivered: TimedInputEvent[] = [];
    let cursor = 0;
    const sorted = [...events].sort((a, b) => a.timeSec - b.timeSec);
    for (let frameTime = frameDt; cursor < sorted.length; frameTime += frameDt) {
      while (cursor < sorted.length && (sorted[cursor] as TimedInputEvent).timeSec <= frameTime) {
        delivered.push(sorted[cursor] as TimedInputEvent);
        cursor += 1;
      }
    }
    const samples = stampEvents(delivered, SIM_STEP_SEC);
    const rawFrames = buildRawFrames(samples, 0, totalTicks);
    profile.reset();
    const cmd = createDriverCommand();
    const frames: InputFrame[] = [];
    for (let tick = 0; tick < totalTicks; tick += 1) {
      profile.step(rawFrames[tick] as RawDeviceFrame, speedKmh * KMH, SIM_STEP_SEC, cmd);
      const frame = createInputFrame();
      frame.tick = tick;
      frame.device = profile.device;
      frame.steer = cmd.steer;
      frame.throttle = cmd.throttle;
      frame.brake = cmd.brake;
      frame.handbrake = cmd.handbrake;
      frame.gearRequest = cmd.gearRequest;
      frame.drs = cmd.drs;
      frames.push(frame);
    }
    hashes[String(fps)] = hashFrames(frames);
  }
  const values = Object.values(hashes);
  return { hashes, identical: values.every((h) => h === values[0]) };
}
