/**
 * Asset-manifest tipusai es v0 validatora (KOZOS_ALAP 3.1, W01).
 * A JSON Schema: schemas/assets.manifest.schema.json
 * A CLI ellenorzo (fajl- es licenc-keresztellenorzessel): tools/validate-manifest.mjs
 */
export interface ManifestAsset {
  readonly id: string;
  readonly path: string;
  readonly sha256: string;
  readonly bytes: number;
  readonly licenseId: string;
  readonly lod?: number;
  readonly gpuBytesEstimate?: number;
  readonly tags?: readonly string[];
}

export interface AssetManifest {
  readonly schemaVersion: 1;
  readonly assets: readonly ManifestAsset[];
}

const SHA256_RE = /^[0-9a-f]{64}$/;

/** Visszaadja a hibak listajat; ures lista = ervenyes manifest. */
export function validateManifest(data: unknown): string[] {
  const errors: string[] = [];
  if (typeof data !== 'object' || data === null) return ['manifest: nem objektum'];
  const m = data as Record<string, unknown>;
  if (m['schemaVersion'] !== 1) errors.push('schemaVersion: 1 kotelezo');
  if (!Array.isArray(m['assets'])) {
    errors.push('assets: tomb kotelezo');
    return errors;
  }
  const seen = new Set<string>();
  m['assets'].forEach((raw, i) => {
    const at = `assets[${i}]`;
    if (typeof raw !== 'object' || raw === null) {
      errors.push(`${at}: nem objektum`);
      return;
    }
    const a = raw as Record<string, unknown>;
    for (const key of ['id', 'path', 'sha256', 'licenseId'] as const) {
      if (typeof a[key] !== 'string' || (a[key] as string).length === 0) {
        errors.push(`${at}.${key}: nem ures sztring kotelezo`);
      }
    }
    if (typeof a['id'] === 'string') {
      if (seen.has(a['id'])) errors.push(`${at}.id: duplikalt azonosito '${a['id']}'`);
      seen.add(a['id']);
    }
    if (typeof a['sha256'] === 'string' && !SHA256_RE.test(a['sha256'])) {
      errors.push(`${at}.sha256: 64 hex karakter kotelezo`);
    }
    if (typeof a['bytes'] !== 'number' || !Number.isInteger(a['bytes']) || a['bytes'] < 0) {
      errors.push(`${at}.bytes: nem negativ egesz kotelezo`);
    }
    if (typeof a['path'] === 'string' && (a['path'].startsWith('/') || a['path'].includes('..'))) {
      errors.push(`${at}.path: relativ utvonal kotelezo, '..' nelkul`);
    }
  });
  return errors;
}
