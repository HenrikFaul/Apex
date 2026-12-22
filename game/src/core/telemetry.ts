/**
 * Telemetria-váz (W02): rögzített kapacitású gyűrűpuffer, futás-fejléc,
 * csatorna-statisztika és JSON export. A puffer sosem nő a kapacitás fölé
 * (forró úton nincs allokációs meglepetés); a felülírt minták száma
 * számlálva van, nem néma adatvesztés.
 */

import { ApexError, ErrorCode } from './result';

export class RingBuffer<T> {
  readonly capacity: number;
  private readonly storage: (T | undefined)[];
  private head = 0;
  private count = 0;
  private overwritten = 0;

  constructor(capacity: number) {
    if (!Number.isInteger(capacity) || capacity <= 0) {
      throw new ApexError({
        code: ErrorCode.SimInvalidArgument,
        category: 'sim',
        message: 'RingBuffer: a kapacitás pozitív egész kell legyen.',
        context: { capacity },
      });
    }
    this.capacity = capacity;
    this.storage = new Array<T | undefined>(capacity);
  }

  get size(): number {
    return this.count;
  }

  get overwrittenCount(): number {
    return this.overwritten;
  }

  push(item: T): void {
    if (this.count === this.capacity) this.overwritten += 1;
    else this.count += 1;
    this.storage[this.head] = item;
    this.head = (this.head + 1) % this.capacity;
  }

  /** Indexelés a legrégebbi elemtől (0) a legújabbig. */
  at(index: number): T | undefined {
    if (index < 0 || index >= this.count) return undefined;
    const start = (this.head - this.count + this.capacity) % this.capacity;
    return this.storage[(start + index) % this.capacity];
  }

  /** Pillanatkép időrendben (legrégebbi → legújabb). */
  toArray(): T[] {
    const result: T[] = [];
    for (let i = 0; i < this.count; i += 1) {
      const item = this.at(i);
      if (item !== undefined) result.push(item);
    }
    return result;
  }

  clear(): void {
    this.storage.fill(undefined);
    this.head = 0;
    this.count = 0;
    this.overwritten = 0;
  }
}

export interface RunHeader {
  readonly buildId: string;
  readonly seed: number;
  readonly trackId: string;
  readonly carId: string;
  readonly startedAtTick: number;
  readonly platform?: string;
  /** A feloldott konfiguracio kivonata (config.resolvedJson hash-e). */
  readonly configDigest?: string;
  readonly tireCompound?: string;
  readonly assists?: string;
  readonly weather?: string;
  readonly sampleDivisor?: number;
}

export interface ChannelDef {
  readonly name: string;
  readonly unit: string;
  /** Minden N-edik ticken mintavetelezunk (1 = minden tick). */
  readonly sampleDivisor: number;
}

export interface TelemetrySample {
  readonly tick: number;
  readonly channel: string;
  readonly value: number;
}

export interface ChannelStats {
  readonly count: number;
  readonly min: number;
  readonly max: number;
  readonly mean: number;
  readonly last: number;
}

export const DEFAULT_TELEMETRY_CAPACITY = 65536;

export class TelemetryRecorder {
  readonly header: RunHeader;
  private readonly buffer: RingBuffer<TelemetrySample>;
  private readonly channelDefs = new Map<string, ChannelDef>();

  constructor(header: RunHeader, capacity: number = DEFAULT_TELEMETRY_CAPACITY) {
    this.header = header;
    this.buffer = new RingBuffer<TelemetrySample>(capacity);
  }

  /**
   * Csatorna nyilvantartasba vetele (W02 4.9). Ha van regisztralt csatorna,
   * csak regisztralt csatornara lehet rogziiteni; regisztracio nelkul a
   * regi (szabad) mod el, hogy a vaz hivok ne torjenek.
   */
  registerChannel(def: ChannelDef): void {
    if (def.name.length === 0 || def.unit.length === 0) {
      throw new ApexError({
        code: ErrorCode.SimInvalidArgument,
        category: 'sim',
        message: 'TelemetryRecorder.registerChannel: nev es mertekegyseg kotelezo.',
        context: { channel: def.name },
      });
    }
    if (!Number.isInteger(def.sampleDivisor) || def.sampleDivisor <= 0) {
      throw new ApexError({
        code: ErrorCode.SimInvalidArgument,
        category: 'sim',
        message: 'TelemetryRecorder.registerChannel: a mintaveteli oszto pozitiv egesz kell.',
        context: { channel: def.name, sampleDivisor: def.sampleDivisor },
      });
    }
    if (this.channelDefs.has(def.name)) {
      throw new ApexError({
        code: ErrorCode.SimInvalidArgument,
        category: 'sim',
        message: `TelemetryRecorder.registerChannel: duplikalt csatorna '${def.name}'.`,
        context: { channel: def.name },
      });
    }
    this.channelDefs.set(def.name, def);
  }

  registeredChannels(): ChannelDef[] {
    return [...this.channelDefs.values()].sort((a, b) => a.name.localeCompare(b.name));
  }

  get size(): number {
    return this.buffer.size;
  }

  get droppedCount(): number {
    return this.buffer.overwrittenCount;
  }

  record(tick: number, channel: string, value: number): void {
    if (!Number.isFinite(value) || !Number.isInteger(tick) || tick < 0) {
      throw new ApexError({
        code: ErrorCode.SimInvalidArgument,
        category: 'sim',
        message: 'TelemetryRecorder.record: véges érték és nemnegatív egész tick kell.',
        context: { tick, channel, value: String(value) },
      });
    }
    const def = this.channelDefs.get(channel);
    if (this.channelDefs.size > 0 && def === undefined) {
      throw new ApexError({
        code: ErrorCode.SimInvalidArgument,
        category: 'sim',
        message: `TelemetryRecorder.record: nem regisztralt csatorna '${channel}'.`,
        context: { tick, channel },
      });
    }
    if (def !== undefined && tick % def.sampleDivisor !== 0) return;
    this.buffer.push({ tick, channel, value });
  }

  samples(channel?: string): TelemetrySample[] {
    const all = this.buffer.toArray();
    return channel === undefined ? all : all.filter((s) => s.channel === channel);
  }

  channelStats(channel: string): ChannelStats | undefined {
    const samples = this.samples(channel);
    if (samples.length === 0) return undefined;
    let min = Number.POSITIVE_INFINITY;
    let max = Number.NEGATIVE_INFINITY;
    let sum = 0;
    for (const sample of samples) {
      if (sample.value < min) min = sample.value;
      if (sample.value > max) max = sample.value;
      sum += sample.value;
    }
    const last = samples[samples.length - 1] as TelemetrySample;
    return { count: samples.length, min, max, mean: sum / samples.length, last: last.value };
  }

  channels(): string[] {
    return [...new Set(this.buffer.toArray().map((s) => s.channel))].sort();
  }

  /** Gép által olvasható export: fejléc + minták + eldobott minták száma. */
  exportJson(): string {
    return JSON.stringify({
      header: this.header,
      droppedCount: this.droppedCount,
      samples: this.buffer.toArray(),
    });
  }

  clear(): void {
    this.buffer.clear();
  }
}
