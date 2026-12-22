# W13 — Időjárás, nedves pálya, részecskék

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | Web |
| Előfeltétel | W12 (képernyőtéri tükröződés, a részecskék helye a láncban, profilok, köd-presetek), W11 (az aszfalt nedvesség-bemenetei, preset-keverés, érdesség-nézet), W10 (keverékek, a hőmodell környezeti bemenete, módosító-összeállító, stratégia-kiváltó), W06 (4.13 csatlakozási pontok), W05 (`surfaceAt()` nedvesség-mezői, `data/surfaces.json`, pálya-UV) |
| Érintett könyvtárak | `game/src/sim/weather/**`, `game/src/sim/track/**` (csak a `wetness` és a `waterDepthMm` értékadása, cellaadat), `game/src/sim/vehicle/**` (csak a W10 módosító-összeállítója: víz-tényező, `wheelDragN`), `game/src/sim/ai/**` (csak a célsebesség víz-tényezője és a stratégia időjárás-küszöbei), `game/src/render/weather/**`, `game/src/render/particles/**`, `game/src/render/materials/**` (nedves aszfalt), `game/src/render/lighting/**` (preset-keverés súlya), `game/src/game/**` (bekötés), `game/data/weather/**`, `game/data/tires/**` (víz-tábla), `game/data/input-profiles/assists.json` (nedves sor), `game/data/tracks/**` (`drainage` blokk), `game/schemas/**`, `game/tools/track/**` (cellaadat), `game/tools/gates.json`, `game/tests/**`, `game/evidence/W13/**` |
| Tiltott területek | a legacy (alapvonal: `699b8be`); a W06 gumimodellje és a W10 hőképlete (a víz a kész **szorzókon, többleteken és környezeti bemeneten** át hat); a `surfaceAt()` aláírása és mezői; véletlenszám a szimulációban a seedelt folyamokon kívül |
| Kapcsolódó hibák | DEF-045 (három független nedvesség-állapot), DEF-017 (nem seedelt véletlen és mellékhatás a lépésben), DEF-029 (képkockánkénti allokáció), DEF-046 (nem véges anyag- vagy shader-paraméter) |
| Kapcsolódó kapuk | QG-PERF-01 (legrosszabb eset), QG-HAND-02 nedves változata, QG-SIM-01, QG-STAB-02, QG-STAB-04, QG-CODE-02; külön is újrafuttatva: QG-STAB-03, QG-MEM-02; sprintkapuk: W13-G1…G7 |
| Átvett elemek | RE-021 (kerékpermet két rétege, a kibocsátás 8 és 55 m/s közötti növekedése, minőségi keret, a száradás gondolata) és RE-007 (az esős preset hangulata) — képlet és kód nélkül; RE-075 (vízállapot, részecske-keret, láthatósági próba) átadva az UE-sávnak |
| Közös szabályok | `plans/KOZOS_ALAP.md`, `plans/SPRINT_TERKEP.md` W13 szakasza; a kézikönyv 9.3 pontja |

## 1. Cél és eredmény

**Cél:** az eső **egyszerre** hasson a képre és a tapadásra, **egyetlen közös forrásból**. Ahol a pálya vizesnek látszik, ott csúszik is; ahol száradó ív látszik, ott jobb a tapadás. A permet, a köd és a füst a szimuláció valós állapotából születik, és nem veszi el a kilátást úgy, hogy a játék vezethetetlenné váljon.

**Mérhető eredmények:**

1. A megjelenített nedvesség-maszk és a fizikai tapadás ugyanabból a mezőből származik: ezer seedelt ponton mintavételezve a kettő egyezik (W13-G1).
2. A keverékek sorrendje a vízmennyiséggel helyesen fordul át: szárazon a slick, 0,3 mm-es vízfilmen az átmeneti, 1,5 mm-en az esőgumi a leggyorsabb (W13-G2).
3. Eső után a mezőny száradó ívet „vezet be", és a mezőny medián körideje ezzel együtt javul (W13-G3).
4. A legrosszabb eset — teljes mezőny, erős eső, éjszaka — mindhárom percentilisben a képkockaidő-költségvetésen belül marad D-REF, D-MIN és M-REF gépen (QG-PERF-01).
5. Erős esőben, mezőnyben haladva is olvasható az út és az előttünk haladó autó (W13-G5).
6. Az időjárás-átmenetek determinisztikusak: ugyanaz a forgatókönyv és seed bitre azonos futamot ad (QG-SIM-01).
7. A nedves anyagok és a részecskék egyetlen nem véges képpontot sem adnak, egyik profilon sem (QG-STAB-04).

**Nem cél:** hó és jég (a legacy egyetlen, 0,74-es tapadás-szorzóval és külön látványréteggel kezelte; ADR-rel halasztva); villámlás; a hangok (W18 — a kampók elkészülnek); a hős-pálya végleges nedves éjszakai látványa (W15 — itt a rendszer készül el a kontrollpályán).

## 2. Kiinduló állapot

A legacy-ben a nedvesség **három, egymástól független állapot**, ezért a látvány és a tapadás szétcsúszik (DEF-045):

- **A fizika egy kétállású kapcsolót lát.** A tapadás az egész pályán egyszerre vált: [index.html:4586] `const wet = weather.wet > 0;` és [index.html:4587] `let m = spec.grip * (wet ? comp.wet * weather.grip : comp.grip);`. A fizikában nincs helyfüggés, száradó ív és tócsa; a fokozat is elvész (a 0,65-ös érték ugyanaz, mint az 1).
- **A permet saját állapotot vezet:** [index.html:37802] `if (raining) spray27State.wetness = Math.min(1, spray27State.wetness + dt * 0.25);`, utána 125 s-os száradással ([index.html:37456] `dryRate: 0.008,`). A kibocsátást közben a fizika kapcsolója engedi ([index.html:39754] `if(wet||_ref10SgWet())emitCarSpray27(`), ezért eső után a száradó pályán nincs permet.
- **Az aszfalt árnyalása egy harmadikat:** [index.html:22089] `this.state={wet:0,dryLine:0,puddle:0};` — három szám az egész pályára, amelyből a shader száradó sávot és tócsafoltokat **rajzol**. A fizikának szánt kampója ([index.html:22270] `gripAt(latOffsetM,vMeters){`) elkészült, de semmi nem hívja. Az éjszakai preset 0,68-as nedvességet mutat ([index.html:22081] `night: {wet:.68,dryLine:.22, puddle:.72, rain:0}`), miközben a fizika szerint a pálya száraz ([index.html:4529] `night:{label:"Éjszakai endurance",grip:.97,wet:0}`): ami vizesnek látszik, ott nem csúszik.

További megfigyelések:

- **A tükörkép egyetlen vízszintes sík,** a játékos magasságában: [index.html:21904] `const planeY=(player?player.pos.y:(camera.position.y-3))-.02;`. Emelkedőn és dőlésben ezért hamis. Az erőssége esőben és éjszaka nem a nedvességből, hanem az időjárás nevéből jön; a tócsa-maszk csak ezt modulálja. Mobilon soha nem fut ([index.html:6028] `bloomOn=false;reflDisabled=true;cinematicLow=true;`), asztali gépen a terhelés-őr a második lépcsőn kikapcsolja, és terheléscsökkenéskor visszahozza.
- Az időjárás egy beállítás-sztring, amelyet a kód 49 sorban, 85 `===` művelettel hasonlít össze; az alkalmazása egyetlen hosszú függvény, amely kézzel írja át a fényeket és az ég színeit: [index.html:38471] `function applyWeather(){`.
- A részecskék CPU-n futó készletek ([index.html:37535] `class Particles27 {`). A kibocsátás egy része **magában a fizikai lépésben** (`stepPlayer`), nem seedelt véletlennel történik: [index.html:39501] `for(let i=0;i<3;i++)flame.emit(p.pos.x-fwd.x*2.4+(Math.random()-.5)*.6,p.pos.y+.42` (DEF-017): a lépésnek megjelenítési mellékhatása van.
- Jó kiindulás viszont a permet kétrétegű felépítése (köd + csepp) és a minőség szerinti költségkeret gondolata (RE-021).

**Tanulság (a kézikönyv 9.3 pontja):** a nedves pálya nem „mindenhol tükör". A víz ott áll meg, ahol a pálya geometriája engedi; a száradó ív a mezőny munkája; a permet a keréktől indul és a sebességgel nő.

**Az új váz állapota (`main`, `699b8be`, 2026-12-22).** A W01–W11 első változata él, W13-as kód nincs (`sim/weather`, `render/weather`, `render/particles` hiányzik). Állapotítélet csak a szomszéd sprintek bizonyítékából adható; a csatlakozási pontokon ma ez látszik:

- a `surfaceAt()` `wetness`-t ad, `waterDepthMm`-t még nem (W05 4.4);
- a `surfaceGrip` a `wetness` szerint már a tapadásba számolja a nedves szorzót (aszfalton 0,72). A W06 4.5 ezt megszünteti; amíg él, a víz a W13 szorzójával **kétszer** számítana (T-W13-03 első lépése);
- a stratégia és a DRS `trackWetness01` bemenete kész, de a 0,3 és a 0,65-ös keverékváltó küszöb nem a 4.4 keresztezési pontjaiból jön (T-W13-11).

## 3. Hatókör

