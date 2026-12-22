import { defineConfig } from 'vitest/config';

export default defineConfig({
  define: { __BUILD_ID__: JSON.stringify('nogit-20261222') },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    exclude: ['**/node_modules/**', 'tests/fixtures/**'],
    coverage: {
      // Lefedettseg-mero (W01 G-02, QG-CODE-02): a core es sim retegre
      // kotelezo kuszob; a tobbi reteg sajat sprintjeben kap kuszobot.
      provider: 'v8',
      include: ['src/core/**/*.ts', 'src/sim/**/*.ts'],
      reporter: ['text', 'json-summary'],
      reportsDirectory: 'coverage',
      thresholds: { lines: 85, branches: 75, functions: 85, statements: 85 },
    },
  },
});
