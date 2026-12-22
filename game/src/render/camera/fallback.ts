/**
 * Tartalék-stratégia hiszterézissel (W08 4.3, T-W08-04).
 *
 * A kamera helyét nem „mentjük meg" minimális távolsággal (a legacy
 * hibája: DEF-001 — az 1,35 m-es, majd 3,4 m-es kényszer az egyik
 * hibát a másikra cserélte). Ehelyett döntési sorrend érvényes:
 *
 *   1. `full`      — a kívánt hely szabad;
 *   2. `shortened` — a kar az akadály előtt rövidül, de nem a
 *                    `minArm` alá;
 *   3. `raised`    — megtartott távolságon legfeljebb 1,5 m emelés;
 *   4. `nearChase` — előre ellenőrzött külső horgony a tető fölött;
 *   5. `hood`      — motorháztető-horgony, a végső tartalék.
 *
 * Minden jelölt helyet pontos távolság-lekérdezés (`clearanceAt`)
 * ellenőriz: külső lépcsőn a kamera csak olyan pontra kerülhet, ahol
 * a távolság bármely opak ütközőtől ≥ 0,30 m és a pont nincs a saját
 * autó tiltott térfogatában (QG-STAB-03). A lépcsők közti váltás
 * hiszterézissel történik: romlás azonnal, javulás csak akkor, ha a
 * jobb megoldás 0,5 másodpercig folyamatosan elérhető. A kar
 * hosszabbodása lassabb (0,25 s), a rövidülése gyors (0,05 s a kívánt
 * karra; ütközés miatti vágás azonnali, az invariáns érdekében).
 *
 * A stratégia állapotgépe adatként leírt (`FALLBACK_LADDER`), nem
 * egymásba ágyazott feltételek sora (W08 6. pont).
 */

import { anchorToWorld, dampToward } from './motion';
import type { CameraSettings } from './settings';
import { blankSweepHit, obbClearance, type CameraCollisionWorld, type SweepHit } from './sweep';
import type { CameraView, FallbackStage, MutableVec3, Vec3 } from './types';
import { FALLBACK_STAGES } from './types';

export interface FallbackStageRule {
  readonly stage: FallbackStage;
  /** Külső lépcsőre a távolsági invariáns vonatkozik; a hood szerelt. */
  readonly external: boolean;
}

export const FALLBACK_LADDER: readonly FallbackStageRule[] = [
  { stage: 'full', external: true },
  { stage: 'shortened', external: true },
  { stage: 'raised', external: true },
  { stage: 'nearChase', external: true },
  { stage: 'hood', external: false },
];

export interface FallbackResult {
  stage: FallbackStage;
  /** A jelölt hely távolsága a legközelebbi ütközőtől [m]. */
  clearanceM: number;
}

export function blankFallbackResult(): FallbackResult {
  return { stage: 'full', clearanceM: Infinity };
}

interface StageCandidate {
  feasible: boolean;
  readonly position: MutableVec3;
  clearanceM: number;
}

function blankCandidate(): StageCandidate {
  return { feasible: false, position: { x: 0, y: 0, z: 0 }, clearanceM: Infinity };
}

/**
 * A követő kamera helyének feloldása a döntési sorrend szerint.
 * Állapota: aktuális lépcső, hiszterézis-időzítő, kar-korlát.
 */
export class ChaseFallback {
  stage: FallbackStage = 'full';
  private betterStage: FallbackStage | null = null;
  private betterTimerSec = 0;
  private armCapM = Infinity;
  private readonly candidates: Record<FallbackStage, StageCandidate> = {
    full: blankCandidate(),
    shortened: blankCandidate(),
    raised: blankCandidate(),
    nearChase: blankCandidate(),
    hood: blankCandidate(),
  };
  private readonly hit: SweepHit = blankSweepHit();
  private readonly scratch: MutableVec3 = { x: 0, y: 0, z: 0 };

  constructor(private readonly settings: CameraSettings) {}

  reset(): void {
    this.stage = 'full';
    this.betterStage = null;
    this.betterTimerSec = 0;
    this.armCapM = Infinity;
  }

