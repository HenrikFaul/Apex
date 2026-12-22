/**
 * Futam-harness fej nélkül (W09 4.5, T-W09-11): versenybíró + AI-vezetők
 * + W07 segédréteg + W06 járműfizika + autó–autó ütközés, fix 120 Hz-es
 * lépésben. A megjelenítés FPS-e (30/60/144) a FixedLoopon át csak a
 * lépések ütemezését változtatja, az eredményt nem (QG-SIM-01).
 *
 * Lépéssorrend tickenként: AI/szkriptelt parancs -> InputFrame a bíró
 * driveEnabled jelével -> segédréteg -> járműparancs -> fizika ->
 * ütközések -> vetítés -> bíró megfigyeléssel. A segédréteg kerekenkénti
 * fékskáláját és driveTorqueScale értékét átmeneti adapter képezi le a
 * W06 parancsára (a fizikai mag még nem fogad kerekenkénti féket);
 * ez minden autóra egyformán vonatkozik, játékosra és AI-ra is.
 */

import { FixedLoop, SIM_STEP_SEC } from '../../core/fixed-loop';
import { hashNumbers, hashToHex } from '../../core/hash';
import { AssistPipeline } from '../assist/index';
import {
  createAssistIntervention,
  createVehicleCommand as createAssistCommand,
  createVehicleSensors,
  type AssistSettings,
} from '../assist/types';
import { AiDriver, type AiSelfState, type NearbyCar } from '../ai/driver';
import { skillFromLevel } from '../ai/params';
import { buildSpeedProfile, envelopeFromVehicle, type SpeedProfile } from '../ai/speed-profile';
import { createDriverCommand, createInputFrame } from '../input/types';
import type { TrackQuery } from '../track/query';
import { collideVehicles } from '../vehicle/collision';
import { TrackGround } from '../vehicle/ground';
import { defaultSurfaceTable } from '../vehicle/params';
import {
  createVehicleState,
  forwardVector,
  hashVehicleState,
  headingRad,
  placeVehicle,
} from '../vehicle/state';
import { blankCommand, VehicleEvent } from '../vehicle/types';
import type { VehicleCommand, VehicleParams } from '../vehicle/types';
import { stepVehicle } from '../vehicle/vehicle-step';
import { RaceDirector } from './director';
import {
  debugSnapshot,
  setRollingSpeed,
  aiContext,
  trackStuckEpisodes,
  wheelsOffTrack,
} from './harness-helpers';
import type {
  DebugSnapshotEntry,
  HarnessEntry,
  RaceEntryConfig,
  RaceHarnessConfig,
  RaceHarnessResult,
} from './harness-types';

export type { RaceEntryConfig, RaceHarnessConfig, RaceHarnessResult } from './harness-types';
import { RULES_PACKS } from './rules';
import type { RaceConfig } from './types';

/**
 * AI segédcsomag: mint a kormányos játékosé (W07: Profi + ABS alacsony).
 * Az ESC azért ki, mert a W06 parancs még nem fogad kerekenkénti féket:
 * az adapter átlagolása a yaw-nyomatékot sima fékezéssé alakítaná, ami
 * alulkormányzottá teszi az autót. Amikor a fizika kerekenkénti féket
 * kap, az ESC alacsony szinten visszakapcsolható.
 */
const AI_ASSIST: AssistSettings = {
  abs: 'low',
  tc: 'low',
  esc: 'off',
  steerHelp: 0,
  autoGear: true,
  brakeAssist: false,
};

export class RaceHarness {
  private readonly query: TrackQuery;
  private readonly config: RaceHarnessConfig;
  private readonly director: RaceDirector;
  private readonly entries: HarnessEntry[] = [];
  private readonly profiles = new Map<string, SpeedProfile>();
  private readonly ground: TrackGround;
  private readonly surfaces = defaultSurfaceTable();
  private readonly scratch = new Float64Array(64);
  private contacts = 0;
  private contactImpulseNs = 0;
  private wallHits = 0;
  private stuckEpisodes = 0;
  private readonly contactCooldown = new Map<string, number>();
  private readonly contactLog: Array<{
    tick: number;
    sM: number;
    carA: number;
    carB: number;
    impulseNs: number;
  }> = [];

  constructor(query: TrackQuery, config: RaceHarnessConfig) {
    this.query = query;
    this.config = config;
    const raceConfig: RaceConfig = {
      laps: config.laps,
      seed: config.seed,
      rules: config.rules ?? RULES_PACKS.normal,
      gridOrder: config.entries.map((entry) => entry.carId),
    };
    this.director = new RaceDirector(query, raceConfig);
    this.ground = new TrackGround(query);
    config.entries.forEach((entryConfig, index) => this.addEntry(entryConfig, index));
    this.director.notifyGridReady();
    this.director.notifyRenderReady();
  }

