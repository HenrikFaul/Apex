/**
 * Gumi-keverekek es a ho/kopas modell parameterei (W10 4.2-4.3,
 * T-W10-01/02). Az ertekek forrasa: data/tires/compounds.json; az
 * alabbi DEFAULT_COMPOUND_DATA annak tukorkepe (mint a race/rules
 * szabalycsomagoknal), egysegteszt orzi az egyezest. A hangolas az
 * adatfajlban tortenik, a kod csak a szerkezetet es a tartomanyokat
 * ellenorzi.
 *
 * A W06 gumimodell kepletei valtozatlanok: a ho es a kopas kizarolag
 * szorzokon at hat a csucstapadasra (W10 4.1). Semleges beallitasban
 * (friss, optimalis homersekletu kozepes keverek) minden szorzo
 * pontosan 1, kulon ag nelkul.
 */

import { ApexError, ErrorCode } from '../../core/result';

export type CompoundId = 'soft' | 'medium' | 'hard' | 'inter' | 'wet';

export const COMPOUND_IDS: readonly CompoundId[] = ['soft', 'medium', 'hard', 'inter', 'wet'];

export function isCompoundId(value: unknown): value is CompoundId {
  return (
    value === 'soft' ||
    value === 'medium' ||
    value === 'hard' ||
    value === 'inter' ||
    value === 'wet'
  );
}

/** Egy keverek parameterei (W10 12.1 tipusvazlat, kiegeszitve). */
export interface CompoundParams {
  readonly id: CompoundId;
  /** Optimalis futofelulet-homerseklet [degC]. */
  readonly optimumTempC: number;
  /** Haranggorbe szelesseg [K]: ekkora elteresnel a veszteseg bellCoeff. */
  readonly windowC: number;
  /** Haranggorbe egyutthato: mu_ho = 1 - bellCoeff * ((T-Topt)/windowC)^2. */
  readonly bellCoeff: number;
  /** Alaptapadas-szorzo a kozepeshez kepest (dimenzio nelkuli). */
  readonly baseGripScale: number;
  /** Kopasrate [1/MJ csuszasi munka], optimalis homersekleten, 1x szaballyal. */
  readonly wearRatePerMJ: number;
  /** Szakadek helye kopasban (0..1): eddig enyhe, utana meredek a romlas. */
  readonly cliffAt: number;
  /** Tervezett elettartam 4 km-es korokben a szakadekig (hangolasi cel). */
  readonly designLifeLaps4km: number;
  /** Tapadasveszteseg meredeksege a szakadek elott [1 / kopas]. */
  readonly wearGripSlopePreCliff: number;
  /** Tapadasveszteseg meredeksege a szakadek utan [1 / kopas]. */
  readonly wearGripSlopePostCliff: number;
  readonly sourceNote: string;
}

/** Ho-modell parameterek (W10 4.2), minden keverekre kozos. */
export interface TireThermalParams {
  /** A csuszasi teljesitmeny gumiba juto hanyada (0..1). */
  readonly slipHeatFraction: number;
  /** Gordulesi hobevitel egyutthatoja: P = k * Fz * |vx| (dimenzio nelkuli). */
  readonly rollingHeatCoeff: number;
  /** Futofelulet-reteg hokapacitasa [J/K]. */
  readonly surfaceHeatCapacityJPerK: number;
  /** Karkasz hokapacitasa [J/K]. */
  readonly carcassHeatCapacityJPerK: number;
  /** Vezetes futofelulet <-> karkasz kozott [W/K]. */
  readonly conductionWPerK: number;
  /** Karkasz hulese a levego fele [W/K] (felnin at, lassu). */
  readonly carcassCoolingWPerK: number;
  /** Futofelulet levegos hulese allo helyzetben [W/K]. */
  readonly airCoolingBaseWPerK: number;
  /** Levegos hules sebessegfuggo resze [W/K / (m/s)]. */
  readonly airCoolingPerSpeedWPerKPerMps: number;
  /** Homerseklet also korlatja [degC] (fuzz-vedelem, W10 10.). */
  readonly minTempC: number;
  /** Homerseklet felso korlatja [degC] (fuzz-vedelem, W10 10.). */
  readonly maxTempC: number;
  /** A ho-tapadasszorzo also korlatja (W10 4.2: 0,75). */
  readonly gripFloor: number;
}

/** Kopasmodell kozos parameterei (W10 4.3). */
export interface TireWearParams {
  /** Tulmelegedesi sav kezdete az optimum folott [K]. */
  readonly overheatMarginK: number;
  /** Kopasgyorsulas tulmelegedesnel [1/K] a sav folott. */
  readonly overheatAccelPerK: number;
  /** A ho-gyorsitasi tenyezo felso korlatja (dimenzio nelkuli). */
  readonly overheatFactorMax: number;
  /** A kopas-tapadasszorzo also korlatja (dimenzio nelkuli). */
  readonly gripFloor: number;
}

