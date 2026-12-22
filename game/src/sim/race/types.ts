/**
 * Versenybíró típusai (W09 4.1, 4.6, 12.1). A versenybíró az egyetlen
 * igazságforrás a rajtról, körökről, sorrendről és eredményről; a UI, a
 * HUD, a hang és az AI csak olvassa. Minden idő szimulációs idő
 * (másodperc, tick), minden hossz méter.
 *
 * Bemenet lépésenként: autónkénti megfigyelés (vetített s, oldaltávolság,
 * sebesség, világpozíció, pályán kívüli kerekek száma). A kapu-áthaladásokat
 * a bíró számolja a W05 `gatesCrossed` hívásával az előző és aktuális s
 * között, így a körérvényesítés megjelenítő nélkül, fej nélkül fut.
 */

export type SessionPhase = 'Grid' | 'Lights' | 'Green' | 'Checkered' | 'Finished';

export type RulesPackId = 'easy' | 'normal' | 'strict';

/** Versenyszabályok adatként (data/race/rules.json, W09 6). */
export interface RaceRules {
  readonly packId: RulesPackId;
  /** Rajt: nyugalmi idő a lámpák előtt [s]. */
  readonly settleSec: number;
  /** Rajt: lámpánkénti idő [s], öt lámpa. */
  readonly lightIntervalSec: number;
  /** Rajt: seedelt tartás a lámpák kialvása előtt [s]. */
  readonly holdMinSec: number;
  readonly holdMaxSec: number;
  /** Korai rajt küszöbe: ennél nagyobb elmozdulás a rajthelyről [m]. */
  readonly jumpStartThresholdM: number;
  readonly jumpStartPenaltySec: number;
  /** Pályaelhagyás-figyelés kapcsolója (Könnyű csomagban ki). */
  readonly trackLimitsEnabled: boolean;
  /** Négy kerékkel pályán kívül ennél tovább [s] számít elhagyásnak. */
  readonly offTrackMinSec: number;
  /** Ennyi figyelmeztetés után büntetés jár. */
  readonly warningsBeforePenalty: number;
  readonly trackLimitsPenaltySec: number;
  /** Visszahelyezés utáni ütközésmentes (szellem) idő [s]. */
  readonly resetGhostSec: number;
  /** Helyi sárga: ennél lassabb autó ennél tovább [m/s, s]. */
  readonly yellowSpeedMps: number;
  readonly yellowMinSec: number;
  /** Célba érési időkorlát a vezető után: legjobb kör szorzója. */
  readonly finishTimeoutBestLapFactor: number;
  /** Rossz irány jelzése ennyi visszafelé haladás után [s]. */
  readonly wrongWayMinSec: number;
}

export interface RaceConfig {
  readonly laps: number;
  readonly seed: number;
  readonly rules: RaceRules;
  /** Rajtsorrend: carId-k a rajthelyek sorrendjében (0. hely = pole). */
  readonly gridOrder: readonly number[];
}

export interface CarRaceState {
  readonly carId: number;
  /** Helyezés 1-től (a bíró frissíti lépésenként). */
  position: number;
  lapsCompleted: number;
  /** A következő várt kapu indexe a pálya kapulistájában. */
  nextGateIndex: number;
  /** Utolsó érvényes kapu áthaladási ideje, lépésen belül interpolálva [s]. */
  lastGateTimeSec: number;
  /** Az aktuális kör eddig érvényes-e (kihagyott kapu nélkül). */
  currentLapValid: boolean;
  /** Kihagyott kapu: a haladás befagyott, a kaput pótolni kell. */
  missedGate: boolean;
  wrongWay: boolean;
  lastLapSec: number;
  bestLapSec: number;
  /** Szektoridők az aktuális körben [s]; -1 = még nincs. */
  sectorTimesSec: number[];
  gapToLeaderSec: number;
  gapToAheadSec: number;
  /** Körhátrány a vezetőhöz (0 = azonos körben). */
  lapsBehindLeader: number;
  penaltiesSec: number;
  warnings: number;
  finished: boolean;
  /** Időkorlát után rangsor szerint besorolva (nem ért célba vonalon). */
  classified: boolean;
  finishTimeSec: number;
  /** Visszahelyezések száma (AI-nál a QG-AI-01 hibának számítja). */
  resetCount: number;
  /** Ütközésmentes szellem-állapot visszahelyezés után. */
  ghost: boolean;
  /** Szektorindex, amelyben az autó van (sárga zászlóhoz). */
  sectorIndex: number;
}

/** Egy autó megfigyelése egy szimulációs lépés végén. */
export interface RaceCarObservation {
  readonly carId: number;
  /** Vetített ívhossz a középvonalon [m], [0, pályahossz). */
  readonly sM: number;
  readonly lateralM: number;
  readonly speedMps: number;
  /** Előjeles haladási sebesség az ív mentén [m/s] (rossz irányhoz). */
  readonly progressSpeedMps: number;
  readonly posXM: number;
  readonly posZM: number;
  /** Pálya szélén és rázókövön kívüli kerekek száma [0..4]. */
  readonly wheelsOffTrack: number;
}

export type RaceEventType =
  | 'LightOn'
  | 'LightsOut'
  | 'JumpStart'
  | 'GateCrossed'
  | 'GateMissed'
  | 'SectorCompleted'
  | 'LapCompleted'
  | 'PositionChanged'
  | 'PenaltyIssued'
  | 'WarningIssued'
  | 'FlagChanged'
  | 'WrongWay'
  | 'CarReset'
  | 'CarFinished'
  | 'RaceFinished';

/** Futamnapló-bejegyzés (race-log.json egysége, W09 4.5). */
export interface RaceEvent {
  readonly tick: number;
  readonly timeSec: number;
  readonly type: RaceEventType;
  /** -1, ha nem autóhoz kötött esemény. */
  readonly carId: number;
  readonly gateIndex: number;
  readonly lap: number;
  readonly valueSec: number;
  readonly valid: boolean;
  readonly detail: string;
}

export function blankRaceEvent(): RaceEvent {
  return {
    tick: 0,
    timeSec: 0,
    type: 'LightOn',
    carId: -1,
    gateIndex: -1,
    lap: 0,
    valueSec: 0,
    valid: true,
    detail: '',
  };
}

/** Eredménytábla-sor (W09 4.1): befagyasztott célba érés után. */
export interface RaceResultEntry {
  readonly position: number;
  readonly carId: number;
  readonly lapsCompleted: number;
  /** Összidő büntetéssel [s]; -1, ha nem ért célba. */
  readonly totalTimeSec: number;
  /** Hátrány a győzteshez [s]; körhátránynál lapsBehind. */
  readonly gapToWinnerSec: number;
  readonly lapsBehind: number;
  readonly bestLapSec: number;
  readonly penaltiesSec: number;
  readonly finished: boolean;
  readonly classified: boolean;
}

/** A pillanatkép versenyblokkja a HUD felé (W09 4.6). A HUD ebből dolgozik. */
export interface RaceHudBlock {
  readonly phase: SessionPhase;
  readonly lightsOn: number;
  readonly driveEnabled: boolean;
  readonly raceTimeSec: number;
  readonly totalLaps: number;
  readonly leaderLap: number;
  readonly yellowSectors: readonly boolean[];
  readonly cars: readonly CarRaceState[];
}
