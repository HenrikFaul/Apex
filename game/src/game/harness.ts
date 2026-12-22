/**
 * W03 böngészős harness (fejlesztői eszköz, nem a játék része):
 *   ?mode=gates  — funkcionális kapuk: 20 kontextusvesztés-ciklus,
 *                  100 átméretezés, egyetlen kontextus, detektor-önpróba,
 *                  körbejárás mintavétellel, előmelegítés + 60 képkocka
 *   ?mode=adr    — render-ADR mérés mindkét úton (600 képkocka)
 *   ?mode=fly    — SC-CALIB-FLY körbejárás fekete-kép mintákkal
 * Az eredmény JSON a #result elembe kerül; a tools/w03-harness.mjs olvassa.
 * Szoftveres megjelenítőn (SwiftShader) csak funkcionális állítás adható
 * ki, teljesítmény-/látványkapu nem (KOZOS_ALAP 4, W03 4.1).
 */

import { LeakRegistry } from '../core/disposable';
import { RendererShell, rendererShellCounts } from '../render/renderer';
import { buildCalibrationScene, calibrationFlyPose } from '../render/calibration';
import { analyzeBlackFrame, judgeBlackFrame, judgeBlackFrameRun } from '../debug/black-frame';
import { DETECTOR_HEIGHT, DETECTOR_WIDTH } from '../render/types';
import { runAdrBenchWebGL2 } from './adr-bench';
import { runAdrBenchWebGPU } from './adr-bench-webgpu';

const consoleErrors: string[] = [];
const originalError = console.error.bind(console);
console.error = (...args: unknown[]): void => {
  consoleErrors.push(args.map(String).join(' '));
  originalError(...args);
};
window.addEventListener('error', (event) => {
  consoleErrors.push(String(event.message));
});

function emit(result: Record<string, unknown>): void {
  const el = document.getElementById('result');
  if (el) el.textContent = JSON.stringify(result);
  document.title = 'W03-HARNESS-DONE';
}

function makeCanvas(width = 1280, height = 720): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  document.body.appendChild(canvas);
  return canvas;
}

async function runFly(shell: RendererShell, calibration: ReturnType<typeof buildCalibrationScene>) {
  const totalFrames = 240;
  const samples = [];
  let worstFrameMs = 0;
  for (let frame = 0; frame < totalFrames; frame += 1) {
    const pose = calibrationFlyPose(frame, totalFrames);
    calibration.camera.position.set(...pose.position);
    calibration.camera.lookAt(...pose.lookAt);
    const started = performance.now();
    shell.renderFrame();
    worstFrameMs = Math.max(worstFrameMs, performance.now() - started);
    if (frame % 4 === 0) {
      const pixels = shell.readDetectorPixels(calibration.scene, calibration.camera);
      samples.push(analyzeBlackFrame(pixels, DETECTOR_WIDTH, DETECTOR_HEIGHT));
    }
  }
  return { samples, verdict: judgeBlackFrameRun(samples), worstFrameMs };
}

