# Közös alap — kötelező döntések, azonosítók és konvenciók

> Ez a fájl a `plans/` összes dokumentumának közös, **kötelező** alapja. Ha egy sprintfájl és ez a fájl ellentmond egymásnak, ez a fájl az irányadó, és az ellentmondást hibaként kell jelenteni.
> Auditált commit: `901104b`. A részletek: `00_AUDIT_KODMINOSEG.md` (hibák), `02_NULLA_REGRESSZIO_ES_QA_KAPUK.md` (kapuk), `03_UJRAHASZNOSITASI_LELTAR.md` (átvihető elemek), `04_CEL_ARCHITEKTURA.md` (architektúra).

## 1. Keretek

| Döntés | Tartalom |
|---|---|
| Platform | A tulaj 2026-12-23-i döntése: a fejlesztés **Unreal Engine 5.9**-ben folytatódik, a tulaj windowsos gépén, **új könyvtárban és új projektben** (`F:\ApexUnreal`). Vezérlőfájl: `ue5/START/CLAUDE.md`. A 20 web sprint (`web/W01…W20`) érvényes terv marad, de nem ez a soron következő munka. |
| Képi mérce | A tulaj 20 képe: a rajtuk látható **minden** tárgy kidolgozva szerepel a játékban. Átvételi lista: `ue5/START/KEPI_MERCE.md` és `ue5/START/jelenetek/`. |
| Architektúra | **Tiszta újraírás** új könyvtárban. A jelenlegi játék (gyökér `index.html`, `lib/`) befagyasztott referencia: a W20 kiadási sprintig **senki nem módosítja**. Egyetlen kivétel: a DEF-046 egysoros javítása, a tulaj kérésére (`699b8be`); az összevetések alapvonala ez az állapot. |
| Célhardver | Desktop 60 FPS, mobil 30 FPS (profilok a 4. pontban). |
| Sorrend | A web sávban előbb kód és kódminőség, csak utána képernyős és kézi tesztelés (6. pont). Az új Unreal-projektben a kód és a látvány együtt halad (`ue5/START/CLAUDE.md`, „A munka hurokja”). |
| Regresszió | Nulla tolerancia: egy sprint csak akkor zárható, ha minden korábban PASS állapotú kapu újrafuttatva is PASS. |
| Állíthatóság | A tulaj követelménye: bármely szín, beállítás vagy tárgy kódolás nélkül változtatható. Szabályok: `ue5/START/ALLITHATOSAG.md`. |
| Pályák | A 2027-es naptár mind a 24 pályája, 20 további híres pálya és 10 saját tervezésű látványpálya: `ue5/START/PALYAK.md`. |
| Jog | Kiadott buildben csak terjeszthető licencű asset lehet; valódi márka, logó, csapat- és pályanév csak írásos licenccel. Alapértelmezés: fiktív márkák és „ihletett" pályák. |

## 2. Könyvtárszerkezet és határok

