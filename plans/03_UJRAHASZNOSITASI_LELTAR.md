# 03 — Újrahasznosítási leltár

> Mit viszünk át az eddigi munkából, hogyan, melyik sprintben, és mit nem. Vizsgált állapot: `901104b` (kivétel: a RE-080 és a 13. fejezet jelölt sorai a `main` ág `699b8be` állapotáról szólnak). A hibaazonosítók a `00_AUDIT_KODMINOSEG.md`-ből, a szabályok a `KOZOS_ALAP.md`-ből valók.
> Bizonyíték: `[fájl:sor]` és pontos részlet a sorból. A kontrollpontok számát és a paraméter-tartományokat az adatok gépi beolvasásával számoltuk.

## 1. A lényeg

- **80 tétel:** 12 adat, 15 algoritmus vagy ötlet, 15 tanulság, 6 eszköz, 9 az UE5-vázból, 7 asset, 9 kizárt elem, 6 sprintek közötti átvétel és a `main` ágon már megkezdett új kód (RE-080).
- **A régi játék kódja nem kerül át sorról sorra.** Az adatok egy része, a jól bevált algoritmusok újraírva, és mindenekelőtt a leírt hibatapasztalat igen.
- **A legértékesebb rész a napló és a kódmegjegyzés.** Tizenöt jelentős hiba leírt oka szerepel az 5. fejezetben. Ezekből teszt lesz, így ugyanazt a hibát nem fizetjük ki még egyszer.
- **Ellenőrzés után átvihető adat:** csomópont-szerződés, pályatípusok paraméterei, gumi- és bemeneti értékek, magyar feliratok, billentyűkiosztás, fiktív márkanevek.
- **Nem menthető át:** az autómodellek, a pályák nyomvonala, a beágyazott képek és a futásidőben épített környezet. Az ok az első háromnál jogi, a negyediknél műszaki.
- **A régi játék maga is érték marad:** mérési alapvonal (W01) és összehasonlítási alap a kiadásnál (W20).

## 2. Jelölések

| Mód | Jelentés | Jog | Jelentés |
|---|---|---|---|
| **A** | adat átvihető, ellenőrzés után | **J1** | saját munka; a repóban nincs idegen forrásra utaló jel |
| **U** | algoritmus újraírva átvihető (TypeScript vagy C++, teszttel) | **J2** | saját, de valódi nevet is tartalmaz: csak tisztítva |
| **T** | csak tudás: elv, arány, tanulság | **J3** | harmadik félé, MIT-licenccel: a licencszöveg kötelező |
| **N** | nem vihető át | **J4** | harmadik félé, feltétellel (CC BY, LGPL, ODbL) |
| | | **J5** | nem kiadható: valódi márka vagy pálya, NC-licenc, ismeretlen vagy nem rögzített forrás |

## 3. Adatok

| Azonosító | Elem | Hol van | Mi benne az érték | Mód | Feltétel, karantén | Sprint | Jog |
|---|---|---|---|---|---|---|---|
| RE-001 | Pálya-kontrollpontok | [tracks/tracks.json:3] `A pontok nyilvános pályatérképek alapján közelítettek` (27 pálya, 381 pont); újabb rétegek: [index.html:6324] `const APEX_LAYOUT_V2=` (28 pálya, 760 pont), [index.html:6330] `const APEX_LAYOUT_V3=` (24 pálya, 1549 pont) | 31 zárt hurok, köztük ismerten hibás: próbaanyag a validátornak | A a karanténba, N a játékba | W05 4.3: lépték, legkisebb sugár, önmetszés; a PASS is csak jelölt | W05 | J5; 14 vonal J4 is (RE-062) |
| RE-002 | Pálya-identitás: szélesség, rázókő, kifutó, faltávolság, tapadás | [index.html:6942] `"singapore":{"label":"Éjszakai utcai — reflektoros"` és a tábla többi 30 sora | egységes, 31 pályára kitöltött paramétersor | A, **típusonként** (3.1) | a W05 sémájának határai; pályanév nélkül | W05, W15, W16 | J2 |
| RE-003 | Három kitalált pálya | [index.html:6334] `const APEX_ALPEN={id:"apex-alpen"`, [index.html:6340] `const NEON_CITY={id:"neon-city"`, [index.html:6385] `const DESERT_HIGHWAY={id:"desert-highway"` | a nevük és a leírásuk szerint nem valódi pályák; hangulatuk és típusuk | T | a W16 4.10 ezeket is kivezeti (10. fejezet). Az ihlet idegen: egy kereskedelmi játék ([index.html:6340] `country:"Kitalált (Asphalt-irány)"`) és egy referenciakép ([index.html:6349] `Referencia: workspace/user/files/1000099059_49_hwco.jpg`) — másolni tilos | W15, W16, W20 | J2 |
| RE-004 | Osztályadatok: tömeg, végsebesség, gyorsulás | [index.html:3406] `power:560,top:298,accel:9.2,grip:1.12` | hihetőségi referencia: a tömeg (798, 1280, 1030 kg) közel van a W06 értékeihez (780, 1300, 1050) | A, csak összevetésre | mértékegység-ellenőrzés; a `power` mezőnél nincs egység | W06 | J1 |
| RE-005 | Gumi: optimum-hőmérséklet, kopási „szakadék" | [index.html:4546] `const OPT = { soft: 102, medium: 108, hard: 112, inter: 74 };`, [index.html:4561] `Kopás: lineáris + "cliff" 75% felett` | nagyságrend és görbealak; a W10 kiinduló értékei 100, 105, 110 és 75 °C | A és T | a W10 etap-szcenáriói | W10 | J1 |
| RE-006 | Digitális bemeneti ráták | [index.html:39203] `digital:{gasUp:4.2,gasDown:7,brakeUp:6.5,brakeDown:9` | teljes útra átszámolva 0,24 / 0,14 / 0,15 / 0,11 s; a W07 alapértéke 0,20 / 0,10 / 0,12 / 0,08 s | A, kiinduló | szimulációs időben, A–B–B–A próbával | W07, U02 | J1 |
| RE-007 | Napszak- és időjárás-presetek | [index.html:37938] `golden: _preset({`, [index.html:37963] `rain: _preset({`, [index.html:37988] `night: _preset({` | összehangolt hangulat-leírás: napállás, köd, színhőmérséklet | T | szám nem vihető: más a tónusleképezés és a fényforrás | W11, W13 | J1 |
| RE-008 | Fiktív márka- és csapatnevek | [index.html:30634] `const brands=[["VELTRA","#10141a","#ffffff"]`, [index.html:4986] `"NORDWALD"` | tíz táblanév színpárral, tizenegy csapatnév; a W14 legalább 12 szponzort kér | A | védjegy-ellenőrzés névenként (tulaj); a versenyzőnevek nem | W14, W15, U05 | J1, HOLD |
| RE-009 | Magyar feliratok és rádióüzenetek; kiadási szövegek | [index.html:39364] `toast("VISSZA A PÁLYÁRA",1200);`, [README.md:20] `- WASD / nyilak: vezetés` | kész, egységes magyar szókincs | A, i18n-kulcsokba | az árkád-szövegek, személynevek és valódi nevek törlése | W17, W20, U05 | J2 |
| RE-010 | Csomópont-elnevezési szerződés | [vehicle_rig_map.json:1] `"$schema":"apex-vehicle-rig-map/1.0"` | kerék, kormány, féknyereg, tárcsa, szárny, kamera-horgony, forgástengelyek | A | névcsere: `Mirror_Left`, `_Right`, `_Center` → `Mirror_L`, `_R`, `_C`; `SteeringDisplay` → `Dash_Screen`; `Wiper_Blade` → `Wiper_L`, `Wiper_R`. A `Body` és a W14 4.4 további csomópontjai (`Hub_*`, lámpák, pilóta, `Collision_Hull`) újak. Nem vihető: a névminták (regex), az 50 000-es háromszög-minimum és az 5 cm-es forgáspont-tűrés (a W14-ben 2 mm) | W04, W14, U05 | J1 |
| RE-011 | Pályakártya-aláírások | [index.html:43009] `singapore:{sig:"Nedves éjszaka, városi mélység, visszafogott színes tükröződés"` | pályánként egy mondat arculat és a kért bizonyíték | T | új pályára írva | W15, W16 | J2 |
| RE-012 | Billentyű- és kontroller-kiosztás | [ue5/Config/DefaultInput.ini:8] `Gáz: W / Fel nyíl / jobb ravasz` | megszokott, átgondolt kiosztás | A | a két sáv eltérése (DRS: `E` a weben, `F` az UE-ben) feloldandó | W07, U02 | J1 |

