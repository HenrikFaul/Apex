#!/usr/bin/env node
// Reprodukálható build (W01 T-W01-08, QG-BUILD-01): két tiszta build
// ugyanarról a kódról bájtra azonos dist-et ad, a build.json builtAtUtc
// mezőjének kivételével. Eltérésnél kiírja az eltérő fájlokat.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const workDir = join(root, '.tmp-repro-build');
const outA = join(workDir, 'a');
const outB = join(workDir, 'b');

function build(outDir) {
  const run = spawnSync('npx', ['vite', 'build', '--outDir', outDir, '--emptyOutDir'], {
    cwd: root,
    stdio: 'pipe',
    encoding: 'utf8',
  });
  if (run.status !== 0) {
    console.error(run.stdout);
    console.error(run.stderr);
    throw new Error(`vite build sikertelen (${outDir})`);
  }
}

function hashTree(dir) {
  const hashes = new Map();
  const walk = (current) => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const path = join(current, entry.name);
      if (entry.isDirectory()) walk(path);
      else {
        let data = readFileSync(path);
        if (entry.name === 'build.json') {
          const parsed = JSON.parse(data.toString('utf8'));
          delete parsed.builtAtUtc;
          data = Buffer.from(JSON.stringify(parsed));
        }
        hashes.set(
          relative(dir, path).replaceAll('\\', '/'),
          createHash('sha256').update(data).digest('hex'),
        );
      }
    }
  };
  walk(dir);
  return hashes;
}

try {
  rmSync(workDir, { recursive: true, force: true });
  mkdirSync(workDir, { recursive: true });
  build(outA);
  build(outB);
  const a = hashTree(outA);
  const b = hashTree(outB);
  const differing = [];
  for (const [file, hash] of a) {
    if (b.get(file) !== hash) differing.push(file);
  }
  for (const file of b.keys()) {
    if (!a.has(file)) differing.push(file);
  }
  if (differing.length > 0) {
    console.error(`reproducible-build FAIL: ${differing.length} eltero fajl:`);
    for (const file of differing) console.error(`  ${file}`);
    process.exit(1);
  }
  console.log(
    `reproducible-build PASS: ${a.size} fajl azonos ket tiszta buildben (builtAtUtc kiveve).`,
  );
} finally {
  if (existsSync(workDir)) rmSync(workDir, { recursive: true, force: true });
}
