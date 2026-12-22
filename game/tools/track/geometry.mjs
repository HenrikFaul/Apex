// Palyageometria-segedfuggvenyek az offline eszkozokhoz (W05 sav B).
// Konvenciok (src/sim/track/types.ts szerint): Y felfele, lateralM pozitiv =
// bal oldal, bankDeg pozitiv = bal oldal magasabb, celvonal s=0, s a haladas
// iranyaban no. A bal iranyvektor az (tx,tz) erintobol: (tz,-tx).
// Gorbulet elojel: pozitiv = bal kanyar. Meresi modszer (dokumentalt, mert a
// szamok modszerfuggok): 2 m-es ivhossz-mintak, irany +-4 m-es hurbol,
// kappa = -d(phi)/ds; Rmin = 1/max|kappa|; gorbulet-ugras = max|dkappa|
// ket szomszedos 2 m-es minta kozott.

export const THRESHOLDS = {
  minRadiusM: 12,
  widthMinM: 8,
  widthMaxM: 20,
  maxGradePct: 12,
  // Kuszob a W05 4.3 "gorbulet ugrasa" pontjahoz (a specifikacio nem ad
  // szamot): 2 m alatt legfeljebb 0,02 /m gorbuletvaltozas (pl. egyenesbol
  // R50-be 2 m alatt mar bukik; valodi klotoid-atmenet ennel joval enyhebb).
  maxCurvatureJumpPer2M: 0.02,
  parallelExtraM: 4,
  parallelArcExclusionM: 60,
  lengthDeviationMaxPct: 2,
};

const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const round = (v, d = 3) => {
  const f = 10 ** d;
  return Math.round(v * f) / f;
};

/** Centripetal Catmull-Rom zart hurok suru mintazasa, attributumokkal. */
export function sampleCenterline(controlPoints, perSegment = 64) {
  const n = controlPoints.length;
  const vec = (p) => [p.x, p.z, p.y ?? 0, p.widthLeftM, p.widthRightM, p.bankDeg ?? 0];
  const dist = (a, b) => Math.max(Math.hypot(a.x - b.x, a.z - b.z), 1e-9);
  const out = [];
  for (let i = 0; i < n; i++) {
    const p0 = controlPoints[(i - 1 + n) % n];
    const p1 = controlPoints[i];
    const p2 = controlPoints[(i + 1) % n];
    const p3 = controlPoints[(i + 2) % n];
    const t0 = 0;
    const t1 = t0 + Math.sqrt(dist(p0, p1));
    const t2 = t1 + Math.sqrt(dist(p1, p2));
    const t3 = t2 + Math.sqrt(dist(p2, p3));
    const v0 = vec(p0);
    const v1 = vec(p1);
    const v2 = vec(p2);
    const v3 = vec(p3);
    const lerp = (a, b, ta, tb, t) => {
      if (tb - ta < 1e-12) return a;
      const f = (t - ta) / (tb - ta);
      return a.map((av, k) => av + (b[k] - av) * f);
    };
    for (let j = 0; j < perSegment; j++) {
      const t = t1 + ((t2 - t1) * j) / perSegment;
      const a1 = lerp(v0, v1, t0, t1, t);
      const a2 = lerp(v1, v2, t1, t2, t);
      const a3 = lerp(v2, v3, t2, t3, t);
      const b1 = lerp(a1, a2, t0, t2, t);
      const b2 = lerp(a2, a3, t1, t3, t);
      const c = lerp(b1, b2, t1, t2, t);
      out.push({
        x: c[0],
        z: c[1],
        y: c[2],
        widthLeftM: c[3],
        widthRightM: c[4],
        bankDeg: c[5],
      });
    }
  }
  return out;
}

