# W19 — Teljesítmény, memória, mobil profil, Android-csomagolás

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | Web |
| Előfeltétel | W01–W18 kilépési kapui (a teljes tartalom kész: öt pálya, három autó, időjárás, HUD, hang) |
| Érintett könyvtárak | `game/tools/perf/**`, `game/data/perf/**`, `game/data/graphics/profiles.json`, `game/src/debug/**`, `game/src/assets/**` (munkás-készlet), `game/android/**`, `game/tests/perf/**`, `game/evidence/perf-history/**`, `game/docs/adr/**` |
| Tiltott területek | a legacy (benne a régi `android/` héj); funkció futás közbeni, néma kikapcsolása; szoftveres megjelenítőn mért adat felhasználása döntéshez; aláírókulcs a repóban |
| Kapcsolódó hibák | DEF-026, DEF-027, DEF-029, DEF-031, DEF-037, DEF-044 |
| Kapcsolódó kapuk | QG-PERF-01, QG-PERF-02, QG-MEM-01, QG-MEM-02, QG-LOAD-01, QG-LOAD-02, QG-LOAD-03, QG-SIM-01, QG-HAND-04; sprintkapuk: W19-G1…G9 |
| Átvett elemek | a legacy Android-héj életciklus-kezelésének gondolatai (teljes képernyő, fekvő mód); kód nem |
| Közös szabályok | `plans/KOZOS_ALAP.md` (4. referencia-hardver, 7. kapu-katalógus), `plans/SPRINT_TERKEP.md` W19 szakasza |

## 1. Cél és eredmény

**Cél:** a teljes játék **bizonyítottan** tartja a költségvetést mindhárom referencia-profilon — nem egy kiválasztott kedvező helyzetben, hanem minden pálya × időjárás × mezőny kombinációban —, és ez a bizonyítás megismételhető, automatizált és a későbbi változtatásokat is őrzi.

**Mérhető eredmények:**

1. A 90 cellás kapumátrix (4.3) minden cellája PASS a QG-PERF-01 és QG-PERF-02 szerint D-REF, D-MIN és M-REF profilon (W19-G2).
2. A mérés megismételhető: azonos builden öt ismétlés p95 értékének relatív szórása ≤ 5% (W19-G1).
3. A dinamikus felbontás tartalék, nem mankó: a render-skála időátlaga a profil alapjának ≥ 90%-a, a minimumon töltött idő ≤ 1% (W19-G3).
4. A szivárgás-mátrix (4.7) minden műveletére a számlálók visszaállnak, a heap meredeksége ≤ 0,3 MB ciklusonként (W19-G4, QG-MEM-02).
5. Verseny közben a szemétgyűjtési szünet legfeljebb 8 ms (M-REF: 16 ms), az allokációs ráta ≤ 100 KB/s (W19-G5).
6. 30 perces mobil hő-próba végén (20–30. perc) a QG-PERF-01 mobil küszöbei még teljesülnek, és egyetlen funkció sem kapcsolt ki magától (W19-G6).
7. Az Android-csomag tiszta klónból reprodukálhatóan épül, kiadási kulccsal aláírt, és a kontrollpályán hálózat nélkül teljes futamot fut (W19-G7).
8. A regresszió-figyelő kimutat egy szándékosan bevitt 10%-os romlást (W19-G8).

**Nem cél:** új látvány- vagy játékfunkció; a webes kiadás frissítési folyamata (W20); iOS-csomagolás (külön döntés).

## 2. Kiinduló állapot

- **A legacy mérése nem a játékosok gépét mérte.** A QA-szkript alapértelmezett mérőfelbontása 640×360 ([scripts/qa-reference7.mjs:21] `QA_W/QA_H (KPI viewport, alap 640x360)`), szoftveres megjelenítőn ([scripts/qa-reference7.mjs:313] `"--use-angle=swiftshader"`). Ebből sem a 60 FPS-es asztali, sem a 30 FPS-es mobil cél nem igazolható (DEF-037), a szoftveres megjelenítő hibái mégis renderelési döntéseket alakítottak (DEF-026).
- **Párhuzamos, egymásról nem tudó terhelés-szabályozók:** asztali FPS-őr ([index.html:43433] `if(cfg.quality!=="auto"||mode!=="race"||!(dt>0)||dt>0.25)return;`), mobil FPS-őr és külön „hővédelem" közös globális állapotban ([index.html:5283] `let _thermalStage=0,_thermalT=0,_mobileDegrade=0,_mobileGoodWin=0,_soakT=0;`). A hővédelem legfeljebb három lépcsőt lép ([index.html:44555] `if((_thermalT>5||_soaked)&&_thermalStage<3){`), és **soha nem áll vissza**: [index.html:6030] `/* hővédelem resize után sem áll vissza */` (DEF-031).
- **Nincs erőforrás-életciklus:** 831 geometria- és 782 anyag-konstruktor mellett 90 `dispose()` hívás (DEF-027); a memória egyetlen mérőpontja a csak Chromiumban létező heap-érték ([index.html:38635] `jsMB:performance.memory?+(performance.memory.usedJSHeapSize/1048576).toFixed(1):null};`).
- **Képkockánkénti munka a főszálon:** 128 jelenet-bejárás (`.traverse(`) és 354 vektor-, kvaternió-, mátrix- és szín-konstruktor a fájlban; munkás (`new Worker`) és szolgáltatásmunkás nincs (DEF-029).
- **Az Android-héj nem kiadható:** fájl-eredetről tölt ([android/src/hu/vale/apexmotorsport/MainActivity.java:36] `private static final String GAME_URL = "file:///android_asset/game/index.html";`), ehhez általános fájl-hozzáférést enged ([android/src/hu/vale/apexmotorsport/MainActivity.java:98] `s.setAllowUniversalAccessFromFileURLs(true);`); kézi szkripttel épül ([android/build_apk.sh:2] `# APEX Motorsport — APK build Gradle nélkül:`), a játékot a repón **kívüli** mappából másolja ([android/build_apk.sh:11] `GAME_SRC="${GAME_SRC:-$PROJECT_DIR/../apex-motorsport}"`), és hibakereső kulccsal ír alá ([android/build_apk.sh:89] `# --- 5. Igazítás + aláírás (debug kulcs)`).
- **Négy platform egyszerre** (web, Android, Godot, UE5) egyetlen kapurendszer nélkül (DEF-044).

**Tanulság:** teljesítményről csak valódi hardveren, rögzített protokollal mért adat alapján lehet dönteni; a terhelést egyetlen, visszafordítható szabályozó kezelheti; az Android nem külön platform, hanem ugyanannak a web buildnek a csomagolása.

