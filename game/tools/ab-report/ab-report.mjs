#!/usr/bin/env node
// A/B jelentés két bemeneti profilváltozatról (W07 4.7, T-W07-08).
// Használat: node tools/ab-report/ab-report.mjs <A.json> <B.json> [kimenet.md]
// A jelentés táblázatot és görbéket (SVG) ad; állítás csak mért
// mennyiséggel tehető, a küszöböt sértő eltérések kiemelve.
// Megjegyzés: a rámpa/görbe számítás a sim/input képleteinek tükre
// (Node nem futtatja a TS forrást); az egységteszt rögzíti az egyezést
// a specifikáció számaival (0,22 s felfutás, holtzóna, kitevő).

import { readFileSync, writeFileSync } from 'node:fs';

const STEP_DT = 1 / 120;

export function speedRangeFactor(speedKmh, points) {
  if (!points || points.length === 0) return 1;
  if (speedKmh <= points[0].speedKmh) return points[0].range01;
  for (let i = 1; i < points.length; i += 1) {
    const prev = points[i - 1];
    const next = points[i];
    if (speedKmh <= next.speedKmh) {
      const t = (speedKmh - prev.speedKmh) / (next.speedKmh - prev.speedKmh);
      return prev.range01 + (next.range01 - prev.range01) * t;
    }
  }
  return points[points.length - 1].range01;
}

function moveToward(current, target, maxDelta) {
  const delta = target - current;
  if (delta > maxDelta) return current + maxDelta;
  if (delta < -maxDelta) return current - maxDelta;
  return target;
}

/** Billentyű-kormány sorozat szkriptre: held(tick) -> -1/0/1 irány. */
export function simulateKeyboardSteer(profile, held, ticks, speedKmh) {
  const range = profile.speedRangeEnabled
    ? speedRangeFactor(speedKmh, profile.speedRangePoints)
    : 1;
  let steer = 0;
  const series = [];
  for (let tick = 0; tick < ticks; tick += 1) {
    const direction = held(tick);
    const target = direction * range;
    if (target === 0) {
      steer = moveToward(steer, 0, STEP_DT / profile.steerReleaseSec);
    } else if (steer !== 0 && Math.sign(target) !== Math.sign(steer)) {
      const counterRate = 1 / profile.counterSteerToZeroSec;
      const timeToZero = Math.abs(steer) / counterRate;
      if (STEP_DT <= timeToZero) {
        steer = moveToward(steer, 0, counterRate * STEP_DT);
      } else {
        steer = moveToward(0, target, (STEP_DT - timeToZero) / profile.steerAttackSec);
      }
    } else if (Math.abs(target) < Math.abs(steer)) {
      steer = moveToward(steer, target, STEP_DT / profile.steerReleaseSec);
    } else {
      steer = moveToward(steer, target, STEP_DT / profile.steerAttackSec);
    }
    series.push(steer);
  }
  return series;
}

export function deadzoneCurve(value, inner, outer, exponent) {
  const magnitude = Math.abs(value);
  if (magnitude <= inner) return 0;
  const normalized = Math.min(1, (magnitude - inner) / (outer - inner));
  return Math.sign(value) * Math.pow(normalized, exponent);
}

function timeToFractionMs(series, target, fraction) {
  const threshold = Math.abs(target) * fraction;
  for (let i = 0; i < series.length; i += 1) {
    if (Math.abs(series[i]) >= threshold) return (i + 1) * STEP_DT * 1000;
  }
  return Infinity;
}

function probeMetrics(profile) {
  const speedKmh = 120;
  const step = simulateKeyboardSteer(profile, () => 1, 240, speedKmh);
  const target = step[step.length - 1];
  const tapTicks = Math.round(0.08 / STEP_DT);
  const tap = simulateKeyboardSteer(profile, (t) => (t < tapTicks ? 1 : 0), 240, speedKmh);
  const rev = simulateKeyboardSteer(profile, (t) => (t < 120 ? -1 : 1), 360, speedKmh);
  let zeroCrossMs = Infinity;
  for (let i = 120; i < rev.length; i += 1) {
    if (rev[i] >= 0) {
      zeroCrossMs = (i - 120 + 1) * STEP_DT * 1000;
      break;
    }
  }
  return {
    targetSteer: target,
    step63Ms: timeToFractionMs(step, target, 0.63),
    step90Ms: timeToFractionMs(step, target, 0.9),
    tapPeakSteer: Math.max(...tap.map(Math.abs)),
    tapImpulseArea: tap.reduce((sum, v) => sum + v, 0) * STEP_DT,
    revZeroCrossMs: zeroCrossMs,
    series: { step, tap, rev },
  };
}

const THRESHOLDS = [
  // Profil-szintű küszöbök; a yaw-kapuk (W07-G1/G2) járműmodellel mérendők.
  { key: 'step63Ms', label: 'P-STEP kormány 63% (ms)', max: 260 },
  { key: 'tapPeakSteer', label: 'P-TAP80 csúcs-kormány', min: 0.15, max: 0.85 },
  { key: 'revZeroCrossMs', label: 'P-REV nullátmenet (ms)', max: 200 },
];

