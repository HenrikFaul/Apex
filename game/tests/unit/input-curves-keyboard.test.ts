import { describe, expect, it } from 'vitest';
import { SIM_STEP_SEC } from '../../src/core/fixed-loop';
import {
  applyDeadzoneCurve,
  applyTriggerCurve,
  calibrateAxis,
  calibratePedal,
  mapWheelRange,
  moveToward,
  sanitizeAxis,
  speedRangeFactor,
} from '../../src/sim/input/curves';
import { KeyboardProfile } from '../../src/sim/input/keyboard-profile';
import { DEFAULT_KEYBOARD_PROFILE } from '../../src/sim/input/profile-data';
import {
  createDriverCommand,
  createRawDeviceFrame,
  type RawDeviceFrame,
} from '../../src/sim/input/types';

// W07 4.3-4.4, T-W07-02: leképezések és billentyű-rámpák.
describe('curves', () => {
  it('deadzone-görbe: holtzónában 0, határon folytonos, végén 1', () => {
    expect(applyDeadzoneCurve(0.05, 0.08, 0.97, 1.6)).toBe(0);
    expect(applyDeadzoneCurve(0.08, 0.08, 0.97, 1.6)).toBe(0);
    const justAbove = applyDeadzoneCurve(0.081, 0.08, 0.97, 1.6);
    expect(justAbove).toBeGreaterThan(0);
    expect(justAbove).toBeLessThan(0.001);
    expect(applyDeadzoneCurve(0.97, 0.08, 0.97, 1.6)).toBeCloseTo(1, 10);
    expect(applyDeadzoneCurve(1, 0.08, 0.97, 1.6)).toBe(1);
    expect(applyDeadzoneCurve(-1, 0.08, 0.97, 1.6)).toBe(-1);
  });

  it('deadzone-görbe monoton és előjel-szimmetrikus', () => {
    let prev = -1;
    for (let x = -1; x <= 1.0001; x += 0.05) {
      const y = applyDeadzoneCurve(x, 0.08, 0.97, 1.6);
      expect(y).toBeGreaterThanOrEqual(prev);
      expect(applyDeadzoneCurve(-x, 0.08, 0.97, 1.6)).toBeCloseTo(-y, 12);
      prev = y;
    }
  });

  it('nem véges és tartományon kívüli bemenet kezelve', () => {
    expect(applyDeadzoneCurve(Number.NaN, 0.08, 0.97, 1.6)).toBe(0);
    expect(applyDeadzoneCurve(Number.POSITIVE_INFINITY, 0.08, 0.97, 1.6)).toBe(0);
    expect(applyTriggerCurve(Number.NaN, 0.02, 1)).toBe(0);
    expect(applyTriggerCurve(2, 0.02, 1)).toBe(1);
    expect(applyTriggerCurve(-0.5, 0.02, 1)).toBe(0);
    expect(sanitizeAxis(Number.NaN, -1, 1)).toBe(0);
  });

  it('ravasz-görbe: holtzóna és kitevő', () => {
    expect(applyTriggerCurve(0.02, 0.02, 1)).toBe(0);
    expect(applyTriggerCurve(0.51, 0.02, 1)).toBeCloseTo(0.5, 10);
    expect(applyTriggerCurve(1, 0.02, 2)).toBe(1);
    expect(applyTriggerCurve(0.51, 0.02, 2)).toBeCloseTo(0.25, 10);
  });

  it('kalibráció: közép, szélek, elfajult tartomány', () => {
    expect(calibrateAxis(0.1, -0.9, 0.1, 0.95)).toBe(0);
    expect(calibrateAxis(0.95, -0.9, 0.1, 0.95)).toBe(1);
    expect(calibrateAxis(-0.9, -0.9, 0.1, 0.95)).toBe(-1);
    expect(calibrateAxis(0.525, -0.9, 0.1, 0.95)).toBeCloseTo(0.5, 10);
    expect(calibrateAxis(0.5, 0.5, 0.5, 0.5)).toBe(0);
    expect(calibratePedal(0.6, 0.1, 0.9)).toBeCloseTo(0.625, 10);
    expect(calibratePedal(0.6, 0.9, 0.9)).toBe(0);
  });

  it('kormány-tartomány leképezés: 900 fok eszköz -> 540 fok jármű', () => {
    expect(mapWheelRange(0.6, 900, 540)).toBeCloseTo(1, 10);
    expect(mapWheelRange(0.3, 900, 540)).toBeCloseTo(0.5, 10);
    expect(mapWheelRange(-1, 900, 540)).toBe(-1);
    expect(mapWheelRange(0.5, 540, 540)).toBe(0.5);
  });

  it('sebességfüggő tartomány interpolációja (W07 4.3)', () => {
    const points = DEFAULT_KEYBOARD_PROFILE.speedRangePoints;
    expect(speedRangeFactor(0, points)).toBe(1);
    expect(speedRangeFactor(60, points)).toBe(1);
    expect(speedRangeFactor(120, points)).toBeCloseTo(0.72, 10);
    expect(speedRangeFactor(250, points)).toBeCloseTo(0.35, 10);
    expect(speedRangeFactor(90, points)).toBeCloseTo(0.86, 10);
    expect(speedRangeFactor(400, points)).toBeCloseTo(0.3, 10);
    expect(speedRangeFactor(Number.NaN, points)).toBe(1);
    expect(speedRangeFactor(120, [])).toBe(1);
  });

  it('moveToward nem lő túl', () => {
    expect(moveToward(0, 1, 0.3)).toBeCloseTo(0.3, 12);
    expect(moveToward(0.9, 1, 0.3)).toBe(1);
    expect(moveToward(0, -1, 0.3)).toBeCloseTo(-0.3, 12);
  });
});

