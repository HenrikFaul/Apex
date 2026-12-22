import { describe, expect, it } from 'vitest';
import { CommandQueue } from '../../src/core/command-queue';
import {
  FEATURE_FLAGS,
  GAME_CONFIG_SCHEMA,
  LAYER_ORDER,
  resolveConfig,
  validateFeatureFlags,
} from '../../src/core/config';
import type { ConfigSchema } from '../../src/core/config';
import { ApexError, ErrorCode, unwrap } from '../../src/core/result';

const SCHEMA: ConfigSchema = {
  'graphics.shadow.cascades': { type: 'integer', default: 3, min: 1, max: 4 },
  'graphics.profile': { type: 'enum', default: 'high', values: ['low', 'high'] },
  'audio.volume': { type: 'number', default: 0.8, min: 0, max: 1 },
  'assists.abs': { type: 'boolean', default: true },
  'ui.language': { type: 'string', default: 'hu' },
};

describe('resolveConfig', () => {
  it('rétegsorrend: a későbbi réteg felülírja a korábbit, származással', () => {
    const resolved = unwrap(
      resolveConfig(SCHEMA, {
        platform: { 'audio.volume': 0.2 },
        graphicsProfile: { 'audio.volume': 0.4 },
        user: { 'audio.volume': 0.9 },
      }),
    );
    expect(resolved.get('audio.volume')).toBe(0.9);
    expect(resolved.provenance['audio.volume']).toBe('user');
    expect(resolved.provenance['assists.abs']).toBe('default');
    expect(LAYER_ORDER[0]).toBe('platform');
    expect(LAYER_ORDER[LAYER_ORDER.length - 1]).toBe('user');
  });

  it('explain és resolvedJson stabil, rendezett kimenetet ad', () => {
    const resolved = unwrap(resolveConfig(SCHEMA, { user: { 'ui.language': 'en' } }));
    expect(resolved.explain()).toContain('ui.language = en (user)');
    const parsed = JSON.parse(resolved.resolvedJson()) as Record<string, unknown>;
    expect(Object.keys(parsed)).toEqual([...Object.keys(parsed)].sort());
    expect(parsed['ui.language']).toBe('en');
    expect(Object.isFrozen(resolved.values)).toBe(true);
  });

  it('ismeretlen kulcs, típushiba és tartományhiba egyszerre jelentkezik', () => {
    const result = resolveConfig(SCHEMA, {
      user: {
        'ismeretlen.kulcs': 1,
        'assists.abs': 'igen',
        'graphics.shadow.cascades': 7,
        'graphics.profile': 'ultra',
        'audio.volume': 2,
      },
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(ErrorCode.ConfigInvalid);
      expect(result.error.issues).toHaveLength(5);
      expect(result.error.describe()).toContain('ismeretlen konfigurációs kulcs');
      expect(result.error.describe()).toContain('tartomány [1, 4]');
    }
  });

  it('nem egész integer, NaN és rossz string típus hibát ad', () => {
    const result = resolveConfig(SCHEMA, {
      setup: {
        'graphics.shadow.cascades': 2.5,
        'audio.volume': Number.NaN,
        'ui.language': 42,
      },
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.issues).toHaveLength(3);
  });

  it('hibás séma-alapérték is hiba', () => {
    const result = resolveConfig({ 'x.y': { type: 'integer', default: 99, min: 0, max: 10 } }, {});
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.issues[0]).toContain('séma-alapérték hibás');
  });

  it('ismeretlen kulcs lekérdezése típusos kivételt dob', () => {
    const resolved = unwrap(resolveConfig(SCHEMA, {}));
    try {
      resolved.get('nincs.ilyen');
      expect.unreachable();
    } catch (thrown) {
      expect((thrown as ApexError).code).toBe(ErrorCode.ConfigUnknownKey);
    }
  });

  it('a játék alap-sémája önmagában érvényes', () => {
    const resolved = unwrap(resolveConfig(GAME_CONFIG_SCHEMA, {}));
    expect(resolved.get('sim.stepHz')).toBe(120);
  });
});

describe('feature flag nyilvántartás (W02-G4)', () => {
  it('az élő nyilvántartás érvényes és legfeljebb 10 flaget tartalmaz', () => {
    expect(validateFeatureFlags(FEATURE_FLAGS, 'W02')).toEqual([]);
    expect(FEATURE_FLAGS.length).toBeLessThanOrEqual(10);
  });

  it('lejárt flag megbuktatja a validációt', () => {
    const issues = validateFeatureFlags(
      [{ id: 'x', defaultValue: false, owner: 'core', expiresInSprint: 'W02' }],
      'W02',
    );
    expect(issues).toHaveLength(1);
    expect(issues[0]).toContain('lejárt');
  });

  it('duplikált, gazdátlan, hibás lejáratú és túl sok flag hiba', () => {
    const flag = { id: 'x', defaultValue: true, owner: '', expiresInSprint: 'rossz' };
    const issues = validateFeatureFlags([flag, flag], 'W02');
    expect(issues.length).toBeGreaterThanOrEqual(3);
    const many = Array.from({ length: 11 }, (_, i) => ({
      id: `f${i}`,
      defaultValue: false,
      owner: 'core',
      expiresInSprint: 'W20',
    }));
    expect(validateFeatureFlags(many, 'W02').some((i) => i.includes('korlát'))).toBe(true);
    expect(validateFeatureFlags([], 'rossz-sprint')).toHaveLength(1);
  });
});

describe('CommandQueue', () => {
  it('tick, prioritás, majd érkezési sorrend szerint ürít', () => {
    const queue = new CommandQueue<string>();
    queue.enqueue(10, 'késői');
    queue.enqueue(5, 'ai', 2);
    queue.enqueue(5, 'játékos', 0);
    queue.enqueue(5, 'rendszer', 1);
    expect(queue.pendingCount).toBe(4);
    expect(queue.nextTick).toBe(5);
    const drained = queue.drain(5);
    expect(drained.map((d) => d.command)).toEqual(['játékos', 'rendszer', 'ai']);
    expect(drained.every((d) => d.lateByTicks === 0)).toBe(true);
    expect(queue.pendingCount).toBe(1);
  });

  it('késett parancs nem vész el, a késés számlálódik', () => {
    const queue = new CommandQueue<string>();
    queue.enqueue(3, 'régi');
    const drained = queue.drain(10);
    expect(drained).toEqual([{ tick: 3, command: 'régi', lateByTicks: 7 }]);
    expect(queue.totalLateCount).toBe(1);
    expect(queue.nextTick).toBeUndefined();
  });

  it('érvénytelen tick kivételt dob, clear nulláz', () => {
    const queue = new CommandQueue<string>();
    expect(() => queue.enqueue(-1, 'x')).toThrow(ApexError);
    expect(() => queue.enqueue(1.5, 'x')).toThrow(ApexError);
    queue.enqueue(1, 'x');
    queue.clear();
    expect(queue.pendingCount).toBe(0);
    expect(queue.totalLateCount).toBe(0);
  });

  it('parancsnapló oda-vissza alakítása azonos sorrendet ad', () => {
    const queue = new CommandQueue<{ type: string }>();
    queue.enqueue(5, { type: 'brake' }, 1);
    queue.enqueue(5, { type: 'steer' }, 0);
    queue.enqueue(9, { type: 'throttle' });
    const log = JSON.parse(JSON.stringify(queue.snapshotLog())) as ReturnType<
      CommandQueue<{ type: string }>['snapshotLog']
    >;
    expect(log.version).toBe(1);
    const restored = CommandQueue.fromLog(log);
    expect(restored.drain(9).map((d) => d.command.type)).toEqual(['steer', 'brake', 'throttle']);
    expect(() => CommandQueue.fromLog({ version: 2 as 1, entries: [] })).toThrow(ApexError);
  });
});
