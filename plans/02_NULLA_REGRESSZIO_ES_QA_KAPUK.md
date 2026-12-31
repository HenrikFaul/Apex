# 02 — Nulla regresszió és QA-kapuk

> A fejlesztő és a tesztelő közös szabálykönyve: mit mérünk, hogyan, mikor kész valami, és mi bizonyítja, hogy semmi nem romlott el.
> Elsőbbség: `KOZOS_ALAP.md` → ez a fájl → sprintfájl. Auditált legacy commit: `901104b`.

## 1. Státuszok: ki mit állíthat

| Státusz | Jelentés | Mi kell hozzá |
|---|---|---|
| **PASS** | az előre leírt teszt lefutott, a küszöb teljesül | érvényes `result.json` + mellékletek |
| **HOLD** | kész, de a bizonyíték vagy a jóváhagyás hiányos | a hiány megnevezve, felelőssel |
| **FAIL** | reprodukálhatóan sérti a kaput | a futás naplója; hibajegy |
| **NOT RUN** | nem mértük, vagy a mérés érvénytelen | ok egy mondatban |

Az átlag nem ír felül kizáró okot. Kódteszt-PASS nem játék-PASS, és fordítva; egy pálya PASS-a nem a többié.

| Ki | Kiadhat | Nem adhat ki |
|---|---|---|
| CI (automata, szoftveres GL) | kód-, build-, szimulációs, jogi kapu; **funkcionális** füstteszt | hardveres kapu (2.0): a futtató `NOT RUN`-t ír, nem nulla kilépési kóddal |
| Fejlesztő, ügynök | FAIL, HOLD, NOT RUN; a CI eredményének idézése | PASS hardveres kapura; látvány- vagy hangpontszám |
| Tesztelő | bármely lemért kapu eredménye | kivétel, küszöb-értelmezés |
| Tulaj | hardveres mérés, QG-VIS-01 pontszám, hallgatási lista, HOLD elfogadása, kiadási döntés | — |

**Szoftveres GL.** A QG-STAB-02 és -04 CI-ben is fut: ott a FAIL érvényes, a PASS csak funkcionális (`profile: CI`); ahol a sprintfájl D-REF ismétlést kér, a végleges PASS azé. Ok: a legacy kapuja szoftveres megjelenítőn ([scripts/qa-reference7.mjs:313] `"--use-angle=swiftshader"`), alapból 640×360-on futott ([scripts/qa-reference7.mjs:21] `QA_W/QA_H (KPI viewport, alap 640x360)`), és az ottani hibák vezérelték a megjelenítési döntéseket (DEF-026, DEF-037).

## 2. A 29 globális kapu teljes definíciója

### 2.0. Közös szabályok

- **Parancs:** `cd game && npm run gate -- <kapu> [--profile D-REF|D-MIN|M-REF|CI] [--scenario <azonosító>] [--sprint <Wnn>]` (W01 4.8). A blokkok csak az eltérést írják ki.
- **Bizonyíték:** `game/evidence/<sprint>/<kapu>/result.json` + a blokkban sorolt melléklet.
- **Gépek (`KOZOS_ALAP.md` 4.):** D-REF: 6 magos CPU, 16 GB, RTX 3060 / RX 6600 XT szint, 1920×1080 · D-MIN: integrált GPU, 1280×720 · M-REF: 2022 utáni középkategóriás Android · CI: fej nélküli Chromium, szoftveres GL.
- **Hardveres kapu:** QG-LOAD, QG-PERF, QG-MEM (a számlálókon kívül), QG-VIS, a QG-HAND-04 teljes lánca.
- **Jelek:** SC- szcenárió, M- manőver (W06), P- bemeneti próba (W07), AT- hangteszt (W18). DEF: `00_AUDIT_KODMINOSEG.md` 9. A rövid `evidence/`, `data/`, `tools/` útvonal a `game/` alatti.
- **Sorrend:** statikus → egység → szcenárió → integráció → füstteszt → képernyős/teljesítmény → kézi. Az első hibánál a futtató megáll.
- **Sprint:** ahol a kapu létrejön → ahol tételesen újrafut; ezen felül minden sprintzáráskor és a W20-ban (QG-REG-01).

**Közös érvénytelenítő feltételek** — bármelyik esetén az eredmény NOT RUN, nem FAIL; a blokkok „Érvénytelen" sora ezeken felüli:

- É1: `-dirty` build, hiányzó SHA, vagy nem az állítás szerinti build
- É2: hardveres kapu szoftveres GL-en vagy `CI` profilon
- É3: hiányzó szcenárió-mező; összevetésnél eltérő pálya, autó, időjárás, kamera, profil vagy felbontás
- É4: nem a futó buildből származó kép vagy szám; becsült GPU-idő
- É5: hardveres kapunál hiányzó mérési jegyzőkönyv (7.2)
- É6: a kapu önpróbája (`npm run selftest:gates`, detektornál a sajátja) nem zöld ugyanazon a commiton

A referencia-profiltól eltérő gépen mért kapu **HOLD** (W19 10.).

### 2.1. Kód és build

#### QG-CODE-01 — típus- és lint-hiba
- Mér: típus-, lint-, formázási és függőségi-határ hibák száma.
- Eljárás: 1. `npm run typecheck`. 2. `npm run lint`. 3. `npm run selftest:gates`.
- Környezet: CI. **Küszöb:** 0.
- Érvénytelen: ADR nélkül kikapcsolt vagy sorszinten, indok nélkül elnémított szabály.
- Melléklet: lint-kimenet. Sprint: W01 → minden PR.

#### QG-CODE-02 — egységteszt-lefedettség
- Mér: sor- és áglefedettség a `src/core` és a `src/sim` alatt.
- Eljárás: 1. `npm test` lefedettséggel. 2. A két könyvtár külön ítélendő.
- Környezet: CI. **Küszöb:** ≥ 85% sor, ≥ 75% ág.
- Érvénytelen: indoklás nélkül kizárt fájl; állítás nélküli teszt.
- Melléklet: lefedettségi jelentés a kizárt fájlokkal. Sprint: W02 (a W01 csak jelenti) → W05 (`sim/track`), minden PR. A W20 szigorúbb: `sim/replay`, `game/save` ≥ 90% sor.

#### QG-CODE-03 — szerkezeti korlátok
- Mér: fájl- és függvényhossz, komplexitás, tiltott minták.
- Eljárás: 1. `npm run lint`. 2. Minden kivételnek van ADR-je.
- Környezet: CI. **Küszöb:** fájl ≤ 400 sor, függvény ≤ 60 sor, ciklomatikus komplexitás ≤ 12, nincs `any` a `core`/`sim` alatt, nincs üres `catch`.
- Érvénytelen: egy sorba tömörített utasítások.
- Melléklet: lint-kimenet. Sprint: W02 → minden PR.

#### QG-BUILD-01 — reprodukálható build
- Mér: két tiszta build azonossága, az azonosító és a manifest helyessége.
- Eljárás: 1. Két üres könyvtár, ugyanaz a commit. 2. Mindkettőben `npm ci && npm run build && npm test`; a W04-től az `npm ci` után `npm run assets:pull`. 3. A `dist` sha256-listái összevetve, `builtAtUtc` nélkül. 4. A build-azonosító SHA-része = `git rev-parse --short=7 HEAD`. 5. `npm run validate:manifest`.
- Környezet: CI. **Küszöb:** zöld, build-azonosító beégetve, manifest-hash egyezik; 0 eltérő fájl.
- Érvénytelen: nem tiszta klón.
- Melléklet: két hash-lista. Sprint: W01 → W04, minden PR.

### 2.2. Stabilitás

#### QG-STAB-01 — nem kezelt hiba
- Mér: nem kezelt kivétel, elutasított ígéret, `console.error`.
- Eljárás: 1. A figyelők az oldal első szkriptje előtt kapcsolódnak. 2. 10 perces futam a buildelt csomagon (W01: üres oldal, 10 s; W03: kalibráció; W17: HUD; W18: hang).
- Környezet: CI; kiadáskor D-REF is. **Küszöb:** 0.
- Érvénytelen: rövidebb futás; elnémított vagy átirányított konzol.
- Melléklet: konzolnapló (kód, tick). Sprint: W01 → W03, W17, W18.

#### QG-STAB-02 — fekete-kép detektor
- Mér: a közel fekete képpontok aránya (megjelenített fénysűrűség < 0,02) a középső mezőben: x és y egyaránt 20–80%.
- Eljárás: 1. Rögzített körbejárás, minden kameramód. 2. Minden k-adik képkocka 160×90-re kicsinyítve visszaolvasva (k a `result.json`-ban). 3. Képkockánként: fekete arány, legnagyobb fekete téglalap, jelző-magenta és átlátszó arány. 4. Belső nézetben csak a szélvédő-maszkon belül. 5. A legrosszabb öt képkocka mentve.
- Környezet: CI funkcionálisan; D-REF a W13-tól. Parancs: `--scenario SC-CALIB-FLY` (W03), később a pálya körbejáró szcenáriója.
- **Küszöb (nappali pálya):** képkockánként ≤ 2% közel fekete pixel; egyetlen képkocka sem > 10%; magenta 0%. Olvasat: 2% fölött FAIL, 10% fölött P0 is; a 10% nem engedmény. **Éjszaka** a 2% marad (W13), és mellé a W15-G3: az ideális ív mentén a fényesség ≥ 25, megvilágított zónában 60–110 (sRGB).
- Érvénytelen: ki nem rajzolt képkocka vagy átlátszó képpont a mintában.
- Melléklet: öt kép, képkocka-tábla. Sprint: W03 → W05, W08, W11–W16.

#### QG-STAB-03 — kamera-invariáns
- Mér: a kamera távolsága bármely opak ütközőtől (fal, korlát, környezeti proxy, bármely autó doboza).
- Eljárás: 1. Fuzz-P: 10 000 seedelt helyzet, minden állvánnyal. 2. Fuzz-T: 60 s-os szkriptelt idősorok, képkockánként. 3. Teljes kör minden kameramódban. 4. Külső állvány nincs a saját autó tiltott térfogatában; belső állvány horgonya ≥ 0,15 m-re a belső felületektől (azok nem ütközők, W08 4.4).
- Környezet: CI; a képi rész D-REF.
- **Küszöb:** ≥ 0,30 m minden képkockán, minden kameramódban; 0 sértés.
- Érvénytelen: látható elem kamera-proxy nélkül (W15-G1).
- Melléklet: seed, sértéslista. Sprint: W08 → W09–W16, W19, W20 (visszajátszás, fotómód).

#### QG-STAB-04 — nem véges képpont
- Mér: NaN vagy végtelen képpont a HDR jelenetpufferben, az utófeldolgozás előtt.
- Eljárás: 1. Paraméter-őr bekapcsolva: az első nem véges vagy definiálatlan anyagmező kivétel, anyag- és mezőnévvel. 2. A QG-STAB-02 körbejárása mind az öt profilon (`ultra`, `high`, `medium`, `low`, `mobile`), lebegőpontos visszaolvasással. 3. Minden autó, minden LOD, nyolc irányból, követő és belső nézetből. 4. Találatnál darabszám, befoglaló téglalap, forrásobjektum. 5. Önpróba: a NaN-t adó felülettel bukik, és megnevezi az objektumot.
- Környezet: CI; D-REF ismétlés. **Küszöb:** 0 képpont; a bloom védelmi számlálója (W12) is 0.
- Érvénytelen: visszaolvasás az utófeldolgozás után vagy 8 bites pufferből.
- Melléklet: autó × irány × profil tábla. Sprint: W03 → W11, W12, W14; minden új anyagnál, autónál és pályánál (W15, W16, W20).

### 2.3. Betöltés

Közös: *hideg* = új böngészőprofil, 50 Mbit/s le, 10 Mbit/s fel, 20 ms; *meleg* = ugyanaz a profil újraindított böngészőben. Öt ismétlés mediánja. Az időjelölők az állapotgép átmenetei (W19 4.14).

#### QG-LOAD-01 — a menü eléréséig
- Mér: navigáció kezdete → a menü első kezelhető képkockája.
- Eljárás: 1. Hideg indítás. 2. Újraindított böngésző, meleg indítás.
- Környezet: D-REF. **Küszöb:** ≤ 4,0 s; meleg ≤ 1,5 s.
- Érvénytelen: nyitott fejlesztői eszköz; bővítmény; élő szolgáltatásmunkás a hideg mérésben.
- Melléklet: időjelölők, hálózati napló. Sprint: W19 → W20 (szolgáltatásmunkással). Mobil: W19-G9.

#### QG-LOAD-02 — „Verseny" → rajtrács
- Mér: a gombnyomástól az első megjelenített képkockáig a rajtrácson, kész megjelenítővel.
- Eljárás: 1. Hideg indítás; a harness a menü első kezelhető képkockáján nyom „Verseny"-t. 2. Hosszúfeladat-figyelő fut. 3. Mind az öt pálya. 4. Meleg ismétlés.
- Környezet: D-REF. **Küszöb:** hideg ≤ 6,0 s, meleg ≤ 2,5 s; közben nincs 100 ms-nál hosszabb főszál-blokk. Asset-rész (W04): hideg ≤ 4,0 s, meleg ≤ 1,0 s.
- Érvénytelen: előtöltött készlet „hidegként".
- Melléklet: időjelölők, hosszúfeladat-lista. Sprint: W04 (asset-rész) → W16, W19, W20.

