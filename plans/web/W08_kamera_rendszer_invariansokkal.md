# W08 — Kamera-rendszer invariánsokkal

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | Web |
| Előfeltétel | W03 (renderer-burok, fekete-kép detektor), W05 (ütközési proxyk, fal-söprés), W06 (járműállapot); a hangoláshoz W07 |
| Érintett könyvtárak | `game/src/render/camera/**`, `game/src/debug/**`, `game/data/cameras/**`, `game/tests/unit/**`, `game/tests/e2e/**`, `game/tests/visual/**` |
| Tiltott területek | a legacy; a `sim/**` (a kamera soha nem hat vissza a szimulációra) |
| Kapcsolódó hibák | DEF-001, DEF-003, DEF-012 (kamera-késés), DEF-029, DEF-043 |
| Kapcsolódó kapuk | QG-STAB-02, QG-STAB-03; sprintkapuk: W08-G1…G5 |
| Átvett elemek | a legacy kritikusan csillapított rugójának ötlete és a kanyar külső ívén maradó oldaleltolás — képlet nélkül, újraírva |
| Közös szabályok | `plans/KOZOS_ALAP.md`, `plans/SPRINT_TERKEP.md` W08 szakasza |

## 1. Cél és eredmény

**Cél:** a kamera **soha** ne kerüljön geometriába vagy közvetlenül opak felület elé, és ne rontsa az irányíthatóság érzetét. A „fekete terület a kép közepén" panasz a kamera oldaláról itt zárul le: nem foltozással, hanem kikényszerített szabállyal és gépi bizonyítással.

**Mérhető eredmények:**

1. 10 000 véletlen helyzetben (fal mellett, falnak háttal, két fal között, mezőnyben) és szkriptelt idősorokon a kamera egyetlen képkockán sem sérti a távolsági invariánst (QG-STAB-03).
2. Teljes körös körbejárás mindkét kontrollpályán, minden kameramódban: a fekete-kép detektor zöld (QG-STAB-02).
3. Kameramód-váltás százszor egymás után: nincs olyan képkocka, amelyen a kamera a karosszérián halad át.
4. A követő kamera állandó sebességnél nem marad le (±2 cm), az irányt 120 ms-on belüli időállandóval követi, túllövése ≤ 5%.
5. A kamera frissítése ≤ 0,1 ms képkockánként, allokáció nélkül; a szimuláció hash-e bármely kameramóddal azonos.

**Nem cél:** a hős-autók valódi belső tere és tükrei (W14); visszajátszás-rendezés és fotómód kezelőfelülete (W20 — itt a szabad kamera ütközés-korlátja és a pályakamerák adatmodellje készül).

## 2. Kiinduló állapot

A legacy kamerája három helyen enged fekete képet (DEF-001, DEF-003):

- **A követő kamera fal mellett a falba kerül.** Az ütközéskezelés a kamerát a kocsi felé húzza, de legfeljebb 3,4 m-ig: [index.html:41544] `Math.max(_camAllowed,3.4)`. Ha a fal ennél közelebb van, a kamera a túloldalára kerül; a korábbi 1,35 m-es határnál pedig a saját karosszériába ült. A javítás egyik hibát a másikra cserélte.
- **A belső nézet a karosszéria-héjban ül.** A korábbi headless mérés szerint a GT3 belső nézetéből indított sugarak minden irányban 0,19–0,24 m-en belül az összevont karosszéria-hálót találják el; a kilátást vágósík és láthatóság-kapcsolgatás adja.
- **A módváltás a karosszérián megy át,** a láthatóság időzítése képletbe égetve: [index.html:40411] `if (to === 1) { cockpit = e > 0.65; helmetCabin = e < 0.85; }`.

További hibák:

- **Képkockánkénti jelenetgráf-keresés:** [index.html:40530] `if (p.visual.cockpit) { const _rp=p.visual.cockpit.getObjectByName('cockpitRoof');` (DEF-029).
- **A kamera késése rárakódik az irányítás késésére:** [index.html:41482] `dampF(P0STEER?5.2-speed01*1.2:3.4-speed01*1.3,dt); // P0: tau ~190-250 ms` (DEF-012).
- **A fotómód felülbírálása nem ellenőrzi a játékállapotot:** [index.html:40927] `if (_cam16PhotoOn) {`.
- **Két párhuzamos visszajátszás-rendező** ([index.html:40960] `const pose = CAM16.directorPose({` és [index.html:41243] `function _r11ReplayPose(dt) {`) és időzítős állapot-szinkron ([index.html:41198] `setInterval(() => {`) (DEF-043).

**Tanulság:** a kamera helyzetét nem lehet utólag „megmenteni" egy minimális távolsággal. A helyes sorrend: előbb megkeresni, hová **fér** a kamera, és ha a kívánt hely nem jó, egy előre ellenőrzött, garantáltan szabad helyre váltani.

## 3. Hatókör

**Benne van:** kameraállvány-felület és póz-csővezeték; követő, belső, motorháztető-, tetőkamera, hátranézés; ütközés- és takarás-kezelés tartalék-stratégiával; a távolsági invariáns futásidejű őre; láthatóság render-rétegekkel; váltások, teleport-kezelés, NaN-őr; szabad kamera ütközés-korláttal; pályakamerák adatmodellje; fuzz- és körbejáró tesztek; a kameraérzet mérése és hangolása.

**Nincs benne:** tükrök és valódi belső tér (W14); visszajátszás-rendező és fotómód-felület (W20); mélységélesség és mozgáselmosás (W12).

## 4. Műszaki specifikáció

### 4.1. Architektúra

- A kamera a **megjelenítési időben** él: a szimuláció interpolált pillanatképéből (W02, W03) és a képkockaidőből számol. A `sim` réteg nem tud a kameráról; a kamera semmit nem ír a szimulációba.
- Felület: `CameraRig.update(view, frameDtSec, out)` — a `view` a követett autó interpolált transzformációja, sebessége, gyorsulásai és a pálya-lekérdezés; az `out` a kamera-póz (pozíció, orientáció, látószög, közel- és távolsík, réteg-maszk).
- Póz-csővezeték képkockánként: kívánt póz → ütközés és tartalék → invariáns-ellenőrzés → rázás → kiírás. A sorrend rögzített.
- Egyszerre egy állvány aktív; a váltás képkocka-határon történik.

### 4.2. Követő kamera

- **Kívánt hely** a kocsi keretében: hátra `d(v)`, fel `h(v)`, oldalra a mért oldalgyorsulással arányosan (a kanyar külső íve felé, korlátozva ±0,8 m-re). Alapértékek: `d` 5,6 m-ről 7,2 m-re, `h` 1,85 m-ről 1,55 m-re nő/csökken a sebességgel; két előre beállított távolság (közeli, távoli).
- **Rugókar:** kritikusan csillapított másodrendű rendszer a kocsi keretében, sebesség-előrecsatolással, hogy állandó sebességnél a lemaradás nulla legyen. A sajátfrekvencia adat; a lépésválasz túllövése ≤ 5%.
- **Iránykövetés:** a kamera iránya a kocsi iránya és a sebességvektor iránya közti keveréket követi (nagy úszási szögnél részben a sebességvektort), **80–120 ms** időállandóval.
- **Nézési pont:** a kocsi előtt 8–15 m-rel (sebességfüggő), kanyarban enyhén a kanyar belseje felé.
- **Látószög:** 60° alapról legfeljebb 72°-ig a sebességgel, simítva; a beállításokban eltolható.
- **Rázás:** a felfüggesztés mozgásából, rázókőből és ütközésből származó, korlátos jel (≤ 2 cm, ≤ 0,3°); kikapcsolható (mozgáskomfort).

### 4.3. Ütközés, takarás, tartalék-stratégia

