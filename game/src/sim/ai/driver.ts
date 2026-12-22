/**
 * AI-vezető (W09 4.4): parancsot ad (DriverCommand), amely ugyanazon a
 * W07 segédrétegen át jut a járműhöz, mint a játékosé. Nem mozgatja a
 * kocsit, nem teleportál, nem kap tapadás-többletet, és a játékos
 * helyzetét nem ismeri: a közeli autók listájában nincs játékos-jelölés,
 * így gumiszalag szerkezetileg sem építhető bele (DEF-018).
 *
 * Ívkövetés tiszta követéssel (pure pursuit) ívhosszban mért
 * előretekintéssel; hosszirányú PI előrecsatolással és
 * telítésvédelemmel; tervezés (ütközéskerülés, oldaleltolás) minden
 * negyedik lépésben; visszatérés pályaelhagyás, megpördülés és
 * beragadás után teleport nélkül.
 */

import { Prng } from '../../core/prng';
import type { DriverCommand } from '../input/types';
import type { TrackQuery } from '../track/query';
import { DEFAULT_AI_PARAMS, type AiParams, type AiSkill } from './params';
import {
  clamp,
  wrapAngle,
  wrapS,
  type AiBehavior,
  type AiDebugState,
  type AiRaceContext,
  type AiSelfState,
  type NearbyCar,
} from './types';

export { wrapS } from './types';
export type { AiBehavior, AiDebugState, AiRaceContext, AiSelfState, NearbyCar } from './types';
import type { SpeedProfile } from './speed-profile';
import { trackBoundsAt } from './speed-profile';
import { stuckRecoveryDecision } from './congestion';
import { DriverTacticsHook } from './driver-hook';
import type { OwnDashboard } from './mistakes';

export class AiDriver {
  readonly debug: AiDebugState = {
    behavior: 'grid',
    targetSM: 0,
    targetLateralM: 0,
    targetSpeedMps: 0,
    lateralOffsetM: 0,
    trafficCapMps: Infinity,
    resetRequested: false,
  };
  private readonly query: TrackQuery;
  private readonly profile: SpeedProfile;
  private readonly params: AiParams;
  private readonly skill: AiSkill;
  private readonly reactionSec: number;
  private readonly noisePhase: number;
  /** Egyéni ív-eltérés [m]: a mezőny nem egyetlen pontra konvergál. */
  private readonly lineBiasM: number;
  private gridLateralM: number | null = null;
  private readonly noisePeriodSec: number;
  private stepCount = 0;
  private timeSec = 0;
  private integral = 0;
  private pedalMode: 'throttle' | 'brake' | 'coast' = 'coast';
  private plannedOffsetM = 0;
  private currentOffsetM = 0;
  private plannedCapMps = Infinity;
  private minLateralM = -Infinity;
  private maxLateralM = Infinity;
  private stuckTimerSec = 0;
  private reverseTimerSec = 0;
  private reverseCooldownSec = 0;
  private stuckCount = 0;
  private lastStuckTimeSec = -100;
  private readonly targetPos = { x: 0, y: 0, z: 0 };
  // W10 AI v2 kampó: taktika, védekezés, hibamodell, műszerfal.
  private readonly hook: DriverTacticsHook;
  private plannedOffsetAbsolute = false;
  private plannedAbsoluteLateralM: number | null = null;
  private currentAbsoluteLateralM: number | null = null;
  private throttleCap01 = 1;
  private readonly aheadPos = { x: 0, y: 0, z: 0 };

  constructor(
    query: TrackQuery,
    profile: SpeedProfile,
    skill: AiSkill,
    seed: number,
    carId: number,
    params: AiParams = DEFAULT_AI_PARAMS,
  ) {
    this.query = query;
    this.profile = profile;
    this.skill = skill;
    this.params = params;
    const prng = new Prng(seed).fork('ai').fork(`car-${carId}`);
    this.reactionSec = prng.nextRange(skill.reactionMinSec, skill.reactionMaxSec);
    this.noisePhase = prng.nextRange(0, Math.PI * 2);
    this.noisePeriodSec = prng.nextRange(17, 31);
    this.lineBiasM = prng.nextRange(-1.1, 1.1);
    this.hook = new DriverTacticsHook(query, profile, skill.skill01, seed, carId);
  }

