import { defineConfig } from 'vitest/config';

export default defineConfig({
  define: { __BUILD_ID__: JSON.stringify('nogit-20261222') },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
});