  private profileFor(params: VehicleParams): SpeedProfile {
    let profile = this.profiles.get(params.id);
    if (!profile) {
      profile = buildSpeedProfile(
        this.query.baked,
        envelopeFromVehicle(params, this.config.calibrationOverride),
      );
      this.profiles.set(params.id, profile);
    }
    return profile;
  }

  private addEntry(entryConfig: RaceEntryConfig, index: number): void {
    const slot = this.query.track.grid[index] ?? { sM: 0, lateralM: 0, headingOffsetDeg: 0 };
    const sM = entryConfig.startSM ?? slot.sM;
    const lateralM = entryConfig.startLateralM ?? slot.lateralM;
    const state = createVehicleState();
    const pos = { x: 0, y: 0, z: 0 };
    const ahead = { x: 0, y: 0, z: 0 };
    this.query.positionAt(sM, lateralM, pos);
    this.query.positionAt(sM + 10, lateralM, ahead);
    const heading =
      Math.atan2(ahead.x - pos.x, -(ahead.z - pos.z)) +
      ((slot.headingOffsetDeg ?? 0) * Math.PI) / 180;
    placeVehicle(state, entryConfig.params, pos.x, pos.y, pos.z, heading);
    state.trackHintSM = sM;
    if ((entryConfig.startSpeedMps ?? 0) > 0) {
      setRollingSpeed(state, entryConfig.params, entryConfig.startSpeedMps as number);
    }
    this.director.registerGridPosition(entryConfig.carId, pos.x, pos.z);
    const driver = entryConfig.scripted
      ? null
      : new AiDriver(
          this.query,
          this.profileFor(entryConfig.params),
          entryConfig.skill ?? skillFromLevel(0.97),
          this.config.seed,
          entryConfig.carId,
          entryConfig.aiParams,
        );
    this.entries.push({
      envelope: envelopeFromVehicle(entryConfig.params, this.config.calibrationOverride),
      config: entryConfig,
      state,
      driver,
      assist: new AssistPipeline(),
      sensors: createVehicleSensors(),
      projection: { sM, lateralM, sampleIndex: 0, heightAboveM: 0 },
      prevSM: sM,
      progressSpeedMps: 0,
      slowTimerSec: 0,
      lastSteer: 0,
      lastThrottle: 0,
      lastBrake: 0,
      stuckCounted: false,
    });
  }

  run(): RaceHarnessResult {
    const maxSimSec = this.config.maxSimSec ?? 1800;
    const fps = this.config.renderFps ?? 60;
    this.director.tryStartLights();
    const loop = new FixedLoop({ onStep: (tick) => this.step(tick) });
    while (this.director.phase !== 'Finished' && loop.simTimeSec < maxSimSec) {
      loop.advance(1 / fps);
    }
    return this.result(loop);
  }

  private step(tick: number): void {
    // Célba érés után a képkocka hátralévő lépései nem futnak: az
    // állapot-hash így FPS-független (QG-SIM-01).
    if (this.director.phase === 'Finished') return;
    const dt = SIM_STEP_SEC;
    for (const entry of this.entries) this.driveEntry(entry, tick, dt);
    this.collideEntries(tick);
    const observations = this.entries.map((entry) => this.observe(entry, dt));
    this.director.step(tick, dt, observations);
    this.handleResets();
    this.trackStuck(dt);
    this.config.onTick?.(tick, this);
  }

