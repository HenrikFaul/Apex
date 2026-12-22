# W08 — Kamera-rendszer invariánsokkal

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | Web |
| Előfeltétel | W03 (renderer-burok, fekete-kép detektor, `stats.json`), W05 (kamera-proxyk magassággal, csak olvasó `TrackQuery`), W06 (járműállapot, ütközési doboz). A W07 nem blokkol: csak a T-W08-10 záró hangolásához kell |
| Érintett könyvtárak | `game/src/render/camera/**`, `game/src/game/**` (bekötés), `game/src/debug/**`, `game/data/cameras/**`, `game/data/vehicles/**` (a mintaautó horgonyai), `game/schemas/**`, `game/tools/**` (kapu-lépéssorok, mérő-szkript), `game/tests/**` (`unit`, `sim`, `e2e`, `visual`, `fixtures/violations`) |
| Tiltott területek | a legacy (alapvonal: `699b8be`); `game/src/sim/**` és `game/data/tracks/**` (a kamera soha nem hat vissza a szimulációra; hiányzó falmagasság vagy proxy a W05-ben javítandó) |
| Kapcsolódó hibák | DEF-001, DEF-003, DEF-012 (kamera-késés), DEF-029, DEF-043; háttér: DEF-046 (a bejelentett fekete téglalap bizonyított oka — W03, W11, W12, W14) |
| Kapcsolódó kapuk | QG-STAB-02, QG-STAB-03; a körbejáráson újrafut: QG-STAB-04; sprintkapuk: W08-G1…G5 |
| Átvett elemek | RE-013 (kritikusan csillapított kamerarugó ötlete, a kanyar külső ívén maradó oldaleltolás — képlet nélkül, újraírva), RE-014 (képaránytól független látószög); tanulságként RE-032 (pályaváltás után megmaradt rugóállapot), RE-033 (kétszer hozzáadott horgonymagasság) |
| Közös szabályok | `plans/KOZOS_ALAP.md`, `plans/SPRINT_TERKEP.md` W08 szakasza |

## 1. Cél és eredmény

**Cél:** a kamera **soha** ne kerüljön geometriába vagy közvetlenül opak felület elé, és ne rontsa az irányíthatóság érzetét. A „fekete terület a kép közepén" panasz a kamera oldaláról itt zárul le: nem foltozással, hanem kikényszerített szabállyal és gépi bizonyítással. A bejelentett téglalap bizonyított oka a nem véges képpont volt (DEF-046, audit 4.1); a kamera ettől független, második hibaforrás, ezért a két védelem egyike sem helyettesíti a másikat.

**Mérhető eredmények:**

1. 10 000 véletlen, fizikailag lehetséges helyzetben (fal mellett, falnak háttal, két fal között, mezőnyben) és szkriptelt idősorokon a kamera egyetlen képkockán, egyetlen állvánnyal sem sérti a távolsági invariánst (QG-STAB-03).
2. Teljes körös körbejárás mindkét kontrollpályán (`apex-oval`, `apex-test`), minden kameramódban: a fekete-kép detektor zöld (QG-STAB-02).
3. Kameramód-váltás százszor egymás után: nincs olyan képkocka, amelyen a kamera a karosszérián halad át.
4. A követő kamera állandó sebességnél nem marad le (±2 cm); a **kiírt póz** azimutja és nézeti iránya 80–120 ms időállandóval követi a kocsit; a túllövés ≤ 5%.
5. A kamera frissítése ≤ 0,1 ms képkockánként D-REF, ≤ 0,3 ms M-REF gépen, allokáció nélkül; a szimuláció hash-e bármely kameramóddal azonos.

**Nem cél:** a hős-autók valódi belső tere és tükrei (W14); visszajátszás-rendezés és fotómód kezelőfelülete (W20 — itt a szabad kamera ütközés-korlátja, a pályakamera-állvány és az adatmodellje készül).

## 2. Kiinduló állapot

### 2.1. A legacy

A legacy kamerája három helyen enged sötét vagy takart képet (DEF-001, DEF-003):

- **A követő kamera fal mellett a falba kerül.** Az ütközéskezelés a kamerát a kocsi felé húzza, de legfeljebb 3,4 m-ig: [index.html:41544] `Math.max(_camAllowed,3.4)`. Ha a fal ennél közelebb van, a kamera a túloldalára kerül. A fejponttól 1,2 m-nél közelebbi találatot a kód eldobja ([index.html:41522] `if(hits.length&&hits[0].distance>1.2)limit=`), ilyenkor a kar teljes hosszában átmegy a falon; a korlát és a kerítés pedig nincs is az ütközők között ([index.html:22328] `"terrain","ridge","fence","rails"`). A 3,4 m-es határ a korábbi 1,35 m helyére került, mert a napló szerint a kamera a saját karosszériába ült ([ITERATION_LOG.md:3712] `Kamera-ütközés a chase kamerát min. 1,35 m-re húzhatta`) — ezt reprodukció nélkül rögzítették, a bejelentett téglalap megmaradt (RE-029).
- **A belső nézet a karosszéria-héjban ül.** A kilátást nem valódi belső tér, hanem vágósík adja, amely a letöltött modell elejét a szem előtt levágja: [index.html:41608] `cockpitban szem elé 0,42 m-ig`, [index.html:41609] `vágjuk a játékos GLB-t (cabin/airbox/szárny)`; mellé láthatóság-kapcsolgatás társul.
- **A módváltás a karosszérián megy át,** a láthatóság időzítése képletbe égetve: [index.html:40411] `if (to === 1) { cockpit = e > 0.65; helmetCabin = e < 0.85; }`.

További hibák:

- **Képkockánkénti jelenetgráf-keresés:** [index.html:40530] `if (p.visual.cockpit) { const _rp=p.visual.cockpit.getObjectByName('cockpitRoof');` (DEF-029).
- **A kamera késése rárakódik az irányítás késésére:** [index.html:41482] `dampF(P0STEER?5.2-speed01*1.2:3.4-speed01*1.3,dt); // P0: tau ~190-250 ms` (DEF-012). Utána sorban egy második szűrő áll: a helyzetrugó ([index.html:41503] `CAM16.stepSpring(_cam16Spring,desired,p.vel,dt,7.5);`) csak a kocsi sebességét csatolja előre, a kamera kocsi körüli elfordulását nem, ezért egyenletes fordulásnál további 2/7,5 = 0,27 s késést ad. A kamera azimutja így összesen 0,46–0,52 s-mal jár a kocsi mögött (számított érték).
- **A fotómód felülbírálása nem ellenőrzi a játékállapotot:** a belépés állapothoz kötött ([index.html:40999] `if (e.code === "KeyF" && (mode === "pause"`), a felülbírálás nem ([index.html:40927] `if (_cam16PhotoOn) {`) — folytatott versenyben a kamera a fotópózban marad.
- **Két párhuzamos visszajátszás-rendező** ([index.html:40960] `const pose = CAM16.directorPose({` és [index.html:41243] `function _r11ReplayPose(dt) {`) és időzítős állapot-szinkron ([index.html:41198] `setInterval(() => {`) (DEF-043).