  /** Saját műszerfal (gumi/üzemanyag) — a párhuzamos rendszerek kampója. */
  setDashboard(dashboard: OwnDashboard | null): void {
    this.hook.setDashboard(dashboard);
  }

  /** Kék zászló jelzése a versenybírótól (lekörözött autó). */
  setBlueFlag(blueFlag: boolean): void {
    this.hook.setBlueFlag(blueFlag);
  }

  get reactionTimeSec(): number {
    return this.reactionSec;
  }

  step(
    self: AiSelfState,
    nearby: readonly NearbyCar[],
    context: AiRaceContext,
    dtSec: number,
    out: DriverCommand,
  ): void {
    this.stepCount += 1;
    this.timeSec += dtSec;
    out.handbrake = 0;
    out.drs = false;
    out.gearRequest = 0;
    if (!context.driveEnabled || context.lightsOutAgeSec < this.reactionSec) {
      this.debug.behavior = 'grid';
      out.steer = 0;
      out.throttle = context.driveEnabled ? 0 : 0.35; // motor pörgetése, hajtás nélkül
      out.brake = context.driveEnabled ? 0 : 0.7;
      return;
    }
    if (this.stepCount % this.params.planningIntervalSteps === 0) {
      this.plan(self, nearby, context, dtSec);
    }
    const behavior = this.updateBehavior(self, dtSec);
    this.debug.behavior = behavior;
    if (behavior === 'spin-stop') {
      out.steer = 0;
      out.throttle = 0;
      out.brake = 1;
      return;
    }
    if (behavior === 'reverse' || behavior === 'stuck-reverse') {
      this.reverseCommand(self, out);
      return;
    }
    this.raceCommand(self, context, dtSec, out);
  }

  private updateBehavior(self: AiSelfState, dtSec: number): AiBehavior {
    if (this.reverseTimerSec > 0) {
      this.reverseTimerSec -= dtSec;
      return this.debug.behavior === 'stuck-reverse' ? 'stuck-reverse' : 'reverse';
    }
    this.reverseCooldownSec = Math.max(0, this.reverseCooldownSec - dtSec);
    // Beragadás minden másnál előbbre való: falnál tolatva is észleljük.
    if (this.checkStuck(self, dtSec)) return 'stuck-reverse';
    const spun =
      (Math.abs(self.bodySlipRad) > this.params.spinSlipRad && self.speedMps > 4) ||
      self.forwardSpeedMps < -3;
    if (spun) return 'spin-stop';
    const headingError = Math.abs(wrapAngle(this.trackHeadingRad(self.sM) - self.headingRad));
    if (headingError > 1.25 && self.speedMps < 3 && this.reverseCooldownSec <= 0) {
      this.reverseTimerSec = 1.6;
      this.reverseCooldownSec = 5;
      return 'reverse';
    }
    return self.offTrack ? 'recover' : 'race';
  }

  private checkStuck(self: AiSelfState, dtSec: number): boolean {
    if (self.speedMps >= this.params.stuckSpeedMps || this.timeSec <= 4) {
      this.stuckTimerSec = 0;
      return false;
    }
    this.stuckTimerSec += dtSec;
    if (this.stuckTimerSec < this.params.stuckMinSec) return false;
    this.stuckTimerSec = 0;
    this.stuckCount = this.timeSec - this.lastStuckTimeSec < 12 ? this.stuckCount + 1 : 1;
    this.lastStuckTimeSec = this.timeSec;
    if (this.stuckCount >= 3) this.debug.resetRequested = true;
    this.reverseTimerSec = 1.8;
    this.reverseCooldownSec = 5;
    return true;
  }

  private trackHeadingRad(sM: number): number {
    this.query.positionAt(sM, 0, this.targetPos);
    this.query.positionAt(sM + 10, 0, this.aheadPos);
    return Math.atan2(this.aheadPos.x - this.targetPos.x, -(this.aheadPos.z - this.targetPos.z));
  }

