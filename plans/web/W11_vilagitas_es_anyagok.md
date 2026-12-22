# W11 — Világítás és anyagok: HDRI, kaszkádolt árnyék, expozíció, PBR mesteranyagok

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | Web |
| Előfeltétel | W03 (renderer-alap, lezárt render-ADR), W04 (asset-pipeline: textúrák, HDRI) |
| Érintett könyvtárak | `game/src/render/lighting/**`, `game/src/render/materials/**`, `game/src/render/passes/**`, `game/assets-src/**` (HDRI-k, textúrakészletek), `game/data/graphics/**`, `game/tools/materials/**`, `game/tests/**` |
| Tiltott területek | a legacy; a `sim/**`; canvasra rajzolt textúra és kódból generált „környezettérkép" a játékban |
| Kapcsolódó hibák | DEF-020, DEF-021, DEF-023, DEF-005, DEF-046 |
| Kapcsolódó kapuk | QG-VIS-02, QG-PERF-01, QG-STAB-02; sprintkapuk: W11-G1…G6 |
| Átvett elemek | a legacy napszak-presetjeinek hangulat-leírása (aranyóra, borult, éjszaka) célként; képlet és shader nem |
| Közös szabályok | `plans/KOZOS_ALAP.md`, `plans/SPRINT_TERKEP.md` W11 szakasza; a kézikönyv 8. és 9.2 pontja |

## 1. Cél és eredmény

**Cél:** fizikailag következetes fény és anyag, amely **kalibrálható**. A célképek minőségének alapja nem effekt, hanem az, hogy a fény valódi égboltból jön, az árnyék stabil és a kocsit a talajhoz köti, az aszfalt, a festék, az üveg és a gumi pedig egymástól megkülönböztethető anyag.

**Mérhető eredmények:**

1. A kalibrációs jelenet 18%-os szürke gömbje minden napszak-preseten a megadott megjelenítési tartományba esik; az arany-képek rögzítve (QG-VIS-02).
2. A kaszkádolt árnyék lassú kameramozgásnál nem „úszik" (a villódzás-mérőszám a küszöb alatt).
3. Minden anyag átmegy a paraméter-validátoron (az aszfalt nem fém, a színek fizikai tartományban).
4. A pálya közeli felületeinek legalább 95%-a megfelel a texel-sűrűség szabványnak.
5. A kontrollpálya világítással és 20 autóval a képkockaidő-költségvetésen belül marad D-REF és M-REF gépen (QG-PERF-01).

**Nem cél:** élsimítás, környezeti takarás, képernyőtéri tükröződés, bloom, köd (W12); nedves felületek (W13 — az aszfalt-anyag bemenetei előkészítve); a hős-autók és pályák végleges tartalma (W14–W16).

## 2. Kiinduló állapot

- **A környezeti fény egy rajzolt színátmenet:** [index.html:6113] `const c=document.createElement("canvas");c.width=512;c.height=256;` — ebből nem lesz hihető tükröződés a fényezésen és az üvegen (DEF-020).
- **Egyetlen, nem kaszkádolt árnyéktérkép** 40–68 m-es környezetre: [index.html:6058] `const ext=q==="high"?68:q==="low"?40:52;      // szűkebb ortho = finomabb texel`, kézi frissítés-ütemezéssel: [index.html:5110] `renderer.shadowMap.autoUpdate=false; // sprint40/29: perf29FrameTick utemezi` (DEF-021).
- **Színkorrekció a tónusleképezés után, a megjelenítési térben:** [index.html:5309] `" float mx=max(c.r,max(c.g,c.b));if(mx>1.0)c/=mx;c=max(c,vec3(0.0)); return c+(n-0.5)/255.0;}",`.
- **Expozíció-simítás védelem nélkül:** [index.html:6308] `renderer.toneMappingExposure=exposureSm;`.
- **Rajzolt textúrák és kódból épített geometria:** a fájlban 32 vászon-textúra, 782 anyag-konstruktor és 36 futásidejű shader-injekció van (DEF-023).
- **A fejlesztők saját értékelése:** [CHANGELOG.md:9] `~20-27/60, kapu 42 — nem cinematic kész.`

