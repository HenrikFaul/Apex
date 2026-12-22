# W09 — Versenylogika és AI v1: versenybíró, rajt, körök, AI sebességprofillal

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | Web |
| Előfeltétel | W05 (kapuk, ideális ív), W06 (járműmodell), W07 (parancs- és segédréteg, rajtzár-bemenet); a rajthoz W03 (`RENDER_READY`) |
| Érintett könyvtárak | `game/src/sim/race/**`, `game/src/sim/ai/**`, `game/data/race/**`, `game/data/ai/**`, `game/tools/speed-profile/**`, `game/tests/**`, `game/src/debug/**` |
| Tiltott területek | a legacy; a `sim/vehicle` és `sim/tire` módosítása; AI-specifikus fizikai paraméter vagy tapadás-szorzó |
| Kapcsolódó hibák | DEF-008, DEF-018, DEF-019 |
| Kapcsolódó kapuk | QG-AI-01, QG-RACE-01, QG-SIM-01 (teljes mezőnnyel); sprintkapuk: W09-G1…G5 |
| Átvett elemek | a legacy AI féktáv-előretekintésének gondolata és a mezőny-változatosság (eltérő képességű ellenfelek) — újraírva; a HUD-torony adatigénye |
| Közös szabályok | `plans/KOZOS_ALAP.md`, `plans/SPRINT_TERKEP.md` W09 szakasza; a kézikönyv 6. fejezete |

## 1. Cél és eredmény

**Cél:** hiteles versenybíró, amely egyedül dönt rajtról, körről, sorrendről és célba érésről — és egy mezőny, amely **ugyanazzal a fizikával** vezet, mint a játékos, megbízhatóan körbeér, és nem csal.

**Mérhető eredmények:**

1. Húszautós, ötkörös determinisztikus futam mindkét kontrollpályán: nulla beragadt autó, nulla teleport, minden kör érvényes (QG-AI-01).
2. A körérvényesítés negatív tesztjei (kihagyott kapu, rossz irány, dupla érintés, állás a kapuban, levágás) mind helyesen elutasítva (QG-RACE-01).
3. A rajtengedélyt kizárólag a versenybíró adja, szimulációs időben, előmelegített jelenetre; a köridő-mérés pontossága 1 ms-on belüli.
4. Az AI köridejét a játékos helyzete nem befolyásolja (nincs gumiszalag), és a magasabb képességű AI bizonyíthatóan gyorsabb.
5. Ugyanaz a futam három futásban és 30/60/144 FPS megjelenítés mellett bitre azonos.

**Nem cél:** előzési taktika és védekezés mélysége, boxkiállás, gumi és üzemanyag (W10); HUD (W17 — itt az adatszerződés készül el).

## 2. Kiinduló állapot

- **A rajt a megjelenítéshez és időzítőkhöz kötött.** A visszaszámláló fali órája az első képkocka előtt indul ([index.html:43367] `mode="countdown";countdownT=3.6;_cdArm();syncTouch();`, [index.html:38579] `function _cdArm(){_cdEnd=performance.now()+3600;_cdPauseAt=0;`), elakadó képkockáknál egy időzítő kényszeríti a rajtot ([index.html:38582] `if(!_P0DESK_OFF)_cdWatch=setTimeout(()=>{if(mode==="countdown"&&!document.hidden)_cdForceGo("watchdog");},6000);}`), és a „RAJT!" felirat 0,6 másodperccel a tényleges indulás előtt jelenik meg ([index.html:44577] `const c=Math.ceil(countdownT-.6);`) (DEF-008).
- **Az AI más fizikával megy.** Saját, sínen futó lépése van ([index.html:39811] `function stepAI(ai, dt) {`), saját tempó- és tapadás-kalibrációval ([index.html:39825] `const pace = ai.skill * cfg.ai / 0.97;`), és a végsebességét a játékostól mért távolság módosítja — gumiszalag: [index.html:39836] `vTop *= 1 + clamp((-rel - 120) / 1400, -0.012, 0.018);` (DEF-018).
- **A körszámlálás nem védett.** A kör elfogadása pusztán a haladási értékből adódik: [index.html:39646] `if(lapNow>p.lap&&p.progress>0){`, a futam vége pedig a játékos lépéséből hívódik: [index.html:39652] `if(p.lap>cfg.laps)finishRace();` (DEF-019).
- **Az állapot egy sztring:** [index.html:38572] `let mode="menu",raceGroup=null,player=null,ais=[],entries=[];`.

