/**
 * Minimális vektor/kvaternió könyvtár (W02). Saját típusok, hogy a sim ne
 * függjön megjelenítő könyvtártól (KOZOS_ALAP 3.1). Mértékegység: méter,
 * radián, jobbkezes koordináta-rendszer (Y fel).
 */

export interface Vec3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface Quat {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly w: number;
}

export const VEC3_ZERO: Vec3 = { x: 0, y: 0, z: 0 };
export const QUAT_IDENTITY: Quat = { x: 0, y: 0, z: 0, w: 1 };

export function vec3(x: number, y: number, z: number): Vec3 {
  return { x, y, z };
}

export function vecAdd(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

export function vecSub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

export function vecScale(a: Vec3, scalar: number): Vec3 {
  return { x: a.x * scalar, y: a.y * scalar, z: a.z * scalar };
}

export function vecDot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

export function vecCross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

export function vecLength(a: Vec3): number {
  return Math.sqrt(vecDot(a, a));
}

export function vecNormalize(a: Vec3): Vec3 {
  const length = vecLength(a);
  if (length === 0) return VEC3_ZERO;
  return vecScale(a, 1 / length);
}

export function quatFromAxisAngle(axis: Vec3, angleRad: number): Quat {
  const n = vecNormalize(axis);
  const half = angleRad / 2;
  const s = Math.sin(half);
  return { x: n.x * s, y: n.y * s, z: n.z * s, w: Math.cos(half) };
}

export function quatMultiply(a: Quat, b: Quat): Quat {
  return {
    x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
    z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
  };
}

export function quatNormalize(q: Quat): Quat {
  const length = Math.sqrt(q.x * q.x + q.y * q.y + q.z * q.z + q.w * q.w);
  if (length === 0) return QUAT_IDENTITY;
  return { x: q.x / length, y: q.y / length, z: q.z / length, w: q.w / length };
}

/** Vektor forgatása kvaternióval: v' = q * v * q^-1 (egységkvaternió feltételezve). */
export function quatRotateVec(q: Quat, v: Vec3): Vec3 {
  const qv: Vec3 = { x: q.x, y: q.y, z: q.z };
  const t = vecScale(vecCross(qv, v), 2);
  return vecAdd(vecAdd(v, vecScale(t, q.w)), vecCross(qv, t));
}

/** Gömblineáris interpoláció a rövidebb íven; t [0, 1] közé szorítva. */
export function quatSlerp(a: Quat, b: Quat, t: number): Quat {
  const clamped = Math.min(1, Math.max(0, t));
  let dot = a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w;
  let bx = b.x;
  let by = b.y;
  let bz = b.z;
  let bw = b.w;
  if (dot < 0) {
    dot = -dot;
    bx = -bx;
    by = -by;
    bz = -bz;
    bw = -bw;
  }
  if (dot > 0.9995) {
    return quatNormalize({
      x: a.x + clamped * (bx - a.x),
      y: a.y + clamped * (by - a.y),
      z: a.z + clamped * (bz - a.z),
      w: a.w + clamped * (bw - a.w),
    });
  }
  const theta = Math.acos(Math.min(1, dot));
  const sinTheta = Math.sin(theta);
  const wa = Math.sin((1 - clamped) * theta) / sinTheta;
  const wb = Math.sin(clamped * theta) / sinTheta;
  return {
    x: wa * a.x + wb * bx,
    y: wa * a.y + wb * by,
    z: wa * a.z + wb * bz,
    w: wa * a.w + wb * bw,
  };
}