**A célképek közös nevezője** (a tulaj által megadott képek alapján): egyetlen, olvasható kulcsfény hosszú, lágy szélű árnyékkal; valódi égbolt-tükröződés a fényezésen; az aszfalton látható mikroszerkezet, gumicsík és nagyléptékű foltosság; a nedves és száraz felület eltérő érdessége; éjszaka helyi lámpák meleg és hideg színhőmérséklettel. Ezek mind e sprint és a W12–W13 tárgyai.

## 3. Hatókör

**Benne van:** színkezelés és HDR-lánc; tónusleképezés (ADR); expozíció; képalapú megvilágítás valódi HDRI-kből napszak-presetekkel; helyi tükröződés-szondák; nap és kaszkádolt árnyék; érintkezési árnyék; éjszakai helyi fények stratégiája (ADR méréssel); PBR mesteranyagok; texel-sűrűség szabvány és ellenőrző; anyagparaméter-validátor; hibakereső nézetek; kalibráció és arany-képek; a kontrollpálya nappali „öltöztetése" az új anyagokkal.

**Nincs benne:** utófeldolgozó effektek (W12); eső és nedvesség (W13); pálya- és autótartalom (W14–W16).

## 4. Műszaki specifikáció

### 4.1. Színkezelés és HDR-lánc

- A megvilágítás lineáris, jelenet-referált térben számolódik fél-lebegőpontos célpufferbe (W03); a megjelenítési transzformáció (tónusleképezés + sRGB) a lánc legvégén, egyszer történik.
- **Kalibrációs konvenció:** a nappali preset 1,0 expozícióján a kalibrációs jelenet 18%-os szürke gömbjének megvilágított oldala a megjelenített képen 110–128 közötti sRGB-értéket ad. A nap és az égbolt aránya a HDRI metaadatából (W04) jön, nem kézi becslésből.
- **Tónusleképezés (ADR-005):** jelöltek: filmes görbe, semleges görbe, modern, telítettséget jobban őrző görbe. Értékelés a kalibrációs jeleneten és három célkép-helyzeten: a csúcsfények lecsengése a fényezésen és az égen színeltolódás nélkül; telített világító felületek (neon, féklámpa) kezelése; a középtónusok kontrasztja. A döntés mérési képekkel az ADR-ben.
- **Színkorrekció:** pályánkénti LUT a tónusleképezés után, **korlátozott erősséggel** (a semlegeshez képest mért színeltérés felső korlátja adat). A kézikönyv 11. fejezete szerint a pálya arculata nem egy globális szűrő.
- **Expozíció:** pályánként és napszakonként kézi alapérték; választható automata korrekció ±1 fényérték tartományban, a kép közepére súlyozva, a HUD és az égbolt felső része nélkül mérve; az alkalmazkodás sebessége világosodásra és sötétedésre külön adat. Kameramód-váltáskor nincs expozíció-ugrás. A kiírt érték végességre ellenőrzött.

### 4.2. Képalapú megvilágítás

- **Források:** szabad felhasználású HDRI-k napszak-presetenként: tiszta nappal, borult, aranyóra, alkony, éjszakai város. Mindegyik licenc-bejegyzéssel a nyilvántartásban.
- **Előkészítés (W04):** előszűrt tükröződési lánc és diffúz besugárzás (kilenc együtthatós gömbi harmonikus) offline; a nap iránya és intenzitása metaadat.
- **Illesztés:** az égbolt elforgatása a nap irányához; a környezeti intenzitás a kalibrációs konvenció szerint.
- **Helyi szondák:** pályaszektoronként elhelyezett tükröződés-szondák doboz-vetítéses korrekcióval (utcaszakaszok, lelátók közti részek). Előállításuk **offline vagy a betöltés előmelegítési idejében** történik (a W03 költségkeretén belül) — verseny közben nincs jelenet-renderelés szondába. Az autók a helyzetük szerint a globális és a legközelebbi helyi szonda között kevernek.

