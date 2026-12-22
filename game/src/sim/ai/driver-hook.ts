/**
 * AI v2 vezető-kampó (W10 4.8): a taktika-tervező, védekezés, kék
 * zászló, hibamodell és műszerfal-tudatosság bekötése a meglévő
 * vezetőbe. A vezető csak a kapott ív-eltolást, sebességplafont és
 * gázplafont hajtja végre; a többi autóról csak helyzet és sebesség
 * érkezik (gumiszalag szerkezetileg kizárt).
 */

import type { TrackQuery } from '../track/query';
import { MistakeModel, dashboardReaction, type MistakeEvent, type OwnDashboard } from './mistakes';
import { TacticsPlanner } from './planner';
import { DefendController, blueFlagDecision } from './defend';
import { trackBoundsAt, type SpeedProfile } from './speed-profile';
import type { TacticsOther, TrackSampler } from './tactics-types';
import { wrapS, type AiRaceContext, type AiSelfState, type NearbyCar } from './types';

export interface HookDecision {
  readonly offsetM: number;
  readonly capMps: number;
  readonly offsetAbsolute: boolean;
  readonly throttleCap01: number;
  /** Oldalhatárok mellette haladó autó miatt: a cél-oldalpozíció nem
   *  mehet a másik autó középpontjától mért térhagyáson belülre.
   *  (Nem a saját pozícióhoz mért ratchet: az falra tolná az autót.) */
  readonly minLateralM: number;
  readonly maxLateralM: number;
  /** Abszolút cél-oldalpozíció oldalívnél/térhagyásnál: az ideális ív
   *  oldalmozgása nem olvaszthatja össze a két autó célpozícióját. */
  readonly absoluteLateralM: number | null;
}

export class DriverTacticsHook {
  private readonly query: TrackQuery;
  private readonly profile: SpeedProfile;
  private readonly skill01: number;
  private readonly planner = new TacticsPlanner();
  private readonly defender = new DefendController();
  private readonly mistakes: MistakeModel;
  readonly sampler: TrackSampler;
  private dashboard: OwnDashboard | null = null;
  private blueFlag = false;
  private cornerCooldownSec = 0;
  lastOthers: TacticsOther[] = [];

  constructor(
    query: TrackQuery,
    profile: SpeedProfile,
    skill01: number,
    seed: number,
    carId: number,
  ) {
    this.query = query;
    this.profile = profile;
    this.skill01 = skill01;
    this.mistakes = new MistakeModel(seed, carId);
    this.sampler = {
      lengthM: query.lengthM,
      boundsAt: (sM) => trackBoundsAt(query.baked, sM),
      idealOffsetAt: (sM) => profile.offsetAt(sM),
      profileSpeedAt: (sM) => profile.speedAt(sM),
      curvatureAt: (sM) =>
        profile.curvaturePerM[
          Math.floor(wrapS(sM, query.lengthM) / profile.sampleStepM) % profile.curvaturePerM.length
        ] as number,
    };
  }

  /** Saját műszerfal (gumi/üzemanyag) — a párhuzamos rendszerek kampója. */
  setDashboard(dashboard: OwnDashboard | null): void {
    this.dashboard = dashboard;
  }

  /** Kék zászló jelzése a versenybírótól (lekörözött autó). */
  setBlueFlag(blueFlag: boolean): void {
    this.blueFlag = blueFlag;
  }

  get activeMistake(): MistakeEvent | null {
    return this.mistakes.activeMistake;
  }

  /** Profil-skálázás a műszerfal alapján (semlegesnél pontosan 1). */
  dashboardProfileScale(): number {
    return this.dashboard ? dashboardReaction(this.dashboard).profileScale : 1;
  }

  plan(args: {
    self: AiSelfState;
    nearby: readonly NearbyCar[];
    context: AiRaceContext;
    nowSec: number;
    planDtSec: number;
  }): HookDecision {
    const { self, context } = args;
    const converted = this.convertOthers(self, args.nearby);
    const others = converted.others;
    this.lastOthers = others;
    this.updateMistakes(self, others, context, args.planDtSec);
    const decision = this.planner.plan({
      nowSec: args.nowSec,
      self,
      others,
      sampler: this.sampler,
      desiredSpeedScale: this.skill01,
      allowOvertake: !context.yellowAhead && !self.offTrack && context.lightsOutAgeSec >= 12,
    });
    const result: HookDecision = {
      offsetM: decision.offsetM,
      capMps: decision.capMps,
      // Oldalív-eltolás abszolút az ideális ívhez képest: az egyéni
      // íveltérés (lineBias) nem csökkentheti az előzendő autóhoz
      // tervezett térhagyást.
      offsetAbsolute: decision.reason === 'side-by-side' || decision.line !== 'ideal',
      throttleCap01: this.dashboard ? dashboardReaction(this.dashboard).throttleCap01 : 1,
      minLateralM: converted.minLateralM,
      maxLateralM: converted.maxLateralM,
      absoluteLateralM:
        decision.reason === 'side-by-side' || decision.line !== 'ideal'
          ? this.sampler.idealOffsetAt(self.sM) + decision.offsetM
          : null,
    };
    return this.applyOverrides(self, others, decision.line, decision.reason, result);
  }

