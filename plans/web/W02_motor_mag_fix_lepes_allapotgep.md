# W02 — Motor-mag: fix lépésű ciklus, állapotgép, konfiguráció, hibakezelés, telemetria-váz

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | Web |
| Előfeltétel | W01 kilépési kapui (QG-CODE-01, QG-BUILD-01, QG-STAB-01, W01-G1…G4; a W01-G5 lehet NOT RUN) |
| Érintett könyvtárak | `game/src/core/**`; `game/src/game/**` (a ciklus és az állapotgép bekötése, globális hibakezelők, hibaképernyő, fejlesztői állapotsor); `game/src/sim/index.ts` és `game/src/sim/probe-system.ts` (próbarendszer); `game/tests/unit/**`, `game/tests/sim/**`, `game/tests/e2e/**`, `game/tests/fixtures/violations/**`; `game/tools/gates.json`, `game/tools/check-bundle.mjs`, `game/eslint.config.mjs`; `game/evidence/W02/**` |
| Tiltott területek | a legacy (`index.html`, `lib/`, `godot/`, `android/`, `tracks/`, `scripts/`, `vercel.json`; alapvonal: `699b8be`); `game/src/render/**`, `game/src/sim/vehicle/**` és társai — ezek más sprintek. Kivétel: a `core` felületének változását követő, viselkedést nem érintő hívás-igazítás, külön commitban |
| Kapcsolódó hibák | DEF-014, DEF-017, DEF-027, DEF-029, DEF-030, DEF-032, DEF-033, DEF-034, DEF-008 |
| Kapcsolódó kapuk | QG-SIM-01, QG-SIM-02, QG-CODE-02, QG-CODE-03; sprintkapuk: W02-G1…G4; újrafuttatva: a W01 kapui (9. fejezet) |
| Átvett elemek | RE-025 (rétegenkénti vezetési napló: az előre foglalt gyűrűpuffer gondolata, szimulációs lépéshez kötve — 4.9); RE-030 (percekig tartó visszaszámlálás) és RE-031 (háttérfülön beragadó rajt) tanulságként, bukó teszttel: SC-COUNT-01, SC-HIDDEN-01. Legacy kódsor nem kerül át |
| Közös szabályok | `plans/KOZOS_ALAP.md`, `plans/SPRINT_TERKEP.md` W02 szakasza |

## 1. Cél és eredmény

**Cél:** egy megjelenítéstől független, determinisztikus futtatómag, amelyre a fizika, az AI, a versenybíró és a megjelenítés úgy épül, hogy a szimuláció eredménye soha nem függ a képkockasebességtől, és az állapot soha nem „bárhonnan írható".

**Mérhető eredmények:**

1. Ugyanaz a bemeneti napló 30, 60 és 144 FPS megjelenítés, valamint szabálytalan képkockaidők mellett **bitre azonos** állapot-hash-t ad (QG-SIM-01).
2. Amíg a képkockaidő ≤ 100 ms, a szimulációs idő nem marad el a fali órától: a lefutott lépések száma ⌊eltelt idő × 120⌋ (QG-SIM-02); ha elmarad, az **naplózott időadósság**, soha nem néma.
3. Az állapotgép átmenet-táblája teljes: mind a 299 állapot × esemény párra (13 × 23) teszt rögzíti, mi történik.
4. 100 újraindítás után nulla maradó figyelő, időzítő és erőforrás.
5. A `core` és `sim` alatt a lefedettség ≥ 85% sor, ≥ 75% ág.

**Nem cél:** járműfizika, pálya, megjelenítés, valódi bemeneti eszközök. A sprint „szimulációja" egy próbarendszer (néhány mozgó pont), amely a determinizmus és az interpoláció bizonyítására szolgál.

## 2. Kiinduló állapot

### 2.1. A legacy tanulságai

- **Lassított felvétel alacsony képkockasebességnél:** a régi ciklus előbb 1/20 s-ra vágja a képkockaidőt ([index.html:44548] `const dt=Math.min(rawDt,P0STEER?1/20:1/12);fpsGuard(rawDt);`), majd legfeljebb három 1/60 s-os lépést futtat: [index.html:44597] `while(_P0S.acc>=_P0S.STEP-1e-9&&steps<3){_P0S.acc-=_P0S.STEP;steps++;}`. A vágás a számláló **előtt** történik, ezért a kód saját `dropped` statisztikája sem mutatja: 10 FPS-en a játék jelzés nélkül fele sebességgel fut. Interpoláció nincs, ezért a kép a szimulációs lépések ütemében ugrik (DEF-014).
- **Sztring-állapot, szétszórt átmenetek:** [index.html:38572] `let mode="menu",raceGroup=null,player=null,ais=[],entries=[];` (DEF-032).
- **A rajt a megjelenítéshez és időzítőkhöz kötött:** a visszaszámláló fali órája az első képkocka előtt indul ([index.html:38579] `function _cdArm(){_cdEnd=performance.now()+3600;_cdPauseAt=0;`), és egy időzítő kényszeríti a rajtot, ha a képkockák elakadnak ([index.html:38582] `if(!_P0DESK_OFF)_cdWatch=setTimeout(()=>{if(mode==="countdown"&&!document.hidden)_cdForceGo("watchdog");},6000);}`) (DEF-008).
- **Nem determinisztikus lépés:** a fizikai lépés (a lökés-ág) véletlent használ, és közvetlenül részecskét bocsát ki: [index.html:39501] `for(let i=0;i<3;i++)flame.emit(p.pos.x-fwd.x*2.4+(Math.random()-.5)*.6,p.pos.y+.42` (DEF-017).
- **Elnyelt hibák:** [index.html:5108] `try{applyQuality();}catch(e){}try{scheduleAnimate();}catch(e){}` (DEF-034).
- **Konfiguráció URL-kapcsolókból:** 97 kill-switch, az alap segédszintet is kapcsoló dönti el: [index.html:4901] `brakeBias:56,assist:_P0DRIVE?2:1,glb:null` (DEF-033).

### 2.2. A meglévő váz (`main`, `699b8be`) előzetes értékelése

A `main` ágon ez a mag már él, és a W03–W11 első változata ráépült. A `game/src/core` moduljai: `fixed-loop`, `state-machine`, `config`, `command-queue`, `event-bus`, `scheduler`, `telemetry`, `disposable`, `prng`, `math`, `result`, `logger`, `interpolation`, `hash`. Ez kiindulás, nem elfogadott eredmény: a `game/evidence/W02/` alatti `result.json` fájlok `commit` mezője `nogit`, tehát a mérés nem köthető buildhez (W01 4.6). Ezért minden W02-kapu állapota **NOT RUN**, amíg tiszta klónból újra nem futott.

| # | Megfigyelés | Teendő |
|---|---|---|
| S-01 | A ciklus egész számú akkumulátorral dolgozik, és az eldobott lépést naplózza, de a képkockaidőt **képkockánként külön** kerekíti. Ellenőrző mérés: 400 seedelt, pontosan 10 s-os sorozatból 173 adott 1200 helyett 1199 lépést; állandó 143,9 FPS-en egy óra alatt 41 lépés vész el naplózás nélkül. A meglévő harness ezt egy hozzáadott képkockával fedi el | T-W02-02: maradékhordozás; a pótló képkocka törlendő |
| S-02 | A jelentés-objektum már újrahasznosított, de a W02-G1 bizonyítéka csak az objektum azonosságát nézi, allokációt nem mér | T-W02-02: a 4.1 szerinti allokáció-mérés |
| S-03 | A `Pit`, `Replay`, `Photo`, `Error` állapot megvan. Hiányzik: `RACE_FINISHED` a `Pit` állapotból (a boxban érő futamvég után a játék beragadna), `ENTER_PHOTO` a `Replay` alól, a két `RENDER_…` esemény. A `QUIT_TO_MENU` és az `ABORT` a `BACK_TO_MENU` másolata. Az események azonnal hatnak, nem a 4.4 feldolgozási pontjain | T-W02-04 |
| S-04 | Minden magmodulnak van tesztfájlja; hogy a tesztek ezt a specifikációt fedik-e, nincs igazolva | T-W02-01: tesztenként megfeleltetés; T-W02-02…10 |
| S-05 | A lépésköz forrása egy (`SIM_STEP_SEC`), de a `SIM_DT_SECONDS` elavult álnév még él | T-W02-02: az álnév törlése |
| S-06 | A konfiguráció rétegsorrendje, hibagyűjtése és kiírása megvan. Hiányzik: a felhasználói réteg elkülönített kezelése (4.6), és az „aktuális sprint" a tesztekbe írt `W02` szöveg, így lejárt flag később nem bukna | T-W02-06 |
| S-07 | A telemetria mintánként új objektumot ír a pufferbe; CSV-export nincs; a költség nincs mérve | T-W02-08 |
| S-08 | A kompozíciós gyökér 0,25 s-ra vágja a képkockaidőt (néma időveszteség), és kontextusvesztéskor az állapotgép megkerülésével állítja meg a ciklust | T-W02-04 |
| S-09 | A pillanatkép-pár lépésenként cserél (helyes), de objektumokat tárol, ugrás-sorszám nincs; a `math` minden művelete új objektumot ad vissza | T-W02-03, T-W02-08 |
| S-10 | A parancsnapló a cél-ticket tárolja, az érvényesülés tickjét nem; a futam-harness lépéssorrendje (AI → fizika → ütközés → versenybíró) eltér a 4.1-től | T-W02-05, T-W02-10; a harness igazítása a W09 feladata |

