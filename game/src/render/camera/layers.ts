/**
 * Láthatóság render-rétegekkel (W08 4.6).
 *
 * Minden állvány deklarálja a réteg-maszkját; a maszk váltása atomi,
 * képkocka-határon történik. Tilos a név szerinti keresés, a szabályos
 * kifejezés és a képkockánkénti jelenetgráf-bejárás a láthatóság
 * kapcsolásához (DEF-029): a renderer a maszkot a three.js réteg-
 * rendszerére képezi le egyszer, állványváltáskor.
 */

import type { CameraRigId } from './types';

export const RenderLayer = {
  World: 1 << 0,
  CarExterior: 1 << 1,
  OwnInterior: 1 << 2,
  OwnDriver: 1 << 3,
  OwnHelmet: 1 << 4,
  Particles: 1 << 5,
  Debug: 1 << 6,
} as const;

export type RenderLayerName = keyof typeof RenderLayer;

/**
 * Állványonkénti maszkok.
 *
 * - Belső nézet: nem rajzolja az `OwnHelmet`-et és a karosszéria-héjat
 *   (`CarExterior`) sem — a kilátás attól szabad, hogy a belső tér
 *   valódi geometria (`OwnInterior`, benne a szélvédőn át látható
 *   elemekkel), nem vágósík-trükktől (DEF-001, W08 4.5). A W14 hős-autó
 *   assetjeinek a szélvédőn át látható részeit `OwnInterior` rétegre
 *   kell tenniük.
 * - Külső nézet: nem rajzolja az `OwnInterior` részletes elemeit.
 * - Szabad (fotó) kamera: nincs `Debug` réteg.
 */
export const RIG_LAYER_MASKS: Readonly<Record<CameraRigId, number>> = {
  chase:
    RenderLayer.World |
    RenderLayer.CarExterior |
    RenderLayer.OwnDriver |
    RenderLayer.OwnHelmet |
    RenderLayer.Particles |
    RenderLayer.Debug,
  cockpit:
    RenderLayer.World |
    RenderLayer.OwnInterior |
    RenderLayer.OwnDriver |
    RenderLayer.Particles |
    RenderLayer.Debug,
  hood: RenderLayer.World | RenderLayer.CarExterior | RenderLayer.Particles | RenderLayer.Debug,
  tcam:
    RenderLayer.World |
    RenderLayer.CarExterior |
    RenderLayer.OwnDriver |
    RenderLayer.OwnHelmet |
    RenderLayer.Particles |
    RenderLayer.Debug,
  free:
    RenderLayer.World |
    RenderLayer.CarExterior |
    RenderLayer.OwnDriver |
    RenderLayer.OwnHelmet |
    RenderLayer.Particles,
};

/** Pályakamerák maszkja (W20 rendezője használja; adatmodell W08 4.8). */
export const TRACK_CAMERA_LAYER_MASK =
  RenderLayer.World |
  RenderLayer.CarExterior |
  RenderLayer.OwnDriver |
  RenderLayer.OwnHelmet |
  RenderLayer.Particles;
