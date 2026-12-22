/**
 * Jarmuparameterek es allapot (W06 4.1, 4.2, 12.1).
 *
 * Koordinatak: Y felfele, a jarmu hossztengelye a helyi -Z (elore),
 * jobb oldala +X. Minden mennyiseg SI-ben, a valtozonev tartalmazza a
 * mertekegyseget. Kereksorrend rogzitett: bal elso (0), jobb elso (1),
 * bal hatso (2), jobb hatso (3). A kormanyparancs +1 = jobbra
 * (a W07 bemeneti reteggel egyezo elojel).
 *
 * Az allapot lapos, elore lefoglalt; a lepes helyben modositja,
 * objektumot nem hoz letre. A scratch mezo a lepes belso munka-
 * terulete (nem resze a pillanatkepnek es a hash-nek).
 */

import type { TireParams } from '../tire/tire-model';
import type { WallHit } from '../track/types';

export type { TireParams };

export interface SuspensionParams {
  readonly springFrontNpm: number;
  readonly springRearNpm: number;
  /** Csillapitas be-/kirugozasra [N*s/m] tengelyenkent. */
  readonly damperBumpFrontNsPm: number;
  readonly damperReboundFrontNsPm: number;
  readonly damperBumpRearNsPm: number;
  readonly damperReboundRearNsPm: number;
  readonly travelFrontM: number;
  readonly travelRearM: number;
  /** Stabilizator-merevseg [N/m]: F = k * (x_bal - x_jobb). */
  readonly antiRollFrontNpm: number;
  readonly antiRollRearNpm: number;
  /** Rugo nyugalmi hossza (rogzitesi pont -> kerekkozep) [m]. */
  readonly restLengthFrontM: number;
  readonly restLengthRearM: number;
  /** A felfuggesztesi rogzitesi pont magassaga a tomegkozeppont folott [m]. */
  readonly mountAboveCgM: number;
  /** Progressziv utkozo merevsege a rugout utolso 10%-aban [N/m]. */
  readonly bumpStopRateNpm: number;
}

export interface BrakeParams {
  /** Osszes legnagyobb fekezonyomatek a kerekeken [N*m]. */
  readonly maxTorqueTotalNm: number;
  /** Elso tengely reszesedese a fekonyomatekbol [0..1]. */
  readonly balanceFront: number;
  /** Kezifek legnagyobb nyomateka a hatso tengelyen [N*m]. */
  readonly handbrakeRearTorqueNm: number;
}

export interface TorqueCurvePoint {
  readonly rpm: number;
  readonly torqueNm: number;
}

export type DrivenAxle = 'front' | 'rear' | 'awd';

export interface DrivetrainParams {
  readonly drivenAxle: DrivenAxle;
  /** AWD eseten az elso tengely nyomatek-reszesedese [0..1]. */
  readonly frontTorqueShare: number;
  /** Valto attetelei (1..N fokozat), a vegattetel kulon. */
  readonly gearRatios: readonly number[];
  readonly reverseRatio: number;
  readonly finalDrive: number;
  /** Hajtaslanc-hatasfok [0..1]. */
  readonly efficiency: number;
  /** Valtasi ido [s]: ennyi ideig nincs hajtonyomatek. */
  readonly shiftTimeSec: number;
  readonly revLimitRpm: number;
  readonly idleRpm: number;
  /** Automata kuplung inditasi fordulata [rpm]. */
  readonly launchRpm: number;
  readonly upshiftRpm: number;
  readonly downshiftRpm: number;
  /** Motorfek nyomateka gazelvetelkor, leszabalyozasi fordulaton [N*m]. */
  readonly engineBrakeTorqueNm: number;
  /** Differencialmu zarasi elofeszitese [N*m] es zarasi egyutthatoja. */
  /** Motor (+lendkerek) tehetetlensege [kg*m2]; attetelen at a kerekre vetitve. */
  readonly engineInertiaKgM2: number;
  readonly diffPreloadNm: number;
  readonly diffLockCoeffNmPerRadPs: number;
  readonly torqueCurve: readonly TorqueCurvePoint[];
}

export interface AeroParams {
  readonly clAFrontM2: number;
  readonly clARearM2: number;
  readonly cdAM2: number;
  /** DRS nyitaskor a hatso ClA es a CdA csokkenese [m2]. */
  readonly drsClARearDeltaM2: number;
  readonly drsCdADeltaM2: number;
}

export interface SteeringParams {
  readonly maxSteerAngleRad: number;
  /** Kormanymu elso rendu kesleltetese [s] (mechanika, nem szuro). */
  readonly lagTauSec: number;
}

export interface VehicleParams {
  readonly id: string;
  readonly displayName: string;
  readonly massKg: number;
  readonly cgHeightM: number;
  /** Tomegkozeppont tavolsaga az elso tengelytol [m]. */
  readonly cgToFrontAxleM: number;
  readonly wheelbaseM: number;
  readonly trackFrontM: number;
  readonly trackRearM: number;
  readonly wheelRadiusM: number;
  readonly wheelInertiaKgM2: number;
  /** Tehetetlensegi nyomatekok: pitch = X tengely, yaw = Y, roll = Z (helyi keret). */
  readonly inertiaPitchKgM2: number;
  readonly inertiaYawKgM2: number;
  readonly inertiaRollKgM2: number;
  readonly suspension: SuspensionParams;
  readonly brake: BrakeParams;
  readonly drivetrain: DrivetrainParams;
  readonly aero: AeroParams;
  readonly steering: SteeringParams;
  /** Utkozesi doboz fel-meretei [m]. */
  readonly collisionHalfLengthM: number;
  readonly collisionHalfWidthM: number;
  /** Hivatkozas a data/tires/<keverek>.json fajlra. */
  readonly tireId: string;
  readonly tire: TireParams;
  readonly sourceNote: string;
}

