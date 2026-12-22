/**
 * Kamera-mozgás matematikája (W08 4.2): kritikusan csillapított rugó
 * sebesség-előrecsatolással, iránykövetés időállandóval, orientáció-
 * segédek. Minden függvény allokáció nélkül, kimeneti paraméterrel
 * dolgozik a forró útvonalon; megjelenítő nélkül tesztelhető.
 */

import type { MutableQuat, MutableVec3, Quat, Vec3 } from './types';

export function clampRange(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Simított 0…1 átmenet két küszöb között. */
export function smoothstep01(value: number, edge0: number, edge1: number): number {
  const t = clampRange((value - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Szög (-π, π] tartományba hajtása. */
export function wrapAngleRad(angleRad: number): number {
  let wrapped = angleRad % (2 * Math.PI);
  if (wrapped > Math.PI) wrapped -= 2 * Math.PI;
  if (wrapped <= -Math.PI) wrapped += 2 * Math.PI;
  return wrapped;
}

/** Exponenciális közelítés időállandóval; képkockaidő-független. */
export function dampToward(current: number, target: number, tauSec: number, dtSec: number): number {
  if (dtSec <= 0) return current;
  const alpha = 1 - Math.exp(-dtSec / Math.max(tauSec, 1e-6));
  return current + (target - current) * alpha;
}

/** Autó előre iránya (helyi -Z) világkeretben, orientációból. */
export function forwardFromQuat(q: Quat, out: MutableVec3): void {
  out.x = -2 * (q.x * q.z + q.w * q.y);
  out.y = -2 * (q.y * q.z - q.w * q.x);
  out.z = -(1 - 2 * (q.x * q.x + q.y * q.y));
}

/** Irány (heading) orientációból: 0 = -Z, pozitív = jobbra. */
export function headingFromQuat(q: Quat): number {
  const fx = -2 * (q.x * q.z + q.w * q.y);
  const fz = -(1 - 2 * (q.x * q.x + q.y * q.y));
  return Math.atan2(fx, -fz);
}

/** Irányvektor egységvektora irányból: (sin h, 0, -cos h). */
export function headingVector(headingRad: number, out: MutableVec3): void {
  out.x = Math.sin(headingRad);
  out.y = 0;
  out.z = -Math.cos(headingRad);
}

/** Jobb irány egységvektora irányból: (cos h, 0, sin h). */
export function rightVector(headingRad: number, out: MutableVec3): void {
  out.x = Math.cos(headingRad);
  out.y = 0;
  out.z = Math.sin(headingRad);
}

/** Vektor forgatása a függőleges tengely körül (jobbkezes, Y felfele). */
export function rotateY(v: Vec3, angleRad: number, out: MutableVec3): void {
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  out.x = v.x * c + v.z * s;
  out.y = v.y;
  out.z = -v.x * s + v.z * c;
}

/** Helyi horgony világkoordinátája: carPos + q * anchor. */
export function anchorToWorld(
  carPosition: Vec3,
  carOrientation: Quat,
  anchor: Vec3,
  out: MutableVec3,
): void {
  const { x, y, z, w } = carOrientation;
  // q * v * q^-1 kifejtve (egységkvaternió feltételezve).
  const tx = 2 * (y * anchor.z - z * anchor.y);
  const ty = 2 * (z * anchor.x - x * anchor.z);
  const tz = 2 * (x * anchor.y - y * anchor.x);
  out.x = carPosition.x + anchor.x + w * tx + (y * tz - z * ty);
  out.y = carPosition.y + anchor.y + w * ty + (z * tx - x * tz);
  out.z = carPosition.z + anchor.z + w * tz + (x * ty - y * tx);
}

/** Kvaternió forgatási mátrix oszlopaiból (x, y, z tengelyek). */
export function quatFromBasis(xAxis: Vec3, yAxis: Vec3, zAxis: Vec3, out: MutableQuat): void {
  const m00 = xAxis.x;
  const m01 = yAxis.x;
  const m02 = zAxis.x;
  const m10 = xAxis.y;
  const m11 = yAxis.y;
  const m12 = zAxis.y;
  const m20 = xAxis.z;
  const m21 = yAxis.z;
  const m22 = zAxis.z;
  const trace = m00 + m11 + m22;
  if (trace > 0) {
    const s = Math.sqrt(trace + 1) * 2;
    out.w = 0.25 * s;
    out.x = (m21 - m12) / s;
    out.y = (m02 - m20) / s;
    out.z = (m10 - m01) / s;
  } else if (m00 > m11 && m00 > m22) {
    const s = Math.sqrt(1 + m00 - m11 - m22) * 2;
    out.w = (m21 - m12) / s;
    out.x = 0.25 * s;
    out.y = (m01 + m10) / s;
    out.z = (m02 + m20) / s;
  } else if (m11 > m22) {
    const s = Math.sqrt(1 + m11 - m00 - m22) * 2;
    out.w = (m02 - m20) / s;
    out.x = (m01 + m10) / s;
    out.y = 0.25 * s;
    out.z = (m12 + m21) / s;
  } else {
    const s = Math.sqrt(1 + m22 - m00 - m11) * 2;
    out.w = (m10 - m01) / s;
    out.x = (m02 + m20) / s;
    out.y = (m12 + m21) / s;
    out.z = 0.25 * s;
  }
  const length = Math.hypot(out.x, out.y, out.z, out.w) || 1;
  out.x /= length;
  out.y /= length;
  out.z /= length;
  out.w /= length;
}

const WORLD_UP: Vec3 = { x: 0, y: 1, z: 0 };

/**
 * Nézési orientáció: a kamera -Z tengelye a célpont felé mutat
 * (three.js konvenció), a felfele irány közelítőleg világ-Y.
 */
export function lookAtQuat(position: Vec3, target: Vec3, out: MutableQuat): void {
  let zx = position.x - target.x;
  let zy = position.y - target.y;
  let zz = position.z - target.z;
  const zLength = Math.hypot(zx, zy, zz);
  if (zLength < 1e-9) {
    out.x = 0;
    out.y = 0;
    out.z = 0;
    out.w = 1;
    return;
  }
  zx /= zLength;
  zy /= zLength;
  zz /= zLength;
  // x = normalize(up × z); közel függőleges nézésnél tartalék tengely.
  let xx = WORLD_UP.y * zz - WORLD_UP.z * zy;
  let xy = WORLD_UP.z * zx - WORLD_UP.x * zz;
  let xz = WORLD_UP.x * zy - WORLD_UP.y * zx;
  const xLength = Math.hypot(xx, xy, xz);
  if (xLength < 1e-6) {
    xx = 1;
    xy = 0;
    xz = 0;
  } else {
    xx /= xLength;
    xy /= xLength;
    xz /= xLength;
  }
  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;
  quatFromBasis({ x: xx, y: xy, z: xz }, { x: yx, y: yy, z: yz }, { x: zx, y: zy, z: zz }, out);
}

/** Yaw-kvaternió irányból: a -Z tengely az irányba mutat. */
export function quatFromHeading(headingRad: number, out: MutableQuat): void {
  const half = -headingRad / 2;
  out.x = 0;
  out.y = Math.sin(half);
  out.z = 0;
  out.w = Math.cos(half);
}

/**
 * Kritikusan csillapított másodrendű rugó sebesség-előrecsatolással
 * (W08 4.2). A hiba-rendszerre (y = helyzet - cél, w = sebesség -
 * célsebesség) az egzakt analitikus lépést alkalmazzuk, ezért:
 * - állandó célsebességnél a lemaradás nulla (előrecsatolás),
 * - lépésválasz túllövése 0% (kritikus csillapítás, küszöb ≤ 5%),
 * - a pálya képkockaidőtől független (30/60/144 FPS azonos).
 */
export class CriticalSpring3 {
  readonly position: MutableVec3 = { x: 0, y: 0, z: 0 };
  readonly velocity: MutableVec3 = { x: 0, y: 0, z: 0 };
  private omegaRadPs: number;

  constructor(omegaRadPs: number) {
    this.omegaRadPs = omegaRadPs;
  }

  setOmega(omegaRadPs: number): void {
    this.omegaRadPs = omegaRadPs;
  }

  reset(position: Vec3, velocity: Vec3): void {
    this.position.x = position.x;
    this.position.y = position.y;
    this.position.z = position.z;
    this.velocity.x = velocity.x;
    this.velocity.y = velocity.y;
    this.velocity.z = velocity.z;
  }

  /**
   * Egy lépés: a `target` a képkocka végi kívánt hely, a
   * `targetVelocity` annak sebessége (előrecsatolás). Állandó
   * célsebességnél és célon ülő rugónál a kimenet pontosan a cél —
   * a lemaradás nulla, nem egy képkockányi út.
   */
  step(target: Vec3, targetVelocity: Vec3, dtSec: number): void {
    if (dtSec <= 0) return;
    const omega = this.omegaRadPs;
    const decay = Math.exp(-omega * dtSec);
    this.stepAxis('x', target.x, targetVelocity.x, dtSec, omega, decay);
    this.stepAxis('y', target.y, targetVelocity.y, dtSec, omega, decay);
    this.stepAxis('z', target.z, targetVelocity.z, dtSec, omega, decay);
  }

  private stepAxis(
    axis: 'x' | 'y' | 'z',
    target: number,
    targetVelocity: number,
    dtSec: number,
    omega: number,
    decay: number,
  ): void {
    // Hiba a lépés elején: a cél akkor targetVelocity * dt-vel hátrébb volt.
    const y0 = this.position[axis] - (target - targetVelocity * dtSec);
    const w0 = this.velocity[axis] - targetVelocity;
    const c = w0 + omega * y0;
    const y1 = (y0 + c * dtSec) * decay;
    const w1 = (w0 - omega * c * dtSec) * decay;
    this.position[axis] = target + y1;
    this.velocity[axis] = targetVelocity + w1;
  }
}

/**
 * Iránykövető (W08 4.2): a kamera iránya az autó iránya és a
 * sebességvektor iránya közti keveréket követi 80–120 ms
 * időállandóval. Nagy úszási szögnél (drift) részben a sebességvektort
 * követi, hogy a haladási irány a képben maradjon.
 */
export class HeadingFollower {
  headingRad = 0;
  private initialized = false;

  reset(headingRad: number): void {
    this.headingRad = headingRad;
    this.initialized = true;
  }

  /**
   * @returns a követett irány [rad]
   */
  step(carHeadingRad: number, velocityMps: Vec3, tauSec: number, dtSec: number): number {
    if (!this.initialized) {
      this.reset(carHeadingRad);
      return this.headingRad;
    }
    const speedMps = Math.hypot(velocityMps.x, velocityMps.z);
    let targetRad = carHeadingRad;
    if (speedMps > 3) {
      const velocityHeadingRad = Math.atan2(velocityMps.x, -velocityMps.z);
      const slipRad = wrapAngleRad(velocityHeadingRad - carHeadingRad);
      // 0,15 rad alatt tisztán autóirány, 0,6 rad fölött fele-fele keverék.
      const blend = 0.5 * smoothstep01(Math.abs(slipRad), 0.15, 0.6);
      targetRad = carHeadingRad + slipRad * blend;
    }
    if (dtSec > 0) {
      const alpha = 1 - Math.exp(-dtSec / Math.max(tauSec, 1e-6));
      this.headingRad += wrapAngleRad(targetRad - this.headingRad) * alpha;
      this.headingRad = wrapAngleRad(this.headingRad);
    }
    return this.headingRad;
  }
}
