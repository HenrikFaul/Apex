# APEX Motorsport UE5 — Pályaépítési terv (Qiddiya, Singapore, Miami, Suzuka)

> Cinematic célpályák, magyar HUD, Nanite/Lumen, méretkorlát nélkül
> (autóforrás ≥2M háromszög, pálya milliárdos assetkönyvtárból).
> Tananyag-alap: `workspace/apex-assets/ue5-course/TANANYAG.md`,
> skill: `workspace/custom-skills/ue5-racing-game/SKILL.md`.
> UE5 futtatás László Windows/RTX gépén történik; itt terv, adat és preset készül.
> Frissítés 2026-12-19 (sáv 2/5): ívtörés/min-sugár adatjavítás kész,
> az itt szereplő régi spline-számok helyett irányadó:
> `../Docs/Tracks/ADATELLENORZES_2026-12-19.md` (2. kör),
> `track_validation.json`, `track_presets.json`, `landmarks.json`.

## 0. Kiinduló adatok — őszinte állapot

Forrás: `workspace/apex-assets/tracks/tracks.json` (28 pálya).
**Mind a 4 célpálya megvan a forrásban, egy sem hiányzik:**

| Pálya | id | Hossz (forrás) | Kanyar | Kontrollpont | Szélesség | Napszak (forrás) |
|---|---|---|---|---|---|---|
| Qiddiya Speed Park | `qiddiya` | 7 200 m | 21 | 16 | 14 m | éjszaka |
| Marina Bay Street Circuit | `singapore` | 4 940 m | 19 | 12 | 11 m | éjszaka |
| Miami International Autodrome | `miami` | 5 412 m | 19 | 16 | 11 m | nappal → terv: aranyóra |
| Suzuka Circuit | `suzuka` | 5 807 m | 18 | 16 | 13 m | nappal → terv: aranyóra |

Konvertált fájlok ebben a mappában (`convert_tracks_to_ue5.py` generálja,
újrafuttatható): `qiddiya_spline.json`, `singapore_spline.json`,
`miami_spline.json`, `suzuka_spline.json`.

**Amit tudni kell az adatok pontosságáról:**

- A kontrollpontok normalizált (0..1) térképközelítések, **nem mérnöki felmérés**.
  A spline-hossz kalibrálva pontosan a névleges pályahosszra (hiba 0,000 m),
  de az ívek alakja közelítő: pl. Singapore legkisebb sugara a konvertált
  spline-on 93 m, Suzukáé 86 m — a valós hajtűkanyarok ennél szűkebbek.
  UE-ben a kontrollpontokat kézzel sűríteni és a szűk kanyarokat behúzni kell,
  referencia-fotók/videók alapján, vizuális kapuval ellenőrizve.
- **Magasságadat a forrásban nincs.** A Z értékek modellezett cinematic
  közelítések (Qiddiya emelt Blade-szakasz max. 45 m, Suzuka felüljáró
  ~10 m szintkülönbséggel, Singapore max. 4 m, Miami max. 6 m).
  Nem mért adat — UE-ben kézzel finomítandó.
- A boxutca oldala és a rajtrács szintén modellezett választás
  (12 autó, eltolt két oszlop, 8 m sorköz, első sor 12 m-rel a rajtvonal mögött;
  boxutca 600 m hosszú, 8 m széles, 12 box).
- Csak licencelt asset használható (GLB/FBX/OBJ/KN5, Fab/Bridge);
  védjegyes logókat, csapatfestéseket nem másolunk — a landmarkok
  felismerhető, de generikus megformálásban készülnek.

### Koordinátarendszer (minden JSON-ban)

- UE5: **centiméter, balkezes, Z felfelé**.
- **UE X = észak** (forrás `y`), **UE Y = kelet** (forrás `x`), Z = magasság.
  Felülnézetben (−Z felé nézve) X fent = észak, Y jobbra = kelet,
  így a térkép tájolása és a menetirány megmarad.
- Origó: a pálya befoglaló téglalapjának középpontja.
- `yaw_deg = atan2(dY, dX)`, `leave_tangent_cm` = egység-tangent ×
  szegmenshossz (USplineComponent arrive/leave tangentnek közvetlenül adható).
- Minden fájl tartalmazza: `control_points` (szerkeszthető, 12–16 db),
  `spline_points` (~25 m-es lépéssel újramintavételezve, görbülettel/sugárral),
  `checkpoints` (~500 m-enként, szektorjelöléssel), `sector_boundaries`,
  `starting_grid` (12 autó), `pit_lane` (pontok + 12 box), `bounds_cm`.

