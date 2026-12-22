/**
 * Bemeneti telemetria-csatornák (W07 4.7): minden jelút-réteg külön
 * csatorna, hogy hiba esetén megmondható legyen, melyik réteg tér el.
 * A csatornákat a W02 TelemetryRecorderbe regisztráljuk.
 */

import type { ChannelDef, TelemetryRecorder } from '../../core/telemetry';

export const INPUT_TELEMETRY_CHANNELS: readonly ChannelDef[] = [
  { name: 'steer_raw', unit: '1', sampleDivisor: 1 },
  { name: 'steer_profile', unit: '1', sampleDivisor: 1 },
  { name: 'steer_assist', unit: '1', sampleDivisor: 1 },
  { name: 'throttle_raw', unit: '1', sampleDivisor: 1 },
  { name: 'throttle_profile', unit: '1', sampleDivisor: 1 },
  { name: 'throttle_assist', unit: '1', sampleDivisor: 1 },
  { name: 'brake_raw', unit: '1', sampleDivisor: 1 },
  { name: 'brake_profile', unit: '1', sampleDivisor: 1 },
  { name: 'brake_assist', unit: '1', sampleDivisor: 1 },
  { name: 'handbrake_profile', unit: '1', sampleDivisor: 1 },
  { name: 'wheel_angle_deg', unit: 'deg', sampleDivisor: 1 },
  { name: 'speed_kmh', unit: 'km/h', sampleDivisor: 1 },
  { name: 'yaw_deg_s', unit: 'deg/s', sampleDivisor: 1 },
  { name: 'lat_accel_g', unit: 'g', sampleDivisor: 1 },
  { name: 'slip_angle_front_deg', unit: 'deg', sampleDivisor: 2 },
  { name: 'slip_angle_rear_deg', unit: 'deg', sampleDivisor: 2 },
  { name: 'assist_abs', unit: '1', sampleDivisor: 1 },
  { name: 'assist_tc_cut', unit: '1', sampleDivisor: 1 },
  { name: 'assist_esc', unit: '1', sampleDivisor: 1 },
  { name: 'steer_zero_crossing', unit: '1', sampleDivisor: 1 },
];

export function registerInputChannels(recorder: TelemetryRecorder): void {
  for (const channel of INPUT_TELEMETRY_CHANNELS) recorder.registerChannel(channel);
}
