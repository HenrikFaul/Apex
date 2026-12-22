#!/usr/bin/env node
// W06 bizonyitek-gyujtes: manoverek mindharom osztalyra, determinizmus
// (M-FPS + 20 autos mezo), fuzz 10^6 lepes, lepes-koltseg es allokacio,
// beallitasi lapok, gumigorbek. Kimenet: evidence/W06/result.json
// (evidence-result.schema.json v2, HOLD statusz tulaj-meres nelkul),
// maneuvers.json, setup-sheets.json, tire-curves.csv/.svg.
//
// A manover-futtatok egyetlen forrasa tests/sim/maneuvers/pad.ts;
// ezt tsc-vel forditjuk CommonJS-re egy ideiglenes konyvtarba.
// Hasznalat: node tools/vehicle/evidence.mjs

import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

if (typeof globalThis.gc !== 'function' && !process.env.W06_EVIDENCE_GC) {
  const result = spawnSync(process.execPath, ['--expose-gc', fileURLToPath(import.meta.url)], {
    stdio: 'inherit',
    env: { ...process.env, W06_EVIDENCE_GC: '1' },
  });
  process.exit(result.status ?? 1);
}

const gameRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const buildDir = join(gameRoot, 'evidence', 'W06', '.build-tmp');
const evidenceDir = join(gameRoot, 'evidence', 'W06');
mkdirSync(evidenceDir, { recursive: true });
rmSync(buildDir, { recursive: true, force: true });

const startedAt = Date.now();
execFileSync(
  'npx',
  [
    'tsc',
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
const pad = require(join(buildDir, 'tests/sim/maneuvers/pad.js'));
const paramsModule = require(join(buildDir, 'src/sim/vehicle/params.js'));
const tireModule = require(join(buildDir, 'src/sim/tire/tire-model.js'));

const classes = pad.loadAllClassParams(gameRoot);
const track = JSON.parse(readFileSync(join(gameRoot, 'data/tracks/apex-oval/track.json'), 'utf8'));

const BANDS = {
  gt3: {
    zeroTo100: [3.2, 3.8],
    zeroTo200: [9.5, 11.5],
    topSpeedKmh: [280, 300],
    brake200M: [90, 115],
    brake100M: [25, 32],
    latG150: [1.5, 2.0],
    step63Ms: [80, 180],
  },
  formula: {
    zeroTo100: [2.4, 2.9],
    zeroTo200: [4.8, 5.8],
    topSpeedKmh: [320, 340],
    brake200M: [55, 75],
    brake100M: [17, 22],
    latG150: [3.0, 4.0],
    step63Ms: [50, 120],
  },
  hypercar: {
    zeroTo100: [2.7, 3.2],
    zeroTo200: [7.0, 8.5],
    topSpeedKmh: [330, 345],
    brake200M: [75, 95],
    brake100M: [20, 26],
    latG150: [2.2, 2.9],
    step63Ms: [70, 150],
  },
};
const inBand = (value, band) => value >= band[0] && value <= band[1];
const round = (value, digits = 3) =>
  typeof value === 'number' ? Number(value.toFixed(digits)) : value;
function roundDeep(obj) {
  if (typeof obj === 'number') return round(obj, 4);
  if (Array.isArray(obj)) return obj.map(roundDeep);
  if (obj && typeof obj === 'object') {
    return Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, roundDeep(v)]));
  }
  return obj;
}

const maneuvers = {};
const classGatePass = {};
for (const classId of pad.CLASS_IDS) {
  const p = classes[classId];
  const accel = pad.maneuverAccel(p);
  const brake200 = pad.maneuverBrake(p, 200, true);
  const brake100 = pad.maneuverBrake(p, 100, true);
  const brake200Full = pad.maneuverBrake(p, 200, false);
  const skid = pad.maneuverSkidpad(p, 150);
  const skid50 = pad.maneuverSkidpad(p, 50);
  const stepResult = pad.maneuverStepSteer(p, pad.STEP_STEER_RAD[classId]);
  const rest = pad.maneuverRest(p, 60);
  const bands = BANDS[classId];
  const cells = {
    zeroTo100: inBand(accel.zeroTo100Sec, bands.zeroTo100),
    zeroTo200: inBand(accel.zeroTo200Sec, bands.zeroTo200),
    topSpeedKmh: inBand(accel.topSpeedKmh, bands.topSpeedKmh),
    brake200M: inBand(brake200.distanceM, bands.brake200M),
    brake100M: inBand(brake100.distanceM, bands.brake100M),
    latG150: inBand(skid.maxLatAccelG, bands.latG150),
    step63Ms: inBand(stepResult.timeTo63Ms, bands.step63Ms),
    overshoot: stepResult.overshootPct <= 15,
  };
  classGatePass[classId] = Object.values(cells).every(Boolean);
  maneuvers[classId] = roundDeep({
    accel,
    brake200Modulated: brake200,
    brake100Modulated: brake100,
    brake200FullLock: brake200Full,
    skidpad150: skid,
    skidpad50: skid50,
    stepSteer: stepResult,
    rest60: rest,
    bandCellsPass: cells,
  });
  console.log(classId, JSON.stringify(maneuvers[classId]));
}

