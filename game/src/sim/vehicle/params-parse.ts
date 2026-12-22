/**
 * Jarmu- es gumiparameter JSON-betoltese (W06 4.2). A sema:
 * schemas/car.schema.json, schemas/tire.schema.json; a szarmaztatott
 * ellenorzeseket a params.ts setupSheet/validator vegzi, a betoltes
 * vegen assertValidVehicleParams fut.
 */

import { ApexError, ErrorCode } from '../../core/result';
import type { TireParams } from '../tire/tire-model';
import { assertValidVehicleParams } from './params';
import type { VehicleParams } from './types';

type JsonRecord = Record<string, unknown>;

function record(value: unknown, path: string): JsonRecord {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new ApexError({
      code: ErrorCode.ConfigInvalid,
      category: 'config',
      message: `Jarmuparameter: objektum varhato itt: ${path}`,
    });
  }
  return value as JsonRecord;
}

function num(obj: JsonRecord, key: string, path: string): number {
  const value = obj[key];
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new ApexError({
      code: ErrorCode.ConfigInvalid,
      category: 'config',
      message: `Jarmuparameter: veges szam varhato: ${path}.${key}`,
    });
  }
  return value;
}

function str(obj: JsonRecord, key: string, path: string): string {
  const value = obj[key];
  if (typeof value !== 'string' || value.length === 0) {
    throw new ApexError({
      code: ErrorCode.ConfigInvalid,
      category: 'config',
      message: `Jarmuparameter: nem ures szoveg varhato: ${path}.${key}`,
    });
  }
  return value;
}

/** Gumiparameter JSON-bol (data/tires/<keverek>.json). */
export function parseTireParams(json: unknown): TireParams {
  const o = record(json, 'tire');
  return {
    id: str(o, 'id', 'tire'),
    mu0: num(o, 'mu0', 'tire'),
    muLongFactor: num(o, 'muLongFactor', 'tire'),
    muLatFactor: num(o, 'muLatFactor', 'tire'),
    loadSensitivity: num(o, 'loadSensitivity', 'tire'),
    nominalLoadN: num(o, 'nominalLoadN', 'tire'),
    slipRatioPeak: num(o, 'slipRatioPeak', 'tire'),
    slipAnglePeakRad: num(o, 'slipAnglePeakRad', 'tire'),
    shapeB: num(o, 'shapeB', 'tire'),
    shapeC: num(o, 'shapeC', 'tire'),
    shapeE: num(o, 'shapeE', 'tire'),
    relaxationLongM: num(o, 'relaxationLongM', 'tire'),
    relaxationLatM: num(o, 'relaxationLatM', 'tire'),
    sourceNote: str(o, 'sourceNote', 'tire'),
  };
}

function parseSuspension(susp: JsonRecord): VehicleParams['suspension'] {
  return {
    springFrontNpm: num(susp, 'springFrontNpm', 'car.suspension'),
    springRearNpm: num(susp, 'springRearNpm', 'car.suspension'),
    damperBumpFrontNsPm: num(susp, 'damperBumpFrontNsPm', 'car.suspension'),
    damperReboundFrontNsPm: num(susp, 'damperReboundFrontNsPm', 'car.suspension'),
    damperBumpRearNsPm: num(susp, 'damperBumpRearNsPm', 'car.suspension'),
    damperReboundRearNsPm: num(susp, 'damperReboundRearNsPm', 'car.suspension'),
    travelFrontM: num(susp, 'travelFrontM', 'car.suspension'),
    travelRearM: num(susp, 'travelRearM', 'car.suspension'),
    antiRollFrontNpm: num(susp, 'antiRollFrontNpm', 'car.suspension'),
    antiRollRearNpm: num(susp, 'antiRollRearNpm', 'car.suspension'),
    restLengthFrontM: num(susp, 'restLengthFrontM', 'car.suspension'),
    restLengthRearM: num(susp, 'restLengthRearM', 'car.suspension'),
    mountAboveCgM: num(susp, 'mountAboveCgM', 'car.suspension'),
    bumpStopRateNpm: num(susp, 'bumpStopRateNpm', 'car.suspension'),
  };
}

function parseBrake(brake: JsonRecord): VehicleParams['brake'] {
  return {
    maxTorqueTotalNm: num(brake, 'maxTorqueTotalNm', 'car.brake'),
    balanceFront: num(brake, 'balanceFront', 'car.brake'),
    handbrakeRearTorqueNm: num(brake, 'handbrakeRearTorqueNm', 'car.brake'),
  };
}

function parseAero(aero: JsonRecord): VehicleParams['aero'] {
  return {
    clAFrontM2: num(aero, 'clAFrontM2', 'car.aero'),
    clARearM2: num(aero, 'clARearM2', 'car.aero'),
    cdAM2: num(aero, 'cdAM2', 'car.aero'),
    drsClARearDeltaM2: num(aero, 'drsClARearDeltaM2', 'car.aero'),
    drsCdADeltaM2: num(aero, 'drsCdADeltaM2', 'car.aero'),
  };
}

function parseSteering(steering: JsonRecord): VehicleParams['steering'] {
  return {
    maxSteerAngleRad: num(steering, 'maxSteerAngleRad', 'car.steering'),
    lagTauSec: num(steering, 'lagTauSec', 'car.steering'),
  };
}