#### QG-LOAD-03 — visszaszámlálás
- Mér: a visszaszámlálás kezdete → lámpák kialvása; közben a képkockaidő.
- Eljárás: 1. `RENDER_READY` után indul. 2. Összevetés a szabálycsomag és a seed szerinti beállított idővel. 3. p95 a visszaszámlálás minden képkockáján. 4. Mind az öt pálya.
- Környezet: D-REF. **Küszöb:** a beállított idő ± 50 ms; közben p95 képkockaidő ≤ 20 ms.
- Érvénytelen: elő nem melegített jelenet; kézi stopper.
- Melléklet: átmenet-napló. Sprint: W19 (lépésszinten már a W09-G1) → W20.

### 2.4. Teljesítmény és memória

#### QG-PERF-01 — képkockaidő
- Mér: a képkockaidő (3. fejezet) p50/p95/p99 értéke teljes futamkörön 20 autóval.
- Eljárás: 1. Mérő-build valódi GPU-n. 2. A cella beállítása, rögzített seed. 3. Betöltés, 10 s a rajtrácson. 4. Rajt; a játékos autóját az AI vezeti. 5. Ablak: a lámpák kialvásától az első kör végéig + 5 s, legalább 60 s. 6. Percentilis a teljes ablakra és külön az `S1` szakaszra (0–15 s). 7. A hat legrosszabb és minden, a küszöbtől 10%-on belüli cella ötször; a medián dönt.
- Környezet: D-REF, D-MIN, M-REF. **Küszöb:** D-REF: p50 ≤ 12 ms, p95 ≤ 16,7 ms, p99 ≤ 25 ms · M-REF: p50 ≤ 28 ms, p95 ≤ 33,3 ms, p99 ≤ 50 ms · D-MIN (W19 4.3): mint M-REF. Üres és kalibrációs jelenet: W03 4.13.
- Érvénytelen: kevert mérési mód; eldobott kiugró érték; 60 s-nál rövidebb ablak; 32 °C fölött induló telefon.
- Melléklet: képkocka-napló, bontás. Sprint: W03 → W11–W13, W15, W16, W19; W20 felvétel közben is.

#### QG-PERF-02 — rajzolási terhelés
- Mér: rajzolási hívás és háromszög képkockánként, az árnyék-menettel együtt.
- Eljárás: 1. A QG-PERF-01 képkocka-naplója. 2. A legrosszabb képkocka számít. 3. Helyek: rajtrács 20 autóval, mérőkamerák, mátrix.
- Környezet: D-REF, D-MIN, M-REF. **Küszöb:** D-REF: ≤ 350 draw call, ≤ 2,5 M háromszög/képkocka · M-REF: ≤ 150 draw call, ≤ 0,5 M háromszög · D-MIN (W19): ≤ 250, ≤ 1,0 M.
- Érvénytelen: forrás-háromszögszám a kirajzolt helyett.
- Melléklet: a legrosszabb képkocka. Sprint: W14 → W15, W19. CI-ben csak jelzés, nem PASS.

#### QG-MEM-01 — memória 20 perc futam után
- Mér: JS heap és könyvelt GPU-memória.
- Eljárás: 1. A legrosszabb cella (legnagyobb pálya, 20 autó). 2. 20 perc futam. 3. Kényszerített szemétgyűjtés, majd heap a hibakereső protokollon át. 4. GPU: a saját könyvelés összege; kézi keresztellenőrzés, eltérés ≤ 20%.
- Környezet: D-REF, M-REF. **Küszöb:** JS heap ≤ 500 MB (desktop) / ≤ 250 MB (mobil); GPU-becslés ≤ 1,5 GB / ≤ 0,5 GB.
- Érvénytelen: heap szemétgyűjtés nélkül.
- Melléklet: percenkénti idősor. Sprint: W15 → W19.

#### QG-MEM-02 — szivárgás
- Mér: maradó növekmény ismételt műveletek után.
- Eljárás: 1. 10 újraindítás, 10 pályaváltás (az öt pálya kétszer körbe). 2. Mintavétel a 2. és a 10. ciklus után, kényszerített szemétgyűjtéssel. 3. Számlálók: geometria, textúra, anyag, célpuffer, figyelő, időzítő, hangcsomópont. 4. Bukásnál heap-pillanatkép-pár.
- Környezet: CI a számlálókra; D-REF a heapre. **Küszöb:** heap-növekmény ≤ 5 MB, geometria-/textúraszám változatlan.
- Érvénytelen: az első ciklus alapvonalként.
- Melléklet: számláló-tábla. Sprint: W04 (50 betöltés–ürítés) → W14, W16, W19 (teljes mátrix), W20.

### 2.5. Szimuláció

#### QG-SIM-01 — determinizmus
- Mér: a tickenkénti állapot-hash egyezése.
- Eljárás: 1. Azonos seed és bemeneti napló, 7200 tick (60 s). 2. Három futás egy folyamatban és három külön folyamatban. 3. 30/60/144 FPS-nek megfelelő és szabálytalan képkockaidő-sorok. 4. Eltérésnél az első eltérő tick.
- Környezet: CI. **Küszöb:** bitre azonos állapot-hash 60 s után, 3 futásban és 30/60/144 FPS megjelenítés mellett.
- Érvénytelen: eltérő motorok vagy gépek összevetése (W02 4.8).
- Melléklet: hash-napló. Sprint: W02 (SC-DET-01…03) → W06 (M-FPS), W09 (SC-RACE-DET), W10, W13 (SC-WET-DET), W19, minden PR.

#### QG-SIM-02 — valós idejűség
- Mér: a szimulációs idő elmaradása.
- Eljárás: 1. Képkockaidő-sor 100 ms-ig, benne állandó 100 ms (12 lépés). 2. Lefutott lépés = eltelt idő × 120. 3. Ellenpróba, SC-DEBT-01: a 250 ms-os képkocka naplózott időadósságot ad; néma eldobás FAIL.
- Környezet: CI. **Küszöb:** a szimulációs idő nem marad el a fali órától, amíg a képkockaidő ≤ 100 ms (0 eldobott lépés).
- Érvénytelen: rövidített képkockaidő-sor.
- Melléklet: adósság-napló. Sprint: W02 → minden PR.

### 2.6. Vezethetőség (GT3, slick, száraz; mérőpálya)

#### QG-HAND-01 — lépcsős kormányválasz
- Mér: a yaw-ráta felfutását és túllövését.
- Eljárás: 1. 120 km/h, egyenes. 2. Lépcsős parancs: fizikai szinten a legnagyobb oldalgyorsulás 60%-ára (M-STEP), teljes láncon kontroller teljes kitéréssel (P-STEP). 3. t63 = a parancs élétől a végérték 63%-áig. 4. Túllövés = (csúcs − végérték) / végérték.
- Környezet: CI. **Küszöb:** yaw-ráta 63%-a 80–180 ms alatt, túllövés ≤ 15%. Billentyűre a W07-G1 külön sávja (120–260 ms) érvényes.
- Érvénytelen: be nem állt végérték; bekapcsolt, nem naplózott segéd.
- Melléklet: telemetria-CSV, görbe. Sprint: W06 (fizikai) → W07 (teljes lánc), minden PR.

#### QG-HAND-02 — fékút
- Mér: a megtett utat a féknyomástól megállásig.
- Eljárás: 1. M-BRK-200, majd M-BRK-100 egyenesben, modulált fékkel, blokkolásgátló nélkül. 2. Az út a két pozíció különbsége. 3. Nedvesen SC-WET-BRAKE, 1,0 mm vízfilm.
- Környezet: CI. **Küszöb:** 200 → 0 km/h: 90–115 m; 100 → 0 km/h: 25–32 m. Nedves (W13): esőgumin 125–155 m, slicken legalább 35%-kal hosszabb.
- Érvénytelen: tartósan blokkoló kerék.
- Melléklet: telemetria. Sprint: W06 → W13 (nedves), minden PR.

#### QG-HAND-03 — tartós oldalgyorsulás
- Mér: a legnagyobb tartósan vezethető oldalgyorsulást.
- Eljárás: 1. M-SKID, 150 m sugár. 2. Lassan növelt sebesség a kicsúszásig. 3. Az utolsó állandósult szakasz átlaga.
- Környezet: CI. **Küszöb:** 1,5–2,0 g. A sáv fölötti érték is FAIL.
- Érvénytelen: 150 m-től eltérő sugár.
- Melléklet: telemetria. Sprint: W06 → minden PR.

#### QG-HAND-04 — bemeneti késleltetés
- Mér: billentyű-él → első szimulációs válasz (kerékszög a küszöb fölött).
- Eljárás: 1. 200 esemény billentyűvel, 200 kontrollerrel. 2. Négy időbélyeg: esemény, parancs tickje, első állapotváltozás tickje, megjelenítés. 3. Eloszlás; minden esemény számít.
- Környezet: CI a lépésszintű részre (≤ 1 lépés); D-REF a teljesre. **Küszöb:** ≤ 1 szimulációs lépés + 1 képkocka (60 FPS-nél ≤ 25 ms).
- Érvénytelen: kihagyott vagy utólag kiszűrt esemény.
- Melléklet: eloszlás. Sprint: W07 → W19 (akkor is, ha a szimuláció a főszálon marad).

### 2.7. Verseny és AI

#### QG-AI-01 — húszautós futam
- Mér: beragadás, teleport, körérvényesség, közös fizika.
- Eljárás: 1. SC-RACE-20x5 mindkét kontrollpályán. 2. Beragadt = 3 s-ig 1 m/s alatt gázadás mellett. 3. Teleport = bármely visszahelyezés. 4. Az AI a játékos lépésfüggvényét hívja (teszt). 5. Érintések átlaga ≤ 2 / autó; W10-től SC-RACE-20x20 is: ≤ 1,5 / autó, érintés nélküli előzés ≥ 80%.
- Környezet: CI. **Küszöb:** 0 beragadt autó, 0 teleport, minden kör érvényes, az AI ugyanazt a fizikát használja.
- Érvénytelen: kevesebb autó vagy kör.
- Melléklet: futamnapló, hash. Sprint: W09 → W10; W15, W16 pályáin.

#### QG-RACE-01 — körérvényesítés negatív tesztjei
- Mér: a versenybíró ítéletét szabálytalan áthaladásokra.
- Eljárás: SC-RACE-NEG, a várt ítélet előre leírva: 1. kihagyott kapu; 2. rossz irány; 3. dupla érintés; 4. állás a vonalon; 5. levágás a belső területen; 6. pozitív kontroll: visszahelyezés utáni tiszta kör.
- Környezet: CI. **Küszöb:** az 1–5. eset mind helyesen elutasítva; a 6. elfogadva.
- Érvénytelen: utólag kitöltött várt eredmény.
- Melléklet: futamnapló. Sprint: W05 (kapu-átlépés, 6/6) → W09, minden PR.

### 2.8. Látvány, felület, hang, jog, regresszió

#### QG-VIS-01 — látvány-pontozólap
- Mér: hat tengely 0–3 ponttal elfogadott pályán.
- Eljárás: 1. `tools/track-card` a futó buildből: MK-1…MK-6 × követő és belső nézet × kiemelt és nappali kontroll változat. 2. Teljes kör felvétele, 60 FPS. 3. Hibakereső nézetek, mérések. 4. A tulaj pontoz a 7.6 űrlapon.
- Környezet: D-REF. **Küszöb:** tengelyenként ≥ 2, kizáró ok nélkül.
- Érvénytelen: fejlesztői önpontozás; hiányzó nappali kontroll.
- Melléklet: `docs/track-cards/<pálya>.md`. Sprint: W14 (jármű és nézet) → W15 (teljes), W16 pályánként; W19 minden hangolása után.

#### QG-VIS-02 — arany-kép regresszió
- Mér: eltérés a jóváhagyott képtől rögzített kameraállásokon.
- Eljárás: 1. 1280×720, képpontarány 1, rögzített seed és szimulációs idő. 2. Eltérő képpont: bármely csatorna eltérése > 8/255. 3. Arány és szerkezeti hasonlóság. 4. Az arany mellett GPU és illesztőprogram verziója.
- Környezet: D-REF. **Küszöb:** eltérő képpont ≤ 0,5% és szerkezeti hasonlóság ≥ 0,98.
- Érvénytelen: más GPU vagy illesztőprogram, mint az aranyé.
- Melléklet: arany, jelölt, különbségkép. Sprint: W11 (eszköz: W03) → W12, W15; W19 hangolás után.

#### QG-HUD-01 — fedés és olvashatóság
- Mér: az állandó elemek fedését, csonkolást, élő adatot.
- Eljárás: 1. 1280×720, *teljes* sűrűség; a 0,1-nél nagyobb átlátszatlanságú terület aránya. 2. Hat nézetméret × magyar, angol, ál-nyelv: túlcsordulás, átfedés, csonkolás. 3. Minden mezőhöz: a forrás megváltoztatása megjelenik.
- Környezet: CI. **Küszöb:** fedés ≤ 12%, nincs csonkolt szöveg, minden kijelzett érték mögött élő adat.
- Érvénytelen: kitöltő adat.
- Melléklet: fedés-térkép, képek. Sprint: W17 → W19 (mobil).

#### QG-AUDIO-01 — hang
- Mér: jelépség, hangmagasság-követés, forrásszám, hallgatási lista.
- Eljárás: 1. AT-RACE60, AT-GRID20 gépi kirenderelés: csúcs ≤ −1 dBFS, nem véges minta 0, szakadás 0 (W18-G1). 2. AT-SWEEP: monoton, ugrás ≤ 3% (G2). 3. Valódi forrás ≤ 48, mobil ≤ 32 (G4). 4. A tulaj végighallgatja a 15 pontos listát.
- Környezet: CI + tulaj. **Küszöb:** nincs kattanás/klippelés, motorhang követi a fordulatot és terhelést, hangforrások száma a költségvetésen belül.
- Érvénytelen: hallgatás más buildről.
- Melléklet: hangfájl, elemzés, `listening.md`. Sprint: W18 → W19.

