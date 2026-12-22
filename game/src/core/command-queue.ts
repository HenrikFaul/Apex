/**
 * Tick-bélyeges parancssor (W02). A bemenet és a játékparancsok szimulációs
 * tickhez kötve érkeznek, így a bemeneti napló visszajátszása (replay)
 * képkocka-sebességtől függetlenül ugyanazt adja. A késve érkező parancs
 * nem vész el és nem is néma: `lateByTicks` jelzi a késést.
 */

import { ApexError, ErrorCode } from './result';

export interface QueuedCommand<C> {
  readonly tick: number;
  readonly command: C;
  readonly sequence: number;
}

export interface DrainedCommand<C> {
  readonly tick: number;
  readonly command: C;
  /** Hány tickkel később került sorra, mint amire bélyegezve volt (0 = időben). */
  readonly lateByTicks: number;
}

export class CommandQueue<C> {
  private queue: QueuedCommand<C>[] = [];
  private sequence = 0;
  private lateTotal = 0;

  get pendingCount(): number {
    return this.queue.length;
  }

  get totalLateCount(): number {
    return this.lateTotal;
  }

  get nextTick(): number | undefined {
    if (this.queue.length === 0) return undefined;
    return Math.min(...this.queue.map((q) => q.tick));
  }

  enqueue(tick: number, command: C): void {
    if (!Number.isInteger(tick) || tick < 0) {
      throw new ApexError({
        code: ErrorCode.InputInvalid,
        category: 'input',
        message: 'CommandQueue.enqueue: nemnegatív egész tick kell.',
        context: { tick },
      });
    }
    this.queue.push({ tick, command, sequence: this.sequence });
    this.sequence += 1;
  }

  /** A tickig esedékes parancsok, tick majd érkezési sorrend szerint. */
  drain(currentTick: number): DrainedCommand<C>[] {
    const due = this.queue
      .filter((q) => q.tick <= currentTick)
      .sort((a, b) => a.tick - b.tick || a.sequence - b.sequence);
    this.queue = this.queue.filter((q) => q.tick > currentTick);
    return due.map((q) => {
      const lateByTicks = currentTick - q.tick;
      if (lateByTicks > 0) this.lateTotal += 1;
      return { tick: q.tick, command: q.command, lateByTicks };
    });
  }

  clear(): void {
    this.queue = [];
    this.lateTotal = 0;
  }
}
