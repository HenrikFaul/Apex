# W03 — Renderer-alap: render-ADR, kontextusvesztés, felbontás-kezelés, fekete-kép detektor

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | Web |
| Előfeltétel | W01, W02 kilépési kapui |
| Érintett könyvtárak | `game/src/render/**`, `game/src/debug/**`, `game/src/game/**` (bekötés), `game/tests/unit/**`, `game/tests/e2e/**`, `game/tests/visual/**`, `game/tests/perf/**`, `game/docs/adr/` |
| Tiltott területek | a legacy; `game/src/sim/**` és `game/src/core/**` viselkedése (csak használhatók, nem módosíthatók ebben a sprintben) |
| Kapcsolódó hibák | DEF-004, DEF-005, DEF-008, DEF-026, DEF-028, DEF-029, DEF-046 |
| Kapcsolódó kapuk | QG-STAB-01, QG-STAB-02 (infrastruktúra), QG-STAB-04, QG-PERF-01 (üres és kalibrációs jelenet); sprintkapuk: W03-G1…G6 |
| Közös szabályok | `plans/KOZOS_ALAP.md`, `plans/SPRINT_TERKEP.md` W03 szakasza |

## 1. Cél és eredmény

**Cél:** stabil, mérhető megjelenítő alap. A későbbi látvány-sprintek (W11–W16) csak akkor építhetnek rá, ha a renderlánc állapota fegyelmezett, a hibái azonnal látszanak, és minden döntése mérésen alapul — nem egy szoftveres megjelenítő furcsaságain.

**Mérhető eredmények:**

1. A megjelenítési út (WebGPU-alapú vagy WebGL2) **mérésekkel alátámasztott ADR-ben** eldől.
2. Az alkalmazás egyetlen megjelenítő kontextust használ; a kontextus elvesztése után húsz egymást követő alkalommal teljesen helyreáll.
3. Bármely átméretezés és képpontarány-váltás után minden célpuffer mérete egyezik az elvárttal.
4. A fekete-kép detektor bizonyítottan megfogja a képbe szándékosan betett fekete területet, és zöld a hibátlan jeleneten.
5. A rajt előtti előmelegítés után az első 60 képkocka egyike sem hosszabb 33 ms-nál D-REF gépen.
6. A mérő-overlay és a `stats.json` minden későbbi kapu adatforrása.

**Nem cél:** fény- és anyagminőség (W11), utófeldolgozás (W12), pálya vagy autó megjelenítése. A sprint jelenete a kalibrációs jelenet és a W02 próbarendszere.

## 2. Kiinduló állapot

A legacy megjelenítő rétegének története pontosan megmutatja, mit kell elkerülni:

- **Fekete jelenet a többmintás célpuffer és a bloom együttesétől** — a válasz a funkció letiltása lett, egy szoftveres megjelenítőn tapasztalt viselkedés alapján: [index.html:5969] `SwiftShader/ANGLE alatt elveszik -> fekete jelenet minden`, majd [index.html:6031] `msaa=0; /* composer MSAA tiltva: bloom+MSAA fekete jelenet (diag10), lasd setupComposer */` (DEF-005, DEF-026).
- **Fekete kép a környezeti takarástól** — a mélységtextúra visszacsatolási hurokba került: [index.html:5986] `if(ssaoWanted){composer.writeBuffer.depthTexture=new THREE.DepthTexture(innerWidth,innerHeight);`; a funkció azóta csak URL-kapcsolóval él: [index.html:5976] `const ssaoWanted=!IS_MOBILE&&new URLSearchParams(location.search).get("ssao")==="1";`.
- **Tünetkezelés a törlési színnel:** [index.html:5106] `renderer.setClearColor(0x101722,1); /* fekete jelenet ellen: sosem tiszta fekete clear */`.
- **Hiányos kontextusvesztés-kezelés, elnyelt hibákkal:** [index.html:5108] `try{applyQuality();}catch(e){}try{scheduleAnimate();}catch(e){}` (DEF-004).
- **Globális, bárhonnan írt render-állapot:** [index.html:5280] `let composer=null,bloomPass=null,fxaaPass=null,speedPass=null,ssaoPass=null,guardSpeedOff=false,guardSsaoOff=false;`.
- **Könyvtári shader futásidejű szövegcseréje:** [index.html:5994] `_lh.fragmentShader=_lh.fragmentShader.replace("float v = dot( texel.xyz, luma );"`.
- **A teljes jelenet bejárása beállításváltáskor:** [index.html:6070] `scene.traverse(o=>{ /* APEX-P0PERF: aniso-traverse csak q/env/race váltáskor */` (DEF-029).
- **Két megjelenítő kontextus:** a játéké ([index.html:5105] `const renderer=new THREE.WebGLRenderer({antialias:!IS_MOBILE,powerPreference:`) mellett a garázs sajátot nyit ([index.html:3936] `var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: !isMobile`) (DEF-028).
- **Nincs előmelegítés:** a shaderek a visszaszámlálás alatt fordulnak; a kód megjegyzése 1–3 másodperces képkockákat rögzít: [index.html:44572] `/* APEX-P0DESK: faliora, nem clampelt dt — lassu frame (1-3 s) eseten` (DEF-008).

