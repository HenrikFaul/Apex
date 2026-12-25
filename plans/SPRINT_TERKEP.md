# Sprint-térkép — a 26 sprint kötelező tartalmi váza

> Ez a fájl sprintenként rögzíti, **minek kell benne lennie** a részletes sprintfájlban. A közös szabályok: `KOZOS_ALAP.md`. A részletes sprintfájlok (`web/`, `ue5/`) ezt bontják ki fejlesztői promptokra, tesztekre és kapukra.
> Jelölés: **Kötelező tartalom** = a sprintben megépítendő elemek · **Kulcstesztek** = amit a teszttervnek tartalmaznia kell · **Kapuk** = a kilépéshez PASS-ra hozandó globális kapuk (a sprint saját kapuin felül) · **Legacy-tanulság** = melyik auditált hibát előzi meg.

---

## WEB SÁV

### W01 — Alapozás: build, CI, tesztkeret, asset-manifest, legacy-alapvonal
- **Cél:** tiszta klónból reprodukálhatóan épülő, tesztelt, CI-vel őrzött üres váz; a legacy játék mérhető alapvonala rögzítve.
- **Kötelező tartalom:** `game/` váz (Vite, TypeScript strict); `npm` szkriptek (`dev`, `build`, `typecheck`, `lint`, `test`, `test:sim`, `e2e`, `perf`, `gate`); GitHub Actions folyamat (típus, lint, egység, szcenárió, build, füstteszt, bizonyíték-feltöltés); függőségi határok gépi ellenőrzése (`sim` nem importál megjelenítést); beégetett build-azonosító; asset-manifest séma és ellenőrző v0; licenc-nyilvántartás váza; bizonyíték-keret (`evidence/` + `result.json` séma + `npm run gate`); ADR-sablon és hozzájárulási szabályok a tiltólistából; külön Vercel előnézeti projekt a `game/`-hez, az éles oldal érintése nélkül; legacy-alapvonal: `legacy-baseline-901104b` címke, a legacy KPI-k (betöltés, rajt, képkockaidő, draw call, heap) és arany-képek rögzítése D-REF gépen.
- **Kulcstesztek:** szándékosan hibás minta bizonyítja, hogy minden CI-kapu tud bukni; két tiszta build bájtra azonos (a build-azonosítón kívül); a függőségi szabály megsértése megbuktatja a lintet.
- **Kapuk:** QG-CODE-01, QG-BUILD-01, QG-STAB-01 (üres oldalon).
- **Legacy-tanulság:** nincs teszt/CI/`package.json`; nem reprodukálható build; kézi éles deployok.

### W02 — Motor-mag: fix lépésű ciklus, állapotgép, konfiguráció, hibakezelés, telemetria-váz
- **Cél:** determinisztikus, megjelenítéstől független futtatómag.
- **Kötelező tartalom:** fix 120 Hz ciklus akkumulátorral, felzárkózási plafonnal és explicit, naplózott időadóssággal; render-interpoláció; szimulációs és fali óra szétválasztása; szimulációs idejű ütemező (játéklogikában nincs `setTimeout`); hierarchikus állapotgép típusos átmenetekkel, megszakítható aszinkron betöltő-állapottal; típusos eseménybusz és tick-bélyeges parancssor; rétegzett, sémával validált konfiguráció (platform → grafikai profil → pálya/időjárás → járműosztály → setup → beviteli eszköz → felhasználó) a feloldott érték kiírásával; hibataxonómia, `Result`-típus, globális hibakezelő, felhasználói hibaállapot; seedelt PRNG; minimális vektor/kvaternió könyvtár; mértékegység-konvenció a nevekben; telemetria-váz (gyűrűpuffer, futás-fejléc, export); erőforrás-hatókörök (`Disposable`) és szivárgás-számláló.
- **Kulcstesztek:** a ciklus 30/60/144 FPS és szabálytalan képkockaidő mellett azonos lépésszámot és állapot-hash-t ad; átmenet-tábla teljes lefedése; hibás konfiguráció elutasítása; 100 újraindítás után nincs maradó figyelő vagy időzítő.
- **Kapuk:** QG-SIM-01, QG-SIM-02, QG-CODE-02, QG-CODE-03.
- **Legacy-tanulság:** képkockánként legfeljebb 3 lépés és eldobott idő (lassítás); `mode` sztring-állapot; 97 kill-switch; 68 üres `catch`; globális állapot.