```
/                      legacy játék (index.html, lib/) — BEFAGYASZTVA, csak olvasható referencia
game/                  ÚJ web kódbázis (W01 hozza létre)
  src/core/            óra, fix lépésű ciklus, állapotgép, eseménybusz, konfiguráció, PRNG, napló, hibakezelés
  src/sim/             determinisztikus szimuláció: vehicle/, tire/, track/, race/, ai/, input/, assist/, weather/, replay/  (nem importál three.js-t, DOM-ot)
  src/render/          renderer, jelenet, anyagok, fények, utófeldolgozás, ég, időjárás-effektek, kamerák
  src/assets/          manifest, betöltő, cache, workerek
  src/audio/           hangmotor
  src/ui/              hud/, menu/, i18n/
  src/game/            kompozíciós gyökér: állapotok és rendszerek összekötése
  src/debug/           telemetria, overlay-ek, mérőszondák
  data/                tracks/<azonosító>/, cars/ (fizikai osztályok), vehicles/ (konkrét autók), tires/, input-profiles/, ai/, race/, cameras/, graphics/, weather/, perf/ — sémával validált JSON
  public/assets/       bináris assetek a manifest szerint; assets.manifest.json (generált)
  assets-src/          asset-forrásleírók: <fajta>/<azonosító>/asset.json (car, prop, hdri, texture-set, track-piece, env-kit, audio, ui)
  schemas/             JSON-sémák; assets.lock.json a game/ gyökerében
  src/sw/              szolgáltatásmunkás (W20); a játékból semmit nem importál
  tests/unit/  tests/sim/  tests/e2e/  tests/visual/  tests/perf/
  tools/               offline asset-pipeline, pálya-validátor, telemetria-elemző
  evidence/            kapu-bizonyítékok sprintenként (JSON, képek, trace-ek)
ue5/                   régi UE5-váz — CSAK OLVASOTT FORRÁS; az új projekt helye: F:\ApexUnreal\Jatek
plans/                 ez a tervkönyvtár
godot/, android/       befagyasztva; az Android-csomagolást a W19 az új kódbázisra építi újra
```

Függőségi szabály a web kódban: `core` ← `sim` ← `game`; `render`, `audio`, `ui` csak olvassák a szimuláció állapot-pillanatképét, **soha nem írják**. A `render` a pillanatképen kívül a kompozíciós gyökértől kapott, csak olvasó pálya-lekérdezést is használhatja (kamera-söprés). A `sim` nem ismeri a megjelenítést.

## 3. Technológiai döntések

### 3.1. Web

- **Nyelv és build:** TypeScript `strict` (+ `noUncheckedIndexedAccess`), ES-modulok, Vite, rögzített Node LTS (`.nvmrc`), `npm` + `package-lock.json`.
- **Renderelés:** three.js — a W01 indításakor legfrissebb stabil kiadás, pontos verzióra rögzítve. Elsődleges út: WebGPU-alapú renderer node-anyagokkal; ugyanennek WebGL2 háttere a tartalék. A W03 „render-ADR" kapuja méréssel dönt: ha a rögzített verzió WebGPU-útja nem teljesíti a W03 elfogadási listáját, a B-terv a klasszikus WebGL2 renderer bevált utófeldolgozó lánccal. A sprintek **képességet** írnak elő (pl. kaszkádolt árnyék, GTAO, TAA), az API-neveket a rögzített verzió dokumentációjából kell venni.
- **Szimuláció:** fix **120 Hz** lépés (dt = 1/120 s) akkumulátorral és render-interpolációval. A `sim` kódban tilos a `performance.now()`, a `Date`, a `Math.random()` és bármilyen képkocka-idő; saját seedelt PRNG és saját vektor-/kvaterniótípusok.
- **Jármű:** merev test (6 szabadságfok) + 4 sugárvetéses kerék (rugó, csillapító, stabilizátor) + egyszerűsített Pacejka gumimodell kombinált csúszással, terhelésérzékenységgel és relaxációs hosszal; hajtáslánc (nyomatékgörbe, váltó, differenciálmű), aero (leszorítóerő, légellenállás, DRS), fék (egyensúly, hő). ABS/TC/ESC külön, kikapcsolható segédréteg.
- **Pálya:** adatvezérelt (`data/tracks/<azonosító>/track.json`, környezet: `environment.json`): ívhossz-paraméterezett középvonal, szélesség-, magasság- és dőlésprofil, felület-zónák, falak (határ-polilinek), kifutók, rajtrács, kapuk és szektorok, boxutca, ideális ív és sebességprofil, kameraállások, **zóna-foglalási térkép** (környezeti elem nem kerülhet a foglalt zónába — ezt validátor bizonyítja).
- **Ütközés:** analitikus pályafelület-lekérdezés, fal-polilinek söpört teszttel, autó–autó OBB-impulzus. Külső fizikai motor csak akkor, ha a W06 kapui saját megoldással nem teljesülnek (ADR-rel).
- **AI:** ugyanazt a járműmodellt vezeti kormány/gáz/fék paranccsal; nincs sínen futó kinematika, nincs teleport, nincs rejtett tapadás-bónusz.
- **Állapotgép:** Boot → Menu → Loading → Grid → Countdown → Racing → Finished → Results; alállapotok: Paused, Pit, Replay, Photo. A rajtengedélyt a versenybíró (`sim/race`) adja, a UI csak megjeleníti.
- **Assetek:** GLB meshopt-tömörítéssel, KTX2 textúrák, előre gyártott LOD0–LOD3, valódi HDRI; `assets.manifest.json` (útvonal, sha256, méret, licenc-azonosító, LOD, memória-költség). Betöltés és dekódolás workerben, Cache Storage. Futásidőben **tilos** a mesh-összevonás, atlasz-sütés, szubdivízió és a név-/regex-alapú heurisztika: ezek offline `tools/` lépések. Hiányzó asset = explicit hibaállapot, nincs néma tartalék.
- **UI/HUD:** DOM + CSS keretrendszer nélkül, kis jelzés-tárolóval; frissítés a szimulációtól függetlenül, a gyors elemek (sebesség, fordulat, fokozat, delta) legfeljebb 30 Hz-en, a többi 10 Hz-en; dinamikus adat csak `textContent`-tel; i18n kulcsok (magyar elsődleges, angol másodlagos).
- **Hang:** Web Audio, minta-alapú motorhang fordulat- és terhelésrétegekkel, busz-struktúra, limiter.
- **Konfiguráció:** típusos, sémával validált objektum. Legfeljebb 10 élő feature flag, mindegyiknek gazdája és lejárati sprintje. URL-paraméter csak fejlesztői buildben, dokumentált listából.
- **Eszközök:** ESLint + Prettier + `tsc --noEmit`, Vitest (egység- és szcenárióteszt Node-ban), Playwright (füst- és vizuális teszt), teljesítmény-harness, GitHub Actions CI, beégetett build-azonosító (git SHA + dátum).