Az új vázban (`main`, `1337a69`) a `game/src/render/` még üres; a three.js rögzített verziója a `game/package.json`-ban szerepel. Ez a sprint építi fel a réteget.

## 3. Hatókör

**Benne van:** render-ADR mérőjelenettel; renderer-burok és képesség-jelentés; kontextusvesztés-kezelés; átméretezés, képpontarány és pixel-költségvetés; képkocka-gráf váz célpuffer-készlettel és állapot-őrrel; a szimulációs pillanatkép megjelenítése interpolációval; előmelegítés és a `RENDER_READY` jelzés; mérő-overlay és `stats.json`; fekete-kép detektor és körbejáró harness; NaN-őr; kalibrációs jelenet; arany-kép infrastruktúra.

**Nincs benne:** árnyék, környezeti megvilágítás valódi HDRI-vel, PBR mesteranyagok (W11); élsimítás, takarás, tükröződés, bloom (W12); asset-betöltés (W04 — a kalibrációs jelenet kódból épített alapformákból áll, ez az egyetlen megengedett kivétel a „nincs futásidejű geometria" szabály alól, és nem kerül a játékba).

## 4. Műszaki specifikáció

### 4.1. Render-ADR (ADR-001)

Két jelölt:

- **A út:** WebGPU-alapú renderer node-anyagokkal; WebGPU hiányában ugyanennek a renderernek a WebGL2 háttere.
- **B út:** klasszikus WebGL2 renderer, bevált utófeldolgozó lánccal.

Mérőjelenet (`tests/perf/scenes/render-adr`): 1,5 millió háromszög 300 rajzolási hívásban, 10 000 példányosított elem, egy irányfény háromkaszkádos árnyékkal, képalapú megvilágítás, HDR célpuffer, bloom, tónusleképezés; rögzített kamerapálya 600 képkockán.

Elfogadási lista — minden tétel mindkét úton mérve D-REF, D-MIN és M-REF gépen:

| # | Követelmény | Típus |
|---|---|---|
| 1 | HDR (fél-lebegőpontos) célpuffer és helyes tónusleképezés | kötelező |
| 2 | Élsimítás célpufferen (többmintás feloldás vagy időbeli) fekete kép nélkül, bloommal együtt | kötelező |
| 3 | Kaszkádolt árnyék stabilan (nincs úszás kameramozgásnál) | kötelező |
| 4 | Képalapú megvilágítás előszűrt környezettérképből | kötelező |
| 5 | Példányosítás ≥ 10 000 elemmel | kötelező |
| 6 | KTX2 textúra és meshopt-tömörített geometria betöltése | kötelező |
| 7 | Aszinkron shader-/pipeline-fordítás az első képkocka előtt | kötelező |
| 8 | Kontextus-/eszközvesztés utáni teljes helyreállás | kötelező |
| 9 | GPU-időmérés pass-onként | kívánatos |
| 10 | Képernyőtéri tükröződés és takarás megvalósíthatósága a W12 számára | kívánatos |
| 11 | Képkockaidő a mérőjeleneten: D-REF p95 ≤ 16,7 ms, M-REF p95 ≤ 33,3 ms | kötelező |
| 12 | 30 perces futás memória-növekmény nélkül (≤ 5 MB heap, állandó GPU-erőforrásszám) | kötelező |
| 13 | Böngészőfedés: Chrome, Edge, Firefox, Safari asztali (két legfrissebb főverzió), Chrome Androidon, Safari iOS-en | rögzítendő |

**Döntési szabály:** az A út a választott, ha minden kötelező tétel teljesül D-REF és M-REF gépen, a p95 képkockaidő legfeljebb 10%-kal rosszabb a B útnál, és nincs megkerülhetetlen hibája. Különben a B út, és a W12 elején újraértékelés. A döntés a `game/docs/adr/0001-render-path.md` fájlba kerül a mérési táblával. A többi sprint **képességet** ír elő, nem API-nevet, ezért a döntés nem érinti a tervet.

A szoftveres megjelenítőn (CI) mért adat az ADR-ben **nem használható**; ott csak az derül ki, elindul-e a jelenet.

### 4.2. Renderer-burok és képesség-jelentés

- Egyetlen vászon és egyetlen megjelenítő kontextus az alkalmazás teljes életében (menü, garázs, verseny). Második kontextus létrehozása programhiba; teszt figyeli a létrehozások számát.
- Inicializálás aszinkron; eredménye `RenderCaps`: háttér típusa, legnagyobb textúraméret, többmintás mintaszám, lebegőpontos célpuffer támogatása, tömörített textúraformátumok, időmérő elérhetősége, legnagyobb anizotrópia, becsült GPU-osztály.
- A vászon átlátszatlan; a rajzpuffer megőrzése kikapcsolva; a színkezelés lineáris munkatérrel és sRGB kimenettel.
- A burok nem tesz közzé módosítható globális állapotot; a beállítások a konfigurációból (W02) jönnek, változásuk egy jól definiált `applyGraphicsProfile` hívás.
- **Minden képkocka a teljes vásznat lefedi** (legalább az ég vagy a háttér): a törlési szín soha nem látszhat. Ezt a fekete-kép detektor külön jelzőszínnel ellenőrzi: fejlesztői buildben a törlési szín élénk magenta, és a detektor a magenta pixelek arányát is méri (küszöb: 0).

### 4.3. Kontextus- és eszközvesztés

- Vesztéskor: az állapotgép `RENDER_SUSPENDED` eseményt kap (a szimuláció szünetel), a felhasználó tájékoztató üzenetet lát.
- Helyreállításkor: minden GPU-erőforrás újraépül a CPU-oldali leírókból (az asset-fogantyúk megőrzik a forrást vagy újratöltik a gyorsítótárból), újrafut az előmelegítés, majd `RENDER_RESUMED`.
- Hibaág: ha a helyreállítás 10 másodpercen belül nem sikerül, hibaállapot érthető üzenettel és újratöltés gombbal.
- A kezelő ágaiban nincs elnyelt hiba; minden lépés naplózott.

### 4.4. Átméretezés, képpontarány, pixel-költségvetés

- A megjelenítési felbontás = a vászon CSS-mérete × eszköz-képpontarány × render-skála (a dinamikus felbontás kampója, W12), a profil pixel-költségvetésével korlátozva: D-REF magas profil 2,07 megapixel (1920×1080), ultra profil legfeljebb 3,7 megapixel, D-MIN 0,92 megapixel (1280×720), M-REF legfeljebb 1,0 megapixel.
- A vászon méretének és a képpontaránynak a változását megfigyelő figyeli; a változás a következő képkocka elején érvényesül.
- **Egy helyen** történik minden célpuffer átméretezése (a képkocka-gráf készlete). Invariáns: átméretezés után a gráf minden célpufferének mérete megegyezik a leírója szerint várt értékkel — fejlesztői buildben minden képkocka elején ellenőrizve.
- Folyamatos húzás közben a kép legfeljebb két képkockáig lehet nyújtott; fekete sáv vagy részleges kép nem megengedett.

### 4.5. Képkocka-gráf váz

- A megjelenítés pass-ok rendezett listája; minden pass deklarálja a bemeneteit, kimeneteit és a kimenet leíróját (formátum, méretarány, mintaszám).
- Átmeneti célpufferek készletből jönnek, leíró szerint; a képkocka végén visszakerülnek. Tartós célpuffer csak névvel és gazdával létezhet.
- **Állapot-fegyelem:** egy pass a célpuffert, a nézetablakot és a vágóablakot kizárólag egy állapot-őrön át állíthatja, amely kilépéskor visszaállítja az előzőt. A képkocka végén a verem üres kell legyen; ha nem, fejlesztői buildben kivétel. (A legacy fekete-kép hibáinak egy része éppen a vissza nem állított állapotból eredt.)
- A pass-ok engedélyezése a grafikai profil adata; nincs futás közben átírt jelzőváltozó.
- Könyvtári shader szövegének futásidejű módosítása tilos; egyedi árnyalás saját anyagként készül.
- Ebben a sprintben három pass létezik: jelenet (HDR célpufferbe), tónusleképezés és kimenet, fejlesztői overlay.

### 4.6. A szimuláció megjelenítése

- A `RenderWorld` a W02 két pillanatképét és az interpolációs tényezőt kapja; az entitás–objektum megfeleltetés táblázatos, előre lefoglalt.
- Képkockánként nincs jelenetgráf-bejárás és név szerinti keresés; a frissítendő objektumok listája előre ismert.
- A megjelenítő a pillanatképet csak olvassa. A `render` réteg a `sim`-ből kizárólag típusokat importál.

### 4.7. Előmelegítés és `RENDER_READY`

- A `Loading` állapot végén, a `GRID_READY` előtt: a jelenet minden anyagának shadere/pipeline-ja aszinkron lefordul, a geometriák és textúrák feltöltődnek, két képkocka rejtve kirajzolódik.
- A burok ezután `RENDER_READY` eseményt ad a mért előmelegítési idővel; az állapotgép őrfeltétele a `Countdown`-ba lépéshez.
- Ezzel a visszaszámlálás alatt nem történik fordítás. A W09 versenybírója a visszaszámlálót csak ezután indítja.

### 4.8. Mérő-overlay és `stats.json`

Mért értékek: CPU-idő bontva (szimuláció, megjelenítés-előkészítés, UI), GPU-idő (ahol az időmérő elérhető; egyébként „n/a" — becslés tilos), rajzolási hívások, háromszögek, geometriák, textúrák, shader-programok/pipeline-ok száma, célpufferek becsült memóriája, JS heap (ahol elérhető), időadósság, képkockaidő p50/p95/p99 az utolsó 600 képkockán.

- Az overlay fejlesztői buildben billentyűvel kapcsolható; a mérés maga legfeljebb 0,1 ms képkockánként.
- `debug.dumpStats()` a teljes állapotot `stats.json` formában adja; a teljesítmény-harness ezt menti a bizonyítékok közé.
- Az overlay DOM-írása legfeljebb 4 Hz.

### 4.9. Fekete-kép detektor és körbejáró harness

- **Mintavétel:** igény szerint (nem minden képkockán) a kész kép 160×90-es kicsinyítése visszaolvasva.
- **Mérőszámok:** a közel fekete pixelek aránya (megjelenítési térben mért fénysűrűség < 0,02) a középső 60%-os képmezőben; a legnagyobb összefüggő, tengelypárhuzamos fekete téglalap területaránya; az átlagos fénysűrűség; a jelző-magenta pixelek aránya.
- **Küszöb (QG-STAB-02, nappali jelenet):** képkockánként ≤ 2% közel fekete pixel a középső mezőben, egyetlen mintavételezett képkocka sem > 10%; magenta 0%. Éjszakai jelenetre a küszöböt az arany fénysűrűség-hisztogramtól való eltérés adja (a W15 rögzíti).
- **Körbejáró harness:** rögzített kamerapályát játszik le N képkockán, minden k-adikon mintavételez, a legrosszabb öt képkockát képként menti, és `result.json`-t ír. Ebben a sprintben a kalibrációs jeleneten fut; a W08-tól a pályákon, minden kameramódban.
- **Önpróba:** egy teszt szándékosan a kép 30%-át lefedő fekete négyzetet tesz a jelenetbe — a detektornak buknia kell; a négyzet nélkül át kell mennie.
- **Érvénytelen mérés kizárása:** ha az adott képkockán nem történt rajzolás (például képkocka-korlát miatt), a visszaolvasott puffer üres, és hamis fekete eredményt ad. A detektor ezért ellenőrzi, hogy a mintavételezett képkocka ténylegesen kirajzolódott, és az átlátszó képpontok arányát is jelenti; nullánál nagyobb arány esetén a mérés érvénytelen, nem bukott.

### 4.10. NaN-őr

Fejlesztői és tesztbuildben a megjelenítés előtt a kamera és az objektumok transzformációi végességre ellenőrizve; nem véges érték kivétel az entitás azonosítójával. Éles buildben a képkocka kimarad, a hiba egyszer naplózódik, és az állapotgép hibajelzést kap.

**Képpont-szintű ellenőrzés (QG-STAB-04).** A legacy fekete téglalapját nem hibás mátrix, hanem hibás anyagparaméter okozta (DEF-046), ezért a transzformációk ellenőrzése önmagában kevés:

- **Paraméter-őr:** minden anyag- és shader-paraméter (skalár, vektor, szín, mátrix) feltöltés előtt végességre ellenőrzött. Fejlesztői és tesztbuildben az első nem véges vagy definiálatlan érték kivétel, az anyag és a mező nevével. Éles buildben az anyag dokumentált tartalékanyagra vált, és a hiba egyszer naplózódik.
- **Képpont-őr:** mintavételkor a HDR jelenetpuffer lebegőpontos visszaolvasással, az utófeldolgozás **előtt**; a nem véges képpontok száma, befoglaló téglalapja, és a forrásobjektum azonosítója (az objektumok egyenkénti, elkülönített kirajzolásával). Küszöb: 0.
- **Önpróba:** egy teszt néhány képpontos, szándékosan NaN-t adó felületet tesz a jelenetbe. A képpont-őrnek jeleznie kell, és meg kell neveznie az objektumot; a felület nélkül 0 az eredmény.
- **Forrás-szabály:** a shaderekben a nullával osztható osztás, a negatív alapú hatvány, a nem pozitív gyök és logaritmus, valamint a nullvektor normalizálása védett segédfüggvényen át történik; a nyers alakot a lint-szkript jelzi.

### 4.11. Kalibrációs jelenet

24 mezős színtábla ismert értékekkel; 18%-os szürke, fehér diffúz és króm gömb; ötfokozatú érdesség-létra; 1 méteres rácsos talaj; tengelyjelölt egységkocka. Semleges környezeti megvilágítás és egy kulcsfény. Ez a jelenet a W11 és W12 referenciája is: az anyag- és fényváltozások hatása itt mérhető elsőként.

### 4.12. Arany-kép infrastruktúra

- Felvétel rögzített felbontáson (1280×720, képpontarány 1), rögzített seeddel és szimulációs idővel.
- Összevetés: az eltérő pixelek aránya (csatornánként 8/255-nél nagyobb eltérés) ≤ 0,5%, és szerkezeti hasonlóság ≥ 0,98.
- Az arany-képek **profilhoz és megjelenítési háttérhez kötöttek** (GPU-nként eltérhetnek); a tulaj D-REF gépén generálódnak szkripttel, a GPU és az illesztőprogram verziójával együtt tárolva.
- A CI (szoftveres megjelenítő) arany-kép kaput nem ad ki; ott csak funkcionális állítás fut (nem fekete, nem magenta, a színtábla domináns színei a várt tartományban).
- Arany-kép frissítése csak külön PR-ban, előtte/utána képpel és indoklással.

### 4.13. Költségvetés ebben a sprintben

| Jelenet | D-REF | M-REF |
|---|---|---|
| Üres jelenet, teljes képkocka | ≤ 2 ms | ≤ 6 ms |
| Kalibrációs jelenet | ≤ 4 ms, ≤ 20 rajzolási hívás | ≤ 10 ms |
| Előmelegítés (kalibrációs jelenet) | ≤ 500 ms | ≤ 1500 ms |

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. A `render` réteg a `sim`-ből csak típust importálhat. Teljesítmény- és látványállítás szoftveres megjelenítőn mért adatból nem tehető.

**T-W03-01 — Mérőjelenet és ADR-mérés**
Cél: a 4.1 mérőjelenete mindkét úton és a mérési szkript. Lépések: (1) a jelenet felépítése kódból, a 4.1 paramétereivel; (2) mérő-harness, amely a kamerapályát lejátssza és p50/p95/p99-et ír; (3) ellenőrzőlista-sablon a 13 tételre; (4) útmutató a tulajnak a D-REF és M-REF futtatásához. Elfogadás: a harness fut; a mérési tábla a tulaj futtatása után kitöltve; ADR megírva. Amíg a tulaj nem mért, a W03-G1 HOLD, és a B út az ideiglenes alapértelmezés.

**T-W03-02 — Renderer-burok és képesség-jelentés**
Cél: 4.2. Lépések: aszinkron inicializálás, `RenderCaps`, egyetlen kontextus őre, jelző-törlési szín fejlesztői buildben, `applyGraphicsProfile`. Elfogadás: egységteszt a képesség-jelentés szerkezetére; teszt, amely második kontextus létrehozási kísérletére hibát vár.

**T-W03-03 — Kontextusvesztés és helyreállás**
Cél: 4.3. Lépések: kezelők, állapotgép-események, erőforrások újraépítése, időkorlátos hibaág. Elfogadás: böngészős teszt 20 vesztés–helyreállás ciklussal a kalibrációs jeleneten; a helyreállt kép a funkcionális állításoknak megfelel; konzolhiba nincs.

**T-W03-04 — Átméretezés, képpontarány, pixel-költségvetés**
Cél: 4.4. Lépések: megfigyelő, felbontás-számítás egy tiszta függvényben (egységtesztelve), célpuffer-invariáns, költségvetés profilonként. Elfogadás: 100 véletlen átméretezés és 10 képpontarány-váltás után az invariáns sértetlen, az erőforrásszám változatlan.

**T-W03-05 — Képkocka-gráf váz és állapot-őr**
Cél: 4.5. Lépések: pass-leíró típus, rendezés, célpuffer-készlet, állapot-őr veremmel és képkocka-végi ellenőrzéssel, a három kezdő pass. Elfogadás: egységtesztek a rendezésre és a készletre; teszt, amely egy szándékosan vissza nem állító pass-ra kivételt vár.

**T-W03-06 — A pillanatkép megjelenítése**
Cél: 4.6. Lépések: `RenderWorld`, megfeleltetési táblák, interpoláció a W02 függvényeivel, a próbarendszer pontjainak megjelenítése. Elfogadás: 30 FPS-re korlátozott megjelenítésnél a mozgás egyenletes (az egymást követő képkockák elmozdulásának szórása a küszöb alatt); allokáció nincs a képkocka útvonalán.

**T-W03-07 — Előmelegítés és `RENDER_READY`**
Cél: 4.7. Lépések: aszinkron fordítás, feltöltés, két rejtett képkocka, esemény az állapotgépnek, mért idő a statisztikában. Elfogadás: W03-G4 — az esemény utáni első 60 képkocka egyike sem > 33 ms D-REF gépen (a tulaj futtatja; addig HOLD), CI-ben funkcionális ellenőrzés: az esemény megérkezik, és előtte nincs `Countdown`.

**T-W03-08 — Mérő-overlay és `stats.json`**
Cél: 4.8. Lépések: mérők, gyűrűpufferes százalékosok, overlay 4 Hz-es frissítéssel, `dumpStats`, a harness kimenete. Elfogadás: a mérés költsége mérve ≤ 0,1 ms; a `stats.json` sémával validált.

**T-W03-09 — Fekete-kép detektor és körbejáró harness**
Cél: 4.9 és 4.10. Lépések: visszaolvasás, mérőszámok tiszta függvényekben (szintetikus képeken egységtesztelve: teljesen fekete, 50%-os fekete téglalap, L-alak, zaj, magenta folt), harness, önpróba a fekete négyzettel, paraméter-őr és képpont-őr a saját önpróbájával. Elfogadás: mindkét önpróba a várt módon bukik és megy át; `npm run gate -- QG-STAB-02 --scenario SC-CALIB-FLY` érvényes eredményt ír.

**T-W03-10 — Kalibrációs jelenet és arany-kép infrastruktúra**
Cél: 4.11 és 4.12. Lépések: jelenet, felvételi szkript, összehasonlító (eltérő pixelarány és szerkezeti hasonlóság), profilhoz kötött tárolás, generáló útmutató a tulajnak. Elfogadás: az összehasonlító egységtesztjei (azonos kép, 1 pixel eltérés, eltolt kép, színeltolás); CI-ben a funkcionális állítások zöldek.

## 6. Kódminőségi elvárások

- A `render` réteg minden GPU-erőforrása erőforrás-hatókörön át jön létre (W02), és a hatókörrel szűnik meg; közvetlen létrehozás hatókör nélkül lint-hibát ad a burok API-ján kívül.
- A képkocka útvonalán nincs allokáció, jelenetgráf-bejárás és név szerinti keresés.
- A felbontás-, költségvetés- és detektor-számítások tiszta függvények, megjelenítő nélkül tesztelhetők.
- Nincs feltételes ág „ha szoftveres megjelenítő" jelleggel az éles kódban; a képességeket a `RenderCaps` írja le.
- A mérő-kód és a mért kód elválik: a statisztika kikapcsolva nulla többletet okoz.

## 7. Tesztterv

**1. Statikus:** típus, lint, függőségi határok; a `render` nem importál a `sim`-ből értéket.

**2. Egységtesztek**
- Felbontás-számítás: CSS-méret × képpontarány × skála, költségvetésre vágás, páratlan méretek kerekítése.
- Képkocka-gráf: rendezés, körkörös függés hibája, hiányzó bemenet hibája.
- Célpuffer-készlet: azonos leíró újrahasznosul, eltérő nem; képkocka végén minden visszakerül.
- Állapot-őr: egymásba ágyazás, kiegyensúlyozatlan verem kivétele.
- Detektor: a 4.9 mérőszámai szintetikus képeken, ismert várt értékekkel; az L-alakú fekete terület legnagyobb téglalapja helyes.
- Arany-kép összehasonlító: a négy alapeset.
- NaN-őr: nem véges mátrix, valamint definiálatlan és nem véges anyagparaméter felismerése (köztük az anizotrópia iránya); a hibaüzenet tartalmazza az anyag és a mező nevét.

**3. Determinisztikus szcenáriók:** az SC-DET-01 hash-naplója **változatlan** a megjelenítő bekapcsolása mellett is (a megjelenítés nem hat a szimulációra).

**4. Integráció:** állapotgép + megjelenítő: `Loading` → `RENDER_READY` → `Grid`; `RENDER_SUSPENDED` szünetelteti a szimulációt.

**5. Böngészős füstteszt (CI, funkcionális):** a kalibrációs jelenet megjelenik (nem fekete, nem magenta); 20 kontextusvesztés-ciklus; 100 átméretezés; konzolhiba nincs.

**6. Képernyős és teljesítményteszt (D-REF, M-REF — a tulaj gépén):** ADR-mérés; arany-képek generálása a kalibrációs jelenetről; üres és kalibrációs jelenet képkockaideje; az előmelegítés utáni első 60 képkocka.

**7. Kézi próba:** a tulaj átméretezi az ablakot, teljes képernyőre vált és vissza, lapot vált 30 másodpercre és visszatér — a kép hibátlan, az overlay adatai értelmesek.

## 8. QA-kapuk

**Belépési kapuk:** W01 és W02 kilépési kapui PASS.

**Kilépési kapuk:**

| Kapu | Mérőszám | Küszöb | Mérés | Bizonyíték |
|---|---|---|---|---|
| QG-STAB-01 | konzolhiba és nem kezelt hiba 10 perces kalibrációs futásban | 0 | füstteszt | `evidence/W03/QG-STAB-01/` |
| QG-STAB-02 | fekete és jelző-magenta pixelek a körbejáráson | ≤ 2% / képkocka, max 10%; magenta 0% | `npm run gate -- QG-STAB-02 --scenario SC-CALIB-FLY` | `evidence/W03/QG-STAB-02/` |
| QG-PERF-01 | képkockaidő üres és kalibrációs jeleneten | a 4.13 táblázat szerint | teljesítmény-harness, D-REF és M-REF | `evidence/W03/QG-PERF-01/` |
| W03-G1 | render-ADR eldöntve méréssel | a 13 tételes lista kitöltve mindkét útra | T-W03-01 | `docs/adr/0001-render-path.md` |
| W03-G2 | helyreállás kontextusvesztés után | 20/20 ciklus sikeres | böngészős teszt | `evidence/W03/W03-G2/` |
| W03-G3 | célpuffer-invariáns és szivárgás átméretezésnél | 100 átméretezés után 0 eltérés, változatlan erőforrásszám | böngészős teszt | `evidence/W03/W03-G3/` |
| W03-G4 | előmelegítés | az első 60 képkocka mind ≤ 33 ms (D-REF) | teljesítmény-harness | `evidence/W03/W03-G4/` |
| W03-G5 | egyetlen megjelenítő kontextus | a létrehozások száma a teljes munkamenetben 1 | teszt | `evidence/W03/W03-G5/` |
| W03-G6 | a detektor önpróbája | a fekete négyzetes jelenet bukik, a tiszta átmegy; a ki nem rajzolt képkocka érvénytelen, nem bukott | teszt | `evidence/W03/W03-G6/` |
| QG-STAB-04 | nem véges képpont a HDR jelenetpufferben (kalibrációs jelenet, minden profil) | 0; a NaN-felületes önpróba bukik, és megnevezi az objektumot | böngészős teszt | `evidence/W03/QG-STAB-04/` |

A QG-PERF-01, W03-G1 és W03-G4 a tulaj gépén futtatandó; bizonyíték nélkül NOT RUN, a sprint HOLD.

## 9. Nulla-regresszió ellenőrzőlista

- [ ] W01 kapuk újrafuttatva PASS.
- [ ] W02 kapuk újrafuttatva PASS: QG-SIM-01, QG-SIM-02, W02-G1…G4.
- [ ] Az SC-DET-01 arany hash-naplója bitre változatlan.
- [ ] A ciklus allokáció-tesztje a megjelenítő bekötése után is nulla növekményt mér a `core` útvonalán.
- [ ] A `selftest:gates` bővült: második kontextus létrehozása, állapot-őr megkerülése, könyvtári shader szövegcseréje — mind hibás mintával.
- [ ] Új arany-referenciák: a kalibrációs jelenet képei profilonként. Frissítésük csak külön PR-ban.
- [ ] A legacy tiltott útvonalai érintetlenek.

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| A WebGPU-út a rögzített verzióban hiányos vagy instabil | késés a látvány-sprintekben | a döntési szabály a B utat teszi alapértelmezéssé; a sprintek képességet írnak elő |
| Az időmérő nem érhető el minden böngészőben | hiányos GPU-adat | „n/a" kiírás; a GPU-kapuk csak ott adhatók ki, ahol van mérés, különben a teljes képkockaidő az irányadó |
| Az arany-képek illesztőprogram-frissítésre megváltoznak | hamis regresszió | az arany-kép a GPU- és illesztőprogram-verzióval együtt tárolt; eltérő környezetben a kapu NOT RUN, nem FAIL |
| A visszaolvasás lassú | a detektor torzítja a mérést | mintavétel csak a harness-ben és igény szerint; teljesítménymérés alatt kikapcsolva |
| A tulaj mérései késnek | az ADR nem zárul | ideiglenes B út; a sprint HOLD-ban zár, a W11 belépési kapuja az ADR lezárása |

**Visszaállás:** a `render` réteg új; hibás beolvasztás revertálható a `core` és a `sim` érintése nélkül. Az ADR döntése a W12 elejéig költség nélkül megfordítható, mert addig csak a burok és a három alap-pass függ tőle.

## 11. Leadandók és Definition of Done

**Leadandók:** `src/render` burok, képkocka-gráf váz, `RenderWorld`; `src/debug` overlay, statisztika, detektor, NaN-őr; kalibrációs és mérőjelenet; teszt- és harness-szkriptek; `docs/adr/0001-render-path.md`; `evidence/W03/`; három útmutató a tulajnak (ADR-mérés, arany-kép generálás, teljesítménymérés).

**Kész, ha:**

- [ ] a T-W03-01…10 lezárva, bizonyítékkal;
- [ ] QG-STAB-01, QG-STAB-02, QG-STAB-04, W03-G2, W03-G3, W03-G5, W03-G6 **PASS**;
- [ ] QG-PERF-01, W03-G1, W03-G4 PASS a tulaj mérése alapján, vagy dokumentáltan NOT RUN és a sprint HOLD;
- [ ] a 9. fejezet listája kipipálva;
- [ ] a `plans/README.md` állapottáblája frissítve.

## 12. Függelék

### 12.1. Típusvázlatok

```ts
interface RenderCaps {
  readonly backend: 'webgpu' | 'webgl2';
  readonly maxTextureSize: number;
  readonly maxSamples: number;
  readonly floatRenderTarget: boolean;
  readonly compressedFormats: readonly string[];
  readonly gpuTimer: boolean;
  readonly maxAnisotropy: number;
}

interface TargetDesc {
  readonly format: 'rgba16f' | 'rgba8' | 'depth24';
  readonly scale: number;      // a megjelenítési felbontás hányada
  readonly samples: number;
}

interface FramePass {
  readonly name: string;
  readonly inputs: readonly string[];
  readonly output: string | 'screen';
  readonly outputDesc?: TargetDesc;
  execute(ctx: PassContext): void;   // célpuffert csak az állapot-őrön át állíthat
}

interface BlackFrameSample {
  readonly nearBlackRatioCenter: number;   // 0…1, a középső 60%-os mezőben
  readonly largestBlackRectRatio: number;  // 0…1, a teljes képhez mérve
  readonly meanLuma: number;
  readonly clearColorRatio: number;        // jelző-magenta aránya
}
```

### 12.2. A detektor számítása

```
1. a kész kép kicsinyítése 160×90-re, visszaolvasás
2. fénysűrűség pixelenként a megjelenítési térben
3. középső mező: x ∈ [20%, 80%], y ∈ [20%, 80%]
4. közel fekete = fénysűrűség < 0,02
5. arány = közel fekete pixelek / a mező pixelei
6. legnagyobb fekete téglalap: hisztogram-alapú „legnagyobb téglalap bináris mátrixban"
7. jelző-arány = a törlési színnel egyező pixelek aránya a teljes képen
```

### 12.3. Miért kell a jelzőszín

A legacy a törlési színt sötétkékre állította, hogy a hiba „ne legyen fekete" — ettől a hiba nem szűnt meg, csak nehezebben látszott. Itt fordítva: fejlesztői buildben a törlési szín olyan szín, amely a játékban nem fordul elő, így ha bármely képkocka nem fedi le a teljes vásznat, az azonnal és gépileg kimutatható.