### 3.1. A RE-002 típusonként (a 31 sor a 10. fejezet szerint csoportosítva; legkisebb–legnagyobb érték)

| Célpálya | Szélesség (m) | Rázókő (m) | Faltávolság (m) | Kifutó (m) | Tapadás | Tapadás a kifutón |
|---|---|---|---|---|---|---|
| `harbor-night` | 10,5–14,0 | 0,7–1,0 | 1,9–2,6 | 0,7–1,6 | 0,95–1,00 | 0,58–0,66 |
| `coast-golden` | 12,0–13,0 | 1,0–1,3 | 3,0–7,0 | 2,2–5,5 | 0,98–1,02 | 0,38–0,64 |
| `figure-eight` | 12,5 | 1,2 | 5,5 | 4,5 | 1,02 | 0,48 |
| `desert-night` | 13,5–18,0 | 0–1,3 | 3,4–7,5 | 2,4–6,0 | 0,98–1,01 | 0,36–0,60 |
| `apex-oval` | 18,0 | 0 | 3,2 | 3,0 | 1,04 | 0,70 |
| klasszikus állandó pálya (14 sor, utód nélkül) | 11,5–15,0 | 0,8–1,4 | 2,4–8,0 | 1,4–6,5 | 0,95–1,03 | 0,38–0,60 |

A faltávolság az úttest szélétől mért névleges érték. A tapadás szorzó, nem súrlódási tényező. A 0 szélességű rázókő azt jelenti, hogy a pályán nincs.

## 4. Algoritmusok és ötletek