#### QG-LEGAL-01 — licenc-nyilvántartás
- Mér: engedély nélküli vagy valódi márkás asset a kiadott csomagban.
- Eljárás: 1. `npm run assets:license-report`. 2. A `dist` minden fájlja párosítva a manifesttel és a licenccel. 3. Tiltott-szó keresés névben, metaadatban, szövegben. 4. `devOnly` asset 0.
- Környezet: CI. **Küszöb:** minden kiadott assethez terjesztést engedő bejegyzés; nincs licenc nélküli valódi márka.
- Érvénytelen: a forráskönyvtár vizsgálata a `dist` helyett.
- Melléklet: jelentés, kreditlista. Sprint: W04 → W11, W14, W15, W18, W20.

#### QG-REG-01 — regressziós csomag
- Mér: romlott-e bármi, ami egyszer PASS volt.
- Eljárás: 1. `npm run gate -- all` a jelölt builden. 2. A PASS-lista a korábbi `result.json` fájlokból készül, nem kézzel. 3. Hardveres kapuk a tulajnál. 4. Arany-telemetria összevetése. 5. Korábbi PASS nem másolható át új buildre; a nem mért sor NOT RUN.
- Környezet: CI + D-REF, D-MIN, M-REF. **Küszöb:** minden korábban PASS kapu újrafuttatva PASS; arany-telemetria tűrésen belül.
- Érvénytelen: a kapuk különböző buildekről.
- Melléklet: kapunkénti összesítő. Sprint: W20 (`evidence/W20/rc-N/`); kisebb hatókörrel minden sprintzárás.

## 3. Mérési fogalomtár (W19 4.1–4.3)

| Fogalom | Meghatározás |
|---|---|
| Képkockaidő | a legrövidebb köz, amellyel a játék képkockát tud előállítani; **nem** a megjelenítési köz (az 60 Hz-en mindig kb. 16,7 ms) |
| Megjelenítési köz | két megjelenített képkocka időbélyegének különbsége, zárolt futásban; **kihagyott képkocka**, ha > 1,5 × célperiódus (25, illetve 50 ms) |
| B mód (etalon) | feloldott képfrissítés; a köz maga a képkockaidő; asztali gépen mindig |
| A mód | `max(főszál-idő, GPU-idő)`; csak ha a B-hez mért p95-eltérése ≤ 10% |
| C mód | minden képkocka végén megvárt GPU; felső becslés; ha sem B, sem A nem megy |
| Percentilis | minden képkockán, legközelebbi rang, kiugró érték eldobása nélkül; `S1` = rajt 0–15 s, `S2` = a kör többi része |
| Teljes mátrix | 5 pálya × 3 időjárás × 3 mezőny × 2 kamera = 90 cella profilonként |
| Gyorsmátrix | 12 cella: öt pálya vihar + 20 autó + követő; öt pálya száraz + 20 autó + belső; kontrollpálya 1 autóval, mindkét kamerával |
| Időadósság | a képkockánkénti 16 lépéses plafon fölötti, naplózott szimulációs idő |
| Arany-referencia | jóváhagyott hash, telemetria-összesítő vagy kép, amelyhez a jelölt mérendő |

A mód a `result.json` kötelező mezője; eltérő módú mérések nem vethetők össze.

## 4. Nulla-regresszió protokoll

### 4.1. Alapvonalak

| Alapvonal | Mi | Hol |
|---|---|---|
| Legacy | `legacy-baseline-901104b` (W01 4.13); nélküle a W20 nem indul. A `main` egy sorban eltér tőle: a DEF-046 javítása, a tulaj kérésére (`699b8be`); a W01-G3 és a W20-G9 ezt megnevezi, más eltérés FAIL | `evidence/W01/legacy-baseline/` |
| Kapu-állás, arany-hash | a PASS `result.json` fájlok; SC-DET-01, pályák mintasora, SC-RACE-20x5, SC-RACE-20x20 | `evidence/**`; a tesztek mellett |
| Arany-telemetria | W06 manőverek, W07 próbák, SC-STINT, W13 nedves szcenáriók | ugyanott |
| Arany-kép | kalibráció, W08-G1 öt helyzete, W11–W14, mérőkamerák, HUD | profilhoz, GPU-hoz kötve |
| Teljesítmény-történet | az utolsó öt elfogadott gyorsmátrix mediánja | `evidence/perf-history/history.jsonl` |

### 4.2. PR-folyamat

1. Egy PR = egy feladat (`T-Wnn-kk`), egy változás-osztály (W01 12.2).
2. A PR-sablon kitöltve: érintett kapuk, `result.json` hivatkozások, regresszió, „a legacy nem változott".
3. Tiszta refaktornál minden arany-referencia **bitre** változatlan; különben nem refaktor.
4. Zöld `static`, `test`, `build`, `e2e`, `legacy-untouched`; „megengedett bukás" nincs.
5. Új gépi szabály csak hibás mintával, új funkció csak teszttel együtt.
6. Teljesítmény-PR: előtte/utána mérés azonos cellán és módban.
7. Beolvasztás naprakész ágról; piros `main` mellett csak javítás vagy visszavonás.

### 4.3. Mi mikor fut

| Kapu vagy csomag | Minden PR | Naponta (CI, ütemezett) | Kiadás |
|---|---|---|---|
| QG-CODE-01…03, QG-BUILD-01, `selftest:gates`, QG-SIM-01…02, QG-HAND-01…03, QG-RACE-01, hardverfüggetlen számlálók (W19 4.15) | igen | igen | igen; QG-HAND a tulajnál is |
| QG-AI-01, QG-STAB-03 | rövid készlet a `test:sim` 120 s-os keretében | teljes: 20×5, 20×20, SC-PIT-50, Fuzz-P, M-FUZZ | teljes |
| QG-STAB-01 | füstteszt | 10 perces futam | + D-REF |
| QG-STAB-02, -04 | kalibrációs jelenet + érintett autó | minden pálya, autó, profil (CI) | + D-REF, visszajátszás |
| QG-LEGAL-01, QG-HUD-01, QG-AUDIO-01 (gépi) | ha érintett | igen | + tulaj |
| QG-MEM-02 számlálói, QG-HAND-04 lépésszintű része | ha érintett | igen | igen |
| Hardveres kapuk (2.0) | — | — | teljes mátrix, minden pálya |
| QG-REG-01 | — | — | teljes |

Sprintzáráskor minden korábban PASS kapu újrafut, a hardveresek a tulajnál; hiányzó sorral a sprint HOLD. A napi futáshoz a `game-ci.yml` ütemezett indítót kap (a W01 4.10 bővítése). A gyorsmátrixot a W19-től a tulaj futtatja a `render/`, `sim/`, `assets/` vagy a `profiles.json` változása után; addig a sprint QG-PERF-01 mérése pótolja.

### 4.4. Arany-állományok frissítése

1. Arany csak **szándékos** változás miatt frissülhet; „a teszt piros volt" nem indok.
2. A kód-PR-ben a megnevezett arany-egyezés FAIL, ezért nem olvasztható be.
3. Külön arany-PR nyílik **a kód-PR ágára**: csak arany-fájl, előtte/utána kép vagy telemetria, ok.
4. Jóváhagyó: képnél és vezethetőségnél a tulaj, hash-nél a tesztelő; a szerző soha.
5. Az arany-PR a kód-PR ágába olvad; a kód-PR újrafut, és zölden kerül a `main`-re.

### 4.5. Ha regresszió van

| Lépés | Teendő |
|---|---|
| 1. Megerősítés | gépi kapunál ugyanaz a commit újrafuttatva; teljesítménynél A–B–B–A (7.3). Jelzési küszöb (W19): p95 > 5% **és** > 0,5 ms, p50 > 5%, hívásszám > 3%, heap > 5% romlás |
| 2. Megállítás | a kapu FAIL; a beolvasztás leáll |
| 3. Visszavonás | az okozó PR revertje **előbb**, a javítás utána; ha nem ismert, felező keresés |
| 4. Javítás, zárás | hibajegy (7.7), majd az 5. fejezet szerint, új PR-ban; zárható, ha a kapu PASS |

Ingadozó teszt 24 órán belül javítandó, vagy ADR-rel karanténba kerül (W01 10.); addig a kapuja HOLD.

### 4.6. Küszöb nem lazítható

- Küszöb, eljárás vagy környezet enyhítése csak méréssel indokolt ADR-rel és a tulaj jóváhagyásával; a `KOZOS_ALAP.md` 7. pontja és ez a fájl ugyanabban a PR-ban módosul.
- Lazítás a kihagyott minta, hosszabb előmelegítés, kisebb felbontás, kevesebb autó, rövidebb futam is.
- Szigorítani ADR nélkül lehet. Küszöb csak a `data/perf/budgets.json` vagy a `tools/gates.json` fájlból jöhet; kódba égetett szám hiba.

### 4.7. Visszaállás

| Szint | Hogyan |
|---|---|
| PR | `git revert` a megerősítés után azonnal; a kapuk újrafutnak |
| Sprint | a sprintfájl 10. fejezete; adat (pálya, profil, asset) a manifest előző változatára |
| Éles web | W20 4.10: `game/docs/release/ROLLBACK.md`; az első kiadásnál a régi játékra, később az előző telepítésre; `release.json` visszavonja a hibás buildet; ≤ 5 perc, próbával igazolva |
| UE-csomag | a korábbi csomag könyvtára érintetlen; a régi indítóval indul |

Kiváltó ok élesben: bármely P0 (fekete kép, indulási hiba, adatvesztés, összeomlási hurok) vagy bukott éles füstpróba. Kiadás után 14 napig a mentés-séma nem emelhető.

## 5. Hibajavítási protokoll: bukó teszt előbb, javítás utána

| # | Lépés | Kész, ha |
|---|---|---|
| 1 | Reprodukció a futó, azonosított builden | a lépéssor előhozza a hibát; gyakoriság (x/3), pálya, autó, profil, seed rögzítve |
| 2 | Bukó teszt a legalacsonyabb alkalmas szinten | a hibás kódon FAIL; az okot nevezi meg, nem a tünetet |
| 3 | Ok igazolása elkülönítéssel | egyetlen tényező megszünteti és visszahozza a hibát |
| 4 | Javítás az oknál | nincs kapcsoló, néma tartalék, kikapcsolt funkció |
| 5 | Ugyanaz a teszt változtatás nélkül | PASS; a teszt a regressziós csomag része |
| 6 | Szomszédos ellenőrzés | az érintett kapuk és a hibaosztály többi helye PASS |
| 7 | Lezárás | a hibajegyben a bukó és a zöld futás; a bejelentő ellenőrizte |

Reprodukció nélkül a hibajegy HOLD.

**Példa: DEF-046.** A projekt december 21-én lezárta: [ITERATION_LOG.md:3703] `APEX-P0DESK — desktop fekete téglalap`. A megnevezett ok a karosszériába húzott kamera volt, a javítás a kameratávolság: [index.html:41544] `Math.max(_camAllowed,3.4)`. A záró próba olyan beállításon futott, ahol a hiba javítás nélkül sem látszana: [ITERATION_LOG.md:3734] `QA SwiftShader + quality=low desktop viewporton`; `low` szinten a bloom nem fut ([index.html:44640] `cfg.quality!=="low"&&!IS_MOBILE)composer.render();`). A hiba megmaradt.

| Lépés | December | A protokoll szerint |
|---|---|---|
| Reprodukció | egy képernyőkép | nyolc autóirány: ötben 475–865 NaN képpont (fél felbontáson), a középső mező 95–100%-a közel fekete |
| Bukó teszt | nem volt | QG-STAB-04 FAIL, a forrásobjektum nevével |
| Ok | feltételezett | az alapérték-listából ([index.html:36905] `const physDefaults={clearcoat:0,`) kimaradt az anizotrópia iránya; a másolás ([index.html:36918] `phys.copy(m);`) definiálatlan értéket visz át, a képpont NaN, a bloom szétkeni |
| Zárás | képernyőkép `low` szinten | a két hiányzó mezővel ugyanaz a mérés 0 NaN képpont; közel fekete ≤ 6,0%: a téglalap eltűnt, a QG-STAB-02 2%-a így sem teljesülne |

A javítás a `main` ágban van (`699b8be`), de nincs élesítve; a DEF-046 az éles játékban a tulaj próbájáig (8.2, 0. sor) nyitott.

## 6. A tulaj öt panasza → hibák → kapuk → sprintek

| Panasz | Hibák | Bizonyító kapuk | Megoldó sprintek |
|---|---|---|---|
| 1. Fekete kép | DEF-046 (bizonyított ok), DEF-001…005 | QG-STAB-04, QG-STAB-02, QG-STAB-03; W15-G1, W15-G3, W12-G4 | W03, W05, W08, W11, W12, W14, W15 |
| 2. Lassú indulás, akadó rajt | DEF-006…010 | QG-LOAD-01, -02, -03; W03-G4, W09-G1 | W01–W05, W09, W15, W19 |
| 3. Rossz irányítás | DEF-011…017 | QG-HAND-01…04, QG-SIM-01, -02; W07-G1…G6, W08-G3 | W02, W05–W08 |
| 4. Elmaradó grafika | DEF-020…024, -026, -037 | QG-VIS-01, QG-VIS-02; W12-G1 | W01, W03, W11, W12, W14–W16, W19 |
| 5. Memória, CPU | DEF-027…031 | QG-PERF-01, -02, QG-MEM-01, -02; W19-G4, -G5 | W02, W04, W12, W14, W17, W19 |

Panasz akkor zárható, ha minden kapuja **és** a W20 4.11 megfelelő sora PASS; „rosszabb" ítélet itt nem fogadható el.

