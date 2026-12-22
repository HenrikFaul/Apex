import { describe, expect, it } from 'vitest';
import { fnv1a32, hashNumbers, hashToHex } from '../../src/core/hash';
import {
  SnapshotPair,
  clamp01,
  lerp,
  lerpAngleRad,
  lerpVec3,
  slerpQuat,
} from '../../src/core/interpolation';
import {
  QUAT_IDENTITY,
  quatFromAxisAngle,
  quatMultiply,
  quatNormalize,
  quatRotateVec,
  quatSlerp,
  vec3,
  vecAdd,
  vecCross,
  vecDot,
  vecLength,
  vecNormalize,
  vecScale,
  vecSub,
} from '../../src/core/math';
import { Prng } from '../../src/core/prng';
import { ApexError } from '../../src/core/result';
import { RingBuffer, TelemetryRecorder } from '../../src/core/telemetry';

describe('math', () => {
  it('vektorműveletek', () => {
    const a = vec3(1, 2, 3);
    const b = vec3(4, -5, 6);
    expect(vecAdd(a, b)).toEqual({ x: 5, y: -3, z: 9 });
    expect(vecSub(a, b)).toEqual({ x: -3, y: 7, z: -3 });
    expect(vecScale(a, 2)).toEqual({ x: 2, y: 4, z: 6 });
    expect(vecDot(a, b)).toBe(12);
    expect(vecCross(vec3(1, 0, 0), vec3(0, 1, 0))).toEqual({ x: 0, y: 0, z: 1 });
    expect(vecLength(vec3(3, 4, 0))).toBe(5);
    expect(vecNormalize(vec3(0, 3, 0))).toEqual({ x: 0, y: 1, z: 0 });
    expect(vecNormalize(vec3(0, 0, 0))).toEqual({ x: 0, y: 0, z: 0 });
  });

  it('kvaternió: forgatás, szorzás, normalizálás', () => {
    const yaw90 = quatFromAxisAngle(vec3(0, 1, 0), Math.PI / 2);
    const rotated = quatRotateVec(yaw90, vec3(1, 0, 0));
    expect(rotated.x).toBeCloseTo(0, 12);
    expect(rotated.z).toBeCloseTo(-1, 12);
    expect(quatMultiply(QUAT_IDENTITY, yaw90)).toEqual(yaw90);
    expect(quatNormalize({ x: 0, y: 0, z: 0, w: 0 })).toEqual(QUAT_IDENTITY);
    const normalized = quatNormalize({ x: 2, y: 0, z: 0, w: 0 });
    expect(normalized.x).toBe(1);
  });

  it('slerp azonos, ellentétes és közeli orientációra', () => {
    const a = quatFromAxisAngle(vec3(0, 1, 0), 0);
    const b = quatFromAxisAngle(vec3(0, 1, 0), Math.PI);
    expect(quatSlerp(a, a, 0.5)).toEqual(a);
    const mid = quatSlerp(a, b, 0.5);
    const rotated = quatRotateVec(mid, vec3(1, 0, 0));
    expect(rotated.z).toBeCloseTo(-1, 10);
    const negated = { x: -b.x, y: -b.y, z: -b.z, w: -b.w };
    expect(quatRotateVec(quatSlerp(a, negated, 1), vec3(1, 0, 0)).x).toBeCloseTo(-1, 10);
    const near = quatFromAxisAngle(vec3(0, 1, 0), 0.001);
    expect(quatSlerp(a, near, 0.5).w).toBeCloseTo(1, 6);
    expect(slerpQuat(a, b, 2)).toEqual(quatSlerp(a, b, 1));
  });
});

