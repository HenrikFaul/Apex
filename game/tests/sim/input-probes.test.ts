import { describe, expect, it } from 'vitest';
import { SIM_STEP_SEC } from '../../src/core/fixed-loop';
import { TelemetryRecorder } from '../../src/core/telemetry';
import { GamepadProfile } from '../../src/sim/input/analog-profile';
import { InputSystem } from '../../src/sim/input/arbitration';
import { hashFrames } from '../../src/sim/input/frame';
import { createDefaultProfiles } from '../../src/sim/input/index';
import { KeyboardProfile } from '../../src/sim/input/keyboard-profile';
import {
  probeBrake,
  probeFocusLoss,
  probeFpsIndependence,
  probeReverse,
  probeStep,
  probeTap80,
  probeThrottleBrake,
} from '../../src/sim/input/probes';
import {
  DEFAULT_GAMEPAD_PROFILE,
  DEFAULT_KEYBOARD_PROFILE,
} from '../../src/sim/input/profile-data';
import { registerInputChannels } from '../../src/sim/input/telemetry-channels';
import type { TimedInputEvent } from '../../src/sim/input/tick-stamp';
import { createInputFrame, createRawDeviceFrame } from '../../src/sim/input/types';

// W07 4.7 próbák profil-/rendszer-szinten. A yaw-alapú kapuk
// (QG-HAND-01, W07-G1/G2) a W06 járműmodellel mérendők: NOT RUN.
describe('szkriptelt próbák (W07 4.7)', () => {
  it('P-TAP80 billentyű: impulzus megjelenik, nem ragad be', () => {
    const result = probeTap80(new KeyboardProfile(DEFAULT_KEYBOARD_PROFILE));
    expect(result.metrics['peakSteer']).toBeGreaterThan(0.2);
    expect(result.metrics['peakSteer']).toBeLessThan(0.6);
    expect(result.metrics['impulseAreaSteerSec']).toBeGreaterThan(0);
    expect(result.metrics['residualSteerAfter1s']).toBe(0);
  });

  it('P-TAP80 kontroller: analóg koppintás teljes kitéréssel', () => {
    const result = probeTap80(new GamepadProfile(DEFAULT_GAMEPAD_PROFILE));
    expect(result.metrics['peakSteer']).toBe(1);
    expect(result.metrics['residualSteerAfter1s']).toBe(0);
  });

  it('P-STEP billentyű 120 km/h: cél a tartomány, 63% a sávban, nincs túllövés', () => {
    const result = probeStep(new KeyboardProfile(DEFAULT_KEYBOARD_PROFILE));
    expect(result.metrics['targetSteer']).toBeCloseTo(0.72, 10);
    // Profil-szint: 0,63*0,72 kitérés 0,22 s-os rátával ≈ 100 ms.
    expect(result.metrics['timeTo63Ms']).toBeGreaterThan(80);
    expect(result.metrics['timeTo63Ms']).toBeLessThan(130);
    expect(result.metrics['overshoot01']).toBe(0);
  });

  it('P-STEP kontroller: analóg lépcső azonnali profil-válasz', () => {
    const result = probeStep(new GamepadProfile(DEFAULT_GAMEPAD_PROFILE));
    expect(result.metrics['targetSteer']).toBe(1);
    expect(result.metrics['timeTo63Ms']).toBeLessThanOrEqual(SIM_STEP_SEC * 1000);
  });

  it('P-REV: nullátmenet ellenirány-rátával', () => {
    const result = probeReverse(new KeyboardProfile(DEFAULT_KEYBOARD_PROFILE));
    expect(result.metrics['steerBeforeSwitch']).toBeCloseTo(-0.72, 10);
    // 0,72 kitérésről nulláig: 0,72 * 0,12 s ≈ 86 ms.
    expect(result.metrics['zeroCrossMs']).toBeGreaterThan(70);
    expect(result.metrics['zeroCrossMs']).toBeLessThan(110);
    expect(result.metrics['steerAfter']).toBeCloseTo(0.72, 10);
  });

  it('P-BRAKE: fékparancs teljes 0,12 s alatt', () => {
    const result = probeBrake(new KeyboardProfile(DEFAULT_KEYBOARD_PROFILE));
    expect(result.metrics['timeToFullBrakeMs']).toBeLessThanOrEqual(130);
    expect(result.metrics['brakeFinal']).toBe(1);
  });

  it('P-WS: gáz+fék együtt és elengedés minden sorrendben, nincs maradó', () => {
    const result = probeThrottleBrake(new KeyboardProfile(DEFAULT_KEYBOARD_PROFILE));
    expect(result.metrics['throttleDuringBoth']).toBe(0);
    expect(result.metrics['brakeDuringBoth']).toBe(1);
    expect(result.metrics['residualThrottle']).toBe(0);
    expect(result.metrics['residualBrake']).toBe(0);
  });

  it('P-FOCUS: semleges a fókuszvesztés tickjében', () => {
    const system = new InputSystem(createDefaultProfiles());
    const result = probeFocusLoss(system);
    expect(result.metrics['throttleBeforeFocus']).toBe(1);
    expect(result.metrics['throttleAtFocusTick']).toBe(0);
    expect(result.metrics['steerAtFocusTick']).toBe(0);
    expect(result.metrics['pauseRequested']).toBe(1);
  });

  it('P-FPS: 30/60/144 FPS csoportosítás tickre azonos telemetria (W07-G3)', () => {
    const events: TimedInputEvent[] = [
      { timeSec: 0.101, device: 'keyboard', action: 'steerRight', value: 1, edge: 'down' },
      { timeSec: 0.181, device: 'keyboard', action: 'steerRight', value: 0, edge: 'up' },
      { timeSec: 0.25, device: 'keyboard', action: 'throttle', value: 1, edge: 'down' },
      { timeSec: 0.4, device: 'keyboard', action: 'steerLeft', value: 1, edge: 'down' },
      { timeSec: 0.9, device: 'keyboard', action: 'steerLeft', value: 0, edge: 'up' },
      { timeSec: 1.2, device: 'keyboard', action: 'throttle', value: 0, edge: 'up' },
      { timeSec: 1.21, device: 'keyboard', action: 'brake', value: 1, edge: 'down' },
      { timeSec: 1.6, device: 'keyboard', action: 'brake', value: 0, edge: 'up' },
    ];
    const { hashes, identical } = probeFpsIndependence(
      new KeyboardProfile(DEFAULT_KEYBOARD_PROFILE),
      events,
      240,
    );
    expect(identical).toBe(true);
    expect(new Set(Object.values(hashes)).size).toBe(1);
  });

  it('determinizmus: azonos bemenetsor azonos keret-hash kétszer futtatva', () => {
    const run = (): string => {
      const system = new InputSystem(createDefaultProfiles());
      const raw = createRawDeviceFrame();
      const frames = [];
      for (let tick = 0; tick < 600; tick += 1) {
        raw.right = tick % 200 < 100;
        raw.left = tick % 200 >= 100;
        raw.throttleButton = tick % 300 < 200;
        raw.brakeButton = tick % 300 >= 250;
        system.submit('keyboard', raw, tick);
        const frame = createInputFrame();
        system.step(tick, 40, SIM_STEP_SEC, frame);
        frames.push(frame);
      }
      return hashFrames(frames);
    };
    expect(run()).toBe(run());
  });

  it('telemetria-csatornák regisztrálhatók a W02 rögzítőbe', () => {
    const recorder = new TelemetryRecorder({
      buildId: 'test',
      seed: 1,
      trackId: 'apex-oval',
      carId: 'gt3',
      startedAtTick: 0,
    });
    registerInputChannels(recorder);
    const names = recorder.registeredChannels().map((c) => c.name);
    expect(names).toContain('steer_raw');
    expect(names).toContain('steer_profile');
    expect(names).toContain('steer_assist');
    expect(names).toContain('yaw_deg_s');
    recorder.record(0, 'steer_profile', 0.5);
    expect(recorder.channelStats('steer_profile')?.last).toBe(0.5);
  });
});