/** A data/tires/compounds.json teljes, ellenorzott tartalma. */
export interface CompoundData {
  readonly thermal: TireThermalParams;
  readonly wear: TireWearParams;
  readonly compounds: Readonly<Record<CompoundId, CompoundParams>>;
}

/**
 * Alapertelmezett parameterek, a data/tires/compounds.json tukorkepe.
 * A kopasratek a referencia-korbol szarmaznak: 4 km, 90 s, atlag
 * 4000 W csuszasi teljesitmeny kerekenkent = 0,36 MJ csuszasi munka
 * koronkent; wearRatePerMJ = (cliffAt / designLifeLaps4km) / 0,36.
 */
export const DEFAULT_COMPOUND_DATA: CompoundData = {
  thermal: {
    slipHeatFraction: 0.6,
    rollingHeatCoeff: 0.0045,
    surfaceHeatCapacityJPerK: 700,
    carcassHeatCapacityJPerK: 3000,
    conductionWPerK: 55,
    carcassCoolingWPerK: 3,
    airCoolingBaseWPerK: 5,
    airCoolingPerSpeedWPerKPerMps: 0.7,
    minTempC: -40,
    maxTempC: 250,
    gripFloor: 0.75,
  },
  wear: {
    overheatMarginK: 10,
    overheatAccelPerK: 0.02,
    overheatFactorMax: 3,
    gripFloor: 0.75,
  },
  compounds: {
    soft: {
      id: 'soft',
      optimumTempC: 100,
      windowC: 48,
      bellCoeff: 0.18,
      baseGripScale: 1.015,
      wearRatePerMJ: 0.162037,
      cliffAt: 0.7,
      designLifeLaps4km: 12,
      wearGripSlopePreCliff: 0.05,
      wearGripSlopePostCliff: 0.65,
      sourceNote: 'W10 4.3 tabla: optimum 100 degC, +1,5% alaptapadas, kb. 12 kor, szakadek 70%.',
    },
    medium: {
      id: 'medium',
      optimumTempC: 105,
      windowC: 55,
      bellCoeff: 0.18,
      baseGripScale: 1.0,
      wearRatePerMJ: 0.104167,
      cliffAt: 0.75,
      designLifeLaps4km: 20,
      wearGripSlopePreCliff: 0.04,
      wearGripSlopePostCliff: 0.6,
      sourceNote: 'W10 4.3 tabla: optimum 105 degC, referencia-tapadas, kb. 20 kor, szakadek 75%.',
    },
    hard: {
      id: 'hard',
      optimumTempC: 110,
      windowC: 62,
      bellCoeff: 0.18,
      baseGripScale: 0.985,
      wearRatePerMJ: 0.069444,
      cliffAt: 0.8,
      designLifeLaps4km: 32,
      wearGripSlopePreCliff: 0.0325,
      wearGripSlopePostCliff: 0.55,
      sourceNote: 'W10 4.3 tabla: optimum 110 degC, -1,5% alaptapadas, kb. 32 kor, szakadek 80%.',
    },
    inter: {
      id: 'inter',
      optimumTempC: 75,
      windowC: 40,
      bellCoeff: 0.18,
      baseGripScale: 1.0,
      wearRatePerMJ: 0.115741,
      cliffAt: 0.75,
      designLifeLaps4km: 18,
      wearGripSlopePreCliff: 0.04,
      wearGripSlopePostCliff: 0.55,
      sourceNote:
        'W10 4.3 tabla: optimum 75 degC; nedves tapadas es hangolas W13. Elettartam becsles.',
    },
    wet: {
      id: 'wet',
      optimumTempC: 60,
      windowC: 35,
      bellCoeff: 0.18,
      baseGripScale: 1.0,
      wearRatePerMJ: 0.138889,
      cliffAt: 0.75,
      designLifeLaps4km: 15,
      wearGripSlopePreCliff: 0.04,
      wearGripSlopePostCliff: 0.55,
      sourceNote:
        'W10 4.3 tabla: optimum 60 degC; nedves tapadas es hangolas W13. Elettartam becsles.',
    },
  },
};

type JsonRecord = Record<string, unknown>;

function configError(message: string): ApexError {
  return new ApexError({ code: ErrorCode.ConfigInvalid, category: 'config', message });
}

function record(value: unknown, path: string): JsonRecord {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw configError(`Keverek-adat: objektum varhato itt: ${path}`);
  }
  return value as JsonRecord;
}

function num(obj: JsonRecord, key: string, path: string): number {
  const value = obj[key];
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw configError(`Keverek-adat: veges szam varhato: ${path}.${key}`);
  }
  return value;
}

function str(obj: JsonRecord, key: string, path: string): string {
  const value = obj[key];
  if (typeof value !== 'string' || value.length === 0) {
    throw configError(`Keverek-adat: nem ures szoveg varhato: ${path}.${key}`);
  }
  return value;
}