  private reverseCommand(self: AiSelfState, out: DriverCommand): void {
    const headingError = wrapAngle(this.trackHeadingRad(self.sM) - self.headingRad);
    // Beragadás-feloldás: mögöttünk álló autóba nem tolatunk (W10 4.8).
    const recovery = stuckRecoveryDecision(self, this.hook.lastOthers, this.hook.sampler);
    if (recovery.action === 'wait' && this.debug.behavior === 'stuck-reverse') {
      out.gearRequest = 0;
      out.throttle = 0;
      out.brake = 1;
      out.steer = 0;
      return;
    }
    out.gearRequest = self.gear === -1 ? 0 : -1;
    out.throttle = self.gear === -1 ? 0.55 : 0;
    out.brake = 0;
    // Tolatás közben a kormány fordítva forgatja az orrot a pályairány felé.
    out.steer = clamp(-headingError * 1.4 + recovery.steerBias * 0.5, -1, 1);
    if (Math.abs(headingError) < 0.5 && this.debug.behavior === 'reverse') {
      this.reverseTimerSec = 0;
      out.gearRequest = 1;
    }
  }

  private raceCommand(
    self: AiSelfState,
    context: AiRaceContext,
    dtSec: number,
    out: DriverCommand,
  ): void {
    const params = this.params;
    const lookaheadM = clamp(
      self.speedMps * params.lookaheadTimeSec,
      self.offTrack ? 22 : params.lookaheadMinM,
      params.lookaheadMaxM,
    );
    const targetSM = wrapS(self.sM + lookaheadM, this.query.lengthM);
    const lineOffsetM = this.profile.offsetAt(targetSM);
    // Az oldaleltolás simítva változik: nincs hirtelen sávrántás.
    const offsetRate = 1.6 * dtSec;
    this.currentOffsetM += clamp(
      this.plannedOffsetM - this.currentOffsetM,
      -offsetRate,
      offsetRate,
    );
    let targetLateralM =
      lineOffsetM + (this.plannedOffsetAbsolute ? 0 : this.lineBiasM) + this.currentOffsetM;
    if (this.plannedAbsoluteLateralM !== null) {
      // Abszolút cél-oldalpozíció (előzés/térhagyás): az ideális ív
      // oldalmozgása nem viszi magával a célt a másik autó felé.
      if (this.currentAbsoluteLateralM === null) {
        this.currentAbsoluteLateralM = self.lateralM;
      }
      const absoluteRate = 3 * dtSec;
      this.currentAbsoluteLateralM += clamp(
        this.plannedAbsoluteLateralM - this.currentAbsoluteLateralM,
        -absoluteRate,
        absoluteRate,
      );
      targetLateralM = this.currentAbsoluteLateralM;
    } else {
      this.currentAbsoluteLateralM = null;
    }
    // Rajtsáv-tartás: az első másodpercekben mindenki a saját sávjában
    // marad, és fokozatosan olvad az ideális ívre (tömeges rajtütközés ellen).
    if (this.gridLateralM === null) this.gridLateralM = self.lateralM;
    const startBlend = clamp(context.lightsOutAgeSec / 7, 0, 1);
    if (startBlend < 1) {
      const blend = startBlend * startBlend;
      targetLateralM = this.gridLateralM * (1 - blend) + targetLateralM * blend;
    }
    const bounds = trackBoundsAt(this.query.baked, targetSM);
    const halfWidth = self.carWidthM / 2 + 0.3;
    targetLateralM = clamp(targetLateralM, bounds.rightM + halfWidth, bounds.leftM - halfWidth);
    if (self.offTrack) {
      // Fokozatos visszatérés: a célpont oldalban legfeljebb 5 m-rel tér el,
      // így az autó nem vág át merőlegesen a pályán.
      targetLateralM = clamp(targetLateralM, self.lateralM - 5, self.lateralM + 5);
    }
    // Mellette haladó autó térhagyásán belülre soha nem kormányoz: a
    // cél-oldalpozíció a másik autóhoz mért határon belül marad.
    targetLateralM = clamp(targetLateralM, this.minLateralM, this.maxLateralM);
    targetLateralM = clamp(targetLateralM, bounds.rightM + halfWidth, bounds.leftM - halfWidth);
    this.query.positionAt(targetSM, targetLateralM, this.targetPos);
    out.steer = this.steerToward(self, lineOffsetM);
    out.throttle = 0;
    out.brake = 0;
    this.longitudinal(self, context, dtSec, out);
    this.debug.targetSM = targetSM;
    this.debug.targetLateralM = targetLateralM;
    this.debug.lateralOffsetM = this.currentOffsetM;
    this.debug.trafficCapMps = this.plannedCapMps;
  }

