# W14 — Autók és garázs: három hős-autó, belső tér, fényezés, sérülés-vizuál, garázs

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | Web |
| Előfeltétel | W04 (asset-pipeline, jármű-szerződés, licenc-nyilvántartás), W08 (kamera-horgonyok, invariáns), W11 (jármű-anyagok), W12 (utófeldolgozás); a sérülés-vizuálhoz W10 |
| Érintett könyvtárak | `game/assets-src/vehicles/**`, `game/data/vehicles/**`, `game/src/render/vehicle/**`, `game/src/render/garage/**`, `game/src/game/garage/**`, `game/tools/vehicle-validate/**`, `game/tests/**` |
| Tiltott területek | a legacy; valódi márka, modellnév, logó, szponzor, versenyfestés; nem terjeszthető licencű modell; második megjelenítő kontextus |
| Kapcsolódó hibák | DEF-003, DEF-024, DEF-025, DEF-028, DEF-039, DEF-046 |
| Kapcsolódó kapuk | QG-VIS-01 (jármű és nézet), QG-PERF-02 (20 autó a rajtrácson), QG-LEGAL-01, QG-STAB-02, QG-STAB-03, QG-MEM-02; sprintkapuk: W14-G1…G7 |
| Átvett elemek | a legacy csomópont-elnevezési szerződése (a W04-ben már rögzítve), a festés-zónák gondolata (alapszín, kiemelő szín, rajtszám, szponzor-helyek) |
| Közös szabályok | `plans/KOZOS_ALAP.md`, `plans/SPRINT_TERKEP.md` W14 szakasza; a kézikönyv 8. és 10. fejezete |

## 1. Cél és eredmény

**Cél:** három osztály **hős-autója** valódi részletességgel és jogtisztán — olyan modellekkel, amelyek közelről (garázs, belső nézet, rajtrács) is megállják a helyüket a célképek mellett, és amelyeket a játék bármikor, bárhol terjeszthet.

**Mérhető eredmények:**

1. Mindhárom autó átmegy a jármű-validátoron: csomópont-szerződés, LOD-lánc, háromszög-, anyag- és textúra-költségvetés (W14-G1).
2. A belső nézetben a szélvédő-zóna szabad, a kép sötét fedése a megadott sávban van, a műszerfal élő adatot mutat (W14-G2).
3. A LOD-váltás nem „pattan": a képernyőtéri hiba a küszöb alatt marad (W14-G3).
4. Húsz autó a rajtrácson a rajzolási költségvetésen belül: D-REF ≤ 350 rajzolási hívás és ≤ 2,5 millió háromszög, M-REF ≤ 150 és ≤ 0,5 millió (QG-PERF-02).
5. A garázs ugyanazt a megjelenítőt használja, mint a verseny; tíz oda-vissza váltás után nincs erőforrás-növekmény (W14-G5, QG-MEM-02).
6. Minden kiadott autó-assethez terjesztést engedő licenc-bejegyzés tartozik, valódi márka nélkül (QG-LEGAL-01).

**Nem cél:** tíznél több autó; pályák (W15, W16); menü-felület (W17 — a garázs logikája és jelenete készül el itt); motorhang (W18).

## 2. Kiinduló állapot

A legacy autói két forrásból származnak, és egyik sem adható ki a célminőségben:

- **Kódból formázott karosszéria.** Az alap-autók keresztmetszetekből „loftolt" testek: [index.html:33241] `/* ================= Autóépítés (formázott loft-karosszéria) ================= */`, az építő egyetlen hosszú függvény: [index.html:34436] `function buildCar(kind,color,accent,num,isPlayer,sponsor){`. Ebből nem lesz a célképek részletessége.
- **Letöltött, valódi márkás, nem kereskedelmi licencű modellek.** A saját nyilvántartásuk szerint: [ASSETS_LICENSES.md:12] `| Ferrari 488 GT3 | (feltöltésre vár) | VTX | Sketchfab / Vale Assetgarázsa | CC BY-NC-SA | 411 750 | 53 MB |`, és a napló ki is mondja: [ITERATION_LOG.md:147] `CC BY-NC-SA = csak nem kereskedelmi, szerzőmegjelöléssel.`. A kód mégis ezekre épít alapértelmezésként: [index.html:37268] `const DEFAULT_GLB_BY_CAT={gt3:["gt3","porsche-992-gt3r"],` (DEF-024, DEF-039).
- **A modellek nincsenek a repóban,** ezért a build nem reprodukálható: [.gitignore:3] `assets/models/vehicles/*.glb`.
- **Költségvetés nélküli geometria:** [ITERATION_LOG.md:4485] `448k-1,17M/frame mobil/low, heap ~30 MB. Forrás-játékosautó 935 036 tri`. Közben egy külön réteg mesterségesen négyszerezi a háromszögeket, a saját megjegyzése szerint részlet nélkül: [index.html:35797] `ŐSZINTE MEGJEGYZÉS: a sík felezés önmagában NEM ad új részletet` (DEF-025).
- **A belső nézet a karosszéria-héjban ül,** a láthatóságot képlet kapcsolgatja: [index.html:40411] `if (to === 1) { cockpit = e > 0.65; helmetCabin = e < 0.85; }` (DEF-003).
- **A garázs második megjelenítő kontextust nyit:** [index.html:3936] `var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: !isMobile` (DEF-028) — dupla GPU-memória és kontextusvesztés-kockázat mobilon.