| Azonosító | Elem | Hol van | Mi benne az érték | Mód | Feltétel, karantén | Sprint | Jog |
|---|---|---|---|---|---|---|---|
| RE-013 | Kritikusan csillapított kamerarugó sebesség-előrecsatolással; oldaleltolás a külső ívre | [index.html:40704] `function stepSpring(st, target, targetVel, dt, omega) {`, [index.html:41486] `// kamera a kanyar külső ívén marad` | zárt alakú megoldás, képkockasebességtől független, állandó sebességnél nem marad le | U | képlet átmásolása nélkül, újraírva; túllövés ≤ 5% (W08) | W08 | J1 |
| RE-014 | Képaránytól független látószög; sebességgel nyíló látószög, sebesség-effekt | [index.html:40575] `FOV: vízszintes FOV tartása képaránytól függetlenül`, [index.html:41564] `61+speed01*16.5` | ultraszéles képen sem torzul; a sebességérzet szándéka | U és T | a mozgáselmosás a W12 sebesség-pufferéből, nem ebből a kódból | W08, W12 | J1 |
| RE-015 | Ideális ív: legkisebb görbületre húzó relaxáció | [index.html:7080] `minimum-görbületű relaxáció a pályaszélesség korlátai között.` | egyszerű, magától kint–bent–kint ívet ad | U | offline, a W05 validátorával | W05 | J1 |
| RE-016 | AI féktáv-előretekintés; eltérő képességű mezőny | [index.html:39850] `féktáv-előretekintés: a tényleges féktávolságig néz`, [index.html:7130] `Személyiség: determinisztikus` | a fékpont a fizikai féktávból jön; seedelt különbségek | U | ugyanaz a járműfizika, gumiszalag nélkül | W09 | J1 |
| RE-017 | AI-előzés elköteleződéssel, védekezés várakozási idővel, helyhagyás | [index.html:7073] `előzési oldal elköteleződés (hiszterézis)`, [index.html:7071] `védekező ív tartása (régen 1 tick volt!)` | megszünteti a szövést és a félbehagyott előzést | U | W10 szcenáriók | W10 | J1 |
| RE-018 | Sorrend- és irányhelyes kapu-ellenőrzés, ugrás-észlelés | [index.html:39216] `if(k===st.nextGate){st.nextGate=(k+1)%12;` | jó elv; a legacyban nem védte a körszámlálást (DEF-019) | U | QG-RACE-01 | W09, U03 | J1 |
| RE-019 | Elhelyezés-ellenőrzés teljes alaprajzzal | [index.html:8599] `alaprajzi lenyomatot méri a középvonal minden szakaszához.` | helyes geometriai feltétel, rossz helyen (futásidőben) | U, offline | W05 zóna-validátor; tologatás nincs | W05, W15 | J1 |
| RE-020 | Ütközés: előjeles normálsebesség, legkisebb behatolási tengely | [index.html:39368] `Fal: előjeles normálsebesség (régen Math.abs` | megszünteti a faltól falig pattogást | T | képlet nem (W06 szabálya); a tesztesetek igen | W06 | J1 |
| RE-021 | Kerékpermet két rétegben (köd és csepp), minőségi kerettel; száradás | [index.html:37435] `mistPool: 1100, dropPool: 2200,`, [index.html:37456] `nedvesség száradása /s eső után` | a két réteg aránya; a kibocsátás 8 és 55 m/s között nő a sebességgel; költségszemlélet | T | a kibocsátás a W13 nedvességmezőjéből | W13 | J1 |
| RE-022 | Hangbusz kompresszorral, kameramód szerinti szűrő | [index.html:38883] `S.comp = C.createDynamicsCompressor();`, [index.html:38836] `const CAMS = [[14000, 1.00, 1.00], [2600, 0.35, 0.82]` | jó felépítés és kiinduló arányok | T | minta-alapú hanggal, rámpákkal | W18 | J1 |
| RE-023 | HUD: írás csak változáskor; sűrűség kameránként; ablakozott torony | [index.html:42676] `HUD DOM cache: iras csak valtozasra`, [index.html:42642] `Ablakozott pozíciótorony` | kevés DOM-írás; vezető és közvetlen ellenfelek egy listában; a torony adatigénye a versenybírónak | U | `innerHTML` nélkül; QG-HUD-01 | W17, W09 | J1 |
| RE-024 | Visszajátszás-rendező beállítástípusai | [index.html:41214] `const _R11_SHOTS = ["chase", "trackside", "crane", "orbit", "hood"];` | öt megírt beállítás; pályaszéli kamera, amely egy vágáson belül nem ugrik | T | determinisztikus vágás, kamera-invariáns | W20 | J1 |
| RE-025 | Rétegenkénti vezetési napló | [index.html:39208] `const _hbTele={cols:["raceT","rawSteer","steerIn","target","steer","limit"` | nyers jel, célérték és kimenet külön látszik; előre foglalt gyűrűpuffer | U | szimulációs lépéshez kötve | W02, W07 | J1 |
| RE-026 | Festés-zónák: alapszín, kiemelő szín, rajtszám, szponzor | [index.html:34436] `function buildCar(kind,color,accent,num,isPlayer,sponsor){` | a fényezés négy adattal leírható | T | maszk-textúrával, offline | W14 | J1 |
| RE-027 | Boxkiállás szolgáltatásai; a sérülés aero-, futómű- és fékrészre bontása | [index.html:1755] `<select id="pit-fuel">`, [index.html:4695] `function splitDamage(total, frontHit) {` | keverék, tankolás, javítás és időigényük egy listában | T | valódi boxutca és állapotgép, nem menü | W10 | J1 |

## 5. Tudás és tanulságok: melyik hibát mi okozta

Minden sorból (a folyamatról szóló RE-029 kivételével) az új kódbázisban **bukó teszt** lesz, mielőtt a hozzá tartozó funkció elkészül (tiltólista 14. pont).

