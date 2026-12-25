# U06 — Teljesítmény, csomagolás, kiadási mátrix: átadható, visszaállítható build, minden állítás mögött bizonyítékkal

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | UE5 |
| Előfeltétel | U05 (négy pálya, három autó, HUD, hang, box, termékhurok, mentés), rajta át az U01–U04 (kapufuttató, build-azonosító, csomag-jegyzék, jelút, telemetria, versenybíró, AI, grafikai szintek, `ApexFrameLog`, képelemzők) |
| Érintett könyvtárak | `ue5/Source/**` (kiadási próbamag, kiadási napló, szintválasztó), `ue5/Config/**` (csomagolás, streaming), `ue5/Data/Gates/**`, `ue5/Data/Release/**` (új), `ue5/Data/Graphics/levels.json` és `cvar_map.json` (a 4.5 kulcsai és naplózott hangolás), `ue5/Tools/perf/**`, `ue5/Tools/content/**`, `ue5/Tools/Gates/**`, `ue5/Tools/release/**` (új), `ue5/Docs/**`, `ue5/Evidence/U06/**`; a pályaszintek streaming-beállítása kizárólag szkriptből |
| Tiltott területek | a legacy web játék és a `game/**` (csak olvasható); járműadat, formáló, versenybíró- és AI-szabály, mesteranyag, HUD-elrendezés módosítása teljesítmény-indokkal; az AI-autók fizikájának egyszerűsítése; küszöb lazítása; futás közben magától kikapcsoló funkció; futtatható fájl másolása másik build tartalma mellé; korábbi csomag vagy mentés felülírása; aláírókulcs, felhasználónév, gépnév a repóban vagy a bizonyítékban |
| Kapcsolódó hibák | DEF-042 (tartalom és mérés nélküli váz), DEF-044 (hatókör-szétfolyás, kapuk nélküli platform). Tanulságként: DEF-006 és DEF-008 (45 s-os betöltési várakozás; az óra az első képkocka előtt indul), DEF-027 (nincs erőforrás-életciklus), DEF-031 (vissza nem forduló degradáció), DEF-036 (nem reprodukálható, kapu nélküli kiadás), DEF-037 (nem a célgépen, nem a célfelbontáson mért adat), DEF-046 (nem véges képpontból fekete téglalap) |
| Kapcsolódó kapuk | U06-G1…G10; megfelelők: QG-PERF-01 és QG-SIM-02 (G2), QG-PERF-02 (G2, csak naplózva), QG-MEM-01 és -02 (G4), QG-LOAD-01…03 (G5), QG-STAB-01, QG-STAB-04 és QG-AI-01 (G8), QG-REG-01, QG-STAB-02 és -03 (G9) |
| Átvett elemek | a W19 képkockaidő-definíciója, protokollja, 90 cellás mátrixa, szivárgás-mátrixa és regresszió-figyelője; a W16 streaming- és HLOD-küszöbei; a W20 kiadási és visszaállási folyamata; az U01 csomag-jegyzéke és naplóelemzője; a kézikönyv 14. fejezetének futamlapja |
| Közös szabályok | `plans/KOZOS_ALAP.md` (5., 6., 7. és 8. pont), `plans/SPRINT_TERKEP.md` U06 szakasza, a kézikönyv 7., 12., 13. (Labor D) és 14. fejezete |

**Az UE5 sáv alapszabálya itt a legszigorúbb:** a fejlesztő ügynök nem lát motort, GPU-t és Windowst. Amit a CI igazolni tud (percentilis, mátrix-összesítő, szintválasztó, jegyzék- és jegyzőkönyv-ellenőrző, anonimizáló, naplóelemző), azt a CI igazolja; minden teljesítmény-, csomag- és kiadási állítás a tulaj Windows + RTX gépén (T-REF), **a játékosnak átadott Shipping-csomagon**, egy paranccsal mért adat — bizonyíték nélkül **NOT RUN**. A kiadásról a tulaj dönt; a fejlesztő jelöltet, bizonyítékot és hiánylistát ad át.

## 1. Cél és eredmény

**Cél:** olyan UE5-csomag, amelyet a tulaj a megszokott parancsikonnal elindít, minden pályán végigvezet, és hiba esetén öt percen belül visszaáll az előző jó változatra — úgy, hogy a jegyzőkönyv minden mezője mögött fájl van, nem mondat.

**Mérhető eredmények:**

1. A mérő-, csomag- és kiadási eszközök logikája motor nélkül tesztelt; a regresszió-figyelő önpróbája jelez (U06-G1).
2. A 90 cellás mátrix mind a négy grafikai szinten kitöltött; a `low`, `medium` és `high` szint a QG-PERF-01 számait 20 autóval, viharban is tartja (U06-G2).
3. Az ADR-U10 pályánként mérési táblával lezárt; 300 km/h-nál a leghosszabb képkocka ≤ 50 ms, kritikus ütköző soha nem hiányzik (U06-G3).
4. A memória és a VRAM a szint keretén belül marad 20 perc után is; 10 újraindítás és 10 pályaváltás nem szivárog (U06-G4).
5. A betöltési idők a QG-LOAD kapuk számaival teljesülnek; a visszaszámlálás csak az első megjelenített képkocka után indul (U06-G5).
6. A Shipping-csomag cook-listából, lágy hivatkozásokkal, sha256-jegyzékkel és méretkerettel áll elő (U06-G6).
7. Friss felhasználói profillal, a játékos parancsikonjáról a várt pálya és szint indul, tartalék nélkül (U06-G7).
8. A teljes mátrix és egy 60 perces futam alatt 0 végzetes hiba; a kikényszerített összeomlás is használható, személyes adat nélküli jelentést ad (U06-G8).
9. Az U01–U05 mind a 48 kapuja újrafut a jelölt commitján (U06-G9).
10. A Labor D, a 40 cellás kiadási mátrix és a kitöltött jegyzőkönyv kész; a visszaállás kipróbált (U06-G10).

**Nem cél:** új játék- vagy látványfunkció; más platform (DEF-044); nyilvános áruházi megjelenés; többjátékos mód; gyártóspecifikus felskálázó (legfeljebb későbbi, választható lehetőség, kapu alapja nem lehet — ADR-U07).

## 2. Kiinduló állapot

A váz build- és teljesítmény-része dokumentum és konfiguráció. Csomag és mérés soha nem készült belőle; az alábbiak statikus olvasáson alapulnak, a motor viselkedésére vonatkozó következtetéseket a célverzióban kell igazolni.

**Amit mérés nélkül állít:**

- **Teljesítménycél percentilis és jelenet nélkül:** [ue5/Docs/WINDOWS_BUILD_UTMUTATO.md:314] `Cél: stabil 60+ FPS 1440p-ben (vagy 4K DLSS-szel), cinematic látvány`; az importlista ugyanígy egyetlen számot kér: [ue5/AssetPipeline/import_checklist.md:54] `FPS chase nézetben, 20 autós mezőnnyel`. A mérőeszköz pillanatnyi kijelző: [ue5/Docs/WINDOWS_BUILD_UTMUTATO.md:260] `FPS-t és a frame time-okat (Game/Draw/GPU) chase nézetben, mezőnnyel.` — a kézikönyv 12. fejezetének példája (p50 14 ms, p99 45 ms) ezen a kijelzőn kedvezőnek látszhatna.
- **A VRAM „bőven elég", költségvetés nélkül:** [ue5/Docs/WINDOWS_BUILD_UTMUTATO.md:315] `A 16 GB VRAM bőven elég, a szűk keresztmetszet a GPU frame time.`, és [ue5/Docs/WINDOWS_BUILD_UTMUTATO.md:347] `16 GB mellett 4K PBR textúrák férnek`. Eközben a textúra-medencére három különböző szám él: [ue5/Config/DefaultEngine.ini:143] `r.Streaming.PoolSize=4096`, a preset-fájlban pedig [ue5/Tracks/track_presets.json:54] `"cinematic": 8192,`, [ue5/Tracks/track_presets.json:55] `"quality": 6000,` és [ue5/Tracks/track_presets.json:56] `"performance": 4096`. Egyik mögött sincs textúralista. Ez a „mindent 4K" tervezés, amelyet a kézikönyv 12. fejezete tilt.
- **A csomagméret mint büszkeség:** [ue5/README.md:29] `A végső játék célja 10 GB felett van, licencelt high-poly assetekkel.` Felső keret helyett alsó cél — a tiltólista 10. pontjának hiúsági mérőszáma.

**Ami egymásnak vagy a kézikönyvnek ellentmond:**