## 3. Hatókör

**Benne van:** mérési fogalmak és protokoll; teljesítmény-harness (asztali és mobil); kapumátrix; főszál- és GPU-bontás; minőségi profilok hangolása; memória-költségvetés betartatása és mobil textúra-stratégia; szivárgás-mátrix; allokáció- és szemétgyűjtés-audit; munkás-készlet, ADR-012 (szimuláció munkásban); mobil profil és képkocka-ütemezés; 30 perces hő-próba; Android-héj újraépítése, ADR-013; offline assetek; betöltési kapuk teljes mérése; regresszió-figyelő.

**Nincs benne:** a webes kiadás és a frissítési folyamat (W20); új optimalizálási *technika* bevezetése ADR nélkül; a profilok funkciókészletének átírása (W12 rögzítette — itt csak a paraméterek hangolhatók).

## 4. Műszaki specifikáció

### 4.1. Mérési alapfogalmak

- **Képkockaidő** (a QG-PERF-01 mérőszáma): az a legrövidebb köz, amellyel a játék a képkockákat egymás után elő tudja állítani. **Nem** a megjelenítési köz: 60 Hz-es kijelzőn az mindig kb. 16,7 ms, bármilyen gyors a játék.
- **Megjelenítési köz:** két egymást követő megjelenített képkocka időbélyegének különbsége, normál (képfrissítéshez zárolt) futásban.
- **Kihagyott képkocka:** a megjelenítési köz > 1,5 × célperiódus (60 FPS célnál 25 ms, 30 FPS célnál 50 ms).

A képkockaidő három mérési módja — a mód a `result.json` kötelező mezője, különböző módú mérések **nem vethetők össze**:

| Mód | Hogyan | Mikor |
|---|---|---|
| **B — feloldott képfrissítés (etalon)** | a böngésző képfrissítési korlátja mérési indítókapcsolókkal feloldva; a megjelenítési köz maga a képkockaidő | asztali gépen mindig; mobilon, ha a készüléken beállítható |
| **A — időmérős** | képkockánként `max(főszál-idő, GPU-idő)`, a GPU-idő a megjelenítő időmérő-lekérdezéséből | ahol az időmérő elérhető, és egy kalibrációs futáson a B móddal a p95 eltérése ≤ 10% |
| **C — szinkronizált mérőfutás** | a harness minden képkocka végén megvárja a GPU-munka befejezését; a főszálon mért teljes idő **felső becslés** | ahol sem B, sem A nem lehetséges |

Az indítókapcsolók és a befejezés-jelzés pontos nevét a rögzített böngésző- és megjelenítő-verzió dokumentációjából kell venni, és a jegyzőkönyvben szó szerint rögzíteni. Becsült GPU-idő nem létezik: ahol nincs mérés, az érték „n/a" (W03 4.8).

**Percentilisek:** a mérési ablak **minden** képkockáján, legközelebbi rang módszerrel; kiugró érték nem dobható el (a szemétgyűjtés és a shader-fordítás okozta tüske is a játékos élménye).

### 4.2. Mérési protokoll

**Előkészítés — asztali gép:** hálózati áram, nagy teljesítményű energiaséma; más GPU-t használó program nem fut; friss böngészőprofil bővítmények nélkül; a fejlesztői eszközök zárva; egyetlen, teljes képernyős ablak, 100%-os nagyítás; a képesség-jelentés (W03) szerint **valódi GPU** — szoftveres megjelenítőn a harness megtagadja a PASS-t; a kijelző frissítési frekvenciája a jegyzőkönyvben.

**Előkészítés — telefon:** töltő nélkül, ≥ 50% töltöttség; fényerő 50%; energiatakarékos mód kikapcsolva; minden más alkalmazás bezárva; a készülék tok nélkül, nem szigetelő felületen; környezet 23 ± 2 °C; induló akkumulátor-hőmérséklet ≤ 32 °C. A mérő-buildet a telefon az előnézeti telepítésről (biztonságos kapcsolat) vagy `adb reverse` átirányítással a fejlesztői gépről tölti.

**Egy cella lefutása:**

1. A mérő-build betöltése (kiadási optimalizálás + harness; a build-azonosító a jegyzőkönyvben).
2. A cella beállítása: pálya, időjárás, mezőny, kamera, profil; rögzített seed.
3. Betöltés, majd 10 másodperc a rajtrácson (előmelegítés).
4. Rajt; a játékos autóját az AI-vezérlő vezeti (ugyanaz a fizika — W09), így a bejárt út minden futásban azonos.
5. **Mérési ablak:** a lámpák kialvásától az első kör végéig + 5 másodperc, de legalább 60 másodperc. Szakaszjelölés: `S1` rajt (0–15 s), `S2` a kör többi része.
6. Képkockánként rögzítve: időbélyeg, megjelenítési köz, főszál-bontás (szimuláció, előkészítés, UI, hang, egyéb), GPU-idő (ha van), rajzolási hívások, háromszögek, render-skála, szimulációs lépések száma, időadósság.
7. Kimenet: `result.json` (W01 4.8 sémája szerint) + a képkocka-napló.

**Ismétlés:** a mátrixban cellánként egy futás; a hat legrosszabb cella öt ismétléssel (medián dönt). **Határeset-szabály:** ha egy egyszer futott cella bármely értéke a küszöb 10%-os közelében van, a cellát ötször meg kell ismételni.

**Hideg és meleg betöltés (QG-LOAD):** *hideg* = új böngészőprofil (üres gyorsítótár, nincs szolgáltatásmunkás), fojtott hálózat: 50 Mbit/s le, 10 Mbit/s fel, 20 ms késleltetés; *meleg* = ugyanazon profil második betöltése a böngésző újraindítása után. Mobilon a fojtás 12 Mbit/s le, 70 ms késleltetés.

### 4.3. Kapumátrix

| Tengely | Értékek |
|---|---|
| Pálya | `apex-oval`, `harbor-night`, `coast-golden`, `figure-eight`, `desert-night` |
| Időjárás | száraz · eső (0,5 intenzitás, nedves pálya) · vihar (1,0 intenzitás, álló víz, permet a teljes mezőnyre — W13 legrosszabb esete) |
| Mezőny | 1, 12, 20 autó |
| Kamera | követő, belső |

5 × 3 × 3 × 2 = **90 cella** profilonként; három profilon 270 futás. Egy cella kb. 2,5 perc, a teljes mátrix profilonként kb. 3,75 óra — felügyelet nélkül fut. Telefonon legfeljebb hat cella egy blokkban, köztük pihenő, amíg az akkumulátor-hőmérséklet ≤ 32 °C (a hő-próba külön mérés — 4.11).

