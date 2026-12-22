# W02 — Motor-mag: fix lépésű ciklus, állapotgép, konfiguráció, hibakezelés, telemetria-váz

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | Web |
| Előfeltétel | W01 kilépési kapui (QG-CODE-01, QG-BUILD-01, QG-STAB-01, W01-G1…G4) |
| Érintett könyvtárak | `game/src/core/**`, `game/src/game/**` (csak a ciklus bekötése), `game/tests/unit/**`, `game/tests/sim/**` |
| Tiltott területek | a legacy (`index.html`, `lib/` stb.); `game/src/render/**`, `game/src/sim/vehicle/**` és társai — ezek későbbi sprintek |
| Kapcsolódó hibák | DEF-014, DEF-017, DEF-027, DEF-029, DEF-030, DEF-032, DEF-033, DEF-034, DEF-008 |
| Kapcsolódó kapuk | QG-SIM-01, QG-SIM-02, QG-CODE-02, QG-CODE-03; sprintkapuk: W02-G1…G4 |
| Közös szabályok | `plans/KOZOS_ALAP.md`, `plans/SPRINT_TERKEP.md` W02 szakasza |

## 1. Cél és eredmény

**Cél:** egy megjelenítéstől független, determinisztikus futtatómag, amelyre a fizika, az AI, a versenybíró és a megjelenítés úgy épül, hogy a szimuláció eredménye soha nem függ a képkockasebességtől, és az állapot soha nem „bárhonnan írható".

**Mérhető eredmények:**

1. Ugyanaz a bemeneti napló 30, 60 és 144 FPS megjelenítés, valamint szabálytalan képkockaidők mellett **bitre azonos** állapot-hash-t ad (QG-SIM-01).
2. Amíg a képkockaidő ≤ 100 ms, a szimulációs idő nem marad el a fali órától (QG-SIM-02); ha elmarad, az **naplózott időadósság**, soha nem néma.
3. Az állapotgép átmenet-táblája teljes: minden állapot × esemény párra teszt rögzíti, mi történik.
4. 100 újraindítás után nulla maradó figyelő, időzítő és erőforrás.
5. A `core` és `sim` alatt a lefedettség ≥ 85% sor, ≥ 75% ág.

**Nem cél:** járműfizika, pálya, megjelenítés, valódi bemeneti eszközök. A sprint „szimulációja" egy próbarendszer (néhány mozgó pont), amely a determinizmus és az interpoláció bizonyítására szolgál.

## 2. Kiinduló állapot

### 2.1. A legacy tanulságai

- **Lassított felvétel alacsony képkockasebességnél:** a régi ciklus képkockánként legfeljebb három 1/60 s-os lépést futtat, a többit eldobja: [index.html:44597] `while(_P0S.acc>=_P0S.STEP-1e-9&&steps<3){_P0S.acc-=_P0S.STEP;steps++;}`. Interpoláció nincs, ezért a kép a szimulációs lépések ütemében ugrik (DEF-014).
- **Sztring-állapot, szétszórt átmenetek:** [index.html:38572] `let mode="menu",raceGroup=null,player=null,ais=[],entries=[];` (DEF-032).
- **A rajt a megjelenítéshez és időzítőkhöz kötött:** a visszaszámláló fali órája az első képkocka előtt indul ([index.html:38579] `function _cdArm(){_cdEnd=performance.now()+3600;_cdPauseAt=0;`), és egy időzítő kényszeríti a rajtot, ha a képkockák elakadnak ([index.html:38582] `if(!_P0DESK_OFF)_cdWatch=setTimeout(()=>{if(mode==="countdown"&&!document.hidden)_cdForceGo("watchdog");},6000);}`) (DEF-008).
- **Nem determinisztikus lépés:** a fizikai lépés véletlent használ és mellékhatásokat kelt: [index.html:39501] `for(let i=0;i<3;i++)flame.emit(p.pos.x-fwd.x*2.4+(Math.random()-.5)*.6,p.pos.y+.42` (DEF-017).
- **Elnyelt hibák:** [index.html:5108] `try{applyQuality();}catch(e){}try{scheduleAnimate();}catch(e){}` (DEF-034).
- **Konfiguráció URL-kapcsolókból:** 97 kill-switch, az alap segédszintet is kapcsoló dönti el: [index.html:4901] `brakeBias:56,assist:_P0DRIVE?2:1,glb:null` (DEF-033).

