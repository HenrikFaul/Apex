# APEX Motorsport UE5 — Ellenőrző lista

Pipálható haladásjelölés a tananyag fejezetei alapján.
Videó: https://www.youtube.com/watch?v=eYM0x9OwVlg (59:23) ·
Magyar tananyag: `workspace/apex-assets/ue5-course/TANANYAG.md` ·
Lépések: [WINDOWS_BUILD_UTMUTATO.md](WINDOWS_BUILD_UTMUTATO.md)

Használat: minden kész lépésnél írd át a `[ ]`-t `[x]`-re. Egy fejezet csak
akkor kész, ha a Play-tesztje is lefutott, nem csak a node-ok állnak.

---

## 0. Előkészület (Windows gép)

- [ ] Epic Games Launcher telepítve, bejelentkezve
- [ ] Unreal Engine **5.6** telepítve (Templates + Starter Content komponensekkel)
- [ ] NVIDIA driver frissítve (RTX 5060 Ti), gép újraindítva
- [ ] Visual Studio 2022 + „Game development with C++" workload telepítve
- [ ] Projekt kicsomagolva ide: `F:\ApexMotorsport_UE5\` (rövid, ékezetmentes útvonal)
- [ ] `.uproject` megnyílik; C++ modulok lefordultak (ha vannak)
- [ ] Shader-fordítás első megnyitáskor lefutott

## 1. Alap: Vehicle template és AI-autó (00:00–19:58)

- [ ] **00:30** — Projekt: Games → Vehicle template, Blueprint, **Time Trial** variáns
- [ ] **01:07** — Template kipróbálva: Play, autó vezethető; Time Trial pálya megnyitva, Play rendben
- [ ] **01:48** — Sports Car gyerekosztály duplikálva → `BP_CarAI` (szülőt nem duplikáltuk; inputlogika maradhat, AI-nál nem sül el)
- [ ] **03:00** — Teszt: AI tesztmód (`bSplineKovetesAktiv=False`, gáz **0.5**, kormány **1**); Play: AI köröz
- [ ] **05:08** — `BP_TrackSpline` létrehozva (Actor + Spline Component), Compile + Save
- [ ] **06:16** — Spline kirajzolva a pályára: Alt+húzás új pont, minden pontnál **End** (talajra snap)
- [ ] **08:17** — `FollowTrackSpline` függvény váza: bemenet `BP_TrackSpline` Object Reference, kimenet Steering (Float)
- [ ] **08:17** — Tangent: Find Tangent Closest to World Location, **Coordinate Space: World**, Normalize, ×**500** lookahead, + Get Actor Location
- [ ] **10:48** — Célpont: Find Location Closest to World Location (World) → Find Look At Rotation → Z (Yaw) → Map Range Clamped **−90…90 → −1…1**
- [ ] **13:37** — Bekötés: AI vezérlő megtalálja a `BP_TrackSpline`-t; Tick → FollowTrackSpline → kormány (C++-ban kész, Blueprintben nem duplikáljuk)
- [ ] **15:21** — Első teszt lefutott (ha rossz irányba megy, az a várt hiba — lásd következő pont)
- [ ] **15:45** — **Delta Rotator** beiktatva (A: Look At Rotation, B: Get Actor Rotation), Z kimenet a Map Range-be — relatív szög, nem abszolút
- [ ] **16:37** — Második teszt: AI követi a spline-t
- [ ] **18:01** — Sebességhangolás AI + játékos autón egyformán: Max Torque **500**, Max RPM **3500**
- [ ] **19:44** — Újrateszt rendben, konzolhibák feljegyezve

## 2. Rajt, színek, pálya, anyagok (20:01–39:59)

- [ ] **20:01** — Start widget visszaszámlálás **5**-ről: 5→4→3→2→1→GO, minden lépéshez Play Animation, Compile + Save hibamentes
- [ ] **22:22** — Karosszériaanyagok duplikálva (kék, zöld, lila Material Instance)
- [ ] **22:22** — Set Material Construction Scriptben, **Element Index** ellenőrizve (sablon karosszéria: 1)
- [ ] **22:22** — Colors tömb (Material Array) + Random Array Item bekötve; játékosautó kék, a kék nincs az AI-listában
- [ ] **25:48** — Több AI-autó tesztelve; spawn-ütközés nincs (rajtrács térköz)
- [ ] **25:48** — Kézi színkiosztás példányonként; véletlen logika állapota kommenttel jelölve, ha leválasztottuk
- [ ] **28:07** — Új **Open World** level; Landscape Mode; **külön spline layer**
- [ ] **28:07** — Landscape spline zárt hurkot alkot, pontok a pálya vonalán
- [ ] **31:17** — Spline mesh út hozzáadva, level mentve
- [ ] **31:17** — GameMode Override = Time Trial Game Mode; egyetlen PlayerStart, haladási irányba néz
- [ ] **31:17** — Play teszt az új pályán (fekete képernyő / rossz spawn esetén javítva)
- [ ] **34:00** — Fű- és aszfaltanyag importálva Fabról/Bridge-ről (licenc rögzítve)
- [ ] **35:43** — Fűanyag a Landscape **parent**-hez rendelve; TextureCoordinate tiling **0,1 × 0,1**
- [ ] **35:43** — Út belső anyaghelyén aszfalt, szegélyanyag megmaradt, aszfalt elég sötét
- [ ] **38:05** — World Partition **Enable Streaming** kikapcsolva, mentés + level újratöltve, távoli terep rendben
- [ ] **39:04** — AI-autók a rajtnál, jó irányban, nem spawnolnak egymásba, színek elkülönülnek

## 3. Checkpoint, kamera, környezet (40:01–59:19)

- [ ] **40:01** — Autók talajra igazítva (**End**), színek eltérnek, játékosautó megkülönböztethető
- [ ] **40:51** — Track Spline az első autó elől indul, pálya középvonalát követi, pontok a felszínen (felülnézetből ellenőrizve)
- [ ] **40:51** — Spline **zárt hurok** (APEX-ben kötelező; a videóban itt még nem teljes a kör)
- [ ] **43:02** — AI-teszt: mezőny követi a spline-t, kitolás után visszatér az útvonalra
- [ ] **44:07** — Track Gate kapuk a pálya teljes szélességében, haladásra merőlegesen
- [ ] **44:07** — `Next Marker` **zárt** lánc végig kötve; rajt/cél kapu `bRajtCelVonal` jelöléssel, annak Next Markere az első checkpoint (APEX C++ láncellenőrzés logban rendben)
- [ ] **44:07** — Play: nincs hiányzó célvonalra vonatkozó figyelmeztetés; kör/cél működik
- [ ] **47:41** — Kamera: Spring Arm Target Arm Length **450**, Socket Offset Z **100**; vezetés közben belátható az út
- [ ] **49:15** — Exponential Height Fog beállítva, Volumetric Fog bekapcsolva, látótávolság biztonságos
- [ ] **50:26** — Környezeti csomag importálva Fabról (verziókompatibilitás ellenőrizve, licenc rögzítve)
- [ ] **51:21** — Fák festve Foliage módban (pályaszél, kanyarok, rajt); Density ~**10**, Scale **1,5–1,8**
- [ ] **53:31** — Szélmozgás visszafogva: törzs sway ~**0,1**, levél Intensity/Speed ~**0,1**
- [ ] **55:01** — Sziklák/rönkök ritkán, csak a kívánt foliage típus aktívan festve
- [ ] **55:01** — Nanite be a foliage/prop mesh-eken; FPS foliage után mérve (`stat unit`)
- [ ] **57:54** — Minden kapun **Hidden in Game** bekapcsolva (szerkesztőben látszik, játékban nem) — vagy látható LED-kapu készült
- [ ] **58:28** — Teljes kör tesztelve mezőnnyel; összegzés/továbbfejlesztési lista áttekintve

## 4. APEX-bővítések (tananyagon túl)

- [ ] Pálya-spline importálva a `Tracks/*.json` alapján (egység ellenőrizve: UE = cm), zárt hurok
- [ ] Autó importálva az `AssetPipeline` alapján (Nanite, egyszerű collision, pivot/scale rendben, licenc rögzítve)
- [ ] Blueprintek a `Docs/BLUEPRINT_TERV.md` szerint (BP_CarPlayer, BP_CarAI, osztály-setupok; C++ szülők: AApexVehiclePawn / AApexAIController / AApexTrackSpline / AApexCheckpoint / AApexRaceGameMode)
- [ ] Magyar HUD (POZÍCIÓ, KÖR, KÖRIDŐ, LEGJOBB KÖR, KÜLÖNBÖZET, SEBESSÉG/FOKOZAT) a FApexHUDData structból
- [ ] Pozíció spline-távolságból, szektoridők, kör-érvényesítés
- [ ] AI: sebességfüggő lookahead, görbület-alapú fék/gáz, racing line offset
- [ ] Teljesítmény-preset RTX-re: Lumen, Nanite, Virtual Shadow Maps, DLSS
- [ ] FPS és GPU frame time mérve valódi GPU-n, felbontás + DLSS-mód feljegyezve

## 5. Csomagolás és visszaküldés

- [ ] Project Settings: Game Default Map és Global Default GameMode beállítva
- [ ] Packaging: **Shipping**, **Use Pak File** be, cook map lista teljes
- [ ] Platforms → Windows → Package Project kész, hiba nélkül
- [ ] Csomagolt build tesztelve (indulás, pálya, AI, kör, kilépés)
- [ ] Screenshot chase nézetből (magyar HUD-dal)
- [ ] Screenshot cockpit nézetből
- [ ] Screenshotok + FPS/frame time + esetleges log visszaküldve ellenőrzésre
