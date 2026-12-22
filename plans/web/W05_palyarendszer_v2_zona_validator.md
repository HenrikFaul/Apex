# W05 — Pályarendszer v2: három útvonal, felület, falak, kapuk, zóna-validátor

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | Web |
| Előfeltétel | W02 (determinisztikus mag), W04 (asset-pipeline a generált pályageometriához) |
| Érintett könyvtárak | `game/src/sim/track/**`, `game/data/tracks/**`, `game/data/surfaces.json`, `game/tools/track/**`, `game/schemas/**`, `game/tests/**` |
| Tiltott területek | a legacy; a `tracks/tracks.json` **csak olvasható forrás**, nem módosítható |
| Kapcsolódó hibák | DEF-002, DEF-007, DEF-016, DEF-019, DEF-039 |
| Kapcsolódó kapuk | QG-RACE-01 (infrastruktúra), QG-CODE-02, QG-STAB-02 (kontrollpályák szürke-dobozos körbejárása); sprintkapuk: W05-G1…G6 |
| Átvett elemek | a 31 legacy pálya kontrollpontjai karantén-validációval; a pálya-identitás paraméterei (szélesség, rázókő, kifutó, tapadás) kiinduló értékként |
| Közös szabályok | `plans/KOZOS_ALAP.md`, `plans/SPRINT_TERKEP.md` W05 szakasza |

## 1. Cél és eredmény

**Cél:** a pálya ellenőrzött **adat** legyen, amelyből a fizika, az AI, a versenybíró, a kamera és a megjelenítés ugyanazt olvassa — és amelyről gép bizonyítja, hogy bejárható, zárt, és semmi nem áll rajta.

**Mérhető eredmények:**