### 2.2. A meglévő váz (`main`, `1337a69`) előzetes értékelése

A `game/src/core` alatt már létezik egy első változat (`fixed-loop`, `state-machine`, `config`, `command-queue`, `event-bus`, `scheduler`, `telemetry`, `disposable`, `prng`, `math`, `result`, `interpolation`, `hash`). Ez kiindulás, nem elfogadott eredmény.

| # | Megfigyelés | Teendő |
|---|---|---|
| S-01 | A ciklus egész számú akkumulátorral dolgozik, az eldobott lépéseket időadósságként naplózza — ez megfelel a specifikációnak | megtartani, tesztekkel lefedni |
| S-02 | A ciklus minden képkockán új jelentés-objektumot hoz létre | T-W02-02: újrahasznosított jelentés |
| S-03 | Az állapotgép lapos, egyetlen `Paused` alállapottal; a `Pit`, `Replay`, `Photo` hiányzik | T-W02-04 |
| S-04 | A 12 modulra két tesztfájl jut (`prng`, determinizmus-füst); a ciklusnak, állapotgépnek, ütemezőnek, eseménybusznak, konfigurációnak nincs tesztje | T-W02-02…08 |
| S-05 | A lépésköz két néven szerepel (`SIM_STEP_SEC` a `core`-ban, `SIM_DT_SECONDS` a `sim` alatt) | T-W02-02: egyetlen forrás |
| S-06 | A konfiguráció rétegsorrendje, az ismeretlen kulcsok kezelése és a feloldott érték kiírása ellenőrizendő | T-W02-06 |
| S-07 | A telemetria csatorna-nyilvántartása és a futás-fejléc mezői ellenőrizendők a 4.8 pont szerint | T-W02-08 |

## 3. Hatókör

**Benne van:** ciklus és órák; szimulációs ütemező; interpoláció; állapotgép; eseménybusz és parancssor; konfiguráció és feature flagek; hibakezelés és naplózás; seedelt véletlen, állapot-hash, matematikai alaptípusok; telemetria-váz; erőforrás-hatókörök és szivárgás-figyelő; a próbarendszer és a determinizmus-harness.

**Nincs benne:** bemeneti eszközök kezelése (W07 — itt csak a parancs-típus és a tick-bélyegzés készül el); a versenybíró (W09 — itt csak az állapotgép eseményei); megjelenítés (W03 — itt csak az interpolációs pillanatkép formátuma).

## 4. Műszaki specifikáció

### 4.1. Idő és ciklus

- A szimuláció lépésköze **pontosan** 1/120 s; a lépésszám egész (`tick`), a szimulációs idő `tick / 120`.
- Az akkumulátor egész egységekben számol (1 egység = 1/720 000 s), hogy a lebegőpontos felhalmozódás ne okozzon lépéseltérést különböző képkockaidők mellett.
- A ciklus **nem olvas órát**: a képkockaidőt a hívó (`src/game`) adja át a megjelenítési ütem időbélyegeiből. A `core` és a `sim` soha nem lát fali órát.
- Képkockánként legfeljebb 16 lépés fut (133 ms). A 100 ms-os képkocka 12 lépés, tehát a QG-SIM-02 tartományában nincs eldobás.
- A plafon feletti lépések **időadósságként** kerülnek naplóba (képkocka sorszáma, tick, képkockaidő, lefutott és eldobott lépések, eldobott másodperc, összesített adósság), megjelennek a telemetria futás-összegzőjében és a fejlesztői overlayben. Versenyben az időadósság eseménye a futam jegyzőkönyvébe is bekerül.
- Érvénytelen képkockaidő (negatív, nem véges) programhiba: típusos kivétel.
- Szünet: a ciklus nem lép, a szünetben eltelt fali idő külön számlálóba megy. A lap háttérbe kerülése `Racing` állapotban automatikus szünetet kér (az állapotgépen át, nem a ciklusban).
- **Allokációmentesség:** állandósult állapotban a ciklus egy képkockája nem hoz létre objektumot. A jelentés egy újrahasznosított, a hívó által csak olvasható szerkezet.

A képkocka sorrendje a `src/game` kompozíciós gyökérben:

