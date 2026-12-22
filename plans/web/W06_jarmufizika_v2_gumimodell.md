# W06 — Járműfizika v2: merev test, felfüggesztés, gumimodell, hajtáslánc, aero, fék

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | Web |
| Előfeltétel | W02 (determinisztikus mag), W05 (felület- és fal-lekérdezés, mérőpálya) |
| Érintett könyvtárak | `game/src/sim/vehicle/**`, `game/src/sim/tire/**`, `game/data/cars/**`, `game/data/tires/**`, `game/schemas/**`, `game/tests/unit/**`, `game/tests/sim/maneuvers/**`, `game/src/debug/**` (hibakereső rétegek) |
| Tiltott területek | a legacy; bemeneti segédek a fizikai magban (azok a W07 dolga); megjelenítési importok |
| Kapcsolódó hibák | DEF-011, DEF-013, DEF-016, DEF-017 |
| Kapcsolódó kapuk | QG-SIM-01, QG-HAND-01, QG-HAND-02, QG-HAND-03; sprintkapuk: W06-G1…G6 |
| Átvett elemek | a legacy osztály-adatai (tömeg, végsebesség, gyorsulás) **csak hihetőségi referenciaként**, mértékegység-ellenőrzés után |
| Közös szabályok | `plans/KOZOS_ALAP.md`, `plans/SPRINT_TERKEP.md` W06 szakasza |

## 1. Cél és eredmény

**Cél:** hihető, determinisztikus, megjelenítés nélkül tesztelhető járműmodell, amelyben a kocsi viselkedése **erőkből** adódik — gumierőből, súlyáthelyezésből, aerodinamikából —, nem hangolt képletekből.

**Mérhető eredmények:**

1. Három járműosztály (GT3, formula, hypercar) szkriptelt manőverei az osztályonkénti célsávokon belül vannak (gyorsulás, végsebesség, fékút, oldalgyorsulás, kormányválasz).
2. Ugyanaz a parancssor 30/60/144 FPS megjelenítés mellett bitre azonos állapotot ad.
3. Az álló autó 60 másodperc alatt 1 cm-nél kevesebbet mozdul; 10⁶ véletlen parancsú lépés után nincs nem véges érték.
4. Egy autó egy lépése D-REF gépen ≤ 40 µs, allokáció nélkül.
5. Falnak 350 km/h-val ütközve sincs átjutás; ütközésben az energia nem nő.

**Nem cél:** gumihő, kopás, üzemanyag, sérülés (W10 — a kampók elkészülnek); bemeneti rámpák és segédek (W07); az AI vezetője (W09).

## 2. Kiinduló állapot

A legacy modellben nincs jármű, csak egy pont, amelynek az irányát és a sebességét képletek mozgatják:

- **Az irány közvetlenül integrálódik:** [index.html:39544] `p.heading+=yawRate*dt;`, a sebességvektor az új irányból áll össze: [index.html:39574] `p.vel.copy(nf).multiplyScalar(vf).addScaledVector(nr,vr);` (DEF-011).
- **Az oldalcsúszás nem erőből adódik, hanem lecseng:** [index.html:39554] `vr*=Math.exp(-gripRate*dt);`.
- **A „tapadási határ" szögsebesség-korlát:** [index.html:4612] `const cap = latCap(muVal, down) * circle * (hand ? 1.22 : 1) / speed;`, a súrlódási kör alsó padlóval: [index.html:4611] `const circle = Math.sqrt(Math.max(0.12, 1 - Math.pow(clamp(longUtil, 0, 1), 2)));`.
- **A kormány felső határát a kód szabja meg** a tapadási határ 102–108%-ában: [index.html:39477] `const over=cfg.assist===0?1.35:_P0DRIVE?(cfg.assist===2?1.02:1.08)` (DEF-013).
- **Nincs hajtáslánc:** [index.html:4626] `return spec.accel * gas * Math.max(0, 1 - Math.pow(x, 3)) * (assist === 0 ? 1 : 0.985);`.
- **A döntött pálya előjel nélkül növeli a tapadást:** [index.html:4591] `m *= 1 + Math.abs(Math.tan(bank || 0)) * 0.38;` — fizikailag nem a tapadás nő, hanem a normálerő és az erők iránya változik.
- **A fal oldalirányú korlát, a magasság a spline-hoz kötött:** [index.html:39584] `const lim=ROAD_W/2+p0id(currentTrack).wall-1.05` (DEF-016).
- **Véletlen és mellékhatás a lépésben:** [index.html:39501] `for(let i=0;i<3;i++)flame.emit(p.pos.x-fwd.x*2.4+(Math.random()-.5)*.6,p.pos.y+.42` (DEF-017).

