#!/usr/bin/env node
// Legacy-import es karanten (W05 4.3, T-W05-03).
//   node tools/track/import-legacy.mjs
// Bemenet (CSAK OLVASVA): ../../tracks/tracks.json (normalizalt 0..1
// kontrollpontok, x=kelet, y=eszak; a jatekkoordinata x*lepték, z=-y*lepték).
// Lepték: ugy valasztva, hogy a centripetal Catmull-Rom hossza a nevleges
// hossztol <=2%-kal terjen el (normalizalt bemenetnel ez pontosan teljesitheto;
// a kepaarany viszont a forrasbol nem ellenorizheto -> figyelmeztetes).
// Kimenet: evidence/W05/legacy-import/report.json + summary.md, PASS jeloltek
// data/tracks/_candidates/<fiktiv-id>/track.json. Automatikus javitas TILOS:
// hibas palyat nem tolunk, nem simitunk; a FAIL okokkal jelentett.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { THRESHOLDS, analyzeGeometry, round } from './geometry.mjs';
import { buildTrackDocument, validateTrackDocument } from './track-data.mjs';
import { loadSurfaceIds } from './validate.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const legacyPath = join(root, '..', 'tracks', 'tracks.json');

// Fiktiv megjelenitett nevek (DEF-039): a valodi nev csak belso megjegyzesben.
const FICTIONAL_NAMES = [
  'Ködös Parti Kör', 'Sólyomvölgyi Pálya', 'Ezüstéjszakai Utcai Kör', 'Öbölparti Nagydíj Pálya',
  'Szélkapu Utcai Kör', 'Dombháti Ring', 'Fenyőfás Hegyi Pálya', 'Repülőtér-széli Kör',
  'Királyi Park Pálya', 'Nyolcasvölgyi Ring', 'Tóparti Dombkör', 'Csillagvölgyi Pálya',
  'Homokdűnés Parti Kör', 'Bikaszarv Ring', 'Sivatagi Éjszakai Kör', 'Tengerparti Gyorskör',
  'Parkerdei Tókor', 'Spirálkanyar Ring', 'Öbölhíd Pálya', 'Erdei Sikán Kör',
  'Dombvidéki Kör', 'Szigeti Folyókör', 'Magaslati Stadionkör', 'Gyöngyösvölgyi Éjszakai Kör',
  'Hosszúegyenes Endurance Kör', 'Háromívű Parti Ring', 'Sötét Erdei Kör',
];
const slugify = (name) =>
  name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