```
1. eszközök olvasása → bemeneti minták tick-bélyegzése (W07)
2. loop.advance(frameDt):
     lépésenként: parancsok alkalmazása → rendszerek lépése rögzített sorrendben → ütemező → események kiürítése
3. pillanatkép zárása (előző ← aktuális csere)
4. megjelenítés az interpolációs tényezővel (W03)
5. UI és hang a pillanatképből, saját ütemben (W17, W18)
```

A rendszerek lépési sorrendje **adat**: egy rendezett lista a kompozíciós gyökérben, amelyet teszt rögzít. A sorrend megváltoztatása viselkedésváltozás.

### 4.2. Órák és szimulációs ütemező

- `SimClock`: `tick`, `timeSec`, csak olvasható a rendszerek felé.
- `WallClock`: kizárólag a `game`, `render`, `ui`, `audio`, `debug` rétegben használható.
- Ütemező a szimulációs időben: `after(ticks, callback)`, `every(ticks, callback)`, visszavonható fogantyúval. Azonos tickre eső hívások sorrendje determinisztikus: esedékesség, azon belül bejegyzési sorszám szerint. Az ütemező a hozzá tartozó erőforrás-hatókörrel együtt szűnik meg; maradó bejegyzés a szivárgás-figyelőben hibaként jelenik meg.
- Játéklogikában tilos a böngésző időzítőinek használata (lint).

### 4.3. Pillanatkép és interpoláció

- A szimuláció minden lépés után **nem** másol: két előre lefoglalt pillanatkép-puffer van (előző, aktuális), amelyeket a képkocka végén cserél.
- A pillanatkép lapos, tipizált tömbökből áll (entitásonként pozíció, orientáció kvaternióként, sebesség, kerékállapot helye a későbbi sprintekhez), fejléccel: `tick`, `simTimeSec`, entitásszám, sémaverzió.
- A megjelenítés a két pillanatkép között interpolál: pozíció lineárisan, orientáció gömbi interpolációval, az `alpha` tényezővel. **Extrapoláció tilos.** Teleport (pl. visszahelyezés) esetén az entitás „ugrás" jelzőt kap, és az adott képkockán nincs interpoláció.
- A pillanatképet a megjelenítés, a hang és a UI csak olvassa; írási kísérlet fejlesztői buildben kivétel (befagyasztott nézet).

### 4.4. Állapotgép

Állapotok: `Boot`, `Menu`, `Loading`, `Grid`, `Countdown`, `Racing`, `Finished`, `Results`. Alállapotok: `Paused` (a `Grid`, `Countdown`, `Racing` fölött, a visszatérési állapotot megjegyezve), `Pit` (a `Racing` alatt), `Replay` és `Photo` (a `Finished`, `Results` és `Paused` alól).

| Honnan | Esemény | Hová | Őrfeltétel / megjegyzés |
|---|---|---|---|
| Boot | `BOOT_COMPLETE` | Menu | konfiguráció feloldva, validálva |
| Menu | `SELECT_RACE` | Loading | pálya- és autóazonosító létezik a manifestben |
| Loading | `LOAD_COMPLETE` | Grid | a betöltés generációja az aktuális |
| Loading | `LOAD_FAILED` | Menu (hibaképernyővel) | a hiba kódja és oka megjelenik |
| Loading | `CANCEL_LOAD` | Menu | a folyamatban lévő betöltés megszakítva, erőforrásai felszabadítva |
| Grid | `GRID_READY` | Countdown | minden autó a rácson, a jelenet előmelegítve (W03 jelzi) |
| Countdown | `LIGHTS_OUT` | Racing | **csak a versenybíró** adhatja ki (W09) |
| Racing | `RACE_FINISHED` | Finished | a versenybíró zárja le |
| Racing | `ENTER_PIT` / `EXIT_PIT` | Racing.Pit / Racing | boxutca-zóna alapján (W10) |
| Finished | `SHOW_RESULTS` | Results | |
| Results | `REMATCH` | Loading | a futam erőforrás-hatóköre előbb lezárul |
| bármely versenyállapot | `PAUSE` / `RESUME` | Paused / vissza | a szimuláció áll, az ütemező áll |
| Paused, Finished, Results | `ENTER_REPLAY`, `ENTER_PHOTO` / `EXIT_…` | alállapot / vissza | W20 tölti meg tartalommal |
| bármely | `BACK_TO_MENU` | Menu | minden futam-erőforrás lezárul |
| bármely | `FATAL_ERROR` | hibaállapot | hibaképernyő build-azonosítóval |

