# W14 — Autók és garázs: három hős-autó, belső tér, fényezés, sérülés-vizuál, garázs

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | Web |
| Előfeltétel | W04 (asset-pipeline, jármű-szerződés, licenc-nyilvántartás), W08 (kamera-horgonyok, invariáns), W11 (jármű-anyagok), W12 (utófeldolgozás, profilok); a sérülés-vizuálhoz és a többi W10-adathoz (fékhő, keverék, kopás) W10. A W13 nem előfeltétel: ha később zárul, a szélvédő-maszk és a „nedves pálya" jelzés bekötése ott fejeződik be (4.13) |
| Érintett könyvtárak | `game/assets-src/car/**`, `game/assets-src/texture-set/**` (matrica- és számatlasz), `game/assets-src/hdri/**` és `game/assets-src/prop/**` (garázs), `game/data/vehicles/**`, `game/schemas/**`, `game/src/render/vehicle/**`, `game/src/render/garage/**`, `game/src/game/garage/**`, `game/tools/vehicle-validate/**`, `game/tools/gates.json` (csak a W14 sorai), `game/docs/adr/**` (ADR-008), `game/tests/**`, `game/evidence/W14/**` |
| Tiltott területek | a legacy (alapvonal: `699b8be`); `game/src/sim/**` és `game/data/cars/**` (csak olvasva: eltérésnél a modell igazodik az adathoz); valódi márka, modellnév, logó, szponzor, versenyfestés; nem terjeszthető licencű modell; futásidejű atlasz-sütés és hálóösszevonás; második megjelenítő kontextus |
| Kapcsolódó hibák | DEF-003, DEF-024, DEF-025, DEF-028, DEF-039, DEF-046 |
| Kapcsolódó kapuk | QG-VIS-01 (jármű és nézet), QG-PERF-02 (20 autó a rajtrácson), QG-LEGAL-01, QG-STAB-02, QG-STAB-03, QG-STAB-04, QG-MEM-02; sprintkapuk: W14-G1…G7 |
| Átvett elemek | RE-010: a legacy csomópont-elnevezési szerződése (a W04-ben már rögzítve); RE-026: a festés-zónák gondolata (alapszín, kiemelő szín, rajtszám, szponzor-helyek); RE-008: tíz fiktív táblanév, védjegy-ellenőrzésig HOLD; tanulságként RE-034 (külön `Interior`). Kizárva: RE-058 (karantén), RE-067 (futásidejű összevonás), RE-072 (formázott karosszéria) |
| Közös szabályok | `plans/KOZOS_ALAP.md`, `plans/SPRINT_TERKEP.md` W14 szakasza; a kézikönyv 8. és 10. fejezete |

## 1. Cél és eredmény

**Cél:** három osztály **hős-autója** valódi részletességgel és jogtisztán — olyan modellekkel, amelyek közelről (garázs, belső nézet, rajtrács) is megállják a helyüket a célképek mellett, és amelyeket a játék bármikor, bárhol terjeszthet.

**Mérhető eredmények:**

1. Mindhárom autó átmegy a jármű-validátoron: csomópont-szerződés, LOD-lánc, háromszög-, anyag- és textúra-költségvetés (W14-G1).
2. A belső nézetben a szélvédő-kúp szabad, a sötét fedés a kilátási mezőben (4.5) a megadott sávban van, a műszerfal a pillanatkép értékeit mutatja (W14-G2).
3. A LOD-váltás nem „pattan": a sziluett eltérése ≤ 2 képpont, az átmenet 0,20 s-os átúsztatás (W14-G3).
4. Húsz autó a rajtrácson a rajzolási költségvetésen belül, minden menetet együtt számolva: D-REF ≤ 350 rajzolási hívás és ≤ 2,5 millió háromszög, D-MIN ≤ 250 és ≤ 1,0 millió, M-REF ≤ 150 és ≤ 0,5 millió (QG-PERF-02).
5. A garázs ugyanazt a megjelenítőt használja, mint a verseny; tíz oda-vissza váltás után nincs erőforrás-növekmény (W14-G5, QG-MEM-02).
6. Minden kiadott autó-assethez terjesztést engedő licenc-bejegyzés tartozik, valódi márka nélkül (QG-LEGAL-01).

**Nem cél:** háromnál több hős-autó; pályák (W15, W16); menü-felület (W17 — a garázs logikája és jelenete készül el itt); motorhang (W18).

## 2. Kiinduló állapot

### 2.1. A legacy

A legacy autói két forrásból származnak, és egyik sem adható ki a célminőségben:

- **Kódból formázott karosszéria.** Az alap-autók keresztmetszetekből „loftolt" testek: [index.html:33241] `/* ================= Autóépítés (formázott loft-karosszéria) ================= */`, az építő egyetlen, 406 soros függvény: [index.html:34436] `function buildCar(kind,color,accent,num,isPlayer,sponsor){`. Ebből nem lesz a célképek részletessége (RE-072).
- **Letöltött, valódi márkás modellek, vegyes licenccel** (DEF-024, DEF-039). A leltár 78 modelljéből 63 CC BY, 5 CC BY-NC-SA, 10 ismeretlen licencű (RE-058). A saját nyilvántartás a forma-autókról: [ASSETS_LICENSES.md:33] `**Licenc: ismeretlen** — a fájlokhoz nem tartozott licencadat.`; ugyanazt a GT3-modellt pedig két sorban, két eltérő licenccel tartja nyilván: [ASSETS_LICENSES.md:11] `CC BY-NC-SA (ellenőrzendő)`, illetve [ASSETS_LICENSES.md:64] `| CC BY | uid b76c9b2ae2d548c3869426eac4ab8a19 |`. A kizárás oka ezért a valódi márka **és** a hiányzó vagy tisztázatlan terjesztési jog, nem általában a „nem kereskedelmi licenc"; a CC BY a fájlra szól, a márkára nem. A játék alapértelmezésként mégis ezekre épít: [index.html:37268] `const DEFAULT_GLB_BY_CAT={gt3:["gt3","porsche-992-gt3r"],`.
- **A modellek nincsenek a repóban,** ezért a build nem reprodukálható: [.gitignore:3] `assets/models/vehicles/*.glb`.
- **Költségvetés helyett hiúsági mérőszám** (DEF-025). A napló szerint [ITERATION_LOG.md:4485] `Forrás-játékosautó 935 036 tri`, [ITERATION_LOG.md:4486] `(cél >=2M) külön`. Ez a szám nem a letöltött modell mérete, hanem a mesterséges négyszerezés kimenete: [ITERATION_LOG.md:1340] `233 759 → 935 036 tri pontosan 4,000×`. A réteg saját megjegyzése szerint részlet nélkül: [index.html:35797] `ŐSZINTE MEGJEGYZÉS: a sík felezés önmagában NEM ad új részletet`. Az auditált állapotban már csak URL-kapcsolóra fut ([index.html:35812] `enabled:/tri4x=(1|high|pn|lod)/.test(q)`), de a kódban benne maradt.
- **A belső nézet két egymásra rakott megoldás** (DEF-003). A letöltött modelleknek nincs belső terük ([index.html:38673] `GLB-nek nincs cockpitja -> builtin overlay`), ezért a kód a formázott autó kormányát és műszerfalát teszi a héjba; a kilátást vágósík adja ([index.html:41608] `cockpitban szem elé 0,42 m-ig`), a láthatóságot képlet kapcsolgatja: [index.html:40411] `if (to === 1) { cockpit = e > 0.65; helmetCabin = e < 0.85; }`. A „tükör" egyszínű lap: [index.html:41695] `const mirrorGlass = new THREE.MeshBasicMaterial({ color: 0x9fc4d8`.
- **A garázs második megjelenítő kontextust nyit** (DEF-028): [index.html:3936] `var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: !isMobile`. A garázs elhagyásakor csak leáll, nem szabadul fel ([index.html:43005] `if(id!=="scr-garage"&&garageScene)garageScene.stop();`), tehát az első megnyitás után a verseny alatt is két kontextus él: többlet GPU-memória és kontextusvesztés-kockázat mobilon.

**Ami átvehető:** a csomópont-elnevezési szerződés (a W04 4.4 pontja már rögzíti) és a festés-zónák gondolata. **Ami nem:** egyetlen modellfájl sem, és a letöltött modellek geometriája referenciaként sem másolható.

### 2.2. Az új váz állapota (`main`, `699b8be`)

W14-kód és -adat még nincs: hiányzik a `game/data/vehicles/`, a `game/src/render/vehicle/`, a `game/src/render/garage/`, és nincs hős-autó. A meglévő elemek közül négy érinti a sprintet (2026-12-22-i olvasat, nem kapu-ítélet):

| # | Megfigyelés | Teendő |
|---|---|---|
| V-01 | A `car-sample-grey` mintaautó egyetlen, 12 háromszöges LOD0; a leírója szerint a LOD-lánc és a tömörítés NOT RUN | a LOD-választó és a W14-G3 próbája a W04 zárása után indulhat |
| V-02 | A minta horgonyai (`data/cameras/sample-car-anchors.json`) a **tömegközépponthoz** mértek; a szerződés a talajszinti forgásponthoz mér (W04 4.2) | átszámítás: `p_forgáspont = p_tkp + (0; cgHeightM; cgToFrontAxleM − wheelbaseM/2)`; az adat helye `data/vehicles/` |
| V-03 | A `data/cars/gt3.json` nem tartalmaz kormányáttételt, pedig a W06 4.2 előírja | a T-W14-05 előtt W06-javítás; tartalékérték a megjelenítésben tilos |
| V-04 | A sérülésmodell a kerék sorszámát és az összetartás előjelét adja, ütközési zónát nem | a zónát a W14 az ütközés-eseményből vezeti le (4.9) |

## 3. Hatókör

**Benne van:** beszerzési stratégia és licenc-követelmények (ADR-008); három hős-autó teljes LOD-lánccal; a jármű-szerződés kibővítése; LOD-, anyag- és textúra-költségvetés validátorral; modellezett belső tér élő műszerfallal, kormány- és pilótaanimációval, ablaktörlővel; tükrök korlátozott frissítéssel; fényezés- és matricarendszer, mezőny-változatosság; kerekek, fék-izzás, lámpák; sérülés-vizuál; távoli mezőny; garázs-jelenet egyetlen megjelenítővel; a régi modellek kivezetése.