### 4.3. Nap és árnyék

- Egy irányfény (nap vagy hold); színe és ereje a presetből.
- **Kaszkádolt árnyék:**

| Profil | Kaszkádok | Felbontás | Távolság | Szűrés |
|---|---|---|---|---|
| Ultra / magas (D-REF) | 4 | 2048² | 250 m | lágy, 5×5 |
| Közepes | 3 | 1536² | 180 m | lágy, 3×3 |
| Alacsony (D-MIN) | 2 | 1024² | 120 m | 3×3 |
| Mobil (M-REF) | 2 | 1024² | 100 m | 2×2 |

- **Stabilitás:** a kaszkádok texel-rácsra illesztve mozognak (nincs úszás kameramozgásnál); kaszkádhatárokon átmeneti sáv; az eltolás (bias) a kaszkád texelméretéből számolt.
- **Frissítés:** a közeli kaszkádok minden képkockán, a távoliak 2–4 képkockánként, **a képkocka-gráf deklarált ütemezőjével** (nem szétszórt jelzőkkel).
- **Érintkezési árnyék:** magas profilon képernyőtéri érintkezési árnyék a kocsi és a talaj között; alacsony és mobil profilon a kocsi alá vetített lágy takarás-folt. A kocsi egyik profilon sem „lebeghet".

### 4.4. Éjszakai helyi fények (ADR-006)

Mérőjelenet: 400 m-es utcaszakasz 64 lámpával, nedves aszfalt nélkül (az a W13).

- **A jelölt:** fürtözött megvilágítás sok dinamikus fénnyel, ha a választott megjelenítési út hatékonyan támogatja.
- **B jelölt:** a statikus környezetre előre sütött fénytérkép, mellette a kamerához legközelebbi legfeljebb 8 árnyék nélküli dinamikus fény, és világító felületek.

Döntés mérés alapján (D-REF p95 a költségvetésen belül; M-REF-en a B egyszerűsített változata). A pályafények a környezeti adatban szerepelnek: hely, irány, kúpszög, színhőmérséklet, erősség. **Követelmény** (a kézikönyv 9.2 pontja): a kulcsfények mellett az aszfalt a sötét zónákban is olvasható, a fénypontok nem égnek ki összefüggő fehér mezővé; a világító felület nem helyettesíti a valódi fényt ott, ahol az út olvashatósága múlik rajta.

Fényszórók: a játékos autóján két fénykúp (magas profilon az egyik árnyékkal); a mezőny autóin világító felület és az útra vetített fényfolt.

### 4.5. PBR mesteranyagok

Minden anyag paraméterezett definíció (adat + árnyaló gráf), a W04 textúrakészleteivel.

**Aszfalt (réteges):**

| Réteg | Tartalom | Lépték |
|---|---|---|
| Mikroszerkezet | alapszín, normál, érdesség csempézve | 4 m-es csempe |
| Makrovariáció | alacsony frekvenciás szín- és érdességeltérés a második UV-n | 60–120 m |
| Gumicsík | az ideális ív menti sáv maszkja a pályaadatból: sötétebb, simább | a pálya hossza mentén |
| Javítófoltok, repedések | matricák | elszórva |
| Festés | vonalak, rajthelyek, feliratok külön anyagként: más érdesség, enyhe kiemelkedés | — |
| Nedvesség-bemenetek | nedvesség- és tócsamaszk fogadása (W13 tölti fel) | — |

Tartományok (a validátor ellenőrzi): fémesség 0; a száraz aszfalt alapszínének fénysűrűsége 0,04–0,12; érdesség szárazon 0,6–0,95.