**Tanulság (a kézikönyv 6. fejezete):** a spline nem versenyző; a számláló grafikája csak megjelenítés; a rangsor ne világbeli távolságból, hanem igazolt kapu-áthaladásokból álljon; a nehézség ne rejtett tapadásból jöjjön.

## 3. Hatókör

**Benne van:** versenybíró (munkamenet, rajtprocedúra, időmérés, körérvényesítés, rangsor, célba érés, eredmény, pályaelhagyás, büntetés, visszahelyezés, helyi sárga zászló); rajtrács-kezelés; sebességprofil-generátor v1; AI-vezető (ívkövetés, hosszirányú szabályozás, ütközéskerülés, egyszerű előzés egyenesben, visszatérés, rajt, nehézség); futam-szcenáriók és negatív tesztek; futamnapló; hibakereső rétegek; adatszerződés a HUD felé.

**Nincs benne:** taktikai előzés és védekezés, hibamodell, box, gumi/üzemanyag/sérülés (W10); időjárás-függő viselkedés (W13).

## 4. Műszaki specifikáció

### 4.1. Versenybíró (`sim/race`)

A versenybíró az **egyetlen** forrása a rajtnak, a köröknek, a sorrendnek és az eredménynek. A UI, a HUD, a hang és az AI csak olvassa.

**Munkamenet-állapotok:** `Grid` → `Lights` → `Green` → `Checkered` → `Finished`. Kapcsolat az alkalmazás állapotgépével (W02): a `GRID_READY` és a `RENDER_READY` után indul a `Lights`; a lámpák kialvása adja a `LIGHTS_OUT` eseményt; az utolsó besorolt autó után a `RACE_FINISHED`.

**Rajtprocedúra** (minden idő szimulációs lépésben mérve):

