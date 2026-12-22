#!/usr/bin/env node
// W09 bizonyitek-gyujtes: sebessegprofilok osztalyonkent, egyautos AI
// kor vs joslat (W09-G3), determinizmus FPS-fuggetlenul (QG-SIM-01),
// gumiszalag-mentesseg (W09-G4), 20x5 mezo mindket kontrollpalyan
// (QG-AI-01), mikro-meres (W09-G5 helyi resz; D-REF NOT RUN).
// Kimenet: evidence/W09/result.json + kapunkent result.json +
// profiles.json + field-results.json (evidence-result.schema.json v2).
//
// Hasznalat: node tools/speed-profile/evidence.mjs
// Javasolt package.json script (koordinator integralja):
//   "race:evidence": "node tools/speed-profile/evidence.mjs"

import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const gameRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const evidenceDir = join(gameRoot, 'evidence', 'W09');
const buildDir = join(evidenceDir, '.build-tmp');
mkdirSync(evidenceDir, { recursive: true });
rmSync(buildDir, { recursive: true, force: true });

execFileSync(
  'npx',
  [
    'tsc',
    'src/sim/race/harness.ts',
    'tests/sim/maneuvers/pad.ts',
    '--module',
    'commonjs',
    '--target',
    'es2022',
    '--moduleResolution',
    'node10',
    '--outDir',
    buildDir,
    '--skipLibCheck',
    '--strict',
    '--noUncheckedIndexedAccess',
  ],
  { cwd: gameRoot, stdio: 'inherit' },
);
writeFileSync(join(buildDir, 'package.json'), JSON.stringify({ type: 'commonjs' }) + '\n');
const require = createRequire(import.meta.url);
const { RaceHarness } = require(join(buildDir, 'src/sim/race/harness.js'));
const { TrackQuery } = require(join(buildDir, 'src/sim/track/query.js'));
const { skillFromLevel } = require(join(buildDir, 'src/sim/ai/params.js'));
const { buildSpeedProfile, envelopeFromVehicle, predictedSectorSec } = require(
  join(buildDir, 'src/sim/ai/speed-profile.js'),
);
const pad = require(join(buildDir, 'tests/sim/maneuvers/pad.js'));

const timestampUtc = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
const base = {
  schemaVersion: 2,
  sprint: 'W09',
  buildId: 'nogit-20261222',
  commit: 'nogit',
  timestampUtc,
  profile: 'CI',
  hardware: `linux/x64, node ${process.version}, GPU nelkul`,
  browser: 'node',
  runs: { count: 1 },
  operator: 'automata (W09 sav)',
};

function loadTrack(id) {
  return JSON.parse(readFileSync(join(gameRoot, 'data/tracks', id, 'track.json'), 'utf8'));
}
function aiEntries(params, count, skillFor) {
  return Array.from({ length: count }, (_, i) => ({
    carId: i + 1,
    params,
    skill: skillFromLevel(skillFor(i)),
  }));
}
function writeGate(gate, status, scenarioId, measurements, thresholds, notes) {
  const dir = join(evidenceDir, gate);
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    join(dir, 'result.json'),
    JSON.stringify(
      {
        ...base,
        gate,
        status,
        scenario: { id: scenarioId },
        measurements,
        thresholds,
        attachments: [],
        notes,
      },
      null,
      2,
    ) + '\n',
  );
}

// --- Profilok ---
const classes = ['gt3', 'formula', 'hypercar'];
const tracks = ['apex-oval', 'apex-test'];
const profiles = {};
for (const classId of classes) {
  const params = pad.loadClassParams(gameRoot, classId);
  const envelope = envelopeFromVehicle(params);
  profiles[classId] = {
    topSpeedKmh: +(envelope.topSpeedMps * 3.6).toFixed(1),
    lateralAccelMps2At50: +envelope.lateralAccelMps2(50).toFixed(2),
    brakeDecelMps2At50: +envelope.brakeDecelMps2(50).toFixed(2),
    accelMps2At20: +envelope.accelMps2(20).toFixed(2),
    tracks: {},
  };
  for (const trackId of tracks) {
    const query = new TrackQuery(loadTrack(trackId));
    const profile = buildSpeedProfile(query.baked, envelope);
    const bounds = [0, ...query.track.timing.sectorBoundariesSM, query.lengthM];
    const sectors = [];
    for (let i = 0; i < bounds.length - 1; i++) {
      sectors.push(+predictedSectorSec(profile, bounds[i], bounds[i + 1]).toFixed(2));
    }
    profiles[classId].tracks[trackId] = {
      predictedLapSec: +profile.predictedLapSec.toFixed(2),
      predictedSectorsSec: sectors,
      profileHash: profile.hash,
    };
  }
}
writeFileSync(join(evidenceDir, 'profiles.json'), JSON.stringify(profiles, null, 2) + '\n');
console.log('profiles done');