**Tanulság:** ebből a kódból képlet nem vehető át. Átvehető viszont a szándék (osztályonként eltérő karakter, DRS, kézifék) és az osztályadatok nagyságrendje ellenőrzés után.

## 3. Hatókör

**Benne van:** járműparaméter-séma és három osztály adatai; merev test és integrátor; sugárvetéses felfüggesztés; gumimodell; kerék- és fékdinamika; hajtáslánc; aerodinamika; kormánymű; ütközés fallal és autóval; manőver-tesztpad telemetriával; hibakereső rétegek; teljesítmény- és determinizmus-bizonyítás.

**Nincs benne:** a W07 bemeneti és segédrétege (itt a parancs közvetlenül érkezik); a W10 hő-, kopás-, üzemanyag- és sérülésmodellje; a W13 nedvessége (a felület-szorzó helye kész).

## 4. Műszaki specifikáció

### 4.1. Koordináták és jelölések

A W04 4.2 szerint: Y felfelé, a jármű hossztengelye a helyi −Z, jobb oldala +X. Minden mennyiség SI-ben; a változónév tartalmazza a mértékegységet. A kerekek sorrendje rögzített: bal első, jobb első, bal hátsó, jobb hátsó.

### 4.2. Állapot és paraméterek

**Állapot (`VehicleState`)** — előre lefoglalt, lapos szerkezet: pozíció (m), orientáció (kvaternió), sebesség (m/s), szögsebesség (rad/s); kerekenként: rugóösszenyomás (m) és sebessége, kerék szögsebessége (rad/s), kormányszög (rad), relaxált csúszási arány és csúszási szög, érintkezés-jelző, felületazonosító, normálerő (N), hossz- és oldalerő (N); hajtáslánc: fordulatszám, fokozat, váltási időzítő; aero: DRS-állapot; parancsok: kormány, gáz, fék, kézifék.

**Paraméterek (`VehicleParams`, `data/cars/<azonosító>.json`):**

| Csoport | Mezők |
|---|---|
| Tömeg | `massKg`, `cgHeightM`, `cgToFrontAxleM`, tehetetlenségi nyomatékok (`inertiaKgM2` három tengelyre) |
| Geometria | `wheelbaseM`, `trackFrontM`, `trackRearM`, `wheelRadiusM`, `wheelInertiaKgM2` |
| Felfüggesztés | rugóállandó (N/m) elöl/hátul, csillapítás (N·s/m) be- és kirugózásra, rugóút (m), ütköző, stabilizátor-merevség (N/m) |
| Gumi | hivatkozás a `data/tires/<keverék>.json`-ra |
| Fék | legnagyobb fékezőnyomaték (N·m) tengelyenként, fékegyensúly |
| Hajtáslánc | nyomatékgörbe (fordulat → N·m), leszabályozás, áttételek, végáttétel, váltási idő (s), hajtott tengely, differenciálmű típusa és zárása |
| Aero | `clAFrontM2`, `clARearM2`, `cdAM2`, DRS-változások |
| Kormány | legnagyobb kerékszög (rad), kormányáttétel |

A séma-validátor a tartományokon túl **származtatott ellenőrzéseket** is végez: statikus egyensúlyban a rugóösszenyomás a rugóút 30–60%-a; a tengelyenkénti sajátfrekvencia 2–7 Hz; a csillapítási arány 0,3–0,8; a súlyeloszlás megfelel a `cgToFrontAxleM`-nek. Kimenete egy „beállítási lap", amely ezeket kiírja.

### 4.3. A lépés sorrendje (1/120 s)