## 7. Kitölthető űrlapok

### 7.1. `result.json`

Web:

```json
{"schemaVersion":2, "sprint":"W14", "gate":"QG-STAB-04", "status":"PASS",
  "buildId":"a1b2c3d-20270115", "commit":"<40 jegyű SHA>", "timestampUtc":"2027-01-15T10:15:00Z",
  "profile":"D-REF", "browser":"<név és verzió>",
  "hardware":{"cpu":"","gpu":"","driver":"","ram":"","display":"","os":""},
  "scenario":{"id":"<azonosító>","track":"apex-oval","car":"apx-gt3","weather":"dry","camera":"chase","seed":1},
  "measurements":{"nonFinitePixels":0, "bloomGuardCount":0},
  "thresholds":{"nonFinitePixels":0},
  "runs":{"count":1}, "operator":"automata",
  "attachments":["matrix.csv"], "notes":""}
```

Teljesítménykapunál a `measurements`-ben mérési mód (`A`/`B`/`C`), p50/p95/p99 a teljes ablakra és `S1`-re; a `runs`-ban darabszám, medián, szórás.

UE: ugyanez a `ue5/Evidence/<sprint>/<kapu>/` alatt, kiegészítve (U01 12.2):

```json
{"engineVersion":"5.6.x", "target":"ApexMotorsport", "configuration":"Development", "rhi":"<a naplóból>",
  "packageManifestSha256":"<hash>", "launcher":"Run-Gate.ps1",
  "logScan":{"fatal":0, "ensure":0, "crash":0}, "buildLoop":1}
```

### 7.2. Mérési jegyzőkönyv (hardveres kapuhoz kötelező)

`Build és commit __ | Profil és tényleges gép __ | Böngésző és indítókapcsolók szó szerint __ | Mérési mód A/B/C __ | Megjelenítési út __ | Kijelző Hz __ | Környezet, telefonnál °C és töltöttség __ | Mátrix vagy cellák __ | Eltérés a protokolltól __ | Mérő, dátum __`

### 7.3. A–B–B–A mérőlapok

**Teljesítmény** — egy ülés, egy gép; A = alap, B = jelölt:

| Futás | p50 | p95 | p99 | Hívás | Heap |
|---|---|---|---|---|---|
| 1. A | | | | | |
| 2. B | | | | | |
| 3. B | | | | | |
| 4. A | | | | | |

Megerősített regresszió: mindkét B rosszabb mindkét A-nál a zajsávon (a 4.5 jelzési küszöbén) túl.

**Vezetés** — ugyanaz a vezető, autó, pálya, körülmény; változatonként három érvényes kör, a két blokkban együtt:

| Blokk | Köridők | Hibák oka | Korrigálható? (0–3) | Fék utáni visszaállás |
|---|---|---|---|---|
| 1. A | | | | |
| 2. B | | | | |
| 3. B | | | | |
| 4. A | | | | |

`Eszköz __ | Segédcsomag __ | Bemelegedési idő __ | Vezethetőségi pont 0–3 __ | Választott változat __`. A köridő átlaga nem dönt.

### 7.4. Futamlap

`Dátum __ | Build __ | Pálya/változat __ | Autó/osztály __ | Bemenet __ | Időjárás __ | Kamera __ | Profil/megjelenítő __ | Felbontás/skála __ | Kontrollfutam __ | Kézi/automata __`

Pályánként, tételenként státusz és bizonyíték:

`alapindítás friss profillal __ | teljes kör __ | rajt + AI __ | száraz és nedves __ | követő és belső nézet __ | kézi eszközprofil __ | p95 / p99 __ | kidolgozott környezet __`

### 7.5. Pályakártya (`docs/track-cards/<pálya>.md`)

1. Azonosítók: a futamlap fejléce + commit, gép. 2. Képek: MK-1 rajtrács, MK-2 kiemelt kanyar bejárata, MK-3 kijárata, MK-4 gyors szakasz, MK-5 aluljáró, MK-6 boxbejárat (a `harbor-night` szerint; más pályán a pályaadat mérőkamerái) × két nézet × két változat. 3. Teljes kör felvétele. 4. Nézetek: megvilágítás, texel-sűrűség, túlrajzolás. 5. Mérések. 6. Pontozólap és kizáró okok (7.6). 7. Eredmény: PASS / HOLD / FAIL. Ha csak a kiemelt szakasz jó: HOLD (előnézet).

### 7.6. Látvány-pontozólap (a tulaj tölti ki)

0 hiányzó · 1 prototípus · 2 vállalható valós játék · 3 elért saját referencia

| Tengely | A 2-es szint | Pont (kiemelt / nappali) | Bizonyíték | Konkrét jó vagy hibás részlet |
|---|---|---|---|---|
| Felület | mikro- és makroszerkezet, festés, gumicsík; nedvesen eltérő érdesség | / | | |
| Világítás | olvasható kulcsfény, stabil árnyék, az út sehol nem fekete | / | | |
| Környezeti identitás | három réteg végig jelen; 2–3 felismerhető hely | / | | |
| Jármű és nézet | W14 szerinti autó, szabad kilátás, élő műszerfal | / | | |
| Mozgási stabilitás | nincs zavaró villódzás, a költségvetés teljesül | / | | |
| Vezethetőség | féktáv és ív olvasható; a W07 próbái teljesülnek | / | | |

Kizáró ok: ☐ hiányzó vagy hibás shader ☐ foltos ütközés ☐ olvashatatlan sötét kép ☐ rossz indító ☐ nem a futó build képe.

### 7.7. Hibajegy

`Azonosító __ | Súly P0/P1/P2 __ | Build __ | Pálya, hely __ | Autó __ | Időjárás __ | Kamera __ | Profil __ | Eszköz, segédek __ | Seed/napló __`
`Egy mondatban: __ | Lépések: __ | Elvárt: __ | Tényleges, mért értékkel: __ | Gyakoriság (x/3): __ | Utolsó jó build: __`
`Ok: ☐ hipotézis ☐ elkülönítéssel igazolt __ | Bukó teszt: __ | Zöld futás: __ | Sértett kapu: __ | Bejelentő ellenőrizte: __`

### 7.8. Sprint-záró jegyzőkönyv

| Blokk | Kitöltendő |
|---|---|
| Fejléc, feladatok | sprint, build, dátum, felelős; T-azonosító, PR, bizonyíték |
| Kilépési kapuk | kapu, státusz, `result.json`, mérő |
| Regresszió | minden korábban PASS kapu új státusza |
| Arany-változás | fájl, ok, jóváhagyó — vagy „nincs" |
| Nyitva | P0 és P1 jegyek; tulajra váró kapu, parancs, idő |
| Döntés | **PASS** (minden kapu és regresszió PASS) / **HOLD** (csak tulajra váró sor hiányzik) / **FAIL** |

A `plans/README.md` állapottáblája ugyanabban a PR-ban frissül. HOLD sprint után a következő akkor indul, ha a belépési kapui engedik; kiadás HOLD-dal csak a tulaj írásos elfogadásával, FAIL vagy NOT RUN mellett soha.

## 8. A tulaj gépén futó mérések

### 8.1. Minden alkalommal

1. Telepítve: Git, Chrome, a `game/.nvmrc` szerinti Node. `git fetch`, majd `git checkout <a PR-ban megadott commit>`.
2. Asztali gép: hálózati áram, nagy teljesítményű energiaséma, minden más bezárva. Telefon: töltő és tok nélkül, ≥ 50% töltöttség, 50% fényerő; a játékot az előnézeti címről vagy `adb reverse`-szel tölti (W19 4.2).
3. `cd game`, `npm ci`, a W04 után `npm run assets:pull`.
4. Futtasd a táblázat parancsát; gépi mérés közben ne nyúlj a géphez. A FAIL is hasznos eredmény, ne ismételd zöldig.
5. Küldd vissza **mindig** a `game/evidence/<sprint>/` mappát és a 7.2 jegyzőkönyvet, külön ágon vagy a PR-hoz csatolva.

### 8.2. Ütemterv

| # | Mikor | Mit | Parancs (`npm run gate --` után) | Ezen felül |
|---|---|---|---|---|
| 0 | most | DEF-046: ez-e az ok, és megszűnt-e | élesítés **előtt** az éles cím `?nopbrcar=1` végződéssel; a `699b8be` élesítése **után** kapcsoló nélkül, `auto` minőségen: látszik-e a fekete téglalap? | két válasz, két kép |
| 1 | W01 | legacy-alapvonal (kb. 30 perc) | `game/tools/legacy-baseline/` útmutatója | — |
| 2 | W03 | render-ADR, előmelegítés, arany-képek | `all --sprint W03 --profile D-REF`, majd `D-MIN`, `M-REF` | — |
| 3 | W04, W05 | asset-betöltés; a két kontrollpálya arany-képei | `QG-LOAD-02 --sprint W04 --profile D-REF`; `all --sprint W05 --profile D-REF` | — |
| 4 | W07 | késleltetés; A–B–B–A (kb. 30 perc) | `QG-HAND-04 --profile D-REF`; 7.3 űrlap | űrlap |
| 5 | W08–W10 | kamera arany-képek, falpróba; kézi futam | `all --sprint W08 --profile D-REF`; 7.4 űrlap | futamlap |
| 6 | W11–W13 | fény, utófeldolgozás, eső | `all --sprint W11` (W12, W13) `--profile D-REF`, majd `M-REF` | pontok |
| 7 | W14–W16 | autók és pályák: kártya, teljesítmény, memória | `all --sprint W14` (W15, W16) `--profile D-REF`, majd `M-REF` | pályakártyák |
| 8 | W17–W18 | HUD-költség; hallgatási lista | `all --sprint W17`; 15 pont fejhallgatóval | lista |
| 9 | W19 | teljes mátrix (profilonként kb. 3,75 óra), 20 perc memóriafutam, 30 perc hő-próba | `all --sprint W19 --profile D-REF`, `D-MIN`, `M-REF` | — |
| 10 | W20 | teljes kapusor, összevetés, visszaállási próba | `all`, mindhárom profilon | aláírt kiadási jegyzőkönyv |
| 11 | W19 után, beolvasztásonként (4.3) | gyorsmátrix | `QG-PERF-01 --profile D-REF` a gyorsmátrix-leíróval (T-W19-03) | `history.jsonl` új sora |

**UE-sáv** (T-REF, PowerShell, a repó gyökeréből): először `ue5/Tools/Gates/Get-ApexEnvironment.ps1`, majd kapunként ugyanonnan `Run-Gate.ps1 -Gate <azonosító>`. Vissza: `environment.json` és `ue5/Evidence/<sprint>/<kapu>/`. Csak ezen a gépen adható ki: U01-G1…G4, G8 · U02-G2…G10 · U03-G6…G10, a G3 és a G4 gépi fele · U04-G2…G10 · U05-G3…G10, a G2 csomag-része · U06-G2…G10. Hiányzó eszköz sora NOT RUN.

## 9. UE-megfelelők: miben más az UE-sáv

| Szempont | Web | UE5 |
|---|---|---|
| Futtató | `npm run gate` | `Run-Gate.ps1`; végzetes hiba a naplóban 0 kilépési kóddal is FAIL |
| Determinizmus | bitre azonos hash (QG-SIM-01) | **tűréses** egyezés (U02-G8): négy képkocka-korlát × 3 ismétlés; fékút szórása ≤ 1%, yaw 63% ideje ≤ 1 fizikai lépés, oldalgyorsulás-csúcs ≤ 2%. Bitre azonos hash csak az `ApexCore` CI-tesztjeiben |
| Mit igazol a CI | a teljes szimulációt | csak az `ApexCore` logikáját, sémákat, elemzőket |
| Mért build | a buildelt csomag | csomagolt build, `packaged` címkéjű kép |
| Gép | D-REF, D-MIN, M-REF | T-REF: a tulaj Windows + RTX gépe |

| Globális kapu | UE-kapu | Eltérés |
|---|---|---|
| QG-HAND-01…04 | U02-G3…G6; végleges autókkal U05-G3 | küszöb azonos; a lépés a rögzített fizikai lépés |
| QG-RACE-01 | U03-G3 | azonos esetek, CI + szkriptelt gépi futás |
| QG-AI-01 | U03-G9, U05-G9; U06-G8 | 12 autó, 3 kör; az U06-ban 20 autó, 5 kör |
| QG-SIM-01, -02 | U02-G8, U03-G8 (gép), U03-G5 (CI); -02: U06-G2 | lásd fent; -02: elmaradt fizikai lépések |
| QG-PERF-01 | U04-G6, U05-G9; U06-G2 | a D-REF számai, T-REF gép, B mód; az `ultra` szint 28 / 33,3 / 50 ms |
| QG-PERF-02 | U06-G2 (naplózva) | a webes küszöb nem vihető át; az UE-küszöb a tulaj döntése |
| QG-STAB-02…04 | -02, -04: U04-G5; mind: U05-G4; -04: U06-G8 is | küszöb azonos + legnagyobb fekete téglalap ≤ 0,5%; -04: négy szint, `mobile` nincs |
| QG-STAB-01 | U05-G10, U06-G8 | `console.error` helyett végzetes hiba és hibaszintű `LogApex*` sor |
| QG-LOAD-01…03 | U06-G5; az idő-fél U03-G4, U05-G7 | a számok azonosak; lemezről tölt |
| QG-MEM-01, -02 | U06-G4 | JS heap helyett folyamatmemória és VRAM-keret |
| QG-VIS-01 | U04-G9, U05-G8 | labor-szakasz, majd négy pálya |
| QG-HUD-01, QG-AUDIO-01, QG-LEGAL-01 | U05-G5, U05-G6, U05-G2 | UMG-téglalapok; valós idejű felvétel; csomag-jegyzék |
| QG-REG-01 | U06-G9 | az U-kapuk újrafuttatva, tűréses arany-telemetriával |
| QG-CODE-01…03, QG-BUILD-01, QG-VIS-02 | nincs kijelölt megfelelő | a kódot és a fordítást az U01-G1…G7 őrzi; arany-kép kapu nincs |

