/**
 * Manover-tesztpad (W06 4.10): fej nelkuli parancs-szkriptek sik
 * foldon es palyan, egyszeru tesztvezetovel (utvonal-koveto
 * szabalyzo; ez tesztkod, nem a W09 AI-ja). A manovereket a
 * w06-maneuvers.test.ts allitasai es a tools/vehicle/evidence.mjs
 * bizonyitek-gyujtese egyarant innen futtatja, hogy a mert szamok
 * egyetlen forrasbol szarmazzanak.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FixedLoop, SIM_STEP_SEC } from '../../../src/core/fixed-loop';
import { hashToHex } from '../../../src/core/hash';
import { Prng } from '../../../src/core/prng';
import { TrackQuery } from '../../../src/sim/track/query';
import type { Boundary, TrackData } from '../../../src/sim/track/types';
import { collideVehicles } from '../../../src/sim/vehicle/collision';
import { FlatGround, TrackGround } from '../../../src/sim/vehicle/ground';
import { defaultSurfaceTable } from '../../../src/sim/vehicle/params';
import { parseTireParams, parseVehicleParams } from '../../../src/sim/vehicle/params-parse';
import {
  createVehicleState,
  forwardVector,
  hashVehicleState,
  headingRad,
  isVehicleStateFinite,
  placeVehicle,
} from '../../../src/sim/vehicle/state';
import { blankCommand } from '../../../src/sim/vehicle/types';
import type {
  GroundQuery,
  SurfaceTable,
  VehicleCommand,
  VehicleParams,
  VehicleState,
} from '../../../src/sim/vehicle/types';
import { stepVehicle } from '../../../src/sim/vehicle/vehicle-step';

export const DT = SIM_STEP_SEC;
export const SURFACES: SurfaceTable = defaultSurfaceTable();
export const CLASS_IDS = ['gt3', 'formula', 'hypercar'] as const;
export type ClassId = (typeof CLASS_IDS)[number];

/** Osztalyparameterek betoltese a data/cars + data/tires fajlokbol. */
export function loadClassParams(gameRoot: string, classId: ClassId): VehicleParams {
  const carJson = JSON.parse(
    readFileSync(join(gameRoot, 'data/cars', `${classId}.json`), 'utf8'),
  ) as { tireId: string };
  const tireJson: unknown = JSON.parse(
    readFileSync(join(gameRoot, 'data/tires', `${carJson.tireId}.json`), 'utf8'),
  );
  return parseVehicleParams(carJson, parseTireParams(tireJson));
}

export function loadAllClassParams(gameRoot: string): Record<ClassId, VehicleParams> {
  return {
    gt3: loadClassParams(gameRoot, 'gt3'),
    formula: loadClassParams(gameRoot, 'formula'),
    hypercar: loadClassParams(gameRoot, 'hypercar'),
  };
}

export interface RunContext {
  state: VehicleState;
  cmd: VehicleCommand;
  ground: GroundQuery;
  params: VehicleParams;
}

export function makeRun(
  params: VehicleParams,
  ground: GroundQuery = new FlatGround(),
  heading = 0,
): RunContext {
  const state = createVehicleState();
  placeVehicle(state, params, 0, 0, 0, heading);
  return { state, cmd: blankCommand(), ground, params };
}

export function step(ctx: RunContext): void {
  stepVehicle(ctx.state, ctx.params, ctx.cmd, ctx.ground, SURFACES, DT);
}

export function runSeconds(
  ctx: RunContext,
  seconds: number,
  onStep?: (tSec: number) => void,
): void {
  const steps = Math.round(seconds / DT);
  for (let i = 0; i < steps; i++) {
    onStep?.(i * DT);
    step(ctx);
  }
}

/** Sebesseg beallitasa gurulo kerekekkel (manover-inditasi allapot). */
export function setRollingSpeed(ctx: RunContext, speedMps: number): void {
  const scratch = new Float64Array(3);
  forwardVector(ctx.state, scratch);
  ctx.state.velXMps = (scratch[0] as number) * speedMps;
  ctx.state.velYMps = 0;
  ctx.state.velZMps = (scratch[2] as number) * speedMps;
  for (const wheel of ctx.state.wheels) {
    wheel.angularSpeedRadPs = speedMps / ctx.params.wheelRadiusM;
  }
  ctx.state.gear = 1;
  // Fokozat a sebesseghez: a legmagasabb, amelyben a fordulat a
  // leszabalyozas alatt marad.
  const d = ctx.params.drivetrain;
  ctx.state.gear = d.gearRatios.length;
  for (let gear = d.gearRatios.length; gear >= 1; gear--) {
    const ratio = (d.gearRatios[gear - 1] as number) * d.finalDrive;
    const rpm = (speedMps / ctx.params.wheelRadiusM) * ratio * (60 / (2 * Math.PI));
    if (rpm < d.revLimitRpm * 0.92) {
      ctx.state.gear = gear;
      break;
    }
  }
}

