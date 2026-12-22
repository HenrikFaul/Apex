import { describe, expect, it } from 'vitest';
import { ErrorCode } from '../../src/core/result';
import { GameStateMachine, TRANSITIONS } from '../../src/core/state-machine';
import type { GameEvent, GameEventType, GameState } from '../../src/core/state-machine';

const EVENTS: Record<GameEventType, GameEvent> = {
  BOOT_COMPLETE: { type: 'BOOT_COMPLETE' },
  SELECT_RACE: { type: 'SELECT_RACE', trackId: 'track-a', carId: 'car-a' },
  LOAD_COMPLETE: { type: 'LOAD_COMPLETE' },
  LOAD_FAILED: { type: 'LOAD_FAILED', reason: 'teszt' },
  CANCEL_LOAD: { type: 'CANCEL_LOAD' },
  GRID_READY: { type: 'GRID_READY' },
  LIGHTS_OUT: { type: 'LIGHTS_OUT' },
  RACE_FINISHED: { type: 'RACE_FINISHED' },
  SHOW_RESULTS: { type: 'SHOW_RESULTS' },
  BACK_TO_MENU: { type: 'BACK_TO_MENU' },
  REMATCH: { type: 'REMATCH' },
  PAUSE: { type: 'PAUSE' },
  RESUME: { type: 'RESUME' },
  QUIT_TO_MENU: { type: 'QUIT_TO_MENU' },
  RESTART_RACE: { type: 'RESTART_RACE' },
  ABORT: { type: 'ABORT' },
  ENTER_PIT: { type: 'ENTER_PIT' },
  EXIT_PIT: { type: 'EXIT_PIT' },
  ENTER_REPLAY: { type: 'ENTER_REPLAY' },
  EXIT_REPLAY: { type: 'EXIT_REPLAY' },
  ENTER_PHOTO: { type: 'ENTER_PHOTO' },
  EXIT_PHOTO: { type: 'EXIT_PHOTO' },
  FATAL_ERROR: { type: 'FATAL_ERROR', code: 'TESZT' },
};

const PATHS: Record<GameState, GameEventType[]> = {
  Boot: [],
  Menu: ['BOOT_COMPLETE'],
  Loading: ['BOOT_COMPLETE', 'SELECT_RACE'],
  Grid: ['BOOT_COMPLETE', 'SELECT_RACE', 'LOAD_COMPLETE'],
  Countdown: ['BOOT_COMPLETE', 'SELECT_RACE', 'LOAD_COMPLETE', 'GRID_READY'],
  Racing: ['BOOT_COMPLETE', 'SELECT_RACE', 'LOAD_COMPLETE', 'GRID_READY', 'LIGHTS_OUT'],
  Pit: ['BOOT_COMPLETE', 'SELECT_RACE', 'LOAD_COMPLETE', 'GRID_READY', 'LIGHTS_OUT', 'ENTER_PIT'],
  Finished: [
    'BOOT_COMPLETE',
    'SELECT_RACE',
    'LOAD_COMPLETE',
    'GRID_READY',
    'LIGHTS_OUT',
    'RACE_FINISHED',
  ],
  Results: [
    'BOOT_COMPLETE',
    'SELECT_RACE',
    'LOAD_COMPLETE',
    'GRID_READY',
    'LIGHTS_OUT',
    'RACE_FINISHED',
    'SHOW_RESULTS',
  ],
  Paused: ['BOOT_COMPLETE', 'SELECT_RACE', 'LOAD_COMPLETE', 'GRID_READY', 'LIGHTS_OUT', 'PAUSE'],
  Replay: [
    'BOOT_COMPLETE',
    'SELECT_RACE',
    'LOAD_COMPLETE',
    'GRID_READY',
    'LIGHTS_OUT',
    'RACE_FINISHED',
    'ENTER_REPLAY',
  ],
  Photo: [
    'BOOT_COMPLETE',
    'SELECT_RACE',
    'LOAD_COMPLETE',
    'GRID_READY',
    'LIGHTS_OUT',
    'RACE_FINISHED',
    'ENTER_PHOTO',
  ],
  Error: ['FATAL_ERROR'],
};

function machineIn(state: GameState): GameStateMachine {
  const machine = new GameStateMachine();
  for (const type of PATHS[state]) {
    const result = machine.send(EVENTS[type]);
    expect(result.ok, `${type} -> ${state}`).toBe(true);
  }
  expect(machine.current).toBe(state);
  return machine;
}

