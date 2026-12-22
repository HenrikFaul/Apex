/**
 * Asset-manifest v1 (W04 4.7), schemaVersion=2.
 * Migracio: a W01 v0 manifest (schemaVersion=1, assetenkent egy path/sha256)
 * olvasasa ertheto hibaval bukik; ujrageneralas: `npm run assets:build`
 * (forras-leirok: assets-src/**\/asset.json). JSON Schema:
 * schemas/assets.manifest.schema.json; CLI: tools/validate-manifest.mjs.
 */
export type AssetKind = 'car' | 'track-piece' | 'prop' | 'texture-set' | 'hdri' | 'audio';

export interface ManifestFile {
  readonly path: string;
  readonly sha256: string;
  readonly bytes: number;
  /** lod0..lod3 | albedo | normal | orm | hdri | audio | data */
  readonly role: string;
}

export interface ManifestAsset {
  readonly id: string;
  readonly kind: AssetKind;
  readonly licenseId: string;
  readonly devOnly: boolean;
  readonly pipelineVersion: string;
  readonly sourceRef: string;
  readonly files: readonly ManifestFile[];
  readonly gpuBytesEstimate: number;
  readonly trisPerLod: readonly number[];
  readonly materialSlots: number;
  readonly anchors: readonly string[];
  readonly bounds?: {
    readonly min: readonly [number, number, number];
    readonly max: readonly [number, number, number];
  };
  readonly variants?: Readonly<
    Record<string, { readonly textureScale?: number; readonly maxLod?: number }>
  >;
  readonly bundles: readonly string[];
}

export interface ManifestBundle {
  readonly id: string;
  readonly assetIds: readonly string[];
  readonly byteLimitDesktop: number;
  readonly byteLimitMobile: number;
  readonly gpuByteLimit?: number;
}

export interface AssetManifest {
  readonly schemaVersion: 2;
  readonly pipelineVersion: string;
  readonly assets: readonly ManifestAsset[];
  readonly bundles: readonly ManifestBundle[];
}

const SHA256_RE = /^[0-9a-f]{64}$/;
const KINDS: ReadonlySet<string> = new Set([
  'car',
  'track-piece',
  'prop',
  'texture-set',
  'hdri',
  'audio',
]);

export function assetBytes(asset: ManifestAsset): number {
  return asset.files.reduce((sum, f) => sum + f.bytes, 0);
}

export function bundleAssets(manifest: AssetManifest, bundle: ManifestBundle): ManifestAsset[] {
  const byId = new Map(manifest.assets.map((a) => [a.id, a]));
  return bundle.assetIds.flatMap((id) => {
    const asset = byId.get(id);
    return asset ? [asset] : [];
  });
}

export function bundleBytes(manifest: AssetManifest, bundle: ManifestBundle): number {
  return bundleAssets(manifest, bundle).reduce((sum, a) => sum + assetBytes(a), 0);
}

export function bundleGpuBytes(manifest: AssetManifest, bundle: ManifestBundle): number {
  return bundleAssets(manifest, bundle).reduce((sum, a) => sum + a.gpuBytesEstimate, 0);
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}
function nonNegInt(v: unknown): v is number {
  return typeof v === 'number' && Number.isInteger(v) && v >= 0;
}
function nonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.length > 0;
}

function validateFile(raw: unknown, at: string, errors: string[]): void {
  if (!isRecord(raw)) {
    errors.push(`${at}: nem objektum`);
    return;
  }
  if (!nonEmptyString(raw['path']) || raw['path'].startsWith('/') || raw['path'].includes('..')) {
    errors.push(`${at}.path: relativ utvonal kotelezo, '..' nelkul`);
  }
  if (!nonEmptyString(raw['sha256']) || !SHA256_RE.test(raw['sha256'])) {
    errors.push(`${at}.sha256: 64 hex karakter kotelezo`);
  } else if (
    nonEmptyString(raw['path']) &&
    !raw['path'].includes(`.${raw['sha256'].slice(0, 8)}.`)
  ) {
    errors.push(
      `${at}.path: a fajlnevnek tartalmaznia kell a hash8-at (.${raw['sha256'].slice(0, 8)}.)`,
    );
  }
  if (!nonNegInt(raw['bytes'])) errors.push(`${at}.bytes: nem negativ egesz kotelezo`);
  if (!nonEmptyString(raw['role'])) errors.push(`${at}.role: nem ures sztring kotelezo`);
}

