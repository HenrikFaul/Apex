# W04 — Asset-pipeline: GLB/meshopt/KTX2, LOD, manifest, worker-betöltő, cache, licencek

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | Web |
| Előfeltétel | W01 kilépési kapui (`KOZOS_ALAP.md` 9.); a W02–W03-mal párhuzamosan indítható, de a betöltő bekötéséhez (T-W04-07, T-W04-08) a W02 állapotgépe és erőforrás-hatókörei, valamint a W03 burka és `RenderCaps` jelentése kell |
| Érintett könyvtárak | `game/tools/assets/**`, `game/src/assets/**`, `game/assets-src/**` (forrás-leírók), `game/public/assets/**`, `game/assets.lock.json`, `game/data/licenses.json`, `game/data/licenses-quarantine.json`, `game/schemas/**`, `game/docs/adr/**` (ADR-004), `game/tests/**`; `game/tools/gates.json` és `.github/workflows/game-ci.yml` csak a W04 soraival és az `assets:pull` lépéssel |
| Tiltott területek | a legacy (alapvonal: `699b8be`, azaz a `901104b` és egyetlen megengedett sor); a legacy modellek bármilyen másolása a `game/public/assets` alá licenc-bejegyzés nélkül |
| Kapcsolódó hibák | DEF-006, DEF-007, DEF-009, DEF-010, DEF-025, DEF-027, DEF-036, DEF-039; a DEF-046-ból a nem véges anyagparaméter build-idejű szűrése |
| Kapcsolódó kapuk | QG-LOAD-02 (asset-rész), QG-LEGAL-01, QG-MEM-02; sprintkapuk: W04-G1…G5 |
| Átvett elemek | RE-010: a legacy csomópont-elnevezési szerződése (`vehicle_rig_map.json`), a leltár névcseréivel; RE-043: az asset-ellenőrző szempontjai (`scripts/verify_assets.py`); RE-038: méretmérés kvantálás előtt, csak látható hálón. Kizárva: RE-058 (karantén), RE-067 (futásidejű összevonás) |
| Közös szabályok | `plans/KOZOS_ALAP.md`, `plans/SPRINT_TERKEP.md` W04 szakasza |

## 1. Cél és eredmény

**Cél:** minden asset offline előkészítve, tartalom-hash-sel azonosítva, költségvetéssel és licenccel érkezik a játékba; a futásidejű betöltés csak letölt, dekódol és feltölt — a főszál blokkolása nélkül.

**Mérhető eredmények:**

1. Egy futam induló készlete üres gyorsítótárral, 50 Mbit/s kapcsolaton, a menü első kezelhető képkockáján indítva ≤ 4,0 másodperc alatt betölt D-REF gépen (a 4.13 terhelő kötegével mérve, nem a néhány kilobájtos mintákkal); közben nincs 100 ms-nál hosszabb főszál-blokk.
2. Ugyanaz a forrás két futtatásban és két x86-64 gépen (CI és fejlesztői gép) **bájtra azonos** kimenetet ad.
3. A költségvetést sértő asset megbuktatja a buildet.
4. Hiányzó vagy hibás asset **explicit hibaállapot** — nincs néma tartalék.
5. Az éles csomagban nincs licenc nélküli, nem terjeszthető vagy valódi márkát hordozó asset.
6. 50 betöltés–ürítés ciklus után a GPU-erőforrásszám változatlan, a heap-növekmény ≤ 5 MB.

**Nem cél:** a végleges autók és pályák tartalma (W14–W16). Ez a sprint a csővezetéket építi, saját készítésű és szabad felhasználású mintaassetekkel.

## 2. Kiinduló állapot

A legacy a modelleket futásidőben, a főszálon dolgozza fel (értelmezés, kerék- és anyagkeresés, összevonás). A letöltés aszinkron, időkorlátos és gyorsítótárazott; a baj a feldolgozásban és a rajt logikájában van:

- A rajt megvárja a játékos modelljét és nyolc AI-modellt: [index.html:43294] `const _needAI=_ref11glbOff()?(IS_MOBILE?1:6):(IS_MOBILE?3:8);`, legfeljebb 45 másodpercig: [index.html:43306] `(isFinite(_gw)&&_gw>=1000&&_gw<=300000)?_gw:(IS_MOBILE?12000:45000)));` (DEF-006). Mobilon három AI-modell és 12 s a korlát. Lejáratkor a hiányzó modelleket beépített autók pótolják; ez nem néma, kilenc másodperces felirat jelzi: [index.html:43278] `GLB autók nem töltődtek be időben (`, de a verseny a hiányzó tartalommal elindul.
- A feldolgozás három párhuzamos „munkás" a főszálon: [index.html:37326] `await Promise.all(_heap82Part("parse")?[worker()]:[worker(),worker(),worker()]);` (mobilon egy). Hogy ez megállítja a képet, azt a kód is tudja: [index.html:36304] `a parse blokkolhat nagy modellnél`.
- A beépített autók letöltött modellre cserélése verseny közben is folyik (asztali gépen): [index.html:37183] `if(mode==="race"||mode==="countdown")swapAIVisuals();}` (DEF-010).
- A háromszög-négyszerezés a saját megjegyzése szerint sem ad részletet: [index.html:35797] `ŐSZINTE MEGJEGYZÉS: a sík felezés önmagában NEM ad új részletet`. Ma már csak URL-kapcsolóval fut, a kód és a vele járó bonyolultság megmaradt: [index.html:35812] `enabled:/tri4x=(1|high|pn|lod)/.test(q)` (DEF-025).
- Öt kép (603 KB) a forrásba ágyazva: [index.html:3393] `const IMG={menu:"data:image/jpeg;base64,` (DEF-009).
- A gyorsítótár kulcsában nincs tartalom-hash, ezért a megsérült bejegyzések ellen az egész tár nevét kellett léptetni: [index.html:36353] `await caches.open("apex-models-v2") /* APEX-P0-LOAD2B poisoned cache evict */`.
- A modellek nincsenek a repóban: [.gitignore:3] `assets/models/vehicles/*.glb` — a build nem reprodukálható (DEF-036).
- Az alapértelmezett autó valódi márkás, letöltött modell: [index.html:37268] `const DEFAULT_GLB_BY_CAT={gt3:["gt3","porsche-992-gt3r"],` (DEF-039).

**Ami átvehető:** a legacy csomópont-elnevezési szerződése (kerekek, kormány, féknyereg, féktárcsa, szárny, kamera-horgonyok) jó kiindulás a jármű-assetek validálásához; az asset-ellenőrző szkript szempontjai (fejléc, háromszögszám, UV, kötelező csomópontok, kerék-forgáspont, PBR-csatornák) az új validátor ellenőrzőlistájába kerülnek. **Nem vihető át:** a névminták (regex), az 50 000-es háromszög-minimum és az 5 cm-es forgáspont-tűrés. A 78 letöltött modell vegyesen CC BY, CC BY-NC-SA és ismeretlen licencű; a kizárás oka a valódi márka és a hiányzó terjesztési jog együtt.

**Az új váz állapota (`main`, `699b8be`, 2026-12-22):** él egy első változat. A `game/evidence/W04/gap-report.md` a sprintet HOLD-ra teszi, az összesített `gate/result.json` státusza FAIL (10 lépésből 9 ment át; a bukó lépés a W03 mérőoldalának JS-mérete). A mérés build-azonosítója `nogit-20261222`, SHA nélkül, ezért kaput nem zár: minden W04-kapu újramérendő. A jelentés szerint NOT RUN: meshopt- és KTX2-kódolás, LOD-egyszerűsítés, HDRI-előszűrés, munkás-dekódolás, GPU-feltöltés, Cache Storage-illesztő, QG-LOAD-02, W04-G5. A kód olvasása további eltéréseket mutat e fájltól — a T-W04-01 ezekből indul:

| Eltérés a `main` ágon | Következmény | Hol rendezzük |
|---|---|---|
| a manifest a `game/` gyökerében van, nem a `public/assets/` alatt | nem a rögzített hely | 4.7, T-W04-05 |
| a kötegtagság asset-szintű | az ultra textúra nem választható le az induló készletről | 4.7, T-W04-05 |
| fájlonként 15 s **teljes** időkorlát | 5 Mbit/s-on, hat párhuzamos letöltésnél az 1,6 MB-nál nagyobb fájl soha nem ér célba: lassú hálózaton a játék nem indítható | 4.9, T-W04-07 |
| hibás gyorsítótár-bejegyzésnél típusos hiba, törlés nélkül | tartós tárral a játékos minden további próbán ugyanazt a hibát kapná | 4.9–4.10, T-W04-09 |
| a letöltés csak kész fájlonként, a dekódolás fájldarabszám szerint lép a kijelzőn | a jelző nem a bájtokat követi | 4.9, T-W04-07 |
| a licencfájl `game/LICENSES.json`, más mezőnevekkel, mint a W01 4.7 | két név ugyanarra az adatra | T-W01-11 költözteti, itt a mezőnevek egyeznek: T-W04-11 |
| a W04 kapuinak nincs sora a `tools/gates.json`-ban | a kapuk parancsa nem futtatható | 8., T-W04-01 |

