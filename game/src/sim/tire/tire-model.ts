/**
 * Gumimodell (W06 4.5): egyszerusitett Pacejka "magic formula" kombinált
 * csuszassal (hasonlosagi modszer), terheleserzekenyseggel, relaxacioval
 * es kis sebessegu tapado-csuszo aggal.
 *
 * Konvenciok (kerek sajat kerete): x = elore, y = jobbra.
 *  - kappa (csuszasi arany) > 0: hajtas (omega*R > vx), Fx > 0 elore.
 *  - alpha (csuszasi szog) = atan2(-vy, |vx|): jobbra csuszasnal
 *    (vy > 0) alpha < 0 es Fy < 0 (balra), azaz az ero a csuszassal szemben hat.
 * A tiszta csuszas gorbeje normalizalt csuszasra van parameterezve:
 * u = 1 a csucs (kappa_csucs, illetve alpha_csucs), F0(1) ~= 1, igy
 * D = mu(Fz) * Fz a valodi csucsero. A B/C/E ertekek forrasa es a
 * levezetes: data/tires/*.json "sourceNote" mezoje.
 *
 * Ho es kopas (W10): a szorzojuk ebben a sprintben 1; a csuszasi
 * teljesitmeny (slipPowerW) ki van vezetve a kesobbi modellnek.
 * Determinisztikus, allokaciomentes: az eredmeny a hivo out objektumaba ir.
 */

export interface TireParams {
  readonly id: string;
  /** Csucstapadas nominalis terhelesen, szaraz aszfalton (dimenzio nelkuli). */
  readonly mu0: number;
  /** Hossz-/oldaliranyu csucs-mu szorzo (W06 4.5 mu_x/mu, mu_y/mu). */
  readonly muLongFactor: number;
  readonly muLatFactor: number;
  /** Terheleserzekenyseg: mu(Fz) = mu0 * (1 - k * (Fz - Fz0) / Fz0). */
  readonly loadSensitivity: number;
  /** Nominalis kerekterheles [N], amelynel mu = mu0. */
  readonly nominalLoadN: number;
  /** Hossziranyu csucs helye csuszasi aranyban (pl. 0,13). */
  readonly slipRatioPeak: number;
  /** Oldaliranyu csucs helye csuszasi szogben [rad] (pl. 0,15). */
  readonly slipAnglePeakRad: number;
  /** Magic-formula alakparameterek normalizalt csuszasra. */
  readonly shapeB: number;
  readonly shapeC: number;
  readonly shapeE: number;
  /** Relaxacios hosszak [m]: a gumi ennyi megtett ut alatt epit erot. */
  readonly relaxationLongM: number;
  readonly relaxationLatM: number;
  readonly sourceNote: string;
}

export interface TireForceOut {
  /** Hosszero a kerek kereteben [N], elore pozitiv. */
  fxN: number;
  /** Oldalero a kerek kereteben [N], jobbra pozitiv. */
  fyN: number;
  /** A pillanatnyi terheleshez es felulethez tartozo csucs-mu. */
  muEffective: number;
  /** Kombinalt normalizalt csuszas rho = sqrt(sx^2 + sy^2). */
  combinedSlip: number;
  /** Csuszasi teljesitmeny [W] (W10 ho/kopas bemenete). */
  slipPowerW: number;
  /**
   * dFx/domega [N / (rad/s)] linearizalt meredekseg a kerekdinamika
   * felig implicit integralahoz (a merev kerek-gumi rendszer stabilizalasa).
   */
  dFxDOmega: number;
}

export function blankTireForce(): TireForceOut {
  return { fxN: 0, fyN: 0, muEffective: 0, combinedSlip: 0, slipPowerW: 0, dFxDOmega: 0 };
}

/** Tiszta csuszas normalizalt gorbeje: F0(u), u = csuszas / csucs-csuszas. */
export function pacejkaShape(u: number, p: TireParams): number {
  const bu = p.shapeB * u;
  return Math.sin(p.shapeC * Math.atan(bu - p.shapeE * (bu - Math.atan(bu))));
}

/**
 * Terheleserzekeny csucs-mu. A linearis kepletet alulrol korlatozzuk
 * (0,35 * mu0), hogy extrem terhelesen se forduljon negativba;
 * felulrol 1,25 * mu0 a plafon konnyu terhelesen.
 */
