#!/usr/bin/env node
// Asset import / hash-generalas (W04 4.3, 4.5 csomagolas+jelentes, 4.7, 4.8).
// Parancs: npm run assets:build [-- --only <id>] [-- --check]
//   forras-leirok (assets-src/**/asset.json) validalasa -> tartalom-hash ->
//   public/assets/<fajta>/<id>[ -<role>].<hash8>.<ext> -> assets.manifest.json
//   + assets.lock.json. Determinisztikus: rendezett kimenet, nincs idopecset.
// NEM vegzi el (NOT RUN, kodolo-fuggoseg kell): meshopt, KTX2, LOD-egyszerusites,
// HDRI eloszures. Ezek a lepesek a pipelineVersion emelesevel kothetok be.
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, extname, join, relative } from 'node:path';
import {
  CAR_REQUIRED_ANCHORS,
  PIPELINE_VERSION,
  licenseErrors,
  manifestErrors,
  readJson,
  root,
  sha256,
  stableJson,
} from './lib.mjs';

const args = process.argv.slice(2);
const checkOnly = args.includes('--check');
const onlyIdx = args.indexOf('--only');
const only = onlyIdx >= 0 ? args[onlyIdx + 1] : undefined;
const KINDS = new Set(['car', 'track-piece', 'prop', 'texture-set', 'hdri', 'audio']);
const errors = [];

function findDescriptors(dir) {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...findDescriptors(p));
    else if (name === 'asset.json') out.push(p);
  }
  return out;
}

function glbNodeNames(data, at) {
  if (data.length < 20 || data.toString('ascii', 0, 4) !== 'glTF') {
    errors.push(`${at}: nem GLB (hianyzo glTF fejlec)`);
    return [];
  }
  if (data.readUInt32LE(4) !== 2) errors.push(`${at}: GLB verzio != 2`);
  const jsonLen = data.readUInt32LE(12);
  try {
    const gltf = JSON.parse(data.toString('utf8', 20, 20 + jsonLen));
    return (gltf.nodes ?? []).map((n) => n.name).filter(Boolean);
  } catch {
    errors.push(`${at}: GLB JSON chunk nem olvashato`);
    return [];
  }
}

function ppmSize(data, at) {
  const m = data.toString('ascii', 0, 64).match(/^P6\s+(\d+)\s+(\d+)\s+255\s/);
  if (!m) {
    errors.push(`${at}: nem P6 PPM (maxval 255)`);
    return null;
  }
  return { width: Number(m[1]), height: Number(m[2]) };
}