### 3.2. UE5

- UE **5.9** az új projektben (`F:\ApexUnreal\Jatek\ApexUnreal.uproject`); a repó `ue5/` váza 5.6-ra készült, soha nem fordult, és csak olvasott forrás. Windows 64 + DX12, Chaos Vehicles, Enhanced Input, Niagara, MetaSounds, Lumen, Nanite, Virtual Shadow Maps, World Partition.
- C++ a szabályokra, konfigurációra, kormányzásra, telemetriára; Blueprint az összeszerelésre és a tartalomra. Azonosítók angolul (a meglévő vegyes magyar–angol nevek egységesítése az U01 feladata).
- Az U-kapuk a tulaj Windows/RTX gépén futnak. Az ott futó munkamenet maga futtatja őket (`ue5/START/CLAUDE.md`, „A tervek használata”); felhőből nem adható ki eredmény. Bizonyíték nélkül a státusz **NOT RUN**, nem PASS.

## 4. Referencia-hardver és profilok

| Jel | Leírás | Cél |
|---|---|---|
| D-REF | 6 magos x86 CPU, 16 GB RAM, RTX 3060 / RX 6600 XT szintű GPU, 1920×1080, Chrome stabil | 60 FPS, „magas" profil |
| D-MIN | integrált GPU (Iris Xe / Radeon 680M szint), 1280×720 | 30 FPS, „alacsony" profil |
| M-REF | 2022 utáni középkategóriás Android, Chrome, fekvő mód | 30 FPS, „mobil" profil |
| CI | headless Chromium szoftveres GL-lel | **csak** funkcionális füstteszt; teljesítmény- és látványkapu itt nem adható ki |

## 5. Azonosítók, státuszok, bizonyíték

