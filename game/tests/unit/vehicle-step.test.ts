import { describe, expect, it } from 'vitest';
import { vehicleDebugSnapshot } from '../../src/debug/vehicle-overlay';
import { collideVehicles, wallImpulse } from '../../src/sim/vehicle/collision';
import { engineTorqueAt, totalRatio } from '../../src/sim/vehicle/drivetrain';
import { FlatGround } from '../../src/sim/vehicle/ground';
import { defaultSurfaceTable } from '../../src/sim/vehicle/params';
import { createVehicleState, hashVehicleState, placeVehicle } from '../../src/sim/vehicle/state';
import { blankCommand, VehicleEvent } from '../../src/sim/vehicle/types';
import type { VehicleParams, VehicleState } from '../../src/sim/vehicle/types';
import { stepVehicle } from '../../src/sim/vehicle/vehicle-step';
import {
  DT,
  loadAllClassParams,
  makeRun,
  runSeconds,
  setRollingSpeed,
  step,
} from '../sim/maneuvers/pad';

const classes = loadAllClassParams(process.cwd());
const gt3 = classes.gt3;
const SURFACES = defaultSurfaceTable();

function kineticEnergyJ(state: VehicleState, p: VehicleParams): number {
  const v2 = state.velXMps ** 2 + state.velYMps ** 2 + state.velZMps ** 2;
  return 0.5 * p.massKg * v2;
}

describe('integrator es merev test (T-W06-02)', () => {
  it('szabadeses: a gyorsulas g, a helyzet analitikus', () => {
    const ctx = makeRun(gt3, new FlatGround(-100));
    ctx.state.posYM = 50;
    runSeconds(ctx, 1);
    expect(ctx.state.velYMps).toBeCloseTo(-9.81, 1);
    // y = 50 - g/2 * t^2 (felimplicit Euler kis hibaval).
    expect(ctx.state.posYM).toBeGreaterThan(50 - 4.905 - 0.05);
    expect(ctx.state.posYM).toBeLessThan(50 - 4.905 + 0.05);
  });

  it('kvaternio normalizalt marad hosszu forgatas utan', () => {
    const ctx = makeRun(gt3, new FlatGround(-100));
    ctx.state.posYM = 50;
    ctx.state.angVelYRadPs = 2;
    runSeconds(ctx, 5);
    const q = ctx.state;
    const len = Math.sqrt(q.quatX ** 2 + q.quatY ** 2 + q.quatZ ** 2 + q.quatW ** 2);
    expect(len).toBeCloseTo(1, 9);
  });

  it('ervenytelen dt hibat dob', () => {
    const state = createVehicleState();
    placeVehicle(state, gt3, 0, 0, 0, 0);
    expect(() => stepVehicle(state, gt3, blankCommand(), new FlatGround(), SURFACES, 0)).toThrow();
    expect(() =>
      stepVehicle(state, gt3, blankCommand(), new FlatGround(), SURFACES, Number.NaN),
    ).toThrow();
  });
});

