/**
 * Sérülésmodell (W10 4.5, T-W10-04).
 *
 * Forrás: a W06 ütközés-eseményei (hely + impulzus). Három részrendszer,
 * 0-3 szinttel:
 *  - aerodinamika: elöl/hátul érkező ütés -> leszorítóerő csökken,
 *    légellenállás nő;
 *  - futómű: oldalról érkező ütés -> az érintett sarok összetartása
 *    elállítódik (állandó kormányeltérés), a sarok tapadása csökken;
 *  - motor/hűtés: erős frontális ütés -> teljesítménycsökkenés.
 *
 * A küszöbök és hatások adatok (data/vehicle-systems.json "damage").
 * A hatások módosítókként érvényesülnek; sérülés nélkül minden szorzó
 * pontosan 1 és az eltolódás 0 (semleges beállítás, W10 4.1).
 * A szint az ütközés súlyosságából adódik, és csak nőhet (max-szabály):
 * ismételt kisebb ütések nem halmozódnak a saját súlyosságuk fölé.
 * Boxban javítható, részrendszerenként és szintenként időköltséggel.
 *
 * Koordináta: helyi -Z előre, +X jobbra (W06 4.1). Kereksorrend:
 * bal első (0), jobb első (1), bal hátsó (2), jobb hátsó (3).
 */

import { ApexError, ErrorCode } from '../../core/result';
import type { VehicleClassId } from './fuel';

export type DamageLevel = 0 | 1 | 2 | 3;

/** Szintenkénti hatás-tábla; a 0. index a semleges érték (1 vagy 0). */
export type LevelTable = readonly [number, number, number, number];

export interface DamageParams {
  /** Szabálycsomag-skála [-]: 0 = sérülés kikapcsolva, 0.5 = csökkentett,
   *  1 = teljes. Az impulzust skálázza a küszöbök előtt. */
  readonly damageScale: number;
  /** Ütközési doboz félhossza [m] az ütés irányának osztályozásához. */
  readonly halfLengthM: number;
  /** Ütközési doboz félszélessége [m]. */
  readonly halfWidthM: number;
  /** Aero-sérülés impulzusküszöbei az 1/2/3. szinthez [N*s]. */
  readonly aeroImpulseThresholdsNs: readonly [number, number, number];
  /** Futómű-sérülés impulzusküszöbei az 1/2/3. szinthez [N*s]. */
  readonly suspensionImpulseThresholdsNs: readonly [number, number, number];
  /** Motor-sérülés impulzusküszöbei az 1/2/3. szinthez [N*s]
   *  (csak frontális ütésnél). */
  readonly engineImpulseThresholdsNs: readonly [number, number, number];
  /** Leszorítóerő-szorzó aero-szintenként [-]. */
  readonly downforceScaleByLevel: LevelTable;
  /** Légellenállás-szorzó aero-szintenként [-]. */
  readonly dragScaleByLevel: LevelTable;
  /** Az érintett sarok tapadás-szorzója futómű-szintenként [-]. */
  readonly cornerGripScaleByLevel: LevelTable;
  /** Összetartás-elállítódás nagysága futómű-szintenként [rad];
   *  előjelét az ütés oldala adja. */
  readonly toeOffsetRadByLevel: LevelTable;
  /** Motorteljesítmény-szorzó motor-szintenként [-]. */
  readonly enginePowerScaleByLevel: LevelTable;
  /** Javítási idő aero-szintenként [s/szint]. */
  readonly repairSecPerAeroLevel: number;
  /** Javítási idő futómű-szintenként [s/szint]. */
  readonly repairSecPerSuspensionLevel: number;
  /** Javítási idő motor-szintenként [s/szint]. */
  readonly repairSecPerEngineLevel: number;
}

const EFFECTS = {
  downforceScaleByLevel: [1, 0.93, 0.84, 0.72],
  dragScaleByLevel: [1, 1.05, 1.11, 1.18],
  cornerGripScaleByLevel: [1, 0.96, 0.9, 0.82],
  toeOffsetRadByLevel: [0, 0.004, 0.009, 0.016],
  enginePowerScaleByLevel: [1, 0.95, 0.88, 0.78],
  repairSecPerAeroLevel: 6,
  repairSecPerSuspensionLevel: 9,
  repairSecPerEngineLevel: 14,
} as const;

