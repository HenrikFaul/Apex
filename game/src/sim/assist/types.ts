/**
 * Segédréteg típusai (W07 4.5). A segédek külön, kikapcsolható rétegben
 * ülnek a vezetői parancs és a fizika között; nem adnak rejtett tapadást
 * és nem módosítják a fizikai paramétereket. Csak azt látják, amit egy
 * valós jármű szenzora is adna (kerékfordulatból számolt csúszás,
 * yaw-ráta, kormányszög, gyorsulások) — tapadási „titkot" nem olvasnak.
 */

import type { DeviceKind, DriverCommand } from '../input/types';

/** Kerékindexek: bal első, jobb első, bal hátsó, jobb hátsó. */
export const WHEEL_FL = 0;
export const WHEEL_FR = 1;
export const WHEEL_RL = 2;
export const WHEEL_RR = 3;

export type WheelTuple = [number, number, number, number];

export interface VehicleSensors {
  speedMps: number;
  /** Mért yaw-ráta, rad/s (+ = balra fordulás, jobbkezes Y-fel rendszer). */
  yawRateRadSec: number;
  /** Útkerék-kormányszög, rad (+ = balra). A parancs steer előjele fordított. */
  roadWheelAngleRad: number;
  /**
   * Relaxált csúszási arány kerekenként: negatív = fékezéses csúszás
   * (-1 = blokkolt kerék), pozitív = kipörgés.
   */
  slipRatio: WheelTuple;
  /** Karosszéria úszási szöge, rad. */
  bodySlipRad: number;
  engineRpm: number;
  gear: number;
  maxGear: number;
  drivenAxle: 'front' | 'rear' | 'all';
  wheelbaseM: number;
  /** Alulkormányzottsági gradiens K a referencia-modellhez, s^2/m. */
  understeerGradient: number;
  /** Becsült súrlódási együttható a referencia-yaw korlátozásához. */
  frictionMu: number;
}

export function createVehicleSensors(): VehicleSensors {
  return {
    speedMps: 0,
    yawRateRadSec: 0,
    roadWheelAngleRad: 0,
    slipRatio: [0, 0, 0, 0],
    bodySlipRad: 0,
    engineRpm: 0,
    gear: 1,
    maxGear: 6,
    drivenAxle: 'rear',
    wheelbaseM: 2.7,
    understeerGradient: 0.0015,
    frictionMu: 1.4,
  };
}

/** A segédek kimenete: járműparancs a fizikának (W06 interfész). */
export interface VehicleCommand {
  steer: number;
  throttle: number;
  brake: number;
  handbrake: number;
  gearRequest: -1 | 0 | 1;
  drs: boolean;
  /** Kerekenkénti fékezőnyomaték-szorzó [0, 1] (ABS/ESC beavatkozás). */
  brakeScalePerWheel: WheelTuple;
  /** Kerekenkénti hozzáadott fékparancs [0, 1] (ESC impulzus). */
  brakeAddPerWheel: WheelTuple;
  /** Hajtónyomaték-szorzó: rajtzár alatt 0, egyébként 1. */
  driveTorqueScale: number;
}

export function createVehicleCommand(): VehicleCommand {
  return {
    steer: 0,
    throttle: 0,
    brake: 0,
    handbrake: 0,
    gearRequest: 0,
    drs: false,
    brakeScalePerWheel: [1, 1, 1, 1],
    brakeAddPerWheel: [0, 0, 0, 0],
    driveTorqueScale: 1,
  };
}

export type AssistLevel = 'off' | 'low' | 'high';

export interface AssistSettings {
  abs: AssistLevel;
  tc: AssistLevel;
  esc: AssistLevel;
  /** Kormánysegéd szint (billentyű): 0 ki, 1 tartomány, 2 + ellenkormány. */
  steerHelp: 0 | 1 | 2;
  autoGear: boolean;
  /** Fékezési segéd: alapból ki (W07 4.5). */
  brakeAssist: boolean;
}

/** Beavatkozás-jelzés telemetriára és HUD-ra (W17). */
export interface AssistIntervention {
  absActive: boolean;
  /** Gázvisszavétel aránya [0, 1] (TC + ESC). */
  throttleCut01: number;
  escActive: boolean;
  /** Kormánysegéd által hozzáadott parancs-eltérés. */
  steerHelpDelta: number;
  autoGearShift: -1 | 0 | 1;
}

export function createAssistIntervention(): AssistIntervention {
  return {
    absActive: false,
    throttleCut01: 0,
    escActive: false,
    steerHelpDelta: 0,
    autoGearShift: 0,
  };
}

export type AssistPresetId = 'easy' | 'normal' | 'pro';

/** Előre beállított csomagok: „Könnyű", „Normál", „Profi" (W07 4.5). */
export const ASSIST_PRESETS: Readonly<Record<AssistPresetId, AssistSettings>> = {
  easy: { abs: 'high', tc: 'high', esc: 'high', steerHelp: 2, autoGear: true, brakeAssist: true },
  normal: {
    abs: 'low',
    tc: 'low',
    esc: 'low',
    steerHelp: 1,
    autoGear: true,
    brakeAssist: false,
  },
  pro: { abs: 'off', tc: 'off', esc: 'off', steerHelp: 0, autoGear: false, brakeAssist: false },
};

/**
 * Eszközfüggő alapértelmezés (W07 4.5): billentyű Normál; kormány
 * Profi, de blokkolásgátló alacsonyon; kontroller Normál; érintő Könnyű.
 */
export function defaultAssistSettings(device: DeviceKind): AssistSettings {
  switch (device) {
    case 'keyboard':
      return { ...ASSIST_PRESETS.normal };
    case 'gamepad':
      return { ...ASSIST_PRESETS.normal };
    case 'wheel':
      return { ...ASSIST_PRESETS.pro, abs: 'low' };
    case 'touch':
      return { ...ASSIST_PRESETS.easy };
  }
}

/** Egy segéd interfésze (W07 12.1 vázlata alapján). */
export interface Assist {
  readonly id: 'abs' | 'tc' | 'esc' | 'steerHelp' | 'autoGear';
  reset(): void;
}

export type { DriverCommand };
