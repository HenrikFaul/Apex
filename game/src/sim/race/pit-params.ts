/** Box-paraméterek és szolgáltatás-idők (W10 4.7, T-W10-06). */

import { ApexError, ErrorCode } from '../../core/result';

/** Kiállás-állapotok (W10 4.7; a Waiting a foglalt box esete). */
export type PitPhase =
  'OnTrack' | 'Approach' | 'Limiter' | 'Waiting' | 'Stopping' | 'Service' | 'Release' | 'Exit';

/** Szolgáltatások párhuzamossága: szabálycsomag-adat (W10 4.7). */
export type PitParallelism = 'all-parallel' | 'all-sequential' | 'fuel-sequential';

/** Egy javítandó részrendszer a sérülési szintjével. */
export interface PitRepairItem {
  readonly subsystem: string;
  /** Sérülési szint (pozitív; a W10 sérülésmodell skálája). */
  readonly level: number;
}

/** Egy kiállás szolgáltatás-igénye (a box-adatmodell ebből építkezik). */
export interface PitServiceRequest {
  /** Választott keverék azonosítója; null = nincs kerékcsere. */
  readonly compoundId: string | null;
  /** Tankolandó mennyiség [kg]; 0 = nincs tankolás. */
  readonly fuelKg: number;
  readonly repairs: readonly PitRepairItem[];
}

export const EMPTY_PIT_SERVICE: PitServiceRequest = {
  compoundId: null,
  fuelKg: 0,
  repairs: [],
};

/** Box-paraméterek adatként, mértékegységgel (data/race/pit.json). */
export interface PitParams {
  /** Megállási tűrés hosszában a boxhely középpontjához képest [m]. */
  readonly stopToleranceLongitudinalM: number;
  /** Megállási tűrés oldalt a boxhely középpontjához képest [m]. */
  readonly stopToleranceLateralM: number;
  /** Ennél nem nagyobb sebesség számít megállásnak [m/s]. */
  readonly stoppedSpeedMps: number;
  /** A boxhely előtt ennyivel kezdődik a Megállás szakasz [m]. */
  readonly stoppingApproachM: number;
  /** A boxhelyet ennyivel túlhaladva a kiállás elszalasztottnak számít [m]. */
  readonly missedBoxMarginM: number;
  /** Közelítés: a bejárat előtt ennyivel aktiválódik az állapot [m]. */
  readonly approachDistanceM: number;
  /** Várakozóhely távolsága a boxhely előtt [m]. */
  readonly waitingOffsetM: number;
  /** Kerékcsere-idő alsó/felső határa, seedelt szórással [s]. */
  readonly tireChangeMinSec: number;
  readonly tireChangeMaxSec: number;
  /** Tankolási sebesség [kg/s]. */
  readonly fuelRateKgPerSec: number;
  /** Javítási idő részrendszerenként és szintenként [s/szint]. */
  readonly repairSecPerLevel: Readonly<Record<string, number>>;
  readonly parallelism: PitParallelism;
  /** Választható keverékek azonosítói. */
  readonly compounds: readonly string[];
  /** Sebességkorlát-tűrés a büntetés előtt [m/s]. */
  readonly speedToleranceMps: number;
  /** Boxutcai sebességtúllépés alapbüntetése [s]. */
  readonly speedingBasePenaltySec: number;
  /** További büntetés a túllépés minden m/s-ára [s/(m/s)]. */
  readonly speedingPenaltyPerMpsSec: number;
  /** Újabb sebességtúllépés csak ennyi szabályos idő után büntethető [s]. */
  readonly speedingRearmSec: number;
  /** Kijárati vonal idő előtti átlépésének büntetése [s]. */
  readonly exitLinePenaltySec: number;
  /** Elengedés: szabad sáv szükséges az autó előtt ennyi hosszon [m]. */
  readonly releaseGapAheadM: number;
  /** Elengedés: szabad sáv szükséges az autó mögött ennyi hosszon [m]. */
  readonly releaseGapBehindM: number;
  /** Elengedés: hátulról érkező autó ennél kisebb érkezési időnél blokkol [s]. */
  readonly releaseMinTimeGapSec: number;
  /** A gyorssáv folyosójának fél szélessége a sávközép körül [m]. */
  readonly laneHalfWidthM: number;
  /** Automata sebességkorlátozó biztonsági margója a korlát alatt [m/s]. */
  readonly limiterMarginMps: number;
  /** Automata korlátozó fékezési profiljának lassulása [m/s^2]. */
  readonly limiterBrakeDecelMps2: number;
  /** Boxutca-kormányzás: előrenézés sebességfüggő része [s]. */
  readonly steeringLookaheadSec: number;
  /** Boxutca-kormányzás: legnagyobb előrenézés [m]. */
  readonly steeringMaxLookaheadM: number;
}

