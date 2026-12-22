/**
 * Renderer-burok (W03 4.2–4.4, 4.7): egyetlen vászon, egyetlen
 * megjelenítő kontextus az alkalmazás teljes életében (DEF-028 lezárása:
 * a legacy garázs második kontextust nyitott). Második burok létrehozása
 * programhiba, amíg az előző él; teszt figyeli a létrehozások számát.
 *
 * Ideiglenes alapértelmezés a B út (klasszikus WebGL2), amíg a tulaj
 * D-REF/M-REF mérése az ADR-001-et le nem zárja (W03 T-W03-01). A burok
 * felülete képesség-alapú (`RenderCaps`), így az A út (WebGPU) a
 * hívók módosítása nélkül beköthető.
 *
 * Minden GPU-erőforrás `LeakRegistry`-be regisztrált és a burok
 * `DisposableStore`-jával szabadul fel. Kontextusvesztéskor eseményt ad
 * (a szimuláció szünetel), helyreálláskor újrafut az előmelegítés;
 * 10 másodperces időkorlát után hibaállapot, elnyelt hiba nélkül.
 */

import * as THREE from 'three';
import { ApexError, ErrorCode } from '../core/result';
import { DisposableStore, toDisposable } from '../core/disposable';
import type { Disposable, LeakRegistry } from '../core/disposable';
import { computeResolution, estimateTargetBytes } from './resolution';
import { FrameGraph, StateGuard, TargetPool } from './frame-graph';
import type { FramePass, RenderStateSnapshot, TargetFactory } from './frame-graph';
import { DEV_CLEAR_COLOR, GRAPHICS_PROFILES, PROD_CLEAR_COLOR_HEX } from './types';
import type {
  GraphicsProfile,
  GraphicsProfileName,
  RenderCaps,
  ResolvedSize,
  TargetDesc,
} from './types';
import { DETECTOR_HEIGHT, DETECTOR_WIDTH } from './types';

export interface RendererShellEvents {
  onContextLost(): void;
  onContextRestored(): void;
  /** Helyreállítás sikertelen (időkorlát vagy hiba): érthető üzenet + újratöltés gomb a UI dolga. */
  onContextError(message: string): void;
  onResize(size: ResolvedSize): void;
}

export interface RendererShellOptions {
  readonly canvas: HTMLCanvasElement;
  readonly profileName?: GraphicsProfileName;
  /** Fejlesztői build: magenta törlési szín a fekete-kép detektorhoz. */
  readonly devMode: boolean;
  readonly leakRegistry: LeakRegistry;
  readonly events: RendererShellEvents;
  /** Tesztinjekció: alapértelmezésben valódi THREE.WebGLRenderer készül. */
  readonly createRenderer?: (canvas: HTMLCanvasElement) => THREE.WebGLRenderer;
}

let activeShells = 0;
let totalShellsCreated = 0;

/** Létrehozott burkok száma a munkamenetben (W03-G5: élő kontextus legfeljebb 1). */
export function rendererShellCounts(): { active: number; totalCreated: number } {
  return { active: activeShells, totalCreated: totalShellsCreated };
}

const CONTEXT_RESTORE_TIMEOUT_MS = 10_000;

function probeCaps(renderer: THREE.WebGLRenderer): RenderCaps {
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
  const rendererName = debugInfo
    ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL))
    : String(gl.getParameter(gl.RENDERER));
  const compressed: string[] = [];
  if (gl.getExtension('WEBGL_compressed_texture_astc')) compressed.push('astc');
  if (gl.getExtension('WEBGL_compressed_texture_etc')) compressed.push('etc2');
  if (gl.getExtension('WEBGL_compressed_texture_s3tc')) compressed.push('s3tc');
  if (gl.getExtension('EXT_texture_compression_bptc')) compressed.push('bptc');
  return {
    backend: 'webgl2',
    maxTextureSize: gl.getParameter(gl.MAX_TEXTURE_SIZE) as number,
    maxSamples: gl.getParameter(gl.MAX_SAMPLES) as number,
    floatRenderTarget: gl.getExtension('EXT_color_buffer_float') !== null,
    compressedFormats: compressed,
    gpuTimer: gl.getExtension('EXT_disjoint_timer_query_webgl2') !== null,
    maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
    rendererName,
  };
}

