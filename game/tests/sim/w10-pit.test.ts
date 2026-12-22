/**
 * W10 boxutca-tesztek (T-W10-06, T-W10-07; W10 4.7, 7. fejezet):
 * állapotátmenetek, megállási tűrés, foglalt boxhely és várakozás,
 * sebességtúllépés és kijárati vonal büntetése, elengedés csak szabad
 * sávval, szolgáltatás-idők, állásidő-becslő, játékos-segédek, valamint
 * SC-PIT-50 előkészítés: 20 autós kiállási hullám egyszerűsített
 * mozgással, 10 seeden, holtpont nélkül.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { Prng } from '../../src/core/prng';
import {
  DEFAULT_PIT_PARAMS,
  PitController,
  combineServiceSec,
  parsePitParams,
  pitGeometryFromLane,
  serviceBreakdown,
  type PitEvent,
  type PitGeometry,
  type PitParams,
  type PitServiceRequest,
} from '../../src/sim/race/pit';
import {
  adjustFuelKg,
  buildPitRequest,
  cycleCompound,
  defaultPitMenu,
  estimateStopSec,
  pitLimiterCommand,
  pitSteeringCommand,
  pitSteeringTargetForPhase,
  pitStopSpeedTargetMps,
  toggleRepair,
} from '../../src/sim/race/pit-data';
import type { PitLane, TrackData } from '../../src/sim/track/types';

const root = join(__dirname, '..', '..');
const PARAMS: PitParams = DEFAULT_PIT_PARAMS;
const TRACK_LENGTH_M = 3000;
const ENTRY_S_M = 1000;
const LIMIT_MPS = 16.67;
const LANE_LATERAL_M = -9.5;
const BOX_LATERAL_M = -13;

function testGeometry(boxCount = 10): PitGeometry {
  const lane: PitLane = {
    entrySM: ENTRY_S_M,
    exitSM: ENTRY_S_M + 700,
    side: 'right',
    speedLimitMps: LIMIT_MPS,
    boxes: Array.from({ length: boxCount }, (_, i) => ({
      sM: ENTRY_S_M + 100 + i * 12,
      lateralM: BOX_LATERAL_M,
    })),
  };
  return pitGeometryFromLane(lane, TRACK_LENGTH_M);
}

function sFromD(dM: number): number {
  return (((ENTRY_S_M + dM) % TRACK_LENGTH_M) + TRACK_LENGTH_M) % TRACK_LENGTH_M;
}

interface Obs {
  carId: number;
  dM: number;
  lateralM: number;
  speedMps: number;
}

function step(controller: PitController, dtSec: number, obs: readonly Obs[]): PitEvent[] {
  return controller.step(
    dtSec,
    obs.map((o) => ({
      carId: o.carId,
      sM: sFromD(o.dM),
      lateralM: o.lateralM,
      speedMps: o.speedMps,
    })),
  );
}

const TIRE_ONLY: PitServiceRequest = { compoundId: 'medium', fuelKg: 0, repairs: [] };

/** Egy autó szkriptelt behajtása a boxba (megállásig), eseményekkel. */
function driveToBox(
  controller: PitController,
  carId: number,
  boxIndex: number,
  stopDM?: number,
  stopLateralM: number = BOX_LATERAL_M,
): PitEvent[] {
  const box = controller.geometry.boxes[boxIndex] as { dM: number; lateralM: number };
  const events: PitEvent[] = [];
  events.push(...step(controller, 0.1, [{ carId, dM: -100, lateralM: -3, speedMps: 30 }]));
  events.push(...step(controller, 0.1, [{ carId, dM: 0, lateralM: LANE_LATERAL_M, speedMps: 16 }]));
  events.push(
    ...step(controller, 0.1, [{ carId, dM: box.dM - 50, lateralM: LANE_LATERAL_M, speedMps: 16 }]),
  );
  events.push(...step(controller, 0.1, [{ carId, dM: box.dM - 10, lateralM: -11, speedMps: 6 }]));
  events.push(
    ...step(controller, 0.1, [
      { carId, dM: stopDM ?? box.dM, lateralM: stopLateralM, speedMps: 0 },
    ]),
  );
  return events;
}

/** Szolgáltatás végigléptetése álló autóval, amíg ki nem lép belőle. */
function runService(
  controller: PitController,
  carId: number,
  boxIndex: number,
  extraObs: readonly Obs[] = [],
): PitEvent[] {
  const box = controller.geometry.boxes[boxIndex] as { dM: number; lateralM: number };
  const events: PitEvent[] = [];
  for (let i = 0; i < 2000; i += 1) {
    if (controller.snapshot(carId).phase !== 'Service') break;
    events.push(
      ...step(controller, 0.1, [
        { carId, dM: box.dM, lateralM: box.lateralM, speedMps: 0 },
        ...extraObs,
      ]),
    );
  }
  return events;
}