Szabályok:

- Érvénytelen átmenet nem dob és nem történik meg csendben: típusos hibaeredményt ad, az állapot változatlan, a kísérlet naplóba kerül.
- Minden állapot belépéskor **erőforrás-hatókört** kap; kilépéskor a hatókör lezárul (figyelők, ütemezett hívások, betöltött erőforrások hivatkozásai). Ezt a szivárgás-figyelő ellenőrzi.
- A `Loading` minden belépéskor új generációszámot kap; az elavult generációjú aszinkron eredmény eldobandó (megszakítás, gyors újrakezdés).
- Az állapotgép eseményeit a szimulációs lépés **határán** dolgozza fel; képkocka közben nincs állapotváltás.

### 4.5. Eseménybusz és parancssor

- Típusos események; a feliratkozás fogantyút ad, amely az állapot erőforrás-hatókörébe kerül.
- Kézbesítés a lépésen belül szinkron, rögzített sorrendben; kézbesítés közben kiadott esemény sorba áll (nincs újrabelépés).
- Parancs (`Command`): típus, cél-entitás, értékek, **cél-tick**. A késve érkezett parancs a következő tickben érvényesül, és a telemetria „késett parancs" számlálóját növeli. Azonos tickre szóló parancsok sorrendje: forrás-prioritás, majd beérkezési sorszám.
- A parancsnapló (tick + parancs) a visszajátszás és a determinizmus-teszt bemenete; formátuma verziózott.

### 4.6. Konfiguráció és feature flagek

- Rétegek feloldási sorrendje (a későbbi felülírja a korábbit): platform → grafikai profil → pálya és időjárás → járműosztály → autóbeállítás → beviteli eszköz → felhasználói beállítások.
- Minden réteg sémával validált; ismeretlen kulcs, rossz típus, tartományon kívüli érték **hiba** induláskor, pontos útvonallal (`graphics.shadow.cascades: 7 nem esik az 1–4 tartományba`).
- A feloldott konfiguráció kiírható (`config.resolved.json`), és bekerül a telemetria futás-fejlécébe: mindig megmondható, milyen értékekkel futott egy mérés.
- Feature flag: nyilvántartás `azonosító`, alapérték, gazda, lejárati sprint mezőkkel; legfeljebb 10 élő flag; lejárt flag a CI-t megbuktatja.
- URL-paraméter kizárólag fejlesztői buildben, dokumentált engedélylistából; éles buildben a kód nem olvas URL-paramétert.

### 4.7. Hibakezelés és naplózás

- Hibataxonómia: kategória (`boot`, `config`, `asset`, `sim`, `render`, `audio`, `ui`, `save`), súlyosság (`fatal`, `recoverable`, `warning`), stabil hibakód, üzenet, kontextus.
- Várható hiba (hiányzó asset, érvénytelen mentés, megszakított betöltés) **eredménytípussal** tér vissza; kivétel csak programhibára.
- `catch` ág háromféle lehet: kezel (megjegyzésben leírva, mit és miért), továbbdob, vagy eredménytípussá alakít. Üres ág nincs (lint).
- Globális kezelők a nem kezelt hibára és az elutasított ígéretre: a hiba naplóba kerül, `fatal` esetén az állapotgép hibaállapotba lép; a hibaképernyő mutatja a build-azonosítót és a hibakódot.
- Naplózó modul szintekkel; éles buildben a konzolra csak `warning` és afölötti kerül. A `console.error` mindig valódi hibát jelent — ez a QG-STAB-01 alapja.

### 4.8. Determinizmus-eszközök