**Nincs benne:** garázs-menü és beállító-képernyők megjelenése (W17); hangok (W18); esőcseppek és a szélvédő-maszk (W13 — itt a törlő mozgása és a söpört felület készül); a fizikai paraméterek hangolása (W06, W07 — itt csak a vizuális modell és a fizikai adat **egyezését** ellenőrizzük).

## 4. Műszaki specifikáció

### 4.1. A három hős-autó

| Munkanév | Osztály (`carClass`) | Jelleg | Fizikai adat |
|---|---|---|---|
| `apx-gt3` | `gt3` | orrmotoros vagy középmotoros kupé, nagy hátsó szárny, zárt kabin | `data/cars/gt3.json` |
| `apx-formula` | `formula` | nyitott kerekes együléses, glóriával, DRS-szel | `data/cars/formula.json`, DRS és ERS: W10 |
| `apx-hyper` | `hypercar` | zárt prototípus, hibrid hajtás, cápauszony | `data/cars/hypercar.json`, ERS: W10 |

- A nevek **munkanevek**; a végleges fantázianevekre és a fiktív szponzor-arculatokra védjegy-ellenőrzés kell (a tulaj feladata; W14-G7 része).
- A formák **saját tervek**: egyik valódi autó sziluettjét, jellegzetes fényszóró- vagy hűtőrács-formáját sem másolják. Nyilvános műszaki adatból csak általános méretarány vehető át (tengelytáv, nyomtáv, magasság az osztály szabályai szerint).
- **Két adatszint:** a fizikai osztály (`data/cars/<osztály>.json`, W06) és a konkrét autó (`data/vehicles/<autó>.json`, ez a sprint). Az autó a `carClass` mezővel hivatkozik az osztályra, és fizikai értéket nem ír felül; mezői a 4.4-ben. Az azonosítók validált szövegek, nem zárt felsorolás: új autó kódmódosítás nélkül vehető fel.
- **Egyezés a fizikával:** a modell tengelytávja, első és hátsó nyomtávja, keréksugara, valamint a `Collision_Hull` három mérete az osztály adatától legfeljebb 1 cm-rel térhet el; a látható külső háló a doboz oldalán, orrán és farán legfeljebb 2 cm-rel (a W06-G5 behatolási tűrése), a tükör 12 cm-rel nyúlhat túl. Eltérésnél a **modell** igazodik az adathoz. A tömegközéppont a hálón nem mérhető, ezért nem modell-követelmény: a pillanatkép már a talajszinti forgáspontot adja (W06 4.1). A modell statikus rugóösszenyomásnál, talajon álló kerekekkel készül.

### 4.2. Beszerzési stratégia (ADR-008)

| Út | Előny | Kockázat | Feltétel |
|---|---|---|---|
| A. Megbízásos modellezés teljes jogátruházással | pontosan a szerződésre és a költségvetésre készül; jogilag a legtisztább | költség és átfutás | írásos jogátruházás; a forrásfájlok (Blender) átadása |
| B. Vásárolt készmodell | gyors | sok licenc tiltja a kinyerhető formában való terjesztést (webes játéknál a fájl letölthető!) vagy a valódi márkát | a licenc kifejezetten engedje a webes játékban való terjesztést; fiktív dizájn |
| C. Saját modellezés Blenderben | teljes kontroll | sok munkaóra, szaktudás | a W04 pipeline és e sprint szerződése |
| D. Szabad licencű (CC0, CC BY) modell | olcsó | ritkán éri el a célminőséget | CC BY esetén szerzőmegjelölés a stáblistán |

Az ADR rögzíti autónként a választott utat, a forrást, a licenc szövegének másolatát és a költséget. **Kizárt:** CC BY-NC és CC BY-NC-SA, „csak szerkesztőségi felhasználásra" jelölésű, valamint ismeretlen licencű forrás; CC BY-SA csak írásos jogi jóváhagyással, mert a továbbadási kötelezettség az átdolgozott modellre is kiterjed. Szabad licencű fájl sem használható, ha valódi autót ábrázol. A megrendelés és a vásárlás a tulaj döntése; az ügynök specifikációt ad (4.1, 4.3, 4.4), nem vásárol. Vásárolt forrásfájl nyilvánosan elérhető tárolóba nem kerülhet, a repó csak a hash-ét rögzíti (W04 4.8). A legacy letöltött modelljei a W04 karanténjában maradnak, és a kiadott buildbe semmilyen formában nem kerülnek.

### 4.3. LOD- és költségvetés

| Szint | Háromszög | Anyaghely | Használat |
|---|---|---|---|
| LOD0 | 150–300 ezer: külső ≤ 180 ezer, belső tér ≤ 120 ezer | ≤ 12 | a játékos autója `ultra`, `high` és `medium` profilon minden nézetben; garázs (a `mobile` kivételével) |
| LOD1 | kb. 60 ezer, benne egyszerűsített belső tér ≤ 15 ezer | ≤ 8 | a legközelebbi ellenfelek; a játékos autója `low` és `mobile` profilon **minden** nézetben, `mobile` profilon a garázsban is |
| LOD2 | kb. 15 ezer | ≤ 3 | középtávoli mezőny |
| LOD3 | kb. 3 ezer | 1 | távoli mezőny |
| Árnyék-LOD | a két közeli kaszkádban az aktuális szintnél eggyel durvább, a távoliakban a legdurvább (W11 4.3) | mélység-menet, anyag nélkül | árnyék-kaszkádok |

A „kb." érték felső korlát, lefelé legfeljebb 20%-kal térhet el; a validátor így ellenőrzi. Az LOD1 azért tartalmaz belső teret, mert a mobil változatnak **nincs LOD0-ja** (W04 4.3 `maxLod`, 4.7): ha a belső nézet LOD0-t követelne, az M-REF-en üres héj látszana. D-MIN-en a keret dönt: a részletes belső tér a saját autót 60 ezerről 200 ezer háromszögre vinné, és a pályának az 1,0 milliósból már csak 0,26 millió maradna. Az LOD1-ben ezért kötelező a `SteeringWheel`, a `Dash_Screen` és minden `Cam_*` csomópont, és a W14-G2 az LOD1-gyel is mérendő. Külső nézetben a LOD0 is ezt az egyszerűsített belső teret mutatja, a részletes a W08 `OwnInterior` rétegén van.

**Textúrák autónként** (a W04 4.6 és 12.4 keretével egyezően; 8 bit/képpont, teljes mip-lánc):

| Készlet | `high`, `medium` | `low`, `mobile` | `ultra` |
|---|---|---|---|
| Karosszéria (alapszín, normál, ORM) | 3 × 2048² | 3 × 1024² | 3 × 4096² |
| Belső tér | 3 × 2048² | 3 × 1024² | 3 × 2048² |
| Kerekek | 3 × 1024² | 3 × 512² | 3 × 1024² |
| Fényezés-maszk | 2048² | 1024² | 2048² |
| **Hős-készlet, GPU** | **43,3 MB** (keret ≤ 64) | **10,8 MB** (≤ 16) | **93,7 MB** (≤ 96) |

A mezőny típusonként saját, kisebb készletet kap (karosszéria 3 × 1024², kerék és belső tér 3 × 512², maszk 1024²): 7,7 MB a 14 MB-os keretből, mobilon fele méretben 1,9 MB a 4-ből. A közös matrica- és számatlasz (4.7; 2048², mobilon 1024²) a mezőny tételében számít: 3 × 7,7 + 5,6 = 28,7 MB ≤ 42 MB, mobilon 7,2 MB ≤ 12 MB. Az `ultra` hős-készletébe már nem férne (99,3 MB > 96 MB). 4096-os textúra csak `ultra` profilon létezik.

**Letöltés:** az induló kötegben a játékos autója ≤ 4,5 / 1,8 MB (asztali / mobil), a mezőny ≤ 3,0 / 1,2 MB (a W04 4.7 tervezési bontása; a kapu az összegre szól). Ha a 2048-as készlet nem fér bele, az induló kötegbe az 1024-es változat kerül, a 2048-as és a 4096-os a `car:<autó>:hi` kötegbe, amely garázsban, menüben vagy `Loading` alatt töltődik; verseny közben autótextúra nem cserélődik.

**Példányosítás:** az ellenfelek minden LOD-ja autótípusonként példányosított (karosszéria és kerék külön háló), a fényezés, a sérülés és az átúsztatás példányparaméter. A hívásszám így az autótípusok számától függ, nem az autókétól.

**A rajtrács számvetése (`high`, követő nézet, 20 autó).** A QG-PERF-02 a képkocka **minden** menetét számolja, ezért az előmenet (W12 4.1) és az összes kaszkád is benne van. A játékos LOD0, mellette 3 autó LOD1, 8 LOD2, 8 LOD3:

| Menet | Háromszög | Hívás, 1 / 3 autótípus |
|---|---|---|
| Fő menet: 180 + 3 · 60 + 8 · 15 + 8 · 3 ezer | 504 ezer | 29 / 53 |
| Előmenet, az átlátszó anyagok nélkül | 504 ezer | 26 / 48 |
| Árnyék: 2 közeli kaszkád à 153 ezer, 2 távoli à 60 ezer (kaszkádonkénti vágás nélkül, felső korlát) | 426 ezer | 12 / 28 |
| **Összesen** | **1,43 millió** | **67 / 129** |

Belső nézetben a saját autó ≤ 200 ezer háromszög (a külső háló elöl–hátul kettévágva, a hátsó fele kiesik a látótérből), és hozzájön a tükör-menet (4.6): 1,62 millió és 159 hívás.

| Profil, mérőgép | Autók, minden menet (3 típus) | Keret (QG-PERF-02) | A környezetnek és minden másnak marad |
|---|---|---|---|
| `high`, D-REF, követő / belső | 1,43 M, 129 / 1,62 M, 159 | 2,5 M, 350 | 1,07 M, 221 / 0,88 M, 191 |
| `low`, D-MIN (nincs előmenet, 2 kaszkád, a játékos LOD1) | 0,55 M, 63 | 1,0 M, 250 | 0,45 M, 187 |
| `mobile`, M-REF (LOD-eltolás +1; vetett árnyék csak a játékosnak és a 3 legközelebbi autónak, a többinek a W11 takarás-foltja) | 0,19 M, 33 | 0,5 M, 150 | 0,31 M, 117 |

