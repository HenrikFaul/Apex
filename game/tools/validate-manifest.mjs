#!/usr/bin/env node
// Asset-manifest v1 + licenc + zarolas ellenorzo (W04 4.7/4.8/4.12).
// Ellenorzi: schemaVersion, duplikalt id, hash8 fajlnevben, fajl letezes +
// meret + sha256, koteg-koltsegvetes, lock egyezes, licenc-keresztellenorzes.
import { licenseErrors, manifestErrors, readJson } from './assets/lib.mjs';

const manifest = readJson('assets.manifest.json');
const registry = readJson('LICENSES.json');
const m = manifestErrors(manifest);
const l = licenseErrors(registry, manifest);
const errors = [...m.errors, ...l.errors];
if (errors.length > 0) {
  console.error(`validate-manifest FAIL (${errors.length}):`);
  for (const e of errors) console.error(`  ${e}`);
  process.exit(1);
}
console.log(
  `validate-manifest PASS: ${manifest.assets.length} asset, ${m.files} fajl, ${m.bytes} B, ${manifest.bundles.length} koteg, ${l.licenseCount} licenc, 0 hiba.`,
);
