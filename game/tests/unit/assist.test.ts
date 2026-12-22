import { describe, expect, it } from 'vitest';
import { SIM_STEP_SEC } from '../../src/core/fixed-loop';
import { AbsAssist, TcAssist, drivenSlip } from '../../src/sim/assist/abs-tc';
import { EscAssist, referenceYawRateRadSec } from '../../src/sim/assist/esc';
import { AssistPipeline } from '../../src/sim/assist/index';
import { AutoGearAssist, BrakeAssist, SteerHelpAssist } from '../../src/sim/assist/steer-gear';
import {
  ASSIST_PRESETS,
  createAssistIntervention,
  createVehicleCommand,
  createVehicleSensors,
  defaultAssistSettings,
  type VehicleSensors,
  type WheelTuple,
} from '../../src/sim/assist/types';
import { createInputFrame } from '../../src/sim/input/types';

// W07 4.5, T-W07-05/06: segédek szintetikus kerék/yaw modelleken.
// A járműszintű kapuk (W07-G5) a W06 modellel mérendők; itt a
// szabályozók viselkedése bizonyított.
function sensors(patch: Partial<VehicleSensors> = {}): VehicleSensors {
  return { ...createVehicleSensors(), speedMps: 30, ...patch };
}

describe('ABS', () => {
  it('kikapcsolva és fék nélkül nem avatkozik', () => {
    const abs = new AbsAssist();
    const scale: WheelTuple = [0, 0, 0, 0];
    expect(abs.step('off', 1, sensors({ slipRatio: [-1, -1, -1, -1] }), SIM_STEP_SEC, scale)).toBe(
      false,
    );
    expect(scale).toEqual([1, 1, 1, 1]);
    expect(abs.step('high', 0, sensors({ slipRatio: [-1, -1, -1, -1] }), SIM_STEP_SEC, scale)).toBe(
      false,
    );
  });

  it('blokkoló keréken csökkenti a fékszorzót, kerekenként', () => {
    const abs = new AbsAssist();
    const scale: WheelTuple = [1, 1, 1, 1];
    const s = sensors({ slipRatio: [-0.9, -0.08, -0.08, -0.08] });
    let active = false;
    for (let i = 0; i < 30; i += 1) active = abs.step('high', 1, s, SIM_STEP_SEC, scale);
    expect(active).toBe(true);
    expect(scale[0]).toBeLessThan(0.3);
    expect(scale[1]).toBe(1);
    // Csúszás megszűntével visszaáll.
    s.slipRatio = [-0.05, -0.05, -0.05, -0.05];
    for (let i = 0; i < 60; i += 1) abs.step('high', 1, s, SIM_STEP_SEC, scale);
    expect(scale[0]).toBe(1);
  });

  it('szintetikus kerékmodellen az ABS az ablakban tartja a csúszást', () => {
    // Egyszerű modell: csúszás dinamika d(slip)/dt = -(féknyomaték - tapadás).
    // Fékparancs 1, ABS nélkül a kerék blokkol (slip -> -1).
    const run = (level: 'off' | 'high') => {
      const abs = new AbsAssist();
      const scale: WheelTuple = [1, 1, 1, 1];
      let slip = 0;
      let lockTime = 0;
      let brakeWork = 0;
      for (let tick = 0; tick < 360; tick += 1) {
        const s = sensors({ slipRatio: [slip, slip, slip, slip] });
        abs.step(level, 1, s, SIM_STEP_SEC, scale);
        const brakeTorque = (scale[0] as number) * 1.6;
        const gripTorque = Math.min(Math.abs(slip) * 6, 1.0) * (Math.abs(slip) > 0.35 ? 0.55 : 1);
        slip += -(brakeTorque - gripTorque) * 2.2 * SIM_STEP_SEC;
        slip = Math.max(-1, Math.min(0, slip));
        if (slip < -0.6) lockTime += SIM_STEP_SEC;
        brakeWork += gripTorque * SIM_STEP_SEC;
      }
      return { slip, lockTime, brakeWork };
    };
    const without = run('off');
    const withAbs = run('high');
    expect(without.lockTime).toBeGreaterThan(1);
    expect(withAbs.lockTime).toBeLessThan(0.15);
    // A fékezési munka (fékút-proxy) nem romlik 5%-nál jobban.
    expect(withAbs.brakeWork).toBeGreaterThan(without.brakeWork * 0.95);
  });
});

