# W16 — További pályák, moduláris környezet-készlet, streaming

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | Web |
| Előfeltétel | W15 (elfogadott hős-pálya, készlet, `tools/env-export`, `tools/track-card`), W04 (kötegek, betöltő, gyorsítótár, memória-könyvelés). A W15-tel együtt adott, és a sprint használja: W05 (séma, validátor, lekérdezés), W06 (ütközés), W09–W10 (sebességprofil-eszköz, futam- és boxszcenáriók), W11–W13 (preset, árnyék, nedvesség) |
| Érintett könyvtárak | `game/assets-src/env-kit/**`, `game/assets-src/track-piece/**`, `game/assets-src/hdri/**`, `game/assets-src/ui/**` (előnézeti képek), `game/data/tracks/**`, `game/data/ai/speed-profiles/**`, `game/data/graphics/**` (új presetek), `game/data/licenses.json`, `game/schemas/**`, `game/src/render/environment/**`, `game/src/render/streaming/**`, `game/src/game/**` (bekötés), `game/tools/hlod-build/**`, `game/tools/env-export/**`, `game/tools/gates.json`, `game/tests/**`, `game/docs/track-cards/**`, `game/docs/adr/**`, `game/evidence/W16/**`; kizárólag a T-W16-06-ban: `game/src/sim/{track,vehicle}/**`, `game/src/render/camera/**` |
| Tiltott területek | a legacy (alapvonal: `699b8be`); valódi pálya neve, nyomvonala, épülete; hivatkozás a `data/tracks/_candidates/` elemeire; futásidejű geometria-összevonás; globális színszűrő minden pályára |
| Kapcsolódó hibák | DEF-002, DEF-007, DEF-027, DEF-039 |
| Kapcsolódó kapuk | pályánként: QG-VIS-01, QG-VIS-02, QG-PERF-01, QG-PERF-02, QG-LOAD-02, QG-STAB-02, QG-STAB-03, QG-STAB-04, QG-AI-01; továbbá QG-MEM-02, QG-SIM-01, QG-LEGAL-01; sprintkapuk: W16-G1…G7 |
| Átvett elemek | RE-078 (a W15 készlete és eszközei); a legacyból kizárólag a **pályatípusok** változatossága: RE-002 (típusonkénti méret-sávok, név nélkül), RE-003, a leltár 10. fejezete; tanulságként RE-035 (példányszám a buildben ellenőrzött), RE-039 (a látótér-vágás nem vágott) |
| Közös szabályok | `plans/KOZOS_ALAP.md`, `plans/SPRINT_TERKEP.md` W16 szakasza; a kézikönyv 11. fejezete |

## 1. Cél és eredmény

**Cél:** bizonyítani, hogy a hős-pálya minősége **átvihető** — három további, egymástól jól megkülönböztethető arculatú pályára —, és hogy a pályák a memóriakereten belül, akadás nélkül tölthetők és üríthetők.

**Mérhető eredmények:**

1. Három új fiktív pálya, mindegyik saját pályakártyával, a hat tengelyen legalább 2-es ponttal, kizáró ok nélkül (QG-VIS-01 pályánként); 0 nem véges képpont minden profilon (QG-STAB-04).
2. Állandó 300 km/h-val végigvezetett nézőponttal, minden szektorhatáron át: egyetlen képkocka sem hosszabb 50 ms-nál, és sehol nem látszik lyuk vagy fekete folt (W16-G1).
3. Tíz pályaváltás után, amely az öt pálya mind a tíz párját egyszer érinti, a heap-növekmény ≤ 5 MB, az erőforrásszám változatlan (QG-MEM-02); a környezet textúra-memóriája a kör minden pontján ≤ 300 MB (`high`), illetve ≤ 100 MB (`mobile`) (W16-G7).
4. A nyolcas alakú pálya kereszteződése minden rendszerben helyesen működik: ütközés a fallal és a másik szinten haladó autóval, rangsor, AI, kamera, árnyék, nedvesség (W16-G3).
5. A játékban egyetlen valódi pálya neve vagy nyomvonala sem szerepel; a 31 legacy pálya sorsa tételesen dokumentált (W16-G6).
6. Mind az öt pálya a rajtrács első képkockájáig a betöltési kereten belül marad (QG-LOAD-02).

**Nem cél:** tíznél több pálya; pályaszerkesztő a játékosnak; a pályaválasztó felülete (W17 — a metaadat elkészül).

## 2. Kiinduló állapot

- **Harmincegy pálya, ebből huszonnyolc valódi pályáról mintázva.** Az adatbázis a játékfájlba ágyazva él; a külön `tracks/tracks.json` ebből 27 pályát és 381 kontrollpontot tartalmaz, további négy pálya csak az `index.html`-ben van. A beágyazott adat: [index.html:6321] `const TRACK_DB={"version":1,"description":"APEX Motorsport pálya-adatbázis.`, valódi nevekkel: [tracks/tracks.json:8] `"name": "Circuit de Monaco",` és [tracks/tracks.json:237] `"name": "Marina Bay Street Circuit",` (DEF-039). A nyomvonalak közelített vezérlőpontok; egy pálya a hibájuk miatt „eltűnt": [CHANGELOG.md:38] `- Monaco eltűnés gyökérok: visszaforduló kontrollpontok 141° törés/Rmin 12,7 m`, és a szigorú geometriai auditon a 31-ből a javítás előtt tíz, utána is öt bukott: [CHANGELOG.md:39] `Mind a 31 pálya audit: 21/31→26/31 PASS szigorú`.
- **A pályák legfeljebb 0,45-ös léptékben futnak:** [ARCHITECTURE.md:143] `CatmullRom zárt spline, 0,45× játék-skála, szélesség/emelkedő/napszak az`, 5200 m-es felső korláttal: [index.html:7022] `const target=Math.min(def.length_km*1000*.45,5200);` — a két leghosszabb pályán ezért a lépték 0,38, illetve 0,25. A szélesség méterben marad, így a sugár, a féktáv és az útszélesség aránya torz. A lépték a betöltő kódjáé: a kontrollpontok 0–1 közé normalizáltak.
- **A rajzolási terhelést futásidejű összevonás kezeli, óriási cellákkal:** [index.html:31337] `~1 750 mesh/frame maradt: lelátó-darabok, korlátok, épület-részek` → [index.html:31339] `árnyék-flagek + 520 m-es térbeli cella szerint összeolvasztjuk őket`, saját kill-switch-csel: [index.html:31346] `const ENV_MERGE_ENABLED=!(typeof location!=="undefined"&&/[?&]nomergeenv=1/.test(location.search));`. A cella asztali gépen 520 m, mobilon és alacsony minőségen 260–520 m, az apró elemeknél 780 m: [index.html:33130] `const _cell=_mega?780:(_envDrawMob()?520:(_mobAM2?260:(_mob?300:520)))`. Az 520 m-es cella fél átlója 368 m: a teljes cella kirajzolódik, ha egy sarka látszik. Hogy ez a vágást megöli, azt a példányfürtökön meg is mérték: [ITERATION_LOG.md:3172] `chunk-sugarak 400–944 m voltak`, emiatt a [ITERATION_LOG.md:3174] `frustum- és távolság-culling gyakorlatilag sosem vágott`.
- **A távolsági vágás kézi nyilvántartás:** [index.html:24009] `const _perf29Chunks = [];`, amelyet a környezet-építőnek kell visszaállítania ([index.html:29904] `perf29ResetChunks();perf29ForceShadow(); // sprint40/29`), az összevonó lépéseknek pedig egyenként kell kivenniük belőle az eltüntetett hálókat.
- **Pályaváltáskor utólagos takarítás van, nem erőforrás-életciklus** (DEF-027). A régi környezetet a teljes jelenet bejárásával, hivatkozás-gyűjtéssel szabadítja fel: [index.html:28870] `function disposeEnvGroupP0(oldGroup){ /* P0: referencia-szamolt dispose palyavaltaskor */`; ami nem érhető el az anyagmezőkből, azt csak a mobil és az alacsony ág takarítja, a hiba pedig egy globális változóba kerül, a naplóba nem: [index.html:28899] `}catch(e){window.__apexEnvDispose={error:String(e&&e.message||e)};}`. A teljes fájlban 1613 geometria- és anyag-konstruktorra 90 felszabadítás jut.
- **Arculat:** a fény, a köd és a színkorrekció közös napszak-presetekből jön. A pályához kötött lista kilenc sorból áll: [index.html:38156] `const APEX_LIGHT_TRACK_MAP = {`; a 31-ből 22 pálya ezért ugyanazt a három-négy közös képet kapja, három másik pedig egy negyedik pálya presetjét: [index.html:38163] `"bahrain|night": "qiddiya-night",`. Saját tartalma (jellegzetes épületek) a pályák egy részének van, de dobozokból, kódban.

**Az új váz állapota (`main`, `699b8be`, 2026-12-22).** A W01–W11 első változata él; W16-munka nincs: a `game/src/render/` alatt nincs `environment` és `streaming`, a `game/tools/` alatt nincs `hlod-build`. Forrásolvasás eredménye, nem állapotítélet:

| # | Megfigyelés | Teendő |
|---|---|---|
| V-01 | A `data/tracks/_candidates/` 19 jelöltjének belső megjegyzése és `sourceLegacyId` mezője valódi pályára mutat (W05 P-09) | a W05 generálja újra; itt a kiadott csomag vizsgálata (T-W16-11) |
| V-02 | Az autó–autó ütközés (`sim/vehicle/collision.ts`) csak a vízszintes síkban vizsgál átfedést: a hídon és alatta egyszerre haladó két autó összeütközne | T-W16-06 |
| V-03 | Az AI a közeli autókat ±90 m-es **ívtávolságból** választja, ezért a két szint nem zavarja egymást; ezt a tulajdonságot ma egyetlen teszt sem védi | SC-CROSS (T-W16-06) |

**Tanulság:** a pálya akkor adható ki, ha (1) jogtiszta, (2) valós léptékű, (3) átmegy a validátoron, (4) van elfogadott pályakártyája. A legacy pályái közül ezt egyik sem teljesíti.

## 3. Hatókör

**Benne van:** a készlet általánosítása (témázható univerzális modulok + tématárak); három új pálya teljes tartalommal és kártyával; pályánkénti arculat-csomag; szektor-csomagolás; build-idejű összevont távoli geometria és helyettesítők; streaming-kezelő; fürtméret-szabály; a kereszteződés támogatása minden érintett rendszerben; pálya-metaadat a felületnek; sebességprofil a három új pályára; ADR-009 (mip-streaming); a legacy pályák megfeleltetési táblája; mérések és kártyák.

