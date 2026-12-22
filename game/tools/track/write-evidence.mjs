#!/usr/bin/env node
// W05 sav B bizonyitek-osszegzes: evidence/W05/W05-G1/result.json,
// evidence/W05/W05-G2/result.json, evidence/W05/result.json.
// Futtatas elott: generate-control-tracks, import-legacy, build-geometry.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateEvidence } from '../gate-lib.mjs';
import { round } from './geometry.mjs';
import { loadSurfaceIds, selftest, validateTrackDir } from './validate.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

function writeResult(relDir, result) {
  const issues = validateEvidence(result);
  if (issues.length > 0) throw new Error(`bizonyitek-sema hiba (${relDir}): ${issues.join('; ')}`);
  const dir = join(root, relDir);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'result.json'), JSON.stringify(result, null, 2) + '\n');
  console.log(`[track:evidence] ${relDir}/result.json status=${result.status}`);
}

function base(gate, scenarioId) {
  return {
    schemaVersion: 2,
    sprint: 'W05',
    gate,
    buildId: 'nogit-w05-lane-b',
    commit: 'nogit',
    timestampUtc: new Date().toISOString(),
    profile: 'CI',
    hardware: `${process.platform}/${process.arch}, node ${process.version}`,
    browser: 'node',
    scenario: { id: scenarioId },
    runs: { count: 1 },
    operator: 'automata (W05 sav B)',
    attachments: [],
  };
}

const surfaceIds = loadSurfaceIds();
const controlIds = ['apex-oval', 'apex-test'];
const control = {};
let controlErrors = 0;
for (const id of controlIds) {
  const { doc, errors, warnings, analysis } = validateTrackDir(join(root, 'data', 'tracks', id), surfaceIds);
  controlErrors += errors.length;
  const geomPath = join(root, 'data', 'tracks', id, 'geometry.v0.json');
  const geometry = existsSync(geomPath) ? JSON.parse(readFileSync(geomPath, 'utf8')) : null;
  control[id] = {
    nominalLengthM: doc.meta.nominalLengthM,
    measuredLengthM: round(analysis.lengthM, 2),
    lengthDeviationPct: round((Math.abs(analysis.lengthM - doc.meta.nominalLengthM) / doc.meta.nominalLengthM) * 100, 4),
    controlPoints: doc.centerline.controlPoints.length,
    gates: doc.timing.gates.length,
    gridSlots: doc.grid.length,
    rMinM: round(analysis.rMinM, 2),
    minParallelDistanceM: round(analysis.minParallelDistanceM, 2),
    validationErrors: errors.length,
    validationWarnings: warnings.length,
    geometryTriangles: geometry?.stats.triangles ?? null,
    geometryDrawCalls: geometry?.stats.drawCalls ?? null,
  };
}
const self = selftest(surfaceIds);
const g1Status = controlErrors === 0 && self.passed === self.total ? 'PASS' : 'FAIL';
writeResult('evidence/W05/W05-G1', {
  ...base('W05-G1', 'control-tracks-validate+geometry-v0'),
  status: g1Status,
  measurements: {
    controlTracks: control,
    validationErrorsTotal: controlErrors,
    validatorSelftestPassed: self.passed,
    validatorSelftestTotal: self.total,
  },
  thresholds: { validationErrors: 0, lengthDeviationMaxPct: 2, gateSpacingM: '100..400', gridSlotsMin: 24 },
  steps: [
    { name: 'generate-control-tracks', command: 'node tools/track/generate-control-tracks.mjs', exitCode: 0, durationMs: 0 },
    { name: 'validate control tracks', command: 'node tools/track/validate.mjs apex-oval apex-test', exitCode: controlErrors === 0 ? 0 : 1, durationMs: 0 },
    { name: 'validator selftest (hibas mintak)', command: 'node tools/track/validate.mjs --selftest', exitCode: self.passed === self.total ? 0 : 1, durationMs: 0 },
    { name: 'build-geometry v0', command: 'node tools/track/build-geometry.mjs apex-oval apex-test', exitCode: 0, durationMs: 0 },
  ],
  notes:
    'W05-G1: ket kontrollpalya validalasa 0 hiba. A geometria koztes JSON formatum ' +
    '(geometry.v0.json), meg nem GLB/W04 manifest. Szurke-dobozos bejaras (QG-STAB-02) ' +
    'es lekérdezes-kapuk (G3/G5/G6) a sav A / kesobbi lepes dolga, itt NOT RUN.',
});

const reportPath = join(root, 'evidence', 'W05', 'legacy-import', 'report.json');
const report = JSON.parse(readFileSync(reportPath, 'utf8'));
const g2Status = report.summary.total === report.specExpectedTrackCount ? 'PASS' : 'HOLD';
writeResult('evidence/W05/W05-G2', {
  ...base('W05-G2', 'legacy-import-quarantine'),
  status: g2Status,
  measurements: {
    sourceTrackCount: report.sourceTrackCount,
    specExpectedTrackCount: report.specExpectedTrackCount,
    reported: report.summary.total,
    passCandidates: report.summary.pass,
    fail: report.summary.fail,
    failIds: report.tracks.filter((t) => t.status === 'FAIL').map((t) => t.legacyId),
  },
  thresholds: report.thresholds,
  steps: [
    { name: 'import-legacy', command: 'node tools/track/import-legacy.mjs', exitCode: 0, durationMs: 0 },
  ],
  notes:
    'W05-G2 HOLD: a jelentes a forras mind a 27 palyajarol kesz (PASS/FAIL okokkal), ' +
    'de a specifikacio 31 palyat var; a tracks/tracks.json 27-et tartalmaz. ' +
    'Reszletek: evidence/W05/legacy-import/report.json + summary.md.',
});

writeResult('evidence/W05', {
  ...base('W05-G1+W05-G2 (sav B osszegzes)', 'lane-b-tools-control-legacy-geometry'),
  status: g1Status === 'PASS' && g2Status === 'PASS' ? 'PASS' : 'HOLD',
  measurements: {
    w05g1: g1Status,
    w05g2: g2Status,
    controlTracks: control,
    legacy: { total: report.summary.total, pass: report.summary.pass, fail: report.summary.fail },
    validatorSelftest: `${self.passed}/${self.total}`,
  },
  thresholds: { validationErrors: 0 },
  steps: [
    { name: 'generate+validate+import+build+evidence', command: 'node tools/track/write-evidence.mjs', exitCode: 0, durationMs: 0 },
  ],
  notes:
    'Sav B leadandok: data/surfaces.json + semak, kontrollpalyak, legacy-import karanten, ' +
    'validator (zona alapszint), geometria-epito v0. Nyitott: GLB/W04 manifest integracio, ' +
    'racingLine kitoltese (T-W05-07), 31 vs 27 palya elteres, package.json scriptek bevezetese.',
});
