import { describe, expect, it } from 'vitest';
import { SIM_STEP_SEC } from '../../src/core/fixed-loop';
import { InputSystem } from '../../src/sim/input/arbitration';
import {
  defaultBindings,
  findBindingConflicts,
  rebind,
  resetBindings,
  validateBindings,
} from '../../src/sim/input/bindings';
import {
  decodeFrame,
  decodeReplay,
  encodeFrame,
  encodeReplay,
  hashFrames,
} from '../../src/sim/input/frame';
import { createDefaultProfiles } from '../../src/sim/input/index';
import { appliedTickForEvent, latencyStats } from '../../src/sim/input/latency';
import { buildRawFrames, stampEvents } from '../../src/sim/input/tick-stamp';
import {
  ACTION_BIT,
  createInputFrame,
  createRawDeviceFrame,
  type InputFrame,
  type RawDeviceFrame,
} from '../../src/sim/input/types';

// W07 4.2/4.6/4.8/4.9: arbitrázs, szabályok, bélyegzés, replay, kiosztás.
function rawWith(patch: Partial<RawDeviceFrame>): RawDeviceFrame {
  return { ...createRawDeviceFrame(), ...patch };
}

function stepSystem(system: InputSystem, tick: number): InputFrame {
  const frame = createInputFrame();
  system.step(tick, 120 / 3.6, SIM_STEP_SEC, frame);
  return frame;
}

describe('InputSystem arbitrázs és szabályok', () => {
  it('utoljára használt eszköz aktív, váltás csak semlegesben', () => {
    const system = new InputSystem(createDefaultProfiles());
    system.submit('keyboard', rawWith({ right: true }), 0);
    expect(system.activeDevice).toBe('keyboard');
    // Kontroller aktivitás vezetés közben nem veszi át.
    system.submit('gamepad', rawWith({ steerAxis: 1 }), 1);
    expect(system.activeDevice).toBe('keyboard');
    // Billentyű semleges + kontroller aktív -> váltás.
    system.submit('keyboard', rawWith({}), 2);
    system.submit('gamepad', rawWith({ steerAxis: 1 }), 2);
    expect(system.activeDevice).toBe('gamepad');
    const frame = stepSystem(system, 3);
    expect(frame.device).toBe('gamepad');
    expect(frame.steer).toBe(1);
  });

  it('fókuszvesztés: semleges parancs a következő lépésben + szünet-kérés', () => {
    const system = new InputSystem(createDefaultProfiles());
    system.submit('keyboard', rawWith({ throttleButton: true, right: true }), 0);
    for (let tick = 0; tick < 60; tick += 1) stepSystem(system, tick);
    system.onFocusLost();
    const frame = stepSystem(system, 60);
    expect(frame.throttle).toBe(0);
    expect(frame.steer).toBe(0);
    expect(system.events.pauseRequested).toBe(true);
    // Fókusz vissza, de tartott gombbal nem fegyverez újra (beragadás ellen).
    system.onFocusGained();
    system.submit('keyboard', rawWith({ throttleButton: true }), 61);
    expect(stepSystem(system, 61).throttle).toBe(0);
    system.submit('keyboard', rawWith({}), 62);
    stepSystem(system, 62);
    system.submit('keyboard', rawWith({ throttleButton: true }), 63);
    expect(stepSystem(system, 63).throttle).toBeGreaterThan(0);
  });

  it('lecsatlakozás: semleges + szünet + üzenet; visszacsatlakozás megerősítéssel', () => {
    const system = new InputSystem(createDefaultProfiles());
    system.submit('gamepad', rawWith({ steerAxis: 1, throttleAxis: 1 }), 0);
    // Billentyű semleges, kontroller átveszi.
    system.submit('gamepad', rawWith({ steerAxis: 1, throttleAxis: 1 }), 1);
    expect(system.activeDevice).toBe('gamepad');
    system.onDeviceDisconnected('gamepad');
    const frame = stepSystem(system, 2);
    expect(frame.steer).toBe(0);
    expect(frame.throttle).toBe(0);
    expect(system.events.pauseRequested).toBe(true);
    expect(system.events.disconnectNotice).toBe('gamepad');
    system.onDeviceReconnected('gamepad', false);
    expect(system.events.disconnectNotice).toBe('gamepad');
    system.onDeviceReconnected('gamepad', true);
    expect(system.events.disconnectNotice).toBeNull();
  });

  it('rajtzár: gáz pörget, driveEnabled false, korai indulás jelezve', () => {
    const system = new InputSystem(createDefaultProfiles());
    system.setDriveEnabled(false);
    system.submit('keyboard', rawWith({ throttleButton: true }), 0);
    let frame = createInputFrame();
    let earlySeen = false;
    for (let tick = 0; tick < 60; tick += 1) {
      frame = stepSystem(system, tick);
      if (system.events.earlyStartAttempt) earlySeen = true;
    }
    expect(frame.throttle).toBe(1);
    expect(frame.driveEnabled).toBe(false);
    expect(earlySeen).toBe(true);
    system.setDriveEnabled(true);
    frame = stepSystem(system, 61);
    expect(frame.driveEnabled).toBe(true);
  });

  it('diszkrét élek bitmaszkban utaznak', () => {
    const system = new InputSystem(createDefaultProfiles());
    system.submit('keyboard', rawWith({ gearUpEdge: true, cameraEdge: true, drsHeld: true }), 0);
    const frame = stepSystem(system, 0);
    expect(frame.actionEdges & ACTION_BIT.gearUp).toBe(ACTION_BIT.gearUp);
    expect(frame.actionEdges & ACTION_BIT.camera).toBe(ACTION_BIT.camera);
    expect(frame.gearRequest).toBe(1);
    expect(frame.drs).toBe(true);
  });
});

