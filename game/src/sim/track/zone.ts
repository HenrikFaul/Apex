/**
 * Zona-foglalasi terkep es validator (W05 4.6, T-W05-09).
 * A foglalt zona az uttest + razoko + kifuto + biztonsagi sav unioja.
 * Minden kornyezeti elem alaprajzzal (forgatott teglalap vagy sokszog)
 * es magassaggal rendelkezik; a validator a TELJES nyomvonal minden
 * szakaszahoz mer, nem csak a legkozelebbihez — ez fogja meg a legacy
 * hibat, ahol egy visszakanyarodo szakaszra kerult targy (DEF-002).
 * Sertese build-hiba; futasidoben nincs elhelyezes-javitas.
 */

import { BakedTrack, F } from './bake';
import { sInRange } from './types';
import type { TrackData, Vec3 } from './types';

export interface EnvItem {
  readonly id: string;
  /** Alaprajz csucsai XZ sikban (legalabb 3). */
  readonly footprint: readonly { readonly x: number; readonly z: number }[];
  /** Az elem aljanak magassaga (vilag Y). */
  readonly baseYM: number;
  readonly heightM: number;
  /** Palya fole nyulo elem (hid, kapu): csak igy, proxyval engedelyezett. */
  readonly overTrack?: boolean;
  readonly hasCollisionProxy?: boolean;
}

export interface ZoneViolation {
  readonly rule: 'zone-occupied' | 'zone-overtrack-clearance' | 'zone-overtrack-proxy';
  readonly itemId: string;
  readonly trackId: string;
  readonly sM: number;
  /** Negativ = behatolas melysege a foglalt zonaba, meterben. */
  readonly clearanceM: number;
  readonly message: string;
}

export const MIN_OVER_TRACK_CLEARANCE_M = 6.0;

