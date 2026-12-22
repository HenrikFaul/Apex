#!/usr/bin/env node
// W01 perf-vaz: bundle-koltsegvetes. Valodi kepkockaido-meres D-REF/M-REF gepen (W19),
// CI szoftveres GL-en teljesitmenykapu nem adhato ki.
// Csak az eles dist/ szamit: a W03 harness devOnly buildje dist-harness/-be
// kerul (vite --mode harness), nem ide. A keret (512 KiB) valtozatlan;
// HOLD: a three.js WebGLRenderer onmagaban ~536 kB minifikalva, tehat a
// jatek JS-e a harness nelkul is a keret felett van — dontes (keret ADR-rel
// vagy render-ut valtas) tulaj/W19, itt nem lazitunk.
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
if (!existsSync(dist)) {
  console.error('perf-smoke FAIL: dist/ hianyzik (futtasd: npm run build)');
  process.exit(1);
}
function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );
}
const files = walk(dist).map((f) => ({ f, bytes: statSync(f).size }));
const total = files.reduce((s, x) => s + x.bytes, 0);
const js = files.filter((x) => x.f.endsWith('.js')).reduce((s, x) => s + x.bytes, 0);
const JS_BUDGET = 512 * 1024;
console.log(
  `dist osszesen: ${total} byte (${files.length} fajl), JS: ${js} byte, JS-koltsegvetes: ${JS_BUDGET} byte`,
);
for (const x of files.filter((f) => f.f.endsWith('.js')).sort((a, b) => b.bytes - a.bytes)) {
  console.log(`  JS ${x.f.replace(`${dist}/`, '')}: ${x.bytes} byte`);
}
if (js > JS_BUDGET) {
  console.error('perf-smoke FAIL: JS bundle a koltsegvetes felett');
  process.exit(1);
}
console.log('perf-smoke PASS (bundle-koltsegvetes; kepkockaido: NOT RUN).');
