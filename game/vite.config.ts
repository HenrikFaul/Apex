import { execSync } from 'node:child_process';
import { defineConfig } from 'vite';

function gitSha(): string {
  try {
    return execSync('git rev-parse --short=12 HEAD', { encoding: 'utf8' }).trim();
  } catch {
    return 'nogit';
  }
}

// Build-azonosito: git SHA + UTC datum (KOZOS_ALAP 3.1 / 5). Ket tiszta build
// csak ebben terhet el egymastol.
export const BUILD_ID = `${gitSha()}-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}`;

export default defineConfig({
  define: { __BUILD_ID__: JSON.stringify(BUILD_ID) },
  build: { target: 'es2022', sourcemap: true },
});
