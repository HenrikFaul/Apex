# W15 — Hős-pálya látványlabor: egy pálya teljes célminőségben

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | Web |
| Előfeltétel | W05 (pályaadat, zóna-validátor), W08 (kamera-invariáns, proxy-szabályok), W11, W12, W13 (világítás, utófeldolgozás, időjárás), W14 (hős-autók); rajtuk keresztül W04 (asset-lánc, licencek), W09 és W10 (AI, sebességprofil, boxutca, DRS-blokk) |
| Érintett könyvtárak | `game/assets-src/env-kit/**`, `game/assets-src/track-piece/harbor-night/**`, `game/data/tracks/harbor-night/**`, `game/data/tracks/apex-oval/**` (csak `environment.json` és a `cameras` blokk), `game/data/ai/speed-profiles/**`, `game/data/licenses.json`, `game/schemas/**`, `game/tools/env-export/**`, `game/tools/track-card/**`, `game/tools/track/**` (csak a modullal fedett falszakasz kihagyása, 4.5), `game/tools/gates.json` és a `selftest:gates` mintái, `game/src/render/environment/**`, `game/src/game/**` (csak a bekötés), `game/src/debug/**` (rétegnézet, menetenkénti bontás), `game/tests/**`, `game/docs/track-cards/**`, `game/evidence/W15/**` |
| Tiltott területek | a legacy; futásidőben, kódból épített környezet; valódi pálya nyomvonala, neve, épülete, márkája; doboz-geometria a közeli rétegben |
| Kapcsolódó hibák | DEF-002, DEF-007, DEF-023, DEF-037, DEF-039, DEF-046 |
| Kapcsolódó kapuk | QG-VIS-01, QG-VIS-02, QG-PERF-01, QG-PERF-02, QG-STAB-02, QG-STAB-03, QG-STAB-04, QG-MEM-01; ezen a pályán is futtatva: QG-AI-01, QG-LEGAL-01, W10-G3, W13-G6, W13-G7; sprintkapuk: W15-G1…G7 |
| Átvett elemek | RE-002 (az éjszakai utcai pálya típusértékei), RE-008 (fiktív márkanevek, védjegy-ellenőrzés után), RE-011 (pályánkénti arculat-mondat), RE-019 (elhelyezés-ellenőrzés teljes alaprajzzal), RE-079 (a kézikönyv pályakártya-módszere); tanulságként RE-035 (példányszám), RE-039 (fürtméret), RE-040 (kiégett éjszakai kép) |
| Közös szabályok | `plans/KOZOS_ALAP.md`, `plans/SPRINT_TERKEP.md` W15 szakasza; a kézikönyv 9. és 11. fejezete |

## 1. Cél és eredmény

**Cél:** **egyetlen** pálya elkészítése teljes célminőségben — bizonyítva, hogy a tulaj célképeinek szintje a böngészőben, a költségvetésen belül elérhető. Ez a sprint a látvány „igazság pillanata": amíg itt nincs elfogadott pályakártya, további pálya nem készül.

**Mérhető eredmények:**

