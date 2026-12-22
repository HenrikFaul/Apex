#!/usr/bin/env node
// Palyageometria-epito v0 (W05 4.5, T-W05-08 alapszint).
//   node tools/track/build-geometry.mjs <azonosito> [...] [--out <konyvtar>]
// Kimenet: data/tracks/<id>/geometry.v0.json — DOKUMENTALT KOZTES FORMATUM,
// meg NEM GLB es nincs a W04 manifestben (az integracio nyitott pont).
// Tartalom: uttest-szalag (gorbület szerint 1-2 m hosszirany, 6 kereszt-
// szegmens), razokovek, kifuto-szalagok, falak a hatar-polilinekbol (a
// boxnyilasok kihagyva), rajtvonal + rajthelyek. UV meterben (kereszt, s),
// uv2 = UV/50 nagylepteku variaciohoz. Determinisztikus: azonos bemenetre
// azonos kimenet (a forras sha256-a a fejlecben).
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyzeGeometry, offsetPoint, round, sampleAtS, sInRange } from './geometry.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const r4 = (v) => round(v, 4);

class MeshBuilder {
  constructor(name, materialRef) {
    this.name = name;
    this.materialRef = materialRef;
    this.positions = [];
    this.normals = [];
    this.uv = [];
    this.uv2 = [];
    this.indices = [];
  }
  vertex(p, n, u, v) {
    this.positions.push(r4(p.x), r4(p.y), r4(p.z));
    this.normals.push(r4(n.x), r4(n.y), r4(n.z));
    this.uv.push(r4(u), r4(v));
    this.uv2.push(r4(u / 50), r4(v / 50));
    return this.positions.length / 3 - 1;
  }
  quad(a, b, c, d) {
    this.indices.push(a, b, c, a, c, d);
  }
  finish() {
    return {
      name: this.name,
      materialRef: this.materialRef,
      vertexCount: this.positions.length / 3,
      triangleCount: this.indices.length / 3,
      positions: this.positions,
      normals: this.normals,
      uv: this.uv,
      uv2: this.uv2,
      indices: this.indices,
    };
  }
}

function upNormal(sample) {
  const bankRad = (sample.bankDeg * Math.PI) / 180;
  const lx = sample.tz;
  const lz = -sample.tx;
  return { x: -lx * Math.sin(bankRad), y: Math.cos(bankRad), z: -lz * Math.sin(bankRad) };
}

/** Szalag ket oldaleltolas kozott, keresztiranyu szegmensekkel. */
function ribbon(mesh, analysis, sFrom, sTo, lateralFrom, lateralTo, crossSegments, heightAt = () => 0) {
  const lengthM = analysis.lengthM;
  const span = sTo >= sFrom ? sTo - sFrom : sTo - sFrom + lengthM;
  const rows = [];
  let s = 0;
  while (true) {
    const atS = sFrom + Math.min(s, span);
    const sample = sampleAtS(analysis.samples, lengthM, atS);
    const stepM = Math.abs(sample.curvaturePerM) > 1 / 60 ? 1 : 2;
    const row = [];
    for (let c = 0; c <= crossSegments; c++) {
      const lateral = lateralFrom(sample) + ((lateralTo(sample) - lateralFrom(sample)) * c) / crossSegments;
      const p = offsetPoint(sample, lateral);
      p.y += heightAt(c / crossSegments, sample);
      row.push(mesh.vertex(p, upNormal(sample), lateral, atS));
    }
    rows.push(row);
    if (s >= span) break;
    s += stepM;
  }
  for (let r = 0; r + 1 < rows.length; r++) {
    for (let c = 0; c < crossSegments; c++) {
      mesh.quad(rows[r][c], rows[r][c + 1], rows[r + 1][c + 1], rows[r + 1][c]);
    }
  }
  return rows.length;
}