describe('GameStateMachine átmenet-tábla (W02-G3: 100% állapot × esemény)', () => {
  const states = Object.keys(TRANSITIONS) as GameState[];
  const eventTypes = Object.keys(EVENTS) as GameEventType[];

  it('minden állapot × esemény pár viselkedése a táblát követi', () => {
    let checked = 0;
    for (const state of states) {
      for (const type of eventTypes) {
        const machine = machineIn(state);
        const expected = TRANSITIONS[state][type];
        const result = machine.send(EVENTS[type], 42);
        checked++;
        if (expected === undefined) {
          expect(result.ok, `${state} + ${type}`).toBe(false);
          if (!result.ok) {
            expect(result.error.code).toBe(ErrorCode.StateInvalidTransition);
          }
          expect(machine.current).toBe(state);
        } else {
          expect(result.ok, `${state} + ${type}`).toBe(true);
          if (result.ok) {
            expect(result.value.from).toBe(state);
            expect(result.value.eventType).toBe(type);
            expect(result.value.tick).toBe(42);
            expect(machine.current).toBe(result.value.to);
          }
        }
      }
    }
    expect(checked).toBe(states.length * eventTypes.length);
  });

  it('PAUSE minden megengedett állapotból ugyanoda tér vissza', () => {
    for (const state of ['Grid', 'Countdown', 'Racing', 'Pit'] as const) {
      const machine = machineIn(state);
      expect(machine.send(EVENTS.PAUSE).ok).toBe(true);
      expect(machine.current).toBe('Paused');
      expect(machine.isPaused).toBe(true);
      expect(machine.pausedFrom).toBe(state);
      expect(machine.send(EVENTS.RESUME).ok).toBe(true);
      expect(machine.current).toBe(state);
      expect(machine.pausedFrom).toBeUndefined();
    }
  });

  it('Pit ki- és belépés Racing alatt', () => {
    const machine = machineIn('Racing');
    expect(machine.send(EVENTS.ENTER_PIT).ok).toBe(true);
    expect(machine.current).toBe('Pit');
    expect(machine.send(EVENTS.EXIT_PIT).ok).toBe(true);
    expect(machine.current).toBe('Racing');
  });

  it('Replay/Photo a belépés előtti állapotba tér vissza', () => {
    for (const from of ['Finished', 'Results', 'Paused'] as const) {
      const machine = machineIn(from);
      expect(machine.send(EVENTS.ENTER_REPLAY).ok).toBe(true);
      expect(machine.overlayFrom).toBe(from);
      expect(machine.send(EVENTS.EXIT_REPLAY).ok).toBe(true);
      expect(machine.current).toBe(from);
      expect(machine.overlayFrom).toBeUndefined();
      expect(machine.send(EVENTS.ENTER_PHOTO).ok).toBe(true);
      expect(machine.send(EVENTS.EXIT_PHOTO).ok).toBe(true);
      expect(machine.current).toBe(from);
    }
  });

  it('Paused alól Replay után a szünet-visszatérés megmarad', () => {
    const machine = machineIn('Paused');
    machine.send(EVENTS.ENTER_REPLAY);
    machine.send(EVENTS.EXIT_REPLAY);
    expect(machine.current).toBe('Paused');
    expect(machine.pausedFrom).toBe('Racing');
    machine.send(EVENTS.RESUME);
    expect(machine.current).toBe('Racing');
  });

  it('elavult generációjú betöltés nem aktuális', () => {
    const machine = machineIn('Loading');
    const generation = machine.currentLoadingGeneration;
    expect(machine.isLoadingCurrent(generation)).toBe(true);
    machine.send(EVENTS.CANCEL_LOAD);
    expect(machine.current).toBe('Menu');
    expect(machine.isLoadingCurrent(generation)).toBe(false);
    machine.send(EVENTS.SELECT_RACE);
    expect(machine.currentLoadingGeneration).toBe(generation + 1);
    expect(machine.isLoadingCurrent(generation)).toBe(false);
    expect(machine.isLoadingCurrent(generation + 1)).toBe(true);
  });

  it('CANCEL_LOAD közvetlenül SELECT_RACE után menübe visz', () => {
    const machine = machineIn('Menu');
    machine.send(EVENTS.SELECT_RACE);
    expect(machine.send(EVENTS.CANCEL_LOAD).ok).toBe(true);
    expect(machine.current).toBe('Menu');
  });

  it('az őrfeltétel elutasítása hibát ad és nem vált', () => {
    const machine = new GameStateMachine({
      guard: (_from, event) => event.type !== 'GRID_READY',
    });
    for (const type of PATHS.Grid) machine.send(EVENTS[type]);
    const result = machine.send(EVENTS.GRID_READY);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe(ErrorCode.StateGuardRejected);
    expect(machine.current).toBe('Grid');
  });

  it('hookok és figyelők sorrendben, leiratkozás után nem hívódnak', () => {
    const seen: string[] = [];
    const machine = new GameStateMachine({
      onExit: (state) => seen.push(`exit:${state}`),
      onEnter: (state) => seen.push(`enter:${state}`),
    });
    const sub = machine.onTransition((record) => seen.push(`listener:${record.to}`));
    machine.send(EVENTS.BOOT_COMPLETE);
    sub.dispose();
    machine.send(EVENTS.SELECT_RACE);
    expect(seen).toEqual([
      'exit:Boot',
      'enter:Menu',
      'listener:Menu',
      'exit:Menu',
      'enter:Loading',
    ]);
    expect(machine.history).toHaveLength(2);
  });

  it('can és allowedEvents a táblát tükrözi', () => {
    const machine = machineIn('Racing');
    expect(machine.can('ENTER_PIT')).toBe(true);
    expect(machine.can('BOOT_COMPLETE')).toBe(false);
    expect(machine.allowedEvents()).toContain('RACE_FINISHED');
    expect(machine.allowedEvents('Menu')).toEqual(['SELECT_RACE', 'FATAL_ERROR']);
  });

  it('FATAL_ERROR hibaállapotba visz, onnan csak menübe lehet', () => {
    const machine = machineIn('Racing');
    expect(machine.send(EVENTS.FATAL_ERROR).ok).toBe(true);
    expect(machine.current).toBe('Error');
    expect(machine.send(EVENTS.BACK_TO_MENU).ok).toBe(true);
    expect(machine.current).toBe('Menu');
  });
});
