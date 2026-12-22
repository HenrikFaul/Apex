/**
 * Söprés-geometria primitívek (W08 4.3): sugár–doboz, fal-kapszula,
 * pontos távolságok. A `CameraCollisionWorld` (sweep.ts) ezekre épül.
 * A fal-söprés konzervatív a felső/alsó éleknél; találatot nem hagy ki.
 */

import type { MutableVec3, Obb, Vec3 } from './types';

/** Sugár–doboz metszés slab-módszerrel; belépési hányad vagy -1. */
export function sweepAabb(
  minX: number,
  minY: number,
  minZ: number,
  maxX: number,
  maxY: number,
  maxZ: number,
  from: Vec3,
  to: Vec3,
): number {
  let tMin = 0;
  let tMax = 1;
  // Tengelyenként külön, tömb-allokáció nélkül (forró útvonal).
  let origin = from.x;
  let direction = to.x - from.x;
  let lo = minX;
  let hi = maxX;
  for (let axis = 0; axis < 3; axis++) {
    if (axis === 1) {
      origin = from.y;
      direction = to.y - from.y;
      lo = minY;
      hi = maxY;
    } else if (axis === 2) {
      origin = from.z;
      direction = to.z - from.z;
      lo = minZ;
      hi = maxZ;
    }
    if (Math.abs(direction) < 1e-12) {
      if (origin < lo || origin > hi) return -1;
      continue;
    }
    let t0 = (lo - origin) / direction;
    let t1 = (hi - origin) / direction;
    if (t0 > t1) {
      const swap = t0;
      t0 = t1;
      t1 = swap;
    }
    if (t0 > tMin) tMin = t0;
    if (t1 < tMax) tMax = t1;
    if (tMin > tMax) return -1;
  }
  return tMin;
}

export function aabbClearance(
  minX: number,
  minY: number,
  minZ: number,
  maxX: number,
  maxY: number,
  maxZ: number,
  point: Vec3,
): number {
  const dx = Math.max(minX - point.x, 0, point.x - maxX);
  const dy = Math.max(minY - point.y, 0, point.y - maxY);
  const dz = Math.max(minZ - point.z, 0, point.z - maxZ);
  const outside = Math.hypot(dx, dy, dz);
  if (outside > 0) return outside;
  // Belül: a legközelebbi lap távolsága negatív előjellel.
  return -Math.min(
    point.x - minX,
    maxX - point.x,
    point.y - minY,
    maxY - point.y,
    point.z - minZ,
    maxZ - point.z,
  );
}

const scratchLocalFrom: MutableVec3 = { x: 0, y: 0, z: 0 };
const scratchLocalTo: MutableVec3 = { x: 0, y: 0, z: 0 };

/** Világpont az OBB helyi keretébe (inverz forgatás). */
export function obbToLocal(obb: Obb, point: Vec3, out: MutableVec3): void {
  const dx = point.x - obb.center.x;
  const dy = point.y - obb.center.y;
  const dz = point.z - obb.center.z;
  const { x, y, z, w } = obb.orientation;
  // Inverz kvaternióval forgatunk: q^-1 = (-x, -y, -z, w).
  const tx = 2 * (-y * dz + z * dy);
  const ty = 2 * (-z * dx + x * dz);
  const tz = 2 * (-x * dy + y * dx);
  out.x = dx + w * tx + (-y * tz + z * ty);
  out.y = dy + w * ty + (-z * tx + x * tz);
  out.z = dz + w * tz + (-x * ty + y * tx);
}

/** Pont távolsága OBB felületétől; belül negatív. */
export function obbClearance(obb: Obb, point: Vec3): number {
  obbToLocal(obb, point, scratchLocalFrom);
  const hx = obb.halfExtents.x;
  const hy = obb.halfExtents.y;
  const hz = obb.halfExtents.z;
  return aabbClearance(-hx, -hy, -hz, hx, hy, hz, scratchLocalFrom);
}

/** Benne van-e a pont az OBB-ben (határon is igaz). */
export function pointInObb(obb: Obb, point: Vec3): boolean {
  return obbClearance(obb, point) <= 0;
}

export function sweepObb(obb: Obb, from: Vec3, to: Vec3, radiusM: number): number {
  obbToLocal(obb, from, scratchLocalFrom);
  obbToLocal(obb, to, scratchLocalTo);
  const hx = obb.halfExtents.x + radiusM;
  const hy = obb.halfExtents.y + radiusM;
  const hz = obb.halfExtents.z + radiusM;
  return sweepAabb(-hx, -hy, -hz, hx, hy, hz, scratchLocalFrom, scratchLocalTo);
}

