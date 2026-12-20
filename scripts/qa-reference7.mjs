#!/usr/bin/env node
// APEX QA harness (reference7): headless KPI + referencia-screenshot, index.html-t NEM módosít.
//
// Mit futtat (alapból mindent, egy desktop oldal újrahasználásával + külön mobil oldal):
//   1) 4 pálya KPI:            miami, singapore, hungaroring, monaco
//   2) 7 referencia jelenet:   chase (camMode 0) + cockpit (camMode 1) screenshot
//      Miami, Singapore, Qiddiya, Suzuka, neon, hó, sivatag
//   3) low + builtin mobil KPI: Android-emuláció, ?quality=low&builtin=1
// Minden esetben: drawCalls / triangles / heap / fps / console error+warning / failed request.
// Kimenet: screenshots/ref7-<scene>-chase.png, ref7-<scene>-cockpit.png,
//          screenshots/reference7-report.json (inkrementálisan írva, összeomláskor is megmarad).
//
// Használat:
//   node scripts/qa-reference7.mjs                 # minden
//   node scripts/qa-reference7.mjs kpi             # csak 4 pálya KPI
//   node scripts/qa-reference7.mjs ref             # csak 7 referencia jelenet
//   node scripts/qa-reference7.mjs mobile          # csak low builtin mobil KPI
//   node scripts/qa-reference7.mjs miami,snow      # miami KPI+ref, snow ref (id/slug szűrő)
//
// Env: QA_QUALITY (desktop, pl. low|medium|high), QA_EXTRA (extra query, pl. "car=formula"),
//      QA_W/QA_H (KPI viewport, alap 640x360), QA_REF_W/QA_REF_H (ref viewport, alap 1280x720),
//      QA_MOBILE_TRACK (alap singapore), QA_MOBILE_W/QA_MOBILE_H/QA_MOBILE_DSF (alap 844x390, dsf 1),
//      QA_FIRST_SETTLE_MS (első GLB-betöltés utáni node-alvás, alap 180000, mint qa-polished80),
//      QA_SETTLE_MS (pályaváltás után, alap 8000), QA_CAM_SETTLE_MS (kameraváltás után, alap 4000),
//      QA_MOBILE_SETTLE_MS (alap 30000), QA_NO_KPI_SHOT=1 (KPI/mobil screenshot kihagyása).
// Exit code: 1, ha bármelyik strukturális ellenőrzés (track/weather/cam/mode/screenshot)
// vagy console error bukik; a részletek a report summary/flags mezőiben vannak.
//
// Track id-k forrása (index.html, grep-pel igazolva):
//   TRACK_DB.tracks: monaco, singapore, hungaroring, suzuka, miami, qiddiya (+ további 22)
//   NEON_CITY.id = "neon-city", DESERT_HIGHWAY.id = "desert-highway", APEX_ALPEN.id = "apex-alpen"
//   trackWeather(): apex-alpen (alpen) -> "snow"; éjszaka time_of_day -> "night"; különben "golden"
// Kamera API (index.html window.__apex): setCam(m) { camMode=m; updateCamera(1); updateHUD(1); }
//   0 = chase (KÖVETŐ), 1 = cockpit, 2 = motorháztető, 3 = T-cam; olvasás: __apex.camMode().
//   (Billentyűvel KeyC léptet (camMode+1)%4, de QA-ban a determinisztikus setCam kell.)
// Pályaváltás újrahasznált oldalon: __apex.selectTrack(id) (weather a trackWeather-re áll vissza)
//   + __apex.startRace({instant:true}) + __apex.skipCountdown().
// Mobil/low/builtin: IS_MOBILE = pointer:coarse + touch + (kis képernyő vagy Android/iOS UA),
//   mobilon cfg.quality kényszerítetten "low"; ?builtin=1 -> cfg.builtinExplicit=true (nincs GLB-gate).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "/home/hatch/workspace/apex-assets/tools/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SHOT = path.join(ROOT, "screenshots");
fs.mkdirSync(SHOT, { recursive: true });
const REPORT_PATH = path.join(SHOT, "reference7-report.json");
const BASE = "file://" + path.join(ROOT, "index.html"); // sandbox Chromium: localhost nem elérhető, file:// kell
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const envInt = (name, dflt) => (process.env[name] ? +process.env[name] : dflt);