  private steerToward(self: AiSelfState, lineOffsetAtTargetM: number): number {
    const dx = this.targetPos.x - self.posXM;
    const dz = this.targetPos.z - self.posZM;
    const fwdX = Math.sin(self.headingRad);
    const fwdZ = -Math.cos(self.headingRad);
    const rightX = Math.cos(self.headingRad);
    const rightZ = Math.sin(self.headingRad);
    const xLocal = dx * fwdX + dz * fwdZ;
    const yRight = dx * rightX + dz * rightZ;
    const denom = Math.max(4, xLocal * xLocal + yRight * yRight);
    const curvature = (2 * yRight) / denom;
    const lateralErrorLeftM = self.lateralM - this.profile.offsetAt(self.sM);
    void lineOffsetAtTargetM;
    const steerAngleRad =
      Math.atan(curvature * self.wheelbaseM) +
      ((this.params.lateralErrorGainRadPerM * lateralErrorLeftM) / Math.max(6, self.speedMps)) * 6;
    // Kormányigény-plafon: a kért görbület nem lépheti túl a tapadási
    // burkot, különben az első gumik telítődnek és az autó egyenesen
    // csúszik ki (a nagyobb kormány csak ront rajta).
    const v = Math.max(6, self.speedMps);
    const maxSteerAngleRad =
      Math.atan((self.wheelbaseM * self.maxLateralAccelMps2) / (v * v)) + 0.035;
    const capped = clamp(steerAngleRad, -maxSteerAngleRad, maxSteerAngleRad);
    return clamp(capped / self.maxSteerAngleRad, -1, 1);
  }

  private targetSpeedMps(self: AiSelfState, context: AiRaceContext): number {
    const profile = this.profile;
    const here = profile.speedAt(self.sM);
    const ahead = profile.speedAt(self.sM + 12);
    // Fékbátorság: csökkenő profilnál a célsebesség későbbi pontból jön.
    let base = ahead < here ? profile.speedAt(self.sM - this.skill.brakeCourageM) : here;
    // Előretekintő fékezés: a célsebesség a közelgő profil-minimumot is
    // figyelembe veszi, így a fékezés nem a kanyarba csúszik (kombinált
    // tapadás). A fékbátorság ezt a pontot tolja későbbre.
    const previewM = Math.max(0, self.speedMps * 0.3 - this.skill.brakeCourageM);
    base = Math.min(base, profile.speedAt(self.sM + previewM));
    // Ívről letérve a vezető visszavesz: nagyobb oldalhiba, kisebb célsebesség.
    const lateralErrorM = Math.abs(self.lateralM - profile.offsetAt(self.sM));
    base *= clamp(1 - 0.025 * Math.max(0, lateralErrorM - 1.5), 0.82, 1);
    const noise =
      1 +
      this.skill.consistencyNoise01 *
        Math.sin((2 * Math.PI * this.timeSec) / this.noisePeriodSec + this.noisePhase);
    let target = base * this.skill.skill01 * noise;
    target *= this.hook.dashboardProfileScale();
    const activeMistake = this.hook.activeMistake;
    if (activeMistake) target *= activeMistake.targetSpeedScale;
    if (self.offTrack) target = Math.min(target, 12);
    // Nagy úszási szögnél gázelvétel: a vezető nem erőlteti a csúszást.
    if (Math.abs(self.bodySlipRad) > 0.22) target *= 0.88;
    if (context.yellowAhead) target = Math.min(target, Math.max(14, target * 0.72));
    target = Math.min(target, this.plannedCapMps);
    return target;
  }