describe('W10 box-paraméterek és geometria', () => {
  it('data/race/pit.json egyezik a DEFAULT_PIT_PARAMS értékekkel', () => {
    const raw = JSON.parse(readFileSync(join(root, 'data/race/pit.json'), 'utf8')) as {
      params: unknown;
      units: Record<string, string>;
    };
    expect(parsePitParams(raw.params)).toEqual(DEFAULT_PIT_PARAMS);
    // Minden számszerű paraméterhez mértékegység tartozik.
    for (const key of Object.keys(raw.units)) {
      expect(raw.units[key]?.length).toBeGreaterThan(0);
    }
    expect(Object.keys(raw.units).length).toBeGreaterThanOrEqual(20);
  });

  it('parsePitParams hibás adatot elutasít', () => {
    expect(() => parsePitParams(null)).toThrow();
    expect(() => parsePitParams({ ...DEFAULT_PIT_PARAMS, parallelism: 'x' })).toThrow();
    expect(() =>
      parsePitParams({ ...DEFAULT_PIT_PARAMS, tireChangeMinSec: 9, tireChangeMaxSec: 1 }),
    ).toThrow();
    expect(() => parsePitParams({ ...DEFAULT_PIT_PARAMS, fuelRateKgPerSec: -1 })).toThrow();
  });

  it('geometria a valódi pályaadat PitLane mezőjéből (apex-oval)', () => {
    const track = JSON.parse(
      readFileSync(join(root, 'data/tracks/apex-oval/track.json'), 'utf8'),
    ) as TrackData;
    expect(track.pitLane).toBeDefined();
    const geometry = pitGeometryFromLane(track.pitLane as PitLane, track.meta.nominalLengthM);
    expect(geometry.boxes).toHaveLength(24);
    expect(geometry.boxes[0]?.dM).toBeCloseTo(70, 1);
    expect(geometry.exitDM).toBeGreaterThan(geometry.boxes[23]?.dM ?? 0);
    expect(geometry.laneLateralM).toBeCloseTo(-9.5, 6);
    expect(geometry.exitLineLateralM).toBeCloseTo(-7, 6);
    expect(geometry.speedLimitMps).toBeCloseTo(16.67, 2);
  });
});