function svgCurves(seriesA, seriesB, title) {
  const width = 640;
  const height = 160;
  const all = [...seriesA, ...seriesB];
  const maxAbs = Math.max(0.01, ...all.map(Math.abs));
  const points = (series) =>
    series
      .map((v, i) => {
        const x = (i / (series.length - 1)) * (width - 20) + 10;
        const y = height / 2 - (v / maxAbs) * (height / 2 - 10);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  return [
    `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">`,
    `<rect width="${width}" height="${height}" fill="#111"/>`,
    `<line x1="10" y1="${height / 2}" x2="${width - 10}" y2="${height / 2}" stroke="#444"/>`,
    `<polyline fill="none" stroke="#e33" stroke-width="2" points="${points(seriesA)}"/>`,
    `<polyline fill="none" stroke="#3af" stroke-width="2" points="${points(seriesB)}"/>`,
    `<text x="12" y="16" fill="#eee" font-size="12">${title} (piros: A, kék: B)</text>`,
    '</svg>',
  ].join('\n');
}

export function compareProfiles(profileA, profileB, nameA = 'A', nameB = 'B') {
  if (profileA.device !== 'keyboard' || profileB.device !== 'keyboard') {
    throw new Error('ab-report: jelenleg billentyűprofilok összevetése támogatott');
  }
  const a = probeMetrics(profileA);
  const b = probeMetrics(profileB);
  const rows = [
    ['targetSteer', 'Cél-kormány 120 km/h-nál', 3],
    ['step63Ms', 'P-STEP 63% idő (ms)', 1],
    ['step90Ms', 'P-STEP 90% idő (ms)', 1],
    ['tapPeakSteer', 'P-TAP80 csúcs-kormány', 3],
    ['tapImpulseArea', 'P-TAP80 impulzus-terület (s)', 4],
    ['revZeroCrossMs', 'P-REV nullátmenet (ms)', 1],
  ];
  const lines = [
    `# A/B jelentés: ${nameA} vs ${nameB}`,
    '',
    'Profil-szintű mérés 120 km/h-nál, 120 Hz lépéssel. A yaw-alapú',
    'kapuk (QG-HAND-01, W07-G1/G2) a W06 járműmodellel mérendők.',
    '',
    `| Mutató | ${nameA} | ${nameB} | Eltérés |`,
    '|---|---:|---:|---:|',
  ];
  for (const [key, label, digits] of rows) {
    const va = a[key];
    const vb = b[key];
    const diff = va === 0 ? 0 : ((vb - va) / Math.abs(va)) * 100;
    lines.push(
      `| ${label} | ${va.toFixed(digits)} | ${vb.toFixed(digits)} | ${diff >= 0 ? '+' : ''}${diff.toFixed(1)}% |`,
    );
  }
  lines.push('', '## Küszöb-ellenőrzés', '');
  let violations = 0;
  for (const threshold of THRESHOLDS) {
    for (const [name, metrics] of [
      [nameA, a],
      [nameB, b],
    ]) {
      const value = metrics[threshold.key];
      const bad =
        (threshold.min !== undefined && value < threshold.min) ||
        (threshold.max !== undefined && value > threshold.max);
      if (bad) violations += 1;
      lines.push(
        `- ${bad ? 'SÉRTÉS' : 'OK'}: ${name} ${threshold.label} = ${value.toFixed(3)}` +
          ` (keret: ${threshold.min ?? '-inf'}..${threshold.max ?? '+inf'})`,
      );
    }
  }
  lines.push(
    '',
    '## Görbék',
    '',
    svgCurves(a.series.step, b.series.step, 'P-STEP kormány'),
    '',
    svgCurves(a.series.tap, b.series.tap, 'P-TAP80 kormány'),
    '',
    svgCurves(a.series.rev, b.series.rev, 'P-REV kormány'),
    '',
  );
  return { markdown: lines.join('\n'), violations, metricsA: a, metricsB: b };
}

const invokedDirectly =
  process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop());
if (invokedDirectly) {
  const [pathA, pathB, outPath] = process.argv.slice(2);
  if (!pathA || !pathB) {
    console.error('Használat: node tools/ab-report/ab-report.mjs <A.json> <B.json> [kimenet.md]');
    process.exit(2);
  }
  const profileA = JSON.parse(readFileSync(pathA, 'utf8'));
  const profileB = JSON.parse(readFileSync(pathB, 'utf8'));
  const { markdown, violations } = compareProfiles(profileA, profileB, pathA, pathB);
  if (outPath) writeFileSync(outPath, markdown);
  else console.log(markdown);
  console.error(`ab-report: ${violations} küszöb-sértés`);
  process.exit(violations > 0 ? 1 : 0);
}