### W03 — Renderer-alap: render-ADR, context-loss, felbontás-kezelés, fekete-kép detektor
- **Cél:** stabil, mérhető megjelenítő alap, amelyen a későbbi látvány épül.
- **Kötelező tartalom:** render-ADR méréssel (WebGPU-út vs. WebGL2 tartalék) elfogadási listával: HDR célpuffer, élsimítás, kaszkádolt árnyék, IBL, példányosítás, KTX2, tömörített geometria, utófeldolgozó lánc, GPU-időmérés; renderer-burok képesség-felderítéssel; eszköz-/kontextusvesztés teljes helyreállítása; átméretezés és DPR kezelése dinamikus felbontás-kampóval; lineáris színkezelés; képkocka-gráf váz explicit bemenetekkel/kimenetekkel és célpuffer-készlettel; állapot-fegyelem (viewport/scissor/célpuffer verem) fejlesztői assertekkel; szimuláció-pillanatkép interpolációja; mérő-overlay (CPU/GPU idő, draw call, háromszög, textúra, memória-becslés) és `stats.json`; fekete-kép detektor és automata körbejáró harness; NaN-őr a kameramátrixokon; kalibrációs jelenet (színtábla, szürke és króm gömb, rács); arany-kép tesztinfrastruktúra.
- **Kulcstesztek:** kontextusvesztés-szimuláció utáni helyreállás; 100 átméretezés szivárgás nélkül; minden pass önálló vizuális tesztje; célpuffer-méret egyezés a vászonnal minden DPR-váltás után.
- **Kapuk:** QG-STAB-01, QG-STAB-02 (infrastruktúra), QG-STAB-04, QG-PERF-01 üres jeleneten.
- **Legacy-tanulság:** NaN képpontból bloommal fekete téglalap (DEF-046); MSAA + bloom és SSAO fekete jelenet; a javítás helyett letiltott funkciók; szoftveres GL-ben hozott renderdöntések.

### W04 — Asset-pipeline: GLB/meshopt/KTX2, LOD, manifest, worker-betöltő, cache, licencek
- **Cél:** minden asset offline előkészítve, hash-sel azonosítva, költségvetéssel és licenccel érkezik; a betöltés nem blokkolja a főszálat.
- **Kötelező tartalom:** offline eszközlánc (import, tengely/egység/pivot-validáció a legacy rig-map elnevezési szerződése alapján, duplikátum-szűrés, hegesztés, LOD-egyszerűsítés, meshopt-tömörítés, KTX2 textúrák, ORM-csomagolás, mip-ek, HDRI-előkészítés); manifest (útvonal, sha256, bájt, GPU-becslés, háromszög LOD-onként, licenc-azonosító, címkék, kötegek pálya/autó szerint) és CI-ellenőrzője; futásidejű betöltő prioritásokkal, őszinte folyamatjelzéssel, worker-dekódolással, hash-verziózott Cache Storage-dzsel, megszakítással, újrapróbálási szabállyal, explicit hibaállapotokkal; `AssetHandle` hivatkozásszámlálás és felszabadítás; memória-könyvelés; nagy binárisok tárolása (Git LFS vagy objektumtár, ADR) és `assets:pull`; licenc-nyilvántartás és QG-LEGAL-01 eszköz; a meglévő nem kereskedelmi, valódi márkás modellek kizárása a kiadott buildből.
- **Kulcstesztek:** pipeline egységtesztek mintaasseteken; betöltő lassú/hibás/részleges hálózattal; cache-érvénytelenítés hash-váltáskor; 50 betöltés–ürítés ciklus memória-növekmény nélkül; hiányzó asset explicit hibát ad.
- **Kapuk:** QG-LOAD-02 (asset-rész), QG-LEGAL-01, QG-MEM-02.
- **Legacy-tanulság:** 45 s-os GLB-kapu főszálon; GLB-k a repón kívül; futásidejű merge/atlasz/TRI4X; 603 KB base64 a forrásban; CC BY-NC-SA valódi márkák.

