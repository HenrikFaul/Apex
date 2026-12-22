#!/usr/bin/env node
// Fuggosegi szabaly gepi ellenorzese (KOZOS_ALAP 2, W01 4.5):
//   core <- sim <- game; render/audio/ui/debug csak olvassa a sim pillanatkepet.
//   sim/core nem importal three.js-t, DOM-ot, megjelenitesi reteget.
//   Korkoros import barmely ket modul kozott hiba.
// Hasznalat: node tools/check-deps.mjs [--selftest]
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const LAYERS = ['core', 'sim', 'render', 'assets', 'audio', 'ui', 'game', 'debug'];
// Mely retegeket importalhatja az adott reteg (sajat magan kivul).
// Ez a tabla a W01 4.5 pont masolata; egysegteszt rogziti az egyezest.
export const ALLOWED = {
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

export function importsOf(source) {
  const importRe = /(?:from\s+|import\s*\(\s*|import\s+)['"]([^'"]+)['"]/g;
  return [...source.matchAll(importRe)].map((match) => match[1]);
}

function stripNonCode(source) {
  // Kommentek es karakterlancok nem kod: eltavolitjuk oket a tiltott-minta vizsgalat elott.
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '')
    .replace(/'(?:[^'\\]|\\.)*'/g, "''")
    .replace(/"(?:[^"\\]|\\.)*"/g, '""')
    .replace(/`(?:[^`\\]|\\.)*`/g, '``');
}

const FORBIDDEN_CORE_SIM = [
  [/\bdocument\b/, 'document (DOM)'],
  [/\bwindow\b/, 'window (DOM)'],
  [/\bnavigator\b/, 'navigator (DOM)'],
  [/Math\.random\s*\(/, 'Math.random'],
  [/performance\.now\s*\(/, 'performance.now'],
  [/Date\.now\s*\(/, 'Date.now'],
  [/location\.search\b/, 'location.search (URL-kapcsolo)'],
];

export function checkSource(relPath, source) {
  const errors = [];
  const layer = layerOf(relPath);
  if (!layer) return errors;
  for (const spec of importsOf(source)) {
    if (spec === 'three' || spec.startsWith('three/')) {
      if (layer !== 'render' && layer !== 'game') {
        errors.push(
          `${relPath}: '${layer}' reteg nem importalhat three.js-t (${spec}); ` +
            'a megjelenites a render reteg feladata — lasd KOZOS_ALAP 2. pont',
        );
      }
      continue;
    }
    if (!spec.startsWith('.') && !spec.startsWith('@/')) continue;
    const targetRel = spec.startsWith('@/')
      ? `src/${spec.slice(2)}`
      : relative(root, resolve(root, dirname(relPath), spec)).replaceAll('\\', '/');
    const targetLayer = layerOf(targetRel.endsWith('.ts') ? targetRel : `${targetRel}/x.ts`);
    if (targetLayer && targetLayer !== layer && !(ALLOWED[layer] ?? []).includes(targetLayer)) {
      errors.push(
        `${relPath}: tiltott fuggoseg ${layer} -> ${targetLayer} (${spec}); ` +
          'a megengedett iranyokat a W01 4.5 tabla rogziti',
      );
    }
  }
  if (layer === 'sim' || layer === 'core') {
    const code = stripNonCode(source);
    for (const [re, label] of FORBIDDEN_CORE_SIM) {
      if (re.test(code)) errors.push(`${relPath}: '${layer}' retegben tilos: ${label}`);
    }
    if (layer === 'sim') {
      for (const [re, label] of [
        [/\bsetTimeout\s*\(/, 'setTimeout'],
        [/\bsetInterval\s*\(/, 'setInterval'],
        [/\brequestAnimationFrame\s*\(/, 'requestAnimationFrame'],
      ]) {
        if (re.test(code)) {
          errors.push(`${relPath}: 'sim' retegben tilos: ${label} (szimulacios utemezo kotelezo)`);
        }
      }
    }
  }
  return errors;
}

/** Korkoros importok keresese; edges: Map<fajl, celFajl[]>. Visszaadja a koroket. */
export function findCycles(edges) {
  const cycles = [];
  const state = new Map(); // 1 = latogatas alatt, 2 = kesz
  const stack = [];
  function visit(node) {
    state.set(node, 1);
    stack.push(node);
    for (const next of edges.get(node) ?? []) {
      if (!edges.has(next)) continue;
      if (state.get(next) === 1) {
        cycles.push([...stack.slice(stack.indexOf(next)), next]);
      } else if (!state.has(next)) {
        visit(next);
      }
    }
    stack.pop();
    state.set(node, 2);
  }
  for (const node of edges.keys()) {
    if (!state.has(node)) visit(node);
  }
  return cycles;
}

function resolveImportFile(fromRel, spec) {
  if (!spec.startsWith('.') && !spec.startsWith('@/')) return undefined;
  const base = spec.startsWith('@/')
    ? join(root, 'src', spec.slice(2))
    : resolve(root, dirname(fromRel), spec);
  const candidates = [base, `${base}.ts`, base.replace(/\.js$/, '.ts'), join(base, 'index.ts')];
  for (const candidate of candidates) {
    if (candidate.endsWith('.ts') && existsSync(candidate)) {
      return relative(root, candidate).replaceAll('\\', '/');
    }
  }
  return undefined;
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

export function checkTree() {
  const files = walk(join(root, 'src'));
  const errors = [];
  const edges = new Map();
  for (const file of files) {
    const rel = relative(root, file).replaceAll('\\', '/');
    const source = readFileSync(file, 'utf8');
    errors.push(...checkSource(rel, source));
    edges.set(
      rel,
      importsOf(source)
        .map((spec) => resolveImportFile(rel, spec))
        .filter((target) => target !== undefined),
    );
  }
  for (const cycle of findCycles(edges)) {
    errors.push(`korkoros import: ${cycle.join(' -> ')}`);
  }
  return { fileCount: files.length, errors };
}

function selftest() {
  const bad = checkSource(
    'src/sim/vehicle/x.ts',
    "import * as THREE from 'three';\nconst t = performance.now();\nsetTimeout(() => {}, 1);",
  );
  const good = checkSource('src/sim/vehicle/x.ts', "import { Prng } from '../../core/prng';");
  const badLayer = checkSource('src/sim/ai/y.ts', "import { x } from '../../render/scene';");
  const cycles = findCycles(
    new Map([
      ['src/core/a.ts', ['src/core/b.ts']],
      ['src/core/b.ts', ['src/core/a.ts']],
      ['src/core/c.ts', ['src/core/a.ts']],
    ]),
  );
  console.log(
    `selftest: tiltott three+ora+idozito -> ${bad.length} hiba; jo import -> ${good.length} hiba; ` +
      `sim->render -> ${badLayer.length} hiba; korkoros -> ${cycles.length} kor`,
  );
  if (bad.length < 3 || good.length !== 0 || badLayer.length < 1 || cycles.length !== 1) {
    console.error('SELFTEST FAIL');
    process.exit(1);
  }
  console.log('SELFTEST PASS');
}

const invokedDirectly =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;
if (invokedDirectly) {
  if (process.argv.includes('--selftest')) {
    selftest();
  } else {
    const { fileCount, errors } = checkTree();
    if (errors.length > 0) {
      console.error(`Fuggosegi szabaly sertese (${errors.length}):`);
      for (const e of errors) console.error(`  ${e}`);
      process.exit(1);
    }
    console.log(`check-deps PASS: ${fileCount} forrasfajl, 0 sertés, 0 korkoros import.`);
  }
}
