import { describe, expect, it } from 'vitest';
import {
  MAX_DYNAMIC_NIGHT_LIGHTS,
  headlightConfigForProfile,
  selectNearestDynamicLights,
  validateTrackLight,
} from '../../src/render/lighting/night-lights';
import type { TrackLight } from '../../src/render/lighting/types';

/** A W11 4.4 mérőjelenet váza: 400 m utcaszakasz, 64 lámpa. */
function streetLights(count = 64): TrackLight[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `lamp-${String(i).padStart(2, '0')}`,
    position: [count === 1 ? 0 : i * (400 / (count - 1)), 6, i % 2 === 0 ? -8 : 8] as const,
    direction: [0, -1, 0] as const,
    coneDeg: 90,
    colorTempK: i % 2 === 0 ? 3000 : 4500,
    intensity: 1,
  }));
}

describe('éjszakai helyi fények, B jelölt logika (W11 4.4, ADR-006 HOLD)', () => {
  it('64 lámpából legfeljebb 8 dinamikus fény, a legközelebbiek', () => {
    const lights = streetLights();
    const selected = selectNearestDynamicLights(lights, [0, 2, 0]);
    expect(selected).toHaveLength(MAX_DYNAMIC_NIGHT_LIGHTS);
    expect(selected[0]?.id).toBe('lamp-00');
    const distances = selected.map((l) => Math.hypot(l.position[0], l.position[2]));
    expect([...distances].sort((a, b) => a - b)).toEqual(distances);
    // A legtávolabbi lámpa nem kerül be.
    expect(selected.map((l) => l.id)).not.toContain('lamp-63');
  });

  it('kameramozgással a kiválasztás követi a legközelebbi szakaszra', () => {
    const lights = streetLights();
    const atEnd = selectNearestDynamicLights(lights, [400, 2, 0]);
    expect(atEnd[0]?.id).toBe('lamp-63');
    const middle = selectNearestDynamicLights(lights, [200, 2, 0]);
    expect(middle.map((l) => l.id)).toContain('lamp-31');
    expect(middle.map((l) => l.id)).not.toContain('lamp-00');
  });

  it('determinisztikus: azonos bemenet azonos sorrend, döntetlennél azonosító dönt', () => {
    const lights: TrackLight[] = [
      {
        id: 'b',
        position: [10, 0, 0],
        direction: [0, -1, 0],
        coneDeg: 60,
        colorTempK: 3000,
        intensity: 1,
      },
      {
        id: 'a',
        position: [-10, 0, 0],
        direction: [0, -1, 0],
        coneDeg: 60,
        colorTempK: 3000,
        intensity: 1,
      },
    ];
    const first = selectNearestDynamicLights(lights, [0, 0, 0]).map((l) => l.id);
    const second = selectNearestDynamicLights([...lights].reverse(), [0, 0, 0]).map((l) => l.id);
    expect(first).toEqual(['a', 'b']);
    expect(second).toEqual(first);
  });

  it('hibás adat nem kerül a renderbe: nem véges pozíció és nulla erősség kimarad', () => {
    const lights: TrackLight[] = [
      {
        id: 'nan',
        position: [Number.NaN, 0, 0],
        direction: [0, -1, 0],
        coneDeg: 60,
        colorTempK: 3000,
        intensity: 1,
      },
      {
        id: 'off',
        position: [1, 0, 0],
        direction: [0, -1, 0],
        coneDeg: 60,
        colorTempK: 3000,
        intensity: 0,
      },
      {
        id: 'ok',
        position: [5, 0, 0],
        direction: [0, -1, 0],
        coneDeg: 60,
        colorTempK: 3000,
        intensity: 1,
      },
    ];
    expect(selectNearestDynamicLights(lights, [0, 0, 0]).map((l) => l.id)).toEqual(['ok']);
    expect(selectNearestDynamicLights(lights, [0, 0, 0], 0)).toEqual([]);
    // A 8-as korlát paraméterrel sem léphető túl.
    expect(selectNearestDynamicLights(streetLights(), [0, 0, 0], 64)).toHaveLength(8);
    expect(() => selectNearestDynamicLights(lights, [Number.NaN, 0, 0])).toThrow();
  });

  it('pályafény-validátor megfelelő és sértő mintákkal', () => {
    const [valid] = streetLights(1);
    expect(valid && validateTrackLight(valid)).toEqual([]);
    const base: TrackLight = {
      id: 'x',
      position: [0, 6, 0],
      direction: [0, -1, 0],
      coneDeg: 90,
      colorTempK: 3000,
      intensity: 1,
    };
    expect(validateTrackLight({ ...base, direction: [0, -2, 0] }).length).toBeGreaterThan(0);
    expect(validateTrackLight({ ...base, coneDeg: 270 }).length).toBeGreaterThan(0);
    expect(validateTrackLight({ ...base, colorTempK: 500 }).length).toBeGreaterThan(0);
    expect(validateTrackLight({ ...base, intensity: -1 }).length).toBeGreaterThan(0);
  });

  it('fényszórók profilonként: játékos két kúp, magas profilon egy árnyékkal', () => {
    expect(headlightConfigForProfile('high')).toMatchObject({
      playerConeCount: 2,
      playerShadowedCones: 1,
    });
    expect(headlightConfigForProfile('mobile').playerShadowedCones).toBe(0);
    expect(headlightConfigForProfile('low').fieldCarMode).toBe('emissive-plus-projected-spot');
  });
});