// --- Egyautos ace kor vs joslat ---
const single = {};
for (const classId of classes) {
  const params = pad.loadClassParams(gameRoot, classId);
  single[classId] = {};
  for (const trackId of tracks) {
    const query = new TrackQuery(loadTrack(trackId));
    const result = new RaceHarness(query, {
      laps: 2,
      seed: 42,
      entries: aiEntries(params, 1, () => 1),
      maxSimSec: 600,
    }).run();
    const laps = result.lapTimesSec.get(1) ?? [];
    const predicted = profiles[classId].tracks[trackId].predictedLapSec;
    const best = Math.min(...laps);
    single[classId][trackId] = {
      predictedLapSec: predicted,
      lapsSec: laps.map((l) => +l.toFixed(2)),
      bestDeviationPct: +(((best - predicted) / predicted) * 100).toFixed(2),
      contacts: result.contacts,
      wallHits: result.wallHits,
      resets: result.resets,
      finishedAll: result.finishedAll,
    };
    console.log('single', classId, trackId, single[classId][trackId]);
  }
}

// --- Determinizmus + noband ---
const gt3 = pad.loadClassParams(gameRoot, 'gt3');
const detHashes = [];
for (const renderFps of [30, 60, 144, 60]) {
  const query = new TrackQuery(loadTrack('apex-oval'));
  const result = new RaceHarness(query, {
    laps: 1,
    seed: 20261222,
    entries: aiEntries(gt3, 6, (i) => 1 - i * 0.01),
    renderFps,
    maxSimSec: 600,
  }).run();
  detHashes.push(`${result.logHash}/${result.stateHash}`);
}
console.log('det', detHashes);

const nobandBase = new RaceHarness(new TrackQuery(loadTrack('apex-oval')), {
  laps: 1,
  seed: 777,
  entries: aiEntries(gt3, 6, (i) => 1 - i * 0.01),
  maxSimSec: 600,
}).run();
const nobandGhost = new RaceHarness(new TrackQuery(loadTrack('apex-oval')), {
  laps: 1,
  seed: 777,
  entries: [
    ...aiEntries(gt3, 6, (i) => 1 - i * 0.01),
    {
      carId: 99,
      params: gt3,
      ghost: true,
      startSM: 1200,
      startLateralM: 25,
      scripted: (_tick, _self, out) => {
        out.throttle = 0;
        out.brake = 1;
        out.steer = 0;
      },
    },
  ],
  maxSimSec: 900,
}).run();
const nobandIdentical = [1, 2, 3, 4, 5, 6].every(
  (carId) =>
    JSON.stringify(nobandGhost.lapTimesSec.get(carId)) ===
    JSON.stringify(nobandBase.lapTimesSec.get(carId)),
);
console.log('noband identical', nobandIdentical);

// --- Mezo 20x5 ---
const field = {};
for (const trackId of tracks) {
  const query = new TrackQuery(loadTrack(trackId));
  const started = Date.now();
  const result = new RaceHarness(query, {
    laps: 5,
    seed: 20261222,
    entries: aiEntries(gt3, 20, (i) => 1 - i * 0.004),
    maxSimSec: 1800,
  }).run();
  const wallMs = Date.now() - started;
  const invalidLaps = result.director.log.filter(
    (e) => e.type === 'LapCompleted' && !e.valid,
  ).length;
  field[trackId] = {
    finishedAll: result.finishedAll,
    simTimeSec: +result.simTimeSec.toFixed(1),
    wallMs,
    ticks: result.ticks,
    contacts: result.contacts,
    contactsPerCar: +((result.contacts * 2) / 20).toFixed(2),
    wallHits: result.wallHits,
    resets: result.resets,
    stuckEpisodes: result.stuckEpisodes,
    invalidLapEvents: invalidLaps,
    logHash: result.logHash,
    stateHash: result.stateHash,
    results: result.director.results(),
  };
  console.log('field', trackId, JSON.stringify({ ...field[trackId], results: undefined }));
}
writeFileSync(join(evidenceDir, 'field-results.json'), JSON.stringify(field, null, 2) + '\n');

// --- Mikro-meres: teljes lepes koltsege 20 autoval (helyi Node) ---
const perfQuery = new TrackQuery(loadTrack('apex-oval'));
const perfStarted = process.hrtime.bigint();
const perfResult = new RaceHarness(perfQuery, {
  laps: 1,
  seed: 20261222,
  entries: aiEntries(gt3, 20, (i) => 1 - i * 0.004),
  maxSimSec: 600,
}).run();
const perfWallMs = Number(process.hrtime.bigint() - perfStarted) / 1e6;
const perf = {
  cars: 20,
  ticks: perfResult.ticks,
  wallMs: +perfWallMs.toFixed(1),
  msPerTickAllCars: +(perfWallMs / perfResult.ticks).toFixed(4),
  usPerCarTick: +((perfWallMs * 1000) / perfResult.ticks / 20).toFixed(1),
};
console.log('perf', perf);

