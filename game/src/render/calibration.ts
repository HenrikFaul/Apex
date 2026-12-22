/**
 * Kalibrációs jelenet (W03 4.11): 24 mezős színtábla ismert értékekkel,
 * 18%-os szürke, fehér diffúz és króm gömb, ötfokozatú érdesség-létra,
 * 1 méteres rácsos talaj, tengelyjelölt egységkocka, semleges környezeti
 * megvilágítás és egy kulcsfény.
 *
 * Kódból épített alapformákból áll — ez az egyetlen megengedett kivétel
 * a „nincs futásidejű geometria" szabály alól, és nem kerül a játékba.
 * A W11/W12 referenciája: anyag- és fényváltozások hatása itt mérhető.
 * Minden erőforrás LeakRegistry-be regisztrált, dispose-szal szabadul.
 */

import * as THREE from 'three';
import { DisposableStore, toDisposable } from '../core/disposable';
import type { Disposable, LeakRegistry } from '../core/disposable';

/** ColorChecker 24 mező sRGB értékei (ismert referenciaértékek). */
export const COLOR_CHECKER_SRGB: readonly (readonly [number, number, number])[] = [
  [115, 82, 68],
  [194, 150, 130],
  [98, 122, 157],
  [87, 108, 67],
  [133, 128, 177],
  [103, 189, 170],
  [214, 126, 44],
  [80, 91, 166],
  [193, 90, 99],
  [94, 60, 108],
  [157, 188, 64],
  [224, 163, 46],
  [56, 61, 150],
  [70, 148, 73],
  [175, 54, 60],
  [231, 199, 31],
  [187, 86, 149],
  [8, 133, 161],
  [243, 243, 242],
  [200, 200, 200],
  [160, 160, 160],
  [122, 122, 121],
  [85, 85, 85],
  [52, 52, 52],
];

export interface CalibrationScene extends Disposable {
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  /** Szándékosan fekete négyzet a detektor önpróbájához (W03 4.9); alapból rejtett. */
  readonly blackQuad: THREE.Mesh;
  readonly drawCallEstimate: number;
}

