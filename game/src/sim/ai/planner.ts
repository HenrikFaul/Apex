/**
 * Előzés-tervező elköteleződéssel és hiszterézissel (W10 4.8).
 */

import {
  canReturnToIdeal,
  congestionCapMps,
  sideBySideOffsetM,
  sideBySideOther,
} from './congestion';
import { evaluateCandidates } from './tactics';
import {
  DEFAULT_TACTICS_PARAMS,
  overtakeAllowedHere,
  sectionInfo,
  type LineCandidate,
  type TacticalLine,
  type TacticsDecision,
  type TacticsOther,
  type TacticsParams,
  type TacticsSelf,
  type TrackSampler,
} from './tactics-types';
import { clamp } from './types';

interface PlanContext {
  nowSec: number;
  self: TacticsSelf;
  others: readonly TacticsOther[];
  sampler: TrackSampler;
  candidates: readonly LineCandidate[];
  current: LineCandidate;
  queueLength: number;
  mayOvertake: boolean;
  allowOvertake: boolean;
  desiredSpeedScale: number;
}

type ChosenLine = { chosen: LineCandidate; reason: TacticsDecision['reason'] };

/** Támadás-indítás: ekkora potenciális zárásnál már érdemes ívet váltani. */
const ATTACK_MIN_CLOSING_MPS = 2.2;
/** Támadás csak ekkora résen belül indul (messzebbről a plafon zár). */
const ATTACK_MAX_GAP_M = 48;
/** Oldalíven a kemény fékplafon feltételezett lassulása [m/s²]. */
const ATTACK_BRAKE_MPS2 = 4;

/**
 * Folyosó: az egyéni íveltérések és az ideális ív oldalmozgása miatt
 * a sorban álló autók oldaltávolsága akár 4 m is lehet; szűk
 * folyosóval a sor láthatatlan lenne a tervezőnek.
 */
function corridorAhead(self: TacticsSelf, others: readonly TacticsOther[]): TacticsOther[] {
  return others
    .filter(
      (o) =>
        o.dsSignedM > 0 &&
        o.dsSignedM < 70 &&
        Math.abs(o.lateralM - self.lateralM) < (self.carWidthM + o.widthM) / 2 + 2.2,
    )
    .sort((a, b) => a.dsSignedM - b.dsSignedM);
}

/**
 * Előzés-tervező elköteleződéssel és hiszterézissel (W10 4.8): a
 * választott ívet legalább commitmentSec ideig tartja (kivéve, ha
 * megvalósíthatatlanná válik); az indítási és megszakítási küszöb
 * eltér, így a döntés nem villog.
 */
export class TacticsPlanner {
  private line: TacticalLine = 'ideal';
  private committedUntilSec = -Infinity;
  /** Folyamatban lévő előzés célpontja: amíg előttünk van, az oldalívet
   *  tartjuk (a költségmodell önmagában túl korán megszakítaná). */
  private attackCarId: number | null = null;
  private lastAttackSwitchSec = -Infinity;
  private readonly params: TacticsParams;

  constructor(params: TacticsParams = DEFAULT_TACTICS_PARAMS) {
    this.params = params;
  }

  get currentLine(): TacticalLine {
    return this.line;
  }