- **Streaming: be és ki egyszerre.** A közös preset megtartaná ([ue5/Docs/Tracks/00_KOZOS_PRESET_NANITE_LUMEN_VSM_WP.md:70] `streaming marad, cellaméret + HLOD kezeli a terhelést.`), a hibatábla és az ellenőrző lista kikapcsoltatja ([ue5/Docs/WINDOWS_BUILD_UTMUTATO.md:302] `World Settings → **Enable Streaming** ki, mentés`, [ue5/Docs/ELLENORZO_LISTA.md:57] `World Partition **Enable Streaming** kikapcsolva`). Mérés egyik mellett sincs → ADR-U10.
- **A kritikus réteg streamelhető lenne.** Az útfelület ütközéssel együtt cellánként töltődne: [ue5/Docs/Tracks/00_KOZOS_PRESET_NANITE_LUMEN_VSM_WP.md:79] `engedélyezve, egyszerűsített collision; World Partition cellánként`, és a pálya rétege az utat, a falat és a kaput is tartalmazza ([ue5/Docs/Tracks/00_KOZOS_PRESET_NANITE_LUMEN_VSM_WP.md:67] `(út, fal, kapu)`). A kézikönyv 7. fejezete szerint pályán kritikus ütköző, kapu és boxkapcsolat nem tűnhet el.
- **A streaming-teszt küszöb nélküli:** [ue5/Docs/Tracks/00_KOZOS_PRESET_NANITE_LUMEN_VSM_WP.md:120] `forrás- vs. renderelt háromszög, streaming teszt teljes körön.` — sem sebesség, sem megengedett akadás, sem irány.
- **A csomagolási lista nem ezt a játékot csomagolná.** Négy nem létező, valódi nevű pálya szerepel benne ([ue5/Config/DefaultGame.ini:47] `+MapsToCook=(FilePath="/Game/Maps/Qiddiya/Qiddiya")`), menü és indítópálya nincs. Mellette globális „mindig süsd" könyvtárak állnak ([ue5/Config/DefaultGame.ini:51] `DirectoriesToAlwaysCook=(Path="/Game/Blueprints")`), ráadásul az öt sor hozzáadó `+` jel nélkül ismétli ugyanazt a kulcsot — a beállításfájl szokásos olvasata szerint ilyenkor az utolsó ([ue5/Config/DefaultGame.ini:55] `DirectoriesToAlwaysCook=(Path="/Game/FX")`) írja felül a többit. Vagyis a lista vagy túl sokat, vagy szinte semmit sem süt, és ez csomagolás nélkül nem derülne ki.
- **Az útmutató indítója nem létező fájlra mutat:** [ue5/Docs/WINDOWS_BUILD_UTMUTATO.md:284] `<Célmappa>\Windows\ApexMotorsport_UE5.exe`, miközben a cél neve [ue5/Source/ApexMotorsport.Target.cs:6] `public class ApexMotorsportTarget : TargetRules`. Az „alapindító" így már a leírásban is hibás.
- **Egyetlen példa-célmappa, jelöltenkénti elkülönítés nélkül:** [ue5/Docs/WINDOWS_BUILD_UTMUTATO.md:280] `F:\ApexMotorsport_UE5_Build\` — aki szó szerint követi, a következő csomagot az előző jó változat helyére teszi; visszaállási út, jegyzék és összehasonlítás nincs.
- **Shipping-diagnosztika nincs megoldva:** [ue5/Docs/WINDOWS_BUILD_UTMUTATO.md:287] `6. Shipping buildben nincs konzol és nincs editor-hibaüzenet`, a hibakereső fájlok a csomagból kimaradnak ([ue5/Config/DefaultGame.ini:30] `IncludeDebugFiles=False`) és máshol sem tárolódnak. Az összeomlás-jelentőt a váz csak bekapcsolni **szándékozta**: a [ue5/Config/DefaultGame.ini:41] `bIncludeCrashReporter=True` sor kulcsa nem a motor dokumentált `IncludeCrashReporter` kulcsa, tehát várhatóan hatástalan. Ugyanez a gyanú áll a `bUsePakFile`, a `bIncludePrerequisites` és a `bSkipCookingEditorContent` sorra; mindegyik név a célverzió fejlécéből igazolandó (4.9). Hogy a jelentő mit, hova küldene, arról döntés sincs → ADR-U11.
- **Szintválasztás nincs:** a hardver-felmérés eredménye üres ([ue5/Config/DefaultEngine.ini:92] `LastGPUBenchmarkResult=-1.000000`), a gyengébb gép ugyanazt az alapot kapná.
- **A visszaszámlálás a szint betöltésével együtt indul** ([ue5/Source/ApexMotorsport/ApexRaceGameMode.cpp:25] `InditsVisszaszamlalast();` a `BeginPlay` függvényben) — a DEF-008 UE-beli megfelelője; az U03 kiváltja, itt a Shipping-csomagon, hideg indulással is bizonyítandó.

**Ami jó és megtartandó:** a Shipping mint alapcél ([ue5/Config/DefaultGame.ini:26] `BuildConfiguration=PPBC_Shipping`) és a tárolós csomagformátum ([ue5/Config/DefaultGame.ini:32] `bUseIoStore=True`); a szerkesztői tartalom kizárása ([ue5/Config/DefaultGame.ini:37] `bSkipEditorContent=True`); az elv, hogy a csomagot is ki kell próbálni ([ue5/Docs/WINDOWS_BUILD_UTMUTATO.md:285] `Teszteld a csomagolt verziót is (nem csak PIE-t): indulás, pálya,`), és hogy nem a célgépen mért szám nem számít ([ue5/Docs/WINDOWS_BUILD_UTMUTATO.md:346] `VM-ben mért szám nem számít.`); a pályák mért befoglaló mérete, amely az ADR-U10 számításának bemenete ([ue5/Docs/Tracks/00_KOZOS_PRESET_NANITE_LUMEN_VSM_WP.md:17] `1 268×1 682`).

## 3. Hatókör

**Benne van:** kiadási próbamag és kiadási napló a Shipping-csomagban; mérési protokoll, kapumátrix, gyorsmátrix, öt kulcsmérés, regresszió-figyelő; `perf_budgets.json`; a grafikai szintek véglegesítése és automatikus szintválasztás; ADR-U10 streaming-próbákkal; memória-, VRAM- és textúra-költségvetés, szivárgás-mátrix; betöltési idők és akadásmentes első futás; Shipping-csomag cook-listával, jegyzékkel, méretkerettel; alapindító-teszt friss profillal; ADR-U11; 20 autós, 5 körös gépi futam; 60 perces stabilitás; regresszió-zár; kiadási mátrix, jegyzőkönyv, Labor D, kipróbált visszaállás.

**Nincs benne:** új tartalom; a csomag feltöltése bármilyen külső helyre és a kódaláíró tanúsítvány beszerzése (a tulaj döntése és művelete); automatikus frissítő; második tesztgép (ha van, sora kitöltendő; ha nincs, NOT RUN); a hangolás bármely olyan eszköze, amely az U02 vezethetőségi vagy az U03 szabály-kapuit érinti.

## 4. Műszaki specifikáció

### 4.1. Egy forrás, két csomag: a jelölt és az iker

| Csomag | Konfiguráció | Mire való | Mire nem |
|---|---|---|---|
| **Jelölt** (`rcN`) | Shipping | ezt kapja a játékos; ezen fut a mátrix, a betöltés, a memória, az alapindító, a stabilitás és a Labor D | ok-keresésre (nincs konzol) |
| **Iker** | Development, **ugyanabból a commitból és tartalomból** | az U02–U05 önfuttató próbái (`-APEXProbe=`), képfelvétel, diagnosztika, Unreal Insights | kiadási bizonyítékra önmagában |

**Iker-egyezés (P-TWIN)**, hogy az ikren futó kapuk a jelöltre is álljanak: egy AI-autó 3 köre az `apex-oval` pályán mindkét csomagban, 3–3 ismétléssel; a köridő-medián eltérése ≤ 1% (az U03-G8 R-FPS tűrése), a két tartalomjegyzék eltérése kizárólag a `ue5/Data/Release/twin_diff_allow.json` tételeiből áll (diagnosztikai anyagágak, jelzőszín, `L_Dev_*` pályák).

**Alapvonal-jelölt (`rc0`).** Az U05 zárócsomagjában még nincs kiadási napló és próbamag, ezért sem az A–B–B–A mérés, sem a Labor D „A" oldala nem futna rajta. A T-U06-01 után ezért az U05 tartalmából, más változtatás nélkül elkészül az `rc0` Shipping-csomag; a szabályos indítása és a P-TWIN eredménye igazolja, és ez az első „előző jó" csomag. Az eredeti U05-csomag érintetlenül megmarad végső visszaútnak.

**Kiadási próbamag** (`-ApexReleaseProbe=<jel>`): a Shipping-csomagba is beforduló, zárt jelkészletű mérőmód. Tudja: pálya, autó, időjárás, napszak, mezőny, nézet, szint, seed beállítása; a játékos autójának AI-vezetése; vezetett nézőpont és ütköző-letapogatás (4.6); `ApexFrameLog`, számlálók, `race_events.csv` és `results.json` írása; a 4.7 műveletsorai; a három `crash_*` jel (4.11); kilépés. A 4.3 kapcsolóit Shippingben kizárólag a próbamag olvassa: `-ApexReleaseProbe=` nélkül hatástalanok. Nem tud: parancsot futtatni, képet menteni, küszöböt módosítani, rekordot írni. Ismeretlen jelre `APEX_ERROR: unknown_probe` és nem nulla kilépési kód. Kapcsoló nélkül egyetlen ága sem fut. Az U04 és az U05 tilalma változatlanul áll: az `-APEXProbe=`, az `-ApexAutoDrive=`, a diagnosztikai parancsok, a hibamódok és a képfelvétel csak az ikerben élnek; a próbamag ezektől független, külön kód.

**Kiadási napló.** A motor saját naplója Shippingben jellemzően ki van kapcsolva, és telepített motorváltozatnál nem biztos, hogy bekapcsolható — ezért nem épülünk rá. Az `ApexReleaseLog` saját, közvetlenül lemezre író, futásonként új szövegfájl a felhasználói könyvtárban; csak életciklus-sorokat ír, legfeljebb 200 sort percenként, képkockánkénti úton soha:

| Sor | Mikor |
|---|---|
| `APEX_BUILD_ID=`, `APEX_CONTENT_ID=` | indulás; a kettő eltérése: `APEX_ERROR: build_mismatch` és leállás (4.9) |
| `APEX_LAUNCH switches=<darab>` | indulás; a saját (`-Apex…`, `-APEX…`) kapcsolók száma, a játékos indítójánál 0. A motor indítóprogramja által hozzáfűzött argumentum nem számít bele, de naplózott |
| `APEX_FIRST_RUN track=… profile=… fallback=0` | friss profil; a sor formátuma rögzített (U05 4.12), új mezőt nem kap — a hardver-felmérés külön sor |
| `APEX_AUTODETECT level=… reason=… vram_mb=… fallback=0/1` | első indítás (4.5) |
| `APEX_GFX <kulcs>=<érték>` | indulás és szintváltás: a ténylegesen feloldott értékek (U04 4.2) |
| `APEX_GATE: menu_ready` / `race_requested` / `first_frame_presented` | betöltési időjelölők (4.8) |
| `APEX_BOOT_OK`, `APEX_ERROR: <kód>` | U01, U05 |
| `APEX_EXIT clean` | **az utolsó sor**, szabályos kilépéskor |

**Ítélet a futás végén** — a kilépési kód önmagában nem elég (a kézikönyv 12. fejezete):

| Kilépési kód | `APEX_EXIT clean` | Új összeomlás-könyvtár vagy végzetes sor | Ítélet |
|---|---|---|---|
| 0 | van | nincs | értékelhető (PASS lehet) |
| 0 | van | van | FAIL |
| 0 | hiányzik a meglévő naplóból | bármi | FAIL |
| ≠ 0 | bármi | bármi | FAIL |
| 0 | a naplófájl létre sem jött | nincs | HOLD (mérőhiba: javítás, majd új futás); összeomlás-nyommal FAIL |

### 4.2. Mérési protokoll T-REF-en

- **Képkockaidő** (W19 4.1): az a legrövidebb köz, amellyel a játék képkockát elő tud állítani — nem a megjelenítési köz. Etalon a **B mód**: képfrissítés-zár ki, képkocka-korlát 0. Percentilisek a mérési ablak **minden** képkockáján, legközelebbi rang módszerrel; kiugró érték nem dobható el. A kihagyott képkocka aránya külön, 60 FPS-re **zárolt** futásban mérendő (köz > 25 ms; `ultra`: 30 FPS-re zárva, köz > 50 ms), szintenként a gyorsmátrix 12 és a hat legrosszabb celláján. **Felbontás-skála** (U04 4.10): a kapufutam a játékos alapbeállításával, bekapcsolt dinamikus felbontással fut; minden különbség-mérés és ADR-döntés rögzített skálával.
- **Előkészítés:** hálózati áram; nagy teljesítményű energiaséma; más GPU-program és átfedő szoftver nem fut; 1920×1080, teljes képernyő; `environment.json` friss; illesztőprogram-verzió rögzítve. Videórögzítés mérőfutamban tilos; a felvétel külön futás, költsége jelölve.
- **Egy cella:** betöltés → 10 s előmelegítés a rajtrácson → rajt; a játékos autóját az AI vezeti, rögzített seeddel. Az autó pályánként rögzített (az U05 12.2 párosítása; `apex-oval`: `apx-gt3`), a mezőny összetétele minden cellában és jelöltön ugyanaz. **Ablak:** a rajtjeltől az első kör végéig + 5 s, legalább 60 s. Szakaszok: `S1` (0–15 s) és `S2`. A QG-PERF-01 a teljes ablakra **és** az `S1`-re külön teljesítendő.
- **Ismétlés:** cellánként egy futás; a hat legrosszabb cella öt ismétléssel, a medián dönt; a p95-értékek relatív szórása ≤ 5% (W19-G1). Határeset — bármely érték a küszöb 10%-os közelében — szintén öt ismétlés.
- **A–B–B–A megerősítés:** előző jó csomag, jelölt, jelölt, előző jó csomag, egy ülésben, ugyanazon a gépen. A romlás akkor megerősített, ha mindkét jelölt-futás mindkét alap-futásnál rosszabb a zajsávon túl.
- **Hideg és meleg külön:** *hideg* = az operációs rendszer újraindítása utáni első indítás, friss profillal és üres pipeline-gyorsítótárral; *meleg* = ugyanabban a rendszer-munkamenetben, ugyanazzal a profillal a második. A hideg futás soha nem olvad bele a mátrixba.

### 4.3. Kapumátrix, gyorsmátrix, kulcsmérések

| Tengely | Értékek | Kapcsoló |
|---|---|---|
| Pálya (5) | `apex-oval`, `harbor-night`, `coast-golden`, `figure-eight`, `desert-night` | `-ApexTrack=` |
| Időjárás (3) | száraz = `dry` · eső 0,5 = `rain_medium` · vihar 1,0 = `rain_heavy` | `-ApexWetness=` |
| Mezőny (3) | 1, 12, 20 autó (a játékos + 0, 11, 19 AI) | `-ApexField=0`, `11`, `19` — az U03 szerint az **AI-autók** száma |
| Nézet (2) | követő, pilótaszem | a próbamag állítja |

Napszak: a pálya kiemelt változata (`-ApexTimeOfDay=`). 5 × 3 × 3 × 2 = **90 cella szintenként**; négy szinten 360. A W19 becslésével (≈ 2,5 perc cellánként) egy szint ≈ 3,75 óra gépidő, felügyelet nélkül; a futtató cellánként ment, és megszakítás után a hiányzó cellától folytatja (`-Resume`).

| Mátrix | Tartalom | Mikor |
|---|---|---|
| Teljes, `high` | 90 cella | minden kiadási jelöltön |
| Teljes, `low` / `medium` / `ultra` | 3 × 90 cella | a sprint zárásakor, és ha a `levels.json`, a tartalom vagy az ADR-U10 változik; egyébként az adott szint gyorsmátrixa |
| **Gyors** | 12 cella (W19 4.3): öt pálya vihar + 20 autó + követő; öt pálya száraz + 20 autó + pilótaszem; `apex-oval` száraz + 1 autó, két nézet | minden teljesítményt érintő PR után, `high` szinten (≈ 30 perc) |

**Öt kulcsmérés** (a kézikönyv 12. fejezete), `high`, 20 autó, `rain_heavy`, öt ismétlés:

| Jel | Helyzet | Ablak | Küszöb |
|---|---|---|---|
| KM-1 | teljes mezőnyös rajt, mind az öt pálya | `S1` | QG-PERF-01 |
| KM-2 | nedves éjszakai kanyar sok fénnyel (`harbor-night`, MK-2–MK-3 szakasz) | a szakasz képkockái három körön át | QG-PERF-01 |
| KM-3 | szektorhatár-streaming (4.6) | minden cella-, illetve `segment_id`-határ ± 1 s | leghosszabb képkocka ≤ 50 ms (W16-G1) |
| KM-4 | boxkiállás a négy versenypályán: `Approach` → `Exit` (az `apex-oval` pályának nincs boxutcája, U03 4.5) | a teljes kiállás | QG-PERF-01 |
| KM-5 | eredményképernyő → menü | gombnyomás → `menu_ready` | ≤ 1,5 s (a QG-LOAD-01 meleg sora); játékszál-blokk ≤ 100 ms |

A 20 autós rács az U03 legalább 24 rajthelyére fér (V-12). Festés 20 autónál ismétlődhet (osztályonként 12 van), **rajtszám nem** — az U05 ellenőrzője 20 autóra is lefut.

### 4.4. Költségvetés-fájl, bontás, regresszió-figyelő

**Egyetlen küszöbforrás:** `ue5/Data/Gates/perf_budgets.json`. Minden tétel: érték, mértékegység, szint, `source` (QG-kapu, W-kapu vagy a 12.2 levezetése); forrás nélküli tételre a séma-ellenőrző megáll. Az U04 `perf.json` fájlja és az U05 `content.json` képkockaidő-mezői ettől kezdve **generáltak** belőle, forrás-hash-sel; teszt igazolja, hogy az U04-G6 és az U05-G9 számai közben nem változtak.

```json
{ "schemaVersion": 1,
  "frame":  { "high":  { "p50Ms": 12.0, "p95Ms": 16.7, "p99Ms": 25.0, "source": "QG-PERF-01 D-REF" },
              "ultra": { "p50Ms": 28.0, "p95Ms": 33.3, "p99Ms": 50.0, "source": "W19 4.3 (30 FPS sor)" } },
  "memory": { "high":  { "vramGb": 6.5, "processGb": 8.0, "source": "U06 12.2" } } }
