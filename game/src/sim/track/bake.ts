/**
 * Sutott mintasor 1,0 m-es ivhossz-lepessel (W05 4.1, 4.2).
 * Keretek: csavarodas-minimalizalt (parallel transport) keretek,
 * zarodasi korrekcioval: a kor vegen felhalmozodott csavarodast az
 * erinto koruli, s-sel aranyos forgatassal osztjuk szet, igy a kezdo
 * es zaro keret egyezik. A doles (bank) ezutan forgatja a keretet.
 * Tarolas SoA Float64Array-ben: 17 mezo/minta, 5 km ~ 680 KB (< 5 MB).
 */

import { CenterlineCurve, blankPoint } from './curve';
import type { TrackData, TrackSample } from './types';

export const SAMPLE_STEP_M = 1.0;

/** Mezoindexek a SoA taroloban. */
export const F = {
  posX: 0,
  posY: 1,
  posZ: 2,
  tanX: 3,
  tanY: 4,
  tanZ: 5,
  leftX: 6,
  leftY: 7,
  leftZ: 8,
  upX: 9,
  upY: 10,
  upZ: 11,
  curvature: 12,
  widthLeft: 13,
  widthRight: 14,
  bank: 15,
  grade: 16,
} as const;
export const FIELD_COUNT = 17;

export class BakedTrack {
  readonly lengthM: number;
  readonly count: number;
  readonly stepM: number;
  readonly data: Float64Array;

  constructor(lengthM: number, count: number, data: Float64Array) {
    this.lengthM = lengthM;
    this.count = count;
    this.stepM = lengthM / count;
    this.data = data;
  }

  get memoryBytes(): number {
    return this.data.byteLength;
  }

  at(index: number, field: number): number {
    const i = ((index % this.count) + this.count) % this.count;
    return this.data[i * FIELD_COUNT + field] as number;
  }

  /** Interpolalt mezoertek tetszoleges s-hez (korbefordulassal). */
  sampleField(sM: number, field: number): number {
    const wrapped =
      sM >= 0 && sM < this.lengthM ? sM : ((sM % this.lengthM) + this.lengthM) % this.lengthM;
    const pos = wrapped / this.stepM;
    const base = Math.floor(pos);
    const i0 = base % this.count;
    const i1 = i0 + 1 === this.count ? 0 : i0 + 1;
    const frac = pos - base;
    const a = this.data[i0 * FIELD_COUNT + field] as number;
    return a + ((this.data[i1 * FIELD_COUNT + field] as number) - a) * frac;
  }

  /**
   * Interpolalt keret egy menetben: out[0..11] = pos, tangent, left, up.
   * A forro lekerdezesek ezt hasznaljak mezonkenti sampleField helyett.
   */
  frameAt(sM: number, out: Float64Array, fieldCount = 12): void {
    const wrapped =
      sM >= 0 && sM < this.lengthM ? sM : ((sM % this.lengthM) + this.lengthM) % this.lengthM;
    const pos = wrapped / this.stepM;
    const base = Math.floor(pos);
    const i0 = base % this.count;
    const i1 = i0 + 1 === this.count ? 0 : i0 + 1;
    const frac = pos - base;
    const o0 = i0 * FIELD_COUNT;
    const o1 = i1 * FIELD_COUNT;
    for (let f = 0; f < fieldCount; f++) {
      const a = this.data[o0 + f] as number;
      out[f] = a + ((this.data[o1 + f] as number) - a) * frac;
    }
  }

  sample(index: number): TrackSample {
    const i = ((index % this.count) + this.count) % this.count;
    const d = this.data;
    const o = i * FIELD_COUNT;
    return {
      sM: i * this.stepM,
      pos: { x: d[o + F.posX] as number, y: d[o + F.posY] as number, z: d[o + F.posZ] as number },
      tangent: {
        x: d[o + F.tanX] as number,
        y: d[o + F.tanY] as number,
        z: d[o + F.tanZ] as number,
      },
      normal: {
        x: d[o + F.leftX] as number,
        y: d[o + F.leftY] as number,
        z: d[o + F.leftZ] as number,
      },
      binormal: { x: d[o + F.upX] as number, y: d[o + F.upY] as number, z: d[o + F.upZ] as number },
      curvaturePerM: d[o + F.curvature] as number,
      widthLeftM: d[o + F.widthLeft] as number,
      widthRightM: d[o + F.widthRight] as number,
      bankRad: d[o + F.bank] as number,
    };
  }
}

