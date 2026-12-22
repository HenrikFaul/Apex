import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SIM_STEP_SEC } from '../../src/core/fixed-loop';
import { GamepadProfile, TouchProfile, WheelProfile } from '../../src/sim/input/analog-profile';
import {
  DEFAULT_GAMEPAD_PROFILE,
  DEFAULT_KEYBOARD_PROFILE,
  DEFAULT_TOUCH_PROFILE,
  DEFAULT_WHEEL_PROFILE,
  validateProfileData,
} from '../../src/sim/input/profile-data';
import {
  createDriverCommand,
  createRawDeviceFrame,
  type DeviceKind,
  type RawDeviceFrame,
} from '../../src/sim/input/types';

// W07 4.4, T-W07-03/04: kontroller/kormány/érintő profil + adatfájlok.
function rawWith(patch: Partial<RawDeviceFrame>): RawDeviceFrame {
  return { ...createRawDeviceFrame(), ...patch };
}

describe('GamepadProfile', () => {
  const profile = new GamepadProfile(DEFAULT_GAMEPAD_PROFILE);
  const cmd = createDriverCommand();

  it('holtzóna és görbe: közép finom, végkitérés teljes', () => {
    profile.step(rawWith({ steerAxis: 0.05 }), 0, SIM_STEP_SEC, cmd);
    expect(cmd.steer).toBe(0);
    profile.step(rawWith({ steerAxis: 1 }), 0, SIM_STEP_SEC, cmd);
    expect(cmd.steer).toBe(1);
    profile.step(rawWith({ steerAxis: 0.5 }), 0, SIM_STEP_SEC, cmd);
    // ((0,5-0,08)/(0,97-0,08))^1,6 ≈ 0,30: finom közép.
    expect(cmd.steer).toBeCloseTo(Math.pow(0.42 / 0.89, 1.6), 10);
    expect(cmd.steer).toBeLessThan(0.35);
  });

  it('ravaszok lineárisak 0,02 holtzónával, fék-elsőbbséggel', () => {
    profile.step(rawWith({ throttleAxis: 0.51 }), 0, SIM_STEP_SEC, cmd);
    expect(cmd.throttle).toBeCloseTo(0.5, 10);
    profile.step(rawWith({ throttleAxis: 1, brakeAxis: 0.5 }), 0, SIM_STEP_SEC, cmd);
    expect(cmd.throttle).toBe(0);
    expect(cmd.brake).toBeGreaterThan(0);
  });

  it('nem véges tengely nem szivárog át', () => {
    profile.step(
      rawWith({ steerAxis: Number.NaN, throttleAxis: Number.POSITIVE_INFINITY }),
      0,
      SIM_STEP_SEC,
      cmd,
    );
    expect(cmd.steer).toBe(0);
    expect(cmd.throttle).toBe(0);
  });

  it('simítás alapból nincs; bekapcsolva egyetlen fokozat', () => {
    const smoothed = new GamepadProfile({ ...DEFAULT_GAMEPAD_PROFILE, smoothingTauSec: 0.05 });
    smoothed.step(rawWith({ steerAxis: 0 }), 0, SIM_STEP_SEC, cmd);
    smoothed.step(rawWith({ steerAxis: 1 }), 0, SIM_STEP_SEC, cmd);
    expect(cmd.steer).toBeGreaterThan(0);
    expect(cmd.steer).toBeLessThan(0.3);
    for (let i = 0; i < 120; i += 1) {
      smoothed.step(rawWith({ steerAxis: 1 }), 0, SIM_STEP_SEC, cmd);
    }
    expect(cmd.steer).toBeCloseTo(1, 3);
  });
});

describe('WheelProfile', () => {
  it('kalibráció és tartomány-leképezés szimulált eszközzel', () => {
    const profile = new WheelProfile({
      ...DEFAULT_WHEEL_PROFILE,
      steerCalibration: { min: -0.98, center: 0.02, max: 0.99 },
    });
    const cmd = createDriverCommand();
    profile.step(rawWith({ steerAxis: 0.02 }), 0, SIM_STEP_SEC, cmd);
    expect(cmd.steer).toBe(0);
    // Eszköz 60%-os kitérése (270 fok) = jármű teljes kitérés (540/2).
    profile.step(rawWith({ steerAxis: 0.02 + 0.6 * 0.97 }), 0, SIM_STEP_SEC, cmd);
    expect(cmd.steer).toBeCloseTo(1, 10);
    profile.step(rawWith({ steerAxis: 0.02 + 0.3 * 0.97 }), 0, SIM_STEP_SEC, cmd);
    expect(cmd.steer).toBeCloseTo(0.5, 10);
  });

  it('pedál-kalibráció és görbe; gáz+fék együtt megengedett (both)', () => {
    const profile = new WheelProfile({
      ...DEFAULT_WHEEL_PROFILE,
      throttleCalibration: { min: 0.05, max: 0.95 },
      brakeCalibration: { min: 0.05, max: 0.95 },
    });
    const cmd = createDriverCommand();
    profile.step(rawWith({ throttleAxis: 0.95, brakeAxis: 0.5 }), 0, SIM_STEP_SEC, cmd);
    expect(cmd.throttle).toBeCloseTo(1, 10);
    expect(cmd.brake).toBeGreaterThan(0.4);
    expect(cmd.brake).toBeLessThan(0.55);
  });

  it('kuplung és nyomatékjel kivezetése; FFB őszintén nem támogatott', () => {
    const profile = new WheelProfile(DEFAULT_WHEEL_PROFILE);
    profile.setClutchAxis(0.75);
    expect(profile.clutch01).toBeCloseTo(0.75, 10);
    expect(profile.torqueSignal.aligningTorqueNm).toBe(0);
    profile.torqueSignal.aligningTorqueNm = 4.2;
    profile.reset();
    expect(profile.torqueSignal.aligningTorqueNm).toBe(0);
    expect(DEFAULT_WHEEL_PROFILE.forceFeedbackSupported).toBe(false);
  });
});