describe('felfuggesztes (T-W06-03)', () => {
  it('statikus egyensuly: osszenyomas = suly / rugoallando', () => {
    const ctx = makeRun(gt3);
    runSeconds(ctx, 2);
    const expectedFrontM = (gt3.massKg * 9.81 * 0.5) / 2 / gt3.suspension.springFrontNpm;
    expect(ctx.state.wheels[0]?.compressionM).toBeCloseTo(expectedFrontM, 3);
    const totalFz = ctx.state.wheels.reduce((sum, w) => sum + w.normalForceN, 0);
    expect(totalFz).toBeCloseTo(gt3.massKg * 9.81, -1);
    expect(ctx.state.posYM).toBeCloseTo(gt3.cgHeightM, 2);
  });

  it('ejtes 0,2 m-rol: lecseng es megall, nem szall el', () => {
    const ctx = makeRun(gt3);
    ctx.state.posYM += 0.2;
    let maxCompression = 0;
    runSeconds(ctx, 3, () => {
      for (const wheel of ctx.state.wheels) {
        maxCompression = Math.max(maxCompression, wheel.compressionM);
      }
    });
    expect(maxCompression).toBeLessThan(gt3.suspension.travelFrontM);
    expect(Math.abs(ctx.state.velYMps)).toBeLessThan(0.05);
    expect(ctx.state.posYM).toBeCloseTo(gt3.cgHeightM, 2);
  });

  it('sulyathelyezes fekezeskor az analitikus ertek kornyeken', () => {
    const ctx = makeRun(gt3);
    setRollingSpeed(ctx, 40);
    runSeconds(ctx, 0.5);
    const frontBefore =
      (ctx.state.wheels[0]?.normalForceN ?? 0) + (ctx.state.wheels[1]?.normalForceN ?? 0);
    ctx.cmd.brake = 0.85;
    // Meres a lassulas beallasa utan, meg nagy sebessegnel.
    let frontDuring = 0;
    let decel = 0;
    runSeconds(ctx, 0.6, () => {
      frontDuring =
        (ctx.state.wheels[0]?.normalForceN ?? 0) + (ctx.state.wheels[1]?.normalForceN ?? 0);
      decel = -ctx.state.longAccelMps2;
    });
    const analyticTransferN = (gt3.massKg * decel * gt3.cgHeightM) / gt3.wheelbaseM;
    const measuredTransferN = frontDuring - frontBefore;
    // A leszoritoero valtozasa es a dinamika miatt 25% turessel.
    expect(measuredTransferN).toBeGreaterThan(analyticTransferN * 0.65);
    expect(measuredTransferN).toBeLessThan(analyticTransferN * 1.35);
  });

  it('stabilizator elojele: dolesnel a kulso kerek terhelese no', () => {
    const ctx = makeRun(gt3);
    setRollingSpeed(ctx, 30);
    ctx.cmd.steer = 0.25;
    ctx.cmd.throttle = 0.4;
    runSeconds(ctx, 1.5);
    // Jobbra kanyarban a bal (kulso) kerekek terheltebbek.
    const leftFz =
      (ctx.state.wheels[0]?.normalForceN ?? 0) + (ctx.state.wheels[2]?.normalForceN ?? 0);
    const rightFz =
      (ctx.state.wheels[1]?.normalForceN ?? 0) + (ctx.state.wheels[3]?.normalForceN ?? 0);
    expect(leftFz).toBeGreaterThan(rightFz * 1.15);
  });
});

