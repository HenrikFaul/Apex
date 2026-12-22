/**
 * Zart, centripetal Catmull-Rom gorbe es ivhossz-tabla (W05 4.2).
 * A parameterezes csomokozzei a hurhossz negyzetgyokevel aranyosak
 * (alfa = 0,5), ez akadalyozza meg a hurkokat es a cuspidokat egyenetlen
 * kontrollpont-tavolsagnal. Szakaszonkent Hermite-alakra irjuk at:
 * a vegponti erintok a szomszedokbol szamolt veges differenciak.
 * Csak a sutes (build) hasznalja; a futasido a sutott mintasort olvassa.
 */

import type { ControlPoint } from './types';

export interface CurvePoint {
  x: number;
  y: number;
  z: number;
  /** Egysegnyi erinto. */
  tx: number;
  ty: number;
  tz: number;
  widthLeftM: number;
  widthRightM: number;
  bankRad: number;
}

const DEG_TO_RAD = Math.PI / 180;

export class CenterlineCurve {
  readonly controlCount: number;
  private readonly px: Float64Array;
  private readonly py: Float64Array;
  private readonly pz: Float64Array;
  private readonly mx: Float64Array;
  private readonly my: Float64Array;
  private readonly mz: Float64Array;
  private readonly dt: Float64Array;
  private readonly widthLeft: Float64Array;
  private readonly widthRight: Float64Array;
  private readonly bankRad: Float64Array;
  /** Ivhossz-tabla: minden szakasz suru mintai osszegzett hosszal. */
  private readonly tableS: Float64Array;
  private readonly tableSeg: Int32Array;
  private readonly tableU: Float64Array;
  readonly lengthM: number;