A „marad" oszlop a W15 4.6 és a W19 4.4 környezeti keretének felső korlátja, szintén minden menetet együtt számolva.

**LOD-választás:**

- **A játékos autója nem vált**, a szintjét a fenti táblázat rögzíti. Távolság alapján a követő kamera kartávja és látószöge (W08 4.2) a sebességgel átvinné a 12 m-es határon: állva 6,9 m, 70 m/s-nál 11,2 m, +8°-os beállítással 13,0 m a hatásos távolsága.
- **Ellenfélnél** hatásos távolság szerint: `d_e = d · tan(f/2) / tan(25°) · 1080 / H_alap`, ahol `d` a kamera és az autó határoló gömbjének távolsága (m), `f` a függőleges látószög, `H_alap` a profil jelenetmagassága 100%-os render-skálán. A váltási távolságok az autó leírójából jönnek (W04 12.1 `switchDistanceM`, pl. 12 / 40 / 120 m), így a W04 4.5 szerinti ≤ 2 képpontos hiba minden látószögnél áll. A pillanatnyi render-skála szándékosan nem szerepel: a dinamikus felbontás különben LOD-váltásokat okozna. Ellenfélnek LOD1 a legrészletesebb szint.
- **Hiszterézis, egyoldali:** durvább szintre 1,1 · határnál, finomabbra pontosan a határnál. Kétoldali sávnál a közeledő autó 0,9 · határig durva maradna, 2,2 képpontos hibával.
- **Plafon:** egyszerre legfeljebb 3 LOD1 és 8 LOD2 ellenfél, `d_e` szerinti rangsorral; a kimaradó autó eggyel durvább szintet kap. Rangsor-csere csak ≥ 10% távolságkülönbségnél. Ettől a számvetés minden helyzetben felső korlát, nem csak a szétszórt rajtrácson. Ára: a 4. autó 15 m-re LOD2-ben 4,3 képpontos hibát mutathat; az ilyen képkockák száma a `stats.json`-ban. A plafon profilonkénti adat (`data/vehicles/lod.json`).
- **Átúsztatás:** mintázott, 0,20 s, a megjelenítési időből (W08 4.1; szünetben, szabad kamerával is lefut) — nem képkockaszámból, mert 2–3 képkocka 60 FPS-en 33–50 ms-os ugrás. A minta minden menetben azonos, különben az előmenet mélysége és a szín eltérne. Az átúszó autó mindkét szinten helyet foglal a plafonból, amíg végez, ezért a számvetés közben is érvényes (az LOD3 többlete menetenként ≤ 24 ezer háromszög). Vágásnál és ugrás-sorszám változásakor a váltás azonnali.

A 8 m-es rajtosztásra (W05 4.7) és az utolsó rajthelyre a választó 60°-os látószögnél plafon nélkül is pontosan a 3 / 8 / 8 felosztást adja (12.4).

**Tiltott:** a háromszögszám mesterséges növelése, amely nem ad látható részletet — a költségvetés felső korlát, nem cél.

### 4.4. A jármű-szerződés kibővítése

**Adatlap — `data/vehicles/<autó>.json`** (séma a `game/schemas/` alatt, a W08 horgony-sémájának bővítése): `id`, `carClass`, `assetId`, név-kulcs (fordítható), LOD-csomópontok, horgonyok, bejelentett takaró elemek, fedési sáv, műszerfal-elrendezés, törlő-söprés, látvány-sérülés értékei, fényezés-lista. Fizikai értéket nem tartalmaz. A horgony forrása a modell csomópontja; az adatlapba a csővezeték írja, a validátor ≤ 1 mm eltérést enged.

A W04 4.4 kötelező csomópontjai (`Body`, `Wheel_FL…RR`, `SteeringWheel`, `Cam_Cockpit`) mellé a hős-autóknál **kötelező**:

| Csomópont | Szerep | Szabály |
|---|---|---|
| `Interior` | belső tér, a `Body`-tól külön | a `Cam_Cockpit` ettől és a `Body`-tól ≥ 0,15 m; a teljes fejmozgáshoz 0,20 m (W08 4.5) |
| `Hub_FL`, `Hub_FR` | kormányzási forgáspont | függőleges tengely a kerék középsíkjában |
| `Caliper_*`, `BrakeDisc_*` | féknyereg (nem forog), tárcsa (a kerékkel forog) | a tárcsa anyaga izzás-bemenettel |
| `Wing_Rear`, `DRS_Flap` | hátsó szárny, nyitható lap (formula) | a lap zsanértengelye a csomópont helyi X tengelye |
| `Wing_Front`, `Diffuser_Rear`, `Detach_*` | elmozduló és leváló elemek (4.9) | leválasztott állapotban a mögöttes felület zárt, nincs lyuk a hálón |
| `Wiper_L`, `Wiper_R` | ablaktörlő (zárt kabinnál) | forgáspont a tengelynél |
| `Light_Head_*`, `Light_Tail_*`, `Light_Rain` | lámpák világító anyaggal | fénykúp-horgony a fényszóróknál |
| `Exhaust_*` | részecske- és hanghorgony | — |
| `Mirror_L`, `Mirror_R`, `Mirror_C` | tükörlap | sík felület; normálisa a szögfelező: `n` az `r − u` vektor egységhosszú alakja, ahol `u` a `Cam_Cockpit`-ból a tükör közepére, `r` a kívánt nézeti irányba (hátra, +Z; az oldaltükröknél 2°-kal kifelé) mutató egységvektor; tűrés 3° |
| `Dash_Screen` | műszerfal-kijelző | 0–1 UV-jű négyszög a műszer-textúrához |
| `Driver_Head`, `Driver_Hands` | pilóta | a kéz a kormánnyal mozog |
| `Cam_Hood`, `Cam_TCam`, `Cam_NearChase` | kamera-horgonyok | a W08 4.4 horgony-szabálya: felülnézetben ≥ 0,50 m-rel az ütközési dobozon belül, a `Cam_NearChase` ≥ tető + 0,45 m magasan, a két szerelt horgony ≥ 0,25 m-re a karosszériától |
| `Collision_Hull` | ellenőrző doboz, nem rajzolódik és nem kerül a csomagba | mérete a `data/cars/` dobozától ≤ 1 cm |

Tengelyek a W04 4.2 szerint: Y felfelé, előre a helyi −Z, jobbra +X; 1 egység = 1 méter. A forgáspontok a tényleges forgástengelyen vannak — a validátor a kerék forgáspontjának és a kerékgeometria középpontjának eltérését 2 mm-es tűréssel ellenőrzi.

**Miért szögfelező a tükör:** ha a lap normálisa egyszerűen hátrafelé mutatna, a vezető szeméből a visszavert irány a bal tükörben 39°-kal, a jobban 60°-kal kifelé térne el — a tükör a pálya szélét mutatná, nem a mögöttünk haladó autót (12.4).

**Előjelek** (teszt védi mindet; W06 4.1: a kormányszög jobbra pozitív): jobbra kormányzáskor a `Hub_*` a helyi +Y körül **negatív** irányba fordul, a volán a vezető felől nézve az óramutató járásával egyezően; előre gördülő kerék a helyi +X körül **negatív** irányba forog. Szokásos hiba a két előjel közül az egyik felcserélése, ezért a teszt képen és mátrixon is ellenőriz.

**Két szerződés-szint:** a leíró `contract` mezője `sample` (a W04 mintaautója: csak a W04 4.4 szabályai) vagy `hero` (ez a fejezet is). Kiadható autó csak `hero` lehet; mentesítés egyenként nincs.

### 4.5. Belső tér

- **Valódi geometria** LOD0-ban: műszerfal, kormány, ülés, bukókeret vagy glória, A-oszlopok, tetőkeret, ajtópanelek. Vágósík és láthatóság-trükk nincs (W08 4.5).
- **Szélvédő-kúp:** a `Cam_Cockpit` horgonyból vízszintesen ±20°, függőlegesen −5°…+12° tartományban a saját autó geometriája nem takar, a bejelentett elemek kivételével (W08 4.4: 41 × 18 = 738 sugár, 0 találat). Bejelentett elem: műszerfal, kormány, glória, és a nyitott kerekes autónál a két **első kerék** — ez utóbbi elkerülhetetlen: 1,80 m-es nyomtávnál, a szem előtt 1,95–2,1 m-re lévő tengellyel 5–21 sugár metszi (12.4). Hogy a kivétel ne üresítse ki a szabályt, a bejelentett elemek együtt zárt kabinnál legfeljebb 10, formulánál legfeljebb 120 sugarat takarhatnak. A mérés középállásban és teljes kormánykitérésnél is lefut.
- **Sötét fedés:** a saját autó által takart képpontok aránya a **kilátási mezőben**: vízszintesen ±45°, függőlegesen −15°…+20°, a belső nézet alaplátószögén (68°), fejmozgás és rázás nélkül. A sáv: **25–45%** (zárt kabin), illetve **10–30%** (formula). Ennél több fedés rossz kilátást, kevesebb hiányzó belső teret jelez — mindkettő hiba. Mérés: a saját autó rétegeinek maszkja (W08 4.6), nem a kép fényessége. A **teljes** képre a sáv zárt kabinnál teljesíthetetlen volna: 68°-os látószögnél a vízszintes alatti 8°-nál mélyebb rész önmagában a kép 40%-a, a 25° fölötti tető további 15%.
- **Élő műszerfal:** a `Dash_Screen` 512 × 256-os, 8 bites célpuffere a szimuláció pillanatképéből készül, deklarált lépésként a képkocka-gráfban (W12 4.1), a fő menet előtt, a meglévő megjelenítővel, egyetlen példányosított hívással, előre gyártott jegy- és jelatlaszból; vászonra rajzolt textúra tilos. A gyors elemek (sebesség, fokozat, fordulat, váltófény, delta) legfeljebb 30 Hz-en, a többi (körszámláló, figyelmeztetések, hibrid- és DRS-állapot) 10 Hz-en frissül. A kijelzett érték és a formázó a HUD-éval (W17) közös: belső nézetben a HUD elrejti a sebességet és a fokozatot, tehát itt nem lehet lassabb nála. A pillanatkép változása legfeljebb 34 ms + egy képkocka múlva látszik.
- **Kormány:** volánszög = kerékszög × áttétel; mindkettő a W06-ból (állapot, illetve `data/cars/<osztály>.json`), az autó adatlapja nem ír felül. A kerékszög a két pillanatkép közt interpolált.
- **Kéz:** ±150° volánszögig a kerékkel együtt mozog; azon túl fogásváltás: a kéz 0,2 s alatt a legközelebbi alap-fogáspontra (9, illetve 3 óra) áll vissza. Rögzített kézzel a karok nagyobb szögnél átmennének egymáson.
- **Sisak és fej:** a gyorsulásokból, a W08 fejmozgás-keretén belül (≤ 3 cm).
- **Ablaktörlő** (zárt kabin): a „nedves pálya" jelzésre indul, periódusa 1,2 s (adat); a W14 a söprési szöget és a söpört felületet adja ki, a szélvédő cseppmaszkját a W13 törli vele.

