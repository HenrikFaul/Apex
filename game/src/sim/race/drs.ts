/**
 * DRS-engedélyezési logika (W10 4.6, T-W10-05).
 *
 * A versenybíró az érzékelőpontnál dönt: a DRS engedélyezett, ha az előző
 * autó 1,0 másodpercen belül van. Tiltva az első két körben, sárga zászló
 * alatt és nedves pályán. Aktiváláskor a W06 aero-módosítója érvényesül
 * (a hívó a drsOpen állapotot adja át a járműparancsnak); fékezésre a
 * szárny záródik.
 *
 * A tiltás okát rövid magyar szöveg közli a HUD számára
 * (pl. „DRS tiltva: sárga zászló").
 *
 * Paraméterek: data/vehicle-systems.json "drs" szakasza. A meglévő
 * versenybíró-fájlok érintetlenek; a koordinátor köti be ezt a modult.
 */

import { ApexError, ErrorCode } from '../../core/result';

export interface DrsParams {
  /** Engedélyezési időkülönbség-küszöb az előző autóhoz [s]:
   *  legfeljebb ennyivel mögötte járva engedélyezett (1,0 s). */
  readonly gapThresholdSec: number;
  /** Ennyi első körben tiltott a DRS (2). A körszámozás 1-től indul. */
  readonly disabledFirstLaps: number;
  /** Nedvességküszöb [-], 0..1: e fölött nedvesnek számít a pálya,
   *  és a DRS tiltott. */
  readonly wetnessThreshold01: number;
}

export const DRS_PARAMS: DrsParams = {
  gapThresholdSec: 1,
  disabledFirstLaps: 2,
  wetnessThreshold01: 0.15,
};

export interface DrsDetectionInput {
  /** Időkülönbség az előző autóhoz az érzékelőpontnál [s];
   *  null, ha nincs előtte autó (vezető / üres pálya). */
  readonly gapToCarAheadSec: number | null;
  /** Aktuális kör száma, 1-től számozva. */
  readonly lapNumber: number;
  /** Sárga zászló van-e érvényben (a zónára vagy a pályára). */
  readonly yellowFlag: boolean;
  /** Pályanedvesség [-], 0 = száraz, 1 = teljesen nedves. */
  readonly trackWetness01: number;
}

export interface DrsDecision {
  /** Engedélyezett-e a DRS a következő aktiválási zónában. */
  readonly allowed: boolean;
  /** Rövid magyar indoklás a HUD számára. */
  readonly reason: string;
}

/**
 * Döntés az érzékelőpontnál. A tiltási okok sorrendje: első körök,
 * sárga zászló, nedves pálya, időkülönbség.
 */
export function evaluateDrsAtDetectionPoint(
  params: DrsParams,
  input: DrsDetectionInput,
): DrsDecision {
  if (input.lapNumber <= params.disabledFirstLaps) {
    return { allowed: false, reason: 'DRS tiltva: első két kör' };
  }
  if (input.yellowFlag) {
    return { allowed: false, reason: 'DRS tiltva: sárga zászló' };
  }
  if (input.trackWetness01 > params.wetnessThreshold01) {
    return { allowed: false, reason: 'DRS tiltva: nedves pálya' };
  }
  if (input.gapToCarAheadSec === null || input.gapToCarAheadSec > params.gapThresholdSec) {
    return { allowed: false, reason: 'DRS tiltva: 1,0 s-on kívül' };
  }
  return { allowed: true, reason: 'DRS engedélyezve' };
}

export interface DrsState {
  /** Az utolsó érzékelőpont döntése alapján jogosult-e a nyitásra. */
  eligible: boolean;
  /** Nyitva van-e a szárny (ezt kapja a járműparancs drs mezője). */
  open: boolean;
  /** Az utolsó döntés indoklása a HUD számára. */
  reason: string;
}

export function createDrsState(): DrsState {
  return { eligible: false, open: false, reason: 'DRS tiltva: nincs érzékelőponti döntés' };
}

/** Érzékelőpont átlépése: új jogosultság-döntés; a szárny zárt marad,
 *  amíg a vezető az aktiválási zónában nem kéri a nyitást. */
export function drsOnDetectionPoint(
  state: DrsState,
  params: DrsParams,
  input: DrsDetectionInput,
): DrsDecision {
  const decision = evaluateDrsAtDetectionPoint(params, input);
  state.eligible = decision.allowed;
  state.reason = decision.reason;
  if (!decision.allowed) state.open = false;
  return decision;
}

export interface DrsStepInput {
  /** A vezető nyitási kérése (gomb / AI-parancs). */
  readonly driverRequest: boolean;
  /** Fékez-e a vezető: fékezésre a szárny azonnal záródik. */
  readonly braking: boolean;
  /** Aktiválási zónában van-e az autó. */
  readonly inActivationZone: boolean;
}

/**
 * Lépésenkénti állapot: a szárny csak jogosultság + kérés + zóna esetén
 * nyílik; fékezésre és a zóna elhagyásakor záródik. Visszatérés: nyitva van-e.
 */
export function stepDrs(state: DrsState, input: DrsStepInput): boolean {
  state.open = state.eligible && input.driverRequest && input.inActivationZone && !input.braking;
  return state.open;
}

function fail(message: string): never {
  throw new ApexError({
    code: ErrorCode.SimInvalidArgument,
    category: 'sim',
    message: `parseDrsParams: ${message}`,
  });
}

function num(obj: Record<string, unknown>, key: string, min: number, max: number): number {
  const value = obj[key];
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    fail(`${key} véges szám kell legyen [${min}, ${max}] tartományban.`);
  }
  return value as number;
}

/** Külső DRS-adat (data/vehicle-systems.json "drs" szakasza) validálása. */
export function parseDrsParams(raw: unknown): DrsParams {
  if (typeof raw !== 'object' || raw === null) fail('objektum kell.');
  const obj = raw as Record<string, unknown>;
  return {
    gapThresholdSec: num(obj, 'gapThresholdSec', 0.1, 5),
    disabledFirstLaps: num(obj, 'disabledFirstLaps', 0, 10),
    wetnessThreshold01: num(obj, 'wetnessThreshold01', 0, 1),
  };
}
