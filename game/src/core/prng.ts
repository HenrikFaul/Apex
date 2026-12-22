/**
 * Seedelt PRNG (W02). A szimulációban tilos a Math.random (KOZOS_ALAP 3.1):
 * minden véletlen ebből a generátorból jön, így azonos seed + bemeneti napló
 * bitre azonos futást ad (QG-SIM-01).
 *
 * Algoritmus: mulberry32 mag, splitmix32 seed-kiterjesztéssel. Állapota
 * egyetlen uint32, pillanatképbe menthető és visszaállítható (replay).
 * A `fork(label)` címke alapján determinisztikus, független részfolyamot ad
 * (pl. 'ai', 'weather', 'race-start'), hívási sorrendtől függetlenül.
 */

import { ApexError, ErrorCode } from './result';
import { fnv1a32 } from './hash';

function splitmix32(state: number): number {
  let z = (state + 0x9e3779b9) >>> 0;
  z = Math.imul(z ^ (z >>> 16), 0x85ebca6b);
  z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35);
  return (z ^ (z >>> 16)) >>> 0;
}

export class Prng {
  readonly seed: number;
  private state: number;

  constructor(seed: number) {
    if (!Number.isFinite(seed)) {
      throw new ApexError({
        code: ErrorCode.SimInvalidArgument,
        category: 'sim',
        message: 'A PRNG seed véges szám kell legyen.',
        context: { seed: String(seed) },
      });
    }
    this.seed = seed >>> 0;
    this.state = splitmix32(this.seed);
  }

  /** Pillanatképből visszaállított generátor (replay / mentés). */
  static fromState(seed: number, state: number): Prng {
    const prng = new Prng(seed);
    prng.state = state >>> 0;
    return prng;
  }

  getState(): number {
    return this.state >>> 0;
  }

  nextUint32(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  }

  /** Egyenletes eloszlás [0, 1) intervallumon, 32 bit felbontással. */
  next(): number {
    return this.nextFloat();
  }
  nextFloat(): number {
    return this.nextUint32() / 4294967296;
  }

  /** Egyenletes eloszlás [min, max) intervallumon. */
  nextRange(min: number, max: number): number {
    if (!(max > min)) {
      throw new ApexError({
        code: ErrorCode.SimInvalidArgument,
        category: 'sim',
        message: 'nextRange: max nagyobb kell legyen min-nél.',
        context: { min, max },
      });
    }
    return min + this.nextFloat() * (max - min);
  }

  /** Egész szám [minInclusive, maxExclusive) intervallumon. */
  nextInt(minInclusive: number, maxExclusive: number): number {
    const span = maxExclusive - minInclusive;
    if (!Number.isInteger(minInclusive) || !Number.isInteger(span) || span <= 0) {
      throw new ApexError({
        code: ErrorCode.SimInvalidArgument,
        category: 'sim',
        message: 'nextInt: egész határok és pozitív tartomány kell.',
        context: { minInclusive, maxExclusive },
      });
    }
    return minInclusive + Math.floor(this.nextFloat() * span);
  }

  nextBool(probabilityTrue = 0.5): boolean {
    return this.nextFloat() < probabilityTrue;
  }

  pick<T>(items: readonly T[]): T {
    if (items.length === 0) {
      throw new ApexError({
        code: ErrorCode.SimInvalidArgument,
        category: 'sim',
        message: 'pick: üres listából nem lehet választani.',
      });
    }
    const item = items[this.nextInt(0, items.length)];
    // A hossz ellenőrzése után az index garantáltan érvényes.
    return item as T;
  }

  /** Fisher–Yates keverés másolaton; az eredeti lista érintetlen marad. */
  shuffled<T>(items: readonly T[]): T[] {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = this.nextInt(0, i + 1);
      const a = copy[i] as T;
      copy[i] = copy[j] as T;
      copy[j] = a;
    }
    return copy;
  }

  /**
   * Független részfolyam címke alapján. Ugyanaz a seed + címke mindig
   * ugyanazt a folyamot adja, függetlenül attól, hányat húztunk a szülőből.
   */
  fork(label: string): Prng {
    const childSeed = splitmix32((this.seed ^ fnv1a32(label)) >>> 0);
    return new Prng(childSeed);
  }
}