```
1. parancsok → beavatkozók (kormányszög, gáz, fék)
2. kerekenként sugárvetés a felületre → rugóerő, normálerő
3. gumi-kinematika → csúszási arány és csúszási szög, relaxáció
4. gumierők (kombinált csúszás, terhelésérzékenység, felület-szorzó)
5. kerékdinamika (hajtó- és fékezőnyomaték, hosszerő visszahatása)
6. hajtáslánc (motor, váltó, differenciálmű)
7. aerodinamikai erők
8. erők és nyomatékok összegzése → merev test integrálása
9. ütközések (fal, autó) → impulzus és helyzetkorrekció
10. állapot, telemetria, események kiírása
```

A sorrend rögzített és teszt védi. A lépés nem hív megjelenítést, hangot, véletlent; az események (blokkolás, kipörgés, érintkezés) az eseménybuszra (W02) kerülnek, a részecskét és hangot más réteg kelti.

### 4.4. Felfüggesztés

Kerekenként egy sugár a rögzítési ponttól a felfüggesztés tengelye mentén; a talaj a `surfaceAt` lekérdezésből (W05) jön, így a rázókő és a dőlés természetesen hat.

```
x      = clamp(nyugalmi hossz + rugóút − mért távolság, 0, rugóút)        [m]
v_x    = (x − x_előző) / dt                                               [m/s]
F_rugó = k · x + c(v_x) · v_x                                             [N]   c: be-/kirugózási érték
F_stab = k_stab · (x_bal − x_jobb)       (a tengely két kerekére ellentétes előjellel)
F_ütk  = progresszív ütközőerő a rugóút utolsó 10%-ában
F_z    = max(0, F_rugó + F_stab + F_ütk)   a felület normálja mentén hat
```

A súlyáthelyezés fékezéskor, gyorsításkor és kanyarban ebből adódik, külön képlet nélkül.

### 4.5. Gumimodell

**Kinematika** a kerék érintkezési pontjának sebességéből a kerék saját keretében (`v_x` hossz-, `v_y` oldalirány):

```
κ = (ω · R − v_x) / max(|v_x|, v_min)        csúszási arány
α = atan2(−v_y, max(|v_x|, v_min))           csúszási szög [rad]
```

**Relaxáció** (a gumi nem azonnal épít fel erőt): elsőrendű késleltetés a megtett úttal arányosan, `σ_x` és `σ_y` relaxációs hosszal (jellemzően 0,2–0,6 m):

```
dκ'/dt = (|v_x| / σ_x) · (κ − κ')
dα'/dt = (|v_x| / σ_y) · (α − α')
```

**Tiszta csúszás** — egyszerűsített „mágikus formula":

```
F0(s) = D · sin(C · atan(B·s − E·(B·s − atan(B·s))))
D     = μ(F_z) · F_z
μ(F_z) = μ0 · (1 − k_terh · (F_z − F_z0) / F_z0)      terhelésérzékenység
```

**Kombinált csúszás** hasonlósági módszerrel: `s_x = κ'/κ_csúcs`, `s_y = tan α'/tan α_csúcs`, `ρ = √(s_x² + s_y²)`; az eredő erő `F0(ρ)`, komponensei `F_x = F · s_x/ρ · (μ_x/μ)`, `F_y = F · s_y/ρ · (μ_y/μ)`. A fékezés és a kanyarodás így ugyanazon a tapadási tartalékon osztozik.

**Felület:** a csúcstapadást a `surfaceId` és a nedvesség szorzója skálázza (`data/surfaces.json`); a W13 tölti fel a nedves értékeket.

**Kis sebesség:** 3 m/s alatt a csúszási mennyiségek szingulárissá válnak; itt a modell átmegy egy tapadó–csúszó helyettesítésbe (az érintkezési pont sebességével arányos, a tapadási határral korlátozott erő), folytonos átmenettel. Ettől áll meg és marad állva az autó lejtőn is.

**Hő és kopás:** ebben a sprintben a szorzójuk 1; a felület (bemenő hőteljesítmény, csúszási munka) ki van vezetve a W10 számára.