// --- Esetdefiníciók (track id-k a fenti kódból igazolva) ---
const KPI_TRACKS = [
  { id: "miami",       weather: "golden" },
  { id: "singapore",   weather: "night" },
  { id: "hungaroring", weather: "golden" },
  { id: "monaco",      weather: "golden" },
];
const REF_SCENES = [
  { scene: "miami",     label: "Miami",     trackId: "miami",          weather: "golden" },
  { scene: "singapore", label: "Singapore", trackId: "singapore",      weather: "night" },
  { scene: "qiddiya",   label: "Qiddiya",   trackId: "qiddiya",        weather: "night" },
  { scene: "suzuka",    label: "Suzuka",    trackId: "suzuka",         weather: "golden" },
  { scene: "neon",      label: "Neon City", trackId: "neon-city",      weather: "night" },
  { scene: "snow",      label: "Hó (APEX Alpenring)", trackId: "apex-alpen", weather: "snow" },
  { scene: "desert",    label: "Sivatag (APEX Sivatagi Hegyi Autópálya)", trackId: "desert-highway", weather: "golden" },
];
const CAMS = [
  { name: "chase",   camMode: 0 },
  { name: "cockpit", camMode: 1 },
];
const MOBILE_TRACK = process.env.QA_MOBILE_TRACK || "singapore"; // éjszakai város = mobil worst-case

const only = (process.argv[2] || "").split(",").filter(Boolean);
const wantSection = (s) => !only.length || only.includes(s);
const kpiCases = KPI_TRACKS.filter((c) => wantSection("kpi") || only.includes(c.id));
const refCases = REF_SCENES.filter((c) => wantSection("ref") || only.includes(c.scene) || only.includes(c.trackId));
const wantMobile = wantSection("mobile");
if (!kpiCases.length && !refCases.length && !wantMobile) {
  console.error("Nincs futtatható eset a szűrőre:", only.join(","));
  process.exit(2);
}

const Q = [process.env.QA_QUALITY ? `quality=${process.env.QA_QUALITY}` : "", process.env.QA_EXTRA || ""]
  .filter(Boolean).join("&");
const urlFor = (trackId, extra = "") =>
  `${BASE}?track=${trackId}&autostart=1${extra ? "&" + extra : ""}${Q ? "&" + Q : ""}`;

const report = {
  startedAt: new Date().toISOString(),
  finishedAt: null,
  config: {
    filter: only, quality: process.env.QA_QUALITY || "(auto)", extraQuery: process.env.QA_EXTRA || null,
    kpiViewport: { w: envInt("QA_W", 640), h: envInt("QA_H", 360) },
    refViewport: { w: envInt("QA_REF_W", 1280), h: envInt("QA_REF_H", 720) },
    mobile: { trackId: MOBILE_TRACK, w: envInt("QA_MOBILE_W", 844), h: envInt("QA_MOBILE_H", 390),
              deviceScaleFactor: envInt("QA_MOBILE_DSF", 1), quality: "low", builtin: true },
    fpsNote: "fpsRendered = renderer.info.render.frame delta / idő (tényleges render); fpsRaf = rAF-szám/idő (low/mobilon frame-cap miatt eltérhet)",
  },
  trackIdsInGame: null,        // __apex.tracks id-listája, futás közben igazolva
  missingTrackIds: null,       // a várt id-k közül hiányzók (üres tömb = mind megvan)
  kpiTracks: [],
  referenceScenes: [],
  mobileLowBuiltin: null,
  summary: null,
};
const EXPECTED_TRACK_IDS = [...new Set([
  ...KPI_TRACKS.map((c) => c.id), ...REF_SCENES.map((c) => c.trackId), MOBILE_TRACK,
])];

