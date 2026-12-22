# W10 — AI v2 és stratégia: előzés, védekezés, box, gumi, üzemanyag, sérülés

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | Web |
| Előfeltétel | W09 kilépési kapui (versenybíró, AI v1) |
| Érintett könyvtárak | `game/src/sim/tire/**` (hő, kopás), `game/src/sim/vehicle/**` (csak új részrendszerek: üzemanyag, fékhő, sérülés — a mag érintése nélkül), `game/src/sim/race/**` (box, szabályok), `game/src/sim/ai/**` (taktika, stratégia), `game/data/**`, `game/tests/**` |
| Tiltott területek | a legacy; a W06 gumimodell- és integrátor-képleteinek módosítása (a új rendszerek **szorzókon és kampókon** át hatnak) |
| Kapcsolódó hibák | DEF-018, DEF-040 (dekorációs HUD-értékek) |
| Kapcsolódó kapuk | QG-AI-01 (kiegészítve), QG-SIM-01; sprintkapuk: W10-G1…G6 |
| Átvett elemek | a legacy gumi-optimum hőmérsékletei és a kopási „szakadék" gondolata kiinduló értékként; a boxkiállás szolgáltatás-listája |
| Közös szabályok | `plans/KOZOS_ALAP.md`, `plans/SPRINT_TERKEP.md` W10 szakasza; a kézikönyv 6.2 és 10.3 pontja |

## 1. Cél és eredmény

**Cél:** valódi versenyhelyzetek és stratégia — úgy, hogy a HUD-on megjelenő minden érték (gumihő, kopás, üzemanyag, fékhő, sérülés, ERS, DRS) mögött **működő rendszer** álljon, és az AI ugyanezekkel a rendszerekkel éljen, előny nélkül.

**Mérhető eredmények:**