**További mesteranyagok:** festett rázókő; beton; horganyzott korlát; gumifal (alapszín 0,02–0,04, érdesség 0,85–0,95); fű (kártyás, alfa-teszttel, szélmozgással a csúcs-árnyalóban, távolban sík textúrává egyszerűsítve); kavics; üveg (áteresztés, színezés, peremfény); autófényezés (alapszín, fémpehely-réteg, lakkréteg narancshéj-normállal); karbon; abroncs (oldalfal-normál, alacsony tükröződés); féktárcsa (hőmérséklet szerinti izzás a W10 adatából); világító táblák és LED-falak; kárpit; belső műanyag.

**Texel-sűrűség szabvány:** pálya közeli felületek 512 képpont/m (LOD0), középtáv 128, távol 32. Egy eszköz az UV-kból és a textúraméretekből kiszámolja a tényleges sűrűséget, és hőtérképen mutatja; a szabványtól 2×-nél jobban eltérő felület hibalistára kerül.

**Paraméter-validátor** (egységtesztelt szabályok): nem fém anyag fémessége ≤ 0,05; alapszín a fizikai tartományban (nem világító anyagnál sRGB 30–240); érdesség ≥ 0,05; a normáltérkép lineáris színterű; az ORM csatornakiosztása helyes; **minden mező kitöltött és véges**.

**Teljes anyagleírás (DEF-046 szerkezeti kizárása).** Az anyagok egyetlen gyártófüggvényen át, teljes sémából készülnek: minden mező kötelező vagy sémában rögzített alapértékű, definiálatlan érték nem jut a megjelenítőig. Kész anyag típusának futásidejű átalakítása és mezőmásolása tilos. Irányfüggő (anizotróp) anyag — szálcsiszolt felni, karbon — csak akkor engedélyezett, ha a sémában az erősség **és** az irányszög is szerepel, és a háló érvényes tangens-térrel rendelkezik; ezt a validátor ellenőrzi.

### 4.6. Hibakereső nézetek

Csak alapszín; érdesség; fémesség; normál; takarás; csak megvilágítás (fehér alapszínnel); árnyék-kaszkádok színezve; texel-sűrűség hőtérkép; helyi szondák hatóköre. A nézetek a fejlesztői overlayről kapcsolhatók, és a pályakártyák diagnosztikájához (W15) is ezek kellenek.

### 4.7. A kontrollpálya nappali öltöztetése

Az „Apex Oval" megkapja az új aszfaltot, rázókövet, falat, füvet és a tiszta nappali presetet — ez lesz a **látvány-alapvonal**, amelyhez a későbbi pályák és az effektek hatása mérhető (a kézikönyv 11. fejezete: egységes nappal, egyértelmű rács, tiszta aszfalt).

### 4.8. Költségvetés (1080p)

| Elem | D-REF | M-REF |
|---|---|---|
| Árnyék-pass összesen | ≤ 2,5 ms | ≤ 4,0 ms |
| Érintkezési árnyék | ≤ 0,6 ms | (folt) ≤ 0,1 ms |
| Éjszakai helyi fények többlete | ≤ 2,0 ms | ≤ 3,0 ms |
| Anyagok többlete az alap-árnyaláshoz képest | ≤ 1,5 ms | ≤ 2,5 ms |
| Teljes képkocka a kontrollpályán 20 autóval | p95 ≤ 16,7 ms | p95 ≤ 33,3 ms |

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. Textúra csak a W04 csővezetékén át, licenc-bejegyzéssel kerülhet a játékba; vászonra rajzolt textúra és kódból generált környezettérkép tilos. Látvány- és teljesítményállítás csak valódi GPU-n mért adatból tehető. A sötét kép nem javítható több fénnyel vagy bloommal, ha a hiba a geometriában vagy az anyagban van.