function summarize() {
  const rows = [
    ...report.kpiTracks.map((r) => ({ kind: "kpi", id: r.id, flags: r.flags, consoleErrors: r.consoleErrors })),
    ...report.referenceScenes.map((r) => ({ kind: "ref", id: r.scene, flags: r.flags, consoleErrors: r.consoleErrors })),
    ...(report.mobileLowBuiltin
      ? [{ kind: "mobile", id: report.mobileLowBuiltin.id, flags: report.mobileLowBuiltin.flags,
           consoleErrors: report.mobileLowBuiltin.consoleErrors }] : []),
  ];
  const failed = rows.filter((r) =>
    Object.values(r.flags || {}).some((v) => v === false) || r.consoleErrors > 0);
  report.summary = {
    casesRun: rows.length,
    kpiTracks: report.kpiTracks.length,
    referenceScenes: report.referenceScenes.length,
    referenceShots: report.referenceScenes.reduce(
      (n, r) => n + Object.values(r.shots || {}).filter((s) => s.shotBytes > 0).length, 0),
    mobileLowBuiltin: !!report.mobileLowBuiltin,
    consoleErrorsTotal: rows.reduce((n, r) => n + (r.consoleErrors || 0), 0),
    failedCases: failed.map((r) => `${r.kind}:${r.id}`),
    ok: failed.length === 0 && !(report.missingTrackIds || []).length,
  };
  return report.summary;
}
function saveReport() {
  summarize();
  fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 1));
}

// --- Console/failed gyűjtés: oldalanként egy listener-készlet, esetenként bucket ---
function attachCollectors(page) {
  const state = { bucket: null };
  const push = (arr, v) => { if (state.bucket) state.bucket[arr].push(v); };
  page.on("console", (m) => {
    const t = m.text().slice(0, 300);
    if (m.type() === "error") push("errors", t);
    else if (m.type() === "warning") push("warnings", t);
  });
  page.on("pageerror", (e) => push("errors", "PAGEERROR: " + String(e).slice(0, 300)));
  page.on("requestfailed", (r) =>
    push("failed", r.url().split("/").slice(-2).join("/") + " :: " + (r.failure()?.errorText || "")));
  page.on("response", (r) => {
    if (r.status() >= 400) push("failed", r.status() + " " + r.url().split("/").slice(-2).join("/"));
  });
  return state;
}
const newBucket = () => ({ errors: [], warnings: [], failed: [] });
const bucketFields = (b) => ({
  consoleErrors: b.errors.length,
  consoleWarnings: b.warnings.length,
  errorSamples: [...new Set(b.errors)].slice(0, 8),
  warningSamples: [...new Set(b.warnings)].slice(0, 5),
  failedRequests: b.failed.length,
  failedSamples: [...new Set(b.failed)].slice(0, 8),
});

const withTimeout = (p, ms, label) => Promise.race([
  p, sleep(ms).then(() => { throw new Error(`${label} timeout ${ms}ms`); }),
]);