## 3. Hatókör

**Benne van:** forrás-leírók; offline eszközlánc (validálás, optimalizálás, LOD, tömörítés, textúra-átalakítás, HDRI-előkészítés, csomagolás, jelentés); manifest v1 kötegekkel és költségvetés-ellenőrzővel; bináris tárolás és `assets:pull`; futásidejű betöltő prioritással, megszakítással, őszinte folyamatjelzéssel; worker-dekódolás és időszeletelt GPU-feltöltés; gyorsítótár; memória-könyvelés és fogantyúk; licenc-eszközök; mintaassetek.

**Nincs benne:** hangminták kódolásának részletei (W18 — a csővezeték helye elkészül); a szolgáltatásmunkás és az offline mód (W20); pálya-geometria generálása (W05); szektor-streaming és mip-streaming (W16, ADR-009); árnyaló-előmelegítés (W03 4.7).

## 4. Műszaki specifikáció

### 4.1. Alapelvek

1. Ami offline elvégezhető, az **nem futhat a böngészőben**: egyszerűsítés, összevonás, atlasz, tömörítés, mip-képzés, környezettérkép-előszűrés.
2. Az asset azonosítója a tartalma: a fájlnév tartalmazza a hash első nyolc jegyét, a manifest a teljes sha256-ot.
3. A költségvetés build-időben kényszerített, nem futásidőben „kezelt".
4. Licenc nélkül nincs asset.
5. A betöltő kimenete vagy kész erőforrás, vagy típusos hiba — harmadik eset nincs.

### 4.2. Koordináta- és egységszerződés