// --- M-REST ---------------------------------------------------------------

export interface RestResult {
  displacementM: number;
  maxSpeedMps: number;
}

export function maneuverRest(params: VehicleParams, seconds = 60): RestResult {
  const ctx = makeRun(params);
  let maxSpeed = 0;
  runSeconds(ctx, seconds, () => {
    maxSpeed = Math.max(maxSpeed, ctx.state.speedMps);
  });
  const dx = ctx.state.posXM;
  const dz = ctx.state.posZM;
  return { displacementM: Math.sqrt(dx * dx + dz * dz), maxSpeedMps: maxSpeed };
}

// --- M-ACC / M-TOP ----------------------------------------------------------

export interface AccelResult {
  zeroTo100Sec: number;
  zeroTo200Sec: number;
  topSpeedKmh: number;
  distanceM: number;
}

export function maneuverAccel(params: VehicleParams, seconds = 75): AccelResult {
  const ctx = makeRun(params);
  ctx.cmd.throttle = 1;
  let t100 = -1;
  let t200 = -1;
  let topKmh = 0;
  runSeconds(ctx, seconds, (t) => {
    const kmh = ctx.state.forwardSpeedMps * 3.6;
    if (t100 < 0 && kmh >= 100) t100 = t;
    if (t200 < 0 && kmh >= 200) t200 = t;
    topKmh = Math.max(topKmh, kmh);
  });
  return {
    zeroTo100Sec: t100,
    zeroTo200Sec: t200,
    topSpeedKmh: topKmh,
    distanceM: Math.abs(ctx.state.posZM),
  };
}

// --- M-BRK ------------------------------------------------------------------

export interface BrakeResult {
  distanceM: number;
  avgDecelMps2: number;
  lockSteps: number;
  stopTimeSec: number;
}

/**
 * Teljes fek egyenesben. modulate=true eseten egyszeru blokkolasgatlo
 * szabalyzo a tesztpadon (a W06 T-W06-05 modulalt fekparancsa): a
 * fekparancs a kerekcsuszas alapjan csokken, ha barmely kerek
 * blokkolas kozeli allapotba kerul. A fizikai magban nincs seged.
 */
export function maneuverBrake(
  params: VehicleParams,
  fromKmh: number,
  modulate: boolean,
): BrakeResult {
  const ctx = makeRun(params);
  setRollingSpeed(ctx, fromKmh / 3.6);
  // Egy masodperc gurulas fek nelkul a felfuggesztes beallasara.
  runSeconds(ctx, 0.5);
  const startZ = ctx.state.posZM;
  const startX = ctx.state.posXM;
  let lockSteps = 0;
  let t = 0;
  let brakeCmd = 0.8;
  while (ctx.state.forwardSpeedMps > 0.3 && t < 30) {
    if (modulate) {
      // Blokkolasgatlo szabalyzo a pillanatnyi csuszasi aranyon
      // (kereksebesseg-erzekelo): a legrosszabb kerek a csucs
      // kornyeken maradjon. Ez tesztpadi vezeto, nem fizikai seged.
      const vxMps = Math.max(ctx.state.forwardSpeedMps, 2);
      let worstSlip = 0;
      for (const wheel of ctx.state.wheels) {
        const kappa = (wheel.angularSpeedRadPs * params.wheelRadiusM - vxMps) / vxMps;
        worstSlip = Math.max(worstSlip, -kappa);
      }
      const target = params.tire.slipRatioPeak * 1.1;
      const rawAdjust = (target - worstSlip) * 1.0;
      const adjust = rawAdjust < 0 ? Math.max(-0.12, rawAdjust) : Math.min(0.06, rawAdjust);
      brakeCmd = Math.min(1, Math.max(0.25, brakeCmd + adjust));
      ctx.cmd.brake = brakeCmd;
    } else {
      ctx.cmd.brake = 1;
    }
    step(ctx);
    t += DT;
    if (ctx.state.forwardSpeedMps > 5 && ctx.state.wheels.some((w) => w.locked)) lockSteps++;
  }
  const dx = ctx.state.posXM - startX;
  const dz = ctx.state.posZM - startZ;
  const distanceM = Math.sqrt(dx * dx + dz * dz);
  const v0 = fromKmh / 3.6;
  return {
    distanceM,
    avgDecelMps2: (v0 * v0) / (2 * distanceM),
    lockSteps,
    stopTimeSec: t,
  };
}

// --- M-STEP -----------------------------------------------------------------

export interface StepSteerResult {
  steadyYawRateRadPs: number;
  timeTo63Ms: number;
  timeTo90Ms: number;
  overshootPct: number;
  steadyLatAccelG: number;
}