| Pálya | Spline-pont | Lépés | Checkpoint | Befoglaló méret X×Y×Z (m) | Z tartomány (m) |
|---|---|---|---|---|---|
| Qiddiya | 288 | 25,00 m | 14 | 1 622 × 2 365 × 45 | kb. 0–45 |
| Singapore | 198 | 24,95 m | 10 | 1 331 × 1 691 × 4 | kb. 0–4 |
| Miami | 216 | 25,06 m | 11 | 1 434 × 1 693 × 6 | kb. 0–6 |
| Suzuka | 232 | 25,03 m | 12 | 1 142 × 1 878 × 16 | kb. 2–18 |

(A Z a mintavételezett spline-pontokból számolt; Catmull-Rom túllövés
miatt kicsivel eltérhet a kontrollpont-értékektől — a JSON `bounds_cm`
mezője az irányadó.)

## 1. Közös építési pipeline (mind a 4 pályára)

### 1.1 Level és World Partition

1. UE 5.6+, Vehicle template / Time Trial alap (tananyag 0. rész),
   pályánként külön **Open World level**: `L_Qiddiya`, `L_Singapore`,
   `L_Miami`, `L_Suzuka`. GameMode Override: Time Trial (később APEX
   verseny-GameMode), PlayerStart a `starting_grid[0]` helyén.
2. **World Partition** bekapcsolva (Open World sablon alapból hozza):
   - Runtime Hash: Spatial Hash, **Cell Size 12 800 cm (128 m)** városi
     pályákon (Singapore, Miami), **25 600 cm (256 m)** Qiddiya/Suzuka.
   - Loading Range: 51 200 cm (512 m) alap, HLOD réteg a távoli
     landmarkokra (lásd 1.5).
   - **Data Layers**: `DL_Track` (út, kerítés, kapuk), `DL_Landmarks`,
     `DL_City`/`DL_Nature`, `DL_Crowd`, `DL_NightFX` (lézer/tűzijáték,
     éjszakai világítás) — így rétegenként ki/be kapcsolható a terhelés
     teszteléskor.
   - A tananyag videójában a streaming kikapcsolása szerepel kis pályára;
     APEX-méretben **nem** kapcsoljuk ki, hanem cellamérettel és
     HLOD-dal kezeljük — ez tudatos eltérés a videótól.
3. Landscape méret a befoglaló mérethez igazítva, körben legalább
   800 m háttérrel: Qiddiya 4×4 km, Singapore 3×3 km (nagyrészt víz/város,
   lapos), Miami 3,5×3,5 km (lapos), Suzuka 3,5×3,5 km (hullámzó).
   Landscape komponens: 63×63 quad, Section 1×1, anyag Runtime Virtual
   Texture (RVT) blendhez kötve.

### 1.2 Spline import és Landscape Spline lépések

1. Editor Utility Blueprint / Python script olvassa be a `*_spline.json`
   `control_points` tömbjét, és létrehozza:
   - `BP_TrackSpline` (Actor + Spline Component, **Closed Loop**),
     pontok `position_cm`, tangent `leave_tangent_cm` értékekkel.
     Ez az AI-követés spline-ja (tananyag: FollowTrackSpline,
     lookahead tangent × 500 cm, Delta Rotator, Map Range −90…90 → −1…1).
   - Checkpoint kapuk (`Track Gate`) a `checkpoints` helyein,
     `gate_width_cm` szélességgel, játékban rejtve vagy LED-kapuként
     (pályafüggő, lásd lent), szektorhatárok külön jelölve.
   - Rajtrács-markerek és boxutca-spline (`BP_PitSpline`) a JSON alapján.
2. **Landscape Spline** (Landscape Mode → Manage → Splines, külön
   `Layer Splines` rétegen, a tananyag 1. rész 4. fejezete szerint):
   - A kontrollpontokat Ctrl+kattintással végigrakjuk a terepen
     (vagy Pythonból importáljuk), a kört az első pontra kattintva zárjuk.
   - Segment: **Width** = pályaszélesség + 2×2 m padka, **Side Falloff**
     600–1 200 cm (Qiddiya sziklaoldalban 1 500 cm), **End Falloff** 0
     zárt huroknál. Raise/Lower Terrain: bekapcsolva Suzuka/Qiddiya,
     Singapore/Miami lapos városi pályán kikapcsolva (ott az útmesh
     sík alapra ül, a terep csak háttér).
   - Kanyarokban sűrítsük a pontokat (a JSON 12–16 kontrollpontja
     kiindulás; a kész pályán 40–80 Landscape Spline pont reális),
     minden pontnál `End` snap a talajra (tananyag-szabály), kivéve
     az emelt szakaszokat (Blade, felüljáró, hidak) — ott a Z-t a
     JSON adja, snap nélkül.
