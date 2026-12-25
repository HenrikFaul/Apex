# 04 — Célarchitektúra

> A teljes rendszer áttekintése; a kötelező döntések a `KOZOS_ALAP.md`-ben, a részletek a sprintfájlokban vannak; ez a dokumentum összeköti őket, új döntést nem hoz.
> Hivatkozás: „W05 4.4" = a `web/W05_…` fájl 4.4 pontja. A legacy bizonyítékok a `901104b` commitra vonatkoznak. **E-nn** = nyitott eltérés (12. fejezet): a név vagy a szám még nem végleges.
> Jelek: `Wnn`/`Unn` = web-/UE5-sprint; `DEF` = auditált hiba (`00_…`); `QG` és `Wnn-Gk`/`Unn-Gk` = minőségi kapu (`02_…`, sprintfájl); `ADR` = architektúra-döntés. Mérőgépek: D-REF asztali, 60 FPS; D-MIN integrált GPU, 30 FPS; M-REF középkategóriás Android, 30 FPS. HLOD = összevont távoli háló.
> Állapot: a `game/` könyvtár ezen az ágon nem létezik; a `main` ágon el nem fogadott váz van (`1337a69`). Minden modul és ADR **terv**.

## 1. Tervezési elvek és a kizárt legacy hibák

| # | Elv | Melyik hibát zárja ki (bizonyíték) | Mi kényszeríti ki |
|---|---|---|---|
| P-01 | Rétegek egyirányú függéssel; nincs globális, bárhonnan írható állapot | DEF-032: [index.html:38572] `let mode="menu",raceGroup=null,player=null,`, [index.html:44666] `window.__apex={renderer:renderer,scene:scene,` | `tools/check-deps`, lint (W01 4.4–4.5) |
| P-02 | A szimuláció fix 120 Hz-es és determinisztikus; a kép csak interpolál | DEF-014, DEF-017: [index.html:44597] `steps<3){_P0S.acc-=_P0S.STEP;steps++;}`, [index.html:39501] `(Math.random()-.5)*.6` | QG-SIM-01, QG-SIM-02 |
| P-03 | Minden ténynek egy forrása van, a többi réteg olvassa (pálya, nedvesség, rajt, köridő) | DEF-045, DEF-008: [index.html:4586] `const wet = weather.wet > 0;`, [index.html:38579] `function _cdArm(){_cdEnd=performance.now()+3600;` | W05 lekérdező, W09 versenybíró, W13 mező |
| P-04 | A tartalom offline készül, adatként érkezik; futásidőben nincs geometriaépítés, összevonás, javítgatás | DEF-002, DEF-006, DEF-007: [index.html:43306] `(IS_MOBILE?12000:45000)));`, [index.html:8594] `épület-az-úton guard` | `assets:build`, zóna-validátor, QG-LOAD-02 |
| P-05 | Hiba nem rejthető el: eredménytípus, hibakód, hibaképernyő; néma tartalék nincs | DEF-034: [index.html:5108] `try{applyQuality();}catch(e){}` | lint, W02 4.7, W17 4.8 |
| P-06 | Az anyag teljes, validált leírásból készül; a HDR jelenetpufferben nincs nem véges képpont | DEF-046: [index.html:36905] `const physDefaults={clearcoat:0,`, [index.html:36918] `phys.copy(m);` | QG-STAB-04 (W03 4.10), W11 4.5, W12 4.5 |
| P-07 | A kamera soha nincs geometriában; a belső tér valódi geometria | DEF-001, DEF-003: [index.html:41544] `Math.max(_camAllowed,3.4)`, [index.html:40411] `cockpit = e > 0.65; helmetCabin = e < 0.85;` | QG-STAB-03 (W08 4.4) |
| P-08 | Hibás funkciót javítunk, nem kikapcsolunk; egyetlen futásidejű szabályozó van: a render-skála | DEF-005, DEF-031: [index.html:5969] `SwiftShader/ANGLE alatt elveszik -> fekete jelenet` | W12 4.8–4.9 |
| P-09 | A konfiguráció típusos, rétegzett, kiírható; legfeljebb 10 lejáró flag | DEF-033: [index.html:4901] `brakeBias:56,assist:_P0DRIVE?2:1,glb:null` | W02 4.6 |
| P-10 | Csak a futó buildből, célhardveren mért eredmény bizonyíték; a kapu tud bukni | DEF-035, DEF-037: [scripts/qa-reference7.mjs:313] `"--use-angle=swiftshader"` | `gate`, `selftest:gates` (W01 4.8–4.9) |

**A P-06 háttere.** A kép közepét kitakaró fekete téglalapot egy definiálatlan anyagmező (`anisotropyRotation`) NaN képpontja okozta, amelyet a bloom szétkent (`00_AUDIT_KODMINOSEG.md` 4.1). A védelem négy rétege: (1) teljes anyagséma egyetlen gyártófüggvénnyel (W11, W14); (2) paraméter-őr feltöltés előtt (W03); (3) képpont-őr a HDR pufferen, az utófeldolgozás **előtt**, küszöb 0 (W03); (4) bemenet-védelem minden szomszédos vagy előző képpontot olvasó lépésben (W12). Ha a (4) dolgozik, az a QG-STAB-04 bukása.

## 2. Web: rétegek, határok, könyvtártérkép

### 2.1. Engedélyezett importirányok (W01 4.5; `→` = importálhatja)

```
game → core, sim, render, assets, audio, ui, debug
render, audio, ui, debug → core, assets; sim: csak típus és pillanatkép olvasása (E-12)
assets → core
sim → core
core → (semmi a projekten belül)
```

- A `sim` és a `core` nem lát megjelenítést (`three`), DOM-ot, fali órát és `Math.random`-ot; ezért fut fej nélkül, Node-ban.
- Visszafelé nincs hívás: a felület szándéka **parancsként**, a `core` parancssorán át jut a szimulációba (pl. boxstratégia, W17 4.3).
- Körkörös import és a táblán kívüli irány hiba; a tábla a `tools/check-deps` adata.

