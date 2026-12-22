/**
 * Kamera-rendszer közös típusai (W08 4.1 és 12.1).
 *
 * A kamera a megjelenítési időben él: a szimuláció interpolált
 * pillanatképéből és a képkockaidőből számol, a szimulációba semmit nem
 * ír. A `render/camera` a `sim` rétegből értéket nem importál (csak
 * típust), a bemenetet a kompozíciós gyökér (`game`) tölti ki.
 *
 * Koordináta-konvenció (a W06 járművel egyezően): jobbkezes rendszer,
 * Y felfele; az autó helyi keretében az előre irány -Z, a jobb +X.
 * Az irány (heading) radiánban: 0 = -Z, pozitív = jobbra fordulás.
 * Minden hossz méter, minden idő másodperc, minden szög radián, kivéve
 * ahol a név `Deg` végződésű.
 */

import type { Quat, Vec3 } from '../../core/math';

export type { Quat, Vec3 };

/** Írható vektor a forró útvonal kimeneteihez (allokáció nélkül újrahasznált). */
export interface MutableVec3 {
  x: number;
  y: number;
  z: number;
}

/** Írható kvaternió a forró útvonal kimeneteihez. */
export interface MutableQuat {
  x: number;
  y: number;
  z: number;
  w: number;
}

export function blankVec3(): MutableVec3 {
  return { x: 0, y: 0, z: 0 };
}

export function blankQuat(): MutableQuat {
  return { x: 0, y: 0, z: 0, w: 1 };
}

/**
 * Orientált határoló doboz. A kamera tiltott térfogata és a többi autó
 * ütközője is ilyen; a középpont és az orientáció a hívó által
 * képkockánként frissíthető (dinamikus dobozoknál ugyanaz az objektum).
 */
export interface Obb {
  readonly center: Vec3;
  readonly orientation: Quat;
  readonly halfExtents: Vec3;
}

/**
 * Autónkénti kamera-horgonyok a járműadatból (W08 4.5), az autó helyi
 * keretében, a tömegközépponthoz képest. Nincs „ha ez az autó, akkor…"
 * ág: minden autónkénti eltérés innen és a tiltott térfogatból jön.
 */
export interface CarAnchors {
  /** Cam_Cockpit: vezetői szemponthorgony. */
  readonly cockpit: Vec3;
  /** Cam_Hood: motorháztető-horgony (végső tartalék is). */
  readonly hood: Vec3;
  /** Cam_TCam: tetőkamera-horgony. */
  readonly tcam: Vec3;
  /** Cam_NearChase: tető fölötti, előre ellenőrzött külső horgony. */
  readonly nearChase: Vec3;
  /**
   * A követő kar legkisebb hossza a forgásponttól mérve: a hátsó
   * lökhárító mögött legalább 0,6 m (W08 4.3). Ennél rövidebb kar
   * helyett a tartalék-létra következő lépcsője lép életbe.
   */
  readonly minArmM: number;
}

/** A kamera által olvasott, interpolált pillanatkép-nézet (csak olvasható). */
export interface CameraView {
  /** Követett autó tömegközéppontja világkoordinátában. */
  readonly carPosition: Vec3;
  /** Követett autó orientációja (helyi -> világ). */
  readonly carOrientation: Quat;
  /** Követett autó sebessége világkeretben [m/s]. */
  readonly carVelocityMps: Vec3;
  /**
   * Oldalgyorsulás az autó jobb irányára vetítve [m/s²]: pozitív, ha a
   * gyorsulás jobbra mutat (jobb kanyarban a centripetális gyorsulás).
   * A W06 `latAccelMps2` mezőjével azonos előjel-konvenció.
   */
  readonly latAccMps2: number;
  /** Hosszgyorsulás előre pozitív előjellel [m/s²]. */
  readonly longAccMps2: number;
  /** Yaw-ráta [rad/s]: pozitív = jobbra fordulás (W06 konvenció). */
  readonly yawRateRadPs: number;
  /** Teleport történt ezen a képkockán: az állvány újrainicializál (W08 4.7). */
  readonly jumped: boolean;
  readonly anchors: CarAnchors;
  /** Saját autó tiltott térfogata: határoló doboz 0,3 m-rel megnövelve. */
  readonly keepOut: Obb;
  /**
   * Rázás-bemenet 0…1: felfüggesztés-mozgás, rázókő és ütközés
   * összevont, korlátos jele. A tényleges elmozdulás legfeljebb 2 cm
   * és 0,3° (W08 4.2), beállításban kikapcsolható.
   */
  readonly shake01: number;
}

/** Képkockánkénti kezelői bemenet az állványoknak. */
export interface CameraInput {
  /** Hátranézés mértéke 0…1 (a menedzser simítja; íven történik). */
  readonly lookBack01: number;
}

export const NO_CAMERA_INPUT: CameraInput = { lookBack01: 0 };

/** A csővezeték kimenete: a hívó által újrahasznált póz-objektum. */
export interface CameraPose {
  position: MutableVec3;
  orientation: MutableQuat;
  fovDeg: number;
  nearM: number;
  farM: number;
  /** Render-réteg maszk (W08 4.6), lásd layers.ts. */
  layerMask: number;
}

export function blankCameraPose(): CameraPose {
  return {
    position: blankVec3(),
    orientation: blankQuat(),
    fovDeg: 60,
    nearM: 0.2,
    farM: 5000,
    layerMask: 0,
  };
}

export type CameraRigId = 'chase' | 'cockpit' | 'hood' | 'tcam' | 'free';

/** Tartalék-létra lépcsői (W08 4.3), legjobb felől a végső tartalékig. */
export type FallbackStage = 'full' | 'shortened' | 'raised' | 'nearChase' | 'hood';

export const FALLBACK_STAGES: readonly FallbackStage[] = [
  'full',
  'shortened',
  'raised',
  'nearChase',
  'hood',
];

/**
 * Kameraállvány-felület (W08 4.1). Egyszerre egy állvány aktív; a váltás
 * képkocka-határon, vágással vagy elhalványítással történik — helyzet-
 * interpoláció két állvány között nincs, így a kamera nem haladhat át a
 * karosszérián (DEF-003).
 */
export interface CameraRig {
  readonly id: CameraRigId;
  /** Külső állványra a távolsági invariáns (QG-STAB-03) vonatkozik. */
  readonly external: boolean;
  update(view: CameraView, frameDtSec: number, input: CameraInput, out: CameraPose): void;
  /** Rugó- és állapot-törlés teleportnál / állványváltásnál. */
  reset(view: CameraView): void;
}

/**
 * Tiltott térfogat építése az autó méreteiből: határoló doboz
 * `marginM`-mel (alap 0,3 m) megnövelve (W08 4.3).
 */
export function makeKeepOut(
  carPosition: Vec3,
  carOrientation: Quat,
  halfLengthM: number,
  halfWidthM: number,
  halfHeightM: number,
  marginM = 0.3,
): Obb {
  return {
    center: carPosition,
    orientation: carOrientation,
    halfExtents: {
      x: halfWidthM + marginM,
      y: halfHeightM + marginM,
      z: halfLengthM + marginM,
    },
  };
}