function importOne(track, index, surfaceIds) {
  const nominalLengthM = round(track.length_km * 1000, 2);
  const widthM = track.track_width_m;
  const unitPoints = track.control_points.map((p) => ({
    x: p.x, y: 0, z: -p.y, widthLeftM: widthM / 2, widthRightM: widthM / 2, bankDeg: 0,
  }));
  const unitLengthM = analyzeGeometry(unitPoints).lengthM;
  const scaleMPerUnit = nominalLengthM / unitLengthM;
  const controlPoints = unitPoints.map((p) => ({
    x: round(p.x * scaleMPerUnit, 3),
    y: 0,
    z: round(p.z * scaleMPerUnit, 3),
    widthLeftM: widthM / 2,
    widthRightM: widthM / 2,
    bankDeg: 0,
  }));
  const analysis = analyzeGeometry(controlPoints);
  const deviationPct = (Math.abs(analysis.lengthM - nominalLengthM) / nominalLengthM) * 100;

  const failures = [];
  const warnings = [
    'magassagprofil ismeretlen (a forrasban nincs): lapos helykitolto, emelkedo nem ellenorizheto',
    'doles ismeretlen (a forrasban nincs): 0 fok helykitolto',
    'kepaarany a normalizalt forrasbol nem ellenorizheto (egyenletes lepték feltetelezve)',
    `ritka kontrollpont (${track.control_points.length} db): a gorbulet/sugar a spline kozelitese`,
  ];
  if (deviationPct > THRESHOLDS.lengthDeviationMaxPct)
    failures.push(`lepték-bizonytalan: hossz-elteres ${round(deviationPct, 2)}% > 2%`);
  if (widthM < THRESHOLDS.widthMinM || widthM > THRESHOLDS.widthMaxM)
    failures.push(`szelesseg ${widthM} m kivul esik a 8..20 m tartomanyon`);
  if (analysis.rMinM < THRESHOLDS.minRadiusM)
    failures.push(`minimalis sugar ${round(analysis.rMinM, 2)} m < 12 m`);
  if (analysis.maxCurvatureJumpPer2M > THRESHOLDS.maxCurvatureJumpPer2M)
    failures.push(
      `gorbulet-ugras ${round(analysis.maxCurvatureJumpPer2M, 4)} /m (2 m-es mintan) > 0.02 /m kuszob`,
    );
  if (analysis.selfIntersections.length > 0)
    failures.push(
      `be nem jelentett onmetszes ${analysis.selfIntersections.length} helyen (s=${analysis.selfIntersections
        .map((h) => `${h.sAM}/${h.sBM}`)
        .join(', ')})`,
    );
  if (Math.abs(Math.abs(analysis.winding) - 1) > 0.05)
    failures.push(`koruljaras nem egyszeres (winding=${round(analysis.winding, 3)})`);
  const parallelRequiredM = widthM + widthM + THRESHOLDS.parallelExtraM;
  if (analysis.minParallelDistanceM <= parallelRequiredM)
    failures.push(
      `parhuzamos szakaszok tavolsaga ${round(analysis.minParallelDistanceM, 2)} m <= ${parallelRequiredM} m (szelessegosszeg+4) s=${analysis.minParallelAtSM.join('/')}`,
    );

  const displayName = FICTIONAL_NAMES[index % FICTIONAL_NAMES.length];
  const candidateId = `cand-${slugify(displayName)}`;
  const status = failures.length === 0 ? 'PASS' : 'FAIL';
  let candidatePath = null;
  let candidateValidation = null;
  if (status === 'PASS') {
    const { doc } = buildTrackDocument({
      id: candidateId,
      displayName,
      inspirationNote:
        `Legacy-jelolt (W05 4.3 karanten): forras tracks/tracks.json id=${track.id} ` +
        `(${track.name}); meg nem kiadhato palya, sorsarol a W16 dont. ` +
        'Magassag/doles ismeretlen, razoko/kifuto/fal alapertelmezett helykitolto.',
      nominalLengthM,
      controlPoints,
      elevationKnown: false,
      bankKnown: false,
      generator: {
        tool: 'tools/track/import-legacy.mjs',
        version: 'w05-b-1',
        sourceLegacyId: track.id,
        scaleMPerUnit: round(scaleMPerUnit, 3),
      },
      runoff: { left: { extentM: 6, surfaceId: 2 }, right: { extentM: 6, surfaceId: 2 } },
    });
    const validation = validateTrackDocument(doc, surfaceIds);
    candidateValidation = {
      errors: validation.errors.map((e) => `${e.rule}: ${e.message}`),
      warnings: validation.warnings.map((w) => w.rule),
    };
    if (validation.errors.length > 0) {
      failures.push(`jelolt-dokumentum validacio bukott: ${candidateValidation.errors.join('; ')}`);
    } else {
      const dir = join(root, 'data', 'tracks', '_candidates', candidateId);
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, 'track.json'), JSON.stringify(doc, null, 2) + '\n');
      candidatePath = `data/tracks/_candidates/${candidateId}/track.json`;
    }
  }

  return {
    legacyId: track.id,
    legacyName: track.name,
    candidateId: status === 'PASS' && candidatePath ? candidateId : null,
    displayName: status === 'PASS' && candidatePath ? displayName : null,
    status: failures.length === 0 ? 'PASS' : 'FAIL',
    nominalLengthM,
    measuredLengthM: round(analysis.lengthM, 2),
    lengthDeviationPct: round(deviationPct, 4),
    scaleMPerUnit: round(scaleMPerUnit, 2),
    controlPointCount: track.control_points.length,
    widthM,
    direction: analysis.direction,
    winding: round(analysis.winding, 3),
    rMinM: round(analysis.rMinM, 2),
    maxCurvatureJumpPer2M: round(analysis.maxCurvatureJumpPer2M, 4),
    selfIntersectionCount: analysis.selfIntersections.length,
    minParallelDistanceM: round(analysis.minParallelDistanceM, 2),
    parallelRequiredM,
    maxGradePct: null,
    gradeNote: 'nem ellenorizheto: a forrasban nincs magassagadat',
    failures,
    warnings,
    candidatePath,
    candidateValidation,
  };
}

