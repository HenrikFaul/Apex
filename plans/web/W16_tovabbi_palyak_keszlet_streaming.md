# W16 — További pályák, moduláris környezet-készlet, streaming

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | Web |
| Előfeltétel | W15 kilépési kapui (elfogadott hős-pálya és pályakártya-eszköz); W04 (betöltő, gyorsítótár) |
| Érintett könyvtárak | `game/assets-src/env-kit/**`, `game/assets-src/tracks/**`, `game/data/tracks/**`, `game/src/render/environment/**`, `game/src/render/streaming/**`, `game/tools/hlod-build/**`, `game/tools/env-export/**`, `game/tests/**`, `docs/track-cards/**` |
| Tiltott területek | a legacy; valódi pálya neve, nyomvonala, épülete; futásidejű geometria-összevonás; globális színszűrő minden pályára |
| Kapcsolódó hibák | DEF-002, DEF-007, DEF-027, DEF-039 |
| Kapcsolódó kapuk | QG-VIS-01 (pályánként), QG-MEM-02, QG-PERF-01, QG-LOAD-02, QG-STAB-02, QG-STAB-03; sprintkapuk: W16-G1…G7 |
| Átvett elemek | a W15 készlete és eszközei; a legacy pályalistájából kizárólag a **pályatípusok** változatossága mint ötlet |
| Közös szabályok | `plans/KOZOS_ALAP.md`, `plans/SPRINT_TERKEP.md` W16 szakasza; a kézikönyv 11. fejezete |

## 1. Cél és eredmény

**Cél:** bizonyítani, hogy a hős-pálya minősége **átvihető** — három további, egymástól jól megkülönböztethető arculatú pályára —, és hogy a pályák a memóriakereten belül, akadás nélkül tölthetők és üríthetők.

**Mérhető eredmények:**

1. Három új fiktív pálya, mindegyik saját pályakártyával, a hat tengelyen legalább 2-es ponttal, kizáró ok nélkül (QG-VIS-01 pályánként).
2. 300 km/h-s áthaladás minden szektorhatáron: a betöltés miatt egyetlen képkocka sem hosszabb 50 ms-nál, és sehol nem látszik lyuk vagy fekete folt (W16-G1).
3. Tíz pályaváltás után a memória-növekmény ≤ 5 MB, az erőforrásszám változatlan (QG-MEM-02).
4. A nyolcas alakú pálya kereszteződése minden rendszerben helyesen működik: ütközés, rangsor, AI, kamera, nedvesség (W16-G3).
5. A játékban egyetlen valódi pálya neve vagy nyomvonala sem szerepel; a 31 legacy pálya sorsa tételesen dokumentált (W16-G6).
6. Minden pálya a rajtrács első képkockájáig a betöltési kereten belül marad (QG-LOAD-02).

**Nem cél:** tíznél több pálya; pályaszerkesztő a játékosnak; a pályaválasztó felülete (W17 — a metaadat elkészül).

## 2. Kiinduló állapot

- **Harmincegy pálya, ebből huszonnyolc valódi pályáról mintázva.** Az adatbázis a játékfájlba ágyazva él: [index.html:6321] `const TRACK_DB={"version":1,"description":"APEX Motorsport pálya-adatbázis.`, valódi nevekkel: [tracks/tracks.json:8] `"name": "Circuit de Monaco",` és [tracks/tracks.json:237] `"name": "Marina Bay Street Circuit",` (DEF-039). A nyomvonalak kézzel közelített vezérlőpontok, amelyek hibája pályákat tett tönkre: [CHANGELOG.md:38] `- Monaco eltűnés gyökérok: visszaforduló kontrollpontok 141° törés/Rmin 12,7 m`.
- **A pályák 0,45-ös léptékben futnak:** [ARCHITECTURE.md:143] `CatmullRom zárt spline, 0,45× játék-skála, szélesség/emelkedő/napszak az` — a méretek, sebességek és féktávok így nem valósághűek.
- **A rajzolási terhelést futásidejű összevonás kezeli, óriási cellákkal:** [index.html:31337] `~1 750 mesh/frame maradt: lelátó-darabok, korlátok, épület-részek` → [index.html:31339] `árnyék-flagek + 520 m-es térbeli cella szerint összeolvasztjuk őket`, saját kill-switch-csel: [index.html:31346] `const ENV_MERGE_ENABLED=!(typeof location!=="undefined"&&/[?&]nomergeenv=1/.test(location.search));`. Az 520 m-es cellán a látótér-vágás gyakorlatilag soha nem vág — a teljes cella rajzolódik, ha egy sarka látszik.
- **A távolsági vágás kézi nyilvántartás:** [index.html:24009] `const _perf29Chunks = [];`, amelyet a környezet-építőnek kell visszaállítania.
- **Pályaváltáskor nincs erőforrás-életciklus** (DEF-027): az auditban mért 1613 konstruktor áll szemben 90 felszabadítással.
- **Arculat:** a pályák közti különbséget nagyrészt egy közös utófeldolgozó színezés adja, nem a tartalom.

