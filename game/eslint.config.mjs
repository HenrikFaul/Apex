import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'coverage'] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    files: ['src/**/*.ts', 'tests/**/*.ts'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      'no-empty': ['error', { allowEmptyCatch: false }],
    },
  },
  {
    // Fuggosegi szabaly (KOZOS_ALAP 2): sim nem importal render/DOM/three-t.
    // A teljes retegszabalyt a tools/check-deps.mjs ellenorzi gepileg.
    files: ['src/sim/**/*.ts', 'src/core/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['three', 'three/*'], message: 'sim/core nem importalhat three.js-t' },
            {
              group: ['**/render/**', '**/ui/**', '**/audio/**', '**/game/**', '**/debug/**'],
              message: 'sim/core nem importalhat megjelenitesi reteget',
            },
          ],
        },
      ],
      'no-restricted-globals': [
        'error',
        { name: 'window', message: 'sim/core: nincs DOM' },
        { name: 'document', message: 'sim/core: nincs DOM' },
      ],
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: 'sim/core: seedelt PRNG kotelezo' },
        { object: 'performance', property: 'now', message: 'sim/core: nincs fali ora' },
        { object: 'Date', property: 'now', message: 'sim/core: nincs fali ora' },
      ],
    },
  },
  {
    files: ['tools/**/*.mjs', 'eslint.config.mjs'],
    languageOptions: { globals: { process: 'readonly', console: 'readonly', fetch: 'readonly', performance: 'readonly' } },
  },
);