```

A `low` és a `medium` szint a `high` küszöbeit kapja. Az `ultra` 60 FPS-t T-REF-en nem ígér: a 30 FPS-es sort kell tartania, a menüben „60 FPS nem garantált" felirattal; automatikusan soha nem választódik.

| Költségtétel (`high`, 20 autó, p95) | Keret | Forrás |
|---|---|---|
| GPU-idő | ≤ 13,4 ms | W19 4.4 |
| Játékszál | ≤ 6,0 ms | W19 4.4 |
| Fizikai lépés 20 járművel, AI-val együtt | ≤ 1,0 ms / lépés | W19 4.4 (az U02 4.14 ide halasztotta) |
| Versenybíró / AI autónként | ≤ 0,02 ms / ≤ 0,015 ms lépésenként | U03 4.14 (W09-G5; ott feljegyzés, itt kapu) |
| Elmaradt fizikai lépés, amíg a képkockaidő ≤ 100 ms | 0 | QG-SIM-02 |
| HUD be/ki p95-különbség | ≤ 0,5 ms | U05-G5 |

A futószalag szakaszai átfednek, ezért **nem adhatók össze**; a jelentés megnevezi a korlátozó szakaszt (játékszál, renderszál, GPU, betöltés).

**Rajzolási terhelés:** a QG-PERF-02 számai (350 hívás, 2,5 M háromszög) böngésző-API-ra és nem virtualizált geometriára szólnak; UE-ben a megjelenített háromszög- és hívásszám cellánként **naplózott**, és regresszió-küszöbként él (> 3% növekmény jelzés).

**Regresszió-figyelő** (`ue5/Tools/perf/watch.py`; történet: `ue5/Evidence/U06/perf-history/history.jsonl`): az utolsó öt elfogadott gyorsmátrix mediánjához mér. Jelzés (W19 4.15): p95 romlása > 5% **és** > 0,5 ms; p50 > 5%; rajzolási hívás > 3%; memória > 5%. UE-kiegészítés: a játékszál p95-ére ugyanez a kettős feltétel, mert GPU-korlátos cellában a képkockaidő a CPU romlását elfedné. Jelzésnél A–B–B–A dönt. **Önpróba:** mesterséges +10% rajzolási hívást és +1 ms játékszál-késleltetést jeleznie kell.

**Optimalizálási sorrend** (a kézikönyv 12. fejezete) — előbb reprodukció az ikren és ok-keresés az Unreal Insights felvételén, utána **egyszerre egy** vezérlő, az U04 F-OFAT eljárásával, soronként egy `TUNING_LOG.csv` bejegyzéssel:

| # | GPU-korlátos nedves szakasz | CPU-korlátos mezőny |
|---|---|---|
| 1 | tükröződés minősége és felbontása | járműpéldányok (komponensszám, frissítési ütem — a fizika **nem** egyszerűsíthető, QG-AI-01) |
| 2 | sok helyi fény árnyéka | AI-frissítés (a tervezés üteme az U03 adata; szabály nem változik) |
| 3 | áttetsző permet túlrajzolása | sokszoros átfedés-események |
| 4 | Lumen-tükröződés követése | rajzolás-beküldés: anyaghelyek, külön objektumok |
| 5 | árnyék-lapkeret | asset-streaming |
| 6–7 | utófeldolgozás; legvégül felbontás | — |

Minden elfogadott lépés után az érintett szint U04-G2, G5, G6 és G8 kapuja (az U04 9. fejezete a `levels.json` és a `cvar_map.json` bármely sorára ezt írja elő), valamint a pálya U05-G8 kártyája újrafut: a teljesítmény nem vásárolható meg a pontozólap rovására.

### 4.5. Grafikai szintek véglegesítése és automatikus választás

Az U04 három kapcsolót ide halasztott (U04 4.3); a `levels.json` ezekkel és a textúramérettel zárul. A számok kiinduló jelöltek, a végleges érték mellé a mérés hivatkozása kerül:

| Kulcs | `low` | `medium` | `high` | `ultra` | Döntés |
|---|---|---|---|---|---|
| Textúra-medence (`r.Streaming.PoolSize`, MB) | 1 000 | 1 300 | 2 000 | 4 000 | a 4.7 textúralistája |
| Legnagyobb textúraméret | 1 024 | 2 048 | 4 096 | 4 096 | 4.7; az útfelület `low` szinten is 2 048 |
| `r.ViewDistanceScale` | 0,8 | 1,0 | 1,0 | 1,2 | F-OFAT a `desert-night` és a `harbor-night` pályán |
| `r.VirtualTextures` | ki | ki | ki | ki | az U04–U05 csempés anyagai nem igénylik; csak mért VRAM-nyereséggel kapcsolható be. Projektszintű, szintenként nem váltható: értéke a `ue5/Config` sorában él, a `levels.json` csak a várt értéket ellenőrzi |

**Olvashatósági alsó határ:** a `low` sem tüntethet el kritikus szegélyt, fényt, féktávtáblát. Bizonyíték: a laborpályán az U04-G10 `low` sora (≥ 30 m olvashatóság); mind az öt pályán a próbamag számlálója — a megjelenített `critical` elemek, féktávtáblák és pályafények darabszáma `low` és `high` szinten egyezik (U06-G2).

**Automatikus választás első indításkor** (`ApexCore`, tiszta függvény, táblateszttel):

| Feltétel (a motor képesség-jelentéséből és az operációs rendszer VRAM-adatából) | Szint | `reason` |
|---|---|---|
| dedikált VRAM ≥ 8 GB és a `high` minden képessége megvan | `high` | `vram_ok` |
| 6 GB ≤ VRAM < 8 GB, vagy hiányzik egy `high`-képesség | `medium` | `vram_mid`, `feature_missing` |
| VRAM < 6 GB | `low`, látható tájékoztatással: a gép a keret alapjául vett 6 GB alatt van, a teljesítmény nem garantált (a `low` becsült 3,40 GB-ja a tartalékokkal 4,9 GB) | `vram_low` |
| a lekérdezés hibás vagy ellentmondó | `medium`, `fallback=1`, látható értesítés | `query_failed` |

- A határ a szint VRAM-kerete + 1,5 GB (4.7); a jelentett értéket egész GB-ra kell kerekíteni, mert egy 8 GB-os kártya valamivel kevesebbet jelent. T-REF-en az eredmény **`high`, `fallback=0`** — az U04-G2 „friss profillal `high`" feltétele így változatlanul teljesül. A többi ágat csak a táblateszt igazolja; 6 és 8 GB-os valódi kártyán a sor második tesztgépig NOT RUN, és ez a „korlátok" mezőbe kerül.
- **A kézzel választott szintet semmi nem írja felül**; az automata csak akkor fut, ha a profilban nincs szint. Az `ultra` csak kézzel választható.
- **Mért javaslat:** ha egy befejezett futam p95-e a szint keretét túllépi, vagy a felbontás-skála 20 s-ig a minimumon állt (U04 4.5), az eredményképernyő alacsonyabb szintet **ajánl** (egyszer, elutasítható). Futás közbeni váltás és néma degradáció nincs (DEF-031).

### 4.6. ADR-U10 — World Partition és HLOD pályánként

| Változat | Leírás | Mellette | Ellene |
|---|---|---|---|
| **A (javasolt alap)** | a pálya egészében betöltve; térbeli streaming kikapcsolva; a 250 m fölötti réteg eleve egyszerű, összevont háló (U05 4.3) | nincs cellahatár-akadás; minden irányból azonos; a legkevesebb hibamód | a teljes látványréteg memóriát foglal; hosszabb betöltés |
| B | *alap* réteg mindig betöltve, *látvány* réteg cellánként streamelve, távol HLOD | kisebb memória | cellahatár, késés, HLOD-váltás; újragenerálás tartalomváltozáskor |
| C | az egész pálya streamelve (a váz terve) | — | az ütköző és a kapu eltűnhet — a kézikönyv 7. fejezete tiltja; elvetve |

**Mikor éri meg a B?** A szükséges hatótáv a sebességből adódik. Ha a motor a hatókört érintő cellát már kéri, az előny `R / v`; a tábla ennél óvatosabb, egy cellaátlót levon (kérés-ütemezés, cellahatár): `t = (R − c·√2) / v`. Hogy a célverzió melyik szerint tölt, az S-próbák mérik.

| Sebesség | m/s | 2 s alatt | W16-igény: max(600 m; v · 8 s) | `t`: R = 512 m, c = 128 m (a váz értéke) | `t`: R = 1 024 m, c = 128 m |
|---|---|---|---|---|---|
| 250 km/h (kézikönyv) | 69,4 | 139 m | 600 m | 4,8 s | 12,1 s |
| 300 km/h (W16-G1) | 83,3 | 167 m | 667 m | 4,0 s | 10,1 s |
| 345 km/h (az `apx-hyper` célsávjának teteje, W06 4.9) | 95,8 | 192 m | 767 m | 3,5 s | 8,8 s |

A két hatótáv közül a 8 s-os igényt csak az R = 1 024 m teljesíti, levonás nélkül is (512 m-nél `R / v` = 7,4 / 6,1 / 5,3 s) — ez a B változat kiinduló értéke, c = 128 m-es cellával. Ilyen hatótávval egy 1,3 × 1,7 km-es befoglalójú pályán (a váz mérete, 2. fejezet) a cellák átlagosan kb. 73%-a, 1,7 × 2,4 km-nél kb. 48%-a egyszerre betöltött (számítás: 12.2). A streaming tehát kompakt pályán a látványréteg legfeljebb negyedét–felét takarítja meg, és cserébe minden körben akadás-kockázatot hoz.

**Döntési szabály pályánként:** alap az A. A pálya akkor vált B-re, ha **(a)** az A megbukik — a VRAM-csúcs vagy a folyamatmemória a szint kerete fölött van (4.7), vagy a „Verseny" → rajtrács hideg ideje > 6,0 s —, **és (b)** a B ugyanezeken megfelel, és minden streaming-próbája PASS. Ha egyik sem teljesít: a tartalom csökken (készletváltozat, anyagszám), nem a küszöb. **Tartalék:** B-hibánál visszaállás A-ra, a pálya HOLD. **A B-ellenmérés másolaton készül** (`/Game/Apex/Maps/L_Dev_WP_<Id>`, szkriptből), az A-val azonos körülmények között az ikren; ez döntési adat, nem kapu. Az éles szint csak B-döntés után, külön PR-ban változik, és a kapuja a jelöltön fut; az éles szintet az ellenmérés maga nem érinti.

| Pálya | Kiindulás | Kötelező B-ellenmérés | Indok |
|---|---|---|---|
| `apex-oval` | A, véglegesen | nem | kontroll: az alapvonalat streaming nem zavarhatja |
| `harbor-night` | A | **igen** | a legsűrűbb környezet |
| `figure-eight` | A | **igen** | a leghosszabb (≈ 5,6 km), kétszintű; a távoli ág is látszik |
| `coast-golden`, `desert-night` | A | csak ha az A bukik | ritkább látványréteg |

**Kritikus réteg:** az U05 `critical` listája (útfelület, falak, rázókövek, rajtrács, teljes boxkapcsolat) mindkét változatban mindig betöltött; a kapu nem szereplő, hanem adat (U03 4.6), így streamelés nem érinti. `ue5/Tools/content/check_critical_layer.py` a szerkesztő-szkript exportjából igazolja, hogy a lista 100%-a ki van véve a térbeli betöltésből (a tulajdonság pontos neve a célverzió dokumentációjából veendő). A beállítást `configure_streaming.py` írja a `ue5/Data/Release/streaming.json`-ból, idempotensen, a négy versenypályán. A két kontroll szintjét (4.14) csak ellenőrzi, nem írja: ha ott eltérést talál, a sor HOLD, és a tulaj dönt.

**HLOD (csak B):** szkriptből generálva; valódi egyszerűsítés, nem hirtelen megjelenő kocka — cellánként ≤ 3 rajzolási hívás (W16 4.5), a megjelenített háromszögszám kisebb a forrásénál, és mindkettő jelentve; a váltás képernyőtéri hibája ≤ 2 képpont 1080p-n, fényesség-ugrás nélkül (W16-G4; mérve ≤ 8 sRGB8-egység a váltás két oldalán). A határ mozgásban, klipen is végignézendő. A Nanite nem mentesít: áttetsző felület, összetett árnyaló és sok külön objektum költsége megmarad.

**Streaming-próbák** — mind az öt pályán (az S-5 a négy versenypályán, mert az `apex-oval` pályának nincs boxutcája), A változatnál is (textúra-, Nanite- és hangstreaming ott is van), hidegen és melegen. **Vezetett nézőpont:** a próbamag a kamerát és a streaming-forrást állandó sebességgel viszi a középvonalon, autó és fizika nélkül. Teljes kört ilyen tempóban autó nem tud megtenni: a megengedett legkisebb, 12 m-es sugáron (U03 V-02) 300 km/h ≈ 59 g volna. Betöltést mér, vezethetőséget nem.

| Jel | Próba | Mit bizonyít |
|---|---|---|
| S-1 rajt | hideg betöltés utáni rajt 20 autóval, az első 15 s | a rács és a boxutca részletes szinten áll készen |
| S-2 gyors szakasz után | teljes kör előre, vezetett nézőponttal, 250, majd 300 km/h-val; a leggyorsabb szakasz utáni két szektor külön kiértékelve; ellenpróba: az AI egy rendes köre `apx-hyper` autóval | az előtöltés elég |
| S-3 visszafelé | teljes kör ellenirányban, vezetett nézőponttal, 250 km/h-val, versenymunkamenet nélkül | az előtöltés nem egyirányú |
| S-4 áthelyezés | visszahelyezés az utolsó érvényes kapura, 10 alkalommal; nézetváltás és hátranézés közben | ugrás után sincs lyuk |
| S-5 box | be- és kihajtás, közben a látványréteg határán átlépve | a boxkapcsolat folytonos |
| S-HOLE | teljes kör 1 m-enként: lefelé indított sugár a versenyíven és az úttest két széle mentén, oldalra ott, ahol a pályaadat falat ír elő; B-nél 300 km/h-val mozgó streaming-forrás mellett is | ütköző-hézag 0 |

Mérőszám: leghosszabb képkocka; késett elemek száma (`streaming_late`: kért, de láthatóvá válásáig el nem készült elem); fekete-kép detektor az S-2 és az S-4 ikren felvett képsorán.

### 4.7. Memória-, VRAM- és textúra-költségvetés

**Mérés Shippingben:** VRAM = az operációs rendszer által a folyamatra jelentett helyi videomemória; folyamatmemória = fizikai munkakészlet; **élő foglalás** = a motor foglalójában élő bájtok, kényszerített objektum-begyűjtés után (a lekérdezések pontos neve a célverzió fejlécéből veendő). Mintavétel 1 Hz; a csúcs és az idősor is a bizonyíték része.

**VRAM-keret = a szint célkártyájának memóriája − 1,0 GB (asztal, más programok) − 0,5 GB (növekedési tartalék).** A `high` célkártyája 8 GB-os: a KOZOS_ALAP D-REF sorának kisebbik kártyája. A T-REF 16 GB-ja nem jogosít fel többre.

| Tétel (becsült, GB; 1920×1080) | `low` | `medium` | `high` | `ultra` |
|---|---|---|---|---|
| Célpufferek, időbeli előzmény, utófeldolgozás | 0,50 | 0,70 | 0,70 | 0,70 |
| Virtuális árnyéktérkép: lapszám × 128² × 4 bájt × 2 réteg | 0,25 | 0,50 | 0,50 | 0,75 |
| Lumen (felület-gyorsítótár, szondák, távolságmezők) | 0,40 | 0,50 | 0,70 | 0,90 |
| Sugárkövetési gyorsítószerkezet (ADR-U06 szerint) | — | — | 0,60 | 0,80 |
| Nanite-medence | 0,40 | 0,50 | 0,50 | 0,80 |
| **Textúra-medence** | 1,00 | 1,30 | 2,00 | 4,00 |
| Nem streamelt textúra (ég, HUD, tükör, mezőtextúra) | 0,15 | 0,20 | 0,20 | 0,30 |
| Hálópufferek, csontvázas hálók, részecskék | 0,30 | 0,30 | 0,40 | 0,50 |
| Pipeline-ok, feltöltő pufferek, meghajtó | 0,40 | 0,40 | 0,50 | 0,60 |
| **Összesen** | 3,40 | 4,40 | 6,10 | 9,35 |
| Célkártya → **keret** | 6 → **4,5** | 6 → **4,5** | 8 → **6,5** | 12 → **10,5** |

**Textúrakészlet `high` szinten, a legnagyobb pályán** (tömörített méret mip-lánccal, a W19 4.6 táblájából: 4096² = 21,3 MB, 2048² = 5,33 MB, 1024² = 1,33 MB 8 bit/képponton; az ORM 4 biten fele ekkora):

| Csoport | Számítás | MB |
|---|---|---|
| Három autótípus | 3 × (karosszéria 4096²: 53,3 + belső 2048²: 13,3 + kerék 1024²: 3,3) | 210 |
| Festés-maszkok 20 autóra | 20 × 2048² | 107 |
| Útfelület-család | 8 anyag × 13,3 (4 m-es csempe × 512 képpont/m = 2048²) | 107 |
| Környezeti készletek | 5 készlet × 12 anyag × 13,3 | 800 |
| Jellegzetes elemek | legfeljebb 6 × 53,3 | 320 |
| **Összesen** | a 2 000 MB-os medence 77%-a | **1 544** |

Ugyanez a szint méretkorlátjával: `medium` (festés-maszk 1024², minden más ≤ 2048²) 1 104 MB = 85%; `low` (≤ 1024², csak az útfelület 2048²) 384 MB = 38%.

**4096² csak két helyen megengedett:** karosszéria, és pályánként legfeljebb hat, 30 m-nél közelebbről látszó jellegzetes elem. Minden más legfeljebb 2048². A `ue5/Tools/content/texture_budget.py` az importmanifesztekből számol pályánként és szintenként; a medence 90%-a fölött a CI megáll, tehát a túllépés tartalom-import előtt kiderül.

**Rendszermemória:** a folyamat csúcsa ≤ 8 GB (a D-REF 16 GB-jának fele); a menüben a betöltött készlet **nem** tartalmaz pálya-assetet (4.9).

**Időbeli stabilitás:** MEM-20 — `high`, `rain_heavy`, 20 autó, 20 perc, a mátrix legnagyobb VRAM-csúcsú pályáján (kiindulás: `harbor-night`); minta a 2. és a 20. perc utáni első célvonal-áthaladásnál, 10 s-os ablak mediánja (azonos pályahely, különben a textúra-streaming ingadozása hamis növekményt adna): a VRAM és a folyamatmemória növekménye egyenként ≤ 50 MB. A keretet mind a négy szinten a mátrix celláinak naplózott csúcsa is tartja. **Szivárgás-mátrix** (W19 4.7), minta a 2. és a 10. ciklus után, ugyanabban az állapotban (kontrollpálya, rajtrács), kényszerített begyűjtés után:

| Művelet | Ismétlés | Számlálók, amelyek változása 0 |
|---|---|---|
| Futam újraindítása · pályaváltás (öt pálya kétszer) | 10 · 10 | textúrák, hálók, anyagpéldányok, célpufferek |
| Autóváltás · menü ↔ futam | 10 · 10 | widgetek, hangforrások, élő időzítők |
| Grafikai szint váltása | 6 | célpufferek, pipeline-ok duplikátuma |
| Szünet és folytatás · fókuszvesztés · ablakméret váltása | 20 · 10 · 20 | widgetek, bemeneti figyelők, célpufferek |

Az élő foglalás növekménye a 10 újraindítás + 10 pályaváltás sorozaton ≤ 5 MB (QG-MEM-02). **Zajpróba előtte:** tíz üres ciklus; ha önmagában > 5 MB szórást mutat, a mérés HOLD, és a mérőpont javítandó — nem a küszöb.

### 4.8. Betöltés, akadásmentes első futás, visszaszámlálás

| Mérés | Kezdet → vég | Küszöb |
|---|---|---|
| L-1 indulás | a folyamat létrejötte → `menu_ready` (az első képkocka, amely bemenetet fogad) | hideg ≤ 4,0 s; meleg ≤ 1,5 s (QG-LOAD-01) |
| L-2 rajtrács, mind az öt pálya | `race_requested` → `first_frame_presented` | hideg ≤ 6,0 s; meleg ≤ 2,5 s; közben nincs 100 ms-nál hosszabb játékszál-blokk (QG-LOAD-02) |
| L-3 visszaszámlálás, mind az öt pálya | `Countdown` → `LightsOut`, 20 autóval | a beállított idő ± 50 ms; közben p95 képkockaidő ≤ 20 ms (QG-LOAD-03) |
| L-4 első képkockák | a rajt utáni első 300 képkocka, **hideg** pipeline-gyorsítótárral | egyik sem hosszabb a keret kétszeresénél: 33,3 ms (W19 4.14) |

Mind `high` szinten, öt ismétlés mediánja. **Hideg sorozat:** öt rendszer-újraindítás (a tulaj végzi, a futtató vezeti, és a tényét a rendszer indulási idejéből ellenőrzi); mindegyik után L-1, majd az öt pálya, pályánként új folyamattal, friss profillal és üres pipeline-gyorsítótárral, forgó sorrendben, hogy minden pálya minden helyen egyszer álljon. A kapu pályánként a mediánra **és** az első helyen mért értékre is szól, mert csak ott hideg a közös készlet is. A „Verseny" a menü első kezelhető képkockáján indul; előtöltött készlet nem számít hidegnek. A játék saját pipeline-gyorsítótára a friss profillal eltűnik; az illesztőprogramé dokumentált kézi lépéssel ürül, enélkül az L-4 „meleg meghajtó" jelzésű, és nem PASS.

- **L-0 alapmérés, a T-U06-01 után azonnal:** egy csak az `L_Boot` pályát (U01) tartalmazó Shipping-csomag, a folyamat létrejöttétől az első megjelenített képkockáig (`first_frame_presented`) mérve, megmutatja, mennyi az indulásból a motor saját ideje. Az eredeti U01-csomag erre nem jó, mert nincs benne kiadási napló. Ha már az alapmérés túllépi az L-1 küszöbét, a sor állapota FAIL marad, a tulaj a számmal együtt megkapja, és a küszöbről ő dönt a közös alap szintjén — a sprint önhatalmúan nem lazít és nem értelmezi át.
- **Indulás eszközei:** a menü csak a saját assetjeit tölti; előnézeti kép és pálya lágy hivatkozással; a build-ellenőrzés hash-e csak a bélyeget olvassa, nem a teljes csomagot.
- **Pipeline-előkészítés:** a motor beépített pipeline-gyorsítótára és előfordítása (a beállítások pontos neve a célverzió dokumentációjából veendő). A töltőképernyő addig marad, amíg az adott pálya, időjárás és szint pipeline-sora üres; csak ezután következik a rajtrács első képkockája. A várakozás beleszámít az L-2 idejébe: ha hidegen 6,0 s fölé viszi, a sor FAIL, és a pipeline-ok száma csökkentendő (anyagváltozatok összevonása) — a várakozás elhagyása vagy a jelölő előrehozása nem javítás. Az elmaradt fordítások listáját az iker naplója adja.
- **Rajtsorrend:** a `Countdown` csak a `first_frame_presented` után indulhat (U03 4.9); a jelölt naplójában a két sor sorrendje minden futásban ellenőrzött.

### 4.9. Shipping-csomag

- **Cook-lista adatból.** Az U05 pályalista-generátorát (`release: true` kapcsoló) az U06 teljes cook-listává bővíti. A `ue5/Data/Release/cook_list.json` gyökerei: `L_Boot`, `L_Menu`, a `release: true` jelű pályák szintjei és a `DA_Track_*`, `DA_Vehicle_*` adat-assetek. A `release_config_build.py` ebből determinisztikusan írja a csomagolási beállításokat; csak olyan kulcsot írhat, amelynek neve a célverzió fejlécéből vagy dokumentációjából igazolt (a hivatkozás a sor mellett áll), és a váz ismeretlen kulcsait törli. A többi asset **lágy hivatkozáson** (a motor elsődleges-asset kezelőjén) át kerül be. A globális „mindig süsd" könyvtárlista **üres**; kivétel csak névvel, okkal és lejárattal. Fejlesztői pálya (`L_Dev_*`) a jelöltbe nem kerül, az ikerbe igen.
- **Zárt-e a lista?** `check_cook_closure.py` a várt készletet (gyökerek + hivatkozásaik a szerkesztő-export szerint) a csomag tényleges tartalmával veti össze: hiányzó 0, váratlan 0, `Dev` 0, nyilvántartás nélküli 0 (U05-G2). Hiányzó assetnél a sorrend: lágy hivatkozás → hivatkozási lánc → cook-lista → tároló; a „süssünk mindent" nem javítás.
- **Futásidejű hiány:** `APEX_ERROR: asset_missing <út>` és az U05 hibaképernyője; néma helyettesítés nincs.
- **Jelöltkönyvtár** — minden jelölt új könyvtár, korábbi fölé semmi nem íródik:

```
<csomaggyökér>/APEX-<build-azonosító>-rcN/
  Windows/                 a játék (pontosan ezt kapja a játékos)
  manifest.json            fájlonként út, méret, sha256; build- és tartalom-azonosító; konfiguráció
  symbols/                 hibakereső szimbólumok — megőrzendő, a játékosnak nem jár
  RELEASE_PROTOCOL.md      a kitöltött jegyzőkönyv; KNOWN_ISSUES.md
