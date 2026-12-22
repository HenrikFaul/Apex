/**
 * Fix lépésű szimulációs ciklus (W02): 120 Hz, akkumulátor, felzárkózási
 * plafon, explicit és naplózott időadósság, render-interpolációs alfa.
 *
 * Legacy-tanulság: a régi játék képkockánként legfeljebb 3 lépést futtatott
 * és a maradék időt csendben eldobta (lassítás). Itt az eldobott idő
 * időadósságként naplózódik és statisztikában látszik, soha nem néma.
 *
 * Determinizmus: az akkumulátor egész egységekben számol
 * (1 egység = 1 / (stepHz * 6000) másodperc; 120 Hz-nél 1/720000 s).
 * Így 30/60/144 FPS és szabálytalan képkockaidők mellett is pontosan
 * ugyanannyi lépés fut ugyanannyi szimulációs idő alatt (QG-SIM-01),
 * lebegőpontos felhalmozódási hiba nélkül. A képkockaidő kvantálása
 * legfeljebb fél egység (~0,7 µs), ez a fali órát érinti, nem a szimulációt.
 *
 * A szimulációs óra (tick / stepHz) és a fali óra szét van választva:
 * a ciklus nem olvas órát, a képkockaidőt a hívó adja át.
 */

import { ApexError, ErrorCode } from './result';

export const SIM_STEP_HZ = 120;
export const SIM_STEP_SEC = 1 / SIM_STEP_HZ;
/** 100 ms-os képkocka 12 lépés; a plafon e fölött van, hogy QG-SIM-02 teljesüljön. */
export const DEFAULT_MAX_STEPS_PER_FRAME = 16;
const UNITS_PER_STEP = 6000;
const DEBT_LOG_CAPACITY = 128;

export interface TimeDebtEvent {
  /** A képkocka, amelyen az adósság keletkezett (1-től számozva). */
  readonly frame: number;
  /** Az aktuális szimulációs tick az adósság keletkezésekor. */
  readonly tick: number;
  readonly frameDtSec: number;
  readonly stepsRun: number;
  readonly stepsDropped: number;
  readonly droppedSec: number;
  readonly totalDroppedSec: number;
}

export interface SimClock {
  readonly tick: number;
  readonly timeSec: number;
}

export interface FrameReport {
  readonly steps: number;
  /** Render-interpolációs tényező [0, 1): előző és aktuális állapot között. */
  readonly alpha: number;
  readonly tick: number;
  readonly simTimeSec: number;
  readonly droppedSec: number;
  readonly paused: boolean;
}

export interface FixedLoopOptions {
  readonly stepHz?: number;
  readonly maxStepsPerFrame?: number;
  readonly onStep: (tick: number, stepDtSec: number) => void;
  readonly onTimeDebt?: (event: TimeDebtEvent) => void;
}

export class FixedLoop {
  readonly stepHz: number;
  readonly stepDtSec: number;
  readonly maxStepsPerFrame: number;
  private readonly unitsPerSec: number;
  private readonly onStep: (tick: number, stepDtSec: number) => void;
  private readonly onTimeDebt: ((event: TimeDebtEvent) => void) | undefined;

  private accumulatorUnits = 0;
  private tickCount = 0;
  private frameCount = 0;
  private droppedSecTotal = 0;
  private debtEvents = 0;
  private readonly debtLog: TimeDebtEvent[] = [];
  private pausedFlag = false;
  private pausedSecTotal = 0;
  // Ujrahasznositott jelentes (S-02): allandosult allapotban kepkockankent
  // nincs uj objektum. A hivo csak olvassa, es nem tarolhatja el kovetkezo
  // kepkockara, mert a kovetkezo advance felulirja.
  private readonly reportObj: {
    steps: number;
    alpha: number;
    tick: number;
    simTimeSec: number;
    droppedSec: number;
    paused: boolean;
  } = { steps: 0, alpha: 0, tick: 0, simTimeSec: 0, droppedSec: 0, paused: false };
  private readonly clockObj: { tick: number; timeSec: number } = { tick: 0, timeSec: 0 };