### W05 — Pályarendszer v2: három útvonal, felület, falak, kapuk, zóna-validátor
- **Cél:** a pálya ellenőrzött adat, amelyből fizika, AI, versenybíró és kép ugyanazt olvassa.
- **Kötelező tartalom:** pályaadat-séma v1; importáló a legacy pályák kontrollpontjaiból (27 a `tracks/tracks.json`-ban, 4 az `index.html`-ben) karanténnal, csak a validátor próbájaként (zárt hurok, minimális sugár, önmetszés, szélesség, magasság); ívhossz-paraméterezés, csavarodás-minimalizált keretek, dőlés; három útvonal: fizikai úttest, haladási vonal (szektorok, irányított kapuk), ideális ív + sebességprofil (offline, előre–hátra menettel); felület-lekérdezés a szimulációnak (`magasság, normál, felületazonosító, nedvesség`) térbeli indexszel és szegmens-folytonossággal a kereszteződő szakaszokhoz; falak polilinekként, rázókő, kifutó-zónák fizikai paraméterekkel, boxutca; úttest-, rázókő- és falgeometria generálása méteres UV-vel (offline vagy workerben); zóna-foglalási térkép és validátor (környezeti elem nem metszhet foglalt zónát); két kontrollpálya: „Apex Oval" és mérőpálya (egyenes, állandó sugarú ív, szlalom, rázókő, száraz/nedves sáv); valós pályanevek fiktív megfelelői.
- **Kulcstesztek:** minden pálya séma- és geometria-validációja; ívhossz-pontosság < 0,1%; felület-lekérdezés és generált mesh eltérése < 1 cm; haladás monotonitása; kereszteződés-teszt; zóna-validátor negatív tesztje.
- **Kapuk:** QG-RACE-01 (infrastruktúra), QG-CODE-02.
- **Legacy-tanulság:** 141 környezeti elem az úttesten; láthatatlan oldal-clamp fal helyett; pálya-geometria csak a spline körüli „sín".

### W06 — Járműfizika v2: merev test, felfüggesztés, gumimodell, hajtáslánc, aero, fék
- **Cél:** hihető, determinisztikus, fej nélkül tesztelhető járműmodell.
- **Kötelező tartalom:** merev test integrátor 120 Hz-en; négy sugárvetéses kerék rugóval, csillapítóval, ütközővel, stabilizátorral; gumimodell (hossz- és oldalirány, kombinált csúszás, terhelésérzékenység, relaxációs hossz, felület-szorzók); hajtáslánc (nyomatékgörbe, leszabályozás, váltási idő, végáttétel, differenciálmű); fékek (kerekenkénti nyomaték, egyensúly); aero (első/hátsó leszorítóerő, légellenállás, DRS); kormánymű (áttétel, végkitérés); ütközés fallal és autóval; járműparaméter-séma három osztályra SI-értékekkel és célszámokkal; manőver-tesztpad (gyorsítás, fékezés, lépcsős kormány, állandó sugár, szlalom, gázelvétel, rázókő, falérintés) telemetriával; allokációmentes lépés, állapot-hash; lépésköltség-költségvetés autónként.
- **Kulcstesztek:** energia- és impulzus-ellenőrzések; álló autó nem kúszik; minden manőver célsávja osztályonként; 30/60/144 FPS megjelenítés mellett azonos pálya; 10⁶ lépés NaN nélkül.
- **Kapuk:** QG-SIM-01, QG-HAND-01, QG-HAND-02, QG-HAND-03.
- **Legacy-tanulság:** kinematikus „yaw-igény" modell; exponenciálisan csillapított oldalsebesség; a pályához ragasztott magasság; duplikált kill-switch ágak a falkezelésben.

### W07 — Bemenet és vezethetőségi profilok, segédek, A/B telemetria
- **Cél:** minden eszközön kiszámítható, mérhetően jó irányítás; a segédek külön rétegben.
- **Kötelező tartalom:** eszközréteg (billentyű, gamepad, kormány, érintő) időbélyeges nyers mintákkal; mintavétel szimulációs lépésenként; profilok: digitális (külön felfutás/elengedés, sebességfüggő segéd dokumentáltan), gamepad (holtzóna, görbe, ravaszok), kormány (kalibrálás, forgástartomány, erő-visszacsatolás ha van eszköz), érintő; segédréteg (ABS, kipörgésgátló, stabilitás, kormánysegéd-szintek) a fizikai magon kívül, kapcsolhatóan; szabályok (két irány együtt = semleges, gáz+fék elsőbbség, fókuszvesztés és lecsatlakozás = biztonságos semleges); nyers/feldolgozott/kerékszög telemetria; szkriptelt próbák (80 ms koppintás, lépcső, irányváltás, hosszú fék, gáz+fék) és összehasonlító jelentés; emberi A–B–B–A jegyzőkönyv; újrakiosztás adatmodellje.
- **Kulcstesztek:** leképező függvények szélső esetei (NaN, túlcsordulás, előjel); próbák azonos eredménye 30/60/144 FPS-en; fókuszvesztés-teszt; késleltetés-mérés.
- **Kapuk:** QG-HAND-01 (analóg lépcső; billentyűre külön sprintkapu), QG-HAND-04; kézi próba D-REF gépen (addig HOLD).
- **Legacy-tanulság:** négy egymásra rakott késleltetés; kormány automatikus levágása a tapadási határ 102–108%-ára; fali órás rámpa képkockánként egyszer.