describe('tick-bélyegzés és él-megőrzés (T-W07-01)', () => {
  it('5 ms-os koppintás két képkocka között is legalább egy lépésnyi impulzus', () => {
    const samples = stampEvents(
      [
        { timeSec: 0.101, device: 'keyboard', action: 'steerRight', value: 1, edge: 'down' },
        { timeSec: 0.106, device: 'keyboard', action: 'steerRight', value: 0, edge: 'up' },
      ],
      SIM_STEP_SEC,
    );
    expect(samples).toHaveLength(2);
    expect(samples[0]?.tick).toBe(12);
    expect(samples[1]?.tick).toBe(13);
    const frames = buildRawFrames(samples, 0, 30);
    expect(frames[12]?.right).toBe(true);
    expect(frames[13]?.right).toBe(false);
    expect(frames.filter((f) => f.right)).toHaveLength(1);
  });

  it('80 ms koppintás nem vész el és nem ragad be', () => {
    const samples = stampEvents(
      [
        { timeSec: 0.5, device: 'keyboard', action: 'steerRight', value: 1, edge: 'down' },
        { timeSec: 0.58, device: 'keyboard', action: 'steerRight', value: 0, edge: 'up' },
      ],
      SIM_STEP_SEC,
    );
    const frames = buildRawFrames(samples, 0, 240);
    const heldTicks = frames.filter((f) => f.right).length;
    expect(heldTicks).toBeGreaterThanOrEqual(9);
    expect(heldTicks).toBeLessThanOrEqual(11);
    expect(frames[239]?.right).toBe(false);
  });

  it('arányos bélyegzés: eseményidő -> tick', () => {
    const samples = stampEvents(
      [{ timeSec: 1.0, device: 'keyboard', action: 'throttle', value: 1, edge: 'down' }],
      SIM_STEP_SEC,
    );
    expect(samples[0]?.tick).toBe(120);
  });
});