3. Ellenőrzés: felülnézeti screenshot a referencia-térkép mellé,
   ívhossz visszaellenőrzése (`Get Spline Length` ≈ célhossz ±1%),
   AI tesztkör throttle 0,5-tel, majd görbület-alapú fék/gáz.

### 1.3 Útmesh

Két réteg, mindkettő ugyanabból a spline-ból:

- **Játékfelület**: Spline Mesh Componentek 10 m-es útszegmensből
  (`SM_RoadSegment_10m`, profil: aszfalt + kerékvető + padka egy
  meshben, UV hossz mentén ismétlődik, keresztben 0..1).
  Szélesség a JSON `width_cm` értéke; kerékvető külön anyaghely
  (piros-fehér / pályaszínű), padka külön anyaghely.
- **Nanite-változat**: a kész útsávot 250 m-es darabokban statikus
  meshbe sütjük (Modeling Mode / Geometry Script), **Nanite engedélyezve**,
  egyszerűsített collision (UCX vagy convex hull darabonként).
  Ez streamelhető World Partition cellánként, és nem függ a Spline
  Mesh deformáció költségétől. A Spline Mesh változat szerkesztéshez
  marad, a sült változat megy a buildbe.
- Útfestés (rajtvonal, rácsvonalak, boxvonal, kanyarjelölések):
  decal actorok vagy az aszfaltanyag második UV-csatornájára festett
  maszk; rajtvonal és rácspozíciók a JSON koordinátáiból.
- Kerítés/fal: utcai pályákon (Singapore, Miami) betonfal + kerítés
  spline mentén instanced meshként (2 m-es elemek, Nanite),
  állandó pályákon (Suzuka, Qiddiya) gumifal/kavicságy + kerítés
  a gyors kanyarok külső ívén.

### 1.4 Anyagok — közös alap

- **Aszfalt mesteranyag** (`M_Asphalt_Master`, Material Instance-ök
  pályánként): 4K PBR (BaseColor/Normal/Roughness/AO), triplanar
  kopásréteg, gumi-lerakódás sötétítés a versenyíven (spline-távolság
  alapú maszk vagy festett vertex color), RVT blend a tereppel.
- **Nedves aszfalt** (Singapore, Qiddiya éjszaka): 
  - Roughness alap 0,55 → nedves Instance-ben **0,18–0,32**,
    tócsamaszkban **0,05**; normal erősség tócsában 0,2-re lapítva.
  - Tócsamaszk: zajtextúra + mélypont-maszk, élek mentén sötétebb
    BaseColor (×0,55). Clear Coat 0,35 / Clear Coat Roughness 0,12
    a vékony vízfilmhez (csak nedves Instance).
  - Lumen tükröződések + reflektorok/LED-ek emissive felületei adják
    a cinematic csillogást; spray Niagara az autók mögött (lásd 1.7).
- **Aranyóra** (Miami, Suzuka): Directional Light alacsony napállás
  (Elevation 8–14°), meleg szín (kb. 3 200–3 800 K jelleg), Sky
  Atmosphere + Volumetric Cloud, hosszú árnyékok VSM-mel,
  aszfalt Roughness 0,5–0,65 (száraz), enyhe por-/gumimaszk.
- Épületanyagok: emissive ablakmaszk éjszakára (ablakonként véletlen
  intenzitás Instance-paraméterrel), üvegfelületek Lumen tükröződéssel,
  2K–4K textúrák, Nanite minden landmarkon.

### 1.5 Nanite / Lumen / VSM preset (kiinduló értékek, RTX-en mérendő)

Project Settings + `DefaultEngine.ini` / konzolparancsok. Ezek
**kezdőértékek**, minden pályán FPS-méréssel finomítandók
(forrás- és renderelt háromszögszám külön jelentve).