- **Seedelt véletlen:** rögzített algoritmus, ismert válaszú tesztvektorokkal; alrendszerenként elágaztatható független folyam (`fork("ai")`, `fork("weather")`), hogy egy alrendszer hívásszáma ne befolyásolja a másikat.
- **Állapot-hash:** kanonikus sorrendben (entitásazonosító, mezősorrend), a lebegőpontos értékek bitmintáján; a hash algoritmusa rögzített és tesztvektorral védett.
- **Matematika:** `Vec3`, `Quat`, minimális mátrix-segédek dupla pontossággal; a műveletek a célobjektumba írnak (nincs rejtett allokáció); mértékegység a nevekben (`speedMps`, `yawRateRadPs`, `massKg`).
- **Hatály:** a bitre azonos eredmény követelménye azonos motoron és gépen érvényes. Böngészők közötti bitazonosság nem cél; ha a visszajátszás megosztásához szükség lesz rá, az külön ADR.

### 4.9. Telemetria-váz

- Csatorna-nyilvántartás: név, mértékegység, típus, mintavételi osztó (minden N-edik tick).
- Tárolás előre lefoglalt gyűrűpufferekben; írás allokáció nélkül.
- Két idővonal a kézikönyv 5. fejezete szerint: bemeneti eseménysor (`event_t`, forrás, nyers érték, művelet, él) és fizikai mintasor (`sim_t`, `frame_id`, `step_dt`, parancsok, mozgásállapot — a konkrét csatornákat a W06 és W07 tölti fel).
- Futás-fejléc: build-azonosító, platform, feloldott konfiguráció kivonata, pálya, autó, gumi, segédek, időjárás, seed, mintavételi sűrűség.
- Export: CSV és JSON; a kiírás blokkos, a képkockaidőt nem terhelheti (mérve).
- Költségvetés: ≤ 0,1 ms lépésenként teljes csatornakészlettel.

### 4.10. Erőforrás-hatókörök és szivárgás-figyelő

- `Disposable`: egyetlen, többször hívható felszabadító művelet.
- `DisposableScope`: fordított sorrendű felszabadítás, hibatűrő (egy elem hibája nem akadályozza a többit, a hibák összegyűjtve továbbadódnak).
- Burkolók figyelőre, ütemezett hívásra, eseménybusz-feliratkozásra — ezek csak hatókörön át vehetők fel.
- Szivárgás-figyelő fejlesztői és tesztbuildben: élő elemek száma típusonként; állapot-kilépéskor a hatókörhöz tartozó számláló nulla kell legyen, különben hiba.

### 4.11. Költségvetés

| Elem | Korlát (D-REF) |
|---|---|
| A ciklus saját többlete képkockánként | ≤ 0,05 ms |
| Allokáció állandósult állapotban | 0 objektum képkockánként a `core` útvonalán |
| Eseménykézbesítés | ≤ 1 µs eseményenként átlagban |
| Telemetria | ≤ 0,1 ms lépésenként |

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. A `core` és a `sim` nem importálhat megjelenítést, DOM-ot, fali órát, `Math.random`-ot. Minden feladat tesztekkel együtt kész.

**T-W02-01 — Állapotfelmérés a meglévő `core` modulokról**
Cél: tételes megfelelőségi lista a 4.1–4.11 pontokhoz. Lépések: modulonként jelöld, mely követelmény teljesül, melyik részben, melyik hiányzik, sorhivatkozással; ellenőrizd a 2.2 táblázat S-01…S-07 megfigyeléseit. Tiltás: kódmódosítás ebben a feladatban. Elfogadás: `game/evidence/W02/gap-report.md`.

**T-W02-02 — Ciklus véglegesítése és tesztjei**
Cél: a 4.1 teljes megvalósítása. Lépések: (1) a jelentés-objektum újrahasznosítása; (2) egyetlen forrás a lépésközre; (3) egységtesztek a 7. fejezet 2.1 esetei szerint; (4) allokáció-mérő teszt 10 000 képkockára. Elfogadás: tesztek zöldek; az allokáció-teszt nulla növekményt mér a tűrésen belül.

**T-W02-03 — Órák, ütemező, pillanatkép, interpoláció**
Cél: 4.2 és 4.3. Lépések: (1) `SimClock` és az ütemező determinisztikus sorrenddel; (2) két pufferes pillanatkép cserével; (3) interpolációs függvények célobjektumba írva; (4) „ugrás" jelző; (5) befagyasztott nézet fejlesztői buildben. Elfogadás: tesztek a sorrendre, a cserére, a gömbi interpoláció szélső eseteire (azonos és ellentétes orientáció), az ugrásra.