- **Teljes mátrix:** a W19 kilépéséhez és a W20 kiadásához.
- **Gyors mátrix (12 cella):** mind az öt pálya vihar + 20 autó + követő kamera (5), mind az öt pálya száraz + 20 autó + belső kamera (5), a kontrollpálya száraz + 1 autó mindkét kamerával (2). Ez fut a regresszió-figyelőben (4.15).

A QG-PERF-01 a teljes ablakra **és** külön az `S1` rajtszakaszra is teljesítendő (a 20 autó egy képben a legrosszabb eset).

**D-MIN küszöbök** (a globális katalógus D-MIN-re nem ad számot; ebben a sprintben kötelező): képkockaidő p50 ≤ 28 ms, p95 ≤ 33,3 ms, p99 ≤ 50 ms; ≤ 250 rajzolási hívás, ≤ 1,0 millió háromszög képkockánként.

### 4.4. Főszál- és GPU-bontás

| Rész (képkockánként) | D-REF (60 FPS) | D-MIN (30 FPS) | M-REF (30 FPS) |
|---|---|---|---|
| Szimuláció (2 / 4 / 4 lépés) | ≤ 2,0 ms | ≤ 3,0 ms | ≤ 5,0 ms |
| Megjelenítés-előkészítés (interpoláció, láthatóság, LOD, parancslista) | ≤ 3,0 ms | ≤ 5,0 ms | ≤ 3,5 ms |
| UI (W17) | ≤ 0,3 ms | ≤ 0,5 ms | ≤ 0,8 ms |
| Hang (W18) | ≤ 0,3 ms | ≤ 0,4 ms | ≤ 0,6 ms |
| Tartalék | 0,4 ms | 1,1 ms | 0,1 ms |
| **Főszál összesen** | **≤ 6,0 ms** | **≤ 10,0 ms** | **≤ 10,0 ms** |
| **GPU összesen** (W12 4.10) | ≤ 13,4 ms | ≤ 22 ms | ≤ 22 ms |

Egy szimulációs lépés 20 autóval D-REF gépen ≤ 1,0 ms, azaz autónként ≤ 50 µs (fizika + AI). A mobil 5,0 ms-os keret a legszorosabb — ezért dönt mérés a szimuláció munkásba helyezéséről (4.9).

**Mobil rajtrács-számvetés** (W14 LOD-jaival): a játékos autója LOD1 (60 ezer) + 3 autó LOD2 (45 ezer) + 16 autó LOD3 (48 ezer) = 153 ezer háromszög; pálya közeli rétege ≤ 250 ezer, környezet ≤ 70 ezer, részecske és egyéb ≤ 27 ezer — összesen ≤ 500 ezer (QG-PERF-02).

### 4.5. Minőségi profilok hangolása

- A profil **funkciókészlete** rögzített (W12 4.8); itt a **paraméterek** hangolhatók: alap render-skála, LOD-eltolás, árnyék-felbontás és -távolság, részecske-szorzó, utófeldolgozó lépések belső felbontása, legnagyobb textúraméret, anizotrópia.
- **Hangolási sorrend**, ha egy cella nem teljesít: (1) a szűk keresztmetszet azonosítása a bontásból (főszál vagy GPU, melyik lépés); (2) geometria: LOD-eltolás, láthatóság; (3) árnyék; (4) részecskék; (5) utófeldolgozó lépések belső felbontása; (6) legvégül az alap render-skála. A sorrend mögött az elv: előbb azt csökkentjük, ami a legkevésbé látszik.
- **Tartalék-szabály:** egy profil akkor „hangolt", ha a mátrixot úgy teljesíti, hogy a dinamikus felbontás időátlaga ≥ 90%, és a minimumon töltött idő ≤ 1%. Ha a szabályozó tartósan dolgozik, a profil alapja túl magas.
- Minden hangolás után a látvány-kapuk (QG-VIS-01, QG-VIS-02) újrafutnak az érintett profilon: a teljesítmény nem vásárolható meg a pontozólap rovására.
- Az „automatikus" profilválasztó (W12) döntési táblája a mért eredményekből frissül; a választás naplózott és felülírható.

### 4.6. Memória-költségvetés és mobil textúra-stratégia

**Mérés:**

- *JS heap:* a böngésző hibakereső protokollján át, **kényszerített szemétgyűjtés után** mintavételezve (szemétgyűjtés nélkül a minta zaj). A lapon belüli heap-érték csak tájékoztató.
- *GPU-memória:* a böngésző nem adja meg — a mérőszám a saját **könyvelés** (W04 4.11): textúrák (formátum szerinti blokkméret, mip-lánccal), geometria-pufferek, célpufferek. A könyvelés formátum-számítását egységteszt fedi; egy platformon kézi keresztellenőrzés a böngésző feladatkezelőjével (eltérés ≤ 20%).

**Textúra-memória** (mip-lánccal: × 4/3):

| Méret | 4 bit/képpont | 8 bit/képpont | tömörítetlen (32 bit/képpont) |
|---|---|---|---|
| 512 × 512 | 0,17 MB | 0,33 MB | 1,33 MB |
| 1024 × 1024 | 0,67 MB | 1,33 MB | 5,33 MB |
| 2048 × 2048 | 2,67 MB | 5,33 MB | 21,3 MB |
| 4096 × 4096 | 10,7 MB | 21,3 MB | 85,3 MB |

**Mobil textúra-stratégia:**

- Mobilon **nincs tömörítetlen textúra** (kivétel: a célpufferek és a 64 képpontnál kisebb segédtextúrák). A KTX2 forrásból a betöltő a képesség-jelentés alapján a legkisebb bit/képpont értékű, a készüléken támogatott GPU-tömörített célt választja az adott textúraosztályhoz (a rögzített transzkóder dokumentációja szerinti célformátumok közül).
- Legnagyobb méret a W04 4.6 szerint (pálya 1024, mezőny-autó 512, hős-autó 1024); részlet- és másodlagos térképek mobilon elhagyhatók (a profil adata).
- Színtextúrák a kisebb letöltésű kódolásban, normáltérképek és a hős-autó a jobb minőségűben (a forrás-leíró adata, W04).

**Legrosszabb eset számvetése** (legnagyobb pálya + 20 autó, három autótípus):

