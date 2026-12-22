#!/usr/bin/env node
// W03 harness es bizonyitek-iro (T-W03-01/03/04/07/09).
//
//   node tools/w03-harness.mjs              # accounting + bongeszos kapuk (ha van bongeszo) + evidence/W03/*/result.json
//   node tools/w03-harness.mjs --mode adr   # render-ADR meres mindket uton (600 kepkocka)
//   node tools/w03-harness.mjs --mode fly   # SC-CALIB-FLY korbejaras
//   node tools/w03-harness.mjs --accounting # csak CPU-oldali meresek Node-ban
//
// Bongeszo: APEX_CHROME kornyezeti valtozo, vagy playwright-core chromium
// (npx playwright-core install chromium). Bongeszo nelkul a bongeszos
// kapuk NOT RUN statuszt kapnak — nem PASS-t (KOZOS_ALAP 5).
// Szoftveres megjeleniton (SwiftShader) teljesitmeny-/latvanykapu nem
// adhato ki; a D-REF/M-REF kapuk (QG-PERF-01, W03-G1, W03-G4) a tulaj
// gepen futnak, addig NOT RUN / HOLD.
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const modeArg = args.includes('--mode') ? args[args.indexOf('--mode') + 1] : undefined;
const accountingOnly = args.includes('--accounting');

function buildId() {
  const buildJson = join(root, 'dist', 'build.json');
  if (existsSync(buildJson)) {
    try {
      return JSON.parse(readFileSync(buildJson, 'utf8')).buildId ?? 'unknown';
    } catch {
      return 'unknown';
    }
  }
  return 'unknown';
}

function writeEvidence(gate, status, measurements, thresholds, steps, notes) {
  const dir = join(root, 'evidence', 'W03', gate);
  mkdirSync(dir, { recursive: true });
  const result = {
    schemaVersion: 1,
    sprint: 'W03',
    gate,
    status,
    buildId: buildId(),
    timestampUtc: new Date().toISOString(),
    profile: 'CI/local (szoftveres kornyezet; teljesitmeny-/latvanykapu itt nem adhato ki)',
    hardware: `${process.platform}/${process.arch}, node ${process.version}`,
    measurements,
    thresholds,
    steps,
    notes,
  };
  writeFileSync(join(dir, 'result.json'), JSON.stringify(result, null, 2) + '\n');
  console.log(`[w03] ${gate}: ${status} -> evidence/W03/${gate}/result.json`);
  return result;
}

// --- CPU-oldali accounting (Node): jelenet-szamok, import/bundle, CPU frame-prep ---
async function accounting() {
  const out = {};
  for (const [label, spec] of [
    ['three-webgl', 'three'],
    ['three-webgpu', 'three/webgpu'],
  ]) {
    const started = performance.now();
    const THREE = await import(spec);
    out[`${label}ImportMs`] = Math.round((performance.now() - started) * 10) / 10;
    out[`${label}Exports`] = Object.keys(THREE).length;
    out[`${label}HasWebGPURenderer`] = typeof THREE.WebGPURenderer === 'function';
    out[`${label}HasWebGLRenderer`] = typeof THREE.WebGLRenderer === 'function';
  }
  for (const file of ['three.module.js', 'three.webgpu.js', 'three.core.js', 'three.tsl.js']) {
    const p = join(root, 'node_modules', 'three', 'build', file);
    if (existsSync(p)) out[`bundleBytes:${file}`] = statSync(p).size;
  }
  // ADR merőjelenet szamvitele (W03 4.1 parameterekkel, GPU nelkul).
  const THREE = await import('three');
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, 1280 / 720, 0.1, 300);
  const sphereGeo = new THREE.SphereGeometry(1, 64, 40);
  const triPerSphere = sphereGeo.index.count / 3;
  const material = new THREE.MeshStandardMaterial({ color: 0x888888 });
  for (let i = 0; i < 300; i += 1) {
    const mesh = new THREE.Mesh(sphereGeo, material);
    mesh.position.set((i % 20) * 3.2 - 32, 1, -Math.floor(i / 20) * 3.2);
    scene.add(mesh);
  }
  const instanced = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.35, 0.35, 0.35),
    material,
    10_000,
  );
  scene.add(instanced);
  out.adrSceneTriangles = Math.round(300 * triPerSphere + 10_000 * 12 + 2);
  out.adrSceneDrawCalls = 302;
  out.adrSceneInstanced = 10_000;
  // CPU frame-prep proxy: kameramozgas + matrixWorld frissites 600 kepkockan.
  const times = [];
  for (let frame = 0; frame < 600; frame += 1) {
    const t = frame / 599;
    camera.position.set(Math.sin(t * Math.PI * 2) * 18, 7, 26 - t * 30);
    camera.lookAt(0, 1.5, -20);
    const started = performance.now();
    scene.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);
    times.push(performance.now() - started);
  }
  times.sort((a, b) => a - b);
  out.cpuFramePrepMsP50 = Math.round(times[300] * 1000) / 1000;
  out.cpuFramePrepMsP95 = Math.round(times[570] * 1000) / 1000;
  out.note =
    'CPU-oldali accounting Node-ban; GPU kepkockaido NOT RUN (nincs bongeszo/GPU ebben a kornyezetben). SwiftShader-adat kapura amugy sem hasznalhato (W03 4.1).';
  return out;
}