**Ami átvehető:** a csomópont-elnevezési szerződés (a W04 4.4 pontja már rögzíti) és a festés-zónák gondolata. **Ami nem:** egyetlen modellfájl sem, és a letöltött modellek geometriája referenciaként sem másolható.

## 3. Hatókör

**Benne van:** beszerzési stratégia és licenc-követelmények (ADR-008); három hős-autó teljes LOD-lánccal; a jármű-szerződés kibővítése; LOD-, anyag- és textúra-költségvetés validátorral; modellezett belső tér élő műszerfallal, kormány- és pilótaanimációval, ablaktörlővel; tükrök korlátozott frissítéssel; fényezés- és matricarendszer, mezőny-változatosság; kerekek, fék-izzás, lámpák; sérülés-vizuál; távoli mezőny; garázs-jelenet egyetlen megjelenítővel; a régi modellek kivezetése.

**Nincs benne:** garázs-menü és beállító-képernyők megjelenése (W17); hangok (W18); a fizikai paraméterek hangolása (W06, W07 — itt csak a vizuális modell és a fizikai adat **egyezését** ellenőrizzük).

## 4. Műszaki specifikáció

### 4.1. A három hős-autó

| Munkanév | Osztály | Jelleg | Fizikai adat |
|---|---|---|---|
| `apx-gt3` | GT3 | orrmotoros vagy középmotoros kupé, nagy hátsó szárny, zárt kabin | a W06 GT3-paraméterkészlete |
| `apx-formula` | formula | nyitott kerekes együléses, glóriával, DRS-szel | formula-paraméterkészlet (W06, W10) |
| `apx-hyper` | hypercar | zárt prototípus, hibrid hajtás, cápauszony | hypercar-paraméterkészlet |

- A nevek **munkanevek**; a végleges fantázianevekre és a fiktív szponzor-arculatokra védjegy-ellenőrzés kell (a tulaj feladata; W14-G7 része).
- A formák **saját tervek**: egyik valódi autó sziluettjét, jellegzetes fényszóró- vagy hűtőrács-formáját sem másolják. Nyilvános műszaki adatból csak általános méretarány vehető át (tengelytáv, nyomtáv, magasság az osztály szabályai szerint).
- **Egyezés a fizikával:** a vizuális modell tengelytávja, nyomtávja, kerékátmérője és tömegközéppont-magassága a járműadat (W06) értékeitől legfeljebb 1 cm-rel térhet el — a validátor ellenőrzi, hogy a kerék ne „lógjon ki" és a kocsi ne lebegjen.

### 4.2. Beszerzési stratégia (ADR-008)

| Út | Előny | Kockázat | Feltétel |
|---|---|---|---|
| A. Megbízásos modellezés teljes jogátruházással | pontosan a szerződésre és a költségvetésre készül; jogilag a legtisztább | költség és átfutás | írásos jogátruházás; a forrásfájlok (Blender) átadása |
| B. Vásárolt készmodell | gyors | sok licenc tiltja a kinyerhető formában való terjesztést (webes játéknál a fájl letölthető!) vagy a valódi márkát | a licenc kifejezetten engedje a webes játékban való terjesztést; fiktív dizájn |
| C. Saját modellezés Blenderben | teljes kontroll | sok munkaóra, szaktudás | a W04 pipeline és e sprint szerződése |
| D. Szabad licencű (CC0, CC BY) modell | olcsó | ritkán éri el a célminőséget | CC BY esetén szerzőmegjelölés a stáblistán |

Az ADR rögzíti autónként a választott utat, a forrást, a licenc szövegének másolatát és a költséget. **Kizárt:** CC BY-NC és CC BY-NC-SA, „csak szerkesztőségi felhasználásra" jelölésű, valamint ismeretlen licencű forrás. A legacy letöltött modelljei a W04 karanténjában maradnak, és a kiadott buildbe semmilyen formában nem kerülnek.

### 4.3. LOD- és költségvetés