### 4.6. Tükrök

- Legfeljebb három tükör; frissítés **körbeforgó ütemezéssel**: képkockánként legfeljebb egy tükör, kis felbontáson (`ultra`, `high`: 512×256; `medium`: 256×128), egyszerűsített menetben (LOD-eltolás +1, előmenet, árnyék és utófeldolgozás nélkül, a távolsík 150 m). Három tükörnél 60 FPS-en egy tükör 20 Hz-cel frissül.
- A tükörkép a belső kamera tükrözött pózából készül, a tükör síkjára illesztett ferde közelsíkkal; a kép oldalhelyes: a bal hátsó autó a bal tükörben, annak külső szélén jelenik meg. A tükrözés megfordítja a háromszögek körüljárását, ezért a menetben a hátlap-elhagyás iránya is fordul. A tükör kamerája nem állvány: a W08 invariánsa nem rá, hanem a megjelenített képre vonatkozik, a tükörsík mögé eső geometriát a közelsík vágja.
- **Látómező:** a sík lap a szemből csak a saját szögméretét mutatná (0,18 m széles tükör a bal oldalon 0,96 m-ről 11°, a jobb oldalon 1,5 m-ről 7°), ezért az oldaltükör domború tükröt közelít: a tükör-kamera vízszintes látószöge 20° (adat), a képarány a lapé.
- `low` és `mobile` profilon a tükör a környezeti szondát mutatja (nincs külön renderelés); ott a közeledő autót a HUD jelzi (W17), nem a tükör.
- Költségkeret: ≤ 0,8 ms GPU-idő képkockánként D-REF-en (p95), ≤ 30 hívás és ≤ 0,15 millió háromszög; a tükör csak belső nézetben aktív. A három célpuffer a W04 4.6 célpuffer-keretébe számít (3 × 512 × 256 × 8 bájt = 3,1 MB, plusz egy közös mélységpuffer).

### 4.7. Fényezés és mezőny-változatosság

- **Fényezés-leírás (adat):** alapszín, kiemelő szín, fémes és lakk-paraméterek, mintázat-azonosító (a maszk-textúra csatornái jelölik ki a zónákat), rajtszám, szponzor-matricák helyei és azonosítói.
- **Megvalósítás:** a W11 fényezés-anyaga a maszk csatornái szerint színez. A rajtszám és a matricák **egyetlen, offline gyártott, közös atlaszból** jönnek (számjegyek és a teljes logókészlet; W04-csővezeték, `texture-set`): a modell matrica-helyei külön UV-csatornán vannak, a példányparaméter mondja meg, melyik hely melyik atlasz-mezőt mutatja. Futásidejű atlasz-összeállítás nincs: a `KOZOS_ALAP.md` 8/3. pontja tiltja, tömörítetlen textúrát adna autónként, és megtörné a példányosítást.
- **Anyag-hozzárendelés:** a modell anyaghelyei az offline láncban, név szerinti kézi táblával kapnak mesteranyagot (W11). Futásidejű, névminta alapú osztályozás és anyagtípus-átalakítás nincs: a legacy fekete téglalapja pontosan itt keletkezett (DEF-046), a karbon- és felni-anyag hiányos átalakításából. Ismeretlen anyaghely a validátor hibája. Irányfüggő (anizotróp) anyag csak a W11 4.5 feltételeivel: az erősség **és** az irányszög a sémában, a háló érvényes tangens-térrel.
- **Fiktív szponzorok:** saját készítésű logókészlet (legalább 12; a W15 ezt bővíti 16-ra), licenc-bejegyzéssel; valódi cégnév vagy logó nem szerepelhet. A legacy tíz fiktív táblaneve (RE-008) csak névenkénti védjegy-ellenőrzés után használható.
- **Mezőny:** osztályonként legalább **20** fényezés, eltérő színpárral. Tíz fényezéssel az egyosztályos, húszautós rajtrácson szükségszerűen lenne ismétlődő pár, és a W14-G6 soha nem teljesülne. Két színpár eltérő, ha az alapszínek vagy a kiemelő színek CIELAB-távolsága ≥ 20 — az azonosítók különbözősége nem elég.
- **Kiosztás:** a játékos választott fényezése foglalt; a többi autó a futam seedjéből, külön folyammal (`fork("livery")`, W02 4.8) kap fényezést, ismétlés nélkül. A kiosztás a kompozíciós gyökérben fut, a szimulációs folyamokból nem húz, ezért a hash-ekre nem hat. A **rajtszám** a W09 mezőny-adatából jön (a rangsor végső döntőszempontja is), a W14 csak megjeleníti; a validátor az egyediségét ellenőrzi. Kevés fényezésnél típusos hiba, nem ismétlés.

### 4.8. Kerekek, fék, lámpák

- **Forgás:** a szimuláció csak szögsebességet ad (W06 4.2), kerékszög-helyzetet nem; a megjelenítés integrálja: `φ ← φ − ½ · (ω_előző + ω_most) · Δt_sim` a helyi +X körül, ahol `Δt_sim` a két kirajzolt pillanat közti **szimulációs** idő (szünetben 0). A `φ` 2π-re hajtva, a hash-ben nem szerepel. A két pillanatkép szögét interpolálni nem lehet: pörgő keréknél 377 rad/s fölött lépésenként több mint fél fordulat jut, és a rövidebb ív visszafelé forgatna.
- **Elmosott tárcsa:** a küllős tárcsát elmosott változat váltja, amelynek súlya a képkockánkénti elfordulás és a küllőosztás arányából jön: `w = smoothstep(0,25; 0,5; |Δφ| · N / 2π)`, `N` a küllők száma (adat). Fél osztásnál a küllő már visszafelé látszana forogni, ezért ott a küllős tárcsa súlya 0. Tíz küllővel és 0,35 m-es kerékkel ez 60 FPS-en 24, 30 FPS-en 12 km/h; rögzített sebességküszöb ezért hibás volna. A sebesség-pufferbe 45°/képkocka fölött csak a kerékagy mozgása kerül (W12 4.1).
- **Rugózás:** a kerék a karosszériához képest `x − x_statikus`-szal mozdul a jármű „fel" tengelye mentén (`x` a rugóösszenyomás, W06 4.4), a féknyereggel együtt; levegőben a kerék lelóg. Enélkül rázókövön a kerék a talajba süllyedne vagy lebegne — ez a pontozólap kizáró oka.
- A gumi oldalfala a keverék jelölésével (a W10 keverék-adatából); a kopás a futófelület textúra-keverésén látszik.
- A féktárcsa izzása a W10 fékhőmérsékletéből, a W11 4.5 görbéjével (525–900 °C); a féklámpa a fékparancsból (> 0,02); az esőlámpa a „nedves pálya" jelzésből, 2 Hz-es villogással a szimulációs időből.
- A fényszórók világító felülete és fénykúpja a W11 4.4 szerint.

### 4.9. Sérülés-vizuál

A W10 három részrendszerének szintjei (0–3) vezérlik:

| Részrendszer | 1. szint | 2. szint | 3. szint |
|---|---|---|---|
| Aerodinamika | karcok, horpadás-normál | elmozdult elem (`Wing_Front` vagy `Diffuser_Rear`: 3 cm és 5°) | hiányzó elem (`Detach_*` eltűnik) |
| Futómű | nincs látható jele | az érintett kerék 2°-kal elállva | 5°-kal elállva |
| Motor/hűtés | nincs látható jele | füst, 0,3 átlátszatlanság | füst, 0,8 átlátszatlanság |

- **Zónák:** nyolc (elöl és hátul bal, közép, jobb; bal és jobb oldal), csúcsattribútumként. A W10 zónát nem ad, ezért a W14 az ütközés-esemény jármű-keretbeli helyéből (W06 4.8) képezi, és zónánként 0–3 karcerősséget tart nyilván az esemény impulzusából, a `data/vehicle-systems.json` aero-küszöbeivel. Újraindításkor és bármely részrendszer szintjének csökkenésekor (javítás) a zónák törlődnek.
- **Kerékállás:** a látható szög önálló látvány-adat. A fizikai összetartás-eltérés (a `main` adatában 0,23–0,92°) szabad szemmel nem látszik; a felnagyított szög a fizikára nem hat vissza.
- **Elemek:** a játékos LOD0-ján külön csomópontok; példányosított LOD-on a csúcs-árnyaló egyetlen véges pontba húzza össze a leválasztott elem csúcsait (nulla terület, nem NaN), minden menetben azonosan.
- **Füst és törmelék:** a W13 részecske-magjából, ha kész; addig autónként legfeljebb 8 puha négyszög a W12 átlátszó lépésében. A törmelék nem fizikai test. Valós idejű hálódeformáció nincs.

### 4.10. Távoli mezőny

LOD3 egyetlen rajzolási hívással autótípusonként (menetenként), a fényezés példányparaméter. A LOD3-ban nincs belső tér, tükör, pilóta-animáció és külön kerékháló: a kerék az elmosott tárcsa álló képe, amely forgásszimmetrikus. Ezek a **háló** hiányai, nem távolsághoz kötött futásidejű kapcsolók. A legtávolabbi autó is kirajzolódik a látótávolságig: távolság miatt autó nem tűnhet el (12.2 kizáró ok).