1. Két kontrollpálya („Apex Oval" és a mérőpálya) séma- és geometria-validáción átmegy, és szürke-dobozos formában bejárható.
2. A felület-lekérdezés és a generált pályageometria eltérése 10 000 mintaponton < 1 cm.
3. A zóna-validátor megfogja a legacy jellegzetes hibáját (tárgy az úttesten), és a kontrollpályákon nulla sértést talál.
4. A 31 legacy pálya importjáról tételes megfelelőségi jelentés készül.
5. A lekérdezések allokáció nélkül, a költségvetésen belül futnak.

**Nem cél:** a pályák látványa (W11, W15, W16); a járműfizika (W06 — ez a sprint adja neki a felületet és a falakat); a versenybíró (W09 — ez a sprint adja neki a kapukat).

## 2. Kiinduló állapot

- **Környezeti elemek az úttesten.** A legacy elhelyező logika a pálya egy szakaszához igazít, a többit nem vizsgálja; a fejlesztők saját mérése: [ITERATION_LOG.md:4473] `kifelé tolás/eldobás. Audit 31 pálya előtt: 15 319 asset, 885 zóna-sértés,`. A pótlólagos őr ([index.html:8594] `/* ===== APEX-P0BLD — épület-az-úton guard (P0 sáv A) =====`) futásidőben tologat és dobál el elemeket, ahelyett hogy az adat hibáját szüntetné meg (DEF-002).
- **A fal láthatatlan oldal-korlát.** A pálya széle a középvonaltól mért állandó távolság: [index.html:39584] `const lim=ROAD_W/2+p0id(currentTrack).wall-1.05`; valódi ütközési geometria nincs, a kocsi magassága a spline-hoz van kötve (DEF-016).
- **Önmagába forduló nyomvonal.** A napló szerint egy pálya azért „tűnt el", mert a kontrollpontok visszafordultak: [CHANGELOG.md:38] `- Monaco eltűnés gyökérok: visszaforduló kontrollpontok 141° törés/Rmin 12,7 m`. A nyomvonal-adat tehát validálás nélkül került a játékba.
- **Lépték.** A legacy a pályákat kicsinyítve használja: [ARCHITECTURE.md:143] `CatmullRom zárt spline, 0,45× játék-skála, szélesség/emelkedő/napszak az`. A kicsinyített pálya torzítja a sebességérzetet és a fizikai arányokat; az új rendszer 1:1 léptékű.
- **A körszámlálás nem védett:** [index.html:39646] `if(lapNow>p.lap&&p.progress>0){` — a kapu-validátor fut, de a kör elfogadását nem befolyásolja (DEF-019).
- **Valós pályanevek** szerepelnek a játékos felé (DEF-039).

**Ami átvehető:** a `tracks/tracks.json` 31 pályájának kontrollpontjai (a napló szerint 814 kontrollponttal újrarajzolva, a forgásirány-hibák javítva) értékes nyersanyag — de csak a 4.3 pont karanténján átjutva.

## 3. Hatókör

**Benne van:** pályaadat-séma; legacy-import karanténnal; ívhossz-paraméterezés és keretek; a három útvonal adatai; felület-, határ- és haladás-lekérdezés; falak és rázókövek adatmodellje és ütközési primitívjei; időmérő kapuk, szektorok, rajtrács, boxutca adatai; ideális ív és sebességprofil v0; pályageometria generálása az asset-pipeline-ba; zóna-foglalási térkép és validátor; két kontrollpálya; hibakereső megjelenítés.

**Nincs benne:** környezeti tartalom és elhelyezése (W15, W16 — de a validátor, amelyen át kell menniük, itt készül); nedvességmező (W13 — a felület-lekérdezés mezője előkészítve); AI-vezérlő (W09).

## 4. Műszaki specifikáció

### 4.1. Pályaadat-séma v1

Fájl: `game/data/tracks/<azonosító>/track.json`. Minden hossz méterben, szög fokban, a koordináta-szerződés a W04 4.2 pontja szerint (Y felfelé).

| Blokk | Tartalom |
|---|---|
| `meta` | `schemaVersion`, `id`, megjelenített név, belső megjegyzés az ihlető helyszínről (a játékos nem látja), irány, névleges hossz |
| `centerline` | kontrollpontok: `x`, `z`, `y` (magasság), `widthLeftM`, `widthRightM`, `bankDeg`; interpoláció típusa |
| `surfaces` | zónák a haladás (`s`) és az oldaltávolság tartományában: `surfaceId` |
| `kerbs` | szakaszok: `sStart`, `sEnd`, oldal, profil, szélesség, magasság |
| `boundaries` | fal-polilinek (bal, jobb, belső szigetek): típus (korlát, beton, gumifal, kerítés), visszapattanás, súrlódás; nyílások a boxutcához |
| `runoff` | kifutó-zónák felülettípussal |
| `pitLane` | útvonal, be- és kijárat helye, sebességkorlát, boxhelyek |
| `grid` | rajthelyek: `s`, oldaltávolság, irány-eltérés; legalább 24 |
| `timing` | célvonal (`s = 0`), szektorhatárok, ellenőrző kapuk kb. 200 méterenként iránnyal |
| `racingLine` | offline előállított oldaleltolás mintánként és sebességprofil járműosztályonként, a generátor verziójával |
| `cameras` | pályakamerák és mérőkamerák a pályakártyához |
| `occupancy` | foglalt zóna: úttest + rázókő + kifutó + legalább 2,0 m biztonsági sáv |
| `crossings` | bejelentett szintbeli elkülönítésű kereszteződések (híd/alagút) a két érintett `s` tartománnyal és a szintkülönbséggel |

A felületek fizikai paraméterei külön táblában (`data/surfaces.json`): `surfaceId`, száraz és nedves tapadási szorzó, gördülési ellenállás, „durvaság" a felfüggesztés gerjesztéséhez, megjelenítési anyag hivatkozása.

A build a kontrollpontokból **sütött mintasort** állít elő 1,0 méteres ívhossz-lépéssel: `s`, pozíció, érintő, normál, binormál, görbület, szélességek, dőlés. A futásidő csak a sütött mintasort olvassa.

### 4.2. Geometriai alapok

- **Görbe:** zárt, centripetális Catmull–Rom a kontrollpontokon; a görbület folytonosságát a validátor ellenőrzi.
- **Ívhossz:** adaptív mintavétel és összegzett hossz-tábla; `s` → paraméter keresés bináris kereséssel és lineáris interpolációval. Pontossági cél: analitikus görbéken (kör, klotoid) < 0,1% hiba.
- **Keretek:** csavarodás-minimalizált keretek, záródási korrekcióval (a kör végén a keret a kezdővel 0,5°-on belül egyezik); a dőlés a keretet az érintő körül forgatja.
- **Kereszteződés:** a nyomvonal 2D-s önmetszése csak bejelentett kereszteződésnél megengedett, legalább 5 m szintkülönbséggel.

### 4.3. Legacy-import és karantén

Eszköz: `npm run track:import-legacy`. Bemenet: a `tracks/tracks.json` (csak olvasva). Lépések:

1. **Lépték megállapítása:** a kontrollpontokból számolt hossz összevetése a pálya névleges hosszával; a lépték úgy választandó, hogy a számolt hossz a névlegestől legfeljebb 2%-kal térjen el. Ha ez nem teljesíthető, a pálya „lépték-bizonytalan" jelzést kap.
2. **Validálás:** zárt hurok; minimális sugár ≥ 12 m; nincs be nem jelentett önmetszés; teljes szélesség 8–20 m; legnagyobb emelkedő ≤ 12%; a görbület ugrása a küszöb alatt; egységes körüljárási irány; a szomszédos párhuzamos szakaszok távolsága nagyobb a szélességek összegénél plusz 4 m.
3. **Jelentés:** pályánként PASS/FAIL az okokkal (`evidence/W05/legacy-import/report.json` és olvasható összefoglaló).
4. **Kimenet:** a PASS pályák `track.json` jelöltként a `game/data/tracks/_candidates/` alá — ezek még nem kiadható pályák; sorsukról a W16 dönt. A megjelenített név fiktív; a megfeleltetési tábla a `03_UJRAHASZNOSITASI_LELTAR.md` része.

Az import nem „javít": hibás pályát nem tol, nem simít csendben. A javítás kézi adatmunka, külön változtatásként.

### 4.4. Lekérdező felület a szimulációnak (`sim/track`)

| Hívás | Eredmény | Megjegyzés |
|---|---|---|
| `project(pos, hint)` | `s`, oldaltávolság, mintaindex, szintkülönbség | helyi keresés az előző `s` ±30 m-es ablakában; visszahelyezéskor teljes keresés; kereszteződésnél a szintkülönbség és a folytonosság dönt |
| `surfaceAt(s, lateral)` | magasság, normál, `surfaceId`, nedvesség | magasság a középvonal-profilból, a dőlésből és a rázókő-profilból; állandó idejű |
| `boundsAt(s)` | bal és jobb határ oldaltávolsága | gyors előszűréshez |
| `sweepWalls(from, to, radius)` | első ütközés: pont, normál, faltípus | söpört szakasz a fal-polilinek ellen, 20 m-es rácsos térbeli indexszel |
| `distanceAhead(sA, sB)` | előre mért távolság körbefordulással | a rangsorhoz és az AI-hoz |
| `gatesCrossed(prev, curr)` | az átlépett kapuk iránnyal és az áthaladás interpolált hányadával | a versenybíró bemenete (W09) |

Szabályok: minden hívás determinisztikus és allokációmentes (kimenő paraméterbe ír); a `hint` a hívónál tárolt állapot; a kereszteződésben a folytonosság garantálja, hogy a felső szinten haladó autó nem „esik át" az alsó szakasz adataira.

### 4.5. Pályageometria generálása

Eszköz: `npm run track:build -- <azonosító>`; a kimenet a W04 csővezetékébe megy (GLB, manifest, költségvetés).

- **Úttest:** háromszögelt szalag, hosszirányban görbület szerint 1–2 méteres felbontással, keresztirányban 6–8 szegmenssel; UV-k méterben (keresztirány és ívhossz), második UV a nagyléptékű variációhoz.
- **Rázókövek:** profil-keresztmetszet kihúzva a megadott szakaszokon.
- **Kifutók és padkák:** szalagok a zónaadatokból.
- **Falak:** a fal-polilinek mentén kihúzott keresztmetszet típusonként (ebben a sprintben egyszerű alakkal; a végleges modulokat a W15 adja).
- **Rajtvonal és rajthelyek:** külön felületelemként.
- **Ütközési proxy** a kamerának (W08): leegyszerűsített fal- és korlátgeometria.

A generált felület és a `surfaceAt` eredménye minden mintaponton 1 cm-en belül egyezik — ezt teszt bizonyítja, mert a fizika a lekérdezést, a szem a geometriát látja.

### 4.6. Zóna-foglalási térkép és validátor

Eszköz: `npm run track:validate -- <azonosító>`; a CI minden pályára futtatja.

- A foglalt zóna az úttest, a rázókövek, a kifutók és a biztonsági sáv uniója; 0,5 m-es rácson sütve.
- A környezeti elhelyezések (`env.json`, W15–W16) minden eleme alaprajzzal (forgatott téglalap vagy sokszög) és magassággal rendelkezik.
- **Szabályok:** (1) alaprajz nem metszhet foglalt cellát; (2) a pálya fölé nyúló elem (híd, kapu) csak `overTrack` jelöléssel, legalább 6,0 m szabad magassággal és ütközési proxyval megengedett; (3) a pálya bármely pontjáról nézve a foglalt zónán belül nincs a kamera magasságában (0,5–3 m) álló geometria; (4) minden elem a **teljes nyomvonal minden szakaszához** mérve ellenőrzött, nem csak a legközelebbihez.
- Sértés build-hiba az elem azonosítójával, a pálya `s` értékével és a távolsággal.
- Futásidőben **nincs** elhelyezés-javítás, tologatás vagy eldobás.

### 4.7. Időmérő adatok

A kapuk a középvonalra merőleges szakaszok a teljes pályaszélességben, iránnyal. A validátor ellenőrzi: a kapuk sorrendje a haladás szerint szigorúan növekvő; két szomszédos kapu távolsága 100–400 m; a szektorhatárok kapura esnek; a rajthelyek a pályán belül, egymástól legalább 8 m-re hosszában és a célvonal mögött vannak; a boxutca be- és kijárata a határok bejelentett nyílásaira esik.

### 4.8. Ideális ív és sebességprofil v0

Offline generátor: minimális görbületre törekvő ív a pályaszélességen belül (biztonsági távolsággal a szélektől), majd sebességprofil a görbületből és a járműosztály tapadási/fékezési adataiból előre–hátra menettel (a kézikönyv 6.1 pontja szerint a fékezés visszafelé korlátoz). A W09 finomítja; itt az a követelmény, hogy az ív a pályán belül maradjon, folytonos legyen, és a profil ne kérjen a megadott lassulásnál nagyobbat.

### 4.9. Kontrollpályák

- **Apex Oval** (alapvonal a rajthoz, fék- és kormánytesztekhez): két 800 m-es egyenes, két 180 m sugarú, 9°-ban döntött kanyar, 14 m szélesség, kb. 2,73 km.
- **Mérőpálya:** 1 km-es egyenes; 50 m és 150 m sugarú körpálya; szlalom-jelölések 30 m-enként; egységes rázókő-sáv; száraz és nedves sáv egymás mellett; rövid, 1,6 km-es technikás hurok 15 m sugarú hajtűvel, sikánnal és 220 m sugarú gyors ívvel.

Mindkettő paraméterekből generált (a generáló szkript és a paraméterek a repóban), saját névvel.

### 4.10. Hibakereső megjelenítés

A W03 overlayén kapcsolható rétegek: középvonal `s`-jelölésekkel, határok, kapuk és szektorok, ideális ív a sebességprofil színezésével, foglalt zóna, rajthelyek, a `project` eredménye a kamera alatti pontra.

### 4.11. Költségvetés

| Elem | Korlát |
|---|---|
| `project` helyi kereséssel | ≤ 2 µs |
| `surfaceAt` | ≤ 0,5 µs |
| `sweepWalls` | ≤ 5 µs átlagban |
| Sütött mintasor memóriája pályánként | ≤ 5 MB |
| Pálya közeli geometriája | a W04 4.6 táblázata szerint |

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. A `sim/track` determinisztikus és allokációmentes. A legacy `tracks/tracks.json` csak olvasható. Hibás adatot nem javítunk csendben.

**T-W05-01 — Séma és szemantikus validátor**
Cél: 4.1 és 4.7 szabályai. Lépések: JSON-séma; szemantikus ellenőrzések külön, tesztelt függvényekként; hibás minták minden szabályra. Elfogadás: a két kontrollpálya átmegy; minden hibás minta a várt üzenettel bukik.

**T-W05-02 — Geometriai könyvtár**
Cél: 4.2. Lépések: görbe-kiértékelés, ívhossz-tábla, keretek záródási korrekcióval, dőlés; sütő a mintasorhoz. Elfogadás: pontossági tesztek analitikus görbéken; keret-záródás ≤ 0,5°.

**T-W05-03 — Legacy-import és karantén-jelentés**
Cél: 4.3. Lépések: olvasó; lépték-megállapítás; validálás; jelentés; jelöltek kiírása fiktív névvel. Tiltás: a forrásfájl módosítása; automatikus „javítás". Elfogadás: W05-G2 — jelentés mind a 31 pályáról.

**T-W05-04 — Lekérdező felület és térbeli index**
Cél: 4.4. Lépések: `project` ablakos kereséssel és kereszteződés-kezeléssel; `surfaceAt`; `boundsAt`; `distanceAhead`; allokációmentes kimenő paraméterek; teljesítmény-mérés. Elfogadás: W05-G3 és W05-G5.

**T-W05-05 — Falak és söprés**
Cél: `sweepWalls` és a fal-adatmodell. Lépések: polilin-tárolás; 20 m-es rács; söpört kör–szakasz teszt; a nyers erővel számolt eredménnyel egyező tesztek. Elfogadás: 100 000 véletlen söprés egyezik a nyers erős referenciával.

**T-W05-06 — Kapuk, szektorok, rajtrács, boxutca**
Cél: 4.7 adatai és a `gatesCrossed`. Lépések: kapu-átlépés iránnyal és interpolált áthaladási hányaddal; validátor-szabályok. Elfogadás: egységtesztek: átlépés előre, hátra, két kapu egy lépésben nagy sebességnél, állás a kapu vonalán.

**T-W05-07 — Ideális ív és sebességprofil v0**
Cél: 4.8. Lépések: ív-generátor; előre–hátra menet; kiírás osztályonként; ellenőrzések. Elfogadás: az ív minden mintán a pályán belül van; a profil lassulása és gyorsulása a megadott korláton belül.

**T-W05-08 — Pályageometria-építő**
Cél: 4.5. Lépések: szalag-háromszögelés görbület szerinti felbontással; rázókő, kifutó, fal, rajtvonal; UV-k méterben; kimenet a W04 csővezetékébe; egyezés-teszt a lekérdezéssel. Elfogadás: a két kontrollpálya geometriája a manifestben, költségvetésen belül; az egyezés < 1 cm.

**T-W05-09 — Zóna-validátor**
Cél: 4.6. Lépések: foglalt zóna sütése; alaprajz-metszés; `overTrack` szabály; teljes nyomvonalra mért ellenőrzés; hibás minták, köztük a legacy-hibát utánzó (tárgy a középvonalon; tárgy a pálya egy távoli, visszakanyarodó szakaszán). Elfogadás: W05-G4.

**T-W05-10 — Kontrollpályák**
Cél: 4.9. Lépések: generáló szkript paraméterekkel; adatfájlok; validálás; geometria-építés; rövid leírás a pályák méréseire szánt szakaszairól. Elfogadás: W05-G1.

**T-W05-11 — Hibakereső rétegek és szürke-dobozos bejárás**
Cél: 4.10 és a körbejárás. Lépések: overlay-rétegek; egyszerű, a középvonalat állandó eltolással követő kamera (a W08 előtt csak erre a tesztre); a W03 körbejáró harness futtatása mindkét kontrollpályán. Elfogadás: QG-STAB-02 a szürke-dobozos pályákon.

## 6. Kódminőségi elvárások

- A geometriai könyvtár megjelenítő nélkül, Node-ban fut; a tesztek analitikus referenciákhoz hasonlítanak.
- A validátor szabályai egyenként nevezett, önállóan tesztelt függvények; az üzenet megadja a pálya azonosítóját, az `s` értéket és a mért, illetve elvárt mennyiséget.
- A sütött adat és a forrás hash-e a kimenetben szerepel; elavult sütés build-hiba.
- A lekérdezések forró útvonalán nincs allokáció, tömbliterál, lezárás.
- Minden mértékegység a mezőnévben szerepel (`widthLeftM`, `bankDeg`, `speedMps`).
- A pályaadatban nincs megjelenítési vagy fizikai „hangoló" szám magyarázat nélkül.

## 7. Tesztterv

**1. Statikus:** típus, lint, sémák; a `sim/track` nem importál megjelenítést.

**2. Egységtesztek**
- Ívhossz: 100 m sugarú kör kerülete 0,1%-on belül; klotoid-szakasz hossza.
- Keretek: nincs csavarodás síkgörbén; záródás ≤ 0,5°; dőlés alkalmazása.
- `project`: véletlen (`s`, oldaltávolság) → pozíció → vissza, 1 cm-en belül; ablakos és teljes keresés egyezik; nyolcas alakú próbapályán a felső szinten haladó pont a felső szakaszt kapja.
- `surfaceAt`: sík, döntött és rázóköves keresztmetszet várt magassága és normálja.
- `sweepWalls`: egyezés a nyers erős számítással; érintő söprés; sarokpont.
- `gatesCrossed`: a hat alapeset (T-W05-06).
- Validátor: önmetszés, kis sugár, szélesség, emelkedő, párhuzamos szakaszok távolsága, kapusorrend, rajthely a pályán kívül.
- Zóna-validátor: tárgy az úttesten; tárgy a biztonsági sávban; alacsony híd; megengedett magas híd proxyval; tárgy egy távoli szakaszon.
- Sebességprofil: egyenes–kanyar–egyenes próbapályán a fékpont a számolt helyen van.

**3. Determinisztikus szcenáriók**
- Egy „szellem-pont" végigmegy az ideális íven a profil sebességével mindkét kontrollpályán: a haladás monoton, a kapuk sorrendben, a köridő két futásban bitre azonos.
- Seedelt véletlen pályák (tulajdonság-alapú teszt): a validátoron átmenő pályákon a `project` oda-vissza pontossága tartja a küszöböt.

**4. Integráció:** pályaadat → sütés → geometria-építés → W04 csővezeték → betöltés → megjelenítés a hibakereső rétegekkel.

**5. Böngészős füstteszt:** mindkét kontrollpálya betölt és megjelenik; konzolhiba nincs.

**6. Képernyős teszt:** körbejárás a fekete-kép detektorral (CI-ben funkcionálisan; D-REF gépen a tulaj futtatja az arany-képekhez).

**7. Kézi próba:** a tulaj a hibakereső rétegekkel végignézi a két pályát: a határok, kapuk és rajthelyek a várt helyen vannak.

## 8. QA-kapuk

**Belépési kapuk:** W02 és W04 kilépési kapui.

**Kilépési kapuk:**

| Kapu | Mérőszám | Küszöb | Mérés | Bizonyíték |
|---|---|---|---|---|
| QG-CODE-02 | lefedettség a `sim/track` alatt | ≥ 85% sor, ≥ 75% ág | `npm test` | lefedettségi jelentés |
| QG-RACE-01 (infrastruktúra) | kapu-átlépés alapesetei | 6/6 helyes | egységteszt | `evidence/W05/QG-RACE-01/` |
| QG-STAB-02 | fekete/jelző pixelek a szürke-dobozos körbejáráson | ≤ 2% / képkocka; jelző 0% | körbejáró harness | `evidence/W05/QG-STAB-02/` |
| W05-G1 | a két kontrollpálya validálása | 0 hiba | `npm run track:validate` | `evidence/W05/W05-G1/` |
| W05-G2 | legacy-import jelentés | mind a 31 pálya PASS/FAIL az okokkal | `npm run track:import-legacy` | `evidence/W05/legacy-import/` |
| W05-G3 | lekérdezés-pontosság | oda-vissza < 1 cm; felület vs. geometria < 1 cm 10 000 ponton | szcenárió | `evidence/W05/W05-G3/` |
| W05-G4 | zóna-validátor | minden hibás minta megfogva; a kontrollpályákon 0 sértés | egységteszt + CI | `evidence/W05/W05-G4/` |
| W05-G5 | lekérdezések költsége | a 4.11 táblázat szerint | mikro-mérés Node-ban | `evidence/W05/W05-G5/` |
| W05-G6 | determinisztikus bejárás | a szellem-pont köridejének hash-e két futásban azonos | szcenárió | `evidence/W05/W05-G6/` |

A W05-G2 nem követeli, hogy minden legacy pálya átmenjen — azt követeli, hogy mindegyikről tudjuk, miért megy át vagy miért nem.

## 9. Nulla-regresszió ellenőrzőlista

- [ ] W01–W04 kapui újrafuttatva PASS.
- [ ] Az SC-DET-01 hash-naplója változatlan.
- [ ] A kalibrációs jelenet arany-képei változatlanok.
- [ ] Új arany-referenciák: a szellem-pont köridő-hash-e mindkét kontrollpályán; a két pálya sütött mintasorának hash-e. A pályaadat módosítása viselkedésváltozás.
- [ ] A `selftest:gates` bővült a séma- és zóna-sértő mintákkal.
- [ ] A `tracks/tracks.json` és minden legacy útvonal érintetlen.
- [ ] A manifest költségvetés-ellenőrzője a pályageometriára is fut.

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| A legacy pályák léptéke bizonytalan | hibás hossz, torz arányok | a karantén a névleges hosszhoz mér; bizonytalan pálya nem lesz jelölt |
| A kereszteződő pályán a helyi keresés rossz szakaszt választ | fizikai és rangsor-hiba | szintkülönbség + folytonosság; külön tesztpálya; a W16 előtt nem kerül ki kereszteződő pálya |
| A generált geometria és a lekérdezés eltér | „lebegő" vagy „süllyedő" autó | az 1 cm-es egyezés kapu |
| A rázókő-profil túl durva a 120 Hz-es lépéshez | instabil felfüggesztés (W06) | a profil meredeksége korlátozott; a W06 manőver-tesztje visszajelez |
| A zóna-rács felbontása kevés | át nem fogott sértés | 0,5 m-es rács + pontos sokszög-metszés a határcellákon |

**Visszaállás:** a pályarendszer új modul; a W01–W04 kapui függetlenek. Hibás pályaadat a validátoron megbukik, így nem jut a játékba; a sütött adat a forrásból bármikor újraállítható.

## 11. Leadandók és Definition of Done

**Leadandók:** séma és validátorok; geometriai könyvtár; `sim/track` lekérdező felület; import-, építő- és validáló eszközök; `data/surfaces.json`; két kontrollpálya adatai és geometriája; legacy-import jelentés és jelöltek; hibakereső rétegek; `evidence/W05/`.

**Kész, ha:**

- [ ] a T-W05-01…11 lezárva, bizonyítékkal;
- [ ] QG-CODE-02, QG-RACE-01 (infrastruktúra), QG-STAB-02, W05-G1…G6 **PASS**;
- [ ] a 9. fejezet listája kipipálva;
- [ ] a `plans/README.md` állapottáblája frissítve.

## 12. Függelék

### 12.1. Típusvázlatok

```ts
interface TrackSample {
  readonly sM: number;
  readonly pos: Vec3; readonly tangent: Vec3; readonly normal: Vec3; readonly binormal: Vec3;
  readonly curvaturePerM: number;
  readonly widthLeftM: number; readonly widthRightM: number;
  readonly bankRad: number;
}

interface Projection {
  sM: number; lateralM: number; sampleIndex: number; heightAboveM: number;
}

interface SurfacePoint {
  heightM: number; normal: Vec3; surfaceId: number; wetness: number;   // wetness: 0…1 (W13)
}

interface TrackQuery {
  project(pos: Vec3, hint: number, out: Projection): void;
  surfaceAt(sM: number, lateralM: number, out: SurfacePoint): void;
  sweepWalls(from: Vec3, to: Vec3, radiusM: number, out: WallHit): boolean;
  distanceAhead(fromS: number, toS: number): number;
  gatesCrossed(prevS: number, currS: number, out: GateCrossing[]): number;
}
```

### 12.2. A három útvonal

| Útvonal | Ki használja | Mi van benne |
|---|---|---|
| Fizikai úttest | járműfizika (W06), kamera (W08) | szélesség, magasság, dőlés, felület, falak |
| Haladási vonal | versenybíró (W09), rangsor, visszahelyezés | `s`, kapuk, szektorok, rajtrács, boxutca |
| Ideális ív | AI (W09–W10), segédvonal a HUD-on | oldaleltolás, sebességprofil osztályonként |

A három külön adat; egyik változása nem írja át csendben a másikat. Az aszfalt modellje (a szem számára) a fizikai úttestből **generált**, nem fordítva.

### 12.3. Miért build-időben

A legacy futásidőben próbálta „megjavítani" az úttestre került elemeket. Az új szabály: a hibás elhelyezés **adathiba**, amelyet a build megfog, megnevez, és a tartalom készítője javít ki. Így a játékos gépén soha nem fut olyan kód, amelynek az a dolga, hogy egy épületet letoljon az útról.
