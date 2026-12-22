import { describe, expect, it } from 'vitest';
import { CommandQueue } from '../../src/core/command-queue';
import { FixedLoop } from '../../src/core/fixed-loop';
import { hashNumbers } from '../../src/core/hash';
import { Prng } from '../../src/core/prng';

/**
 * Determinizmus-harness (W02 T-W02-10, QG-SIM-01/02).
 * Próbarendszer: 32 pont seedelt erők és tick-bélyeges parancsok alatt.
 * Ugyanaz a parancsnapló 30/60/144 FPS és szabálytalan képkockaidők
 * mellett tickenként bitre azonos állapot-hash-t kell adjon.
 */

const PARTICLES = 32;
const TOTAL_TICKS = 7200; // 60 s szimulációs idő 120 Hz-en

interface Probe {
  readonly positions: Float64Array;
  readonly velocities: Float64Array;
}

function runScenario(frameDts: readonly number[]): { hashes: number[]; droppedSec: number } {
  const prng = new Prng(20261222).fork('probe');
  const probe: Probe = {
    positions: new Float64Array(PARTICLES * 2),
    velocities: new Float64Array(PARTICLES * 2),
  };
  for (let i = 0; i < PARTICLES * 2; i++) {
    probe.positions[i] = prng.nextRange(-10, 10);
    probe.velocities[i] = prng.nextRange(-1, 1);
  }
  const commands = new CommandQueue<{ particle: number; impulse: number }>();
  const commandPrng = new Prng(7).fork('commands');
  for (let tick = 120; tick < TOTAL_TICKS; tick += 120) {
    commands.enqueue(tick, {
      particle: commandPrng.nextInt(0, PARTICLES),
      impulse: commandPrng.nextRange(-2, 2),
    });
  }
  const hashes: number[] = [];
  const loop = new FixedLoop({
    onStep: (tick, stepDtSec) => {
      for (const drained of commands.drain(tick)) {
        const idx = drained.command.particle * 2;
        probe.velocities[idx] = (probe.velocities[idx] as number) + drained.command.impulse;
      }
      for (let i = 0; i < PARTICLES * 2; i++) {
        const velocity = probe.velocities[i] as number;
        probe.positions[i] = (probe.positions[i] as number) + velocity * stepDtSec;
        probe.velocities[i] = velocity * 0.999;
      }
      hashes.push(hashNumbers([...probe.positions, ...probe.velocities]));
    },
  });
  for (const dt of frameDts) {
    if (loop.tick >= TOTAL_TICKS) break;
    loop.advance(dt);
  }
  // A képkockaidő-kvantálás miatt a szabálytalan sorozat egy tickkel
  // rövidebb lehet; a hiányzó ticket egy extra képkocka pótolja, a
  // hash-sorozatot pontosan TOTAL_TICKS hosszra vágjuk.
  while (loop.tick < TOTAL_TICKS) loop.advance(1 / 60);
  return { hashes: hashes.slice(0, TOTAL_TICKS), droppedSec: loop.totalDroppedSec };
}

function constantFrames(fps: number, seconds: number): number[] {
  return Array.from({ length: fps * seconds }, () => 1 / fps);
}

function irregularFrames(seed: number, seconds: number): number[] {
  const prng = new Prng(seed);
  const frames: number[] = [];
  let elapsed = 0;
  while (elapsed < seconds) {
    const dt = Math.min(seconds - elapsed, 0.002 + prng.next() * 0.04);
    frames.push(dt);
    elapsed += dt;
  }
  return frames;
}

// Explicit timeout: coverage + parallel workers on shared CI VM can exceed the 5 s default
// (alone each case runs <0.5 s); assertions unchanged.
describe('QG-SIM-01 determinizmus', { timeout: 60_000 }, () => {
  it('SC-DET-01: 30/60/144 FPS mellett tickenként azonos hash 7200 ticken át', () => {
    const at30 = runScenario(constantFrames(30, 60));
    const at60 = runScenario(constantFrames(60, 60));
    const at144 = runScenario(constantFrames(144, 60));
    expect(at30.hashes).toHaveLength(TOTAL_TICKS);
    expect(at60.hashes).toEqual(at30.hashes);
    expect(at144.hashes).toEqual(at30.hashes);
    expect(at30.droppedSec).toBe(0);
  });

  it('SC-DET-02: szabálytalan képkockaidők három seeddel azonos hash-t adnak', () => {
    const reference = runScenario(constantFrames(60, 60));
    for (const seed of [1, 2, 3]) {
      const run = runScenario(irregularFrames(seed, 60));
      expect(run.hashes).toEqual(reference.hashes);
      expect(run.droppedSec).toBe(0);
    }
  });

  it('SC-DET-03: ugyanaz a futás háromszor egymás után azonos', () => {
    const first = runScenario(constantFrames(60, 60));
    for (let i = 0; i < 2; i++) {
      expect(runScenario(constantFrames(60, 60)).hashes).toEqual(first.hashes);
    }
  });
});

describe('QG-SIM-02 időadósság', () => {
  it('SC-DEBT-01: 250 ms-os képkocka adósságot naplóz, a többi nem dob el lépést', () => {
    const frames: number[] = [];
    for (let second = 0; second < 10; second++) {
      for (let i = 0; i < 59; i++) frames.push(1 / 60);
      frames.push(second % 5 === 4 ? 0.25 : 1 / 60);
    }
    const debts: { frame: number; stepsDropped: number }[] = [];
    const loop = new FixedLoop({
      onStep: () => undefined,
      onTimeDebt: (event) => debts.push({ frame: event.frame, stepsDropped: event.stepsDropped }),
    });
    for (const dt of frames) loop.advance(dt);
    // 250 ms = 30 lépés, plafon 16, tehát 14 lépés adósság alkalmanként, kétszer.
    expect(debts).toHaveLength(2);
    expect(debts.every((d) => d.stepsDropped === 14)).toBe(true);
    expect(loop.totalDroppedSec).toBeCloseTo(28 / 120, 12);
  });

  it('100 ms alatti képkockáknál nulla eldobott lépés', () => {
    const loop = new FixedLoop({ onStep: () => undefined });
    const prng = new Prng(3);
    for (let i = 0; i < 5000; i++) loop.advance(prng.next() * 0.1);
    expect(loop.totalDroppedSec).toBe(0);
    expect(loop.timeDebtEventCount).toBe(0);
  });
});
