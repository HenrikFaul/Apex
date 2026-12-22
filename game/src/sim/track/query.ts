/**
 * Lekérdezo felulet a szimulacionak (W05 4.4). Minden hivas
 * determinisztikus es allokaciomentes: az eredmeny a hivo altal adott
 * kimeno objektumba ir. A project hintje az elozo s ertek; negativ
 * hint teljes keresest jelent (visszahelyezes). Keresztezodesnel a
 * 3D tavolsag (szintkulonbseg) es az ablakos folytonossag dont.
 */

import { BakedTrack, F, FIELD_COUNT, bakeTrack } from './bake';
import { SurfaceId, sInRange } from './types';
import type {
  Bounds,
  GateCrossing,
  Projection,
  SurfacePoint,
  TrackData,
  Vec3,
  WallHit,
} from './types';
import { WallIndex } from './walls';

const PROJECT_WINDOW_M = 30;

export class TrackQuery {
  readonly track: TrackData;
  readonly baked: BakedTrack;
  readonly walls: WallIndex;
  private readonly gateS: Float64Array;
  private readonly frameScratch = new Float64Array(12);

  constructor(track: TrackData, baked?: BakedTrack) {
    this.track = track;
    this.baked = baked ?? bakeTrack(track);
    this.walls = new WallIndex(track.boundaries);
    this.gateS = Float64Array.from(track.timing.gates.map((g) => g.sM));
  }

  get lengthM(): number {
    return this.baked.lengthM;
  }

  /** Elojelhelyes, korbefordulo elore-tavolsag fromS-tol toS-ig. */
  distanceAhead(fromS: number, toS: number): number {
    const length = this.lengthM;
    return (((toS - fromS) % length) + length) % length;
  }

  /**
   * Vilagpozicio vetitese a kozepvonalra. hintM >= 0 eseten az elozo
   * s koruli +-30 m ablakban keres, kulonben a teljes palyan.
   */
  project(pos: Vec3, hintM: number, out: Projection): void {
    const baked = this.baked;
    const count = baked.count;
    const data = baked.data;
    let bestIndex = 0;
    let bestDistSq = Infinity;
    if (hintM >= 0) {
      const center = Math.round(hintM / baked.stepM);
      const radius = Math.ceil(PROJECT_WINDOW_M / baked.stepM);
      // Durva lepes (3 minta), majd finomitas a legjobb korul: a tavolsag
      // az ablakban egyvolgyu, igy nem marad ki a minimum.
      let i = (((center - radius) % count) + count) % count;
      for (let k = -radius; k <= radius; k += 3) {
        const o = i * FIELD_COUNT;
        const dx = pos.x - (data[o] as number);
        const dy = pos.y - (data[o + 1] as number);
        const dz = pos.z - (data[o + 2] as number);
        const d = dx * dx + dy * dy + dz * dz;
        if (d < bestDistSq) {
          bestDistSq = d;
          bestIndex = i;
        }
        i += 3;
        if (i >= count) i -= count;
      }
      for (let k = -2; k <= 2; k++) {
        if (k === 0) continue;
        const j = (((bestIndex + k) % count) + count) % count;
        const o = j * FIELD_COUNT;
        const dx = pos.x - (data[o] as number);
        const dy = pos.y - (data[o + 1] as number);
        const dz = pos.z - (data[o + 2] as number);
        const d = dx * dx + dy * dy + dz * dz;
        if (d < bestDistSq) {
          bestDistSq = d;
          bestIndex = j;
        }
      }
    } else {
      for (let i = 0; i < count; i++) {
        const o = i * FIELD_COUNT;
        const dx = pos.x - (data[o] as number);
        const dy = pos.y - (data[o + 1] as number);
        const dz = pos.z - (data[o + 2] as number);
        const d = dx * dx + dy * dy + dz * dz;
        if (d < bestDistSq) {
          bestDistSq = d;
          bestIndex = i;
        }
      }
    }
    this.refineProjection(bestIndex, pos, out);
  }