| Azonosító | Tünet | A valódi ok | Hol van | Mód | Amit ebből ellenőrzünk | Sprint | Jog |
|---|---|---|---|---|---|---|---|
| RE-028 | Fekete téglalap a kép közepén (DEF-046) | futásidejű anyagátalakításból kimaradt `anisotropyRotation` → NaN képpont → a bloom szétkeni | [index.html:36905] `const physDefaults={clearcoat:0,clearcoatRoughness:0`; mérés: audit 4.1 | T | QG-STAB-04; anyagtípus futásidőben nem alakul át | W03, W11, W12, W14 | J1 |
| RE-029 | Ugyanez egyszer már „javítva" lett | a napló a kamerát nevezte meg, reprodukció nélkül | [ITERATION_LOG.md:3712] `Kamera-ütközés a chase kamerát min. 1,35 m-re húzhatta` | T | lezárás csak reprodukált hibára | W01, W03 | J1 |
| RE-030 | Percekig tartó visszaszámlálás | a számláló levágott képkockaidőből fogyott | [ITERATION_LOG.md:3707] `Countdown idődilatáció: countdownT clampelt dt-ből fogyott` | T | QG-LOAD-03; az órát a versenybíró adja | W02, W09, U03 | J1 |
| RE-031 | A rajt háttérfülön beragad | az indítás két képkocka-visszahívásra várt, tartalék nélkül | [ITERATION_LOG.md:2228] `RAF-álláskor (háttérfül/teszt) a rajt örökre beragadt.` | T | az állapotgép nem vár megjelenítésre | W02 | J1 |
| RE-032 | Pályaváltás után épületben ül a kamera | a rugó belső állapota a régi pályán maradt | [ITERATION_LOG.md:2477] `chase-rugó állapota (_cam16Spring) a régi pálya` | T | teleportkor a teljes rugóállapot törlődik | W08 | J1 |
| RE-033 | A belső nézet 2 m-rel magasabban van | a függőleges eltolás kétszer adódott hozzá | [ITERATION_LOG.md:4480] `kamera-Y dupla hozzáadás (local.y add után) 2 m-rel emelte a` | T | horgonypont-teszt osztályonként | W08 | J1 |
| RE-034 | A belső nézetet a kabintető vagy fekete lapok takarják | az összevonás a tetőt a karosszériába olvasztotta; letöltött modellnél a kamera a nyers karosszéria belsejébe került | [ITERATION_LOG.md:2514] `cabin tető body-atlaszba olvadt, cockpit toggle nem rejthette`, [ITERATION_LOG.md:2693] `cockpit/steerWheel/helmet null volt, kamera nyers GLB belsejében` | T | külön `Interior`, valódi belső tér | W14 | J1 |
| RE-035 | Óriás síkok a pályán | két példánnyal több elem, mint amennyi hely le volt foglalva | [ITERATION_LOG.md:471] `(332 férőhely, 334 instance) -> szemét instance-mátrixok óriás` | T | a példányszám a buildben ellenőrzött | W15, W16 | J1 |
| RE-036 | A kocsi pályahelye átugrik egy párhuzamos szakaszra | túl tág keresési ablak, folytonosság nélkül | [ITERATION_LOG.md:476] `nearestIdx ±70 ablaka párhuzamos pályaszakaszra ugorhatott.` | T | szegmens-folytonosság, kereszteződés-teszt | W05, U03 | J1 |
| RE-037 | „Eltűnt" pálya; torz sziluett | visszaforduló kontrollpontok; az arányt négyzetre nyújtó normalizálás | [CHANGELOG.md:38] `visszaforduló kontrollpontok 141° törés/Rmin 12,7 m`, [ITERATION_LOG.md:4090] `a v2 kontrollpontok minden pályát közel négyzetes` | T | sugár, törés, képarány a validátorban | W05, U03 | J1 |
| RE-038 | Rossz méretű vagy láthatatlan modell | a rejtett háló is beleszámított a befoglaló dobozba; kvantált, összefűzött attribútumok | [ITERATION_LOG.md:493] `(Box3 rejtett mesh-t is számol)`, [ITERATION_LOG.md:2863] `meshopt+quantized GLB` | T | összevonás és méretmérés a kvantálás előtt, csak látható hálóra | W04 | J1 |
| RE-039 | A látótér-vágás nem vág | 400–944 m sugarú példányfürtök | [ITERATION_LOG.md:3172] `chunk-sugarak 400–944 m voltak` | T | fürtméret-szabály (W16 4.7) | W15, W16 | J1 |
| RE-040 | Kiégett éjszakai kép | az éjszakai expozíció volt a legmagasabb minden napszak közül | [ITERATION_LOG.md:2323] `a legmagasabb minden napszak közül` | T | expozíció-kalibráció napszakonként | W11, W15, U04 | J1 |
| RE-041 | Éjszakai képen nappali fény a mérésben | a képernyőkép az átúsztatás elején készült | [ITERATION_LOG.md:1920] `screenshot-kapu eddig a 2,4 s-os preset-blend elején készült` | T | arany-kép csak beállt állapotban | W03, W11 | J1 |
| RE-042 | Fekete kép élsimítással, illetve takarással | a kód megjegyzései szerint többmintás puffer és bloom együtt, illetve közös mélységtextúra olvasása írás közben | [index.html:5969] `SwiftShader/ANGLE alatt elveszik -> fekete jelenet minden`, [index.html:5983] `(WebGL feedback loop) -> fekete kep.` | T | W12 gráf-validáció; lehet, hogy itt is NaN volt az ok, ezt a W12 próbajelenete dönti el | W12 | J1 |

Kisebb, de drága csapdák ugyanebből a körből, külön azonosító nélkül:

- **Végsebesség:** a hibás ellenállás-képlet miatt a GT3 186 km/h-n megállt ([index.html:4619] `GT3 186 km/h (spec 298!)`) → a W06 M-TOP manővere fogja meg.
- **Drift:** ellenkormányzáskor a célszög előjele megfordult ([index.html:4717] `ezert ellenkormanyzaskor a cel`) → W07 ellenkormány-segéd.
- **Lombozat:** a tömör alfa-csempe a távoli mip-szinteken még tömörebb lett ([index.html:7293] `tovább tömörödik (0.85 -> 0.94)`) → W15–W16 növényzet.

## 6. Eszközök, QA-szkriptek, a legacy mint mérce

