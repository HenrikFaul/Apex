/**
 * Rétegzett, sémával validált konfiguráció (W02).
 *
 * Rétegsorrend (alacsonytól magasig; a magasabb felülírja az alacsonyabbat):
 *   platform → graphicsProfile → trackWeather → vehicleClass → setup →
 *   inputDevice → user
 * A feloldott érték mellett minden kulcshoz ott a származás (melyik réteg
 * adta), és `explain()` kiírja a teljes feloldást. Ismeretlen kulcs, rossz
 * típus vagy tartományon kívüli érték nem csendben javul: a validáció az
 * összes problémát összegyűjti és Result-hibaként adja vissza.
 */

import { ApexError, ErrorCode, err, ok } from './result';
import type { Result } from './result';

export type ConfigValue = string | number | boolean;

export type LayerName =
  | 'platform'
  | 'graphicsProfile'
  | 'trackWeather'
  | 'vehicleClass'
  | 'setup'
  | 'inputDevice'
  | 'user';

export const LAYER_ORDER: readonly LayerName[] = [
  'platform',
  'graphicsProfile',
  'trackWeather',
  'vehicleClass',
  'setup',
  'inputDevice',
  'user',
];

export type FieldSchema =
  | { readonly type: 'number'; readonly default: number; readonly min: number; readonly max: number }
  | { readonly type: 'integer'; readonly default: number; readonly min: number; readonly max: number }
  | { readonly type: 'boolean'; readonly default: boolean }
  | { readonly type: 'string'; readonly default: string }
  | { readonly type: 'enum'; readonly default: string; readonly values: readonly string[] };

export type ConfigSchema = Readonly<Record<string, FieldSchema>>;
export type ConfigLayer = Readonly<Record<string, unknown>>;
export type ConfigLayers = Partial<Record<LayerName, ConfigLayer>>;

export interface ResolvedConfig {
  readonly values: Readonly<Record<string, ConfigValue>>;
  readonly provenance: Readonly<Record<string, LayerName | 'default'>>;
  get(key: string): ConfigValue;
  /** Soronként: kulcs = érték (réteg). Naplóba és hibakereséshez. */
  explain(): string;
}

function validateValue(key: string, field: FieldSchema, value: unknown): string | undefined {
  switch (field.type) {
    case 'boolean':
      return typeof value === 'boolean' ? undefined : `${key}: boolean kell, kapott: ${typeof value}`;
    case 'string':
      return typeof value === 'string' ? undefined : `${key}: string kell, kapott: ${typeof value}`;
    case 'enum':
      return typeof value === 'string' && field.values.includes(value)
        ? undefined
        : `${key}: engedélyezett értékek [${field.values.join(', ')}], kapott: ${String(value)}`;
    case 'number':
    case 'integer': {
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        return `${key}: véges szám kell, kapott: ${String(value)}`;
      }
      if (field.type === 'integer' && !Number.isInteger(value)) {
        return `${key}: egész szám kell, kapott: ${value}`;
      }
      if (value < field.min || value > field.max) {
        return `${key}: tartomány [${field.min}, ${field.max}], kapott: ${value}`;
      }
      return undefined;
    }
  }
}

export function resolveConfig(
  schema: ConfigSchema,
  layers: ConfigLayers,
): Result<ResolvedConfig, ApexError> {
  const issues: string[] = [];
  const values: Record<string, ConfigValue> = {};
  const provenance: Record<string, LayerName | 'default'> = {};

  for (const [key, field] of Object.entries(schema)) {
    const issue = validateValue(key, field, field.default);
    if (issue !== undefined) issues.push(`séma-alapérték hibás — ${issue}`);
    values[key] = field.default;
    provenance[key] = 'default';
  }

  for (const layerName of LAYER_ORDER) {
    const layer = layers[layerName];
    if (layer === undefined) continue;
    for (const [key, value] of Object.entries(layer)) {
      const field = schema[key];
      if (field === undefined) {
        issues.push(`${layerName}.${key}: ismeretlen konfigurációs kulcs`);
        continue;
      }
      const issue = validateValue(key, field, value);
      if (issue !== undefined) {
        issues.push(`${layerName}.${issue}`);
        continue;
      }
      values[key] = value as ConfigValue;
      provenance[key] = layerName;
    }
  }

  if (issues.length > 0) {
    return err(
      new ApexError({
        code: ErrorCode.ConfigInvalid,
        category: 'config',
        message: `Érvénytelen konfiguráció: ${issues.length} probléma.`,
        recoverable: true,
        issues,
        context: { issueCount: issues.length },
      }),
    );
  }

  const frozenValues = Object.freeze({ ...values });
  const frozenProvenance = Object.freeze({ ...provenance });
  return ok({
    values: frozenValues,
    provenance: frozenProvenance,
    get(key: string): ConfigValue {
      const value = frozenValues[key];
      if (value === undefined) {
        throw new ApexError({
          code: ErrorCode.ConfigUnknownKey,
          category: 'config',
          message: `Ismeretlen konfigurációs kulcs: ${key}`,
          context: { key },
        });
      }
      return value;
    },
    explain(): string {
      return Object.keys(frozenValues)
        .sort()
        .map((key) => `${key} = ${String(frozenValues[key])} (${frozenProvenance[key]})`)
        .join('\n');
    },
  });
}

/**
 * A játék alap-sémája (W02 váz; a későbbi sprintek bővítik a saját kulcsaikkal).
 * Kulcsok pontozott, lapos formában: a validáció és a származás így egyértelmű.
 */
export const GAME_CONFIG_SCHEMA: ConfigSchema = {
  'sim.stepHz': { type: 'integer', default: 120, min: 120, max: 120 },
  'graphics.profile': {
    type: 'enum',
    default: 'high',
    values: ['low', 'medium', 'high', 'ultra'],
  },
  'graphics.renderScale': { type: 'number', default: 1, min: 0.5, max: 1 },
  'graphics.maxFps': { type: 'integer', default: 0, min: 0, max: 360 },
  'audio.masterVolume': { type: 'number', default: 0.8, min: 0, max: 1 },
  'weather.rainIntensity': { type: 'number', default: 0, min: 0, max: 1 },
  'race.laps': { type: 'integer', default: 5, min: 1, max: 100 },
  'race.aiCount': { type: 'integer', default: 19, min: 0, max: 39 },
  'assists.abs': { type: 'boolean', default: true },
  'assists.tractionControl': {
    type: 'enum',
    default: 'low',
    values: ['off', 'low', 'high'],
  },
  'assists.stability': { type: 'boolean', default: true },
  'input.steeringLockDeg': { type: 'number', default: 540, min: 180, max: 1080 },
  'input.deadzone': { type: 'number', default: 0.08, min: 0, max: 0.5 },
  'setup.brakeBiasFront': { type: 'number', default: 0.56, min: 0.4, max: 0.75 },
  'setup.finalDriveRatio': { type: 'number', default: 3.4, min: 2, max: 6 },
};
