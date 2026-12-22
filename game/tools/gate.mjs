#!/usr/bin/env node
// W01 kapu: statikus -> egyseg/sim -> build -> manifest -> fust -> perf sorrendben
// (KOZOS_ALAP 6). Bizonyitek: evidence/W01/gate/result.json (schemas/evidence-result.schema.json).
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const STEPS = [
  ['typecheck', 'npm run typecheck'],
  ['lint+deps', 'npm run lint'],
  ['deps-selftest', 'node tools/check-deps.mjs --selftest'],
  ['unit+sim tests', 'npm test'],
  ['build', 'npm run build'],
  ['manifest', 'npm run validate:manifest'],
  ['e2e-smoke', 'node tools/e2e-smoke.mjs'],
  ['perf-smoke', 'node tools/perf-smoke.mjs'],
];

const steps = [];
let allPass = true;
for (const [name, command] of STEPS) {
  const started = performance.now();
  const run = spawnSync(command, { cwd: root, shell: true, stdio: 'inherit' });
  const durationMs = Math.round(performance.now() - started);
  const exitCode = run.status ?? 1;
  steps.push({ name, command, exitCode, durationMs });
  console.log(`[gate] ${name}: exit=${exitCode} (${durationMs} ms)`);
  if (exitCode !== 0) {
    allPass = false;
    break;
  }
}

// Build-azonosito a dist bundle-bol (beégetett), ha megtalalhato.
let buildId = 'unknown';
const distIndex = join(root, 'dist', 'index.html');
if (existsSync(distIndex)) {
  const html = readFileSync(distIndex, 'utf8');
  const m = html.match(/assets\/[^"]+\.js/);
  if (m) {
    const js = readFileSync(join(root, 'dist', m[0]), 'utf8');
    const id = js.match(/\b(?:[0-9a-f]{7,40}|nogit)-\d{8}\b/);
    if (id) buildId = id[0];
  }
}

const result = {
  schemaVersion: 1,
  sprint: 'W01',
  gate: 'QG-CODE-01+QG-BUILD-01 (vaz)',
  status: allPass ? 'PASS' : 'FAIL',
  buildId,
  timestampUtc: new Date().toISOString(),
  profile: 'CI/local node (szoftveres kornyezet; teljesitmeny-/latvanykapu itt nem adhato ki)',
  hardware: `${process.platform}/${process.arch}, node ${process.version}`,
  measurements: {
    stepsPassed: steps.filter((s) => s.exitCode === 0).length,
    stepsTotal: STEPS.length,
  },
  thresholds: { typeAndLintErrors: 0 },
  steps,
  notes:
    'Bongeszo (Playwright) es legacy-alapvonal D-REF meres: NOT RUN, tulajdonosi gepre hatravan.',
};
const outDir = join(root, 'evidence', 'W01', 'gate');
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'result.json'), JSON.stringify(result, null, 2) + '\n');
console.log(`[gate] ${result.status} -> evidence/W01/gate/result.json (buildId=${buildId})`);
process.exit(allPass ? 0 : 1);