### W08 — Kamera-rendszer invariánsokkal
- **Cél:** a kamera soha nem kerül geometriába, és nem rontja az irányíthatóság érzetét.
- **Kötelező tartalom:** kameraállványok: követő (kritikusan csillapított rugókar, előretekintés, sebességfüggő látószög), cockpit (üléspont a járműadatból, valódi belső geometria, nincs vágósík-trükk), motorháztető, tetőkamera, hátranézés, pályakamerák, szabad fotókamera; ütközés/takarás: gömbsöprés ütközési proxykra, tartalék-stratégia (kar rövidítése → emelés → közeli kamera), saját autó tiltott térfogata; láthatóság kameramódonként explicit render-rétegekkel; fizikai jelekből származó, korlátos kameramozgás; átmenetek és teleport-kezelés; NaN-őr, közel-/távolsík-szabály.
- **Kulcstesztek:** rugó lépésválasza túllövés nélkül; fuzz-teszt 10 000 véletlen pózzal (falnak háttal, fal mellett, mezőnyben) az invariánsra; teljes körös körbejárás minden módban a fekete-kép detektorral.
- **Kapuk:** QG-STAB-02, QG-STAB-03.
- **Legacy-tanulság:** kamera a karosszéria-héjban; 3,4 m-es kényszer fal mögé tolja a kamerát; regex-alapú láthatóság; vágósík a cockpitben.

### W09 — Versenylogika és AI v1
- **Cél:** hiteles versenybíró és ugyanazzal a fizikával vezető, megbízható mezőny.
- **Kötelező tartalom:** versenybíró: rajtrács, ötlámpás rajt seedelt tartással, korai rajt, időmérés (irányított, sorrendhez kötött kapuk, áthaladási idő interpolációja), rangsor (kör + haladás), célba érés befagyasztása, eredmény, pályaelhagyás-figyelés; AI-vezető: ideális ív követése ívhossz szerinti előretekintéssel, oldal- és irányhiba-szabályozó, sebességprofil-követés telítésvédett hosszirányú szabályozóval, ütközéskerülés időalapú előrejelzéssel, visszatérés megpördülés/pályaelhagyás után teleport nélkül; nehézség a célsebesség-profil és a következetesség skálázásával, nem tapadással; AI-költségvetés.
- **Kulcstesztek:** determinisztikus 20 autós, 5 körös futam mindkét kontrollpályán; negatív tesztek (kihagyott kapu, rossz irány, dupla érintés, állás a kapuban, levágás); rajtprocedúra-tesztek; annak ellenőrzése, hogy az AI ugyanazt a lépésfüggvényt hívja.
- **Kapuk:** QG-AI-01, QG-RACE-01, QG-SIM-01 teljes mezőnnyel.
- **Legacy-tanulság:** sínen futó AI külön fizikával és gumiszalaggal; UI-időzítőhöz kötött rajt.

### W10 — AI v2 és stratégia: előzés, védekezés, box, gumi, üzemanyag, sérülés
- **Cél:** valódi versenyhelyzetek és stratégia működő rendszerekkel a HUD-adatok mögött.
- **Kötelező tartalom:** előzés/védekezés három jelölt ívvel, biztonsági ellenőrzéssel, hiszterézissel; egymás melletti térhagyás; hibamodell; gumi hő- és kopásmodell, keverékek; üzemanyag-tömeg és fogyasztás; sérülésmodell (aero, futómű, motor) fizikai hatással; fékhő; boxutca-útvonal, sebességkorlát, kiállás-szolgáltatások ideje, AI-stratégia, játékos box-adatmodell; ERS/DRS szabályok osztályonként; rejtett gumiszalag tilos, legfeljebb dokumentált „adaptív nehézség" beállítás.
- **Kulcstesztek:** 20 körös determinisztikus futam kopással (az AI kiáll); boxutca-sebességkorlát betartása; érintés nélküli előzések aránya; nincs holtpont a box bejáratánál; üzemanyag- és gumi-mérleg ellenőrzése.
- **Kapuk:** QG-AI-01 (érintési arány kiegészítéssel), QG-SIM-01.
- **Legacy-tanulság:** dekorációs HUD-értékek; boxkiállás a célegyenesben képernyőként; AI tapadás-kalibráció külön úton.