**Tanulság:** a pálya akkor adható ki, ha (1) jogtiszta, (2) valós léptékű, (3) átmegy a validátoron, (4) van elfogadott pályakártyája. A legacy pályái közül ezt egyik sem teljesíti.

## 3. Hatókör

**Benne van:** a készlet általánosítása (témázható univerzális modulok + tématárak); három új pálya teljes tartalommal és kártyával; pályánkénti arculat-csomag; szektor-csomagolás; build-idejű összevont távoli geometria és helyettesítők; streaming-kezelő; fürtméret-szabály; a kereszteződés támogatása minden érintett rendszerben; pálya-metaadat a felületnek; a legacy pályák megfeleltetési táblája; mérések és kártyák.

**Nincs benne:** további pályák a három fölött (a futószalag elkészül hozzájuk); felület (W17); a mobil profil végső hangolása (W19).

## 4. Műszaki specifikáció

### 4.1. A készlet általánosítása

- **Univerzális modulok** (a W15-ből): pályaszél, jelzések, világítás, lelátó, boxépület, rajtkapu, reklámkeretek. Ezek **témázhatók**: festésszín, tábla-felületek, kopottság az anyagparaméterekből és a pálya arculat-csomagjából — új geometria nélkül.
- **Tématárak:** pályánként legfeljebb 25 új modul (épületek, növényzet, terep-elemek, jellegzetes tárgyak), megosztott atlaszokkal; egy tématár GPU-memóriája asztali gépen ≤ 250 MB.
- **Terep:** a pálya körüli domborzat előre gyártott háló (Blenderből), LOD-okkal és a W11 réteges talaj-anyagával; futásidejű terepgenerálás nincs.
- **Növényzet:** példányosított, LOD-olt készlet (fák, bokrok, fűcsomók) szélmozgással a csúcs-árnyalóban; távolban lapokká egyszerűsítve.

### 4.2. A három új pálya

Mindhárom **fiktív, saját nyomvonal**, valós léptékben, a W05 sémája szerint.