**T-W11-01 — Színkezelés, tónusleképezés-ADR, expozíció**
Cél: 4.1. Lépések: lineáris lánc ellenőrzése; a jelöltek megvalósítása kapcsolhatóan az értékeléshez; összehasonlító képek; ADR; expozíció-rendszer kézi alapértékkel és korlátozott automatával; LUT-kampó erősségkorláttal. Elfogadás: W11-G1; az expozíció kiírt értéke mindig véges; kameraváltáskor nincs ugrás.

**T-W11-02 — Képalapú megvilágítás és napszak-presetek**
Cél: 4.2 első három pontja. Lépések: öt HDRI beszerzése és licencelése; előkészítés a W04-en át; diffúz és tükröződő komponens bekötése; égbolt-illesztés; preset-adatok. Elfogadás: W11-G2.

**T-W11-03 — Kaszkádolt árnyék**
Cél: 4.3. Lépések: kaszkádok a profil-tábla szerint; texel-illesztés; átmeneti sávok; eltolás-számítás; deklarált frissítés-ütemező; kaszkád-színező nézet. Elfogadás: W11-G3; a költség a 4.8 szerint.

**T-W11-04 — Érintkezési árnyék**
Cél: 4.3 utolsó pontja. Lépések: képernyőtéri megoldás magas profilra; vetített folt alacsony és mobil profilra; a kocsi magasságához igazodó erősség. Elfogadás: a kalibrációs jeleneten és a kontrollpályán a kocsi minden profilon a talajon „ül" (arany-kép).

**T-W11-05 — Helyi tükröződés-szondák**
Cél: 4.2 utolsó pontja. Lépések: szonda-adatmodell a pályakörnyezetben; előállítás offline eszközzel vagy az előmelegítés alatt (méréssel eldöntve); doboz-vetítés; keverés a globálissal. Elfogadás: egy próba-utcaszakaszon a kocsi fényezése a környező falakat tükrözi; verseny közben nincs szonda-renderelés (teszt figyeli).

**T-W11-06 — Éjszakai helyi fények: mérés és megvalósítás**
Cél: 4.4. Lépések: mérőjelenet; mindkét jelölt mérése; ADR; a választott megoldás megvalósítása; fény-adatmodell; fényszórók. Elfogadás: W11-G6.

**T-W11-07 — Mesteranyagok I.: aszfalt, festés, rázókő**
Cél: 4.5 aszfaltja. Lépések: textúrakészletek beszerzése és licencelése; réteges anyag; gumicsík-maszk a pályaadatból; festés; nedvesség-bemenetek helye. Elfogadás: a kontrollpályán közelről és 200 m-ről sem látszik csempézés; a validátor zöld.

**T-W11-08 — Mesteranyagok II.: jármű- és környezeti anyagok**
Cél: 4.5 többi anyaga. Lépések: fényezés pehely- és lakkréteggel; üveg; karbon; abroncs; féktárcsa-izzás a W10 adatából; korlát, beton, gumifal, fű, kavics, világító táblák. Elfogadás: anyag-gömbök a kalibrációs jelenetben (arany-kép); a validátor zöld; QG-STAB-04 minden anyag-gömbön 0.

**T-W11-09 — Texel-sűrűség, validátor, hibakereső nézetek**
Cél: 4.5 utolsó két pontja és 4.6. Lépések: sűrűség-számító eszköz és hőtérkép; paraméter-validátor szabályai egyenként tesztelve, köztük hiányzó és nem véges mezővel; nézetek. Elfogadás: W11-G4 és W11-G5.

**T-W11-10 — A kontrollpálya nappali öltöztetése, kalibráció, mérés**
Cél: 4.7 és a kapuk bizonyítékai. Lépések: az „Apex Oval" az új anyagokkal és presettel; arany-képek rögzített kamerákból; teljesítménymérés 20 mintaautóval; pontozólap a „felület" és „világítás" tengelyre. Elfogadás: QG-VIS-02, QG-PERF-01 (a tulaj D-REF és M-REF mérésével).

