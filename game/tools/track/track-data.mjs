// Palyaadat-dokumentum epites es validalas (W05 4.1/4.3/4.6/4.7, sav B).
// A dokumentum alakja a src/sim/track/types.ts TrackData tipusahoz igazodik;
// extra mezok (meta.generator, pitLane.route, measurementZones) a sema szerint
// megengedettek es a futasido figyelmen kivul hagyhatja oket.
import {
  THRESHOLDS,
  analyzeGeometry,
  offsetPoint,
  round,
  sampleAtS,
  sInRange,
} from './geometry.mjs';

const normS = (s, lengthM) => round(((s % lengthM) + lengthM) % lengthM, 2);

function boundaryPolyline(analysis, side, extentM) {
  const { samples, lengthM } = analysis;
  const stepM = 25;
  const count = Math.max(16, Math.round(lengthM / stepM));
  const points = [];
  for (let i = 0; i <= count; i++) {
    const s = (i % count) * (lengthM / count);
    const sample = sampleAtS(samples, lengthM, s);
    const width = side === 'left' ? sample.widthLeftM : sample.widthRightM;
    const lateral = (side === 'left' ? 1 : -1) * (width + extentM);
    const p = offsetPoint(sample, lateral);
    points.push({ x: round(p.x, 2), y: round(p.y, 2), z: round(p.z, 2) });
  }
  return points;
}

/**
 * Teljes 4.1 adatblokk epites kontrollpontokbol. A kapuk/rajtracs/kamerak/
 * hatarok determinisztikusan szarmaznak; a racingLine helykitolto (T-W05-07).
 */
