/**
 * Típusos eseménybusz (W02). Az eseménytérkép típusparaméter: minden
 * eseménynévhez tartozik egy payload-típus, fordítási időben ellenőrzött.
 *
 * Hibakezelés: egy figyelő hibája nem állítja meg a többit, de nem is vész
 * el — az `emit` jelentése tartalmazza az ApexError-okat (nincs üres catch).
 * A feliratkozás Disposable-t ad, így DisposableStore-ral és
 * LeakRegistry-vel együtt a szivárgás mérhető.
 */

import { ApexError, ErrorCode, toApexError } from './result';
import { toDisposable } from './disposable';
import type { Disposable } from './disposable';

export type EventMap = Record<string, unknown>;

export interface EmitReport {
  readonly delivered: number;
  readonly errors: readonly ApexError[];
  /** Igaz, ha a kezbesites kozben kiadott esemenyt sorba allitottuk. */
  readonly queued?: boolean;
}

type Handler<Payload> = (payload: Payload) => void;

interface Subscription<Payload> {
  readonly handler: Handler<Payload>;
  readonly once: boolean;
  active: boolean;
}

export class EventBus<Events extends Record<keyof Events, unknown>> implements Disposable {
  private readonly subscriptions = new Map<keyof Events, Set<Subscription<never>>>();
  private disposed = false;
  private emitting = false;
  private readonly pendingQueue: { event: keyof Events; payload: unknown }[] = [];

  on<K extends keyof Events>(event: K, handler: Handler<Events[K]>): Disposable {
    return this.subscribe(event, handler, false);
  }

  once<K extends keyof Events>(event: K, handler: Handler<Events[K]>): Disposable {
    return this.subscribe(event, handler, true);
  }

  emit<K extends keyof Events>(event: K, payload: Events[K]): EmitReport {
    // Kezbesites kozben kiadott esemeny sorba all (W02 4.5: nincs ujrabelepés);
    // a sor a kulso kezbesites befejezese utan, sorrendben urul.
    if (this.emitting) {
      this.pendingQueue.push({ event, payload });
      return { delivered: 0, errors: [], queued: true };
    }
    this.emitting = true;
    try {
      let report = this.deliver(event, payload);
      let delivered = report.delivered;
      const errors: ApexError[] = [...report.errors];
      while (this.pendingQueue.length > 0) {
        const next = this.pendingQueue.shift() as { event: keyof Events; payload: unknown };
        report = this.deliver(next.event, next.payload as Events[typeof next.event]);
        delivered += report.delivered;
        errors.push(...report.errors);
      }
      return { delivered, errors };
    } finally {
      this.emitting = false;
    }
  }

  private deliver<K extends keyof Events>(event: K, payload: Events[K]): EmitReport {
    const set = this.subscriptions.get(event);
    if (set === undefined || set.size === 0) return { delivered: 0, errors: [] };
    let delivered = 0;
    const errors: ApexError[] = [];
    // Másolaton iterálunk: a figyelő leiratkozhat vagy feliratkozhat közben.
    for (const sub of [...set]) {
      if (!sub.active) continue;
      if (sub.once) this.remove(event, sub);
      try {
        (sub.handler as Handler<Events[K]>)(payload);
        delivered += 1;
      } catch (thrown) {
        errors.push(
          toApexError(thrown, {
            code: ErrorCode.EventHandlerFailed,
            category: 'internal',
            message: `Eseményfigyelő hibát dobott: ${String(event)}`,
          }),
        );
      }
    }
    return { delivered, errors };
  }

  listenerCount(event?: keyof Events): number {
    if (event !== undefined) return this.subscriptions.get(event)?.size ?? 0;
    let sum = 0;
    for (const set of this.subscriptions.values()) sum += set.size;
    return sum;
  }

  clear(event?: keyof Events): void {
    if (event !== undefined) {
      const set = this.subscriptions.get(event);
      if (set !== undefined) for (const sub of set) sub.active = false;
      this.subscriptions.delete(event);
      return;
    }
    for (const set of this.subscriptions.values()) {
      for (const sub of set) sub.active = false;
    }
    this.subscriptions.clear();
  }

  dispose(): void {
    this.disposed = true;
    this.clear();
  }

  private subscribe<K extends keyof Events>(
    event: K,
    handler: Handler<Events[K]>,
    once: boolean,
  ): Disposable {
    if (this.disposed) {
      throw new ApexError({
        code: ErrorCode.ResourceDisposed,
        category: 'resource',
        message: 'EventBus: felszabadított buszra nem lehet feliratkozni.',
        context: { event: String(event) },
      });
    }
    let set = this.subscriptions.get(event);
    if (set === undefined) {
      set = new Set();
      this.subscriptions.set(event, set);
    }
    const sub: Subscription<Events[K]> = { handler, once, active: true };
    set.add(sub as Subscription<never>);
    return toDisposable(() => this.remove(event, sub as Subscription<never>));
  }

  private remove(event: keyof Events, sub: Subscription<never>): void {
    sub.active = false;
    const set = this.subscriptions.get(event);
    if (set === undefined) return;
    set.delete(sub);
    if (set.size === 0) this.subscriptions.delete(event);
  }
}