### 2.2. Modultérkép (`game/src/`)

| Modul | Felelősség | Létrehozza (bővíti) |
|---|---|---|
| `core/` | ciklus egész akkumulátorral, szimulációs óra és ütemező, állapotgép, eseménybusz, parancssor, konfiguráció, PRNG, hash, `Vec3`/`Quat`, `Result`, napló, telemetria, `DisposableScope` | W01 váz, **W02** |
| `sim/track/` | `TrackQuery`: vetítés, felület, falsöprés, kapuk; sütött mintasor | **W05** (W13, W16) |
| `sim/vehicle/`, `sim/tire/` | merev test, felfüggesztés, hajtás, fék, aero, ütközés; gumimodell | **W06** (W10: hő, kopás, üzemanyag, sérülés szorzókkal) |
| `sim/input/`, `sim/assist/` | eszközprofilok; ABS, TC, ESC, kormánysegéd, automata váltó | **W07** |
| `sim/race/`, `sim/ai/` | versenybíró; parancsot adó AI-vezető | **W09** (W10: box, DRS/ERS, taktika, stratégia) |
| `sim/weather/` | időjárás-forgatókönyv, vízfilm-mező | **W13** |
| `sim/replay/` | állapot-sorosítás, bemeneti napló, ellenőrzőpontok | **W20** |
| `render/` mag | renderer-burok, `RenderCaps`, képkocka-gráf, célpuffer-készlet, állapot-őr, `RenderWorld` | **W03** |
| `render/camera/` | állványok, söprés, tartalék-lépcsők, invariáns-őr | **W08** |
| `render/lighting/`, `materials/`, `passes/` | IBL, kaszkádok, szondák, helyi fények; mesteranyagok; lépések | **W11** (W12, W13) |
| `render/postfx/`, `atmosphere/`, `quality/` | élsimítás, takarás, tükröződés, bloom; köd; profilok, dinamikus felbontás | **W12** |
| `render/weather/`, `particles/` | nedvesség-textúra, eső, permet, füst | **W13** |
| `render/vehicle/`, `garage/` | LOD-választó, belső tér, tükrök, fényezés, sérülés; garázs-jelenet | **W14** |
| `render/environment/`, `streaming/` | általános környezet-betöltő; szektor-streaming | **W15**; **W16** |
| `assets/` | manifest, betöltő, dekódoló munkások, Cache Storage, fogantyúk, könyvelés | **W04** (W19) |
| `ui/store`, `hud`, `menu`, `i18n`, `layout` | jelzés-tároló, HUD, képernyők, szótárak, elrendezés | **W17** |
| `audio/` | buszok, limiter, forráskezelő, hangrendszerek | **W18** |
| `game/` | kompozíciós gyökér; `input-devices/` (W07), `garage/` (W14), `replay/`, `photo/`, `save/` (W20) | W02 (bekötés) |
| `debug/` | overlay, `stats.json`, fekete-kép detektor, NaN-őr, rétegek | **W03** (W05, W06, W08, W09, W19) |
| `sw/` | szolgáltatásmunkás | W19 minimál, **W20** (E-12) |

Többi könyvtár: `data/` (6. fejezet), `schemas/` (W04-től), `assets-src/` forrás-leírók (W04), `public/assets/` hash-elt binárisok (W04), `tools/` (7. fejezet), `tests/{unit,sim,e2e,visual,perf}` + `tests/fixtures/violations` (W01), `tests/audio` (W18), `evidence/` (W01), `docs/adr/` (W01), `docs/release/` (W20), `android/` (W19).

### 2.3. Egység- és tengelyszerződés (W04 4.2, W06 4.1)

Jobbsodrású, **Y felfelé**, 1 egység = 1 m; a jármű előre a helyi **−Z**, jobbra **+X**; forgáspont a talajszinten, a tengelytáv felezőpontjában. A szimuláció SI-ben számol, a mértékegység a névben van (`speedMps`, `massKg`). Kerék-sorrend: bal első, jobb első, bal hátsó, jobb hátsó.

## 3. Egy képkocka útja

Sorrend: W02 4.1; keretek: W19 4.4. A CPU- és a GPU-munka **átfedve** fut: nem adódnak össze, külön férnek a képkocka-célba (16,7 / 33,3 ms).

| # | Lépés | Hol | Keret D-REF / D-MIN / M-REF | Szabály |
|---|---|---|---|---|
| 1 | Bemenet: nyers minták tick-bélyegzése, él-megőrzéssel | `game/input-devices` | a szimuláció keretében | két képkocka közti lenyomás–felengedés sem veszhet el (W07 4.2) |
| 2 | `loop.advance(frameDt)`: 0–16 fix lépés, 1/120 s | `core` + `sim` | ≤ 2,0 / 3,0 / 5,0 ms (2 / 4 / 4 lépés; E-23) | a plafon fölött **naplózott időadósság**, nem lassítás |
| 3 | Pillanatkép zárása: előző ← aktuális | `core` | — | két előre foglalt puffer; allokáció 0 |
| 4 | Interpoláció `alpha`-val, kamera, láthatóság, LOD, parancslista | `render` | ≤ 3,0 / 5,0 / 3,5 ms | extrapoláció tilos; „ugrás" jelzőnél nincs interpoláció |
| 5 | HUD: 15 Hz-es adatkötés, gyors elemek 30 Hz (E-22) | `ui` | ≤ 0,3 / 0,5 / 0,8 ms | DOM-írás csak változáskor |
| 6 | Hang: legfeljebb 60 Hz, csak rámpával | `audio` | ≤ 0,3 / 0,4 / 0,6 ms | esemény 20–40 ms előretartással |
| — | Tartalék → **főszál összesen** | — | 0,4 / 1,1 / 0,1 → **≤ 6,0 / 10,0 / 10,0 ms** | |
| 7 | GPU: a W12 4.1 lépései | `render/passes`, `postfx` | **≤ 13,4 / 22 / 22 ms** | a HUD külön DOM-réteg, natív felbontáson |