describe('W10 kiállás-állapotgép (T-W10-06)', () => {
  it('teljes átmenetsor: Közelítés → Korlátozó → Megállás → Szolgáltatás → Elengedés → Kihajtás', () => {
    const controller = new PitController(testGeometry(), PARAMS, 42);
    controller.requestStop(1, 0, TIRE_ONLY);
    const phases: string[] = [];
    const events: PitEvent[] = [];
    const record = (ev: PitEvent[]): void => {
      events.push(...ev);
      phases.push(controller.snapshot(1).phase);
    };
    record(step(controller, 0.1, [{ carId: 1, dM: -100, lateralM: -3, speedMps: 30 }]));
    record(step(controller, 0.1, [{ carId: 1, dM: 0, lateralM: LANE_LATERAL_M, speedMps: 16 }]));
    record(step(controller, 0.1, [{ carId: 1, dM: 50, lateralM: LANE_LATERAL_M, speedMps: 16 }]));
    record(step(controller, 0.1, [{ carId: 1, dM: 90, lateralM: -11, speedMps: 6 }]));
    record(step(controller, 0.1, [{ carId: 1, dM: 100.2, lateralM: -12.9, speedMps: 0 }]));
    expect(controller.snapshot(1).phase).toBe('Service');
    expect(controller.snapshot(1).holdStop).toBe(true);
    const totalSec = controller.snapshot(1).serviceTotalSec;
    expect(totalSec).toBeGreaterThanOrEqual(2.5);
    expect(totalSec).toBeLessThanOrEqual(3.5);
    record(runService(controller, 1, 0));
    // Szabad sáv: az elengedés azonnal engedélyezett, Kihajtás következik.
    expect(controller.snapshot(1).phase).toBe('Exit');
    expect(controller.snapshot(1).releaseGranted).toBe(true);
    record(step(controller, 0.1, [{ carId: 1, dM: 650, lateralM: LANE_LATERAL_M, speedMps: 16 }]));
    record(step(controller, 0.1, [{ carId: 1, dM: 705, lateralM: -3, speedMps: 25 }]));
    expect(controller.snapshot(1).phase).toBe('OnTrack');
    expect(controller.snapshot(1).stopsCompleted).toBe(1);
    expect(controller.snapshot(1).penaltiesSec).toBe(0);
    const uniquePhases = phases.filter((p, i) => i === 0 || p !== phases[i - 1]);
    expect(uniquePhases).toEqual(['Approach', 'Limiter', 'Stopping', 'Service', 'Exit', 'OnTrack']);
    const types = events.map((e) => e.type);
    for (const expected of [
      'ApproachStarted',
      'EnteredPitLane',
      'StoppingStarted',
      'StoppedInBox',
      'ServiceStarted',
      'ServiceCompleted',
      'Released',
      'ExitedPitLane',
    ] as const) {
      expect(types).toContain(expected);
    }
  });

  it('tűrésen kívüli megállás (hossz): nincs szolgáltatás, korrigálva indul', () => {
    const controller = new PitController(testGeometry(), PARAMS, 7);
    controller.requestStop(1, 0, TIRE_ONLY);
    const events = driveToBox(controller, 1, 0, 101.2);
    expect(events.map((e) => e.type)).toContain('StopOutOfTolerance');
    expect(events.map((e) => e.type)).not.toContain('ServiceStarted');
    expect(controller.snapshot(1).phase).toBe('Stopping');
    expect(controller.snapshot(1).stopErrorLongitudinalM).toBeCloseTo(1.2, 6);
    // Korrekció: visszagurul a tűrésbe és megáll.
    step(controller, 0.1, [{ carId: 1, dM: 100.6, lateralM: BOX_LATERAL_M, speedMps: 1 }]);
    const retry = step(controller, 0.1, [
      { carId: 1, dM: 100.1, lateralM: BOX_LATERAL_M, speedMps: 0 },
    ]);
    expect(retry.map((e) => e.type)).toContain('ServiceStarted');
    expect(controller.snapshot(1).phase).toBe('Service');
  });

  it('tűrésen kívüli megállás (oldal): nincs szolgáltatás; a tűrés határa elfogadott', () => {
    const controller = new PitController(testGeometry(), PARAMS, 7);
    controller.requestStop(1, 0, TIRE_ONLY);
    const events = driveToBox(controller, 1, 0, 100, -12.0);
    expect(events.map((e) => e.type)).toContain('StopOutOfTolerance');
    expect(controller.snapshot(1).phase).toBe('Stopping');

    const edge = new PitController(testGeometry(), PARAMS, 7);
    edge.requestStop(1, 0, TIRE_ONLY);
    driveToBox(edge, 1, 0, 100.5, BOX_LATERAL_M + 0.3);
    expect(edge.snapshot(1).phase).toBe('Service');
  });

  it('boxhely túlhaladása megállás nélkül: elszalasztott kiállás, szolgáltatás nélkül kihajt', () => {
    const controller = new PitController(testGeometry(), PARAMS, 7);
    controller.requestStop(1, 0, TIRE_ONLY);
    step(controller, 0.1, [{ carId: 1, dM: 0, lateralM: LANE_LATERAL_M, speedMps: 16 }]);
    step(controller, 0.1, [{ carId: 1, dM: 90, lateralM: LANE_LATERAL_M, speedMps: 16 }]);
    const events = step(controller, 0.1, [
      { carId: 1, dM: 120, lateralM: LANE_LATERAL_M, speedMps: 16 },
    ]);
    expect(events.map((e) => e.type)).toContain('MissedBox');
    expect(controller.snapshot(1).phase).toBe('Exit');
    step(controller, 0.1, [{ carId: 1, dM: 705, lateralM: -3, speedMps: 25 }]);
    expect(controller.snapshot(1).stopsCompleted).toBe(0);
    expect(controller.boxSnapshot(0).queueCarIds).toEqual([]);
  });

  it('foglalt boxhely: a csapattárs a várakozóhelyen vár, majd sorra kerül', () => {
    const controller = new PitController(testGeometry(), PARAMS, 11);
    controller.requestStop(1, 0, TIRE_ONLY);
    controller.requestStop(2, 0, TIRE_ONLY);
    driveToBox(controller, 1, 0);
    expect(controller.snapshot(1).phase).toBe('Service');
    expect(controller.boxSnapshot(0).occupantCarId).toBe(1);
    expect(controller.boxSnapshot(0).queueCarIds).toEqual([1, 2]);

    step(controller, 0.1, [{ carId: 2, dM: -50, lateralM: -3, speedMps: 25 }]);
    const enterEvents = step(controller, 0.1, [
      { carId: 1, dM: 100, lateralM: BOX_LATERAL_M, speedMps: 0 },
      { carId: 2, dM: 0, lateralM: LANE_LATERAL_M, speedMps: 16 },
    ]);
    expect(enterEvents.map((e) => e.type)).toContain('WaitingForBox');
    expect(controller.snapshot(2).phase).toBe('Waiting');
    const spot = controller.waitingSpot(0);
    expect(controller.snapshot(2).targetDM).toBeCloseTo(spot.dM, 6);
    expect(controller.snapshot(2).targetLateralM).toBeCloseTo(spot.lateralM, 6);

    // A várakozó a gyorssáv folyosóján kívül van: nem blokkolja az
    // elengedést (holtpont-kizárás), pedig a mögöttes résen belül áll.
    step(controller, 0.1, [
      { carId: 1, dM: 100, lateralM: BOX_LATERAL_M, speedMps: 0 },
      { carId: 2, dM: spot.dM, lateralM: spot.lateralM, speedMps: 0 },
    ]);
    expect(controller.isLaneClearForRelease(0)).toBe(true);

    const serviceEvents = runService(controller, 1, 0, [
      { carId: 2, dM: spot.dM, lateralM: spot.lateralM, speedMps: 0 },
    ]);
    expect(serviceEvents.map((e) => e.type)).toContain('Released');
    expect(controller.snapshot(1).phase).toBe('Exit');

    const promote = step(controller, 0.1, [
      { carId: 1, dM: 160, lateralM: LANE_LATERAL_M, speedMps: 16 },
      { carId: 2, dM: spot.dM, lateralM: spot.lateralM, speedMps: 0 },
    ]);
    expect(promote.map((e) => e.type)).toContain('BoxAvailable');
    expect(controller.snapshot(2).phase).toBe('Stopping');
    step(controller, 0.1, [
      { carId: 1, dM: 300, lateralM: LANE_LATERAL_M, speedMps: 16 },
      { carId: 2, dM: 100, lateralM: BOX_LATERAL_M, speedMps: 0 },
    ]);
    expect(controller.snapshot(2).phase).toBe('Service');
    expect(controller.boxSnapshot(0).occupantCarId).toBe(2);
  });

  it('igény visszavonása felszabadítja a sort', () => {
    const controller = new PitController(testGeometry(), PARAMS, 11);
    controller.requestStop(1, 0, TIRE_ONLY);
    controller.requestStop(2, 0, TIRE_ONLY);
    controller.cancelStop(1);
    expect(controller.boxSnapshot(0).queueCarIds).toEqual([2]);
    expect(() => controller.requestStop(2, 1, TIRE_ONLY)).toThrow();
    expect(() => controller.requestStop(3, 99, TIRE_ONLY)).toThrow();
    expect(() =>
      controller.requestStop(3, 1, { compoundId: 'unknown', fuelKg: 0, repairs: [] }),
    ).toThrow();
  });
});