/** Osztalyonkenti kormanyszog a legnagyobb oldalgyorsulas ~60%-ara (M-STEP). */
export const STEP_STEER_RAD: Record<ClassId, number> = {
  gt3: 0.026,
  formula: 0.055,
  hypercar: 0.042,
};

/** Lepcsos kormany 120 km/h-nal; a kormanyszog a legnagyobb oldalgyorsulas ~60%-ara. */
export function maneuverStepSteer(params: VehicleParams, steerAngleRad = 0.05): StepSteerResult {
  const ctx = makeRun(params);
  setRollingSpeed(ctx, 120 / 3.6);
  // Sebessegtarto gaz a manover alatt.
  const holdSpeed = (): void => {
    const err = 120 / 3.6 - ctx.state.forwardSpeedMps;
    ctx.cmd.throttle = Math.min(1, Math.max(0, 0.25 + err * 0.15));
  };
  runSeconds(ctx, 1, holdSpeed);
  ctx.cmd.steer = steerAngleRad / params.steering.maxSteerAngleRad;
  const yawSamples: number[] = [];
  const latSamples: number[] = [];
  runSeconds(ctx, 3, () => {
    holdSpeed();
    yawSamples.push(ctx.state.yawRateRadPs);
    latSamples.push(ctx.state.latAccelMps2);
  });
  const tail = yawSamples.slice(-60);
  const steady = tail.reduce((a, b) => a + b, 0) / tail.length;
  const latTail = latSamples.slice(-60);
  const steadyLat = latTail.reduce((a, b) => a + b, 0) / latTail.length;
  const findTime = (fraction: number): number => {
    for (let i = 0; i < yawSamples.length; i++) {
      if ((yawSamples[i] as number) >= steady * fraction) return i * DT * 1000;
    }
    return -1;
  };
  const peak = Math.max(...yawSamples);
  return {
    steadyYawRateRadPs: steady,
    timeTo63Ms: findTime(0.63),
    timeTo90Ms: findTime(0.9),
    overshootPct: steady > 0 ? ((peak - steady) / steady) * 100 : 0,
    steadyLatAccelG: Math.abs(steadyLat) / 9.81,
  };
}

// --- M-SKID -----------------------------------------------------------------

export interface SkidResult {
  maxLatAccelG: number;
  speedAtMaxKmh: number;
  radiusM: number;
}

/**
 * Allando sugaru kor tesztvezetovel: tiszta kovetes (pure pursuit)
 * a kor egy elore nezett pontjara, sebesseg-PI-vel. Minden
 * celsebessegre 7 s futas; a tartos oldalgyorsulas az utolso 2 s
 * atlaga, ha az auto a koron maradt (sugarhiba < 4 m).
 */
export function maneuverSkidpad(params: VehicleParams, radiusM = 150): SkidResult {
  let bestG = 0;
  let bestSpeedKmh = 0;
  for (let targetMps = 25; targetMps <= 85; targetMps += 2.5) {
    const result = skidpadAtSpeed(params, radiusM, targetMps);
    if (result === null) {
      if (bestG > 0 && targetMps > 35) break;
      continue;
    }
    if (result.latG > bestG) {
      bestG = result.latG;
      bestSpeedKmh = targetMps * 3.6;
    }
  }
  return { maxLatAccelG: bestG, speedAtMaxKmh: bestSpeedKmh, radiusM };
}

function skidpadAtSpeed(
  params: VehicleParams,
  radiusM: number,
  targetMps: number,
): { latG: number } | null {
  const ctx = makeRun(params);
  // Indulas a koron: kozeppont (0, -radius) az auto elott jobbra...
  // Az auto -Z fele nez; kor kozeppontja tole jobbra: (+radius, 0).
  ctx.state.posXM = 0;
  ctx.state.posZM = 0;
  setRollingSpeed(ctx, targetMps);
  const scratch = new Float64Array(3);
  let latSum = 0;
  let latCount = 0;
  let maxRadiusError = 0;
  const totalSec = 7;
  const steps = Math.round(totalSec / DT);
  for (let i = 0; i < steps; i++) {
    const t = i * DT;
    const dxC = ctx.state.posXM - radiusM;
    const dzC = ctx.state.posZM;
    const angle = Math.atan2(dzC, dxC);
    const lookaheadRad = Math.min(0.4, (targetMps * 0.65) / radiusM);
    // Haladasi irany: az auto kezdetben -Z fele megy, a koron az
    // oramutato jarasaval ellentetesen (kozeppont jobbra).
    const targetAngle = angle + lookaheadRad;
    const tx = radiusM + Math.cos(targetAngle) * radiusM;
    const tz = Math.sin(targetAngle) * radiusM;
    const heading = headingRad(ctx.state, scratch);
    const desiredHeading = Math.atan2(tx - ctx.state.posXM, -(tz - ctx.state.posZM));
    let headingError = desiredHeading - heading;
    while (headingError > Math.PI) headingError -= 2 * Math.PI;
    while (headingError < -Math.PI) headingError += 2 * Math.PI;
    ctx.cmd.steer = Math.min(1, Math.max(-1, headingError * 3.2));
    const speedErr = targetMps - ctx.state.forwardSpeedMps;
    const feedforward = 0.18 + (targetMps / 90) ** 2 * 0.5;
    ctx.cmd.throttle = Math.min(1, Math.max(0, feedforward + speedErr * 0.45));
    ctx.cmd.brake = speedErr < -2 ? Math.min(0.6, (-speedErr - 2) * 0.2) : 0;
    step(ctx);
    const radiusNow = Math.sqrt((ctx.state.posXM - radiusM) ** 2 + ctx.state.posZM ** 2);
    if (t > 2) maxRadiusError = Math.max(maxRadiusError, Math.abs(radiusNow - radiusM));
    if (t > totalSec - 2) {
      latSum += Math.abs(ctx.state.latAccelMps2);
      latCount++;
    }
    if (!isVehicleStateFinite(ctx.state)) return null;
  }
  if (maxRadiusError > 4) return null;
  if (Math.abs(ctx.state.forwardSpeedMps - targetMps) > 2.5) return null;
  return { latG: latSum / Math.max(1, latCount) / 9.81 };
}

