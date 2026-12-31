# W03 — Renderer-alap: render-ADR, kontextusvesztés, felbontás-kezelés, fekete-kép detektor

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | Web |
| Előfeltétel | W01, W02 kilépési kapui |
| Érintett könyvtárak | `game/src/render/**`, `game/src/debug/**`, `game/src/game/**` (bekötés), `game/tests/**` (`unit`, `e2e`, `visual`, `perf`, `fixtures/violations`), `game/tools/**` (kapu-lépéssorok, felvételi szkript), `game/data/graphics/**`, `game/schemas/**`, `game/docs/adr/`, `game/evidence/W03/**` |
| Tiltott területek | a legacy; `game/src/sim/**` és `game/src/core/**` viselkedése (csak használhatók; hiányzó esemény vagy hibás felület a W02-ben javítandó, itt nem kerülhető meg) |
| Kapcsolódó hibák | DEF-004, DEF-005, DEF-008, DEF-026, DEF-028, DEF-029, DEF-046 |
| Kapcsolódó kapuk | QG-STAB-01, QG-STAB-02 (infrastruktúra), QG-STAB-04, QG-PERF-01 (üres és kalibrációs jelenet); a QG-VIS-02 eszköze (első kapuja: W11); sprintkapuk: W03-G1…G6 |
| Átvett elemek | tanulságként RE-028, RE-029 (a NaN-ból lett fekete téglalap, és az egyszer már tévesen lezárt javítása), RE-041 (felvétel csak beállt állapotban), RE-042 (fekete kép élsimítással és takarással); függőségként RE-060 (three.js, `npm`-ről). **Nem** vett át: RE-071 (a legacy renderlánca és minőségi létrái) |
| Közös szabályok | `plans/KOZOS_ALAP.md`, `plans/SPRINT_TERKEP.md` W03 szakasza |

## 1. Cél és eredmény

**Cél:** stabil, mérhető megjelenítő alap. A későbbi látvány-sprintek (W11–W16) csak akkor építhetnek rá, ha a renderlánc állapota fegyelmezett, a hibái azonnal látszanak, és minden döntése mérésen alapul — nem egy szoftveres megjelenítő furcsaságain.

**Mérhető eredmények:**

1. A megjelenítési út (WebGPU-alapú vagy WebGL2) **mérésekkel alátámasztott ADR-ben** eldől.
2. Az alkalmazás egyetlen megjelenítő kontextust használ; a kontextus elvesztése után húsz egymást követő alkalommal teljesen helyreáll.
3. Bármely átméretezés és képpontarány-váltás után minden célpuffer mérete egyezik az elvárttal.
4. A fekete-kép detektor bizonyítottan megfogja a képbe szándékosan betett fekete területet, a képpont-őr a szándékos NaN-felületet, és mindkettő zöld a hibátlan jeleneten.
5. A rajt előtti előmelegítés után az első 60 képkocka egyikének képkockaideje (4.8 szerinti fogalom) sem haladja meg a 33 ms-ot D-REF gépen.
6. A mérő-overlay és a `stats.json` minden későbbi kapu adatforrása.

**Nem cél:** fény- és anyagminőség (W11), utófeldolgozás (W12), pálya vagy autó megjelenítése. A sprint jelenete a kalibrációs jelenet és a W02 próbarendszere.

## 2. Kiinduló állapot

A legacy megjelenítő rétegének története pontosan megmutatja, mit kell elkerülni:

- **Fekete téglalap nem véges képpontból** (DEF-046, a bejelentett hiba bizonyított oka, audit 4.1): a futásidejű anyagátalakítás kézi alapérték-listájából ([index.html:36905] `const physDefaults={clearcoat:0,clearcoatRoughness:0`) kimaradt az anizotrópia két mezője, a másolás ([index.html:36918] `phys.copy(m);`) definiálatlan értéket vitt tovább, a NaN képpontot a bloom szétkente. NaN-védelem a renderláncban nincs.
- **Fekete jelenet a többmintás célpuffer és a bloom együttesétől** — a válasz a funkció letiltása lett, a megjegyzés szerint SwiftShader/ANGLE alatt tapasztalt viselkedés alapján: [index.html:5969] `SwiftShader/ANGLE alatt elveszik -> fekete jelenet minden`, majd [index.html:6031] `msaa=0; /* composer MSAA tiltva: bloom+MSAA fekete jelenet (diag10), lasd setupComposer */` (DEF-005, DEF-026).
- **Fekete kép a környezeti takarástól** — a két puffer közös mélységtextúrája miatt a lépés abból olvasott, amibe rajzolt: [index.html:5983] `(WebGL feedback loop) -> fekete kep.`. A javítás elkészült (külön mélységtextúra: [index.html:5986] `if(ssaoWanted){composer.writeBuffer.depthTexture=new THREE.DepthTexture(innerWidth,innerHeight);`), a funkció mégis kikapcsolva maradt, és csak asztali gépen, URL-kapcsolóval él: [index.html:5976] `const ssaoWanted=!IS_MOBILE&&new URLSearchParams(location.search).get("ssao")==="1";`.
- **Tünetkezelés a törlési színnel:** [index.html:5106] `renderer.setClearColor(0x101722,1); /* fekete jelenet ellen: sosem tiszta fekete clear */`.
- **Hiányos kontextusvesztés-kezelés, elnyelt hibákkal:** a helyreállító ág két hívás, mindkettő hibája elnyelve: [index.html:5108] `try{applyQuality();}catch(e){}try{scheduleAnimate();}catch(e){}` (DEF-004). Egyik sem állítja elő újra a GPU-n készült tartalmat, például az előszűrt környezettérképet ([index.html:6135] `const pm=new THREE.PMREMGenerator(renderer);`); a garázs megjelenítőjére kezelő sincs.
- **Globális, bárhonnan írt render-állapot:** [index.html:5280] `let composer=null,bloomPass=null,fxaaPass=null,speedPass=null,ssaoPass=null,guardSpeedOff=false,guardSsaoOff=false;`.
- **Könyvtári shader futásidejű szövegcseréje:** [index.html:5994] `_lh.fragmentShader=_lh.fragmentShader.replace("float v = dot( texel.xyz, luma );"`.
- **A teljes jelenet bejárása minőség- és pályaváltáskor:** [index.html:6070] `scene.traverse(o=>{ /* APEX-P0PERF: aniso-traverse csak q/env/race váltáskor */` (DEF-029).
- **Két megjelenítő kontextus:** a játéké ([index.html:5105] `const renderer=new THREE.WebGLRenderer({antialias:!IS_MOBILE,powerPreference:`) mellett a garázs sajátot nyit ([index.html:3936] `var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: !isMobile`) (DEF-028).
- **Nincs előmelegítés:** a jelenet shadereinek előfordítására nincs hívás a kódban, így azok az első kirajzoláskor fordulnak; a visszaszámláló megjegyzése 1–3 másodperces képkockákat említ: [index.html:44572] `/* APEX-P0DESK: faliora, nem clampelt dt — lassu frame (1-3 s) eseten` (DEF-008). Hogy ebből mennyi a shader-fordítás, nincs megmérve.

**Az új váz állapota (`main`, `699b8be`, 2026-12-22).** A `game/src/render/` és a `game/src/debug/` első változata él. Ez kiindulás, nem elfogadott eredmény: a saját bizonyítékfájljai szerint a W03-G5 és a W03-G6 PASS (csak egységteszttel), a W03-G3 HOLD, a W03-G1, G2, G4, a QG-PERF-01, a QG-STAB-01 és -02 NOT RUN, a QG-STAB-04-hez nincs fájl. Minden T-W03 feladat a meglévő kód és a 4. fejezet tételes összevetésével indul; az előzetes átnézés eltérései:

| # | Megfigyelés | Teendő |
|---|---|---|
| R-01 | A detektor a jelenetet közvetlenül egy 160×90-es célba rajzolja újra (`renderer.ts`), ezért a renderlánc és a vászon-lefedés hibáit nem láthatja | T-W03-09 |
| R-02 | A render-skála a képpont-keret levágása **előtt** hat (`resolution.ts`), így nagy felbontáson hatástalan (4.4) | T-W03-04 |
| R-03 | A kimeneti lépés nem olvassa a HDR célpuffert, hanem a jelenetet másodszor is kirajzolja a vászonra | T-W03-05 |
| R-04 | Csak a transzformációkra van NaN-őr; a feltöltés előtti paraméter-őr és a képpont-őr hiányzik | T-W03-09 |
| R-05 | Nincs `mobile` profil | T-W03-04 |
| R-06 | A bizonyítékok build-azonosítója `nogit-20261222`, SHA nélkül; a 02-es fájl É1 szabálya szerint érvénytelenek | minden kapu újramérendő |

## 3. Hatókör

**Benne van:** render-ADR mérőjelenettel; renderer-burok és képesség-jelentés; kontextusvesztés-kezelés; átméretezés, képpontarány és pixel-költségvetés; képkocka-gráf váz célpuffer-készlettel és állapot-őrrel; a szimulációs pillanatkép megjelenítése interpolációval; előmelegítés és a `RENDER_READY` jelzés; mérő-overlay és `stats.json`; fekete-kép detektor és körbejáró harness; NaN-őr; kalibrációs jelenet; arany-kép infrastruktúra.