function main() {
  const legacy = JSON.parse(readFileSync(legacyPath, 'utf8'));
  const tracks = legacy.tracks;
  const surfaceIds = loadSurfaceIds();
  // Korabbi jeloltek torlese (csak a sajat cand-* konyvtaraink), hogy a
  // kimenet determinisztikus legyen es ne maradjon elavult PASS jelolt.
  const candDir = join(root, 'data', 'tracks', '_candidates');
  if (existsSync(candDir)) {
    for (const e of readdirSync(candDir, { withFileTypes: true })) {
      if (e.isDirectory() && e.name.startsWith('cand-')) rmSync(join(candDir, e.name), { recursive: true });
    }
  }
  const results = tracks.map((t, i) => importOne(t, i, surfaceIds));
  const pass = results.filter((r) => r.status === 'PASS');
  const fail = results.filter((r) => r.status === 'FAIL');
  const report = {
    schemaVersion: 1,
    sprint: 'W05',
    gate: 'W05-G2',
    tool: 'tools/track/import-legacy.mjs',
    version: 'w05-b-1',
    source: 'tracks/tracks.json (csak olvasva)',
    sourceTrackCount: tracks.length,
    specExpectedTrackCount: 31,
    countNote:
      'A specifikacio 31 legacy palyat emlit, a tracks/tracks.json viszont 27-et tartalmaz ' +
      '(tracks/TRACKS.md is 27-et ir). Hianyzo palyat nem talalunk ki; a jelentes a forras ' +
      'mind a 27 palyajarol keszult.',
    thresholds: {
      lengthDeviationMaxPct: THRESHOLDS.lengthDeviationMaxPct,
      minRadiusM: THRESHOLDS.minRadiusM,
      widthRangeM: [THRESHOLDS.widthMinM, THRESHOLDS.widthMaxM],
      maxGradePct: THRESHOLDS.maxGradePct,
      maxCurvatureJumpPer2M: THRESHOLDS.maxCurvatureJumpPer2M,
      parallelRule: 'tavolsag > szelessegosszeg + 4 m (iv-tavolsag > 60 m, kozel parhuzamos irany |cos|>0.7, 10 m-es mintazas)',
      measurementMethod:
        'centripetal Catmull-Rom, 2 m-es ivhossz-mintak, irany +-4 m hurbol, kappa=-d(phi)/ds',
    },
    summary: { total: results.length, pass: pass.length, fail: fail.length },
    tracks: results,
  };
  const outDir = join(root, 'evidence', 'W05', 'legacy-import');
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'report.json'), JSON.stringify(report, null, 2) + '\n');

  const lines = [
    '# W05 legacy-import jelentes (karanten, W05 4.3)',
    '',
    `Forras: \`tracks/tracks.json\` (csak olvasva), **${tracks.length} palya** ` +
      `(a specifikacio 31-et emlit; a forras es a tracks/TRACKS.md 27-et tartalmaz — hianyzo palyat nem talalunk ki).`,
    '',
    `**Eredmeny: ${pass.length} PASS jelolt, ${fail.length} FAIL.** Automatikus javitas nem tortent.`,
    'A PASS jeloltek `data/tracks/_candidates/` alatt vannak fiktiv nevvel; meg nem kiadhato palyak (W16 dont).',
    'Minden palyanal figyelmeztetes: magassagprofil es doles a forrasban nincs (lapos/0 fok helykitolto),',
    'a kepaarany a normalizalt forrasbol nem ellenorizheto, a kontrollpont ritka (12-17 db).',
    '',
    '| Legacy id | Allapot | Nevleges (m) | Mert (m) | Elteres % | Rmin (m) | Gorbulet-ugras | Onmetszes | Parhuzamos tav. (m) | Ok / jelolt |',
    '|---|---|---:|---:|---:|---:|---:|---:|---:|---|',
    ...results.map(
      (r) =>
        `| ${r.legacyId} | ${r.status} | ${r.nominalLengthM} | ${r.measuredLengthM} | ${r.lengthDeviationPct} | ${r.rMinM} | ${r.maxCurvatureJumpPer2M} | ${r.selfIntersectionCount} | ${r.minParallelDistanceM} | ${r.status === 'PASS' ? `${r.displayName} (${r.candidateId})` : r.failures.join('; ')} |`,
    ),
    '',
    'Kuszobok: hossz-elteres <=2%, Rmin >=12 m, szelesseg 8-20 m, emelkedo <=12% (nem ellenorizheto),',
    'gorbulet-ugras <=0,02 /m 2 m-es mintan, nincs be nem jelentett onmetszes, egyszeres koruljaras,',
    'parhuzamos szakaszok tavolsaga > szelessegosszeg + 4 m (iv-tavolsag >60 m, |cos(irany)|>0,7, 10 m mintazas).',
    'Meresi modszer: centripetal Catmull-Rom,',
    '2 m-es ivhossz-mintak, irany +-4 m hurbol.',
    '',
  ];
  writeFileSync(join(outDir, 'summary.md'), lines.join('\n'));
  console.log(
    JSON.stringify({ total: results.length, pass: pass.length, fail: fail.length, failIds: fail.map((r) => r.legacyId) }),
  );
}

main();
