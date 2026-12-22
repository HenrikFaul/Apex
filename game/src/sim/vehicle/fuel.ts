/**
 * Üzemanyag-részrendszer (W10 4.4, T-W10-03).
 *
 * A W06 magot nem módosítja: a hívó (koordinátor) a teljes tömeget és a
 * tömegközéppont eltolódását olvassa ki, és ezeken át hat a járműre.
 * Semleges beállításban (consumptionScale = 0, azaz fogyasztás kikapcsolva,
 * vagy rögzített töltöttség) a tömeg állandó, a motorteljesítmény-szorzó 1.
 *
 * Mérleg: initialKg + refuelledKg - consumedKg - fuelKg = 0 minden lépésben
 * (a könyvelés konstrukció szerint zárt; a teszt ±1 g tűréssel ellenőrzi).
 *
 * Koordináta: a jármű hossztengelye a helyi -Z (előre), +X jobbra
 * (W06 4.1). A tank eltolódása a száraz tömegközépponthoz képest értendő,
 * pozitív érték hátrafelé (+Z irány) mutat.
 *
 * Paraméterek adatként: data/vehicle-systems.json "fuel" szakasza tükrözi
 * a FUEL_PARAMS értékeit; az egyezést egységteszt őrzi (a rules.ts mintájára
 * a sim nem importál JSON-t).
 */

import { ApexError, ErrorCode } from '../../core/result';

/** Járműosztályok (data/cars/*.json azonosítói). */
export type VehicleClassId = 'formula' | 'gt3' | 'hypercar';

export interface FuelParams {
  /** Tank befogadóképessége [kg]. */
  readonly tankCapacityKg: number;
  /** Fajlagos fogyasztás [kg/(kW*h)]: a fogyasztás a motor pillanatnyi
   *  tengelyteljesítményével arányos része. */
  readonly specificConsumptionKgPerKwh: number;
  /** Alapjárati fogyasztás járó motornál [kg/h], teljesítménytől független. */
  readonly idleConsumptionKgPerHour: number;
  /** A tank tömegközéppontjának hosszirányú eltolódása a száraz autó
   *  tömegközéppontjához képest [m]; pozitív = hátrafelé. */
  readonly tankOffsetBehindCgM: number;
  /** A tank tömegközéppontjának magassága a száraz tömegközéppont fölött [m]. */
  readonly tankHeightAboveCgM: number;
  /** Szabálycsomag-szorzó [-]: 1 = normál fogyasztás, 0 = kikapcsolva
   *  (semleges: a tömeg rögzített, kifogyás nincs). */
  readonly consumptionScale: number;
}

export const FUEL_PARAMS: Readonly<Record<VehicleClassId, FuelParams>> = {
  formula: {
    tankCapacityKg: 110,
    specificConsumptionKgPerKwh: 0.2,
    idleConsumptionKgPerHour: 2.5,
    tankOffsetBehindCgM: 0.35,
    tankHeightAboveCgM: 0.04,
    consumptionScale: 1,
  },
  gt3: {
    tankCapacityKg: 120,
    specificConsumptionKgPerKwh: 0.27,
    idleConsumptionKgPerHour: 3.5,
    tankOffsetBehindCgM: 0.55,
    tankHeightAboveCgM: 0.1,
    consumptionScale: 1,
  },
  hypercar: {
    tankCapacityKg: 95,
    specificConsumptionKgPerKwh: 0.21,
    idleConsumptionKgPerHour: 3,
    tankOffsetBehindCgM: 0.3,
    tankHeightAboveCgM: 0.05,
    consumptionScale: 1,
  },
};

export interface FuelState {
  /** Aktuális üzemanyag-tömeg [kg]. */
  fuelKg: number;
  /** Induló töltöttség [kg] (mérleghez). */
  initialKg: number;
  /** Összes elfogyasztott mennyiség [kg] (mérleghez). */
  consumedKg: number;
  /** Összes betankolt mennyiség [kg] (mérleghez). */
  refuelledKg: number;
  /** Az utolsó lépésben elégetett mennyiség [kg]. */
  lastBurnedKg: number;
  /** Igaz, ha a tank üres és a motor üzemanyag-hiány miatt leállt:
   *  a hívó a motorteljesítmény-szorzót (stepFuel visszatérése) alkalmazza. */
  engineStarved: boolean;
}

export function createFuelState(params: FuelParams, initialKg: number): FuelState {
  const clamped = Math.min(Math.max(initialKg, 0), params.tankCapacityKg);
  return {
    fuelKg: clamped,
    initialKg: clamped,
    consumedKg: 0,
    refuelledKg: 0,
    lastBurnedKg: 0,
    engineStarved: clamped <= 0 && params.consumptionScale > 0,
  };
}

export interface FuelStepInput {
  /** Motor tengelyteljesítménye a lépésben [kW], >= 0. */
  readonly enginePowerKw: number;
  /** Jár-e a motor; leállított motornál nincs alapjárati fogyasztás sem. */
  readonly engineOn: boolean;
}

/**
 * Egy lépés fogyasztása. Visszatérés: motorteljesítmény-szorzó [-]:
 * 1, amíg van üzemanyag; a kifogyás lépésében az igény fedezett hányada;
 * üres tanknál 0 (motorleállás, engineStarved = true).
 */