function parseDrivetrain(
  drive: JsonRecord,
  drivenAxle: VehicleParams['drivetrain']['drivenAxle'],
  gearRatiosRaw: unknown[],
  torqueCurveRaw: unknown[],
): VehicleParams['drivetrain'] {
  return {
    drivenAxle,
    frontTorqueShare: num(drive, 'frontTorqueShare', 'car.drivetrain'),
    gearRatios: gearRatiosRaw.map((v, i) => {
      if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0) {
        throw new ApexError({
          code: ErrorCode.ConfigInvalid,
          category: 'config',
          message: `Jarmuparameter: gearRatios[${i}] pozitiv szam kell legyen`,
        });
      }
      return v;
    }),
    reverseRatio: num(drive, 'reverseRatio', 'car.drivetrain'),
    finalDrive: num(drive, 'finalDrive', 'car.drivetrain'),
    efficiency: num(drive, 'efficiency', 'car.drivetrain'),
    shiftTimeSec: num(drive, 'shiftTimeSec', 'car.drivetrain'),
    revLimitRpm: num(drive, 'revLimitRpm', 'car.drivetrain'),
    idleRpm: num(drive, 'idleRpm', 'car.drivetrain'),
    launchRpm: num(drive, 'launchRpm', 'car.drivetrain'),
    upshiftRpm: num(drive, 'upshiftRpm', 'car.drivetrain'),
    downshiftRpm: num(drive, 'downshiftRpm', 'car.drivetrain'),
    engineBrakeTorqueNm: num(drive, 'engineBrakeTorqueNm', 'car.drivetrain'),
    engineInertiaKgM2: num(drive, 'engineInertiaKgM2', 'car.drivetrain'),
    diffPreloadNm: num(drive, 'diffPreloadNm', 'car.drivetrain'),
    diffLockCoeffNmPerRadPs: num(drive, 'diffLockCoeffNmPerRadPs', 'car.drivetrain'),
    torqueCurve: torqueCurveRaw.map((entry, i) => {
      const point = record(entry, `car.drivetrain.torqueCurve[${i}]`);
      return {
        rpm: num(point, 'rpm', `car.drivetrain.torqueCurve[${i}]`),
        torqueNm: num(point, 'torqueNm', `car.drivetrain.torqueCurve[${i}]`),
      };
    }),
  };
}

/** Jarmuparameter JSON-bol + a hivatkozott gumi parameterei. */
export function parseVehicleParams(json: unknown, tire: TireParams): VehicleParams {
  const o = record(json, 'car');
  const susp = record(o['suspension'], 'car.suspension');
  const brake = record(o['brake'], 'car.brake');
  const drive = record(o['drivetrain'], 'car.drivetrain');
  const aero = record(o['aero'], 'car.aero');
  const steering = record(o['steering'], 'car.steering');
  const drivenAxle = str(drive, 'drivenAxle', 'car.drivetrain');
  if (drivenAxle !== 'front' && drivenAxle !== 'rear' && drivenAxle !== 'awd') {
    throw new ApexError({
      code: ErrorCode.ConfigInvalid,
      category: 'config',
      message: `Jarmuparameter: ismeretlen hajtott tengely: ${drivenAxle}`,
    });
  }
  const gearRatiosRaw = drive['gearRatios'];
  const torqueCurveRaw = drive['torqueCurve'];
  if (!Array.isArray(gearRatiosRaw) || !Array.isArray(torqueCurveRaw)) {
    throw new ApexError({
      code: ErrorCode.ConfigInvalid,
      category: 'config',
      message: 'Jarmuparameter: gearRatios es torqueCurve tomb kell legyen',
    });
  }
  const params: VehicleParams = {
    id: str(o, 'id', 'car'),
    displayName: str(o, 'displayName', 'car'),
    massKg: num(o, 'massKg', 'car'),
    cgHeightM: num(o, 'cgHeightM', 'car'),
    cgToFrontAxleM: num(o, 'cgToFrontAxleM', 'car'),
    wheelbaseM: num(o, 'wheelbaseM', 'car'),
    trackFrontM: num(o, 'trackFrontM', 'car'),
    trackRearM: num(o, 'trackRearM', 'car'),
    wheelRadiusM: num(o, 'wheelRadiusM', 'car'),
    wheelInertiaKgM2: num(o, 'wheelInertiaKgM2', 'car'),
    inertiaPitchKgM2: num(o, 'inertiaPitchKgM2', 'car'),
    inertiaYawKgM2: num(o, 'inertiaYawKgM2', 'car'),
    inertiaRollKgM2: num(o, 'inertiaRollKgM2', 'car'),
    suspension: parseSuspension(susp),
    brake: parseBrake(brake),
    drivetrain: parseDrivetrain(drive, drivenAxle, gearRatiosRaw, torqueCurveRaw),
    aero: parseAero(aero),
    steering: parseSteering(steering),
    collisionHalfLengthM: num(o, 'collisionHalfLengthM', 'car'),
    collisionHalfWidthM: num(o, 'collisionHalfWidthM', 'car'),
    tireId: str(o, 'tireId', 'car'),
    tire,
    sourceNote: str(o, 'sourceNote', 'car'),
  };
  assertValidVehicleParams(params);
  return params;
}
