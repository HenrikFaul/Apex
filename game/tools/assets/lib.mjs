// Kozos asset-eszkoz fuggvenyek (W04): hash, manifest/licenc/zarolas ellenorzes.
// A src/assets/manifest.ts validatoranak CLI parja fajl- es licenc-keresztellenorzessel.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const PIPELINE_VERSION = 'w04-1';
export const CAR_REQUIRED_ANCHORS = [
  'Body',
  'Wheel_FL',
  'Wheel_FR',
  'Wheel_RL',
  'Wheel_RR',
  'SteeringWheel',
  'Cam_Cockpit',
];

export const sha256 = (data) => createHash('sha256').update(data).digest('hex');
export const readJson = (rel) => JSON.parse(readFileSync(join(root, rel), 'utf8'));
export const stableJson = (obj) => JSON.stringify(obj, null, 2) + '\n';

/** Licenc-szabalyok (W04 4.12 / QG-LEGAL-01). Visszaad: hibak listaja. */
export function licenseErrors(registry, manifest) {
  const errors = [];
  const licenses = new Map((registry.licenses ?? []).map((l) => [l.licenseId, l]));
  for (const lic of licenses.values()) {
    if (!lic.proofFile) errors.push(`licenc ${lic.licenseId}: hianyzik a proofFile bizonyitek`);
    else if (!existsSync(join(root, lic.proofFile)))
      errors.push(`licenc ${lic.licenseId}: proofFile nem letezik: ${lic.proofFile}`);
    if (lic.containsRealBrand && !lic.brandLicenseRef) {
      errors.push(`licenc ${lic.licenseId}: valodi marka brandLicenseRef nelkul`);
    }
  }
  let quarantine = new Set();
  const qPath = join(root, 'data/licenses-quarantine.json');
  if (existsSync(qPath))
    quarantine = new Set(readJson('data/licenses-quarantine.json').quarantine.map((q) => q.id));
  for (const asset of manifest?.assets ?? []) {
    if (quarantine.has(asset.id))
      errors.push(`asset ${asset.id}: karanten-listaban van, nem terjesztheto`);
    const lic = licenses.get(asset.licenseId);
    if (!lic)
      errors.push(`asset ${asset.id}: licenseId '${asset.licenseId}' nincs a LICENSES.json-ban`);
    else {
      if (!lic.redistributionAllowed)
        errors.push(`asset ${asset.id}: licenc nem terjesztheto (${asset.licenseId})`);
      if (!lic.commercialAllowed)
        errors.push(`asset ${asset.id}: licenc nem kereskedelmi (${asset.licenseId})`);
    }
  }
  return { errors, licenseCount: licenses.size };
}

/** Manifest + fajlok + koteg-koltsegvetes + zarolas egyezese. Visszaad: hibak, szamok. */
export function manifestErrors(manifest, { checkFiles = true } = {}) {
  const errors = [];
  if (manifest.schemaVersion === 1) {
    return {
      errors: [
        'assets.manifest.json: v0 (schemaVersion=1) elavult; migracio: npm run assets:build',
      ],
      files: 0,
      bytes: 0,
    };
  }
  if (manifest.schemaVersion !== 2) errors.push('assets.manifest.json: schemaVersion != 2');
  if (!Array.isArray(manifest.assets)) errors.push('assets.manifest.json: assets nem tomb');
  if (!Array.isArray(manifest.bundles)) errors.push('assets.manifest.json: bundles nem tomb');
  const seen = new Set();
  let files = 0;
  let bytes = 0;
  for (const asset of manifest.assets ?? []) {
    if (!asset.id || seen.has(asset.id))
      errors.push(`asset ${asset.id ?? '?'}: hianyzo/duplikalt id`);
    seen.add(asset.id);
    if (!Array.isArray(asset.files) || asset.files.length === 0)
      errors.push(`asset ${asset.id}: nincs fajl`);
    for (const file of asset.files ?? []) {
      files += 1;
      bytes += file.bytes ?? 0;
      if (!/^[0-9a-f]{64}$/.test(file.sha256 ?? ''))
        errors.push(`asset ${asset.id}/${file.role}: sha256 formatum hibas`);
      if (!file.path || file.path.startsWith('/') || file.path.includes('..')) {
        errors.push(`asset ${asset.id}/${file.role}: path nem relativ`);
        continue;
      }
      if (!file.path.includes(`.${(file.sha256 ?? '').slice(0, 8)}.`)) {
        errors.push(`asset ${asset.id}/${file.role}: fajlnevben nincs hash8 (${file.path})`);
      }
      if (!checkFiles) continue;
      const p = join(root, 'public', file.path);
      if (!existsSync(p))
        errors.push(
          `asset ${asset.id}/${file.role}: fajl nem letezik: public/${file.path} (assets:pull?)`,
        );
      else {
        const data = readFileSync(p);
        if (data.length !== file.bytes)
          errors.push(
            `asset ${asset.id}/${file.role}: bytes elteres (manifest ${file.bytes}, fajl ${data.length})`,
          );
        else if (sha256(data) !== file.sha256)
          errors.push(`asset ${asset.id}/${file.role}: sha256 elteres: public/${file.path}`);
      }
    }
  }
  const byId = new Map((manifest.assets ?? []).map((a) => [a.id, a]));
  for (const bundle of manifest.bundles ?? []) {
    let bundleBytesTotal = 0;
    let gpu = 0;
    for (const id of bundle.assetIds ?? []) {
      const asset = byId.get(id);
      if (!asset) {
        errors.push(`koteg ${bundle.id}: ismeretlen asset '${id}'`);
        continue;
      }
      bundleBytesTotal += asset.files.reduce((s, f) => s + f.bytes, 0);
      gpu += asset.gpuBytesEstimate ?? 0;
    }
    if (bundleBytesTotal > bundle.byteLimitDesktop)
      errors.push(
        `koteg ${bundle.id}: ${bundleBytesTotal} B > desktop korlat ${bundle.byteLimitDesktop} B`,
      );
    if (bundleBytesTotal > bundle.byteLimitMobile)
      errors.push(
        `koteg ${bundle.id}: ${bundleBytesTotal} B > mobil korlat ${bundle.byteLimitMobile} B`,
      );
    if (bundle.gpuByteLimit !== undefined && gpu > bundle.gpuByteLimit)
      errors.push(`koteg ${bundle.id}: GPU ${gpu} B > korlat ${bundle.gpuByteLimit} B`);
  }
  // Zarolas egyezese (W04 4.8): minden manifest-fajl a lockban, azonos hash-sel.
  const lockPath = join(root, 'assets.lock.json');
  if (!existsSync(lockPath)) errors.push('assets.lock.json hianyzik (npm run assets:build)');
  else {
    const lock = readJson('assets.lock.json');
    const locked = new Map((lock.files ?? []).map((f) => [f.path, f]));
    for (const asset of manifest.assets ?? [])
      for (const file of asset.files ?? []) {
        const entry = locked.get(file.path);
        if (!entry) errors.push(`lock: hianyzik ${file.path}`);
        else if (entry.sha256 !== file.sha256 || entry.bytes !== file.bytes)
          errors.push(`lock: elteres ${file.path}`);
      }
    if (locked.size !== files)
      errors.push(`lock: ${locked.size} bejegyzes, manifest ${files} fajl`);
  }
  return { errors, files, bytes };
}

export function fileSize(rel) {
  const p = join(root, rel);
  return existsSync(p) ? statSync(p).size : -1;
}