  private driveEntry(entry: HarnessEntry, tick: number, dt: number): void {
    const self = this.selfState(entry);
    const command = createDriverCommand();
    if (entry.driver) {
      entry.driver.step(self, this.nearby(entry), aiContext(this.director, entry), dt, command);
    } else {
      entry.config.scripted?.(tick, self, command);
    }
    const frame = createInputFrame();
    frame.tick = tick;
    frame.steer = command.steer;
    frame.throttle = command.throttle;
    frame.brake = command.brake;
    frame.handbrake = command.handbrake;
    frame.gearRequest = command.gearRequest;
    frame.drs = command.drs;
    frame.driveEnabled = this.director.driveEnabled;
    this.fillSensors(entry);
    const assistOut = createAssistCommand();
    entry.assist.apply(frame, AI_ASSIST, entry.sensors, dt, assistOut, createAssistIntervention());
    const physCmd: VehicleCommand = blankCommand();
    physCmd.steer = assistOut.steer;
    physCmd.throttle = assistOut.throttle * assistOut.driveTorqueScale;
    const brakeScale = assistOut.brakeScalePerWheel.reduce((a, b) => a + b, 0) / 4;
    const brakeAdd = assistOut.brakeAddPerWheel.reduce((a, b) => a + b, 0) / 4;
    physCmd.brake = Math.min(1, Math.max(0, assistOut.brake * brakeScale + brakeAdd));
    physCmd.handbrake = assistOut.handbrake;
    physCmd.gearRequest = assistOut.gearRequest;
    physCmd.drs = assistOut.drs;
    physCmd.autoShift = true;
    entry.lastSteer = physCmd.steer;
    entry.lastThrottle = physCmd.throttle;
    entry.lastBrake = physCmd.brake;
    stepVehicle(entry.state, entry.config.params, physCmd, this.ground, this.surfaces, dt);
    if ((entry.state.events & VehicleEvent.WallHit) !== 0) this.wallHits += 1;
  }

  private selfState(entry: HarnessEntry): AiSelfState {
    const state = entry.state;
    const p = entry.config.params;
    forwardVector(state, this.scratch);
    const speed = Math.max(1, state.speedMps);
    const cosSlip =
      ((this.scratch[0] as number) * state.velXMps + (this.scratch[2] as number) * state.velZMps) /
      speed;
    const cross =
      (this.scratch[0] as number) * state.velZMps - (this.scratch[2] as number) * state.velXMps;
    return {
      sM: entry.projection.sM,
      lateralM: entry.projection.lateralM,
      posXM: state.posXM,
      posZM: state.posZM,
      headingRad: headingRad(state, this.scratch),
      speedMps: state.speedMps,
      forwardSpeedMps: state.forwardSpeedMps,
      bodySlipRad: state.speedMps > 2 ? Math.atan2(-cross / speed, cosSlip) : 0,
      yawRateRadPs: state.yawRateRadPs,
      maxLateralAccelMps2: entry.envelope.lateralAccelMps2(state.speedMps),
      gear: state.gear,
      wheelbaseM: p.wheelbaseM,
      maxSteerAngleRad: p.steering.maxSteerAngleRad,
      carWidthM: p.collisionHalfWidthM * 2,
      carLengthM: p.collisionHalfLengthM * 2,
      offTrack: wheelsOffTrack(state) >= 3,
    };
  }

  private nearby(entry: HarnessEntry): NearbyCar[] {
    const result: NearbyCar[] = [];
    for (const other of this.entries) {
      if (other === entry) continue;
      const ds = this.query.distanceAhead(entry.projection.sM, other.projection.sM);
      const signed = ds > this.query.lengthM / 2 ? ds - this.query.lengthM : ds;
      if (Math.abs(signed) > 90) continue;
      result.push({
        carId: other.config.carId,
        sM: other.projection.sM,
        lateralM: other.projection.lateralM,
        speedMps: other.state.forwardSpeedMps,
        widthM: other.config.params.collisionHalfWidthM * 2,
        lengthM: other.config.params.collisionHalfLengthM * 2,
      });
    }
    return result;
  }

  private fillSensors(entry: HarnessEntry): void {
    const state = entry.state;
    const p = entry.config.params;
    const sensors = entry.sensors;
    sensors.speedMps = state.speedMps;
    sensors.yawRateRadSec = -state.yawRateRadPs; // segéd: + = balra
    sensors.roadWheelAngleRad = -state.steerAngleRad;
    sensors.slipRatio = [
      state.wheels[0].slipRatio,
      state.wheels[1].slipRatio,
      state.wheels[2].slipRatio,
      state.wheels[3].slipRatio,
    ];
    sensors.bodySlipRad = this.selfState(entry).bodySlipRad;
    sensors.engineRpm = state.engineRpm;
    sensors.gear = Math.max(1, state.gear);
    sensors.maxGear = p.drivetrain.gearRatios.length;
    sensors.drivenAxle = p.drivetrain.drivenAxle === 'awd' ? 'all' : p.drivetrain.drivenAxle;
    sensors.wheelbaseM = p.wheelbaseM;
    sensors.frictionMu = p.tire.mu0;
  }