**Tanulság:** a kamera helyzetét nem lehet utólag „megmenteni" egy minimális távolsággal. A helyes sorrend: előbb megkeresni, hová **fér** a kamera, és ha a kívánt hely nem jó, egy előre ellenőrzött, garantáltan szabad helyre váltani. És a késést a kiírt pózon kell mérni, nem egy belső szűrő kimenetén.

### 2.2. Az új váz állapota (`main`, `699b8be`)

A `main` ágon él egy első változat (`game/src/render/camera`, `game/data/cameras/default.json`, `game/tests/unit/camera-*.test.ts`). Kiindulás, nem elfogadott eredmény: a saját összesítője (`game/evidence/W08/result.json`) szerint **HOLD** — a QG-STAB-02 NOT RUN, a kamera nincs a játékba kötve; a QG-STAB-03, a W08-G3 és a W08-G5 PASS bejegyzése CI-ben, Node alatt készült. A 2026-12-22-i lektori próba (a `699b8be` kameramodulja Node alatt futtatva, illetve kódolvasás) eltérései:

| # | Megfigyelés | Teendő |
|---|---|---|
| S-01 | A W08-G3 a belső iránykövetőt méri (100 ms); ugyanarra a lépésre a kiírt kamera azimutja 325 ms alatt éri el a 63%-ot | T-W08-02: a rugó a követési keretben fut (4.2); T-W08-10: mérés a kiírt pózon |
| S-02 | 5 m/s-os tolatásnál a követett irány +89,4° és −89,4° között ugrál | T-W08-02: a keverék 90° úszási szögnél nullára fut ki |
| S-03 | A `Cam_NearChase` a mintaautó hátsó lökhárítója mögött 0,25 m-rel van, ezért falnak háttal foglalt; 2500 véletlen követő helyzetből 203 a motorháztetőre esett | T-W08-04: horgony-szabály (4.4) |
| S-04 | Egyetlen nem véges bemeneti képkocka után a rugó állapota nem törlődik: a követő kamera végleg a közeli horgonyon ragad | T-W08-07 |
| S-05 | A külső közelsík 0,2 m: a képsarok 0,36 m-re van a kamerától, a 0,30 m-re lévő falba belevág | T-W08-06: közelsík-szabály (4.4) |

## 3. Hatókör

**Benne van:** kameraállvány-felület és póz-csővezeték; követő, belső, motorháztető-, tetőkamera, hátranézés; ütközés- és takarás-kezelés tartalék-stratégiával; a távolsági invariáns futásidejű őre; láthatóság render-rétegekkel; váltások, teleport-kezelés, NaN-őr; szabad kamera ütközés-korláttal; pályakamera-állvány és adatmodell; fuzz- és körbejáró tesztek; a kameraérzet mérése és hangolása.

**Nincs benne:** tükrök és valódi belső tér (W14); visszajátszás-rendező és fotómód-felület (W20); mélységélesség és mozgáselmosás (W12).

## 4. Műszaki specifikáció

### 4.1. Architektúra

- A kamera a **megjelenítési időben** él: a szimuláció interpolált pillanatképéből (W02, W03) és a képkockaidőből számol. A `sim` réteg nem tud a kameráról; a kamera semmit nem ír a szimulációba.
- **Réteghatár:** a `render/camera` a `sim`-ből csak típust importál. A pillanatképet, a csak olvasó `TrackQuery`-t és a W05 kamera-proxyit a kompozíciós gyökértől (`src/game`) kapja (W01 4.5). A `TrackQuery.project` keresési állapota (`hint`) a kameráé saját; a szimulációéval közös `hint` elrontaná a hash-t.
- Felület: `CameraRig.update(view, frameDtSec, input, out)` — a `view` a követett autó interpolált transzformációja, sebessége és gyorsulásai; az `input` a hátranézés; az `out` a kamera-póz (pozíció, orientáció, látószög, közel- és távolsík, réteg-maszk, vágásjelző). A többi autó doboza **ugyanabból** az interpolált pillanatképből jön, mint a képük. A képkockaidő 0–100 ms közé vágva.
- Póz-csővezeték képkockánként: kívánt póz → ütközés és tartalék → rázás → végesség- és invariáns-ellenőrzés → kiírás. A sorrend rögzített; az ellenőrzés az utolsó lépés, mert az utána hozzáadott rázás a már igazolt távolságot rontaná el.
- Egyszerre egy állvány aktív; a váltás képkocka-határon történik.

### 4.2. Követő kamera

- **Követési keret:** origója a kocsi talajszinti origója (W04 4.2), és csak a függőleges tengely körül fordul, a követett `ψ_k` iránnyal; a kocsi bólintása és dőlése nem kerül a kamerába. Irány: 0 = −Z, pozitív jobbra.
- **Kívánt hely** a keretben: hátra `d(v)`, fel `h(v)`, oldalra `−0,04·a_y` (m, ha `a_y` m/s², jobbra pozitív), ±0,8 m-re korlátozva — jobb kanyarban tehát a kamera **balra**, a külső ív felé tolódik.

| Előre beállított távolság | `d`: 0 → 70 m/s | `h`: 0 → 70 m/s |
|---|---|---|
| távoli (alap) | 5,6 → 7,2 m | 1,85 → 1,70 m |
| közeli | 4,8 → 6,2 m | 1,75 → 1,70 m |

`h` alsó határa a mezőny legmagasabb autója + 0,40 m (GT3: 1,30 + 0,40). 1,55 m-es végmagasságnál a mögöttünk 0,3–4 m-re haladó autó teteje folyamatosan beleérne a söprésbe, és a kamera minden üldözésnél ráközelítene.

- **Rugókar:** a hátra, fel és oldalirányú távolság egy-egy kritikusan csillapított másodrendű rendszer **a követési keretben**; `ω` = 8 rad/s, adat (63%: 0,27 s; 2%-os beállás: 0,73 s; túllövés 0). A keret a kocsival együtt halad és fordul — ez a sebesség-előrecsatolás: állandó sebességnél a lemaradás szerkezetileg nulla, és a rugó az irányt nem késlelteti. A világsebességet külön is hozzáadni hiba: sebességgel arányos eltolást adna. Gyorsulásérzet: a hátra-cél `+a_x/ω²` (`a_x` előre pozitív), ±0,20 m-re korlátozva.
- **Iránykövetés:** a cél a kocsi iránya, nagy úszási szögnél részben a sebességvektoré; időállandó `τ` = 100 ms (szoros profil: 85, laza: 115), elfogadott sáv **80–120 ms**. A keverék tolatásnál és megpördülésnél (`|β|` → 180°) nullára fut ki, különben a cél ±90° között ugrálna.
- Mindkét szűrő zárt alakú lépést használ, a képkockán belül lineárisan változó céllal (12.3). Az egyszerű `1 − e^(−dt/τ)` keverés 30 FPS-nél 84 ms, 144 FPS-nél 97 ms késést adna ugyanarra a 100 ms-ra.
- **Nézési pont:** a kocsi előtt 8 → 15 m-rel (0 → 70 m/s) **a követett irány mentén**, 0,95 m magasan, oldalra `+0,05·a_y`, ±1,0 m-re korlátozva (a kanyar belseje felé). A kocsi pillanatnyi iránya mentén kitűzött pont a nézeti elfordulás 59–68%-át késés nélkül, a többit késve adná.
- **Látószög:** függőleges, 16:9-re megadva: 60° alapról 72°-ig a sebességgel, 0,4 s-os simítással; a beállításban −5…+8° eltolás. Más képaránynál a **vízszintes** látószög marad: `tan(f/2) = tan(f₁₆:₉/2) · (16/9)/képarány`, a függőleges 46–90° közé vágva.
- **Rázás:** a rugóösszenyomás sebességéből, rázókőből és ütközésből származó, korlátos jel (≤ 2 cm, ≤ 0,3°), a szimulációs idő determinisztikus függvénye; kikapcsolható (mozgáskomfort), arany-képnél és mérésnél kikapcsolva.

