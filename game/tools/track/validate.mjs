#!/usr/bin/env node
// Palya-validalo eszkoz (W05 4.6/4.7, T-W05-01/T-W05-09 alapszint).
//   node tools/track/validate.mjs <azonosito> [...]   data/tracks/<id>/track.json
//   node tools/track/validate.mjs --all               minden palya + jeloltek
//   node tools/track/validate.mjs --selftest          hibas mintaknak bukniuk kell
// Ha a palya mellett env.json van, a zona-foglalas is ellenorzott (4.6).
// Exit 0 = nincs hiba (figyelmeztetes lehet), 1 = hiba, 2 = hasznalati/IO hiba.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { round } from './geometry.mjs';
import { buildTrackDocument, validateEnvPlacements, validateTrackDocument } from './track-data.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

export function loadSurfaceIds() {
  const doc = JSON.parse(readFileSync(join(root, 'data', 'surfaces.json'), 'utf8'));
  return new Set(doc.surfaces.map((s) => s.surfaceId));
}

export function validateTrackDir(dir, surfaceIds) {
  const doc = JSON.parse(readFileSync(join(dir, 'track.json'), 'utf8'));
  const result = validateTrackDocument(doc, surfaceIds);
  const envPath = join(dir, 'env.json');
  if (result.analysis && existsSync(envPath)) {
    const env = JSON.parse(readFileSync(envPath, 'utf8'));
    result.errors.push(...validateEnvPlacements(doc, env, result.analysis));
  }
  return { doc, ...result };
}

function printResult(id, { errors, warnings, analysis }) {
  const status = errors.length === 0 ? 'PASS' : 'FAIL';
  console.log(
    `[track:validate] ${id}: ${status} hiba=${errors.length} figyelmeztetes=${warnings.length}` +
      (analysis
        ? ` hossz=${round(analysis.lengthM, 2)}m Rmin=${round(analysis.rMinM, 2)}m kapu-tavolsag rendben`
        : ''),
  );
  for (const e of errors) console.log(`  HIBA [${e.rule}] ${e.message} (mert: ${e.measured ?? '-'}, elvart: ${e.expected || '-'})`);
  for (const w of warnings) console.log(`  FIGY [${w.rule}] ${w.message}`);
  return errors.length === 0;
}