**Nincs benne:** további pályák a három fölött (a futószalag elkészül hozzájuk); felület (W17); a mobil profil végső hangolása (W19).

## 4. Műszaki specifikáció

### 4.1. A készlet általánosítása

- **Univerzális modulok** (a W15-ből): pályaszél, jelzések, világítás, lelátó, boxépület, rajtkapu, reklámkeretek. Ezek **témázhatók**: festésszín, tábla-felületek, kopottság az anyagparaméterekből és a pálya arculat-csomagjából — új geometria nélkül.
- **Tématárak:** pályánként legfeljebb 25 új modul (épületek, növényzet, terep-elemek, jellegzetes tárgyak), megosztott atlaszokkal, 1024-es (mobilon 512-es) textúrákkal. Textúra-keret: az univerzális modulok ≤ 60 / 20 MB, egy tématár ≤ 120 / 40 MB (`high` / `mobile`); a kettő együtt a 4.6 memória-táblájának első sora. Egy 1024-es, három textúrás készlet 4,2 MB, tehát a keretbe 28 készlet fér; mobilon 512-es méretben ugyanennyi 29 MB.
- **Leírók:** `assets-src/env-kit/universal/asset.json` és `assets-src/env-kit/<pálya>/asset.json` (W04 4.3); minden modulhoz licenc-bejegyzés.
- **Terep:** a pálya körüli domborzat előre gyártott háló (Blenderből), LOD-okkal és a W11 réteges talaj-anyagával; futásidejű terepgenerálás nincs.
- **Növényzet:** példányosított, LOD-olt készlet (fák, bokrok, fűcsomók) szélmozgással a csúcs-árnyalóban; távolban lapokká egyszerűsítve.

### 4.2. A három új pálya

Mindhárom **fiktív, saját nyomvonal**, valós (1:1) léptékben, a W05 sémája szerint, a W05 validátorán 0 hibával. A hossz névleges érték; a megjelenített név a T-W16-11 névütközés-vizsgálatáig munkanév.

