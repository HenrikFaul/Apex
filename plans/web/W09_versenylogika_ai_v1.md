# W09 — Versenylogika és AI v1: versenybíró, rajt, körök, AI sebességprofillal

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | Web |
| Előfeltétel | W05 (kapuk, rajthelyek, ideális ív), W06 (járműmodell, tesztpad), W07 (parancs- és segédréteg, rajtzár-bemenet). A `RENDER_READY` a W03-ból jön; fej nélkül a futam-harness adja ki, ezért a W03 csak a böngészős rajtpróbához kell |
| Érintett könyvtárak | `game/src/sim/race/**`, `game/src/sim/ai/**`, `game/data/race/**`, `game/data/ai/**`, `game/schemas/**`, `game/tools/speed-profile/**`, `game/tests/**`, `game/src/debug/**`, `game/evidence/W09/**` |
| Tiltott területek | a legacy; a `sim/vehicle`, `sim/tire` és `sim/track` módosítása; AI-specifikus fizikai paraméter vagy tapadás-szorzó |
| Kapcsolódó hibák és elemek | DEF-008, DEF-018, DEF-019; RE-016, RE-018, RE-023, RE-030, RE-074 (átvéve), RE-070 (tiltott minta) |
| Kapcsolódó kapuk | QG-AI-01, QG-RACE-01, QG-SIM-01 (teljes mezőnnyel), QG-CODE-02 (`sim/race`, `sim/ai`), QG-REG-01; QG-LOAD-03: itt csak a visszaszámlálás hossza, előzetesen (a kapu a W19-é); sprintkapuk: W09-G1…G5 |
| Átvett elemek | a legacy AI féktáv-előretekintésének gondolata (RE-016), a sorrend- és irányhelyes kapu-ellenőrzés elve (RE-018) és a mezőny-változatosság (eltérő képességű ellenfelek) — újraírva; a HUD-torony adatigénye (RE-023) |
| Közös szabályok | `plans/KOZOS_ALAP.md`, `plans/SPRINT_TERKEP.md` W09 szakasza; a kézikönyv 6. fejezete |

## 1. Cél és eredmény

**Cél:** hiteles versenybíró, amely egyedül dönt rajtról, körről, sorrendről és célba érésről — és egy mezőny, amely **ugyanazzal a fizikával** vezet, mint a játékos, megbízhatóan körbeér, és nem csal.

**Mérhető eredmények:**

1. Húszautós, ötkörös determinisztikus futam mindkét kontrollpályán (`apex-oval`, `apex-test`): nulla beragadt autó, nulla teleport, minden kör érvényes (QG-AI-01).
2. A körérvényesítés öt negatív tesztje (kihagyott kapu, rossz irány, dupla érintés, állás a kapuban, levágás) elutasítva, a pozitív kontroll (visszahelyezés utáni tiszta kör) elfogadva (QG-RACE-01).
3. A rajtengedélyt kizárólag a versenybíró adja, szimulációs időben, előmelegített jelenetre; a visszaszámlálás hossza lépésre pontos, a köridő-mérés pontossága 1 ms-on belüli.
4. Az AI köridejét a játékos versenyhelyzete nem befolyásolja (nincs gumiszalag): egy ütközésmentes, a forgalomból kivett játékos bárhol jár, az AI-autók állapota bitre ugyanaz. A magasabb képességű AI mérhetően gyorsabb.
5. Ugyanaz a futam három futásban és 30/60/144 FPS megjelenítés mellett bitre azonos.

**Nem cél:** előzési taktika és védekezés mélysége, boxkiállás, gumi és üzemanyag (W10); HUD (W17 — itt az adatszerződés készül el).

## 2. Kiinduló állapot

### 2.1. A legacy

- **A rajt a megjelenítéshez és időzítőkhöz kötött.** A visszaszámláló fali órája az első képkocka előtt indul ([index.html:43367] `mode="countdown";countdownT=3.6;_cdArm();syncTouch();`, [index.html:38579] `function _cdArm(){_cdEnd=performance.now()+3600;_cdPauseAt=0;`), elakadó képkockáknál 6 s után egy időzítő kényszeríti a rajtot ([index.html:38582] `if(!_P0DESK_OFF)_cdWatch=setTimeout(()=>{if(mode==="countdown"&&!document.hidden)_cdForceGo("watchdog");},6000);}`), és a „RAJT!" felirat 0,6 másodperccel a tényleges indulás előtt jelenik meg ([index.html:44577] `const c=Math.ceil(countdownT-.6);`) (DEF-008).
- **Az AI más fizikával megy.** Saját lépése van ([index.html:39811] `function stepAI(ai, dt) {`), amely az autót a középvonal mentén, sínen tolja előre ([index.html:40009] `ai.s += ai.speed * dt; ai.progress = ai.s;`), saját tempó- és tapadás-kalibrációval ([index.html:39825] `const pace = ai.skill * cfg.ai / 0.97;`, [index.html:39828] `(AI_TUNE.gripCal + (pace - 0.945) * 0.85);`). A végsebességét a játékostól mért távolság −1,2% és +1,8% között módosítja — gumiszalag: [index.html:39836] `vTop *= 1 + clamp((-rel - 120) / 1400, -0.012, 0.018);` (DEF-018).
- **A körszámlálás nem védett.** A kör elfogadása pusztán a haladási értékből adódik: [index.html:39646] `if(lapNow>p.lap&&p.progress>0){`. Van sorrend- és irányhelyes kapu-ellenőrzés ([index.html:39216] `if(k===st.nextGate){st.nextGate=(k+1)%12;`), de az eredménye csak a **legjobb** kör rögzítését szűri ([index.html:39648] `if((!p._gate||p._gate.lapValid||_HB_GATE_OFF)&&`), a körszámot nem (DEF-019).
- **A futam vége a játékos lépéséből hívódik** ([index.html:39652] `if(p.lap>cfg.laps)finishRace();`), és abban a pillanatban a mezőnyt is lezárja: a sorrend a nyers haladás ([index.html:42975] `const sorted=entries.slice().sort((a,b)=>b.progress-a.progress);`), a kiírt időhátrány a távolság 24 m/s-mal osztva ([index.html:42987] `hu((sorted[0].progress-e.progress)/24)`), nem mért idő.
- **Az állapot egy sztring:** [index.html:38572] `let mode="menu",raceGroup=null,player=null,ais=[],entries=[];`.

**Tanulság (a kézikönyv 6. fejezete):** a spline nem versenyző; a számláló grafikája csak megjelenítés; a rangsor ne világbeli távolságból, hanem igazolt kapu-áthaladásokból álljon; a nehézség ne rejtett tapadásból jöjjön.

### 2.2. A meglévő váz (`main`, `699b8be`) előzetes értékelése

A `main` ágon e sprint első változata már él (`sim/race`, `sim/ai`, futam-harness, szabály- és AI-adat, tesztek). Kiindulás, nem elfogadott eredmény: a `game/evidence/W09/` fájljainak `commit` mezője `nogit`, tehát a mérés nem köthető buildhez (W01 4.8), ezért minden W09-kapu **NOT RUN**, amíg újra nem futott. A saját mérése és a forrás alapján:

| # | Megfigyelés | Teendő |
|---|---|---|
| S-01 | A QG-AI-01 saját ítélete **FAIL**. `apex-oval`: 0 érintés, 0 beragadás. `apex-test`, 20 autó: 63 érintés, 9 beragadás, 12 érvénytelen kör, 27 658 falérintéses lépés, a saját megjegyzése szerint a 12 m széles technikás szakaszon | T-W09-09, T-W09-10 |
| S-02 | A végeredmény az áthaladás sorrendje, nem a teljesített köröké: ugyanebben a futamban a 3–5. helyen négykörös autó áll a 6. helyezett ötkörös előtt; a büntetés a helyezést nem változtatja | T-W09-04: a 4.1 végeredmény-kulcsa |
| S-03 | Az ötödik lámpa 5,0 s-nál gyullad ki, de a sorsolt tartás csak 6,0 s-tól számít (a valódi tartás 1,8–3,2 s), és a lámpák kialvása lebegőpontos idő, nem lépés | T-W09-02 |
| S-04 | A futam-harness a rácsot ellenőrzés nélkül nyugodtnak jelenti; a lépés autónként fűzi össze az AI-t és a fizikát, a bíró egyetlen hívással a lépés végén fut (W02 2.2, S-10); az AI így a kisebb sorszámú autók már léptetett sebességét látja | T-W09-01, T-W09-11 |
| S-05 | A kapu-áthaladás két ívhosszból számolódik; kihagyottnak számít minden előre átlépett kapu, amely nem a várt és nem az utolsó — megfordulás után a már teljesített kapuk is | T-W09-03: `gatesCrossed` helyzetből (W05 4.4), a 4.1 `e` szabálya |
| S-06 | Az SC-RACE-NOBAND „játékosa" a pályától 25 m-re álló autó: sem az élen, sem a végén nincs, a gumiszalagot nem próbálja | T-W09-11: a 7. fejezet szerint |
| S-07 | A W09-G3 PASS, pedig a formula az `apex-test`-en 5,2%-kal tér el a jóslattól; a QG-SIM-01 hat autóval és egy körrel futott | T-W09-06, T-W09-08; teljes mezőny |
| S-08 | Sebességprofil-fájl nincs: a profil betöltéskor számolódik, osztályonként kézzel hangolt, kódba írt kihasználtsági tényezőkkel. A szabályok és az AI-paraméterek is kódban állnak, a JSON csak másolat | T-W09-06, T-W09-01, T-W09-10 |

