#!/usr/bin/env node
// Licenc-jelentes + QG-LEGAL-01 (W04 4.12): kreditlista es bukas, ha hianyzik
// a bizonyitek, a licenc nem terjesztheto/kereskedelmi, valodi marka van
// hivatkozas nelkul, vagy karanten-asset kerult a manifestbe.
import { licenseErrors, readJson } from './lib.mjs';

const registry = readJson('LICENSES.json');
const manifest = readJson('assets.manifest.json');
const { errors, licenseCount } = licenseErrors(registry, manifest);
const byId = new Map(registry.licenses.map((l) => [l.licenseId, l]));
console.log('Kreditlista (jatekba):');
for (const asset of manifest.assets) {
  const lic = byId.get(asset.licenseId);
  console.log(
    `  ${asset.id} - ${lic ? `${lic.name} [${lic.spdx ?? lic.licenseId}]` : `HIANYZO LICENC ${asset.licenseId}`}`,
  );
}
if (errors.length > 0) {
  console.error(`QG-LEGAL-01 FAIL (${errors.length}):`);
  for (const e of errors) console.error(`  ${e}`);
  process.exit(1);
}
console.log(
  `QG-LEGAL-01 PASS: ${manifest.assets.length} asset, ${licenseCount} licenc-bejegyzes, 0 sertes.`,
);
