# APEX Motorsport UE5 — Blueprint terv

> **Forrás:** `workspace/apex-assets/ue5-course/TANANYAG.md` (videó: UE 5.6
> Vehicle template, 59:23) + APEX bővítések a skill
> (`workspace/custom-skills/ue5-racing-game/SKILL.md`) alapján.
>
> **Őszinte korlát:** UE5 editor Linux VM-ben, GPU nélkül nem fut. Ez a
> dokumentum a projektvázhoz tartozó építési terv; a Blueprintek tényleges
> létrehozása, fordítása (Compile) és tesztelése László Windows/RTX gépén
> történik, `F:\ApexMotorsport_UE5\` alatt. Itt egyetlen Blueprint sem
> „kész” — minden érték a tananyagból vagy APEX döntésből származik, és
> editorban ellenőrizendő.

## Tartalom

1. [Általános szabályok és mappaszerkezet](#1-általános-szabályok-és-mappaszerkezet)
2. [Kulcsértékek a videóból](#2-kulcsértékek-a-videóból)
3. [BP_CarPlayer — játékosautó](#3-bp_carplayer--játékosautó)
4. [BP_CarAI — AI-autó](#4-bp_carai--ai-autó)
5. [BP_TrackSpline — pálya-spline és FollowTrackSpline](#5-bp_trackspline--pálya-spline-és-followtrackspline)
6. [BP_Checkpoint — checkpoint-kapu lánc](#6-bp_checkpoint--checkpoint-kapu-lánc)
7. [BP_RaceGameMode — versenylogika](#7-bp_racegamemode--versenylogika)
8. [WBP_HUD — magyar HUD](#8-wbp_hud--magyar-hud)
9. [Garázs és menü widgetek](#9-garázs-és-menü-widgetek)
10. [Építési sorrend és ellenőrző lista](#10-építési-sorrend-és-ellenőrző-lista)
11. [Gyakori hibák](#11-gyakori-hibák)

---

## 1. Általános szabályok és mappaszerkezet

### 1.1 Kiindulópont (videó 00:30)

1. UE **5.6** (vagy újabb stabil), Games → **Vehicle template**,
   **Blueprint**, **Time Trial** variáns.
2. Play: a sablon autó vezethető, a sablon pálya és checkpoint működik.
   Ez az alap, amire az APEX réteg épül — nem nulláról írunk fizikát,
   a Chaos Wheeled Vehicle Movement adja a járműszimulációt.
3. APEX eltérés: azonnal saját GameMode (`BP_RaceGameMode`), magyar HUD
   váz és saját input profil (billentyű + kontroller, később kormány).

### 1.2 Mappaszerkezet (Content/)

```
Content/
  Blueprints/
    Cars/    BP_CarPlayer, BP_CarAI (később osztályonkénti gyermekek)
    AI/      AI vezérlő- és segéd-Blueprintek
    Track/   BP_TrackSpline, BP_Checkpoint, BP_RaceGameMode
    UI/      WBP_HUD, WBP_MainMenu, WBP_Garage, WBP_TrackSelect,
             WBP_Pause, WBP_RaceResults, WBP_Countdown
  Maps/
    Qiddiya/   Qiddiya.umap
    Singapore/ Singapore.umap
    Miami/     Miami.umap
    Suzuka/    Suzuka.umap
  Vehicles/
    F1/  GT3/  Hypercar/  NASCAR/  Street/   (mesh, Chaos setup, anyagok)
  Materials/   PBR master anyagok, nedves aszfalt, clearcoat festés
  Audio/       MetaSounds motorrétegek, szél, gumi, ütközés, rádió
  FX/          Niagara: spray, szikra, fékfüst, tűzijáték