| Azonosító | Elem | Hol van | Mi benne az érték | Mód | Feltétel, karantén | Sprint | Jog |
|---|---|---|---|---|---|---|---|
| RE-043 | Asset-ellenőrző | [scripts/verify_assets.py:12] `ellenőrzi a kerék-pivot központosságát` | kész ellenőrzőlista: fejléc, háromszögszám, UV, csomópontok, forgáspont, PBR-csatornák | U | hibás mintával bizonyítandó; a mellékelt jelentés csak hiányt talált (a 18 elvárt asset egyike sincs meg: [asset_audit_report.json:208] `"totalErrors": 28`), valódi hálón futott jelentés nincs a repóban | W04 | J1 |
| RE-044 | QA-mérőszkript | [scripts/qa-reference7.mjs:9] `drawCalls / triangles / heap / fps / console error+warning / failed request.` | mit érdemes mérni; összeomláskor is megmaradó jelentés | T | csak valódi GPU-n; a szoftveres, 640×360-as mérés nem kapu | W01, W19 | J1 |
| RE-045 | Hibakereső kampók | [index.html:44666] `window.__apex={renderer:renderer,scene:scene,camera:camera` | a régi játék módosítás nélkül mérhető | T | csak a legacyn olvasva; az új kódban tilos | W01 | J1 |
| RE-046 | A futó régi játék | `legacy-baseline-901104b` címke (W01 4.13); `/legacy/` (W20 4.12) | bizonyítja, hogy az új jobb; visszaállási cél az első kiadásnál | T | a jogi ellentmondás eldöntendő (13. fejezet) | W01, W20 | J5 |
| RE-047 | Iterációs napló és változásnapló | [ITERATION_LOG.md:4487] `NEM cinematic kész. László telefonos elfogadása hátravan.` | őszinte, mért hibatörténet; az 5. fejezet forrása | T | hibakeresés előtt kötelező keresés benne | minden sprint | J2 |
| RE-048 | Android-héj életciklusa | [android/AndroidManifest.xml:35] `android:screenOrientation="sensorLandscape"`, [android/src/hu/vale/apexmotorsport/MainActivity.java:182] `protected void onPause() {` | teljes képernyő, fekvő mód, ébren tartás, szünet háttérben, látható hibaképernyő | T | fájl-eredetű betöltés tilos | W19 | J1 |

## 7. UE5-váz

| Azonosító | Elem | Hol van | Mi benne az érték | Mód | Feltétel, karantén | Sprint | Jog |
|---|---|---|---|---|---|---|---|
| RE-049 | C++ osztályszerkezet (3513 sor) | [ue5/Source/ApexMotorsport/ApexVehiclePawn.h:42] `float TomegKg = 1200.0f;` | jó felosztás: jármű, spline, kapu, játékmód, AI, HUD-adat | U | soha nem fordult; angol azonosítók | U01 | J1 |
| RE-050 | Windows-telepítési útmutató és hibatáblák | [ue5/Docs/WINDOWS_BUILD_UTMUTATO.md:293] `Jelenség`, [ue5/Docs/BLUEPRINT_TERV.md:892] `Pozíció naiv spline-távolságból` | lépésenkénti telepítés; a két hibatábla 34 sora okkal és javítással, részben átfedve | A és T | a tulaj gépén végigjárva; a Blueprint-terv és mindkét hibatábla részben egy videós tananyagra épül, ezért a szövegük nem, csak a tudás vihető | U01, U03 | J2 |
| RE-051 | Pályaadat-ellenőrző gondolata | [ue5/Tracks/validate_tracks.py:9] `a korábbi két kapu matematikailag ütközött` | gépi kapu az adatra; tanulság: a kapuk egymásnak se mondjanak ellent | U | a hosszkapu körkörös volt, nem vihető | U01, U03 | J1 |
| RE-052 | Osztálypresetek | [ue5/Tracks/chaos_vehicles_preset.json:109] `"mass_kg": 1300,` | tömeg, áttétel, féknyomaték osztályonként | A, kiinduló | a közös sémán és a kalibrációs méréseken át | U02 | J1 |
| RE-053 | Ívhossz-tábla bináris kereséssel; zárt hurok normalizálása | [ue5/Tracks/convert_tracks_to_ue5.py:164] `def _build_arc_table(self, samples_per_segment=400):`, [ue5/Source/ApexMotorsport/ApexTrackSpline.cpp:97] `FMath::Fmod(TavolsagCm, Hossz);` | helyes paraméterezés | U | kétszeri futás bitre azonos | U03 | J1 |
| RE-054 | Versenyelvek: csak a soron következő kapu számít; a rajtot a játékmód adja; állandó gáz–kormány tesztmód | [ue5/Source/ApexMotorsport/ApexRaceGameMode.cpp:487] `if (Versenyzo->KovetkezoCheckpoint != Checkpoint)`, [ue5/Source/ApexMotorsport/ApexAIController.cpp:155] `SajatAuto->SetGaz(TesztGaz);` | a szabály és a felület szétválik | U | QG-RACE-01 UE-megfelelője | U03 | J1 |
| RE-055 | Látvány-presetek | [ue5/Docs/Tracks/00_KOZOS_PRESET_NANITE_LUMEN_VSM_WP.md:94] `valós Spot/PointLight csak kulcspontokon` | mérendő jelöltek; valódi fény csak kulcsponton | T | a teljes felületű lakkréteg és a háromszögcél nem | U04 | J2 |
| RE-056 | Csak olvasható HUD-pillanatkép; kerék-névszabály; szürke-doboz lépés | [ue5/Source/ApexMotorsport/ApexHUDData.h:3] `így a megjelenítés és a játéklogika szétválik egymástól.`, [ue5/AssetPipeline/convert_glb_to_fbx.py:38] `WHEEL_NAMES =`, [ue5/Tracks/PALYAEPITES.md:508] `**Szürke pálya** (greybox)` | bevált munkasorrend és adatút | U és T | mező csak élő modell mögött | U05 | J1 |
| RE-057 | Négy spline-fájl és kísérőik | [ue5/Tracks/convert_tracks_to_ue5.py:48] `TARGET_IDS = ["qiddiya", "singapore", "miami", "suzuka"]` | — | N | az U03 döntési táblája: törlés jóváhagyással, addig karantén | U03 | J5 |