| Tétel | D-REF | M-REF |
|---|---|---|
| Pálya közeli rétege | ≤ 300 MB | ≤ 120 MB |
| Környezet-készlet | ≤ 300 MB | ≤ 100 MB |
| Hős-autó | ≤ 64 MB | ≤ 16 MB |
| Mezőny (3 típus, a fényezés paraméter) | ≤ 42 MB | ≤ 12 MB |
| HDRI és szondák | ≤ 24 MB | ≤ 8 MB |
| Célpufferek (HDR szín, mélység, előzmény, árnyék, utófeldolgozó lánc) | ≤ 130 MB | ≤ 40 MB |
| Geometria-pufferek | ≤ 120 MB | ≤ 40 MB |
| **Összesen** | **≤ 980 MB** (keret: 1,5 GB) | **≤ 336 MB** (keret: 0,5 GB) |

**Betartatás:** build-időben a köteg-összesítő (W04) a legrosszabb esetre számol, túllépésnél a build megáll; futásidőben a könyvelés túllépése fejlesztői buildben hiba, éles buildben látható figyelmeztetés (soha nem néma). JS heap: asztali ≤ 500 MB, mobil ≤ 250 MB (QG-MEM-01).

### 4.7. Szivárgás-mátrix

Minden művelet tízszer fut egymás után; mintavétel a 2. és a 10. ciklus után, kényszerített szemétgyűjtést követően (az 1. ciklus a gyorsítótárakat tölti fel).

| Művelet | Ismétlés |
|---|---|
| Futam újraindítása | 10 |
| Pályaváltás (az öt pálya kétszer körbe) | 10 |
| Autóváltás a garázsban | 10 |
| Grafikai profil váltása | 6 |
| Szünet és folytatás | 20 |
| Menü ↔ garázs | 10 |
| Kontextusvesztés és visszaállás | 3 |
| Lap elrejtése és visszahozása | 10 |
| Ablak-átméretezés | 20 |
| Időjárás-váltás futam közben | 10 |

| Számláló | Megengedett változás a 2. és a 10. ciklus között |
|---|---|
| Geometriák, textúrák, anyagok/pipeline-ok, célpufferek száma | 0 |
| Könyvelt GPU-bájt | 0 |
| DOM-csomópontok, eseményfigyelők | 0 |
| Élő időzítők, hatókör-elemek (W02 szivárgás-figyelő) | 0 |
| Hangcsomópontok (W18) | 0 |
| Munkások száma | 0 |
| JS heap | meredekség ≤ 0,3 MB/ciklus; összesen ≤ 5 MB a 10 újraindítás + 10 pályaváltás sorozaton (QG-MEM-02) |

Bukás esetén a harness heap-pillanatkép-párt ment, és a megmaradó objektumok megtartási láncát listázza — a hibajegy ezzel indul, nem találgatással.

### 4.8. Allokáció- és szemétgyűjtés-audit

- **Szabály (W02 óta):** a szimulációs lépés és a megjelenítés-előkészítés állandósult állapotban nem allokál.
- **Node-próba:** 10 000 szimulációs lépés 20 autóval, kényszerített szemétgyűjtés előtte és utána — a heap-növekmény ≤ 64 KB (a mérési zaj kerete). Ez CI-ben fut, hardverfüggetlen.
- **Böngészős audit:** 60 másodperces futam mintavételező allokáció-profilozóval: az allokációs ráta ≤ 100 KB/s; a tíz legnagyobb allokáló hely listája a bizonyítékok közé kerül (a várható maradék: UI-szövegek, esemény-objektumok).
- **Szünetek:** a 20 perces futam nyomkövetéséből a szemétgyűjtési események hossza: D-REF-en p99 ≤ 3 ms, legfeljebb 8 ms; M-REF-en legfeljebb 16 ms.
- **Hosszú feladat** (≥ 50 ms a főszálon) verseny közben: 0.

### 4.9. Munkások és ADR-012

- **Dekódoló készlet** (W04): méret `min(4, logikai magok − 2)`, mobilon 2; a feladatok prioritása: induló készlet → közeli szektorok → háttér; az eredmény átadása másolás nélkül (átruházható pufferekkel). Verseny közben a készlet nem veheti el a főszál idejét: a szektor-streaming (W16) alatt a QG-PERF-01 változatlanul teljesül.
- **ADR-012 — a szimuláció helye.** Két út:

| Szempont | Főszálon (kiindulás) | Külön munkásban |
|---|---|---|
| Bemeneti késleltetés | a legkisebb | + legfeljebb egy szimulációs lépés (8,3 ms) |
| Főszál-terhelés | a teljes szimuláció | csak az interpoláció |
| Pillanatkép átadása | közvetlen | megosztott memória (eredet-elszigetelést igényel, ami az assetek kiszolgálását és a héjat is érinti) vagy átruházott kettős puffer |
| Bonyolultság | kicsi | közepes (életciklus, hibakezelés, hibakeresés) |

**Döntési szabály:** a szimuláció munkásba kerül, ha D-MIN vagy M-REF profilon 20 autóval a szimuláció főszál-ideje a 4.4 keretét a p95-ben túllépi, **vagy** az időadósság-számláló kihagyott lépést mutat a mátrix bármely cellájában. Ha munkásba kerül: a QG-SIM-01 hash változatlan (ugyanaz a kód), a QG-HAND-04 és a W07 bemeneti próbái újramérve PASS. A megjelenítés munkásba helyezése elvetve: a DOM-HUD a főszálon él, a nyereség nem áll arányban a kockázattal.

### 4.10. Mobil profil

- **Képkocka-ütemezés:** a cél 30 FPS; `R` frissítési frekvenciájú kijelzőn minden `k`-adik frissítésre készül kép, `k = kerekítés(R / 30)` (60 Hz → 2, 90 Hz → 3, 120 Hz → 4). Az ütem egyenletes: a váltakozó 16,7 és 50 ms rosszabb, mint az egyenletes 33,3 ms. A szimuláció órája ettől független (W02).
- **Képpont-keret:** ≤ 1,0 megapixel (W03 4.4); render-skála 60–100% (W12 4.9).
- **Funkciók:** a W12 `mobile` profilja szerint (nincs előmenet, környezeti takarás, képernyőtéri tükröződés, mozgáselmosás).
- **Életciklus:** a kijelző ébren tartása csak verseny közben; lapváltáskor szünet és hang-felfüggesztés (W18 4.10); teljes képernyő és fekvő tájolás felhasználói műveletre.
- **Készülék-besorolás:** a képesség-jelentés és a böngésző memória-jelzése alapján a textúra-szint automatikus javaslata; a felhasználó felülírhatja.
- **Egyetlen szabályozó:** a dinamikus felbontás. „Hővédelem", FPS-őr vagy bármilyen második szabályozó bevezetése tilos (DEF-031).

### 4.11. Harmincperces hő-próba