```

### 1.3 Osztályok és C++/Blueprint munkamegosztás (APEX bővítés)

**A játéklogika egyetlen forrása a C++** (`Source/ApexMotorsport/`),
a Blueprint csak mesh/anyag/input-asset/beállítás réteg. Ugyanazt a
logikát Blueprintben újraépíteni tilos (duplikátum, szétcsúszik):

| Blueprint | C++ szülő | Blueprintben csak |
|---|---|---|
| `BP_CarPlayer` | `AApexVehiclePawn` | mesh, anyag/szín, Chaos wheel setup, kamera finomhangolás, `bJatekosAuto = True` |
| `BP_CarAI` | `AApexVehiclePawn` (duplikálva a játékosból) | mesh, szín példányonként, `AIControllerClass = AApexAIController` (vagy BP gyermeke), `AutoPossessAI = PlacedInWorldOrSpawned` |
| `BP_TrackSpline` | `AApexTrackSpline` | spline pontok pályánként, `PalyaNev`, `UtFelSzelessegCm`, `RajtTavolsagCm` |
| `BP_Checkpoint` | `AApexCheckpoint` | elhelyezés/forgatás/méret, `NextMarker`, `Sorszam`, `SzektorVege`, `bRajtCelVonal` |
| `BP_RaceGameMode` | `AApexRaceGameMode` | `OsszesKor`, `VisszaszamlalasMasodperc = 5`, `DefaultPawnClass` (lásd 7. fejezet) |
| `WBP_HUD`, `WBP_Countdown` | `User Widget` | megjelenítés a `FApexHUDData` structból és a GameMode eseményeiből |

`BP_CarPlayer` és `BP_CarAI` közös őse tehát már most az
`AApexVehiclePawn`; osztályonkénti gyermekek később:
**F1 / GT3 / Hypercar / NASCAR / utcai** (`JarmuOsztaly` preset +
wheel setup). Osztályonként eltér: motor nyomatékgörbe, váltó, fék,
kormányzási szög, tapadás, aero/DRS, ERS/nitro. Csak licencelt asset
(GLB/FBX/OBJ/KN5); EA/Codemasters ERP mod nem köthető be.

### 1.4 Input

- Alapból működik: **C++ klasszikus input** az
  `AApexVehiclePawn::SetupPlayerInputComponent`-ben, a
  `Config/DefaultInput.ini` tengely/akció neveivel (Throttle, Brake,
  Steering, DRS, ERS, Handbrake, Camera, PitBox, ResetCar, LookBack,
  GearUp, GearDown). AI-autón nem sül el (nincs Player Controller).
- Opcionális csere: **Enhanced Input** (`IA_Throttle`, `IA_Brake`,
  `IA_Steering`, `IA_DRS`, `IA_ERS`, `IA_Camera`, `IA_PitBox`,
  `IA_Handbrake`, `IA_GearUp`, `IA_GearDown`, `IA_ResetCar`,
  `IA_LookBack`, `IA_Pause`, `IA_ToggleHUD`; egy `IMC_Driving` mapping
  context) — ilyenkor az IA akciókat ugyanarra a
  `SetGaz`/`SetFek`/`SetKormany` felületre kell kötni, és a C++
  klasszikus kötést ki kell kapcsolni, különben dupla input lesz.
- Alapkiosztás: `Config/DefaultInput.ini`
  (gáz W/Fel, fék S/Le, kormány A–D/Bal–Jobb, DRS F, ERS bal Shift,
  kamera C, box B, kézifék Szóköz, váltás E/Q, reset R, hátranézés V,
  szünet Esc/P, HUD H; kontroller: ravaszok, bal analóg, vállgombok).

---

## 2. Kulcsértékek a videóból

Ezeket az értékeket a terv mindenhol változtatás nélkül használja
kiindulópontként; hangolás csak mért teszt alapján történhet.

| Terület | Beállítás | Érték | Forrás |
|---|---|---:|---|
| AI gáz (teszt és alap) | `Set Throttle Input` | **0,5** (0–1 skála) | 03:00 |
| AI kormány teszt | `Set Steering Input` | **1** (teljes jobb) | 03:00 |
| Lookahead távolság | tangent × **500 cm** (5 m) | 500 | 08:17 |
| Kormány normalizálás | `Map Range Clamped` | **−90…90° → −1…1** | 10:48 |
| Relatív szög | `Delta Rotator` (A: kívánt, B: aktuális) | kötelező | 15:45 |
| AI/játékos motor | `Max Torque` | **500** | 18:01 |
| AI/játékos motor | `Max RPM` | **3500** | 18:01 |
| Rajtvisszaszámlálás | start widget | **5 mp** (3-ról növelve) | 20:00 |
| Chase kamera | `Target Arm Length` | **450** | 47:41 |
| Chase kamera | `Socket Offset` Z | **100** (próba: 150/500) | 47:41 |
| Checkpoint | `Hidden in Game` | bekapcsolva | 57:54 |
| Spline pont | `Alt` + húzás = új pont | — | 06:16 |
| Talajra igazítás | `End` billentyű | — | 40:01 |
| Browse to Asset | `Ctrl+B` | — | 44:07 |

**Miért 5 mp a visszaszámlálás?** Az AI-autóknak idő kell a
felgyorsuláshoz; a hosszabb visszaszámlálás fair rajtót ad, különben a
játékos azonnal előnybe kerül (videó 20:00).

**Miért azonos Max Torque / Max RPM játékosnál és AI-nál?** Ha eltér, az
egyik fél igazságtalanul gyorsabb. Osztályonkénti eltérés csak tudatosan,
teszteléssel vezethető be (videó 18:01).

---

## 3. BP_CarPlayer — játékosautó

**Helye:** `Content/Blueprints/Cars/BP_CarPlayer`

**Szülő osztály:** `AApexVehiclePawn` (C++, `AWheeledVehiclePawn`
leszármazott). A videóban ez a Vehicle template „Advanced Sports Car”
Blueprintje; APEX-ben a sablonból a mesh/wheel setupot vesszük át a
saját Blueprintbe, a sablon érintetlen marad referenciának. A
játékos-példányon `bJatekosAuto = True`, `AutoPossessAI = Disabled`.

### 3.1 Komponensek

| Komponens | Típus | Szerep / beállítás |
|---|---|---|
| `VehicleMesh` | Skeletal Mesh | Karosszéria + kerékcsontok; Nanite engedélyezve, külön ütközési mesh |
| `VehicleMovement` | Chaos Wheeled Vehicle Movement | Wheel setup Blueprintben; motor/tömeg/aero értékeket a C++ preset írja BeginPlay-kor (osztálypreset, vagy `bEgyediPreset` esetén egyedi, pl. tananyag `Max Torque = 500`, `Max RPM = 3500`, videó 18:01) |
| `SpringArmChase` | Spring Arm (C++-ból örökölt) | Chase kamera karja: `Target Arm Length = 450`, `Socket Offset` Z = **100** (videó 47:41); Blueprintben csak finomhangolás, új kamera nem kell |
| `CameraChase` | Camera (C++-ból örökölt) | A Spring Arm végén; alapnézet (kamera mód 0) |
| `CameraCockpit` | Camera (C++-ból örökölt) | Pilótafülke-nézet (kamera mód 1, C billentyű); helye Blueprintben a pilóta szeméhez igazítandó |
| `Audio_Engine` | MetaSound Source | Motorhang fordulatszám-rétegekkel (APEX bővítés) |
| `FX_Spray` | Niagara System | Vízpermet nedves pályán (Singapore) |
| `FX_Sparks` | Niagara System | Szikra ütközéskor / padka érintésekor |

### 3.2 Változók

| Név | Típus | Alapérték | Szerep |
|---|---|---|---|
| `JarmuOsztaly` | Enum (F1/GT3/Hypercar/NASCAR/Street, C++) | GT3 | Osztály, preset kiválasztása |
| `bJatekosAuto` | Boolean (C++) | True | Játékosautó jelölése a GameMode/HUD számára |
| `VersenyzoNev` | String (C++) | „Versenyző” | HUD/eredménylista név |
| `BodyColor` | Material Instance ref (Blueprint) | kék (videó: játékosautó kék) | Karosszéria színe, `Element Index` ellenőrzésével |

Kör, pozíció, checkpoint-állapot, köridők: **nem** Blueprint változó,
hanem a GameMode `FApexVersenyzoAllapot` állapota. Gumi, üzemanyag,
ERS, DRS, kamera mód, boxba hívás: C++ pawn mezők (`Gumikopas`,
`UzemanyagSzint`, `ERSToltottseg`, `bDRSAktiv`, `KameraMod`,
`bBoxbaHivas`). A HUD mindezt egyben a `FApexHUDData` structból olvassa
(8. fejezet) — Blueprintben ne legyen második példány belőlük.

### 3.3 Eseménygráf (számozott lépések)

**Event BeginPlay**

1. Input: alapból a C++ `SetupPlayerInputComponent` köti a
   `DefaultInput.ini` leképezéseit, Blueprint lépés nem kell. Enhanced
   Input esetén itt `Add Mapping Context` (`IMC_Driving`), és a C++
   klasszikus kötést ki kell kapcsolni (1.4).
2. Karosszéria szín beállítása: `Set Material` a `VehicleMesh`-en, a
   helyes **Element Index**-szel (videó 2.6: rossz index = szín nem a
   karosszérián változik; előbb kézzel ellenőrizni, melyik index a
   karosszéria).
3. Regisztráció: a szinten elhelyezett autót a GameMode BeginPlay-kor
   magától regisztrálja (`RegisterRacer` C++-ban). Későn spawnolt
   autónál Blueprintből hívható ugyanez; duplikált hívást a GameMode
   figyelmen kívül hagy.
4. HUD létrehozása a GameMode/Player Controller feladata (lásd 7. és 8.
   fejezet), az autó csak adatot szolgáltat hozzá.

**Input események (C++-ban bekötve, Blueprintben nem duplikálandó)**

5. Gáz (W/Fel/jobb ravasz) → `SetGaz` (0–1). Visszaszámlálás alatt
   tiltva, a kísérlet korai rajt jelzésként rögzül.
6. Fék (S/Le/bal ravasz) → `SetFek` (0–1).
7. Kormány (A–D/Bal–Jobb/bal analóg) → `SetKormany` (−1…1).
8. Kézifék (Szóköz) → `SetKezifek` lenyomásra/felengedésre.
9. Váltás fel/le (E/Q) → `SetTargetGear`, manuális setupnál hat.
10. DRS (F) → `SetDRSAktiv` váltás; csak GameMode-engedély esetén nyílik,
    fékezésre automatikusan zár.
11. ERS (bal Shift, nyomva tartva) → `SetERSAktiv` + `SetNitroAktiv`
    (osztályfüggő, a pawn dönti el, melyik él).
12. Kamera (C) → `SetKameraMod` 0=chase ↔ 1=cockpit.
13. Boxba hívás (B) → `bBoxbaHivas` váltás, HUD jelzés „BOXBA HÍVÁS”.
14. Reset (R) → `OnResetKeres` esemény; a GameMode teszi vissza az autót
    a spline racing line pontjára, pályairányba, sebesség nullázva.
15. Hátranézés (V) → chase kamera 180°-os fordítása nyomva tartva.

**Event Tick**

16. C++ Tick: gumikopás, üzemanyag-fogyasztás, ERS töltés/fogyás
    (rekuperáció fékezéskor), nitro, DRS zárás fékezésre.
17. Blueprint Tick csak megjelenítésre: motorhang paraméter frissítése
    (RPM → MetaSound `RPM`, gázállás → `Load`), spray/szikra effektek.
    Sebességet/fokozatot a HUD a `FApexHUDData`-ból olvassa, nem az autó
    írja ki.

### 3.4 Kulcsértékek

- Tananyag-tesztérték: `Max Torque = 500`, `Max RPM = 3500` — azonos
  játékosnál és AI-nál (videó 18:01). Éles osztálypresetben ez
  osztályonként eltér, AI-nál az ügyesség skálázza (4. fejezet).
- Kamera: `Target Arm Length = 450`, `Socket Offset` Z = **100**;
  próbaértékek 500/150 túl magasnak bizonyultak („játékautós” hatás).
- Játékosautó színe kék, kézi kiosztással (videó 2.10).

---

## 4. BP_CarAI — AI-autó

**Helye:** `Content/Blueprints/Cars/BP_CarAI`

**Szülő osztály:** `AApexVehiclePawn` — pontosan ugyanaz, mint a
játékosautóé, mert **duplikálással készül**. A vezetést az
`AApexAIController` C++ vezérlő adja (`AIControllerClass` +
`AutoPossessAI = PlacedInWorldOrSpawned` a Blueprint alapértékeiben).

### 4.1 Létrehozás (videó 01:48) — a kulcstrükk

1. A Content Browserben kijelöljük a játékosautó Blueprintjét
   (`BP_CarPlayer`, illetve a sablon Advanced Sports Car).
2. **Duplikáljuk** (Ctrl+D / jobb klikk → Duplicate), neve `BP_CarAI`.
3. **Az inputot NEM töröljük.** AI-autónál nincs Player Controller, ami
   inputot adna, ezért a C++ `SetupPlayerInputComponent` nem sül el —
   ártalmatlan. Ez a videó központi trükkje: nem kell külön AI
   járműfizikát építeni, ugyanaz az autó vezethető kódból is.
4. Példányonként: `bJatekosAuto = False`, `VersenyzoNev` kitöltve.
5. A kamera komponensek maradhatnak (nem aktívak), vagy kikapcsolhatók
   teljesítmény okból; a `VehicleMovement` beállításai azonosak a
   játékoséval.

### 4.2 Első teszt (videó 03:00)

Mielőtt spline-t építenénk, bizonyítjuk, hogy az autó kódból vezethető.
Ez C++-ban kész tesztmód, Blueprint node nem kell hozzá:

1. Az AI vezérlőn (`AApexAIController` példány / BP alapérték):
   `bSplineKovetesAktiv = False`, `TesztGaz = 0,5`, `TesztKormany = 1`.
2. Play (rajt után): az AI-autó körbe-körbe megy. Ez a várt eredmény —
   a gáz és a kormány kódvezérlése működik.
3. Visszakapcsolás: `bSplineKovetesAktiv = True`, onnantól a
   `FollowTrackSpline` számolt kormányértéke vezet (5. fejezet).

**Miért marad a gáz BeginPlay-ben, a kormány meg Tickben?** A gáz
állandó érték, a `Set Throttle Input` tartós állapotot állít be, elég
egyszer. A kormány pozíciófüggő, minden képkockában újra kell számolni.
Általános elv: ami nem változik, azt ne számold újra minden frame-ben
(videó 13:37).

### 4.3 Komponensek

| Komponens | Típus | Szerep / beállítás |
|---|---|---|
| `VehicleMesh` | Skeletal Mesh | Ugyanaz, mint játékosnál; szín példányonként |
| `VehicleMovement` | Chaos Wheeled Vehicle Movement | Mint játékosnál; motorértéket C++ preset + AI ügyesség-skálázás írja (tananyag-teszt: `Max Torque = 500`, `Max RPM = 3500`, videó 18:01) |
| `Audio_Engine` | MetaSound Source | Távolság-attenuációval, csak közeli AI szól |
| `FX_Spray` | Niagara System | Spray nedves pályán |

### 4.4 Változók

| Név | Típus | Alapérték | Szerep |
|---|---|---|---|
| `Colors` | Material Instance tömb (Blueprint) | piros/kék/zöld/lila… | Véletlen színválasztó listája (videó 2.7) |
| `BodyColor` | Material Instance ref (Blueprint) | — | Kézzel kiosztott szín példányonként (videó 3.6) |
| `PalyaSpline` | AApexTrackSpline ref (AI vezérlő, C++) | üres = magától megkeresi | Követendő pálya-spline |
| `AlapLookaheadCm` | Float (AI vezérlő, C++) | **500** | Tananyag lookahead alapértéke |
| `LookaheadSebessegSzoro` / `MaxLookaheadCm` | Float (C++) | 0,35 / 3500 | APEX sebességfüggő lookahead (5.5) |
| `Ugyesseg` | Float 0–1 (C++) | 0,85 | Nehézség: kanyarsebesség, MaxTorque/MaxRPM és gázplafon skálázás (0 = tananyag 0,5 gázplafon) |
| `RacingLineOffsetCm` | Float (C++) | 0 | Oldaleltolás előzéshez/elkerüléshez |
| `bSplineKovetesAktiv` | Boolean (C++) | True | False = tananyag-tesztmód (4.2) |

Kör/pozíció/checkpoint-állapot a GameMode-ban, gumi/üzemanyag a C++
pawnban él (3.2) — Blueprintben nem duplikáljuk.

### 4.5 Színválasztás (videó 2. fejezet)

1. A karosszéria anyagából Material Instance másolatok készülnek
   (kék, zöld, lila…), a `Colors` tömbbe kerülnek.
2. **Construction Script**-ben: `Random Array Item` a `Colors` tömbből →
   `Set Material` a `VehicleMesh`-en, a helyes **Element Index**-szel.
   A Construction Script editorban is lefut, ezért a szín már
   elhelyezéskor látszik.
3. **Figyelmeztetés:** rossz Element Index esetén a szín nem a
   karosszérián változik (pl. üvegen vagy kereken). Előbb kézzel
   kipróbálni, melyik index a karosszéria.
4. A videó később **kézi színkiosztásra** tér át példányonként
   (3.6): a véletlen logika leválasztva, minden AI-autó `BodyColor`
   értéke a Details panelen állítható. APEX-ben ez az alap: csapat-
   színek determinisztikusan, rajtrács szerint.

### 4.6 Eseménygráf (számozott lépések)

**Construction Script**

1. Ha `BodyColor` be van állítva: `Set Material` (karosszéria Element
   Index) ezzel a színnel. Ha nincs: `Random Array Item` a `Colors`
   tömbből.

**Event BeginPlay / Tick — C++-ban kész, Blueprintben nem építjük újra**

2. Az `AApexAIController` BeginPlay-kor megkeresi a pálya spline-t
   (a videó `Get Actor Of Class` lépésének C++ megfelelője, 13:37;
   pályánként egy spline feltételezésével), possesskor alkalmazza az
   ügyesség-hangolást, rajtig kézifékkel tartja az autót.
3. Tickben: `FollowTrackSpline` kormány (5.4 recept), görbület-alapú
   gáz/fék, előzési oldaloffset, ütközéselkerülés raycasttal,
   követési távolság, ERS/nitro/DRS egyenesben, cél után lehűlő kör.
4. Blueprint feladat csak: szín (Construction Script, fent), hang/FX,
   példányonkénti `Ugyesseg` és `VersenyzoNev` beállítása az AI
   vezérlőn / autón.

### 4.7 Rajtrács elhelyezés (videó 3.1, 9. fejezet)

1. AI-autók a rajtvonal mögé, **térközzel**: egymásra helyezett autók
   ütköznek és kipörögnek induláskor.
2. Minden autó kijelölése után `End` billentyű: talajra igazítás.
3. Irány: pályairányba fordítva (Local Transform ellenőrzése).
4. Szín példányonként kézzel kiosztva.

### 4.8 Kulcsértékek

- Tesztmód: gáz **0,5**, kormány **1** (videó 03:00).
- Tananyag motorérték: `Max Torque = 500`, `Max RPM = 3500` (videó
  18:01). Élesben osztálypreset + ügyesség-skálázás; a túl gyors autó
  kanyarban kisodródik, átugorhat a pálya másik részére.

---

## 5. BP_TrackSpline — pálya-spline és FollowTrackSpline

**Helye:** `Content/Blueprints/Track/BP_TrackSpline`

**Szülő osztály:** `AApexTrackSpline` (C++ Actor).

### 5.1 Komponensek

| Komponens | Típus | Szerep / beállítás |
|---|---|---|
| `Spline` | Spline Component (C++-ból örökölt, gyökér) | A pálya középvonala / ideális ív; **Closed Loop = True** (C++ kényszeríti és ellenőrzi BeginPlay-kor) |

### 5.2 Változók

| Név | Típus | Alapérték | Szerep |
|---|---|---|---|
| `PalyaNev` | String (C++) | „APEX Pálya” | Pályanév (HUD, eredmény) |
| `UtFelSzelessegCm` | Float (C++) | 700 | Út fél szélessége; AI offset-korlát ehhez igazodik |
| `RajtTavolsagCm` | Float (C++) | 0 | Rajt/cél vonal spline-távolsága a spline 0 pontjától (0, ha a 0 pont maga a rajtvonal) |

Pályahossz, legközelebbi pont, tangent, lookahead célpont, görbület:
C++ lekérdezések (`GetPalyaHosszCm`, `GetLookaheadCelPont`,
`GetMaxGorbulesFok`, …), Blueprintből is hívhatók. Szektorhatárt a
checkpoint `SzektorVege` jelöli, nem spline-távolság táblázat.

### 5.3 Spline kirajzolása a pályára (videó 05:08–08:17, 40:51)

1. `BP_TrackSpline` példány elhelyezése a levelben (pályánként egy).
2. A Spline Component pontjainak szerkesztése: pont kijelölése,
   **`Alt` + húzás** = új pont duplikálása a görbe folytatásához.
3. A pontok a pálya ívét követik, haladási irányban, sorrendben.
4. Minden pont után **`End`**: pont talajra igazítása (snap).
5. A hurok **bezárása**: `Closed Loop` bekapcsolása. Zárt spline nélkül
   az AI a spline végén elveszíti az irányítást és falnak megy
   (videó 16:37) — ez nem hiba, hanem befejezetlen spline jele.
6. Ellenőrzés: pontok sorrendje, nincs önmagát metsző szakasz, a görbe
   nem vág át falon/levágáson. Rossz sorrend = AI elakad. Play-kor a
   C++ `EllenorizdSpline` naplózza, ha kevés a pont (<4) vagy nulla a
   hossz; nyitott hurkot futásidőben bezár, figyelmeztetéssel.

### 5.4 `FollowTrackSpline` függvény (videó 08:17–15:45)

A recept C++-ban kész: `AApexAIController::FollowTrackSpline(LookaheadCm,
OldalOffsetCm)` + `AApexTrackSpline::GetLookaheadCelPont`, Blueprintből
is hívható. Az alábbi node-lépések a tananyag eredeti gráfja —
ellenőrzési referencia, **nem kell Blueprintben újraépíteni**.

**Bemenet:** pálya-spline referencia + lookahead (alap 500 cm).
**Kimenet:** `Steering` — Float, −1…1.

Számozott lépések a tananyag függvénygráfjában:

1. A bemenetről lekérjük a **Spline Component**-et.
2. **Find Tangent Closest to World Location** node:
   - `World Location` = `Get Actor Location` (az AI-autó helye),
   - **Coordinate Space = World** (kötelező átállítani Localról, mert
     világkoordinátákkal dolgozunk).
   - Kimenet: a pálya iránya (érintővektor) az autóhoz legközelebbi
     pontban.
3. **Normalize** a tangent vektoron (csak az irány számít).
4. **Multiply**: normalizált irány × **500** (a második pin jobb klikk →
   Convert to Float, így vektor × szám). 500 cm = **5 m előrenézés**
   (lookahead): nem a legközelebbi pontra kormányzunk, hanem előrébb
   lévőre — simább, előrelátóbb követés. Nagyobb érték = nyugodtabb, de
   kanyarban lustább; kisebb = pontosabb, de idegesebb.
5. **Add** (vektorösszeadás): `Get Actor Location + (irány × 500)` =
   közelítő célterület 5 méterrel az autó előtt, pályairányban. Ez még
   nem a spline-on van. (Tipp: vezetékre dupla kattintás = reroute node,
   rendezett gráf.)
6. Újra lekérjük a Spline Component-et; **Find Location Closest to
   World Location** node:
   - `World Location` = az 5. lépés előrenéző pontja,
   - **Coordinate Space = World** (itt is kötelező).
   - Kimenet: a spline célpontja, nagyjából 5 méterrel előttünk.
7. **Find Look At Rotation**: `Start` = `Get Actor Location`,
   `Target` = a spline célpont. Kimenet: az a forgás, amellyel az autó
   pontosan a célpont felé nézne.
8. **Delta Rotator** node (a videó javítása, 15:45):
   - `A` = a Find Look At Rotation eredménye (kívánt irány),
   - `B` = `Get Actor Rotation` (az autó aktuális iránya).
   - Kimenet: a két irány különbsége — **relatív** szög, pontosan
     amennyit fordulni kell.
   - ⚠️ **Ez a legfontosabb lépés.** Delta Rotator nélkül a Look At
     abszolút világirányt ad („északkelet felé nézz”), a Map Range
     bemenete értelmetlen lesz, az autó rossz irányba megy és
     körbe-körbe kering (videó 15:21 sikertelen teszt). Kormányzáshoz
     mindig relatív szög kell.
9. A Delta Rotator kimenetén jobb klikk → **Split Struct Pin**; csak a
   **Z (Yaw)** összetevő kell (balra-jobbra kormányzás; Pitch/Roll nem).
10. **Map Range Clamped**: `Value` = Yaw, **In Range A = −90,
    In Range B = 90** (fok; ennél nagyobb eltérés már teljes
    kormányzás), **Out Range A = −1, Out Range B = 1** (a
    `Set Steering Input` tartománya). A „Clamped” miatt a tartományon
    kívüli érték sem lépi túl a −1…1 határt.
11. A Map Range eredménye a függvény `Steering` kimenetére kötve.

**A teljes lánc egyben:**

```text
Get Actor Location
  → Find Tangent Closest to World Location (World)   [merre halad a pálya itt?]
  → Normalize                                          [csak irány]
  → × 500                                              [5 m előrenézés]
  → + Get Actor Location                               [közelítő célterület]
  → Find Location Closest to World Location (World)   [célpont a spline-on]
  → Find Look At Rotation (Start: autó, Target: cél)  [kívánt irány]
  → Delta Rotator (A: kívánt, B: Get Actor Rotation)  [relatív eltérés]
  → Z (Yaw)
  → Map Range Clamped (-90..90 → -1..1)
  → Steering kimenet → Set Steering Input (Tickben)
