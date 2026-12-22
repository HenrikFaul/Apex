# W04 — Asset-pipeline: GLB/meshopt/KTX2, LOD, manifest, worker-betöltő, cache, licencek

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | Web |
| Előfeltétel | W01 kilépési kapui (a W02–W03 kapuival párhuzamosan futtatható; a betöltő bekötéséhez a W02 állapotgépe és a W03 burka kell) |
| Érintett könyvtárak | `game/tools/assets/**`, `game/src/assets/**`, `game/assets-src/**` (forrás-leírók), `game/public/assets/**`, `game/data/licenses.json`, `game/schemas/**`, `game/tests/**` |
| Tiltott területek | a legacy; a legacy modellek bármilyen másolása a `game/public/assets` alá licenc-bejegyzés nélkül |
| Kapcsolódó hibák | DEF-006, DEF-007, DEF-009, DEF-010, DEF-025, DEF-027, DEF-036, DEF-039 |
| Kapcsolódó kapuk | QG-LOAD-02 (asset-rész), QG-LEGAL-01, QG-MEM-02; sprintkapuk: W04-G1…G5 |
| Átvett elemek | a legacy csomópont-elnevezési szerződése (`vehicle_rig_map.json`), az asset-ellenőrző szempontjai (`scripts/verify_assets.py`) |
| Közös szabályok | `plans/KOZOS_ALAP.md`, `plans/SPRINT_TERKEP.md` W04 szakasza |

## 1. Cél és eredmény

**Cél:** minden asset offline előkészítve, tartalom-hash-sel azonosítva, költségvetéssel és licenccel érkezik a játékba; a futásidejű betöltés csak letölt, dekódol és feltölt — a főszál blokkolása nélkül.

**Mérhető eredmények:**

1. Egy futamhoz szükséges induló készlet hideg gyorsítótárral, 50 Mbit/s kapcsolaton ≤ 4,0 másodperc alatt betölt D-REF gépen; közben nincs 100 ms-nál hosszabb főszál-blokk.
2. Ugyanaz a forrás két futtatásban és két gépen **bájtra azonos** kimenetet ad.
3. A költségvetést sértő asset megbuktatja a buildet.
4. Hiányzó vagy hibás asset **explicit hibaállapot** — nincs néma tartalék.
5. Az éles csomagban nincs licenc nélküli, nem terjeszthető vagy valódi márkát hordozó asset.
6. 50 betöltés–ürítés ciklus után a memória és a GPU-erőforrásszám változatlan.

**Nem cél:** a végleges autók és pályák tartalma (W14–W16). Ez a sprint a csővezetéket építi, saját készítésű és szabad felhasználású mintaassetekkel.

## 2. Kiinduló állapot

A legacy betöltési láncának minden eleme a futásidőben, a főszálon dolgozik:

- A rajt megvárja a játékos modelljét és nyolc AI-modellt: [index.html:43294] `const _needAI=_ref11glbOff()?(IS_MOBILE?1:6):(IS_MOBILE?3:8);`, legfeljebb 45 másodpercig: [index.html:43306] `(isFinite(_gw)&&_gw>=1000&&_gw<=300000)?_gw:(IS_MOBILE?12000:45000)));` (DEF-006).
- A feldolgozás három párhuzamos „munkás" a főszálon: [index.html:37326] `await Promise.all(_heap82Part("parse")?[worker()]:[worker(),worker(),worker()]);`.
- A modellek cseréje verseny közben is folyik: [index.html:37183] `if(mode==="race"||mode==="countdown")swapAIVisuals();}` (DEF-010).
- A háromszög-négyszerezés a saját megjegyzése szerint sem ad részletet: [index.html:35797] `ŐSZINTE MEGJEGYZÉS: a sík felezés önmagában NEM ad új részletet` (DEF-025).
- Kép a forrásba ágyazva: [index.html:3393] `const IMG={menu:"data:image/jpeg;base64,` (DEF-009).
- A modellek nincsenek a repóban: [.gitignore:3] `assets/models/vehicles/*.glb` — a build nem reprodukálható (DEF-036).
- Az alapértelmezett autó valódi márkás, letöltött modell: [index.html:37268] `const DEFAULT_GLB_BY_CAT={gt3:["gt3","porsche-992-gt3r"],` (DEF-039).