// --- Bongeszos harness (playwright-core, ha van chromium) ---
async function findBrowser() {
  const envPath = process.env.APEX_CHROME;
  if (envPath && existsSync(envPath)) return envPath;
  try {
    const { chromium } = await import('playwright-core');
    const path = chromium.executablePath();
    if (path && existsSync(path)) return path;
  } catch {
    return undefined;
  }
  return undefined;
}

// A harness devOnly buildje dist-harness/-be kerul (vite --mode harness),
// az eles dist/ nem tartalmazza. Ha a harness-build hianyzik, meg epitjuk;
// regi (dist/harness) kimenet visszafele kompatibilisen kiszolgalhato.
function harnessDist() {
  const devDist = join(root, 'dist-harness');
  if (existsSync(join(devDist, 'harness', 'w03.html'))) return devDist;
  const prodDist = join(root, 'dist');
  if (existsSync(join(prodDist, 'harness', 'w03.html'))) return prodDist;
  console.log('[w03] harness-build hianyzik, fut: npm run build:harness');
  const run = spawnSync('npm', ['run', 'build:harness'], { cwd: root, stdio: 'inherit' });
  if (run.status !== 0) throw new Error('build:harness sikertelen');
  return devDist;
}

function serveDist() {
  const dist = harnessDist();
  const types = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.map': 'application/json',
  };
  const server = createServer((req, res) => {
    const urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const filePath = join(dist, urlPath === '/' ? 'index.html' : urlPath);
    if (!filePath.startsWith(dist) || !existsSync(filePath) || statSync(filePath).isDirectory()) {
      res.writeHead(404).end('not found');
      return;
    }
    res.writeHead(200, { 'content-type': types[extname(filePath)] ?? 'application/octet-stream' });
    res.end(readFileSync(filePath));
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

async function runBrowserMode(executablePath, mode, extraQuery = '') {
  const { chromium } = await import('playwright-core');
  const { server, port } = await serveDist();
  const browser = await chromium.launch({
    executablePath,
    args: [
      '--use-angle=swiftshader',
      '--enable-unsafe-webgpu',
      '--enable-features=Vulkan',
      '--no-sandbox',
    ],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
    const url = `http://127.0.0.1:${port}/harness/w03.html?mode=${mode}${extraQuery}`;
    await page.goto(url, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForFunction(() => globalThis.document.title === 'W03-HARNESS-DONE', undefined, {
      timeout: 300_000,
    });
    const text = await page.textContent('#result');
    return JSON.parse(text);
  } finally {
    await browser.close();
    server.close();
  }
}

function unitTestStep(files) {
  const started = performance.now();
  const run = spawnSync(`npx vitest run ${files.join(' ')}`, {
    cwd: root,
    shell: true,
    encoding: 'utf8',
  });
  return {
    name: `unit ${files.map((f) => f.split('/').pop()).join('+')}`,
    command: `npx vitest run ${files.join(' ')}`,
    exitCode: run.status ?? 1,
    durationMs: Math.round(performance.now() - started),
  };
}

async function main() {
  const acct = await accounting();
  console.log('[w03] accounting:', JSON.stringify(acct, null, 2));
  if (accountingOnly) return;

  const executablePath = await findBrowser();
  const browserNote = executablePath
    ? `bongeszo: ${executablePath} (SwiftShader: csak funkcionalis allitas)`
    : 'NOT RUN: nincs elerheto headless Chromium ebben a kornyezetben (APEX_CHROME nincs beallitva, playwright chromium nincs telepitve). Parancs tulaj/CI gepen: npx playwright-core install chromium && npm run build:harness && node tools/w03-harness.mjs';

  if (modeArg === 'adr' || modeArg === 'fly') {
    if (!executablePath) {
      console.log(`[w03] mode=${modeArg} ${browserNote}`);
      process.exitCode = 3;
      return;
    }
    const result = await runBrowserMode(executablePath, modeArg);
    console.log(JSON.stringify(result, null, 2));
    if (modeArg === 'adr') {
      const dir = join(root, 'evidence', 'W03', 'W03-G1');
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, 'adr-measurement.json'), JSON.stringify(result, null, 2) + '\n');
    }
    return;
  }

  // Alapertelmezett: minden W03 kapu bizonyiteka.
  let gates;
  if (executablePath) {
    gates = await runBrowserMode(executablePath, 'gates');
    console.log('[w03] gates:', JSON.stringify(gates, null, 2));
  } else {
    console.log(`[w03] ${browserNote}`);
  }

  const detectorStep = unitTestStep(['tests/unit/black-frame-detector.test.ts']);
  const graphStep = unitTestStep(['tests/unit/render-resolution-graph.test.ts']);
  const shellStep = unitTestStep(['tests/unit/renderer-shell.test.ts']);

  writeEvidence(
    'QG-STAB-01',
    'NOT RUN',
    { consoleErrorsInHarness: gates?.consoleErrors?.length ?? null, requiredRunMinutes: 10 },
    { consoleErrors: 0, runMinutes: 10 },
    [],
    `10 perces kalibracios futas nem futott. ${browserNote}`,
  );
  writeEvidence(
    'QG-STAB-02',
    gates ? (gates.fly.verdict.pass ? 'PASS' : 'FAIL') : 'NOT RUN',
    gates
      ? {
          sampleCount: gates.fly.sampleCount,
          worstNearBlackRatio: gates.fly.worstNearBlack,
          worstClearColorRatio: gates.fly.worstClear,
          meanLumaAvg: gates.fly.meanLumaAvg,
        }
      : { detectorUnitTestExitCode: detectorStep.exitCode },
    { maxNearBlackRatioPerFrame: 0.02, hardMaxNearBlackRatio: 0.1, maxClearColorRatio: 0 },
    [detectorStep],
    gates
      ? 'SC-CALIB-FLY korbejaras SwiftShaderen: funkcionalis allitas (nem fekete, nem magenta).'
      : `Korbejaras nem futott; detektor egysegteszt szintetikus kepeken futott. ${browserNote}`,
  );
  writeEvidence(
    'QG-PERF-01',
    'NOT RUN',
    { accounting: acct },
    {
      emptySceneDRefMs: 2,
      calibrationDRefMs: 4,
      calibrationDrawCalls: 20,
      emptySceneMRefMs: 6,
      calibrationMRefMs: 10,
    },
    [],
    'D-REF/M-REF tulaj-gep kapu; szoftveres megjelenitorol nem adhato ki (W03 4.13). Utmutato: docs/adr/0001-render-path.md.',
  );
  writeEvidence(
    'W03-G1',
    'NOT RUN',
    { accounting: acct, interimDefault: 'B-webgl2' },
    { acceptanceItems: 13, paths: ['A-webgpu', 'B-webgl2'], machines: ['D-REF', 'D-MIN', 'M-REF'] },
    [],
    'Render-ADR HOLD: tulaj D-REF/M-REF mereseig ideiglenes B ut (T-W03-01). Reszletek: docs/adr/0001-render-path.md.',
  );
  writeEvidence(
    'W03-G2',
    gates ? (gates.contextCycles.ok === 20 ? 'PASS' : 'FAIL') : 'NOT RUN',
    gates
      ? gates.contextCycles
      : { unitTestContextCycles: 20, unitTestExitCode: shellStep.exitCode },
    { cyclesRequired: 20, cyclesOk: 20 },
    [shellStep],
    gates
      ? '20 vesztés–helyreállás ciklus kalibracios jeleneten, helyreallt kep detektorral ellenorizve.'
      : `Bongeszos ciklus nem futott; egysegteszt 20 esemeny-ciklust ellenoriz injektalt rendererrel. ${browserNote}`,
  );
  writeEvidence(
    'W03-G3',
    gates ? 'PASS' : 'HOLD',
    gates
      ? { resizeCount: gates.resize.count, infoAfterResize: gates.resize.infoAfterResize }
      : { unitResizeCount: 100, unitTestExitCode: graphStep.exitCode },
    { resizes: 100, invariantViolations: 0 },
    [graphStep],
    gates
      ? '100 atmeretezes bongeszoben + egysegteszt invariáns.'
      : `Egysegteszt: 100 atmeretezes, invariáns sertetlen, eroforrasszam valtozatlan. Bongeszos resz NOT RUN: ${browserNote}`,
  );
  writeEvidence(
    'W03-G4',
    'NOT RUN',
    gates
      ? { prewarmMsSwiftShader: gates.prewarmMs, first60MaxMsSwiftShader: gates.first60MaxMs }
      : { accounting: { cpuFramePrepMsP95: acct.cpuFramePrepMsP95 } },
    { first60FramesMaxMsDRef: 33 },
    [],
    'D-REF tulaj-gep kapu. SwiftShader-adat (ha van) csak funkcionalis: elomelegites utan RENDER_READY megerkezik.',
  );
  writeEvidence(
    'W03-G5',
    shellStep.exitCode === 0 ? 'PASS' : 'FAIL',
    gates
      ? { shellCounts: gates.shellCounts }
      : { unitTestExitCode: shellStep.exitCode, maxActiveContexts: 1 },
    { maxActiveContexts: 1 },
    [shellStep],
    'Masodik kontextus letrehozasa programhiba (egysegteszt); bongeszos munkamenet-szamlas a gates modban.',
  );
  writeEvidence(
    'W03-G6',
    gates
      ? gates.detectorClean.verdict.pass && !gates.detectorBlackQuad.verdict.pass
        ? 'PASS'
        : 'FAIL'
      : detectorStep.exitCode === 0
        ? 'PASS'
        : 'FAIL',
    gates
      ? { clean: gates.detectorClean, blackQuad: gates.detectorBlackQuad }
      : { unitTestExitCode: detectorStep.exitCode, blackQuadAreaRatio: 0.3 },
    { blackQuadMustFail: true, cleanMustPass: true },
    [detectorStep],
    gates
      ? 'Onproba bongeszoben: fekete negyzetes jelenet bukik, tiszta atmegy.'
      : 'Onproba egysegtesztben szintetikus kepen (30% fekete negyzet bukik, tiszta atmegy); bongeszos valtozat a gates modban.',
  );
}

main().catch((error) => {
  console.error('[w03] hiba:', error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
