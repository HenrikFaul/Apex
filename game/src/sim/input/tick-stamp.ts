/**
 * Tick-bélyegzés és él-megőrzés (W07 4.2, T-W07-01).
 *
 * Az eszközréteg eseményeket gyűjt valós időbélyeggel; itt rendeljük őket
 * szimulációs lépéshez az esemény időbélyege szerint arányosan. Mivel a
 * bélyeg csak az abszolút eseményidőtől függ, ugyanaz az eseménysor
 * 30/60/144 FPS képkocka-csoportosításban is tickre azonos mintát ad
 * (P-FPS, W07-G3) — a legacy képkockánkénti fali órás mintavétele
 * (DEF-015) ezzel megszűnik.
 *
 * Él-megőrzés: egy lenyomás-felengedés pár akkor is legalább egy lépésnyi
 * impulzust ad, ha két képkocka között zajlott le; rövid koppintás nem
 * vész el és nem ragad be.
 */

import {
  createRawDeviceFrame,
  type DeviceKind,
  type InputAction,
  type RawDeviceFrame,
  type RawInputSample,
} from './types';

export interface TimedInputEvent {
  /** Eseményidő másodpercben, a szimuláció kezdőpontjához képest. */
  readonly timeSec: number;
  readonly device: DeviceKind;
  readonly action: InputAction;
  readonly value: number;
  readonly edge: 'down' | 'up' | 'none';
}

/**
 * Események bélyegzése tickre. Az él-megőrzés miatt egy 'up' esemény
 * tickje legalább a hozzá tartozó 'down' tickje + 1 (műveletenként).
 */
export function stampEvents(
  events: readonly TimedInputEvent[],
  stepDtSec: number,
): RawInputSample[] {
  const samples: RawInputSample[] = [];
  const downTickByAction = new Map<string, number>();
  const sorted = [...events].sort((a, b) => a.timeSec - b.timeSec);
  for (const event of sorted) {
    let tick = Math.max(0, Math.floor(event.timeSec / stepDtSec));
    const key = `${event.device}:${event.action}`;
    if (event.edge === 'down') {
      downTickByAction.set(key, tick);
    } else if (event.edge === 'up') {
      const downTick = downTickByAction.get(key);
      if (downTick !== undefined && tick <= downTick) tick = downTick + 1;
      downTickByAction.delete(key);
    }
    samples.push({
      tick,
      device: event.device,
      action: event.action,
      value: event.value,
      edge: event.edge,
    });
  }
  samples.sort((a, b) => a.tick - b.tick);
  return samples;
}

type HeldField = 'left' | 'right' | 'drsHeld' | 'lookBackHeld';
type PedalButtonField = 'throttleButton' | 'brakeButton' | 'handbrakeButton';
type PedalAxisField = 'throttleAxis' | 'brakeAxis' | 'handbrakeAxis';
type EdgeField = 'gearUpEdge' | 'gearDownEdge' | 'cameraEdge' | 'pauseEdge' | 'resetEdge';

const HELD_FIELDS: Partial<Record<InputAction, HeldField>> = {
  steerLeft: 'left',
  steerRight: 'right',
  drs: 'drsHeld',
  lookBack: 'lookBackHeld',
};
const PEDAL_FIELDS: Partial<Record<InputAction, [PedalButtonField, PedalAxisField]>> = {
  throttle: ['throttleButton', 'throttleAxis'],
  brake: ['brakeButton', 'brakeAxis'],
  handbrake: ['handbrakeButton', 'handbrakeAxis'],
};
const EDGE_FIELDS: Partial<Record<InputAction, EdgeField>> = {
  gearUp: 'gearUpEdge',
  gearDown: 'gearDownEdge',
  camera: 'cameraEdge',
  pause: 'pauseEdge',
  reset: 'resetEdge',
};

function applySample(frame: RawDeviceFrame, sample: RawInputSample): void {
  const pressed = sample.value > 0.5;
  const held = HELD_FIELDS[sample.action];
  if (held !== undefined) frame[held] = pressed;
  const pedal = PEDAL_FIELDS[sample.action];
  if (pedal !== undefined) {
    frame[pedal[0]] = pressed;
    frame[pedal[1]] = Math.max(0, Math.min(1, sample.value));
  }
  const edge = EDGE_FIELDS[sample.action];
  if (edge !== undefined && sample.edge === 'down') frame[edge] = true;
}

/**
 * Bélyegzett mintákból tickenkénti nyers állapot építése [fromTick, toTick)
 * tartományra, az állapot továbbvitelével. Analóg kormánytengely külön
 * mintaként érkezik 'steerLeft'/'steerRight' helyett az eszközréteg
 * állapot-snapshotjából; itt a digitális/diszkret út determinisztikus.
 */
export function buildRawFrames(
  samples: readonly RawInputSample[],
  fromTick: number,
  toTick: number,
  initial?: RawDeviceFrame,
): RawDeviceFrame[] {
  const frames: RawDeviceFrame[] = [];
  const state = createRawDeviceFrame();
  if (initial !== undefined) Object.assign(state, initial);
  const byTick = new Map<number, RawInputSample[]>();
  for (const sample of samples) {
    const list = byTick.get(sample.tick);
    if (list === undefined) byTick.set(sample.tick, [sample]);
    else list.push(sample);
  }
  for (let tick = fromTick; tick < toTick; tick += 1) {
    // Élek csak egy tickig élnek.
    state.gearUpEdge = false;
    state.gearDownEdge = false;
    state.cameraEdge = false;
    state.pauseEdge = false;
    state.resetEdge = false;
    const list = byTick.get(tick);
    if (list !== undefined) {
      for (const sample of list) applySample(state, sample);
    }
    frames.push({ ...state });
  }
  return frames;
}
