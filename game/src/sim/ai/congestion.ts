/**
 * Torlódás-kezelés és egymás melletti térhagyás (W10 4.8): követési
 * plafon technikai szakaszon/sorban, térhagyás, visszatérési szabály,
 * beragadás-feloldás. Az apex-test mezőnypróba fő javítása.
 */

import {
  DEFAULT_TACTICS_PARAMS,
  type TacticsOther,
  type TacticsParams,
  type TacticsSelf,
  type TrackSampler,
} from './tactics-types';
import { clamp } from './types';

/**
 * Torlódás-tudatos követési plafon: kívánatos távolság (technikai
 * szakaszon és sorban álláskor nagyobb időréssel) + féktávolság-alapú
 * kemény korlát, hogy a zárás soha ne igényeljen a feltételezettnél
 * erősebb fékezést. Ez váltja a W09 lineáris followCap-jét a
 * harmonika-ütközések ellen.
 */
export function congestionCapMps(args: {
  self: TacticsSelf;
  ahead: TacticsOther;
  technical: boolean;
  queueLength: number;
  params?: TacticsParams;
}): number {
  const params = args.params ?? DEFAULT_TACTICS_PARAMS;
  const { self, ahead } = args;
  const headwaySec =
    (args.technical ? params.followHeadwayTechnicalSec : params.followHeadwaySec) +
    Math.min(0.3, Math.max(0, args.queueLength - 1) * 0.12);
  const desiredGapM =
    (self.carLengthM + ahead.lengthM) / 2 + params.followBaseGapM + self.speedMps * headwaySec;
  const gapM = ahead.dsSignedM;
  const softCapMps = ahead.speedMps + Math.max(0, (gapM - desiredGapM) * 0.3);
  const minGapM = (self.carLengthM + ahead.lengthM) / 2 + 1.5;
  const hardCapMps = ahead.speedMps + Math.sqrt(Math.max(0, 2 * 5 * Math.max(0, gapM - minGapM)));
  return Math.min(softCapMps, hardCapMps);
}

/** Egymás melletti helyzet: átfedés > fél autóhossz (W10 4.8). */
export function sideBySideOther(
  self: TacticsSelf,
  others: readonly TacticsOther[],
): TacticsOther | null {
  let best: TacticsOther | null = null;
  for (const other of others) {
    // Átfedés > fél autóhossz: középpont-távolság < a hosszabbik autó fele.
    const overlap = Math.abs(other.dsSignedM) < Math.max(self.carLengthM, other.lengthM) / 2;
    const beside = Math.abs(other.lateralM - self.lateralM) < self.carWidthM + other.widthM;
    if (
      overlap &&
      beside &&
      (best === null || Math.abs(other.dsSignedM) < Math.abs(best.dsSignedM))
    ) {
      best = other;
    }
  }
  return best;
}

/**
 * Egymás mellett tartandó oldaleltolás: legalább autószélesség + 0,3 m
 * középpont-távolság a másik autótól, a pályahatárok között. Ha a fal
 * miatt nem fér el, a lehető legnagyobb távolságot adja, és a hívónak
 * sebességgel kell engednie (yieldCapMps).
 */
export function sideBySideOffsetM(
  self: TacticsSelf,
  other: TacticsOther,
  sampler: TrackSampler,
  params: TacticsParams = DEFAULT_TACTICS_PARAMS,
): { offsetM: number; roomOk: boolean } {
  // Középpont-távolság: fél-fél autószélesség + 0,3 m élrés (a másik
  // autónak így autószélesség + 0,3 m folyosó marad a saját oldalán).
  // A jelenlegi oldaltávolságnál közelebb nem kormányzunk, de a tartott
  // térhagyás plafonja megakadályozza, hogy az ideális ív oldalmozgása
  // a fal/runoff felé tolja az autót egymás mellett haladáskor.
  const requiredM = (self.carWidthM + other.widthM) / 2 + params.sideBySideExtraM;
  const separationM = Math.min(
    Math.max(requiredM, Math.abs(self.lateralM - other.lateralM)),
    requiredM + 1.2,
  );
  const direction = self.lateralM >= other.lateralM ? 1 : -1;
  const wantedLateralM = other.lateralM + direction * separationM;
  const bounds = sampler.boundsAt(self.sM + 15);
  const halfM = self.carWidthM / 2 + params.wallMarginM;
  const clampedLateralM = clamp(wantedLateralM, bounds.rightM + halfM, bounds.leftM - halfM);
  return {
    offsetM: clampedLateralM - sampler.idealOffsetAt(self.sM),
    roomOk: Math.abs(clampedLateralM - wantedLateralM) < 0.05,
  };
}

/** Visszatérés az ideális ívre csak autóhossznyi hézaggal elöl (W10 4.8). */
export function canReturnToIdeal(
  self: TacticsSelf,
  others: readonly TacticsOther[],
  sampler: TrackSampler,
): boolean {
  const idealM = sampler.idealOffsetAt(self.sM);
  for (const other of others) {
    if (other.dsSignedM <= 0) continue;
    const inIdealCorridor =
      Math.abs(other.lateralM - idealM) < (self.carWidthM + other.widthM) / 2 + 0.3;
    if (inIdealCorridor && other.dsSignedM < self.carLengthM + other.lengthM) return false;
    // Akit éppen előzünk: amíg mellettünk van, nem vágunk vissza elé.
    if (Math.abs(other.dsSignedM) < self.carLengthM) return false;
  }
  return true;
}

/**
 * Beragadás-feloldás döntése: ha közvetlenül mögöttünk autó áll, a
 * tolatás ütközést okozna — várunk; egyébként a pályaközép felé
 * tolatunk, a mellette álló autótól elfelé kormányozva.
 */
export function stuckRecoveryDecision(
  self: TacticsSelf,
  others: readonly TacticsOther[],
  sampler: TrackSampler,
): { action: 'wait' | 'reverse'; steerBias: number } {
  for (const other of others) {
    const behindM = -other.dsSignedM;
    if (
      behindM > 0 &&
      behindM < self.carLengthM + 2 &&
      Math.abs(other.lateralM - self.lateralM) < self.carWidthM
    ) {
      return { action: 'wait', steerBias: 0 };
    }
  }
  const bounds = sampler.boundsAt(self.sM);
  const centerM = (bounds.leftM + bounds.rightM) / 2;
  let steerBias = clamp((centerM - self.lateralM) * 0.25, -1, 1);
  const beside = sideBySideOther(self, others);
  if (beside) steerBias = clamp(steerBias + (self.lateralM >= beside.lateralM ? 0.6 : -0.6), -1, 1);
  return { action: 'reverse', steerBias };
}
