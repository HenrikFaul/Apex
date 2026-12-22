/**
 * Render-interpoláció (W02): a megjelenítés az előző és az aktuális
 * szimulációs állapot között interpolál a FixedLoop alfájával, így a kép
 * sima akkor is, ha a képkocka-sebesség nem többszöröse a 120 Hz-nek.
 * Az alfa mindig [0, 1) tartományban van; az interpoláció sosem extrapolál.
 */

import { quatSlerp } from './math';
import type { Quat, Vec3 } from './math';

export function clamp01(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

export function lerp(a: number, b: number, alpha: number): number {
  return a + (b - a) * clamp01(alpha);
}

/** Szöginterpoláció a rövidebb íven (radián), ±π átlépéssel is helyesen. */
export function lerpAngleRad(a: number, b: number, alpha: number): number {
  const twoPi = Math.PI * 2;
  let delta = (b - a) % twoPi;
  if (delta > Math.PI) delta -= twoPi;
  if (delta < -Math.PI) delta += twoPi;
  return a + delta * clamp01(alpha);
}

export function lerpVec3(a: Vec3, b: Vec3, alpha: number): Vec3 {
  const t = clamp01(alpha);
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t,
  };
}

export function slerpQuat(a: Quat, b: Quat, alpha: number): Quat {
  return quatSlerp(a, b, clamp01(alpha));
}

/**
 * Előző/aktuális állapotpár tárolója. Minden szimulációs lépés végén a hívó
 * `push`-olja az új állapotot; renderkor `sample(alpha, fn)` adja az
 * interpolált értéket. Induláskor previous === current (nincs ugrás).
 */
export class SnapshotPair<T> {
  private previousState: T;
  private currentState: T;

  constructor(initial: T) {
    this.previousState = initial;
    this.currentState = initial;
  }

  get previous(): T {
    return this.previousState;
  }

  get current(): T {
    return this.currentState;
  }

  push(next: T): void {
    this.previousState = this.currentState;
    this.currentState = next;
  }

  /** Teleport/újraindítás után: mindkét állapot ugyanaz, nincs átúsztatás. */
  snapTo(state: T): void {
    this.previousState = state;
    this.currentState = state;
  }

  sample<U>(alpha: number, interpolate: (previous: T, current: T, alpha: number) => U): U {
    return interpolate(this.previousState, this.currentState, clamp01(alpha));
  }
}