export function buildTrackDocument(opts) {
  const analysis = analyzeGeometry(opts.controlPoints);
  const lengthM = analysis.lengthM;
  const pitSide = opts.pitSide ?? 'right';
  const pitEntrySM = normS(opts.pitEntrySM ?? lengthM - 350, lengthM);
  const pitExitSM = normS(opts.pitExitSM ?? 350, lengthM);
  const runoffSpec = opts.runoff ?? {
    left: { extentM: 6, surfaceId: 2 },
    right: { extentM: 6, surfaceId: 2 },
  };
  const wallSpec = opts.walls ?? {
    left: { type: 'guardrail', heightM: 0.75, restitution: 0.25, friction: 0.6 },
    right: { type: 'guardrail', heightM: 0.75, restitution: 0.25, friction: 0.6 },
  };

  const gateCount = Math.max(3, Math.round(lengthM / 200));
  const sectorIdx = new Set([Math.floor(gateCount / 3), Math.floor((2 * gateCount) / 3)]);
  const gates = [];
  for (let i = 0; i < gateCount; i++) {
    gates.push({
      sM: round((i * lengthM) / gateCount, 2),
      kind: i === 0 ? 'start-finish' : sectorIdx.has(i) ? 'sector' : 'checkpoint',
    });
  }

  const grid = [];
  for (let i = 0; i < 24; i++) {
    const sM = normS(lengthM - (12 + i * 8), lengthM);
    const sample = sampleAtS(analysis.samples, lengthM, sM);
    const lateral = Math.min(3.2, Math.min(sample.widthLeftM, sample.widthRightM) - 1.6);
    grid.push({
      sM,
      lateralM: round((i % 2 === 0 ? 1 : -1) * Math.max(lateral, 0), 2),
      headingOffsetDeg: 0,
    });
  }

  const pitSign = pitSide === 'left' ? 1 : -1;
  const boxes = [];
  for (let i = 0; i < 24; i++) {
    const sM = normS(pitEntrySM + 70 + i * 12, lengthM);
    const sample = sampleAtS(analysis.samples, lengthM, sM);
    const width = pitSide === 'left' ? sample.widthLeftM : sample.widthRightM;
    boxes.push({ sM, lateralM: round(pitSign * (width + 6), 2) });
  }
  const pitRoute = [];
  const pitSpan = ((pitExitSM - pitEntrySM) % lengthM + lengthM) % lengthM;
  for (let d = 0; d <= pitSpan; d += 25) {
    const sM = normS(pitEntrySM + d, lengthM);
    const sample = sampleAtS(analysis.samples, lengthM, sM);
    const width = pitSide === 'left' ? sample.widthLeftM : sample.widthRightM;
    const p = offsetPoint(sample, pitSign * (width + 6));
    pitRoute.push({ x: round(p.x, 2), y: round(p.y, 2), z: round(p.z, 2) });
  }

  const cameras = [];
  const camEveryM = opts.camerasEveryM ?? 400;
  const camCount = Math.max(4, Math.round(lengthM / camEveryM));
  for (let i = 0; i < camCount; i++) {
    const sM = (i * lengthM) / camCount;
    const sample = sampleAtS(analysis.samples, lengthM, sM);
    const side = i % 2 === 0 ? 1 : -1;
    const width = side > 0 ? sample.widthLeftM : sample.widthRightM;
    const extent = side > 0 ? runoffSpec.left.extentM : runoffSpec.right.extentM;
    const p = offsetPoint(sample, side * (width + extent + 6));
    cameras.push({
      id: `cam-${String(i + 1).padStart(2, '0')}`,
      position: { x: round(p.x, 2), y: round(p.y + 9, 2), z: round(p.z, 2) },
      lookAtSM: round(sM, 2),
      kind: 'track',
    });
  }

  const boundaries = ['left', 'right'].map((side) => ({
    id: `wall-${side}`,
    side,
    type: wallSpec[side].type,
    restitution: wallSpec[side].restitution,
    friction: wallSpec[side].friction,
    heightM: wallSpec[side].heightM,
    points: boundaryPolyline(analysis, side, runoffSpec[side].extentM),
    openings:
      side === pitSide
        ? [
            { sStartM: normS(pitEntrySM - 15, lengthM), sEndM: normS(pitEntrySM + 15, lengthM), purpose: 'pit-entry' },
            { sStartM: normS(pitExitSM - 15, lengthM), sEndM: normS(pitExitSM + 15, lengthM), purpose: 'pit-exit' },
          ]
        : [],
  }));

  const doc = {
    meta: {
      schemaVersion: 1,
      id: opts.id,
      displayName: opts.displayName,
      inspirationNote: opts.inspirationNote ?? '',
      direction: analysis.direction,
      nominalLengthM: round(opts.nominalLengthM, 2),
      measuredLengthM: round(lengthM, 2),
      elevationKnown: opts.elevationKnown ?? true,
      bankKnown: opts.bankKnown ?? true,
      generator: opts.generator ?? { tool: 'tools/track/buildTrackDocument', version: 'w05-b-1' },
    },
    centerline: {
      interpolation: 'centripetal-catmull-rom',
      closed: true,
      controlPoints: opts.controlPoints.map((p) => ({
        x: round(p.x, 3),
        y: round(p.y ?? 0, 3),
        z: round(p.z, 3),
        widthLeftM: round(p.widthLeftM, 3),
        widthRightM: round(p.widthRightM, 3),
        bankDeg: round(p.bankDeg ?? 0, 3),
      })),
    },
    defaultSurfaceId: 0,
    surfaces: opts.surfaceZones ?? [],
    kerbs: opts.kerbs ?? [],
    boundaries,
    runoff: ['left', 'right'].map((side) => ({
      sStartM: 0,
      sEndM: round(lengthM, 2),
      side,
      extentM: runoffSpec[side].extentM,
      surfaceId: runoffSpec[side].surfaceId,
    })),
    pitLane: {
      entrySM: pitEntrySM,
      exitSM: pitExitSM,
      side: pitSide,
      speedLimitMps: opts.pitSpeedLimitMps ?? 16.67,
      boxes,
      route: pitRoute,
    },
    grid,
    timing: {
      gates,
      sectorBoundariesSM: gates.filter((g) => g.kind === 'sector').map((g) => g.sM),
    },
    racingLine: {
      generatorVersion: 'placeholder-v0',
      status: 'placeholder: T-W05-07 tolti ki (idealis iv + sebessegprofil)',
      sampleStepM: 25,
      lateralOffsetsM: Array.from({ length: Math.ceil(lengthM / 25) }, () => 0),
      speedProfilesMps: {},
    },
    cameras,
    occupancy: { safetyMarginM: 2.0, gridCellM: 0.5 },
    crossings: opts.crossings ?? [],
  };
  if (opts.measurementZones) doc.measurementZones = opts.measurementZones;
  return { doc, analysis };
}

function issue(rule, message, sM = null, measured = null, expected = '') {
  return { rule, sM, message, measured, expected };
}