```

- **Futtatható fájl nem keverhető.** A program és a tartalom külön-külön hordozza a build-azonosítót; eltérésnél a játék `build_mismatch` hibával, magyar üzenettel leáll. `Verify-ApexPackage.ps1` indítás előtt a teljes jegyzéket ellenőrzi (0 eltérő, 0 hiányzó, 0 többlet fájl).
- **Méretkeret:** jelölt ≤ 6,0 GB a lemezen, pályánként ≤ 0,6 GB saját tartalom (levezetés: 12.2). Jelöltről jelöltre > 5% növekmény jelzés, tételes listával. A méret felső korlát; nagyobb szám nem érdem.
- **`-dirty` munkafából jelölt nem készülhet.** Ugyanabból a commitból két egymás utáni csomagolás tartalomjegyzéke fájlnévre és darabszámra egyezik; a hash-eltérések listája a bizonyíték része.

### 4.10. Alapindító, friss profil, aktív build

**Az incidens, amelyet ki kell zárni** (a kézikönyv 12. fejezete): a játékos parancsikonja a nappali oválra indított, miközben a teszt más kapcsolókkal esős jelenetet vizsgált. A mért konfiguráció nem az átadott élmény volt. Ezért:

- **Egy parancsikon van:** `APEX Motorsport`. A `Set-ApexActiveBuild.ps1 -Build <azonosító>` állítja a kiválasztott jelölt indítójára, kapcsoló nélkül, és naplózza a váltást. Külön próbaindító létezhet, de **nem igazolja** sem a menüt, sem a pályákat.
- **A profil közös lehet két build között!** A Shipping-csomag felhasználói könyvtára a motor szokása szerint a Windows-felhasználó helyi alkalmazásadatai alatt van, nem a csomag mellett. Külön csomagkönyvtár tehát **nem** védi a mentést. A tényleges helyet az indulási napló adja (felhasználónév nélkül). **P-ISO:** az `A`, majd a `B` csomag indítása után a két napló útvonala és a profil megváltozott fájljainak listája megmutatja, közös-e a hely.
- **Profilvédelem:** az U05 félretevő lépését a `Use-ApexProfile.ps1` váltja ki minden kapuhoz: tesztelés előtt átnevezéssel félreteszi a tulaj profilját, sha256-listát készít, a teszt után — hiba és megszakítás esetén is — visszaállítja, és a listát újra ellenőrzi. Új jelölt első éles indítása előtt a profilból másolat készül a build azonosítójával.

**DL-próba** (alapindító), háromszor, minden alkalommal friss profillal:

1. profil félretéve; a futtató **ugyanarra a parancsikonra** indít, mint a játékos; `APEX_LAUNCH switches=0`;
2. a naplóból: build-azonosító = a jelölté; `APEX_FIRST_RUN track=apex-oval … fallback=0`; `APEX_AUTODETECT level=high … fallback=0`;
3. kézi rész, legalább az egyik alkalommal: a menüben látszó **összes** pálya kiválasztása, egy-egy betöltés a rajtrácsig, a menü build-azonosítójának fényképe;
4. kilépés a menüből (a másik két futásban szabványos ablakbezárással); `APEX_EXIT clean`;
5. profil vissza, hash-egyezés.

Második indítás ugyanazzal a profillal: `APEX_FIRST_RUN` már nincs, a választott pálya és szint megmaradt.

### 4.11. ADR-U11 — összeomlás-jelentés és kiadási csatorna

| Összeomlás-jelentés | Mellette | Ellene |
|---|---|---|
| **A (javasolt): helyi gyűjtés, kézi visszaküldés** | hálózati forgalom és adatkezelés nélkül; a tulaj látja, mit ad át | a tulajon múlik |
| B: automatikus küldés saját gyűjtőkiszolgálóra | teljes kép sok tesztelőnél | üzemeltetés, hozzájárulás, adatkezelési tájékoztató |
| C: külső szolgáltatás | gyors | harmadik fél, licenc, személyes adat a repón kívül |

| Kiadási csatorna | Mellette | Ellene |
|---|---|---|
| **K1 (javasolt): helyi jelöltkönyvtár; távoli tesztelőnek jegyzékkel ellenőrzött archívum** | azonnal használható; hash-sel igazolt | kézi átadás |
| K2: zárt tesztcsatorna egy digitális áruházban | frissítés, visszaállás beépítve | fiók, díj, szabályzat; nyilvánosság felé visz |
| K3: a verziókezelő kiadási csatolmánya | a forrás mellett van | fájlméret-korlát; a láthatóság téves beállítása nyilvánossá teszi |

**Döntési feltétel:** legfeljebb öt, név szerint ismert tesztelőig A + K1; több tesztelő vagy nyilvános terjesztés előtt az ADR új verziója kötelező. **Tartalék:** ha a beépített összeomlás-jelentő hálózat felé küldene, és ez a célverzióban nem kapcsolható ki, kimarad a csomagból (`IncludeCrashReporter`; a váz `b` előtagú sora nem ez a kulcs), és a saját napló + az operációs rendszer hibajegyzéke marad. **Aláírás:** aláíratlan futtatható fájlra a Windows figyelmeztethet; tanúsítvány beszerzése a tulaj döntése, addig a jegyzőkönyv „korlátok" sorában áll. Kulcs a repóba nem kerül.

| Elem (`Collect-ApexCrash.ps1`) | Visszaküldhető | Kezelés |
|---|---|---|
| `crash_report.json`: build, időpont a futás kezdetétől, pálya, időjárás, mezőny, szint, hívási lánc a megőrzött szimbólumokkal feloldva | igen | gépileg írt |
| a kiadási napló utolsó 500 sora; `environment.json` | igen | anonimizálva |
| memóriakép | **alapból nem** | helyben marad; személyes adatot tartalmazhat — csak a tulaj kifejezett döntésére |
| mentés, beállítások | nem | — |

Az anonimizáló (`ue5/Tools/release/anonymize.py`) a felhasználói könyvtárat, a felhasználó- és gépnevet, az e-mail- és hálózati címet, valamint az eszköz-sorozatszámot semleges jelre cseréli; 20 szintetikus mintán 0 szivárgás a kapu feltétele. **Összeomlás-próba:** `-ApexReleaseProbe=crash_access|crash_fatal|crash_gpu` a jelölten (érvénytelen memóriaelérés; a motor végzetes-hiba útja; elveszett grafikus eszköz) — mindháromnál új jelentés, FAIL ítélet és feloldható hívási lánc az elvárás. Sikertelen ellenőrzést (assert) Shippingben kiváltani nem lehet, mert alapbeállítással nem fordul be; ezt az iker próbája fedi. **Hálózat:** az indulás, egy futam és a három összeomlás alatt a játék **és** az összeomlás-jelentő folyamatának kapcsolatait az operációs rendszer kapcsolatlistája (1 Hz) és a tűzfal naplója rögzíti; kimenő kapcsolat 0.

### 4.12. Stabilitás és a 20 autós gépi futam

- **STAB-60:** `harbor-night`, `rain_heavy`, 20 autó, `high`, 60 perc folyamatos futam (`-ApexRaceMinutes=60`), körönként váltott nézettel. Elvárás: 0 végzetes hiba, 0 `APEX_ERROR:` sor; a QG-PERF-01 az 50–60. perc ablakára is teljesül (a W19 hő-próbájának mintájára: a vége sem lassul).
- **Iker-ellenpár:** a sikertelen ellenőrzés és a hibaszintű `LogApex*` sor Shippingben nem keletkezik, vagy nem látszik. Ezért az iker a sprint zárásakor ugyanazzal a seeddel egyszer végigfutja a `high` mátrixot és a STAB-60-at is; elvárás mindkettőből 0. (Az iker képkockaideje nem kapuadat.)
- **Kép-épség az ikren** (QG-STAB-04): az U04 képpont-őre és fekete-kép detektora az előbbi mátrix-futás minden 10. képkockáján aktív; a másik három szinten a gyorsmátrixon. Mellé a V-NAN mindhárom végleges autóval, nyolc irányból, két nézetből, mind a négy szinten. Nem véges képpont: 0. Ha az őrnek a célverzióban nincs működő módja, a sor NOT RUN (U04 10. fejezete).
- **RACE-20x5:** 20 autó, 5 kör, mind az öt pálya, `dry` és `rain_medium`, seed 1 — az U03-G9-ben 12 autóval mért kapu teljes mérete: 0 beragadt autó, 0 teleport, minden kör érvényes, az AI ugyanazt a fizikát használja (QG-AI-01) — az utóbbi bizonyítéka az U03-G8 R-EQ próbája az ikren, ugyanabból a commitból.
- **Mátrix-napló:** a 360 cella mindegyikének ítélete (4.1 tábla) beleszámít; egyetlen végzetes hiba az egész kaput buktatja.

### 4.13. Kiadási mátrix, jegyzőkönyv, visszaállás

**Állapotok külön:** fordításkor nincs PASS a csomagra; csomagoláskor nincs PASS a pályákra; a grafikai cél és a stabil build két külön státusz (a kézikönyv 14. fejezete). „Fordítás folyik": a folyamat él, a napló halad; leállásnál FAIL, az első valódi hiba idézve.

**Kiadási mátrix:** 5 pálya × 8 szempont = **40 cella**, mindegyik PASS / HOLD / FAIL / NOT RUN, bizonyíték-útvonallal:

| Szempont | PASS feltétele a jelölten |
|---|---|
| Alapindítás | a pálya a játékos parancsikonjáról, a menüből betöltődik; `fallback=0` |
| Teljes kör | 1 érvényes kézi kör a versenybíró szerint |
| Rajt + AI | RACE-20x5 a pályán; rajt előtt 0 érintkezés |
| Kötelező száraz és nedves | egy-egy teljes kör; a `surface_id` helyes |
| Pilótaszem és követő nézet | ugyanaz a kör mindkettőben; az U05-G4 küszöbei |
| Kézi eszközprofil | billentyűzet kötelező; kontroller, kormány: hiányzó eszköznél NOT RUN |
| p95/p99 | a pálya 18 `high` cellája PASS |
| Kidolgozott környezet | U05-G8 a jelölt commitjából, az ikren készült `packaged` képekből (a jelölt képet nem ment) és a jelöltről készült képernyőfelvételből; `apex-oval`: kontrollkártya (egységes nappal, egyértelmű rács, tiszta aszfalt) |

**Kiadási szabály** (W20 8. fejezete): egyetlen FAIL vagy NOT RUN mellett a jelölt nem léptethető elő; HOLD csak a tulaj írásos, tételes elfogadásával. Egyetlen kivétel a hiányzó bemeneti eszköz sora, amely NOT RUN marad, és a „korlátok" mezőben szerepel.

**Jegyzőkönyv** — a `release_protocol.py` a `result.json` fájlokból tölti; az ellenőrző üres mezőre, nem létező bizonyítékra vagy más build azonosítójára FAIL-t ad:

| Mező | Forrás és bizonyíték |
|---|---|
| Build-azonosító és commit | jegyzék, indulási napló, a menü fényképe — a három egyezik |
| Motorváltozat és cél | `environment.json`; Shipping, Windows 64, DX12 |
| Csomag-hash vagy jegyzék | `manifest.json` és annak sha256-a; `Verify-ApexPackage` kimenete |
| Indító | a parancsikon célja; `switches=0` |
| Grafikai beállítás | `APEX_AUTODETECT`, a feloldott szintértékek (`APEX_GFX`) |
| Lejátszott pályák és időjárás | a 40 cella futamlapjai (az U05 12.2 űrlapja + jelölt azonosítója, kezdet és vég, kilépés) |
| Bemeneti eszköz | a futamlap; hiányzó eszköz megnevezve |
| Kép és mozgó szakasz elérhetősége | pályánként egy képernyőfelvétel a jelöltből, fájlnévvel és hash-sel |
| Telemetria | az ikren rögzített futások azonosítói + a P-TWIN eredménye |
| Normál kilépés | `APEX_EXIT clean`, összeomlás-könyvtár üres |
| Futamidő | pályánként a kézi futam és a STAB-60 hossza |
| Korlátok | `KNOWN_ISSUES.md`, NOT RUN sorok, aláíratlanság; **üres nem lehet** — „nincs ismert korlát" is leírandó |

**Visszaállás** (`ue5/Docs/ROLLBACK.md`, a tulaj egyedül végrehajtja): (1) `Set-ApexActiveBuild.ps1 -Build <előző jó>`; (2) ha az előző build a jelenlegi mentést nem olvassa: a saját profilmásolatának visszatöltése, a jelenlegi profil félretéve, nem törölve; (3) DL-próba 1. és 2. lépése az előző buildre. Mért idő ≤ 5 perc (W20-G7). Az előző jó csomag írásvédett, jegyzéke a művelet előtt és után egyezik. A kiadást követő 14 napban a mentés sémaverziója nem emelhető (W20 4.10), hogy a régebbi build olvasni tudja.

### 4.14. Regresszió-zár

`Run-Gate.ps1 -Gate U06-G9` a jelölt commitján végigfuttatja a korábbi kapukat, és egyetlen táblát ír:

| Sprint | CI | Iker (T-REF) | Jelölt (Shipping) | Tulaj ítélete |
|---|---|---|---|---|
| U01 (8) | G5, G6, G7 | G1, G2, G3, G4 | G3 | G8 |
| U02 (10) | G1; a G9 CI-része | G2, G3, G4, G5, G6, G7, G8, G9 | — | G10 |
| U03 (10) | G1, G2, G5; a G3 és a G4 CI-fele | G3, G4, G6, G7, G8, G9 | RACE-20x5 | G10 |
| U04 (10) | G1; a G3 és a G10 CI-része | G2, G3, G4, G5, G6, G7, G8, G10 | — | G9 |
| U05 (10) | G1; a G2 CI-része | G3, G4, G5, G6, G7, G9 | G2 csomag-része; a G7 friss profil sora | G8, G10 |

- **Két kontroll állandó** (a kézikönyv 14. fejezete): az `apex-oval` (alapindítás, fék- és kormánypróba) és az `L_Dev_WetNightLab` (ismert esős szakasz, az ikren). Ezek adata és assetjei a sprintben nem változhatnak; hash-ük a jegyzőkönyvben.
- **Arany-telemetria:** M-STEP, M-BRK-200 és R-TIME `apx-gt3`-mal; eltérés az U05 zárásakor rögzítettől az U02-G8 tűrésén belül (fékút ≤ 1%, yaw 63% ideje ≤ 1 fizikai lépés, oldalgyorsulás-csúcs ≤ 2%); az R-TIME köridejéé ≤ 1% (U03-G8), a bíró és a telemetria áthaladási idejéé ≤ 1 ms (U03-G4).
- **Hiányzó bemeneti eszköz** sora egy korábbi kapuban NOT RUN maradhat (U02 8. fejezet): a kaput nem buktatja, de PASS-ként nem jelenik meg, és a „korlátok" mezőbe kerül. Más okból NOT RUN sorral az U06-G9 nem PASS.
- **Tulajdonosi kapuk** (U02-G10, U03-G10, U04-G9, U05-G8, U05-G10): a képek és futások a jelölt commitjából újrakészülnek; korábbi pontszám automatikusan nem vihető át.
- **Előtte–utána** csak két külön jelöltből, azonos pálya, autó, időjárás, kamera, szint és felbontás mellett (U04 párosító eszköze).
- **Küszöb nem lazítható ADR nélkül.** A `ue5/Data/Gates/**` minden változása a CI-ben jelentést ad; lazító irányú változás ADR-hivatkozás nélkül megállítja a PR-t.

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. Motor-API, konzolváltozó és beállítási kulcs nevét a célverzió dokumentációjából vagy fejlécéből vedd — kitalált név tilos. Egyszerre egy vezérlőt változtass, előtte–utána méréssel. Küszöböt nem írsz át. Korábbi csomagot, profilt, mentést nem törölsz és nem írsz felül. Csomagot külső helyre nem töltesz fel. Amit nem a CI igazol, az NOT RUN, amíg a tulaj bizonyítéka meg nem érkezik. Egy feladat = egy PR.

**T-U06-01 — Kiadási próbamag, kiadási napló, ítélet**
Cél: 4.1. Lépések: `ApexReleaseLog` (futásonként új fájl, `APEX_EXIT clean` zárósor); `-ApexReleaseProbe=` zárt jelkészlettel; `ApexFrameLog` befordítása a Shippingbe alapból kikapcsolva; az U01 naplóelemzőjének bővítése a 4.1 ítélettáblájával; P-TWIN; mintanaplók mind az öt sorra; az `rc0` alapvonal-jelölt csomagolása. Elfogadás: U06-G1 napló-sorai; kapcsoló nélkül a mag egyetlen ága sem fut, és a 4.3 kapcsolói Shippingben hatástalanok (motor-teszt); P-TWIN ≤ 1%; az `rc0` naplója `APEX_EXIT clean` sorral zárul.

**T-U06-02 — Költségvetés-fájl és mátrixfuttató**
Cél: 4.2, 4.3, 4.4. Lépések: `perf_budgets.json` sémával és forrás-kényszerrel; a `perf.json` és a `content.json` képkockaidő-mezőinek generálása belőle; `Run-Matrix.ps1` (`-Level`, `-Quick`, `-Resume`); `matrix_report.py` (90 cella, `S1`, határeset-szabály, hat legrosszabb); KM-1…KM-5; zárolt futás a kihagyott képkockákra. Elfogadás: U06-G1; az U04-G6 és az U05-G9 küszöbei változatlanok; a megszakított mátrix folytatása nem ismétel és nem hagy ki cellát.

**T-U06-03 — Regresszió-figyelő**
Cél: 4.4. Lépések: `watch.py`; történetfájl; A–B–B–A futtató; önpróba két mesterséges romlással; küszöblazítás-őr a CI-ben. Elfogadás: U06-G1 (mindkét önpróba jelez, a romlásmentes minta nem).

**T-U06-04 — Memóriamérés, textúra-költségvetés, szivárgás-mátrix**
Cél: 4.7. Lépések: 1 Hz-es mintavevő; élő foglalás és objektumszámlálók; zajpróba; `texture_budget.py` az importmanifesztekből; MEM-20; műveletsor-futtató. Elfogadás: U06-G4; a CI a medence 90%-a fölött megáll.

**T-U06-05 — ADR-U10: streaming pályánként**
Cél: 4.6. Lépések: `streaming.json`, `configure_streaming.py`; `check_critical_layer.py`; S-1…S-5 és S-HOLE próbák; vezetett nézőpont; A–B ellenmérés a `harbor-night` és a `figure-eight` pályán, `L_Dev_WP_*` másolaton; B esetén HLOD-generálás szkriptből és váltásmérő; döntési tábla. Elfogadás: U06-G3; a szkript második futása nem változtat; az éles szinteket az ellenmérés nem módosította (hash); a látvány nélküli kör (U05) továbbra is érvényes.

**T-U06-06 — Betöltés, pipeline-előkészítés, visszaszámlálás**
Cél: 4.8. Lépések: időjelölők; L-0 alapmérés **elsőként**, a T-U06-01 után azonnal; menü-hivatkozások lágyítása; pipeline-sor kivárása a töltőképernyőn; L-1…L-4 futtató a hideg indítás vezetésével. Elfogadás: U06-G5; ha az L-0 túllépi az L-1 küszöbét, írásos jelentés a tulajnak a számokkal.

**T-U06-07 — Optimalizálás és a szintek véglegesítése**
Cél: 4.4, 4.5. Lépések: a hat legrosszabb cella ok-keresése Insights-felvétellel; a sorrendtábla szerinti egy-vezérlős lépések; a három halasztott kapcsoló lezárása; `levels.json` véglegesítése mérés-hivatkozással; minden lépés után az érintett látványkapuk. Elfogadás: U06-G2 mind a négy szinten; az U04-G2 dump-egyezése 100%.

**T-U06-08 — Automatikus szintválasztás**
Cél: 4.5. Lépések: tiszta függvény az `ApexCore`-ban táblateszttel (kerekítési határok: 5,4 / 5,6 / 7,4 / 7,6 GB; hibás lekérdezés; hiányzó képesség); illesztő; `APEX_AUTODETECT` sor; mért javaslat az eredményképernyőn. Elfogadás: U06-G1 szintválasztó-sorai; T-REF-en `high`, `fallback=0` (U06-G7); kézi választás után az automata nem fut.

**T-U06-09 — Shipping-csomag és jegyzék**
Cél: 4.9. Lépések: `cook_list.json`, `release_config_build.py`; a globális könyvtárlista ürítése; build- és tartalom-azonosító összevetése; `check_cook_closure.py`; jelöltkönyvtár, szimbólum-megőrzés; `Verify-ApexPackage.ps1`; méretjelentés. Elfogadás: U06-G6; a hibás minták (kicserélt futtatható, hiányzó fájl, többletfájl) mind megfogva.

**T-U06-10 — Alapindító, profilvédelem, aktív build**
Cél: 4.10. Lépések: `Set-ApexActiveBuild.ps1`; `Use-ApexProfile.ps1` megszakítás-biztos visszaállítással; P-ISO; DL-próba futtatója. Elfogadás: U06-G7; a profil-visszaállítás megszakított futás után is hash-egyező.

**T-U06-11 — ADR-U11: összeomlás-jelentés és csatorna**
Cél: 4.11. Lépések: ADR; `Collect-ApexCrash.ps1`; `anonymize.py` 20 mintával; szimbólum-feloldás; három összeomlás-próba a jelölten, assert-próba az ikren; hálózati forgalom naplózása a 4.11 módján; archívum-készítő jegyzékkel. Elfogadás: az U06-G8 összeomlás-sorai; U06-G1 anonimizáló-sora.

**T-U06-12 — Stabilitás és regresszió-zár**
Cél: 4.12, 4.14. Lépések: STAB-60, RACE-20x5; az iker mátrix-futása képpont-őrrel és V-NAN a három autóval; U06-G9 összesítő, amely a 48 kaput a táblából hívja; arany-telemetria; kontrollok hash-e. Elfogadás: U06-G8, U06-G9.

**T-U06-13 — Kiadási mátrix, jegyzőkönyv, Labor D, visszaállás**
Cél: 4.13, 12.3. Lépések: `release_protocol.py` és ellenőrzője; futamlap-űrlapok; `ROLLBACK.md`; Labor D két jelölttel; `U06-ALL` egy paranccsal, folytathatóan; az elavult útmutató-fejezetek (`WINDOWS_BUILD_UTMUTATO.md` 11–14.) cseréje hivatkozásra. Elfogadás: U06-G10.

## 6. Kódminőségi elvárások

- Percentilis, mátrix-összesítés, szintválasztás, költségvetés, ítélettábla, anonimizálás és jegyzőkönyv-ellenőrzés motor nélkül, az `ApexCore`-ban vagy a Python szabványos könyvtárával készül, teszttel; a motor-oldal vékony illesztő.
- Küszöb kizárólag a `ue5/Data/Gates/` alatt; szintérték kizárólag a `levels.json`-ban; kiadási lista kizárólag a `ue5/Data/Release/` alatt. Kódba vagy szkriptbe írt szám FAIL a statikus ellenőrzőn.
- A próbamag zárt jelkészletű; általános parancsfuttatás, fájlút-paraméter és hálózati hívás nincs benne.
- Mérés nem módosít: a naplózó, a mintavevő és a próbamag képkockánkénti úton nem foglal memóriát és nem ír fájlt; be/ki p95-különbség ≤ 0,3 ms (U02 4.14).
- PowerShell-szkript: hibára megáll, törlés helyett átnevez, a célútvonalat a jelöltgyökéren belülre korlátozza, minden műveletet naplóz; a `-WhatIf` mód kötelező.
- Minden szerkesztő-szkript idempotens; mértékegység a névben (`VramGb`, `FrameMs`, `LoadS`, `SizeBytes`).
- Ismeretlen szint, pálya, próbajel, jegyzékverzió: kontrollált hiba; néma tartalék tilos.
- Felhasználónév, gépnév, helyi útvonal, kulcs sem a repóban, sem a visszaküldött bizonyítékban nem szerepelhet.
- Fájl ≤ 500 sor, függvény ≤ 80 sor.

## 7. Tesztterv

**1. Statikus (CI):** az U01–U05 ellenőrzői; sémák (`perf_budgets.json`, `cook_list.json`, `streaming.json`, `twin_diff_allow.json`, jegyzék, jegyzőkönyv); forrás nélküli küszöb és lazító változás keresése; szkriptek szintaxisa; `texture_budget.py` mind az öt pályára és négy szintre; üres „mindig süsd" lista; tiltott-szó és személyesadat-kereső az új fájlokra.

**2. Egységtesztek (CI, `ApexCore` és Python):** percentilis ismert sorozatokon (egyelemű, azonos értékű, 1–100 → p95 = 95); határeset-szabály; kihagyott képkocka; szintválasztó határértékei; ítélettábla mind az öt sora (az ötödik összeomlás-nyommal és anélkül is); jegyzék-ellenőrző (cserélt, hiányzó, többlet fájl); cook-zártság; anonimizáló 20 mintán (ékezetes felhasználónév, hálózati megosztás, sorozatszám); regresszió-figyelő önpróbája; jegyzőkönyv-ellenőrző (üres mező, idegen build, hiányzó fájl).

**3. Determinisztikus szcenáriók (CI):** rögzített képkocka-naplókból a 90 cellás jelentés, kétszer futtatva bitre azonos; megszakított, majd folytatott mátrix ugyanazt adja; rögzített memória-idősor (egyenletes, 1 MB/ciklus szivárgás, egyszeri ugrás) → várt ítélet; rögzített streaming-napló → késett elemek száma; a tulaj visszaküldött bizonyítékainak újraszámolása.

**4. Motor-automatizált tesztek (a tulaj gépe, az ikren vagy a szerkesztőben — a Shippingbe az `ApexTests` modul nem fordul be):** kritikus réteg kivéve a térbeli betöltésből; streaming-konfiguráció második futása üres; a menü betöltött készletében 0 pálya-asset; szintváltás után a dump egyezik; a próbamag kapcsoló nélkül tétlen; hiányzó asset hibaképernyőt ad.

**5. Önfuttató vagy funkcionális próbák csomagolt buildben (a tulaj gépe):** jelölt: S-1…S-HOLE, L-0…L-4, MEM-20, szivárgás-mátrix, STAB-60, RACE-20x5, összeomlás-próbák, DL-próba, P-ISO; iker: az U01–U05 gépi kapui (az U06-G9 hívja őket), P-TWIN, assert-próba. Egy parancs: `Run-Gate.ps1 -Gate U06-ALL -Resume`.

**6. Képernyős, illetve teljesítmény-ellenőrzés (a tulaj gépe):** 90 cella × 4 szint; KM-1…KM-5; a hat legrosszabb cella öt ismétléssel; Insights-felvétel az ikren; fekete-kép detektor a streaming-képsorokon; HLOD-határ klipje (B esetén); MK-képek a jelölt commitjából.

**7. Kézi próba (a tulaj):** a parancsikonra kattintva: menü, minden pályán egy érvényes kör szárazon és nedvesen, mindkét nézetből; egy teljes 20 autós futam; boxkiállás; vissza a menübe; kilépés; pontozás és futamlap; Labor D; a visszaállás önálló végrehajtása a leírásból, órával mérve.

## 8. QA-kapuk

**Belépési kapu:** az U05 kilépési kapui PASS (vagy dokumentáltan HOLD a tulajra váró soroknál); T-REF `environment.json` friss; van legalább egy megőrzött, elindítható korábbi csomag (első alkalommal az U05 zárócsomagja; a mérésekhez és a Labor D-hez a T-U06-01 után az ebből készült `rc0`, 4.1). A CI-ben igazolható feladatok (T-U06-02, -03, -08, valamint a -04, -09 és -11 eszközei) a gépi bizonyítékok előtt is kezdhetők.

**Kilépési kapuk** (ha külön nincs jelölve: T-REF, 1920×1080, jelölt csomag, B mód):

| Kapu | Mérőszám | Küszöb | Parancs | Visszaküldendő |
|---|---|---|---|---|
| U06-G1 | eszközök és logika motor nélkül | minden teszt zöld; a hibás minták 100%-a megfogva; a figyelő önpróbája mindkét mesterséges romlást jelzi (W19-G8); anonimizáló: 20/20 minta tiszta; textúra-medence ≤ 90% pályánként és szintenként | CI | a futás hivatkozása |
| U06-G2 | képkockaidő — QG-PERF-01 | 90/90 cella `low`, `medium`, `high` szinten: **p50 ≤ 12 ms, p95 ≤ 16,7 ms, p99 ≤ 25 ms** a teljes ablakra és az `S1`-re; `ultra` 90/90: 28 / 33,3 / 50 ms; KM-1, -2, -4 ugyanígy; felbontás-skála időátlaga a szint alapértékének ≥ 90%-a, minimumon ≤ 1% idő, kihagyott képkocka ≤ 1% a 4.2 zárolt futásain, nincs 100 ms fölötti köz (W19-G3); `low` szinten 0 eltűnt kritikus elem (4.5); ismétlések szórása ≤ 5% (W19-G1); a 4.4 költségtételei | `Run-Gate.ps1 -Gate U06-G2 -Resume` | cellánként `result.json`, `ApexFrameLog`, mátrix-jelentés |
| U06-G3 | streaming és HLOD (ADR-U10) | S-1…S-4 és KM-3 mind az öt, S-5 a négy versenypályán: leghosszabb képkocka ≤ 50 ms; késett elem 0 meleg gyorsítótárral; hidegen sincs lyuk vagy fekete folt (W16-G1); S-HOLE: 0 hézag; kritikus réteg 100%-ban mindig betöltött; B esetén váltási hiba ≤ 2 képpont, fényesség-ugrás ≤ 8 egység (W16-G4), cellánként ≤ 3 rajzolási hívás; döntési tábla mind az öt pályára | `Run-Gate.ps1 -Gate U06-G3` | idősorok, képsor-elemzés, ADR |
| U06-G4 | memória — QG-MEM-01, -02 | MEM-20: VRAM ≤ 6,5 GB, folyamat ≤ 8 GB; 2.→20. perc: ≤ 50 MB / ≤ 50 MB; a mátrix VRAM-csúcsa szintenként ≤ 4,5 / 4,5 / 6,5 / 10,5 GB; 10 újraindítás + 10 pályaváltás: élő foglalás ≤ 5 MB, háló- és textúraszám változatlan; a szivárgás-mátrix minden számlálója 0 | `Run-Gate.ps1 -Gate U06-G4` | idősorok, számlálótábla, zajpróba |
| U06-G5 | betöltés — QG-LOAD-01…03 | menü: hideg ≤ 4,0 s, meleg ≤ 1,5 s; rajtrács mind az öt pályán: hideg ≤ 6,0 s (a medián és az első helyen mért érték is), meleg ≤ 2,5 s, játékszál-blokk ≤ 100 ms; visszaszámlálás mind az öt pályán: beállított idő ± 50 ms, p95 ≤ 20 ms, mindig a `first_frame_presented` után; az első 300 képkocka ≤ 33,3 ms; KM-5 ≤ 1,5 s | `Run-Gate.ps1 -Gate U06-G5` | időjelölők, naplók, L-0 |
| U06-G6 | Shipping-csomag | 0 csomagolási hiba; cook-zártság: 0 hiányzó, 0 váratlan, 0 `Dev`; jegyzék 100%-ban sha256-tal, ellenőrzés 0 eltéréssel; párosítatlan licencelem 0; ≤ 6,0 GB, pályánként ≤ 0,6 GB; kevert futtatható fájl: a játék nem indul | `Run-Gate.ps1 -Gate U06-G6` | `manifest.json`, csomagolási napló, zártság- és méretjelentés |
| U06-G7 | alapindító és szintválasztás | DL-próba 3/3: `switches=0`, a jelölt azonosítója, `track=apex-oval`, `level=high`, mindkét `fallback=0`, `APEX_EXIT clean`; mind az öt pálya a menüből betöltődik; profil-visszaállítás 100% hash-egyezés; P-ISO lefutott, a profil tényleges helye és közössége rögzítve | `Run-Gate.ps1 -Gate U06-G7` + kézi | naplók, a menü fényképe, hash-lista, P-ISO tábla |
| U06-G8 | stabilitás és összeomlás — QG-STAB-01, QG-STAB-04, QG-AI-01 | teljes mátrix + STAB-60: jelölten 0 végzetes hiba és 0 `APEX_ERROR:` sor; ikren 0 sikertelen ellenőrzés, 0 hibaszintű `LogApex*` sor, 0 nem véges képpont (öt pálya, három autó, négy szint); RACE-20x5 10/10: 0 beragadt autó, 0 teleport, minden kör érvényes, azonos fizika (R-EQ az ikren); összeomlás-próba 3/3: jelentés elkészül, ítélet FAIL, hívási lánc feloldva, személyes adat 0, kimenő hálózati kapcsolat 0 | `Run-Gate.ps1 -Gate U06-G8` | naplók, futameredmények, három jelentés |
| U06-G9 | regresszió-zár — QG-REG-01 | az U01–U05 mind a 48 kapuja újrafuttatva PASS a jelölt commitján (hiányzó bemeneti eszköz sora a 4.14 szerint); P-TWIN ≤ 1%; arany-telemetria tűrésen belül; a két kontroll hash-e változatlan; 0 lazított küszöb | `Run-Gate.ps1 -Gate U06-G9 -Resume` | összesítő tábla, kapunként `result.json` |
| U06-G10 | Labor D, kiadási mátrix, jegyzőkönyv | a 12.3 leadandói teljesek, ellenpróba ≥ 1; 40/40 cella kitöltve, 0 FAIL, NOT RUN csak hiányzó eszköznél, HOLD csak írásos elfogadással; a jegyzőkönyv 12/12 mezője érvényes bizonyítékkal; visszaállás ≤ 5 perc, ép mentéssel; a tulaj aláírt döntése | kézi + `Run-Gate.ps1 -Gate U06-G10` | jegyzőkönyv, mátrix, Labor D lap |

Az U06-G2…G10 csak a tulaj gépén adható ki; bizonyíték nélkül **NOT RUN**, soha nem PASS. `-dirty` build, nem B módú mérés, az ikren mért képkockaidő vagy próbaindítóval végzett alapindítás PASS-t nem adhat. Hibás alapindító a jelöltet akkor is HOLD-on tartja, ha egy külön kapcsolós út működik.

## 9. Nulla-regresszió ellenőrzőlista

- [ ] U01-G1, G2, G3, G4, G5, G6, G7, G8 újrafuttatva a jelölt commitján (a G8 jegyzőkönyve az új buildre kitöltve); a G3 a Shipping-csomaggal is.
- [ ] U02-G1, G2, G3, G4, G5, G6, G7, G8, G9, G10 újrafuttatva; a `.chaos.json`, a `bindings.json` és a formáló diffje üres.
- [ ] U03-G1, G2, G3, G4, G5, G6, G7, G8, G9, G10 újrafuttatva; a `ue5/Data/Race/**` és a `.ue.json` fájlok diffje üres; a szintek `TrackVersion` bélyege egyezik.
- [ ] U04-G1, G2, G3, G4, G5, G6, G7, G8, G9, G10 újrafuttatva; a mesteranyagok hash-e változatlan; a `levels.json` csak a 4.5 kulcsaiban és a `TUNING_LOG.csv` soraival igazolt értékekben változott.
- [ ] U05-G1, G2, G3, G4, G5, G6, G7, G8, G9, G10 újrafuttatva; a hurok, a mentés-séma és a HUD-elrendezés változatlan.
- [ ] Az `apex-oval` és az `L_Dev_WetNightLab` adata és assetjei érintetlenek (hash).
- [ ] A streaming-beállítás nem változtat a szimuláción: R-TIME és egy AI-futam köridői az ADR-U10 előtt és után ≤ 1%-on belül.
- [ ] Szintváltás, próbamag, mintavevő és napló be- vagy kikapcsolása az M-STEP eredményét az U02-G8 tűrésén belül hagyja.
- [ ] A látvány nélküli kör (`Apex.Track.VisualLayer 0`) minden pályán érvényes; a box működik.
- [ ] Teljesítmény-indokú változtatás után az érintett pálya U05-G8 kártyája nem romlott egyetlen tengelyen sem.
- [ ] A Shipping-csomagban nincs konzol, diagnosztikai parancs, jelzőszín, felvételi mód, fejlesztői pálya.
- [ ] Az előző jó csomag jegyzéke és a tulaj profiljának hash-listája a sprint műveletei előtt és után azonos.
- [ ] A `ue5/Data/Gates/**` diffjében nincs lazító irányú változás ADR nélkül; az U04 `perf.json` számai azonosak.
- [ ] A változtatás csak `ue5/**` alatt, a gyökér `.github/workflows/ue5-*.yml` fájljaiban és a `plans/README.md` állapottáblájában történt; a `game/**` és a legacy érintetlen.
- [ ] A négy versenypálya `.umap` fájljait kizárólag a `configure_streaming.py` módosította, a `streaming.json` szerint; más diffjük nincs; a `L_Dev_WP_*` mérő-másolatok csak az ikerben vannak.
- [ ] Új jelölt minden javítás után; a bukott jelölt nem javítható helyben, könyvtára „elutasított" jelzést kap.

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| A motor saját indulási ideje meghaladja a QG-LOAD-01 számait | U06-G5 L-1 sora FAIL | L-0 a T-U06-01 után azonnal; a tulaj számokkal dönt a közös küszöbről; önkényes átértelmezés tilos |
| A 20 autós Chaos-fizika nem fér a lépéskeretbe | U06-G2, G8 bukik | CPU-sorrend (4.4); komponensszám, párhuzamosítás; fizika-egyszerűsítés tilos; végső esetben a mezőny felső határa tulajdonosi döntés |
| `high` nem teljesít viharban | a mátrix bukik | GPU-sorrend; ADR-U06 szoftveres ága; tartalomcsökkentés; küszöb nem változik |
| Shippingben a motor naplója nem érhető el | vak futás | saját kiadási napló; zárósor nélkül FAIL |
| Az iker és a jelölt eltérően viselkedik | az ikren futott kapu nem érvényes | P-TWIN; engedélyezett eltérések listája |
| Két build ugyanazt a profilt írja | sérült mentés, hamis friss profil | P-ISO; profilvédelem; buildenkénti másolat; 14 napos séma-zár |
| A lágy hivatkozás hiányzó assetet okoz | hibaképernyő a játékosnál | cook-zártság; minden pálya és autó betöltése a DL-próbában |
| Pipeline-fordítás akaszt az első körben, vagy a sor kivárása viszi az L-2-t 6,0 s fölé | tüskék hideg indításkor; U06-G5 bukik | sor kivárása a töltőképernyőn; L-4 hideg gyorsítótárral; anyagváltozatok összevonása (4.8) |
| A váz `b` előtagú csomagolási kulcsait a motor nem ismeri fel (2. fejezet) | a beállítás némán elvész | kulcsnév csak fejlécből (4.9); a csomagolási napló és a zártság-ellenőrző a tényleges eredményt nézi |
| Az illesztőprogram frissül két mérés között | össze nem vethető adatok | verzió az `environment.json`-ban; A–B–B–A egy ülésben |
| A sprintzárás gépideje sok: négy szint ≈ 15 óra, iker-mátrix ≈ 5,3 óra, két STAB-60, RACE-20x5 és memória ≈ 4,5 óra — együtt ≈ 25 óra, az U01–U05 kapui nélkül | NOT RUN cellák | éjszakai, folytatható futás; gyorsmátrix a mindennapokra |
| A memóriakép személyes adatot visz ki | adatvédelmi hiba | alapból helyben marad; anonimizált szöveg megy vissza |
| Aláíratlan program figyelmeztetést vált ki | a tesztelő nem indítja el | jegyzőkönyvben jelölve; tanúsítvány a tulaj döntése |

**Visszaállás:** kód- és adatszinten feladatonként egy PR, `git revert`-tel visszavonható; a streaming a `streaming.json` előző commitjával és a szkript újrafuttatásával áll vissza A-ra; a szintértékek a `levels.json` előző állapotával. **A játékosnál:** a 4.13 három lépése — a parancsikon az előző jó buildre, szükség esetén a hozzá tartozó profilmásolat vissza, ellenőrző indítás, ≤ 5 perc. Az előző jó csomag soha nem törlődik, amíg az utódja nem kapott teljes jegyzőkönyvet és tulajdonosi elfogadást; utána is megmarad a következő jelölt elfogadásáig.

## 11. Leadandók és Definition of Done

**Leadandók:** ADR-U10, ADR-U11; `ApexReleaseLog`, kiadási próbamag, szintválasztó; `perf_budgets.json` és a generált `perf.json`; mátrixfuttató, jelentő, regresszió-figyelő, történetfájl; végleges `levels.json`; `streaming.json`, streaming-szkript, kritikusréteg-ellenőrző; `texture_budget.py`, memória- és szivárgásfuttató; betöltésmérő; `cook_list.json`, konfiguráció-generátor, zártság- és csomagellenőrző; `Set-ApexActiveBuild.ps1`, `Use-ApexProfile.ps1`, `Collect-ApexCrash.ps1`, `anonymize.py`; jegyzőkönyv-generátor és -ellenőrző; két jelöltkönyvtár (az `rc0` alapvonal és a kiadási jelölt) jegyzékkel és szimbólumokkal; kitöltött kiadási mátrix és `RELEASE_PROTOCOL.md`; `ROLLBACK.md`, `KNOWN_ISSUES.md`; Labor D lap; `ue5/Evidence/U06/`.

**Kész, ha:**

- [ ] a T-U06-01…13 lezárva;
- [ ] U06-G1 PASS a CI-ben;
- [ ] U06-G2…G10 PASS a tulaj visszaküldött bizonyítékával — vagy dokumentáltan NOT RUN, illetve HOLD, és a sprint HOLD;
- [ ] a 4. fejezet minden pontjához van lezárt feladat, lefutott teszt és kapu-eredmény (12.5);
- [ ] a 9. fejezet listája kipipálva;
- [ ] a tulaj a jelöltet írásban elfogadta vagy elutasította; elfogadásnál a parancsikon a jelöltre mutat, és az előző jó build indítása igazolt;
- [ ] a `plans/README.md` állapottáblája frissítve.

## 12. Függelék

### 12.1. A közös kapuk megfeleltetése

| Közös kapu | UE-kapu | Mérés | Eltérés a web méréstől |
|---|---|---|---|
| QG-PERF-01 | U06-G2 | 90 cella × 4 szint, `ApexFrameLog`, Shipping | a D-REF küszöb azonos; gép: T-REF; mobil sor nincs; az `ultra` a W19 30 FPS-es sorát kapja |
| QG-PERF-02 | U06-G2 (naplózott; 3%-os regressziós jelzés) | megjelenített háromszög- és hívásszám | **a küszöb nem átvihető** (4.4); a közös katalógus UE-sora a tulaj jóváhagyására vár |
| QG-MEM-01 | U06-G4 | MEM-20, a legnagyobb VRAM-csúcsú pályán | JS heap és 1,5 GB-os GPU-könyvelés helyett folyamatmemória és szintenkénti VRAM-keret (12.2); az időpont (20 perc) azonos |
| QG-MEM-02 | U06-G4 | szivárgás-mátrix | a küszöb azonos; a JS heap helyén a motor élő foglalása |
| QG-LOAD-01 | U06-G5 (L-1) | folyamatindulás → menü | a számok azonosak; hálózati letöltés helyett lemezről, hideg = rendszer-újraindítás után |
| QG-LOAD-02 | U06-G5 (L-2) | „Verseny" → első megjelenített képkocka | a küszöb azonos; főszál = játékszál |
| QG-LOAD-03 | U06-G5 (L-3) | versenybíró-napló + képkocka-napló | a küszöb azonos; az idő-felét az U03-G4 már mérte |
| QG-STAB-01 | U06-G8 | mátrix + 60 perc | 10 perc helyett 60; `console.error` helyett végzetes hiba, sikertelen ellenőrzés, hibaszintű `LogApex*` sor |
| QG-STAB-04 | U06-G8 | képpont-őr az iker mátrix-futásában, V-NAN | a küszöb azonos (0); az ikren mérve, mert Shippingben nincs képolvasó mód; `mobile` profil nincs |
| QG-STAB-02, -03 | U06-G9 (U04-G5, U05-G4 újrafuttatva) | képsor-elemző, kameratávolság | azonos |
| QG-AI-01 | U06-G8 | RACE-20x5 | a küszöb és a méret azonos |
| QG-SIM-02 | U06-G2 (4.4) | elmaradt fizikai lépések | azonos |
| QG-REG-01 | U06-G9 | 48 kapu + arany-telemetria | bitre azonos hash helyett tűréses egyezés (U02-G8, U02 12.1) |
| W16-G1, -G4 | U06-G3 | S-próbák, HLOD-váltás | a küszöb azonos; mindig betöltött pályán is lefut; a 300 km/h-t automata autó helyett vezetett nézőpont adja (4.6) |
| W19-G1, -G3, -G8 | U06-G2, U06-G1 | ismétlés szórása, skála-idősor, zárolt futás; önpróba | a küszöbök azonosak; a zárolt futás a 4.2 celláin |
| W09-G5 | U06-G2 (4.4) | bíró- és AI-idő lépésenként, 20 autóval | az U03-ban csak feljegyzett időkeret itt kapu |
| W20-G7 | U06-G10 | jegyzőkönyv, visszaállás | tárhely-előléptetés helyett parancsikon-váltás; ≤ 5 perc azonos |

### 12.2. A saját küszöbök eredete

| Küszöb | Eredet |
|---|---|
| VRAM-keret 4,5 / 4,5 / 6,5 / 10,5 GB | célkártya (6 / 6 / 8 / 12 GB) − 1,0 GB − 0,5 GB; a 8 GB a D-REF sorból |
| Folyamatmemória ≤ 8 GB | a D-REF 16 GB-jának fele; a másik fele az operációs rendszeré és a háttérprogramoké |
| Növekmény ≤ 50 MB a 2. és a 20. perc között | 0,5 GB tartalék / 180 perces munkamenet ≈ 2,8 MB/perc; × 18 perc = 50 MB |
| Textúra-medence ≤ 90% | 10% ráhagyás a mip-streaming átmeneti többletére; a `high` számítása 77% |
| Betöltött cellák aránya 73% / 48% | 128 m-es cellák, R = 1 024 m; a befoglaló téglalapba írt, 90%-os ellipszis 72 pontján átlagolva, a hatókört érintő cellákat betöltöttnek véve; 1 268 × 1 682 m, illetve 1 654 × 2 400 m |
| Árnyék-lapkeret 0,50 GB | 4 096 lap × 128² × 4 bájt = 256 MB, két réteggel (statikus külön) |
| Csomag ≤ 6,0 GB | alap és árnyalók 0,6 + autók 3 × 0,25 + közös készletek 4 × 0,25 + pályák 4 × 0,6 + kontroll 0,1 + távoli réteg 0,3 + hang 0,15 + felület 0,05 = 5,35 GB, 12% ráhagyással |
| Iker-egyezés ≤ 1% | az U03-G8 R-FPS tűrése |
| Fényesség-ugrás ≤ 8 egység | a W11-G2 tűrése (az U04 4.8 is ezt használja) |
| Szintválasztó határai: 6 és 8 GB | a `medium`, illetve a `high` kerete + 1,5 GB |
| Vezetett nézőpont 300 km/h-val | 83,3² / 12 = 579 m/s² ≈ 59 g a legkisebb megengedett sugáron — járművel nem teljesíthető |
| Hideg L-2: medián és első hely | öt újraindítás × öt pálya forgó sorrendben; különben pályánként öt, összesen 25 újraindítás kellene |

Ha az első teljes mérés egy becsült tételt cáfol, a tétel mért értékre cserélendő; a **keret** csak ADR-rel változhat.

### 12.3. Labor D — leadandó-sablon

| Lépés | Tartalom | Bizonyíték |
|---|---|---|
| D-1 | két jelölt: `A` = előző jó (első alkalommal `rc0`, 4.1), `B` = új; külön könyvtár, **ugyanaz a célmeghajtó**; a régi és az új indító ugyanabban a mappában áll, mindkettő a saját jelöltjére mutat | két jegyzék, `Verify-ApexPackage` 0 eltéréssel |
| D-2 | profil félretéve; `A` a régi indítóval | napló: `A` azonosítója, `switches=0`, `APEX_EXIT clean` |
| D-3 | `B` az új indítóval, friss profillal | napló: `B` azonosítója, `switches=0`, `fallback=0`, `APEX_EXIT clean` |
| D-4 | minden menüpálya mindkettőben, azonos szinttel és időjárással, a rajtrácsig és egy körig | pályánként a build, a ténylegesen betöltött tartalomtároló azonosítója, a kilépés |
| D-5 | `B` gyorsmátrix A–B–B–A sorrendben | regresszió-jelentés |
| D-6 | visszaállás `A`-ra a leírásból, a tulaj egyedül, órával | idő ≤ 5 perc; `A` jegyzéke változatlan; mentés ép |
| D-7 | állapotmátrix kitöltése | 40 cella |

| Ellenpróba (legalább egy, javasolt mind) | Elvárt eredmény |
|---|---|
| E-1: `B` futtatható fájlja az `A` **másolatának** tartalma mellett | `build_mismatch`, a játék nem indul; a csomagellenőrző is jelzi |
| E-2: egy tartalomfájl kivéve a `B` másolatából | ellenőrző FAIL; indításkor érthető hiba, nem néma hiány |
| E-3: kapcsolós próbaindító jó, a parancsikon rossz pályára mutat | a jelölt HOLD — a kerülőút nem ment fel |
| E-4: összeomlott futás 0 kilépési kóddal (mintanapló) | ítélet FAIL |

Az ellenpróbák kizárólag másolaton futnak; az eredeti jelölt és az előző jó csomag érintetlen. **Leadandó:** olvasható jegyzék, állapotmátrix, legalább egy dokumentált ellenpróba, egy megmaradt kockázat.

### 12.4. A meglévő váz megfelelői

| Meglévő állapot | Új állapot |
|---|---|
| „stabil 60+ FPS" jelenet és percentilis nélkül | 90 cella szintenként, p50/p95/p99, `S1` szakasz, egyetlen küszöbfájl |
| pillanatnyi kijelző | `ApexFrameLog` Shippingben, regresszió-figyelő |
| „16 GB bőven elég", háromféle medenceméret | szintenkénti VRAM-keret, tételes textúralista, CI-őr |
| streaming egyszerre be és ki | ADR-U10 pályánként, méréssel |
| az út és a fal cellánként streamelve | kritikus réteg mindig betöltve, S-HOLE próba |
| nem létező, valódi nevű pályák a cook-listán; globális könyvtárlista | adatból generált cook-lista, lágy hivatkozás, zártság-ellenőrző |
| hibás indítónév, rögzített kimeneti könyvtár | egy parancsikon, jelöltenként külön könyvtár, aktívbuild-váltó |
| összeomlás-jelentő hatástalan kulccsal, döntés nélkül; elvesző szimbólumok | ADR-U11: helyi gyűjtés, anonimizálás, megőrzött szimbólumok |
| kitöltetlen hardver-felmérés | tesztelt szintválasztó naplózott okkal és tartalékkal |
| „10 GB felett" mint cél | ≤ 6,0 GB felső keret |
| egysoros „csomagolt build tesztelve" pipa | 40 cellás mátrix, 12 mezős jegyzőkönyv, Labor D, kipróbált visszaállás |

### 12.5. Nyomonkövetés: specifikáció → feladat → teszt → kapu

| 4. fejezet | Feladat | Tesztszint | Kapu |
|---|---|---|---|
| 4.1 csomagpár, próbamag, napló | T-U06-01 | 2, 4, 5 | G1, G8, G9 |
| 4.2–4.3 protokoll, mátrix | T-U06-02 | 2, 3, 6 | G2 |
| 4.4 költségvetés, figyelő, sorrend | T-U06-02, -03, -07 | 1, 2, 6 | G1, G2 |
| 4.5 szintek, választás | T-U06-07, -08 | 2, 4, 5 | G2, G7 |
| 4.6 ADR-U10 | T-U06-05 | 3, 4, 5, 6 | G3 |
| 4.7 memória | T-U06-04 | 1, 3, 5 | G1, G4 |
| 4.8 betöltés | T-U06-06 | 4, 5 | G5 |
| 4.9 csomag | T-U06-09 | 1, 2, 5 | G6 |
| 4.10 alapindító | T-U06-10 | 2, 5, 7 | G7 |
| 4.11 ADR-U11 | T-U06-11 | 2, 5 | G1, G8 |
| 4.12 stabilitás | T-U06-12 | 5 | G8 |
| 4.13 mátrix, jegyzőkönyv, visszaállás | T-U06-13 | 2, 7 | G10 |
| 4.14 regresszió-zár | T-U06-12 | 1–7 | G9 |