**T-W02-04 — Állapotgép alállapotokkal**
Cél: 4.4. Lépések: (1) vedd fel a `Pit`, `Replay`, `Photo` alállapotot; (2) az átmenet-tábla legyen adat, amelyből a teszt generálódik; (3) minden állapot kapjon erőforrás-hatókört; (4) generációszám a `Loading`-hoz; (5) események feldolgozása csak lépéshatáron. Elfogadás: a tábla minden állapot × esemény párjára van teszt; érvénytelen átmenet hibát ad és nem vált.

**T-W02-05 — Eseménybusz és parancssor**
Cél: 4.5. Lépések: típusos API, sorba állítás kézbesítés közben, cél-tick, késett parancs számlálása, verziózott parancsnapló-formátum írással és olvasással. Elfogadás: újrabelépési teszt, sorrendteszt, napló oda-vissza alakítása bitre azonos.

**T-W02-06 — Konfiguráció és feature flagek**
Cél: 4.6. Lépések: rétegek és feloldás, séma-validáció pontos hibaútvonallal, feloldott konfiguráció kiírása, flag-nyilvántartás lejárat-ellenőrzéssel, URL-engedélylista csak fejlesztői buildben. Elfogadás: negatív tesztek minden hibatípusra; lejárt flag megbuktatja a tesztet; éles buildben az URL-olvasás kódja nincs a csomagban (ezt a buildelt csomag szövegében kereső teszt bizonyítja).

**T-W02-07 — Hibakezelés és naplózás**
Cél: 4.7. Lépések: taxonómia és hibakódok, eredménytípus-segédek, globális kezelők, hibaállapot és hibaképernyő (a W01 üres oldalán), naplózó szintekkel. Elfogadás: teszt bizonyítja, hogy egy lépésben dobott kivétel hibaállapotba visz és megjelenik a hibakód; nincs üres `catch`.

**T-W02-08 — Determinizmus-eszközök és telemetria-váz**
Cél: 4.8 és 4.9. Lépések: ismert válaszú tesztek a véletlenre és a hash-re; folyam-elágaztatás; csatorna-nyilvántartás, gyűrűpuffer, futás-fejléc, export. Elfogadás: tesztvektorok zöldek; a telemetria költsége mérve a költségvetésen belül.

**T-W02-09 — Erőforrás-hatókörök és szivárgás-figyelő**
Cél: 4.10. Lépések: burkolók, fordított sorrend, hibatűrés, számlálók; újraindítási teszt 100 ciklusra a próbarendszerrel. Elfogadás: W02-G2.

**T-W02-10 — Determinizmus-harness és a próbarendszer**
Cél: a QG-SIM-01 és QG-SIM-02 bizonyítása. Lépések: (1) próbarendszer: 32 pont, amelyek seedelt erők és parancsok hatására mozognak; (2) harness, amely ugyanazt a parancsnaplót 30, 60, 144 FPS-nek megfelelő és szabálytalan képkockaidő-sorozattal lejátssza; (3) hash-összevetés tickenként; (4) időadósság-szcenárió. Elfogadás: `npm run gate -- QG-SIM-01` és `QG-SIM-02` PASS, bizonyítékkal.

## 6. Kódminőségi elvárások

- A `core` minden nyilvános függvénye és típusa egy-két mondatos leírást kap: mit garantál, mit nem.
- Nincs alapértelmezett export; nincs osztályon kívüli módosítható modul-szintű állapot.
- A forró útvonalon (ciklus, kézbesítés, pillanatkép) tilos a tömb- és objektum-literál, a lezárás létrehozása és a szórás-operátor; ezt megjegyzés jelzi a fájl elején, és az allokáció-teszt védi.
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
- Seedelt szabálytalan sorozat, összesen 10,000 s: 1200 lépés (a maradék az interpolációs tényezőben).
- 200 ms-os képkocka: 16 lépés fut, 8 lépés (0,0667 s) adósság; az esemény mezői helyesek.
- 100 ms-os képkocka: 12 lépés, adósság nélkül.
- Szünet alatt 0 lépés; a szünetidő számlálója nő.
- Negatív, `NaN`, végtelen képkockaidő: típusos kivétel.
- Az interpolációs tényező mindig a [0, 1) tartományban van.