1. Egy gumikészlet etapja a várt alakú köridő-görbét adja (bemelegedés, plató, romlás, „szakadék"), a keverékek tempó- és élettartam-sorrendje helyes.
2. Húszautós, húszkörös futam kopással: az AI kiáll a boxba, a boxutcában nincs holtpont és nincs sebességtúllépés, nulla beragadt autó.
3. Az előzések legalább 80%-a érintés nélküli; az érintések száma autónként legfeljebb 1,5 húsz kör alatt.
4. Az AI parancsait a játékos helyén visszajátszva bitre azonos állapot adódik — az AI-nak nincs rejtett előnye.
5. A HUD-adatszerződés minden mezőjéhez megnevezhető a szimulációs forrás.

**Nem cél:** HUD és boxstratégia-képernyő megjelenítése (W17); időjárás-függő stratégia (W13 — a kampó elkészül); defekt és lapos folt (későbbi bővítés, ADR-rel).

## 2. Kiinduló állapot

- **A boxkiállás képernyő, nem pályarész.** A legacy saját leírása: [ARCHITECTURE.md:95] `- A boxkiállás a célegyenesben érhető el (B gomb), külön boxutca-ív nincs.` — a „kiállás" egy gombnyomásra megjelenő menü, miközben a mezőny tovább megy.
- **A gumi-adatok duplikálva élnek, képletként:** [index.html:4546] `const OPT = { soft: 102, medium: 108, hard: 112, inter: 74 };` és ugyanez másik néven: [index.html:4815] `const OPT_TEMP={soft:102,medium:108,hard:112,inter:74};`. A hő- és kopásgörbe gondolata viszont jó kiindulás: [index.html:4543] `Gumi hőmérséklet: optimum-görbe` és [index.html:4561] `Kopás: lineáris + "cliff" 75% felett`.
- **A sérülés rádióüzenet és egy százalék:** [index.html:39628] `radio("Falérintés! Sérülés "+Math.round(p.damage*100)+"%. Boxban javítható (B).");}` — a fizikai hatása a kinematikus modell szorzóin át érvényesül.
- **Az AI gumiszalaggal és külön tapadással megy:** [index.html:39836] `vTop *= 1 + clamp((-rel - 120) / 1400, -0.012, 0.018);` (DEF-018).
- **Dekorációs értékek a HUD-on** (DEF-040): a kézikönyv 10.3 pontja szerint DRS, ERS, gumihő csak akkor lehet kijelzés, ha valós adat van mögötte.

**Ami átvehető:** a keverékenkénti optimum-hőmérsékletek nagyságrendje, a „lineáris kopás + szakadék" alak, a boxszolgáltatások listája (kerékcsere, tankolás, javítás). **Ami nem:** a gombnyomásos box, az árkád „lökéshullám"-bónusz, a gumiszalag.

## 3. Hatókör

**Benne van:** gumi hő- és kopásmodell keverékekkel; üzemanyag-tömeg és fogyasztás; fékhő és fakulás; sérülésmodell és javítás; ERS- és DRS-szabályok osztályonként; boxutca-használat, kiállás-állapotgép, büntetések; box-adatmodell a játékosnak és vezetési segédek a boxutcában; AI előzés-tervező, védekezés, hibamodell, kék zászlós viselkedés; stratégia-AI; hosszú futamok szcenáriói; a HUD-adatszerződés bővítése; szabály-adatok.

**Nincs benne:** a gumimodell alapképleteinek változtatása; időjárás (W13); megjelenítés (izzó féktárcsa, sérülés-vizuál: W14; HUD: W17).

## 4. Műszaki specifikáció

### 4.1. Alapelv: szorzók és kampók

Az új rendszerek a W06 magját **nem írják át**. A gumimodell csúcstapadása egy `μ_szorzó = μ_hő(T) · μ_kopás(w) · μ_felület` tényezőt kap; a jármű tömege az üzemanyaggal változik; a fék legnagyobb nyomatéka a hőfakulás szorzóját kapja; a sérülés a paraméterek (leszorítóerő, légellenállás, kerékösszetartás, motorerő) módosítóin át hat. **Semleges beállításban** (friss, optimális hőmérsékletű gumi, rögzített üzemanyag, sérülés nélkül) minden szorzó pontosan 1, és a W06 arany manőver-jelentései bitre változatlanok — ez regressziós feltétel.

### 4.2. Gumi-hőmodell

Kerekenként két hőmérséklet: futófelület (`T_f`) és karkasz (`T_k`).

```
hőbevitel_csúszás   = |F_x · v_csúszás,x| + |F_y · v_csúszás,y|        [W]  a gumiba jutó hányaddal szorozva
hőbevitel_gördülés  = k_g · F_z · |v_x|                                 [W]
hűlés_levegő        = h(v) · (T_f − T_levegő)                           [W]  h a sebességgel nő
vezetés_f↔k         = k_v · (T_f − T_k)                                 [W]
dT_f/dt = (hőbevitel_csúszás + hőbevitel_gördülés − hűlés_levegő − vezetés_f↔k) / C_f
dT_k/dt = (vezetés_f↔k − h_k · (T_k − T_levegő)) / C_k
```

A tapadás-szorzó haranggörbe a keverék optimuma körül: `μ_hő = 1 − a · ((T_f − T_opt)/ablak)²`, alsó korláttal (0,75). Túlmelegedéskor a kopás gyorsul.

### 4.3. Kopás és keverékek

A kopás a csúszási munkával arányos: `dw/dt = k_kopás(keverék) · (csúszási teljesítmény) · f_hő(T_f)`, `w` 0–1. A tapadás-szorzó: enyhe lineáris csökkenés a küszöbig, utána meredek „szakadék".

| Keverék | Optimum (°C) | Alaptapadás (közepeshez képest) | Tervezett élettartam (4 km-es kör) | Szakadék |
|---|---|---|---|---|
| Lágy | 100 | +1,5% | kb. 12 kör | 70% kopásnál |
| Közepes | 105 | 0 | kb. 20 kör | 75% |
| Kemény | 110 | −1,5% | kb. 32 kör | 80% |
| Átmeneti | 75 | nedvesen érvényes (W13) | — | — |
| Esőgumi | 60 | nedvesen érvényes (W13) | — | — |

Az értékek kiinduló célok; a hangolás a 7. fejezet etap-szcenárióival történik, és a szabálycsomag kopás-szorzója (ki / 1× / 2×) skálázza.

### 4.4. Üzemanyag, fékhő

- **Üzemanyag:** tömeg kg-ban; a fogyasztás a motor pillanatnyi teljesítményével arányos (fajlagos fogyasztás adatként); a tömeg és a tömegközéppont a töltöttséggel változik; kifogyáskor a motor leáll. A mérleg zárt: induló − elfogyasztott − maradék = 0 (± 1 g).
- **Fékhő:** a tárcsa hőmérséklete a fékezési teljesítményből nő, a sebességgel arányosan hűl; a küszöb fölött a legnagyobb fékezőnyomaték csökken (fakulás); a hőmérséklet a megjelenítés (izzás) és a HUD forrása.

### 4.5. Sérülés

Forrás: a W06 ütközés-eseményei (hely, impulzus). Három részrendszer, szintekkel (0–3):

| Részrendszer | Hatás | Kiváltó |
|---|---|---|
| Aerodinamika | leszorítóerő csökken, légellenállás nő | elöl/hátul érkező ütés |
| Futómű | az érintett kerék összetartása elállítódik (állandó kormányeltérés), a sarok tapadása csökken | oldalról érkező ütés, rázókő nagy sebességgel |
| Motor/hűtés | teljesítménycsökkenés | erős frontális ütés |

A küszöbök és a hatások adatok; a szabálycsomag szerint ki / csökkentett / teljes. A boxban javítható, időköltséggel.

### 4.6. ERS és DRS

- **DRS (formula-osztály):** a pályaadat érzékelő- és aktiválási zónákat tartalmaz. A versenybíró az érzékelőpontnál dönt: engedélyezett, ha az előző autó 1,0 másodpercen belül van; tiltva az első két körben, sárga zászló alatt és nedves pályán. Aktiváláskor a W06 aero-módosítója érvényesül; fékezésre záródik.
- **ERS (formula és hypercar):** körönkénti kiadható energiakeret, visszatöltés fékezéskor; a hypercar-osztályban csak 120 km/h fölött ad nyomatékot. A keret, a töltés és a kiadás valós állapot.
- A HUD csak a tényleges állapotot mutatja; a tiltás okát rövid szöveggel közli (pl. „DRS tiltva: sárga zászló").
- Az árkád jellegű „lökéshullám"-bónusz **nem kerül át**.

### 4.7. Boxutca és kiállás

A boxutca a pályaadat része (W05): bejárati vonal, sebességkorlátos zóna, boxhelyek, kijárati vonal és visszasoroló sáv.

**Kiállás-állapotgép autónként:** `Közelítés` → `Korlátozó` (a zónában a sebesség ≤ a korlát) → `Megállás` (a boxhelyen ±0,5 m hosszában, ±0,3 m oldalt) → `Szolgáltatás` → `Elengedés` (csak ha a boxutca sávja szabad) → `Kihajtás`.

| Szolgáltatás | Idő |
|---|---|
| Kerékcsere | 2,5–3,5 s (osztály és szabálycsomag szerint, kis seedelt szórással) |
| Tankolás | a kért mennyiség / töltési sebesség (kg/s) |
| Javítás | részrendszerenként és szintenként |

A szolgáltatások párhuzamossága a szabálycsomag adata. **Büntetések:** sebességtúllépés a boxutcában, a kijárati vonal átlépése. **Játékos:** kézzel hajt be; választható segédek: automata sebességkorlátozó, automata kormányzás a boxutcában. A box-adatmodell (keverék, üzemanyag-mennyiség, javítás igen/nem, a várható állásidő becslése) itt készül, a képernyő a W17-ben.

**Boxfoglaltság:** egy boxhelyen egyszerre egy autó; a csapattárs (vagy ütköző foglalás) vár a boxutcában kijelölt várakozóhelyen — holtpont nem alakulhat ki (W10-G3).

### 4.8. AI v2: előzés, védekezés, hibák

**Előzés-tervező** (minden negyedik lépésben): három jelölt ív — ideális, bal és jobb eltolás. Mindegyikre 2–3 másodperces előrejelzés: (1) megvalósíthatóság: pályaszélesség a jövőbeli helyeken, faltávolság, autószélesség + ráhagyás; (2) konfliktus a közeli autók előrejelzett helyével; (3) költség = időveszteség + kockázat. Elköteleződés hiszterézissel: legalább 1,0 s-ig tartja a választott ívet; az indítás és a megszakítás küszöbe eltér, hogy a döntés ne villogjon.

**Egymás mellett:** ha a kanyar bejáratánál az átfedés a kocsi hosszának több mint fele, a másik autónak legalább autószélesség + 0,3 m helyet hagy minden irányban. Visszatérés az ideális ívre csak akkor, ha előtte legalább egy autóhossznyi hézag van.

**Védekezés:** ha a támadó 0,5 másodpercen belül van az egyenesen, **egyszer** válthat ívet a fékezési zóna előtt; cikázás és fékezés alatti irányváltás nincs.

**Hibamodell:** seedelt, ritka események a képesség és a nyomás (0,4 másodpercen belül követő autó 10 s-nál tovább) függvényében: kissé késői fékezés (a célsebesség 3–6%-os túllépése a kanyar előtt → kisodródás), elrontott csúcspont. Előzési lehetőséget teremt; biztos ütközést soha nem okoz.

**Gumi és üzemanyag tudatossága:** az AI a saját gumi- és üzemanyag-állapotát „műszerfalról" olvassa (ugyanazt, amit a játékos lát), és a célsebesség-profilt a tapadás-szorzó négyzetgyökével skálázza; üzemanyaghiánynál gázelvétellel takarékoskodik.

**Kék zászló:** a lekörözött autó egyenesben lehúzódik az ívről.

**Rejtett gumiszalag nincs.** Legfeljebb egy, a beállításokban látható „adaptív nehézség" kapcsoló vezethető be (alapból ki), amely futamok **között** állítja a képességszintet — futam közben soha.

### 4.9. Stratégia-AI

- **Előzetes terv:** a futamhosszból és a keverékekből egy egyszerű modell (köridő a keverék és a gumi kora szerint + a kiállás időköltsége) adja a legkisebb összidejű tervet.
- **Futam közbeni kiváltók:** a kopás közelít a szakadékhoz; a sérülés a küszöb fölött; időjárás-váltás (W13 kampó); üzemanyaghiány.
- **Szórás:** a kiállási kör seedelt, ±1–2 körös eltolással, hogy a mezőny ne egyszerre álljon ki; a boxfoglaltság ellenőrzése a behajtás előtt.

### 4.10. Szabály-adatok és a HUD-adatszerződés bővítése

`data/race/rules.json` új mezői: sérülésszint, kopás-szorzó, fogyasztás (ki / szorzó), kötelező kiállás, boxutca-sebességkorlát, DRS/ERS engedélyezése.

A pillanatkép autóblokkjának új mezői: keverék; kerekenként futófelület- és karkasz-hőmérséklet, kopás; üzemanyag (kg) és becsült hátralévő körök; fékhő kerekenként; ERS-keret és állapot; DRS-állapot és a tiltás oka; sérülésszintek; box-állapot és a szolgáltatás hátralévő ideje; kiállások száma. **Szabály:** a szerződés minden mezőjéhez tartozik egy teszt, amely megnevezi a szimulációs forrást (W10-G5).

### 4.11. Költségvetés

| Elem | Korlát (D-REF) |
|---|---|
| Hő, kopás, üzemanyag, fékhő, sérülés autónként lépésenként | ≤ 5 µs |
| Előzés-tervezés tervenként | ≤ 40 µs |
| Stratégia-újratervezés | ≤ 200 µs, legfeljebb körönként egyszer autónként |

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. A W06 magja nem módosítható: az új rendszerek szorzókon és kampókon át hatnak, semleges beállításban a W06 arany-jelentései bitre változatlanok. Az AI ugyanazokat a rendszereket használja; rejtett előny tilos.

**T-W10-01 — Gumi-hőmodell**
Cél: 4.2. Lépések: két hőmérséklet kerekenként; hőbevitel a csúszási teljesítményből (a W06 kampóján); hűlés és vezetés; tapadás-szorzó. Elfogadás: egységtesztek az állandósult hőmérsékletre állandó sebességnél, a felmelegedésre csúszásnál, a hűlés időállandójára; semleges beállításban a szorzó 1.

**T-W10-02 — Kopás, keverékek, etap-hangolás**
Cél: 4.3. Lépések: kopásintegrál; keverék-adatfájlok; szakadék; hangolás az etap-szcenárióval. Elfogadás: W10-G1.

**T-W10-03 — Üzemanyag és fékhő**
Cél: 4.4. Lépések: tömeg és tömegközéppont változása; fogyasztás; kifogyás; fékhő és fakulás. Elfogadás: mérleg-teszt (± 1 g); a telepakolt és az üres autó köridő-különbsége a várt irányú és nagyságrendű; W10-G2.

**T-W10-04 — Sérülésmodell és javítás**
Cél: 4.5. Lépések: ütközés-események feldolgozása; szintek és hatások adatként; javítás. Elfogadás: szcenárió: falérintés 80 km/h-val → az aero-sérülés a végsebességet a várt mértékben csökkenti; javítás után helyreáll.

**T-W10-05 — ERS és DRS**
Cél: 4.6. Lépések: zónák a pályaadat-sémában (verzióemeléssel); engedélyezési logika a versenybíróban; energiakeret és visszatöltés; tiltási okok. Elfogadás: egységtesztek: 1,0 s-os feltétel, első két kör, sárga zászló, fékezésre zárás.

**T-W10-06 — Boxutca, kiállás-állapotgép, büntetések**
Cél: 4.7. Lépések: állapotgép; megállási tűrés; szolgáltatás-idők; elengedési feltétel; boxfoglaltság és várakozás; büntetések. Elfogadás: egységtesztek minden átmenetre; W10-G3.

**T-W10-07 — Box-adatmodell és játékos-segédek**
Cél: 4.7 játékos-oldala. Lépések: választások adatmodellje; állásidő-becslő; automata korlátozó és boxutca-kormányzás (a W07 segédrétegében). Elfogadás: szkriptelt játékos kiállása mindkét segéddel és nélkülük.

**T-W10-08 — Előzés-tervező és védekezés**
Cél: 4.8 első három pontja. Lépések: jelöltek és előrejelzés; költségfüggvény; hiszterézis; egymás melletti térhagyás; egylépéses védekezés. Elfogadás: SC-DEFEND; a döntés nem vált 1,0 s-on belül.

**T-W10-09 — Hibamodell, tudatosság, kék zászló**
Cél: 4.8 többi része. Lépések: seedelt hibaesemények; nyomás-mérés; profil-skálázás gumiállapottal; lehúzódás. Elfogadás: a hibák gyakorisága a képesség szerint a megadott sávban 20 seedes futtatásban; a lekörözött autó nem tartja fel a körözőt 3 s-nál tovább egyenesben.

**T-W10-10 — Stratégia-AI**
Cél: 4.9. Lépések: tervező; kiváltók; szórás; foglaltság-ellenőrzés. Elfogadás: SC-RACE-20x20 — minden autó kiáll a terv szerint; a kiállások nem torlódnak egy körre.

**T-W10-11 — Hosszú futamok, mérleg-jelentés, adatszerződés**
Cél: a 7. fejezet szcenáriói, 4.10. Lépések: szcenáriók; kiegyensúlyozási jelentés (köridők, előzések, érintések, kiállások); szabály-adatok; a HUD-szerződés forrás-tesztjei. Elfogadás: QG-AI-01 (kiegészítve), W10-G4, W10-G5.

## 6. Kódminőségi elvárások

- Minden részrendszer (hő, kopás, üzemanyag, fékhő, sérülés) külön modul, a járműállapot saját blokkjával; a W06 lépése csak a szorzókat és módosítókat olvassa.
- A semleges beállítás kódban nem különleges ág: a szorzók természetes módon adnak 1-et.
- Az AI nem olvas olyan állapotot, amelyet a játékos műszerfala nem mutat (a saját autójáról), és a többi autóról csak helyzetet és sebességet.
- A szabályok, küszöbök, szolgáltatás-idők, keverék-paraméterek adatok, mértékegységgel.
- Lefedettség az új modulokon ≥ 85% sor, ≥ 75% ág.

## 7. Tesztterv

**1. Statikus:** típus, lint, adat-sémák (keverékek, szabályok, DRS-zónák).

**2. Egységtesztek**
- Hőmodell: állandósult érték, felmelegedés, hűlés; haranggörbe szimmetriája és alsó korlátja.
- Kopás: monotonitás; szakadék helye; a szabálycsomag szorzója.
- Üzemanyag: mérleg; tömegváltozás hatása a tengelyterhelésre.
- Fékhő: energiamérleg; fakulás küszöbe.
- Sérülés: küszöbök; javítás.
- DRS/ERS: a négy tiltási eset; keret-kimerülés.
- Box-állapotgép: minden átmenet; megállás a tűrésen kívül (nincs szolgáltatás); foglalt boxhely; sebességtúllépés.
- Tervező: megvalósíthatóság szűk pályán; hiszterézis; egylépéses védekezés.
- Stratégia: szintetikus adatokon a várt optimális terv.

**3. Determinisztikus szcenáriók**
- SC-STINT: egy autó 25 kör közepes keveréken — a köridő-görbe alakja (1–2. kör lassabb, plató, lineáris romlás, szakadék).
- SC-COMPOUNDS: lágy, közepes, kemény tempó- és élettartam-sorrendje.
- SC-FUEL: a futamtáv fogyasztása a modell 3%-án belül.
- SC-RACE-20x20 (kopás 2×, kötelező kiállás): mind célba ér; 0 beragadt, 0 visszahelyezett; boxutcai sebességtúllépés 0; a nem kiállásból eredő helycserék száma ≥ 10.
- SC-DEFEND: 0,3 s/körrel gyorsabb támadó — 20 seedből legalább 16-ban érintés nélkül megelőz a megadott körszámon belül.
- SC-PIT-50: 50 seedelt futam rajtja és kiállási hulláma — holtpont 0.
- SC-DMG: sérülés és javítás hatása.
- SC-IDENT: egy AI-autó parancsnaplója a játékos helyén visszajátszva — bitre azonos állapot-hash (W10-G4).
- SC-NEUTRAL: a W06 manőverei semleges beállításban — bitre azonosak az arany-jelentésekkel.

**4. Integráció:** teljes futam az alkalmazás állapotgépén át, kiállással, büntetéssel, célba éréssel.

**5. Böngészős füstteszt:** 20 autós futam gyorsított időben kiállásokkal; konzolhiba nincs.

**6. Képernyős és teljesítményteszt (D-REF):** a boxutca telített állapota (10 autó egyszerre) — képkockaidő; a kamera-invariáns (QG-STAB-03) a boxutcában.

**7. Kézi próba (a tulaj):** egy 10 körös futam kopással: kiállás kézi behajtással; a gumi romlása érezhető és a műszerekről követhető; az AI előz és védekezik, de nem lök ki.

## 8. QA-kapuk

**Belépési kapuk:** W09 kilépési kapui.

**Kilépési kapuk:**

| Kapu | Mérőszám | Küszöb | Mérés | Bizonyíték |
|---|---|---|---|---|
| QG-AI-01 (kiegészítve) | SC-RACE-20x20 | 0 beragadt, 0 visszahelyezett, minden kör érvényes; érintés ≤ 1,5 / autó; érintés nélküli előzés ≥ 80% | `npm run gate -- QG-AI-01 --scenario SC-RACE-20x20` | `evidence/W10/QG-AI-01/` |
| QG-SIM-01 | a hosszú futam hash-e | bitre azonos három futásban és 30/60/144 FPS-nél | `npm run gate -- QG-SIM-01` | `evidence/W10/QG-SIM-01/` |
| W10-G1 | etap-görbe és keverék-sorrend | SC-STINT alakja megfelel; lágy < közepes < kemény köridőben, fordítva élettartamban | szcenárió | `evidence/W10/W10-G1/` |
| W10-G2 | megmaradási mérlegek | üzemanyag ± 1 g; fékhő energiamérlege 2%-on belül | egységteszt | `evidence/W10/W10-G2/` |
| W10-G3 | boxutca | SC-PIT-50: holtpont 0; AI-sebességtúllépés 0 | szcenárió | `evidence/W10/W10-G3/` |
| W10-G4 | nincs rejtett AI-előny | SC-IDENT hash-egyezés; SC-RACE-NOBAND (W09) változatlanul PASS | szcenárió | `evidence/W10/W10-G4/` |
| W10-G5 | élő HUD-adatok | a szerződés minden mezőjéhez forrás-teszt | egységteszt | `evidence/W10/W10-G5/` |
| W10-G6 | semlegesség és költség | SC-NEUTRAL bitre azonos; a 4.11 táblázat teljesül | szcenárió + mikro-mérés | `evidence/W10/W10-G6/` |

## 9. Nulla-regresszió ellenőrzőlista

- [ ] W01–W09 kapui újrafuttatva PASS.
- [ ] **A W06 arany manőver-jelentései semleges beállításban bitre változatlanok** (SC-NEUTRAL).
- [ ] A W07 próbái változatlanok.
- [ ] Az SC-RACE-20x5 futamnapló-hash-e a W09 szabálycsomagjával (kopás, üzemanyag, sérülés kikapcsolva) változatlan.
- [ ] A QG-STAB-03 a boxutcában is PASS.
- [ ] Új arany-referenciák: SC-STINT köridő-sora keverékenként; SC-RACE-20x20 futamnapló-hash-e. A keverék-, szabály- vagy AI-adat változása viselkedésváltozás.
- [ ] A pályaadat-séma verzióemelése (DRS-zónák, boxhelyek) migrációs megjegyzéssel; a kontrollpályák újravalidálva.
- [ ] A legacy tiltott útvonalai érintetlenek.

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| A hőmodell instabil nagy csúszásnál | elszálló hőmérséklet, elvesző tapadás | korlátok a hőmérsékletre; alsó tapadás-korlát; fuzz-teszt |
| A kiegyensúlyozás sok iterációt kíván | elhúzódó sprint | célértékek táblában; a hangolás adatfájlban, szcenárió-jelentéssel; a tartalom finomhangolása a W19-ig folytatható |
| Az előzés-tervező túl óvatos vagy túl agresszív | unalmas vagy ütközéses futam | két mért mutató (helycserék, érintések) a kapuban; a ráhagyások adatok |
| A boxutca geometriája pályánként eltér | holtpont egy új pályán | a pályaadat-validátor ellenőrzi a várakozóhelyet és a sávszélességet; SC-PIT minden új pályára fut (W15, W16) |
| A semlegesség megsérül egy „apró" módosítással | a W06 kapui csúsznak | SC-NEUTRAL minden PR-on fut |
| Túl sok rendszer egy sprintben | minőségromlás | a sprint két részben zárható: (a) T-01…07 rendszerek, (b) T-08…11 AI és stratégia; mindkettő saját kapukkal |

**Visszaállás:** minden új rendszer a szabálycsomagban kikapcsolható adat szinten (ez **nem** kill-switch: a kikapcsolt állapot a „Könnyű" szabálycsomag része, tesztelt és támogatott konfiguráció). Hibás hangolás az adatfájl visszaállításával vonható vissza.

## 11. Leadandók és Definition of Done

**Leadandók:** hő-, kopás-, üzemanyag-, fékhő- és sérülésmodulok; keverék- és szabály-adatfájlok; DRS/ERS logika és zónák; kiállás-állapotgép és box-adatmodell; előzés-tervező, hibamodell, stratégia-AI; hosszú futamok szcenáriói; kiegyensúlyozási jelentés; a HUD-adatszerződés forrás-tesztjei; `evidence/W10/`.

**Kész, ha:**

- [ ] a T-W10-01…11 lezárva, bizonyítékkal;
- [ ] QG-AI-01 (kiegészítve), QG-SIM-01, W10-G1…G6 **PASS**;
- [ ] a 9. fejezet listája kipipálva;
- [ ] a `plans/README.md` állapottáblája frissítve.

## 12. Függelék

### 12.1. Típusvázlatok

```ts
interface TireThermalState { surfaceTempC: number; carcassTempC: number; wear: number; }  // wear: 0…1

interface CompoundParams {
  readonly id: 'soft' | 'medium' | 'hard' | 'inter' | 'wet';
  readonly optimumTempC: number; readonly windowC: number;
  readonly baseGripScale: number; readonly wearRate: number; readonly cliffAt: number;
}

interface DamageState { aero: 0 | 1 | 2 | 3; suspension: 0 | 1 | 2 | 3; engine: 0 | 1 | 2 | 3; }

type PitPhase = 'none' | 'approach' | 'limiter' | 'stop' | 'service' | 'release' | 'exit';

interface PitRequest { compound: CompoundParams['id']; fuelKg: number; repair: boolean; }

interface OvertakePlan {
  line: 'ideal' | 'left' | 'right';
  committedUntilTick: number;
  costSec: number; risk: number;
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

A szcenárió négy számot ellenőriz: a bemelegedési körök többletideje, a plató meredeksége (s/kör), a szakadék kezdő köre, a szakadék utáni romlás meredeksége.

### 12.3. A legacy megfelelői

| Legacy megoldás | Új megoldás |
|---|---|
| gombnyomásos box-képernyő a célegyenesben | valódi boxutca, kiállás-állapotgép, sebességkorlát |
| sérülés mint százalék és rádióüzenet | három részrendszer fizikai hatással |
| hő- és kopásképlet a kinematikus modellen | hő a csúszási munkából, szorzó a gumimodell csúcstapadásán |
| dekorációs HUD-értékek | minden mezőhöz forrás-teszt |
| gumiszalag | azonos rendszerek; legfeljebb futamok közti, látható adaptív nehézség |
| árkád „lökéshullám"-bónusz | nem kerül át |