describe('interpoláció', () => {
  it('clamp01, lerp, lerpVec3 nem extrapolál', () => {
    expect(clamp01(Number.NaN)).toBe(0);
    expect(clamp01(-1)).toBe(0);
    expect(clamp01(2)).toBe(1);
    expect(lerp(0, 10, 0.25)).toBe(2.5);
    expect(lerp(0, 10, 5)).toBe(10);
    expect(lerpVec3(vec3(0, 0, 0), vec3(2, 4, 6), 0.5)).toEqual({ x: 1, y: 2, z: 3 });
  });

  it('szöginterpoláció a rövidebb íven, ±π átlépéssel', () => {
    const result = lerpAngleRad(Math.PI - 0.1, -Math.PI + 0.1, 0.5);
    expect(Math.abs(Math.abs(result) - Math.PI)).toBeLessThan(1e-12);
    expect(lerpAngleRad(0, Math.PI / 2, 0.5)).toBeCloseTo(Math.PI / 4, 12);
  });

  it('SnapshotPair: push, snapTo és sample', () => {
    const pair = new SnapshotPair(10);
    expect(pair.previous).toBe(10);
    expect(pair.current).toBe(10);
    pair.push(20);
    expect(pair.previous).toBe(10);
    expect(pair.current).toBe(20);
    expect(pair.sample(0.5, (prev, curr, alpha) => lerp(prev, curr, alpha))).toBe(15);
    pair.snapTo(99);
    expect(pair.previous).toBe(99);
    expect(pair.current).toBe(99);
  });
});

describe('hash és PRNG eszközök', () => {
  it('fnv1a32 ismert válaszú tesztvektorok', () => {
    expect(fnv1a32('')).toBe(0x811c9dc5);
    expect(fnv1a32('a')).toBe(0x2b24d044);
    expect(fnv1a32('apex')).toBe(0x879a7cc9);
  });

  it('hashNumbers érzékeny egyetlen bit változására', () => {
    const base = hashNumbers([1, 2, 3]);
    expect(hashNumbers([1, 2, 3])).toBe(base);
    expect(hashNumbers([1, 2, 3.0000000000000004])).not.toBe(base);
    expect(hashNumbers([])).toBe(0x811c9dc5);
    expect(hashToHex(0xabc)).toBe('00000abc');
    expect(hashToHex(base)).toHaveLength(8);
  });

  it('fork független folyamot ad, a szülő húzásai nem befolyásolják', () => {
    const parent = new Prng(42);
    const childA = parent.fork('ai');
    const seqA = Array.from({ length: 10 }, () => childA.next());
    for (let i = 0; i < 100; i++) parent.next();
    const childB = parent.fork('ai');
    expect(Array.from({ length: 10 }, () => childB.next())).toEqual(seqA);
    const weather = parent.fork('weather');
    expect(weather.next()).not.toBe(seqA[0]);
  });

  it('állapot mentése és visszaállítása azonos folytatást ad', () => {
    const prng = new Prng(9);
    for (let i = 0; i < 50; i++) prng.next();
    const restored = Prng.fromState(prng.seed, prng.getState());
    expect(Array.from({ length: 20 }, () => restored.next())).toEqual(
      Array.from({ length: 20 }, () => prng.next()),
    );
  });

  it('nextRange, nextBool, pick, shuffled és hibás bemenetek', () => {
    const prng = new Prng(5);
    for (let i = 0; i < 100; i++) {
      const value = prng.nextRange(2, 3);
      expect(value).toBeGreaterThanOrEqual(2);
      expect(value).toBeLessThan(3);
    }
    expect(new Prng(1).nextBool(1)).toBe(true);
    expect(new Prng(1).nextBool(0)).toBe(false);
    expect(['a', 'b', 'c']).toContain(prng.pick(['a', 'b', 'c']));
    const shuffled = prng.shuffled([1, 2, 3, 4, 5]);
    expect([...shuffled].sort()).toEqual([1, 2, 3, 4, 5]);
    expect(() => new Prng(Number.NaN)).toThrow(ApexError);
    expect(() => prng.nextRange(3, 3)).toThrow(ApexError);
    expect(() => prng.nextInt(5, 5)).toThrow(ApexError);
    expect(() => prng.pick([])).toThrow(ApexError);
  });
});

