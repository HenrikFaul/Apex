/**
 * Hierarchikus állapotgép típusos átmenetekkel (W02).
 *
 * Fő állapotok (KOZOS_ALAP 3.1):
 *   Boot → Menu → Loading → Grid → Countdown → Racing → Finished → Results
 * Alállapot: Paused (Grid/Countdown/Racing alól, a visszatérési állapotot
 * megjegyezve). A rajtengedélyt a versenybíró adja (LIGHTS_OUT), a UI csak
 * megjelenít — az állapotgép ezt az átmenet-táblával kényszeríti ki.
 *
 * Érvénytelen átmenet nem dob és nem történik meg csendben: Result-hibát ad,
 * az állapot változatlan marad. A Loading megszakítható: minden belépés új
 * generációt kap, az elavult generációjú aszinkron betöltés eredménye
 * eldobandó (ezt a `isLoadingCurrent` ellenőrzi).
 */

import { ApexError, ErrorCode, err, ok } from './result';
import type { Result } from './result';
import { toDisposable } from './disposable';
import type { Disposable } from './disposable';

export type GameState =
  | 'Boot'
  | 'Menu'
  | 'Loading'
  | 'Grid'
  | 'Countdown'
  | 'Racing'
  | 'Finished'
  | 'Results'
  | 'Paused';

export type PausableState = 'Grid' | 'Countdown' | 'Racing';

export type GameEvent =
  | { readonly type: 'BOOT_COMPLETE' }
  | { readonly type: 'SELECT_RACE'; readonly trackId: string; readonly carId: string }
  | { readonly type: 'LOAD_COMPLETE' }
  | { readonly type: 'LOAD_FAILED'; readonly reason: string }
  | { readonly type: 'CANCEL_LOAD' }
  | { readonly type: 'GRID_READY' }
  | { readonly type: 'LIGHTS_OUT' }
  | { readonly type: 'RACE_FINISHED' }
  | { readonly type: 'SHOW_RESULTS' }
  | { readonly type: 'BACK_TO_MENU' }
  | { readonly type: 'REMATCH' }
  | { readonly type: 'PAUSE' }
  | { readonly type: 'RESUME' }
  | { readonly type: 'QUIT_TO_MENU' }
  | { readonly type: 'RESTART_RACE' }
  | { readonly type: 'ABORT' };

export type GameEventType = GameEvent['type'];

/**
 * Átmenet-tábla. A Paused → RESUME célja dinamikus (a szünet előtti állapot),
 * ezért a táblában Paused szerepel helyőrzőként; a gép feloldja.
 */
export const TRANSITIONS: Readonly<
  Record<GameState, Readonly<Partial<Record<GameEventType, GameState>>>>
> = {
  Boot: { BOOT_COMPLETE: 'Menu' },
  Menu: { SELECT_RACE: 'Loading' },
  Loading: { LOAD_COMPLETE: 'Grid', LOAD_FAILED: 'Menu', CANCEL_LOAD: 'Menu' },
  Grid: { GRID_READY: 'Countdown', PAUSE: 'Paused', ABORT: 'Menu' },
  Countdown: { LIGHTS_OUT: 'Racing', PAUSE: 'Paused', ABORT: 'Menu' },
  Racing: { RACE_FINISHED: 'Finished', PAUSE: 'Paused', ABORT: 'Menu' },
  Finished: { SHOW_RESULTS: 'Results', ABORT: 'Menu' },
  Results: { BACK_TO_MENU: 'Menu', REMATCH: 'Loading' },
  Paused: { RESUME: 'Paused', QUIT_TO_MENU: 'Menu', RESTART_RACE: 'Loading' },
};

export interface TransitionRecord {
  readonly from: GameState;
  readonly to: GameState;
  readonly eventType: GameEventType;
  /** Szimulációs tick, ha a hívó megadta; különben -1. */
  readonly tick: number;
}

export interface StateMachineHooks {
  readonly onEnter?: (state: GameState, record: TransitionRecord) => void;
  readonly onExit?: (state: GameState, record: TransitionRecord) => void;
  /**
   * Őrfeltétel: hamis esetén az átmenet STATE_GUARD_REJECTED hibával
   * elutasítódik (pl. Grid → Countdown csak ha minden autó a helyén van).
   */
  readonly guard?: (from: GameState, event: GameEvent, to: GameState) => boolean;
}