## 6. Kódminőségi elvárások

- Az anyagok definíciói adatvezéreltek; az árnyaló gráf anyagonként egy modul, közös építőelemekkel; nincs könyvtári shader szövegcseréje.
- A világítási beállítások (presetek, kaszkád-tábla, fények) adatok, sémával validálva; kódban nincs pálya-specifikus fényérték.
- Minden GPU-erőforrás erőforrás-hatókörön át jön létre (W02), a profil-váltás szivárgásmentes.
- A validátor és a sűrűség-számító megjelenítő nélkül tesztelhető tiszta függvény.
- A hibakereső nézetek éles buildben nem fordulnak be a csomagba.

## 7. Tesztterv

**1. Statikus:** típus, lint; preset- és anyag-sémák; a licenc-nyilvántartás minden új textúrára és HDRI-re (QG-LEGAL-01).

**2. Egységtesztek**
- Expozíció: az automata korrekció a ±1 fényérték tartományban marad; nem véges bemenetre az előző érték marad.
- Kaszkád-felosztás: a határok a megadott távolságokon; a texel-illesztés után a fénymátrix eltolása a texelméret egész többszöröse.
- Eltolás-számítás: kaszkádonként a texelméretből.
- Paraméter-validátor: minden szabályra megfelelő és sértő minta.
- Texel-sűrűség: ismert UV-jű síklapon a számított érték a várt.
- Szonda-keverés: a súlyok összege 1; a hatókörön kívül a globális érvényes.

**3. Determinisztikus szcenáriók:** a szimuláció hash-ei változatlanok (a megjelenítés nem hat rájuk).

**4. Integráció:** preset-váltás futás közben szivárgás nélkül (20 váltás, változatlan erőforrásszám); profilváltás (magas ↔ alacsony) közben nincs fekete képkocka.

**5. Böngészős füstteszt (CI, funkcionális):** a kalibrációs jelenet és a kontrollpálya megjelenik minden preseten; nem fekete, nem jelzőszínű; konzolhiba nincs.

**6. Képernyős és teljesítményteszt (D-REF, M-REF — a tulaj gépén)**
- Arany-képek: kalibrációs jelenet presetenként; anyag-gömbök; a kontrollpálya öt rögzített kamerából.
- Árnyékstabilitás: lassú, 10 másodperces kamerasvenk — az árnyékszélek időbeli szórása a küszöb alatt.
- Képkockaidő a kontrollpályán 20 autóval, pass-onkénti bontásban.
- Éjszakai mérőjelenet mindkét jelölttel.

**7. Kézi próba (a tulaj):** a kontrollpálya nappal követő és belső nézetből; pontozólap a „felület" és a „világítás" tengelyre (0–3), egy-egy konkrét jó és hibás részlettel; összevetés a célképekkel.

## 8. QA-kapuk

**Belépési kapuk:** W03 kilépési kapui a lezárt render-ADR-rel (W03-G1 PASS); W04 kilépési kapui.

**Kilépési kapuk:**