export class RendererShell implements Disposable {
  readonly caps: RenderCaps;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly canvas: HTMLCanvasElement;
  private readonly events: RendererShellEvents;
  private readonly store = new DisposableStore();
  private readonly devMode: boolean;
  private profile: GraphicsProfile;
  private displaySize: ResolvedSize = { width: 1, height: 1 };
  private pendingResize = true;
  private disposed = false;
  private contextLost = false;
  private restoreTimer: ReturnType<typeof setTimeout> | undefined;
  private readonly pool: TargetPool<THREE.WebGLRenderTarget>;
  private readonly guard: StateGuard<THREE.WebGLRenderTarget>;
  private graph: FrameGraph<THREE.WebGLRenderTarget> | undefined;
  private readonly detectorTarget: THREE.WebGLRenderTarget;
  private readonly detectorPixels = new Uint8Array(DETECTOR_WIDTH * DETECTOR_HEIGHT * 4);
  /** Előmelegítés mért ideje ms-ban (RENDER_READY payloadja). */
  prewarmMs: number | null = null;

  constructor(options: RendererShellOptions) {
    if (activeShells > 0) {
      throw new ApexError({
        code: ErrorCode.Internal,
        category: 'resource',
        message:
          'RendererShell: második megjelenítő kontextus létrehozása programhiba (W03 4.2, DEF-028).',
        context: { activeShells },
      });
    }
    activeShells += 1;
    totalShellsCreated += 1;
    this.canvas = options.canvas;
    this.events = options.events;
    this.devMode = options.devMode;
    this.profile = GRAPHICS_PROFILES[options.profileName ?? 'high'];
    const create =
      options.createRenderer ??
      ((canvas: HTMLCanvasElement) =>
        new THREE.WebGLRenderer({
          canvas,
          antialias: false, // élsimítás célpufferen (W12), nem alapértelmezett MSAA
          alpha: false,
          depth: true,
          stencil: false,
          preserveDrawingBuffer: false,
          powerPreference: 'high-performance',
        }));
    this.renderer = create(options.canvas);
    this.store.add(options.leakRegistry.register('render:context'));
    this.store.addCallback(() => {
      this.renderer.dispose();
      activeShells -= 1;
    });
    // Lineáris munkatér, sRGB kimenet, ACES tónusleképezés (W03 4.2).
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1;
    this.applyClearColor();
    this.caps = probeCaps(this.renderer);

    const factory: TargetFactory<THREE.WebGLRenderTarget> = {
      create: (desc, size) => {
        const target = new THREE.WebGLRenderTarget(size.width, size.height, {
          type: desc.format === 'rgba16f' ? THREE.HalfFloatType : THREE.UnsignedByteType,
          format: THREE.RGBAFormat,
          samples: desc.samples,
          depthBuffer: desc.format !== 'rgba8',
          stencilBuffer: false,
        });
        this.store.add(
          options.leakRegistry.track(
            toDisposable(() => target.dispose()),
            'render:target',
          ),
        );
        return target;
      },
      resize: (target, _desc, size) => target.setSize(size.width, size.height),
      dispose: (target) => target.dispose(),
      sizeOf: (target) => ({ width: target.width, height: target.height }),
    };
    this.pool = new TargetPool(factory, this.displaySize);
    this.guard = new StateGuard<THREE.WebGLRenderTarget>({
      read: () => this.readState(),
      write: (state) => this.writeState(state),
    });
    this.detectorTarget = new THREE.WebGLRenderTarget(DETECTOR_WIDTH, DETECTOR_HEIGHT, {
      depthBuffer: true,
      stencilBuffer: false,
    });
    this.store.add(
      options.leakRegistry.track(
        toDisposable(() => this.detectorTarget.dispose()),
        'render:detector-target',
      ),
    );
    this.installObservers(options.leakRegistry);
    this.installContextHandlers(options.leakRegistry);
    this.applyResize();
  }

  get size(): ResolvedSize {
    return this.displaySize;
  }

  get isContextLost(): boolean {
    return this.contextLost;
  }

  get currentProfile(): GraphicsProfile {
    return this.profile;
  }

