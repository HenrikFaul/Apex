#!/usr/bin/env node
// Fuggosegi szabaly gepi ellenorzese (KOZOS_ALAP 2):
//   core <- sim <- game; render/audio/ui/debug csak olvassa a sim pillanatkepet.
//   sim/core nem importal three.js-t, DOM-ot, megjelenitesi reteget.
// Hasznalat: node tools/check-deps.mjs [--selftest]
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const LAYERS = ['core', 'sim', 'render', 'assets', 'audio', 'ui', 'game', 'debug'];
// Mely retegeket importalhatja az adott reteg (sajat magan kivul).
const ALLOWED = {
  core: [],
  sim: ['core'],
  assets: ['core'],
  render: ['core', 'sim', 'assets'],
  audio: ['core', 'sim', 'assets'],
  ui: ['core', 'sim', 'assets'],
  debug: ['core', 'sim', 'render', 'assets', 'audio', 'ui'],
  game: LAYERS,
};

export function layerOf(relPath) {
  const m = relPath.replaceAll('\\', '/').match(/^src\/([a-z]+)\//);
  return m ? m[1] : null;
}

export function checkSource(relPath, source) {
  const errors = [];
  const layer = layerOf(relPath);
  if (!layer) return errors;
  const importRe = /(?:from\s+|import\s*\(\s*|import\s+)['"]([^'"]+)['"]/g;
  for (const match of source.matchAll(importRe)) {
    const spec = match[1];
    if (spec === 'three' || spec.startsWith('three/')) {
      if (layer !== 'render' && layer !== 'game') {
        errors.push(`${relPath}: '${layer}' reteg nem importalhat three.js-t (${spec})`);
      }
      continue;
    }
    if (!spec.startsWith('.') && !spec.startsWith('@/')) continue;
    const targetRel = spec.startsWith('@/')
      ? `src/${spec.slice(2)}`
      : relative(root, resolve(root, dirname(relPath), spec)).replaceAll('\\', '/');
    const targetLayer = layerOf(targetRel.endsWith('.ts') ? targetRel : `${targetRel}/x.ts`);
    if (targetLayer && targetLayer !== layer && !(ALLOWED[layer] ?? []).includes(targetLayer)) {
      errors.push(`${relPath}: tiltott fuggoseg ${layer} -> ${targetLayer} (${spec})`);
    }
  }
  if (layer === 'sim' || layer === 'core') {
    // Kommentek es karakterlancok nem kod: eltavolitjuk oket a tiltott-minta vizsgalat elott.
    source = source
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*$/gm, '')
      .replace(/'(?:[^'\\]|\\.)*'/g, "''")
      .replace(/"(?:[^"\\]|\\.)*"/g, '""')
      .replace(/`(?:[^`\\]|\\.)*`/g, '``');
    for (const [re, label] of [
      [/\bdocument\b/, 'document (DOM)'],
      [/\bwindow\b/, 'window (DOM)'],
      [/Math\.random\s*\(/, 'Math.random'],
      [/performance\.now\s*\(/, 'performance.now'],
      [/Date\.now\s*\(/, 'Date.now'],
    ]) {
      if (re.test(source)) errors.push(`${relPath}: '${layer}' retegben tilos: ${label}`);
    }
  }
  return errors;
}

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (p.endsWith('.ts')) out.push(p);
  }
  return out;
}

if (process.argv.includes('--selftest')) {
  const bad = checkSource(
    'src/sim/vehicle/x.ts',
    "import * as THREE from 'three';\nconst t = performance.now();",
  );
  const good = checkSource('src/sim/vehicle/x.ts', "import { Prng } from '../../core/prng.js';");
  const badLayer = checkSource('src/sim/ai/y.ts', "import { x } from '../../render/scene.js';");
  console.log(
    `selftest: tiltott three+ora -> ${bad.length} hiba; jo import -> ${good.length} hiba; sim->render -> ${badLayer.length} hiba`,
  );
  if (bad.length < 2 || good.length !== 0 || badLayer.length < 1) {
    console.error('SELFTEST FAIL');
    process.exit(1);
  }
  console.log('SELFTEST PASS');
  process.exit(0);
}

const files = walk(join(root, 'src'));
const errors = files.flatMap((f) =>
  checkSource(relative(root, f).replaceAll('\\', '/'), readFileSync(f, 'utf8')),
);
if (errors.length > 0) {
  console.error(`Fuggosegi szabaly sertese (${errors.length}):`);
  for (const e of errors) console.error(`  ${e}`);
  process.exit(1);
}
console.log(`check-deps PASS: ${files.length} forrasfajl, 0 sertés.`);