export const DAMAGE_PARAMS: Readonly<Record<VehicleClassId, DamageParams>> = {
  formula: {
    damageScale: 1,
    halfLengthM: 2.85,
    halfWidthM: 1,
    aeroImpulseThresholdsNs: [2500, 7000, 14000],
    suspensionImpulseThresholdsNs: [2000, 5500, 11000],
    engineImpulseThresholdsNs: [9000, 16000, 26000],
    ...EFFECTS,
  },
  gt3: {
    damageScale: 1,
    halfLengthM: 2.35,
    halfWidthM: 1,
    aeroImpulseThresholdsNs: [3200, 9000, 18000],
    suspensionImpulseThresholdsNs: [2600, 7000, 14000],
    engineImpulseThresholdsNs: [11000, 20000, 32000],
    ...EFFECTS,
  },
  hypercar: {
    damageScale: 1,
    halfLengthM: 2.5,
    halfWidthM: 1.02,
    aeroImpulseThresholdsNs: [3000, 8500, 17000],
    suspensionImpulseThresholdsNs: [2400, 6500, 13000],
    engineImpulseThresholdsNs: [10000, 19000, 30000],
    ...EFFECTS,
  },
};

export interface DamageState {
  aero: DamageLevel;
  suspension: DamageLevel;
  engine: DamageLevel;
  /** Az érintett kerék indexe (0..3), -1 ha nincs futómű-sérülés. */
  suspensionCorner: number;
  /** Összetartás-elállítódás előjellel [rad]: pozitív = jobbra húz
   *  (jobb oldali ütés), negatív = balra. */
  toeOffsetRad: number;
}

export function createDamageState(): DamageState {
  return { aero: 0, suspension: 0, engine: 0, suspensionCorner: -1, toeOffsetRad: 0 };
}

/** Ütközés-esemény a W06 magjától: érintkezési pont + impulzusnagyság. */
export interface ImpactEvent {
  /** Érintkezési pont helyi X koordinátája [m]; + = jobb oldal. */
  readonly localXM: number;
  /** Érintkezési pont helyi Z koordinátája [m]; - = elöl, + = hátul. */
  readonly localZM: number;
  /** Az ütközési impulzus nagysága [N*s] (tömeg * sebességváltozás). */
  readonly impulseNs: number;
  /** Érintett kerék indexe (0..3) ha ismert (pl. rázókő), különben -1:
   *  ilyenkor a sarok az érintkezési pont negyedéből adódik. */
  readonly corner: number;
}

/** Melyik részrendszer szintje nőtt az ütközéstől (bitmaszk). */
export const DamageChanged = {
  Aero: 1 << 0,
  Suspension: 1 << 1,
  Engine: 1 << 2,
} as const;

function severityLevel(
  impulseNs: number,
  thresholdsNs: readonly [number, number, number],
): DamageLevel {
  if (impulseNs >= thresholdsNs[2]) return 3;
  if (impulseNs >= thresholdsNs[1]) return 2;
  if (impulseNs >= thresholdsNs[0]) return 1;
  return 0;
}

function cornerFromPoint(localXM: number, localZM: number): number {
  const front = localZM < 0;
  const right = localXM >= 0;
  if (front) return right ? 1 : 0;
  return right ? 3 : 2;
}

/**
 * Ütközés feldolgozása. Az ütés irányát a dobozra normalizált koordináták
 * döntik el: ha |z|/félhossz >= |x|/félszélesség, hosszirányú (elöl/hátul,
 * aero; elöl erősen motor is), különben oldalirányú (futómű).
 * Visszatérés: DamageChanged bitmaszk.
 */