**Nincs benne:** árnyék, környezeti megvilágítás valódi HDRI-vel, PBR mesteranyagok (W11 — a 4.1 mérőjelenetében ezek csak prototípusok a mérőkódban, a `src/render`-be nem kerülnek); élsimítás, takarás, tükröződés, bloom (W12); asset-betöltés (W04 — a kalibrációs jelenet kódból épített alapformákból áll, ez az egyetlen megengedett kivétel a „nincs futásidejű geometria" szabály alól, és nem kerül a játékba).

## 4. Műszaki specifikáció

### 4.1. Render-ADR (ADR-001)

Két jelölt:

- **A út:** WebGPU-alapú renderer node-anyagokkal; WebGPU hiányában ugyanennek a renderernek a WebGL2 háttere.
- **B út:** klasszikus WebGL2 renderer, bevált utófeldolgozó lánccal.

Mérőjelenet (`tests/perf/scenes/render-adr`): a terhelés gépenként a QG-PERF-02 kerete. Egységes, 1,5 millió háromszöges jelenettel a telefon a saját keretének háromszorosát kapná, mindkét út elbukna a 11. tételen, és a mérés nem döntene.

| Gép | Rajzolási hívás | Háromszög | Árnyék (W11 4.3) | Felbontás |
|---|---|---|---|---|
| D-REF | 350 | 2,5 millió | 4 kaszkád, 2048² | 1920×1080 |
| D-MIN | 250 | 1,0 millió | 2 kaszkád, 1024² | 1280×720 |
| M-REF | 150 | 0,5 millió | 2 kaszkád, 1024² | a 4.4 szerint |

A számok képkockánként, az árnyék- és a teljes képernyős lépésekkel együtt értendők; a harness a ténylegesen kirajzolt értéket írja ki (megengedett eltérés −5%…0%). Tartalom: 10 000 példányosított kocka (120 ezer háromszög, árnyékot nem vet), egy irányfény, képalapú megvilágítás, HDR célpuffer, bloom, tónusleképezés; rögzített kamerapálya 600 képkockán, öt ismétlés, a medián dönt. A két út csak azonos mérési módban (4.8) vethető össze. A KTX2- és a meshopt-próba két saját készítésű mintafájlból megy (`tests/perf/fixtures/`), mert a W04 csővezetéke nem előfeltétel.

Elfogadási lista — minden tétel mindkét úton mérve D-REF, D-MIN és M-REF gépen:

| # | Követelmény | Típus |
|---|---|---|
| 1 | HDR (fél-lebegőpontos) célpuffer és utófeldolgozó lánc: jelenet → bloom → tónusleképezés → sRGB kimenet; kikapcsolt bloommal a színtábla 24 mezője csatornánként ≤ 8/255-re a CPU-n számolt értéktől | kötelező |
| 2 | Élsimítás célpufferen (többmintás feloldás vagy időbeli) bloommal együtt, a QG-STAB-02 és a QG-STAB-04 küszöbével az SC-CALIB-FLY pályán | kötelező |
| 3 | Kaszkádolt árnyék úszás nélkül: a kaszkádok eltolása a teljes kamerapályán az árnyék-texel egész többszöröse (tűrés 0,01 texel) | kötelező |
| 4 | Képalapú megvilágítás előszűrt környezettérképből | kötelező |
| 5 | Példányosítás ≥ 10 000 elemmel | kötelező |
| 6 | KTX2 textúra és meshopt-tömörített geometria betöltése | kötelező |
| 7 | Aszinkron shader-/pipeline-fordítás az első képkocka előtt; utána 60 képkockán át nem nő a programok száma | kötelező |
| 8 | Kontextus-/eszközvesztés utáni teljes helyreállás a W03-G2 eljárásával, 20/20 | kötelező |
| 9 | GPU-időmérés pass-onként | kívánatos |
| 10 | Képernyőtéri tükröződés és takarás a W12 számára: a mélység- és a normálpuffer egy későbbi lépésben olvasható | kívánatos |
| 11 | Képkockaidő a mérőjeleneten: D-REF p50 ≤ 12, p95 ≤ 16,7, p99 ≤ 25 ms; M-REF és D-MIN p50 ≤ 28, p95 ≤ 33,3, p99 ≤ 50 ms | kötelező |
| 12 | 30 perces futás: kényszerített szemétgyűjtés után ≤ 5 MB heap-növekmény, változatlan GPU-erőforrásszám | kötelező |
| 13 | Böngészőfedés: Chrome, Edge, Firefox, Safari asztali (két legfrissebb főverzió), Chrome Androidon, Safari iOS-en | rögzítendő |

**Mélységpontosság (a W08 4.7 erre az ADR-re hivatkozik).** Az ADR a mélység-leképezést is rögzíti 0,2 m-es közel- és 5000 m-es távolsíkra. A szabványos 24 bites puffer felbontása 1000 m-en 0,30 m, a 32 bites lebegőpontos, fordított mélységé 0,1 mm alatti. Lapos szögben látott útjelnél a 24 bit is elég (1,5 m-es szemmagasságból az 5 mm-rel emelt jel mélységkülönbsége 3,3 m), a kamerával szemben álló, 2 cm-es rátétnél (tábla a falon) nem. Kötelező: 1000 m-en az emelt útjel 60 képkockán át 0 hibás képpontot ad. Rögzítendő: ugyanez a 2 cm-es rátétre, és ha a fordított mélység valamelyik háttéren nem érhető el, a pótlása.

**Döntési szabály:** az A út a választott, ha minden kötelező tétel teljesül D-REF és M-REF gépen, a p95 képkockaidő legfeljebb 10%-kal rosszabb a B útnál, és nincs olyan nyitott könyvtárhibája, amely kötelező tételt sért. Különben a B út, ha az minden kötelező tételt teljesít. Ha egyik sem, a W03-G1 FAIL, és a W11 nem indul. A D-MIN bukása a döntést nem fordítja meg, de az ADR-ben nyitott kockázat, a W19-nek átadva. A W11 indulása után az út váltása az anyagok átírását jelenti, ezért csak új ADR-rel lehetséges. A döntés a `game/docs/adr/0001-render-path.md` fájlba kerül a mérési táblával. A többi sprint **képességet** ír elő, nem API-nevet, ezért a döntés nem érinti a tervet.

A szoftveres megjelenítőn (CI) mért adat az ADR-ben **nem használható**; ott csak az derül ki, elindul-e a jelenet.

### 4.2. Renderer-burok és képesség-jelentés

- Egyetlen vászon és egyetlen megjelenítő kontextus az alkalmazás teljes életében (menü, garázs, verseny). Második kontextus létrehozása programhiba. A teszt az oldal első szkriptje előtt figyelőt tesz a `getContext` hívásokra (a képernyőn kívüli vásznakéra is), és a különböző `webgl`, `webgl2` és `webgpu` kontextusokat számolja; ugyanannak a kontextusnak a helyreállítása nem új létrehozás.
- A háttér a vászon első kontextus-kérése **előtt** dől el (a WebGPU-adapter elkérésével), mert a vászon az első sikeres kérés után más típusú kontextust nem ad. Képességet külön próbavászonnal mérni tilos: az a második kontextus.
- Inicializálás aszinkron; eredménye `RenderCaps`: háttér típusa, legnagyobb textúraméret, többmintás mintaszám, lebegőpontos célpuffer támogatása, tömörített textúraformátumok, időmérő elérhetősége, fordított mélység elérhetősége, legnagyobb anizotrópia, az illesztőprogram által jelentett név (ha a böngésző kiadja) és a becsült GPU-osztály. A `software` osztályt csak a kapufuttató használja, a PASS megtagadására (W19 4.2); az éles kód nem ágazik rajta.
- A vászon átlátszatlan; a rajzpuffer megőrzése kikapcsolva; a színkezelés lineáris munkatérrel és sRGB kimenettel.
- A burok nem tesz közzé módosítható globális állapotot; a beállítások a konfigurációból (W02) jönnek, változásuk egy jól definiált `applyGraphicsProfile` hívás.
- **Minden képkocka a teljes vásznat lefedi** (legalább az ég vagy a háttér): a törlési szín soha nem látszhat. Fejlesztői és mérő-buildben ezért jelzőszín a törlési szín, és a detektor teljes felbontáson, pontos egyezéssel, **két helyen** számolja; a küszöb mindkettőn 0 képpont:
  - a HDR jelenetpufferben, az utófeldolgozás előtt; a törlési érték itt (4, 0, 4), fél-lebegőpontosan pontosan ábrázolható;
  - a kész vásznon; a törlési szín itt (255, 0, 255).

  Egyetlen mérés a kicsinyített kész képen nem elég: a tónusleképezés a jelenetpuffer magentáját elszínezi (filmes görbével például (232, 0, 232)), a 160×90-es kicsinyítés pedig 1920×1080-on 144 képpont átlagába mossa az egy képpontos lyukat.

### 4.3. Kontextus- és eszközvesztés

- Vesztéskor: az állapotgép bármely állapotban `RENDER_SUSPENDED` eseményt kap (W02 4.4). Az állapot nem változik, csak a felfüggesztés-jelző kapcsol be: a szimuláció és az ütemező áll, a kiesett fali idő szünetidő, nem időadósság. A felhasználó DOM-üzenetet lát, mert a vászon ilyenkor nem rajzol.
- Helyreállításkor: minden GPU-erőforrás újraépül a CPU-oldali leírókból. Ide tartozik a **GPU-n előállított tartalom** is (előszűrt környezettérkép, tartós célpuffer), amelyet a könyvtár magától nem állít vissza. Minden erőforrás-gazda újraépítő műveletet regisztrál a burokban; assetnél (W04) ez a gyorsítótárból tölt újra. Ezután újrafut az előmelegítés, majd `RENDER_RESUMED`: a jelző törlődik, és a játék onnan folytatódik, ahol megállt. Ha a vesztés betöltés közben, a `RENDER_READY` előtt jött, a helyreállítás után a `RENDER_READY`-t is ki kell adni, különben a futam a rajtrácson ragad.
- Előidézés a tesztben: WebGL2-n a `WEBGL_lose_context` bővítménnyel (a bővítmény hivatkozását a vesztés **előtt** kell elkérni, a `restoreContext()` csak a vesztés-esemény kezelése után hívható); WebGPU-n az eszköz megsemmisítésével (`GPUDevice.destroy()`). Ha a rögzített könyvtárverzió ezt saját leállításnak tekinti és nem jelzi, a harness a burok vesztés-belépőjét hívja, és a jegyzőkönyv ezt rögzíti.
- Hibaág: ha a helyreállítás a vesztéstől számított 10 másodpercen belül nem sikerül (az újraépítéssel és az előmelegítéssel együtt; az idő csak látható lapon telik, mert a mobil böngésző a háttérben eldobott kontextust csak visszatéréskor adja vissza), `FATAL_ERROR`: hibaképernyő a hibakóddal, a build-azonosítóval és újratöltés gombbal. A tesztje letiltja a helyreállítást, és a hibaállapotot 10 ± 0,5 s-ra várja.
- A kezelő ágaiban nincs elnyelt hiba; minden lépés naplózott.

### 4.4. Átméretezés, képpontarány, pixel-költségvetés

- Két méret van. **Kimeneti méret** (a vászon rajzpuffere): CSS-méret × eszköz-képpontarány, a profil képpont-keretére vágva. **Jelenetméret:** a már levágott kimeneti méret × render-skála (a dinamikus felbontás kampója, W12 4.9); a kimeneti lépés skáláz fel. A render-skála változása a vászon méretét nem érinti.
- Vágás: `k = min(1, √(keret / (szélesség · magasság)))`; mindkét oldal `k`-val szorozva, lefelé kerekítve, legalább 1 képpont. A kerekítés előtt 10⁻⁶ képpont tűrés adódik hozzá, különben a lebegőpontos hiba egy képpontot levág (1184×666, képpontarány 2 → 1919×1080 az 1920×1080 helyett). Számpéldák: 12.4.
- **A sorrend kötelező.** Ha a skála a vágás előtt hat, a szabályozó nagy felbontáson semmit nem állít: 3840×2160-as kijelzőn, `high` profilon a 0,7-es skála 4,06 megapixelt ad, amelyet a keret ugyanarra a 2,07-re vág, mint az 1,0-s skálát. Helyes sorrendben a jelenetméret 1344×756, azaz 1,02 megapixel.

| Profil | Gép | Keret (képpont) |
|---|---|---|
| `ultra` | D-REF, választható | 3 686 400 (2560×1440) |
| `high` | D-REF | 2 073 600 (1920×1080) |
| `medium` | — | 1 440 000 (1600×900) |
| `low` | D-MIN | 921 600 (1280×720) |
| `mobile` | M-REF | 1 000 000 |

- A keret egész képpontszám, nem kerekített megapixel: 2,07-es kerettel az 1920×1080-as vászon 1918×1079-re, 0,92-essel az 1280×720-as 1278×719-re vágódna, és a teljes kép elmosódna. Az értékek a `data/graphics/profiles.json` első változatában élnek (azonosító, keret, mintaszám), amelyet a W12 4.8 bővít; a profil azonosítója validált szöveg.
- A vászon méretének és a képpontaránynak a változását megfigyelő figyeli; a változás a következő képkocka elején, a rajzolással **egy feladatban** érvényesül. A rajzpuffer átméretezése törli a vásznat, ezért rajzolás nélkül fekete villanást adna.
- 0×0-s vászon (lekicsinyített ablak) esetén nincs átméretezés és nincs rajzolás.
- **Egy helyen** történik minden célpuffer átméretezése (a képkocka-gráf készlete). Invariáns: átméretezés után a gráf minden célpufferének mérete megegyezik a leírója szerint várt értékkel (alapméret × skála, lefelé kerekítve, legalább 1) — fejlesztői buildben minden képkocka elején ellenőrizve.
- Folyamatos húzás közben a kép legfeljebb két egymást követő képkockáig lehet nyújtott (a vászon CSS- és rajzpuffer-oldalaránya 1%-nál jobban eltér); fekete sáv vagy részleges kép nem megengedett, ezt a jelzőszín-mérés őrzi.

### 4.5. Képkocka-gráf váz

- A megjelenítés pass-ok rendezett listája; minden pass deklarálja a bemeneteit, kimeneteit és a kimenet leíróját (formátum, méretarány, mintaszám).
- **Gráf-validáció** felépítéskor: hiányzó bemenet, körkörös függés, és olyan lépés, amely ugyanazt a célpuffert (vagy annak mélységét) olvassa, amelybe rajzol — mindegyik hiba, a lépés nevével. Ez zárja ki a legacy takarásának visszacsatolási hurkát; a W12 4.1 erre épít.
- Átmeneti célpufferek készletből jönnek, leíró szerint; a képkocka végén visszakerülnek. Tartós célpuffer csak névvel és gazdával létezhet.
- **Állapot-fegyelem:** egy pass a célpuffert, a nézetablakot és a vágóablakot kizárólag egy állapot-őrön át állíthatja, amely kilépéskor visszaállítja az előzőt. A képkocka végén a verem üres kell legyen; ha nem, fejlesztői buildben kivétel. Ha egy lépés kivételt dob, az őr akkor is visszaállítja az állapotot.
- A pass-ok engedélyezése a grafikai profil adata; nincs futás közben átírt jelzőváltozó.
- Könyvtári shader szövegének futásidejű módosítása a `game/src` kódjából tilos; egyedi árnyalás saját anyagként készül.
- Ebben a sprintben három pass létezik: jelenet (HDR célpufferbe); tónusleképezés és kimenet (a HDR célpuffert **olvassa**, a jelenetet nem rajzolja újra); fejlesztői réteg (térbeli segédvonalak, tengelyek; a számok a DOM-overlayen vannak). A fejlesztői réteg a mérések és felvételek alatt kikapcsolva.
- Minden passnak önálló képi tesztje van (7. fejezet, 5. szint).

### 4.6. A szimuláció megjelenítése

- A `RenderWorld` a W02 két pillanatképét és az interpolációs tényezőt kapja. A két pillanatkép az utolsó két szimulációs **lépés** állapota (tick n−1 és n), a kép = előző + α · (aktuális − előző). Ha a puffercsere képkockánként történne, 50 FPS-en a látott sebesség a valódi 0,33–1,58-szorosa között ugrálna. Ha egy entitás ugrás-sorszáma a két pillanatképben eltér (W02 4.3), az aktuális állapota látszik, átúsztatás nélkül. Az entitás–objektum megfeleltetés táblázatos, előre lefoglalt.
- Képkockánként a saját kódban nincs jelenetgráf-bejárás és név szerinti keresés; a frissítendő objektumok listája előre ismert.
- A megjelenítő a pillanatképet csak olvassa. A `render` réteg a `sim`-ből típust, pillanatképet és a kompozíciós gyökértől kapott, csak olvasó `TrackQuery` felületet használhat (a W08 kamera-söpréséhez); értéket nem importál.

### 4.7. Előmelegítés és `RENDER_READY`

- A `Loading` állapot végén, a `GRID_READY` előtt: a jelenet minden anyagának shadere/pipeline-ja aszinkron lefordul — a láthatóságtól és a látótér-vágástól függetlenül, minden használt anyag × célpuffer-leíró párra —, a geometriák és textúrák feltöltődnek, két képkocka a végleges láncon, a végleges célpufferekkel kirajzolódik, miközben a vásznat a betöltő-felület takarja.
- A burok ezután `RENDER_READY` eseményt ad a `Loading` generációszámával és a mért előmelegítési idővel; ez a `GRID_READY` egyik feltétele, vagyis nélküle nincs `Countdown`. Elavult generáció előmelegítése megszakad, az erőforrásai felszabadulnak, eseményt nem ad.
- Hardverfüggetlen ellenőrzés: a `RENDER_READY` utáni 60 képkockán a shader-programok, geometriák és textúrák száma nem nő. Ezzel a visszaszámlálás alatt nem történik fordítás. A W09 versenybírója a visszaszámlálót csak ezután indítja.

### 4.8. Mérő-overlay és `stats.json`

**Képkockaidő** = a legrövidebb köz, amellyel a játék képkockát tud előállítani; nem a megjelenítési köz, amely 60 Hz-en mindig kb. 16,7 ms. A 4.13 értékei és a W03-G4 csak így mérhetők. A mérési mód (B: feloldott képfrissítés, asztalon mindig; A: `max(főszál-idő, GPU-idő)`; C: megvárt GPU) a 02-es fájl 3. fejezete szerinti, és a kimenet kötelező mezője. A megjelenítési köz külön mező.

Mért értékek: CPU-idő bontva (szimuláció, megjelenítés-előkészítés, UI), GPU-idő összesen és passonként (ahol az időmérő elérhető; egyébként „n/a" — becslés tilos), rajzolási hívások, háromszögek, geometriák, textúrák, shader-programok/pipeline-ok száma, célpufferek becsült memóriája, JS heap (ahol elérhető), időadósság, képkockaidő p50/p95/p99 (legközelebbi rang) az overlayen az utolsó 600 képkockán, kapumérésnél a teljes mérési ablakon.

- Az overlay fejlesztői buildben billentyűvel kapcsolható; a mérés maga legfeljebb 0,1 ms képkockánként. Ezt 10 000 egymást követő hívás átlagából kell mérni, mert a böngészőóra felbontása önmagában ekkora lehet.
- `debug.dumpStats()` a teljes állapotot `stats.json` formában adja (séma: `game/schemas/`, vázlat: 12.1); a teljesítmény-harness ezt menti a bizonyítékok közé. A későbbi sprintek (W04 memória, W08 kamera, W12 passidők) saját kulcs alatt bővítik.
- Az overlay DOM-írása legfeljebb 4 Hz.

### 4.9. Fekete-kép detektor és körbejáró harness

- **Mintavétel:** csak a harnessben, minden 10. kirajzolt képkockán. A bemenet a **kész vászon** képe, területátlaggal 160×90-re kicsinyítve (1280×720-on 8×8, 1920×1080-on 12×12 képpont cellánként). A jelenetet a detektor saját célpufferébe újrarajzolni tilos: az a renderlánc és a lefedés hibáját megkerüli. A visszaolvasás ugyanabban a feladatban indul, mint a rajzolás, mert a rajzpuffer utána kiürülhet.
- **Mérőszámok:** a közel fekete pixelek aránya (megjelenítési térben mért fénysűrűség < 0,02, azaz kb. 5/255) a középső képmezőben (x és y egyaránt 20–80%); a jelzőszínű képpontok száma a két helyen (4.2). Küszöb nélküli diagnosztika: a legnagyobb összefüggő, tengelypárhuzamos fekete téglalap területaránya és az átlagos fénysűrűség; ezek rangsorolják a mentett képeket.
- **Küszöb (QG-STAB-02):** minden mintavételezett képkockán ≤ 2% közel fekete pixel a középső mezőben (5184 cellából legfeljebb 103), nappal és éjszaka; 10% fölött egyetlen képkocka is P0 hiba, a 10% nem engedmény. Jelzőszín: 0 képpont. Éjszaka emellett, nem helyette, a W15-G3 fényesség-feltétele is kell; belső nézetben a mérés a szélvédő-maszkon belül történik (W08).
- **Körbejáró harness:** rögzített kamerapályát játszik le, minden 10. képkockán mintavételez, a legrosszabb öt képkockát képként menti, és `result.json`-t ír. Ebben a sprintben az SC-CALIB-FLY fut: 600 képkocka, 60 minta; a kamera ±35°-os íven jár oda-vissza, 6–7,5 m sugáron, 1,2–2,6 m magasan, helyzete a képkocka sorszámából számolódik, nem fali órából. A W05-től a pályákon fut, a W08-tól minden kameramódban.
- **Önpróbák:** (1) a kép **közepére** tett, a kép 30%-át lefedő, megvilágítatlan fekete négyzet — a középső mező 69%-a fekete, a detektornak buknia kell; a négyzet nélkül át kell mennie. (2) Egy 4×4 képpontos lyuk a háttéren — a kicsinyített képen nem látszik, a jelzőszín-mérésnek jeleznie kell.
- **Érvénytelen mérés kizárása:** ha a képkockán nem történt rajzolás (például képkocka-korlát miatt), a visszaolvasott puffer üres, és hamis fekete eredményt ad. Az alfa ezt nem árulja el, mert az átlátszatlan vászon alfája mindig 1. A burok ezért minden kirajzolt képkockához sorszámot és hívásszámot ad; a minta csak akkor érvényes, ha a visszaolvasott sorszám az aktuális, és a hívásszám > 0. Érvénytelen minta helyére a következő kirajzolt képkocka lép; ha így sincs meg a 60 minta, a futás NOT RUN, nem FAIL.

### 4.10. NaN-őr

Fejlesztői és tesztbuildben a megjelenítés előtt a kamera nézeti és vetítési mátrixa, valamint az objektumok transzformációi végességre ellenőrizve; nem véges érték kivétel az entitás azonosítójával. Éles buildben a képkocka kimarad, a hiba egyszer naplózódik, és az állapotgép hibajelzést kap.

**Képpont-szintű ellenőrzés (QG-STAB-04).** A legacy fekete téglalapját nem hibás mátrix, hanem hibás anyagparaméter okozta (DEF-046), ezért a transzformációk ellenőrzése önmagában kevés:

- **Paraméter-őr:** minden anyag- és shader-paraméter (skalár, vektor, szín, mátrix) az anyag bejegyzésekor és minden változásakor, feltöltés előtt végességre ellenőrzött; képkockánként csak a változó paraméterek előre ismert listája. Fejlesztői és tesztbuildben az első nem véges vagy definiálatlan érték kivétel, az anyag és a mező nevével. Kivétel csak névvel, a kivétellistán lehet: a könyvtár fizikai anyagának `attenuationDistance` mezője alapból végtelen (jelentése: nincs elnyelés), enélkül az őr minden ilyen anyagon megállna. Az üres (`null`) textúramező megengedett. Éles buildben az anyag dokumentált tartalékanyagra vált, és a hiba egyszer naplózódik.
- **Képpont-őr:** ugyanazokon a mintákon a HDR jelenetpuffer lebegőpontos visszaolvasással, az utófeldolgozás **előtt**, teljes felbontáson (többmintás célpuffernél a feloldás után); a nem véges képpontok száma és befoglaló téglalapja, találatnál a forrásobjektum azonosítója (az objektumok egyenkénti, elkülönített kirajzolásával). A végtelen is találat: a fél-lebegőpontos puffer 65 504 fölött túlcsordul. Küszöb: 0, mind az öt profilon.
- **Önpróba:** egy teszt néhány képpontos, szándékosan NaN-t adó felületet tesz a jelenetbe. A felület paraméterei végesek (különben a paraméter-őr állítaná meg), a NaN a shaderben, futásidejű bitmintából keletkezik, mert a fordító az állandó 0/0-t elhagyhatja. A képpont-őrnek jeleznie kell, és meg kell neveznie az objektumot; a felület nélkül 0 az eredmény.
- **Forrás-szabály:** a saját shaderekben a nullával osztható osztás, a negatív alapú hatvány, a nem pozitív gyök és logaritmus, valamint a nullvektor normalizálása védett segédfüggvényen át történik. A lint-szkript a segédfüggvény-fájlon kívül minden `pow`, `sqrt`, `inversesqrt`, `log`, `normalize` hívást és minden nem szám-állandó osztót jelez; a kivétel sorszintű, indokolt jelölés.

### 4.11. Kalibrációs jelenet

24 mezős színtábla ismert értékekkel (18 szín: hat árnyalat 60°-onként × három fényerő — 0,35, 0,60, 0,85 — 0,6-os telítettséggel, HSV-ben; hat szürke: 52, 85, 122, 160, 200, 243 sRGB), `data/graphics/calibration.json`. A mezők megvilágítatlanok (csak a saját színüket adják), így a kimenetük csak a megjelenítési transzformációtól függ: a várt érték a tónusgörbe CPU-oldali tiszta függvényéből számolható, tűrés csatornánként ≤ 8/255. A tábla egyetlen példányosított hívás, különben a 4.13 hívásszáma nem tartható. További elemek: 18%-os szürke, fehér diffúz és króm gömb; ötfokozatú érdesség-létra; 1 méteres rácsos talaj; tengelyjelölt egységkocka. Semleges környezeti megvilágítás, egy kulcsfény, a teljes képet lefedő semleges háttér. A legsötétebb mező fénysűrűsége a tónusgörbe előtt 0,16, tehát a hibátlan jeleneten a fekete-arány elvárt értéke 0. Ez a jelenet a W11 és W12 referenciája is: az anyag- és fényváltozások hatása itt mérhető elsőként.

### 4.12. Arany-kép infrastruktúra

- Felvétel rögzített felbontáson (1280×720, képpontarány 1, render-skála 1), rögzített seeddel és szimulációs idővel, csak beállt állapotban: folyamatban lévő átúsztatás vagy betöltés alatt a felvevő hibát ad (RE-041).
- Összevetés: az eltérő pixelek aránya (bármely csatornán 8/255-nél nagyobb eltérés) ≤ 0,5%, és szerkezeti hasonlóság ≥ 0,98 (fénysűrűségen, 11×11-es Gauss-ablakkal, σ = 1,5). A küszöbök a QG-VIS-02-éi.
- Az arany-képek **profilhoz és megjelenítési háttérhez kötöttek** (GPU-nként eltérhetnek); a tulaj D-REF gépén generálódnak szkripttel, a GPU és az illesztőprogram verziójával együtt tárolva.
- A CI (szoftveres megjelenítő) arany-kép kaput nem ad ki; ott csak funkcionális állítás fut (nem fekete, nincs jelzőszín, a színtábla mezői a 4.11 tűrésén belül). Ugyanazon a futáson belüli összevetés (például vesztés előtt és után) CI-ben is érvényes.
- Arany-kép frissítése csak külön PR-ban, előtte/utána képpel és indoklással.

### 4.13. Költségvetés ebben a sprintben

| Jelenet | D-REF (p50 / p95 / p99) | M-REF és D-MIN (p50 / p95 / p99) |
|---|---|---|
| Üres jelenet, képkockaidő | ≤ 1,4 / 2,0 / 3,0 ms | ≤ 5,0 / 6,0 / 9,0 ms |
| Kalibrációs jelenet, képkockaidő | ≤ 2,9 / 4,0 / 6,0 ms | ≤ 8,4 / 10,0 / 15,0 ms |
| Kalibrációs jelenet, rajzolási hívás | ≤ 20 | ≤ 20 |
| Előmelegítés (kalibrációs jelenet) | ≤ 500 ms | ≤ 1500 ms |

A p50 és a p99 a QG-PERF-01 arányait követi a p95-höz képest (D-REF 0,72 és 1,5; M-REF, D-MIN 0,84 és 1,5). Mérési ablak: 60 s, öt ismétlés mediánja, képkockaidő a 4.8 szerint. A 20 hívás kerete: háttér 1, színtábla 1, gömbök 3, érdesség-létra 5, talaj 1, rács 1, kocka 1, tengelyek 1, kimeneti lépés 1 — összesen 15.

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. A `render` réteg a `sim`-ből csak a 4.6-ban felsoroltakat használhatja. Teljesítmény- és látványállítás szoftveres megjelenítőn mért adatból nem tehető. Az érintett könyvtárak, a tiltások és a bizonyíték helye a fejlécből és a 8. fejezetből öröklődik. Minden feladat első lépése a meglévő kód összevetése az adott ponttal (2. fejezet, R-tételek).

**T-W03-01 — Mérőjelenet és ADR-mérés**
Cél: a 4.1 mérőjelenete mindkét úton és a mérési szkript. Lépések: (1) a jelenet felépítése kódból, a 4.1 gépenkénti terhelésével; (2) mérő-harness, amely a kamerapályát lejátssza, p50/p95/p99-et, mérési módot és a kirajzolt terhelést ír; (3) ellenőrzőlista-sablon a 13 tételre; (4) mélységpontosság-próba a két felületpárral; (5) útmutató a tulajnak a D-REF, D-MIN és M-REF futtatásához. Elfogadás: a harness mindkét úton lefut, a kirajzolt terhelés a 4.1 tűrésén belül; a mérési tábla a tulaj futtatása után kitöltve; az ADR a döntéssel és a mélység-leképezéssel megírva (W03-G1). Amíg a tulaj nem mért, a W03-G1 NOT RUN, a sprint HOLD, és a B út az ideiglenes alapértelmezés.

**T-W03-02 — Renderer-burok és képesség-jelentés**
Cél: 4.2. Lépések: aszinkron inicializálás, a háttér eldöntése az első kontextus-kérés előtt, `RenderCaps`, egyetlen kontextus őre, jelző-törlési szín a két helyen fejlesztői és mérő-buildben, `applyGraphicsProfile`. Elfogadás: W03-G5; egységteszt a képesség-jelentés sémájára; teszt, amely második kontextus létrehozási kísérletére hibát vár.

**T-W03-03 — Kontextusvesztés és helyreállás**
Cél: 4.3. Lépések: kezelők, állapotgép-események, újraépítő műveletek nyilvántartása (a GPU-n előállított tartalommal együtt), időkorlátos hibaág, a vesztés előidézése mindkét háttéren. Elfogadás: W03-G2, azaz 20 vesztés–helyreállás ciklus a kalibrációs jeleneten, ciklusonként a vesztés előtti képhez ≤ 0,5% eltérő képpont, azonos erőforrás- és programszám, 0 konzolhiba; a letiltott helyreállítás tesztje 10 ± 0,5 s után hibaállapotot ad; rejtett lapon a számláló áll.

**T-W03-04 — Átméretezés, képpontarány, pixel-költségvetés**
Cél: 4.4. Lépések: megfigyelő, kimeneti és jelenetméret egy tiszta függvényben (egységtesztelve a 12.4 értékeivel), célpuffer-invariáns, képpont-keret profilonként az adatfájlban. Elfogadás: W03-G3, azaz 100 véletlen (seedelt) átméretezés és 10 képpontarány-váltás alatt az invariáns sértetlen, az erőforrásszám változatlan, két képkockánál tovább nincs nyújtott kép, és az átméretezések utáni első képkockán 0 a jelzőszínű képpont.

**T-W03-05 — Képkocka-gráf váz és állapot-őr**
Cél: 4.5. Lépések: pass-leíró típus, rendezés, gráf-validáció, célpuffer-készlet, állapot-őr veremmel és képkocka-végi ellenőrzéssel, a három kezdő pass. Elfogadás: egységtesztek a rendezésre, a validáció három hibájára és a készletre; teszt, amely egy szándékosan vissza nem állító pass-ra kivételt vár; a három pass önálló képi tesztje (7. fejezet, 5. szint) zöld.

**T-W03-06 — A pillanatkép megjelenítése**
Cél: 4.6. Lépések: `RenderWorld`, megfeleltetési táblák, interpoláció a W02 függvényeivel, a próbarendszer pontjainak megjelenítése. Elfogadás: állandó sebességű próbaponton, 50 és 144 FPS-es, valamint seedelt, szabálytalan (5–40 ms) képkockaidő-sorozaton a látott sebesség (elmozdulás / képkockaidő) minden képkockán a valódi ± 1%-án belül; a W02-G1 allokáció-tesztje a bekötött `RenderWorld`-del is PASS. 30 és 60 FPS-en ez a teszt vak: ott képkockánként egész számú lépés fut, és interpoláció nélkül is egyenletes a mozgás.

**T-W03-07 — Előmelegítés és `RENDER_READY`**
Cél: 4.7. Lépések: aszinkron fordítás láthatóságtól függetlenül, feltöltés, két rejtett képkocka a végleges láncon, esemény az állapotgépnek, mért idő a statisztikában. Elfogadás: W03-G4 — az esemény utáni első 60 képkocka egyikének képkockaideje sem > 33 ms D-REF gépen (a tulaj futtatja; addig NOT RUN). CI-ben: az esemény megérkezik, előtte nincs `Countdown`, és utána 60 képkockán nem nő a program-, geometria- és textúraszám, egy alapból rejtett anyag láthatóvá tételekor sem.

**T-W03-08 — Mérő-overlay és `stats.json`**
Cél: 4.8. Lépések: mérők, gyűrűpufferes százalékosok, overlay 4 Hz-es frissítéssel, `dumpStats`, a harness kimenete. Elfogadás: a mérés költsége ≤ 0,1 ms képkockánként (10 000 hívás átlaga, D-REF); a percentilisek egységtesztje ismert mintasoron a legközelebbi rang szerint; a `stats.json` sémával validált, a mérési mód mezője kitöltött.

**T-W03-09 — Fekete-kép detektor és körbejáró harness**
Cél: 4.9 és 4.10. Lépések: visszaolvasás a kész vászonról és a HDR jelenetpufferből, mérőszámok tiszta függvényekben (szintetikus képeken egységtesztelve: teljesen fekete, 50%-os fekete téglalap, L-alak, zaj, magenta folt), képkocka-sorszám és érvényesség, harness és az SC-CALIB-FLY kamerapályája, önpróba a fekete négyzettel és a 4×4-es lyukkal, paraméter-őr kivétellistával, képpont-őr a saját önpróbájával, forrás-szabály a lint-szkriptben. Elfogadás: W03-G6; QG-STAB-02 és QG-STAB-04 érvényes `result.json`-t ír a 8. fejezet parancsaival, 60 érvényes mintával.

**T-W03-10 — Kalibrációs jelenet és arany-kép infrastruktúra**
Cél: 4.11 és 4.12. Lépések: jelenet, felvételi szkript, összehasonlító (eltérő pixelarány és szerkezeti hasonlóság), profilhoz kötött tárolás, generáló útmutató a tulajnak. Elfogadás: az összehasonlító egységtesztjei a 7. fejezet várt eredményeivel; CI-ben a 4.12 funkcionális állításai zöldek; az arany-képek a tulaj D-REF gépén elkészülnek (addig a hiány a sprint-záró jegyzőkönyvben NOT RUN).

## 6. Kódminőségi elvárások

- A `render` réteg minden GPU-erőforrása erőforrás-hatókörön át jön létre (W02), és a hatókörrel szűnik meg; közvetlen létrehozás hatókör nélkül lint-hibát ad a burok API-ján kívül.
- A képkocka útvonalán a saját kódban nincs allokáció, jelenetgráf-bejárás és név szerinti keresés.
- A felbontás-, költségvetés- és detektor-számítások tiszta függvények, megjelenítő nélkül tesztelhetők.
- Nincs feltételes ág „ha szoftveres megjelenítő" jelleggel az éles kódban; a képességeket a `RenderCaps` írja le.
- A mérő-kód és a mért kód elválik: kikapcsolt statisztikával a mérési pontok egyetlen elágazásra szűkülnek, nem allokálnak, és nem olvasnak órát (egységteszt a hívásszámokra).
- Küszöb nincs a kódban: a kapuk a `tools/gates.json`-ból, a képpont-keretek a `data/graphics/profiles.json`-ból jönnek.

## 7. Tesztterv

**1. Statikus:** típus, lint, függőségi határok; a `render` nem importál a `sim`-ből értéket; a shaderek forrás-szabálya (4.10); a `profiles.json`, a `calibration.json` és a `stats.json` sémája.

**2. Egységtesztek**
- Felbontás-számítás: a 12.4 táblázat minden sora képpontra pontosan; páratlan és tört méretek lefelé kerekítése; 0×0-s vászon; a skála a vágás után hat.
- Képkocka-gráf: rendezés, körkörös függés hibája, hiányzó bemenet hibája, a saját célpufferét vagy annak mélységét olvasó lépés hibája.
- Célpuffer-készlet: azonos leíró újrahasznosul, eltérő nem; képkocka végén minden visszakerül.
- Állapot-őr: egymásba ágyazás, kiegyensúlyozatlan verem kivétele, visszaállás kivételt dobó lépés után.
- Interpoláció: a T-W03-06 három képkockaidő-sorozata, ± 1%.
- Detektor: a 4.9 mérőszámai szintetikus 160×90-es képeken. Teljesen fekete: 100%, téglalap 1,0. Középre tett 66×66-os négyzet: 68,75%. Pontosan 103 fekete cella a középső mezőben átmegy, 104 bukik. L-alak két 60×20-as szárral, közös sarokkal: a legnagyobb téglalap 1200 cella.
- Arany-kép összehasonlító: azonos kép 0% és 1,0; 1 képpont eltérés (0,0001%) átmegy; 1 képponttal eltolt, 1 képpontos sakktábla bukik; egy csatornán +8/255 átmegy a képpont-szabályon, +9/255 bukik.
- NaN-őr: nem véges mátrix, valamint definiálatlan és nem véges anyagparaméter felismerése (köztük az anizotrópia iránya); a hibaüzenet tartalmazza az anyag és a mező nevét; a kivétellistás végtelen mező és az üres textúramező átmegy, ugyanaz a végtelen más mezőben bukik.

**3. Determinisztikus szcenáriók:** az SC-DET-01 hash-naplója **változatlan** a megjelenítő bekapcsolása mellett is (a megjelenítés nem hat a szimulációra).

**4. Integráció:** állapotgép + megjelenítő: `Loading` → `RENDER_READY` → `Grid` → `Countdown`; `RENDER_READY` nélkül nincs `Countdown`, elavult generációjú előmelegítés nem ad eseményt; `RENDER_SUSPENDED` alatt 0 szimulációs lépés és változatlan állapot, `RENDER_RESUMED` után folytatás 0 új időadóssággal, `Loading` és `Racing` alatt is; vesztés az előmelegítés közben → a `RENDER_READY` a helyreállítás után megérkezik.

**5. Böngészős füstteszt (CI, funkcionális)**
- A kalibrációs jelenet megjelenik (nem fekete, 0 jelzőszínű képpont, színtábla ≤ 8/255); a képpont-őr mind az öt profilon 0; konzolhiba nincs. CI-ben elég a 60 mintavételezett képkockát kirajzolni, mert a kamerapálya a sorszámból számolódik.
- 20 kontextusvesztés-ciklus; letiltott helyreállítás → hibaállapot; 100 átméretezés és 10 képpontarány-váltás.
- **Minden pass önálló képi tesztje:** jelenet-pass — a színtábla mezői a HDR célpufferben a lineáris értékük ± 1%-án belül; tónusleképezés és kimenet — 16 lépcsős, 0–16 közötti szintetikus HDR rámpa, a CPU-n számolt értéktől ≤ 2/255; fejlesztői réteg — bekapcsolva csak a segédvonalak képpontjai változnak, kikapcsolva a kép bitre azonos a réteg nélkülivel.
- A 10 perces QG-STAB-01 futás a W01 `e2e` 120 s-os keretébe nem fér: naponta (ütemezett CI) és sprintzáráskor fut, PR-onként 10 s-os változata.

**6. Képernyős és teljesítményteszt (D-REF, M-REF — a tulaj gépén):** ADR-mérés (D-MIN-en is); arany-képek generálása a kalibrációs jelenetről; üres és kalibrációs jelenet képkockaideje (D-MIN-en is); az előmelegítés utáni első 60 képkocka; a QG-STAB-02 és a QG-STAB-04 ismétlése valódi GPU-n.

**7. Kézi próba:** a tulaj átméretezi az ablakot, teljes képernyőre vált és vissza, lapot vált 30 másodpercre és visszatér. Várt eredmény: nincs fekete vagy magenta villanás, a kép nem nyújtott, az overlay kimeneti mérete a 12.4 képlete szerinti, az időadósság nem nőtt.

## 8. QA-kapuk

**Belépési kapuk:** W01 és W02 kilépési kapui PASS (a W01-G5 lehet NOT RUN); a W02 4.4 átmenet-táblájában szerepel a `RENDER_SUSPENDED` és a `RENDER_RESUMED`.

**Kilépési kapuk** (a parancs eleje mindenhol `cd game && npm run gate --`; a teljes sor: `all --sprint W03 --profile <profil>`):

| Kapu | Mérőszám | Küszöb | Mérés | Bizonyíték |
|---|---|---|---|---|
| QG-STAB-01 | konzolhiba és nem kezelt hiba 10 perces kalibrációs futásban | 0 | `QG-STAB-01 --sprint W03 --profile CI`, naponta és záráskor | `game/evidence/W03/QG-STAB-01/` |
| QG-STAB-02 | közel fekete képpont a középső mezőben, 60 mintán (minden 10. képkocka); jelzőszín teljes felbontáson, két helyen | minden mintán ≤ 2%, 10% fölött P0; jelzőszín 0 képpont | `QG-STAB-02 --sprint W03 --scenario SC-CALIB-FLY --profile CI`, záráskor D-REF is | `game/evidence/W03/QG-STAB-02/<profil>/` + öt kép |
| QG-PERF-01 | képkockaidő p50, p95, p99 üres és kalibrációs jeleneten | a 4.13 táblázat szerint | `QG-PERF-01 --sprint W03 --profile D-REF`, majd `D-MIN`, `M-REF` | `game/evidence/W03/QG-PERF-01/<profil>/` |
| W03-G1 | render-ADR eldöntve méréssel | a 13 tételes lista kitöltve mindkét útra; a választott út minden kötelező tétele teljesül D-REF és M-REF gépen | `W03-G1 --profile D-REF`, majd `D-MIN`, `M-REF` | `game/evidence/W03/W03-G1/<profil>/` + `game/docs/adr/0001-render-path.md` |
| W03-G2 | helyreállás kontextusvesztés után | 20/20 ciklus sikeres: a vesztés előtti képhez ≤ 0,5% eltérő képpont, azonos erőforrásszám; letiltott helyreállításnál hibaállapot 10 ± 0,5 s után | `W03-G2 --profile CI` | `game/evidence/W03/W03-G2/` |
| W03-G3 | célpuffer-invariáns és szivárgás átméretezésnél | 100 átméretezés és 10 képpontarány-váltás alatt 0 eltérés, változatlan erőforrásszám, ≤ 2 nyújtott képkocka egymás után | `W03-G3 --profile CI` | `game/evidence/W03/W03-G3/` |
| W03-G4 | előmelegítés | a `RENDER_READY` utáni első 60 képkocka képkockaideje mind ≤ 33 ms (D-REF); a program-, geometria- és textúraszám közben nem nő | `W03-G4 --profile D-REF` (a számlálók CI-ben is) | `game/evidence/W03/W03-G4/` |
| W03-G5 | egyetlen megjelenítő kontextus | a különböző kontextusok száma a teljes munkamenetben 1, a 20 vesztési ciklussal együtt | `W03-G5 --profile CI` | `game/evidence/W03/W03-G5/` |
| W03-G6 | a detektor önpróbája | a középre tett fekete négyzet és a 4×4-es lyuk bukik, a tiszta jelenet átmegy; a ki nem rajzolt képkocka érvénytelen, nem bukott | `W03-G6 --profile CI` | `game/evidence/W03/W03-G6/` |
| QG-STAB-04 | nem véges képpont a HDR jelenetpufferben (kalibrációs jelenet, mind az öt profil, 60 minta) | 0; a NaN-felületes önpróba bukik, és megnevezi az objektumot | `QG-STAB-04 --sprint W03 --scenario SC-CALIB-FLY --profile CI`, záráskor D-REF is | `game/evidence/W03/QG-STAB-04/<profil>/` |

A QG-PERF-01, a W03-G1 és a W03-G4, valamint a QG-STAB-02 és -04 D-REF ismétlése a tulaj gépén futtatandó; bizonyíték nélkül NOT RUN, a sprint HOLD. A CI PASS-a a QG-STAB-02 és -04 sorban csak funkcionális érvényű. A `gates.json`-ban a W03-G1 és a W03-G4 hardveres kapu: `CI` profilon PASS-t nem adhat (W01 4.8).

## 9. Nulla-regresszió ellenőrzőlista

- [ ] A W01 minden korábban PASS kapuja újrafuttatva PASS: QG-CODE-01, QG-BUILD-01, QG-STAB-01, W01-G1, W01-G2, W01-G3 (a legacy a `699b8be` óta 0 változás), W01-G4; a W01-G5, ha már PASS volt.
- [ ] A W02 minden kapuja újrafuttatva PASS: QG-SIM-01, QG-SIM-02, QG-CODE-02, QG-CODE-03, W02-G1, W02-G2, W02-G3, W02-G4.
- [ ] Az SC-DET-01 arany hash-naplója bitre változatlan.
- [ ] A ciklus allokáció-tesztje a megjelenítő bekötése után is a W02-G1 küszöbén belül van a `core` útvonalán.
- [ ] A `selftest:gates` bővült: második kontextus létrehozása, állapot-őr megkerülése, könyvtári shader szövegcseréje, `sim`-érték importja a `render` alatt, védelem nélküli `normalize` és osztás shaderben — mind hibás mintával.
- [ ] A `tools/gates.json` a 8. fejezet minden sorát tartalmazza, a küszöbökkel együtt.
- [ ] Új arany-referenciák: a kalibrációs jelenet képei profilonként. Frissítésük csak külön PR-ban.
- [ ] A legacy tiltott útvonalai a `699b8be` állapothoz képest érintetlenek (`legacy-untouched` feladat zöld).

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| A WebGPU-út a rögzített verzióban hiányos vagy instabil | késés a látvány-sprintekben | a döntési szabály a B utat teszi alapértelmezéssé; a sprintek képességet írnak elő |
| Az időmérő nem érhető el minden böngészőben | hiányos GPU-adat | „n/a" kiírás; a GPU-kapuk csak ott adhatók ki, ahol van mérés, különben a teljes képkockaidő az irányadó |
| Az arany-képek illesztőprogram-frissítésre megváltoznak | hamis regresszió | az arany-kép a GPU- és illesztőprogram-verzióval együtt tárolt; eltérő környezetben a kapu NOT RUN, nem FAIL |
| A visszaolvasás lassú | a detektor torzítja a mérést | mintavétel csak a harness-ben és igény szerint; teljesítménymérés alatt kikapcsolva |
| A tulaj mérései késnek | az ADR nem zárul | ideiglenes B út; a sprint HOLD-ban zár, a W11 belépési kapuja az ADR lezárása |
| A körbejárás öt profilon szoftveres megjelenítőn lassú | a CI kifut az időkeretből | csak a mintavételezett 60 képkocka rajzolódik ki; PR-onként a `low` profil fut, naponta mind az öt |

**Visszaállás:** a `render` és a `debug` réteg a `core` és a `sim` érintése nélkül visszavonható: a hibás PR `git revert`-je után a W01 és a W02 kapui és az SC-DET-01 hash-naplója újrafut, és változatlanul PASS. Adathiba (képpont-keret, kalibráció) az adatfájl előző változatával áll vissza. Az ADR döntése a **W11 indulásáig** fordítható meg olcsón, mert addig csak a burok és a három alap-pass függ tőle; a W11 anyagai és árnyékai már a választott útra épülnek.

## 11. Leadandók és Definition of Done

**Leadandók:** `src/render` burok, képkocka-gráf váz, `RenderWorld`; `src/debug` overlay, statisztika, detektor, NaN-őr; kalibrációs és mérőjelenet; az SC-CALIB-FLY szcenárió; teszt- és harness-szkriptek, a kapuk lépéssorai a `tools/gates.json`-ban; `data/graphics/profiles.json` (első változat) és `calibration.json`; a `stats.json` sémája; `game/docs/adr/0001-render-path.md`; `game/evidence/W03/`; három útmutató a tulajnak (ADR-mérés, arany-kép generálás, teljesítménymérés).

**Átadott felületek:** burok, újraépítő műveletek, `RENDER_READY` (W04, W09); harness, detektor, `stats.json` (W05, W08, W11–W16, W19); képkocka-gráf és render-skála (W12); mélység-leképezés (W08); képesség-jelentés (W12, W17, W19).

**Kész, ha:**

- [ ] a T-W03-01…10 lezárva, bizonyítékkal;
- [ ] QG-STAB-01, QG-STAB-02, QG-STAB-04, W03-G2, W03-G3, W03-G5, W03-G6 **PASS**;
- [ ] QG-PERF-01, W03-G1, W03-G4 és a QG-STAB-02, -04 D-REF ismétlése PASS a tulaj mérése alapján, vagy dokumentáltan NOT RUN és a sprint HOLD;
- [ ] a 7. fejezet 1–5. szintje a CI-ben zöld, a három pass önálló képi tesztjével együtt;
- [ ] a 2. fejezet R-01…R-06 tétele lezárva, vagy ADR-rel indokolva;
- [ ] a 9. fejezet listája kipipálva, az `npm run gate -- all --sprint W03` kimenete csatolva;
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
  readonly reversedDepth: boolean;
  readonly maxAnisotropy: number;
  readonly rendererName: string | null;      // null, ha a böngésző nem adja ki
  readonly gpuClass: 'software' | 'low' | 'mid' | 'high' | 'unknown';  // csak a kapufuttató ágazik rajta
}

interface TargetDesc {
  readonly format: 'rgba16f' | 'rgba8' | 'depth24' | 'depth32f';  // a W12 bővíti
  readonly base: 'output' | 'scene';   // kimeneti méret vagy jelenetméret (4.4)
  readonly scale: number;              // az alapméret hányada, (0, 1]
  readonly samples: number;
}

interface FramePass {
  readonly name: string;
  readonly inputs: readonly string[];
  readonly outputs: readonly string[];       // célpuffer-név vagy 'screen'
  readonly outputDescs: Readonly<Record<string, TargetDesc>>;
  execute(ctx: PassContext): void;   // célpuffert csak az állapot-őrön át állíthat
}

interface BlackFrameSample {
  readonly nearBlackRatioCenter: number;   // 0…1, a középső 60%-os mezőben
  readonly largestBlackRectRatio: number;  // 0…1, a teljes képhez mérve
  readonly meanLuma: number;
  readonly sentinelPixelsHdr: number;      // jelzőszín a HDR jelenetpufferben, darab
  readonly sentinelPixelsCanvas: number;   // jelzőszín a kész vásznon, darab
  readonly frameSerial: number;
  readonly valid: boolean;                 // hamis: a képkocka nem rajzolódott ki
}

interface StatsJson {
  readonly schemaVersion: number;
  readonly buildId: string;
  readonly profile: string;                // validált azonosító, nem zárt felsorolás
  readonly timingMode: 'A' | 'B' | 'C';    // 02-es fájl 3. fejezet
  readonly frames: number;
  readonly frameMs: { readonly p50: number; readonly p95: number; readonly p99: number; readonly max: number };
  readonly displayIntervalMs: { readonly p50: number; readonly p95: number; readonly p99: number };
  readonly cpuMs: { readonly sim: number; readonly renderPrep: number; readonly ui: number };
  readonly gpuMs: number | 'n/a';
  readonly passGpuMs: Readonly<Record<string, number>> | 'n/a';
  readonly drawCalls: number;  readonly triangles: number;
  readonly geometries: number; readonly textures: number; readonly programs: number;
  readonly targetBytes: number;
  readonly jsHeapBytes: number | 'n/a';
  readonly timeDebtSec: number;
  readonly prewarmMs: number | null;
}
```

### 12.2. A detektor számítása

```
0. érvényesség: a visszaolvasott képkocka-sorszám az aktuális, és a hívásszám > 0
1. a kész vászon kicsinyítése 160×90-re területátlaggal
2. fénysűrűség a megjelenítési térben (sRGB-kódolt, 0…1): 0,2126·R + 0,7152·G + 0,0722·B
3. középső mező: x ∈ [20%, 80%), y ∈ [20%, 80%) → oszlop 32…127, sor 18…71 = 5184 cella
4. közel fekete = fénysűrűség < 0,02
5. arány = közel fekete cellák / 5184; átmegy, ha ≤ 0,02 (legfeljebb 103 cella)
6. legnagyobb fekete téglalap: hisztogram-alapú „legnagyobb téglalap bináris mátrixban"
7. jelzőszín: a teljes felbontású vásznon (255, 0, 255), a HDR jelenetpufferben (4, 0, 4); pontos egyezés, darabszám
```

### 12.3. Miért kell a jelzőszín

A legacy a törlési színt sötétkékre állította, hogy a hiba „ne legyen fekete" — ettől a hiba nem szűnt meg, csak nehezebben látszott. Itt fordítva: fejlesztői buildben a törlési szín olyan szín, amely a játékban nem fordul elő, így ha bármely képkocka nem fedi le a teljes vásznat, az azonnal és gépileg kimutatható.

### 12.4. Számpéldák a felbontás-számításhoz

| CSS-méret | Képpontarány | Profil | Render-skála | Kimeneti méret | Jelenetméret |
|---|---|---|---|---|---|
| 1920×1080 | 1 | `high` | 1,0 | 1920×1080 | 1920×1080 |
| 2560×1440 | 1,5 | `high` | 1,0 | 1920×1080 | 1920×1080 |
| 2560×1440 | 1,5 | `high` | 0,7 | 1920×1080 | 1344×756 |
| 1184×666 | 2 | `high` | 1,0 | 1920×1080 | 1920×1080 |
| 1366×768 | 1,25 | `high` | 1,0 | 1707×960 | 1707×960 |
| 1280×720 | 1 | `low` | 1,0 | 1280×720 | 1280×720 |
| 1920×1080 | 1,25 | `low` | 1,0 | 1280×720 | 1280×720 |
| 915×412 | 2,625 | `mobile` | 0,6 | 1490×671 | 894×402 |
