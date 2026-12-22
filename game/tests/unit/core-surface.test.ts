import { describe, expect, it } from 'vitest';
import * as core from '../../src/core/index';
import { isValidBuildId } from '../../src/core/build-id';
import { SIM_DT_SECONDS, SIM_STEP_HZ as SIM_HZ, SIM_STEP_SEC } from '../../src/sim/index';

describe('core nyilvános felület', () => {
  it('minden W02 modul exportálva van', () => {
    for (const name of [
      'FixedLoop',
      'GameStateMachine',
      'SimScheduler',
      'EventBus',
      'CommandQueue',
      'DisposableStore',
      'LeakRegistry',
      'Prng',
      'TelemetryRecorder',
      'RingBuffer',
      'Logger',
      'resolveConfig',
      'validateFeatureFlags',
      'fnv1a32',
      'hashNumbers',
      'SnapshotPair',
      'ApexError',
    ] as const) {
      expect(core[name], name).toBeDefined();
    }
  });

  it('a lépésköz egyetlen forrása a core, a sim csak újraexportálja (S-05)', () => {
    expect(SIM_HZ).toBe(core.SIM_STEP_HZ);
    expect(SIM_STEP_SEC).toBe(core.SIM_STEP_SEC);
    expect(SIM_DT_SECONDS).toBe(core.SIM_STEP_SEC);
    expect(core.SIM_STEP_HZ).toBe(120);
  });

  it('build-azonosító formátum dirty utótaggal', () => {
    expect(isValidBuildId('abc1234-20261222')).toBe(true);
    expect(isValidBuildId('abc1234-20261222-dirty')).toBe(true);
    expect(isValidBuildId('nogit-20261222')).toBe(true);
    expect(isValidBuildId('abc1234')).toBe(false);
  });
});