export function applyImpact(state: DamageState, params: DamageParams, impact: ImpactEvent): number {
  const impulseNs = Math.max(0, impact.impulseNs) * params.damageScale;
  if (impulseNs <= 0) return 0;
  const longitudinal =
    Math.abs(impact.localZM) / params.halfLengthM >= Math.abs(impact.localXM) / params.halfWidthM;
  let changed = 0;
  if (longitudinal) {
    const aeroLevel = severityLevel(impulseNs, params.aeroImpulseThresholdsNs);
    if (aeroLevel > state.aero) {
      state.aero = aeroLevel;
      changed |= DamageChanged.Aero;
    }
    if (impact.localZM < 0) {
      const engineLevel = severityLevel(impulseNs, params.engineImpulseThresholdsNs);
      if (engineLevel > state.engine) {
        state.engine = engineLevel;
        changed |= DamageChanged.Engine;
      }
    }
  } else {
    const suspensionLevel = severityLevel(impulseNs, params.suspensionImpulseThresholdsNs);
    if (suspensionLevel > state.suspension) {
      state.suspension = suspensionLevel;
      state.suspensionCorner =
        impact.corner >= 0 && impact.corner <= 3
          ? impact.corner
          : cornerFromPoint(impact.localXM, impact.localZM);
      const sign = impact.localXM >= 0 ? 1 : -1;
      state.toeOffsetRad = sign * (params.toeOffsetRadByLevel[suspensionLevel] as number);
      changed |= DamageChanged.Suspension;
    }
  }
  return changed;
}

export interface DamageModifiers {
  /** Leszorítóerő-szorzó [-]. */
  downforceScale: number;
  /** Légellenállás-szorzó [-]. */
  dragScale: number;
  /** Motorteljesítmény-szorzó [-]. */
  enginePowerScale: number;
  /** Tapadás-szorzó kerekenként [-]; csak az érintett sarok < 1. */
  cornerGripScales: [number, number, number, number];
  /** Állandó kormányeltérés [rad] az elállítódott összetartásból. */
  steerOffsetRad: number;
}

export function blankDamageModifiers(): DamageModifiers {
  return {
    downforceScale: 1,
    dragScale: 1,
    enginePowerScale: 1,
    cornerGripScales: [1, 1, 1, 1],
    steerOffsetRad: 0,
  };
}

/** Aktuális módosítók a W06 mag számára; sérülés nélkül minden semleges. */
export function damageModifiers(
  state: DamageState,
  params: DamageParams,
  out: DamageModifiers,
): DamageModifiers {
  out.downforceScale = params.downforceScaleByLevel[state.aero] as number;
  out.dragScale = params.dragScaleByLevel[state.aero] as number;
  out.enginePowerScale = params.enginePowerScaleByLevel[state.engine] as number;
  out.cornerGripScales[0] = 1;
  out.cornerGripScales[1] = 1;
  out.cornerGripScales[2] = 1;
  out.cornerGripScales[3] = 1;
  if (state.suspension > 0 && state.suspensionCorner >= 0) {
    out.cornerGripScales[state.suspensionCorner] = params.cornerGripScaleByLevel[
      state.suspension
    ] as number;
  }
  out.steerOffsetRad = state.toeOffsetRad;
  return out;
}

export interface RepairSelection {
  readonly aero: boolean;
  readonly suspension: boolean;
  readonly engine: boolean;
}

export const REPAIR_ALL: RepairSelection = { aero: true, suspension: true, engine: true };

/** A kiválasztott javítások becsült állásideje [s] (box-adatmodellhez). */
export function estimateRepairTimeSec(
  state: DamageState,
  params: DamageParams,
  selection: RepairSelection,
): number {
  let sec = 0;
  if (selection.aero) sec += state.aero * params.repairSecPerAeroLevel;
  if (selection.suspension) sec += state.suspension * params.repairSecPerSuspensionLevel;
  if (selection.engine) sec += state.engine * params.repairSecPerEngineLevel;
  return sec;
}

/**
 * Javítás végrehajtása a boxban: a kiválasztott részrendszerek szintje
 * 0-ra áll. Visszatérés: az állásidő-költség [s].
 */
export function repairDamage(
  state: DamageState,
  params: DamageParams,
  selection: RepairSelection,
): number {
  const costSec = estimateRepairTimeSec(state, params, selection);
  if (selection.aero) state.aero = 0;
  if (selection.suspension) {
    state.suspension = 0;
    state.suspensionCorner = -1;
    state.toeOffsetRad = 0;
  }
  if (selection.engine) state.engine = 0;
  return costSec;
}

