# W15 — Hős-pálya látványlabor: egy pálya teljes célminőségben

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | Web |
| Előfeltétel | W05 (pályaadat, zóna-validátor), W11–W13 (világítás, utófeldolgozás, időjárás), W14 (hős-autók), W08 (kamera-invariáns) |
| Érintett könyvtárak | `game/assets-src/env-kit/**`, `game/assets-src/tracks/harbor-night/**`, `game/data/tracks/harbor-night/**`, `game/data/tracks/apex-oval/**`, `game/tools/env-export/**`, `game/tools/track-card/**`, `game/src/render/environment/**`, `game/tests/**`, `docs/track-cards/**` |
| Tiltott területek | a legacy; futásidőben, kódból épített környezet; valódi pálya nyomvonala, neve, épülete, márkája; doboz-geometria a közeli rétegben |
| Kapcsolódó hibák | DEF-002, DEF-007, DEF-023, DEF-037, DEF-039 |
| Kapcsolódó kapuk | QG-VIS-01, QG-VIS-02, QG-PERF-01, QG-PERF-02, QG-STAB-02, QG-STAB-03, QG-MEM-01; sprintkapuk: W15-G1…G7 |
| Átvett elemek | a legacy zóna-ellenőrzésének tanulsága (teljes alaprajz, nem középpont); a pályánkénti arculat gondolata; a kézikönyv pályakártya-módszere |
| Közös szabályok | `plans/KOZOS_ALAP.md`, `plans/SPRINT_TERKEP.md` W15 szakasza; a kézikönyv 9. és 11. fejezete |

## 1. Cél és eredmény

**Cél:** **egyetlen** pálya elkészítése teljes célminőségben — bizonyítva, hogy a tulaj célképeinek szintje a böngészőben, a költségvetésen belül elérhető. Ez a sprint a látvány „igazság pillanata": amíg itt nincs elfogadott pályakártya, további pálya nem készül.

**Mérhető eredmények:**