  private convertOthers(
    self: AiSelfState,
    nearby: readonly NearbyCar[],
  ): { others: TacticsOther[]; minLateralM: number; maxLateralM: number } {
    const lengthM = this.query.lengthM;
    const others: TacticsOther[] = [];
    let minLateralM = -Infinity;
    let maxLateralM = Infinity;
    for (const other of nearby) {
      if (other.carId === -1) continue;
      const dsAhead = this.query.distanceAhead(self.sM, other.sM);
      const dsSigned = dsAhead > lengthM / 2 ? dsAhead - lengthM : dsAhead;
      others.push({
        carId: other.carId,
        dsSignedM: dsSigned,
        lateralM: other.lateralM,
        speedMps: other.speedMps,
        widthM: other.widthM,
        lengthM: other.lengthM,
      });
      const latDiff = other.lateralM - self.lateralM;
      const sideBySide =
        Math.abs(dsSigned) < self.carLengthM + 2 && Math.abs(latDiff) < self.carWidthM + 1.4;
      if (sideBySide) {
        // Térhagyás + kormányzási lag ráhagyása: a célpozíciók pontosan
        // a minimális térhagyásra állítása lag mellett érintést adna.
        const separationM = (self.carWidthM + other.widthM) / 2 + 1.5;
        if (latDiff > 0) maxLateralM = Math.min(maxLateralM, other.lateralM - separationM);
        else minLateralM = Math.max(minLateralM, other.lateralM + separationM);
      }
    }
    return { others, minLateralM, maxLateralM };
  }

  /** Hibamodell: nyomás a követőtől, dobás kanyarbejáratonként. */
  private updateMistakes(
    self: AiSelfState,
    others: readonly TacticsOther[],
    context: AiRaceContext,
    planDtSec: number,
  ): void {
    this.cornerCooldownSec = Math.max(0, this.cornerCooldownSec - planDtSec);
    let followerGapSec = Infinity;
    let gapAheadSec = Infinity;
    let carAlongside = false;
    for (const other of others) {
      if (other.dsSignedM < 0) {
        followerGapSec = Math.min(followerGapSec, -other.dsSignedM / Math.max(8, other.speedMps));
      } else if (other.dsSignedM > 0) {
        gapAheadSec = Math.min(gapAheadSec, other.dsSignedM / Math.max(8, self.speedMps));
      }
      if (Math.abs(other.dsSignedM) < self.carLengthM) carAlongside = true;
    }
    this.mistakes.updatePressure(followerGapSec, planDtSec);
    const speedHere = this.profile.speedAt(self.sM);
    const speedAhead = this.profile.speedAt(self.sM + 70);
    if (
      this.cornerCooldownSec > 0 ||
      self.speedMps <= 15 ||
      speedAhead >= speedHere * 0.8 ||
      context.yellowAhead
    ) {
      return;
    }
    this.cornerCooldownSec = 7;
    const bounds = trackBoundsAt(this.query.baked, self.sM + 70);
    const curvature = this.sampler.curvatureAt(self.sM + 70);
    const outsideRoomM =
      curvature > 0
        ? self.lateralM - bounds.rightM - self.carWidthM / 2
        : bounds.leftM - self.lateralM - self.carWidthM / 2;
    this.mistakes.onCornerApproach({
      skill01: this.skill01,
      gapAheadSec,
      carAlongside,
      outsideRoomM,
    });
  }

  /** Kék zászló, védekezés és aktív hiba felülírásai a taktikai döntésen. */
  private applyOverrides(
    self: AiSelfState,
    others: readonly TacticsOther[],
    line: string,
    reason: string,
    result: HookDecision,
  ): HookDecision {
    const blue = blueFlagDecision({
      self,
      others,
      sampler: this.sampler,
      blueFlag: this.blueFlag,
    });
    if (blue.yielding) {
      return {
        ...result,
        offsetM: blue.offsetM,
        offsetAbsolute: true,
        absoluteLateralM: this.sampler.idealOffsetAt(self.sM) + blue.offsetM,
        throttleCap01: Math.min(result.throttleCap01, blue.throttleCap01),
      };
    }
    let offsetM = result.offsetM;
    let offsetAbsolute = result.offsetAbsolute;
    let absoluteLateralM = result.absoluteLateralM;
    // Védekezés csak ideális íven, előzési szándék nélkül.
    if (line === 'ideal' && reason !== 'side-by-side') {
      const defend = this.defender.update({
        self,
        others,
        sampler: this.sampler,
        desiredSpeedScale: this.skill01,
      });
      if (defend.defending) {
        // Védekezés simított eltolásként (egyetlen ívváltás), nem
        // abszolút célként: a védő nem állít falat a támadó elé.
        offsetM = defend.offsetM;
        offsetAbsolute = true;
        absoluteLateralM = null;
      }
    }
    // Aktív hiba: kifelé sodródó csúcspont.
    const activeMistake = this.mistakes.activeMistake;
    if (activeMistake && activeMistake.apexOffsetM > 0) {
      const curvature = this.sampler.curvatureAt(self.sM + 40);
      if (Math.abs(curvature) > 0.003) {
        offsetM -= Math.sign(curvature) * activeMistake.apexOffsetM;
        if (absoluteLateralM !== null) {
          absoluteLateralM -= Math.sign(curvature) * activeMistake.apexOffsetM;
        }
      }
    }
    return { ...result, offsetM, offsetAbsolute, absoluteLateralM };
  }
}
