# W06 — Járműfizika v2: merev test, felfüggesztés, gumimodell, hajtáslánc, aero, fék

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | Web |
| Előfeltétel | W02 (determinisztikus mag), W05 (felület- és fal-lekérdezés, mérőpálya) |
| Érintett könyvtárak | `game/src/sim/vehicle/**`, `game/src/sim/tire/**`, `game/data/cars/**` (fizikai osztályok), `game/data/tires/**`, `game/schemas/**`, `game/tests/unit/**`, `game/tests/sim/maneuvers/**`, `game/src/debug/**` (hibakereső rétegek), `game/docs/adr/**` (ADR-002), `game/tools/gates.json` (a sprint kapui), `game/evidence/W06/**` |
| Tiltott területek | a legacy (alapvonal: `699b8be`); bemeneti segédek a fizikai magban (azok a W07 dolga); megjelenítési importok; `game/data/surfaces.json` és `game/src/sim/track/**` (W05, itt csak olvasva); `game/data/vehicles/**` (konkrét autók, W14) |
| Kapcsolódó hibák | DEF-011, DEF-013, DEF-016, DEF-017 |
| Kapcsolódó kapuk | QG-SIM-01, QG-HAND-01 (fizikai szint), QG-HAND-02, QG-HAND-03, QG-CODE-02, QG-REG-01; sprintkapuk: W06-G1…G6 |
| Átvett elemek | RE-004: a legacy osztály-adatai (tömeg, végsebesség, gyorsulás) **csak hihetőségi referenciaként**, mértékegység-ellenőrzés után; RE-020: az ütközés-tesztesetek (előjeles normálsebesség, legkisebb behatolási tengely), képlet nélkül |
| Közös szabályok | `plans/KOZOS_ALAP.md`, `plans/SPRINT_TERKEP.md` W06 szakasza |

## 1. Cél és eredmény

**Cél:** hihető, determinisztikus, megjelenítés nélkül tesztelhető járműmodell, amelyben a kocsi viselkedése **erőkből** adódik — gumierőből, súlyáthelyezésből, aerodinamikából —, nem hangolt képletekből.

**Mérhető eredmények:**

1. Három járműosztály (GT3, formula, hypercar) szkriptelt manőverei az osztályonkénti célsávokon belül vannak (gyorsulás, végsebesség, fékút, oldalgyorsulás, kormányválasz, szlalom, gázelvétel, rázókő).
2. Ugyanaz a 7200 lépéses (60 s) parancssor 30/60/144 FPS megjelenítés mellett és három futásban bitre azonos állapotot ad.
3. Az álló autó 60 másodperc alatt 1 cm-nél kevesebbet mozdul síkon, behúzott fékkel 8%-os lejtőn és 9°-os keresztdőlésen is; 10⁶ véletlen parancsú lépés után nincs nem véges érték.
4. Egy autó egy lépése D-REF gépen átlagosan ≤ 40 µs, allokáció nélkül.
5. Falnak 350 km/h-val ütközve sincs átjutás; ütközésben az energia nem nő.

**Nem cél:** gumihő, kopás, üzemanyag, sérülés (W10 — a kampók itt elkészülnek, 4.13); bemeneti rámpák és segédek (W07); az AI vezetője (W09).

## 2. Kiinduló állapot

### 2.1. A legacy

A legacy modellben nincs jármű, csak egy pont, amelynek az irányát és a sebességét képletek mozgatják:

- **Az irány közvetlenül integrálódik:** [index.html:39544] `p.heading+=yawRate*dt;`, a sebességvektor az új irányból áll össze: [index.html:39574] `p.vel.copy(nf).multiplyScalar(vf).addScaledVector(nr,vr);` (DEF-011).
- **Az oldalcsúszás nem erőből adódik, hanem lecseng:** [index.html:39554] `vr*=Math.exp(-gripRate*dt);`.
- **A „tapadási határ" szögsebesség-korlát:** [index.html:4612] `const cap = latCap(muVal, down) * circle * (hand ? 1.22 : 1) / speed;`, a súrlódási kör alsó padlóval: [index.html:4611] `const circle = Math.sqrt(Math.max(0.12, 1 - Math.pow(clamp(longUtil, 0, 1), 2)));`.
- **A kormány felső határát a kód szabja meg** a tapadási határ 102–108%-ában (segéd nélkül 135%-ában): [index.html:39477] `const over=cfg.assist===0?1.35:_P0DRIVE?(cfg.assist===2?1.02:1.08)` (DEF-013).
- **Nincs hajtáslánc:** a gyorsulás a sebesség képlete ([index.html:4626] `return spec.accel * gas * Math.max(0, 1 - Math.pow(x, 3)) * (assist === 0 ? 1 : 0.985);`), a kijelzett fokozatot pedig sebességküszöbök adják, a mozgásra nem hatnak: [index.html:39684] `const gears=[0,72,112,158,208,262,318,392];`.
- **Kerekenkénti erő és felfüggesztés nincs;** a súlyáthelyezés két tengelyre számolt szorzó az előző al-lépés gyorsulásából: [index.html:39515] `const _u17=_U17PHYS?APEX_U17.axleLoad(p._acc||0,(p.latGSigned||0)*9.81,spec.cls):null;`.
- **A döntött pálya előjel nélkül növeli a tapadást:** [index.html:4591] `m *= 1 + Math.abs(Math.tan(bank || 0)) * 0.38;` — fizikailag nem a tapadás nő, hanem a normálerő és az erők iránya változik.
- **A fal oldalirányú korlát, a magasság a pályához ragasztott:** [index.html:39584] `const lim=ROAD_W/2+p0id(currentTrack).wall-1.05`, illetve [index.html:39635] `p.pos.y=c.y+bankY(p.idx,lat);` (DEF-016). A falkezelés két teljes ágban, kapcsolóval választva, duplikálva él: [index.html:39587] `if(_P0COLL){`.
- **Véletlen és mellékhatás a lépésben** (részecske-kibocsátás a fizikai lépésből)**:** [index.html:39501] `for(let i=0;i<3;i++)flame.emit(p.pos.x-fwd.x*2.4+(Math.random()-.5)*.6,p.pos.y+.42` (DEF-017).

**Tanulság:** ebből a kódból képlet nem vehető át. Átvehető viszont a szándék (osztályonként eltérő karakter, DRS, kézifék) és az osztályadatok nagyságrendje ellenőrzés után.

### 2.2. Az új váz állapota (`main`, `699b8be`)

A `main` ágon él egy első változat (`game/src/sim/vehicle`, `game/src/sim/tire`, három osztályfájl, manőver-tesztpad, ADR-002). Kiindulás, nem elfogadott eredmény: a saját összesítője (`game/evidence/W06/result.json`) szerint **HOLD** — a W06-G4 nem D-REF gépen készült, a böngészős füstteszt és a tulaj átnézése NOT RUN. A 2026-12-22-i lektori próba (a `699b8be` kódja fej nélkül, Node alatt) az alábbiakat mérte:

| # | Megfigyelés | Teendő |
|---|---|---|
| S-01 | Pontos relaxáció, félig implicit kerékdinamika és két belső allépés (240 Hz) már van | megtartani; a 4.3–4.6 ezt írja elő |
| S-02 | A kis sebességű ág tisztán csúszási sebességgel arányos: behúzott fékkel 60 s alatt 8%-os lejtőn 1,4–1,9 m, 9°-os keresztdőlésen 2,8–3,7 m a kúszás (síkon 0) | T-W06-04: tapadó alakváltozás (4.5) |
| S-03 | A formula `CdA`-ja 1,10 m², a korábbi tervérték 1,30 volt | a 4.9 javítva, az 1,10 marad |
| S-04 | A `VehicleCommand` egyetlen fékértéket ismer, rajtzárat és kerekenkénti fékbeavatkozást nem fogad; a futam-harness a négy kerék átlagát adja tovább | T-W06-05, -06: 12.1 szerinti parancs |
| S-05 | Az M-FUZZ legnagyobb sebessége 22,7 m/s, sík földön, fal nélkül — a nagy sebességű tartományt nem érinti | T-W06-09: lefedettségi feltételek (4.10) |
| S-06 | Az M-FPS 10 s hosszú, a QG-SIM-01 60 s-ot kér; a 20 autós futásban nincs érintkezés (legkisebb hézag 9,2 m) | T-W06-09 |
| S-07 | Az autó–autó impulzus a két középpont felezőpontjában hat, ezért a forgási válasz hamis | T-W06-08 |
| S-08 | Az M-LIFT, M-KERB, M-SLALOM csak GT3-ra fut; a bizonyíték egyetlen közös fájl, nem kapunkénti | T-W06-09 |
| S-09 | Mindhárom osztály rugója statikusan a rugóút 45%-án áll; a végsebességen a formula 174%-ot, a hypercar 124%-ot kérne, vagyis az ütközőn fut, és a felül levágott összenyomás miatt a támaszerő véges | T-W06-01, -03, -10: a 4.2 új ellenőrzése, 4.4 szerinti ütköző |
| S-10 | A gumifájlok `shapeE` mezője kézzel adott (GT3: −0,42 a számított −0,473 helyett) | T-W06-04: számított `E` |

## 3. Hatókör

**Benne van:** járműparaméter-séma és három osztály adatai; merev test és integrátor; sugárvetéses felfüggesztés; gumimodell; kerék- és fékdinamika; hajtáslánc; aerodinamika; kormánymű; ütközés fallal és autóval; a W07, W10 és W13 csatlakozási pontjai (4.13); manőver-tesztpad telemetriával; hibakereső rétegek; teljesítmény- és determinizmus-bizonyítás.

