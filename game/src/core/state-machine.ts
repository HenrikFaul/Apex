/**
 * Hierarchikus állapotgép típusos átmenetekkel (W02).
 *
 * Fő állapotok (KOZOS_ALAP 3.1):
 *   Boot → Menu → Loading → Grid → Countdown → Racing → Finished → Results
 * Alállapotok: Paused (Grid/Countdown/Racing/Pit alól), Pit (Racing alatt),
 * Replay és Photo (Finished/Results/Paused alól) — mind a visszatérési
 * állapotot megjegyezve. FATAL_ERROR bármely állapotból Error-ba visz.
 * A rajtengedélyt a versenybíró adja (LIGHTS_OUT), a UI csak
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
  | 'Paused'
  | 'Pit'
  | 'Replay'
  | 'Photo'
  | 'Error';

export type PausableState = 'Grid' | 'Countdown' | 'Racing' | 'Pit';
export type ReplayableState = 'Finished' | 'Results' | 'Paused';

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
  | { readonly type: 'ABORT' }
  | { readonly type: 'ENTER_PIT' }
  | { readonly type: 'EXIT_PIT' }
  | { readonly type: 'ENTER_REPLAY' }
  | { readonly type: 'EXIT_REPLAY' }
  | { readonly type: 'ENTER_PHOTO' }
  | { readonly type: 'EXIT_PHOTO' }
  | { readonly type: 'FATAL_ERROR'; readonly code: string };

export type GameEventType = GameEvent['type'];

/**
 * Átmenet-tábla. A Paused → RESUME célja dinamikus (a szünet előtti állapot),
 * ezért a táblában Paused szerepel helyőrzőként; a gép feloldja.
 */
export const TRANSITIONS: Readonly<
  Record<GameState, Readonly<Partial<Record<GameEventType, GameState>>>>