### W11 — Világítás és anyagok
- **Cél:** fizikailag következetes fény és anyag, kalibrálható referenciákkal.
- **Kötelező tartalom:** HDR-lánc, expozíció (pályánkénti kézi preset + korlátozott automata), tónusleképezés ADR-rel; IBL valódi HDRI-kből napszakonként; nap irányfény kaszkádolt árnyékkal, árnyéktávolság és költségvetés; érintkezési árnyék; éjszakai helyi fények stratégiája (fürtözött fények vagy előre sütött fénytérkép/szondák, ADR); PBR mesteranyagok: réteges aszfalt (mikro, makrovariáció, gumicsík, javítófolt, festés; méteres UV; nedvességre előkészítve), rázókő, beton, korlát, gumifal, fű, üveg, autófényezés (lakkréteg, flake), karbon, gumi, világító táblák; texel-sűrűség szabvány; anyag-hibakereső nézetek; kalibrációs jelenet.
- **Kulcstesztek:** anyagparaméter-tartományok (az aszfalt nem fém); kalibrációs arany-képek; árnyékstabilitás kameramozgásnál; funkciónkénti költség.
- **Kapuk:** QG-VIS-02 kalibrációs jeleneten, QG-PERF-01 világítással, QG-STAB-04.
- **Legacy-tanulság:** analitikus/gradiens env valódi HDRI helyett; canvas-textúrák; egyetlen 40–68 m-es árnyéktérkép.

### W12 — Utófeldolgozás és atmoszféra
- **Cél:** mozgásban stabil, mozifilmes kép a költségvetésen belül.
- **Kötelező tartalom:** élsimítás (időbeli, tartalékkal), élesítés; környezeti takarás fél felbontáson; tükröződés nedves útra és fényezésre (képernyőtéri, tartalékkal); HDR bloom; visszafogott lencsehatások; mozgáselmosás kapcsolhatóan; mélységélesség csak visszajátszásban/fotómódban; színkorrekció; ég és atmoszféra, felhők, magassági köd és légtávlat, korlátozott fénypászmák; minőségi szintek adatként; dinamikus felbontás hiszterézissel (a szimulációt soha nem érinti); pass-sorrend, célpuffer-formátumok, pass-onkénti ms-költség.
- **Kulcstesztek:** pass-onkénti arany-kép; villódzás-mérőszám mozgó klipen; pass-onkénti idő D-REF gépen; a felbontás-szabályozó szimulációs tesztjei.
- **Kapuk:** QG-PERF-01 teljes lánccal, QG-STAB-02, QG-STAB-04, QG-VIS-02.
- **Legacy-tanulság:** csak bloom + FXAA maradt aktív; funkciók végleges letiltása hiba miatt.

### W13 — Időjárás, nedves pálya, részecskék
- **Cél:** az eső egyszerre hat a képre és a tapadásra, egy közös forrásból.
- **Kötelező tartalom:** időjárás-szolgáltatás: intenzitás, nedvességmező (száradó ív, nyirkos zóna, tócsamaszk), két kimenettel (render-maszk; fizikai felület-azonosító és tapadásprofil); nedves aszfalt-árnyalás (érdesség/normál moduláció, tócsatükör), nem „mindenhol tükör"; GPU-részecskék: eső, kerékpermet az érintkezési pontról a keréksebesség és vízmélység szerint, köd a mezőny mögött, gumifüst csúszásból, por/kavics, szikra; költségvetés és túlrajzolás-korlát; láthatósági próba 1/2/teljes mezőnnyel; determinisztikus időjárás-átmenetek; éjszaka + eső fényviszonyai.
- **Kulcstesztek:** nedvességmező egységtesztjei; tapadás–nedvesség tábla; részecske- és túlrajzolás-plafon; legrosszabb eset (teljes mezőny, eső, éjszaka) teljesítménye.
- **Kapuk:** QG-PERF-01 legrosszabb esetben, QG-HAND-02 nedves változata, QG-STAB-04.
- **Legacy-tanulság:** hamis nedves tükröződés; a látvány és a tapadás összekeveredése.

### W14 — Autók és garázs
- **Cél:** három osztály hős-autója valódi részletességgel, jogtisztán.
- **Kötelező tartalom:** három fiktív márkájú hős-autó (GT3-, formula-, hypercar-osztály); beszerzési stratégia terjeszthető licenccel; LOD-költségvetés (LOD0 150–300 ezer háromszög, LOD1 ~60 ezer, LOD2 ~15 ezer, LOD3 ~3 ezer), anyaghely ≤ 12, textúra-költségvetés; rig-szerződés (kerekek, kormány, féktárcsa, szárny/DRS); modellezett belső tér élő műszerfallal, kormányanimációval, tükrökkel korlátozott frissítéssel; fényezés- és matricarendszer, mezőny-változatosság; sérülés-vizuál; garázs egyetlen rendererrel (nincs második kontextus), stúdió-HDRI, forgóasztal; távoli mezőny előre gyártott LOD-okkal.
- **Kulcstesztek:** pipeline-validáció autónként; cockpit-kilátás teszt (a szélvédő-zóna szabad, a sötét fedés a megadott sávban); LOD-váltási hibamérték; draw call és memória autónként.
- **Kapuk:** QG-VIS-01 (jármű és nézet), QG-PERF-02 20 autóval a rajtrácson, QG-LEGAL-01, QG-STAB-04.
- **Legacy-tanulság:** loft-karosszéria és valódi márkás Sketchfab-modellek; héjban ülő cockpit-kamera; második WebGL-kontextus a garázsban.