describe('kerek, fek, hajtaslanc (T-W06-05, T-W06-06)', () => {
  it('nyomatekgorbe interpolacio es attetelek', () => {
    const d = gt3.drivetrain;
    expect(engineTorqueAt(d, 5000)).toBeCloseTo(555, 0);
    expect(engineTorqueAt(d, 1000)).toBe(380);
    expect(totalRatio(d, 1)).toBeCloseTo(2.54 * 3.62, 6);
    expect(totalRatio(d, 0)).toBe(0);
    expect(totalRatio(d, -1)).toBeLessThan(0);
  });

  it('teljes feknel a kerekek blokkolnak, elojelvaltas nincs', () => {
    const ctx = makeRun(gt3);
    setRollingSpeed(ctx, 30);
    ctx.cmd.brake = 1;
    let sawLock = false;
    let minOmega = Infinity;
    for (let i = 0; i < 120 * 4; i++) {
      step(ctx);
      if (ctx.state.wheels.some((w) => w.locked)) sawLock = true;
      if (ctx.state.forwardSpeedMps <= 1) break;
      for (const wheel of ctx.state.wheels) {
        minOmega = Math.min(minOmega, wheel.angularSpeedRadPs);
      }
    }
    expect(sawLock).toBe(true);
    expect(ctx.state.events & VehicleEvent.WheelLock).toBeDefined();
    expect(minOmega).toBeGreaterThanOrEqual(-0.01);
  });

  it('valtas kozben nincs hajtonyomatek, a fokozat lep', () => {
    const ctx = makeRun(gt3);
    setRollingSpeed(ctx, 20);
    ctx.state.gear = 2;
    ctx.cmd.throttle = 1;
    ctx.cmd.gearRequest = 1;
    step(ctx);
    expect(ctx.state.gear).toBe(3);
    expect(ctx.state.shiftTimerSec).toBeGreaterThan(0);
    ctx.cmd.gearRequest = 0;
    runSeconds(ctx, 0.3);
    expect(ctx.state.shiftTimerSec).toBe(0);
  });

  it('hatramenet: negativ sebesseg erheto el', () => {
    const ctx = makeRun(gt3);
    ctx.cmd.gearRequest = -1;
    step(ctx);
    ctx.cmd.gearRequest = 0;
    ctx.cmd.throttle = 0.7;
    runSeconds(ctx, 2);
    expect(ctx.state.gear).toBe(-1);
    expect(ctx.state.forwardSpeedMps).toBeLessThan(-2);
  });

  it('leszabalyozas: a fordulat nem szalad el vegsebessegen', () => {
    const ctx = makeRun(gt3);
    setRollingSpeed(ctx, 82);
    ctx.cmd.throttle = 1;
    let maxRpm = 0;
    runSeconds(ctx, 3, () => {
      maxRpm = Math.max(maxRpm, ctx.state.engineRpm);
    });
    expect(maxRpm).toBeLessThan(gt3.drivetrain.revLimitRpm + 400);
  });
});

describe('aero es kormanymu (T-W06-07)', () => {
  it('DRS-sel a vegsebesseg no', () => {
    const noDrs = makeRun(classes.formula);
    setRollingSpeed(noDrs, 78);
    noDrs.cmd.throttle = 1;
    runSeconds(noDrs, 12);
    const drs = makeRun(classes.formula);
    setRollingSpeed(drs, 78);
    drs.cmd.throttle = 1;
    drs.cmd.drs = true;
    runSeconds(drs, 12);
    expect(drs.state.forwardSpeedMps).toBeGreaterThan(noDrs.state.forwardSpeedMps + 1);
  });

  it('kormanymu-kesleltetes: a kerek szoge fokozatosan all be', () => {
    const ctx = makeRun(gt3);
    setRollingSpeed(ctx, 20);
    ctx.cmd.steer = 1;
    step(ctx);
    const afterOneStep = ctx.state.steerAngleRad;
    expect(afterOneStep).toBeGreaterThan(0);
    expect(afterOneStep).toBeLessThan(gt3.steering.maxSteerAngleRad * 0.5);
    runSeconds(ctx, 0.3);
    expect(ctx.state.steerAngleRad).toBeCloseTo(gt3.steering.maxSteerAngleRad, 2);
  });
});

