/**
 * Render-ADR mérőjelenet (W03 4.1, T-W03-01): 1,5 millió háromszög
 * 300 rajzolási hívásban, 10 000 példányosított elem, egy irányfény
 * árnyékkal, HDR célpuffer, tónusleképezés; rögzített kamerapálya
 * 600 képkockán. Ugyanaz a jelenet épül mindkét úton (A: WebGPU-alapú
 * renderer, B: klasszikus WebGL2), a névtér injektálásával.
 *
 * A szoftveres megjelenítőn (CI/SwiftShader) mért adat az ADR-ben nem
 * használható kapura; ott csak az derül ki, elindul-e a jelenet.
 * A tulaj D-REF/M-REF futtatása: docs/adr/0001-render-path.md útmutató.
 */

import * as THREE from 'three';

/** A mérőjelenet rögzített paraméterei (W03 4.1). */
export const ADR_SCENE_SPEC = {
  targetTriangles: 1_500_000,
  drawCalls: 300,
  instancedCount: 10_000,
  frames: 600,
  width: 1280,
  height: 720,
} as const;

export interface AdrScene {
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly triangles: number;
  readonly drawCalls: number;
  dispose(): void;
}

/**
 * Jelenet felépítése kódból. A háromszögszám: 300 gömb × ~5000 tri
 * (SphereGeometry 64×40 ≈ 4992 tri) ≈ 1,50 M, plusz 10 000 példányosított
 * kocka (12 tri) egy rajzolási hívásban.
 */
export function buildAdrScene(): AdrScene {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87a5c4);
  const camera = new THREE.PerspectiveCamera(
    55,
    ADR_SCENE_SPEC.width / ADR_SCENE_SPEC.height,
    0.1,
    300,
  );

  const hemi = new THREE.HemisphereLight(0xdfe8f2, 0x44443e, 0.8);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 2.4);
  sun.position.set(30, 45, 20);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -40;
  sun.shadow.camera.right = 40;
  sun.shadow.camera.top = 40;
  sun.shadow.camera.bottom = -40;
  scene.add(sun);

  const disposables: { dispose(): void }[] = [];
  const sphereGeo = new THREE.SphereGeometry(1, 64, 40);
  disposables.push(sphereGeo);
  const triPerSphere = (sphereGeo.index?.count ?? 0) / 3;
  let triangles = 0;
  let drawCalls = 0;
  const materials: THREE.Material[] = [];
  for (let i = 0; i < 6; i += 1) {
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color().setHSL(i / 6, 0.55, 0.5),
      roughness: 0.35 + i * 0.1,
      metalness: i % 2 === 0 ? 0.1 : 0.85,
    });
    materials.push(mat);
    disposables.push(mat);
  }
  // Determinisztikus elrendezés (seedelt rács + szinusz), véletlen nélkül.
  const cols = 20;
  for (let i = 0; i < ADR_SCENE_SPEC.drawCalls; i += 1) {
    const mesh = new THREE.Mesh(sphereGeo, materials[i % materials.length]);
    const col = i % cols;
    const row = Math.floor(i / cols);
    mesh.position.set((col - cols / 2) * 3.2, 1 + Math.sin(i * 1.7) * 0.8, -row * 3.2);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    triangles += triPerSphere;
    drawCalls += 1;
  }

  const boxGeo = new THREE.BoxGeometry(0.35, 0.35, 0.35);
  disposables.push(boxGeo);
  const boxMat = new THREE.MeshStandardMaterial({
    color: 0xcccccc,
    roughness: 0.6,
    metalness: 0.2,
  });
  disposables.push(boxMat);
  const instanced = new THREE.InstancedMesh(boxGeo, boxMat, ADR_SCENE_SPEC.instancedCount);
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < ADR_SCENE_SPEC.instancedCount; i += 1) {
    const x = ((i * 37) % 200) - 100;
    const z = -((i * 53) % 160);
    matrix.makeTranslation(x * 0.6, 0.2, z * 0.6);
    instanced.setMatrixAt(i, matrix);
  }
  instanced.instanceMatrix.needsUpdate = true;
  scene.add(instanced);
  triangles += ADR_SCENE_SPEC.instancedCount * 12;
  drawCalls += 1;

  const groundGeo = new THREE.PlaneGeometry(240, 240);
  disposables.push(groundGeo);
  const groundMat = new THREE.MeshStandardMaterial({ color: 0x777d84, roughness: 0.95 });
  disposables.push(groundMat);
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  triangles += 2;
  drawCalls += 1;

  return {
    scene,
    camera,
    triangles: Math.round(triangles),
    drawCalls,
    dispose: () => {
      for (const d of disposables) d.dispose();
      instanced.dispose();
    },
  };
}

