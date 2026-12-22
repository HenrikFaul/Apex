import { describe, expect, it } from 'vitest';
import { Prng } from '../../src/core/prng.js';
import { isValidBuildId } from '../../src/core/build-id.js';

describe('Prng (seedelt, determinisztikus)', () => {
  it('azonos seed -> azonos sorozat', () => {
    const a = new Prng(42);
    const b = new Prng(42);
    const seqA = Array.from({ length: 100 }, () => a.next());
    const seqB = Array.from({ length: 100 }, () => b.next());
    expect(seqA).toEqual(seqB);
  });
  it('eltero seed -> eltero sorozat', () => {
    expect(new Prng(1).next()).not.toBe(new Prng(2).next());
  });
  it('ertekei [0,1) tartomanyban vannak', () => {
    const p = new Prng(7);
    for (let i = 0; i < 1000; i++) {
      const v = p.next();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
  it('nextInt tartja a zart tartomanyt', () => {
    const p = new Prng(99);
    for (let i = 0; i < 1000; i++) {
      const v = p.nextInt(3, 6);
      expect(v).toBeGreaterThanOrEqual(3);
      expect(v).toBeLessThanOrEqual(6);
    }
  });
});

describe('build-azonosito formatum', () => {
  it('elfogadja a git SHA + datum es a nogit formatumot', () => {
    expect(isValidBuildId('901104b12345-20261222')).toBe(true);
    expect(isValidBuildId('nogit-20261222')).toBe(true);
  });
  it('elutasitja a hibas formatumot', () => {
    expect(isValidBuildId('dev')).toBe(false);
    expect(isValidBuildId('')).toBe(false);
  });
});
