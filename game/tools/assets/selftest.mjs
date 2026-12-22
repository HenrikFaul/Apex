#!/usr/bin/env node
// Kapuk onprobaja (W04 9: selftest:gates bovites): bizonyitja, hogy a
// koltsegvetes-, licenc-, marka-, karanten- es devOnly-ellenorzes tud bukni.
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { licenseErrors, manifestErrors, readJson, root } from './lib.mjs';

let failures = 0;
function expectDetected(name, errors) {
  if (errors.length > 0) console.log(`  selftest ${name}: helyesen bukik (${errors[0]})`);
  else {
    failures += 1;
    console.error(`  selftest ${name}: NEM bukott - kapu hibas!`);
  }
}
function expectClean(name, errors) {
  if (errors.length === 0) console.log(`  selftest ${name}: helyesen tiszta`);
  else {
    failures += 1;
    console.error(`  selftest ${name}: varatlan hiba: ${errors.join('; ')}`);
  }
}

const manifest = readJson('assets.manifest.json');
const registry = readJson('LICENSES.json');
expectClean('valodi manifest+licenc', [
  ...manifestErrors(manifest).errors,
  ...licenseErrors(registry, manifest).errors,
]);

// Koltsegvetes-serto koteg (W04-G2)
const overBudget = JSON.parse(JSON.stringify(manifest));
overBudget.bundles[0].byteLimitDesktop = 1;
expectDetected(
  'koltsegvetes-serto koteg',
  manifestErrors(overBudget, { checkFiles: false }).errors,
);

// Nem terjesztheto licenc + hianyzo bizonyitek + marka hivatkozas nelkul (QG-LEGAL-01)
const badRegistry = JSON.parse(JSON.stringify(registry));
badRegistry.licenses[0].redistributionAllowed = false;
badRegistry.licenses[0].proofFile = 'docs/licenses/nincs-ilyen.txt';
badRegistry.licenses[0].containsRealBrand = true;
delete badRegistry.licenses[0].brandLicenseRef;
expectDetected(
  'nem terjesztheto/marka/bizonyitek nelkul',
  licenseErrors(badRegistry, manifest).errors,
);

// Karanten-asset a manifestben
const quarantined = JSON.parse(JSON.stringify(manifest));
quarantined.assets[0].id = 'legacy-vehicle-models';
expectDetected('karanten-asset', licenseErrors(registry, quarantined).errors);

// devOnly / karanten az eles csomagban (W04-G4): dist atvizsgalas, ha van build.
const distAssets = join(root, 'dist/assets');
if (existsSync(distAssets)) {
  const devOnlyPaths = new Set(
    manifest.assets.filter((a) => a.devOnly).flatMap((a) => a.files.map((f) => f.path)),
  );
  const found = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else found.push(relative(join(root, 'dist'), p).replaceAll('\\', '/'));
    }
  };
  walk(distAssets);
  const leaked = found.filter((f) => devOnlyPaths.has(f) || f.includes('legacy-'));
  expectClean(
    `dist tiszta devOnly/karantentol (${found.length} fajl)`,
    leaked.map((f) => `dist-ben: ${f}`),
  );
} else {
  console.log('  selftest dist-atvizsgalas: NOT RUN (nincs dist build)');
}

if (failures > 0) {
  console.error(`assets:selftest FAIL (${failures})`);
  process.exit(1);
}
console.log('assets:selftest PASS: minden kapu bizonyitottan tud bukni.');