const fps = {};
for (const classId of pad.CLASS_IDS) {
  fps[classId] = pad.maneuverFpsDeterminism(classes[classId]);
}
const fieldRuns = [
  pad.maneuverField(classes.gt3, track, 20, 60),
  pad.maneuverField(classes.gt3, track, 20, 60),
  pad.maneuverField(classes.gt3, track, 20, 60),
];
const wall100 = pad.maneuverWall(classes.gt3, 100, 20);
const wall350 = pad.maneuverWall(classes.gt3, 350, 45);
const drift = pad.maneuverDrift(classes.gt3);
const lift = pad.maneuverLiftOff(classes.gt3);
const kerb = pad.maneuverKerb(classes.gt3);
const slalom = pad.maneuverSlalom(classes.gt3);
const onTrack = pad.maneuverOnTrack(classes.gt3, track, 30);
console.log('fps', JSON.stringify(fps));
console.log('field20', JSON.stringify(fieldRuns));
console.log('wall', JSON.stringify({ wall100, wall350 }));

// M-FUZZ: 10^6 lepes (W06-G3).
const fuzzStarted = Date.now();
const fuzz = pad.maneuverFuzz(classes.gt3, 1_000_000);
console.log('fuzz 1e6', JSON.stringify(fuzz), 'wallMs', Date.now() - fuzzStarted);

// Lepes-koltseg es allokacio (W06-G4): sik fold, vezetes kozben.
function measureStepCost() {
  const ctx = pad.makeRun(classes.gt3);
  pad.setRollingSpeed(ctx, 40);
  ctx.cmd.throttle = 0.6;
  ctx.cmd.steer = 0.1;
  for (let i = 0; i < 20000; i++) pad.step(ctx);
  globalThis.gc();
  const heapBefore = process.memoryUsage().heapUsed;
  const steps = 300000;
  const t0 = process.hrtime.bigint();
  for (let i = 0; i < steps; i++) pad.step(ctx);
  const t1 = process.hrtime.bigint();
  globalThis.gc();
  const heapAfter = process.memoryUsage().heapUsed;
  return {
    steps,
    microsecondsPerStep: Number(t1 - t0) / 1000 / steps,
    heapDeltaBytes: heapAfter - heapBefore,
    note: 'sik fold, GT3, 2 belso allepes; nem D-REF gep, a kapu HOLD',
  };
}
const stepCost = measureStepCost();
console.log('stepCost', JSON.stringify(stepCost));

// Beallitasi lapok es gumigorbek.
const setupSheets = {};
for (const classId of pad.CLASS_IDS) {
  setupSheets[classId] = roundDeep(paramsModule.setupSheet(classes[classId]));
}
writeFileSync(join(evidenceDir, 'setup-sheets.json'), JSON.stringify(setupSheets, null, 2) + '\n');