```

**Bekötés az AI-ban:** C++ Tick → `FollowTrackSpline` → `SetKormany`.
A tananyag állandó **0,5** gáza APEX-ben görbület-alapú gáz/fék +
ügyesség-gázplafon (0 ügyességnél 0,5); tesztmódban marad az állandó
0,5 gáz + 1 kormány (4.2).

### 5.5 APEX bővítések (a videón túl, külön lépésben)

- Sebességfüggő lookahead (C++-ban kész):
  `clamp(500 + sebesség_cm_s × 0,35, 500, 3500)` cm — 0 km/h-nál a
  tananyag 500 cm-e, 100 km/h-nál ~1472 cm, 200-nál ~2444 cm,
  300 felett a 3500 cm-es plafon.
- Racing line oldaloffset a célponton (előzés/elkerülés, az út fél
  szélességének 80%-áig).
- Görbületbecslés előre szakaszonként (`GetMaxGorbulesFok`, S-kanyarban
  sem becsül alá), célsebesség kanyarra, gáz/fék — az állandó 0,5 gáz
  helyett, ügyesség-gázplafonnal.
- Előzés oldaloffset-váltással, követési távolság, ütközéselkerülés
  objektumtípus-raycasttal (fal + autó), cél után lehűlő kör.

---

## 6. BP_Checkpoint — checkpoint-kapu lánc

**Helye:** `Content/Blueprints/Track/BP_Checkpoint`

**Szülő osztály:** `AApexCheckpoint` (C++). A videóban ez a sablon
**Track Gate** actorja (44:07); APEX-ben ugyanez a logika C++-ban van,
a Blueprint csak elhelyezés/beállítás.

### 6.1 A rendszer lényege (videó 44:07)

Minden kapunak van `Next Marker` tulajdonsága, amely a következő kapura
mutat. Így lánc jön létre:

```text
Rajt/Cél → Gate 1 → Gate 2 → ... → Gate N → vissza a Rajt/Célra
```

APEX-ben a lánc **zárt hurok**: a rajt/cél kapu `NextMarker`-e az első
checkpoint, az utolsó kapué a rajt/cél. Így minden körben ugyanaz a
sorrend érvényesül, és üres `NextMarker` sehol nem lehet — a GameMode
BeginPlay-kor végigjárja és ellenőrzi a láncot (üres marker, duplikált
sorszám, árva kapu = log hiba).

Ez akadályozza meg, hogy a játékos átugorja a pálya nagy részét, majd
visszafordulva/rövidítve azonnal célba érjen: az előrehaladás és a
célba érés csak a kapuk megfelelő sorrendű érintésével érvényes.

### 6.2 Komponensek

| Komponens | Típus | Szerep / beállítás |
|---|---|---|
| `ErzekeloDoboz` | Box Collision (C++-ból örökölt, gyökér) | Érzékelési térfogat, nem fizikai fal: QueryOnly, csak Pawn overlap, `Hidden in Game` C++-ból beállítva. Alapméret: 500 cm vastag (haladási irány), 18 m széles, 6 m magas — Blueprintben útszélességhez igazítandó |
| `GateMesh` | Static Mesh (opcionális, Blueprint) | Szerkesztőben látható jelölés; játékban rejtve, vagy LED-kapu (lásd 6.5) |

### 6.3 Változók

| Név | Típus | Alapérték | Szerep |
|---|---|---|---|
| `NextMarker` | AApexCheckpoint ref (C++) | None | A következő kapu (Details panelen, pipettával állítva); zárt lánc, sehol nem lehet üres |
| `bRajtCelVonal` | Boolean (C++) | False | Ez a rajt/cél kapu (pályánként pontosan egy); `NextMarker`-e az első checkpoint |
| `Sorszam` | Integer (C++) | 0 | Sorrend a láncban (rajt/cél = 0, utána 1, 2, …); egyedinek kell lennie, delta-számítás erre épül |
| `SzektorVege` | Integer 0–3 (C++) | 0 | Melyik szektor vége ez a kapu (0 = nem szektorhatár; rajt/cél jellemzően 3) |
| `bCsakEloreIranyban` | Boolean (C++) | True | Csak menetirányú áthaladás számít; a kapu Actor Forward (X) iránya a verseny haladási irányába mutasson |
| `bDRSErzekeloPont` | Boolean (C++) | False | DRS-érzékelő pont jelölése |

### 6.4 Eseménygráf (számozott lépések)

**C++ logika (Blueprintben nem építjük újra)**

1. `ErzekeloDoboz` overlap → csak `AApexVehiclePawn` számít, és csak
   menetirányban (`bCsakEloreIranyban`).
2. A kapu `OnJarmuAthaladt` eseményt küld; a GameMode dönti el, hogy
   ez-e a versenyző következő elvárt kapuja. Ha nem: nem számít
   (rossz sorrend / levágás).
3. Ha igen: delta a legjobb körhöz ennél a checkpointnál, szektoridő
   zárása (`SzektorVege`), lánc léptetése `NextMarker`-re.
4. Rajt/cél kapunál: köridő, legjobb kör, szektoridők átmentése,
   körszám növelése vagy célba érés (`OnKorTeljesitve` / `OnCelbaErt`
   események HUD/eredmény számára). Első körben a rajtrácsról történő
   rajtvonal-átlépés csak a körórát indítja, nem zár kört.

### 6.5 Elhelyezés és láncolás (videó 44:07, 57:54)

1. Előbb a Time Trial sablon level átnézése: Track Gate kijelölése,
   `Next Marker` mező megkeresése a Details panelen; a célvonal
   nagyobb, külön megjelölt kapu. Actor forrásának megmutatása:
   **Ctrl+B** (Browse to Asset).
2. Első kapu behúzása a pályára, forgatás úgy, hogy a kapu síkja
   **merőleges legyen a haladási irányra**, és az Actor Forward (X)
   nyíl a verseny irányába mutasson (irányellenőrzés ehhez mér).
3. Méretezés a pálya **teljes szélességére**: túl keskeny kapu mellett
   szabályosan elhaladva is kimaradhat az aktiválás. `Sorszam`
   sorrendben kiosztva (rajt/cél 0), szektorhatárokon `SzektorVege`.
4. Második kapu elhelyezése későbbi ponton; az **előző** kapu
   kijelölése, `Next Marker` mező **pipetta (eyedropper)** ikonjával
   kattintás a következő kapura. Mindig az előzőn állítjuk a
   következőt — fordítva a logika visszafelé várja a haladást.
5. További kapuk minden fontos pontra (kanyarok, szektorhatárok);
   minden új kapunál a láncolás ismétlése. Több kapu = pontosabb
   pályavégigjárás-kényszer, de több kézi beállítás.
6. Rajt/cél kapu a rajtvonalra, `bRajtCelVonal = True`,
   `SzektorVege = 3`; az utolsó kapu `Next Marker`-e erre mutat, a
   rajt/cél `Next Marker`-e pedig az első checkpointra — **zárt lánc**.
7. **Hidden in Game**: az érzékelő dobozon C++-ból már be van
   kapcsolva; opcionális `GateMesh`-en kézzel kapcsolandó. A kapuk editorban
   látszanak és szerkeszthetők, Play módban eltűnnek, a logika és az
   érzékelés tovább működik (videó 57:54). Alternatíva később: látható
   LED-kapu mesh a világba illesztve (Qiddiya/Singapore éjszaka).
8. Play teszt: a logban „checkpoint (lánc rendben)” üzenet, kör
   érvényesül. Hibás láncnál a GameMode pontos hibát naplóz (üres
   Next Marker, duplikált sorszám, árva kapu, több rajt/cél).

---

## 7. BP_RaceGameMode — versenylogika

**Helye:** `Content/Blueprints/Track/BP_RaceGameMode`
(a `DefaultEngine.ini` `GlobalDefaultGameMode` erre mutat).

**Szülő osztály:** `AApexRaceGameMode` (C++ `AGameModeBase`).

### 7.1 Változók

| Név | Típus | Alapérték | Szerep |
|---|---|---|---|
| `DefaultPawnClass` | Class ref | `BP_CarPlayer` **vagy** None | Kétféle rajt közül pontosan egy: (a) játékosautó a szinten elhelyezve + `DefaultPawnClass = None`/spectator, vagy (b) PlayerStart + `DefaultPawnClass = BP_CarPlayer`, elhelyezett játékosautó nélkül. Mindkettő együtt = két játékosautó! A C++ alapérték mesh nélküli pawn, Blueprintben felülírandó |
| `OsszesKor` | Integer (C++) | 3 | Versenytáv körben (pályánként állítható) |
| `VisszaszamlalasMasodperc` | Float (C++) | **5** | Rajtvisszaszámlálás hossza (videó 20:00) |
| `PozicioFrissitesIdokozMasodperc` | Float (C++) | 0,25 | Pozíció/DRS frissítési időköz |
| `DRSTavolsagCm` | Float (C++) | 10000 | DRS-engedély távolsága az előttünk lévő autótól |
| `VersenyAllapot` | Enum (C++, csak olvasható) | Várakozás | Várakozás / Visszaszámlálás / Fut / Célba ért / Vége |
| `Versenyzok` | Struct tömb (C++, csak olvasható) | üres | Versenyző-állapotok: kör, pozíció, haladás, idők, delta |
| `bCheckpointLancRendben` / `EllenorzottCheckpointSzam` | Boolean / Integer (C++) | — | Láncellenőrzés eredménye BeginPlay után |

### 7.2 Eseménygráf (számozott lépések)

**C++ logika (Blueprintben nem építjük újra)**

1. BeginPlay: pályaspline keresése, checkpoint-lánc ellenőrzése,
   elhelyezett autók regisztrálása (`RegisterRacer`), kezdő pozíciók,
   visszaszámlálás indítása, minden autó rögzítése (gáz/fék/kézifék +
   játékos input tiltása + AI rajtengedély kikapcsolása).
2. Korai gázadás a visszaszámlálás alatt jelzésként rögzül
   (`bKoraiGazJelzes`, HUD `bKoraiRajt`) — büntetés később erre épül.

**Visszaszámlálás (videó 20:00)**

3. A GameMode **5 másodperctől** számol vissza (a sablon 3
   másodpercét a videó 5-re növeli, hogy az AI fair rajtot kapjon),
   egész másodpercenként `OnVisszaszamlalas(5…1)` eseményt küld,
   rajtkor `OnRajt` eseményt. A `WBP_Countdown` csak megjelenít:
   eseményre szám/lámpa animáció, `OnRajt`-ra „RAJT!” és elrejtés.
   Saját időzítő/MultiGate lánc a widgetben nem kell (duplikátum lenne
   és szétcsúszna a GameMode órájával).
4. ⚠️ A videó hibája: a számok nem animálódtak megfelelően — javítás:
   minden eseményhez saját animáció-lejátszás, ellenőrzés Play módban.
5. Rajtkor: versenyóra indul, autók felszabadulnak, HUD megjelenik.

**Pozíciószámítás (APEX bővítés, 0,25 mp-enként)**

6. Haladás folytonos göngyölítéssel: a spline-távolság változása
   adódik az összes haladáshoz, körhatáron átfordulást kezelve. A
   rajtvonal mögötti autó haladása negatív — a naiv
   `(kör−1) × pályahossz + spline-távolság` képlet őt tévesen a
   mezőny élére tenné, mert a spline-távolsága ~pályahossz.
7. Pozíció = hány autó haladása nagyobb (+ célba értek elöl, célidő
   szerint). DRS-engedély ugyanebből, 2. körtől.
8. Körzárás checkpoint-láncból (6.4): köridő, legjobb kör, szektorok,
   delta, célba érés, AI lehűlő kör. Mindenki célba érésekor
   `VersenyAllapot = Vége`, eredmény a `GetEredmenyLista`-ból.

**Szünet**

9. Szünet: Player Controller / Blueprint feladata (`Set Game Paused`,
   `WBP_Pause`: Folytatás / Újraindítás / Kilépés a menübe).

### 7.3 Kulcsértékek

- Visszaszámlálás: **5 mp** (videó 20:00; 3 mp-ről növelve).
- Pozíciófrissítés: 0,25 mp (APEX döntés, nem frame-enként).
- Események Blueprint/HUD felé: `OnVisszaszamlalas`, `OnRajt`,
  `OnKorTeljesitve`, `OnCelbaErt`.

---

## 8. WBP_HUD — magyar HUD

**Helye:** `Content/Blueprints/UI/WBP_HUD`

**Szülő osztály:** `User Widget` (UMG). Minden felirat magyarul; a
projekt nyelve `hu` (`DefaultEngine.ini` / `DefaultGame.ini`).

### 8.1 Elrendezés és feliratok

| Elem | Felirat | Tartalom / forrás | Pozíció |
|---|---|---|---|
Minden adat egyetlen forrásból: `AApexRaceGameMode::GetJatekosHUDData()`
→ `FApexHUDData` struct (C++, `ApexHUDData.h`). A widget nem olvas
közvetlenül autót/GameMode mezőket.

| Elem | Felirat | `FApexHUDData` mező | Pozíció |
|---|---|---|---|
| Sebesség | **SEBESSÉG** | `SebessegKmh` | jobb alsó, nagy szám |
| Fokozat | **FOKOZAT** | `Fokozat` (R/N/1–8), `FordulatszamRPM`/`MaxFordulatszamRPM` sáv | sebesség mellett |
| Pedálok | — | `Gazallas`, `Fekallas`, `Kormanyallas` sávok | sebesség alatt |
| Kör | **KÖR** | `Kor / OsszesKor` (pl. 2/3), `Szektor` | bal felső |
| Pozíció | **POZÍCIÓ** | `Pozicio / MezonyLetszam` (pl. 3/20) | bal felső, kör alatt |
| Köridő | **KÖRIDŐ** | `AktualisKorido`, `LegjobbKorido`, `UtolsoKorido` | jobb felső |
| Delta | **KÜLÖNBÖZET** | `DeltaMasodperc` (checkpointnál, negatív = zöld), `KulonbozetElotteCm`/`KulonbozetMogotteCm` méterben | köridő alatt |
| Szektor | **SZEKTOR** | `SzektorIdok`, `UtolsoKorSzektorIdok` | jobb felső |
| Gumi | **GUMI** | `Gumikopas` % | bal alsó |
| Üzemanyag | **ÜZEMANYAG** | `UzemanyagSzint` % | bal alsó, gumi alatt |
| Sérülés | **SÉRÜLÉS** | `Serules` % | bal alsó |
| DRS | **DRS** | `bDRSAktiv` / `bDRSElerheto` jelzés | sebesség felett |
| ERS / Nitro | **ERS** / **NITRO** | `ERSToltottseg`/`bERSAktiv`, `NitroToltottseg`/`bNitroAktiv` sáv | DRS mellett |
| Box jelzés | **BOXBA HÍVÁS** | `bBoxbaHivas` vagy `bBoxKiallasSzukseges` esetén villog | középen felül |
| Üzenet | — | `VersenyAllapot` + `VisszaszamlalasHatravan`, `bKoraiRajt`, `bJatekosCelbaErt`/`CelIdo`, „UTOLSÓ KÖR” | középen |

### 8.2 Változók

| Név | Típus | Szerep |
|---|---|---|
| `GameModeRef` | AApexRaceGameMode ref | Egyetlen adatforrás: `GetJatekosHUDData()` |
| `HUDData` | FApexHUDData struct | Képkockánként frissített másolat bindingekhez |
| `SpeedText` / `GearText` / `LapText` / `PositionText` | Text Block | Kötött (binding) szövegmezők |
| `LapTimeText` / `BestLapText` / `DeltaText` | Text Block | Idők |
| `TyreBar` / `FuelBar` / `ERSBar` | Progress Bar | Százalékos sávok |
| `DRSIndicator` | Border/Image | Színváltás állapot szerint |

### 8.3 Eseménygráf (számozott lépések)

**Event Construct**

1. `Get Game Mode` → cast `AApexRaceGameMode` → `GameModeRef`.
2. Eseményekre feliratkozás: `OnVisszaszamlalas`, `OnRajt`,
   `OnKorTeljesitve`, `OnCelbaErt` (üzenetek, animációk).
3. Alapfeliratok beállítása (SEBESSÉG, FOKOZAT, KÖR, POZÍCIÓ, KÖRIDŐ,
   GUMI, ÜZEMANYAG, DRS, ERS) — statikus szövegek a Designerben,
   nem kódból.

**Binding függvények (minden frame-ben a UMG hívja)**

4. Tick/binding elején egyszer: `HUDData = GameModeRef.GetJatekosHUDData()`,
   minden binding ebből a structból olvas (nem autónként külön lekérdezés).
5. Szövegek a C++ segédekkel formázva, ahol van: `SebessegSzoveg`,
   `FokozatSzoveg`, `KorSzoveg`, `PozicioSzoveg`, `KoridoSzoveg`
   (`1:23.456`), `DeltaSzoveg` (előjeles), `KulonbozetSzoveg` (méter),
   `AllapotSzoveg` (visszaszámlálás/RAJT!/CÉLBA ÉRTÉL!).
6. Sávok százaléka: `Gumikopas`, `UzemanyagSzint`, `ERSToltottseg`,
   `NitroToltottseg`, pedálok (0–1).
7. DRS jelzés színe: nyitva = zöld, engedélyezett = sárga,
   zárva/nem elérhető = szürke. Delta: negatív zöld, pozitív piros.

**Event Tick (csak ha szükséges)**

8. Villogó jelzések (BOXBA HÍVÁS, UTOLSÓ KÖR, KORAI RAJT) ütemezése;
   a többi adat bindinggel frissül, nem Tickben írjuk ki.

**Láthatóság**

9. HUD ki/be (H billentyű, Player Controller) → `Set Visibility`.

---

## 9. Garázs és menü widgetek

Mind `User Widget` szülővel, `Content/Blueprints/UI/` alatt, magyar
feliratokkal. Közös szabály: gombok egérrel és kontrollerrel is
navigálhatók (fókusz), `Esc` = vissza.

### 9.1 WBP_MainMenu — főmenü

**Változók:** nincs lényegi; állapotot a Game Instance tartja később.

**Eseménygráf:**

1. `Event Construct`: egérkurzor megjelenítése, input mód UI.
2. Gomb **VERSENY** → `WBP_TrackSelect` megnyitása.
3. Gomb **GARÁZS** → `WBP_Garage` megnyitása.
4. Gomb **BEÁLLÍTÁSOK** → grafika/hang/irányítás oldal (később).
5. Gomb **KILÉPÉS** → `Quit Game`.

### 9.2 WBP_Garage — garázs

**Szerep:** autóválasztás osztályonként (F1/GT3/Hypercar/NASCAR/utcai),
színválasztás, teljesítmény adatok.

**Változók:**

| Név | Típus | Szerep |
|---|---|---|
| `SelectedClass` | Enum | Kiválasztott osztály |
| `SelectedCar` | Class ref | Kiválasztott autó Blueprint |
| `SelectedColor` | Material Instance ref | Karosszéria szín |
| `PreviewCar` | Actor ref | 3D előnézeti autó a garázs levelben |

**Eseménygráf:**

1. `Event Construct`: osztályfülek feltöltése (F1, GT3, HYPERCAR,
   NASCAR, UTCAI), alapértelmezett GT3.
2. Autólista görgethető sávban; kijelöléskor `PreviewCar` mesh és
   adatok frissítése (teljesítmény, végsebesség, súly — Chaos setupból).
3. Színválasztó: Material Instance lista (mint az AI `Colors` tömbje);
   `Set Material` a helyes Element Index-szel az előnézeten.
4. Gomb **KIVÁLASZTÁS** → választás mentése (Game Instance / SaveGame),
   vissza a főmenübe vagy pályaválasztásra.
5. Gomb **VISSZA** (`Esc`) → `WBP_MainMenu`.

### 9.3 WBP_TrackSelect — pályaválasztás

**Változók:** `SelectedTrack` (Enum: Qiddiya/Singapore/Miami/Suzuka),
`LapCount` (Integer, alap 3), `OpponentCount` (Integer),
`Difficulty` (Enum: Könnyű/Közepes/Nehéz/Profi).

**Eseménygráf:**

1. Pályakártyák: **QIDDIYA** (éjszaka), **SINGAPORE** (éjszaka, nedves),
   **MIAMI** (aranyóra), **SUZUKA** (naplemente) — kép, hossz, körök.
2. Körszám és ellenfélszám léptető gombokkal.
3. Gomb **RAJT** → `Open Level` a kiválasztott pályára
   (`/Game/Maps/<Pálya>/<Pálya>`), a beállítások Game Instance-ben
   átadva a `BP_RaceGameMode`-nak.
4. Gomb **VISSZA** → `WBP_MainMenu`.

### 9.4 WBP_Countdown — rajtvisszaszámlálás

**Szerep:** az 5 másodperces visszaszámlálás megjelenítése (videó
20:00, lásd 7.2). Feliratok: 5–1 számok, majd **RAJT!** APEX változat:
5 lámpa sorban kigyulladva. Az órát a GameMode adja, a widget nem
számol maga.

**Eseménygráf:**

1. `Event Construct`: feliratkozás a GameMode `OnVisszaszamlalas` és
   `OnRajt` eseményeire; szám/lámpák alaphelyzet.
2. `OnVisszaszamlalas(N)`: N kiírása/lámpa gyújtása + animáció
   lejátszása (a videó hibája az elmaradt animáció volt).
3. `OnRajt`: **RAJT!** felirat, widget elrejtése 1 mp után.

### 9.5 WBP_Pause — szünet

**Eseménygráf:**

1. Gomb **FOLYTATÁS** → `Set Game Paused (False)`, widget bezárása.
2. Gomb **ÚJRAINDÍTÁS** → `Restart Level` / pálya újranyitása.
3. Gomb **KILÉPÉS A MENÜBE** → `Open Level` főmenü, szünet feloldása.

### 9.6 WBP_RaceResults — eredmény

**Változók:** `Results` (struct tömb: pozíció, név, legjobb kör,
különbség).

**Eseménygráf:**

1. `Event Construct`: eredménytábla feltöltése a GameMode `Racers`
   rendezett listájából; fejléc: **EREDMÉNY**, oszlopok: **POZÍCIÓ**,
   **VERSENYZŐ**, **LEGJOBB KÖR**, **KÜLÖNBÖZET**.
2. Gomb **ÚJ VERSENY** → pályaválasztás; gomb **FŐMENÜ** → főmenü.

---

## 10. Építési sorrend és ellenőrző lista

A sorrend a videó menetét követi; minden lépés Play teszttel zárul,
mielőtt a következő elkezdődne. Futtatás László Windows/RTX gépén,
`F:\ApexMotorsport_UE5\` alatt.

1. [ ] Projekt megnyitása UE 5.6 editorban; pluginok (ChaosVehicles,
       Niagara, MetaSounds, Enhanced Input) engedélyezve; C++ modul
       (`ApexMotorsport`) fordul.
2. [ ] Vehicle template tartalom importálása/másolása; Play: sablon
       autó vezethető.
3. [ ] `BP_CarPlayer` (`AApexVehiclePawn` szülő) a sablon mesh/setup
       átvételével; kamera 450/100 (C++ alapérték); szín kék;
       `bJatekosAuto = True`.
4. [ ] `BP_CarAI` duplikálással; `AIControllerClass` +
       `AutoPossessAI` beállítva; tesztmód (`bSplineKovetesAktiv =
       False`): gáz **0,5**, kormány **1** → autó körbe megy.
5. [ ] `BP_TrackSpline` (`AApexTrackSpline` szülő) egy pályán; zárt
       spline kirajzolva (`Alt`+húzás, `End` snap, Closed Loop),
       `RajtTavolsagCm` ellenőrizve.
6. [ ] Tesztmód kikapcsolva; Play: AI követi a spline-t
       (`FollowTrackSpline` C++-ban, 5.4 recept; Delta Rotator!).
7. [ ] Motorhangolás mindkét autón: `Max Torque = 500`,
       `Max RPM = 3500`; újrateszt kanyarokban.
8. [ ] Színek: Material Instance-ok, `Colors` tömb, Element Index
       ellenőrzése; kézi kiosztás példányonként; rajtrács térközzel,
       `End` talajra igazítás.
9. [ ] `BP_Checkpoint` (`AApexCheckpoint` szülő) **zárt** lánc a
       pályán; `Next Marker` pipettával, `Sorszam`/`SzektorVege`/
       `bRajtCelVonal` kitöltve, kapuk Forward iránya versenyirányban;
       Play: logban „lánc rendben”, kör érvényesül.
10. [ ] Checkpointok `Hidden in Game` (érzékelő C++-ból); Play: kapuk
        nem látszanak, logika működik.
11. [ ] `BP_RaceGameMode` (`AApexRaceGameMode` szülő): **5 mp**
        visszaszámlálás, pozíciószámítás, körlogika;
        `DefaultPawnClass` és elhelyezett játékosautó nem dupláz;
        `WBP_Countdown` esemény-animáció ellenőrzése.
12. [ ] `WBP_HUD` magyar feliratokkal (SEBESSÉG, FOKOZAT, KÖR,
        POZÍCIÓ, KÖRIDŐ, KÜLÖNBÖZET, GUMI, ÜZEMANYAG, DRS/ERS) a
        `FApexHUDData` structból; bindingek tesztje.
13. [ ] Menük: `WBP_MainMenu`, `WBP_Garage`, `WBP_TrackSelect`,
        `WBP_Pause`, `WBP_RaceResults`; navigáció egérrel és
        kontrollerrel.
14. [ ] Négy pálya váza (Qiddiya, Singapore, Miami, Suzuka): Open
        World level, Landscape + Landscape Spline út külön layeren,
        spline mesh, GameMode + PlayerStart, AI spline, checkpoint
        lánc pályánként.
15. [ ] Környezet: Exponential Height Fog (volumetrikus), foliage
        sűrűség-kontrollal, Nanite mesh-ek, HLOD; FPS és frame time
        mérése valódi GPU-n, screenshot chase + cockpit nézetből.

## 11. Gyakori hibák

| Tünet | Valószínű ok | Javítás |
|---|---|---|
| AI körbe-körbe megy, rossz irányba kormányoz | Abszolút szög relatív helyett (nincs Delta Rotator) | `Delta Rotator` beiktatása: A = kívánt irány, B = `Get Actor Rotation` (videó 15:45) |
| AI a spline végén falnak megy / elakad | Spline nem zárt, vagy pontok rossz sorrendben | `Closed Loop` bekapcsolása, pontsorrend ellenőrzése |
| AI idegesen rángat / kanyarban lustán követ | Lookahead túl kicsi / túl nagy | 500 cm alapról hangolni; APEX-ben sebességfüggő lookahead |
| Szín nem a karosszérián változik | Rossz Material Element Index | Kézzel megkeresni a karosszéria indexét, azt használni |
| AI autók induláskor ütköznek, kipörögnek | Rajtrács térköz nélkül, autók egymáson | Térköz a rajtrácson, `End` talajra igazítás, irány ellenőrzése |
| Játékos vagy AI igazságtalanul gyorsabb | Eltérő Max Torque / Max RPM | Mindkettőnél 500 / 3500, eltérés csak tudatos teszteléssel |
| Visszaszámlálás számai nem animálódnak | Animáció nem követte az 5 mp-es kibővítést | Minden számhoz saját animáció + 1 mp ütem (videó 1.5) |
| Play figyelmeztet, verseny nem zárul le | Hiányzó rajt/cél vagy üres `Next Marker` a zárt láncban | Log hibaüzenete alapján javítani: zárt lánc, egy `bRajtCelVonal`, egyedi `Sorszam` |
| Rajtrács hátsó autója áll az élen a HUD-on | Pozíció naiv spline-távolságból (rajtvonal mögött ~pályahossz) | C++ folytonos haladásgöngyölítés; `RajtTavolsagCm` ellenőrzése |
| Két játékosautó van a pályán | Elhelyezett `BP_CarPlayer` + `DefaultPawnClass` spawn egyszerre | Csak az egyik rajtmód (7.1) |
| Játékos elindul visszaszámlálás alatt | Input nincs tiltva, csak az autó rögzítve | C++ `SetVezetesTiltva`; korai gáz jelzésként rögzül |
| Checkpoint visszafelé áthaladva is érvényesül | Kapu Forward iránya rossz, vagy irányellenőrzés kikapcsolva | Kapu X nyila versenyirányba, `bCsakEloreIranyban = True` |
| Szabályos kör nem érvényesül | Kapu túl keskeny / rosszul forgatott | Kapu a pálya teljes szélességére, síkja merőleges a haladási irányra |
| Checkpoint kapuk látszanak játékban | `Hidden in Game` kikapcsolva | Minden kapun bekapcsolni, vagy LED-kapu mesh-t tenni helyette |
| Kamera túl magas, „játékautós” | Socket Offset Z túl nagy | 100 alapérték, Target Arm Length 450 (videó 47:41) |
| FPS zuhan növényzetnél | Túl sűrű foliage | Sűrűség csökkentése, Nanite, HLOD, World Partition streaming |
| Spline lekérdezés rossz térben számol | Coordinate Space Local maradt | Mindkét Find node-nál **World** (videó 08:17) |
| AI nem találja a spline-t | Nincs `BP_TrackSpline` példány a szinten, vagy több van | Pályánként pontosan egy spline; log figyelmeztetést ellenőrizni |

---

*Készült a tananyag (`TANANYAG.md`) és az UE5 racing skill alapján.
A Blueprintek editorban, László Windows/RTX gépén épülnek meg és
tesztelődnek; ez a terv a váz, nem kész játék.*
