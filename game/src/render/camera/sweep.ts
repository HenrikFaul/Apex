/**
 * Gömb-söprés és távolság-lekérdezés a kamera ütközéskezeléséhez
 * (W08 4.3, T-W08-03).
 *
 * Ütközők: pályafalak és korlátok (függőleges felület W05 proxykból),
 * környezeti proxyk (AABB, rácsos térbeli indexszel), a többi autó
 * határoló doboza (dinamikus OBB, képkockánként frissítve).
 *
 * A söprés konzervatív: a falnál kétdimenziós kapszula + magasság-sáv,
 * dobozoknál sugárral növelt doboz — találatot sosem hagy ki, legfeljebb
 * a sarkoknál jelez egy hajszállal korábban. A pontos távolságot a
 * `clearanceAt` adja; a tartalék-stratégia minden jelölt helyet ezzel
 * ellenőriz, így az invariáns (≥ 0,30 m) a közelítésektől függetlenül
 * garantált. A lekérdezések allokáció nélkül futnak (bélyeg-tömb szűri
 * a rács duplikátumait, mint a W05 fal-indexében).
 */

import type { Boundary } from '../../sim/track/types';
import {
  aabbClearance,
  obbClearance,
  sweepAabb,
  sweepObb,
  sweepWall,
  wallClearance,
} from './sweep-geometry';
import type { Obb, Vec3 } from './types';

export {
  aabbClearance,
  obbClearance,
  obbToLocal,
  pointInObb,
  sweepAabb,
  sweepWall,
  wallClearance,
} from './sweep-geometry';

/** Függőleges falfelület: XZ szakasz, alap- és tetőmagassággal. */
export interface WallCollider {
  readonly ax: number;
  readonly az: number;
  readonly bx: number;
  readonly bz: number;
  readonly baseYM: number;
  readonly topYM: number;
}

/** Környezeti proxy: tengelyigazított doboz. */
export interface AabbCollider {
  readonly min: Vec3;
  readonly max: Vec3;
}

export interface SweepHit {
  /** A söprés hányada [0, 1], ahol a gömb először érint. */
  fraction: number;
}

export function blankSweepHit(): SweepHit {
  return { fraction: 1 };
}

/** W05 határ-polilinek -> fal-ütközők (a kompozíciós gyökér hívja). */
export function wallsFromBoundaries(boundaries: readonly Boundary[]): WallCollider[] {
  const walls: WallCollider[] = [];
  for (const boundary of boundaries) {
    const pts = boundary.points;
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i] as Vec3;
      const b = pts[i + 1] as Vec3;
      if (a.x === b.x && a.z === b.z) continue;
      const baseYM = Math.min(a.y, b.y);
      walls.push({
        ax: a.x,
        az: a.z,
        bx: b.x,
        bz: b.z,
        baseYM,
        topYM: baseYM + boundary.heightM,
      });
    }
  }
  return walls;
}

const KIND_WALL = 0;
const KIND_AABB = 1;
/** Statikus ütközőnként 6 koordináta: falnál ax,az,bx,bz,baseY,topY. */
const STRIDE = 6;

export interface CollisionWorldOptions {
  readonly cellSizeM?: number;
  /** Hamis értékkel nyers erős referencia (teszt-összevetéshez). */
  readonly useGrid?: boolean;
}

export class CameraCollisionWorld {
  readonly staticCount: number;
  /** Legutóbbi lekérdezésben vizsgált statikus proxyk száma (W08 4.9: ≤ 30). */
  lastExaminedStatic = 0;
  lastExaminedDynamic = 0;

  private readonly kinds: Uint8Array;
  private readonly coords: Float64Array;
  private readonly cellSizeM: number;
  private readonly useGrid: boolean;
  private readonly grid = new Map<number, number[]>();
  private readonly stamp: Int32Array;
  private stampValue = 0;
  private dynamicObbs: readonly Obb[] = [];