A gumiparaméterek (`B`, `C`, `E`, `μ0`, `k_terh`, `κ_csúcs`, `α_csúcs`, `σ`) keverékenként a `data/tires/` alatt, forrásmegjelöléssel és a görbék kirajzolt ellenőrző képével.

### 4.6. Kerék, fék, hajtáslánc

- **Kerék:** `I_kerék · dω/dt = T_hajtó − T_fék − F_x · R − T_gördülés`; a fék a kereket megállíthatja, de nem fordíthatja vissza (előjelváltásnál rögzítés).
- **Fék:** a fékparancs × legnagyobb nyomaték, a fékegyensúly szerint tengelyenként; a blokkolás a gumimodellből következik, nem külön jelzőből.
- **Motor:** nyomaték a görbéből a pillanatnyi fordulaton, gázállás szerint; motorfék gázelvételkor; leszabályozás.
- **Váltó:** szekvenciális, váltási idővel (nyomaték-megszakítás); automata váltás a tesztpadon és segédként, kézi a W07-ben.
- **Differenciálmű:** nyitott, zárási nyomatékkal (`T_zár = előfeszítés + c · |ω_bal − ω_jobb|`); a hajtott tengely az osztály szerint.
- **Indulás:** automata kuplung alacsony fordulaton (nincs lefulladás); a kipörgés a gumimodellből adódik.

### 4.7. Aerodinamika és kormánymű

```
F_leszorító,első/hátsó = ½ · ρ · v² · ClA_első/hátsó      [N]  az adott tengely fölött hat
F_légellenállás        = ½ · ρ · v² · CdA                 [N]  a sebességgel szemben
ρ = 1,225 kg/m³
```