function buildAsset(descriptorPath) {
  const d = JSON.parse(readFileSync(descriptorPath, 'utf8'));
  const dir = dirname(descriptorPath);
  const at = `leiro ${relative(root, descriptorPath)} (${d.id ?? '?'})`;
  if (!/^[a-z0-9][a-z0-9-]*$/.test(d.id ?? '')) errors.push(`${at}: id formatum hibas`);
  if (!KINDS.has(d.kind)) errors.push(`${at}: ismeretlen kind '${d.kind}'`);
  if (typeof d.devOnly !== 'boolean') errors.push(`${at}: devOnly boolean kotelezo`);
  if (!Array.isArray(d.files) || d.files.length === 0) errors.push(`${at}: files ures`);
  if ((d.materialSlots ?? 0) > (d.budgets?.materialSlots ?? 0)) {
    errors.push(`${at}: anyaghely ${d.materialSlots} > koltsegvetes ${d.budgets?.materialSlots}`);
  }
  (d.trisPerLod ?? []).forEach((tris, i) => {
    const limit = d.budgets?.tris?.[i];
    if (limit !== undefined && tris > limit)
      errors.push(`${at}: tris LOD${i} ${tris} > koltsegvetes ${limit}`);
  });
  if (d.kind === 'car') {
    for (const anchor of CAR_REQUIRED_ANCHORS) {
      if (!(d.anchors ?? []).includes(anchor))
        errors.push(`${at}: hianyzo kotelezo csomopont a leiroban: ${anchor} (W04 4.4)`);
    }
    if (d.bounds) {
      const length = d.bounds.max[2] - d.bounds.min[2];
      if (length < 3.5 || length > 5.8)
        errors.push(
          `${at}: jarmuhossz ${length.toFixed(2)} m kivul a 3.5-5.8 m tartomanyon (W04 4.4)`,
        );
    }
  }
  const files = [];
  const outputs = [];
  let totalBytes = 0;
  for (const entry of d.files ?? []) {
    const src = join(dir, entry.file);
    if (!existsSync(src)) {
      errors.push(`${at}: forrasfajl nem letezik: ${entry.file}`);
      continue;
    }
    const data = readFileSync(src);
    const hash = sha256(data);
    if (entry.sourceSha256 && entry.sourceSha256 !== hash) {
      errors.push(
        `${at}/${entry.file}: sourceSha256 elteres (leiro ${entry.sourceSha256.slice(0, 8)}, fajl ${hash.slice(0, 8)})`,
      );
    }
    if (entry.file.endsWith('.glb')) {
      const nodes = glbNodeNames(data, `${at}/${entry.file}`);
      for (const anchor of d.anchors ?? []) {
        if (!nodes.includes(anchor))
          errors.push(`${at}/${entry.file}: hianyzo csomopont a GLB-ben: ${anchor}`);
      }
    }
    if (entry.file.endsWith('.ppm')) ppmSize(data, `${at}/${entry.file}`);
    totalBytes += data.length;
    const suffix = d.files.length > 1 ? `-${entry.role}` : '';
    const path = `assets/${d.kind}/${d.id}${suffix}.${hash.slice(0, 8)}${extname(entry.file)}`;
    files.push({ path, sha256: hash, bytes: data.length, role: entry.role });
    outputs.push({ path, data });
  }
  if (totalBytes > (d.budgets?.bytes ?? 0)) {
    errors.push(`${at}: ${totalBytes} B > bajtkoltsegvetes ${d.budgets?.bytes} B (W04-G2)`);
  }
  const asset = {
    id: d.id,
    kind: d.kind,
    licenseId: d.licenseId,
    devOnly: d.devOnly,
    pipelineVersion: PIPELINE_VERSION,
    sourceRef: relative(root, descriptorPath).replaceAll('\\', '/'),
    files,
    gpuBytesEstimate: d.gpuBytesEstimate ?? 0,
    trisPerLod: d.trisPerLod ?? [],
    materialSlots: d.materialSlots ?? 0,
    anchors: d.anchors ?? [],
    ...(d.bounds ? { bounds: d.bounds } : {}),
    ...(d.variants ? { variants: d.variants } : {}),
    bundles: [...(d.bundles ?? [])].sort(),
  };
  return { asset, outputs };
}

const descriptors = findDescriptors(join(root, 'assets-src'));
const built = descriptors.map(buildAsset);
const selected = only ? built.filter((b) => b.asset.id === only) : built;
if (only && selected.length === 0) errors.push(`--only ${only}: nincs ilyen leiro`);

let assets;
if (only && existsSync(join(root, 'assets.manifest.json'))) {
  const existing = readJson('assets.manifest.json');
  const replaced = new Set(selected.map((b) => b.asset.id));
  assets = [
    ...(existing.assets ?? []).filter((a) => !replaced.has(a.id)),
    ...selected.map((b) => b.asset),
  ];
} else {
  assets = selected.map((b) => b.asset);
}
assets.sort((a, b) => a.id.localeCompare(b.id));

const bundleDefs = readJson('assets-src/bundles.json').bundles;
const bundles = bundleDefs
  .map((def) => ({
    id: def.id,
    assetIds: assets
      .filter((a) => a.bundles.includes(def.id))
      .map((a) => a.id)
      .sort(),
    byteLimitDesktop: def.byteLimitDesktop,
    byteLimitMobile: def.byteLimitMobile,
    ...(def.gpuByteLimit !== undefined ? { gpuByteLimit: def.gpuByteLimit } : {}),
  }))
  .sort((a, b) => a.id.localeCompare(b.id));