- **Felállás:** a 4.2 telefon-előkészítése; pálya: `harbor-night`, vihar, 20 autó, követő kamera; a játékos autóját az AI vezeti; a futam 30 percig ismétlődik (kör-alapú végtelenítés a mérő-buildben).
- **Mért értékek percenként:** képkockaidő p50/p95, kihagyott képkockák aránya, a render-skála átlaga, akkumulátor-hőmérséklet és töltöttség (az operációs rendszer hibakereső felületéről, vezeték nélküli kapcsolaton, hogy a töltés ne torzítson).
- **Kapu (W19-G6):** a 20–30. percben a QG-PERF-01 mobil küszöbei teljesülnek; a render-skála átlaga ≥ 70%; a profil funkciókészlete a futam végén azonos az elejével; a kihagyott képkockák aránya ≤ 1%.
- **Tájékoztató értékek (kapu nélkül, a jegyzőkönyvbe):** akkumulátor-hőmérséklet a 30. percben (célérték ≤ 42 °C), fogyasztás 30 perc alatt (célérték ≤ 18%). Ezek készülékfüggők; a tulaj az első mérés után rögzíti a végleges elvárást.

### 4.12. Android-héj és ADR-013

**Alapelv:** az Android **csomagolás**, nem külön platform. A héj natív kódja ≤ 300 sor; játéklogika, beállítás vagy asset-kezelés a héjban nem lehet (DEF-044).

| Szempont | A — megbízható webes tevékenység | B — WebView-héj csomagolt assetekkel |
|---|---|---|
| Motor | a telepített böngésző (ugyanaz, amin az M-REF mérés fut) | a rendszer WebView-ja (külön minősítendő) |
| Megjelenítési út | azonos a webes M-REF-fel | az ADR-001 szerinti tartalék út lehet szükséges |
| Hálózat nélkül | az első online indítás után, szolgáltatásmunkással | a telepítéstől |
| Frissítés | webes kiadással | új csomaggal |
| Csomagméret | kicsi | az assetek méretével nő |
| Feltétel | a tartomány és a csomag összekapcsolása (aláírási ujjlenyomattal) | biztonságos, alkalmazáson belüli eredet az assetekhez |

**Ajánlás (az ADR mérése erősítheti meg vagy vetheti el):** az **A** út, mert nem nyit második motort és második mérési mátrixot. A **B** út akkor, ha a telepítéstől számított hálózat nélküli működés kemény követelmény. Döntő mérés: ugyanaz a build mindkét héjban a gyors mátrix öt mobil celláján.

**Mindkét útra kötelező:**

- Gradle-alapú, rögzített verziójú build a repóból (`game/android/`), a web build kimenetéből; tiszta klónból megismételhető.
- **Kiadási aláírás** a repón kívül tárolt kulccsal (a tulaj gépén vagy titokként a CI-ben); kulcs, jelszó a repóba nem kerülhet. A verziókód a build-azonosítóból származik.
- A célzott rendszerszint a csomagoláskor érvényes áruházi követelmény szerint.
- Életciklus: háttérbe kerüléskor szünet és hang-felfüggesztés; vissza gomb → szünet-menü; teljes képernyős fekvő mód; kontroller és billentyűzet átengedése; a megjelenítő folyamat összeomlásának kezelése (B út) hibaképernyővel (W17).
- **Tilos:** fájl-eredetű betöltés; általános fájl-hozzáférés engedélyezése; natív híd a minimálisan szükségesnél tágabb felülettel.

A régi `android/` könyvtár érintetlen marad (legacy); a W20 dönt az archiválásáról.

### 4.13. Offline assetek

- **Letöltés offline használatra:** a menüből pálya- és autókötegek előre letölthetők a gyorsítótárba (W04 4.10), valós haladásjelzővel (W17 4.8), sha256-ellenőrzéssel.
- **Tárhely:** letöltés előtt kvóta-becslés; tartós tárolás kérése; kiürített gyorsítótár észlelése induláskor → érthető hibaképernyő és újratöltés (nem néma hiba).
- **Alapcsomag:** menü + kontrollpálya + egy autó; ez az, aminek hálózat nélkül mindig működnie kell.
- **`tools/offline-pack`:** a manifestből előállítja (1) az alapcsomag köteglistáját, (2) a B úthoz a csomagolandó asset-könyvtárat, (3) az A úthoz az előgyorsítótár-listát.
- **Alkalmazás-váz hálózat nélkül:** az A útnál minimális szolgáltatásmunkás (a build-jegyzék fájljai, gyorsítótár-elsőbbséggel, a build-azonosító szerint verziózva) — a frissítési folyamatot és a webes kiadást a W20 teszi rá.

### 4.14. Betöltési kapuk mérése

- **Időjelölők** az állapotgép átmeneteiből: navigáció kezdete → a menü első kezelhető képkockája (QG-LOAD-01); „Verseny" gomb → az első megjelenített képkocka a rajtrácson, kész megjelenítővel (QG-LOAD-02); visszaszámlálás kezdete → lámpák kialvása (QG-LOAD-03).
- Mérés mind az öt pályán, hidegen és melegen, öt ismétlés mediánjával.
- **Főszál-blokk:** hosszúfeladat-figyelővel; a betöltés alatt egyetlen feladat sem haladhatja meg a 100 ms-ot.
- **Első képkockák:** a rajt utáni első 300 képkockában nincs a keret kétszeresét meghaladó képkocka (az előmelegítés — W03 4.7 — valóban lefedi a látható anyagokat).
- **Mobil célok (sprintkapu):** hideg menü ≤ 6,0 s; hideg „Verseny" → rajtrács ≤ 10,0 s; meleg ≤ 4,0 s.

### 4.15. Regresszió-figyelő