**Benne van:** időjárás-szolgáltatás forgatókönyvekkel; nedvességmező (vízfilm-mélység rácson) esővel, lefolyással, párolgással, a kerekek szárító hatásával, fedett szakaszokkal; fizikai kimenet (tapadás-szorzó, vízen futás, tócsa-ellenállás, gumihűtés); megjelenítési kimenet (nedvesség-textúra); nedves aszfalt és tócsák árnyalása; GPU-részecske-mag költségkerettel; eső, szélvédő-cseppek és ablaktörlő; kerékpermet és köd; gumifüst, por, kavics, szikra; a látvány időjárás-átmenetei; AI- és stratégia-kampók; láthatósági próba; a legrosszabb eset mérése.

**Nincs benne:** hó; hangok (W18); a HUD időjárás-előrejelzése (W17 — az adat elkészül); a hős-autók lámpája és ablaktörlője (W14 — itt a jelzés, a maszk és a mintaautón futó változat készül el).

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

**Helye a lépésben** (W02 4.1): az 5. hely, „időjárás és felület", az AI és a segédek után, a járműfizika előtt. A kerékáthaladás ezért az **előző** lépés érintkezési pontjaiból számol; a fizika már az új mezőt látja.

**A rögzítetten nedves pályazónák** (W05: az `apex-test` nedves sávja, `wetness` 1, 1,0 mm) a W13-tól a mező **kezdőértékei**, nem külön forrás, és csak akkor, ha a forgatókönyv `useTrackWetZones` mezője igaz. A `dry` forgatókönyvben hamis: különben az `apex-test` bal sávja száraz időben is csúszna, és a W09–W10 ott futó arany futamai elromlanának. A W05 alaplekérdezése (mező nélkül) változatlan.

### 4.2. Időjárás-szolgáltatás

- **Forgatókönyv** (`data/weather/<azonosító>.json`, sémával; az azonosító validált szöveg, új forgatókönyv kódmódosítás nélkül vehető fel): kulcspontok a futam idejében — eső-intenzitás `I` (0–1; 1,0 = 60 mm/óra), szélirány és -sebesség, levegő-hőmérséklet, felhőzet (0–1) —, a kezdő vízfilm, az ingadozás amplitúdója, valamint kulcspontonként a látvány-presetek azonosítója (W11 világítás, W12 köd). A kulcspontok között `3u² − 2u³` átmenet; az ingadozás a `fork("weather")` véletlen-folyamból (W02 4.8) legfeljebb ±10% az intenzitáson.
- **Előre beállított forgatókönyvek:**

| Azonosító | Tartalom | `I` | Levegő | Kezdő vízfilm |
|---|---|---|---|---|
| `dry` | száraz, derült, szélcsend | 0 | 25 °C | 0 |
| `overcast` | borult, száraz | 0 | 20 °C | 0 |
| `damp` | tartós gyenge eső | 0,1 | 18 °C | egyensúlyi |
| `rain_medium` | tartós közepes eső | 0,5 | 16 °C | egyensúlyi |
| `rain_heavy` | tartós erős eső — a legrosszabb eset | 1,0 | 14 °C | egyensúlyi |
| `front` | záporfront: 3 perc száraz, 2 perc felfutás, 4 perc `I` = 1,0, 2 perc lecsengés, utána száradás | 0 → 1,0 → 0 | 22 → 16 °C | 0 |
| `drying` | vizes rajt, eső nélkül | 0 | 20 °C | 0,6 mm |

  Az egyensúlyi kezdőérték a 4.3 zárt alakja. Nélküle a tartós esők első percei még nyirkos pályán futnának, és a W13-G7, a QG-STAB-02 és a QG-PERF-01 nem a célállapotot mérné.
- **A `dry` semleges:** ingadozás és szél 0, levegő 25 °C, pálya 35 °C, vízhűtés 0, „nedves pálya" hamis, minden lépésben — bitre a W10 4.1 állandó környezeti bemenete. Más értékkel a W10 élő hőmodellel futó arany-referenciái (SC-STINT, SC-RACE-20x20) száraz pályán is elcsúsznának.
- **Előrejelzés:** a következő 5 és 15 perc várható intenzitása a HUD (W17) és a stratégia-AI (W10) számára, a forgatókönyvből, seedelt bizonytalansággal (kiinduló érték: 5 percre ±10% és ±30 s, 15 percre ±30% és ±120 s).
- **Pályahőmérséklet:** `dT/dt = (T_cél − T) / 300 s`, `T_cél = T_levegő + 10 °C · (1 − felhőzet) · (1 − I)`; a W10 hőmodellje ezt és a levegő-hőmérsékletet a környezeti bemenetén kapja.
- **Nedvesnek nyilvánított pálya:** az ideális ív ±1,2 m-es sávjának átlagos `wetness` értéke 0,15 fölött (0,075 mm) igazra, 0,08 alatt hamisra vált, és váltás után 30 s-ig nem fordul vissza; hiszterézis nélkül a küszöb körül villogna. Fogyasztói: a DRS tiltása (W10), az esőlámpa (4.7), a stabilitás-segéd nedves sora (4.4).

### 4.3. Nedvességmező

- **Rács:** hosszában `N_s = round(L / 4 m)` cella, a célvonalon körbefordulva; keresztben `N_o = round(átlagos úttest-szélesség / 0,75 m)` oszlop az úttest két széle között, **normalizálva** (egy 5 km-es, 16 m széles úttesten 1250 × 21 = 26 250 cella). Méterben rögzített oszlopoknál a W05 normalizált második UV-je a szélességváltásoknál elcsúszna a mezőhöz képest. Az úttesten kívül (rázókő, kifutó, boxutca) a szélső oszlop értéke érvényes. Cellánként egy 32 bites szám (mm), összesen 105 KB.
- **Mintavétel:** `h(s, oldal)` a cellaközepek közti bilineáris interpoláció, mindkét kimenetben ugyanígy. Ha a fizika a legközelebbi cellát, a kép szűrt mintát olvasna, a W13-G1 a cellahatárokon nem teljesülhetne.
- **Cellánkénti pályaadat**, build-időben számolva (`npm run track:build`): lefolyási tényező, tócsa-kapacitás, fedettség (alagút, híd, tető alatt 1). Bemenete a `track.json` lejtése, a `crossings` blokk (hidak) és egy új, nem kötelező `drainage` blokk (fedett szakaszok, mélypontok, egyenetlenség); a pályaséma 2-es verziója (W10) 3-asra nő, a régi fájl betölthető marad. A két kontrollpálya megkapja a blokkot; az `apex-test`-en egy 4 mm-es mélypont van, a bal oldalon, az ideális ívtől legalább 2 m-re.
- **Dinamika** (kiinduló értékek, adat):

```
r  = I · 60/3600 · (1 − fedettség)                            [mm/s]   I = 1,0: 0,0167 mm/s
q  = λ · max(h − kapacitás, 0)                                [mm/s]   a kapacitás fölötti víz elfolyik
p  = 0,4/3600 · clamp(1 + 0,05·(T_pálya − 20 °C); 0,2; 3) · (1 + 0,1·v_szél)    [mm/s]   párolgás, v_szél m/s
be = φ · q(a dőlés szerinti felső szomszéd),  φ = 0,3         fedett cellába 0: a vizet ott a csatorna viszi el;
                                                              vízszintes cellában az irány kifelé, az úttest széle felé
h  ← clamp(h + Δt·(r + be − q − p); 0; 8 mm)                  Δt = 16/120 s
λ  = 0,03 1/s · √max(1; e/1%)                                 e: a cella eredő lejtése (%)
kapacitás = 0,2 mm + mélypont + egyenetlenség · max(0; 1 − e/3%)      egyenetlenség: 0–1,6 mm, seedelt, build-idejű
egyensúly tartós esőben:  h_e = kapacitás + r / (λ·(1 − φ)), ha r > 0; különben 0 (fedett cella)
kerékáthaladás:  h ← h · (1 − k · Δs/ΔS)                      Δs: a kerék útja a lépésben; ΔS: a cella hossza (4 m)
k  = 0,010 esőgumi; 0,008 átmeneti; 0,004 slick               egy teljes áthaladás által kiszorított hányad
```

- **A kiszorítás a megtett úttal arányos, nem a lépésszámmal.** Lépésenként rögzített 1%-kal az álló autó két, azonos cellában lévő kereke a rajtrácson vagy a boxban 1 s alatt a víz 91%-át eltüntetné, és a lassú autó többet szárítana, mint a gyors.
- **Fedett cella soha nem nedvesedik** (W13-G6): ezért nincs beáramlás sem; az aluljáró éppen a mélyponton van, a szomszéd-áramlás oda vinné a vizet.
- **Az egyenetlenség nélkül** a kontrollpályákon nem volna tócsa (a W05 felülete lokálisan sík), a W13-G7 alsó határa pedig teljesíthetetlen. Fizikai cellaadat, nem képi zaj: ahol a tócsa látszik, ott csúszik is.
- **Ellenőrző számok** (λ = 0,03; kapacitás 0,2 mm; számpróba: 12.4): egyensúly `damp` 0,28, `rain_medium` 0,60, `rain_heavy` 0,99 mm; 20 autós mezőnyben a keréknyomban 0,25, 0,53, illetve 0,90 mm — gyenge és közepes esőben az átmeneti, erős esőben az esőgumi a gyorsabb. A `front` eső utáni szakaszában az ív kb. 6 perc alatt száradna a slick keresztezési pontjáig (0,08 mm), mellette ugyanakkor 0,18 mm marad.
- **Frissítés:** az eső, lefolyás és párolgás szeletelve, rögzített sorrendben — lépésenként a cellák 1/16-a (teljes kör 16 lépésenként, azaz 7,5 Hz); az átfolyó vizet a szomszéd cella gyűjtőtömbje kapja, és a saját szeletében írja jóvá, így a szeletek sorrendje nem számít, és a tömeg megmarad. A kerékáthaladás minden lépésben, autó- és kerékindex szerint (20 autónál 80 módosítás).
- **Hash:** az állapot-hashbe (W02 4.8) lépésenként az éppen frissített szelet kerül, így 16 lépésenként a teljes mező; a teljes mező lépésenkénti hash-elése egymaga elvinné a 4.11 keretét.
- **Száradó ív:** a kerekek a saját nyomukban csökkentik a vizet; eső nélkül így az ideális ív előbb szárad fel.
- **Gumis ív nedvesen:** a tapadás szorzója `1 − 0,03 · wetness · m`, `m = exp(−((o − o_ív(s)) / 1,2 m)²)` — a W11 gumicsík-képlete, de a pályaadat `racingLine` blokkjából számolva: a fizika nem olvas megjelenítési maszkot. A vizes pályán így a leggyorsabb ív nem azonos a szárazzal.