| Kapu | Mérőszám | Küszöb | Mérés | Bizonyíték |
|---|---|---|---|---|
| QG-VIS-02 | arany-képek (kalibráció, anyag-gömbök, kontrollpálya) | eltérő pixel ≤ 0,5%; szerkezeti hasonlóság ≥ 0,98 | arany-kép harness, D-REF | `evidence/W11/QG-VIS-02/` |
| QG-PERF-01 | képkockaidő a kontrollpályán 20 autóval | D-REF p95 ≤ 16,7 ms; M-REF p95 ≤ 33,3 ms | teljesítmény-harness | `evidence/W11/QG-PERF-01/` |
| QG-STAB-02 | fekete/jelző pixelek a körbejáráson minden preseten | ≤ 2% / képkocka (éjszakai presetnél a W15-ig ideiglenes hisztogram-küszöb); jelző 0% | körbejáró harness | `evidence/W11/QG-STAB-02/` |
| W11-G1 | tónusleképezés eldöntve | ADR-005 mérési képekkel | T-W11-01 | `docs/adr/0005-tonemap.md` |
| W11-G2 | szürke-kalibráció presetenként | a szürke gömb megjelenített értéke 110–128 a nappali preseten; a többi preseten a rögzített célérték ± 8 | arany-kép mérés | `evidence/W11/W11-G2/` |
| W11-G3 | árnyékstabilitás | az árnyékszél-pixelek időbeli szórása a rögzített küszöb alatt a svenk alatt | mérő-szkript, D-REF | `evidence/W11/W11-G3/` |
| W11-G4 | anyag-validáció | 0 sértés az összes anyagon | `npm run materials:validate` | `evidence/W11/W11-G4/` |
| QG-STAB-04 | nem véges képpont a HDR jelenetpufferben (anyag-gömbök és kontrollpálya, minden preset) | 0 | böngészős teszt; D-REF ismétlés | `evidence/W11/QG-STAB-04/` |
| W11-G5 | texel-sűrűség | a pálya közeli felületének ≥ 95%-a a szabvány 2×-es sávjában | sűrűség-eszköz | `evidence/W11/W11-G5/` |
| W11-G6 | éjszakai fények stratégiája | ADR-006 mérési táblával; a választott megoldás a költségvetésen belül | T-W11-06 | `docs/adr/0006-night-lights.md` |

A látvány-pontozólap (QG-VIS-01) „felület" és „világítás" tengelye itt kap először értéket; a teljes kapu a W15-ben zárul.

## 9. Nulla-regresszió ellenőrzőlista

- [ ] W01–W10 kapui újrafuttatva PASS; a szimulációs arany-hash-ek változatlanok.
- [ ] A kamera-invariáns (QG-STAB-03) és a W08 körbejárásai az új anyagokkal is PASS.
- [ ] A W03 kalibrációs arany-képei **szándékosan változnak** (valódi HDRI, új tónusleképezés): az új arany-képek külön PR-ban, előtte/utána képpel és indoklással kerülnek rögzítésre — ez az arany-frissítés szabályos esete.
- [ ] A QG-MEM-02 preset- és profilváltásra kiterjesztve PASS.
- [ ] A QG-LEGAL-01 az új textúrákkal és HDRI-kkel PASS.
- [ ] A `selftest:gates` bővült: vászon-textúra létrehozása a `render` alatt; fémes aszfalt; licenc nélküli HDRI.
- [ ] A legacy tiltott útvonalai érintetlenek.

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| A kaszkádolt árnyék költsége mobilon | QG-PERF bukás | két kaszkád, ritkított távoli frissítés, vetített folt az autók alatt |
| Kevés a jó minőségű, szabad felhasználású textúra és HDRI | minőségi plafon | beszerzési lista és költségkeret a tulajnak; saját fotózás/szkennelés lehetősége; a licenc-nyilvántartás kötelező |
| A tónusleképezés-váltás minden képet megváltoztat | arany-képek tömeges frissítése | a döntés e sprint elején; utána a görbe rögzített, változása ADR-köteles |
| Az előre sütött fénytérkép munkafolyamata nehézkes | lassú pályagyártás | a W15 hős-pályáján dől el véglegesen; az adatmodell mindkét jelöltet kiszolgálja |
| A helyi szondák éles váltása látszik a fényezésen | zavaró ugrás | keverési sáv; a szondák hatókörének átfedése a validátorban |
| Az anyagok „szépítése" elfedi a geometria hiányát | hamis haladás | pontozás csak a futó buildből, a hibakereső nézetekkel együtt; a kézikönyv 9.2 tanulsága |