- **Minden változtatásnál (CI, hardverfüggetlen számlálók):** rajzolási hívások és háromszögek rögzített kameraállásokon; könyvelt textúra- és geometria-bájtok; shader-/pipeline-szám; a kódcsomag és a kötegek mérete; a Node-beli allokáció-próba (4.8); a szimulációs lépés ideje Node-ban egy kalibrációs ciklushoz viszonyítva (figyelmeztetés 15%, hiba 30% romlásnál). Ezek GPU nélkül is megfogják a regressziók többségét.
- **Rendszeresen, valódi GPU-n (a tulaj gépén, ütemezve vagy kézzel indítva):** a gyors mátrix; az eredmény a `evidence/perf-history/history.jsonl` végére kerül.
- **Összevetés:** az utolsó öt elfogadott futás mediánjához. Jelzés, ha a p95 romlása > 5% **és** > 0,5 ms, a p50 romlása > 5%, a rajzolási hívások növekménye > 3%, vagy a heap növekménye > 5%.
- **Megerősítés A–B–B–A sorrendben:** alap build, jelölt build, jelölt build, alap build egy ülésben, ugyanazon a gépen; a regresszió megerősített, ha mindkét jelölt-futás rosszabb mindkét alap-futásnál a zajsávon túl.
- **Egyetlen küszöbforrás:** `data/perf/budgets.json` — ebből dolgozik a harness, a CI és a kapufuttató.
- **Önpróba:** a figyelő kimutat egy mesterségesen bevitt +10% rajzolási hívást és +1 ms főszál-késleltetést.

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. Szoftveres megjelenítőn mért adat nem bizonyíték. Funkciót futás közben némán kikapcsolni tilos; az egyetlen szabályozó a dinamikus felbontás. Optimalizálás csak mérés után, a szűk keresztmetszet megnevezésével; minden optimalizálás után a látvány- és determinizmus-kapuk újrafutnak.

**T-W19-01 — Teljesítmény-harness**
Cél: 4.1 és 4.2. Lépések: a W01 `perf` vázának kiépítése; cella-futtató; képkocka-napló; a három mérési mód; `result.json`; a szoftveres megjelenítő elutasítása; jegyzőkönyv-sablon. Elfogadás: W19-G1.

**T-W19-02 — Mobil mérőlánc**
Cél: 4.2 telefonos része. Lépések: mérőoldal távoli indítással; eredménygyűjtő a fejlesztői gépen; blokkolás és pihenő; hőmérséklet-olvasás. Elfogadás: egy hatcellás blokk felügyelet nélkül lefut és jegyzőkönyvet ad.

**T-W19-03 — Kapumátrix és bontás**
Cél: 4.3 és 4.4. Lépések: mátrix-leíró adatfájl; teljes és gyors mátrix; szakaszonkénti (S1, S2) kiértékelés; összesítő jelentés a legrosszabb cellákkal és a szűk keresztmetszettel. Elfogadás: a mátrix-jelentés mind a 90 cellára elkészül.

**T-W19-04 — Profilok hangolása**
Cél: 4.5. Lépések: a nem teljesítő cellák hangolása a rögzített sorrendben; a tartalék-szabály ellenőrzése; látvány-kapuk újrafuttatása; az automatikus választó táblája. Elfogadás: W19-G2, W19-G3.

**T-W19-05 — Memória-költségvetés és mobil textúrák**
Cél: 4.6. Lépések: heap-mérés kényszerített szemétgyűjtéssel; a könyvelés formátum-tesztjei és keresztellenőrzése; a célformátum-választó; a legrosszabb eset build-idejű ellenőrzése. Elfogadás: QG-MEM-01.

**T-W19-06 — Szivárgás-mátrix**
Cél: 4.7. Lépések: műveletsor-futtató; számláló-gyűjtés; meredekség-számítás; megtartási lánc mentése bukáskor; a talált szivárgások javítása a gazda-modulban. Elfogadás: W19-G4, QG-MEM-02.

**T-W19-07 — Allokáció- és szemétgyűjtés-audit**
Cél: 4.8. Lépések: Node-próba; böngészős profilozás; a tíz legnagyobb allokáló hely megszüntetése vagy indoklása; szünet-statisztika. Elfogadás: W19-G5.

**T-W19-08 — Munkás-készlet és ADR-012**
Cél: 4.9. Lépések: a készlet méretezése és prioritása; mérés a döntési szabályhoz; az ADR megírása; ha a döntés a munkás: megvalósítás a determinizmus- és késleltetés-kapuk újramérésével. Elfogadás: az ADR lezárva méréssel; QG-SIM-01 és QG-HAND-04 PASS.

**T-W19-09 — Mobil profil és hő-próba**
Cél: 4.10 és 4.11. Lépések: képkocka-ütemezés; életciklus; készülék-besorolás; a 30 perces próba futtatója és jelentése. Elfogadás: W19-G6.

**T-W19-10 — Android-héj és ADR-013**
Cél: 4.12. Lépések: mérés mindkét héjban; az ADR; Gradle-projekt; aláírási folyamat a repón kívüli kulccsal; életciklus-kezelés. Elfogadás: W19-G7.

**T-W19-11 — Offline assetek és betöltési kapuk**
Cél: 4.13 és 4.14. Lépések: `tools/offline-pack`; letöltés offline használatra; kvóta-kezelés; időjelölők; betöltési mérések mind az öt pályán. Elfogadás: QG-LOAD-01, QG-LOAD-02, QG-LOAD-03, W19-G9.

**T-W19-12 — Regresszió-figyelő**
Cél: 4.15. Lépések: hardverfüggetlen számlálók a CI-ben; történet-fájl; összevetés és jelzés; A–B–B–A segédszkript; önpróba. Elfogadás: W19-G8.

## 6. Kódminőségi elvárások

- A harness **nem módosítja** a mért viselkedést: a mérés többletköltsége ≤ 0,1 ms képkockánként, és kikapcsolt állapotban nulla (a kiadási buildből a mérőkód kimarad).
- A percentilis-, meredekség- és összevetés-számítások tiszta függvények, egységteszttel.
- Küszöb a kódban nincs: minden érték a `data/perf/budgets.json`-ból jön.
- Minden optimalizálás commitja tartalmazza az előtte és utána mérést (azonos cella, azonos mód).
- A héj natív kódja ≤ 300 sor, statikus elemzővel ellenőrizve; titok (kulcs, jelszó) nem kerülhet a repóba — a CI titok-keresővel őrzi.
- Mérő- és hibakereső URL-paraméter csak a mérő- és fejlesztői buildben él, a dokumentált listából (W02 4.6).

## 7. Tesztterv

**1. Statikus:** típus, lint; a költségvetés- és mátrix-fájlok sémája; titok-kereső; a héj kódméret-korlátja.

**2. Egységtesztek**
- Percentilis (legközelebbi rang) ismert sorozatokon; üres és egyelemű ablak.
- Kihagyottképkocka-számláló 60 és 30 FPS célra.
- Heap-meredekség (lineáris illesztés) szintetikus sorokon.
- Regresszió-összevetés: zajsávon belül nincs jelzés; azon túl van.
- Textúra-bájt számítás formátumonként és mip-lánccal (a 4.6 táblázat értékei).
- Képkocka-ütemezés: `k` értéke 60, 90, 120, 144 Hz-re.
- A munkás-készlet prioritási sora.

