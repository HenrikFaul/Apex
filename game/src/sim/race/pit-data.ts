/**
 * Box-adatmodell és játékos-segédek (W10 4.7 játékos-oldala, T-W10-07).
 *
 * Itt csak az adatmodell és a tiszta logika készül; a képernyő a W17-ben
 * jön. A játékos kézzel hajt be, választható segédekkel:
 *  - automata sebességkorlátozó: célsebesség-profil a bejárat előtt és a
 *    zónában, gázelvétel/fék javaslatként (tiszta függvény);
 *  - automata boxutca-kormányzás: célpont (hossz/oldal) és kormányzási
 *    javaslat az aktuális kiállás-állapot szerint (tiszta függvény).
 * A segédek nem írnak állapotot: a W07 segédréteg / a bemenet alkalmazza
 * őket, kikapcsolva a játékos teljesen kézzel vezet.
 */

import { ApexError, ErrorCode } from '../../core/result';
import type { PitGeometry } from './pit-geometry';
import {
  combineServiceSec,
  serviceBreakdown,
  validateServiceRequest,
  type PitParams,
  type PitPhase,
  type PitRepairItem,
  type PitServiceBreakdown,
  type PitServiceRequest,
} from './pit-params';

function fail(message: string): never {
  throw new ApexError({
    code: ErrorCode.SimInvalidArgument,
    category: 'sim',
    message: `pit-data: ${message}`,
  });
}

/**
 * A játékos boxmenüjének állapota (W17 képernyő ezt szerkeszti):
 * keverék, tankolandó mennyiség, javítás igen/nem.
 */
export interface PitMenuState {
  /** Választott keverék; null = nincs kerékcsere. */
  readonly compoundId: string | null;
  /** Tankolandó mennyiség [kg]. */
  readonly fuelKg: number;
  /** Javítás kérése igen/nem (a részleteket a sérülésállapot adja). */
  readonly repair: boolean;
}

export function defaultPitMenu(params: PitParams): PitMenuState {
  return {
    compoundId: params.compounds[1] ?? params.compounds[0] ?? null,
    fuelKg: 0,
    repair: false,
  };
}

/** Keverék léptetése a menüben (null = nincs csere is választható). */
export function cycleCompound(
  menu: PitMenuState,
  params: PitParams,
  direction: 1 | -1,
): PitMenuState {
  const options: (string | null)[] = [null, ...params.compounds];
  const current = options.indexOf(menu.compoundId);
  const next = options[(current + direction + options.length) % options.length] ?? null;
  return { ...menu, compoundId: next };
}

/** Üzemanyag-mennyiség állítása lépésekben, [0, maxFuelKg] közé szorítva. */
export function adjustFuelKg(menu: PitMenuState, deltaKg: number, maxFuelKg: number): PitMenuState {
  if (!Number.isFinite(deltaKg) || !Number.isFinite(maxFuelKg) || maxFuelKg < 0) {
    fail('adjustFuelKg: véges delta és nemnegatív maxFuelKg kell.');
  }
  const fuelKg = Math.min(maxFuelKg, Math.max(0, menu.fuelKg + deltaKg));
  return { ...menu, fuelKg };
}

export function toggleRepair(menu: PitMenuState): PitMenuState {
  return { ...menu, repair: !menu.repair };
}

/**
 * Menü + aktuális sérülésállapot → szolgáltatás-igény. Javítás csak
 * akkor kerül az igénybe, ha a játékos kérte; a részrendszerek és
 * szintek a sérülésmodell pillanatképéből jönnek.
 */
export function buildPitRequest(
  menu: PitMenuState,
  damage: readonly PitRepairItem[],
  params: PitParams,
): PitServiceRequest {
  const request: PitServiceRequest = {
    compoundId: menu.compoundId,
    fuelKg: menu.fuelKg,
    repairs: menu.repair ? [...damage] : [],
  };
  validateServiceRequest(request, params);
  return request;
}

/** Várható állásidő becslése bontással és sávval [s]. */
export interface PitStopEstimate {
  /** Várható érték: a kerékcsere-sáv közepével számolva [s]. */
  readonly expectedSec: number;
  /** Alsó/felső határ a kerékcsere-szórás két végével [s]. */
  readonly minSec: number;
  readonly maxSec: number;
  readonly breakdown: PitServiceBreakdown;
}

/**
 * Állásidő-becslő: tankolás és javítás pontos, a kerékcsere várható
 * értéke a [min, max] sáv közepe. A tényleges állásidő ezért mindig a
 * [minSec, maxSec] sávban van, és legfeljebb a sáv fél szélességével
 * tér el a várható értéktől.
 */
export function estimateStopSec(request: PitServiceRequest, params: PitParams): PitStopEstimate {
  const midTireSec = (params.tireChangeMinSec + params.tireChangeMaxSec) / 2;
  const breakdown = serviceBreakdown(request, params, midTireSec);
  const atBound = (tireSec: number): number =>
    combineServiceSec(
      request.compoundId === null ? 0 : tireSec,
      breakdown.fuelSec,
      breakdown.repairSec,
      params.parallelism,
    );
  return {
    expectedSec: breakdown.totalSec,
    minSec: atBound(params.tireChangeMinSec),
    maxSec: atBound(params.tireChangeMaxSec),
    breakdown,
  };
}

