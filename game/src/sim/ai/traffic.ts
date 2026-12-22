/**
 * Forgalmi tervezés segédfüggvényei (W09 4.4): potenciális zárás és
 * egyszerű előzés egyenesben, oldaltér-ellenőrzéssel.
 */

import type { TrackQuery } from '../track/query';
import type { AiParams } from './params';
import { trackBoundsAt, type SpeedProfile } from './speed-profile';
import { clamp, wrapS, type AiRaceContext, type AiSelfState, type NearbyCar } from './types';

/**
 * Követéskor a tényleges zárás 0; az előzési szándék a profil
 * célsebességéből számolt potenciális zárásból jön. Kanyarkijárati
 * sorban (nagy távolság vagy jóval lassabb autó) nem előzünk.
 */
export function closingPotential(
  profile: SpeedProfile,
  skill01: number,
  self: AiSelfState,
  other: NearbyCar,
  dsSigned: number,
  closing: number,
): number {
  const desiredSpeed = profile.speedAt(self.sM) * skill01;
  if (dsSigned > 28 || other.speedMps < desiredSpeed * 0.72) return closing;
  return Math.max(closing, desiredSpeed - other.speedMps - 1);
}

export function tryOvertake(args: {
  query: TrackQuery;
  profile: SpeedProfile;
  params: AiParams;
  self: AiSelfState;
  other: NearbyCar;
  closing: number;
  context: AiRaceContext;
  sideBlockLeft: boolean;
  sideBlockRight: boolean;
}): number | null {
  const { query, profile, params, self, other, closing, context } = args;
  if (closing < 3 || context.yellowAhead || self.offTrack || context.lightsOutAgeSec < 6)
    return null;
  // Csak egyenesben (v1): a görbület az előzés teljes hosszán alacsony.
  for (const aheadM of [0, 25, 50]) {
    const curvatureAhead = Math.abs(
      profile.curvaturePerM[
        Math.floor(wrapS(self.sM + aheadM, query.lengthM) / profile.sampleStepM) %
          profile.curvaturePerM.length
      ] as number,
    );
    if (curvatureAhead > 0.0045) return null;
  }
  const bounds = trackBoundsAt(query.baked, self.sM + 20);
  const needM = self.carWidthM + params.overtakeExtraSpaceM;
  const leftTarget = other.lateralM + (self.carWidthM + other.widthM) / 2 + 1.3;
  const rightTarget = other.lateralM - (self.carWidthM + other.widthM) / 2 - 1.3;
  const leftSpace = bounds.leftM - other.lateralM - other.widthM / 2;
  const rightSpace = other.lateralM - other.widthM / 2 - bounds.rightM;
  const lineOffset = profile.offsetAt(self.sM + 20);
  if (leftSpace >= needM && !args.sideBlockLeft) {
    return clamp(leftTarget - lineOffset, -params.overtakeOffsetM, params.overtakeOffsetM);
  }
  if (rightSpace >= needM && !args.sideBlockRight) {
    return clamp(rightTarget - lineOffset, -params.overtakeOffsetM, params.overtakeOffsetM);
  }
  return null;
}

/** Követési sebességplafon a kívánt távolság alapján. */
export function followCap(
  profile: SpeedProfile,
  trackLengthM: number,
  self: AiSelfState,
  other: NearbyCar,
  dsSigned: number,
): number {
  const curvatureHere = Math.abs(
    profile.curvaturePerM[
      Math.floor(wrapS(self.sM, trackLengthM) / profile.sampleStepM) % profile.curvaturePerM.length
    ] as number,
  );
  const desiredGapM = self.carLengthM + 3 + self.speedMps * 0.3 + (curvatureHere > 0.01 ? 5 : 0);
  return other.speedMps + Math.max(0, (dsSigned - desiredGapM) * 0.42);
}