  constructor(
    walls: readonly WallCollider[],
    boxes: readonly AabbCollider[],
    options: CollisionWorldOptions = {},
  ) {
    this.cellSizeM = options.cellSizeM ?? 10;
    this.useGrid = options.useGrid ?? true;
    this.staticCount = walls.length + boxes.length;
    this.kinds = new Uint8Array(this.staticCount);
    this.coords = new Float64Array(this.staticCount * STRIDE);
    this.stamp = new Int32Array(this.staticCount);
    let index = 0;
    for (const wall of walls) {
      this.kinds[index] = KIND_WALL;
      this.coords.set(
        [wall.ax, wall.az, wall.bx, wall.bz, wall.baseYM, wall.topYM],
        index * STRIDE,
      );
      index++;
    }
    for (const box of boxes) {
      this.kinds[index] = KIND_AABB;
      this.coords.set(
        [box.min.x, box.min.y, box.min.z, box.max.x, box.max.y, box.max.z],
        index * STRIDE,
      );
      index++;
    }
    if (this.useGrid) {
      for (let i = 0; i < this.staticCount; i++) this.insertIntoGrid(i);
    }
  }

  /** Dinamikus dobozok (többi autó): a hívó tulajdonában, helyben frissül. */
  setDynamicObbs(obbs: readonly Obb[]): void {
    this.dynamicObbs = obbs;
  }

  get dynamicCount(): number {
    return this.dynamicObbs.length;
  }

  private cellKey(cx: number, cz: number): number {
    return (cx + 8192) * 32768 + (cz + 8192);
  }

  private staticAabb(index: number, out: Float64Array): void {
    const o = index * STRIDE;
    if (this.kinds[index] === KIND_WALL) {
      out[0] = Math.min(this.coords[o] as number, this.coords[o + 2] as number);
      out[1] = Math.min(this.coords[o + 1] as number, this.coords[o + 3] as number);
      out[2] = Math.max(this.coords[o] as number, this.coords[o + 2] as number);
      out[3] = Math.max(this.coords[o + 1] as number, this.coords[o + 3] as number);
    } else {
      out[0] = this.coords[o] as number;
      out[1] = this.coords[o + 2] as number;
      out[2] = this.coords[o + 3] as number;
      out[3] = this.coords[o + 5] as number;
    }
  }

  private readonly scratchAabb = new Float64Array(4);

  private insertIntoGrid(index: number): void {
    this.staticAabb(index, this.scratchAabb);
    const cx0 = Math.floor((this.scratchAabb[0] as number) / this.cellSizeM);
    const cz0 = Math.floor((this.scratchAabb[1] as number) / this.cellSizeM);
    const cx1 = Math.floor((this.scratchAabb[2] as number) / this.cellSizeM);
    const cz1 = Math.floor((this.scratchAabb[3] as number) / this.cellSizeM);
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
   * Jelöltek bejárása az XZ téglalap által érintett cellákból.
   * A visszahívás hamis értéke leállítja a bejárást.
   */
  private forEachCandidate(
    minX: number,
    minZ: number,
    maxX: number,
    maxZ: number,
    visit: (index: number) => boolean,
  ): number {
    let examined = 0;
    if (!this.useGrid) {
      for (let i = 0; i < this.staticCount; i++) {
        examined++;
        if (!visit(i)) break;
      }
      return examined;
    }
    this.stampValue++;
    if (this.stampValue >= 2147483647) {
      this.stamp.fill(0);
      this.stampValue = 1;
    }
    const cx0 = Math.floor(minX / this.cellSizeM);
    const cz0 = Math.floor(minZ / this.cellSizeM);
    const cx1 = Math.floor(maxX / this.cellSizeM);
    const cz1 = Math.floor(maxZ / this.cellSizeM);
    outer: for (let cx = cx0; cx <= cx1; cx++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        const cell = this.grid.get(this.cellKey(cx, cz));
        if (!cell) continue;
        for (const index of cell) {
          if (this.stamp[index] === this.stampValue) continue;
          this.stamp[index] = this.stampValue;
          examined++;
          if (!visit(index)) break outer;
        }
      }
    }
    return examined;
  }

