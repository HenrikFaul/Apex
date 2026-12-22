/**
 * Kamera-validátorok (W08 4.4 és 4.8): belső horgony és szélvédő-kúp,
 * pályakamerák adatmodellje. Ezek offline/tesztoldali ellenőrzések —
 * a W04 asset-validátor és a W05 zóna-validátor hívja őket; a futásidő
 * nem fizet értük.
 */

import type { TrackCamera } from '../../sim/track/types';
import { aabbClearance, sweepAabb, type AabbCollider, type CameraCollisionWorld } from './sweep';
import type { Vec3 } from './types';

/** Saját autó geometria-doboza az autó helyi keretében. */
export interface InteriorBox {
  readonly id: string;
  readonly centerLocal: Vec3;
  readonly halfExtents: Vec3;
  /**
   * Bejelentett belső elem (műszerfal, kormány, glória): a szélvédő-
   * kúpban szerepelhet, minden más saját geometria tilos ott.
   */
  readonly declaredInterior: boolean;
}

export interface CockpitValidationIssue {
  readonly rule: 'anchor-clearance' | 'windshield-cone';
  readonly boxId: string;
  readonly message: string;
  readonly measuredM: number | null;
}

/** Szélvédő-kúp határai (W08 4.4): vízszintesen ±20°, függőlegesen -5°…+12°. */
export const WINDSHIELD_CONE = {
  yawHalfDeg: 20,
  pitchMinDeg: -5,
  pitchMaxDeg: 12,
  /** A horgony legkisebb távolsága a belső felületektől [m]. */
  anchorClearanceM: 0.15,
  /** Sugárhossz a kúp-ellenőrzéshez [m]. */
  rayLengthM: 3,
} as const;

/**
 * Belső horgony ellenőrzése: a horgony legalább 0,15 m-re van minden
 * belső felülettől, és a szélvédő-kúp szabad a saját autó
 * geometriájától a bejelentett belső elemek kivételével. Ez zárja ki
 * a legacy hibát, ahol a belső nézet a karosszéria-héjban ült és a
 * kilátást vágósík adta (DEF-001).
 */
export function validateCockpitAnchor(
  anchorLocal: Vec3,
  boxes: readonly InteriorBox[],
): CockpitValidationIssue[] {
  const issues: CockpitValidationIssue[] = [];
  for (const box of boxes) {
    const clearanceM = aabbClearance(
      box.centerLocal.x - box.halfExtents.x,
      box.centerLocal.y - box.halfExtents.y,
      box.centerLocal.z - box.halfExtents.z,
      box.centerLocal.x + box.halfExtents.x,
      box.centerLocal.y + box.halfExtents.y,
      box.centerLocal.z + box.halfExtents.z,
      anchorLocal,
    );
    if (clearanceM < WINDSHIELD_CONE.anchorClearanceM) {
      issues.push({
        rule: 'anchor-clearance',
        boxId: box.id,
        message:
          `Cam_Cockpit távolsága a(z) ${box.id} felülettől ${clearanceM.toFixed(3)} m ` +
          `< ${WINDSHIELD_CONE.anchorClearanceM} m`,
        measuredM: clearanceM,
      });
    }
  }
  // Kúp-sugarak rácsban: yaw -20°…+20°, pitch -5°…+12°.
  const yawSteps = 9;
  const pitchSteps = 5;
  for (let yi = 0; yi < yawSteps; yi++) {
    const yawRad =
      ((-WINDSHIELD_CONE.yawHalfDeg + (2 * WINDSHIELD_CONE.yawHalfDeg * yi) / (yawSteps - 1)) *
        Math.PI) /
      180;
    for (let pi = 0; pi < pitchSteps; pi++) {
      const pitchRad =
        ((WINDSHIELD_CONE.pitchMinDeg +
          ((WINDSHIELD_CONE.pitchMaxDeg - WINDSHIELD_CONE.pitchMinDeg) * pi) / (pitchSteps - 1)) *
          Math.PI) /
        180;
      const dirX = Math.sin(yawRad) * Math.cos(pitchRad);
      const dirY = Math.sin(pitchRad);
      const dirZ = -Math.cos(yawRad) * Math.cos(pitchRad);
      const end: Vec3 = {
        x: anchorLocal.x + dirX * WINDSHIELD_CONE.rayLengthM,
        y: anchorLocal.y + dirY * WINDSHIELD_CONE.rayLengthM,
        z: anchorLocal.z + dirZ * WINDSHIELD_CONE.rayLengthM,
      };
      for (const box of boxes) {
        if (box.declaredInterior) continue;
        const hit = sweepAabb(
          box.centerLocal.x - box.halfExtents.x,
          box.centerLocal.y - box.halfExtents.y,
          box.centerLocal.z - box.halfExtents.z,
          box.centerLocal.x + box.halfExtents.x,
          box.centerLocal.y + box.halfExtents.y,
          box.centerLocal.z + box.halfExtents.z,
          anchorLocal,
          end,
        );
        if (hit >= 0) {
          issues.push({
            rule: 'windshield-cone',
            boxId: box.id,
            message:
              `A szélvédő-kúp sugara (yaw ${((yawRad * 180) / Math.PI).toFixed(0)}°, ` +
              `pitch ${((pitchRad * 180) / Math.PI).toFixed(0)}°) eltalálja: ${box.id}`,
            measuredM: hit * WINDSHIELD_CONE.rayLengthM,
          });
        }
      }
    }
  }
  return issues;
}

