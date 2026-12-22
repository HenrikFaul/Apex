import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  compareProfiles,
  deadzoneCurve,
  simulateKeyboardSteer,
} from '../../tools/ab-report/ab-report.mjs';

// W07 4.7: A/B jelentés; a JS tükör-számítás a specifikáció számait adja.
describe('ab-report', () => {
  const keyboard = JSON.parse(
    readFileSync(new URL('../../data/input-profiles/keyboard.json', import.meta.url), 'utf8'),
  ) as Record<string, unknown>;

  it('rámpa-tükör: 0,22 s felfutás és tartomány 120 km/h-nál', () => {
    const series = simulateKeyboardSteer(keyboard, () => 1, 240, 30) as number[];
    expect(series.findIndex((v) => v >= 1)).toBe(26);
    const at120 = simulateKeyboardSteer(keyboard, () => 1, 240, 120) as number[];
    expect(at120[239]).toBeCloseTo(0.72, 10);
  });

  it('deadzone-tükör egyezik a specifikációval', () => {
    expect(deadzoneCurve(0.05, 0.08, 0.97, 1.6)).toBe(0);
    expect(deadzoneCurve(1, 0.08, 0.97, 1.6)).toBe(1);
  });

  it('két változat összevetése táblával, görbével, küszöb-ellenőrzéssel', () => {
    const variant = { ...keyboard, steerAttackSec: 0.16 };
    const { markdown, violations, metricsA, metricsB } = compareProfiles(
      keyboard,
      variant,
      'alap',
      'gyorsabb',
    ) as {
      markdown: string;
      violations: number;
      metricsA: Record<string, number>;
      metricsB: Record<string, number>;
    };
    expect(violations).toBe(0);
    expect(metricsB['step63Ms']).toBeLessThan(metricsA['step63Ms'] as number);
    expect(markdown).toContain('| Mutató |');
    expect(markdown).toContain('<svg');
    expect(markdown).toContain('Küszöb-ellenőrzés');
  });

  it('küszöb-sértés kiemelve és számolva', () => {
    const slow = { ...keyboard, steerAttackSec: 1.5 };
    const { markdown, violations } = compareProfiles(keyboard, slow, 'alap', 'lassú') as {
      markdown: string;
      violations: number;
    };
    expect(violations).toBeGreaterThan(0);
    expect(markdown).toContain('SÉRTÉS');
  });
});
