import { describe, expect, it } from 'vitest';
import { GamepadDevice } from '../../src/game/input-devices/gamepad';
import { KeyboardDevice } from '../../src/game/input-devices/keyboard';
import { TouchDevice } from '../../src/game/input-devices/touch';
import type {
  GamepadLike,
  KeyEventLike,
  PointerEventLike,
} from '../../src/game/input-devices/types';
import { createRawDeviceFrame } from '../../src/sim/input/types';

// W07 4.2/4.4: eszközréteg szimulált eszközökkel (valós készülék NOT RUN).
class FakeTarget {
  private readonly handlers = new Map<string, ((event: never) => void)[]>();

  addEventListener(type: string, handler: (event: never) => void): void {
    const list = this.handlers.get(type) ?? [];
    list.push(handler);
    this.handlers.set(type, list);
  }

  removeEventListener(type: string, handler: (event: never) => void): void {
    const list = this.handlers.get(type) ?? [];
    this.handlers.set(
      type,
      list.filter((h) => h !== handler),
    );
  }

  emit(type: string, event: unknown): void {
    for (const handler of this.handlers.get(type) ?? []) {
      (handler as (e: unknown) => void)(event);
    }
  }
}

function keyEvent(code: string, timeStamp: number, repeat = false): KeyEventLike {
  return { code, repeat, timeStamp, preventDefault: () => undefined };
}

describe('KeyboardDevice', () => {
  it('fizikai kód, ismétlés-szűrés, él-események időbélyeggel', () => {
    const target = new FakeTarget();
    const device = new KeyboardDevice(undefined, 1000);
    device.attach(target);
    target.emit('keydown', keyEvent('KeyD', 1100));
    target.emit('keydown', keyEvent('KeyD', 1133, true));
    target.emit('keydown', keyEvent('KeyD', 1166, true));
    const snapshot = device.createSnapshot();
    expect(snapshot.right).toBe(true);
    target.emit('keyup', keyEvent('KeyD', 1200));
    const events = device.drainEvents();
    expect(events).toHaveLength(2);
    expect(events[0]).toMatchObject({ action: 'steerRight', edge: 'down', value: 1 });
    expect(events[0]?.timeSec).toBeCloseTo(0.1, 10);
    expect(events[1]).toMatchObject({ action: 'steerRight', edge: 'up', value: 0 });
    expect(device.createSnapshot().right).toBe(false);
    device.detach();
  });

  it('két kód egy művelethez: felengedés csak az utolsó után', () => {
    const target = new FakeTarget();
    const device = new KeyboardDevice(undefined, 0);
    device.attach(target);
    target.emit('keydown', keyEvent('KeyW', 0));
    target.emit('keydown', keyEvent('ArrowUp', 10));
    target.emit('keyup', keyEvent('KeyW', 20));
    expect(device.isActionHeld('throttle')).toBe(true);
    expect(device.drainEvents().filter((e) => e.edge === 'up')).toHaveLength(0);
    target.emit('keyup', keyEvent('ArrowUp', 30));
    expect(device.isActionHeld('throttle')).toBe(false);
    device.detach();
  });

  it('blur: állapot törölve, fókuszvesztés jelezve', () => {
    const target = new FakeTarget();
    const device = new KeyboardDevice(undefined, 0);
    let focusLost = false;
    device.onFocusLost = () => {
      focusLost = true;
    };
    device.attach(target);
    target.emit('keydown', keyEvent('KeyW', 0));
    target.emit('blur', {});
    expect(focusLost).toBe(true);
    expect(device.createSnapshot().throttleButton).toBe(false);
    device.detach();
  });
});

function fakePad(patch: Partial<GamepadLike> = {}): GamepadLike {
  const buttons = Array.from({ length: 17 }, () => ({ value: 0, pressed: false }));
  return {
    id: 'Fake Pad',
    index: 0,
    connected: true,
    mapping: 'standard',
    axes: [0, 0, 0, 0],
    buttons,
    ...patch,
  };
}

