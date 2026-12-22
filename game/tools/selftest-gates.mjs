#!/usr/bin/env node
// A kapuk onprobaja (W01 4.9, W01-G2): minden gepi szabalyhoz szandekosan
// hibas minta tartozik a tests/fixtures/violations alatt; a szkript akkor
// zold, ha minden ellenorzo elbukik a vart hibaval a sajat mintajan.
// Uj gepi szabaly csak a hozza tartozo hibas mintaval egyutt veheto fel.
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';
import { checkSource, findCycles } from './check-deps.mjs';
import { decideGateStatus, validateEvidence } from './gate-lib.mjs';
import { forbiddenHits } from './check-legacy-untouched.mjs';
import { licenseErrors, manifestErrors } from './assets/lib.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const fixtures = join(root, 'tests', 'fixtures', 'violations');
const results = [];

function check(name, ok, detail) {
  results.push({ name, ok, detail });
  console.log(`  ${ok ? 'PASS' : 'FAIL'} ${name}: ${detail}`);
}

function readFixture(name) {
  return readFileSync(join(fixtures, name), 'utf8');
}

// 1. Fuggosegi szabaly mintai (check-deps).
{
  const errors = checkSource('src/sim/vehicle/x.ts', readFixture('sim-imports-three.ts'));
  check(
    'sim-imports-three',
    errors.some((e) => e.includes('three')),
    errors.join('; '),
  );
}
{
  const errors = checkSource('src/sim/vehicle/x.ts', readFixture('math-random-in-sim.ts'));
  check(
    'math-random-in-sim',
    errors.some((e) => e.includes('Math.random')),
    errors.join('; '),
  );
}
{
  // W07 9: fali ora a sim/input alatt, DOM a segedretegben.
  const errors = checkSource('src/sim/input/x.ts', readFixture('wall-clock-in-sim-input.ts'));
  check(
    'wall-clock-in-sim-input',
    errors.some((e) => e.includes('performance.now')),
    errors.join('; '),
  );
}
{
  const errors = checkSource('src/sim/assist/x.ts', readFixture('dom-in-sim-assist.ts'));
  check(
    'dom-in-sim-assist',
    errors.some((e) => e.includes('document')),
    errors.join('; '),
  );
}
{
  const cycles = findCycles(
    new Map([
      [
        'tests/fixtures/violations/circular-import/a.ts',
        ['tests/fixtures/violations/circular-import/b.ts'],
      ],
      [
        'tests/fixtures/violations/circular-import/b.ts',
        ['tests/fixtures/violations/circular-import/a.ts'],
      ],
    ]),
  );
  check('circular-import', cycles.length === 1, cycles.map((c) => c.join(' -> ')).join('; '));
}

// 2. Lint-szabaly mintai (ESLint API, a minta a core retegre vetitve).
const eslint = new ESLint({ cwd: root });
async function lintFixture(name, virtualPath, expectedRule) {
  const [result] = await eslint.lintText(readFixture(name), { filePath: join(root, virtualPath) });
  const rules = result.messages.map((m) => m.ruleId);
  check(name, rules.includes(expectedRule), `szabalyok: ${rules.join(', ') || '(egy sem)'}`);
}
await lintFixture('empty-catch.ts', 'src/core/__fixture_empty_catch.ts', 'no-empty');
await lintFixture(
  'any-in-core.ts',
  'src/core/__fixture_any.ts',
  '@typescript-eslint/no-explicit-any',
);
await lintFixture('long-function.ts', 'src/core/__fixture_long.ts', 'max-lines-per-function');
await lintFixture('import-with-extension.ts', 'src/core/__fixture_ext.ts', 'no-restricted-syntax');

// 3. Manifest mintak (W04 ellenorzo, fajl-ellenorzes nelkul).
{
  const manifest = JSON.parse(readFixture('manifest-wrong-hash.json'));
  const { errors } = manifestErrors(manifest, { checkFiles: false });
  check(
    'manifest-wrong-hash',
    errors.some((e) => e.includes('sha256')),
    errors.join('; '),
  );
}
{
  const fixture = JSON.parse(readFixture('manifest-nc-license.json'));
  const { errors } = licenseErrors(fixture.registry, fixture.manifest);
  check(
    'manifest-nc-license',
    errors.some((e) => e.includes('nem terjesztheto')),
    errors.join('; '),
  );
}

// 4. Legacy-or minta.
{
  const hits = forbiddenHits(['index.html', 'game/src/main.ts', 'lib/x.js']);
  check('legacy-untouched', hits.length === 2, `talalatok: ${hits.join(', ')}`);
}

// 5. Kapufuttato dontesi szabalyai.
{
  const status = decideGateStatus({ kind: 'perf' }, 'CI', true);
  check('perf-gate-ci-not-run', status === 'NOT RUN', `statusz: ${status}`);
  const owner = decideGateStatus({ kind: 'owner', holdStatus: 'NOT RUN' }, 'CI', true);
  check('owner-gate-not-pass', owner === 'NOT RUN', `statusz: ${owner}`);
  const issues = validateEvidence({
    schemaVersion: 2,
    gate: 'QG-PERF-01',
    profile: 'CI',
    status: 'PASS',
  });
  check('evidence-schema-rejects', issues.length >= 3, issues.join('; '));
}

const failed = results.filter((r) => !r.ok);
if (failed.length > 0) {
  console.error(`selftest:gates FAIL: ${failed.length}/${results.length} minta nem bukott el.`);
  process.exit(1);
}
console.log(`selftest:gates PASS: ${results.length}/${results.length} hibas minta elkapva.`);