  constructor(points: readonly ControlPoint[]) {
    const n = points.length;
    if (n < 4) throw new Error('CenterlineCurve: legalabb 4 kontrollpont kell.');
    this.controlCount = n;
    this.px = new Float64Array(n);
    this.py = new Float64Array(n);
    this.pz = new Float64Array(n);
    this.widthLeft = new Float64Array(n);
    this.widthRight = new Float64Array(n);
    this.bankRad = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const p = points[i] as ControlPoint;
      this.px[i] = p.x;
      this.py[i] = p.y;
      this.pz[i] = p.z;
      this.widthLeft[i] = p.widthLeftM;
      this.widthRight[i] = p.widthRightM;
      this.bankRad[i] = p.bankDeg * DEG_TO_RAD;
    }
    this.dt = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const dx = (this.px[j] as number) - (this.px[i] as number);
      const dy = (this.py[j] as number) - (this.py[i] as number);
      const dz = (this.pz[j] as number) - (this.pz[i] as number);
      this.dt[i] = Math.max(1e-6, Math.sqrt(Math.sqrt(dx * dx + dy * dy + dz * dz)));
    }
    this.mx = new Float64Array(n);
    this.my = new Float64Array(n);
    this.mz = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const prev = (i + n - 1) % n;
      const next = (i + 1) % n;
      const span = (this.dt[prev] as number) + (this.dt[i] as number);
      this.mx[i] = ((this.px[next] as number) - (this.px[prev] as number)) / span;
      this.my[i] = ((this.py[next] as number) - (this.py[prev] as number)) / span;
      this.mz[i] = ((this.pz[next] as number) - (this.pz[prev] as number)) / span;
    }
    const table = this.buildArcTable();
    this.tableS = table.s;
    this.tableSeg = table.seg;
    this.tableU = table.u;
    this.lengthM = table.s[table.s.length - 1] as number;
  }

  /** Pozicio es erinto egy szakaszon, u in [0, 1]. */
  evaluateSegment(seg: number, u: number, out: CurvePoint): void {
    const n = this.controlCount;
    const i = ((seg % n) + n) % n;
    const j = (i + 1) % n;
    const dt = this.dt[i] as number;
    const u2 = u * u;
    const u3 = u2 * u;
    const h00 = 2 * u3 - 3 * u2 + 1;
    const h10 = u3 - 2 * u2 + u;
    const h01 = -2 * u3 + 3 * u2;
    const h11 = u3 - u2;
    const d00 = 6 * u2 - 6 * u;
    const d10 = 3 * u2 - 4 * u + 1;
    const d01 = -6 * u2 + 6 * u;
    const d11 = 3 * u2 - 2 * u;
    out.x = this.blend(this.px, this.mx, i, j, dt, h00, h10, h01, h11);
    out.y = this.blend(this.py, this.my, i, j, dt, h00, h10, h01, h11);
    out.z = this.blend(this.pz, this.mz, i, j, dt, h00, h10, h01, h11);
    let tx = this.blend(this.px, this.mx, i, j, dt, d00, d10, d01, d11) / dt;
    let ty = this.blend(this.py, this.my, i, j, dt, d00, d10, d01, d11) / dt;
    let tz = this.blend(this.pz, this.mz, i, j, dt, d00, d10, d01, d11) / dt;
    const len = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1;
    tx /= len;
    ty /= len;
    tz /= len;
    out.tx = tx;
    out.ty = ty;
    out.tz = tz;
    const w = u * u * (3 - 2 * u);
    out.widthLeftM = lerp(this.widthLeft[i] as number, this.widthLeft[j] as number, w);
    out.widthRightM = lerp(this.widthRight[i] as number, this.widthRight[j] as number, w);
    out.bankRad = lerp(this.bankRad[i] as number, this.bankRad[j] as number, w);
  }

  private blend(
    p: Float64Array,
    m: Float64Array,
    i: number,
    j: number,
    dt: number,
    h00: number,
    h10: number,
    h01: number,
    h11: number,
  ): number {
    return (
      h00 * (p[i] as number) +
      h10 * dt * (m[i] as number) +
      h01 * (p[j] as number) +
      h11 * dt * (m[j] as number)
    );
  }

  private buildArcTable(): { s: Float64Array; seg: Int32Array; u: Float64Array } {
    const sList: number[] = [0];
    const segList: number[] = [0];
    const uList: number[] = [0];
    const point: CurvePoint = blankPoint();
    let prevX = 0;
    let prevY = 0;
    let prevZ = 0;
    let total = 0;
    let first = true;
    for (let seg = 0; seg < this.controlCount; seg++) {
      const chord = this.chordLength(seg);
      const steps = Math.max(16, Math.ceil(chord / 1.5));
      for (let k = seg === 0 ? 0 : 1; k <= steps; k++) {
        const u = k / steps;
        this.evaluateSegment(seg, u, point);
        if (!first) {
          const dx = point.x - prevX;
          const dy = point.y - prevY;
          const dz = point.z - prevZ;
          total += Math.sqrt(dx * dx + dy * dy + dz * dz);
          sList.push(total);
          segList.push(seg);
          uList.push(u);
        }
        first = false;
        prevX = point.x;
        prevY = point.y;
        prevZ = point.z;
      }
    }
    return {
      s: Float64Array.from(sList),
      seg: Int32Array.from(segList),
      u: Float64Array.from(uList),
    };
  }

  private chordLength(seg: number): number {
    const j = (seg + 1) % this.controlCount;
    const dx = (this.px[j] as number) - (this.px[seg] as number);
    const dy = (this.py[j] as number) - (this.py[seg] as number);
    const dz = (this.pz[j] as number) - (this.pz[seg] as number);
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  /** Ivhossz szerinti kiertekeles: binaris kereses + linearis interpolacio. */
  evaluateAtS(sM: number, out: CurvePoint): void {
    const length = this.lengthM;
    const s = ((sM % length) + length) % length;
    let lo = 0;
    let hi = this.tableS.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if ((this.tableS[mid] as number) < s) lo = mid + 1;
      else hi = mid;
    }
    const idx = Math.max(1, lo);
    const s0 = this.tableS[idx - 1] as number;
    const s1 = this.tableS[idx] as number;
    const frac = s1 > s0 ? (s - s0) / (s1 - s0) : 0;
    const seg0 = this.tableSeg[idx - 1] as number;
    const seg1 = this.tableSeg[idx] as number;
    if (seg0 === seg1) {
      const u0 = this.tableU[idx - 1] as number;
      const u1 = this.tableU[idx] as number;
      this.evaluateSegment(seg0, u0 + (u1 - u0) * frac, out);
    } else {
      this.evaluateSegment(seg1, (this.tableU[idx] as number) * frac, out);
    }
  }
}

export function blankPoint(): CurvePoint {
  return { x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: -1, widthLeftM: 0, widthRightM: 0, bankRad: 0 };
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
