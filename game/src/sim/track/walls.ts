/**
 * Fal-polilinek es soprott utkozes (W05 4.4, T-W05-05).
 * A fal fuggoleges felulet: a teszt XZ sikban soprott kor-szakasz,
 * magassag-ellenorzessel. Terbeli index: 20 m-es racs; a szakaszok az
 * AABB-juk altal erintett cellakban szerepelnek, a lekerdezes a sopres
 * sugarral bovitetett AABB cellait nezi, igy nem maradhat ki talalat.
 * A lekerdezes allokaciomentes: belyeg-tomb szuri a duplikalt szakaszokat.
 */

import type { Boundary, Vec3, WallHit, WallType } from './types';

export const WALL_GRID_CELL_M = 20;

interface WallSegmentMeta {
  readonly boundaryId: string;
  readonly type: WallType;
  readonly restitution: number;
  readonly friction: number;
  readonly heightM: number;
}

export class WallIndex {
  readonly segmentCount: number;
  /** Szakaszonkent: ax, ay, az, bx, by, bz. */
  private readonly coords: Float64Array;
  private readonly meta: WallSegmentMeta[];
  private readonly grid = new Map<number, number[]>();
  private readonly stamp: Int32Array;
  private stampValue = 0;

  constructor(boundaries: readonly Boundary[]) {
    const coords: number[] = [];
    this.meta = [];
    for (const boundary of boundaries) {
      const pts = boundary.points;
      for (let i = 0; i + 1 < pts.length; i++) {
        const a = pts[i] as Vec3;
        const b = pts[i + 1] as Vec3;
        if (a.x === b.x && a.z === b.z) continue;
        coords.push(a.x, a.y, a.z, b.x, b.y, b.z);
        this.meta.push({
          boundaryId: boundary.id,
          type: boundary.type,
          restitution: boundary.restitution,
          friction: boundary.friction,
          heightM: boundary.heightM,
        });
      }
    }
    this.coords = Float64Array.from(coords);
    this.segmentCount = this.meta.length;
    this.stamp = new Int32Array(this.segmentCount);
    for (let i = 0; i < this.segmentCount; i++) this.insertSegment(i);
  }

  private cellKey(cx: number, cz: number): number {
    return (cx + 4096) * 16384 + (cz + 4096);
  }

