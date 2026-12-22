/**
 * Palyaadat-tipusok (W05 4.1 es 12.1). Minden hossz meterben, szog fokban
 * az adatfajlban (bankDeg), radianban a sutott mintasorban (bankRad).
 * Koordinata: Y felfele, jobbkezes rendszer. Az oldaltavolsag (lateralM)
 * elojele: pozitiv = bal oldal (a haladasi iranyhoz kepest), negativ = jobb.
 * A celvonal s = 0, az s a haladas iranyaban novekszik, korbefordul.
 */

import type { Vec3 } from '../../core/math';

export type { Vec3 };

/** Felulettipusok numerikus azonositoi (data/surfaces.json kulcsai). */
export const SurfaceId = {
  Asphalt: 0,
  Kerb: 1,
  Grass: 2,
  Gravel: 3,
  Concrete: 4,
  Paint: 5,
} as const;
export type SurfaceIdValue = (typeof SurfaceId)[keyof typeof SurfaceId];

export interface TrackMeta {
  readonly schemaVersion: 1;
  readonly id: string;
  /** Jatekos fele latszo, fiktiv nev (DEF-039: valodi palyanev tilos). */
  readonly displayName: string;
  /** Belso megjegyzes az ihleto helyszinrol; a jatekos nem latja. */
  readonly inspirationNote?: string;
  readonly direction: 'clockwise' | 'counterclockwise';
  readonly nominalLengthM: number;
}

export interface ControlPoint {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly widthLeftM: number;
  readonly widthRightM: number;
  /** Doles: pozitiv, ha a bal oldal magasabb. */
  readonly bankDeg: number;
}

export interface SurfaceZone {
  readonly sStartM: number;
  readonly sEndM: number;
  readonly lateralMinM: number;
  readonly lateralMaxM: number;
  readonly surfaceId: number;
  readonly wetness?: number;
}

export interface KerbSection {
  readonly sStartM: number;
  readonly sEndM: number;
  readonly side: 'left' | 'right';
  readonly profile: 'flat' | 'sausage' | 'step';
  readonly widthM: number;
  readonly heightM: number;
}

export type WallType = 'guardrail' | 'concrete' | 'tire' | 'fence';

export interface BoundaryOpening {
  readonly sStartM: number;
  readonly sEndM: number;
  readonly purpose: 'pit-entry' | 'pit-exit' | 'marshal';
}

export interface Boundary {
  readonly id: string;
  readonly side: 'left' | 'right' | 'island';
  readonly type: WallType;
  readonly restitution: number;
  readonly friction: number;
  readonly heightM: number;
  /** Polilin csucsai vilagkoordinataban; zart polilinnal az utolso = elso. */
  readonly points: readonly Vec3[];
  readonly openings?: readonly BoundaryOpening[];
}

export interface RunoffZone {
  readonly sStartM: number;
  readonly sEndM: number;
  readonly side: 'left' | 'right';
  readonly extentM: number;
  readonly surfaceId: number;
}

export interface PitBox {
  readonly sM: number;
  readonly lateralM: number;
}

export interface PitLane {
  readonly entrySM: number;
  readonly exitSM: number;
  readonly side: 'left' | 'right';
  readonly speedLimitMps: number;
  readonly boxes: readonly PitBox[];
}

export interface GridSlot {
  readonly sM: number;
  readonly lateralM: number;
  readonly headingOffsetDeg: number;
}

export interface TimingGate {
  readonly sM: number;
  readonly kind: 'start-finish' | 'sector' | 'checkpoint';
}

export interface Timing {
  readonly gates: readonly TimingGate[];
  readonly sectorBoundariesSM: readonly number[];
}

export interface RacingLineData {
  readonly generatorVersion: string;
  readonly sampleStepM: number;
  readonly lateralOffsetsM: readonly number[];
  readonly speedProfilesMps: Readonly<Record<string, readonly number[]>>;
}

export interface TrackCamera {
  readonly id: string;
  readonly position: Vec3;
  readonly lookAtSM: number;
}

export interface OccupancySpec {
  /** Biztonsagi sav a kifuto szelen tul, legalabb 2,0 m (W05 4.1). */
  readonly safetyMarginM: number;
}

export interface Crossing {
  readonly id: string;
  readonly sRangeAM: readonly [number, number];
  readonly sRangeBM: readonly [number, number];
  readonly levelDifferenceM: number;
}

export interface TrackData {
  readonly meta: TrackMeta;
  readonly centerline: {
    readonly interpolation: 'centripetal-catmull-rom';
    readonly closed: true;
    readonly controlPoints: readonly ControlPoint[];
  };
  readonly surfaces: readonly SurfaceZone[];
  readonly kerbs: readonly KerbSection[];
  readonly boundaries: readonly Boundary[];
  readonly runoff: readonly RunoffZone[];
  readonly pitLane?: PitLane;
  readonly grid: readonly GridSlot[];
  readonly timing: Timing;
  readonly racingLine?: RacingLineData;
  readonly cameras: readonly TrackCamera[];
  readonly occupancy: OccupancySpec;
  readonly crossings: readonly Crossing[];
}

/** Egy sutott minta (W05 12.1). A tarolas SoA, ez csak nezet-tipus. */
export interface TrackSample {
  readonly sM: number;
  readonly pos: Vec3;
  readonly tangent: Vec3;
  readonly normal: Vec3;
  readonly binormal: Vec3;
  readonly curvaturePerM: number;
  readonly widthLeftM: number;
  readonly widthRightM: number;
  readonly bankRad: number;
}

/** Kimeno parameterek: a hivo allokalja ujrahasznalhato objektumkent. */
export interface Projection {
  sM: number;
  lateralM: number;
  sampleIndex: number;
  heightAboveM: number;
}

export interface SurfacePoint {
  heightM: number;
  normalX: number;
  normalY: number;
  normalZ: number;
  surfaceId: number;
  wetness: number;
}

export interface Bounds {
  leftM: number;
  rightM: number;
}

export interface WallHit {
  fraction: number;
  pointX: number;
  pointY: number;
  pointZ: number;
  normalX: number;
  normalY: number;
  normalZ: number;
  wallType: WallType;
  restitution: number;
  friction: number;
  boundaryId: string;
  segmentIndex: number;
}

export interface GateCrossing {
  gateIndex: number;
  sM: number;
  direction: 1 | -1;
  fraction: number;
}

export interface ValidationIssue {
  readonly rule: string;
  readonly trackId: string;
  readonly sM: number | null;
  readonly message: string;
  readonly measured: number | null;
  readonly expected: string;
}

/** s tartomany-tagsag korbefordulassal: [start, end) a haladas szerint. */
export function sInRange(sM: number, startM: number, endM: number, lengthM: number): boolean {
  const norm = (v: number): number => ((v % lengthM) + lengthM) % lengthM;
  const s = norm(sM);
  const a = norm(startM);
  const b = norm(endM);
  if (a === b) return false;
  return a < b ? s >= a && s < b : s >= a || s < b;
}
