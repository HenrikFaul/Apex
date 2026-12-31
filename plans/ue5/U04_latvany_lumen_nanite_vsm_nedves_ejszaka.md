# U04 — Látvány: Lumen, Nanite, VSM és a nedves éjszakai látványlabor — a célképek szintje mérve, csomagolt futamban

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | UE5 |
| Előfeltétel | U03 (szkriptelt pályaépítő, `ApexCore` versenybíró, AI, rajtrács, 12 autós futam, `segment_id` a telemetriában); rajta keresztül U01 (kapufuttató, build-azonosító, szerkesztő-szkriptek kerete) és U02 (felület-azonosítók, telemetria, mérő-, követő és belső kamera, `-APEXProbe=`) |
| Érintett könyvtárak | `ue5/Source/**`, `ue5/Config/**`, `ue5/Data/Graphics/**`, `ue5/Data/Gates/**`, `ue5/Data/Tracks/dev/dev-wetnight-lab/**` (forrás) és a belőle generált `ue5/Data/Tracks/dev-wetnight-lab.ue.json`, `ue5/Tools/perf/**`, `ue5/Tools/content/**`, `ue5/Tools/Gates/**`, `ue5/Docs/**`, `ue5/Evidence/U04/**`; szkripttel létrehozott assetek: `/Game/Apex/Materials`, `/Game/Apex/FX`, `/Game/Apex/Environment/Kits/Graybox`, `/Game/Apex/Maps/L_Dev_WetNightLab` |
| Tiltott területek | a legacy web játék és a `game/**` (csak olvasható); a megrendelő célképei a repóban vagy a csomagban; nem a futó csomag által rajzolt kép pontozása; fémes vagy lakkréteges aszfalt; pályánkénti tapadás-szorzó; futás közben magától kikapcsoló funkció; forrás-háromszögszám mint minőségi cél; gyártóspecifikus felskálázó vagy képkocka-generálás a kapuk alapjaként; kézzel kattintott, szkript vagy jegyzőkönyv nélküli asset |
| Kapcsolódó hibák | DEF-042 (UE5-váz: nincs tartalom, mérés nélküli presetek). Tanulságként: DEF-046 (egyetlen nem véges képpont a bloomon át a kép közepét kitakaró fekete téglalappá nő), DEF-045 (három független nedvesség-állapot), DEF-005 és DEF-022 (fekete kép funkció-letiltással „javítva"), DEF-031 (vissza nem forduló degradációs létrák), DEF-037 és DEF-026 (nem a célgépen mért adatból hozott döntés, hiúsági mérőszám), DEF-020 és DEF-023 (rajzolt megvilágítás és felületek) |
| Kapcsolódó kapuk | U04-G1…G10; a QG-VIS-01 (U04-G9), a QG-PERF-01 (U04-G6) valamint a QG-STAB-02 és a QG-STAB-04 (U04-G5) UE-beli megfelelői |
| Átvett elemek | a váz preset-dokumentumainak számai mérendő jelöltként; a web W11 anyag-tartományai és texel-sűrűsége, a W12 4.9 felbontás-szabályozása, a W13 vízállapot-elve, részecske-kerete és láthatósági próbája, a W15 mérőkamera-szerepei és pályakártyája, a W03 fekete-kép detektora, a W19 képkockaidő-definíciója |
| Közös szabályok | `plans/KOZOS_ALAP.md` (5., 7. és 8. pont), `plans/SPRINT_TERKEP.md` U04 szakasza, a kézikönyv 7., 8., 9., 11., 12. és 13. fejezete (Labor C) |

**Az UE5 sáv alapszabálya itt is érvényes:** a fejlesztő ügynök nem lát motort, képernyőt és GPU-t. Amit a CI igazolni tud (az `ApexCore` vízállapot-, permet- és szabályozó-logikája, a képkockaidő- és képelemzők, a sémák és validátorok), azt a CI igazolja; minden látvány- és teljesítmény-állítás a tulaj Windows + RTX gépén (T-REF), **csomagolt buildben**, egy paranccsal mért adat — bizonyíték nélkül **NOT RUN**. A fejlesztő a pályakártyát előkészíti, de nem pontoz.

## 1. Cél és eredmény

**Cél:** a célképek (12.4) látványszintje **valós idejű, csomagolt futamban** jelenjen meg egy éjszakai, nedves labor-szakaszon — úgy, hogy minden megjelenítési beállítás mögött mérés áll, a nedves kép és a tapadás ugyanabból a forrásból jön, és a kép 12 autó permetében is olvasható marad.

**Mérhető eredmények:**

1. A négy grafikai szint (`low`, `medium`, `high`, `ultra`) egyetlen adatfájlból áll elő; a csomag indítási naplója a ténylegesen feloldott értékeket mutatja, igazolatlan kapcsoló nélkül (U04-G2).
2. Az ADR-U06 és az ADR-U07 mérési táblával lezárt; a váz minden hangolható megjelenítési kapcsolója „egy vezérlő – egy mérés" jegyzőkönyvvel, a módszert rögzítők forrás-hivatkozással és indítási dumppal kaptak végleges értéket (U04-G2).
3. A mesteranyagok (száraz és nedves aszfalt, rázókő, festés, fényezés) átmennek a validátoron; az aszfalt sehol nem fém, és nincs rajta lakkréteg (U04-G3).
4. A vízállapot két kimenete egyezik: ahol a kép tócsát mutat, ott a fizika tócsa-felületet ad; a nedves út nem „mindenhol tükör" (U04-G4).
5. A kép sem nappal, sem éjszaka nem sötét folt, és nincs benne nem véges (NaN vagy végtelen) képpont: a QG-STAB-02 és a QG-STAB-04 megfelelője és az olvasható-aszfalt feltétel teljesül (U04-G5).
6. T-REF-en, 1920×1080-ban, `high` szinten, nedves éjszakában, 12 autóval a képkockaidő p50 ≤ 12 ms, p95 ≤ 16,7 ms, p99 ≤ 25 ms (U04-G6).
7. Az eső és a permet a keretén belül marad, és a legrosszabb esetben is ≥ 30 m az olvashatósági távolság (U04-G7).
8. A mozgó kép stabil: szellemkép ≤ 2 képpont, a felbontás-szabályozás lengés nélkül beáll, a HUD és az ég nem téveszti meg az expozíciót (U04-G8).
9. A Labor C leadandói elkészültek; a labor pályakártyáján mind a hat tengely ≥ 2, kizáró ok nélkül (U04-G9).
10. Minden kép és klip címkézett és metaadatolt; mind a négy szint érvényes, olvasható képet ad (U04-G10).

**Nem cél:** a négy fiktív pálya és a három autó végleges tartalma, HUD, hang (U05); 20 autós teljesítmény-mátrix, memória- és VRAM-költségvetés, World Partition és HLOD, Shipping-optimalizálás (U06). Ebben a sprintben a környezet szürke-doboz, az autó tesztautó — a felület, a fény, a víz és a mérés viszont végleges minőségű.

## 2. Kiinduló állapot

A váz látvány-része dokumentum és konfiguráció; kép soha nem készült belőle (a `ue5/Content` alatt 13 helykitöltő fájl van, asset egy sem). Az idézetek az auditált vázra vonatkoznak; az U01 a konfigurációt igazoló megjegyzésekkel írja át, ezért a T-U04-02 első lépése az akkori állapot újraolvasása.

- **Mérés nélküli kapcsolók, egymásnak ellentmondó forrásokkal.** A konfiguráció minden gépen hardveres sugárkövetést kér: [ue5/Config/DefaultEngine.ini:44] `r.RayTracing=True`, [ue5/Config/DefaultEngine.ini:45] `r.RayTracing.Shadows=True`, [ue5/Config/DefaultEngine.ini:46] `r.RayTracing.Reflections=True`. A váz saját útmutatója ennek az ellenkezőjét tartja alapnak: [ue5/Docs/WINDOWS_BUILD_UTMUTATO.md:329] `- **Ray tracing:** hardveres RT csak ott, ahol tényleg látszik`, a szoftveres mód pedig [ue5/Docs/WINDOWS_BUILD_UTMUTATO.md:331] `módban is szép és olcsóbb.` Mérés egyik állítás mögött sincs (ADR-U06).
- **Az élsimítás kulcsa két helyen kétféle:** [ue5/Config/DefaultEngine.ini:50] `r.DefaultFeature.AntiAliasing=2`, illetve [ue5/Tracks/track_presets.json:40] `"anti_aliasing": "TSR (r.AntiAliasingMethod=4), Screen % 100/100/75-85",`. Hogy a csomag melyik élsimítót használja, azt csak az indítási napló mondhatja meg (ADR-U07).
- **Nincs skálázhatósági szint és nincs terhelés-szabályozás.** Egyetlen alapérték-blokk van, a végső értéket a megjegyzés a jövőre hagyja: [ue5/Config/DefaultEngine.ini:138] `; Skálázhatóság alapértékek RTX osztályú GPU-ra hangolva; a végső`; a dinamikus felbontás ki van kapcsolva: [ue5/Config/DefaultEngine.ini:94] `bUseDynamicResolution=False`. A preset-dokumentum három szintje (Cinematic, Quality, Performance) nem a közös `low/medium/high/ultra` rend, és maga rögzíti a korlátját: [ue5/Docs/Tracks/00_KOZOS_PRESET_NANITE_LUMEN_VSM_WP.md:10] `> csak ott mérhető. Placeholder nem jelenthető késznek.`
- **Az aszfalt lakkréteget kapna:** [ue5/Docs/Tracks/00_KOZOS_PRESET_NANITE_LUMEN_VSM_WP.md:83] `Clear Coat 0,35–0,4. Gumilerakódás-maszk a versenyíven, RVT blend.` és [ue5/Tracks/PALYAEPITES.md:162] `BaseColor (×0,55). Clear Coat 0,35 / Clear Coat Roughness 0,12`. A lakkréteg ott a nedves példányok sajátja, de azokon az egész felületre terül, nem a vízállapotot követi: ez a „mindenhol tükör" kép, amelytől a kézikönyv 8. fejezete óv. Az útfelületre csatornarend, texel-sűrűség, diagnosztikai nézet és validátor nincs. Az autókra a csatornarend le van írva ([ue5/AssetPipeline/ASSET_PIPELINE.md:220] `ORM csomagolás: R=AO, G=Roughness, B=Metallic (UE5 konvenció)`), és egyezik a 4.6 rendjével: ezt az egész projektre kiterjesztjük.
- **A nedvesség három helyen szerepel, közös forrás nélkül:** az anyagtervben érdesség-sáv, a járműpresetben pályánkénti szorzó ([ue5/Tracks/chaos_vehicles_preset.json:260] `"grip_factor": 0.82,`), az effektben egy szövegmező ([ue5/Tracks/chaos_vehicles_preset.json:261] `"spray": "NS_TireSpray kötelező",`). A szorzót a C++ kód be sem olvassa (a `ue5/Source` alatt nincs rá hivatkozás), vagyis a mai vázban a nedves kép alatt száraz tapadás lenne. Ez a legacy DEF-045 szerkezete: a kép és a tapadás szétcsúszik.
- **Az éjszakai világítás darabszám, nem mérés:** [ue5/Tracks/track_presets.json:142] `"real_spotlights_approx": 45,` — az aszfalt olvashatóságára, a kiégésre és az expozícióra nincs mérőszám, az automata expozíció pedig beállítatlanul él: [ue5/Config/DefaultEngine.ini:54] `r.DefaultFeature.AutoExposure=True`.
- **Hiúsági mérőszám a minőség helyén:** [ue5/Tracks/landmarks.json:1] `source_tris_budget = forrás-asset háromszög-költségvetés (Nanite), nem renderelt érték.` — a látványelemek „költségvetése" forrás-háromszögszám (az éjszakai pályán összesen [ue5/Tracks/track_presets.json:158] `"landmark_source_tris_budget_total": 166500000,`), ami a közös tiltólista 10. pontja szerint nem minőségi cél.
- **A részecskék díszként szerepelnek:** a tűzijáték darabszámot kap ([ue5/Tracks/PALYAEPITES.md:226] `(800–2 000 részecske/robbanás, 6 színpaletta), eseményvezérelt:`), a permet csak nevet; a Blueprint-terv 17. pontja a képkockánkénti frissítésbe sorolja ([ue5/Docs/BLUEPRINT_TERV.md:220] `spray/szikra effektek.`) — érintkezési pont, vízszint és költségkeret nélkül.
- **A „mérés" pillanatnyi kijelző és külön kirajzolt állókép:** [ue5/Docs/WINDOWS_BUILD_UTMUTATO.md:343] `4. **Mérés minden iterációban:**` három statisztikai kijelzőt sorol fel; a felbontást és a felskálázót feljegyezteti, de percentilis, rögzített útvonal, build-azonosító és grafikai szint nincs. A bizonyíték-képre három utat ad; az egyik [ue5/Docs/WINDOWS_BUILD_UTMUTATO.md:360] `(4K állóképet renderel), vagy` külön kirajzolt kép, nem az a képkocka, amelyet a játékos lát, a másik a szerkesztő nézetablakát menti. A cél ([ue5/Docs/WINDOWS_BUILD_UTMUTATO.md:314] `Cél: stabil 60+ FPS 1440p-ben (vagy 4K DLSS-szel), cinematic látvány`) másik felbontásra szól, és a 4K-s ága gyártóspecifikus felskálázóra épül.
- **A legacy fekete téglalapja itt is előállhat.** A megrendelő hibaképének (12.4, 1. kép) okát a kódaudit reprodukálta (DEF-046, az audit 4.1 pontja): egy hiányosan átalakított anyag definiálatlan anizotrópia-iránya nem véges képpontokat adott, és ezt a bloom ([index.html:5993] `bloomPass=new UnrealBloomPass(`) lépcsői éles szélű, teljesen fekete téglalappá kenték szét. A váz ugyanígy bekapcsolt bloommal indul ([ue5/Config/DefaultEngine.ini:52] `r.DefaultFeature.Bloom=True`), és sem szabálya, sem ellenőrzése nincs a nem véges képpontra. A tanulság két szabály: a hibát a forrásnál, az anyagban kell kizárni (4.6), és a detektornak a fekete képpontok aránya mellett a legnagyobb fekete téglalapot is mérnie kell (4.11).
- **Ami jó és megtartandó:** a Lumen–Nanite–VSM alap DX12-n ([ue5/Config/DefaultEngine.ini:29] `r.DynamicGlobalIlluminationMethod=1`); az elv, hogy valódi fény csak kulcspontokra kerül, a többi emisszív ([ue5/Docs/Tracks/00_KOZOS_PRESET_NANITE_LUMEN_VSM_WP.md:94] `reflektorok; valós Spot/PointLight csak kulcspontokon (max. ~40–60`); a forrás- és a megjelenített háromszögszám szétválasztásának szándéka ([ue5/Docs/Tracks/00_KOZOS_PRESET_NANITE_LUMEN_VSM_WP.md:52] `Szabály (GEOMETRY_BUDGET): forrás-háromszög és renderelt`); az előtte–utána képpár gondolata ([ue5/Docs/Tracks/00_KOZOS_PRESET_NANITE_LUMEN_VSM_WP.md:117] `3. Anyag/fény preset → kapu: screenshot előtte/utána, pontozás`); és a váz őszinte korlát-megjegyzései.

## 3. Hatókör

**Benne van:** a három cél címkéi és a felvételi protokoll; grafikai szintek adatfájlból, generátorral és indítási dumppal; ADR-U06 és ADR-U07; a váz kapcsolóinak mérésen alapuló véglegesítése; mesteranyagok (útfelület, rázókő, festés, fényezés) validátorral, texel-sűrűség-ellenőrzővel, diagnosztikai kapcsolókkal és a nem véges képpontot kizáró szabályokkal; `ApexWetness` két kimenettel, két új felület-azonosítóval és kombinációs próbapaddal; `L_Dev_WetNightLab` szürke-doboz készlettel, három mélységi szinttel, négy fényréteggel és az MK-1…MK-6 mérőkamerákkal; expozíció és utófeldolgozás; Niagara eső és permet láthatósági gyakorlattal; képkockaidő-mérési eljárás (`ApexFrameLog`, Unreal Insights, elemzők); képelemzők; Labor C; a labor pályakártyája.

**Nincs benne:** végleges pálya- és autótartalom, HUD (U05) — itt csak világító próbapanel van; szélvédő-cseppek és ablaktörlő (U05, a valódi belső térrel); változó időjárás, száradó ív, vízen futás (a labor vízállapota presetenként állandó); 20 autós mátrix, más gépek, memória- és VRAM-költségvetés, World Partition, HLOD, akadásmentes első futás (U06); útkövetéses kép mint termékfunkció; gyártóspecifikus felskálázó (az U06 mérlegelheti választható lehetőségként); fotómód.

## 4. Műszaki specifikáció

### 4.1. Három cél, három címke — és a felvételi protokoll

| Címke | Mi ez | Hol készül | Mire használható |
|---|---|---|---|
| `concept` | koncepciókép (a megrendelő célképei, 12.4) | a repón kívül | irány és mérhető tulajdonságok levezetése; pontozni tilos |
| `pt_ref` | útkövetéses (offline) referencia-állókép ugyanabból a mérőkamerából | a szerkesztőben, a tulaj gépén | „mennyi hiányzik még" összevetés; a képbe égetett felirattal: „ÚTKÖVETÉSES REFERENCIA — NEM JÁTÉKKÉP"; pontozni tilos |
| `packaged` | a csomagolt, interaktív DX12-futam képe | a csomag saját felvételi parancsával | **kizárólag ez pontozható**, és csak ez lehet kapu bizonyítéka |

- **Felvétel:** `Apex.Capture.Frame <jel>` a megjelenített végső képkockát menti a kimeneti felbontáson. A `HighResShot`-jellegű, külön kirajzolt állókép nem bizonyíték. Klip kétféle: `clip-fixedstep` (rögzített 1/60 s lépésű képsor az elemzőknek — teljesítmény-bizonyítéknak tilos) és `clip-realtime` (10–20 s valós idejű képernyőfelvétel a tulaj pontozásához; a felvétel költsége a metaadatban jelölve).
- **Metaadat** minden kép és klip mellett (`<fájl>.meta.json`; séma: `ue5/Data/Graphics/capture_meta.schema.json`): címke, build-azonosító, pálya, autó, napszak, vízállapot-preset, megjelenítő, felbontás, felbontás-skála, felskálázó, grafikai szint, kamera és nézet, expozíciós mód (rögzített vagy játék-alap), ember vagy automata, seed, felvételi mód. Metaadat nélküli fájl nem kerülhet a bizonyítékok közé.
- **Összehasonlítás:** előtte–utána pár csak azonos pálya, autó, vízállapot, kamera, szint, felbontás és expozíciós mód mellett érvényes; a párosító eszköz ezt a metaadatból ellenőrzi.
- **Preset- és szintválasztás** csak rövid mozgó felvétel (10 s, rögzített szakasz) alapján történhet, állóképről nem (a kézikönyv 9. fejezete).

### 4.2. Grafikai szintek adatfájlból

Az egyetlen forrás a `ue5/Data/Graphics/levels.json`. A `ue5/Tools/perf/levels_build.py` ebből determinisztikusan állítja elő (a) a motor skálázhatósági konfigurációját, (b) a várt értékek tábláját (`levels.expected.json`) a forrás sha256-ával. A semleges kulcsokat a `ue5/Data/Graphics/cvar_map.json` köti motor-változókhoz; **minden sorához forrás tartozik** (dokumentáció-hivatkozás vagy mérés). A csomag induláskor és szintváltáskor minden leképezett változó feloldott értékét kiírja (`APEX_GFX <kulcs>=<érték>`); ismeretlen változó vagy eltérés FAIL.

| Terület | `low` | `medium` | `high` (alap) | `ultra` |
|---|---|---|---|---|
| Globális megvilágítás (Lumen) | szoftveres követés, legkisebb fokozat | szoftveres követés | követési mód az ADR-U06 szerint | hardveres követés |
| Tükröződés (Lumen): követett érdesség-határ | 0,25 | 0,4 | 0,4 | 0,4 |
| Árnyék (VSM): fizikai lapkeret | 2 048 | 4 096 | 4 096 | 6 144; az autók fényszórói is árnyékot vetnek |
| Felbontás-skála: alap · szabályozási tartomány | 75% · az alap 70–100%-a | 100% · 70–100% | 100% · 70–100% | 100% · 70–100% |
| Eső és permet: élő összes / permet közeli autónként / esőcsík | 12 000 / 300 / 4 000 | 30 000 / 800 / 8 000 | 60 000 / 1 500 / 12 000 | 60 000 / 1 500 / 12 000 |
| Köd | magasságfüggő köd; térfogati köd ki | térfogati köd, durva rács | térfogati köd | térfogati köd, finom rács |

- A számok **kiinduló jelöltek** (forrásuk a váz preset-táblája és a W13 4.6 kerete); a véglegeset a 4.3 eljárása adja, és a `levels.json` minden értéke mellett ott áll a mérés hivatkozása.
- A megvilágítás és az árnyék **módszere** (Lumen, illetve VSM) minden szinten azonos, csak a minősége és az ADR-U06 szerinti sugárkövetési mód változik — különben a fénytervezés két külön világra készülne, és a `low` szint elveszíthetné a kritikus fényt vagy szegélyt.
- A szint induláskor vagy menüből vált; **futás közben egyetlen funkció sem kapcsol ki magától** — az egyetlen futásidejű szabályozó a felbontás-skála (ADR-U07). Tükröződésből is egy módszer fut: a Lumen. Síktükör vagy képernyőtéri tükröződés nem kapcsol be mellé, mert más hibát és külön költséget adna (a kézikönyv 9. fejezete). Automatikus hardver-felmérés nem írhatja felül a választott szintet. Friss profillal az alapértelmezett szint `high`; a gépenkénti ajánlás az U06 dolga.
- **Nanite:** a labor átlátszatlan, statikus moduljain engedélyezett; áttetsző anyagú elemen nem használjuk; vékony, maszkolt elemen (védőkerítés) csak mozgó klipes próba után. Jelentett mérőszám a **megjelenített** háromszög- és rajzolási szám; forrás-háromszögszám sehol nem cél.

### 4.3. A váz kapcsolóinak véglegesítése: egy vezérlő – egy mérés

Tanulság (a kézikönyv 9. fejezete): a régi kísérlet egyszerre adott a jelenethez nyolc helyi lámpát és nyúlt az expozícióhoz. A világosabb kép láthatósági javulás volt, nem bizonyított minőség — és a két hatást utólag nem lehetett szétválasztani.

**Eljárás (F-OFAT próba):**

1. Alap: a `high` szint befagyasztott állapota, build-azonosítóval.
2. Egy kísérlet **pontosan egy** vezérlőt változtat (a `cvar_map.json` egy sorát vagy egy anyag-, illetve fényparamétert).
3. Mérés mindkét kulcsjeleneten (F-K1, F-K2; ugyanannak a futásnak két részablaka, 4.10), öt ismétléssel, a medián dönt (W19 4.2). **A felbontás-skála ilyenkor a szint alapértékén rögzített:** bekapcsolt szabályozó mellett a drágább változat nem hosszabb képkockát, hanem kisebb felbontást adna, és a költség láthatatlan maradna. Mellé `clip-fixedstep` az MK-2 és az MK-4 állásból.
4. Zajküszöb: az alap öt futásának p95-szórása (elvárás ≤ 5%, W19-G1); ennél kisebb különbség „nincs kimutatható hatás".
5. Döntés: a változtatás marad, ha a 4.10 költségkeretén belül van **és** megnevezhető látvány- vagy olvashatósági előnyt ad (konkrét részlettel: mi lett láthatóbb, és mi nem változott); költségcsökkentő változtatás marad, ha egyetlen kapu sem lépi át a küszöbét, és a látvány-kapuk mérőszámai a zajküszöbön belül maradnak.
6. Jegyzőkönyv: `ue5/Docs/graphics/TUNING_LOG.csv` — azonosító, build, vezérlő, régi → új érték, jelenet, nézet, p50/p95/p99 és GPU-idő előtte–utána, megfigyelés, döntés, bizonyíték útja. Egy állapot öt futása nézetenként kb. 15 perc (becslés: 50 s körül mért körrel), ezért a sorozat kötegben, felügyelet nélkül fut, és megszakítás után folytatható.

| A váz kapcsolója (jelölt) | Eldöntendő kérdés | Hol dől el |
|---|---|---|
| projekt-szintű sugárkövetés-támogatás (`r.RayTracing`) | kell-e a hardveres Lumenhez; mennyi az állandó költsége `medium` szinten | ADR-U06 |
| régi, önálló sugárkövetéses effektek (`r.RayTracing.Shadows`, `.Reflections`, `.AmbientOcclusion`, `.GlobalIllumination`) | adnak-e bármit a Lumen és a VSM mellett | alapból **nem térnek vissza**; csak F-OFAT méréssel és ADR-bejegyzéssel |
| élsimítás kulcsa (`r.DefaultFeature.AntiAliasing`, `r.AntiAliasingMethod`) | melyik kulcs él a célverzióban; a feloldott módszer az időbeli szuperfelbontás-e | ADR-U07, indítási napló |
| `r.Lumen.Reflections.MaxRoughnessToTrace` | a nedves út tükörképe és a költség viszonya | F-OFAT |
| `r.Shadow.Virtual.MaxPhysicalPages`, `r.Shadow.MaxResolution` | elfogy-e a lapkeret sok fény és 12 autó mellett | F-OFAT, F-K2 |
| `r.Nanite.MaxPixelsPerEdge` | látszik-e a különbség mozgásban | F-OFAT |
| `r.Lumen.ScreenProbeGather.RadianceCache.ProbeResolution`; a preset-dokumentum Final Gather- és `r.LumenScene.SurfaceCache.CardTexelDensityScale`-sora | zajos vagy foltos-e a közvetett fény az éjszakai emisszív felületek mellett | F-OFAT |
| `r.Shadow.Virtual.Cache.StaticSeparate`, a VSM-kliprétegek száma | mennyit ad a statikus gyorsítótár 12 mozgó autó mellett | F-OFAT, F-K2 |
| `r.VolumetricFog`, `r.VolumetricFog.GridPixelSize`, a rács mélysége | a köd költsége és a láthatóság | F-OFAT, 4.9 |
| módszert rögzítő kulcsok: `r.DynamicGlobalIlluminationMethod`, `r.ReflectionMethod`, `r.GenerateMeshDistanceFields`, `r.Nanite.ProjectEnabled`, `r.Shadow.Virtual.Enable`, `r.Tonemapper.Quality`, `r.DefaultFeature.AmbientOcclusion` | érvényesül-e a kért érték a csomagban | nem hangolt: forrás a KOZOS_ALAP 3.2 pontja és a dokumentáció; igazolás az indítási dump |
| mozgáselmosás, bloom, automata expozíció alapkapcsolói (`r.DefaultFeature.*`) | a 4.8 munkasorrendje szerint | T-U04-10 |
| `r.ScreenPercentage`, `bUseDynamicResolution`, `bUseVSync`, `FrameRateLimit` | szabályozás; mérésnél VSync és korlát ki | ADR-U07, 4.10 |
| `r.Streaming.PoolSize`, `r.ViewDistanceScale`, `r.VirtualTextures` | a labor méretén érdemben nem mérhető | az U01 igazolt értékén marad; az U06 dönt |

### 4.4. ADR-U06 — a Lumen sugárkövetési módja szintenként

| Változat | Leírás | Mellette | Ellene |
|---|---|---|---|
| A | szoftveres követés minden szinten | a legolcsóbb; nincs gyorsítószerkezet-memória; a váz útmutatója is ezt tartja alapnak | a nedves út tükörképe elnagyolt; a képen kívüli autók és fények tükörképe hiányos |
| B | hardveres követés minden szinten | pontos tükörkép mozgó autókkal | a `low` és a `medium` szint értelmét veszti; állandó GPU- és memóriaköltség |
| **C (javasolt)** | `low`, `medium`: szoftveres; `ultra`: hardveres; `high`: a mérés dönt | a költség ott jelenik meg, ahol látszik | két útvonalat kell mérni és karbantartani |

**Döntési feltétel a `high` szintre** (F-K2, nedves éjszaka, 12 autó, MK-2 és MK-4): a hardveres mód akkor marad, ha (1) vele is teljesül az U04-G6 minden küszöbe, és a felbontás-skála időátlaga ≥ 90% (W19-G3); (2) GPU-többlete a szoftveres módhoz képest, rögzített felbontás-skálával mérve, ≤ 1,2 ms (a nedves tükröződés teljes kerete, W13 4.11); (3) a tulaj a két `clip-realtime` felvételen megnevez legalább egy vezetést segítő különbséget (például az elöl haladó autó esőlámpájának tükörképét). Bármelyik hiányában a `high` szoftveres. **Tartalék:** ha a hardveres mód a célverzióban hibát ad (villogás, hiányzó tükörkép), az `ultra` is szoftveres követésre áll magasabb minőségi fokozattal, és az ADR HOLD megjegyzést kap. A mód kapcsolójának pontos neve a célverzió dokumentációjából veendő; a `cvar_map.json` rögzíti.

### 4.5. ADR-U07 — élsimítás, időbeli felskálázás, dinamikus felbontás

| Változat | Leírás | Mellette | Ellene |
|---|---|---|---|
| A | időbeli szuperfelbontás (TSR), szintenként rögzített skála | megismételhető kép; a legegyszerűbb | nincs terhelés-szabályozás: a legrosszabb jelenet szabja meg a szintet |
| **B (javasolt)** | TSR + a motor beépített dinamikus felbontása **egyetlen** szabályozóként, a W12 4.9 borítékára paraméterezve | a célpuffereket előre foglalja; támogatott út | fekete doboz: a viselkedést a naplózott skála-idősor igazolja |
| C | TSR + saját arányos–integráló szabályozó az `ApexCore`-ban, a motor dinamikusfelbontás-illesztőjén át | a logika a CI-ben tesztelt, a web sávéval azonos | illesztési kockázat a célverzióban |
| D | gyártóspecifikus felskálázó és képkocka-generálás (a váz útmutatója ezt javasolta) | — | egy gyártóhoz köt; nincs a repóban; generált képkockákkal a megjelenítési köz nem áteresztőképesség — kapu alapja nem lehet |

**A boríték (W12 4.9):** cél 14,5 ms 60 FPS-nél, a GPU-időre szabályozva; a skála az alap 70–100%-a; legfeljebb 5 százalékpont (a W12 „5%"-a) változás 0,5 másodpercenként; a HUD natív felbontású; a szimulációt nem érinti; ha a skála 20 s-ig a minimumon áll, a játék **javaslatot** tesz alacsonyabb szintre — néma, végleges degradáció nincs.

**Döntési feltétel:** a B marad, ha a naplózott skála-idősoron (1) állandósult terhelésnél (MK-2 álló jelenet, 30 s) legfeljebb 3 irányváltás van, és a terjedelem ≤ 5 százalékpont — ez a W12 4.9 hiszterézisének megfelelője; (2) teljesül a W19-G3 (időátlag ≥ 90%, a minimumon ≤ 1% idő); (3) a szellemkép rögzített és dinamikus skálával is ≤ 2 képpont (W12-G1). Ha az (1) a beépített szabályozó paramétereivel nem érhető el: C. Ha a C sem stabil: A, és a dinamikus rész HOLD. Az `ApexCore`-ban mindkét esetben megvan a szabályozó **modellje** (`StepDynRes`, a W12 12.1 vázlata szerint): a B-nél a mért idősor ellenőrzője, a C-nél maga a szabályozó.

**Élsimítás:** egyetlen módszer, a TSR; a kulcs nevét és értékét a célverzió dokumentációja és az indítási napló igazolja. Vizsgálati mátrix: mozgáselmosás ki/be × rögzített/dinamikus skála, 200 km/h-s elhaladással (V-GHOST).

### 4.6. Mesteranyagok

**Létrehozás — két út.** (A, javasolt) szerkesztő-szkript építi fel a csomópont-gráfot a gráfleíróból (`ue5/Data/Graphics/materials/<név>.graph.json`: csomópontok, kötések, paraméterek alapértékkel és tartománnyal) — idempotens és átnézhető. (B, tartalék) ha a célverzió anyagszerkesztő szkriptkönyvtára egy szükséges csomóponttípust nem tud létrehozni: ugyanabból a leíróból generált kézi lépéssor, képernyőképes visszaigazolással. Mindkét út után ellenőrző szkript olvassa vissza a paraméterlistát, és veti össze a leíróval. Az anyagpéldányokat (`MI_*`) mindig szkript hozza létre a `ue5/Data/Graphics/materials.json`-ból. Kísérleti jelzésű anyagrendszer nem használható.

**Textúrák forrása.** Elsődlegesen seedelt, procedurális generátor (`ue5/Tools/content/make_surface_textures.py`): saját, jogtiszta, megismételhető, és az értéktartományokat szerkezetből tartja. Ha a tulaj a „felület" tengelyt így 2 alá pontozza: szabad licencű, beolvasott felületkészlet a nyilvántartásba (`ASSET_REGISTER.csv`) vett forrásból — a végleges pályák készletéről az ADR-U08 (U05) dönt.

**Csatornarend:** `T_*_BC` (sRGB; alapszín, **ráégetett fény és árnyék nélkül**), `T_*_N` (lineáris), `T_*_ORM` (lineáris; **R = környezeti árnyékolás, G = érdesség, B = fémesség**). A csatornák egyetlen helyen, az `MF_ORM_Unpack` anyagfüggvényben válnak szét; máshol átfordítás tilos (a kettős átfordítás csapdája, a kézikönyv 8. fejezete). Csatornapróba: jelölő-textúra (R = 1,0; G = 0,5; B = 0), amelyre a diagnosztikai nézet érdessége 0,5, fémessége 0.

**Texel-sűrűség (W11):** közeli réteg 512 képpont/m (1 texel ≈ 2 mm; a 8–16 mm-es zúzalékszem 4–8 texel), középtáv 128, távol 32. A 2×-es sávon kívüli felület hibalistára kerül (`ue5/Tools/content/texel_density.py`, a háló felületéből és UV-jából számol).

**Az `M_Road_Master` rétegei, sorrendben:**

| # | Réteg | Bemenet | Hatás | Ellenőrzés |
|---|---|---|---|---|
| 1 | Alap + mikro | 4 m-es csempe (BC, N, ORM) | alapszín, mikronormál, érdesség | száraz alapszín fénysűrűsége 0,04–0,12; érdesség 0,6–0,95; **fémesség 0** |
| 2 | Nagyléptékű változatosság | 60–120 m hullámhosszú zaj világ-koordinátában | szín- és érdesség-eltolás; megtöri az ismétlődést | 50 m-ről (MK-4) nem látszik csempe-rács |
| 3 | Gumicsík | az ideális ívtől mért távolság és a fékezési zónák, pályaadatból sütött maszkban | sötétítés, kisebb érdesség | a csík a féktávon és a kanyarkijáraton erősebb |
| 4 | Útburkolati jelek | maszk vagy matrica | saját alapszín és érdesség | mozgásban nem villog; nem vetül a falra |
| 5 | Javítófoltok | matrica | eltérő szín és érdesség | „matricák ki" nézetben eltűnik |
| 6 | Lefolyók | háló + matrica | fém rács külön anyagként, a tócsamaszk mélypontján | az aszfalt fémessége a rács mellett is 0 |
| 7 | Rázókő | külön példány (`MI_Kerb_*`) | festett beton | nedvesen saját felület-azonosító (4.7) |
| 8 | Nedvesség + tócsamaszk | az `ApexWetness` megjelenítési kimenete | 4.7 | mindig az utolsó réteg |

**`M_CarPaint_Master`:** alapszín-réteg (szín; fémesség a fényezés fajtája szerint), pehelyréteg (nagyfrekvenciás normál-zavar, 15 m fölött kioltva a villódzás ellen), lakkréteg (a motor lakkréteges árnyalási modellje). Kiinduló tartományok a váz anyagtáblájából ([ue5/AssetPipeline/ASSET_PIPELINE.md:203] `Clearcoat (Shading Model: Clear Coat)`), a `materials.json`-ban: érdesség 0,25–0,40; lakkréteg 1,0, saját érdessége 0,05–0,12; fémesség egyszínű fényezésnél legfeljebb 0,05, metálfényezésnél 0,9. Ellenőrzés a V-CAL jelenet fényezés-gömbjén, éjszakai kulcsfénynél: a lámpa tükörképe éles szélű, a pehely közelről látszik, 15 m-ről nem szikrázik.

**Számbiztonság (DEF-046 szerkezeti kizárása).** Egyetlen nem véges képpontot a bloom és minden szomszédos vagy előző képkockát olvasó lépés szétterít, ezért a hibát az anyagban kell kizárni:

- Tilos a nullával osztás, a negatív alapú hatvány, a nem pozitív szám gyöke és logaritmusa, valamint a nullvektor normalizálása. Ahol ilyen művelet kell, egyetlen védett anyagfüggvényen (`MF_Safe*`) át megy; a nyers csomópontot a `material_lint.py` a gráfleíróban hibaként jelzi.
- Anizotróp anyag (szálcsiszolt felni, karbon) csak akkor engedélyezett, ha az erőssége **és** az iránya is ki van töltve, és a háló érvényes tangens-térrel rendelkezik: nincs nulla hosszú vagy a normállal párhuzamos tangens.
- Minden anyagparaméter kitöltött és véges; hiányzó értéket a szkript nem pótol a használat helyén, hanem megáll. Anyagtípus futásidejű átalakítása mezőmásolással tilos (KOZOS_ALAP 8/13). Futás közben a kódból írt anyag- és Niagara-paraméter végességét a kiíró illesztő ellenőrzi, és az anyag és a mező nevével jelez.
- A kész kép ellenőrzése a 4.11 képpont-őre (V-NAN).

**Diagnosztikai kapcsolók** (a Shipping-csomagba nem fordulnak be): `Apex.Mat.Diag off|basecolor|roughness|normal`, `Apex.Mat.Decals 0/1`, `Apex.Exposure.Fixed <fényérték>|off`. Megvalósítás: a motor puffer-megjelenítő nézetei, ha a csomagolt Development buildben elérhetők; különben a mesteranyag statikus diagnosztikai ága.

**Validátor** (`ue5/Tools/content/material_lint.py` + szerkesztő-szkript, amely a példányok paramétereit JSON-ba írja): nem fém anyag fémessége ≤ 0,05; alapszín sRGB 30–240; a textúrában vagy példányban tárolt érdesség ≥ 0,05 (a vízréteg futásidejű kimenete lehet ennél kisebb); a normál- és az ORM-textúra lineáris; az aszfalt-családban nincs lakkréteg-paraméter; minden paraméter véges; a számbiztonsági szabályok egyike sem sérül. A validátor hibás mintákon is tesztelt: szabályonként legalább egy szándékosan rossz gráf- vagy paraméterleírót el kell utasítania.

### 4.7. Vízállapot-szolgáltatás (`ApexWetness`)

```
vízállapot-preset + a szint vízmezője (ue5/Data/Graphics/wetness/<szint>.json)
        │
        ▼
ApexWetness (ApexCore): W = nedvesség [0–1], H = vízfilm [mm] a (pályahossz, oldal) rács 0,5 m-es celláin
        ├──► megjelenítési kimenet: mező-textúra → útfelület-anyag (4.6, 8. réteg), permet (4.9)
        └──► fizikai kimenet: zóna → felület-azonosító → fizikai anyag, kerekenként
```

A megjelenítés soha nem számol saját nedvességet; a fizika soha nem olvas megjelenítési állapotot (W13 4.1). `W` = a preset `WetnessBase` értéke × helyi tényező (pályaszél, fedett rész = 0); `H` = a preset legnagyobb vízfilmje × helyi vízfelgyűlés (mélypontok, lefolyók környéke, pályaszélek — ellipszis- és sokszög-foltok mélységprofillal).

| Preset | `WetnessBase` | Legnagyobb vízfilm | Eső | Használat |
|---|---|---|---|---|
| `dry` | 0 | 0 mm | nincs | kontroll |
| `damp` | 0,6 | 0 mm | nincs | „nedvességtérkép" kontroll, tócsa nélkül |
| `rain_medium` | 0,8 | 2,0 mm | közepes | tükröző-arány mérése, Labor C |
| `rain_heavy` | 1,0 | 4,0 mm | erős | láthatóság és képkockaidő (a legrosszabb eset) |

**Három zóna** — a kvantálás egyetlen `ApexCore`-függvény, mindkét kimenet ezt használja:

| Zóna | Feltétel | Felület-azonosító | Tapadás | Megjelenés |
|---|---|---|---|---|
| száraz | W < 0,15 | `dry_asphalt` (U02) | az U02 értéke, változatlan | 4.6, 1–7. réteg |
| átázott | W ≥ 0,15 és H < 1,0 mm | `wet_asphalt` (U02) | az U02 értéke, változatlan | sötétedés legfeljebb 35%; érdesség a száraz értékről 0,35-ig, összefüggő vízfilmnél 0,10-ig; a mikronormál a vízfilmmel arányosan simul |
| álló tócsa | H ≥ 1,0 mm | `standing_water` (új) | a `wet_asphalt` értéke × g(2,0 mm) / g(0,5 mm) a W13 4.4 táblájából (slick: 0,38 / 0,62 = 0,61; esőgumi: 0,72 / 0,78 = 0,92) | érdesség 0,03; **az állóvíz-maszk teljesen elfedi a mikronormált**; esőben fodor-normál |
| nedves rázókő | rázókő és W ≥ 0,15 | `wet_kerb` (új) | legfeljebb a `kerb` értéke × a `wet_asphalt` és a `dry_asphalt` aránya; ha a felület adata kisebb szorzót ad, az érvényes (W13 4.4) | a rázókő példánya nedves paraméterekkel |

- A kiértékelés sorrendje: tócsa, átázott, száraz; a mezőépítő a fedett cellákban a `H`-t is nullázza, ezért „száraz, de tócsás" cella nem létezhet. A határok (0,15; 1,0 mm) a `ue5/Data/Graphics/wetness.json` adatai; az 1,0 mm a W13 nedves fékút-kapujának vízfilmje. A tapadás-arány levezetésében az átázott zóna névleges vízfilmje 0,5 mm, az álló tócsáé 2,0 mm; a mélyebb víz külön azonosítót nem kap. Az arány mindig annak a keveréknek az oszlopából jön, amelyből az U02 `wet_asphalt` értéke készült. A **mért tapadási profil** az U02 M-BRK-100 manőveréből áll elő mindhárom zónán, a laborpálya mérőegyenesén, amelynek egy 120 m-es, teljes szélességű sávja adatból egyetlen zónára állítható (slick gumin, álló tócsán a fékút 0,38-as aránnyal kb. 75 m). Az átlagos lassulásból számolt tényleges súrlódás a névleges érték mellé kerül; 10%-nál nagyobb eltérés (az U02 kalibrációs tűrése) az U04-G4 bukása. A súrlódás a légellenállás levonása után, a száraz zónához viszonyítva számolódik.
- **Fizikai megvalósítás:** a látható útfelület és az ütközőfelület külön háló. Az építő-szkript a mező celláiból **hézagmentes, egy síkban fekvő ütköző-sávokat** állít elő, mindegyiken a zóna fizikai anyagával (`PM_*`); a kerék a saját találati pontjának anyagát kapja, ezért a négy kerék külön-külön vált felületet. A laborban az úttest látható hálójának saját ütközése ki van kapcsolva (az U03 építője alapból a látható hálóból képez ütközőt), különben a kerék két felületet találna; a sávok síkja a látható felülettől legfeljebb 1 cm-re tér el (az U03-G6 tűrése). Dísz-matrica soha nem cserél fizikai anyagot. Változat, ha a kerék-lekérdezés a célverzióban nem a sáv anyagát adja: kerekenkénti súrlódás-szorzó közvetlenül a mezőből — csak akkor, ha a W-4x2 ugyanazt az eredményt adja.
- A megjelenítés a mezőt bilineárisan mintavételezi: ez a látható határt a cella szélétől legfeljebb fél cellával (0,25 m) viszi el, a részletzaj további legfeljebb 0,25 m-rel. A kép és a fizika zónahatára így 0,5 m-en belül marad.
- **Kapcsolat az U03 kódjával** (enélkül a nedves futam hamis): (1) a pályaadat felületzónái továbbra is az U02 négy azonosítójából állnak (U03 V-15), a két új azonosító csak ütközőanyagként létezik; (2) az AI sebességprofiljának felület-bemenetét a laborban az `ApexWetness` adja a versenyív alatt, 1 m-es mintánként — átázott zónán a burok `wet_asphalt` sora, álló tócsán ugyanaz a fenti aránnyal szorozva; e nélkül az AI száraz tempóval hajtana a vízbe; (3) a versenybíró a `standing_water`-t az úttesthez, a `wet_kerb`-öt a rázókőhöz sorolja, különben a tócsa hamis pályaelhagyást adna; (4) `dry` preseten az AI-profil és a versenybíró kimenete bitre azonos az U03-éval (CI-teszt).
- A többi anyag (autó, fal, festés) `Wetness` paramétere is az `ApexWetness` értéke; saját nedvesség-állapotot anyag, effekt vagy hang nem vezethet.
- **„Nem mindenhol tükör":** `rain_medium` preseten a tükrözően sima (érdesség < 0,15) útfelület a látható útfelület 10–45%-a (W13-G7); a mérés az érdesség-nézet képeiből történik a mérőkamerákból.
- **Próbák:** W-GRID — 1000 seedelt ponton a megjelenítésnek átadott mező-pufferből visszafejtett zóna és a lefelé indított találat fizikai anyaga, valamint **kép-ellenpróba**: az MK-2 és az MK-3 érdesség-nézetének 200 seedelt tócsa-képpontja (érdesség ≤ 0,05) visszavetítve az ütközőfelületre, ahol az anyag csak `standing_water` lehet; W-4x2 — kombinációs próbapad a mérőegyenesen: 2 × 2 csempe a tesztautó tengelytávjával és nyomtávjával, zónájuk adatból állítható → mind a 16 kerék–felület kombináció álló helyzetben, majd átlépés merőleges és 30°-os illesztésen 0,3 g fékezéssel; W-KERB — a nedves rázókő érintése.

### 4.8. Látványlabor (`L_Dev_WetNightLab`): pálya, fény, expozíció

**Pálya.** Azonosító: `dev-wetnight-lab`; forrás: `ue5/Data/Tracks/dev/dev-wetnight-lab/track.json` (az U03 4.1 fejlesztői pályáinak helye), ebből az U03 átváltója írja a `ue5/Data/Tracks/dev-wetnight-lab.ue.json` fájlt, a szintet az U03 szkriptelt pályaépítője építi; kézzel írt `.ue.json` tilos. A pályának az U03 validátorát (V-01…V-16) hibátlanul kell teljesítenie. Az A-szakasz az alábbi táblából generált. Ha a közös `harbor-night` pályaadat később elkészül, az A-szakasz abból vágott középvonalra cserélhető, de ez új `TrackVersion`: a korábbi képek és mérések nem vethetők össze vele, és az U04-G4…G10 újrafut. A hurok zárt, hogy az U03 versenybírója és AI-ja köröket futhasson, és a mérési ablak elérje a 60 s-ot (W19 4.2).

| Szakasz | Hossz | Tartalom | Mérőkamera |
|---|---|---|---|
| A1 rajtegyenes | 160 m, 14 m széles | célvonal az A1 kezdetétől 102 m-re; 24 rajthely 8 m-enként a célvonal mögött (U03 V-12), ebből az első 12 az A1-en van, ezek használtak; féktávtáblák az ív előtt 150, 100 és 50 m-rel (az A1 46., 96. és 146. méterénél) | MK-1 (a játékos rajthelye) |
| A2 kiemelt kanyar | 36 m féktáv + 54 m ív (28 m sugár, 110°) | LED-fal a külső íven, az előtetője alatt száraz mintasáv (fedett: W = 0), rázókő, lefolyó a belső íven, tócsa-foltok — így mindhárom vízzóna egy képen látszik | MK-2 (bejárat), MK-3 (kijárat) |
| A3 rakparti gyors ív | 170 m (300 m sugár) | daru- és konténersor-sziluett, korlát, vízfelület | MK-4 |
| A4 fedett aluljáró | 40 m | száraz zóna (fedett: W = 0), fényváltás | MK-5 (be- és kijárat) |
| A5 boxutca-bejárat | 60 m | lezárt díszlet-elágazás festett jelekkel; a pályaadatban nem boxág, ezért az U03 V-13 és V-14 szabálya nem érinti | MK-6 |
| B záró szakasz | ≈ 1 210 m, nem pontozott | visszavezető ívek és egyenes, majd közvetlenül az A1 előtt **520 m-es mérőegyenes** kontraszt-célokkal és a W-4x2 próbapaddal; azonos fények és vízállapot | — |

Az A-szakasz hossza 160 + 90 + 170 + 40 + 60 = **520 m** (a 400–600 m-es sávban), a hurok kb. 1 730 m.

- **A mérőegyenes hossza számolt.** A V-VIS-12 oszlopa 12 autó, 20 m-es közökkel, 180 km/h-val (50 m/s). Nedvesen, esőgumin, 4 mm-es vízfilmen (0,62-es arány) a GT3 a W06 4.9 gyorsulási sávjából becsülve kb. 290 m alatt éri el ezt a sebességet. Ehhez jön 1 s mérési ablak (50 m), az oszlop hossza (11 · 20 = 220 m) és a 28 m-es ív előtti fékezés (kb. 140 m), összesen kb. 700 m. A mérőegyenes, az A1 és az A2 féktávja együtt 520 + 160 + 36 = 716 m. A V-GHOST 200 km/h-ja ugyanitt belefér (kb. 410 m felfutás és 175 m fékezés). A becslést az első futás sebesség-idősora igazolja; ha a mezőny a mérési ablakban nem tartja a 180 km/h-t (± 5 km/h), a mérés érvénytelen, és az egyenes nő.
- **A hurok záródása számolt:** A2 és A3 balos; az A5 után 40 m sugarú 56°-os balos ív, 567 m egyenes, 30 m sugarú 161°-os balos ív, majd a mérőegyenes. A fordulás összege 360°, a maradék kb. 1 m eltérést a generátor az ívszögekkel tünteti el (U03 V-01); a legkisebb szakasztávolság kb. 60 m (V-08).
- **Kapuk az A1 kezdetétől:** 0, 102 (célvonal), 250, 418 és 520 m, a B-n négy egyenlő közzel (kb. 300 m), a V-10 100–400 m-es sávjában. A `segment_id` így egyértelműen megmondja, melyik szakaszon készült a képkocka: az `A` részablak a 0–520 m közti, az A2–A3 a 102–418 m közti kapuközöket jelenti.
- A versenyív az A-szakaszon külső–belső–külső ív, nem középvonal: a gumicsík, a V-LINE és az AI is ezt használja.

**Három cél, három mélységi szint.** A szakasz legyen vezethető (látszik az ív és a féktáv), helyspecifikus (három jellegzetes hely: LED-falas visszafordító, darus rakpart, aluljáró-portál) és anyagában hihető. Közeli réteg (0–30 m): végleges minőségű útfelület, rázókő, festés, lefolyó, védőfal- és kerítésmodulok. Közép (30–250 m): szürke-doboz tömegek emisszív ablak- és LED-mezőkkel, lámpaoszlopok, korlát. Távoli (250 m fölött): városi sziluett-lapok és égbolt. A készlet (`/Game/Apex/Environment/Kits/Graybox`) zárt, egyszerű modulokból áll, szkriptből. A labor autói ideiglenes fényszóró- és hátsólámpa-készletet kapnak adatból.

**Négy fényréteg, külön kapcsolóval** (`Apex.Lab.Layer emissive|key|reflection|ambient 0/1`): emisszív háló (lámpabúra, LED-fal, ablak) · valódi útfény (13 oszlop az A-szakaszon 40 m-enként, váltott oldalon, 4000–5700 K) · tükröződés · környezeti derítés (égbolt, városi fény).

**Munkasorrend** (minden lépés külön állapot, képpárral):

1. Nappali kontroll ugyanazon a szakaszon — ha nappal nem áll meg, az éjszaka csak eltakarja.
2. Kulcsfények **rögzített állványról, rögzített expozícióval, köd és többlet-bloom nélkül**, csak a `key` réteggel: az aszfalt a sötét zónákban is olvasható, és a fénypontok nem égnek ki összefüggő fehér mezővé.
3. Emisszív réteg, tükröződés, derítés egyenként hozzáadva.
4. Expozíció-átmenet követő és pilótaszem nézetben, a játék alapértelmezett expozíciójával.
5. Köd, bloom, színhangolás csak ezután; minden lépés egy F-OFAT sor.

Indokolatlanul sötét felületnél a fény erősítése előtt a Lumen felület-gyorsítótár (Surface Cache) nézete vizsgálandó: ha ott hiányos vagy fekete a modul, a hiba a háló felosztásában van, és kisebb, zárt modulokkal javítandó (a kézikönyv 9. fejezete).

**Mérőszámok:**

- **Olvasható aszfalt (V-LINE):** a játék **alapértelmezett** expozíciójával, HUD nélkül (rögzített expozícióval a küszöb a játékos képéről nem mondana semmit); az ideális ív mentén 10 m-enként egy szondakamera (1,2 m magasan; a kép közepe 15 m-rel előrébb éri az ívet); a kép középső 20% × 20%-ának átlagos megjelenített fényessége 8 bites sRGB-ben: **minimum ≥ 25, a megvilágított zónákban 60–110** (W15-G3). Megvilágított az a pont, amely kulcsfény célpontjától legfeljebb 10 m-re van (`lit_radius_m`).
- **Kiégés:** a csak-kulcsfényes állványképeken a legnagyobb összefüggő kiégett folt (mindhárom csatorna ≥ 250) ≤ a kép 1%-a. Levezetés: egy 0,6 m széles lámpafej 20 m-ről, 60°-os látószöggel, 1920 képpont szélességben ≈ 50 képpont (≈ 0,1% terület), kétszeres fényudvar-sugárral ≈ 0,4% — az 1% fölötti folt már összeolvadt fehér mező.
- **Szürke-kalibráció (V-CAL):** a 18%-os szürke gömb megjelenített értéke a nappali kontrollon 110–128; az éjszakai preseten az első elfogadott kalibrációkor rögzített célérték ± 8 (W11-G2).
- **Expozíció-robusztusság:** az automata expozíció a preset alapértéke körül ± 1 fényértékre korlátozott, középre súlyozott (W11 4.1). Próba: a pályaszéli 18%-os szürke kártya megjelenített értéke (a) világító HUD-próbapanellel (a kép 12%-án — a QG-HUD-01 legnagyobb fedése) és anélkül, (b) 40% égbolttal és lefelé döntött kamerával, (c) a követő ↔ pilótaszem váltás előtt és 1 s-mal utána **legfeljebb 8 egységgel tér el** (a W11-G2 tűrése). A szerkesztő nézetablakának expozíciója nem bizonyíték: csak a csomag alapértelmezése számít.

**Mérőkamerák.** MK-1…MK-6 a W15 4.8 szerepeivel. Mindegyikhez három állás tartozik: `T` rögzített állvány (rögzített látószög, késleltetés nélkül, rögzített expozíció), `K` követő és `P` pilótaszem nézet a `WL_MK<n>` jelölőre helyezett autóból (`Apex.Vehicle.Place`). Az állások adatból jönnek (`ue5/Data/Graphics/lab_cameras.json`); a kamera semmilyen értéke nem hat vissza a járműre.

### 4.9. Niagara: eső és permet

| Rendszer | Mihez kötött | Viselkedés | Keret (`high`) |
|---|---|---|---|
| `NS_Rain_Far` | a kamerát követő térfogat, 15–120 m | hulló csíkok, főleg ellenfényben látszanak; fedett szakaszon (A4) nincs | esőcsík ≤ 12 000 |
| `NS_Rain_Near` | a kamera 15 m-es körzete | közeli cseppek és csíkok; pilótaszem nézetben külön sűrűség-szorzó | az esőcsík-keret része |
| `NS_WheelSpray` | **a kerék világbeli érintkezési pontja** (a fizikai állapotból) | érintkezési cseppek + hátrafelé terülő ködfelhő | ≤ 1 500 élő részecske közeli autónként |

A Niagara-rendszer vékony megjelenítő: minden döntés (ráta, kezdősebesség, keret) kódból érkezik felhasználói paramétereken át. Létrehozás szkriptből, ha a célverzió engedi; különben rendszerenként legfeljebb 15 lépéses, dokumentált kézi lépéssor képernyőképes visszaigazolással, a paraméterlista visszaolvasó ellenőrzésével.

**Kibocsátási modell (`ApexCore`, tiszta függvény), kerekenként:**

`ráta = (N_max / (4 · τ)) · g(zóna) · clamp((v_eff − v_0) / (v_1 − v_0), 0, 1) · érintkezés`

ahol `v_eff = max(|ω| · r, v_talaj)` [m/s]; `v_0` = 5 m/s (alatta nincs permet — szinte álló autó körül nincs csóva); `v_1` = 50 m/s (180 km/h, a W13 láthatósági próbájának sebessége); `g` = 0 (száraz), 0,5 (átázott és nedves rázókő), 1,0 (álló tócsa); `τ` = 1,2 s élettartam; `érintkezés` ∈ {0, 1}; `N_max` a szint kerete. A `v_0`, `v_1`, `g`, `τ` a `ue5/Data/Graphics/particles.json` hangolható adatai; a képlet alakja rögzített. Kezdősebesség: a jármű sebességével ellentétes és felfelé mutató összetevő; a szélnek csak a haladásra merőleges összetevője hat, ezért a járműhöz rögzített rendszerben az előre mutató összetevő soha nem pozitív (egységteszt: `v_0` fölötti minden sebességre és 15 m/s-ig terjedő, tetszőleges irányú szélre).

- **Két költségprofil:** a kamerától 60 m-en belüli autók négy kerék-kibocsátót kapnak; 60 és 250 m között egyetlen egyszerűsített hátsó csóvát (a keret legfeljebb 25%-a); 250 m fölött semmit. A keretet elosztó osztja ki (előbb a játékos, utána távolság szerint); **a keretet semmi nem lépheti túl** (W13-G4), elfogyásakor a távoli kibocsátók ritkulnak. Ellenőrzés `high` szinten: 12 000 esőcsík + 12 · 1 500 = 30 000 ≤ 60 000. A kép középső felében az átlagos túlrajzolás ≤ 4 réteg (W13 4.6), ha a motor túlrajzolás-nézete a csomagban elérhető; ha nem, ez a sor NOT RUN, és a GPU-többlet dönt.
- A részecskék csak olvasnak a szimulációból, soha nem hatnak vissza; a kibocsátó helyét senki nem másolja kézzel — a kerék-csontból és az érintkezési pontból jön.
- **Esőlámpa:** nedves preseten minden autón villogó piros hátsó fény (emisszív felület + kis hatósugarú fény) — a láthatóság eszköze.
- **Láthatósági gyakorlat (V-VIS-1, -2, -12)** a mérőegyenesen, `rain_heavy` preseten, 180 km/h-val: a játékos egyedül, egy autó mögött 20 m-rel, majd a 12 autós mezőny mögött halad; kontraszt-célok 20, 40, 60, 80 és 100 m-en. Olvashatósági távolság: a legtávolabbi cél, amelynek kontrasztja a végső képen ≥ 0,15 (W13 4.8). A jegyzőkönyv megjelöli azt a képkockát, ahol elveszik a rázókő, a féktávtábla, az elöl haladó esőlámpája vagy az út belső széle. Javítási sorrend: előbb elhelyezés, méret, szín; utána a köd (mélységet adjon, ne takarjon); a részecskeszám növelése nem megoldás. Képsebesség-gondnál először a távoli kibocsátók és a túlrajzolás csökken.

### 4.10. Mérés: képkockaidő és költségkeret

- **Definíció (W19 4.1):** a képkockaidő az a legrövidebb köz, amellyel a játék a képkockákat elő tudja állítani — **nem** a megjelenítési köz. Etalon a **B mód**: feloldott képfrissítés (`bUseVSync` ki, `FrameRateLimit` 0, `-ApexFrameCap=0`). A percentilisek a mérési ablak **minden** képkockáján, legközelebbi rang módszerrel számolódnak; kiugró érték nem dobható el. A mód a `result.json` kötelező mezője; különböző módú mérések nem vethetők össze.
- **Két adatforrás, két külön futás.** (1) `ApexFrameLog` — könnyű, képkockánkénti napló az U02 gyűrűpufferén (`frame_id, frame_ms, game_ms, render_ms, gpu_ms, res_scale, segment_id, camera`); **a kapu ebből számol**. A játék-, a render- és a GPU-idő a motor saját képkockánkénti értéke (amelyet a `stat unit` is mutat; a lekérdezés neve a célverzió fejlécéből veendő); ha a GPU-idő nem érhető el: „n/a", becslés nincs. (2) **Unreal Insights** felvétel az ok-kereséshez (CPU játék/render, GPU, betöltés). A nyomkövetett futás p95-e legfeljebb 10%-kal lehet nagyobb a nem követetténél (a W19 mód-kalibrációs tűrése) — különben a csatornakészlet szűkítendő. A naplózó be/ki p95-különbsége ≤ 0,3 ms (U02 4.14).
- **A futószalag szakaszai nem adhatók össze:** a játékszál, a renderszál és a GPU átfedve dolgozik; a jelentés a három értéket külön oszlopban hozza, és megnevezi a korlátozó szakaszt.
- **Protokoll (W19 4.2):** csomagolt Development build (a próbák itt érhetők el; a Shipping-csomag mérése az U06 dolga), a `result.json` rögzíti; T-REF az `environment.json` szerint; hálózati áram, nagy teljesítményű energiaséma, más GPU-program nem fut; teljes képernyő, 1920×1080. Betöltés, 10 s előmelegítés a rajtrácson, rajt; a játékos autóját az U03 AI-ja vezeti (`-ApexAutoDrive=1`, új kapcsoló, csak Development buildben; a metaadatban „automata") a 7. rajthelyről (`-ApexGridSlot=7`). Ablak: a rajtjeltől a 3. kör végéig + 5 s, **legalább 60 s** (ha rövidebb, a körszám nő). Részablakok: `S1` = a rajt első 15 s-a; `A` = az A-szakaszon készült képkockák. A kapu a teljes ablakra, az `S1`-re és az `A`-ra **külön-külön** teljesítendő; öt ismétlés, a medián dönt. A hideg első futás külön jelölt; a kapu a betöltött futásokra vonatkozik.
- **Kulcsmérések:** F-K1 — teljes mezőnyös rajt (12 autó); F-K2 — nedves éjszakai kanyar sok fénnyel (A2–A3, a mezőny közepéből). Mindkettő követő és pilótaszem nézetben, `rain_heavy` preseten; nem két külön futás, hanem ugyanannak a futásnak két részablaka (F-K1 = `S1`, F-K2 = az A2–A3 kapuközei, 4.8).

**Felbontás-skála méréskor.** A kapu (U04-G6) a játékos alapbeállításával, bekapcsolt dinamikus felbontással fut. Minden különbség-mérés, F-OFAT és ADR-döntés viszont a szint alapértékén **rögzített** skálával készül, különben a szabályozó a többletköltséget felbontás-csökkenéssé alakítaná, és a mért különbség nulla közelébe esne.

| Tétel | Keret (T-REF, `high`) | Mérés | Forrás |
|---|---|---|---|
| GPU-idő | ≤ 13,4 ms | `gpu_ms` p95, F-K2 | W19 4.4 |
| Játékszál | ≤ 6,0 ms | `game_ms` p95, F-K2 | W19 4.4 |
| Árnyék | ≤ 2,5 ms | helyi fények árnyéka be − ki | W11 4.8 |
| Éjszakai helyi fények | ≤ 2,0 ms | `key` réteg be − ki | W11 4.8 |
| Anyagok | ≤ 1,5 ms | mesteranyag − egyszínű kontrollanyag | W11 4.8 |
| Nedves tükröződés | ≤ 1,2 ms | `rain_heavy` − `dry`, részecskék nélkül | W13 4.11 |
| Eső, permet, köd | ≤ 1,5 ms | be − ki, V-VIS-12 mozgó futás azonos seeddel | W13 4.11 |

A részköltség mindig **különbség-mérés** (egy vezérlő be − ki), nem profilozó-kategóriák összege. A permeté kivételével álló jeleneten készül: MK-2 `T` állás, 12 autó a jelölőkre helyezve, 600 képkocka `gpu_ms` mediánja, a két állapot háromszor váltogatva. Futó mezőnnyel a `rain_heavy` és a `dry` autói más úton és tempóban járnának, és ez a különbség a tükröződés költségének látszana. **Optimalizálási sorrend** (a kézikönyv 12. fejezete): előbb reprodukció és ok-keresés a felvételen; GPU-korlátos nedves szakaszon egyenként: tükröződés minősége és felbontása, sok fény árnyéka, áttetsző permet, a Lumen-tükröződés minőségi fokozata, árnyék-lapkeret, utófeldolgozás, végül a felbontás; CPU-korlátos mezőnynél: járműpéldányok, AI-frissítés, átfedés-események, rajzolási hívások.

### 4.11. Képelemzők és detektorok

`ue5/Tools/perf/imgcheck.py` — kizárólag a Python szabványos könyvtárával (a tulaj gépén nincs csomagtelepítés; saját, mintaképeken tesztelt PNG-olvasóval). A kapufuttató így helyben ítéletet ad, a CI pedig a visszaküldött bizonyítékon újraszámol; eltérésnél a státusz HOLD.

**Mintavétel.** A V-RUN minden 10. megjelenített képkockáról a játék maga ment egy 160×90-es, területátlaggal kicsinyített nyers képet, teljes PNG-t csak a legrosszabb öt képkockáról (a teljes képek tisztán Python-nal olvasva órákig tartanának). Ki nem rajzolt vagy üres képkocka mérése **érvénytelen**, nem bukott és nem PASS (W03 4.9).

| Elemző | Számítás | A küszöb forrása |
|---|---|---|
| Fekete-kép detektor | 160×90-es kicsinyítés; közel fekete = megjelenítési térben mért fénysűrűség < 0,02; arány a középső mezőben (x és y a 20–80%-os sávban); a legnagyobb összefüggő, tengelypárhuzamos fekete téglalap a W03 12.2 6. lépésének hisztogram-algoritmusával, a **teljes** kép arányában; átlagos fénysűrűség; pilótaszem nézetben a saját karosszéria maszkolva | W03 4.9, 12.2; KOZOS_ALAP 7. pont; a téglalap küszöbe: 12.4 |
| Nem véges képpont (képpont-őr) | a HDR jelenetpuffer NaN- és végtelen-képpontjainak száma és befoglaló téglalapja az utófeldolgozás **előtt**, a V-RUN minden 10. képkockáján és a V-NAN 8 autóirányából; a mérés motorbeli módja (beépített jelzés, vagy a puffer nyers lebegőpontos mentése) a célverzió dokumentációjából veendő, és a `cvar_map.json`-ban rögzítendő | QG-STAB-04; W03 4.10 |
| Jelzőszín | fejlesztési buildben a motor tartalék-anyaga élénk jelzőszínű saját anyagra cserélve, ha a célverzió beállítása engedi (a kulcs neve a dokumentációból veendő); a jelzőszín aránya + a napló hiányzó-shader sorai | a W03 jelzőszínének megfelelője |
| Aszfalt-fényesség | a V-LINE szondaképei (4.8) | W15-G3 |
| Kiégés | a legnagyobb összefüggő kiégett folt | a 4.8 levezetése |
| Tükröző arány | érdesség-nézet: a 0,15 alatti út-képpontok aránya az összes út-képponthoz | W13-G7 |
| Kontraszt-célok | a cél és a háttere közti kontraszt távolságonként | W13 4.8 |
| Szellemkép | a 200 km/h-val elhaladó autó mögötti nyom hossza képpontban, `clip-fixedstep` képsorból | W12 4.2 |
| Szürke kártya | a kártya-mező átlagos megjelenített értéke | W11-G2 |

**Önpróba:** minden elemző szintetikus képeken, ismert várt értékkel tesztelt (teljesen fekete; 30%-os fekete négyzet → bukás; 1%-os fekete téglalap a képmező szélén → a feketearány átengedi, a téglalap-küszöb megfogja; L-alak; jelzőszín-folt; ismert hosszúságú mesterséges nyom). A képpont-őr önpróbája a csomagban fut: a V-NAN jelenetébe tett, néhány képpontos, szándékosan 0/0-t adó felületet jeleznie és néven neveznie kell (a forrásobjektumot elkülönített kirajzolással azonosítja), a felület nélkül 0 az eredmény. Ha a motor a hibás értéket a mérési pont előtt kiszűri, az őr nem bizonyít semmit: ezt a jegyzőkönyv rögzíti, és a sor HOLD. A megrendelő hibaképét (12.4, 1. kép: a kép közepét fedő fekete téglalap) a „legnagyobb fekete téglalap" mérőszám azonosítja, az okát a képpont-őr — ez a hibaosztály az UE sávban sem maradhat észrevétlen, és hibajavítás csak a hibát kimutató, bukó próbával együtt zárható (KOZOS_ALAP 8/14).

### 4.12. Próbák, parancsok, küszöbfájlok

Az U02 önfuttató mechanizmusa bővül (`-APEXProbe=<jel>`; a végén `summary.json`, majd kilépés):

| Jel | Próba | Kimenet |
|---|---|---|
| V-CAL | kalibrációs jelenet: szürke, króm és fényezés-gömb, színtábla, csatornapróba | szürke érték, fényezés-képek |
| V-MK | MK-1…6 × `T`/`K`/`P` × öt változat: nappali kontroll; éjszaka `dry`, `damp`, `rain_medium`, `rain_medium` permettel | a pályakártya képei |
| V-DIAG | diagnosztikai nézetek az MK-2 állásból | alapszín, érdesség, normál, matricák ki |
| V-NAN | a tesztautó nyolc irányból (45°-onként), `K` és `P` nézet, mind a négy szinten; előtte az őr önpróbája | nem véges képpontok száma, helye, anyaga |
| V-LINE | szondakamerák az ideális íven | aszfalt-fényesség tábla |
| V-RUN | 12 autós, 3 körös futás követő és pilótaszem nézetben, nedves éjszakában és nappali kontrollon | fekete-kép és képpont-őr sorozat, klipek |
| V-VIS-1 / -2 / -12 | láthatósági gyakorlat nappali kontrollon és nedves éjszakában | olvashatósági távolság |
| V-GHOST | 200 km/h-s elhaladás állvány előtt, a 4.5 mátrixával | szellemkép |
| F-K1 / F-K2 / F-OFAT | 4.10, 4.3 | képkockaidő, hangolási napló |
| W-GRID / W-4x2 / W-KERB / W-SPRAY | 4.7, 4.9 | egyezési tábla, kerék–felület napló, kibocsátás |

Új parancsok: `Apex.Gfx.Level <szint>`, `Apex.Gfx.Dump`, `Apex.Wetness.Preset <név>`, `Apex.Wetness.Debug 0/1` (a zónák színezve, a fizikai sávok körvonalával), `Apex.Lab.Layer`, `Apex.Capture.Frame`, `Apex.Mat.Diag`, `Apex.Mat.Decals`, `Apex.Exposure.Fixed`. Indítókapcsolók: `-ApexGfxLevel=`, `-ApexWetness=`, `-ApexTimeOfDay=`, `-ApexAutoDrive=`, `-ApexResScale=<%>|auto` (rögzített vagy szabályozott felbontás-skála). Küszöbfájlok: `ue5/Data/Gates/visual.json`, `ue5/Data/Gates/perf.json`. Egy parancs mindenre: `Run-Gate.ps1 -Gate U04-ALL`; a bizonyíték a `ue5/Evidence/U04/<kapu>/` alá kerül.

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. Motor-változó, beállítási kulcs vagy API nevét csak a célverzió dokumentációjából vagy fejlécéből vedd, és a `cvar_map.json`-ban forrással rögzítsd. Egyszerre egy vezérlőt változtass, előtte–utána méréssel. Amit nem a CI igazol, az NOT RUN, amíg a tulaj bizonyítéka meg nem érkezik. Képet nem pontozol. Hibát csak a hibát kimutató, bukó próbával együtt javítasz. Egy feladat = egy PR.
>
> **Végrehajtási sorrend** (a számozás téma szerinti, nem időrend): 01 → 04, 05 → 06, 07 → 09 → 08 → 10 → 11 → 03, 02 → 12 → 13. Az ADR-U06 és ADR-U07 mérése (02, 03) a kész, nedves, kivilágított laboron, a mérőlánccal és a permettel zárható; előtte csak a CI-ben igazolható részük kezdhető el. Ugyanígy a 06 és a 08 gépi próbái (V-DIAG, W-GRID, W-4x2) a 09 pályaváza után futnak.

**T-U04-01 — Grafikai szintek adatfájlból**
Cél: 4.2. Lépések: `levels.json` és sémája; `cvar_map.json` forrás-oszloppal; `levels_build.py` (konfiguráció + várt tábla, forrás-hash); indítási dump (`APEX_GFX`); `Apex.Gfx.Level`, `-ApexGfxLevel=`; naplóelemző a dump és a várt tábla összevetésére. Elfogadás: U04-G1 része; az U04-G2 egyezési feltétele.

**T-U04-02 — A váz kapcsolóinak véglegesítése és ADR-U06**
Cél: 4.3, 4.4. Lépések: a konfiguráció akkori állapotának újraolvasása; F-OFAT próba és `TUNING_LOG.csv`; a 4.3 tábla minden sorának lezárása; ADR-U06 mérési táblával; a régi önálló sugárkövetéses kapcsolók végleges sorsa. Elfogadás: U04-G2; minden konfigurációs sor mellett mérés- vagy dokumentáció-hivatkozás áll.

**T-U04-03 — ADR-U07: élsimítás és felbontás-szabályozás**
Cél: 4.5. Lépések: `StepDynRes` modell és idősor-ellenőrző az `ApexCore`-ban, tesztekkel; a beépített szabályozó paraméterezése a borítékra; a skála naplózása; a 20 s-os javaslat-esemény; V-GHOST. Elfogadás: U04-G1 része; U04-G8.

**T-U04-04 — Mérőlánc: `ApexFrameLog`, Insights-futás, képkockaidő-elemző**
Cél: 4.10. Lépések: képkockánkénti napló; `ue5/Tools/perf/frametime.py` (legközelebbi rang percentilis, részablakok, korlátozó szakasz, ismétlések mediánja); Insights-felvétel külön futásban; F-K1 és F-K2; metaadat a `result.json`-ban; `-ApexAutoDrive=`, `-ApexResScale=`. Elfogadás: U04-G1 része (ismert sorozatokon a percentilis pontosan a várt); naplózó be/ki ≤ 0,3 ms.

**T-U04-05 — Felvételi protokoll, címkék, képelemzők**
Cél: 4.1, 4.11. Lépések: `Apex.Capture.Frame`; `clip-fixedstep` mód; metaadat-séma és -ellenőrző; `imgcheck.py` az elemzőkkel és az önpróbával; a képpont-őr motorbeli módjának kiválasztása és V-NAN; párosító eszköz. Elfogadás: U04-G1 része; az U04-G5 képpont-őr feltétele; az U04-G10 metaadat-feltétele.

**T-U04-06 — Útfelület-mesteranyag**
Cél: 4.6 (`M_Road_Master`, rázókő, festés). Lépések: textúra-generátor; gráfleíró; építő-szkript (A út) vagy generált kézi lépéssor (B út), visszaolvasó ellenőrzéssel; `MF_ORM_Unpack` és csatornapróba; `MF_Safe*` védett függvények; a nyolc réteg; diagnosztikai kapcsolók; V-DIAG. Elfogadás: U04-G3.

**T-U04-07 — Fényezés-mesteranyag, anyag-validátor, texel-sűrűség**
Cél: 4.6. Lépések: `M_CarPaint_Master`; `materials.json` és példány-létrehozó szkript; `material_lint.py` a számbiztonsági szabályokkal és hibás mintákkal; paraméter-őr az illesztőkben; `texel_density.py`; V-CAL jelenet. Elfogadás: U04-G3; a V-CAL képei megvannak.

**T-U04-08 — `ApexWetness`: egy forrás, két kimenet**
Cél: 4.7. Lépések: mező és kvantálás az `ApexCore`-ban, tesztekkel; mező-textúra előállítása; `PM_StandingWater`, `PM_WetKerb`; ütköző-sávok építése hézag-ellenőrzővel; az AI felület-bemenete és a bíró felület-osztályai (4.7); `Apex.Wetness.*`; W-GRID, W-4x2, W-KERB; a tapadási profil mérése. Elfogadás: U04-G1 része; U04-G4; az U02 felület-azonosítói és értékei változatlanok; `dry` preseten az U03-G5 szcenárióinak kimenete bitre azonos a sprint előttivel.

**T-U04-09 — A látványlabor építő-szkriptje**
Cél: 4.8 (pálya, készlet, mélységi szintek, mérőkamerák). Lépések: a `track.json` forrás és a záró szakasz generálása, átfuttatása az U03 átváltóján és validátorán; szürke-doboz készlet; a három jellegzetes hely; `lab_cameras.json` és `WL_MK*` jelölők; mérőegyenes kontraszt-célokkal és próbapaddal. Elfogadás: az U03 validátora 0 hibát ad; a pálya egy paranccsal újraépíthető, a második futtatás nem változtat; az U03 12 autós, 3 körös futama végigmegy rajta.

**T-U04-10 — Éjszakai világítás, expozíció, utófeldolgozás**
Cél: 4.8 (fényrétegek, munkasorrend, mérőszámok). Lépések: négy réteg kapcsolóval; ideiglenes autólámpa-készlet; nappali kontroll; kulcsfények rögzített állványról; rétegenkénti előtte–utána pár; expozíció-korlát, szürke kártyák és világító HUD-próbapanel; V-LINE, V-MK. Elfogadás: U04-G5; az U04-G8 expozíció-feltétele.

**T-U04-11 — Niagara eső és permet**
Cél: 4.9. Lépések: kibocsátási és sebességmodell az `ApexCore`-ban, tesztekkel; három rendszer szkriptből vagy dokumentált kézi lépéssorral; keret-elosztó; két költségprofil; esőlámpa; W-SPRAY, V-VIS. Elfogadás: U04-G1 része; U04-G7.

**T-U04-12 — Mérés, hangolás, végleges szintértékek**
Cél: 4.2, 4.10. Lépések: F-K1 és F-K2 mind a négy szinten; a költségkeret különbség-mérései; hangolás az optimalizálási sorrend szerint (soronként egy F-OFAT bejegyzés); a `levels.json` véglegesítése mérés-hivatkozásokkal. Elfogadás: U04-G6; az U04-G10 szintmátrixa.

**T-U04-13 — Labor C, pályakártya, kézi próba**
Cél: 12.2. Lépések: a Labor C futtatása a sablon szerint; a pályakártya váza a bizonyítékokból generálva; `pt_ref` kép az MK-2 és az MK-4 állásból, címkézve (ha az útkövető a célgépen elérhető); a tulaj pontozó űrlapja. Elfogadás: U04-G9; az `U04-ALL` egy paranccsal lefut.

## 6. Kódminőségi elvárások

- A vízállapot-kvantálás, a permet-modell, a szabályozó-modell és minden elemző az `ApexCore`-ban, illetve motor nélkül futó Python-eszközben él, tesztelve; a motor-osztályok és a Niagara-rendszerek vékony illesztők.
- Egy forrás: nedvességet csak az `ApexWetness` számol; szintértéket csak a `levels.json` ad; küszöb csak a `ue5/Data/Gates/` alatt él. Kódba égetett megjelenítési érték tilos.
- Minden motor-változó a `cvar_map.json`-ban szerepel, forrással; kódból közvetlenül írt, nem naplózott változó tilos. Kísérleti jelzésű motorfunkció csak ADR-rel kapcsolható be.
- A képkockánkénti úton nincs halomfoglalás, fájlművelet, világ-keresés; a permet paramétereit nem Blueprint-ciklus frissíti.
- Nem véges érték egyetlen anyag-, fény- vagy Niagara-paraméterbe sem kerülhet; a védett függvény a hibát nem elfedi, hanem a kizárt esetre definiált értéket ad, és a képpont-őr mellette is 0-t mér.
- Mértékegység minden név végén (`WaterFilmMm`, `SpeedMps`, `FrameMs`, `LuminanceSrgb8`); a 0–1 és a 0–255 fényesség-skála nem keveredhet.
- Ismeretlen szint-, preset- vagy felület-azonosítóra kontrollált hiba; néma tartalék tilos. A diagnosztikai ágak a Shipping-csomagba nem fordulnak be.
- Minden szerkesztő-szkript idempotens, a végén menti és listázza az érintett asseteket; minden új asset bejegyzést kap az `ASSET_REGISTER.csv`-ben.
- Fájl ≤ 500 sor, függvény ≤ 80 sor; valódi márka-, pálya- és helynév sehol.

## 7. Tesztterv

**1. Statikus (CI):** az U01 ellenőrzői; a `levels.json`, `cvar_map.json`, `wetness.json`, `materials.json`, `particles.json`, `lab_cameras.json` és a metaadat sémái; a forrás-oszlop megléte a `cvar_map.json` minden során; tiltott-szó lista; kereső a kódba égetett megjelenítési változókra és az aszfalt-család lakkréteg-paraméterére; a gráfleírók számbiztonsági lintje jó és szabályonként egy hibás mintán; a labor pályaadata az U03 validátorán.

**2. Egységtesztek (CI, `ApexCore`):** zóna-kvantálás a határokon (W = 0,15; H = 1,0 mm) és a mező bilineáris mintavétele; a tapadás-arány levezetése (0,38 / 0,62 = 0,61; 0,72 / 0,78 = 0,92); az AI-profil és a bíró a két új felület-azonosítóval, és `dry` preseten bitre azonos kimenettel; permet-ráta (álló autó, `v_0`, `v_1`, száraz zóna, levegőben lévő kerék) és a szél-szabály; `StepDynRes` — lépésválasz, 5 százalékpont / 0,5 s korlát, rögzítés három irányváltás után, a 20 s-os javaslat; percentilis legközelebbi rang módszerrel ismert sorozatokon; a képelemzők szintetikus képeken; a `levels_build.py` determinizmusa.

**3. Determinisztikus szcenáriók (CI):** rögzített keréksebesség- és zóna-idősor → kibocsátási idősor, kétszer futtatva bitre azonos; rögzített GPU-idő-sor → skála-idősor a borítékon belül; rögzített képkockaidő-napló → `summary.json` a várt ítélettel; a tulaj által visszaküldött bizonyítékok újraszámolása.

**4. Motor-automatizált tesztek (a tulaj gépe):** szintváltás után a feloldott értékek egyeznek a várt táblával; az anyagpéldányok paraméterei egyeznek a `materials.json`-nal; a mező-textúra és az `ApexCore` mezője 1000 ponton azonos; az ütköző-sávok hézagmentesek; a labor újraépítése nem változtat.

**5. Önfuttató próbák csomagolt buildben (a tulaj gépe):** a 4.12 tábla minden próbája; egy parancs: `Run-Gate.ps1 -Gate U04-ALL`.

**6. Képernyős és teljesítmény-ellenőrzés (a tulaj gépe):** V-MK képsor (6 kamera × 3 állás × 5 változat = 90 kép), V-DIAG, V-NAN, V-LINE, V-GHOST; F-K1 és F-K2 öt ismétléssel, mind a négy szinten; Insights-felvétel a két kulcsmérésről; `clip-realtime` a `high` szint két nézetéből.

**7. Kézi próba (a tulaj):** 10 perc vezetés a laborban, nedves éjszakában, mindkét nézetből, majd a 12 autós futam; pontozás a hat tengelyen (0–3), tengelyenként egy bizonyítékkal és egy megnevezett jó vagy hibás részlettel; a vékony rács, a permet és a tócsa-határ külön megfigyelve; összevetés a célkép-táblával (12.4).

## 8. QA-kapuk

**Belépési kapu:** az U03 kilépési kapui PASS (vagy dokumentáltan HOLD a tulajra váró soroknál); az U01 és az U02 kapui újrafuttatva zöldek; a T-REF `environment.json`-ja friss.

**Kilépési kapuk:**

| Kapu | Mérőszám | Küszöb | Parancs | Visszaküldendő |
|---|---|---|---|---|
| U04-G1 | `ApexCore` és Python-eszközök tesztjei | minden zöld; a detektor önpróbája a 30%-os fekete négyzeten a várt módon bukik | CI | a futás hivatkozása |
| U04-G2 | feloldott szintek és lezárt döntések | mind a négy szinten a dump 100%-ban egyezik a várt táblával; 0 ismeretlen változó; 0 forrás nélküli sor; friss profillal az alapszint `high`; ADR-U06 és ADR-U07 mérési táblával; a hangolási napló minden sora egyetlen vezérlőt változtat | `Run-Gate.ps1 -Gate U04-G2` | indítási naplók szintenként, `TUNING_LOG.csv`, ADR-ek |
| U04-G3 | mesteranyagok | validátor: 0 sértés a W11 tartományaival (aszfalt fémessége 0; száraz alapszín-fénysűrűség 0,04–0,12; száraz érdesség 0,6–0,95; csatornapróba hibátlan; lakkréteg az aszfalton nincs; 0 számbiztonsági sértés, minden paraméter véges); a szándékosan hibás minták mindegyike elutasítva; texel-sűrűség: a közeli felület ≥ 95%-a a szabvány 2×-es sávjában (W11-G5) | CI + `-Gate U04-G3` | validátor-kimenet, V-DIAG és V-CAL képek |
| U04-G4 | vízállapot: a két kimenet egyezése | W-GRID: 1000 pontból 0 eltérés a zónahatártól 0,25 m-nél távolabb (a W13-G1 megfelelője); kép-ellenpróba: a 200 tócsa-képpontból 0 olyan, amely alatt a zónahatártól 0,5 m-nél távolabb nem `standing_water` van; W-4x2: 16/16 kombináció helyes; átlépéskor a kerekek váltási időkülönbsége a tengelytávból, a nyomtávból és a sebességből számított értéktől ≤ 2 fizikai lépéssel tér el (két esemény, egyenként 1 lépés mintavételi bizonytalanság); érintkezésvesztés 0; W-KERB: a rázókövön lévő kerék naplójában `wet_kerb`, a többiében a saját felülete; a mért tapadási profil mindhárom zónára megvan, eltérése a névlegestől ≤ 10%; merőleges átlépés után 50 m-en az oldalirányú eltérés ≤ 0,05 m (az U02 M-ROLL arányából: 0,2 m / 200 m); tükrözően sima arány 10–45% (W13-G7) | `-Gate U04-G4` | egyezési tábla, telemetria, érdesség-nézet képei |
| U04-G5 | sötét kép és hibás képpont — a QG-STAB-02 és a QG-STAB-04 megfelelője | V-RUN, mindkét nézet. Nappali kontroll: képkockánként ≤ 2% közel fekete képpont a kép középső 60%-ában, egyetlen képkocka sem > 10%. Éjszaka, nedvesen: ≤ 2% / képkocka, pilótaszem nézetben a kilátási maszkon belül (W13) **és** V-LINE: minimum ≥ 25, megvilágított zónában 60–110 (W15-G3). Mindkét változatban: a legnagyobb fekete téglalap ≤ a teljes kép 0,5%-a (levezetés: 12.4); nem véges képpont 0 a V-RUN-on és a V-NAN minden irányában, az őr önpróbája után; jelzőszín 0%; kiégett folt ≤ 1% | `-Gate U04-G5` | a legrosszabb öt képkocka, V-LINE tábla, a képpont-őr naplója |
| U04-G6 | képkockaidő — a QG-PERF-01 megfelelője | T-REF, 1920×1080, `high`, nedves éjszaka, 12 autó, követő és pilótaszem nézet, B mód, bekapcsolt dinamikus felbontás: **p50 ≤ 12 ms, p95 ≤ 16,7 ms, p99 ≤ 25 ms** a teljes ablakra, az `S1`-re és az `A`-ra; a skála időátlaga ≥ 90%, a minimumon ≤ 1% idő, nincs 100 ms fölötti köz (W19-G3); öt ismétlés p95-értékének relatív szórása ≤ 5% (W19-G1); a 4.10 költségkerete teljesül | `-Gate U04-G6` | `ApexFrameLog` fájlok, `summary.json`, Insights-felvétel |
| U04-G7 | eső és permet | álló autónál, `v_0` alatt és száraz zónán a kibocsátás 0; az élő részecskék száma soha nem lépi túl a szint keretét (W13-G4); GPU-többlet ≤ 1,5 ms (W13 4.11); az A4 fedett szakaszán 0 esőrészecske és `W` = 0 (W13-G6); olvashatósági távolság éjszaka a 12 autós mezőny mögött ≥ 30 m, a nappali kontrollon ≥ 100 / ≥ 60 / ≥ 40 m (W13-G5); az elöl haladó esőlámpája a V-VIS-2 minden világító fázisú képkockáján kimutatható | `-Gate U04-G7` | W-SPRAY és V-VIS összesítők, a megjelölt képkockák |
| U04-G8 | mozgási stabilitás, szabályozás, expozíció | szellemkép ≤ 2 képpont rögzített és dinamikus skálával (W12-G1); a skála álló terhelésnél ≤ 3 irányváltás / 30 s és ≤ 5 százalékpont terjedelem (a W12-G3 megfelelője); a szürke kártya eltérése ≤ 8 egység a HUD-, az égbolt- és a nézetváltás-próbán, V-CAL nappal 110–128 (W11-G2) | `-Gate U04-G8` | V-GHOST képsor, skála-idősor, kártya-értékek |
| U04-G9 | Labor C és pályakártya — a QG-VIS-01 megfelelője | a 12.2 leadandói teljesek; a pályakártyán **mind a hat tengely ≥ 2, kizáró ok nélkül**, kizárólag `packaged` képekből; a tulaj pontoz | kézi + `-Gate U04-G9` | a kitöltött pályakártya, a Labor C jegyzőkönyve |
| U04-G10 | címke-fegyelem és szintmátrix | a bizonyítékok 100%-a érvényes metaadattal és címkével; a pályakártyán 0 nem `packaged` kép; mind a négy szinten teljesülnek az U04-G5 feltételei (a QG-STAB-04 is minden szintet kér), és `low` szinten is ≥ 30 m az olvashatósági távolság; a szintek képkockaideje feljegyezve | `-Gate U04-G10` + CI | metaadat-jelentés, szintenkénti képek és összesítők |

Az U04-G2…G10 csak a tulaj gépén adható ki; bizonyíték nélkül **NOT RUN**, soha nem PASS. `-dirty` buildre, nem B módú mérésre és nem `packaged` képre kapu nem adhat PASS-t.

## 9. Nulla-regresszió ellenőrzőlista

- [ ] U01-G1…G7 újrafuttatva és zöld (fordítás, csomag, minták, higiénia); az indítópálya továbbra is elindul és kilép.
- [ ] U02-G1…G9 újrafuttatva és zöld `high` szinten (a G9 séma-ellenőrzője a két új felület-azonosítóval bővült, a régi futásokon is zöld), és a U02-G10 telemetria be/ki sora ≤ 0,3 ms; a `dry_asphalt`, `wet_asphalt`, `kerb`, `grass` azonosítói és tapadási értékei változatlanok; az M-SPLIT eredménye tűrésen belül azonos.
- [ ] Az U03-G1…G9 újrafuttatva (a G10 kézi próbája az U04 kézi próbájával együtt): a 12 autós, 3 körös futam a kontrollpályán és a Labor B-pályán tűrésen belül azonos eredményt ad; a `segment_id` változatlan.
- [ ] Az U03 AI-ja és versenybírója csak a 4.7 szerinti felület-bemenettel bővült; `dry` preseten az U03-G5 futamnapló-hashei változatlanok.
- [ ] A grafikai szint nem hat a szimulációra: ugyanaz az M-BRK-200 és P-STEP `low` és `ultra` szinten az U02-G8 tűrésén belül egyezik.
- [ ] A dinamikus felbontás, a részecskék, a naplózó és a felvétel be- vagy kikapcsolása nem hat vissza a járműre (P-STEP azonos tűrésen belül); a kamera és a látvány semmilyen értéke nem ír a parancsútba.
- [ ] A változtatás csak `ue5/**` alatt történt; a `game/**` és a legacy érintetlen; a megrendelő célképei nincsenek a repóban.
- [ ] A `levels.expected.json` a forrásból újragenerálva bitre azonos; a `cvar_map.json` minden sora forrással áll.
- [ ] Hangolás után minden korábban PASS U04-kapu újrafutott (a `levels.json` vagy a `cvar_map.json` egyetlen sorának változása is az U04-G2, G5, G6 és G8 sort indítja).
- [ ] Az `L_Dev_Proving`, az `L_ApexOval` és az `L_Dev_RaceLab` pályák és építő-szkriptjeik változatlanok; az új fizikai anyagok hozzáadás jellegűek.
- [ ] Az U01 konfigurációs szabálya áll: nincs igazolás nélküli sor; a régi önálló sugárkövetéses kapcsolók csak ADR-bejegyzéssel szerepelhetnek.
- [ ] A Shipping-konfigurációban nincs diagnosztikai parancs, jelzőszínű tartalék-anyag és felvételi mód.

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| A `high` szint nem fér a 12 / 16,7 / 25 ms-ba T-REF-en | U04-G6 bukik | a 4.10 optimalizálási sorrendje; az ADR-U06 szoftveres ága; a szint tartalmának csökkentése mérés alapján — a küszöb nem lazítható |
| A „jármű és nézet" és a „környezeti identitás" tengely szürke-dobozzal és tesztautóval nem éri el a 2-t | U04-G9 HOLD | három jellegzetes hely és három mélységi szint a laborban; látványlabor-autóként az ADR-U03 tartalék útja (a motor jármű-sablonjának autója, nem kiadható) a fényezés-anyaggal; ha így is 2 alatt marad: HOLD az U05 első autójáig, a kártya „mi nem adható át" sorában rögzítve |
| Nem véges képpont egy anyagból, fényből vagy effektből | a bloom és az időbeli lépések a fél képernyőt feketére kenik (DEF-046) | számbiztonsági szabályok és lint (4.6); paraméter-őr; képpont-őr minden szinten (4.11); a bloom kikapcsolása nem javítás |
| A képpont-őrnek a célverzióban nincs használható motorbeli módja | a hiba csak a képen látszana | nyers puffermentés mint tartalék; amíg egyik sem működik, a sor NOT RUN, a téglalap-küszöb addig is véd |
| A célverzió változónevei eltérnek az ügynök tudásától | hatástalan beállítás | név csak dokumentációból; indítási dump; ismeretlen változó = FAIL |
| Az anyaggráf vagy a Niagara-rendszer nem építhető szkriptből | kézi munka | B út: generált lépéssor, képernyőkép, visszaolvasó ellenőrzés |
| A procedurális felület nem elég hihető | a „felület" tengely 2 alatt | szabad licencű beolvasott készlet nyilvántartással (4.6) |
| A kerék-lekérdezés nem a találati sáv fizikai anyagát adja | a kép és a tapadás szétcsúszik | W-4x2 a feladat első napján; változat: kerekenkénti súrlódás-szorzó a mezőből |
| A beépített dinamikus felbontás leng vagy nem paraméterezhető | villódzó élesség | az ADR-U07 C, majd A változata |
| A hardveres követés hibás vagy drága | romló kép vagy idő | az ADR-U06 tartaléka |
| A permet eltakarja a pályát | olvashatatlan kép | V-VIS; elhelyezés, méret, szín, majd köd — nem részecskeszám |
| A nyomkövetés vagy a felvétel torzítja a mérést | hamis percentilis | két külön futás; a 10%-os és a 0,3 ms-os ellenőrzés |
| Az éjszaka eltakarja a hibát | hamis PASS | nappali kontroll minden mérőkameránál; rögzített expozíciós képek |
| A tulaj ideje szűkös | NOT RUN kapuk | `U04-ALL` egy parancs; automatikus bizonyíték-csomag; a pontozó űrlap a képekkel előre kitöltve |

**Visszaállás:** minden megjelenítési döntés adat — a `levels.json`, a `cvar_map.json` és a `materials.json` egy-egy commit visszavonásával az előző állapot áll vissza, és a `TUNING_LOG.csv` megmondja, melyik sor mit váltott. A `-ApexGfxLevel=` kapcsolóval bármelyik szint kényszeríthető; a `-ApexWetness=dry` a teljes vízállapotot kiveszi (a fizika az U02 száraz felületeire áll vissza, az AI és a bíró bemenete az U03 eredetije); a dinamikus felbontás konfigurációból az ADR-U07 A változatára váltható. A tulaj gépén a korábbi csomag könyvtára érintetlen marad — új csomag mindig új könyvtárba kerül.

## 11. Leadandók és Definition of Done

**Leadandók:** `levels.json`, `cvar_map.json`, szint-generátor és indítási dump; ADR-U06 és ADR-U07 mérési táblával; `TUNING_LOG.csv`; `M_Road_Master`, `M_CarPaint_Master`, anyagpéldányok, gráfleírók, védett anyagfüggvények, textúra-generátor, validátor számbiztonsági linttel, texel-sűrűség-eszköz; `ApexWetness` az `ApexCore`-ban, mező-adatok, két új fizikai anyag, kombinációs próbapad; `L_Dev_WetNightLab` építő-szkripttel, szürke-doboz készlettel és az MK-1…MK-6 állásokkal; három Niagara-rendszer keret-elosztóval; `ApexFrameLog`, `frametime.py`, `imgcheck.py`, képpont-őr önpróbával; felvételi parancsok és metaadat-séma; a V-, F- és W-próbák; `visual.json`, `perf.json`; a Labor C jegyzőkönyve; a labor pályakártyája; `ue5/Evidence/U04/`.

**Kész, ha:**

- [ ] a T-U04-01…13 lezárva;
- [ ] U04-G1 PASS a CI-ben;
- [ ] U04-G2…G10 PASS a tulaj visszaküldött bizonyítékával — vagy dokumentáltan NOT RUN, illetve HOLD, és a sprint HOLD;
- [ ] a 4. fejezet minden pontjához van lezárt feladat, lefutott teszt és kapu-eredmény (12.5);
- [ ] a 9. fejezet listája kipipálva;
- [ ] a `plans/README.md` állapottáblája frissítve.

## 12. Függelék

### 12.1. A közös kapuk megfeleltetése

| Közös kapu | UE-kapu | Mérés | Eltérés a web méréstől |
|---|---|---|---|
| QG-VIS-01 | U04-G9 | pályakártya, hat tengely, a tulaj pontoz | a web az elfogadott hős-pályán pontoz; itt a labor-szakaszon, szürke-doboz környezettel — a teljes pálya kártyája az U05 dolga |
| QG-PERF-01 | U04-G6 | F-K1, F-K2, `ApexFrameLog`, B mód | a küszöb azonos (a D-REF sor számai); gép: T-REF; mezőny: 12 autó (a 20 autós mérés az U06 mátrixa); ablak: 3 kör a laborhurkon, `S1` és `A` részablakkal |
| QG-STAB-02 | U04-G5 | V-RUN, V-LINE | a detektor definíciója azonos; a jelzőszínt a tartalék-anyag cseréje és a naplóelemzés adja; éjszakára a W15-G3 feltétele is érvényes |
| QG-STAB-04 | U04-G5 | V-RUN, V-NAN | a küszöb azonos (0); a mérés motorbeli módja a célverzió szerinti; a „minden autóval nyolc irányból" itt az egyetlen tesztautó, a három végleges autóra az U05-ben ismétlendő |
| W13-G1 | U04-G4 | W-GRID | „egy kvantálási lépés" helyett a zónahatár 0,25 m-es sávja a tűrés |
| W13-G4, W13-G6 | U04-G7 | W-SPRAY, V-VIS | a keret azonos; a túlrajzolás csak akkor mérhető, ha a nézet a csomagban elérhető |
| W13-G5, W13-G7 | U04-G7, U04-G4 | V-VIS, tükröző arány | a küszöb azonos; a teljes mezőny itt 12 autó |
| W19-G1, W19-G3 | U04-G6 | öt ismétlés, skála-idősor | a W19-G3 zárolt futást kérő sora (kihagyott képkocka ≤ 1%) az U06 mátrixának része |
| W12-G1, W12-G3 | U04-G8 | V-GHOST, skála-idősor | a szimulációs hash helyett tűréses egyezés (U02-G8) igazolja, hogy a skála nem hat a szimulációra |

### 12.2. Labor C — leadandó-sablon és pályakártya

| Elem | Tartalom |
|---|---|
| Rögzített feltételek | ugyanaz a szakasz (A2–A3), autó, megjelenítő, szint (`high`) és napszak; build-azonosító |
| Három anyagzóna | száraz (az előtető alatti mintasáv), átázott, álló tócsa — az MK-2 és az MK-3 képén mindhárom látszik |
| 1. kontroll | világítás nélküli, illetve rögzített expozíciós kép (`T` állás) |
| 2. kulcsfények | csak a `key` réteg; utána rétegenként egy előtte–utána pár; színhangolás csak a végén |
| 3. vízállapot-kontrollok | `dry` · `damp` (nedvességtérkép, tócsa nélkül) · `rain_medium` (tócsa) — azonos pontból |
| 4. permet | a tócsás változat permettel, 1, 2 és 12 autóval |
| Leadandó képek | azonos pontból előtte–utána, pilótaszem és követő nézetben (MK-2, MK-3) |
| Egy rövid futás | a V-RUN egy köre `clip-realtime` felvételen, mindkét nézetből |
| 2–3 mérhető költség | például a kulcsfények, a nedves tükröződés és a 12 autós permet GPU-többlete (ms, különbség-mérés) |
| Döntés | mi marad, mi megy vissza; megnevezve, mit tett láthatóvá a változás (például féktávtábla, esőlámpa), és mi nem változott |

**Pályakártya** (`ue5/Docs/track-cards/dev-wetnight-lab.md`; a vázát eszköz állítja össze a bizonyítékokból): azonosítók (build, pálya és `TrackVersion`, autó, vízállapot, szint, felbontás, skála, gép, ember vagy automata); a kiemelt szakasz (A2–A3) és egy ismert, megnevezett hiba; a V-MK képei (éjszakai nedves és nappali kontroll); egy teljes körös felvétel; diagnosztikai nézetek; mérések; pontozás a hat tengelyen (felület, világítás, környezeti identitás, jármű és nézet, mozgási stabilitás, vezethetőség; 0–3), tengelyenként egy bizonyítékkal és egy megnevezett részlettel, a szintek jelentése a W15 12.2 segédlete szerint; kizáró okok (hiányzó vagy hibás shader, nem véges képpont, foltos ütközés, sötét kép vizuális haladás nélkül, rossz indító-konfiguráció, nem a futó csomagból készült kép); eredmény; „mi nem adható át". A számtani átlag nem írhat felül egy bukást. A kártya a labor-szakaszra szól, pályaszintű PASS nem következik belőle.

### 12.3. A meglévő váz megfelelői

| Meglévő állapot | Új állapot |
|---|---|
| mérés nélkül bekapcsolt sugárkövetéses kapcsolók | ADR-U06: szintenkénti mód, mérési táblával |
| kétféle élsimítás-kulcs, kikapcsolt dinamikus felbontás | ADR-U07: TSR + egyetlen szabályozó, indítási dumppal igazolva |
| három szint dokumentumban | négy szint adatfájlból, generált konfigurációval |
| lakkréteges aszfalt, egyetlen érdesség-sáv | réteges mesteranyag, fémesség 0, lakkréteg nélkül, három vízzóna |
| pályánkénti tapadás-szorzó, effektnév szövegként | `ApexWetness`: egy mező, két kimenet, felület-azonosító kerekenként |
| „kb. 45 reflektor" | négy fényréteg, olvasható-aszfalt és kiégés mérőszámmal |
| forrás-háromszög költségvetés | megjelenített terhelés és képkockaidő; a forrásszám nem cél |
| tűzijáték darabszámmal, permet névvel | három eső-hatás keretből, érintkezési ponthoz kötött permet, láthatósági gyakorlat |
| pillanatnyi kijelző, külön kirajzolt állókép | `ApexFrameLog` percentilisek, Insights-felvétel, a megjelenített képkocka mentése metaadattal |
| bekapcsolt bloom, védelem nélkül a hibás képpont ellen | számbiztonsági szabályok az anyagokban, képpont-őr, téglalap-küszöb |
| „pontozás" kizáró okok nélkül | pályakártya hat tengellyel, kizáró okokkal; a tulaj pontoz |

### 12.4. Célkép-tábla

A megrendelő 20 képe `concept` címkéjű: az 1. a hiba, a 2–20. az elvárt szint. Több kép ismétlődik (2 = 10 = 16; 3 = 11 = 14; 4 = 9; 6 = 13; 12 = 15). A képek valódi márkákat és helyszíneket mutatnak, ezért a repóba nem kerülnek; itt csak a belőlük levezetett, **mérhető** tulajdonság szerepel.

**A küszöbök összevetése a képekkel.** A W03 12.2 detektorát a képeken lefuttatva az éjszakai célképek (5, 8, 17, 20) középső mezőjében a közel fekete arány 0,0–1,9%, tehát az U04-G5 éjszakai 2%-a a célképek szintjén teljesíthető. A legnagyobb fekete téglalap a teljes képhez mérve egyik célképen sem több 0,44%-nál (6. és 8. kép: a saját karosszéria, amelyet a detektor maszkol), a hibaképen viszont a játékterület kb. 61%-a, a középső mező 100%-a. Ebből jön a 0,5%-os küszöb: a célképek legrosszabbja fölött, a hibakép alatt két nagyságrenddel. A nappali 12. kép középső mezője 7,4% (sötét lelátó-háttér, gumik): a sötét, de helyes kép és a hiba megkülönböztetéséhez ezért kell az arány mellett a téglalap és a képpont-őr is.

| Kép | Mit mutat (jelenet, napszak, időjárás, nézet) | Mérhető látványtulajdonság | Mérőkamera · tengely |
|---|---|---|---|
| 1 (hiba) | a legacy játék képe, nappal, követő nézet; a kép közepét éles, lépcsős szélű, teljesen fekete téglalap fedi (DEF-046) | közel fekete arány ≤ 2%; legnagyobb fekete téglalap ≤ 0,5%; nem véges képpont 0 | minden állás, V-RUN, V-NAN · felület és mozgási stabilitás (kizáró ok) |
| 5 | utcai pálya, éjszaka, eső, követő nézet; permet 3–4 autó mögött; 3 hideg fehér reflektoroszlop, a többi fény emisszív (ablakok, LED-falak, táblák), színes, megnyúlt tükörképpel; a HUD a széleken, a kép közepe szabad | tükröző arány 10–45%; aszfalt-fényesség ≥ 25, illetve 60–110; olvashatóság ≥ 30 m; az esőlámpa kimutatható; a mérőmezőt a HUD nem takarja | MK-2 és MK-4 `K` · felület, világítás, vezethetőség |
| 17 | rajtegyenes, éjszaka, nedves, pályaszéli kamera, HUD nélkül; permet; két oldalt fehér reflektorsor (balra 6, jobbra 12-nél több lámpa), kivilágított sziluett, fénynyalábok, tűzijáték | három mélységi réteg jelen; kiégett folt ≤ 1%; a permet GPU-többlete ≤ 1,5 ms | MK-1 `T` · világítás, környezeti identitás |
| 8 | éjszaka, száraz, pilótaszem nézet; nagy, telített LED-falak, neon ív, fényvetítés és tűzijáték a sötét égen; a HUD a sarkokban és felül középen | szürke kártya eltérése ≤ 8 nézetváltáskor és világító panel mellett | MK-5 és MK-2 `P` · világítás, jármű és nézet |
| 20 | üres utcai kanyar, éjszaka, száraz, meleg lámpák, pályaszéli kamera | kulcsfények egyedül: az aszfalt a lámpák között is olvasható (≥ 25); az útburkolati jelek látszanak | MK-3 `T`, csak `key` réteg · világítás, felület |
| 4 (= 9) | nappal, borult, nedves pálya száradó ívvel, pilótaszem nézet; permet két autó mögött | a három vízzóna megkülönböztethető; nappali olvashatóság ≥ 60 m egy autó mögött | MK-4 `P`, nappali kontroll · felület, vezethetőség |
| 7 | tengerparti utcai pálya, naplemente, nyirkos, fényes aszfalt, követő nézet | átázott zóna: sötétedés ≤ 35%, érdesség 0,35-ig; az aszfalt nem fém | MK-4 `K`, `damp` változat · felület |
| 3 (= 11, 14) | féktáv, nappal, száraz, követő nézet; gumicsík, kopott rázókő, féktávtáblák; a képen útkövetéses felirat | gumicsík és nagyléptékű változatosság; texel-sűrűség ≥ 95% a sávban; a kép `pt_ref` jellegű — nem pontozható | MK-2 `K`, nappali kontroll · felület |
| 6 (= 13) | naplemente, száraz, pilótaszem nézet zárt autóból; műszerfal, hosszú árnyék | a kilátási maszkon belül ≤ 2% közel fekete képpont; árnyék-költség ≤ 2,5 ms; V-CAL 110–128 | MK-1 `P` · jármű és nézet, világítás |
| 12 (= 15) | kanyarkijárat, nappal, száraz, alacsony pályaszéli kamera; három autó egymás mellett, por a rázókőnél | fényezés: éles szélű tükörkép, pehely közelről; a rázókő saját anyag | MK-3 `T`, V-CAL · jármű és nézet, felület |
| 2 (= 10, 16) | boxutca, kék óra, száraz, tetősoros reflektorok és a boxok előtt hideg LED-panelek, külső kamera; a HUD-panelek a kép közepét is takarják | festett jelek saját érdességgel; a világító panel nem téveszti meg az expozíciót | MK-6 `T` · felület, világítás |
| 18, 19 | nappal, száraz; erős mozgáselmosás követő nézetben, illetve közeli autó hulló szirmokkal | szellemkép ≤ 2 képpont mozgáselmosás nélkül; az elmosás nem takarja az út szélét | V-GHOST, MK-4 `K` · mozgási stabilitás |

### 12.5. Nyomonkövetés: specifikáció → feladat → teszt → kapu

| 4. fejezet | Feladat | Tesztszint | Kapu |
|---|---|---|---|
| 4.1 címkék, felvétel | T-U04-05 | 1, 3 | U04-G10 |
| 4.2 szintek | T-U04-01, T-U04-12 | 1, 2, 4 | U04-G2, U04-G10 |
| 4.3 kapcsolók | T-U04-02 | 5, 6 | U04-G2 |
| 4.4 ADR-U06 | T-U04-02 | 6 | U04-G2, U04-G6 |
| 4.5 ADR-U07 | T-U04-03 | 2, 3, 6 | U04-G8 |
| 4.6 mesteranyagok, számbiztonság | T-U04-05, T-U04-06, T-U04-07 | 1, 4, 6 | U04-G3, U04-G5 |
| 4.7 vízállapot | T-U04-08 | 2, 4, 5 | U04-G4 |
| 4.8 labor, fény, expozíció | T-U04-09, T-U04-10 | 4, 5, 6, 7 | U04-G5, U04-G8, U04-G9 |
| 4.9 eső és permet | T-U04-11 | 2, 3, 5 | U04-G7 |
| 4.10 képkockaidő | T-U04-04, T-U04-12 | 2, 3, 6 | U04-G6 |
| 4.11 elemzők, képpont-őr | T-U04-05 | 2, 3, 5 | U04-G1, U04-G5 |
| 4.12 próbák, parancsok | T-U04-04, T-U04-05, T-U04-13 | 5 | `U04-ALL` |