2.2. Ütemező: azonos tickre eső hívások sorrendje; visszavonás; `every` nem csúszik el 10 000 tick alatt.

2.3. Pillanatkép és interpoláció: csere után az előző a korábbi aktuális; gömbi interpoláció azonos, közel azonos és ellentétes orientációra; ugrás-jelző kikapcsolja az interpolációt.

2.4. Állapotgép: a teljes átmenet-tábla generált tesztekkel; elavult generációjú `LOAD_COMPLETE` eldobása; `CANCEL_LOAD` közvetlenül `SELECT_RACE` után; `PAUSE` minden megengedett állapotban és visszatérés ugyanoda.

2.5. Eseménybusz és parancssor: újrabelépés; leiratkozás kézbesítés közben; késett parancs; napló oda-vissza.

2.6. Konfiguráció: rétegsorrend; ismeretlen kulcs; típushiba; tartományhiba; lejárt flag; feloldott kiírás stabil sorrendű.

2.7. Hibakezelés: eredménytípus-segédek; a hibakódok egyediek; globális kezelő hibaállapotba visz.

2.8. Véletlen és hash: tesztvektorok; elágaztatott folyamok függetlensége; a hash érzékeny egyetlen bit változására.

2.9. Erőforrás-hatókör: fordított sorrend; kétszeri lezárás; hibázó elem nem állítja meg a többit.

**3. Determinisztikus szcenáriók (fej nélkül)**
- SC-DET-01: azonos parancsnapló 30/60/144 FPS-nek megfelelő képkockaidőkkel — tickenként azonos hash 7200 ticken át (60 s).
- SC-DET-02: ugyanez szabálytalan képkockaidőkkel, három különböző seedű sorozattal.
- SC-DET-03: ugyanez háromszor egymás után ugyanabban a folyamatban és három külön folyamatban.
- SC-DEBT-01: 5 másodpercenként egy 250 ms-os képkocka — az adósság naplózódik, a többi képkockán nincs eldobás.
- SC-RESTART-01: 100 `REMATCH` ciklus — a szivárgás-figyelő számlálói a kiindulási értéken.

**4. Integráció:** a próbarendszer az állapotgépen át indul (`Menu` → … → `Racing` → `Results` → `REMATCH`), megjelenítés nélkül.

**5. Böngészős füstteszt:** a W01 üres oldala a ciklussal fut 10 másodpercig, konzolhiba nélkül; a fejlesztői overlay mutatja a ticket és az időadósságot.

**6–7. Képernyős és kézi próba:** ebben a sprintben nincs.

## 8. QA-kapuk

**Belépési kapuk:** a W01 kilépési kapui PASS (W01-G5 lehet NOT RUN).

**Kilépési kapuk:**

| Kapu | Mérőszám | Küszöb | Mérés | Bizonyíték |
|---|---|---|---|---|
| QG-SIM-01 | állapot-hash egyezés | bitre azonos SC-DET-01…03-ban | `npm run gate -- QG-SIM-01` | `evidence/W02/QG-SIM-01/result.json` + hash-napló |
| QG-SIM-02 | szimulációs idő lemaradása ≤ 100 ms-os képkockáknál | 0 eldobott lépés | `npm run gate -- QG-SIM-02` | `evidence/W02/QG-SIM-02/result.json` |
| QG-CODE-02 | lefedettség a `core` alatt | ≥ 85% sor, ≥ 75% ág | `npm test` | lefedettségi jelentés |
| QG-CODE-03 | szerkezeti korlátok | 0 sértés | `npm run lint` | lint-kimenet |
| W02-G1 | allokáció a ciklus útvonalán | 0 objektum/képkocka állandósult állapotban | allokáció-teszt | `evidence/W02/W02-G1/result.json` |
| W02-G2 | szivárgás 100 újraindítás után | minden számláló a kiindulási értéken | SC-RESTART-01 | `evidence/W02/W02-G2/result.json` |
| W02-G3 | átmenet-tábla lefedése | 100% állapot × esemény | generált tesztek | tesztjelentés |
| W02-G4 | éles buildben nincs URL-olvasás és nincs lejárt flag | 0 találat | csomag-szöveg teszt | `evidence/W02/W02-G4/result.json` |

## 9. Nulla-regresszió ellenőrzőlista

