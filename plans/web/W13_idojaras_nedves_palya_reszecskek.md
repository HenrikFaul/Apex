# W13 — Időjárás, nedves pálya, részecskék

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | Web |
| Előfeltétel | W12 (képernyőtéri tükröződés, puha részecskék fogadása, profilok), W10 (gumi-hőmodell, keverékek), W05 (felület-lekérdezés, pálya-UV) |
| Érintett könyvtárak | `game/src/sim/weather/**`, `game/src/sim/track/**` (csak a felület-lekérdezés bővítése), `game/src/render/weather/**`, `game/src/render/particles/**`, `game/src/render/materials/**` (nedves aszfalt), `game/data/weather/**`, `game/tests/**` |
| Tiltott területek | a legacy; a W06 gumimodell-képletei (a nedvesség **szorzón** át hat); véletlenszám a szimulációban a seedelt folyamokon kívül |
| Kapcsolódó hibák | DEF-045 (három független nedvesség-állapot), DEF-017 (nem seedelt véletlen és mellékhatás a lépésben), DEF-029 (képkockánkénti allokáció), DEF-031 (vissza nem forduló lekapcsolás) |
| Kapcsolódó kapuk | QG-PERF-01 (legrosszabb eset), QG-HAND-02 nedves változata, QG-SIM-01, QG-STAB-02; sprintkapuk: W13-G1…G7 |
| Átvett elemek | a legacy kerékpermet-hangolásának arányai (köd- és cseppréteg, sebességfüggő kibocsátás) és a száradás gondolata — képlet és kód nélkül |
| Közös szabályok | `plans/KOZOS_ALAP.md`, `plans/SPRINT_TERKEP.md` W13 szakasza; a kézikönyv 9.3 pontja |

## 1. Cél és eredmény

**Cél:** az eső **egyszerre** hasson a képre és a tapadásra, **egyetlen közös forrásból**. Ahol a pálya vizesnek látszik, ott csúszik is; ahol száradó ív látszik, ott jobb a tapadás. A permet, a köd és a füst a szimuláció valós állapotából születik, és nem veszi el a kilátást úgy, hogy a játék vezethetetlenné váljon.

**Mérhető eredmények:**

1. A megjelenített nedvesség-maszk és a fizikai tapadás ugyanabból a mezőből származik: ezer véletlen ponton mintavételezve a kettő egyezik (W13-G1).
2. A keverékek sorrendje a vízmennyiséggel helyesen fordul át: szárazon a slick, nyirkos pályán az átmeneti, álló vízben az esőgumi a leggyorsabb (W13-G2).
3. Eső után a mezőny száradó ívet „vezet be", és a köridők ennek megfelelően javulnak (W13-G3).
4. A legrosszabb eset — teljes mezőny, erős eső, éjszaka — a képkockaidő-költségvetésen belül marad D-REF és M-REF gépen (QG-PERF-01).
5. Erős esőben, mezőnyben haladva is olvasható az út és az előttünk haladó autó (W13-G5).
6. Az időjárás-átmenetek determinisztikusak: ugyanaz a forgatókönyv és seed bitre azonos futamot ad (QG-SIM-01).

**Nem cél:** hó és jég (a legacy csak látványként ismerte; ADR-rel halasztva); villámlás; a hangok (W18 — a kampók elkészülnek); a hős-pálya végleges nedves éjszakai látványa (W15 — itt a rendszer készül el a kontrollpályán).

## 2. Kiinduló állapot

A legacy-ben a nedvesség **három, egymástól független állapot**, ezért a látvány és a tapadás szétcsúszik:

- **A fizika egy kétállású kapcsolót lát.** A tapadás az egész pályán egyszerre vált: [index.html:4586] `const wet = weather.wet > 0;` és [index.html:4587] `let m = spec.grip * (wet ? comp.wet * weather.grip : comp.grip);`. Nincs helyfüggés, nincs száradó ív, nincs tócsa.
- **A permet saját nedvesség-állapotot vezet,** amely a fizikától függetlenül nő és csökken: [index.html:37802] `if (raining) spray27State.wetness = Math.min(1, spray27State.wetness + dt * 0.25);`.
- **A tükröződés külön síktükör,** amely a teljes pályaszalagot tükrözővé teszi, és terheléskor véglegesen kikapcsol: [index.html:21841] `const reflRT=new THREE.WebGLRenderTarget(512,256,{type:THREE.HalfFloatType});`, a leírása szerint [index.html:21840] `Teljesítmény-őr: low minőségen és FPS-visszalépés után kikapcsol. */`, a kikapcsolás pedig nem áll vissza: [index.html:44558] `if(bloomPass)bloomPass.enabled=false;reflDisabled=true;cinematicLow=true;` (DEF-031, DEF-045).

