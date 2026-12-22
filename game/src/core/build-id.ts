/** Beégetett build-azonosító (git SHA + dátum), vite define-ból. */
export const BUILD_ID: string = __BUILD_ID__;

export function isValidBuildId(id: string): boolean {
  return /^[0-9a-f]{7,40}-\d{8}(-dirty)?$/.test(id) || /^nogit-\d{8}$/.test(id);
}