export const DEFAULT_PIT_PARAMS: PitParams = {
  stopToleranceLongitudinalM: 0.5,
  stopToleranceLateralM: 0.3,
  stoppedSpeedMps: 0.15,
  stoppingApproachM: 25,
  missedBoxMarginM: 8,
  approachDistanceM: 150,
  waitingOffsetM: 15,
  tireChangeMinSec: 2.5,
  tireChangeMaxSec: 3.5,
  fuelRateKgPerSec: 3.0,
  repairSecPerLevel: {
    aero: 4,
    floor: 5,
    suspension: 6,
    steering: 6,
    brakes: 5,
    cooling: 6,
    gearbox: 8,
    engine: 10,
  },
  parallelism: 'fuel-sequential',
  compounds: ['soft', 'medium', 'hard', 'intermediate', 'wet'],
  speedToleranceMps: 0.3,
  speedingBasePenaltySec: 5,
  speedingPenaltyPerMpsSec: 1,
  speedingRearmSec: 2,
  exitLinePenaltySec: 5,
  releaseGapAheadM: 18,
  releaseGapBehindM: 25,
  releaseMinTimeGapSec: 1.2,
  laneHalfWidthM: 1.9,
  limiterMarginMps: 0.2,
  limiterBrakeDecelMps2: 4,
  steeringLookaheadSec: 0.6,
  steeringMaxLookaheadM: 20,
};

function fail(message: string): never {
  throw new ApexError({
    code: ErrorCode.SimInvalidArgument,
    category: 'sim',
    message: `pit: ${message}`,
  });
}

function num(obj: Record<string, unknown>, key: string, min: number, max: number): number {
  const value = obj[key];
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    fail(`${key} véges szám kell legyen [${min}, ${max}] tartományban.`);
  }
  return value;
}

function parseParallelism(obj: Record<string, unknown>): PitParallelism {
  const value = obj['parallelism'];
  if (value !== 'all-parallel' && value !== 'all-sequential' && value !== 'fuel-sequential') {
    fail('parallelism: all-parallel | all-sequential | fuel-sequential.');
  }
  return value;
}

function parseCompounds(obj: Record<string, unknown>): string[] {
  const raw = obj['compounds'];
  if (
    !Array.isArray(raw) ||
    raw.length === 0 ||
    raw.some((c) => typeof c !== 'string' || c.length === 0)
  ) {
    fail('compounds: nem üres string-lista kell.');
  }
  return [...(raw as string[])];
}

function parseRepairSecPerLevel(obj: Record<string, unknown>): Record<string, number> {
  const raw = obj['repairSecPerLevel'];
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    fail('repairSecPerLevel: objektum kell.');
  }
  const result: Record<string, number> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0 || value > 600) {
      fail(`repairSecPerLevel.${key} pozitív véges szám kell legyen [s/szint].`);
    }
    result[key] = value;
  }
  if (Object.keys(result).length === 0) {
    fail('repairSecPerLevel: legalább egy részrendszer kell.');
  }
  return result;
}

