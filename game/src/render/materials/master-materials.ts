/**
 * PBR mesteranyag-definíciók adatként (W11 4.5, T-W11-07/08 gépi része).
 *
 * A paraméterek a specifikáció tartományaiban vannak (validátor ellenőrzi);
 * a textúrakészletek beszerzése és licencelése (W04) hátravan, ezért minden
 * anyag `textureStatus: 'not-acquired'`. Anyag-gömb arany-kép és a
 * kontrollpálya öltöztetése GPU-mérést igényel: NOT RUN itt.
 *
 * Ugyanez az adat `data/graphics/materials.json`-ban is szerepel; az
 * egyezést egységteszt ellenőrzi.
 */
import { ORM_CHANNEL_ORDER } from './types';
import type { MaterialParams } from './types';

const NO_TEXTURE = {
  textureSetId: null,
  textureStatus: 'not-acquired',
  normalMapColorSpace: null,
  ormChannelOrder: null,
} as const;

export const MASTER_MATERIALS: readonly MaterialParams[] = [
  {
    // Réteges aszfalt: fémesség 0, alapszín-luminancia 0,04–0,12,
    // száraz érdesség 0,6–0,95 (W11 4.5).
    id: 'asphalt',
    category: 'dielectric',
    baseColorSrgb: [72, 74, 78],
    metalness: 0,
    roughness: 0.85,
    ...NO_TEXTURE,
    asphaltLayers: {
      microTileM: 4,
      macroScaleM: 90,
      rubberLineMask: true,
      patchDecals: true,
      wetnessInputsPrepared: true,
    },
  },
  {
    // Pályafestés: külön anyag, az aszfalttól eltérő (kisebb) érdesség.
    id: 'track-paint',
    category: 'dielectric',
    baseColorSrgb: [225, 225, 220],
    metalness: 0,
    roughness: 0.55,
    ...NO_TEXTURE,
  },
  {
    // Festett rázókő (piros alapszín; a fehér sáv külön példány-árnyalat).
    id: 'kerb',
    category: 'dielectric',
    baseColorSrgb: [165, 45, 40],
    metalness: 0,
    roughness: 0.7,
    ...NO_TEXTURE,
  },
  {
    id: 'concrete',
    category: 'dielectric',
    baseColorSrgb: [150, 148, 142],
    metalness: 0,
    roughness: 0.9,
    ...NO_TEXTURE,
  },
  {
    // Horganyzott korlát: valódi fém, magas fémesség megengedett.
    id: 'guardrail',
    category: 'metal',
    baseColorSrgb: [170, 175, 180],
    metalness: 0.85,
    roughness: 0.45,
    ...NO_TEXTURE,
  },
  {
    // Gumifal: alapszín-luminancia 0,02–0,04, érdesség 0,85–0,95 (W11 4.5).
    id: 'tire-wall',
    category: 'dielectric',
    baseColorSrgb: [48, 48, 50],
    metalness: 0,
    roughness: 0.9,
    ...NO_TEXTURE,
  },
  {
    // Fű: kártyás, alfa-teszttel, szélmozgással a csúcs-árnyalóban
    // (a mozgás render-oldali; itt a paraméter).
    id: 'grass',
    category: 'dielectric',
    baseColorSrgb: [70, 110, 55],
    metalness: 0,
    roughness: 0.95,
    alphaTest: 0.5,
    ...NO_TEXTURE,
  },
  {
    id: 'gravel',
    category: 'dielectric',
    baseColorSrgb: [140, 128, 110],
    metalness: 0,
    roughness: 0.95,
    ...NO_TEXTURE,
  },
  {
    // Üveg: áteresztés és színezés; az érdesség a validátor alsó korlátján.
    id: 'glass',
    category: 'transmissive',
    baseColorSrgb: [200, 220, 225],
    metalness: 0,
    roughness: 0.05,
    transmission: 0.9,
    ...NO_TEXTURE,
  },
  {
    // Autófényezés: alapszín + lakkréteg (narancshéj-normál a textúrából).
    // A fémpehely-réteg nem emeli az alap fémességet 0,05 fölé.
    id: 'car-paint',
    category: 'dielectric',
    baseColorSrgb: [180, 30, 35],
    metalness: 0,
    roughness: 0.35,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    ...NO_TEXTURE,
  },
  {
    id: 'carbon',
    category: 'dielectric',
    baseColorSrgb: [42, 42, 46],
    metalness: 0.05,
    roughness: 0.4,
    clearcoat: 0.6,
    clearcoatRoughness: 0.25,
    ...NO_TEXTURE,
  },
  {
    // Abroncs: oldalfal-normál a textúrából, alacsony tükröződés.
    id: 'tire',
    category: 'dielectric',
    baseColorSrgb: [38, 38, 40],
    metalness: 0,
    roughness: 0.9,
    ...NO_TEXTURE,
  },
  {
    // Féktárcsa: fém; izzás a W10 hőmérséklet-adatából (itt csak a tartomány).
    id: 'brake-disc',
    category: 'metal',
    baseColorSrgb: [120, 118, 115],
    metalness: 0.9,
    roughness: 0.5,
    brakeGlowC: { start: 400, full: 800 },
    ...NO_TEXTURE,
  },
  {
    // Világító tábla / LED-fal: az sRGB 30–240 szabály alól kivétel
    // (világító anyag), de a paraméterei végesek és tartományban vannak.
    id: 'emissive-sign',
    category: 'emissive',
    baseColorSrgb: [240, 240, 240],
    metalness: 0,
    roughness: 0.4,
    emissiveIntensity: 2.0,
    ...NO_TEXTURE,
  },
  {
    id: 'upholstery',
    category: 'dielectric',
    baseColorSrgb: [60, 55, 70],
    metalness: 0,
    roughness: 0.95,
    ...NO_TEXTURE,
  },
  {
    id: 'interior-plastic',
    category: 'dielectric',
    baseColorSrgb: [52, 52, 56],
    metalness: 0,
    roughness: 0.75,
    ...NO_TEXTURE,
  },
];

export function materialById(id: string): MaterialParams {
  const material = MASTER_MATERIALS.find((m) => m.id === id);
  if (!material) throw new Error(`Ismeretlen mesteranyag: ${id}`);
  return material;
}

/** Szabványos ORM-kiosztás textúrás anyagokhoz (validátor-szabály alapja). */
export { ORM_CHANNEL_ORDER };