### 4.11. Garázs

- **Egy megjelenítő:** a garázs a játék megjelenítőjének egy jelenete (a W02 állapotgépének `Menu` állapotán belül), saját **garázs-hatókörrel**, amely a garázs elhagyásakor és a `Loading`-ba lépés előtt zárul. Második kontextus nincs (a W03-G5 számlálója a garázsban is 1).
- **Jelenet:** stúdió-HDRI (licencelt), semleges padló (érdesség 0,3), három kiemelő fény; forgóasztal 6°/s-mal (adat).
- **Kamera:** saját keringő állvány a W08 `CameraRig` felületén, külső osztályban. A W08 szabad állványa itt nem használható: az csak `Paused`, `Finished` és `Results` állapotból nyílik. A keringés legkisebb sugara `√((H/2 + 0,3)² + (B/2 + 0,3)²) + 0,35` m (`H`, `B` az ütközési doboz hossza és szélessége): GT3 3,30, formula 3,76, hypercar 3,45 m; így a kamera a tiltott térfogaton kívül marad. A falakra és a padlóra a W08 söprése érvényes; a QG-STAB-03 őre a garázsban is fut.
- **Működés:** autóváltáskor előbb az előző autó erőforrásai szabadulnak fel, utána érkezik az új a W04 betöltőjével, időszeletelve (képkockánként ≤ 4 ms feltöltés) — két hős-készlet egyszerre `ultra` profilon 187 MB volna. Közben helykitöltő sziluett látszik. Az új autó csak az árnyalók előmelegítése (W03 4.7) **után** válik láthatóvá: az első kirajzoláskor fordított árnyaló különben átlépné az 50 ms-ot. Betöltés közbeni újabb választás a régit megszakítja (generáció-jelölő).
- **Hiba:** sikertelen betöltésnél a sziluett marad, típusos hibaüzenettel és újrapróbálás gombbal; a mentett választás az utoljára sikeresen betöltött autó, amely a gyorsítótárból visszatölthető. Néma visszaesés állóképre vagy más autóra tilos.
- **Előnézet:** a fényezés-választás a következő képkockán látszik (példányparaméter); a belső nézet a garázsból is megnyitható.
- **Költség:** a garázs a profil képkockaidő-keretén belül fut (egy autó LOD0-ban, `mobile` profilon LOD1-ben, teljes utófeldolgozással): p95 ≤ 16,7 ms D-REF, ≤ 33,3 ms D-MIN és M-REF gépen.
- **Automatikus profilválasztás:** a W12 4.8 a mérését a garázs elkészültéig a kontrollpálya rajtrácsán futtatja. A garázs egyetlen autója jóval könnyebb a versenynél, változatlan mércével tehát túl magas profilt adna. A W14 ezért megméri a rajtrács és a garázs GPU-idejének arányát D-REF, D-MIN és M-REF gépen; a mérés csak ezzel a szorzóval költözhet a garázsba, addig a rajtrácson marad.

### 4.12. A régi modellek kivezetése

A `game/` buildjében a legacy modell-azonosítók és a valódi márkanevek sehol nem szerepelhetnek: sem kódban, sem adatban, sem a felületen. A tiltott-szó lista (márka- és modellnevek, W04 4.12) a QG-LEGAL-01 részeként a `dist` minden fájlján fut; hogy bukni tud, azt a `selftest:gates` mintája bizonyítja. A `docs/adr` és a karantén-lista kivétel, mert a kizárt tételeket meg kell nevezniük; ezek nem kerülnek a csomagba.

### 4.13. Bemenetek a szomszéd sprintekből

| Adat | Forrás | Mire |
|---|---|---|
| forgáspont helye, orientáció, ugrás-sorszám | pillanatkép (W02 4.3, W06 4.1) | test, LOD |
| kerekenként kerékszög, szögsebesség, rugóösszenyomás | `VehicleState` (W06 4.2) a pillanatképen át | 4.5, 4.8 |
| sebesség, fordulat, fokozat, fékparancs | W06 | műszerfal, féklámpa |
| körszám, delta, zászló, rajtszám | W09 versenyblokk és mezőny | műszerfal, fényezés |
| fékhő, keverék, kopás, sérülésszint, érintett kerék, DRS- és ERS-állapot | W10 4.10 | 4.8, 4.9, műszerfal |
| ütközés-esemény (hely, impulzus) | W06 4.8 | sérülés-zónák |
| „nedves pálya" jelzés | W10 környezeti bemenet, értékét a W13 adja | törlő, esőlámpa |

A megjelenítés mindet csak olvassa. **Hiányzó W10- vagy W13-adat nem hiba, hanem bejelentett semleges érték**, mert a két sprint a W14-gyel párhuzamosan futhat: 0. sérülésszint, 80 °C-os tárcsa, közepes keverék, 0 kopás, száraz pálya. A semleges érték a kompozíciós gyökérben áll be, egy helyen, és a mérő-overlayen látszik; a megjelenítő kódban `x || alapérték` tilos. Amíg semleges értékkel fut, a T-W14-08 és a T-W14-09 érintett része nem zárható.

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. Modell csak licenc-bejegyzéssel és a validátoron át kerülhet a játékba. Valódi márka, modellnév, logó tilos. A költségvetés felső korlát. Látvány- és teljesítményállítás csak valódi GPU-n mért adatból. Az érintett könyvtárak, a tiltások és a bizonyíték helye a fejlécből és a 8. fejezetből öröklődik.

**T-W14-01 — Beszerzési ADR és licenc-nyilvántartás**
Cél: 4.2. Lépések: modellezési specifikáció a 4.1, 4.3 és 4.4 alapján; autónként a választott út; a licenc-szövegek másolata a nyilvántartásba; védjegy-ellenőrzési lista a tulajnak (autónevek, szponzorok, RE-008 nevei); a tiltott-szó lista bővítése; a sprint tizennégy kilépési kapujának sora a `tools/gates.json`-ban. Elfogadás: a W14-G7 minden, a tulajtól függetlenül kitölthető mezője kész; a QG-LEGAL-01 zöld; a `npm run gate -- all --sprint W14` összesítőjében minden kapu szerepel, státusszal.

**T-W14-02 — Kibővített szerződés és jármű-validátor**
Cél: 4.1, 4.3 és 4.4. Lépések: adatlap-séma és `lod.json`; a W04 validátorának bővítése `sample` és `hero` szinttel: új csomópontok, forgáspont-tűrés, LOD-, anyag-, textúra- és bájtkorlátok, egyezés a `data/cars/` adatával, szélvédő-kúp a bejelentett elemek plafonjával, tükör-normális, a W08 horgony-ellenőrzője; a `npm run vehicles:validate` parancs. Elfogadás: minden szabályra egy átmenő és egy bukó szintetikus minta, a bukó a várt szabály-azonosítóval; a mintaautó `sample` szinten átmegy, `hero` szinten a hiányzó csomópontok felsorolásával bukik.

**T-W14-03 — `apx-gt3` a teljes láncon**
Cél: az első hős-autó. Lépések: forrásmodell a szerződés szerint; négy LOD, az LOD1-ben egyszerűsített belső térrel; textúrakészletek (asztali, mobil, `ultra`); belső tér; a validátor futtatása; bekötés az osztályadathoz. Elfogadás: W14-G1, W14-G4 és QG-STAB-04 erre az autóra; arany-képek az asset-néző jelenetben (`SC-ASSET-VIEW`, W04 7.) nyolc irányból — a W03 kalibrációs jelenete és arany-képei érintetlenek.

**T-W14-04 — `apx-formula` és `apx-hyper`**
Cél: a másik két hős-autó ugyanazon a láncon. Lépések: mint a T-W14-03; a formulánál `DRS_Flap`, glória és az első kerék mint bejelentett elem; a hypercarnál hibrid-kijelzés a műszerfalon. Elfogadás: W14-G1, W14-G4 és QG-STAB-04 mindkettőre.

**T-W14-05 — Belső tér: műszerfal, animációk**
Cél: 4.5. Lépések: műszer-célpuffer a pillanatképből, közös formázóval; kormány-, kéz- és sisakmozgás; ablaktörlő söprési szöggel; a fedési sáv és a kúp mérője. Elfogadás: W14-G2 mindhárom autóra, LOD0-val és LOD1-gyel; 20 szkriptelt pillanatképre a műszerfal szövege karakterre azonos a HUD-formázóéval (W09, W10 adatszerződés); 90°-os volánszögnél a kéz és a volánkoszorú távolsága ≤ 1 cm.

**T-W14-06 — Tükrök**
Cél: 4.6. Lépések: körbeforgó ütemező a képkocka-gráfban; tükrözött póz, ferde közelsík, megfordított körüljárás; szonda-tartalék. Elfogadás: SC-MIRROR próba-jelenet (jelölő bal és jobb oldalon, 20 m-rel hátul, 3 m-rel kifelé): az oldaltükrök közül a bal jelölő csak a balban, a jobb csak a jobban látszik, a kép külső felén; a középsőben mindkettő, a saját oldalán; a horizont a tükörkép középső harmadában; a költség a 4.6 keretén belül; a W03-G2 a tükrökkel is 20/20.

**T-W14-07 — Fényezés, matricák, mezőny**
Cél: 4.7. Lépések: fényezés-séma; maszk-alapú színezés; offline matrica- és számatlasz; fiktív szponzor-készlet; osztályonként 20 fényezés; kiosztás külön véletlen-folyammal. Elfogadás: W14-G6; a kiosztás futtatásával és nélküle a futam állapot-hash-e bitre azonos; 0 futásidőben létrehozott atlasz-textúra (számláló).

**T-W14-08 — Kerekek, fék-izzás, lámpák, rugózás**
Cél: 4.8. Lépések: forgás a szögsebesség integráljából; elmosott tárcsa a küllőosztás szerint; kerékmozgás a rugóösszenyomásból; keverék-jelölés; izzás; lámpák bekötése. Elfogadás: állandó 238 rad/s-nál 10 s alatt a teljes elfordulás hibája ≤ 0,1%, előjele a 4.4 szerinti; 0–300 km/h-n, 30, 60 és 144 FPS-nél nincs olyan képkocka, amelyen `|Δφ| ≥ π/N` és a küllős tárcsa súlya > 0; sík pályán álló autónál a kerék alja a talajtól ≤ 5 mm.

