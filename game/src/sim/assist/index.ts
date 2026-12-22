/**
 * sim/assist: segédréteg (W07 4.5). A vezetői parancsot és a
 * jármű-szenzorokat kapja, járműparancsot ad a fizikának (W06).
 * Minden segéd külön kapcsolható; a beavatkozás telemetriára megy.
 */

import { clamp } from '../input/curves';
import type { InputFrame } from '../input/types';
import { AbsAssist, TcAssist } from './abs-tc';
import { EscAssist, type EscOutput } from './esc';
import { AutoGearAssist, BrakeAssist, SteerHelpAssist } from './steer-gear';
import type { AssistIntervention, AssistSettings, VehicleCommand, VehicleSensors } from './types';

export * from './types';
export { AbsAssist, TcAssist, drivenSlip } from './abs-tc';
export { EscAssist, referenceYawRateRadSec, type EscOutput } from './esc';
export {
  AutoGearAssist,
  BrakeAssist,
  SteerHelpAssist,
  DEFAULT_AUTO_GEAR_PARAMS,
  type AutoGearParams,
} from './steer-gear';

export class AssistPipeline {
  private readonly abs = new AbsAssist();
  private readonly tc = new TcAssist();
  private readonly esc = new EscAssist();
  private readonly steerHelp = new SteerHelpAssist();
  private readonly autoGear = new AutoGearAssist();
  private readonly brakeAssist = new BrakeAssist();
  private readonly escOut: EscOutput = { active: false, throttleScale: 1 };

  reset(): void {
    this.abs.reset();
    this.tc.reset();
    this.esc.reset();
    this.steerHelp.reset();
    this.autoGear.reset();
    this.brakeAssist.reset();
  }

  /**
   * Egy lépés: InputFrame (profil utáni parancs + rajtzár) + szenzorok
   * -> VehicleCommand. Allokáció nincs: out és intervention újrahasznált.
   */
  apply(
    frame: InputFrame,
    settings: AssistSettings,
    sensors: VehicleSensors,
    stepDtSec: number,
    out: VehicleCommand,
    intervention: AssistIntervention,
  ): void {
    const steerDelta = this.steerHelp.counterSteerDelta(settings.steerHelp, sensors);
    out.steer = clamp(frame.steer + steerDelta, -1, 1);
    intervention.steerHelpDelta = steerDelta;

    const brake = this.brakeAssist.step(settings.brakeAssist, frame.brake, stepDtSec);
    out.brake = clamp(brake, 0, 1);
    out.handbrake = clamp(frame.handbrake, 0, 1);
    out.drs = frame.drs;

    intervention.absActive = this.abs.step(
      settings.abs,
      out.brake,
      sensors,
      stepDtSec,
      out.brakeScalePerWheel,
    );

    const tcScale = this.tc.step(settings.tc, frame.throttle, sensors, stepDtSec);
    this.esc.step(settings.esc, sensors, out.brakeAddPerWheel, this.escOut);
    intervention.escActive = this.escOut.active;
    const throttleScale = Math.min(tcScale, this.escOut.throttleScale);
    intervention.throttleCut01 = 1 - throttleScale;
    // A gázparancs rajtzár alatt is átmegy (motor pörgetése);
    // a hajtónyomatékot a driveTorqueScale zárja (W07 4.6).
    out.throttle = clamp(frame.throttle * throttleScale, 0, 1);
    out.driveTorqueScale = frame.driveEnabled ? 1 : 0;

    const autoShift = this.autoGear.step(
      settings.autoGear,
      frame.throttle,
      frame.brake,
      sensors,
      stepDtSec,
    );
    intervention.autoGearShift = autoShift;
    out.gearRequest = frame.gearRequest !== 0 ? frame.gearRequest : autoShift;
  }
}
