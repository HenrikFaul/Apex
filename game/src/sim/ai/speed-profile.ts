/**
 * Sebességprofil-generátor v1 (W09 4.3). A határokat nem becsült
 * állandókból, hanem a tényleges járműmodellből veszi: a gumi csúcs-mu-ja
 * terhelésérzékenységgel, az aero leszorítóereje sebességfüggően, a
 * féknyomaték-plafon és a motor teljesítménye adja a teljesítmény-
 * burkot; az ideális ív görbületéből kanyarsebesség, hátrafelé menet a
 * fékezési burokkal, előre menet a gyorsítási burokkal, súrlódási
 * körrel kombinálva. A profil a burok 96%-át használja (W09 10).
 *
 * A manőver-tesztpaddal kimért burok (tools/speed-profile) ugyanezeket
 * a mennyiségeket méri vissza; az eltérés a W09-G3 kapuban látszik.
 */

import { hashNumbers, hashToHex } from '../../core/hash';
import { F, type BakedTrack } from '../track/bake';
import { generateRacingLine, lineCurvature } from '../track/racing-line';
import type { VehicleParams } from '../vehicle/types';

const GRAVITY_MPS2 = 9.81;
const AIR_DENSITY_KGPM3 = 1.225;
/** A profil a kimért burok ekkora részét használja (W09 10). */
export const PROFILE_ENVELOPE_USE = 0.96;
/**
 * Osztályonkénti burok-kalibráció a manőver-tesztpad méréseiből
 * (W09 4.3; forrás: evidence/W06/maneuvers.json — M-SKID oldalgyorsulás,
 * M-BRK modulált fékút, M-ACC gyorsulás). A nyers mu-alapú burok
 * oldalirányban és gyorsításban optimista (terhelésátadás, kombinált
 * csúszás, áttétel/teljesítménygörbe), ezért kihasználtsági tényezők és
 * oldalgyorsulás-plafon korrigálják. A tools/speed-profile mérése
 * ugyanezeket a mennyiségeket méri vissza osztályonként.
 */
export interface EnvelopeCalibration {
  readonly lateralUtilization: number;
  readonly brakeUtilization: number;
  readonly accelUtilization: number;
  readonly lateralCapMps2: number;
}

export const ENVELOPE_CALIBRATION: Readonly<Record<string, EnvelopeCalibration>> = {
  // M-SKID R150: 1,505 g; M-BRK 200->0: 91,1 m; M-ACC 0-100: 3,55 s.
  gt3: {
    lateralUtilization: 0.72,
    brakeUtilization: 0.86,
    accelUtilization: 0.7,
    lateralCapMps2: 15.2,
  },
  // M-SKID R150: 3,096 g; M-BRK 200->0: 58,9 m; M-ACC 0-100: 2,87 s.
  formula: {
    lateralUtilization: 0.66,
    brakeUtilization: 0.8,
    accelUtilization: 0.5,
    lateralCapMps2: 30.0,
  },
  // M-SKID R150: 2,380 g; M-BRK 200->0: 78,6 m; M-ACC 0-100: 2,88 s.
  hypercar: {
    lateralUtilization: 0.82,
    brakeUtilization: 0.86,
    accelUtilization: 0.66,
    lateralCapMps2: 24.5,
  },
};

const DEFAULT_CALIBRATION: EnvelopeCalibration = {
  lateralUtilization: 0.8,
  brakeUtilization: 0.88,
  accelUtilization: 0.75,
  lateralCapMps2: 20,
};

export interface PerformanceEnvelope {
  /** Oldalgyorsulás-plafon sebességfüggően [m/s^2]. */
  lateralAccelMps2(speedMps: number): number;
  /** Fékezési lassulás-plafon [m/s^2] (pozitív). */
  brakeDecelMps2(speedMps: number): number;
  /** Gyorsítási plafon [m/s^2] (motor, tapadás, légellenállás). */
  accelMps2(speedMps: number): number;
  readonly topSpeedMps: number;
}