**Egy szimulációs lépés belseje:** a tickre szóló parancsok → rendszerek rögzített sorrendben (a lista adat, teszt védi; konkrét tartalma: E-19) → ütemező → események kiürítése. A játékos és az AI útja azonos: `DriverCommand` → segédek → `VehicleCommand` → jármű (tíz belső lépése: W06 4.3).

**GPU-sorrend (W12 4.1):** árnyék → előmenet → átlátszatlan jelenet → égbolt → takarás → tükröződés → átlátszó felületek és részecskék → köd → élsimítás → bloom → mozgáselmosás, mélységélesség → tónusleképezés → élesítés. Lépés nem olvashatja a saját célpufferét; ezt a gráf validálja.

**Időzítés:** 100 ms-os akadás = 12 lépés, még nincs időveszteség (QG-SIM-02). Billentyű-éltől az első szimulációs válaszig ≤ 1 lépés + 1 képkocka (QG-HAND-04).

## 4. Állapotgép

```mermaid
stateDiagram-v2
  [*] --> Boot
  Boot --> Menu: BOOT_COMPLETE
  Menu --> Loading: SELECT_RACE
  Loading --> Grid: LOAD_COMPLETE
  Loading --> Menu: LOAD_FAILED, CANCEL_LOAD
  Grid --> Countdown: GRID_READY
  Countdown --> Racing: LIGHTS_OUT
  Racing --> Pit: ENTER_PIT
  Pit --> Racing: EXIT_PIT
  Racing --> Finished: RACE_FINISHED
  Finished --> Results: SHOW_RESULTS
  Results --> Loading: REMATCH
```

Az ábrán nem szereplő átmenetek: `PAUSE`/`RESUME` a `Grid`, `Countdown`, `Racing` fölött (a `Paused` megjegyzi a visszatérési állapotot); `ENTER_REPLAY`, `ENTER_PHOTO` / `EXIT_…` a `Paused`, `Finished`, `Results` alól (tartalom: W20); `BACK_TO_MENU` bárhonnan; `FATAL_ERROR` bárhonnan hibaállapotba. A kontextusvesztés szintén esemény (`RENDER_SUSPENDED`, `RENDER_RESUMED`, W03 4.3 — E-14).

| Alkalmazás-állapot (W02 4.4) | Versenybíró-fázis (W09 4.1) | Ki lépteti tovább |
|---|---|---|
| `Grid` | `Grid` | az összes autó nyugalomban **és** `RENDER_READY` |
| `Countdown` | `Lights`: 1,0 s nyugalom, öt lámpa 1,0 másodpercenként, seedelt 0,8–2,2 s tartás | **kizárólag** a versenybíró: `LIGHTS_OUT`, ekkor lesz `driveEnabled = true` |
| `Racing` (`Pit`) | `Green`, majd `Checkered` | a versenybíró: `RACE_FINISHED` az utolsó besorolt autó után |
| `Finished` → `Results` | `Finished` | az eredmény befagyott; a felület csak megjeleníti |

Szabályok: átmenet csak lépéshatáron; az érvénytelen átmenet típusos hiba, az állapot marad; minden állapot **erőforrás-hatókört** kap, amely kilépéskor lezárul; a `Loading` minden belépéskor új generációszámot kap, az elavult aszinkron eredmény eldobandó. A garázs a `Menu` jelenete, ugyanazzal a megjelenítővel (W14 4.11).

## 5. Betöltési folyamat a menütől a rajtig

| # | Lépés | Tulajdonos | Idő / korlát | Hibaág |
|---|---|---|---|---|
| 1 | Indítás: konfiguráció feloldása, `RenderCaps`, `core` köteg (≤ 3 / ≤ 2 MB) → `BOOT_COMPLETE` | W02, W03, W04 | QG-LOAD-01: hideg ≤ 4,0 s, meleg ≤ 1,5 s | hibaképernyő képesség-jelentéssel |
| 2 | Menü: a kiválasztott pálya és autó induló készlete a háttérben előtöltődik | W04 4.7 | 50 Mbit/s-on 20 MB ≈ 3,2 s | a hiba a menüben látszik |
| 3 | „Verseny" → `SELECT_RACE` → `Loading`, új generáció | W02 | a QG-LOAD-02 órája indul | ismeretlen azonosító: a menüben marad |
| 4 | Letöltés: legfeljebb 6 párhuzamos; alap csomag + az első szektorok; méret-ellenőrzés | W04 4.9, W16 4.4 | induló készlet: E-07 | `NETWORK` kétszer újra, 404 soha; `LOAD_FAILED` |
| 5 | Dekódolás munkásban (4 / mobilon 2 szál), GPU-feltöltés ≤ 4 ms / képkocka | W04 | nincs 100 ms-nál hosszabb főszál-blokk | `DECODE`, `BUDGET_EXCEEDED` |
| 6 | Előmelegítés: minden anyag lefordul, két rejtett képkocka → `RENDER_READY` | W03 4.7 | kalibrációs jeleneten ≤ 500 ms (D-REF) | hibaállapot |
| 7 | `LOAD_COMPLETE` → `Grid`: autók a rajthelyre, nyugalomba | W09 4.2 | QG-LOAD-02 vége az első rácsképkocka: hideg ≤ 6,0 s, meleg ≤ 2,5 s | elavult generáció: eldobva |
| 8 | `GRID_READY` → `Countdown` → `LIGHTS_OUT` | W09 | QG-LOAD-03: ± 50 ms, közben p95 ≤ 20 ms | korai rajt: büntetés, nem leállás |
| 9 | Verseny közben: szektor-streaming, csak megjelenítési tartalom | W16 4.6 | feltöltés ≤ 2 ms (M-REF ≤ 3 ms) / képkocka | késéskor az összevont háló marad, `streamingLate` nő |

A folyamatjelző a valós bájtokból számol (letöltés 70%, dekódolás és feltöltés 30%); a 4–6. lépés megszakítható (`CANCEL_LOAD`). A szimuláció minden adata az alap csomagban van, ezért a streaming a determinizmust nem érinti.