  private collideEntries(tick: number): void {
    for (let i = 0; i < this.entries.length; i++) {
      for (let j = i + 1; j < this.entries.length; j++) {
        const a = this.entries[i] as HarnessEntry;
        const b = this.entries[j] as HarnessEntry;
        if (a.config.ghost || b.config.ghost) continue;
        if (this.director.carState(a.config.carId).ghost) continue;
        if (this.director.carState(b.config.carId).ghost) continue;
        const dx = a.state.posXM - b.state.posXM;
        const dz = a.state.posZM - b.state.posZM;
        if (dx * dx + dz * dz > 64) continue;
        const impulse = collideVehicles(
          a.state,
          a.config.params,
          b.state,
          b.config.params,
          0.1,
          0.4,
          this.scratch,
        );
        if (impulse > 20) {
          this.contactImpulseNs += impulse;
          const key = `${a.config.carId}-${b.config.carId}`;
          if (tick - (this.contactCooldown.get(key) ?? -1000) > 60) {
            this.contacts += 1;
            this.contactCooldown.set(key, tick);
            if (this.contactLog.length < 500) {
              this.contactLog.push({
                tick,
                sM: a.projection.sM,
                carA: a.config.carId,
                carB: b.config.carId,
                impulseNs: impulse,
              });
            }
          }
        }
      }
    }
  }

  private observe(entry: HarnessEntry, dt: number) {
    const state = entry.state;
    const pos = { x: state.posXM, y: state.posYM, z: state.posZM };
    this.query.project(pos, entry.projection.sM, entry.projection);
    let ds = this.query.distanceAhead(entry.prevSM, entry.projection.sM);
    if (ds > this.query.lengthM / 2) ds -= this.query.lengthM;
    entry.progressSpeedMps = ds / dt;
    entry.prevSM = entry.projection.sM;
    return {
      carId: entry.config.carId,
      sM: entry.projection.sM,
      lateralM: entry.projection.lateralM,
      speedMps: state.speedMps,
      progressSpeedMps: entry.progressSpeedMps,
      posXM: state.posXM,
      posZM: state.posZM,
      wheelsOffTrack: wheelsOffTrack(state),
    };
  }

  private handleResets(): void {
    for (const entry of this.entries) {
      if (!entry.driver?.debug.resetRequested) continue;
      entry.driver.debug.resetRequested = false;
      const reset = this.director.requestReset(entry.config.carId);
      const profile = this.profileFor(entry.config.params);
      const lateralM = profile.offsetAt(reset.sM);
      const pos = { x: 0, y: 0, z: 0 };
      const ahead = { x: 0, y: 0, z: 0 };
      this.query.positionAt(reset.sM, lateralM, pos);
      this.query.positionAt(reset.sM + 10, lateralM, ahead);
      const heading = Math.atan2(ahead.x - pos.x, -(ahead.z - pos.z));
      placeVehicle(entry.state, entry.config.params, pos.x, pos.y, pos.z, heading);
      entry.state.trackHintSM = reset.sM;
      entry.projection.sM = reset.sM;
      entry.projection.lateralM = lateralM;
      entry.prevSM = reset.sM;
    }
  }

  private trackStuck(dt: number): void {
    if (this.director.raceTimeSec < 15) return;
    this.stuckEpisodes += trackStuckEpisodes(this.entries, this.director, dt);
  }

  /** Hibakereső pillanatkép autónként (W09 4.5 rétegek adatforrása). */
  debugSnapshot(): DebugSnapshotEntry[] {
    return debugSnapshot(this.entries, this.scratch);
  }

  get raceDirector(): RaceDirector {
    return this.director;
  }

  private result(loop: FixedLoop): RaceHarnessResult {
    const lapTimes = new Map<number, number[]>();
    for (const event of this.director.log) {
      if (event.type === 'LapCompleted' && event.valid) {
        const list = lapTimes.get(event.carId) ?? [];
        list.push(event.valueSec);
        lapTimes.set(event.carId, list);
      }
    }
    const stateValues: number[] = [];
    for (const entry of this.entries) stateValues.push(hashVehicleState(entry.state));
    return {
      director: this.director,
      finishedAll: this.director.phase === 'Finished',
      simTimeSec: loop.simTimeSec,
      ticks: loop.tick,
      contacts: this.contacts,
      contactImpulseNs: this.contactImpulseNs,
      wallHits: this.wallHits,
      resets: this.entries.reduce(
        (sum, entry) => sum + this.director.carState(entry.config.carId).resetCount,
        0,
      ),
      stuckEpisodes: this.stuckEpisodes,
      logHash: this.director.logHash(),
      stateHash: hashToHex(hashNumbers(stateValues)),
      lapTimesSec: lapTimes,
      contactLog: this.contactLog,
      profiles: this.profiles,
    };
  }
}