| Beállítás | Érték | Megjegyzés |
|---|---|---|
| Nanite | minden statikus meshre engedélyezve (út, épület, szikla, kerítés) | foliage-ra Nanite WPO-val csak ahol kell |
| `r.Nanite.MaxPixelsPerEdge` | 1,0 (minőség) / 2,0 (teljesítmény) | |
| Dynamic Global Illumination | **Lumen** (`r.DynamicGlobalIlluminationMethod=1`) | |
| Reflections | **Lumen** (`r.ReflectionMethod=1`), `r.Lumen.Reflections.MaxRoughnessToTrace=0.4` | nedves aszfaltnál fontos |
| Lumen Scene Detail | `r.LumenScene.SurfaceCache.CardTexelDensityScale=100` | éjszakai emissive-hez |
| Lumen GI minőség | `r.Lumen.DiffuseIndirect.SSAO` be, Final Gather Quality 1,0 | cinematic presetben 2,0 |
| Virtual Shadow Maps | `r.Shadow.Virtual.Enable=1`, `r.Shadow.Virtual.MaxPhysicalPages=4096` | |
| VSM felbontás | `r.Shadow.Virtual.SMRT.RayCountLocal=8`, Clipmap 6 szint | nap + reflektorok |
| Anti-aliasing | TSR (`r.AntiAliasingMethod=4`), Screen Percentage 100 | 4K cinematic: TSR Quality |
| Volumetric Fog | be, `r.VolumetricFog.GridPixelSize=8`, GridSizeZ 128 | |
| HLOD | World Partition HLOD réteg, Simplification: Nanite proxy / merged | távoli város/szikla |
| Streaming Pool | textúra pool a GPU VRAM-hoz (pl. 8–12 GB-os kártyán `r.Streaming.PoolSize=6000`) | méretkorlát nincs, de VRAM igen |

Éjszakai pályákon a Directional Light helyett holdfény (0,3–0,8 lux
jelleg) + pályareflektorok: SpotLight/PointLight csak a kulcspontokon
valós fényként (max. ~40–60 db pályánként), a többi emissive anyag +
Lumen emissive hozzájárulás — különben a VSM/árnyék költség elszáll.
Reflektoroszlopok instanced meshként, fénykúp volumetrikus
anyaggal (additív, depth-fade).

### 1.6 Foliage és tömeg (közös sűrűségek)

PCG (Procedural Content Generation) grafikonok spline-távolság
maszkkal (pályától min. 8–15 m), Nanite foliage, szél WPO csak
közeli cellákban:

| Elem | Sűrűség (kiinduló) | Megjegyzés |
|---|---|---|
| Pálma (Miami, Singapore, Qiddiya oázis) | 80–150 db/km² a pálya 300 m-es sávjában | instanced, 3–5 változat |
| Lombos fa / sakura (Suzuka) | 250–450 db/km² erdős szakaszokon | sakura virágzás külön Instance (rózsaszín) |
| Fű/cserje (Suzuka, Qiddiya perem) | 5 000–15 000 instance/cella (128 m) | csak 150 m-en belül, HLOD-ban eltűnik |
| Szikla/törmelék (Qiddiya) | 300–800 db/km² | Nanite, RVT blend |
| Közönség lelátón | 2 000–6 000 fő/lelátó, low-poly instanced + zászlóanimáció | `DL_Crowd` réteg, távolságra impostor |
| Városi épület (Singapore, Miami) | tömbönként 1 Nanite mesh, ablak-emissive | HLOD proxy 800 m-en túl |

### 1.7 Köd, volumetrikus, Niagara (közös terv)

- **Exponential Height Fog**: éjszaka Density 0,008–0,015, Fog
  Inscattering Color mélykék/lila; aranyóra Density 0,004–0,008,
  meleg narancs. Volumetric Fog Extinction Scale 0,6–1,2,
  Albedo a pálya fényeihez hangolva (Singapore/Qiddiya: LED-színek
  derengenek a párában).
- **Niagara rendszerek** (mind GPU particle, `DL_NightFX` réteg):
  - `NS_Fireworks`: rakéta-emitter (felívelő csík) + robbanás
    (800–2 000 részecske/robbanás, 6 színpaletta), eseményvezérelt:
    rajt, célba érkezés, dobogó. Max. 4 egyidejű robbanás.
  - `NS_LaserShow`: 8–16 lézernyaláb (ribbon/mesh emitter, additív),
    pásztázó mozgás sine-vezérléssel, csak éjszakai pályákon,
    ködben volumetrikus hatással.
  - `NS_TireSpray` / `NS_Dust`: nedves pályán vízpermet, szárazon
    por a padkáról; `NS_Sparks`: falérintés/alsó súrlódás.
  - `NS_Confetti` dobogóhoz, `NS_Petals` Suzuka sakura-szirom hullás
    (200–400 részecske, széllel).
- Minden effekt magyar HUD-eseményekhez kötve (rajtvisszaszámlálás,
  utolsó kör, cél), nem folyamatosan fut — teljesítmény és hatás miatt.

### 1.8 HUD / versenylogika kapcsolódás

- Magyar HUD: pozíció spline-távolságból (`distance_m` + kör), szektoridők
  a `sector_boundaries` alapján, checkpoint-sorrend ellenőrzés
  (tananyag Track Gate logika bővítve), boxkiállás a `pit_lane`
  spline-ra váltó AI-állapottal, DRS-zónák a leghosszabb egyeneseken
  (görbület-adatból: `radius_m` > 400 m szakaszok).