function runKeyboard(
  script: (tick: number, raw: RawDeviceFrame) => void,
  ticks: number,
  speedKmh: number,
  profile = new KeyboardProfile(DEFAULT_KEYBOARD_PROFILE),
) {
  const raw = createRawDeviceFrame();
  const cmd = createDriverCommand();
  const steer: number[] = [];
  const throttle: number[] = [];
  const brake: number[] = [];
  for (let tick = 0; tick < ticks; tick += 1) {
    script(tick, raw);
    profile.step(raw, speedKmh / 3.6, SIM_STEP_SEC, cmd);
    steer.push(cmd.steer);
    throttle.push(cmd.throttle);
    brake.push(cmd.brake);
  }
  return { steer, throttle, brake, profile, cmd };
}

describe('KeyboardProfile (W07 4.3)', () => {
  it('felfutás: teljes kitérés pontosan 0,22 s alatt alacsony sebességnél', () => {
    const { steer } = runKeyboard((_t, raw) => (raw.right = true), 60, 30);
    const fullTick = steer.findIndex((v) => v >= 1);
    // 0,22 s * 120 Hz = 26,4 lépés -> a 27. lépésben (index 26) éri el.
    expect(fullTick).toBe(26);
    expect(steer[12]).toBeCloseTo(13 / 120 / 0.22, 10);
  });

  it('elengedés: középre 0,16 s alatt, beragadás nélkül', () => {
    const { steer } = runKeyboard((t, raw) => (raw.right = t < 60), 120, 30);
    expect(steer[59]).toBe(1);
    const zeroTick = steer.findIndex((v, i) => i >= 60 && v === 0);
    // 0,16 s = 19,2 lépés a 60. ticktől.
    expect(zeroTick).toBe(79);
    expect(steer[119]).toBe(0);
  });

  it('ellenirány: nulláig 0,12 s, onnan felfutási ráta, nullátmenet jelölve', () => {
    const profile = new KeyboardProfile(DEFAULT_KEYBOARD_PROFILE);
    const raw = createRawDeviceFrame();
    const cmd = createDriverCommand();
    raw.left = true;
    for (let tick = 0; tick < 60; tick += 1) profile.step(raw, 30 / 3.6, SIM_STEP_SEC, cmd);
    expect(cmd.steer).toBe(-1);
    raw.left = false;
    raw.right = true;
    let zeroCrossTick = -1;
    let crossedFlagSeen = false;
    for (let tick = 0; tick < 60; tick += 1) {
      profile.step(raw, 30 / 3.6, SIM_STEP_SEC, cmd);
      if (profile.lastStepZeroCrossed) crossedFlagSeen = true;
      if (zeroCrossTick < 0 && cmd.steer >= 0) zeroCrossTick = tick;
    }
    // 0,12 s = 14,4 lépés: a 15. lépésben (index 14) megy át nullán.
    expect(zeroCrossTick).toBe(14);
    expect(crossedFlagSeen).toBe(true);
    expect(cmd.steer).toBe(1);
  });

  it('sebességfüggő tartomány: 250 km/h-nál 35% a cél, kikapcsolható', () => {
    const { steer } = runKeyboard((_t, raw) => (raw.right = true), 120, 250);
    expect(steer[119]).toBeCloseTo(0.35, 10);
    const noRange = new KeyboardProfile({
      ...DEFAULT_KEYBOARD_PROFILE,
      speedRangeEnabled: false,
    });
    const result = runKeyboard((_t, raw) => (raw.right = true), 120, 250, noRange);
    expect(result.steer[119]).toBe(1);
  });

  it('mindkét irány lenyomva: semleges cél', () => {
    const { steer } = runKeyboard(
      (t, raw) => {
        raw.right = true;
        raw.left = t >= 60;
      },
      180,
      30,
    );
    expect(steer[59]).toBe(1);
    expect(steer[179]).toBe(0);
  });

  it('gáz/fék rámpák és elsőbbség (alap: fék)', () => {
    const { throttle, brake } = runKeyboard(
      (t, raw) => {
        raw.throttleButton = t < 120;
        raw.brakeButton = t >= 60 && t < 120;
      },
      240,
      30,
    );
    // Gáz teljes 0,20 s = 24 lépés alatt.
    expect(throttle[23]).toBeCloseTo(1, 10);
    // Fék megjelenésekor a gáz célja 0, 0,10 s alatt elenged.
    expect(throttle[71]).toBeCloseTo(0, 10);
    // Fék teljes 0,12 s = 14,4 lépés alatt a 60. ticktől.
    expect(brake[74]).toBeCloseTo(1, 10);
    // Minden elengedve: nincs maradó parancs.
    expect(throttle[239]).toBe(0);
    expect(brake[239]).toBe(0);
  });

  it('pedál-elsőbbség beállítható: gáz és mindkettő', () => {
    const throttleFirst = new KeyboardProfile({
      ...DEFAULT_KEYBOARD_PROFILE,
      pedalPriority: 'throttle',
    });
    const a = runKeyboard(
      (_t, raw) => {
        raw.throttleButton = true;
        raw.brakeButton = true;
      },
      120,
      30,
      throttleFirst,
    );
    expect(a.throttle[119]).toBe(1);
    expect(a.brake[119]).toBe(0);
    const both = new KeyboardProfile({ ...DEFAULT_KEYBOARD_PROFILE, pedalPriority: 'both' });
    const b = runKeyboard(
      (_t, raw) => {
        raw.throttleButton = true;
        raw.brakeButton = true;
      },
      120,
      30,
      both,
    );
    expect(b.throttle[119]).toBe(1);
    expect(b.brake[119]).toBe(1);
  });

  it('kézifék (drift) rámpa és váltás/DRS átadás', () => {
    const profile = new KeyboardProfile(DEFAULT_KEYBOARD_PROFILE);
    const raw = createRawDeviceFrame();
    const cmd = createDriverCommand();
    raw.handbrakeButton = true;
    raw.gearUpEdge = true;
    raw.drsHeld = true;
    for (let tick = 0; tick < 12; tick += 1) profile.step(raw, 0, SIM_STEP_SEC, cmd);
    expect(cmd.handbrake).toBeCloseTo(1, 10);
    expect(cmd.gearRequest).toBe(1);
    expect(cmd.drs).toBe(true);
    raw.gearUpEdge = false;
    raw.gearDownEdge = true;
    profile.step(raw, 0, SIM_STEP_SEC, cmd);
    expect(cmd.gearRequest).toBe(-1);
  });

  it('rámpa képkockasebességtől független: azonos tick-sor azonos eredmény', () => {
    const script = (t: number, raw: RawDeviceFrame) => {
      raw.right = t >= 10 && t < 50;
      raw.throttleButton = t >= 20;
    };
    const first = runKeyboard(script, 120, 120);
    const second = runKeyboard(script, 120, 120);
    expect(second.steer).toEqual(first.steer);
    expect(second.throttle).toEqual(first.throttle);
  });
});
