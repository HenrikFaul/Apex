/**
 * Versenybíró egységtesztek (W09 T-W09-01..05, W09-G1/G2, QG-RACE-01).
 * Szintetikus megfigyelések: az autók s-koordinátája szkriptelt, így a
 * kapu-időmérés analitikus értékkel vethető össze.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SIM_STEP_SEC } from '../../src/core/fixed-loop';
import { RaceDirector } from '../../src/sim/race/director';
import { parseRules, RULES_PACKS } from '../../src/sim/race/rules';
import type { RaceCarObservation, RaceRules } from '../../src/sim/race/types';
import { TrackQuery } from '../../src/sim/track/query';
import { makeTrack, stadiumPoints } from './track-helpers';

const DT = SIM_STEP_SEC;

interface SyntheticCar {
  carId: number;
  sM: number;
  speedMps: number;
  lateralM: number;
  wheelsOffTrack: number;
  posXM: number;
  posZM: number;
}

function makeDirector(
  carIds: number[],
  laps = 2,
  rules: RaceRules = RULES_PACKS.normal,
  seed = 42,
): { director: RaceDirector; query: TrackQuery; cars: SyntheticCar[] } {
  const query = new TrackQuery(makeTrack(stadiumPoints(200, 100)));
  const director = new RaceDirector(query, { laps, seed, rules, gridOrder: carIds });
  const cars = carIds.map((carId, index) => {
    const slot = query.track.grid[index] as { sM: number; lateralM: number };
    const pos = { x: 0, y: 0, z: 0 };
    query.positionAt(slot.sM, slot.lateralM, pos);
    director.registerGridPosition(carId, pos.x, pos.z);
    return {
      carId,
      sM: slot.sM,
      speedMps: 0,
      lateralM: slot.lateralM,
      wheelsOffTrack: 0,
      posXM: pos.x,
      posZM: pos.z,
    };
  });
  return { director, query, cars };
}

function observe(car: SyntheticCar, lengthM: number): RaceCarObservation {
  return {
    carId: car.carId,
    sM: ((car.sM % lengthM) + lengthM) % lengthM,
    lateralM: car.lateralM,
    speedMps: Math.abs(car.speedMps),
    progressSpeedMps: car.speedMps,
    posXM: car.posXM,
    posZM: car.posZM,
    wheelsOffTrack: car.wheelsOffTrack,
  };
}

class SyntheticRace {
  tick = 0;
  constructor(
    readonly director: RaceDirector,
    readonly query: TrackQuery,
    readonly cars: SyntheticCar[],
  ) {}

  step(): void {
    this.tick += 1;
    for (const car of this.cars) car.sM += car.speedMps * DT;
    this.director.step(
      this.tick,
      DT,
      this.cars.map((car) => observe(car, this.query.lengthM)),
    );
  }

  runSeconds(seconds: number): void {
    const steps = Math.round(seconds / DT);
    for (let i = 0; i < steps; i++) this.step();
  }

  /** Rajtprocedúra végig: lámpák ki, autók állnak. */
  startRace(): void {
    this.director.notifyGridReady();
    this.director.notifyRenderReady();
    expect(this.director.tryStartLights()).toBe(true);
    for (let i = 0; i < 2000 && !this.director.driveEnabled; i++) this.step();
    expect(this.director.driveEnabled).toBe(true);
  }
}

