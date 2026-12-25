# W05 — Pályarendszer v2: három útvonal, felület, falak, kapuk, zóna-validátor

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | Web |
| Előfeltétel | W02 (determinisztikus mag), W04 (asset-pipeline a generált pályageometriához); a T-W05-11 és a QG-STAB-02 a W03 overlayét, körbejáró harness-ét és fekete-kép detektorát is használja |
| Érintett könyvtárak | `game/src/sim/track/**`, `game/src/debug/track/**`, `game/data/tracks/**`, `game/data/surfaces.json`, `game/data/ai/speed-profiles/**`, `game/assets-src/track-piece/**`, `game/tools/track/**`, `game/schemas/**`, `game/tests/**`, `game/evidence/W05/**` |
| Tiltott területek | a legacy (`index.html`, `lib/`, `tracks/`); a `tracks/tracks.json` és az `index.html` pályarétege **csak olvasható forrás**, nem módosítható |
| Kapcsolódó hibák | DEF-002, DEF-007, DEF-016, DEF-019, DEF-039 |
| Kapcsolódó kapuk | QG-RACE-01 (infrastruktúra), QG-CODE-02, QG-STAB-02 (kontrollpályák szürke-dobozos körbejárása); sprintkapuk: W05-G1…G6 |
| Átvett elemek | RE-001: a 31 legacy pálya kontrollpontjai (27 a `tracks/tracks.json`-ban, 4 az `index.html`-ben) — csak próbaanyag a validátornak, vonaluk a játékba nem kerül; RE-002: a pálya-identitás paraméterei (szélesség, rázókő, kifutó, faltávolság, tapadás) típusonként, kiinduló értékként |
| Közös szabályok | `plans/KOZOS_ALAP.md`, `plans/SPRINT_TERKEP.md` W05 szakasza |

## 1. Cél és eredmény

**Cél:** a pálya ellenőrzött **adat** legyen, amelyből a fizika, az AI, a versenybíró, a kamera és a megjelenítés ugyanazt olvassa — és amelyről gép bizonyítja, hogy bejárható, zárt, és semmi nem áll rajta.

**Mérhető eredmények:**