// --- M-WALL -----------------------------------------------------------------

export interface WallResult {
  crossedWall: boolean;
  speedBeforeMps: number;
  speedAfterMps: number;
  maxBeyondM: number;
  impactImpulseNs: number;
}

/** Fal egyenes szakasszal x = wallXM vonalban; az auto szogben erkezik. */
export function maneuverWall(
  params: VehicleParams,
  speedKmh: number,
  angleDeg: number,
): WallResult {
  const wallXM = 60;
  const boundary: Boundary = {
    id: 'test-wall',
    side: 'left',
    type: 'concrete',
    restitution: 0.25,
    friction: 0.6,
    heightM: 1.2,
    points: [
      { x: wallXM, y: 0, z: -200 },
      { x: wallXM, y: 0, z: 200 },
    ],
  };
  const ground = new FlatGround(0, 0, [boundary]);
  const heading = Math.PI / 2 - (angleDeg * Math.PI) / 180;
  const ctx = makeRun(params, ground, heading);
  setRollingSpeed(ctx, speedKmh / 3.6);
  let maxBeyondM = -Infinity;
  let speedBefore = 0;
  let speedAfter = 0;
  let hit = false;
  const scratch = new Float64Array(3);
  for (let i = 0; i < Math.round(6 / DT); i++) {
    const prevSpeed = ctx.state.speedMps;
    if (hit) ctx.cmd.brake = 1;
    step(ctx);
    // A hatarolo doboz legszelsobb sarka a fal sikjahoz kepest.
    forwardVector(ctx.state, scratch);
    const fwdX = Math.abs(scratch[0] as number);
    const rightX = Math.abs(scratch[2] as number);
    const cornerBeyondM =
      ctx.state.posXM +
      params.collisionHalfLengthM * fwdX +
      params.collisionHalfWidthM * rightX -
      wallXM;
    maxBeyondM = Math.max(maxBeyondM, cornerBeyondM);
    if (!hit && (ctx.state.events & 4) !== 0) {
      hit = true;
      speedBefore = prevSpeed;
      speedAfter = ctx.state.speedMps;
    }
    if (hit && ctx.state.speedMps < 2) break;
  }
  return {
    crossedWall: ctx.state.posXM > wallXM + params.collisionHalfLengthM,
    speedBeforeMps: speedBefore,
    speedAfterMps: speedAfter,
    maxBeyondM,
    impactImpulseNs: ctx.state.lastImpactImpulseNs,
  };
}

// --- M-FPS (determinizmus) ----------------------------------------------------

export interface FpsResult {
  hash30: string;
  hash60: string;
  hash144: string;
  identical: boolean;
}

/** Ugyanaz a parancssor 30/60/144 FPS megjelenites mellett (FixedLoop). */
export function maneuverFpsDeterminism(params: VehicleParams): FpsResult {
  const runAtFps = (fps: number): string => {
    const ctx = makeRun(params);
    setRollingSpeed(ctx, 25);
    const loop = new FixedLoop({
      onStep: (tick) => {
        const t = tick * DT;
        ctx.cmd.steer = Math.sin(t * 0.7) * 0.35;
        ctx.cmd.throttle = t < 4 ? 1 : 0.2;
        ctx.cmd.brake = t >= 6 && t < 7 ? 0.7 : 0;
        step(ctx);
      },
    });
    const frames = Math.round(10 * fps);
    for (let f = 0; f < frames; f++) loop.advance(1 / fps);
    return hashToHex(hashVehicleState(ctx.state));
  };
  const hash30 = runAtFps(30);
  const hash60 = runAtFps(60);
  const hash144 = runAtFps(144);
  return { hash30, hash60, hash144, identical: hash30 === hash60 && hash60 === hash144 };
}