  private longitudinal(
    self: AiSelfState,
    context: AiRaceContext,
    dtSec: number,
    out: DriverCommand,
  ): void {
    const params = this.params;
    const target = this.targetSpeedMps(self, context);
    this.debug.targetSpeedMps = target;
    const error = target - self.forwardSpeedMps;
    const feedforwardAccel = this.profile.accelAt(self.sM) * this.skill.skill01;
    // Telítésvédelem: az integrátor csak nem telített állapotban nő.
    const unsaturated = Math.abs(error) < 6;
    if (unsaturated) {
      this.integral = clamp(this.integral + error * dtSec, -8, 8);
    }
    const demand =
      feedforwardAccel * params.throttlePerAccelMps2 +
      error * params.speedKpPerMps +
      this.integral * params.speedKiPerM;
    if (error > params.pedalHysteresisMps) this.pedalMode = 'throttle';
    else if (error < -params.pedalHysteresisMps) this.pedalMode = 'brake';
    else if (Math.abs(error) < 0.12) this.pedalMode = 'coast';
    if (this.pedalMode === 'brake' && error < 0) {
      out.brake = clamp(-demand * 1.15 + Math.min(0.6, -error * 0.12), 0, 1);
      // Forgalmi plafon felett határozott fékezés, nem csak PI-követés.
      if (self.forwardSpeedMps > this.plannedCapMps + 0.5) {
        out.brake = Math.max(out.brake, 0.45);
      }
      out.throttle = 0;
    } else if (this.pedalMode === 'throttle' || error > 0) {
      out.throttle = clamp(Math.max(demand, 0.12), 0, 1);
      out.brake = 0;
    } else {
      out.throttle = clamp(demand, 0, 0.6);
      out.brake = 0;
    }
    this.applyThrottleCaps(self, target, out);
  }

  private applyThrottleCaps(self: AiSelfState, target: number, out: DriverCommand): void {
    // Nagy kormányigénynél és úszásnál gázkorlát: a hajtás ne tolja ki
    // az elejét és ne pörgesse meg a hátulját lassú kanyarokból.
    if (self.speedMps > 10 && Math.abs(out.steer) > 0.24)
      out.throttle = Math.min(out.throttle, 0.2);
    else if (self.speedMps > 10 && Math.abs(out.steer) > 0.15) {
      out.throttle = Math.min(out.throttle, 0.4);
    }
    if (Math.abs(self.bodySlipRad) > 0.12) out.throttle = Math.min(out.throttle, 0.3);
    // Kombinált tapadás: kanyarban a gáz a súrlódási kör maradékáig mehet.
    const curvatureHere = Math.abs(
      this.profile.curvaturePerM[
        Math.floor(wrapS(self.sM, this.query.lengthM) / this.profile.sampleStepM) %
          this.profile.curvaturePerM.length
      ] as number,
    );
    const latRatio = clamp(
      (self.speedMps * self.speedMps * curvatureHere) / Math.max(4, self.maxLateralAccelMps2),
      0,
      1,
    );
    const throttleCap = Math.sqrt(Math.max(0, 1 - latRatio * latRatio * 0.72)) + 0.18;
    out.throttle = Math.min(out.throttle, throttleCap);
    // Álló helyzetből indulás: határozott gáz (rajt, visszaállás).
    if (self.forwardSpeedMps < 2 && target > 5) out.throttle = Math.max(out.throttle, 0.75);
    // Forgalmi plafon: a gáz is korlátozott, nem csak a fék avatkozik be,
    // különben a követő autó a rajt után az előtte haladóba gyorsul.
    out.throttle = Math.min(out.throttle, this.throttleCap01);
    if (Number.isFinite(this.plannedCapMps)) {
      const headroom = this.plannedCapMps - self.forwardSpeedMps;
      out.throttle *= clamp((headroom + 3) / 5, 0, 1);
      if (headroom < -0.5) out.throttle = 0;
    }
  }

  /**
   * Tervezés (W10 4.8): a taktika-kampó döntése ív-eltolásról,
   * sebességplafonról és gázplafonról.
   */
  private plan(
    self: AiSelfState,
    nearby: readonly NearbyCar[],
    context: AiRaceContext,
    dtSec: number,
  ): void {
    const decision = this.hook.plan({
      self,
      nearby,
      context,
      nowSec: this.timeSec,
      planDtSec: dtSec * this.params.planningIntervalSteps,
    });
    if (decision.absoluteLateralM === null && this.plannedAbsoluteLateralM !== null) {
      // Visszatérés az ideális ívre ugrás nélkül: az eltolás-simítás a
      // jelenlegi oldalpozícióról indul visszafelé.
      this.currentOffsetM = clamp(
        self.lateralM - this.profile.offsetAt(self.sM) - this.lineBiasM,
        -4,
        4,
      );
    }
    this.plannedOffsetM = decision.offsetM;
    this.plannedCapMps = decision.capMps;
    this.plannedOffsetAbsolute = decision.offsetAbsolute;
    this.plannedAbsoluteLateralM = decision.absoluteLateralM;
    this.throttleCap01 = decision.throttleCap01;
    this.minLateralM = decision.minLateralM;
    this.maxLateralM = decision.maxLateralM;
  }
}