// KPI olvasás a böngészőben: fps (renderelt frame delta + rAF), draw/tri, heap, állapot.
async function readKpi(page) {
  try {
    return await withTimeout(page.evaluate(async () => {
      const a = window.__apex || {};
      const info = a.renderer?.info;
      const frame0 = info?.render?.frame ?? null;
      const t0 = performance.now();
      const raf = await new Promise((res) => {
        let n = 0;
        const tick = () => {
          n++;
          if (performance.now() - t0 < 2000) requestAnimationFrame(tick);
          else res(n);
        };
        requestAnimationFrame(tick);
      });
      const dtS = (performance.now() - t0) / 1000;
      const frame1 = a.renderer?.info?.render?.frame ?? null;
      const safe = (fn) => { try { return fn(); } catch (e) { return "ERR:" + e.message; } };
      const ri = a.renderer?.info;
      return {
        mode: safe(() => a.mode),
        trackId: safe(() => a.track()?.id),
        trackName: safe(() => a.track()?.name),
        weather: safe(() => a.cfg?.weather),
        quality: safe(() => a.cfg?.quality),
        builtinExplicit: safe(() => !!a.cfg?.builtinExplicit),
        isMobile: window.__apexMobile ?? null,
        aiCount: safe(() => a.ais?.length),
        camMode: safe(() => a.camMode?.()),
        playerKmh: safe(() => (a.player ? +a.player.kmh.toFixed(1) : null)),
        fpsRendered: frame0 != null && frame1 != null ? +((frame1 - frame0) / dtS).toFixed(1) : null,
        fpsRaf: +(raf / dtS).toFixed(1),
        drawCalls: ri?.render?.calls ?? null,
        triangles: ri?.render?.triangles ?? null,
        points: ri?.render?.points ?? null,
        lines: ri?.render?.lines ?? null,
        geometries: ri?.memory?.geometries ?? null,
        textures: ri?.memory?.textures ?? null,
        programs: ri?.programs?.length ?? null,
        heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
        heapTotalMB: performance.memory ? +(performance.memory.totalJSHeapSize / 1048576).toFixed(1) : null,
        renderInfo: window.__apexRenderInfo ?? null,
        envBuilt: window.__apexEnvBuilt ?? null,
        envStats: safe(() => (window.__apexEnvStats
          ? { track: window.__apexEnvStats.track ?? null, kind: window.__apexEnvStats.kind ?? null } : null)),
        perf29: safe(() => JSON.parse(JSON.stringify(window.__apexPerf29 ?? null))),
        title: document.title,
        canvas: (() => { const cv = document.querySelector("canvas");
          return cv ? { w: cv.width, h: cv.height } : null; })(),
      };
    }), 90000, "kpi evaluate");
  } catch (e) {
    return { evaluateError: String(e).slice(0, 300) };
  }
}

async function shoot(page, fileName) {
  const shot = path.join(SHOT, fileName);
  try {
    await withTimeout(page.screenshot({ path: shot }), 45000, "screenshot");
    return { screenshot: shot, shotBytes: fs.statSync(shot).size, shotSource: "page", shotError: null };
  } catch (e) {
    // Fallback (qa-polished80 mintájára): egy frame kényszer-render + canvas PNG (DOM HUD nélkül)
    let err = String(e).slice(0, 200);
    try {
      const dataUrl = await withTimeout(page.evaluate(() => {
        const a = window.__apex;
        if (a?.renderer && a?.scene && a?.camera) a.renderer.render(a.scene, a.camera);
        const cv = a?.renderer?.domElement || document.querySelector("canvas");
        return cv ? cv.toDataURL("image/png") : null;
      }), 90000, "canvas fallback");
      if (dataUrl) {
        fs.writeFileSync(shot, Buffer.from(dataUrl.split(",")[1], "base64"));
        return { screenshot: shot, shotBytes: fs.statSync(shot).size,
                 shotSource: "canvas-fallback", shotError: err + " | canvas-fallback ok" };
      }
      err += " | canvas-fallback: nincs dataUrl";
    } catch (e2) {
      err += " | canvas-fallback: " + String(e2).slice(0, 160);
    }
    return { screenshot: shot, shotBytes: null, shotSource: null, shotError: err };
  }
}

// Első betöltés egy oldalon: goto autostarttal, GLB-gate kivárása node-alvással
// (nem terheli CDP-pollinggal a blokkolt main threadet), majd countdown átugrása.
async function firstLoad(page, url, settleMs) {
  let navError = null;
  await Promise.race([
    page.goto(url, { waitUntil: "domcontentloaded", timeout: 0 })
      .catch((e) => { navError = "goto:" + String(e).slice(0, 200); }),
    sleep(30000),
  ]);
  await page.waitForFunction(() => !!window.__apex, { timeout: 180000, polling: 2000 })
    .catch((e) => { navError = (navError ? navError + " | " : "") + "apexWait:" + String(e).slice(0, 160); });
  await sleep(settleMs);
  const modeWait = await page.waitForFunction(
    () => ["race", "countdown"].includes(window.__apex?.mode), { timeout: 120000, polling: 2000 })
    .then(() => "race").catch(() => "timeout-not-race");
  await page.evaluate(() => window.__apex?.skipCountdown?.()).catch(() => {});
  if (modeWait === "race") {
    // A hosszú GLB-várakozás alatt a verseny már elindult: instant újraindítás,
    // hogy a KPI/screenshot determinisztikus rajtállapotból (rajtrács) készüljön,
    // ugyanúgy, mint a pályaváltásos eseteknél. (Csak sikeres betöltés után,
    // különben elfedné a GLB-gate hibáját.)
    await page.evaluate(async () => {
      await window.__apex.startRace({ instant: true });
      window.__apex.skipCountdown();
    }).catch((e) => { navError = (navError ? navError + " | " : "") + "restart:" + String(e).slice(0, 160); });
  }
  await sleep(envInt("QA_SETTLE_MS", 8000));
  return { navError, modeWait };
}