/** Rögzített kamerapálya a 600 képkockás méréshez (determinisztikus). */
export function adrCameraPose(
  frame: number,
  totalFrames: number,
): {
  position: [number, number, number];
  lookAt: [number, number, number];
} {
  const t = totalFrames <= 1 ? 0 : frame / (totalFrames - 1);
  return {
    position: [Math.sin(t * Math.PI * 2) * 18, 7 + Math.sin(t * Math.PI * 4) * 2, 26 - t * 30],
    lookAt: [0, 1.5, -20],
  };
}

export interface AdrRunResult {
  readonly path: 'A-webgpu' | 'B-webgl2';
  readonly backend: string;
  readonly framesMeasured: number;
  readonly frameMsP50: number;
  readonly frameMsP95: number;
  readonly frameMsP99: number;
  readonly triangles: number;
  readonly drawCalls: number;
  readonly caps: Record<string, unknown>;
  readonly errors: readonly string[];
}

function percentileOf(values: number[], q: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil(q * sorted.length) - 1));
  return sorted[index] ?? 0;
}

/**
 * B út mérése a futó böngészőben: WebGL2 renderer, HDR célpuffer
 * (HalfFloat, MSAA mintákkal ahol támogatott), ACES tónusleképezés.
 * A képkockaidő a render-hívás CPU-oldali ideje + befejezés-várás
 * (readback-mentes; a tulaj gépen a teljes képkockaidő a kapu).
 */
export async function runAdrBenchWebGL2(
  canvas: HTMLCanvasElement,
  frames: number = ADR_SCENE_SPEC.frames,
): Promise<AdrRunResult> {
  const errors: string[] = [];
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
  });
  try {
    renderer.setPixelRatio(1);
    renderer.setSize(ADR_SCENE_SPEC.width, ADR_SCENE_SPEC.height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const caps: Record<string, unknown> = {
      rendererName: debugInfo
        ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL))
        : String(gl.getParameter(gl.RENDERER)),
      maxTextureSize: gl.getParameter(gl.MAX_TEXTURE_SIZE),
      maxSamples: gl.getParameter(gl.MAX_SAMPLES),
      floatRenderTarget: gl.getExtension('EXT_color_buffer_float') !== null,
      gpuTimer: gl.getExtension('EXT_disjoint_timer_query_webgl2') !== null,
      maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
    };
    const adr = buildAdrScene();
    const hdrTarget = new THREE.WebGLRenderTarget(ADR_SCENE_SPEC.width, ADR_SCENE_SPEC.height, {
      type: THREE.HalfFloatType,
      samples: Math.min(4, caps['maxSamples'] as number),
      depthBuffer: true,
    });
    await renderer.compileAsync(adr.scene, adr.camera);
    const frameTimes: number[] = [];
    for (let frame = 0; frame < frames; frame += 1) {
      const pose = adrCameraPose(frame, frames);
      adr.camera.position.set(...pose.position);
      adr.camera.lookAt(...pose.lookAt);
      const started = performance.now();
      renderer.setRenderTarget(hdrTarget);
      renderer.render(adr.scene, adr.camera);
      renderer.setRenderTarget(null);
      renderer.render(adr.scene, adr.camera);
      frameTimes.push(performance.now() - started);
      if (frame % 60 === 59) await new Promise((resolve) => setTimeout(resolve, 0));
    }
    const info = renderer.info;
    const result: AdrRunResult = {
      path: 'B-webgl2',
      backend: 'webgl2',
      framesMeasured: frameTimes.length,
      frameMsP50: percentileOf(frameTimes, 0.5),
      frameMsP95: percentileOf(frameTimes, 0.95),
      frameMsP99: percentileOf(frameTimes, 0.99),
      triangles: info.render.triangles,
      drawCalls: info.render.calls,
      caps,
      errors,
    };
    hdrTarget.dispose();
    adr.dispose();
    return result;
  } catch (thrown) {
    errors.push(thrown instanceof Error ? thrown.message : String(thrown));
    return {
      path: 'B-webgl2',
      backend: 'webgl2',
      framesMeasured: 0,
      frameMsP50: 0,
      frameMsP95: 0,
      frameMsP99: 0,
      triangles: 0,
      drawCalls: 0,
      caps: {},
      errors,
    };
  } finally {
    renderer.dispose();
  }
}