### 4.4. Fizikai kimenet

A W05 `surfaceAt()` két mezője a kezdettől létezik; ez a sprint **értéket ad** nekik, a sémát nem váltja: `waterDepthMm = h`, `wetness = min(1; h / 0,5 mm)`. A hatás kerekenként, a W10 módosító-összeállítóján át érkezik a W06 `VehicleModifiers` mezőibe: a `μ_víz` a `muScale` egyik tényezője, a tócsa-ellenállás a `wheelDragN`. A `surfaceId` nem változik; az UE-átváltó a `surfaceId` és a `wetness` párból képezi a saját felületnevét.

**Tapadás–nedvesség tábla** (kiinduló értékek, a száraz slickhez viszonyítva; köztük lineáris interpoláció):

| Vízfilm | Slick | Átmeneti | Esőgumi |
|---|---|---|---|
| 0 mm (száraz) | 1,00 | 0,90 | 0,82 |
| 0,1 mm (nyirkos) | 0,85 | 0,88 | 0,80 |
| 0,5 mm (nedves) | 0,62 | 0,80 | 0,78 |
| 1,0 mm | 0,48 | 0,72 | 0,76 |
| 2,0 mm | 0,38 | 0,60 | 0,72 |
| 4,0 mm (tócsa) | 0,25 | 0,45 | 0,62 |

Keresztezési pontok: slick ↔ átmeneti 0,077 mm; átmeneti ↔ esőgumi 0,67 mm. 4 mm fölött az utolsó sor érvényes. A tábla az átmeneti és az esőgumi **alaptapadását is** tartalmazza (0,90, illetve 0,82), ezért a W10 keverékadatában a kettő szorzója 1. Pontosan 1-es víz-szorzó tehát csak slicken van, `h = 0` mellett: az SC-NEUTRAL slicken fut. Szárazon az átmeneti és az esőgumi túl is melegszik (W10 4.2), ami a táblán felül büntet.

**A kerék víz-szorzója:**

```
burkolt felület (aszfalt, rázókő, beton, festés):
  μ_víz = T(keverék, h) · A(h, v) · (1 − wetness·(1 − q)) · gumis_ív          T: a fenti tábla; gumis_ív: 4.3
  q     = min(1; (nedves/száraz szorzó)_felület / (nedves/száraz szorzó)_aszfalt)      data/surfaces.json (W05)
burkolatlan (fű, kavics, homok):
  μ_víz = T(keverék, 0) · (1 + wetness·((nedves/száraz szorzó)_felület − 1))
vízen futás:
  A = 1, ha h ≤ h_krit;  különben max(0,15; h_krit/h)
  h_krit(v) = h₀ · (27,8 / max(v; 1))²  [mm],  v: a kerék érintkezési pontjának sebessége [m/s]; 27,8 m/s = 100 km/h
```

Az első változat adataival `q` rázókőn 0,83, festésen 0,77. A W06 a felület **száraz** szorzóját már alkalmazza, ezért itt csak a nedves és a száraz hányadosa szerepelhet.

**Vízen futás:** `h₀` = 0,6 mm (slick), 3 mm (átmeneti), 6 mm (esőgumi). 200 km/h-nál a kritikus vízfilm 0,15, 0,75 és 1,5 mm. A hatás kerekenként külön érvényesül — féloldalas tócsa fékezéskor elrántja az autót.

**Tócsa-ellenállás** kerekenként: `F = ½ · ρ_víz · C · b · max(0; min(h; h_krit(v)) − 0,5 mm) · v²` [N], `ρ_víz` = 1000 kg/m³, `C` = 0,75, `b` = 0,30 m, a mélység méterben. Példa: esőgumi, 4 mm, 120 km/h: ½ · 1000 · 0,75 · 0,30 · 0,0035 · 33,3² = 437 N. A `h_krit` korlát nélkül az erő a sebesség négyzetével nőne akkor is, amikor a gumi már a víz tetején fut.

**Hűtés:** a W10 környezeti bemenetének `k_víz` értéke kerekenként `30 W/K · min(1; h / 1,0 mm)`. Ellenőrzés a W10 4.2 pontjának hőbevitelével (3109 W, 45 m/s): 0,5 mm-en, 16 °C-ban a futófelület 72 °C (az átmeneti optimuma 75), 1,0 mm-en, 14 °C-ban 58 °C (az esőgumié 60), száraz pályán 104,5 °C: mindkét nedves keverék a saját víztartományában van a helyén.

**Stabilitás-segéd:** a W07 `a_ref` értéke száraz pályára szól; a nedves sorát (`assists.json`) az M-SKID adja, osztályonként, esőgumin, 1,0 mm-en. A sort a „nedves pálya" jelzés választja ki.

### 4.5. Megjelenítési kimenet és a nedves aszfalt

- **Közzététel:** a mező 24 lépésenként (5 Hz) külön, két pufferes, csak olvasható másolatba kerül; a pillanatkép (W02 4.3) csak a másolat sorszámát hordozza, mert a 105 KB lépésenkénti másolása fölösleges volna.
- **Nedvesség-textúra:** `N_s × N_o` méretű, egycsatornás, 16 bites fél-lebegőpontos, közvetlenül a mélység mm-ben (egy kvantálási lépés az érték 0,1%-a). A W11 két bemenete közül a `waterDepthMm` a szűrt minta, a `wetness` ebből, ugyanazzal a képlettel számolódik, mint a fizikában. Külön `wetness` csatorna vagy gyökös 8 bites kódolás hibás volna: a textúra lineáris szűrése a nem lineárisan kódolt értéken mást ad, mint a fizika interpolációja (0 és 2 mm-es cella között félúton 1,0 mm helyett 0,5 mm-t), 8 biten egyenletesen pedig egy lépcső 0,031 mm, a slick keresztezési pontjának 40%-a.
- **Feltöltés:** közzétételenként egyszer (52,5 KB), ≤ 0,2 ms; a legnagyobb késés 200 ms + egy képkocka (30 FPS-nél 33 ms) = 233 ms. Mintavétel a W05 normalizált második UV-jén, hosszában körbefordulva, keresztben a szélső értékre zárva.
- **Nedves aszfalt** (a W11 4.5 `wetness` és `waterDepthMm` bemenetén); az érdesség a mélység szakaszonként lineáris függvénye:

| Vízfilm | Állapot | Érdesség | Egyéb |
|---|---|---|---|
| 0 | száraz | a W11 száraz értéke | — |
| 0,5 mm | nyirkos | 0,35 | az alapszín szorzója `1 − 0,35 · wetness`; a mikroszerkezet megmarad |
| 2,0 mm | vízfilm | 0,10 | a normáltérkép a mélységgel arányosan kisimul |
| ≥ 3,0 mm | tócsa | 0,05 | sík vízfelület, esőben fodrozódó normál-animációval |

  A 0,05 a W11 legkisebb megengedett érdessége (túlcsordulás-korlát, W11 4.1); kisebb érték a validátoron megbukna. A tükörkép a képernyőtéri tükröződésből (W12 4.4) és a szondákból (W11 4.2) jön.
- **„Nem mindenhol tükör":** `rain_medium` alatt a tükrözően sima (érdesség < 0,15, azaz 1,7 mm-nél mélyebb vízfilmű) útfelület a látható útfelület 10–45%-a legyen — a többi nyirkos, szórt fényű. Ez mért mutató (W13-G7). A sík cella egyensúlya (0,6 mm) 0,33-as érdességet ad; tükrözni csak az 1,3 mm-nél nagyobb kapacitású cella fog. Az arányt a 4.3 egyenetlenségének amplitúdója állítja be, nem az árnyaló.
- Alacsony és mobil profilon (ahol nincs képernyőtéri tükröződés) a tócsa a szondából tükröz; a nedvesítés (sötétedés, érdesség) minden profilon megvan, és minden profilon ugyanabból a textúrából.

### 4.6. Részecske-mag