1. A hős-pálya éjszakai nedves és nappali kontroll változata a hat tengely mindegyikén legalább 2-es pontot kap, kizáró ok nélkül — a **futó buildből** készült képek és felvétel alapján (QG-VIS-01).
2. Teljes körös körbejárás minden kameramódban, mindhárom hős-autóval: a fekete-kép detektor és a kamera-invariáns zöld (QG-STAB-02, QG-STAB-03).
3. A legrosszabb eset (rajt teljes mezőnnyel; nedves éjszakai kanyar sok fénnyel) a képkockaidő- és rajzolási költségvetésen belül marad D-REF és M-REF gépen (QG-PERF-01, QG-PERF-02).
4. A környezet elhelyezése adat; a zóna-validátor nulla sértést talál; egyetlen elem sem épül futásidőben kódból.
5. Húszperces futam után a memória a korláton belül van (QG-MEM-01).
6. A kontrollpálya („Apex Oval") nappali változata saját pályakártyát kap alapvonalként.

**Nem cél:** további pályák (W16); szektoronkénti folyamatos betöltés (W16 — itt a pálya egy csomagként töltődik); HUD (W17).

## 2. Kiinduló állapot

- **Harmincegy félkész pálya** egy listában: [index.html:6928] `const ALL_TRACKS=[APEX_ALPEN,NEON_CITY,DESERT_HIGHWAY].concat(TRACK_DB.tracks);` — egyik sem érte el a saját kapuját. A fejlesztők önértékelése: [CHANGELOG.md:9] `~20-27/60, kapu 42 — nem cinematic kész.` és [ITERATION_LOG.md:4487] `NEM cinematic kész. László telefonos elfogadása hátravan.`
- **A környezet futásidőben, kódból épül:** [index.html:29902] `async function buildEnvironment(){ /* APEX-NEXT9 async */ /* REF10-START */`, pályánként több száz–ezer soros építőkkel, amelyek egymásra rétegződtek: [index.html:19028] `function buildNeonCityPolished(def,night){` és mellette [index.html:20838] `function buildNeonCityPolished2(def,night){`. A fájlban 148 doboz-geometria konstruktor van — a „város" nagyrészt dobozokból áll (DEF-007, DEF-023).
- **Elemek az úttesten.** A saját audit szerint: [ITERATION_LOG.md:4473] `kifelé tolás/eldobás. Audit 31 pálya előtt: 15 319 asset, 885 zóna-sértés,`. A gyökérok a foltozó kód megjegyzésében: [index.html:8595] `Gyökérok: az elhelyezések csak a horgony-mintaponttól mért középpont-` — vagyis az elhelyezés nem a teljes alaprajzot vizsgálta (DEF-002). A javítás futásidejű „őr" lett ([index.html:8594] `/* ===== APEX-P0BLD — épület-az-úton guard (P0 sáv A) =====`), nem az adat javítása.
- **A minőséget nem a játékos képén mérték:** [scripts/qa-reference7.mjs:21] `QA_W/QA_H (KPI viewport, alap 640x360)` szoftveres megjelenítővel ([scripts/qa-reference7.mjs:313] `args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader",`) (DEF-037).

**Tanulság:** a mennyiség megölte a minőséget. Egy pálya, amely közelről, középtávról és távolról is hiteles, többet ér, mint harmincegy, amelyből kilóg a doboz. A kézikönyv szavával: ha az első kiemelt szakasz jó, de a következő kanyar üres, az előnézet, nem pályaszintű PASS.

## 3. Hatókör

**Benne van:** a hős-pálya terve és pályaadata; moduláris környezet-készlet Blender-forrásból; adatvezérelt elhelyezés exportáló eszközzel és zóna-validációval; három mélységi réteg; éjszakai világítás (kulcsfények, hangsúlyfények, szondák, a W11 ADR-je szerinti megoldás); nedves változat (W13); közönség, pályabírói posztok, féktávtáblák, működő rajtlámpa; saját márkájú táblák; ütközési és kamera-proxyk; pályakamerák; összevont távoli geometria build-időben; a pályakártya eszköze és sablonja; mérőkamerák és arany-képek; a kontrollpálya nappali kártyája; teljesítmény- és memória-mérés.

**Nincs benne:** a készlet általánosítása más arculatokra és a folyamatos betöltés (W16); a pályaválasztó felület (W17).

## 4. Műszaki specifikáció

### 4.1. A hős-pálya: „Kikötői Éjszaka" (munkanév: `harbor-night`)

Fiktív, éjszakai, nedves városi pálya egy kikötőváros rakpartján. **Saját nyomvonal** — egyik valódi versenypálya vonalvezetését, épületét vagy nevét sem követi.

| Jellemző | Érték |
|---|---|
| Hossz | kb. 4,2 km, 3 szektor |
| Kanyarok | 14 (visszafordító, gyors sikán, két derékszögű utcai kanyar, hosszú ívelt rakparti szakasz) |
| Szélesség | 11–14 m; a rajt-cél egyenesben 15 m |
| Szintkülönbség | kb. 18 m (emelkedő a felsővárosba, lejtő a kikötőbe) |
| Jellegzetes helyek | (1) rajt-cél egyenes a boxépülettel és lelátóval; (2) rakparti gyors szakasz darukkal és hajókkal; (3) fedett aluljáró (az eső- és fényváltás próbája); (4) visszafordító a tér körül |
| Boxutca | a rajt-cél egyenes mellett, 60 km/h-s korláttal (W10) |
| DRS-zóna | a rakparti egyenes |

A pályaadat a W05 sémája szerint készül (három útvonal, falak, kapuk, felületek, rajthelyek, boxutca, kamerák, nedvesség-cellaadatok a W13 szerint).

### 4.2. Három mélységi réteg

| Réteg | Távolság a pálya szélétől | Tartalom | Minőségi szabály |
|---|---|---|---|
| Közel | 0–30 m | betonelemek, korlátok, védőkerítés, gumifal, rázókövek, lámpaoszlopok, pályabírói posztok, féktávtáblák, reklámtáblák, boxfal, a lelátók első sorai | a W11 texel-sűrűség szabványa; teljes PBR; ütközési és kamera-proxy; **doboz-geometria tilos** |
| Közép | 30–250 m | moduláris homlokzatok, lelátók, daruk, hajók, hidak, fák | alacsonyabb sűrűség; példányosítás; világító ablakmintázat változatossággal |
| Távol | 250 m fölött | városi sziluett, hegyvonulat vagy tengeri horizont, égbolt | néhány rajzolási hívás; világító ablak-textúrás sziluett-lapok; a köd (W12) olvasztja a horizontba |

A kézikönyv 9. fejezete szerint a mélységet a három réteg **együtt** adja: a közeli réteg részletessége, a középső ritmusa és a távoli sziluett.

### 4.3. Világítás

- **Kulcsfények az olvasható aszfaltért:** pályavilágító oszlopok 35–50 m-enként, felváltva a két oldalon; színhőmérséklet 4000–5700 K. Követelmény a végső képen: az ideális ív mentén az aszfalt megjelenített fényessége a megvilágított zónákban 60–110 (sRGB), a legsötétebb pontokon is ≥ 25 — az út sehol nem olvad feketébe.
- **Hangsúlyfények:** saját márkájú neon- és LED-táblák, kirakatok, a rajtkapu, a daruk jelzőfényei, hajók. A világító felületek a szondákon és a fénytérképen át a környezetre is hatnak.
- **Megoldás:** a W11 ADR-006 szerinti (fürtözött dinamikus fények vagy előre sütött fénytérkép + korlátozott számú dinamikus fény). A statikus környezet fénytérképe Blenderben sül; felbontása a közeli rétegben 4 texel/m, a középsőben 1 texel/m.
- **Tükröződés-szondák** szektoronként és a jellegzetes helyeken (aluljáró, rakpart, tér), doboz-vetítéssel.
- **Nedves változat:** a W13 mezője és árnyalása; a tócsák helyét a pálya mélypontjai adják. A színes tükröződés visszafogott: a W13-G7 mutató (a tükrözően sima útfelület aránya 10–45%) itt is érvényes.
- **Nappali kontroll:** ugyanaz a pálya a tiszta nappali presettel — a geometria és az anyagok hibái nappal látszanak; ha nappal nem áll meg, az éjszaka csak eltakarja.

### 4.4. Moduláris környezet-készlet

Minden modul Blender-forrásból, a W04 csővezetékén át, három LOD-dal, megosztott atlaszokkal és szegélytextúrákkal, modulonként legfeljebb 3 anyaghellyel, licenc-bejegyzéssel.

| Csoport | Modulok |
|---|---|
| Pályaszél | betonelem (4 m), acélkorlát (4 m), védőkerítés-panel (4 m), gumifal-szakasz, boxfal-elem |
| Jelzések | féktávtáblák (150/100/50), kanyarszám-táblák, pályabírói poszt, jelzőlámpa-panel, rajtkapu öt lámpával |
| Világítás | lámpaoszlop (két változat), reflektor-torony |
| Épületek | homlokzat-modulok három stílusban (földszint, emeletek, tető; stílusonként négy változat), boxépület-egység (6 m), irányítótorony |
| Közönség | lelátó-modul (12 m), közönség-lapok |
| Város és kikötő | híd- és aluljáró-modul, daru, hajók (két méret), konténer-rakat, utcabútorok, fák és növénytartók |
| Reklám | táblakeretek (három méret), saját márkás felületek (legalább 16 fiktív márka; a W14 szponzor-készletével közös) |

**Költségkeret modulonként:** közeli modul LOD0 ≤ 3000 háromszög (a rajtkapu és a boxépület kivétel: ≤ 15 000); a homlokzat-modulok ≤ 1500.

### 4.5. Adatvezérelt elhelyezés

- **Szerkesztés:** a pálya Blender-jelenetében a modulok gyűjtemény-példányokként helyezhetők el; a pályaszéli ismétlődő elemeket (korlát, kerítés, betonelem) szabály helyezi a W05 fal-vonalai mentén.
- **Export** (`tools/env-export`): `environment.json` — elhelyezésenként modulazonosító, helyzet, forgatás, lépték, változat, réteg, szektor.
- **Validálás build-időben:** a W05 zóna-validátora a **teljes alaprajzi lenyomattal** ellenőrzi minden elhelyezésre a foglalt zónákat (úttest, kifutó, boxutca, a kamera-folyosó); a sértés **megállítja a buildet**. Futásidejű „kitoló őr" nincs.
- **Proxyk:** minden, az autók által elérhető elemhez ütközési proxy; minden, a kamera által elérhető elemhez kamera-proxy (W08). A validátor a hiányt hibaként jelzi.
- **Futásidő:** a környezet az adatból töltődik be (példányosított hálók); a kód nem „épít" geometriát.

### 4.6. Rajzolási szerkezet és költségvetés

- **Példányosítás** modulonként és anyagonként; a példány-fürtök térbeli rácsba rendezve, fürtönkénti látótér-vágással.
- **Összevont távoli geometria build-időben:** szektoronként a középső és távoli réteg egyszerűsített, összevont hálója (kevés rajzolási hívás); futásidejű összevonás nincs.
- **Szektor-láthatóság:** build-időben a pálya mentén mintavételezett kamerahelyekből kiszámolt lista arról, mely szektorok látszanak honnan (városi pályán az épületek takarnak) — a nem látható szektor nem rajzolódik.
- **Keret a környezetre** (a W14 autó-számvetése mellett):

| | D-REF | M-REF |
|---|---|---|
| Rajzolási hívás (környezet) | ≤ 220 | ≤ 100 |
| Háromszög (környezet) | ≤ 1,7 millió | ≤ 0,3 millió |
| Dinamikus fény a képen | az ADR-006 szerinti keret | legfeljebb 4 |
| Környezet GPU-memóriája | ≤ 700 MB | ≤ 250 MB |

### 4.7. Élő elemek

- **Közönség:** példányosított lapok a lelátókon, szín-változatossággal és enyhe mozgással a csúcs-árnyalóban; legfeljebb 2 rajzolási hívás; a sűrűség profilfüggő.
- **Rajtlámpa:** a rajtkapu öt lámpája a versenybíró állapotát (W09 `lightsOn`) mutatja — világító felület és valódi fény; a HUD-lámpákkal (W17) szinkronban.
- **Jelzőlámpa-panelek:** a szektor zászló-állapotát mutatják (W09).
- **Mozgó részletek:** zászlók, daruk jelzőfényei, vízfelület a rakpartnál — olcsó, csúcs-árnyalós mozgások.

### 4.8. Pályakamerák és mérőkamerák

- **Pályakamerák** a visszajátszáshoz (W20) a pályaadat `cameras` blokkjában, a W08 validátor-szabályaival.
- **Mérőkamerák** (rögzített, a pályakártya és az arany-képek alapja), mindegyik követő és belső nézetben is:

| Jel | Hely |
|---|---|
| MK-1 | rajtrács, a játékos rajthelyéről |
| MK-2 | a kiemelt kanyar (visszafordító) bejárata |
| MK-3 | a kiemelt kanyar kijárata |
| MK-4 | rakparti gyors szakasz |
| MK-5 | az aluljáró bejárata és kijárata |
| MK-6 | boxutca-bejárat |

### 4.9. Pályakártya

A pályakártya (`docs/track-cards/<pálya>.md`) a pálya elfogadásának dokumentuma; az eszköz (`tools/track-card`) a futó buildből állítja elő a képeket és a mérési adatokat.

**Kötelező tartalom:**

1. Azonosítók: build-azonosító, commit, pálya, autó, időjárás-forgatókönyv, grafikai profil, felbontás, render-skála, gép (D-REF vagy M-REF), ember vagy automata vezette-e.
2. Képek a hat mérőkamerából mindkét nézetben, éjszakai nedves és nappali kontroll változatban.
3. Egy teljes körös felvétel követő nézetből (60 FPS).
4. Hibakereső nézetek ugyanazokból a kamerákból: csak megvilágítás, texel-sűrűség, túlrajzolás.
5. Mérések: képkockaidő-eloszlás a körön és a legrosszabb helyeken; rajzolási hívás és háromszög; memória.
6. **Pontozás a hat tengelyen** (felület, világítás, környezeti identitás, jármű és nézet, mozgási stabilitás, vezethetőség), 0–3: 0 hiányzó, 1 prototípus, 2 vállalható valós játék, 3 elért saját referencia. Minden pont mellett egy bizonyíték és egy konkrét jó vagy hibás részlet.
7. Kizáró okok ellenőrzése: hiányzó vagy hibás shader; foltos ütközés; sötét, olvashatatlan kép; rossz indító-konfiguráció; nem a futó buildből készült kép.
8. Eredmény: PASS, HOLD (előnézet — pl. ha csak a kiemelt szakasz jó), FAIL.

**Szabály:** a számtani átlag nem írhat felül egy bukást; a pontozást a tulaj végzi, a fejlesztő csak előkészíti.

### 4.10. A kontrollpálya nappali kártyája

Az „Apex Oval" (W05, W11) megkapja a készlet pályaszéli moduljait (korlát, kerítés, lelátó, rajtkapu, boxépület), és saját pályakártyát kap: egységes nappal, egyértelmű rajtrács, tiszta aszfalt. Ez az **alapvonal**: itt indul alapértelmezésben a játék, és ehhez mérhető minden későbbi változás.

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. Környezet nem épülhet futásidőben kódból. Minden elhelyezés átmegy a zóna-validátoron; futásidejű „őr" nem pótolja. A sötét kép nem javítható bloommal vagy több fénnyel, ha a hiba a geometriában vagy az anyagban van — előbb nappal kell megállnia. Pontozni csak a futó buildből lehet.

**T-W15-01 — Pályaterv és pályaadat**
Cél: 4.1. Lépések: nyomvonal-terv (saját); a W05 sémája szerinti adat: középvonal, szélességek, dőlések, falak, kapuk, felületek, rajthelyek, boxutca, DRS-zóna, nedvesség-cellaadatok; a W05 validátora. Elfogadás: W15-G1 pályaadat-része; a W09 SC-RACE-20x5 és a W10 SC-PIT-50 ezen a pályán is PASS.

**T-W15-02 — Készlet I.: pályaszél és jelzések**
Cél: 4.4 első két csoportja. Lépések: Blender-források; három LOD; megosztott atlasz; ütközési és kamera-proxyk; licenc-bejegyzés. Elfogadás: a modulok átmennek a W04 validátorán és a W11 anyag- és texel-ellenőrzésén.

**T-W15-03 — Készlet II.: épületek, kikötő, közönség, reklám**
Cél: 4.4 többi csoportja. Lépések: homlokzat-stílusok és változatok; világító ablakmintázat; daru, hajók; lelátó és közönség-lapok; fiktív márkás táblák. Elfogadás: mint a T-W15-02; tiltott-szó ellenőrzés (valódi márka nincs).

**T-W15-04 — Exportáló eszköz és elhelyezés-validáció**
Cél: 4.5. Lépések: `tools/env-export`; szabály-alapú pályaszéli elhelyezés a fal-vonalak mentén; séma; a zóna-validátor bekötése a buildbe teljes lenyomattal; proxy-hiány jelzése. Elfogadás: W15-G1; egy szándékosan az útra tett elem megállítja a buildet.

**T-W15-05 — A pálya berendezése rétegenként**
Cél: 4.2. Lépések: közeli réteg a teljes kör mentén (nincs üres kanyar); középső réteg; távoli sziluett; a négy jellegzetes hely kidolgozása. Elfogadás: W15-G2; a nappali kontroll képein nincs hiányzó vagy lebegő elem.

**T-W15-06 — Éjszakai világítás**
Cél: 4.3. Lépések: kulcsfények elhelyezése adatként; hangsúlyfények; fénytérkép-sütés vagy fürtözés az ADR-006 szerint; szondák; aszfalt-fényesség mérése az ideális ív mentén. Elfogadás: W15-G3.

**T-W15-07 — Nedves változat**
Cél: 4.3 nedves pontja. Lépések: a W13 cellaadatai (lefolyás, tócsa-kapacitás, fedettség az aluljáróban); a „tartós gyenge eső" forgatókönyv hangolása a pályára. Elfogadás: a W13-G6 (fedett szakasz) és a W13-G7 (tükröző arány) ezen a pályán PASS.

**T-W15-08 — Rajzolási szerkezet**
Cél: 4.6. Lépések: példány-fürtök és rács; build-idejű összevont távoli geometria; szektor-láthatóság előszámítása; a keret betartása. Elfogadás: W15-G4.

**T-W15-09 — Élő elemek**
Cél: 4.7. Lépések: közönség; rajtlámpa és jelzőpanelek bekötése a versenybíróhoz; mozgó részletek. Elfogadás: a rajtkapu lámpái lépésre szinkronban a W09 állapotával (teszt); a közönség ≤ 2 hívás.

**T-W15-10 — Kamerák és a pályakártya eszköze**
Cél: 4.8 és 4.9. Lépések: pályakamerák és mérőkamerák adatként; `tools/track-card`: képek, hibakereső nézetek, mérések, sablon kitöltése a futó buildből. Elfogadás: a kártya egy paranccsal előáll D-REF gépen; a build-azonosító a képeken és a kártyán egyezik.

**T-W15-11 — Körbejárás, invariáns, teljesítmény, memória**
Cél: a kapuk bizonyítékai. Lépések: körbejárás minden kameramódban, mindhárom autóval, mindkét változatban; kamera-fuzz ezen a pályán; legrosszabb helyek mérése; húszperces futam. Elfogadás: QG-STAB-02, QG-STAB-03, QG-PERF-01, QG-PERF-02, QG-MEM-01.

**T-W15-12 — A kontrollpálya kártyája és az elfogadás előkészítése**
Cél: 4.10 és a tulaj pontozása. Lépések: az ovál pályaszéli moduljai; kártya; a két pálya kártyáinak átadása a tulajnak pontozásra, rövid útmutatóval. Elfogadás: W15-G6, W15-G7; QG-VIS-01 a tulaj döntésével.

## 6. Kódminőségi elvárások

- A `render/environment` általános betöltő és rajzoló: nincs benne pálya-specifikus ág vagy név. A pálya teljes egészében adat (`data/tracks/<pálya>/`).
- Az exportáló és a kártya-eszköz determinisztikus: azonos forrásból azonos kimenet (hash-sel ellenőrizve).
- A fények, szondák, kamerák, elhelyezések sémával validált adatok, mértékegységgel.
- A környezet erőforrásai egy pálya-hatókörhöz tartoznak (W02), és pályaváltáskor maradéktalanul felszabadulnak.
- A forrásfájlok (Blender) verziózottak; a kiadott GLB és a fénytérkép mindig újragenerálható.

## 7. Tesztterv

**1. Statikus:** típus, lint; pálya-, környezet-, fény- és kamera-sémák; licenc- és tiltott-szó ellenőrzés.

**2. Egységtesztek**
- Exportáló: ismert Blender-jelenetből várt `environment.json`; szabály-alapú elhelyezés hossza és osztása.
- Zóna-validáció teljes lenyomattal: forgatott téglalap sarkával belógó elem elutasítva (a legacy gyökérokának esete).
- Szektor-láthatóság: szintetikus elrendezésen a várt lista.
- Fürt-vágás: a látótéren kívüli fürt nem rajzolódik.
- Kártya-eszköz: a sablon minden kötelező mezője kitöltve; hiányzó mérésnél a kártya HOLD.

**3. Determinisztikus szcenáriók:** SC-RACE-20x5, SC-RACE-20x20, SC-PIT-50, SC-FRONT ezen a pályán — 0 beragadt autó, minden kör érvényes, holtpont nincs.

**4. Integráció:** pálya betöltése és ürítése tízszer; váltás a kontrollpálya és a hős-pálya között.

**5. Böngészős füstteszt (CI, funkcionális):** a pálya betöltődik és megjelenik mindkét változatban; a rajtlámpa működik; konzolhiba nincs.

**6. Képernyős és teljesítményteszt (D-REF, M-REF — a tulaj gépén)**
- Körbejárás a fekete-kép detektorral: minden kameramód × három autó × két változat.
- Arany-képek a hat mérőkamerából, két nézet, két változat.
- Aszfalt-fényesség az ideális ív mentén (hisztogram és minimum).
- Legrosszabb helyek: rajt teljes mezőnnyel esőben; a visszafordító sok fénnyel; az aluljáró kijárata (expozíció-váltás).
- Húszperces futam: memória és képkockaidő-stabilitás.

**7. Kézi próba (a tulaj):** három kör billentyűvel és kontrollerrel éjszaka esőben és nappal; a pályakártya pontozása a hat tengelyen; összevetés a célképekkel; a „következő kanyar üres-e" bejárás lassan, szabad kamerával.

## 8. QA-kapuk

**Belépési kapuk:** W11–W14 kilépési kapui (a W14 legalább a GT3 hős-autóval PASS).

**Kilépési kapuk:**

| Kapu | Mérőszám | Küszöb | Mérés | Bizonyíték |
|---|---|---|---|---|
| QG-VIS-01 | pályakártya: hat tengely, két változat | tengelyenként ≥ 2, kizáró ok nélkül | a tulaj pontoz a futó buildből | `docs/track-cards/harbor-night.md` |
| QG-VIS-02 | arany-képek a mérőkamerákból | eltérő pixel ≤ 0,5%; szerkezeti hasonlóság ≥ 0,98 | arany-kép harness, D-REF | `evidence/W15/QG-VIS-02/` |
| QG-PERF-01 | képkockaidő teljes körön és a legrosszabb helyeken, 20 autóval | D-REF: p50 ≤ 12, p95 ≤ 16,7, p99 ≤ 25 ms; M-REF: p50 ≤ 28, p95 ≤ 33,3, p99 ≤ 50 ms | teljesítmény-harness | `evidence/W15/QG-PERF-01/` |
| QG-PERF-02 | rajzolási terhelés a legrosszabb képkockán | D-REF ≤ 350 hívás, ≤ 2,5 M háromszög; M-REF ≤ 150 hívás, ≤ 0,5 M | teljesítmény-harness | `evidence/W15/QG-PERF-02/` |
| QG-STAB-02 | fekete-kép detektor a körbejáráson | nappal ≤ 2% közel fekete pixel képkockánként; éjszaka a W15-G3 fényesség-feltétele érvényes; jelzőszín 0% | körbejáró harness | `evidence/W15/QG-STAB-02/` |
| QG-STAB-03 | kamera-invariáns ezen a pályán | 0 sértés fuzz- és körbejáró teszten | `npm run gate -- QG-STAB-03 --track harbor-night` | `evidence/W15/QG-STAB-03/` |
| QG-MEM-01 | memória 20 perc futam után | heap ≤ 500 MB (asztali) / ≤ 250 MB (mobil); GPU-becslés ≤ 1,5 GB / ≤ 0,5 GB | memória-harness | `evidence/W15/QG-MEM-01/` |
| W15-G1 | elhelyezés-validáció | 0 zóna-sértés teljes lenyomattal; 0 hiányzó proxy; 0 futásidőben épített elem | `npm run tracks:validate` | `evidence/W15/W15-G1/` |
| W15-G2 | teljes körös lefedettség | a kör mentén 50 m-enként vett képeken a közeli réteg jelen van (nincs „üres kanyar") | képsor + ellenőrzőlista | `evidence/W15/W15-G2/` |
| W15-G3 | olvasható aszfalt éjszaka | az ideális ív mentén a megjelenített fényesség minimuma ≥ 25, a megvilágított zónákban 60–110 | mérő-szkript, D-REF | `evidence/W15/W15-G3/` |
| W15-G4 | környezeti keret | a 4.6 táblázat teljesül minden mérőkameránál | teljesítmény-harness | `evidence/W15/W15-G4/` |
| W15-G5 | jogtisztaság | fiktív nyomvonal és márkák; licenc-bejegyzés minden modulhoz | QG-LEGAL-01 ellenőrző + a tulaj jóváhagyása | `evidence/W15/W15-G5/` |
| W15-G6 | a kontrollpálya kártyája | nappali kártya PASS (tengelyenként ≥ 2) | a tulaj pontoz | `docs/track-cards/apex-oval.md` |
| W15-G7 | alapértelmezett indítás | friss profillal a játék a kontrollpályán indul; a kártya ugyanazt a konfigurációt mérte, amit a játékos kap | füstteszt + napló | `evidence/W15/W15-G7/` |

## 9. Nulla-regresszió ellenőrzőlista

- [ ] W01–W14 kapui újrafuttatva PASS; a szimulációs arany-hash-ek a kontrollpályákon változatlanok.
- [ ] A kontrollpálya korábbi arany-képei **szándékosan változnak** (új pályaszéli modulok): az új arany-képek külön PR-ban, előtte/utána képpel.
- [ ] A W08-G1 öt helyzete a hős-pálya szűk helyein (boxutca, aluljáró, visszafordító) megismételve PASS.
- [ ] A W13 legrosszabb esete a hős-pályán újramérve.
- [ ] A QG-MEM-02 a két pálya közti tíz váltásra PASS.
- [ ] A QG-LEGAL-01 az új modulokkal, textúrákkal és márkákkal PASS.
- [ ] A `selftest:gates` bővült: geometria-konstruktor a `render/environment` alatt; pályanév a megjelenítő kódban; valódi pálya- vagy márkanév.
- [ ] A legacy tiltott útvonalai érintetlenek.

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| A készlet elkészítése sok művészi munkaóra | a sprint elhúzódik | a készlet két hullámban (pályaszél előbb); megbízásos vagy vásárolt modulok a W14 beszerzési szabályai szerint; a sprint részlegesen zárható (HOLD) a nappali kontrollal |
| A célminőség a böngészőben nem érhető el a kereten belül | az alapcél kérdőjeleződik meg | ez a sprint éppen ennek a próbája: ha a D-REF kapuk a 2-es pontszint mellett nem teljesülnek, **ADR-rel újra kell tárgyalni** a célt (alacsonyabb felbontás, kevesebb fény) — a tulaj döntése, nem csendes engedmény |
| Az éjszaka elfedi a hiányokat | hamis PASS | kötelező nappali kontroll; hibakereső nézetek a kártyán |
| A fénytérkép-sütés lassú és törékeny | lassú iteráció | automatizált sütő-szkript; a világítás adat; alacsony felbontású előnézet |
| A szektor-láthatóság hibás | felbukkanó épületek | konzervatív előszámítás; hibakereső nézet; a körbejáró felvétel ellenőrzése |
| A fiktív pálya túl hasonlít egy valódira | jogi vagy arculati kifogás | saját nyomvonal; a tulaj jóváhagyása (W15-G5) |

**Visszaállás:** a pálya adat és asset-csomag; hibás változat a manifestből (W04) visszavonható, a kontrollpálya mindig elérhető. A játék alapértelmezett indítása addig a kontrollpálya marad, amíg a hős-pálya kártyája nem PASS.

## 11. Leadandók és Definition of Done

**Leadandók:** a hős-pálya pályaadata; a moduláris készlet forrásokkal; `environment.json` és az exportáló eszköz; fény-, szonda- és kamera-adatok; fénytérkép (ha az ADR szerint kell); összevont távoli geometria és szektor-láthatósági adat; `tools/track-card` és a sablon; két kitöltött pályakártya; arany-képek; mérési jelentések; `evidence/W15/`.

**Kész, ha:**

- [ ] a T-W15-01…12 lezárva, bizonyítékkal;
- [ ] QG-STAB-03, W15-G1, W15-G2, W15-G5 **PASS**;
- [ ] QG-VIS-01, QG-VIS-02, QG-PERF-01, QG-PERF-02, QG-STAB-02, QG-MEM-01, W15-G3, W15-G4, W15-G6, W15-G7 PASS a tulaj D-REF/M-REF mérésével és pontozásával, vagy dokumentáltan NOT RUN és a sprint HOLD;
- [ ] a 9. fejezet listája kipipálva;
- [ ] a `plans/README.md` állapottáblája frissítve.

## 12. Függelék

### 12.1. Típusvázlatok

```ts
interface EnvPlacement {
  readonly moduleId: string;
  readonly position: Vec3; readonly rotationY: number; readonly scale: number;
  readonly variant: number;
  readonly layer: 'near' | 'mid' | 'far';
  readonly sector: number;
}

interface TrackEnvironment {
  readonly placements: readonly EnvPlacement[];
  readonly lights: readonly TrackLight[];              // W11
  readonly probes: readonly { position: Vec3; boxMin: Vec3; boxMax: Vec3 }[];
  readonly sectorVisibility: readonly (readonly number[])[];   // szektor → látható szektorok
  readonly hlod: readonly { sector: number; assetId: string }[];
}

interface MeasureCamera { readonly id: `MK-${number}`; readonly sM: number; readonly view: 'chase' | 'cockpit'; }

interface TrackCardResult {
  readonly buildId: string; readonly trackId: string; readonly variant: 'day-control' | 'night-wet';
  readonly scores: Record<'surface' | 'lighting' | 'identity' | 'vehicleView' | 'motion' | 'handling', 0 | 1 | 2 | 3>;
  readonly blockers: readonly string[];
  readonly verdict: 'PASS' | 'HOLD' | 'FAIL';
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
| középpont-alapú elhelyezés, futásidejű kitoló őr | teljes lenyomatos zóna-validáció build-időben |
| önpontozás 640×360-as szoftveres képen | pályakártya a futó buildből, a tulaj pontozásával |
| valódi pályák nevei és vonalai | fiktív nyomvonal és márkák |
| egymásra rétegzett „polished" építők | egy általános betöltő, a pálya teljes egészében adat |