### 4.3. Ütközés, takarás, tartalék-stratégia

**Söprés:** 0,35 m sugarú gömb a `P` forgásponttól a rugó által adott helyig. A sugár az invariánsból következik: 0,30 m + 0,02 m rázás + 0,03 m számítási tartalék. 0,25 m-es gömb a fallal 9,6°-nál laposabb szöget bezáró karnál még 0,30 m-es karmenti ráhagyással is 0,30 m alá engedné a kamerát, párhuzamos karnál találat nélkül. `P` a kocsi origója fölött, függőlegesen, a tető + 0,40 m magasan van (GT3: 1,70 m).

**Ütközők:**

- pályafalak, korlátok és környezeti elemek: a W05 4.5 kamera-proxyi, **magassággal** (rácsos térbeli index). A `sweepWalls` a kamerához nem használható, mert magasság nélkül minden falat végtelen magasnak lát; magasság nélküli proxy validátor-hiba, nem alapérték;
- a többi autó ütközési doboza (W06);
- a talaj: ha a kívánt hely nincs 0,35 m-rel a `surfaceAt` magassága fölött, előbb odáig emelkedik, és a söprés utána fut.

A saját autó nem ütköző (`P` a közvetlen közelében van), ellene a tiltott térfogat véd. Közelítő söprés csak **korábbi** találat felé tévedhet.

**Döntési sorrend:**

1. **Kar** (`full`, `shortened`): hossz = a kívánt és a találatig mért közül a kisebb; a gömb középpontja a találatnál már 0,35 m-re van, további ráhagyás nem kell. Érvényes, ha a kar vízszintes vetülete ≥ `minArm` = max(t + 0,6 m; √((t + 0,3)² + (B/2 + 0,3)²)), ahol t az origó és a távolabbi lökhárító távolsága, B a szélesség. A második tag a megnövelt doboz sarka, mert megpördüléskor a kamera nem a kocsi mögött van. GT3 (4,70 × 2,00 m): 2,95 m; formula (5,50 × 2,00 m): 3,35 m.
2. **Emelés** (`raised`): vízszintesen `minArm`, a magasság 0,25 m-es lépésekben nő, legfeljebb 1,5 m-rel; minden jelöltre új söprés.
3. **Közeli külső horgony** (`nearChase`): a `Cam_NearChase` a tető fölött, a 4.4 horgony-szabálya szerint. 15°-nál nagyobb dőlésnél (borulás) helyette a `P` fölött 0,5 m-rel lévő pont.
4. **Végső tartalék** (`hood`): a motorháztető-kamera.

**A rövidülés azonnali,** ugyanazon a képkockán, simítás nélkül. Bármilyen simítás sértés: 0,05 s-os időállandóval egy 7,2 m-ről 3,0 m-re rövidülő kar az első képkocka végén (60 FPS) 3,0 m-rel, 0,13 s-ig pedig 0,30 m-nél mélyebben lenne az akadályban. A hosszabbodás időállandója 0,25 s, de minden képkockán a friss találat korlátozza.

**Hiszterézis:** a `full` és a `shortened` egyetlen folytonos mód, köztük nincs várakozás. Feljebb lépni csak akkor lehet, ha a jobb lépcső 0,5 s-ig folyamatosan elérhető. Ha az aktuális lépcső ezen a képkockán nem szabad, várakozás nélkül a legjobb szabad lépcső jön. Az emelésből a karra 0,25 s-os átmenet vezet, minden köztes pontja söpört; minden más lépcsőváltás vágás.

**Tiltott térfogat:** a követett autó ütközési doboza 0,3 m-rel megnövelve; külső állvány kamerája ebben soha nem lehet.

### 4.4. Az invariáns (QG-STAB-03)

| Állvány-osztály | Állvány | Külső ütközőtől (fal, korlát, proxy, más autó, talaj) | Saját autótól |
|---|---|---|---|
| külső | követő (1–3. lépcső), szabad, pályakamera | ≥ 0,30 m | a tiltott térfogaton kívül |
| szerelt | motorháztető, tető, a 4. lépcső | ≥ 0,30 m | a horgony ≥ 0,25 m-re a karosszéria felületétől; a tiltott térfogat nem vonatkozik rá |
| belső | belső nézet | ≥ 0,30 m | a saját belső tér nem ütköző; attól a **tényleges póz** (fejmozgással, rázással) ≥ 0,15 m |

- **Horgony-szabály** (a W08 horgony-ellenőrzője, `data/vehicles/<autó>.json`): a `Cam_NearChase`, `Cam_Hood`, `Cam_TCam` és `Cam_Cockpit` felülnézetben az ütközési doboz minden oldalától ≥ 0,50 m-rel beljebb, a `Cam_NearChase` magassága ≥ tető + 0,45 m. Mivel a fal és a másik autó a saját dobozba legfeljebb 2 cm-re hatolhat (W06 4.8, M-WALL), a horgony 15°-os dőlésig a faltól ≥ 0,5·cos 15° − 0,45·sin 15° = 0,37 m-re van; a behatolás és a 2 cm-es rázás levonása után is 0,33 m. Ettől „garantáltan szabad"; egy a lökhárító mögé tett horgony falnak háttal foglalt.
- **Belső horgony:** a `Cam_Cockpit` a W04 validátora szerint ≥ 0,15 m-re van a `Body` és az `Interior` felületétől. A **szélvédő-kúp** (vízszintesen ±20°, függőlegesen −5°…+12°) szabad a saját autó geometriájától, a bejelentett elemek (műszerfal, kormány, glória) kivételével; mérése 1°-os sugárrács (41 × 18 = 738 sugár), 0 találat.
- **Közelsík-szabály:** a vágósík sarka sem érhet falat: `n = min(n_max; r_max / √(1 + tan²(f/2)·(1 + képarány²)))`; külső és szerelt állványnál `n_max` = 0,10 m, `r_max` = 0,28 m, belsőnél 0,05 m és 0,12 m. 0,2 m-es közelsíknál 72°-on (16:9) a sarok 0,36 m-re volna: a 0,30 m-re lévő falba belevágna, és a mögötte lévő üresség látszana teljesülő invariáns mellett.
- **Futásidejű őr:** minden képkockán a **kiírt póz** pontos távolságát méri a képkocka jelöltlistáján (4.9) és a tiltott térfogaton. Fejlesztői és tesztbuildben a sértés kivétel a helyzet adataival; éles buildben számlálót növel és a végső tartalékra vált.
- A `stats.json` `camera` kulcsa (W03 4.8): az invariáns-sértések száma (elvárt: 0), a legkisebb mért távolság, a tartalék-lépcsők használati ideje, a lépcsőváltások és a vizsgált proxyk száma.

