import { describe, expect, it } from 'vitest';
import { EventBus } from '../../src/core/event-bus';
import { ApexError } from '../../src/core/result';
import { SimScheduler } from '../../src/core/scheduler';

describe('SimScheduler', () => {
  it('azonos tickre eső hívások ütemezési sorrendben futnak', () => {
    const scheduler = new SimScheduler();
    const order: string[] = [];
    scheduler.scheduleAt(10, () => order.push('a'));
    scheduler.scheduleAt(5, () => order.push('korai'));
    scheduler.scheduleAt(10, () => order.push('b'));
    expect(scheduler.pendingCount).toBe(3);
    expect(scheduler.runDue(10)).toBe(3);
    expect(order).toEqual(['korai', 'a', 'b']);
    expect(scheduler.pendingCount).toBe(0);
  });

  it('visszavonás után a feladat nem fut', () => {
    const scheduler = new SimScheduler();
    let ran = 0;
    const handle = scheduler.scheduleAfter(100, 5, () => {
      ran++;
    });
    handle.dispose();
    expect(scheduler.pendingCount).toBe(0);
    expect(scheduler.runDue(200)).toBe(0);
    expect(ran).toBe(0);
  });

  it('scheduleAfter a megadott ticktől számol', () => {
    const scheduler = new SimScheduler();
    const fired: number[] = [];
    scheduler.scheduleAfter(100, 5, (tick) => fired.push(tick));
    expect(scheduler.runDue(104)).toBe(0);
    expect(scheduler.runDue(105)).toBe(1);
    expect(fired).toEqual([105]);
  });

  it('every 10000 tick alatt nem csúszik el', () => {
    const scheduler = new SimScheduler();
    const fired: number[] = [];
    const handle = scheduler.every(120, 0, (tick) => fired.push(tick));
    scheduler.runDue(10000);
    handle.dispose();
    expect(fired[0]).toBe(0);
    expect(fired[fired.length - 1]).toBe(9960);
    for (let i = 1; i < fired.length; i++) {
      expect((fired[i] as number) - (fired[i - 1] as number)).toBe(120);
    }
    expect(scheduler.runDue(20000)).toBe(0);
  });

  it('futás közben ütemezett esedékes feladat ugyanabban a körben fut', () => {
    const scheduler = new SimScheduler();
    const order: string[] = [];
    scheduler.scheduleAt(5, () => {
      order.push('külső');
      scheduler.scheduleAt(5, () => order.push('belső'));
    });
    expect(scheduler.runDue(5)).toBe(2);
    expect(order).toEqual(['külső', 'belső']);
  });

  it('érvénytelen tick és intervallum kivételt dob', () => {
    const scheduler = new SimScheduler();
    expect(() => scheduler.scheduleAt(-1, () => undefined)).toThrow(ApexError);
    expect(() => scheduler.scheduleAt(1.5, () => undefined)).toThrow(ApexError);
    expect(() => scheduler.scheduleAfter(0, -1, () => undefined)).toThrow(ApexError);
    expect(() => scheduler.every(0, 0, () => undefined)).toThrow(ApexError);
  });

  it('clear minden függő feladatot eldob', () => {
    const scheduler = new SimScheduler();
    scheduler.scheduleAt(1, () => undefined);
    scheduler.scheduleAt(2, () => undefined);
    scheduler.clear();
    expect(scheduler.pendingCount).toBe(0);
    expect(scheduler.runDue(10)).toBe(0);
  });
});

interface TestEvents {
  ping: { readonly value: number };
  pong: { readonly value: number };
}

describe('EventBus', () => {
  it('kézbesítés sorrendben, payload-dal', () => {
    const bus = new EventBus<TestEvents>();
    const seen: number[] = [];
    bus.on('ping', (p) => seen.push(p.value));
    bus.on('ping', (p) => seen.push(p.value * 10));
    const report = bus.emit('ping', { value: 3 });
    expect(report.delivered).toBe(2);
    expect(report.errors).toEqual([]);
    expect(seen).toEqual([3, 30]);
    expect(bus.listenerCount('ping')).toBe(2);
    expect(bus.listenerCount()).toBe(2);
  });

  it('once csak egyszer fut, leiratkozás után nem fut', () => {
    const bus = new EventBus<TestEvents>();
    let count = 0;
    bus.once('ping', () => {
      count++;
    });
    const sub = bus.on('pong', () => {
      count += 10;
    });
    sub.dispose();
    bus.emit('ping', { value: 1 });
    bus.emit('ping', { value: 1 });
    bus.emit('pong', { value: 1 });
    expect(count).toBe(1);
    expect(bus.listenerCount()).toBe(0);
  });

  it('egy figyelő hibája nem állítja meg a többit, de jelentésben szerepel', () => {
    const bus = new EventBus<TestEvents>();
    const seen: string[] = [];
    bus.on('ping', () => {
      throw new Error('bumm');
    });
    bus.on('ping', () => seen.push('második'));
    const report = bus.emit('ping', { value: 1 });
    expect(seen).toEqual(['második']);
    expect(report.delivered).toBe(1);
    expect(report.errors).toHaveLength(1);
    expect(report.errors[0]?.code).toBe('EVENT_HANDLER_FAILED');
  });

  it('kézbesítés közben kiadott esemény sorba áll, nincs újrabelépés', () => {
    const bus = new EventBus<TestEvents>();
    const order: string[] = [];
    bus.on('ping', () => {
      order.push('ping-1');
      const inner = bus.emit('pong', { value: 1 });
      expect(inner.queued).toBe(true);
      order.push('ping-1-vége');
    });
    bus.on('ping', () => order.push('ping-2'));
    bus.on('pong', () => order.push('pong'));
    const report = bus.emit('ping', { value: 1 });
    expect(order).toEqual(['ping-1', 'ping-1-vége', 'ping-2', 'pong']);
    expect(report.delivered).toBe(3);
  });

  it('leiratkozás kézbesítés közben a még nem hívott figyelőt kihagyja', () => {
    const bus = new EventBus<TestEvents>();
    const seen: string[] = [];
    const holder: { second?: { dispose(): void } } = {};
    bus.on('ping', () => {
      seen.push('első');
      holder.second?.dispose();
    });
    holder.second = bus.on('ping', () => seen.push('második'));
    bus.emit('ping', { value: 1 });
    expect(seen).toEqual(['első']);
  });

  it('figyelő nélküli esemény üres jelentést ad', () => {
    const bus = new EventBus<TestEvents>();
    expect(bus.emit('ping', { value: 1 })).toEqual({ delivered: 0, errors: [] });
  });

  it('clear és dispose után nincs kézbesítés, feliratkozás hibát dob', () => {
    const bus = new EventBus<TestEvents>();
    let count = 0;
    bus.on('ping', () => {
      count++;
    });
    bus.clear('ping');
    bus.emit('ping', { value: 1 });
    expect(count).toBe(0);
    bus.on('pong', () => {
      count++;
    });
    bus.clear();
    expect(bus.listenerCount()).toBe(0);
    bus.dispose();
    expect(() => bus.on('ping', () => undefined)).toThrow(ApexError);
  });
});