// Pályaváltás már betöltött oldalon (GLB-k maradnak, csak env+race épül újra).
async function switchTrack(page, trackId) {
  await withTimeout(page.evaluate(async (id) => {
    window.__apex.selectTrack(id);            // weather -> trackWeather(def)
    await window.__apex.startRace({ instant: true });
    window.__apex.skipCountdown();
  }, trackId), envInt("QA_SWITCH_TIMEOUT_MS", 300000), "switchTrack " + trackId);
  const modeWait = await page.waitForFunction(
    (id) => window.__apex?.mode === "race" && window.__apex?.track()?.id === id,
    { timeout: 60000, polling: 1000 }, trackId).then(() => "race").catch(() => "timeout-not-race");
  await sleep(envInt("QA_SETTLE_MS", 8000));
  return modeWait;
}

async function setCam(page, camMode) {
  const actual = await withTimeout(page.evaluate((m) => {
    window.__apex.setCam(m);                  // 0 chase, 1 cockpit; updateCamera(1) = azonnali vágás
    return window.__apex.camMode();
  }, camMode), 60000, "setCam " + camMode);
  await sleep(envInt("QA_CAM_SETTLE_MS", 4000)); // néhány renderelt frame az új nézetből (draw/tri + kép)
  return actual;
}

const browser = await puppeteer.launch({
  executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || "/opt/hatch/bin/hatch-chromium-sandbox",
  headless: "new", pipe: true, protocolTimeout: 600000,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader",
         "--enable-unsafe-swiftshader", "--window-size=1280,720", "--mute-audio",
         "--allow-file-access-from-files", "--disable-extensions"],
});