| Munkanév | Arculat | Hossz | Jellegzetes nézetek | Kiemelt feltétel |
|---|---|---|---|---|
| `coast-golden` („Aranypart") | aranyórás tengerparti pálya: jachtkikötő, pálmasor, stadion-szakasz, hosszú árnyékok | kb. 5,1 km | (1) stadion-kanyar a lelátók között; (2) kikötői egyenes a hajókkal; (3) árnyékból napfénybe érkező gyors kanyar | alacsony napállás; expozíció-váltás árnyék és napfény között |
| `figure-eight` („Nyolcas") | naplementés dombvidéki pálya **kereszteződéssel** (felüljáró), óriáskerék, virágzó fasor | kb. 5,6 km | (1) a felüljáró alulról; (2) a felüljáró felülről; (3) az S-kanyarsor az óriáskerék előtt | a kereszteződés minden rendszerben; a híd és a korlát nem csúszik össze |
| `desert-night` („Sivatagi Fényív") | sivatagi éjszakai látványpálya: sziklafalak, emelt pályaszakasz, fényinstallációk, világító gyűrű | kb. 4,6 km | (1) érkezés az emelt szakaszra; (2) sziklaszoros; (3) a fénygyűrű alatti célegyenes | térfogati kontraszt; a féktáv a sötétben is látszik |

Mindegyik két változatban kap pályakártyát (W15 4.9): a saját kiemelt feltételében és **nappali kontrollban**.

### 4.3. Pályánkénti arculat-csomag

`data/tracks/<pálya>/look.json`: világítási preset (W11) napállással; köd-preset (W12); expozíció; színkorrekciós LUT **korlátozott erősséggel**; tábla- és szponzorkészlet; növényzet-paletta; időjárás-forgatókönyvek listája.

**Szabály:** a pályák közti különbség a **tartalomból** jön (terep, épületek, növényzet, fényirány), nem a színszűrőből. A LUT erőssége a W11 korlátján belül marad; a kártya nappali kontrollja és a „csak megvilágítás" hibakereső nézet leplezi le, ha a színezés pótol tartalmat.

### 4.4. Szektor-csomagolás

Minden pálya környezete 400–600 m-es szektorokra bomlik. Csomagok:

| Csomag | Tartalom | Mikor töltődik |
|---|---|---|
| Alap | pályaadat, **teljes** ütközési geometria és proxyk, a távoli réteg, minden szektor összevont távoli hálója, az összes anyag (előmelegítéshez) | a pálya betöltésekor, a rajt előtt |
| Szektor (részletes) | a közeli és középső réteg példányai, fénytérkép-részlet, szondák | igény szerint, előre |

- A szimulációhoz szükséges minden adat az **alap** csomagban van: a streaming kizárólag megjelenítési tartalmat mozgat, a determinizmust nem érinti.
- Az anyagok és árnyalók a rajt előtt előmelegítve (W03) — verseny közben nincs árnyaló-fordítás.
- **Méretkeret pályánként:** alap + az első két szektor ≤ 25 MB (asztali) / ≤ 12 MB (mobil textúrakészlettel); a teljes pálya ≤ 120 MB / ≤ 45 MB.

### 4.5. Összevont távoli geometria és helyettesítők

A `tools/hlod-build` build-időben szektoronként előállítja:

- a közeli és középső réteg **egyszerűsített, összevont hálóját** sütött atlasszal (alapszín és világítás), 1–3 rajzolási hívással;
- a jellegzetes távoli tárgyak (óriáskerék, daruk, fénygyűrű, városi sziluett) **helyettesítő lapjait**.

Követelmények: a részletes és az összevont változat közti váltás képernyőtéri hibája ≤ 2 képpont 1080p-n a váltási távolságon; a váltás mintázott átúsztatással történik; a világító elemek fényessége a két változatban egyezik (nincs „felvillanás").

### 4.6. Streaming-kezelő

- **Igény:** a játékos pályamenti helye és sebessége alapján részletes szint kell az előtte `max(600 m, v · 8 s)` és a mögötte 300 m távolságon belüli szektorokra (300 km/h-nál kb. 670 m előre); a többi szektor az összevont hálóját mutatja. Visszajátszásban és szabad kameránál a kamera helye az irányadó.
- **Betöltés:** a W04 betöltőjével — dekódolás workerben, GPU-feltöltés időszeletelve (képkockánként ≤ 2 ms D-REF-en, ≤ 3 ms M-REF-en); prioritási sor (a legközelebbi szektor elöl); megszakítás generáció-jelölővel.
- **Ürítés:** hiszterézissel (900 m-rel a játékos mögött vagy 10 s után); szektoronkénti erőforrás-hatókör (W02) — a felszabadítás teljes.
- **Tartalék:** ha egy szektor nem készül el időben, az összevont háló marad látható — **soha nincs lyuk és nincs fekete folt**. A késést a `streamingLate` számláló rögzíti.
- **Memóriakeret:** a környezet GPU-memóriája asztali gépen ≤ 700 MB, mobilon ≤ 250 MB; mobilon kevesebb szektor tartható részletes szinten (egy előre).
- **Textúrák:** előbb az alacsony mip-szintek, utána a nagyok (ADR-009 dönt arról, hogy külön mip-streaming kell-e, mérés alapján).
- **Boxutca és rajt:** a rajtrács és a boxutca szektorai a rajt előtt mindig részletes szinten vannak.

### 4.7. Fürtméret-szabály — nincs óriáscella

A példány-fürtök és összevont hálók térbeli kiterjedése korlátos: közeli réteg fürtje ≤ 80 m átló, középső rétegé ≤ 200 m. A szabályt a build ellenőrzi; így a látótér-vágás ténylegesen vág. A vágás hatékonyságát mérjük: egy átlagos képkockán a betöltött környezeti háromszögek legfeljebb 45%-a rajzolódik ki.

### 4.8. Kereszteződés — követelmények rendszerenként

| Rendszer | Követelmény |
|---|---|
| Pálya-lekérdezés (W05) | a vetítés az előző ívhossz környezetében keres, és a magasságot is figyeli — a híd alatt haladó autó nem „ugrik át" a felső szakaszra |
| Falak, felületek | szintenként külön; a söprés háromdimenziós |
| Versenybíró (W09) | a rangsor kapukból áll — a kereszteződés nem keveri; „rossz irány" jelzés nem téved |
| AI (W09, W10) | a „közeli autó" fogalma a pályamenti távolságot és a magasságkülönbséget is nézi — a hídon haladó autóra az alatta haladó nem reagál |
| Kamera (W08) | a söprés a híd proxyjára is fut; a híd alatt a tartalék-lépcsők működnek |
| Nedvesség (W13) | a híd alatti szakasz fedett (nem esik rá); a rács ívhossz szerint paraméterezett, ezért a két szint nem keveredik |
| Árnyék (W11) | a híd árnyéka az alsó szakaszon stabil |
| Minitérkép (W17) | a felüljáró megszakítással rajzolva (adat a pálya-metaadatban) |

### 4.9. Pálya-metaadat a felületnek

`data/tracks/<pálya>/meta.json`: stabil azonosító (a mentésekhez, W20), megjelenített név (hu/en), hossz, kanyarszám, szintkülönbség, szektorhatárok, minitérkép-vonal (a kereszteződés jelölésével), előnézeti kép (a pályakártya-eszköz készíti a futó buildből), támogatott időjárás-forgatókönyvek, ajánlott osztályok.

### 4.10. A 31 legacy pálya sorsa

**Szabály:** valódi pálya neve, nyomvonala és jellegzetes épülete licenc nélkül nem kerül a játékba. Valódi pálya kizárólag írásos licenc és ADR alapján jöhet szóba — ez a tulaj döntése.

| Legacy pályák | Sors | Mi él tovább |
|---|---|---|
| `monaco`, `las-vegas`, `singapore`, `baku`, `jeddah`, `neon-city` | kivezetve | az **éjszakai utcai pálya** típusa → `harbor-night` (W15) |
| `abu-dhabi`, `miami`, `melbourne`, `barcelona`, `zandvoort` | kivezetve | a **tengerparti, aranyórás** típus → `coast-golden` |
| `suzuka` | kivezetve | a **nyolcas alak felüljáróval** mint típus → `figure-eight` (saját nyomvonallal) |
| `qiddiya`, `bahrain`, `qatar`, `desert-highway` | kivezetve | a **sivatagi éjszakai látványpálya** típusa → `desert-night` |
| `daytona` | kivezetve | az **ovál** típusa → `apex-oval` (kontrollpálya) |
| `spa`, `silverstone`, `monza`, `hungaroring`, `interlagos`, `cota`, `red-bull-ring`, `shanghai`, `imola`, `montreal`, `mexico-city`, `le-mans`, `nurburgring-gt`, `apex-alpen` | kivezetve | a **klasszikus állandó pálya** típusa — későbbi fiktív pálya jelöltje (hátralék), ebben a sprintben nincs utódja |

A legacy vezérlőpont-adatai **nem** kerülnek át (a valódi pályákról mintázott vonalak jogi kockázatot hordoznak, és 0,45-ös léptékűek). Az átvehető tudás a naplókban van: mi romlott el és miért (pl. a túl kis sugarú visszafordulók), ezt a W05 validátora már szabályként tartalmazza.

### 4.11. Pályagyártási futószalag

Minden további pálya ugyanazon a tizenkét lépésen megy át:

1. Arculat-leírás 2–3 jellegzetes nézettel és a kiemelt feltétellel (a tulaj jóváhagyja).
2. Saját nyomvonal-terv; a W05 pályaadat és validátor.
3. Vezethetőségi próba „szürke dobozos" állapotban: sebességprofil, köridő, AI-futam (W09) — a pálya előbb legyen jó vezetni, csak utána szép.
4. Terep és közeli réteg a teljes kör mentén.
5. Középső és távoli réteg; jellegzetes helyek.
6. Világítás, szondák, arculat-csomag.
7. Nedvesség-cellaadatok; időjárás-forgatókönyvek.
8. Elhelyezés-validáció (zóna, proxy, fürtméret).
9. Szektor-csomagolás, összevont távoli geometria.
10. Kamerák; körbejárás; kamera-invariáns.
11. Teljesítmény- és memória-mérés mindkét referencia-gépen.
12. Pályakártya két változatban; a tulaj pontozása.

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t, a W15 4. fejezetét és e fájl 4. fejezetét. Valódi pályanév és nyomvonal tilos. A pálya előbb legyen jó vezetni (3. lépés), utána épül a látvány. Futásidejű összevonás és geometria-építés tilos. A streaming csak megjelenítési tartalmat mozgat.

**T-W16-01 — A készlet általánosítása**
Cél: 4.1. Lépések: a W15 moduljainak szétválasztása univerzális és témás csoportra; témázás anyagparaméterekkel; tématár-szerkezet és költségkeret; terep- és növényzet-munkafolyamat. Elfogadás: a `harbor-night` az átszervezés után képre azonos (arany-kép), a készlet-validátor zöld.

**T-W16-02 — Szektor-csomagolás és `tools/hlod-build`**
Cél: 4.4 és 4.5. Lépések: szektorokra bontás a pályaadatból; alap- és szektor-csomagok a manifestben (W04); egyszerűsítés és atlasz-sütés; helyettesítő lapok; hibamérés. Elfogadás: W16-G4; W16-G7; determinisztikus kimenet (azonos forrásból azonos hash).

**T-W16-03 — Streaming-kezelő**
Cél: 4.6. Lépések: igény-számítás tiszta függvényként; prioritási sor; időszeletelt feltöltés; ürítés hiszterézissel; tartalék és `streamingLate`; memóriakeret betartása. Elfogadás: W16-G1; a `harbor-night` streaminggel is átmegy a W15 kapuin.

**T-W16-04 — Fürtméret-szabály és vágás-mérés**
Cél: 4.7. Lépések: build-ellenőrzés a fürtök kiterjedésére; vágás-hatékonyság mérő a statisztikában. Elfogadás: W16-G2 megfelelő része; a kirajzolt arány ≤ 45% az átlagos képkockán.

**T-W16-05 — Tématár és pálya: `coast-golden`**
Cél: 4.2 első sora a futószalag (4.11) szerint. Lépések: a tizenkét lépés; alacsony napállású világítás és az expozíció-váltás hangolása. Elfogadás: a pálya kártyája előkészítve; QG-STAB-02/03, QG-PERF-01, QG-LOAD-02 ezen a pályán.

**T-W16-06 — Kereszteződés-támogatás**
Cél: 4.8. Lépések: a vetítés folytonossági és magassági feltétele; szintenkénti falak és felületek; az AI közelség-fogalma; fedettség a híd alatt; minitérkép-adat. Elfogadás: W16-G3; a kontrollpályák arany-hash-ei változatlanok.

**T-W16-07 — Tématár és pálya: `figure-eight`**
Cél: 4.2 második sora. Lépések: a tizenkét lépés; a felüljáró modulja ütközési és kamera-proxyval; az óriáskerék helyettesítő lapja. Elfogadás: a pálya kártyája előkészítve; SC-CROSS PASS; a globális kapuk ezen a pályán.

**T-W16-08 — Tématár és pálya: `desert-night`**
Cél: 4.2 harmadik sora. Lépések: a tizenkét lépés; sziklafal-modulok; emelt szakasz; fényinstallációk a W11 ADR-006 keretén belül; féktáv-láthatóság. Elfogadás: a pálya kártyája előkészítve; a W15-G3 fényesség-feltétele ezen a pályán is teljesül.

**T-W16-09 — Arculat-csomag és pálya-metaadat**
Cél: 4.3 és 4.9. Lépések: `look.json` és `meta.json` sémák; előnézeti képek a kártya-eszközből; stabil azonosítók. Elfogadás: W16-G5; a sémák validálnak mind az öt pályára.

**T-W16-10 — Pályaváltás és memória**
Cél: QG-MEM-02. Lépések: pálya-hatókör ellenőrzése; tíz váltás a pályák között minden párosításban; szektor-ürítés ellenőrzése hosszú futamon. Elfogadás: QG-MEM-02; húszperces futam után a környezet memóriája a kereten belül.

**T-W16-11 — Legacy megfeleltetés és tiltott-szó ellenőrzés**
Cél: 4.10. Lépések: a megfeleltetési tábla véglegesítése a `03_UJRAHASZNOSITASI_LELTAR.md`-vel összhangban; tiltott-szó lista a valódi pálya- és helynevekre; build-ellenőrzés. Elfogadás: W16-G6.

**T-W16-12 — Mérések, kártyák, átadás pontozásra**
Cél: a kapuk bizonyítékai. Lépések: pályánként körbejárás, legrosszabb helyek, betöltési idő, streaming-próba 300 km/h-val; kártyák két változatban; átadás a tulajnak. Elfogadás: QG-VIS-01 pályánként a tulaj döntésével; QG-PERF-01; QG-LOAD-02.

## 6. Kódminőségi elvárások

- A streaming-kezelő igény-számítása tiszta függvény (bemenet: hely, sebesség, szektor-tábla, keret; kimenet: kívánt készlet) — megjelenítő nélkül tesztelhető.
- A megjelenítő kódban nincs pályanév és pálya-specifikus ág; az öt pálya ugyanazon a kódon fut.
- Minden szektor erőforrása saját hatókörben él; a „betöltve" és az „ürítve" állapot közti átmenetek állapotgépként leírtak.
- Az eszközök (`hlod-build`, `env-export`) determinisztikusak, és a kimenetük hash-e a manifestben szerepel.
- A kereszteződés támogatása nem különleges eset a kódban („ha nyolcas pálya…"), hanem az általános lekérdezések helyes háromdimenziós működése.

## 7. Tesztterv

**1. Statikus:** típus, lint; pálya-, arculat- és metaadat-sémák; licenc- és tiltott-szó ellenőrzés.

**2. Egységtesztek**
- Igény-számítás: álló autó, 300 km/h, visszafelé haladás, teleport (visszahelyezés), szabad kamera.
- Prioritási sor és megszakítás: elavult kérés nem töltődik fel.
- Hiszterézis: a határon ingázó autó nem vált ki betöltés–ürítés lengést.
- Vetítés kereszteződésnél: a híd alatti pont az alsó szakaszra vetül; folytonosság nagy sebességnél.
- AI-közelség magasságkülönbséggel.
- Fürtméret-ellenőrző: túl nagy fürt elutasítva.
- HLOD-hibamérő szintetikus hálón.

**3. Determinisztikus szcenáriók**
- SC-RACE-20x5 és SC-PIT-50 mindhárom új pályán: 0 beragadt autó, minden kör érvényes, holtpont nincs.
- SC-CROSS: az alsó szinten haladó autó a felső szinten haladó alatt halad át — nincs ütközés, rangsorhiba, „rossz irány" jelzés, AI-kitérés.
- A szimulációs hash streaminggel és nélküle azonos (QG-SIM-01).

**4. Integráció:** pályaváltás minden párosításban; streaming megszakítása visszahelyezéssel; visszajátszás-kamera ugrása a pálya túloldalára.

**5. Böngészős füstteszt (CI, funkcionális):** minden pálya betöltődik, megjelenik, a rajt elindul; konzolhiba nincs; `streamingLate` naplózva.

**6. Képernyős és teljesítményteszt (D-REF, M-REF)**
- Streaming-próba: automata autó 300 km/h-val végig a körön hideg és meleg gyorsítótárral — képkockaidő-eloszlás, leghosszabb képkocka, `streamingLate`.
- Körbejárás a fekete-kép detektorral és a kamera-invariánssal pályánként.
- Arany-képek a mérőkamerákból pályánként, két változatban.
- Legrosszabb helyek mérése pályánként; betöltési idő hidegen és melegen.
- HLOD-váltás: képpárok a váltási távolságon.

**7. Kézi próba (a tulaj):** pályánként három kör; a jellegzetes nézetek ellenőrzése; a pályakártyák pontozása; a pályák megkülönböztethetősége („melyik pályán vagyok?" — egy képből felismerhető-e).

## 8. QA-kapuk

**Belépési kapuk:** W15 kilépési kapui (a hős-pálya kártyája PASS).

**Kilépési kapuk:**

| Kapu | Mérőszám | Küszöb | Mérés | Bizonyíték |
|---|---|---|---|---|
| QG-VIS-01 (pályánként) | pályakártya: hat tengely, két változat, három pálya | tengelyenként ≥ 2, kizáró ok nélkül | a tulaj pontoz a futó buildből | `docs/track-cards/<pálya>.md` |
| QG-MEM-02 | 10 pályaváltás minden párosításban | heap-növekmény ≤ 5 MB; geometria- és textúraszám változatlan | szivárgás-teszt | `evidence/W16/QG-MEM-02/` |
| QG-PERF-01 | képkockaidő pályánként, 20 autóval | D-REF: p50 ≤ 12, p95 ≤ 16,7, p99 ≤ 25 ms; M-REF: p50 ≤ 28, p95 ≤ 33,3, p99 ≤ 50 ms | teljesítmény-harness | `evidence/W16/QG-PERF-01/` |
| QG-LOAD-02 | „Verseny" → első képkocka a rajtrácson, pályánként | hideg ≤ 6,0 s, meleg ≤ 2,5 s; nincs 100 ms-nál hosszabb főszál-blokk | betöltés-harness | `evidence/W16/QG-LOAD-02/` |
| QG-STAB-02 / QG-STAB-03 | fekete-kép detektor és kamera-invariáns pályánként | a globális küszöbök | körbejáró és fuzz-harness | `evidence/W16/QG-STAB/` |
| W16-G1 | streaming-akadás 300 km/h-nál | a leghosszabb képkocka ≤ 50 ms; `streamingLate` = 0 meleg gyorsítótárral; hidegen sincs lyuk vagy fekete folt | streaming-próba, D-REF és M-REF | `evidence/W16/W16-G1/` |
| W16-G2 | pályánkénti validáció | 0 zóna-sértés; 0 hiányzó proxy; minden fürt a méretkorláton belül | `npm run tracks:validate` | `evidence/W16/W16-G2/` |
| W16-G3 | kereszteződés | SC-CROSS minden rendszerre PASS | szcenárió + képek | `evidence/W16/W16-G3/` |
| W16-G4 | összevont távoli geometria | váltási hiba ≤ 2 képpont 1080p-n; nincs fényesség-ugrás | mérő-szkript, D-REF | `evidence/W16/W16-G4/` |
| W16-G5 | arculat a tartalomból | pályánként 2–3 jellegzetes nézet a kártyán; a LUT erőssége a korláton belül; a nappali kontroll PASS | kártya + ellenőrző | `evidence/W16/W16-G5/` |
| W16-G6 | jogtisztaság | megfeleltetési tábla kész; tiltott-szó találat 0; fiktív nyomvonalak a tulaj jóváhagyásával | build-ellenőrző + jóváhagyás | `evidence/W16/W16-G6/` |
| W16-G7 | csomagméret | alap + 2 szektor ≤ 25 MB / ≤ 12 MB; teljes pálya ≤ 120 MB / ≤ 45 MB | manifest-jelentés | `evidence/W16/W16-G7/` |

## 9. Nulla-regresszió ellenőrzőlista

- [ ] W01–W15 kapui újrafuttatva PASS; a szimulációs arany-hash-ek a kontrollpályákon változatlanok.
- [ ] A `harbor-night` pályakártyája a készlet átszervezése és a streaming bevezetése után **újramérve** PASS; az arany-képei változatlanok.
- [ ] A W05 vetítés-tesztjei a kontrollpályákon változatlanok (a kereszteződés-támogatás nem változtat a meglévő eredményeken).
- [ ] A W09 SC-RACE-NOBAND és a W10 SC-IDENT változatlanul PASS.
- [ ] A W13 legrosszabb esete mind az öt pályán mérve.
- [ ] A QG-SIM-01 streaminggel és nélküle azonos hash-t ad.
- [ ] A `selftest:gates` bővült: valódi pálya- vagy helynév; futásidejű geometria-összevonás; pályanév a megjelenítő kódban.
- [ ] A legacy tiltott útvonalai érintetlenek.

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| Három pálya tartalma sok munka | a sprint elhúzódik | a pályák egyenként zárhatók; a sprint részlegesen lezárható (a hiányzó pálya kapui NOT RUN) — kiadni csak kártyával rendelkező pályát lehet |
| A streaming akadást okoz gyenge tárolón vagy hálózaton | W16-G1 bukás | az alap csomag összevont hálói mindig jelen vannak; előtöltés a rajt előtt, ha a mért sávszélesség alacsony; a gyorsítótár (W04) |
| A kereszteződés rejtett hibákat hoz elő | hibás rangsor, ütközés | SC-CROSS és külön egységtesztek; a kontrollpályák hash-ei védik a meglévő viselkedést |
| A pályák túl hasonlítanak egymásra | gyenge identitás | arculat-leírás és jellegzetes nézetek már az 1. lépésben; „egy képből felismerhető" próba |
| Az összevont háló sütése minőségvesztéses | távolban elmosódó város | hibamérés; a jellegzetes tárgyak külön helyettesítő lapot kapnak |
| A mobil memóriakeret szűk | QG-MEM-01 bukás mobilon | kevesebb részletes szektor; kisebb textúrakészlet; a végső hangolás a W19-ben |

**Visszaállás:** a pályák a manifest önálló csomagjai; hibás pálya a pályalistából kivehető a többi érintése nélkül. A streaming-kezelő kikapcsolt állapota („minden szektor betöltve") támogatott konfiguráció asztali gépen, ha a memóriakeret engedi — ilyenkor a W16-G1 HOLD.

## 11. Leadandók és Definition of Done

**Leadandók:** általánosított készlet és három tématár; három pálya teljes adat- és asset-csomaggal; `look.json` és `meta.json` mind az öt pályára; szektor-csomagok és összevont távoli geometria; `tools/hlod-build`; streaming-kezelő; kereszteződés-támogatás; megfeleltetési tábla; hat új pályakártya (három pálya × két változat); mérési jelentések; `evidence/W16/`.

**Kész, ha:**

- [ ] a T-W16-01…12 lezárva, bizonyítékkal;
- [ ] QG-MEM-02, QG-STAB-03, W16-G2, W16-G3, W16-G6, W16-G7 **PASS**;
- [ ] QG-VIS-01 (pályánként), QG-PERF-01, QG-LOAD-02, QG-STAB-02, W16-G1, W16-G4, W16-G5 PASS a tulaj D-REF/M-REF mérésével és pontozásával, vagy dokumentáltan NOT RUN és a sprint HOLD;
- [ ] a 9. fejezet listája kipipálva;
- [ ] a `plans/README.md` állapottáblája frissítve.

## 12. Függelék

### 12.1. Típusvázlatok

```ts
interface SectorInfo { readonly index: number; readonly sStartM: number; readonly sEndM: number; readonly detailBundle: string; readonly hlodAssetId: string; }

type SectorState = 'hlodOnly' | 'requested' | 'uploading' | 'detailed' | 'evicting';

interface StreamingBudget { readonly maxGpuBytes: number; readonly uploadMsPerFrame: number; readonly aheadMinM: number; readonly aheadSeconds: number; readonly behindM: number; }

/** Tiszta függvény: mely szektorok kellenek részletes szinten. */
function wantedSectors(sM: number, speedMps: number, sectors: readonly SectorInfo[],
                       trackLengthM: number, budget: StreamingBudget): readonly number[];

interface TrackMeta {
  readonly id: string;                         // stabil, a mentések kulcsa
  readonly name: { hu: string; en: string };
  readonly lengthM: number; readonly corners: number; readonly elevationM: number;
  readonly minimap: readonly { x: number; z: number; gap?: boolean }[];   // gap: felüljáró alatti megszakítás
  readonly weatherScenarios: readonly string[];
}
```

### 12.2. A streaming időkerete 300 km/h-nál

300 km/h = 83,3 m/s. Az előretekintés 8 s, azaz kb. 670 m; egy 500 m-es szektor így legalább 6 másodperccel azelőtt kerül a sorba, hogy a játékos odaér. Egy szektor részletes csomagja (jellemzően 5–15 MB) meleg gyorsítótárból dekódolva és képkockánként 2 ms-os feltöltéssel 1–3 másodperc alatt elkészül. Hideg hálózaton 50 Mbit/s mellett 15 MB letöltése 2,4 s — még belefér; lassabb hálózaton a tartalék (összevont háló) látszik, és a rajt előtti előtöltés ajánlott.

### 12.3. A legacy megfelelői

| Legacy megoldás | Új megoldás |
|---|---|
| 28 valódi pályáról mintázott, 0,45-ös léptékű pálya | öt fiktív, valós léptékű pálya kártyával |
| futásidejű összevonás 520 m-es cellákkal | build-idejű összevont távoli geometria; fürtméret-korlát |
| kézi távolság-vágási nyilvántartás | szektor-láthatóság és fürtönkénti vágás, mérve |
| pályaváltás felszabadítás nélkül | pálya- és szektor-hatókör, szivárgás-teszttel |
| közös színszűrő mint arculat | arculat a tartalomból; korlátozott LUT |
| minden egyszerre töltődik, a rajt vár rá | alap csomag + igény szerinti szektorok, tartalékkal |