  plan(args: {
    nowSec: number;
    self: TacticsSelf;
    others: readonly TacticsOther[];
    sampler: TrackSampler;
    desiredSpeedScale: number;
    allowOvertake: boolean;
  }): TacticsDecision {
    const { nowSec, self, others, sampler } = args;
    const params = this.params;
    const candidates = evaluateCandidates(self, others, sampler, args.desiredSpeedScale, params);
    const current = candidates.find((c) => c.line === this.line) as LineCandidate;
    const section = sectionInfo(sampler, self.sM, clamp(self.speedMps * 1.6, 35, 90));
    const technical = section.maxCurvaturePerM > params.overtakeMaxCurvaturePerM;

    // Egymás mellett: a térhagyás mindent felülír.
    const beside = sideBySideOther(self, others);
    if (beside) return this.besideDecision(beside, self, sampler, candidates);

    const aheadInCorridor = corridorAhead(self, others);
    const ctx = this.planContext(args, candidates, current, aheadInCorridor.length);
    const attack = this.attackDecision(ctx, aheadInCorridor[0] ?? null, technical);
    const technicalAhead =
      technical && this.line !== 'ideal' && canReturnToIdeal(self, others, sampler);
    const committed = nowSec < this.committedUntilSec && current.feasible && !technicalAhead;
    const { chosen, reason } =
      attack ??
      (committed
        ? { chosen: current, reason: 'committed' as const }
        : this.chooseLine(ctx, aheadInCorridor[0] ?? null));
    const cap = this.followCap(ctx, chosen, aheadInCorridor[0] ?? null, technical, reason);
    return {
      line: this.line,
      offsetM: chosen.offsetM,
      capMps: cap.capMps,
      committedUntilSec: this.committedUntilSec,
      candidates,
      reason: cap.reason,
    };
  }

  private planContext(
    args: {
      nowSec: number;
      self: TacticsSelf;
      others: readonly TacticsOther[];
      sampler: TrackSampler;
      desiredSpeedScale: number;
      allowOvertake: boolean;
    },
    candidates: LineCandidate[],
    current: LineCandidate,
    queueLength: number,
  ): PlanContext {
    return {
      nowSec: args.nowSec,
      self: args.self,
      others: args.others,
      sampler: args.sampler,
      candidates,
      current,
      queueLength,
      mayOvertake:
        args.allowOvertake &&
        queueLength < this.params.queueCarCount &&
        overtakeAllowedHere(args.self, args.sampler, this.params),
      allowOvertake: args.allowOvertake,
      desiredSpeedScale: args.desiredSpeedScale,
    };
  }

  private besideDecision(
    beside: TacticsOther,
    self: TacticsSelf,
    sampler: TrackSampler,
    candidates: readonly LineCandidate[],
  ): TacticsDecision {
    const { offsetM, roomOk } = sideBySideOffsetM(self, beside, sampler, this.params);
    return {
      line: this.line,
      offsetM,
      // Nincs hely: engedünk, mögé sorolunk.
      capMps: roomOk ? Infinity : Math.max(4, beside.speedMps - 2.5),
      committedUntilSec: this.committedUntilSec,
      candidates,
      reason: 'side-by-side',
    };
  }

  private followCap(
    ctx: PlanContext,
    chosen: LineCandidate,
    nearestAhead: TacticsOther | null,
    technical: boolean,
    reason: TacticsDecision['reason'],
  ): { capMps: number; reason: TacticsDecision['reason'] } {
    if (chosen.line === 'ideal') {
      return this.idealFollowCap(ctx, chosen, nearestAhead, technical, reason);
    }
    return this.sideFollowCap(ctx, reason);
  }

  /** Az előrejelzés szerint útban lévő (blokkoló) autó, ha van. */
  private blockedByCar(ctx: PlanContext, chosen: LineCandidate): TacticsOther | null {
    if (chosen.blockedByCarId === null) return null;
    return ctx.others.find((o) => o.carId === chosen.blockedByCarId && o.dsSignedM > 0) ?? null;
  }

  /**
   * Egy előttünk lévő autóra vonatkozó plafon ideális íven. Széles
   * oldaltávolságnál nem torlódás-plafon (az mezőnyben láncreakciót
   * okozna), csak zárás-korlát: a sávok a fékezési zónában
   * összeérhetnek.
   */
  private capForOtherAhead(
    ctx: PlanContext,
    other: TacticsOther,
    blockedBy: TacticsOther | null,
    technical: boolean,
  ): number | null {
    if (other.dsSignedM <= 0 || other.dsSignedM >= 70) return null;
    const latDiffM = Math.abs(other.lateralM - ctx.self.lateralM);
    if (latDiffM >= (ctx.self.carWidthM + other.widthM) / 2 + 2.2) return null;
    if (latDiffM < 2.9 || other === blockedBy) {
      return congestionCapMps({
        self: ctx.self,
        ahead: other,
        technical,
        queueLength: ctx.queueLength,
        params: this.params,
      });
    }
    return other.speedMps + clamp((other.dsSignedM - 8) * 0.4, 0, 10);
  }