## 3. Hatókör

**Benne van:** ciklus és órák; szimulációs ütemező; interpoláció; állapotgép; eseménybusz és parancssor; konfiguráció és feature flagek; hibakezelés és naplózás; seedelt véletlen, állapot-hash, matematikai alaptípusok; telemetria-váz; erőforrás-hatókörök és szivárgás-figyelő; a próbarendszer és a determinizmus-harness.

**Nincs benne:** bemeneti eszközök kezelése (W07 — itt csak a parancs-típus és a tick-bélyegzés készül el); a versenybíró (W09 — itt csak az állapotgép eseményei); megjelenítés és mérő-overlay (W03 — itt csak az interpolációs pillanatkép formátuma és egyetlen szöveges fejlesztői állapotsor: állapot, tick, összesített időadósság).

## 4. Műszaki specifikáció

### 4.1. Idő és ciklus

- A szimuláció lépésköze **pontosan** 1/120 s; a lépésszám egész (`tick`), a szimulációs idő `tick / 120`.
- Az akkumulátor egész egységekben számol (1 egység = 1/720 000 s; egy lépés 6000 egység), hogy a lebegőpontos felhalmozódás ne okozzon lépéseltérést különböző képkockaidők mellett.
- **A kerekítés maradéka továbbmegy a következő képkockára.** Képkockánként külön kerekítve a hiba összeadódik (S-01), és a QG-SIM-02 lépésszám-feltétele nem teljesíthető. Az átváltás:

```
x        = frameDtSec · 720 000 + maradék
egység   = kerekítés(x)
maradék  = x − egység                     // mindig [−0,5; 0,5], a futam alatt nem nő
akku     = akku + egység
lépés    = ⌊akku / 6000⌋ ;  akku = akku − lépés · 6000 ;  alpha = akku / 6000
```

  Az eltelt időtől való eltérés így a teljes futamra legfeljebb fél egység (0,69 µs), nem képkockánként ennyi.
- A ciklus **nem olvas órát**: a képkockaidőt a hívó (`src/game`) adja át a megjelenítési ütem időbélyegeiből. A `core` és a `sim` soha nem lát fali órát. A hívó a képkockaidőt **nem vághatja le** (a felső vágás néma időveszteség); az első képkocka ideje 0, mert a kezdő időbélyeg az első megjelenítési ütemé.
- Képkockánként legfeljebb 16 lépés fut (133 ms). A 100 ms-os képkocka 12 lépés (a megmaradt tört lépéssel együtt sem több), tehát a QG-SIM-02 tartományában nincs eldobás.
- `planSteps(frameDt)`: mellékhatás nélkül megadja, hány lépés fut majd ezen a képkockán. A W07 ebből osztja a nyers mintákat a képkocka lépéseire; 0 lépésnél a minták a következő lépésre várnak.
- A plafon feletti lépések **időadósságként** kerülnek naplóba (képkocka sorszáma, tick, képkockaidő, lefutott és eldobott lépések, eldobott másodperc, összesített adósság), megjelennek a telemetria futás-összegzőjében és a fejlesztői állapotsorban (a W03-tól a mérő-overlayben). Versenyben az időadósság eseménye a futam jegyzőkönyvébe is bekerül.
- Érvénytelen képkockaidő (negatív, nem véges) programhiba: típusos kivétel.
- Szünet: a ciklus nem lép, a szünetben eltelt fali idő külön számlálóba megy. A lap háttérbe kerülése minden szüneteltethető állapotban (`Grid`, `Countdown`, `Racing`, `Pit`) `PAUSE` eseményt kér az állapotgépen át, nem a ciklusban.
- **Átmeneti képkocka:** szimulációs idő csak olyan képkockából lehet, amelynek az elején **és** az előző képkocka végén is léptető állapot volt (4.4). Így a háttérből visszatérő lap több másodperces első képkockája szünetidő, nem 16 vakon futó lépés és hatalmas adósság; ugyanez védi a `Grid`-be lépést és a `RESUME` képkockáját. A láthatóság visszatérése utáni első képkocka minden állapotban átmeneti (a `Finished` nem szüneteltethető, de ott sem keletkezhet adósság a háttérben töltött időből).
- **Futam-kezdőpont:** minden `Loading`-belépés új szimulációs világot kap: `tick = 0`, üres akkumulátor és ütemező, a véletlen-folyamok a futam seedjéből. Ezért két azonos seedű futam hash-naplója akkor is egyezik, ha a második `REMATCH` után indul.
- **Allokációmentesség:** állandósult állapotban a ciklus egy képkockája nem hoz létre objektumot. A jelentés egy újrahasznosított, a hívó által csak olvasható szerkezet, amely a következő képkockáig érvényes. **Mérés:** a heap növekményét kényszerített szemétgyűjtés **után indítva**, de a mérőszakasz végén szemétgyűjtés **előtt** kell leolvasni (utána csak a megtartott memória látszana, a szemét nem). 2000 képkocka bemelegítés, majd 10 000 képkocka; a mérőszakaszban nem futhat szemétgyűjtés (a teszt figyeli, és ilyenkor ismétel). Küszöb: ≤ 8 bájt képkockánként átlagosan — kisebb, mint a legkisebb JavaScript-objektum, tehát ez a „0 objektum" mérhető alakja. Ellenpróba: egy lépésenként egy objektumot létrehozó változatnak bukni kell.

A képkocka sorrendje a `src/game` kompozíciós gyökérben:

```
1. külső állapotesemények feldolgozása (felület, betöltés, PAUSE/RESUME, RENDER_…) — MINDEN képkockán,
   akkor is, ha a szimuláció nem lép (4.4)
2. eszközök olvasása → bemeneti minták tick-bélyegzése (W07)
3. loop.advance(frameDt) — nem léptető állapotban és átmeneti képkockán 0 lépés, az idő szünetidő
     lépésenként: a lenti lépéssorrend → pillanatkép (4.3) → a lépésben keletkezett állapotesemények (LIGHTS_OUT, RACE_FINISHED)
4. megjelenítés az interpolációs tényezővel (W03)
5. UI és hang a pillanatképből, saját ütemben (W17: gyors elemek ≤ 30 Hz, a többi 10 Hz; W18)
```

**Egy szimulációs lépés rögzített sorrendje** (`tick` növelése után):

| # | Hely | Gazda |
|---|---|---|
| 1 | a tickre esedékes parancsok | W02, W07 |
| 2 | versenybíró: rajtzár, munkamenet-fázis | W09 |
| 3 | AI-vezetők | W09, W10 |
| 4 | segédek | W07 |
| 5 | időjárás és felület | W13, W05 |
| 6 | gumi és járműfizika | W06 |
| 7 | ütközés | W06 |
| 8 | kapuk, idő, rangsor | W09 |
| — | esedékes ütemezett hívások, majd a sorban álló események kézbesítése | W02 |
| 9 | telemetria, állapot-hash | W02 |