describe('TC', () => {
  it('kipörgésnél visszaveszi a gázt, integráló nem telítődik', () => {
    const tc = new TcAssist();
    const s = sensors({ slipRatio: [0, 0, 0.6, 0.6], drivenAxle: 'rear' });
    let scale = 1;
    for (let i = 0; i < 240; i += 1) scale = tc.step('high', 1, s, SIM_STEP_SEC);
    expect(scale).toBeLessThan(0.2);
    expect(tc.integralValue).toBeLessThanOrEqual(1);
    // Tapadás visszatér: a gázszorzó azonnal 1, integráló lecseng.
    s.slipRatio = [0, 0, 0.05, 0.05];
    expect(tc.step('high', 1, s, SIM_STEP_SEC)).toBe(1);
    for (let i = 0; i < 240; i += 1) tc.step('high', 1, s, SIM_STEP_SEC);
    expect(tc.integralValue).toBe(0);
  });

  it('kikapcsolva/gáz nélkül átlátszó; drivenSlip hajtott tengelyt néz', () => {
    const tc = new TcAssist();
    expect(tc.step('off', 1, sensors({ slipRatio: [0, 0, 1, 1] }), SIM_STEP_SEC)).toBe(1);
    expect(drivenSlip(sensors({ slipRatio: [0.9, 0.1, 0.2, 0.3], drivenAxle: 'front' }))).toBe(0.9);
    expect(drivenSlip(sensors({ slipRatio: [0.9, 0.1, 0.2, 0.3], drivenAxle: 'rear' }))).toBe(0.3);
    expect(drivenSlip(sensors({ slipRatio: [0.9, 0.1, 0.2, 0.3], drivenAxle: 'all' }))).toBe(0.9);
  });
});

describe('ESC', () => {
  it('referencia-modell: egyenesben 0, kanyarban képlet szerint, tapadás-korláttal', () => {
    expect(referenceYawRateRadSec(sensors({ roadWheelAngleRad: 0 }))).toBe(0);
    const s = sensors({ speedMps: 33.33, roadWheelAngleRad: 0.05 });
    const expected = (33.33 * 0.05) / (2.7 + 0.0015 * 33.33 * 33.33);
    expect(referenceYawRateRadSec(s)).toBeCloseTo(expected, 10);
    const extreme = sensors({ speedMps: 10, roadWheelAngleRad: 0.6, frictionMu: 1.0 });
    expect(referenceYawRateRadSec(extreme)).toBeCloseTo((1.0 * 9.81) / 10, 10);
  });

  it('túlkormányzottságnál külső első kerék fékez + gázelvétel', () => {
    const esc = new EscAssist();
    const brakeAdd: WheelTuple = [0, 0, 0, 0];
    const out = { active: false, throttleScale: 1 };
    // Bal kanyar (roadWheel > 0), yaw-többlet balra.
    const s = sensors({
      speedMps: 33.33,
      roadWheelAngleRad: 0.05,
      yawRateRadSec:
        referenceYawRateRadSec(sensors({ speedMps: 33.33, roadWheelAngleRad: 0.05 })) + 0.35,
    });
    esc.step('high', s, brakeAdd, out);
    expect(out.active).toBe(true);
    expect(brakeAdd[1]).toBeGreaterThan(0); // jobb első = külső
    expect(brakeAdd[0]).toBe(0);
    expect(out.throttleScale).toBeLessThan(1);
    // Kikapcsolva nincs beavatkozás.
    esc.step('off', s, brakeAdd, out);
    expect(out.active).toBe(false);
    expect(brakeAdd).toEqual([0, 0, 0, 0]);
  });

  it('szintetikus yaw-modellen magas szinten >=30%-kal kisebb túllövés', () => {
    // Elsőrendű yaw-modell zavarral: kormánylépcső + hátsó tapadásvesztés.
    const run = (level: 'off' | 'high') => {
      const esc = new EscAssist();
      const brakeAdd: WheelTuple = [0, 0, 0, 0];
      const out = { active: false, throttleScale: 1 };
      const speed = 33.33;
      const roadWheel = 0.05;
      let yaw = 0;
      let peak = 0;
      const reference = referenceYawRateRadSec(
        sensors({ speedMps: speed, roadWheelAngleRad: roadWheel }),
      );
      for (let tick = 0; tick < 360; tick += 1) {
        const s = sensors({
          speedMps: speed,
          roadWheelAngleRad: roadWheel,
          yawRateRadSec: yaw,
        });
        esc.step(level, s, brakeAdd, out);
        const disturbance = tick >= 60 && tick < 150 ? 0.55 : 0;
        const escMoment = -Math.sign(yaw - reference) * (brakeAdd[1] as number) * 1.4;
        const dyaw = (reference - yaw) * 3.2 + disturbance + escMoment;
        yaw += dyaw * SIM_STEP_SEC;
        peak = Math.max(peak, yaw - reference);
      }
      return peak;
    };
    const without = run('off');
    const withEsc = run('high');
    expect(withEsc).toBeLessThan(without * 0.7);
  });
});