  /** A három kezdő pass (W03 4.5): jelenet HDR célpufferbe, tónusleképezés/kimenet, overlay. */
  installDefaultGraph(scene: THREE.Scene, camera: THREE.Camera): void {
    const hdrDesc: TargetDesc = {
      format: this.caps.floatRenderTarget ? 'rgba16f' : 'rgba8',
      scale: 1,
      samples: Math.min(this.profile.samples, this.caps.maxSamples),
    };
    const passes: FramePass<THREE.WebGLRenderTarget>[] = [
      {
        name: 'scene',
        inputs: [],
        output: 'hdr',
        outputDesc: hdrDesc,
        execute: (ctx) => {
          const restore = ctx.guard.push({
            target: ctx.output(),
            viewport: { x: 0, y: 0, width: ctx.displaySize.width, height: ctx.displaySize.height },
            scissorTest: false,
          });
          try {
            this.renderer.render(scene, camera);
          } finally {
            restore();
          }
        },
      },
      {
        name: 'tonemap-output',
        inputs: ['hdr'],
        output: 'screen',
        execute: (ctx) => {
          // A three.js WebGLRenderer a tónusleképezést a kimeneti passban
          // végzi; a HDR célpufferből másolás saját anyaggal történik
          // (könyvtári shader szövegcseréje tilos, W03 4.5). A vázban a
          // jelenet közvetlenül a vászonra is kirajzolódik, hogy a kép
          // minden képkockán lefedje a vásznat; a HDR-út W11/W12-ben
          // kap valódi kompozit-anyagot.
          void ctx.input('hdr');
          const restore = ctx.guard.push({
            target: undefined,
            viewport: { x: 0, y: 0, width: ctx.displaySize.width, height: ctx.displaySize.height },
            scissorTest: false,
          });
          try {
            this.renderer.render(scene, camera);
          } finally {
            restore();
          }
        },
      },
      {
        name: 'dev-overlay',
        inputs: [],
        output: 'screen',
        execute: () => {
          // Az overlay DOM-alapú (debug/overlay.ts), GPU-passként üres váz.
        },
      },
    ];
    this.graph = new FrameGraph(passes, this.pool, this.guard);
  }

  /** Grafikai profil váltása egy jól definiált hívással (W03 4.2). */
  applyGraphicsProfile(name: GraphicsProfileName, renderScale?: number): void {
    const base = GRAPHICS_PROFILES[name];
    this.profile = renderScale === undefined ? base : { ...base, renderScale };
    this.pendingResize = true;
    this.applyResize();
  }

  /**
   * Előmelegítés (W03 4.7): shaderek aszinkron fordítása, feltöltés,
   * két rejtett képkocka. Visszaadja a mért időt; a hívó ezután ad
   * RENDER_READY eseményt az állapotgépnek.
   */
  async prewarm(scene: THREE.Scene, camera: THREE.Camera): Promise<number> {
    const started = performance.now();
    await this.renderer.compileAsync(scene, camera);
    for (let i = 0; i < 2; i += 1) this.renderFrame();
    this.prewarmMs = performance.now() - started;
    return this.prewarmMs;
  }

  /** Egy képkocka a gráfon át; átméretezés a képkocka elején érvényesül. */
  renderFrame(): void {
    if (this.disposed || this.contextLost) return;
    if (this.pendingResize) this.applyResize();
    if (this.devMode) this.pool.assertInvariant();
    if (this.graph !== undefined) this.graph.execute(this.displaySize);
  }

  /**
   * Fekete-kép detektor visszaolvasása: a jelenet 160×90-es célpufferbe
   * rajzolva, pixelek visszaolvasva (Y-flip korrigálva). Igény szerinti,
   * nem minden képkockán (W03 4.9).
   */
  readDetectorPixels(scene: THREE.Scene, camera: THREE.Camera): Uint8Array {
    const previousTarget = this.renderer.getRenderTarget();
    const previousViewport = new THREE.Vector4();
    this.renderer.getViewport(previousViewport);
    try {
      this.renderer.setRenderTarget(this.detectorTarget);
      this.renderer.setViewport(0, 0, DETECTOR_WIDTH, DETECTOR_HEIGHT);
      this.renderer.render(scene, camera);
      this.renderer.readRenderTargetPixels(
        this.detectorTarget,
        0,
        0,
        DETECTOR_WIDTH,
        DETECTOR_HEIGHT,
        this.detectorPixels,
      );
    } finally {
      this.renderer.setRenderTarget(previousTarget);
      this.renderer.setViewport(previousViewport);
    }
    // WebGL-ben az origó lent van: sorok megfordítása a detektor számára.
    const rowBytes = DETECTOR_WIDTH * 4;
    const flipped = new Uint8Array(this.detectorPixels.length);
    for (let y = 0; y < DETECTOR_HEIGHT; y += 1) {
      const src = (DETECTOR_HEIGHT - 1 - y) * rowBytes;
      flipped.set(this.detectorPixels.subarray(src, src + rowBytes), y * rowBytes);
    }
    return flipped;
  }