/** Forgatott teglalap alaprajz segedfuggveny az elhelyezeshez. */
export function rectFootprint(
  centerX: number,
  centerZ: number,
  widthM: number,
  depthM: number,
  rotationDeg: number,
): { x: number; z: number }[] {
  const rad = (rotationDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const hw = widthM / 2;
  const hd = depthM / 2;
  const corners: { x: number; z: number }[] = [];
  for (const [lx, lz] of [
    [-hw, -hd],
    [hw, -hd],
    [hw, hd],
    [-hw, hd],
  ] as const) {
    corners.push({ x: centerX + lx * cos - lz * sin, z: centerZ + lx * sin + lz * cos });
  }
  return corners;
}

/** Foglalt zona oldalkiterjedese egy mintanal: [jobb negativ, bal pozitiv]. */
export function occupiedExtentAt(
  track: TrackData,
  baked: BakedTrack,
  sampleIndex: number,
): { leftM: number; rightM: number } {
  const s = sampleIndex * baked.stepM;
  let left = baked.at(sampleIndex, F.widthLeft);
  let right = baked.at(sampleIndex, F.widthRight);
  for (const kerb of track.kerbs) {
    if (!sInRange(s, kerb.sStartM, kerb.sEndM, baked.lengthM)) continue;
    if (kerb.side === 'left')
      left = Math.max(left, baked.at(sampleIndex, F.widthLeft) + kerb.widthM);
    else right = Math.max(right, baked.at(sampleIndex, F.widthRight) + kerb.widthM);
  }
  for (const runoff of track.runoff) {
    if (!sInRange(s, runoff.sStartM, runoff.sEndM, baked.lengthM)) continue;
    if (runoff.side === 'left') {
      left = Math.max(left, baked.at(sampleIndex, F.widthLeft) + runoff.extentM);
    } else {
      right = Math.max(right, baked.at(sampleIndex, F.widthRight) + runoff.extentM);
    }
  }
  const margin = track.occupancy.safetyMarginM;
  return { leftM: left + margin, rightM: right + margin };
}

/**
 * Foglalt zona 0,5 m-es racsra sutve (ritka halmaz, kodolt cella-kulcs).
 * A validator a hatarcellakon pontos sokszog-metszest hasznal; a racs
 * a hibakereso megjelenites es a gyors eloszures alapja.
 */
export function bakeOccupancyGrid(
  track: TrackData,
  baked: BakedTrack,
  cellM = 0.5,
): ReadonlySet<number> {
  const cells = new Set<number>();
  for (let i = 0; i < baked.count; i++) {
    const extent = occupiedExtentAt(track, baked, i);
    const cx = baked.at(i, F.posX);
    const cz = baked.at(i, F.posZ);
    const lx = baked.at(i, F.leftX);
    const lz = baked.at(i, F.leftZ);
    for (let lateral = -extent.rightM; lateral <= extent.leftM; lateral += cellM) {
      const x = cx + lateral * lx;
      const z = cz + lateral * lz;
      cells.add(cellKey(Math.floor(x / cellM), Math.floor(z / cellM)));
    }
  }
  return cells;
}

export function occupancyCellKey(x: number, z: number, cellM = 0.5): number {
  return cellKey(Math.floor(x / cellM), Math.floor(z / cellM));
}

function cellKey(cx: number, cz: number): number {
  return (cx + 32768) * 131072 + (cz + 32768);
}

interface SlabHit {
  sM: number;
  clearanceM: number;
  trackHeightM: number;
}

/**
 * Egy elem ellenorzese a teljes nyomvonalra. Minden mintanal a foglalt
 * sav egy 1,5 m hosszu, a keretbe forgatott teglalap (slab); az
 * alaprajz-sokszog es a slab metszese SAT-tal dontott.
 */
export function validateEnvItem(
  track: TrackData,
  baked: BakedTrack,
  item: EnvItem,
): ZoneViolation[] {
  const violations: ZoneViolation[] = [];
  let worst: SlabHit | null = null;
  let worstClearance: SlabHit | null = null;
  for (let i = 0; i < baked.count; i++) {
    const hit = slabIntersection(track, baked, i, item);
    if (!hit) continue;
    if (!worst || hit.clearanceM < worst.clearanceM) worst = hit;
    const clearance = item.baseYM - hit.trackHeightM;
    if (!worstClearance || clearance < worstClearance.clearanceM) {
      worstClearance = { sM: hit.sM, clearanceM: clearance, trackHeightM: hit.trackHeightM };
    }
  }
  if (!worst) return violations;
  if (!item.overTrack) {
    violations.push({
      rule: 'zone-occupied',
      itemId: item.id,
      trackId: track.meta.id,
      sM: worst.sM,
      clearanceM: worst.clearanceM,
      message: `A(z) ${item.id} alaprajza foglalt zonat metsz s=${worst.sM.toFixed(0)} m-nel.`,
    });
    return violations;
  }
  if (worstClearance && worstClearance.clearanceM < MIN_OVER_TRACK_CLEARANCE_M) {
    violations.push({
      rule: 'zone-overtrack-clearance',
      itemId: item.id,
      trackId: track.meta.id,
      sM: worstClearance.sM,
      clearanceM: worstClearance.clearanceM - MIN_OVER_TRACK_CLEARANCE_M,
      message: `A(z) ${item.id} szabad magassaga a palya folott kevesebb ${MIN_OVER_TRACK_CLEARANCE_M} m-nel.`,
    });
  }
  if (!item.hasCollisionProxy) {
    violations.push({
      rule: 'zone-overtrack-proxy',
      itemId: item.id,
      trackId: track.meta.id,
      sM: worst.sM,
      clearanceM: worst.clearanceM,
      message: `A(z) ${item.id} overTrack elem utkozesi proxy nelkul.`,
    });
  }
  return violations;
}

export function validateEnvItems(
  track: TrackData,
  baked: BakedTrack,
  items: readonly EnvItem[],
): ZoneViolation[] {
  const violations: ZoneViolation[] = [];
  for (const item of items) violations.push(...validateEnvItem(track, baked, item));
  return violations;
}

function slabIntersection(
  track: TrackData,
  baked: BakedTrack,
  index: number,
  item: EnvItem,
): SlabHit | null {
  const extent = occupiedExtentAt(track, baked, index);
  const cx = baked.at(index, F.posX);
  const cz = baked.at(index, F.posZ);
  const lx = baked.at(index, F.leftX);
  const lz = baked.at(index, F.leftZ);
  const tx = baked.at(index, F.tanX);
  const tz = baked.at(index, F.tanZ);
  const halfSlab = 0.75;
  // Az alaprajz pontjai a minta helyi kereteben: (oldal, hossz).
  let minLateral = Infinity;
  let maxLateral = -Infinity;
  let minAlong = Infinity;
  let maxAlong = -Infinity;
  for (const p of item.footprint) {
    const dx = p.x - cx;
    const dz = p.z - cz;
    const lateral = dx * lx + dz * lz;
    const along = dx * tx + dz * tz;
    minLateral = Math.min(minLateral, lateral);
    maxLateral = Math.max(maxLateral, lateral);
    minAlong = Math.min(minAlong, along);
    maxAlong = Math.max(maxAlong, along);
  }
  if (maxAlong < -halfSlab || minAlong > halfSlab) return null;
  if (maxLateral < -extent.rightM || minLateral > extent.leftM) return null;
  // Pontositas: sokszog-el metszi-e a slab teglalapot, vagy csucs benne van.
  if (!polygonIntersectsSlab(item, cx, cz, lx, lz, tx, tz, extent, halfSlab)) return null;
  const penetration = Math.min(maxLateral + extent.rightM, extent.leftM - minLateral);
  return {
    sM: index * baked.stepM,
    clearanceM: -Math.max(0, penetration),
    trackHeightM: baked.at(index, F.posY),
  };
}

function polygonIntersectsSlab(
  item: EnvItem,
  cx: number,
  cz: number,
  lx: number,
  lz: number,
  tx: number,
  tz: number,
  extent: { leftM: number; rightM: number },
  halfSlab: number,
): boolean {
  const local = item.footprint.map((p) => {
    const dx = p.x - cx;
    const dz = p.z - cz;
    return { lateral: dx * lx + dz * lz, along: dx * tx + dz * tz };
  });
  const inside = (lateral: number, along: number): boolean =>
    lateral >= -extent.rightM && lateral <= extent.leftM && Math.abs(along) <= halfSlab;
  for (const p of local) {
    if (inside(p.lateral, p.along)) return true;
  }
  const corners = [
    { lateral: -extent.rightM, along: -halfSlab },
    { lateral: extent.leftM, along: -halfSlab },
    { lateral: extent.leftM, along: halfSlab },
    { lateral: -extent.rightM, along: halfSlab },
  ];
  for (let i = 0; i < local.length; i++) {
    const a = local[i] as (typeof local)[number];
    const b = local[(i + 1) % local.length] as (typeof local)[number];
    for (let j = 0; j < corners.length; j++) {
      const c = corners[j] as (typeof corners)[number];
      const d = corners[(j + 1) % corners.length] as (typeof corners)[number];
      if (segmentsCross(a, b, c, d)) return true;
    }
  }
  // A slab teljesen az alaprajzon belul (nagy elem fedi a palyat).
  return pointInPolygon(corners[0] as (typeof corners)[number], local);
}

type LocalPoint = { lateral: number; along: number };

function segmentsCross(a: LocalPoint, b: LocalPoint, c: LocalPoint, d: LocalPoint): boolean {
  const o1 = orient(a, b, c);
  const o2 = orient(a, b, d);
  const o3 = orient(c, d, a);
  const o4 = orient(c, d, b);
  return o1 * o2 < 0 && o3 * o4 < 0;
}

function orient(a: LocalPoint, b: LocalPoint, c: LocalPoint): number {
  return (
    (b.lateral - a.lateral) * (c.along - a.along) - (b.along - a.along) * (c.lateral - a.lateral)
  );
}

function pointInPolygon(point: LocalPoint, polygon: readonly LocalPoint[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i] as LocalPoint;
    const b = polygon[j] as LocalPoint;
    const crosses =
      a.along > point.along !== b.along > point.along &&
      point.lateral <
        ((b.lateral - a.lateral) * (point.along - a.along)) / (b.along - a.along) + a.lateral;
    if (crosses) inside = !inside;
  }
  return inside;
}

/** Seged: elem kozeppontjabol es meretebol EnvItem (teszt/eszkoz hasznalatra). */
export function envItemAt(
  id: string,
  center: Vec3,
  widthM: number,
  depthM: number,
  heightM: number,
  rotationDeg = 0,
): EnvItem {
  return {
    id,
    footprint: rectFootprint(center.x, center.z, widthM, depthM, rotationDeg),
    baseYM: center.y,
    heightM,
  };
}