- `DEF-nnn` hiba (forrás: `00_AUDIT_KODMINOSEG.md`), `RE-nnn` átvihető elem (`03_…`), `QG-…` minőségi kapu (`02_…`), `Wnn` / `Unn` sprint, `T-Wnn-kk` feladat, `ADR-nnn` architektúra-döntés.
- Legacy kódra hivatkozás gépileg ellenőrizhető formában: `[index.html:SOR]` majd backtick-ek között pontos részlet a sorból (commit `901104b`).
- Státuszok: **PASS** (az előre leírt teszt lefutott, a bizonyíték megvan) · **HOLD** (kész, de nincs teljes bizonyíték vagy jóváhagyás) · **FAIL** (reprodukálhatóan sérti a kaput) · **NOT RUN** (nem mértük). A numerikus átlag nem írhat felül kizáró okot.
- Bizonyíték helye: `game/evidence/<sprint>/<kapu>/` — gép által olvasható `result.json` (build-azonosító, profil, hardver, pálya, autó, időjárás, seed, mért értékek, küszöb, státusz) + képek/trace-ek. Előtte/utána összevetés csak azonos pálya, autó, időjárás, kamera, profil és felbontás mellett érvényes.
- Nem pontozható olyan kép vagy mérés, amelyet nem a futó build állított elő.

## 6. Tesztelési sorrend (minden sprintben kötelező)

1. **Statikus ellenőrzés:** típus, lint, séma-validáció, függőségi szabályok.
2. **Egységtesztek** (Vitest).
3. **Determinisztikus szimulációs szcenáriók** fej nélkül (Node): manőverek, futamok, negatív tesztek.
4. **Integrációs teszt** megjelenítés nélkül (állapotgép, betöltés, mentés).
5. **Böngészős füstteszt** (Playwright): konzolhiba, betöltés, állapotátmenetek.
6. **Képernyős és vizuális teszt:** arany-képek, fekete-kép detektor, teljesítménymérés valódi GPU-n.
7. **Kézi próba:** A–B–B–A vezetési protokoll, pontozólap.

Egy szint csak akkor futtatható, ha az összes előző zöld. Kódteszt PASS nem jelent játék-PASS-t, és fordítva.

## 7. Globális kapuk (kivonat; a teljes definíció a `02_…` fájlban)