A DRS a hátsó `ClA`-t és a `CdA`-t csökkenti a megadott értékkel. A kormányparancs (−1…1) × legnagyobb kerékszög adja a kerékszöget, a kormánymű 30 ms-os elsőrendű késleltetésével (ez a mechanika, nem „szűrő"). **Sebességfüggő kormánykorlát a fizikában nincs** — az a W07 kapcsolható segédje.

### 4.8. Integrálás és ütközés

- Félimplicit Euler 120 Hz-en: előbb sebesség és szögsebesség az erőkből, aztán pozíció és orientáció; a kvaternió minden lépésben normalizált.
- **Fal:** a jármű ütközési alakja (határoló doboz sarokpontjai és élközéppontjai) söpörve a fal-polilinek ellen (`sweepWalls`, W05); érintkezéskor impulzus visszapattanási és súrlódási tényezővel a fal típusa szerint, helyzetkorrekcióval. Nagy sebességnél a söprés miatt nincs átjutás.
- **Autó–autó:** forgatott dobozok szétválasztó tengely tesztje; impulzus az érintkezési pontban forgási válasszal; a szétválasztás stabilizált.
- Az ütközés eseményt ad (hely, impulzus nagysága) a sérülésmodellnek (W10), a hangnak és a részecskéknek.

### 4.9. Járműosztályok célsávjai

A paraméterek fizikai tartományban maradnak; a célsávok a manőver-tesztpad elfogadási feltételei.

| Mennyiség | GT3 | Formula | Hypercar |
|---|---|---|---|
| Tömeg vezetővel (kg) | 1300 | 780 | 1050 |
| Teljesítmény a keréken (kW) | 370 | 520 | 470 |
| Leszorító felület `ClA` (m²) | 2,0 | 4,0 | 3,2 |
| Légellenállás `CdA` (m²) | 0,95 | 1,30 | 0,90 |
| 0–100 km/h (s) | 3,2–3,8 | 2,4–2,9 | 2,7–3,2 |
| 0–200 km/h (s) | 9,5–11,5 | 4,8–5,8 | 7,0–8,5 |
| Végsebesség (km/h) | 280–300 | 320–340 | 330–345 |
| Fékút 200 → 0 km/h (m) | 90–115 | 55–75 | 75–95 |
| Fékút 100 → 0 km/h (m) | 25–32 | 17–22 | 20–26 |
| Tartós oldalgyorsulás, 150 m sugár (g) | 1,5–2,0 | 3,0–4,0 | 2,2–2,9 |
| Kormányválasz: yaw-ráta 63%-a 120 km/h-nál (ms) | 80–180 | 50–120 | 70–150 |

A GT3 sor a QG-HAND-01…03 kapuk forrása; a küszöbök levezetése a 12.2 függelékben.

### 4.10. Manőver-tesztpad

`tests/sim/maneuvers` — fej nélkül, parancs-szkriptekkel a mérőpályán (W05). Minden manőver telemetriát (CSV) és összesítőt (JSON) ír.

| Jel | Manőver | Mért érték |
|---|---|---|
| M-REST | álló autó 60 s | elmozdulás, legnagyobb sebesség |
| M-ACC | padlógáz állóhelyzetből automata váltással | 0–100, 0–200 idő |
| M-TOP | padlógáz az egyenesen | végsebesség |
| M-BRK-200 / M-BRK-100 | teljes fék egyenesben | fékút, átlagos lassulás, blokkolás |
| M-STEP | lépcsős kormány 120 km/h-nál a legnagyobb oldalgyorsulás 60%-ára | yaw-ráta felfutása (63%, 90%), túllövés, beállási idő |
| M-SKID | állandó sugarú kör (50 m, 150 m) lassan növelt sebességgel | legnagyobb tartós oldalgyorsulás, alul-/túlkormányzási gradiens |
| M-SLALOM | 30 m-es bóják | legnagyobb sebesség hibátlanul |
| M-LIFT | gázelvétel terhelt kanyarban | yaw-változás korlátos, a kocsi visszaállítható |
| M-KERB | rázókő-sáv 100 km/h-val | legnagyobb függőleges gyorsulás, nincs elszállás |
| M-WALL | fal 100 km/h-val 20°-ban; fal 350 km/h-val 45°-ban | nincs átjutás, kimenő sebesség < bemenő, irányváltozás korlátos |
| M-FPS | az M-STEP 30/60/144 FPS-nek megfelelő képkockaidőkkel | állapot-hash egyezés |
| M-FUZZ | 10⁶ lépés seedelt véletlen parancsokkal | nincs nem véges érték, az autó a pályán vagy a falakon belül marad |

A körpályás és szlalom-manőverhez egy egyszerű tesztvezető (útvonal-követő szabályozó) tartozik; ez tesztkód, nem a W09 AI-ja.

### 4.11. Hibakereső rétegek

A W03 overlayén: kerekenkénti erővektorok (hossz, oldal, normál), csúszási szög és arány, rugóösszenyomás, tömegközéppont, sebességvektor, érintkezési felület típusa; a telemetria-csatornák listája a W02 nyilvántartásában.

### 4.12. Költségvetés

| Elem | D-REF | M-REF |
|---|---|---|
| Egy autó egy lépése | ≤ 40 µs | ≤ 120 µs |
| 20 autó, 120 Hz | ≤ 96 ms / másodperc (egy mag ~10%-a) | ≤ 290 ms / másodperc |
| Allokáció a lépésben | 0 | 0 |

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. A fizikai mag nem tartalmaz segédet, bemeneti szűrőt, megjelenítést, véletlent. Paramétert csak fizikai tartományon belül hangolj, és minden változtatást indokolj a beállítási lapon. Legacy képletet ne vegyél át.

**T-W06-01 — Paraméter-séma, validátor, három osztály**
Cél: 4.2 és 4.9. Lépések: séma; származtatott ellenőrzések; három autó-fájl és a gumifájlok forrásmegjelöléssel; beállítási lap generálása. Elfogadás: a három fájl átmegy; hibás minták (negatív tömeg, 15 Hz sajátfrekvencia, 0,05 csillapítási arány) buknak.

**T-W06-02 — Merev test, integrátor, állapot-hash**
Cél: 4.8 integrálása. Lépések: állapot-szerkezet; félimplicit lépés; kvaternió-normalizálás; hash a W02 eszközével. Elfogadás: szabadesés, állandó nyomaték és forgó test analitikus összevetése 0,1%-on belül; energia- és impulzus-tesztek.

**T-W06-03 — Felfüggesztés**
Cél: 4.4. Lépések: sugárvetés a `surfaceAt`-ra; rugó, csillapító, ütköző, stabilizátor; statikus egyensúly. Elfogadás: M-REST; ejtési teszt 0,2 m-ről (lecsengés a várt csillapítási aránnyal); súlyáthelyezés állandó lassulásnál az analitikus értékhez 3%-on belül.

**T-W06-04 — Gumimodell**
Cél: 4.5. Lépések: tiszta és kombinált csúszás; terhelésérzékenység; relaxáció; kis sebességű ág; felület-szorzó. Elfogadás: egységtesztek a görbék alakjára (csúcs helye és értéke, telítés, szimmetria), a súrlódási körre (az eredő nem lépi túl a csúcsot), a relaxáció lépésválaszára; a görbék ellenőrző képe a bizonyítékok között.

**T-W06-05 — Kerék és fék**
Cél: 4.6 kerék- és fékrésze. Lépések: kerékdinamika előjelváltás-védelemmel; fékegyensúly; blokkolás-esemény. Elfogadás: M-BRK fékút a célsávban blokkolásgátló nélkül, modulált fékparanccsal; teljes fékkel a kerekek blokkolnak és a fékút nő.

**T-W06-06 — Hajtáslánc**
Cél: 4.6 többi része. Lépések: nyomatékgörbe; leszabályozás; váltás idővel; differenciálmű; automata kuplung. Elfogadás: M-ACC és M-TOP a célsávban; a fordulat és a fokozat telemetriája értelmes (nincs lengés váltásnál).

**T-W06-07 — Aerodinamika és kormánymű**
Cél: 4.7. Lépések: erők tengelyenként; DRS; kormánymű-késleltetés. Elfogadás: a leszorítóerő 200 km/h-nál az analitikus érték 1%-án belül; M-SKID a célsávban; DRS-sel a végsebesség nő, az oldalgyorsulás csökken.

**T-W06-08 — Ütközések**
Cél: 4.8 ütközései. Lépések: fal söpréssel; autó–autó; impulzus és korrekció; események. Elfogadás: M-WALL mindkét esete; két autó frontális és oldalsó ütközése energia-növekedés nélkül.

**T-W06-09 — Manőver-tesztpad és telemetria**
Cél: 4.10. Lépések: parancs-szkriptek; tesztvezető; csatornák; összesítők; célsáv-ellenőrzés osztályonként. Elfogadás: `npm run test:sim -- maneuvers` minden manővert futtat és jelentést ír.

**T-W06-10 — Hangolás a célsávokra**
Cél: W06-G1. Lépések: manőverenként haladva, fizikai tartományú paraméterekkel; minden változtatás a beállítási lapra indoklással; a kormányválasz és az alul-/túlkormányzási egyensúly osztályonként. Tiltás: a célsávot képlet-trükkel elérni (pl. sebességfüggő tapadás-szorzó). Elfogadás: a 4.9 táblázat minden cellája a sávban.

**T-W06-11 — Teljesítmény, allokáció, hibakereső rétegek**
Cél: 4.11 és 4.12. Lépések: mikro-mérés; allokáció-teszt; overlay-rétegek. Elfogadás: W06-G4; a rétegek a mérőpályán működnek.

## 6. Kódminőségi elvárások

- A részegységek (felfüggesztés, gumi, hajtáslánc, aero, ütközés) külön modulok, tiszta bemenettel és kimenettel; mindegyik önállóan, a többi nélkül tesztelhető.
- A képletek mellett megjegyzésben áll a mértékegység és a forrás; nincs névtelen állandó.
- A lépésben nincs elágazás „segéd be/ki" jelleggel, nincs sebességfüggő hangoló szorzó, nincs képkocka-idő.
- Az állapot lapos, előre lefoglalt; a lépés nem hoz létre objektumot.
- A paraméterek adatok; kódban nincs autó-specifikus feltétel.
- Lefedettség a `sim/vehicle` és `sim/tire` alatt ≥ 85% sor, ≥ 75% ág.

## 7. Tesztterv

**1. Statikus:** típus, lint, paraméter-sémák; a `sim/vehicle` nem importál megjelenítést.

**2. Egységtesztek**
- Integrátor: szabadesés, állandó nyomaték, tengely körüli forgás — analitikus összevetés.
- Felfüggesztés: statikus összenyomás = súly/rugóállandó; ejtés lecsengése; stabilizátor előjele.
- Gumi: nulla csúszásnál nulla erő; a csúcs a megadott csúszásnál; a terhelés duplázása nem duplázza az erőt; kombinált csúszásnál az eredő ≤ csúcs; relaxáció időállandója = `σ/v`; kis sebességnél nincs ugrás az átmenetben.
- Kerék: fékezésnél nincs előjelváltás; hajtásnál a szöggyorsulás a nyomatékból.
- Hajtáslánc: a keréknyomaték = motornyomaték × áttétel × hatásfok; leszabályozás; váltás közben nulla nyomaték.
- Aero: négyzetes sebességfüggés; DRS-változás.
- Ütközés: rugalmatlan fal-ütközés után a normális sebességkomponens a visszapattanási tényező szerinti; söprés nagy sebességnél.
- Validátor: a hibás paraméter-minták.

**3. Determinisztikus szcenáriók:** a 4.10 manőverei mindhárom osztályra; M-FPS; M-FUZZ; 20 autó egymás mögött az oválon 60 másodpercig tesztvezetővel — hash-egyezés három futásban.

**4. Integráció:** a jármű az állapotgépen át (W02) a mérőpályára (W05) kerül, parancsnaplóból vezetve; a pillanatkép megjelenik (W03).

**5. Böngészős füstteszt:** egy autó parancsnaplóból kört megy az oválon; konzolhiba nincs.

**6. Képernyős teszt:** a hibakereső rétegek szemrevételezése; körbejárás az autót követő egyszerű kamerával a fekete-kép detektorral.

**7. Kézi próba:** ebben a sprintben nincs érdemi vezetési próba — a bemeneti réteg a W07-ben készül. A tulaj a manőver-jelentést és a telemetria-görbéket nézi át.

## 8. QA-kapuk

**Belépési kapuk:** W02 és W05 kilépési kapui.

**Kilépési kapuk:**

| Kapu | Mérőszám | Küszöb | Mérés | Bizonyíték |
|---|---|---|---|---|
| QG-SIM-01 | állapot-hash járművekkel | bitre azonos M-FPS-ben és a 20 autós szcenárióban | `npm run gate -- QG-SIM-01` | `evidence/W06/QG-SIM-01/` |
| QG-HAND-01 (fizikai szint) | M-STEP, GT3 | 63% 80–180 ms alatt, túllövés ≤ 15% | manőver-tesztpad | `evidence/W06/QG-HAND-01/` |
| QG-HAND-02 | M-BRK, GT3 | 200 → 0: 90–115 m; 100 → 0: 25–32 m | manőver-tesztpad | `evidence/W06/QG-HAND-02/` |
| QG-HAND-03 | M-SKID 150 m, GT3 | 1,5–2,0 g | manőver-tesztpad | `evidence/W06/QG-HAND-03/` |
| W06-G1 | osztályonkénti célsávok | a 4.9 táblázat minden cellája a sávban | manőver-tesztpad | `evidence/W06/W06-G1/` |
| W06-G2 | nyugalmi stabilitás | M-REST: elmozdulás < 1 cm, sebesség < 0,01 m/s | szcenárió | `evidence/W06/W06-G2/` |
| W06-G3 | numerikus robusztusság | M-FUZZ: 0 nem véges érték | szcenárió | `evidence/W06/W06-G3/` |
| W06-G4 | lépésköltség és allokáció | ≤ 40 µs autónként (D-REF), 0 allokáció | mikro-mérés | `evidence/W06/W06-G4/` |
| W06-G5 | ütközés-épség | M-WALL: nincs átjutás, az energia nem nő | szcenárió | `evidence/W06/W06-G5/` |
| W06-G6 | nincs segéd a magban | a `sim/vehicle` alatt nincs bemenet- vagy segédfüggő ág | kódreview-lista + lint-minta | `evidence/W06/W06-G6/` |

A fizikai szintű QG-HAND-01 szkriptelt paranccsal mér; a teljes kapu (valódi bemenettel) a W07-ben zárul.

## 9. Nulla-regresszió ellenőrzőlista

- [ ] W01–W05 kapui újrafuttatva PASS.
- [ ] Az SC-DET-01 hash-naplója változatlan (a próbarendszer nem módosult).
- [ ] A szellem-pont köridő-hash-e a kontrollpályákon változatlan (a pályarendszer nem módosult).
- [ ] Új arany-referenciák: manőverenként és osztályonként a telemetria-összesítő (tűréssel) és az M-FPS hash. A paraméterfájl vagy a modell bármely változása **viselkedésváltozás**: külön PR, előtte/utána manőver-jelentéssel.
- [ ] A `selftest:gates` bővült: `Math.random` a `sim/vehicle` alatt; megjelenítési import a gumimodellben.
- [ ] A legacy tiltott útvonalai érintetlenek.

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| A kis sebességű gumiág instabil | remegő álló autó | tapadó–csúszó helyettesítés; M-REST kapu |
| A merev felfüggesztés 120 Hz-en instabil | elszálló autó rázókövön | származtatott ellenőrzés a sajátfrekvenciára; ha kell, a felfüggesztés 2 allépésben (ADR) |
| A célsávok csak irreális paraméterekkel érhetők el | hamis modell | a paraméter-tartomány a sémában rögzített; ha a sáv így nem teljesül, a sáv felülvizsgálata indoklással, nem a fizika megkerülése |
| Az ütközés-válasz „ragadós" vagy túl rugalmas | rossz érzet versenyben | faltípusonkénti tényezők; a W09 mezőny-tesztje visszajelez |
| Lépésköltség mobilon | QG-PERF bukás | távoli AI-autók egyszerűsített gumiág nélkül **nem** megengedett (azonos fizika); ehelyett a W19 mérlegeli a szimuláció workerbe helyezését |
| Külső fizikai motor csábítása | determinizmus és méret | ADR-002: saját modell az alapértelmezés; külső motor csak akkor, ha W06-G1…G5 saját megoldással nem teljesíthető |

**Visszaállás:** a járműmodell új modul; a korábbi kapuk nem függnek tőle. Hibás hangolás a paraméterfájl visszaállításával azonnal visszavonható; az arany manőver-jelentés mutatja az eltérést.

## 11. Leadandók és Definition of Done

**Leadandók:** `sim/vehicle` és `sim/tire` modulok; paraméter- és gumifájlok sémával; beállítási lapok; manőver-tesztpad; hibakereső rétegek; arany manőver-jelentések; ADR-002; `evidence/W06/`.

**Kész, ha:**

- [ ] a T-W06-01…11 lezárva, bizonyítékkal;
- [ ] QG-SIM-01, QG-HAND-01 (fizikai szint), QG-HAND-02, QG-HAND-03, W06-G1…G6 **PASS**;
- [ ] a 9. fejezet listája kipipálva;
- [ ] a `plans/README.md` állapottáblája frissítve.

## 12. Függelék

### 12.1. Típusvázlat

```ts
interface VehicleCommand {
  steer: number;       // −1 … 1
  throttle: number;    // 0 … 1
  brake: number;       // 0 … 1
  handbrake: number;   // 0 … 1
  gearRequest: -1 | 0 | 1;
  drs: boolean;
}

interface WheelState {
  compressionM: number; compressionRateMps: number;
  angularSpeedRadPs: number; steerAngleRad: number;
  slipRatio: number; slipAngleRad: number;      // relaxált értékek
  normalForceN: number; longForceN: number; latForceN: number;
  surfaceId: number; inContact: boolean;
}

interface VehicleModel {
  step(state: VehicleState, params: VehicleParams, cmd: VehicleCommand,
       track: TrackQuery, stepDtSec: number): void;   // allokáció nélkül, helyben módosít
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
| szögsebesség-korlát mint tapadás | súrlódási kör a kombinált csúszásban |
| kódból levágott kormány | fizikai kerékszög; a segéd külön réteg (W07) |
| `(1 − x³)` gyorsulás-képlet | nyomatékgörbe, áttételek, kerékdinamika |
| döntött pályán növelt tapadás | a normálerő és az erőirány a felület normáljából |
| oldalirányú korlát mint fal | söpört ütközés a fal-polilinekkel |