**Nincs benne:** a W07 bemeneti és segédrétege (itt a parancs közvetlenül érkezik); a W10 hő-, kopás-, üzemanyag- és sérülésmodellje; a W13 nedvessége (a felület-szorzó helye kész); a konkrét autók adatlapja, `data/vehicles/` (W14).

## 4. Műszaki specifikáció

### 4.1. Koordináták és jelölések

A W04 4.2 szerint: Y felfelé, a jármű hossztengelye a helyi −Z, jobb oldala +X. Minden mennyiség SI-ben; a változónév tartalmazza a mértékegységet. A kerekek sorrendje rögzített: bal első, jobb első, bal hátsó, jobb hátsó.

**Előjelek** (teszt védi mindet): kormányparancs, kerékszög és a telemetria yaw-rátája pozitív = **jobbra**; mivel a rendszer jobbsodrású és Y felfelé mutat, a szögsebesség-vektor Y-komponense ennek az **ellentettje** (`yawRateRadPs = −ω · fel`). A kerék keretében x előre, y jobbra pozitív; `F_x > 0` gyorsít, `F_y > 0` jobbra tol. A W05 oldaltávolsága és görbülete **balra** pozitív: az átváltás egyetlen helyen, a pálya-lekérdezés adapterében történik.

**Két vonatkoztatási pont:** az állapot helye a **tömegközéppont**, a modell forgáspontja (W04 4.2) a talajszinten, a tengelytáv felezőpontjában van. A pillanatképbe (W02) a forgáspont kerül: `p = p_tkp + q · (0, −cgHeightM, wheelbaseM/2 − cgToFrontAxleM)`, ahol `q` az orientáció forgatása. E nélkül az autó a tömegközéppont magasságával a pálya fölött lebegne.

### 4.2. Állapot és paraméterek

**Állapot (`VehicleState`)** — előre lefoglalt, lapos szerkezet: pozíció (m), orientáció (kvaternió), sebesség (m/s), szögsebesség (rad/s); kerekenként: rugóösszenyomás (m) és sebessége, kerék szögsebessége (rad/s), kormányszög (rad), relaxált csúszási arány és csúszási szög, tapadó alakváltozás két irányban (m, 4.5), érintkezés-jelző, felületazonosító, nedvesség és vízmélység, normálerő (N), hossz- és oldalerő (N), pálya-lekérdezési `hint`; hajtáslánc: fordulatszám, fokozat (−1 hátramenet, 0 üres, 1…N), váltási időzítő, kuplung-zárás; aero: DRS-állapot; parancsok: kormány, gáz, fék, kézifék. Az állapot-hash minden felsorolt mezőre kiterjed.

**Paraméterek (`VehicleParams`, `data/cars/<osztály>.json`; osztályok: `gt3`, `formula`, `hypercar`):** ez a **fizikai osztály**. A konkrét autó (`data/vehicles/<autó>.json`, pl. `apx-gt3`, W14) a `carClass` mezővel hivatkozik rá, és nem ír felül fizikai értéket. Az azonosítók típusa validált `string`, nem zárt felsorolás: új osztály vagy keverék kódmódosítás nélkül vehető fel. Sémák: `game/schemas/car.schema.json`, `game/schemas/tire.schema.json`.

| Csoport | Mezők |
|---|---|
| Tömeg | `massKg` (vezetővel, üzemanyag-többlet nélkül), `cgHeightM`, `cgToFrontAxleM`, tehetetlenségi nyomatékok (`inertiaPitchKgM2`, `inertiaYawKgM2`, `inertiaRollKgM2`) |
| Geometria | `wheelbaseM`, `trackFrontM`, `trackRearM`, `wheelRadiusM`, `wheelInertiaKgM2`; ütköződoboz félméretei, hasmagasság (m) |
| Felfüggesztés | rugóállandó (N/m) elöl/hátul, csillapítás (N·s/m) be- és kirugózásra, rugóút (m), teljes kirugózás hossza `L0` (m), rögzítési pont magassága (m), ütköző-merevség (N/m), stabilizátor-merevség (N/m) |
| Gumi | hivatkozás a `data/tires/<keverék>.json`-ra |
| Fék | **összes** legnagyobb fékezőnyomaték (N·m) és az első tengely részaránya (0–1); kézifék-nyomaték a hátsó tengelyen (N·m). Tengelyenkénti érték külön nincs: a kettő együtt túlhatározott lenne |
| Hajtáslánc | nyomatékgörbe (fordulat → N·m), alapjárat, leszabályozás, fel- és visszaváltási fordulatküszöb, előremeneti áttételek és hátramenet, végáttétel, hatásfok, motor-tehetetlenség (kg·m²), motorfék (N·m), váltási idő (s), hajtott tengely (első / hátsó / mindkettő, első részaránnyal), differenciálmű előfeszítése és zárása |
| Aero | `clAFrontM2`, `clARearM2`, `cdAM2`, DRS-változások (m²) |
| Kormány | legnagyobb kerékszög (rad), kormányáttétel (volánszög / kerékszög), kormánymű időállandója (s) |

A séma-validátor a tartományokon túl **származtatott ellenőrzéseket** is végez, tengelyenként:

- a rugóösszenyomás statikusan a rugóút **15–60%-a**, **és** a végsebesség-sáv felső szélén, a leszorítóerővel együtt legfeljebb **90%-a** (efölött már az ütköző viszi az autót). A teher ott a súly 1,67-szerese (GT3), 3,86-szorosa (formula), illetve 2,75-szöröse (hypercar), ezért a statikus érték a GT3-nál legfeljebb 54%, a formulánál 23%, a hypercarnál 33% lehet — a korábbi, egységes 30%-os alsó határt a formula ezért nem teljesíthette;
- sajátfrekvencia `√(k/m_teher)/2π` 2–7 Hz; csillapítási arány `c / (2·√(k·m_teher))` be- és kirugózásra külön 0,3–0,8;
- a statikus tengelyterhelés megfelel a `cgToFrontAxleM`-nek;
- a keréken leadott csúcsteljesítmény a 4.9 értékétől legfeljebb 3%-kal tér el; kiírja a legfelső fokozat leszabályozási sebességét;
- a gumigörbe csúcsa a normalizált csúszás 1,00 ± 0,02 pontján van (4.5).

Kimenete egy „beállítási lap", amely ezeket kiírja; hibás lap megállítja a CI-t.

### 4.3. A lépés sorrendje (1/120 s)

A W02 rögzített rendszersorrendjében (parancsok → versenybíró → AI → segédek → időjárás/felület → **gumi és járműfizika → ütközés** → kapuk, idő → **telemetria, hash**) a W06 a három kiemelt helyet adja:

```
autónként, index szerint (gumi és járműfizika):
1. parancsok → beavatkozók (kormányszög, gáz, fék, kuplung-engedély)
2. kerekenként felület-lekérdezés és sugárvetés → rugóerő, normálerő
3. gumi-kinematika → csúszási arány és csúszási szög, relaxáció
4. gumierők (kombinált csúszás, terhelésérzékenység, felület-szorzó)
5. hajtáslánc (motor, váltó, differenciálmű) → hajtónyomaték kerekenként
6. kerékdinamika (hajtó- és fékezőnyomaték, hosszerő visszahatása)
7. aerodinamikai erők
8. erők és nyomatékok összegzése → merev test integrálása
minden autó után, közösen (ütközés):
9. fal (autónként), majd autó–autó párok növekvő index szerint → impulzus és helyzetkorrekció
a lépés végén:
10. állapot, telemetria, események kiírása
```

A hajtáslánc azért előzi meg a kerékdinamikát, mert annak a bemenete; fordított sorrendnél a nyomaték egy lépést késne. Az 1–8. pont egy lépésen belül **rögzített számú, egyenlő allépésben** futhat (az első változat kettőben, 240 Hz-en); az allépésszám a modell állandója, az ADR-002 rögzíti, profil vagy terhelés nem módosíthatja. A lenti képletekben `dt` az allépés hossza.

A sorrend rögzített és teszt védi. A lépés nem hív megjelenítést, hangot, véletlent; az események (blokkolás, kipörgés, falérintés, autó-érintkezés, alváz-leérés, váltás) az eseménybuszra (W02) kerülnek, a részecskét és hangot más réteg kelti.

### 4.4. Felfüggesztés

Kerekenként egy sugár a rögzítési ponttól a jármű „fel" tengelye mentén lefelé. A talaj a W05 lekérdezéséből jön: `project` (kerekenként tárolt `hint`-tel), majd `surfaceAt` → magasság, normál, `surfaceId`, `wetness`, `waterDepthMm`; így a rázókő és a dőlés természetesen hat.

```
d      = (p_rögzítés − p_talaj)·n / (fel·n)      a sugár hossza a felület érintősíkjáig           [m]
x      = max(0, L0 + R − d)                      rugóösszenyomás; x = 0: a kerék a levegőben       [m]
ẋ      = (x − x_előző) / dt                                                                        [m/s]
F_rugó = k · x + c(ẋ) · ẋ                        c: be- (ẋ > 0), illetve kirugózási érték          [N]
F_stab = ± k_stab · (x_bal − x_jobb)             + a bal, − a jobb keréken: a jobban terhelt oldalt támasztja
F_ütk  = k_ütk · max(0, x − 0,9·rugóút)² / (0,1·rugóút)      a rugóúton túl is tovább nő
F_z    = max(0, F_rugó + F_stab + F_ütk)         a felület normálja mentén, az érintkezési pontban hat
```