**Söprés:** 0,25 m sugarú gömb a forgásponttól (a kocsi tömegközéppontja fölött 1,1 m) a kívánt kamerahelyig, az alábbiak ellen: pályafalak és korlátok (W05 proxyk), környezeti proxyk (rácsos térbeli index), a többi autó határoló doboza.

**Döntési sorrend,** ha a söprés a kívánt távolság előtt talál akadályt:

1. A kar rövidül az akadály előtti pontig (0,30 m ráhagyással), **de nem rövidebbre a `minArm`-nál** (autónként: a hátsó lökhárító mögött legalább 0,6 m).
2. Ha a rövidített kar a `minArm` alá esne: a kamera a megtartott távolságon legfeljebb 1,5 m-rel **megemelkedik**, és a söprés megismétlődik.
3. Ha így sincs szabad hely: váltás a **közeli külső horgonyra** (`Cam_NearChase`: a tető fölött, előre ellenőrzött, a kocsi tiltott térfogatán kívüli pont).
4. Végső tartalék: a motorháztető-kamera, amely a kocsi saját, előre ellenőrzött horgonya.

A lépések közti váltás hiszterézissel történik (visszaváltás csak akkor, ha a jobb megoldás 0,5 másodpercig folyamatosan elérhető), hogy a kép ne ugráljon. A kar hosszabbodása lassabb (időállandó 0,25 s), a rövidülése gyors (0,05 s).

**Tiltott térfogat:** a követett autó határoló doboza 0,3 m-rel megnövelve; külső állvány kamerája ebben soha nem lehet.

### 4.4. Az invariáns (QG-STAB-03)

- **Külső állványok:** a kamera távolsága bármely opak ütközőtől (fal, korlát, környezeti proxy, bármely autó doboza) ≥ 0,30 m, és a kamera nincs a saját autó tiltott térfogatában.
- **Belső állvány:** a kamera a `Cam_Cockpit` horgonyon ül, amelyről a W04 validátora bizonyítja, hogy a belső felületektől ≥ 0,15 m-re van; a **szélvédő-kúp** (vízszintesen ±20°, függőlegesen −5°…+12°) szabad a saját autó geometriájától, a bejelentett belső elemek (műszerfal, kormány, glória) kivételével.
- **Futásidejű őr:** fejlesztői és tesztbuildben minden képkockán ellenőrzött (a söprés eredményéből és a tiltott térfogatból, külön költség nélkül); sértés kivétel a helyzet adataival. Éles buildben a sértés számlálót növel és a végső tartalékra vált.
- A statisztikában (W03) megjelenik: az invariáns-sértések száma (elvárt: 0), a tartalék-lépcsők használati ideje.

### 4.5. Belső, motorháztető-, tetőkamera, hátranézés

- **Belső:** a horgony a járműadatból; fejmozgás a gyorsulásokból (≤ 3 cm), választható kanyarba nézés (≤ 8°) és horizont-rögzítés; közelsík 0,05 m. **Nincs vágósík-trükk**: a kilátás attól szabad, hogy a belső tér valódi geometria (ebben a sprintben a mintaautó egyszerű belseje, a W14-ben a hős-autóké).
- **Motorháztető és tető:** horgony a járműadatból; merev rögzítés, kis rázással.
- **Hátranézés:** az aktuális állvány hátsó horgonya vagy 180°-os elforgatás a kocsi körül **íven**, nem a karosszérián át.

### 4.6. Láthatóság render-rétegekkel

Rétegek: `World`, `CarExterior`, `OwnInterior`, `OwnDriver`, `OwnHelmet`, `Particles`, `Debug`. Minden állvány deklarálja a réteg-maszkját (pl. a belső nézet nem rajzolja az `OwnHelmet`-et, a külső nem rajzolja az `OwnInterior` részletes elemeit). A maszk váltása atomi, képkocka-határon. **Tilos** a név szerinti keresés, a szabályos kifejezés és a képkockánkénti jelenetgráf-bejárás a láthatóság kapcsolásához.