describe('kormánysegéd, automata váltó, fékezési segéd', () => {
  it('ellenkormány csak 2-es szinten és nagy úszási szögnél', () => {
    const help = new SteerHelpAssist();
    expect(help.counterSteerDelta(1, sensors({ bodySlipRad: 0.3 }))).toBe(0);
    expect(help.counterSteerDelta(2, sensors({ bodySlipRad: 0.03 }))).toBe(0);
    const delta = help.counterSteerDelta(2, sensors({ bodySlipRad: 0.3 }));
    expect(delta).toBeGreaterThan(0);
    expect(delta).toBeLessThanOrEqual(0.35);
    expect(help.counterSteerDelta(2, sensors({ bodySlipRad: -0.3 }))).toBeLessThan(0);
  });

  it('automata váltó hiszterézissel, állandó fordulaton nem vadászik', () => {
    const gear = new AutoGearAssist();
    const s = sensors({ engineRpm: 5000, gear: 3, speedMps: 30 });
    let shifts = 0;
    for (let i = 0; i < 600; i += 1) {
      if (gear.step(true, 0.6, 0, s, SIM_STEP_SEC) !== 0) shifts += 1;
    }
    expect(shifts).toBe(0);
    s.engineRpm = 7400;
    expect(gear.step(true, 0.9, 0, s, SIM_STEP_SEC)).toBe(1);
    // Azonnali visszaváltás tiltva a minimális váltásköz miatt.
    s.engineRpm = 2000;
    s.gear = 4;
    expect(gear.step(true, 0, 0.8, s, SIM_STEP_SEC)).toBe(0);
    let downshift = 0;
    for (let i = 0; i < 120; i += 1) {
      const result = gear.step(true, 0, 0.8, s, SIM_STEP_SEC);
      if (result !== 0) downshift = result;
    }
    expect(downshift).toBe(-1);
    expect(gear.step(false, 1, 0, sensors({ engineRpm: 8000 }), SIM_STEP_SEC)).toBe(0);
  });

  it('fékezési segéd alapból ki; pánikfékezésnél emel', () => {
    const assist = new BrakeAssist();
    expect(assist.step(false, 0.8, SIM_STEP_SEC)).toBe(0.8);
    const enabled = new BrakeAssist();
    enabled.step(true, 0, SIM_STEP_SEC);
    expect(enabled.step(true, 0.8, SIM_STEP_SEC)).toBe(1);
    const gentle = new BrakeAssist();
    let value = 0;
    for (let i = 0; i < 60; i += 1) value = gentle.step(true, i / 60, SIM_STEP_SEC);
    expect(value).toBeLessThan(1);
  });
});

describe('AssistPipeline és csomagok', () => {
  it('csomagok és eszközfüggő alapértelmezés (W07 4.5)', () => {
    expect(defaultAssistSettings('keyboard')).toEqual(ASSIST_PRESETS.normal);
    expect(defaultAssistSettings('touch')).toEqual(ASSIST_PRESETS.easy);
    const wheel = defaultAssistSettings('wheel');
    expect(wheel.abs).toBe('low');
    expect(wheel.tc).toBe('off');
    expect(wheel.esc).toBe('off');
  });

  it('rajtzár: gáz átmegy, hajtónyomaték-szorzó 0', () => {
    const pipeline = new AssistPipeline();
    const frame = createInputFrame();
    frame.throttle = 1;
    frame.driveEnabled = false;
    const out = createVehicleCommand();
    const intervention = createAssistIntervention();
    pipeline.apply(frame, ASSIST_PRESETS.pro, sensors(), SIM_STEP_SEC, out, intervention);
    expect(out.throttle).toBe(1);
    expect(out.driveTorqueScale).toBe(0);
    frame.driveEnabled = true;
    pipeline.apply(frame, ASSIST_PRESETS.pro, sensors(), SIM_STEP_SEC, out, intervention);
    expect(out.driveTorqueScale).toBe(1);
  });

  it('segédek nélkül a parancs változatlan (W06 arany-referencia védelme)', () => {
    const pipeline = new AssistPipeline();
    const frame = createInputFrame();
    frame.steer = 0.4;
    frame.throttle = 0.7;
    frame.brake = 0.2;
    frame.handbrake = 0.5;
    frame.gearRequest = 1;
    const out = createVehicleCommand();
    const intervention = createAssistIntervention();
    pipeline.apply(
      frame,
      ASSIST_PRESETS.pro,
      sensors({ slipRatio: [-1, -1, 1, 1], yawRateRadSec: 2, bodySlipRad: 0.5 }),
      SIM_STEP_SEC,
      out,
      intervention,
    );
    expect(out.steer).toBe(0.4);
    expect(out.throttle).toBe(0.7);
    expect(out.brake).toBe(0.2);
    expect(out.brakeScalePerWheel).toEqual([1, 1, 1, 1]);
    expect(out.brakeAddPerWheel).toEqual([0, 0, 0, 0]);
    expect(intervention.throttleCut01).toBe(0);
  });

  it('beavatkozás-jelzés: ABS+TC aktív állapotban látszik', () => {
    const pipeline = new AssistPipeline();
    const frame = createInputFrame();
    frame.throttle = 1;
    frame.brake = 1;
    const out = createVehicleCommand();
    const intervention = createAssistIntervention();
    const s = sensors({ slipRatio: [-0.9, -0.9, 0.8, 0.8] });
    for (let i = 0; i < 30; i += 1) {
      pipeline.apply(frame, ASSIST_PRESETS.easy, s, SIM_STEP_SEC, out, intervention);
    }
    expect(intervention.absActive).toBe(true);
    expect(intervention.throttleCut01).toBeGreaterThan(0);
    expect(out.throttle).toBeLessThan(1);
  });
});