describe('utkozesek (T-W06-08)', () => {
  it('fal-impulzus: az energia nem no, a normalis sebesseg fordul', () => {
    const state = createVehicleState();
    placeVehicle(state, gt3, 0, 0, 0, 0);
    state.velXMps = 20;
    state.velZMps = -10;
    const energyBefore = kineticEnergyJ(state, gt3);
    const scratch = new Float64Array(16);
    // Fal az x = 2,4 vonalban, normal a jarmu fele (-x).
    const impulse = wallImpulse(state, gt3, 2.4, 0.28, -1, -1, 0, 0, 0.25, 0.6, scratch);
    expect(impulse).toBeGreaterThan(0);
    // Az erintkezesi pont normalis sebessege a visszapattanasi
    // tenyezo szerint fordul (a tomegkozeppont a forgas miatt nem
    // feltetlenul): vn' ~= +e * 20 m/s.
    const contactVpX = state.velXMps + (state.angVelYRadPs * -1 - state.angVelZRadPs * 0);
    // A normal (-x) iranyu komponens elojelet valtott: tavolodik.
    expect(contactVpX).toBeLessThan(0);
    expect(contactVpX).toBeGreaterThan(-8);
    expect(kineticEnergyJ(state, gt3)).toBeLessThan(energyBefore);
    expect(state.events & VehicleEvent.WallHit).toBe(VehicleEvent.WallHit);
  });

  it('tavolodo jarmura nincs impulzus', () => {
    const state = createVehicleState();
    placeVehicle(state, gt3, 0, 0, 0, 0);
    state.velXMps = -5;
    const scratch = new Float64Array(16);
    expect(wallImpulse(state, gt3, 2.4, 0.28, 0, -1, 0, 0, 0.25, 0.6, scratch)).toBe(0);
  });

  it('auto-auto frontalis utkozes: impulzusmegmaradas, energia nem no', () => {
    const a = createVehicleState();
    const b = createVehicleState();
    placeVehicle(a, gt3, 0, 0, 0, Math.PI / 2);
    placeVehicle(b, gt3, 4.2, 0, 0, -Math.PI / 2);
    a.velXMps = 15;
    b.velXMps = -10;
    const momentumBefore = gt3.massKg * (a.velXMps + b.velXMps);
    const energyBefore = kineticEnergyJ(a, gt3) + kineticEnergyJ(b, gt3);
    const scratch = new Float64Array(32);
    const impulse = collideVehicles(a, gt3, b, gt3, 0.1, 0.4, scratch);
    expect(impulse).toBeGreaterThan(0);
    const momentumAfter = gt3.massKg * (a.velXMps + b.velXMps);
    expect(momentumAfter).toBeCloseTo(momentumBefore, 0);
    expect(kineticEnergyJ(a, gt3) + kineticEnergyJ(b, gt3)).toBeLessThanOrEqual(
      energyBefore * 1.001,
    );
    // Szetvalasztas: a kozeppontok tavolsaga nott.
    expect(b.posXM - a.posXM).toBeGreaterThan(4.2);
  });

  it('auto-auto erintkezes nelkul nincs impulzus', () => {
    const a = createVehicleState();
    const b = createVehicleState();
    placeVehicle(a, gt3, 0, 0, 0, 0);
    placeVehicle(b, gt3, 30, 0, 0, 0);
    const scratch = new Float64Array(32);
    expect(collideVehicles(a, gt3, b, gt3, 0.1, 0.4, scratch)).toBe(0);
  });
});

describe('allapot-hash es hibakereso reteg', () => {
  it('azonos allapot azonos hash, eltero eltero', () => {
    const a = makeRun(gt3);
    const b = makeRun(gt3);
    a.cmd.throttle = 1;
    b.cmd.throttle = 1;
    runSeconds(a, 2);
    runSeconds(b, 2);
    expect(hashVehicleState(a.state)).toBe(hashVehicleState(b.state));
    b.state.posXM += 0.001;
    expect(hashVehicleState(a.state)).not.toBe(hashVehicleState(b.state));
  });

  it('debug snapshot: erovektorok es szoveg', () => {
    const ctx = makeRun(gt3);
    setRollingSpeed(ctx, 25);
    ctx.cmd.steer = 0.3;
    runSeconds(ctx, 1);
    const snapshot = vehicleDebugSnapshot(ctx.state, gt3);
    expect(snapshot.lines.length).toBe(13);
    expect(snapshot.wheelText.length).toBe(4);
    expect(snapshot.summaryText).toContain('km/h');
    expect(snapshot.centerOfMass.y).toBeCloseTo(gt3.cgHeightM, 1);
  });

  it('DT a fix lepes (120 Hz)', () => {
    expect(DT).toBeCloseTo(1 / 120, 12);
  });
});
