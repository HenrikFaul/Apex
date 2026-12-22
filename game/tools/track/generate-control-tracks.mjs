#!/usr/bin/env node
// Kontrollpalyak generalasa parameterekbol (W05 4.9, T-W05-10).
//   node tools/track/generate-control-tracks.mjs [--config params.json]
// Kimenet: data/tracks/apex-oval/track.json, data/tracks/apex-test/track.json
// A palyak analitikus elemekbol (egyenes/iv) epulnek; a kontrollpontok az
// elemek suru mintai, igy a centripetal Catmull-Rom kozelitoen visszaadja az
// analitikus hosszat (a merest a validator ellenorzi, <=2% a nevlegeshez).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { round } from './geometry.mjs';
import { buildTrackDocument } from './track-data.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

export const PARAMS = {
  oval: { straightM: 800, radiusM: 180, bankDeg: 9, widthM: 14 },
  test: {
    widthM: 12,
    mainStraightM: 1000,
    startOffsetM: 250,
    circleLargeRadiusM: 150,
    circleSmallRadiusM: 50,
    hairpinRadiusM: 15,
    chicaneRadiusM: 50,
    fastArcRadiusM: 220,
    closureRadiusM: 60,
  },
};

/** Elemepito: allapot (x,z,irany), kontrollpontokat gyujt s-jelolessel. */
class PathBuilder {
  constructor(x, z, hx, hz, widthM) {
    this.x = x;
    this.z = z;
    this.hx = hx;
    this.hz = hz;
    this.s = 0;
    this.widthM = widthM;
    this.points = [];
    this.elements = [];
    this.push(0);
  }
  left() {
    return [this.hz, -this.hx];
  }
  push(bankDeg) {
    this.points.push({
      x: this.x,
      y: 0,
      z: this.z,
      widthLeftM: this.widthM / 2,
      widthRightM: this.widthM / 2,
      bankDeg,
      sApproxM: this.s,
    });
  }
  straight(lengthM, { tag, bankFrom = 0, bankTo = 0, stepM = 6.25 } = {}) {
    const sStart = this.s;
    const steps = Math.max(1, Math.round(lengthM / stepM));
    for (let i = 1; i <= steps; i++) {
      const d = (lengthM * i) / steps;
      this.x += this.hx * (lengthM / steps);
      this.z += this.hz * (lengthM / steps);
      this.s = sStart + d;
      this.push(bankFrom + ((bankTo - bankFrom) * i) / steps);
    }
    this.elements.push({ tag, sStartM: sStart, sEndM: this.s, lengthM });
    return this;
  }
  /** dir: +1 bal kanyar, -1 jobb kanyar. bankDeg elojeles (bal oldal magasabb: +). */
  arc(radiusM, angleDeg, dir, { tag, bankDeg = 0 } = {}) {
    const sStart = this.s;
    const [lx, lz] = this.left();
    const cx = this.x + dir * lx * radiusM;
    const cz = this.z + dir * lz * radiusM;
    const stepDeg = Math.min(15, Math.max(3.75, (6.25 / radiusM) * (180 / Math.PI)));
    const steps = Math.max(2, Math.round(angleDeg / stepDeg));
    const vx = this.x - cx;
    const vz = this.z - cz;
    const hx0 = this.hx;
    const hz0 = this.hz;
    for (let i = 1; i <= steps; i++) {
      const a = ((dir * angleDeg * i) / steps) * (Math.PI / 180);
      // Forgatas balra pozitiv szoggel: v' = v*cos(a) + left(v)*sin(a)
      const rx = vx * Math.cos(a) + vz * Math.sin(a);
      const rz = vz * Math.cos(a) - vx * Math.sin(a);
      this.x = cx + rx;
      this.z = cz + rz;
      this.hx = hx0 * Math.cos(a) + hz0 * Math.sin(a);
      this.hz = hz0 * Math.cos(a) - hx0 * Math.sin(a);
      this.s = sStart + radiusM * ((angleDeg * i) / steps) * (Math.PI / 180);
      this.push(bankDeg);
    }
    this.elements.push({ tag, sStartM: sStart, sEndM: this.s, lengthM: this.s - sStart, radiusM });
    return this;
  }
}

function finishPoints(builder) {
  // Az utolso pontnak egybe kell esnie az elsovel (zart hurok); elhagyjuk.
  const pts = builder.points.slice(0, -1);
  return pts.map((p) => ({
    x: round(p.x, 3),
    y: 0,
    z: round(p.z, 3),
    widthLeftM: p.widthLeftM,
    widthRightM: p.widthRightM,
    bankDeg: round(p.bankDeg, 3),
  }));
}

