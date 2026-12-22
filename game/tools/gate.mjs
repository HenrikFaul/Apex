#!/usr/bin/env node
// Kapufuttato (W01 4.8): a kapu-definiciok a tools/gates.json-ban vannak.
//   npm run gate                                  osszesitett gepi kapusor
//   npm run gate -- QG-CODE-01 [--profile CI]     egyetlen kapu
//   npm run gate -- all --sprint W01|W02          a sprint osszes kapuja
//   npm run gate -- QG-PERF-01 --profile CI       NOT RUN + nem nulla exit
// Bizonyitek: evidence/<sprint>/<kapu>/result.json (schemaVersion 2,
// schemas/evidence-result.schema.json). Az elso hibanal megall, de mindig
// ir result.json-t. CI profilon teljesitmeny-/latvanykapu nem adhat PASS-t.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decideGateStatus, parseGateArgs, validateEvidence } from './gate-lib.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const gateArgs = process.argv.slice(2);

// W03 kapuk: npm run gate -- QG-STAB-02 --scenario SC-CALIB-FLY | npm run gate -- W03
if (gateArgs.includes('QG-STAB-02') || gateArgs.includes('W03')) {
  const harnessArgs = gateArgs.includes('QG-STAB-02') ? ['--mode', 'fly'] : [];
  const run = spawnSync(
    process.execPath,
    [join(root, 'tools', 'w03-harness.mjs'), ...harnessArgs],
    {
      cwd: root,
      stdio: 'inherit',
    },
  );
  process.exit(run.status ?? 1);
}

const AGGREGATE_STEPS = [
  ['typecheck', 'npm run typecheck'],
  ['lint+deps+format', 'npm run lint'],
  ['deps-selftest', 'node tools/check-deps.mjs --selftest'],
  ['selftest:gates', 'npm run selftest:gates'],
  ['unit+sim tests + coverage', 'npm test'],
  ['build', 'npm run build'],
  ['manifest', 'npm run validate:manifest'],
  ['assets-check', 'npm run assets:check'],
  ['assets-license', 'npm run assets:license-report'],
  ['assets-selftest', 'npm run assets:selftest'],
  ['reproducible-build', 'npm run build:repro-check'],
  ['check-bundle', 'npm run check:bundle'],
  ['e2e-smoke', 'node tools/e2e-smoke.mjs'],
  ['perf-smoke', 'node tools/perf-smoke.mjs'],
];

function gitValue(command) {
  const run = spawnSync(command, { cwd: root, shell: true, encoding: 'utf8' });
  return run.status === 0 ? run.stdout.trim() : undefined;
}

function buildIdentity() {
  const buildJson = join(root, 'dist', 'build.json');
  if (existsSync(buildJson)) {
    try {
      const parsed = JSON.parse(readFileSync(buildJson, 'utf8'));
      return { buildId: parsed.buildId ?? 'unknown', commit: parsed.commit ?? 'nogit' };
    } catch {
      // Hibas build.json eseten a gitbol probaljuk; a hiba a build lepesben bukik ki.
    }
  }
  const sha = gitValue('git rev-parse --short=7 HEAD');
  const date = gitValue('git log -1 --format=%cd --date=format:%Y%m%d');
  return {
    buildId: sha ? `${sha}-${date ?? '00000000'}` : 'nogit-not-built',
    commit: gitValue('git rev-parse HEAD') ?? 'nogit',
  };
}

