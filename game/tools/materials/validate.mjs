#!/usr/bin/env node
/**
 * Anyag- és preset-adat validátor (W11-G4 gépi része).
 *
 * A `data/graphics/materials.json` és `lighting-presets.json` adatra
 * alkalmazza a W11 4.5 / 4.1 szabályait — ugyanazokat, amelyeket a
 * `src/render/materials/validator.ts` és a `lighting/presets.ts`
 * egységtesztelt függvényei. A TS és JSON forrás egyezését unit teszt
 * őrzi (`tests/unit/materials-data.test.ts`), így a két szabálykészlet
 * nem csúszhat szét észrevétlenül.
 *
 * Használat: node tools/materials/validate.mjs
 * Javasolt package.json script (a W11 sáv nem módosítja a package.json-t):
 *   "materials:validate": "node tools/materials/validate.mjs"
 * Kilépési kód: 0 = 0 sértés, 1 = sértés vagy olvashatatlan adat.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

function readJson(relPath) {
  return JSON.parse(readFileSync(join(root, relPath), 'utf8'));
}

function srgbToLinear(channel255) {
  const c = channel255 / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(rgb) {
  return (
    0.2126 * srgbToLinear(rgb[0]) + 0.7152 * srgbToLinear(rgb[1]) + 0.0722 * srgbToLinear(rgb[2])
  );
}

const inRange = (v, min, max) => Number.isFinite(v) && v >= min && v <= max;
const problems = [];

function checkMaterial(m) {
  const fail = (rule, reason) => problems.push(`${m.id} [${rule}] ${reason}`);
  const values = [m.metalness, m.roughness, ...m.baseColorSrgb];
  if (!values.every((v) => Number.isFinite(v))) fail('finite-params', 'nem véges paraméter');
  if (m.category !== 'metal' && m.metalness > 0.05) {
    fail('dielectric-metalness', `nem fém anyag fémessége ${m.metalness} > 0,05`);
  }
  if (!inRange(m.metalness, 0, 1))
    fail('metalness-range', `fémesség tartományon kívül: ${m.metalness}`);
  if (m.roughness < 0.05) fail('roughness-floor', `érdesség ${m.roughness} < 0,05`);
  if (!inRange(m.roughness, 0, 1))
    fail('roughness-range', `érdesség tartományon kívül: ${m.roughness}`);
  if (m.category !== 'emissive') {
    const bad = m.baseColorSrgb.find((c) => !inRange(c, 30, 240));
    if (bad !== undefined)
      fail('base-color-physical-range', `alapszín-csatorna sRGB ${bad} a 30–240 tartományon kívül`);
  }
  if (m.id === 'asphalt') {
    if (m.metalness !== 0) fail('asphalt-metalness-zero', `aszfalt fémessége ${m.metalness} ≠ 0`);
    const lum = luminance(m.baseColorSrgb);
    if (!inRange(lum, 0.04, 0.12))
      fail('asphalt-luminance', `luminancia ${lum.toFixed(4)} a 0,04–0,12 tartományon kívül`);
    if (!inRange(m.roughness, 0.6, 0.95))
      fail('asphalt-roughness-dry', `száraz érdesség ${m.roughness} a 0,6–0,95 tartományon kívül`);
    if (!m.asphaltLayers) fail('asphalt-layers', 'rétegparaméterek nélkül');
    else {
      if (m.asphaltLayers.microTileM !== 4) fail('asphalt-layers', 'mikroszerkezet-csempe ≠ 4 m');
      if (!inRange(m.asphaltLayers.macroScaleM, 60, 120))
        fail('asphalt-layers', 'makrolépték a 60–120 m tartományon kívül');
      if (!m.asphaltLayers.wetnessInputsPrepared)
        fail('asphalt-layers', 'nedvesség-bemenetek nincsenek előkészítve');
    }
  }
  if (m.id === 'tire-wall') {
    const lum = luminance(m.baseColorSrgb);
    if (!inRange(lum, 0.02, 0.04))
      fail('tire-wall-params', `luminancia ${lum.toFixed(4)} a 0,02–0,04 tartományon kívül`);
    if (!inRange(m.roughness, 0.85, 0.95))
      fail('tire-wall-params', `érdesség ${m.roughness} a 0,85–0,95 tartományon kívül`);
  }
  if (m.textureSetId !== null) {
    if (m.normalMapColorSpace !== 'linear') fail('normal-map-linear', 'normáltérkép nem lineáris');
    if (m.ormChannelOrder !== 'occlusion-roughness-metalness')
      fail('orm-channel-order', 'ORM csatornakiosztás nem szabványos');
  }
  if (m.textureStatus === 'licensed' && m.textureSetId === null) {
    fail('texture-license-state', 'licensed státusz készlet-azonosító nélkül');
  }
  if (m.textureStatus === 'not-acquired' && m.textureSetId !== null) {
    fail('texture-license-state', 'not-acquired státusz mellett készlet-azonosító szerepel');
  }
}

function checkPreset(p) {
  const fail = (rule, reason) => problems.push(`${p.id} [${rule}] ${reason}`);
  const length = Math.hypot(...p.sunDirection);
  if (!Number.isFinite(length) || Math.abs(length - 1) > 1e-3) {
    fail('sun-direction-unit', `napirány nem egységvektor (|v|=${length})`);
  }
  if (!inRange(p.autoExposureRangeEv, 0, 1))
    fail('auto-exposure-range', 'automata tartomány a 0…1 EV tartományon kívül');
  if (!inRange(p.sunColorTempK, 1000, 12000))
    fail('color-temp-range', 'színhőmérséklet tartományon kívül');
  if (p.hdriStatus === 'licensed' && p.hdriAssetId === null)
    fail('hdri-license-state', 'licensed HDRI asset nélkül');
  if (p.hdriStatus === 'not-acquired' && p.hdriAssetId !== null)
    fail('hdri-license-state', 'not-acquired mellett asset szerepel');
}

const materials = readJson('data/graphics/materials.json').materials;
const presets = readJson('data/graphics/lighting-presets.json').presets;
const seen = new Set();
for (const m of materials) {
  if (seen.has(m.id)) problems.push(`${m.id} [unique-id] duplikált anyag-azonosító`);
  seen.add(m.id);
  checkMaterial(m);
}
for (const p of presets) checkPreset(p);

if (problems.length > 0) {
  console.error(`W11-G4 FAIL: ${problems.length} sértés`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}
console.log(
  `W11-G4 adatvalidáció PASS: ${materials.length} anyag, ${presets.length} preset, 0 sértés ` +
    '(textúrák/HDRI: not-acquired, GPU-mérés NOT RUN)',
);
