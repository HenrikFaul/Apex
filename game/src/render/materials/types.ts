/**
 * PBR mesteranyag-típusok (W11 4.5).
 *
 * Minden anyag paraméterezett definíció: adat + (később) árnyaló gráf,
 * a W04 textúrakészleteivel. Licencelt textúrakészlet még nincs, ezért
 * `textureSetId: null` és `textureStatus: 'not-acquired'` — vászonra
 * rajzolt textúra tilos (DEF-023), a paraméterek viszont már most
 * validálhatók (W11-G4 gépi része).
 */

export type MaterialCategory = 'dielectric' | 'metal' | 'emissive' | 'transmissive';

export type TextureStatus = 'not-acquired' | 'licensed';

/** ORM csatornakiosztás: R = takarás, G = érdesség, B = fémesség. */
export const ORM_CHANNEL_ORDER = 'occlusion-roughness-metalness' as const;
export type OrmChannelOrder = typeof ORM_CHANNEL_ORDER;

export interface AsphaltLayers {
  /** Mikroszerkezet csempemérete méterben (W11 4.5: 4 m). */
  readonly microTileM: number;
  /** Makrovariáció léptéke méterben, második UV-n (60–120 m). */
  readonly macroScaleM: number;
  /** Gumicsík-maszk az ideális ív mentén, pályaadatból. */
  readonly rubberLineMask: boolean;
  /** Javítófoltok, repedések matricákkal. */
  readonly patchDecals: boolean;
  /** Nedvesség- és tócsamaszk bemenet előkészítve; a W13 tölti fel. */
  readonly wetnessInputsPrepared: boolean;
}

export interface MaterialParams {
  readonly id: string;
  readonly category: MaterialCategory;
  /** Alapszín sRGB 0–255 csatornánként. */
  readonly baseColorSrgb: readonly [number, number, number];
  /** Fémesség 0…1. Nem fém anyagnál legfeljebb 0,05 (validátor). */
  readonly metalness: number;
  /** Érdesség 0…1, legalább 0,05 (validátor). */
  readonly roughness: number;
  /** W04 textúrakészlet-azonosító; `null`, amíg nincs licencelt készlet. */
  readonly textureSetId: string | null;
  readonly textureStatus: TextureStatus;
  /** Normáltérkép színtere; textúra esetén kötelezően lineáris. */
  readonly normalMapColorSpace: 'linear' | 'srgb' | null;
  /** ORM csatornakiosztás; textúra esetén kötelezően a szabványos. */
  readonly ormChannelOrder: OrmChannelOrder | 'metalness-roughness-occlusion' | null;
  /** Világító anyag erőssége (csak emissive kategóriánál értelmes). */
  readonly emissiveIntensity?: number;
  /** Lakkréteg (autófényezés): erősség és érdesség. */
  readonly clearcoat?: number;
  readonly clearcoatRoughness?: number;
  /** Áteresztés (üveg) 0…1. */
  readonly transmission?: number;
  /** Alfa-teszt küszöbe (fű-kártyák) 0…1. */
  readonly alphaTest?: number;
  /** Réteges aszfalt paraméterei (csak az aszfalt-anyagon). */
  readonly asphaltLayers?: AsphaltLayers;
  /** Féktárcsa-izzás hőmérsékleti tartománya °C-ban; az adat a W10-ből jön. */
  readonly brakeGlowC?: { readonly start: number; readonly full: number };
}