function initialLeft(tx: number, ty: number, tz: number, out: Float64Array): void {
  // left = up x tangent; fuggoleges erintonal tartalek tengely.
  let lx = 1 * tz - 0 * ty;
  let ly = 0 * tx - 0 * tz;
  let lz = 0 * ty - 1 * tx;
  let len = Math.sqrt(lx * lx + ly * ly + lz * lz);
  if (len < 1e-6) {
    lx = 0 * tz - 0 * ty;
    ly = 0 * tx - 1 * tz;
    lz = 1 * ty - 0 * tx;
    len = Math.sqrt(lx * lx + ly * ly + lz * lz) || 1;
  }
  out[0] = lx / len;
  out[1] = ly / len;
  out[2] = lz / len;
}

/** Parallel transport: az elozo left vektort az uj erinto sikjara vetitjuk. */
function transport(
  prev: Float64Array,
  tx: number,
  ty: number,
  tz: number,
  out: Float64Array,
): void {
  const dot = (prev[0] as number) * tx + (prev[1] as number) * ty + (prev[2] as number) * tz;
  let lx = (prev[0] as number) - dot * tx;
  let ly = (prev[1] as number) - dot * ty;
  let lz = (prev[2] as number) - dot * tz;
  const len = Math.sqrt(lx * lx + ly * ly + lz * lz);
  if (len < 1e-9) {
    initialLeft(tx, ty, tz, out);
    return;
  }
  lx /= len;
  ly /= len;
  lz /= len;
  out[0] = lx;
  out[1] = ly;
  out[2] = lz;
}

export function bakeTrack(track: TrackData): BakedTrack {
  const curve = new CenterlineCurve(track.centerline.controlPoints);
  const count = Math.max(16, Math.round(curve.lengthM / SAMPLE_STEP_M));
  const step = curve.lengthM / count;
  const data = new Float64Array(count * FIELD_COUNT);
  const point = blankPoint();
  for (let i = 0; i < count; i++) {
    curve.evaluateAtS(i * step, point);
    const o = i * FIELD_COUNT;
    data[o + F.posX] = point.x;
    data[o + F.posY] = point.y;
    data[o + F.posZ] = point.z;
    data[o + F.tanX] = point.tx;
    data[o + F.tanY] = point.ty;
    data[o + F.tanZ] = point.tz;
    data[o + F.widthLeft] = point.widthLeftM;
    data[o + F.widthRight] = point.widthRightM;
    data[o + F.bank] = point.bankRad;
  }
  bakeFrames(data, count);
  bakeCurvatureAndGrade(data, count, step);
  return new BakedTrack(curve.lengthM, count, data);
}