## 8. Assetek és licencek

**A repóban egyetlen 3D-modell sincs.** Az alábbi jegyzék a W04 4.12 karantén-listájának forrása.

| Azonosító | Elem | Hol van | Mi benne az érték | Mód | Feltétel, karantén | Sprint | Jog |
|---|---|---|---|---|---|---|---|
| RE-058 | 78 letöltött autómodell | [godot/README.md:4] `78 GLB autó`; jegyzék: `godot/data/cars.json`, `ASSETS_LICENSES.md`, `ue5/AssetPipeline/cars_manifest.json` | csak a szerző- és forrásjegyzék; irányadó az `ASSETS_LICENSES.md` | N | **teljes karantén**, készletenként a 8.1. táblában; a CC BY a fájlra szól, a valódi márkára nem | W04, W14 | J5 |
| RE-059 | Öt beágyazott menükép (603 KB) | [index.html:3393] `const IMG={menu:"data:image/jpeg;base64,` | elrendezési és hangulati minta a menühöz | N; az elrendezés T | a `garage` és a `pit` képen valódi autó-, gumi- és pályanév olvasható; az eredetük nincs rögzítve | W17 | J5 |
| RE-060 | three.js r160, betöltők, meshopt-dekóder | [lib/LICENSE:3] `three.js authors` | bevált könyvtárak | a fájl N, a függőség marad | `npm`-ről, rögzített verzióval; a dekóder külön szerző MIT-licence ([lib/addons/libs/meshopt_decoder.module.js:2] `by Arseny Kapoulkine`), a `lib/LICENSE` nem fedi — mindkettő a stáblistába | W01, W03 | J3 |
| RE-061 | Szintetikus teszt-GT3 (kb. 700 háromszög) | [ASSETS_LICENSES.md:18] `saját generálás (scripts)` | jogtiszta próbaautó lehetne | A, ha előkerül | sem a fájl, sem a generátor nincs a repóban; különben a W04 4.13 új mintaautója | W04 | J1 |
| RE-062 | Nyilvános pálya-középvonal adatbázis | [ASSETS_LICENSES.md:162] `- Licenc: GNU LGPL v3`, [ITERATION_LOG.md:4111] `alapján 14 F1 pálya valós középvonalból` | mért középvonal és szélesség 14 pályához | N | valódi pályák; LGPL- és ODbL-kötelezettség | — | J4, J5 |
| RE-063 | Garázs-karakter és reklámtorony modellje | [ITERATION_LOG.md:4457] `Veronica: Meshy rigelt GLB 80k tri/1,12MB` | esetleg menü-díszlet | N, amíg nincs igazolás | nincs a repóban, licence nincs rögzítve | — | J5 |
| RE-064 | Alkalmazás-ikonok | [godot/icon.svg:1] `<rect width="128" height="128" rx="18" fill="#0a0e14"/>`, [android/tools/make_icons.py:2] `app-ikonok generálása Vale referencia-képéből.` | az SVG egyszerű, saját rajz | SVG: A; Android-ikon: N | az Android-ikon egy autófotóból készül, forrása nincs rögzítve | W19 | J1, J5 |

### 8.1. A karanténba kerülő járműkészletek (forrás: `ASSETS_LICENSES.md`)

| Készlet | Darab | CC BY | CC BY-NC-SA | Ismeretlen |
|---|---|---|---|---|
| Forma-autók, saját gyűjtemény | 10 | – | – | 10 |
| GT3 (alap és kiegészítés) | 20 | 17 | 3 | – |
| Hypercar | 12 | 12 | – | – |
| NASCAR | 6 | 5 | 1 | – |
| Forma-autók, Sketchfab | 8 | 7 | 1 | – |
| Utcai és Gran Turismo | 22 | 22 | – | – |
| **Összesen** | **78** | **63** | **5** | **10** |

Szintén karantén: RE-001, RE-057, RE-059, RE-062, RE-063 és az Android-ikon (RE-064).

## 9. Ami nem vihető át, és miért

| Azonosító | Elem | Hol van | Miért nem | Mód | Mi lép a helyére | Sprint | Jog |
|---|---|---|---|---|---|---|---|
| RE-065 | Az egyfájlos játékkód | `index.html`, 44 917 sor | közös névtér, globális állapot; egy részlet kiemelése az egészet húzná magával (DEF-032) | N | modulok függőségi szabállyal | W01, W02 | J2 |
| RE-066 | 97 kill-switch, 171 iterációs réteg | [index.html:31346] `const ENV_MERGE_ENABLED=` | a régi és az új ág együtt él, a kombinációk nem tesztelhetők (DEF-033) | N | legfeljebb 10 jelző gazdával és lejárattal | W02 | J1 |
| RE-067 | Futásidejű összevonás, atlasz, háromszög-négyszerezés | [index.html:35322] `function mergeCarMeshes(`, [index.html:35797] `a sík felezés önmagában NEM ad új részletet` | főszálat foglal, elrejti a hibás assetet, részletet nem ad (DEF-006, DEF-007, DEF-025) | N | offline pipeline | W04, W16 | J1 |
| RE-068 | Kódból épített pályakörnyezet | [index.html:19028] `function buildNeonCityPolished(def,night){` | doboz-geometria, rajzolt textúra, valódi épületek másai (DEF-007, DEF-023, DEF-039) | N | moduláris készlet Blenderből | W15, W16 | J2 |
| RE-069 | Kinematikus járműmodell és kormánylevágás | [index.html:39544] `p.heading+=yawRate*dt;` | nincs mögötte erő, ezért nem hangolható valódi viselkedésre (DEF-011, DEF-013) | N | merev test és gumimodell | W06, W07 | J1 |
| RE-070 | AI gumiszalag és külön tapadás | [index.html:39836] `vTop *= 1 + clamp((-rel - 120) / 1400, -0.012, 0.018);` | rejtett előny; más fizika, mint a játékosé (DEF-018) | N | közös járműmodell | W09 | J1 |
| RE-071 | Renderlánc és minőségi létrák | [index.html:5284] `const _DEGRADE_PR=[1,.85,.72,.6,.5]` | a hibás funkciókat kikapcsolta; önmagát rontó szabályozó (DEF-022, DEF-031) | N | W03 és W12 lánca, egyetlen szabályozó | W03, W12 | J1 |
| RE-072 | Formázott karosszériák, szintetizált motorhang | [index.html:33241] `Autóépítés (formázott loft-karosszéria)`, [index.html:38912] `const types = ["sine", "sawtooth"` | a célminőség így nem érhető el (DEF-024, DEF-041) | N | hős-autók; minta-alapú hang | W14, W18 | J1 |
| RE-073 | Godot-változat | [godot/README.md:3] `Cinematikus autószimulátor` | befagyasztott mellékág; pályafájlja bájtra azonos a `tracks/tracks.json`-nal (DEF-044) | N | — | — | J2 |

