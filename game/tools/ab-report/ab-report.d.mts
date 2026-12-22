/** Típusdeklaráció az ab-report.mjs eszközhöz (teszt-importhoz). */
export function speedRangeFactor(
  speedKmh: number,
  points: readonly { speedKmh: number; range01: number }[],
): number;
export function simulateKeyboardSteer(
  profile: Record<string, unknown>,
  held: (tick: number) => number,
  ticks: number,
  speedKmh: number,
): number[];
export function deadzoneCurve(
  value: number,
  inner: number,
  outer: number,
  exponent: number,
): number;
export function compareProfiles(
  profileA: Record<string, unknown>,
  profileB: Record<string, unknown>,
  nameA?: string,
  nameB?: string,
): {
  markdown: string;
  violations: number;
  metricsA: Record<string, unknown>;
  metricsB: Record<string, unknown>;
};
