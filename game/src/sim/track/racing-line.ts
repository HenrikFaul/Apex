/**
 * Idealis iv es sebessegprofil v0 (W05 4.8). Offline generalas:
 * az iv a minimalis gorbuletre torekszik iterativ simitassal a
 * palyaszélessegen belul (biztonsagi tavolsaggal a szelektol), a
 * sebessegprofil a gorbuletbol es a jarmuosztaly tapadasi/fekezesi
 * adataibol elore-hatra menettel keszul: a fekezes visszafele korlatoz.
 */

import { BakedTrack, F } from './bake';

export interface VehicleClassLimits {
  readonly maxSpeedMps: number;
  readonly maxLateralAccelMps2: number;
  readonly maxBrakeDecelMps2: number;
  readonly maxAccelMps2: number;
}

export interface RacingLineResult {
  readonly sampleStepM: number;
  readonly lateralOffsetsM: Float64Array;
  readonly curvaturePerM: Float64Array;
  readonly speedMps: Float64Array;
}

const EDGE_MARGIN_M = 1.6;

/**
 * Minimalis gorbuletu iv: a pontokat ismetelten a szomszedok kozeppontja
 * fele mozgatjuk (vilagkoordinataban), majd vissza vetitjuk oldaltavolsagga
 * es a megengedett savba szoritjuk. Zart hurkon fut.
 */
export function generateRacingLine(
  baked: BakedTrack,
  limits: VehicleClassLimits,
  iterations = 600,
): RacingLineResult {
  const count = baked.count;
  const offsets = new Float64Array(count);
  const minOffset = new Float64Array(count);
  const maxOffset = new Float64Array(count);
  for (let i = 0; i < count; i++) {
    minOffset[i] = -(baked.at(i, F.widthRight) - EDGE_MARGIN_M);
    maxOffset[i] = baked.at(i, F.widthLeft) - EDGE_MARGIN_M;
  }
  const px = new Float64Array(count);
  const pz = new Float64Array(count);
  const next = new Float64Array(count);
  const alpha = 0.6;
  // Tobbleptaku simitas: szeles szomszedsaggal indulunk, hogy a hosszu
  // egyeneseken is eljusson az iv a szelre, majd finomítunk.
  const scales = [32, 16, 8, 4, 2, 1];
  const perScale = Math.max(20, Math.floor(iterations / scales.length));
  for (const scale of scales) {
    for (let iter = 0; iter < perScale; iter++) {
      for (let i = 0; i < count; i++) {
        px[i] = baked.at(i, F.posX) + (offsets[i] as number) * baked.at(i, F.leftX);
        pz[i] = baked.at(i, F.posZ) + (offsets[i] as number) * baked.at(i, F.leftZ);
      }
      let maxChange = 0;
      for (let i = 0; i < count; i++) {
        const prev = (i + count - scale) % count;
        const following = (i + scale) % count;
        const midX = ((px[prev] as number) + (px[following] as number)) / 2;
        const midZ = ((pz[prev] as number) + (pz[following] as number)) / 2;
        const targetX = (px[i] as number) + alpha * (midX - (px[i] as number));
        const targetZ = (pz[i] as number) + alpha * (midZ - (pz[i] as number));
        const dx = targetX - baked.at(i, F.posX);
        const dz = targetZ - baked.at(i, F.posZ);
        let offset = dx * baked.at(i, F.leftX) + dz * baked.at(i, F.leftZ);
        offset = Math.min(maxOffset[i] as number, Math.max(minOffset[i] as number, offset));
        next[i] = offset;
        maxChange = Math.max(maxChange, Math.abs(offset - (offsets[i] as number)));
      }
      offsets.set(next);
      if (maxChange < 1e-7) break;
    }
  }
  const curvature = lineCurvature(baked, offsets);
  const speed = computeSpeedProfile(curvature, baked.stepM, limits);
  return {
    sampleStepM: baked.stepM,
    lateralOffsetsM: offsets,
    curvaturePerM: curvature,
    speedMps: speed,
  };
}

/** Az iv gorbulete a pontok iranyvaltozasabol, 5 pontos simitassal. */
export function lineCurvature(baked: BakedTrack, offsets: Float64Array): Float64Array {
  const count = baked.count;
  const raw = new Float64Array(count);
  const px = new Float64Array(count);
  const pz = new Float64Array(count);
  for (let i = 0; i < count; i++) {
    px[i] = baked.at(i, F.posX) + (offsets[i] as number) * baked.at(i, F.leftX);
    pz[i] = baked.at(i, F.posZ) + (offsets[i] as number) * baked.at(i, F.leftZ);
  }
  for (let i = 0; i < count; i++) {
    const prev = (i + count - 1) % count;
    const following = (i + 1) % count;
    const ax = (px[i] as number) - (px[prev] as number);
    const az = (pz[i] as number) - (pz[prev] as number);
    const bx = (px[following] as number) - (px[i] as number);
    const bz = (pz[following] as number) - (pz[i] as number);
    const cross = az * bx - ax * bz;
    const dot = ax * bx + az * bz;
    raw[i] = Math.atan2(cross, dot) / baked.stepM;
  }
  const smoothed = new Float64Array(count);
  for (let i = 0; i < count; i++) {
    let sum = 0;
    for (let k = -2; k <= 2; k++) sum += raw[(i + k + count) % count] as number;
    smoothed[i] = sum / 5;
  }
  return smoothed;
}

/**
 * Sebessegprofil gorbuletbol: v = sqrt(aLat / |k|), majd visszafele
 * fekezesi, elore gyorsulasi korlat, zart hurkon ismetelve.
 */
export function computeSpeedProfile(
  curvaturePerM: Float64Array,
  stepM: number,
  limits: VehicleClassLimits,
): Float64Array {
  const count = curvaturePerM.length;
  const speed = new Float64Array(count);
  for (let i = 0; i < count; i++) {
    const k = Math.abs(curvaturePerM[i] as number);
    speed[i] =
      k < 1e-9
        ? limits.maxSpeedMps
        : Math.min(limits.maxSpeedMps, Math.sqrt(limits.maxLateralAccelMps2 / k));
  }
  for (let round = 0; round < 4; round++) {
    for (let i = count - 1; i >= 0; i--) {
      const following = (i + 1) % count;
      const allowed = Math.sqrt(
        (speed[following] as number) ** 2 + 2 * limits.maxBrakeDecelMps2 * stepM,
      );
      if (allowed < (speed[i] as number)) speed[i] = allowed;
    }
    for (let i = 0; i < count; i++) {
      const prev = (i + count - 1) % count;
      const allowed = Math.sqrt((speed[prev] as number) ** 2 + 2 * limits.maxAccelMps2 * stepM);
      if (allowed < (speed[i] as number)) speed[i] = allowed;
    }
  }
  return speed;
}