export function tirePeakMu(p: TireParams, normalForceN: number, surfaceGrip: number): number {
  const loadRatio = (normalForceN - p.nominalLoadN) / p.nominalLoadN;
  const mu = p.mu0 * (1 - p.loadSensitivity * loadRatio);
  const clamped = Math.min(1.25 * p.mu0, Math.max(0.35 * p.mu0, mu));
  return clamped * surfaceGrip;
}

/**
 * Kombinalt csuszas hasonlosagi modszerrel (W06 4.5): a fekezes es a
 * kanyarodas ugyanazon a tapadasi tartalekon osztozik (surlodasi kor),
 * az eredo soha nem lepi tul a csucserot mu(Fz) * Fz-t.
 */
export function combinedTireForce(
  p: TireParams,
  normalForceN: number,
  slipRatio: number,
  slipAngleRad: number,
  surfaceGrip: number,
  out: TireForceOut,
): void {
  const mu = tirePeakMu(p, normalForceN, surfaceGrip);
  out.muEffective = mu;
  if (normalForceN <= 0) {
    out.fxN = 0;
    out.fyN = 0;
    out.combinedSlip = 0;
    out.slipPowerW = 0;
    out.dFxDOmega = 0;
    return;
  }
  const sx = slipRatio / p.slipRatioPeak;
  const sy = Math.tan(slipAngleRad) / Math.tan(p.slipAnglePeakRad);
  const rho = Math.sqrt(sx * sx + sy * sy);
  out.combinedSlip = rho;
  if (rho < 1e-9) {
    out.fxN = 0;
    out.fyN = 0;
    out.slipPowerW = 0;
    out.dFxDOmega = 0;
    return;
  }
  const peakForceN = mu * normalForceN;
  const resultantN = peakForceN * pacejkaShape(rho, p);
  out.fxN = ((resultantN * sx) / rho) * p.muLongFactor;
  out.fyN = ((resultantN * sy) / rho) * p.muLatFactor;
  out.slipPowerW = 0;
  out.dFxDOmega = 0;
}

/** Kis sebessegu ag parameterei (W06 4.5): 3 m/s alatt atmenet. */
export const LOW_SPEED_FULL_MPS = 3.0;
export const LOW_SPEED_STICK_MPS = 1.0;
/** A tapado ag csuszasi sebesseg-referenciaja [m/s]: ekkora csuszasnal eri el a csucserot. */
export const STICK_REFERENCE_MPS = 0.6;

function smoothstep01(t: number): number {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}

/**
 * Teljes gumiero relaxalt csuszasokkal es kis sebessegu aggal.
 * vxMps/vyMps: az erintkezesi pont sebessege a kerek kereteben;
 * omegaRadPs: kerek szogsebessege (elore gordules pozitiv).
 * A kis sebessegu ag a csuszasi sebesseggel aranyos, a tapadasi
 * hatarral korlatozott ero: ettol all meg es marad allva az auto
 * lejton is (fekkel), remeges nelkul.
 */