function buildOval(p) {
  const half = p.straightM / 2;
  const bank = -p.bankDeg; // bal kanyar, befelé dol: bal oldal alacsonyabb
  const b = new PathBuilder(0, p.radiusM, 1, 0, p.widthM);
  b.straight(half - 60, { tag: 'straight-south' })
    .straight(60, { tag: 'bank-ramp-in', bankFrom: 0, bankTo: bank, stepM: 20 })
    .arc(p.radiusM, 180, +1, { tag: 'arc-east', bankDeg: bank })
    .straight(60, { tag: 'bank-ramp-out', bankFrom: bank, bankTo: 0, stepM: 20 })
    .straight(p.straightM - 120, { tag: 'straight-north' })
    .straight(60, { tag: 'bank-ramp-in', bankFrom: 0, bankTo: bank, stepM: 20 })
    .arc(p.radiusM, 180, +1, { tag: 'arc-west', bankDeg: bank })
    .straight(60, { tag: 'bank-ramp-out', bankFrom: bank, bankTo: 0, stepM: 20 })
    .straight(half - 60, { tag: 'straight-south-return' });
  const nominalLengthM = 2 * p.straightM + 2 * Math.PI * p.radiusM;
  const arcEast = b.elements.find((e) => e.tag === 'arc-east');
  const arcWest = b.elements.find((e) => e.tag === 'arc-west');
  const { doc, analysis } = buildTrackDocument({
    id: 'apex-oval',
    displayName: 'Apex Oval',
    inspirationNote: 'Fiktiv kontrollpalya (W05 4.9): 2x800 m egyenes, 2xR180 9 fokban dontott kanyar, 14 m szelesseg.',
    nominalLengthM,
    controlPoints: finishPoints(b),
    generator: { tool: 'tools/track/generate-control-tracks.mjs', version: 'w05-b-1', params: p },
    kerbs: [
      { sStartM: round(arcEast.sStartM, 2), sEndM: round(arcEast.sEndM, 2), side: 'left', profile: 'flat', widthM: 1.2, heightM: 0.03 },
      { sStartM: round(arcWest.sStartM, 2), sEndM: round(arcWest.sEndM, 2), side: 'left', profile: 'flat', widthM: 1.2, heightM: 0.03 },
    ],
    runoff: {
      left: { extentM: 10, surfaceId: 2 },
      right: { extentM: 12, surfaceId: 0 },
    },
    walls: {
      left: { type: 'guardrail', heightM: 0.75, restitution: 0.25, friction: 0.6 },
      right: { type: 'concrete', heightM: 1.0, restitution: 0.35, friction: 0.8 },
    },
    pitSide: 'right',
  });
  return { doc, analysis, elements: b.elements };
}