A hash azért utolsó, hogy a tick minden hatását lefedje, az ütemezett hívásokét és az eseményekét is; amit ezek megváltoztatnak, azt a rendszerek a következő lépésben látják. A sorrend **adat**: névvel ellátott helyek rendezett listája a kompozíciós gyökérben, amelyet teszt rögzít. Rendszer csak létező helyre jegyezhető be; ismeretlen hely programhiba. Ebben a sprintben a 6. helyen a próbarendszer áll, a többi üres. A sorrend megváltoztatása viselkedésváltozás.

### 4.2. Órák és szimulációs ütemező

- `SimClock`: `tick`, `timeSec`, csak olvasható a rendszerek felé.
- `WallClock`: kizárólag a `game`, `render`, `ui`, `audio`, `debug` rétegben használható.
- Ütemező a szimulációs időben: `scheduleAt(tick, …)`, `scheduleAfter(nowTick, delayTicks, …)`, `every(intervalTicks, startTick, …)` (a meglévő nevek), visszavonható fogantyúval. Azonos tickre eső hívások sorrendje determinisztikus: esedékesség, azon belül bejegyzési sorszám szerint. Az `every` k-adik esedékessége `startTick + k · intervalTicks`, nem az előző hívás idejéből számolt érték. Az ütemező a hozzá tartozó erőforrás-hatókörrel együtt szűnik meg; maradó bejegyzés a szivárgás-figyelőben hibaként jelenik meg.
- A `src/core` és a `src/sim` alatt tilos a böngésző időzítőinek használata (lint, W01 4.4).

### 4.3. Pillanatkép és interpoláció

- Két előre lefoglalt pillanatkép-puffer van (előző, aktuális). A csere **minden lépés végén** történik: a két puffer szerepet cserél, és az új állapot az aktuálisba íródik. Invariáns: `aktuális.tick − előző.tick = 1` (az első lépés előtt 0); 0 lépéses képkockán semmi nem változik, csak az `alpha`.
- A képkocka végi csere hibás lenne: az `alpha` **egy** lépés hányada, miközben 60 FPS-en két, 30 FPS-en négy lépésnyi állapotkülönbséget nyújtana. ±3 ms-os képkocka-ingadozásnál ez legfeljebb 2 lépés helyzethibát ad, 200 km/h-nál 0,93 m-es rángást. A lépésenkénti csere hibája 0; ára egy lépésnyi (8,3 ms) állandó késleltetés.
- A pillanatkép lapos, tipizált tömbökből áll (entitásonként pozíció, orientáció kvaternióként, sebesség, ugrás-sorszám, kerékállapot helye a későbbi sprintekhez), fejléccel: `tick`, `simTimeSec`, entitásszám, sémaverzió.
- A megjelenítés a két pillanatkép között interpolál: pozíció lineárisan, orientáció a rövidebb íven gömbi interpolációval, az `alpha` tényezővel. **Extrapoláció tilos.**
- **Ugrás:** teleportkor (pl. visszahelyezés) az entitás ugrás-sorszáma eggyel nő. Ha az előző és az aktuális sorszám eltér, a képen az aktuális állapot látszik, interpoláció nélkül. Sorszám kell, nem egyképkockás jelző: 144 FPS-en ugyanazt a párt két képkocka is kirajzolhatja, 30 FPS-en pedig a képkocka első lépésében történt ugrást a negyedik lépés párja már nem mutatná. A kamera (W08 `jumped` mezője) a legutóbb látott sorszámmal vet össze.
- A pillanatképet a megjelenítés, a hang és a UI csak olvassa: a nézet típusa csak olvasó függvényeket ad. Fejlesztői buildben **írás-őr** ellenőrzi: a megjelenítés előtt és után számolt ellenőrző összeg eltérése kivétel. (Az `Object.freeze` itt nem használható: nem üres tipizált tömbre kivételt dob.)

### 4.4. Állapotgép

Állapotok: `Boot`, `Menu`, `Loading`, `Grid`, `Countdown`, `Racing`, `Finished`, `Results`, valamint a hibaállapot (`Error`). Alállapotok: `Paused` (a `Grid`, `Countdown`, `Racing`, `Pit` fölött), `Pit` (a `Racing` alatt), `Replay` és `Photo` (a `Finished`, `Results` és `Paused` alól). Együtt 13 állapot és 23 esemény; a tábla ennek mind a 299 párját meghatározza: ami nem szerepel benne, érvénytelen.

**Léptető állapotok** (a szimuláció halad): `Grid`, `Countdown`, `Racing`, `Pit`, `Finished` (kigurulás). A többiben az élő világ áll; a `Replay` saját szimulációs példányt futtat (W20 4.2).

| Honnan | Esemény | Hová | Őrfeltétel / megjegyzés |
|---|---|---|---|
| Boot | `BOOT_COMPLETE` | Menu | konfiguráció feloldva, validálva |
| Menu | `SELECT_RACE` | Loading | pálya- és autóazonosító (validált sztring) létezik a manifestben |
| Loading | `LOAD_COMPLETE` | Grid | a betöltés generációja az aktuális |
| Loading | `LOAD_FAILED` | Menu (hibapanellel) | a generáció az aktuális; a hiba kódja és oka megjelenik |
| Loading | `CANCEL_LOAD` | Menu | a folyamatban lévő betöltés megszakítva, erőforrásai felszabadítva |
| Grid | `GRID_READY` | Countdown | minden autó nyugalomban a rácson (W09), és a `RENDER_READY` az aktuális generációra megérkezett (W03) |
| Countdown | `LIGHTS_OUT` | Racing | **csak a versenybíró** adhatja ki (W09) |
| Racing, Pit | `RACE_FINISHED` | Finished | a versenybíró zárja le; a játékos ekkor a boxban is állhat |
| Racing | `ENTER_PIT` | Pit | boxutca-zóna alapján (W10) |
| Pit | `EXIT_PIT` | Racing | boxutca-zóna alapján (W10) |
| Finished | `SHOW_RESULTS` | Results | |
| Results | `REMATCH` | Loading | a futam-hatókör előbb lezárul |
| Paused | `RESTART_RACE` | Loading | a szünetmenü „újraindítás" pontja (W17); a futam-hatókör előbb lezárul |
| Grid, Countdown, Racing, Pit | `PAUSE` | Paused | a szimuláció áll, az ütemező áll |
| Paused | `RESUME` | a megjegyzett állapot | |
| Paused, Finished, Results | `ENTER_REPLAY` | Replay | W20 tölti meg tartalommal |
| Paused, Finished, Results, Replay | `ENTER_PHOTO` | Photo | visszajátszásból is nyílik (W20 4.5) |
| Replay / Photo | `EXIT_REPLAY` / `EXIT_PHOTO` | a megjegyzett állapot | |
| a `Boot` és a `Menu` kivételével bármely | `BACK_TO_MENU` | Menu | minden futam-erőforrás lezárul; az `Error` állapotból csak akkor, ha a `BOOT_COMPLETE` már megtörtént |
| az `Error` kivételével bármely | `FATAL_ERROR` | Error | hibaképernyő build-azonosítóval |
| bármely | `RENDER_SUSPENDED` | az állapot marad | bekapcsolja a felfüggesztés-jelzőt: 0 lépés, az idő szünetidő (W03 4.3) |
| bármely | `RENDER_RESUMED` | az állapot marad | törli a jelzőt; a játék onnan folytatódik, ahol megállt, az első képkocka átmeneti |

Szabályok:

- Érvénytelen átmenet nem dob és nem történik meg csendben: típusos hibaeredményt ad, az állapot változatlan, a kísérlet naplóba kerül.
- **Két feldolgozási pont van.** Külső esemény (felület, betöltés, megjelenítő) a képkocka elején, a léptetés előtt; szimulációs eredetű esemény (`GRID_READY`, `LIGHTS_OUT`, `RACE_FINISHED`, `ENTER_PIT`, `EXIT_PIT`) az őt kiadó lépés végén. Lépés közben nincs állapotváltás. Ha csak lépéshatáron történne feldolgozás, a nem léptető állapotokban (`Menu`, `Loading`, `Paused`) soha egyetlen esemény sem hatna, és a szünetből nem lehetne kilépni. Mivel a szimulációs esemény még a saját lépésében hat, a következő képkockán érkező `PAUSE` nem nyelheti el a `LIGHTS_OUT`-ot.
- **A `GRID_READY` szintvezérelt:** a két feltételt a versenybíró-hely minden lépésben kiértékeli, és az eseményt akkor adja ki, amikor mindkettő igaz. Egyszeri, elutasított jelzés nem ragaszthatja a játékot a rajtrácsra. A `RENDER_READY` rendszerparancsként lép be a szimulációba, tehát a parancsnaplóban is benne van: különben a rajtrácson töltött tickek száma a gép sebességétől függne, és a visszajátszás eltérne.
- **Visszatérési verem:** a `Paused`, a `Replay` és a `Photo` belépéskor a kiinduló állapotot veremre teszi; legnagyobb mélysége 3 (`Pit` → `Paused` → `Replay` → `Photo`). A `BACK_TO_MENU`, a `RESTART_RACE` és a `FATAL_ERROR` üríti.
- **Felfüggesztés-jelző, nem külön állapot:** kontextusvesztés betöltés közben is jöhet; ha külön állapotba lépnénk, az ott érkező `LOAD_COMPLETE` elveszne, és a betöltés beragadna. Bekapcsolt jelző mellett az élő szimuláció semmilyen állapotban nem lép, de a külső események (pl. `PAUSE`, `BACK_TO_MENU`) hatnak. A W03 „megjegyzett állapota" így maga a változatlan állapot.
- **Kétszintű erőforrás-hatókör.** A **futam-hatókör** a `Loading` belépésekor nyílik, és a `Grid`…`Results` állapotokon, szüneten, boxon, visszajátszáson át él; lezárja a `BACK_TO_MENU`, `CANCEL_LOAD`, `LOAD_FAILED`, `REMATCH`, `RESTART_RACE`, `FATAL_ERROR`. Ide tartoznak a betöltött erőforrások hivatkozásai, a szimulációs világ és az ütemezett hívások. Az **állapot-hatókör** minden állapoté külön: kilépéskor zárul (a képernyő figyelői, feliratkozásai); alállapotba lépés a szülőét nem zárja le. Mindkettőt a szivárgás-figyelő ellenőrzi.
- A `Loading` minden belépéskor új generációszámot kap; az elavult generációjú aszinkron eredmény eldobandó **és felszabadítandó** (megszakítás, gyors újrakezdés).
- **Kivétel a lépés közben:** a megkezdett tick félkész, ezért a ciklus nem lép tovább, a `FATAL_ERROR` a képkocka-kezelő elkapó ágában azonnal hat. Ez az egyetlen eset, amikor az átmenet nem várja meg a feldolgozási pontot.

### 4.5. Eseménybusz és parancssor

- Típusos események; a feliratkozás fogantyút ad, amely az állapot erőforrás-hatókörébe kerül.
- A rendszerek által kiadott esemény sorba áll, és a lépés kézbesítési helyén (4.1) ér célba: szinkron, kiadási sorrendben, azon belül feliratkozási sorrendben. Kézbesítés közben kiadott esemény a sor végére kerül (nincs újrabelépés). Lépésenként legfeljebb 1024 kézbesítés; a túllépés programhiba (önmagát tápláló eseménykör).
- Egy figyelő kivétele nem akadályozza a többit; a kézbesítés végén a hibák összegyűjtve `sim` kategóriájú `fatal` hibát adnak. Az `emit` visszaadott hibalistáját eldobni tilos.
- Parancs (`Command`): típus, cél-entitás, értékek, **cél-tick**. A késve érkezett parancs a következő tickben érvényesül, és a telemetria „késett parancs" számlálóját növeli. Azonos tickre szóló parancsok sorrendje: forrás-prioritás (rendszer, játékos, AI), majd beérkezési sorszám.
- A parancsnapló a visszajátszás (W20) és a determinizmus-teszt bemenete; formátuma verziózott. A bejegyzés az **érvényesülés tickjét** tárolja (`appliedTick`), nem a cél-ticket: egy késett parancs különben a visszajátszásban korábban hatna, mint élőben, és a hash eltérne. Az AI vezetési parancsa nem ezen a soron megy (a lépés 3. helyén közvetlenül a jármű parancspufferébe íródik), és AI-parancs a naplóba sem kerül: a seedből újraszámolódik.
- A sor és a napló előre lefoglalt helyekre ír; a soron következő parancsok kivétele nem hoz létre tömböt.

### 4.6. Konfiguráció és feature flagek

- Rétegek feloldási sorrendje (a későbbi felülírja a korábbit): platform → grafikai profil → pálya és időjárás → járműosztály → autóbeállítás → beviteli eszköz → felhasználói beállítások.
- Minden réteg sémával validált; ismeretlen kulcs, rossz típus, tartományon kívüli érték **hiba** induláskor, pontos útvonallal (`graphics.shadow.cascades: 7 nem esik az 1–4 tartományba`). A kiadott rétegek hibája `fatal`.
- A **felhasználói réteg** kivétel, mert a játékos gépéről jön: egy régi vagy sérült beállítás nem teheti indíthatatlanná a játékot. A hibás kulcs kimarad, az alatta lévő réteg értéke él, és ez kulcsonként `warning` a naplóban, valamint látható értesítés a menüben — nem néma tartalék.
- Az azonosító-mezők (pálya, autó, keverék, preset) típusa validált sztring, nem zárt felsorolás; a létezésüket a manifest dönti el. Új tartalomhoz nem kell kódot módosítani.
- A feloldott konfiguráció kiírható (`config.resolved.json`), és bekerül a telemetria futás-fejlécébe: mindig megmondható, milyen értékekkel futott egy mérés.
- Feature flag: nyilvántartás `azonosító`, alapérték, gazda, lejárati sprint mezőkkel; legfeljebb 10 élő flag; lejárt flag a CI-t megbuktatja. Az aktuális sprint a `tools/gates.json` `currentSprint` mezője, amelyet a sprintnyitó PR emel; a flag lejárt, ha az aktuális sprint eléri a lejárati sprintet.
- URL-paraméter kizárólag fejlesztői buildben (ide számít a mérő, `harness` módú build), dokumentált engedélylistából; éles buildben a kód nem olvas URL-paramétert. A kiolvasás egyetlen helye a `src/core/config` egy függvénye (W01 4.4), amelyet a `src/game` hív; a törzse fordítási idejű fejlesztői ágban van, így az éles build kihagyja, és betöltéskor (pl. Node-os tesztben) nem fut le.

### 4.7. Hibakezelés és naplózás

- Hibataxonómia: kategória (`boot`, `config`, `state`, `sim`, `input`, `asset`, `render`, `audio`, `ui`, `save`, `resource`, `internal`), súlyosság (`fatal`, `recoverable`, `warning`), stabil hibakód, üzenet, kontextus.
- Várható hiba (hiányzó asset, érvénytelen mentés, megszakított betöltés) **eredménytípussal** tér vissza; kivétel csak programhibára.
- `catch` ág háromféle lehet: kezel (megjegyzésben leírva, mit és miért), továbbdob, vagy eredménytípussá alakít. Üres ág nincs (lint).
- Globális kezelők a nem kezelt hibára és az elutasított ígéretre (a `src/game`-ben, mert a `core` nem láthatja a `window`-t): a hiba naplóba kerül, `fatal` esetén az állapotgép hibaállapotba lép; a hibaképernyő mutatja a build-azonosítót és a hibakódot. A hibaképernyő DOM-elem, a megjelenítő nélkül is működik.
- A képkocka-kezelő a következő képkockát a munka **előtt** kéri, és a törzsét elkapó ág védi: a kivételből naplózott `FATAL_ERROR` lesz, így a hiba nem fagyott képként látszik.
- Naplózó modul szintekkel; éles buildben a konzolra csak `warning` és afölötti kerül. A `console.error` mindig valódi hibát jelent — ez a QG-STAB-01 alapja.

### 4.8. Determinizmus-eszközök

