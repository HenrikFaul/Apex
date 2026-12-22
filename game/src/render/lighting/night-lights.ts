/**
 * Éjszakai helyi fények — B jelölt logikája (W11 4.4, ADR-006 HOLD).
 *
 * A két jelölt közül itt a B jelölt CPU-oldali része készült el:
 * statikus környezetre előre sütött fénytérkép (offline, W15) mellett a
 * kamerához legközelebbi legfeljebb 8 árnyék nélküli dinamikus fény
 * kiválasztása. Az A jelölt (fürtözött megvilágítás) és a végső döntés
 * D-REF/M-REF GPU-mérést igényel — ADR-006 státusza HOLD, döntés nincs.
 *
 * Követelmény (kézikönyv 9.2): a világító felület nem helyettesíti a
 * valódi fényt ott, ahol az út olvashatósága múlik rajta; a kiválasztás
 * ezért távolság-alapú és determinisztikus (azonos bemenet → azonos lista).
 */
import type { LightingProfileName, TrackLight, Vec3 } from './types';

/** B jelölt: legfeljebb ennyi dinamikus fény aktív egyszerre (W11 4.4). */
export const MAX_DYNAMIC_NIGHT_LIGHTS = 8;

/** Pályafény-adat validálása; üres lista = megfelel. */
export function validateTrackLight(light: TrackLight): string[] {
  const problems: string[] = [];
  if (light.id.length === 0) problems.push('pályafény azonosító nélkül');
  for (const [name, vec] of [
    ['position', light.position],
    ['direction', light.direction],
  ] as const) {
    if (!vec.every((v) => Number.isFinite(v))) {
      problems.push(`${light.id}: ${name} nem véges`);
    }
  }
  const dirLength = Math.hypot(...light.direction);
  if (Number.isFinite(dirLength) && Math.abs(dirLength - 1) > 1e-3) {
    problems.push(`${light.id}: direction nem egységvektor (|v|=${dirLength})`);
  }
  if (!Number.isFinite(light.coneDeg) || light.coneDeg <= 0 || light.coneDeg > 180) {
    problems.push(`${light.id}: coneDeg a (0, 180] tartományon kívül`);
  }
  if (!Number.isFinite(light.colorTempK) || light.colorTempK < 1000 || light.colorTempK > 12000) {
    problems.push(`${light.id}: colorTempK a 1000–12000 K tartományon kívül`);
  }
  if (!Number.isFinite(light.intensity) || light.intensity < 0) {
    problems.push(`${light.id}: intensity nem nemnegatív véges szám`);
  }
  return problems;
}

function distanceSq(a: Vec3, b: Vec3): number {
  const dx = a[0] - b[0];
  const dy = a[1] - b[1];
  const dz = a[2] - b[2];
  return dx * dx + dy * dy + dz * dz;
}

/**
 * A kamerához legközelebbi legfeljebb `maxCount` (alapból 8) dinamikus
 * fény kiválasztása. Nem véges pozíciójú fény kimarad (hibás adat nem
 * kerülhet a renderbe); egyenlő távolságnál az azonosító dönt, így a
 * sorrend determinisztikus és képkockák között stabil.
 */
export function selectNearestDynamicLights(
  lights: readonly TrackLight[],
  cameraPosition: Vec3,
  maxCount: number = MAX_DYNAMIC_NIGHT_LIGHTS,
): readonly TrackLight[] {
  if (!cameraPosition.every((v) => Number.isFinite(v))) {
    throw new Error(`Nem véges kamerapozíció fénykiválasztáshoz: ${cameraPosition}`);
  }
  if (!Number.isInteger(maxCount) || maxCount < 0) {
    throw new Error(`Érvénytelen maximális fényszám: ${maxCount}`);
  }
  const cap = Math.min(maxCount, MAX_DYNAMIC_NIGHT_LIGHTS);
  return lights
    .filter((light) => light.position.every((v) => Number.isFinite(v)) && light.intensity > 0)
    .map((light) => ({ light, dSq: distanceSq(light.position, cameraPosition) }))
    .sort((a, b) => a.dSq - b.dSq || a.light.id.localeCompare(b.light.id))
    .slice(0, cap)
    .map((entry) => entry.light);
}

export interface HeadlightConfig {
  /** Játékosautó fénykúpjainak száma (W11 4.4: kettő). */
  readonly playerConeCount: 2;
  /** Magas profilon az egyik kúp árnyékot vet. */
  readonly playerShadowedCones: number;
  /** Mezőnyautók: világító felület + útra vetített fényfolt, valódi fény nélkül. */
  readonly fieldCarMode: 'emissive-plus-projected-spot';
  readonly coneDeg: number;
  readonly colorTempK: number;
}

export function headlightConfigForProfile(profile: LightingProfileName): HeadlightConfig {
  return {
    playerConeCount: 2,
    playerShadowedCones: profile === 'high' || profile === 'ultra' ? 1 : 0,
    fieldCarMode: 'emissive-plus-projected-spot',
    coneDeg: 42,
    colorTempK: 5500,
  };
}