describe('W10 büntetések és elengedés', () => {
  it('boxutcai sebességtúllépés büntetése, újraélesítéssel', () => {
    const controller = new PitController(testGeometry(), PARAMS, 3);
    // Pályán, a boxutca mellett haladva nincs büntetés.
    step(controller, 0.1, [{ carId: 9, dM: 100, lateralM: 0, speedMps: 60 }]);
    expect(controller.snapshot(9).penaltiesSec).toBe(0);

    controller.requestStop(1, 0, TIRE_ONLY);
    const first = step(controller, 0.1, [
      { carId: 1, dM: 10, lateralM: LANE_LATERAL_M, speedMps: 20 },
    ]);
    const penalty = first.find((e) => e.type === 'SpeedingPenalty');
    expect(penalty).toBeDefined();
    expect(penalty?.valueSec).toBeCloseTo(5 + (20 - LIMIT_MPS), 6);
    // Folyamatos túllépés nem büntet újra.
    const again = step(controller, 0.1, [
      { carId: 1, dM: 30, lateralM: LANE_LATERAL_M, speedMps: 21 },
    ]);
    expect(again.map((e) => e.type)).not.toContain('SpeedingPenalty');
    // Szabályos szakasz után újra büntethető.
    for (let i = 0; i < 25; i += 1) {
      step(controller, 0.1, [{ carId: 1, dM: 40, lateralM: LANE_LATERAL_M, speedMps: 16 }]);
    }
    const second = step(controller, 0.1, [
      { carId: 1, dM: 45, lateralM: LANE_LATERAL_M, speedMps: 19 },
    ]);
    expect(second.map((e) => e.type)).toContain('SpeedingPenalty');
    expect(controller.snapshot(1).penaltiesSec).toBeGreaterThan(13);
  });

  it('kijárati vonal idő előtti átlépése büntetést von maga után', () => {
    const controller = new PitController(testGeometry(), PARAMS, 5);
    controller.requestStop(1, 0, TIRE_ONLY);
    driveToBox(controller, 1, 0);
    runService(controller, 1, 0);
    expect(controller.snapshot(1).phase).toBe('Exit');
    const events = step(controller, 0.1, [{ carId: 1, dM: 300, lateralM: -5, speedMps: 16 }]);
    const penalty = events.find((e) => e.type === 'ExitLinePenalty');
    expect(penalty?.valueSec).toBe(PARAMS.exitLinePenaltySec);
    expect(controller.snapshot(1).phase).toBe('OnTrack');
    expect(controller.snapshot(1).stopsCompleted).toBe(1);
  });

  it('elengedés csak szabad sáv esetén', () => {
    const controller = new PitController(testGeometry(), PARAMS, 5);
    controller.requestStop(1, 0, TIRE_ONLY);
    driveToBox(controller, 1, 0);
    // Blokkoló autó a gyorssávban, a box előtt 10 m-rel.
    const blocked = runService(controller, 1, 0, [
      { carId: 2, dM: 110, lateralM: LANE_LATERAL_M, speedMps: 10 },
    ]);
    expect(blocked.map((e) => e.type)).toContain('ServiceCompleted');
    expect(blocked.map((e) => e.type)).not.toContain('Released');
    expect(controller.snapshot(1).phase).toBe('Release');
    expect(controller.snapshot(1).holdStop).toBe(true);
    expect(controller.snapshot(1).releaseGranted).toBe(false);
    // A blokkoló továbbhalad: elengedés.
    const freed = step(controller, 0.1, [
      { carId: 1, dM: 100, lateralM: BOX_LATERAL_M, speedMps: 0 },
      { carId: 2, dM: 160, lateralM: LANE_LATERAL_M, speedMps: 16 },
    ]);
    expect(freed.map((e) => e.type)).toContain('Released');
    expect(controller.snapshot(1).phase).toBe('Exit');
  });

  it('sávszabad-ellenőrzés: elöl/hátul rés és közeledési idő', () => {
    const controller = new PitController(testGeometry(), PARAMS, 5);
    const place = (dM: number, speedMps: number, lateralM: number = LANE_LATERAL_M): void => {
      step(controller, 0.1, [{ carId: 2, dM, lateralM, speedMps }]);
    };
    place(110, 10);
    expect(controller.isLaneClearForRelease(0)).toBe(false); // elöl 10 m
    place(140, 16);
    expect(controller.isLaneClearForRelease(0)).toBe(true); // elöl 40 m
    place(90, 10);
    expect(controller.isLaneClearForRelease(0)).toBe(false); // hátul 10 m
    place(60, 16);
    expect(controller.isLaneClearForRelease(0)).toBe(true); // hátul 40 m, érkezés 2,5 s
    place(60, 40);
    expect(controller.isLaneClearForRelease(0)).toBe(false); // hátul 40 m, érkezés 1,0 s
    place(90, 10, BOX_LATERAL_M);
    expect(controller.isLaneClearForRelease(0)).toBe(true); // nem a gyorssávban van
  });
});