- AI: sebességfüggő lookahead (500 cm alap, sebességgel skálázva),
  görbület-alapú fékpont (`radius_m` a JSON-ban), racing line offset,
  előzés/ütközéselkerülés — a tananyag alapreceptjének APEX-bővítése.

---

## 2. Qiddiya Speed Park — éjszaka, nedves aszfalt, sziklafal

**Adatok:** 7 200 m, 21 kanyar, 14 m széles, 16 kontrollpont →
288 spline-pont, 14 checkpoint. Befoglaló 1 622 × 2 365 m,
modellezett Z 0–45 m (Blade emelt szakasz). Boxutca: jobb oldal,
+13 m laterális eltolás. Forrás-landmarkok: emelt Blade kanyar
LED-oldallal, Tuwaiq sziklafal fényvetítéssel, világító gyűrű,
hullámvasút, vízpark, íves LED-stadiontető, tűzijáték/lézer,
terasz-lelátók.

### Landscape Spline és terep
- 4×4 km Landscape, a pálya sivatagi fennsíkon, nyugati/északi oldalon
  **Tuwaiq sziklafal**: Landscape sculpt + külön Nanite szikla-mesh
  darabok (megasken/fotogrammetria jellegű, 4K–8K textúra), RVT blend.
- Landscape Spline Width 18 m (14 m aszfalt + padka), Side Falloff
  1 500 cm a sziklaoldali bevágásoknál, 600 cm a fennsíkon.
- **Blade-szakasz** (kontrollpont 4–6 környéke, Z 38–45 m): nem
  Landscape Spline, hanem **emelt hídmesh** spline mentén sütve,
  pillérek 40 m-enként, LED-oldalfal emissive anyaggal (animált
  színátmenet Instance-paraméterrel), alatta átvezetett pályaszakasz
  vagy vízpark-medence. Itt `End` snap tilos, Z a JSON-ból.
- Kanyarsűrítés: a 16 kontrollpontot ~64 pontra sűrítjük, különösen
  a Blade fel-/lehajtó ívein (min. sugár a nyers spline-on 42 m).

### Útmesh és anyagok
- Széles (14 m) aszfalt, nedves éjszakai Instance: Roughness 0,2–0,3,
  tócsa 0,05, Clear Coat 0,35. Kerékvető: türkiz/lila LED-szegély
  emissive csíkkal a külső íveken (cinematic, nem valós festés).
- Kavicságy helyett festett kifutó + gumifal; sziklaoldalon betonfal.
- Reflektorok: íves oszlopok 60 m-enként váltott oldalon, valós
  SpotLight csak minden 3. oszlopon (~35 db), többi emissive + Lumen.

### Landmarkok
1. **Sziklafal vetítéssel**: 300–500 m hosszú sziklafal, rá Decal/
   projektor anyag (animált mintázat, `M_CliffProjection`, emissive
   maszk + UV-animáció) — verseny alatt lassú színváltás, célkor
   tűzijáték-szinkron villanás.
2. **Blade-gyűrű**: a világító gyűrű külön Nanite mesh a Blade
   kanyar fölött/körül, emissive gyűrű + `NS_LaserShow` nyalábok
   a gyűrűről.
3. **Hullámvasút**: sín spline-mesh + kocsik animált mozgással
   (Timeline, 2 szerelvény), tartószerkezet instanced; a pálya
   legalább 2 ponton áthalad alatta/mellette — magassági ütközés
   ellenőrzése a Z-profillal.
4. **Vízpark**: medencék vízanyaggal (Lumen tükröződés, Roughness
   0,03, hullám-normal animáció), csúszdák színes Nanite meshek,
   éjszakai medencevilágítás emissive.
5. **Stadion**: íves LED-tető (emissive képernyő-anyag, animált
   grafika magyar feliratokkal: „APEX”, „RAJT”), terasz-lelátók
   közönséggel (`DL_Crowd`, 4 000–6 000 fő).
6. Háttér: sivatagi dűnék, távoli Rijád-fényderengés fogszínben,
   csillagos ég Sky Atmosphere éjszakai preset + hold.

### Fény/köd/Niagara
- Fog Density 0,01, mély lila-kék; Volumetric Fog a reflektor-
  kúpokhoz és lézerekhez. `NS_Fireworks` a stadion és Blade fölött
  (rajt/cél), `NS_LaserShow` 12 nyaláb a gyűrűről és stadiontetőről.
- Foliage: pálma-oázis a vízpark körül 120 db/km², sziklatörmelék
  500 db/km², sivatagi cserje ritkán (1 000 instance/cella).