async function runGates(): Promise<Record<string, unknown>> {
  const registry = new LeakRegistry();
  const canvas = makeCanvas();
  let lost = 0;
  let restored = 0;
  const shell = new RendererShell({
    canvas,
    devMode: true,
    leakRegistry: registry,
    events: {
      onContextLost: () => {
        lost += 1;
      },
      onContextRestored: () => {
        restored += 1;
      },
      onContextError: (message) => consoleErrors.push(message),
      onResize: () => undefined,
    },
  });
  const calibration = buildCalibrationScene(registry);
  shell.installDefaultGraph(calibration.scene, calibration.camera);
  const caps = shell.caps;

  // Előmelegítés + első 60 képkocka (funkcionális; D-REF kapu tulaj gépe).
  const prewarmMs = await shell.prewarm(calibration.scene, calibration.camera);
  const first60: number[] = [];
  for (let i = 0; i < 60; i += 1) {
    const started = performance.now();
    shell.renderFrame();
    first60.push(performance.now() - started);
  }

  // Detektor-önpróba: tiszta jelenet PASS, fekete négyzettel FAIL.
  const cleanPixels = shell.readDetectorPixels(calibration.scene, calibration.camera);
  const cleanSample = analyzeBlackFrame(cleanPixels, DETECTOR_WIDTH, DETECTOR_HEIGHT);
  calibration.blackQuad.visible = true;
  const quadPixels = shell.readDetectorPixels(calibration.scene, calibration.camera);
  const quadSample = analyzeBlackFrame(quadPixels, DETECTOR_WIDTH, DETECTOR_HEIGHT);
  calibration.blackQuad.visible = false;

  // Körbejárás (SC-CALIB-FLY).
  const fly = await runFly(shell, calibration);

  // 100 átméretezés + DPR-váltás szimuláció profilváltással.
  const sizes: [number, number][] = [];
  let seed = 1234;
  const rand = (): number => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let i = 0; i < 100; i += 1) {
    const w = 320 + Math.floor(rand() * 1600);
    const h = 240 + Math.floor(rand() * 900);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    shell.applyGraphicsProfile(i % 2 === 0 ? 'high' : 'low');
    shell.renderFrame();
    sizes.push([shell.size.width, shell.size.height]);
  }
  canvas.style.width = '1280px';
  canvas.style.height = '720px';
  shell.applyGraphicsProfile('high');
  shell.renderFrame();
  const infoAfterResize = shell.renderInfo();

  // 20 kontextusvesztés–helyreállás ciklus.
  const gl = canvas.getContext('webgl2');
  const loseExt = gl?.getExtension('WEBGL_lose_context');
  let cyclesOk = 0;
  if (loseExt) {
    for (let i = 0; i < 20; i += 1) {
      const restoredPromise = new Promise<void>((resolve) => {
        const handler = (): void => {
          canvas.removeEventListener('webglcontextrestored', handler);
          resolve();
        };
        canvas.addEventListener('webglcontextrestored', handler);
      });
      loseExt.loseContext();
      await new Promise((resolve) => setTimeout(resolve, 30));
      loseExt.restoreContext();
      await restoredPromise;
      await shell.prewarm(calibration.scene, calibration.camera);
      const pixels = shell.readDetectorPixels(calibration.scene, calibration.camera);
      const sample = analyzeBlackFrame(pixels, DETECTOR_WIDTH, DETECTOR_HEIGHT);
      if (judgeBlackFrame(sample).pass) cyclesOk += 1;
    }
  }

  const counts = rendererShellCounts();
  calibration.dispose();
  shell.dispose();
  const leaks = registry.liveByLabel();
  return {
    mode: 'gates',
    caps,
    prewarmMs,
    first60MaxMs: Math.max(...first60),
    detectorClean: { sample: cleanSample, verdict: judgeBlackFrame(cleanSample) },
    detectorBlackQuad: { sample: quadSample, verdict: judgeBlackFrame(quadSample) },
    fly: {
      sampleCount: fly.samples.length,
      verdict: fly.verdict,
      worstNearBlack: Math.max(...fly.samples.map((s) => s.nearBlackRatioCenter)),
      worstClear: Math.max(...fly.samples.map((s) => s.clearColorRatio)),
      meanLumaAvg: fly.samples.reduce((a, s) => a + s.meanLuma, 0) / fly.samples.length,
    },
    resize: { count: sizes.length, infoAfterResize },
    contextCycles: { attempted: 20, ok: cyclesOk, lostEvents: lost, restoredEvents: restored },
    shellCounts: counts,
    leaksAfterDispose: leaks,
    consoleErrors,
  };
}

async function main(): Promise<void> {
  const mode = new URLSearchParams(window.location.search).get('mode') ?? 'gates';
  try {
    if (mode === 'adr') {
      const framesParam = Number(
        new URLSearchParams(window.location.search).get('frames') ?? '600',
      );
      const frames =
        Number.isFinite(framesParam) && framesParam > 0 ? Math.floor(framesParam) : 600;
      const canvasB = makeCanvas();
      const pathB = await runAdrBenchWebGL2(canvasB, frames);
      canvasB.remove();
      const canvasA = makeCanvas();
      const pathA = await runAdrBenchWebGPU(canvasA, frames);
      canvasA.remove();
      emit({ mode, pathA, pathB, consoleErrors });
      return;
    }
    if (mode === 'fly') {
      const registry = new LeakRegistry();
      const canvas = makeCanvas();
      const shell = new RendererShell({
        canvas,
        devMode: true,
        leakRegistry: registry,
        events: {
          onContextLost: () => undefined,
          onContextRestored: () => undefined,
          onContextError: (m) => consoleErrors.push(m),
          onResize: () => undefined,
        },
      });
      const calibration = buildCalibrationScene(registry);
      shell.installDefaultGraph(calibration.scene, calibration.camera);
      await shell.prewarm(calibration.scene, calibration.camera);
      const fly = await runFly(shell, calibration);
      calibration.dispose();
      shell.dispose();
      emit({
        mode,
        sampleCount: fly.samples.length,
        verdict: fly.verdict,
        worstNearBlack: Math.max(...fly.samples.map((s) => s.nearBlackRatioCenter)),
        worstClear: Math.max(...fly.samples.map((s) => s.clearColorRatio)),
        consoleErrors,
      });
      return;
    }
    emit(await runGates());
  } catch (thrown) {
    emit({
      mode,
      fatal: thrown instanceof Error ? `${thrown.name}: ${thrown.message}` : String(thrown),
      consoleErrors,
    });
  }
}

void main();