> = {
  Boot: { BOOT_COMPLETE: 'Menu', FATAL_ERROR: 'Error' },
  Menu: { SELECT_RACE: 'Loading', FATAL_ERROR: 'Error' },
  Loading: {
    LOAD_COMPLETE: 'Grid',
    LOAD_FAILED: 'Menu',
    CANCEL_LOAD: 'Menu',
    BACK_TO_MENU: 'Menu',
    FATAL_ERROR: 'Error',
  },
  Grid: {
    GRID_READY: 'Countdown',
    PAUSE: 'Paused',
    ABORT: 'Menu',
    BACK_TO_MENU: 'Menu',
    FATAL_ERROR: 'Error',
  },
  Countdown: {
    LIGHTS_OUT: 'Racing',
    PAUSE: 'Paused',
    ABORT: 'Menu',
    BACK_TO_MENU: 'Menu',
    FATAL_ERROR: 'Error',
  },
  Racing: {
    RACE_FINISHED: 'Finished',
    ENTER_PIT: 'Pit',
    PAUSE: 'Paused',
    ABORT: 'Menu',
    BACK_TO_MENU: 'Menu',
    FATAL_ERROR: 'Error',
  },
  Pit: {
    EXIT_PIT: 'Racing',
    PAUSE: 'Paused',
    ABORT: 'Menu',
    BACK_TO_MENU: 'Menu',
    FATAL_ERROR: 'Error',
  },
  Finished: {
    SHOW_RESULTS: 'Results',
    ENTER_REPLAY: 'Replay',
    ENTER_PHOTO: 'Photo',
    ABORT: 'Menu',
    BACK_TO_MENU: 'Menu',
    FATAL_ERROR: 'Error',
  },
  Results: {
    BACK_TO_MENU: 'Menu',
    REMATCH: 'Loading',
    ENTER_REPLAY: 'Replay',
    ENTER_PHOTO: 'Photo',
    FATAL_ERROR: 'Error',
  },
  Paused: {
    RESUME: 'Paused',
    QUIT_TO_MENU: 'Menu',
    RESTART_RACE: 'Loading',
    ENTER_REPLAY: 'Replay',
    ENTER_PHOTO: 'Photo',
    BACK_TO_MENU: 'Menu',
    FATAL_ERROR: 'Error',
  },
  // A Replay/Photo EXIT celja dinamikus (a belepes elotti allapot);
  // a tablaban onmaga szerepel helyorzokent, a gep feloldja.
  Replay: { EXIT_REPLAY: 'Replay', BACK_TO_MENU: 'Menu', FATAL_ERROR: 'Error' },
  Photo: { EXIT_PHOTO: 'Photo', BACK_TO_MENU: 'Menu', FATAL_ERROR: 'Error' },
  Error: { BACK_TO_MENU: 'Menu' },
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

function isPausableState(state: GameState): state is PausableState {
  return state === 'Grid' || state === 'Countdown' || state === 'Racing' || state === 'Pit';
}

function isOverlayState(state: GameState): boolean {
  return state === 'Replay' || state === 'Photo';
}

function invalidTransitionError(from: GameState, eventType: GameEventType): ApexError {
  return new ApexError({
    code: ErrorCode.StateInvalidTransition,
    category: 'state',
    message: `Érvénytelen átmenet: ${from} állapotban ${eventType} esemény nem engedélyezett.`,
    recoverable: true,
    context: { from, eventType },
  });
}

function guardRejectedError(from: GameState, eventType: GameEventType, to: GameState): ApexError {
  return new ApexError({
    code: ErrorCode.StateGuardRejected,
    category: 'state',
    message: `Az őrfeltétel elutasította az átmenetet: ${from} --${eventType}--> ${to}.`,
    recoverable: true,
    context: { from, eventType, to },
  });
}

export class GameStateMachine {
  private currentState: GameState = 'Boot';
  private pausedFromState: PausableState | undefined;
  private overlayFromState: ReplayableState | undefined;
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

  /** Melyik állapotból léptünk Replay/Photo-ba; csak ott értelmes. */
  get overlayFrom(): ReplayableState | undefined {
    return this.overlayFromState;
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
    if (tableTarget === undefined) return err(invalidTransitionError(from, event.type));
    const to = this.resolveTarget(from, event.type, tableTarget);
    if (this.hooks.guard !== undefined && !this.hooks.guard(from, event, to)) {
      return err(guardRejectedError(from, event.type, to));
    }
    const record: TransitionRecord = { from, to, eventType: event.type, tick };
    this.hooks.onExit?.(from, record);
    this.updateReturnStates(from, to);
    if (to === 'Loading') this.loadingGeneration += 1;
    this.currentState = to;
    this.historyLog.push(record);
    if (this.historyLog.length > HISTORY_CAPACITY) this.historyLog.shift();
    this.hooks.onEnter?.(to, record);
    for (const listener of [...this.listeners]) listener(record);
    return ok(record);
  }

  /** Paused/Replay/Photo visszatérési állapotának könyvelése. */
  private updateReturnStates(from: GameState, to: GameState): void {
    const toOverlay = isOverlayState(to);
    const fromOverlay = isOverlayState(from);
    if (to === 'Paused' && isPausableState(from)) this.pausedFromState = from;
    if (from === 'Paused' && to !== 'Paused' && !toOverlay) this.pausedFromState = undefined;
    if (toOverlay && !fromOverlay) this.overlayFromState = from as ReplayableState;
    if (fromOverlay && !toOverlay) {
      this.overlayFromState = undefined;
      if (to !== 'Paused') this.pausedFromState = undefined;
    }
  }

  private resolveTarget(
    from: GameState,
    eventType: GameEventType,
    tableTarget: GameState,
  ): GameState {
    if (from === 'Paused' && eventType === 'RESUME') {
      // A tábla csak Grid/Countdown/Racing/Pit alól enged Paused-ba, így a
      // visszatérési állapot mindig létezik; a Menu védőháló, nem elérhető ág.
      return this.pausedFromState ?? 'Menu';
    }
    if (
      (from === 'Replay' && eventType === 'EXIT_REPLAY') ||
      (from === 'Photo' && eventType === 'EXIT_PHOTO')
    ) {
      return this.overlayFromState ?? 'Menu';
    }
    return tableTarget;
  }
}