### World Partition / preset eltérések
- Cell Size 25 600 cm, Loading Range 76 800 cm (hosszú egyenesek,
  nagy látótávolság a sziklafalra). HLOD: sziklafal és stadion
  kötelező proxyval. Lumen Final Gather Quality 2,0 cinematic
  presetben (nedves tükröződések miatt).

## 3. Singapore — Marina Bay, éjszaka, nedves utcai pálya

**Adatok:** 4 940 m, 19 kanyar, 11 m széles, 12 kontrollpont →
198 spline-pont, 10 checkpoint. Befoglaló 1 331 × 1 691 m,
modellezett Z 0–4 m (sík). Boxutca: **bal oldal**, −11,5 m eltolás.
Forrás-landmarkok: felhőkarcolók éjszaka, Marina Bay Sands hajó-tető,
Singapore Flyer, Esplanade kupolák, híd a pálya fölött, reflektorok.

### Landscape Spline és terep
- 3×3 km lapos alap: Landscape csak háttér/vízpart, Raise/Lower
  Terrain **kikapcsolva**. A pálya városi útfelületre ül; a spline
  Z-profilját kézzel simítjuk 0–4 m között (hídszakasz kiemelve).
- **Kritikus finomítás:** a nyers spline min. sugara 93 m — a valós
  pálya hajtűi és sikánjai ennél jóval szűkebbek. A 12 kontrollpontot
  legalább 50–60 pontra sűrítjük, a szűk kanyarokat referencia alapján
  behúzzuk; a hossz ekkor újra kalibrálandó a konverterrel
  (kontrollpont-módosítás után újrafuttatás).
- Utcai környezet: betonfal + kerítés mindkét oldalon végig
  (instanced, 2 m elem), kifutó nincs, csak festett sáv.

### Útmesh és anyagok
- **Nedves aszfalt** a legerősebb fokozatban: Roughness 0,15–0,28,
  tócsa 0,05, Clear Coat 0,4. Városi útfestés (sávjelölés, zebra)
  decalokkal a versenypálya-festés alatt áttetszően.
- Csatornafedelek, útburkolati javítások normal/decal részletek;
  kerékvető piros-fehér, sikánokban sárga-fekete jelölés.
- Reflektor-rendszer: oszlopok 40–50 m-enként, valós SpotLight
  ~45 db, fényhőmérséklet hideg fehér; épület-emissive adja a
  színes tükröződést a nedves aszfalton (Lumen Reflections
  MaxRoughnessToTrace 0,4).

### Landmarkok
1. **Hajó-tetős torony** (Marina Bay Sands jelleg): 3 torony +
   hajótest tető, Nanite, ablak-emissive, tetőn medence-fénycsík;
   a pálya több pontjáról látható vezérmotívum — HLOD proxyval.
2. **Szuperfák** (Supertree jelleg): 25–50 m magas fémfa-szerkezetek,
   lombkorona emissive fényjátékkal (animált színciklus), a pálya
   belső ívén csoportban.
3. **Lótusz épület** (ArtScience jelleg): lótusz-szirmos tető,
   fehér anyag, finom emissive élvilágítás, vízparton.
4. **Singapore Flyer**: 165 m jellegű óriáskerék, lassú forgás
   (Timeline, 1 fordulat / 30 perc játékidőre skálázva gyorsabban:
   1 fordulat / 5 perc), kapszulák emissive ablakkal.
5. Esplanade kupolák (tüskés kupolaanyag), öböl vízfelülete
   (tükröződő, hajók instanced, fénycsíkok), híd a pálya fölött
   (a Z-profil hídszakasza alatt átvezetve), felhőkarcoló-tömbök
   ablak-emissive-val, HLOD 800 m-en túl.

### Fény/köd/Niagara
- Fog Density 0,012–0,015 (párás trópusi éjszaka), Volumetric Fog
  erős a reflektoroknál; `NS_TireSpray` kötelező elem.
- `NS_Fireworks` az öböl fölött célkor, `NS_LaserShow` a hajó-tetőről
  és szuperfákról (8 nyaláb). LED-kapuk checkpointoknál (látható,
  nem rejtett — utcai éjszakai hangulat), magyar felirattal.
- Foliage: pálma 100 db/km², városi fa 60 db/km², sövény/virágágy
  a sétányokon; közönség lelátókon 3 000–5 000 fő.

### World Partition / preset eltérések
- Cell Size 12 800 cm (sűrű város), Loading Range 51 200 cm.
  Data Layer külön a felhőkarcoló-tömböknek. VSM: reflektorárnyékok
  miatt `r.Shadow.Virtual.MaxPhysicalPages=6144` cinematic presetben.

---

## 4. Miami — aranyóra, stadion és marina