/** Külső box-paraméteradat (data/race/pit.json `params` mezője) validálása. */
export function parsePitParams(raw: unknown): PitParams {
  if (typeof raw !== 'object' || raw === null) fail('params objektum kell.');
  const obj = raw as Record<string, unknown>;
  const params: PitParams = {
    stopToleranceLongitudinalM: num(obj, 'stopToleranceLongitudinalM', 0.01, 5),
    stopToleranceLateralM: num(obj, 'stopToleranceLateralM', 0.01, 5),
    stoppedSpeedMps: num(obj, 'stoppedSpeedMps', 0, 5),
    stoppingApproachM: num(obj, 'stoppingApproachM', 1, 200),
    missedBoxMarginM: num(obj, 'missedBoxMarginM', 0.5, 100),
    approachDistanceM: num(obj, 'approachDistanceM', 1, 1000),
    waitingOffsetM: num(obj, 'waitingOffsetM', 1, 100),
    tireChangeMinSec: num(obj, 'tireChangeMinSec', 0.1, 60),
    tireChangeMaxSec: num(obj, 'tireChangeMaxSec', 0.1, 60),
    fuelRateKgPerSec: num(obj, 'fuelRateKgPerSec', 0.01, 100),
    repairSecPerLevel: parseRepairSecPerLevel(obj),
    parallelism: parseParallelism(obj),
    compounds: parseCompounds(obj),
    speedToleranceMps: num(obj, 'speedToleranceMps', 0, 5),
    speedingBasePenaltySec: num(obj, 'speedingBasePenaltySec', 0, 300),
    speedingPenaltyPerMpsSec: num(obj, 'speedingPenaltyPerMpsSec', 0, 60),
    speedingRearmSec: num(obj, 'speedingRearmSec', 0, 60),
    exitLinePenaltySec: num(obj, 'exitLinePenaltySec', 0, 300),
    releaseGapAheadM: num(obj, 'releaseGapAheadM', 0, 200),
    releaseGapBehindM: num(obj, 'releaseGapBehindM', 0, 200),
    releaseMinTimeGapSec: num(obj, 'releaseMinTimeGapSec', 0, 30),
    laneHalfWidthM: num(obj, 'laneHalfWidthM', 0.1, 10),
    limiterMarginMps: num(obj, 'limiterMarginMps', 0, 5),
    limiterBrakeDecelMps2: num(obj, 'limiterBrakeDecelMps2', 0.1, 20),
    steeringLookaheadSec: num(obj, 'steeringLookaheadSec', 0, 5),
    steeringMaxLookaheadM: num(obj, 'steeringMaxLookaheadM', 1, 100),
  };
  if (params.tireChangeMaxSec < params.tireChangeMinSec) {
    fail('tireChangeMaxSec >= tireChangeMinSec kell.');
  }
  return params;
}

/** Szolgáltatás-idők bontásban [s]. */
export interface PitServiceBreakdown {
  readonly tireSec: number;
  readonly fuelSec: number;
  readonly repairSec: number;
  /** A párhuzamossági szabály szerinti összes állásidő [s]. */
  readonly totalSec: number;
}

/** A párhuzamossági szabály alkalmazása a részidőkre. */
export function combineServiceSec(
  tireSec: number,
  fuelSec: number,
  repairSec: number,
  parallelism: PitParallelism,
): number {
  switch (parallelism) {
    case 'all-parallel':
      return Math.max(tireSec, fuelSec, repairSec);
    case 'all-sequential':
      return tireSec + fuelSec + repairSec;
    case 'fuel-sequential':
      // Tankolás közben más munka nem folyhat (endurance-szabály jellegű).
      return fuelSec + Math.max(tireSec, repairSec);
  }
}

/**
 * Szolgáltatás-idők egy igényre, adott kerékcsere-idővel. A becslő a
 * sáv közepét, a tényleges szolgáltatás a seedelt értéket adja át.
 */
export function serviceBreakdown(
  request: PitServiceRequest,
  params: PitParams,
  tireChangeSec: number,
): PitServiceBreakdown {
  validateServiceRequest(request, params);
  const tireSec = request.compoundId === null ? 0 : tireChangeSec;
  const fuelSec = request.fuelKg / params.fuelRateKgPerSec;
  let repairSec = 0;
  for (const item of request.repairs) {
    repairSec += (params.repairSecPerLevel[item.subsystem] as number) * item.level;
  }
  return {
    tireSec,
    fuelSec,
    repairSec,
    totalSec: combineServiceSec(tireSec, fuelSec, repairSec, params.parallelism),
  };
}

/** Szolgáltatás-igény validálása (keverék, üzemanyag, részrendszerek). */
export function validateServiceRequest(request: PitServiceRequest, params: PitParams): void {
  if (request.compoundId !== null && !params.compounds.includes(request.compoundId)) {
    fail(`ismeretlen keverék: ${request.compoundId}.`);
  }
  if (!Number.isFinite(request.fuelKg) || request.fuelKg < 0 || request.fuelKg > 500) {
    fail('fuelKg véges szám kell legyen [0, 500] kg tartományban.');
  }
  for (const item of request.repairs) {
    if (params.repairSecPerLevel[item.subsystem] === undefined) {
      fail(`ismeretlen javítandó részrendszer: ${item.subsystem}.`);
    }
    if (!Number.isFinite(item.level) || item.level <= 0 || item.level > 10) {
      fail(`javítási szint pozitív véges szám kell legyen: ${item.subsystem}.`);
    }
  }
}