  /**
   * @param pivot forgáspont (tömegközéppont fölött 1,1 m)
   * @param desired kívánt kamerahely (rugó kimenete)
   * @param out a feloldott hely; a visszatérési érték a lépcső és távolság
   */
  resolve(
    view: CameraView,
    world: CameraCollisionWorld,
    pivot: Vec3,
    desired: Vec3,
    dtSec: number,
    out: MutableVec3,
    result: FallbackResult,
  ): void {
    this.evaluateCandidates(view, world, pivot, desired);
    const best = this.bestFeasibleStage();
    const chosen = this.applyHysteresis(best, dtSec);
    const candidate = this.candidates[chosen];
    this.applyArmCap(pivot, candidate, chosen, world, view, dtSec, out);
    result.stage = chosen;
    result.clearanceM = world.clearanceAt(out);
    this.stage = chosen;
  }

  private bestFeasibleStage(): FallbackStage {
    for (const rule of FALLBACK_LADDER) {
      if (this.candidates[rule.stage].feasible) return rule.stage;
    }
    return 'hood';
  }

  private applyHysteresis(best: FallbackStage, dtSec: number): FallbackStage {
    const bestIndex = FALLBACK_STAGES.indexOf(best);
    const currentIndex = FALLBACK_STAGES.indexOf(this.stage);
    if (bestIndex >= currentIndex) {
      // Romlás vagy változatlan: azonnali váltás (a jelenlegi lépcső
      // csak akkor tartható, ha még megvalósítható).
      this.betterStage = null;
      this.betterTimerSec = 0;
      return this.candidates[this.stage].feasible && bestIndex === currentIndex ? this.stage : best;
    }
    // Javulás: csak 0,5 s folyamatos elérhetőség után váltunk vissza.
    if (this.betterStage !== best) {
      this.betterStage = best;
      this.betterTimerSec = 0;
    }
    this.betterTimerSec += Math.max(0, dtSec);
    if (this.betterTimerSec >= this.settings.fallbackHysteresisSec) {
      this.betterStage = null;
      this.betterTimerSec = 0;
      return best;
    }
    return this.candidates[this.stage].feasible ? this.stage : best;
  }

  /**
   * Kar-korlát: hosszabbodás 0,25 s időállandóval, hogy a visszatérés
   * ne ugorjon; rövidülés azonnali (ütközés). A korlátolt pontot is
   * ellenőrizzük — ha az invariánst sértené, a jelölt pont marad.
   */
  private applyArmCap(
    pivot: Vec3,
    candidate: StageCandidate,
    stage: FallbackStage,
    world: CameraCollisionWorld,
    view: CameraView,
    dtSec: number,
    out: MutableVec3,
  ): void {
    const dx = candidate.position.x - pivot.x;
    const dy = candidate.position.y - pivot.y;
    const dz = candidate.position.z - pivot.z;
    const distanceM = Math.hypot(dx, dy, dz);
    if (stage === 'nearChase' || stage === 'hood' || distanceM < 1e-9) {
      this.armCapM = distanceM;
      out.x = candidate.position.x;
      out.y = candidate.position.y;
      out.z = candidate.position.z;
      return;
    }
    if (distanceM <= this.armCapM) {
      this.armCapM = distanceM;
    } else {
      this.armCapM = dampToward(this.armCapM, distanceM, this.settings.armLengthenTauSec, dtSec);
    }
    const cappedM = Math.min(distanceM, this.armCapM);
    const scale = cappedM / distanceM;
    this.scratch.x = pivot.x + dx * scale;
    this.scratch.y = pivot.y + dy * scale;
    this.scratch.z = pivot.z + dz * scale;
    if (
      cappedM >= distanceM - 1e-9 ||
      (world.clearanceAt(this.scratch) >= this.settings.clearanceM &&
        obbClearance(view.keepOut, this.scratch) > 0)
    ) {
      out.x = this.scratch.x;
      out.y = this.scratch.y;
      out.z = this.scratch.z;
    } else {
      out.x = candidate.position.x;
      out.y = candidate.position.y;
      out.z = candidate.position.z;
      this.armCapM = distanceM;
    }
  }

