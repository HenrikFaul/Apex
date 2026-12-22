import { BUILD_ID } from './core/build-id.js';

// W01 vaz: csak a build-azonosito megjelenitese textContent-tel (KOZOS_ALAP 3.1 UI).
const buildEl = document.getElementById('build-id');
if (buildEl) buildEl.textContent = BUILD_ID;
const statusEl = document.getElementById('status');
if (statusEl) statusEl.textContent = 'W01 vaz fut. Jatekmenet: W02+ sprintek.';
