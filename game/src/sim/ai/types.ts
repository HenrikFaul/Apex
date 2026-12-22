/**
 * AI-vezető típusai és segédfüggvényei (W09 4.4). A NearbyCar
 * szándékosan nem tartalmaz játékos-jelölést: gumiszalag szerkezetileg
 * sem építhető bele (DEF-018).
 */

export interface AiSelfState {
  readonly sM: number;
  readonly lateralM: number;
  readonly posXM: number;
  readonly posZM: number;
  /** Irány [rad]: 0 = -Z, pozitív jobbra (W06 konvenció). */
  readonly headingRad: number;
  readonly speedMps: number;
  readonly forwardSpeedMps: number;
  readonly bodySlipRad: number;
  /** Yaw-ráta [rad/s], pozitív = jobbra fordulás. */
  readonly yawRateRadPs: number;
  /** Elérhető oldalgyorsulás-plafon az adott sebességen [m/s^2] (burok). */
  readonly maxLateralAccelMps2: number;
  readonly gear: number;
  readonly wheelbaseM: number;
  readonly maxSteerAngleRad: number;
  readonly carWidthM: number;
  readonly carLengthM: number;
  /** Mind a négy kerék pályán kívül, vagy fű/kavics felület. */
  readonly offTrack: boolean;
}

/** Közeli autó a tervezőnek. Szándékosan nincs rajta játékos-jelölés. */
export interface NearbyCar {
  readonly carId: number;
  readonly sM: number;
  readonly lateralM: number;
  readonly speedMps: number;
  readonly widthM: number;
  readonly lengthM: number;
}

export interface AiRaceContext {
  readonly driveEnabled: boolean;
  /** Idő a lámpák kialvása óta [s]; -1, ha még nem volt rajt. */
  readonly lightsOutAgeSec: number;
  /** Sárga zászló a következő szektorban: lassít, nem előz. */
  readonly yellowAhead: boolean;
}

export type AiBehavior = 'grid' | 'race' | 'recover' | 'spin-stop' | 'reverse' | 'stuck-reverse';

export interface AiDebugState {
  behavior: AiBehavior;
  targetSM: number;
  targetLateralM: number;
  targetSpeedMps: number;
  lateralOffsetM: number;
  trafficCapMps: number;
  resetRequested: boolean;
}

/** Ívhossz körbefordítása: 4927 m-es körön 4920 + 25 -> 18 (W09 4.4). */
export function wrapS(sM: number, lengthM: number): number {
  return ((sM % lengthM) + lengthM) % lengthM;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function wrapAngle(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
}