/** Parancs a fizikai magnak (W06 12.1); segedek nelkul, kozvetlenul. */
export interface VehicleCommand {
  /** -1 (balra) .. +1 (jobbra). */
  steer: number;
  throttle: number;
  brake: number;
  handbrake: number;
  /** -1: levaltas/hatramenet, 0: nincs keres, +1: felvaltas. */
  gearRequest: -1 | 0 | 1;
  drs: boolean;
  /** Automata valtas (tesztpad es seged; kezi valtas a W07-ben). */
  autoShift: boolean;
}

export function blankCommand(): VehicleCommand {
  return {
    steer: 0,
    throttle: 0,
    brake: 0,
    handbrake: 0,
    gearRequest: 0,
    drs: false,
    autoShift: true,
  };
}

export interface WheelState {
  compressionM: number;
  compressionRateMps: number;
  angularSpeedRadPs: number;
  steerAngleRad: number;
  /** Relaxalt csuszasi arany es szog (a gumiero ezekbol adodik). */
  slipRatio: number;
  slipAngleRad: number;
  normalForceN: number;
  longForceN: number;
  latForceN: number;
  surfaceId: number;
  inContact: boolean;
  locked: boolean;
  spinning: boolean;
  /** Csuszasi teljesitmeny [W] a W10 ho/kopas modelljenek. */
  slipPowerW: number;
}

export function blankWheelState(): WheelState {
  return {
    compressionM: 0,
    compressionRateMps: 0,
    angularSpeedRadPs: 0,
    steerAngleRad: 0,
    slipRatio: 0,
    slipAngleRad: 0,
    normalForceN: 0,
    longForceN: 0,
    latForceN: 0,
    surfaceId: 0,
    inContact: false,
    locked: false,
    spinning: false,
    slipPowerW: 0,
  };
}

/** Esemenybitek egy lepesben (a hivo publikalja az esemenybuszra, W02). */
export const VehicleEvent = {
  WheelLock: 1 << 0,
  Wheelspin: 1 << 1,
  WallHit: 1 << 2,
  CarHit: 1 << 3,
  Shift: 1 << 4,
  Airborne: 1 << 5,
} as const;

export interface VehicleState {
  /** Tomegkozeppont vilagpozicioja [m]. */
  posXM: number;
  posYM: number;
  posZM: number;
  /** Orientacio kvaternioja (helyi -> vilag). */
  quatX: number;
  quatY: number;
  quatZ: number;
  quatW: number;
  velXMps: number;
  velYMps: number;
  velZMps: number;
  /** Szogsebesseg vilagkeretben [rad/s]. */
  angVelXRadPs: number;
  angVelYRadPs: number;
  angVelZRadPs: number;
  wheels: [WheelState, WheelState, WheelState, WheelState];
  steerAngleRad: number;
  engineRpm: number;
  /** -1 hatramenet, 0 ures, 1..N elore. */
  gear: number;
  shiftTimerSec: number;
  /** Kuplung kapcsolodasa [0..1]: 1 = zarva, <1 = csuszik indulasnal. */
  clutchEngagement: number;
  shiftCooldownSec: number;
  drsOpen: boolean;
  tick: number;
  /** Az utolso lepes esemenybitjei (VehicleEvent). */
  events: number;
  lastImpactImpulseNs: number;
  lastImpactSpeedMps: number;
  /** Telemetria az utolso lepesbol. */
  speedMps: number;
  forwardSpeedMps: number;
  latAccelMps2: number;
  longAccelMps2: number;
  /** Yaw-rata elojellel: pozitiv = jobbra fordulas [rad/s]. */
  yawRateRadPs: number;
  /** Palya-lekerdezesi hint (s [m]); sik foldon hasznalaton kivul. */
  trackHintSM: number;
  /** Belso munkaterulet a lepesnek; nem pillanatkep, nem hash-elt. */
  scratch: Float64Array;
}

/** Felulettabla: data/surfaces.json numerikus tartalma surfaceId szerint. */
export interface SurfaceTable {
  readonly gripDry: Float64Array;
  readonly gripWet: Float64Array;
  readonly rollingResistanceCoeff: Float64Array;
}

export interface GroundSample {
  heightM: number;
  normalX: number;
  normalY: number;
  normalZ: number;
  surfaceId: number;
  wetness: number;
  /** Palya menti koordinata [m]; sik foldon -1. */
  sM: number;
}

export function blankGroundSample(): GroundSample {
  return { heightM: 0, normalX: 0, normalY: 1, normalZ: 0, surfaceId: 0, wetness: 0, sM: -1 };
}

/**
 * Talaj- es fal-lekerdezes a jarmufizikanak. A W05 TrackQuery
 * adaptere es a manover-tesztpad sik foldje egyarant ezt adja.
 * Minden hivas allokaciomentes, az eredmeny az out-ba ir.
 */
export interface GroundQuery {
  sample(xM: number, yM: number, zM: number, hintSM: number, out: GroundSample): void;
  sweepWalls(
    fromXM: number,
    fromYM: number,
    fromZM: number,
    toXM: number,
    toYM: number,
    toZM: number,
    radiusM: number,
    out: WallHit,
  ): boolean;
}