// --- M-FUZZ -------------------------------------------------------------------

export interface FuzzResult {
  steps: number;
  nonFiniteCount: number;
  maxSpeedMps: number;
  finalHash: string;
}

/** Seedelt veletlen parancsok; nincs nem veges ertek. */
export function maneuverFuzz(params: VehicleParams, steps: number, seed = 20261222): FuzzResult {
  const ctx = makeRun(params);
  setRollingSpeed(ctx, 20);
  const prng = new Prng(seed);
  let nonFinite = 0;
  let maxSpeed = 0;
  let holdSteps = 0;
  for (let i = 0; i < steps; i++) {
    if (holdSteps <= 0) {
      // Veletlen vezeto: gaz es fek nem egyszerre (kulonben az auto
      // a fekkel tartva allva maradna, es a dinamika nem gyakorlodna).
      const mode = prng.nextFloat();
      ctx.cmd.steer = prng.nextRange(-1, 1);
      ctx.cmd.throttle = mode < 0.55 ? prng.nextRange(0.2, 1) : 0;
      ctx.cmd.brake = mode >= 0.75 ? prng.nextRange(0.2, 1) : 0;
      ctx.cmd.handbrake = prng.nextBool(0.05) ? 1 : 0;
      ctx.cmd.drs = prng.nextBool(0.3);
      holdSteps = prng.nextInt(6, 90);
    }
    holdSteps--;
    step(ctx);
    if (!isVehicleStateFinite(ctx.state)) nonFinite++;
    maxSpeed = Math.max(maxSpeed, ctx.state.speedMps);
    // Visszahelyezes, ha tul messze sodrodott (a sik fold vegtelen).
    if (Math.abs(ctx.state.posXM) > 5000 || Math.abs(ctx.state.posZM) > 5000) {
      const speed = ctx.state.forwardSpeedMps;
      placeVehicle(ctx.state, params, 0, 0, 0, prng.nextRange(0, Math.PI * 2));
      setRollingSpeed(ctx, Math.max(0, speed));
    }
  }
  return {
    steps,
    nonFiniteCount: nonFinite,
    maxSpeedMps: maxSpeed,
    finalHash: hashToHex(hashVehicleState(ctx.state)),
  };
}

// --- Drift --------------------------------------------------------------------

export interface DriftResult {
  sustainedSec: number;
  maxSlipAngleDeg: number;
  minSpeedDuringDriftMps: number;
  recovered: boolean;
}

/**
 * Drift tarthatosaga: kezifekes inditas, majd ellenkormanyzassal es
 * gazzal tartott csuszas. A tesztvezeto a test csuszasi szoget
 * szabalyozza kormannyal.
 */
export function maneuverDrift(params: VehicleParams): DriftResult {
  const ctx = makeRun(params);
  setRollingSpeed(ctx, 25);
  const scratch = new Float64Array(3);
  let sustained = 0;
  let maxSlipDeg = 0;
  let minSpeed = Infinity;
  // 0-0,36 s: kormany jobbra + kezifek a hatso tengely kitoresehez.
  runSeconds(ctx, 0.36, () => {
    ctx.cmd.steer = 0.32;
    ctx.cmd.handbrake = 1;
    ctx.cmd.throttle = 0;
  });
  ctx.cmd.handbrake = 0;
  // Tartas: ellenkormany a csuszasi szog celja alapjan.
  const targetSlipRad = 0.45;
  runSeconds(ctx, 4, () => {
    forwardVector(ctx.state, scratch);
    const fx = scratch[0] as number;
    const fz = scratch[2] as number;
    const vx = ctx.state.velXMps;
    const vz = ctx.state.velZMps;
    const speed = Math.sqrt(vx * vx + vz * vz) || 1;
    const cosSlip = (fx * vx + fz * vz) / speed;
    const cross = fx * vz - fz * vx;
    const slipRad = Math.atan2(-cross / speed, cosSlip);
    const slipDeg = Math.abs(slipRad) * (180 / Math.PI);
    maxSlipDeg = Math.max(maxSlipDeg, slipDeg);
    if (slipDeg > 18 && ctx.state.speedMps > 13) {
      sustained += DT;
      minSpeed = Math.min(minSpeed, ctx.state.speedMps);
    }
    const error = targetSlipRad - Math.abs(slipRad);
    const yawError = ctx.state.yawRateRadPs - 0.5;
    ctx.cmd.steer = Math.min(1, Math.max(-1, -0.5 + error * 0.7 - yawError * 0.7));
    ctx.cmd.throttle = 0.45;
  });
  // Visszaallas: egyenes kormany, gazelvetel.
  ctx.cmd.steer = 0;
  ctx.cmd.throttle = 0.15;
  runSeconds(ctx, 2.5);
  forwardVector(ctx.state, scratch);
  const speed = ctx.state.speedMps || 1;
  const cosSlip =
    ((scratch[0] as number) * ctx.state.velXMps + (scratch[2] as number) * ctx.state.velZMps) /
    speed;
  return {
    sustainedSec: sustained,
    maxSlipAngleDeg: maxSlipDeg,
    minSpeedDuringDriftMps: minSpeed === Infinity ? 0 : minSpeed,
    recovered: cosSlip > 0.92 && isVehicleStateFinite(ctx.state),
  };
}