/** Mintaautó egyszerű belseje (W08 4.5); a hős-autóké a W14. */
export const SAMPLE_INTERIOR_BOXES: readonly InteriorBox[] = [
  {
    id: 'dashboard',
    centerLocal: { x: 0, y: 0.45, z: -0.85 },
    halfExtents: { x: 0.7, y: 0.25, z: 0.3 },
    declaredInterior: true,
  },
  {
    id: 'steering-wheel',
    centerLocal: { x: -0.35, y: 0.55, z: -0.55 },
    halfExtents: { x: 0.18, y: 0.18, z: 0.05 },
    declaredInterior: true,
  },
  {
    id: 'roof',
    centerLocal: { x: 0, y: 1.25, z: 0.3 },
    halfExtents: { x: 0.75, y: 0.08, z: 0.9 },
    declaredInterior: false,
  },
  {
    id: 'a-pillar-left',
    centerLocal: { x: -0.78, y: 0.85, z: -0.7 },
    halfExtents: { x: 0.05, y: 0.45, z: 0.08 },
    declaredInterior: false,
  },
  {
    id: 'a-pillar-right',
    centerLocal: { x: 0.78, y: 0.85, z: -0.7 },
    halfExtents: { x: 0.05, y: 0.45, z: 0.08 },
    declaredInterior: false,
  },
  {
    id: 'hood-panel',
    centerLocal: { x: 0, y: 0.35, z: -1.8 },
    halfExtents: { x: 0.85, y: 0.12, z: 0.7 },
    declaredInterior: false,
  },
];

/**
 * Pályakamera adatmodellje (W08 4.8): helyzet, követési mód,
 * látószög-tartomány. A rendezőt a W20 írja meg egyetlen
 * megoldásként (DEF-043: két párhuzamos rendező tilos).
 */
export type TrackCameraFollowMode = 'static' | 'pan' | 'follow';

export interface TrackCameraDef {
  readonly id: string;
  readonly position: Vec3;
  /** Nézési célpont világkoordinátában (a pályaadat s-értékéből feloldva). */
  readonly lookAt: Vec3;
  readonly followMode: TrackCameraFollowMode;
  readonly fovMinDeg: number;
  readonly fovMaxDeg: number;
}

/**
 * Adapter a W05 pályaadat `cameras` blokkjából: a `lookAtSM` ívhossz-
 * értéket a hívó oldja fel világpontra a pálya-mintákból.
 */
export function trackCameraDefFromData(
  camera: TrackCamera,
  resolveLookAt: (sM: number) => Vec3,
  followMode: TrackCameraFollowMode = 'pan',
  fovMinDeg = 25,
  fovMaxDeg = 55,
): TrackCameraDef {
  return {
    id: camera.id,
    position: camera.position,
    lookAt: resolveLookAt(camera.lookAtSM),
    followMode,
    fovMinDeg,
    fovMaxDeg,
  };
}

export interface TrackCameraIssue {
  readonly cameraId: string;
  readonly rule: 'fov-range' | 'occupied-zone' | 'clearance' | 'line-of-sight';
  readonly message: string;
}

/**
 * Pályakamera-validátor: a kamera a foglalt zónán kívül van, legalább
 * 0,30 m-re minden ütközőtől, a rálátás szabad, a látószög-tartomány
 * értelmes (W08 4.8).
 */
export function validateTrackCameras(
  cameras: readonly TrackCameraDef[],
  world: CameraCollisionWorld,
  occupiedZones: readonly AabbCollider[],
): TrackCameraIssue[] {
  const issues: TrackCameraIssue[] = [];
  for (const camera of cameras) {
    if (
      !(camera.fovMinDeg >= 15) ||
      !(camera.fovMaxDeg <= 90) ||
      camera.fovMinDeg > camera.fovMaxDeg
    ) {
      issues.push({
        cameraId: camera.id,
        rule: 'fov-range',
        message: `Érvénytelen látószög-tartomány: ${camera.fovMinDeg}–${camera.fovMaxDeg}°`,
      });
    }
    for (const zone of occupiedZones) {
      const clearanceM = aabbClearance(
        zone.min.x,
        zone.min.y,
        zone.min.z,
        zone.max.x,
        zone.max.y,
        zone.max.z,
        camera.position,
      );
      if (clearanceM <= 0) {
        issues.push({
          cameraId: camera.id,
          rule: 'occupied-zone',
          message: 'A pályakamera foglalt zónában van',
        });
        break;
      }
    }
    const clearanceM = world.clearanceAt(camera.position);
    if (clearanceM < 0.3) {
      issues.push({
        cameraId: camera.id,
        rule: 'clearance',
        message: `Távolság a legközelebbi ütközőtől ${clearanceM.toFixed(3)} m < 0,30 m`,
      });
    }
    if (!world.segmentClear(camera.position, camera.lookAt, 0.05)) {
      issues.push({
        cameraId: camera.id,
        rule: 'line-of-sight',
        message: 'A rálátás nem szabad (fal/proxy takarja a célpontot)',
      });
    }
  }
  return issues;
}