describe('GamepadDevice', () => {
  it('szabványos kiosztás: kar, ravaszok, gombélek', () => {
    const buttons = Array.from({ length: 17 }, () => ({ value: 0, pressed: false }));
    buttons[7] = { value: 0.8, pressed: true };
    buttons[5] = { value: 1, pressed: true };
    const pad = fakePad({ axes: [0.5, 0, 0, 0], buttons });
    const device = new GamepadDevice('gamepad', () => [pad]);
    const raw = createRawDeviceFrame();
    expect(device.poll(raw)).toBe(true);
    expect(raw.steerAxis).toBe(0.5);
    expect(raw.throttleAxis).toBe(0.8);
    expect(raw.gearUpEdge).toBe(true);
    // Tartott gomb nem ad új élt.
    device.poll(raw);
    expect(raw.gearUpEdge).toBe(false);
  });

  it('lecsatlakozás: semleges állapot és jelzés', () => {
    let pads: (GamepadLike | null)[] = [fakePad({ axes: [1, 0, 0, 0] })];
    const device = new GamepadDevice('gamepad', () => pads);
    let disconnected = false;
    device.onDisconnected = () => {
      disconnected = true;
    };
    const raw = createRawDeviceFrame();
    device.poll(raw);
    expect(raw.steerAxis).toBe(1);
    pads = [null];
    expect(device.poll(raw)).toBe(false);
    expect(raw.steerAxis).toBe(0);
    expect(disconnected).toBe(true);
  });

  it('kormány: tengelyek és kuplung; rezgés csak támogatott eszköznél', () => {
    const pad = fakePad({ axes: [-0.4, 0, 0.9, 0.2, 0.7] });
    const device = new GamepadDevice('wheel', () => [pad]);
    const raw = createRawDeviceFrame();
    device.poll(raw);
    expect(raw.steerAxis).toBe(-0.4);
    expect(raw.throttleAxis).toBe(0.9);
    expect(raw.brakeAxis).toBe(0.2);
    expect(device.clutchAxisRaw).toBe(0.7);
    expect(device.rumble('wheelLock')).toBe(false);

    let rumbled = false;
    const padWithActuator = fakePad({
      vibrationActuator: {
        playEffect: () => {
          rumbled = true;
          return Promise.resolve('complete');
        },
      },
    });
    const device2 = new GamepadDevice('gamepad', () => [padWithActuator]);
    device2.poll(createRawDeviceFrame());
    expect(device2.rumble('rumbleStrip')).toBe(true);
    expect(rumbled).toBe(true);
  });
});

function pointer(id: number, x: number, y: number): PointerEventLike {
  return { pointerId: id, clientX: x, clientY: y, timeStamp: 0, preventDefault: () => undefined };
}

describe('TouchDevice', () => {
  it('többujjas: kormánycsúszka és pedál egyszerre, azonosítóval', () => {
    const target = new FakeTarget();
    const device = new TouchDevice(undefined, () => ({ width: 1000, height: 500 }));
    device.attach(target);
    // Kormánycsúszka jobb széle (x=420/1000), gázpedál teteje (y=175/500).
    target.emit('pointerdown', pointer(1, 420, 400));
    target.emit('pointerdown', pointer(2, 920, 175));
    const raw = createRawDeviceFrame();
    device.snapshot(raw);
    expect(raw.steerAxis).toBeCloseTo(1, 10);
    expect(raw.throttleAxis).toBeCloseTo(1, 10);
    expect(device.activePointerCount).toBe(2);
    // Kormány ujj középre húzva, gáz elengedve.
    target.emit('pointermove', pointer(1, 220, 400));
    target.emit('pointerup', pointer(2, 920, 175));
    device.snapshot(raw);
    expect(raw.steerAxis).toBeCloseTo(0, 10);
    expect(raw.throttleAxis).toBe(0);
    // Zónán kívüli érintés nem számít.
    target.emit('pointerdown', pointer(3, 500, 100));
    expect(device.activePointerCount).toBe(1);
    device.detach();
    expect(device.activePointerCount).toBe(0);
  });

  it('fékpedál függőleges húzás és kézifék-gomb', () => {
    const target = new FakeTarget();
    const device = new TouchDevice(undefined, () => ({ width: 1000, height: 500 }));
    device.attach(target);
    target.emit('pointerdown', pointer(1, 770, 325));
    target.emit('pointerdown', pointer(2, 770, 100));
    const raw = createRawDeviceFrame();
    device.snapshot(raw);
    expect(raw.brakeAxis).toBeGreaterThan(0.4);
    expect(raw.brakeAxis).toBeLessThan(0.6);
    expect(raw.handbrakeButton).toBe(true);
    device.detach();
  });
});
