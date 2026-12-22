/**
 * AI-vezető paraméterei adatként (W09 4.4, 6): minden érték
 * mértékegységgel a nevében. A data/ai/params.json ugyanezt tartalmazza;
 * az egyezést egységteszt őrzi. Nincs itt tapadás-, motorerő- vagy
 * tömeg-szorzó: a nehézség kizárólag célsebesség, fékbátorság,
 * következetesség és reakcióidő (DEF-018 tanulsága).
 */

import { ApexError, ErrorCode } from '../../core/result';

export interface AiParams {
  /** Előretekintési idő az ívkövetéshez [s] (mérés alapján 0,52). */
  readonly lookaheadTimeSec: number;
  readonly lookaheadMinM: number;
  readonly lookaheadMaxM: number;
  /** Oldalhiba-tag erősítése a kormányképletben [rad/m]. */
  readonly lateralErrorGainRadPerM: number;
  /** Hosszirányú PI: arányos tag [1/(m/s)], integráló tag [1/m]. */
  readonly speedKpPerMps: number;
  readonly speedKiPerM: number;
  /** Előrecsatolás: gyorsulás -> gáz / lassulás -> fék átváltás. */
  readonly throttlePerAccelMps2: number;
  readonly brakePerDecelMps2: number;
  /** Gáz–fék hiszterézis sávja a célsebesség körül [m/s]. */
  readonly pedalHysteresisMps: number;
  /** Ütközéskerülés előrejelzési horizontja [s]. */
  readonly trafficHorizonSec: number;
  /** Oldalfoglaltság ráhagyása mellette haladó autónál [m]. */
  readonly sideClearanceM: number;
  /** Előzéshez szükséges szabad hely az autószélességen felül [m]. */
  readonly overtakeExtraSpaceM: number;
  /** Előzési oldaleltolás mértéke [m]. */
  readonly overtakeOffsetM: number;
  /** Tervezés (ütközéskerülés, oldaleltolás) ritkítása [lépés]. */
  readonly planningIntervalSteps: number;
  /** Beragadás: ennyi ideig ennél lassabban gázadás mellett [s, m/s]. */
  readonly stuckMinSec: number;
  readonly stuckSpeedMps: number;
  /** Megpördülés küszöbe: úszási szög [rad]. */
  readonly spinSlipRad: number;
}

export const DEFAULT_AI_PARAMS: AiParams = {
  lookaheadTimeSec: 0.52,
  lookaheadMinM: 5,
  lookaheadMaxM: 44,
  lateralErrorGainRadPerM: 0.03,
  speedKpPerMps: 0.22,
  speedKiPerM: 0.03,
  throttlePerAccelMps2: 0.16,
  brakePerDecelMps2: 0.11,
  pedalHysteresisMps: 0.35,
  trafficHorizonSec: 1.5,
  sideClearanceM: 0.6,
  overtakeExtraSpaceM: 1.0,
  overtakeOffsetM: 3.4,
  planningIntervalSteps: 4,
  stuckMinSec: 3,
  stuckSpeedMps: 1,
  spinSlipRad: 0.785,
};

/** Nehézségi csomag: csak célsebesség-szorzó, fékbátorság, zaj, reakció. */
export interface AiSkill {
  /** Képesség [0,90..1,00]: a profil célsebességének szorzója. */
  readonly skill01: number;
  /** Fékpont-bátorság [m]: ennyivel későbbre tolja a profil-olvasást fékezéskor. */
  readonly brakeCourageM: number;
  /** Következetesség-zaj amplitúdója a célsebességen [arány]. */
  readonly consistencyNoise01: number;
  /** Rajt-reakcióidő tartománya [s] (seedelt, képességfüggő). */
  readonly reactionMinSec: number;
  readonly reactionMaxSec: number;
}

export function skillFromLevel(skill01: number): AiSkill {
  const skill = Math.min(1, Math.max(0.9, skill01));
  const t = (skill - 0.9) / 0.1; // 0 = leggyengébb, 1 = legjobb
  return {
    skill01: skill,
    brakeCourageM: 1 + 5 * t,
    consistencyNoise01: 0.02 - 0.015 * t,
    reactionMinSec: 0.28 - 0.13 * t,
    reactionMaxSec: 0.4 - 0.18 * t,
  };
}

export const AI_DIFFICULTY_PACKS: Readonly<Record<string, AiSkill>> = {
  rookie: skillFromLevel(0.92),
  club: skillFromLevel(0.96),
  pro: skillFromLevel(0.99),
  ace: skillFromLevel(1.0),
};

function fail(message: string): never {
  throw new ApexError({
    code: ErrorCode.SimInvalidArgument,
    category: 'sim',
    message: `parseAiParams: ${message}`,
  });
}

/** Külső AI-paraméteradat (data/ai/params.json) validálása. */
export function parseAiParams(raw: unknown): AiParams {
  if (typeof raw !== 'object' || raw === null) fail('objektum kell.');
  const obj = raw as Record<string, unknown>;
  const out = {} as Record<keyof AiParams, number>;
  for (const key of Object.keys(DEFAULT_AI_PARAMS) as Array<keyof AiParams>) {
    const value = obj[key];
    if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
      fail(`${key} pozitív véges szám kell legyen.`);
    }
    out[key] = value;
  }
  if (!Number.isInteger(out.planningIntervalSteps)) fail('planningIntervalSteps egész kell.');
  return out;
}