| Kapu | Mit mér | Küszöb |
|---|---|---|
| QG-CODE-01 | típus- és lint-hiba | 0 |
| QG-CODE-02 | egységteszt-lefedettség a `core` és `sim` alatt | ≥ 85% sor, ≥ 75% ág |
| QG-CODE-03 | szerkezeti korlátok | fájl ≤ 400 sor, függvény ≤ 60 sor, ciklomatikus komplexitás ≤ 12, nincs `any` a `core`/`sim` alatt, nincs üres `catch` |
| QG-BUILD-01 | reprodukálható build tiszta klónból (`npm ci && npm run build && npm test`) | zöld, build-azonosító beégetve, manifest-hash egyezik |
| QG-STAB-01 | nem kezelt hiba / `console.error` 10 perces futamban | 0 |
| QG-STAB-02 | fekete-kép detektor rögzített körbejáráson (középső 60%-os képmező; belső nézetben a szélvédő-maszkon belül) | minden mintavételezett képkockán (minden 10.) ≤ 2% közel fekete pixel, nappal és éjszaka; 10% fölött P0 hiba |
| QG-STAB-03 | kamera-invariáns: távolság bármely külső opak ütközőtől | ≥ 0,30 m minden képkockán, minden kameramódban; a saját belső tértől ≥ 0,15 m |
| QG-STAB-04 | nem véges (NaN vagy végtelen) képpont a HDR jelenetpufferben, az utófeldolgozás előtt; a QG-STAB-02 körbejárásán, minden minőségi profilon, valamint minden autóval nyolc irányból | 0 képpont |
| QG-LOAD-01 | hideg betöltés a használható menüig (D-REF, 50 Mbit/s) | ≤ 4,0 s; meleg ≤ 1,5 s |
| QG-LOAD-02 | „Verseny" → első képkocka a rajtrácson | hideg ≤ 6,0 s, meleg ≤ 2,5 s; közben nincs 100 ms-nál hosszabb főszál-blokk |
| QG-LOAD-03 | visszaszámlálás hossza és simasága | a beállított idő ± 50 ms; közben p95 képkockaidő ≤ 20 ms (D-REF) |
| QG-PERF-01 | képkockaidő teljes futamkörön 20 autóval | D-REF: p50 ≤ 12 ms, p95 ≤ 16,7 ms, p99 ≤ 25 ms · M-REF és D-MIN: p50 ≤ 28 ms, p95 ≤ 33,3 ms, p99 ≤ 50 ms |
| QG-PERF-02 | rajzolási terhelés | D-REF: ≤ 350 draw call, ≤ 2,5 M háromszög/képkocka · D-MIN: ≤ 250 draw call, ≤ 1,0 M háromszög · M-REF: ≤ 150 draw call, ≤ 0,5 M háromszög |
| QG-MEM-01 | memória 20 perc futam után | JS heap ≤ 500 MB (desktop) / ≤ 250 MB (mobil); GPU-becslés ≤ 1,5 GB / ≤ 0,5 GB |
| QG-MEM-02 | szivárgás 10 újraindítás és 10 pályaváltás után | heap-növekmény ≤ 5 MB, geometria-/textúraszám változatlan |
| QG-SIM-01 | determinizmus: azonos seed + bemeneti napló | bitre azonos állapot-hash 60 s után, 3 futásban és 30/60/144 FPS megjelenítés mellett |
| QG-SIM-02 | valós idejűség | a szimulációs idő nem marad el a fali órától, amíg a képkockaidő ≤ 100 ms |
| QG-HAND-01 | lépcsős kormányválasz teljes analóg paranccsal (GT3, 120 km/h, száraz) | yaw-ráta 63%-a 80–180 ms alatt, túllövés ≤ 15% |
| QG-HAND-02 | fékút (GT3, slick gumi, száraz, 200 → 0 km/h) | 90–115 m; 100 → 0 km/h: 25–32 m (levezetés: `web/W06` 12.2) |
| QG-HAND-03 | tartós oldalgyorsulás (GT3, slick gumi, száraz, 150 m sugár) | 1,5–2,0 g |
| QG-HAND-04 | bemeneti késleltetés (billentyű-él → első szimulációs válasz) | ≤ 1 szimulációs lépés + 1 képkocka |
| QG-AI-01 | 20 autós, 5 körös futam | 0 beragadt autó, 0 teleport, minden kör érvényes, az AI ugyanazt a fizikát használja |
| QG-RACE-01 | körérvényesítés negatív tesztjei (kihagyott kapu, rossz irány, dupla érintés, állás a kapuban, levágás) és a pozitív kontroll (visszahelyezés utáni tiszta kör) | az öt hibás eset elutasítva, a pozitív kontroll elfogadva |
| QG-VIS-01 | látvány-pontozólap (6 tengely, 0–3) elfogadott pályán | tengelyenként ≥ 2, kizáró ok nélkül |
| QG-VIS-02 | arany-kép regresszió rögzített kameraállásokon | eltérés a rögzített küszöb alatt (a `02_…` szerint) |
| QG-HUD-01 | HUD-fedés és olvashatóság 1280×720-on | fedés ≤ 12%, nincs csonkolt szöveg, minden kijelzett érték mögött élő adat |
| QG-AUDIO-01 | hang | nincs kattanás/klippelés, motorhang követi a fordulatot és terhelést, hangforrások száma a költségvetésen belül |
| QG-LEGAL-01 | licenc-nyilvántartás | minden kiadott assethez terjesztést engedő bejegyzés; nincs licenc nélküli valódi márka |
| QG-REG-01 | regressziós csomag | minden korábban PASS kapu újrafuttatva PASS; arany-telemetria tűrésen belül |