`R` a kerék sugara: a sugár a talajig mér, ezért a hosszból le kell vonni. Az `x`-et felülről **nem** vágjuk: levágott összenyomásnál a legnagyobb támaszerő véges lenne, és a leszorítóerő a talajba nyomná a formulát. Visszahelyezés után `x_előző` a statikus érték, hogy ne keletkezzen csillapítóerő-tüske.

**Alváz-leérés:** az ütköződoboz nyolc sarka a felület ellen, `k_ütk` merevségű, csak nyomó erővel, a paraméterfájlban adott súrlódással (alapérték 0,4); eseményt ad (W13 szikra, W18 hang). Ez fogja meg a felborult autót is, ahol a kerekek sugárvetése nem talál talajt.

A súlyáthelyezés fékezéskor, gyorsításkor és kanyarban ebből adódik, külön képlet nélkül.

### 4.5. Gumimodell

**Kinematika** a kerék érintkezési pontjának sebességéből a kerék saját keretében (`v_x` előre, `v_y` jobbra pozitív), `v_min = 2 m/s`:

```
κ     = (ω · R − v_x) / max(|v_x|, v_min)      csúszási arány; hajtásnál pozitív, blokkolt keréknél −1
tan α = −v_y / max(|v_x|, v_min)               csúszási szög tangense; jobbra csúszó keréknél negatív
```

**Relaxáció** (a gumi nem azonnal épít fel erőt): elsőrendű késleltetés a megtett úttal arányosan, `σ_x` és `σ_y` relaxációs hosszal (0,2–0,6 m), a lépésre **pontosan megoldva**:

```
v_g    = max(√(v_x² + v_y²), ½·|ω·R|, v_min)                       gördülési-csúszási sebesség  [m/s]
κ'     ← κ'     + (κ − κ')         · (1 − e^(−v_g·dt/σ_x))
tan α' ← tan α' + (tan α − tan α') · (1 − e^(−v_g·dt/σ_y))
```

- Az egyszerű előrelépő alak (`+ v·dt/σ·(κ − κ')`) **tilos**: `v·dt/σ > 2` esetén elszáll, ami 1/120 s-nál és `σ = 0,2 m`-nél 173 km/h, `σ = 0,35 m`-nél 302 km/h — mindkettő a célsávokon belül van.
- A sebesség nem lehet csupán `|v_x|`: a keresztben csúszó autónál (`v_x ≈ 0`, `v_y` nagy) a relaxáció megállna, és a gumi **beragadna** az utolsó értékébe; induláskor (`v = 0`, pörgő kerék) az erő sosem épülne fel.
- Levegőben lévő kerék `κ'` és `tan α'` értéke 0-ra áll.

**Tiszta csúszás** — egyszerűsített „mágikus formula", normalizált csúszásra (`ρ = 1` a csúcs):

```
F0(ρ)  = D · sin(C · atan(B·ρ − E·(B·ρ − atan(B·ρ))))
E      = (B − tan(π/(2·C))) / (B − atan(B)),   1 < C < 2     ettől esik a csúcs pontosan ρ = 1-re, F0(1) = D
D      = μ(F_z) · F_z
μ(F_z) = μ0 · g_felület · clamp(1 − k_terh·(F_z − F_z0)/F_z0;  0,5;  1,25)      terhelésérzékenység
```

`E` nem szabad paraméter, hanem `B`-ből és `C`-ből számolt: tetszőleges hármasnál a csúcs máshová esne (pl. `B = 1,45`, `C = 1,52`, `E = 0` mellett `ρ = 1,16`-ra), és a megadott csúcs-csúszás hamis lenne. Ellenőrző érték: `B = 1,45`, `C = 1,52` → `E = −0,473`, `F0(5) = 0,79·D`. Az alsó korlát nélkül `μ` nagy terhelésen negatívba fordulna.

**Kombinált csúszás** hasonlósági módszerrel: `s_x = κ'/κ_csúcs`, `s_y = tan α'/tan α_csúcs`, `ρ = √(s_x² + s_y²)`; `F_x = G·s_x·(μ_x/μ)`, `F_y = G·s_y·(μ_y/μ)`, ahol `G = F0(ρ)/ρ`, és `ρ < 10⁻⁶` esetén `G = B·C·D` (a határérték; nélküle az egyenesen guruló kerék 0/0-t, azaz NaN-t adna). A fékezés és a kanyarodás így ugyanazon a tapadási tartalékon osztozik. Az elfogadott korlát **súrlódási ellipszis**: `(F_x/(μ_x·F_z))² + (F_y/(μ_y·F_z))² ≤ 1`.

**Felület:** `g_felület` a `surfaceId` **száraz** szorzója a `data/surfaces.json`-ból (W05). A `surfaceAt()` már ebben a sprintben is visszaadja a `wetness` (0…1) és a `waterDepthMm` mezőt: száraz felületen (0, 0), az `apex-test` nedves sávján (1; 1,0 mm); a W13 csak értéket ad, a szerkezet nem változik. Ez a sprint a két értéket továbbadja és naplózza, de a tapadásba nem számítja be: a víz hatása a 4.13 `muScale` szorzóján át érkezik (W13), így nem számít kétszer, száraz pályán pedig a szorzó pontosan 1.

**Kis sebesség:** az érintkezési pont `v_c = √(v_x² + v_y²)` sebessége alapján a gumierő és egy **tapadó–csúszó** elem keveredik: `F = w·F_gumi + (1 − w)·F_tapadó`, `w = smoothstep((v_c − 2)/2)` (2 m/s alatt csak a tapadó, 4 m/s fölött csak a gumiág).

```
u        = (v_x − ω·R,  v_y)                        csúszási sebesség                              [m/s]
q        ← q + u·dt                                 tapadó alakváltozás; w = 1-nél q = 0           [m]
F_tapadó = −(k_t·q + c_t·u);  ha |F_tapadó| > D:    F_tapadó ← D-re skálázva,  q ← −F_tapadó/k_t
m_ef     = ¼ / (1/m + r²/I_yaw)                     r: a legtávolabbi kerék és a tömegközéppont távolsága  [kg]
k_t      = 0,25 · m_ef/dt²,   c_t = 1,4·√(k_t·m_ef)
```

A **rugótag kötelező.** A csúszási sebességgel arányos erő önmagában csak mozgás közben tart: 8%-os lejtőn még az egy lépés alatt teljesen lefékező (`m/dt`) csillapítással is 6,5 mm/s-mal, azaz percenként 39 cm-rel kúszna az autó (a jelenlegi megvalósítás 1,4–1,9 m-rel, S-02), miközben a W06-G2 1 cm-t enged. Az alakváltozás viszont álló autónál is tartja az erőt. Az `m_ef`-ben az `r²/I_yaw` tag nélkül a forgási irány instabil. Az eredő erőre a súrlódási ellipszis korlátja ismét alkalmazandó.

**Hő és kopás:** ebben a sprintben a szorzójuk 1; kerekenként kiadott mennyiség a csúszási teljesítmény, `P_cs = |F_x·(ω·R − v_x)| + |F_y·v_y|` (W) — ez a W10 hőmodelljének bemenete.

**Visszatérítő nyomaték:** a gumimodell nem számol ilyet (dokumentált egyszerűsítés: a kerékszöget a kormánymű adja, a nyomaték a járműre elhanyagolható). A kormánynyomaték jelét a W07 becsüli a kiadott első oldalerőből és relaxált csúszási szögből.

A gumiparaméterek (`B`, `C`, `μ0`, `μ_x/μ`, `μ_y/μ`, `k_terh`, `F_z0`, `κ_csúcs`, `α_csúcs`, `σ_x`, `σ_y`; az `E` számított) keverékenként a `data/tires/` alatt, forrásmegjelöléssel és a görbék kirajzolt ellenőrző képével.

### 4.6. Kerék, fék, hajtáslánc

- **Kerék**, félig implicit lépéssel (`S = ∂F_x/∂ω ≥ 0`, a 4.5 két ágának súlyozott meredeksége):

```
I      = I_kerék + I_motor·i² / n_hajtott                       zárt kuplungnál, hajtott keréken (i: teljes áttétel)
S_gumi = (G/κ_csúcs) · R/max(|v_x|, v_min) · (1 − e^(−v_g·dt/σ_x))        S_tapadó = R·(k_t·dt + c_t)
ω₁     = ω + dt·(T_hajtó − R·F_x) / (I + dt·R·S)
ω₂     = előjel(ω₁) · max(0, |ω₁| − dt·(T_fék + T_gördülés) / (I + dt·R·S))
F_x    ← F_x + S·(ω₂ − ω)                                       ugyanez az erő hat a merev testre is
```

  A fék és a `T_gördülés = C_rr·F_z·R` súrlódó nyomaték: a kereket megállíthatja, de nem fordíthatja vissza, és álló autót nem indít el; csúszó tapadó elemnél `S_tapadó` az erővel együtt skálázódik, és a `q` hosszirányú része az `ω₂`-vel számolt csúszási sebességgel frissül. Explicit kerékléptetéssel a formula csúszási aránya 250 km/h fölött lépésenként 0,08–0,12-t ugrál (12.4).