| Szint | Háromszög | Anyaghely | Használat |
|---|---|---|---|
| LOD0 | 150–300 ezer (belső térrel) | ≤ 12 | garázs; a játékos autója közelről; belső nézet |
| LOD1 | kb. 60 ezer | ≤ 6 | a játékos autója követő nézetben; a legközelebbi ellenfelek |
| LOD2 | kb. 15 ezer | ≤ 3 | középtávoli mezőny |
| LOD3 | kb. 3 ezer | 1 | távoli mezőny |
| Árnyék-LOD | az aktuális szintnél eggyel durvább | — | árnyék-kaszkádok |

**Textúrák autónként:** karosszéria-készlet (alapszín, normál, ORM) D-REF-en 4096², mobilon 2048²; belső tér 2048² (mobilon 1024²); kerekek 1024²; fényezés-maszk 2048². A mezőny autói a hős-autók készleteit **megosztva** használják kisebb felbontáson. Felső korlátok: egy hős-autó GPU-memóriája asztali gépen ≤ 96 MB, a húszautós mezőny összesen ≤ 400 MB; mobilon összesen ≤ 120 MB.

**A rajtrács számvetése (D-REF):** a játékos autója LOD0 (kb. 250 ezer) + 3 autó LOD1 (180 ezer) + 8 autó LOD2 (120 ezer) + 8 autó LOD3 (24 ezer) ≈ 575 ezer háromszög, kb. 90 rajzolási hívás; az árnyék-menetben további kb. 40 hívás. A környezetnek így a 2,5 milliós és 350 hívásos keretből bőven marad hely. **M-REF:** minden szint eggyel durvább (a játékos LOD1), ≈ 155 ezer háromszög, kb. 50 hívás.

**LOD-választás:** képernyőtéri méret alapján (a határoló gömb vetülete), hiszterézissel; a játékos autója belső nézetben és a garázsban mindig LOD0. A váltás mintázott átúsztatással történik (2–3 képkocka), hogy ne pattanjon.

**Tiltott:** a háromszögszám mesterséges növelése, amely nem ad látható részletet — a költségvetés felső korlát, nem cél.

### 4.4. A jármű-szerződés kibővítése

A W04 4.4 kötelező csomópontjai (`Body`, `Wheel_FL…RR`, `SteeringWheel`, `Cam_Cockpit`) mellé a hős-autóknál **kötelező**:

| Csomópont | Szerep | Szabály |
|---|---|---|
| `Hub_FL`, `Hub_FR` | kormányzási forgáspont | függőleges tengely a kerék középsíkjában |
| `Caliper_*`, `BrakeDisc_*` | féknyereg (nem forog), tárcsa (a kerékkel forog) | a tárcsa anyaga izzás-bemenettel |
| `Wing_Rear`, `DRS_Flap` | hátsó szárny, nyitható lap (formula) | a lap zsanértengelye a csomópont helyi X tengelye |
| `Wiper_L`, `Wiper_R` | ablaktörlő (zárt kabinnál) | forgáspont a tengelynél |
| `Light_Head_*`, `Light_Tail_*`, `Light_Rain` | lámpák világító anyaggal | fénykúp-horgony a fényszóróknál |
| `Exhaust_*` | részecske- és hanghorgony | — |
| `Mirror_L`, `Mirror_R`, `Mirror_C` | tükörlap | sík felület, normálisa hátrafelé |
| `Dash_Screen` | műszerfal-kijelző | 0–1 UV-jű négyszög a műszer-textúrához |
| `Driver_Head`, `Driver_Hands` | pilóta | a kéz a kormánnyal mozog |
| `Cam_Hood`, `Cam_TCam`, `Cam_NearChase` | kamera-horgonyok (W08) | a validátor ellenőrzi a szabad rálátást |
| `Collision_Hull` | egyszerű ütközőtest | a W06 dobozához illesztve |

Tengelyek a W04 4.2 szerint: Y felfelé, előre a helyi −Z, jobbra +X; 1 egység = 1 méter. A forgáspontok a tényleges forgástengelyen vannak — a validátor a kerék forgáspontjának és a kerékgeometria középpontjának eltérését 2 mm-es tűréssel ellenőrzi.

### 4.5. Belső tér