- **Seedelt véletlen:** rögzített algoritmus, ismert válaszú tesztvektorokkal; alrendszerenként elágaztatható független folyam (`fork("ai")`, `fork("weather")`), hogy egy alrendszer hívásszáma ne befolyásolja a másikat. Az elágaztatás a szülő **seedjéből** és a címkéből számol, nem a pillanatnyi állapotából.
- **Állapot-hash:** kanonikus sorrendben (entitásazonosító, mezősorrend), a lebegőpontos értékek bitmintáján; a hash algoritmusa rögzített és tesztvektorral védett. A mezők egy **mező-nyilvántartásból** jönnek (modul, mező, típus, sorrend); a W20 sorosítója ugyanezt használja. Nem véges érték a hashelt állapotban programhiba, a mező nevével. Számítás: teszt- és mérőfutásban minden tickben, éles játékban 120 tickenként (W20 4.1 ellenőrzőpontjai).
- **Matematika:** `Vec3`, `Quat`, minimális mátrix-segédek dupla pontossággal; a forró útvonal műveletei a célobjektumba írnak (nincs rejtett allokáció); mértékegység a nevekben (`speedMps`, `yawRateRadPs`, `massKg`).
- **Hatály:** a bitre azonos eredmény követelménye azonos motoron és gépen érvényes, mert a transzcendens függvények (pl. `Math.sin`) motoronként eltérhetnek. A **próbarendszer** ezért csak összeadást, kivonást, szorzást, osztást és négyzetgyököt használ: ezek az IEEE 754 szerint mindenhol bitre azonosak, így az arany hash-napló a CI-n és a fejlesztői gépeken is ugyanaz. Böngészők közötti bitazonosság a teljes játékra nem cél; ha a visszajátszás megosztásához szükség lesz rá, az külön ADR.

### 4.9. Telemetria-váz

- Csatorna-nyilvántartás: név, mértékegység, típus, mintavételi osztó (minden N-edik tick).
- Tárolás csatornánként előre lefoglalt, tipizált gyűrűpufferben; írás allokáció nélkül. Alapkapacitás: 7200 minta (60 s minden tickben mintavételezve); a szcenárió a futás hosszára méretezheti. Betelt puffer a legrégebbi mintát írja felül, a felülírt minták száma a futás-fejlécbe kerül.
- Két idővonal a kézikönyv 5. fejezete szerint: bemeneti eseménysor (`event_t`, forrás, nyers érték, művelet, él) és fizikai mintasor (`sim_t`, `frame_id`, `step_dt`, parancsok, mozgásállapot — a konkrét csatornákat a W06 és W07 tölti fel).
- Futás-fejléc: build-azonosító (W01 4.6: 7 jegyű SHA + dátum, szükség esetén `-dirty`), platform, feloldott konfiguráció kivonata, pálya, autó, gumi, segédek, időjárás, seed, mintavételi sűrűség.
- Export: CSV és JSON; csak nem léptető állapotban vagy fej nélküli futásban indítható, így futam közben nem terheli a képkockaidőt. Léptető állapotban a kérés típusos hibaeredményt ad.
- Költségvetés: ≤ 0,1 ms lépésenként, 64 csatornával, minden tickben mintavételezve (SC-BUDGET-01).

### 4.10. Erőforrás-hatókörök és szivárgás-figyelő

- `Disposable`: egyetlen, többször hívható felszabadító művelet.
- `DisposableStore` (a hatókör megvalósítása, a meglévő néven): fordított sorrendű felszabadítás, hibatűrő (egy elem hibája nem akadályozza a többit, a hibák összegyűjtve továbbadódnak).
- Burkolók DOM-figyelőre (a `src/game`-ben), ütemezett hívásra, eseménybusz-feliratkozásra — ezek csak hatókörön át vehetők fel.
- Szivárgás-figyelő (`LeakRegistry`) fejlesztői és tesztbuildben: élő elemek száma típusonként; a hatókör lezárásakor a hozzá tartozó számláló nulla kell legyen, különben hiba.

### 4.11. Költségvetés

| Elem | Korlát (D-REF) |
|---|---|
| A ciklus saját többlete képkockánként | ≤ 0,05 ms |
| Allokáció állandósult állapotban | 0 objektum képkockánként a `core` útvonalán (mérés: 4.1; ≤ 8 bájt/képkocka) |
| Eseménykézbesítés | ≤ 1 µs eseményenként átlagban |
| Pillanatkép cseréje és kitöltése | ≤ 0,02 ms lépésenként, 20 entitással |
| Telemetria | ≤ 0,1 ms lépésenként |

Az utolsó két sor a szimulációs lépés 20 autós, ≤ 1,3 ms-os keretének közös, ≤ 0,2 ms-os részéből fogy (ebből a versenybíró ≤ 0,02 ms, W09 4.7). Mérés: SC-BUDGET-01. A D-REF-en mért érték az ítélet; a CI-n mért szám csak tájékoztató.

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. A `core` és a `sim` nem importálhat megjelenítést, DOM-ot, fali órát, `Math.random`-ot. Minden feladat tesztekkel együtt kész.

**T-W02-01 — Állapotfelmérés a meglévő `core` modulokról**
Cél: tételes megfelelőségi lista a 4.1–4.11 pontokhoz. Lépések: modulonként jelöld, mely követelmény teljesül, melyik részben, melyik hiányzik, sorhivatkozással; minden meglévő teszthez írd oda, a 7. fejezet melyik esetét fedi; ellenőrizd a 2.2 táblázat S-01…S-10 megfigyeléseit. Tiltás: kódmódosítás ebben a feladatban. Elfogadás: `game/evidence/W02/gap-report.md`, minden 4.x ponthoz állapot és sorhivatkozás.

**T-W02-02 — Ciklus véglegesítése és tesztjei**
Cél: a 4.1 idő- és ciklusrészének teljes megvalósítása. Lépések: (1) maradékhordozás a kerekítésnél; a harness pótló képkockájának törlése; (2) `planSteps`; (3) szünet- és átmeneti-képkocka szabály; (4) egyetlen forrás a lépésközre, az elavult álnév törlése; (5) egységtesztek a 7. fejezet 2.1 esetei szerint; (6) allokáció-mérő teszt a 4.1 mérési szabályával és ellenpróbájával. Elfogadás: a 2.1 tesztjei zöldek; `npm run gate -- W02-G1 --sprint W02` PASS.

**T-W02-03 — Órák, ütemező, pillanatkép, interpoláció**
Cél: 4.2 és 4.3. Lépések: (1) `SimClock` és az ütemező determinisztikus sorrenddel; (2) két pufferes, tipizált tömbös pillanatkép **lépésenkénti** cserével; (3) interpolációs függvények célobjektumba írva; (4) ugrás-sorszám; (5) csak olvasó nézet és írás-őr fejlesztői buildben. Elfogadás: a 7. fejezet 2.2 és 2.3 esetei zöldek.

**T-W02-04 — Állapotgép alállapotokkal, bekötés**
Cél: 4.4 és a 4.1 képkocka-sorrendje. Lépések: (1) az átmenet-tábla legyen adat, pontosan a 4.4 táblája szerint (`RACE_FINISHED` a `Pit`-ből, `ENTER_PHOTO` a `Replay`-ből, `RESTART_RACE`, `RENDER_SUSPENDED`, `RENDER_RESUMED`; a `QUIT_TO_MENU` és az `ABORT` törlendő); (2) a tesztek a 13 × 23-as elvárt mátrixból generálódjanak, amely a tesztben külön, kézzel írt adat, nem az éles tábla másolata; (3) futam- és állapot-hatókör; (4) generációszám, az elavult eredmény felszabadítása; (5) két feldolgozási pont, a szimulációs események a lépés végén; (6) visszatérési verem, felfüggesztés-jelző; (7) a kompozíciós gyökérben a képkockaidő-vágás megszüntetése, háttérbe kerüléskor `PAUSE`, a ciklus leállítása csak az állapotgépen át; (8) fejlesztői állapotsor (állapot, tick, összesített időadósság, legfeljebb 4 frissítés másodpercenként). Elfogadás: `npm run gate -- W02-G3 --sprint W02` PASS; SC-HIDDEN-01 zöld.

**T-W02-05 — Eseménybusz és parancssor**
Cél: 4.5. Lépések: típusos API, sorba állítás és kézbesítési hely, kézbesítési felső korlát, figyelő-hiba összegyűjtése, cél-tick, késett parancs számlálása, verziózott parancsnapló az érvényesülés tickjével, írással és olvasással, előre lefoglalt helyekkel. Elfogadás: a 2.5 esetei zöldek; a napló oda-vissza alakítása bájtra azonos; késett parancsot tartalmazó futás és a naplójából visszajátszott futás hash-sora azonos.