function buildTest(p) {
  const b = new PathBuilder(p.startOffsetM, 0, 1, 0, p.widthM);
  b.straight(p.mainStraightM - p.startOffsetM, { tag: 'main-straight' })
    .arc(p.circleLargeRadiusM, 180, +1, { tag: 'circle-r150' })
    .straight(250, { tag: 'tech-entry' })
    .arc(p.circleSmallRadiusM, 180, -1, { tag: 'circle-r50' })
    .straight(60, { tag: 'hairpin-approach' })
    .arc(p.hairpinRadiusM, 180, +1, { tag: 'hairpin-r15' })
    .straight(500, { tag: 'tech-straight' })
    .arc(p.chicaneRadiusM, 45, -1, { tag: 'chicane-1' })
    .arc(p.chicaneRadiusM, 90, +1, { tag: 'chicane-2' })
    .arc(p.chicaneRadiusM, 45, -1, { tag: 'chicane-3' })
    .straight(80, { tag: 'fast-arc-approach' })
    .arc(p.fastArcRadiusM, 90, +1, { tag: 'fast-arc-r220' });
  // Zaras: egyenes delre, R60 iv keletre, egyenes a rajtig (z=0 vonalon).
  const closureStraightM = -p.closureRadiusM - b.z;
  if (!(closureStraightM > 20)) throw new Error(`zarasi egyenes tul rovid: ${closureStraightM}`);
  b.straight(closureStraightM, { tag: 'closure-straight' })
    .arc(p.closureRadiusM, 90, +1, { tag: 'closure-arc' });
  const returnStraightM = p.startOffsetM - b.x;
  if (!(returnStraightM > 20) || Math.abs(b.z) > 1e-6)
    throw new Error(`zarasi hiba: return=${returnStraightM}, z=${b.z}`);
  b.straight(returnStraightM, { tag: 'return-straight' });

  const el = (tag) => b.elements.find((e) => e.tag === tag);
  const nominalLengthM = b.s;
  const techStart = el('tech-entry').sStartM;
  const techEnd = el('fast-arc-r220').sEndM;
  const cones = [];
  for (let s = 450; s <= 750; s += 30) cones.push(s);
  const measurementZones = [
    { id: 'straight-1km', description: '1 km-es egyenes (a celvonalon ativelo, z=0 vonal)', sRangesM: [[round(nominalLengthM - p.startOffsetM, 2), round(nominalLengthM, 2)], [0, p.mainStraightM - p.startOffsetM]], lengthM: p.mainStraightM },
    { id: 'dry-wet-strips', description: 'Szraz (jobb fel) es nedves (bal fel, wetness=1) sav egymas mellett', sRangesM: [[100, 400]], lengthM: 300 },
    { id: 'slalom', description: 'Szlalom-jelolesek 30 m-enkent', sRangesM: [[450, 750]], lengthM: 300, coneSM: cones },
    { id: 'kerb-strip', description: 'Egyseges razoko-sav (jobb oldal, flat profil)', sRangesM: [[500, 700]], lengthM: 200 },
    { id: 'circle-r150', description: 'R150 korpalya-szakasz (felkor; elteres dokumentalva)', sRangesM: [[round(el('circle-r150').sStartM, 2), round(el('circle-r150').sEndM, 2)]], radiusM: p.circleLargeRadiusM },
    { id: 'circle-r50', description: 'R50 korpalya-szakasz (felkor; elteres dokumentalva)', sRangesM: [[round(el('circle-r50').sStartM, 2), round(el('circle-r50').sEndM, 2)]], radiusM: p.circleSmallRadiusM },
    { id: 'tech-loop', description: 'Technikai hurok: R15 hajtu + sikan (R50) + R220 gyors iv', sRangesM: [[round(techStart, 2), round(techEnd, 2)]], lengthM: round(techEnd - techStart, 2) },
  ];
  const { doc, analysis } = buildTrackDocument({
    id: 'apex-test',
    displayName: 'Apex Meropalya',
    inspirationNote:
      'Fiktiv meropalya (W05 4.9). ELTERES: az R50/R150 "korpalya" egyetlen zart hurokban nem lehet teljes kor onmetszes nelkul, ezert felkor-ivekkent valosul meg; a technikai hurok a fo hurok resze (~1,6 km). Reszletek: measurementZones.',
    nominalLengthM,
    controlPoints: finishPoints(b),
    generator: { tool: 'tools/track/generate-control-tracks.mjs', version: 'w05-b-1', params: p },
    measurementZones,
    surfaceZones: [
      { sStartM: 100, sEndM: 400, lateralMinM: 0, lateralMaxM: p.widthM / 2, surfaceId: 0, wetness: 1.0 },
      { sStartM: 100, sEndM: 400, lateralMinM: -p.widthM / 2, lateralMaxM: 0, surfaceId: 0, wetness: 0.0 },
      { sStartM: 450, sEndM: 750, lateralMinM: -1, lateralMaxM: 1, surfaceId: 5, wetness: 0.0 },
      { sStartM: round(el('circle-r150').sStartM, 2), sEndM: round(el('circle-r150').sEndM, 2), lateralMinM: -(p.widthM / 2 + 8), lateralMaxM: -p.widthM / 2, surfaceId: 3, wetness: 0.0 },
    ],
    kerbs: [
      { sStartM: 500, sEndM: 700, side: 'right', profile: 'flat', widthM: 1.2, heightM: 0.03 },
      { sStartM: round(el('circle-r150').sStartM, 2), sEndM: round(el('circle-r150').sEndM, 2), side: 'left', profile: 'flat', widthM: 1.2, heightM: 0.03 },
      { sStartM: round(el('hairpin-r15').sStartM, 2), sEndM: round(el('hairpin-r15').sEndM, 2), side: 'left', profile: 'sausage', widthM: 1.0, heightM: 0.06 },
      { sStartM: round(el('chicane-1').sStartM, 2), sEndM: round(el('chicane-3').sEndM, 2), side: 'left', profile: 'flat', widthM: 1.2, heightM: 0.03 },
      { sStartM: round(el('chicane-1').sStartM, 2), sEndM: round(el('chicane-3').sEndM, 2), side: 'right', profile: 'flat', widthM: 1.2, heightM: 0.03 },
      { sStartM: round(el('fast-arc-r220').sStartM, 2), sEndM: round(el('fast-arc-r220').sEndM, 2), side: 'left', profile: 'flat', widthM: 1.2, heightM: 0.03 },
    ],
    runoff: {
      left: { extentM: 8, surfaceId: 3 },
      right: { extentM: 8, surfaceId: 2 },
    },
    pitSide: 'right',
  });
  return { doc, analysis, elements: b.elements };
}

function main() {
  const args = process.argv.slice(2);
  const configIdx = args.indexOf('--config');
  const params = globalThis.structuredClone(PARAMS);
  if (configIdx >= 0) {
    const override = JSON.parse(readFileSync(args[configIdx + 1], 'utf8'));
    for (const key of Object.keys(override)) Object.assign(params[key] ?? {}, override[key]);
  }
  for (const [id, built] of [
    ['apex-oval', buildOval(params.oval)],
    ['apex-test', buildTest(params.test)],
  ]) {
    const dir = join(root, 'data', 'tracks', id);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'track.json'), JSON.stringify(built.doc, null, 2) + '\n');
    console.log(
      JSON.stringify({
        id,
        nominalLengthM: built.doc.meta.nominalLengthM,
        measuredLengthM: round(built.analysis.lengthM, 2),
        controlPoints: built.doc.centerline.controlPoints.length,
        gates: built.doc.timing.gates.length,
        grid: built.doc.grid.length,
        direction: built.doc.meta.direction,
        rMinM: round(built.analysis.rMinM, 2),
        minParallelDistanceM: round(built.analysis.minParallelDistanceM, 2),
      }),
    );
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