1. Az autók a rajthelyeken, a hajtás tiltva (`driveEnabled = false`), a fék tartja őket; 1,0 s nyugalmi idő.
2. Öt piros lámpa egyenként, 1,0 másodpercenként.
3. Tartás 0,8–2,2 s között, seedelt véletlennel (a „race" folyam).
4. Lámpák ki → `LIGHTS_OUT`, `driveEnabled = true`.

**Korai rajt:** ha egy autó a lámpák kialvása előtt 0,3 m-nél többet mozdul a rajthelyéről, büntetést kap (alapértelmezés: +5 s). A játékos motort pörgethet, de hajtónyomaték nem jut a kerekekre.

**Időmérés:** a W05 `gatesCrossed` hívására épül. Autónként egy „következő várt kapu" mutató. Áthaladás akkor érvényes, ha a kapu a várt kapu, az irány előre mutat, és korábban nem volt elfogadva ebben a körben. Az áthaladás ideje a lépés idején belül interpolált (`t = t_lépés_eleje + hányad · dt`), így a köridő pontossága a lépésköznél finomabb.

**Körérvényesítés:**
- Kihagyott kapu: a mutató a kihagyott kapun marad; az autó haladása „befagy" (a rangsorban az utolsó érvényes kapunál áll), a játékos „kihagyott ellenőrzőpont" jelzést kap; a kör csak a hiányzó kapu pótlásával folytatható.
- Rossz irányú áthaladás, visszafelé haladás: nem számít, „rossz irány" jelzés 2 s után.
- Állás a kapu vonalán, oda-vissza mozgás: az első érvényes áthaladás számít, a többi nem.
- A célvonal a 0. kapu: kör akkor zárul, ha előtte az összes kapu sorrendben megvolt.

**Pályaelhagyás:** ha mind a négy kerék a pálya szélén és a rázókövön kívül van 0,5 s-nál tovább, és az autó közben helyet vagy időt nyer (a szakaszidő jobb a saját legjobbjánál), figyelmeztetés; a harmadik után +5 s. A „Könnyű" szabálycsomagban kikapcsolva.

**Rangsor:** rendezés (befejezett körök, utolsó érvényes kapu indexe, a kapu utáni megtett út) szerint; egyenlőségnél a korábbi áthaladási idő. Világbeli távolság nem szerepel benne — kereszteződő pályán sem keveredhet a sorrend. Frissítés lépésenként olcsón (csak a változó autókra).

**Különbségek:** az időkülönbség a vezetőhöz ugyanazon a kapun mért áthaladási idők különbsége; körhátránynál körszám.

**Célba érés:** a vezető utolsó körének zárásakor `Checkered`; a többi autó a következő célvonal-áthaladásakor végez; időkorlát a vezető célba érése után (a legjobb köridő 1,5-szerese), utána a rangsor szerint besorolás. A célba ért autó eredménye **befagy**. Eredménytábla: helyezés, összidő vagy hátrány, legjobb kör, büntetések.

**Visszahelyezés:** kérésre az autó az utolsó érvényes kapunál, az ideális íven, állóhelyzetből folytat; 2 s-ig nem ütközik (átlátszóan jelölve), utána szilárd. Az AI ugyanezt a szabályt használhatja végső esetben — de ez a tesztekben hibának számít (QG-AI-01).

**Helyi sárga zászló:** ha egy autó a pályán 2 s-nál tovább 5 m/s alatt van, a szektorában sárga; a HUD jelzi, az AI lassít és nem előz a szakaszon.

**Események** az eseménybuszon: `LightOn`, `LightsOut`, `JumpStart`, `GateCrossed`, `SectorCompleted`, `LapCompleted` (érvényességgel), `PositionChanged`, `PenaltyIssued`, `FlagChanged`, `CarFinished`, `RaceFinished`.

### 4.2. Rajtrács

A rajthelyek a pályaadatból (W05). A sorrend a munkamenet beállítása (alapértelmezés: képesség szerint, a játékos a mezőny hátsó harmadában; választható). Az autók lehelyezés után nyugalomba kerülnek (a W06 M-REST feltétele), csak ezután indulhat a procedúra.

### 4.3. Sebességprofil-generátor v1

A W05 v0 profilját pontosítja: a határokat nem becsült állandókból, hanem a **tényleges járműmodellből** veszi.

1. A manőver-tesztpaddal (W06) osztályonként kimérjük a teljesítmény-burkot: a legnagyobb gyorsulás, lassulás és oldalgyorsulás a sebesség függvényében, valamint ezek kombinációja (súrlódási burok).
2. Az ideális ív mentén a kanyarsebesség a görbületből és az oldalgyorsulás-burokból; hátrafelé menet a fékezési burokkal, előre menet a gyorsítási burokkal.
3. Kimenet: sebesség mintánként, a várható köridő és a szektoridők.

Ellenőrzés: az AI 100%-os képességgel futott köre a profil jósolt köridejétől legfeljebb 3%-kal tér el (W09-G3).

### 4.4. AI-vezető (`sim/ai`)

Az AI **parancsot** ad (`DriverCommand`), amely ugyanazon a segédrétegen (W07: blokkolásgátló és kipörgésgátló) át jut a járműhöz, mint a játékosé. Nem mozgatja a kocsit, nem teleportál, nem kap tapadás-többletet.

**Ívkövetés:**

```
s          = a kocsi vetülete az ideális ívre (helyi keresés az előző s körül)
L          = clamp(v · t_előre, L_min, L_max)          t_előre = 0,6–0,9 s
cél        = az ív pontja az s + L ívhosszon (körbefordulással) + oldaleltolás
(x, y)     = a cél a jármű keretében (x előre, y oldalra)
κ          = 2·y / (x² + y²)                           tiszta követés görbülete
δ          = atan(κ · tengelytáv) + k_oldal · e_oldal / max(v, v_min)
kormány    = clamp(δ / δ_max, −1, 1)
```

Az előretekintés **ívhosszban** értendő — a kézikönyv 6.1 pontja szerint a spline-kulcs és az ívhossz keverése hiba. Példa az ellenőrzéshez: 4927 m-es körön `s = 4920 m`, `L = 25 m` → a cél 18 m-nél van.

**Hosszirányú szabályozás:** célsebesség = profil(s) × képesség-szorzó; előrecsatolás a profil gyorsulásából + arányos–integráló tag a sebességhibára, telítésvédelemmel (hogy hosszú padlógáz után a fék ne késsen); gáz és fék közti váltás hiszterézissel.

**Ütközéskerülés:** a közeli autókra 1,5 s-os előrejelzés a pillanatnyi sebességekkel; ha a saját sávfolyosóban átfedés várható, a célsebesség a megelőzött autóéhoz igazodik. Egyenesben, ha a zárási sebesség > 3 m/s és az egyik oldalon legalább autószélesség + 1,0 m hely van, oldaleltolás arra az oldalra; mellette haladó autó felé soha nem kormányoz (oldalfoglaltság 0,6 m ráhagyással).

**Visszatérés:** pályaelhagyás (felület vagy oldaltávolság alapján) → gázelvétel, irány az ív felé, visszatérés előtt hézag-ellenőrzés; megpördülés (úszási szög > 45° vagy hátrafelé haladás) → megállás, visszafordulás, folytatás; beragadás (3 s-ig 1 m/s alatt gázadás mellett) → tolatásos kiszabadulás; végső esetben visszahelyezés a versenybírón át.

**Rajt:** reakcióidő 0,15–0,40 s (képességfüggő, seedelt), kipörgésgátlóval.

**Nehézség:** a képesség a célsebesség-szorzót (90–100%), a fékpontok bátorságát, a következetességet (seedelt, lassan változó zaj a célsebességen, ±0,5–2%) és a reakcióidőt állítja. **Tapadást, motorerőt, tömeget nem.** A játékos helyzete a célsebességet nem befolyásolja.

**Ütemezés és költség:** kormányzás minden lépésben; tervezés (ütközéskerülés, oldaleltolás) minden negyedik lépésben; ≤ 15 µs autónként lépésenként (D-REF). Minden véletlen az „ai" folyamból, autónkénti elágaztatással.

### 4.5. Futamnapló és hibakereső rétegek

- **Futamnapló** (`race-log.json`): a versenybíró minden eseménye tickkel — a tesztek, a visszajátszás (W20) és a hibajelentések alapja.
- **Rétegek** a W03 overlayén: az AI célpontja és előretekintése, célsebesség és tényleges sebesség, tervezett oldaleltolás, viselkedés-állapot; kapuk és a várt kapu autónként; rangsor-tábla.

### 4.6. Adatszerződés a HUD felé

A pillanatkép versenyblokkja: munkamenet-állapot, lámpák állapota, autónként helyezés, kör, szektor, utolsó és legjobb köridő, különbség a vezetőhöz és az előtte haladóhoz, érvényesség-jelző, büntetések, zászló a szektorban. A HUD (W17) kizárólag ebből dolgozik; saját időt nem számol.

### 4.7. Költségvetés

| Elem | Korlát (D-REF) |
|---|---|
| Versenybíró lépésenként, 20 autóval | ≤ 20 µs |
| AI autónként lépésenként | ≤ 15 µs |
| 20 autó teljes lépése (fizika + segéd + AI + bíró) | ≤ 1,3 ms |

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. Az AI ugyanazt a járműmodellt és segédréteget használja, mint a játékos; AI-specifikus fizikai szorzó tilos. Minden idő szimulációs lépésben; a versenybíró az egyetlen igazságforrás.

**T-W09-01 — Versenybíró-mag és munkamenet**
Cél: 4.1 állapotai és eseményei. Lépések: munkamenet-beállítás (körszám, mezőny, szabálycsomag, seed); állapotok; bekötés az alkalmazás állapotgépébe; események. Elfogadás: átmenet-tesztek; a `Lights` nem indul `RENDER_READY` nélkül.

**T-W09-02 — Rajtprocedúra és korai rajt**
Cél: 4.1 rajtja és 4.2. Lépések: rajtrács-lehelyezés nyugalmi idővel; lámpák a szimulációs ütemezővel (W02); seedelt tartás; `driveEnabled`; korai rajt felismerése és büntetése. Elfogadás: W09-G1.

**T-W09-03 — Időmérés és körérvényesítés**
Cél: 4.1 időmérése. Lépések: várt-kapu mutató; érvényesség; lépésen belüli interpoláció; szektor- és köridők; kihagyott kapu kezelése. Elfogadás: W09-G2 és a QG-RACE-01 negatív tesztjei.

**T-W09-04 — Rangsor, különbségek, célba érés, eredmény**
Cél: 4.1 megfelelő részei. Lépések: rendezési kulcs; különbség kapunként; befagyasztás; időkorlát; eredménytábla. Elfogadás: tesztek körhátrányra, holtversenyre, kereszteződő próbapályára, a vezető célba érése utáni besorolásra.

**T-W09-05 — Pályaelhagyás, büntetés, visszahelyezés, sárga zászló**
Cél: 4.1 megfelelő részei. Lépések: négykerekes pályaelhagyás-figyelés; előny-feltétel; figyelmeztetés és büntetés; visszahelyezés ütközésmentes idővel; sárga zászló. Elfogadás: egységtesztek minden szabályra; a szabálycsomagok kapcsolói.

**T-W09-06 — Sebességprofil-generátor v1**
Cél: 4.3. Lépések: teljesítmény-burok kimérése a manőver-tesztpaddal; profil-számítás; köridő-jóslat; kiírás osztályonként és pályánként. Elfogadás: a profil a burkon belül marad; a jósolt köridő a jelentésben.

**T-W09-07 — AI ívkövetés**
Cél: 4.4 kormányzása. Lépések: vetítés; ívhossz szerinti cél; követő képlet; oldalhiba-tag. Elfogadás: egyetlen AI-autó hibátlan köre mindkét kontrollpályán; a körbefordulás-példa (4920 + 25 → 18) egységtesztje.

**T-W09-08 — AI hosszirányú szabályozás**
Cél: 4.4 sebességkövetése. Lépések: előrecsatolás; szabályozó telítésvédelemmel; gáz–fék hiszterézis. Elfogadás: W09-G3; nincs fék–gáz lengés állandó sebességű szakaszon.

**T-W09-09 — Ütközéskerülés és egyszerű előzés**
Cél: 4.4 megfelelő része. Lépések: előrejelzés; sebesség-igazítás; oldalválasztás; oldalfoglaltság. Elfogadás: két eltérő képességű autó: a gyorsabb az egyenesben megelőzi a lassabbat érintés nélkül; 20 autós rajt tömeges ütközés nélkül.

**T-W09-10 — Visszatérés, rajt, nehézség**
Cél: 4.4 többi része. Lépések: pályaelhagyás-, megpördülés-, beragadás-kezelés; rajt-reakció; nehézségi csomagok adatként. Elfogadás: szándékosan megpördített és fűre tolt AI-autó teleport nélkül visszatér; a képesség monoton hat a köridőre.

**T-W09-11 — Futam-szcenáriók, futamnapló, rétegek**
Cél: 4.5 és a 7. fejezet szcenáriói. Lépések: futam-harness fej nélkül; napló; negatív tesztek; hibakereső rétegek; a HUD-adatszerződés kitöltése. Elfogadás: QG-AI-01, QG-RACE-01, QG-SIM-01.

## 6. Kódminőségi elvárások

- A versenybíró tiszta állapotgép: bemenete a kapu-áthaladások és az autók állapota, kimenete események és a versenyblokk; megjelenítő nélkül fut.
- Az AI vezetője és a tervezője külön modul; a szabályozók paraméterei adatfájlban, mértékegységgel.
- Nincs olyan kód, amely az AI-nak a játékos helyzetétől függő sebességet vagy tapadást ad; a review-lista ezt külön pontként ellenőrzi.
- A versenyszabályok (büntetések, küszöbök) adatok (`data/race/rules.json`), szabálycsomagonként.
- Lefedettség a `sim/race` és `sim/ai` alatt ≥ 85% sor, ≥ 75% ág.

## 7. Tesztterv

**1. Statikus:** típus, lint, adat-sémák.

**2. Egységtesztek**
- Rajt: a lámpák időzítése lépésre pontos; a tartás a tartományban és seedfüggő; `LIGHTS_OUT` előtt nincs hajtás; korai rajt 0,3 m-nél.
- Időmérés: állandó sebességgel ismert időpontban áthaladó pont mért ideje 0,5 ms-on belül; két kapu egy lépésben nagy sebességnél.
- Érvényesítés: kihagyott kapu, rossz irány, dupla érintés, állás a vonalon, levágás a belső területen át, visszahelyezés utáni tiszta kör.
- Rangsor: körhátrány, holtverseny, kereszteződő szakaszok, befagyasztás.
- Büntetés és pályaelhagyás: három- és négykerekes eset, előny nélkül nincs figyelmeztetés.
- AI: a követő képlet előjelei; körbefordulás; telítésvédelem; oldalfoglaltság.

**3. Determinisztikus szcenáriók**
- SC-RACE-20x5: 20 AI, 5 kör, mindkét kontrollpálya — mind célba ér; beragadás 0; visszahelyezés 0; minden kör érvényes; érintések átlaga ≤ 2 autónként.
- SC-RACE-SKILL: három képességszint — a köridők monoton rendezettek.
- SC-RACE-NOBAND: ugyanaz a futam a játékos autójával az élen, a végén és nélküle — az AI köridői azonosak (W09-G4).
- SC-RACE-RECOVER: megpördített és fűre tolt autók visszatérése.
- SC-RACE-DET: három futás és 30/60/144 FPS — azonos futamnapló-hash.
- SC-RACE-NEG: a QG-RACE-01 negatív tesztjei szkriptelt játékossal.

**4. Integráció:** az alkalmazás állapotgépe + versenybíró + megjelenítés: `Loading` → `Grid` → `Lights` → `Green` → `Finished` → `Results` → `REMATCH`.

**5. Böngészős füstteszt:** teljes futam 20 autóval az oválon gyorsított időben; konzolhiba nincs.

**6. Képernyős és teljesítményteszt (D-REF):** a rajt első 10 másodperce 20 autóval — képkockaidő; a lámpák megjelenése szinkronban a versenybíróval.

**7. Kézi próba (a tulaj):** rajt a mezőnyből billentyűvel; szándékos korai rajt, kapukihagyás, visszafordulás — a jelzések és a szabályok a leírtak szerint működnek.

## 8. QA-kapuk

**Belépési kapuk:** W05, W06, W07 kilépési kapui (a W07-G6 emberi próba PASS vagy dokumentált HOLD).

**Kilépési kapuk:**

| Kapu | Mérőszám | Küszöb | Mérés | Bizonyíték |
|---|---|---|---|---|
| QG-AI-01 | SC-RACE-20x5 | 0 beragadt, 0 visszahelyezett, minden kör érvényes, az AI a játékos lépésfüggvényét használja | `npm run gate -- QG-AI-01` | `evidence/W09/QG-AI-01/` |
| QG-RACE-01 | SC-RACE-NEG | mind a hat eset helyesen elutasítva | `npm run gate -- QG-RACE-01` | `evidence/W09/QG-RACE-01/` |
| QG-SIM-01 | SC-RACE-DET | azonos futamnapló- és állapot-hash | `npm run gate -- QG-SIM-01` | `evidence/W09/QG-SIM-01/` |
| W09-G1 | rajt | a lámpák csak `RENDER_READY` után; a `LIGHTS_OUT` csak a bírótól; az időzítés lépésre pontos | egység- és integrációs teszt | `evidence/W09/W09-G1/` |
| W09-G2 | időmérés pontossága | ≤ 1 ms eltérés az analitikus áthaladási időtől | egységteszt | `evidence/W09/W09-G2/` |
| W09-G3 | AI és profil egyezése | a 100%-os AI köre a jósolt köridő 3%-án belül; a képesség monoton | SC-RACE-SKILL | `evidence/W09/W09-G3/` |
| W09-G4 | nincs gumiszalag és rejtett tapadás | SC-RACE-NOBAND: azonos AI-köridők; a kódban nincs játékosfüggő AI-szorzó | szcenárió + review-lista | `evidence/W09/W09-G4/` |
| W09-G5 | költség | a 4.7 táblázat szerint | mikro-mérés | `evidence/W09/W09-G5/` |

## 9. Nulla-regresszió ellenőrzőlista

- [ ] W01–W08 kapui újrafuttatva PASS.
- [ ] A W06 arany manőver-jelentései és a W07 próbái bitre változatlanok.
- [ ] A QG-STAB-03 (kamera-invariáns) 20 autós mezőnnyel újrafuttatva PASS.
- [ ] Új arany-referenciák: az SC-RACE-20x5 futamnapló-hash-e pályánként; a sebességprofilok hash-e. Az AI-paraméterek vagy a profil változása viselkedésváltozás.
- [ ] A `selftest:gates` bővült: fali óra a `sim/race` alatt; a `sim/ai` közvetlen írása a járműállapotba.
- [ ] A legacy tiltott útvonalai érintetlenek.

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| Az AI a valódi fizikával instabil a határon | megpördülő mezőny | a profil a kimért burok 95–97%-át használja; a képesség-szorzó nem lépi túl a 100%-ot |
| A rajt tömeges ütközéssel indul | rossz első benyomás | rajthely-távolság a pályaadat-validátorban; reakcióidő-szórás; ütközéskerülés a rajt fázisában szigorúbb ráhagyással |
| A kihagyott kapu „befagyasztása" frusztráló | játékos-panasz | egyértelmű jelzés és visszahelyezés-ajánlat; a „Könnyű" csomagban automatikus visszahelyezés |
| A profil és a tényleges autó eltér | az AI túl lassú vagy kicsúszik | W09-G3; a profil a járműparaméter változásakor újragenerálódik (build-lépés, hash-ellenőrzéssel) |
| A 20 autós lépés költsége mobilon | QG-PERF kockázat | tervezés ritkítása; a W19 mérlegeli a szimuláció workerbe helyezését |

**Visszaállás:** a versenybíró és az AI új modulok; hibás változat revertálható a fizika és a bemenet érintése nélkül. Az AI-paraméterek és a szabályok adatfájlok.

## 11. Leadandók és Definition of Done

**Leadandók:** `sim/race` versenybíró; `sim/ai` vezető és tervező; sebességprofil-generátor és profilok; szabály- és AI-adatfájlok; futam-harness és negatív tesztek; futamnapló-formátum; hibakereső rétegek; a HUD-adatszerződés; `evidence/W09/`.

**Kész, ha:**

- [ ] a T-W09-01…11 lezárva, bizonyítékkal;
- [ ] QG-AI-01, QG-RACE-01, QG-SIM-01, W09-G1…G5 **PASS**;
- [ ] a 9. fejezet listája kipipálva;
- [ ] a `plans/README.md` állapottáblája frissítve.

## 12. Függelék

### 12.1. Típusvázlatok

```ts
type SessionPhase = 'Grid' | 'Lights' | 'Green' | 'Checkered' | 'Finished';

interface CarRaceState {
  readonly carId: number;
  position: number;                 // 1-től
  lapsCompleted: number;
  nextGateIndex: number;
  lastGateTimeSec: number;          // lépésen belül interpolált
  currentLapValid: boolean;
  lastLapSec: number; bestLapSec: number;
  gapToLeaderSec: number; gapToAheadSec: number;
  penaltiesSec: number;
  finished: boolean; finishTimeSec: number;
}

interface RaceDirector {
  step(clock: SimClock, cars: readonly VehicleState[], track: TrackQuery): void;
  readonly phase: SessionPhase;
  readonly lightsOn: number;        // 0…5
  readonly driveEnabled: boolean;
  readonly standings: readonly CarRaceState[];
}

interface AiDriver {
  step(self: VehicleSensors, race: CarRaceState, nearby: readonly NearbyCar[],
       track: TrackQuery, stepDtSec: number, out: DriverCommand): void;
}
```

### 12.2. Miért kell visszafelé számolt fékprofil

A kézikönyv példája: ha a következő kanyar 55 m múlva 18 m/s-ot kíván, és a kocsi 5 m/s² lassulásra képes, akkor a jelenlegi pont megengedett sebessége `√(18² + 2·5·55) ≈ 29,6 m/s`. Aki 37 m/s-mal érkezik, annak a célsebesség már túl későn „érkezik meg". A hátrafelé menet minden mintára kiszámolja ezt a határt, így a fékparancs időben jön — az AI nem a kanyarban kezd fékezni.

### 12.3. A legacy megfelelői

| Legacy megoldás | Új megoldás |
|---|---|
| fali órás visszaszámláló, kényszer-időzítő | versenybíró szimulációs időben, előmelegített jelenetre |
| a kör a haladási értékből | sorrendhez és irányhoz kötött kapuk, lépésen belüli időmérés |
| a futam vége a játékos lépéséből | a versenybíró zárja, besorolással és befagyasztással |
| sínen futó AI saját tapadással | parancsot adó AI ugyanazon a járműmodellen |
| gumiszalag a végsebességen | nincs; a nehézség a célsebesség-profilt skálázza |