// --- M-LIFT / M-KERB / M-SLALOM -------------------------------------------------

export interface LiftResult {
  yawRateBeforeRadPs: number;
  maxYawRateAfterRadPs: number;
  maxSlipAngleDeg: number;
  recovered: boolean;
  finite: boolean;
}

/** Gazelvetel terhelt kanyarban: a yaw-valtozas korlatos, az auto visszallithato. */
export function maneuverLiftOff(params: VehicleParams): LiftResult {
  const ctx = makeRun(params);
  setRollingSpeed(ctx, 40);
  const scratch = new Float64Array(3);
  ctx.cmd.steer = 0.09 / params.steering.maxSteerAngleRad;
  ctx.cmd.throttle = 0.55;
  runSeconds(ctx, 2);
  const yawBefore = Math.abs(ctx.state.yawRateRadPs);
  ctx.cmd.throttle = 0;
  let maxYaw = 0;
  let maxSlipDeg = 0;
  const measure = (): void => {
    maxYaw = Math.max(maxYaw, Math.abs(ctx.state.yawRateRadPs));
    forwardVector(ctx.state, scratch);
    const speed = ctx.state.speedMps || 1;
    const cosSlip =
      ((scratch[0] as number) * ctx.state.velXMps + (scratch[2] as number) * ctx.state.velZMps) /
      speed;
    maxSlipDeg = Math.max(
      maxSlipDeg,
      Math.acos(Math.min(1, Math.max(-1, cosSlip))) * (180 / Math.PI),
    );
  };
  runSeconds(ctx, 1.2, measure);
  ctx.cmd.steer = 0;
  ctx.cmd.throttle = 0.2;
  runSeconds(ctx, 2, measure);
  forwardVector(ctx.state, scratch);
  const speed = ctx.state.speedMps || 1;
  const cosSlip =
    ((scratch[0] as number) * ctx.state.velXMps + (scratch[2] as number) * ctx.state.velZMps) /
    speed;
  return {
    yawRateBeforeRadPs: yawBefore,
    maxYawRateAfterRadPs: maxYaw,
    maxSlipAngleDeg: maxSlipDeg,
    recovered: cosSlip > 0.95,
    finite: isVehicleStateFinite(ctx.state),
  };
}

export interface KerbResult {
  maxVerticalAccelMps2: number;
  maxCgHeightM: number;
  airborneSteps: number;
}

/** Razoko-sav 100 km/h-val: nincs elszallas, a fuggoleges gyorsulas korlatos. */
export function maneuverKerb(params: VehicleParams): KerbResult {
  const kerbGround: GroundQuery = {
    sample(xM, _yM, zM, _hint, out) {
      // 0,05 m magas, 0,8 m hullamhosszu sav a z = -30..-22 tartomanyban.
      const inStrip = zM < -22 && zM > -30;
      const phase = ((zM + 30) / 1.0) * Math.PI * 2;
      out.heightM = inStrip ? 0.04 * (0.5 + 0.5 * Math.sin(phase)) : 0;
      out.normalX = 0;
      out.normalY = 1;
      out.normalZ = inStrip ? -0.04 * 0.5 * Math.cos(phase) * ((Math.PI * 2) / 1.0) * 0.15 : 0;
      const len = Math.sqrt(out.normalY ** 2 + out.normalZ ** 2);
      out.normalY /= len;
      out.normalZ /= len;
      out.surfaceId = inStrip ? 1 : 0;
      out.wetness = 0;
      out.sM = -1;
      void xM;
    },
    sweepWalls() {
      return false;
    },
  };
  const ctx = makeRun(params, kerbGround);
  setRollingSpeed(ctx, 100 / 3.6);
  let maxVertAccel = 0;
  let maxCgHeight = 0;
  let airborneSteps = 0;
  let prevVy = 0;
  runSeconds(ctx, 3, () => {
    ctx.cmd.throttle = 0.3;
    const vertAccel = Math.abs(ctx.state.velYMps - prevVy) / DT;
    prevVy = ctx.state.velYMps;
    maxVertAccel = Math.max(maxVertAccel, vertAccel);
    maxCgHeight = Math.max(maxCgHeight, ctx.state.posYM);
    if ((ctx.state.events & 32) !== 0) airborneSteps++;
  });
  return { maxVerticalAccelMps2: maxVertAccel, maxCgHeightM: maxCgHeight, airborneSteps };
}