  /**
   * Gömb-söprés `from` -> `to` szakaszon `radiusM` sugárral.
   * Igaz esetén az `out.fraction` a legkorábbi érintés helye.
   */
  sweepSphere(from: Vec3, to: Vec3, radiusM: number, out: SweepHit): boolean {
    let best = Infinity;
    const minX = Math.min(from.x, to.x) - radiusM;
    const maxX = Math.max(from.x, to.x) + radiusM;
    const minZ = Math.min(from.z, to.z) - radiusM;
    const maxZ = Math.max(from.z, to.z) + radiusM;
    this.lastExaminedStatic = this.forEachCandidate(minX, minZ, maxX, maxZ, (index) => {
      const fraction = this.sweepStatic(index, from, to, radiusM);
      if (fraction >= 0 && fraction < best) best = fraction;
      return best > 0;
    });
    this.lastExaminedDynamic = this.dynamicObbs.length;
    for (const obb of this.dynamicObbs) {
      const fraction = sweepObb(obb, from, to, radiusM);
      if (fraction >= 0 && fraction < best) best = fraction;
    }
    if (best === Infinity) return false;
    out.fraction = best;
    return true;
  }

  private readonly scratchHit: SweepHit = { fraction: 1 };

  /** Szabad-e a szakasz a megadott sugárral (söprés találat nélkül). */
  segmentClear(from: Vec3, to: Vec3, radiusM: number): boolean {
    return !this.sweepSphere(from, to, radiusM, this.scratchHit);
  }

  /**
   * Pont pontos távolsága a legközelebbi opak ütközőtől [m].
   * Doboz belsejében negatív (a legközelebbi lap távolsága negatív
   * előjellel). `capM` fölött a visszaadott érték `capM` (a lekérdezés
   * csak addig pontos; az invariánshoz 0,30 m a lényeg).
   */
  clearanceAt(point: Vec3, capM = 2): number {
    let best = capM;
    this.lastExaminedStatic = this.forEachCandidate(
      point.x - capM,
      point.z - capM,
      point.x + capM,
      point.z + capM,
      (index) => {
        const distance = this.clearanceStatic(index, point);
        if (distance < best) best = distance;
        return best > -capM;
      },
    );
    this.lastExaminedDynamic = this.dynamicObbs.length;
    for (const obb of this.dynamicObbs) {
      const distance = obbClearance(obb, point);
      if (distance < best) best = distance;
    }
    return best;
  }

  private sweepStatic(index: number, from: Vec3, to: Vec3, radiusM: number): number {
    const o = index * STRIDE;
    const c = this.coords;
    if (this.kinds[index] === KIND_WALL) {
      return sweepWall(
        c[o] as number,
        c[o + 1] as number,
        c[o + 2] as number,
        c[o + 3] as number,
        c[o + 4] as number,
        c[o + 5] as number,
        from,
        to,
        radiusM,
      );
    }
    return sweepAabb(
      (c[o] as number) - radiusM,
      (c[o + 1] as number) - radiusM,
      (c[o + 2] as number) - radiusM,
      (c[o + 3] as number) + radiusM,
      (c[o + 4] as number) + radiusM,
      (c[o + 5] as number) + radiusM,
      from,
      to,
    );
  }

  private clearanceStatic(index: number, point: Vec3): number {
    const o = index * STRIDE;
    const c = this.coords;
    if (this.kinds[index] === KIND_WALL) {
      return wallClearance(
        c[o] as number,
        c[o + 1] as number,
        c[o + 2] as number,
        c[o + 3] as number,
        c[o + 4] as number,
        c[o + 5] as number,
        point,
      );
    }
    return aabbClearance(
      c[o] as number,
      c[o + 1] as number,
      c[o + 2] as number,
      c[o + 3] as number,
      c[o + 4] as number,
      c[o + 5] as number,
      point,
    );
  }
}