UE-eredmény webes kaput nem zár, és fordítva.

## Függelék: a sprintek kapu-indexe (gépi kivonat)

<!-- KAPU-INDEX KEZDET -->

256 kapusor a 26 sprintfájl 8. fejezetéből. A részletes mérés és a bizonyíték helye mindig a sprintfájlban van; eltérés esetén a sprintfájl és a KOZOS_ALAP az irányadó.


**U01**

| Kapu | Mérőszám | Küszöb |
|---|---|---|
| U01-G1 | Editor-cél fordítása | 0 hiba; a figyelmeztetések listája csatolva |
| U01-G2 | Game-cél fordítása | 0 hiba Development és Shipping konfigurációban |
| U01-G3 | csomagolt indítópálya | elindul; `APEX_BUILD_ID=` és `APEX_BOOT_OK` a naplóban; 60 s után 0 kóddal kilép; nincs végzetes hiba vagy összeomlási nyom; a feloldott kulcsértékek a 4.5 szerint |
| U01-G4 | motor-automatizált minták | minden teszt lefut, 0 bukás |
| U01-G5 | `ApexCore` Linuxon | minden teszt zöld a CI-ben |
| U01-G6 | azonosítók és nevek | 0 régi azonosító a megfeleltetési táblából; 0 tiltott szó kódban, konfigurációban, assetnévben |
| U01-G7 | repó-higiénia | minden bináris LFS alatt; nincs melléktermék a repóban |
| U01-G8 | kiadási jegyzőkönyv | minden mező kitöltve az indítópálya buildjére, bizonyíték-hivatkozással |

**U02**

| Kapu | Mérőszám | Küszöb |
|---|---|---|
| U02-G1 | `ApexCore` tesztek | minden zöld |
| U02-G2 | kalibráció és nyugalom | K-1…K-4 ≤ 10%, K-5 ≤ 15%; M-REST: elmozdulás ≤ 1 cm, sebesség ≤ 0,02 m/s, négy kerék a talajon; M-ROLL: elhúzás ≤ 0,2 m / 200 m |
| U02-G3 | lépcsős kormányválasz (GT3, 120 km/h, száraz) — QG-HAND-01 | yaw-ráta 63%-a 80–180 ms alatt; túllövés ≤ 15% |
| U02-G4 | fékút (GT3, száraz) — QG-HAND-02 | 200 → 0: 90–115 m; 100 → 0: 25–32 m |
| U02-G5 | tartós oldalgyorsulás (GT3, 150 m sugár) — QG-HAND-03 | 1,5–2,0 g |
| U02-G6 | késleltetés és kettős szűrés — QG-HAND-04 | a beolvasás képkockájától az első fizikai válaszig ≤ 1 fizikai lépés (a beolvasás előtt legfeljebb 1 képkocka várakozás); `applied` − `shaped` ≤ 0,02 egy lépés után |
| U02-G7 | osztály-célsávok | a Formula és a Hyper a W06 4.9 minden sorában a sávon belül |
| U02-G8 | képkockasebesség-függetlenség | 4 korlát × 3 ismétlés: fékút szórása ≤ 1%; yaw 63% ideje ≤ 1 fizikai lépés eltérés; oldalgyorsulás-csúcs ≤ 2% |
| U02-G9 | Labor A és telemetria-séma | a leadandók teljesek (12.2); a fájlok a sémának megfelelnek; nincs eszköz-sorozatszám |
| U02-G10 | kézi próba és stabilitás | A–B–B–A jegyzőkönyv változatonként 3 érvényes körrel; 10 perc alatt 0 végzetes hiba; telemetria be/ki p95 ≤ 0,3 ms |

**U03**

| Kapu | Mérőszám | Küszöb |
|---|---|---|
| U03-G1 | `ApexCore` tesztek (pálya, kapu, bíró, profil, AI) | minden zöld; a kvíz 18 m; a fékpélda 29,6 m/s; 0 halomfoglalás lépésenként |
| U03-G2 | pályaadat-lánc | mindkét pályán 0 validátor-hiba; C-1…C-9 zöld; megfogott hibás minták = minták száma; oda-vissza < 1 cm; ívhossz-hiba < 0,1%; újragenerálva bitre azonos |
| U03-G3 | körérvényesítés negatív tesztjei — QG-RACE-01 | N-1…N-5: mind helyesen elutasítva; N-6 (pozitív kontroll): a visszahelyezés köre érvénytelen, a következő tiszta kör érvényes — 6/6 helyes ítélet; a három gyakorlókörből pontosan egy érvényes |
| U03-G4 | időmérés és rajt | CI: ≤ 1 ms eltérés az analitikus áthaladási időtől; a lámpák időzítése lépésre pontos. Gép: a bíró és a telemetriából újraszámolt áthaladási idő eltérése ≤ 1 ms minden kapun; a visszaszámlálás hossza a beállított idő ± 50 ms; a `Countdown` csak az első megjelenített képkocka után indul; a `LightsOut` előtt 0 autó mozdul 0,3 m-nél többet |
| U03-G5 | logikai futam helyettesítő modellel | SC-RACE-20x5: 0 beragadt, 0 visszahelyezett, minden kör érvényes, érintések átlaga ≤ 2 autónként; SC-DET: azonos futamnapló-hash 3 futásban; SC-SKILL: a 100%-os AI köre a jósolt köridő 3%-án belül, a képesség monoton; SC-NOBAND: azonos AI-köridők; SC-CROSS, SC-PIT, SC-RECOVER zöld |
| U03-G6 | épített pálya (két szint) | az építő második futása 0 módosított assetet naplóz; a felszín és az adat eltérése < 1 cm 10 000 ponton; R-SURF: a kerekenkénti `surface_id` a zónaadattal 100%-ban egyezik a zónahatároktól 0,5 m-nél távolabb (a határsávban az eltérés feljegyzendő, nem bukás); a szint `TrackVersion` bélyege egyezik; ismeretlen pályaazonosítóra kontrollált hiba |
| U03-G7 | rajtrács | 12/12 autó a rajthelyén: eltérés ≤ 0,10 m és ≤ 1,0°; nyugalom ≤ 2,0 s-on belül; 0 érintkezés a `LightsOut` előtt; a játékossal az 1., a 6. és a 12. helyen is |
| U03-G8 | azonos autó, képkockasebesség-függetlenség, profil | R-EQ: a sebesség eltérése ≤ 1%, a yaw-rátáé ≤ 2%; R-FPS: a négy korlát köridő-átlagainak terjedelme (legnagyobb − legkisebb) az átlag ≤ 1%-a; B-SPEED: a 100%-os AI köre a mért burokból jósolt köridő 3%-án belül, és minden fékzónában a belépő sebesség ≤ a profil 103%-a |
| U03-G9 | 12 autós, 3 körös futam — QG-AI-01 | 0 beragadt autó, 0 teleport, minden kör érvényes, az AI ugyanazt a fizikát használja; mindkét pályán, pályánként 3 futás (seed 1–3); érintések átlaga ≤ 2 autónként; a futam `Results` állapotba jut |
| U03-G10 | Labor B és kézi próba | a 12.3 leadandói teljesek; a három gyakorlókör a beírt várt eredménnyel egyezik; futam a 12. helyről 3 körön; 10 perc alatt 0 végzetes hiba |

**U04**

| Kapu | Mérőszám | Küszöb |
|---|---|---|
| U04-G1 | `ApexCore` és Python-eszközök tesztjei | minden zöld; a detektor önpróbája a 30%-os fekete négyzeten a várt módon bukik |
| U04-G2 | feloldott szintek és lezárt döntések | mind a négy szinten a dump 100%-ban egyezik a várt táblával; 0 ismeretlen változó; 0 forrás nélküli sor; friss profillal az alapszint `high`; ADR-U06 és ADR-U07 mérési táblával; a hangolási napló minden sora egyetlen vezérlőt változtat |
| U04-G3 | mesteranyagok | validátor: 0 sértés a W11 tartományaival (aszfalt fémessége 0; száraz alapszín-fénysűrűség 0,04–0,12; száraz érdesség 0,6–0,95; csatornapróba hibátlan; lakkréteg az aszfalton nincs; 0 számbiztonsági sértés, minden paraméter véges); a szándékosan hibás minták mindegyike elutasítva; texel-sűrűség: a közeli felület ≥ 95%-a a szabvány 2×-es sávjában (W11-G5) |
| U04-G4 | vízállapot: a két kimenet egyezése | W-GRID: 1000 pontból 0 eltérés a zónahatártól 0,25 m-nél távolabb (a W13-G1 megfelelője); kép-ellenpróba: a 200 tócsa-képpontból 0 olyan, amely alatt a zónahatártól 0,5 m-nél távolabb nem `standing_water` van; W-4x2: 16/16 kombináció helyes; átlépéskor a kerekek váltási időkülönbsége a tengelytávból, a nyomtávból és a sebességből számított értéktől ≤ 2 fizikai lépéssel tér el (két esemény, egyenként 1 lépés mintavételi bizonytalanság); érintkezésvesztés 0; W-KERB: a rázókövön lévő kerék naplójában `wet_kerb`, a többiében a saját felülete; a mért tapadási profil mindhárom zónára megvan, eltérése a névlegestől ≤ 10%; merőleges átlépés után 50 m-en az oldalirányú eltérés ≤ 0,05 m (az U02 M-ROLL arányából: 0,2 m / 200 m); tükrözően sima arány 10–45% (W13-G7) |
| U04-G5 | sötét kép és hibás képpont — a QG-STAB-02 és a QG-STAB-04 megfelelője | V-RUN, mindkét nézet. Nappali kontroll: képkockánként ≤ 2% közel fekete képpont a kép középső 60%-ában, egyetlen képkocka sem > 10%. Éjszaka, nedvesen: ≤ 2% / képkocka, pilótaszem nézetben a kilátási maszkon belül (W13) **és** V-LINE: minimum ≥ 25, megvilágított zónában 60–110 (W15-G3). Mindkét változatban: a legnagyobb fekete téglalap ≤ a teljes kép 0,5%-a (levezetés: 12.4); nem véges képpont 0 a V-RUN-on és a V-NAN minden irányában, az őr önpróbája után; jelzőszín 0%; kiégett folt ≤ 1% |
| U04-G6 | képkockaidő — a QG-PERF-01 megfelelője | T-REF, 1920×1080, `high`, nedves éjszaka, 12 autó, követő és pilótaszem nézet, B mód, bekapcsolt dinamikus felbontás: **p50 ≤ 12 ms, p95 ≤ 16,7 ms, p99 ≤ 25 ms** a teljes ablakra, az `S1`-re és az `A`-ra; a skála időátlaga ≥ 90%, a minimumon ≤ 1% idő, nincs 100 ms fölötti köz (W19-G3); öt ismétlés p95-értékének relatív szórása ≤ 5% (W19-G1); a 4.10 költségkerete teljesül |
| U04-G7 | eső és permet | álló autónál, `v_0` alatt és száraz zónán a kibocsátás 0; az élő részecskék száma soha nem lépi túl a szint keretét (W13-G4); GPU-többlet ≤ 1,5 ms (W13 4.11); az A4 fedett szakaszán 0 esőrészecske és `W` = 0 (W13-G6); olvashatósági távolság éjszaka a 12 autós mezőny mögött ≥ 30 m, a nappali kontrollon ≥ 100 / ≥ 60 / ≥ 40 m (W13-G5); az elöl haladó esőlámpája a V-VIS-2 minden világító fázisú képkockáján kimutatható |
| U04-G8 | mozgási stabilitás, szabályozás, expozíció | szellemkép ≤ 2 képpont rögzített és dinamikus skálával (W12-G1); a skála álló terhelésnél ≤ 3 irányváltás / 30 s és ≤ 5 százalékpont terjedelem (a W12-G3 megfelelője); a szürke kártya eltérése ≤ 8 egység a HUD-, az égbolt- és a nézetváltás-próbán, V-CAL nappal 110–128 (W11-G2) |
| U04-G9 | Labor C és pályakártya — a QG-VIS-01 megfelelője | a 12.2 leadandói teljesek; a pályakártyán **mind a hat tengely ≥ 2, kizáró ok nélkül**, kizárólag `packaged` képekből; a tulaj pontoz |
| U04-G10 | címke-fegyelem és szintmátrix | a bizonyítékok 100%-a érvényes metaadattal és címkével; a pályakártyán 0 nem `packaged` kép; mind a négy szinten teljesülnek az U04-G5 feltételei (a QG-STAB-04 is minden szintet kér), és `low` szinten is ≥ 30 m az olvashatósági távolság; a szintek képkockaideje feljegyezve |

**U05**

