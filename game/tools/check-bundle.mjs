#!/usr/bin/env node
// Csomag-szoveg ellenorzes (W02-G4): a jatek eles csomagjaban nincs
// URL-olvasas (location.search / URLSearchParams), tehat nincs URL
// kill-switch (DEF-033). A vizsgalat a dist/index.html altal hivatkozott
// JS fajlokra vonatkozik; a kulon fejlesztoi harness-oldal (W03) nem a
// jatek resze, azt a szkript explicit kizaraskent jelenti. A lejart
// feature flaget a validateFeatureFlags egysegtesztje fogja meg.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const indexHtml = join(dist, 'index.html');
if (!existsSync(indexHtml)) {
  console.error('check-bundle FAIL: dist/index.html hianyzik (futtasd: npm run build)');
  process.exit(1);
}

const html = readFileSync(indexHtml, 'utf8');
const referenced = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+\.js)"/g)].map((m) =>
  join(dist, m[1]),
);
if (referenced.length === 0) {
  console.error('check-bundle FAIL: a dist/index.html nem hivatkozik JS csomagra');
  process.exit(1);
}

function walkJs(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return walkJs(path);
    return entry.name.endsWith('.js') ? [path] : [];
  });
}
const excluded = walkJs(dist).filter((file) => !referenced.includes(file));

const patterns = [/location\.search/, /URLSearchParams/];
const hits = [];
for (const file of referenced) {
  const text = readFileSync(file, 'utf8');
  for (const pattern of patterns) {
    if (pattern.test(text)) hits.push(`${file}: ${pattern.source}`);
  }
}
if (excluded.length > 0) {
  console.log(
    `check-bundle: kizart (nem jatek-entry) JS: ${excluded.map((f) => f.replace(`${dist}/`, '')).join(', ')}`,
  );
}
if (hits.length > 0) {
  console.error(`check-bundle FAIL: URL-olvasas a jatek csomagjaban (${hits.length}):`);
  for (const hit of hits) console.error(`  ${hit}`);
  process.exit(1);
}
console.log(`check-bundle PASS: ${referenced.length} jatek JS fajl, 0 URL-olvasas.`);