## 10. A 31 legacy pálya sorsa

A tábla szó szerint a `web/W16` 4.10 pontjából való; módosítani csak ott szabad.

| Legacy pályák | Sors | Mi él tovább |
|---|---|---|
| `monaco`, `las-vegas`, `singapore`, `baku`, `jeddah`, `neon-city` | kivezetve | az **éjszakai utcai pálya** típusa → `harbor-night` (W15) |
| `abu-dhabi`, `miami`, `melbourne`, `barcelona`, `zandvoort` | kivezetve | a **tengerparti, aranyórás** típus → `coast-golden` |
| `suzuka` | kivezetve | a **nyolcas alak felüljáróval** mint típus → `figure-eight` (saját nyomvonallal) |
| `qiddiya`, `bahrain`, `qatar`, `desert-highway` | kivezetve | a **sivatagi éjszakai látványpálya** típusa → `desert-night` |
| `daytona` | kivezetve | az **ovál** típusa → `apex-oval` (kontrollpálya) |
| `spa`, `silverstone`, `monza`, `hungaroring`, `interlagos`, `cota`, `red-bull-ring`, `shanghai`, `imola`, `montreal`, `mexico-city`, `le-mans`, `nurburgring-gt`, `apex-alpen` | kivezetve | a **klasszikus állandó pálya** típusa — későbbi fiktív pálya jelöltje (hátralék), ebben a sprintben nincs utódja |

Következmény a W05 importjára: a karanténon átjutott vonal **tesztadat** marad. A W16 4.10 szerint vezérlőpont a játékba nem kerül.

## 11. Újrahasznosítás a sprintek között

Itt nem a legacyból veszünk át, hanem az új munkát használjuk többször, illetve folytatjuk.

| Azonosító | Elem | Hol van | Mi benne az érték | Mód | Feltétel | Sprint | Jog |
|---|---|---|---|---|---|---|---|
| RE-074 | Közös pályaséma, járműcélsávok, bemeneti profilok, versenyszabályok | W05 4.1, W06, W07, W09 | egy adat két platformra | A | séma-verzió egyezik | U02, U03 | J1 |
| RE-075 | Látvány-mércék: anyagtartomány és texel-sűrűség, felbontás-szabályozás, vízállapot, részecske-keret és láthatósági próba, mérőkamerák, fekete-kép detektor, képkockaidő-definíció | W11, W12 4.9, W13, W15 (a pályakártyával), W03, W19 | a két sáv képe összevethető | A és T | UE-ben újramérve | U04 | J1 |
| RE-076 | Tartalmi mércék: csomópont-szerződés és keretek, pályaidentitás és -kártya, HUD- és hangszámok, box-állapotgép; az U04 próbái és `packaged` címkéje | W14, W15–W16, W17, W18, W10, U04 | egy autó-mesterfájl és egy pályaterv két sávra | A és T | importmanifeszt | U05 | J1 |
| RE-077 | Kiadási mércék: mérési protokoll, 90 cellás mátrix, szivárgás-mátrix, regresszió-figyelő, streaming- és HLOD-küszöb, visszaállás, csomagjegyzék, naplóelemző | W19, W16, W20, U01 | azonos kiadási mérce | A és T | — | U06 | J1 |
| RE-078 | A hős-pálya készlete és eszközei | W15 | három új pálya új alapkészlet nélkül | A | pályánként ≤ 25 új modul (W16 4.1) | W16 | J1 |
| RE-079 | A kézikönyv próbái, pályakártya-módszere és futamlapja | a repón kívül; nyoma: [ITERATION_LOG.md:3167] `jelentés workspace/apex-assets/handbook/REPORT.md` | több sprint szabályforrása | T | a dokumentum a repóba kerüljön (13. fejezet) | W07, W15, U06 | tisztázandó |
| RE-080 | A megkezdett új kódbázis: a W01–W11 első változata | `game/` a `main` ágon (`699b8be`); ezen az ágon nincs meg, ezért nincs hozzá gépi hivatkozás | futtatható alap: sémák, kontrollpályák, járműfizika, bemenet, kamera, versenybíró, AI | továbbépítés | egyik sprint sem lezárt: a saját bizonyítékfájljai szerint 24 PASS, 20 HOLD, 12 NOT RUN, 3 FAIL. Átvétel előtt tételes összevetés a sprintfájllal (W01 2.2) | W01–W11 | J1; a pályajelöltek J5 |

### 11.1. Egyezés a sprintfejlécek „Átvett elemek" soraival