describe('replay-formátum', () => {
  it('keret kódolás/dekódolás körút', () => {
    const frame = createInputFrame();
    frame.tick = 42;
    frame.device = 'wheel';
    frame.steer = -0.375;
    frame.throttle = 0.8;
    frame.brake = 0.1;
    frame.handbrake = 1;
    frame.gearRequest = -1;
    frame.drs = true;
    frame.actionEdges = ACTION_BIT.pause;
    frame.driveEnabled = false;
    const decoded = decodeFrame(encodeFrame(frame), createInputFrame());
    expect(decoded).toEqual(frame);
  });

  it('replay JSON körút és hash-determinizmus', () => {
    const frames: InputFrame[] = [];
    for (let tick = 0; tick < 120; tick += 1) {
      const frame = createInputFrame();
      frame.tick = tick;
      frame.steer = Math.sin(tick / 10);
      frame.throttle = tick / 120;
      frames.push(frame);
    }
    const json = encodeReplay(120, frames, []);
    const decoded = decodeReplay(json);
    expect(decoded.stepHz).toBe(120);
    expect(hashFrames(decoded.frames)).toBe(hashFrames(frames));
    expect(() => decodeReplay('{"version":99}')).toThrow();
    expect(() => decodeReplay('nem json')).toThrow();
  });
});

describe('újrakiosztás adatmodell (T-W07-10)', () => {
  it('alapértelmezések ütközésmentesek minden eszközön', () => {
    for (const device of ['keyboard', 'gamepad', 'wheel', 'touch'] as const) {
      expect(findBindingConflicts(defaultBindings(device))).toEqual([]);
    }
  });

  it('ütközés-felismerés és rebind tisztítja a régi hozzárendelést', () => {
    const conflicted = {
      ...defaultBindings('keyboard'),
      handbrake: ['KeyW'],
    };
    const conflicts = findBindingConflicts(conflicted);
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0]?.code).toBe('KeyW');
    expect(conflicts[0]?.actions).toContain('throttle');
    expect(conflicts[0]?.actions).toContain('handbrake');
    const rebound = rebind(defaultBindings('keyboard'), 'handbrake', 'KeyW');
    expect(findBindingConflicts(rebound)).toEqual([]);
    expect(rebound.handbrake[0]).toBe('KeyW');
    expect(rebound.throttle).not.toContain('KeyW');
  });

  it('visszaállítás és validálás', () => {
    const reset = resetBindings('keyboard');
    expect(reset).toEqual(defaultBindings('keyboard'));
    expect(validateBindings(reset)).toEqual([]);
    expect(validateBindings({ steerLeft: [] })).not.toEqual([]);
    expect(validateBindings(null)).not.toEqual([]);
  });
});

describe('késleltetés-modell (T-W07-09 CI-rész)', () => {
  it('él -> első szimulációs válasz legfeljebb 1 lépés', () => {
    for (let i = 0; i < 200; i += 1) {
      const eventTime = i * 0.0137 + 0.001;
      const applied = appliedTickForEvent(eventTime, SIM_STEP_SEC);
      const latencyMs = (applied * SIM_STEP_SEC - eventTime) * 1000;
      expect(latencyMs).toBeGreaterThan(0);
      expect(latencyMs).toBeLessThanOrEqual(SIM_STEP_SEC * 1000 + 1e-9);
    }
  });

  it('eloszlás-statisztika és keret (1 lépés + 1 képkocka 60 FPS-nél)', () => {
    const samples = Array.from({ length: 200 }, (_, i) => {
      const eventTimeSec = i * 0.01 + 0.002;
      const tick = appliedTickForEvent(eventTimeSec, SIM_STEP_SEC);
      return { eventTimeSec, appliedTick: tick, responseTick: tick };
    });
    const stats = latencyStats(samples, SIM_STEP_SEC, 1 / 60);
    expect(stats.count).toBe(200);
    expect(stats.budgetMs).toBeCloseTo(25, 6);
    expect(stats.withinBudgetCount).toBe(200);
    expect(stats.maxMs).toBeLessThanOrEqual(SIM_STEP_SEC * 1000 + 1e-9);
  });
});
