#!/usr/bin/env node
// Legacy-erintetlenseg ore (W01 4.11, W01-G3): a PR nem modosithat a
// befagyasztott legacy utvonalakon a W20-ig. Hasznalat:
//   git diff --name-only <base>...HEAD | node tools/check-legacy-untouched.mjs --stdin
//   node tools/check-legacy-untouched.mjs --files index.html game/src/main.ts
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const FORBIDDEN_PATHS = [
  'index.html',
  'lib/',
  'godot/',
  'android/',
  'ue5/',
  'tracks/',
  'scripts/',
  'vercel.json',
];

/** Visszaadja a tiltott utvonalakra eso fajlokat (repo-gyokerhez relativ utak). */
export function forbiddenHits(files) {
  return files
    .map((file) => file.trim().replaceAll('\\', '/').replace(/^\.\//, ''))
    .filter((file) => file.length > 0)
    .filter((file) =>
      FORBIDDEN_PATHS.some((forbidden) =>
        forbidden.endsWith('/') ? file.startsWith(forbidden) : file === forbidden,
      ),
    );
}

function main(argv) {
  let files = [];
  if (argv.includes('--stdin')) {
    files = readFileSync(0, 'utf8').split('\n');
  } else if (argv.includes('--files')) {
    files = argv.slice(argv.indexOf('--files') + 1);
  } else {
    console.error('hasznalat: check-legacy-untouched.mjs --stdin | --files <fajl...>');
    process.exit(2);
  }
  const hits = forbiddenHits(files);
  if (hits.length > 0) {
    console.error(`legacy-untouched FAIL: tiltott utvonal modosult (${hits.length}):`);
    for (const hit of hits) console.error(`  ${hit}`);
    console.error('A legacy a W20-ig befagyasztott; feloldas csak tulajdonosi jovahagyassal.');
    process.exit(1);
  }
  console.log(`legacy-untouched PASS: ${files.filter((f) => f.trim()).length} fajl, 0 tiltott.`);
}

const invokedDirectly =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;
if (invokedDirectly) main(process.argv.slice(2));