**T-W02-06 — Konfiguráció és feature flagek**
Cél: 4.6. Lépések: rétegek és feloldás, séma-validáció pontos hibaútvonallal, a felhasználói réteg kulcsonkénti kezelése, feloldott konfiguráció kiírása (`config.resolved.json`), flag-nyilvántartás lejárat-ellenőrzéssel a `currentSprint` mezőből, URL-engedélylista csak fejlesztői buildben. Elfogadás: a 2.6 esetei zöldek; `npm run gate -- W02-G4 --sprint W02` PASS (a buildelt csomag szövegében kereső teszt bizonyítja, hogy az URL-olvasás kódja nincs benne; ellenpróba: a mérő buildre ugyanez a keresés talál).

**T-W02-07 — Hibakezelés és naplózás**
Cél: 4.7. Lépések: taxonómia és hibakódok, eredménytípus-segédek, globális kezelők, elkapó ág a képkocka-kezelőben, hibaállapot és hibaképernyő (a W01 oldalán), naplózó szintekkel. Elfogadás: a 2.7 esetei zöldek; a böngészős teszt bizonyítja, hogy egy lépésben dobott kivétel hibaállapotba visz, a hibaképernyőn a hibakód és a build-azonosító olvasható, és további lépés nem fut; üres `catch` 0 (`npm run lint`).

**T-W02-08 — Determinizmus-eszközök, matematika és telemetria-váz**
Cél: 4.8 és 4.9. Lépések: ismert válaszú tesztek a véletlenre és a hash-re; folyam-elágaztatás; mező-nyilvántartás; `Vec3`/`Quat` műveletek célobjektumba író változata; csatorna-nyilvántartás, tipizált gyűrűpuffer, két idővonal, futás-fejléc, CSV- és JSON-export. Elfogadás: a 2.8–2.10 esetei zöldek; a telemetria költsége SC-BUDGET-01-ben ≤ 0,1 ms lépésenként (D-REF; mérés nélkül NOT RUN).

**T-W02-09 — Erőforrás-hatókörök és szivárgás-figyelő**
Cél: 4.10. Lépések: burkolók, fordított sorrend, hibatűrés, számlálók; újraindítási teszt 100 ciklusra a próbarendszerrel. Elfogadás: a 2.9 esetei zöldek; `npm run gate -- W02-G2 --sprint W02` PASS.

**T-W02-10 — Determinizmus-harness és a próbarendszer**
Cél: a QG-SIM-01 és QG-SIM-02 bizonyítása. Lépések: (1) próbarendszer (`game/src/sim/probe-system.ts`): 32 pont, amelyek seedelt erők és parancsok hatására mozognak, a 4.8 szerinti alapműveletekkel; a rajtot az ütemezővel időzíti, és kiadja a `GRID_READY`, `LIGHTS_OUT`, `RACE_FINISHED` eseményt (a W09-ig ő helyettesíti a versenybírót); (2) lépési helyek listája a 4.1 szerint; (3) harness, amely ugyanazt a parancsnaplót 30, 60, 144 FPS-nek megfelelő és szabálytalan képkockaidő-sorozattal lejátssza; (4) hash-összevetés tickenként, eltérésnél az első eltérő tick és mező kiírásával; (5) SC-RT-01 és SC-DEBT-01; (6) az arany hash-napló rögzítése (`game/tests/sim/golden/SC-DET-01.json`). Elfogadás: `npm run gate -- QG-SIM-01 --sprint W02` és `npm run gate -- QG-SIM-02 --sprint W02` PASS, bizonyítékkal.

## 6. Kódminőségi elvárások

