/**
 * A távolsági invariáns futásidejű őre és kamera-statisztika
 * (W08 4.4, T-W08-06; kapu: QG-STAB-03).
 *
 * Külső állványoknál a kamera távolsága bármely opak ütközőtől
 * legalább 0,30 m, és a kamera nincs a saját autó tiltott
 * térfogatában. Fejlesztői és tesztbuildben a sértés kivétel a helyzet
 * adataival; éles buildben számlálót növel és a menedzser a végső
 * tartalékra (motorháztető) vált. A statisztikában megjelenik a
 * sértések száma (elvárt: 0) és a tartalék-lépcsők használati ideje;
 * a `snapshot()` a W03 `stats.json` exportjába ágyazható (a bekötést
 * a koordinátor végzi a debug rétegben).
 */

import { obbClearance, type CameraCollisionWorld } from './sweep';
import type { CameraRigId, FallbackStage, Obb, Vec3 } from './types';
import { FALLBACK_STAGES } from './types';

export interface InvariantCheck {
  readonly ok: boolean;
  /** Távolság a legközelebbi opak ütközőtől [m]. */
  readonly clearanceM: number;
  /** Távolság a tiltott térfogat felületétől [m]; belül negatív. */
  readonly keepOutClearanceM: number;
}

export class CameraInvariantError extends Error {
  readonly rigId: CameraRigId;
  readonly stage: FallbackStage | null;
  readonly position: Vec3;
  readonly clearanceM: number;
  readonly keepOutClearanceM: number;
  readonly requiredClearanceM: number;

  constructor(
    rigId: CameraRigId,
    stage: FallbackStage | null,
    position: Vec3,
    check: InvariantCheck,
    requiredClearanceM: number,
  ) {
    super(
      `Kamera-invariáns sértés (${rigId}${stage ? `/${stage}` : ''}): ` +
        `távolság ${check.clearanceM.toFixed(3)} m < ${requiredClearanceM.toFixed(2)} m ` +
        `vagy tiltott térfogatban (${check.keepOutClearanceM.toFixed(3)} m) ` +
        `@ (${position.x.toFixed(2)}, ${position.y.toFixed(2)}, ${position.z.toFixed(2)})`,
    );
    this.name = 'CameraInvariantError';
    this.rigId = rigId;
    this.stage = stage;
    this.position = { x: position.x, y: position.y, z: position.z };
    this.clearanceM = check.clearanceM;
    this.keepOutClearanceM = check.keepOutClearanceM;
    this.requiredClearanceM = requiredClearanceM;
  }
}

export type InvariantGuardMode = 'throw' | 'count';

export class InvariantGuard {
  violations = 0;
  lastCheck: InvariantCheck = { ok: true, clearanceM: Infinity, keepOutClearanceM: Infinity };

  constructor(
    private readonly mode: InvariantGuardMode,
    private readonly requiredClearanceM: number,
  ) {}

  /** Külső állvány pózának ellenőrzése; sértésnél mód szerint kivétel/számláló. */
  check(
    rigId: CameraRigId,
    stage: FallbackStage | null,
    position: Vec3,
    world: CameraCollisionWorld,
    keepOut: Obb,
  ): InvariantCheck {
    const clearanceM = world.clearanceAt(position);
    const keepOutClearanceM = obbClearance(keepOut, position);
    const ok = clearanceM >= this.requiredClearanceM && keepOutClearanceM > 0;
    this.lastCheck = { ok, clearanceM, keepOutClearanceM };
    if (!ok) {
      this.violations++;
      if (this.mode === 'throw') {
        throw new CameraInvariantError(
          rigId,
          stage,
          position,
          this.lastCheck,
          this.requiredClearanceM,
        );
      }
    }
    return this.lastCheck;
  }
}

export interface CameraStatsSnapshot {
  readonly frames: number;
  readonly invariantViolations: number;
  readonly fallbackStageTimeSec: Readonly<Record<FallbackStage, number>>;
  readonly rigSwitches: number;
  readonly nanRecoveries: number;
  readonly maxExaminedStaticProxies: number;
  readonly maxExaminedDynamicProxies: number;
}

/** Kamera-statisztika gyűjtője (W08 4.4): számlálók, lépcső-idők. */
export class CameraStats {
  frames = 0;
  rigSwitches = 0;
  nanRecoveries = 0;
  maxExaminedStaticProxies = 0;
  maxExaminedDynamicProxies = 0;
  private readonly stageTimeSec: Record<FallbackStage, number> = {
    full: 0,
    shortened: 0,
    raised: 0,
    nearChase: 0,
    hood: 0,
  };

  recordFrame(
    dtSec: number,
    stage: FallbackStage | null,
    examinedStatic: number,
    examinedDynamic: number,
  ): void {
    this.frames++;
    if (stage) this.stageTimeSec[stage] += Math.max(0, dtSec);
    if (examinedStatic > this.maxExaminedStaticProxies) {
      this.maxExaminedStaticProxies = examinedStatic;
    }
    if (examinedDynamic > this.maxExaminedDynamicProxies) {
      this.maxExaminedDynamicProxies = examinedDynamic;
    }
  }

  snapshot(invariantViolations: number): CameraStatsSnapshot {
    const stageTimeSec = {} as Record<FallbackStage, number>;
    for (const stage of FALLBACK_STAGES) stageTimeSec[stage] = this.stageTimeSec[stage];
    return {
      frames: this.frames,
      invariantViolations,
      fallbackStageTimeSec: stageTimeSec,
      rigSwitches: this.rigSwitches,
      nanRecoveries: this.nanRecoveries,
      maxExaminedStaticProxies: this.maxExaminedStaticProxies,
      maxExaminedDynamicProxies: this.maxExaminedDynamicProxies,
    };
  }
}