describe('W10 szolgáltatás-idők', () => {
  it('tankolás kg/(kg/s), javítás részrendszerenként és szintenként', () => {
    const fuelOnly = serviceBreakdown({ compoundId: null, fuelKg: 30, repairs: [] }, PARAMS, 3);
    expect(fuelOnly.fuelSec).toBeCloseTo(10, 9);
    expect(fuelOnly.totalSec).toBeCloseTo(10, 9);
    const repairOnly = serviceBreakdown(
      {
        compoundId: null,
        fuelKg: 0,
        repairs: [
          { subsystem: 'aero', level: 2 },
          { subsystem: 'suspension', level: 1 },
        ],
      },
      PARAMS,
      3,
    );
    expect(repairOnly.repairSec).toBe(2 * 4 + 1 * 6);
    expect(repairOnly.totalSec).toBe(14);
  });

  it('párhuzamosság szabálycsomag-adat: három mód', () => {
    expect(combineServiceSec(3, 10, 14, 'all-parallel')).toBe(14);
    expect(combineServiceSec(3, 10, 14, 'all-sequential')).toBe(27);
    expect(combineServiceSec(3, 10, 14, 'fuel-sequential')).toBe(24);
    const sequential: PitParams = { ...PARAMS, parallelism: 'all-sequential' };
    const breakdown = serviceBreakdown(
      { compoundId: 'soft', fuelKg: 30, repairs: [{ subsystem: 'aero', level: 1 }] },
      sequential,
      3,
    );
    expect(breakdown.totalSec).toBe(3 + 10 + 4);
  });

  it('kerékcsere 2,5–3,5 s seedelt szórással, determinisztikusan', () => {
    const durations: number[] = [];
    for (let seed = 1; seed <= 50; seed += 1) {
      const controller = new PitController(testGeometry(), PARAMS, seed);
      controller.requestStop(1, 0, TIRE_ONLY);
      driveToBox(controller, 1, 0);
      durations.push(controller.snapshot(1).serviceTotalSec);
    }
    for (const d of durations) {
      expect(d).toBeGreaterThanOrEqual(2.5);
      expect(d).toBeLessThanOrEqual(3.5);
    }
    expect(new Set(durations.map((d) => d.toFixed(6))).size).toBeGreaterThan(40);
    // Azonos seed → bitre azonos idő.
    const again = new PitController(testGeometry(), PARAMS, 17);
    again.requestStop(1, 0, TIRE_ONLY);
    driveToBox(again, 1, 0);
    expect(again.snapshot(1).serviceTotalSec).toBe(durations[16]);
    const mean = durations.reduce((a, b) => a + b, 0) / durations.length;
    console.log(
      `kerékcsere 50 seed: min ${Math.min(...durations).toFixed(3)} s, ` +
        `max ${Math.max(...durations).toFixed(3)} s, átlag ${mean.toFixed(3)} s`,
    );
    expect(mean).toBeGreaterThan(2.85);
    expect(mean).toBeLessThan(3.15);
  });
});

describe('W10 box-adatmodell és becslő (T-W10-07)', () => {
  it('menü: keverék-léptetés, üzemanyag-szórás, javítás kapcsoló', () => {
    let menu = defaultPitMenu(PARAMS);
    expect(menu.compoundId).toBe('medium');
    menu = cycleCompound(menu, PARAMS, 1);
    expect(menu.compoundId).toBe('hard');
    menu = cycleCompound(menu, PARAMS, -1);
    menu = cycleCompound(menu, PARAMS, -1);
    expect(menu.compoundId).toBe('soft');
    menu = cycleCompound(menu, PARAMS, -1);
    expect(menu.compoundId).toBeNull();
    menu = adjustFuelKg(menu, 25, 60);
    expect(menu.fuelKg).toBe(25);
    menu = adjustFuelKg(menu, 100, 60);
    expect(menu.fuelKg).toBe(60);
    menu = adjustFuelKg(menu, -100, 60);
    expect(menu.fuelKg).toBe(0);
    menu = toggleRepair(menu);
    expect(menu.repair).toBe(true);
  });

  it('igényépítés: javítás csak kérésre kerül bele', () => {
    const damage = [{ subsystem: 'aero', level: 2 }];
    const withRepair = buildPitRequest(
      { compoundId: 'soft', fuelKg: 12, repair: true },
      damage,
      PARAMS,
    );
    expect(withRepair.repairs).toEqual(damage);
    const without = buildPitRequest(
      { compoundId: 'soft', fuelKg: 12, repair: false },
      damage,
      PARAMS,
    );
    expect(without.repairs).toEqual([]);
    expect(() =>
      buildPitRequest({ compoundId: 'x', fuelKg: 0, repair: false }, [], PARAMS),
    ).toThrow();
    expect(() =>
      buildPitRequest({ compoundId: null, fuelKg: -1, repair: false }, [], PARAMS),
    ).toThrow();
    expect(() =>
      buildPitRequest(
        { compoundId: null, fuelKg: 0, repair: true },
        [{ subsystem: 'x', level: 1 }],
        PARAMS,
      ),
    ).toThrow();
  });

  it('állásidő-becslő pontossága: tényleges idő a sávban, hiba ≤ 0,5 s', () => {
    const request: PitServiceRequest = {
      compoundId: 'medium',
      fuelKg: 9,
      repairs: [{ subsystem: 'aero', level: 0.5 }],
    };
    const estimate = estimateStopSec(request, PARAMS);
    // Tankolás 3 s + max(kerék 3,0; javítás 2) = 6 s várható.
    expect(estimate.expectedSec).toBeCloseTo(6, 9);
    expect(estimate.minSec).toBeLessThanOrEqual(estimate.expectedSec);
    expect(estimate.maxSec).toBeGreaterThanOrEqual(estimate.expectedSec);

    let maxError = 0;
    let errorSum = 0;
    for (let seed = 1; seed <= 50; seed += 1) {
      const controller = new PitController(testGeometry(), PARAMS, seed);
      controller.requestStop(1, 0, request);
      driveToBox(controller, 1, 0);
      const actual = controller.snapshot(1).serviceTotalSec;
      expect(actual).toBeGreaterThanOrEqual(estimate.minSec - 1e-9);
      expect(actual).toBeLessThanOrEqual(estimate.maxSec + 1e-9);
      maxError = Math.max(maxError, Math.abs(actual - estimate.expectedSec));
      errorSum += Math.abs(actual - estimate.expectedSec);
    }
    console.log(
      `becslő 50 seed: várható ${estimate.expectedSec.toFixed(2)} s, ` +
        `max hiba ${maxError.toFixed(3)} s, átlagos abszolút hiba ${(errorSum / 50).toFixed(3)} s`,
    );
    expect(maxError).toBeLessThanOrEqual(0.5);

    // Kerékcsere nélkül a becslés pontos.
    const exact = estimateStopSec(
      { compoundId: null, fuelKg: 15, repairs: [{ subsystem: 'aero', level: 1 }] },
      PARAMS,
    );
    expect(exact.minSec).toBe(exact.maxSec);
    expect(exact.expectedSec).toBe(5 + 4);
  });
});