/** Teljesítmény-burok a járműparaméterekből (osztályonként). */
export function envelopeFromVehicle(
  p: VehicleParams,
  calibrationOverride?: EnvelopeCalibration,
): PerformanceEnvelope {
  const muLat = p.tire.mu0 * p.tire.muLatFactor;
  const muLong = p.tire.mu0 * p.tire.muLongFactor;
  const clA = p.aero.clAFrontM2 + p.aero.clARearM2;
  const peakPowerW = peakEnginePowerW(p) * p.drivetrain.efficiency;
  const brakeForceCapN = p.brake.maxTorqueTotalNm / p.wheelRadiusM;
  const drivenShare =
    p.drivetrain.drivenAxle === 'awd'
      ? 1
      : p.drivetrain.drivenAxle === 'rear'
        ? p.cgToFrontAxleM / p.wheelbaseM
        : (p.wheelbaseM - p.cgToFrontAxleM) / p.wheelbaseM;

  const normalAccel = (speedMps: number): number =>
    GRAVITY_MPS2 + (0.5 * AIR_DENSITY_KGPM3 * clA * speedMps * speedMps) / p.massKg;
  const loadFactor = (speedMps: number): number => {
    // Terhelésérzékenység: a mu a kerékterhelés növekedésével csökken.
    const wheelLoadN = (p.massKg * normalAccel(speedMps)) / 4;
    const ratio = wheelLoadN / p.tire.nominalLoadN;
    return Math.pow(Math.max(0.25, ratio), -p.tire.loadSensitivity);
  };
  const dragAccel = (speedMps: number): number =>
    (0.5 * AIR_DENSITY_KGPM3 * p.aero.cdAM2 * speedMps * speedMps) / p.massKg;

  const calibration = calibrationOverride ?? ENVELOPE_CALIBRATION[p.id] ?? DEFAULT_CALIBRATION;
  const topSpeedMps = Math.min(solveTopSpeed(peakPowerW, p), gearingTopSpeedMps(p));
  return {
    topSpeedMps,
    lateralAccelMps2(speedMps) {
      return Math.min(
        calibration.lateralCapMps2,
        muLat *
          loadFactor(speedMps) *
          normalAccel(speedMps) *
          PROFILE_ENVELOPE_USE *
          calibration.lateralUtilization,
      );
    },
    brakeDecelMps2(speedMps) {
      const tireCap = muLong * loadFactor(speedMps) * normalAccel(speedMps);
      const brakeCap = brakeForceCapN / p.massKg;
      return (
        Math.min(tireCap, brakeCap) * PROFILE_ENVELOPE_USE * calibration.brakeUtilization +
        dragAccel(speedMps) * 0.5
      );
    },
    accelMps2(speedMps) {
      const v = Math.max(speedMps, 5);
      const powerCap = peakPowerW / (p.massKg * v);
      const tractionCap =
        muLong * loadFactor(speedMps) * normalAccel(speedMps) * Math.min(1, drivenShare + 0.25);
      return Math.max(
        0,
        Math.min(powerCap, tractionCap) * calibration.accelUtilization - dragAccel(speedMps),
      );
    },
  };
}

function gearingTopSpeedMps(p: VehicleParams): number {
  const topRatio =
    (p.drivetrain.gearRatios[p.drivetrain.gearRatios.length - 1] as number) *
    p.drivetrain.finalDrive;
  return (p.drivetrain.revLimitRpm * 2 * Math.PI * p.wheelRadiusM) / 60 / topRatio;
}

function peakEnginePowerW(p: VehicleParams): number {
  let peak = 0;
  for (const point of p.drivetrain.torqueCurve) {
    const power = point.torqueNm * point.rpm * ((2 * Math.PI) / 60);
    if (power > peak) peak = power;
  }
  return peak;
}

function solveTopSpeed(peakPowerW: number, p: VehicleParams): number {
  let lo = 10;
  let hi = 120;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    const dragPower =
      0.5 * AIR_DENSITY_KGPM3 * p.aero.cdAM2 * mid * mid * mid +
      p.massKg * GRAVITY_MPS2 * 0.012 * mid;
    if (dragPower < peakPowerW) lo = mid;
    else hi = mid;
  }
  return lo;
}

export interface SpeedProfile {
  readonly sampleStepM: number;
  readonly lengthM: number;
  /** Ideális ív oldaltávolsága mintánként [m] (+ = bal). */
  readonly lateralOffsetsM: Float64Array;
  readonly curvaturePerM: Float64Array;
  /** Célsebesség mintánként [m/s] 100%-os képességre. */
  readonly speedMps: Float64Array;
  readonly predictedLapSec: number;
  readonly hash: string;
  /** Interpolált célsebesség és ív-eltolás s-nél (körbefordulással). */
  speedAt(sM: number): number;
  offsetAt(sM: number): number;
  /** Profil-gyorsulás s-nél [m/s^2] (előrecsatoláshoz). */
  accelAt(sM: number): number;
}