További megfigyelések:

- Az időjárás egy beállítás-sztring, amelyet a kód 49 helyen hasonlít össze közvetlenül; az alkalmazása egyetlen hosszú függvény, amely kézzel írja át a fényeket és az ég színeit: [index.html:38471] `function applyWeather(){`.
- A részecskék CPU-n futó készletek ([index.html:37535] `class Particles27 {`), a kibocsátás a megjelenítési ciklusból, nem seedelt véletlennel történik: [index.html:39501] `for(let i=0;i<3;i++)flame.emit(p.pos.x-fwd.x*2.4+(Math.random()-.5)*.6,p.pos.y+.42`.
- Jó kiindulás viszont a permet kétrétegű felépítése (köd + csepp) és a minőség szerinti költségkeret gondolata.

**Tanulság (a kézikönyv 9.3 pontja):** a nedves pálya nem „mindenhol tükör". A víz ott áll meg, ahol a pálya geometriája engedi; a száradó ív a mezőny munkája; a permet a keréktől indul és a sebességgel nő.

## 3. Hatókör

**Benne van:** időjárás-szolgáltatás forgatókönyvekkel; nedvességmező (vízfilm-mélység rácson) esővel, lefolyással, párolgással, a kerekek szárító hatásával, fedett szakaszokkal; fizikai kimenet (tapadás-szorzó, vízen futás, tócsa-ellenállás, gumihűtés); megjelenítési kimenet (nedvesség-textúra); nedves aszfalt és tócsák árnyalása; GPU-részecske-mag költségkerettel; eső, szélvédő-cseppek és ablaktörlő; kerékpermet és köd; gumifüst, por, kavics, szikra; a látvány időjárás-átmenetei; AI- és stratégia-kampók; láthatósági próba; a legrosszabb eset mérése.

**Nincs benne:** hó; hangok (W18); a HUD időjárás-előrejelzése (W17 — az adat elkészül).

## 4. Műszaki specifikáció

### 4.1. Egy forrás, két kimenet

```
időjárás-forgatókönyv + seed
        │
        ▼
 sim/weather: eső-intenzitás, szél, levegő- és pályahőmérséklet (lépésenként)
        │
        ▼
 nedvességmező: vízfilm-mélység (mm) a pálya (s, oldal) rácsán
        ├──► fizikai kimenet: surfaceAt() → tapadás-szorzó, vízen futás, ellenállás, hűtés
        └──► megjelenítési kimenet: nedvesség-textúra → aszfalt-árnyalás, permet, fodrok
```

A megjelenítés **soha** nem számol saját nedvességet; a fizika **soha** nem olvas megjelenítési állapotot. A két kimenet közti megengedett eltérés csak a textúra-feltöltés késése (≤ 250 ms) és a kvantálás.

### 4.2. Időjárás-szolgáltatás

- **Forgatókönyv** (`data/weather/<név>.json`): kulcspontok a futam idejében — eső-intenzitás (mm/óra), szélirány és -sebesség, levegő-hőmérséklet, felhőzet. A kulcspontok között sima átmenet; kis, seedelt ingadozás az „weather" véletlen-folyamból.
- **Előre beállított forgatókönyvek:** száraz; borult; tartós gyenge eső; tartós erős eső; záporral érkező front (száraz → erős eső → száradás); száradó pálya (vizes rajt, eső nélkül).
- **Előrejelzés:** a következő 5 és 15 perc várható intenzitása a HUD (W17) és a stratégia-AI (W10) számára — a forgatókönyvből, szándékos, seedelt bizonytalansággal.
- **Pályahőmérséklet:** a levegőből, a napsütésből és az esőből; a gumi-hőmodell (W10) hűlési tagja ezt használja.
- **Nedvesnek nyilvánított pálya:** ha az ideális ív átlagos vízfilmje a küszöb fölött van, a versenybíró jelzi (a DRS tiltásához, W10).

### 4.3. Nedvességmező

- **Rács:** a pálya ívhossza és oldaltávolsága mentén, 4 m × 0,75 m-es cellákkal (egy 5 km-es, 16 m széles sávnál kb. 27 500 cella); cellánként a vízfilm mélysége mm-ben (lebegőpontos tömb, kb. 110 KB).
- **Cellánkénti pályaadat** (W05 bővítés, előre számolva): lefolyási tényező (a kereszt- és hosszdőlésből), tócsa-kapacitás (mélypontokon nagy), fedettség (alagút, híd, tető alatt 1), felülettípus.
- **Dinamika:**