/** Pont távolsága függőleges falfelülettől (pontos, 3D). */
export function wallClearance(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  baseYM: number,
  topYM: number,
  point: Vec3,
): number {
  const ex = bx - ax;
  const ez = bz - az;
  const lengthSq = ex * ex + ez * ez;
  let u = lengthSq > 0 ? ((point.x - ax) * ex + (point.z - az) * ez) / lengthSq : 0;
  u = Math.min(1, Math.max(0, u));
  const closestX = ax + ex * u;
  const closestZ = az + ez * u;
  const closestY = Math.min(topYM, Math.max(baseYM, point.y));
  return Math.hypot(point.x - closestX, point.y - closestY, point.z - closestZ);
}

/**
 * Gömb-söprés függőleges fal ellen: XZ kapszula-intervallumok
 * (végpont-körök + sáv) metszete a magasság-sávval. Konzervatív a
 * felső/alsó éleknél; találatot nem hagy ki.
 */
export function sweepWall(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  baseYM: number,
  topYM: number,
  from: Vec3,
  to: Vec3,
  radiusM: number,
): number {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const dy = to.y - from.y;
  // Magasság-sáv intervalluma t-ben.
  let yLo = 0;
  let yHi = 1;
  if (Math.abs(dy) < 1e-12) {
    if (from.y < baseYM - radiusM || from.y > topYM + radiusM) return -1;
  } else {
    let t0 = (baseYM - radiusM - from.y) / dy;
    let t1 = (topYM + radiusM - from.y) / dy;
    if (t0 > t1) {
      const swap = t0;
      t0 = t1;
      t1 = swap;
    }
    yLo = Math.max(0, t0);
    yHi = Math.min(1, t1);
    if (yLo > yHi) return -1;
  }
  let best = Infinity;
  // Végpont-körök.
  for (let end = 0; end < 2; end++) {
    const cx = end === 0 ? ax : bx;
    const cz = end === 0 ? az : bz;
    if (circleInterval(from.x - cx, from.z - cz, dx, dz, radiusM, intervalOut)) {
      const candidate = Math.max(intervalOut[0] as number, yLo);
      if (candidate <= Math.min(intervalOut[1] as number, yHi) && candidate < best) {
        best = candidate;
      }
    }
  }
  // Sáv: előjeles távolság a fal egyenesétől és vetület a szakaszon belül.
  const ex = bx - ax;
  const ez = bz - az;
  const length = Math.hypot(ex, ez);
  if (length > 1e-9) {
    const nx = -ez / length;
    const nz = ex / length;
    const dist0 = (from.x - ax) * nx + (from.z - az) * nz;
    const distRate = dx * nx + dz * nz;
    const stripOk = linearRangeInterval(dist0, distRate, -radiusM, radiusM, stripOut);
    const proj0 = ((from.x - ax) * ex + (from.z - az) * ez) / length;
    const projRate = (dx * ex + dz * ez) / length;
    const alongOk = linearRangeInterval(proj0, projRate, 0, length, alongOut);
    if (stripOk && alongOk) {
      const candidate = Math.max(stripOut[0] as number, alongOut[0] as number, yLo);
      if (
        candidate <= Math.min(stripOut[1] as number, alongOut[1] as number, yHi) &&
        candidate < best
      ) {
        best = candidate;
      }
    }
  }
  return best === Infinity ? -1 : best;
}

/** Intervallum-kimenet újrahasznált pufferbe (allokáció nélkül). */
const intervalOut = new Float64Array(2);
const stripOut = new Float64Array(2);
const alongOut = new Float64Array(2);

/** |p0 + t*d| <= r intervalluma t-ben, [0, 1]-re vágva. */
function circleInterval(
  px: number,
  pz: number,
  dx: number,
  dz: number,
  radiusM: number,
  out: Float64Array,
): boolean {
  const a = dx * dx + dz * dz;
  const c = px * px + pz * pz - radiusM * radiusM;
  if (a < 1e-12) {
    if (c > 0) return false;
    out[0] = 0;
    out[1] = 1;
    return true;
  }
  const b = 2 * (px * dx + pz * dz);
  const discriminant = b * b - 4 * a * c;
  if (discriminant < 0) return false;
  const root = Math.sqrt(discriminant);
  const t0 = Math.max(0, (-b - root) / (2 * a));
  const t1 = Math.min(1, (-b + root) / (2 * a));
  if (t0 > t1) return false;
  out[0] = t0;
  out[1] = t1;
  return true;
}

/** lo <= v0 + t*rate <= hi intervalluma, [0, 1]-re vágva. */
function linearRangeInterval(
  v0: number,
  rate: number,
  lo: number,
  hi: number,
  out: Float64Array,
): boolean {
  if (Math.abs(rate) < 1e-12) {
    if (v0 < lo || v0 > hi) return false;
    out[0] = 0;
    out[1] = 1;
    return true;
  }
  let t0 = (lo - v0) / rate;
  let t1 = (hi - v0) / rate;
  if (t0 > t1) {
    const swap = t0;
    t0 = t1;
    t1 = swap;
  }
  const start = Math.max(0, t0);
  const end = Math.min(1, t1);
  if (start > end) return false;
  out[0] = start;
  out[1] = end;
  return true;
}