const HISTORY_CAPACITY = 256;

export class GameStateMachine {
  private currentState: GameState = 'Boot';
  private pausedFromState: PausableState | undefined;
  private loadingGeneration = 0;
  private readonly historyLog: TransitionRecord[] = [];
  private readonly listeners = new Set<(record: TransitionRecord) => void>();
  private readonly hooks: StateMachineHooks;

  constructor(hooks: StateMachineHooks = {}) {
    this.hooks = hooks;
  }

  get current(): GameState {
    return this.currentState;
  }

  get isPaused(): boolean {
    return this.currentState === 'Paused';
  }

  /** Melyik állapotból léptünk Paused-ba; csak Paused alatt értelmes. */
  get pausedFrom(): PausableState | undefined {
    return this.pausedFromState;
  }

  get history(): readonly TransitionRecord[] {
    return this.historyLog;
  }

  /** Az aktuális Loading-belépés generációja; aszinkron betöltéshez. */
  get currentLoadingGeneration(): number {
    return this.loadingGeneration;
  }

  /**
   * Igaz, ha a generáció még aktuális és még Loading-ban vagyunk.
   * Elavult betöltés eredményét a hívónak el kell dobnia.
   */
  isLoadingCurrent(generation: number): boolean {
    return this.currentState === 'Loading' && generation === this.loadingGeneration;
  }

  can(eventType: GameEventType): boolean {
    return TRANSITIONS[this.currentState][eventType] !== undefined;
  }

  /** Az adott állapotból engedélyezett események (UI-gombok engedélyezéséhez). */
  allowedEvents(state: GameState = this.currentState): GameEventType[] {
    return Object.keys(TRANSITIONS[state]) as GameEventType[];
  }

  onTransition(listener: (record: TransitionRecord) => void): Disposable {
    this.listeners.add(listener);
    return toDisposable(() => {
      this.listeners.delete(listener);
    });
  }

  send(event: GameEvent, tick = -1): Result<TransitionRecord, ApexError> {
    const from = this.currentState;
    const tableTarget = TRANSITIONS[from][event.type];
    if (tableTarget === undefined) {
      return err(
        new ApexError({
          code: ErrorCode.StateInvalidTransition,
          category: 'state',
          message: `Érvénytelen átmenet: ${from} állapotban ${event.type} esemény nem engedélyezett.`,
          recoverable: true,
          context: { from, eventType: event.type },
        }),
      );
    }
    const to = this.resolveTarget(from, event.type, tableTarget);
    if (this.hooks.guard !== undefined && !this.hooks.guard(from, event, to)) {
      return err(
        new ApexError({
          code: ErrorCode.StateGuardRejected,
          category: 'state',
          message: `Az őrfeltétel elutasította az átmenetet: ${from} --${event.type}--> ${to}.`,
          recoverable: true,
          context: { from, eventType: event.type, to },
        }),
      );
    }
    const record: TransitionRecord = { from, to, eventType: event.type, tick };
    this.hooks.onExit?.(from, record);
    if (to === 'Paused' && from !== 'Paused') {
      this.pausedFromState = from as PausableState;
    }
    if (from === 'Paused' && to !== 'Paused') {
      this.pausedFromState = undefined;
    }
    if (to === 'Loading') this.loadingGeneration += 1;
    this.currentState = to;
    this.historyLog.push(record);
    if (this.historyLog.length > HISTORY_CAPACITY) this.historyLog.shift();
    this.hooks.onEnter?.(to, record);
    for (const listener of [...this.listeners]) listener(record);
    return ok(record);
  }

  private resolveTarget(from: GameState, eventType: GameEventType, tableTarget: GameState): GameState {
    if (from === 'Paused' && eventType === 'RESUME') {
      // A tábla csak Grid/Countdown/Racing alól enged Paused-ba, így a
      // visszatérési állapot mindig létezik; a Menu védőháló, nem elérhető ág.
      return this.pausedFromState ?? 'Menu';
    }
    return tableTarget;
  }
}
