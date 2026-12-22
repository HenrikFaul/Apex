/**
 * Kompozíciós gyökér (W03 bekötés): egyetlen vászon + renderer-burok,
 * kalibrációs jelenet, W02 fix lépésű ciklus interpolációs alfával,
 * mérő-overlay. A próba-entitások körpályán mozognak a szimulációban,
 * a megjelenítés az előző/aktuális pillanatkép között interpolál —
 * így a mozgás 30 FPS megjelenítésnél is egyenletes (T-W03-06).
 *
 * Állapotgép-bekötés: Loading → (előmelegítés) → RENDER_READY → Grid;
 * kontextusvesztéskor a ciklus szünetel (RENDER_SUSPENDED), helyreállás
 * után új előmelegítés és RENDER_RESUMED. A versenylogika W09.
 */

import * as THREE from 'three';
import { BUILD_ID } from '../core/build-id';
import { DisposableStore, LeakRegistry } from '../core/disposable';
import { EventBus } from '../core/event-bus';
import { FixedLoop } from '../core/fixed-loop';
import { GameStateMachine } from '../core/state-machine';
import { quatFromAxisAngle } from '../core/math';
import { RendererShell } from '../render/renderer';
import { buildCalibrationScene } from '../render/calibration';
import { RenderWorld } from '../render/render-world';
import type { EntityTransform } from '../render/render-world';
import { FrameStats } from '../debug/stats';
import { StatsOverlay } from '../debug/overlay';

export interface RenderEvents {
  RENDER_READY: { prewarmMs: number };
  RENDER_SUSPENDED: { reason: string };
  RENDER_RESUMED: { prewarmMs: number };
  [key: string]: unknown;
}

const PROBE_COUNT = 8;