/** Ivhossz-egyenletes ujramintazas; visszaad {samples, lengthM}. */
export function resampleUniform(dense, stepM) {
  const cum = [0];
  for (let i = 0; i < dense.length; i++) {
    const a = dense[i];
    const b = dense[(i + 1) % dense.length];
    cum.push(cum[i] + Math.hypot(b.x - a.x, b.z - a.z, b.y - a.y));
  }
  const lengthM = cum[cum.length - 1];
  const count = Math.max(8, Math.floor(lengthM / stepM));
  const samples = [];
  let j = 0;
  for (let k = 0; k < count; k++) {
    const target = (k * lengthM) / count;
    while (j < dense.length - 1 && cum[j + 1] < target) j++;
    const a = dense[j % dense.length];
    const b = dense[(j + 1) % dense.length];
    const seg = cum[j + 1] - cum[j];
    const f = seg > 0 ? (target - cum[j]) / seg : 0;
    const mix = (u, v) => u + (v - u) * f;
    samples.push({
      sM: target,
      x: mix(a.x, b.x),
      z: mix(a.z, b.z),
      y: mix(a.y, b.y),
      widthLeftM: mix(a.widthLeftM, b.widthLeftM),
      widthRightM: mix(a.widthRightM, b.widthRightM),
      bankDeg: mix(a.bankDeg, b.bankDeg),
    });
  }
  const step = lengthM / count;
  for (let i = 0; i < count; i++) {
    const a = samples[(i - 2 + count) % count];
    const b = samples[(i + 2) % count];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz) || 1;
    samples[i].tx = dx / len;
    samples[i].tz = dz / len;
    samples[i].headingRad = Math.atan2(dz, dx);
    samples[i].gradePct = ((b.y - a.y) / (4 * step)) * 100;
  }
  for (let i = 0; i < count; i++) {
    const next = samples[(i + 1) % count];
    samples[i].curvaturePerM = -wrapAngle(next.headingRad - samples[i].headingRad) / step;
  }
  return { samples, lengthM, stepM: step };
}

function segmentsIntersect(a, b, c, d) {
  const cross = (o, p, q) => (p.x - o.x) * (q.z - o.z) - (p.z - o.z) * (q.x - o.x);
  const d1 = cross(c, d, a);
  const d2 = cross(c, d, b);
  const d3 = cross(a, b, c);
  const d4 = cross(a, b, d);
  return d1 > 0 !== d2 > 0 && d3 > 0 !== d4 > 0;
}

/** Onmetszesek 10 m-es szakaszokkal; visszaad [{sAM, sBM, x, z}]. */
export function selfIntersections(samples, lengthM) {
  const stride = Math.max(1, Math.round(10 / (lengthM / samples.length)));
  const pts = samples.filter((_, i) => i % stride === 0);
  const n = pts.length;
  const found = [];
  for (let i = 0; i < n; i++) {
    for (let k = i + 2; k < n; k++) {
      if (i === 0 && k === n - 1) continue;
      const a = pts[i];
      const b = pts[(i + 1) % n];
      const c = pts[k];
      const d = pts[(k + 1) % n];
      if (Math.abs(a.x - c.x) > 30 || Math.abs(a.z - c.z) > 30) continue;
      if (segmentsIntersect(a, b, c, d)) {
        found.push({ sAM: round(a.sM, 1), sBM: round(c.sM, 1), x: round(a.x, 1), z: round(a.z, 1) });
      }
    }
  }
  return found;
}

/** Legkisebb tavolsag nem-szomszedos szakaszok kozott (iv-tavolsag > kizaras). */
export function minParallelDistance(samples, lengthM, exclusionM) {
  const stride = Math.max(1, Math.round(10 / (lengthM / samples.length)));
  const pts = samples.filter((_, i) => i % stride === 0);
  const n = pts.length;
  let best = Infinity;
  let at = [0, 0];
  for (let i = 0; i < n; i++) {
    for (let k = i + 1; k < n; k++) {
      const arc = Math.min(Math.abs(pts[i].sM - pts[k].sM), lengthM - Math.abs(pts[i].sM - pts[k].sM));
      if (arc <= exclusionM) continue;
      // Csak kozel parhuzamos szakaszok (a specifikacio "parhuzamos
      // szakaszok"-rol beszel); a kanyar onmagahoz kozelitese nem az.
      const cosHeading = Math.abs(pts[i].tx * pts[k].tx + pts[i].tz * pts[k].tz);
      if (cosHeading < 0.7) continue;
      const dx = pts[i].x - pts[k].x;
      const dz = pts[i].z - pts[k].z;
      const d2 = dx * dx + dz * dz;
      if (d2 < best * best) {
        best = Math.sqrt(d2);
        at = [round(pts[i].sM, 1), round(pts[k].sM, 1)];
      }
    }
  }
  return { distanceM: best, atSM: at };
}