export function buildCalibrationScene(registry: LeakRegistry): CalibrationScene {
  const store = new DisposableStore();
  const track = <T extends { dispose(): void }>(resource: T, label: string): T => {
    store.add(
      registry.track(
        toDisposable(() => resource.dispose()),
        label,
      ),
    );
    return resource;
  };
  const scene = new THREE.Scene();
  // Ég/háttér: minden képkocka lefedi a vásznat, törlési szín nem látszik.
  scene.background = new THREE.Color(0x87a5c4);
  const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 100);
  camera.position.set(0, 2.2, 7.5);
  camera.lookAt(0, 1, 0);

  const hemi = new THREE.HemisphereLight(0xdfe8f2, 0x4a4a44, 0.9);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(4, 6, 3);
  scene.add(key);

  // Talaj 1 méteres ráccsal.
  const groundGeo = track(new THREE.PlaneGeometry(16, 16), 'calib:geometry');
  const groundMat = track(
    new THREE.MeshStandardMaterial({ color: 0x8a8f94, roughness: 0.95, metalness: 0 }),
    'calib:material',
  );
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  const grid = new THREE.GridHelper(16, 16, 0x333333, 0x666666);
  grid.position.y = 0.01;
  scene.add(grid);
  store.add(
    registry.track(
      toDisposable(() => {
        grid.geometry.dispose();
        (grid.material as THREE.Material).dispose();
      }),
      'calib:grid',
    ),
  );

  // Színtábla: 6×4 mező hátlapon.
  const patchGeo = track(new THREE.PlaneGeometry(0.42, 0.42), 'calib:geometry');
  COLOR_CHECKER_SRGB.forEach(([r, g, b], index) => {
    const color = new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
    const mat = track(
      new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0 }),
      'calib:material',
    );
    const patch = new THREE.Mesh(patchGeo, mat);
    const col = index % 6;
    const row = Math.floor(index / 6);
    patch.position.set(-2.6 + col * 0.48, 2.5 - row * 0.48, -1.5);
    scene.add(patch);
  });

  // Gömbök: 18% szürke, fehér diffúz, króm.
  const sphereGeo = track(new THREE.SphereGeometry(0.45, 48, 32), 'calib:geometry');
  const sphereDefs: { x: number; color: number; roughness: number; metalness: number }[] = [
    { x: 1.2, color: 0x777777, roughness: 0.9, metalness: 0 },
    { x: 2.3, color: 0xf5f5f5, roughness: 0.85, metalness: 0 },
    { x: 3.4, color: 0xffffff, roughness: 0.05, metalness: 1 },
  ];
  for (const def of sphereDefs) {
    const mat = track(
      new THREE.MeshStandardMaterial({
        color: def.color,
        roughness: def.roughness,
        metalness: def.metalness,
      }),
      'calib:material',
    );
    const sphere = new THREE.Mesh(sphereGeo, mat);
    sphere.position.set(def.x, 0.45, -0.6);
    scene.add(sphere);
  }

  // Ötfokozatú érdesség-létra.
  const ladderGeo = track(new THREE.BoxGeometry(0.5, 0.5, 0.5), 'calib:geometry');
  for (let i = 0; i < 5; i += 1) {
    const mat = track(
      new THREE.MeshStandardMaterial({
        color: 0xb8bcc2,
        roughness: i / 4,
        metalness: 0.9,
      }),
      'calib:material',
    );
    const cube = new THREE.Mesh(ladderGeo, mat);
    cube.position.set(-2.4 + i * 0.65, 0.25, 0.8);
    scene.add(cube);
  }

  // Tengelyjelölt egységkocka.
  const unitGeo = track(new THREE.BoxGeometry(1, 1, 1), 'calib:geometry');
  const unitMat = track(
    new THREE.MeshStandardMaterial({ color: 0xcccccc, roughness: 0.6, metalness: 0.1 }),
    'calib:material',
  );
  const unit = new THREE.Mesh(unitGeo, unitMat);
  unit.position.set(2.6, 0.5, 1.2);
  scene.add(unit);
  const axes = new THREE.AxesHelper(1.2);
  axes.position.copy(unit.position);
  scene.add(axes);
  store.add(
    registry.track(
      toDisposable(() => {
        axes.geometry.dispose();
        (axes.material as THREE.Material).dispose();
      }),
      'calib:axes',
    ),
  );

  // Detektor-önpróba fekete négyzete: a kép ~30%-át fedi, alapból rejtett.
  const blackGeo = track(new THREE.PlaneGeometry(3.4, 2.4), 'calib:geometry');
  const blackMat = track(new THREE.MeshBasicMaterial({ color: 0x000000 }), 'calib:material');
  const blackQuad = new THREE.Mesh(blackGeo, blackMat);
  blackQuad.position.set(0, 1.4, 2.5);
  blackQuad.visible = false;
  scene.add(blackQuad);

  let drawCalls = 0;
  scene.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh || (obj as THREE.LineSegments).isLineSegments) drawCalls += 1;
  });

  return {
    scene,
    camera,
    blackQuad,
    drawCallEstimate: drawCalls,
    dispose: () => store.dispose(),
  };
}

/** Körbejáró harness rögzített kamerapályája (SC-CALIB-FLY): N képkocka, determinisztikus. */
export function calibrationFlyPose(
  frame: number,
  totalFrames: number,
): {
  position: [number, number, number];
  lookAt: [number, number, number];
} {
  const t = totalFrames <= 1 ? 0 : frame / (totalFrames - 1);
  const angle = -0.6 + t * 1.2;
  const radius = 7.5 - Math.sin(t * Math.PI) * 1.5;
  return {
    position: [
      Math.sin(angle) * radius,
      2.2 + Math.sin(t * Math.PI * 2) * 0.4,
      Math.cos(angle) * radius,
    ],
    lookAt: [0, 1, 0],
  };
}