## 6. Adatfájlok és sémák indexe

Az útvonalak a `game/` alatt értendők, a sémák a `schemas/` alatt (fájlnevük nincs rögzítve, E-20). A manifest és a pályaadat `schemaVersion` mezőt hordoz; minden adatot a CI validál.

| Útvonal | Tartalom | Létrehozza (bővíti) | Fogyasztók |
|---|---|---|---|
| `data/tracks/<azonosító>/track.json` (E-01) | pálya-séma v1: `centerline`, `surfaces`, `kerbs`, `boundaries`, `runoff`, `pitLane`, `grid`, `timing`, `racingLine`, `cameras`, `occupancy`, `crossings` | W05 (W10: DRS-zónák verzióemeléssel; W13: nedvesség-cellaadat) | fizika, AI, bíró, kamera, geometria-építő, **U03** |
| `data/tracks/_candidates/` | karanténos legacy-jelöltek | W05 | W16 |
| `data/tracks/<pálya>/environment.json` (E-02) | elhelyezések, fények, szondák, szektor-láthatóság, HLOD-hivatkozás | W15 (W16) | zóna-validátor, `render/environment` |
| `data/tracks/<pálya>/look.json` | arculat: világítási és köd-preset, expozíció, korlátozott LUT, táblák, forgatókönyvek | W16 | `render` |
| `data/tracks/<pálya>/meta.json` | név hu/en, hossz, minitérkép, forgatókönyvek | W16 | `ui`, mentés |
| `data/surfaces.json` | felületenként száraz/nedves tapadás, gördülés, durvaság, anyag | W05 (W13) | W06, W11, W18 |
| `data/cars/<azonosító>.json` | `VehicleParams`, SI | W06 | W07, W09, W14, **U02** |
| `data/tires/<keverék>.json` | gumiparaméterek, hő, kopás | W06 (W10, W13) | W09, W17, **U02** |
| `data/vehicles/` (E-04) | vizuális járműadat; fájlnév nincs | W14 | `render/vehicle`, garázs |
| `data/input-profiles/<eszköz>.json` | profilgörbék, holtzónák, ráták | W07 | `sim/input`, W17 |
| `data/cameras/` | állvány-beállítások | W08 | `render/camera` |
| `data/race/rules.json` | szabálycsomagok, büntetések, küszöbök | W09 (W10) | `sim/race`, W17 |
| `data/ai/` | vezetői és nehézségi paraméterek | W09 (W10) | `sim/ai` |
| `data/graphics/profiles.json` | `ultra`, `high`, `medium`, `low`, `mobile` | W12 (W19 hangolja) | `render/quality`, W17 |
| `data/graphics/` egyéb | világítási presetek, fény- és anyagadat | W11 | `render` |
| `data/weather/<név>.json` | eső-, szél-, hőmérséklet-kulcspontok (E-11) | W13 | `sim/weather`, W10, W17 |
| `data/ui/`, `data/audio/` | szótárak, tervezési jelölők; hanggörbék, keverés | W17; W18 | `ui`; `audio` |
| `data/perf/budgets.json` | egyetlen küszöbforrás | W19 | harness, CI, `gate` |
| `data/ids/ids.lock.json`, `data/ids/aliases.json` | kiadott stabil azonosítók, álnevek | W20 | mentés, CI |
| `data/licenses.json` | licenc-nyilvántartás bizonyítékkal | W01 séma, W04 | `validate:manifest`, stáblista |
| `assets-src/<fajta>/<azonosító>/asset.json` (E-05) | forrás-leíró: költségkeret, LOD, textúrák, csomópontok | W04 (W11, W14, W15, W16, W18) | `assets:build` |
| asset-manifest, `assets.lock.json` (E-20) | fájlok, sha256, GPU-becslés, kötegek; zárolt letöltési címek | W01 v0, W04 v1 | betöltő, CI, W20 `sw` |
| `tools/gates.json` | kapunkénti lépéssor | W01 | `gate` |

**Kimenetek:** `dist/build.json` (W01), `config.resolved.json` (W02), `stats.json` (W03), `race-log.json` (W09), `evidence/<sprint>/<kapu>/result.json` (W01), `evidence/perf-history/history.jsonl` (W19), `release.json` (W20). **Pályaazonosítók:** `apex-oval` (kontroll, W05; a W05 mérőpályája azonosító nélkül), `harbor-night` (W15), `coast-golden`, `figure-eight`, `desert-night` (W16). **Autók:** `apx-gt3`, `apx-formula`, `apx-hyper` (W14).

## 7. Parancsok és eszközök indexe

### 7.1. npm-szkriptek (a `game/` könyvtárban)

| Parancs | Mit csinál | Sprint |
|---|---|---|
| `npm ci` · `npm run dev` · `npm run build` | telepítés zárolásból · fejlesztői szerver · éles build azonosítóval | W01 |
| `npm run typecheck` · `npm run lint` | `tsc --noEmit` · ESLint, Prettier, függőségi határok | W01 |
| `npm test` · `npm run test:sim` | egységtesztek lefedettséggel · fej nélküli szcenáriók (`-- maneuvers` W06, `-- probes` W07) | W01 |
| `npm run e2e` · `npm run perf` | böngészős füstteszt · teljesítmény-harness (váz; tartalom: W19) | W01 |
| `npm run validate:manifest` | manifest és licenc | W01 |
| `npm run gate -- <kapu-azonosító> [--profile <jel>] [--scenario <azonosító>] [--sprint <Wnn>]` | kapufuttató; `-- all --sprint W01` egy sprint összes kapuja (E-16) | W01 |
| `npm run selftest:gates` | a kapuk önpróbája hibás mintákkal | W01 |
| `npm run assets:build [-- --only <azonosító>]` · `npm run assets:pull` · `npm run assets:license-report` | offline eszközlánc · zárolt letöltés · kreditlista | W04 |
| `npm run track:import-legacy` · `npm run track:build -- <azonosító>` · `npm run track:validate -- <azonosító>` (E-03) | karanténos import · pályageometria · zóna- és sémavalidálás | W05 |
| `npm run materials:validate` | anyagparaméter-szabályok | W11 |
| `npm run vehicles:validate` | jármű-szerződés, LOD, költségkeret | W14 |