**Adatok:** 5 412 m, 19 kanyar, 11 m széles, 16 kontrollpont →
216 spline-pont, 11 checkpoint. Befoglaló 1 434 × 1 693 m,
modellezett Z 0–6 m. Boxutca: jobb oldal, +11,5 m eltolás.
Forrás-landmarkok: Hard Rock Stadium, ál-kikötő jachtokkal,
pálmafák, floridai napfény. **Terv-napszak: aranyóra**
(forrásban nappal szerepel — cinematic döntés, a HUD/menü
„Miami — Aranyóra” néven jelölje).

### Landscape Spline és terep
- 3,5×3,5 km lapos floridai alap, Raise/Lower Terrain kikapcsolva,
  a 0–6 m Z-profil felüljáró/rámpa szakaszokat jelöl: ezek hídmesh-
  ként épülnek (pillér + korlát), nem terepformálással.
- Min. sugár a nyers spline-on 29 m (szűk szakasz már most is van);
  sűrítés ~56 pontra, a stadion körüli lassú szekvencia kézi
  finomításával.
- Utcai jelleg: betonfal + kerítés, festett kifutók türkiz/rózsaszín
  Miami-pasztell színekben (kerékvető és kifutófestés).

### Útmesh és anyagok
- **Száraz aszfalt aranyórában**: Roughness 0,5–0,65, meleg
  napfény (Elevation 10–14°, azimut a célegyenessel szemben-lateral,
  hogy a hosszú egyeneseken lens flare jellegű ellenfény legyen),
  Sky Atmosphere + Volumetric Cloud kevés felhővel.
- Pasztell festés: kerékvető türkiz-fehér, kifutó rózsaszín/türkiz
  sávok, rajtvonal és boxfestés decalokkal.
- Épületek világos vakolat/pasztell anyagok, üvegfelületek
  nap-tükröződéssel (Lumen Reflections), árnyékok VSM-mel hosszúak.

### Landmarkok
1. **Stadion** (Hard Rock Stadium jelleg): ovális stadion íves
   tetőnyílással, lelátó közönséggel (5 000 fő), külső LED-sáv
   magyar feliratokkal, a pálya körbeveszi — a stadion a belső
   tér vezérmotívuma, HLOD proxyval.
2. **Marina**: ál-kikötő medence a pálya belső ívén, vízanyag
   aranyóra-tükröződéssel, 15–25 jacht (Nanite, 3 változat,
   instanced), mólók, pálmasor.
3. **Art-deco negyed**: pasztell art-deco homlokzatok (lépcsős
   oromzat, neoncsík emissive — aranyórában már világít),
   szállodasor a külső íven, neonfeliratok generikus szöveggel
   („APEX HOTEL”, „MARINA”), nem valós védjegyek.
4. Pálmasorok minden egyenes mentén, floridai csatorna/híd egy
   szakaszon, távoli belvárosi skyline HLOD-impostorként,
   naplemente a tenger felől (Sky Atmosphere napkorong).

### Fény/köd/Niagara
- Fog Density 0,005, meleg narancs inscattering; Volumetric Fog
  enyhe (por/pára a napfényben). `NS_LaserShow` és tűzijáték
  aranyórában nem domináns: célkor `NS_Fireworks` rövid sorozat
  a stadion fölött, konfetti a dobogónál.
- Foliage: pálma 150 db/km² (a legsűrűbb a 4 pálya közül),
  sövény és virágágy 2 000 instance/cella a sétányokon.
- Checkpoint-kapuk: könnyű LED-keret, nappali láthatóságra
  emissive erősítve.

### World Partition / preset eltérések
- Cell Size 12 800 cm, Loading Range 51 200 cm. Directional Light
  VSM Clipmap 6 szint a hosszú árnyékokhoz; Lumen GI Final Gather
  Quality 1,5 (meleg visszapattanó fény a pasztell falakról).

## 5. Suzuka — aranyóra, nyolcas, óriáskerék, sakura

**Adatok:** 5 807 m, 18 kanyar, 13 m széles, 16 kontrollpont →
232 spline-pont, 12 checkpoint. Befoglaló 1 142 × 1 878 m,
modellezett Z 2–18 m. Boxutca: jobb oldal, +12,5 m eltolás.
Forrás-landmarkok: nyolcas alak felüljáróval, Esses, Degner,
Spoon Curve, 130R, óriáskerék. **Terv-napszak: aranyóra**
(forrásban nappal).

### Landscape Spline és terep
- 3,5×3,5 km hullámzó Landscape, Raise/Lower Terrain **bekapcsolva**,
  Side Falloff 800–1 200 cm, kavicságyak a gyors kanyarok külső
  ívén (külön anyaghely/RVT festés), fűkifutók.