**3. Determinisztikus szcenáriók:** a Node-beli allokáció-próba; a szimulációs lépés időmérése kalibrációval; QG-SIM-01 a mérő-buildben (a harness nem változtat a hash-en); ha a szimuláció munkásba került: hash-egyezés a főszálas futással.

**4. Integráció:** a harness egy cellát fej nélküli böngészőben végigfuttat (funkcionálisan — az eredmény `CI` profilú, PASS-t nem adhat); a szivárgás-mátrix műveletsorai lefutnak és számlálót adnak.

**5. Böngészős füstteszt (CI):** offline alapcsomag: hálózat nélkül a kontrollpályán a futam elindul; kiürített gyorsítótár → hibaképernyő; a letöltés offline használatra megszakítható és folytatható.

**6. Képernyős és teljesítményteszt (a tulaj gépein)**
- Teljes mátrix D-REF, D-MIN, M-REF profilon.
- 20 perces futam (QG-MEM-01) és a szivárgás-mátrix (QG-MEM-02).
- Betöltési mérések hidegen és melegen.
- 30 perces hő-próba.
- Android-csomag: telepítés, hálózat nélküli futam, életciklus-próbák (háttér és előtér tízszer, vissza gomb, kontroller).

**7. Kézi próba (a tulaj):** húsz perc játék telefonon és asztali gépen a legrosszabb cellában (éjszaka, vihar, 20 autó): érezhető-e akadás, melegedés, bemeneti késés; a megfigyelések a jegyzőkönyvbe.

## 8. QA-kapuk

**Belépési kapuk:** W01–W18 kilépési kapui.

**Kilépési kapuk:**

| Kapu | Mérőszám | Küszöb | Mérés | Bizonyíték |
|---|---|---|---|---|
| QG-PERF-01 | képkockaidő a teljes mátrixon és az S1 szakaszon | D-REF: p50 ≤ 12, p95 ≤ 16,7, p99 ≤ 25 ms · M-REF és D-MIN: p50 ≤ 28, p95 ≤ 33,3, p99 ≤ 50 ms | harness, 4.1–4.3 | `evidence/W19/QG-PERF-01/` |
| QG-PERF-02 | rajzolási terhelés a teljes mátrixon | D-REF ≤ 350 hívás, ≤ 2,5 M háromszög · D-MIN ≤ 250, ≤ 1,0 M · M-REF ≤ 150, ≤ 0,5 M | harness | `evidence/W19/QG-PERF-02/` |
| QG-MEM-01 | memória 20 perc futam után, a legrosszabb cellában | heap ≤ 500 MB / ≤ 250 MB; könyvelt GPU ≤ 1,5 GB / ≤ 0,5 GB | harness, 4.6 | `evidence/W19/QG-MEM-01/` |
| QG-MEM-02 | szivárgás 10 újraindítás + 10 pályaváltás után | heap-növekmény ≤ 5 MB; geometria- és textúraszám változatlan | 4.7 | `evidence/W19/QG-MEM-02/` |
| QG-LOAD-01 | hideg betöltés a menüig (D-REF, 50 Mbit/s) | ≤ 4,0 s; meleg ≤ 1,5 s | 4.14 | `evidence/W19/QG-LOAD-01/` |
| QG-LOAD-02 | „Verseny" → első képkocka a rajtrácson, mind az öt pályán | hideg ≤ 6,0 s, meleg ≤ 2,5 s; főszál-blokk ≤ 100 ms | 4.14 | `evidence/W19/QG-LOAD-02/` |
| QG-LOAD-03 | visszaszámlálás | a beállított idő ± 50 ms; p95 képkockaidő ≤ 20 ms | 4.14 | `evidence/W19/QG-LOAD-03/` |
| W19-G1 | megismételhetőség | öt ismétlés p95 értékének relatív szórása ≤ 5% a hat legrosszabb cellán | harness | `evidence/W19/W19-G1/` |
| W19-G2 | mátrix-lefedettség | 90/90 cella PASS mindhárom profilon | mátrix-jelentés | `evidence/W19/W19-G2/` |
| W19-G3 | tartalék és simaság | render-skála időátlaga ≥ 90%; minimumon ≤ 1% idő; kihagyott képkocka ≤ 1%; nincs 100 ms fölötti köz | harness, zárolt futás | `evidence/W19/W19-G3/` |
| W19-G4 | szivárgás-mátrix | minden számláló a 4.7 szerint | műveletsor-futtató | `evidence/W19/W19-G4/` |
| W19-G5 | allokáció és szemétgyűjtés | ráta ≤ 100 KB/s; szünet ≤ 8 ms (M-REF ≤ 16 ms); Node-próba ≤ 64 KB; hosszú feladat verseny közben 0 | 4.8 | `evidence/W19/W19-G5/` |
| W19-G6 | 30 perces hő-próba (M-REF) | 4.11 kapufeltételei | hő-próba futtató | `evidence/W19/W19-G6/` |
| W19-G7 | Android-csomag | tiszta klónból épül; kiadási aláírás; hálózat nélküli futam a kontrollpályán; életciklus-próbák hibátlanok; tiltott beállítás nincs | build + kézi próba | `evidence/W19/W19-G7/` |
| W19-G8 | regresszió-figyelő | az önpróba mindkét mesterséges romlást jelzi; a történet-fájl íródik | önpróba | `evidence/W19/W19-G8/` |
| W19-G9 | mobil betöltés | hideg menü ≤ 6,0 s; hideg rajtrács ≤ 10,0 s; meleg ≤ 4,0 s | 4.14 | `evidence/W19/W19-G9/` |

A QG-PERF, QG-MEM, QG-LOAD kapuk és a W19-G1…G3, G6, G7, G9 csak valódi hardveren, a tulaj mérésével adhatók ki; bizonyíték nélkül **NOT RUN**.

## 9. Nulla-regresszió ellenőrzőlista