  /**
   * Támadás-előkészítés: egyetlen autó előttünk, érdemi tempóelőny,
   * nincs sárga/rajtfázis — technikai szakaszon is zárhatunk
   * ütőtávolságra (~12 m), hogy az előzés a következő egyenesen
   * indulhasson és ott be is fejeződhessen, ne a kanyarbejáratnál
   * érjen egymás mellé a két autó. Sorban (queueLength >= 2) és
   * hajszálkanyarban marad a torlódás-plafon.
   */
  private preparationCap(ctx: PlanContext, followTarget: TacticsOther, capMps: number): number {
    const desiredSpeedMps = ctx.sampler.profileSpeedAt(ctx.self.sM) * ctx.desiredSpeedScale;
    const potentialMps = desiredSpeedMps - followTarget.speedMps;
    const fastSection =
      Math.abs(ctx.sampler.curvatureAt(ctx.self.sM)) <= 0.008 && ctx.self.speedMps >= 25;
    const preparing =
      ctx.allowOvertake &&
      ctx.queueLength === 1 &&
      potentialMps >= ATTACK_MIN_CLOSING_MPS &&
      // Gyorsítás-limitált fázisban a profilkülönbség nem tempóelőny.
      ctx.self.speedMps >= desiredSpeedMps * 0.82 &&
      followTarget.dsSignedM <= 55 &&
      fastSection;
    if (!preparing) return capMps;
    const strikeCapMps = followTarget.speedMps + clamp((followTarget.dsSignedM - 12) * 0.5, 0, 8);
    return Math.max(capMps, Math.min(desiredSpeedMps, strikeCapMps));
  }

  private idealFollowCap(
    ctx: PlanContext,
    chosen: LineCandidate,
    nearestAhead: TacticsOther | null,
    technical: boolean,
    reason: TacticsDecision['reason'],
  ): { capMps: number; reason: TacticsDecision['reason'] } {
    // Plafon minden előttünk lévő autóra, nem csak a legközelebbire:
    // a kipördült/oldalban eltolt lassú autó is fékezésre késztet,
    // különben a sor mögötte érkezők belehajtanak. Rajt után a sávok
    // összeolvadnak, a még oldalban eltolt autó is elénk kerül.
    const blockedBy = this.blockedByCar(ctx, chosen);
    const followTarget = nearestAhead ?? blockedBy;
    if (!followTarget) return { capMps: Infinity, reason };
    let capMps = Infinity;
    for (const other of ctx.others) {
      const otherCapMps = this.capForOtherAhead(ctx, other, blockedBy, technical);
      if (otherCapMps !== null) capMps = Math.min(capMps, otherCapMps);
    }
    if (!Number.isFinite(capMps)) return { capMps, reason };
    capMps = this.preparationCap(ctx, followTarget, capMps);
    const followReason =
      reason === 'free'
        ? ctx.queueLength >= this.params.queueCarCount
          ? 'queue'
          : 'follow'
        : reason;
    return { capMps, reason: followReason };
  }