### W15 — Hős-pálya látványlabor
- **Cél:** egy pálya teljes célminőségben, bizonyítottan a költségvetésen belül.
- **Kötelező tartalom:** fiktív éjszakai, nedves városi pálya a kézikönyv 9. fejezete szerint: három mélységi szint (közel, közép, távol), kulcsfények az olvasható aszfalthoz, saját márkájú táblák, városi sziluett, korlátok, lelátók példányosított tömeggel, pályabírói posztok, féktávtáblák, működő rajtlámpa; moduláris készlet Blender-forrásból, adatvezérelt elhelyezés zóna-validátorral, ütközési proxyk, kameraállások, fénytérkép/szondák; pályakártya rögzített mérőkamerákkal (rajt, kiemelt kanyar be- és kijárata), nappali kontroll és éjszakai nedves változat; az „Apex Oval" nappali látványa.
- **Kulcstesztek:** teljes körös körbejárás minden kameramódban; arany-képek a mérőkamerákból; legrosszabb eset teljesítménye D-REF és M-REF gépen.
- **Kapuk:** QG-VIS-01, QG-VIS-02, QG-PERF-01, QG-PERF-02, QG-STAB-02, QG-STAB-03, QG-STAB-04, QG-MEM-01.
- **Legacy-tanulság:** 31 félkész pálya procedurális dobozokkal; 20–27/60 önpontszám; nem a futó buildből értékelt képek.

### W16 — További pályák, moduláris környezet-készlet, streaming
- **Cél:** a hős-pálya minősége átvihető, pályánként egyedi arculattal.
- **Kötelező tartalom:** a moduláris készlet általánosítása; három további fiktív pálya (aranyórás tengerparti, naplementés nyolcas alakú kereszteződéssel, sivatagi éjszakai látványpálya), mindegyik 2–3 jellegzetes nézettel és pályakártyával; streaming/láthatóság szektoronként, előre gyártott HLOD és távoli helyettesítők; igény szerinti betöltés és ürítés; a 31 legacy pálya sorsa: csak a validátoron átmenő és pályakártyával rendelkező pálya adható ki, megfeleltetési táblával.
- **Kulcstesztek:** pályánkénti validátor és kártya; streaming-akadás 300 km/h-s áthaladásnál (nincs 50 ms-nál hosszabb); pályaváltási memória-teszt; kereszteződés-teszt.
- **Kapuk:** QG-VIS-01 pályánként, QG-MEM-02, QG-PERF-01, QG-STAB-04.
- **Legacy-tanulság:** egyetlen globális „filter" minden pályára; mega-chunkok, amelyeken a culling nem vágott.

### W17 — HUD és UI/UX
- **Cél:** a célképek szerinti, olvasható, magyar broadcast HUD és teljes menüfolyam.
- **Kötelező tartalom:** HUD-elemek: pozíció/kör, időmérő torony (különbségek, keverék, boxállapot), minimap szektorokkal, sebesség/fokozat/fordulat-LED, delta, gumi- és üzemanyag-widget, ERS/DRS csak valós adattal, zászlók/üzenetek, boxstratégia-képernyő, eredmény, szünet/telemetria; elrendezés biztonsági zónákkal és skálázással 1280×720-tól 4K-ig, ultraszéles és mobil fekvő módban; sűrűség-módok kameránként; menük: fő, pálya, autó, futambeállítás, beállítások (grafika, irányítás-újrakiosztás, hang, akadálymentesség), őszinte betöltőképernyő, hibaképernyők; adatkötés pillanatkép-tárolóból (gyors elemek ≤ 30 Hz, a többi 10 Hz); i18n (hu/en), tizedesvessző; érintő-vezérlők elrendezése.
- **Kulcstesztek:** formázók és tároló egységtesztjei; elrendezés-teszt hat nézetméreten (nincs túlcsordulás/csonkolás); HUD-fedés mérése; HUD-frissítés költsége.
- **Kapuk:** QG-HUD-01, QG-STAB-01.
- **Legacy-tanulság:** három egymásra rétegzett HUD-rendszer; csonkolt feliratok; dekorációs értékek.