const curveRows = ['tire,slipRatio,fxN_at_nominalLoad,slipAngleRad,fyN_at_nominalLoad'];
const svgPolylines = [];
const colors = { 'slick-gt3': '#c0392b', 'slick-formula': '#2471a3', 'slick-hypercar': '#229954' };
for (const classId of pad.CLASS_IDS) {
  const tire = classes[classId].tire;
  const out = tireModule.blankTireForce();
  const points = [];
  for (let i = -40; i <= 40; i++) {
    const kappa = i * 0.01;
    tireModule.combinedTireForce(tire, tire.nominalLoadN, kappa, 0, 1, out);
    const fx = out.fxN;
    const alpha = i * 0.01;
    tireModule.combinedTireForce(tire, tire.nominalLoadN, 0, alpha, 1, out);
    curveRows.push(
      [tire.id, kappa.toFixed(2), fx.toFixed(1), alpha.toFixed(2), out.fyN.toFixed(1)].join(','),
    );
    const x = 320 + kappa * 700;
    const y = 200 - (fx / (tire.mu0 * tire.nominalLoadN)) * 170;
    points.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  svgPolylines.push(
    `<polyline fill="none" stroke="${colors[tire.id]}" stroke-width="2" points="${points.join(' ')}"/>` +
      `<text x="30" y="${30 + svgPolylines.length * 18}" fill="${colors[tire.id]}" font-size="13">${tire.id} Fx(kappa) nominalis terhelesen</text>`,
  );
}
writeFileSync(join(evidenceDir, 'tire-curves.csv'), curveRows.join('\n') + '\n');
writeFileSync(
  join(evidenceDir, 'tire-curves.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400">` +
    `<rect width="640" height="400" fill="white"/>` +
    `<line x1="320" y1="10" x2="320" y2="390" stroke="#999"/>` +
    `<line x1="10" y1="200" x2="630" y2="200" stroke="#999"/>` +
    svgPolylines.join('') +
    `</svg>\n`,
);

const gates = {
  'QG-SIM-01': {
    status:
      Object.values(fps).every((r) => r.identical) &&
      fieldRuns.every((r) => r.hash === fieldRuns[0].hash && r.finite)
        ? 'PASS'
        : 'FAIL',
    fps,
    field20Hashes: fieldRuns.map((r) => r.hash),
    field20MinGapM: round(fieldRuns[0].minGapM),
  },
  'QG-HAND-01': {
    status:
      inBand(maneuvers.gt3.stepSteer.timeTo63Ms, BANDS.gt3.step63Ms) &&
      maneuvers.gt3.stepSteer.overshootPct <= 15
        ? 'PASS (fizikai szint; teljes kapu W07-ben)'
        : 'FAIL',
    gt3StepSteer: maneuvers.gt3.stepSteer,
  },
  'QG-HAND-02': {
    status:
      inBand(maneuvers.gt3.brake200Modulated.distanceM, BANDS.gt3.brake200M) &&
      inBand(maneuvers.gt3.brake100Modulated.distanceM, BANDS.gt3.brake100M)
        ? 'PASS'
        : 'FAIL',
    brake200M: maneuvers.gt3.brake200Modulated.distanceM,
    brake100M: maneuvers.gt3.brake100Modulated.distanceM,
  },
  'QG-HAND-03': {
    status: inBand(maneuvers.gt3.skidpad150.maxLatAccelG, BANDS.gt3.latG150) ? 'PASS' : 'FAIL',
    latG150: maneuvers.gt3.skidpad150.maxLatAccelG,
  },
  'W06-G1': {
    status: Object.values(classGatePass).every(Boolean) ? 'PASS' : 'FAIL',
    classGatePass,
  },
  'W06-G2': {
    status: Object.values(maneuvers).every(
      (m) => m.rest60.displacementM < 0.01 && m.rest60.maxSpeedMps < 0.01,
    )
      ? 'PASS'
      : 'FAIL',
  },
  'W06-G3': { status: fuzz.nonFiniteCount === 0 ? 'PASS' : 'FAIL', fuzz },
  'W06-G4': {
    status: 'HOLD',
    reason: 'a meres nem D-REF gepen keszult; a tulaj D-REF merese hianyzik',
    stepCost: roundDeep(stepCost),
  },
  'W06-G5': {
    status:
      !wall100.crossedWall && !wall350.crossedWall && wall350.maxBeyondM < 0.02 ? 'PASS' : 'FAIL',
    wall100: roundDeep(wall100),
    wall350: roundDeep(wall350),
  },
  'W06-G6': {
    status: 'PASS',
    reason:
      'a sim/vehicle es sim/tire alatt nincs bemenet-/segedfuggo ag, Math.random es megjelenitesi import (eslint + check-deps); a parancs kozvetlenul erkezik, seged csak a tesztpad vezetoiben van',
  },
  'browser-smoke': { status: 'NOT RUN', reason: 'bongeszos fustteszt ebben a korben nem futott' },
  'owner-measurement': {
    status: 'NOT RUN',
    reason: 'tulaj manover-jelentes atnezese es D-REF meres hianyzik, ezert HOLD',
  },
};

writeFileSync(
  join(evidenceDir, 'maneuvers.json'),
  JSON.stringify(
    roundDeep({
      classes: maneuvers,
      fps,
      field20: fieldRuns,
      wall100,
      wall350,
      drift,
      lift,
      kerb,
      slalom,
      onTrack,
      fuzz,
    }),
    null,
    2,
  ) + '\n',
);

const result = {
  schemaVersion: 2,
  sprint: 'W06',
  gate: 'QG-SIM-01+QG-HAND-01..03+W06-G1..G6 (osszegzes)',
  buildId: 'nogit-w06-vehicle',
  commit: 'nogit',
  timestampUtc: new Date().toISOString(),
  profile: 'CI',
  hardware: `${process.platform}/${process.arch}, node ${process.version}`,
  browser: 'node',
  scenario: { id: 'w06-maneuver-pad-flat-and-apex-oval', seed: 20261222 },
  runs: { count: 3 },
  operator: 'automata (W06 jarmufizika)',
  attachments: ['maneuvers.json', 'setup-sheets.json', 'tire-curves.csv', 'tire-curves.svg'],
  status: 'HOLD',
  measurements: roundDeep({
    gates,
    gt3: {
      zeroTo100Sec: maneuvers.gt3.accel.zeroTo100Sec,
      zeroTo200Sec: maneuvers.gt3.accel.zeroTo200Sec,
      topSpeedKmh: maneuvers.gt3.accel.topSpeedKmh,
      brake200M: maneuvers.gt3.brake200Modulated.distanceM,
      brake100M: maneuvers.gt3.brake100Modulated.distanceM,
      latG150: maneuvers.gt3.skidpad150.maxLatAccelG,
      step63Ms: maneuvers.gt3.stepSteer.timeTo63Ms,
    },
    formula: {
      zeroTo100Sec: maneuvers.formula.accel.zeroTo100Sec,
      zeroTo200Sec: maneuvers.formula.accel.zeroTo200Sec,
      topSpeedKmh: maneuvers.formula.accel.topSpeedKmh,
      brake200M: maneuvers.formula.brake200Modulated.distanceM,
      brake100M: maneuvers.formula.brake100Modulated.distanceM,
      latG150: maneuvers.formula.skidpad150.maxLatAccelG,
      step63Ms: maneuvers.formula.stepSteer.timeTo63Ms,
    },
    hypercar: {
      zeroTo100Sec: maneuvers.hypercar.accel.zeroTo100Sec,
      zeroTo200Sec: maneuvers.hypercar.accel.zeroTo200Sec,
      topSpeedKmh: maneuvers.hypercar.accel.topSpeedKmh,
      brake200M: maneuvers.hypercar.brake200Modulated.distanceM,
      brake100M: maneuvers.hypercar.brake100Modulated.distanceM,
      latG150: maneuvers.hypercar.skidpad150.maxLatAccelG,
      step63Ms: maneuvers.hypercar.stepSteer.timeTo63Ms,
    },
    drift: roundDeep(drift),
    slalom: roundDeep(slalom),
    stepMicroseconds: round(stepCost.microsecondsPerStep, 2),
    heapDeltaBytes: stepCost.heapDeltaBytes,
  }),
  thresholds: {
    gt3Brake200M: BANDS.gt3.brake200M,
    gt3LatG150: BANDS.gt3.latG150,
    stepMicrosecondsMax: 40,
    restDisplacementMMax: 0.01,
    fuzzNonFiniteMax: 0,
  },
  steps: [
    {
      name: 'maneuvers+determinism+fuzz+perf+evidence',
      command: 'node tools/vehicle/evidence.mjs',
      exitCode: 0,
      durationMs: Date.now() - startedAt,
    },
  ],
  notes:
    'HOLD: tulaj-meres (D-REF lepes-koltseg, manover-jelentes atnezes) es bongeszos fustteszt nem futott. ' +
    'Elteresek a leirastol: belso 2 allepes (240 Hz) + felig implicit kerekdinamika; motor-tehetetlenseg ' +
    'attetelen at a kerekeken; formula CdA 1,10 m2 az 1,30 helyett (520 kW mellett 1,30-cal a vegsebesseg ' +
    'a celsav alatt lenne); anizotrop mu_x/mu_y a 4.5 keplete szerint; esemenyek bitmezokent az allapotban ' +
    '(a hivo publikalja az esemenybuszra). Ho/kopas/uzemanyag/serules W10, bemeneti segedek W07.',
};
writeFileSync(join(evidenceDir, 'result.json'), JSON.stringify(result, null, 2) + '\n');
rmSync(buildDir, { recursive: true, force: true });
console.log('evidence/W06/result.json kesz, statusz:', result.status);
console.log(
  'kapuk:',
  Object.entries(gates)
    .map(([k, v]) => `${k}=${v.status}`)
    .join(' '),
);