- [ ] A W01 kapui újrafuttatva PASS: QG-CODE-01, QG-BUILD-01, QG-STAB-01, W01-G1…G4.
- [ ] A `selftest:gates` bővült az e sprintben bevezetett szabályok hibás mintáival (böngésző-időzítő a `sim` alatt, URL-olvasás a konfiguráción kívül).
- [ ] A reprodukálható build továbbra is azonos két tiszta buildre.
- [ ] A legacy tiltott útvonalai érintetlenek.
- [ ] Innentől **arany-referencia**: az SC-DET-01 tickenkénti hash-naplója. Megváltozása viselkedésváltozás, amely csak külön PR-ban, indoklással és jóváhagyással frissíthető.
- [ ] A rendszerek lépési sorrendjét rögzítő teszt nem módosítható refaktor címén.

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| A meglévő `core` kód eltér a specifikációtól, és a W01 után már épült rá | átdolgozás | a T-W02-01 dönt; eltérésnél a specifikáció az irányadó, nem a meglévő kód |
| A nulla allokáció mérése motorfüggő | hamis bukás | a teszt tűréssel, 10 000 képkocka átlagán mér, és kényszerített szemétgyűjtés után |
| A lebegőpontos transzcendens függvények motoronként eltérhetnek | böngészők közötti eltérés | a bitazonosság hatálya azonos motor; a 4.8 pont rögzíti |
| A 16 lépéses plafon lassú gépen CPU-terhelést okoz | spirál | a plafon konfigurálható, de csak a D-MIN mérése alapján módosítható, ADR-rel |
| Az alállapotok bonyolítják az állapotgépet | hibás átmenetek | a tábla adat, a tesztek generáltak |

**Visszaállás:** a sprint a `core` és a tesztek alatt változtat; a W01 kapui függetlenek tőle. Hibás beolvasztás revertálható; az arany hash-napló csak a javított állapottal frissül.

## 11. Leadandók és Definition of Done

**Leadandók:** a `core` modulok a 4. fejezet szerint; a próbarendszer és a determinizmus-harness; tesztek a 7. fejezet szerint; `evidence/W02/` a nyolc kapu eredményével és a megfelelőségi listával; az arany hash-napló.

**Kész, ha:**

- [ ] a T-W02-01…10 lezárva, bizonyítékkal;
- [ ] QG-SIM-01, QG-SIM-02, QG-CODE-02, QG-CODE-03, W02-G1…G4 **PASS**;
- [ ] a 2.2 táblázat minden S-tétele lezárva;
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

/** Tick-bélyeges parancs. */
interface Command {
  readonly type: string;
  readonly entity: number;
  readonly targetTick: number;
  readonly source: 'player' | 'ai' | 'system';
}

/** Lépő rendszer; a sorrendet a kompozíciós gyökér rögzíti. */
interface SimSystem { step(clock: SimClock, stepDtSec: number): void; }

interface Disposable { dispose(): void; }
```

### 12.2. Miért 120 Hz és miért egész akkumulátor

120 Hz mellett a 60 és 30 FPS megjelenítés képkockánként pontosan 2, illetve 4 lépést kap, a 144 FPS pedig szabályos 0–1 lépéses mintát; a gumimodell (W06) és az ütközések számára ez elegendő felbontás, miközben 20 autó lépése a költségvetésen belül marad. Az egész számú akkumulátor azért kell, mert a lebegőpontos összegzés különböző képkockaidő-sorozatoknál eltérő kerekítést adna, és ugyanaz a futam egy lépéssel elcsúszhatna — ez megtörné a QG-SIM-01-et.

### 12.3. A legacy megfelelői

| Legacy megoldás | Új megoldás |
|---|---|
| 1/60 s lépés, legfeljebb 3 lépés képkockánként, néma eldobás | 1/120 s, legfeljebb 16 lépés, naplózott időadósság |
| nincs interpoláció | két pillanatkép közti interpoláció |
| `mode` sztring és szétszórt értékadások | táblából generált állapotgép lépéshatáron |
| fali órás visszaszámláló és kényszer-időzítő | szimulációs idejű ütemező; a rajtot a versenybíró adja |
| URL kill-switch | típusos konfiguráció, legfeljebb 10 lejáró flag |
| üres `catch` | hibataxonómia, eredménytípus, hibaállapot |