### 7.2. `game/tools/`

`gates.json`, `check-deps`, `check-legacy-untouched`, `legacy-baseline/` (W01) · `assets/` (W04) · `track/` (W05) · `ab-report/` (W07) · `speed-profile/` (W09) · `materials/` (W11) · `visual-metrics/` (W12) · `vehicle-validate/` (W14) · `env-export/`, `track-card/` (W15) · `hlod-build/` (W16) · `audio-build/` (W18) · `perf/`, `offline-pack` (W19) · `release/` (W20). CI: `.github/workflows/game-ci.yml` a repó gyökerében (W01 4.10).

### 7.3. `ue5/Tools/`

| Eszköz | Mit csinál | Sprint |
|---|---|---|
| `Gates/Run-Gate.ps1 -Gate <azonosító>`, `Gates/Get-ApexEnvironment.ps1` | kapufuttató naplóelemzéssel; környezet-rögzítés | U01 |
| `lint/uht_lint.py`; `create_boot_map.py`, `validate_content.py` | reflexió-ellenőrző (Linux, CI); szerkesztő-szkriptek | U01 |
| `vehicle/params_to_chaos.py`, `vehicle/make_mule.py` | közös járműadat → Chaos; tesztautó-generátor | U02 |
| `track/` alatt: `track_to_ue.py <azonosító>`, `validate_track.py`, `track_mesh.py`, `build_track.py`, `make_seed_track.py` | közös pályaadat → UE; validátor; háló; szintépítő; mag | U03 |
| `vehicle/envelope_from_summaries.py` | mért teljesítmény-burok az AI-nak | U03 |
| `perf/` alatt: `levels_build.py`, `frametime.py`, `imgcheck.py` | grafikai szintek; képkockaidő- és képelemző | U04 |
| `content/` alatt: `make_surface_textures.py`, `material_lint.py`, `texel_density.py` | textúra-generátor; anyag- és sűrűség-ellenőrző | U04 |
| `content/` alatt: `check_asset_register.py`, `check_dressing.py`, `audio_analyze.py` | licenc, berendezési terv, hang | U05 |
| `check_import_manifest.py`, `import_vehicle.py`, `import_kit.py`, `import_audio.py`, `dress_track.py`, `make_track_card.py` | importmanifeszt, import, berendezés, pályakártya | U05 |
| `perf/watch.py`, `content/texture_budget.py`, `content/check_critical_layer.py`, `release/anonymize.py`; `Run-Matrix.ps1`, `matrix_report.py`, `configure_streaming.py`, `release_config_build.py`, `check_cook_closure.py`, `Verify-ApexPackage.ps1`, `Set-ApexActiveBuild.ps1`, `Use-ApexProfile.ps1`, `Collect-ApexCrash.ps1`, `release_protocol.py` | regresszió-figyelő, mátrix, streaming, csomag-ellenőrzés, jelöltváltás, összeomlás-gyűjtés, jegyzőkönyv | U06 |

Alkönyvtár nélküli eszköz helyét a sprintfájl sem adja meg. CI: `.github/workflows/ue5-core.yml` (U01) — az `ApexCore` CMake-kel, Linuxon.

## 8. UE5-sáv és a közös adatszerződés

### 8.1. Modulok és munkamegosztás

```
ApexCore (motorfüggetlen C++) ← ApexMotorsport ← ApexMotorsportEditor;   ApexTests: mindet láthatja, nem kiadási build
```

| Modul | Tartalom sprintenként |
|---|---|
| `ApexCore` | váz, mértékegység-segédek (U01); bemenet-formáló, kiértékelő, telemetria-puffer (U02); pálya-matematika, kapu-érzékelés, versenybíró, AI (U03); `ApexWetness`, permet-modell, `StepDynRes` (U04); HUD-pillanatkép, formázók, keverési mag, box- és hurok-állapotgép, mentés (U05); szintválasztó, kiadási logika (U06) |
| `ApexMotorsport` | vékony illesztők: Chaos-jármű, Enhanced Input, telemetria-komponens, játékmód, AI-vezérlő, UMG, MetaSounds |
| `ApexMotorsportEditor` | importálók, validátorok, parancssori feladatok |

**Miért így:** a fejlesztő ügynök Linuxon nem fordít motort. Az `ApexCore` logikáját a CI bizonyítja; a Chaost, a képet és a hangot a tulaj Windows + RTX gépén, csomagolt buildben a `Run-Gate.ps1` méri (`ue5/Evidence/<sprint>/<kapu>/`). Bizonyíték nélkül **NOT RUN**. Az UE fizikai lépése a javaslat szerint szintén 1/120 s (ADR-U02), de bitazonosság nem garantált, ezért a determinizmus-kapu ott tűréses (U02-G8).

### 8.2. Szintek és adatok

Szintek: `L_Boot` (U01), `L_Dev_Proving` (U02), `L_ApexOval`, `L_Dev_RaceLab` (U03), `L_Dev_WetNightLab` (U04), `L_HarborNight`, `L_CoastGolden`, `L_FigureEight`, `L_DesertNight`, `L_Menu` (U05). Szintet és bináris assetet idempotens szerkesztő-szkript készít.