### 4.7. Váltások, teleport, NaN

- Állványváltás: **vágás** vagy 120 ms-os képernyőtéri elhalványítás. Helyzet-interpoláció két állvány között nincs — így a kamera nem haladhat át a karosszérián.
- Teleport (visszahelyezés, újraindítás): a pillanatkép „ugrás" jelzőjére az állvány ugyanabban a képkockában újrainicializál (rugóállapot törlése).
- A kiírt póz végességre ellenőrzött (W03 NaN-őr); nem véges póz esetén az előző érvényes póz marad, hibajelzéssel.
- Közelsík külső állványnál 0,2 m, távolsík 5000 m; a mélységpontosság megoldása a W03 ADR-je szerinti; követelmény: 1 km távolságban az útburkolati jelek nem villódznak.

### 4.8. Szabad kamera és pályakamerák

- **Szabad kamera** (a fotómód alapja): mozgatható, de 0,3 m sugarú gömbként ütközik — nem vihető geometriába; csak `Paused`, `Finished`, `Results` állapotból nyitható (az állapotgép őrfeltétele, W02), és kilépéskor az előző állvány áll vissza.
- **Pályakamerák:** a pályaadat `cameras` blokkja (W05) — helyzet, követési mód, látószög-tartomány; a validátor ellenőrzi, hogy a foglalt zónán kívül és a rálátás szabad. A rendezőt a W20 írja meg, **egyetlen** megoldásként.

### 4.9. Beállítások és költségvetés

Beállítható: állványonkénti alap-látószög, követő távolság (közeli/távoli), rázás, kanyarba nézés, horizont-rögzítés. A beállítások a konfigurációs rétegben élnek (W02), mentésük a W20 feladata.

| Elem | Korlát |
|---|---|
| Kamera-frissítés képkockánként | ≤ 0,1 ms (D-REF), ≤ 0,3 ms (M-REF) |
| Allokáció | 0 |
| Söprés a környezeti proxykra | rácsos index, ≤ 30 proxy vizsgálata képkockánként |

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. A kamera nem ír a szimulációba. A kamera helyét nem „mented meg" minimális távolsággal: ha a kívánt hely nem szabad, a 4.3 döntési sorrendje érvényes. Név szerinti keresés és képkockánkénti bejárás tilos.

**T-W08-01 — Állvány-felület és póz-csővezeték**
Cél: 4.1 és 4.9. Lépések: felület és póz-típus; a csővezeték rögzített sorrendje; aktív állvány kezelése; beállítás-adatok. Elfogadás: egységteszt a csővezeték sorrendjére; a W02 próbarendszerének egy pontját követő próbaállvány működik.

**T-W08-02 — Követő kamera**
Cél: 4.2. Lépések: kívánt hely a kocsi keretében; kritikusan csillapított rugó előrecsatolással; iránykövetés; nézési pont; látószög; korlátos rázás. Elfogadás: lépésválasz-teszt (túllövés ≤ 5%); állandó sebességnél a lemaradás ±2 cm; az iránykövetés időállandója 80–120 ms.

**T-W08-03 — Söprés és térbeli index**
Cél: 4.3 söprése. Lépések: gömbsöprés a falakra (W05), a környezeti proxykra rácsos indexszel, a többi autó dobozára; allokációmentes eredmény. Elfogadás: 100 000 véletlen söprés egyezik a nyers erős referenciával; a költség a 4.9 szerint.

**T-W08-04 — Tartalék-stratégia hiszterézissel**
Cél: 4.3 döntési sorrendje. Lépések: a négy lépcső; `minArm` és `Cam_NearChase` a járműadatból; hiszterézis; aszimmetrikus időállandók. Elfogadás: W08-G1 öt helyzete.

**T-W08-05 — Belső, motorháztető-, tetőkamera, hátranézés, rétegek**
Cél: 4.5 és 4.6. Lépések: horgony-alapú állványok; fejmozgás; hátranézés íven; réteg-maszkok és atomi váltás. Elfogadás: a mintaautó belső nézetében a szélvédő-kúp szabad; a maszk-váltás egyetlen képkockán belül teljes.