```
dh/dt = eső · (1 − fedettség)            // mm/s; 10 mm/óra ≈ 0,0028 mm/s
      − lefolyás · max(h − kapacitás, 0)  // a kapacitás fölötti víz gyorsan elfolyik
      − párolgás(T_pálya, szél) · [h > 0]
      + szomszéd-áramlás a dőlés irányában (egyszerűsített, tömegőrző)
kerékáthaladás: h ← h · (1 − k_kerék(gumi)) az érintett cellá(k)ban
```

- **Frissítés:** az eső, lefolyás és párolgás szeletelve, rögzített sorrendben — lépésenként a cellák 1/16-a (teljes kör 16 lépésenként, azaz 7,5 Hz); a kerékáthaladás azonnal, lépésenként (20 autónál 80 cella-módosítás). A sorrend és a számítás determinisztikus.
- **Száradó ív:** a kerekek a saját nyomukban csökkentik a vizet; a hatás az esőgumin nagyobb (több vizet szorít ki). Eső nélkül így az ideális ív előbb szárad fel.
- **Gumis ív nedvesen:** a W11 gumicsík-maszkja alatt nedvesen kis tapadás-levonás (alapérték 3%, adat) — a vizes pályán a „nedves ív" nem azonos a szárazzal.

### 4.4. Fizikai kimenet

A W05 `surfaceAt()` válasza kibővül a vízfilm-mélységgel; a W06 gumimodell csúcstapadása megkapja a `μ_víz` szorzót.

**Tapadás–nedvesség tábla** (kiinduló értékek, a száraz slickhez viszonyítva; köztük lineáris interpoláció):

| Vízfilm | Slick | Átmeneti | Esőgumi |
|---|---|---|---|
| 0 mm (száraz) | 1,00 | 0,90 | 0,82 |
| 0,1 mm (nyirkos) | 0,85 | 0,88 | 0,80 |
| 0,5 mm (nedves) | 0,62 | 0,80 | 0,78 |
| 1,0 mm | 0,48 | 0,72 | 0,76 |
| 2,0 mm | 0,38 | 0,60 | 0,72 |
| 4,0 mm (tócsa) | 0,25 | 0,45 | 0,62 |

Keresztezési pontok: slick ↔ átmeneti kb. 0,08 mm-nél; átmeneti ↔ esőgumi kb. 0,7 mm-nél. Szárazon az átmeneti és az esőgumi túlmelegszik (a W10 hőmodellje szerint), ami a táblán felül is büntet.

**Vízen futás:** a gumi adott sebességnél legfeljebb `h_krit(v) = h₀ · (v₀ / v)²` vízfilmet tud kiszorítani (slick: `h₀` = 0,6 mm 100 km/h-nál; esőgumi: 6 mm 100 km/h-nál). Ha `h > h_krit`, a tapadás további `h_krit / h` szorzót kap (alsó korlát 0,15). A hatás kerekenként külön érvényesül — féloldalas tócsa elrántja az autót.

**Tócsa-ellenállás:** a vízfilm mélységével és a sebesség négyzetével arányos fékezőerő kerekenként.

**Hűtés:** a víz növeli a gumi futófelületének hőleadását (a W10 hőmodell hűlési tagján át).

**Festés és rázókő:** nedvesen külön, kisebb szorzó (a felülettípus adata).

### 4.5. Megjelenítési kimenet és a nedves aszfalt

- **Nedvesség-textúra:** a rácsból feltöltött kétcsatornás textúra (nedvesség 0–1; vízmélység a tócsákhoz); frissítés részletekben, legfeljebb 5 Hz-en, képkockánként ≤ 0,2 ms feltöltési költséggel; az aszfalt a pálya-UV-n (W05, W11) mintavételezi.
- **Nedves aszfalt** (a W11 anyagának bemenetein):
  - nyirkos: az alapszín sötétedik (legfeljebb 35%-kal), az érdesség csökken (0,8 → 0,35), a mikroszerkezet megmarad;
  - vízfilm: az érdesség tovább csökken (→ 0,1), a normáltérkép a mélységgel arányosan kisimul;
  - tócsa: sík vízfelület, érdesség 0,03, esőben fodrozódó normál-animációval; a tükörkép a képernyőtéri tükröződésből és a szondákból (W12, W11) jön.
- **„Nem mindenhol tükör":** közepes esőben a tükrözően sima (érdesség < 0,15) útfelület a látható útfelület 10–45%-a legyen — a többi nyirkos, szórt fényű. Ez mért mutató (W13-G7).
- Alacsony és mobil profilon (ahol nincs képernyőtéri tükröződés) a tócsa a szondából tükröz; a nedvesítés (sötétedés, érdesség) minden profilon megvan.

### 4.6. Részecske-mag

