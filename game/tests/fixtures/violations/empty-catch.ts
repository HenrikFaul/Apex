// Szandekosan hibas minta: ures catch tilos.
export function swallow(): void {
  try {
    JSON.parse('x');
  } catch {}
}
