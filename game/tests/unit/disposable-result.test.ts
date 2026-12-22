import { describe, expect, it, vi } from 'vitest';
import { DisposableStore, LeakRegistry, toDisposable } from '../../src/core/disposable';
import { EventBus } from '../../src/core/event-bus';
import { Logger, consoleSink } from '../../src/core/logger';
import type { LogEntry } from '../../src/core/logger';
import {
  ApexError,
  ErrorCode,
  allResults,
  andThen,
  err,
  fromThrowable,
  isApexError,
  mapResult,
  matchResult,
  ok,
  toApexError,
  unwrap,
  unwrapOr,
} from '../../src/core/result';
import { SimScheduler } from '../../src/core/scheduler';

describe('DisposableStore és LeakRegistry (W02-G2)', () => {
  it('fordított (LIFO) sorrendben szabadít fel, idempotens', () => {
    const order: string[] = [];
    const store = new DisposableStore();
    store.addCallback(() => order.push('első'));
    const second = store.add(toDisposable(() => order.push('második')));
    expect(store.size).toBe(2);
    expect(second).toBeDefined();
    store.dispose();
    store.dispose();
    expect(order).toEqual(['második', 'első']);
    expect(store.disposed).toBe(true);
    expect(store.size).toBe(0);
  });

  it('hibázó elem nem állítja meg a többit, a hibák összegyűlnek', () => {
    const order: string[] = [];
    const store = new DisposableStore();
    store.addCallback(() => order.push('első'));
    store.addCallback(() => {
      throw new Error('felszabadítási hiba');
    });
    store.addCallback(() => order.push('harmadik'));
    try {
      store.dispose();
      expect.unreachable();
    } catch (thrown) {
      expect(isApexError(thrown)).toBe(true);
      expect((thrown as ApexError).issues).toEqual(['felszabadítási hiba']);
    }
    expect(order).toEqual(['harmadik', 'első']);
  });

  it('felszabadított tárolóhoz adás felszabadít és hibát dob', () => {
    const store = new DisposableStore();
    store.dispose();
    let disposed = false;
    expect(() =>
      store.add(
        toDisposable(() => {
          disposed = true;
        }),
      ),
    ).toThrow(ApexError);
    expect(disposed).toBe(true);
  });

  it('LeakRegistry számol, jelent és nullára ürül', () => {
    const registry = new LeakRegistry();
    const a = registry.register('figyelő');
    const b = registry.register('figyelő');
    const c = registry.register('időzítő');
    expect(registry.liveCount).toBe(3);
    expect(registry.totalCount).toBe(3);
    expect(registry.liveByLabel()).toEqual({ figyelő: 2, időzítő: 1 });
    const leak = registry.assertNoLeaks();
    expect(leak.ok).toBe(false);
    if (!leak.ok) expect(leak.error.code).toBe(ErrorCode.ResourceLeak);
    a.dispose();
    a.dispose();
    b.dispose();
    c.dispose();
    expect(registry.liveCount).toBe(0);
    expect(registry.assertNoLeaks().ok).toBe(true);
    registry.resetForTests();
    expect(registry.totalCount).toBe(0);
  });

  it('track a becsomagolt erőforrást is felszabadítja, hiba esetén is', () => {
    const registry = new LeakRegistry();
    let disposed = false;
    const tracked = registry.track(
      toDisposable(() => {
        disposed = true;
        throw new Error('bumm');
      }),
      'gpu',
    );
    expect(() => tracked.dispose()).toThrow('bumm');
    expect(disposed).toBe(true);
    expect(registry.liveCount).toBe(0);
  });

  it('100 újraindítási ciklus után nulla maradó figyelő és időzítő', () => {
    const registry = new LeakRegistry();
    for (let cycle = 0; cycle < 100; cycle++) {
      const store = new DisposableStore();
      const bus = new EventBus<{ ping: number }>();
      const scheduler = new SimScheduler();
      store.add(
        registry.track(
          bus.on('ping', () => undefined),
          'figyelő',
        ),
      );
      store.add(
        registry.track(
          scheduler.every(10, 0, () => undefined),
          'időzítő',
        ),
      );
      store.add(registry.register('erőforrás'));
      scheduler.runDue(100);
      bus.emit('ping', cycle);
      store.dispose();
      bus.dispose();
      scheduler.clear();
      expect(registry.liveCount).toBe(0);
      expect(bus.listenerCount()).toBe(0);
      expect(scheduler.pendingCount).toBe(0);
    }
    expect(registry.assertNoLeaks().ok).toBe(true);
    expect(registry.totalCount).toBe(300);
  });
});