- **Elv:** a részecskék kizárólag a megjelenítés részei; a szimulációból csak olvasnak (kerék-érintkezési pontok, csúszás, vízmélység, sebesség), és **soha nem hatnak vissza**. A kibocsátás a megjelenítési oldal saját, kibocsátónként seedelt véletlen-folyamából dolgozik (`Math.random()` tilos).
- **Megvalósítás:** példányosított, kamera felé forduló lapok; a mozgás a csúcs-árnyalóban analitikusan számolódik a születési adatokból (`p = p₀ + v₀·t + ½·g·t²`, légellenállás közelítéssel), így a CPU csak születési rekordokat ír egy gyűrűs pufferbe. Ha a választott megjelenítési út (W03 ADR) számítási árnyalót ad, a nagy darabszámú effektek (eső) oda kerülhetnek.
- **Rajzolás:** puha mélység-átmenet a jelenettel; a nagy, áttetsző ködlapok fél felbontású pufferbe, éltartó felskálázással; rendezés kibocsátónként durván (hátulról előre), rétegen belül rendezés nélküli keveréssel.
- **Költségkeret profilonként:**

| Profil | Élő részecske összesen | Permet autónként (közeli) | Esőcsík |
|---|---|---|---|
| Ultra / magas | 60 000 | 1 500 | 12 000 |
| Közepes | 30 000 | 800 | 8 000 |
| Alacsony | 12 000 | 300 | 4 000 |
| Mobil | 6 000 | 150 | 2 000 |

- **Elosztó:** a keretet prioritás (a játékos autója, majd a kamerához közeli autók) és távolság szerint osztja ki; a keret elfogyásakor a távoli kibocsátók ritkulnak — a keretet **semmi nem lépheti túl**.
- **Túlrajzolás-korlát:** a kép középső felében a részecskékből származó átlagos túlrajzolás ≤ 4 réteg (mobil: ≤ 2); hibakereső nézet méri.

### 4.7. Effektek

| Effekt | Forrás (szimulációs adat) | Megjelenés |
|---|---|---|
| Eső | intenzitás, szél | a kamerát követő térfogatban hulló csíkok; **fedettség-térkép** (felülről készített mélységkép) alapján tető, híd, alagút alatt nem esik |
| Szélvédő-cseppek | intenzitás, sebesség, belső nézet | cseppek és lefolyás a szélvédő anyagán; az ablaktörlő söprése törli a maszkot; ≤ 0,4 ms |
| Kerékpermet | kerekenként: vízmélység × keréksebesség | az érintkezési pontról induló cseppek + hátrafelé terülő ködfelhő; a kibocsátás a vízmélységgel és a sebességgel nő, száraz cellán nulla |
| Köd a mezőny mögött | az autók permetének összege | nagy, puha lapok a fél felbontású pufferben, szigorú kerettel |
| Gumifüst | csúszási teljesítmény a küszöb fölött (W06), blokkoló kerék | a kerék mögül induló, szélben sodródó füst; nedvesen nincs |
| Por, kavics, fű | felülettípus a kerék alatt + keréksebesség | pályán kívül felverődő por és szemcsék |
| Szikra | alváz-leérés és falérintés eseményei (W06) | rövid életű, fénylő, pattanó szikrák |
| Esőlámpa | nedvesnek nyilvánított pálya | villogó piros hátsó lámpa minden autón — a láthatóság eszköze |

### 4.8. Láthatóság

- **Próbajelenet:** egyenes szakasz kontraszt-célokkal 20, 40, 60, 80 és 100 m-en; erős eső; a játékos (a) egyedül, (b) egy autó mögött 20 m-rel, (c) a teljes mezőny mögött halad 180 km/h-val.
- **Mérőszám:** a célok és a hátterük közti kontraszt a végső képen; a legtávolabbi cél, amelynek kontrasztja ≥ 0,15, az „olvashatósági távolság".
- **Követelmény:** (a) ≥ 100 m, (b) ≥ 60 m, (c) ≥ 40 m nappal; éjszaka világítással ≥ 30 m a legrosszabb esetben; az előttünk haladó autó esőlámpája mindig azonosítható. Ha a permet ezt sérti, a köd sűrűségét kell hangolni — a kézikönyv szerint a köd mélységet ad, nem takar.
- A belső nézetben a permet sűrűsége külön szorzót kap (a szélvédő-effekt és az ablaktörlő adja az élményt, nem a teljes takarás).

### 4.9. Látvány-átmenetek, éjszaka és eső

- **Preset-keverés:** a felhőzet és az eső szerint a W11 preset-párjai (pl. tiszta nappal ↔ borult) között folytonos keverés: két előszűrt környezeti térkép és a nap erejének keverése, az expozíció követésével; a váltás percek alatt zajlik, ugrás nélkül.
- **Éjszaka + eső:** a pályalámpák és a fényszórók tükörképe a nedves aszfalton a képernyőtéri tükröződésből és a szondákból; a permetben a fényszórók szóródása korlátos (nincs kiégő fehér fal); az aszfalt a sötét zónákban is olvasható marad (a W11 követelménye nedvesen is érvényes).

