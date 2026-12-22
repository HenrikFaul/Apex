/**
 * Render-ADR A út mérése (W03 4.1): WebGPU-alapú renderer node-anyagokkal,
 * WebGPU hiányában ugyanennek a renderernek a WebGL2 háttere
 * (`forceWebGL` nélkül a three.js maga választ hátteret).
 *
 * A jelenet objektumai a three/webgpu névtérből épülnek, hogy az
 * anyagok node-alapúak legyenek. Ha a böngészőben nincs WebGPU és a
 * WebGL2 háttér sem indul, az eredmény hibalistával tér vissza —
 * nem néma tartalék, az ADR táblába ez kerül.
 */

import * as THREE from 'three/webgpu';
import { ADR_SCENE_SPEC, adrCameraPose } from './adr-bench';
import type { AdrRunResult } from './adr-bench';

function percentileOf(values: number[], q: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil(q * sorted.length) - 1));
  return sorted[index] ?? 0;
}

export async function runAdrBenchWebGPU(
  canvas: HTMLCanvasElement,
  frames: number = ADR_SCENE_SPEC.frames,
): Promise<AdrRunResult> {
  const errors: string[] = [];
  const caps: Record<string, unknown> = {
    webgpuAvailable: typeof navigator !== 'undefined' && 'gpu' in navigator,
  };
  let renderer: THREE.WebGPURenderer | undefined;
  try {
    renderer = new THREE.WebGPURenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    await renderer.init();
    const backend = (renderer as unknown as { backend?: { isWebGPUBackend?: boolean } }).backend;
    const backendName = backend?.isWebGPUBackend ? 'webgpu' : 'webgl2-fallback';
    caps['backend'] = backendName;
    renderer.setPixelRatio(1);
    renderer.setSize(ADR_SCENE_SPEC.width, ADR_SCENE_SPEC.height, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87a5c4);
    const camera = new THREE.PerspectiveCamera(
      55,
      ADR_SCENE_SPEC.width / ADR_SCENE_SPEC.height,
      0.1,
      300,
    );
    scene.add(new THREE.HemisphereLight(0xdfe8f2, 0x44443e, 0.8));
    const sun = new THREE.DirectionalLight(0xffffff, 2.4);
    sun.position.set(30, 45, 20);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    scene.add(sun);
    const sphereGeo = new THREE.SphereGeometry(1, 64, 40);
    const materials: THREE.Material[] = [];
    for (let i = 0; i < 6; i += 1) {
      materials.push(
        new THREE.MeshStandardMaterial({
          color: new THREE.Color().setHSL(i / 6, 0.55, 0.5),
          roughness: 0.35 + i * 0.1,
          metalness: i % 2 === 0 ? 0.1 : 0.85,
        }),
      );
    }
    const cols = 20;
    for (let i = 0; i < ADR_SCENE_SPEC.drawCalls; i += 1) {
      const mesh = new THREE.Mesh(sphereGeo, materials[i % materials.length]);
      const col = i % cols;
      const row = Math.floor(i / cols);
      mesh.position.set((col - cols / 2) * 3.2, 1 + Math.sin(i * 1.7) * 0.8, -row * 3.2);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
    }
    const instanced = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.35, 0.35, 0.35),
      new THREE.MeshStandardMaterial({ color: 0xcccccc, roughness: 0.6, metalness: 0.2 }),
      ADR_SCENE_SPEC.instancedCount,
    );
    const matrix = new THREE.Matrix4();
    for (let i = 0; i < ADR_SCENE_SPEC.instancedCount; i += 1) {
      matrix.makeTranslation((((i * 37) % 200) - 100) * 0.6, 0.2, -((i * 53) % 160) * 0.6);
      instanced.setMatrixAt(i, matrix);
    }
    instanced.instanceMatrix.needsUpdate = true;
    scene.add(instanced);
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240),
      new THREE.MeshStandardMaterial({ color: 0x777d84, roughness: 0.95 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    await renderer.compileAsync(scene, camera);
    const frameTimes: number[] = [];
    for (let frame = 0; frame < frames; frame += 1) {
      const pose = adrCameraPose(frame, frames);
      camera.position.set(...pose.position);
      camera.lookAt(...pose.lookAt);
      const started = performance.now();
      await renderer.renderAsync(scene, camera);
      frameTimes.push(performance.now() - started);
    }
    const info = renderer.info;
    return {
      path: 'A-webgpu',
      backend: backendName,
      framesMeasured: frameTimes.length,
      frameMsP50: percentileOf(frameTimes, 0.5),
      frameMsP95: percentileOf(frameTimes, 0.95),
      frameMsP99: percentileOf(frameTimes, 0.99),
      triangles: info.render.triangles,
      drawCalls: info.render.calls,
      caps,
      errors,
    };
  } catch (thrown) {
    errors.push(thrown instanceof Error ? thrown.message : String(thrown));
    return {
      path: 'A-webgpu',
      backend: 'unavailable',
      framesMeasured: 0,
      frameMsP50: 0,
      frameMsP95: 0,
      frameMsP99: 0,
      triangles: 0,
      drawCalls: 0,
      caps,
      errors,
    };
  } finally {
    renderer?.dispose();
  }
}
