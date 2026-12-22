/**
 * Utkozesek (W06 4.8): fal sopressel (W05 sweepWalls) impulzussal es
 * helyzetkorrekcioval; auto-auto forgatott dobozok szetvalaszto
 * tengely tesztjevel (XZ sikban), impulzussal az erintkezesi pontban.
 * Az utkozesben az energia nem no: a visszapattanas <= 1, a surlodasi
 * impulzus a csuszas megforditasahoz szukseges erteknel nem nagyobb.
 * Allokaciomentes: minden segedvektor a hivo scratch puffereben el.
 */

import { VehicleEvent } from './types';
import type { VehicleParams, VehicleState } from './types';

/** Vektor forgatasa kvaternioval; out[o..o+2]. */
export function rotateByQuat(
  qx: number,
  qy: number,
  qz: number,
  qw: number,
  vx: number,
  vy: number,
  vz: number,
  out: Float64Array,
  o: number,
): void {
  const tx = 2 * (qy * vz - qz * vy);
  const ty = 2 * (qz * vx - qx * vz);
  const tz = 2 * (qx * vy - qy * vx);
  out[o] = vx + qw * tx + (qy * tz - qz * ty);
  out[o + 1] = vy + qw * ty + (qz * tx - qx * tz);
  out[o + 2] = vz + qw * tz + (qx * ty - qy * tx);
}

/** Vektor forgatasa az inverz kvaternioval (vilag -> helyi). */
export function inverseRotateByQuat(
  qx: number,
  qy: number,
  qz: number,
  qw: number,
  vx: number,
  vy: number,
  vz: number,
  out: Float64Array,
  o: number,
): void {
  rotateByQuat(-qx, -qy, -qz, qw, vx, vy, vz, out, o);
}

/**
 * I^-1 * v vilagkeretben: helyi keretben diagonalis tehetetlenseg
 * (pitch = X, yaw = Y, roll = Z), oda-vissza forgatassal.
 */
export function applyInverseInertia(
  state: VehicleState,
  p: VehicleParams,
  vx: number,
  vy: number,
  vz: number,
  scratch: Float64Array,
  o: number,
): void {
  inverseRotateByQuat(state.quatX, state.quatY, state.quatZ, state.quatW, vx, vy, vz, scratch, o);
  scratch[o] = (scratch[o] as number) / p.inertiaPitchKgM2;
  scratch[o + 1] = (scratch[o + 1] as number) / p.inertiaYawKgM2;
  scratch[o + 2] = (scratch[o + 2] as number) / p.inertiaRollKgM2;
  const lx = scratch[o] as number;
  const ly = scratch[o + 1] as number;
  const lz = scratch[o + 2] as number;
  rotateByQuat(state.quatX, state.quatY, state.quatZ, state.quatW, lx, ly, lz, scratch, o);
}

/** Impulzus alkalmazasa erintkezesi pontban (r a tomegkozepponttol). */
export function applyImpulse(
  state: VehicleState,
  p: VehicleParams,
  rxM: number,
  ryM: number,
  rzM: number,
  jxNs: number,
  jyNs: number,
  jzNs: number,
  scratch: Float64Array,
): void {
  state.velXMps += jxNs / p.massKg;
  state.velYMps += jyNs / p.massKg;
  state.velZMps += jzNs / p.massKg;
  const tx = ryM * jzNs - rzM * jyNs;
  const ty = rzM * jxNs - rxM * jzNs;
  const tz = rxM * jyNs - ryM * jxNs;
  applyInverseInertia(state, p, tx, ty, tz, scratch, 0);
  state.angVelXRadPs += scratch[0] as number;
  state.angVelYRadPs += scratch[1] as number;
  state.angVelZRadPs += scratch[2] as number;
}

/**
 * Effektiv tomeg reciproka az n iranyban, r karon:
 * 1/m + n . ((I^-1 (r x n)) x r).
 */
export function impulseDenominator(
  state: VehicleState,
  p: VehicleParams,
  rxM: number,
  ryM: number,
  rzM: number,
  nx: number,
  ny: number,
  nz: number,
  scratch: Float64Array,
): number {
  const cx = ryM * nz - rzM * ny;
  const cy = rzM * nx - rxM * nz;
  const cz = rxM * ny - ryM * nx;
  applyInverseInertia(state, p, cx, cy, cz, scratch, 0);
  const ix = scratch[0] as number;
  const iy = scratch[1] as number;
  const iz = scratch[2] as number;
  const angular =
    nx * (iy * rzM - iz * ryM) + ny * (iz * rxM - ix * rzM) + nz * (ix * ryM - iy * rxM);
  return 1 / p.massKg + angular;
}

/**
 * Fal-utkozes valasza: impulzus visszapattanassal es surlodassal.
 * A normal a faltol a jarmu fele mutat. Visszaadja a normalis
 * impulzus nagysagat [N*s] (0, ha a jarmu tavolodik).
 */