  /** Rajzolási terhelés és erőforrásszámok a statisztikához (W03 4.8). */
  renderInfo(): {
    drawCalls: number;
    triangles: number;
    geometries: number;
    textures: number;
    programs: number;
    targetBytesEstimate: number;
  } {
    const info = this.renderer.info;
    const hdrDesc: TargetDesc = { format: 'rgba16f', scale: 1, samples: this.profile.samples };
    return {
      drawCalls: info.render.calls,
      triangles: info.render.triangles,
      geometries: info.memory.geometries,
      textures: info.memory.textures,
      programs: info.programs?.length ?? 0,
      targetBytesEstimate: estimateTargetBytes(hdrDesc, this.displaySize),
    };
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.restoreTimer !== undefined) clearTimeout(this.restoreTimer);
    this.pool.disposeAll();
    this.store.dispose();
  }

  private applyClearColor(): void {
    if (this.devMode) {
      this.renderer.setClearColor(
        new THREE.Color(DEV_CLEAR_COLOR.r / 255, DEV_CLEAR_COLOR.g / 255, DEV_CLEAR_COLOR.b / 255),
        1,
      );
    } else {
      this.renderer.setClearColor(PROD_CLEAR_COLOR_HEX, 1);
    }
  }

  private readState(): RenderStateSnapshot<THREE.WebGLRenderTarget> {
    const viewport = new THREE.Vector4();
    this.renderer.getViewport(viewport);
    return {
      target: this.renderer.getRenderTarget() ?? undefined,
      viewport: { x: viewport.x, y: viewport.y, width: viewport.z, height: viewport.w },
      scissorTest: this.renderer.getScissorTest(),
    };
  }

  private writeState(state: RenderStateSnapshot<THREE.WebGLRenderTarget>): void {
    this.renderer.setRenderTarget(state.target ?? null);
    this.renderer.setViewport(
      state.viewport.x,
      state.viewport.y,
      state.viewport.width,
      state.viewport.height,
    );
    this.renderer.setScissorTest(state.scissorTest);
  }

  private applyResize(): void {
    const cssWidth = Math.max(1, this.canvas.clientWidth || this.canvas.width || 1);
    const cssHeight = Math.max(1, this.canvas.clientHeight || this.canvas.height || 1);
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const resolution = computeResolution({
      cssWidth,
      cssHeight,
      devicePixelRatio: dpr,
      profile: this.profile,
    });
    this.displaySize = { width: resolution.width, height: resolution.height };
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(resolution.width, resolution.height, false);
    this.canvas.style.width = `${cssWidth}px`;
    this.canvas.style.height = `${cssHeight}px`;
    this.pool.resizeAll(this.displaySize);
    this.pendingResize = false;
    this.events.onResize(this.displaySize);
  }

  private installObservers(registry: LeakRegistry): void {
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(() => {
        this.pendingResize = true;
      });
      observer.observe(this.canvas);
      this.store.add(
        registry.track(
          toDisposable(() => observer.disconnect()),
          'render:resize-observer',
        ),
      );
    }
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      // Képpontarány-váltás figyelése (ablak másik monitorra húzása).
      let query = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
      const onChange = (): void => {
        this.pendingResize = true;
        query.removeEventListener('change', onChange);
        query = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
        query.addEventListener('change', onChange);
      };
      query.addEventListener('change', onChange);
      this.store.add(
        registry.track(
          toDisposable(() => query.removeEventListener('change', onChange)),
          'render:dpr-observer',
        ),
      );
    }
  }

  private installContextHandlers(registry: LeakRegistry): void {
    const onLost = (event: Event): void => {
      event.preventDefault(); // enélkül nincs helyreállítás
      this.contextLost = true;
      this.events.onContextLost();
      this.restoreTimer = setTimeout(() => {
        if (this.contextLost) {
          this.events.onContextError(
            'A megjelenítő kontextus 10 másodpercen belül nem állt helyre.',
          );
        }
      }, CONTEXT_RESTORE_TIMEOUT_MS);
    };
    const onRestored = (): void => {
      this.contextLost = false;
      if (this.restoreTimer !== undefined) clearTimeout(this.restoreTimer);
      // GPU-erőforrások újraépítése a CPU-oldali leírókból: a three.js a
      // geometriákat/textúrákat a meglévő objektumokból tölti újra, a
      // célpufferek mérete az invariáns szerint helyreáll.
      this.applyClearColor();
      this.pendingResize = true;
      this.applyResize();
      this.events.onContextRestored();
    };
    this.canvas.addEventListener('webglcontextlost', onLost);
    this.canvas.addEventListener('webglcontextrestored', onRestored);
    this.store.add(
      registry.track(
        toDisposable(() => {
          this.canvas.removeEventListener('webglcontextlost', onLost);
          this.canvas.removeEventListener('webglcontextrestored', onRestored);
        }),
        'render:context-handlers',
      ),
    );
  }
}