**T-W08-06 — Invariáns-őr és statisztika**
Cél: 4.4. Lépések: őr a söprés eredményéből és a tiltott térfogatból; kivétel fejlesztői buildben; számláló és tartalék éles buildben; mezők a `stats.json`-ban. Elfogadás: egy szándékosan hibás állvány (a kamerát a falba tevő próbaállvány) megbuktatja a tesztet.

**T-W08-07 — Váltások, teleport, NaN**
Cél: 4.7. Lépések: vágás és elhalványítás; ugrás-jelző kezelése; végesség-ellenőrzés. Elfogadás: W08-G2; teleport-teszt (a visszahelyezés képkockáján a kamera a helyén van).

**T-W08-08 — Szabad kamera és pályakamera-adatok**
Cél: 4.8. Lépések: szabad kamera gömb-ütközéssel és állapot-őrrel; pályakamera-séma és validátor-szabály. Elfogadás: a szabad kamera nem vihető falba és a kocsiba; `Racing` állapotban nem nyitható.

**T-W08-09 — Fuzz- és körbejáró tesztek**
Cél: a 7. fejezet 3. és 6. szintje. Lépések: véletlen pózok generátora seeddel; szkriptelt idősorok (falat súroló, megpördülő, falba tolató, mezőnyben haladó autó); körbejárás minden állvánnyal a W03 harness-szel; a belső nézethez szélvédő-maszk. Elfogadás: QG-STAB-03 és QG-STAB-02.

**T-W08-10 — Kameraérzet mérése és hangolása**
Cél: W08-G3. Lépések: mérő-szkript a lemaradásra, időállandóra, túllövésre; a W07 P-STEP próbája kamerával: a kocsi képernyőn látható elfordulása mikor követi a tényleges yaw-t; hangolás adatfájlban. Elfogadás: a mért értékek a sávban; rövid útmutató a tulajnak a szubjektív ellenőrzéshez.

## 6. Kódminőségi elvárások

- Az állványok tiszta függvényként tesztelhetők: bemenet (nézet, képkockaidő, belső állapot), kimenet (póz); megjelenítő nélkül futnak.
- A forró útvonalon nincs allokáció, jelenetgráf-bejárás, név szerinti keresés.
- A tartalék-stratégia állapotgépe adatként leírt (lépcsők, feltételek, hiszterézis), nem egymásba ágyazott feltételek sora.
- Minden távolság, időállandó, szög névvel és mértékegységgel a `data/cameras/` alatt.
- Nincs „ha ez az autó, akkor…" ág: az autónkénti eltérés a járműadat horgonyaiból és térfogataiból jön.

## 7. Tesztterv

**1. Statikus:** típus, lint; a `render/camera` nem importál a `sim`-ből értéket.

**2. Egységtesztek**
- Rugó: lépésválasz túllövése, beállási idő; állandó sebességű cél követése lemaradás nélkül; képkockaidő-függetlenség (30/60/144 FPS-nél azonos pálya a tűrésen belül).
- Iránykövetés: időállandó; a sebességvektor felé keverés nagy úszási szögnél.
- Söprés: akadály nélkül teljes kar; akadály a kar felénél; akadály a forgáspont mögött közvetlenül; érintő eset.
- Tartalék-lépcsők: mindegyik kiváltása külön; hiszterézis (nincs oda-vissza váltás 0,5 s-on belül).
- Tiltott térfogat: a kamera a dobozban → sértés.
- Réteg-maszkok állványonként.
- Teleport: rugóállapot törlése.

**3. Determinisztikus szcenáriók**
- Fuzz-P: 10 000 seedelt véletlen helyzet (pályamenti hely, oldaltávolság a kifutón túl a falig, tetszőleges irány, sebesség), minden állvánnyal — az invariáns sértése 0.
- Fuzz-T: szkriptelt idősorok 60 másodpercig — képkockánként ellenőrizve.
- A szimuláció hash-e azonos bármely állvánnyal (W08-G5).