### W18 — Hang
- **Cél:** információt adó, rétegzett hangkép.
- **Kötelező tartalom:** hangmotor buszokkal és limiterrel, minta-betöltés a manifestből, hangforrás-kezelés prioritással és virtualizálással, térbeliség és Doppler, kameramód szerinti hallgató; motorhang fordulat- és terhelésrétegekkel osztályonként, váltás-események; gumi (gördülés, csúszás), rázókő, szél, eső/permet, ütközés, box, közönség, rajtjelek, UI; forrás- és licencstratégia; szinkron a szimulációs eseményekkel; hangforrás-költségvetés; automatikus lejátszási szabályok kezelése.
- **Kulcstesztek:** keverő- és átúsztatás-matematika egységtesztjei; klippelés-detektor offline rendereléssel; esemény-szinkron tesztek; kézi hallgatási lista.
- **Kapuk:** QG-AUDIO-01.
- **Legacy-tanulság:** öt oszcillátoros szintetizált motorhang; képkockánként hívott hangfrissítés.

### W19 — Teljesítmény, memória, mobil profil, Android-csomagolás
- **Cél:** minden kapu teljesül minden profilon, tartósan.
- **Kötelező tartalom:** teljes mérési protokoll (hideg/meleg, p50/p95/p99, CPU- és GPU-bontás) minden pálya × időjárás × mezőny kombinációra; minőségi szintek hangolása; memória- és GPU-költségvetés betartatása, mobil textúra-stratégia; szivárgás-mátrix; szemétgyűjtési szünetek auditja; workerek (dekódolás; a szimuláció workerbe helyezése ADR-rel); mobil profil és 30 perces hő-próba; Android-héj újraépítése az új buildre (ADR: megbízható webes tevékenység vagy WebView-héj), offline assetek; teljesítmény-regresszió figyelése GPU-s futtatón vagy a tulaj gépén futtatott szkripttel.
- **Kulcstesztek:** teljes kapumátrix D-REF, D-MIN, M-REF profilon; 20 perces soak; 10 újraindítás + 10 pályaváltás.
- **Kapuk:** QG-PERF-01, QG-PERF-02, QG-MEM-01, QG-MEM-02, QG-LOAD-01, QG-LOAD-02, QG-LOAD-03, QG-STAB-04.
- **Legacy-tanulság:** csak mobil/low 640×360 mérés; hővédelmi és FPS-őr foltok; 831 geometria- és 782 anyag-konstruktor 90 felszabadítás mellett.

### W20 — Kiadás: replay, fotómód, mentés, élesítés, legacy lecserélése
- **Cél:** az új játék bizonyítottan jobb a réginél, és visszaállítható módon élesedik.
- **Kötelező tartalom:** visszajátszás (bemeneti napló + pillanatképek, eltérés-ellenőrzéssel), fotómód, verziózott mentés stabil azonosítókkal, offline működés (szolgáltatásmunkás a manifest szerint); kiadási folyamat: előnézet → élesítés a teljes kapumátrix után, kiadási jegyzőkönyv, verziócímke, visszaállási terv (a legacy külön, nem nyilvános telepítésen elérhető marad; a nyilvános csomagban jogi okból nincs benne); „jobb a réginél" összevetés a W01 alapvonallal; ismert hibák listája; a legacy fájlok áthelyezése csak ebben a sprintben, tulajdonosi jóváhagyással.
- **Kulcstesztek:** teljes regressziós csomag; visszajátszás-determinizmus; mentés-migráció; visszaállási próba.
- **Kapuk:** az összes globális kapu, QG-REG-01.
- **Legacy-tanulság:** kapuk nélküli éles deploy; nem azonosítható buildek.

---

## UE5 SÁV

> **2026-12-23-tól ez a fő irány.** A munka új könyvtárban, új projektben folyik (`F:\ApexUnreal`), nem a repó `ue5/` vázában. A belépési pont az `ue5/START/CLAUDE.md`; a sorrendet annak „Sorrend” része adja meg. Az U01–U06 mellé a képek tartalma szerint az **U07–U16** sprint lépett (`ue5/START/KEPI_MERCE.md`, 4. pont).

> Minden U-sprint kapuja a tulaj Windows + RTX gépén futtatandó; a sprintfájl pontos parancsokat, várt kimenetet és visszaküldendő bizonyítékot ad. Bizonyíték nélkül a státusz NOT RUN.