**T-W14-09 — Sérülés-vizuál**
Cél: 4.9. Lépések: zónák az ütközés-eseményből; karcmaszk; elmozduló és leváló elemek mindkét megjelenítési úton; kerékállás; füst; bekötés a W10 állapotához. Elfogadás: a W10 SC-DMG szcenáriójában minden, a 4.9 táblázatban látható jellel leírt szintlépés az autó befoglaló téglalapjában ≥ 0,5% eltérő képpontot ad; javítás után a kép a sérülés előttitől ≤ 0,5%-ban tér el; QG-STAB-04 a 3. szintű sérüléssel is 0. A W10 zárása előtt nem zárható.

**T-W14-10 — LOD-választás, távoli mezőny, rajtrács-mérés**
Cél: 4.3 választása és 4.10. Lépések: hatásos távolság, egyoldali hiszterézis, plafon, átúsztatás; típusonkénti példányosítás; LOD-hiba mérő; a húszautós rajtrács mérése menetenkénti bontással. Elfogadás: W14-G3, QG-PERF-02; a 12.4 LOD-felosztásának egységtesztje; a szkriptelt 0,7–1,0-s render-skála-ingadozás 0 LOD-váltást okoz.

**T-W14-11 — Garázs**
Cél: 4.11. Lépések: jelenet és világítás; forgóasztal és keringő állvány; autóváltás garázs-hatókörrel, előmelegítéssel; hibaág; fényezés-előnézet; a rajtrács/garázs GPU-arány mérése. Elfogadás: W14-G5; QG-MEM-02; a keringő állvány 10 000 seedelt helyzetében 0 QG-STAB-03-sértés.

**T-W14-12 — Kivezetés és záró ellenőrzés**
Cél: 4.12 és a kapuk bizonyítékai. Lépések: tiltott-szó ellenőrzés; kamera-invariáns és körbejárás mindhárom autóval; pontozólap a „jármű" és „nézet" szempontra; a 9. fejezet tételes újrafuttatása. Elfogadás: QG-STAB-02, QG-STAB-03, QG-STAB-04, QG-VIS-01 (jármű és nézet).

## 6. Kódminőségi elvárások