### 4.5. Belső, motorháztető-, tetőkamera, hátranézés

- **Belső:** a horgony a járműadatból; látószög 68° (16:9), adat; fejmozgás a gyorsulásokból (≤ 3 cm), választható kanyarba nézés (≤ 8°) és horizont-rögzítés. A fejmozgás és a rázás összege ≤ a horgony mért szabad távolsága − 0,15 m: a teljes 5 cm-hez 0,20 m-es horgonytávolság kell, kisebbnél a kitérés arányosan csökken. **Nincs vágósík-trükk**: a kilátás attól szabad, hogy a belső tér valódi geometria (ebben a sprintben a W04 mintaautójának egyszerű belseje, a W14-ben a hős-autóké). A **szélvédő-maszk** a kúp vetülete a képkocka tényleges pózából, a bejelentett elemek nélkül; a QG-STAB-02 belső nézetben ezen mér.
- **Motorháztető és tető:** `Cam_Hood`, `Cam_TCam` a járműadatból; merev rögzítés, a 4.2 rázásával; 62°. A W04-ben ajánlott csomópontok itt minden vezethető autónál kötelezők; hiányuk validátor-hiba.
- **Hátranézés:** követő kameránál a követési keret elforgatása 180°-kal, 0,25 s alatt, állandó sugarú **íven** a kocsi körül (nem a karosszérián át, és nem a rugón keresztül), képkockánként söpörve; ha közben a 3. vagy 4. lépcső jönne, vágás a végállásra. A nézési pont ekkor a kocsi mögött van. Belső, motorháztető- és tetőnézetből vágás a `Cam_TCam` horgonyra, hátrafelé nézve — új horgony nem kell. Csökkentett mozgásnál mindig vágás.

### 4.6. Láthatóság render-rétegekkel

Rétegek: `World`, `CarExterior`, `OwnInterior`, `OwnDriver`, `OwnHelmet`, `Particles`, `Debug`. Minden állvány deklarálja a réteg-maszkját (pl. a belső nézet nem rajzolja az `OwnHelmet`-et, a külső nem rajzolja az `OwnInterior` részletes elemeit). A maszk váltása atomi, képkocka-határon. **Tilos** a név szerinti keresés, a szabályos kifejezés és a képkockánkénti jelenetgráf-bejárás a láthatóság kapcsolásához.

### 4.7. Váltások, teleport, NaN

- Állványváltás: **vágás** (alap) vagy 120 ms-os képernyőtéri elhalványítás, amelyben az utolsó kép áttűnik az újba. Feketén át vezető elhalványítás tilos: a QG-STAB-02-t is megbuktatná. Helyzet-interpoláció két állvány között nincs — így a kamera nem haladhat át a karosszérián.
- Vágásnál, teleportnál és a 4.3 vágással járó lépcsőváltásainál a póz `cut` jelzője igaz; ebből törli a W12 az előzmény-puffert.
- Teleport (visszahelyezés, újraindítás): ha a pillanatkép ugrás-sorszáma (W02 4.3) eltér a legutóbb látottól, az állvány ugyanabban a képkockában újrainicializál (rugó, követett irány, lépcső, `hint`). Ugyanez történik minden `Grid`-be lépéskor, pálya- és autóváltáskor (RE-032).
- A kiírt póz végességre ellenőrzött. Fejlesztői és tesztbuildben a nem véges póz kivétel (W03 4.10); éles buildben arra az egy képkockára az előző érvényes póz marad, hibajelzéssel, és az állvány **újrainicializál** — e nélkül a rugóba került NaN minden későbbi képkockát elrontana.
- Közelsík a 4.4 szerint (külső 0,10 m, belső 0,05 m), távolsík 5000 m. A mélység-leképezést a W03 ADR-je rögzíti (W03 4.1); a szabványos 24 bites puffer felbontása 1000 m-en ezekkel 0,60, illetve 1,19 m. Az 5 mm-rel emelt útjel mélységkülönbsége 1,5 m-es szemmagasságból 3,3 m, tehát ez elég. Követelmény: a W03 mélységpontosság-próbája e két közelsíkkal is 0 hibás képpont 60 képkockán.

### 4.8. Szabad kamera és pályakamerák

- **Szabad kamera** (a fotómód alapja): mozgatható, de a 4.3 szerinti 0,35 m-es gömbként ütközik, talajjal és a saját autó tiltott térfogatával együtt — nem vihető geometriába; csak `Paused`, `Finished`, `Results` állapotból nyitható (az állapotgép őrfeltétele, W02), más állapotba lépéskor magától bezár, és az előző állvány áll vissza. Külső állvány pózából indul; belső vagy szerelt állványból a `Cam_NearChase` pontról, mert azok a tiltott térfogatban vannak. Ha közben egy mozgó autó doboza a gömbbe ér (`Finished`, visszajátszás), a kamera ugyanazon a képkockán az autó fölé emelkedik.
- **Pályakamerák** (`track` állvány): rögzített hely, a kocsira forduló nézet; adata a pályaadat `cameras` blokkja (W05 4.1) — helyzet, követett `s`, követési mód, látószög-tartomány. A validátor ellenőrzi, hogy a hely a foglalt zónán kívül, minden proxytól ≥ 0,35 m-re van, és a követett szakasz mintapontjaira (10 m-enként, 1 m magasan) a rálátás szabad. A rendezőt a W20 írja meg, **egyetlen** megoldásként.

### 4.9. Beállítások és költségvetés

Beállítható: állványonkénti látószög-eltolás, követő távolság (közeli/távoli), követés (szoros/laza), rázás, kanyarba nézés, horizont-rögzítés, csökkentett mozgás. A beállítások a konfigurációs rétegben élnek (W02), mentésük a W20 feladata.

| Elem | Korlát |
|---|---|
| Kamera-frissítés képkockánként, 20 autóval | ≤ 0,1 ms (D-REF), ≤ 0,3 ms (M-REF), 10 000 képkocka átlagában |
| Allokáció | 0 |
| Söprések jelöltlistája | a képkocka elején egyszer, a `P` 9 m-es környezetéből gyűjtve; ≤ 30 proxy, minden söprés (legfeljebb 8) és az őr ezt használja |

