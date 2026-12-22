/**
 * Védekezés és kék zászló (W10 4.8): egyetlen ívváltás a fékezési
 * zóna előtt valódi belső támadásnál; lekörözött lehúzódása
 * egyenesben. Cikázás és fékezés alatti irányváltás nincs.
 */

import {
  DEFAULT_TACTICS_PARAMS,
  type TacticsOther,
  type TacticsSelf,
  type TrackSampler,
} from './tactics-types';
import { clamp } from './types';

/**
 * Védekezés (W10 4.8): ha a támadó 0,5 s-on belül van az egyenesen,
 * egyszer válthatunk ívet a fékezési zóna előtt, a következő kanyar
 * belső íve felé. Cikázás és fékezés alatti irányváltás nincs: a
 * mozgás után a védekezés a következő egyenesig zárolva van (a
 * zárolás akkor old, ha a támadó 1,0 s-nál messzebb kerül, vagy
 * elhaladtunk a fékezési zónán).
 */
function findAttacker(others: readonly TacticsOther[]): {
  attacker: TacticsOther | null;
  gapSec: number;
} {
  let attacker: TacticsOther | null = null;
  let gapSec = Infinity;
  for (const other of others) {
    if (other.dsSignedM >= 0) continue;
    const candidateGapSec = -other.dsSignedM / Math.max(8, other.speedMps);
    if (candidateGapSec < gapSec) {
      gapSec = candidateGapSec;
      attacker = other;
    }
  }
  return { attacker, gapSec };
}

/** Sorban állva vagy mellette haladó autóval nem védekezünk ívváltással. */
function trafficBlocksDefend(self: TacticsSelf, others: readonly TacticsOther[]): boolean {
  for (const other of others) {
    if (Math.abs(other.dsSignedM) < self.carLengthM) return true;
    if (
      other.dsSignedM > 0 &&
      other.dsSignedM < 18 &&
      Math.abs(other.lateralM - self.lateralM) < self.carWidthM + 0.6
    ) {
      return true;
    }
  }
  return false;
}

/**
 * A következő kanyar görbülete, ha egyenesben vagyunk a fékezési zóna
 * előtt és van mit védeni; különben 0.
 */
function defendableCornerCurvature(self: TacticsSelf, sampler: TrackSampler): number {
  const speedHere = sampler.profileSpeedAt(self.sM);
  if (sampler.profileSpeedAt(self.sM + 30) < speedHere * 0.92) return 0; // már fékezünk
  if (Math.abs(sampler.curvatureAt(self.sM)) > 0.004) return 0; // nem egyenes
  let cornerCurvature = 0;
  for (const aheadM of [60, 90, 120, 150]) {
    const k = sampler.curvatureAt(self.sM + aheadM);
    if (Math.abs(k) > Math.abs(cornerCurvature)) cornerCurvature = k;
  }
  if (Math.abs(cornerCurvature) < 0.004) return 0; // nincs kanyar
  const brakingSpeed = sampler.profileSpeedAt(self.sM + 120);
  if (brakingSpeed > speedHere * 0.97 && Math.abs(cornerCurvature) < 0.008) return 0;
  return cornerCurvature;
}

export class DefendController {
  private movedThisStraight = false;
  /** Abszolút oldalpozíció [m]: a kanyar csúcspontján az ideális ív
   *  felé közeledik, nem szorít a belső falra/rázókőre. */
  private defendLateralM: number | null = null;

  update(args: {
    self: TacticsSelf;
    others: readonly TacticsOther[];
    sampler: TrackSampler;
    desiredSpeedScale: number;
  }): { offsetM: number; defending: boolean } {
    const { self, others, sampler } = args;
    const { attacker, gapSec } = findAttacker(others);
    if (!attacker || gapSec > 1.0) {
      this.movedThisStraight = false;
      this.defendLateralM = null;
      return { offsetM: 0, defending: false };
    }
    if (this.movedThisStraight && this.defendLateralM !== null) {
      return {
        offsetM: this.defendLateralM - sampler.idealOffsetAt(self.sM),
        defending: true,
      };
    }
    if (gapSec > 0.5 || trafficBlocksDefend(self, others)) {
      return { offsetM: 0, defending: false };
    }
    const cornerCurvature = defendableCornerCurvature(self, sampler);
    if (cornerCurvature === 0) return { offsetM: 0, defending: false };
    // Csak valódi belső támadásnál védekezünk: a támadó már a belső
    // oldal felé helyezkedik és zár; sorban követő autóra nem váltunk
    // ívet (az csak egymás melletti torlódást okozna a kanyarban).
    const insideDirection = cornerCurvature > 0 ? 1 : -1;
    const attackerInsideM = (attacker.lateralM - sampler.idealOffsetAt(self.sM)) * insideDirection;
    if (attackerInsideM < 0.8 || attacker.speedMps < self.speedMps + 1.5) {
      return { offsetM: 0, defending: false };
    }
    const bounds = sampler.boundsAt(self.sM + 30);
    const halfM = self.carWidthM / 2 + DEFAULT_TACTICS_PARAMS.wallMarginM;
    const wantedLateralM =
      sampler.idealOffsetAt(self.sM) + insideDirection * (self.carWidthM / 2 + 0.5);
    const clampedLateralM = clamp(wantedLateralM, bounds.rightM + halfM, bounds.leftM - halfM);
    this.defendLateralM = clampedLateralM;
    this.movedThisStraight = true;
    return { offsetM: clampedLateralM - sampler.idealOffsetAt(self.sM), defending: true };
  }

  get hasMoved(): boolean {
    return this.movedThisStraight;
  }
}

/**
 * Kék zászló (W10 4.8): a lekörözött autó egyenesben lehúzódik az
 * ívről arra az oldalra, ahol több a hely, és gázelvétellel segíti az
 * elhaladást. Kanyarban nem húzódik le (kiszámíthatóság).
 */
export function blueFlagDecision(args: {
  self: TacticsSelf;
  others: readonly TacticsOther[];
  sampler: TrackSampler;
  blueFlag: boolean;
}): { offsetM: number; throttleCap01: number; yielding: boolean } {
  const { self, others, sampler } = args;
  if (!args.blueFlag) return { offsetM: 0, throttleCap01: 1, yielding: false };
  let lapperGapSec = Infinity;
  for (const other of others) {
    if (other.dsSignedM >= 0) continue;
    lapperGapSec = Math.min(lapperGapSec, -other.dsSignedM / Math.max(8, other.speedMps));
  }
  if (lapperGapSec > 1.5) return { offsetM: 0, throttleCap01: 1, yielding: false };
  if (
    Math.abs(sampler.curvatureAt(self.sM)) > 0.004 ||
    Math.abs(sampler.curvatureAt(self.sM + 40)) > 0.004
  ) {
    return { offsetM: 0, throttleCap01: 1, yielding: false };
  }
  const bounds = sampler.boundsAt(self.sM + 25);
  const idealM = sampler.idealOffsetAt(self.sM);
  const leftRoomM = bounds.leftM - idealM;
  const rightRoomM = idealM - bounds.rightM;
  const direction = leftRoomM >= rightRoomM ? 1 : -1;
  const halfM = self.carWidthM / 2 + DEFAULT_TACTICS_PARAMS.wallMarginM;
  const wantedLateralM = idealM + direction * (self.carWidthM + 0.9);
  const clampedLateralM = clamp(wantedLateralM, bounds.rightM + halfM, bounds.leftM - halfM);
  return {
    offsetM: clampedLateralM - idealM,
    throttleCap01: 0.55,
    yielding: true,
  };
}