### 4.10. Kampók más rendszerek felé

- **AI (W09, W10):** a sebességprofil szektoronként a tapadás-szorzó négyzetgyökével skálázódik, az ideális ív menti mezőből számolva (szektoronként legfeljebb körönként egyszer); rossz láthatóságnál nagyobb követési távolság és kisebb előzési kockázatvállalás.
- **Stratégia (W10):** gumiváltás kiváltása az előrejelzésből és a mért vízfilmből a keresztezési pontok szerint.
- **Hang (W18):** eső-intenzitás, permet- és tócsa-események.
- **HUD (W17):** intenzitás, pályanedvesség-szint, előrejelzés.

### 4.11. Költségvetés

| Elem | D-REF (magas) | M-REF (mobil) |
|---|---|---|
| Időjárás + nedvességmező lépésenként (CPU) | ≤ 40 µs | ≤ 100 µs |
| Nedvesség-textúra feltöltése | ≤ 0,2 ms / képkocka | ≤ 0,3 ms |
| Részecskék (CPU: születési rekordok) | ≤ 0,3 ms | ≤ 0,5 ms |
| Részecskék és köd (GPU) | ≤ 1,5 ms | ≤ 2,5 ms |
| Képernyőtéri tükröződés nedvesen (W12) | ≤ 1,2 ms | — |
| Szélvédő-effekt | ≤ 0,4 ms | ≤ 0,5 ms |
| Teljes képkocka a legrosszabb esetben | p95 ≤ 16,7 ms | p95 ≤ 33,3 ms |

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. Egy nedvességforrás van; a megjelenítés nem számol saját nedvességet. A részecskék nem hatnak a szimulációra. A W06 képletei nem módosulnak: a víz szorzón át hat, száraz forgatókönyvben minden szorzó pontosan 1.

**T-W13-01 — Időjárás-szolgáltatás és forgatókönyvek**
Cél: 4.2. Lépések: forgatókönyv-séma és a hat előre beállított forgatókönyv; lépésenkénti állapot; seedelt ingadozás; előrejelzés; pályahőmérséklet; „nedves pálya" jelzés. Elfogadás: egységtesztek az átmenetekre; azonos seed → azonos idősor; a száraz forgatókönyv állapota állandó.

**T-W13-02 — Nedvességmező**
Cél: 4.3. Lépések: rács és cellaadatok előállítása a pályaadatból (build-lépés); dinamika; szeletelt, determinisztikus frissítés; kerékáthaladás; fedettség. Elfogadás: tömegmérleg-teszt (eső − lefolyás − párolgás − kiszorítás = változás, 1%-on belül); a fedett cellák szárazak maradnak; W13-G3.

**T-W13-03 — Fizikai kimenet**
Cél: 4.4. Lépések: a `surfaceAt()` bővítése; tapadás-tábla adatként; vízen futás; tócsa-ellenállás; hűtés-kampó; festés és rázókő nedves szorzói. Elfogadás: W13-G2; QG-HAND-02 nedves változata; SC-NEUTRAL (W10) száraz forgatókönyvvel bitre változatlan.

**T-W13-04 — Megjelenítési kimenet**
Cél: 4.5 első pontja. Lépések: textúra-formátum; részleges feltöltés ütemezve; a késés mérése. Elfogadás: W13-G1; a feltöltés költsége a kereten belül.

**T-W13-05 — Nedves aszfalt, tócsák, fodrok**
Cél: 4.5 többi pontja. Lépések: a W11 aszfalt nedvesség-bemeneteinek bekötése; három állapot (nyirkos, vízfilm, tócsa); fodor-animáció; szonda-tartalék alacsony profilon. Elfogadás: arany-képek a kalibrációs jelenet nedvesség-lépcsőjén (0; 0,1; 0,5; 2; 4 mm); W13-G7.

**T-W13-06 — Részecske-mag**
Cél: 4.6. Lépések: gyűrűs puffer és példányosított rajzolás; analitikus mozgás; puha átmenet; fél felbontású ködpuffer; elosztó prioritással; túlrajzolás-nézet. Elfogadás: W13-G4; képkockánként nulla allokáció.

**T-W13-07 — Eső, fedettség-térkép, szélvédő**
Cél: 4.7 első két sora. Lépések: kamerát követő esőtérfogat; fedettség-térkép készítése betöltéskor; szélvédő-cseppek és ablaktörlő a belső nézetben. Elfogadás: W13-G6; a szélvédő-effekt költsége a kereten belül.