export function wallImpulse(
  state: VehicleState,
  p: VehicleParams,
  contactXM: number,
  contactYM: number,
  contactZM: number,
  normalX: number,
  normalY: number,
  normalZ: number,
  restitution: number,
  friction: number,
  scratch: Float64Array,
): number {
  const rx = contactXM - state.posXM;
  const ry = contactYM - state.posYM;
  const rz = contactZM - state.posZM;
  const vpx = state.velXMps + (state.angVelYRadPs * rz - state.angVelZRadPs * ry);
  const vpy = state.velYMps + (state.angVelZRadPs * rx - state.angVelXRadPs * rz);
  const vpz = state.velZMps + (state.angVelXRadPs * ry - state.angVelYRadPs * rx);
  const vn = vpx * normalX + vpy * normalY + vpz * normalZ;
  if (vn >= 0) return 0;
  const denom = impulseDenominator(state, p, rx, ry, rz, normalX, normalY, normalZ, scratch);
  const jn = (-(1 + restitution) * vn) / denom;
  applyImpulse(state, p, rx, ry, rz, jn * normalX, jn * normalY, jn * normalZ, scratch);
  // Surlodas: az erintoiranyu csuszas csokkentese, legfeljebb mu * jn.
  const vtx = vpx - vn * normalX;
  const vty = vpy - vn * normalY;
  const vtz = vpz - vn * normalZ;
  const vtMag = Math.sqrt(vtx * vtx + vty * vty + vtz * vtz);
  if (vtMag > 1e-6 && friction > 0) {
    const tx = vtx / vtMag;
    const ty = vty / vtMag;
    const tz = vtz / vtMag;
    const denomT = impulseDenominator(state, p, rx, ry, rz, tx, ty, tz, scratch);
    const jt = Math.min(friction * jn, vtMag / denomT);
    applyImpulse(state, p, rx, ry, rz, -jt * tx, -jt * ty, -jt * tz, scratch);
  }
  state.events |= VehicleEvent.WallHit;
  state.lastImpactImpulseNs = jn;
  state.lastImpactSpeedMps = -vn;
  return jn;
}

interface ObbAxis {
  x: number;
  z: number;
}

function obbAxes(state: VehicleState, scratch: Float64Array, o: number): void {
  // Elore es jobb irany XZ vetulete, normalizalva.
  const { quatX: x, quatY: y, quatZ: z, quatW: w } = state;
  let fx = -2 * (x * z + w * y);
  let fz = -(1 - 2 * (x * x + y * y));
  let rx = 1 - 2 * (y * y + z * z);
  let rz = 2 * (x * z - w * y);
  const fl = Math.sqrt(fx * fx + fz * fz) || 1;
  const rl = Math.sqrt(rx * rx + rz * rz) || 1;
  fx /= fl;
  fz /= fl;
  rx /= rl;
  rz /= rl;
  scratch[o] = fx;
  scratch[o + 1] = fz;
  scratch[o + 2] = rx;
  scratch[o + 3] = rz;
}

function projectedRadius(p: VehicleParams, axes: Float64Array, o: number, axis: ObbAxis): number {
  const fDot = Math.abs((axes[o] as number) * axis.x + (axes[o + 1] as number) * axis.z);
  const rDot = Math.abs((axes[o + 2] as number) * axis.x + (axes[o + 3] as number) * axis.z);
  return p.collisionHalfLengthM * fDot + p.collisionHalfWidthM * rDot;
}

interface SatResult {
  overlap: number;
  normalX: number;
  normalZ: number;
}

const satResult: SatResult = { overlap: 0, normalX: 1, normalZ: 0 };

function satOverlap(
  a: VehicleState,
  pa: VehicleParams,
  b: VehicleState,
  pb: VehicleParams,
  scratch: Float64Array,
): boolean {
  obbAxes(a, scratch, 0);
  obbAxes(b, scratch, 4);
  const dx = b.posXM - a.posXM;
  const dz = b.posZM - a.posZM;
  let minOverlap = Infinity;
  let normalX = 1;
  let normalZ = 0;
  for (let i = 0; i < 4; i++) {
    const axis: ObbAxis = { x: scratch[i * 2] as number, z: scratch[i * 2 + 1] as number };
    const dist = Math.abs(dx * axis.x + dz * axis.z);
    const overlap =
      projectedRadius(pa, scratch, 0, axis) + projectedRadius(pb, scratch, 4, axis) - dist;
    if (overlap < 0) return false;
    if (overlap < minOverlap) {
      minOverlap = overlap;
      const sign = dx * axis.x + dz * axis.z >= 0 ? 1 : -1;
      normalX = axis.x * sign;
      normalZ = axis.z * sign;
    }
  }
  satResult.overlap = minOverlap;
  satResult.normalX = normalX;
  satResult.normalZ = normalZ;
  return true;
}

/**
 * Auto-auto utkozes: SAT az XZ sikban, impulzus + szetvalasztas.
 * Visszaadja a normalis impulzust [N*s], 0-t ha nincs erintkezes.
 */