/** Tartomany-ellenorzes: min < value <= max, ha strictMin hamis: min <= value. */
function ranged(value: number, min: number, max: number, path: string, strictMin = false): number {
  const aboveMin = strictMin ? value > min : value >= min;
  if (!aboveMin || value > max) {
    throw configError(`Keverek-adat: tartomanyon kivuli ertek: ${path} = ${value}`);
  }
  return value;
}

/** Mezo-olvaso egy objektumhoz: veges szam + tartomany egy hivasban. */
function fieldReader(o: JsonRecord, path: string) {
  return (key: string, min: number, max: number, strictMin = false): number =>
    ranged(num(o, key, path), min, max, `${path}.${key}`, strictMin);
}

function parseThermal(raw: unknown): TireThermalParams {
  const n = fieldReader(record(raw, 'thermal'), 'thermal');
  const p: TireThermalParams = {
    slipHeatFraction: n('slipHeatFraction', 0, 1),
    rollingHeatCoeff: n('rollingHeatCoeff', 0, 0.1),
    surfaceHeatCapacityJPerK: n('surfaceHeatCapacityJPerK', 0, 1e6, true),
    carcassHeatCapacityJPerK: n('carcassHeatCapacityJPerK', 0, 1e6, true),
    conductionWPerK: n('conductionWPerK', 0, 1000, true),
    carcassCoolingWPerK: n('carcassCoolingWPerK', 0, 1000),
    airCoolingBaseWPerK: n('airCoolingBaseWPerK', 0, 1000),
    airCoolingPerSpeedWPerKPerMps: n('airCoolingPerSpeedWPerKPerMps', 0, 100),
    minTempC: n('minTempC', -100, 100),
    maxTempC: n('maxTempC', 0, 500),
    gripFloor: n('gripFloor', 0, 1, true),
  };
  if (p.maxTempC <= p.minTempC) {
    throw configError('Keverek-adat: thermal.maxTempC nagyobb kell legyen minTempC-nel');
  }
  return p;
}

function parseWear(raw: unknown): TireWearParams {
  const n = fieldReader(record(raw, 'wear'), 'wear');
  return {
    overheatMarginK: n('overheatMarginK', 0, 100),
    overheatAccelPerK: n('overheatAccelPerK', 0, 1),
    overheatFactorMax: n('overheatFactorMax', 1, 100),
    gripFloor: n('gripFloor', 0, 1, true),
  };
}

function parseCompound(raw: unknown, path: string): CompoundParams {
  const o = record(raw, path);
  const idRaw = o['id'];
  if (!isCompoundId(idRaw)) {
    throw configError(`Keverek-adat: ismeretlen keverek-id: ${path}.id = ${String(idRaw)}`);
  }
  const cliffAt = num(o, 'cliffAt', path);
  if (!(cliffAt > 0 && cliffAt < 1)) {
    throw configError(`Keverek-adat: cliffAt 0 es 1 kozott kell legyen: ${path}.cliffAt`);
  }
  const n = fieldReader(o, path);
  return {
    id: idRaw,
    optimumTempC: n('optimumTempC', -20, 200),
    windowC: n('windowC', 0, 500, true),
    bellCoeff: n('bellCoeff', 0, 2),
    baseGripScale: n('baseGripScale', 0.5, 1.5),
    wearRatePerMJ: n('wearRatePerMJ', 0, 10),
    cliffAt,
    designLifeLaps4km: n('designLifeLaps4km', 0, 1000, true),
    wearGripSlopePreCliff: n('wearGripSlopePreCliff', 0, 5),
    wearGripSlopePostCliff: n('wearGripSlopePostCliff', 0, 5),
    sourceNote: str(o, 'sourceNote', path),
  };
}

/**
 * Keverek-adat JSON-bol (data/tires/compounds.json). Mind az ot
 * keverek kotelezo, duplikalt vagy ismeretlen id hiba.
 */
export function parseCompoundData(json: unknown): CompoundData {
  const root = record(json, 'compounds-data');
  const listRaw = root['compounds'];
  if (!Array.isArray(listRaw)) {
    throw configError('Keverek-adat: tomb varhato itt: compounds');
  }
  const found = new Map<CompoundId, CompoundParams>();
  for (let i = 0; i < listRaw.length; i++) {
    const compound = parseCompound(listRaw[i], `compounds[${i}]`);
    if (found.has(compound.id)) {
      throw configError(`Keverek-adat: duplikalt keverek-id: ${compound.id}`);
    }
    found.set(compound.id, compound);
  }
  const compounds = {} as Record<CompoundId, CompoundParams>;
  for (const id of COMPOUND_IDS) {
    const compound = found.get(id);
    if (compound === undefined) {
      throw configError(`Keverek-adat: hianyzo keverek: ${id}`);
    }
    compounds[id] = compound;
  }
  return { thermal: parseThermal(root['thermal']), wear: parseWear(root['wear']), compounds };
}