**4. Integráció:** állapotgép + kamera: `Grid` → `Racing` → `Paused` → szabad kamera → vissza; visszahelyezés verseny közben.

**5. Böngészős füstteszt:** minden állvány megjelenik a mintaautóval az oválon; százszoros váltás; konzolhiba nincs.

**6. Képernyős teszt:** teljes körös körbejárás minden állvánnyal mindkét kontrollpályán a fekete-kép detektorral; a legacy-hibákat utánzó öt helyzet képei (W08-G1) a bizonyítékok között. Arany-képek D-REF gépen.

**7. Kézi próba (a tulaj):** a kocsit szándékosan falnak, sarokba, két fal közé vezeti és megpördíti minden kameramódban; a kép soha nem feketedik el és nem kerül a kocsiba vagy a falba. A követő kamera „szorosan ül-e" a kocsin: szubjektív megjegyzés a jegyzőkönyvbe.

## 8. QA-kapuk

**Belépési kapuk:** W03, W05, W06 kilépési kapui.

**Kilépési kapuk:**

| Kapu | Mérőszám | Küszöb | Mérés | Bizonyíték |
|---|---|---|---|---|
| QG-STAB-03 | invariáns-sértések Fuzz-P és Fuzz-T alatt | 0 | `npm run gate -- QG-STAB-03` | `evidence/W08/QG-STAB-03/` |
| QG-STAB-02 | fekete/jelző pixelek a körbejáráson, állványonként | ≤ 2% / képkocka (belső nézetben a szélvédő-maszkon belül); jelző 0% | körbejáró harness | `evidence/W08/QG-STAB-02/` |
| W08-G1 | a legacy-hibák helyzetei | (a) hátsó rész 0,5 m-re a faltól, (b) 6 m széles boxutca két fal között, (c) sarokba szorulva, (d) mezőnyben két autó között, (e) falnak háttal megpördülve — mindben szabad kép, az invariáns teljesül | szkriptelt helyzetek + képek | `evidence/W08/W08-G1/` |
| W08-G2 | állványváltás | 100 váltás alatt 0 sértés; a váltás vágás vagy elhalványítás | füstteszt | `evidence/W08/W08-G2/` |
| W08-G3 | kameraérzet | lemaradás állandó sebességnél ±2 cm; irány-időállandó 80–120 ms; túllövés ≤ 5% | mérő-szkript | `evidence/W08/W08-G3/` |
| W08-G4 | költség | ≤ 0,1 ms / képkocka (D-REF), 0 allokáció | mikro-mérés | `evidence/W08/W08-G4/` |
| W08-G5 | a kamera nem hat a szimulációra | a hash azonos mind a négy állvánnyal | szcenárió | `evidence/W08/W08-G5/` |

## 9. Nulla-regresszió ellenőrzőlista

- [ ] W01–W07 kapui újrafuttatva PASS.
- [ ] A W06 és W07 arany-jelentései bitre változatlanok (a kamera nem érintheti a szimulációt).
- [ ] A kalibrációs jelenet arany-képei változatlanok.
- [ ] Új arany-referenciák: a W08-G1 öt helyzetének képei állványonként; a Fuzz-P seedje és eredmény-összesítője.
- [ ] A QG-STAB-03 innentől **minden** pályát és autót hozzáadó sprintben (W14–W16) kötelezően újrafut.
- [ ] A `selftest:gates` bővült: név szerinti keresés a `render/camera` alatt; `sim`-érték importja a kamerában.
- [ ] A legacy tiltott útvonalai érintetlenek.

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| A környezeti proxyk hiányosak egy pályán | a kamera át nem fogott geometriába kerül | a zóna-validátor (W05) megköveteli a proxyt minden, a kamerát elérhető elemhez; a fekete-kép detektor második védvonal |
| A tartalék-lépcsők váltása zavaró | rossz érzet szűk helyen | hiszterézis és aszimmetrikus időállandók; a tulaj kézi próbája |
| A gyorsabb iránykövetés „merevnek" hat | szubjektív kifogás | a beállításokban két előre hangolt profil (szoros, laza) |
| A belső nézet a hős-autók érkezéséig csak a mintaautón igazolt | késői meglepetés | a W04 validátor és a W14 kapuja a szélvédő-kúpot autónként ellenőrzi |
| A fuzz-teszt hosszú | lassú CI | PR-on 1000 helyzet, sprintzáráskor 10 000 |