describe('Result és ApexError', () => {
  it('ok/err/map/andThen/unwrapOr/matchResult lánc', () => {
    expect(mapResult(ok(2), (v) => v * 3)).toEqual({ ok: true, value: 6 });
    expect(mapResult(err('hiba'), (v: number) => v * 3)).toEqual({ ok: false, error: 'hiba' });
    expect(andThen(ok(2), (v) => ok(v + 1))).toEqual({ ok: true, value: 3 });
    expect(andThen(err('x'), (v: number) => ok(v))).toEqual({ ok: false, error: 'x' });
    expect(unwrapOr(ok(5), 9)).toBe(5);
    expect(unwrapOr(err('x'), 9)).toBe(9);
    expect(matchResult(ok(1), { ok: (v) => `ok${v}`, err: () => 'err' })).toBe('ok1');
    expect(matchResult(err('e'), { ok: () => 'ok', err: (e) => `err:${e}` })).toBe('err:e');
  });

  it('unwrap hibánál a hibát dobja', () => {
    const error = new ApexError({
      code: ErrorCode.Internal,
      category: 'internal',
      message: 'belső hiba',
    });
    expect(unwrap(ok(3))).toBe(3);
    expect(() => unwrap(err(error))).toThrow(error);
  });

  it('fromThrowable és allResults', () => {
    expect(
      fromThrowable(() => 7, { code: ErrorCode.Internal, category: 'internal', message: 'x' }),
    ).toEqual({
      ok: true,
      value: 7,
    });
    const failed = fromThrowable(
      () => {
        throw new Error('dobott');
      },
      { code: ErrorCode.IoFailed, category: 'io', message: 'IO hiba' },
    );
    expect(failed.ok).toBe(false);
    if (!failed.ok) {
      expect(failed.error.code).toBe(ErrorCode.IoFailed);
      expect(failed.error.context['causeMessage']).toBe('dobott');
    }
    expect(allResults([ok(1), ok(2)])).toEqual({ ok: true, value: [1, 2] });
    expect(allResults([ok(1), err('rossz'), ok(3)])).toEqual({ ok: false, error: 'rossz' });
  });

  it('ApexError alapértelmezések és describe', () => {
    const error = new ApexError({
      code: ErrorCode.ConfigInvalid,
      category: 'config',
      message: 'rossz config',
      context: { key: 'x', count: 2 },
      issues: ['egy', 'kettő'],
    });
    expect(error.name).toBe('ApexError');
    expect(error.recoverable).toBe(false);
    expect(error.userMessageKey).toBe('error.config_invalid');
    expect(error.describe()).toContain('[CONFIG_INVALID] rossz config (key=x count=2)');
    expect(error.describe()).toContain('- egy');
    expect(isApexError(error)).toBe(true);
    expect(isApexError(new Error('x'))).toBe(false);
  });

  it('toApexError ApexError-t változatlanul ad vissza, mást csomagol', () => {
    const original = new ApexError({
      code: ErrorCode.Internal,
      category: 'internal',
      message: 'eredeti',
    });
    expect(
      toApexError(original, { code: ErrorCode.IoFailed, category: 'io', message: 'más' }),
    ).toBe(original);
    const wrapped = toApexError('sztring-hiba', {
      code: ErrorCode.IoFailed,
      category: 'io',
      message: 'csomagolt',
    });
    expect(wrapped.context['causeMessage']).toBe('sztring-hiba');
  });

  it('a hibakódok egyediek', () => {
    const codes = Object.values(ErrorCode);
    expect(new Set(codes).size).toBe(codes.length);
  });
});

describe('Logger', () => {
  it('szintküszöb alatt nem ír, fölötte sinkbe küld', () => {
    const entries: LogEntry[] = [];
    const logger = new Logger((entry) => entries.push(entry), 'warning');
    expect(logger.threshold).toBe('warning');
    expect(logger.debug('d')).toBe(false);
    expect(logger.info('i')).toBe(false);
    expect(logger.warning('w', { buildId: 'abc' })).toBe(true);
    expect(logger.error('e')).toBe(true);
    expect(entries.map((e) => e.level)).toEqual(['warning', 'error']);
    expect(entries[0]?.context).toEqual({ buildId: 'abc' });
    logger.setMinLevel('debug');
    expect(logger.log('debug', 'most már igen')).toBe(true);
    expect(entries).toHaveLength(3);
  });

  it('consoleSink szint szerinti konzolmetódusra ír', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const info = vi.spyOn(console, 'info').mockImplementation(() => undefined);
    try {
      consoleSink({ level: 'error', message: 'e', context: {} });
      consoleSink({ level: 'warning', message: 'w', context: {} });
      consoleSink({ level: 'info', message: 'i', context: {} });
      consoleSink({ level: 'debug', message: 'd', context: {} });
      expect(error).toHaveBeenCalledTimes(1);
      expect(warn).toHaveBeenCalledTimes(1);
      expect(info).toHaveBeenCalledTimes(2);
      const logger = new Logger();
      expect(logger.threshold).toBe('info');
    } finally {
      error.mockRestore();
      warn.mockRestore();
      info.mockRestore();
    }
  });
});