try {
  // ---------- Desktop: 4 pálya KPI + 7 referencia jelenet (egy oldal újrahasználva) ----------
  if (kpiCases.length || refCases.length) {
    const page = await browser.newPage();
    const collectors = attachCollectors(page);
    await page.setViewport({ width: report.config.kpiViewport.w, height: report.config.kpiViewport.h });
    let loadedTrackId = null;

    const ensureTrack = async (trackId) => {
      if (loadedTrackId === null) {
        const r = await firstLoad(page, urlFor(trackId), envInt("QA_FIRST_SETTLE_MS", 180000));
        loadedTrackId = trackId;
        // Track id-k igazolása a játék saját listájából (__apex.tracks = ALL_TRACKS)
        try {
          report.trackIdsInGame = await page.evaluate(() => window.__apex.tracks.map((t) => t.id));
          report.missingTrackIds = EXPECTED_TRACK_IDS.filter((id) => !report.trackIdsInGame.includes(id));
        } catch (e) {
          report.missingTrackIds = EXPECTED_TRACK_IDS.slice();
          r.navError = (r.navError ? r.navError + " | " : "") + "trackIds:" + String(e).slice(0, 160);
        }
        return r;
      }
      if (loadedTrackId === trackId) {
        // Ugyanaz a pálya újra (pl. miami KPI után miami ref): csak rajt-újraindítás,
        // hogy a kamera/pozíció determinisztikus rajtállapotból induljon.
        await withTimeout(page.evaluate(async () => {
          await window.__apex.startRace({ instant: true });
          window.__apex.skipCountdown();
        }), envInt("QA_SWITCH_TIMEOUT_MS", 300000), "restartRace " + trackId);
        await sleep(envInt("QA_SETTLE_MS", 8000));
        return { navError: null, modeWait: "race(restart)" };
      }
      const modeWait = await switchTrack(page, trackId);
      loadedTrackId = trackId;
      return { navError: null, modeWait };
    };

    // 1) 4 pálya KPI
    for (const c of kpiCases) {
      const bucket = newBucket(); collectors.bucket = bucket;
      const t0 = Date.now();
      let nav = { navError: null, modeWait: null };
      try { nav = await ensureTrack(c.id); }
      catch (e) { nav = { navError: String(e).slice(0, 300), modeWait: null }; }
      let camActual = null;
      try { camActual = await setCam(page, 0); } catch (e) { nav.navError = (nav.navError || "") + " setCam:" + String(e).slice(0, 160); }
      const kpi = await readKpi(page);
      const shot = process.env.QA_NO_KPI_SHOT ? null : await shoot(page, `ref7-kpi-${c.id}.png`);
      const row = {
        id: c.id, trackId: c.id, expectedWeather: c.weather, url: urlFor(c.id),
        elapsedMs: Date.now() - t0, navError: nav.navError, modeWait: nav.modeWait,
        ...bucketFields(bucket), ...(shot || {}), kpi,
        flags: {
          trackOk: kpi.trackId === c.id,
          weatherOk: kpi.weather === c.weather,
          camOk: camActual === 0 && kpi.camMode === 0,
          modeOk: kpi.mode === "race",
          shotOk: !shot || shot.shotBytes > 0,
        },
      };
      report.kpiTracks.push(row); saveReport();
      console.log(JSON.stringify({ kind: "kpi", id: row.id, flags: row.flags,
        drawCalls: kpi.drawCalls, triangles: kpi.triangles, heapMB: kpi.heapMB,
        fpsRendered: kpi.fpsRendered, consoleErrors: row.consoleErrors }));
    }

    // 2) 7 referencia jelenet: chase + cockpit screenshot
    if (refCases.length) {
      await page.setViewport({ width: report.config.refViewport.w, height: report.config.refViewport.h });
      await sleep(1000);
    }
    for (const c of refCases) {
      const bucket = newBucket(); collectors.bucket = bucket;
      const t0 = Date.now();
      let nav = { navError: null, modeWait: null };
      try { nav = await ensureTrack(c.trackId); }
      catch (e) { nav = { navError: String(e).slice(0, 300), modeWait: null }; }
      const shots = {};
      for (const cam of CAMS) {
        let camActual = null, camError = null;
        try { camActual = await setCam(page, cam.camMode); }
        catch (e) { camError = String(e).slice(0, 200); }
        const kpi = await readKpi(page);
        const shot = await shoot(page, `ref7-${c.scene}-${cam.name}.png`);
        shots[cam.name] = {
          camModeExpected: cam.camMode, camModeActual: camActual, camError,
          ...shot, kpi,
          flags: {
            trackOk: kpi.trackId === c.trackId,
            weatherOk: kpi.weather === c.weather,
            camOk: camActual === cam.camMode && kpi.camMode === cam.camMode,
            modeOk: kpi.mode === "race",
            shotOk: shot.shotBytes > 0,
          },
        };
        console.log(JSON.stringify({ kind: "ref", scene: c.scene, cam: cam.name,
          file: path.basename(shot.screenshot), shotBytes: shot.shotBytes,
          flags: shots[cam.name].flags, drawCalls: kpi.drawCalls,
          triangles: kpi.triangles, heapMB: kpi.heapMB }));
      }
      const row = {
        scene: c.scene, label: c.label, trackId: c.trackId, expectedWeather: c.weather,
        url: urlFor(c.trackId), elapsedMs: Date.now() - t0,
        navError: nav.navError, modeWait: nav.modeWait,
        ...bucketFields(bucket), shots,
        flags: {
          trackOk: CAMS.every((cam) => shots[cam.name].flags.trackOk),
          weatherOk: CAMS.every((cam) => shots[cam.name].flags.weatherOk),
          camOk: CAMS.every((cam) => shots[cam.name].flags.camOk),
          modeOk: CAMS.every((cam) => shots[cam.name].flags.modeOk),
          shotOk: CAMS.every((cam) => shots[cam.name].flags.shotOk),
        },
      };
      report.referenceScenes.push(row); saveReport();
    }
    collectors.bucket = null;
    await page.close().catch(() => {});
  }

  // ---------- Mobil: low + builtin KPI (külön oldal, Android-emuláció) ----------
  if (wantMobile) {
    const page = await browser.newPage();
    const collectors = attachCollectors(page);
    const bucket = newBucket(); collectors.bucket = bucket;
    await page.setUserAgent(
      "Mozilla/5.0 (Linux; Android 14; SM-S928B) AppleWebKit/537.36 (KHTML, like Gecko) " +
      "Chrome/126.0.0.0 Mobile Safari/537.36");
    await page.setViewport({
      width: report.config.mobile.w, height: report.config.mobile.h,
      deviceScaleFactor: report.config.mobile.deviceScaleFactor,
      isMobile: true, hasTouch: true, isLandscape: true,
    });
    const url = `${BASE}?track=${MOBILE_TRACK}&quality=low&builtin=1&autostart=1` +
      (process.env.QA_EXTRA ? "&" + process.env.QA_EXTRA : "");
    const t0 = Date.now();
    let nav = { navError: null, modeWait: null };
    try { nav = await firstLoad(page, url, envInt("QA_MOBILE_SETTLE_MS", 30000)); }
    catch (e) { nav = { navError: String(e).slice(0, 300), modeWait: null }; }
    if (!report.trackIdsInGame) {
      try {
        report.trackIdsInGame = await page.evaluate(() => window.__apex.tracks.map((t) => t.id));
        report.missingTrackIds = EXPECTED_TRACK_IDS.filter((id) => !report.trackIdsInGame.includes(id));
      } catch { report.missingTrackIds = EXPECTED_TRACK_IDS.slice(); }
    }
    let camActual = null;
    try { camActual = await setCam(page, 0); } catch { /* flags jelzi */ }
    const kpi = await readKpi(page);
    let metrics = null;
    try {
      const m = await page.metrics();
      metrics = { jsHeapUsedMB: +(m.JSHeapUsedSize / 1048576).toFixed(1),
                  jsHeapTotalMB: +(m.JSHeapTotalSize / 1048576).toFixed(1),
                  nodes: m.Nodes, documents: m.Documents };
    } catch { /* performance.memory heap akkor is megvan a kpi-ban */ }
    const shot = process.env.QA_NO_KPI_SHOT ? null : await shoot(page, "ref7-mobile-low-builtin.png");
    report.mobileLowBuiltin = {
      id: "mobile-low-builtin", trackId: MOBILE_TRACK, url,
      elapsedMs: Date.now() - t0, navError: nav.navError, modeWait: nav.modeWait,
      ...bucketFields(bucket), ...(shot || {}), kpi, metrics,
      flags: {
        trackOk: kpi.trackId === MOBILE_TRACK,
        mobileOk: kpi.isMobile === true,
        qualityOk: kpi.quality === "low",
        builtinOk: kpi.builtinExplicit === true,
        camOk: camActual === 0 && kpi.camMode === 0,
        modeOk: kpi.mode === "race",
        shotOk: !shot || shot.shotBytes > 0,
      },
    };
    saveReport();
    console.log(JSON.stringify({ kind: "mobile", id: "mobile-low-builtin",
      flags: report.mobileLowBuiltin.flags, drawCalls: kpi.drawCalls,
      triangles: kpi.triangles, heapMB: kpi.heapMB, fpsRendered: kpi.fpsRendered,
      consoleErrors: report.mobileLowBuiltin.consoleErrors }));
    collectors.bucket = null;
    await page.close().catch(() => {});
  }
} finally {
  await browser.close().catch(() => {});
  report.finishedAt = new Date().toISOString();
  saveReport();
}
console.log("REPORT", REPORT_PATH);
console.log("SUMMARY", JSON.stringify(report.summary));
if (!report.summary?.ok) process.exitCode = 1;