export function collideVehicles(
  a: VehicleState,
  pa: VehicleParams,
  b: VehicleState,
  pb: VehicleParams,
  restitution: number,
  friction: number,
  scratch: Float64Array,
): number {
  if (!satOverlap(a, pa, b, pb, scratch)) return 0;
  const minOverlap = satResult.overlap;
  const normalX = satResult.normalX;
  const normalZ = satResult.normalZ;
  // Normal: a-tol b fele. Erintkezesi pont: a kozeppontok felezopontja.
  const contactX = (a.posXM + b.posXM) / 2;
  const contactY = (a.posYM + b.posYM) / 2;
  const contactZ = (a.posZM + b.posZM) / 2;
  const rax = contactX - a.posXM;
  const ray = contactY - a.posYM;
  const raz = contactZ - a.posZM;
  const rbx = contactX - b.posXM;
  const rby = contactY - b.posYM;
  const rbz = contactZ - b.posZM;
  const vax = a.velXMps + (a.angVelYRadPs * raz - a.angVelZRadPs * ray);
  const vaz = a.velZMps + (a.angVelXRadPs * ray - a.angVelYRadPs * raz);
  const vbx = b.velXMps + (b.angVelYRadPs * rbz - b.angVelZRadPs * rby);
  const vbz = b.velZMps + (b.angVelXRadPs * rby - b.angVelYRadPs * rbz);
  const relVn = (vbx - vax) * normalX + (vbz - vaz) * normalZ;
  let jn = 0;
  if (relVn < 0) {
    const denom =
      impulseDenominator(a, pa, rax, ray, raz, normalX, 0, normalZ, scratch) +
      impulseDenominator(b, pb, rbx, rby, rbz, normalX, 0, normalZ, scratch);
    jn = (-(1 + restitution) * relVn) / denom;
    applyImpulse(a, pa, rax, ray, raz, -jn * normalX, 0, -jn * normalZ, scratch);
    applyImpulse(b, pb, rbx, rby, rbz, jn * normalX, 0, jn * normalZ, scratch);
    applyCarFriction(
      a,
      pa,
      b,
      pb,
      rax,
      ray,
      raz,
      rbx,
      rby,
      rbz,
      normalX,
      normalZ,
      jn,
      friction,
      scratch,
    );
    recordCarHit(a, b, jn, -relVn);
  }
  separateVehicles(a, pa, b, pb, normalX, normalZ, minOverlap);
  return jn;
}

interface ObbAxis {
  x: number;
  z: number;
}

function separateVehicles(
  a: VehicleState,
  pa: VehicleParams,
  b: VehicleState,
  pb: VehicleParams,
  normalX: number,
  normalZ: number,
  minOverlap: number,
): void {
  // Szetvalasztas tomegaranyosan (stabilizalt: csak az atfedes 80%-a).
  const totalInvMass = 1 / pa.massKg + 1 / pb.massKg;
  const pushA = (minOverlap * 0.8 * (1 / pa.massKg)) / totalInvMass;
  const pushB = (minOverlap * 0.8 * (1 / pb.massKg)) / totalInvMass;
  a.posXM -= normalX * pushA;
  a.posZM -= normalZ * pushA;
  b.posXM += normalX * pushB;
  b.posZM += normalZ * pushB;
}

function recordCarHit(a: VehicleState, b: VehicleState, jn: number, impactSpeedMps: number): void {
  a.events |= VehicleEvent.CarHit;
  b.events |= VehicleEvent.CarHit;
  a.lastImpactImpulseNs = jn;
  b.lastImpactImpulseNs = jn;
  a.lastImpactSpeedMps = impactSpeedMps;
  b.lastImpactSpeedMps = impactSpeedMps;
}

function applyCarFriction(
  a: VehicleState,
  pa: VehicleParams,
  b: VehicleState,
  pb: VehicleParams,
  rax: number,
  ray: number,
  raz: number,
  rbx: number,
  rby: number,
  rbz: number,
  normalX: number,
  normalZ: number,
  jn: number,
  friction: number,
  scratch: Float64Array,
): void {
  if (friction <= 0) return;
  const vax = a.velXMps + (a.angVelYRadPs * raz - a.angVelZRadPs * ray);
  const vaz = a.velZMps + (a.angVelXRadPs * ray - a.angVelYRadPs * raz);
  const vbx = b.velXMps + (b.angVelYRadPs * rbz - b.angVelZRadPs * rby);
  const vbz = b.velZMps + (b.angVelXRadPs * rby - b.angVelYRadPs * rbz);
  const relVx = vbx - vax;
  const relVz = vbz - vaz;
  const relVn = relVx * normalX + relVz * normalZ;
  const tx = relVx - relVn * normalX;
  const tz = relVz - relVn * normalZ;
  const tMag = Math.sqrt(tx * tx + tz * tz);
  if (tMag < 1e-6) return;
  const ux = tx / tMag;
  const uz = tz / tMag;
  const denom =
    impulseDenominator(a, pa, rax, ray, raz, ux, 0, uz, scratch) +
    impulseDenominator(b, pb, rbx, rby, rbz, ux, 0, uz, scratch);
  const jt = Math.min(friction * jn, tMag / denom);
  applyImpulse(a, pa, rax, ray, raz, jt * ux, 0, jt * uz, scratch);
  applyImpulse(b, pb, rbx, rby, rbz, -jt * ux, 0, -jt * uz, scratch);
}
