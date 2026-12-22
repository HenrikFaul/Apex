/**
 * Determinisztikus hash-ek állapot-ellenőrzéshez (QG-SIM-01).
 * FNV-1a 32 bit; számoknál a float64 bitmintáját hasheli, így bitre azonos
 * állapot azonos hash-t ad, eltérő állapot gyakorlatilag mindig eltérőt.
 */

const FNV_OFFSET = 0x811c9dc5;
const FNV_PRIME = 0x01000193;

export function fnv1a32(text: string): number {
  let hash = FNV_OFFSET;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i) & 0xff;
    hash = Math.imul(hash, FNV_PRIME);
    hash ^= (text.charCodeAt(i) >> 8) & 0xff;
    hash = Math.imul(hash, FNV_PRIME);
  }
  return hash >>> 0;
}

const scratch = new DataView(new ArrayBuffer(8));

/** Float64 értékek sorozatának hash-e a nyers bitminta alapján. */
export function hashNumbers(values: readonly number[]): number {
  let hash = FNV_OFFSET;
  for (const value of values) {
    scratch.setFloat64(0, value);
    for (let byte = 0; byte < 8; byte += 1) {
      hash ^= scratch.getUint8(byte);
      hash = Math.imul(hash, FNV_PRIME);
    }
  }
  return hash >>> 0;
}

export function hashToHex(hash: number): string {
  return (hash >>> 0).toString(16).padStart(8, '0');
}