  private evaluateCandidates(
    view: CameraView,
    world: CameraCollisionWorld,
    pivot: Vec3,
    desired: Vec3,
  ): void {
    const s = this.settings;
    for (const stage of FALLBACK_STAGES) this.candidates[stage].feasible = false;

    const armDx = desired.x - pivot.x;
    const armDy = desired.y - pivot.y;
    const armDz = desired.z - pivot.z;
    const armLengthM = Math.hypot(armDx, armDy, armDz);
    const sweepHit = world.sweepSphere(pivot, desired, s.sweepRadiusM, this.hit);
    const desiredClearanceM = world.clearanceAt(desired);
    const desiredOutsideKeepOut = obbClearance(view.keepOut, desired) > 0;

    // 1. full
    const full = this.candidates.full;
    full.position.x = desired.x;
    full.position.y = desired.y;
    full.position.z = desired.z;
    full.clearanceM = desiredClearanceM;
    full.feasible = !sweepHit && desiredClearanceM >= s.clearanceM && desiredOutsideKeepOut;

    // 2. shortened
    this.evaluateShortened(view, world, pivot, armDx, armDy, armDz, armLengthM, sweepHit);

    // 3. raised
    this.evaluateRaised(view, world, pivot, desired);

    // 4. nearChase horgony
    const nearChase = this.candidates.nearChase;
    anchorToWorld(
      view.carPosition,
      view.carOrientation,
      view.anchors.nearChase,
      nearChase.position,
    );
    nearChase.clearanceM = world.clearanceAt(nearChase.position);
    nearChase.feasible =
      nearChase.clearanceM >= s.clearanceM &&
      obbClearance(view.keepOut, nearChase.position) > 0 &&
      world.segmentClear(pivot, nearChase.position, s.sweepRadiusM);

    // 5. hood: szerelt horgony, mindig megvalósítható végső tartalék.
    const hood = this.candidates.hood;
    anchorToWorld(view.carPosition, view.carOrientation, view.anchors.hood, hood.position);
    hood.clearanceM = world.clearanceAt(hood.position);
    hood.feasible = true;
  }

  private evaluateShortened(
    view: CameraView,
    world: CameraCollisionWorld,
    pivot: Vec3,
    armDx: number,
    armDy: number,
    armDz: number,
    armLengthM: number,
    sweepHit: boolean,
  ): void {
    const s = this.settings;
    const candidate = this.candidates.shortened;
    if (armLengthM < 1e-9) return;
    // Kiinduló karhossz: a találat előtt ráhagyással, vagy a teljes kar
    // (ha csak a végpont távolsága kevés).
    let lengthM = sweepHit ? this.hit.fraction * armLengthM - s.shortenedMarginM : armLengthM;
    const minArmM = view.anchors.minArmM;
    // Visszalépegetés, amíg a pontos távolság és a tiltott térfogat rendben.
    for (let step = 0; step < 60 && lengthM >= minArmM; step++) {
      const scale = lengthM / armLengthM;
      candidate.position.x = pivot.x + armDx * scale;
      candidate.position.y = pivot.y + armDy * scale;
      candidate.position.z = pivot.z + armDz * scale;
      candidate.clearanceM = world.clearanceAt(candidate.position);
      if (
        candidate.clearanceM >= s.clearanceM &&
        obbClearance(view.keepOut, candidate.position) > 0 &&
        world.segmentClear(pivot, candidate.position, s.sweepRadiusM)
      ) {
        candidate.feasible = true;
        return;
      }
      lengthM -= 0.05;
    }
  }

  private evaluateRaised(
    view: CameraView,
    world: CameraCollisionWorld,
    pivot: Vec3,
    desired: Vec3,
  ): void {
    const s = this.settings;
    const candidate = this.candidates.raised;
    for (let raiseM = s.raiseStepM; raiseM <= s.raiseMaxM + 1e-9; raiseM += s.raiseStepM) {
      this.scratch.x = desired.x;
      this.scratch.y = desired.y + raiseM;
      this.scratch.z = desired.z;
      const clearanceM = world.clearanceAt(this.scratch);
      if (
        clearanceM >= s.clearanceM &&
        obbClearance(view.keepOut, this.scratch) > 0 &&
        world.segmentClear(pivot, this.scratch, s.sweepRadiusM)
      ) {
        candidate.position.x = this.scratch.x;
        candidate.position.y = this.scratch.y;
        candidate.position.z = this.scratch.z;
        candidate.clearanceM = clearanceM;
        candidate.feasible = true;
        return;
      }
    }
  }
}
