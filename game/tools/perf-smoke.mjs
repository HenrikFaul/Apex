#!/usr/bin/env node
// W01 perf-vaz: bundle-koltsegvetes. Valodi kepkockaido-meres D-REF/M-REF gepen (W19),
// CI szoftveres GL-en teljesitmenykapu nem adhato ki.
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
if (js > JS_BUDGET) {
  console.error('perf-smoke FAIL: JS bundle a koltsegvetes felett');
  process.exit(1);
}
console.log('perf-smoke PASS (bundle-koltsegvetes; kepkockaido: NOT RUN).');