export function tireForce(
  p: TireParams,
  normalForceN: number,
  slipRatio: number,
  slipAngleRad: number,
  vxMps: number,
  vyMps: number,
  omegaRadPs: number,
  wheelRadiusM: number,
  surfaceGrip: number,
  dtSec: number,
  out: TireForceOut,
): void {
  combinedTireForce(p, normalForceN, slipRatio, slipAngleRad, surfaceGrip, out);
  const speedMps = Math.sqrt(vxMps * vxMps + vyMps * vyMps);
  const pacejkaWeight = smoothstep01(
    (speedMps - LOW_SPEED_STICK_MPS) / (LOW_SPEED_FULL_MPS - LOW_SPEED_STICK_MPS),
  );
  const slipVelLongMps = vxMps - omegaRadPs * wheelRadiusM;
  out.slipPowerW = Math.abs(out.fxN * slipVelLongMps) + Math.abs(out.fyN * vyMps);
  // Linearizalt dFx/domega a Pacejka-agbol (veges differencia a gorben,
  // determinisztikus): a csucs mogotti negativ meredekseget 0-ra vagjuk,
  // a fizikai instabilitast (kiporges/blokkolas) az explicit resz adja.
  // A relaxalt kappa' egy lepes alatt csak reszben koveti az omega
  // valtozasat; a Pacejka-meredekseget ezzel skalazzuk. A tapado ag
  // azonnali, azt nem skalazzuk.
  const rollSpeedMps = Math.max(Math.abs(vxMps), 0.5 * Math.abs(omegaRadPs * wheelRadiusM), 0.2);
  const relaxFactor = 1 - Math.exp((-rollSpeedMps * dtSec) / p.relaxationLongM);
  out.dFxDOmega =
    pacejkaSlopeDOmega(p, normalForceN, slipRatio, slipAngleRad, vxMps, wheelRadiusM, out) *
    relaxFactor;
  if (pacejkaWeight >= 1 || normalForceN <= 0) return;
  const peakForceN = out.muEffective * normalForceN;
  const stickStiffness = peakForceN / STICK_REFERENCE_MPS;
  let stickFxN = -stickStiffness * slipVelLongMps;
  let stickFyN = -stickStiffness * vyMps;
  const stickMagN = Math.sqrt(stickFxN * stickFxN + stickFyN * stickFyN);
  if (stickMagN > peakForceN && stickMagN > 0) {
    const scale = peakForceN / stickMagN;
    stickFxN *= scale;
    stickFyN *= scale;
  }
  const stickWeight = 1 - pacejkaWeight;
  out.fxN = pacejkaWeight * out.fxN + stickWeight * stickFxN;
  out.fyN = pacejkaWeight * out.fyN + stickWeight * stickFyN;
  out.dFxDOmega = pacejkaWeight * out.dFxDOmega + stickWeight * stickStiffness * wheelRadiusM;
}

function pacejkaSlopeDOmega(
  p: TireParams,
  normalForceN: number,
  slipRatio: number,
  slipAngleRad: number,
  vxMps: number,
  wheelRadiusM: number,
  current: TireForceOut,
): number {
  if (normalForceN <= 0) return 0;
  const denomMps = Math.max(Math.abs(vxMps), SLIP_RATIO_MIN_SPEED_MPS);
  const dKappa = 0.005;
  const sx = (slipRatio + dKappa) / p.slipRatioPeak;
  const sy = Math.tan(slipAngleRad) / Math.tan(p.slipAnglePeakRad);
  const rho = Math.sqrt(sx * sx + sy * sy);
  if (rho < 1e-9) return 0;
  const peakForceN = current.muEffective * normalForceN;
  const fxPlusN = ((peakForceN * pacejkaShape(rho, p) * sx) / rho) * p.muLongFactor;
  const dFxDKappa = (fxPlusN - current.fxN) / dKappa;
  const slope = (dFxDKappa * wheelRadiusM) / denomMps;
  return Math.max(0, slope);
}

/** Csuszasi arany nevezzojenek also korlatja [m/s] (W06 4.5 v_min). */
export const SLIP_RATIO_MIN_SPEED_MPS = 2.0;

/**
 * Csuszas-kinematika az erintkezesi pont sebessegebol (W06 4.5).
 * out[0] = kappa, out[1] = alpha [rad].
 */
export function slipKinematics(
  vxMps: number,
  vyMps: number,
  omegaRadPs: number,
  wheelRadiusM: number,
  out: Float64Array,
): void {
  const denomMps = Math.max(Math.abs(vxMps), SLIP_RATIO_MIN_SPEED_MPS);
  out[0] = (omegaRadPs * wheelRadiusM - vxMps) / denomMps;
  out[1] = Math.atan2(-vyMps, denomMps);
}

/**
 * Relaxacio egy lepesben: elso rendu kesleltetes a megtett uttal
 * aranyosan. A gordulesi sebesseg a kerek feluleti sebesseget is
 * figyelembe veszi, kulonben indulasnal (vx ~= 0, porgo kerek) az
 * ero sosem epulne fel.
 */
export function relaxSlip(
  current: number,
  target: number,
  vxMps: number,
  omegaRadPs: number,
  wheelRadiusM: number,
  relaxationLengthM: number,
  dtSec: number,
): number {
  const rollSpeedMps = Math.max(Math.abs(vxMps), 0.5 * Math.abs(omegaRadPs * wheelRadiusM), 0.2);
  const ratePerSec = rollSpeedMps / relaxationLengthM;
  const factor = 1 - Math.exp(-ratePerSec * dtSec);
  return current + (target - current) * factor;
}