export function buildGeometry(doc) {
  const analysis = analyzeGeometry(doc.centerline.controlPoints);
  const lengthM = analysis.lengthM;
  const meshes = [];

  const road = new MeshBuilder('road', 'mat-surface-asphalt');
  ribbon(road, analysis, 0, lengthM, (s) => -s.widthRightM, (s) => s.widthLeftM, 6);
  meshes.push(road.finish());

  const kerbMesh = new MeshBuilder('kerbs', 'mat-surface-kerb');
  for (const kerb of doc.kerbs ?? []) {
    const sign = kerb.side === 'left' ? 1 : -1;
    ribbon(
      kerbMesh, analysis, kerb.sStartM, kerb.sEndM,
      (s) => sign * (kerb.side === 'left' ? s.widthLeftM : s.widthRightM),
      (s) => sign * ((kerb.side === 'left' ? s.widthLeftM : s.widthRightM) + kerb.widthM),
      2,
      (f) => kerb.heightM * Math.sin(Math.PI * f),
    );
  }
  if (kerbMesh.indices.length > 0) meshes.push(kerbMesh.finish());

  for (const side of ['left', 'right']) {
    const zones = (doc.runoff ?? []).filter((r) => r.side === side);
    if (zones.length === 0) continue;
    const sign = side === 'left' ? 1 : -1;
    const mesh = new MeshBuilder(`runoff-${side}`, `surface-${zones[0].surfaceId}`);
    for (const zone of zones) {
      ribbon(
        mesh, analysis, zone.sStartM, Math.min(zone.sEndM, lengthM),
        (s) => sign * (side === 'left' ? s.widthLeftM : s.widthRightM),
        (s) => sign * ((side === 'left' ? s.widthLeftM : s.widthRightM) + zone.extentM),
        2,
      );
    }
    meshes.push(mesh.finish());
  }

  for (const boundary of doc.boundaries ?? []) {
    const mesh = new MeshBuilder(`wall-${boundary.id}`, `mat-wall-${boundary.type}`);
    const pts = boundary.points;
    const segCount = pts.length - 1;
    for (let i = 0; i < segCount; i++) {
      const sMid = ((i + 0.5) / segCount) * lengthM;
      const inOpening = (boundary.openings ?? []).some((o) => sInRange(sMid, o.sStartM, o.sEndM, lengthM));
      if (inOpening) continue;
      const a = pts[i];
      const b = pts[i + 1];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const len = Math.hypot(dx, dz) || 1;
      const n = { x: dz / len, y: 0, z: -dx / len };
      const v0 = mesh.vertex(a, n, i * 25, 0);
      const v1 = mesh.vertex(b, n, (i + 1) * 25, 0);
      const v2 = mesh.vertex({ x: b.x, y: b.y + boundary.heightM, z: b.z }, n, (i + 1) * 25, boundary.heightM);
      const v3 = mesh.vertex({ x: a.x, y: a.y + boundary.heightM, z: a.z }, n, i * 25, boundary.heightM);
      mesh.quad(v0, v1, v2, v3);
    }
    meshes.push(mesh.finish());
  }

  const markings = new MeshBuilder('markings', 'mat-surface-paint');
  const startSample = sampleAtS(analysis.samples, lengthM, 0);
  ribbon(markings, analysis, lengthM - 0.25, 0.25, (s) => -s.widthRightM, (s) => s.widthLeftM, 1, () => 0.01);
  void startSample;
  for (const slot of doc.grid ?? []) {
    ribbon(
      markings, analysis, slot.sM - 2.2, slot.sM + 2.2,
      () => slot.lateralM - 1.1, () => slot.lateralM + 1.1, 1, () => 0.01,
    );
  }
  meshes.push(markings.finish());

  const triangles = meshes.reduce((sum, m) => sum + m.triangleCount, 0);
  const vertices = meshes.reduce((sum, m) => sum + m.vertexCount, 0);
  return {
    format: 'apex-track-geometry-v0',
    formatNote:
      'Koztes formatum (W05 4.5 v0): meg nem GLB, nincs W04 manifestben. ' +
      'Koordinata: Y felfele, meter. UV meterben (keresztirany, s), uv2=UV/50.',
    trackId: doc.meta.id,
    lengthM: round(lengthM, 2),
    stats: { meshes: meshes.length, drawCalls: meshes.length, triangles, vertices },
    meshes,
  };
}

function main() {
  const args = process.argv.slice(2);
  const outIdx = args.indexOf('--out');
  const outDir = outIdx >= 0 ? args[outIdx + 1] : null;
  const ids = args.filter((a, i) => !a.startsWith('--') && (outIdx < 0 || i !== outIdx + 1));
  if (ids.length === 0) {
    console.error('Hasznalat: node tools/track/build-geometry.mjs <azonosito> [...] [--out <konyvtar>]');
    process.exit(2);
  }
  for (const id of ids) {
    const dir = join(root, 'data', 'tracks', id);
    const trackPath = join(dir, 'track.json');
    if (!existsSync(trackPath)) {
      console.error(`[track:build] ${id}: nincs track.json`);
      process.exit(1);
    }
    const source = readFileSync(trackPath);
    const doc = JSON.parse(source.toString('utf8'));
    const geometry = buildGeometry(doc);
    geometry.sourceTrackSha256 = createHash('sha256').update(source).digest('hex');
    const targetDir = outDir ?? dir;
    mkdirSync(targetDir, { recursive: true });
    const outPath = join(targetDir, 'geometry.v0.json');
    writeFileSync(outPath, JSON.stringify(geometry) + '\n');
    console.log(
      JSON.stringify({
        id,
        lengthM: geometry.lengthM,
        triangles: geometry.stats.triangles,
        vertices: geometry.stats.vertices,
        drawCalls: geometry.stats.drawCalls,
        meshes: geometry.meshes.map((m) => `${m.name}:${m.triangleCount}`),
        out: outPath.replace(root + '/', ''),
      }),
    );
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