/** Sema-jellegu + szemantikus + geometriai validalas (W05 4.3/4.6/4.7 alapszint). */
export function validateTrackDocument(doc, surfaceIds) {
  const errors = [];
  const warnings = [];
  const id = doc?.meta?.id ?? '?';
  const err = (rule, message, sM, measured, expected) =>
    errors.push({ trackId: id, ...issue(rule, message, sM, measured, expected) });
  const warn = (rule, message) => warnings.push({ trackId: id, ...issue(rule, message) });

  for (const block of ['meta', 'centerline', 'surfaces', 'kerbs', 'boundaries', 'runoff', 'grid', 'timing', 'cameras', 'occupancy', 'crossings']) {
    if (doc?.[block] === undefined) err('schema-required', `hianyzo blokk: ${block}`);
  }
  if (errors.length > 0) return { errors, warnings, analysis: null };
  if (doc.meta.schemaVersion !== 1) err('schema-version', 'meta.schemaVersion != 1', null, doc.meta.schemaVersion, '1');
  if (!/^[a-z0-9][a-z0-9-]*$/.test(doc.meta.id ?? '')) err('schema-id', `ervenytelen id: ${doc.meta.id}`);
  const cps = doc.centerline.controlPoints ?? [];
  if (doc.centerline.interpolation !== 'centripetal-catmull-rom')
    err('schema-interpolation', 'centerline.interpolation nem centripetal-catmull-rom');
  if (doc.centerline.closed !== true) err('closed-loop', 'centerline.closed != true');
  if (cps.length < 4) err('control-points', 'kevesebb mint 4 kontrollpont', null, cps.length, '>=4');
  for (const [i, p] of cps.entries()) {
    if (![p.x, p.y, p.z, p.widthLeftM, p.widthRightM, p.bankDeg].every(Number.isFinite))
      err('control-points', `kontrollpont ${i}: nem veges szam`);
    const w = p.widthLeftM + p.widthRightM;
    if (w < THRESHOLDS.widthMinM || w > THRESHOLDS.widthMaxM)
      err('width-range', `kontrollpont ${i}: teljes szelesseg kivul esik`, null, round(w, 2), '8..20 m');
  }
  if (errors.length > 0) return { errors, warnings, analysis: null };

  const analysis = analyzeGeometry(cps);
  const lengthM = analysis.lengthM;
  const nominal = doc.meta.nominalLengthM;
  if (Number.isFinite(nominal)) {
    const devPct = (Math.abs(lengthM - nominal) / nominal) * 100;
    if (devPct > THRESHOLDS.lengthDeviationMaxPct)
      err('length-deviation', 'mert hossz elter a nevlegestol', null, round(devPct, 2), '<=2 %');
  }
  if (doc.meta.direction !== analysis.direction)
    err('direction', `meta.direction (${doc.meta.direction}) != mert koruljaras (${analysis.direction})`);
  if (Math.abs(Math.abs(analysis.winding) - 1) > 0.05)
    err('winding', 'koruljaras nem egyszeres (nyolcas/visszafordulas?)', null, round(analysis.winding, 3), '|winding|=1');
  if (analysis.rMinM < THRESHOLDS.minRadiusM)
    err('min-radius', 'minimalis sugar tul kicsi', null, round(analysis.rMinM, 2), '>=12 m');
  if (analysis.maxCurvatureJumpPer2M > THRESHOLDS.maxCurvatureJumpPer2M)
    err('curvature-jump', 'gorbulet-ugras tul nagy (2 m-es mintan)', null, round(analysis.maxCurvatureJumpPer2M, 4), '<=0.02 /m');
  if (analysis.maxGradePct > THRESHOLDS.maxGradePct)
    err('max-grade', 'emelkedo tul meredek', null, round(analysis.maxGradePct, 2), '<=12 %');
  if (doc.meta.elevationKnown === false)
    warn('elevation-unknown', 'magassagprofil ismeretlen (lapos helykitolto); emelkedo nem ellenorizheto');
  if (doc.meta.bankKnown === false) warn('bank-unknown', 'doles ismeretlen (0 fok helykitolto)');

  const crossings = doc.crossings ?? [];
  for (const hit of analysis.selfIntersections) {
    const declared = crossings.some(
      (c) =>
        (sInRange(hit.sAM, c.sRangeAM[0], c.sRangeAM[1], lengthM) &&
          sInRange(hit.sBM, c.sRangeBM[0], c.sRangeBM[1], lengthM)) ||
        (sInRange(hit.sAM, c.sRangeBM[0], c.sRangeBM[1], lengthM) &&
          sInRange(hit.sBM, c.sRangeAM[0], c.sRangeAM[1], lengthM)),
    );
    if (!declared)
      err('self-intersection', `be nem jelentett onmetszes s=${hit.sAM} / s=${hit.sBM}`, hit.sAM, null, 'nincs onmetszes vagy bejelentett keresztezodes >=5 m szintkulonbseggel');
  }
  for (const c of crossings) {
    if (c.levelDifferenceM < 5)
      err('crossing-level', `keresztezodes ${c.id}: szintkulonbseg < 5 m`, null, c.levelDifferenceM, '>=5 m');
  }
  const parallelRequired = analysis.widthMaxM + analysis.widthMaxM + THRESHOLDS.parallelExtraM;
  if (analysis.minParallelDistanceM <= parallelRequired)
    err('parallel-distance', `parhuzamos szakaszok tul kozel: s=${analysis.minParallelAtSM.join(' / s=')}`,
      analysis.minParallelAtSM[0], round(analysis.minParallelDistanceM, 2), `>${round(parallelRequired, 2)} m (szelessegosszeg+4)`);

  for (const zone of doc.surfaces ?? []) {
    if (!surfaceIds.has(zone.surfaceId)) err('surface-id', `ismeretlen surfaceId: ${zone.surfaceId}`, zone.sStartM);
    if (!(zone.lateralMinM < zone.lateralMaxM)) err('surface-zone', 'lateralMinM >= lateralMaxM', zone.sStartM);
    if (zone.wetness !== undefined && (zone.wetness < 0 || zone.wetness > 1))
      err('surface-wetness', 'wetness kivul esik [0,1]-en', zone.sStartM, zone.wetness, '0..1');
  }
  for (const kerb of doc.kerbs ?? []) {
    if (!['left', 'right'].includes(kerb.side)) err('kerb-side', `ervenytelen oldal: ${kerb.side}`, kerb.sStartM);
    if (!['flat', 'sausage', 'step'].includes(kerb.profile)) err('kerb-profile', `ervenytelen profil: ${kerb.profile}`, kerb.sStartM);
    if (!(kerb.widthM > 0) || !(kerb.heightM >= 0)) err('kerb-size', 'razoko meret ervenytelen', kerb.sStartM);
  }
  for (const r of doc.runoff ?? []) {
    if (!surfaceIds.has(r.surfaceId)) err('runoff-surface', `ismeretlen runoff surfaceId: ${r.surfaceId}`, r.sStartM);
    if (!(r.extentM >= 0)) err('runoff-extent', 'runoff extentM negativ', r.sStartM);
  }
  if ((doc.occupancy?.safetyMarginM ?? 0) < 2.0)
    err('occupancy-margin', 'biztonsagi sav < 2,0 m', null, doc.occupancy?.safetyMarginM, '>=2.0 m');

  const gates = doc.timing?.gates ?? [];
  if (gates.length < 3 || gates[0].sM !== 0 || gates[0].kind !== 'start-finish')
    err('gates-start', 'az elso kapu nem s=0 start-finish');
  for (let i = 0; i < gates.length; i++) {
    const cur = gates[i].sM;
    const next = i + 1 < gates.length ? gates[i + 1].sM : lengthM;
    if (i + 1 < gates.length && !(gates[i + 1].sM > cur)) err('gates-order', 'kapuk nem szigoruan novekvok', cur);
    const gap = next - cur;
    if (gap < 100 || gap > 400) err('gates-spacing', `kaputavolsag kivul esik`, cur, round(gap, 1), '100..400 m');
  }
  const gateSet = new Set(gates.map((g) => round(g.sM, 2)));
  for (const s of doc.timing?.sectorBoundariesSM ?? []) {
    if (!gateSet.has(round(s, 2))) err('sector-on-gate', `szektorhatar nem kapura esik: s=${s}`, s);
  }

  const grid = doc.grid ?? [];
  if (grid.length < 24) err('grid-count', 'rajthely kevesebb mint 24', null, grid.length, '>=24');
  const gridS = [...grid].map((g) => g.sM).sort((a, b) => a - b);
  for (let i = 1; i < gridS.length; i++) {
    if (gridS[i] - gridS[i - 1] < 7.99)
      err('grid-spacing', 'rajthelyek hosszaban tul kozel', gridS[i], round(gridS[i] - gridS[i - 1], 2), '>=8 m');
  }
  for (const slot of grid) {
    const behindM = lengthM - ((slot.sM % lengthM) + lengthM) % lengthM;
    if (behindM < 4 || behindM > 500)
      err('grid-behind-start', 'rajthely nem a celvonal mogott van (4..500 m)', slot.sM, round(behindM, 1), '4..500 m');
    const sample = sampleAtS(analysis.samples, lengthM, slot.sM);
    if (slot.lateralM > sample.widthLeftM - 0.5 || slot.lateralM < -(sample.widthRightM - 0.5))
      err('grid-inside-track', 'rajthely a palyan kivul', slot.sM, slot.lateralM, 'szelessegen belul');
  }

  if (doc.pitLane) {
    const pitBoundary = (doc.boundaries ?? []).find((b) => b.side === doc.pitLane.side);
    const openings = pitBoundary?.openings ?? [];
    const covers = (s, purpose) =>
      openings.some((o) => o.purpose === purpose && sInRange(s, o.sStartM, o.sEndM, lengthM));
    if (!covers(doc.pitLane.entrySM, 'pit-entry'))
      err('pit-opening', 'boxutca-bejarat nem bejelentett nyilasra esik', doc.pitLane.entrySM);
    if (!covers(doc.pitLane.exitSM, 'pit-exit'))
      err('pit-opening', 'boxutca-kijarat nem bejelentett nyilasra esik', doc.pitLane.exitSM);
    if ((doc.pitLane.boxes ?? []).length < 1) err('pit-boxes', 'nincs boxhely');
  }
  return { errors, warnings, analysis };
}

