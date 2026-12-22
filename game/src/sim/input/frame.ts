/**
 * Replay-rögzítési formátum (W07 4.2, 4.7): verziózott JSON a
 * tick-bélyegzett nyers mintákról és/vagy a determinisztikus
 * InputFrame-sorról. Ugyanaz a napló visszajátszva bitre azonos
 * keretsort ad (QG-SIM-01); a hash ezt ellenőrzi.
 */

import { hashNumbers, hashToHex } from '../../core/hash';
import {
  createInputFrame,
  DEVICE_KINDS,
  type DeviceKind,
  type InputFrame,
  type RawInputSample,
} from './types';

export const REPLAY_FORMAT_VERSION = 1;

export interface ReplayLog {
  readonly version: typeof REPLAY_FORMAT_VERSION;
  readonly stepHz: number;
  readonly frames: readonly InputFrame[];
  readonly samples: readonly RawInputSample[];
}

/** Kompakt keret-kódolás: [tick, steer, throttle, brake, handbrake, gear, flags]. */
export function encodeFrame(frame: InputFrame): number[] {
  const flags = frame.actionEdges | (frame.drs ? 1 << 16 : 0) | (frame.driveEnabled ? 1 << 17 : 0);
  return [
    frame.tick,
    frame.steer,
    frame.throttle,
    frame.brake,
    frame.handbrake,
    frame.gearRequest,
    flags,
    DEVICE_KINDS.indexOf(frame.device),
  ];
}

export function decodeFrame(encoded: readonly number[], out: InputFrame): InputFrame {
  const flags = encoded[6] ?? 0;
  out.tick = encoded[0] ?? 0;
  out.steer = encoded[1] ?? 0;
  out.throttle = encoded[2] ?? 0;
  out.brake = encoded[3] ?? 0;
  out.handbrake = encoded[4] ?? 0;
  const gear = encoded[5] ?? 0;
  out.gearRequest = gear > 0 ? 1 : gear < 0 ? -1 : 0;
  out.actionEdges = flags & 0xffff;
  out.drs = (flags & (1 << 16)) !== 0;
  out.driveEnabled = (flags & (1 << 17)) !== 0;
  const device = DEVICE_KINDS[encoded[7] ?? 0];
  out.device = device ?? 'keyboard';
  return out;
}

/** Keretsor hash-e float64 bitmintából (determinizmus-ellenőrzés). */
export function hashFrames(frames: readonly InputFrame[]): string {
  const values: number[] = [];
  for (const frame of frames) values.push(...encodeFrame(frame));
  return hashToHex(hashNumbers(values));
}

export function encodeReplay(
  stepHz: number,
  frames: readonly InputFrame[],
  samples: readonly RawInputSample[],
): string {
  const log: ReplayLog = { version: REPLAY_FORMAT_VERSION, stepHz, frames, samples };
  return JSON.stringify(log);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseFrame(value: unknown, index: number): InputFrame {
  if (!isRecord(value)) throw new Error(`replay: frames[${index}] nem objektum`);
  const frame = createInputFrame();
  const num = (field: string): number => {
    const v = value[field];
    if (typeof v !== 'number' || !Number.isFinite(v)) {
      throw new Error(`replay: frames[${index}].${field} véges szám kell`);
    }
    return v;
  };
  frame.tick = num('tick');
  frame.steer = num('steer');
  frame.throttle = num('throttle');
  frame.brake = num('brake');
  frame.handbrake = num('handbrake');
  const gear = num('gearRequest');
  frame.gearRequest = gear > 0 ? 1 : gear < 0 ? -1 : 0;
  frame.actionEdges = num('actionEdges');
  frame.drs = value['drs'] === true;
  frame.driveEnabled = value['driveEnabled'] !== false;
  const device = value['device'];
  frame.device = (DEVICE_KINDS as readonly string[]).includes(device as string)
    ? (device as DeviceKind)
    : 'keyboard';
  return frame;
}

/** Replay-napló olvasása explicit hibákkal (nincs néma tartalék). */
export function decodeReplay(json: string): ReplayLog {
  const parsed: unknown = JSON.parse(json);
  if (!isRecord(parsed)) throw new Error('replay: gyökér objektum kell');
  if (parsed['version'] !== REPLAY_FORMAT_VERSION) {
    throw new Error(`replay: ismeretlen verzió ${String(parsed['version'])}`);
  }
  const stepHz = parsed['stepHz'];
  if (typeof stepHz !== 'number' || stepHz <= 0) throw new Error('replay: stepHz pozitív kell');
  const rawFrames = parsed['frames'];
  if (!Array.isArray(rawFrames)) throw new Error('replay: frames lista kell');
  const frames = rawFrames.map((f, i) => parseFrame(f, i));
  const rawSamples = parsed['samples'];
  const samples: RawInputSample[] = Array.isArray(rawSamples)
    ? (rawSamples as RawInputSample[])
    : [];
  return { version: REPLAY_FORMAT_VERSION, stepHz, frames, samples };
}