/**
 * Profil az ideális ívre: kanyarsebesség a görbületből, majd ismételt
 * hátrafelé (fék) és előre (gyorsítás) menet a súrlódási körrel:
 * a hosszirányú tartalék sqrt(aMax^2 - aLat^2).
 */
export function buildSpeedProfile(
  baked: BakedTrack,
  envelope: PerformanceEnvelope,
  lateralOffsetsM?: Float64Array,
): SpeedProfile {
  const rawOffsets =
    lateralOffsetsM ?? generateRacingLine(baked, classLimits(envelope)).lateralOffsetsM;
  const offsets = conditionOffsets(rawOffsets, baked.stepM);
  const curvature = lineCurvature(baked, offsets);
  const count = baked.count;
  const stepM = baked.stepM;
  const speed = new Float64Array(count);
  for (let i = 0; i < count; i++) {
    // Görbületváltozás-büntetés: irányváltásban (chicane) a tranziens
    // oldaligény nagyobb az állandósultnál, ezért az effektív görbület
    // a dk/ds taggal nő.
    const prev = curvature[(i + count - 1) % count] as number;
    const next = curvature[(i + 1) % count] as number;
    const dkDs = Math.abs(next - prev) / (2 * stepM);
    const effective = Math.abs(curvature[i] as number) + 2.5 * dkDs;
    speed[i] = cornerSpeed(effective, envelope);
  }
  for (let round = 0; round < 6; round++) {
    backwardPass(speed, curvature, stepM, envelope);
    forwardPass(speed, curvature, stepM, envelope);
  }
  let lapSec = 0;
  for (let i = 0; i < count; i++) lapSec += stepM / Math.max(3, speed[i] as number);
  return makeProfile(baked, offsets, curvature, speed, lapSec);
}

function classLimits(envelope: PerformanceEnvelope) {
  return {
    maxSpeedMps: envelope.topSpeedMps,
    maxLateralAccelMps2: envelope.lateralAccelMps2(40),
    maxBrakeDecelMps2: envelope.brakeDecelMps2(40),
    maxAccelMps2: envelope.accelMps2(20),
  };
}

function cornerSpeed(absCurvaturePerM: number, envelope: PerformanceEnvelope): number {
  if (absCurvaturePerM < 1e-6) return envelope.topSpeedMps;
  // Fixpont: v = sqrt(aLat(v) / k), mert a leszorítóerő v-től függ.
  let v = Math.sqrt(envelope.lateralAccelMps2(30) / absCurvaturePerM);
  for (let i = 0; i < 5; i++) {
    v = Math.sqrt(envelope.lateralAccelMps2(v) / absCurvaturePerM);
  }
  return Math.min(envelope.topSpeedMps, v);
}

function longReserveMps2(
  speedMps: number,
  curvaturePerM: number,
  envelope: PerformanceEnvelope,
): number {
  const latDemand = speedMps * speedMps * Math.abs(curvaturePerM);
  const latCap = envelope.lateralAccelMps2(speedMps);
  const ratio = Math.min(1, latDemand / Math.max(1, latCap));
  return Math.sqrt(Math.max(0, 1 - ratio * ratio));
}

function backwardPass(
  speed: Float64Array,
  curvature: Float64Array,
  stepM: number,
  envelope: PerformanceEnvelope,
): void {
  const count = speed.length;
  for (let i = count - 1; i >= 0; i--) {
    const next = (i + 1) % count;
    const decel =
      envelope.brakeDecelMps2(speed[i] as number) *
      Math.max(0.12, longReserveMps2(speed[i] as number, curvature[i] as number, envelope));
    const allowed = Math.sqrt((speed[next] as number) ** 2 + 2 * decel * stepM);
    if (allowed < (speed[i] as number)) speed[i] = allowed;
  }
}

function forwardPass(
  speed: Float64Array,
  curvature: Float64Array,
  stepM: number,
  envelope: PerformanceEnvelope,
): void {
  const count = speed.length;
  for (let i = 0; i < count; i++) {
    const prev = (i + count - 1) % count;
    const accel =
      envelope.accelMps2(speed[prev] as number) *
      Math.max(0.12, longReserveMps2(speed[prev] as number, curvature[prev] as number, envelope));
    const allowed = Math.sqrt((speed[prev] as number) ** 2 + 2 * accel * stepM);
    if (allowed < (speed[i] as number)) speed[i] = allowed;
  }
}