  constructor(options: FixedLoopOptions) {
    const stepHz = options.stepHz ?? SIM_STEP_HZ;
    const maxSteps = options.maxStepsPerFrame ?? DEFAULT_MAX_STEPS_PER_FRAME;
    if (!Number.isInteger(stepHz) || stepHz <= 0 || !Number.isInteger(maxSteps) || maxSteps <= 0) {
      throw new ApexError({
        code: ErrorCode.SimInvalidArgument,
        category: 'sim',
        message: 'FixedLoop: stepHz és maxStepsPerFrame pozitív egész kell legyen.',
        context: { stepHz, maxStepsPerFrame: maxSteps },
      });
    }
    this.stepHz = stepHz;
    this.stepDtSec = 1 / stepHz;
    this.maxStepsPerFrame = maxSteps;
    this.unitsPerSec = stepHz * UNITS_PER_STEP;
    this.onStep = options.onStep;
    this.onTimeDebt = options.onTimeDebt;
  }

  /** Szimulacios ora; ujrahasznositott, csak olvashato nezet. */
  get clock(): SimClock {
    this.clockObj.tick = this.tickCount;
    this.clockObj.timeSec = this.simTimeSec;
    return this.clockObj;
  }

  get tick(): number {
    return this.tickCount;
  }

  get simTimeSec(): number {
    return this.tickCount / this.stepHz;
  }

  get frames(): number {
    return this.frameCount;
  }

  get alpha(): number {
    return this.accumulatorUnits / UNITS_PER_STEP;
  }

  get totalDroppedSec(): number {
    return this.droppedSecTotal;
  }

  get timeDebtEventCount(): number {
    return this.debtEvents;
  }

  get totalPausedSec(): number {
    return this.pausedSecTotal;
  }

  get paused(): boolean {
    return this.pausedFlag;
  }

  /** Az utolsó legfeljebb 128 időadósság-esemény, időrendben. */
  get timeDebtLog(): readonly TimeDebtEvent[] {
    return this.debtLog;
  }

  pause(): void {
    this.pausedFlag = true;
  }

  resume(): void {
    this.pausedFlag = false;
  }

  reset(): void {
    this.accumulatorUnits = 0;
    this.tickCount = 0;
    this.frameCount = 0;
    this.droppedSecTotal = 0;
    this.debtEvents = 0;
    this.debtLog.length = 0;
    this.pausedFlag = false;
    this.pausedSecTotal = 0;
  }

  /**
   * Egy megjelenítési képkocka feldolgozása. A hívó adja a fali óra szerinti
   * képkockaidőt; a ciklus annyi fix lépést futtat, amennyi belefér a
   * plafonba, a többletet időadósságként naplózza.
   */
  advance(frameDtSec: number): FrameReport {
    if (!Number.isFinite(frameDtSec) || frameDtSec < 0) {
      throw new ApexError({
        code: ErrorCode.SimInvalidFrameTime,
        category: 'sim',
        message: 'FixedLoop.advance: a képkockaidő véges, nemnegatív szám kell legyen.',
        context: { frameDtSec: String(frameDtSec) },
      });
    }
    this.frameCount += 1;
    if (this.pausedFlag) {
      this.pausedSecTotal += frameDtSec;
      return this.report(0, 0, true);
    }

    this.accumulatorUnits += Math.round(frameDtSec * this.unitsPerSec);
    const stepsAvailable = Math.floor(this.accumulatorUnits / UNITS_PER_STEP);
    const stepsRun = Math.min(stepsAvailable, this.maxStepsPerFrame);
    const stepsDropped = stepsAvailable - stepsRun;

    for (let i = 0; i < stepsRun; i += 1) {
      this.tickCount += 1;
      this.onStep(this.tickCount, this.stepDtSec);
    }
    // A tört maradék megmarad az alfához; csak egész lépések esnek ki adósságként.
    this.accumulatorUnits -= stepsAvailable * UNITS_PER_STEP;

    let droppedSec = 0;
    if (stepsDropped > 0) {
      droppedSec = stepsDropped / this.stepHz;
      this.droppedSecTotal += droppedSec;
      this.debtEvents += 1;
      const event: TimeDebtEvent = {
        frame: this.frameCount,
        tick: this.tickCount,
        frameDtSec,
        stepsRun,
        stepsDropped,
        droppedSec,
        totalDroppedSec: this.droppedSecTotal,
      };
      this.debtLog.push(event);
      if (this.debtLog.length > DEBT_LOG_CAPACITY) this.debtLog.shift();
      this.onTimeDebt?.(event);
    }
    return this.report(stepsRun, droppedSec, false);
  }

  private report(steps: number, droppedSec: number, paused: boolean): FrameReport {
    this.reportObj.steps = steps;
    this.reportObj.alpha = this.alpha;
    this.reportObj.tick = this.tickCount;
    this.reportObj.simTimeSec = this.simTimeSec;
    this.reportObj.droppedSec = droppedSec;
    this.reportObj.paused = paused;
    return this.reportObj;
  }
}