A világ jobbsodrású, az Y tengely felfelé mutat, 1 egység = 1 méter. A jármű hossztengelye a helyi −Z („előre"), a jobb oldala a +X. A jármű forgáspontja a talajszinten, a tengelytáv felezőpontjában van. A kerék forgáspontja a kerék középpontja, forgástengelye a helyi X. Ezt a validátor minden jármű-asseten ellenőrzi, és a `04_CEL_ARCHITEKTURA.md` rögzíti a szimuláció számára is.

**Előjel-csapda:** a glTF 2.0 szabvány szerint egy asset eleje a **+Z** felé néz (és −X a jobb oldala), a mi szerződésünkben −Z felé. A leíró `forwardAxis` mezője megadja a forrás irányát (`+Z` vagy `-Z`); `+Z` esetén az importálás 180°-kal elforgat az Y tengely körül. Tükrözés tilos: az megfordítaná a háromszögek körüljárását és felcserélné a két oldalt. A 4.4 előjel-szabálya a kihagyott és a kétszer elvégzett forgatást is megfogja.

Mértékegység: 1 MB = 10⁶ bájt, 1 Mbit = 10⁶ bit. (A W19 4.6 textúra-táblája 2²⁰ bájttal számol, 4,9%-kal kisebb számokat ad; az összesítő a 10⁶-os, szigorúbb értéket használja.)

### 4.3. Forrás-leíró

Minden assethez tartozik egy leíró a `game/assets-src/<fajta>/<azonosító>/asset.json` alatt:

| Mező | Tartalom |
|---|---|
| `id`, `kind` | stabil, validált szöveges azonosító (kisbetű, szám, kötőjel; új elem kódmódosítás nélkül vehető fel); fajta: `car` \| `prop` \| `hdri` \| `texture-set` \| `track-piece` \| `env-kit` \| `audio` \| `ui` |
| `carClass` | csak `car` fajtánál: `gt3` \| `formula` \| `hypercar`, a fizikai osztály (`data/cars/`) azonosítója |
| `source` | a forrásfájl(ok) hivatkozása és sha256-ja; `forwardAxis` (4.2); `hdri` fajtánál `hasSun` és a napkorong sugara (alapérték 2°) |
| `licenseId` | hivatkozás a licenc-nyilvántartásra |
| `budgets` | háromszög LOD-onként, anyaghelyek, textúraméretek, bájtkorlát (az asset összes fájljára) |
| `lods` | előre gyártott LOD-fájlok vagy egyszerűsítési arány; váltási távolságok (m) és hibaküszöb (képpont, 4.5) |
| `textures` | szerepek (alapszín, normál, ORM, emisszív), célméret, színtér, tömörítési mód; normáltérképnél a zöld csatorna iránya (`+Y` vagy `-Y`) |
| `bundles` | melyik fájlszerep melyik kötegbe kerül (4.7) |
| `anchors` | elvárt csomópontok (járműnél a 4.4 szerint) |
| `variants` | `desktop`, `mobile` eltérései; `maxLod`: a legrészletesebb megengedett LOD sorszáma |
| `devOnly` | igaz, ha éles csomagba nem kerülhet |

### 4.4. Jármű-szerződés (csomópontok)

Kötelező: `Body`, `Wheel_FL`, `Wheel_FR`, `Wheel_RL`, `Wheel_RR`, `SteeringWheel`, `Cam_Cockpit`. Ajánlott: `Caliper_*`, `BrakeDisc_*`, `Wing_Rear`, `DRS_Flap`, `Cam_Hood`, `Cam_TCam`, `Mirror_L`, `Mirror_R`, `Mirror_C`, `Interior`. A nevek egzakt egyezéssel számítanak. A validátor szabályai:

| Szabály | Mérés | Tűrés |
|---|---|---|
| oldal és irány | `Wheel_FL`: x < 0, z < 0 · `Wheel_FR`: x > 0, z < 0 · `Wheel_RL`: x < 0, z > 0 · `Wheel_RR`: x > 0, z > 0 | előjelhiba = bukás |
| tükrösség | tengelyenként a két kerék x-ének összege, y-ának és z-jének különbsége | ≤ 5 mm |
| forgáspont a jármű közepén | az első és a hátsó kerekek z-jének összege | ≤ 5 mm |
| talajszint | a kerék középpontjának y-a és a kerékgeometria sugara közti eltérés | ≤ 5 mm |
| kerék forgáspontja | a csomópont és a kerékgeometria középpontja | ≤ 2 mm (mint a W14 4.4) |
| tengelytáv | `gt3` 2,4–2,9 m · `formula` 3,0–3,8 m · `hypercar` 2,7–3,3 m | a tartományon kívül bukás; az egyezést a fizikai adattal (≤ 1 cm) a W14 adja hozzá |
| hossz | a látható hálók befoglaló doboza, kvantálás előtt | 3,5–5,8 m |
| `Cam_Cockpit` | a karosszéria befoglaló dobozán belül; távolság a `Body` és az `Interior` felületétől | ≥ 0,15 m (W08 4.4, QG-STAB-03) |

Hiányzó kötelező csomópont build-hiba; a futásidőben **nincs** név szerinti keresgélés vagy heurisztikus kerékfelismerés.

### 4.5. Az offline eszközlánc lépései

Parancs: `npm run assets:build [-- --only <azonosító>]`. A lépések:

1. **Importálás és normalizálás:** egység, tengelyek (`forwardAxis`), transzformációk alkalmazása; beágyazott fények és kamerák eltávolítása (a horgonyok kivételével).
2. **Validálás:** méret-ésszerűség; forgáspontok; csomópont-szerződés; UV megléte; elfajult háromszögek; nem véges szám (NaN, végtelen) a csúcsadatban vagy az anyagparaméterekben (DEF-046); anyaghelyek száma; textúraméretek (4-gyel osztható oldalak a blokktömörítés miatt); színtér-jelölések. Hiba esetén a build megáll, az üzenet megnevezi az assetet, a csomópontot és a teendőt.
3. **Geometria:** duplikátum-szűrés, hegesztés, csúcsgyorsítótár szerinti átrendezés, kvantálás, meshopt-tömörítés. LOD: elsődlegesen előre gyártott; egyébként egyszerűsítő rögzített hibaküszöbbel. A LOD-lánc hibája képpontban, 1080 soros képen, 50°-os függőleges látószöggel: `e_px = e_m / d_m · (1080 / 2) / tan(25°) = 1158 · e_m / d_m`, ahol `e_m` a két szint legnagyobb felületi eltérése, `d_m` a váltási távolság. Küszöb: ≤ 2 képpont (mint a W16 4.5); fölötte build-hiba. Példa: 2 cm eltérés 12 m-en 1,93 képpont — még éppen megfelel.
4. **Textúrák:** átméretezés a költségvetésre, ORM-csomagolás (R = takarás, G = érdesség, B = fémesség), mip-lánc (az sRGB alapszín lineáris térben átlagolva, a normál szintenként újranormalizálva), KTX2 kódolás (normál és ORM nagy minőségű módban, alapszín a leíró szerint), helyes színtér-jelöléssel. A `-Y` irányú normáltérkép zöld csatornája megfordul, mert a glTF a `+Y` irányt várja. Mobil változat fele méretben.
5. **HDRI:** forrásból előszűrt tükröződési lánc (mip-lánccal) és diffúz besugárzás kilenc együtthatós gömbi harmonikusként (a W11 4.2 ezt várja). A nap metaadata: a nap **felé** mutató egységvektor és a megvilágítás `E = Σ L_i · ΔΩ_i` a korong képpontjaira, ahol `ΔΩ = (2π/W) · (π/H) · sin θ` (θ a zenittől mért szög). A korong a környezettérképből kivonandó, különben az irányfénnyel együtt kétszer világítana. `hasSun: false` képnél (borult, éjszaka) nincs nap-metaadat, és kitalált érték sem kerül a helyére.
6. **Csomagolás:** kimenet a `public/assets/<fajta>/<azonosító>[-<szerep>].<hash8>.<kiterjesztés>` útvonalra; manifest-bejegyzések és kötegek frissítése.
7. **Jelentés:** assetenként háromszög LOD-onként, anyaghelyek, textúra- és GPU-memória becslés, bájtméret; költségvetés-sértés esetén bukás.

Determinizmus: az eszközök verziója rögzített, a kódolók egyszálú, determinisztikus módban futnak; a kimenet nem tartalmaz időbélyeget és abszolút útvonalat, a fájlok feldolgozási sorrendje rendezett. A bájtra azonosság x86-64 gépekre kötelező; más processzorcsaládra nem állítjuk.

### 4.6. Költségvetések assetosztályonként

A táblázat a `high` és a `mobile` profilra szól; a GPU-oszlop a textúrákat tartalmazza.

| Osztály | Háromszög (LOD0 / 1 / 2 / 3) | Anyaghely | Textúra (desktop / mobil) | GPU-memória |
|---|---|---|---|---|
| Hős-autó (játékos) | 150–300 e / 60 e / 15 e / 3 e | LOD0 ≤ 12, LOD1 ≤ 8 | 2048 / 1024 | ≤ 64 MB / ≤ 16 MB |
| Mezőny-autó (típusonként, a fényezés paraméter) | — / 60 e / 15 e / 3 e | ≤ 8 | 1024 / 512 | ≤ 14 MB / ≤ 4 MB |
| Pálya közeli réteg (úttest, rázókő, fal) | pályánként ≤ 600 e | ≤ 16 | 2048 / 1024 | ≤ 300 MB / ≤ 120 MB |
| Környezet-készlet elem | ≤ 20 e / 5 e / 1 e | ≤ 4 | 1024 / 512 | készletenként ≤ 300 MB / ≤ 100 MB |
| HDRI | — | — | 2048×1024 forrás, előszűrt lánc | ≤ 24 MB / ≤ 8 MB |

**Csak `ultra` profilon** megengedett: 4096-os karosszéria-textúra, hős-autó ≤ 96 MB, környezet ≤ 500 MB.

**GPU-becslés (`gpuBytesEstimate`):** tömörített textúra: `Σ_mip ⌈w/4⌉ · ⌈h/4⌉ · B`, ahol `B` = 16 bájt (8 bit/képpont) vagy 8 bájt (4 bit/képpont); tömörítetlen: `Σ_mip w · h · bájt/képpont`; geometria: csúcsszám × csúcsméret + indexszám × indexméret. A becslés a profilon előforduló **legnagyobb** célformátummal számol. Ellenőrző érték: 2048 × 2048, 16 bájtos blokk, teljes mip-lánc = 5 592 432 bájt.

**Legrosszabb eset** (legnagyobb pálya + 20 autó, három autótípus), amelyet a köteg-összesítő build-időben ellenőriz:

| Tétel | `high` | `mobile` | `ultra` |
|---|---|---|---|
| Assetek textúrái (közeli réteg + készlet + hős + 3 × mezőny + HDRI) | 300 + 300 + 64 + 42 + 24 = 730 MB | 120 + 100 + 16 + 12 + 8 = 256 MB | 300 + 500 + 96 + 42 + 24 = 962 MB |
| Geometria-pufferek (W19 4.6) | 120 MB | 40 MB | 120 MB |
| Célpufferek (W19 4.6; `ultra`: 3,7 / 2,07 megapixel arányában) | 130 MB | 40 MB | 232 MB |
| **Összesen** | **980 MB** | **336 MB** | **1314 MB** |
| Korlát (QG-MEM-01) | 1500 MB | 500 MB | 1500 MB |

Az összesítő a célpuffer-tételt is hozzáadja: enélkül egy 1,5 GB-os asset-készlet átmenne a builden, és futás közben lépné túl a korlátot.

### 4.7. Manifest v1 és kötegek

**Helyek:** a manifest generált fájl: `game/public/assets/assets.manifest.json`; a zárolás verziózott: `game/assets.lock.json`; a sémák: `game/schemas/assets.manifest.schema.json`, `assets.lock.schema.json`, `asset-descriptor.schema.json`, `licenses.schema.json`. A v1 `schemaVersion` értéke 2 (a W01 v0-é 1). CI-ellenőrző: `npm run validate:manifest`; az árva-fájl szabály (W01 4.7) egyetlen kivétele maga a manifest; leíró szövegfájl a `public/` alatt nem lehet.

Bejegyzés mezői a v0-n (`id`, `kind`, `licenseId`, `tags[]`) felül: `files[]` (útvonal, sha256, bájt, szerep: `lod0`…`lod3`, `albedo`, `normal`, `orm`, …; változat: `desktop`, `mobile` vagy mindkettő; `bundles[]`), `gpuBytesEstimate` változatonként, `trisPerLod[]`, `materialSlots`, `bounds`, `anchors`, `variants`, `meta` (HDRI: nap és gömbi harmonikusok; hang: hurokpontok a W18-nak), `pipelineVersion`, `sourceRef`, `devOnly`.

A kötegtagság **fájlszintű**: ugyanannak az autónak a LOD-jai az induló, az ultra textúrái a `:hi` kötegbe tartoznak. A közös fájl több kötegben is szerepelhet, de egyszer töltődik le és egyszer számít a memóriába.

**Manifest és váz egy pár:** a build beégeti a manifest sha256-ját; a betöltő induláskor összeveti. Eltérésnél `INTEGRITY` hiba és „új verzió érhető el, újratöltés" képernyő jön. A manifestre a kiszolgáló `no-cache` fejlécet ad (a neve nem hash-elt), a hash-elt fájlokra változhatatlant (W01 4.12). A Vite a `public/` egészét átmásolja a kimenetbe, ezért a `devOnly` fájlok kihagyása **külön build-lépés**: ez a kiadott manifestből is törli a bejegyzésüket, és a beégetett hash a szűrt manifesté.

Kötegek:

| Köteg | Tartalom | Letöltési korlát (desktop / mobil) |
|---|---|---|
| `core` | felület, betűk, alap-HDRI | ≤ 3 MB / ≤ 2 MB |
| `start:<pálya>:<autó>` | **induló készlet**: a pálya alapcsomagja és **első két szektora** (W16 4.4), a játékos autójának LOD0–LOD3-a, a mezőny típusainak LOD1–LOD3-a, az időjárás HDRI-je (mobilon az autók LOD1-től) | ≤ 20 MB / ≤ 8 MB |
| `track:<pálya>:far`, `track:<pálya>:sector:<n>` | távoli környezet, további szektorok | háttérben; a keretet és az ütemezést a W16 adja |
| `car:<autó>:hi` | ultra textúrák, és ami az induló keretből kimaradt | menüben, garázsban vagy `Loading` alatt; verseny közben nem |
| `audio:<készlet>` | hangminták, az induló készlet után | ≤ 6 MB / ≤ 3 MB |

Az induló készlet korlátja a QG-LOAD-02-ből következik: 50 Mbit/s mellett 20 MB letöltése 20 · 8 / 50 = 3,2 másodperc; a maradék 0,8 s az utolsó fájlok dekódolásáé és feltöltéséé, ezért ezek a letöltéssel **átlapolva** futnak. A 6 MB hang további 0,96 s: az asset-részbe nem számít, a teljes QG-LOAD-02-be (≤ 6,0 s) igen.

**Tervezési bontás** (a kapu az összegre szól): pálya 9,0 / 3,6 MB; játékos autója 4,5 / 1,8 MB; mezőny 3,0 / 1,2 MB; HDRI 2,5 / 0,8 MB; tartalék 1,0 / 0,6 MB. Ha a nagy minőségű normál- és ORM-kódolással a 2048-as készlet nem fér a keretbe, az induló kötegbe az 1024-es változat kerül, a 2048-as a `:hi` kötegbe — a keret nem nő. A túllépés build-hiba.

**Előtöltés a menüben:** a kiválasztott pálya és autó induló készlete a legalacsonyabb prioritással a gyorsítótárba töltődik, dekódolás és GPU-feltöltés nélkül. Kiválasztás-váltáskor a régi előtöltés megszakad; „Verseny"-re a futó letöltések prioritást kapnak, nem indulnak újra. **Mérési szabály:** a hideg érték üres gyorsítótárral, a menü első kezelhető képkockáján történő kattintással értendő; előtöltött készlet nem számít hidegnek.

### 4.8. Bináris tárolás és reprodukálhatóság (ADR-004)

A futásidejű binárisok tartalom-címzett objektumtárban élnek; a repóban az `assets.lock.json` rögzíti minden fájl **és a manifest** sha256-ját, méretét és letöltési címét. `npm run assets:pull` a zárolás szerint letölt és hash-t ellenőriz (hibás tartalmat nem ír ki); a CI a zárolás hash-ével gyorsítótáraz. Tiszta klón sorrendje: `npm ci` → `npm run assets:pull` → `npm run build` → `npm test`; a CI minden, manifestet olvasó feladata (`static`, `test`, `build`, `e2e`) megkapja a lépést.

A forrásfájlok (modellező-fájlok, eredeti textúrák) külön előtagon vannak: az `assets:build`-hez kellenek, a `build`-hez nem. A 4.13 mintáinak forrása (összesen ≤ 5 MB, vagy a generáló szkript) a repóban van, ezért a W04-G1 forrástár nélkül is fut a CI-ben.

A döntést ADR rögzíti a költség és a tárhely-korlátok mérlegelésével; ha a tulaj a Git LFS-t választja, a zárolási fájl és az ellenőrzés változatlan marad. A tárhely-fiók és a feltöltés **tulajdonosi lépés**: amíg nincs meg, a W04-G5 NOT RUN, a sprint HOLD. Addig a zárolásban nincs letöltési cím, ezért a CI az `assets:pull` előtt a repóban lévő forrásokból előállítja a mintákat (`npm run assets:build`), és az `assets:pull` a helyi fájlok hash-ét ellenőrzi; e lépés nélkül a CI minden feladata elbukna. A QG-BUILD-01 innentől az `assets:pull` lépést is tartalmazza.

### 4.9. Futásidejű betöltő

```
AssetManager.loadBundle(bundleId, { priority, signal, onProgress })
  → Promise<Result<BundleHandle, AssetError>>
```

- **Sorrend és párhuzamosság:** legfeljebb hat egyidejű letöltés; nagyobb prioritás előbb, azonosnál a kérés sorrendjében: induló készlet → hang → szektorok közelség szerint → távoli réteg → előtöltés. Ugyanarra a fájlra egyszerre egy letöltés fut; a második kérő arra vár.
- **Folyamatjelzés:** `percent = 70 · B_letöltött / B_összes + 30 · B_kész / B_összes`, ahol `B_összes` a kért változat manifestbeli mérete, `B_letöltött` a válasz törzséből ténylegesen kiolvasott (gyorsítótár-találatnál azonnal a teljes) bájt, `B_kész` a dekódolt **és** feltöltött fájlok mérete. Példa: 20 MB-ból 12 letöltve, 5 kész → 42 + 7,5 = 49,5%. Újrapróbáláskor a fájl részleges bájtjai kiesnek, ilyenkor a kijelzett érték áll (nem csökken); 100% csak a sikeres eredménnyel együtt. Becsült vagy időből számolt haladás tilos.
- **Megszakítás:** az állapotgép `CANCEL_LOAD` eseménye megszakítja a letöltéseket és eldobja a dekódolási feladatokat; a részeredmények felszabadulnak. Elavult generációjú eredmény (W02 4.4) nem jut a játékba, a fogantyúja azonnal felszabadul.
- **Időkorlát:** 10 s, amíg **egyetlen új bájt sem** érkezik. Fájlonkénti teljes időkorlát tilos: 5 Mbit/s-on a 20 MB 32 s, hat párhuzamos letöltésnél egy-egy fájl is tovább tarthat bármilyen rögzített határnál.
- **Tulajdonlás (W02 4.4):** a köteg fogantyúja a `Loading` belépésekor nyíló **futam-hatókörbe** kerül, nem a `Loading` állapot-hatókörébe; az utóbbi csak a megszakítót és a figyelőket birtokolja. Ha a fogantyú az állapot-hatókörben lenne, a `Grid`-be lépéskor a frissen feltöltött készlet felszabadulna. A `core` köteget az alkalmazás hatóköre tartja, futamváltáskor nem töltődik újra.
- **Sértetlenség:** a méret mindig ellenőrzött; a teljes hash fejlesztői és CI-buildben, éles buildben kapcsolható. Csak ellenőrzött tartalom kerül a gyorsítótárba.
- **Dekódolás workerben:** geometria- és textúra-dekódoló munkáskészlet, mérete `max(1, min(4, logikai magok − 2))`, mobilon 2; átadott pufferekkel. A gyorsítótárba írás az átadás **előtt** készül el másolatból, mert az átadott puffer a főszálon kiürül. Leállt, vagy a kiadott feladatra 10 s-ig nem válaszoló munkás: a rá váró feladatok `DECODE` hibát kapnak, a munkás újraindul.
- **GPU-feltöltés időszeletelve:** egy feltöltési egység egy mip-szint vagy legfeljebb 4 MB puffer-szelet. A főszál képkockánként addig kezd új egységet, amíg a keretből van hátra; a megkezdett egység befejeződik. A keret adat: `Loading` alatt 4 ms, verseny közben ≤ 2 ms (M-REF: ≤ 3 ms, W16 4.6).
- **Rejtett lap:** a feltöltési sor nem függhet kizárólag a képkocka-visszahívástól, mert az rejtett lapon nem jön, és a betöltés beragadna (RE-031). Rejtett lapon időzítő lépteti, lépésenként ≤ 50 ms munkával.
- **Verseny közben** autómodell és autótextúra nem töltődik és nem cserélődik (DEF-010); csak pályaszektor és távoli réteg.

**Hibakódok**

| Kód | Mikor | Újrapróbálás |
|---|---|---|
| `NOT_IN_MANIFEST` | ismeretlen köteg, asset vagy szerep | nincs |
| `NETWORK`, `TIMEOUT` | megszakadt kapcsolat; 10 s adat nélkül | kétszer, 0,5 és 2,0 s várakozással |
| `HTTP_STATUS` | nem 2xx válasz | 5xx, 408, 429: kétszer, ugyanígy; minden más (404 is): soha |
| `SIZE_MISMATCH`, `INTEGRITY` | a méret vagy a hash eltér a manifesttől | a gyorsítótár-bejegyzés törlődik, majd **egy** friss letöltés a böngésző HTTP-gyorsítótárát is megkerülve |
| `DECODE` | hibás tartalom, munkáshiba | gyorsítótárból jött tartalomnál, mint az `INTEGRITY` (éles buildben a hash ki lehet kapcsolva, ezért a sérülés itt derül ki); hálózatból jöttnél nincs |
| `UNSUPPORTED_FORMAT` | a `RenderCaps` szerint nincs használható célformátum | nincs |
| `BUDGET_EXCEEDED`, `DEV_ONLY` | kereten felüli köteg; `devOnly` asset éles buildben | nincs |
| `ABORTED` | felhasználói vagy generációs megszakítás | nincs; **nem hibaképernyő**, vissza a menübe |

Az induló készlet és a `core` hibája a `Loading` (illetve `Boot`) hibaágára megy: `LOAD_FAILED`, a hibaképernyő megnevezi az assetet és a kódot. Háttérköteg hibája verseny közben **nem** szakítja meg a futamot: a W16 összevont hálója marad látható, a hiba naplóba, telemetriába és a mérő-overlay számlálójába kerül.

### 4.10. Gyorsítótár

Cache Storage, `apex-assets` néven; a hash-elt cím a kulcs (a tartalom változhatatlan), új tartalom ezért mindig új bejegyzés. A manifest verzióváltásakor a már nem hivatkozott bejegyzések törlődnek. A W19–W20 szolgáltatásmunkása ugyanezt a tárat olvassa, második másolatot nem ír.

- **Kvóta:** ellenőrzés a böngésző tárhely-becslésével; hiánynál kötegszintű ürítés, a legrégebben használt köteggel kezdve, naplózva. A Cache Storage nem tárol hozzáférési időt, ezért a kötegek utolsó használata külön indexben él. Betöltött vagy épp töltődő köteg nem üríthető; ha így sincs hely, a tartalom gyorsítótár nélkül töltődik, naplózott figyelmeztetéssel.
- **Sérült bejegyzés:** egyenként törlődik és újra letöltődik (4.9); a tár nevét ezért nem kell léptetni.
- **Biztonságos eredet:** a Cache Storage és a böngésző hash-függvénye csak HTTPS-en vagy `localhost`-on érhető el, ezért minden mérés (M-REF is) ilyen címről fut.

A kiszolgáló a hash-elt fájlokra változhatatlan gyorsítótár-fejlécet ad (W01).

### 4.11. Memória-könyvelés és fogantyúk

- Minden betöltött asset bejegyzi a CPU- és GPU-bájtjait; `AssetManager.stats()` kötegenként és összesítve ad értéket a mérő-overlaynek (W03).
- `AssetHandle`: megtartás és elengedés számlálóval. A GPU-erőforrás akkor szabadul fel, amikor az asset utolsó hivatkozása is megszűnt — egy két kötegben szereplő asset az egyik köteg elengedésekor megmarad. A felszabadítás az erőforrás-hatókörön (W02) át megy. A számláló alá engedés és az elengedés utáni használat hiba; a hatókör `dispose()` művelete viszont, a W02 4.10 szerint, többször is hívható.
- Feltöltés után a CPU-oldali puffer felszabadul. **Kontextusvesztés után** a betöltő a W03 4.3 szerint regisztrált újraépítő művelete, a `restoreGpu()` a gyorsítótárból, ennek híján a hálózatról olvassa vissza, dekódolja és tölti fel az élő fogantyúk tartalmát; a fogantyúk érvényesek maradnak. Korlát: a W03 10 s-os helyreállítási ideje.
- Profil-költségvetés túllépése fejlesztői buildben hiba; éles buildben a háttérköteg kimarad, figyelmeztetéssel a naplóban, a telemetriában és az overlay `bundlesSkipped` számlálójában — soha nem csendben. Az induló készlet nem hagyható ki: annak túllépése build-hiba.

### 4.12. Licenc-nyilvántartás és karantén

- `data/licenses.json`: a W01 4.7 mezői + `proofFile` (a licencszöveg vagy számla tárolt másolata), `containsRealBrand`, `brandLicenseRef`.
- `npm run assets:license-report`: kreditlista a játék számára, és bukás, ha: hiányzik a bizonyíték; a licenc nem engedi a nyilvános terjesztést; valódi márka szerepel licenc-hivatkozás nélkül. A vizsgálat tárgya a `dist` minden fájlja (nem a forráskönyvtár), párosítva a manifesttel, valamint tiltott-szó keresés névben, metaadatban és szövegben.
- **Karantén-lista** (`data/licenses-quarantine.json`): a `03_UJRAHASZNOSITASI_LELTAR.md` 8.1. táblája (78 modell: 63 CC BY, 5 CC BY-NC-SA, 10 ismeretlen) és az ott felsorolt további tételek (RE-001, RE-057, RE-059, RE-062, RE-063, Android-ikon). Indok tételenként: valódi márka vagy pálya, illetve hiányzó terjesztési jog — a CC BY a fájlra szól, a márkára nem. Az éles csomagba egyik sem kerülhet.
- `devOnly` asset csak fejlesztői és mérő-buildben töltődik; az éles build kihagyja (4.7), és egy teszt a `dist` tartalmában keresve bizonyítja a hiányát.

### 4.13. Mintaassetek

Saját készítésű vagy közkincs forrásból: egy egyszerű „szürke" autó a teljes csomópont-szerződéssel és négy LOD-dal; egy textúrakészlet (alapszín, normál, ORM); egy kis HDRI; egy környezeti elem három LOD-dal. Mindegyikhez licenc-bejegyzés. Ezekkel dolgozik a W05–W13, amíg a W14 hős-autói el nem készülnek. A négy minta terjeszthető (`devOnly: false`), így az éles csomagba kerülhet.

**Terhelő köteg (`start:bench`):** seedelt szkript generálja, legalább 30 fájl, a letöltendő méret 19–20 MB (mobil változat 7,5–8 MB), az induló készlet arányaival: négy LOD-os rácsmodellek és KTX2-be kódolt zajtextúrák. `devOnly: true`, ezért csak a mérő-buildbe (`npm run build:harness`) kerül. Erre épül a QG-LOAD-02 asset-része, a QG-MEM-02 és a hosszúfeladat-teszt; egyúttal ez a W04-G4 élő próbája arra, hogy a `devOnly` asset kimarad az éles `dist`-ből.

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. Futásidőben tilos az összevonás, atlasz, szubdivízió és a név-alapú heurisztika. Licenc-bejegyzés nélkül semmi nem kerülhet a `public/assets` alá.

**T-W04-01 — Állapotfelmérés**
Cél: a meglévő manifest-kód, séma, betöltő és ellenőrző összevetése a teljes 4. fejezettel. Lépések: a `main` meglévő `gap-report.md`-jének frissítése; a 2. fejezet hét eltérésének igazolása vagy cáfolata; a nyolc kilépési kapu sorának felvétele a `tools/gates.json`-ba (a még nem mérhető kapu `NOT RUN`). Elfogadás: `game/evidence/W04/gap-report.md` megfelelőségi táblával, a 4. fejezet minden alpontjára egy sorral; a `npm run gate -- all --sprint W04` összesítőjében mind a nyolc kapu szerepel, státusszal. Játékkód-módosítás ebben a feladatban nincs.

**T-W04-02 — Forrás-leíró és a csővezeték váza**
Cél: 4.3 és 4.5 kerete. Lépések: leíró-séma; `assets:build` parancs lépés-regiszterrel; `--only` szűrő; lépésenkénti jelentés; rögzített eszközverziók. Elfogadás: a parancs egy üres és egy mintaleíróval 0 kóddal fut; hibás leíróra nem nulla kóddal áll meg, az üzenetben az asset azonosítójával és a hibás mező útvonalával.

**T-W04-03 — Geometria-lépések**
Cél: validálás (4.2, 4.4), optimalizálás, LOD, tömörítés. Lépések: a validátor minden szabálya külön, tesztelt függvény; `+Z` és `-Z` irányú forrás kezelése; szintetikus hibás modellek a tesztekhez (hiányzó kerék, felcserélt oldal, elforgatás nélküli `+Z` forrás, rossz forgáspont, rossz méret, túl sok anyaghely, NaN anyagparaméter); LOD-hibamérő a 4.5 képletével. Elfogadás: a mintaautó átmegy; minden hibás minta a várt üzenettel bukik.

**T-W04-04 — Textúra- és HDRI-lépések**
Cél: 4.5/4–5. Lépések: átméretezés, ORM-csomagolás csatorna-ellenőrzéssel, KTX2 kódolás determinisztikus módban, színtér-jelölés, normál-irány és mip-újranormalizálás, mobil változat; HDRI előszűrés, gömbi harmonikusok, nap-metaadat és a korong kivonása. Elfogadás: a kimenet két futásban azonos hash-ű; a színtér-hibás minta bukik; a 7.2 HDRI-tesztjei átmennek.

**T-W04-05 — Manifest v1, kötegek, költségvetés-ellenőrző**
Cél: 4.6 és 4.7. Lépések: séma-bővítés verzióemeléssel; a manifest a `public/assets/` alatt (ha a T-W01-11 még nem költöztette át); a `devOnly` szűrés build-lépése; fájlszintű kötegtagság; köteg-definíciók; köteg-összesítő; GPU-becslés és a legrosszabb eset a célpuffer-tétellel; a manifest-hash beégetése a buildbe; költségvetés-sértő minták. Elfogadás: W04-G2; a 4.6 három oszlopának összege egységtesztben 980, 336 és 1314 MB.

**T-W04-06 — Tárolás és `assets:pull`**
Cél: 4.8. Lépések: ADR megírása (a `main` ágon javaslat van, a döntés a tulajé); zárolási fájl a manifesttel; letöltő hash-ellenőrzéssel; `assets:pull` a CI négy feladatában, gyorsítótárral; a reprodukálható build tesztjének bővítése. Tiltás: hozzáférési kulcs nem kerülhet a repóba. Elfogadás: W04-G5 — két tiszta klónból `assets:pull` + `build` azonos; a tárhely-döntésig és feltöltésig NOT RUN.

**T-W04-07 — Betöltő: letöltés, prioritás, megszakítás, hibák**
Cél: 4.9 hálózati része. Lépések: állapotgép a kötegbetöltésre; prioritási sor, közös letöltés azonos fájlra; előtöltés; megszakítás; adatmentes időkorlát; újrapróbálás; folyamatjelzés; hibatípusok; bekötés a `Loading` állapotba, a fogantyú átadása a futam-hatókörnek. Elfogadás: a 7.2 nyolc hálózati esete szimulált hálózattal és órával; W04-G3.

**T-W04-08 — Worker-dekódolás és időszeletelt feltöltés**
Cél: 4.9 dekódoló része. Lépések: munkáskészlet, munkáshiba kezelése; pufferátadás; feltöltő-felület a `render` felé (12.2); feltöltési sor állítható képkocka-kerettel és rejtett lapon időzítővel; a `start:bench` terhelő köteg generátora (4.13); hosszúfeladat-figyelő a tesztben. Elfogadás: a `start:bench` betöltése közben nincs 100 ms-nál hosszabb főszál-blokk (D-REF: a tulaj méri; CI: funkcionális); rejtett lapon a betöltés befejeződik.

**T-W04-09 — Gyorsítótár**
Cél: 4.10. Lépések: Cache Storage-illesztő; használati index; hash-váltás és verzióváltási takarítás; sérült bejegyzés törlése; kvótakezelés; naplózás. Elfogadás: tesztek a találatra, a hash-váltásra, a verzióváltásra, a sérült bejegyzésre és a kvótahiányra; meleg betöltés ≤ 1,0 s a QG-LOAD-02 asset-részében.

**T-W04-10 — Memória-könyvelés, fogantyúk, szivárgás-teszt**
Cél: 4.11. Lépések: könyvelés, statisztika az overlaynek, számlált fogantyúk, közös asset két kötegben, köteg-ürítés, `restoreGpu()`, 50 ciklusos teszt. Elfogadás: QG-MEM-02 a betöltés–ürítés ciklusra; a W03-G2 húsz kontextusvesztés-ciklusa betöltött mintaautóval is 20/20.

**T-W04-11 — Licenc-eszközök, karantén, mintaassetek**
Cél: 4.12 és 4.13. Lépések: jelentés-parancs; karantén-lista a leltár 8.1. táblájából; tiltott-szó lista; `devOnly` kizárás és az éles csomagot átvizsgáló teszt; a négy mintaasset elkészítése licenc-bejegyzéssel. Elfogadás: QG-LEGAL-01 és W04-G4.

## 6. Kódminőségi elvárások

- Az eszközlánc minden lépése tiszta függvény-határú: bemenet fájlok és leíró, kimenet fájlok és jelentés; a lépések külön tesztelhetők.
- A betöltő hálózati rétege absztrahált (a tesztek szimulált hálózattal futnak, valódi kérés nélkül).
- A munkásokkal folytatott üzenetváltás típusos; ismeretlen üzenet hiba. A munkás a meshopt-dekódert és a KTX2-transzkódert közvetlenül, a three.js nélkül használja, mert a `src/assets` nem importálhatja a `three` csomagot (W01 4.4).
- A hibák üzenete megnevezi az asset azonosítóját, a lépést és a teendőt.
- A `src/assets` csak a `core`-t importálja (W01 4.5). A feltöltő-felület típusát az `assets` deklarálja, a `render` valósítja meg, a `game` köti be; GPU-erőforrás csak ezen át jön létre.
- Az idő, a hálózat, a gyorsítótár és a munkáskészlet kívülről kapott függőség, hogy a 7.2 esetei valódi várakozás nélkül futhassanak.
- Nincs „ha nem sikerül, töltsünk be valami mást" ág.

## 7. Tesztterv

**1. Statikus:** típus, lint, sémák; a zárolási fájl és a manifest egyezése.

**2. Egységtesztek**
- Leíró-validáció: hiányzó mező, ismeretlen fajta, rossz költségvetés.
- Jármű-validátor: minden szabályra pozitív és negatív minta (hiányzó `Wheel_RL`; felcserélt `Wheel_FL`/`Wheel_FR`; elforgatás nélküli `+Z` forrás; 3 mm-rel eltolt kerék-forgáspont bukik, 1 mm-rel eltolt átmegy; 7 m-es jármű; a karosszérián kívüli és a `Body`-tól 0,14 m-re lévő `Cam_Cockpit`; NaN csúcsadat és anyagparaméter).
- LOD-hiba: 2,0 cm eltérés 12 m-en 1,93 képpont, átmegy; 2,2 cm 2,12 képpont, bukik.
- ORM-csomagolás: csatornák helye és színtere; `-Y` normál zöld csatornája megfordul; a mip-szintek normáljai egységhosszúak (± 0,01).
- HDRI: 2048 × 1024-es képen `Σ ΔΩ = 4π` ± 0,1%; egyenletes, 1,0 fénysűrűségű kép besugárzása minden irányban π ± 1%; ismert irányba tett fényes korong iránya 0,5°-on belül visszakapott, és a kivonás után a környezettérképből hiányzik.
- GPU-becslés: 2048 × 2048, 16 bájtos blokk = 5 592 432 bájt; 4096 × 4096 = 22 369 648 bájt; 2:1 oldalarányú és nem 2-hatvány méret.
- Költségvetés-ellenőrző: határérték alatt, pontosan a határon, fölötte.
- Köteg-összesítő és legrosszabb eset becslése.
- Betöltő-állapotgép a nyolc hálózati esettel:

| # | Bemenet | Várt eredmény |
|---|---|---|
| 1 | lassú: 20 MB 5 Mbit/s-on (32 s) | siker, `TIMEOUT` nélkül |
| 2 | 404 | `HTTP_STATUS`, pontosan 1 kérés |
| 3 | 500, majd siker | siker, 2 kérés, 0,5 s várakozás |
| 4 | minden kérés megszakad | `NETWORK`, 3 kérés |
| 5 | rövidebb törzs, minden kérésre | `SIZE_MISMATCH`, 2 kérés; a tárba nem kerül semmi |
| 6 | 10 s-ig nem jön bájt | `TIMEOUT`, 3 kérés |
| 7 | megszakítás letöltés és dekódolás közben | `ABORTED`, 0 élő kérés, 0 élő fogantyú |
| 8 | sérült gyorsítótár-bejegyzés, hash-ellenőrzéssel és anélkül (`INTEGRITY`, illetve `DECODE`) | törlés, 1 friss letöltés, siker |

- Folyamatjelzés: a 3. és 8. esetben is monoton, 100% csak sikernél; 12/20 letöltve, 5/20 kész → 49,5%.
- Feltöltési sor hamis órával: 1,5 ms-os egységeknél a 4 ms-os keret képkockánként 3 egységet enged, 2 ms-os keretnél 2-t; rejtett lapon időzítővel is kiürül.
- Munkáskészlet mérete 1, 2, 4, 6 és 16 logikai magra: 1, 1, 2, 4, 4; mobilon 2. Leálló munkás: `DECODE`, a sor nem ragad be.
- Gyorsítótár: találat; hash-váltásnál a régi bejegyzés nem szolgál ki és a takarítás törli; kvótahiánynál a legrégebben használt, nem aktív köteg ürül.
- Fogantyú-számlálás: túl sok elengedés hibája, elengedés utáni használat hibája; két kötegben szereplő asset az egyik elengedése után él; a hatókör kétszeri lezárása nem hiba.
- Tulajdonlás: a `Loading` állapot-hatókörének lezárása nem szabadít fel assetet; a futam-hatókör lezárása (`REMATCH`, `BACK_TO_MENU`, `CANCEL_LOAD`, `LOAD_FAILED`) után a futam assetjeinek számlálója 0, a `core` él.
- Licenc-szabályok: hiányzó bizonyíték, nem terjeszthető licenc, márka hivatkozás nélkül.

**3. Determinisztikus szcenáriók:** a csővezeték a négy mintaassetre és a `start:bench` kötegre kétszer futtatva, üres munkakönyvtárból, azonos hash-listát ad; a CI és egy második x86-64 gép listája is egyezik (W04-G1).

**4. Integráció:** forrás → csővezeték → manifest → betöltő → megjelenítés külön asset-néző jelenetben (`SC-ASSET-VIEW`; a W03 kalibrációs jelenete és arany-képei érintetlenek); megszakítás betöltés közben; minden hibakód a várt ágra visz: `LOAD_FAILED`, `CANCEL_LOAD`, illetve háttérkötegnél folytatódó futam; eltérő manifest-hash → „új verzió" képernyő.

**5. Böngészős füstteszt:** a mintakészlet betölt, megjelenik, konzolhiba nincs; 50 betöltés–ürítés ciklus, számlálók a 2. és az 50. ciklus után; kontextusvesztés betöltött mintaautóval; a QG-STAB-04 az asset-néző jeleneten 0 nem véges képpont.

**6. Képernyős és teljesítményteszt (D-REF, M-REF):** a `start:bench` hideg betöltése fojtott, 50 Mbit/s kapcsolaton, új böngészőprofillal, a menü első kezelhető képkockáján indítva; meleg betöltés újraindított böngészőben; mindkettő öt ismétlés mediánja; hosszúfeladat-figyelés; heap-növekmény kényszerített szemétgyűjtés után; a mintaautó LOD-váltási képpárjai a leíró távolságain (≤ 2 képpont). Az M-REF értékei tájékoztatók, kapujuk a W19-é.

**7. Kézi próba:** a tulaj 5 Mbit/s-ra fojtva indít betöltést, megszakítja, majd újraindítja. Elvárt: a százalék nem csökken és legalább 2 másodpercenként változik; a megszakítástól a menüig ≤ 0,5 s; a második indítás a már letöltött fájlokat nem kéri újra.

## 8. QA-kapuk

**Belépési kapuk:** W01 kilépési kapui; a T-W04-07 és T-W04-08 előtt a W02 (W02-G1…G4) és a W03 (W03-G2, W03-G5) kapui is.

**Kilépési kapuk:**

| Kapu | Mérőszám | Küszöb | Mérés | Bizonyíték |
|---|---|---|---|---|
| QG-LOAD-02 (asset-rész) | a `loadBundle('start:bench')` hívásától az utolsó feltöltésig, 50 Mbit/s-on; hideg = üres gyorsítótár, indítás a menü első kezelhető képkockáján | hideg ≤ 4,0 s, meleg ≤ 1,0 s; leghosszabb főszál-blokk ≤ 100 ms; öt ismétlés mediánja | mérő-build; `npm run gate -- QG-LOAD-02 --sprint W04 --profile D-REF` | `game/evidence/W04/QG-LOAD-02/` |
| QG-LEGAL-01 | licenc-sértések a `dist`-ben | 0 | `npm run gate -- QG-LEGAL-01 --sprint W04` (benne `assets:license-report`) | `game/evidence/W04/QG-LEGAL-01/` |
| QG-MEM-02 | növekmény a 2. és az 50. betöltés–ürítés között | geometria-, textúra-, figyelő- és fogantyúszám változatlan (CI); heap ≤ 5 MB (D-REF) | `npm run gate -- QG-MEM-02 --sprint W04`, majd ugyanez `--profile D-REF` | `game/evidence/W04/QG-MEM-02/CI/` és `/D-REF/` |
| W04-G1 | a csővezeték determinisztikus | két futás hash-listája azonos, és a CI listája egyezik egy második x86-64 gépével: 0 eltérő fájl | `npm run gate -- W04-G1 --sprint W04` | `game/evidence/W04/W04-G1/` (hash-listák) |
| W04-G2 | a költségvetés kényszerített | mind a hat sértő minta (háromszög, anyaghely, textúraméret, asset-bájt, köteg-bájt, GPU-összeg) megbuktatja a buildet; a határérték pontosan átmegy | `npm run gate -- W04-G2 --sprint W04` (egységteszt + `selftest:gates`) | `game/evidence/W04/W04-G2/` |
| W04-G3 | nincs néma tartalék | a 4.9 táblájának minden kódjára egy próba: a várt kód és ág, 0 néma siker, 0 beragadt betöltés | `npm run gate -- W04-G3 --sprint W04` | `game/evidence/W04/W04-G3/` |
| W04-G4 | az éles csomag tiszta | 0 `devOnly` (a `start:bench` sincs benne), 0 nem terjeszthető, 0 márkás asset a `dist`-ben | `npm run gate -- W04-G4 --sprint W04` | `game/evidence/W04/W04-G4/` |
| W04-G5 | reprodukálható build assetekkel | két tiszta klónban `assets:pull` + `build`: 0 eltérő fájl | `npm run gate -- W04-G5 --sprint W04`, CI | `game/evidence/W04/W04-G5/` |

A QG-LOAD-02 és a QG-MEM-02 heap-része a tulaj D-REF gépén, a W04-G5 a tárhely-döntés után adható ki; addig **NOT RUN**, a sprint **HOLD**. A QG-LOAD-01 és a teljes QG-LOAD-02 kapuja a W19-é; itt mért értékük előzetes, NOT RUN lehet.

## 9. Nulla-regresszió ellenőrzőlista

- [ ] W01 újrafuttatva PASS: QG-CODE-01, QG-BUILD-01, QG-STAB-01, W01-G1…G4; a W01-G5, ha a tulaj már kiadta.
- [ ] W02 újrafuttatva PASS: QG-SIM-01, QG-SIM-02, QG-CODE-02, QG-CODE-03, W02-G1…G4.
- [ ] W03 újrafuttatva PASS: QG-STAB-01, QG-STAB-02, QG-STAB-04, QG-PERF-01, W03-G1…G6; a W03-G2 betöltött mintaautóval is. (Ha a W03 a W04 zárásakor még nyitott, csak a már PASS kapui.)
- [ ] A hardveres kapukat a tulaj a zárandó builden újraméri. Korábbi PASS nem vihető át új buildre; a nem mért sor NOT RUN, a sprint HOLD.
- [ ] A QG-BUILD-01 az `assets:pull` lépéssel bővítve is PASS.
- [ ] A kalibrációs jelenet és arany-képei változatlanok (az assetek külön jelenetben jelennek meg).
- [ ] Az SC-DET-01 hash-naplója változatlan.
- [ ] A manifest-séma verzióemelése migrációs megjegyzéssel; a v0 manifest olvasása hibát ad érthető üzenettel.
- [ ] A `selftest:gates` bővült: hat költségvetés-sértő asset, nem terjeszthető licenc, márka hivatkozás nélkül, `devOnly` az éles csomagban, NaN anyagparaméter, felcserélt kerékoldal.
- [ ] A legacy tiltott útvonalain 0 változás a `699b8be` óta (a `901104b`-hez képest egyetlen megengedett sor); legacy modell nem került a `public/assets` alá.

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| A kódolók nem determinisztikusak több szálon | W04-G1 bukik | egyszálú, rögzített beállítású kódolás; verziórögzítés |
| KTX2 vagy a dekódoló nem támogatott egy célböngészőben | fekete textúrák | a `RenderCaps` alapján választott formátum; a nem támogatott eset `UNSUPPORTED_FORMAT` hiba, nem csendes |
| A 4 ms-os feltöltési keret fojtja a meleg betöltést (1,0 s alatt 60 képkocka × 4 ms = 240 ms) | QG-LOAD-02 meleg értéke bukik | a keret adat: `Loading` alatt méréssel legfeljebb 8 ms-ra emelhető, a 100 ms-os blokk-korlát változatlan; verseny közben nem emelhető |
| Egy 4096-os textúra egyetlen feltöltési egysége nagy (legnagyobb szintje 16,8 MB) | képkocka-kihagyás | csak `ultra` profilon, `Loading` alatt vagy menüben, képkockánként egy ilyen egység |
| A tárhely költsége vagy korlátja | elakadó build | ADR-004 mérlegel; a zárolási fájl tárolófüggetlen |
| Az induló készlet nem fér a 20 MB-ba | QG-LOAD-02 bukik | LOD- és textúra-költségvetés szigorítása; a távoli tartalom háttér-kötegbe |
| Nincs elég jogtiszta mintaasset | elakadó sprintek | saját készítésű egyszerű modellek; a W14 végleges tartalma később jön |
| A munkások memóriaigénye mobilon | összeomlás | két szál, kötegelt dekódolás, memória-könyvelés a munkásokra is |

**Visszaállás:** a csővezeték és a betöltő új modulok; a W01–W03 kapui nélkülük is állnak.

1. A W04 összefésülő commitjainak visszavonása (`git revert`), a CI `assets:pull` lépésével és a `tools/gates.json` soraival együtt; ettől a v0 séma és ellenőrző tér vissza.
2. `npm ci`, majd `npm run gate -- all --sprint W01`, `W02`, `W03`: mind a korábbi eredményt adja.
3. Az objektumtárból semmit nem törlünk: a tartalom-címzett fájlok és egy korábbi `assets.lock.json` együtt bármely régi állapotot visszaadnak.

Csak hibás tartalomnál elég az `assets.lock.json` előző változata; kódot visszavonni nem kell. Ha a W05 már a v1 manifestre épül, a teljes visszavonás helyett ez az út, vagy előremenő javítás. Az éles csomagba e sprintben csak a négy saját, terjeszthető minta kerülhet.

## 11. Leadandók és Definition of Done

**Leadandók:** `tools/assets` eszközlánc tesztekkel; forrás-leírók, négy mintaasset és a `start:bench` generátora; manifest v1, kötegek, zárolási fájl, négy séma; `src/assets` betöltő, munkások, gyorsítótár, könyvelés, `restoreGpu()`; licenc-eszközök, karantén- és tiltott-szó lista; ADR-004; a nyolc kapu sora a `tools/gates.json`-ban; `game/evidence/W04/`; rövid mérési útmutató a tulajnak (QG-LOAD-02, QG-MEM-02 heap, tárhely-döntés).

**Kész, ha:**

- [ ] a T-W04-01…11 lezárva, bizonyítékkal;
- [ ] QG-LEGAL-01, a QG-MEM-02 számlálói, W04-G1…G4 **PASS**;
- [ ] QG-LOAD-02 (asset-rész) és a QG-MEM-02 heap-része PASS a tulaj D-REF mérésével, a W04-G5 PASS a tárhely-döntés után; amíg bármelyik NOT RUN, a sprint HOLD;
- [ ] a 2. fejezet hét eltérése lezárva vagy ADR-rel indokolva;
- [ ] a 9. fejezet listája kipipálva;
- [ ] a `plans/README.md` állapottáblája frissítve.

## 12. Függelék

### 12.1. Forrás-leíró példa

```json
{
  "id": "car-sample-grey",
  "kind": "car",
  "carClass": "gt3",
  "source": [{ "file": "car-sample-grey.glb", "sha256": "…", "forwardAxis": "-Z" }],
  "licenseId": "own-cc0-2026",
  "budgets": { "tris": [200000, 60000, 15000, 3000], "materialSlots": 10, "bytes": 12000000 },
  "lods": {
    "mode": "authored", "files": ["lod0.glb", "lod1.glb", "lod2.glb", "lod3.glb"],
    "switchDistanceM": [12, 40, 120], "maxErrorPx": 2
  },
  "textures": [
    { "role": "albedo", "size": 2048, "colorSpace": "srgb" },
    { "role": "normal", "size": 2048, "colorSpace": "linear", "greenAxis": "+Y" },
    { "role": "orm", "size": 2048, "colorSpace": "linear" }
  ],
  "bundles": { "start:sample": ["lod0", "lod1", "lod2", "lod3", "albedo", "normal", "orm"] },
  "anchors": ["Body", "Wheel_FL", "Wheel_FR", "Wheel_RL", "Wheel_RR", "SteeringWheel", "Cam_Cockpit"],
  "variants": { "mobile": { "textureScale": 0.5, "maxLod": 1 } },
  "devOnly": false
}
```

A `bytes` az asset összes fájljára szól (minden LOD és változat); az induló kötegbe eső részt a köteg-korlát (4.7) méri. A `switchDistanceM` három eleme a LOD0→1, 1→2 és 2→3 váltás távolsága.

### 12.2. Betöltő-felület vázlata

```ts
type AssetErrorCode =
  | 'NOT_IN_MANIFEST' | 'NETWORK' | 'TIMEOUT' | 'HTTP_STATUS' | 'SIZE_MISMATCH'
  | 'INTEGRITY' | 'DECODE' | 'UNSUPPORTED_FORMAT' | 'BUDGET_EXCEEDED'
  | 'DEV_ONLY' | 'ABORTED';

interface LoadProgress {
  readonly bundleId: string;
  readonly bytesLoaded: number;
  readonly bytesTotal: number;     // a manifestből, a kért változatra
  readonly decodedRatio: number;   // 0…1, bájtarányosan: dekódolt és feltöltött
  readonly phase: 'download' | 'decode' | 'upload'; // a W17 4.8 kijelzőjének
  readonly percent: number;        // 0…100, monoton
}

interface AssetManager {
  loadBundle(id: string, opts: { priority: number; signal: AbortSignal;
    onProgress?: (p: LoadProgress) => void }): Promise<Result<BundleHandle, AssetError>>;
  prefetchBundle(id: string, signal: AbortSignal): Promise<Result<void, AssetError>>;
  restoreGpu(signal: AbortSignal): Promise<Result<void, AssetError>>; // W03 4.3
  stats(): { cpuBytes: number; gpuBytes: number; bundles: readonly BundleStat[] };
}

interface BundleHandle extends Disposable {   // dispose(): többször hívható (W02 4.10)
  get<T>(assetId: string): AssetHandle<T>;    // megtart; a hívó engedi el
}

interface AssetHandle<T> {
  readonly value: T;                          // elengedés után hiba
  retain(): AssetHandle<T>;
  release(): void;                            // a számláló alá engedés hiba
}

interface GpuUploadPort<Unit> {               // a render valósítja meg, a game köti be
  split(asset: DecodedAsset): readonly Unit[]; // mip-szint vagy ≤ 4 MB szelet
  upload(unit: Unit): void;                   // főszál, a 4.9 keretén belül
  release(assetId: string): void;
}
```

### 12.3. A legacy megfelelői

| Legacy megoldás | Új megoldás |
|---|---|
| modell-feldolgozás a főszálon, 45 s időkorláttal | offline előkészítés, worker-dekódolás, időszeletelt feltöltés |
| futásidejű összevonás, atlasz, háromszög-négyszerezés | offline lépések, költségvetéssel |
| gyorsítótár tartalom-hash nélküli kulccsal | hash-elt kulcs, bejegyzésenkénti javítás |
| név- és regex-alapú kerékfelismerés | build-időben validált csomópont-szerződés |
| időkorlát után automatikus visszaesés beépített autóra, csak felirattal | típusos hiba és hibaképernyő, a verseny nem indul hiányos készlettel |
| modellek a repón kívül, zárolt hash-lista nélkül | tartalom-címzett tárolás, zárolási fájl, `assets:pull` |
| valódi márkás modellek, vegyes (CC BY, CC BY-NC-SA) és ismeretlen licenccel | licenc-nyilvántartás, karantén, QG-LEGAL-01 |

### 12.4. Számpéldák a keretekhez

- **Hős-autó, `high`:** karosszéria 3 × 2048, belső tér 3 × 2048, kerekek 3 × 1024, fényezés-maszk 2048 (W14 4.3 felosztása), 8 bit/képponttal: 7 × 5,59 + 3 × 1,40 = **43,3 MB** ≤ 64 MB.
- **Hős-autó, `ultra`:** a karosszéria 3 × 4096: 3 × 22,37 + 4 × 5,59 + 3 × 1,40 = **93,7 MB** ≤ 96 MB. Ötödik 2048-as térkép már nem fér bele.
- **Hős-autó, `mobile`:** minden méret fele: 7 × 1,40 + 3 × 0,35 = **10,8 MB** ≤ 16 MB.
- **Feltöltési idő:** 4,0 s alatt 60 FPS mellett 240 képkocka × 4 ms = 0,96 s; 200 MB GPU-méretű induló készlethez ez legalább 208 MB/s feltöltési sebességet kér. A meleg 1,0 s-hoz 0,24 s jut, azaz 833 MB/s — ezért a T-W04-08 a feltöltési sebességet külön méri és a `result.json`-ba írja.