| Sprint | RE-tétel | Sprint | RE-tétel |
|---|---|---|---|
| W01 | RE-044, RE-045 | W14 | RE-010, RE-026 |
| W02 | nincs ilyen sora; javasolt: RE-025, RE-030, RE-031 | W15 | RE-019, RE-002, RE-011, RE-079 |
| W03 | nincs ilyen sora; javasolt: RE-028, RE-041 | W16 | RE-078, RE-003, 10. fejezet |
| W04 | RE-010, RE-043 | W17 | RE-009, RE-023 |
| W05 | RE-001, RE-002 | W18 | RE-022 |
| W06 | RE-004 | W19 | RE-048 |
| W07 | RE-006, RE-079 | W20 | RE-024, RE-009 |
| W08 | RE-013 | U01 | RE-049, RE-050, RE-051 |
| W09 | RE-016, RE-023 | U02 | RE-052, RE-012, RE-074 |
| W10 | RE-005, RE-027 | U03 | RE-053, RE-054, RE-074 |
| W11 | RE-007 | U04 | RE-055, RE-075 |
| W12 | RE-014 | U05 | RE-056, RE-076 |
| W13 | RE-021 | U06 | RE-077, RE-079 |

## 12. Mit takarítunk meg vele

Pénz- vagy tokenösszeget nem adunk meg, mert a ráfordításról nincs adat a repóban.

| Szempont | Megtakarítás |
|---|---|
| Hibakeresés | A legnagyobb tétel. Az 5. fejezet tizenöt okát nem kell újra megtalálni; a fekete téglalapnál a téves lezárás után teljes új vizsgálat kellett. |
| Tervezés | A pályatípusok, az osztálykarakterek és a kiosztás eldöntött kérdések; a hangolás kitöltött táblából indul. |
| Pályaminőség | A validátor szabályai mért hibákból erednek: [ITERATION_LOG.md:4473] `15 319 asset, 885 zóna-sértés,` |
| Két platform | Egy séma, egy autó-mesterfájl és egy kapurendszer szolgálja ki a webet és az UE5-öt (RE-074–RE-077). |
| Megkezdett új kód | A W01–W11 nem nulláról indul: a `main` ágon van első változat, de a sprintkapukat még teljesíteni kell (RE-080). |
| Szöveg | A magyar feliratkészlet nagy része kész, tisztítás után kulcsokba rendezhető. |
| Amit **nem** takarítunk meg | Autómodellek, pályák, környezet, hangminták: ezek költsége teljes egészében új. |

## 13. Nyitott kérdések és ellentmondások

| # | Kérdés | Hatása | Ki dönt, mikor |
|---|---|---|---|
| 1 | A W05 a `tracks/tracks.json` „31 pályáját" importálja, 814 ponttal. A fájlban 27 pálya és 381 pont van; a 814 pont (760 + 54, az utóbbi: [index.html:6926] `"apex-alpen":[{"x":0.05`) és a négy hiányzó pálya csak az `index.html`-ben él. | a W05-G2 kapu a megadott bemenettel nem teljesíthető; a `main` ágon lefutott import is ezt jelzi (27 pálya: 19 PASS, 8 FAIL; a kapu HOLD) | a W05 gazdája, a W05 zárása előtt: a bemenet bővítése vagy a kapu 27-re javítása |
| 2 | A W05 jelöltet készít a legacy vonalakból, a W16 4.10 szerint viszont ezek nem kerülnek át. | a `main` ágon már 19 jelölt áll a `game/data/tracks/_candidates/` alatt, valódi pályák vonalával: jogi kockázat | ez a leltár a W16-ot követi: az import csak a validátor próbája, a jelölt a kiadott csomagba nem kerülhet |
| 3 | A W16 4.10 közös indoka (valódi pálya, 0,45-ös lépték) a három kitalált pályára csak a lépték miatt áll. | a `neon-city`, `desert-highway` és `apex-alpen` vonalánál idegen forrásra utaló jelet nem találtunk, ezért átskálázva menthető lehetne; a hangulatuk viszont idegen mintát követ (RE-003) | tulaj; alapértelmezés a kivezetés |
| 4 | A W20 a régi játékot a kiadott csomag `/legacy/` útvonalára teszi, miközben a QG-LEGAL-01 valódi márkát nem enged a kiadott tartalomban. A régi játékban valódi pálya- és autónevek, márkás képek és LGPL/ODbL eredetű vonalak vannak. | a kiadás két kapuja egymásnak feszül | tulaj, a W20 előtt: jelszavas vagy belső elérés, illetve elhagyás |
| 5 | A fekete téglalap legacy-javítása a `main` ágban van (`699b8be`, audit 4.1), ezért ott az `index.html` egy sorban eltér a `901104b` állapottól. | a W01-G3 (0 változás) és a W20-G9 (azonos hash) ebben a formában nem teljesíthető | tulaj, a W01 zárása előtt: az alapvonal a javított állapotra kerül, vagy a két kapu ezt az egy sort rögzített kivételként kezeli |
| 6 | Az `ASSETS_LICENSES.md` első táblája több modellt CC BY-NC-SA-nak ír, a későbbi táblák ugyanazt a típust CC BY-nak. A `godot/data/cars.json` hét fájlhoz egy másik modell szerzőjét írja (pl. [godot/data/cars.json:9] `"file": "acura-arx06.glb"`). | a karantén oka modellenként más, a szerzőmegjelölés részben téves | döntést nem módosít, a modellek karanténban maradnak; a stáblista forrása az `ASSETS_LICENSES.md` |
| 7 | A kézikönyv több sprint hivatkozott forrása, de nincs a repóban. | a hivatkozás nem ellenőrizhető | tulaj: a dokumentum feltöltése |
| 8 | A W02 és a W03 fejlécéből hiányzik az „Átvett elemek" sor. | az egyezés náluk csak javaslat | a sprintfájlok gazdája |
