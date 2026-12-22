/**
 * Kameraérzet mérése (W08-G3, T-W08-10): lemaradás állandó
 * sebességnél, iránykövetés időállandója, rugó túllövése. A mérések
 * a valódi állványt futtatják szintetikus nézetekkel, megjelenítő
 * nélkül; az eredmény a bizonyítékba kerül, a küszöböket teszt őrzi.
 * A tulaj szubjektív ellenőrzéséhez útmutató: evidence/W08/.
 */

import { CriticalSpring3, smoothstep01, wrapAngleRad } from './motion';
import { ChaseRig } from './rigs';
import { SAMPLE_CAR_ANCHORS, SAMPLE_CAR_HALF_EXTENTS, type CameraSettings } from './settings';
import { CameraCollisionWorld } from './sweep';
import { blankCameraPose, makeKeepOut, type CameraView } from './types';

export interface CameraFeelMeasurements {
  /** Lemaradás állandó sebességnél [m]: pozitív = a kamera hátrébb van. */
  readonly lagAtConstantSpeedM: number;
  /** Iránykövetés időállandója [ms] (63%-os pont lépésválaszból). */
  readonly headingTauMs: number;
  /** Rugó lépésválaszának túllövése [%]. */
  readonly springOvershootPct: number;
  /** Rugó beállási ideje 2%-os sávba [ms]. */
  readonly springSettleMs: number;
}

function syntheticView(carX: number, headingRad: number, speedMps: number): CameraView {
  const half = -headingRad / 2;
  const orientation = { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) };
  const position = { x: carX, y: 0.3, z: 0 };
  return {
    carPosition: position,
    carOrientation: orientation,
    carVelocityMps: {
      x: Math.sin(headingRad) * speedMps,
      y: 0,
      z: -Math.cos(headingRad) * speedMps,
    },
    latAccMps2: 0,
    longAccMps2: 0,
    yawRateRadPs: 0,
    jumped: false,
    anchors: SAMPLE_CAR_ANCHORS,
    keepOut: makeKeepOut(
      position,
      orientation,
      SAMPLE_CAR_HALF_EXTENTS.z,
      SAMPLE_CAR_HALF_EXTENTS.x,
      SAMPLE_CAR_HALF_EXTENTS.y,
    ),
    shake01: 0,
  };
}

/** Lemaradás: 30 m/s állandó sebesség, egyenes, üres tér. */
export function measureLagAtConstantSpeedM(settings: CameraSettings): number {
  const world = new CameraCollisionWorld([], []);
  const rig = new ChaseRig(settings, world);
  const pose = blankCameraPose();
  const speedMps = 30;
  const dtSec = 1 / 60;
  let carX = 0;
  rig.reset(syntheticView(0, Math.PI / 2, speedMps));
  for (let frame = 0; frame < 600; frame++) {
    carX += speedMps * dtSec;
    rig.update(syntheticView(carX, Math.PI / 2, speedMps), dtSec, { lookBack01: 0 }, pose);
  }
  const preset = settings.chasePresets[settings.chasePreset];
  const speed01 = smoothstep01(speedMps, 0, settings.speedReferenceMps);
  const desiredDistanceM =
    preset.distanceAtRestM + (preset.distanceAtSpeedM - preset.distanceAtRestM) * speed01;
  // Irány +X: a kamera az autó mögött, kisebb x-nél van.
  const behindM = carX - pose.position.x;
  return behindM - desiredDistanceM;
}

/** Irány-időállandó: az autó iránya lépésben fordul, a követett irány 63%-a. */
export function measureHeadingTauMs(settings: CameraSettings): number {
  const world = new CameraCollisionWorld([], []);
  const rig = new ChaseRig(settings, world);
  const pose = blankCameraPose();
  const dtSec = 1 / 960;
  rig.reset(syntheticView(0, 0, 0));
  const stepRad = 0.5;
  const thresholdRad = stepRad * (1 - Math.exp(-1));
  let previousRad = 0;
  for (let frame = 1; frame <= 960; frame++) {
    rig.update(syntheticView(0, stepRad, 0), dtSec, { lookBack01: 0 }, pose);
    const currentRad = Math.abs(wrapAngleRad(rig.followedHeadingRad));
    if (currentRad >= thresholdRad) {
      // Lineáris interpoláció a keresztezési időre (kvantálás ellen).
      const span = currentRad - previousRad;
      const fraction = span > 0 ? (thresholdRad - previousRad) / span : 0;
      return (frame - 1 + fraction) * dtSec * 1000;
    }
    previousRad = currentRad;
  }
  return Infinity;
}

/** Rugó lépésválasza: túllövés és beállási idő. */
export function measureSpringResponse(settings: CameraSettings): {
  overshootPct: number;
  settleMs: number;
} {
  const spring = new CriticalSpring3(settings.springOmegaRadPs);
  spring.reset({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 });
  const target = { x: 1, y: 0, z: 0 };
  const zeroVelocity = { x: 0, y: 0, z: 0 };
  const dtSec = 1 / 240;
  let peak = 0;
  let settleMs = Infinity;
  for (let frame = 1; frame <= 240 * 3; frame++) {
    spring.step(target, zeroVelocity, dtSec);
    peak = Math.max(peak, spring.position.x);
    if (settleMs === Infinity && Math.abs(spring.position.x - 1) <= 0.02) {
      settleMs = frame * dtSec * 1000;
    }
  }
  return { overshootPct: Math.max(0, (peak - 1) * 100), settleMs };
}

export function measureCameraFeel(settings: CameraSettings): CameraFeelMeasurements {
  const spring = measureSpringResponse(settings);
  return {
    lagAtConstantSpeedM: measureLagAtConstantSpeedM(settings),
    headingTauMs: measureHeadingTauMs(settings),
    springOvershootPct: spring.overshootPct,
    springSettleMs: spring.settleMs,
  };
}