**T-W13-08 — Kerékpermet és köd**
Cél: 4.7 harmadik és negyedik sora. Lépések: kibocsátás kerekenként a vízmélységből és keréksebességből; csepp- és ködréteg; a mezőny mögötti köd összevonása; esőlámpa. Elfogadás: száraz cellán nulla kibocsátás; a száradó íven haladó autó permete mérhetően kisebb.

**T-W13-09 — Gumifüst, por, kavics, szikra**
Cél: 4.7 többi sora. Lépések: kibocsátók a W06 eseményeire és a csúszási teljesítményre; felületfüggő por. Elfogadás: M-BRAKE blokkoló kerékkel füstöt ad, blokkolásgátlóval nem; a kavicságyban por, az aszfalton nem.

**T-W13-10 — Látvány-átmenetek, éjszaka és eső**
Cél: 4.9. Lépések: preset-keverés két környezeti térképpel; expozíció-követés; fényszóró-szóródás korlátja. Elfogadás: a „záporral érkező front" forgatókönyv végigjátszva — nincs fényerő-ugrás (a képkockák közti átlagfényesség-változás a küszöb alatt).

**T-W13-11 — Kampók, láthatósági próba, legrosszabb eset**
Cél: 4.8, 4.10 és a kapuk bizonyítékai. Lépések: AI-profil skálázása; stratégia-kiváltók; próbajelenet és kontraszt-mérő; legrosszabb eset mérése (20 autó, erős eső, éjszakai preset) D-REF és M-REF gépen. Elfogadás: W13-G5, QG-PERF-01, QG-SIM-01.

## 6. Kódminőségi elvárások

- A `sim/weather` tiszta, determinisztikus modul; megjelenítő nélkül fut és tesztelhető.
- Egyetlen helyen dől el, mi számít „nedvesnek": a mező lekérdezésén. Időjárás-sztring összehasonlítása a kódban tilos (a legacy 49 ilyen helye a tanulság).
- A tapadás-tábla, a vízen futás paraméterei, a kibocsátási görbék és a költségkeretek adatok, mértékegységgel.
- A részecske-kibocsátók nem tartanak hivatkozást szimulációs objektumokra — a pillanatképből olvasnak.
- A forró útvonalakon nincs allokáció; a pufferek erőforrás-hatókörön át jönnek létre (W02).
- Lefedettség a `sim/weather` alatt ≥ 85% sor, ≥ 75% ág.

## 7. Tesztterv

**1. Statikus:** típus, lint; forgatókönyv- és tábla-sémák; a `sim/weather` nem importál megjelenítést.

**2. Egységtesztek**
- Forgatókönyv: kulcspontok közti átmenet; ingadozás korlátja; előrejelzés.
- Mező: tömegmérleg; lefolyás a kapacitás fölött; párolgás nulla száraz cellán; kerékáthaladás; fedettség; a szeletelt frissítés eredménye megegyezik a teljes frissítésével (tűrésen belül).
- Tapadás-tábla: interpoláció; monotonitás keverékenként; a keresztezési pontok helye.
- Vízen futás: a kritikus mélység a sebességgel; alsó korlát; kerekenkénti hatás.
- Elosztó: a keret soha nem lépődik túl; prioritás-sorrend; ritkítás.
- Kontraszt-mérő: szintetikus képen ismert érték.

**3. Determinisztikus szcenáriók**
- SC-WET-BRAKE: 200 → 0 km/h esőgumin 1,0 mm vízfilmen; ugyanez slicken.
- SC-WET-COMPOUNDS: négy vízszint × három keverék köridői.
- SC-DRYLINE: 20 autó, 10 kör, vizes pálya eső nélkül — a mező és a köridők alakulása.
- SC-FRONT: a „záporral érkező front" 15 körön — az AI gumit vált, 0 beragadt autó.
- SC-AQUA: féloldalas tócsa 220 km/h-nál — az autó mérhetően elhúz, de a stabilitás-segéddel uralható.
- SC-WET-DET: három futás és 30/60/144 FPS — azonos hash.
- SC-NEUTRAL (W10): száraz forgatókönyvvel bitre változatlan.

**4. Integráció:** forgatókönyv-váltás futam közben; a nedvesség-textúra késése; pályaváltás utáni tiszta mező.

**5. Böngészős füstteszt (CI, funkcionális):** minden forgatókönyv elindul; a kép nem fekete; konzolhiba nincs; a részecske-keret betartva.

**6. Képernyős és teljesítményteszt (D-REF, M-REF)**
- Arany-képek: nedvesség-lépcső; tócsa tükörképpel; permet egy autó mögött rögzített seeddel.
- Láthatósági próba (a), (b), (c) nappal és éjszaka.
- Legrosszabb eset: 20 autó, erős eső, éjszakai preset — lépésenkénti időmérés; túlrajzolás-mérés.
- Fedett szakasz: híd alatt nincs eső és nincs nedvesedés.