## 8. Tiltólista (a legacy auditból levont szabályok)

1. URL-es kill-switch és „régi ág megtartása kapcsoló mögött". Hibás kódot javítani vagy törölni kell.
2. Üres `catch`, elnyelt hiba, néma tartalék (asset, pálya, modell).
3. Futásidejű mesh-összevonás, atlasz-sütés, szubdivízió, név-/regex-alapú objektumfelismerés.
4. Canvasra rajzolt textúra főszereplő felületen; base64-be ágyazott asset a forrásban.
5. Képkockasebesség-függő logika; fali óra vagy véletlen a szimulációban; bemenet képkockánkénti mintavétele fali órával.
6. Globális, bárhonnan írható állapot; `window.*` kampók éles kódban.
7. Forró ciklusban allokálás; képkockánkénti `traverse`; képkockánkénti DOM-írás.
8. Minőségi funkció végleges kikapcsolása hiba miatt javítás helyett.
9. Kapu kiadása szoftveres GL-en vagy 640×360-on mért adatból; nem a futó buildből származó kép pontozása.
10. Hiúsági mérőszám (pl. forrás-háromszögszám) minőségi célként.
11. Közvetlen kézi deploy élesre kapuk nélkül; build, amely nem állítható elő tiszta klónból.
12. Licenc nélküli valódi márka, logó, pálya- vagy versenyzőnév; nem kereskedelmi licencű asset nyilvános buildben.
13. Anyagtípus futásidejű átalakítása mezőmásolással; hiányzó mező elfedése alapértékkel a használat helyén (`x || 0`); nem véges anyag- vagy shader-paraméter (DEF-046).
14. Hibajavítás lezárása reprodukció nélkül: előbb a hibát kimutató, bukó teszt, utána a javítás, amelytől ugyanaz a teszt átmegy.

## 9. Sprint-térkép és függőségek

| Sprint | Cím | Előfeltétel |
|---|---|---|
| W01 | Alapozás: build, CI, tesztkeret, asset-manifest, legacy-alapvonal | — |
| W02 | Motor-mag: fix lépésű ciklus, állapotgép, konfiguráció, hibakezelés, telemetria-váz | W01 |
| W03 | Renderer-alap: render-ADR, context-loss, felbontás-kezelés, fekete-kép detektor, mérő-overlay | W01, W02 |
| W04 | Asset-pipeline: GLB/meshopt/KTX2, LOD, manifest, worker-betöltő, cache, licencek | W01 |
| W05 | Pályarendszer v2: három útvonal, felület, falak, kapuk, zóna-validátor, két kontrollpálya | W02, W04 |
| W06 | Járműfizika v2: merev test, felfüggesztés, gumimodell, hajtáslánc, aero, fék | W02, W05 |
| W07 | Bemenet és vezethetőségi profilok, segédek, A/B telemetria | W06 |
| W08 | Kamera-rendszer invariánsokkal (chase, cockpit, hood, T-cam) | W03, W05, W06 |
| W09 | Versenylogika és AI v1: versenybíró, rajt, körök, AI sebességprofillal | W05, W06, W07 |
| W10 | AI v2 és stratégia: előzés, védekezés, box, gumi, üzemanyag, sérülés | W09 |
| W11 | Világítás és anyagok: HDRI, kaszkádolt árnyék, expozíció, PBR mesteranyagok | W03, W04 |
| W12 | Utófeldolgozás és atmoszféra: élsimítás, AO, tükröződés, bloom, köd, ég, dinamikus felbontás | W11 |
| W13 | Időjárás, nedves pálya, részecskék (közös nedvesség-forrás fizikának és képnek) | W05, W06, W10, W11, W12 |
| W14 | Autók és garázs: három osztály hős-autója, cockpit, LOD, fényezés | W04, W08, W11, W12 (sérülés-vizuálhoz W10) |
| W15 | Hős-pálya látványlabor: egy pálya teljes minőségben | W05, W08, W11, W12, W13, W14 |
| W16 | További pályák, moduláris környezet-készlet, streaming | W04, W15 |
| W17 | HUD és UI/UX: broadcast HUD, menük, beállítások, boxstratégia, eredmény | W03, W09, W10 |
| W18 | Hang: motor, gumi, szél, eső, ütközés, rádió | W04, W06, W09 |
| W19 | Teljesítmény, memória, mobil profil, Android-csomagolás | W01–W18 |
| W20 | Kiadás: replay, fotómód, mentés, élesítés, legacy lecserélése, visszaállási terv | W01–W19 |
| U01 | UE5 projekt-alap és build-lánc az új projektben (`F:\ApexUnreal\Jatek`); a régi C++ vázból csak részletek jönnek át | — |
| U02 | Jármű (Chaos), bemenet, telemetria, tesztpálya | U01 |
| U03 | Pálya-pipeline a közös pályaadatból (a meglévő spline-fájlok kivezetve, ADR-U04), versenybíró, AI | U02 |
| U04 | Látvány: Lumen, Nanite, VSM, nedves éjszakai látványlabor | U03 |
| U05 | Tartalom: pályák, autók, HUD (UMG), hang (MetaSounds) | U04 |
| U06 | Teljesítmény, csomagolás, kiadási mátrix | U05, U07–U16 |
| U07–U16 | A tulaj képeinek tartalma: hős-jelenet, autók és törés, szereplők, box és műhely, négy környezet, effektek, kijelzők (`ue5/START/KEPI_MERCE.md`, 4. pont) | U00 (első nap); a vezethető jelenethez U01–U03 |