- **Valódi geometria** LOD0-ban: műszerfal, kormány, ülés, bukókeret vagy glória, A-oszlopok, tetőkeret, ajtópanelek. Vágósík és láthatóság-trükk nincs (W08 4.5).
- **Szélvédő-kúp:** a `Cam_Cockpit` horgonyból vízszintesen ±20°, függőlegesen −5°…+12° tartományban a saját autó geometriája nem takar, a bejelentett elemek (műszerfal felső éle, kormány felső íve, glória) kivételével.
- **Sötét fedés:** a belső nézet képén a saját autó által takart terület aránya **25–45%** (zárt kabin) illetve **10–30%** (formula). Ennél több fedés rossz kilátást, kevesebb hiányzó belső teret jelez — mindkettő hiba.
- **Élő műszerfal:** a `Dash_Screen` textúrája a szimuláció pillanatképéből (sebesség, fokozat, fordulat, váltófény, körszámláló, delta, figyelmeztetések) legfeljebb 15 Hz-en frissül; a rajzolás egy kis célpufferbe történik a meglévő megjelenítővel. A kijelzett értékek a HUD-dal (W17) azonos forrásból jönnek.
- **Animáció:** a kormány a tényleges kerékszöggel arányosan forog (az áttétel a járműadatból); a pilóta keze a kormányon marad; a sisak a gyorsulásokkal enyhén mozog; az ablaktörlő esőben söpör, és a szélvédő-effekt (W13) maszkját törli.

### 4.6. Tükrök

- Legfeljebb három tükör; frissítés **körbeforgó ütemezéssel**: képkockánként legfeljebb egy tükör, kis felbontáson (magas profil: 512×256; közepes: 256×128), egyszerűsített menetben (LOD-eltolás +1, árnyék és utófeldolgozás nélkül, a távolsík 150 m).
- Alacsony és mobil profilon a tükör a környezeti szondát mutatja (nincs külön renderelés).
- Költségkeret: ≤ 0,8 ms képkockánként D-REF-en; a tükör csak belső nézetben aktív.

### 4.7. Fényezés és mezőny-változatosság

- **Fényezés-leírás (adat):** alapszín, kiemelő szín, fémes és lakk-paraméterek, mintázat-azonosító (a maszk-textúra csatornái jelölik ki a zónákat), rajtszám, szponzor-matricák helyei és azonosítói.
- **Megvalósítás:** a W11 fényezés-anyaga a maszk csatornái szerint színez; a rajtszám és a matricák egy autónkénti kis atlaszból kerülnek fel (betöltéskor egyszer összeállítva, nem képkockánként).
- **Anyag-hozzárendelés:** a modell anyaghelyei az offline láncban, név szerinti kézi táblával kapnak mesteranyagot (W11). Futásidejű, névminta alapú osztályozás és anyagtípus-átalakítás nincs: a legacy fekete téglalapja pontosan itt keletkezett (DEF-046), a karbon- és felni-anyag hiányos átalakításából. Ismeretlen anyaghely a validátor hibája.
- **Fiktív szponzorok:** saját készítésű logókészlet (legalább 12), licenc-bejegyzéssel; valódi cégnév vagy logó nem szerepelhet.
- **Mezőny:** legalább 10 fényezés osztályonként; a húszautós rajtrácson nincs két azonos színpárosítás és rajtszám; a fényezés a mezőny-leíró adatból jön (a W09 munkamenet-beállításának része), seedelt kiosztással.

### 4.8. Kerekek, fék, lámpák

- A kerék a szimuláció szögsebességével forog (interpolált szöggel); nagy fordulaton a küllők helyett elmosott keréktárcsa-változat látszik (két LOD-állapot közti átúsztatás) — a mozgáselmosás (W12) mellett sem villódzik.
- A gumi oldalfala a keverék jelölésével (a W10 keverék-adatából); a kopás a futófelület textúra-keverésén látszik.
- A féktárcsa izzása a W10 fékhőmérsékletéből; a féklámpa a fékparancsból; az esőlámpa a W13 jelzéséből.
- A fényszórók világító felülete és fénykúpja a W11 4.4 szerint.

### 4.9. Sérülés-vizuál

A W10 három részrendszerének szintjei (0–3) vezérlik:

| Részrendszer | 1. szint | 2. szint | 3. szint |
|---|---|---|---|
| Aerodinamika | karcok, horpadás-normál | megrepedt, elmozdult elem (első szárny véglap, diffúzor) | hiányzó elem (leváló rész) |
| Futómű | — | láthatóan elállt kerék (összetartás) | erősen elállt kerék |
| Motor/hűtés | — | enyhe füst | sűrű füst |

Megvalósítás: zónánkénti karc- és horpadás-maszk az anyagban (az ütközés helye szerint); leválasztható elemek külön csomópontként, amelyek a 3. szinten eltűnnek (egy rövid életű, egyszerű törmelék-részecske kíséretében — nem fizikai test). Valós idejű hálódeformáció nincs.

### 4.10. Távoli mezőny