**Visszaállás:** a világítás és az anyagok a `render` rétegben élnek, adatvezérelten; hibás preset vagy anyag az adatfájl visszaállításával vonható vissza. A szimuláció érintetlen.

## 11. Leadandók és Definition of Done

**Leadandók:** `render/lighting` (IBL, árnyék, szondák, helyi fények, expozíció); `render/materials` mesteranyagok; preset-, fény- és anyag-adatfájlok; öt HDRI és a textúrakészletek licenc-bejegyzéssel; validátor és sűrűség-eszköz; hibakereső nézetek; ADR-005 és ADR-006; az öltöztetett kontrollpálya; új arany-képek; `evidence/W11/`.

**Kész, ha:**

- [ ] a T-W11-01…10 lezárva, bizonyítékkal;
- [ ] QG-STAB-02, QG-STAB-04, W11-G1, W11-G4, W11-G5 **PASS**;
- [ ] QG-VIS-02, QG-PERF-01, W11-G2, W11-G3, W11-G6 PASS a tulaj D-REF/M-REF mérésével, vagy dokumentáltan NOT RUN és a sprint HOLD;
- [ ] a 9. fejezet listája kipipálva;
- [ ] a `plans/README.md` állapottáblája frissítve.

## 12. Függelék

### 12.1. Típusvázlatok

```ts
interface LightingPreset {
  readonly id: 'day-clear' | 'overcast' | 'golden-hour' | 'dusk' | 'night-city';
  readonly hdriAssetId: string;
  readonly sunDirection: Vec3;         // a HDRI metaadatából
  readonly sunIntensity: number;       // a kalibrációs konvenció szerinti relatív egység
  readonly envIntensity: number;
  readonly exposureEv: number;
  readonly autoExposureRangeEv: number; // 0 = kikapcsolva, legfeljebb 1
  readonly gradeLutAssetId?: string;
}

interface CascadeConfig {
  readonly count: 2 | 3 | 4;
  readonly resolution: 1024 | 1536 | 2048;
  readonly maxDistanceM: number;
  readonly splitLambda: number;
  readonly farUpdateEvery: number;     // képkocka
}

interface MaterialRule {
  readonly id: string;
  check(m: MaterialParams): string | null;   // null = megfelel; egyébként az ok
}

interface TrackLight {
  readonly position: Vec3; readonly direction: Vec3;
  readonly coneDeg: number; readonly colorTempK: number; readonly intensity: number;
}
```

### 12.2. A hat tengely közül itt érintettek

| Tengely | Mit nézünk | 2-es („vállalható") szint |
|---|---|---|
| Felület | aszfalt mikro- és makroszerkezete, festés, rázókő, anyagok megkülönböztethetősége | közelről és távolról sem látszik csempézés; a festés és az aszfalt érdessége eltér; nincs „műanyag" hatás |
| Világítás | kulcsfény olvashatósága, árnyék minősége és stabilitása, tükröződések forrása | stabil, lágy szélű árnyék; a fényezésen valódi égbolt; a kocsi a talajon ül |

Kizáró okok (a pontszámtól függetlenül bukás): hiányzó vagy hibás shader; sötét, olvashatatlan úttest; lebegő autó; nem a futó buildből készült kép.

### 12.3. A legacy megfelelői

| Legacy megoldás | Új megoldás |
|---|---|
| rajzolt színátmenet mint környezet | valódi HDRI, előszűrve, licenccel |
| egy árnyéktérkép 40–68 m-re | 2–4 stabil kaszkád 100–250 m-re |
| kézi árnyék-ütemezés jelzőkkel | a képkocka-gráf deklarált ütemezője |
| színkorrekció a megjelenítési térben | lineáris lánc, a végén egyetlen megjelenítési transzformáció |
| vászonra rajzolt textúrák | PBR textúrakészletek texel-sűrűség szabvánnyal |
| szektor-szonda sütése a főciklusban | szondák offline vagy az előmelegítés alatt |