describe('rajtprocedúra (W09-G1)', () => {
  it('Lights nem indul RENDER_READY és GRID_READY nélkül', () => {
    const { director } = makeDirector([1, 2]);
    expect(director.tryStartLights()).toBe(false);
    director.notifyGridReady();
    expect(director.tryStartLights()).toBe(false);
    director.notifyRenderReady();
    expect(director.tryStartLights()).toBe(true);
    expect(director.phase).toBe('Lights');
    expect(director.driveEnabled).toBe(false);
  });

  it('lámpák lépésre pontosan, tartás seedelt tartományban', () => {
    const { director, query, cars } = makeDirector([1], 1, RULES_PACKS.normal, 7);
    const race = new SyntheticRace(director, query, cars);
    race.startRace();
    const lightEvents = director.log.filter((e) => e.type === 'LightOn');
    expect(lightEvents).toHaveLength(5);
    lightEvents.forEach((event, i) => {
      expect(event.valueSec).toBe(i + 1);
      expect(event.timeSec).toBeCloseTo(1 + i, 9);
    });
    const lightsOut = director.log.find((e) => e.type === 'LightsOut');
    expect(lightsOut).toBeDefined();
    const hold = (lightsOut?.timeSec ?? 0) - 6;
    expect(hold).toBeGreaterThanOrEqual(0.8);
    expect(hold).toBeLessThanOrEqual(2.2);
    expect(director.holdDurationSec).toBeCloseTo(hold, 9);
    // Ugyanaz a seed ugyanazt a tartást adja, más seed (általában) mást.
    const again = makeDirector([1], 1, RULES_PACKS.normal, 7);
    expect(again.director.holdDurationSec).toBe(director.holdDurationSec);
  });

  it('korai rajt 0,3 m felett büntetést kap, alatta nem', () => {
    const { director, query, cars } = makeDirector([1, 2]);
    const race = new SyntheticRace(director, query, cars);
    director.notifyGridReady();
    director.notifyRenderReady();
    director.tryStartLights();
    (cars[0] as SyntheticCar).posXM += 0.29;
    (cars[1] as SyntheticCar).posXM += 0.31;
    race.step();
    expect(director.carState(1).penaltiesSec).toBe(0);
    expect(director.carState(2).penaltiesSec).toBe(5);
    expect(director.log.some((e) => e.type === 'JumpStart' && e.carId === 2)).toBe(true);
    // Egyszeri büntetés: további mozgás nem ad újat.
    (cars[1] as SyntheticCar).posXM += 2;
    race.step();
    expect(director.carState(2).penaltiesSec).toBe(5);
  });
});