## 3. Hatókör

**Benne van:** versenybíró (munkamenet, rajtprocedúra, időmérés, körérvényesítés, rangsor, célba érés, eredmény, pályaelhagyás, büntetés, visszahelyezés, helyi sárga zászló); szabálycsomagok adatként; rajtrács-kezelés; sebességprofil-generátor v1; AI-vezető (ívkövetés, hosszirányú szabályozás, ütközéskerülés, egyszerű előzés egyenesben, visszatérés, rajt, nehézség, levezető kör); a futam-harness a W02 lépéssorrendjével; futam-szcenáriók és negatív tesztek; futamnapló; hibakereső rétegek; adatszerződés a HUD felé.

**Nincs benne:** taktikai előzés és védekezés, hibamodell, box, gumi/üzemanyag/sérülés (W10); időjárás-függő viselkedés (W13).

## 4. Műszaki specifikáció

### 4.1. Versenybíró (`sim/race`)

A versenybíró az **egyetlen** forrása a rajtnak, a köröknek, a sorrendnek és az eredménynek. A UI, a HUD, a hang és az AI csak olvassa.

**Hely a szimulációs lépésben** (W02 4.1 rögzített sorrendje): a bíró lépésenként **két** helyen fut. A 2. helyen (a parancsok után, az AI előtt) a rajtzár és a munkamenet-fázis, a 8. helyen (az ütközés után) a kapuk, az idő és a rangsor. Így a `LIGHTS_OUT` lépésében már van hajtás, a kapu-áthaladás pedig az ütközés utáni helyzetből számolódik.

**Munkamenet-állapotok:** `Grid` → `Lights` → `Green` → `Checkered` → `Finished`.

| Fázis | Alkalmazás-állapot (W02 4.4) | Kilépés |
|---|---|---|
| `Grid` | `Grid` | minden autó nyugalomban (4.2) **és** megérkezett az aktuális generáció `RENDER_READY` jele. A bíró a két feltételt minden lépésben kiértékeli, és akkor adja ki a `GRID_READY`-t, amikor mindkettő igaz |
| `Lights` | `Countdown` | lámpák ki → `LIGHTS_OUT` |
| `Green` | `Racing`, `Pit` | a vezető teljesíti az utolsó kört |
| `Checkered` | `Racing`, `Pit` | mindenki célba ért, vagy lejárt az időkorlát → `RACE_FINISHED` |
| `Finished` | `Finished`, `Results` | — (`REMATCH`: új világ, új bíró-példány) |

Szünetben és felfüggesztett megjelenítésnél (`RENDER_SUSPENDED`) a tick áll, ezért sem a visszaszámlálás, sem a köridő nem telik; a folytatás ugyanabban a tickben adja a `LIGHTS_OUT`-ot, mint a megszakítás nélküli futam.

**Rajtprocedúra** (a `Lights` első lépésétől számolt lépésekben):

| Lépés | Idő | Mi történik |
|---|---|---|
| 0–119 | 0–1,0 s | nyugalmi idő, `driveEnabled = false` |
| 120, 240, 360, 480, 600 | 1,0 … 5,0 s | az 1.–5. piros lámpa felgyullad (`LightOn`) |
| 600 + H | 5,8–7,2 s | lámpák ki → `LIGHTS_OUT`, `driveEnabled = true` ugyanebben a lépésben |