/** Teljes geometriai elemzes kontrollpontokbol (2 m-es mintak). */
export function analyzeGeometry(controlPoints) {
  const dense = sampleCenterline(controlPoints, 256);
  const { samples, lengthM, stepM } = resampleUniform(dense, 2);
  let maxKappa = 0;
  let maxJump = 0;
  let maxGrade = 0;
  let headingTotal = 0;
  let widthMin = Infinity;
  let widthMax = 0;
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    const next = samples[(i + 1) % samples.length];
    maxKappa = Math.max(maxKappa, Math.abs(s.curvaturePerM));
    maxJump = Math.max(maxJump, Math.abs(next.curvaturePerM - s.curvaturePerM));
    maxGrade = Math.max(maxGrade, Math.abs(s.gradePct));
    headingTotal += wrapAngle(next.headingRad - s.headingRad);
    const w = s.widthLeftM + s.widthRightM;
    widthMin = Math.min(widthMin, w);
    widthMax = Math.max(widthMax, w);
  }
  const winding = -headingTotal / (2 * Math.PI);
  const parallel = minParallelDistance(samples, lengthM, THRESHOLDS.parallelArcExclusionM);
  return {
    lengthM,
    stepM,
    samples,
    rMinM: maxKappa > 0 ? 1 / maxKappa : Infinity,
    maxCurvaturePerM: maxKappa,
    maxCurvatureJumpPer2M: maxJump,
    maxGradePct: maxGrade,
    winding,
    direction: winding >= 0 ? 'counterclockwise' : 'clockwise',
    selfIntersections: selfIntersections(samples, lengthM),
    minParallelDistanceM: parallel.distanceM,
    minParallelAtSM: parallel.atSM,
    widthMinM: widthMin,
    widthMaxM: widthMax,
  };
}

/** Minta s helyen (linearis interpolacio a 2 m-es mintasoron). */
export function sampleAtS(samples, lengthM, sM) {
  const n = samples.length;
  const s = ((sM % lengthM) + lengthM) % lengthM;
  const pos = (s / lengthM) * n;
  const i = Math.floor(pos) % n;
  const f = pos - Math.floor(pos);
  const a = samples[i];
  const b = samples[(i + 1) % n];
  const mix = (u, v) => u + (v - u) * f;
  const tx = mix(a.tx, b.tx);
  const tz = mix(a.tz, b.tz);
  const len = Math.hypot(tx, tz) || 1;
  return {
    sM: s,
    x: mix(a.x, b.x),
    z: mix(a.z, b.z),
    y: mix(a.y, b.y),
    tx: tx / len,
    tz: tz / len,
    widthLeftM: mix(a.widthLeftM, b.widthLeftM),
    widthRightM: mix(a.widthRightM, b.widthRightM),
    bankDeg: mix(a.bankDeg, b.bankDeg),
    curvaturePerM: mix(a.curvaturePerM, b.curvaturePerM),
  };
}

/** Oldaleltolt pont: lateralM pozitiv = bal. A magassag a dolest koveti. */
export function offsetPoint(sample, lateralM) {
  const lx = sample.tz;
  const lz = -sample.tx;
  const bankRad = (sample.bankDeg * Math.PI) / 180;
  return {
    x: sample.x + lx * lateralM * Math.cos(bankRad),
    y: sample.y + lateralM * Math.sin(bankRad),
    z: sample.z + lz * lateralM * Math.cos(bankRad),
  };
}

export function sInRange(sM, startM, endM, lengthM) {
  const norm = (v) => ((v % lengthM) + lengthM) % lengthM;
  const s = norm(sM);
  const a = norm(startM);
  const b = norm(endM);
  if (a === b) return false;
  return a < b ? s >= a && s < b : s >= a || s < b;
}