  private sideFollowCap(
    ctx: PlanContext,
    reason: TacticsDecision['reason'],
  ): { capMps: number; reason: TacticsDecision['reason'] } {
    // Oldalíven előzés közben NEM a torlódás-plafon érvényes: az a
    // kívánt követési résre (akár 30 m+) parkolná vissza a támadót,
    // és az előzés soha nem érne az előzendő autó mellé. Helyette
    // csak az útban lévő (oldalban átfedő) autóra vonatkozik kemény
    // fékplafon: a zárás soha ne igényeljen ATTACK_BRAKE_MPS2-nél
    // erősebb fékezést. Oldalban szabad folyosóban nincs plafon.
    let capMps = Infinity;
    for (const other of ctx.others) {
      if (other.dsSignedM <= 0) continue;
      const latDiffM = Math.abs(other.lateralM - ctx.self.lateralM);
      // Zárási korlát a minimális térhagyás + lag-ráhagyás alatt;
      // kemény fékplafon csak valódi átfedés-közeli oldaltérnél.
      const corridorM =
        (ctx.self.carWidthM + other.widthM) / 2 + this.params.sideBySideExtraM + 1.2;
      if (latDiffM < corridorM - 0.6) {
        const minGapM = (ctx.self.carLengthM + other.lengthM) / 2 + 2.5;
        const hardCapMps =
          other.speedMps +
          Math.sqrt(Math.max(0, 2 * ATTACK_BRAKE_MPS2 * Math.max(0, other.dsSignedM - minGapM)));
        capMps = Math.min(capMps, hardCapMps);
      }
      // Amíg az oldal-térhagyás nem állt be, a hosszirányú zárás is
      // korlátozott: nem érkezünk nagy sebességkülönbséggel az
      // előzendő autó hátsó sarkához szűk oldaltérrel. A megengedett
      // zárás a réssel nő: messziről még van idő a térhagyás
      // beállására.
      if (other.dsSignedM < 45 && latDiffM < corridorM + 1.1) {
        const closingAllowanceMps =
          clamp((other.dsSignedM - 5) * 0.6, 0, 8) +
          clamp((latDiffM - (corridorM - 0.6)) * 4, 0, 4);
        capMps = Math.min(capMps, other.speedMps + closingAllowanceMps);
      }
    }
    return { capMps, reason };
  }

  /**
   * Előzés indítása és tartása potenciális zárás alapján.
   *
   * A jelölt-költségmodell önmagában nem indít előzést követési résről:
   * az előrejelzés az ideális íven késői fékezéssel, időveszteség
   * nélkül zárhat a lassabb autóra, az oldalív viszont eltolási
   * veszteséget fizet, így a költségelőny csak ütközés-közeli résnél
   * éri el az indítási küszöböt — oda viszont a torlódás-plafon
   * (kívánt rés akár 30 m+) soha nem engedi a támadót. A két réteg
   * így kölcsönösen blokkolná az előzést. Ezért: ha egyetlen autó van
   * előttünk a folyosóban, a szakasz előzésre alkalmas (széles,
   * egyenes, nincs sor/sárga), és a saját célsebességünk érdemben
   * nagyobb az előttünk haladó sebességénél, oldalívet választunk és
   * azt tartjuk, amíg a célpont előttünk van. Ez nem rejtett előny:
   * csak a saját sebességprofilunkat és az előttünk haladó helyzetét/
   * sebességét használjuk, ugyanazt, amit a vezető lát.
   */
  private attackDecision(
    ctx: PlanContext,
    nearestAhead: TacticsOther | null,
    technical: boolean,
  ): ChosenLine | null {
    if (this.attackCarId !== null && this.line !== 'ideal') {
      const target = ctx.others.find((o) => o.carId === this.attackCarId) ?? null;
      const continued = this.continueAttack(ctx, target, technical);
      if (continued) return continued;
    }
    return this.startAttack(ctx, nearestAhead);
  }

  private attackAbort(ctx: PlanContext, target: TacticsOther, technical: boolean): boolean {
    const desiredSpeedMps = ctx.sampler.profileSpeedAt(ctx.self.sM) * ctx.desiredSpeedScale;
    const potentialMps = desiredSpeedMps - target.speedMps;
    return (
      canReturnToIdeal(ctx.self, ctx.others, ctx.sampler) &&
      // Kanyarig nem értünk mellé: megszakítjuk, nem erőltetjük
      // egymás mellett a kanyarban; ütőtávolságról újrapróbáljuk.
      ((technical && target.dsSignedM > 7) ||
        (ctx.queueLength >= this.params.queueCarCount && target.dsSignedM > 20) ||
        target.dsSignedM > 55 ||
        (target.dsSignedM > 22 && potentialMps < 0.7) ||
        (!ctx.current.feasible && target.dsSignedM > 12))
    );
  }