/** Hibas mintak: minden szabalynak buknia kell a vart szabalyneven. */
export function selftest(surfaceIds) {
  const circle = (radiusM, widthM, n = 24) =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * 2 * Math.PI;
      return {
        x: round(radiusM * Math.cos(a), 3),
        y: 0,
        z: round(radiusM * Math.sin(a), 3),
        widthLeftM: widthM / 2,
        widthRightM: widthM / 2,
        bankDeg: 0,
      };
    });
  const base = () =>
    buildTrackDocument({
      id: 'selftest-base',
      displayName: 'Selftest',
      nominalLengthM: 2 * Math.PI * 200,
      controlPoints: circle(200, 12),
    }).doc;
  const cases = [];
  const add = (name, mutate, expectedRule) => {
    const doc = base();
    mutate(doc);
    cases.push({ name, doc, expectedRule });
  };
  add('jo minta atmehet', () => {}, null);
  add('tul szeles palya', (d) => d.centerline.controlPoints.forEach((p) => (p.widthLeftM = 15)), 'width-range');
  add('kapusorrend', (d) => (d.timing.gates[2].sM = d.timing.gates[1].sM), 'gates-order');
  add('kaputavolsag', (d) => d.timing.gates.splice(1, 2), 'gates-spacing');
  add('szektor nem kapun', (d) => (d.timing.sectorBoundariesSM[0] += 37), 'sector-on-gate');
  add('keves rajthely', (d) => d.grid.splice(0, 4), 'grid-count');
  add('rajthely palyan kivul', (d) => (d.grid[0].lateralM = 99), 'grid-inside-track');
  add('ismeretlen felulet', (d) => d.surfaces.push({ sStartM: 0, sEndM: 10, lateralMinM: -1, lateralMaxM: 1, surfaceId: 99 }), 'surface-id');
  add('biztonsagi sav kicsi', (d) => (d.occupancy.safetyMarginM = 0.5), 'occupancy-margin');
  add('boxnyilas hianyzik', (d) => d.boundaries.forEach((b) => (b.openings = [])), 'pit-opening');
  add('nevleges hossz elter', (d) => (d.meta.nominalLengthM *= 1.5), 'length-deviation');
  // Geometriai hibas mintak kulon epitesbol:
  const smallRadius = buildTrackDocument({
    id: 'selftest-r', displayName: 'Selftest R', nominalLengthM: 2 * Math.PI * 30,
    controlPoints: circle(30, 12).map((p, i) => (i === 0 ? { ...p, x: p.x - 22 } : p)),
  }).doc;
  cases.push({ name: 'kis sugar / gorbulet-ugras', doc: smallRadius, expectedRule: 'min-radius' });
  const figureEightPts = [];
  for (let i = 0; i < 48; i++) {
    const t = (i / 48) * 2 * Math.PI;
    figureEightPts.push({
      x: round(220 * Math.sin(t), 3), y: 0, z: round(220 * Math.sin(t) * Math.cos(t), 3),
      widthLeftM: 6, widthRightM: 6, bankDeg: 0,
    });
  }
  const figureEight = buildTrackDocument({
    id: 'selftest-8', displayName: 'Selftest 8', nominalLengthM: 1100, controlPoints: figureEightPts,
  }).doc;
  cases.push({ name: 'nyolcas onmetszes', doc: figureEight, expectedRule: 'self-intersection' });

  let passed = 0;
  for (const c of cases) {
    const { errors } = validateTrackDocument(c.doc, surfaceIds);
    const ok = c.expectedRule === null ? errors.length === 0 : errors.some((e) => e.rule === c.expectedRule);
    console.log(`[track:validate --selftest] ${ok ? 'OK  ' : 'ROSSZ'} ${c.name} (hibak: ${errors.map((e) => e.rule).join(',') || 'nincs'})`);
    if (ok) passed++;
  }
  // Zona-mintak (4.6): targy a kozepvonalon; alacsony hid; jo magas hid.
  const doc = base();
  const { analysis } = validateTrackDocument(doc, surfaceIds);
  const zoneCases = [
    { name: 'targy a kozepvonalon', env: { placements: [{ id: 'bad-center', x: 200, z: 0, footprintWidthM: 4, footprintDepthM: 4, heightM: 3 }] }, expectFail: true },
    { name: 'targy biztonsagi savban', env: { placements: [{ id: 'bad-margin', x: 200 + 6 + 6 + 1, z: 0, footprintWidthM: 2, footprintDepthM: 2, heightM: 3 }] }, expectFail: true },
    { name: 'alacsony hid', env: { placements: [{ id: 'bad-bridge', x: 200, z: 0, footprintWidthM: 4, footprintDepthM: 20, heightM: 4, overTrack: true, collisionProxy: true }] }, expectFail: true },
    { name: 'jo magas hid proxyval', env: { placements: [{ id: 'good-bridge', x: 200, z: 0, footprintWidthM: 4, footprintDepthM: 20, heightM: 6.5, overTrack: true, collisionProxy: true }] }, expectFail: false },
    { name: 'tavoli targy rendben', env: { placements: [{ id: 'good-far', x: 400, z: 0, footprintWidthM: 4, footprintDepthM: 4, heightM: 3 }] }, expectFail: false },
  ];
  for (const c of zoneCases) {
    const errs = validateEnvPlacements(doc, c.env, analysis);
    const ok = c.expectFail ? errs.length > 0 : errs.length === 0;
    console.log(`[track:validate --selftest] ${ok ? 'OK  ' : 'ROSSZ'} zona: ${c.name} (hibak: ${errs.map((e) => e.rule).join(',') || 'nincs'})`);
    if (ok) passed++;
  }
  const total = cases.length + zoneCases.length;
  console.log(`[track:validate --selftest] ${passed}/${total} minta a vart eredmenyt adta`);
  return { passed, total };
}

function main() {
  const args = process.argv.slice(2);
  const surfaceIds = loadSurfaceIds();
  if (args.includes('--selftest')) {
    const { passed, total } = selftest(surfaceIds);
    process.exit(passed === total ? 0 : 1);
  }
  let ids = args.filter((a) => !a.startsWith('--'));
  if (args.includes('--all')) {
    const tracksDir = join(root, 'data', 'tracks');
    ids = readdirSync(tracksDir, { withFileTypes: true })
      .filter((e) => e.isDirectory() && existsSync(join(tracksDir, e.name, 'track.json')))
      .map((e) => e.name);
    const candDir = join(tracksDir, '_candidates');
    if (existsSync(candDir)) {
      for (const e of readdirSync(candDir, { withFileTypes: true })) {
        if (e.isDirectory() && existsSync(join(candDir, e.name, 'track.json')))
          ids.push(`_candidates/${e.name}`);
      }
    }
  }
  if (ids.length === 0) {
    console.error('Hasznalat: node tools/track/validate.mjs <azonosito> [...] | --all | --selftest');
    process.exit(2);
  }
  let allOk = true;
  for (const id of ids) {
    const dir = join(root, 'data', 'tracks', id);
    if (!existsSync(join(dir, 'track.json'))) {
      console.error(`[track:validate] ${id}: nincs track.json (${dir})`);
      allOk = false;
      continue;
    }
    if (!printResult(id, validateTrackDir(dir, surfaceIds))) allOk = false;
  }
  process.exit(allOk ? 0 : 1);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
