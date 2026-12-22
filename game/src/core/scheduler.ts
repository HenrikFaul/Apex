/**
 * Szimulációs idejű ütemező (W02). Játéklogikában nincs setTimeout:
 * minden időzítés szimulációs tickhez kötött, így determinisztikus és
 * szünetben automatikusan áll. Sorrend: tick, azon belül ütemezési sorrend.
 */

import { ApexError, ErrorCode } from './result';
import { toDisposable } from './disposable';
import type { Disposable } from './disposable';

interface ScheduledTask {
  readonly tick: number;
  readonly sequence: number;
  readonly callback: (tick: number) => void;
  cancelled: boolean;
}

const MAX_TASKS_PER_RUN = 100000;

export class SimScheduler {
  private tasks: ScheduledTask[] = [];
  private sequence = 0;

  get pendingCount(): number {
    return this.tasks.filter((t) => !t.cancelled).length;
  }

  scheduleAt(tick: number, callback: (tick: number) => void): Disposable {
    if (!Number.isInteger(tick) || tick < 0) {
      throw new ApexError({
        code: ErrorCode.SimInvalidArgument,
        category: 'sim',
        message: 'SimScheduler.scheduleAt: nemnegatív egész tick kell.',
        context: { tick },
      });
    }
    const task: ScheduledTask = { tick, sequence: this.sequence, callback, cancelled: false };
    this.sequence += 1;
    this.tasks.push(task);
    return toDisposable(() => {
      task.cancelled = true;
    });
  }

  scheduleAfter(nowTick: number, delayTicks: number, callback: (tick: number) => void): Disposable {
    if (!Number.isInteger(delayTicks) || delayTicks < 0) {
      throw new ApexError({
        code: ErrorCode.SimInvalidArgument,
        category: 'sim',
        message: 'SimScheduler.scheduleAfter: nemnegatív egész késleltetés kell.',
        context: { delayTicks },
      });
    }
    return this.scheduleAt(nowTick + delayTicks, callback);
  }

  /**
   * Ismétlődő feladat; a visszaadott Disposable állítja le. Az ütemezés a
   * tervezett tickekhez igazodik (nincs csúszás felhalmozódás).
   */
  every(intervalTicks: number, startTick: number, callback: (tick: number) => void): Disposable {
    if (!Number.isInteger(intervalTicks) || intervalTicks <= 0) {
      throw new ApexError({
        code: ErrorCode.SimInvalidArgument,
        category: 'sim',
        message: 'SimScheduler.every: pozitív egész intervallum kell.',
        context: { intervalTicks },
      });
    }
    let stopped = false;
    let current: Disposable | undefined;
    const arm = (tick: number): void => {
      current = this.scheduleAt(tick, (firedTick) => {
        callback(firedTick);
        if (!stopped) arm(firedTick + intervalTicks);
      });
    };
    arm(startTick);
    return toDisposable(() => {
      stopped = true;
      current?.dispose();
    });
  }

  /**
   * A megadott tickig esedékes feladatok futtatása. A futás közben ütemezett,
   * szintén esedékes feladatok ugyanebben a körben lefutnak, sorrendben.
   * Visszaadja a lefutott feladatok számát.
   */
  runDue(currentTick: number): number {
    let executed = 0;
    for (;;) {
      const due = this.tasks
        .filter((t) => !t.cancelled && t.tick <= currentTick)
        .sort((a, b) => a.tick - b.tick || a.sequence - b.sequence);
      if (due.length === 0) break;
      for (const task of due) {
        if (task.cancelled) continue;
        task.cancelled = true;
        executed += 1;
        if (executed > MAX_TASKS_PER_RUN) {
          throw new ApexError({
            code: ErrorCode.Internal,
            category: 'sim',
            message: 'SimScheduler: túl sok feladat egy körben (végtelen ütemezési hurok?).',
            context: { currentTick, executed },
          });
        }
        task.callback(task.tick);
      }
      this.tasks = this.tasks.filter((t) => !t.cancelled);
    }
    this.tasks = this.tasks.filter((t) => !t.cancelled);
    return executed;
  }

  clear(): void {
    for (const task of this.tasks) task.cancelled = true;
    this.tasks = [];
  }
}