  /**
   * Switchback: a védő lezárta a támadott oldalt (a térhagyás
   * összeomlott, miközben még mögötte vagyunk) — átmegyünk a szabad
   * oldalra, nem erőltetjük a lezárt ívet a kanyarba.
   */
  private switchback(ctx: PlanContext, target: TacticsOther): ChosenLine | null {
    const latDiffM = Math.abs(target.lateralM - ctx.self.lateralM);
    const blocked =
      target.dsSignedM > 7 &&
      target.dsSignedM < 18 &&
      latDiffM < 2.4 &&
      ctx.nowSec - this.lastAttackSwitchSec > 4;
    if (!blocked) return null;
    const otherSide = ctx.candidates.find(
      (c) => c.line !== 'ideal' && c.line !== this.line && c.feasible && !c.conflict,
    );
    if (!otherSide) return null;
    const otherSideLatM = ctx.sampler.idealOffsetAt(ctx.self.sM) + otherSide.offsetM;
    if (Math.abs(otherSideLatM - target.lateralM) <= 3) return null;
    this.line = otherSide.line;
    this.lastAttackSwitchSec = ctx.nowSec;
    this.committedUntilSec = ctx.nowSec + this.params.commitmentSec;
    return { chosen: otherSide, reason: 'overtake' };
  }

  private continueAttack(
    ctx: PlanContext,
    target: TacticsOther | null,
    technical: boolean,
  ): ChosenLine | null {
    const passed = target !== null && target.dsSignedM < -ctx.self.carLengthM;
    if (target === null || passed) {
      this.attackCarId = null; // kész vagy eltűnt: normál ívválasztás
      return null;
    }
    if (target.dsSignedM <= 0) {
      // Mellette vagyunk: a side-by-side térhagyás felülír, itt tartjuk az ívet.
      return { chosen: ctx.current, reason: 'overtake' };
    }
    if (this.attackAbort(ctx, target, technical)) {
      this.attackCarId = null;
      this.line = 'ideal';
      this.committedUntilSec = ctx.nowSec + this.params.commitmentSec;
      const ideal = ctx.candidates.find((c) => c.line === 'ideal') as LineCandidate;
      return { chosen: ideal, reason: 'queue' };
    }
    return this.switchback(ctx, target) ?? { chosen: ctx.current, reason: 'overtake' };
  }

  private bestSideCandidate(ctx: PlanContext): LineCandidate | null {
    let best: LineCandidate | null = null;
    for (const candidate of ctx.candidates) {
      if (candidate.line === 'ideal' || !candidate.feasible || candidate.conflict) continue;
      if (best === null || candidate.costSec < best.costSec) best = candidate;
    }
    return best;
  }

  private attackStartAllowed(
    ctx: PlanContext,
    nearestAhead: TacticsOther | null,
    desiredSpeedMps: number,
  ): nearestAhead is TacticsOther {
    if (this.line !== 'ideal' || nearestAhead === null || !ctx.mayOvertake) return false;
    if (ctx.queueLength !== 1 || nearestAhead.dsSignedM > ATTACK_MAX_GAP_M) return false;
    if (ctx.self.speedMps < 15 || ctx.self.speedMps < desiredSpeedMps * 0.82) return false;
    const potentialMps = desiredSpeedMps - nearestAhead.speedMps;
    const actualClosingMps = ctx.self.speedMps - nearestAhead.speedMps;
    // Kanyarkijárati sorban (jóval lassabb autó messze előttünk) nem
    // támadunk a profilkülönbségre: ott a tényleges zárás dönt.
    const farSlowerCar =
      nearestAhead.speedMps < desiredSpeedMps * 0.72 && nearestAhead.dsSignedM > 28;
    if (potentialMps < ATTACK_MIN_CLOSING_MPS) return false;
    return !(farSlowerCar && actualClosingMps < 3);
  }