A 30-as korlátot a pályaadat validátora kényszeríti ki (a pályán 5 m-enként számolva). Futásidőben a hosszabb lista **nem csonkolható**: minden eleme vizsgálandó, a túllépés számlálóba kerül.

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. A kamera nem ír a szimulációba. A kamera helyét nem „mented meg" minimális távolsággal: ha a kívánt hely nem szabad, a 4.3 döntési sorrendje érvényes. Név szerinti keresés és képkockánkénti bejárás tilos. Minden feladat első lépése a meglévő kód (2.2) összevetése a specifikációval: ami egyezik, marad; ami eltér, a feladat teendője. Az érintett könyvtárak, a tiltások és a bizonyíték helye a fejlécből és a 8. fejezetből öröklődik.

**T-W08-01 — Állvány-felület és póz-csővezeték**
Cél: 4.1 és 4.9. Lépések: felület és póz-típus (12.1); a csővezeték rögzített sorrendje; aktív állvány kezelése; beállítás-adatok sémával; bekötés a kompozíciós gyökérben: pillanatkép, `TrackQuery`, kamera-proxyk átadása. Elfogadás: egységteszt a csővezeték sorrendjére (az ellenőrzés a rázás után fut); a W02 próbarendszerének egy pontját követő próbaállvány képe a füsttesztben megjelenik; a `tools/check-deps` 0 `sim`-értékimportot jelez.

**T-W08-02 — Követő kamera**
Cél: 4.2. Lépések: követési keret; kívánt hely és a rugó a keretben, a 12.3 zárt alakjával; iránykövetés a tolatásra is folytonos keverékkel; nézési pont; látószög képarány-szabállyal; korlátos rázás. Elfogadás: a 7.2 rugó-, irány- és előjel-tesztjei; a kiírt póz azimutja és nézeti iránya irány-lépésre 80–120 ms alatt éri el a 63%-ot; állandó sebességnél a lemaradás ±2 cm.

**T-W08-03 — Söprés és térbeli index**
Cél: 4.3 söprése. Lépések: gömbsöprés és pontos távolság a W05 kamera-proxyira rácsos indexszel, a többi autó dobozára, a talajra; képkockánkénti jelöltlista; allokációmentes eredmény. Elfogadás: 100 000 seedelt söprésnél az indexelt eredmény bitre azonos a nyers erős referenciával; 1000 zárt alakban ismert esetnél (sík, él, sarok) a találat sosem későbbi 1 mm-nél többel; a költség a 4.9 szerint.

**T-W08-04 — Tartalék-stratégia hiszterézissel**
Cél: 4.3 döntési sorrendje. Lépések: a négy lépcső adatként leírt táblából; `minArm` a doboz méreteiből, a horgonyok a járműadatból, horgony-ellenőrzővel; azonnali rövidülés, 0,25 s-os hosszabbodás; hiszterézis. Elfogadás: a W08-G1 helyzetei a 12.4 táblázat lépcsőivel; a Fuzz-P-ben a 4. lépcső használata 0.

**T-W08-05 — Belső, motorháztető-, tetőkamera, hátranézés, rétegek**
Cél: 4.5 és 4.6. Lépések: a mintaautó horgonyai a `data/vehicles/` alatt; horgony-alapú állványok; fejmozgás a horgonytávolság-kerettel; hátranézés íven és vágással; réteg-maszkok és atomi váltás. Elfogadás: a mintaautó belső nézetében a szélvédő-kúp 738 sugarából 0 találat; a tényleges póz ≥ 0,15 m-re a belső felületektől; a maszk-váltás egyetlen képkockán belül teljes; osztályonként egy horgonypont-teszt (RE-033).

**T-W08-06 — Invariáns-őr és statisztika**
Cél: 4.4. Lépések: őr a kiírt póz pontos távolságából és a tiltott térfogatból, állvány-osztályonként; közelsík-szabály; kivétel fejlesztői buildben; számláló és tartalék éles buildben; a `camera` kulcs a `stats.json`-ban. Elfogadás: két szándékosan hibás állvány (egy a falba, egy a tiltott térfogatba tesz) megbuktatja a tesztet; a motorháztető- és tetőkamera nem ad hamis sértést.

**T-W08-07 — Váltások, teleport, NaN**
Cél: 4.7. Lépések: vágás és áttűnés (az utolsó képet a képkocka-gráf saját, nevesített célpuffere őrzi, W03 4.5); `cut` jelző; ugrás-sorszám kezelése; végesség-ellenőrzés és újrainicializálás. Elfogadás: W08-G2; teleport-teszt 30/60/144 FPS-en (a visszahelyezés képkockáján a kamera ≤ 2 cm-re a kívánt helyétől, az újrainicializálás pontosan egyszer fut); egy nem véges bemeneti képkocka után a következő képkocka póza a zavartalan futáséval ≤ 2 cm-en és 0,2°-on belül egyezik.

**T-W08-08 — Szabad kamera és pályakamera-adatok**
Cél: 4.8. Lépések: szabad kamera gömb-ütközéssel, állapot-őrrel, mozgó autó elől emelkedéssel; `track` állvány; pályakamera-séma és validátor-szabály. Elfogadás: 10 000 seedelt mozgatási lépés falnak, talajnak, kocsinak 0 sértéssel; `Racing` állapotban nem nyitható, folytatáskor bezár; takart rálátású és foglalt zónában álló pályakamera-minta megbukik a validátoron.

**T-W08-09 — Fuzz- és körbejáró tesztek**
Cél: a 7. fejezet 3. és 6. szintje. Lépések: véletlen, érvényes helyzetek generátora seeddel; a négy szkriptelt idősor (7.3); körbejárás minden állvánnyal a W03 harness-szel; a belső nézethez szélvédő-maszk; a PR-változat (1000 helyzet) a `test:sim` keretében, a teljes naponta. Elfogadás: QG-STAB-03 és QG-STAB-02; a generátor kiírja az elvetett helyzetek számát.

**T-W08-10 — Kameraérzet mérése és hangolása**
Cél: W08-G3. Lépések: mérő-szkript a lemaradásra, időállandóra, túllövésre — **a kiírt pózból**, kikapcsolt oldal- és nézésipont-eltolással és rázással; a W07 P-STEP próbája kamerával: a `ψ_k` késése a tényleges yaw-hoz képest, és a kocsi képernyőn látott elfordulása görbén mellékelve; a szoros és a laza profil hangolása adatfájlban. Elfogadás: mindkét profil értékei a W08-G3 sávjában; egyoldalas útmutató a tulajnak a szubjektív ellenőrzéshez. Amíg a W07 nem zárult le, a P-STEP rész NOT RUN.

## 6. Kódminőségi elvárások

- Az állványok tiszta függvényként tesztelhetők: bemenet (nézet, képkockaidő, belső állapot), kimenet (póz); megjelenítő nélkül futnak.
- A forró útvonalon nincs allokáció, jelenetgráf-bejárás, név szerinti keresés.
- A tartalék-stratégia állapotgépe adatként leírt (lépcsők, feltételek, hiszterézis), nem egymásba ágyazott feltételek sora.
- Minden távolság, időállandó, szög névvel és mértékegységgel a `data/cameras/` alatt; a séma a 4.2 kötéseit is ellenőrzi (`τ` 80–120 ms, `h` alsó határa, a söprés sugara ≥ 0,30 m + rázás).
- Nincs „ha ez az autó, akkor…" ág: az autónkénti eltérés a járműadat horgonyaiból és térfogataiból jön.

