/**
 * Leképezési görbék és ráta-segédek (W07 4.3-4.4).
 * Tiszta függvények; nem véges bemenet nem szivároghat át a parancsba:
 * a sanitize minden analóg úton kötelező első lépés.
 */

export function clamp(value: number, min: number, max: number): number {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

/** Nem véges érték -> tartalék; véges érték tartományba szorítva. */
export function sanitizeAxis(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return 0;
  return clamp(value, min, max);
}

/** Lineáris ráta-lépés: legfeljebb maxDelta mozgás a cél felé, túllövés nélkül. */
export function moveToward(current: number, target: number, maxDelta: number): number {
  const delta = target - current;
  if (delta > maxDelta) return current + maxDelta;
  if (delta < -maxDelta) return current - maxDelta;
  return target;
}

/**
 * Kontrollerkar-leképezés (W07 4.4):
 * ki = előjel(x) * ((|x| - belső) / (külső - belső))^p, a holtzóna
 * határán folytonos (0), a külső határon 1, azon túl telít.
 */
export function applyDeadzoneCurve(
  value: number,
  innerDeadzone: number,
  outerDeadzone: number,
  exponent: number,
): number {
  const x = sanitizeAxis(value, -1, 1);
  const magnitude = Math.abs(x);
  if (magnitude <= innerDeadzone) return 0;
  const span = Math.max(outerDeadzone - innerDeadzone, 1e-9);
  const normalized = clamp((magnitude - innerDeadzone) / span, 0, 1);
  const curved = Math.pow(normalized, exponent);
  return x < 0 ? -curved : curved;
}

/** Ravasz/pedál-leképezés: holtzóna + válaszgörbe, [0, 1] -> [0, 1]. */
export function applyTriggerCurve(value: number, deadzone: number, exponent: number): number {
  const x = sanitizeAxis(value, 0, 1);
  if (x <= deadzone) return 0;
  const normalized = clamp((x - deadzone) / Math.max(1 - deadzone, 1e-9), 0, 1);
  return Math.pow(normalized, exponent);
}

/**
 * Tengely-kalibráció (kormány/pedál, W07 4.4): nyers [min, max] tartomány
 * középértékkel -> [-1, 1]. Elfajult kalibráció (min >= közép vagy
 * közép >= max) explicit 0-t ad, nem NaN-t; a validálás külön jelzi.
 */
export function calibrateAxis(raw: number, min: number, center: number, max: number): number {
  const x = sanitizeAxis(raw, Math.min(min, max), Math.max(min, max));
  if (x >= center) {
    const span = max - center;
    if (span <= 1e-9) return 0;
    return clamp((x - center) / span, 0, 1);
  }
  const span = center - min;
  if (span <= 1e-9) return 0;
  return clamp((x - center) / span, -1, 0);
}

/** Pedál-kalibráció: nyers [min, max] -> [0, 1]. */
export function calibratePedal(raw: number, min: number, max: number): number {
  const span = max - min;
  if (span <= 1e-9 || !Number.isFinite(raw)) return 0;
  return clamp((raw - min) / span, 0, 1);
}

/**
 * Kormány forgástartományának leképezése a jármű kormányáttételére
 * (W07 4.4): lineáris, a jármű végkitérésénél telít. Pl. 900 fokos
 * eszköz 540 fokos járműre: a teljes parancs az eszköz 270 fokánál jön.
 */
export function mapWheelRange(
  calibratedSteer: number,
  deviceRangeDeg: number,
  vehicleRangeDeg: number,
): number {
  const x = sanitizeAxis(calibratedSteer, -1, 1);
  if (deviceRangeDeg <= 0 || vehicleRangeDeg <= 0) return x;
  return clamp((x * deviceRangeDeg) / vehicleRangeDeg, -1, 1);
}

export interface SpeedRangePoint {
  readonly speedKmh: number;
  /** Kormánytartomány-arány [0, 1] ezen a sebességen. */
  readonly range01: number;
}

/**
 * Sebességfüggő kormánytartomány (W07 4.3): explicit, kikapcsolható
 * segéd, adatpontok közt lineáris interpoláció. Nem tapadás-alapú:
 * a játékos a tapadási határt továbbra is túllépheti.
 */
export function speedRangeFactor(speedKmh: number, points: readonly SpeedRangePoint[]): number {
  if (points.length === 0) return 1;
  const speed = Number.isFinite(speedKmh) ? Math.max(speedKmh, 0) : 0;
  const first = points[0] as SpeedRangePoint;
  if (speed <= first.speedKmh) return clamp(first.range01, 0, 1);
  for (let i = 1; i < points.length; i += 1) {
    const prev = points[i - 1] as SpeedRangePoint;
    const next = points[i] as SpeedRangePoint;
    if (speed <= next.speedKmh) {
      const span = next.speedKmh - prev.speedKmh;
      const t = span <= 0 ? 1 : (speed - prev.speedKmh) / span;
      return clamp(prev.range01 + (next.range01 - prev.range01) * t, 0, 1);
    }
  }
  const last = points[points.length - 1] as SpeedRangePoint;
  return clamp(last.range01, 0, 1);
}
