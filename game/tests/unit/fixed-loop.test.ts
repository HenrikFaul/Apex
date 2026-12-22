import { describe, expect, it } from 'vitest';
import { DEFAULT_MAX_STEPS_PER_FRAME, FixedLoop, SIM_STEP_HZ } from '../../src/core/fixed-loop';
import { Prng } from '../../src/core/prng';
import { ApexError, ErrorCode } from '../../src/core/result';

function loopWithCounter(): { loop: FixedLoop; ticks: number[] } {
  const ticks: number[] = [];
  const loop = new FixedLoop({
    onStep: (tick) => {
      ticks.push(tick);
    },
  });
  return { loop, ticks };
}

describe('FixedLoop lépésszám (W02 7.2.1)', () => {
  it('1/60 s állandó képkockaidő 600 képkockán pontosan 1200 lépés', () => {
    const { loop } = loopWithCounter();
    for (let i = 0; i < 600; i++) loop.advance(1 / 60);
    expect(loop.tick).toBe(1200);
    expect(loop.simTimeSec).toBe(10);
    expect(loop.totalDroppedSec).toBe(0);
  });

  it('1/144 s állandó, 1440 képkocka pontosan 1200 lépés', () => {
    const { loop } = loopWithCounter();
    for (let i = 0; i < 1440; i++) loop.advance(1 / 144);
    expect(loop.tick).toBe(1200);
  });

  it('1/30 s állandó, 300 képkocka pontosan 1200 lépés', () => {
    const { loop } = loopWithCounter();
    for (let i = 0; i < 300; i++) loop.advance(1 / 30);
    expect(loop.tick).toBe(1200);
  });

  it('seedelt szabálytalan sorozat összesen 10 s alatt 1200 lépés', () => {
    const { loop } = loopWithCounter();
    const prng = new Prng(1234);
    let remaining = 10;
    while (remaining > 0) {
      const dt = Math.min(remaining, 0.001 + prng.next() * 0.05);
      loop.advance(dt);
      remaining -= dt;
    }
    expect(loop.tick).toBe(1200);
    expect(loop.alpha).toBeGreaterThanOrEqual(0);
    expect(loop.alpha).toBeLessThan(1);
  });

  it('a 200 ms-os képkocka 16 lépést futtat és 8 lépést adósságként naplóz', () => {
    const debts: number[] = [];
    const loop = new FixedLoop({
      onStep: () => undefined,
      onTimeDebt: (event) => {
        debts.push(event.stepsDropped);
        expect(event.frame).toBe(1);
        expect(event.stepsRun).toBe(16);
        expect(event.droppedSec).toBeCloseTo(8 / 120, 12);
        expect(event.totalDroppedSec).toBeCloseTo(8 / 120, 12);
      },
    });
    const report = loop.advance(0.2);
    expect(report.steps).toBe(DEFAULT_MAX_STEPS_PER_FRAME);
    expect(report.droppedSec).toBeCloseTo(8 / 120, 12);
    expect(debts).toEqual([8]);
    expect(loop.timeDebtEventCount).toBe(1);
    expect(loop.timeDebtLog).toHaveLength(1);
  });

  it('a 100 ms-os képkocka 12 lépés adósság nélkül (QG-SIM-02)', () => {
    const { loop } = loopWithCounter();
    const report = loop.advance(0.1);
    expect(report.steps).toBe(12);
    expect(report.droppedSec).toBe(0);
    expect(loop.totalDroppedSec).toBe(0);
  });

  it('szünet alatt 0 lépés, a szünetidő számlálója nő', () => {
    const { loop } = loopWithCounter();
    loop.advance(1 / 60);
    loop.pause();
    const report = loop.advance(0.5);
    expect(report.steps).toBe(0);
    expect(report.paused).toBe(true);
    expect(loop.paused).toBe(true);
    expect(loop.totalPausedSec).toBeCloseTo(0.5, 12);
    expect(loop.tick).toBe(2);
    loop.resume();
    expect(loop.advance(1 / 60).steps).toBe(2);
  });

  it('negatív, NaN és végtelen képkockaidő típusos kivételt dob', () => {
    const { loop } = loopWithCounter();
    for (const dt of [-0.01, Number.NaN, Number.POSITIVE_INFINITY]) {
      try {
        loop.advance(dt);
        expect.unreachable('kivételt kellett volna dobnia');
      } catch (thrown) {
        expect(thrown).toBeInstanceOf(ApexError);
        expect((thrown as ApexError).code).toBe(ErrorCode.SimInvalidFrameTime);
      }
    }
  });

  it('az interpolációs tényező mindig a [0, 1) tartományban van', () => {
    const { loop } = loopWithCounter();
    const prng = new Prng(77);
    for (let i = 0; i < 1000; i++) {
      const report = loop.advance(prng.next() * 0.09);
      expect(report.alpha).toBeGreaterThanOrEqual(0);
      expect(report.alpha).toBeLessThan(1);
    }
  });

  it('a jelentés-objektum újrahasznosított (S-02, nulla allokáció képkockánként)', () => {
    const { loop } = loopWithCounter();
    const first = loop.advance(1 / 60);
    for (let i = 0; i < 10000; i++) {
      expect(loop.advance(1 / 60)).toBe(first);
    }
    expect(first.tick).toBe(loop.tick);
  });

  it('az óra újrahasznosított nézetet ad', () => {
    const { loop } = loopWithCounter();
    loop.advance(1 / 60);
    const clock = loop.clock;
    expect(clock.tick).toBe(2);
    expect(clock.timeSec).toBeCloseTo(2 / SIM_STEP_HZ, 12);
    loop.advance(1 / 60);
    expect(loop.clock).toBe(clock);
    expect(clock.tick).toBe(4);
  });

  it('érvénytelen opciók típusos kivételt dobnak', () => {
    expect(() => new FixedLoop({ stepHz: 0, onStep: () => undefined })).toThrow(ApexError);
    expect(() => new FixedLoop({ maxStepsPerFrame: 1.5, onStep: () => undefined })).toThrow(
      ApexError,
    );
  });

  it('reset minden számlálót nulláz', () => {
    const { loop } = loopWithCounter();
    loop.advance(0.2);
    loop.pause();
    loop.advance(1);
    loop.reset();
    expect(loop.tick).toBe(0);
    expect(loop.frames).toBe(0);
    expect(loop.totalDroppedSec).toBe(0);
    expect(loop.timeDebtEventCount).toBe(0);
    expect(loop.timeDebtLog).toHaveLength(0);
    expect(loop.paused).toBe(false);
    expect(loop.totalPausedSec).toBe(0);
    expect(loop.alpha).toBe(0);
  });

  it('egyedi lépésköz és plafon tiszteletben tartva', () => {
    let steps = 0;
    const loop = new FixedLoop({
      stepHz: 60,
      maxStepsPerFrame: 3,
      onStep: () => {
        steps++;
      },
    });
    expect(loop.stepHz).toBe(60);
    expect(loop.stepDtSec).toBeCloseTo(1 / 60, 12);
    expect(loop.maxStepsPerFrame).toBe(3);
    const report = loop.advance(0.2);
    expect(report.steps).toBe(3);
    expect(steps).toBe(3);
    expect(report.droppedSec).toBeCloseTo(9 / 60, 12);
  });
});
