import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      'dist',
      'dist-harness',
      'node_modules',
      'coverage',
      'tests/fixtures/**',
      'tools/legacy-baseline/**',
    ],
  },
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
    // Szerkezeti korlatok (QG-CODE-03) es konzol-fegyelem a W01/W02
    // hatokoreben. A kesobbi sprintek retegei (render/assets/...) a sajat
    // sprintjukben csatlakoznak; addig a szabaly nem torheti oket.
    files: ['src/core/**/*.ts', 'src/sim/**/*.ts', 'src/main.ts'],
    rules: {
      'max-lines': ['error', { max: 400, skipBlankLines: true, skipComments: true }],
      'max-lines-per-function': ['error', { max: 60, skipBlankLines: true, skipComments: true }],
      complexity: ['error', 12],
      'no-console': 'error',
    },
  },
  {
    // A naplozo modul az egyetlen hely, ahol konzolra irunk (W02 4.7).
    files: ['src/core/logger.ts'],
    rules: { 'no-console': 'off' },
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
        { name: 'navigator', message: 'sim/core: nincs DOM' },
        { name: 'location', message: 'sim/core: nincs URL-kapcsolo (DEF-033)' },
        { name: 'setTimeout', message: 'sim/core: szimulacios utemezo kotelezo' },
        { name: 'setInterval', message: 'sim/core: szimulacios utemezo kotelezo' },
        { name: 'requestAnimationFrame', message: 'sim/core: nincs megjelenitesi utem' },
      ],
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: 'sim/core: seedelt PRNG kotelezo' },
        { object: 'performance', property: 'now', message: 'sim/core: nincs fali ora' },
        { object: 'Date', property: 'now', message: 'sim/core: nincs fali ora' },
        { object: 'location', property: 'search', message: 'nincs URL-kapcsolo (DEF-033)' },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: "NewExpression[callee.name='Date']",
          message: 'sim/core: nincs fali ora (new Date tiltott)',
        },
        {
          // Importstilus (G-08): relativ import kiterjesztes nelkul a core/sim-ben.
          selector: 'ImportDeclaration[source.value=/^\\..*\\.js$/]',
          message: 'core/sim: relativ import kiterjesztes nelkul (pl. ./result)',
        },
        {
          selector: 'ExportAllDeclaration[source.value=/^\\..*\\.js$/]',
          message: 'core/sim: relativ export kiterjesztes nelkul (pl. ./result)',
        },
        {
          selector: 'ExportNamedDeclaration[source.value=/^\\..*\\.js$/]',
          message: 'core/sim: relativ export kiterjesztes nelkul (pl. ./result)',
        },
      ],
    },
  },
  {
    // URL-olvasas tiltasa a W01/W02 hatokoreben (DEF-033, W02-G4).
    files: ['src/main.ts'],
    rules: {
      'no-restricted-properties': [
        'error',
        { object: 'location', property: 'search', message: 'nincs URL-kapcsolo (DEF-033)' },
      ],
    },
  },
  {
    files: ['tools/**/*.mjs', 'eslint.config.mjs'],
    languageOptions: {
      globals: {
        process: 'readonly',
        console: 'readonly',
        fetch: 'readonly',
        performance: 'readonly',
        URL: 'readonly',
        Buffer: 'readonly',
      },
    },
  },
);