| Kapu | Mérőszám | Küszöb |
|---|---|---|
| U05-G1 | `ApexCore` tesztek és eszközök | minden zöld; elrendezés 6 méret × 3 nyelv: 0 túlcsordulás, 0 átfedés, fedés ≤ 12% (1280×720); szövegtábla-lefedettség 100% (hu, en); a négy pályán az U03 validátora 0 hibát ad; SC-PIT-12 mind a négy pályán: holtpont 0, sebességtúllépés 0; `check_dressing.py`: 0 hiba |
| U05-G2 | licenc-nyilvántartás — QG-LEGAL-01 | minden kiadott assethez terjesztést engedő bejegyzés (párosítatlan csomagelem 0); nincs licenc nélküli valódi márka (tiltott-szó találat 0) |
| U05-G3 | autó-átvétel (3 autó) | modell ↔ adat ≤ 1 cm; kerék-forgáspont ≤ 2 mm; M-REST, M-ROLL, K-1…K-5 az U02-G2 küszöbeivel; `apx-gt3`: U02-G3…G6 (QG-HAND-01…04); `apx-formula`, `apx-hyper`: U02-G7 és U02-G6; mindhárom: U02-G8; a burok az új mérésből generált |
| U05-G4 | belső nézet, kamera, képpont-őr (3 autó) — QG-STAB-02, -03, -04 | középső 60%-os képmezőben képkockánként ≤ 2% közel fekete képpont, egyetlen képkocka sem > 10%; a legnagyobb fekete téglalap ≤ a kép 0,5%-a; nem véges képpont 0, autónként nyolc irányból, két nézetben, mind a négy szinten és minden LOD-dal, valamint a négy pálya `C-LAP50` képsorán; kamera ≥ 0,30 m minden átlátszatlan ütközőtől, minden képkockán és kameramódban (belső nézetben a saját autó ütközőteste nélkül, a belső felületektől ≥ 0,15 m — 4.7); kabin-takarás 25–45% (zárt), 10–30% (formula); a szélvédő-kúp szabad; szempont-eltérés ≤ 1 cm; tükör ≤ 0,8 ms, szélvédő-csepp ≤ 0,4 ms; olvashatósági távolság esős belső nézetben ≥ 30 m |
| U05-G5 | HUD — QG-HUD-01 | 1280×720-on fedés ≤ 12%, nincs csonkolt szöveg, minden kijelzett érték mögött élő adat; hat méreten, két nyelven és ál-nyelven 0 túlcsordulás, 0 átfedés, 0 csonkolás; kijelzett idők ↔ futamnapló: 0 eltérés; nem támogatott rendszer felcsatolt eleme 0, letiltott elem ok nélkül 0; rajtlámpa: HUD, versenybíró, 3D rajtkapu ±1 képkockán belül; HUD ≤ 0,3 ms ütemenként, be/ki p95-változás ≤ 0,5 ms |
| U05-G6 | hang — QG-AUDIO-01 | nincs kattanás/klippelés, a motorhang követi a fordulatot és terhelést, a hangforrások száma a költségvetésen belül — mérve: csúcs ≤ −1 dBFS; nem véges minta 0; szakadás 0; minden hurok kattanásmentes illesztésű; a limiter az idő 95%-ában ≤ 3 dB-t fog; hangmagasság monoton, ugrás a réteghatárokon ≤ 3%; a terhelt réteg aránya a terheléssel monoton nő; valódi forrás ≤ 48, ellenfél-motor ≤ 6, a forrásszám 10 perc után nem nő; betöltött minta ≤ 64 MB; az eső be/ki az `engine_player` szintjét ≤ 1 dB-lel változtatja; váltáshangok száma = tényleges váltások száma; a hallgatási lista mind a 15 pontja „megfelel" |
| U05-G7 | rajt, box, hurok, mentés | négy hibamód: a feloldás és a rajtesemény eltérése 0 fizikai lépés; visszaszámlálás a beállított idő ± 50 ms; box mind a négy pályán: megállás ±0,5 m / ±0,3 m, AI-sebességtúllépés 0, holtpont 0; három hurok: dupla bemenet 0, beragadt állapot 0; minden képernyő billentyűvel és kontrollerrel elérhető, visszaúttal; a menüben a csomag `APEX_BUILD_ID=` értéke látszik; ismeretlen azonosító: hibaképernyő + naplósor, a kontrollpálya nem töltődik be; mentés: az arany-fájlok betöltődnek, átírt név után elveszett rekord 0; friss profil: `track=apex-oval`, `fallback=0`, a próba után a tulaj mentése bitre azonos |
| U05-G8 | pályakártya (4 pálya) — QG-VIS-01 | tengelyenként ≥ 2, kizáró ok nélkül (a tulaj pontoz); a kártya teljes: 6 mérőkamera × 2 nézet × 2 változat = 24 kép és egy teljes kör felvétele; a `C-LAP50` képsor minden képén jelen van a közeli réteg; aszfalt-fényesség a legsötétebb szakaszon ≥ 25, éjszakai változaton a megvilágított zónában 60–110; kiégett folt ≤ 1%; nedves kiemelt változaton a tükrözően sima arány 10–45% |
| U05-G9 | futammátrix (4 pálya × 8 sor, a 12.2 szerint rögzített autóval) | minden sor PASS; rajt + AI: 0 beragadt autó, 0 teleport, minden kör érvényes, valódi (nem mag-) burokkal; mindhárom mérősáv „vezethető" vagy „tiltott" ítéletű; teljesítmény: p50 ≤ 12 ms, p95 ≤ 16,7 ms, p99 ≤ 25 ms |
| U05-G10 | kézi futam és stabilitás | pályánként egy jegyzőkönyvezett, 3 körös kézi futam, a kontrollpályán álló rajt és egy teljes kézi kör; 10 perces futamban végzetes hiba 0, hibaszintű `LogApex*` sor 0; a látvány nélküli kör teljesíthető |

**U06**

| Kapu | Mérőszám | Küszöb |
|---|---|---|
| U06-G1 | eszközök és logika motor nélkül | minden teszt zöld; a hibás minták 100%-a megfogva; a figyelő önpróbája mindkét mesterséges romlást jelzi (W19-G8); anonimizáló: 20/20 minta tiszta; textúra-medence ≤ 90% pályánként és szintenként |
| U06-G2 | képkockaidő — QG-PERF-01 | 90/90 cella `low`, `medium`, `high` szinten: **p50 ≤ 12 ms, p95 ≤ 16,7 ms, p99 ≤ 25 ms** a teljes ablakra és az `S1`-re; `ultra` 90/90: 28 / 33,3 / 50 ms; KM-1, -2, -4 ugyanígy; felbontás-skála időátlaga a szint alapértékének ≥ 90%-a, minimumon ≤ 1% idő, kihagyott képkocka ≤ 1% a 4.2 zárolt futásain, nincs 100 ms fölötti köz (W19-G3); `low` szinten 0 eltűnt kritikus elem (4.5); ismétlések szórása ≤ 5% (W19-G1); a 4.4 költségtételei |
| U06-G3 | streaming és HLOD (ADR-U10) | S-1…S-4 és KM-3 mind az öt, S-5 a négy versenypályán: leghosszabb képkocka ≤ 50 ms; késett elem 0 meleg gyorsítótárral; hidegen sincs lyuk vagy fekete folt (W16-G1); S-HOLE: 0 hézag; kritikus réteg 100%-ban mindig betöltött; B esetén váltási hiba ≤ 2 képpont, fényesség-ugrás ≤ 8 egység (W16-G4), cellánként ≤ 3 rajzolási hívás; döntési tábla mind az öt pályára |
| U06-G4 | memória — QG-MEM-01, -02 | MEM-20: VRAM ≤ 6,5 GB, folyamat ≤ 8 GB; 2.→20. perc: ≤ 50 MB / ≤ 50 MB; a mátrix VRAM-csúcsa szintenként ≤ 4,5 / 4,5 / 6,5 / 10,5 GB; 10 újraindítás + 10 pályaváltás: élő foglalás ≤ 5 MB, háló- és textúraszám változatlan; a szivárgás-mátrix minden számlálója 0 |
| U06-G5 | betöltés — QG-LOAD-01…03 | menü: hideg ≤ 4,0 s, meleg ≤ 1,5 s; rajtrács mind az öt pályán: hideg ≤ 6,0 s (a medián és az első helyen mért érték is), meleg ≤ 2,5 s, játékszál-blokk ≤ 100 ms; visszaszámlálás mind az öt pályán: beállított idő ± 50 ms, p95 ≤ 20 ms, mindig a `first_frame_presented` után; az első 300 képkocka ≤ 33,3 ms; KM-5 ≤ 1,5 s |
| U06-G6 | Shipping-csomag | 0 csomagolási hiba; cook-zártság: 0 hiányzó, 0 váratlan, 0 `Dev`; jegyzék 100%-ban sha256-tal, ellenőrzés 0 eltéréssel; párosítatlan licencelem 0; ≤ 6,0 GB, pályánként ≤ 0,6 GB; kevert futtatható fájl: a játék nem indul |
| U06-G7 | alapindító és szintválasztás | DL-próba 3/3: `switches=0`, a jelölt azonosítója, `track=apex-oval`, `level=high`, mindkét `fallback=0`, `APEX_EXIT clean`; mind az öt pálya a menüből betöltődik; profil-visszaállítás 100% hash-egyezés; P-ISO lefutott, a profil tényleges helye és közössége rögzítve |
| U06-G8 | stabilitás és összeomlás — QG-STAB-01, QG-STAB-04, QG-AI-01 | teljes mátrix + STAB-60: jelölten 0 végzetes hiba és 0 `APEX_ERROR:` sor; ikren 0 sikertelen ellenőrzés, 0 hibaszintű `LogApex*` sor, 0 nem véges képpont (öt pálya, három autó, négy szint); RACE-20x5 10/10: 0 beragadt autó, 0 teleport, minden kör érvényes, azonos fizika (R-EQ az ikren); összeomlás-próba 3/3: jelentés elkészül, ítélet FAIL, hívási lánc feloldva, személyes adat 0, kimenő hálózati kapcsolat 0 |
| U06-G9 | regresszió-zár — QG-REG-01 | az U01–U05 mind a 48 kapuja újrafuttatva PASS a jelölt commitján (hiányzó bemeneti eszköz sora a 4.14 szerint); P-TWIN ≤ 1%; arany-telemetria tűrésen belül; a két kontroll hash-e változatlan; 0 lazított küszöb |
| U06-G10 | Labor D, kiadási mátrix, jegyzőkönyv | a 12.3 leadandói teljesek, ellenpróba ≥ 1; 40/40 cella kitöltve, 0 FAIL, NOT RUN csak hiányzó eszköznél, HOLD csak írásos elfogadással; a jegyzőkönyv 12/12 mezője érvényes bizonyítékkal; visszaállás ≤ 5 perc, ép mentéssel; a tulaj aláírt döntése |

**W01**

| Kapu | Mérőszám | Küszöb |
|---|---|---|
| QG-CODE-01 | típus- és lint-hibák | 0 |
| QG-BUILD-01 | reprodukálható build tiszta klónból | két build azonos; azonosító = git SHA |
| QG-STAB-01 | konzolhiba és nem kezelt hiba az üres oldalon | 0 |
| W01-G1 | a CI a gyökérből fut és kötelező | mind a hat feladat lefut egy PR-on; ágvédelem beállítva |
| W01-G2 | minden gépi kapu tud bukni | `selftest:gates` zöld, minden szabályhoz van minta |
| W01-G3 | a legacy érintetlen | a tiltott útvonalakon 0 változás a `901104b` óta |
| W01-G4 | előnézeti telepítés | a PR előnézeti címe a fejcommit azonosítóját mutatja |
| W01-G5 | legacy-alapvonal | három pálya mérése és arany-képei rögzítve D-REF gépen |

**W02**

| Kapu | Mérőszám | Küszöb |
|---|---|---|
| QG-SIM-01 | állapot-hash egyezés | bitre azonos SC-DET-01…03-ban |
| QG-SIM-02 | szimulációs idő lemaradása ≤ 100 ms-os képkockáknál | 0 eldobott lépés |
| QG-CODE-02 | lefedettség a `core` alatt | ≥ 85% sor, ≥ 75% ág |
| QG-CODE-03 | szerkezeti korlátok | 0 sértés |
| W02-G1 | allokáció a ciklus útvonalán | 0 objektum/képkocka állandósult állapotban |
| W02-G2 | szivárgás 100 újraindítás után | minden számláló a kiindulási értéken |
| W02-G3 | átmenet-tábla lefedése | 100% állapot × esemény |
| W02-G4 | éles buildben nincs URL-olvasás és nincs lejárt flag | 0 találat |

**W03**

| Kapu | Mérőszám | Küszöb |
|---|---|---|
| QG-STAB-01 | konzolhiba és nem kezelt hiba 10 perces kalibrációs futásban | 0 |
| QG-STAB-02 | fekete és jelző-magenta pixelek a körbejáráson | ≤ 2% / képkocka, max 10%; magenta 0% |
| QG-PERF-01 | képkockaidő üres és kalibrációs jeleneten | a 4.13 táblázat szerint |
| W03-G1 | render-ADR eldöntve méréssel | a 13 tételes lista kitöltve mindkét útra |
| W03-G2 | helyreállás kontextusvesztés után | 20/20 ciklus sikeres |
| W03-G3 | célpuffer-invariáns és szivárgás átméretezésnél | 100 átméretezés után 0 eltérés, változatlan erőforrásszám |
| W03-G4 | előmelegítés | az első 60 képkocka mind ≤ 33 ms (D-REF) |
| W03-G5 | egyetlen megjelenítő kontextus | a létrehozások száma a teljes munkamenetben 1 |
| W03-G6 | a detektor önpróbája | a fekete négyzetes jelenet bukik, a tiszta átmegy; a ki nem rajzolt képkocka érvénytelen, nem bukott |
| QG-STAB-04 | nem véges képpont a HDR jelenetpufferben (kalibrációs jelenet, minden profil) | 0; a NaN-felületes önpróba bukik, és megnevezi az objektumot |

**W04**