| `ue5/Data/` alatt | Sprint |
|---|---|
| `Vehicles/<azonosító>.chaos.json`, `Vehicles/seed/<azonosító>.json`, `Input/bindings.json`, `Gates/handling.json` | U02 |
| `Tracks/<azonosító>.ue.json`, `Tracks/seed/<azonosító>/track.json`, `Tracks/dev/dev-racelab/track.json`, `Race/rules.json`, `Race/ai_drivers.json`, `Vehicles/<azonosító>.envelope.json`, `Gates/race.json` | U03 |
| `Graphics/` alatt: `levels.json`, `cvar_map.json`, `materials.json`, `materials/<név>.graph.json`, `wetness.json`, `wetness/<szint>.json` (pályánként U05), `particles.json`, `lab_cameras.json`, `capture_meta.schema.json`; `Tracks/dev/dev-wetnight-lab/track.json`; `Gates/visual.json`, `Gates/perf.json` | U04 |
| `Tracks/<azonosító>.content.json`, `Tracks/kits/<készlet>.import.json`, `Race/pit.json`, `Gates/content.json`; `Vehicles/` alatt: `<azonosító>.import.json`, `<azonosító>.camera.json`, `cockpit.json`; `UI/` alatt: `hud_layout.json`, `hud_fields.json`, `strings.hu.json`, `strings.en.json`; `Audio/` alatt: `<készlet>.import.json`, `<azonosító>.engine.json`, `mix.json` | U05 |
| `Release/cook_list.json`, `Release/streaming.json`, `Release/twin_diff_allow.json`, `Gates/perf_budgets.json` (ettől a `perf.json` generált) | U06 |

Nyilvántartás: `ue5/Docs/ASSET_REGISTER.csv` (U01), `ue5/Docs/LICENSES.csv` (U05). A `ue5/Tracks/*_spline.json` az ADR-U04 javaslata szerint kivezetendő.

### 8.3. A két sáv közös szerződése

| | Pályaadat (W05 ↔ U03) | Járműadat (W06 ↔ U02) |
|---|---|---|
| Egyetlen forrás | `game/data/tracks/<azonosító>/track.json` | `game/data/cars/<azonosító>.json`, `game/data/tires/<keverék>.json` |
| Átváltás | `track_to_ue.py` → `.ue.json` | `params_to_chaos.py` → `.chaos.json` |
| Amíg a forrás hiányzik | `seed/` magfájl ugyanabban a sémában; a közös fájl megjelenésekor törlendő | ugyanez |
| Tengely, egység | `X = −100·z`, `Y = 100·x`, `Z = 100·y`; kézfelcserélés, ezért **szög nem másolható**, csak keretvektorból számolható | SI → cm, a Chaos mezői szerint; a mértékegységet kalibrációs mérés igazolja (K-1…K-5) |
| Mi közös valójában | az adat **és** a validálási szabály (V-01…V-13 = W05) | a **célsáv** (W06 4.9) és a manőver, nem a paraméterérték: a Chaos-hangolás a `tuned` blokkban él |

Szabályok: az UE sáv a `game/**` fájljait csak olvassa; az átváltott fájl hordozza a forrás sha256-át; ismeretlen sémaverzió megállítja a pálya-átváltót, ezért **a pályaséma minden verzióemelése (W10, W13) az U03 átváltóját is érinti**; eltérésnél egyik sáv sem javít csendben. Felület-azonosítók: E-10.

## 9. ADR-nyilvántartás

**Állapot: minden ADR NYITOTT**; döntésfájl még nincs, csak a sablon: `game/docs/adr/0000-template.md` (W01). A „javasolt" oszlop a sprintfájl javaslata, nem döntés.

| ADR | Tárgy | Sprint | Változatok | Javasolt | Döntési feltétel |
|---|---|---|---|---|---|
| 001 | Megjelenítési út (`0001-render-path.md`) | W03 | A: WebGPU-renderer WebGL2-háttérrel · B: klasszikus WebGL2 | A, ha átmegy | minden kötelező tétel D-REF és M-REF gépen; p95 legfeljebb 10%-kal rosszabb a B-nél |
| 002 | Fizikai motor | W06 | saját modell · külső motor | saját | külső csak, ha a W06-G1…G5 saját megoldással nem teljesül |
| 003, 010 | fenntartott | — | — | — | — |
| 004 | Binárisok tárolása | W04 | tartalom-címzett objektumtár · Git LFS | objektumtár | költség, tárhely; LFS esetén is marad a zárolási fájl |
| 005 | Tónusleképezés (`0005-tonemap.md`) | W11 | filmes · semleges · telítettség-őrző görbe | nincs | mérési képek a kalibrációs jeleneten és három célkép-helyzetben |
| 006 | Éjszakai helyi fények (`0006-night-lights.md`) | W11 | A: fürtözött · B: fénytérkép + legfeljebb 8 dinamikus fény | nincs | 64 lámpás mérőjelenet, D-REF p95; M-REF-en a B egyszerűsítve |
| 007 | Térfogati köd | W12 | kúp-geometria · valódi térfogati | kúpos | térfogati csak, ha a mért költsége belefér |
| 008 | Autók beszerzése (`0008-vehicle-sourcing.md`) | W14 | A: megbízás · B: vásárolt · C: saját · D: szabad licenc | autónként | webes terjesztést engedő jog, költség; a tulaj dönt |
| 009 | Mip-streaming | W16 | fokozatos mip-betöltés · külön mip-streaming | nincs | mérés (E-17) |
| 011 | Motorhang | W18 | rétegzett hurkok · szemcsés szintézis | hurkok | szemcsés csak mért minőségi indokkal, kereten belül |
| 012 | A szimuláció helye | W19 | főszál · munkás (legfeljebb +1 lépés késleltetés) | főszál | munkás, ha D-MIN/M-REF p95 túllépi a keretet, vagy van kihagyott lépés |
| 013 | Android-héj | W19 | A: megbízható webes tevékenység · B: WebView-héj | A | azonos build mindkét héjban, öt mobil cella; B, ha a telepítéstől offline kell |
| 014 | Visszajátszás hatálya | W20 | azonos eszköz, motor és build · megosztható | azonos | megosztás csak saját matematikai függvényekkel, külön döntéssel |
| U01 | UE-binárisok tárolása | U01 | Git LFS · alternatíva | nincs | keret és költség az U04–U05 tartalma **előtt** |
| U02 | Fizikai időlépés | U02 | A: rögzített aszinkron 1/120 s · B: részlépés · C: rögzített FPS | A | U02-G8; tartalék B, HOLD-dal |
| U03 | Tesztautó | U02 | generált modell · motor-sablon | generált | átvételi ellenőrzés (M-REST, M-ROLL) |
| U04 | Pályaadat forrása; régi spline-fájlok | U03 | A: közös · B: spline-fájlok · C: kézi; T1: törlés · T2: karantén | A + T1 | a tulaj jóváhagyása; addig T2 |
| U05 | Kapu-érzékelés | U03 | A: szakasz-metszés fizikai lépésben · B: képkockánként · C: átfedés-doboz | A | U03-G4 (≤ 1 ms) |
| U06 | Lumen-mód szintenként | U04 | A: szoftveres · B: hardveres · C: vegyes | C | a `high` szint mérése: GPU-többlet ≤ 1,2 ms, teljesülő U04-G6 **és** a tulaj által megnevezett előny |
| U07 | Élsimítás, dinamikus felbontás | U04 | A: rögzített skála · B: beépített szabályozó · C: saját · D: gyártói | B | stabil skála-idősor; különben C, majd A |
| U08 | Autók, készletek beszerzése | U05 | A–D, mint a 008 | autó: A; készlet: B | a tulaj döntése az első import **előtt** |
| U09 | Motorhang | U05 | A: rétegzett minták · B: szemcsés · C: szintézis | A | U05-G6; tartalék B |
| U10 | World Partition és HLOD pályánként | U06 | A: egészében betöltve · B: látványréteg streamelve, HLOD · C: minden streamelve | A | B csak, ha az A memória- vagy töltési keretet sért **és** a B minden próbája PASS |
| U11 | Összeomlás-jelentés, kiadási csatorna | U06 | A: helyi · B: saját kiszolgáló · C: külső; K1: jelöltkönyvtár · K2: áruház · K3: verziókezelő | A + K1 | legfeljebb öt ismert tesztelőig; fölötte új ADR-verzió |