describe('W10 játékos-segédek (tiszta függvények)', () => {
  it('automata sebességkorlátozó: ki/be, profil a bejárat előtt, tartás a zónában', () => {
    const off = pitLimiterCommand(
      { enabled: false, speedMps: 40, speedLimitMps: LIMIT_MPS, distanceToEntryM: 0 },
      PARAMS,
    );
    expect(off.active).toBe(false);
    expect(off.throttleCap01).toBe(1);
    expect(off.brake01).toBe(0);

    const inZoneFast = pitLimiterCommand(
      { enabled: true, speedMps: 20, speedLimitMps: LIMIT_MPS, distanceToEntryM: 0 },
      PARAMS,
    );
    expect(inZoneFast.targetSpeedMps).toBeCloseTo(LIMIT_MPS - PARAMS.limiterMarginMps, 9);
    expect(inZoneFast.throttleCap01).toBe(0);
    expect(inZoneFast.brake01).toBeGreaterThan(0);

    const inZoneSlow = pitLimiterCommand(
      { enabled: true, speedMps: 10, speedLimitMps: LIMIT_MPS, distanceToEntryM: 0 },
      PARAMS,
    );
    expect(inZoneSlow.brake01).toBe(0);
    expect(inZoneSlow.throttleCap01).toBeGreaterThan(0);

    const far = pitLimiterCommand(
      { enabled: true, speedMps: 40, speedLimitMps: LIMIT_MPS, distanceToEntryM: 200 },
      PARAMS,
    );
    const near = pitLimiterCommand(
      { enabled: true, speedMps: 40, speedLimitMps: LIMIT_MPS, distanceToEntryM: 20 },
      PARAMS,
    );
    expect(far.targetSpeedMps as number).toBeGreaterThan(near.targetSpeedMps as number);
    expect(near.targetSpeedMps as number).toBeGreaterThan(LIMIT_MPS);
  });

  it('boxutca-kormányzás célpontja állapotonként és kormányzási javaslat', () => {
    const geometry = testGeometry();
    const waiting = { targetDM: 85, targetLateralM: -11.4 };
    expect(pitSteeringTargetForPhase('Approach', geometry, 0, waiting).targetLateralM).toBe(
      LANE_LATERAL_M,
    );
    expect(pitSteeringTargetForPhase('Waiting', geometry, 0, waiting)).toEqual(waiting);
    expect(pitSteeringTargetForPhase('Stopping', geometry, 0, waiting)).toEqual({
      targetDM: 100,
      targetLateralM: BOX_LATERAL_M,
    });
    expect(pitSteeringTargetForPhase('Exit', geometry, 0, waiting).targetDM).toBe(700);

    const left = pitSteeringCommand(
      {
        carDM: 80,
        carLateralM: LANE_LATERAL_M,
        speedMps: 8,
        target: { targetDM: 100, targetLateralM: BOX_LATERAL_M },
      },
      PARAMS,
    );
    expect(left.steer01).toBeLessThan(0); // jobbra, a box felé
    expect(left.lateralErrorM).toBeCloseTo(-3.5, 9);
    const centered = pitSteeringCommand(
      {
        carDM: 95,
        carLateralM: BOX_LATERAL_M,
        speedMps: 2,
        target: { targetDM: 100, targetLateralM: BOX_LATERAL_M },
      },
      PARAMS,
    );
    expect(centered.steer01).toBe(0);
    const clamped = pitSteeringCommand(
      {
        carDM: 99,
        carLateralM: 0,
        speedMps: 2,
        target: { targetDM: 100, targetLateralM: BOX_LATERAL_M },
      },
      PARAMS,
    );
    expect(clamped.steer01).toBe(-1);
    expect(pitStopSpeedTargetMps(0, LIMIT_MPS, PARAMS)).toBe(0);
    expect(pitStopSpeedTargetMps(1000, LIMIT_MPS, PARAMS)).toBeCloseTo(
      LIMIT_MPS - PARAMS.limiterMarginMps,
      9,
    );
  });

  it('szkriptelt játékos-kiállás mindkét segéddel: büntetés nélkül, tűrésen belül', () => {
    const controller = new PitController(testGeometry(), PARAMS, 99);
    const menu = { compoundId: 'soft', fuelKg: 6, repair: false };
    controller.requestStop(1, 2, buildPitRequest(menu, [], PARAMS));
    const geometry = controller.geometry;
    let dM = -250;
    let lateralM = -2;
    let speedMps = 38;
    const dt = 0.05;
    let served = false;
    for (let i = 0; i < 4000; i += 1) {
      const events = step(controller, dt, [{ carId: 1, dM, lateralM, speedMps }]);
      if (events.some((e) => e.type === 'ServiceStarted')) served = true;
      const snap = controller.snapshot(1);
      if (snap.phase === 'OnTrack' && snap.stopsCompleted === 1) break;
      const limiter = pitLimiterCommand(
        {
          enabled: true,
          speedMps,
          speedLimitMps: LIMIT_MPS,
          distanceToEntryM: Math.max(0, -dM),
        },
        PARAMS,
      );
      let desired = Math.min(38, limiter.targetSpeedMps ?? LIMIT_MPS);
      if (
        snap.phase === 'Stopping' ||
        snap.phase === 'Waiting' ||
        (snap.phase === 'Limiter' && snap.targetDM - dM < 80)
      ) {
        desired = Math.min(desired, pitStopSpeedTargetMps(snap.targetDM - dM, LIMIT_MPS, PARAMS));
      }
      if (snap.holdStop) desired = 0;
      if (snap.phase === 'Exit' && dM >= geometry.exitDM) desired = 30;
      // Fékezési előrecsatolás: a profil mentén a segéd fékezése tartja
      // a célsebességet, nem csak a hibaarányos korrekció.
      const accel =
        dM < 0 && speedMps >= desired - 0.2
          ? -6
          : Math.max(-12, Math.min(5, (desired - speedMps) * 4));
      speedMps = Math.max(0, speedMps + accel * dt);
      const target = pitSteeringTargetForPhase(snap.phase, geometry, snap.boxIndex, {
        targetDM: snap.targetDM,
        targetLateralM: snap.targetLateralM,
      });
      const steering = pitSteeringCommand(
        { carDM: dM, carLateralM: lateralM, speedMps, target },
        PARAMS,
      );
      const mergeLateral = snap.phase === 'Exit' && dM >= geometry.exitDM ? -2 : null;
      const lateralTarget = mergeLateral ?? target.targetLateralM;
      const lateralRate =
        mergeLateral !== null
          ? Math.max(-2, Math.min(2, lateralTarget - lateralM))
          : steering.steer01 * 4;
      lateralM += lateralRate * dt;
      dM += speedMps * dt;
    }
    const snap = controller.snapshot(1);
    expect(served).toBe(true);
    expect(snap.stopsCompleted).toBe(1);
    expect(snap.penaltiesSec).toBe(0);
    expect(Math.abs(snap.stopErrorLongitudinalM as number)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(snap.stopErrorLateralM as number)).toBeLessThanOrEqual(0.3);
  });
});