## 7. Tesztterv

**1. Statikus:** típus, lint; kamera-, jármű- és pályakamera-séma; a `render/camera` nem importál a `sim`-ből értéket.

**2. Egységtesztek**
- Rugó: egységlépésre túllövés ≤ 0,1%, 63% 0,27 s ± 0,01, 2%-os beállás 0,73 s ± 0,02; 10, 50 és 90 m/s állandó sebességnél a lemaradás ≤ 1 mm; képkockaidő-függetlenség: 30/60/144 FPS-nél ugyanarra a 3 s-os oldalgyorsulás- és irányjelre a közös időpontokban ≤ 2 mm és ≤ 0,05° eltérés.
- Iránykövetés: a kiírt póz azimutja és nézeti iránya 0,3 rad-os lépésre 63%-ot 80–120 ms alatt (240 FPS-nek megfelelő képkockaidővel, mert a lépés egy képkockányi rámpaként érkezik); 40°/s egyenletes fordulásnál a késés 30, 60 és 144 FPS-en is 80–120 ms; tolatás 5 m/s-mal, ±2°-os zajjal az úszási szögön: a követett irány ±3°-on belül marad; 360°/s-os megpördülésnél 60 FPS-en a keverék (`w·β`) képkockánként ≤ 11°-ot változik (a képletből: legfeljebb 10,0°).
- Előjelek: jobb kanyarban (`a_y` > 0) a kamera a keret bal oldalán, a nézési pont a jobb oldalán; gyorsításkor a kar hosszabb, fékezéskor rövidebb.
- Látószög és közelsík: 4:3, 16:9, 21:9, 32:9 képarányon, 55–80° között a sarok távolsága ≤ 0,28 m, belső nézetben ≤ 0,12 m.
- Söprés: akadály nélkül teljes kar; akadály a kar felénél; akadály a forgáspont mögött közvetlenül; érintő eset; fallal párhuzamos kar 0,26 m-re (0,25 m-es sugárral átcsúszna).
- Kar: az akadály megjelenésének képkockáján már a rövid hossz érvényes; hosszabbodás 63%-a 0,25 s ± 0,02.
- Tartalék-lépcsők: mindegyik kiváltása külön; hiszterézis (nincs oda-vissza váltás 0,5 s-on belül); ha az aktuális lépcső foglalt, nincs várakozás. Mögöttünk 0,3–6 m-re haladó GT3 autónál 70 m/s-on végig `full`.
- Tiltott térfogat: külső kamera a dobozban → sértés; szerelt kamera a dobozban → nem sértés.
- Horgony-ellenőrző: lökhárító mögötti `Cam_NearChase`, hiányzó `Cam_Hood`, 0,3 m-rel beljebb lévő horgony → hiba.
- Réteg-maszkok állványonként.
- Teleport, pályaváltás, nem véges bemenet: a rugó, a követett irány, a lépcső és a `hint` törlése.

**3. Determinisztikus szcenáriók**
- Fuzz-P: 10 000 seedelt véletlen helyzet (pályamenti hely, oldaltávolság a kifutón túl a falig, tetszőleges irány, ±10° dőlés és bólintás, sebesség, 0–5 szomszédos autó), minden állvánnyal: követő (előre és hátra), belső, motorháztető, tető, szabad — az invariáns sértése 0. **Érvényes helyzet:** a kocsi ütközési doboza semmit nem metsz; a többi elvetve és újrahúzva, mert falba lógó kocsinál a szerelt kamera feltétele teljesíthetetlen. Az eredmény a lépcsők eloszlását is közli.
- Fuzz-T: négy szkriptelt idősor, egyenként 60 másodperc — SC-CAM-WALL (falat súroló), SC-CAM-SPIN (megpördülő), SC-CAM-REV (falba tolató), SC-CAM-PACK (20 autós mezőnyben haladó) —, 30, 60 és 144 FPS-nek megfelelő képkockaidővel, soronként egy 100 ms-os akadással; képkockánként ellenőrizve.
- A szimuláció hash-e 60 s után azonos kamera nélkül és bármely állvánnyal (W08-G5).

**4. Integráció:** állapotgép + kamera: `Grid` → `Racing` → `Paused` → szabad kamera → vissza; visszahelyezés verseny közben.

**5. Böngészős füstteszt:** minden állvány megjelenik a mintaautóval az oválon; százszoros váltás vágással és áttűnéssel, közben minden képkockán ≤ 2% közel fekete képpont; konzolhiba nincs.

**6. Képernyős teszt:** teljes körös körbejárás minden állvánnyal mindkét kontrollpályán a fekete-kép detektorral (minden 10. képkocka), közben a képpont-őrrel (QG-STAB-04); a legacy-hibákat utánzó öt helyzet képei (W08-G1) a bizonyítékok között; a W03 mélységpontosság-próbája a két közelsíkkal. Arany-képek D-REF gépen.

**7. Kézi próba (a tulaj):** a kocsit szándékosan falnak, sarokba, két fal közé vezeti, megpördíti és tolat vele minden kameramódban; a kép soha nem feketedik el és nem kerül a kocsiba vagy a falba. A követő kamera „szorosan ül-e" a kocsin: szubjektív megjegyzés a jegyzőkönyvbe.

## 8. QA-kapuk

**Belépési kapuk:** W03, W05, W06 kilépési kapui.

**Kilépési kapuk:**

