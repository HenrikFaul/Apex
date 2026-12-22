/**
 * NaN-őr (W03 4.10): megjelenítés előtt a kamera és az objektumok
 * transzformációi végességre ellenőrizve. Nem véges érték fejlesztői és
 * tesztbuildben kivétel az entitás azonosítójával; éles buildben a hívó
 * kihagyja a képkockát és egyszer naplóz (a döntés a hívóé, itt csak a
 * felismerés van).
 */

import { ApexError, ErrorCode } from '../core/result';
import type { Quat, Vec3 } from '../core/math';

export function isFiniteVec3(v: Vec3): boolean {
  return Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z);
}

export function isFiniteQuat(q: Quat): boolean {
  return (
    Number.isFinite(q.x) && Number.isFinite(q.y) && Number.isFinite(q.z) && Number.isFinite(q.w)
  );
}

/** 4×4-es mátrix 16 eleme (oszlopfolytonos, mint a three.js Matrix4.elements). */
export function isFiniteMatrix4(elements: ArrayLike<number>): boolean {
  if (elements.length !== 16) return false;
  for (let i = 0; i < 16; i += 1) {
    if (!Number.isFinite(elements[i])) return false;
  }
  return true;
}

export function assertFiniteTransform(entityId: string, position: Vec3, rotation: Quat): void {
  if (!isFiniteVec3(position) || !isFiniteQuat(rotation)) {
    throw new ApexError({
      code: ErrorCode.Internal,
      category: 'internal',
      message: `NaN-őr: nem véges transzformáció (${entityId}).`,
      context: {
        entityId,
        position: `${position.x},${position.y},${position.z}`,
        rotation: `${rotation.x},${rotation.y},${rotation.z},${rotation.w}`,
      },
    });
  }
}