- [ ] W01–W18 kapui újrafuttatva PASS a hangolt profilokkal.
- [ ] A szimulációs arany-hash-ek változatlanok (a hangolás és az esetleges munkás nem érinti a szimulációt).
- [ ] QG-VIS-01 és QG-VIS-02 mind az öt pályán PASS a hangolt profilokon (a pályakártyák képei újragenerálva; az új arany-képek tulajdonosi jóváhagyással).
- [ ] QG-STAB-02 és QG-STAB-03 a hangolt LOD- és láthatóság-beállításokkal PASS.
- [ ] QG-HAND-04 és a W07 bemeneti próbái PASS (különösen, ha a szimuláció munkásba került).
- [ ] QG-AUDIO-01 a mobil képkocka-ütemezés mellett PASS (késett hangesemény 0).
- [ ] QG-HUD-01 a mobil profilon PASS.
- [ ] A `selftest:gates` bővült: második terhelés-szabályozó; szoftveres megjelenítőn kiadott teljesítmény-PASS; küszöb a kódban; titok a repóban.
- [ ] A legacy tiltott útvonalai (benne a régi `android/`) érintetlenek.

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| A tulaj mérései késnek vagy a hardver eltér a referenciától | a kapuk NOT RUN-ban maradnak | a mérőlánc egy paranccsal indul; a jegyzőkönyv rögzíti a tényleges hardvert; eltérő hardver esetén a kapu HOLD, nem PASS |
| A mobil szimulációs keret nem tartható | QG-PERF bukás M-REF-en | ADR-012 (munkás); az AI döntési ütemének hangolása determinisztikusan; a mezőny LOD-ja |
| A hangolás rontja a látványt | QG-VIS visszaesés | a hangolási sorrend; látvány-kapuk minden hangolás után |
| A GPU-időmérő nem érhető el | a bontás hiányos | B vagy C mérési mód; a bontás „n/a", becslés nélkül |
| A WebView eltérően viselkedik a böngészőtől | második hibaforrás | az A út az ajánlott; a B út külön minősítése a gyors mátrixon |
| Zajos mérés hamis regressziót jelez | elvesztegetett idő | zajsáv; A–B–B–A megerősítés; öt futás mediánja |
| A telefon hőmérséklete miatt a mátrix torzul | hamis FAIL | blokkok pihenővel; induló hőmérséklet-feltétel |
| Aláírókulcs elvesztése vagy kiszivárgása | nem frissíthető vagy hamisítható csomag | kulcs a repón kívül, biztonsági másolattal; a folyamat dokumentálva a tulajnak |

**Visszaállás:** a hangolás adatfájl-változtatás (`profiles.json`, `budgets.json`) — commitonként revertálható. A szimuláció munkásba helyezése egyetlen kapcsolóval (lejárati sprinttel) visszaállítható a főszálra, amíg a két út hash-egyezése bizonyított. Az Android-csomag a web buildtől független termék: hibája a webes kiadást nem érinti.

## 11. Leadandók és Definition of Done

**Leadandók:** teljesítmény-harness és mobil mérőlánc; mátrix-leíró és `budgets.json`; hangolt `profiles.json`; mátrix-jelentés a három profilra; memória-, szivárgás- és allokáció-jelentés; ADR-012 és ADR-013; mobil képkocka-ütemezés; hő-próba jelentés; `game/android/` Gradle-projekt és aláírási útmutató; `tools/offline-pack`; regresszió-figyelő történet-fájllal; mérési jegyzőkönyv-sablon; `evidence/W19/`.

**Kész, ha:**

- [ ] a T-W19-01…12 lezárva, bizonyítékkal;
- [ ] W19-G4, W19-G5 (Node-rész), W19-G8 **PASS** automatizáltan;
- [ ] QG-PERF-01/02, QG-MEM-01/02, QG-LOAD-01/02/03, W19-G1…G3, W19-G5…G7, W19-G9 PASS a tulaj mérésével — vagy dokumentáltan NOT RUN és a sprint HOLD;
- [ ] a 9. fejezet listája kipipálva;
- [ ] a `plans/README.md` állapottáblája frissítve.

## 12. Függelék

### 12.1. Típusvázlatok

```ts
type MeasureMode = 'A' | 'B' | 'C';

interface PerfCell {
  readonly track: TrackId;
  readonly weather: 'dry' | 'rain' | 'storm';
  readonly fieldSize: 1 | 12 | 20;
  readonly camera: 'chase' | 'cockpit';
  readonly profile: 'D-REF' | 'D-MIN' | 'M-REF';
}

interface FrameSample {
  tMs: number; intervalMs: number;
  simMs: number; prepMs: number; uiMs: number; audioMs: number; otherMs: number;
  gpuMs: number | null;            // null = nincs mérés (becslés tilos)
  drawCalls: number; triangles: number; renderScale: number;
  simSteps: number; timeDebtMs: number; segment: 'S1' | 'S2';
}

interface Budget { p50Ms: number; p95Ms: number; p99Ms: number; drawCalls: number; triangles: number; heapMb: number; gpuMb: number; }

/** Tiszta függvény: legközelebbi rang szerinti percentilis. */
function percentile(sortedAsc: readonly number[], p: number): number;

/** Tiszta függvény: regresszió-jelzés a zajsáv figyelembevételével. */
function isRegression(candidate: number, baselineMedian: number, relTol: number, absTol: number): boolean;

interface LeakOp { readonly id: string; readonly repeats: number; run(): Promise<void>; }
```

### 12.2. Mérési jegyzőkönyv (kötelező mezők)

| Mező | Példa |
|---|---|
| Build-azonosító és commit | a beégetett érték |
| Profil és tényleges hardver | D-REF; CPU, GPU, RAM, kijelző és frissítés |
| Böngésző és verzió; indítókapcsolók szó szerint | — |
| Mérési mód | A, B vagy C |
| Megjelenítési út | az ADR-001 szerinti |
| Környezet | hőmérséklet; telefonnál induló akkumulátor-hőmérséklet és töltöttség |
| Mátrix | teljes vagy gyors; a cellák listája |
| Eltérések a protokolltól | bármi, ami nem a 4.2 szerint történt |
| Mérő személy | a tulaj vagy „automata" |

A jegyzőkönyv nélküli mérés nem bizonyíték.

### 12.3. A legacy megfelelői

| Legacy megoldás | Új megoldás |
|---|---|
| mérés 640×360-on, szoftveres megjelenítőn | mérés valódi hardveren, rögzített protokollal; a szoftveres megjelenítő nem adhat PASS-t |
| FPS-őr + mobil FPS-őr + vissza nem álló hővédelem | egyetlen, visszafordítható szabályozó: dinamikus felbontás; profilváltás csak felhasználói döntéssel |
| 831 + 782 konstruktor, 90 felszabadítás | erőforrás-hatókörök; szivárgás-mátrix nulla tűréssel |
| képkockánkénti bejárás és allokáció | allokációmentes állandósult állapot, méréssel őrizve |
| fájl-eredetű WebView általános fájl-hozzáféréssel | megbízható webes tevékenység vagy biztonságos eredetű WebView-héj (ADR-013) |
| kézi APK-szkript, repón kívüli forrás, hibakereső kulcs | Gradle-build a repóból, kiadási aláírás repón kívüli kulccsal |
| négy platform kapuk nélkül | egy web build, az Android csak csomagolás; ugyanazok a kapuk |