  /**
   * Newton-finomitas a legkozelebbi mintabol: a meroleges talppontot
   * keressuk az interpolalt kozepvonalon, f(s) = (pos - C(s)) . T(s) = 0.
   */
  private refineProjection(index: number, pos: Vec3, out: Projection): void {
    const frame = this.frameScratch;
    let refinedS = index * this.baked.stepM;
    for (let iter = 0; iter < 3; iter++) {
      this.baked.frameAt(refinedS, frame, 6);
      let tx = frame[3] as number;
      let ty = frame[4] as number;
      let tz = frame[5] as number;
      const tLen = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1;
      tx /= tLen;
      ty /= tLen;
      tz /= tLen;
      const f =
        (pos.x - (frame[0] as number)) * tx +
        (pos.y - (frame[1] as number)) * ty +
        (pos.z - (frame[2] as number)) * tz;
      refinedS += f;
      if (Math.abs(f) < 1e-7) break;
    }
    const s = ((refinedS % this.lengthM) + this.lengthM) % this.lengthM;
    this.baked.frameAt(s, frame);
    const dx = pos.x - (frame[0] as number);
    const dy = pos.y - (frame[1] as number);
    const dz = pos.z - (frame[2] as number);
    out.sM = s;
    out.sampleIndex = index;
    out.lateralM =
      dx * (frame[6] as number) + dy * (frame[7] as number) + dz * (frame[8] as number);
    out.heightAboveM =
      dx * (frame[9] as number) + dy * (frame[10] as number) + dz * (frame[11] as number);
  }

  /** Kozepvonali pont + oldaltavolsag -> vilagpozicio (sutott keretbol). */
  positionAt(sM: number, lateralM: number, out: { x: number; y: number; z: number }): void {
    const frame = this.frameScratch;
    this.baked.frameAt(sM, frame);
    out.x = (frame[0] as number) + lateralM * (frame[6] as number);
    out.y = (frame[1] as number) + lateralM * (frame[7] as number);
    out.z = (frame[2] as number) + lateralM * (frame[8] as number);
  }

  boundsAt(sM: number, out: Bounds): void {
    out.leftM = this.baked.sampleField(sM, F.widthLeft);
    out.rightM = -this.baked.sampleField(sM, F.widthRight);
  }

  /**
   * Felület az adott (s, lateral) pontban: magassag a kozepvonal-
   * profilbol, a dolesbol es a razoko-profilbol; normal; felulettipus.
   */
  surfaceAt(sM: number, lateralM: number, out: SurfacePoint): void {
    const b = this.baked;
    const s = ((sM % this.lengthM) + this.lengthM) % this.lengthM;
    const widthLeft = b.sampleField(s, F.widthLeft);
    const widthRight = b.sampleField(s, F.widthRight);
    const frame = this.frameScratch;
    b.frameAt(s, frame);
    const leftY = frame[7] as number;
    let height = (frame[1] as number) + lateralM * leftY;
    let nx = frame[9] as number;
    let ny = frame[10] as number;
    let nz = frame[11] as number;
    this.surfaceIdAt(s, lateralM, widthLeft, widthRight, out);
    let surfaceId = out.surfaceId;
    const kerb = this.kerbHeightAt(s, lateralM, widthLeft, widthRight);
    if (kerb.heightM > 0 || kerb.inside) {
      height += kerb.heightM;
      surfaceId = SurfaceId.Kerb;
      const slope = kerb.slope;
      nx -= slope * (frame[6] as number);
      ny -= slope * leftY;
      nz -= slope * (frame[8] as number);
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      nx /= len;
      ny /= len;
      nz /= len;
    }
    out.heightM = height;
    out.normalX = nx;
    out.normalY = ny;
    out.normalZ = nz;
    out.surfaceId = surfaceId;
  }

  /** Felulettipus es nedvesseg zonakbol/kifutokbol; az out-ba ir. */
  private surfaceIdAt(
    s: number,
    lateralM: number,
    widthLeft: number,
    widthRight: number,
    out: SurfacePoint,
  ): void {
    out.surfaceId =
      lateralM >= -widthRight && lateralM <= widthLeft ? SurfaceId.Asphalt : SurfaceId.Grass;
    out.wetness = 0;
    for (const zone of this.track.surfaces) {
      const inZone =
        lateralM >= zone.lateralMinM &&
        lateralM <= zone.lateralMaxM &&
        sInRange(s, zone.sStartM, zone.sEndM, this.lengthM);
      if (inZone) {
        out.surfaceId = zone.surfaceId;
        out.wetness = zone.wetness ?? 0;
      }
    }
    this.runoffSurfaceAt(s, lateralM, widthLeft, widthRight, out);
  }