**Visszaállás:** a kamera a `render` rétegben él; hibás változat revertálható a szimuláció érintése nélkül. A beállítások adatfájlok, a korábbi értékek visszaállíthatók.

## 11. Leadandók és Definition of Done

**Leadandók:** `render/camera` állványok, söprés, tartalék-stratégia, invariáns-őr; `data/cameras/` beállítások; fuzz- és körbejáró tesztek; a W08-G1 helyzetek szkriptjei és képei; mérő-szkript; `evidence/W08/`.

**Kész, ha:**

- [ ] a T-W08-01…10 lezárva, bizonyítékkal;
- [ ] QG-STAB-02, QG-STAB-03, W08-G1…G5 **PASS** (az arany-képes részek a tulaj D-REF futtatásával; addig azok HOLD);
- [ ] a 9. fejezet listája kipipálva;
- [ ] a `plans/README.md` állapottáblája frissítve.

## 12. Függelék

### 12.1. Típusvázlatok

```ts
interface CameraPose {
  position: Vec3; orientation: Quat;
  fovDeg: number; nearM: number; farM: number;
  layerMask: number;
}

interface CameraView {                    // csak olvasható bemenet
  readonly carPosition: Vec3; readonly carOrientation: Quat;
  readonly carVelocityMps: Vec3; readonly latAccMps2: number; readonly longAccMps2: number;
  readonly jumped: boolean;               // teleport ezen a képkockán
  readonly anchors: CarAnchors;           // Cam_Cockpit, Cam_Hood, Cam_TCam, Cam_NearChase, minArmM
  readonly keepOut: Obb;                  // tiltott térfogat
}

interface CameraRig {
  readonly id: 'chase' | 'cockpit' | 'hood' | 'tcam' | 'free';
  update(view: CameraView, frameDtSec: number, out: CameraPose): void;
  reset(view: CameraView): void;
}

type FallbackStage = 'full' | 'shortened' | 'raised' | 'nearChase' | 'hood';
```

### 12.2. A döntési sorrend összefoglalva

```
kívánt = a követő kamera számolt helye
találat = gömbsöprés(forgáspont → kívánt)
ha nincs találat                → 'full'
ha a találat távolsága ≥ minArm → 'shortened' (a találat előtt 0,30 m-rel)
különben emelés +1,5 m-ig, új söprés:
    ha szabad                   → 'raised'
    különben Cam_NearChase:
        ha szabad               → 'nearChase'
        különben                → 'hood'
minden lépcső végén: invariáns-ellenőrzés
```

### 12.3. A legacy megfelelői

| Legacy megoldás | Új megoldás |
|---|---|
| minimális távolság kényszerítése (1,35 m, majd 3,4 m) | döntési sorrend előre ellenőrzött tartalék-helyekkel |
| vágósík a belső nézetben | valódi belső tér, validált horgony, szabad szélvédő-kúp |
| helyzet-interpoláció módváltáskor a karosszérián át | vágás vagy elhalványítás |
| láthatóság név szerinti kereséssel és képlettel | render-rétegek állványonkénti maszkkal |
| 190–250 ms-os iránykövetés | 80–120 ms |
| két visszajátszás-rendező | egy pályakamera-adatmodell, egy rendező (W20) |
| nincs teszt a fekete képre | fuzz-invariáns és körbejáró detektor minden állványra |