**7. Kézi próba (a tulaj):** öt kör a „záporral érkező front" forgatókönyvvel billentyűvel és kontrollerrel: érezhető-e a tapadás változása ott, ahol a pálya vizesnek látszik; látszik-e és érződik-e a száradó ív; a permetben vezethető-e a játék; megjegyzések a „világítás" és a „környezeti identitás" tengelyhez.

## 8. QA-kapuk

**Belépési kapuk:** W12 és W10 kilépési kapui.

**Kilépési kapuk:**

| Kapu | Mérőszám | Küszöb | Mérés | Bizonyíték |
|---|---|---|---|---|
| QG-PERF-01 (legrosszabb eset) | képkockaidő: 20 autó, erős eső, éjszakai preset | D-REF p95 ≤ 16,7 ms, p99 ≤ 25 ms; M-REF p95 ≤ 33,3 ms, p99 ≤ 50 ms | teljesítmény-harness | `evidence/W13/QG-PERF-01/` |
| QG-HAND-02 (nedves) | GT3 fékút 200 → 0 km/h, 1,0 mm vízfilm | esőgumin 125–155 m; slicken legalább 35%-kal hosszabb, mint esőgumin | SC-WET-BRAKE | `evidence/W13/QG-HAND-02-wet/` |
| QG-SIM-01 | SC-WET-DET hash | bitre azonos | `npm run gate -- QG-SIM-01` | `evidence/W13/QG-SIM-01/` |
| QG-STAB-02 | fekete/jelző pixelek esőben, éjszaka, minden kameramódban | ≤ 2% / képkocka (belső nézetben a szélvédő-maszkon belül); jelző 0% | körbejáró harness | `evidence/W13/QG-STAB-02/` |
| W13-G1 | egy forrás | 1000 véletlen ponton a textúra és a fizikai lekérdezés eltérése ≤ 1 kvantálási lépés (a feltöltési késés után) | integrációs teszt | `evidence/W13/W13-G1/` |
| W13-G2 | keverék-sorrend | szárazon slick, 0,3 mm-en átmeneti, 1,5 mm-en esőgumi a leggyorsabb | SC-WET-COMPOUNDS | `evidence/W13/W13-G2/` |
| W13-G3 | száradó ív | 10 kör után az ív celláiban ≥ 60%-kal kevesebb víz, mint mellette; a köridők monoton javulnak | SC-DRYLINE | `evidence/W13/W13-G3/` |
| W13-G4 | részecske-keret | a darabszám soha nem lépi túl a keretet; túlrajzolás ≤ 4 réteg (mobil ≤ 2); 0 allokáció / képkocka | mérő-nézet + teszt | `evidence/W13/W13-G4/` |
| W13-G5 | láthatóság | olvashatósági távolság: (a) ≥ 100 m, (b) ≥ 60 m, (c) ≥ 40 m nappal; éjszaka ≥ 30 m | kontraszt-mérő, D-REF | `evidence/W13/W13-G5/` |
| W13-G6 | fedett szakasz | fedett cellában nincs esőrészecske és nincs nedvesedés | szcenárió + kép | `evidence/W13/W13-G6/` |
| W13-G7 | „nem mindenhol tükör" | közepes esőben a tükrözően sima útfelület aránya 10–45% | képelemző szkript | `evidence/W13/W13-G7/` |

## 9. Nulla-regresszió ellenőrzőlista

- [ ] W01–W12 kapui újrafuttatva PASS.
- [ ] **Száraz forgatókönyvben minden korábbi arany-referencia bitre változatlan:** a W06 manőverei, a W07 próbái, a W09 és W10 futamnapló-hash-ei (SC-NEUTRAL).
- [ ] A száraz arany-képek (W11, W12) változatlanok.
- [ ] A QG-STAB-03 (kamera-invariáns) esőben is PASS; a permet nem befolyásolja a kamerát.
- [ ] A QG-MEM-02 forgatókönyv- és pályaváltásra PASS (a részecske-pufferek és a mező felszabadulnak).
- [ ] Új arany-referenciák: SC-WET-BRAKE, SC-WET-COMPOUNDS, SC-DRYLINE eredményei; nedves arany-képek.
- [ ] A pályaadat-séma bővítése (lefolyás, kapacitás, fedettség) verzióemeléssel és migrációs megjegyzéssel; a kontrollpályák újravalidálva.
- [ ] A `selftest:gates` bővült: időjárás-sztring összehasonlítása; `Math.random()` a részecske-kódban; megjelenítési oldali nedvesség-állapot.
- [ ] A legacy tiltott útvonalai érintetlenek.

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| A permet és a köd túlrajzolása mobilon | QG-PERF bukás | fél felbontású puffer; szigorú keret; a távoli kibocsátók ritkítása |
| A permet elveszi a kilátást | vezethetetlen esős futam | W13-G5 mint kapu; belső nézetben külön sűrűség-szorzó; esőlámpa |
| A vízen futás igazságtalannak érződik | játékos-panasz | a tócsák láthatók (ugyanaz a mező); a stabilitás-segéd kezeli; a szabálycsomagban enyhíthető |
| A nedvességmező rácsa durva | lépcsős átmenet a képen | a textúra szűrt mintavételezése; az aszfalt-anyag zajjal bontja a határt |
| A tapadás-tábla hangolása hosszadalmas | elhúzódó sprint | a keresztezési pontok mint cél; a szcenáriók automatikusan mérik |
| A preset-keverés költsége | képkockaidő-többlet | a keverés csak átmenet alatt aktív; előtte és utána egy környezeti térkép |