function validateAsset(raw: unknown, i: number, seen: Set<string>, errors: string[]): void {
  const at = `assets[${i}]`;
  if (!isRecord(raw)) {
    errors.push(`${at}: nem objektum`);
    return;
  }
  for (const key of ['id', 'licenseId', 'pipelineVersion', 'sourceRef'] as const) {
    if (!nonEmptyString(raw[key])) errors.push(`${at}.${key}: nem ures sztring kotelezo`);
  }
  if (nonEmptyString(raw['id'])) {
    if (seen.has(raw['id'])) errors.push(`${at}.id: duplikalt azonosito '${raw['id']}'`);
    seen.add(raw['id']);
  }
  if (!nonEmptyString(raw['kind']) || !KINDS.has(raw['kind']))
    errors.push(`${at}.kind: ismeretlen fajta`);
  if (typeof raw['devOnly'] !== 'boolean') errors.push(`${at}.devOnly: boolean kotelezo`);
  if (!nonNegInt(raw['gpuBytesEstimate']))
    errors.push(`${at}.gpuBytesEstimate: nem negativ egesz kotelezo`);
  if (!nonNegInt(raw['materialSlots']))
    errors.push(`${at}.materialSlots: nem negativ egesz kotelezo`);
  if (!Array.isArray(raw['trisPerLod']) || !raw['trisPerLod'].every(nonNegInt)) {
    errors.push(`${at}.trisPerLod: nem negativ egeszek tombje kotelezo`);
  }
  if (!Array.isArray(raw['anchors']) || !raw['anchors'].every(nonEmptyString)) {
    errors.push(`${at}.anchors: sztringtomb kotelezo`);
  }
  if (!Array.isArray(raw['bundles']) || !raw['bundles'].every(nonEmptyString)) {
    errors.push(`${at}.bundles: sztringtomb kotelezo`);
  }
  if (!Array.isArray(raw['files']) || raw['files'].length === 0) {
    errors.push(`${at}.files: legalabb egy fajl kotelezo`);
    return;
  }
  const roles = new Set<string>();
  raw['files'].forEach((file, j) => {
    validateFile(file, `${at}.files[${j}]`, errors);
    if (isRecord(file) && nonEmptyString(file['role'])) {
      if (roles.has(file['role']))
        errors.push(`${at}.files[${j}].role: duplikalt szerep '${file['role']}'`);
      roles.add(file['role']);
    }
  });
}

function validateBundles(
  m: Record<string, unknown>,
  assetIds: Set<string>,
  errors: string[],
): void {
  if (!Array.isArray(m['bundles'])) {
    errors.push('bundles: tomb kotelezo');
    return;
  }
  const seen = new Set<string>();
  const assets = (Array.isArray(m['assets']) ? m['assets'] : []).filter(isRecord);
  m['bundles'].forEach((raw, i) => {
    const at = `bundles[${i}]`;
    if (!isRecord(raw)) {
      errors.push(`${at}: nem objektum`);
      return;
    }
    if (!nonEmptyString(raw['id'])) errors.push(`${at}.id: nem ures sztring kotelezo`);
    else {
      if (seen.has(raw['id'])) errors.push(`${at}.id: duplikalt koteg '${raw['id']}'`);
      seen.add(raw['id']);
    }
    if (!Array.isArray(raw['assetIds']) || !raw['assetIds'].every(nonEmptyString)) {
      errors.push(`${at}.assetIds: sztringtomb kotelezo`);
      return;
    }
    for (const id of raw['assetIds'] as string[]) {
      if (!assetIds.has(id)) errors.push(`${at}.assetIds: ismeretlen asset '${id}'`);
    }
    for (const key of ['byteLimitDesktop', 'byteLimitMobile'] as const) {
      if (!nonNegInt(raw[key]) || raw[key] === 0)
        errors.push(`${at}.${key}: pozitiv egesz kotelezo`);
    }
    if (raw['gpuByteLimit'] !== undefined && !nonNegInt(raw['gpuByteLimit'])) {
      errors.push(`${at}.gpuByteLimit: nem negativ egesz kotelezo`);
    }
    // Koltsegvetes build-idoben kenyszeritett (W04 4.1/3, W04-G2).
    const members = assets.filter((a) => (raw['assetIds'] as string[]).includes(a['id'] as string));
    const bytes = members.reduce(
      (sum, a) =>
        sum +
        (Array.isArray(a['files'])
          ? a['files']
              .filter(isRecord)
              .reduce((s, f) => s + (nonNegInt(f['bytes']) ? f['bytes'] : 0), 0)
          : 0),
      0,
    );
    const gpu = members.reduce(
      (sum, a) => sum + (nonNegInt(a['gpuBytesEstimate']) ? a['gpuBytesEstimate'] : 0),
      0,
    );
    if (nonNegInt(raw['byteLimitDesktop']) && bytes > raw['byteLimitDesktop']) {
      errors.push(
        `${at} (${String(raw['id'])}): ${bytes} B > desktop korlat ${raw['byteLimitDesktop']} B`,
      );
    }
    if (nonNegInt(raw['byteLimitMobile']) && bytes > raw['byteLimitMobile']) {
      errors.push(
        `${at} (${String(raw['id'])}): ${bytes} B > mobil korlat ${raw['byteLimitMobile']} B`,
      );
    }
    if (nonNegInt(raw['gpuByteLimit']) && gpu > raw['gpuByteLimit']) {
      errors.push(`${at} (${String(raw['id'])}): GPU ${gpu} B > korlat ${raw['gpuByteLimit']} B`);
    }
  });
}

/** Visszaadja a hibak listajat; ures lista = ervenyes manifest v1 (schemaVersion=2). */
export function validateManifest(data: unknown): string[] {
  if (!isRecord(data)) return ['manifest: nem objektum'];
  if (data['schemaVersion'] === 1) {
    return [
      'schemaVersion: v0 manifest (1) mar nem tamogatott; migracio: npm run assets:build (W04 4.7)',
    ];
  }
  const errors: string[] = [];
  if (data['schemaVersion'] !== 2) errors.push('schemaVersion: 2 kotelezo (manifest v1)');
  if (!nonEmptyString(data['pipelineVersion']))
    errors.push('pipelineVersion: nem ures sztring kotelezo');
  if (!Array.isArray(data['assets'])) {
    errors.push('assets: tomb kotelezo');
    return errors;
  }
  const seen = new Set<string>();
  data['assets'].forEach((raw, i) => validateAsset(raw, i, seen, errors));
  validateBundles(data, seen, errors);
  return errors;
}