- **Fék:** kerekenként `T_max,i` = összes nyomaték × a tengely részaránya / 2, szorozva a fékparanccsal; a kézifék csak a hátsó tengelyre hat, és a hátul hajtott autón a kuplungot nyitja. A blokkolás a gumimodellből következik, nem külön jelzőből; a „blokkolt" esemény feltétele `ω = 0` és `v_x > 3 m/s`.
- **Motor:** nyomaték a görbéből a pillanatnyi fordulaton, gázállás szerint; motorfék gázelvételkor; leszabályozás. Nyitott kuplungnál a fordulat szabadon pörög (`I_motor · dω_m/dt = T_motor`).
- **Váltó:** szekvenciális, váltási idővel (alatta a hajtónyomaték 0); hátramenet csak 2 m/s alatt kapcsolható (a W09 kiszabaduló tolatása használja); automata váltás a tesztpadon és segédként (`autoShift`), kézi a W07-ben. Fel- és visszaváltási küszöb között hiszterézis.
- **Differenciálmű:** nyitott, zárási nyomatékkal (`T_zár = előfeszítés + c·|Δω|`), amely a gyorsabb kerékről a lassabbra visz át, `min(T_zár, |Δω|·I/(2·dt))` korláttal — e nélkül az előfeszítés lépésenként előjelet váltana. A hajtott tengely az osztály szerint.
- **Indulás:** automata kuplung alacsony fordulaton (nincs lefulladás); a kipörgés a gumimodellből adódik.
- **Beavatkozó mezők** (a segédréteg írja, W07 4.5; semleges értékkel a művelet azonosság): `T_fék,i = min(1, fék + brakeAdd_i) · brakeScale_i · T_max,i`; a hajtónyomaték szorzója `driveScale`. **Rajtzár:** `driveScale = 0` mellett a kuplung nyitva, a gáz pörgeti a motort, a kerékre nem jut nyomaték (a versenybíró `driveEnabled` jelét a W07 képezi le erre).

### 4.7. Aerodinamika és kormánymű

```
F_leszorító,első/hátsó = ½ · ρ_lev · v_h² · ClA_első/hátsó   [N]  az adott tengely fölött, a jármű „le" irányában
F_légellenállás        = ½ · ρ_lev · v² · CdA                [N]  a sebességvektorral szemben
ρ_lev = 1,225 kg/m³;  v_h = max(0, előremeneti sebesség);  v = a sebességvektor nagysága
```

Keresztben vagy hátrafelé csúszó autónak nincs teljes leszorítóereje, ezért számít ott csak az előremeneti összetevő.