| Munkanév | Arculat | Hossz | Jellegzetes nézetek | Kiemelt feltétel |
|---|---|---|---|---|
| `coast-golden` („Aranypart") | aranyórás tengerparti pálya: jachtkikötő, pálmasor, stadion-szakasz, hosszú árnyékok | kb. 5,1 km | (1) stadion-kanyar a lelátók között; (2) kikötői egyenes a hajókkal; (3) árnyékból napfénybe érkező gyors kanyar | alacsony napállás; az árnyék–napfény átmenetben az ideális ív aszfaltja a legsötétebb ponton is ≥ 25 (sRGB), a legnagyobb összefüggő, mindhárom csatornán ≥ 250-es folt az égbolt nélkül a kép ≤ 1%-a (W11 4.4) |
| `figure-eight` („Nyolcas") | naplementés dombvidéki pálya **kereszteződéssel** (felüljáró), óriáskerék, virágzó fasor | kb. 5,6 km | (1) a felüljáró alulról; (2) a felüljáró felülről; (3) az S-kanyarsor az óriáskerék előtt | a kereszteződés minden rendszerben (4.8); szabad magasság a híd alatt ≥ 6,0 m, ezért 1,0 m-es szerkezetnél a szintkülönbség ≥ 7,0 m (W05 4.6); a híd és a korlát proxyja nem metszi az útfelületet |
| `desert-night` („Sivatagi Fényív") | sivatagi éjszakai látványpálya: sziklafalak, emelt pályaszakasz, fényinstallációk, világító gyűrű | kb. 4,6 km | (1) érkezés az emelt szakaszra; (2) sziklaszoros; (3) a fénygyűrű alatti célegyenes | a féktáv a sötétben is látszik: a W15-G3 teljesül, és a sebességprofil minden fékzónájában az ív mintái a megvilágított zóna sávjába (60–110) esnek |

Mindegyik új pályának egy kártyája van (W15 4.9), két változattal: a saját **kiemelt** feltételében és **nappali kontrollban** (`day-control`: `day-clear` preset, `dry`).

| Pálya | Kiemelt változat (`variantId`): preset (W11), időjárás | MK-2 · MK-3 · MK-4 · MK-5 (MK-1 a rajtrács, MK-6 a boxutca-bejárat) |
|---|---|---|
| `coast-golden` | `golden-dry`: `golden-hour`, `dry` | stadion-kanyar be · ki · kikötői egyenes · árnyék–napfény átmenet |
| `figure-eight` | `dusk-dry`: `dusk` a nap horizont fölötti állásával (`sunSource: "hdri"`), `dry` — nap nélkül a híd nem vet árnyékot, és a 4.8 árnyék-sora nem mérhető | S-kanyarok be · ki · felüljáró alulról · felülről |
| `desert-night` | `night-dry`: `night-desert`, `dry` — **új** preset és új HDRI (a `night-city` városfénye itt idegen); adatként vehető fel, a W11-G2 szürke-kalibrációján átmenve, a W11 4.2 24 / 8 MB-os keretében | sziklaszoros be · ki · emelt szakasz · célegyenes a gyűrű alatt |

A mérőkamerák az UE-sáv azonos állásaival (U05 4.1) egyeznek, így a két sáv képei összevethetők. Mind az öt pálya legalább a `dry`, `rain_medium` és `rain_heavy` forgatókönyvet támogatja, mert a W19 mátrixa ezeket méri.

### 4.3. Pályánkénti arculat-csomag

`data/tracks/<pálya>/look.json`: változatonként (`variantId`, W15 12.1) a világítási preset (W11) és az égbolt **azimutja** — a napmagasság a HDRI-é, elforgatni nem lehet (W11 4.2), ezért más napmagassághoz másik HDRI kell; köd-preset (W12); `EV_pálya` expozíció-eltolás; színkorrekciós LUT **korlátozott erősséggel**; tábla- és szponzorkészlet; növényzet-paletta; környezeti hangréteg azonosítója (a W18 4. fejezetének pálya-alaphangja); időjárás-forgatókönyvek listája a W13 4.2 azonosítóival (`dry`, `overcast`, `damp`, `rain_medium`, `rain_heavy`, `front`, `drying`).

**Szabály:** a pályák közti különbség a **tartalomból** jön (terep, épületek, növényzet, fényirány), nem a színszűrőből. A LUT csatornánkénti eltérése a semlegestől ≤ 0,15 (W11 4.1, `gradeMaxDeviation`); a kártya nappali kontrollja és a „csak megvilágítás" hibakereső nézet leplezi le, ha a színezés pótol tartalmat. A felismerhetőséget a W16-G5 **LUT nélküli** képeken méri.

### 4.4. Szektor-csomagolás

Minden pálya környezete 400–600 m-es **környezeti szektorokra** bomlik (`envSector`, W15 4.1; nem azonos a versenybíró három időmérő szektorával): `n = kerekítés(L / 500 m)`, tehát az öt pályán 5, 8, 10, 11 és 9 szektor, egyenként 509–546 m.

**A 0. szektor a célvonal előtt 250 m-rel kezdődik** (`sStartM = L − 250`, átnyúlik a célvonalon). A 24 rajthely 196 m-re nyúlik vissza (W05 4.9): ha a 0. szektor a célvonalnál kezdődne, a mezőny az utolsó szektorban állna, amely nincs az induló készletben, és a játékos az összevont hálók között rajtolna. A validátor ellenőrzi, hogy minden rajthely a 0., minden boxhely a 0. vagy az 1. szektorba esik.

Csomagok:

| Csomag | Tartalom | Mikor töltődik |
|---|---|---|
| Alap | pályaadat, **teljes** ütközési geometria és proxyk; a teljes úttest, rázókő, kifutó és fal geometriája (W05 4.5) — ez soha nem streamel és nem egyszerűsödik; a távoli réteg teljes geometriája; minden szektor összevont távoli hálója; az összes anyag **leírása** az előmelegítéshez; a modul-atlaszok ≤ 512-es (mobilon ≤ 256-os) mip-szintjei | a pálya betöltésekor, a rajt előtt (a W04 `start:<pálya>:<autó>` kötegében, az első két szektorral együtt) |
| Szektor (részletes) | a közeli és középső réteg elemeinek példányai, a hozzájuk tartozó modulok, fénytérkép-részlet, szondák | igény szerint, előre (`track:<pálya>:sector:<n>`) |
| Felső szint | a modul-atlaszok felső mip-szintje és a távoli réteg nagy felbontású textúrái | az első képkocka után, háttérben (`track:<pálya>:far`); a módját az ADR-009 dönti el (4.12) |

- A szimulációhoz szükséges minden adat az **alap** csomagban van: a streaming kizárólag megjelenítési tartalmat mozgat, a determinizmust nem érinti.
- Az anyagok és árnyalók a rajt előtt előmelegítve (W03 4.7), **az átúsztató és az összevont változattal együtt**: ha csak a részletes anyag melegedne elő, az első szektorváltás fordítana shadert, és a hosszú képkocka biztos volna. Verseny közben a program-szám nem nő (W03-G4 számlálója).
- A szektorok szondái **offline** készülnek (W11 4.2): a be nem töltött szektorét az előmelegítés nem tudja előállítani. Egyszerre legfeljebb 10 (mobilon 8) helyi szonda él, preset-átmenet alatt 4.
- **Méretkeret:** a kapu a W04 induló készletére szól: `start:<pálya>:<autó>` ≤ 20 MB (`desktop`) / ≤ 8 MB (`mobile`), autóval és HDRI-vel együtt. Ebből a pályáé a W04 4.7 tervezési bontása szerint 9,0 / 3,6 MB; ennek felosztása (terv, nem kapu):

| Tétel | `desktop` | `mobile` |
|---|---|---|
| úttest, falak, proxyk, sütött mintasor | 1,8 MB | 0,7 MB |
| összevont hálók és atlaszok, legfeljebb 11 szektor | 2,5 MB | 0,8 MB |
| távoli réteg, helyettesítő lapok | 0,9 MB | 0,3 MB |
| anyagleírások, környezeti adat | 0,3 MB | 0,1 MB |
| az első két szektor | 3,5 MB | 1,7 MB |

  Egy további szektor letöltése ≤ 12 / ≤ 4,5 MB (a már letöltött közös fájlok nélkül), a teljes pálya ≤ 120 / ≤ 45 MB: a leghosszabb, 11 szektoros pályán 9,0 + 9 · 12 = 117, illetve 3,6 + 9 · 4,5 = 44,1 MB.

### 4.5. Összevont távoli geometria és helyettesítők

A `tools/hlod-build` build-időben szektoronként előállítja:

- a közeli és középső réteg **egyszerűsített, összevont hálóját**: ≤ 8 000 (mobilon ≤ 3 000) háromszög, ≤ 3 (mobilon ≤ 2) rajzolási hívás; 11 szektorral ez 88, illetve 33 ezer háromszög, a W15 4.6 keretének (0,75, illetve 0,28 millió) kb. 12%-a. Ez a W15-ben az `env-export` által készített hálók általánosítása; az eszköz a `harbor-night` és az `apex-oval` hálóit is újragenerálja;
- a háló **két atlaszát**: alapszín takarással (1024², mobilon 512²) és emisszív (512², mobilon 256²), amely a világító felületeket és a pályalámpák sütött fényét tartalmazza. **A nap és az ég fénye nem süthető bele:** ugyanaz a háló szerepel a kiemelt és a nappali változatban és minden időjárásban; a sütött napfény a második presetnél rossz irányból világítana. A nap és az ég futásidőben világítja meg, az emisszív tag szorzója a preset adata (nappal 0 a lámpákra);
- a jellegzetes távoli tárgyak (óriáskerék, daruk, fénygyűrű, városi sziluett) **helyettesítő lapjait**.

Követelmények:

- **Váltási hiba ≤ 2 képpont** 1080 soros képen, a **legkisebb** váltási távolságon (4.6: 300 m, mobilon 200 m). A W04 4.5 képletével `e_px = 1158 · e_m / d_m`, tehát 300 m-en a legnagyobb megengedett felületi eltérés 0,52 m; M-REF-en, 750 soros képen és 200 m-en 0,50 m — egy háló kiszolgálja mindkettőt. Ennél keskenyebb elem (oszlop, kerítésdrót) elhagyható vagy helyettesítő lapra kerül.
- **Fényesség:** a szektor képterületének átlagos megjelenített fényessége a két változatban legfeljebb 8 egységgel (0–255) tér el, mindkét világítási változatban, `dry` és `rain_medium` mellett.
- **Átúsztatás:** 0,25 s, egymást kiegészítő képpontmintával: ahol mindkét változat fed, minden képpontot pontosan az egyik ír, ezért nincs lyuk és nincs mélységharc. Egyszerre egy szektor úszik át; a két változat együttes terhelése is a W15 4.6 keretén belül marad.
- **Árnyék:** az összevont háló árnyékvető. 12°-os napmagasságnál egy 30 m-es lelátó árnyéka 141 m hosszú, tehát a 300 m-en túli, már összevont épület árnyéka is a 250 m-es árnyékzónába (W11 4.3) ér.
- **Determinizmus:** az egyszerűsítés és a sütés processzoron, rögzített maggal és a W04 4.5 szabályaival fut; GPU-s sütés nem ad bájtra azonos kimenetet.

### 4.6. Streaming-kezelő

- **Igény:** részletes szint kell a következő két halmaz **uniójára**; a többi szektor az összevont hálóját mutatja.

```
ablak(s, v)  = szektorok, amelyek metszik az [s − hátra, s + előre] ívet (körbefordulással)
               előre = max(előre_min, |v| · előre_s);  v < −5 m/s esetén a két oldal helyet cserél
térbeli(k)   = szektorok, amelyek bármely pontja a k. szektor középvonalától vízszintesen < R_közel
               (build-időben számolt lista; a W15 láthatósági listája nem szűkíti, mert az csak a színmenetre szól)
kívánt       = ablak(s, v) ∪ térbeli(k) ∪ térbeli(k + 1)       k: az aktuális szektor
```

| Paraméter | `high` | `mobile` |
|---|---|---|
| `előre_min`, `előre_s` | 600 m, 8 s (300 km/h-nál 667 m) | 500 m, 6 s (300 km/h-nál 500 m) |
| `hátra` | 300 m | 100 m |
| `R_közel` (egyben a legkisebb váltási távolság) | 300 m | 200 m |
| részletes szektorok legnagyobb száma | 8 | 6 |

  **Miért kell a térbeli tag:** ívhosszban mérve a nyolcas felső ága fél körre, kb. 2,8 km-re van az alsótól, és egy visszafordító túlsó szára is több száz méterre. Pusztán ívhossz szerint a játékos a híd alatt, 7 m-ről, összevont hálót látna, és a 2 képpontos váltási hiba nem volna tartható. A `k + 1` szektor listája azért kell, hogy a szomszéd legalább egy szektorhosszal (300 km/h-nál ≈ 6 s) előbb kerüljön a sorba. A korlátot a validátor bizonyítja: 300 km/h-nál a kör minden 10. méterén `|kívánt|` ≤ 8, illetve ≤ 6; túllépésnél a szektorhatárok vagy a nyomvonal módosul.
- **Források:** verseny közben a játékos autója. Visszajátszásban és szabad kameránál a kamera, amelynek `s` értéke a hozzá vízszintesen legközelebbi középvonalpont; a rendező (W20) a következő kamera helyét legalább 3 s-mal a vágás előtt második forrásként bejelenti, különben a vágás utáni kép összevont hálót mutatna közelről.
- **Betöltés:** a W04 betöltőjével — dekódolás workerben, GPU-feltöltés időszeletelve (képkockánként ≤ 2 ms D-REF-en, ≤ 3 ms M-REF-en); prioritási sor (a legközelebbi szektor elöl, ívben vagy térben mérve); megszakítás a futam generációszámával (W02 4.4), és ha a szektor már nem kívánt. A háló mindaddig az összevont, amíg a szektor **minden** erőforrása fel nem töltődött; részben kész szektor nem jelenik meg.
- **Ürítés:** egy szektor akkor ürül, ha legalább 10 s óta nem kívánt **és** a vége legalább 900 m-re a forrás mögött van (mobilon 3 s és 300 m). A két feltétel „vagy" kapcsolata hibás volna: a 300 m-es határ két oldala közt 20 s-nál hosszabb periódussal ingázó autó minden fordulónál ürítést és újratöltést váltana ki. Ha a részletes szektorok száma elérné a korlátot, a legrégebben nem kívánt ürül először, a két feltételtől függetlenül; kívánt szektor soha. Szektoronként saját erőforrás-hatókör (W02 4.10); a közös modul-atlasz hivatkozás-számláló alatt él (W04 4.11), ezért egy szektor ürítése a másikét nem viszi el.
- **Tartalék:** ha egy szektor nem készül el időben, az összevont háló marad látható — **soha nincs lyuk és nincs fekete folt**. Az összevont háló és az úttest soha nem ürül. A késést a `streamingLate` számláló rögzíti: egy szektor késik, ha az eleje az ívben 300 m-nél (mobilon 200 m-nél) közelebb van, vagy térbeli szomszédként az aktuális szektor listájában szerepel, és még nincs részletes szinten. Szektoronként és körönként legfeljebb egyszer számít; a számlálás a lámpák kialvásakor indul. A W04 4.9 szerinti végleges betöltési hiba (pl. `HTTP_STATUS`) ugyanide és a naplóba kerül, a futam folytatódik.
- **Memóriakeret** (textúrák; a W04 4.6 „környezet-készlet" sora): `high` ≤ 300 MB, `mobile` ≤ 100 MB; `ultra` profilon ≤ 500 MB, ha a QG-MEM-01 (≤ 1,5 GB) teljesül. A pálya közeli rétege (úttest, rázókő, fal: ≤ 300 / 120 MB) és a geometria-pufferek (≤ 120 / 40 MB) külön sorok ugyanott.

| Tétel | `high` | `mobile` |
|---|---|---|
| modul-atlaszok: univerzális + tématár, a futam végéig bent (4.1) | ≤ 180 MB | ≤ 60 MB |
| részletes szektorok saját textúrái (fénytérkép, egyedi tábla) | 8 × 9 = 72 MB | 6 × 3 = 18 MB |
| összevont hálók atlaszai, 11 szektor (4.5) | 19,2 MB | 4,8 MB |
| távoli réteg és helyettesítő lapok | ≤ 16 MB | ≤ 6 MB |
| **Összesen** | **287 MB** | **89 MB** |

- **Textúrák:** előbb az alacsony mip-szintek, utána a nagyok; a megoldást az ADR-009 dönti el (4.12).
- **Boxutca és rajt:** a rajtrács és a boxutca (0. és 1. szektor) a `RENDER_READY` előtt részletes szinten van; a többi kívánt szektor a rajtrácson és a visszaszámlálás alatt töltődik.
- **Állapotok** (szektoronként, táblázatos állapotgép): `hlodOnly` → `requested` → `uploading` → `fadingIn` → `detailed` → `fadingOut` → `hlodOnly`. Megszakítás vagy hiba `requested` és `uploading` állapotból `hlodOnly`-ra visz, teljes felszabadítással; `fadingOut` közben újra kívánttá váló szektor `fadingIn`-re fordul, újratöltés nélkül. Kontextusvesztés után a W03 4.3 szerint minden szektor `hlodOnly`-ról indul újra.

### 4.7. Fürtméret-szabály — nincs óriáscella

A **részletes** réteg példány-fürtjeinek és build-időben összevont hálóinak befoglaló átlója korlátos: közeli réteg ≤ 80 m, középső réteg ≤ 200 m. A szabályt a build ellenőrzi; így a látótér-vágás ténylegesen vág. Kivétel a 4.5 összevont távoli hálója és a távoli réteg: ezek szektornyi vagy nagyobb kiterjedésűek, ezért a költségüket a 4.5 háromszög- és hívás-kerete korlátozza, nem a vágás.

**A vágás hatékonysága:** `kirajzolt / betöltött` a részletes szektorok háromszögeire, a két számban ugyanazzal a LOD-választással; a „betöltött" csak a kívánt szektorokat számolja. A követő kamera képeiből, a kör 10 m-enkénti mintáin, 16:9-es képen: **átlaga ≤ 70%**. A küszöb számpróbából jön (12.4): a két korláttal az arány pályaalaktól függően 57–64%, 520 m-es cellákkal 95% fölött van. A 45%-os cél nem volna teljesíthető, mert az ablak kétharmada a kocsi előtt van, tehát látszik.

A hívásszámot a W15 4.6 szabálya tartja kézben (fürtönként és atlaszonként egy hívás); a hívás-keret túllépésére a nagyobb fürt nem megoldás.

### 4.8. Kereszteződés — követelmények rendszerenként

A pályaadat `crossings` blokkja (W05 4.1) jelenti be a kereszteződést; szintkülönbség ≥ 6,0 m szabad magasság + a szerkezet vastagsága. „Kész" = a szomszéd sprint specifikációja már tartalmazza, itt csak bizonyítani kell; „új" = itt készül el.

| Rendszer | Követelmény | Állapot |
|---|---|---|
| Pálya-lekérdezés (W05 4.4) | a vetítés az előző ívhossz ±30 m-es környezetében keres, az újrakeresés csak a 2,5 m-en belüli magasságú mintákra terjed ki — a híd alatt haladó autó nem „ugrik át" a felső szakaszra | kész |
| Falak, felületek (W05 4.4) | a fal csak a saját magassági sávjában ütközik; a felület az ívhosszból jön, tehát szintenként külön | kész |
| Autó–autó ütközés (W06 4.8) | a pár kiesik az előszűrésben, ha a két vonatkoztatási pont magasságkülönbsége > 2,5 m (a vetítés szintszűrésével azonos küszöb); e nélkül a síkbeli dobozteszt a hídon és alatta egyszerre haladó két autót összeütközteti (V-02) | **új** |
| Versenybíró (W09 4.1) | a rangsor kapukból áll — a kereszteződés nem keveri; a kapu csak ±2,5 m magasságon belül jelez (W05 4.4), ezért téves „rossz irány" vagy „kihagyott kapu" nincs | kész |
| AI (W09, W10) | a „közeli autó" ívtávolságból adódik; a két szint ívben fél körre van egymástól, ezért a hídon haladó autóra az alatta haladó nem reagál | kész, teszt nélkül |
| Kamera (W08 4.3) | a söprés a híd alsó élére és pilléreire is fut; a híd alatt minden állvány ≥ 0,30 m-re marad (QG-STAB-03) | kész; a proxy **új** |
| Nedvesség (W13 4.3) | a `drainage` blokk a híd alatti szakaszt fedettnek jelöli (nem esik rá), a hídon lévőt nem; a rács ívhossz szerint paraméterezett, ezért a két szint nem keveredik; az esőcsíkokat a felülnézeti fedettség-térkép állítja meg | pályaadat **új** |
| Árnyék (W11 4.3) | a híd árnyéka az alsó szakaszon stabil: rögzített világpontok árnyéktényezőjének időbeli szórása ≤ 0,005 (a W11-G3 mérése, a híd alatt) | mérés **új** |
| Streaming (4.6) | a felső ág szektora a térbeli szomszédság miatt részletes, amikor a kocsi alatta halad | **új** |
| Minitérkép (W17) | a felüljáró megszakítással rajzolva (`gap`, a pálya-metaadatban) | adat **új** |

### 4.9. Pálya-metaadat a felületnek

`data/tracks/<pálya>/meta.json`: stabil azonosító (a mentésekhez, W20), megjelenített név (hu/en), hossz, kanyarszám, szintkülönbség, az időmérő szektorok határai, minitérkép-vonal (a kereszteződés jelölésével), előnézeti kép, támogatott időjárás-forgatókönyvek, ajánlott osztályok, `release` kapcsoló. A típus: 12.1. A hossz, a szintkülönbség és a szektorhatárok a `track.json`-ból generáltak; eltérés validálási hiba.

Az előnézeti képet a pályakártya-eszköz menti a futó buildből, és **forrásként** kerül az `assets-src/ui/preview-<pálya>/` alá. Build közben nem készülhet, mert akkor a build a saját kimenetétől függne, és a QG-BUILD-01 nem volna teljesíthető.

### 4.10. A 31 legacy pálya sorsa

**Szabály:** valódi pálya neve, nyomvonala és jellegzetes épülete licenc nélkül nem kerül a játékba. Valódi pálya kizárólag írásos licenc és ADR alapján jöhet szóba — ez a tulaj döntése. **Kiadni csak olyan pályát lehet, amely a validátoron 0 hibával átment, és a pályakártyájának minden előírt változata PASS:** a `release: true` értéket a build csak ilyen bizonyítékkal fogadja el, a `dist` pedig csak `release: true` pályát tartalmaz.

| Legacy pályák | Sors | Mi él tovább |
|---|---|---|
| `monaco`, `las-vegas`, `singapore`, `baku`, `jeddah`, `neon-city` | kivezetve | az **éjszakai utcai pálya** típusa → `harbor-night` (W15) |
| `abu-dhabi`, `miami`, `melbourne`, `barcelona`, `zandvoort` | kivezetve | a **tengerparti, aranyórás** típus → `coast-golden` |
| `suzuka` | kivezetve | a **nyolcas alak felüljáróval** mint típus → `figure-eight` (saját nyomvonallal) |
| `qiddiya`, `bahrain`, `qatar`, `desert-highway` | kivezetve | a **sivatagi éjszakai látványpálya** típusa → `desert-night` |
| `daytona` | kivezetve | az **ovál** típusa → `apex-oval` (kontrollpálya) |
| `spa`, `silverstone`, `monza`, `hungaroring`, `interlagos`, `cota`, `red-bull-ring`, `shanghai`, `imola`, `montreal`, `mexico-city`, `le-mans`, `nurburgring-gt`, `apex-alpen` | kivezetve | a **klasszikus állandó pálya** típusa — későbbi fiktív pálya jelöltje (hátralék), ebben a sprintben nincs utódja |

A táblázat 31 sora: 27 pálya a `tracks/tracks.json`-ból és négy, amely csak az `index.html`-ben él (`qiddiya`, `apex-alpen`, `neon-city`, `desert-highway`); az `index.html` újrarajzolt rétegében a 31 pálya együtt 814 kontrollpont.

A legacy vezérlőpont-adatai **nem** kerülnek át. Az ok két csoportban más:

- **28 valódi pálya:** a róluk mintázott vonal jogi kockázat.
- **Három kitalált pálya** (`apex-alpen`, `neon-city`, `desert-highway`): a vonaluknál idegen forrásra utaló jel nincs, de a pontok 0–1 közé normalizáltak, igazolható képarány, dőlés és szélesség nélkül; a `neon-city` hangulata ráadásul egy kereskedelmi játékot, a `desert-highway` egy referenciaképet követ (RE-003). Alapértelmezés a kivezetés; átdolgozásukról a tulaj dönthet, új nyomvonal-tervvel.

A W05 importja a **validátor próbája**: a `data/tracks/_candidates/` jelöltjei nem kerülnek kiadott pályába, a manifestbe és a `dist`-be sem (W05 4.3). Az átvehető tudás a naplókban van: mi romlott el és miért (pl. a túl kis sugarú visszafordulók), ezt a W05 validátora már szabályként tartalmazza.

**Tiltott-szó ellenőrzés:** a W04 és a W14 listája kibővül a 28 valódi pálya nevével, azonosítójával és városával (a `tracks/tracks.json` `name`, `id`, `city` mezőiből és a leltár 10. fejezetéből). Az egyezés egész szavas, kis- és nagybetűt, ékezetet nem különböztet meg: részszóra keresve a `spa` a `space`, a `cota` a `dakota` szóban is találat volna. Vizsgált anyag: a `dist` minden szöveges fájlja, fájlneve és metaadata. A lista maga és a megfeleltetési tábla nem kerül a `dist`-be.

### 4.11. Pályagyártási futószalag

Minden további pálya ugyanazon a tizenkét lépésen megy át:

1. Arculat-leírás 2–3 jellegzetes nézettel és a kiemelt feltétellel (a tulaj jóváhagyja).
2. Saját nyomvonal-terv; a W05 pályaadat és validátor.
3. Vezethetőségi próba „szürke dobozos" állapotban: sebességprofil mindhárom osztályra (W09 4.3), SC-RACE-20x5 0 beragadt autóval, a tulaj három érvényes köre — a látvány csak ezután épül.
4. Terep és közeli réteg a teljes kör mentén (W15-G2: 50 m-enként vett képeken nincs üres kanyar).
5. Középső és távoli réteg; jellegzetes helyek.
6. Világítás, offline szondák, arculat-csomag; paraméter-őr zöld (QG-STAB-04).
7. Nedvesség: a `drainage` blokk (W13 4.3); időjárás-forgatókönyvek.
8. Elhelyezés-validáció (zóna, proxy, fürtméret).
9. Szektor-csomagolás, térbeli szomszédság, összevont távoli geometria; méretkeret (W16-G7).
10. Kamerák; körbejárás; kamera-invariáns.
11. Teljesítmény- és memória-mérés mindkét referencia-gépen.
12. Pályakártya két változatban; a tulaj pontozása; `release: true` csak PASS után.

### 4.12. ADR-009 — mip-streaming

| Változat | Leírás | Mellette | Ellene |
|---|---|---|---|
| **A — fokozatos mip-betöltés** (kiindulás) | a modul-atlasz két fájl: az alap csomagban ≤ 512-es, a háttérkötegben a felső szint; betöltés után a futam végéig bent marad | egy döntés pályánként; nincs futás közbeni ürítés | a felső szint memóriája a futam végéig foglalt |
| B — külön mip-streaming | a felső szint képernyőméret szerint, saját sorban töltődik és ürül | kisebb csúcsmemória | folyamatos feltöltés; látható élesedés; új állapotgép és új hibamód |
| C — egy lépésben | a teljes textúra a szektorral érkezik | a legegyszerűbb | az induló készlet kerete (9,0 / 3,6 MB) nem tartható; csak összevetésre |

**Döntési szabály:** az A marad, ha a `harbor-night` és a `figure-eight` pályán, D-REF és M-REF gépen a W16-G1, a W16-G7 és a QG-LOAD-02 teljesül. A B akkor választható, ha az A a W16-G7 memória-sorát vagy a W16-G1-et **bizonyítottan a textúrák miatt** bukja, és a B ugyanazon a gépen mindhárom kaput teljesíti. Ha egyik sem, a tartalom csökken (kevesebb atlasz), a küszöb nem. Fájl: `game/docs/adr/0009-mip-streaming.md`, mérési táblával.

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t, a W15 4. fejezetét és e fájl 4. fejezetét. Valódi pályanév és nyomvonal tilos. A pálya előbb legyen jó vezetni (3. lépés), utána épül a látvány. Futásidejű összevonás és geometria-építés tilos. A streaming csak megjelenítési tartalmat mozgat. Sorrend: 01 → 02 → 03 → 04 a meglévő két pályán; 06 a 07 előtt; 13 a 02 és a 03 mérései után; 12 utoljára. A bizonyíték helye `game/evidence/W16/<kapu>/<pálya>/`.

**T-W16-01 — A készlet általánosítása**
Cél: 4.1. Lépések: a W15 moduljainak szétválasztása univerzális és témás csoportra; témázás anyagparaméterekkel; tématár-szerkezet és költségkeret; terep- és növényzet-munkafolyamat. Elfogadás: a `harbor-night` arany-képei az átszervezés után a QG-VIS-02 küszöbén belül **változatlanok** (új arany-kép nem fogadható el); `npm run assets:build` és `npm run track:validate` 0 hibával; a 4.1 textúra-keretei a jelentésben.

**T-W16-02 — Szektor-csomagolás és `tools/hlod-build`**
Cél: 4.4 és 4.5. Lépések: szektorokra bontás a pályaadatból, a 0. szektor a célvonal előtt 250 m-rel; térbeli szomszédság listája és a legnagyobb `|kívánt|` ellenőrzése; alap-, szektor- és háttérköteg a manifestben (W04 4.7); egyszerűsítés, a két atlasz sütése napfény nélkül; helyettesítő lapok; hibamérés. Elfogadás: W16-G4 és a W16-G7 letöltési sora a `harbor-night` és az `apex-oval` pályán; két egymás utáni build kimenete bájtra azonos.

**T-W16-03 — Streaming-kezelő**
Cél: 4.6. Lépések: igény-számítás tiszta függvényként, az ívhossz szerinti és a térbeli halmaz uniójával, előjeles sebességgel, több forrással; állapotgép; prioritási sor; időszeletelt feltöltés; ürítés; tartalék és `streamingLate`; átúszó anyagváltozatok az előmelegítésben; részletes szektorok száma és memóriakeret a mérő-overlayen. Elfogadás: W16-G1 a `harbor-night` és az `apex-oval` pályán; QG-SIM-01 azonos hash streaminggel és nélküle; a W15 kilépési kapui a `harbor-night` pályán újramérve PASS.

**T-W16-04 — Fürtméret-szabály és vágás-mérés**
Cél: 4.7. Lépések: build-ellenőrzés a fürtök kiterjedésére; vágás-hatékonyság mérő a statisztikában. Elfogadás: a W16-G2 két fürt-sora (minden fürt a korláton belül; a kirajzolt arány köratlaga ≤ 70%) a `harbor-night` pályán; egy szándékosan 520 m-es cellával épített próbapálya mindkettőn elbukik.

**T-W16-05 — Tématár és pálya: `coast-golden`**
Cél: 4.2 első sora a futószalag (4.11) szerint. Lépések: a tizenkét lépés; `golden-hour` világítás és az árnyék–napfény átmenet hangolása. Elfogadás: a kártya két változata a futó buildből előállítva; a 4.2 táblázat kiemelt feltétele mérve; QG-AI-01, QG-STAB-02, QG-STAB-03, QG-STAB-04, QG-PERF-01, QG-PERF-02, QG-LOAD-02, W16-G1, W16-G2, W16-G7 ezen a pályán; a 4.9 és 4.3 adatfájljai érvényesek.

**T-W16-06 — Kereszteződés-támogatás**
Cél: 4.8. Lépések: a táblázat „új" sorai — magasság-feltétel az autó–autó előszűrésben (`sim/vehicle`, a W06 gazdájával egyeztetve), híd-proxy, a `drainage` blokk fedett szakasza, minitérkép `gap`; a „kész" sorok bizonyítása SC-CROSS-szal egy generált, 7 m szintkülönbségű nyolcas próbapályán, a `figure-eight` elkészülte előtt; ellenpróbák (magasság-feltétel nélkül és csak ívhossz szerinti streaming-igénnyel a teszt elbukik). A „kész" sorok hibája a gazdasprint hibája: ott javítandó, külön PR-ban. Elfogadás: W16-G3; a kontrollpályák arany-hash-ei bitre változatlanok.

**T-W16-07 — Tématár és pálya: `figure-eight`**
Cél: 4.2 második sora. Lépések: a tizenkét lépés; a felüljáró modulja ütközési és kamera-proxyval; az óriáskerék helyettesítő lapja. Elfogadás: mint a T-W16-05; továbbá SC-CROSS PASS a végleges geometrián, és a W05 kereszteződés-szabálya (szabad magasság ≥ 6,0 m) zöld.

**T-W16-08 — Tématár és pálya: `desert-night`**
Cél: 4.2 harmadik sora. Lépések: a tizenkét lépés; `night-desert` HDRI és preset, szürke-kalibrációval (W11-G2); sziklafal-modulok; emelt szakasz; fényinstallációk a W11 ADR-006 keretén belül; a fékzónák megvilágítása. Elfogadás: mint a T-W16-05; továbbá a W15-G3 ezen a pályán PASS, és a fékzónák minden mintája 60–110 között van.

**T-W16-09 — Arculat-csomag és pálya-metaadat**
Cél: 4.3 és 4.9. Lépések: `look.json` és `meta.json` sémák a `game/schemas/` alatt; generált mezők a `track.json`-ból; előnézeti képek a kártya-eszközből forrásként; stabil azonosítók; a `release` kapcsoló build-szabálya; átadás a W17-nek (metaadat) és a W18-nak (hangréteg-azonosító). Elfogadás: a W16-G5 LUT-sora; a sémák mind az öt pályára érvényesek; hibás minta (0,2-es LUT-eltérés, `track.json`-tól eltérő hossz, bizonyíték nélküli `release: true`) megállítja a buildet.

**T-W16-10 — Pályaváltás és memória**
Cél: QG-MEM-02 és a 4.6 memóriakerete. Lépések: pálya-hatókör ellenőrzése; tíz váltás az alábbi sorrendben, amely az öt pálya mind a tíz párját pontosan egyszer érinti, és az ötödik után ismét az `apex-oval` pályán áll:

`apex-oval` → `harbor-night` → `coast-golden` → `figure-eight` → `desert-night` → `apex-oval` → `coast-golden` → `desert-night` → `harbor-night` → `figure-eight` → `apex-oval`

Mintavétel az 5. és a 10. váltás után, azonos pályán, a rajtrácson, **üres** streaming-sorral és kényszerített szemétgyűjtéssel: más pályán vagy töltődő szektor mellett a textúraszám eleve eltér, és a kapu semmit sem mérne. Szektor-ürítés ellenőrzése húszperces futamon. Elfogadás: QG-MEM-02; a W16-G7 memória-sora; QG-MEM-01 a `figure-eight` pályán.

**T-W16-11 — Legacy megfeleltetés és tiltott-szó ellenőrzés**
Cél: 4.10. Lépések: a megfeleltetési tábla véglegesítése a `03_UJRAHASZNOSITASI_LELTAR.md`-vel összhangban; tiltott-szó lista a valódi pálya- és helynevekre, egész szavas egyezéssel; a `dist` vizsgálata (benne: 0 `_candidates` útvonal, 0 `cand-` azonosító, 0 `release: false` pálya); a négy megjelenített pályanév névütközés-vizsgálata a tulajnak (az „Aranypart" létező helynév, ezért külön döntést kér); új modulok licenc-bejegyzése. Elfogadás: W16-G6; QG-LEGAL-01.

**T-W16-12 — Mérések, kártyák, átadás pontozásra**
Cél: a kapuk bizonyítékai. Lépések: pályánként körbejárás mindhárom autóval, legrosszabb helyek, betöltési idő, SC-STREAM-300; arany-képek; kártyák két változatban; a felismerhetőségi képsor összeállítása; átadás a tulajnak. Elfogadás: a 8. fejezet minden sora lemért vagy indokoltan NOT RUN; QG-VIS-01 és W16-G5 a tulaj döntésével.

**T-W16-13 — ADR-009: mip-streaming**
Cél: 4.12. Lépések: az A változat mérése a két pályán, két gépen; ha a döntési szabály kéri, a B próbája külön ágon; mérési tábla; döntés. Elfogadás: `game/docs/adr/0009-mip-streaming.md` a tulaj jóváhagyásával; a nem választott változat kódja nem marad a fő ágon.

## 6. Kódminőségi elvárások

- A streaming-kezelő igény-számítása tiszta függvény (bemenet: források helye és előjeles sebessége, szektor-tábla, keret; kimenet: kívánt készlet) — megjelenítő nélkül tesztelhető.
- A megjelenítő kódban nincs pályanév és pálya-specifikus ág; az öt pálya ugyanazon a kódon fut.
- Minden szektor erőforrása saját hatókörben él; az átmenetek a 4.6 állapotgépe szerinti táblában állnak, minden tiltott párra teszttel.
- A `render/streaming` a `sim`-ből csak típust és a kompozíciós gyökértől kapott, csak olvasó `TrackQuery`-t használ; a szimulációba semmit nem ír.
- Az eszközök (`hlod-build`, `env-export`) determinisztikusak, és a kimenetük hash-e a manifestben szerepel.
- A kereszteződés támogatása nem különleges eset a kódban („ha nyolcas pálya…"), hanem az általános lekérdezések helyes háromdimenziós működése.

## 7. Tesztterv

**1. Statikus:** típus, lint; pálya-, arculat- és metaadat-sémák; licenc- és tiltott-szó ellenőrzés.

**2. Egységtesztek**
- Igény-számítás, `high` paraméterekkel, 5600 m-es, 11 szektoros próbapályán (szektorhossz 509,1 m, a 0. szektor 5350 m-nél kezdődik): álló autó a rajtrácson (`s` = 5440 m) → {10, 0, 1}; 300 km/h, `s` = 2200 m → ablak 1900–2867 m → {4, 5, 6}; ugyanott −300 km/h → 1533–2500 m → {3, 4, 5}; `s` = 300 m-nél az ablak átnyúlik a célvonalon; két forrás uniója; 0 és 5 m/s közti hátramenet nem fordítja meg az ablakot.
- Térbeli szomszédság: a nyolcas próbapályán a híd alatti szektor listájában szerepel a felső ág szektora; mind az öt pályán a kör 10 m-enkénti mintáira nyers erővel ellenőrizve: 300 m-nél (mobilon 200 m-nél) közelebb nincs nem kívánt szektor, és `|kívánt|` ≤ 8 / 6.
- Állapotgép: a 4.6 minden átmenete és minden tiltott párja; hiba és megszakítás után 0 élő erőforrás.
- Prioritási sor és megszakítás: elavult generációjú vagy már nem kívánt kérés nem töltődik fel, és a dekódolt eredménye felszabadul.
- Hiszterézis: a 300 m-es határ két oldala közt 60 s-os periódussal tízszer ingázó autó egyetlen ürítést sem vált ki; a korlát elérésekor a legrégebben nem kívánt ürül, kívánt soha.
- Vetítés kereszteződésnél (7 m szintkülönbség): a híd alatti pont az alsó, a hídon lévő a felső szakaszra vetül; 95,8 m/s-mal áthaladva egyetlen újrakeresés sincs.
- Autó–autó előszűrés: két, vízszintesen fedő doboz 7 m magasságkülönbséggel 0 impulzus; 0 m-rel változatlan impulzus; a feltétel határa 2,5 m.
- AI-közelség: a kereszteződésben fél körre lévő autó nem kerül a közeli listába.
- Fürtméret-ellenőrző: 81 m-es közeli és 201 m-es középső fürt elutasítva, 80 és 200 m átengedve; az összevont háló kivétele csak a `hlodAssetId` elemeire él.
- HLOD-hibamérő szintetikus hálón: 0,52 m eltolás 300 m-ről 2,0 képpont (± 0,1); 0,60 m bukik.
- LUT-korlát: 0,15 átmegy, 0,16 bukik. Tiltott-szó: az azonosító egész szóként találat, a `space` és a `spawn` nem.

**3. Determinisztikus szcenáriók**
- SC-RACE-20x5 (W09), SC-RACE-20x20 és SC-PIT-50 (W10) mindhárom új pályán: 0 beragadt autó, 0 visszahelyezés, minden kör érvényes, 0 holtpont.
- **SC-CROSS** (rögzített seed, 20, 50 és 83 m/s): két autó úgy indul, hogy a középpontjuk ugyanazon a lépésen vízszintesen 0,5 m-en belül legyen, egyik a hídon, másik alatta; majd egy 20 autós, háromkörös futam ugyanott. Elvárás: 0 autó–autó esemény a két szint között; 0 „rossz irány" és 0 kihagyott kapu; a rangsor minden lépésben azonos a kapukból utólag számolttal; az AI kormány- és gázparancsa bitre azonos a másik szinten haladó autó nélküli futaméval; a hídon lévő autó `surfaceAt` magassága minden lépésben a felső szinté; a W13-G6 a híd alatti cellákra PASS.
- **SC-CROSS ellenpróba:** a magasság-feltétel nélkül legalább egy ütközés-esemény; ha nincs, a szcenárió nem mér.
- Hatvan másodperces futam 20 autóval, streaminggel, streaming nélkül és szándékosan késleltetett betöltéssel: a szimulációs hash bitre azonos (QG-SIM-01).

**4. Integráció:** a T-W16-10 tíz váltása; streaming megszakítása visszahelyezéssel és `RESTART_RACE`-szel; visszajátszás-kamera ugrása a pálya túloldalára, 3 s-os előjelzéssel; hiányzó szektorfájl (404) → az összevont háló marad, `streamingLate` nő, a futam végigfut; kontextusvesztés szektorbetöltés közben.

**5. Böngészős füstteszt (CI, funkcionális):** minden pálya betöltődik, megjelenik, a rajt elindul; konzolhiba nincs; `streamingLate` naplózva; paraméter-őr és nem véges képpont 0.

**6. Képernyős és teljesítményteszt (D-REF, M-REF)**
- **Streaming-próba, SC-STREAM-300:** vezetett nézőpont. A streaming-forrás és a követő kamera állandó 83,3 m/s-mal halad a középvonalon, autó és fizika nélkül, mert ilyen tempóban teljes kört autó nem tud megtenni: a megengedett legkisebb, 12 m-es sugáron (W05 4.3) 300 km/h 59 g volna. Egy kör előre hideg és egy meleg gyorsítótárral; egy kör ellenirányban, 250 km/h-val, melegen; tíz áthelyezés az utolsó kapura. Kimenet: képkocka-napló, a szektorhatárok ± 1 s-os szakaszai külön, `streamingLate`, program-szám. Hálózat a hideg körben: D-REF 50 Mbit/s, M-REF 12 Mbit/s (W19 4.2). Az ellenpróba a QG-PERF-01 futama, valódi autókkal.
- Körbejárás (SC-TRACK-LAP, W15 7.) a fekete-kép és a nem véges képpont detektorával és a kamera-invariánssal pályánként, mindkét változatban, mind a négy kameramódban; az átúszás közepén is van minta.
- Arany-képek a mérőkamerákból pályánként, két változatban (SC-TRACK-MK); aszfalt-fényesség az ideális íven (SC-TRACK-LINE); lefedettség 50 m-enként (SC-TRACK-SCAN).
- Legrosszabb helyek mérése pályánként; betöltési idő hidegen és melegen.
- HLOD-váltás: szektoronként egy képpár (részletes és összevont) 300 m-ről (M-REF: 200 m), 50°-os függőleges látószöggel, 1080 sorral, két világítási változatban, `dry` és `rain_medium` mellett.

**7. Kézi próba (a tulaj):** pályánként három kör; a jellegzetes nézetek ellenőrzése; a pályakártyák pontozása; a pályák megkülönböztethetősége: öt kép (pályánként egy), nappali kontroll, LUT és HUD nélkül, összekevert sorrendben — a tulaj mind az ötöt helyesen nevezi meg.

## 8. QA-kapuk

**Belépési kapuk:** a W04 és a W15 kilépési kapui (a hős-pálya kártyája PASS); a T-W16-06-hoz a W05-G3, a W06-G5, a W09 QG-RACE-01 és a W13-G6.

**Kilépési kapuk.** A parancsok a `game/` könyvtárból futnak, pályánkénti kapunál `--track <pálya>` kapcsolóval; a bizonyíték az `evidence/W16/<kapu>/<pálya>/` alkönyvtárba kerül (`game/` alatt). „Új pálya" = `coast-golden`, `figure-eight`, `desert-night`.

| Kapu | Mérőszám | Küszöb | Mérés | Bizonyíték |
|---|---|---|---|---|
| QG-VIS-01 (új pályák) | pályakártya: hat tengely, két változat | tengelyenként ≥ 2, kizáró ok nélkül | `npm run track:card -- <pálya> --profile D-REF`, a tulaj pontoz a futó buildből, majd `gate -- QG-VIS-01 --sprint W16 --profile D-REF` | `game/docs/track-cards/<pálya>.md` + `evidence/W16/QG-VIS-01/` |
| QG-VIS-02 (új pályák és `harbor-night`) | arany-képek a hat mérőkamerából, két nézet, két változat | eltérő képpont ≤ 0,5%; szerkezeti hasonlóság ≥ 0,98; új pályán az első jóváhagyott sorozat az alap, második futása PASS | `gate -- QG-VIS-02 --sprint W16 --scenario SC-TRACK-MK --profile D-REF` | `evidence/W16/QG-VIS-02/` |
| QG-MEM-02 | a T-W16-10 tíz pályaváltása | heap-növekmény ≤ 5 MB; geometria-, textúra-, anyag-, figyelőszám változása 0 | `gate -- QG-MEM-02 --sprint W16`: a számlálók CI-ben, a heap `--profile D-REF` | `evidence/W16/QG-MEM-02/` |
| QG-PERF-01 (új pályák) | képkockaidő 20 autóval, `rain_heavy`, a pálya kiemelt presetjével; a teljes ablakra és az `S1` rajtszakaszra | D-REF: p50 ≤ 12, p95 ≤ 16,7, p99 ≤ 25 ms; D-MIN és M-REF: p50 ≤ 28, p95 ≤ 33,3, p99 ≤ 50 ms | `gate -- QG-PERF-01 --sprint W16 --scenario SC-TRACK-WORST --profile D-REF`, majd `M-REF`; a `D-MIN` itt előzetes mérés, NOT RUN lehet (kapuja a W19) | `evidence/W16/QG-PERF-01/` |
| QG-PERF-02 (új pályák) | rajzolási terhelés a legrosszabb képkockán, szektor-átúszás közben is | D-REF: ≤ 350 hívás, ≤ 2,5 M háromszög; M-REF: ≤ 150, ≤ 0,5 M; D-MIN (a W19-ben): ≤ 250, ≤ 1,0 M | a QG-PERF-01 képkocka-naplója, `gate -- QG-PERF-02 --sprint W16 --scenario SC-TRACK-WORST --profile <gép>`; a W15-G4 kerettáblája ugyanitt | `evidence/W16/QG-PERF-02/` |
| QG-LOAD-02 (mind az öt pálya) | „Verseny" → első képkocka a rajtrácson; hideg: üres gyorsítótár, kattintás a menü első kezelhető képkockáján | hideg ≤ 6,0 s, meleg ≤ 2,5 s; nincs 100 ms-nál hosszabb főszál-blokk | `gate -- QG-LOAD-02 --sprint W16 --profile D-REF`, öt ismétlés mediánja | `evidence/W16/QG-LOAD-02/` |
| QG-STAB-02 (új pályák) | fekete-kép detektor a körbejáráson, két változat; belső nézetben a szélvédő-maszkon belül | minden 10. képkockán ≤ 2% közel fekete, nappal és éjszaka; 10% fölött P0; jelzőszín 0%; `desert-night` kiemelt változatán a W15-G3 is | `gate -- QG-STAB-02 --sprint W16 --scenario SC-TRACK-LAP`: CI-ben funkcionálisan, a végleges PASS `--profile D-REF` | `evidence/W16/QG-STAB-02/` |
| QG-STAB-03 (új pályák) | kamera-invariáns fuzz- és körbejáró teszten; a híd alatt külön idősor | ≥ 0,30 m minden külső ütközőtől, a saját belső tértől ≥ 0,15 m; 0 sértés | `gate -- QG-STAB-03 --sprint W16` | `evidence/W16/QG-STAB-03/` |
| QG-STAB-04 (új pályák) | nem véges képpont a HDR jelenetpufferben, mind az öt profilon, két változat, átúszás közben is | 0 képpont | `gate -- QG-STAB-04 --sprint W16 --scenario SC-TRACK-LAP`: CI, majd `--profile D-REF` | `evidence/W16/QG-STAB-04/` |
| QG-AI-01 (új pályák) | SC-RACE-20x5 és SC-RACE-20x20; mellette a W10-G3 (SC-PIT-50) | 0 beragadt autó, 0 visszahelyezés, minden kör érvényes, 0 holtpont a boxutcában | `gate -- QG-AI-01 --sprint W16 --scenario SC-RACE-20x5`, majd `SC-RACE-20x20`; `gate -- W10-G3 --sprint W16` | `evidence/W16/QG-AI-01/` |
| QG-SIM-01 | állapot-hash streaminggel, nélküle és késleltetett betöltéssel | bitre azonos 60 s után | `gate -- QG-SIM-01 --sprint W16` | `evidence/W16/QG-SIM-01/` |
| QG-LEGAL-01 | új modulok, HDRI, előnézeti képek | minden kiadott fájlhoz terjesztést engedő bejegyzés; 0 valódi márka- vagy pályanév | `gate -- QG-LEGAL-01 --sprint W16` | `evidence/W16/QG-LEGAL-01/` |
| W16-G1 | streaming-akadás 300 km/h-nál (SC-STREAM-300, mind az öt pálya) | a leghosszabb képkocka ≤ 50 ms minden körben; `streamingLate` = 0 meleg gyorsítótárral; hidegen is 0 olyan képkocka, amelyen lyuk vagy > 2% közel fekete terület van; a program-szám változása 0 | `gate -- W16-G1 --sprint W16 --scenario SC-STREAM-300 --profile D-REF`, majd `M-REF` | `evidence/W16/W16-G1/` |
| W16-G2 | pályánkénti validáció (mind az öt) | `track:validate` 0 hiba; 0 zóna-sértés; 0 hiányzó proxy; minden részletes fürt ≤ 80 / ≤ 200 m; a kirajzolt arány köratlaga ≤ 70% | `gate -- W16-G2 --sprint W16` (benne `track:validate`) | `evidence/W16/W16-G2/` |
| W16-G3 | kereszteződés | SC-CROSS minden elvárása PASS a próbapályán és a `figure-eight` pályán; az ellenpróba elbukik; árnyék-szórás a híd alatt ≤ 0,005 | `gate -- W16-G3 --sprint W16 --scenario SC-CROSS`; az árnyék és a képek D-REF-en | `evidence/W16/W16-G3/` |
| W16-G4 | összevont távoli geometria | váltási hiba ≤ 2 képpont 1080 soron, 300 m-ről (M-REF: 200 m); fényesség-eltérés szektoronként ≤ 8 egység (0–255) mindkét változatban, `dry` és `rain_medium` | `gate -- W16-G4 --sprint W16 --profile D-REF` | `evidence/W16/W16-G4/` |
| W16-G5 | arculat a tartalomból | pályánként 2–3 jellegzetes nézet a kártyán; LUT-eltérés csatornánként ≤ 0,15; a nappali kontroll PASS; felismerhetőség LUT nélkül 5/5 | `gate -- W16-G5 --sprint W16` a LUT-ra; a képsor a tulajjal | `evidence/W16/W16-G5/` |
| W16-G6 | jogtisztaság | a megfeleltetési tábla 31 sora teljes; tiltott-szó találat a `dist`-ben 0; 0 jelölt és 0 `release: false` pálya a `dist`-ben; a nyomvonalak és a nevek a tulaj írásos jóváhagyásával | `gate -- W16-G6 --sprint W16` + jóváhagyás | `evidence/W16/W16-G6/` |
| W16-G7 | csomagméret és környezeti memória | `start:<pálya>:<autó>` ≤ 20 / ≤ 8 MB minden autóval; teljes pálya ≤ 120 / ≤ 45 MB; a környezet könyvelt textúra-memóriája egy teljes SC-STREAM-300 körön végig ≤ 300 / ≤ 100 MB; részletes szektorok száma ≤ 8 / ≤ 6 | `gate -- W16-G7 --sprint W16`: a méret és a könyvelés CI-ben is érvényes | `evidence/W16/W16-G7/` |

A táblában a `gate -- …` a `npm run gate -- …` rövidítése. A hardveres sorok (QG-VIS, QG-PERF, QG-LOAD, a QG-MEM-02 heap-része, W16-G1, W16-G4 és a D-REF ismétlések) a tulaj gépén futnak; amíg nincsenek meg, NOT RUN, és a sprint HOLD.

## 9. Nulla-regresszió ellenőrzőlista

Minden korábban PASS kapu újrafut, kivétel nélkül (`npm run gate -- all --sprint W01` … `--sprint W15`); ami a tulaj gépét kívánja, az a mérésig HOLD.

- [ ] W01: QG-CODE-01, QG-BUILD-01 (az új kötegekkel is bitre azonos), QG-STAB-01, W01-G1…G4. A W01-G5 a befagyasztott legacy egyszeri mérése: itt csak a megléte ellenőrzött.
- [ ] W02: QG-SIM-01, QG-SIM-02, QG-CODE-02, QG-CODE-03, W02-G1…G4.
- [ ] W03: QG-STAB-01, QG-STAB-02, QG-STAB-04, QG-PERF-01, W03-G1…G6; a W03-G2 (kontextusvesztés) szektorbetöltés közben is.
- [ ] W04: QG-LOAD-02 (asset-rész), QG-LEGAL-01, QG-MEM-02, W04-G1…G5; a W04-G2 az új kötegekre is.
- [ ] W05: QG-CODE-02, QG-RACE-01 (infrastruktúra), QG-STAB-02, W05-G1…G6. A vetítés-tesztek a kontrollpályákon bitre változatlanok.
- [ ] W06: QG-SIM-01, QG-HAND-01…03, QG-CODE-02, W06-G1…G6. A T-W16-06 az autó–autó előszűréshez nyúl, ezért a W06-G5 és az M-manőverek arany-telemetriája bitre változatlan.
- [ ] W07: QG-HAND-01, QG-HAND-04, W07-G1…G6 (a W07-G6 emberi próba a tulajjal; a méréséig HOLD).
- [ ] W08: QG-STAB-03, QG-STAB-02, W08-G1…G5.
- [ ] W09: QG-AI-01, QG-RACE-01, QG-SIM-01, QG-CODE-02, W09-G1…G5 (benne az SC-RACE-NOBAND); az új pályák sebességprofiljára is a W09-G3.
- [ ] W10: QG-AI-01 (SC-RACE-20x20), QG-SIM-01, QG-CODE-02, W10-G1…G6 (benne az SC-IDENT).
- [ ] W11: QG-VIS-02, QG-PERF-01, QG-STAB-02, QG-STAB-04, QG-LEGAL-01, QG-MEM-02, W11-G1…G6; a W11-G2 az új presetre is.
- [ ] W12: QG-PERF-01, QG-STAB-02, QG-STAB-04, QG-VIS-02, W12-G1…G6.
- [ ] W13: QG-PERF-01 (legrosszabb eset), QG-HAND-02 (nedves), QG-SIM-01, QG-STAB-02, QG-STAB-04, W13-G1…G7.
- [ ] W14: QG-VIS-01 (jármű és nézet), QG-PERF-02, QG-LEGAL-01, QG-STAB-02, QG-STAB-03, QG-STAB-04, QG-MEM-02, W14-G1…G7.
- [ ] W15: QG-VIS-01, QG-VIS-02, QG-PERF-01, QG-PERF-02, QG-STAB-02, QG-STAB-03, QG-STAB-04, QG-MEM-01, QG-AI-01, W15-G1…G7.
- [ ] A szimulációs arany-hash-ek a kontrollpályákon és a `harbor-night` pályán bitre változatlanok.
- [ ] A `harbor-night` és az `apex-oval` pályakártyája a készlet átszervezése és a streaming bevezetése után **újramérve** PASS. Az arany-képek két lépésben: a T-W16-01 után változatlanok (QG-VIS-02 küszöb); a T-W16-03 után csak a 300 m-nél távolabbi képpontok térhetnek el, mert ott lépett be az összevont háló — ha ezek aránya a QG-VIS-02 küszöbét meghaladja, az új arany-kép külön PR-ban, előtte/utána képpel és távolság-maszkkal fogadható el.
- [ ] A W13 legrosszabb esete (20 autó, `rain_heavy`) mind az öt pályán mérve; a W13-G6 a híd alatt is.
- [ ] Új arany-referenciák: a három új pálya sütött mintasorának, SC-RACE-20x5 futamnaplójának és sebességprofiljainak hash-e; arany-képei.
- [ ] A QG-SIM-01 streaminggel és nélküle azonos hash-t ad.
- [ ] A `selftest:gates` bővült: valódi pálya- vagy helynév; `_candidates` elem a csomagban; futásidejű geometria-összevonás; pályanév a megjelenítő kódban; 520 m-es fürt; hibás LUT; ívhossz szerinti streaming-igény térbeli tag nélkül; nem véges képpont.
- [ ] A legacy érintetlen: 0 változás a `699b8be` óta (a `901104b`-hez képest egyetlen megengedett sor, W01-G3).

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| Három pálya tartalma sok munka | a sprint elhúzódik | a pályák egyenként zárhatók; a sprint részlegesen lezárható (a hiányzó pálya kapui NOT RUN, a sprint HOLD) — kiadni csak PASS kártyájú pályát lehet |
| A streaming akadást okoz gyenge tárolón vagy hálózaton | W16-G1 bukás | az alap csomag összevont hálói mindig jelen vannak; a rajtrácson a teljes kívánt készlet, utána a pálya hátralévő része a legalacsonyabb prioritással a gyorsítótárba töltődik (W04 4.7); a meleg kör nem függ a hálózattól |
| A kereszteződés rejtett hibákat hoz elő | hibás rangsor, ütközés | SC-CROSS ellenpróbával, külön egységtesztek; előbb generált próbapályán, csak utána a tartalmon; a kontrollpályák hash-ei védik a meglévő viselkedést |
| Az összevont háló közelről látszik (híd, visszafordító) | elmosódott épület a kocsi mellett | térbeli szomszédság (4.6), a validátor nyers erős ellenőrzése |
| Az első szektorváltás shadert fordít | hosszú képkocka a verseny elején | az átúszó változatok előmelegítése (4.4); program-szám a W16-G1-ben |
| A pályák túl hasonlítanak egymásra | gyenge identitás | arculat-leírás és jellegzetes nézetek már az 1. lépésben; LUT nélküli felismerhetőségi próba (W16-G5) |
| Az összevont háló sütése minőségvesztéses | távolban elmosódó város | hibamérés; a jellegzetes tárgyak külön helyettesítő lapot kapnak |
| A mobil memóriakeret szűk | QG-MEM-01 bukás mobilon | legfeljebb 6 részletes szektor, 512-es atlaszok; a keret build-időben számolt (W04 4.6); a végső hangolás a W19-ben |

**Visszaállás:**

1. **Hibás pálya:** a `meta.json` `release` mezője `false`-ra áll, majd `npm run build` és `npm run gate -- W16-G6 --sprint W16`: a pálya kikerül a `dist`-ből és a választóból, a többi kötege és hash-e változatlan. Ha már kiadott pályáról van szó, a W20 4.7 azonosító-zára álnevet kér.
2. **Hibás streaming-kezelő:** a T-W16-03 beolvasztó commitja `git revert`-tel visszavonva; ekkor minden pálya egy csomagként töltődik, mint a W15-ben. A három új pálya erre az időre `release: false`, mert a memóriakeretük streaming nélkül nem igazolt; a W16-G1 NOT RUN, a sprint HOLD. Ellenőrzés: `npm run gate -- all --sprint W15`.
3. **Hibás kereszteződés-támogatás:** a T-W16-06 commitja visszavonva, a `figure-eight` `release: false`; a kontrollpályák arany-hash-ei egyeznek (`npm run gate -- QG-SIM-01 --sprint W16`).
4. **Hibás készlet-átszervezés:** a T-W16-01 commitja és az `assets.lock.json` együtt vonandó vissza, utána `npm run assets:pull` és a `harbor-night` QG-VIS-02.

Kiadott buildben nincs „streaming ki" kapcsoló: régi és új út egyszerre nem él. Az „összes szektor részletes" állapot csak a mérő-buildben létezik, összevető méréshez.

## 11. Leadandók és Definition of Done

**Leadandók:** általánosított készlet és három tématár; három pálya teljes adat- és asset-csomaggal, kilenc sebességprofillal (három pálya × három osztály); `night-desert` preset és HDRI; `look.json` és `meta.json` mind az öt pályára, két séma; szektor-csomagok, térbeli szomszédsági lista és összevont távoli geometria mind az öt pályára; `tools/hlod-build`; streaming-kezelő; kereszteződés-támogatás és a generált nyolcas próbapálya; SC-STREAM-300 és SC-CROSS; megfeleltetési tábla és bővített tiltott-szó lista; három új pályakártya, mindegyik két változattal, és a két meglévő újramérve; **ADR-009**; mérési jelentések; `game/evidence/W16/`.

**Átadott felületek:** `meta.json` (W17: pályaválasztó, minitérkép; W20: azonosító-zár); a `look.json` hangréteg-azonosítója és a fedettség-adat (W18); öt mérhető pálya, SC-STREAM-300, `streamingLate`, szektor- és memória-számlálók (W19); a kamera-forrás bejelentése legalább 3 s-mal a vágás előtt (W20 rendezője); a közös `track.json` fájlok és mérőkamera-állások (U05); a W16-G1 és a W16-G4 küszöbei (U06).

**Kész, ha:**

- [ ] a T-W16-01…13 lezárva, bizonyítékkal; a 2. fejezet V-01…V-03 sora lezárva;
- [ ] QG-STAB-03, QG-AI-01, QG-SIM-01, QG-LEGAL-01, W16-G2, W16-G3, W16-G6, W16-G7 és a QG-MEM-02 számlálói **PASS**;
- [ ] QG-VIS-01 és QG-VIS-02 (pályánként), QG-PERF-01, QG-PERF-02, QG-LOAD-02, QG-STAB-02, QG-STAB-04, a QG-MEM-02 heap-része, W16-G1, W16-G4, W16-G5 PASS a tulaj D-REF és M-REF mérésével és pontozásával, vagy dokumentáltan NOT RUN és a sprint HOLD;
- [ ] az ADR-009 eldöntve, a tulaj jóváhagyásával;
- [ ] a 9. fejezet listája kipipálva;
- [ ] a `plans/README.md` állapottáblája frissítve.

## 12. Függelék

### 12.1. Típusvázlatok

```ts
/** Környezeti szektor: a TrackEnvironment envSectors és hlod mezőiből (W15 12.1) és a build-listákból.
    sEndM < sStartM: átnyúlik a célvonalon (W05 4.1). */
interface SectorInfo {
  readonly index: number; readonly sStartM: number; readonly sEndM: number;
  readonly nearSectors: readonly number[];     // térbeli szomszédok profilonként, build-időben (4.6)
  readonly detailBundle: string;               // track:<pálya>:sector:<n> (W04 4.7)
  readonly hlodAssetId: string;
  readonly ownGpuBytes: number;                // a szektor saját textúrái, közös atlasz nélkül
}

type SectorState = 'hlodOnly' | 'requested' | 'uploading' | 'fadingIn' | 'detailed' | 'fadingOut';

interface StreamingBudget {
  readonly maxDetailSectors: number;           // 8 / 6
  readonly maxEnvTextureBytes: number;         // 300e6 / 100e6
  readonly uploadMsPerFrame: number;           // 2 / 3
  readonly aheadMinM: number; readonly aheadSeconds: number; readonly behindM: number;
  readonly nearRadiusM: number;                // 300 / 200
  readonly evictAfterSeconds: number; readonly evictBehindM: number;
}

/** speedMps előjeles: negatív, ha a forrás a menetiránnyal szemben halad. */
interface StreamingSource { readonly sM: number; readonly speedMps: number; }

/** Tiszta függvény: mely szektorok kellenek részletes szinten (növekvő index szerint). */
function wantedSectors(sources: readonly StreamingSource[], sectors: readonly SectorInfo[],
                       trackLengthM: number, budget: StreamingBudget): readonly number[];

interface TrackMeta {
  readonly id: string;                         // stabil, a mentések kulcsa
  readonly name: { readonly hu: string; readonly en: string };
  readonly release: boolean;                   // igaz csak PASS validátorral és PASS kártyával
  readonly lengthM: number; readonly corners: number; readonly elevationM: number;
  readonly timingSectorStartsM: readonly number[];   // a versenybíró szektorai, nem a környezetiek
  readonly minimap: readonly { readonly x: number; readonly z: number; readonly gap?: boolean }[];   // gap: felüljáró alatti megszakítás
  readonly previewAssetId: string;
  readonly weatherScenarios: readonly string[];      // legalább dry, rain_medium, rain_heavy
  readonly recommendedClasses: readonly string[];    // data/cars azonosítók
}

interface TrackLook {
  readonly variants: Readonly<Record<string, {      // kulcs: variantId (W15 12.1), pl. golden-dry, day-control
    readonly lightingPreset: string; readonly skyAzimuthDeg: number; readonly fogPreset: string;
    readonly exposureOffsetEv: number; readonly artificialLightLevel: number;   // 0–1, a 4.5 emisszív szorzója
    readonly gradeLutAssetId?: string;                                          // eltérés ≤ 0,15
  }>>;
  readonly boardSetId: string; readonly vegetationPaletteId: string; readonly ambienceId: string;
  readonly weatherScenarios: readonly string[];
}
```

### 12.2. A streaming időkerete 300 km/h-nál

300 km/h = 83,3 m/s; 1 MB = 10⁶ bájt (W04 4.2).

| Mennyiség | `high`, D-REF, 50 Mbit/s | `mobile`, M-REF, 12 Mbit/s |
|---|---|---|
| kérés: a szektor eleje ennyivel a kocsi előtt | 667 m (8,0 s) | 500 m (6,0 s) |
| határidő: a legkisebb váltási távolság | 300 m | 200 m |
| rendelkezésre álló idő | 367 / 83,3 = 4,4 s | 300 / 83,3 = 3,6 s |
| letöltés hidegen | 12 · 8 / 50 = 1,9 s | 4,5 · 8 / 12 = 3,0 s |
| marad dekódolásra és feltöltésre | 2,5 s | 0,6 s |

Meleg gyorsítótárnál a letöltés sora kiesik, ezért ott a `streamingLate` = 0 kapu. Hidegen, mobilon 0,6 s kevés lehet: ilyenkor a tartalék látszik, és ez nem hiba, csak naplózott késés. A teljes kör ellátása hidegen is fenntartható: a legrövidebb, 4,6 km-es új pályán egy kör 55 s, a legnagyobb pálya hátralévő 108, illetve 40,5 MB-ja 17, illetve 27 s alatt jön le. A `v · 8 s` tag nagyobb sebességnél is tartja a határidőt: 345 km/h-nál (95,8 m/s) az ablak 767 m, a rendelkezésre álló idő 4,9 s.

Feltöltés: 60 képkocka/s mellett a 2 ms-os keret másodpercenként 120 ms főszál-idő; egy egység egy mip-szint vagy legfeljebb 4 MB puffer-szelet (W04 4.9), a megkezdett egység befejeződik. A tényleges időt a T-W16-03 méri; a 2 ms a tervezési keret, a kapu a leghosszabb képkocka.

### 12.3. A legacy megfelelői

| Legacy megoldás | Új megoldás |
|---|---|
| 28 valódi pályáról mintázott és 3 kitalált pálya, legfeljebb 0,45-ös léptékben | öt fiktív, valós léptékű pálya kártyával |
| futásidejű összevonás 260–780 m-es cellákkal | build-idejű összevont távoli geometria; fürtméret-korlát |
| kézi távolság-vágási nyilvántartás | szektor-láthatóság és fürtönkénti vágás, mérve |
| pályaváltáskor utólagos, hivatkozás-gyűjtő takarítás | pálya- és szektor-hatókör, szivárgás-teszttel |
| 22 pálya közös napszak-presetekkel, dobozokból épített környezettel | arculat a tartalomból; korlátozott LUT |
| a teljes környezet egyszerre, kódból épül; a rajt az autómodellekre vár (DEF-006) | alap csomag + igény szerinti szektorok, tartalékkal |

### 12.4. Ellenőrző számítások

- **Csak ívhossz szerinti igény:** nyolcas alakú, 5,6 km-es próbavonalon a legközelebbi nem kívánt (összevont) szektor távolsága 0 m, egy hajtűs, 4,6–5,1 km-es vonalon 190–250 m; a térbeli taggal, 300 m-es sugárral mindkettőn ≥ 300 m. A kívánt szektorok legnagyobb száma 400–600 m-es szektorokkal, a `térbeli(k + 1)` taggal együtt: `high` 7, `mobile` 6 — innen a 8-as és a 6-os korlát.
- **Vágás:** három próbavonalon (nyolcas, ovális, hajtűs), 60–72°-os függőleges látószöggel, 16:9-en: 80 / 200 m-es fürtökkel 0,57–0,64; 520 m-es cellákkal 0,95–0,96. A 70%-os küszöb a kettő közé esik, tehát a jó megoldást átengedi, az óriáscellát megfogja.
- **Atlasz-felbontás:** 300 m-ről egy képpont 0,26 m; egy 500 m-es szektor kétoldali, 15 m magas homlokzata (15 000 m²) így 0,22 millió képpont, amely az 1024²-es atlasz ötöde; mobilon 200 m-ről, 750 soros képen 0,24 millió, a 512²-es atlaszban (0,26 millió) még elfér.
- **Atlasz-memória:** 1024²-es, 8 bit/képpontos textúra mip-lánccal 1,40 MB, 512²-es 0,35 MB, 256²-es 0,09 MB; 11 szektorra (1,40 + 0,35) · 11 = 19,2 MB, mobilon (0,35 + 0,09) · 11 = 4,8 MB.
- **Pályaváltás:** a T-W16-10 sorrendje az öt csúcsú teljes gráf zárt vonala: tíz lépés, tíz különböző pár, az 5. és a 10. lépés után azonos pálya.