LOD3 egy rajzolási hívással autónként; azonos típusú autók példányosítva, a fényezés példányonkénti paraméterként. 150 m fölött a belső tér, a tükrök, a pilóta-animáció és a kerékforgás-részletek kikapcsolnak (a LOD része, nem futásidejű kapcsoló).

### 4.11. Garázs

- **Egy megjelenítő:** a garázs a játék megjelenítőjének egy jelenete (a W02 állapotgépének `Menu` állapotán belül), saját erőforrás-hatókörrel. Második kontextus nincs.
- **Jelenet:** stúdió-HDRI (licencelt), semleges padló lágy tükröződéssel, három pontfény-jellegű kiemelés; forgóasztal; a kamera keringése ütközés-korláttal (a W08 szabad kamerájának szabálya: nem megy a kocsiba).
- **Működés:** autóváltáskor az előző autó erőforrásai felszabadulnak, az új a W04 betöltőjével, időszeletelve érkezik; közben a kép nem áll meg (helykitöltő sziluett), és nincs 50 ms-nál hosszabb főszál-blokk.
- **Előnézet:** a fényezés-választás azonnal látszik; a belső nézet a garázsból is megnyitható.
- **Költség:** a garázs a profil képkockaidő-keretén belül fut (egy autó LOD0-ban, teljes utófeldolgozással).

### 4.12. A régi modellek kivezetése

A `game/` buildjében a legacy modell-azonosítók és a valódi márkanevek sehol nem szerepelhetnek: sem kódban, sem adatban, sem a felületen. A `selftest:gates` tiltott-szó listája (márka- és modellnevek) a build részeként fut.

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. Modell csak licenc-bejegyzéssel és a validátoron át kerülhet a játékba. Valódi márka, modellnév, logó tilos. A költségvetés felső korlát. Látvány- és teljesítményállítás csak valódi GPU-n mért adatból.

**T-W14-01 — Beszerzési ADR és licenc-nyilvántartás**
Cél: 4.2. Lépések: autónként a választott út; a licenc-szövegek másolata a nyilvántartásba; védjegy-ellenőrzési lista a tulajnak; tiltott-szó lista. Elfogadás: W14-G7; a QG-LEGAL-01 ellenőrzője zöld.

**T-W14-02 — Kibővített szerződés és jármű-validátor**
Cél: 4.3 és 4.4. Lépések: a W04 validátorának bővítése az új csomópontokkal, forgáspont-tűréssel, LOD-, anyag- és textúra-korlátokkal, a fizikai adattal való egyezéssel, a szélvédő-kúp és a kamera-horgonyok ellenőrzésével. Elfogadás: minden szabályra megfelelő és sértő minta; a mintaautó (W04) átmegy vagy dokumentáltan mentesül.

**T-W14-03 — `apx-gt3` a teljes láncon**
Cél: az első hős-autó. Lépések: forrásmodell a szerződés szerint; négy LOD; textúrakészletek; belső tér; a validátor futtatása; bekötés a járműadathoz. Elfogadás: W14-G1 és QG-STAB-04 erre az autóra; arany-képek a kalibrációs jelenetben nyolc irányból.

**T-W14-04 — `apx-formula` és `apx-hyper`**
Cél: a másik két hős-autó ugyanazon a láncon. Lépések: mint a T-W14-03; a formulánál `DRS_Flap` és glória; a hypercarnál hibrid-kijelzés a műszerfalon. Elfogadás: W14-G1 mindkettőre.

**T-W14-05 — Belső tér: műszerfal, animációk**
Cél: 4.5. Lépések: műszer-textúra célpufferbe a pillanatképből; kormány-, kéz- és sisakmozgás; ablaktörlő a W13 maszkkal. Elfogadás: W14-G2; a műszerfal értékei egyeznek a HUD-adatszerződéssel (teszt).

**T-W14-06 — Tükrök**
Cél: 4.6. Lépések: körbeforgó ütemező a képkocka-gráfban; egyszerűsített menet; szonda-tartalék. Elfogadás: a költség a kereten belül; a tükörkép iránya helyes (próba-jelenet jelölőkkel bal és jobb oldalon).

**T-W14-07 — Fényezés, matricák, mezőny**
Cél: 4.7. Lépések: fényezés-séma; maszk-alapú színezés; matrica-atlasz betöltéskor; fiktív szponzor-készlet; seedelt kiosztás. Elfogadás: W14-G6; a rajtrácson nincs ismétlődő színpár és rajtszám.

**T-W14-08 — Kerekek, fék-izzás, lámpák**
Cél: 4.8. Lépések: forgás az interpolált szögből; elmosott keréktárcsa; keverék-jelölés; izzás; lámpák bekötése. Elfogadás: a kerék szögsebessége megegyezik a szimulációéval (teszt); 300 km/h-nál nincs „visszafelé forgó" küllő.