for (const asset of assets)
  for (const bundleId of asset.bundles) {
    if (!bundleDefs.some((def) => def.id === bundleId))
      errors.push(`asset ${asset.id}: ismeretlen koteg '${bundleId}' (assets-src/bundles.json)`);
  }

const manifest = { schemaVersion: 2, pipelineVersion: PIPELINE_VERSION, assets, bundles };
const lock = {
  schemaVersion: 1,
  storage: {
    status: 'HOLD',
    provider: null,
    note: 'ADR-004 dontes tulajra var (LFS vs objektumtar); a zarolas tarolofuggetlen, url mezok a dontes utan toltodnek.',
  },
  files: assets
    .flatMap((a) =>
      a.files.map((f) => ({ path: f.path, sha256: f.sha256, bytes: f.bytes, url: null })),
    )
    .sort((a, b) => a.path.localeCompare(b.path)),
};

errors.push(...licenseErrors(readJson('LICENSES.json'), manifest).errors);
errors.push(
  ...manifestErrors(manifest, { checkFiles: false }).errors.filter(
    (e) => !e.startsWith('lock:') && !e.startsWith('assets.lock.json'),
  ),
);

if (errors.length > 0) {
  console.error(`assets:build FAIL (${errors.length}):`);
  for (const e of errors) console.error(`  ${e}`);
  process.exit(1);
}

const manifestText = stableJson(manifest);
const lockText = stableJson(lock);
if (checkOnly) {
  const problems = [];
  if (
    !existsSync(join(root, 'assets.manifest.json')) ||
    readFileSync(join(root, 'assets.manifest.json'), 'utf8') !== manifestText
  ) {
    problems.push(
      'assets.manifest.json elter az ujrageneralt manifesttol (futtasd: npm run assets:build)',
    );
  }
  if (
    !existsSync(join(root, 'assets.lock.json')) ||
    readFileSync(join(root, 'assets.lock.json'), 'utf8') !== lockText
  ) {
    problems.push('assets.lock.json elter az ujrageneralt zarolastol');
  }
  problems.push(...manifestErrors(manifest).errors);
  if (problems.length > 0) {
    console.error(`assets:check FAIL (${problems.length}):`);
    for (const e of problems) console.error(`  ${e}`);
    process.exit(1);
  }
  console.log(
    `assets:check PASS: ${assets.length} asset, ${lock.files.length} fajl, determinisztikus manifest+lock, hash-ek rendben.`,
  );
  process.exit(0);
}

// Kimeneti fajlok irasa + elavult hash-elt fajlok takaritasa (csak sajat mintara).
const wanted = new Set(lock.files.map((f) => f.path));
for (const { outputs } of selected)
  for (const out of outputs) {
    const p = join(root, 'public', out.path);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, out.data);
  }
function cleanStale(dir) {
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) cleanStale(p);
    else if (
      /\.[0-9a-f]{8}\./.test(name) &&
      !wanted.has(relative(join(root, 'public'), p).replaceAll('\\', '/'))
    ) {
      rmSync(p);
      console.log(`  elavult torolve: public/${relative(join(root, 'public'), p)}`);
    }
  }
}
cleanStale(join(root, 'public/assets'));
writeFileSync(join(root, 'assets.manifest.json'), manifestText);
writeFileSync(join(root, 'assets.lock.json'), lockText);
const total = lock.files.reduce((s, f) => s + f.bytes, 0);
console.log(
  `assets:build PASS: ${assets.length} asset, ${lock.files.length} fajl, ${total} B, ${bundles.length} koteg (pipeline ${PIPELINE_VERSION}).`,
);
for (const b of bundles) {
  const bytes = assets
    .filter((a) => b.assetIds.includes(a.id))
    .reduce((s, a) => s + a.files.reduce((x, f) => x + f.bytes, 0), 0);
  console.log(
    `  koteg ${b.id}: ${b.assetIds.length} asset, ${bytes} B / desktop ${b.byteLimitDesktop} B / mobil ${b.byteLimitMobile} B`,
  );
}