describe('SC-PIT-50 előkészítés: 20 autós kiállási hullám', () => {
  interface WaveCar {
    carId: number;
    boxIndex: number;
    dM: number;
    lateralM: number;
    speedMps: number;
    done: boolean;
    doneTimeSec: number;
  }

  function runWave(seed: number): {
    completed: number;
    makespanSec: number;
    penaltiesSec: number;
    overlaps: number;
    maxServicePerBox: number;
    penaltyKinds: string[];
  } {
    const geometry = testGeometry(10);
    const controller = new PitController(geometry, PARAMS, seed);
    const rng = new Prng(seed).fork('wave-start');
    const cars: WaveCar[] = Array.from({ length: 20 }, (_, i) => ({
      carId: i + 1,
      boxIndex: i % 10,
      dM: -30 - i * 18 - rng.nextRange(0, 8),
      lateralM: LANE_LATERAL_M,
      speedMps: 25,
      done: false,
      doneTimeSec: -1,
    }));
    for (const car of cars) {
      controller.requestStop(car.carId, car.boxIndex, {
        compoundId: 'medium',
        fuelKg: (car.carId % 5) * 3,
        repairs: car.carId % 4 === 0 ? [{ subsystem: 'aero', level: 1 }] : [],
      });
    }
    const dt = 0.1;
    const penaltyKinds: string[] = [];
    const serviceIntervals: { boxIndex: number; startSec: number; endSec: number }[] = [];
    const openService = new Map<number, { boxIndex: number; startSec: number }>();
    let overlaps = 0;
    let maxServicePerBox = 0;
    let timeSec = 0;
    for (let tick = 0; tick < 6000; tick += 1) {
      timeSec += dt;
      const events = step(
        controller,
        dt,
        cars.map((c) => ({
          carId: c.carId,
          dM: c.dM,
          lateralM: c.lateralM,
          speedMps: c.speedMps,
        })),
      );
      for (const event of events) {
        if (event.type === 'SpeedingPenalty' || event.type === 'ExitLinePenalty') {
          penaltyKinds.push(
            `${event.type} car${event.carId} t=${event.timeSec.toFixed(1)} ${event.detail}`,
          );
        }
        if (event.type === 'ServiceStarted') {
          openService.set(event.carId, { boxIndex: event.boxIndex, startSec: event.timeSec });
        } else if (event.type === 'ServiceCompleted') {
          const open = openService.get(event.carId);
          if (open !== undefined) {
            serviceIntervals.push({ ...open, endSec: event.timeSec });
            openService.delete(event.carId);
          }
        }
      }
      // Egy boxban egyszerre legfeljebb egy autó szolgáltatásban/elengedésben.
      const perBox = new Map<number, number>();
      for (const car of cars) {
        const snap = controller.snapshot(car.carId);
        if (snap.phase === 'Service' || snap.phase === 'Release') {
          perBox.set(snap.boxIndex, (perBox.get(snap.boxIndex) ?? 0) + 1);
        }
        if (!car.done && snap.phase === 'OnTrack' && snap.stopsCompleted === 1) {
          car.done = true;
          car.doneTimeSec = timeSec;
        }
      }
      for (const count of perBox.values()) {
        maxServicePerBox = Math.max(maxServicePerBox, count);
        if (count > 1) overlaps += 1;
      }
      if (cars.every((c) => c.done)) break;

      // Egyszerűsített mozgás: célsebesség-profil + követési távolság.
      for (const car of cars) {
        const snap = controller.snapshot(car.carId);
        let desired: number;
        if (car.done) {
          desired = 30;
        } else if (snap.holdStop) {
          desired = 0;
        } else if (snap.phase === 'Approach' || snap.phase === 'OnTrack') {
          desired = Math.min(
            30,
            Math.sqrt((LIMIT_MPS - 0.2) * (LIMIT_MPS - 0.2) + 2 * 4 * Math.max(0, -car.dM)),
          );
        } else if (snap.phase === 'Exit') {
          desired = car.dM >= geometry.exitDM ? 30 : LIMIT_MPS - 0.2;
        } else {
          const distM = snap.targetDM - car.dM;
          desired = Math.min(LIMIT_MPS - 0.2, Math.sqrt(2 * 2.5 * Math.max(0, distM)));
          if (distM <= 0.05) desired = 0;
        }
        // Követés: azonos folyosóban elöl haladó autó.
        for (const other of cars) {
          if (other.carId === car.carId) continue;
          const gapM = other.dM - car.dM;
          if (gapM > 0 && gapM < 11 && Math.abs(other.lateralM - car.lateralM) < 1.7) {
            desired = Math.min(desired, Math.max(0, (other.speedMps * (gapM - 5.5)) / 5.5));
          }
        }
        car.speedMps = Math.max(
          0,
          car.speedMps + Math.max(-8 * dt, Math.min(5 * dt, desired - car.speedMps)),
        );
        const lateralTarget =
          car.done || (snap.phase === 'Exit' && car.dM >= geometry.exitDM)
            ? -2
            : snap.targetLateralM;
        const lateralDelta = Math.max(-2 * dt, Math.min(2 * dt, lateralTarget - car.lateralM));
        car.lateralM += lateralDelta;
        car.dM += car.speedMps * dt;
      }
    }
    // Szolgáltatási intervallumok boxonként nem fedhetik egymást.
    for (let boxIndex = 0; boxIndex < 10; boxIndex += 1) {
      const intervals = serviceIntervals
        .filter((i) => i.boxIndex === boxIndex)
        .sort((a, b) => a.startSec - b.startSec);
      for (let i = 1; i < intervals.length; i += 1) {
        if (
          (intervals[i] as { startSec: number }).startSec <
          (intervals[i - 1] as { endSec: number }).endSec - 1e-9
        ) {
          overlaps += 1;
        }
      }
    }
    return {
      completed: cars.filter((c) => c.done).length,
      makespanSec: Math.max(...cars.map((c) => c.doneTimeSec)),
      penaltiesSec: cars.reduce((sum, c) => sum + controller.snapshot(c.carId).penaltiesSec, 0),
      penaltyKinds,
      overlaps,
      maxServicePerBox,
    };
  }

  it('10 seed × 20 autó: mindenki kiáll és kihajt, holtpont 0, büntetés 0', () => {
    const makespans: number[] = [];
    for (let seed = 1; seed <= 10; seed += 1) {
      const result = runWave(seed * 1000 + 17);
      makespans.push(result.makespanSec);
      expect(result.completed).toBe(20);
      if (result.penaltiesSec !== 0) console.log('büntetések:', result.penaltyKinds);
      expect(result.penaltiesSec).toBe(0);
      expect(result.overlaps).toBe(0);
      expect(result.maxServicePerBox).toBeLessThanOrEqual(1);
      expect(result.makespanSec).toBeLessThan(400);
    }
    console.log(
      `kiállási hullám 10 seed: makespan min ${Math.min(...makespans).toFixed(1)} s, ` +
        `max ${Math.max(...makespans).toFixed(1)} s, ` +
        `átlag ${(makespans.reduce((a, b) => a + b, 0) / makespans.length).toFixed(1)} s`,
    );
    // Determinizmus: azonos seed azonos makespan.
    expect(runWave(1017).makespanSec).toBe(makespans[0]);
  });
});