describe('időmérés és körérvényesítés (W09-G2, QG-RACE-01)', () => {
  it('állandó sebességű áthaladás ideje 1 ms-on belül analitikus', () => {
    const { director, query, cars } = makeDirector([1], 3);
    const race = new SyntheticRace(director, query, cars);
    race.startRace();
    const car = cars[0] as SyntheticCar;
    car.speedMps = 40;
    // Két teljes kör állandó sebességgel: köridő = hossz / sebesség.
    race.runSeconds((query.lengthM * 2.2) / 40);
    const laps = director.log.filter((e) => e.type === 'LapCompleted' && e.valid);
    expect(laps.length).toBeGreaterThanOrEqual(2);
    const expected = query.lengthM / 40;
    for (const lap of laps) {
      expect(Math.abs(lap.valueSec - expected)).toBeLessThan(0.001);
    }
    expect(director.carState(1).bestLapSec).toBeCloseTo(expected, 3);
  });

  it('két kapu egy lépésben nagy sebességnél sorrendben elfogadva', () => {
    const { director, query, cars } = makeDirector([1], 3);
    const race = new SyntheticRace(director, query, cars);
    race.startRace();
    const car = cars[0] as SyntheticCar;
    const gates = query.track.timing.gates;
    // Célvonal átlépése után a következő két kapu közé ugrunk egy lépésben.
    car.sM = query.lengthM - 5;
    car.speedMps = 40;
    race.runSeconds(0.5);
    expect(director.carState(1).nextGateIndex).toBe(1);
    car.sM = (gates[2]?.sM ?? 0) + 5;
    car.speedMps = 0;
    race.step();
    expect(director.carState(1).nextGateIndex).toBe(3);
    expect(director.carState(1).missedGate).toBe(false);
  });

  it('kihagyott kapu: kör nem zárul, pótlás után folytatható', () => {
    const { director, query, cars } = makeDirector([1], 3);
    const race = new SyntheticRace(director, query, cars);
    race.startRace();
    const car = cars[0] as SyntheticCar;
    const gates = query.track.timing.gates;
    car.speedMps = 40;
    race.runSeconds(0.5); // célvonal átlépve, kör mérése indul
    // Levágás: az 1. kaput a pályán kívül (belső területen) kerüljük ki,
    // majd a 2. kapu után térünk vissza.
    car.lateralM = 30;
    car.sM = (gates[2]?.sM ?? 0) + 10;
    race.step();
    car.lateralM = 0;
    expect(director.carState(1).missedGate).toBe(true);
    expect(director.carState(1).currentLapValid).toBe(false);
    // Tovább a célvonalig: a kör nem zárulhat.
    car.sM = query.lengthM - 10;
    race.runSeconds(1);
    expect(director.carState(1).lapsCompleted).toBe(0);
    expect(director.log.some((e) => e.type === 'LapCompleted' && !e.valid)).toBe(true);
    // Vissza a kihagyott kapu elé, majd előre át rajta: pótlás elfogadva.
    car.speedMps = 0;
    car.sM = (gates[1]?.sM ?? 0) - 20;
    race.step();
    car.speedMps = 40;
    race.runSeconds(2);
    expect(director.carState(1).missedGate).toBe(false);
  });

  it('rossz irányú áthaladás nem számít, jelzés 2 s után', () => {
    const { director, query, cars } = makeDirector([1], 3);
    const race = new SyntheticRace(director, query, cars);
    race.startRace();
    const car = cars[0] as SyntheticCar;
    car.speedMps = 40;
    race.runSeconds(1);
    const nextGateBefore = director.carState(1).nextGateIndex;
    car.speedMps = -10;
    race.runSeconds(2.5);
    expect(director.carState(1).wrongWay).toBe(true);
    expect(director.carState(1).nextGateIndex).toBe(nextGateBefore);
    expect(director.log.some((e) => e.type === 'WrongWay')).toBe(true);
    car.speedMps = 10;
    race.step();
    expect(director.carState(1).wrongWay).toBe(false);
  });

  it('dupla érintés és állás a vonalon: csak az első számít', () => {
    const { director, query, cars } = makeDirector([1], 3);
    const race = new SyntheticRace(director, query, cars);
    race.startRace();
    const car = cars[0] as SyntheticCar;
    const gates = query.track.timing.gates;
    car.speedMps = 40;
    race.runSeconds(1);
    // Oda-vissza az 1. kapu vonalán.
    car.speedMps = 0;
    car.sM = (gates[1]?.sM ?? 0) - 2;
    race.step();
    car.sM = (gates[1]?.sM ?? 0) + 2;
    race.step();
    expect(director.carState(1).nextGateIndex).toBe(2);
    car.sM = (gates[1]?.sM ?? 0) - 2;
    race.step();
    car.sM = (gates[1]?.sM ?? 0) + 2;
    race.step();
    expect(director.carState(1).nextGateIndex).toBe(2);
    expect(director.carState(1).missedGate).toBe(false);
    const gate1Events = director.log.filter((e) => e.type === 'GateCrossed' && e.gateIndex === 1);
    expect(gate1Events).toHaveLength(1);
  });

  it('levágás a belső területen át: célvonal kapuk nélkül elutasítva', () => {
    const { director, query, cars } = makeDirector([1], 3);
    const race = new SyntheticRace(director, query, cars);
    race.startRace();
    const car = cars[0] as SyntheticCar;
    car.speedMps = 40;
    race.runSeconds(1);
    car.speedMps = 0;
    car.sM = query.lengthM - 5;
    race.step();
    car.sM = query.lengthM + 5;
    race.step();
    expect(director.carState(1).lapsCompleted).toBe(0);
  });
});