/** Automata sebességkorlátozó bemenete. */
export interface PitLimiterInput {
  readonly enabled: boolean;
  readonly speedMps: number;
  readonly speedLimitMps: number;
  /** Távolság a bejárati vonalig [m]; 0 vagy negatív = már a zónában. */
  readonly distanceToEntryM: number;
}

export interface PitLimiterOutput {
  readonly active: boolean;
  /** Célsebesség [m/s]; null, ha a segéd inaktív. */
  readonly targetSpeedMps: number | null;
  /** Gázpedál-plafon [0..1]. */
  readonly throttleCap01: number;
  /** Fékjavaslat [0..1]. */
  readonly brake01: number;
}

/**
 * Automata sebességkorlátozó (tiszta függvény). A bejárat előtt fékezési
 * profillal közelít a korláthoz, a zónában a korlát alatt tart
 * biztonsági margóval, így bekapcsolva sebességtúllépés nem történik.
 */
export function pitLimiterCommand(input: PitLimiterInput, params: PitParams): PitLimiterOutput {
  if (!input.enabled) {
    return { active: false, targetSpeedMps: null, throttleCap01: 1, brake01: 0 };
  }
  const zoneTarget = Math.max(0, input.speedLimitMps - params.limiterMarginMps);
  const targetSpeedMps =
    input.distanceToEntryM > 0
      ? Math.sqrt(
          zoneTarget * zoneTarget + 2 * params.limiterBrakeDecelMps2 * input.distanceToEntryM,
        )
      : zoneTarget;
  const excess = input.speedMps - targetSpeedMps;
  if (excess >= 0) {
    return {
      active: true,
      targetSpeedMps,
      throttleCap01: 0,
      brake01: Math.min(1, excess / 5),
    };
  }
  // Cél alatt: a gázplafon a közelítéssel arányosan szűkül.
  const headroom = Math.min(1, -excess / 5);
  return { active: true, targetSpeedMps, throttleCap01: headroom, brake01: 0 };
}

/** Boxutca-kormányzás célpontja állapot szerint. */
export interface PitSteeringTarget {
  readonly targetDM: number;
  readonly targetLateralM: number;
}

/**
 * Automata kormányzás célpontja (tiszta függvény): közelítéskor és
 * korlátozóként a gyorssáv, várakozáskor a várakozóhely, megálláskor és
 * szolgáltatás alatt a boxhely, kihajtáskor a gyorssáv a kijárat felé.
 */
export function pitSteeringTargetForPhase(
  phase: PitPhase,
  geometry: PitGeometry,
  boxIndex: number,
  waitingSpot: PitSteeringTarget,
): PitSteeringTarget {
  const box = geometry.boxes[boxIndex];
  switch (phase) {
    case 'Waiting':
      return waitingSpot;
    case 'Stopping':
    case 'Service':
    case 'Release':
      return box === undefined
        ? { targetDM: geometry.exitDM, targetLateralM: geometry.laneLateralM }
        : { targetDM: box.dM, targetLateralM: box.lateralM };
    case 'Exit':
      return { targetDM: geometry.exitDM, targetLateralM: geometry.laneLateralM };
    default:
      return box === undefined
        ? { targetDM: geometry.exitDM, targetLateralM: geometry.laneLateralM }
        : { targetDM: box.dM, targetLateralM: geometry.laneLateralM };
  }
}

export interface PitSteeringInput {
  readonly carDM: number;
  readonly carLateralM: number;
  readonly speedMps: number;
  readonly target: PitSteeringTarget;
}

export interface PitSteeringOutput {
  /** Kormányzási javaslat [-1..1]; pozitív = pozitív oldal (bal) felé. */
  readonly steer01: number;
  readonly lateralErrorM: number;
  readonly lookaheadM: number;
}

/**
 * Automata boxutca-kormányzás (tiszta függvény): előrenézéssel súlyozott
 * oldaltávolság-hiba. Megálláskor a célpont a boxhely, így a segéd a
 * megállási tűrésen belülre kormányoz.
 */
export function pitSteeringCommand(input: PitSteeringInput, params: PitParams): PitSteeringOutput {
  const lookaheadM = Math.min(
    params.steeringMaxLookaheadM,
    Math.max(4, 4 + params.steeringLookaheadSec * Math.max(0, input.speedMps)),
  );
  const lateralErrorM = input.target.targetLateralM - input.carLateralM;
  // A célpont hossziránya is számít: közel a célponthoz erősebb korrekció.
  const longitudinalM = Math.max(0, input.target.targetDM - input.carDM);
  const effectiveLookaheadM = Math.min(lookaheadM, Math.max(2, longitudinalM));
  const steer01 = Math.max(-1, Math.min(1, lateralErrorM / effectiveLookaheadM));
  return { steer01, lateralErrorM, lookaheadM };
}

/**
 * Megállási sebességprofil segédként: ekkora sebességgel érhető el a
 * célpont (boxhely/várakozóhely) kényelmes fékezéssel, a korlátot nem
 * túllépve [m/s].
 */
export function pitStopSpeedTargetMps(
  distanceToTargetM: number,
  speedLimitMps: number,
  params: PitParams,
): number {
  if (distanceToTargetM <= 0) return 0;
  const profile = Math.sqrt(2 * params.limiterBrakeDecelMps2 * distanceToTargetM);
  return Math.min(Math.max(0, speedLimitMps - params.limiterMarginMps), profile);
}