## 10. Sprint-függőségek, kritikus út, párhuzamosság

Folytonos nyíl: `KOZOS_ALAP.md` 9. Szaggatott: a sprintfájl többlet-előfeltétele (E-09) vagy a két sáv adatkapcsolata. A más élen át teljesülő függést az ábra kihagyja; a W19 és a W20 minden korábbi webes sprintre épül.

```mermaid
flowchart LR
  W01 --> W02 & W04
  W02 --> W03 & W05
  W03 --> W08 & W11 & W17
  W04 --> W05 & W11
  W05 --> W06 --> W07 & W08 & W13
  W07 --> W09
  W08 --> W14
  W09 --> W10 & W18
  W10 --> W17
  W11 --> W12 & W14
  W12 --> W13 --> W15 --> W16
  W14 & W16 & W17 & W18 --> W19 --> W20
  W03 -.-> W09
  W07 -.-> W08
  W10 -.-> W13 & W14
  W12 -.-> W14
  W14 -.-> W15
  U01 --> U02 --> U03 --> U04 --> U05 --> U06
  W06 -.-> U02
  W05 -.-> U03
  W16 -.-> U05
```

**Kritikus út** (sprintszámban):

- `KOZOS_ALAP` szerint 10 sprint, két azonos hosszú ágon: W01 → W02 → W03 → W11 → W12 → W13 → W15 → W16 → W19 → W20, és W01 → W02 (vagy W04) → W05 → W06 → W07 → W09 → W10 → W17 → W19 → W20.
- A sprintfájlok többletfeltételeivel **12 sprint**: a második ág W10-ig, majd **W13** → W15 → W16 → W19 → W20. A különbséget a W10 → W13 él adja; a W14 sérülés-vizuáljának W10-függése (W10 → W14 → W15) önmagában is ennyi.
- UE-sáv: 6 sprint egymás után; a webtől csak adatban függ, magfájllal is halad.

**Mi végezhető párhuzamosan** (azonos sorban, ha a belépési kapuk zöldek):

| Után | Egyszerre indítható |
|---|---|
| — | W01 · U01 |
| W01 | W02 · W04 (a betöltő bekötése a W02–W03 után) |
| W02, W04 | W03 · W05 |
| W03, W05 | W06 · W11 |
| W06, W11 | W07 · W08 (hangolás a W07 után) · W12 |
| W07, W08, W12 | W09 · W14 (sérülés-vizuál a W10 után) |
| W09 | W10 · W18 |
| W10 | W13 · W17 (a futó W14, W18 mellett) |
| W13, W14 | W15, majd sorban W16, W19, W20 |
| U-sáv | az U03 CI-feladatai az U02 gépi bizonyítéka nélkül is |

Szűk keresztmetszet: a D-REF, M-REF és RTX kapuk a tulaj gépén futnak.

## 11. Kiterjesztési pontok: új tartalom kódmódosítás nélkül

Feltétel: az azonosító **adat**, nem típus. Amíg több típusvázlat zárt felsorolást használ (E-13), az új azonosító a kódot is érinti.

| | Új autó (meglévő osztályban) | Új pálya | Új időjárás |
|---|---|---|---|
| 1. Forrás | `assets-src/…/asset.json` + modell a csomópont-szerződéssel (W04 4.4, W14 4.4) | arculat-leírás, saját nyomvonal (W16 4.11 1–2.) | — |
| 2. Adat | `data/cars/<azonosító>.json`, meglévő `data/tires/`, fényezések | `track.json`, `environment.json`, `look.json`, `meta.json` | `data/weather/<név>.json` |
| 3. Jog | `data/licenses.json` bejegyzés | ugyanaz; valódi név és vonal tilos | — |
| 4. Build | `npm run assets:build -- --only <azonosító>` | `npm run track:build -- <azonosító>`, `tools/env-export`, `tools/hlod-build` | — |
| 5. Ellenőrzés | `npm run vehicles:validate`, `npm run test:sim -- maneuvers` a W06 4.9 célsávjaira | `npm run track:validate -- <azonosító>` (E-03), QG-AI-01 a pályán, kamera-invariáns | séma; nedves szcenáriók (QG-HAND-02 nedves, QG-SIM-01) |
| 6. Elfogadás | QG-VIS-01 jármű és nézet, QG-PERF-02 | pályakártya két változatban, a tulaj pontoz | láthatósági próba (W13 4.8), legrosszabb eset |
| 7. Bekötés | `ids.lock.json` | `meta.json`, `ids.lock.json` | felsorolás a `look.json` és a `meta.json` listájában |
| **Kód kell hozzá, ha** | új osztály (célsáv, szabály, HUD-elem) vagy új rendszer | új pályaelem-fajta a sémában (verzióemelés + U03) | új csapadékfajta (a hó nincs a W13 hatókörében) |