function bakeFrames(data: Float64Array, count: number): void {
  const lefts = new Float64Array(count * 3);
  const prev = new Float64Array(3);
  const cur = new Float64Array(3);
  initialLeft(data[F.tanX] as number, data[F.tanY] as number, data[F.tanZ] as number, prev);
  lefts[0] = prev[0] as number;
  lefts[1] = prev[1] as number;
  lefts[2] = prev[2] as number;
  for (let i = 1; i < count; i++) {
    const o = i * FIELD_COUNT;
    transport(
      prev,
      data[o + F.tanX] as number,
      data[o + F.tanY] as number,
      data[o + F.tanZ] as number,
      cur,
    );
    lefts[i * 3] = cur[0] as number;
    lefts[i * 3 + 1] = cur[1] as number;
    lefts[i * 3 + 2] = cur[2] as number;
    prev[0] = cur[0] as number;
    prev[1] = cur[1] as number;
    prev[2] = cur[2] as number;
  }
  // Zarodasi korrekcio: egy lepessel tovabb transzportalva a kezdetre,
  // a szogelteres a felhalmozodott csavarodas; s-aranyosan visszaosztjuk.
  transport(prev, data[F.tanX] as number, data[F.tanY] as number, data[F.tanZ] as number, cur);
  const startLeft = [lefts[0] as number, lefts[1] as number, lefts[2] as number];
  const tx = data[F.tanX] as number;
  const ty = data[F.tanY] as number;
  const tz = data[F.tanZ] as number;
  const crossX =
    (startLeft[1] as number) * (cur[2] as number) - (startLeft[2] as number) * (cur[1] as number);
  const crossY =
    (startLeft[2] as number) * (cur[0] as number) - (startLeft[0] as number) * (cur[2] as number);
  const crossZ =
    (startLeft[0] as number) * (cur[1] as number) - (startLeft[1] as number) * (cur[0] as number);
  const sin = crossX * tx + crossY * ty + crossZ * tz;
  const cos =
    (startLeft[0] as number) * (cur[0] as number) +
    (startLeft[1] as number) * (cur[1] as number) +
    (startLeft[2] as number) * (cur[2] as number);
  const twist = Math.atan2(sin, cos);
  for (let i = 0; i < count; i++) {
    writeFrame(data, lefts, i, count, twist);
  }
}

function writeFrame(
  data: Float64Array,
  lefts: Float64Array,
  i: number,
  count: number,
  twist: number,
): void {
  const o = i * FIELD_COUNT;
  const tx = data[o + F.tanX] as number;
  const ty = data[o + F.tanY] as number;
  const tz = data[o + F.tanZ] as number;
  let lx = lefts[i * 3] as number;
  let ly = lefts[i * 3 + 1] as number;
  let lz = lefts[i * 3 + 2] as number;
  // up = tangent x left
  let ux = ty * lz - tz * ly;
  let uy = tz * lx - tx * lz;
  let uz = tx * ly - ty * lx;
  const correction = (-twist * i) / count + (data[o + F.bank] as number);
  const c = Math.cos(correction);
  const s = Math.sin(correction);
  const nlx = lx * c + ux * s;
  const nly = ly * c + uy * s;
  const nlz = lz * c + uz * s;
  const nux = ux * c - lx * s;
  const nuy = uy * c - ly * s;
  const nuz = uz * c - lz * s;
  lx = nlx;
  ly = nly;
  lz = nlz;
  ux = nux;
  uy = nuy;
  uz = nuz;
  data[o + F.leftX] = lx;
  data[o + F.leftY] = ly;
  data[o + F.leftZ] = lz;
  data[o + F.upX] = ux;
  data[o + F.upY] = uy;
  data[o + F.upZ] = uz;
}

function bakeCurvatureAndGrade(data: Float64Array, count: number, step: number): void {
  for (let i = 0; i < count; i++) {
    const prev = ((i + count - 1) % count) * FIELD_COUNT;
    const next = ((i + 1) % count) * FIELD_COUNT;
    const o = i * FIELD_COUNT;
    const ptx = data[prev + F.tanX] as number;
    const pty = data[prev + F.tanY] as number;
    const ptz = data[prev + F.tanZ] as number;
    const ntx = data[next + F.tanX] as number;
    const nty = data[next + F.tanY] as number;
    const ntz = data[next + F.tanZ] as number;
    const cx = pty * ntz - ptz * nty;
    const cy = ptz * ntx - ptx * ntz;
    const cz = ptx * nty - pty * ntx;
    const sin =
      cx * (data[o + F.upX] as number) +
      cy * (data[o + F.upY] as number) +
      cz * (data[o + F.upZ] as number);
    const cos = ptx * ntx + pty * nty + ptz * ntz;
    data[o + F.curvature] = Math.atan2(sin, cos) / (2 * step);
    const dy = (data[next + F.posY] as number) - (data[prev + F.posY] as number);
    const dx = (data[next + F.posX] as number) - (data[prev + F.posX] as number);
    const dz = (data[next + F.posZ] as number) - (data[prev + F.posZ] as number);
    const horizontal = Math.sqrt(dx * dx + dz * dz);
    data[o + F.grade] = horizontal > 1e-9 ? dy / horizontal : 0;
  }
}
