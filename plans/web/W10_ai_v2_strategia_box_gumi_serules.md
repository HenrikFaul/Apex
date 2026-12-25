# W10 — AI v2 és stratégia: előzés, védekezés, box, gumi, üzemanyag, sérülés

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | Web |
| Előfeltétel | W09 (versenybíró, AI v1, sebességprofil); rajta keresztül W05 (boxutca- és kapuadat), W06 (a 4.13 módosítói), W07 (segédréteg, kvantált `InputFrame`) |
| Érintett könyvtárak | `game/src/sim/tire/**` (csak új fájlok: hő, kopás), `game/src/sim/vehicle/**` (csak új fájlok: üzemanyag, fékhő, sérülés, ERS, módosító-összeállító — a mag érintése nélkül), `game/src/sim/race/**` (box, szabályok, DRS), `game/src/sim/ai/**` (taktika, stratégia), `game/src/sim/assist/**` (csak új fájlok: boxkorlátozó, boxutca-kormányzás), `game/src/game/**` (bekötés), `game/data/tires/compounds.json`, `game/data/vehicle-systems.json`, `game/data/race/**`, `game/data/ai/**`, `game/data/tracks/**` (DRS-blokk, boxköz), `game/schemas/**`, `game/tests/**`, `game/evidence/W10/**` |
| Tiltott területek | a legacy (alapvonal: `699b8be`); a W06 magja: gumimodell, integrátor, hajtáslánc, ütközés (az új rendszerek kizárólag a `VehicleModifiers` **szorzóin és többletein** át hatnak); a W07 meglévő segédjei és profiljai; AI-specifikus fizikai paraméter |
| Kapcsolódó hibák | DEF-018, DEF-040 (dekorációs HUD-értékek) |
| Kapcsolódó kapuk | QG-AI-01 (kiegészítve), QG-SIM-01, QG-CODE-02, QG-REG-01; a boxutca miatt külön is újrafuttatva: QG-RACE-01, QG-STAB-03; sprintkapuk: W10-G1…G6 |
| Átvett elemek | RE-005 (gumi-optimum hőmérsékletei és a kopási „szakadék" gondolata, kiinduló értékként), RE-017 (előzési elköteleződés, védekezés várakozási idővel, helyhagyás), RE-027 (boxszolgáltatások listája, a sérülés részekre bontása), RE-074 (közös pályaséma és szabályadat a két sávra) |
| Közös szabályok | `plans/KOZOS_ALAP.md`, `plans/SPRINT_TERKEP.md` W10 szakasza; a kézikönyv 6.2 és 10.3 pontja |

## 1. Cél és eredmény

**Cél:** valódi versenyhelyzetek és stratégia — úgy, hogy a HUD-on megjelenő minden érték (gumihő, kopás, üzemanyag, fékhő, sérülés, ERS, DRS) mögött **működő rendszer** álljon, és az AI ugyanezekkel a rendszerekkel éljen, előny nélkül.

**Mérhető eredmények:**

1. Egy gumikészlet etapja a 12.2 számszerű sávjaiban lévő köridő-görbét adja (bemelegedés, plató, „szakadék"), a keverékek tempó- és élettartam-sorrendje helyes (W10-G1).
2. Húszautós, húszkörös futam kopással, mindkét kontrollpályán: minden AI kiáll a boxba, a boxutcában nincs holtpont és nincs sebességtúllépés, nulla beragadt autó (QG-AI-01, W10-G3).
3. Az előzések legalább 80%-a érintés nélküli; az érintések száma autónként átlagosan legfeljebb 1,5 húsz kör alatt (fogalmak: 4.8).
4. Az AI parancsait a játékos helyén visszajátszva bitre azonos állapot adódik — az AI-nak nincs rejtett előnye.
5. A HUD-adatszerződés minden mezőjéhez megnevezhető a szimulációs forrás.

**Nem cél:** HUD és boxstratégia-képernyő megjelenítése (W17); időjárás-függő stratégia (W13 — a kampó elkészül); defekt és lapos folt; szélárnyék (mindkettő későbbi bővítés, ADR-rel — a szélárnyék helye a `cdAScale` szorzó).

## 2. Kiinduló állapot

### 2.1. A legacy

- **A boxkiállás képernyő, nem pályarész.** A legacy saját leírása: [ARCHITECTURE.md:95] `- A boxkiállás a célegyenesben érhető el (B gomb), külön boxutca-ív nincs.` — a „kiállás" egy gombnyomásra megjelenő menü: az autó helyben, egyetlen lépés alatt megáll ([index.html:42880] `player.vel.set(0,0,0);`), a mezőny pedig tovább megy ([index.html:42900] `for(const ai of ais)stepAI(ai,dt);`). Az AI soha nem áll ki: kopása, üzemanyaga nincs.
- **A gumi-adatok duplikálva élnek, kódba égetve:** [index.html:4546] `const OPT = { soft: 102, medium: 108, hard: 112, inter: 74 };` és ugyanez másik néven: [index.html:4815] `const OPT_TEMP={soft:102,medium:108,hard:112,inter:74};`. A hő- és kopásgörbe gondolata viszont jó kiindulás: [index.html:4543] `Gumi hőmérséklet: optimum-görbe` és [index.html:4561] `Kopás: lineáris + "cliff" 75% felett`.
- **A sérülés a játékos felé egyetlen százalék:** [index.html:39628] `radio("Falérintés! Sérülés "+Math.round(p.damage*100)+"%. Boxban javítható (B).");}`. Belül már három részre bomlik ([index.html:4695] `function splitDamage(total, frontHit) {`: aero, futómű, fék), és hat is — de a kinematikus modell szorzóin és egy fix kormányhúzáson át, és csak a játékosra; az AI-nak nincs sérülése.
- **Az AI gumiszalaggal és külön tapadással megy** (DEF-018): [index.html:39836] `vTop *= 1 + clamp((-rel - 120) / 1400, -0.012, 0.018);`, saját tapadás-kalibrációval ([index.html:39828] `(AI_TUNE.gripCal + (pace - 0.945) * 0.85);`) és támadáskor ingyen sebességgel ([index.html:39918] `vAllow += 1.15;`).
- **Dekorációs értékek a HUD-on** (DEF-040). A torony minden AI mellé keveréket ír, amelyet a rajtnál a sorszám oszt ki ([index.html:38750] `compound:["soft","medium","hard"][i%3]`), és szárazon semmire nem hat; a gumi mellett kiírt nyomást a kijelző maga számolja a hőmérsékletből ([index.html:42812] `const psi=(1.42+(t-60)*.0042)`), a fizika saját nyomásképlete ettől független ([index.html:4820] `function tyrePress(temp,compound,off){`). A játékos gumihője, üzemanyaga, ERS-e valós állapot, de az üzemanyag tömegének nincs hatása. A kézikönyv 10.3 pontja szerint DRS, ERS, gumihő csak akkor lehet kijelzés, ha valós adat van mögötte.

**Ami átvehető:** a keverékenkénti optimum-hőmérsékletek nagyságrendje, a „lineáris kopás + szakadék" alak, a boxszolgáltatások listája (kerékcsere, tankolás, javítás), az előzési elköteleződés és a védekezés várakozási ideje ([index.html:7073] `előzési oldal elköteleződés (hiszterézis)`, [index.html:7070] `defendCooldown: 11,`). **Ami nem:** a gombnyomásos box, az árkád „lökéshullám"-bónusz, a gumiszalag.

### 2.2. Az új váz állapota (`main`, `699b8be`)

A `main` ágon e sprint első változata már él (hő-, kopás-, üzemanyag-, fékhő-, sérülés-, ERS- és DRS-modul, `PitController`, taktika, hibamodell, stratégia, 95 teszt). Kiindulás, nem elfogadott eredmény: a `game/evidence/W10/result.json` saját ítélete **HOLD**, egyetlen közös fájl build-azonosító nélkül, és az SC-RACE-20x20, az SC-STINT, az SC-COMPOUNDS, az SC-IDENT és a füstteszt benne NOT RUN. A lektori átnézés megfigyelései:

| # | Megfigyelés | Teendő |
|---|---|---|
| S-01 | A hő-, kopás-, üzemanyag-, fékhő-, sérülés-, ERS- és DRS-modult, a `PitController`-t és a stratégia-tervezőt csak a saját tesztjeik hívják: a járműlépés és a futam-harness egyiket sem használja | T-W10-01…07 és -10: bekötés a 4.1 helyein |
| S-02 | A hőmodellnek nincs szabálycsomag-szorzója, a semleges állapot ezért vezetés közben nem tartható | T-W10-01: `s_hő` (4.1) |
| S-03 | Visszatéréskor a tervező a hátrébb lévő autókat átugorja (`dsSignedM <= 0`): az épp megelőzött autó orra elé vághat | T-W10-08: hézag előre **és hátra** (4.8) |
| S-04 | A célsebesség a tapadás-szorzó négyzetgyökével skálázódik; leszorítóerő mellett ez túl gyors (formula, 80 m/s, −10% tapadás: 7% túlterhelés) | T-W10-09: a 4.8 képlete |
| S-05 | A várakozóhely 15 m-rel a boxhely előtt van, a boxköz viszont 12 m: a várakozó autó a szomszéd boxhelyét takarja, és a gyorssávba lóg | T-W10-06: a 4.7 helyszabálya |
| S-06 | A közelítés állandó 150 m-ről indul; 287 km/h-ról 60 km/h-ra 284 m kell | T-W10-06: számított fékpont (4.7) |
| S-07 | A gumi-adat `inter`, a boxadat `intermediate` azonosítót használ; a boxadat nyolc javítható részt sorol, a sérülésmodell hármat, két eltérő időtáblával | T-W10-02, -04, -06: egy keveréklista, egy javítási tábla |
| S-08 | A keverék- és osztály-azonosítók zárt felsorolások | validált `string` (12.1) |
| S-09 | A pályafájlokban nincs DRS-zóna | T-W10-05: sémaverzió-emelés |

## 3. Hatókör

**Benne van:** gumi hő- és kopásmodell keverékekkel; üzemanyag-tömeg és fogyasztás; fékhő és fakulás; sérülésmodell és javítás; ERS- és DRS-szabályok osztályonként; boxutca-használat, kiállás-állapotgép, büntetések, az `ENTER_PIT` / `EXIT_PIT` események; box-adatmodell a játékosnak és vezetési segédek a boxutcában; AI előzés-tervező, védekezés, hibamodell, kék zászlós viselkedés; stratégia-AI; hosszú futamok szcenáriói; a HUD-adatszerződés bővítése; szabály-adatok.

**Nincs benne:** a gumimodell alapképleteinek változtatása; szélárnyék; időjárás (W13); megjelenítés (izzó féktárcsa, sérülés-vizuál: W14; HUD: W17).

## 4. Műszaki specifikáció

### 4.1. Alapelv: szorzók és kampók

Az új rendszerek a W06 magját **nem írják át**: autónként egyetlen helyen (módosító-összeállító) a W06 4.13 `VehicleModifiers` mezőit töltik ki.

| Mező | Tartalom |
|---|---|
| `muScale[4]` | alaptapadás(keverék) · μ_hő(T_f) · μ_kopás(w) · sérült sarok szorzója · víz szorzója (W13; addig 1) |
| `brakeTorqueScale[4]` | fékfakulás (4.4) |
| `toeOffsetRad[4]`, `clAFrontScale`, `clARearScale`, `cdAScale`, `engineTorqueScale` | sérülés (4.5); kifogyott üzemanyagnál `engineTorqueScale` = 0 |
| `extraWheelTorqueNm[4]` | ERS (4.6) |
| `fuelMassKg`, `fuelToFrontAxleM`, `fuelHeightM` | üzemanyag (4.4); a W06 `massKg` értéke üzemanyag nélküli |

A felület száraz szorzója **nincs** a felsorolásban: azt a W06 a saját `g_felület` tagjában már alkalmazza; itt megismételve füvön és rázókövön négyzetesen hatna.

**Semleges beállítás:** közepes keverék, `T_f = T_k = T_opt`, `w = 0`, 0 kg üzemanyag-többlet, 0. sérülésszint, és a hő-, kopás-, fogyasztás-, fékhő-, sérülés- és ERS-szorzó 0. A nullás szorzó nélkül a feltétel teljesíthetetlen: élő hőmodell mellett a gumi már az első fékezésnél elhagyja az optimumot, és a szorzó nem 1. Nullával szorzott változásnál viszont az állapot bitre áll (`T + 0 = T`), minden szorzó pontosan 1, minden többlet pontosan 0. A kifogyás feltétele ezért `üzemanyag = 0 és fogyasztás-szorzó > 0` — különben a semleges, üres tank leállítaná a motort. Ilyenkor a W06 arany manőver-jelentései és az állapot-hash **W06-os mezőinek rész-hash-e** bitre változatlanok — ez regressziós feltétel (SC-NEUTRAL). A teljes hash nem vethető össze, mert az új modulok mezőivel bővül (W02 4.8 mező-nyilvántartása).

**Helyük a lépésben** (a W02 4.1 rögzített sorrendje):

| Hely | W10-feladat |
|---|---|
| 2. versenybíró | box-állapotgép az előző lépés helyzetéből; szolgáltatás alatt a hajtás tiltása |
| 3. AI | taktika, hibamodell, stratégia |
| 4. segédek | boxkorlátozó, boxutca-kormányzás (a játékosnak és az AI-nak ugyanaz) |
| 5. időjárás, felület | környezeti bemenet: levegő- és pályahőmérséklet, vízhűtés, „nedves pálya" jelzés; a W13-ig állandó: 25 °C, 35 °C, 0, hamis |
| 6. gumi és járműfizika | a módosítók összeállítása az előző lépés állapotából → W06-lépés → hő, kopás, üzemanyag, fékhő, ERS léptetése a most kapott csúszási teljesítményből |
| 8. kapuk, idő, rangsor | DRS-érzékelővonal, boxvonalak, boxutcai büntetések, kék zászló |
| a 8. hely utáni eseménykézbesítés | sérülés az ütközés-eseményekből; a következő lépéstől hat |

### 4.2. Gumi-hőmodell

Kerekenként két hőmérséklet: futófelület (`T_f`) és karkasz (`T_k`).

```
P_be    = c_cs · P_cs + k_g · F_z · |v_x|                 [W]    P_cs: a W06 csúszási teljesítménye (W06 4.5), c_cs a gumiba jutó hányada
P_lev   = (h₀ + h₁·|v_x|) · (T_f − T_levegő)              [W]    a hűlés a sebességgel nő
P_pálya = (k_p + k_víz) · (T_f − T_pálya)                 [W]    levegőben lévő keréknél 0; k_víz a W13-ig 0
P_vez   = k_v · (T_f − T_k)                               [W]
dT_f/dt = s_hő · (P_be − P_lev − P_pálya − P_vez) / C_f   [K/s]  s_hő: a szabálycsomag hő-szorzója, 0 vagy 1
dT_k/dt = s_hő · (P_vez − h_k · (T_k − T_levegő)) / C_k   [K/s]
μ_hő    = max( 0,75 ; 1 − a · ((T_f − T_opt)/ablak)² )    [–]    az optimumon pontosan 1
```

| Kiinduló érték | |
|---|---|
| `c_cs`, `k_g` | 0,6; 0,0045 |
| `h₀`, `h₁`, `k_p`, `k_v`, `h_k` | 5 W/K; 0,5 W/K per m/s; 10 W/K; 55 W/K; 3 W/K |
| `C_f`, `C_k` | 700 J/K; 3000 J/K |
| `a`; ablak (lágy / közepes / kemény) | 0,18; 48 / 55 / 62 K |
| felszerelt új készlet és rajt | `T_f = T_k` = 70 °C (gumimelegítő) |
| korlát mindkét hőmérsékletre | −40 … 250 °C |

**Ellenőrző pont:** `P_cs` = 4000 W, `F_z` = 3500 N, `v_x` = 45 m/s → `P_be` = 3109 W, állandósult `T_f` = 104,5 °C, `T_k` = 100,4 °C. 70 °C-ról indulva ugyanitt a szorzó átlaga az 1., 2. és 3. 72 másodperces körben 0,980; 0,995; 0,998 — ez a bemelegedés. A leggyorsabb időállandó 6,0 s, az explicit lépés 1/120 s-on ezért biztosan stabil; a korlát a hibás bemenet ellen van, nem az integrátor ellen. A környezeti hőmérsékletek a lépés 5. helyéről jönnek, így a W13 csak értéket ad (pályahőmérséklet, `k_víz`), képletet nem módosít.

### 4.3. Kopás és keverékek

A kopás a csúszási munkával arányos; a tapadás-szorzó a küszöbig enyhén, utána meredeken csökken („szakadék"):

```
dw/dt   = s_kopás · k_kopás · P_cs · f_hő(T_f)               [1/s]   w: 0 új … 1 elkopott (felső korlát 1); k_kopás [1/J]
f_hő    = min( 3 ; 1 + 0,02 · max(0 ; T_f − T_opt − 10) )    [–]     túlmelegedéskor a kopás gyorsul; az optimumon pontosan 1
μ_kopás = 1 − k₁ · min(w, w_sz) − k₂ · max(0, w − w_sz)      [–]     w_sz: a szakadék helye
```

| Keverék (`id`) | Optimum (°C) | Alaptapadás (közepeshez képest) | Tervezett élettartam a szakadékig | Kör az `apex-test`-en | Szakadék `w_sz` | `k₁` / `k₂` |
|---|---|---|---|---|---|---|
| Lágy (`soft`) | 100 | +1,5% | 48 km (kb. 12 kör 4 km-es pályán) | 14 | 0,70 | 0,050 / 0,65 |
| Közepes (`medium`) | 105 | 0 | 80 km (kb. 20 kör) | 24 | 0,75 | 0,040 / 0,60 |
| Kemény (`hard`) | 110 | −1,5% | 128 km (kb. 32 kör) | 38 | 0,80 | 0,033 / 0,55 |
| Átmeneti (`inter`) | 75 | nedvesen érvényes (W13) | — | — | — | — |
| Esőgumi (`wet`) | 60 | nedvesen érvényes (W13) | — | — | — | — |

Az élettartam km-ben értendő, az `apex-test`-en, GT3-mal, 100%-os AI-val, 1× kopásnál, a **legkopottabb** keréken: 4 km-es pálya ebben a sprintben nincs, és a kilométerenkénti csúszási munka pályánként eltér. A `k_kopás` ezért nem becsült szám: `w_sz / (élettartam · kilométerenkénti csúszási munka)`, ahol a munkát az SC-STINT méri. Az értékek kiinduló célok; a hangolás a 7. fejezet etap-szcenárióival történik, és a szabálycsomag kopás-szorzója (0 / 1× / 2×) skálázza. A gumigörbe adatai a W06 `data/tires/` fájljaiban maradnak, a keverék csak szorzót ad rájuk. A keverékek listája egyetlen adatfájl (`data/tires/compounds.json`); a box, az AI és a HUD ennek azonosítóit használja, új keverék kódmódosítás nélkül vehető fel.

### 4.4. Üzemanyag, fékhő

**Üzemanyag:** tömeg kg-ban; a fogyasztás a motor pillanatnyi teljesítményével arányos; a tömeg és a tömegközéppont a töltöttséggel változik; kifogyáskor a motor leáll (4.1).

```
ṁ = s_üa · (b₀ + b_e · P_motor) / 3600                       [kg/s]   b₀ [kg/h], b_e [kg/kWh], P_motor [kW] a főtengelyen
induló + tankolt − elfogyasztott − maradék = 0 (± 1 g)       a tankolás tagja nélkül a mérleg az első kiálláskor megbukna
```

Ellenőrző szám: `b_e` = 0,27 kg/kWh, 370 kW → 27,8 g/s; 55%-os átlagos terheléssel 72 s-os körön 1,1 kg. A tankolás a tank befogadóképességénél megáll.

**Fékhő:** tárcsánként egy hőmérséklet; a fékezési teljesítményből nő, a sebességgel arányosan hűl:

```
dT_d/dt = s_fék · ( c_d · (T_fék·|ω| − P_vissza) − (h₀ + h₁·|v|) · (T_d − T_levegő) ) / (m_d · c)       [K/s]
fakulás = 1, ha T_d ≤ T₁;  lineárisan csökken a legkisebb értékig T₂-nél;  fölötte állandó               [–]
```

`T_fék` a ténylegesen ható nyomaték (a `brakeScale` és a fakulás után), `P_vissza` az ERS által elvett rész (4.6). Blokkolt keréknél `ω = 0`: a hő a gumiba megy, nem a tárcsába. GT3 kiinduló értékek (a `main` adatfájljából): `m_d·c` = 3900 J/K, `c_d` = 0,9, `T₁` = 560 °C, `T₂` = 760 °C, legkisebb szorzó 0,65. A hőmérséklet a megjelenítés (izzás, W14) és a HUD forrása.

### 4.5. Sérülés

Forrás: a W06 ütközés-eseményei (hely, impulzus). Három részrendszer, szintekkel (0–3):

| Részrendszer | Hatás | Kiváltó |
|---|---|---|
| Aerodinamika | leszorítóerő csökken, légellenállás nő | elöl/hátul érkező ütés |
| Futómű | az érintett kerék összetartása elállítódik (állandó kormányeltérés), a sarok tapadása csökken | oldalról érkező ütés; alváz-leérés vagy ütközőre futó kerék a küszöb fölötti normálerővel (a W06 rázókő-eseményt nem ad) |
| Motor/hűtés | teljesítménycsökkenés | erős frontális ütés |

A szint az impulzusból (N·s) osztályonkénti küszöbtáblával adódik, a 0. szint hatása pontosan 1, illetve 0. A szint csak nőhet; csökkenteni a boxban lehet. A küszöbök és a hatások adatok (`data/vehicle-systems.json`); a szabálycsomag szerint ki / csökkentett / teljes (az impulzus szorzója 0 / 0,5 / 1). A boxban javítható, időköltséggel; a javítási idő részrendszerenként és szintenként **egy** táblában áll.

Kiinduló hatások az 1. / 2. / 3. szinten: `CdA` ×1,05 / 1,11 / 1,18, `ClA` ×0,93 / 0,84 / 0,72; a hypercar végsebessége ettől a W06 4.9 teljesítménymérlegéből 1,4 / 3,1 / 4,8%-kal csökken (334 → 329 / 324 / 318 km/h). A GT3-on az 1. szint **nem** látszik a végsebességen, mert azt a legfelső fokozat leszabályozása adja (285–298 km/h, a teljesítménykorlát sérülten is 299) — a hatást ezért teljesítménykorlátos osztályon kell mérni.

### 4.6. ERS és DRS

- **DRS (formula-osztály):** a pályaadat új, nem kötelező `drs` blokkja érzékelő- és aktiválási zónákat tartalmaz (`detectionSM`, `startSM`, `endSM`); a két kontrollpálya célegyenese kap egyet-egyet. A versenybíró az érzékelővonalnál dönt: engedélyezett, ha a vonalon **közvetlenül előtte áthaladt** autó — a körhátrányos is — legfeljebb 1,0 másodperce ment át; tiltva az első két körben, sárga zászló alatt és nedvesnek jelzett pályán. A döntés a zóna végéig él. Aktiváláskor a W06 aero-módosítója érvényesül; fékezésre, a zóna végén és közben kiadott sárga zászlóra záródik.
- **ERS (formula és hypercar):** körönkénti kiadható energiakeret, visszatöltés fékezéskor; a hypercar-osztályban csak 120 km/h fölött ad nyomatékot. A keret, a töltés és a kiadás valós állapot:

```
P_ki     = min( P_ki,max ; kérés · P_ki,max ; E/Δt ; a körkeret maradéka/Δt )              [W]
T_kerék  = min( η_ki · P_ki / max(|ω|, ω_min) ; T_max ) / n_hajtott                         [N·m]   ω_min nélkül állóhelyzetben P/ω végtelen
P_vissza = min( P_vissza,max ; Σ T_fék·|ω| a hajtott tengelyen ; (E_max − E)/(η_be·Δt) )    [W]
dE/dt    = η_be · P_vissza − (a ténylegesen leadott teljesítmény) / η_ki                    [W]
```

  A visszatöltött teljesítmény a hajtott tengely fékhőjéből hiányzik (4.4), a teljes fékezőnyomaték nem változik — energia nem keletkezik. A körkeret a célvonalon újul meg, a boxutcában is.
- **Kezelés:** `F` a DRS, bal Shift az ERS (W07 4.9), az `InputFrame` gombbitjein. Az AI ugyanezt a két bitet adja: a DRS-t az engedélyezett zóna elején nyitja, az ERS-t kanyarkijáraton és támadáskor kéri, a körkeretet a kör végéig beosztva.
- A HUD csak a tényleges állapotot mutatja; a tiltás okát rövid szöveggel közli (pl. „DRS tiltva: sárga zászló").
- Az árkád jellegű „lökéshullám"-bónusz **nem kerül át**.

### 4.7. Boxutca és kiállás

A boxutca a pályaadat része (W05 4.1 `pitLane`): bejárati vonal, sebességkorlátos zóna, gyorssáv, boxhelyek, kijárati záróvonal és visszasoroló sáv. A sebességkorlát **egyetlen** forrása a pályaadat (a kontrollpályákon 60 km/h = 16,67 m/s); a szabályadatban csak a tűrés és a büntetés áll.

**Kiállás-állapotgép autónként** — a sorrend kötött, átugrani nem lehet:

| Állapot | Belépés feltétele | Mi történik |
|---|---|---|
| `Közelítés` | érvényes boxkérés, és az autó a fékpontnál van | áthúzódás a box oldalára, fékezés a korlátig |
| `Korlátozó` | a bejárati vonal átlépése | sebesség ≤ korlát a zóna kezdetétől, haladás a gyorssávban; boxkérés nélkül is ez az állapot (áthajtás) |
| `Várakozás` | a saját boxhely foglalt, a várakozóhelye szabad (ha az is foglalt: áthajtás) | állás a boxhely várakozóhelyén, a gyorssávon **kívül** |
| `Megállás` | a boxhely szabad, 25 m-en belül | állás a boxhelyen ±0,5 m hosszában, ±0,3 m oldalt, < 0,1 m/s; tűrésen kívül nincs szolgáltatás, a helyzet javítható; 8 m-nél nagyobb túlhaladás: elszalasztott kiállás, áthajtás, új kérés a következő körre |
| `Szolgáltatás` | állás a tűrésen belül | a lenti idők; hajtás tiltva (`driveScale` = 0), fék behúzva |
| `Elengedés` | a szolgáltatás kész | a hajtás a szabad gyorssávig tiltva marad, a játékosé is |
| `Kihajtás` | elengedve | sebesség ≤ korlát a zóna végéig, visszasoroló sáv |

**Fékpont:** `s_fék = (v² − v_korlát²) / (2 · 0,8 · a_fék) + 20 m`, a W09 sebességprofil-burkának lassulásával. Példa: 287 km/h, 13,4 m/s² → 284 + 20 m; állandó 150 m-rel az autó 202 km/h-val érné el a zónát.

**Elengedés:** a gyorssávban **mozgó** (> 0,5 m/s) autók közül egyik sem ér 2,0 s-on belül a boxhely vonalába (60 km/h-nál 33 m), és előre 15 m szabad. 7 m/s²-es indulásnál így legalább 8 m rés marad. A várakozó, a boxban álló és a megálló autó **nem** számít akadálynak: ha számítana, a boxra váró autó a boxban állót, az pedig a várakozót tartaná vissza — ez a holtpont.

**Várakozóhely:** a boxsávban, a saját és az előző boxhely között félúton; ehhez `boxköz ≥ 2 · (autóhossz + 1,0 m)` kell (GT3: 11,4 m; hypercar: 12 m; formula: 13,4 m). A kontrollpályák mostani 12 m-es boxköze a formulának kevés, a hypercarnak éppen elég; a T-W10-06 mindkettőn 14 m-re állítja (legalább 10 boxhellyel, W05 4.9). Ha egy pályán kevesebb, ott várakozás nincs: a foglalt boxhoz érkező autó áthajt, és a következő körben tér vissza.

**Miért nem alakulhat ki holtpont:** (1) boxhelyenként egyszerre egy autó, és legfeljebb `⌈autók / boxhelyek⌉` jut egy helyre; (2) a gyorssávban senki nem áll meg, csak az előtte haladót követi; a kijáratnál nincs megállás; (3) a várakozó csak a boxban állóra vár, az pedig véges szolgáltatásra és legfeljebb 19 elhaladó autóra, amelyek egyenként legfeljebb 3 s-ra foglalják le az elengedési rést. **Holtpont a mérésben:** az autó szolgáltatáson kívül állva (< 0,5 m/s) többet vár, mint a boxhelyét foglaló autó hátralévő szolgáltatási ideje + 60 s (≥ 19 · 3 s).

| Szolgáltatás | Idő |
|---|---|
| Kerékcsere | 2,5–3,5 s (osztály és szabálycsomag szerint, kis seedelt szórással) |
| Tankolás | a kért mennyiség / töltési sebesség (kiinduló 3 kg/s) |
| Javítás | részrendszerenként és szintenként (4.5) |

A szolgáltatások párhuzamossága a szabálycsomag adata (alap: tankolás, majd kerékcsere és javítás együtt).

**Büntetések** (a W09 büntetés-listáján, adatként): sebességtúllépés a zónában 0,3 m/s tűrés fölött, epizódonként egyszer 5 s + 1 s minden m/s-ért; a kijárati záróvonal átlépése 5 s; elmaradt kötelező kiállás: a pályán mért boxveszteség 1,2-szerese — ennél kisebb büntetésnél a kihagyás volna a jobb stratégia.

**Kapcsolat a versenybíróval és az állapotgéppel:**

- a boxutcán áthaladó autó kapuja a W05 4.7 boxági kapusávja: a célvonal a boxban is zárja a kört, a kiállás köre érvényes;
- a boxutcában álló vagy haladó autóra nem fut a W09 pályaelhagyás- és beragadás-figyelése, és az AI `recover` és `reverse` állapota sem léphet be: a boxutca a pályahatáron kívül van, a szolgáltatás pedig 10 s-nál hosszabb állás is lehet, ezért kivétel nélkül mind jelezne;
- a játékos autója a bejárati vonalnál `ENTER_PIT`, a kijáratinál `EXIT_PIT` eseményt ad a lépés végén (W02 4.4); a `RACE_FINISHED` a boxban is érvényes;
- események a hangnak (W18) és a futamnaplónak: `PitEntered`, `PitServiceStarted`, `PitServiceCompleted` (szolgáltatásonként), `PitReleased`, `PitExited`, `PitMissed`, `PitSpeeding`.

**Játékos:** kézzel hajt be; választható segédek: automata sebességkorlátozó, automata kormányzás a boxutcában — a W07 segédláncának végére fűzött két új segéd, a boxutca adatát a létrehozásukkor kapják. A box-adatmodell (keverék, üzemanyag-mennyiség, javítás igen/nem, a várható állásidő becslése) itt készül, a képernyő a W17-ben; a választás naplózott parancs (`SetPitRequest`), hogy a visszajátszásban is megjelenjen.

### 4.8. AI v2: előzés, védekezés, hibák

**Előzés-tervező** (minden negyedik lépésben, a rajtszám szerint eltolva: `(tick + rajtszám) mod 4 = 0`; a W09 4.4 egyszerű előzés-indítását váltja fel, a biztonságos sebesség, a kikerülés, az oldalfoglaltság és a viselkedés-állapotok maradnak): három jelölt ív — ideális, bal és jobb eltolás. Mindegyikre 2,5 másodperces előrejelzés: (1) megvalósíthatóság: pályaszélesség a jövőbeli helyeken, faltávolság, autószélesség + ráhagyás; (2) konfliktus a közeli autók előrejelzett helyével; (3) költség = időveszteség + kockázat, ahol az időveszteség a **forgalom nélküli** célsebességhez mért — követés közben a zárási sebesség nulla, abból előzés soha nem indulna. Elköteleződés hiszterézissel: legalább 1,0 s-ig tartja a választott ívet; indításhoz legalább 0,20 s előny kell, megszakítás 0,03 s alatt.

**Biztonsági megszakítás:** ha a tartott ív megvalósíthatatlanná válik (hely szűkül, konfliktus), az 1,0 s-os tartás **nem** érvényes: az AI lassít és besorol az elöl haladó mögé; a másik oldalra 1,0 s-on belül akkor sem vált. A megszakítás okkal kerül a futamnaplóba.

**Egymás mellett:** ha a kanyar bejáratánál az átfedés a kocsi hosszának több mint fele, a másik autó és a pálya széle között legalább autószélesség + 0,3 m helyet hagy. Visszatérés az ideális ívre csak akkor, ha **mögötte** (a megelőzött autó orráig) és előtte is legalább egy autóhossznyi hézag van, és a hátsó hézag 1,0 s-on belül nem fogy el. A csak előre néző szabály a megelőzött autó orra elé vágna.

**Védekezés:** ha a támadó 0,5 másodpercen belül van az egyenesen, egyenesenként **egyszer** válthat ívet a fékezési zóna előtt, és csak olyan oldalra, ahol nincs átfedés; cikázás és fékezés alatti irányváltás nincs.

**Hibamodell:** seedelt, ritka események kanyarbejáratonként egy dobással. Alapvalószínűség 1,4% (100%-os képesség) és 5,5% (90%-os) között lineárisan; nyomás alatt (0,4 másodpercen belül követő autó 10 s-nál tovább) háromszoros.

- *Kissé késői fékezés:* a kanyar végéig a célsebesség a **100%-os profil** 103–106%-a; ez az egyetlen hely, ahol a W09 4.4 `min(1, …)` korlátja nem érvényes. A profil a gyorsulás-burok 96%-át használja (W09 4.3), ezért a kért oldalgyorsulás a határt 2–8%-kal lépi túl → kisodródás. A saját, csökkentett célsebességhez mérve a 90%-os AI-nál semmi nem látszana: `(0,90 · 1,06)² = 0,91`.
- *Elrontott csúcspont:* 0,8–1,8 m-rel szélesebb ív.

Hiba nem indul, ha 1,2 s-on belül elöl vagy a kocsi mellett autó van, vagy a külső íven a falig 3 m-nél kevesebb a hely — így előzési lehetőséget teremt, de nem okoz ütközést.

**Gumi, üzemanyag és sérülés tudatossága:** az AI a saját állapotát „műszerfalról" olvassa: pontosan azokat a kerekített értékeket, amelyeket a HUD mutat (hőmérséklet egész °C, kopás egész %, üzemanyag 0,1 kg, sérülésszint). A tapadás-szorzót **nem** kapja meg; ezekből, a keverék nyilvános adatával becsüli (`m`). A kanyarsebességet és a fékezést ehhez igazítja:

```
D       = ½ · ρ_lev · ClA · v² / (m_autó · g)             a leszorítóerő és a súly aránya a profil v sebességénél
v_új    = v · √( m / (1 + D · (1 − m)) )                  kanyarsebesség-minták; D = 0 esetén √m
a_új(v) = m · a_fék(v), m · a_gyors(v)                     ezzel fut újra egy hátra- és egy előremenet (W09 4.3)
```

A puszta `√m` leszorítóerő mellett hibás, mert a kisebb sebességnél a leszorítóerő is kisebb: formulánál 80 m/s-on, 10% tapadásvesztésnél `√m` 0,949, a helyes szorzó 0,864 — a gyökös AI 7%-kal a határ fölött menne a kanyarba. Döntött kanyarban a képlet az óvatos oldalra tér el, mert a dőlés segítsége nem függ `m`-től. Újraszámolás, ha `m` legalább 0,01-ot változott, legfeljebb félkörönként. A `data/ai/speed-profiles/` fájljai nem változnak: az autónkénti, előre lefoglalt futásidejű másolat skálázódik. Üzemanyaghiánynál gázelvétellel takarékoskodik.

**Kék zászló:** a versenybíró adja annak az autónak, amely mögött 1,0 s-on belül egy legalább egy körrel előrébb járó halad; a lekörözött autó a következő egyenesben lehúzódik az ívről.

**Amit az AI a versenyállapotból kap:** a W09 4.4 listája (fázis, sárga szektorok, saját várt kapu, célba érés), és ehhez csak a hátralévő körök száma, a saját kék zászlója, DRS-engedélye és boxállapota. Helyezést és különbséget továbbra sem.

**Azonos kezelés** (a W09 4.4 óta, itt megőrizve): az AI vezetői parancsa ugyanazon az `InputFrame`-kvantáláson (W07 4.2) és segédláncon megy át, mint a játékosé, a játékosnak is választható segédcsomaggal. Az új DRS- és ERS-kérés is az `InputFrame` bitje, a boxkérés pedig ugyanaz a `SetPitRequest` parancs; ha az AI ezeket más úton adná, az SC-IDENT hash-egyezése nem teljesülhetne.

**Rejtett gumiszalag nincs.** Legfeljebb egy, a beállításokban látható „adaptív nehézség" kapcsoló vezethető be (alapból ki), amely futamok **között** állítja a képességszintet — futam közben soha.

**Mérési fogalmak** (az *érintés* és a *beragadás* a W09 4.5 szerint; a beragadás a boxutcában nem számol, mert egy 40 kg-os tankolás 13 s állás): *előzés* — helycsere a pályán (nem boxkiállásból, nem büntetésből), amely két egymást követő kapun fennmarad; *érintés nélküli* — a pár között a helycsere előtti és utáni 3 s-ban nincs érintés.

### 4.9. Stratégia-AI

- **Előzetes terv:** a futamhosszból és a keverékekből egy egyszerű modell (köridő a keverék és a gumi kora szerint + a kiállás időköltsége) adja a legkisebb összidejű tervet. A kiállás időköltsége pályánként számított: `L_zóna / v_korlát − L_zóna / v_pálya + lassítás és gyorsítás + szolgáltatás` (az `apex-oval` 700 m-es zónáján 42 s − 11 s + kb. 5 s + 3 s ≈ 39 s).
- **Futam közbeni kiváltók:** a kopás a szakadék előtt 1 körre; a sérülés becsült hátralévő időveszteségénél olcsóbb a javítás; időjárás-váltás (W13 kampó); az üzemanyag 1,0 környi tartalék alá esne.
- **Szórás:** a kiállási kör seedelt, ±1–2 körös eltolással, hogy a mezőny ne egyszerre álljon ki; a boxfoglaltság ellenőrzése a behajtás előtt. Ha a saját körében már 6 autó behajtott, a kiállás egy körrel tolódik, kivéve, ha a gumi a szakadékon túl van, vagy az üzemanyag nem elég.

### 4.10. Szabály-adatok és a HUD-adatszerződés bővítése

`data/race/rules.json` új mezői: hő-, kopás-, fogyasztás-, fékhő- és ERS-szorzó, sérülésszint, kötelező kiállás és büntetése, DRS engedélyezése. A boxutca-sebességkorlát **nem** itt van, hanem a pályaadatban (4.7). „Könnyű": minden rendszer-szorzó 0, sérülés ki (ez a 4.1 semleges beállítása); „Normál": 1×, csökkentett sérülés; „Szigorú": 1×, teljes sérülés (a W09 4.1 három csomagja, új oszlopok nélkül, új sorokkal). A boxadatok (`data/race/pit.json`) és a járműrendszerek adatai (`data/vehicle-systems.json`) sémával validáltak.

A pillanatkép autóblokkjának új mezői:

| Mező | Fogyasztó |
|---|---|
| keverék; kerekenként futófelület- és karkasz-hőmérséklet, kopás | W17, W14 (kopott futófelület), AI |
| üzemanyag (kg), fogyasztás körönként, becsült hátralévő körök | W17, AI |
| fékhő kerekenként | W14 (izzás), W17 |
| ERS-keret, üzemmód (kiad / tölt / áll); DRS-állapot (elérhető / aktív / tiltva) és a tiltás oka | W17 |
| sérülésszint részrendszerenként, az érintett kerék és oldal | W14, W17 |
| box-állapot, a szolgáltatás hátralévő ideje, sebességkorlát, a korlátozó jele, távolság a boxhelyig, megállási hiba (± m), kiállások száma | W17, W18 |
| kék zászló | W17 |

**Szabály:** a szerződés minden mezőjéhez tartozik egy teszt, amely megnevezi a szimulációs forrást, és bizonyítja, hogy a forrás változása a mezőt is változtatja (W10-G5). Mezőlista és tesztlista eltérése bukás. A mezők lépésenként frissülnek; a HUD a saját ütemében (gyors elemek ≤ 30 Hz, a többi 10 Hz) olvassa őket.

### 4.11. Költségvetés

| Elem | Korlát (D-REF) | Melyik keretből |
|---|---|---|
| Hő, kopás, üzemanyag, fékhő, ERS, sérülés autónként lépésenként | ≤ 5 µs | a W06 ≤ 40 µs-os autónkénti keretéből: mag + rendszerek együtt ≤ 40 µs |
| Előzés-tervezés tervenként | ≤ 40 µs | az AI ≤ 15 µs-os keretéből: lépésenként a mezőny negyede (5 autó) tervez, átlag 10 µs autónként |
| AI kormányzás, sebesség, tudatosság lépésenként | ≤ 5 µs | ugyanonnan |
| Box-állapotgép, DRS, zászlók 20 autóra lépésenként | ≤ 10 µs | a közös ≤ 0,2 ms-ból (W09 4.7) |
| Stratégia- és profil-újratervezés | ≤ 200 µs összesen, legfeljebb 10 lépésre szeletelve (≤ 20 µs / lépés), egyszerre egy autó, autónként legfeljebb félkörönként egyszer | ugyanonnan |
| Teljes lépés 20 autóval | ≤ 1,3 ms | 20 × (40 + 15) µs + 0,2 ms |

Az eltolás nélkül mind a 20 autó ugyanabban a lépésben tervezne: 20 × 40 = 800 µs, ami a lépés AI-keretének (300 µs) 2,7-szerese. A közös rész: segédek 100 + bíró 20 + pillanatkép 20 + W10 30 = 170 µs; 30 µs marad az éles telemetriára. A lépésben 0 allokáció.

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. A W06 magja nem módosítható: az új rendszerek a `VehicleModifiers` mezőin át hatnak, semleges beállításban a W06 arany-jelentései bitre változatlanok. Az AI ugyanazokat a rendszereket használja; rejtett előny tilos. A meglévő váz (2.2) kiindulás: ami a 4. fejezet tesztjein átmegy, marad. Sorrend: előbb a T-W10-01…07, lezárva a W10-G6 semlegességi részével, csak utána a T-W10-08…11 — így a futam-hash változása egyértelműen az AI-é.

**T-W10-01 — Gumi-hőmodell**
Cél: 4.1 módosító-összeállítója és 4.2. Lépések: két hőmérséklet kerekenként; hőbevitel a csúszási teljesítményből (W06 `slipPowerW`); hűlés levegő, pálya és karkasz felé; környezeti bemenet; tapadás-szorzó; szabálycsomag-szorzó; bekötés a lépés 6. helyére. Elfogadás: a 4.2 ellenőrző pontja ±0,5 °C-on belül; a leggyorsabb időállandó 6,0 s ± 5%; semleges beállításban a szorzó bitre 1 és SC-NEUTRAL zöld; 10⁶ lépés seedelt véletlen bemenettel: 0 nem véges érték, a hőmérséklet a korlátok között.

**T-W10-02 — Kopás, keverékek, etap-hangolás**
Cél: 4.3. Lépések: kopásintegrál; egyetlen keverék-adatfájl sémával, validált `string` azonosítókkal; szakadék; a kilométerenkénti csúszási munka mérése, `k_kopás` számítása; hangolás az etap-szcenárióval. Elfogadás: a W10-G2 kopásintegrálja; a szakadék köre keverékenként 14 / 24 / 38, ± 15%, az AI v1-gyel csak a szakadékig futtatva. A köridő-görbe (W10-G1) a T-W10-09 után zárul: az AI v1 a kopott gumihoz nem igazítja a sebességét, ezért a szakadék után kicsúszna. Egy próbakeverék kizárólag adatfájlból felvehető, és a box, az AI és a HUD-szerződés elfogadja.

**T-W10-03 — Üzemanyag és fékhő**
Cél: 4.4. Lépések: tömeg és tömegközéppont változása; fogyasztás; kifogyás; fékhő és fakulás. Elfogadás: mérleg-teszt tankolással együtt (± 1 g); GT3, `apex-test`: +60 kg üzemanyaggal a kör 0,2–1,5 s-mal lassabb (becslés: 0,4 s, 12.4); kifogyás után a hajtónyomaték 0, semleges beállításban soha; W10-G2.

**T-W10-04 — Sérülésmodell és javítás**
Cél: 4.5. Lépések: ütközés-események feldolgozása a kézbesítési helyen; szintek és hatások adatként; egy javítási tábla; javítás. Elfogadás: SC-DMG — hypercar 1., 2. és 3. aero-szinttel: a végsebesség a 4.5 szerinti 1,4 / 3,1 / 4,8%-kal csökken (± 1 százalékpont); GT3 80 km/h-s, 30°-os falérintése legalább 1. szintet ad; javítás után minden szorzó bitre 1.

**T-W10-05 — ERS és DRS**
Cél: 4.6. Lépések: nem kötelező `drs` blokk a pályaadat-sémában (`schemaVersion` 1 → 2, migrációs megjegyzéssel; az 1-es fájl olvasható marad, DRS nélkül); zóna mindkét kontrollpályára; engedélyezési logika a versenybíróban; energiakeret és visszatöltés; tiltási okok; az AI DRS- és ERS-kérése. Elfogadás: egységtesztek: a négy tiltási eset (1,0 s-on kívül, első két kör, sárga zászló, nedves pálya jelzése), fékezésre és zónavégen zárás; ERS-mérleg: `ΔE = η_be·∫P_vissza dt − ∫P_ki dt` 0,1%-on belül; a tárcsák hőbevitele a visszatöltött energiával kisebb; hypercar 120 km/h alatt 0 N·m.

**T-W10-06 — Boxutca, kiállás-állapotgép, büntetések**
Cél: 4.7. Lépések: a kontrollpályák boxköze 14 m-re; állapotgép; számított fékpont; megállási tűrés; szolgáltatás-idők; elengedési feltétel; boxfoglaltság, várakozóhely-szabály és áthajtás; büntetések; boxági kapuk, a W09 figyeléseinek kivétele; `ENTER_PIT` / `EXIT_PIT`; események. Elfogadás: egységtesztek minden átmenetre; 30 s-ig a boxhelyen álló autóra 0 sárga zászló, pályaelhagyás- és beragadás-jelzés; a kiállás köre érvényes; W10-G3.

**T-W10-07 — Box-adatmodell és játékos-segédek**
Cél: 4.7 játékos-oldala. Lépések: választások adatmodellje; `SetPitRequest` parancs a naplóban; állásidő-becslő; automata korlátozó és boxutca-kormányzás (két új segéd a W07 láncának végén). Elfogadás: szkriptelt játékos kiállása mind a négy segéd-kombinációval: megállás a tűrésen belül; bekapcsolt korlátozóval 0 túllépés, nélküle 60 → 65 km/h-s áthaladás pontosan egy büntetés; a becsült és a tényleges állásidő eltérése ≤ 0,5 s; a naplóból visszajátszott kiállás hash-e azonos.

**T-W10-08 — Előzés-tervező és védekezés**
Cél: 4.8 első három pontja. Lépések: jelöltek és előrejelzés, autónként eltolt ütemben; költségfüggvény; hiszterézis és biztonsági megszakítás; egymás melletti térhagyás; visszatérés két irányú hézag-ellenőrzéssel; egylépéses védekezés. Elfogadás: SC-DEFEND; a futamnaplóban 1,0 s-on belüli ívváltás csak biztonsági megszakítás okával; megelőzött autó az orra elé vágva: 0 eset (visszatéréskor a hátsó hézag ≥ egy autóhossz).

**T-W10-09 — Hibamodell, tudatosság, kék zászló**
Cél: 4.8 többi része. Lépések: seedelt hibaesemények; nyomás-mérés; kerekített műszerfal-bemenet; profil-skálázás a 4.8 képletével; lehúzódás. Elfogadás: 20 seed, összesen legalább 3200 kanyarbejárat egyedül haladó autóval: a hibák aránya 100%-os képességnél 0,8–2,0%, 90%-osnál 4,3–6,7% (± 3 szórás); kopott gumival (`m` = 0,90) a formula hibamentes köre mindkét kontrollpályán négykerekes pályaelhagyás nélkül; a becsült szükséglet 96%-ával induló AI takarékoskodva, kiállás nélkül is célba ér (20 kör); a lekörözött autó nem tartja fel a körözőt 3 s-nál tovább egyenesben; W10-G1.

**T-W10-10 — Stratégia-AI**
Cél: 4.9. Lépések: tervező; kiváltók; szórás; foglaltság-ellenőrzés. Elfogadás: SC-RACE-20x20 — minden autó legalább egyszer kiáll; a tényleges és a tervezett kör eltérése ≤ 3, vagy a napló megnevezi a kiváltót; egyetlen körre legfeljebb 8 kiállás esik; szintetikus adatokon a terv összideje megegyezik a teljes kipróbálással kapott legkisebbel.

**T-W10-11 — Hosszú futamok, mérleg-jelentés, adatszerződés**
Cél: a 7. fejezet szcenáriói, 4.10. Lépések: a DRS-, ERS- és boxkérés a közös parancsúton; szcenáriók, a hosszúak a napi ütemezett futásba felvéve; kiegyensúlyozási jelentés (köridők, előzések, érintések, kiállások); szabály-adatok; a HUD-szerződés forrás-tesztjei; új arany-hash-ek. Elfogadás: QG-AI-01 (kiegészítve), QG-SIM-01, W10-G4, W10-G5.

## 6. Kódminőségi elvárások

- Minden részrendszer (hő, kopás, üzemanyag, fékhő, ERS, sérülés) külön modul, a járműállapot saját blokkjával; a W06 lépése csak a `VehicleModifiers`-t olvassa.
- A semleges beállítás kódban nem különleges ág: a nullás szabálycsomag-szorzókból (4.1) adódik, hogy minden szorzó 1.
- A `VehicleModifiers`-t egyetlen modul írja; két rendszer ugyanarra a mezőre csak szorzattal hathat, ott, egy helyen.
- Az AI nem olvas olyan állapotot, amelyet a játékos műszerfala nem mutat (a saját autójáról), és a többi autóról csak helyzetet, sebességet, méretet és a boxutcában tartózkodás tényét. A bemenete nem tartalmazza, melyik autó a játékosé.
- A szabályok, küszöbök, szolgáltatás-idők, keverék-paraméterek adatok, mértékegységgel.
- Lefedettség az új modulokon ≥ 85% sor, ≥ 75% ág (QG-CODE-02); QG-CODE-03 korlátai érvényesek.

## 7. Tesztterv

**1. Statikus:** típus, lint, adat-sémák (keverékek, szabályok, box, járműrendszerek, DRS-zónák); a W06 magfájljainak hash-e változatlan.

**2. Egységtesztek**
- Hőmodell: a 4.2 ellenőrző pontja, felmelegedés, hűlés; haranggörbe szimmetriája és alsó korlátja; hőmérleg: `∫(P_be − P_lev − P_pálya) dt − ∫h_k·(T_k − T_levegő) dt = C_f·ΔT_f + C_k·ΔT_k` 0,1%-on belül.
- Kopás: monotonitás; szakadék helye; a szabálycsomag szorzója; a kopásintegrál egyezik a naplózott csúszási munkából számolttal (0,1%).
- Üzemanyag: mérleg tankolással; tömegváltozás hatása a tengelyterhelésre; kifogyás; 0 kg semleges beállításban.
- Fékhő: M-BRK-200 alatt a tárcsák hőbevitele / `c_d` + légellenállás + gördülés + csúszási munka + motorfék = a mozgási energia (haladó + forgó) csökkenése, 2%-on belül (12.4); fakulás küszöbe; blokkolt kerék tárcsája nem melegszik.
- Sérülés: küszöbök; szint nem csökken javítás nélkül; javítás.
- DRS/ERS: a négy tiltási eset; keret-kimerülés; ERS-mérleg; álló kerék (`ω` = 0) véges nyomatékot ad.
- Box-állapotgép: minden átmenet; fékpont 287 és 242 km/h-ról; megállás a tűrésen kívül (nincs szolgáltatás), túlhaladás; foglalt boxhely várakozóval és foglalt várakozóhellyel; az elengedés várakozó autó mellett is megtörténik; sebességtúllépés; célvonal a boxban.
- Tervező: megvalósíthatóság szűk pályán; hiszterézis; biztonsági megszakítás; visszatérés mögötte lévő autóval; egylépéses védekezés; `v_új` képlete `D` = 0; 0,47; 2,05 és `m` = 0,90 mellett 0,949; 0,927; 0,864.
- Stratégia: szintetikus adatokon a várt optimális terv.

**3. Determinisztikus szcenáriók** (mind száraz, `dry` körülménnyel, rögzített seedlistával)

| Jel | Beállítás | Elfogadás |
|---|---|---|
| SC-STINT | egy AI (100%), GT3, közepes keverék, `apex-test`, 30 kör, repülő rajt, kopás 1×, fogyasztás 0 | a 12.2 négy száma a sávban |
| SC-COMPOUNDS | ugyanez lágy (18 kör), közepes (30), kemény (46) keverékkel | a 4–6. kör átlaga lágy < közepes < kemény, szomszédonként ≥ 0,15 s; a szakadék köre 14 / 24 / 38, ± 15% |
| SC-FUEL | GT3, 20 kör, fogyasztás 1× | a stratégia-AI 3. kör végi becslése és a futamtáv tényleges fogyasztása közt ≤ 3% |
| SC-RACE-20x20 | mindkét kontrollpálya, kopás 2×, kötelező kiállás, hiba bekapcsolva | mind célba ér; 0 beragadt, 0 visszahelyezett; boxutcai sebességtúllépés 0; ≥ 10 pályán végrehajtott helycsere; az érintés és az előzés a QG-AI-01 szerint |
| SC-DEFEND | két GT3, `apex-test`, képesség 1,00 a 0,97 mögött, 1,0 s-ról, 10 kör, 20 seed | legalább 16-ban érintés nélkül megelőz |
| SC-PIT-50 | 20 autó, `apex-oval`, 4 kör, 10 boxhely, boxonként két autó, a stratégiai szórás és a torlódás-szabály kikapcsolva: mindenki ugyanabban a körben áll ki; 50 seed | holtpont 0; sebességtúllépés 0; mind a 20 autó kiszolgálva célba ér |
| SC-DMG | T-W10-04 szerint | T-W10-04 szerint |
| SC-IDENT | a W09 SC-RACE-SAME bővítése: 20 autós, 5 körös futam 2× kopással, üzemanyaggal és egy kiállással; egy AI-autó `InputFrame`-sora és boxkérései a játékos parancsútján visszajátszva, ugyanazon a rajtszámon, ugyanazzal a segédcsomaggal | minden tickben azonos hash a teljes mezőny jármű- és versenyállapotára (az AI belső állapota nélkül, mert a visszajátszott autónak nincs) |
| SC-NEUTRAL | a W06 minden manővere és az M-FPS semleges beállításban, a teljes W10-lépéssel | az összesítők és a W06-os rész-hash bitre azonosak az arannyal |

*Miért 30 kör és miért az `apex-test`:* a közepes gumi szakadéka 80 km-nél van. A 25 körös etap az oválon 68 km: a szakadék soha nem látszana. Az oválon ráadásul a formula végig teljes gázon megy, a keverékek különbsége 0,02 s alatt marad. *Miért 3% a tempókülönbség:* 0,3 s/körös előny az `apex-test` leghosszabb egyenesén 0,07 s-ot, azaz 5 m-t ad; ennyiből szélárnyék nélkül nincs előzés (12.4).

*Futtatás:* PR-on SC-NEUTRAL, SC-IDENT, SC-DMG és az SC-PIT-50 első 5 seedje; naponta minden, a `02_…` 4.3 pontja szerint.

**4. Integráció:** teljes futam az alkalmazás állapotgépén át, kiállással, büntetéssel, célba éréssel: `Racing` → `ENTER_PIT` → `Pit` → `EXIT_PIT` → `Racing` → `Finished`; külön eset: `RACE_FINISHED` a `Pit` alatt.

**5. Böngészős füstteszt:** 20 autós, 4 körös futam gyorsított időben kiállásokkal; 0 `console.error`, 0 nem kezelt hiba.

**6. Képernyős és teljesítményteszt (D-REF):** a boxutca telített állapota (10 autó egyszerre) — képkockaidő a QG-PERF-01 küszöbeivel (p50 ≤ 12, p95 ≤ 16,7, p99 ≤ 25 ms); a kamera-invariáns (QG-STAB-03) a boxutcában; a 4.11 mikro-mérései.

**7. Kézi próba (a tulaj):** egy 10 körös futam kopással: kiállás kézi behajtással; a `02_…` 7.4 futamlapján: a köridők romlása követi-e a kijelzett kopást (igen/nem), az AI okozta kilökések száma (0), beragadás a boxban (0), megjegyzés. Tájékoztató, a kapukat nem helyettesíti.

## 8. QA-kapuk

**Belépési kapuk:** W09 kilépési kapui PASS (a D-REF gépet kérő W09-G5 lehet dokumentált HOLD); a W06 4.13 módosítói léteznek, semlegességi tesztjük zöld; a W05 validátora mindkét kontrollpálya boxutcáját elfogadja.

**Kilépési kapuk:**

| Kapu | Mérőszám | Küszöb | Mérés | Bizonyíték |
|---|---|---|---|---|
| QG-AI-01 (kiegészítve) | SC-RACE-20x20 mindkét kontrollpályán; SC-DEFEND | 0 beragadt, 0 visszahelyezett, minden kör érvényes; érintés ≤ 1,5 / autó (átlag); érintés nélküli előzés ≥ 80%; ≥ 10 pályán végrehajtott helycsere; SC-DEFEND ≥ 16/20 | `npm run gate -- QG-AI-01 --sprint W10 --scenario SC-RACE-20x20 --track apex-oval`, majd `--track apex-test`; `npm run gate -- QG-AI-01 --sprint W10 --scenario SC-DEFEND` | `game/evidence/W10/QG-AI-01/<szcenárió>/` (futamnapló, összesítő) |
| QG-SIM-01 | a hosszú futam (SC-RACE-20x20) tickenkénti hash-e | bitre azonos három futásban és 30/60/144 FPS-nél | `npm run gate -- QG-SIM-01 --sprint W10 --scenario SC-RACE-20x20 --track apex-oval` | `game/evidence/W10/QG-SIM-01/` |
| QG-CODE-02 | lefedettség az új `sim/tire`, `sim/vehicle`, `sim/race`, `sim/ai`, `sim/assist` modulokon, külön ítélve | ≥ 85% sor, ≥ 75% ág | `npm run gate -- QG-CODE-02 --sprint W10` | `game/evidence/W10/QG-CODE-02/` |
| QG-REG-01 | a 9. fejezet tételes listája | minden korábban PASS kapu újra PASS | `npm run gate -- all` | `game/evidence/W10/QG-REG-01/` |
| W10-G1 | etap-görbe és keverék-sorrend | SC-STINT: a 12.2 mind a négy száma a sávban; SC-COMPOUNDS: lágy < közepes < kemény köridőben (≥ 0,15 s), fordítva élettartamban (14 / 24 / 38 kör ± 15%) | `npm run gate -- W10-G1 --track apex-test --car gt3` | `game/evidence/W10/W10-G1/` (köridő-sorok) |
| W10-G2 | megmaradási mérlegek, sérülés | üzemanyag ± 1 g tankolással együtt; gumi-hőmérleg és kopásintegrál 0,1%-on belül; fékhő energiamérlege 2%-on belül; ERS 0,1%; SC-FUEL ≤ 3%; SC-DMG a T-W10-04 sávjaiban | `npm run gate -- W10-G2` | `game/evidence/W10/W10-G2/` |
| W10-G3 | boxutca | SC-PIT-50: holtpont 0; AI-sebességtúllépés 0; 50 × 20 autó kiszolgálva célba ér | `npm run gate -- W10-G3` | `game/evidence/W10/W10-G3/` (seedenkénti tábla) |
| W10-G4 | nincs rejtett AI-előny | SC-IDENT: 0 eltérő tick; SC-RACE-NOBAND (W09, szellem-játékossal és szerepcserével) az új AI-val is PASS; a `sim/ai` bemenetében 0 játékos-jelző mező | `npm run gate -- W10-G4` | `game/evidence/W10/W10-G4/` |
| W10-G5 | élő HUD-adatok | a 4.10 mezőinek 100%-ához forrás-teszt; hiányzó vagy fölös teszt 0 | `npm run gate -- W10-G5` | `game/evidence/W10/W10-G5/` (mező–forrás–teszt tábla) |
| W10-G6 | semlegesség és költség | SC-NEUTRAL bitre azonos; a 4.11 táblázat teljesül, 0 allokáció | `npm run gate -- W10-G6`; a költség: `npm run gate -- W10-G6 --profile D-REF` | `game/evidence/W10/W10-G6/` |

CI-ben kiadható minden sor, kivéve a W10-G6 költség-részét és a QG-REG-01 hardveres részét: ezek csak D-REF-en ítéletek, addig NOT RUN, és a sprint HOLD. A hosszú szcenáriók a napi ütemezett futásban mennek; a kapu bizonyítéka ugyanannak a buildnek a teljes készlete, a PR rövidített készlete nem elég. A seedlista a szcenárió adatában rögzített; utólag seedet cserélni vagy bukó seedet kihagyni nem lehet.

## 9. Nulla-regresszió ellenőrzőlista

Minden korábban PASS kapu a jelölt builden újrafut és PASS marad (`npm run gate -- all`, QG-REG-01); a korábban HOLD vagy NOT RUN sorok állapota nem romolhat:

- [ ] W01: QG-CODE-01, QG-BUILD-01, QG-STAB-01, W01-G1…G5.
- [ ] W02: QG-SIM-01, QG-SIM-02, QG-CODE-02, QG-CODE-03, W02-G1…G4.
- [ ] W03: QG-STAB-01, QG-STAB-02, QG-STAB-04, QG-PERF-01, W03-G1…G6.
- [ ] W04: QG-LOAD-02 (asset-rész), QG-LEGAL-01, QG-MEM-02, W04-G1…G5.
- [ ] W05: QG-CODE-02, QG-RACE-01 (infrastruktúra), QG-STAB-02, W05-G1…G6 — a DRS-blokk miatt mindkét kontrollpálya újravalidálva, a geometria hash-e változatlan.
- [ ] W06: QG-SIM-01 (M-FPS, SC-FIELD-20), QG-HAND-01 (fizikai szint), QG-HAND-02, QG-HAND-03, QG-CODE-02, W06-G1…G6; a W06-G4 a W10-rendszerekkel együtt is ≤ 40 µs.
- [ ] W07: QG-HAND-01, QG-HAND-04, W07-G1…G6 — a két új box-segéd kikapcsolva; a próbák telemetriája tickre változatlan.
- [ ] W08: QG-STAB-02, QG-STAB-03, W08-G1…G5; a QG-STAB-03 a boxutcában, álló és haladó autóval is (≥ 0,30 m, belső felülettől ≥ 0,15 m).
- [ ] W09: QG-AI-01 (SC-RACE-20x5, SC-RACE-SAME), QG-RACE-01 (1–5. eset elutasítva, 6. elfogadva), QG-SIM-01, QG-CODE-02, W09-G1…G5; a W09-G3 hibamentes körön mérve.

Arany-referenciák:

- [ ] **A W06 arany manőver-jelentései semleges beállításban bitre változatlanok** (SC-NEUTRAL).
- [ ] **A T-W10-01…07 után** az SC-RACE-20x5 futamnapló-hash-e a W09 szabálycsomagjával és minden rendszer-szorzóval 0-n bitre azonos a W09 aranyával: a rendszerek bekötése nem változtat a futamon. (A DRS-blokk és a boxköz miatt a sütött pálya hash-e változik, ezért a sebességprofilok fejléce újragenerálandó; a sebességminták bitre azonosak maradnak.)
- [ ] **A T-W10-08…11 után** ugyanez a hash szándékosan megváltozik (új tervező, hibamodell, tudatosság): külön arany-PR, előtte/utána jelentéssel (köridők, helycserék, érintések). „Változatlan hash" az új AI mellett teljesíthetetlen követelmény volna.
- [ ] Új arany-referenciák: SC-STINT és SC-COMPOUNDS köridő-sora; SC-RACE-20x20 futamnapló-hash-e pályánként. A keverék-, szabály- vagy AI-adat változása viselkedésváltozás.
- [ ] A pályaadat-séma 1 → 2 verzióemelése (DRS-zónák) migrációs megjegyzéssel; az 1-es verziójú fájl továbbra is betölt. Az U03 átváltója ismeretlen sémaverziónál megáll: a változás az U03 felé jelentve, a `drs` blokkot figyelmen kívül hagyhatja.
- [ ] A `selftest:gates` bővült: fali óra és `Math.random` a boxlogikában; játékos-jelző a `sim/ai` bemenetében; a `VehicleModifiers` írása az összeállítón kívül; HUD-mező forrás-teszt nélkül.
- [ ] A legacy tiltott útvonalai érintetlenek (W01-G3).

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| Túlmelegedési visszacsatolás: kevesebb tapadás → több csúszás → több hő | elszálló hőmérséklet, elvesző tapadás | korlátok a hőmérsékletre; alsó tapadás-korlát (0,75); 10⁶ lépéses véletlen bemenet (T-W10-01) |
| A kiegyensúlyozás sok iterációt kíván | elhúzódó sprint | célértékek táblában; a hangolás adatfájlban, szcenárió-jelentéssel; a finomhangolás a W19-ig folytatható, de a W10-G1 és a QG-AI-01 sávjai már itt teljesülnek |
| Az előzés-tervező túl óvatos vagy túl agresszív | unalmas vagy ütközéses futam | két mért mutató (helycserék ≥ 10, érintések ≤ 1,5) a QG-AI-01-ben; a ráhagyások adatok |
| A boxutca geometriája pályánként eltér | holtpont egy új pályán | a boxköz-szabály (4.7) betöltéskor ellenőrzött, kisebb köznél áthajtás várakozás helyett; az SC-PIT-50 minden új pályára fut (W15, W16) |
| A semlegesség megsérül egy „apró" módosítással | a W06 kapui csúsznak | SC-NEUTRAL minden PR-on fut |
| Túl sok rendszer egy sprintben | minőségromlás | két részben halad: (a) T-W10-01…07 rendszerek — W10-G2, -G3, -G6; (b) T-W10-08…11 AI és stratégia — QG-AI-01, QG-SIM-01, W10-G1, -G4, -G5; a sprint akkor zárható, ha mindkettő kész |
| Az AI élettartam-becslése (kerekített kopás) eltér a valóditól | kiállás a szakadék után | a kiváltó 1 kör tartalékkal él; SC-RACE-20x20 naplója megnevezi az okot |

**Visszaállás:** minden új rendszer a szabálycsomagban kikapcsolható adat szinten (ez **nem** kill-switch: a kikapcsolt állapot a „Könnyű" szabálycsomag része, tesztelt és támogatott konfiguráció). Lépések:

1. Hibás hangolás: a `compounds.json`, `vehicle-systems.json`, `pit.json`, `rules.json` vagy az AI-paraméterfájl előző változatának visszaállítása (egy PR), utána W10-G1 és W10-G2.
2. Hibás rendszer: az alapértelmezett szabálycsomag „Könnyű"-re állítása a `rules.json`-ban; a futam ezzel a W09 fizikáját adja, amit az SC-NEUTRAL bizonyít.
3. Hibás AI v2: a T-W10-08…11 PR-jeinek visszavonása (`git revert`); az AI v1 és a W09 arany-hash-ei újra érvényesek. A T-W10-01…07 érintetlen marad, ezért fontos a sorrend.
4. Hibás DRS-séma: a kontrollpályák 1-es verziójú fájljai visszaállíthatók, a betöltő mindkettőt olvassa.
5. Ellenőrzés mindegyik után: `npm run gate -- all --sprint W09` PASS.

## 11. Leadandók és Definition of Done

**Leadandók:** módosító-összeállító; hő-, kopás-, üzemanyag-, fékhő-, ERS- és sérülésmodulok; keverék-, járműrendszer-, box- és szabály-adatfájlok sémával; DRS/ERS logika és zónák; a két box-segéd; kiállás-állapotgép és box-adatmodell; előzés-tervező, hibamodell, stratégia-AI; hosszú futamok szcenáriói; kiegyensúlyozási jelentés; a HUD-adatszerződés forrás-tesztjei; `game/evidence/W10/` kapunkénti `result.json` fájlokkal.

**Amit a szomszéd sprintek innen vesznek át:** W13 — a környezeti bemenet helye (levegő- és pályahőmérséklet, `k_víz`, „nedves pálya" jelzés), a `muScale` víz-tényezője, a stratégia időjárás-kiváltója; W14 — sérülésszintek, fékhő, kopás; W17 — a 4.10 mezői, `SetPitRequest`, az állásidő-becslő; W18 — a 4.7 boxeseményei; W15, W16 — SC-PIT-50, SC-RACE-20x20, a boxköz-szabály; W20 — a boxkérés parancsnapló-bejegyzése; U03, U05 — a pályaséma 2-es verziója, a box-állapotgép és időadatai.

**Kész, ha:**

- [ ] a T-W10-01…11 lezárva, bizonyítékkal;
- [ ] QG-AI-01 (kiegészítve), QG-SIM-01, QG-CODE-02, QG-REG-01, W10-G1…G6 **PASS**, a sprint saját buildjéhez kötött bizonyítékkal (a `main` korábbi, build-azonosító nélküli `result.json`-ja nem számít);
- [ ] a 2.2 táblázat S-01…S-09 sora lezárva;
- [ ] a 9. fejezet listája kipipálva;
- [ ] a `plans/README.md` állapottáblája frissítve.

## 12. Függelék

### 12.1. Típusvázlatok

```ts
interface TireThermalState { surfaceTempC: number; carcassTempC: number; wear: number; }  // wear: 0…1

type CompoundId = string;   // validált: létezik a data/tires/compounds.json-ban; nem zárt felsorolás

interface CompoundParams {
  readonly id: CompoundId;
  readonly optimumTempC: number; readonly windowC: number; readonly bellCoeff: number;
  readonly baseGripScale: number;
  readonly wearRatePerMJ: number; readonly cliffAt: number;       // cliffAt: 0…1
  readonly wearSlopePreCliff: number; readonly wearSlopePostCliff: number;
}

/** A szabálycsomag rendszer-szorzói; mind 0 = semleges beállítás (4.1). */
interface SystemScales {
  thermal: 0 | 1; wear: number; fuel: number; brakeHeat: 0 | 1; ers: 0 | 1; damageImpulse: number;
}

/** A lépés 5. helyéről; a W13-ig állandó. */
interface TireEnvironment {
  airTempC: number; trackTempC: number; waterCoolingWPerK: number; declaredWet: boolean;
}

interface DamageState { aero: 0 | 1 | 2 | 3; suspension: 0 | 1 | 2 | 3; engine: 0 | 1 | 2 | 3; }

type PitPhase = 'none' | 'approach' | 'limiter' | 'waiting' | 'stop' | 'service' | 'release' | 'exit';

interface PitRequest { compound: CompoundId | null; fuelKg: number; repair: boolean; }   // null: nincs kerékcsere

/** A vezető (AI) saját állapota, a HUD kerekítésével. */
interface OwnDashboard {
  tireTempC: Wheel4; tireWearPct: Wheel4; compound: CompoundId;      // egész °C, egész %
  fuelKg: number; fuelPerLapKg: number; damage: DamageState; ersEnergyPct: number;
}

interface OvertakePlan {
  line: 'ideal' | 'left' | 'right';
  committedUntilTick: number;
  costSec: number; risk: number;
  abortReason: 'none' | 'no-room' | 'conflict';                       // biztonsági megszakítás (4.8)
}
```

### 12.2. Az etap-görbe elvárt alakja

```
köridő
  ^
  |\                                  /   ← szakadék a küszöb után
  | \__                           __/
  |    \_________________________/        ← plató, enyhe lineáris romlással
  +----------------------------------> kör
   1–2. kör: bemelegedés
```

A szcenárió négy számot ellenőriz (SC-STINT: GT3, közepes, `apex-test`, 30 kör, repülő rajt, fogyasztás 0). A várt értékek a 12.4 kvázistacionárius becsléséből valók, a sáv a modellhibát fedi:

| Szám | Várt | Sáv |
|---|---|---|
| az 1. kör többlete a leggyorsabb körhöz | 0,5 s | 0,2–1,2 s; a 2. köré ≤ 0,4 s |
| plató meredeksége (a 4. körtől a szakadék előtti körig, egyenes illesztése) | 0,035 s/kör | 0,01–0,08 s/kör |
| a szakadék kezdő köre (a legkopottabb kerék `w` ≥ `w_sz`) | 24 | 21–27 |
| a szakadék utáni meredekség (a kezdő kört követő 3 kör, egyenes illesztése) | 0,6 s/kör | 0,3–1,2 s/kör, és ≥ 5 × a plató |

Repülő rajt kell, mert állórajtnál az 1. kör többletének nagyobb része a gyorsítás, nem a hideg gumi. A fogyasztás azért 0, mert a fogyó tömeg (kb. −0,007 s/kör) a romlás egy részét elfedné.

### 12.3. A legacy megfelelői

| Legacy megoldás | Új megoldás |
|---|---|
| gombnyomásos box-képernyő a célegyenesben | valódi boxutca, kiállás-állapotgép, sebességkorlát |
| sérülés egy kijelzett százalékként, a kinematikus modell szorzóin | három részrendszer szintekkel, a W06 módosítóin át, az AI-ra is |
| hő- és kopásképlet a kinematikus modellen | hő a csúszási munkából, szorzó a gumimodell csúcstapadásán |
| dekorációs HUD-értékek | minden mezőhöz forrás-teszt |
| gumiszalag | azonos rendszerek; legfeljebb futamok közti, látható adaptív nehézség |
| árkád „lökéshullám"-bónusz | nem kerül át |

### 12.4. Levezetések és ellenőrző számok

| Mennyiség | Számítás | Eredmény |
|---|---|---|
| Állandósult futófelület-hőmérséklet (4.2) | 3109 W = 27,5·(T − 25) + 10·(T − 35) + (55·3/58)·(T − 25) | 104,5 °C |
| Kopás körönként, közepes, `apex-test` | 0,75 / (80 km / 3,384 km) | 3,2% |
| Köridő érzékenysége a tapadásra, GT3, `apex-test` | kvázistacionárius köridő-becslés a középvonalon, W06 4.9 adataival | −1% → +0,27 s; ±1,5% → ∓0,40 s |
| Köridő érzékenysége a tömegre | ugyanaz | +10 kg → +0,07 s |
| Kanyarsebesség kopott gumival | `m·μ·(g + k·v_új²) = v_új²/R`, `k = ρ·ClA/(2m)`; ebből `v_új/v = √(m/(1 + D(1 − m)))` | GT3 70 m/s: `D` 0,47 → 0,927; formula 80 m/s: `D` 2,05 → 0,864 |
| Fékút a boxbejáratig | (79,7² − 16,7²) / (2 · 0,8 · 13,4) | 284 m |
| Rés az elengedés után | 2,0 s · 16,7 m/s + 16,7²/(2·7) − 16,7·(16,7/7) − 4,7 m | 8,8 m |
| Előzés 0,3 s/körös előnnyel | 0,4% sebességtöbblet az `apex-test` 1 km-es gyorsító szakaszán | 0,07 s ≈ 5 m |
| Előzés 0,03 képességkülönbséggel | ugyanott, kb. 2,2 s/kör előny | 0,51 s ≈ 39 m; kell: 24 m követési hézag (W09 4.4: 3 m + 0,3 s · 70 m/s) + egy autóhossz = 29 m |
| Fékhő-mérleg hibája | GT3, 200 → 0 km/h, félimplicit lépés 1/120 s, 2,06 MJ | 0,3%, a 2%-os kapun belül |
| Hibaarány szórása | √(p·(1 − p)/3200) | p = 1,4%: 0,21 százalékpont; 5,5%: 0,40 |

A köridő-becslés egyszerűsített (állandó tapadási tényező, középvonal), ezért csak irányt és nagyságrendet ad; a kapu a szimuláció mért értékét ítéli meg.