| Kapu | Mérőszám | Küszöb | Mérés | Bizonyíték |
|---|---|---|---|---|
| QG-STAB-03 | a kiírt póz távolsága a külső ütközőktől és a belső felületektől, állvány-osztályonként (4.4), Fuzz-P és Fuzz-T alatt és a körbejáráson, minden állvánnyal | ≥ 0,30 m, belső felülettől ≥ 0,15 m minden képkockán; 0 sértés | `npm run gate -- QG-STAB-03 --sprint W08` | `game/evidence/W08/QG-STAB-03/` (seed, sértéslista, lépcső-eloszlás) |
| QG-STAB-02 | közel fekete és jelzőszínű képpontok a körbejáráson, állványonként, minden 10. képkockán | ≤ 2% / képkocka (belső nézetben a szélvédő-maszkon belül), 10% fölött P0 hiba; jelzőszín 0 | `npm run gate -- QG-STAB-02 --sprint W08 --track apex-oval`, majd `--track apex-test` | `game/evidence/W08/QG-STAB-02/<pálya>/` |
| W08-G1 | a legacy-hibák helyzetei: (a) hátsó rész 0,5 m-re a faltól, (b) 6 m széles boxutca két fal között, (c) sarokba szorulva, (d) mezőnyben két autó között, (e) falnak háttal megpördülve | mindben 0 invariáns-sértés, a 12.4 táblázat lépcsője, és a kép közel fekete aránya ≤ 2% | `npm run gate -- W08-G1` (szkriptelt helyzetek + képek) | `game/evidence/W08/W08-G1/` |
| W08-G2 | állványváltás haladó kocsival, fal mellett | 100 váltás alatt 0 sértés, minden képkockán ≤ 2% közel fekete képpont; a váltás vágás vagy elhalványítás (≤ 120 ms), helyzet-interpoláció nélkül | `npm run gate -- W08-G2` (füstteszt) | `game/evidence/W08/W08-G2/` |
| W08-G3 | kameraérzet a kiírt pózon, mindkét profillal | lemaradás állandó sebességnél ±2 cm; irány-időállandó (azimut és nézeti irány, lépésre és egyenletes fordulásra) 80–120 ms; túllövés ≤ 5% | `npm run gate -- W08-G3` (mérő-szkript) | `game/evidence/W08/W08-G3/` |
| W08-G4 | költség az SC-CAM-PACK idősoron | ≤ 0,1 ms / képkocka (D-REF), ≤ 0,3 ms (M-REF), 0 allokáció (a W02-G1 mérésével) | `npm run gate -- W08-G4 --profile D-REF`, majd `--profile M-REF` | `game/evidence/W08/W08-G4/<profil>/` |
| W08-G5 | a kamera nem hat a szimulációra | a 60 s-os hash azonos kamera nélkül és mind a négy állvánnyal (követő, belső, motorháztető, tető) | `npm run gate -- W08-G5` (szcenárió) | `game/evidence/W08/W08-G5/` |

A QG-STAB-03, W08-G3 és W08-G5 CI-ben is kiadható. A QG-STAB-02 és a W08-G1 képi része CI-ben is fut: ott a FAIL érvényes, a végleges PASS a tulaj D-REF futtatásáé. A W08-G4 csak referencia-gépen adható ki. Bizonyíték nélkül a státusz NOT RUN, a sprint HOLD. Itt a kontrollpályák nappali, szürke-dobozos változata a mérés tárgya; éjszakai és nedves változaton a W11, W13 és W15 méri újra, ugyanezzel a 2%-kal.

## 9. Nulla-regresszió ellenőrzőlista

- [ ] Minden korábban PASS kapu újrafuttatva PASS:
  - W01: QG-CODE-01, QG-BUILD-01, QG-STAB-01, W01-G1…G5; W02: QG-SIM-01, QG-SIM-02, QG-CODE-02, QG-CODE-03, W02-G1…G4;
  - W03: QG-STAB-01, QG-STAB-02 (kalibrációs jelenet), QG-STAB-04, QG-PERF-01, W03-G1…G6; W04: QG-LOAD-02 (asset-rész), QG-LEGAL-01, QG-MEM-02, W04-G1…G5;
  - W05: QG-CODE-02 (`sim/track`), QG-RACE-01 (infrastruktúra), QG-STAB-02, W05-G1…G6; W06: QG-SIM-01 és QG-CODE-02 (jármű), QG-REG-01, QG-HAND-01 (fizikai szint), QG-HAND-02, QG-HAND-03, W06-G1…G6;
  - W07, ha addigra lezárult: QG-HAND-01, QG-HAND-04, W07-G1…G6.
- [ ] A QG-STAB-04 a W08 körbejárásán, minden állvánnyal is 0 nem véges képpont.
- [ ] A W05 körbejárása (SC-TRACK-FLY) változatlanul újrafut; a W08 állványaival futó körbejárás mellé kerül, nem helyette.
- [ ] A W06 és (ha lezárult) a W07 arany-jelentései, az SC-DET-01 és a kontrollpályák arany-hash-ei bitre változatlanok (a kamera nem érintheti a szimulációt).
- [ ] A kalibrációs jelenet arany-képei változatlanok.
- [ ] Új arany-referenciák: a W08-G1 öt helyzetének képei állványonként; a Fuzz-P seedje és eredmény-összesítője.
- [ ] A QG-STAB-03 innentől minden sprintzáráskor újrafut; a pályát, autót vagy mezőnyt hozzáadó sprintekben (W09, W14–W16) és a visszajátszásnál (W20) az új tartalommal.
- [ ] A `selftest:gates` bővült: név szerinti keresés a `render/camera` alatt; `sim`-érték importja a kamerában; falba tett kamera; lökhárító mögötti `Cam_NearChase`; 80–120 ms-on kívüli `τ` a beállításfájlban.
- [ ] A legacy tiltott útvonalai érintetlenek (0 változás a `699b8be` óta).

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| A környezeti proxyk hiányosak egy pályán | a kamera át nem fogott geometriába kerül | a pálya-validátor (W05, W15) megköveteli a proxyt minden, a kamera által elérhető elemhez; a fekete-kép detektor második védvonal |
| A tartalék-lépcsők váltása zavaró | rossz érzet szűk helyen | hiszterézis, folytonos kar-mód; a lépcsőváltások száma a statisztikában; a tulaj kézi próbája |
| Oszlopsor vagy kerítésmező mellett a kar képkockánként ki-be ugrik | lüktető kép | oszlopsor és kerítés egyetlen összefüggő proxy (W05, W15); a hosszabbodás 0,25 s-os időállandója |
| A gyorsabb iránykövetés „merevnek" hat | szubjektív kifogás | a beállításokban két előre hangolt profil (szoros 85 ms, laza 115 ms), mindkettő a W08-G3 sávjában |
| A belső nézet a hős-autók érkezéséig csak a mintaautón igazolt | késői meglepetés | a W04 validátor és a W14 kapuja a szélvédő-kúpot autónként ellenőrzi |
| A fuzz-teszt hosszú | lassú CI | PR-on 1000 helyzet, naponta és sprintzáráskor 10 000 |

**Visszaállás:** a kamera a `render` rétegben él. Lépések: (1) a hibás PR visszavonása (a szimuláció, a pálya- és járműfizikai adat nem érintett); (2) ha csak a hangolás hibás, a `data/cameras/` előző változatának visszaállítása; (3) a QG-STAB-03, W08-G3 és W08-G5 újrafuttatása a visszaállított állapoton. Régi viselkedés kapcsoló mögött nem marad.

## 11. Leadandók és Definition of Done

**Leadandók:** `render/camera` állványok, söprés, tartalék-stratégia, invariáns-őr; `data/cameras/` beállítások sémával; a mintaautó kamera-horgonyai (`data/vehicles/`) és a horgony-ellenőrző; pályakamera-séma és validátor-szabály; fuzz- és körbejáró tesztek; a W08-G1 helyzetek szkriptjei és képei; mérő-szkript; útmutató a tulajnak; `game/evidence/W08/`.

**Átadott felületek:** `CameraRig`, `CameraView`, `CameraPose` a `cut` jelzővel (W12 előzmény-puffer, W16 streaming, W20); QG-STAB-03 harness (W09–W16, W19, W20); horgony-szabály és szélvédő-maszk (W14); `track` és szabad állvány (W15, W20).

**Kész, ha:**