- A `core` minden nyilvános függvénye és típusa egy-két mondatos leírást kap: mit garantál, mit nem.
- Nincs alapértelmezett export; nincs osztályon kívüli módosítható modul-szintű állapot.
- A forró útvonalon (ciklus, kézbesítés, pillanatkép) tilos a tömb- és objektum-literál, a lezárás létrehozása és a szórás-operátor; ezt megjegyzés jelzi a fájl elején, és az allokáció-teszt (W02-G1) védi. Kivétel az időadósság-esemény, mert az nem állandósult állapot.
- Minden mágikus szám névvel és mértékegységgel ellátott konstans.
- A tesztek nevei állítások („a 200 ms-os képkocka 16 lépést futtat és 8 lépést adósságként naplóz").
- QG-CODE-03 korlátai: fájl ≤ 400 sor, függvény ≤ 60 sor, komplexitás ≤ 12.

## 7. Tesztterv

**1. Statikus:** `typecheck`, `lint`, függőségi határok — 0 hiba; a `core` nem importál semmit a projekten belülről.

**2. Egységtesztek**

2.1. Ciklus
- 1/60 s állandó képkockaidő 600 képkockán: pontosan 1200 lépés.
- 1/144 s állandó, 1440 képkocka: pontosan 1200 lépés.
- 1/30 s állandó, 300 képkocka: pontosan 1200 lépés.
- 100 különböző seedű szabálytalan sorozat (2–42 ms-os képkockák), mindegyik összege pontosan 10,000 s: mindegyik 1200 lépés, pótló képkocka nélkül.
- Állandó 1/143,9 s, 518 040 képkocka (1 óra): 432 000 ± 1 lépés. (Képkockánkénti kerekítéssel 431 959 — ez a teszt fogja meg a maradékhordozás hiányát.)
- `planSteps(dt)` minden képkockán megegyezik az utána lefutott lépések számával, és nem változtatja meg a ciklus állapotát.
- 200 ms-os képkocka: 16 lépés fut, 8 lépés (0,0667 s) adósság; az esemény mezői helyesek.
- 100 ms-os képkocka: 12 lépés, adósság nélkül — 0,99 lépésnyi megmaradt tört mellett is.
- Szünet alatt 0 lépés; a szünetidő számlálója a képkockaidővel nő.
- Átmeneti képkocka: a `PAUSE` és a `RESUME` képkockája, valamint a `Grid` első képkockája 0 lépés, adósság nélkül.
- Negatív, `NaN`, végtelen képkockaidő: típusos kivétel.
- Az interpolációs tényező mindig a [0, 1) tartományban van.

2.2. Ütemező: azonos tickre eső hívások sorrendje; visszavonás; az `every(7)` 10 000 tick alatt pontosan 1428-szor hív, minden 7-tel osztható tickben.

2.3. Pillanatkép és interpoláció: 1, 2 és 4 lépéses képkocka után is `aktuális.tick − előző.tick = 1`; állandó sebességű pont képi helye szabálytalan képkockaidőknél ≤ 10⁻⁹ m-re a várttól (a képkocka végi csere ezen megbukik); gömbi interpoláció azonos, közel azonos és ellentétes előjelű (`q` és `−q`: ugyanaz az orientáció) kvaternióra, az eredmény hossza 1 ± 10⁻¹²; ugrás a képkocka első lépésében, négylépéses képkockán, és ugrás utáni 0 lépéses képkocka: az ugrás-sorszám eltérése mindkettőben észlelhető, köztes helyzet nem látszik; írás-őr: a nézeten át írt érték kivételt ad.

2.4. Állapotgép: a 299 pár generált tesztekkel; elavult generációjú `LOAD_COMPLETE` eldobása és erőforrásának felszabadítása; `CANCEL_LOAD` közvetlenül `SELECT_RACE` után; `PAUSE` minden megengedett állapotban és visszatérés ugyanoda; `Pit` → `Paused` → `Replay` → `Photo`, majd négy kilépés vissza a `Pit`-ig, közben a futam-hatókör nyitva; `RACE_FINISHED` a `Pit` alatt; `PAUSE` a `LIGHTS_OUT` utáni képkockán; `RESUME` hat 0 lépéses képkockán; `RENDER_SUSPENDED` a `Loading` alatt, utána `LOAD_COMPLETE`: a játék a `Grid`-be jut; `RENDER_SUSPENDED` a `Racing` alatt: 0 lépés, majd `RENDER_RESUMED` után `Racing`, 0 adóssággal.

2.5. Eseménybusz és parancssor: újrabelépés; leiratkozás kézbesítés közben; hibázó figyelő mellett a többi megkapja az eseményt, és a hiba megjelenik; önmagát tápláló eseménykör a felső korlátnál programhiba; késett parancs hatása és naplózott tickje; napló oda-vissza.

2.6. Konfiguráció: rétegsorrend; ismeretlen kulcs; típushiba; tartományhiba; hibás felhasználói kulcs mellett a játék elindul és figyelmeztet, hibás kiadott rétegnél `fatal`; lejárt flag, tizenegyedik flag; feloldott kiírás stabil sorrendű.

2.7. Hibakezelés: eredménytípus-segédek; a hibakódok egyediek; globális kezelő hibaállapotba visz; lépés közbeni kivétel után a `tick` nem nő tovább.

2.8. Véletlen és hash: tesztvektorok; elágaztatott folyamok függetlensége (a szülőből vett 0 és 1000 húzás után is ugyanaz a folyam); a hash érzékeny egyetlen bit változására; nem véges mező programhiba.

2.9. Erőforrás-hatókör: fordított sorrend; kétszeri lezárás; hibázó elem nem állítja meg a többit.

2.10. Matematika és telemetria: kvaternió-szorzás és vektorforgatás kézzel számolt értékekkel (≤ 10⁻¹² eltérés), célobjektum és bemenet azonossága (`a = a · b`); gyűrűpuffer átfordulása és felülírás-számlálója; mintavételi osztó; CSV és JSON visszaolvasva azonos értékek; export `Racing` alatt elutasítva.

**3. Determinisztikus szcenáriók (fej nélkül)**
- SC-DET-01: azonos parancsnapló 30/60/144 FPS-nek megfelelő képkockaidőkkel — tickenként azonos hash 7200 ticken át (60 s).
- SC-DET-02: ugyanez szabálytalan képkockaidőkkel, három különböző seedű sorozattal.
- SC-DET-03: ugyanez háromszor egymás után ugyanabban a folyamatban és három külön folyamatban.
- SC-RT-01: 60 s-os, legfeljebb 100 ms-os képkockákból álló seedelt sorozat, az elején 100 darab állandó 100 ms-os képkockával — 7200 lépés, 0 eldobott lépés.
- SC-DEBT-01: 60 s, 60 FPS, 5 másodpercenként egy 250 ms-os képkocka — 12 adósság-esemény, egyenként 14 lépés; összesen 7032 lefutott és 168 eldobott lépés (1,4 s); a többi képkockán nincs eldobás.
- SC-COUNT-01 (RE-030): 3,6 s-os (432 tick) szimulációs visszaszámlálás állandó 10 FPS-en — a rajt a 432. tickben, a 36. képkockán, azaz 3,6 s fali idő után.
- SC-HIDDEN-01 (RE-031): `Countdown` közben a lap 30 s-ra háttérbe kerül — a visszatérő képkocka 0 lépés és 0 adósság, a szünetidő 30 s, `RESUME` után a rajt ugyanabban a tickben van, és a hash-napló azonos a megszakítás nélkülivel.
- SC-RESTART-01: 100 `REMATCH` ciklus azonos seeddel, plusz 10 `CANCEL_LOAD` és 10 `RESTART_RACE` — a szivárgás-figyelő számlálói a `Results` állapotban az 1. és a 100. ciklus után azonosak, `BACK_TO_MENU` után a legelső `Menu` értékén állnak; mind a 100 futam hash-naplója azonos.
- SC-BUDGET-01: a 4.11 sorai, 10 000 lépés bemelegítés után, öt ismétlés mediánja; D-REF-en ítélet, CI-n tájékoztató.

**4. Integráció:** a próbarendszer az állapotgépen át indul (`Menu` → … → `Racing` → `Results` → `REMATCH`), megjelenítés nélkül; a lépési helyek listája megegyezik a 4.1 táblájával.

**5. Böngészős füstteszt:** a W01 oldala a ciklussal fut 10 másodpercig, konzolhiba nélkül; a fejlesztői állapotsor mutatja az állapotot, a ticket és az időadósságot, a tick a 10 s alatt nő. Mérő buildben, dokumentált `fault=step` paraméterrel a próbarendszer a 120. tickben kivételt dob: a hibaképernyőn olvasható a hibakód és a build-azonosító.

**6–7. Képernyős és kézi próba:** ebben a sprintben nincs.

## 8. QA-kapuk

**Belépési kapuk:** a W01 kilépési kapui PASS (W01-G5 lehet NOT RUN).

**Kilépési kapuk:**

| Kapu | Mérőszám | Küszöb | Mérés | Bizonyíték |
|---|---|---|---|---|
| QG-SIM-01 | állapot-hash egyezés | bitre azonos SC-DET-01…03-ban | `npm run gate -- QG-SIM-01 --sprint W02` | `game/evidence/W02/QG-SIM-01/result.json` + hash-napló |
| QG-SIM-02 | szimulációs idő lemaradása ≤ 100 ms-os képkockáknál | 0 eldobott lépés; lefutott lépés = ⌊eltelt idő × 120⌋ (SC-RT-01); az ellenpróba (SC-DEBT-01) 168 naplózott lépés | `npm run gate -- QG-SIM-02 --sprint W02` | `game/evidence/W02/QG-SIM-02/result.json` + adósság-napló |
| QG-CODE-02 | lefedettség a `core` és a `sim` alatt, külön ítélve | ≥ 85% sor, ≥ 75% ág | `npm run gate -- QG-CODE-02 --sprint W02` (`npm test`) | `game/evidence/W02/QG-CODE-02/result.json` + lefedettségi jelentés |
| QG-CODE-03 | szerkezeti korlátok | 0 sértés | `npm run gate -- QG-CODE-03 --sprint W02` (`npm run lint`) | `game/evidence/W02/QG-CODE-03/result.json` + lint-kimenet |
| W02-G1 | allokáció a ciklus útvonalán | 0 objektum/képkocka állandósult állapotban (≤ 8 bájt/képkocka, 10 000 képkocka átlaga); az allokáló ellenpróba bukik | `npm run gate -- W02-G1 --sprint W02` | `game/evidence/W02/W02-G1/result.json` |
| W02-G2 | szivárgás 100 újraindítás után | minden számláló a kiindulási értéken; a 100 hash-napló azonos | `npm run gate -- W02-G2 --sprint W02` (SC-RESTART-01) | `game/evidence/W02/W02-G2/result.json` |
| W02-G3 | átmenet-tábla lefedése | 100% állapot × esemény (299/299) | `npm run gate -- W02-G3 --sprint W02` | `game/evidence/W02/W02-G3/result.json` + párlista |
| W02-G4 | éles buildben nincs URL-olvasás és nincs lejárt flag | 0 találat (`location.search`, `location.hash`, `URLSearchParams` az éles csomag minden JS-fájljában); 0 lejárt flag a `currentSprint` szerint | `npm run gate -- W02-G4 --sprint W02` | `game/evidence/W02/W02-G4/result.json` |

Mind a nyolc kapu `CI` profilon adható ki, tiszta klónból; a `commit` mező valódi SHA. A 4.11 költségei nem kapuk: D-REF-mérésük a DoD külön sora.

## 9. Nulla-regresszió ellenőrzőlista

- [ ] A W01 kapui sprintzáráskor újrafuttatva PASS (`npm run gate -- all --sprint W01`): QG-CODE-01, QG-BUILD-01, QG-STAB-01, W01-G1…G4. Korábbi PASS újrafuttatás nélkül nem számít.
- [ ] A `selftest:gates` bővült az e sprintben bevezetett szabályok és kapuk hibás mintáival (W01 4.9): böngésző-időzítő a `core` és a `sim` alatt, URL-olvasás a konfiguráción kívül, URL-olvasást tartalmazó éles csomag, lejárt flag, lépésenként allokáló ciklus, képkocka végén cserélő pillanatkép-pár, hiányos átmenet-mátrix.
- [ ] A reprodukálható build továbbra is azonos két tiszta buildre (QG-BUILD-01).
- [ ] A legacy tiltott útvonalai a `699b8be` alapvonalhoz képest változatlanok: a `git diff --stat 699b8be -- index.html lib godot android tracks scripts vercel.json` kimenete üres (W01-G3, W01 4.11).
- [ ] A `main` ágon már élő, későbbi sprintekhez tartozó tesztek (`npm test`, `npm run test:sim`) a `core` változása után is zöldek; amelyik a pótló képkockára vagy a cél-tickes naplóra épült, külön commitban, indoklással igazítandó.
- [ ] Innentől **arany-referencia**: az SC-DET-01 tickenkénti hash-naplója (`game/tests/sim/golden/SC-DET-01.json`). Megváltozása viselkedésváltozás, amely csak külön PR-ban, indoklással és jóváhagyással frissíthető.
- [ ] A rendszerek lépési sorrendjét rögzítő teszt nem módosítható refaktor címén.

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| A meglévő `core` kód eltér a specifikációtól, és a W01 után már épült rá | átdolgozás | a T-W02-01 dönt; eltérésnél a specifikáció az irányadó, nem a meglévő kód |
| A nulla allokáció mérése motorfüggő | hamis bukás vagy hamis PASS | a 4.1 mérési szabálya: bemelegítés, ≤ 8 bájt/képkocka 10 000 képkocka átlagán, leolvasás a záró szemétgyűjtés **előtt**, allokáló ellenpróba |
| A lebegőpontos transzcendens függvények motoronként eltérhetnek | böngészők közötti eltérés | a bitazonosság hatálya azonos motor; a 4.8 pont rögzíti |
| A 16 lépéses plafon lassú gépen CPU-terhelést okoz | spirál | a plafon konfigurálható, de csak a D-MIN mérése alapján módosítható, ADR-rel |
| Az alállapotok bonyolítják az állapotgépet | hibás átmenetek | a tábla adat, a tesztek generáltak, az elvárt mátrix független az éles táblától |
| A `core` felülete változik, a `main` ágon viszont W03–W11 kód épül rá | fordítási és viselkedési törés más rétegekben | a felületváltozás külön commit a hívó oldalak igazításával; a teljes `npm test` és `npm run test:sim` minden PR-on |

**Visszaállás:** (1) a sprint előtti `main` commit címkét kap (`w02-before`), a sprint PR-jai egyenként, összevont commitként olvadnak be; (2) hiba esetén a hibás PR commitja `git revert`-tel, külön ágon és PR-ban vonható vissza, fordított beolvasztási sorrendben; (3) a visszavonás után `npm ci`, majd `npm run gate -- all --sprint W01` és a még érvényes W02-kapuk futnak újra; (4) az arany hash-napló a revert része, kézzel nem írható át. A W01 kapui a sprint változásaitól függetlenek, a legacy és az éles oldal nem érintett.

## 11. Leadandók és Definition of Done

**Leadandók:** a `core` modulok a 4. fejezet szerint; a ciklus, az állapotgép, a hibaképernyő és a fejlesztői állapotsor bekötése a `src/game`-ben; a próbarendszer és a determinizmus-harness; tesztek a 7. fejezet szerint; `game/evidence/W02/` a nyolc kapu eredményével, a megfelelőségi listával és az SC-BUDGET-01 méréssel (`game/evidence/W02/SC-BUDGET-01/result.json`); az arany hash-napló.

**Amit a szomszéd sprintek innen vesznek át:** W03 — két pillanatkép, `alpha`, ugrás-sorszám, `RENDER_READY` / `RENDER_SUSPENDED` / `RENDER_RESUMED` fogadása, időadósság; W04 — `CANCEL_LOAD`, generációszám, futam-hatókör; W05, W06 — `Vec3`/`Quat`, seedelt véletlen, hash és mező-nyilvántartás, a lépési helyek; W07 — `planSteps`, parancssor és -napló, telemetria két idővonallal, háttér-`PAUSE`; W09 — ütemező, `LIGHTS_OUT` / `RACE_FINISHED` fogadása, „race" és „ai" folyam; W17 — állapotok és események, felhasználói réteg; W20 — mező-nyilvántartás, `appliedTick`-es parancsnapló, `Replay` / `Photo` állapot.

**Kész, ha:**

- [ ] a T-W02-01…10 lezárva, bizonyítékkal;
- [ ] QG-SIM-01, QG-SIM-02, QG-CODE-02, QG-CODE-03, W02-G1…G4 **PASS** (`npm run gate -- all --sprint W02`);
- [ ] a 4.11 költségei D-REF-en mérve és a korláton belül; mérés nélkül a sor NOT RUN, a sprint HOLD (a W03 belépését nem zárja, mert nem kapu);
- [ ] a 2.2 táblázat minden S-tétele lezárva (az S-10 harness-része a W09-re átadva);
- [ ] a 9. fejezet listája kipipálva;
- [ ] a `plans/README.md` állapottáblája frissítve.

## 12. Függelék

### 12.1. Típusvázlatok

```ts
/** Szimulációs idő; a rendszerek csak olvassák. */
interface SimClock { readonly tick: number; readonly timeSec: number; }

/** Egy megjelenítési képkocka eredménye; újrahasznosított, csak olvasható. */
interface FrameReport {
  readonly steps: number;        // lefutott lépések száma
  readonly alpha: number;        // interpolációs tényező, [0, 1)
  readonly tick: number;
  readonly simTimeSec: number;
  readonly droppedSec: number;   // ezen a képkockán keletkezett időadósság
  readonly paused: boolean;
}

/** Tick-bélyeges parancs; azonos ticken a forrás sorrendje: system, player, ai. */
interface Command<P = unknown> {
  readonly type: string;
  readonly entity: number;
  readonly targetTick: number;
  readonly source: 'system' | 'player' | 'ai';
  readonly payload: P;             // értékek, mértékegységgel a mezőnévben
}

/** Naplóbejegyzés: a visszajátszás az appliedTick szerint adja be a parancsot. */
interface CommandLogEntry {
  readonly appliedTick: number;
  readonly sequence: number;
  readonly command: Command;
}

/** A lépés rögzített helyei (4.1); a sorrend adat, teszt védi. */
type StepSlot = 'commands' | 'race-start' | 'ai' | 'assist' | 'weather'
  | 'vehicle' | 'collision' | 'race-timing' | 'telemetry';

/** Lépő rendszer; a helyét a kompozíciós gyökér adja meg. */
interface SimSystem { readonly slot: StepSlot; step(clock: SimClock, stepDtSec: number): void; }

/** Csak olvasó nézet egy pillanatképre; írni nem lehet rajta át. */
interface SnapshotView {
  readonly schemaVersion: number;
  readonly tick: number;
  readonly simTimeSec: number;
  readonly entityCount: number;
  positionM(entity: number, out: Vec3): void;
  orientation(entity: number, out: Quat): void;
  velocityMps(entity: number, out: Vec3): void;
  jumpSerial(entity: number): number;   // teleportonként eggyel nő
}

interface Disposable { dispose(): void; }
```

### 12.2. Miért 120 Hz és miért egész akkumulátor

120 Hz mellett a 60 és 30 FPS megjelenítés képkockánként pontosan 2, illetve 4 lépést kap, a 144 FPS pedig szabályos 0–1 lépéses mintát; a gumimodell (W06) és az ütközések számára ez elegendő felbontás, miközben 20 autó lépése a költségvetésen belül marad. Az egész számú akkumulátor azért kell, mert a lebegőpontos összegzés különböző képkockaidő-sorozatoknál eltérő kerekítést adna, és ugyanannyi idő alatt egy lépéssel több vagy kevesebb futna — ez a QG-SIM-02 lépésszám-feltételét törné meg. (A tickenkénti hash ettől nem változik, mert csak a tick sorszámától és a parancsnaplótól függ.) Az egységméret a gyakori frissítési frekvenciákra egész: 30, 60, 90, 120, 144 és 240 Hz-en 24 000, 12 000, 8000, 6000, 5000 és 3000 egység. A többire (pl. 59,94, 143,9 vagy 165 Hz) a kerekítés maradéka számít, ezért megy tovább a következő képkockára (4.1).

### 12.3. A legacy megfelelői

| Legacy megoldás | Új megoldás |
|---|---|
| 1/20 s-ra vágott képkockaidő, 1/60 s lépés, legfeljebb 3 lépés képkockánként, néma eldobás | 1/120 s, legfeljebb 16 lépés, naplózott időadósság |
| nincs interpoláció | két pillanatkép közti interpoláció |
| `mode` sztring és szétszórt értékadások | táblából generált állapotgép lépéshatáron |
| fali órás visszaszámláló és kényszer-időzítő | szimulációs idejű ütemező; a rajtot a versenybíró adja |
| URL kill-switch | típusos konfiguráció, legfeljebb 10 lejáró flag |
| üres `catch` | hibataxonómia, eredménytípus, hibaállapot |