**UE5-megfelelők.** Autó: `.chaos.json` az átváltóból, `.import.json`, `.camera.json`, `.engine.json`, `DA_Vehicle_<azonosító>`, mért `.envelope.json` (az AI-kapuhoz kell), átvétel az U05 4.6 szerint. Pálya: `track_to_ue.py` → `validate_track.py` → `track_mesh.py` → `build_track.py`, majd `.content.json`, vízmező és `dress_track.py`. Időjárás: vízállapot-preset (U04 4.7; fájlja megnevezetlen) és vízmező (`Graphics/wetness/<szint>.json`); futam közben nem változik (U05).

**Próbakő:** ha új tartalomhoz a `game/src/**` változik, az hiányzó sémamező vagy megsértett réteghatár: hibajegy, nem kivétel (W15 6.).

## 12. Nyitott eltérések a sprintfájlok között

Ahol a `KOZOS_ALAP.md` rendelkezik, az az irányadó; a többiről dönteni kell.

| Jel | Eltérés |
|---|---|
| E-01 | pályafájl: `data/tracks/<id>.json` (KOZOS_ALAP 3.1) ↔ `data/tracks/<azonosító>/track.json` (W05, U03) |
| E-02 | környezet-fájl: `env.json` (W05 4.6) ↔ `environment.json` (W15 4.5) |
| E-03 | pályavalidátor: `track:validate` (W05) ↔ `tracks:validate` (W15, W16 kapuk) |
| E-04 | járműadat: `data/cars/` (KOZOS_ALAP, W06, U02) ↔ `data/vehicles/` (W14); viszonyuk leíratlan |
| E-05 | `assets-src/<fajta>/`, `car`, `track-piece`, `prop`… fajtákkal (W04) ↔ `assets-src/vehicles`, `env-kit`, `tracks` (W14, W15) |
| E-06 | hős-autó: ≤ 64 / ≤ 16 MB, textúra 2048 (ultra 4096) / 1024 (W04, W19) ↔ ≤ 96 MB, 4096 / 2048 (W14); LOD1 anyaghely ≤ 8 ↔ ≤ 6; mezőny összesen ≤ 42 / ≤ 12 MB (W19) ↔ ≤ 400 / ≤ 120 MB (W14) |
| E-07 | induló készlet: ≤ 20 / ≤ 8 MB (W04) ↔ alap + első két szektor ≤ 25 / ≤ 12 MB (W16) |
| E-08 | környezet GPU-kerete: ≤ 300 / ≤ 100 MB (W04, W19) ↔ ≤ 700 / ≤ 250 MB (W15, W16) |
| E-09 | többlet-előfeltételek: W04 (bekötéshez W02, W03), W08 (hangoláshoz W07), W09 (rajthoz W03), W13 (W10, W05), W14 (W12; sérülés-vizuálhoz W10), W15 (W14, W08), W16 (W04), W18 (W04) |
| E-10 | felület: `surfaceId: number` + `wetness` 0–1 (W05) ↔ `SurfaceMaterialId` + `waterDepthMm` (W13) ↔ szöveges, a nedvességet is hordozó azonosító: `dry_asphalt`, `wet_asphalt` (U02), `standing_water`, `wet_kerb` (U04) |
| E-11 | időjárás-nevek: hat, azonosító nélküli forgatókönyv (W13) ↔ `dry`, `rain`, `storm` (W19) ↔ `dry`, `damp`, `rain_medium`, `rain_heavy` (U04); az U06 csak a W19 hármasát felelteti meg az U04-nek |
| E-12 | a `render` a `sim`-ből csak típust és pillanatképet olvashat (W01) ↔ a W08 kamerája hívja a pálya-lekérdezést; a `src/sw/` hiányzik az importtáblából |
| E-13 | zárt azonosító-felsorolás: `VehicleVisualSpec.id` (W14), `LightingPreset.id` (W11), `CompoundParams.id` (W10) ↔ a 11. fejezet célja |
| E-14 | `RENDER_SUSPENDED`, `RENDER_RESUMED` (W03) nincs a W02 átmenet-táblájában |
| E-15 | pályakártya: `docs/track-cards/` (W15, W16) ↔ a többi dokumentum `game/docs/` alatt |
| E-16 | a W15 `gate … --track harbor-night` kapcsolója nincs a W01 felületén |
| E-17 | az ADR-009 nincs a W16 leadandói között; az UE-s ADR-ek könyvtára nincs megadva |
| E-18 | sebességprofil: a `track.json` `racingLine` blokkjában (W05) ↔ a W09 v1 kimenete megnevezetlen ↔ az UE-ban nem adat, hanem számított (U03) |
| E-19 | a rendszerek lépési sorrendje „rögzített lista" (W02), de egyik sprint sem írja le |
| E-20 | az `assets.manifest.json` név csak a KOZOS_ALAP-ban szerepel; az `assets.lock.json` helye és a séma-fájlnevek hiányoznak |
| E-21 | build-azonosító: 7 jegyű SHA + dátum (W01) ↔ 12 jegyű + UTC dátum (U01) |
| E-22 | HUD-ütem: 10–20 Hz (KOZOS_ALAP 3.1) ↔ a gyors elemek 30 Hz-en (W17 4.1–4.2) |
| E-23 | egy szimulációs lépés 20 autóval, D-REF: ≤ 1,3 ms (W09 4.7) ↔ ≤ 1,0 ms (W19 4.4) |
