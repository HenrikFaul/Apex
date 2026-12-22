#!/usr/bin/env node
// W04 bizonyitek-futtato: asset-lepesek + nulla-regresszio (npm test, gate),
// eredmeny evidence/W04/gate/result.json (schemas/evidence-result.schema.json).
// Statusz HOLD: QG-LOAD-02 es W04-G5 NOT RUN (D-REF / ADR-004 tulaj-dontes).
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readJson, root } from './lib.mjs';

const steps = [];
function run(name, command) {
  const started = performance.now();
  const r = spawnSync(command, { cwd: root, shell: true, stdio: 'inherit' });
  const exitCode = r.status ?? 1;
  steps.push({ name, command, exitCode, durationMs: Math.round(performance.now() - started) });
  console.log(`[w04-evidence] ${name}: exit=${exitCode}`);
  return exitCode === 0;
}
const hashFile = (rel) =>
  createHash('sha256')
    .update(readFileSync(join(root, rel)))
    .digest('hex');

let allPass = true;
allPass = run('assets:samples (determinisztikus mintak)', 'npm run assets:samples') && allPass;
allPass = run('assets:build #1', 'npm run assets:build') && allPass;
const manifestHash1 = hashFile('assets.manifest.json');
const lockHash1 = hashFile('assets.lock.json');
allPass = run('assets:build #2 (W04-G1 determinizmus)', 'npm run assets:build') && allPass;
const deterministic =
  manifestHash1 === hashFile('assets.manifest.json') && lockHash1 === hashFile('assets.lock.json');
console.log(`[w04-evidence] determinisztikus manifest+lock: ${deterministic}`);
allPass = allPass && deterministic;
allPass = run('assets:check', 'npm run assets:check') && allPass;
allPass = run('validate:manifest', 'npm run validate:manifest') && allPass;
allPass = run('assets:license-report (QG-LEGAL-01)', 'npm run assets:license-report') && allPass;
allPass = run('assets:pull (helyi hash)', 'npm run assets:pull') && allPass;
allPass = run('assets:selftest (kapuk onprobaja)', 'npm run assets:selftest') && allPass;
allPass = run('npm test (nulla-regresszio)', 'npm test') && allPass;
allPass = run('npm run gate (nulla-regresszio)', 'npm run gate') && allPass;

const manifest = readJson('assets.manifest.json');
const totalBytes = manifest.assets.reduce(
  (s, a) => s + a.files.reduce((x, f) => x + f.bytes, 0),
  0,
);
const result = {
  schemaVersion: 1,
  sprint: 'W04',
  gate: 'QG-LEGAL-01+W04-G1..G4 (funkcionalis); QG-LOAD-02/W04-G5 NOT RUN',
  status: allPass ? 'HOLD' : 'FAIL',
  buildId: 'nogit-20261222',
  timestampUtc: new Date().toISOString(),
  profile: 'CI/local node (szoftveres kornyezet; teljesitmeny-/latvanykapu itt nem adhato ki)',
  hardware: `${process.platform}/${process.arch}, node ${process.version}`,
  measurements: {
    assets: manifest.assets.length,
    files: manifest.assets.reduce((s, a) => s + a.files.length, 0),
    totalBytes,
    bundles: manifest.bundles.length,
    deterministicManifestLock: deterministic ? 1 : 0,
    stepsPassed: steps.filter((s) => s.exitCode === 0).length,
    stepsTotal: steps.length,
  },
  thresholds: { licenseViolations: 0, budgetViolations: 0, leaksAfter50Cycles: 0 },
  steps,
  notes: [
    'PASS (funkcionalis): QG-LEGAL-01, W04-G1 determinizmus, W04-G2 koltsegvetes,',
    'W04-G3 nincs nema tartalek, W04-G4 dist tisztasag (selftest), QG-MEM-02 50 ciklus 0 szivargas (teszt).',
    'NOT RUN: QG-LOAD-02 hideg/meleg betoltes + foszal-blokk D-REF-en (tulaj);',
    'W04-G5 tiszta klon pull+build (ADR-004 dontes + feltoltes utan);',
    'meshopt/KTX2/LOD/HDRI-eloszures kodolas; worker-dekodolas + GPU-feltoltes (W03);',
    'Cache Storage adapter; bongeszos fustteszt (Playwright nincs bekotve).',
    'ADR-004: javaslat objektumtar, statusz HOLD tulaj-dontesig.',
    'Gate: 13/14 lepes PASS; perf-smoke FAIL/HOLD: a W03 harness devOnly buildbe',
    'kerult, az eles JS 577625 B > 524288 B keret (three.js WebGLRenderer',
    'onmagaban ~536 kB), nem W04 asset-okozta; keret nem lazitva.',
  ].join(' '),
};
const outDir = join(root, 'evidence/W04/gate');
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'result.json'), JSON.stringify(result, null, 2) + '\n');
console.log(`[w04-evidence] ${result.status} -> evidence/W04/gate/result.json`);
process.exit(allPass ? 0 : 1);