| Kapu | Mérőszám | Küszöb |
|---|---|---|
| QG-LOAD-02 (asset-rész) | induló készlet betöltése 50 Mbit/s-on | hideg ≤ 4,0 s, meleg ≤ 1,0 s; főszál-blokk ≤ 100 ms |
| QG-LEGAL-01 | licenc-sértések | 0 |
| QG-MEM-02 | növekmény 50 betöltés–ürítés után | heap ≤ 5 MB; GPU-erőforrásszám változatlan |
| W04-G1 | a csővezeték determinisztikus | két futás hash-listája azonos |
| W04-G2 | a költségvetés kényszerített | minden sértő minta megbuktatja a buildet |
| W04-G3 | nincs néma tartalék | hiányzó/hibás asset → hibaállapot a kóddal |
| W04-G4 | az éles csomag tiszta | 0 `devOnly`, 0 nem terjeszthető, 0 márkás asset a `dist`-ben |
| W04-G5 | reprodukálható build assetekkel | `assets:pull` + `build` kétszer azonos |

**W05**

| Kapu | Mérőszám | Küszöb |
|---|---|---|
| QG-CODE-02 | lefedettség a `sim/track` alatt | ≥ 85% sor, ≥ 75% ág |
| QG-RACE-01 (infrastruktúra) | kapu-átlépés alapesetei | 6/6 helyes |
| QG-STAB-02 | fekete/jelző pixelek a szürke-dobozos körbejáráson | ≤ 2% / képkocka; jelző 0% |
| W05-G1 | a két kontrollpálya validálása | 0 hiba |
| W05-G2 | legacy-import jelentés | mind a 31 pálya PASS/FAIL az okokkal |
| W05-G3 | lekérdezés-pontosság | oda-vissza < 1 cm; felület vs. geometria < 1 cm 10 000 ponton |
| W05-G4 | zóna-validátor | minden hibás minta megfogva; a kontrollpályákon 0 sértés |
| W05-G5 | lekérdezések költsége | a 4.11 táblázat szerint |
| W05-G6 | determinisztikus bejárás | a szellem-pont köridejének hash-e két futásban azonos |

**W06**

| Kapu | Mérőszám | Küszöb |
|---|---|---|
| QG-SIM-01 | állapot-hash járművekkel | bitre azonos M-FPS-ben és a 20 autós szcenárióban |
| QG-HAND-01 (fizikai szint) | M-STEP, GT3 | 63% 80–180 ms alatt, túllövés ≤ 15% |
| QG-HAND-02 | M-BRK, GT3 | 200 → 0: 90–115 m; 100 → 0: 25–32 m |
| QG-HAND-03 | M-SKID 150 m, GT3 | 1,5–2,0 g |
| W06-G1 | osztályonkénti célsávok | a 4.9 táblázat minden cellája a sávban |
| W06-G2 | nyugalmi stabilitás | M-REST: elmozdulás < 1 cm, sebesség < 0,01 m/s |
| W06-G3 | numerikus robusztusság | M-FUZZ: 0 nem véges érték |
| W06-G4 | lépésköltség és allokáció | ≤ 40 µs autónként (D-REF), 0 allokáció |
| W06-G5 | ütközés-épség | M-WALL: nincs átjutás, az energia nem nő |
| W06-G6 | nincs segéd a magban | a `sim/vehicle` alatt nincs bemenet- vagy segédfüggő ág |

**W07**

| Kapu | Mérőszám | Küszöb |
|---|---|---|
| QG-HAND-01 | analóg lépcsős kormány (kontroller teljes kitérés), GT3, 120 km/h | yaw 63% 80–180 ms alatt, túllövés ≤ 15% |
| QG-HAND-04 | él → első szimulációs válasz | ≤ 1 lépés + 1 képkocka |
| W07-G1 | billentyűs lépcső, GT3, 120 km/h | yaw 63% 120–260 ms alatt, túllövés ≤ 15% |
| W07-G2 | 80 ms koppintás | az impulzus megjelenik; 1 s múlva az oldalelmozdulás 0,3–1,2 m, az irány ±0,5°-on belül visszatér |
| W07-G3 | képkockasebesség-függetlenség | P-FPS telemetriája tickre azonos |
| W07-G4 | szabályok | P-WS, P-FOCUS, lecsatlakozás: nincs maradó parancs |
| W07-G5 | segédek hatása | blokkolásgátló: fékút ≤ a legjobb modulált × 1,05, blokkolás ≤ 0,15 s; kipörgésgátló: nedves 0–100 a legjobb modulált 10%-án belül; stabilitás: túllövés −30% |
| W07-G6 | emberi A–B–B–A próba | vezethetőségi pont ≥ 2 billentyűvel és kontrollerrel; nincs kizáró ok |

**W08**

| Kapu | Mérőszám | Küszöb |
|---|---|---|
| QG-STAB-03 | invariáns-sértések Fuzz-P és Fuzz-T alatt | 0 |
| QG-STAB-02 | fekete/jelző pixelek a körbejáráson, állványonként | ≤ 2% / képkocka (belső nézetben a szélvédő-maszkon belül); jelző 0% |
| W08-G1 | a legacy-hibák helyzetei | (a) hátsó rész 0,5 m-re a faltól, (b) 6 m széles boxutca két fal között, (c) sarokba szorulva, (d) mezőnyben két autó között, (e) falnak háttal megpördülve — mindben szabad kép, az invariáns teljesül |
| W08-G2 | állványváltás | 100 váltás alatt 0 sértés; a váltás vágás vagy elhalványítás |
| W08-G3 | kameraérzet | lemaradás állandó sebességnél ±2 cm; irány-időállandó 80–120 ms; túllövés ≤ 5% |
| W08-G4 | költség | ≤ 0,1 ms / képkocka (D-REF), 0 allokáció |
| W08-G5 | a kamera nem hat a szimulációra | a hash azonos mind a négy állvánnyal |

**W09**

| Kapu | Mérőszám | Küszöb |
|---|---|---|
| QG-AI-01 | SC-RACE-20x5 | 0 beragadt, 0 visszahelyezett, minden kör érvényes, az AI a játékos lépésfüggvényét használja |
| QG-RACE-01 | SC-RACE-NEG | mind a hat eset helyesen elutasítva |
| QG-SIM-01 | SC-RACE-DET | azonos futamnapló- és állapot-hash |
| W09-G1 | rajt | a lámpák csak `RENDER_READY` után; a `LIGHTS_OUT` csak a bírótól; az időzítés lépésre pontos |
| W09-G2 | időmérés pontossága | ≤ 1 ms eltérés az analitikus áthaladási időtől |
| W09-G3 | AI és profil egyezése | a 100%-os AI köre a jósolt köridő 3%-án belül; a képesség monoton |
| W09-G4 | nincs gumiszalag és rejtett tapadás | SC-RACE-NOBAND: azonos AI-köridők; a kódban nincs játékosfüggő AI-szorzó |
| W09-G5 | költség | a 4.7 táblázat szerint |

**W10**

| Kapu | Mérőszám | Küszöb |
|---|---|---|
| QG-AI-01 (kiegészítve) | SC-RACE-20x20 | 0 beragadt, 0 visszahelyezett, minden kör érvényes; érintés ≤ 1,5 / autó; érintés nélküli előzés ≥ 80% |
| QG-SIM-01 | a hosszú futam hash-e | bitre azonos három futásban és 30/60/144 FPS-nél |
| W10-G1 | etap-görbe és keverék-sorrend | SC-STINT alakja megfelel; lágy < közepes < kemény köridőben, fordítva élettartamban |
| W10-G2 | megmaradási mérlegek | üzemanyag ± 1 g; fékhő energiamérlege 2%-on belül |
| W10-G3 | boxutca | SC-PIT-50: holtpont 0; AI-sebességtúllépés 0 |
| W10-G4 | nincs rejtett AI-előny | SC-IDENT hash-egyezés; SC-RACE-NOBAND (W09) változatlanul PASS |
| W10-G5 | élő HUD-adatok | a szerződés minden mezőjéhez forrás-teszt |
| W10-G6 | semlegesség és költség | SC-NEUTRAL bitre azonos; a 4.11 táblázat teljesül |

**W11**

| Kapu | Mérőszám | Küszöb |
|---|---|---|
| QG-VIS-02 | arany-képek (kalibráció, anyag-gömbök, kontrollpálya) | eltérő pixel ≤ 0,5%; szerkezeti hasonlóság ≥ 0,98 |
| QG-PERF-01 | képkockaidő a kontrollpályán 20 autóval | D-REF p95 ≤ 16,7 ms; M-REF p95 ≤ 33,3 ms |
| QG-STAB-02 | fekete/jelző pixelek a körbejáráson minden preseten | ≤ 2% / képkocka (éjszakai presetnél a W15-ig ideiglenes hisztogram-küszöb); jelző 0% |
| W11-G1 | tónusleképezés eldöntve | ADR-005 mérési képekkel |
| W11-G2 | szürke-kalibráció presetenként | a szürke gömb megjelenített értéke 110–128 a nappali preseten; a többi preseten a rögzített célérték ± 8 |
| W11-G3 | árnyékstabilitás | az árnyékszél-pixelek időbeli szórása a rögzített küszöb alatt a svenk alatt |
| W11-G4 | anyag-validáció | 0 sértés az összes anyagon |
| QG-STAB-04 | nem véges képpont a HDR jelenetpufferben (anyag-gömbök és kontrollpálya, minden preset) | 0 |
| W11-G5 | texel-sűrűség | a pálya közeli felületének ≥ 95%-a a szabvány 2×-es sávjában |
| W11-G6 | éjszakai fények stratégiája | ADR-006 mérési táblával; a választott megoldás a költségvetésen belül |

**W12**

| Kapu | Mérőszám | Küszöb |
|---|---|---|
| QG-PERF-01 | képkockaidő a teljes lánccal, 20 autóval | D-REF: p50 ≤ 12, p95 ≤ 16,7, p99 ≤ 25 ms; M-REF: p50 ≤ 28, p95 ≤ 33,3, p99 ≤ 50 ms |
| QG-STAB-02 | fekete/jelző pixelek a körbejáráson minden profilon | ≤ 2% / képkocka; jelző 0% |
| QG-VIS-02 | lépésenkénti és teljes láncú arany-képek | eltérő pixel ≤ 0,5%; szerkezeti hasonlóság ≥ 0,98 |
| W12-G1 | időbeli stabilitás | él-villódzás a rögzített küszöb alatt; szellemkép ≤ 2 képpont |
| W12-G2 | képesség-hiány kezelése | minden képesség egyenkénti hiányával érvényes (nem fekete) kép |
| W12-G3 | dinamikus felbontás | lengés nélkül beáll; a szimulációs hash változatlan |
| W12-G4 | élsimítás + bloom | nincs fekete képkocka egyik profilon sem; a NaN-felületes próbajelenetben sem keletkezik fekete téglalap |
| QG-STAB-04 | nem véges képpont az utófeldolgozás bemenetén (körbejárás, minden profil) | 0; a bloom védelmi számlálója is 0 |
| W12-G5 | profil-mátrix | minden profil helyes képet ad és a saját költségvetésén belül marad a referencia-hardverén |
| W12-G6 | gráf-validáció | 0 írás–olvasás ütközés; a hibás minták elutasítva |

**W13**

| Kapu | Mérőszám | Küszöb |
|---|---|---|
| QG-PERF-01 (legrosszabb eset) | képkockaidő: 20 autó, erős eső, éjszakai preset | D-REF p95 ≤ 16,7 ms, p99 ≤ 25 ms; M-REF p95 ≤ 33,3 ms, p99 ≤ 50 ms |
| QG-HAND-02 (nedves) | GT3 fékút 200 → 0 km/h, 1,0 mm vízfilm | esőgumin 125–155 m; slicken legalább 35%-kal hosszabb, mint esőgumin |
| QG-SIM-01 | SC-WET-DET hash | bitre azonos |
| QG-STAB-02 | fekete/jelző pixelek esőben, éjszaka, minden kameramódban | ≤ 2% / képkocka (belső nézetben a szélvédő-maszkon belül); jelző 0% |
| W13-G1 | egy forrás | 1000 véletlen ponton a textúra és a fizikai lekérdezés eltérése ≤ 1 kvantálási lépés (a feltöltési késés után) |
| W13-G2 | keverék-sorrend | szárazon slick, 0,3 mm-en átmeneti, 1,5 mm-en esőgumi a leggyorsabb |
| W13-G3 | száradó ív | 10 kör után az ív celláiban ≥ 60%-kal kevesebb víz, mint mellette; a köridők monoton javulnak |
| W13-G4 | részecske-keret | a darabszám soha nem lépi túl a keretet; túlrajzolás ≤ 4 réteg (mobil ≤ 2); 0 allokáció / képkocka |
| W13-G5 | láthatóság | olvashatósági távolság: (a) ≥ 100 m, (b) ≥ 60 m, (c) ≥ 40 m nappal; éjszaka ≥ 30 m |
| W13-G6 | fedett szakasz | fedett cellában nincs esőrészecske és nincs nedvesedés |
| W13-G7 | „nem mindenhol tükör" | közepes esőben a tükrözően sima útfelület aránya 10–45% |

**W14**

