import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// W01 4.8/4.11: a kapufuttato es a legacy-or bizonyitottan tud bukni,
// es CI profilon teljesitmenykapu nem adhat PASS-t.
describe('check-legacy-untouched', () => {
  it('megengedett utvonal atenged', () => {
    const out = execFileSync(
      'node',
      [
        'tools/check-legacy-untouched.mjs',
        '--files',
        'game/src/main.ts',
        '.github/workflows/game-ci.yml',
      ],
      { encoding: 'utf8' },
    );
    expect(out).toContain('legacy-untouched PASS');
  });

  it('tiltott utvonal megbuktatja', () => {
    expect(() =>
      execFileSync('node', ['tools/check-legacy-untouched.mjs', '--files', 'index.html'], {
        encoding: 'utf8',
        stdio: 'pipe',
      }),
    ).toThrow();
    expect(() =>
      execFileSync('node', ['tools/check-legacy-untouched.mjs', '--files', 'lib/x.js'], {
        encoding: 'utf8',
        stdio: 'pipe',
      }),
    ).toThrow();
  });
});

describe('gate futtato', () => {
  it('QG-PERF-01 CI profilon NOT RUN es nem nulla exit', () => {
    let exitCode = 0;
    try {
      execFileSync('node', ['tools/gate.mjs', 'QG-PERF-01', '--profile', 'CI'], {
        encoding: 'utf8',
        stdio: 'pipe',
      });
    } catch (thrown) {
      exitCode = (thrown as { status?: number }).status ?? 1;
    }
    expect(exitCode).not.toBe(0);
    const evidence = JSON.parse(readFileSync('evidence/W19/QG-PERF-01/result.json', 'utf8')) as {
      status: string;
      profile: string;
      schemaVersion: number;
    };
    expect(evidence.status).toBe('NOT RUN');
    expect(evidence.profile).toBe('CI');
    expect(evidence.schemaVersion).toBe(2);
  });

  it('ismeretlen kapu hibaval lep ki', () => {
    expect(() =>
      execFileSync('node', ['tools/gate.mjs', 'QG-NINCS-99'], { encoding: 'utf8', stdio: 'pipe' }),
    ).toThrow();
  });
});