A DRS a hátsó `ClA`-t és a `CdA`-t csökkenti a megadott értékkel. A kormányparancs (−1…1) × legnagyobb kerékszög adja a kerékszöget, a kormánymű 30 ms időállandójú, elsőrendű késleltetésével (ez a mechanika, nem „szűrő"). A kormányáttétel a volánszöget adja (kerékszög × áttétel) a W07 kormányprofiljának és a W14 belső terének. **Sebességfüggő kormánykorlát a fizikában nincs** — az a W07 kapcsolható segédje.

### 4.8. Integrálás és ütközés

- Félimplicit Euler: előbb sebesség és szögsebesség az erőkből, aztán pozíció és orientáció az **új** sebességgel; a kvaternió minden lépésben normalizált.
- **Szögsebesség** a jármű saját keretében, a `ω × (I·ω)` pörgettyűtaggal, amelyet egy Newton-lépéses implicit alak old meg. Explicit alakban egy bukfencező autó (5; 5; 5 rad/s) forgási energiája 10 s alatt háromszorosára nő, (10; 5; 10) rad/s-nál végtelenbe szalad; az implicit alaké a próbában egyetlen lépésben sem nőtt (12.4).
- **Fal:** a jármű ütközési alakja — négy sarokpont (0,08 m sugár) és három, a hossztengelyen elhelyezett, félszélesség sugarú kör — söpörve a fal-polilinek ellen (`sweepWalls`, W05). A körök nélkül a pontok közé eső falvég a jármű oldalába hatolna. Előszűrés: ha a `boundsAt` szerinti határ távolabb van a doboz körülírt sugaránál plusz a lépésben megtett útnál, a söprés elmarad (falközelben a hét söprés 7 · 1 µs, W05 4.11). Érintkezéskor impulzus az érintkezési pontban, visszapattanási és súrlódási tényezővel a fal típusa szerint (`boundaries`, W05), a behatolással megegyező helyzetkorrekcióval. A súrlódó impulzus legfeljebb akkora, amekkora az érintőirányú sebességet nullázza — ettől nem nő az energia. Nagy sebességnél a söprés miatt nincs átjutás (350 km/h-nál 0,81 m/lépés).
- **Autó–autó:** forgatott dobozok szétválasztó tengely tesztje; az impulzus az átfedő sarok (él–él esetben az átfedő szakasz közepe) pontjában hat, **nem** a két középpont felezőpontjában, forgási válasszal; a szétválasztás tömegarányos, lépésenként az átfedés 80%-a. A párok sorrendje rögzített (kisebb index elöl), az előszűrés távolság szerinti.
- Az ütközés eseményt ad (tick, jármű, másik fél, hely a jármű saját keretében, normál, impulzus N·s) a sérülésmodellnek (W10), a hangnak (W18) és a részecskéknek (W13); járművenként és lépésenként legfeljebb egy, a legnagyobb impulzusú.

### 4.9. Járműosztályok célsávjai

A paraméterek fizikai tartományban maradnak; a célsávok a manőver-tesztpad elfogadási feltételei. Az első négy sor **bemenő paraméter** (a beállítási lap igazolja: tömeg pontosan, a többi ± 3%), a többi mért célsáv.

| Mennyiség | GT3 | Formula | Hypercar |
|---|---|---|---|
| Tömeg vezetővel (kg) | 1300 | 780 | 1050 |
| Teljesítmény a keréken (kW) | 370 | 520 | 470 |
| Leszorító felület `ClA` (m²) | 2,0 | 4,0 | 3,2 |
| Légellenállás `CdA` (m²) | 0,95 | 1,10 | 0,90 |
| 0–100 km/h (s) | 3,2–3,8 | 2,4–2,9 | 2,7–3,2 |
| 0–200 km/h (s) | 9,5–11,5 | 4,8–5,8 | 7,0–8,5 |
| Végsebesség (km/h) | 280–300 | 320–340 | 330–345 |
| Fékút 200 → 0 km/h (m) | 90–115 | 55–75 | 75–95 |
| Fékút 100 → 0 km/h (m) | 25–32 | 17–22 | 20–26 |
| Tartós oldalgyorsulás, 150 m sugár (g) | 1,5–2,0 | 3,0–4,0 | 2,2–2,9 |
| Kormányválasz: yaw-ráta 63%-a 120 km/h-nál (ms) | 80–180 | 50–120 | 70–150 |

A GT3 oszlop a QG-HAND-01…03 kapuk forrása; a küszöbök levezetése a 12.2 függelékben.

**Összeférhetőség** (`P = ½·ρ_lev·CdA·v³ + C_rr·F_z·v`, `C_rr = 0,012`): a hypercar teljesítménykorlátja 334 km/h, a sávban van. A formula 520 kW-tal és 1,30 m²-rel csak 307 km/h-t érne el, a 320–340-es sáv alatt; 1,10 m²-rel 324-et — ezért 1,10 az érték. A GT3 teljesítménykorlátja 303 km/h, a sáv fölött, ezért a végsebességét a legfelső fokozat leszabályozása adja: ennek sebessége 285–298 km/h legyen (beállítási lap). A formula 100 → 0 fékútja legalább 1,6-es, a 150 m-es körön mért oldalgyorsulása viszont csak 1,24–1,39-es hasznosított tapadással esik a sávba; ezt a terhelésérzékenység hozza össze (a kerékterhelés a körön a statikusnak kb. 2,4–2,9-szerese), nem sebességfüggő szorzó.

### 4.10. Manőver-tesztpad

`tests/sim/maneuvers` — fej nélkül, parancs-szkriptekkel. Minden manőver mindhárom osztályra lefut, telemetriát (CSV) és összesítőt (JSON) ír.

**Két felület:**

- **`pad-flat`** — a tesztkód szintetikus próbafelülete, a `TrackQuery` felület megvalósítása: végtelen aszfaltsík, beállítható hossz- és keresztdőléssel és egyenes fallal; csökkentett tapadás a 4.13 `muScale` értékével kérhető. Kell, mert a W05 mérőpályáján nem fér el minden manőver: a végsebesség 99%-ának eléréséhez 1,5–2,6 km kell (mért), az egyenes 1 km; az M-STEP 1 g mellett 1,2 s alatt 7 m-t tér ki, azaz lefut a 12 m széles pályáról; a zárt nyomvonalban az 50 és 150 m-es kör csak félívként fér el (W05 4.9).
- **A W05 pályái:** `apex-test` (rázókő-sáv, szlalom-jelölések) és `apex-oval` (falak, 9°-os dőlés, mezőny).

| Jel | Felület | Manőver | Mért érték és elfogadás |
|---|---|---|---|
| M-REST | `pad-flat` | 60 s, 2 s beállás után, három esetben: sík, parancs nélkül; 8% lejtő, fék; 9° keresztdőlés, fék | elmozdulás < 1 cm, legnagyobb sebesség < 0,01 m/s mindhárom esetben |
| M-ACC | `pad-flat` | padlógáz állóhelyzetből automata váltással | 0–100, 0–200 idő a 4.9 sávjában |
| M-TOP | `pad-flat` | padlógáz 90 s-ig | végsebesség a 4.9 sávjában; az utolsó 5 s változása ≤ 0,5 km/h |
| M-BRK-200 / M-BRK-100 | `pad-flat` | fékezés egyenesben, a tesztvezető modulált fékparancsával (cél: `κ_csúcs`), blokkolásgátló nélkül | fékút a parancs lépésétől a megállásig (< 0,1 m/s) a 4.9 sávjában; blokkolt kerék összesen ≤ 0,15 s |
| M-BRK-LOCK | `pad-flat` | ugyanez 200 km/h-ról, azonnali teljes fékkel | blokkolás > 0,5 s, a fékút hosszabb a moduláltnál |
| M-STEP | `pad-flat` | egy lépés alatt beálló analóg kormányparancs 120 km/h-nál, akkora kerékszöggel, amely a tartós oldalgyorsulás 60%-át adja (osztályonként kimérve), 3 s-ig, sebességtartó gázzal | yaw-ráta 63% és 90% ideje, túllövés ≤ 15%, beállási idő (± 5%) |
| M-STEP-MAX | `pad-flat` | az M-STEP 0,001 rad-onként növelt kerékszöggel | a legnagyobb kerékszög, amelynél a 4.9 kormányválasz-sávja és a 15%-os túllövés még teljesül; kiadott adat a W07-nek (lásd lent) |
| M-SKID | `pad-flat` | állandó sugarú kör (50 m, 150 m), 0,5 m/s-onként növelt sebességgel | legnagyobb tartós oldalgyorsulás (sugárhiba ≤ 1 m, 2 s átlag; 150 m-en a 4.9 sávja), kormányzási gradiens |
| M-SLALOM | `apex-test` | tíz bója egy vonalban, 30 m-enként | legnagyobb sebesség, amelynél a doboz egyetlen bójához sem ér: GT3 ≥ 80, hypercar ≥ 85, formula ≥ 95 km/h |
| M-LIFT | `pad-flat` | 100 m-es körön, a tartós oldalgyorsulás 80%-án teljes gázelvétel állandó kormánnyal 1 s-ig, majd kormány középre | yaw-ráta túllövése ≤ 25% az elvétel előttihez, úszási szög ≤ 8°; a kormány középre állítása után 1,0 s-on belül úszási szög < 2° és yaw-ráta < 3°/s |
| M-KERB | `apex-test` | két kerékkel a rázókő-sávon 100 km/h-val | függőleges gyorsulás ≤ 35 m/s²; mind a négy kerék egyszerre legfeljebb 0,10 s-ig van levegőben; dőlés és bólintás ≤ 6° |
| M-WALL | `pad-flat` fallal | 100 km/h, 20°; 350 km/h, 45° (kezdeti állapotként beállított sebesség) | a doboz egyetlen pontja sem kerül 2 cm-nél mélyebbre; a mozgási energia (haladó + forgó) az ütközés-fázis előtt és után mérve egyetlen lépésben sem nő; a sebességvektor és a fal szöge az ütközés után ≤ a bemenő szög |
| M-FPS | `apex-oval` | 7200 lépéses (60 s) parancsnapló gázzal, fékkel, kormányzással, 30/60/144 FPS-nek megfelelő és szabálytalan képkockaidőkkel | tickenkénti állapot-hash egyezés |
| M-FUZZ | `apex-oval`, zárt fallal | 10⁶ lépés seedelt véletlen parancsokkal, 0,05–3 s tartási idővel; 5 s-nál hosszabb állás után seedelt visszahelyezés 0–végsebesség közötti indulással | 0 nem véges érték; az autó a falakon belül marad; a sebesség ≤ a végsebesség-sáv felső széle × 1,1. **Lefedettség:** a lépések ≥ 10%-a 150 km/h fölött és ≥ 200 falérintés — ezek nélkül a futás érvénytelen |
| SC-FIELD-20 | `apex-oval` | 20 autó egymás mögött 60 s-ig tesztvezetővel, a mezőnyben legalább egy előidézett érintkezéssel | hash-egyezés három futásban egy folyamatban és három külön folyamatban |

A szlalom alsó határa a szinuszos nyomvonal elméleti sebességének (`v = 30 m/π · √(a_y/1,3 m)`; `a_y` = 1,45 / 1,65 / 2,2 g) kb. 70%-a. A körpályás és szlalom-manőverhez egy egyszerű tesztvezető (útvonal-követő szabályozó) tartozik; ez tesztkód, nem a W09 AI-ja. A tesztpad ugyanezzel a vezetővel méri ki a W09 4.3 teljesítmény-burkát is (gyorsulás, lassulás, oldalgyorsulás a sebesség függvényében).

**Miért kell az M-STEP-MAX:** a QG-HAND-01 teljes kapuja (teljes karkitérésű, lépcsős analóg parancs, W07) csak akkor teljesíthető, ha a teljes kitéréshez 120 km/h-nál korlátozott kerékszög tartozik. Az első változat GT3-ján a teljes kerékszög (0,55 rad) 42 ms-os felfutást és 74% túllövést ad; a sáv 0,048 rad-ig (2,75°) teljesül, a formulánál 0,091, a hypercarnál 0,061 rad-ig. A mag ezt a korlátot nem tartalmazhatja (W06-G6): a W07 sebességfüggő kormánytartománya (W07 4.5) tartja be, és a kimért érték annak az ellenőrző adata.

### 4.11. Hibakereső rétegek

A W03 overlayén: kerekenkénti erővektorok (hossz, oldal, normál), csúszási szög és arány, rugóösszenyomás, tömegközéppont, sebességvektor, érintkezési felület típusa; a telemetria-csatornák listája a W02 nyilvántartásában.

### 4.12. Költségvetés

| Elem | D-REF | M-REF |
|---|---|---|
| Egy autó egy lépése, ütközéssel (az `apex-oval` 20 autós futásának átlaga) | ≤ 40 µs | ≤ 120 µs |
| ebből pálya-lekérdezés (4 × `project` + `surfaceAt`, W05 4.11), allépésenként | ≤ 10 µs | — |
| ebből falsöprés, falközelben, lépésenként egyszer | ≤ 7 µs | — |
| 20 autó, 120 Hz | ≤ 96 ms / másodperc (egy mag ~10%-a) | ≤ 288 ms / másodperc |
| Allokáció a lépésben | 0 | 0 |

A teljes szimulációs lépés kerete 20 autóval ≤ 1,3 ms (D-REF): 20 × (40 µs fizika + 15 µs AI) + ≤ 0,2 ms közös munka. A W06 a saját 0,8 ms-áért felel. Két allépéssel falközelben a lekérdezésekre 2 · 10 + 7 = 27 µs jut, a jármű saját számítására 13 µs marad (az első változat sík földön, két allépéssel 7,7 µs-ot mért, nem D-REF gépen).

### 4.13. Csatlakozási pontok a későbbi sprinteknek

A W07, a W10 és a W13 a `sim/vehicle` és a `sim/tire` kódját **nem módosíthatja**, ezért minden, amire szükségük van, itt készül el, semleges alapértékkel:

| Irány | Mi | Ki használja |
|---|---|---|
| be, `VehicleCommand` | `driveScale` (0: rajtzár); kerekenkénti `brakeScale` (0…1 szorzó) és `brakeAdd` (0…1 többlet-fékparancs); `autoShift` (tesztpad; futamban ki) | W07 (blokkolásgátló, stabilitás, automata váltó), rajta át a W09 (rajt) |
| be, `VehicleModifiers` | kerekenként: tapadás-, fékezőnyomaték-szorzó, összetartás-eltérés, többlet-hajtónyomaték, többlet-ellenállás; jármű: motorerő-, `ClA`- és `CdA`-szorzó, üzemanyag-tömeg és helye | W10 (hő, kopás, fakulás, sérülés, üzemanyag, ERS), W13 (víz tapadása, tócsa-ellenállás) |
| ki, állapot | hosszsebesség, yaw-ráta, úszási szög, hossz- és oldalgyorsulás (a 4.1 előjeleivel); kerekenként fordulat, relaxált csúszás, erők, csúszási teljesítmény, vízmélység; motorfordulat és -terhelés, fokozat | W07, W10, W13, W17, W18 |
| ki, esemény | blokkolás, kipörgés, falérintés, autó-érintkezés, alváz-leérés, váltás (hely, normál, impulzus) | W10, W13, W18 |
| ki, adat | M-STEP-MAX kerékszöge, teljesítmény-burok | W07, W09 |

**Semlegességi szabály:** semleges állapotban minden szorzó pontosan 1, minden többlet pontosan 0 (a `VehicleCommand` és a `VehicleModifiers` mezőire egyaránt), és a lépés eredménye **bitre azonos** a módosítók nélkül számolttal. Erre épül a W10 és a W13 SC-NEUTRAL próbája.

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. A fizikai mag nem tartalmaz segédet, bemeneti szűrőt, megjelenítést, véletlent. Paramétert csak fizikai tartományon belül hangolj, és minden változtatást indokolj a beállítási lapon. Legacy képletet ne vegyél át. A `main` ágon lévő első változat kiindulás: ahol eltér a 4. fejezettől, a specifikáció az irányadó (2.2).

**T-W06-01 — Paraméter-séma, validátor, három osztály**
Cél: 4.2, 4.9 és a 4.13 típusai. Lépések: séma; származtatott ellenőrzések; három osztályfájl (`gt3`, `formula`, `hypercar`) és a gumifájlok forrásmegjelöléssel; beállítási lap generálása; a 4.9 összeférhetőségi számítása tesztként. Elfogadás: a három fájl átmegy; hibás minták (negatív tömeg, 15 Hz sajátfrekvencia, 0,05 csillapítási arány, a végsebességen 90% fölötti rugóút, 1,30 m²-es formula-`CdA`, kézzel megadott `E`) a várt üzenettel buknak.

**T-W06-02 — Merev test, integrátor, állapot-hash**
Cél: 4.1 és 4.8 integrálása. Lépések: állapot-szerkezet; félimplicit lépés; implicit pörgettyűtag; kvaternió-normalizálás; tömegközéppont → forgáspont átszámítás a pillanatképhez; hash a W02 eszközével. Elfogadás: a 7. fejezet integrátor-esetei (a félimplicit Euler helyzethibája elsőrendű, ezért 1 s-os esésnél 0,83% — a tűrés ezt ismeri); az előjel-tesztek; az energia- és impulzus-esetek.

**T-W06-03 — Felfüggesztés**
Cél: 4.4. Lépések: sugárvetés a `project` + `surfaceAt` párosra; rugó, csillapító, ütköző, stabilizátor; statikus egyensúly; alváz-leérés. Elfogadás: M-REST síkon; ejtési teszt 0,2 m-ről (`x` ≤ 1,15 · rugóút, 2 s múlva ± 1 mm-en belül a statikus helyzetben); a lecsengés félperiódusonkénti amplitúdóaránya a csillapítási arányból számolthoz ± 20%; súlyáthelyezés állandó lassulásnál `m·a·h/L`-hez 3%-on belül; tetejére fordított autó a talajon marad és eseményt ad.

**T-W06-04 — Gumimodell**
Cél: 4.5. Lépések: tiszta és kombinált csúszás számított `E`-vel; terhelésérzékenység; pontos relaxáció; tapadó–csúszó ág alakváltozással; felület-szorzó; csúszási teljesítmény. Tiltás: előrelépő (explicit) relaxáció; tisztán sebességarányos tapadó erő. Elfogadás: egységtesztek a görbék alakjára (csúcs helye és értéke, telítés, szimmetria, `ρ = 0`), a súrlódási ellipszisre, a relaxáció lépésválaszára 10 és 95 m/s-nál; M-REST lejtőn és keresztdőlésen; a görbék ellenőrző képe a bizonyítékok között.

**T-W06-05 — Kerék és fék**
Cél: 4.6 kerék- és fékrésze. Lépések: félig implicit kerékdinamika előjelváltás-védelemmel; fékegyensúly; kézifék; kerekenkénti `brakeScale` és `brakeAdd`; blokkolás-esemény. Elfogadás: M-BRK fékút a célsávban blokkolásgátló nélkül, modulált fékparanccsal; M-BRK-LOCK; állandó részfékezésnél a formula csúszási aránya 60–92 m/s között, 0,2 s beállás után lépésenként 0,005-nél kevesebbet változik.

**T-W06-06 — Hajtáslánc**
Cél: 4.6 többi része. Lépések: nyomatékgörbe; leszabályozás; váltás idővel, hátramenet; differenciálmű; automata kuplung; `driveScale`. Elfogadás: M-ACC és M-TOP a célsávban; váltás után 0,5 s-on belül nincs ellentétes irányú váltás; `driveScale = 0` és padlógáz mellett 5 s alatt a kerék nem mozdul, a fordulat eléri a leszabályozást; hátramenetben 8%-os emelkedőn elindul.

**T-W06-07 — Aerodinamika és kormánymű**
Cél: 4.7. Lépések: erők tengelyenként; DRS; kormánymű-késleltetés. Elfogadás: a leszorítóerő 200 km/h-nál az analitikus érték (GT3 3781 N, formula 7562 N, hypercar 6049 N) 1%-án belül; tisztán keresztirányú mozgásnál 0; M-SKID a célsávban; DRS-sel a formula végsebessége nő, a 150 m-es körön mért oldalgyorsulása csökken.

**T-W06-08 — Ütközések**
Cél: 4.8 ütközései. Lépések: fal söpréssel és előszűréssel; autó–autó tényleges érintkezési ponttal; impulzus és korrekció; események; külön ütközés-fázis az összes autó lépése után. Elfogadás: M-WALL mindkét esete; falvég a jármű oldalának bármely pontjával szemben 0 behatolás > 2 cm; két autó frontális, oldalsó és fél szélességgel eltolt ütközése: az összenergia nem nő, az összimpulzus 10⁻⁹ relatív hibán belül megmarad, az eltolt ütközés mindkét autót azonos irányba forgatja.

**T-W06-09 — Manőver-tesztpad és telemetria**
Cél: 4.10. Lépések: `pad-flat`; parancs-szkriptek; tesztvezető; csatornák; összesítők; célsáv-ellenőrzés osztályonként; M-FUZZ lefedettség-mérése; SC-FIELD-20; a sprint kapuinak lépéssora és küszöbe a `tools/gates.json`-ban (W01 4.8; a W06-G4 hardveres, `D-REF` profillal), kapunkénti `result.json`. Elfogadás: `npm run test:sim -- maneuvers` a 4.10 minden sorát mindhárom osztályra futtatja, és minden sorhoz mért értéket, határt és ítéletet ír; a szándékosan elrontott gumifájl (`μ0` −20%) az M-SKID-et mindhárom osztálynál buktatja.

**T-W06-10 — Hangolás a célsávokra**
Cél: W06-G1. Lépések: manőverenként haladva, fizikai tartományú paraméterekkel; minden változtatás a beállítási lapra indoklással; a kormányválasz és az alul-/túlkormányzási egyensúly osztályonként. Tiltás: a célsávot képlet-trükkel elérni (pl. sebességfüggő tapadás-szorzó). Elfogadás: a 4.9 táblázat minden cellája a sávban, a 4.10 M-SLALOM, M-LIFT és M-KERB feltétele mindhárom osztályra teljesül; az M-STEP-MAX értéke rögzítve.

**T-W06-11 — Teljesítmény, allokáció, hibakereső rétegek**
Cél: 4.11 és 4.12. Lépések: mikro-mérés; allokáció-teszt; overlay-rétegek. Elfogadás: W06-G4 (a D-REF mérést a tulaj futtatja); az `apex-test` pályán a 4.11 mind a hat rétege ki- és bekapcsolható, a kirajzolt erővektor hossza a telemetria értékével 1%-on belül egyezik.

## 6. Kódminőségi elvárások

- A részegységek (felfüggesztés, gumi, hajtáslánc, aero, ütközés) külön modulok, tiszta bemenettel és kimenettel; mindegyik önállóan, a többi nélkül tesztelhető.
- A képletek mellett megjegyzésben áll a mértékegység és a forrás; nincs névtelen állandó.
- A lépésben nincs elágazás „segéd be/ki" jelleggel, nincs sebességfüggő hangoló szorzó, nincs képkocka-idő. A `sim/vehicle` és a `sim/tire` nem importál a `sim/input`, `sim/assist`, `sim/ai`, `sim/race` könyvtárból.
- Az állapot lapos, előre lefoglalt; a lépés nem hoz létre objektumot.
- A paraméterek adatok; kódban nincs autó- vagy osztály-specifikus feltétel; hiányzó mező sémahiba, nem elfedett alapérték.
- Osztás előtt minden nevezőnek bizonyított alsó korlátja van (`v_min`, `ρ` határértéke, tehetetlenségek > 0).
- Lefedettség a `sim/vehicle` és `sim/tire` alatt ≥ 85% sor, ≥ 75% ág.

## 7. Tesztterv

**1. Statikus:** típus, lint, paraméter-sémák; a `sim/vehicle` nem importál megjelenítést.

**2. Egységtesztek**
- Előjelek: pozitív kormányparancs jobbra fordít és pozitív yaw-rátát ad; a bal rugó többlet-összenyomása a bal keréken növeli az `F_z`-t; blokkolt keréknél előre haladva `F_x < 0`, tolatva `F_x > 0`; jobbra csúszó keréken `F_y < 0`.
- Pillanatkép: nyugalomban a forgáspont a talajszinten ± 1 mm, a tengelytáv közepén.
- Integrátor: szabadesés 1 s: sebesség 10⁻⁹ relatív hibával, helyzethiba `½·g·t·dt` (0,83%) ± 1%; a lépésköz felezése a hibát felezi; állandó nyomaték ugyanígy; nyomatékmentes bukfenc (5; 5; 5 rad/s, 10 s): a forgási energia egyetlen lépésben sem nő; `|q| = 1 ± 10⁻¹²`.
- Felfüggesztés: statikus összenyomás = súly/rugóállandó ± 1%; ejtés és lecsengés (T-W06-03); a legnagyobb leszorítóerővel terhelt formula nem süllyed az ütközőre (`x ≤ 0,9 · rugóút`).
- Gumi: nulla csúszásnál nulla erő, véges érték; a csúcs a megadott csúszásnál ± 2%; a terhelés duplázása 2-nél kisebb arányban növeli az erőt; kombinált csúszásnál az ellipszis-egyenlőtlenség 10⁵ véletlen pontban; relaxáció időállandója = `σ/v`, 95 m/s-nál és `σ = 0,2 m`-nél túllövés nélkül; 1–5 m/s között 0,01 m/s-onként léptetve az erő lépésenként a csúcserő 2%-ánál kevesebbet változik; keresztben, `v_x = 0` mellett csúszó keréken az erő 0,1 s-on belül a csúszással szembe fordul.
- Kerék: fékezésnél nincs előjelváltás; álló autót a gördülési ellenállás nem indít el; hajtásnál a szöggyorsulás a nyomatékból; a kerék és a test ugyanazt a hosszerőt kapja (impulzusmérleg 10⁻⁹).
- Hajtáslánc: a keréknyomaték = motornyomaték × áttétel × hatásfok; leszabályozás; váltás közben nulla nyomaték; zárt differenciálmű egy lépésben nem fordítja meg a fordulatkülönbség előjelét; `driveScale = 0` mellett nulla keréknyomaték.
- Aero: négyzetes sebességfüggés; DRS-változás; hátramenetben és keresztben nulla leszorítóerő.
- Ütközés: rugalmatlan fal-ütközés után a normális sebességkomponens a visszapattanási tényező szerinti; söprés 350 km/h-nál; falvég a jármű oldalánál; autó–autó impulzusmérleg és forgásirány.
- Csatlakozási pontok: semleges beavatkozó mezőkkel és semleges `VehicleModifiers`-szel bitre azonos; kerekenként egy-egy módosító csak a saját kerekére hat; `brakeScale = 0` mellett a kerék nem fékez.
- Validátor: a hibás paraméter-minták (T-W06-01).

**3. Determinisztikus szcenáriók:** a 4.10 manőverei mindhárom osztályra; M-FPS (7200 lépés); M-FUZZ (10⁶ lépés, osztályonként külön seed); SC-FIELD-20 az oválon 60 másodpercig — hash-egyezés három futásban egy folyamatban és három külön folyamatban.

**4. Integráció:** a jármű az állapotgépen át (W02) az `apex-test` pályára (W05) kerül, parancsnaplóból vezetve; a pillanatkép megjelenik (W03), a doboz alja a pálya fölött hasmagasságnyira van (± 1 cm).

**5. Böngészős füstteszt:** egy autó parancsnaplóból kört megy az `apex-oval` pályán; konzolhiba nincs, a kör minden kapuja a helyes sorrendben és irányban átlépve (`gatesCrossed`, W05).

**6. Képernyős teszt:** a hat hibakereső rétegről egy-egy kép az `apex-test` pályán; körbejárás az autót követő egyszerű kamerával a fekete-kép detektorral és a nem véges képpontok számlálójával (QG-STAB-02, QG-STAB-04 újrafuttatása).

**7. Kézi próba:** ebben a sprintben nincs érdemi vezetési próba — a bemeneti réteg a W07-ben készül. A tulaj a manőver-jelentést és a telemetria-görbéket nézi át, és a D-REF gépen lefuttatja a W06-G4 mérését.

## 8. QA-kapuk

**Belépési kapuk:** W02 és W05 kilépési kapui (a W05 legacy-jelöltjei nem kellenek; az `apex-test` és az `apex-oval` igen).

**Kilépési kapuk** (parancs: `npm run gate -- <kapu> --sprint W06`, osztályra szűkítve `--car gt3`; az útvonalak a `game/` alatt értendők):

| Kapu | Mérőszám | Küszöb | Mérés | Bizonyíték |
|---|---|---|---|---|
| QG-SIM-01 | állapot-hash járművekkel | bitre azonos 7200 lépésen át M-FPS-ben (30/60/144 FPS, szabálytalan) és az SC-FIELD-20 hat futásában | `npm run gate -- QG-SIM-01 --sprint W06` | `evidence/W06/QG-SIM-01/` |
| QG-HAND-01 (fizikai szint) | M-STEP, GT3 | 63% 80–180 ms alatt, túllövés ≤ 15% | `npm run gate -- QG-HAND-01 --sprint W06 --car gt3` | `evidence/W06/QG-HAND-01/` |
| QG-HAND-02 | M-BRK, GT3 | 200 → 0: 90–115 m; 100 → 0: 25–32 m | `npm run gate -- QG-HAND-02 --sprint W06 --car gt3` | `evidence/W06/QG-HAND-02/` |
| QG-HAND-03 | M-SKID 150 m, GT3 | 1,5–2,0 g | `npm run gate -- QG-HAND-03 --sprint W06 --car gt3` | `evidence/W06/QG-HAND-03/` |
| QG-CODE-02 | lefedettség a `sim/vehicle` és `sim/tire` alatt | ≥ 85% sor, ≥ 75% ág | `npm test` | `evidence/W06/QG-CODE-02/` |
| QG-REG-01 | a 9. fejezet tételes listája | minden korábban PASS kapu újra PASS | `npm run gate -- all` | `evidence/W06/QG-REG-01/` |
| W06-G1 | osztályonkénti célsávok | a 4.9 táblázat minden cellája a sávban, és a 4.10 M-SLALOM, M-LIFT, M-KERB, M-BRK-LOCK feltétele mindhárom osztályra teljesül | `npm run gate -- W06-G1 --sprint W06` | `evidence/W06/W06-G1/` + beállítási lapok |
| W06-G2 | nyugalmi stabilitás | M-REST mindhárom esete, minden osztály: elmozdulás < 1 cm, sebesség < 0,01 m/s | `npm run gate -- W06-G2 --sprint W06` | `evidence/W06/W06-G2/` |
| W06-G3 | numerikus robusztusság | M-FUZZ: 0 nem véges érték, a lefedettségi feltételek teljesülnek | `npm run gate -- W06-G3 --sprint W06` | `evidence/W06/W06-G3/` |
| W06-G4 | lépésköltség és allokáció | ≤ 40 µs autónként (D-REF, az SC-FIELD-20 átlaga), 0 allokáció | `npm run gate -- W06-G4 --sprint W06 --profile D-REF` | `evidence/W06/W06-G4/` |
| W06-G5 | ütközés-épség | M-WALL és az autó–autó esetek: behatolás ≤ 2 cm, az energia nem nő | `npm run gate -- W06-G5 --sprint W06` | `evidence/W06/W06-G5/` |
| W06-G6 | nincs segéd a magban | a `sim/vehicle` és `sim/tire` alatt 0 tiltott import (6. fejezet) és 0 bemenet- vagy segédfüggő ág; semleges módosítókkal bitre azonos lépés | `npm run lint` + `npm run gate -- W06-G6 --sprint W06` + kódreview-lista | `evidence/W06/W06-G6/` |

- A fizikai szintű QG-HAND-01 szkriptelt, lépcsős analóg paranccsal mér; a teljes kapu (teljes karkitérés a kontroller-profilon át) a W07-ben zárul, billentyűre ott külön sáv (W07-G1) érvényes.
- A W06-G4 időmérése CI-ben nem adhat PASS-t: a tulaj D-REF méréséig **NOT RUN**, és a sprint HOLD. Az allokáció-rész CI-ben is mérhető.

## 9. Nulla-regresszió ellenőrzőlista

Minden korábban PASS kapu újrafut az `npm run gate -- all` hívással (kivétel nincs; ami HOLD vagy NOT RUN volt, az marad az, nem PASS). A tételes lista:

- [ ] W01: QG-CODE-01, QG-BUILD-01, QG-STAB-01, W01-G1…G5.
- [ ] W02: QG-SIM-01 (SC-DET-01…03), QG-SIM-02, QG-CODE-02, QG-CODE-03, W02-G1…G4.
- [ ] W03: QG-STAB-01, QG-STAB-02, QG-STAB-04, QG-PERF-01, W03-G1…G6.
- [ ] W04: QG-LOAD-02 (asset-rész), QG-LEGAL-01, QG-MEM-02, W04-G1…G5.
- [ ] W05: QG-CODE-02, QG-RACE-01 (infrastruktúra), QG-STAB-02, W05-G1…G6.
- [ ] Az SC-DET-01 hash-naplója változatlan (a próbarendszer nem módosult).
- [ ] A szellem-pont köridő-hash-e és a sütött mintasor hash-e mindkét kontrollpályán változatlan (a pályarendszer nem módosult).
- [ ] A `data/surfaces.json` és a `sim/track` változatlan; ha a W06-nak új mező kellene, az W05-javítás, külön PR-ban.
- [ ] Új arany-referenciák: manőverenként és osztályonként a telemetria-összesítő (tűréssel) és az M-FPS hash. A paraméterfájl vagy a modell bármely változása **viselkedésváltozás**: külön PR, előtte/utána manőver-jelentéssel.
- [ ] A `selftest:gates` bővült: `Math.random` a `sim/vehicle` alatt; megjelenítési import a gumimodellben; `sim/assist` import a járműmodellben; elrontott gumifájl (`μ0` −20%).
- [ ] A legacy tiltott útvonalai érintetlenek: 0 változás a `699b8be` alapvonalhoz képest (`legacy-untouched` CI-feladat).

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| A kis sebességű gumiág instabil vagy kúszik | remegő, illetve lejtőn elcsúszó autó a rajtrácson | tapadó alakváltozás a tömegből és a perdületből számolt merevséggel (4.5); M-REST három esete |
| A gumi- vagy kerékléptetés nagy sebességen elszáll | NaN vagy ugráló csúszás 250 km/h fölött | pontos relaxáció, félig implicit kerék (4.5, 4.6); egységteszt 95 m/s-nál; M-FUZZ lefedettség 150 km/h fölött |
| A merev felfüggesztés 120 Hz-en instabil | elszálló autó rázókövön | származtatott ellenőrzés a sajátfrekvenciára; a teljes lépés 2 allépésben, rögzített állandóként (ADR-002) |
| A célsávok csak irreális paraméterekkel érhetők el | hamis modell | a paraméter-tartomány a sémában rögzített; ha a sáv így nem teljesül, a sáv felülvizsgálata indoklással, nem a fizika megkerülése |
| Az ütközés-válasz „ragadós" vagy túl rugalmas | rossz érzet versenyben | faltípusonkénti tényezők; a W09 mezőny-tesztje visszajelez |
| Lépésköltség mobilon | QG-PERF-01 bukás | a távoli AI-autóknak adott egyszerűsített gumimodell **nem** megengedett (azonos fizika); ehelyett a W19 mérlegeli a szimuláció workerbe helyezését |
| A W07 teljes karkitérésű próbája túllő | QG-HAND-01 a W07-ben nem zárható | az M-STEP-MAX kerékszöge adatként átadva; a korlát a W07 kormánysegédjében van, nem a magban |
| Külső fizikai motor csábítása | determinizmus és méret | ADR-002: saját modell az alapértelmezés; külső motor csak akkor, ha W06-G1…G5 saját megoldással nem teljesíthető |

**Visszaállás:** a járműmodell új modul; a W01–W05 kapui nem függnek tőle.

1. **Hibás hangolás:** `git restore --source=<utolsó PASS commit> -- game/data/cars game/data/tires`, majd `npm run test:sim -- maneuvers`; az arany manőver-jelentéssel való egyezés igazolja a visszaállást.
2. **Hibás modell:** a beolvasztó commit `git revert`-tel visszavonva (a `sim/vehicle`, `sim/tire`, a sémák és a tesztpad együtt); utána `npm run gate -- all --sprint W05` PASS.
3. A visszavont kapuk státusza FAIL vagy NOT RUN lesz, és a `plans/README.md` állapottáblájába bekerül.

## 11. Leadandók és Definition of Done

**Leadandók:** `sim/vehicle` és `sim/tire` modulok; paraméter- és gumifájlok sémával; beállítási lapok; manőver-tesztpad; hibakereső rétegek; arany manőver-jelentések; az M-STEP-MAX és a teljesítmény-burok adatai; ADR-002 (`game/docs/adr/`: saját modell, allépésszám, számítási sémák); `game/evidence/W06/<kapu>/`.

**Kész, ha:**

- [ ] a T-W06-01…11 lezárva, bizonyítékkal; a 2.2 táblázat minden S-tétele lezárva;
- [ ] QG-SIM-01, QG-HAND-01 (fizikai szint), QG-HAND-02, QG-HAND-03, QG-CODE-02, QG-REG-01, W06-G1, -G2, -G3, -G5, -G6 **PASS**;
- [ ] W06-G4 PASS a tulaj D-REF mérésével — addig NOT RUN, és a sprint HOLD;
- [ ] a 4.13 minden csatlakozási pontja létezik, a semlegességi teszt zöld;
- [ ] a 9. fejezet listája kipipálva;
- [ ] a `plans/README.md` állapottáblája frissítve.

## 12. Függelék

### 12.1. Típusvázlat

```ts
/** A segédréteg (W07) kimenete. Az első hat mező a vezetőé, a többi a segédrétegé. */
interface VehicleCommand {
  steer: number;       // −1 … 1, + = jobbra
  throttle: number;    // 0 … 1
  brake: number;       // 0 … 1
  handbrake: number;   // 0 … 1
  gearRequest: -1 | 0 | 1;
  drs: boolean;
  autoShift: boolean;
  driveScale: number;                  // 0 … 1; 0: kuplung nyitva (rajtzár); semleges: 1
  readonly brakeScale: Float64Array;   // 4 kerék, 0 … 1; semleges: 1
  readonly brakeAdd: Float64Array;     // 4 kerék, 0 … 1 fékparancs; semleges: 0
}

/** Módosítók a W10 és a W13 számára; semleges: minden szorzó 1, minden többlet 0. */
interface VehicleModifiers {
  readonly muScale: Float64Array;            // 4 kerék: hő · kopás · víz
  readonly brakeTorqueScale: Float64Array;   // 4 kerék: fékfakulás
  readonly toeOffsetRad: Float64Array;       // 4 kerék: sérült futómű
  readonly extraWheelTorqueNm: Float64Array; // 4 kerék: ERS
  readonly wheelDragN: Float64Array;         // 4 kerék: tócsa-ellenállás
  engineTorqueScale: number;
  clAFrontScale: number; clARearScale: number; cdAScale: number;
  fuelMassKg: number; fuelToFrontAxleM: number; fuelHeightM: number;
}

interface WheelState {
  compressionM: number; compressionRateMps: number;
  angularSpeedRadPs: number; steerAngleRad: number;
  slipRatio: number; slipAngleRad: number;      // relaxált értékek
  stickLongM: number; stickLatM: number;        // tapadó alakváltozás
  normalForceN: number; longForceN: number; latForceN: number;
  slipPowerW: number;
  surfaceId: number; wetness: number; waterDepthMm: number;
  trackHint: number; inContact: boolean;
}

interface VehicleModel {
  /** A 4.3 1–8. pontja egy autóra; allokáció nélkül, helyben módosít. */
  step(state: VehicleState, params: VehicleParams, cmd: VehicleCommand, mods: VehicleModifiers,
       track: TrackQuery, surfaces: SurfaceTable, stepDtSec: number): void;
}

interface CollisionSystem {
  /** A 4.3 9. pontja: minden autó lépése után egyszer, rögzített sorrendben. */
  resolve(states: readonly VehicleState[], params: readonly VehicleParams[],
          track: TrackQuery, out: CollisionEventBuffer): void;
}
```

### 12.2. A GT3 fék- és kanyarkapuk levezetése

Fékezés, slick gumi, blokkolás nélküli moduláció: hasznosított hosszirányú tapadás kb. 1,43 (a csúcs 1,55 és a moduláció 92%-a). A leszorítóerő `F = ½ · 1,225 · 2,0 · v² = 1,225 · v²` N, a súly 12 750 N, a légellenállás lassító hatása `0,582 · v² / 1300` m/s².

```
a(v) = 1,43 · 9,81 · (1 + 1,225·v²/12750) + 0,000448·v²  ≈ 14,03 + 0,001795·v²   [m/s²]
d    = ∫ v/a(v) dv  = ln((14,03 + 0,001795·v0²)/14,03) / (2 · 0,001795)
v0 = 55,6 m/s (200 km/h) → d ≈ 93 m
v0 = 27,8 m/s (100 km/h) → d ≈ 26 m
```

A kapu sávja (90–115 m, illetve 25–32 m) ezt a számított értéket és a valós versenyautók nagyságrendjét fedi, tartalékkal a hangolásra. Kanyar: 150 m sugáron 1,8 g-hez 51 m/s kell; ott a leszorítóerő a súly 25%-a, a terhelésérzékenység kb. 8%-ot visz el: `1,55 · 1,25 · 0,92 ≈ 1,78 g` — ezért a sáv 1,5–2,0 g.

### 12.3. A legacy megfelelői

| Legacy megoldás | Új megoldás |
|---|---|
| az irány „yaw-igényből" integrálva | nyomaték a gumierőkből, merev test |
| exponenciálisan lecsengő oldalsebesség | oldalerő a csúszási szögből |
| szögsebesség-korlát mint tapadás | súrlódási ellipszis a kombinált csúszásban |
| kódból levágott kormány | fizikai kerékszög; a segéd külön réteg (W07) |
| `(1 − x³)` gyorsulás-képlet | nyomatékgörbe, áttételek, kerékdinamika |
| döntött pályán növelt tapadás | a normálerő és az erőirány a felület normáljából |
| oldalirányú korlát mint fal, két kapcsolós ágban | egyetlen, söpört ütközés a fal-polilinekkel |
| középvonalhoz ragasztott magasság | négy kerék rugóereje a felület-lekérdezésen |
| tengelyterhelés mint tapadás-szorzó | kerekenkénti normálerő és terhelésérzékenység |

### 12.4. Számpróba a 4. fejezet sémáihoz

A lektori ellenőrzés eredményei (önálló, három szabadságfokú próbaszkript 1/120 s lépéssel, illetve a `699b8be` kódjának fej nélküli futása). Nem kapu-bizonyíték; a sprint a saját tesztjeivel ismétli meg.

| Séma | Változat | Eredmény |
|---|---|---|
| Relaxáció, formula, 324 km/h, `σ = 0,2 / 0,35 m` | előrelépő | 1 s alatt `\|tan α'\|` 10⁴⁷, illetve 95 |
| | pontos (4.5) | 0,015 (a várt érték), túllövés nélkül |
| Kerékléptetés, formula, 270–330 km/h, állandó részfék | explicit | `κ'` lépésenként 0,08–0,12-t ugrál |
| | félig implicit (4.6) | < 0,0001 |
| Álló autó, 60 s, 8% lejtő és 9° keresztdőlés | csak sebességarányos erő (első változat) | 1,4–3,7 m kúszás |
| | tapadó alakváltozás (4.5) | < 0,01 mm; fék nélkül a lejtőn a gördülési ellenállással csökkentett elméleti gyorsulással gurul (2 s után 1,29 m/s) |
| Bukfenc, 10 s | explicit pörgettyűtag | energia × 3,1 (5; 5; 5 rad/s), elszáll (10; 5; 10 rad/s) |
| | implicit (4.8) | az energia egyetlen lépésben sem nő |
| Formula végsebessége, 520 kW | `CdA` 1,30 / 1,10 m² | 307 / 324 km/h |
