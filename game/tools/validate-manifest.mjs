#!/usr/bin/env node
// Asset-manifest + licenc-nyilvantartas ellenorzo v0 (W01, QG-LEGAL-01 elofutara).
// Ellenorzi: schema-mezok, sha256 formatum, duplikalt id, fajl letezes + meret
// (public/ alatt), minden licenseId szerepel a LICENSES.json-ban es terjesztheto.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(readFileSync(join(root, 'assets.manifest.json'), 'utf8'));
const registry = JSON.parse(readFileSync(join(root, 'LICENSES.json'), 'utf8'));
const errors = [];

if (manifest.schemaVersion !== 1) errors.push('assets.manifest.json: schemaVersion != 1');
if (!Array.isArray(manifest.assets)) errors.push('assets.manifest.json: assets nem tomb');
if (registry.schemaVersion !== 1) errors.push('LICENSES.json: schemaVersion != 1');

const licenses = new Map((registry.licenses ?? []).map((l) => [l.licenseId, l]));
const seen = new Set();
for (const [i, a] of (manifest.assets ?? []).entries()) {
  const at = `assets[${i}] (${a.id ?? '?'})`;
  if (!a.id || seen.has(a.id)) errors.push(`${at}: hianyzo/duplikalt id`);
  seen.add(a.id);
  if (!/^[0-9a-f]{64}$/.test(a.sha256 ?? '')) errors.push(`${at}: sha256 formatum hibas`);
  if (!Number.isInteger(a.bytes) || a.bytes < 0) errors.push(`${at}: bytes hibas`);
  const lic = licenses.get(a.licenseId);
  if (!lic) errors.push(`${at}: licenseId '${a.licenseId}' nincs a LICENSES.json-ban`);
  else if (!lic.redistributionAllowed)
    errors.push(`${at}: licenc nem terjesztheto (${a.licenseId})`);
  const filePath = join(root, 'public', a.path ?? '');
  if (!a.path || a.path.startsWith('/') || a.path.includes('..')) {
    errors.push(`${at}: path nem relativ`);
  } else if (!existsSync(filePath)) {
    errors.push(`${at}: fajl nem letezik: public/${a.path}`);
  } else if (statSync(filePath).size !== a.bytes) {
    errors.push(`${at}: bytes elteres (manifest ${a.bytes}, fajl ${statSync(filePath).size})`);
  }
}

if (errors.length > 0) {
  console.error(`validate-manifest FAIL (${errors.length}):`);
  for (const e of errors) console.error(`  ${e}`);
  process.exit(1);
}
console.log(
  `validate-manifest PASS: ${manifest.assets.length} asset, ${licenses.size} licenc-bejegyzes, 0 hiba.`,
);
