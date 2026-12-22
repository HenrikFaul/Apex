#!/usr/bin/env node
// Determinisztikus mintaasset-generator (W04 4.13): sajat keszitesu, CC0.
// Ket futas bajtra azonos kimenetet ad (nincs idopecset, nincs veletlen).
// Kimenet: assets-src/<fajta>/<id>/ forrasfajlok. Import: npm run assets:build
import { Buffer } from 'node:buffer';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

function boxGlb({ name, size, center, extraNodes }) {
  const [sx, sy, sz] = size;
  const [cx, cy, cz] = center;
  const corners = [];
  for (const y of [0, 1])
    for (const z of [0, 1])
      for (const x of [0, 1]) {
        corners.push(cx + (x - 0.5) * sx, cy + y * sy, cz + (z - 0.5) * sz);
      }
  const indices = [
    0, 1, 2, 2, 1, 3, 4, 6, 5, 5, 6, 7, 0, 4, 1, 1, 4, 5, 2, 3, 6, 6, 3, 7, 0, 2, 4, 4, 2, 6, 1, 5,
    3, 3, 5, 7,
  ];
  const pos = Buffer.from(new Float32Array(corners).buffer);
  const idx = Buffer.from(new Uint16Array(indices).buffer);
  const bin = Buffer.concat([pos, idx, Buffer.alloc((4 - ((pos.length + idx.length) % 4)) % 4)]);
  const gltf = {
    asset: { version: '2.0', generator: 'apex generate-samples (W04)' },
    scene: 0,
    scenes: [{ nodes: [0, ...extraNodes.map((_, i) => i + 1)] }],
    nodes: [{ name: 'Body', mesh: 0 }, ...extraNodes],
    meshes: [{ name, primitives: [{ attributes: { POSITION: 0 }, indices: 1, material: 0 }] }],
    materials: [
      {
        name: 'grey',
        pbrMetallicRoughness: {
          baseColorFactor: [0.5, 0.5, 0.5, 1],
          metallicFactor: 0,
          roughnessFactor: 0.8,
        },
      },
    ],
    accessors: [
      {
        bufferView: 0,
        componentType: 5126,
        count: 8,
        type: 'VEC3',
        min: [cx - sx / 2, cy, cz - sz / 2],
        max: [cx + sx / 2, cy + sy, cz + sz / 2],
      },
      { bufferView: 1, componentType: 5123, count: indices.length, type: 'SCALAR' },
    ],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: pos.length },
      { buffer: 0, byteOffset: pos.length, byteLength: idx.length },
    ],
    buffers: [{ byteLength: bin.length }],
  };
  const json = Buffer.from(JSON.stringify(gltf), 'utf8');
  const jsonPadded = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]);
  const header = Buffer.alloc(12);
  header.write('glTF', 0, 'ascii');
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(12 + 8 + jsonPadded.length + 8 + bin.length, 8);
  const chunk = (type, data) => {
    const h = Buffer.alloc(8);
    h.writeUInt32LE(data.length, 0);
    h.write(type, 4, 'ascii');
    return Buffer.concat([h, data]);
  };
  return Buffer.concat([header, chunk('JSON', jsonPadded), chunk('BIN\0', bin)]);
}

function ppm(width, height, pixel) {
  const body = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      const [r, g, b] = pixel(x, y);
      const o = (y * width + x) * 3;
      body[o] = r;
      body[o + 1] = g;
      body[o + 2] = b;
    }
  return Buffer.concat([Buffer.from(`P6\n${width} ${height}\n255\n`, 'ascii'), body]);
}

function write(rel, data) {
  const p = join(root, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, data);
  console.log(`sample ${rel}: ${data.length} B`);
}

// Szurke auto: Y fel, -Z elore, forgaspon a talajszinten, tengelytav felezoje (W04 4.2/4.4).
write(
  'assets-src/car/car-sample-grey/car-sample-grey.glb',
  boxGlb({
    name: 'car-sample-grey',
    size: [1.9, 1.2, 4.4],
    center: [0, 0, 0],
    extraNodes: [
      { name: 'Wheel_FL', translation: [-0.8, 0.33, -1.4] },
      { name: 'Wheel_FR', translation: [0.8, 0.33, -1.4] },
      { name: 'Wheel_RL', translation: [-0.8, 0.33, 1.4] },
      { name: 'Wheel_RR', translation: [0.8, 0.33, 1.4] },
      { name: 'SteeringWheel', translation: [-0.35, 0.85, -0.4] },
      { name: 'Cam_Cockpit', translation: [-0.35, 1.0, 0.1] },
    ],
  }),
);
write(
  'assets-src/prop/prop-sample-barrier/prop-sample-barrier.glb',
  boxGlb({
    name: 'prop-sample-barrier',
    size: [2, 0.8, 0.5],
    center: [0, 0, 0],
    extraNodes: [],
  }),
);
write(
  'assets-src/texture-set/texture-sample-grey/albedo.ppm',
  ppm(64, 64, (x, y) => (((x >> 3) + (y >> 3)) % 2 ? [160, 160, 160] : [96, 96, 96])),
);
write(
  'assets-src/texture-set/texture-sample-grey/normal.ppm',
  ppm(64, 64, () => [128, 128, 255]),
);
// ORM: R=takaras(255), G=erdesseg(gradiens), B=femesseg(0) (W04 4.5/4).
write(
  'assets-src/texture-set/texture-sample-grey/orm.ppm',
  ppm(64, 64, (x) => [255, x * 4, 0]),
);
write(
  'assets-src/hdri/hdri-sample-noon/hdri-sample-noon.ppm',
  ppm(128, 64, (x, y) => {
    const sun = (x - 96) ** 2 + (y - 16) ** 2 < 36;
    if (sun) return [255, 244, 214];
    const t = y / 63;
    return [Math.round(90 + 120 * t), Math.round(140 + 80 * t), Math.round(220 - 60 * t)];
  }),
);