A két sáv közös adatszerződése: a pályaadat-séma (W05 ↔ U03) és a járműparaméter-séma (W06 ↔ U02).

## 10. A sprintfájlok kötelező váza

Minden `web/Wnn_*.md` és `ue5/Unn_*.md` pontosan ezeket a második szintű fejezeteket tartalmazza, ebben a sorrendben, és legalább 20 000 karakter:

```
# <ID> — <cím>
## 0. Fejléc
## 1. Cél és eredmény
## 2. Kiinduló állapot
## 3. Hatókör
## 4. Műszaki specifikáció
## 5. Fejlesztői promptok
## 6. Kódminőségi elvárások
## 7. Tesztterv
## 8. QA-kapuk
## 9. Nulla-regresszió ellenőrzőlista
## 10. Kockázatok és visszaállás
## 11. Leadandók és Definition of Done
## 12. Függelék
```

- **0. Fejléc:** táblázat — sáv, előfeltétel-sprintek, érintett könyvtárak, tiltott területek, kapcsolódó `DEF`, `RE`, `QG` azonosítók.
- **2. Kiinduló állapot:** mit csinál ma a legacy (bizonyíték-hivatkozással), mi ebből a tanulság, mit veszünk át.
- **4. Műszaki specifikáció:** modulok és felelősségek, típusok és interfészek, algoritmusok, képletek mértékegységgel, adatsémák, hibakezelés, teljesítmény-költségvetés.
- **5. Fejlesztői promptok:** `T-<ID>-kk` feladatok; mindegyik önállóan kiadható utasítás: cél, lépések, elfogadási feltétel. Az érintett könyvtárak, a tiltások és a bizonyíték helye a fejlécből, illetve a kaputáblából öröklődik; ettől eltérő esetben a feladatban ki kell írni.
- **7. Tesztterv:** a 6. pont szerinti sorrendben, konkrét tesztesetekkel (bemenet, várt eredmény, tűrés).
- **8. QA-kapuk:** belépési és kilépési kapuk táblázata — mérőszám, küszöb, mérési mód, bizonyíték-fájl.
- **9. Nulla-regresszió:** mely korábbi kapukat kell újrafuttatni, mely arany-referenciák érintettek, mit tilos megváltoztatni.
