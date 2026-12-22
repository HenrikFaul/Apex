/**
 * Talaj-lekerdezok a jarmufizikanak (W06 4.4, 4.8): a W05 TrackQuery
 * adaptere (project + surfaceAt + sweepWalls) es a manover-tesztpad
 * sik foldje. Mindketto allokaciomentes a lepesben; az adapter
 * munkaterulete elore lefoglalt (egy adapter egyidejuleg egy
 * jarmuhoz hasznalando, a lepesek sorban futnak).
 */

import type { TrackQuery } from '../track/query';
import type { Projection, SurfacePoint, WallHit } from '../track/types';
import { WallIndex } from '../track/walls';
import type { Boundary } from '../track/types';
import type { GroundQuery, GroundSample } from './types';

/** Vegtelen sik fold a manoverekhez; opcionals fal-polilinekkal. */
export class FlatGround implements GroundQuery {
  readonly heightM: number;
  readonly surfaceId: number;
  private readonly walls: WallIndex | null;
  private readonly fromScratch = { x: 0, y: 0, z: 0 };
  private readonly toScratch = { x: 0, y: 0, z: 0 };

  constructor(heightM = 0, surfaceId = 0, boundaries: readonly Boundary[] = []) {
    this.heightM = heightM;
    this.surfaceId = surfaceId;
    this.walls = boundaries.length > 0 ? new WallIndex(boundaries) : null;
  }

  sample(_xM: number, _yM: number, _zM: number, _hintSM: number, out: GroundSample): void {
    out.heightM = this.heightM;
    out.normalX = 0;
    out.normalY = 1;
    out.normalZ = 0;
    out.surfaceId = this.surfaceId;
    out.wetness = 0;
    out.sM = -1;
  }

  sweepWalls(
    fromXM: number,
    fromYM: number,
    fromZM: number,
    toXM: number,
    toYM: number,
    toZM: number,
    radiusM: number,
    out: WallHit,
  ): boolean {
    if (!this.walls) return false;
    this.fromScratch.x = fromXM;
    this.fromScratch.y = fromYM;
    this.fromScratch.z = fromZM;
    this.toScratch.x = toXM;
    this.toScratch.y = toYM;
    this.toScratch.z = toZM;
    return this.walls.sweep(this.fromScratch, this.toScratch, radiusM, out);
  }
}

/**
 * W05 palya adaptere: a vilagpoziciot a kozepvonalra vetiti (hinttel),
 * majd surfaceAt adja a magassagot, normalt es felulettipust, igy a
 * razoko es a doles termeszetesen hat a felfuggesztesre.
 */
export class TrackGround implements GroundQuery {
  private readonly query: TrackQuery;
  private readonly projection: Projection = { sM: 0, lateralM: 0, sampleIndex: 0, heightAboveM: 0 };
  private readonly surface: SurfacePoint = {
    heightM: 0,
    normalX: 0,
    normalY: 1,
    normalZ: 0,
    surfaceId: 0,
    wetness: 0,
  };
  private readonly posScratch = { x: 0, y: 0, z: 0 };
  private readonly fromScratch = { x: 0, y: 0, z: 0 };
  private readonly toScratch = { x: 0, y: 0, z: 0 };

  constructor(query: TrackQuery) {
    this.query = query;
  }

  sample(xM: number, yM: number, zM: number, hintSM: number, out: GroundSample): void {
    this.posScratch.x = xM;
    this.posScratch.y = yM;
    this.posScratch.z = zM;
    this.query.project(this.posScratch, hintSM, this.projection);
    this.query.surfaceAt(this.projection.sM, this.projection.lateralM, this.surface);
    out.heightM = this.surface.heightM;
    out.normalX = this.surface.normalX;
    out.normalY = this.surface.normalY;
    out.normalZ = this.surface.normalZ;
    out.surfaceId = this.surface.surfaceId;
    out.wetness = this.surface.wetness;
    out.sM = this.projection.sM;
  }

  sweepWalls(
    fromXM: number,
    fromYM: number,
    fromZM: number,
    toXM: number,
    toYM: number,
    toZM: number,
    radiusM: number,
    out: WallHit,
  ): boolean {
    this.fromScratch.x = fromXM;
    this.fromScratch.y = fromYM;
    this.fromScratch.z = fromZM;
    this.toScratch.x = toXM;
    this.toScratch.y = toYM;
    this.toScratch.z = toZM;
    return this.query.sweepWalls(this.fromScratch, this.toScratch, radiusM, out);
  }
}