function runSteps(stepDefs) {
  const steps = [];
  let allPass = true;
  for (const [name, command] of stepDefs) {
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
  return { steps, allPass };
}

function writeEvidence({ sprint, gate, status, profile, scenario, thresholds, steps, notes }) {
  const { buildId, commit } = buildIdentity();
  const result = {
    schemaVersion: 2,
    sprint,
    gate,
    status,
    buildId,
    commit,
    timestampUtc: new Date().toISOString(),
    profile,
    hardware: `${process.platform}/${process.arch}, node ${process.version}`,
    browser: 'node',
    scenario: { id: scenario },
    measurements: {
      stepsPassed: steps.filter((s) => s.exitCode === 0).length,
      stepsTotal: steps.length,
    },
    thresholds: thresholds ?? {},
    runs: { count: 1 },
    operator: 'automata',
    attachments: [],
    steps,
    notes,
  };
  const issues = validateEvidence(result);
  if (issues.length > 0) {
    console.error(`[gate] bizonyitek-sema hiba: ${issues.join('; ')}`);
    process.exit(2);
  }
  const outDir = join(root, 'evidence', sprint, gate);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'result.json'), JSON.stringify(result, null, 2) + '\n');
  console.log(
    `[gate] ${gate} ${status} -> evidence/${sprint}/${gate}/result.json (buildId=${buildId})`,
  );
  return result;
}

function runGate(definition, profile, scenarioOverride) {
  const { steps, allPass } = runSteps(definition.steps ?? []);
  const status = decideGateStatus(definition, profile, allPass);
  writeEvidence({
    sprint: definition.sprint,
    gate: definition.id,
    status,
    profile,
    scenario: scenarioOverride ?? definition.scenario ?? 'SC-UNSPECIFIED',
    thresholds: definition.thresholds,
    steps,
    notes: definition.notes ?? '',
  });
  return status;
}

const definitions = JSON.parse(readFileSync(join(root, 'tools', 'gates.json'), 'utf8')).gates;
let parsed;
try {
  parsed = parseGateArgs(gateArgs);
} catch (error) {
  console.error(`[gate] ${error.message}`);
  process.exit(2);
}

if (parsed.gate === undefined) {
  // Osszesitett gepi kapusor (korabbi viselkedes, kibovitve): a HOLD/NOT RUN
  // tulajdonosi kapuk nem reszei, azokat kulon kell futtatni es jelenteni.
  const { steps, allPass } = runSteps(AGGREGATE_STEPS);
  writeEvidence({
    sprint: 'W01',
    gate: 'gate',
    status: allPass ? 'PASS' : 'FAIL',
    profile: parsed.profile,
    scenario: 'SC-AGGREGATE',
    thresholds: { typeAndLintErrors: 0, linesPct: 85, branchesPct: 75 },
    steps,
    notes:
      'Osszesitett gepi kapusor (W01-W04 integracio). Tulajdonosi kapuk kulon: W01-G1/G4 HOLD, ' +
      'W01-G5 NOT RUN, QG-STAB-01 HOLD (nincs bongeszos teszt). Perf HOLD: a W03 harness ' +
      'devOnly buildbe kerult (dist-harness/), az eles JS igy 577625 B, de a three.js ' +
      'WebGLRenderer onmagaban ~536 kB, tehat az 524288 B keret keretlazitas nelkul nem ' +
      'teljesitheto; dontes tulaj/W19. Lasd evidence/W01/gap-report.md.',
  });
  process.exit(allPass ? 0 : 1);
}

if (parsed.gate === 'all') {
  if (parsed.sprint === undefined) {
    console.error('[gate] az "all" modhoz --sprint Wnn kotelezo');
    process.exit(2);
  }
  const sprintGates = definitions.filter((d) => d.sprint === parsed.sprint);
  if (sprintGates.length === 0) {
    console.error(`[gate] nincs kapu-definicio a ${parsed.sprint} sprinthez`);
    process.exit(2);
  }
  let anyFail = false;
  for (const definition of sprintGates) {
    const status = runGate(definition, parsed.profile, parsed.scenario);
    if (status === 'FAIL') anyFail = true;
  }
  process.exit(anyFail ? 1 : 0);
}

const definition = definitions.find((d) => d.id === parsed.gate);
if (definition === undefined) {
  console.error(`[gate] ismeretlen kapu: ${parsed.gate} (definiciok: tools/gates.json)`);
  process.exit(2);
}
const status = runGate(definition, parsed.profile, parsed.scenario);
process.exit(status === 'PASS' ? 0 : 1);