- **Elv:** a részecskék kizárólag a megjelenítés részei; a szimulációból csak olvasnak (kerék-érintkezési pontok, csúszás, vízmélység, sebesség), és **soha nem hatnak vissza**. A kibocsátás a megjelenítési oldal saját, kibocsátónként seedelt véletlen-folyamából dolgozik (`Math.random()` tilos).
- **Megvalósítás:** példányosított, kamera felé forduló lapok; a mozgás a csúcs-árnyalóban analitikusan számolódik a születési adatokból, így a CPU csak születési rekordokat ír egy gyűrűs pufferbe:

```
u    = v_szél + g/k                                    [m/s]    végsebesség; k: légellenállási állandó [1/s], g: (0; −9,81; 0) m/s²
p(t) = p₀ + u·t + (v₀ − u) · (1 − e^(−k·t)) / k        [m]      ha k < 0,05: p₀ + v₀·t + ½·g·t²
```

  A `k → 0` ág kötelező: az alapképlet ott 0/0, vagyis NaN (QG-STAB-04).
- Ha a választott megjelenítési út (W03 ADR) számítási árnyalót ad, a nagy darabszámú effektek (eső) oda kerülhetnek.
- **Rajzolás:** puha mélység-átmenet a jelenettel; a nagy, áttetsző ködlapok fél felbontású pufferbe, éltartó felskálázással; rendezés kibocsátónként durván (hátulról előre), rétegen belül rendezés nélküli keveréssel.
- **Költségkeret profilonként:**

| Profil | Élő részecske összesen | Permet autónként (közeli) | Esőcsík |
|---|---|---|---|
| `ultra`, `high` | 60 000 | 1 500 | 12 000 |
| `medium` | 30 000 | 800 | 8 000 |
| `low` | 12 000 | 300 | 4 000 |
| `mobile` | 6 000 | 150 | 2 000 |

  Ellenőrzés: 20 közeli autó permete és az esőcsíkok együtt 42 000, 24 000, 10 000, illetve 5 000 — mindenhol a kereten belül; a maradék a füsté, poré, szikráé.

- **Elosztó:** a keretet prioritás (a játékos autója, majd a kamerához közeli autók) és távolság szerint osztja ki; a keret elfogyásakor a távoli kibocsátók ritkulnak — a keretet **semmi nem lépheti túl**.
- **Túlrajzolás-korlát:** a kép középső felében a részecskékből származó átlagos túlrajzolás ≤ 4 réteg (mobil: ≤ 2); hibakereső nézet méri.

### 4.7. Effektek

| Effekt | Forrás (szimulációs adat) | Megjelenés |
|---|---|---|
| Eső | intenzitás, szél | a kamerát követő térfogatban hulló csíkok; a **fedettség-térkép** (felülről nézett tetőmagasság) alapján tető, híd, alagút alatt nem esik. A térképet a `track:build` készíti, ugyanabból a fedett szakaszból, mint a cellák fedettségét — így a két kimenet itt sem válhat szét, és a W16 szakaszos betöltése alatt sincs lyuk |
| Szélvédő-cseppek | intenzitás, sebesség, belső nézet | cseppek és lefolyás a szélvédő anyagán; az ablaktörlő söprése törli a maszkot; költsége a 4.11 közös sorában |
| Kerékpermet | kerekenként: vízmélység és keréksebesség (lenti képlet) | az érintkezési pontról induló cseppek + hátrafelé terülő ködfelhő; száraz cellán, álló autónál és levegőben lévő keréknél nulla |
| Köd a mezőny mögött | az autók permetének összege | nagy, puha lapok a fél felbontású pufferben, szigorú kerettel |
| Gumifüst | kerekenkénti csúszási teljesítmény 100 kW fölött (W06; 200 km/h-nál a csúcs-csúszáson fékező első kerék kb. 50, a blokkolt kb. 320 kW) | a kerék mögül induló, szélben sodródó füst; nedvesen nincs |
| Por, kavics, fű | felülettípus a kerék alatt + keréksebesség | pályán kívül felverődő por és szemcsék |
| Szikra | alváz-leérés és falérintés eseményei (W06) | rövid életű, fénylő, pattanó szikrák |
| Esőlámpa | nedvesnek nyilvánított pálya | villogó piros hátsó lámpa minden autón (2 Hz, 50% kitöltés, szimulációs időből) — a láthatóság eszköze |

```
permet-ráta kerekenként = N_autó / (4·τ) · clamp((v_k − 8)/(55 − 8); 0; 1)^1,5 · min(1; h/1,0 mm) · érintkezés      [db/s]
v_k = max(|ω|·R; talajsebesség) [m/s];  τ = 1,2 s élettartam;  N_autó: a profil „permet autónként" értéke
```

Példa `high` profilon: 1500 / 4,8 = 312 db/s kerekenként 55 m/s-nál, 1,0 mm-en; a 0,2 mm-es száradó íven ennek ötöde.

### 4.8. Láthatóság