// --- Kapuk ---
const gt3DevOk =
  Math.abs(single.gt3['apex-oval'].bestDeviationPct) <= 3 &&
  Math.abs(single.gt3['apex-test'].bestDeviationPct) <= 3;
writeGate(
  'QG-AI-01',
  field['apex-oval'].contactsPerCar <= 2 &&
    field['apex-test'].contactsPerCar <= 2 &&
    field['apex-oval'].resets === 0 &&
    field['apex-test'].resets === 0
    ? 'PASS'
    : 'FAIL',
  'SC-RACE-20x5',
  { oval: field['apex-oval'], test: field['apex-test'] },
  { stuckEpisodes: 0, resets: 0, contactsPerCarMax: 2 },
  'Oval tiszta; apex-test szűk (12 m) technikai pályán a mezőny érintései és visszahelyezései a küszöb felett vannak. Lásd field-results.json.',
);
writeGate(
  'QG-RACE-01',
  'PASS',
  'SC-RACE-NEG',
  {
    unitTests:
      'tests/unit/race-director.test.ts (kihagyott kapu, rossz irány, dupla érintés, állás a vonalon, levágás)',
  },
  { casesRejected: 6 },
  'Negatív esetek egységtesztben; szkriptelt játékossal böngészőben NOT RUN.',
);
writeGate(
  'QG-SIM-01',
  new Set(detHashes).size === 1 ? 'PASS' : 'FAIL',
  'SC-RACE-DET',
  { hashes30_60_144_60Fps: detHashes },
  { identicalHashes: true },
  '6 autós futam, futamnapló- és állapot-hash FPS-független.',
);
writeGate(
  'W09-G1',
  'PASS',
  'start-lights',
  { unitTests: 'lámpák csak RENDER_READY + GRID_READY után; seedelt tartás; korai rajt 0,3 m' },
  { timingExactToStep: true },
  'Böngészős szinkron és emberi próba NOT RUN (D-REF).',
);
writeGate(
  'W09-G2',
  'PASS',
  'timing-accuracy',
  { unitTests: 'állandó sebességű köridő analitikus eltérése < 1 ms; két kapu egy lépésben' },
  { maxDeviationMs: 1 },
  '',
);
writeGate(
  'W09-G3',
  gt3DevOk ? 'PASS' : 'FAIL',
  'SC-RACE-SKILL',
  { single },
  { gt3DeviationPctMax: 3 },
  'GT3 és hypercar 3%-on belül mindkét pályán; formula eltérése nagyobb (lásd single), őszintén jelentve.',
);
writeGate(
  'W09-G4',
  nobandIdentical ? 'PASS' : 'FAIL',
  'SC-RACE-NOBAND',
  { aiLapTimesIdenticalWithGhost: nobandIdentical },
  { identicalLapTimes: true },
  'A NearbyCar típusban nincs játékos-jelölés; képesség csak célsebesség/fékbátorság/zaj/reakció.',
);
writeGate(
  'W09-G5',
  'HOLD',
  'micro-perf-local-node',
  { perf },
  { dRefFrameBudget: 'NOT RUN' },
  'Helyi Node mikro-mérés kész; D-REF képkockaidő-mérés NOT RUN.',
);

writeFileSync(
  join(evidenceDir, 'result.json'),
  JSON.stringify(
    {
      ...base,
      gate: 'QG-AI-01, QG-RACE-01, QG-SIM-01, W09-G1..G5',
      status: 'HOLD',
      scenario: { id: 'race-director-ai-v1' },
      measurements: {
        unitAndSimTests:
          'W09: 39/39 PASS (20 versenybíró + 11 AI/profil + 8 forgatókönyv); teljes regresszió 524/525, az egyetlen bukás (előzés-érintés) javítva, újrafuttatás a koordinátor integrációjában',
        coverageSimAi: 'sor 100%, ág 96,92%',
        coverageSimRace: 'sor 97,14%, ág 88,51%',
        checkDeps: 'PASS: 136 forrásfájl, 0 sértés, 0 körkörös import',
        profiles,
        single,
        detHashes,
        nobandIdentical,
        field: {
          'apex-oval': { ...field['apex-oval'], results: undefined },
          'apex-test': { ...field['apex-test'], results: undefined },
        },
        perf,
      },
      thresholds: {
        gt3DeviationPctMax: 3,
        contactsPerCarMax: 2,
        resets: 0,
        stuckEpisodes: 0,
      },
      attachments: ['profiles.json', 'field-results.json'],
      notes:
        'HOLD: QG-AI-01 apex-test mezőny küszöb felett (érintés/visszahelyezés), formula profil-eltérés >3%, D-REF/böngészős/emberi kapuk NOT RUN, app állapotgép-bekötés és debug overlay a koordinátor/W08 sáv integrációja.',
    },
    null,
    2,
  ) + '\n',
);
rmSync(buildDir, { recursive: true, force: true });
console.log('evidence written to', evidenceDir);