**T-W14-09 — Sérülés-vizuál**
Cél: 4.9. Lépések: zónamaszkok; leválasztható elemek; füst-kibocsátó; bekötés a W10 állapotához. Elfogadás: a W10 SC-DMG szcenáriójában a látvány szintenként változik; javítás után visszaáll.

**T-W14-10 — LOD-választás, távoli mezőny, rajtrács-mérés**
Cél: 4.3 választása és 4.10. Lépések: képernyőtéri LOD-választó hiszterézissel és átúsztatással; példányosítás; LOD-hiba mérő; a húszautós rajtrács mérése. Elfogadás: W14-G3, QG-PERF-02.

**T-W14-11 — Garázs**
Cél: 4.11. Lépések: jelenet és világítás; forgóasztal és keringő kamera; autóváltás erőforrás-hatókörrel; fényezés-előnézet. Elfogadás: W14-G5; tíz autóváltás szivárgás nélkül.

**T-W14-12 — Kivezetés és záró ellenőrzés**
Cél: 4.12 és a kapuk bizonyítékai. Lépések: tiltott-szó ellenőrzés; kamera-invariáns és körbejárás mindhárom autóval; pontozólap a „jármű" és „nézet" szempontra. Elfogadás: QG-STAB-02, QG-STAB-03, QG-VIS-01 (jármű és nézet).

## 6. Kódminőségi elvárások