export function stepFuel(
  state: FuelState,
  params: FuelParams,
  input: FuelStepInput,
  dtSec: number,
): number {
  state.lastBurnedKg = 0;
  if (params.consumptionScale <= 0) {
    state.engineStarved = false;
    return 1;
  }
  if (!input.engineOn) {
    state.engineStarved = state.fuelKg <= 0;
    return state.fuelKg > 0 ? 1 : 0;
  }
  const demandKgPerHour =
    (params.idleConsumptionKgPerHour +
      params.specificConsumptionKgPerKwh * Math.max(0, input.enginePowerKw)) *
    params.consumptionScale;
  const demandKg = (demandKgPerHour / 3600) * dtSec;
  if (demandKg <= 0) {
    state.engineStarved = state.fuelKg <= 0;
    return state.fuelKg > 0 ? 1 : 0;
  }
  const burnedKg = Math.min(demandKg, state.fuelKg);
  state.fuelKg -= burnedKg;
  state.consumedKg += burnedKg;
  state.lastBurnedKg = burnedKg;
  state.engineStarved = burnedKg < demandKg;
  return burnedKg / demandKg;
}

/** Tankolás (box): a ténylegesen betöltött mennyiség [kg]; kapacitáskorlátos. */
export function refuel(state: FuelState, params: FuelParams, requestedKg: number): number {
  const addedKg = Math.min(Math.max(0, requestedKg), params.tankCapacityKg - state.fuelKg);
  state.fuelKg += addedKg;
  state.refuelledKg += addedKg;
  if (state.fuelKg > 0) state.engineStarved = false;
  return addedKg;
}

/** Mérleghiba [kg]: initial + refuelled - consumed - aktuális; 0 a cél. */
export function fuelBalanceErrorKg(state: FuelState): number {
  return state.initialKg + state.refuelledKg - state.consumedKg - state.fuelKg;
}

export interface FuelMassEffect {
  /** Teljes tömeg (száraz + üzemanyag) [kg]. */
  totalMassKg: number;
  /** A közös tömegközéppont eltolódása a száraz CG-hez képest [m];
   *  pozitív = hátrafelé. */
  cgShiftBehindDryCgM: number;
  /** Közös CG távolsága az első tengelytől [m]. */
  cgToFrontAxleM: number;
  /** Közös CG magassága [m]. */
  cgHeightM: number;
  /** Első tengely terhelésaránya statikusan [-], 0..1. */
  frontAxleLoadFraction: number;
}

/**
 * Tömeg- és tömegközéppont-hatás: a tank töltöttsége a teljes tömeget és
 * (a tank CG-eltolódása miatt) a tengelyterhelés-arányt is módosítja.
 */
export function fuelMassEffect(
  state: FuelState,
  params: FuelParams,
  dryMassKg: number,
  dryCgToFrontAxleM: number,
  dryCgHeightM: number,
  wheelbaseM: number,
  out: FuelMassEffect,
): FuelMassEffect {
  const totalMassKg = dryMassKg + state.fuelKg;
  const cgShiftM = (state.fuelKg * params.tankOffsetBehindCgM) / totalMassKg;
  out.totalMassKg = totalMassKg;
  out.cgShiftBehindDryCgM = cgShiftM;
  out.cgToFrontAxleM = dryCgToFrontAxleM + cgShiftM;
  out.cgHeightM =
    (dryMassKg * dryCgHeightM + state.fuelKg * (dryCgHeightM + params.tankHeightAboveCgM)) /
    totalMassKg;
  out.frontAxleLoadFraction = (wheelbaseM - out.cgToFrontAxleM) / wheelbaseM;
  return out;
}

export function blankFuelMassEffect(): FuelMassEffect {
  return {
    totalMassKg: 0,
    cgShiftBehindDryCgM: 0,
    cgToFrontAxleM: 0,
    cgHeightM: 0,
    frontAxleLoadFraction: 0,
  };
}

/** Becsült hátralévő körök a HUD-hoz [-]; kgPerLap <= 0 esetén Infinity. */
export function estimatedLapsRemaining(state: FuelState, kgPerLap: number): number {
  if (kgPerLap <= 0) return Number.POSITIVE_INFINITY;
  return state.fuelKg / kgPerLap;
}

function fail(message: string): never {
  throw new ApexError({
    code: ErrorCode.SimInvalidArgument,
    category: 'sim',
    message: `parseFuelParams: ${message}`,
  });
}

function num(obj: Record<string, unknown>, key: string, min: number, max: number): number {
  const value = obj[key];
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    fail(`${key} véges szám kell legyen [${min}, ${max}] tartományban.`);
  }
  return value as number;
}

/** Külső üzemanyag-adat (data/vehicle-systems.json egy osztálya) validálása. */
export function parseFuelParams(raw: unknown): FuelParams {
  if (typeof raw !== 'object' || raw === null) fail('objektum kell.');
  const obj = raw as Record<string, unknown>;
  return {
    tankCapacityKg: num(obj, 'tankCapacityKg', 1, 400),
    specificConsumptionKgPerKwh: num(obj, 'specificConsumptionKgPerKwh', 0.01, 1),
    idleConsumptionKgPerHour: num(obj, 'idleConsumptionKgPerHour', 0, 30),
    tankOffsetBehindCgM: num(obj, 'tankOffsetBehindCgM', -2, 2),
    tankHeightAboveCgM: num(obj, 'tankHeightAboveCgM', -1, 1),
    consumptionScale: num(obj, 'consumptionScale', 0, 4),
  };
}