| Kapu | Mérőszám | Küszöb |
|---|---|---|
| QG-VIS-01 (jármű és nézet) | pontozólap két szempontja mindhárom autóra | ≥ 2, kizáró ok nélkül |
| QG-PERF-02 | 20 autó a rajtrácson | D-REF ≤ 350 hívás, ≤ 2,5 M háromszög; M-REF ≤ 150 hívás, ≤ 0,5 M háromszög |
| QG-LEGAL-01 | licenc-nyilvántartás | minden autó-assethez terjesztést engedő bejegyzés; valódi márka 0 |
| QG-STAB-02 / QG-STAB-03 | fekete-kép detektor és kamera-invariáns mindhárom autóval, minden nézetben | a globális küszöbök |
| QG-MEM-02 | 10 autóváltás és 10 garázs ↔ verseny váltás | heap-növekmény ≤ 5 MB; erőforrásszám változatlan |
| W14-G1 | jármű-validátor | 0 hiba mindhárom autón |
| QG-STAB-04 | nem véges képpont autónként, LOD-onként, nyolc irányból, követő és belső nézetből, minden profilon | 0 |
| W14-G2 | belső nézet | a szélvédő-kúp szabad; sötét fedés 25–45% (zárt) / 10–30% (formula); a műszerfal élő |
| W14-G3 | LOD-váltás | a váltási képpárok eltérése a rögzített küszöb alatt; nincs látható pattanás 60 FPS-es felvételen |
| W14-G4 | költségvetés autónként | háromszög, anyaghely, textúra és GPU-memória a 4.3 korlátain belül |
| W14-G5 | garázs | egy megjelenítő kontextus (teszt számolja); autóváltás alatt nincs 50 ms-nál hosszabb képkocka |
| W14-G6 | mezőny-változatosság | a rajtrácson 0 ismétlődő színpár és rajtszám |
| W14-G7 | jogi lezárás | ADR-008 autónként; védjegy-ellenőrzés a tulaj jóváhagyásával; tiltott-szó találat 0 |

**W15**

| Kapu | Mérőszám | Küszöb |
|---|---|---|
| QG-VIS-01 | pályakártya: hat tengely, két változat | tengelyenként ≥ 2, kizáró ok nélkül |
| QG-VIS-02 | arany-képek a mérőkamerákból | eltérő pixel ≤ 0,5%; szerkezeti hasonlóság ≥ 0,98 |
| QG-PERF-01 | képkockaidő teljes körön és a legrosszabb helyeken, 20 autóval | D-REF: p50 ≤ 12, p95 ≤ 16,7, p99 ≤ 25 ms; M-REF: p50 ≤ 28, p95 ≤ 33,3, p99 ≤ 50 ms |
| QG-PERF-02 | rajzolási terhelés a legrosszabb képkockán | D-REF ≤ 350 hívás, ≤ 2,5 M háromszög; M-REF ≤ 150 hívás, ≤ 0,5 M |
| QG-STAB-02 | fekete-kép detektor a körbejáráson | nappal ≤ 2% közel fekete pixel képkockánként; éjszaka a W15-G3 fényesség-feltétele érvényes; jelzőszín 0% |
| QG-STAB-03 | kamera-invariáns ezen a pályán | 0 sértés fuzz- és körbejáró teszten |
| QG-MEM-01 | memória 20 perc futam után | heap ≤ 500 MB (asztali) / ≤ 250 MB (mobil); GPU-becslés ≤ 1,5 GB / ≤ 0,5 GB |
| W15-G1 | elhelyezés-validáció | 0 zóna-sértés teljes lenyomattal; 0 hiányzó proxy; 0 futásidőben épített elem |
| W15-G2 | teljes körös lefedettség | a kör mentén 50 m-enként vett képeken a közeli réteg jelen van (nincs „üres kanyar") |
| W15-G3 | olvasható aszfalt éjszaka | az ideális ív mentén a megjelenített fényesség minimuma ≥ 25, a megvilágított zónákban 60–110 |
| W15-G4 | környezeti keret | a 4.6 táblázat teljesül minden mérőkameránál |
| W15-G5 | jogtisztaság | fiktív nyomvonal és márkák; licenc-bejegyzés minden modulhoz |
| W15-G6 | a kontrollpálya kártyája | nappali kártya PASS (tengelyenként ≥ 2) |
| W15-G7 | alapértelmezett indítás | friss profillal a játék a kontrollpályán indul; a kártya ugyanazt a konfigurációt mérte, amit a játékos kap |

**W16**

| Kapu | Mérőszám | Küszöb |
|---|---|---|
| QG-VIS-01 (pályánként) | pályakártya: hat tengely, két változat, három pálya | tengelyenként ≥ 2, kizáró ok nélkül |
| QG-MEM-02 | 10 pályaváltás minden párosításban | heap-növekmény ≤ 5 MB; geometria- és textúraszám változatlan |
| QG-PERF-01 | képkockaidő pályánként, 20 autóval | D-REF: p50 ≤ 12, p95 ≤ 16,7, p99 ≤ 25 ms; M-REF: p50 ≤ 28, p95 ≤ 33,3, p99 ≤ 50 ms |
| QG-LOAD-02 | „Verseny" → első képkocka a rajtrácson, pályánként | hideg ≤ 6,0 s, meleg ≤ 2,5 s; nincs 100 ms-nál hosszabb főszál-blokk |
| QG-STAB-02 / QG-STAB-03 | fekete-kép detektor és kamera-invariáns pályánként | a globális küszöbök |
| W16-G1 | streaming-akadás 300 km/h-nál | a leghosszabb képkocka ≤ 50 ms; `streamingLate` = 0 meleg gyorsítótárral; hidegen sincs lyuk vagy fekete folt |
| W16-G2 | pályánkénti validáció | 0 zóna-sértés; 0 hiányzó proxy; minden fürt a méretkorláton belül |
| W16-G3 | kereszteződés | SC-CROSS minden rendszerre PASS |
| W16-G4 | összevont távoli geometria | váltási hiba ≤ 2 képpont 1080p-n; nincs fényesség-ugrás |
| W16-G5 | arculat a tartalomból | pályánként 2–3 jellegzetes nézet a kártyán; a LUT erőssége a korláton belül; a nappali kontroll PASS |
| W16-G6 | jogtisztaság | megfeleltetési tábla kész; tiltott-szó találat 0; fiktív nyomvonalak a tulaj jóváhagyásával |
| W16-G7 | csomagméret | alap + 2 szektor ≤ 25 MB / ≤ 12 MB; teljes pálya ≤ 120 MB / ≤ 45 MB |

**W17**

| Kapu | Mérőszám | Küszöb |
|---|---|---|
| QG-HUD-01 | fedés és olvashatóság 1280×720-on | fedés ≤ 12%; nincs csonkolt szöveg; minden kijelzett érték mögött élő adat |
| QG-STAB-01 | nem kezelt hiba és `console.error` 10 perces futamban | 0 |
| W17-G1 | elrendezés-mátrix | 0 túlcsordulás, 0 átfedés, 0 csonkolás a hat méreten, két nyelven és ál-nyelven |
| W17-G2 | HUD-költség | ≤ 0,3 ms ütemenként (D-REF); a p95 képkockaidő változása ≤ 0,5 ms; 0 kényszerített elrendezés-számítás |
| W17-G3 | élő adat | minden mezőhöz forrás; a forrás változása megjelenik; nem támogatott rendszer eleme nincs felcsatolva |
| W17-G4 | szinkron | rajtlámpa: HUD, versenybíró és 3D rajtkapu ±1 képkockán belül; a kijelzett idők megegyeznek a futamnaplóval |
| W17-G5 | menüfolyam | végigjárható billentyűvel, kontrollerrel, érintéssel; minden képernyőről van visszaút; a fókusz mindig látható |
| W17-G6 | i18n | 100% kulcslefedettség hu és en nyelven; tizedesvessző; 30%-kal hosszabb szöveggel sincs túlcsordulás |
| W17-G7 | őszinte betöltés és hibák | a haladásjelző monoton és a valós bájtokat követi; minden hibaosztályhoz megjelenik a megfelelő képernyő |

**W18**

| Kapu | Mérőszám | Küszöb |
|---|---|---|
| QG-AUDIO-01 | kattanás és torzítás; a motorhang követi a fordulatot és a terhelést; forrásszám | a W18-G1, G2, G4 együtt PASS, és a hallgatási lista megfelel |
| QG-LEGAL-01 | licenc-nyilvántartás a hangokra | minden mintához terjesztést engedő bejegyzés |
| QG-STAB-01 | nem kezelt hiba 10 perces futamban hanggal | 0 |
| W18-G1 | csúcsszint és jelépség (AT-RACE60, AT-GRID20) | csúcs ≤ −1 dBFS; nem véges minta 0; szakadás 0; a limiter az idő 95%-ában ≤ 3 dB-t fog |
| W18-G2 | hangmagasság-követés (AT-SWEEP) | monoton; ugrás a réteghatárokon ≤ 3% |
| W18-G3 | esemény-szinkron (AT-EVENTS; élő futam) | eltérés ≤ 128 minta; késett esemény 0 tízperces futamban |
| W18-G4 | forrás-keret és életciklus | valódi forrás ≤ 48 (mobil ≤ 32); csomópontszám-növekmény 10 perc után 0 |
| W18-G5 | automatikus lejátszás és életciklus | indulás csak felhasználói művelet után; lapváltás és szünet szakadás nélkül (AT-PAUSE); hiba esetén látható állapot |
| W18-G6 | csővezeték és memória | minden hurok kattanásmentes illesztésű; dekódolt hang ≤ 64 MB (mobil ≤ 32 MB) |
| W18-G7 | hallgatási lista | mind a 15 pont „megfelel" |

**W19**

| Kapu | Mérőszám | Küszöb |
|---|---|---|
| QG-PERF-01 | képkockaidő a teljes mátrixon és az S1 szakaszon | D-REF: p50 ≤ 12, p95 ≤ 16,7, p99 ≤ 25 ms · M-REF és D-MIN: p50 ≤ 28, p95 ≤ 33,3, p99 ≤ 50 ms |
| QG-PERF-02 | rajzolási terhelés a teljes mátrixon | D-REF ≤ 350 hívás, ≤ 2,5 M háromszög · D-MIN ≤ 250, ≤ 1,0 M · M-REF ≤ 150, ≤ 0,5 M |
| QG-MEM-01 | memória 20 perc futam után, a legrosszabb cellában | heap ≤ 500 MB / ≤ 250 MB; könyvelt GPU ≤ 1,5 GB / ≤ 0,5 GB |
| QG-MEM-02 | szivárgás 10 újraindítás + 10 pályaváltás után | heap-növekmény ≤ 5 MB; geometria- és textúraszám változatlan |
| QG-LOAD-01 | hideg betöltés a menüig (D-REF, 50 Mbit/s) | ≤ 4,0 s; meleg ≤ 1,5 s |
| QG-LOAD-02 | „Verseny" → első képkocka a rajtrácson, mind az öt pályán | hideg ≤ 6,0 s, meleg ≤ 2,5 s; főszál-blokk ≤ 100 ms |
| QG-LOAD-03 | visszaszámlálás | a beállított idő ± 50 ms; p95 képkockaidő ≤ 20 ms |
| W19-G1 | megismételhetőség | öt ismétlés p95 értékének relatív szórása ≤ 5% a hat legrosszabb cellán |
| W19-G2 | mátrix-lefedettség | 90/90 cella PASS mindhárom profilon |
| W19-G3 | tartalék és simaság | render-skála időátlaga ≥ 90%; minimumon ≤ 1% idő; kihagyott képkocka ≤ 1%; nincs 100 ms fölötti köz |
| W19-G4 | szivárgás-mátrix | minden számláló a 4.7 szerint |
| W19-G5 | allokáció és szemétgyűjtés | ráta ≤ 100 KB/s; szünet ≤ 8 ms (M-REF ≤ 16 ms); Node-próba ≤ 64 KB; hosszú feladat verseny közben 0 |
| W19-G6 | 30 perces hő-próba (M-REF) | 4.11 kapufeltételei |
| W19-G7 | Android-csomag | tiszta klónból épül; kiadási aláírás; hálózat nélküli futam a kontrollpályán; életciklus-próbák hibátlanok; tiltott beállítás nincs |
| W19-G8 | regresszió-figyelő | az önpróba mindkét mesterséges romlást jelzi; a történet-fájl íródik |
| W19-G9 | mobil betöltés | hideg menü ≤ 6,0 s; hideg rajtrács ≤ 10,0 s; meleg ≤ 4,0 s |

**W20**

| Kapu | Mérőszám | Küszöb |
|---|---|---|
| W20-G1 | visszajátszás-determinizmus | SC-REPLAY-20x5, -SEEK, -INSTANT: 100% egyező ellenőrzőpont, három futásban |
| W20-G2 | hibafelismerés | eltérés ≤ 1 s-on belül jelez; verzió-ütközés és sérült fájl elutasítva, megnevezett okkal |
| W20-G3 | visszajátszás-költség | a 4.14 táblázata szerint |
| W20-G4 | fotómód | kamera-invariáns érvényes; 3840×2160 mentés sikeres a memória-kereten belül; metaadat a fájlban; kilépés után az arany-kép és az élő hash változatlan |
| W20-G5 | mentés | minden migrációs tesztpár zöld; sérült mentés → visszaállás másolatból; megszakított írás nem ront; azonosító-zár zöld; kivitel–behozatal azonos |
| W20-G6 | offline és frissítés | hálózat nélküli indulás; frissítés csak a menüben; nincs kevert váz–manifest pár; `/legacy/` érintetlen; vészfék-próba sikeres |
| W20-G7 | kiadási folyamat | az éles build-azonosító = a kapukat teljesítő jelölté; a jegyzőkönyv teljes és aláírt; visszaállási próba ≤ 5 perc, ép mentéssel |
| W20-G8 | „jobb a réginél" | a 4.11 tábla minden sora „jobb" vagy „azonos"; az öt eredeti panasz sora PASS |
| W20-G9 | legacy elérhetősége | `/legacy/` betölt és futamot indít; a fájlok sha256-a megegyezik a `legacy-baseline-901104b` állapotéval |

<!-- KAPU-INDEX VEGE -->