- Az autók **adatok**: a kódban nincs autó-specifikus ág („ha GT3, akkor…"); az eltérést a járműadat, a szerződés csomópontjai és az anyagparaméterek hordozzák.
- A csomópontok feloldása betöltéskor egyszer történik, típusos hivatkozásokba; futás közben nincs név szerinti keresés.
- A műszerfal, a tükrök és a fényezés-atlasz erőforrás-hatókörön át jönnek létre (W02), és az autóval együtt szabadulnak fel.
- A validátor szabályai egyenként tesztelt tiszta függvények; a hibaüzenet megnevezi a csomópontot, a mért értéket és a korlátot.
- A forrásmodellek (Blender) a repó nagyfájl-tárában vagy a tartalom-tárolóban (W04) verziózottak; a kiadott GLB mindig a forrásból újragenerálható.

## 7. Tesztterv

**1. Statikus:** típus, lint; fényezés- és járműadat-sémák; licenc-ellenőrzés; tiltott-szó lista.

**2. Egységtesztek**
- Validátor: hiányzó csomópont; eltolt forgáspont; túl sok anyaghely; túl nagy textúra; a fizikai adattól eltérő tengelytáv; takart szélvédő-kúp; a karosszérián belüli `Cam_NearChase`.
- LOD-választó: küszöbök, hiszterézis, a játékos autójának kivétele.
- Fényezés-kiosztás: seedelt, ismétlődés nélküli; kevés fényezésnél jól definiált hiba.
- Műszerfal-formázók: sebesség, fokozat, váltófény-küszöbök.
- Tükör-ütemező: képkockánként legfeljebb egy tükör.

**3. Determinisztikus szcenáriók:** a szimuláció hash-ei az új autókkal a W06–W10 arany-referenciáival egyeznek (a vizuális modell nem hat a fizikára).

**4. Integráció:** garázs ↔ verseny váltás; autóváltás közbeni megszakítás (új választás a betöltés alatt) — a generáció-jelölő (W02) kiszűri az elavult betöltést.

**5. Böngészős füstteszt (CI, funkcionális):** mindhárom autó megjelenik a garázsban és a rajtrácson; minden kameramód; konzolhiba nincs.

**6. Képernyős és teljesítményteszt (D-REF, M-REF)**
- Arany-képek autónként: nyolc külső irány, belső nézet, műszerfal közelről, három fényezés.
- Belső nézet: sötét fedés aránya; szélvédő-kúp.
- LOD-hiba: a váltási távolságokon készített képpárok eltérése.
- Rajtrács: rajzolási hívások, háromszögek, képkockaidő 20 autóval; GPU-memória autónként.
- Garázs: képkockaidő; autóváltás alatti leghosszabb képkocka.

**7. Kézi próba (a tulaj):** a három autó megtekintése a garázsban és a pályán minden nézetben; pontozás a „jármű" és a „nézet" szempontra (0–3) egy-egy konkrét jó és hibás részlettel; összevetés a célképekkel (belső nézet, kerekek, fényezés tükröződése).

## 8. QA-kapuk

**Belépési kapuk:** W04, W08, W11, W12 kilépési kapui.

**Kilépési kapuk:**

| Kapu | Mérőszám | Küszöb | Mérés | Bizonyíték |
|---|---|---|---|---|
| QG-VIS-01 (jármű és nézet) | pontozólap két szempontja mindhárom autóra | ≥ 2, kizáró ok nélkül | a tulaj pontozza a futó buildből | `evidence/W14/QG-VIS-01/` |
| QG-PERF-02 | 20 autó a rajtrácson | D-REF ≤ 350 hívás, ≤ 2,5 M háromszög; M-REF ≤ 150 hívás, ≤ 0,5 M háromszög | teljesítmény-harness | `evidence/W14/QG-PERF-02/` |
| QG-LEGAL-01 | licenc-nyilvántartás | minden autó-assethez terjesztést engedő bejegyzés; valódi márka 0 | `npm run gate -- QG-LEGAL-01` | `evidence/W14/QG-LEGAL-01/` |
| QG-STAB-02 / QG-STAB-03 | fekete-kép detektor és kamera-invariáns mindhárom autóval, minden nézetben | a globális küszöbök | körbejáró és fuzz-harness | `evidence/W14/QG-STAB/` |
| QG-MEM-02 | 10 autóváltás és 10 garázs ↔ verseny váltás | heap-növekmény ≤ 5 MB; erőforrásszám változatlan | szivárgás-teszt | `evidence/W14/QG-MEM-02/` |
| W14-G1 | jármű-validátor | 0 hiba mindhárom autón | `npm run vehicles:validate` | `evidence/W14/W14-G1/` |
| QG-STAB-04 | nem véges képpont autónként, LOD-onként, nyolc irányból, követő és belső nézetből, minden profilon | 0 | böngészős teszt; D-REF ismétlés | `evidence/W14/QG-STAB-04/` |
| W14-G2 | belső nézet | a szélvédő-kúp szabad; sötét fedés 25–45% (zárt) / 10–30% (formula); a műszerfal élő | képelemzés + teszt | `evidence/W14/W14-G2/` |
| W14-G3 | LOD-váltás | a váltási képpárok eltérése a rögzített küszöb alatt; nincs látható pattanás 60 FPS-es felvételen | mérő-szkript, D-REF | `evidence/W14/W14-G3/` |
| W14-G4 | költségvetés autónként | háromszög, anyaghely, textúra és GPU-memória a 4.3 korlátain belül | validátor + mérés | `evidence/W14/W14-G4/` |
| W14-G5 | garázs | egy megjelenítő kontextus (teszt számolja); autóváltás alatt nincs 50 ms-nál hosszabb képkocka | füstteszt + D-REF | `evidence/W14/W14-G5/` |
| W14-G6 | mezőny-változatosság | a rajtrácson 0 ismétlődő színpár és rajtszám | egységteszt | `evidence/W14/W14-G6/` |
| W14-G7 | jogi lezárás | ADR-008 autónként; védjegy-ellenőrzés a tulaj jóváhagyásával; tiltott-szó találat 0 | ellenőrzőlista | `docs/adr/0008-vehicle-sourcing.md` |

## 9. Nulla-regresszió ellenőrzőlista

- [ ] W01–W13 kapui újrafuttatva PASS; a szimulációs arany-hash-ek változatlanok.
- [ ] A kamera-invariáns fuzz-tesztje (QG-STAB-03) mindhárom új autóval, mind a négy állvánnyal PASS — a tiltott térfogat és a horgonyok autónként érvényesek.
- [ ] A W08-G1 öt helyzete mindhárom autóval PASS.
- [ ] A W11 és W12 arany-képei a mintaautóval változatlanok; az új autók arany-képei külön rögzítve.
- [ ] A QG-PERF-01 a kontrollpályán a hős-autókkal is PASS (a mintaautó helyett).
- [ ] A legrosszabb eset (W13) a hős-autókkal újramérve.
- [ ] A `selftest:gates` bővült: tiltott márkanév; második megjelenítő létrehozása; név szerinti csomópont-keresés a képkocka-ciklusban.
- [ ] A legacy tiltott útvonalai érintetlenek.

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| A három hős-autó beszerzése költséges vagy lassú | csúszik a sprint | az autók egyenként zárhatók; a sprint az első autóval (GT3) részlegesen lezárható, a másik kettő kapuja addig NOT RUN |
| A vásárolt modell licence nem engedi a webes terjesztést | jogi kockázat | a licenc-szöveg elolvasása és másolata az ADR-ben **vásárlás előtt**; kétség esetén írásos megerősítés az eladótól |
| A fiktív forma túl közel áll egy valódi autóhoz | arculati vagy jogi kifogás | saját formaterv; a tulaj jóváhagyása; védjegy-ellenőrzés |
| A belső tér költsége mobilon | QG-PERF bukás | mobilon a játékos autója LOD1 egyszerűsített belső térrel; tükrök szondából |
| A tükrök költsége | képkockaidő-többlet | körbeforgó frissítés; egyszerűsített menet; profilból kikapcsolható |
| A sérülés-vizuál elvárása „valódi törés" | hatókör-növekedés | a leválasztható elemek és maszkok a vállalt szint; hálódeformáció külön ADR |

**Visszaállás:** az autók adatok; egy hibás autó a mezőny-leíróból és a garázs-listából kivehető, a mintaautó (W04) pedig mindig rendelkezésre áll tartalékként — de kiadni csak a kapukon átment autót lehet.

## 11. Leadandók és Definition of Done

**Leadandók:** három hős-autó forrásfájlokkal és négy LOD-dal; textúrakészletek; fiktív szponzor- és fényezéskészlet; kibővített validátor; belső tér, tükrök, fényezés, sérülés-vizuál megvalósítása; LOD-választó; garázs-jelenet; ADR-008; licenc-bejegyzések; arany-képek; `evidence/W14/`.

**Kész, ha:**

- [ ] a T-W14-01…12 lezárva, bizonyítékkal;
- [ ] QG-LEGAL-01, QG-MEM-02, QG-STAB-03, QG-STAB-04, W14-G1, W14-G4, W14-G6, W14-G7 **PASS**;
- [ ] QG-VIS-01 (jármű és nézet), QG-PERF-02, QG-STAB-02, W14-G2, W14-G3, W14-G5 PASS a tulaj D-REF/M-REF mérésével és pontozásával, vagy dokumentáltan NOT RUN és a sprint HOLD;
- [ ] a 9. fejezet listája kipipálva;
- [ ] a `plans/README.md` állapottáblája frissítve.

## 12. Függelék

### 12.1. Típusvázlatok

```ts
interface VehicleVisualSpec {
  readonly id: 'apx-gt3' | 'apx-formula' | 'apx-hyper';
  readonly lods: readonly [LodAsset, LodAsset, LodAsset, LodAsset];
  readonly anchors: CarAnchors;                 // betöltéskor feloldott csomópontok
  readonly cockpit: { readonly occlusionBand: readonly [number, number]; };
  readonly steeringRatio: number;               // kormánykerék-szög / kerékszög
}

interface Livery {
  readonly id: string;
  readonly base: ColorLinear; readonly accent: ColorLinear;
  readonly metallic: number; readonly clearcoatRoughness: number;
  readonly patternId: string;
  readonly number: number;
  readonly sponsors: readonly { slot: string; logoId: string }[];
}

interface DamageVisualState { aero: 0 | 1 | 2 | 3; suspension: 0 | 1 | 2 | 3; engine: 0 | 1 | 2 | 3; hitZones: number; }

interface MirrorScheduler { /** Képkockánként legfeljebb egy tükröt ad vissza frissítésre. */ next(frameIndex: number): 'L' | 'R' | 'C' | null; }
```

### 12.2. A pontozólap két szempontja ebben a sprintben

| Szempont | Mit nézünk | 2-es („vállalható") szint |
|---|---|---|
| Jármű | arányok, élek és illesztések, kerekek és fékek, anyagok megkülönböztethetősége, fényezés tükröződése | közelről sincs szögletes sziluett; a kerék, a fék és a gumi külön anyag; a fényezésen valódi tükörkép |
| Nézet | belső tér hitelessége, kilátás, műszerfal olvashatósága, kormány- és kézmozgás | a kilátás szabad, a műszerek olvashatók, nincs átlógó vagy hiányzó geometria |

Kizáró okok: valódi márka vagy logó; a kamera a karosszériában; lebegő vagy talajba süllyedő kerék; hiányzó LOD (távolból eltűnő autó).

### 12.3. A legacy megfelelői

| Legacy megoldás | Új megoldás |
|---|---|
| kódból loftolt karosszéria | modellezett hős-autók négy LOD-dal |
| valódi márkás, nem kereskedelmi licencű letöltött modellek | fiktív márkák, terjeszthető licenc, ADR és nyilvántartás |
| a modellfájlok a repón kívül | tartalom-tároló zárolt hash-ekkel (W04) |
| 935 ezer háromszöges forrásautó költségvetés nélkül | 150–300 ezres LOD0, validált lánc |
| mesterséges háromszög-négyszerezés | a költségvetés felső korlát; részlet nélküli finomítás tilos |
| belső nézet vágósíkkal a héjban | valódi belső tér, validált szélvédő-kúp és fedési sáv |
| garázs második megjelenítő kontextussal | egy megjelenítő, saját jelenet és erőforrás-hatókör |