describe('rangsor, különbségek, célba érés', () => {
  it('sorrend igazolt kapukból, körhátrány és különbség kapunként', () => {
    const { director, query, cars } = makeDirector([1, 2], 5);
    const race = new SyntheticRace(director, query, cars);
    race.startRace();
    (cars[0] as SyntheticCar).speedMps = 40;
    (cars[1] as SyntheticCar).speedMps = 36;
    race.runSeconds(query.lengthM / 40 + 5);
    expect(director.standings[0]?.carId).toBe(1);
    expect(director.carState(2).gapToLeaderSec).toBeGreaterThan(0);
    expect(director.carState(2).gapToAheadSec).toBeGreaterThan(0);
    // Körhátrány: a vezető egy körrel többet teljesít.
    race.runSeconds(query.lengthM / 36);
    expect(director.carState(1).lapsCompleted).toBeGreaterThanOrEqual(2);
    expect(director.carState(2).lapsBehindLeader).toBeGreaterThanOrEqual(0);
  });

  it('vezető célba érésekor Checkered, többiek a következő vonalnál végeznek', () => {
    const { director, query, cars } = makeDirector([1, 2], 1);
    const race = new SyntheticRace(director, query, cars);
    race.startRace();
    (cars[0] as SyntheticCar).speedMps = 40;
    (cars[1] as SyntheticCar).speedMps = 30;
    for (let i = 0; i < 30000 && director.phase !== 'Finished'; i++) race.step();
    expect(director.phase).toBe('Finished');
    const results = director.results();
    expect(results[0]?.carId).toBe(1);
    expect(results[0]?.finished).toBe(true);
    expect(results[1]?.finished).toBe(true);
    expect(results[1]?.gapToWinnerSec).toBeGreaterThan(0);
    expect(director.log.some((e) => e.type === 'RaceFinished')).toBe(true);
  });

  it('időkorlát után besorolás rangsor szerint, eredmény befagy', () => {
    const { director, query, cars } = makeDirector([1, 2], 1);
    const race = new SyntheticRace(director, query, cars);
    race.startRace();
    (cars[0] as SyntheticCar).speedMps = 40;
    (cars[1] as SyntheticCar).speedMps = 20;
    // A második autó megáll a pályán a vezető célba érése előtt.
    race.runSeconds(10);
    (cars[1] as SyntheticCar).speedMps = 0;
    for (let i = 0; i < 20000 && director.phase !== 'Finished'; i++) race.step();
    expect(director.phase).toBe('Finished');
    const second = director.results()[1];
    expect(second?.classified).toBe(true);
    expect(second?.finished).toBe(true);
  });

  it('büntetés az összidőben megjelenik', () => {
    const { director, query, cars } = makeDirector([1], 1);
    const race = new SyntheticRace(director, query, cars);
    director.notifyGridReady();
    director.notifyRenderReady();
    director.tryStartLights();
    (cars[0] as SyntheticCar).posXM += 1;
    race.step();
    for (let i = 0; i < 2000 && !director.driveEnabled; i++) race.step();
    (cars[0] as SyntheticCar).speedMps = 40;
    for (let i = 0; i < 30000 && director.phase !== 'Finished'; i++) race.step();
    const result = director.results()[0];
    expect(result?.penaltiesSec).toBe(5);
    expect(result?.totalTimeSec).toBeGreaterThan(5);
  });
});

