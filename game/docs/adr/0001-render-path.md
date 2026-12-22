# ADR-001 — Render-út: WebGPU-alapú (A) vs klasszikus WebGL2 (B)

- Státusz: **HOLD** — ideiglenes alapértelmezés a B út, amíg a tulaj D-REF/M-REF mérése le nem zárja (W03 T-W03-01 döntési szabálya)
- Dátum: 2026-12-22
- Sprint: W03
- Kapcsolódó: DEF-004, DEF-005, DEF-008, DEF-026, DEF-028, DEF-029; QG-STAB-01, QG-STAB-02, QG-PERF-01, W03-G1…G6

## Kontextus

A legacy megjelenítő hibái (fekete jelenet MSAA+bloom és SSAO
visszacsatolás miatt, kikapcsolt minőségi funkciók szoftveres
megjelenítőn tapasztalt viselkedés alapján, két kontextus, hiányos
kontextusvesztés-kezelés) szerkezetiek. Az új render-rétegnek
mérésen alapuló útválasztás kell, nem szoftveres megjelenítő
furcsaságain alapuló (W03 1. pont).

Jelöltek (three.js 0.188.0, pontos verzióra rögzítve):

- **A út:** WebGPU-alapú renderer node-anyagokkal (`three/webgpu`
  `WebGPURenderer`); WebGPU hiányában ugyanennek a renderernek a
  WebGL2 háttere.
- **B út:** klasszikus WebGL2 renderer (`three` `WebGLRenderer`),
  bevált utófeldolgozó lánccal.

Mérőjelenet: `src/game/adr-bench.ts` (+ `adr-bench-webgpu.ts`),
harness: `harness/w03.html?mode=adr`, futtató: `tools/w03-harness.mjs
--mode adr`. Paraméterek a W03 4.1 szerint: 300 rajzolási hívás
gömbökkel (64×40 szegmens, 4992 tri/db), 10 000 példányosított kocka
egy hívásban, egy irányfény árnyékkal, HDR (HalfFloat) célpuffer
MSAA-mintákkal (B út), ACES tónusleképezés, rögzített kamerapálya
600 képkockán, 1280×720.

## Mérések ebben a környezetben (2026-12-22, CI/VM)

Őszinte korlát: ebben a VM-ben **nincs futtatható headless böngésző
és nincs GPU**. Ellenőrzött kísérletek: a rendszer-Chromium
policy-gated (nem indul headless módban), a Playwright Chromium
letöltése hálózati policy miatt blokkolt, a Dawn (Node WebGPU) nem
talál Vulkan-illesztőt. Ezért GPU-képkockaidő itt **NOT RUN** — és
SwiftShader-adat a W03 4.1 szerint kapura amúgy sem használható,
ott csak az derül ki, elindul-e a jelenet.

Ami mérhető volt (CPU-oldali accounting, `node tools/w03-harness.mjs
--accounting`, bizonyíték: `evidence/W03/W03-G1/result.json`):

| Mérés | A út (`three/webgpu`) | B út (`three`) |
|---|---:|---:|
| Import idő Node-ban | 142,3 ms | 66,8 ms |
| Exportált API-felület | 637 export | 443 export |
| Bundle-méret (build fájl) | three.webgpu.js 1 437 729 B (+ three.core.js 1 500 994 B) | three.module.js 675 006 B |
| WebGPURenderer elérhető | igen | nem |
| WebGLRenderer elérhető | nem (saját WebGL2 háttér van) | igen |

Mérőjelenet számvitele (GPU nélkül, jelenetgráfból számolva):
**1 617 602 háromszög** (300×4992 + 10 000×12 + talaj), **302
rajzolási hívás**, 10 000 példányosított elem. CPU frame-prep proxy
(kameramozgás + `updateMatrixWorld`, 600 képkocka): p50 **0,026 ms**,
p95 **0,081 ms** — ez nem GPU-idő, csak a jelenetgráf-frissítés
költsége.

## Elfogadási lista (W03 4.1, 13 tétel)

Minden tétel mindkét úton mérendő D-REF, D-MIN és M-REF gépen.
Állapot 2026-12-22-én: **minden tétel NOT RUN** (tulaj gépe), kivéve
ahol a kód/infrastruktúra kész és egysegteszt fedi:

| # | Követelmény | Típus | Állapot |
|---|---|---|---|
| 1 | HDR célpuffer + helyes tónusleképezés | kötelező | kód kész (B: HalfFloat + ACES; A: renderer ACES), mérés NOT RUN |
| 2 | Élsimítás célpufferen bloommal, fekete kép nélkül | kötelező | NOT RUN (bloom W12) |
| 3 | Kaszkádolt árnyék stabilan | kötelező | NOT RUN (W11) |
| 4 | Képalapú megvilágítás előszűrt környezettérképből | kötelező | NOT RUN (W11) |
| 5 | Példányosítás ≥ 10 000 elemmel | kötelező | jelenet kész (10 000), GPU-mérés NOT RUN |
| 6 | KTX2 + meshopt betöltése | kötelező | NOT RUN (W04 pipeline) |
| 7 | Aszinkron shader-fordítás első képkocka előtt | kötelező | kód kész (`compileAsync` + előmelegítés), mérés NOT RUN |
| 8 | Kontextus-/eszközvesztés utáni helyreállás | kötelező | B: kód + egységteszt kész, böngészős 20 ciklus NOT RUN itt |
| 9 | GPU-időmérés pass-onként | kívánatos | képesség-jelentésben szerepel (`gpuTimer`), bekötés W12 |
| 10 | SSR/SSAO megvalósíthatósága W12 számára | kívánatos | NOT RUN |
| 11 | Képkockaidő: D-REF p95 ≤ 16,7 ms, M-REF p95 ≤ 33,3 ms | kötelező | NOT RUN (tulaj gépe) |
| 12 | 30 perces futás memória-növekmény nélkül | kötelező | NOT RUN |
| 13 | Böngészőfedés (Chrome/Edge/Firefox/Safari, Android, iOS) | rögzítendő | NOT RUN |

## Döntés

**Ideiglenes alapértelmezés: B út (klasszikus WebGL2).** A döntési
szabály szerint az A út akkor választott, ha minden kötelező tétel
teljesül D-REF és M-REF gépen, a p95 legfeljebb 10%-kal rosszabb a
B útnál, és nincs megkerülhetetlen hibája. Amíg a tulaj nem mért,
a W03-G1 kapu **HOLD**, és a B út az alapértelmezés (T-W03-01).

A renderer-burok (`src/render/renderer.ts`) felülete
képesség-alapú (`RenderCaps`), a sprintek képességet írnak elő, nem
API-nevet — az A út bekötése a hívókat nem érinti. A döntés a W12
elejéig költség nélkül megfordítható, újraértékelés a W12 elején.

## Útmutató a tulajnak (D-REF / M-REF mérés)

```bash
cd game
npm ci
npx playwright-core install chromium   # vagy: APEX_CHROME=/path/to/chrome
npm run build:harness
node tools/w03-harness.mjs --mode adr  # 600 képkocka mindkét úton
node tools/w03-harness.mjs             # funkcionális kapuk + evidence/W03/*/result.json
npm run gate -- QG-STAB-02 --scenario SC-CALIB-FLY
```

Várt kimenet: JSON mindkét útra (`frameMsP50/P95/P99`, backend,
caps, hibalista), mentve `evidence/W03/W03-G1/adr-measurement.json`
fájlba. A számokat ebbe az ADR-be kell beírni a 13 tételes táblába,
majd a döntési szabály alapján státuszt váltani elfogadottra.
Arany-kép generálás és teljesítménymérés: a kalibrációs jelenet a
játékoldalon fut (`npm run dev`), overlay F2-vel; `stats.json` a
harness kimenete. Arany-képek profilonként, GPU- és
illesztőprogram-verzióval tárolandók (W03 4.12).

## Következmények

- Pozitív: a B út ma fut, minden W03 funkcionális elem (burok,
  gráf, detektor, előmelegítés, overlay) erre épül és tesztelt.
- Negatív / költség: az A út előnye (node-anyagok, WebGPU) a
  mérésig kihasználatlan; a bundle-méret és import-idő az A úton
  nagyobb (fenti tábla), ezt a D-REF p95-nek kell ellensúlyoznia.
- Kapuk, amelyeket érint: W03-G1 (HOLD), QG-PERF-01 (NOT RUN),
  W03-G4 (NOT RUN); W11 belépési kapuja az ADR lezárása.

## Bizonyíték

- `evidence/W03/W03-G1/result.json` (accounting számokkal)
- `evidence/W03/*/result.json` (kapunként)
- Parancsok: `node tools/w03-harness.mjs --accounting`,
  `npm test`, `npm run gate`