export interface SlalomResult {
  gatesPassed: number;
  gatesTotal: number;
  maxSpeedKmh: number;
}

/** 30 m-es bojok: valtakozo oldali kapuk kovetese tesztvezetovel. */
function slalomAtSpeed(params: VehicleParams, targetMps: number): SlalomResult {
  const ctx = makeRun(params);
  setRollingSpeed(ctx, targetMps);
  const gates: Array<{ x: number; z: number }> = [];
  for (let i = 0; i < 8; i++) {
    gates.push({ x: i % 2 === 0 ? 3.5 : -3.5, z: -40 - i * 30 });
  }
  const scratch = new Float64Array(3);
  let gateIndex = 0;
  let passed = 0;
  let maxSpeedKmh = 0;
  for (let i = 0; i < Math.round(14 / DT) && gateIndex < gates.length; i++) {
    const gate = gates[gateIndex] as { x: number; z: number };
    const nextGate = gates[Math.min(gateIndex + 1, gates.length - 1)] as {
      x: number;
      z: number;
    };
    // Celpont a kapu es a kovetkezo kapu kozott: a vezeto elore nez,
    // nem a kapu pontjara kormanyoz keson.
    const aimX = gate.x + (nextGate.x - gate.x) * 0.15;
    const aimZ = gate.z + (nextGate.z - gate.z) * 0.15;
    const heading = headingRad(ctx.state, scratch);
    const desired = Math.atan2(aimX - ctx.state.posXM, -(aimZ - ctx.state.posZM));
    let err = desired - heading;
    while (err > Math.PI) err -= 2 * Math.PI;
    while (err < -Math.PI) err += 2 * Math.PI;
    ctx.cmd.steer = Math.min(1, Math.max(-1, err * 2.2 - ctx.state.yawRateRadPs * 0.22));
    const speedErr = targetMps - ctx.state.forwardSpeedMps;
    ctx.cmd.throttle = Math.min(1, Math.max(0, 0.3 + speedErr * 0.2));
    step(ctx);
    maxSpeedKmh = Math.max(maxSpeedKmh, ctx.state.speedMps * 3.6);
    const dist = Math.sqrt((gate.x - ctx.state.posXM) ** 2 + (gate.z - ctx.state.posZM) ** 2);
    if (dist < 3.2) {
      passed++;
      gateIndex++;
    } else if (ctx.state.posZM < gate.z - 6) {
      gateIndex++;
    }
  }
  return { gatesPassed: passed, gatesTotal: gates.length, maxSpeedKmh };
}

/** M-SLALOM: a legnagyobb sebesseg, amellyel minden boja hibatlanul teljesul. */
export function maneuverSlalom(params: VehicleParams): SlalomResult {
  let best: SlalomResult = { gatesPassed: 0, gatesTotal: 8, maxSpeedKmh: 0 };
  for (let targetMps = 28; targetMps >= 14; targetMps -= 2) {
    const result = slalomAtSpeed(params, targetMps);
    if (result.gatesPassed === result.gatesTotal) {
      return { ...result, maxSpeedKmh: targetMps * 3.6 };
    }
    if (result.gatesPassed > best.gatesPassed) best = result;
  }
  return best;
}

// --- Palyas integracio (W05) ----------------------------------------------------

export interface TrackRunResult {
  distanceM: number;
  finite: boolean;
  maxSpeedKmh: number;
}

/** Auto a W05 meropalyan parancsnaplobol: integracio a TrackQuery-vel. */
export function maneuverOnTrack(
  params: VehicleParams,
  track: TrackData,
  seconds = 20,
): TrackRunResult {
  const query = new TrackQuery(track);
  const ground = new TrackGround(query);
  const ctx = makeRun(params, ground);
  const pos = { x: 0, y: 0, z: 0 };
  query.positionAt(0, 0, pos);
  // Irany a palya erintoje szerint: ket kozeli pontbol.
  const ahead = { x: 0, y: 0, z: 0 };
  query.positionAt(10, 0, ahead);
  const heading = Math.atan2(ahead.x - pos.x, -(ahead.z - pos.z));
  placeVehicle(ctx.state, params, pos.x, pos.y, pos.z, heading);
  ctx.state.trackHintSM = 0;
  setRollingSpeed(ctx, 30);
  const scratch = new Float64Array(3);
  let distance = 0;
  let prevX = ctx.state.posXM;
  let prevZ = ctx.state.posZM;
  let maxSpeedKmh = 0;
  runSeconds(ctx, seconds, () => {
    // Egyszeru kovetes: celpont 35 m-rel elore a kozepvonalon.
    const s = ctx.state.trackHintSM;
    query.positionAt(s + 35, 0, ahead);
    const currentHeading = headingRad(ctx.state, scratch);
    const desired = Math.atan2(ahead.x - ctx.state.posXM, -(ahead.z - ctx.state.posZM));
    let err = desired - currentHeading;
    while (err > Math.PI) err -= 2 * Math.PI;
    while (err < -Math.PI) err += 2 * Math.PI;
    ctx.cmd.steer = Math.min(1, Math.max(-1, err * 1.6));
    ctx.cmd.throttle = Math.abs(err) > 0.35 ? 0.15 : 0.75;
    ctx.cmd.brake = Math.abs(err) > 0.6 ? 0.5 : 0;
    distance += Math.sqrt((ctx.state.posXM - prevX) ** 2 + (ctx.state.posZM - prevZ) ** 2);
    prevX = ctx.state.posXM;
    prevZ = ctx.state.posZM;
    maxSpeedKmh = Math.max(maxSpeedKmh, ctx.state.speedMps * 3.6);
  });
  return { distanceM: distance, finite: isVehicleStateFinite(ctx.state), maxSpeedKmh };
}

