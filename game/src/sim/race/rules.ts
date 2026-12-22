/**
 * Szabálycsomagok (W09 4.1, 6): a küszöbök és büntetések adatok, nem
 * kódba égetett állandók. A data/race/rules.json ugyanezt tartalmazza;
 * a sim nem importál JSON-t, az egyezést egységteszt őrzi (a
 * data/surfaces.json mintájára). A parseRules külső adatot validál.
 */

import { ApexError, ErrorCode } from '../../core/result';
import type { RaceRules, RulesPackId } from './types';

const BASE: Omit<RaceRules, 'packId' | 'trackLimitsEnabled'> = {
  settleSec: 1.0,
  lightIntervalSec: 1.0,
  holdMinSec: 0.8,
  holdMaxSec: 2.2,
  jumpStartThresholdM: 0.3,
  jumpStartPenaltySec: 5,
  offTrackMinSec: 0.5,
  warningsBeforePenalty: 3,
  trackLimitsPenaltySec: 5,
  resetGhostSec: 2,
  yellowSpeedMps: 5,
  yellowMinSec: 2,
  finishTimeoutBestLapFactor: 1.5,
  wrongWayMinSec: 2,
};

export const RULES_PACKS: Readonly<Record<RulesPackId, RaceRules>> = {
  easy: { ...BASE, packId: 'easy', trackLimitsEnabled: false },
  normal: { ...BASE, packId: 'normal', trackLimitsEnabled: true },
  strict: {
    ...BASE,
    packId: 'strict',
    trackLimitsEnabled: true,
    warningsBeforePenalty: 2,
    jumpStartPenaltySec: 10,
  },
};

function fail(message: string): never {
  throw new ApexError({
    code: ErrorCode.SimInvalidArgument,
    category: 'sim',
    message: `parseRules: ${message}`,
  });
}

function num(obj: Record<string, unknown>, key: string, min: number, max: number): number {
  const value = obj[key];
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    fail(`${key} véges szám kell legyen [${min}, ${max}] tartományban.`);
  }
  return value as number;
}

/** Külső szabályadat (data/race/rules.json egy csomagja) validálása. */
export function parseRules(raw: unknown): RaceRules {
  if (typeof raw !== 'object' || raw === null) fail('objektum kell.');
  const obj = raw as Record<string, unknown>;
  const packId = obj['packId'];
  if (packId !== 'easy' && packId !== 'normal' && packId !== 'strict') {
    fail('packId: easy | normal | strict.');
  }
  if (typeof obj['trackLimitsEnabled'] !== 'boolean') fail('trackLimitsEnabled: boolean kell.');
  const rules: RaceRules = {
    packId: packId as RulesPackId,
    settleSec: num(obj, 'settleSec', 0, 10),
    lightIntervalSec: num(obj, 'lightIntervalSec', 0.1, 5),
    holdMinSec: num(obj, 'holdMinSec', 0, 10),
    holdMaxSec: num(obj, 'holdMaxSec', 0, 10),
    jumpStartThresholdM: num(obj, 'jumpStartThresholdM', 0, 5),
    jumpStartPenaltySec: num(obj, 'jumpStartPenaltySec', 0, 120),
    trackLimitsEnabled: obj['trackLimitsEnabled'] as boolean,
    offTrackMinSec: num(obj, 'offTrackMinSec', 0, 10),
    warningsBeforePenalty: num(obj, 'warningsBeforePenalty', 1, 10),
    trackLimitsPenaltySec: num(obj, 'trackLimitsPenaltySec', 0, 120),
    resetGhostSec: num(obj, 'resetGhostSec', 0, 30),
    yellowSpeedMps: num(obj, 'yellowSpeedMps', 0, 30),
    yellowMinSec: num(obj, 'yellowMinSec', 0, 30),
    finishTimeoutBestLapFactor: num(obj, 'finishTimeoutBestLapFactor', 1, 10),
    wrongWayMinSec: num(obj, 'wrongWayMinSec', 0, 30),
  };
  if (rules.holdMaxSec < rules.holdMinSec) fail('holdMaxSec >= holdMinSec kell.');
  if (!Number.isInteger(rules.warningsBeforePenalty)) {
    fail('warningsBeforePenalty egész kell legyen.');
  }
  return rules;
}