- **Próbajelenet (SC-VIS-SPRAY):** az `apex-oval` egyenese `rain_heavy` alatt; a játékos 180 km/h-val halad (a) egyedül, (b) egy autó mögött 20 m-rel, (c) a teljes mezőny mögött (19 autó, 20 m-es közökkel). A 20, 40, 60, 80 és 100 m-en álló kontraszt-célok **az úttest két szélén**, felváltva állnak, 1,5 m magasan: a sáv közepén az elöl haladó autó takarná őket, és a (b), (c) eset mérhetetlen volna. A cél 1,0 × 1,0 m-es világos tábla (60%-os visszaverés), 0,3 m-es sötét kerettel (5%); 100 m-en 1080p-ben, 55°-os látószögnél 10 képpont.
- **Mérőszám:** a tábla és a kerete közti kontraszt a kész képen, `(L_max − L_min) / (L_max + L_min)`, az sRGB-ből visszaszámolt fénysűrűségen; 120 képkocka mediánja. Az „olvashatósági távolság" a legtávolabbi cél, amelynek kontrasztja ≥ 0,15, és minden közelebbié is az.
- **Követelmény:** (a) ≥ 100 m, (b) ≥ 60 m, (c) ≥ 40 m nappal; éjszaka a saját fényszóróval (c)-ben is ≥ 30 m; az elöl haladó autó esőlámpája a (b) eset minden világító fázisú képkockáján kimutatható (villogó lámpától „mindig" nem kérhető). Ha a permet ezt sérti, a köd sűrűségét kell hangolni — a kézikönyv szerint a köd mélységet ad, nem takar.
- A belső nézetben a permet sűrűsége külön szorzót kap (a szélvédő-effekt és az ablaktörlő adja az élményt, nem a teljes takarás).

### 4.9. Látvány-átmenetek, éjszaka és eső

- **Preset-keverés:** a felhőzet és az eső szerint a W11 preset-párjai (pl. tiszta nappal ↔ borult) között folytonos keverés a W11 4.2 keverési súlyán át: két előszűrt környezeti térkép, a nap ereje, és a W12 4.7 köd-presetje. A súly a szimulációs időből jön, a váltás legalább 60 s; rögzített kameránál, részecskék nélkül két egymást követő képkocka átlagos fénysűrűsége legfeljebb 0,5%-kal tér el.
- **Éjszaka + eső:** a pályalámpák és a fényszórók tükörképe a nedves aszfalton a képernyőtéri tükröződésből és a szondákból; a permetben a fényszórók szóródása korlátos: a legnagyobb összefüggő, ≥ 250-es folt a kép ≤ 1%-a (W11 4.4 mérése); az aszfalt az ideális ív mentén nedvesen is ≥ 25, megvilágított zónában 60–110 sRGB (a W15-G3 feltétele).

### 4.10. Kampók más rendszerek felé

- **AI (W09, W10):** a célsebesség 50 m-es szakaszonként az ív menti legnagyobb vízfilmmel skálázódik, keverékenként számolva, legfeljebb 10 másodpercenként; utána egy hátrafelé fék-menet (W09 4.3), hogy a tócsa előtti fékezés időben jöjjön:

```
v = max( v_száraz·√(0,15·T);  min( v_száraz·√T;  (v_száraz² · T · h₀ · 27,8² / h)^¼ ) )         T: a 4.4 táblája
```

  A zárt alak nem kényelmi kérdés: a vízen futás sebességfüggő, és a `v ← v_száraz·√(T·A(h, v))` ismétlés nem konvergál, hanem két érték között ugrál (slick, 0,5 mm, 60 m/s: 47 ↔ 30 m/s; a helyes érték 37,9). Ha a szakasz vízfilmje 0, a profil bitre a száraz. Rossz láthatóságnál (`I` ≥ 0,5) a követési távolság és az előzési ráhagyás 1,5-szeres.
- **Stratégia (W10):** az időjárás-kiváltó küszöbei a 4.4 keresztezési pontjai az ív menti átlagos vízfilmben: átmeneti 0,08 mm-től, esőgumi 0,7 mm-től, 20%-os hiszterézissel, az 5 perces előrejelzéssel együtt.
- **Autó (W14):** esőlámpa-jelzés, szélvédő-maszk, ablaktörlő-ütem.
- **Hang (W18):** eső-intenzitás, szélsebesség, kerekenként vízmélység, vízen futás és permet-ráta, ablaktörlő-ütem, fedettség az autó helyén.
- **HUD (W17):** intenzitás, pályanedvesség-szint (az ív menti átlagos `wetness`), előrejelzés 5 és 15 percre.

### 4.11. Költségvetés

| Elem | D-REF (`high`) | D-MIN (`low`) | M-REF (`mobile`) |
|---|---|---|---|
| Időjárás, nedvességmező, kerekenkénti víz-tényezők, lépésenként (CPU) | ≤ 40 µs | ≤ 60 µs | ≤ 100 µs |
| Nedvesség-textúra feltöltése, közzétételenként (5 Hz) | ≤ 0,2 ms | ≤ 0,3 ms | ≤ 0,3 ms |
| Részecskék (CPU: születési rekordok), képkockánként | ≤ 0,3 ms | ≤ 0,5 ms | ≤ 0,5 ms |
| Részecskék, köd **és** szélvédő-effekt együtt (GPU) | ≤ 1,5 ms | ≤ 2,5 ms | ≤ 2,5 ms |
| — ebből szélvédő-effekt, belső nézetben | ≤ 0,4 ms | ≤ 0,5 ms | ≤ 0,5 ms |
| Képernyőtéri tükröződés nedvesen (W12) | ≤ 1,2 ms | — | — |
| Teljes képkocka a legrosszabb esetben: p50 / p95 / p99 | ≤ 12 / 16,7 / 25 ms | ≤ 28 / 33,3 / 50 ms | ≤ 28 / 33,3 / 50 ms |

Az időjárás 40 µs-a a szimulációs lépés közös, 0,2 ms-os keretéből él (20 autóval ≤ 1,3 ms). A GPU-sorok a W12 4.10 „átlátszó + részecske" és „tükröződés" sorai: a szélvédő-effekt nem jár pluszban, belső nézetben a permet sűrűsége csökken.

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. Egy nedvességforrás van; a megjelenítés nem számol saját nedvességet. A részecskék nem hatnak a szimulációra. A W06 és a W10 képletei nem módosulnak: a víz szorzón, többleten és környezeti bemeneten át hat, a `dry` forgatókönyvben slick gumin minden szorzó pontosan 1, minden többlet 0. A bizonyíték helye `game/evidence/W13/<kapu>/`.

**T-W13-01 — Időjárás-szolgáltatás és forgatókönyvek**
Cél: 4.2. Lépések: forgatókönyv-séma és a hét előre beállított forgatókönyv; lépésenkénti állapot a lépés 5. helyén; seedelt ingadozás; előrejelzés; pályahőmérséklet; „nedves pálya" jelzés hiszterézissel; a W10 környezeti bemenetének kitöltése. Elfogadás: egységtesztek az átmenetekre és a hiszterézisre; azonos seed → bitre azonos idősor; a `dry` környezeti bemenete minden lépésben bitre a W10 állandója.

**T-W13-02 — Nedvességmező**
Cél: 4.3. Lépések: rács és cellaadatok előállítása a pályaadatból (`track:build`), a pályaséma 2 → 3 verzióemelése az új, nem kötelező `drainage` blokkal; dinamika; szeletelt, determinisztikus frissítés gyűjtőtömbbel; kerékáthaladás megtett úttal; fedettség; hash. Elfogadás: a lépésköltség a 4.11 CPU-sora szerint, 0 allokációval; tömegmérleg-teszt (kezdő víz + eső − elfolyás − párolgás − kiszorítás = víz a mezőben, 0,1%-on belül, `front`, 20 perc, 20 autó); az egyensúly a felső pályaszéltől legalább négy oszlopnyira a zárt alaktól ≤ 2%-kal tér el; álló autó cellája 60 s alatt nem változik a kiszorítástól; a fedett cellák vízfilmje 0; W13-G3.

**T-W13-03 — Fizikai kimenet**
Cél: 4.4. Lépések: (1) ellenőrizd, hogy a W06 a `wetness`-t már nem szorozza a tapadásba (2. fejezet) — ha igen, állj meg, és jelentsd W06-hibaként; (2) a `surfaceAt()` két mezőjének értékadása a mezőből; (3) víz-tábla, `h₀`, ellenállás, hűtés adatként; (4) víz-tényező és `wheelDragN` a W10 módosító-összeállítójában; (5) a felületek nedves/száraz hányadosa; (6) a stabilitás-segéd nedves sora az M-SKID-ből. Elfogadás: W13-G2; QG-HAND-02 nedves változata; SC-AQUA; SC-NEUTRAL (W10) `dry` forgatókönyvvel, slicken bitre változatlan, az `apex-test` nedves sávján áthaladva is.

**T-W13-04 — Megjelenítési kimenet**
Cél: 4.5 első három pontja. Lépések: közzététel 24 lépésenként; textúra-formátum; feltöltés; a késés mérése. Elfogadás: W13-G1; a feltöltés és a késés a 4.5, illetve a 4.11 határán belül.

**T-W13-05 — Nedves aszfalt, tócsák, fodrok**
Cél: 4.5 többi pontja. Lépések: a W11 aszfalt nedvesség-bemeneteinek bekötése; az érdesség-függvény; fodor-animáció; szonda-tartalék `low` és `mobile` profilon. Elfogadás: arany-képek a kalibrációs jelenet nedvesség-lépcsőjén (0; 0,1; 0,5; 2; 4 mm); a W11 anyagvalidátora a nedves anyagra is zöld; W13-G7; QG-STAB-04 a nedvesség-lépcsőn.

**T-W13-06 — Részecske-mag**
Cél: 4.6. Lépések: gyűrűs puffer és példányosított rajzolás; analitikus mozgás; puha átmenet; fél felbontású ködpuffer; elosztó prioritással; túlrajzolás-nézet. Elfogadás: W13-G4 (benne a képkockánkénti nulla allokáció); QG-STAB-04 a `k = 0`, a nulla sebességű és a nulla élettartamú részecskére is.

**T-W13-07 — Eső, fedettség-térkép, szélvédő**
Cél: 4.7 első két sora. Lépések: kamerát követő esőtérfogat; fedettség-térkép a `track:build` kimeneteként; szélvédő-cseppek és ablaktörlő a belső nézetben (a mintaautón; a hős-autókét a W14 köti be). Elfogadás: W13-G6; a szélvédő-effekt költsége a 4.11 szerint.

**T-W13-08 — Kerékpermet és köd**
Cél: 4.7 harmadik és negyedik sora. Lépések: kibocsátás kerekenként a 4.7 képletével; csepp- és ködréteg; a mezőny mögötti köd összevonása; esőlámpa. Elfogadás: egységteszt a képlet sarokpontjaira — száraz cella, álló autó, levegőben lévő kerék: 0; 55 m/s és 1,0 mm: 312 db/s kerekenként `high` profilon; 0,2 mm-es száradó íven ennek ≤ 25%-a; az esőlámpa a (b) próbahelyzetben kimutatható (W13-G5).

**T-W13-09 — Gumifüst, por, kavics, szikra**
Cél: 4.7 többi sora. Lépések: kibocsátók a W06 eseményeire és a csúszási teljesítményre; felületfüggő por. Elfogadás: a W06 M-BRK-LOCK manővere (200 km/h, azonnali teljes fék) száraz pályán füstöt ad, ugyanez a W07 magas blokkolásgátlójával legfeljebb 0,15 s-ig, 1,0 mm vízfilmen soha; a kavicságyban por, az aszfalton nem; alváz-leérés és falérintés eseményenként egy szikraköteg.

**T-W13-10 — Látvány-átmenetek, éjszaka és eső**
Cél: 4.9. Lépések: a W11 keverési súlyának és a W12 köd-presetjeinek vezérlése a szimulációs időből; expozíció-követés; fényszóró-szóródás korlátja. Elfogadás: a `front` végigjátszva, rögzített kamerából, részecskék nélkül: két egymást követő képkocka átlagos fénysűrűsége ≤ 0,5%-kal tér el; éjszaka, `rain_heavy` alatt a legnagyobb kiégett folt ≤ 1%, az aszfalt fényessége a 4.9 sávjában.

**T-W13-11 — Kampók, láthatósági próba, legrosszabb eset**
Cél: 4.8, 4.10 és a kapuk bizonyítékai. Lépések: AI-célsebesség zárt alakú skálázása; stratégia-küszöbök vízfilmben; próbajelenet és kontraszt-mérő; a 8. fejezet kapuinak lépéssora a `tools/gates.json`-ban; a legrosszabb eset mérése (20 autó, `rain_heavy`, `night-city` preset) mindhárom profilon. Elfogadás: SC-FRONT; W13-G5; QG-PERF-01; QG-SIM-01; QG-STAB-02; QG-STAB-04.

## 6. Kódminőségi elvárások

- A `sim/weather` tiszta, determinisztikus modul; megjelenítő nélkül fut és tesztelhető.
- Egyetlen helyen dől el, mi számít „nedvesnek": a mező lekérdezésén. Időjárás-azonosító összehasonlítása a kódban tilos (a legacy 49 ilyen sora a tanulság): a rendszerek mennyiséget (`I`, `h`, felhőzet) kapnak, nevet nem.
- A tapadás-tábla, a vízen futás paraméterei, a kibocsátási görbék és a költségkeretek adatok, mértékegységgel.
- A részecske-kibocsátók nem tartanak hivatkozást szimulációs objektumokra — a pillanatképből olvasnak.
- A forró útvonalakon nincs allokáció; a pufferek erőforrás-hatókörön át jönnek létre (W02).
- Minden osztás és hatvány nevezőjének, alapjának bizonyított korlátja van (`v ≥ 1 m/s`, `k`-ág, `h ≥ 0`): nem véges érték sem a mezőbe, sem a shaderbe nem juthat (DEF-046).
- Lefedettség a `sim/weather` alatt ≥ 85% sor, ≥ 75% ág.

## 7. Tesztterv

**1. Statikus:** típus, lint; forgatókönyv- és tábla-sémák; a `sim/weather` nem importál megjelenítést.

**2. Egységtesztek**
- Forgatókönyv: kulcspontok közti átmenet; ingadozás korlátja; előrejelzés; a `dry` állandósága; ismeretlen vagy hibás azonosító sémahiba; a „nedves pálya" jelzés 0,15 / 0,08-as hiszterézise és 30 s-os zárja.
- Mező: tömegmérleg; egyensúly; elfolyás csak a kapacitás fölött; a vízfilm soha nem negatív és nem nagyobb 8 mm-nél; párolgás száraz cellán 0; kerékáthaladás: 4 m-en 10 és 80 m/s-mal ugyanaz a kiszorított hányad (± 1%), álló keréknél 0; fedett cellába beáramlás 0; a célvonalon átnyúló mintavétel folytonos; a szeletelt és a teljes frissítés eltérése 60 s után ≤ 0,005 mm.
- Víz-tábla: interpoláció; monotonitás keverékenként; a keresztezési pontok 0,077 és 0,67 mm ± 0,005; `h = 0` és slick mellett bitre 1.
- Vízen futás: `h_krit` a sebességgel (200 km/h: 0,15 / 0,75 / 1,5 mm); folytonos `h = h_krit`-nél; alsó korlát; álló autónál véges; csak az érintett kerékre hat.
- Tócsa-ellenállás: a 4.4 példája (437 N ± 1%); 0,5 mm alatt és álló autónál 0.
- AI-célsebesség: a zárt alak a `v = v_száraz·√(T·A(h, v))` egyenletet 0,1%-on belül teljesíti; `h = 0`-nál bitre a száraz profil.
- Részecske: `p(0) = p₀`, `p'(0) = v₀`; `k = 0`, 0,05 és 5 1/s mellett véges; a két ág `k` = 0,05-nél, 2 s-on belül 5%-ra egyezik.
- Permet-ráta: a 4.7 képlete a T-W13-08 sarokpontjain; monoton a sebességben és a vízmélységben.
- Gumifüst: 100 kW alatt 0; `wetness` > 0 mellett 0.
- Elosztó: a keret soha nem lépődik túl; prioritás-sorrend; ritkítás.
- Kontraszt-mérő: szintetikus képen ismert érték (± 0,01).

**3. Determinisztikus szcenáriók**
A víz-szcenáriók közül a „rögzített vízfilmű" futásoknál a mező dinamikája áll, a W10 rendszer-szorzói 0-k (semleges beállítás): így a tábla hatása mérhető, nem a kopásé vagy a melegedésé.

| Szcenárió | Beállítás | Elfogadás |
|---|---|---|
| SC-WET-BRAKE | GT3, `pad-flat` (W06), rögzített 1,0 mm; 200 → 0 km/h, modulált fék; esőgumi, majd slick | esőgumin 115–155 m; slicken a 4.4 vízen futásával legalább kétszer akkora. Az `apex-test` 300 m-es, 6 m széles nedves sávjára a slick kb. 430 m-es fékútja nem férne rá |
| SC-WET-COMPOUNDS | egy AI (100%), GT3, `apex-test`; 0 / 0,3 / 1,5 / 3,0 mm rögzített vízfilm × slick, átmeneti, esőgumi; 3 kör, a legjobb számít | a leggyorsabb: slick / átmeneti / esőgumi / esőgumi, mindig ≥ 1,0 s előnnyel (számpróba: 12.4) |
| SC-DRYLINE | 20 AI, átmeneti gumi, `apex-test`, `drying`, 10 kör, kiállás nélkül, semleges beállítás | W13-G3 |
| SC-FRONT | 20 AI, `apex-test`, `front`, 20 perc, „Normál" szabálycsomag | 0 beragadt, 0 visszahelyezett autó; minden autó kereket vált; 0,3 mm fölötti ívmenti átlagnál egyik sem tesz meg 2 teljes körnél többet slicken |
| SC-AQUA | GT3, esőgumi, `pad-flat`, 220 km/h, kormány középen, 35% fékparancs; a bal kerekek alatt 30 m hosszú, 3 mm-es tócsa | segéd nélkül a yaw-ráta csúcsa ≥ 5°/s; magas stabilitás-segéddel ennél legalább 25%-kal kisebb, és az úszási szög ≤ 3°; tócsa nélkül a yaw-ráta ≤ 0,1°/s (számpróba: 12.4) |
| SC-WET-DET | 20 AI, `front` a 240. másodpercről indítva, 60 s (7200 lépés), három futás és 30/60/144 FPS | bitre azonos állapot- és mező-hash. A forgatókönyv elejéről indítva a 60 s végig száraz volna, és semmit nem bizonyítana |
| SC-NEUTRAL (W10) | `dry`, slick | bitre változatlan |

**4. Integráció:** új futam más forgatókönyvvel; a nedvesség-textúra késése ≤ 250 ms; pályaváltás és `REMATCH` után a mező a forgatókönyv kezdőértéke; 1-es és 2-es sémaverziójú pályafájl betölt. Rögzített zóna: `useTrackWetZones` mellett az `apex-test` nedves sávjának határán, 60 km/h-val haladó GT3 bal kerekeinek víz-szorzója slicken 0,48, a jobbaké 1; `dry` alatt mind a négyé bitre 1.

**5. Böngészős füstteszt (CI, funkcionális):** mind a hét forgatókönyv elindul; a kép nem fekete; konzolhiba nincs; a részecske-keret betartva; nem véges képpont 0.

**6. Képernyős és teljesítményteszt (D-REF, M-REF)**
- Arany-képek: nedvesség-lépcső; tócsa tükörképpel; permet egy autó mögött, rögzített seeddel és szimulációs idővel.
- SC-VIS-SPRAY (a), (b), (c) nappal és éjszaka.
- SC-WET-WORST: `apex-oval`, 20 autó, `rain_heavy`, `night-city` preset, követő és belső nézet — lépésenkénti időmérés; túlrajzolás-mérés.
- Átmenet: a `front` végigjátszva, rögzített kamerából, részecskék nélkül — képkockánként ≤ 0,5% fénysűrűség-változás.
- SC-WET-FLY: az SC-TRACK-FLY (W05) körbejárása `rain_heavy` alatt, borult nappali és `night-city` preseten, minden kameramódban, mind az öt profilon.
- Fedett szakasz: a kontrollpályákon nincs híd vagy alagút, ezért a próba a `game/tests/` alatti `apex-wet` tesztpályán fut (800 m-es zárt hurok, 60 m-es tetővel, a tető alatt mélyponttal); kiadásba nem kerül.

**7. Kézi próba (a tulaj):** a `front` végigjátszva az `apex-test`-en billentyűvel (20 perc, kb. 15 kör — öt kör még az eső alatt véget érne, a száradó ív nem látszana), majd öt kör `drying` kontrollerrel: érezhető-e a tapadás változása ott, ahol a pálya vizesnek látszik; látszik-e és érződik-e a száradó ív; a permetben vezethető-e a játék; megjegyzések a „világítás" és a „környezeti identitás" tengelyhez.

## 8. QA-kapuk

**Belépési kapuk:** W05, W06, W10, W11 és W12 kilépési kapui; a W06-ban a `wetness` már nem hat a tapadásra.

**Kilépési kapuk** (parancs: `npm run gate -- <kapu> --sprint W13`, a táblában a további kapcsolókkal; az `evidence/…` út a `game/` alatt értendő):

| Kapu | Mérőszám | Küszöb | Mérés | Bizonyíték |
|---|---|---|---|---|
| QG-PERF-01 (legrosszabb eset) | képkockaidő: 20 autó, `rain_heavy`, `night-city`, követő és belső nézet | D-REF: p50 ≤ 12, p95 ≤ 16,7, p99 ≤ 25 ms; D-MIN és M-REF: p50 ≤ 28, p95 ≤ 33,3, p99 ≤ 50 ms; a bontásban a 4.11 minden sora | `QG-PERF-01 --scenario SC-WET-WORST --track apex-oval --profile D-REF`, majd `D-MIN`, `M-REF` | `evidence/W13/QG-PERF-01/<profil>/` |
| QG-HAND-02 (nedves) | GT3 fékút 200 → 0 km/h, 1,0 mm vízfilm | esőgumin 115–155 m; slicken legalább 35%-kal hosszabb, mint esőgumin | `QG-HAND-02 --scenario SC-WET-BRAKE --car gt3` | `evidence/W13/QG-HAND-02/wet/` |
| QG-SIM-01 | állapot- és mező-hash | bitre azonos három futásban és 30/60/144 FPS mellett | `QG-SIM-01 --scenario SC-WET-DET` | `evidence/W13/QG-SIM-01/` |
| QG-STAB-02 | közel fekete és jelzőszínű képpont esőben, nappal és éjszaka, minden kameramódban, minden 10. képkockán | mintánként ≤ 2% (belső nézetben a szélvédő-maszkon belül), 10% fölött P0; jelzőszín 0%; éjszaka emellett az aszfalt az ideális ív mentén ≥ 25, megvilágított zónában 60–110 sRGB (a W15-G3 feltétele) | `QG-STAB-02 --scenario SC-WET-FLY --profile D-REF` | `evidence/W13/QG-STAB-02/` |
| QG-STAB-04 | nem véges képpont a HDR jelenetpufferben: nedves aszfalt, tócsa, részecskék, szélvédő; SC-WET-FLY és a nedvesség-lépcső, mind az öt profilon | 0; a W12 bloom védelmi számlálója is 0; a NaN-felületes önpróba bukik | `QG-STAB-04 --scenario SC-WET-FLY`; CI, D-REF ismétléssel | `evidence/W13/QG-STAB-04/` |
| QG-CODE-02 | lefedettség a `sim/weather` alatt | ≥ 85% sor, ≥ 75% ág | `QG-CODE-02` | `evidence/W13/QG-CODE-02/` |
| W13-G1 | egy forrás | 1000 seedelt ponton a közzétett textúra és a `surfaceAt()` mélysége ≤ 1 kvantálási lépéssel tér el (a feltöltési késés után); kép-ellenpróba (`apex-test`, `rain_medium`): az érdesség-nézet 200 seedelt tócsa-képpontja (érdesség ≤ 0,06) visszavetítve, egy cellányi tűréssel mind ≥ 2,5 mm-es cellára esik — a tükrözött vagy elcsúszott UV ezen bukik, mert a mélypont csak a bal oldalon van | `W13-G1 --track apex-test`; a képi fele `--profile D-REF` | `evidence/W13/W13-G1/` |
| W13-G2 | keverék-sorrend | szárazon slick, 0,3 mm-en átmeneti, 1,5 mm-en esőgumi a leggyorsabb, ≥ 1,0 s/kör előnnyel | `W13-G2 --scenario SC-WET-COMPOUNDS --track apex-test --car gt3` | `evidence/W13/W13-G2/` |
| W13-G3 | száradó ív | 10 kör után keresztmetszetenként a négy legtöbb kerékáthaladást kapott cella átlagában ≥ 60%-kal kevesebb víz, mint az áthaladás nélküli cellákéban (a keresztmetszetek mediánja); a mezőny medián köridejének sora a 2. körtől monoton javul 0,3 s-os tűréssel, és a 10. kör ≥ 0,7 s-mal gyorsabb a 2.-nál | `W13-G3 --scenario SC-DRYLINE --track apex-test` | `evidence/W13/W13-G3/` |
| W13-G4 | részecske-keret | a darabszám soha nem lépi túl a keretet; túlrajzolás ≤ 4 réteg (mobil ≤ 2); 0 allokáció / képkocka | `W13-G4 --scenario SC-WET-WORST`; a túlrajzolás `--profile D-REF`, majd `M-REF` | `evidence/W13/W13-G4/` |
| W13-G5 | láthatóság | olvashatósági távolság: (a) ≥ 100 m, (b) ≥ 60 m, (c) ≥ 40 m nappal; éjszaka ≥ 30 m; az esőlámpa minden világító fázisban kimutatható | `W13-G5 --scenario SC-VIS-SPRAY --profile D-REF` | `evidence/W13/W13-G5/` |
| W13-G6 | fedett szakasz | a fedett cellák vízfilmje `rain_heavy` 10 perce után is 0; a tető alatti térben 0 esőrészecske | `W13-G6 --track apex-wet` | `evidence/W13/W13-G6/` |
| W13-G7 | „nem mindenhol tükör" | `rain_medium` egyensúlyában a tükrözően sima (érdesség < 0,15) képpontok aránya az öt rögzített kamera (W11 4.7) út-képpontjain 10–45% | `W13-G7 --track apex-oval --profile D-REF` (érdesség-nézet) | `evidence/W13/W13-G7/` |

A QG-PERF-01, a W13-G5, a W13-G7, a W13-G1 képi fele és a W13-G4 túlrajzolása csak a tulaj gépén adható ki; addig **NOT RUN**, és a sprint HOLD. A QG-STAB-02 és a QG-STAB-04 CI-ben is bukhat, de végleges PASS-t a D-REF futás ad.

## 9. Nulla-regresszió ellenőrzőlista

Minden korábban PASS kapu a jelölt builden, `dry` forgatókönyvvel újrafut és PASS marad (`npm run gate -- all`, QG-REG-01); kivétel nincs, a HOLD vagy NOT RUN sorok állapota nem romolhat:

- [ ] W01: QG-CODE-01, QG-BUILD-01, QG-STAB-01, W01-G1…G5.
- [ ] W02: QG-SIM-01, QG-SIM-02, QG-CODE-02 (a `sim/weather`-rel), QG-CODE-03, W02-G1…G4.
- [ ] W03: QG-STAB-01, QG-STAB-02, QG-STAB-04, QG-PERF-01, W03-G1…G6.
- [ ] W04: QG-LOAD-02 (asset-rész), QG-LEGAL-01, QG-MEM-02, W04-G1…G5.
- [ ] W05: QG-CODE-02, QG-RACE-01 (infrastruktúra), QG-STAB-02, W05-G1…G6 — a `surfaceAt()` költsége (≤ 0,5 µs) a mező bilineáris mintájával együtt is.
- [ ] W06: QG-SIM-01, QG-HAND-01 (fizikai szint), QG-HAND-02 (száraz), QG-HAND-03, W06-G1…G6.
- [ ] W07: QG-HAND-01, QG-HAND-04, W07-G1…G6 — az új nedves sor a száraz ágat nem érinti.
- [ ] W08: QG-STAB-02, QG-STAB-03, W08-G1…G5; a QG-STAB-03 `rain_heavy` alatt is PASS, a permet nem befolyásolja a kamerát.
- [ ] W09: QG-AI-01 (SC-RACE-20x5), QG-RACE-01, QG-SIM-01, W09-G1…G5.
- [ ] W10: QG-AI-01 (kiegészítve), QG-SIM-01, W10-G1…G6.
- [ ] W11: QG-VIS-02, QG-PERF-01, QG-STAB-02, QG-STAB-04, QG-LEGAL-01, QG-MEM-02, W11-G1…G6.
- [ ] W12: QG-PERF-01, QG-STAB-02, QG-STAB-04, QG-VIS-02, W12-G1…G6.

Arany-referenciák és egyéb feltételek:

- [ ] **`dry` forgatókönyvben minden korábbi szimulációs arany bitre változatlan:** a W06 manőverei és a W07 próbái, az SC-RACE-20x5, SC-RACE-20x20 futamnapló-hash-ei, az SC-STINT köridő-sora, az SC-NEUTRAL. A teljes állapot-hash a mező új mezőivel bővül (W02 4.8), ezért ott a korábbi mezők rész-hash-e számít.
- [ ] A száraz arany-képek (W11, W12) eltérése a QG-VIS-02 küszöbén belül: eltérő képpont ≤ 0,5%, szerkezeti hasonlóság ≥ 0,98.
- [ ] A QG-MEM-02 forgatókönyv- és pályaváltásra PASS (a részecske-pufferek, a textúra és a mező felszabadulnak).
- [ ] Új arany-referenciák: SC-WET-BRAKE, SC-WET-COMPOUNDS, SC-DRYLINE eredményei; nedves arany-képek.
- [ ] A pályaadat-séma 2 → 3 verzióemelése (`drainage` blokk) migrációs megjegyzéssel; az 1-es és 2-es verziójú fájl betölt; a kontrollpályák újravalidálva, a geometria hash-e változatlan. Az U03 átváltója ismeretlen sémaverziónál megáll: a változás az U03 felé jelentve, a `drainage` blokkot figyelmen kívül hagyhatja.
- [ ] A `selftest:gates` bővült: időjárás-azonosító összehasonlítása; `Math.random()` a részecske-kódban; megjelenítési oldali nedvesség-állapot; `render` import a `sim/weather` alatt; `VehicleModifiers` írása a W10 összeállítóján kívül.
- [ ] A legacy tiltott útvonalai érintetlenek: 0 változás a `699b8be` alapvonalhoz képest (W01-G3).

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| A permet és a köd túlrajzolása mobilon | QG-PERF-01 bukás | fél felbontású puffer; szigorú keret; a távoli kibocsátók ritkítása |
| A permet elveszi a kilátást | vezethetetlen esős futam | W13-G5 mint kapu; belső nézetben külön sűrűség-szorzó; esőlámpa |
| A vízen futás igazságtalannak érződik | játékos-panasz | a tócsák láthatók (ugyanaz a mező); a stabilitás-segéd kezeli; a szabálycsomagban enyhíthető |
| A nedvességmező rácsa durva | lépcsős átmenet a képen | bilineáris mintavétel mindkét kimenetben; az aszfalt-anyag csak a normált és az alapszínt bontja zajjal, az érdességet nem, különben a W13-G1 képi fele hamisan bukna |
| A tapadás-tábla hangolása hosszadalmas | elhúzódó sprint | a keresztezési pontok mint cél; a szcenáriók automatikusan mérik; a tábla adat, mind a hat sora egységteszttel őrzött |
| A víz hatása kétszer számít (a `wetness` a W06-ban és a szorzóban is) | irreálisan csúszós pálya | belépési feltétel és a T-W13-03 első lépése; SC-WET-BRAKE sávja |
| Az AI a tócsába száraz tempóval hajt | tömeges kicsúszás | zárt alakú célsebesség szakaszonként a legnagyobb vízfilmmel, utána fék-menet; SC-FRONT |
| A preset-keverés költsége | képkockaidő-többlet | a keverés csak átmenet alatt aktív; előtte és utána egy környezeti térkép |

**Visszaállás:**

1. **Hibás forgatókönyv vagy hangolás:** `git restore --source=<utolsó PASS commit> -- game/data/weather game/data/tires`, majd `npm run gate -- W13-G2 --sprint W13`, `W13-G3` és `QG-HAND-02 --scenario SC-WET-BRAKE`.
2. **Hibás effekt:** a kibocsátó kerete a `data/graphics/profiles.json`-ban 0-ra állítva, külön, hibajeggyel hivatkozott committal. Átmeneti állapot: a kapcsolódó kapu (W13-G4, W13-G5) HOLD, a sprint nem zárható le vele, és nem ad ki PASS-t helyette.
3. **Hibás modell:** a beolvasztó commit `git revert`-tel visszavonva (`sim/weather`, cellaadat, séma, árnyalás, részecskék együtt), utána `npm run track:build -- apex-oval`, `npm run track:build -- apex-test`, `npm run track:validate`, végül `npm run gate -- all --sprint W12` PASS. Az alapértelmezett forgatókönyv a `dry`, amely a rendszert tesztelten semlegesíti; ez támogatott konfiguráció, nem kapcsoló mögött tartott régi ág.
4. A visszavont kapuk státusza FAIL vagy NOT RUN, és bekerül a `plans/README.md` állapottáblájába.

## 11. Leadandók és Definition of Done

**Leadandók:** `sim/weather` szolgáltatás és mező; a `surfaceAt()` két mezőjének értékadása; víz-tábla, vízen futás-, ellenállás- és hűtés-adatok; a stabilitás-segéd nedves sora; a hét forgatókönyv-fájl; cellaadat és fedettség-térkép a `track:build`-ben, pályaséma 3-as verziója; nedvesség-textúra és nedves aszfalt; részecske-mag és effektek; szélvédő-effekt; preset-keverés vezérlése; AI- és stratégia-kampók; láthatósági próbajelenet és kontraszt-mérő; nedves szcenáriók, `apex-wet` tesztpálya; `game/evidence/W13/`.

**Átadott felületek:** `declaredWet`, szélvédő-maszk, ablaktörlő-ütem (W14); `drainage` blokk, cellaadat, fedettség (W15, W16); intenzitás, pályanedvesség, előrejelzés (W17); eső-, szél-, permet- és vízen futás-adat, fedettség (W18); a `dry` / `rain_medium` / `rain_heavy` hármas és az SC-WET-WORST (W19); pályaséma 3-as verziója, víz-tábla, láthatósági próba (U03, U04).

**Kész, ha:**

- [ ] a T-W13-01…11 lezárva, bizonyítékkal;
- [ ] QG-HAND-02 (nedves), QG-SIM-01, QG-CODE-02, W13-G2, W13-G3, W13-G6 **PASS** CI-ben;
- [ ] QG-PERF-01 (legrosszabb eset, mindhárom profil és percentilis), QG-STAB-02, QG-STAB-04, W13-G1, W13-G4, W13-G5, W13-G7 **PASS** a tulaj D-REF, D-MIN és M-REF mérésével — addig NOT RUN, és a sprint HOLD;
- [ ] a 9. fejezet listája kipipálva;
- [ ] a `plans/README.md` állapottáblája frissítve.

## 12. Függelék

### 12.1. Típusvázlatok

```ts
interface WeatherState {
  readonly rainIntensity01: number;       // I; 1,0 = 60 mm/óra
  readonly windDir: Vec3; readonly windMps: number;
  readonly airTempC: number; readonly trackTempC: number;
  readonly cloudCover01: number;
  readonly declaredWet: boolean;          // hiszterézissel (4.2)
  readonly forecast5MinIntensity01: number; readonly forecast15MinIntensity01: number;
}

interface WetnessField {
  /** Vízfilm-mélység mm-ben, bilineárisan; s körbefordul, az oldaltávolság az úttest szélére zárva. */
  depthAt(sM: number, lateralM: number): number;
  step(weather: WeatherState, tick: number): void;
  /** Egy kerék megtett útja a lépésben; displacement: k (4.3). */
  wheelPass(sM: number, lateralM: number, displacement: number, distanceM: number): void;
  /** 24 lépésenként; a megjelenítés egyetlen forrása. */
  publish(out: Float32Array): number;     // a másolat sorszáma
}

/** Kerekenkénti víz-hatás; a W10 módosító-összeállítója írja a VehicleModifiers-be. Semleges: 1, 0, 0. */
interface WheelWaterEffect {
  readonly muWater: Float64Array;           // 4 kerék, a muScale tényezője
  readonly wheelDragN: Float64Array;        // 4 kerék
  readonly waterCoolingWPerK: Float64Array; // 4 kerék, a W10 k_víz értéke
}

/* A felület válasza a W05 SurfacePoint típusa (surfaceId, wetness, waterDepthMm); itt nem bővül. */

interface EmitterBudget { readonly maxLive: number; readonly perCarNear: number; readonly rainStreaks: number; }
```

### 12.2. A nedves fékút levezetése

A W06 12.2 képletével, a hasznosított tapadást (1,43) az esőgumi 1,0 mm-es szorzójával (0,76) szorozva. A leszorítóerő tagja is a tapadással arányos, csak a légellenállásé nem:

```
a(v) = 1,43 · 0,76 · 9,81 · (1 + 1,225·v²/12750) + 0,000448·v²  ≈ 10,66 + 0,001472·v²      [m/s²]
d    = ln((10,66 + 0,001472 · 55,6²) / 10,66) / (2 · 0,001472) ≈ 121 m          szárazon ugyanígy 93 m, arány 1,30
```

A száraz kapu sávjának (90–115 m) 1,30-szorosa 117–150 m; az első változat járműmodelljén futtatott próba 122–126 m-t ad (szárazon 93 m, arány 1,31–1,35). A nedves kapu ezért 115–155 m. A korábbi 125 m-es alsó határt a száraz kapun átmenő névleges autó nem teljesítette volna. Az esőgumi kritikus vízfilmje 200 km/h-nál 1,5 mm, tehát itt nem fut fel a vízre.

A slick igen: 200 km/h-nál `h_krit` = 0,15 mm, a tapadás szorzója 0,48 · 0,15 = 0,07, és csak 78 km/h alatt áll helyre a tábla 0,48-a. A fékút 426–451 m; vízen futás nélkül 186–195 m volna. A kapu 35%-os különbségét ez a hibás eset is teljesítené, ezért kér az SC-WET-BRAKE legalább kétszeres fékutat.

### 12.3. A legacy megfelelői

| Legacy megoldás | Új megoldás |
|---|---|
| kétállású „vizes" kapcsoló az egész pályára | helyfüggő vízfilm-mező |
| külön nedvesség-állapot a permetnek és az aszfalt-shadernek | egy forrás, két kimenet |
| egyetlen vízszintes síktükör, időjárás-név szerinti erősséggel | érdesség-alapú nedvesítés, tócsák képernyőtéri tükörképpel és szonda-tartalékkal |
| rajzolt száradó sáv és tócsafoltok, fizikai hatás nélkül | a kerekek által szárított mező, cellánkénti tócsa-kapacitás |
| időjárás-sztring 49 sorban összehasonlítva | időjárás-szolgáltatás forgatókönyv-adatból |
| CPU-részecskék nem seedelt véletlennel | GPU-részecskék kerettel, megjelenítési oldali seedelt folyammal |
| a fények kézi átírása időjárás-váltáskor | preset-keverés a kalibrált világítási adatokból |

### 12.4. Számpróba a 4. fejezet sémáihoz

A lektori ellenőrzés eredményei (önálló próbaszkriptek, illetve a `699b8be` járműmodelljének fej nélküli futása a 4.4 szorzóival). Nem kapu-bizonyíték; a sprint a saját tesztjeivel ismétli meg.

| Próba | Eredmény |
|---|---|
| Köridő, GT3, `apex-test`, kvázistacionárius becslés (s), slick / átmeneti / esőgumi | 0 mm: 72,4 / 75,4 / 78,3 · 0,3 mm: 85,0 / 77,5 / 79,6 · 1,5 mm: 135 / 89,4 / 83,2 · 3,0 mm: 176 / 109 / 90,4 |
| Nedvességmező, 20 autó, 77 s-os kör, 0,35 m-es nyomszórás | egyensúly mellette / keréknyomban: `damp` 0,27 / 0,25, `rain_medium` 0,59 / 0,53, `rain_heavy` 0,99 / 0,90 mm |
| `drying`, 10 kör, átmeneti gumi, 0,2–1,8 mm-es kapacitás | a W13-G3 vízkülönbsége 0,35 / 0,6 / 0,9 m-es nyomszórásnál 79–88% / 74–85% / 66–81% (40–40 seed); tömegmérleg-hiba < 10⁻¹¹ |
| `front` | az ív az eső végétől 6 perc alatt éri el a 0,08 mm-t, mellette 0,18 mm marad |
| Fékút 200 → 0 km/h, 1,0 mm | esőgumi 122–126 m, átmeneti 133–136 m, slick 426 m |
| SC-AQUA | yaw-ráta csúcsa segéd nélkül 9,6°/s, úszási szög 1,9°; ideális kerékfék-beavatkozással 4,9°/s és 1,1° |
| AI-célsebesség ismétléssel (slick, 0,5 mm, 60 m/s) | 24,0; 47,2; 30,4; 47,2; 30,4 … — nem konvergál; a zárt alak 37,9 m/s |
