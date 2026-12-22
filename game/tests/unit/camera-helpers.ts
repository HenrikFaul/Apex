/**
 * Kamera-tesztek közös segédei (W08): szintetikus nézet és fal-építők.
 */

import {
  SAMPLE_CAR_ANCHORS,
  SAMPLE_CAR_HALF_EXTENTS,
  makeKeepOut,
  type CameraView,
  type Obb,
  type Vec3,
  type WallCollider,
} from '../../src/render/camera/index';

export interface ViewOverrides {
  readonly position?: Vec3;
  readonly headingRad?: number;
  readonly speedMps?: number;
  readonly velocityMps?: Vec3;
  readonly latAccMps2?: number;
  readonly longAccMps2?: number;
  readonly yawRateRadPs?: number;
  readonly jumped?: boolean;
  readonly shake01?: number;
}

export function quatFromHeading(headingRad: number): {
  x: number;
  y: number;
  z: number;
  w: number;
} {
  const half = -headingRad / 2;
  return { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) };
}

export function makeView(overrides: ViewOverrides = {}): CameraView {
  const headingRad = overrides.headingRad ?? 0;
  const position = overrides.position ?? { x: 0, y: 0.3, z: 0 };
  const orientation = quatFromHeading(headingRad);
  const speedMps = overrides.speedMps ?? 0;
  return {
    carPosition: position,
    carOrientation: orientation,
    carVelocityMps: overrides.velocityMps ?? {
      x: Math.sin(headingRad) * speedMps,
      y: 0,
      z: -Math.cos(headingRad) * speedMps,
    },
    latAccMps2: overrides.latAccMps2 ?? 0,
    longAccMps2: overrides.longAccMps2 ?? 0,
    yawRateRadPs: overrides.yawRateRadPs ?? 0,
    jumped: overrides.jumped ?? false,
    anchors: SAMPLE_CAR_ANCHORS,
    keepOut: makeKeepOut(
      position,
      orientation,
      SAMPLE_CAR_HALF_EXTENTS.z,
      SAMPLE_CAR_HALF_EXTENTS.x,
      SAMPLE_CAR_HALF_EXTENTS.y,
    ),
    shake01: overrides.shake01 ?? 0,
  };
}

/** Egyenes falszakasz két pont között, alap 0 magasságban. */
export function wall(ax: number, az: number, bx: number, bz: number, heightM = 1.2): WallCollider {
  return { ax, az, bx, bz, baseYM: 0, topYM: heightM };
}

/** Téglalap alakú zárt tér falai (középpont origó, félméretek). */
export function roomWalls(halfXM: number, halfZM: number, heightM = 3): WallCollider[] {
  return [
    wall(-halfXM, -halfZM, halfXM, -halfZM, heightM),
    wall(halfXM, -halfZM, halfXM, halfZM, heightM),
    wall(halfXM, halfZM, -halfXM, halfZM, heightM),
    wall(-halfXM, halfZM, -halfXM, -halfZM, heightM),
  ];
}

/** Másik autó doboza adott helyen/irányban. */
export function carObb(position: Vec3, headingRad = 0): Obb {
  return {
    center: position,
    orientation: quatFromHeading(headingRad),
    halfExtents: SAMPLE_CAR_HALF_EXTENTS,
  };
}