describe('telemetria', () => {
  it('RingBuffer körbeír, a felülírást számlálja', () => {
    const buffer = new RingBuffer<number>(3);
    for (const value of [1, 2, 3, 4, 5]) buffer.push(value);
    expect(buffer.capacity).toBe(3);
    expect(buffer.size).toBe(3);
    expect(buffer.overwrittenCount).toBe(2);
    expect(buffer.toArray()).toEqual([3, 4, 5]);
    expect(buffer.at(0)).toBe(3);
    expect(buffer.at(2)).toBe(5);
    expect(buffer.at(3)).toBeUndefined();
    expect(buffer.at(-1)).toBeUndefined();
    buffer.clear();
    expect(buffer.size).toBe(0);
    expect(buffer.overwrittenCount).toBe(0);
    expect(() => new RingBuffer(0)).toThrow(ApexError);
  });

  it('TelemetryRecorder rögzít, statisztikát és JSON exportot ad', () => {
    const recorder = new TelemetryRecorder({
      buildId: 'abc1234-20261222',
      seed: 1,
      trackId: 'track-a',
      carId: 'car-a',
      startedAtTick: 0,
      platform: 'node',
      weather: 'dry',
    });
    recorder.record(0, 'speed', 10);
    recorder.record(1, 'speed', 20);
    recorder.record(2, 'rpm', 5000);
    expect(recorder.size).toBe(3);
    expect(recorder.droppedCount).toBe(0);
    expect(recorder.channels()).toEqual(['rpm', 'speed']);
    expect(recorder.samples('speed')).toHaveLength(2);
    const stats = recorder.channelStats('speed');
    expect(stats).toEqual({ count: 2, min: 10, max: 20, mean: 15, last: 20 });
    expect(recorder.channelStats('nincs')).toBeUndefined();
    const exported = JSON.parse(recorder.exportJson()) as {
      header: { buildId: string };
      samples: unknown[];
    };
    expect(exported.header.buildId).toBe('abc1234-20261222');
    expect(exported.samples).toHaveLength(3);
    recorder.clear();
    expect(recorder.size).toBe(0);
  });

  it('csatorna-nyilvántartás: csak regisztrált csatorna, mintavételi osztóval', () => {
    const recorder = new TelemetryRecorder(
      { buildId: 'x', seed: 1, trackId: 't', carId: 'c', startedAtTick: 0 },
      100,
    );
    recorder.registerChannel({ name: 'speed', unit: 'm/s', sampleDivisor: 2 });
    expect(recorder.registeredChannels()).toEqual([
      { name: 'speed', unit: 'm/s', sampleDivisor: 2 },
    ]);
    recorder.record(0, 'speed', 1);
    recorder.record(1, 'speed', 2);
    recorder.record(2, 'speed', 3);
    expect(recorder.samples('speed').map((s) => s.tick)).toEqual([0, 2]);
    expect(() => recorder.record(4, 'rpm', 1)).toThrow(ApexError);
    expect(() =>
      recorder.registerChannel({ name: 'speed', unit: 'm/s', sampleDivisor: 1 }),
    ).toThrow(ApexError);
    expect(() => recorder.registerChannel({ name: '', unit: 'm/s', sampleDivisor: 1 })).toThrow(
      ApexError,
    );
    expect(() => recorder.registerChannel({ name: 'x', unit: '', sampleDivisor: 1 })).toThrow(
      ApexError,
    );
    expect(() => recorder.registerChannel({ name: 'x', unit: 'u', sampleDivisor: 0 })).toThrow(
      ApexError,
    );
  });

  it('érvénytelen minta kivételt dob', () => {
    const recorder = new TelemetryRecorder({
      buildId: 'x',
      seed: 1,
      trackId: 't',
      carId: 'c',
      startedAtTick: 0,
    });
    expect(() => recorder.record(-1, 'speed', 1)).toThrow(ApexError);
    expect(() => recorder.record(0, 'speed', Number.NaN)).toThrow(ApexError);
  });
});