**Visszaállás:** az időjárás forgatókönyv-adat; a „száraz" forgatókönyv a teljes rendszert semlegesíti (tesztelt, támogatott konfiguráció). Hibás effekt a profil részecske-keretének nullázásával kivehető, amíg a javítás elkészül — ilyenkor a kapcsolódó kapu HOLD.

## 11. Leadandók és Definition of Done

**Leadandók:** `sim/weather` szolgáltatás és mező; a `surfaceAt()` bővítése; tapadás- és vízen futás-adatok; forgatókönyv-fájlok; nedvesség-textúra és nedves aszfalt; részecske-mag és effektek; fedettség-térkép; szélvédő-effekt; preset-keverés; AI- és stratégia-kampók; láthatósági próbajelenet és kontraszt-mérő; nedves szcenáriók; `evidence/W13/`.

**Kész, ha:**

- [ ] a T-W13-01…11 lezárva, bizonyítékkal;
- [ ] QG-HAND-02 (nedves), QG-SIM-01, W13-G1…G4, W13-G6 **PASS**;
- [ ] QG-PERF-01 (legrosszabb eset), QG-STAB-02, W13-G5, W13-G7 PASS a tulaj D-REF/M-REF mérésével, vagy dokumentáltan NOT RUN és a sprint HOLD;
- [ ] a 9. fejezet listája kipipálva;
- [ ] a `plans/README.md` állapottáblája frissítve.

## 12. Függelék

### 12.1. Típusvázlatok

```ts
interface WeatherState {
  readonly rainMmPerHour: number;
  readonly windDir: Vec3; readonly windMps: number;
  readonly airTempC: number; readonly trackTempC: number;
  readonly cloudCover: number;            // 0…1
  readonly declaredWet: boolean;
}

interface WetnessField {
  /** Vízfilm-mélység mm-ben az (s, oldal) pontban. */
  depthAt(sM: number, lateralM: number): number;
  step(weather: WeatherState, stepIndex: number, stepDtSec: number): void;
  wheelPass(sM: number, lateralM: number, tireDisplacement: number): void;
}

interface SurfaceSample {                 // a W05 válaszának bővítése
  readonly material: SurfaceMaterialId;
  readonly waterDepthMm: number;
  readonly gripScale: number;             // felület × víz
}

interface EmitterBudget { readonly maxLive: number; readonly perCarNear: number; readonly rainStreaks: number; }
```

### 12.2. A nedves fékút levezetése

Szárazon a GT3 200 km/h-ról (55,6 m/s) kb. 100 m alatt áll meg, ami átlagosan 15,4 m/s² lassulás. Esőgumin 1,0 mm vízfilmen a tapadás a száraz slick 76%-a; a leszorítóerő és a légellenállás hozzájárulása változatlan, ezért az átlagos lassulás kb. 11–12 m/s². A fékút így `55,6² / (2 · 11,5) ≈ 134 m`; a kapu sávja 125–155 m. Slicken ugyanitt a tapadás 48%, a fékút 190 m fölött van — a kapu második feltétele ezt az arányt rögzíti.

### 12.3. A legacy megfelelői

| Legacy megoldás | Új megoldás |
|---|---|
| kétállású „vizes" kapcsoló az egész pályára | helyfüggő vízfilm-mező |
| külön nedvesség-állapot a permetnek | egy forrás, két kimenet |
| teljes pályás síktükör, amely terheléskor kikapcsol | érdesség-alapú nedvesítés, tócsák képernyőtéri tükörképpel és szonda-tartalékkal |
| időjárás-sztring 49 összehasonlítással | időjárás-szolgáltatás forgatókönyv-adatból |
| CPU-részecskék nem seedelt véletlennel | GPU-részecskék kerettel, megjelenítési oldali seedelt folyammal |
| a fények kézi átírása időjárás-váltáskor | preset-keverés a kalibrált világítási adatokból |