/**
 * Zona-validalas alapszint (W05 4.6): env.json elemek alaprajza nem metszheti
 * a foglalt zonat (uttets + razoko + kifuto + biztonsagi sav). Konzervativ
 * kozelites: korulirt kor sugara; a tavolsag a teljes nyomvonal minden
 * szakaszahoz mert (2 m-es mintak). overTrack csak >=6 m szabad magassaggal
 * es utkozesi proxyval.
 */
export function validateEnvPlacements(doc, env, analysis) {
  const errors = [];
  const lengthM = analysis.lengthM;
  const maxHalfWidth = Math.max(...analysis.samples.map((s) => Math.max(s.widthLeftM, s.widthRightM)));
  const maxRunoff = Math.max(0, ...(doc.runoff ?? []).map((r) => r.extentM));
  const margin = doc.occupancy?.safetyMarginM ?? 2.0;
  const requiredM = maxHalfWidth + maxRunoff + margin;
  for (const el of env.placements ?? []) {
    if (el.overTrack) {
      if (!(el.heightM >= 6.0) || el.collisionProxy !== true) {
        errors.push({
          trackId: doc.meta.id, rule: 'zone-overtrack', sM: null,
          message: `${el.id}: overTrack elem <6,0 m szabad magassaggal vagy proxy nelkul`,
          measured: el.heightM ?? null, expected: '>=6.0 m es collisionProxy=true',
        });
      }
      continue;
    }
    const radius = 0.5 * Math.hypot(el.footprintWidthM ?? 0, el.footprintDepthM ?? 0);
    let best = Infinity;
    let bestS = null;
    for (const s of analysis.samples) {
      const d = Math.hypot(s.x - el.x, s.z - el.z);
      if (d < best) {
        best = d;
        bestS = s.sM;
      }
    }
    const clearance = best - radius;
    if (clearance < requiredM) {
      errors.push({
        trackId: doc.meta.id, rule: 'zone-occupancy', sM: round(bestS, 1),
        message: `${el.id}: alaprajz foglalt zonat metsz (s=${round(bestS, 1)}, tavolsag=${round(clearance, 2)} m)`,
        measured: round(clearance, 2), expected: `>=${round(requiredM, 2)} m a kozepvonaltol`,
      });
    }
    void lengthM;
  }
  return errors;
}