  private startAttack(ctx: PlanContext, nearestAhead: TacticsOther | null): ChosenLine | null {
    const desiredSpeedMps = ctx.sampler.profileSpeedAt(ctx.self.sM) * ctx.desiredSpeedScale;
    if (!this.attackStartAllowed(ctx, nearestAhead, desiredSpeedMps)) return null;
    const best = this.bestSideCandidate(ctx);
    if (best === null) return null;
    this.line = best.line;
    this.attackCarId = nearestAhead.carId;
    this.committedUntilSec = ctx.nowSec + this.params.commitmentSec;
    return { chosen: best, reason: 'overtake' };
  }

  /** Hiszterézis-küszöb: az indítás és a megszakítás eltér (nincs villogás). */
  private switchThresholdSec(best: LineCandidate): number {
    const params = this.params;
    if (this.line === 'ideal' && best.line !== 'ideal') return params.overtakeStartMarginSec;
    if (this.line !== 'ideal' && best.line === 'ideal') return params.overtakeAbortMarginSec;
    return 0.05;
  }

  private returnBlocked(ctx: PlanContext, best: LineCandidate): boolean {
    const abortingOvertake = this.line !== 'ideal' && best.line === 'ideal';
    return (
      abortingOvertake &&
      !canReturnToIdeal(ctx.self, ctx.others, ctx.sampler) &&
      ctx.current.feasible
    );
  }

  /** Ívváltás engedélyezése hiszterézis-küszöbökkel. */
  private switchAllowed(ctx: PlanContext, best: LineCandidate): boolean {
    if (this.returnBlocked(ctx, best)) return false;
    const startingOvertake = this.line === 'ideal' && best.line !== 'ideal';
    if (startingOvertake && !ctx.mayOvertake) return false;
    const benefitSec = ctx.current.costSec - best.costSec;
    if (benefitSec > this.switchThresholdSec(best) && (ctx.current.feasible || best.feasible)) {
      return true;
    }
    // A jelenlegi ív megvalósíthatatlan: azonnali váltás hiszterézis nélkül,
    // de technikai szakaszon előzésként nem indulhat (fékezés oldja fel).
    return !ctx.current.feasible && best.feasible && (best.line === 'ideal' || ctx.mayOvertake);
  }

  /** Technikai szakasz / sor előtt visszatérünk az ideális ívre, ha van hézag. */
  private returnToIdealBeforeTechnical(ctx: PlanContext): ChosenLine | null {
    if (this.line === 'ideal' || ctx.mayOvertake) return null;
    if (!canReturnToIdeal(ctx.self, ctx.others, ctx.sampler)) return null;
    const ideal = ctx.candidates.find((c) => c.line === 'ideal') as LineCandidate;
    if (!ideal.feasible) return null;
    this.line = 'ideal';
    this.committedUntilSec = ctx.nowSec + this.params.commitmentSec;
    return { chosen: ideal, reason: 'queue' };
  }

  private chooseLine(ctx: PlanContext, nearestAhead: TacticsOther | null): ChosenLine {
    const feasible = ctx.candidates.filter((c) => c.feasible);
    const pool = feasible.length > 0 ? feasible : ctx.candidates;
    let best = pool[0] as LineCandidate;
    for (const c of pool) if (c.costSec < best.costSec) best = c;
    if (best.line !== this.line && this.switchAllowed(ctx, best)) {
      this.line = best.line;
      // Költség alapján indult előzés is elköteleződik a célpont mellett.
      this.attackCarId = best.line !== 'ideal' && nearestAhead ? nearestAhead.carId : null;
      this.committedUntilSec = ctx.nowSec + this.params.commitmentSec;
      return { chosen: best, reason: best.line === 'ideal' ? 'free' : 'overtake' };
    }
    if (best.line === this.line) {
      const returned = this.returnToIdealBeforeTechnical(ctx);
      if (returned) return returned;
    }
    return {
      chosen: ctx.current,
      reason: this.line === 'ideal' ? 'free' : 'overtake',
    };
  }
}