export function startApp(doc: Document): void {
  const buildEl = doc.getElementById('build-id');
  if (buildEl) buildEl.textContent = BUILD_ID;
  const statusEl = doc.getElementById('status');
  const host = doc.getElementById('render-host');
  if (host === null) {
    if (statusEl) statusEl.textContent = 'Hiba: hiányzik a render-host elem.';
    return;
  }
  const setStatus = (text: string): void => {
    if (statusEl) statusEl.textContent = text;
  };

  const store = new DisposableStore();
  const registry = new LeakRegistry();
  const bus = new EventBus<RenderEvents>();
  const machine = new GameStateMachine({
    // Grid → Countdown csak RENDER_READY után (őrfeltétel, W03 4.7).
    guard: (_from, event) => event.type !== 'GRID_READY' || renderReady,
  });
  let renderReady = false;

  const canvas = doc.createElement('canvas');
  canvas.setAttribute('aria-label', 'APEX Motorsport render vászon');
  canvas.style.cssText = 'display:block;width:100%;height:100%';
  host.appendChild(canvas);

  const calibration = buildCalibrationScene(registry);
  store.add(calibration);
  const stats = new FrameStats();
  const overlay = new StatsOverlay(host);
  store.add(overlay);

  const shell = new RendererShell({
    canvas,
    devMode: import.meta.env.DEV,
    leakRegistry: registry,
    events: {
      onContextLost: () => {
        loop.pause();
        bus.emit('RENDER_SUSPENDED', { reason: 'context-lost' });
        setStatus('Megjelenítő kontextus elveszett — helyreállítás folyamatban…');
      },
      onContextRestored: () => {
        void shell.prewarm(calibration.scene, calibration.camera).then((prewarmMs) => {
          stats.prewarmMs = prewarmMs;
          loop.resume();
          bus.emit('RENDER_RESUMED', { prewarmMs });
          setStatus('Kontextus helyreállt, előmelegítés kész.');
        });
      },
      onContextError: (message) => {
        setStatus(`Hiba: ${message} Töltsd újra az oldalt.`);
      },
      onResize: (size) => {
        calibration.camera.aspect = size.width / Math.max(1, size.height);
        calibration.camera.updateProjectionMatrix();
      },
    },
  });
  store.add(shell);
  shell.installDefaultGraph(calibration.scene, calibration.camera);

  // Próba-entitások: körpálya a szimulációban, interpolált megjelenítés.
  const world = new RenderWorld();
  const probeGeo = new THREE.BoxGeometry(0.3, 0.3, 0.3);
  const probeMat = new THREE.MeshStandardMaterial({ color: 0xd43a2a, roughness: 0.4 });
  store.add({
    dispose: () => {
      probeGeo.dispose();
      probeMat.dispose();
    },
  });
  for (let i = 0; i < PROBE_COUNT; i += 1) {
    const mesh = new THREE.Mesh(probeGeo, probeMat);
    calibration.scene.add(mesh);
    world.bind(`probe-${i}`, mesh);
  }
  const probeSnapshot = (tick: number): EntityTransform[] => {
    const t = tick / 120;
    const entities: EntityTransform[] = [];
    for (let i = 0; i < PROBE_COUNT; i += 1) {
      const angle = t * 0.8 + (i / PROBE_COUNT) * Math.PI * 2;
      entities.push({
        id: `probe-${i}`,
        position: {
          x: Math.cos(angle) * 2.2,
          y: 1.1 + Math.sin(t * 2 + i) * 0.25,
          z: Math.sin(angle) * 2.2,
        },
        rotation: quatFromAxisAngle({ x: 0, y: 1, z: 0 }, -angle),
      });
    }
    return entities;
  };

  let simMsAccum = 0;
  const loop = new FixedLoop({
    onStep: (tick) => {
      const started = performance.now();
      world.pushSnapshot({ tick, timeSeconds: tick / 120, entities: probeSnapshot(tick) });
      simMsAccum += performance.now() - started;
    },
  });

  // Boot → Menu → Loading → előmelegítés → RENDER_READY → Grid.
  machine.send({ type: 'BOOT_COMPLETE' });
  machine.send({ type: 'SELECT_RACE', trackId: 'calibration', carId: 'probe' });
  setStatus('Előmelegítés…');
  void shell.prewarm(calibration.scene, calibration.camera).then((prewarmMs) => {
    stats.prewarmMs = prewarmMs;
    renderReady = true;
    bus.emit('RENDER_READY', { prewarmMs });
    machine.send({ type: 'LOAD_COMPLETE' });
    setStatus(
      `W03 renderer-alap fut (${shell.caps.backend}, ${shell.caps.rendererName}). ` +
        `Előmelegítés: ${prewarmMs.toFixed(0)} ms. Overlay: F2.`,
    );
  });

  const onKey = (event: KeyboardEvent): void => {
    if (event.key === 'F2') {
      event.preventDefault();
      overlay.toggle();
    }
  };
  doc.addEventListener('keydown', onKey);
  store.add({
    dispose: () => doc.removeEventListener('keydown', onKey),
  });

  let lastNow = performance.now();
  let raf = 0;
  const frame = (now: number): void => {
    raf = requestAnimationFrame(frame);
    const frameStarted = performance.now();
    const dtSec = Math.min(0.25, Math.max(0, (now - lastNow) / 1000));
    lastNow = now;
    simMsAccum = 0;
    const report = loop.advance(dtSec);
    const prepStarted = performance.now();
    world.applyInterpolation(report.alpha);
    const renderPrepMs = performance.now() - prepStarted;
    shell.renderFrame();
    const info = shell.renderInfo();
    const heap = (performance as { memory?: { usedJSHeapSize: number } }).memory;
    stats.record({
      frameMs: performance.now() - frameStarted,
      simMs: simMsAccum,
      renderPrepMs,
      uiMs: 0,
      gpuMs: null, // időmérő bekötése W12; addig őszintén n/a
      drawCalls: info.drawCalls,
      triangles: info.triangles,
    });
    overlay.update(
      stats.snapshot({
        geometries: info.geometries,
        textures: info.textures,
        programs: info.programs,
        targetBytesEstimate: info.targetBytesEstimate,
        jsHeapBytes: heap ? heap.usedJSHeapSize : 'n/a',
        timeDebtSec: loop.totalDroppedSec,
      }),
      now,
    );
  };
  raf = requestAnimationFrame(frame);
  store.add({ dispose: () => cancelAnimationFrame(raf) });
}