`H` egész lépésszám, egyenletes seedelt sorsolás a [96, 264] tartományból (0,8–2,2 s; a „race" folyam). A tartás az **ötödik lámpától** számít. A visszaszámlálás beállított ideje tehát `5,0 s + H/120`; ezt méri a QG-LOAD-03. A `Lights` kezdetén a bíró `LightsScheduled` eseményben közli mind a hat ticket: a hang ebből mintapontosan ütemez (W18). Az AI ezt az eseményt nem kapja meg, a rajtját a `LightsOut`-ból számolja (4.4).

**Rajtzár és korai rajt.** Zárt hajtásnál a gáz csak a motort pörgeti (`driveScale = 0`, W07 4.6), ezért gázzal nem lehet kigurulni. A `Grid` fázisban és a nyugalmi idő alatt a rajtzár minden autó fékparancsát 1-re emeli; az első lámpától az AI fékez, a játékos autóját a saját fékparancsa tartja. Sík rácson az autó fék nélkül is áll (W06 M-REST), lejtős rácson a játékosnak fékeznie kell. A korai rajt két esete:

- `JumpStart`: az autó a lámpák kialvása előtt 0,3 m-nél többet mozdul a nyugalmi helyéről; büntetés +5 s. Ha az elmozdulást másik autó érintése okozta, nincs büntetés.
- `EarlyThrottle`: korai indulási kísérlet (a W07 4.6 eseménye: gáz > 0,5, fék < 0,1). Minden csomagban jelzés és naplózott tény; büntetés csak a „Szigorú" csomagban.

**Időmérés:** a W05 `gatesCrossed(előző helyzet, mostani helyzet)` hívására épül, amely az áthaladást az autó két egymást követő lépésbeli helyzetéből adja, iránnyal és a lépésen belüli hányaddal; a kapu sávján kívüli áthaladás nem esemény. Autónként egy „következő várt kapu" mutató van, kezdőértéke a 0. kapu (a célvonal). Az áthaladás ideje:

```
t = (tick − 1 + hányad) / 120          [s]     tick: a lépés sorszáma; a lépés a [(tick−1)/120, tick/120) szakasz
```

Az interpoláció hibája legfeljebb `a·dt²/(8·v)`: 40 m/s² és 10 m/s mellett 0,035 ms; interpoláció nélkül 8,3 ms lenne. A verseny nulla ideje a `LIGHTS_OUT` lépésének eleje. Az 1. kör ideje a célvonal első érvényes áthaladásakor indul; ez az áthaladás kört nem zár.

**Körérvényesítés:** előre mutató áthaladásnál `e = (kapu − várt kapu) mod N` (`N` a kapuk száma) dönt:

- `e = 0`: elfogadva, a mutató továbblép.
- `1 ≤ e ≤ ⌊N/2⌋`: a várt kapu kimaradt → `GateMissed` (kimaradásonként egyszer). A mutató a kihagyott kapun marad, az autó haladása „befagy" (a rangsorban az utolsó érvényes kapunál áll), a játékos „kihagyott ellenőrzőpont" jelzést és visszahelyezés-ajánlatot kap; a kör csak a hiányzó kapu pótlásával vagy visszahelyezéssel folytatható. A „Könnyű" csomagban 5 s után a visszahelyezés magától megtörténik.
- `e > ⌊N/2⌋`: már teljesített kapu (állás a vonalon, oda-vissza mozgás, megfordulás utáni újbóli áthaladás, a rajtrács és a célvonal közé eső kapu): figyelmen kívül marad, **nem** kihagyott kapu.
- Hátra mutató áthaladás nem számít. Ha a sebesség pályairányú összetevője 2 s-ig −1 m/s alatt van, `WrongWay` jelzés.
- Kör akkor zárul, ha a célvonal a várt kapu, vagyis előtte az összes kapu sorrendben megvolt. A vetítés ugrása (`reacquired`, W05 4.4) nem haladás: kör és kapu csak áthaladásból nőhet.

**Két külön fogalom:** a *teljesített* kör beleszámít a versenytávba; az *érvényes* kör ezen felül a legjobb körbe és a körrekordba (W20) is. Teljesített, de érvénytelen a kör, ha volt benne visszahelyezés, pótolt kapu vagy előnyszerző pályaelhagyás. A visszahelyezés utáni **következő** teljes kör ismét érvényes.

**Pályaelhagyás:** ha mind a négy kerék az úttesten és a rázókövön kívül van (`limitLeftM`, `limitRightM`, W05 `boundsAt`) 0,5 s-nál tovább, és az autó ezzel előnyt szerez, a kör érvénytelen és figyelmeztetés jár. Előny: a visszatérés lépésében jobb a helyezése, mint az elhagyáskor, vagy az érintett kapuköz ideje jobb a saját legjobbjánál (amíg nincs saját idő, a sebességprofil jóslatánál, 4.3). Minden harmadik figyelmeztetés +5 s. Az AI-ra ugyanez érvényes.

**Rangsor:** rendezés (teljesített körök, az utolsó érvényes kapu indexe, a kapu utáni megtett út) szerint; egyenlőségnél a korábbi áthaladási idő, végül a rajtszám. A megtett út a `distanceAhead` értéke az utolsó érvényes kaputól, 0 és a következő kapu távolsága közé korlátozva. Az első célvonal-áthaladásig a haladás **negatív**: mínusz a célvonalig hátralévő ívhossz. E nélkül a célvonal mögött álló autó — amelynek `s` értéke a kör végén van — megelőzné azt, amelyik már átlépte a vonalat. Világbeli távolság nem szerepel a kulcsban, ezért kereszteződő pályán sem keveredik a sorrend. Frissítés: az előző lépés sorrendjéből indított beszúró rendezés, helyben, foglalás nélkül.

**Különbségek:** az időkülönbség ugyanazon a kapun és ugyanabban a körben mért áthaladási idők különbsége, a vezetőhöz és az előtte haladóhoz is; körhátránynál körszám.

**Célba érés:** a vezető utolsó körének zárásakor `Checkered`; a többi autó a következő teljesített célvonal-áthaladásakor végez, akkor is, ha körhátrányban van. Időkorlát a vezető célba érése után: a vezető legjobb köridejének 1,5-szerese (érvényes kör híján a profil jósolt köridejéé). A célba ért autó köre és ideje **befagy**, a helyezése csak a `Finished` fázisban végleges. A célba ért AI-autó levezető körre vált (4.4).

**Végeredmény:** nem az áthaladás sorrendje, mert a körhátrányos autó hamarabb átlépheti a vonalat, mint egy több kört teljesítő. A kulcs: (1) teljesített körök, csökkenő; (2) összidő + büntetések, növekvő; (3) a be nem futott autók a körszámukon belül hátul, a pályán elfoglalt rangsor szerint, idő nélkül. Eredménytábla: helyezés, összidő vagy hátrány (idő vagy kör), legjobb érvényes kör, büntetések.

**Visszahelyezés:** kérésre, csak `Green` és `Checkered` fázisban; az autó az utolsó érvényes kapunál (az első áthaladás előtt a saját rajthelyén), az ideális íven, pályairányban, állóhelyzetből folytat. A bíró hajtja végre a 8. helyen: a rugók statikus összenyomással indulnak (W06 4.4), a vetítés hintje a kapu `s` értéke, az ugrás-sorszám nő (W02 4.3), és az áthelyezés lépésében az előző és a mostani helyzet azonos, ezért kaput nem lép át. Az autó 2 s-ig nem ütközik más autóval (átlátszóan jelölve), és azután is csak akkor válik szilárddá, ha a doboza senkiével nem fed át — különben a szétválasztás lökné szét őket. Az AI ugyanezt a szabályt használhatja végső esetben, de ez a tesztekben hiba (QG-AI-01).

**Helyi sárga zászló:** ha `Green` vagy `Checkered` alatt, a rajt utáni 5 s elteltével egy autó a pályahatáron belül 2 s-nál tovább 5 m/s alatt van, a szektora sárga; 1 s-mal azután szűnik meg, hogy az ok megszűnt. A HUD jelzi. A sárga szektorban az AI célsebessége a profil 80%-a, és nem előz — **kivéve** az 5 m/s-nál lassabb autót, amelyet kikerül. Kivétel nélkül a mezőny az álló autó mögött örökre megállna, a sárga pedig soha nem szűnne meg.

**Szabálycsomagok** (`data/race/rules.json`, sémával; a kód nem tart másolatot):

| Szabály | Könnyű | Normál | Szigorú |
|---|---|---|---|
| Korai rajt (elmozdulás) | +5 s | +5 s | +10 s |
| Korai indulási kísérlet | jelzés | jelzés | +5 s |
| Pályaelhagyás | kikapcsolva | 3 figyelmeztetésenként +5 s | 2 figyelmeztetésenként +5 s |
| Automatikus visszahelyezés kihagyott kapunál | 5 s után | nincs | nincs |

**Események** az eseménybuszon, mind tickkel: `LightsScheduled`, `LightOn`, `LightsOut`, `JumpStart`, `EarlyThrottle`, `GateCrossed`, `GateMissed`, `WrongWay`, `SectorCompleted`, `LapCompleted` (teljesített, érvényes, saját legjobb jelzővel), `PositionChanged`, `WarningIssued`, `PenaltyIssued`, `FlagChanged`, `CarReset`, `CarFinished`, `RaceFinished`.

### 4.2. Rajtrács

A rajthelyek a pályaadatból (W05 `grid`: `s`, oldaltávolság, irány-eltérés). A sorrend a munkamenet beállítása (alapértelmezés: képesség szerint, a játékos a mezőny hátsó harmadában — 20 autónál a 14. helyen; választható). Az autók statikus rugóösszenyomással, a kézi „odébb tolás" bármely formája nélkül kerülnek a helyükre; ha két doboz átfed, az adathiba, és a futam nem indul.

**Nyugalom:** minden autó sebessége 0,5 s-on (60 lépésen) át 0,01 m/s alatt van (a W06 M-REST határa), négy kerékkel a talajon. Ha ez a `Grid` fázis kezdetétől 5,0 s szimulációs időn belül nem teljesül, `GRID_NOT_SETTLED` kódú hiba (`FATAL_ERROR`, W02 4.4) az autó azonosítójával — néma várakozás vagy kényszerített rajt nincs. A `RENDER_READY`-re várás ebbe az 5,0 s-ba nem számít bele.

### 4.3. Sebességprofil-generátor v1

A W05 v0 profilját pontosítja: a határokat nem becsült állandókból, hanem a **tényleges járműmodellből** veszi.

1. A manőver-tesztpaddal (W06 4.10) osztályonként kimérjük a teljesítmény-burkot: a legnagyobb gyorsulás `a_gyors(v)`, lassulás `a_fék(v)` és oldalgyorsulás `a_lat(v)` a sebesség függvényében. Kézzel hangolt kihasználtsági tényező nincs a kódban.
2. Az ideális ív mentén (W05 `racingLine`; `κ` az ív görbülete, balra pozitív) kanyarsebesség, majd hátra- és előremenet:

```
a_o(s, v)  = k_burok · a_lat(v) − g · sin(bankRad) · előjel(κ)          k_burok = 0,96; a jól döntött kanyarban a 2. tag növel
v_i        = min( v_max , √( a_o / |κ_i| ) )                          |κ| < 10⁻⁵ 1/m: v_max; a_o(v) miatt fixpont, lépésenként v_max-ra vágva
tartalék   = √( max(0, 1 − (v²·|κ| / a_o)²) )                          súrlódási kör
hátra:  v_i    = min( v_i ,    √( v_{i+1}² + 2 · k_burok · a_fék · tartalék · Δs ) )
előre:  v_{i+1} = min( v_{i+1}, √( v_i²    + 2 · k_burok · a_gyors · tartalék · Δs ) )
```

   Zárt körön a két menet addig ismétlődik, amíg egy teljes kör legnagyobb változása 0,01 m/s alá nem csökken.
3. Kimenet: `data/ai/speed-profiles/<pálya>.<osztály>.json` — ugyanaz a fájl és séma, amelyet a W05 v0 generátora ír; a v1 felülírja (a v0 változatok a `game/tests/` alatt tesztadatként maradnak meg a W05-G6-hoz). Tartalom: célsebesség és profil-gyorsulás (`a_profil = d(v²)/(2·ds)`) mintánként, a jósolt kör-, szektor- és kapuköz-idők, a generátor verziója, valamint a sütött pálya és a járműparaméterek hash-e. Ha a hash nem egyezik az aktuális adattal, a build megáll: elavult profillal futam nem indul. Az UE-sáv ugyanezt betöltéskor számolja (U03).

A `k_burok` a **gyorsulásokra** hat, a sebességre csak a gyöke (0,98). Ellenőrzés: az AI 100%-os képességgel, forgalom nélkül futott második (repülő) köre a profil jósolt köridejétől legfeljebb 3%-kal tér el, mindhárom osztályon és mindkét kontrollpályán (W09-G3).

### 4.4. AI-vezető (`sim/ai`)

Az AI **parancsot** ad (`DriverCommand`), amely ugyanazon a segédrétegen át jut a járműhöz, mint a játékosé. Nem mozgatja a kocsit, nem teleportál, nem kap tapadás-többletet. Segédcsomagja a játékos által is választható beállítás: blokkolásgátló és kipörgésgátló alacsony, automata váltó be, stabilitás ki, **kormánysegéd 0** — az AI kerékszöget számol, a sebességfüggő tartomány (W07 4.5) ezt elrontaná. Az AI parancsa ugyanazon az `InputFrame`-kvantáláson (W07 4.2) megy át, mint a játékosé; enélkül a parancsvisszajátszás (SC-RACE-SAME) nem lehetne bitre azonos.

**Bemenet:** a 3. helyen (W02 4.1) az **előző** lépés végi állapotból olvas, a saját autójáról és a többiről is, így az autók feldolgozási sorrendje nem számít. A többi autóról csak pályamenti hézagot, oldalhelyzetet, sebességet és méretet lát; azt, hogy melyik a játékos, nem. A versenyállapotból csak a fázist, a sárga szektorokat, a saját várt kapuját és a célba érés tényét kapja meg — helyezést és különbséget nem, mert azokból gumiszalag építhető. Bármely autóra felcsatolható, a játékoséra is (W19 mérőfutás).

**Előjelek:** a pályaadat oldaltávolsága **balra** pozitív (W05 4.1), a kormányparancs, a kerékszög és a lenti `y` **jobbra** (W07 4.1). Az átváltás egyetlen helyen, a cél kiszámításakor történik.

**Ívkövetés:**

```
s          = a kocsi vetülete (project, az előző s mint hint)                                       [m]
L          = clamp(v · 0,75 s, 6 m, 60 m)                         hangolási sáv: 0,70–0,85 s
cél        = a pálya pontja az s + L ívhosszon (körbefordulással), ív(s + L) + oldaleltolás oldaltávolságon
(x, y)     = a cél a sebességvektor keretében: x a haladás irányában, y jobbra; v < 5 m/s alatt a karosszéria keretében
κ          = 2·y / (x² + y²)                                      tiszta követés görbülete          [1/m]
β          = a W07 4.1 úszási szöge
δ          = atan(κ · tengelytáv) + K·v²·κ + előjel(β) · clamp(|β| − 3,5°, 0, 11°)
kormány    = clamp(δ / δ_max, −1, 1)
```

- **Oldal- és irányhiba egy képletben:** kis hibánál `κ ≈ κ_ív + 2·e_oldal/L² + 2·e_irány/L`. `L = T·v` mellett ez minden sebességen ugyanaz a másodrendű rendszer: `ω = √2/T = 1,9 1/s`, csillapítás 0,71.
- **Külön oldalhiba-tag nincs.** A szokásos `k·e_oldal/v` alakú tag a merevséget a sebességgel növeli, a csillapítást nem: a GT3-on `k = 1 1/s` mellett 65 m/s-nál a csillapítás 0,29-re esik, és a kormánymű meg a gumi késésével a kocsi kileng. A `main` fizikáján ez a változat hat futásból (3 osztály × 2 pálya) ötben lefut a pályáról, a fenti képlet egyben sem (12.4).
- **Sebességvektor, nem karosszéria:** kanyarban a kocsi orra az úszási szöggel eltér a haladás irányától; a karosszéria keretében számolt cél ezt ívhibának látja. Az oválon az ívhiba effektív értéke így a GT3-on 0,25 m helyett 0,77 m, a hypercaron 0,35 m helyett 1,17 m.
- `K` a W07 4.5 kormányzási gradiense osztályonként [s²/m] (GT3: 2,5·10⁻⁴), a segédadatból. A harmadik tag az ellenkormány; megegyezik a játékos 2-es kormánysegédjének szabályával.

Az előretekintés **ívhosszban** értendő — a kézikönyv 6.1 pontja szerint a spline-kulcs és az ívhossz keverése hiba. Példa az ellenőrzéshez: 4927 m-es körön `s = 4920 m`, `L = 25 m` → a cél 18 m-nél van.

**Hosszirányú szabályozás:**

```
v_cél  = min( profil(s + Δ_fék) · min(1, m · (1 + zaj)) , v_bizt , v_sárga )         m: képesség, 0,90–1,00     [m/s]
a_ig   = m² · a_profil(s) + k_p · (v_cél − v) + I                                     k_p = 2,0 1/s              [m/s²]
dI/dt  = 0,5 1/s² · (v_cél − v);   |I| ≤ 1,5 m/s²;   I = 0, ha |v_cél − v| > 3 m/s    telítésvédelem
a_ig   = min( a_ig , tartalék · a_gyors(v) )                                          a 4.3 súrlódási köre
a_lég  = ½·ρ·CdA·v²/m_autó
gáz    = clamp( (a_ig + a_lég) / (a_gyors(v) + a_lég), 0, 1 ) · clamp( (10° − |β|)/6°, 0, 1 )
fék    = clamp( (−a_ig − a_lég) / a_fék,max , 0, 1 )                                  a_fék,max = T_fék,max / (R · m_autó)
```

- **A `min(1, …)` kötelező:** +2% zaj a 100%-os képességen 4%-kal nagyobb oldalgyorsulást kérne, ami a 0,96-os burok teljes tartalékát elviszi.
- Hiszterézis: gázra vált, ha `a_ig + a_lég > +0,2`, fékre, ha `< −0,6 m/s²`; közte az előző pedál marad.
- A telítésvédelem miatt hosszú padlógáz után a fék nem késik. Az utolsó gáztényező a kicsúszó kocsinál elveszi a gázt; enélkül a GT3 és a hypercar a hajtű kijáratánál megpördül, illetve lefut (12.4).
- `Δ_fék = 0…12 m` a gyengébb vezető **korábbi** féke, csak lassuló szakaszon. A legjobb vezetőnél 0: a profil fékpontjánál később fékezni a burok 4%-os tartaléka mellett már kicsúszás.

**Ütközéskerülés:**

- **Biztonságos sebesség** minden elöl haladó autóhoz, amelynek várható oldalhelyzete (az oldalsebességével legfeljebb 1,5 s-ra előre vetítve) a saját tervezett sávba lóg:

```
v_bizt = √( v_elöl² + 2 · 0,7 · a_fék(v) · max(0, hézag − d_min) )        d_min = 3 m + 0,3 s · v
```

  A hézag alapú korlát nem hagyható el. A csupán 1,5 s-os, állandó sebességű előrejelzés egy 70 m/s-mal érkező autónak 105 m-ről szól az álló kocsira, a megálláshoz viszont 15 m/s² mellett 163 m kell: 42 m/s-os ütközés lenne. A fenti képlet 257 m-nél kezd lassítani. A figyelt távolság ezért nem lehet rögzített 90 m, hanem legalább `v²/(1,4·a_fék) + d_min`. Az 5 m/s-nál lassabb autó mögött `d_min` legalább 10 m (a rajt első 6 s-át kivéve): ennyi hely kell az álló helyzetből induló, 2,6 m-es oldalkitéréshez (`√(4·R·y − y²)`: GT3 6,3 m, hypercar 7,0 m, formula 8,8 m). Közelebb megállva az AI se előre, se oldalra nem tudna kimenni.
- **Előzés:** egyenesben (az ív görbülete a következő 100 m-en < 0,004 1/m), ha `v_szabad − v_elöl > 3 m/s`, és az egyik oldalon legalább autószélesség + 1,0 m hely van. `v_szabad` a **forgalom nélküli** célsebesség, nem a pillanatnyi zárási sebesség: követés közben a kettő egyenlő, a zárási sebesség nulla, és a gyorsabb autó örökre a lassabb mögött ragadna.
- **Kikerülés:** az 5 m/s-nál lassabb autót kanyarban és sárga alatt is kikerüli, legfeljebb 15 m/s-mal, ha van hely.
- Az oldaleltolás legfeljebb 2,0 m/s ütemben változik; a megkezdett oldalt legalább 1,0 s-ig tartja; az ívre csak akkor tér vissza, ha az ív sávja 2,5 s-ra előre és egy autóhossznyira hátra szabad.
- **Oldalfoglaltság:** a tervezett oldalhelyzet nem kerülhet a mellette haladó autó sávjába (a két félszélesség + 0,6 m); ha így nem marad hely az úttesten, lassít.

**Visszatérés — viselkedés-állapotok** (`race`, `recover`, `spin-stop`, `turn`, `reverse`, `reset`):

| Állapot | Belépés | Teendő | Kilépés |
|---|---|---|---|
| `recover` | legalább három kerék a pályahatáron kívül | célsebesség ≤ 15 m/s, a cél oldalban legfeljebb 5 m-rel tér el; az úttestre csak akkor lép, ha 2,5 s-on belül senki nem ér oda | négy kerék a pályahatáron belül |
| `spin-stop` | `v > 4 m/s` és (`\|β\| > 45°` vagy hátrafelé gurul) | teljes fék, kormány középen | `v < 1 m/s` |
| `turn` | az irányhiba > 90°, `v < 3 m/s` | 0,5 gáz teljes kormánnyal a kisebb szög felé; ha a hely elfogy: `reverse` | irányhiba < 45° |
| `reverse` | 3 s-ig 1 m/s alatt, gáz > 0,2 mellett; vagy `turn` közben nincs hely | `gearRequest = −1` (csak 2 m/s alatt kapcsol, W06 4.6), tolatás ellenkormánnyal legfeljebb 2 s-ig; ha mögötte 3 m-en belül autó áll, féken vár | lejárt az idő, vagy 5 m-t tolatott |
| `reset` | 30 s-on belül a harmadik `reverse`; vagy kimaradt a kapuja (`GateMissed`) | visszahelyezést kér a bírótól | a bíró áthelyezte |

A `spin-stop` és a `reverse` után `turn` következik, ha az irányhiba 90° fölött van, egyébként `race`; más átmenet nincs. A `spin-stop` a szándékos tolatásra nem vonatkozik: különben a tolatás „hátrafelé haladásnak" számítana, és a két állapot végtelenül váltaná egymást. A 4 m/s-os alsó határ kell, mert álló autónál az úszási szög zaj. A `GateMissed` ága nélkül a kapuját vesztett AI a futam végéig körözne anélkül, hogy kört teljesítene.

**Rajt:** reakcióidő a `LightsOut` után 0,15–0,40 s (18–48 lépés; képességfüggő, seedelt), kipörgésgátlóval. Az első 6 s-ban a saját rajtsávját tartja, és fokozatosan tér át az ideális ívre; ezalatt nem előz, a `d_min` kétszeres.

**Célba érés után:** levezető kör legfeljebb 33 m/s célsebességgel, az ideális ívtől a szélesebb oldal felé 3 m-rel eltolva; nem áll meg az úttesten, a még versenyzőket nem akadályozza.

**Nehézség** (`data/ai/params.json`, csomagonként; a köztes szint lineárisan interpolált):

| Paraméter | 0,90 | 1,00 |
|---|---|---|
| Célsebesség-szorzó `m` | 0,90 | 1,00 |
| Zaj a célsebességen (seedelt, 17–31 s periódusú) | ±2% | ±0,5% |
| Fékpont-előrehozás `Δ_fék` | 12 m | 0 m |
| Reakcióidő (± 0,03 s seedelt szórás) | 0,37 s | 0,18 s |

**Tapadást, motorerőt, tömeget a képesség nem állít.** A játékos helyzete a célsebességet nem befolyásolja.

**Ütemezés és költség:** kormányzás és sebességtartás minden lépésben; tervezés (ütközéskerülés, oldaleltolás) minden negyedik lépésben, a rajtszám szerint eltolva, hogy a költség ne egy lépésre essen; ≤ 15 µs autónként lépésenként (D-REF). Minden véletlen az „ai" folyamból, a **rajtszám** szerint elágaztatva: egy autó elhagyása vagy hozzáadása a többi véletlenét nem változtatja meg.

### 4.5. Futamnapló és hibakereső rétegek

- **Futamnapló** (`race-log.json`): fejléc (build-azonosító, pálya, mezőny, seed, a szabály-, AI- és profilfájlok hash-e), a versenybíró minden eseménye tickkel, továbbá az érintések és az AI viselkedés-állapotváltásai — a tesztek, a visszajátszás (W20) és a hibajelentések alapja. A futamnapló-hash a kanonikus mezősorrendű eseménysorból készül (W02 4.8). Kapufutásban a kapu bizonyíték-könyvtárába kerül.
- **Mérési fogalmak** (a W10-zel közösek): *érintés* — autó–autó ütközés-esemény (W06 4.8), ugyanazon pár 1,0 s-on belüli eseményei egynek számítanak, és mindkét autó számlálóját növelik; *beragadás* — 3 s-ig 1 m/s alatt gázadás mellett, vagy `Green` alatt 10 s-nál hosszabb állás gáz nélkül is (a némán várakozó autó se maradjon észrevétlen); a célba ért autó egyikbe sem számít.
- **Rétegek** a W03 overlayén (`src/debug`): az AI célpontja és előretekintése, célsebesség és tényleges sebesség, tervezett oldaleltolás, viselkedés-állapot; kapuk és a várt kapu autónként; rangsor-tábla.

### 4.6. Adatszerződés a HUD felé

A pillanatkép versenyblokkja; a HUD (W17), a 3D rajtlámpa és a jelzőpanelek (W15), a hang (W18) kizárólag ebből és az eseményekből dolgozik, saját időt, sorrendet, különbséget nem számol.

| Hatókör | Mezők |
|---|---|
| Munkamenet | fázis, `lightsOn` (0–5), versenyidő, összes kör, zászló szektoronként, a futam leggyorsabb érvényes körének autója és ideje |
| Autónként | helyezés, teljesített körök, szektor, `s` (minitérkép), utolsó és legjobb érvényes köridő, különbség a vezetőhöz és az előtte haladóhoz (idő vagy kör), a folyó kör érvényessége, figyelmeztetések, büntetések, kihagyott kapu és rossz irány jelző, célba ért jelző |
| A játékos autójára | a folyó kör ideje; szektoridők a saját és a futambeli legjobbhoz viszonyítva; folyamatos `delta` a saját legjobb körhöz |

A `delta` a legjobb érvényes kör 10 m-enként tárolt időjegyzékéből lineáris interpolációval adódik; amíg nincs érvényes kör, a mező „nincs adat" jelzésű, nem 0.

### 4.7. Költségvetés

| Elem | Korlát (D-REF) |
|---|---|
| Versenybíró lépésenként, 20 autóval (a két hely együtt) | ≤ 20 µs |
| AI autónként lépésenként, a negyedelt tervezéssel együtt | ≤ 15 µs (20 autó: 0,30 ms) |
| Járműfizika autónként (W06 4.12) | ≤ 40 µs (20 autó: 0,80 ms) |
| Közös rész: segédek (W07 4.10: 0,10 ms), bíró, pillanatkép, telemetria | ≤ 0,2 ms |
| 20 autó teljes lépése | ≤ 1,3 ms (0,80 + 0,30 + 0,20) |
| Allokáció a `sim/race` és a `sim/ai` útvonalán, állandósult állapotban | 0 (a W02 4.1 mérésével) |

A mérésben a telemetria az éles alapbeállítással fut. A 64 csatornás, minden tickes mérőmód (W02 4.9, ≤ 0,1 ms) a segédekkel, a bíróval és a pillanatképpel együtt 0,24 ms, tehát a közös részbe nem fér bele.

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. Az AI ugyanazt a járműmodellt és segédréteget használja, mint a játékos; AI-specifikus fizikai szorzó tilos. Minden idő szimulációs lépésben; a versenybíró az egyetlen igazságforrás.

**T-W09-01 — Versenybíró-mag és munkamenet**
Cél: 4.1 állapotai és eseményei. Lépések: munkamenet-beállítás (körszám, mezőny, szabálycsomag, seed); a bíró két lépésbeli helye (2. és 8.); fázisok; szintvezérelt `GRID_READY`; bekötés az alkalmazás állapotgépébe; szabálycsomagok kizárólag adatból, sémával; események. Elfogadás: a 4.1 fázistáblájának minden átmenetére és minden tiltott párjára egységteszt; `RENDER_READY` nélkül 1200 lépés után is `Grid`; a W02 lépéssorrend-tesztje zöld.

**T-W09-02 — Rajtprocedúra és korai rajt**
Cél: 4.1 rajtja és 4.2. Lépések: rajtrács-lehelyezés és nyugalom-feltétel; lámpák a szimulációs ütemezővel (W02), egész lépésben; seedelt tartás az ötödik lámpától; `LightsScheduled`; `driveEnabled` és féktartás; `JumpStart` és `EarlyThrottle` a szabálycsomag szerint. Elfogadás: W09-G1 (SC-RACE-START).

**T-W09-03 — Időmérés és körérvényesítés**
Cél: 4.1 időmérése és körérvényesítése. Lépések: a `gatesCrossed` helyzet-alapú hívása; várt-kapu mutató; az `e` szabály három ága; lépésen belüli interpoláció; szektor- és köridők; teljesített és érvényes kör külön. Elfogadás: W09-G2 és QG-RACE-01 (mind a hat eset a várt ítélettel).

**T-W09-04 — Rangsor, különbségek, célba érés, eredmény**
Cél: 4.1 rangsora, különbségei, célba érése és végeredménye. Lépések: rendezési kulcs a negatív kezdő haladással; helyben rendezés; különbség kapunként; befagyasztás; időkorlát; a végeredmény külön kulcsa. Elfogadás: a 7. fejezet rangsor-tesztjei; köztük: egy 4 kört teljesítő autó a vonalat hamarabb átlépve is az 5 körösök mögé kerül, és +5 s büntetés a 3 s-mal mögötte érkező mögé sorolja a célba ért autót.

**T-W09-05 — Pályaelhagyás, büntetés, visszahelyezés, sárga zászló**
Cél: a 4.1 pályaelhagyás-, visszahelyezés-, sárgazászló- és szabálycsomag-része. Lépések: négykerekes pályaelhagyás-figyelés; előny-feltétel; figyelmeztetés és büntetés; visszahelyezés a bíró végrehajtásában, ütközésmentes idővel és átfedés-feltétellel; sárga zászló be- és kikapcsolási idővel. Elfogadás: minden szabályra egy sértő és egy szabályos egységteszt mindhárom szabálycsomaggal, a 4.1 táblázatának értékeivel.

**T-W09-06 — Sebességprofil-generátor v1**
Cél: 4.3. Lépések: teljesítmény-burok kimérése a manőver-tesztpaddal; profil-számítás dőléssel és súrlódási körrel; köridő-jóslat; kiírás `data/ai/speed-profiles/<pálya>.<osztály>.json` alá mindhárom osztályra és mindkét kontrollpályára; hash-ellenőrzés a buildben. Elfogadás: minden mintán az oldal- és a hosszgyorsulás a 4.3 szerinti, `k_burok`-kal szorzott határon belül van (tűrés 0,1%); módosított járműfájllal a build megáll; a hat jósolt köridő a W09-G3 `result.json`-jában.

**T-W09-07 — AI ívkövetés**
Cél: 4.4 kormányzása. Lépések: vetítés; ívhossz szerinti cél a sebességvektor keretében; követő képlet a kormányzási gradienssel; ellenkormány-tag. Tiltás: `k·e_oldal/v` alakú tag (12.4). Elfogadás: egyetlen AI-autó repülő köre mindhárom osztályon, mindkét kontrollpályán: 0 pályaelhagyás, 0 falérintés, az ívhiba effektív értéke ≤ 1,0 m, legnagyobb értéke ≤ 2,5 m; előjel-egységteszt egyenesben: az ívtől 1 m-rel **balra** álló, párhuzamos autó kormányparancsa pozitív (jobbra), a jobbra állóé negatív; a körbefordulás-példa (4920 + 25 → 18) egységtesztje.

**T-W09-08 — AI hosszirányú szabályozás**
Cél: 4.4 sebességkövetése. Lépések: előrecsatolás; szabályozó telítésvédelemmel; súrlódási kör; gáz–fék hiszterézis; úszási szög szerinti gázelvétel. Elfogadás: W09-G3; állandó, 40 m/s-os célsebességgel az oválon a beállás utáni 30 s-ban 0 fékezett lépés és ± 0,3 m/s-on belüli sebesség; a zaj a célsebességet soha nem viszi a profil fölé (egységteszt).

**T-W09-09 — Ütközéskerülés és egyszerű előzés**
Cél: 4.4 ütközéskerülése. Lépések: várható oldalhelyzet; biztonságos sebesség; előzés a szabad célsebességből; kikerülés; oldalválasztás tartási idővel; oldalfoglaltság. Elfogadás: SC-RACE-PASS és SC-RACE-BLOCK; a 20 autós rajt utáni 15 s-ban az érintések száma ≤ 4 mindkét kontrollpályán.

**T-W09-10 — Visszatérés, rajt, nehézség**
Cél: 4.4 többi része. Lépések: a viselkedés-állapotok táblája; rajt-reakció és rajtsáv; levezető kör; nehézségi csomagok kizárólag adatból. Elfogadás: SC-RACE-RECOVER; az állapottábla minden sorára belépési és kilépési egységteszt; a szándékos tolatás nem vált `spin-stop`-ra; a W09-G3 képesség-része.

**T-W09-11 — Futam-szcenáriók, futamnapló, rétegek**
Cél: 4.5, 4.6 és a 7. fejezet szcenáriói. Lépések: a futam-harness a W02 4.1 kilenc helyével (minden AI → minden segéd → minden jármű → ütközés → bíró), a rácsnyugalom tényleges ellenőrzésével; napló; negatív tesztek; SC-RACE-SAME és SC-RACE-NOBAND; hibakereső rétegek; a HUD-adatszerződés kitöltése, mezőnként egy forrás-teszttel; kapu-bejegyzések a `tools/gates.json`-ban. Elfogadás: QG-AI-01, QG-RACE-01, QG-SIM-01, W09-G4, W09-G5.

## 6. Kódminőségi elvárások

- A versenybíró tiszta állapotgép: bemenete a kapu-áthaladások és az autók állapota, kimenete események és a versenyblokk; megjelenítő nélkül fut.
- Az AI vezetője és a tervezője külön modul; a szabályozók paraméterei adatfájlban, mértékegységgel. Alapérték a kódban nincs: hiányzó mező sémahiba.
- Az azonosítók (pálya, osztály, szabálycsomag, nehézség) validált `string` típusúak: új elem kódmódosítás nélkül vehető fel.
- Nincs olyan kód, amely az AI-nak a játékos helyzetétől függő sebességet vagy tapadást ad; a review-lista ezt külön pontként ellenőrzi.
- A versenyszabályok (büntetések, küszöbök) adatok (`data/race/rules.json`), szabálycsomagonként.
- Lefedettség a `sim/race` és `sim/ai` alatt ≥ 85% sor, ≥ 75% ág (QG-CODE-02).

## 7. Tesztterv

**1. Statikus:** típus, lint, adat-sémák (`race-rules`, `ai-params`, `speed-profile`); a `sim/race` és a `sim/ai` nem importál megjelenítést, DOM-ot; a `sim/ai` nem írja a járműállapotot.

**2. Egységtesztek**
- Rajt: a lámpák a 120., 240., 360., 480., 600., a kialvás a 600 + H. lépésben; 1000 seedre `H` mindig a [96, 264] tartományban, azonos seedre azonos; `LIGHTS_OUT` előtt nincs hajtás, a lépésében már van; `JumpStart` 0,29 m-nél nincs, 0,31 m-nél van, másik autó lökésére nincs; `EarlyThrottle` csomagonkénti következménye.
- Időmérés: ismert mozgású pont mért áthaladási ideje az analitikustól ≤ 0,5 ms-ra — állandó sebességgel (10, 50, 90 m/s), 15 m/s² gyorsítással és 40 m/s² fékezéssel 10 m/s-nál (várt hiba 0,035 ms); két kapu egy lépésben a hányad sorrendjében; az időbélyeg egy lépéssel eltolt változata a tesztet megbuktatja.
- Érvényesítés: az `e` szabály mindhárom ága páros és páratlan kapuszámmal; két kapunyi visszagurulás után a már teljesített kapuk nem adnak `GateMissed`-et; a rajtrács és a célvonal közé eső kapu nem számít; a hat QG-RACE-01 eset.
- Rangsor: a vonal mögött álló autó a már áthaladt mögött; körhátrány; holtverseny; kereszteződő szakaszok; a kihagyott kapun befagyott autó; befagyasztás; a végeredmény kulcsa büntetéssel és körhátránnyal; időkorlát utáni besorolás érvényes kör nélküli vezetővel is.
- Büntetés és pályaelhagyás: három- és négykerekes eset; 0,4 és 0,6 s; előny nélkül nincs figyelmeztetés; első körben a jósolt kapuköz-idő a mérce.
- Sárga zászló: be- és kikapcsolási idő; a rajt első 5 s-a; álló autó mellett a mezőny elhalad.
- AI: a követő képlet előjelei (bal és jobb kanyar, ívtől balra és jobbra); a sebességvektor és a karosszéria keretének váltása 5 m/s-nál; körbefordulás; telítésvédelem; `v_bizt` álló és haladó autóra (70 m/s, 15 m/s²: 257 m); az előzés követés közben is kivált; oldalfoglaltság; az AI bemeneti típusában nincs játékos-jelző, helyezés és különbség.
- Profil: egyenes–kanyar–egyenes próbapályán a fékpont a 12.2 képlete szerinti mintán ± 1 m; döntött kanyarban a határ nő, fordított dőlésnél csökken.

**3. Determinisztikus szcenáriók**
- SC-RACE-20x5: 20 AI (`gt3`, képesség 0,90–1,00 között egyenletesen), 5 kör, `apex-oval` és `apex-test`, száraz (`dry`) — mind az 5 kört teljesítve célba ér; beragadás 0; visszahelyezés 0; minden kör érvényes; az érintések száma autónként átlagosan ≤ 2.
- SC-RACE-START: 100 seed; a `Countdown` kezdetétől a `LIGHTS_OUT`-ig eltelt lépések száma pontosan `600 + H`. Ugyanez 30/60/144 FPS-nek megfelelő és szabálytalan (≤ 33 ms-os) képkockasorral: a képkockaidőkből összegzett tényleges hossz a beállított idő ± 50 ms-on belül. Szünet és `RENDER_SUSPENDED` a 3. lámpánál: a kialvás ticke változatlan. `RENDER_READY` nélkül nincs `Lights`.
- SC-RACE-SKILL: forgalom nélkül futó egyetlen AI, 0,90 / 0,95 / 1,00 képesség, mindhárom osztály, mindkét pálya — a második kör ideje szigorúan csökken a képességgel; az 1,00-é a jóslat 3%-án belül.
- SC-RACE-NOBAND: a 20 autós futam három változatban: játékos nélkül; a játékossal 150 m-rel az élen; 150 m-rel a mezőny mögött. A játékos autója itt szellem: nem ütközik, nincs a `NearbyCar` listában, és a célba érésbe nem számít — a fizikailag jelen lévő játékos ugyanis a forgalmon át jogosan hat az AI-ra, azzal a köridők egyezése teljesíthetetlen volna. Elvárás: a 20 AI-autó tickenkénti állapot-hash-e bitre azonos. Második rész: ugyanaz a mezőny ugyanazzal a szkriptelt autóval, egyszer játékosként, egyszer AI-szerepben megjelölve — a hash azonos.
- SC-RACE-SAME: egy AI-autó `InputFrame`-sorát felvesszük (7200 lépés), majd a játékos parancsútján, a játékos lépésfüggvényével, azonos segédcsomaggal és kezdőállapottal visszajátsszuk — a tickenkénti állapot-hash bitre azonos. Ez bizonyítja, hogy az AI ugyanazt a járművet vezeti; a W10 SC-IDENT-je ezt bővíti a kopással.
- SC-RACE-PASS: 0,90-es autó 30 m-rel egy 1,00-es előtt az oválon — 20 seedből legalább 19-ben három körön belül helycsere, mind a 20-ban 0 érintés.
- SC-RACE-BLOCK: álló autó az ideális íven, egyszer egyenesben, egyszer az `apex-test` 50 m-es kanyarjában; öt AI érkezik versenytempóban — 0 érintés, mind az öt 20 s-on belül elhalad, sárga zászló alatt is.
- SC-RACE-RECOVER: (a) 180°-kal megpördített, (b) fűre tolt, (c) orral a falnak állított AI-autó — 20 s-on belül ismét ≥ 15 m/s-mal, pályairányban, a pályahatáron belül halad, visszahelyezés nélkül.
- SC-RACE-DET: 20 autó, 7200 lépés, mindkét pálya; három futás egy folyamatban, három külön folyamatban, 30/60/144 FPS és szabálytalan képkockasor — azonos futamnapló- és állapot-hash.
- SC-RACE-NEG: a QG-RACE-01 hat esete szkriptelt játékossal az `apex-test`-en (az 1–4. és a 6. esetnél szkriptelt helyzetsor is elég, az 5. valódi járművel fut); a várt ítélet a futtatás előtt rögzített:

| # | Eset | Várt ítélet |
|---|---|---|
| 1 | kihagyott kapu: a 3. kaput a sávján kívül kerüli meg, majd végigmegy a körön | elutasítva: `GateMissed`, a célvonalon a teljesített körök száma nem nő |
| 2 | rossz irány: a célvonal után megfordul, és egy teljes kört visszafelé tesz meg | elutasítva: 0 új kör, 2 s után `WrongWay` |
| 3 | dupla érintés: a célvonalon előre, hátra, előre | az ismétlés elutasítva: összesen egy elfogadott áthaladás |
| 4 | állás a kapuban: 5 s a célvonalon, ± 0,1 m mozgással | az ismétlés elutasítva: legfeljebb egy elfogadott áthaladás |
| 5 | levágás: az `apex-test` hajtűjének két szára között, valódi járművel | elutasítva: a hajtű csúcsának kapuja hiányzik, a kör nem zárul |
| 6 | pozitív kontroll: visszahelyezés, utána egy tiszta kör | a visszahelyezés köre teljesített, de érvénytelen; a következő kör **elfogadva**, érvényes |

**4. Integráció** (megjelenítés nélkül): az alkalmazás állapotgépe + versenybíró: `Loading` → `Grid` → `Countdown` → `Racing` → `Finished` → `Results` → `REMATCH`, a 4.1 fázistáblája szerinti bírófázisokkal; a `REMATCH` utáni azonos seedű futam hash-naplója azonos az elsőével.

**5. Böngészős füstteszt:** teljes futam 20 autóval az oválon gyorsított időben; 0 `console.error`, 0 nem kezelt hiba; a futamnapló-hash megegyezik a Node-ban futtatottéval, ha a két motor azonos verziójú, egyébként tájékoztató (W02 4.8).

**6. Képernyős és teljesítményteszt (D-REF):** a rajt első 10 másodperce 20 autóval — képkockaidő p50, p95, p99 a QG-PERF-01 formájában, itt tájékoztató; a W09-G5 mérése; a hibakereső réteg lámpái a bíró `lightsOn` értékéhez képest ± 1 képkockán belül. A visszaszámlálás alatti képkockaidő előzetes QG-LOAD-03 mérés, NOT RUN lehet.

**7. Kézi próba (a tulaj):** rajt a mezőnyből billentyűvel, 3 kör az oválon; gázadás felengedett fékkel a lámpák alatt „Normál" csomaggal (jelzés, az autó áll) és „Szigorú" csomaggal (+5 s); egy kapu kikerülése (jelzés, visszahelyezés-ajánlat); megfordulás (2 s után „rossz irány"). A jegyzőkönyv minden sora: várt jelzés, látott jelzés, egyezik-e.

## 8. QA-kapuk

**Belépési kapuk:** W05, W06, W07 kilépési kapui (a W07-G6 emberi próba PASS vagy dokumentált HOLD).

**Kilépési kapuk** (a bizonyíték helye `game/evidence/W09/<kapu>/`, pályánként alkönyvtárral, ahol a tábla pályát nevez meg):

| Kapu | Mérőszám | Küszöb | Mérés | Bizonyíték |
|---|---|---|---|---|
| QG-AI-01 | SC-RACE-20x5, mindkét kontrollpálya; SC-RACE-SAME | 0 beragadt, 0 visszahelyezett, 20/20 autó 5 teljesített körrel, minden kör érvényes, érintés ≤ 2 / autó; az AI a játékos lépésfüggvényét használja (hash-egyezés) | `npm run gate -- QG-AI-01 --sprint W09 --scenario SC-RACE-20x5 --track apex-oval`, majd `--track apex-test` | `game/evidence/W09/QG-AI-01/apex-oval/`, `…/apex-test/` |
| QG-RACE-01 | SC-RACE-NEG, a 7. fejezet táblája | az 1–5. eset elutasítva, a 6. (pozitív kontroll) elfogadva | `npm run gate -- QG-RACE-01 --sprint W09` | `game/evidence/W09/QG-RACE-01/` |
| QG-SIM-01 | SC-RACE-DET, 20 autó | bitre azonos futamnapló- és állapot-hash mind a hat futásban és minden képkockasorral | `npm run gate -- QG-SIM-01 --sprint W09` | `game/evidence/W09/QG-SIM-01/` |
| QG-CODE-02 | lefedettség a `sim/race` és a `sim/ai` alatt, külön ítélve | ≥ 85% sor, ≥ 75% ág | `npm run gate -- QG-CODE-02 --sprint W09` | `game/evidence/W09/QG-CODE-02/` |
| QG-REG-01 | a 9. fejezet tételes listája | minden korábban PASS kapu újra PASS | `npm run gate -- all` | `game/evidence/W09/QG-REG-01/` |
| W09-G1 | rajt, SC-RACE-START | a lámpák csak `RENDER_READY` után; a `LIGHTS_OUT` csak a bírótól; a hossz lépésre pontos (0 lépés eltérés), képkockasorral ± 50 ms | `npm run gate -- W09-G1 --sprint W09` | `game/evidence/W09/W09-G1/` |
| W09-G2 | időmérés pontossága | ≤ 1 ms eltérés az analitikus áthaladási időtől, a 7. fejezet minden mozgására | `npm run gate -- W09-G2 --sprint W09` | `game/evidence/W09/W09-G2/` |
| W09-G3 | AI és profil egyezése, SC-RACE-SKILL | a 100%-os AI repülő köre a jósolt köridő 3%-án belül mind a hat osztály–pálya párra; a képesség szigorúan monoton | `npm run gate -- W09-G3 --sprint W09` | `game/evidence/W09/W09-G3/` |
| W09-G4 | nincs gumiszalag és rejtett tapadás, SC-RACE-NOBAND | az AI-autók állapot-hash-e a játékos-szellem mindhárom helyzetében azonos; a játékos-jelölés cseréje nem változtat; 0 játékosfüggő AI-szorzó (review-lista) | `npm run gate -- W09-G4 --sprint W09` | `game/evidence/W09/W09-G4/` |
| W09-G5 | költség és allokáció az SC-RACE-20x5 lépésein (5 futás mediánja) | a 4.7 táblázat szerint | `npm run gate -- W09-G5 --sprint W09 --profile D-REF`; CI-ben csak az allokáció-rész | `game/evidence/W09/W09-G5/D-REF/` |

A W09-G5 ideje hardveres mérés: a tulaj D-REF futtatásáig NOT RUN, a sprint ekkor HOLD. A QG-LOAD-03 itt nem kilépési kapu: a hosszát a W09-G1 méri, a teljes kaput (simasággal) a W19 zárja.

## 9. Nulla-regresszió ellenőrzőlista

- [ ] **QG-REG-01:** minden korábban PASS kapu a W09 buildjén újrafuttatva PASS (`npm run gate -- all`). Kivétel nincs; a hardveres és tulajdonosi rész a D-REF gépen ismétlendő, addig HOLD. Tételesen:

| Sprint | Újrafuttatandó kapuk | Amire a W09 hat |
|---|---|---|
| W01 | QG-CODE-01, QG-BUILD-01, QG-STAB-01, W01-G1…G5 | új modulok a függőségi határokon belül; a befagyasztott legacy-útvonalakon 0 változás a `699b8be` óta (W01-G3) |
| W02 | QG-SIM-01 (SC-DET-01…03), QG-SIM-02, QG-CODE-02, QG-CODE-03, W02-G1…G4 | a lépéssorrend 2., 3. és 8. helye megtelik; átmenet-tábla; allokáció |
| W03 | QG-STAB-01, QG-STAB-02, QG-STAB-04, QG-PERF-01 (kalibrációs jelenet), W03-G1…G6 | hibakereső rétegek; `RENDER_READY` után nincs új shader (W03-G4) |
| W04 | QG-LOAD-02 (asset-rész), QG-LEGAL-01, QG-MEM-02, W04-G1…G5 | a profil- és szabályfájlok a buildben |
| W05 | QG-CODE-02, QG-RACE-01 (infrastruktúra, 6/6), QG-STAB-02, W05-G1…G6 | a v1 profil felülírja a v0 fájljait, és a mért határai nagyobbak a W05 4.8 táblázatánál; a W05-G6 ezért a tesztadatként megőrzött v0 profilokon fut tovább, változatlan arany-hash-sel |
| W06 | QG-SIM-01 (M-FPS, SC-FIELD-20), QG-HAND-01 (fizikai szint), QG-HAND-02, QG-HAND-03, QG-CODE-02, W06-G1…G6 | a fizika nem változik |
| W07 | QG-HAND-01 (lépcsős analóg parancs), QG-HAND-04, W07-G1…G6 (a billentyű sávja a W07-G1) | rajtzár-bemenet, `InputFrame` |
| W08 | QG-STAB-02, QG-STAB-03, W08-G1…G5 | 20 autós mezőny: minden külső ütközőtől ≥ 0,30 m, belső nézetben a saját belső felületektől ≥ 0,15 m |

- [ ] A W06 arany manőver-jelentései és a W07 próbái **bitre** változatlanok.
- [ ] Új arany-referenciák: az SC-RACE-20x5 futamnapló-hash-e pályánként; a hat sebességprofil hash-e. Az AI-paraméterek, a szabályok vagy a profil változása viselkedésváltozás: külön PR, előtte/utána köridő- és érintés-táblával.
- [ ] A `selftest:gates` bővült, mindegyik a várt okkal bukik: fali óra a `sim/race` alatt; a `sim/ai` írja a járműállapotot; `isPlayer` mező az AI bemeneti típusában; hiányzó mező a `rules.json`-ban; elavult hash-ű sebességprofil.
- [ ] A legacy tiltott útvonalai érintetlenek.

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| Az AI a valódi fizikával instabil a határon | megpördülő mezőny | a profil a kimért burok 96%-át használja; a képesség és a zaj szorzata nem lépi túl a 100%-ot; sebességfüggetlen csillapítású kormányképlet, ellenkormány és úszási szög szerinti gázelvétel (4.4, 12.4) |
| A 20 autó az `apex-test` 12 m széles technikás szakaszán összetorlódik | a QG-AI-01 FAIL (az első változat 63 érintése) | `v_bizt` minden elöl haladóra; dupla `d_min` a rajt után; kikerülés sárga alatt is; ha így sem teljesül, a sprint HOLD — a kapu csak az oválon nem adható ki |
| A rajt tömeges ütközéssel indul | rossz első benyomás | rajthely-távolság a pályaadat-validátorban; reakcióidő-szórás; a rajtsáv tartása 6 s-ig, kétszeres `d_min`, előzési tilalom |
| A kihagyott kapu „befagyasztása" frusztráló | játékos-panasz | egyértelmű jelzés és visszahelyezés-ajánlat; a „Könnyű" csomagban 5 s után automatikus visszahelyezés |
| A profil és a tényleges autó eltér | az AI túl lassú vagy kicsúszik | W09-G3; elavult hash-ű profilnál a build megáll, a profilt a `game/tools/speed-profile` állítja elő újra |
| A 20 autós lépés költsége mobilon | QG-PERF kockázat | tervezés ritkítása; a W19 mérlegeli a szimuláció workerbe helyezését |

**Visszaállás** (a kisebbtől a nagyobb felé; a fizika, a bemenet és a pályarendszer egyik lépésben sem változik):

1. **Hibás hangolás:** a `data/ai/params.json`, a `data/race/rules.json` vagy a `data/ai/speed-profiles/` érintett fájljának visszaállítása az előző commitra. Ellenőrzés: `npm run test:sim`, majd QG-AI-01, W09-G3, W09-G4.
2. **Hibás AI-kód:** a `sim/ai` PR-jának revertje. A versenybíró AI nélkül is teljes futamot vezet (egyedül futó játékos), ezért az ág közben játszható. Ellenőrzés: `npm run gate -- all --sprint W09`.
3. **Hibás versenybíró-kód:** a `sim/race` PR-jának revertje az utolsó olyan commitra, ahol a QG-RACE-01 és a W09-G1 PASS volt. A modul nem távolítható el: nélküle nincs `GRID_READY` és `LIGHTS_OUT`, az alkalmazás a `Grid` állapotban maradna. Ellenőrzés: `npm run gate -- all --sprint W09`, és a W02 lépéssorrend-tesztje.

Kapcsolóval kikapcsolt régi ág egyik esetben sem marad a kódban.

## 11. Leadandók és Definition of Done

**Leadandók:** `sim/race` versenybíró; `sim/ai` vezető és tervező; `game/tools/speed-profile` és hat profil (`data/ai/speed-profiles/`); `data/race/rules.json`, `data/ai/params.json` és sémáik; futam-harness és negatív tesztek; futamnapló-formátum; hibakereső rétegek; a HUD-adatszerződés; `game/evidence/W09/`.

**Átadott felületek:** versenyblokk (W17), `lightsOn` és szektorzászlók (W15), `LightsScheduled` és események (W18), futamnapló és érvényes kör (W20), `AiDriver` bármely autóra (W19 mérőfutás), bíró-bővítési pontok: DRS-engedély, box, kék zászló (W10); szabályértékek és szcenáriók (U03).

**Kész, ha:**

- [ ] a T-W09-01…11 lezárva, bizonyítékkal;
- [ ] QG-AI-01, QG-RACE-01, QG-SIM-01, QG-CODE-02, QG-REG-01, W09-G1…G5 **PASS**; a W09-G5 ideje és a kézi próba a tulaj méréséig NOT RUN, a sprint addig HOLD;
- [ ] a 7. fejezet minden egység- és szcenáriótesztje zöld (`npm test`, `npm run test:sim`), köztük az SC-RACE-PASS, -BLOCK és -RECOVER;
- [ ] a 2.2 táblázat minden S-tétele lezárva, bizonyítékkal;
- [ ] a 9. fejezet listája kipipálva;
- [ ] a `plans/README.md` állapottáblája frissítve.

## 12. Függelék

### 12.1. Típusvázlatok

```ts
type SessionPhase = 'Grid' | 'Lights' | 'Green' | 'Checkered' | 'Finished';

interface CarRaceState {
  readonly carId: number;           // rajtszám; a véletlen-folyam elágaztatásának kulcsa
  position: number;                 // 1-től
  lapsCompleted: number;
  nextGateIndex: number;            // a várt kapu; kezdetben 0 (célvonal)
  progressM: number;                // a kapu utáni út; az első célvonal-áthaladásig negatív
  lastGateTimeSec: number;          // lépésen belül interpolált
  currentLapValid: boolean; missedGate: boolean; wrongWay: boolean;
  lastLapSec: number; bestLapSec: number;          // −1: nincs adat
  gapToLeaderSec: number; gapToAheadSec: number;   // −1: nincs adat
  lapsBehindLeader: number;
  warnings: number; penaltiesSec: number;
  finished: boolean; finishTimeSec: number;        // büntetés nélkül
}

interface RaceDirector {
  /** 2. hely (W02 4.1): fázis, lámpák, rajtzár, féktartás. */
  beginStep(clock: SimClock, cars: readonly VehicleState[]): void;
  /** 8. hely: kapuk, idő, rangsor, visszahelyezés — az ütközés utáni helyzetből. */
  endStep(clock: SimClock, prevPos: readonly Vec3[], cars: readonly VehicleState[],
          track: TrackQuery): void;
  requestReset(carId: number): void;
  readonly phase: SessionPhase;
  readonly lightsOn: number;        // 0…5
  readonly driveEnabled: boolean;
  readonly sectorYellow: readonly boolean[];
  readonly standings: readonly CarRaceState[];
}

interface AiSelfState {             // az előző lépés végi állapot
  sM: number; lateralM: number;     // balra pozitív (W05)
  posXM: number; posZM: number; headingRad: number; courseRad: number;
  speedMps: number; forwardSpeedMps: number; bodySlipRad: number;   // jobbra pozitív (W07)
  gear: number; wheelsOffTrack: number;
}

interface NearbyCar {               // nincs benne játékos-jelző
  gapM: number;                     // pályamenti hézag, elöl pozitív
  lateralM: number; lateralSpeedMps: number; speedMps: number;
  lengthM: number; widthM: number;
}

interface AiRaceView {              // nincs benne helyezés és különbség
  phase: SessionPhase; lightsOutAgeSec: number;     // −1 a kialvás előtt
  yellowAhead: boolean; missedGate: boolean; finished: boolean;
}

interface AiDriver {
  step(self: AiSelfState, race: AiRaceView, nearby: readonly NearbyCar[],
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
| eredmény a nyers haladásból, hátrány 24 m/s-mal osztott távolságból | teljesített körök és mért idő, büntetéssel; befagyasztott végeredmény |

### 12.4. A kormányképlet kiválasztása

Lektori próbafutás a `main` ág fizikáján, segédrétegén és sebességprofiljain (Node, 120 Hz, egy autó, 100%-os képesség, repülő kör). A hosszirányú szabályozás minden sorban a 4.4 szerinti, az ellenkormány-tag az utolsó sor kivételével bekapcsolva. Az adat a képletek összevetésére való, nem kapu-bizonyíték; a W09-G3-at a lezárt W05–W07 buildjén kell mérni. Cellánként: legnagyobb ívhiba / effektív érték (m); eltérés a jósolt köridőtől.

| Változat | ovál GT3 | ovál formula | ovál hypercar | test GT3 | test formula | test hypercar |
|---|---|---|---|---|---|---|
| karosszéria kerete + `k·e/v`, k = 1 1/s | lefut | lefut | lefut | lefut | 0,8 / 0,2; +2,4% | lefut |
| ugyanez, k = 0,5 1/s | lefut | 0,7 / 0,2; +2,2% | 2,4 / 0,9; +2,2% | lefut | 0,9 / 0,2; +2,0% | lefut |
| ugyanez, k = 1, fordított előjellel | lefut (5 s) | lefut (7 s) | lefut (6 s) | lefut (4 s) | lefut (5 s) | lefut (4 s) |
| **a 4.4 képlete, T = 0,75 s** | 1,1 / 0,3; +0,4% | 1,9 / 0,9; +1,8% | 0,9 / 0,4; +1,5% | 2,0 / 0,5; −1,3% | 0,9 / 0,3; +1,7% | 1,6 / 0,4; −0,6% |
| a 4.4 képlete, T = 0,60 s | 1,0 / 0,2; +0,4% | 1,2 / 0,5; +1,9% | 0,5 / 0,2; +1,5% | 4,7 / 0,9; +2,0% | 0,6 / 0,2; +1,8% | 1,2 / 0,3; +0,6% |
| a 4.4 képlete, T = 0,90 s | 1,3 / 0,3; +0,4% | 2,5 / 1,2; +1,6% | 1,5 / 0,5; +1,5% | lefut | 1,4 / 0,5; +1,7% | 1,6 / 0,6; −1,1% |
| a 4.4 képlete, ellenkormány nélkül | mint a 4. sor | mint a 4. sor | mint a 4. sor | lefut | 0,9 / 0,3; +1,7% | lefut |

„Lefut": az autó 9 m-nél messzebb kerül az ideális ívtől. 0,95-ös és 0,90-es képességgel a 4.4 képlete mind a hat páron végigmegy, és a köridő szigorúan nő. `T` = 0,70–0,85 s között mind a hat pár legfeljebb 2,4 m-es ívhibával végigmegy; 0,65 s-nál a GT3 a hajtű után már lefut — ezért ilyen szűk a hangolási sáv.