function fail(message: string): never {
  throw new ApexError({
    code: ErrorCode.SimInvalidArgument,
    category: 'sim',
    message: `parseDamageParams: ${message}`,
  });
}

function num(obj: Record<string, unknown>, key: string, min: number, max: number): number {
  const value = obj[key];
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    fail(`${key} véges szám kell legyen [${min}, ${max}] tartományban.`);
  }
  return value as number;
}

function table(
  obj: Record<string, unknown>,
  key: string,
  length: number,
  min: number,
  max: number,
): number[] {
  const value = obj[key];
  if (!Array.isArray(value) || value.length !== length) {
    fail(`${key} ${length} elemű tömb kell legyen.`);
  }
  return (value as unknown[]).map((entry, i) => {
    if (typeof entry !== 'number' || !Number.isFinite(entry) || entry < min || entry > max) {
      fail(`${key}[${i}] véges szám kell legyen [${min}, ${max}] tartományban.`);
    }
    return entry as number;
  });
}

/** Külső sérülés-adat (data/vehicle-systems.json egy osztálya) validálása. */
export function parseDamageParams(raw: unknown): DamageParams {
  if (typeof raw !== 'object' || raw === null) fail('objektum kell.');
  const obj = raw as Record<string, unknown>;
  const aero = table(obj, 'aeroImpulseThresholdsNs', 3, 1, 200000);
  const suspension = table(obj, 'suspensionImpulseThresholdsNs', 3, 1, 200000);
  const engine = table(obj, 'engineImpulseThresholdsNs', 3, 1, 200000);
  for (const [name, thresholds] of [
    ['aeroImpulseThresholdsNs', aero],
    ['suspensionImpulseThresholdsNs', suspension],
    ['engineImpulseThresholdsNs', engine],
  ] as const) {
    if (!(
      (thresholds[0] as number) < (thresholds[1] as number) &&
      (thresholds[1] as number) < (thresholds[2] as number)
    )) {
      fail(`${name} szigorúan növekvő kell legyen.`);
    }
  }
  const downforce = table(obj, 'downforceScaleByLevel', 4, 0, 2);
  const drag = table(obj, 'dragScaleByLevel', 4, 0, 3);
  const grip = table(obj, 'cornerGripScaleByLevel', 4, 0, 2);
  const toe = table(obj, 'toeOffsetRadByLevel', 4, 0, 0.2);
  const power = table(obj, 'enginePowerScaleByLevel', 4, 0, 2);
  return {
    damageScale: num(obj, 'damageScale', 0, 2),
    halfLengthM: num(obj, 'halfLengthM', 0.5, 5),
    halfWidthM: num(obj, 'halfWidthM', 0.3, 2),
    aeroImpulseThresholdsNs: [aero[0] as number, aero[1] as number, aero[2] as number],
    suspensionImpulseThresholdsNs: [
      suspension[0] as number,
      suspension[1] as number,
      suspension[2] as number,
    ],
    engineImpulseThresholdsNs: [engine[0] as number, engine[1] as number, engine[2] as number],
    downforceScaleByLevel: [
      downforce[0] as number,
      downforce[1] as number,
      downforce[2] as number,
      downforce[3] as number,
    ],
    dragScaleByLevel: [drag[0] as number, drag[1] as number, drag[2] as number, drag[3] as number],
    cornerGripScaleByLevel: [
      grip[0] as number,
      grip[1] as number,
      grip[2] as number,
      grip[3] as number,
    ],
    toeOffsetRadByLevel: [toe[0] as number, toe[1] as number, toe[2] as number, toe[3] as number],
    enginePowerScaleByLevel: [
      power[0] as number,
      power[1] as number,
      power[2] as number,
      power[3] as number,
    ],
    repairSecPerAeroLevel: num(obj, 'repairSecPerAeroLevel', 0, 120),
    repairSecPerSuspensionLevel: num(obj, 'repairSecPerSuspensionLevel', 0, 120),
    repairSecPerEngineLevel: num(obj, 'repairSecPerEngineLevel', 0, 120),
  };
}