function makeProfile(
  baked: BakedTrack,
  offsets: Float64Array,
  curvature: Float64Array,
  speed: Float64Array,
  lapSec: number,
): SpeedProfile {
  const count = baked.count;
  const lengthM = baked.lengthM;
  const sample = (values: Float64Array, sM: number): number => {
    const wrapped = ((sM % lengthM) + lengthM) % lengthM;
    const pos = wrapped / baked.stepM;
    const base = Math.floor(pos);
    const i0 = base % count;
    const i1 = (i0 + 1) % count;
    const frac = pos - base;
    return (values[i0] as number) + ((values[i1] as number) - (values[i0] as number)) * frac;
  };
  const hashValues: number[] = [];
  for (let i = 0; i < count; i += 7) hashValues.push(speed[i] as number, offsets[i] as number);
  return {
    sampleStepM: baked.stepM,
    lengthM,
    lateralOffsetsM: offsets,
    curvaturePerM: curvature,
    speedMps: speed,
    predictedLapSec: lapSec,
    hash: hashToHex(hashNumbers(hashValues)),
    speedAt: (sM) => sample(speed, sM),
    offsetAt: (sM) => sample(offsets, sM),
    accelAt: (sM) => {
      const ahead = sample(speed, sM + 6);
      const here = sample(speed, sM);
      return (ahead * ahead - here * here) / (2 * 6);
    },
  };
}

/** Szektoridő-jóslat a kapuk s-helyei között [s]. */
export function predictedSectorSec(profile: SpeedProfile, fromSM: number, toSM: number): number {
  const length = profile.lengthM;
  const distance = (((toSM - fromSM) % length) + length) % length;
  const steps = Math.max(1, Math.round(distance / profile.sampleStepM));
  let total = 0;
  for (let i = 0; i < steps; i++) {
    const s = fromSM + ((i + 0.5) / steps) * distance;
    total += distance / steps / Math.max(3, profile.speedAt(s));
  }
  return total;
}

/** Pályaszélesség s-nél a sütött mintából (bal/jobb határ). */
export function trackBoundsAt(baked: BakedTrack, sM: number): { leftM: number; rightM: number } {
  return {
    leftM: baked.sampleField(sM, F.widthLeft),
    rightM: -baked.sampleField(sM, F.widthRight),
  };
}

/**
 * Ív-kondicionálás: a nyers minimum-görbületű ív oldaleltolása szűk
 * irányváltásokban (chicane) túl gyorsan leng, amit a jármű nem tud
 * követni. Mozgóátlag-simítás és meredekség-korlát teszi vezethetővé;
 * a görbületet és profilt már a kondicionált ívből számoljuk.
 */
function slopeRound(smoothed: Float64Array, limit: number): boolean {
  const count = smoothed.length;
  let changed = false;
  for (let i = 0; i < count - 1; i++) {
    const diff = (smoothed[i + 1] as number) - (smoothed[i] as number);
    if (diff > limit) {
      smoothed[i + 1] = (smoothed[i] as number) + limit;
      changed = true;
    } else if (diff < -limit) {
      smoothed[i + 1] = (smoothed[i] as number) - limit;
      changed = true;
    }
  }
  for (let i = count - 1; i > 0; i--) {
    const diff = (smoothed[i - 1] as number) - (smoothed[i] as number);
    if (diff > limit) {
      smoothed[i - 1] = (smoothed[i] as number) + limit;
      changed = true;
    } else if (diff < -limit) {
      smoothed[i - 1] = (smoothed[i] as number) - limit;
      changed = true;
    }
  }
  const wrapDiff = (smoothed[0] as number) - (smoothed[count - 1] as number);
  if (Math.abs(wrapDiff) > limit) {
    const excess = (Math.abs(wrapDiff) - limit) / 2;
    const sign = wrapDiff > 0 ? 1 : -1;
    smoothed[count - 1] = (smoothed[count - 1] as number) + sign * excess;
    smoothed[0] = (smoothed[0] as number) - sign * excess;
    changed = true;
  }
  return changed;
}

export function conditionOffsets(raw: Float64Array, stepM: number): Float64Array {
  const count = raw.length;
  const windowSamples = Math.max(3, Math.round(25 / stepM));
  const smoothed = new Float64Array(count);
  for (let i = 0; i < count; i++) {
    let sum = 0;
    for (let k = -windowSamples; k <= windowSamples; k++) {
      sum += raw[(i + k + count) % count] as number;
    }
    smoothed[i] = sum / (2 * windowSamples + 1);
  }
  const limit = 0.14 * stepM;
  for (let round = 0; round < 80 && slopeRound(smoothed, limit); round++) {
    // A meredekség-korlát iteratív érvényesítése konvergenciáig.
  }
  return smoothed;
}