  private runoffSurfaceAt(
    s: number,
    lateralM: number,
    widthLeft: number,
    widthRight: number,
    out: SurfacePoint,
  ): void {
    for (const runoff of this.track.runoff) {
      const inRunoff =
        runoff.side === 'left'
          ? lateralM > widthLeft && lateralM <= widthLeft + runoff.extentM
          : lateralM < -widthRight && lateralM >= -widthRight - runoff.extentM;
      if (inRunoff && sInRange(s, runoff.sStartM, runoff.sEndM, this.lengthM)) {
        out.surfaceId = runoff.surfaceId;
      }
    }
  }

  /** Razoko-magassag es meredekseg; a razoko a palyaszelon kivul ul. */
  private kerbHeightAt(
    s: number,
    lateralM: number,
    widthLeft: number,
    widthRight: number,
  ): { heightM: number; slope: number; inside: boolean } {
    for (const kerb of this.track.kerbs) {
      if (!sInRange(s, kerb.sStartM, kerb.sEndM, this.lengthM)) continue;
      const start = kerb.side === 'left' ? widthLeft : -widthRight - kerb.widthM;
      const u = (lateralM - start) / kerb.widthM;
      if (u < 0 || u > 1) continue;
      const profile = kerbProfile(kerb.profile, u);
      const slopeSign = kerb.side === 'left' ? 1 : 1;
      return {
        heightM: profile.height * kerb.heightM,
        slope: (profile.derivative * kerb.heightM * slopeSign) / kerb.widthM,
        inside: true,
      };
    }
    return { heightM: 0, slope: 0, inside: false };
  }

  sweepWalls(from: Vec3, to: Vec3, radiusM: number, out: WallHit): boolean {
    return this.walls.sweep(from, to, radiusM, out);
  }

  /**
   * Atlepett kapuk prevS -> currS lepesben, irannyal es interpolalt
   * athaladasi hanyaddal. Felnyitott intervallum: elore (prev, curr],
   * hatra [curr, prev) — a vonalra erkezes szamit, az elindulas nem.
   * A visszaadott darabszam az out elso elemeit tolti ki.
   */
  gatesCrossed(prevS: number, currS: number, out: GateCrossing[]): number {
    const length = this.lengthM;
    let delta = this.distanceAhead(prevS, currS);
    if (delta > length / 2) delta -= length;
    if (delta === 0) return 0;
    let count = 0;
    for (let i = 0; i < this.gateS.length; i++) {
      const gateS = this.gateS[i] as number;
      const dist = delta > 0 ? this.distanceAhead(prevS, gateS) : this.distanceAhead(gateS, prevS);
      const travelled = Math.abs(delta);
      const crossed = delta > 0 ? dist > 0 && dist <= travelled : dist > 0 && dist <= travelled;
      if (!crossed || count >= out.length) continue;
      const entry = out[count] as GateCrossing;
      entry.gateIndex = i;
      entry.sM = gateS;
      entry.direction = delta > 0 ? 1 : -1;
      entry.fraction = dist / travelled;
      count += 1;
    }
    sortCrossings(out, count);
    return count;
  }
}

/** Razoko keresztprofil: height es derivative u in [0, 1] szerint. */
export function kerbProfile(
  profile: 'flat' | 'sausage' | 'step',
  u: number,
): { height: number; derivative: number } {
  if (profile === 'flat') {
    const ramp = 0.3;
    if (u < ramp) return { height: u / ramp, derivative: 1 / ramp };
    if (u > 1 - ramp) return { height: (1 - u) / ramp, derivative: -1 / ramp };
    return { height: 1, derivative: 0 };
  }
  if (profile === 'sausage') {
    const angle = Math.PI * u;
    return { height: Math.sin(angle), derivative: Math.PI * Math.cos(angle) };
  }
  return u < 0.5 ? { height: 1, derivative: 0 } : { height: 0.4, derivative: 0 };
}

function sortCrossings(out: GateCrossing[], count: number): void {
  for (let i = 1; i < count; i++) {
    const entry = out[i] as GateCrossing;
    let j = i - 1;
    while (j >= 0 && (out[j] as GateCrossing).fraction > entry.fraction) {
      out[j + 1] = out[j] as GateCrossing;
      j -= 1;
    }
    out[j + 1] = entry;
  }
}