- **Felüljáró (nyolcas-keresztezés):** a kontroll-poligon 3. szegmense
  (cp3→cp4) metszi a 12. szegmenst (cp12→cp13) — a konverter Z-profilja
  ott ~10 m szintkülönbséget ad (felső ág 17–18 m, alsó 7–8 m).
  A felső ág **hídmesh** (pillér, korlát, kerítés), az alsó ág
  Landscape Spline. Ütközés-ellenőrzés: min. 6,5 m szabad magasság
  az alsó ág fölött, AI-spline mindkét ágon folytonos.
- Min. sugár nyersen 86 m — a Degner/Casino Triangle szűkebb ívei
  kézi behúzást igényelnek; sűrítés ~64 pontra, Esses ritmusát
  referencia-videó alapján hangolva.

### Útmesh és anyagok
- **Száraz aszfalt aranyórában**: Roughness 0,52–0,68, kopott
  versenyív-maszk, kerékvető piros-fehér, kavicságy világos
  kavicsanyag (Nanite scatter kövekkel a szélében).
- Napállás Elevation 8–12°, azimut úgy, hogy az Esses és a
  célegyenes ellenfényt kapjon; hosszú árnyékok a fákról VSM-mel.
- Gumifal a gyors kanyarokban (130R, Spoon külső ív), kerítés
  mögötte; lelátók a célegyenes és az Esses mellett.

### Landmarkok
1. **Óriáskerék**: 100 m jellegű kerék a pálya mellett, lassú
   forgás (1 fordulat / 5 perc), kapszulák, este felé emissive
   fénycsík a küllőkön — aranyóra végén már világít.
2. **Felüljáró**: lásd fent; hídoldalra „APEX” felirat decal,
   alatta árnyék + Lumen GI sötétedés.
3. **Sakura fasorok**: rózsaszín lombú fák az Esses és a
   célegyenes mentén (250–450 db/km² erdős sávokban, ebből
   ~30% sakura Instance), `NS_Petals` sziromhullás széllel
   (200–400 részecske, csak közeli cellákban).
4. Vidámpark-elemek az óriáskerék körül (hullámvasút-sziluett,
   generikus), japán hegyháttér HLOD-impostorként, rizsföld-
   táblák textúrázott síkokként a távolban, lelátók közönséggel
   (3 000–4 000 fő), zászlók.

### Fény/köd/Niagara
- Fog Density 0,006, meleg rózsaszín-narancs inscattering
  (sakura + naplemente), Volumetric Fog enyhe a völgyekben.
- Tűzijáték/lézer itt visszafogott: célkor rövid `NS_Fireworks`
  az óriáskerék mögött; a fő effekt a sziromhullás és a por
  (`NS_Dust`) a padkákról.
- Checkpoint-kapuk: diszkrét keret, nem LED-domináns (állandó
  pálya jellege miatt), játékban rejtett opcióval.

### World Partition / preset eltérések
- Cell Size 25 600 cm, Loading Range 64 000 cm (nyolcas miatt
  a pálya távoli ága is gyakran látszik — HLOD kötelező a
  fákra/lelátókra). Foliage Nanite WPO szél csak 200 m-en belül.

## 6. Építési sorrend és ellenőrző kapuk

1. **Adatimport**: konverter futtatása → JSON-ok → Editor Utility
   import (`BP_TrackSpline`, checkpointok, rács, boxspline).
   Kapu: spline-hossz ±1% a célhosszhoz, AI tesztkör mind a 4 pályán.
2. **Szürke pálya** (greybox): Landscape Spline + útmesh + falak,
   landmarkok doboz-proxyval. Kapu: felülnézeti screenshot vs.
   referencia, vezethetőség, köridő-jelleg (nem valós köridő-cél,
   csak arányellenőrzés).
3. **Anyag/fény**: aszfalt Instance-ök (nedves/száraz), napszak-
   preset, fog/volumetrikus. Kapu: screenshot előtte/utána,
   vizuális pontozás a referencia-képekhez.
4. **Landmark + foliage + közönség**: Nanite assetek, PCG sűrűségek,
   HLOD. Kapu: FPS valódi GPU-n, forrás- vs. renderelt háromszög
   jelentés, World Partition streaming teszt teljes körön.
5. **FX + HUD-integráció**: Niagara események, magyar HUD
   szektor/pozíció/box logika, DRS-zónák. Kapu: teljes verseny
   12 autóval, boxkiállással, cél-tűzijátékkal.

Minden iterációban: screenshot előtte/utána, számokkal jelentés
(pontszám, hossz, FPS, háromszögszám) — placeholder nem jelenthető
késznek.