// --- 20 autos mezo (QG-SIM-01) --------------------------------------------------

export interface FieldResult {
  hash: string;
  finite: boolean;
  minGapM: number;
  carCount: number;
  seconds: number;
}

/**
 * 20 auto az ovalon tesztvezetovel 60 s-ig (W06 7.3): hash-egyezes
 * harom futasban a determinizmus bizonyiteka. Az autok egyszeru
 * kovetesi szabalyozot hasznalnak es auto-auto utkozessel hatnak
 * egymasra.
 */
export function maneuverField(
  params: VehicleParams,
  track: TrackData,
  carCount = 20,
  seconds = 60,
): FieldResult {
  const query = new TrackQuery(track);
  const ground = new TrackGround(query);
  const scratch = new Float64Array(64);
  const pos = { x: 0, y: 0, z: 0 };
  const ahead = { x: 0, y: 0, z: 0 };
  const cars: RunContext[] = [];
  for (let i = 0; i < carCount; i++) {
    const ctx = makeRun(params, ground);
    const s = i * 14;
    const lateral = i % 2 === 0 ? 2.5 : -2.5;
    query.positionAt(s, lateral, pos);
    query.positionAt(s + 10, lateral, ahead);
    const heading = Math.atan2(ahead.x - pos.x, -(ahead.z - pos.z));
    placeVehicle(ctx.state, params, pos.x, pos.y, pos.z, heading);
    ctx.state.trackHintSM = s;
    setRollingSpeed(ctx, 28);
    cars.push(ctx);
  }
  let minGapM = Infinity;
  const steps = Math.round(seconds / DT);
  for (let stepIndex = 0; stepIndex < steps; stepIndex++) {
    for (let i = 0; i < carCount; i++) {
      const ctx = cars[i] as RunContext;
      const s = ctx.state.trackHintSM;
      query.positionAt(s + 35, i % 2 === 0 ? 2.5 : -2.5, ahead);
      const currentHeading = headingRad(ctx.state, scratch);
      const desired = Math.atan2(ahead.x - ctx.state.posXM, -(ahead.z - ctx.state.posZM));
      let err = desired - currentHeading;
      while (err > Math.PI) err -= 2 * Math.PI;
      while (err < -Math.PI) err += 2 * Math.PI;
      ctx.cmd.steer = Math.min(1, Math.max(-1, err * 1.6));
      // Kovetesi tavolsag az elotte levo autohoz (s szerint).
      const leader = cars[(i + 1) % carCount] as RunContext;
      const gapM = query.distanceAhead(s, leader.state.trackHintSM);
      if (stepIndex > 120) minGapM = Math.min(minGapM, gapM);
      ctx.cmd.throttle = gapM < 16 ? 0.1 : Math.abs(err) > 0.35 ? 0.2 : 0.8;
      ctx.cmd.brake = gapM < 10 ? 0.6 : 0;
      step(ctx);
    }
    for (let i = 0; i < carCount; i++) {
      for (let j = i + 1; j < carCount; j++) {
        const a = cars[i] as RunContext;
        const b = cars[j] as RunContext;
        const dx = a.state.posXM - b.state.posXM;
        const dz = a.state.posZM - b.state.posZM;
        if (dx * dx + dz * dz < 64) {
          collideVehicles(a.state, params, b.state, params, 0.1, 0.4, scratch);
        }
      }
    }
  }
  let combinedHash = 0;
  let finite = true;
  for (const ctx of cars) {
    combinedHash = (combinedHash ^ hashVehicleState(ctx.state)) >>> 0;
    combinedHash = Math.imul(combinedHash, 0x01000193) >>> 0;
    if (!isVehicleStateFinite(ctx.state)) finite = false;
  }
  return {
    hash: hashToHex(combinedHash),
    finite,
    minGapM,
    carCount,
    seconds,
  };
}
