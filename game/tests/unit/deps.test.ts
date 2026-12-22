import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

// A fuggosegi szabaly gepi ellenorzoje bizonyitottan tud bukni (W01 kulcsteszt):
// a --selftest szandekosan tiltott importokat (sim->three, sim->render, fali ora) vizsgal.
describe('check-deps fuggosegi szabaly', () => {
  it('selftest: tiltott importokat elkap, jot atenged', () => {
    const out = execFileSync('node', ['tools/check-deps.mjs', '--selftest'], {
      encoding: 'utf8',
    });
    expect(out).toContain('SELFTEST PASS');
  });
  it('a jelenlegi src/ megfelel a retegszabalynak', () => {
    const out = execFileSync('node', ['tools/check-deps.mjs'], { encoding: 'utf8' });
    expect(out).toContain('check-deps PASS');
  });
  it('a szkript tablaja megegyezik a W01 4.5 tablaval', async () => {
    // @ts-expect-error - .mjs eszkoz tipusdeklaracio nelkul
    const { ALLOWED } = await import('../../tools/check-deps.mjs');
    expect(ALLOWED).toEqual({
      core: [],
      sim: ['core'],
      assets: ['core'],
      render: ['core', 'sim', 'assets'],
      audio: ['core', 'sim', 'assets'],
      ui: ['core', 'sim', 'assets'],
      debug: ['core', 'sim', 'render', 'assets', 'audio', 'ui'],
      game: ['core', 'sim', 'render', 'assets', 'audio', 'ui', 'game', 'debug'],
    });
  });
});