1. A hős-pálya éjszakai nedves és nappali kontroll változata a hat tengely mindegyikén legalább 2-es pontot kap, kizáró ok nélkül — a **futó buildből** készült képek és felvétel alapján (QG-VIS-01).
2. Teljes körös körbejárás mind a négy kameramódban (követő, belső, motorháztető, tető), mindhárom hős-autóval, mindkét változatban: a fekete-kép detektor, a kamera-invariáns és a képpont-őr zöld (QG-STAB-02, QG-STAB-03, QG-STAB-04).
3. A legrosszabb eset (rajt teljes mezőnnyel; nedves éjszakai kanyar sok fénnyel) a képkockaidő- és rajzolási költségvetésen belül marad D-REF és M-REF gépen (QG-PERF-01, QG-PERF-02).
4. A környezet elhelyezése adat; a zóna-validátor nulla sértést talál; egyetlen elem geometriája sem épül futásidőben kódból (W15-G1).
5. Húszperces futam után a memória a korláton belül van (QG-MEM-01).
6. A kontrollpálya („Apex Oval") nappali változata saját pályakártyát kap alapvonalként.

**Nem cél:** további pályák (W16); szektoronkénti folyamatos betöltés (W16 — a csomagok itt már környezeti szektoronként készülnek, de a rajt előtt mind betöltődnek); HUD (W17).

## 2. Kiinduló állapot

- **Harmincegy félkész pálya** egy listában: [index.html:6928] `const ALL_TRACKS=[APEX_ALPEN,NEON_CITY,DESERT_HIGHWAY].concat(TRACK_DB.tracks);` — a lista három külön és huszonnyolc, a játékfájlba ágyazott pálya. A fejlesztők csak néhány jelenetet pontoztak, és egyik sem érte el a saját, 42/60-as kapujukat: [CHANGELOG.md:9] `~20-27/60, kapu 42 — nem cinematic kész.`, [ITERATION_LOG.md:2423] `QA rubrika 0/7 jelenet, átlag 20,9/60`, [ITERATION_LOG.md:4487] `NEM cinematic kész. László telefonos elfogadása hátravan.`
- **A környezet futásidőben, kódból épül:** [index.html:29902] `async function buildEnvironment(){ /* APEX-NEXT9 async */ /* REF10-START */`, közös és pályánkénti, 269–881 soros építőkkel, amelyek egymásra rétegződtek: [index.html:19028] `function buildNeonCityPolished(def,night){` (848 sor) és [index.html:20838] `function buildNeonCityPolished2(def,night){` (594 sor) egymás után fut ugyanarra a pályára ([index.html:21718] `if(def.id==="neon-city")buildNeonCityPolished(def,night); // polished 06`). A városi házak egyetlen, letört élű egységhasáb átméretezett példányai ([index.html:21620] `const boxGeo=chamferedPrismGeo(.045,true);`); a díszletek egy része valódi doboz: a fájl 148 doboz-konstruktorából 46 a hét környezet-építő függvényben van (DEF-007, DEF-023).
- **Elemek az úttesten.** A saját audit szerint: [ITERATION_LOG.md:4473] `kifelé tolás/eldobás. Audit 31 pálya előtt: 15 319 asset, 885 zóna-sértés,`. A gyökérok a foltozó kód megjegyzésében: [index.html:8595] `Gyökérok: az elhelyezések csak a horgony-mintaponttól mért középpont-` — vagyis az elhelyezés nem a teljes alaprajzot vizsgálta (DEF-002). A javítás futásidejű „őr" lett ([index.html:8594] `/* ===== APEX-P0BLD — épület-az-úton guard (P0 sáv A) =====`), amely kifelé tol vagy eldob, nem az adat javítása; az újramért nyolc pályából négyen utána is maradt sértés ([ITERATION_LOG.md:4475] `After 8 pálya: Monaco 34/30/2 -> 4/1/0,`).
- **A minőséget nem a játékos képén mérték:** a teljesítménymutatók alapból 640×360-on ([scripts/qa-reference7.mjs:21] `QA_W/QA_H (KPI viewport, alap 640x360)`), a referenciaképek 1280×720-on készültek, mindkettő szoftveres megjelenítővel ([scripts/qa-reference7.mjs:313] `args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader",`) (DEF-037).

**Az új váz állapota (`main`, `699b8be`, 2026-12-22).** A W01–W11 első változata él, W15-kód nincs: a `game/src/render/` alatt nincs `environment`, a `game/tools/` alatt nincs `env-export` és `track-card`. Kiindulásnak használható: a zóna-validátor magja (`game/src/sim/track/zone.ts`), a pályafény-adat ellenőrzője (`game/src/render/lighting/night-lights.ts`) és az `apex-oval` pályaadata. Az ADR-006 ott **HOLD**, mérés és döntés nélkül: amíg ez így van, az éjszakai világítás (T-W15-06) nem indulhat.

**Tanulság:** a mennyiség megölte a minőséget. Egy pálya, amely közelről, középtávról és távolról is hiteles, többet ér, mint harmincegy, amelyből kilóg a doboz. A kézikönyv szavával: ha az első kiemelt szakasz jó, de a következő kanyar üres, az előnézet, nem pályaszintű PASS.

## 3. Hatókör

**Benne van:** a hős-pálya terve és pályaadata; moduláris környezet-készlet Blender-forrásból; adatvezérelt elhelyezés exportáló eszközzel és zóna-validációval; három mélységi réteg; éjszakai világítás (kulcsfények, hangsúlyfények, szondák, a W11 ADR-je szerinti megoldás); nedves változat (W13); közönség, pályabírói posztok, féktávtáblák, működő rajtlámpa; saját márkájú táblák; ütközési és kamera-proxyk; pályakamerák; összevont távoli geometria és szektor-láthatóság build-időben; a pályakártya eszköze és sablonja; mérőkamerák és arany-képek; a kontrollpálya nappali kártyája; teljesítmény- és memória-mérés.

**Nincs benne:** a készlet általánosítása más arculatokra, a folyamatos betöltés és a `tools/hlod-build` (W16); a pályaválasztó felület (W17); a D-MIN hangolása (W19).

## 4. Műszaki specifikáció

### 4.1. A hős-pálya: „Kikötői Éjszaka" (munkanév: `harbor-night`)

Fiktív, éjszakai, nedves városi pálya egy kikötőváros rakpartján. **Saját nyomvonal** — egyik valódi versenypálya vonalvezetését, épületét vagy nevét sem követi.

| Jellemző | Érték |
|---|---|
| Hossz | 4,2 km ± 0,1 km; 3 időmérő szektor, 21 kapu kb. 200 m-enként (W05 4.1) |
| Kanyarok | 14 (visszafordító, gyors sikán, két derékszögű utcai kanyar, hosszú ívelt rakparti szakasz). A visszafordító középvonal-sugara ≥ 15 m, ott a szélesség ≤ 12,5 m: a W05 4.3 párhuzamosság-szabálya 15 m-es sugárnál 13 m alatti szélességet kér |
| Szélesség | 11–14 m; a rajt-cél egyenesben 15 m |
| Pályaszél | rázókő 0,7–1,0 m, kifutó 0,7–1,6 m, fal az úttest szélétől 1,9–2,6 m-re (RE-002) |
| Szintkülönbség | kb. 18 m (emelkedő a felsővárosba, lejtő a kikötőbe); emelkedő ≤ 8%, tehát mindkettő ≥ 225 m hosszú |
| Rajt-cél egyenes | ≥ 450 m, ebből a célvonal előtt ≥ 210 m (24 rajthely: 12 + 23 · 8 = 196 m) |
| Jellegzetes helyek | (1) rajt-cél egyenes a boxépülettel és lelátóval; (2) rakparti gyors szakasz darukkal és hajókkal: ívelt rész, majd ≥ 500 m egyenes; (3) fedett aluljáró, 100 m hosszú, ≥ 6,0 m szabad magassággal (az eső- és fényváltás próbája); (4) visszafordító a tér körül |
| Boxutca | a rajt-cél egyenes mellett, 60 km/h-s (16,67 m/s) korláttal; ≥ 10 boxhely 14 m-enként (a W10 4.7 várakozóhely-szabálya formula-autóval 13,4 m-t kér) |
| DRS-zóna | a rakparti egyenes; a pályaadat `drs` blokkja (W10 4.6: `detectionSM`, `startSM`, `endSM`) |

A pályaadat (`game/data/tracks/harbor-night/track.json`) a W05 sémája szerint készül: középvonal, ideális ív, falak, kapuk, felületek, rajthelyek, boxutca, kamerák, `drs` blokk (W10) és `drainage` blokk (W13 4.3: fedett szakasz, mélypontok, egyenetlenség). A sebességprofil külön fájl, mindhárom osztályra (`game/data/ai/speed-profiles/harbor-night.<osztály>.json`), a W09 eszközével; enélkül ezen a pályán nincs AI-futam, és 20 autós mérés sem.

**Két külön szektorfogalom.** Az *időmérő szektor* (3 db, kb. 1,4 km) a versenybíróé és a jelzőpaneleké. A *környezeti szektor* a rajzolás, a sütés és a csomagolás egysége: 8 db, egyenként kb. 525 m (a W16 4.4 400–600 m-es sávjában); az adatban `envSector`. A 0. a célvonal előtt 250 m-rel kezdődik (W16 4.4), így a 196 m-es rajtrács az induló csomagba esik. Ha a láthatóság az időmérő szektorokra épülne, az 1,4 km-es darabokból szinte mindig látszana valami, és a vágás nem vágna.

### 4.2. Három mélységi réteg

| Réteg | Távolság az úttest szélétől | Tartalom | Minőségi szabály |
|---|---|---|---|
| Közel | 0–30 m | betonelemek, korlátok, védőkerítés, gumifal, rázókövek, lámpaoszlopok, pályabírói posztok, féktávtáblák, reklámtáblák, boxfal, a lelátók első sorai | 512 képpont/m (W11 4.5); alapszín, normál és ORM textúra minden felületen; ütközési és kamera-proxy (4.5); **doboz-geometria tilos** (4.4) |
| Közép | 30–250 m | moduláris homlokzatok, lelátók, daruk, hajók, hidak, fák | 128 képpont/m; példányosítás; világító ablakmintázat, homlokzat-stílusonként négy változattal |
| Távol | 250 m fölött | városi sziluett, hegyvonulat vagy tengeri horizont, égbolt | 32 képpont/m; ≤ 4 rajzolási hívás; világító ablak-textúrás sziluett-lapok; a köd (W12) olvasztja a horizontba |

A kézikönyv 9. fejezete szerint a mélységet a három réteg **együtt** adja: a közeli réteg részletessége, a középső ritmusa és a távoli sziluett.

### 4.3. Világítás

- **Két változat, minden mérés ezekre szól:** `night-wet` = `night-city` preset (W11) `rain_medium` időjárással (W13); `day-control` = `day-clear` preset, `dry`. A teljesítmény és a memória legrosszabb esete éjszaka, `rain_heavy` mellett mérendő.
- **Kulcsfények az olvasható aszfaltért:** pályavilágító oszlopok 35–50 m-enként, felváltva a két oldalon; színhőmérséklet 4000–5700 K; magasságuk legalább az úttest szélessége + 2 m, de legalább 14 m; teljes kúpszögük ≥ 130°; a célpont a középvonalon. Az oszlop a foglalt zónán kívül áll (az úttest szélétől kifutó + 2,0 m, itt legfeljebb 3,6 m), karja nem nyúlik az út fölé.
  - A magasság és a kúpszög a kapu feltétele, nem ízlés dolga. A 60–110-es sRGB-sáv lineárisan 3,45-szörös fényarányt enged. 12 m széles úton, a célponttól 10 m-ig 8 m-es oszlopnál 6,9, 10 m-esnél 4,9 az arány: a zóna nem fér a sávba. 14 m-en 3,0. 90°-os kúpnál a lámpák között fénytelen sáv marad (12.4).
  - Az aluljáróban oszlop nem áll: két mennyezeti lámpasor, legfeljebb 8 m-enként, ≥ 6,0 m magasan (fényarány ≤ 1,5).
- **Követelmény a végső képen (W15-G3):** az ideális ív mentén az aszfalt megjelenített fényessége a megvilágított zónákban 60–110 (sRGB), a legsötétebb pontokon is ≥ 25. **Mérés:** 10 m-enként egy szondakamera (420 állomás), 1,2 m magasan, az ív érintője mentén nézve; HUD és autók nélkül, a játék alapértelmezett expozíciójával; állomásonként a korrekció nulláról indul, és 2 s-ig beáll (±1 fényérték 0,6/s-mal 1,7 s, W11 4.1). Az érték az ív 12–18 m-re előttünk lévő, 2 m széles sávjának átlagos fénysűrűsége, 8 bites sRGB-ben. A sáv teljes egészében a horizont alatt van (3,8–5,7°-kal), ezért ég és háttér nem kerül bele. Megvilágított az az állomás, amelynek mérősávja egy kulcsfény célpontjától legfeljebb 10 m-re van.
- **Háttér éjszaka:** a QG-STAB-02 2%-a éjszaka is érvényes, ezért 5/255 alatti égbolt, víz vagy homlokzat a középső képmezőnek legfeljebb 2%-át töltheti ki. A fény forrása a `night-city` HDRI, a köd beszóródása és az ablakok fénye. A feketeszint megemelése a LUT-ban vagy a tónusgörbében tilos: a detektort megkerülné, a hiányzó fényt nem pótolná.
- **Hangsúlyfények:** saját márkájú neon- és LED-táblák, kirakatok, a rajtkapu, a daruk jelzőfényei, hajók. A világító felületek a szondákon és a fénytérképen át a környezetre is hatnak.
- **Megoldás:** a W11 4.4 (ADR-006) szerint: (A) fürtözött dinamikus fények, vagy (B) előre sütött fénytérkép a statikus környezetre, fényszonda-sor a mozgó tárgyakra, és legfeljebb 8 (M-REF: 2) csúcsfény, csak tükröző taggal. Így egy lámpa fénye egyetlen felületen sem összegződik kétszer. A B úton:
  - A fénytérkép Blenderben sül, a közeli rétegben 4 texel/m, a középsőben 1 texel/m felbontással; kb. 0,13 és 0,5 millió m² felületre 1 bájt/texel tömörítéssel, mip-lánccal együtt ≤ 4 MB. Csak szórt fényt tárol, és csak az éjszakai változathoz töltődik be: nappal a nap, a kaszkádok és az ég világít.
  - **Példányosítás-csapda:** ugyanannak a modulnak minden példánya más fényt kap, a közös UV viszont mindegyikre ugyanazt a foltot tenné. Ezért minden sütött példány saját téglalapot kap a környezeti szektor atlaszában (`lightmapRect`, 2 texel peremmel), és az árnyaló a példány adatával tolja és méretezi a fénytérkép-UV-t.
  - A leíró (W04 4.3) `textures` szerepei közé e sprint veszi fel a `lightmap` szerepet: lineáris színtér, HDR-tartomány.
- **Tükröződés-szondák:** környezeti szektoronként egy, továbbá az aluljáróban és a téren egy-egy, azaz 10 — ennyit enged egyszerre a W11 4.2 memóriakerete; mobilon csak a 8 szektoré. Doboz-vetítéssel, egy ponton legfeljebb két doboz átfedésével; változatonként külön készlet, amelyből csak az aktív van betöltve.
- **Nedves változat:** a W13 mezője és árnyalása; a tócsák helyét a `drainage` blokk mélypontjai és egyenetlensége adja. A W13-G7 mutató (`rain_medium` mellett a tükrözően sima útfelület aránya 10–45%) a mérőkamerák képén itt is érvényes. A `drainage` fedett szakasza és az aluljáró-modul alaprajza hosszában legfeljebb egy cellával (4 m) térhet el, különben a tető alatt esne az eső, vagy szabad ég alatt maradna száraz az út.
- **Nappali kontroll:** ugyanaz a pálya a tiszta nappali presettel — a geometria és az anyagok hibái nappal látszanak; ha nappal nem áll meg, az éjszaka csak eltakarja.

### 4.4. Moduláris környezet-készlet

Minden modul Blender-forrásból, a W04 csővezetékén át (`game/assets-src/env-kit/<azonosító>/asset.json`), három LOD-dal, megosztott atlaszokkal és szegélytextúrákkal, modulonként legfeljebb 3 anyaghellyel, licenc-bejegyzéssel. A leíró tartalmazza a modul alaprajzát, alsó élét, magasságát és proxyját is (12.1).

| Csoport | Modulok |
|---|---|
| Pályaszél | betonelem, acélkorlát, védőkerítés-panel (mindhárom 4 m-es és 2 m-es hosszban), gumifal-szakasz, boxfal-elem |
| Jelzések | féktávtáblák (150/100/50), kanyarszám-táblák, pályabírói poszt, jelzőlámpa-panel, rajtkapu öt lámpával |
| Világítás | lámpaoszlop (két változat), reflektor-torony |
| Épületek | homlokzat-modulok három stílusban (földszint, emeletek, tető; stílusonként négy változat), boxépület-egység (7 m: a 14 m-es boxköz fele), irányítótorony |
| Közönség | lelátó-modul (12 m), közönség-lapok |
| Város és kikötő | híd- és aluljáró-modul, daru, hajók (két méret), konténer-rakat, utcabútorok, fák és növénytartók |
| Reklám | táblakeretek (három méret), saját márkás felületek (legalább 16 fiktív márka; a W14 szponzor-készletével közös; kiindulás: RE-008, a tulaj védjegy-ellenőrzése után) |

**Költségkeret modulonként:** közeli modul LOD0 ≤ 3000 háromszög (a rajtkapu és a boxépület kivétel: ≤ 15 000); a homlokzat-modulok ≤ 1500; LOD1 ≤ 25%, LOD2 ≤ 5% (a W04 4.6 aránya). Textúra `high` profilon ≤ 1024, mobilon ≤ 512. Egyedi, nem csempézett közeli felület ezért legfeljebb 4 m széles lehet: 1024 képpont / 256 képpont/m, a W11 4.5 sűrűség-sávjának alja; a nagyobb tábla több lapból áll.

**Nem doboz — gépi szabály:** a validátor a közeli modulok LOD0 háromszögeinek normálisait 1°-os tűréssel csoportosítja; ha legfeljebb hat irány marad, a modul doboz vagy síklap, és elutasítva. Kivétel csak a közönség- és a növénylap.

### 4.5. Adatvezérelt elhelyezés

- **Szerkesztés:** a pálya Blender-jelenetében (`game/assets-src/track-piece/harbor-night/`) a modulok gyűjtemény-példányokként helyezhetők el; a pályaszéli ismétlődő elemeket (korlát, kerítés, betonelem) szabály helyezi a W05 fal-vonalai mentén.
- **Fal menti szabály:** egy töretlen, `L` hosszú falszakaszra `n = kerekítés(L / e)` elem kerül; `e` = 4 m, ha a fal sugara ≥ 30 m, különben 2 m (a húr eltérése így ≤ 7 cm: 4² / (8 · 30)). A hosszirányú nyújtás `L / (n · e)`; `L ≥ 5 · e` esetén 0,9 és 1,1 között marad, rövidebb szakaszra egyedi záróelem kell. A modul út felőli síkja legfeljebb 10 cm-re tér el a fal-polilintől.
- **Egy látható fal:** a W05 4.5 egyszerű, kihúzott falát ahol modul fedi, a `track:build` nem rajzolja ki; az ütközési vonal és a kamera-proxy marad. Ha mindkét fal látható, a két közeli felület egymásba villódzik.
- **Export** két lépésben, `npm run env:export -- <pálya>` (ez a sprint hozza létre):
  1. Blender-szkript, rögzített Blender-verzióval, a modellező gépén: nyers példánylista;
  2. Node-lépés: tengelyváltás, szabály szerinti elemek, stabil azonosítók, kerekítés, séma → `game/data/tracks/<azonosító>/environment.json`.

  A nyers lista is verziózott, ezért a 2. lépés a CI-ben Blender nélkül is lefut, és a kimenet hash-ének egyeznie kell a verziózottéval.
- **Tengelyváltás:** a Blender Z tengelye mutat felfelé, a játéké az Y (W04 4.2): `(x, y, z)_játék = (x, z, −y)_Blender`; a függőleges tengely körüli forgatás előjele változatlan. Próbapont: (10, 20, 3) → (10, 3, −20). **Előjel-csapda:** a modul eleje a Blender +Y irányába néz, ami a játékban −Z, ezért `forwardAxis: -Z`. `+Z` jelölésnél a W04 az assetet 180°-kal elforgatná, az elhelyezését viszont nem: minden tábla háttal állna az útnak. A validátor ezért a táblák, jelzőpanelek és lámpák elülső irányát is ellenőrzi: a középvonal 20 m-rel korábbi pontja felé mutató vízszintes iránnyal legfeljebb 75°-ot zárhat be. Ezt a közeledő autó felé néző tábla (≈ 25°) és az útra merőlegesen néző is (≤ 70°) teljesíti, a megfordított nem.
- **Validálás build-időben** (`npm run track:validate -- <pálya>`, W05 4.6): a validátor a modul alaprajzából és az elhelyezés transzformációjából számolt **teljes alaprajzi lenyomattal** ellenőrzi minden elhelyezésre a foglalt zónákat (úttest, rázókő, kifutó, boxutca, 2,0 m-es biztonsági sáv, a kamera-folyosó); a sértés **megállítja a buildet**. Futásidejű „kitoló őr" nincs.
  - A fal ezen a pályán a biztonsági sávon belül áll, ezért a falra vagy közvetlenül mögé szerelt elem (korlát, kerítés, féktávtábla, jelzőpanel, falra tett reklám) `boundaryId`-vel hivatkozik a falára, és attól legfeljebb 1,0 m-re lehet. Minden más elem az úttest szélétől legalább kifutó + 2,0 m-re (itt 2,7–3,6 m) áll.
  - A rajtkapu és a híd `overTrack` elem: ≥ 6,0 m szabad magasság; a lábai külön elemek, jelölés nélkül.
  - Az elhelyezések és a kiírt példányok száma egyezik; nem véges vagy nem pozitív léptékű transzformáció hiba (RE-035: a legacy két fölös példánya óriás síkként jelent meg).
- **Proxyk:** minden elemhez, amelynek alaprajza a foglalt zóna szélétől 10 m-en belül kezdődik és alja 5 m-nél alacsonyabb, kamera-proxy; az autó által elérhető elemhez ütközési proxy is. A hiány build-hiba. A `boundaryId`-s elemek proxyja a fal **összefüggő** proxyja, amelynek `heightM` értéke a kerítés tetejéig ér. Elemenkénti proxykkal a W08 4.9 korlátja (≤ 30 proxy 9 m-en belül) megbukna: a boxutca négy falvonala mentén, 18 m-en, vonalanként 5 betonelem és 5 kerítéspanel már 40.
- **Futásidő:** a környezet az adatból töltődik be; a `render/environment` alatt geometria-konstruktor nincs (lint-szabály).
- **Csomagok:** a `start` köteg a pálya alapcsomagja az első két környezeti szektorral, ≤ 20 / ≤ 8 MB az autókkal együtt (W04 4.7); a többi szektor külön köteg, a teljes pálya ≤ 120 / ≤ 45 MB (W16 4.4). Ebben a sprintben a rajt előtt minden szektor betöltődik: 120 MB hidegen, 50 Mbit/s-on 19,2 s, ezért a QG-LOAD-02 itt csak előzetes mérés, NOT RUN lehet; kapuja a W16 és a W19.

### 4.6. Rajzolási szerkezet és költségvetés

- **Fürtök:** a példányok térbeli fürtökben, fürtönkénti látótér-vágással; egy fürt átlója a közeli rétegben ≤ 80 m, a középsőben ≤ 200 m (W16 4.7; RE-039).
- **Fürtönként és atlaszonként egy hívás.** Az azonos atlaszú modulok egy kötegben rajzolódnak: többszörös rajzolási hívással, ha a W03 ADR szerinti út támogatja, különben build-időben, fürtönként összevont hálóval. Modulonkénti és anyagonkénti példányosítással a keret nem tartható: 8 látható közeli fürt · 8 modulfajta · 1,5 anyag = 96 hívás egyetlen rétegre. Az árnyék- és az előmenet fürtönként egyetlen, anyagfüggetlen hívás.
- **Összevont távoli geometria build-időben:** környezeti szektoronként a közeli és a középső réteg egyszerűsített, összevont hálója: ≤ 3 hívás, ≤ 8000 háromszög (mobilon ≤ 2 és ≤ 3000), a váltás képernyőtéri hibája ≤ 2 képpont (W16 4.5). A nap és az ég fénye nem süthető bele: ugyanaz a háló szolgálja az éjszakai és a nappali változatot. Ebben a sprintben az `env-export` lépése állítja elő; a W16 `tools/hlod-build` ezt általánosítja. Futásidejű összevonás nincs.
- **Szektor-láthatóság:** build-időben, CPU-n, sugárvetéssel számolt lista arról, melyik környezeti szektorból melyik látszik (városi pályán az épületek takarnak).
  - Minták: a pálya mentén 10 m-enként, keresztben 3 helyen, 1,0 és 3,4 m magasan, teljes körben, −20° és +40° magasság között 1°-os rácson (54 millió sugár), továbbá minden pályakamera helye. A legkülső kamerahelyzet is számít: a W08 emelt követő kamerája 3,35 m magas.
  - A lista kulcsa a **kamera** szektora, nem a játékosé; a saját és a két szomszédos szektor mindig benne van. A lista csak a színmenetet szűri: takart szektor is vethet árnyékot a képbe. A távoli rétegre nem vonatkozik; szabad kameránál a szűrés ki van kapcsolva, mert a mintavétel nem fedi a helyeit.
  - Próba: a körbejárás mintáin a szűrt és a szűretlen kép (időbeli élsimítás és részecskék nélkül) között 0 az eltérő képpont.
- **A teljes képkocka számvetése.** A QG-PERF-02 minden menetet számol, az árnyékot és a W12 előmenetét is. A környezet tehát csak azt kaphatja, amit a többi meghagy; a legszorosabb eset a belső nézet, tükörrel:

| Tétel (rajtrács, 20 autó, 3 autótípus) | D-REF hívás | D-REF háromszög | M-REF hívás | M-REF háromszög |
|---|---|---|---|---|
| Autók, minden menettel és tükörrel (W14 4.3) | 159 | 1,62 millió | 33 | 0,19 millió |
| Ég, részecskék (W13 4.6), utófeldolgozás | 35 | 0,12 millió | 10 | 0,02 millió |
| **Pálya és környezet, minden menettel** | **≤ 150** | **≤ 0,75 millió** | **≤ 100** | **≤ 0,28 millió** |
| Összesen (QG-PERF-02) | 344 ≤ 350 | 2,49 ≤ 2,5 millió | 143 ≤ 150 | 0,49 ≤ 0,5 millió |

- **Keret a pályára és a környezetre (W15-G4):**

| | D-REF | M-REF |
|---|---|---|
| Rajzolási hívás a színmenetben | ≤ 100 | ≤ 80 |
| Rajzolási hívás az árnyék- és az előmenetben | ≤ 50 | ≤ 20 |
| Háromszög, minden menettel | ≤ 0,75 millió | ≤ 0,28 millió |
| Dinamikus fény a képen | az ADR-006 szerinti keret | legfeljebb 4: két csúcsfény és a játékos két fényszórója |
| Környezet-készlet GPU-memóriája (textúra, fénytérképpel) | ≤ 300 MB | ≤ 100 MB |
| Pálya közeli rétege (úttest, rázókő, fal) GPU-memóriája | ≤ 300 MB | ≤ 120 MB |

A memóriasorok a W04 4.6 és a W19 4.6 `high` és `mobile` értékei; ≤ 500 MB környezet csak `ultra` profilon megengedett, amíg a QG-MEM-01 (≤ 1,5 GB) teljesül. Ha az autók vagy az utófeldolgozás mért értéke a számvetésnél nagyobb, a QG-PERF-02 összege az irányadó, és a különbséget a sprintek közt kell rendezni; a kapu küszöbe nem emelhető.

### 4.7. Élő elemek

- **Közönség:** példányosított lapok a lelátókon, seedelt színváltozatokkal és legfeljebb 5 cm-es mozgással a csúcs-árnyalóban, a megjelenítési órából; legfeljebb 2 rajzolási hívás; a sűrűség profilonkénti adat.
- **Rajtlámpa:** a világító lámpák száma minden képkockán megegyezik a kirajzolt pillanatkép `lightsOn` értékével (0–5, W09); a HUD-lámpa (W17) ugyanezt a mezőt olvassa. A valódi fény **egyetlen**, nem sütött dinamikus fény, `lightsOn / 5` erősséggel; M-REF-en csak a világító felület. Lámpánként egy fény öt volna, ami a mobil négyes keretét egymaga túllépi.
- **Jelzőlámpa-panelek:** az időmérő szektor zászló-állapotát mutatják (W09), csak világító felülettel.
- **Mozgó részletek:** zászlók, daruk jelzőfényei, vízfelület a rakpartnál — csúcs-árnyalós mozgások, a megjelenítési órából, együtt ≤ 3 rajzolási hívással. Az új árnyalók a W03 4.10 védett segédfüggvényeit használják (QG-STAB-04).

### 4.8. Pályakamerák és mérőkamerák

- **Pályakamerák** a visszajátszáshoz (W20) a pályaadat `cameras` blokkjában, a W08 validátor-szabályaival.
- **Mérőkamerák** (rögzített, a pályakártya és az arany-képek alapja), ugyanabban a `cameras` blokkban, mindegyik követő és belső nézetben is; változatonként 6 × 2 = 12, összesen 24 kép:

| Jel | Hely |
|---|---|
| MK-1 | rajtrács, a játékos rajthelyéről |
| MK-2 | a kiemelt kanyar (visszafordító) bejárata |
| MK-3 | a kiemelt kanyar kijárata |
| MK-4 | rakparti gyors szakasz |
| MK-5 | az aluljáróban, a kijárat előtt 40 m-rel: a belső tér és a kijárat egy képen |
| MK-6 | boxutca-bejárat |

- **Ismételhető kép:** álló autó, rögzített szimulációs és megjelenítési idő, rögzített seed; az automata expozíció (W11 4.1) és a dinamikus felbontás (W12 4.9) kikapcsolva; a kép 64 képkocka időbeli halmozás után készül. Rögzített megjelenítési óra nélkül a közönség, a zászló, a víz és az eső képenként más, és a QG-VIS-02 0,5%-os küszöbe teljesíthetetlen.

### 4.9. Pályakártya

A pályakártya (`game/docs/track-cards/<pálya>.md`) a pálya elfogadásának dokumentuma; az eszköz (`game/tools/track-card`, `npm run track:card -- <pálya> --profile <profil>`, ez a sprint hozza létre) a futó buildből állítja elő a képeket és a mérési adatokat. `-dirty` buildről nem készül kártya.

**Kötelező tartalom:**

1. Azonosítók: build-azonosító (W01 4.6), commit, pálya, autó, időjárás-forgatókönyv, grafikai profil, felbontás, render-skála, gép (D-REF vagy M-REF), ember vagy automata vezette-e.
2. Képek a hat mérőkamerából mindkét nézetben, éjszakai nedves és nappali kontroll változatban.
3. Egy teljes körös felvétel követő nézetből (60 FPS).
4. Hibakereső nézetek ugyanazokból a kamerákból: csak megvilágítás és texel-sűrűség (W11 4.6), túlrajzolás (W13 4.6), mélységi rétegek színezve (e sprint).
5. Mérések: képkockaidő-eloszlás a körön és a legrosszabb helyeken; rajzolási hívás és háromszög menetenként; memória; aszfalt-fényesség (W15-G3); a legnagyobb összefüggő, mindhárom csatornán ≥ 250-es folt aránya (tájékoztató; a W11 4.4 a mérőjeleneten ≤ 1%-ot kér).
6. **Pontozás a hat tengelyen** (felület, világítás, környezeti identitás, jármű és nézet, mozgási stabilitás, vezethetőség), 0–3: 0 hiányzó, 1 prototípus, 2 vállalható valós játék, 3 elért saját referencia. Minden pont mellett egy bizonyíték és egy konkrét jó vagy hibás részlet.
7. Kizáró okok ellenőrzése: hiányzó vagy hibás shader; nem véges képpont (QG-STAB-04); foltos ütközés; sötét, olvashatatlan kép (QG-STAB-02, W15-G3); valódi márka, pálya vagy épület; rossz indító-konfiguráció; nem a futó buildből készült kép.
8. Eredmény változatonként, ebben a sorrendben eldöntve: **FAIL**, ha van kizáró ok, vagy bármelyik tengely < 2; **HOLD**, ha bármelyik mérés vagy pont hiányzik, vagy csak a kiemelt szakasz kész (előnézet); egyébként **PASS**. A kártya akkor PASS, ha minden előírt változata az.

**Szabály:** a számtani átlag nem írhat felül egy bukást; a pontozást a tulaj végzi, a fejlesztő csak előkészíti. A `night-wet` és a `day-control` változat külön pontot kap.

### 4.10. A kontrollpálya nappali kártyája

Az „Apex Oval" (W05, W11) megkapja a készlet pályaszéli moduljait (korlát, kerítés, lelátó, rajtkapu, boxépület), és saját pályakártyát kap: egységes nappal, egyértelmű rajtrács, tiszta aszfalt. A kártyának egyetlen változata van (`day-control`), mérőkamerái az MK-1, MK-2, MK-3 és MK-6 (8 kép): rakpart és aluljáró itt nincs. A modulok az új `environment.json`-ból jönnek; a `track.json`-ban csak a `cameras` blokk bővül, a vonal, a falak és a kapuk nem, ezért a szimulációs arany-hash-ek és a sebességprofil érvényesek maradnak.

Ez az **alapvonal**: itt indul alapértelmezésben a játék, és ehhez mérhető minden későbbi változás. Az alapértelmezés a hős-pálya PASS kártyája után is ez marad; a cseréje a tulaj külön döntése, külön változtatásban.

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. Az érintett könyvtárak és a tiltások a fejlécből öröklődnek; a bizonyíték helye `game/evidence/W15/<kapu>/`. Környezet nem épülhet futásidőben kódból. Minden elhelyezés átmegy a zóna-validátoron; futásidejű „őr" nem pótolja. A sötét kép nem javítható bloommal vagy több fénnyel, ha a hiba a geometriában vagy az anyagban van — előbb nappal kell megállnia. Pontozni csak a futó buildből lehet.

**T-W15-01 — Pályaterv és pályaadat**
Cél: 4.1. Lépések: nyomvonal-terv (saját); a W05 sémája szerinti adat: középvonal, szélességek, dőlések, falak, kapuk, felületek, rajthelyek, boxutca, `drs` és `drainage` blokk; a W05 validátora; ideális ív; sebességprofil mindhárom osztályra a W09 eszközével; szürke-dobozos próba, mielőtt bármilyen díszlet készül. Elfogadás: `npm run track:validate -- harbor-night` 0 hiba (a W15-G1 pályaadat-része); a 4.1 táblázat minden számszerű sora ellenőrizve; QG-AI-01 (SC-RACE-20x5, SC-RACE-20x20) és W10-G3 (SC-PIT-50) ezen a pályán PASS; a tulaj írásos jóváhagyása a nyomvonalra (a W15-G5 első fele).

**T-W15-02 — Készlet I.: pályaszél és jelzések**
Cél: 4.4 első két csoportja. Lépések: Blender-források; három LOD; megosztott atlasz; alaprajz, alsó él, magasság a leíróban; ütközési és kamera-proxyk; licenc-bejegyzés; a „nem doboz" szabály a validátorban. Elfogadás: 0 hiba a W04 asset-validátorán (`npm run assets:build`), a W11-G4 anyag-ellenőrzésén és a W11-G5 texel-mérésén; egy szándékosan doboz alakú közeli modult a validátor elutasít.

**T-W15-03 — Készlet II.: épületek, kikötő, közönség, reklám**
Cél: 4.4 többi csoportja. Lépések: homlokzat-stílusok és változatok; világító ablakmintázat; daru, hajók; lelátó és közönség-lapok; fiktív márkás táblák. Elfogadás: mint a T-W15-02; QG-LEGAL-01: 0 valódi márka, minden modulhoz licenc-bejegyzés; a márkanevek tulajdonosi védjegy-ellenőrzése (a W15-G5 második fele); a készlet textúrái együtt ≤ 300 / ≤ 100 MB.

**T-W15-04 — Exportáló eszköz és elhelyezés-validáció**
Cél: 4.5. Lépések: `tools/env-export` két lépése; tengelyváltás próbaponttal; szabály-alapú pályaszéli elhelyezés a fal-vonalak mentén; az `environment.json` sémájának bővítése a W05 alapján; a zóna-validátor bekötése a buildbe teljes lenyomattal; proxy-, irány- és példányszám-ellenőrzés; a modullal fedett W05-falak kihagyása a `track:build`-ből. Elfogadás: W15-G1; mind a nyolc hibás minta (7. fejezet) megállítja a buildet, a várt szabálynévvel.

**T-W15-05 — A pálya berendezése rétegenként**
Cél: 4.2. Lépések: közeli réteg a teljes kör mentén (nincs üres kanyar); középső réteg; távoli sziluett; a négy jellegzetes hely kidolgozása. Elfogadás: W15-G2; a nappali kontrollon minden, talajra állított elem alsó éle ±2 cm-re van az alatta lévő felülettől (0 lebegő vagy elsüllyedt elem, a validátor méri).

**T-W15-06 — Éjszakai világítás**
Előfeltétel: a W11-G6 PASS (eldöntött ADR-006). Cél: 4.3. Lépések: kulcsfények elhelyezése adatként; az aluljáró lámpasorai; hangsúlyfények; az ADR-006 szerint fénytérkép-sütés példányonkénti téglalappal, vagy fürtözés; szondák mindkét változatra; mérő-szkript a 420 állomásra. Elfogadás: W15-G3; fénytérképes úton továbbá: két azonos modul egy lámpa alatt és két lámpa között eltérő fényességű a „csak megvilágítás" nézetben (a téglalap próbája), és nappal 0 éjszakai fénytérkép van betöltve.

**T-W15-07 — Nedves változat**
Cél: 4.3 nedves pontja. Lépések: a `drainage` blokk (mélypontok, egyenetlenség, az aluljáró fedett szakasza); a cellaadat és a fedettség-térkép újraépítése (`npm run track:build -- harbor-night`); a tócsa-kapacitás hangolása `rain_medium` mellett — a W13-G7 sávja erre az intenzitásra szól, gyenge esőre (`damp`) nem; a fedett szakasz és az aluljáró-modul egyezésének ellenőrzése. Elfogadás: a W13-G6 (fedett szakasz) és a W13-G7 (tükröző arány 10–45%) ezen a pályán PASS; SC-FRONT ezen a pályán: 0 beragadt, 0 visszahelyezett autó, minden autó kereket vált.

**T-W15-08 — Rajzolási szerkezet**
Cél: 4.6. Lépések: fürtök a méretkorláttal; atlaszonkénti kötegek; anyagfüggetlen árnyék- és előmenet-hálók; build-idejű összevont távoli geometria; szektor-láthatóság előszámítása és be/ki képpróbája; menetenkénti hívás- és háromszög-bontás a `stats.json`-ban. Elfogadás: W15-G4; a láthatóság be/ki képpárjain 0 eltérő képpont.

**T-W15-09 — Élő elemek**
Cél: 4.7. Lépések: közönség; rajtlámpa és jelzőpanelek bekötése a versenybíróhoz; mozgó részletek. Elfogadás: a rajtprocedúra minden képkockáján a világító lámpák száma = a pillanatkép `lightsOn` értéke (0 eltérés); a közönség ≤ 2 hívás; a mozgó részletek ≤ 3 hívás; M-REF-en a rajtkapu 0 dinamikus fényt használ.

**T-W15-10 — Kamerák és a pályakártya eszköze**
Cél: 4.8 és 4.9. Lépések: pályakamerák és mérőkamerák adatként; ismételhető képkészítés; `tools/track-card`: képek, hibakereső nézetek, mérések, sablon kitöltése a futó buildből. Elfogadás: `npm run track:card -- harbor-night --profile D-REF` egy paranccsal előállítja a kártyát; a build-azonosító a képeken és a kártyán egyezik; a 24 arany-kép a tulaj jóváhagyásával rögzítve, és egy második futás ellenük QG-VIS-02 PASS; a W05 pályakamera-szabálya (hely, 0,35 m, rálátás) 0 hiba.

**T-W15-11 — Körbejárás, invariáns, teljesítmény, memória**
Cél: a kapuk bizonyítékai. Lépések: körbejárás mind a négy kameramódban, mindhárom autóval, mindkét változatban (24 kör); a képpont-őr mind az öt profilon; kamera-fuzz ezen a pályán; a legrosszabb helyek mérése; húszperces futam. Elfogadás: QG-STAB-02, QG-STAB-03, QG-STAB-04, QG-PERF-01, QG-PERF-02, QG-MEM-01.

**T-W15-12 — A kontrollpálya kártyája és az elfogadás előkészítése**
Cél: 4.10 és a tulaj pontozása. Lépések: az ovál pályaszéli moduljai az `environment.json`-ban; a `cameras` blokk bővítése; kártya; a két pálya kártyáinak átadása a tulajnak pontozásra, rövid útmutatóval. Elfogadás: W15-G6, W15-G7; QG-VIS-01 a tulaj döntésével.

## 6. Kódminőségi elvárások

- A `render/environment` általános betöltő és rajzoló: nincs benne pálya-specifikus ág vagy név. A pálya teljes egészében adat (`game/data/tracks/<pálya>/`).
- Réteghatár (W01 4.5): a `render/environment` a `sim`-ből csak típust importál; a rajtlámpa és a zászlók állapotát a kompozíciós gyökértől kapott pillanatképből olvassa, vissza nem ír.
- Az azonosítók (pálya, modul, változat, időjárás) validált szövegek, nem zárt felsorolások: új elem kódmódosítás nélkül vehető fel.
- Az exportáló és a kártya-eszköz determinisztikus: azonos forrásból azonos kimenet (hash-sel ellenőrizve).
- A fények, szondák, kamerák, elhelyezések sémával validált adatok, mértékegységgel a mezőnévben (`…M`, `…Deg`).
- A környezet erőforrásai egy pálya-hatókörhöz tartoznak (W02), és pályaváltáskor maradéktalanul felszabadulnak.
- A forrásfájlok (Blender) verziózottak; a kiadott GLB és a fénytérkép mindig újragenerálható.

## 7. Tesztterv

**1. Statikus:** típus, lint; pálya-, környezet-, fény- és kamera-sémák; réteghatár; licenc- és tiltott-szó ellenőrzés.

**2. Egységtesztek**
- Exportáló, 2. lépés: rögzített nyers példánylistából várt `environment.json` (hash-egyezés); próbapont: Blender (10, 20, 3) → játék (10, 3, −20); +90°-os forgatás előjele változatlan.
- Fal menti szabály: `L` = 22 m, `e` = 4 m → 6 elem, nyújtás 0,917; `L` = 21,9 m → 5 elem, 1,095; 20 m-es sugarú ív → 2 m-es elemek.
- Zóna-validáció, nyolc hibás minta, mindegyik a várt szabálynévvel bukik: (1) forgatott téglalap az úttestre lógó sarokkal (a legacy gyökérokának esete); (2) elem a pálya egy távoli, visszakanyarodó szakaszán; (3) hiányzó kamera-proxy; (4) rajtkapu 5,9 m szabad magassággal; (5) megfordított tábla; (6) féktávtábla `boundaryId` nélkül a biztonsági sávban; (7) nulla léptékű példány; (8) az elhelyezésnél kettővel több példány. Ellenpróba: egy hibátlan minta, 0 hiba.
- Doboz-szabály: hat normálirányú modul elutasítva, letört élű átmegy.
- Szektor-láthatóság: szintetikus elrendezésen a várt lista; minden szektor látja önmagát és a két szomszédját.
- Fürt-vágás: a látótéren kívüli fürt nem rajzolódik; a méretkorlátot túllépő fürt build-hiba.
- Kártya-eszköz: a sablon minden kötelező mezője kitöltve; az eredmény-szabály igazságtáblája: kizáró ok hiányzó méréssel együtt is FAIL, hiányzó mérés vagy pont HOLD, egy 1-es tengely FAIL.

**3. Determinisztikus szcenáriók** (Node): SC-RACE-20x5, SC-RACE-20x20, SC-PIT-50, SC-FRONT ezen a pályán — 0 beragadt autó, 0 visszahelyezés, minden kör érvényes, 0 holtpont.

**4. Integráció:** pálya betöltése és ürítése tízszer; tíz váltás a kontrollpálya és a hős-pálya között: a geometria-, textúra- és figyelőszám a 2. és a 10. ciklus után azonos (CI; a heap-növekmény ≤ 5 MB D-REF-en).

**5. Böngészős füstteszt (CI, funkcionális):** a pálya betöltődik és megjelenik mindkét változatban; a rajtlámpa minden képkockán a pillanatkép értékét mutatja; konzolhiba 0.

**6. Képernyős és teljesítményteszt (D-REF, M-REF — a tulaj gépén).** Szcenáriók, a `--track` kapcsolóval más pályára is futtathatók (W16):

| Szcenárió | Tartalom | Kapu |
|---|---|---|
| SC-TRACK-LAP | teljes kör, az AI vezeti a játékos autóját; 4 kameramód × 3 autó × 2 változat, minden 10. képkocka mintavételezve | QG-STAB-02, -03, -04 |
| SC-TRACK-WORST | `night-city`, `rain_heavy`, 20 autó; a lámpák kialvásától az első kör végéig + 5 s; memóriához 20 perc (kb. 13 kör) | QG-PERF-01, QG-PERF-02, QG-MEM-01 |
| SC-TRACK-LINE | 420 szondaállomás az ideális íven (4.3), `night-wet` | W15-G3 |
| SC-TRACK-MK | a hat mérőkamera, két nézet, két változat, a 4.8 ismételhető beállításával; arany-kép 1280×720-on, kártyakép 1920×1080-on | QG-VIS-02, W15-G4 |
| SC-TRACK-SCAN | 84 állomás 50 m-enként, színes rétegnézettel is | W15-G2 |

- Külön jelentett legrosszabb helyek az SC-TRACK-WORST-on: a rajt első 15 másodperce; a visszafordító sok fénnyel; az aluljáró kijárata (expozíció-váltás).

**7. Kézi próba (a tulaj):** három kör billentyűvel és kontrollerrel éjszaka esőben és nappal; a pályakártya pontozása a hat tengelyen; összevetés a célképekkel; a „következő kanyar üres-e" bejárás lassan, szabad kamerával (`Paused` állapotból, W08 4.8).

## 8. QA-kapuk

**Belépési kapuk:** W05, W08 és W11–W14 kilépési kapui. A W14-ből az induláshoz elég a GT3 hős-autó PASS-a, a T-W15-11-hez és a kilépéshez mindhárom autó kell. A T-W15-06 csak a W11-G6 (ADR-006) PASS-a után indul.

**Kilépési kapuk** (a parancs eleje mindenhol `cd game && npm run gate --`, a vége `--sprint W15 --track harbor-night`, ahol más nincs megadva):

| Kapu | Mérőszám | Küszöb | Mérés | Bizonyíték |
|---|---|---|---|---|
| QG-VIS-01 | pályakártya: hat tengely, két változat | változatonként és tengelyenként ≥ 2, kizáró ok nélkül | `npm run track:card -- harbor-night --profile D-REF`, a tulaj pontoz a futó buildből, majd `QG-VIS-01 --profile D-REF` | `game/docs/track-cards/harbor-night.md`, `game/evidence/W15/QG-VIS-01/` |
| QG-VIS-02 | arany-képek a hat mérőkamerából, két nézetben, két változatban (24 kép) | képenként eltérő pixel ≤ 0,5%; szerkezeti hasonlóság ≥ 0,98 | `QG-VIS-02 --scenario SC-TRACK-MK --profile D-REF` | `game/evidence/W15/QG-VIS-02/` |
| QG-PERF-01 | képkockaidő teljes körön és külön az első 15 s-on, 20 autóval, `rain_heavy` éjszaka | D-REF: p50 ≤ 12, p95 ≤ 16,7, p99 ≤ 25 ms; M-REF és D-MIN: p50 ≤ 28, p95 ≤ 33,3, p99 ≤ 50 ms | `QG-PERF-01 --scenario SC-TRACK-WORST --profile D-REF`, majd `M-REF`; a `D-MIN` itt előzetes mérés, NOT RUN lehet (kapuja a W19) | `game/evidence/W15/QG-PERF-01/<profil>/` |
| QG-PERF-02 | rajzolási terhelés a legrosszabb képkockán, minden menettel | D-REF ≤ 350 hívás, ≤ 2,5 M háromszög; M-REF ≤ 150 hívás, ≤ 0,5 M | `QG-PERF-02 --scenario SC-TRACK-WORST --profile D-REF`, majd `M-REF` | `game/evidence/W15/QG-PERF-02/<profil>/` |
| QG-STAB-02 | közel fekete és jelzőszínű képpontok a körbejárás minden 10. képkockáján, a középső mezőben (belső nézetben a szélvédő-maszkon belül) | képkockánként ≤ 2%, **nappal és éjszaka**; 10% fölött egyetlen képkocka is P0 hiba; jelzőszín 0; éjszaka emellett a W15-G3 is PASS | `QG-STAB-02 --scenario SC-TRACK-LAP --car <autó> --profile CI`, záráskor `D-REF` | `game/evidence/W15/QG-STAB-02/<változat>/` |
| QG-STAB-03 | kamera-invariáns ezen a pályán: Fuzz-P, Fuzz-T és körbejárás | ≥ 0,30 m minden külső ütközőtől, ≥ 0,15 m a saját belső tértől, minden képkockán és kameramódban; 0 sértés | `QG-STAB-03 --car <autó>` | `game/evidence/W15/QG-STAB-03/` |
| QG-STAB-04 | nem véges képpont a HDR jelenetpufferben, az utófeldolgozás előtt: a QG-STAB-02 mintáin mind az öt profilon, és mindhárom autóval nyolc irányból a pálya fényei között | 0; a W12 bloom-védelmi számlálója is 0 | `QG-STAB-04 --scenario SC-TRACK-LAP --car <autó> --profile CI`, záráskor `D-REF` | `game/evidence/W15/QG-STAB-04/<profil>/` |
| QG-MEM-01 | memória 20 perc futam után, kényszerített szemétgyűjtéssel | heap ≤ 500 MB (asztali) / ≤ 250 MB (mobil); könyvelt GPU ≤ 1,5 GB / ≤ 0,5 GB | `QG-MEM-01 --scenario SC-TRACK-WORST --profile D-REF`, majd `M-REF` | `game/evidence/W15/QG-MEM-01/<profil>/` |
| QG-AI-01 | SC-RACE-20x5 és SC-RACE-20x20 ezen a pályán | 0 beragadt autó, 0 teleport, minden kör érvényes, azonos fizika | `QG-AI-01 --scenario SC-RACE-20x5`, majd `SC-RACE-20x20` | `game/evidence/W15/QG-AI-01/<szcenárió>/` |
| W15-G1 | elhelyezés- és pályaadat-validáció | 0 séma- és zóna-sértés teljes lenyomattal; 0 hiányzó proxy, ≤ 30 proxy 9 m-en belül; 0 megfordított tábla; 0 futásidőben épített geometria (lint, és a jelenet minden geometriájának van manifest-azonosítója); mind a nyolc hibás minta bukik | `W15-G1` (benne `npm run track:validate -- harbor-night` és `-- apex-oval`) | `game/evidence/W15/W15-G1/` |
| W15-G2 | teljes körös lefedettség, 84 állomás 50 m-enként | mindkét oldalon a közeli réteg hézaga ≤ 10 m a bejelentett nyílásokon kívül; 50 m-es szakaszonként és oldalanként ≥ 3 közeli modulfajta; minden képen mindhárom réteg ≥ 1–1% képpont (a távoli az égbolttal; az aluljáróban csak a közeli) | `W15-G2 --scenario SC-TRACK-SCAN` | `game/evidence/W15/W15-G2/` (tábla, képsor) |
| W15-G3 | olvasható aszfalt éjszaka, 420 állomáson | megjelenített fényesség (4.3 szerint) minden állomáson ≥ 25; a megvilágított állomásokon 60–110 | `W15-G3 --scenario SC-TRACK-LINE --profile D-REF` | `game/evidence/W15/W15-G3/` (tábla, a tíz legsötétebb kép) |
| W15-G4 | a pálya és a környezet kerete | a 4.6 kerettáblájának minden sora teljesül minden mérőkameránál és az SC-TRACK-WORST legrosszabb képkockáján | `W15-G4 --scenario SC-TRACK-MK --profile D-REF`, majd `M-REF` | `game/evidence/W15/W15-G4/<profil>/` |
| W15-G5 | jogtisztaság | tiltott-szó találat 0; licenc-bejegyzés minden modulhoz; a fiktív nyomvonalat és a márkákat a tulaj írásban jóváhagyta | `QG-LEGAL-01`, majd `W15-G5` (a tulaj `owner.json`-ja, W01 4.8) | `game/evidence/W15/W15-G5/` |
| W15-G6 | a kontrollpálya kártyája | a nappali kártya PASS (tengelyenként ≥ 2, kizáró ok nélkül) | `npm run track:card -- apex-oval --profile D-REF`, a tulaj pontoz, majd `W15-G6 --track apex-oval --profile D-REF` | `game/docs/track-cards/apex-oval.md`, `game/evidence/W15/W15-G6/` |
| W15-G7 | alapértelmezett indítás | friss profillal a játék az `apex-oval` pályán indul; a feloldott konfiguráció (`config.resolved.json`, W02) és a kártyán rögzített konfiguráció eltérő mezőinek száma 0, a 4.8 ismételhetőségi kapcsolóin (idő, seed, automata expozíció, dinamikus felbontás) kívül | `W15-G7 --track apex-oval` (füstteszt) | `game/evidence/W15/W15-G7/` |

A QG-VIS, a QG-PERF, a QG-MEM, a W15-G3, a W15-G4 és a W15-G6 csak a tulaj valódi GPU-ján adható ki; a QG-STAB-02 és -04 CI-ben is fut, ott a FAIL érvényes, a végleges PASS a D-REF ismétlésé. Bizonyíték nélkül a státusz **NOT RUN**, a sprint **HOLD**. Az ezen a pályán megismételt korábbi kapuk (`W10-G3`, `W13-G6`, `W13-G7`) ugyanezzel a végződéssel futnak, bizonyítékuk `game/evidence/W15/<kapu>/`.

## 9. Nulla-regresszió ellenőrzőlista

Záráskor minden korábban PASS kapu újrafut a jelölt builden: `npm run gate -- all` (QG-REG-01). Tételesen:

- [ ] W01: QG-CODE-01, QG-BUILD-01, QG-STAB-01, W01-G1…G5 · W02: QG-SIM-01, QG-SIM-02, QG-CODE-02, QG-CODE-03, W02-G1…G4
- [ ] W03: QG-STAB-01, QG-STAB-02, QG-STAB-04, QG-PERF-01, W03-G1…G6 · W04: QG-LOAD-02 (asset-rész), QG-LEGAL-01, QG-MEM-02, W04-G1…G5
- [ ] W05: QG-CODE-02, QG-RACE-01 (infrastruktúra), QG-STAB-02, W05-G1…G6 · W06: QG-SIM-01, QG-HAND-01…03, QG-CODE-02, W06-G1…G6
- [ ] W07: QG-HAND-01, QG-HAND-04, W07-G1…G6 · W08: QG-STAB-02, QG-STAB-03, W08-G1…G5
- [ ] W09: QG-AI-01, QG-RACE-01, QG-SIM-01, QG-CODE-02, W09-G1…G5 · W10: QG-AI-01, QG-SIM-01, QG-CODE-02, W10-G1…G6
- [ ] W11: QG-VIS-02, QG-PERF-01, QG-STAB-02, QG-STAB-04, QG-LEGAL-01, QG-MEM-02, W11-G1…G6 · W12: QG-PERF-01, QG-STAB-02, QG-STAB-04, QG-VIS-02, W12-G1…G6
- [ ] W13: QG-PERF-01, QG-HAND-02 (nedves), QG-SIM-01, QG-STAB-02, QG-STAB-04, W13-G1…G7 · W14: QG-VIS-01 (jármű és nézet), QG-PERF-02, QG-LEGAL-01, QG-STAB-02, -03, -04, QG-MEM-02, W14-G1…G7

Ebben a sprintben külön figyelendő:

- [ ] A szimulációs arany-hash-ek a kontrollpályákon változatlanok: az `apex-oval/track.json`-ban csak a `cameras` blokk változott (a fájl többi blokkjának diffje üres); a sebességprofilok hash-ellenőrzése (W09 4.3) átmegy.
- [ ] A kontrollpálya korábbi arany-képei **szándékosan változnak** (új pályaszéli modulok): az új arany-képek külön PR-ban, előtte/utána képpel. Az `apex-test` arany-képei nem változhatnak.
- [ ] A W08-G1 öt helyzete a hős-pálya szűk helyein (boxutca, aluljáró, visszafordító) megismételve PASS.
- [ ] A W13 legrosszabb esete a hős-pályán újramérve; W13-G6 és W13-G7 `--track harbor-night` mellett is PASS.
- [ ] A QG-MEM-02 a két pálya közti tíz váltásra PASS (számlálók CI-ben, heap D-REF-en).
- [ ] A QG-LEGAL-01 az új modulokkal, textúrákkal és márkákkal PASS.
- [ ] A `selftest:gates` bővült: geometria-konstruktor a `render/environment` alatt; pályanév a megjelenítő kódban; valódi pálya- vagy márkanév; `sim`-érték importja a `render/environment`-ben; a 7. fejezet nyolc hibás elhelyezése.
- [ ] A legacy befagyasztott útvonalai a `699b8be` óta változatlanok (W01-G3).

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| A készlet elkészítése sok művészi munkaóra | a sprint elhúzódik | a készlet két hullámban (pályaszél előbb); megbízásos vagy vásárolt modulok a W14 beszerzési szabályai szerint; a kész nappali kontroll önállóan is átadható, de a sprint addig HOLD, és a W16 nem indul |
| A célminőség a böngészőben nem érhető el a kereten belül | az alapcél kérdőjeleződik meg | ez a sprint éppen ennek a próbája: ha a D-REF kapuk a 2-es pontszint mellett nem teljesülnek, **ADR-rel újra kell tárgyalni** a célt (alacsonyabb felbontás, kevesebb fény) — a tulaj döntése, nem csendes engedmény |
| Az éjszaka elfedi a hiányokat | hamis PASS | kötelező nappali kontroll; hibakereső nézetek a kártyán |
| A fénytérkép-sütés lassú és törékeny | lassú iteráció | automatizált sütő-szkript; a világítás adat; alacsony felbontású előnézet |
| A szektor-láthatóság hibás | felbukkanó épületek | a két szomszédos szektor mindig látszik; be/ki képpróba 0 eltérő képponttal (T-W15-08); hibánál a szűrés adatból kikapcsolható |
| A fiktív pálya túl hasonlít egy valódira | jogi vagy arculati kifogás | saját nyomvonal; a tulaj jóváhagyása (W15-G5) már a T-W15-01 végén, a díszletek előtt |
| Az autók vagy az utófeldolgozás a 4.6 számvetésénél többet visznek (W12 előmenet, W14 LOD-ok) | a környezet kerete elfogy | a menetenkénti bontás a T-W15-08 első lépése; eltérésnél a W12, W14, W15 kereteinek közös rendezése, a QG-PERF-02 küszöbe marad |
| Az ADR-006 nem dől el (W11-G6 HOLD) | az éjszakai világítás nem készülhet el | a T-W15-01…05 és a nappali kontroll addig is halad; a sprint HOLD |

**Visszaállás** (a kontrollpálya közben végig elérhető, és ez az alapértelmezett indítás):

1. Hibás hős-pálya-változat: a `track.json`, az `environment.json`, a sebességprofilok és az `assets.lock.json` a legutóbbi PASS állapotú commitról; `npm run assets:pull`, `npm run build`.
2. Ha nincs jó korábbi változat: a `game/assets-src/track-piece/harbor-night/asset.json` `devOnly: true` jelölést kap; `npm run assets:build`, `npm run build` — a pálya kimarad az éles csomagból és a pályalistából (W04 4.7). Amíg a kártya nem PASS, a fő ágon is ez a jelölés él; a jelölt ágon már `false`, hogy a kártya ugyanazt a csomagot mérje, amely kikerül.
3. A kontrollpálya új moduljainak hibája: az `apex-oval/environment.json` és a hozzá tartozó arany-képek előző változata egy visszavonó PR-ban.
4. Utána: `npm run gate -- all --sprint W05`, `W04-G4`, `W15-G7`, és a QG-VIS-02 a kontrollpályán.

## 11. Leadandók és Definition of Done

**Leadandók:** a hős-pálya pályaadata és három sebességprofilja; a moduláris készlet forrásokkal, leírókkal és licencekkel; mindkét pálya `environment.json`-ja, sémája és az exportáló eszköz; fény-, szonda- és kamera-adatok; fénytérkép (ha az ADR-006 szerint kell); összevont távoli geometria és szektor-láthatósági adat; `tools/track-card` és a sablon; az SC-TRACK-* szcenáriók; két kitöltött pályakártya; arany-képek; mérési jelentések; `game/evidence/W15/`.

**Átadott felületek:** a készlet, az `env-export`, a `track-card`, a fürt- és láthatósági szabály, a környezeti szektorok és kötegek (W16); a rajtlámpa ugyanazon `lightsOn` mezője (W17); közönség- és rakpart-helyek hanghorgonynak (W18); `harbor-night` mint mérőpálya, az SC-TRACK-WORST (W19); az MK-1…MK-6 állások és a pályakamerák (W20); a pályaadat az UE-sávnak (U03, U05).

**Kész, ha:**

- [ ] a T-W15-01…12 lezárva, bizonyítékkal;
- [ ] QG-STAB-03, QG-AI-01, W15-G1, W15-G2, W15-G7 **PASS** automatizáltan; W10-G3, W13-G6 ezen a pályán PASS;
- [ ] QG-VIS-01, QG-VIS-02, QG-PERF-01, QG-PERF-02, QG-STAB-02, QG-STAB-04, QG-MEM-01, W13-G7, W15-G3, W15-G4, W15-G5, W15-G6 PASS a tulaj D-REF/M-REF mérésével, pontozásával, illetve jóváhagyásával, vagy dokumentáltan NOT RUN és a sprint HOLD;
- [ ] a 9. fejezet listája kipipálva, az `npm run gate -- all` összesítője csatolva;
- [ ] a `plans/README.md` állapottáblája frissítve.

A W16 csak a hős-pálya PASS kártyája után indul.

## 12. Függelék

### 12.1. Típusvázlatok

```ts
interface EnvModule {                     // az env-kit leíróból (W04 4.3)
  readonly id: string;
  readonly footprint: readonly { readonly x: number; readonly z: number }[];  // helyi alaprajz, m
  readonly baseYM: number; readonly heightM: number;
  readonly collisionProxyId?: string; readonly cameraProxyId?: string;
}

interface EnvPlacement {
  readonly id: string;                    // stabil; a validátor ezzel nevezi meg a hibát
  readonly moduleId: string;
  readonly position: Vec3; readonly rotationYDeg: number;
  readonly scale: number;                 // 0,8–1,25, hogy a texel-sűrűség a sávban maradjon
  readonly stretchX: number;              // fal menti elemnél 0,9–1,1, egyébként 1
  readonly variant: number;
  readonly layer: 'near' | 'mid' | 'far';
  readonly envSector: number;             // környezeti szektor (0…7), nem időmérő szektor
  readonly boundaryId?: string;           // falhoz kötött elem (W05 4.6)
  readonly overTrack?: boolean;
  readonly lightmapRect?: readonly [number, number, number, number];  // eltolás, méret az atlaszban
}

interface TrackEnvironment {
  readonly schemaVersion: number; readonly trackId: string;
  readonly envSectors: readonly { readonly sStartM: number; readonly sEndM: number }[];
  readonly placements: readonly EnvPlacement[];
  readonly lights: readonly TrackLight[];              // W11 4.4: kandela, teljes kúpszög
  readonly probes: readonly (ReflectionProbe & { readonly presetId: string })[];   // W11 12.1; változatonként külön készlet
  readonly sectorVisibility: readonly (readonly number[])[];   // a kamera szektora → látható szektorok
  readonly hlod: readonly { envSector: number; assetId: string }[];
}

interface MeasureCamera {
  readonly id: string;                    // MK-1…MK-6
  readonly sM: number; readonly lateralM: number;      // balra pozitív (W05)
  readonly views: readonly ('chase' | 'cockpit')[];
}

type Score = 0 | 1 | 2 | 3 | null;        // null: a tulaj még nem pontozta → HOLD

interface TrackCardResult {
  readonly buildId: string; readonly trackId: string;
  readonly variantId: string;             // pl. night-wet, day-control
  readonly scores: Record<'surface' | 'lighting' | 'identity' | 'vehicleView' | 'motion' | 'handling', Score>;
  readonly blockers: readonly string[]; readonly missing: readonly string[];
  readonly verdict: 'PASS' | 'HOLD' | 'FAIL';          // sorrend: FAIL, HOLD, PASS (4.9)
}
```

### 12.2. A pályakártya pontozási segédlete

| Tengely | 1 — prototípus | 2 — vállalható valós játék | 3 — elért saját referencia |
|---|---|---|---|
| Felület | csempézés látszik; egynemű aszfalt | mikro- és makroszerkezet, festés, gumicsík; nedvesen eltérő érdesség | közelről is fotószerű; a nedves foltok a geometriát követik |
| Világítás | lapos vagy kiégő; úszó árnyék | olvasható kulcsfény, stabil árnyék, az út sehol nem fekete | a célképek fény–árnyék ritmusa |
| Környezeti identitás | dobozok, üres kanyarok | három réteg végig jelen; 2–3 jellegzetes, felismerhető hely | azonnal felismerhető, saját arculat |
| Jármű és nézet | szögletes, hiányos belső | W14 szerinti autó, szabad kilátás, élő műszerfal | a célképek autó-részletessége |
| Mozgási stabilitás | villódzás, felbukkanás, akadás | nincs zavaró villódzás, a költségvetés teljesül | 60 FPS-en hibátlan |
| Vezethetőség | a látvány zavarja a vezetést | féktáv és ív olvasható; a W07 próbái teljesülnek | a pálya „tanítja" az ívet |

### 12.3. A legacy megfelelői

| Legacy megoldás | Új megoldás |
|---|---|
| 31 pálya futásidejű, kódból épített környezettel | egy hős-pálya adatból és modellezett készletből |
| doboz-geometria a pálya mellett | modellezett modulok LOD-okkal; a közeli rétegben doboz tilos |
| középpont-alapú elhelyezés, futásidejű kitoló és eldobó őr | teljes lenyomatos zóna-validáció build-időben |
| önpontozás 640×360-as szoftveres képen, jelenetenként | pályakártya a futó buildből, a tulaj pontozásával, teljes körre |
| valódi pályák nevei és vonalai | fiktív nyomvonal és márkák |
| egymásra rétegzett „polished" építők | egy általános betöltő, a pálya teljes egészében adat |

### 12.4. Ellenőrző számpéldák

Az egységtesztek várt értékei. A fényszámítás: négyzetes törvény, egyenletes erősségű kúp, a kúp szélső 20%-án kifutva; váltott oldali oszlopok az úttest szélétől 3,6 m-re; tónusgörbe és háttérfény nélkül, nedves aszfalton (fénysűrűség 0,08 · 0,65 = 0,052), a W11 200 luxos viszonyítási megvilágításával.

| Mennyiség | Számítás | Érték |
|---|---|---|
| a 60–110-es sRGB-sáv fényaránya | 0,1559 / 0,0452 | 3,45 |
| csúcs / a célponttól 10 m-en belüli minimum, 12 m-es út, 130°-os kúp | 8 / 10 / 12 / 14 m-es oszlop | 6,9 / 4,9 / 3,7 / 3,0 |
| ugyanez 15 m-es úton | 14 / 16 m-es oszlop | 3,9 / 3,2 |
| 14 m-es oszlop, 50 m-es köz, 129 000 cd, 105-ös csúcsértékre állítva | legsötétebb pont / megvilágított zóna | 38 / 61 sRGB |
| 10 m-es oszlop, 50 m-es köz, ugyanígy | legsötétebb pont | 9 sRGB: a W15-G3 bukik |
| W15-G3 mérősáv a horizont alatt | arctg(1,2 / 18) … arctg(1,2 / 12) | 3,8° … 5,7° |
| oszlopok száma | 4200 / 50 … 4200 / 35 | 84 … 120 |
| D-REF hívások összege, belső nézet | 159 + 35 + 150 | 344 |
| D-REF háromszögek összege | 1,62 + 0,12 + 0,75 millió | 2,49 millió |
| M-REF hívások / háromszögek összege | 33 + 10 + 100 / 0,19 + 0,02 + 0,28 millió | 143 / 0,49 millió |
| részecskék, D-REF | 60 000 lap · 2 háromszög | 0,12 millió |
| fénytérkép, közeli réteg | 131 000 m² · 16 texel/m² · 4/3 · 1 bájt | 2,8 MB |
| láthatósági sugarak | 420 · 3 · 2 · 360 · 60 | 54,4 millió |
| húreltérés, 4 m-es elem 30 m-es sugáron | 4² / (8 · 30) | 6,7 cm |
| legnagyobb emelkedőhöz tartozó hossz | 18 / 0,08 | 225 m |