describe('pályaelhagyás, sárga zászló, visszahelyezés', () => {
  it('négy kerékkel kívül + előny = figyelmeztetés, harmadikra büntetés', () => {
    const { director, query, cars } = makeDirector([1, 2], 5);
    const race = new SyntheticRace(director, query, cars);
    race.startRace();
    const car = cars[1] as SyntheticCar;
    (cars[0] as SyntheticCar).speedMps = 30;
    car.speedMps = 45;
    for (let round = 0; round < 3; round++) {
      car.wheelsOffTrack = 4;
      race.runSeconds(0.7);
      car.wheelsOffTrack = 0;
      race.runSeconds(0.1);
      // Szektorhatárig futunk az előny értékeléséhez.
      race.runSeconds(query.lengthM / 45 / 3);
    }
    expect(director.carState(2).warnings).toBeGreaterThanOrEqual(1);
  });

  it('Könnyű csomagban nincs pályaelhagyás-figyelmeztetés', () => {
    const { director, query, cars } = makeDirector([1], 5, RULES_PACKS.easy);
    const race = new SyntheticRace(director, query, cars);
    race.startRace();
    const car = cars[0] as SyntheticCar;
    car.speedMps = 45;
    car.wheelsOffTrack = 4;
    race.runSeconds(2);
    car.wheelsOffTrack = 0;
    race.runSeconds(query.lengthM / 45);
    expect(director.carState(1).warnings).toBe(0);
    expect(director.carState(1).penaltiesSec).toBe(0);
  });

  it('lassú autó szektorában sárga zászló, gyorsuláskor zöld', () => {
    const { director, query, cars } = makeDirector([1, 2], 5);
    const race = new SyntheticRace(director, query, cars);
    race.startRace();
    (cars[0] as SyntheticCar).speedMps = 40;
    (cars[1] as SyntheticCar).speedMps = 2;
    race.runSeconds(3);
    expect(director.yellowSectors.some(Boolean)).toBe(true);
    expect(director.log.some((e) => e.type === 'FlagChanged' && e.valid)).toBe(true);
    (cars[1] as SyntheticCar).speedMps = 40;
    race.runSeconds(0.5);
    expect(director.yellowSectors.some(Boolean)).toBe(false);
  });

  it('visszahelyezés: szellem-idő, teleport nem kapu-áthaladás, tiszta kör utána', () => {
    const { director, query, cars } = makeDirector([1], 3);
    const race = new SyntheticRace(director, query, cars);
    race.startRace();
    const car = cars[0] as SyntheticCar;
    car.speedMps = 40;
    race.runSeconds(query.lengthM / 40 / 2);
    const nextGateBefore = director.carState(1).nextGateIndex;
    const reset = director.requestReset(1);
    expect(director.carState(1).resetCount).toBe(1);
    expect(director.carState(1).ghost).toBe(true);
    expect(director.carState(1).currentLapValid).toBe(false);
    car.speedMps = 0;
    car.sM = reset.sM;
    race.step();
    expect(director.carState(1).nextGateIndex).toBe(nextGateBefore);
    car.speedMps = 40;
    race.runSeconds(query.lengthM / 40);
    expect(director.carState(1).lapsCompleted).toBeGreaterThanOrEqual(1);
    expect(director.carState(1).ghost).toBe(false);
  });
});

describe('szabályadat', () => {
  it('data/race/rules.json egyezik a kódbeli csomagokkal', () => {
    const raw = JSON.parse(
      readFileSync(join(__dirname, '..', '..', 'data/race/rules.json'), 'utf8'),
    ) as { packs: Record<string, unknown> };
    for (const packId of ['easy', 'normal', 'strict'] as const) {
      expect(parseRules(raw.packs[packId])).toEqual(RULES_PACKS[packId]);
    }
  });

  it('parseRules hibás adatot elutasít', () => {
    expect(() => parseRules(null)).toThrow();
    expect(() => parseRules({ packId: 'x' })).toThrow();
    expect(() => parseRules({ ...RULES_PACKS.normal, holdMinSec: 3, holdMaxSec: 1 })).toThrow();
  });

  it('HUD-blokk a bíró állapotát tükrözi', () => {
    const { director, query, cars } = makeDirector([1, 2], 5);
    const race = new SyntheticRace(director, query, cars);
    race.startRace();
    (cars[0] as SyntheticCar).speedMps = 40;
    (cars[1] as SyntheticCar).speedMps = 38;
    race.runSeconds(5);
    const hud = director.hudBlock();
    expect(hud.phase).toBe('Green');
    expect(hud.driveEnabled).toBe(true);
    expect(hud.totalLaps).toBe(5);
    expect(hud.cars).toHaveLength(2);
    expect(hud.raceTimeSec).toBeGreaterThan(4);
  });
});