1. Két kontrollpálya („Apex Oval" és a mérőpálya) séma- és geometria-validáción átmegy, és szürke-dobozos formában bejárható.
2. A felület-lekérdezés és a generált pályageometria eltérése 10 000 mintaponton < 1 cm — a csomagba kerülő, már kvantált geometrián mérve.
3. A zóna-validátor megfogja a legacy jellegzetes hibáját (tárgy az úttesten), és a kontrollpályákon nulla sértést talál.
4. A 31 legacy pálya importjáról tételes megfelelőségi jelentés készül; legacy jelölt a kiadott csomagba nem kerül.
5. A lekérdezések allokáció nélkül, a 4.11 költségvetésén belül futnak.

**Nem cél:** a pályák látványa (W11, W15, W16); a járműfizika (W06 — ez a sprint adja neki a felületet és a falakat); a versenybíró (W09 — ez a sprint adja neki a kapukat).

## 2. Kiinduló állapot

### 2.1. A legacy tanulságai

- **Környezeti elemek az úttesten.** Az elhelyező logika a pálya egy szakaszához igazít, a többit nem vizsgálja: [index.html:8595] `Gyökérok: az elhelyezések csak a horgony-mintaponttól mért középpont-`. A fejlesztők saját mérése: [ITERATION_LOG.md:4473] `kifelé tolás/eldobás. Audit 31 pálya előtt: 15 319 asset, 885 zóna-sértés,`, ebből 141 az úttesten. A pótlólagos őr ([index.html:8594] `/* ===== APEX-P0BLD — épület-az-úton guard (P0 sáv A) =====`) futásidőben tologat és dobál el épület-szerű elemeket (fa, szikla, kerítés kivétel), ahelyett hogy az adat hibáját szüntetné meg; a nyolc újramért pályából háromon utána is maradt tárgy az úttesten: [ITERATION_LOG.md:4476] `-> 0/0/0, Suzuka 4/2/1, Las Vegas` (DEF-002).
- **A fal láthatatlan oldal-korlát.** A pálya széle a középvonaltól mért, pályánként egyetlen állandó távolság (csak a kocsi elfordulása szűkíti): [index.html:39584] `const lim=ROAD_W/2+p0id(currentTrack).wall-1.05`; valódi ütközési geometria nincs, a kocsi magassága a spline-hoz van kötve: [index.html:39635] `p.pos.y=c.y+bankY(p.idx,lat);` (DEF-016).
- **Önmagába forduló nyomvonal.** A napló szerint egy pálya azért „tűnt el", mert a kontrollpontok visszafordultak: [CHANGELOG.md:38] `- Monaco eltűnés gyökérok: visszaforduló kontrollpontok 141° törés/Rmin 12,7 m`. A nyomvonal-adat tehát validálás nélkül került a játékba.
- **Lépték.** A legacy a pályák hosszát kicsinyíti ([ARCHITECTURE.md:143] `CatmullRom zárt spline, 0,45× játék-skála, szélesség/emelkedő/napszak az`), és legfeljebb 5200 m-re korlátozza: [index.html:7022] `const target=Math.min(def.length_km*1000*.45,5200);`. A szélesség közben méterben marad, így a kanyarsugár és az útszélesség aránya torz; a 20,8 km-es pályán a lépték már csak 0,25. Az új rendszer 1:1 léptékű.
- **A körszámlálás nem védett:** [index.html:39646] `if(lapNow>p.lap&&p.progress>0){` — a kapu-validátor fut, de az eredménye csak a legjobb kör és a legjobb szektor rögzítését szűri; a körszámot és a célba érést nem (DEF-019).
- **Valós pályanevek** szerepelnek a játékos felé: [tracks/tracks.json:8] `"name": "Circuit de Monaco"` (DEF-039).

**Ami átvehető:** a 31 legacy pálya vonala **próbaanyagként**. A `tracks/tracks.json` 27 pályát és 381 kontrollpontot tartalmaz; a naplóban említett 814 pontos újrarajzolás csak az `index.html` rétegeiben él, és ott van a négy további pálya is (`qiddiya`, `apex-alpen`, `neon-city`, `desert-highway`). Kiadott pályába egyik vonal sem kerül (W16 4.10).

### 2.2. A már megkezdett váz állapota (`main`, `699b8be`)

A `main` ágon él a W05 első változata (séma, sütés, lekérdezések, validátor, két kontrollpálya, import). Az alábbiak forrásolvasás és az ottani kód Node-ban futtatott próbájának eredményei, nem állapotítéletek; kaput csak bizonyíték zár.

| # | Megfigyelés | Teendő |
|---|---|---|
| P-01 | A bizonyítékok build-azonosítója `nogit…`, SHA nélkül — a `02_…` 2.0 É1 szabálya szerint érvénytelen. Mérés csak a W05-G1-hez és a W05-G2-höz van; a többi W05-kapu **NOT RUN** | minden kapu újramérendő |
| P-02 | Két validátor él, eltérő szabállyal és mérési móddal: az `apex-test` az eszköz szerint 0 hibás, a `sim/track` validátora szerint 13 (pontköz 3,9 m < 4 m; görbület-ugrás 0,0215 > 0,02) | egyetlen megvalósítás, 4.2 szerinti mérés (T-W05-01) |
| P-03 | A vetítés beragad: az `apex-test` hajtűjét keresztben átvágó, majd a túlsó száron továbbhaladó pont a valódi `s = 1980 m`-nél `s = 1580 m`-re és 147 m oldaltávolságra vetül | újrakeresés (4.4, T-W05-04) |
| P-04 | A `gatesCrossed` két ívhosszból dolgozik; az oldalhelyzetet a versenybíró pótolja, és a pályaszélen 1 m-nél kijjebb történő áthaladást elutasítja — a boxutcáét is | helyzet-alapú metszés, boxági kapusáv (4.4, 4.7, T-W05-06) |
| P-05 | A keret tiszta párhuzamos átvitelű: 100 m sugarú, 10 m-t emelkedő körön `bankDeg = 0` mellett 5,7° hamis dőlés adódik | vízszintes referencia (4.2, T-W05-02) |
| P-06 | Az `apex-test` teljes körös kifutó-zónája (`sEndM` = 3383,74 > L = 3383,735) a körbefordulás után üres: a kavicságy helyett fű a válasz | `fullLap` jelölés (4.1, T-W05-01) |
| P-07 | Az ideális ív a szomszédos pontok középpontja felé simít, ami a legrövidebb utat adja: a mérőpálya hajtűjében 10,1 m a legkisebb sugara, a középvonalé 14,7 m. A pályafájlokban az ív helykitöltő | görbület-célfüggvény (4.8, T-W05-07) |
| P-08 | A geometria köztes formátum, nincs GLB és manifest-bejegyzés; a környezetfájl neve `env.json` | T-W05-08, T-W05-09 |
| P-09 | A 19 jelölt belső megjegyzése valódi pályanevet tartalmaz | jelöltek újragenerálása (4.3, T-W05-03) |

## 3. Hatókör

**Benne van:** pályaadat-séma; legacy-import karanténnal, a validátor próbájaként; ívhossz-paraméterezés és keretek; a három útvonal adatai; felület-, határ- és haladás-lekérdezés; falak és rázókövek adatmodellje és ütközési primitívjei; időmérő kapuk, szektorok, rajtrács, boxutca adatai; ideális ív és sebességprofil v0; pályageometria generálása az asset-pipeline-ba; zóna-foglalási térkép és validátor; két kontrollpálya; hibakereső megjelenítés.

**Nincs benne:** környezeti tartalom és elhelyezése (W15, W16 — de a validátor, amelyen át kell menniük, itt készül); nedvességmező (W13 — a felület-lekérdezés két mezője a kezdettől létezik és kitöltött, 4.4); a körök elfogadása (W09); AI-vezérlő (W09); DRS-zónák (W10, séma-verzióemeléssel).

## 4. Műszaki specifikáció

### 4.1. Pályaadat-séma v1

Fájl: `game/data/tracks/<azonosító>/track.json`. Minden hossz méterben, szög fokban, a koordináta-szerződés a W04 4.2 pontja szerint (Y felfelé). A két kontrollpálya azonosítója `apex-oval` és `apex-test`.

**Előjel- és szakasz-szerződés** (az előjelek a `main` ágon élő `sim/track` típusaival egyeznek):

- Oldaltávolság: a középvonaltól **balra pozitív**. Görbület: **bal kanyarban pozitív**. `bankDeg`: pozitív, ha a **bal** oldal a magasabb — a bal kanyar helyes dőlése tehát negatív. Az UE-oldal jobbra pozitív (U03 4.7), ezért az átváltó az oldaltávolság és a görbület előjelét megfordítja.
- Az `s` értéke [0, L), a haladás irányában nő; az irány (`clockwise`, `counterclockwise`) felülnézetből értendő.
- Szakasz: `sStartM` benne van, `sEndM` nincs. Ha `sEndM < sStartM`, a szakasz átnyúlik a célvonalon. A teljes körös szakasz jelölése `fullLap: true`, `s` értékek nélkül; `sEndM ≥ L` validálási hiba, mert a körbefordulás után üres szakaszt adna (P-06).

| Blokk | Tartalom |
|---|---|
| `meta` | `schemaVersion`, `id`, megjelenített (fiktív) név, irány, névleges hossz, belső megjegyzés — valódi pálya-, hely- vagy sorozatnév a megjegyzésben sem állhat |
| `centerline` | kontrollpontok: `x`, `z`, `y` (magasság), `widthLeftM`, `widthRightM`, `bankDeg`; interpoláció típusa. A szomszédos pontok távolsága ≥ 2,0 m (ismételt pontnál a centripetális paraméterezés nullával osztana) |
| `surfaces` | zónák a haladás (`s`) és az oldaltávolság tartományában: `surfaceId`, és ha a zóna rögzítetten nedves: `wetness`, `waterDepthMm` |
| `kerbs` | szakaszok: `sStartM`, `sEndM`, oldal, profil, szélesség, magasság. Az úttest szélétől kifelé tart; az első és az utolsó 2,0 m-en lineárisan fut ki nullára; keresztprofilja folytonos, meredeksége ≤ 25% |
| `boundaries` | fal-polilinek (bal, jobb, belső szigetek): alsó él (`y`) és `heightM`, típus (korlát, beton, gumifal, kerítés), visszapattanás, súrlódás; bejelentett nyílások (boxbejárat, boxkijárat, pályabírói átjáró) |
| `runoff` | kifutó-zónák: oldal, az úttest szélétől mért szélesség, felülettípus |
| `pitLane` | a főpálya (`s`, oldaltávolság) rendszerében: bejárati és kijárati vonal, a gyorssáv és a kijárati záróvonal oldaltávolsága, a sebességkorlátos zóna két vége, visszasoroló sáv, sebességkorlát (m/s), boxhelyek; ha nincs boxutca, a blokk hiányzik |
| `grid` | rajthelyek: `s`, oldaltávolság, irány-eltérés; legalább 24 |
| `timing` | célvonal (`s = 0`), szektorhatárok, ellenőrző kapuk kb. 200 méterenként iránnyal (4.7) |
| `racingLine` | offline előállított oldaleltolás mintánként, a generátor verziójával; a sebességprofil külön fájl (4.8) |
| `cameras` | pályakamerák és mérőkamerák a pályakártyához: helyzet, követett `s` szakasz, követési mód, látószög-tartomány (W08 4.8) |
| `occupancy` | foglalt zóna: úttest + rázókő + kifutó + boxutca + legalább 2,0 m biztonsági sáv (4.6) |
| `crossings` | bejelentett szintbeli elkülönítésű kereszteződések (híd/alagút) a két érintett `s` tartománnyal és a szintkülönbséggel |
| `measurementZones` | nem kötelező: nevesített mérési szakaszok `s` tartománnyal és leírással (mérőpálya, 4.9) |

A felületek fizikai paraméterei külön táblában (`data/surfaces.json`): `surfaceId` (szám: 0 aszfalt, 1 rázókő, 2 fű, 3 kavics, 4 beton, 5 festés, 6 homok; új felület új számot kap, régi szám jelentése nem változik), száraz és nedves tapadási szorzó, gördülési ellenállás, „durvaság" a felfüggesztés gerjesztéséhez, megjelenítési anyag hivatkozása. Ha egy pontra több adat érvényes, a sorrend: rázókő → `surfaces` zóna (átfedésnél a listában későbbi) → `runoff` → alapérték (úttesten aszfalt, azon kívül fű).

A build a kontrollpontokból **sütött mintasort** állít elő: `s`, pozíció, érintő, normál, binormál, görbület, szélességek, dőlés, a mintához tartozó zónák indexe. A minták száma `N = round(L / 1,0 m)`, a tényleges lépés `L / N` (500 m-nél hosszabb pályán legfeljebb 0,1%-kal tér el 1,0 m-től) — így a körvégen nincs csonka szakasz, és a két sáv mintái összevethetők. A sütött érték 10⁻⁶-ra kerekített, hogy a hash ne függjön a lebegőpontos zajtól. A futásidő csak a sütött mintasort olvassa.

### 4.2. Geometriai alapok

- **Görbe:** zárt, centripetális Catmull–Rom a kontrollpontokon. Ez a görbe érintőfolytonos, de a görbülete a kontrollpontoknál ugrik, ezért a validátor nem folytonosságot, hanem korlátot ellenőriz.
- **Görbület mérése — egyetlen közös mód** (validátor, import, ideális ív, U03): minden sütött mintán (`Δs = L / N`) az irány a ±4 mintás húrból, balra növekvő szögként; `κ_i = (irány_{i+2} − irány_i) / (2 · Δs)`; legkisebb sugár `= 1 / max|κ|`; ugrás `= max|κ_{i+2} − κ_i| ≤ 0,02 1/m`. A küszöb kb. 9°-os töréstől bukik, és egyenes–ív közvetlen kapcsolatát 12,5 m-es sugárig engedi; ennél szűkebb ívhez átmenet kell. A mérési mód a szabály része: más húrral ugyanaz a pálya mást ad (P-02).
- **Ívhossz:** adaptív mintavétel és összegzett hossz-tábla; `s` → paraméter keresés bináris kereséssel és lineáris interpolációval. Pontossági cél: analitikus görbéken (kör, klotoid) < 0,1% hiba (100 m sugarú körön 12 kontrollponttal 0,09%, 16-tal 0,03%).
- **Keretek:** csavarodás-minimalizált keretek **vízszintes referenciával**: a keret az érintő körül pontosan annyit fordul, amennyit a `bankDeg` előír. Oldalirány dőlés nélkül: `bal = normalizált(fel × érintő)`; ezt forgatja a dőlés az érintő körül. A tiszta párhuzamos átvitel önmagában nem használható: emelkedő kanyarban `∫ κ · dy` hamis dőlést halmoz (100 m sugár, 10 m emelkedés: 0,1 rad = 5,7°), és a záródási korrekció csak a körre vett maradékot osztja szét. Ellenőrzés: `bankDeg = 0` mellett az oldalirány függőleges összetevője minden mintán ≤ 0,001; a kör végén a keret a kezdővel 0,5°-on belül egyezik.
- **Dőlés:** változása ≤ 0,3°/m; kanyarban a külső él a magasabb, azaz `bankDeg · κ ≤ 0` minden mintán, ahol `|κ| ≥ 0,002 1/m` és `|bankDeg| > 1°` (e nélkül az egyenes végén a görbe apró ellenívei is buknának); eltérni csak bejelentett fordított dőléssel lehet.
- **Kereszteződés:** a nyomvonal 2D-s önmetszése csak bejelentett kereszteződésnél megengedett, legalább 5 m szintkülönbséggel. Ez az adat alsó korlátja; ha a felső szintet szerkezet hordja, a 4.6 (2) szabálya szigorúbb.
- **Falak:** fal-polilin nem metszheti önmagát, és a teljes nyomvonal egyetlen szakaszán sem lóghat az úttest + rázókő sávjába; kanyar belső oldalán az oldaltávolsága kisebb a sugárnál.

### 4.3. Legacy-import és karantén

Eszköz: `npm run track:import-legacy`. Az import a **validátor próbája**, nem pályaforrás. Bemenet, csak olvasva:

| Forrás | Pályák | Tengely | Magasság |
|---|---|---|---|
| `tracks/tracks.json` | 27 pálya, 381 pont | `y` északra nő ([tracks/tracks.json:4] `x: kelet, y: észak`), ezért `z = −y · lépték` | nincs adat |
| `index.html` pályarétege, kivonatolva | 4 pálya, 79 pont: `qiddiya` (25), `apex-alpen` (20), `neon-city` (18), `desert-highway` (16) | `y` délre nő ([index.html:6323] `x kelet y dél, e=szintemelkedés`), ezért `z = +y · lépték` | az `e` mező, m |

A kivonatoló a két adatsort ([index.html:6324] `const APEX_LAYOUT_V2=` és [index.html:6926] `"apex-alpen":[{"x":0.05`) JSON-ként olvassa ki; az `index.html` kódját nem futtatja. A két forrás `y` tengelye ellentétes: közös átváltással az egyik csoport tükrözve, rossz körüljárással kerülne be. Lépések:

1. **Lépték megállapítása:** a pontok 0–1 közé normalizáltak, ezért `lépték = névleges hossz / a normalizált görbe hossza`. A számolt hossz így definíció szerint egyezik — ez nem bizonyíték a léptékre. Ellenőrzendő: a névleges hossz megvan és 1–25 km közé esik; a kerekítve kiírt és újrasütött jelölt hossza legfeljebb 2%-kal tér el; a képarány nem igazolható, ezért minden legacy pálya „képarány nem igazolt" jelzést kap. Hiányzó hossznál a pálya „lépték-bizonytalan", és FAIL.
2. **Validálás** (ugyanazok a függvények, mint a `track:validate`-ben): zárt hurok (pontköz 4.1 szerint, a kör végén a helyzet < 1 cm-re egyezik); minimális sugár ≥ 12 m; nincs be nem jelentett önmetszés; teljes szélesség 8–20 m; legnagyobb emelkedő ≤ 12%; a görbület ugrása ≤ 0,02 1/m (4.2 szerint mérve); egységes körüljárási irány (az előjeles körösszeg ±360°, bejelentett kereszteződésnél 0°, és egyezik a `meta` irányával); a szomszédos párhuzamos szakaszok távolsága nagyobb a szélességek összegénél plusz 4 m (60 m-nél nagyobb ívtávolságú, 45°-on belül párhuzamos mintapárokra; ebből hajtűnél, ahol a két szár `2R` távol van, `szélesség < R − 2` m következik: 15 m sugárnál 13 m). Amihez nincs adat (magasság, dőlés), az „nem ellenőrizhető", nem PASS.
3. **Jelentés:** pályánként PASS/FAIL az okokkal és a mért számokkal (`evidence/W05/W05-G2/report.json` és olvasható összefoglaló), mind a 31 pályáról; a négy `index.html`-pálya valamelyike csak indokolt „jelölten kihagyva" sorral maradhat ki.
4. **Kimenet:** a PASS pályák `track.json` jelöltként a `game/data/tracks/_candidates/` alá, `cand-` előtagú azonosítóval és fiktív névvel. A jelölt egyetlen mezője, fájl- és mappaneve sem tartalmaz valódi pálya- vagy helynevet; a megfeleltetés csak a bizonyítékban és a `03_UJRAHASZNOSITASI_LELTAR.md` 10. fejezetében áll. A `_candidates/` nem kerül a manifestbe és a `dist`-be, és kiadott pályába sem (W16 4.10): a PASS annyit bizonyít, hogy a validátor működik.

Az import nem „javít": hibás pályát nem tol, nem simít csendben. A javítás kézi adatmunka, külön változtatásként.

### 4.4. Lekérdező felület a szimulációnak (`sim/track`)

| Hívás | Eredmény | Megjegyzés |
|---|---|---|
| `project(pos, hint)` | `s`, oldaltávolság, mintaindex, szintkülönbség, újrakeresés-jelző | helyi keresés az előző `s` ±30 m-es ablakában, az ablak elhagyásakor újrakeresés (lent) |
| `surfaceAt(s, lateral)` | magasság, normál, `surfaceId`, `wetness` (0–1), `waterDepthMm` | magasság a középvonal-profilból, a dőlésből és a rázókő-profilból; a zónák a mintánként sütött indexből, ezért állandó idejű |
| `boundsAt(s)` | az úttest szélének, a pályahatárnak (úttest + rázókő) és a falnak a bal és jobb oldaltávolsága | a falsöprés előszűréséhez (W06 4.8), a pályaelhagyás megítéléséhez (W09) |
| `sweepWalls(from, to, radius)` | első ütközés: pont, normál, faltípus | söpört szakasz a fal-polilinek ellen, 20 m-es rácsos térbeli indexszel; a fal csak a saját magassági sávjában (`y` … `y + heightM`) ütközik, így a felső szint korlátja az alsón nem |
| `distanceAhead(sA, sB)` | előre mért távolság körbefordulással, [0, L) | a rangsorhoz és az AI-hoz |
| `gatesCrossed(prevPos, currPos)` | az átlépett kapuk iránnyal és az áthaladás interpolált hányadával | a versenybíró bemenete (W09); az autó vonatkoztatási pontjának (W04 4.2) két egymást követő lépésbeli **helyzetéből** |

**Vetítés lépései:**

1. **Ablak:** az előző `s` ±30 m-es környezetének vízszintesen legközelebbi mintája.
2. **Finomítás** legfeljebb 4 lépésben, lépésenként legfeljebb 1 m-rel: `Δs = f / max(0,2; 1 − κ · oldaltávolság)`, ahol `f = (pos − C(s)) · T(s)` vízszintesen. A nevező nélkül a lépés a kanyar belső oldalán alig konvergál: 15 m-es sugárnál három lépés után már 4,8 m-rel beljebb 1 cm fölött marad a hiba; a nevezővel ugyanott 0,1 mm alatti.
3. **Újrakeresés:** ha a pont a jelenlegi szakasz pályahatárán 1,0 m-nél kijjebb van, vagy a szintkülönbség 2,5 m-nél nagyobb, a keresés a 20 m-es rácsból a teljes nyomvonalra kiterjed, de csak a pont magasságától 2,5 m-en belüli mintákra (a legalább 5 m-es szintkülönbség fele). Váltás akkor, ha a talált szakasz legalább 1,0 m-rel közelebb van; ilyenkor az újrakeresés-jelző igaz.
4. **Induláskor és visszahelyezéskor** a hívó az ismert `s` értéket adja hintnek (rajthely, kapu). Teljes keresés (`hint < 0`) csak hibakereső áthelyezésnél, ugyanazzal a szintszűréssel.

Az újrakeresés nélkül a vetítés beragad: aki egy hajtű két szára között átvág, annak a legközelebbi pontja az ablakon kívülre kerül, és a fizika a túlsó szár aszfaltján is füvet lát (P-03). A vetítés ugrása **nem haladás**: a rangsor és a kör csak kapuból nőhet (W09 4.1).

**Kapu-metszés:**

```
d0 = (P0 − G) · F      d1 = (P1 − G) · F        # G: a kapu középpontja; F: vízszintes haladási egységvektor
előre (+1):  d0 < 0 és d1 ≥ 0        hátra (−1):  d0 ≥ 0 és d1 < 0
hányad = d0 / (d0 − d1)              C = P0 + hányad · (P1 − P0)
érvényes: C oldaltávolsága a kapu fő- vagy boxági sávjában (4.7), és |C.y − G.y| ≤ 2,5 m
```

Példa: `d0 = −0,30 m`, `d1 = +0,20 m` → hányad 0,6 → az áthaladás a lépés eleje után 0,6 · 8,33 = 5,0 ms-mal. Ívhosszból nem számolható: a hajtűt átvágó autó vetülete egy lépésben a túlsó szárra ugrik, és az ugrás a kihagyott csúcskaput is átlépettnek mutatná.

Szabályok: minden hívás determinisztikus és allokációmentes (kimenő paraméterbe ír); a `hint` a hívónál tárolt állapot. A `wetness` és a `waterDepthMm` a kezdettől kitöltött: alapértékük 0 és 0, kivétel a pályaadatban rögzítetten nedves zóna (az `apex-test` nedves sávja); a W13 ugyanezekbe a mezőkbe ír, sémaváltás nélkül. Az UE-átváltó a `surfaceId` és a `wetness` párból képezi a saját felületnevét. A hívások helye a szimulációs lépésben a W02 rögzített sorrendje szerint: felület → jármű → ütközés → kapuk, tehát a `gatesCrossed` az ütközés **utáni** helyzetet kapja. A megjelenítés a `TrackQuery`-t csak olvasó felületként, a kompozíciós gyökértől kapja.

### 4.5. Pályageometria generálása

Eszköz: `npm run track:build -- <azonosító>`; a kimenet a W04 csővezetékébe megy (GLB, manifest, költségvetés), leírója `assets-src/track-piece/<azonosító>/asset.json`.

- **Úttest:** háromszögelt szalag, keresztirányban 6–8 szegmenssel; hosszirányban a szegmenshossz `clamp(√(0,16 · R), 1, 2)` m (`R` a helyi sugár), így a húr eltérése a középvonalon legfeljebb 2 cm vízszintesen — 9°-os dőlésnél a külső élen is 1 cm alatti magassághiba. Minden zóna-, rázókő- és dőlésváltás határán kötelező keresztmetszet van.
- **UV:** az első készlet méterben (keresztirány, ívhossz), hosszirányban úgy igazítva, hogy a körre egész számú csempe férjen (a W11 4 m-es csempéjénél az igazítás az oválon ≤ 0,08%), darabonként egész csempényi eltolással; a második készlet normalizált (0–1 keresztben, `s / L` hosszában) a nagyléptékű variációhoz (W11) és a nedvesség-textúrához (W13).
- **Darabolás és kvantálás:** a szalagok legfeljebb 250 m-es darabokban készülnek, közös, 1/256 m-es (3,9 mm) helyzetráccsal: 16 biten egy darab 256 m-t fed le, és a szomszédos darabok éle bitre egyezik. Egyetlen hálóban, 14 biten az ovál 1,2 km-es befoglaló méretén a rács 7,3 cm volna, amivel az 1 cm-es egyezés nem teljesíthető.
- **Rázókövek:** profil-keresztmetszet kihúzva a megadott szakaszokon; a profil minden töréspontján csúcs van, íves profilnál legalább 8 szegmens.
- **Kifutók és padkák:** szalagok a zónaadatokból.
- **Falak:** a fal-polilinek mentén kihúzott keresztmetszet típusonként (ebben a sprintben egyszerű alakkal; a végleges modulokat a W15 adja).
- **Rajtvonal és rajthelyek:** külön felületelemként.
- **Ütközési proxy** a kamerának (W08): leegyszerűsített fal- és korlátgeometria, a `boundaries` `heightM` magasságával.

A generált felület és a `surfaceAt` eredménye minden mintaponton, függőlegesen mérve 1 cm-en belül egyezik — ezt teszt bizonyítja a **csővezeték végén kapott, kicsomagolt GLB-n**, mert a fizika a lekérdezést, a szem a geometriát látja.

### 4.6. Zóna-foglalási térkép és validátor

Eszköz: `npm run track:validate -- <azonosító>`; azonosító nélkül minden kiadható pályára fut, a CI így hívja. A séma-, geometria- és zónaszabályoknak **egy** megvalósítása van (`sim/track`); az import és a parancssori eszköz ezt hívja, saját szabályt és küszöböt nem tart.

- A foglalt zóna az úttest, a rázókövek, a kifutók, a boxutca és a 2,0 m-es biztonsági sáv uniója; 0,5 m-es rácson sütve. A rács az előszűrő; a határcellákon pontos sokszög-metszés dönt.
- A környezeti elhelyezések (`environment.json`, W15–W16) minden eleme alaprajzzal (forgatott téglalap vagy sokszög), alsó éllel és magassággal rendelkezik.
- **Szabályok:**
  1. Alaprajz nem metszhet foglalt cellát. Egyetlen kivétel a **falhoz kötött elem** (korlát, betonelem, kerítés, gumifal): a fal azonosítójára hivatkozik (`boundaryId`), a fal-polilintől legfeljebb 1,0 m-re áll, és az úttest, a rázókő, a kifutó és a boxutca sávjába nem lóg be. A kivétel nélkül a W15 4.5 falvonal menti moduljai soha nem mennének át, mert a fal a kifutó szélén, tehát a biztonsági sávon belül áll.
  2. A pálya fölé nyúló elem (híd, kapu) csak `overTrack` jelöléssel, ütközési proxyval és legalább 6,0 m szabad magassággal megengedett (a legalacsonyabb pontja és az alatta lévő útfelület legmagasabb pontja között). A lábai külön alaprajzok `overTrack` nélkül. Felüljárónál ezért a szintkülönbség ≥ 6,0 m + a szerkezet vastagsága: 1,0 m-es szerkezetnél 7,0 m, nem a 4.2 szerinti 5 m.
  3. A kamera-folyosó szabad: a foglalt zóna fölött, az úttól mért 0–6,0 m-es magasságban az (1) falhoz kötött elemein kívül nincs geometria.
  4. Minden elem a **teljes nyomvonal minden szakaszához** mérve ellenőrzött, nem csak a legközelebbihez; kereszteződésnél szintenként.
  5. Proxy: minden elemnek, amelynek alaprajza a foglalt zóna szélétől 10 m-en belül kezdődik és alja 5 m-nél alacsonyabban van, kamera-proxyja van (a W08 követő karja 7,2 m, a söpört gömb 0,25 m, a ráhagyás 0,30 m, a többi tartalék); a falhoz kötött elemnek ütközési proxyja is. Magasság nélküli proxy hiba, nem alapérték; oszlopsor és kerítésmező egyetlen összefüggő proxy.
  6. A pályakamerák a foglalt zónán kívül, minden proxytól legalább 0,35 m-re állnak, és a követett szakasz mintapontjaira (10 m-enként, 1 m magasan) szabad a rálátásuk (W08 4.8).
- Sértés build-hiba az elem azonosítójával, a pálya `s` értékével és a távolsággal.
- Futásidőben **nincs** elhelyezés-javítás, tologatás vagy eldobás.

### 4.7. Időmérő adatok

A kapuk a középvonalra merőleges szakaszok, iránnyal. Sávjuk az úttest teljes szélessége, mindkét oldalon a rázókő szélességével és 1,0 m-rel (fél autószélesség) megtoldva: aki két kerékkel a rázókövön halad, szabályos, a vonatkoztatási pontja viszont már az útszélen kívül lehet — pontosan útszélességű kapunál a szabályos köre kiesne. A boxutca be- és kijárata közé eső minden kapunak **boxági sávja** is van a boxutca szélességében; nélküle a célvonalat a boxban átlépő autó köre nem zárható.

A validátor ellenőrzi: a kapuk sorrendje a haladás szerint szigorúan növekvő; két szomszédos kapu távolsága 100–400 m; a szektorhatárok kapura esnek; a rajthelyek a pályán belül, egymástól legalább 8 m-re hosszában és a célvonal mögött vannak; a boxutca be- és kijárata a határok bejelentett nyílásaira esik.

**Levágás-szabály:** ha két pálya-pont között az ívhossz legalább 50 m-rel hosszabb a légvonalnál, és a légvonalat nem keresztezi fal, akkor közéjük legalább egy kapunak kell esnie (10 m-es mintapárokon ellenőrizve). E nélkül a levágás nem mutatható ki: az `apex-test` egyenletes, 199 m-es kapuosztásánál a hajtű két szára között — ha nincs köztük fal — `s = 1640 m`-ről 1783 m-re átvágó autó 113 m-t nyer, és egyetlen kaput sem hagy ki. Az 50 m-nél kisebb nyereséget (sikán levágása) a W09 pályaelhagyás-szabálya kezeli.

**A `gatesCrossed` hat alapesete** (a QG-RACE-01 esetei a lekérdezés szintjén; a kör elfogadásáról a W09 dönt):

| # | Eset | Várt esemény |
|---|---|---|
| 1 | kihagyott kapu: a kapu síkját a sávon kívül lépi át | 0 esemény |
| 2 | rossz irány | egy esemény, −1 |
| 3 | dupla érintés: előre, hátra, előre, három lépésben | +1, −1, +1 a megfelelő lépésben |
| 4 | állás a kapuban: ráérkezik, 120 lépésig `d = 0`, továbbmegy | összesen egy esemény, +1, a ráérkezéskor |
| 5 | levágás a hajtű két szára között | a csúcs kapuja nem jelez |
| 6 | visszahelyezés utáni tiszta kör: az áthelyezés lépésében `prevPos = currPos` | az áthelyezéskor 0; utána minden kapu egyszer, sorrendben, +1 |

### 4.8. Ideális ív és sebességprofil v0

Offline generátor, két lépésben.

**Ideális ív:** a legkisebb összesített görbületű ív a pályaszélességen belül. Az `o(s)` oldaleltolás a következő feladat megoldása:

```
κ_ív ≈ κ + κ² · o + o″          # balra pozitív o és κ
minimalizálandó: Σ κ_ív² · Δs    feltétel: −(jobb szélesség − 1,6 m) ≤ o ≤ bal szélesség − 1,6 m
```

Az 1,6 m = fél autószélesség (1,0 m) + 0,6 m biztonság. A pontok szomszédaik középpontja felé húzása („simítás") **nem** ezt oldja meg: az a legrövidebb utat adja, amely a kanyar belső szélére tapad (P-07). Ellenőrző számok az `apex-test`-en: a legkisebb sugár a középvonalon 14,7 m, a legrövidebb úton 10,1 m, a legkisebb görbületű íven 18,5 m; a `gt3` v0 köridő a középvonalon 78,4 s, a legkisebb görbületű íven 72,1 s.

**Sebességprofil:** a görbületből és a járműosztály határaiból előre–hátra menettel (a kézikönyv 6.1 pontja szerint a fékezés visszafelé korlátoz): `v = min(v_max; √(a_oldal / |κ|))`, hátrafelé `v_i ≤ √(v_{i+1}² + 2 · a_fék · Δs)`, előre `v_{i+1} ≤ √(v_i² + 2 · a_gyors · Δs)`, zárt körön addig, amíg egy teljes kör már nem változtat. A határok v0-ban állandók; járműmodell ebben a sprintben még nincs, ezért a W06 4.9 célsávjainak óvatos széléből valók:

| Osztály | Oldal (m/s²) | Fék (m/s²) | Gyorsítás (m/s²) | Végsebesség (m/s) |
|---|---|---|---|---|
| `gt3` | 14,7 (1,5 g) | 13,4 (200 → 0 km/h 115 m) | 4,8 (0–200 km/h 11,5 s) | 77,8 |
| `formula` | 29,4 (3,0 g) | 20,6 (75 m) | 9,6 (5,8 s) | 88,9 |
| `hypercar` | 21,6 (2,2 g) | 16,2 (95 m) | 6,5 (8,5 s) | 91,7 |

Kimenet: `data/ai/speed-profiles/<pálya>.<osztály>.json`, sémával és generátor-verzióval; a W09 eszköze ugyanide, ugyanezzel a sémával írja a járműmodellből számolt v1 változatot. A v0 lassú kanyarban optimista, mert a leszorítóerő sebességfüggését nem ismeri — vezérlésre nem, a szellem-pont tesztjére való.

**Követelmény:** az ív minden mintán a megadott sávban marad; legkisebb sugara legalább a középvonalé; görbület-ugrása ≤ 0,02 1/m (4.2 szerint); az oldaleltolás változása ≤ 0,5 m méterenként; a profil szerinti köridő nem hosszabb a középvonalénál; a profil sehol nem kér a táblázatnál nagyobb lassulást vagy gyorsulást (tűrés 0,1%).

### 4.9. Kontrollpályák

- **`apex-oval` — Apex Oval** (alapvonal a rajthoz, fék- és kormánytesztekhez): két 800 m-es egyenes, két 180 m sugarú, 9°-ban döntött bal kanyar, 14 m szélesség; körhossz `2 · 800 + 2π · 180 = 2730,97 m`. A dőlés a kanyarok előtt és után 60 m-en épül fel (átlagosan 0,15°/m). A célvonal az egyik egyenes közepén van, így a 24 rajthely (8 m-enként, 196 m) az egyenesen fér el. 14 kapu 195,07 m-enként, 3 szektor. Boxutca a célegyenes külső oldalán, 60 km/h-s (16,67 m/s) korláttal, legalább 10 boxhellyel — a W10 boxszcenárióihoz.
- **`apex-test` — mérőpálya**, 12 m széles, egyetlen zárt hurok, körhossz 3383,8 m:

| Elem | Méret | Mire |
|---|---|---|
| főegyenes a célvonalon át | 1000 m, folytatásában további 71 m | gyorsítás, fék, lépcsős kormány |
| száraz és nedves sáv egymás mellett | 300 m; bal fél nedves (`wetness` 1, `waterDepthMm` 1,0), jobb fél száraz | nedves tapadás (W13); addig csak a két mező kitöltöttségét próbálja |
| szlalom-jelölések | 30 m-enként, 300 m-en | M-SLALOM |
| egységes rázókő-sáv | 200 m, jobb oldalon | M-KERB |
| állandó sugarú ívek | 150 m és 50 m sugár, 180°–180° | tartós kanyar; 1,5 g-vel 10,0 s, illetve 5,8 s |
| technikás hurok | 1597 m: 15 m sugarú hajtű, 50 m sugarú sikán, 220 m sugarú gyors ív | vetítés, levágás, ideális ív |

Teljes kör 50 és 150 m-en egy zárt hurokban önmetszés nélkül nem fér el, ezért a pálya féliveket ad; a több kört vagy 1 km-nél hosszabb egyenest kívánó manőver (M-SKID, M-TOP) a W06 végtelen sík próbafelületén (`pad-flat`) fut. A hajtű belső oldalán, a hajtű előtt és után 28 m-ig nincs fal, csak kavicságy (a két fal végét keresztfal zárja), és a hajtű csúcsán (`s ≈ 1712 m`) kapu áll — itt fut a levágás negatív tesztje valódi járművel is (W09). A mérési szakaszok `s` tartományai a pályafájlban, nevesítve állnak. A legkisebb sugár és a görbület-ugrás a 4.2 mérési módjával 14,7 m, illetve 0,0191 1/m: a pálya átmegy, de a küszöbhöz közel, ezért a hajtű nem szűkíthető.

Mindkettő paraméterekből generált (a generáló szkript és a paraméterek a repóban), saját névvel; a kontrollpontok köze ívben legfeljebb 12 m és legfeljebb 15° középponti szög.

### 4.10. Hibakereső megjelenítés

A W03 overlayén kapcsolható rétegek: középvonal `s`-jelölésekkel, határok, kapuk és szektorok, ideális ív a sebességprofil színezésével, foglalt zóna, rajthelyek, a `project` eredménye a kamera alatti pontra. Kód: `src/debug/track/`; a szürke-dobozos jelenet háttere középszürke, hogy a fekete-kép detektor ne a hiányzó eget mérje.

### 4.11. Költségvetés

| Elem | Korlát |
|---|---|
| `project` helyi kereséssel | ≤ 2 µs átlagban |
| `project` újrakereséssel | ≤ 3 µs átlagban |
| `surfaceAt` | ≤ 0,5 µs átlagban |
| `sweepWalls` fal közelében | ≤ 1 µs átlagban |
| `gatesCrossed` az összes kapura | ≤ 1 µs átlagban |
| Allokáció bármelyik hívásban | 0 |
| Sütött mintasor memóriája pályánként | ≤ 5 MB |
| Pálya közeli geometriája | a W04 4.6 táblázata szerint |

Az idők a D-REF gép processzorán, Node-ban értendők. Egy autó lekérdezései egy lépésben, falközelben, a W06 4.8 hét falsöprésével és két fizikai allépésével: `2 · 4 · (2 + 0,5) + 7 · 1 + 1 = 28 µs`; a pályahatáron túl, újrakereséssel `2 · 4 · (3 + 0,5) + 7 · 1 + 1 = 36 µs` — mindkettő a W06 4.12 autónkénti 40 µs-os keretén belül. 5 µs-os falsöpréssel a hét hívás egymaga 35 µs-ot vinne el.

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. A `sim/track` determinisztikus és allokációmentes. A legacy `tracks/tracks.json` csak olvasható. Hibás adatot nem javítunk csendben. A `main` ágon lévő első változat (2.2) kiindulás: ahol eltér a 4. fejezettől, a specifikáció az irányadó. A bizonyíték helye `game/evidence/W05/<kapu>/`.

**T-W05-01 — Séma és szemantikus validátor**
Cél: 4.1, 4.2 és 4.7 szabályai. Lépések: JSON-sémák (`track`, `surfaces`, `speed-profile`); szemantikus ellenőrzések külön, tesztelt függvényekként, egyetlen megvalósításban, amelyet az eszközök és az import is hív; `fullLap` jelölés és az `sEndM ≥ L` tiltása; előjel-szerződés tesztje; a görbület 4.2 szerinti mérése; hibás minták minden szabályra. Elfogadás: W05-G1 — a két kontrollpálya 0 hibával átmegy; minden szabálynak van hibás mintája, és az a várt szabálynévvel bukik.

**T-W05-02 — Geometriai könyvtár**
Cél: 4.2. Lépések: görbe-kiértékelés, ívhossz-tábla, vízszintes referenciájú keretek, dőlés; sütő a mintasorhoz (`N = round(L)`, kerekítés, zónaindex). Elfogadás: a W05-G3 ívhossz- és keret-része — analitikus görbén < 0,1%; keret-záródás ≤ 0,5°; emelkedő körön (100 m sugár, 10 m emelkedés, `bankDeg = 0`) az oldalirány függőleges összetevője ≤ 0,001.

**T-W05-03 — Legacy-import és karantén-jelentés**
Cél: 4.3. Lépések: JSON-olvasó; kivonatoló az `index.html` két adatsorához; forrásonkénti tengely-átváltás; lépték-megállapítás; validálás a közös szabályokkal; jelentés; jelöltek kiírása fiktív névvel; a `main` ágon lévő, valódi nevet tartalmazó jelöltek törlése és újragenerálása. Tiltás: a forrásfájlok módosítása; az `index.html` kódjának futtatása; automatikus „javítás"; jelölt hivatkozása a manifestben. Elfogadás: W05-G2.

**T-W05-04 — Lekérdező felület és térbeli index**
Cél: 4.4. Lépések: `project` ablakos kereséssel, görbülettel osztott finomítással, szintszűrt újrakereséssel; `surfaceAt` a mintánként sütött zónaindexből, `wetness` és `waterDepthMm` mezővel; `boundsAt`; `distanceAhead`; allokációmentes kimenő paraméterek; teljesítmény-mérés. Elfogadás: W05-G3 és W05-G5; a hajtűt átvágó próbapont (P-03) a túlsó száron 300 m-en át 1 cm alatti `s`-hibával vetül, szabályos körön pedig egyetlen újrakeresés sincs.

**T-W05-05 — Falak és söprés**
Cél: `sweepWalls` és a fal-adatmodell. Lépések: polilin-tárolás magassági sávval; 20 m-es rács; söpört kör–szakasz teszt; falszabályok a validátorban (4.2); a nyers erővel számolt eredménnyel egyező tesztek. Elfogadás: a W05-G3 söprés-része — 100 000 seedelt söprésből mind ugyanazt a falat adja, mint a nyers erős referencia, az ütközési hányad eltérése ≤ 10⁻⁹.

**T-W05-06 — Kapuk, szektorok, rajtrács, boxutca**
Cél: 4.7 adatai és a `gatesCrossed`. Lépések: kapu-metszés a két helyzetből, iránnyal, sávval, szinttel és interpolált hányaddal; boxági kapusávok; validátor-szabályok, köztük a levágás-szabály; a `main` ágon élő hívó (`game/src/sim/race/gates.ts`) átállítása az új hívásra — a fejléc könyvtárain kívüli egyetlen megengedett módosítás. Elfogadás: a QG-RACE-01 (infrastruktúra) hat esete a 4.7 táblája szerint. Külön egységteszt szintetikus helyzetpárral: egy lépésben két átlépett kapu helyes sorrendben (valódi autónál ez nem fordul elő: 100 m-es kapuközhöz 12 000 m/s kellene).

**T-W05-07 — Ideális ív és sebességprofil v0**
Cél: 4.8. Lépések: ív-generátor a 4.8 célfüggvényével; előre–hátra menet; `data/ai/speed-profiles/<pálya>.<osztály>.json` kiírása mindhárom osztályra; ellenőrzések a validátorban. Elfogadás: a 4.8 követelményének mind a hat feltétele mindkét kontrollpályán, mindhárom osztályra — a W05-G6 része.

**T-W05-08 — Pályageometria-építő**
Cél: 4.5. Lépések: szalag-háromszögelés görbület szerinti felbontással; rázókő, kifutó, fal, rajtvonal, kamera-proxy; a két UV-készlet; darabolás és közös helyzetrács; kimenet a W04 csővezetékébe; egyezés-teszt a lekérdezéssel a kicsomagolt GLB-n. Elfogadás: a két kontrollpálya geometriája a manifestben, a W04 4.6 költségvetésén belül (W04-G2 zöld); a W05-G3 felület-része.

**T-W05-09 — Zóna-validátor**
Cél: 4.6. Lépések: foglalt zóna sütése a boxutcával; alaprajz-metszés; falhoz kötött elemek kivétele; `overTrack`, proxy- és pályakamera-szabály; teljes nyomvonalra mért ellenőrzés; az `environment.json` sémája a W15-tel egyeztetve; hibás minták, köztük a legacy-hibát utánzó (tárgy a középvonalon; tárgy a pálya egy távoli, visszakanyarodó szakaszán). Elfogadás: W05-G4.

**T-W05-10 — Kontrollpályák**
Cél: 4.9. Lépések: generáló szkript paraméterekkel; `apex-oval` és `apex-test` adatfájlja; a mérési szakaszok nevesített `s` tartományai; a hajtű nyitott belső oldala és csúcskapuja; validálás; geometria-építés; rövid leírás a mérési szakaszokról. Elfogadás: W05-G1; a két körhossz a névlegestől ≤ 0,1%-kal tér el.

**T-W05-11 — Hibakereső rétegek és szürke-dobozos bejárás**
Cél: 4.10 és a körbejárás. Lépések: overlay-rétegek; egyszerű, a középvonalat állandó eltolással követő kamera (a W08 előtt csak erre a tesztre); az `SC-TRACK-FLY` szcenárió (teljes kör, 2 m magasan, rögzített lépésközzel) a W03 körbejáró harness-ében mindkét kontrollpályán. Elfogadás: QG-STAB-02 a szürke-dobozos pályákon; a 4.10 mind a hét rétege ki- és bekapcsolható, konzolhiba nincs.

## 6. Kódminőségi elvárások

- A geometriai könyvtár megjelenítő nélkül, Node-ban fut; a tesztek analitikus referenciákhoz hasonlítanak.
- A validátor szabályai egyenként nevezett, önállóan tesztelt függvények; az üzenet megadja a pálya azonosítóját, a szabály nevét, az `s` értéket és a mért, illetve elvárt mennyiséget. Küszöb egyetlen helyen áll (`sim/track` szabálytábla); az eszközök onnan olvassák.
- A sütött adat és a forrás hash-e a kimenetben szerepel; elavult sütés build-hiba. A hash a kerekített mintasorra szól, rögzített Node-verzióval (W01).
- A lekérdezések forró útvonalán nincs allokáció, tömbliterál, lezárás.
- Minden mértékegység a mezőnévben szerepel (`widthLeftM`, `bankDeg`, `speedMps`).
- A pályaadatban nincs megjelenítési vagy fizikai „hangoló" szám magyarázat nélkül.

## 7. Tesztterv

**1. Statikus:** típus, lint, sémák; a `sim/track` nem importál megjelenítést.

**2. Egységtesztek**
- Ívhossz: 100 m sugarú, 16 kontrollpontos kör kerülete (628,32 m) 0,1%-on belül; klotoid-szakasz hossza ugyanígy; ismételt kontrollpont hibát ad, nem NaN-t.
- Keretek: nincs csavarodás síkgörbén; emelkedő körön `bankDeg = 0` mellett nincs hamis dőlés (4.2); záródás ≤ 0,5°; +9° dőlésnél 14 m szélességen a bal él 14 · sin 9° = 2,19 m-rel magasabb a jobbnál.
- Előjelek: az `apex-oval` bal kanyarjában `κ > 0`, `bankDeg = −9`, a bal él az alacsonyabb.
- `project`: véletlen (`s`, oldaltávolság) → pozíció → vissza, a visszakapott világhelyzet 1 cm-en belül, a `|κ · oldaltávolság| ≤ 0,8` tartományban (ezen túl a vetítés matematikailag sem egyértelmű); ablakos és teljes keresés egyezik; hajtű-átvágás után nem ragad be (P-03); 7 m-es szintkülönbségű nyolcas próbapályán alul és felül végighaladó pont egyszer sem vált szintet.
- `surfaceAt`: sík, döntött és rázóköves keresztmetszet várt magassága és normálja; elsőbbségi sorrend; teljes körös kifutó minden `s`-nél él (P-06); alapértékként `wetness = 0`, `waterDepthMm = 0`, az `apex-test` nedves sávjában 1 és 1,0.
- `sweepWalls`: egyezés a nyers erős számítással; érintő söprés; sarokpont; felső szinti korlát az alsó szinten haladót nem érinti.
- `gatesCrossed`: a 4.7 hat alapesete, a boxági kapusáv, a célvonal-körbefordulás és a 0,6-os hányad példája.
- Validátor: minden szabályhoz hibás minta — önmetszés, 10 m-es sugár, 0,02 1/m fölötti görbület-ugrás, 6 m-es szélesség, 15%-os emelkedő, 20 m-re fekvő párhuzamos szakaszok, 3 m szintkülönbségű bejelentett kereszteződés, a `meta` irányával ellentétes pontsorrend, felcserélt kapusorrend, 450 m-es kapuköz, kapun kívüli szektorhatár, boxági sáv nélküli kapu, 23 rajthely, rajthely a pályán kívül és a célvonal előtt, 4 m-es rajthely-köz, nyílás nélküli boxkijárat, úttestre lógó és önmagát metsző fal, kapu nélkül levágható hajtű, fordított dőlés, 1°/m-es dőlésváltás, `sEndM ≥ L`, függőleges lépcsőjű rázókő, 1 m-es biztonsági sáv.
- Zóna-validátor: tárgy az úttesten; tárgy a biztonsági sávban; falhoz kötött elem a fal mentén (átmegy) és a kifutóba lógva (bukik); 5,9 m-es híd (bukik); 6,0 m-es híd proxyval (átmegy); híd úttesten álló lábbal; tárgy egy távoli szakaszon; hiányzó kamera-proxy; pályakamera a foglalt zónában.
- Ideális ív: a 4.8 hat feltétele; a legrövidebb utat adó simítás mint hibás minta a mérőpályán bukik.
- Sebességprofil: egyenes–kanyar–egyenes próbapályán, 60 m/s-ról 20 m/s-ra 13,4 m/s²-tel a fékpont (60² − 20²) / (2 · 13,4) = 119,4 m-rel a kanyar előtt van, ± 1 mintával.
- Import: a két forrás ellentétes `y` tengelye — ugyanaz az aszimmetrikus próbahurok mindkét formátumban ugyanazt a körüljárást adja; valódi nevet tartalmazó jelölt bukik.

**3. Determinisztikus szcenáriók**
- Egy „szellem-pont" 120 Hz-en végigmegy az ideális íven a profil sebességével mindkét kontrollpályán, mindhárom osztállyal: a haladás szigorúan monoton, minden kapu pontosan egyszer, sorrendben, +1 iránnyal, a köridő és a lépésenkénti állapot hash-e két futásban bitre azonos.
- Seedelt véletlen pályák (tulajdonság-alapú teszt, 200 pálya): a validátoron átmenő pályákon a `project` oda-vissza pontossága tartja a küszöböt; legalább 50 pálya átmegy, különben a futás érvénytelen.

**4. Integráció:** pályaadat → sütés → geometria-építés → W04 csővezeték → betöltés → megjelenítés a hibakereső rétegekkel.

**5. Böngészős füstteszt:** mindkét kontrollpálya betölt és megjelenik; konzolhiba nincs; a `dist` nem tartalmaz `_candidates` útvonalat és `cand-` kezdetű azonosítót.

**6. Képernyős teszt:** `SC-TRACK-FLY` körbejárás a fekete-kép detektorral mindkét pályán (CI-ben funkcionálisan; D-REF gépen a tulaj futtatja az arany-képekhez és a W05-G5-höz).

**7. Kézi próba:** a tulaj a hibakereső rétegekkel végignézi a két pályát egy előre kitöltött listával: 14, illetve a mérőpálya leírásában megadott számú kapu; 3 szektor; 24 rajthely a célvonal mögött; a hajtű csúcsán kapu, belső oldalán nincs fal; a nedves sáv a bal oldalon. Eltérés = hibajegy.

## 8. QA-kapuk

**Belépési kapuk:** W02 és W04 kilépési kapui; a T-W05-11 előtt a W03 QG-STAB-02 és W03-G6 kapuja (a körbejárás az ottani harness-t és detektort használja).

**Kilépési kapuk:**

| Kapu | Mérőszám | Küszöb | Mérés | Bizonyíték |
|---|---|---|---|---|
| QG-CODE-02 | lefedettség a `sim/track` alatt | ≥ 85% sor, ≥ 75% ág | `npm run gate -- QG-CODE-02 --sprint W05` | `evidence/W05/QG-CODE-02/` |
| QG-RACE-01 (infrastruktúra) | a 4.7 hat alapesetének eseménysora | 6/6 a 4.7 táblájának várt eseménysora: az 1–5. hibás eset így elutasítható, a 6. pozitív kontroll elfogadható (az ítéletet a W09 adja) | `npm run gate -- QG-RACE-01 --sprint W05` | `evidence/W05/QG-RACE-01/` |
| QG-STAB-02 | közel fekete és jelzőszínű képpontok a szürke-dobozos körbejárás minden 10. képkockáján, a középső mezőben | mintánként ≤ 2% közel fekete; 10% fölött P0; jelzőszín 0% | `npm run gate -- QG-STAB-02 --sprint W05 --scenario SC-TRACK-FLY --track apex-oval`, majd `--track apex-test` | `evidence/W05/QG-STAB-02/<pálya>/` |
| W05-G1 | a két kontrollpálya séma-, geometria- és időmérő-validálása | 0 hiba; és minden szabály hibás mintája a várt szabálynévvel bukik | `npm run gate -- W05-G1 --sprint W05` (benne `track:validate`) | `evidence/W05/W05-G1/` |
| W05-G2 | legacy-import jelentés | mind a 31 pálya (27 + 4) PASS/FAIL az okokkal, vagy a négy `index.html`-pályánál indokolt „jelölten kihagyva" sor; 0 valódi név a jelöltekben; 0 jelölt a `dist`-ben | `npm run gate -- W05-G2 --sprint W05` (benne `track:import-legacy`) | `evidence/W05/W05-G2/` |
| W05-G3 | lekérdezés-pontosság | ívhossz < 0,1%; keret-záródás ≤ 0,5°; oda-vissza < 1 cm; felület vs. kicsomagolt geometria < 1 cm 10 000 seedelt ponton pályánként; 100 000 söprés eltérés nélkül; hajtű-átvágás és kereszteződés után 0 rossz szakasz | `npm run gate -- W05-G3 --sprint W05` | `evidence/W05/W05-G3/` |
| W05-G4 | zóna-validátor | minden hibás minta megfogva, minden megengedett minta átengedve; a kontrollpályákon 0 sértés | `npm run gate -- W05-G4 --sprint W05` | `evidence/W05/W05-G4/` |
| W05-G5 | lekérdezések költsége és allokációja | a 4.11 táblázat szerint; hívásonként 10⁶ mérés bemelegítés után, öt futás mediánja | `npm run gate -- W05-G5 --sprint W05 --profile D-REF`, Node-ban, a tulaj gépén | `evidence/W05/W05-G5/` |
| W05-G6 | ideális ív és determinisztikus bejárás | a 4.8 hat feltétele teljesül; a szellem-pont haladása monoton, minden kapu egyszer, sorrendben; a köridő és az állapot hash-e két futásban azonos | `npm run gate -- W05-G6 --sprint W05` | `evidence/W05/W05-G6/` |

A W05-G5 időértéke CI-ben **NOT RUN** (a futtató gépe nem referencia); ott csak a 0 allokáció bukhat. Amíg a tulaj nem futtatja, a sprint **HOLD**. Az `evidence/…` út a `game/` alatt értendő; a `result.json` build-azonosító nélkül érvénytelen.

A W05-G2 nem követeli, hogy minden legacy pálya átmenjen — azt követeli, hogy mindegyikről tudjuk, miért megy át vagy miért nem.

## 9. Nulla-regresszió ellenőrzőlista

Minden korábban PASS kapu újrafut, kivétel nélkül (`npm run gate -- all --sprint W01` … `--sprint W04`); ami a tulaj gépét kívánja, az a mérésig HOLD.

- [ ] W01: QG-CODE-01, QG-BUILD-01 (a sütött mintasorral és a pályageometriával együtt is bitre azonos), QG-STAB-01, W01-G1…G4. A W01-G5 a befagyasztott legacy egyszeri mérése, nem az új kód kapuja: itt csak a megléte ellenőrzött.
- [ ] W02: QG-SIM-01, QG-SIM-02, QG-CODE-02, QG-CODE-03, W02-G1…G4.
- [ ] W03: QG-STAB-01, QG-STAB-02 (`SC-CALIB-FLY`), QG-STAB-04, QG-PERF-01 (D-REF és M-REF), W03-G1…G6.
- [ ] W04: QG-LOAD-02 (asset-rész, D-REF), QG-LEGAL-01, QG-MEM-02, W04-G1…G5.
- [ ] Az SC-DET-01 hash-naplója változatlan.
- [ ] A kalibrációs jelenet arany-képei változatlanok.
- [ ] Új arany-referenciák: a szellem-pont köridő-hash-e mindkét kontrollpályán; a két pálya sütött mintasorának hash-e. A pályaadat vagy a lekérdezés módosítása viselkedésváltozás: külön PR, a régi és az új hash-sel és az ok megnevezésével.
- [ ] A `selftest:gates` bővült: séma-, geometria-, kapu- és zóna-sértő minták; valódi nevet tartalmazó jelölt; `_candidates` a csomagban; megjelenítési import a `sim/track` alatt.
- [ ] A `tracks/tracks.json`, az `index.html` és minden legacy útvonal érintetlen: 0 változás a `699b8be` óta (W01-G3, `legacy-untouched` feladat).
- [ ] A manifest költségvetés-ellenőrzője (W04-G2) a pályageometriára is fut.

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| A legacy pályák léptéke és képaránya nem igazolható | hibás hossz, torz arányok | a jelentés jelzi; legacy vonal kiadott pályába nem kerül |
| A kereszteződő pályán a helyi keresés rossz szakaszt választ | fizikai és rangsor-hiba | folytonosság + 2,5 m-es szintszűrés; külön tesztpálya; a W16 előtt nem kerül ki kereszteződő pálya |
| A vetítés a pályát átvágó autónál a régi szakaszon marad | az aszfalton haladó autó füvet „érez" | szintszűrt újrakeresés (4.4); a hajtű-átvágás a W05-G3 része |
| A generált geometria és a lekérdezés eltér | „lebegő" vagy „süllyedő" autó | az 1 cm-es egyezés kapu, a csővezeték végén, kvantálás után mérve |
| A rázókő-profil túl durva a 120 Hz-es lépéshez | instabil felfüggesztés (W06) | a keresztmeredekség ≤ 25%, a be- és kifutás 2,0 m (4.1), a validátor ellenőrzi; a W06 M-KERB manővere visszajelez |
| A zóna-rács felbontása kevés | át nem fogott sértés | 0,5 m-es rács + pontos sokszög-metszés a határcellákon |
| A helyzet-alapú `gatesCrossed` eltér a `main` ág ívhossz-alapú hívásától | a W09 első változata nem fordul | a hívó (`sim/race`) átállítása a T-W05-06 PR-jának része; a W09 negatív tesztjei ugyanott futnak |

**Visszaállás:** a pályarendszer új modul; a W01–W04 kapui függetlenek tőle.

1. **Hibás pályaadat:** a validátoron megbukik, így nem jut a játékba. Javításig a `track.json` előző változata áll vissza (`git revert` a pálya commitjára), majd `npm run track:build -- <azonosító>` és `npm run track:validate -- <azonosító>`; a sütött hash az arany-referenciával egyezzen.
2. **Hibás lekérdezés vagy építő:** a beolvasztó commit `git revert`-tel visszavonva, a `sim/track`, a `tools/track`, a sémák és a sütött adat együtt; utána `npm run gate -- all --sprint W04` PASS.
3. Régi és új megoldás kapcsoló mögött egyszerre nem marad a kódban.

## 11. Leadandók és Definition of Done

**Leadandók:** sémák (`track`, `surfaces`, `speed-profile`) és egyetlen validátor; geometriai könyvtár; `sim/track` lekérdező felület (`TrackQuery`); import-, építő- és validáló eszközök; `data/surfaces.json`; az `apex-oval` és az `apex-test` adatai, geometriája és v0 sebességprofiljai; legacy-import jelentés és a kiadásból kizárt jelöltek; hibakereső rétegek; az `SC-TRACK-FLY` szcenárió; `game/evidence/W05/`.

**Átadott felületek:** `TrackQuery` és felület-szorzók (W06, W13), falak és nyílások (W06), kamera-proxyk magassággal és `cameras` blokk (W08, W20), kapuk, rajthelyek, ideális ív, v0 profil (W09), boxutca-adat (W10), pálya-UV (W11, W13), zóna-validátor és `environment.json`-séma (W15, W16), pályaséma, görbület-mérési mód és validálási szabályok (U03).

**Kész, ha:**

- [ ] a T-W05-01…11 lezárva, bizonyítékkal; a 2.2 táblázat P-01…P-09 sora lezárva;
- [ ] QG-CODE-02, QG-RACE-01 (infrastruktúra), QG-STAB-02 mindkét kontrollpályán, W05-G1…G6 **PASS** (a W05-G5 a tulaj gépén; addig a sprint HOLD);
- [ ] a 9. fejezet listája kipipálva;
- [ ] a `plans/README.md` állapottáblája frissítve.

## 12. Függelék

### 12.1. Típusvázlatok

```ts
interface TrackSample {
  readonly sM: number;
  readonly pos: Vec3; readonly tangent: Vec3; readonly normal: Vec3; readonly binormal: Vec3;
  readonly curvaturePerM: number;
  readonly widthLeftM: number; readonly widthRightM: number;
  readonly bankRad: number;
}

interface Projection {
  sM: number; lateralM: number;          // balra pozitív
  sampleIndex: number; heightAboveM: number;
  reacquired: boolean;                   // a lépésben újrakeresés váltott szakaszt
}

interface SurfacePoint {
  heightM: number;
  normalX: number; normalY: number; normalZ: number;
  surfaceId: number;
  wetness: number;                       // 0…1; W05: 0 vagy a zóna rögzített értéke, W13: élő
  waterDepthMm: number;                  // ugyanígy
}

interface Bounds {                       // bal pozitív, jobb negatív
  leftM: number; rightM: number;         // az úttest széle
  limitLeftM: number; limitRightM: number;   // úttest + rázókő
  wallLeftM: number; wallRightM: number;     // fal; ha nincs, ±∞
}

interface WallHit {
  fraction: number;                      // 0…1 a söprés mentén
  pointX: number; pointY: number; pointZ: number;
  normalX: number; normalY: number; normalZ: number;
  wallType: string; restitution: number; friction: number;
  boundaryId: string;
}

interface GateCrossing {
  gateIndex: number; sM: number;
  direction: 1 | -1; fraction: number;   // hányad a lépésen belül
  viaPit: boolean;
}

interface TrackQuery {
  readonly lengthM: number;
  project(pos: Vec3, hintM: number, out: Projection): void;   // hintM < 0: teljes keresés
  surfaceAt(sM: number, lateralM: number, out: SurfacePoint): void;
  boundsAt(sM: number, out: Bounds): void;
  sweepWalls(from: Vec3, to: Vec3, radiusM: number, out: WallHit): boolean;
  distanceAhead(fromS: number, toS: number): number;
  gatesCrossed(prevPos: Vec3, currPos: Vec3, out: GateCrossing[]): number;   // darabszám, hányad szerint rendezve
}
```

### 12.2. A három útvonal

| Útvonal | Ki használja | Mi van benne |
|---|---|---|
| Fizikai úttest | járműfizika (W06), kamera (W08) | szélesség, magasság, dőlés, felület, falak |
| Haladási vonal | versenybíró (W09), rangsor, visszahelyezés | `s`, kapuk, szektorok, rajtrács, boxutca |
| Ideális ív | AI (W09–W10), segédvonal a HUD-on | oldaleltolás; a sebességprofil osztályonként külön fájl |

A három külön adat; egyik változása nem írja át csendben a másikat. Az aszfalt modellje (a szem számára) a fizikai úttestből **generált**, nem fordítva.

### 12.3. Miért build-időben

A legacy futásidőben próbálta „megjavítani" az úttestre került elemeket. Az új szabály: a hibás elhelyezés **adathiba**, amelyet a build megfog, megnevez, és a tartalom készítője javít ki. Így a játékos gépén soha nem fut olyan kód, amelynek az a dolga, hogy egy épületet letoljon az útról.

### 12.4. Ellenőrző számpéldák

Az egységtesztek várt értékei; a mért sorok a `main` ág (`699b8be`) pályaadatán, a 4. fejezet képleteivel számolva.

| Mennyiség | Számítás | Érték |
|---|---|---|
| `apex-oval` körhossz | 2 · 800 + 2π · 180 | 2730,97 m |
| kapuköz, 14 kapu | 2730,97 / 14 | 195,07 m |
| rajtrács hossza, 24 hely | 12 + 23 · 8 | 196 m (400 m egyenes áll rendelkezésre) |
| dőlés szintkülönbsége | 14 · sin 9° | 2,19 m |
| hajtű legnagyobb szélessége, R = 15 m | 2 · 15 > 2 · w + 4 | w < 13 m |
| hamis dőlés tiszta párhuzamos átvitelnél | 10 m / 100 m = 0,1 rad | 5,7° (mért: 5,72°) |
| húrhiba a legszűkebb ívben, R = 12 m | L = √(0,16 · 12) = 1,39 m; L² / (8 · R) | 2,0 cm vízszintesen |
| helyzetrács egy hálóban, 14 bit | 1198 m / 16 383 | 7,3 cm |
| helyzetrács 250 m-es darabban, 16 bit | 256 m / 65 536 | 3,9 mm |
| féktáv a v0 profilban, `gt3`, 60 → 20 m/s | (3600 − 400) / (2 · 13,4) | 119,4 m |
| kapu-hányad | −0,30 / (−0,30 − 0,20) | 0,6 → 5,0 ms |
| levágás nyeresége, `apex-test` hajtű | (1783 − 1640) − 30 | 113 m |