- [ ] a T-W08-01…10 lezárva, bizonyítékkal;
- [ ] QG-STAB-02, QG-STAB-03, W08-G1…G5 **PASS**; a QG-STAB-02 és a W08-G1 képi része, valamint a W08-G4 a tulaj D-REF (a W08-G4 M-REF) futtatásával — addig NOT RUN, és a sprint HOLD;
- [ ] a 2.2 táblázat S-01…S-05 tétele lezárva;
- [ ] a 9. fejezet listája kipipálva;
- [ ] a `plans/README.md` állapottáblája frissítve.

## 12. Függelék

### 12.1. Típusvázlatok

```ts
interface CameraPose {
  position: Vec3; orientation: Quat;
  fovDeg: number; nearM: number; farM: number;
  layerMask: number;
  cut: boolean;                           // ezen a képkockán vágás volt (W12: előzmény törlése)
}

interface CameraView {                    // csak olvasható bemenet
  readonly carPosition: Vec3;             // a kocsi talajszinti origója (W04 4.2), nem a tömegközéppont
  readonly carOrientation: Quat;
  readonly carVelocityMps: Vec3;
  readonly latAccMps2: number;            // a kocsi jobb oldala felé pozitív
  readonly longAccMps2: number;           // előre pozitív
  readonly jumped: boolean;               // az ugrás-sorszám (W02 4.3) eltér a legutóbb látottól
  readonly shake01: number;               // rugóösszenyomás, rázókő, ütközés korlátos jele, 0…1
  readonly anchors: CarAnchors;           // Cam_Cockpit, Cam_Hood, Cam_TCam, Cam_NearChase, minArmM, roofM
  readonly keepOut: Obb;                  // tiltott térfogat
}

interface CameraInput { readonly lookBack: boolean; }

interface CameraRig {
  readonly id: 'chase' | 'cockpit' | 'hood' | 'tcam' | 'free' | 'track';
  readonly mount: 'external' | 'mounted' | 'interior';   // a 4.4 táblázat osztálya
  update(view: CameraView, frameDtSec: number, input: CameraInput, out: CameraPose): void;
  reset(view: CameraView): void;
}

type FallbackStage = 'full' | 'shortened' | 'raised' | 'nearChase' | 'hood';
```

### 12.2. A döntési sorrend összefoglalva

```
kívánt = a követő kamera számolt helye
találat = gömbsöprés(forgáspont → kívánt)
ha nincs találat                → 'full'
ha a találatig mért kar vízszintes vetülete ≥ minArm
                               → 'shortened' (a 0,35 m-es gömb érintkezési helye, még ezen a képkockán)
különben minArm távolságban emelés 0,25 m-enként, +1,5 m-ig, jelöltenként új söprés:
    ha szabad                   → 'raised'
    különben Cam_NearChase:
        ha szabad               → 'nearChase'
        különben                → 'hood'
rázás (≤ 2 cm) → invariáns-ellenőrzés a kiírt pózon, állvány-osztály szerint
```

### 12.3. Zárt alakú szűrők (képkockaidőtől függetlenek)

`T` a szűrt cél a képkocka végén, `T₀` az előző képkocka végén, a cél közte lineárisan változik. `dt` = 0-nál a szűrők állapota nem változik.

```
rugó (hátra, fel, oldal; ω = 8 rad/s):
  b = (T − T₀)/dt;   p₀ = T₀ − 2b/ω;   E = e^(−ω·dt)
  y = q − p₀;   w = q̇ − b;   c = w + ω·y
  q ← p₀ + b·dt + (y + c·dt)·E;      q̇ ← b + (w − ω·c·dt)·E

iránykövetés (τ = 0,10 s; minden szögkülönbség −180°…180° közé hajtva):
  S(a, b, x) = u²·(3 − 2u),  u = (x − a)/(b − a) 0…1 közé vágva
  β = a sebesség iránya − ψ
  w = 0,5 · S(9°, 35°, |β|) · (1 − S(60°, 90°, |β|)) · S(2, 6 m/s, v)
  T = ψ + w·β                        (legnagyobb eltolás 31°, |β| ≈ 63°-nál; |β| ≥ 90° fölött 0)
  r = (T − T₀)/dt;   E = e^(−dt/τ)
  ψ_k ← T − r·τ + (ψ_k − T₀ + r·τ)·E
```

A rugó egyensúlyban a célon áll; egyenletesen mozgó célt `2/ω`-val késve követ, ezért csak a keretbeli távolságot szűrheti, az irányt nem. A cél sebességét előrecsatoló változat a késést megszüntetné, de lépésre 13,5%-ot lőne túl (`1 − (1 − ωt)·e^(−ωt)`, csúcs `ωt = 2`-nél) — a W08-G3 5%-át nem teljesítené.

### 12.4. A W08-G1 helyzeteinek várt lépcsője

Kocsi 4,70 × 2,00 × 1,30 m, álló helyzet: `d` = 5,6 m, `h` = 1,85 m, `P` 1,70 m, `minArm` 2,95 m. A cellák a 4.3 algoritmusának számított eredményei; a falmagasság a proxyból jön.

| Helyzet | Fal 1,2 m | Fal 2,5 m | Fal 4,0 m |
|---|---|---|---|
| (a) fal a kocsi origójától hátra 2,85 m-re | `full` | `raised` (+1,25 m) | `nearChase` |
| (b) 6 m széles boxutca, a kocsi hosszában | `full` | `full` | `full` |
| (b) ugyanott keresztben állva | `full` | `raised` (+1,25 m) | `nearChase` |
| (c) sarok, a két fal 2,5 m-re, a kocsi 45°-ban | `full` | `shortened` (3,0 m) | `shortened` (3,0 m) |
| (d) autó mögötte 0,5 m-re és mellette 0,5 m-re | `full` | `full` | `full` |
| (e) megpördülve, hátsó lökhárító 0,05 m-re a faltól | `full` | `raised` (+1,5 m) | `nearChase` |

`full` alacsony falnál azt jelenti, hogy a kamera a fal fölött, szabad rálátással marad.

### 12.5. A legacy megfelelői

| Legacy megoldás | Új megoldás |
|---|---|
| minimális távolság kényszerítése (1,35 m, majd 3,4 m); a közeli találat eldobása | döntési sorrend előre ellenőrzött tartalék-helyekkel; minden találat számít |
| korlát és kerítés nélküli, névmintával gyűjtött ütközők | magasságos kamera-proxyk a pályaadatból (W05) |
| vágósík a belső nézetben | valódi belső tér, validált horgony, szabad szélvédő-kúp |
| helyzet-interpoláció módváltáskor a karosszérián át | vágás vagy elhalványítás |
| láthatóság név szerinti kereséssel és képlettel | render-rétegek állványonkénti maszkkal |
| 190–250 ms-os iránykövetés és utána kötött rugó (együtt 0,46–0,52 s) | 80–120 ms a kiírt pózon |
| két visszajátszás-rendező | egy pályakamera-adatmodell, egy rendező (W20) |
| nincs teszt a fekete képre | fuzz-invariáns és körbejáró detektor minden állványra |