### U01 — UE5 projekt-alap és build-lánc
- **Cél:** a meglévő váz forduljon, csomagolható legyen, és legyen tesztelhető.
- **Kötelező tartalom:** környezet (UE 5.6, fordítólánc); a `ue5/Source` 3513 sorának fordíthatóvá tétele és auditja (modulfüggőségek, include-ok, reflexiós makrók); azonosítók egységesítése angolra; projektbeállítások (DX12, Lumen, Nanite, VSM); bináris assetek verziókezelése (LFS, `.gitattributes`); tartalom-mappaszerkezet és elnevezési szabályok; build–cook–stage–package parancsok és build-azonosító; automatizált tesztek váza; a tulaj által futtatott kapuk bizonyíték-protokollja.
- **Kulcstesztek:** Editor- és Game-cél fordítása hiba nélkül; üres pálya csomagolása és indítása; mintateszt futása.
- **Kapuk:** fordítás 0 hibával; csomagolt build indul; kiadási jegyzőkönyv-mezők kitöltve.

### U02 — Jármű (Chaos), bemenet, telemetria, tesztpálya
- **Cél:** mérhetően irányítható autó három osztályban.
- **Kötelező tartalom:** Chaos jármű-beállítás a közös járműparaméter-sémából (W06); Enhanced Input kontextusok eszközönként; a kettős szűrés csapdájának kezelése (saját szűrő + Chaos felfutási ráta); telemetria-komponens a kézikönyv 5. fejezetének sémájával; tesztpálya (egyenes, állandó sugarú ív, szlalom, rázókő, száraz/nedves); hibakereső parancsok; mérő- és vezetői kamera.
- **Kulcstesztek:** Labor A (bemeneti hiba lokalizálása) leadandói; próbák 60/120/144 Hz-en; kézi A–B–B–A kör.
- **Kapuk:** a QG-HAND kapuk UE-beli megfelelői.

### U03 — Pálya-pipeline, versenybíró, AI
- **Cél:** a közös pályaadatból vezethető, szabályosan mért futam.
- **Kötelező tartalom:** a `ue5/Tracks/*_spline.json` és a konverter auditja és kivezetése (ADR-U04), új átváltó a közös sémából, mértékegység-ellenőrzés; három útvonal szétválasztása; kapuk és versenybíró állapotgép; rangsor, rajtlámpa; AI ívhossz szerinti előretekintéssel (a spline-kulcs és az ívhossz keverésének kizárása) és sebességprofillal; rajtrács.
- **Kulcstesztek:** Labor B (AI féktáv és hibás körök); 12 autós, 3 körös futam; negatív kapu-tesztek.
- **Kapuk:** QG-AI-01 és QG-RACE-01 UE-beli megfelelői.

### U04 — Látvány: Lumen, Nanite, VSM, nedves éjszakai látványlabor
- **Cél:** a célképek szintje valós idejű, csomagolt futamban.
- **Kötelező tartalom:** Lumen/Nanite/VSM presetek; mesteranyagok (száraz/nedves aszfalt, fényezés); éjszakai nedves látványlabor rögzített mérőkamerákkal; Niagara eső és permet; expozíció és utófeldolgozás; skálázhatósági csoportok; mérés Unreal Insights-szal; útkövetéses állókép csak címkézett referenciaként.
- **Kulcstesztek:** Labor C (esős kép valódi játék-kamerából); p50/p95/p99 képkockaidő a tulaj gépén.
- **Kapuk:** QG-VIS-01 és QG-PERF-01 UE-beli megfelelői.

### U05 — Tartalom: pályák, autók, HUD (UMG), hang (MetaSounds)
- **Cél:** négy pálya és három autóosztály játszható tartalommal.
- **Kötelező tartalom:** négy fiktív, a célképek ihlette pálya berendezése licencelt assetekkel és licenc-nyilvántartással; autók; magyar UMG HUD a célképek szerint; MetaSounds motorhang; alap box; menük.
- **Kulcstesztek:** pályakártyák; HUD-ellenőrzés több felbontáson; hang-ellenőrzőlista.
- **Kapuk:** QG-HUD-01, QG-AUDIO-01, QG-LEGAL-01 megfelelői.

### U06 — Teljesítmény, csomagolás, kiadási mátrix
- **Cél:** átadható, visszaállítható UE5 build.
- **Kötelező tartalom:** skálázhatósági szintek; World Partition/HLOD streaming-tesztek; memória- és VRAM-költségvetés; csomagolás; kiadási mátrix pályánként és szempontonként (PASS/HOLD/FAIL/NOT RUN); két jelölt egymás melletti próbája és visszalépés; összeomlás-jelentés.
- **Kulcstesztek:** Labor D (megbízható kiadás és visszalépés); alapindító-teszt friss profillal.
- **Kapuk:** a kiadási jegyzőkönyv minden mezője bizonyítékkal.