**Ami átvehető:** a legacy csomópont-elnevezési szerződése (kerekek, kormány, féknyereg, féktárcsa, szárny, kamera-horgonyok) jó kiindulás a jármű-assetek validálásához; az asset-ellenőrző szkript szempontjai (fejléc, háromszögszám, UV, kötelező csomópontok, kerék-forgáspont, PBR-csatornák) az új validátor ellenőrzőlistájába kerülnek.

**Az új váz állapota (`main`, `1337a69`):** létezik manifest-séma, manifest-olvasó modul, ellenőrző szkript és licenc-fájl — a W01 v0 szintjén. Ez a sprint v1-re bővíti őket; a T-W04-01 méri fel az eltérést.

## 3. Hatókör

**Benne van:** forrás-leírók; offline eszközlánc (validálás, optimalizálás, LOD, tömörítés, textúra-átalakítás, HDRI-előkészítés, csomagolás, jelentés); manifest v1 kötegekkel és költségvetés-ellenőrzővel; bináris tárolás és `assets:pull`; futásidejű betöltő prioritással, megszakítással, őszinte folyamatjelzéssel; worker-dekódolás és időszeletelt GPU-feltöltés; gyorsítótár; memória-könyvelés és fogantyúk; licenc-eszközök; mintaassetek.

**Nincs benne:** hangminták kódolásának részletei (W18 — a csővezeték helye elkészül); a szolgáltatásmunkás és az offline mód (W20); pálya-geometria generálása (W05).

## 4. Műszaki specifikáció

### 4.1. Alapelvek

1. Ami offline elvégezhető, az **nem futhat a böngészőben**: egyszerűsítés, összevonás, atlasz, tömörítés, mip-képzés, környezettérkép-előszűrés.
2. Az asset azonosítója a tartalma: a fájlnév tartalmazza a hash első nyolc jegyét, a manifest a teljes sha256-ot.
3. A költségvetés build-időben kényszerített, nem futásidőben „kezelt".
4. Licenc nélkül nincs asset.
5. A betöltő kimenete vagy kész erőforrás, vagy típusos hiba — harmadik eset nincs.

### 4.2. Koordináta- és egységszerződés

