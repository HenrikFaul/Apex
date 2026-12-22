import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import type { Plugin } from 'vite';

function git(command: string): string | undefined {
  try {
    return execSync(command, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return undefined;
  }
}

// Build-azonosito (W01 4.6): <git-sha-7>-<commit-datuma>, nem tiszta
// munkafanal -dirty utotag. A datum a commitbol jon, nem a fali orabol,
// igy ket tiszta build azonos. HOLD (G-03): a specifikacio szerint SHA
// nelkul a buildnek hibaval kellene leallnia; ebben a munka-masolatban
// nincs .git, ezert a 'nogit' tartalek megmarad, es a kapu ezt HOLD-kent
// jelenti. CI-ben (valodi klon) a SHA mindig olvashato.
const sha = git('git rev-parse --short=7 HEAD');
const commit = git('git rev-parse HEAD');
const commitDate = git('git log -1 --format=%cd --date=format:%Y%m%d');
const dirty = (git('git status --porcelain') ?? '').length > 0;
const datePart = commitDate ?? new Date().toISOString().slice(0, 10).replaceAll('-', '');
export const BUILD_ID = `${sha ?? 'nogit'}-${datePart}${sha !== undefined && dirty ? '-dirty' : ''}`;

function threeVersion(): string {
  try {
    const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
      dependencies?: Record<string, string>;
    };
    return pkg.dependencies?.['three'] ?? 'unknown';
  } catch {
    return 'unknown';
  }
}

/** dist/build.json: a mért build azonosítói bizonyíték-hivatkozáshoz. */
function buildJsonPlugin(): Plugin {
  return {
    name: 'apex-build-json',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'build.json',
        source:
          JSON.stringify(
            {
              buildId: BUILD_ID,
              commit: commit ?? 'nogit',
              builtAtUtc: new Date().toISOString(),
              node: process.version,
              three: threeVersion(),
            },
            null,
            2,
          ) + '\n',
      });
    },
  };
}

// Eles build (`npm run build`): csak a jatek-entry, a W03 fejlesztoi
// harness (kapuk + render-ADR meres, three/webgpu bench) NEM kerul a
// dist-be, igy nem terheli a perf-smoke JS-koltsegveteset. A harness
// kulon, devOnly build: `npm run build:harness` (--mode harness),
// kimenete dist-harness/ (gitignore-olt), a tools/w03-harness.mjs
// azt szolgalja ki. Dev szerveren a harness-oldal tovabbra is elerheto
// (/harness/w03.html), ahhoz nem kell rollup input.
export default defineConfig(({ mode }) => {
  const harness = mode === 'harness';
  return {
    define: { __BUILD_ID__: JSON.stringify(BUILD_ID) },
    build: {
      target: 'es2022',
      sourcemap: true,
      outDir: harness ? 'dist-harness' : 'dist',
      rollupOptions: {
        input: harness
          ? {
              main: new URL('./index.html', import.meta.url).pathname,
              w03harness: new URL('./harness/w03.html', import.meta.url).pathname,
            }
          : {
              main: new URL('./index.html', import.meta.url).pathname,
            },
      },
    },
    plugins: [buildJsonPlugin()],
  };
});