  private insertSegment(index: number): void {
    const o = index * 6;
    const minX = Math.min(this.coords[o] as number, this.coords[o + 3] as number);
    const maxX = Math.max(this.coords[o] as number, this.coords[o + 3] as number);
    const minZ = Math.min(this.coords[o + 2] as number, this.coords[o + 5] as number);
    const maxZ = Math.max(this.coords[o + 2] as number, this.coords[o + 5] as number);
    const cx0 = Math.floor(minX / WALL_GRID_CELL_M);
    const cx1 = Math.floor(maxX / WALL_GRID_CELL_M);
    const cz0 = Math.floor(minZ / WALL_GRID_CELL_M);
    const cz1 = Math.floor(maxZ / WALL_GRID_CELL_M);
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        const key = this.cellKey(cx, cz);
        let cell = this.grid.get(key);
        if (!cell) {
          cell = [];
          this.grid.set(key, cell);
        }
        cell.push(index);
      }
    }
  }

  /**
   * Elso utkozes a from->to sopresben, radiusM sugaru korrel.
   * Igaz erteknel az out kitoltve; a fraction a sopres hanyada [0, 1].
   */
  sweep(from: Vec3, to: Vec3, radiusM: number, out: WallHit): boolean {
    if (this.segmentCount === 0) return false;
    this.stampValue += 1;
    if (this.stampValue >= 2147483647) {
      this.stamp.fill(0);
      this.stampValue = 1;
    }
    const minX = Math.min(from.x, to.x) - radiusM;
    const maxX = Math.max(from.x, to.x) + radiusM;
    const minZ = Math.min(from.z, to.z) - radiusM;
    const maxZ = Math.max(from.z, to.z) + radiusM;
    let bestFraction = Infinity;
    let bestSegment = -1;
    const cx0 = Math.floor(minX / WALL_GRID_CELL_M);
    const cx1 = Math.floor(maxX / WALL_GRID_CELL_M);
    const cz0 = Math.floor(minZ / WALL_GRID_CELL_M);
    const cz1 = Math.floor(maxZ / WALL_GRID_CELL_M);
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        const cell = this.grid.get(this.cellKey(cx, cz));
        if (!cell) continue;
        for (const index of cell) {
          if (this.stamp[index] === this.stampValue) continue;
          this.stamp[index] = this.stampValue;
          const fraction = this.sweepSegment(index, from, to, radiusM);
          if (fraction >= 0 && fraction < bestFraction) {
            bestFraction = fraction;
            bestSegment = index;
          }
        }
      }
    }
    if (bestSegment < 0) return false;
    this.fillHit(bestSegment, from, to, bestFraction, out);
    return true;
  }

  private fillHit(index: number, from: Vec3, to: Vec3, fraction: number, out: WallHit): void {
    const o = index * 6;
    const ax = this.coords[o] as number;
    const az = this.coords[o + 2] as number;
    const bx = this.coords[o + 3] as number;
    const bz = this.coords[o + 5] as number;
    const cx = from.x + (to.x - from.x) * fraction;
    const cy = from.y + (to.y - from.y) * fraction;
    const cz = from.z + (to.z - from.z) * fraction;
    const abx = bx - ax;
    const abz = bz - az;
    const lenSq = abx * abx + abz * abz;
    const t = lenSq > 0 ? clamp01(((cx - ax) * abx + (cz - az) * abz) / lenSq) : 0;
    const px = ax + abx * t;
    const pz = az + abz * t;
    let nx = cx - px;
    let nz = cz - pz;
    const nLen = Math.sqrt(nx * nx + nz * nz);
    if (nLen < 1e-9) {
      const inv = 1 / (Math.sqrt(lenSq) || 1);
      nx = -abz * inv;
      nz = abx * inv;
      if (nx * (from.x - px) + nz * (from.z - pz) < 0) {
        nx = -nx;
        nz = -nz;
      }
    } else {
      nx /= nLen;
      nz /= nLen;
    }
    const meta = this.meta[index] as WallSegmentMeta;
    out.fraction = fraction;
    out.pointX = px;
    out.pointY = cy;
    out.pointZ = pz;
    out.normalX = nx;
    out.normalY = 0;
    out.normalZ = nz;
    out.wallType = meta.type;
    out.restitution = meta.restitution;
    out.friction = meta.friction;
    out.boundaryId = meta.boundaryId;
    out.segmentIndex = index;
  }

  /** Legkorabbi t, ahol a mozgo kor erinti a szakaszt; -1, ha nincs. */
  private sweepSegment(index: number, from: Vec3, to: Vec3, radiusM: number): number {
    const o = index * 6;
    const ax = this.coords[o] as number;
    const ay = this.coords[o + 1] as number;
    const az = this.coords[o + 2] as number;
    const bx = this.coords[o + 3] as number;
    const by = this.coords[o + 4] as number;
    const bz = this.coords[o + 5] as number;
    const meta = this.meta[index] as WallSegmentMeta;
    const baseY = Math.min(ay, by);
    const topY = Math.max(ay, by) + meta.heightM;
    if (Math.max(from.y, to.y) < baseY - radiusM || Math.min(from.y, to.y) > topY + radiusM) {
      return -1;
    }
    const dx = to.x - from.x;
    const dz = to.z - from.z;
    if (segmentDistance(from.x, from.z, ax, az, bx, bz) <= radiusM) return 0;
    let best = -1;
    best = earliest(best, circleEntry(from.x, from.z, dx, dz, ax, az, radiusM));
    best = earliest(best, circleEntry(from.x, from.z, dx, dz, bx, bz, radiusM));
    best = earliest(best, stripEntry(from.x, from.z, dx, dz, ax, az, bx, bz, radiusM));
    if (best < 0) return -1;
    const cx = from.x + dx * best;
    const cz = from.z + dz * best;
    if (segmentDistance(cx, cz, ax, az, bx, bz) > radiusM + 1e-6) return -1;
    const cy = from.y + (to.y - from.y) * best;
    if (cy < baseY - radiusM || cy > topY + radiusM) return -1;
    return best;
  }
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function earliest(current: number, candidate: number): number {
  if (candidate < 0) return current;
  return current < 0 || candidate < current ? candidate : current;
}

export function segmentDistance(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const abx = bx - ax;
  const abz = bz - az;
  const lenSq = abx * abx + abz * abz;
  const t = lenSq > 0 ? clamp01(((px - ax) * abx + (pz - az) * abz) / lenSq) : 0;
  const dx = px - (ax + abx * t);
  const dz = pz - (az + abz * t);
  return Math.sqrt(dx * dx + dz * dz);
}

/** Mozgo pont belepesenek ideje egy vegpont koruli korbe. */
function circleEntry(
  px: number,
  pz: number,
  dx: number,
  dz: number,
  cx: number,
  cz: number,
  radiusM: number,
): number {
  const ox = px - cx;
  const oz = pz - cz;
  const a = dx * dx + dz * dz;
  if (a < 1e-12) return -1;
  const b = 2 * (ox * dx + oz * dz);
  const c = ox * ox + oz * oz - radiusM * radiusM;
  const disc = b * b - 4 * a * c;
  if (disc < 0) return -1;
  const t = (-b - Math.sqrt(disc)) / (2 * a);
  return t >= 0 && t <= 1 ? t : -1;
}

/** Belepes a szakasz vegtelen egyenese koruli savba, vetulettel ellenorizve. */
function stripEntry(
  px: number,
  pz: number,
  dx: number,
  dz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
  radiusM: number,
): number {
  const abx = bx - ax;
  const abz = bz - az;
  const len = Math.sqrt(abx * abx + abz * abz);
  if (len < 1e-12) return -1;
  const nx = -abz / len;
  const nz = abx / len;
  const dist0 = (px - ax) * nx + (pz - az) * nz;
  const rate = dx * nx + dz * nz;
  if (Math.abs(rate) < 1e-12) return -1;
  const target = dist0 > 0 ? radiusM : -radiusM;
  const t = (target - dist0) / rate;
  if (t < 0 || t > 1) return -1;
  const cx = px + dx * t;
  const cz = pz + dz * t;
  const along = ((cx - ax) * abx + (cz - az) * abz) / (len * len);
  return along >= 0 && along <= 1 ? t : -1;
}