A világ jobbsodrású, az Y tengely felfelé mutat, 1 egység = 1 méter. A jármű hossztengelye a helyi −Z („előre"), a jobb oldala a +X. A jármű forgáspontja a talajszinten, a tengelytáv felezőpontjában van. A kerék forgáspontja a kerék középpontja, forgástengelye a helyi X. Ezt a validátor minden jármű-asseten ellenőrzi, és a `04_CEL_ARCHITEKTURA.md` rögzíti a szimuláció számára is.

### 4.3. Forrás-leíró

Minden assethez tartozik egy leíró a `game/assets-src/<fajta>/<azonosító>/asset.json` alatt:

| Mező | Tartalom |
|---|---|
| `id`, `kind` | stabil azonosító; `car` \| `track-piece` \| `prop` \| `texture-set` \| `hdri` \| `audio` |
| `source` | a forrásfájl(ok) hivatkozása és sha256-ja |
| `licenseId` | hivatkozás a licenc-nyilvántartásra |
| `budgets` | háromszög LOD-onként, anyaghelyek, textúraméretek, bájtkorlát |
| `lods` | előre gyártott LOD-fájlok vagy egyszerűsítési arány és hibaküszöb |
| `textures` | szerepek (alapszín, normál, ORM, emisszív), célméret, színtér, tömörítési mód |
| `anchors` | elvárt csomópontok (járműnél a 4.4 szerint) |
| `variants` | `desktop`, `mobile` eltérései |
| `devOnly` | igaz, ha éles csomagba nem kerülhet |

### 4.4. Jármű-szerződés (csomópontok)

Kötelező: `Body`, `Wheel_FL`, `Wheel_FR`, `Wheel_RL`, `Wheel_RR`, `SteeringWheel`, `Cam_Cockpit`. Ajánlott: `Caliper_*`, `BrakeDisc_*`, `Wing_Rear`, `DRS_Flap`, `Cam_Hood`, `Cam_TCam`, `Mirror_L`, `Mirror_R`, `Interior`. A validátor ellenőrzi: a kerekek helyzete tükrös és a tengelytáv a járműosztály tartományában van; a jármű hossza 3,5–5,8 m; a forgáspont a 4.2 szerinti; a `Cam_Cockpit` a karosszéria határoló térfogatán belül, a `Body` belső felületétől legalább 0,15 m-re van (ezt a W08 kamera-invariánsa és a W14 belső tere használja). Hiányzó kötelező csomópont build-hiba; a futásidőben **nincs** név szerinti keresgélés vagy heurisztikus kerékfelismerés.

### 4.5. Az offline eszközlánc lépései

Parancs: `npm run assets:build [-- --only <azonosító>]`. A lépések:

1. **Importálás és normalizálás:** egység, tengelyek, transzformációk alkalmazása; beágyazott fények és kamerák eltávolítása (a horgonyok kivételével).
2. **Validálás:** méret-ésszerűség; forgáspontok; csomópont-szerződés; UV megléte; elfajult háromszögek; anyaghelyek száma; textúraméretek; színtér-jelölések. Hiba esetén a build megáll, az üzenet megnevezi az assetet, a csomópontot és a teendőt.
3. **Geometria:** duplikátum-szűrés, hegesztés, csúcsgyorsítótár szerinti átrendezés, kvantálás, meshopt-tömörítés. LOD: elsődlegesen előre gyártott; egyébként egyszerűsítő rögzített hibaküszöbbel. A LOD-lánc hibáját (képernyőtéri eltérés a váltási távolságon) a lépés jelenti.
4. **Textúrák:** átméretezés a költségvetésre, ORM-csomagolás (R = takarás, G = érdesség, B = fémesség), mip-lánc, KTX2 kódolás (normál és ORM nagy minőségű módban, alapszín a profil szerint), helyes színtér-jelöléssel. Mobil változat fele méretben.
5. **HDRI:** forrásból előszűrt környezettérkép (mip-lánccal), a nap irányának és fényerejének kivonása metaadatként.
6. **Csomagolás:** kimenet a `public/assets/<fajta>/<azonosító>.<hash8>.<kiterjesztés>` útvonalra; manifest-bejegyzések és kötegek frissítése.
7. **Jelentés:** assetenként háromszög LOD-onként, anyaghelyek, textúra- és GPU-memória becslés, bájtméret; költségvetés-sértés esetén bukás.

Determinizmus: az eszközök verziója rögzített, a kódolók egyszálú, determinisztikus módban futnak; a kimenet nem tartalmaz időbélyeget.

### 4.6. Költségvetések assetosztályonként

| Osztály | Háromszög (LOD0 / 1 / 2 / 3) | Anyaghely | Textúra (desktop / mobil) | GPU-memória |
|---|---|---|---|---|
| Hős-autó (játékos) | 150–300 e / 60 e / 15 e / 3 e | ≤ 12 | 2048 / 1024 (ultra profilon a karosszéria 4096) | ≤ 64 MB / ≤ 16 MB |
| Mezőny-autó | — / 60 e / 15 e / 3 e | ≤ 8 | 1024 / 512 | ≤ 14 MB / ≤ 4 MB |
| Pálya közeli réteg (úttest, rázókő, fal) | pályánként ≤ 600 e | ≤ 16 | 2048 / 1024 | ≤ 300 MB / ≤ 120 MB |
| Környezet-készlet elem | ≤ 20 e / 5 e / 1 e | ≤ 4 | 1024 / 512 | készletenként ≤ 300 MB / ≤ 100 MB |
| HDRI | — | — | 2048×1024 forrás, előszűrt lánc | ≤ 24 MB / ≤ 8 MB |

A teljes futam GPU-becslése nem lépheti túl a QG-MEM-01 korlátját (1,5 GB / 0,5 GB); a köteg-összesítő ezt build-időben ellenőrzi a legrosszabb esetre (legnagyobb pálya + 20 autó).

### 4.7. Manifest v1 és kötegek

Bejegyzés mezői a v0-n felül: `files[]` (útvonal, sha256, bájt, szerep: `lod0`…`lod3`, `albedo`, `normal`, `orm`, …), `gpuBytesEstimate`, `trisPerLod[]`, `materialSlots`, `bounds`, `anchors`, `variants`, `bundles[]`, `pipelineVersion`, `sourceRef`, `devOnly`.

Kötegek:

| Köteg | Tartalom | Letöltési korlát (desktop / mobil) |
|---|---|---|
| `core` | felület, betűk, alap-HDRI | ≤ 3 MB / ≤ 2 MB |
| `start:<pálya>:<autó>` | **induló készlet**: a pálya közeli rétege, a játékos autó LOD0-ja, a mezőny LOD1-e, az időjárás HDRI-je | ≤ 20 MB / ≤ 8 MB |
| `track:<pálya>:far` | távoli környezet, magasabb részletek | háttérben folyamatosan |
| `car:<autó>:hi` | ultra textúrák | igény szerint |
| `audio:<készlet>` | hangminták | ≤ 6 MB / ≤ 3 MB |

Az induló készlet korlátja a QG-LOAD-02-ből következik: 50 Mbit/s mellett 20 MB kb. 3,2 másodperc. A menüben a kiválasztott pálya és autó induló készlete a háttérben előtöltődik, így a tipikus rajt meleg gyorsítótárból megy.

### 4.8. Bináris tárolás és reprodukálhatóság (ADR-004)

A futásidejű binárisok tartalom-címzett objektumtárban élnek; a repóban az `assets.lock.json` rögzíti minden fájl sha256-ját, méretét és letöltési címét. `npm run assets:pull` a zárolás szerint letölt és hash-t ellenőriz; a CI a zárolás hash-ével gyorsítótáraz. A forrásfájlok (modellező-fájlok, eredeti textúrák) külön előtagon vannak, a buildhez nem kellenek. A döntést ADR rögzíti a költség és a tárhely-korlátok mérlegelésével; ha a tulaj a Git LFS-t választja, a zárolási fájl és az ellenőrzés változatlan marad. A QG-BUILD-01 innentől az `assets:pull` lépést is tartalmazza.

### 4.9. Futásidejű betöltő

```
AssetManager.loadBundle(bundleId, { priority, signal })
  → Promise<Result<BundleHandle, AssetError>>
```

- **Sorrend és párhuzamosság:** legfeljebb hat egyidejű letöltés; prioritás: induló készlet → közeli réteg → távoli.
- **Folyamatjelzés:** a manifestből ismert összbájt alapján; a százalék a tényleges letöltött és dekódolt bájtokból számolódik (letöltés 70%, dekódolás és feltöltés 30% súllyal). Becsült vagy mesterséges haladás tilos.
- **Megszakítás:** az állapotgép `CANCEL_LOAD` eseménye megszakítja a letöltéseket és a dekódolást; a részeredmények felszabadulnak.
- **Újrapróbálás:** hálózati hibára kétszer, növekvő várakozással; 404-re soha.
- **Sértetlenség:** a méret mindig ellenőrzött; a teljes hash fejlesztői és CI-buildben, éles buildben kapcsolható.
- **Dekódolás workerben:** geometria- és textúra-dekódoló munkáskészlet (desktop 4, mobil 2 szál), átadott pufferekkel.
- **GPU-feltöltés időszeletelve:** a főszálon képkockánként legfeljebb 4 ms jut feltöltésre; így betöltés közben sincs hosszú blokk.
- **Hibák:** `NOT_IN_MANIFEST`, `NETWORK`, `HTTP_STATUS`, `SIZE_MISMATCH`, `INTEGRITY`, `DECODE`, `BUDGET_EXCEEDED`, `ABORTED`. Minden hiba a `Loading` állapot hibaágára megy, a hibaképernyő megnevezi az assetet és a kódot.

### 4.10. Gyorsítótár

Cache Storage, a hash-elt cím a kulcs (a tartalom változhatatlan). A manifest verzióváltásakor a már nem hivatkozott bejegyzések törlődnek. Kvóta-ellenőrzés a böngésző tárhely-becslésével; kvótahiánynál kötegszintű, legrégebben használt elv szerinti ürítés, naplózva. A kiszolgáló a hash-elt fájlokra változhatatlan gyorsítótár-fejlécet ad (W01).

### 4.11. Memória-könyvelés és fogantyúk

- Minden betöltött asset bejegyzi a CPU- és GPU-bájtjait; `AssetManager.stats()` kötegenként és összesítve ad értéket a mérő-overlaynek (W03).
- `AssetHandle`: megtartás és elengedés számlálóval; a köteg elengedésekor a GPU-erőforrások az erőforrás-hatókörön (W02) át szabadulnak fel.
- Profil-költségvetés túllépése fejlesztői buildben hiba; éles buildben a távoli köteg kimarad, **látható** figyelmeztetéssel a naplóban és a telemetriában — soha nem csendben.

### 4.12. Licenc-nyilvántartás és karantén

- `data/licenses.json`: a W01 mezői + `proofFile` (a licencszöveg vagy számla tárolt másolata), `containsRealBrand`, `brandLicenseRef`.
- `npm run assets:license-report`: kreditlista a játék számára, és bukás, ha: hiányzik a bizonyíték; a licenc nem engedi a nyilvános terjesztést; valódi márka szerepel licenc-hivatkozás nélkül.
- **Karantén-lista:** a legacy modellkészletei (a `03_UJRAHASZNOSITASI_LELTAR.md` sorolja fel) nem terjeszthető státusszal; az éles csomagba nem kerülhetnek.
- `devOnly` asset csak fejlesztői buildben töltődik; az éles build kihagyja, és egy teszt a `dist` tartalmában keresve bizonyítja a hiányát.

### 4.13. Mintaassetek

Saját készítésű vagy közkincs forrásból: egy egyszerű „szürke" autó a teljes csomópont-szerződéssel és négy LOD-dal; egy textúrakészlet (alapszín, normál, ORM); egy kis HDRI; egy környezeti elem három LOD-dal. Mindegyikhez licenc-bejegyzés. Ezekkel dolgozik a W05–W13, amíg a W14 hős-autói el nem készülnek.

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. Futásidőben tilos az összevonás, atlasz, szubdivízió és a név-alapú heurisztika. Licenc-bejegyzés nélkül semmi nem kerülhet a `public/assets` alá.

**T-W04-01 — Állapotfelmérés**
Cél: a meglévő manifest-kód, séma és ellenőrző összevetése a 4.7 és 4.12 pontokkal. Elfogadás: `game/evidence/W04/gap-report.md` megfelelőségi táblával. Kódmódosítás ebben a feladatban nincs.

**T-W04-02 — Forrás-leíró és a csővezeték váza**
Cél: 4.3 és 4.5 kerete. Lépések: leíró-séma; `assets:build` parancs lépés-regiszterrel; `--only` szűrő; lépésenkénti jelentés; rögzített eszközverziók. Elfogadás: a parancs egy üres és egy mintaleíróval fut; hibás leíróra pontos üzenetet ad.

**T-W04-03 — Geometria-lépések**
Cél: validálás (4.2, 4.4), optimalizálás, LOD, tömörítés. Lépések: a validátor minden szabálya külön, tesztelt függvény; szintetikus hibás modellek a tesztekhez (hiányzó kerék, rossz forgáspont, rossz méret, túl sok anyaghely); LOD-hibamérő. Elfogadás: a mintaautó átmegy; minden hibás minta a várt üzenettel bukik.

**T-W04-04 — Textúra- és HDRI-lépések**
Cél: 4.5/4–5. Lépések: átméretezés, ORM-csomagolás csatorna-ellenőrzéssel, KTX2 kódolás determinisztikus módban, színtér-jelölés, mobil változat; HDRI előszűrés és nap-metaadat. Elfogadás: a kimenet két futásban azonos hash-ű; a színtér-hibás minta bukik.

**T-W04-05 — Manifest v1, kötegek, költségvetés-ellenőrző**
Cél: 4.6 és 4.7. Lépések: séma-bővítés verzióemeléssel; köteg-definíciók; köteg-összesítő; legrosszabb eset GPU-becslése; költségvetés-sértő minták. Elfogadás: W04-G2.

**T-W04-06 — Tárolás és `assets:pull`**
Cél: 4.8. Lépések: ADR megírása; zárolási fájl; letöltő hash-ellenőrzéssel; CI-gyorsítótár; a reprodukálható build tesztjének bővítése. Tiltás: hozzáférési kulcs nem kerülhet a repóba. Elfogadás: W04-G5 — tiszta klónból `assets:pull` + `build` kétszer azonos.

**T-W04-07 — Betöltő: letöltés, prioritás, megszakítás, hibák**
Cél: 4.9 hálózati része. Lépések: állapotgép a kötegbetöltésre; prioritási sor; megszakítás; újrapróbálás; folyamatjelzés; hibatípusok; bekötés a `Loading` állapotba. Elfogadás: egységtesztek szimulált hálózattal (lassú, 404, 500 majd siker, megszakadó, részleges); W04-G3.

**T-W04-08 — Worker-dekódolás és időszeletelt feltöltés**
Cél: 4.9 dekódoló része. Lépések: munkáskészlet; pufferátadás; feltöltési sor 4 ms-os képkocka-kerettel; hosszúfeladat-figyelő a tesztben. Elfogadás: a 20 MB-os mintakészlet betöltése közben nincs 100 ms-nál hosszabb főszál-blokk (D-REF: a tulaj méri; CI: funkcionális).

**T-W04-09 — Gyorsítótár**
Cél: 4.10. Lépések: tárolás, verzióváltási takarítás, kvótakezelés, naplózás. Elfogadás: tesztek a találatra, a verzióváltásra és a kvótahiányra; meleg betöltés ≤ 1,0 s.

**T-W04-10 — Memória-könyvelés, fogantyúk, szivárgás-teszt**
Cél: 4.11. Lépések: könyvelés, statisztika az overlaynek, számlált fogantyúk, köteg-ürítés, 50 ciklusos teszt. Elfogadás: QG-MEM-02 a betöltés–ürítés ciklusra.

**T-W04-11 — Licenc-eszközök, karantén, mintaassetek**
Cél: 4.12 és 4.13. Lépések: jelentés-parancs; karantén-lista beolvasása; `devOnly` kizárás és az éles csomagot átvizsgáló teszt; a négy mintaasset elkészítése licenc-bejegyzéssel. Elfogadás: QG-LEGAL-01 és W04-G4.

## 6. Kódminőségi elvárások

- Az eszközlánc minden lépése tiszta függvény-határú: bemenet fájlok és leíró, kimenet fájlok és jelentés; a lépések külön tesztelhetők.
- A betöltő hálózati rétege absztrahált (a tesztek szimulált hálózattal futnak, valódi kérés nélkül).
- A munkásokkal folytatott üzenetváltás típusos; ismeretlen üzenet hiba.
- A hibák üzenete megnevezi az asset azonosítóját, a lépést és a teendőt.
- A `src/assets` nem importál megjelenítést; a GPU-erőforrás létrehozása a `render` réteg feltöltő-felületén át történik.
- Nincs „ha nem sikerül, töltsünk be valami mást" ág.

## 7. Tesztterv

**1. Statikus:** típus, lint, sémák; a zárolási fájl és a manifest egyezése.

**2. Egységtesztek**
- Leíró-validáció: hiányzó mező, ismeretlen fajta, rossz költségvetés.
- Jármű-validátor: minden szabályra pozitív és negatív minta (hiányzó `Wheel_RL`, 0,3 m-rel eltolt forgáspont, 7 m-es jármű, a karosszérián kívüli `Cam_Cockpit`).
- ORM-csomagolás: csatornák helye és színtere.
- Költségvetés-ellenőrző: határérték alatt, pontosan a határon, fölötte.
- Köteg-összesítő és legrosszabb eset becslése.
- Betöltő-állapotgép a hét hálózati esettel; a folyamatjelzés monoton és 100%-on végez.
- Gyorsítótár: találat, verzióváltás, kvótahiány.
- Fogantyú-számlálás: dupla elengedés hibája, elengedés utáni használat hibája.
- Licenc-szabályok: hiányzó bizonyíték, nem terjeszthető licenc, márka hivatkozás nélkül.

**3. Determinisztikus szcenáriók:** a csővezeték a négy mintaassetre kétszer futtatva azonos hash-listát ad (W04-G1).

**4. Integráció:** forrás → csővezeték → manifest → betöltő → megjelenítés a kalibrációs jelenetben (W03); megszakítás betöltés közben; hibás asset a `Loading` hibaágára visz.

**5. Böngészős füstteszt:** a mintakészlet betölt, megjelenik, konzolhiba nincs; 50 betöltés–ürítés ciklus.

**6. Képernyős és teljesítményteszt (D-REF, M-REF):** hideg betöltés fojtott, 50 Mbit/s kapcsolaton; meleg betöltés; hosszúfeladat-figyelés; a mintaautó LOD-váltásainak szemrevételezése rögzített távolságokon.

**7. Kézi próba:** a tulaj lassú hálózatot szimulálva indít betöltést, megszakítja, majd újraindítja; a folyamatjelző őszinte, a megszakítás azonnali.

## 8. QA-kapuk

**Belépési kapuk:** W01 kilépési kapui; a betöltő bekötéséhez W02 és W03.

**Kilépési kapuk:**

| Kapu | Mérőszám | Küszöb | Mérés | Bizonyíték |
|---|---|---|---|---|
| QG-LOAD-02 (asset-rész) | induló készlet betöltése 50 Mbit/s-on | hideg ≤ 4,0 s, meleg ≤ 1,0 s; főszál-blokk ≤ 100 ms | teljesítmény-harness, D-REF | `evidence/W04/QG-LOAD-02/` |
| QG-LEGAL-01 | licenc-sértések | 0 | `npm run assets:license-report` | `evidence/W04/QG-LEGAL-01/` |
| QG-MEM-02 | növekmény 50 betöltés–ürítés után | heap ≤ 5 MB; GPU-erőforrásszám változatlan | füstteszt | `evidence/W04/QG-MEM-02/` |
| W04-G1 | a csővezeték determinisztikus | két futás hash-listája azonos | szcenárió | `evidence/W04/W04-G1/` |
| W04-G2 | a költségvetés kényszerített | minden sértő minta megbuktatja a buildet | egységteszt + `selftest:gates` | `evidence/W04/W04-G2/` |
| W04-G3 | nincs néma tartalék | hiányzó/hibás asset → hibaállapot a kóddal | integrációs teszt | `evidence/W04/W04-G3/` |
| W04-G4 | az éles csomag tiszta | 0 `devOnly`, 0 nem terjeszthető, 0 márkás asset a `dist`-ben | csomag-átvizsgáló teszt | `evidence/W04/W04-G4/` |
| W04-G5 | reprodukálható build assetekkel | `assets:pull` + `build` kétszer azonos | CI | `evidence/W04/W04-G5/` |

## 9. Nulla-regresszió ellenőrzőlista

- [ ] W01–W03 kapui újrafuttatva PASS (ahol a tulaj mérése kell, a korábbi PASS érvényes, ha a mért kód nem változott; változás esetén újramérés).
- [ ] A QG-BUILD-01 az `assets:pull` lépéssel bővítve is PASS.
- [ ] A kalibrációs jelenet arany-képei változatlanok.
- [ ] Az SC-DET-01 hash-naplója változatlan.
- [ ] A manifest-séma verzióemelése migrációs megjegyzéssel; a v0 manifest olvasása hibát ad érthető üzenettel.
- [ ] A `selftest:gates` bővült: költségvetés-sértő asset, nem terjeszthető licenc, márka hivatkozás nélkül, `devOnly` az éles csomagban.
- [ ] A legacy tiltott útvonalai érintetlenek; legacy modell nem került a `public/assets` alá.

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| A kódolók nem determinisztikusak több szálon | W04-G1 bukik | egyszálú, rögzített beállítású kódolás; verziórögzítés |
| KTX2 vagy a dekódoló nem támogatott egy célböngészőben | fekete textúrák | a `RenderCaps` alapján választott formátum; a nem támogatott eset explicit hiba, nem csendes |
| A tárhely költsége vagy korlátja | elakadó build | ADR-004 mérlegel; a zárolási fájl tárolófüggetlen |
| Az induló készlet nem fér a 20 MB-ba | QG-LOAD-02 bukik | LOD- és textúra-költségvetés szigorítása; a távoli tartalom háttér-kötegbe |
| Nincs elég jogtiszta mintaasset | elakadó sprintek | saját készítésű egyszerű modellek; a W14 végleges tartalma később jön |
| A munkások memóriaigénye mobilon | összeomlás | két szál, kötegelt dekódolás, memória-könyvelés a munkásokra is |

**Visszaállás:** a csővezeték és a betöltő új modulok; a W01–W03 kapui nélkülük is állnak. A manifest v1 hibája esetén a v0 ellenőrző a korábbi commiton elérhető; az éles csomagba e sprintben még nem kerül tartalom.

## 11. Leadandók és Definition of Done

**Leadandók:** `tools/assets` eszközlánc tesztekkel; forrás-leírók és négy mintaasset; manifest v1, kötegek, zárolási fájl; `src/assets` betöltő, munkások, gyorsítótár, könyvelés; licenc-eszközök és karantén-lista bekötése; ADR-004; `evidence/W04/`.

**Kész, ha:**

- [ ] a T-W04-01…11 lezárva, bizonyítékkal;
- [ ] QG-LEGAL-01, QG-MEM-02, W04-G1…G5 **PASS**;
- [ ] QG-LOAD-02 (asset-rész) PASS a tulaj D-REF mérésével, vagy dokumentáltan NOT RUN és a sprint HOLD;
- [ ] a 9. fejezet listája kipipálva;
- [ ] a `plans/README.md` állapottáblája frissítve.

## 12. Függelék

### 12.1. Forrás-leíró példa

```json
{
  "id": "car-sample-grey",
  "kind": "car",
  "source": [{ "file": "car-sample-grey.glb", "sha256": "…" }],
  "licenseId": "own-cc0-2026",
  "budgets": { "tris": [200000, 60000, 15000, 3000], "materialSlots": 10, "bytes": 12000000 },
  "lods": { "mode": "authored", "files": ["lod0.glb", "lod1.glb", "lod2.glb", "lod3.glb"] },
  "textures": [
    { "role": "albedo", "size": 2048, "colorSpace": "srgb" },
    { "role": "normal", "size": 2048, "colorSpace": "linear" },
    { "role": "orm", "size": 2048, "colorSpace": "linear" }
  ],
  "anchors": ["Body", "Wheel_FL", "Wheel_FR", "Wheel_RL", "Wheel_RR", "SteeringWheel", "Cam_Cockpit"],
  "variants": { "mobile": { "textureScale": 0.5, "maxLod": 1 } },
  "devOnly": false
}
```

### 12.2. Betöltő-felület vázlata

```ts
type AssetErrorCode =
  | 'NOT_IN_MANIFEST' | 'NETWORK' | 'HTTP_STATUS' | 'SIZE_MISMATCH'
  | 'INTEGRITY' | 'DECODE' | 'BUDGET_EXCEEDED' | 'ABORTED';

interface LoadProgress {
  readonly bundleId: string;
  readonly bytesLoaded: number;
  readonly bytesTotal: number;     // a manifestből
  readonly decodedRatio: number;   // 0…1
  readonly percent: number;        // 0…100, monoton
}

interface AssetManager {
  loadBundle(id: string, opts: { priority: number; signal: AbortSignal;
    onProgress?: (p: LoadProgress) => void }): Promise<Result<BundleHandle, AssetError>>;
  stats(): { cpuBytes: number; gpuBytes: number; bundles: readonly BundleStat[] };
}

interface BundleHandle extends Disposable {
  get<T>(assetId: string): AssetHandle<T>;
}
```

### 12.3. A legacy megfelelői

| Legacy megoldás | Új megoldás |
|---|---|
| modell-feldolgozás a főszálon, 45 s időkorláttal | offline előkészítés, worker-dekódolás, időszeletelt feltöltés |
| futásidejű összevonás, atlasz, háromszög-négyszerezés | offline lépések, költségvetéssel |
| név- és regex-alapú kerékfelismerés | build-időben validált csomópont-szerződés |
| néma visszaesés beépített autóra | típusos hiba és hibaképernyő |
| modellek a repón kívül, azonosító nélkül | tartalom-címzett tárolás, zárolási fájl, `assets:pull` |
| valódi márkás, nem kereskedelmi modellek | licenc-nyilvántartás, karantén, QG-LEGAL-01 |
