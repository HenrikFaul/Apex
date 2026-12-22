import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { RendererShell, rendererShellCounts } from '../../src/render/renderer';
import { LeakRegistry } from '../../src/core/disposable';

function fakeCanvas(): HTMLCanvasElement {
  const listeners = new Map<string, Set<(e: Event) => void>>();
  return {
    clientWidth: 1280,
    clientHeight: 720,
    width: 1280,
    height: 720,
    style: {},
    addEventListener: (type: string, fn: (e: Event) => void) => {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)?.add(fn);
    },
    removeEventListener: (type: string, fn: (e: Event) => void) => {
      listeners.get(type)?.delete(fn);
    },
    dispatch: (type: string) => {
      const event = { preventDefault: () => undefined } as Event;
      for (const fn of listeners.get(type) ?? []) fn(event);
    },
  } as unknown as HTMLCanvasElement & { dispatch(type: string): void };
}

function fakeRenderer(): THREE.WebGLRenderer {
  const gl = {
    RENDERER: 0x1f01,
    MAX_TEXTURE_SIZE: 0x0d33,
    MAX_SAMPLES: 0x8d57,
    getExtension: (name: string) =>
      name === 'WEBGL_debug_renderer_info'
        ? { UNMASKED_RENDERER_WEBGL: 0x9246 }
        : name === 'EXT_color_buffer_float'
          ? {}
          : null,
    getParameter: (p: number) => (p === 0x9246 ? 'FakeGL (teszt)' : p === 0x0d33 ? 16384 : 4),
  };
  const viewport = new THREE.Vector4(0, 0, 1280, 720);
  return {
    outputColorSpace: '',
    toneMapping: 0,
    toneMappingExposure: 1,
    capabilities: { getMaxAnisotropy: () => 16 },
    info: {
      render: { calls: 7, triangles: 1234 },
      memory: { geometries: 3, textures: 1 },
      programs: [{}, {}],
    },
    getContext: () => gl,
    setClearColor: () => undefined,
    setPixelRatio: () => undefined,
    setSize: () => undefined,
    setRenderTarget: () => undefined,
    getRenderTarget: () => null,
    setViewport: () => undefined,
    getViewport: (v: THREE.Vector4) => v.copy(viewport),
    getScissorTest: () => false,
    setScissorTest: () => undefined,
    render: () => undefined,
    compileAsync: async () => undefined,
    readRenderTargetPixels: (
      _t: unknown,
      _x: number,
      _y: number,
      w: number,
      h: number,
      buffer: Uint8Array,
    ) => buffer.fill(200, 0, w * h * 4),
    dispose: () => undefined,
  } as unknown as THREE.WebGLRenderer;
}

function makeShell(registry: LeakRegistry, canvas = fakeCanvas()) {
  const events = { lost: 0, restored: 0, errors: [] as string[], resizes: 0 };
  const shell = new RendererShell({
    canvas,
    devMode: true,
    leakRegistry: registry,
    createRenderer: () => fakeRenderer(),
    events: {
      onContextLost: () => {
        events.lost += 1;
      },
      onContextRestored: () => {
        events.restored += 1;
      },
      onContextError: (m) => events.errors.push(m),
      onResize: () => {
        events.resizes += 1;
      },
    },
  });
  return { shell, events, canvas };
}

describe('renderer-burok (W03 4.2–4.3)', () => {
  it('képesség-jelentés szerkezete és felbontás', () => {
    const registry = new LeakRegistry();
    const { shell } = makeShell(registry);
    expect(shell.caps.backend).toBe('webgl2');
    expect(shell.caps.maxTextureSize).toBe(16384);
    expect(shell.caps.maxSamples).toBe(4);
    expect(shell.caps.floatRenderTarget).toBe(true);
    expect(shell.caps.gpuTimer).toBe(false);
    expect(shell.size).toEqual({ width: 1280, height: 720 });
    shell.dispose();
    expect(registry.assertNoLeaks().ok).toBe(true);
  });

  it('második kontextus létrehozása programhiba (W03-G5 magja, DEF-028)', () => {
    const registry = new LeakRegistry();
    const first = makeShell(registry);
    expect(rendererShellCounts().active).toBe(1);
    expect(() => makeShell(registry)).toThrow(/második megjelenítő kontextus/);
    first.shell.dispose();
    expect(rendererShellCounts().active).toBe(0);
    const second = makeShell(registry);
    second.shell.dispose();
    expect(registry.assertNoLeaks().ok).toBe(true);
  });

  it('kontextusvesztés és helyreállás eseményeket ad, dispose után 0 szivárgás', () => {
    const registry = new LeakRegistry();
    const { shell, events, canvas } = makeShell(registry);
    const dispatch = (canvas as unknown as { dispatch(t: string): void }).dispatch;
    for (let i = 0; i < 20; i += 1) {
      dispatch('webglcontextlost');
      expect(shell.isContextLost).toBe(true);
      dispatch('webglcontextrestored');
      expect(shell.isContextLost).toBe(false);
    }
    expect(events.lost).toBe(20);
    expect(events.restored).toBe(20);
    expect(events.errors).toEqual([]);
    shell.dispose();
    expect(registry.assertNoLeaks().ok).toBe(true);
  });

  it('előmelegítés mért időt ad, detektor-visszaolvasás puffert ad', async () => {
    const registry = new LeakRegistry();
    const { shell } = makeShell(registry);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera();
    shell.installDefaultGraph(scene, camera);
    const prewarmMs = await shell.prewarm(scene, camera);
    expect(prewarmMs).toBeGreaterThanOrEqual(0);
    expect(shell.prewarmMs).toBe(prewarmMs);
    const pixels = shell.readDetectorPixels(scene, camera);
    expect(pixels.length).toBe(160 * 90 * 4);
    shell.renderFrame();
    const info = shell.renderInfo();
    expect(info.drawCalls).toBe(7);
    shell.dispose();
    expect(registry.assertNoLeaks().ok).toBe(true);
  });
});