- Az autók **adatok**: a kódban nincs autó-specifikus ág („ha GT3, akkor…"); az eltérést a járműadat, a szerződés csomópontjai és az anyagparaméterek hordozzák.
- A csomópontok feloldása betöltéskor egyszer történik, egzakt névvel, típusos hivatkozásokba; futás közben nincs név szerinti keresés és jelenetgráf-bejárás.
- A műszerfal, a tükrök és a példánypufferek erőforrás-hatókörön át jönnek létre (W02 4.10), és az autóval együtt szabadulnak fel; a közös matrica-atlasz a futam-, illetve a garázs-hatókörhöz tartozik. Kontextusvesztés után mindegyiknek van újraépítő művelete (W03 4.3).
- Réteghatár (W01 4.5): a `render/vehicle` a `sim`-ből csak típust importál; a pillanatképet, az eseményeket és a seedet a kompozíciós gyökértől kapja.
- A képkockánkénti frissítés (20 autó, 80 kerék, példányparaméterek) nem allokál, és ≤ 0,3 ms főszál-idő D-REF, ≤ 0,8 ms M-REF gépen — a W19 4.4 megjelenítés-előkészítési keretén belül.
- A validátor szabályai egyenként tesztelt tiszta függvények; a hibaüzenet megnevezi a csomópontot, a mért értéket és a korlátot.
- A forrásmodellek (Blender) a W04 4.8 tartalom-címzett tárolójának forrás-előtagján verziózottak, a hash-ük a leíróban; a kiadott GLB mindig a forrásból újragenerálható (`npm run assets:build -- --only <autó>`).

## 7. Tesztterv

**1. Statikus:** típus, lint; fényezés- és járműadat-sémák; licenc-ellenőrzés; tiltott-szó lista.

**2. Egységtesztek**
- Validátor: hiányzó csomópont; 3 mm-rel eltolt forgáspont; 13 anyaghely LOD0-n, 9 LOD1-en; 4096-os textúra `high` változatban; a fizikai adattól 1,1 cm-rel eltérő tengelytáv, illetve nyomtáv; a dobozból 3 cm-rel kilógó sárvédő; takart szélvédő-kúp; 11 bejelentett sugártalálat zárt kabinnál; hátrafelé néző (nem szögfelező) tükör-normális; a karosszérián belüli `Cam_NearChase`; ismeretlen anyaghely; anizotróp anyag irányszög nélkül; két közel azonos színpár.
- LOD-választó: a 12.4 rajtrács-esete (0 / 3 / 8 / 8); finomítás a határon, durvítás 1,1 · határnál; plafon a 4. autónál; a játékos autójának kivétele 0–70 m/s-on; látószög 60° és 80° között ugyanaz a képpont-hiba; átúsztatás álló szimulációnál is befejeződik; ugrásnál azonnali.
- Fényezés-kiosztás: seedelt, ismétlődés nélküli 20 autóra; a játékosé kihagyva; 19 fényezésnél típusos hiba; a szimulációs folyamok állapota változatlan.
- Műszerfal-formázók: sebesség, fokozat (hátramenet, üres), váltófény-küszöbök, tizedesvessző; frissítési ütem 30, illetve 10 Hz.
- Tükör-ütemező: képkockánként legfeljebb egy tükör; három képkocka alatt mindhárom sorra kerül; `low` és `mobile` profilon 0. Szögfelező normális három tükörre, 0,1°-on belül.
- Kerék: előjelek; `Δt_sim = 0` esetén áll; 400 rad/s-nál sem fordul vissza; tárcsasúly 30, 60, 144 FPS-nél.
- Sérülés-zónák: nyolc ütésirány → nyolc zóna; törlés javításkor és újraindításkor; összehúzott csúcsok végesek.

**3. Determinisztikus szcenáriók:** a szimuláció hash-ei az új autókkal a W06–W10 arany-referenciáival bitre egyeznek (a vizuális modell, a fényezés-kiosztás és a sérülés-látvány nem hat a fizikára).

**4. Integráció:** garázs ↔ verseny váltás; autóváltás közbeni megszakítás (új választás a betöltés alatt) — a generáció-jelölő (W02) kiszűri és felszabadítja az elavult betöltést; hibás köteg a garázsban → hibaüzenet, a mentett választás a korábbi autó, amely újra betölthető; semleges W10- és W13-adattal a látvány hibátlanul fut.

**5. Böngészős füstteszt (CI, funkcionális):** mindhárom autó megjelenik a garázsban és a rajtrácson; minden kameramód; a kontextusok száma 1; konzolhiba nincs. QG-STAB-04 mátrix: 3 autó × (4 profil × 4 LOD + `mobile` × 3 LOD) × 8 irány = 456 kép, és belső nézetben 3 autó × 5 profil × 8 fejirány = 120 kép.

**6. Képernyős és teljesítményteszt (D-REF, D-MIN, M-REF)**
- Arany-képek autónként: nyolc külső irány, belső nézet, műszerfal közelről, három fényezés.
- Belső nézet: sötét fedés aránya a kilátási mezőben; szélvédő-kúp; LOD0-val és LOD1-gyel.
- LOD-hiba (SC-LOD-PAIR): az LOD1→2 és LOD2→3 váltási távolságán, 1920 × 1080-on, 50°-os látószöggel, nyolc irányból, utófeldolgozás nélkül készített képpárok; mellette egy 20 s-os elhaladás-felvétel 60 FPS-en, képkockánkénti fénysűrűség-naplóval.
- Rajtrács (`apex-oval`, 20 autó, három autótípus vegyesen, a játékos az utolsó rajthelyen): rajzolási hívások és háromszögek menetenként, képkockaidő, követő és belső nézetben; hívásszám és GPU-memória autónként. Külön mérés szoros mezőnyben (SC-CAM-PACK, W08 7.): az autók összege a 4.3 korlátja alatt marad.
- Garázs: képkockaidő; autóváltás alatti leghosszabb képkocka; a rajtrács/garázs GPU-arány.

**7. Kézi próba (a tulaj, a futó buildből):** a három autó megtekintése a garázsban és a pályán minden nézetben; pontozás a „jármű" és a „nézet" szempontra (0–3) egy-egy konkrét jó és hibás részlettel; összevetés a célképekkel (belső nézet, kerekek, fényezés tükröződése).

## 8. QA-kapuk

**Belépési kapuk:** W04, W08, W11, W12 kilépési kapui; a T-W14-08 és a T-W14-09 zárásához a W10 kilépési kapui is.

**Kilépési kapuk** (a parancs eleje mindenhol `npm run gate --`, a `game/` könyvtárból; a teljes sor: `all --sprint W14 --profile <profil>`):

| Kapu | Mérőszám | Küszöb | Mérés | Bizonyíték |
|---|---|---|---|---|
| QG-VIS-01 (jármű és nézet) | pontozólap két szempontja (12.2) mindhárom autóra, az `apex-oval` nappali változatán és a garázsban | mindkettő ≥ 2, kizáró ok nélkül | a tulaj pontoz a futó buildből: `QG-VIS-01 --sprint W14 --profile D-REF --car <autó>` | `game/evidence/W14/QG-VIS-01/<autó>/` |
| QG-PERF-02 | 20 autó a rajtrácson, három autótípus vegyesen, követő és belső nézetben; a legrosszabb képkocka, minden menettel | D-REF ≤ 350 hívás, ≤ 2,5 M háromszög; D-MIN ≤ 250, ≤ 1,0 M; M-REF ≤ 150, ≤ 0,5 M | `QG-PERF-02 --sprint W14 --track apex-oval --profile D-REF`, majd `D-MIN`, `M-REF` | `game/evidence/W14/QG-PERF-02/<profil>/` |
| QG-LEGAL-01 | licenc-sértés és valódi márka a `dist`-ben | 0; minden autó-assethez terjesztést engedő bejegyzés | `QG-LEGAL-01 --sprint W14` | `game/evidence/W14/QG-LEGAL-01/` |
| QG-STAB-02 | közel fekete és jelzőszínű képpont a körbejáráson, mindhárom autóval, minden állvánnyal, minden 10. képkockán | ≤ 2% / képkocka (belső nézetben a szélvédő-maszkon belül), 10% fölött P0; jelzőszín 0 | `QG-STAB-02 --sprint W14 --track apex-oval --car <autó>` (CI), záráskor `--profile D-REF` | `game/evidence/W14/QG-STAB-02/<autó>/` |
| QG-STAB-03 | a kiírt póz távolsága: Fuzz-P és Fuzz-T (W08 7.) mindhárom autóval, minden állvánnyal, a garázs keringő állványával is | külső ütközőtől ≥ 0,30 m, saját belső felülettől ≥ 0,15 m; 0 sértés | `QG-STAB-03 --sprint W14 --car <autó>` | `game/evidence/W14/QG-STAB-03/<autó>/` |
| QG-STAB-04 | nem véges képpont a HDR jelenetpufferben: a 7.5 mátrixa (576 kép), valamint 3. szintű sérüléssel | 0; a NaN-anyagú próbaautó bukik, és az őr megnevezi az anyagot | `QG-STAB-04 --sprint W14` (CI), záráskor `--profile D-REF` | `game/evidence/W14/QG-STAB-04/` (autó × LOD × irány × profil tábla) |
| QG-MEM-02 | 10 autóváltás-ciklus (egy ciklus: a három autó egyszer körbe) és 10 garázs ↔ verseny váltás; mintavétel a 2. és a 10. ciklus után, mindkétszer **ugyanazzal** a betöltött autóval, különben a két autó eltérő erőforrásszáma hamis szivárgást jelezne | geometria-, textúra-, célpuffer- és figyelőszám változatlan (CI); heap-növekmény ≤ 5 MB (D-REF) | `QG-MEM-02 --sprint W14`, majd ugyanez `--profile D-REF` | `game/evidence/W14/QG-MEM-02/<profil>/` |
| W14-G1 | jármű-validátor, `hero` szint | 0 hiba mindhárom autón; minden sértő minta a várt szabály-azonosítóval bukik | `W14-G1` (benne `npm run vehicles:validate`) | `game/evidence/W14/W14-G1/` |
| W14-G2 | belső nézet, LOD0-val és (a `low`, `mobile` profil belső terével) LOD1-gyel | a szélvédő-kúpban 0 be nem jelentett találat, a bejelentett elemek ≤ 10 (zárt) / ≤ 120 (formula) sugár; sötét fedés a kilátási mezőben (4.5) 25–45% (zárt) / 10–30% (formula); a műszerfal 20 pillanatképre karakterre pontos, a változás ≤ 34 ms + 1 képkocka alatt látszik | `W14-G2 --car <autó>` (sugárrács, réteg-maszk, adat-teszt) | `game/evidence/W14/W14-G2/<autó>/` |
| W14-G3 | LOD-váltás a leíró távolságain (SC-LOD-PAIR; a plafon miatt kényszerített szint nem tárgya) | a sziluett legnagyobb eltérése ≤ 2 képpont (W04 4.5); az autó átlagos fénysűrűségének eltérése ≤ 3%; átúsztatás közben képkockánként ≤ 1% változás; az átmenet 0,20 s ± 1 képkocka | `W14-G3 --profile D-REF` | `game/evidence/W14/W14-G3/` |
| W14-G4 | költségvetés autónként | háromszög, anyaghely, hívásszám, textúraméret, letöltési bájt és GPU-memória a 4.3 korlátain belül, mind a három textúra-változatban | `W14-G4` (validátor + a betöltő könyvelése, W04 4.11) | `game/evidence/W14/W14-G4/` |
| W14-G5 | garázs | 1 megjelenítő kontextus (CI); autóváltás alatt a leghosszabb képkocka ≤ 50 ms; állandósult p95 ≤ 16,7 ms (D-REF), ≤ 33,3 ms (D-MIN, M-REF) | `W14-G5` (CI), majd `--profile D-REF`, `D-MIN`, `M-REF` | `game/evidence/W14/W14-G5/<profil>/` |
| W14-G6 | mezőny-változatosság, 100 seed, egyosztályos 20 autós mezőny | 0 ismétlődő színpár (4.7 távolság-szabálya) és rajtszám; a szimulációs hash változatlan | `W14-G6` | `game/evidence/W14/W14-G6/` |
| W14-G7 | jogi lezárás (tulajdonosi kapu) | ADR-008 autónként kitöltve; védjegy-ellenőrzés autó- és szponzornevenként, a tulaj aláírásával; tiltott-szó találat 0 | `W14-G7` (`owner.json`, W01 4.8) | `game/evidence/W14/W14-G7/`, `game/docs/adr/0008-vehicle-sourcing.md` |

CI-ben is kiadható: QG-LEGAL-01, QG-STAB-03, W14-G1, W14-G2, W14-G4, W14-G6 és a QG-MEM-02 számlálói. A QG-STAB-02 és -04 CI-ben funkcionális érvényű: a FAIL érvényes, a végleges PASS a D-REF ismétlésé. A többi csak a tulaj gépén vagy döntésével zárható; addig **NOT RUN**, a sprint **HOLD**. A QG-LOAD-02 teljes kapuja a W19-é: itt az asset-rész (W04) a hős-autók induló kötegével újramérve előzetes adat.

## 9. Nulla-regresszió ellenőrzőlista

Minden korábban PASS kapu a zárandó builden újrafut (`npm run gate -- all`); korábbi PASS nem vihető át, a nem mért sor NOT RUN. A tételes lista:

- [ ] W01: QG-CODE-01, QG-BUILD-01, QG-STAB-01, W01-G1…G5; W02: QG-SIM-01, QG-SIM-02, QG-CODE-02, QG-CODE-03, W02-G1…G4.
- [ ] W03: QG-STAB-01, QG-STAB-02, QG-STAB-04, QG-PERF-01, W03-G1…G6 — a W03-G2 betöltött hős-autóval, tükrökkel és műszerfallal is 20/20, a W03-G5 a garázson át is 1 kontextus.
- [ ] W04: QG-LOAD-02 (asset-rész), QG-LEGAL-01, QG-MEM-02, W04-G1…G5 — a legrosszabb eset köteg-összesítője a hős-autókkal is a korlát alatt.
- [ ] W05: QG-CODE-02, QG-RACE-01 (infrastruktúra), QG-STAB-02, W05-G1…G6; W06: QG-SIM-01, QG-HAND-01 (fizikai szint), QG-HAND-02, QG-HAND-03, QG-CODE-02, W06-G1…G6.
- [ ] W07: QG-HAND-01, QG-HAND-04, W07-G1…G6; W08: QG-STAB-02, QG-STAB-03, W08-G1…G5.
- [ ] W09: QG-AI-01, QG-RACE-01, QG-SIM-01, W09-G1…G5; W10: QG-AI-01 (kiegészítve), QG-SIM-01, W10-G1…G6.
- [ ] W11: QG-VIS-02, QG-PERF-01, QG-STAB-02, QG-STAB-04, QG-LEGAL-01, QG-MEM-02, W11-G1…G6; W12: QG-PERF-01, QG-STAB-02, QG-STAB-04, QG-VIS-02, W12-G1…G6.
- [ ] W13, ha addigra lezárult: QG-PERF-01 (legrosszabb eset), QG-HAND-02 (nedves), QG-SIM-01, QG-STAB-02, QG-STAB-04, W13-G1…G7 — a legrosszabb eset a hős-autókkal újramérve. Ha később zárul, ezt a mérést a W13 végzi el.

Érintett referenciák és szabályok:

- [ ] A W06–W10 szimulációs arany-hash-ei bitre változatlanok: a `data/cars/` és a `src/sim` nem módosult.
- [ ] A W08-G1 öt helyzete mindhárom autóval PASS; a W08 12.4 várt lépcsői a GT3 méreteire szólnak, a másik két autóé a saját `minArm` értékével számolva új referencia.
- [ ] A W11 és W12 arany-képei a mintaautóval változatlanok; az új autók arany-képei külön PR-ban rögzítve.
- [ ] A QG-PERF-01 a kontrollpályán a hős-autókkal is PASS, mindhárom percentilisre: D-REF p50 ≤ 12, p95 ≤ 16,7, p99 ≤ 25 ms; D-MIN és M-REF p50 ≤ 28, p95 ≤ 33,3, p99 ≤ 50 ms.
- [ ] A `selftest:gates` bővült: tiltott márkanév; második megjelenítő létrehozása; név szerinti csomópont-keresés a képkocka-ciklusban; futásidejű atlasz-összeállítás; hátrafelé néző tükör-normális; 19 fényezés; fizikai mező a `data/vehicles/` alatt; anizotróp anyag irányszög nélkül.
- [ ] A legacy tiltott útvonalain 0 változás a `699b8be` óta (a `901104b`-hez képest egyetlen megengedett sor); legacy modell nem került a `public/assets` alá.

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| A három hős-autó beszerzése költséges vagy lassú | csúszik a sprint | az autók egyenként készülnek el; a GT3 kapuinak PASS-ával a W15 indulhat, de amíg a másik kettő kapuja NOT RUN, a sprint HOLD, nem lezárt |
| A vásárolt modell licence nem engedi a webes terjesztést | jogi kockázat | a licenc-szöveg elolvasása és másolata az ADR-ben **vásárlás előtt**; kétség esetén írásos megerősítés az eladótól |
| A fiktív forma túl közel áll egy valódi autóhoz | arculati vagy jogi kifogás | saját formaterv; a tulaj jóváhagyása; védjegy-ellenőrzés |
| A belső tér költsége mobilon | QG-PERF bukás | mobilon a játékos autója LOD1 egyszerűsített belső térrel; tükrök szondából |
| A tükrök költsége | képkockaidő-többlet | körbeforgó frissítés; egyszerűsített menet; a profil adata, hogy szondát mutat-e |
| Az előmenet és a kaszkádok az autók fő menetbeli terhelését 2,8-szorosára növelik | QG-PERF-02 bukás, vagy nem marad keret a pályának | menetenkénti számvetés (4.3); típusonkénti példányosítás; LOD-plafon; a „marad" oszlop a W15 kerete |
| A 2048-as készlet nem fér az induló kötegbe | QG-LOAD-02 bukás | 1024-es induló változat, a nagyobb a `car:<autó>:hi` kötegben (W04 4.7); a keret nem nő |
| A kabin fedési sávja a modellezés végén bukik | újramodellezés | a kúp és a sáv mérése már a nyers, textúra nélküli hálón fut, a részletezés előtt |
| A sérülés-vizuál elvárása „valódi törés" | hatókör-növekedés | a leválasztható elemek és maszkok a vállalt szint; hálódeformáció külön ADR |

**Visszaállás:** az autók adatok, a megjelenítő kód külön modul; a szimuláció érintetlen.

1. **Hibás autó vagy fényezés:** az adatlap és az `assets.lock.json` előző változatának visszaállítása (egy PR), majd `npm run assets:pull`, `npm run vehicles:validate`. Ha nincs jó korábbi változat, az autó `data/vehicles/` alatti adatlapja kivehető: a garázs és a mezőny az adatlapokból épül, kódot módosítani nem kell. Kiadni csak a kapukon átment autót lehet; a mintaautó (W04) fejlesztői tartalék.
2. **Hibás megjelenítő kód** (LOD, tükör, garázs): a feladat PR-jének visszavonása (`git revert`), majd `npm run gate -- all --sprint W12`, amely a W14 előtti állapotot igazolja.
3. **Hibás matrica-atlasz:** csak az atlasz zárolási sora áll vissza; a fényezés-adat atlasz-mezőnévre hivatkozik, nem koordinátára.
4. A visszavont kapu státusza FAIL vagy NOT RUN, és bekerül a `plans/README.md` állapottáblájába.

## 11. Leadandók és Definition of Done

**Leadandók:** három hős-autó forrásfájlokkal, négy LOD-dal és adatlappal; textúrakészletek három változatban; közös matrica- és számatlasz, legalább 12 fiktív szponzor, osztályonként legalább 20 fényezés; kibővített validátor és `vehicles:validate`; belső tér, tükrök, fényezés, sérülés-vizuál megvalósítása; LOD-választó plafonnal; garázs-jelenet keringő állvánnyal; ADR-008; licenc-bejegyzések; arany-képek; a kapuk sorai a `tools/gates.json`-ban; mérési útmutató a tulajnak; `game/evidence/W14/`.

**Átadott felületek:** a „marad" oszlop (4.3), a szponzor-készlet és a hős-autók (W15); az autótípusonkénti hívás- és memóriaadat (W16, W19); `VehicleVisualSpec`, `Livery`, `GarageController` és a műszerfal-formázó (W17); `Driver_Head`, `Exhaust_*` (W18); törlő-söprés, `Light_Rain`, a füst kibocsátási pontjai (W13); stabil autó- és fényezés-azonosítók (W20 4.6); mesterfájl és csomópont-szerződés (U05).

**Kész, ha:**

- [ ] a T-W14-01…12 lezárva, bizonyítékkal;
- [ ] QG-LEGAL-01, QG-STAB-03, a QG-MEM-02 számlálói, W14-G1, W14-G2, W14-G4, W14-G6 **PASS** mindhárom autóval;
- [ ] QG-STAB-02, QG-STAB-04, W14-G3, a QG-MEM-02 heap-része (D-REF), QG-PERF-02 és W14-G5 (D-REF, D-MIN, M-REF) PASS a tulaj mérésével, QG-VIS-01 (jármű és nézet) a pontozásával, W14-G7 az aláírásával; amíg bármelyik NOT RUN, a sprint HOLD;
- [ ] a 2.2 táblázat V-01…V-04 tétele lezárva; a 4.13 semleges értékei közül egy sem aktív a záró builden (a W13 jelzése kivétel, ha az a sprint még nyitott);
- [ ] a 9. fejezet listája kipipálva;
- [ ] a `plans/README.md` állapottáblája frissítve.

## 12. Függelék

### 12.1. Típusvázlatok

```ts
interface VehicleVisualSpec {                    // data/vehicles/<autó>.json
  readonly id: string;                          // validált azonosító, pl. 'apx-gt3'
  readonly carClass: string;                    // data/cars/<osztály>.json; áttétel, tengelytáv, doboz onnan
  readonly assetId: string;
  readonly contract: 'sample' | 'hero';
  readonly anchors: CarAnchors;                 // W08 12.1, a talajszinti forgásponthoz mérve
  readonly declaredOccluders: readonly string[];
  readonly occlusionBand: readonly [number, number];   // 0…1, a 4.5 kilátási mezőjében
  readonly spokeCount: number;                  // tárcsánként, 4.8
  readonly liveryIds: readonly string[];        // legalább 20
}

interface LodPolicy {                           // data/vehicles/lod.json, profilonként
  readonly playerLod: 0 | 1; readonly garageLod: 0 | 1;
  readonly maxLod1: number; readonly maxLod2: number;  // ellenfelek plafonja
  readonly coarsenFactor: number;               // 1,1
  readonly fadeSec: number;                     // 0,20
  readonly shadowCasters: number | 'all';
}

/** Tiszta függvény; d_e a 4.3 szerint, a pillanatnyi render-skála nélkül. */
function effectiveDistanceM(distM: number, fovDeg: number, baseHeightPx: number): number;

interface Livery {
  readonly id: string;
  readonly base: ColorLinear; readonly accent: ColorLinear;
  readonly metallic: number; readonly clearcoatRoughness: number;
  readonly patternId: string;
  readonly sponsors: readonly { slot: string; logoId: string }[];  // logoId: mező a közös atlaszban
}                                               // a rajtszám a W09 mezőny-adatából jön

type Level = 0 | 1 | 2 | 3;
interface DamageVisualState {
  aero: Level; suspension: Level; engine: Level;     // W10
  suspensionCorner: number;                          // W10; −1, ha nincs
  scratch: Uint8Array;                               // 8 zóna, 0…3 (4.9)
}

interface MirrorScheduler { /** Képkockánként legfeljebb egy tükröt ad vissza frissítésre. */ next(frameIndex: number): 'L' | 'R' | 'C' | null; }

interface GarageController {                    // a W17 menüje hívja
  select(carId: string, liveryId: string): Promise<Result<void, AssetError>>;
  setLivery(liveryId: string): void;
  dispose(): void;                              // garázs-hatókör zárása
}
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
| valódi márkás letöltött modellek vegyes (CC BY, CC BY-NC-SA) és ismeretlen licenccel | fiktív márkák, terjeszthető licenc, ADR és nyilvántartás |
| a modellfájlok a repón kívül | tartalom-tároló zárolt hash-ekkel (W04) |
| 234 ezer háromszöges modell mesterségesen 935 ezerre négyszerezve, 2 milliós céllal | 150–300 ezres LOD0, validált lánc; a költségvetés felső korlát, részlet nélküli finomítás tilos |
| belső nézet vágósíkkal a héjban | valódi belső tér, validált szélvédő-kúp és fedési sáv |
| egyszínű lap a tükör helyén | valódi tükörkép szögfelező síkkal, korlátozott frissítéssel; gyengébb profilon szonda |
| garázs második megjelenítő kontextussal | egy megjelenítő, saját jelenet és erőforrás-hatókör |

### 12.4. Ellenőrző számpéldák

**LOD-felosztás a rajtrácson.** Utolsó rajthely, álló autó: kartáv 5,6 m, látószög 60°, 1080 soros kép, 8 m-es rajtosztás. `tan 30° / tan 25°` = 1,238; az `i`-edik előttünk álló autó hatásos távolsága 1,238 · (5,6 + 8i) m. A 12 / 40 / 120 m-es határokkal: LOD1 az 1–3. (16,8–36,6 m), LOD2 a 4–11. (46,6–115,9 m), LOD3 a 12–19. autó (125,8 m-től) — 3 / 8 / 8, ahogy a számvetésben.

**Hívásszám** három típussal: fő menet (12 + 5 mozgó csomópont) + 3 · 8 + 3 · 3 + 3 · 1 = 53; előmenet ennél a játékos 2 és típusonként 1 átlátszó anyagával kevesebb: 48; árnyék: közeli kaszkádonként 2 (játékos: test, kerék) + 3 · 2 + 3 = 11, távolinként 3, összesen 28.

**Kabin-takarás.** Egyszerűsített kabinnal (műszerfal, motorháztető, A-oszlop, tetőkeret, ajtóvonal; formulánál perem, orr, glória, első kerék), sugárrácson, 68°-os látószögnél:

| Változat | Teljes képen | A 4.5 kilátási mezejében | Bejelentett sugár a kúpban |
|---|---|---|---|
| zárt kabin, hat méretváltozat | 36–68% | 17–35% | 0–4 |
| formula, három méretváltozat | 39–46% | 20–28% | 60–108 |

A teljes képen tehát egyik sáv sem volna megbízhatóan elérhető. A számítás bukókeret nélküli, a zárt kabin értéke alsó becslés: ezért marad a 25%-os alsó határ. A hős-autó értékét a W14-G2 méri, ez a táblázat csak a sáv elérhetőségét mutatja. Az első kerék önmagában (0,72 m átmérő, belső él 0,75 m-re a középsíktól, szemmagasság 0,78–0,82 m) 1,75 m-es tengelytávolságnál 0–3, 1,95 m-nél 5–10, 2,1 m-nél 13–21 sugarat metsz, a kormánykitéréstől alig függően.

**Tükör-normális.** Szem (−0,35; 1,05; 0,10) m, a bal, középső és jobb tükör közepe (−0,95; 0,95; −0,65), (0; 1,18; −0,45), (0,95; 0,95; −0,65) m, `r` = +Z: a szögfelező 19,5°, 17,1°, illetve 30,0°-kal tér el a +Z-től. Ha a normális egyszerűen +Z volna, a visszavert irány ennek kétszeresével — 39°, 34°, 60° — térne el.

**Kerék.** 300 km/h, 0,35 m: 238 rad/s, azaz 114° lépésenként és 227° képkockánként 60 FPS-en. Fél küllőosztás tíz küllőnél 18°/képkocka: 60 FPS-en 23,8, 30 FPS-en 11,9 km/h.