describe('TouchProfile', () => {
  it('csúszka-kormány holtzónával, analóg pedálok', () => {
    const profile = new TouchProfile(DEFAULT_TOUCH_PROFILE);
    const cmd = createDriverCommand();
    profile.step(rawWith({ steerAxis: 0.02 }), 0, SIM_STEP_SEC, cmd);
    expect(cmd.steer).toBe(0);
    profile.step(rawWith({ steerAxis: -1, throttleAxis: 0.8 }), 0, SIM_STEP_SEC, cmd);
    expect(cmd.steer).toBe(-1);
    expect(cmd.throttle).toBeGreaterThan(0.7);
  });

  it('automata gáz választható; fék felülírja', () => {
    const profile = new TouchProfile({ ...DEFAULT_TOUCH_PROFILE, autoThrottle: true });
    const cmd = createDriverCommand();
    profile.step(rawWith({}), 0, SIM_STEP_SEC, cmd);
    expect(cmd.throttle).toBe(1);
    profile.step(rawWith({ brakeAxis: 0.8 }), 0, SIM_STEP_SEC, cmd);
    expect(cmd.throttle).toBe(0);
    expect(cmd.brake).toBeGreaterThan(0.7);
  });

  it('döntés-leképezés fokból tengelyre', () => {
    const profile = new TouchProfile(DEFAULT_TOUCH_PROFILE);
    expect(profile.tiltToSteerAxis(35)).toBe(1);
    expect(profile.tiltToSteerAxis(-17.5)).toBeCloseTo(-0.5, 10);
    expect(profile.tiltToSteerAxis(Number.NaN)).toBe(0);
  });
});

describe('profil-adatfájlok (data/input-profiles)', () => {
  const cases: { device: DeviceKind; file: string; defaults: unknown }[] = [
    { device: 'keyboard', file: 'keyboard.json', defaults: DEFAULT_KEYBOARD_PROFILE },
    { device: 'gamepad', file: 'gamepad.json', defaults: DEFAULT_GAMEPAD_PROFILE },
    { device: 'wheel', file: 'wheel.json', defaults: DEFAULT_WHEEL_PROFILE },
    { device: 'touch', file: 'touch.json', defaults: DEFAULT_TOUCH_PROFILE },
  ];

  for (const { device, file, defaults } of cases) {
    it(`${file}: érvényes és egyezik a kód-alapértékkel (drift-őr)`, () => {
      const data: unknown = JSON.parse(
        readFileSync(new URL(`../../data/input-profiles/${file}`, import.meta.url), 'utf8'),
      );
      expect(validateProfileData(device, data)).toEqual([]);
      const rest = { ...(data as Record<string, unknown>) };
      delete rest['$schema'];
      expect(rest).toEqual(defaults);
    });
  }

  it('hibás profil-adat explicit hibát ad', () => {
    expect(validateProfileData('keyboard', null)).not.toEqual([]);
    expect(
      validateProfileData('keyboard', { ...DEFAULT_KEYBOARD_PROFILE, steerAttackSec: -1 }),
    ).not.toEqual([]);
    expect(
      validateProfileData('gamepad', {
        ...DEFAULT_GAMEPAD_PROFILE,
        stickInnerDeadzone: 0.4,
        stickOuterDeadzone: 0.5,
      }),
    ).toEqual([]);
    expect(
      validateProfileData('gamepad', {
        ...DEFAULT_GAMEPAD_PROFILE,
        stickInnerDeadzone: 0.4,
        stickOuterDeadzone: 0.4,
      }),
    ).not.toEqual([]);
    expect(
      validateProfileData('wheel', { ...DEFAULT_WHEEL_PROFILE, forceFeedbackSupported: true }),
    ).not.toEqual([]);
    expect(
      validateProfileData('touch', { ...DEFAULT_TOUCH_PROFILE, device: 'keyboard' }),
    ).not.toEqual([]);
  });
});
