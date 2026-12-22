/**
 * AI v2 taktika (W10 4.8, T-W10-08): előzés-tervező három jelölt ívvel,
 * egymás melletti térhagyás, egylépéses védekezés, kék zászló és
 * torlódás-kezelés szűk/technikai szakaszokon.
 *
 * Információs határ (W10 6): a tervező a többi autóról kizárólag
 * helyzetet (s, oldaleltolás) és sebességet kap; saját állapotot csak a
 * műszerfal-interfészen át (mistakes.ts OwnDashboard). Nincs
 * játékos-jelölés, nincs gumiszalag, nincs rejtett előny: a kimenet
 * ív-eltolás és sebességplafon, amelyet a meglévő vezető ugyanúgy
 * hajt végre, mint a játékos parancsát.
 *
 * A pályát mintavevő interfész (TrackSampler) írja le, így a tervező
 * szintetikus pályán is egységtesztelhető, és nem függ a sütött
 * pályaformátumtól.
 */

import { clamp } from './types';

export type TacticalLine = 'ideal' | 'left' | 'right';

/** Pálya-mintavevő: csak geometria és a saját sebességprofil. */
export interface TrackSampler {
  readonly lengthM: number;
  /** Bal (+) és jobb (-) pályahatár s-nél [m], oldaleltolás-konvencióval. */
  boundsAt(sM: number): { leftM: number; rightM: number };
  /** Ideális ív oldaleltolása s-nél [m] (+ = bal). */
  idealOffsetAt(sM: number): number;
  /** Saját célsebesség-profil s-nél [m/s] (100%-os képességre). */
  profileSpeedAt(sM: number): number;
  /** Ívgörbület s-nél [1/m], előjellel (+ = balra kanyarodik). */
  curvatureAt(sM: number): number;
}

export interface TacticsSelf {
  readonly sM: number;
  readonly lateralM: number;
  readonly speedMps: number;
  readonly carWidthM: number;
  readonly carLengthM: number;
}

/** Másik autó: csak helyzet és sebesség (W10 6 információs határ). */
export interface TacticsOther {
  readonly carId: number;
  /** Előjeles ívhossz-távolság [m]: + = előttünk, - = mögöttünk. */
  readonly dsSignedM: number;
  readonly lateralM: number;
  readonly speedMps: number;
  readonly widthM: number;
  readonly lengthM: number;
}

export interface TacticsParams {
  /** Előrejelzési horizont [s] (W10 4.8: 2–3 s). */
  readonly horizonSec: number;
  readonly forecastStepSec: number;
  /** Oldaleltolás mértéke az ideális ívtől a bal/jobb jelöltnél [m]. */
  readonly sideOffsetExtraM: number;
  /** Faltól tartandó ráhagyás a fél autószélességen felül [m]. */
  readonly wallMarginM: number;
  /** Egymás mellett tartandó térhagyás az autószélességen felül [m]. */
  readonly sideBySideExtraM: number;
  /** Elköteleződési idő: a választott ívet legalább ennyi ideig tartja [s]. */
  readonly commitmentSec: number;
  /** Előzés indítási küszöbe: ekkora költségelőny kell a váltáshoz [s]. */
  readonly overtakeStartMarginSec: number;
  /** Előzés megszakítási küszöbe (eltér az indítástól: nincs villogás) [s]. */
  readonly overtakeAbortMarginSec: number;
  /** Kockázati súly a költségfüggvényben [s / kockázategység]. */
  readonly riskWeightSec: number;
  /** Előzéshez megengedett legnagyobb görbület a manőver hosszán [1/m]. */
  readonly overtakeMaxCurvaturePerM: number;
  /** Követési alaptávolság az autóhosszon felül [m]. */
  readonly followBaseGapM: number;
  /** Követési időrés egyenesben / technikai szakaszon [s]. */
  readonly followHeadwaySec: number;
  readonly followHeadwayTechnicalSec: number;
  /** Ennyi autó előttünk torlódásnak számít (sorban állás) [db]. */
  readonly queueCarCount: number;
}

export const DEFAULT_TACTICS_PARAMS: TacticsParams = {
  horizonSec: 2.5,
  forecastStepSec: 0.25,
  sideOffsetExtraM: 0.6,
  wallMarginM: 0.3,
  sideBySideExtraM: 0.3,
  commitmentSec: 1.0,
  overtakeStartMarginSec: 0.2,
  overtakeAbortMarginSec: 0.03,
  riskWeightSec: 0.6,
  overtakeMaxCurvaturePerM: 0.0035,
  followBaseGapM: 5,
  followHeadwaySec: 0.38,
  followHeadwayTechnicalSec: 0.85,
  queueCarCount: 2,
};

export interface LineCandidate {
  readonly line: TacticalLine;
  /** Cél-eltolás az ideális ívtől [m] (+ = bal). */
  readonly offsetM: number;
  readonly feasible: boolean;
  /** Költség = időveszteség + kockázati súly [s]. */
  readonly costSec: number;
  readonly timeLossSec: number;
  readonly risk01: number;
  readonly conflict: boolean;
  readonly minWallClearanceM: number;
  readonly blockedByCarId: number | null;
}

export interface TacticsDecision {
  readonly line: TacticalLine;
  readonly offsetM: number;
  /** Forgalmi sebességplafon [m/s]; Infinity, ha szabad az út. */
  readonly capMps: number;
  readonly committedUntilSec: number;
  readonly candidates: readonly LineCandidate[];
  readonly reason:
    | 'free'
    | 'follow'
    | 'overtake'
    | 'committed'
    | 'side-by-side'
    | 'queue'
    | 'defend'
    | 'blue-flag';
}

/** Szakaszjellemzők a következő lookaheadM méteren. */
export function sectionInfo(
  sampler: TrackSampler,
  sM: number,
  lookaheadM: number,
): { minWidthM: number; maxCurvaturePerM: number } {
  let minWidthM = Infinity;
  let maxCurvaturePerM = 0;
  const samples = Math.max(2, Math.round(lookaheadM / 10));
  for (let i = 0; i <= samples; i++) {
    const atM = sM + (i / samples) * lookaheadM;
    const bounds = sampler.boundsAt(atM);
    minWidthM = Math.min(minWidthM, bounds.leftM - bounds.rightM);
    maxCurvaturePerM = Math.max(maxCurvaturePerM, Math.abs(sampler.curvatureAt(atM)));
  }
  return { minWidthM, maxCurvaturePerM };
}

/**
 * Előzés csak ott indulhat, ahol két autó egymás mellett biztonságosan
 * elfér a manőver teljes hosszán: elég széles és elég egyenes szakasz.
 * Szűk/technikai helyen a követés a helyes taktika (apex-test tanulság).
 */
export function overtakeAllowedHere(
  self: TacticsSelf,
  sampler: TrackSampler,
  params: TacticsParams = DEFAULT_TACTICS_PARAMS,
): boolean {
  const lookaheadM = clamp(self.speedMps * 3.2, 60, 170);
  const section = sectionInfo(sampler, self.sM, lookaheadM);
  const neededWidthM = 2 * self.carWidthM + 2 * params.wallMarginM + params.sideBySideExtraM;
  return (
    section.minWidthM >= neededWidthM && section.maxCurvaturePerM <= params.overtakeMaxCurvaturePerM
  );
}
