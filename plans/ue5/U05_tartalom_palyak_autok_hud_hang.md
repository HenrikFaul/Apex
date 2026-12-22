# U05 — Tartalom: négy fiktív pálya, három autó, magyar HUD (UMG), hang (MetaSounds), alap box, termékhurok

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | UE5 |
| Előfeltétel | U04 (grafikai szintek, mesteranyagok és validátoruk, `ApexWetness`, mérőkamerák, felvételi protokoll, `ApexFrameLog`, képelemzők), rajta át az U01–U03 (kapufuttató, `ApexCore`, jelút, telemetria, pályaadat-csővezeték, versenybíró, AI). Közös séma a web sávval: pályaadat (W05 ↔ U03), járműparaméter (W06 ↔ U02) |
| Érintett könyvtárak | `ue5/Source/**`, `ue5/Data/**` (`Tracks`, `Vehicles`, `UI`, `Audio`, `Input`, `Gates`; a `Graphics` alatt csak az új pályák vízmezői és anyagpéldány-sorai), `ue5/Tools/**` (`content`, `track`, `vehicle`, `Gates`), `ue5/Docs/**`, `ue5/Evidence/U05/**`; szkripttel létrehozott assetek: `/Game/Apex/Tracks/<Id>/`, `/Game/Apex/Vehicles/<id>/`, `/Game/Apex/Environment/Kits/<kit>/`, `/Game/Apex/UI/`, `/Game/Apex/Audio/`, `/Game/Apex/Maps/L_Menu` |
| Tiltott területek | a legacy és a `game/**` (csak olvasható); valódi márka-, pálya-, sorozat-, versenyző-, szponzornév és -logó; más játékból kinyert tartalom; nem kereskedelmi vagy ismeretlen licencű asset; szkript nélküli, kézzel kattintott asset; saját időt számoló vagy modell nélküli értéket mutató HUD; rajtot indító animáció; néma tartalék; az U02 fizikai adatainak és az U03 szabályainak módosítása |
| Kapcsolódó hibák | DEF-042 (tartalom nélküli váz). Tanulságként: DEF-002 (tárgy az úttesten), DEF-003 (kamera a karosszériában), DEF-024 és DEF-039 (nem kiadható modell, valódi név), DEF-025 (hiúsági háromszögszám), DEF-029 és DEF-040 (képkockánkénti írás; csonkolt, dekorációs HUD), DEF-041 (szintetizált motorhang) |
| Kapcsolódó kapuk | U05-G1…G10; megfelelők: QG-LEGAL-01 (G2), QG-STAB-02 és -03 (G4), QG-HUD-01 (G5), QG-AUDIO-01 (G6), QG-VIS-01 pályánként (G8); a QG-HAND-01…04 megfelelői újrafuttatva minden új autóra (G3) |
| Átvett elemek | a vázból: a csak olvasható HUD-pillanatkép elve, a kerék-névszabály, a szürke-doboz lépés; a web sávból: W14 (csomópont-szerződés, keretek), W15–W16 (pályaidentitás, pályakártya), W17 (HUD-számok), W18 (hangszámok), W10 (box-állapotgép); az U04-ből: a V-, W- és F-próbák, a `packaged` címke és a pályakártya szerkezete — a négy új pályán változatlan eljárással |
| Közös szabályok | `plans/KOZOS_ALAP.md`, `plans/SPRINT_TERKEP.md` U05 szakasza, a kézikönyv 2., 7., 9.4, 10., 11., 12.2 és 14. fejezete |

**Az UE5 sáv alapszabálya:** az ügynök Linuxon, motor és GPU nélkül dolgozik; bináris assetet nem készít, képet és hangot nem érzékel. Ezért (a) ami adat, logika vagy ellenőrző, az az `ApexCore`-ban vagy Python-eszközben él, és a CI igazolja; (b) minden editoros lépés idempotens szerkesztő-szkript (U01 4.8), kézi lépés csak dokumentált kivétel, képernyőképpel visszaigazolva; (c) minden kép-, hang- és vezetési állítás a tulaj Windows + RTX gépén (T-REF; 1920×1080, `high`, DX12), csomagolt buildben, egy paranccsal (`Run-Gate.ps1 -Gate <kapu>`) mért adat — bizonyíték (`ue5/Evidence/U05/<kapu>/`) nélkül **NOT RUN**. Látványt és hangot a tulaj pontoz, nem a fejlesztő.

## 1. Cél és eredmény

**Cél:** négy fiktív pálya és három autóosztály **játszható, jogtiszta** tartalommal, magyar HUD-dal, hanggal, alap boxszal és teljes termékhurokkal — úgy, hogy az U02–U04 mért tulajdonságai (vezethetőség, versenyszabály, látvány-költség) nem romlanak.

**Mérhető eredmények:**

1. Az új logika és minden ellenőrző motor nélkül tesztelt (U05-G1).
2. A csomag minden assetje mögött terjesztést engedő nyilvántartási sor áll (U05-G2).
3. Mindhárom végleges autó vezethető és ellenőrizhető: az U02 kalibrációja és a QG-HAND megfelelői újramérve (U05-G3); a belső nézet képtesztje teljesül (U05-G4).
4. A HUD 1280×720-on legfeljebb 12%-ot fed, hat méreten csonkolás nélküli, minden értéke élő, mérvadó forrásból jön (U05-G5).
5. A hang gépi próbái és a 15 pontos hallgatási lista megfelelnek (U05-G6).
6. A rajt a látványelemek hibájától független; a box és a termékhurok végigjárható; a mentés verziózott (U05-G7).
7. Négy pályakártya, tengelyenként legalább 2 ponttal (U05-G8); a futammátrix minden sora kitöltve (U05-G9); pályánként egy kézi futam jegyzőkönyve (U05-G10).

**Nem cél:** teljesítmény-mátrix, streamelés, Shipping-csomag (U06, ADR-U10); kopás-, üzemanyag-, sérülésmodell, DRS, hibrid — az U02 ide utalta, a döntés: **modell nélkül kijelző sincs** (4.8), a modell sprint utáni tétel; büntetés-rendszer; visszajátszás, karrier, többjátékos mód.

## 2. Kiinduló állapot

A váz az U05 területén tervet és adatstruktúrát ad, működő tartalmat nem. A statikus olvasás szerint:

- **HUD — struct van, felület nincs; képkockánkénti olvasásra tervezve.** [ue5/Source/ApexMotorsport/ApexHUDData.h:2] `// A HUD widget (UMG/Blueprint) minden képkockában ebből az egy structból olvas,` — widget-kód nincs. Ez a DEF-029 és a DEF-040 mintája UE-ben.
- **A HUD saját időt számol, képkockánként halmozott órából.** [ue5/Source/ApexMotorsport/ApexRaceGameMode.cpp:651] `HUD.AktualisKorido = (VersenyAllapot == EApexRaceState::Fut && !Versenyzo->bCelbaErt)`; az alapja [ue5/Source/ApexMotorsport/ApexRaceGameMode.cpp:328] `VersenyIdo += DeltaSeconds;`. A kézikönyv 2. fejezete szerint a HUD a mérvadó köridőt olvassa.
- **Díszlet-adat.** Nitró ([ue5/Source/ApexMotorsport/ApexHUDData.h:134] `float NitroToltottseg = 1.0f;`); a HUD-összeállító saját küszöbéből adódó boxjelzés ([ue5/Source/ApexMotorsport/ApexRaceGameMode.cpp:636] `JatekosAuto->Gumikopas > 0.8f`).
- **Formázás.** Tizedespont a magyar tizedesvessző helyett ([ue5/Source/ApexMotorsport/ApexHUDData.h:226] `return FString::Printf(TEXT("%d:%02d.%03d"), Perc, MasodpercResz, EzredResz);`); kódba égetett felirat szövegtábla nélkül ([ue5/Source/ApexMotorsport/ApexHUDData.h:232] `return FString::Printf(TEXT("POZÍCIÓ %d/%d"), Pozicio, MezonyLetszam);`).
- **Rajt.** A visszaszámlálás a játékszál képkocka-idejéből fogy ([ue5/Source/ApexMotorsport/ApexRaceGameMode.cpp:291] `VisszaszamlalasHatravan -= DeltaSeconds;`).
- **Box — gombnyomásra nullázás.** [ue5/Source/ApexMotorsport/ApexVehiclePawn.cpp:504] `void AApexVehiclePawn::BoxKiallas()`; boxutca, sebességzóna, megállóhely, kiengedés a kódban nincs.
- **Hang — semmi.** Hangkód és hangasset nincs; a terv képkockánkénti paraméterfrissítést ír ([ue5/Docs/BLUEPRINT_TERV.md:219] `17. Blueprint Tick csak megjelenítésre: motorhang paraméter frissítése`).
- **Menü, mentés — csak terv, valódi pályanevekkel.** [ue5/Docs/BLUEPRINT_TERV.md:778] `(Enum: Qiddiya/Singapore/Miami/Suzuka),`; a csomagolási lista nem létező pályára mutat ([ue5/Config/DefaultGame.ini:47] `+MapsToCook=(FilePath="/Game/Maps/Qiddiya/Qiddiya")`); mentési séma nincs.
- **A pályatervek valódi helyszínek „felismerhető" mását írják elő.** [ue5/Tracks/PALYAEPITES.md:46] `felismerhető, de generikus megformálásban készülnek.`; [ue5/Tracks/landmarks.json:1] `"name_hu":"Óriáskerék (Flyer jelleg)"` — ez a DEF-039 kockázata.
- **Az autójegyzék nem kiadható forrás.** 78 valódi márkájú modell ([ue5/AssetPipeline/cars_manifest.json:118] `"id": "2009-ferrari-f60",`) modellmegosztó oldalról ([ue5/AssetPipeline/cars_manifest.json:311] `"source": "Sketchfab optimized",`), licencmező nélkül (a „licen" szótő a fájlban nem fordul elő). A repó gyökerének nyilvántartása maga rögzíti: [ASSETS_LICENSES.md:33] `**Licenc: ismeretlen** — a fájlokhoz nem tartozott licencadat. Használat:`. Az ellenőrzőlista áruházi oldalt fogad el igazolásnak ([ue5/AssetPipeline/import_checklist.md:11] `- [ ] Licenc igazolt (Sketchfab/Fab/stb., licenctípus rögzítve); EA/Codemasters ERP mod **nem** szerepel`) — a kézikönyv 10.1 pontja szerint ez önmagában nem válasz a terjesztési jogra.
- **Hiúsági mérőszám célként** (tiltólista 10. pont): [ue5/AssetPipeline/ASSET_PIPELINE.md:6] `> Forrás-triangulum és renderelt háromszög külön jelentendő; cél forrás ≥2M tri/autó.`
- **Import — feltételezés és eltérő tűrések.** [ue5/AssetPipeline/convert_glb_to_fbx.py:107] `# Orrirány: feltételezés szerint +Y az orr; ha a jelentésben fordítva áll,`; a mérettűrés a szkriptben 15% ([ue5/AssetPipeline/convert_glb_to_fbx.py:191] `if expected and abs(length - expected) / expected > 0.15:`), az összefoglalóban 2% ([ue5/AssetPipeline/ASSET_PIPELINE.md:237] `Röviden: méret ±2%, 4 kerék külön és jó helyen, slotok rendben,`).
- **Belső nézet.** Rögzített pont minden osztályra ([ue5/Source/ApexMotorsport/ApexVehiclePawn.cpp:34] `CameraCockpit->SetRelativeLocation(FVector(30.0f, 0.0f, 120.0f));`); tükör, műszerfal nincs.

**Az `ApexHUDData.h` mezőinek sorsa:**

| Mezőcsoport | Sors |
|---|---|
| pozíció, kör, szektor, köridők, különbség | marad — a versenybíró (U03) mérvadó értékéből; a különbség időben, nem centiméterben |
| sebesség, fokozat, fordulat, pedál; rajtállapot; kameramód | marad — telemetria 5. (pedál: 4.) réteg, illetve a versenybíró eseményei |
| nitró; „boxkiállás szükséges" | törölve — az utóbbi helyett a box-állapotgép valós állapota (4.11) |
| DRS, hibrid, gumikopás, üzemanyag, sérülés | díszlet-adat: modell nélkül nincs felcsatolva |
| formázó függvények | az `ApexCore`-ba kerülnek, tizedesvesszővel és szövegtáblával |

- **Ami jó és megtartandó:** az egyetlen, csak olvasható pillanatkép gondolata; a rajtesemény a játékszabályból indul, nem a felületről ([ue5/Source/ApexMotorsport/ApexRaceGameMode.cpp:281] `OnRajt.Broadcast();`); a kerék-névszabály ([ue5/AssetPipeline/convert_glb_to_fbx.py:38] `WHEEL_NAMES = ("Wheel_FL", "Wheel_FR", "Wheel_RL", "Wheel_RR")`); a szürke-doboz lépés ([ue5/Tracks/PALYAEPITES.md:508] `2. **Szürke pálya** (greybox): Landscape Spline + útmesh + falak,`); és az elv, hogy helyőrző nem jelenthető késznek ([ue5/Tracks/PALYAEPITES.md:523] `(pontszám, hossz, FPS, háromszögszám) — placeholder nem jelenthető`).

## 3. Hatókör

**Benne van:** négy pálya adata, szürke-doboza, berendezése, megvilágítási változatai, pályakártyája; környezeti készletek; ADR-U08, licenc-nyilvántartás, importmanifeszt; három autó külsővel, belsővel, LOD-lánccal, festésekkel és átvételi mérésekkel; magyar UMG HUD; ADR-U09 és a teljes hangkép; rajtlámpa és rajtkarakter; alap box; menük, termékhurok, mentés; önfuttató próbák, futamlapok, kézi futamok.

**Nincs benne:** 20 autós mezőny és teljesítmény-mátrix, streamelés, HLOD (U06); futam közbeni időjárás-átmenet (az U04 állapotai rögzítve); kopás-, üzemanyag-, sérülés-, DRS- és hibridmodell; időbüntetés (a szabálysértés itt naplózott, megjelenített tény).

## 4. Műszaki specifikáció

### 4.1. Pályák és pályakártyák

Szintek: `/Game/Apex/Tracks/<Id>/L_<Id>` (`L_HarborNight`, `L_CoastGolden`, `L_FigureEight`, `L_DesertNight`); kontroll: `L_ApexOval` (U03) — berendezést nem kap, itt történik az alapindítás és minden új autó átvétele. Adat: `ue5/Data/Tracks/<azonosító>.ue.json` az U03 átváltóján és validátorán át (ADR-U04; új adatút nem nyílik); mellette `<azonosító>.content.json` (U05: nevek hu/en, változatok, mérőkamera-állások az U04 `lab_cameras.json` formátumában, mérősáv-szakasz, kritikus elemek, berendezési terv, rajtceremónia, `release` kapcsoló) és a szint vízmezője (`ue5/Data/Graphics/wetness/<szint>.json`, U04 4.7: tócsa-foltok a mélypontokon és a lefolyóknál; fedett rész — aluljáró, híd alatt — W = 0). Minden pályának **kiemelt** és **nappali kontroll** változata van (`-ApexTimeOfDay=`), az U04 vízállapot-presetjeivel (`-ApexWetness=`): a kötelező kör `dry` és `rain_medium`, a teljesítmény-mérés `dry` és `rain_heavy` preseten fut. Az identitás tartalomból jön, nem színszűrőből; valódi helyszín felismerhető mása kizáró ok.

| Pálya | Jelleg | Aláírás vezetés közben | Rétegek: közeli (0–30 m) · közép (30–250 m) · távoli | Minimális bizonyíték | MK-2…MK-5 |
|---|---|---|---|---|---|
| `harbor-night` „Kikötői Éjszaka" (hőspálya, ≈ 4,2 km; kiemelt: nedves éjszaka) | kikötői utcai pálya falközelben; úttest 11–14 m; boxutca 60 km/h | a rakparti lámpasor váltakozó üteme, a nedves aszfalt visszafogott, színes tükröződése; az aluljáró fény–sötét–fény váltása | nedves aszfalt, rázókő, betonelem, kerítés, féktávtábla · boxépület, lelátó, daruk, homlokzatok, lámpatest 35–50 m-enként (4000–5700 K) · városi sziluett, kikötői horizont | rajt, kiemelt kanyar és kijárat; nedves teljes kör; nappali kontroll | kiemelt kanyar be · ki · rakparti gyors szakasz · aluljáró |
| `coast-golden` „Aranypart" (≈ 5,1 km; száraz aranyóra) | tengerparti pálya alacsony nappal, hosszú árnyékkal; stadionkanyar | árnyékból napfénybe érkező gyors kanyar: az expozíció-váltás alatt a féktávtábla és a kanyarcsúcs olvasható marad | gumicsíkos aszfalt, rázókő, festett fal, pálmatörzs · stadion-lelátó, kikötő hajókkal, pasztell homlokzat · tengeri horizont, toronyházak | napszöggel dokumentált két nézet; árnyék–napfény átmenet; kézi kör | stadionkanyar be · ki · kikötői egyenes · árnyék–napfény átmenet |
| `figure-eight` „Nyolcas" (≈ 5,6 km; száraz naplemente) | nyolcas alak kétszintű kereszteződéssel; S-kanyarok | áthaladás a felüljáró alatt, fél körrel később fölötte; virágzó fasor és óriáskerék — a díszítés az út olvashatóságát nem ronthatja | aszfalt, rázókő, füves bukótér, hídkorlát · felüljáró pillérekkel, lelátó, óriáskerék, fasor · hegyvonulat, naplemente-ég | a felüljáró két iránya; az AI nem ugrik szegmenst; hídpálya és korlát nem csúszik össze | S-kanyarok be · ki · felüljáró alulról · felülről |
| `desert-night` „Sivatagi Fényív" (≈ 4,6 km; száraz éjszaka) | sivatagi látványpálya: emelt szakasz, sziklakanyon, fénygyűrű | érkezés az emelt szakaszra a sziklafal mellett; célegyenes a fénygyűrű alatt; térfogati kontraszt | poros szélű aszfalt, fénycsíkos fal, megvilágított féktávtábla · sziklafal fényvetítéssel, pillérek, fénygyűrű · hegygerinc, csillagos ég | érkezés az emelt szakaszra; látszik a féktáv; a világítás nem okoz mozgási hibát | kanyon be · ki · emelt szakasz · célegyenes a gyűrű alatt |

MK-1 mindenhol a rajtrács, MK-6 a boxutca-bejárat; minden állásból `K` (követő) és `P` (pilótaszem) kép készül (U04 4.8). A hosszak a közös pályaadatból jönnek (W15–W16). Mérhető látványszabályok az U04 eljárásaival: az aszfalt megjelenített fényessége a V-LINE szondaképein megvilágított zónában 60–110, a legsötétebb szakaszon ≥ 25; a legnagyobb kiégett folt ≤ a kép 1%-a (ez méri az árnyék–napfény átmenetet és az éjszakai fényjátékot is); nedves kiemelt változaton a tükrözően sima útfelület aránya 10–45% — a nedves út nem „mindenhol tükör"; a közeli rétegben doboz-geometria tilos. Az U04 laborja a `harbor-night` szakaszából vágott: ott a végleges készlettel ugyanazok a számok érvényesek. Ha a kiemelt szakasz jó, de a következő kanyar üres, a kártya **előnézet**, nem pályaszintű PASS (a kézikönyv 11. fejezete).

### 4.2. Építési sorrend és a három mérősáv

A kézikönyv 7. fejezetének sorrendje, lépésenként kilépési feltétellel: (1) **nyomvonal** — az U03 validátora zöld; (2) **magasság és dőlés** — a séma határain belül, a kereszteződésnél szabad magassággal; (3) **vezetett szürke-doboz** — 3 érvényes kézi kör és 12 autós, 3 körös AI-futam 0 beragadt autóval; (4) **falak, rázókövek, box** — a három mérősáv és a boxpróba; (5) **hangulat** — MK-képek mindkét változatban; (6) **festés és anyagok** — a berendezési terv ellenőrzője zöld; (7) **költségellenőrzés** — 4.13; (8) **szemle** — pályakártya (U05-G8). A szürke-doboz nem végleges tartalom; a 3. lépés nélkül a 4–8. nem kezdhető. Pályasorrend: `harbor-night` → `coast-golden` → `desert-night` → `figure-eight` (a kereszteződés a legkockázatosabb).

**Három mérősáv:** pályánként egy legalább 150 m-es, rázóköves kanyart tartalmazó szakasz (`lanes_section`) három sávval — **belső rázókő, versenyív, külső lefolyó**. Minden sáv vagy *irányíthatóan vezethető* (az U02 tesztvezetője pályaelhagyás és megpördülés nélkül végigmegy; megpördülés: az irányszög-hiba a sáv érintőjéhez képest > 45°; a `surface_id` a sávnak megfelel), vagy *egyértelműen tiltott* (az adatban pályán kívüli zóna, a versenybíró pályaelhagyásként naplózza). A harmadik eset — vezethetőnek látszó, de kiszámíthatatlan felület — FAIL. A próba szárazon és nedvesen is lefut.

### 4.3. Készletek, berendezési terv, kritikus elemek

**Készletek** (`/Game/Apex/Environment/Kits/<kit>/`; modulonként ≥ 2, homlokzatnál ≥ 3 változat): közös — `TrackEdge` (betonelem, korlátmező, kerítés, rázókő-profil, féktávtábla 150/100/50 m), `PitComplex` (boxépület, boxfal, rajtkapu lámpasorral), `Grandstand`, `Lighting`; pályánként — `HarborCity` (homlokzat, járda, térbútor, daru, hajótest), `CoastResort` (pasztell homlokzat, pálma, móló), `ParkHill` (virágzó fa, óriáskerék, hídpillér, hídkorlát), `DesertRock` (sziklafal, pillér, fénygyűrű).

**Berendezési terv:** a `.content.json` `dressing` blokkja — szabályok és egyedi elemek ívhossz + oldaltávolság + modul + változat formában; a `dress_track.py` szerkesztő-szkript ebből helyez el, idempotensen. A `ue5/Tools/content/check_dressing.py` (CI) szabályai: **zóna** — 0 tárgy úttesten, rázókövön, bukótérben, boxutcában (DEF-002); **közeli réteg** — minden 50 m-es szakaszon mindkét oldalon legalább egy 0–30 m-es modul, kivéve a jelölt nyílt bukótereket; **ismétlődés** — azonos változat nem áll egymás mellett; **fékreferencia** — féktávtábla minden jelölt fékezési pont előtt, bármilyen díszítés előtt (250 km/h ≈ 69,4 m/s: 2 s alatt ≈ 139 m); **illesztés** — nincs egy síkba eső felület, a matricák sorrendje explicit, az épületek háta zárt (fényszivárgás ellen).

**Két réteg:** *alap* — mindig betöltött, soha nem streamelhető ki: útfelület, falak, rázókövek, időmérő kapuk, rajtrács, a teljes box-kapcsolat (a `critical` blokk listája); *látvány* — minden más; a távoli geometria és az ütköző külön asset. Bizonyítás: a **látvány nélküli kör** (`Apex.Track.VisualLayer 0`) érvényesen teljesíthető, a box működik. **Kereszteződés:** a pályamenti vetítés az előző ívhossz közelében keres és a magasságot is figyeli (`segment_id`); szintenként külön ütköző; a követő kamera nem megy át a hídon; a híd alatt nincs eső; a térkép megszakítással rajzol.

### 4.4. ADR-U08 — autók és környezeti készletek beszerzése

| Változat | Mellette | Ellene |
|---|---|---|
| A — megbízásos munka teljes jogátruházással | egyedi, fiktív formaterv; a csomópont-szerződés a megrendelés melléklete; egyértelmű jog | költség, átfutás |
| B — licencelt kész csomag | gyors; környezetre nagy a választék | a licencszöveg dönt a játékba építve terjesztésről; autónál valódi formaterv másának kockázata |
| C — saját modellezés, mesterfájl a repóban | teljes jog; pontos egyezés a fizikai adattal | az ügynök csak generált, egyszerű geometriát tud adni |
| D — szabad licenc (CC0, CC BY) | ingyenes alapanyag | névfeltüntetés; egyenetlen minőség |

**Javasolt:** autók — A; készletek — B, az aláírás-elemekre (fénygyűrű, felüljáró, daru) A vagy C, felület-alapanyagra D. **Minden változatban kizárva:** NC, „csak szerkesztőségi" és ismeretlen licenc; más játékból kinyert modell; valódi autó vagy helyszín mása; jóvá nem hagyott reklámfelirat. **Döntési feltétel:** írásos szerződés vagy licencszöveg, amely a játékba építve történő kereskedelmi terjesztést kimondja; a 4.6 átvétele; költség és határidő — **a tulaj döntése** (az ügynök nem vásárol, csak megrendelői specifikációt ad). **Tartalék:** jóváhagyott forrás hiányában az U02 tesztautó-generátorából továbbfejlesztett saját modell (C) — jogtiszta és vezethető, de a „jármű és nézet" tengelyen várhatóan 2 alatt marad, ezért az érintett kártya HOLD. **A váz jegyzéke** (az U01 4.4 ide utalta): a 78 modellből egy sem importálható; a jegyzék és az átalakító-szkript a tulaj jóváhagyásával, külön PR-ban törlődik, hasznos elemeik a 4.6 ellenőrzőjébe épülnek.

### 4.5. Licenc-nyilvántartás — a QG-LEGAL-01 megfelelője

Az U01 `ue5/Docs/ASSET_REGISTER.csv` fájlja (alkotó, forrás, licenc-azonosító, alkalmazási kör, terjesztési jog, importkori módosítás) mellé licenctábla kerül (`ue5/Docs/LICENSES.csv`: licenc és verzió, a terjesztési jog szövege, bizonyíték-fájl, valódi márka igen/nem, státusz), a bizonyítékokkal (`ue5/Docs/Licenses/`: szerződés, számla, a licencszöveg dátumozott másolata). **Egy áruházi oldal önmagában nem válasz a terjesztési jogra.** A tulaj által elutasított asset kizárt; későbbi jóváhagyás csak új verzióra szól. Ellenőrző (`ue5/Tools/content/check_asset_register.py`, CI): minden `ue5/Content/**` asset és mesterfájl pontosan egy sorhoz tartozik; a licenc feloldható, bizonyítéka létezik; kiadható sor joga „játékba építve, kereskedelmi"; tiltott licencosztály 0; a tiltott-szó lista (U01) az assetnevekre, a hang-metaadatra, a szövegtáblákra és a festés-feliratokra is lefut. A tulaj gépén a csomag-jegyzék (U01 4.9) minden tartalomfájlja kiadható sorra vezethető vissza. A menü „Kreditek és licencek" képernyője a nyilvántartásból generált.

### 4.6. Importmanifeszt és autó-átvétel

Minden forráshoz manifeszt tartozik (`ue5/Data/Vehicles/<azonosító>.import.json`, `ue5/Data/Tracks/kits/<készlet>.import.json`, `ue5/Data/Audio/<készlet>.import.json`), kötelező mezőkkel: mértékegység és átváltás (a motorban 1 egység = 1 cm); origó; előre- és felfelé-tengely (importkor +X, illetve +Z — hiányzó mezőre megáll, feltételezés nincs); statikus vagy csontvázas háló; LOD-ok háromszögszáma; textúrák felbontása és színtere (alapszín sRGB; normál és ORM lineáris); klipnevek; jogi státusz (az import csak jóváhagyott sorra fut); a **mesterfájl** (LFS, nem kerül a csomagba) és a **játékba exportált** fájl külön, hash-sel. Ellenőrző: `check_import_manifest.py` (CI). Az import szerkesztő-szkript (`import_vehicle.py`, `import_kit.py`, `import_audio.py`); kézi kivétel csak lépéslistával (`ue5/Docs/MANUAL_STEPS.md`) és képernyőképpel. Hibakereső helyőrző nem lehet néma helyettes.

**Az importált autó csak akkor kész, ha vezethető és ellenőrizhető** — autónként, a kontrollpályán és az `L_Dev_Proving` pályán: (1) manifeszt és jog rendben; (2) csont-tengelyek a szerződés szerint, kerék-forgáspont ≤ 2 mm, tengelytáv, nyomtáv és kerékátmérő a fizikai adattól ≤ 1 cm (W14) — eltérésnél **a modell igazodik az adathoz**; (3) lassú gurulási próba: M-REST, M-ROLL (U02-G2); (4) K-1…K-5 újramérve; (5) `apx-gt3`: U02-G3…G6, `apx-formula` és `apx-hyper`: U02-G7; (6) U02-G8; (7) belső nézet (4.7).

### 4.7. Három autó: külső, belső, LOD, festés

`apx-gt3` — zárt kupé nagy hátsó szárnnyal; `apx-formula` — nyitott kerekes együléses fejvédő ívvel; `apx-hyper` — zárt prototípus cápauszonnyal (munkanevek; a védjegy-ellenőrzés a tulajé).

- **Keret** (felső határ, nem cél; a W14-gyel közös, hogy egy mesterfájl mindkét sávot kiszolgálja): LOD0 150–300 ezer háromszög, ≤ 12 anyaghely; LOD1 ≈ 60 ezer; LOD2 ≈ 15 ezer; LOD3 ≈ 3 ezer; textúra: karosszéria 4096², belső 2048², kerék 1024².
- **Csomópont-szerződés:** `Body`, `Wheel_FL`, `Wheel_FR`, `Wheel_RL`, `Wheel_RR` (csontok), `SteeringWheel`, `Cam_Cockpit`, `Mirror_L`, `Mirror_R`, `Mirror_C`, `Dash_Screen`, `Light_*`, `Collision_Hull`.
- **Belső nézet:** a szempont az U02 `eyePointM` adata, a modell `Cam_Cockpit` pontja ettől ≤ 1 cm; üléspont, látószög, tükör, műszer és fejvédő ív együtt hangolandó (a kézikönyv 9.4 pontja); kabin-takarás zárt autónál 25–45%, formulánál 10–30%; a szélvédő-kúp (vízszintesen ±20°, függőlegesen −5°…+12°) szabad.
- **Tükör:** legfeljebb 3, ütemenként egy frissül; kiinduló felbontás 512×256 (`high`), 256×128 (`medium`), `low` szinten sötét üveg. **Műszer:** a kormánykijelző a HUD-pillanatképből él (≤ 15 Hz); a kormány a tényleges kerékszöggel forog; a féklámpa az alkalmazott fékparancsból, az esőlámpa a nedves állapotból kapcsol.
- **Festés:** az U04 fényezés-mesteranyagának példányai; osztályonként ≥ 12 (a 12 autós rajtrácson így nincs azonos színpár és rajtszám), csak saját, fiktív szponzorfelirattal.
- **Képteszt:** nappali kontrollpályán a kép középső 60%-ában képkockánként ≤ 2% közel fekete képpont, egyetlen képkocka sem > 10%; a kamera ≥ 0,30 m-re van minden átlátszatlan ütközőtől.

### 4.8. Magyar UMG HUD

**Felépítés:** az `ApexCore`-ban él a csak olvasható HUD-pillanatkép, a mintavevő (játékszálon, a fizikai huroktól külön), a magyar formázók és az elrendezés-számoló; a motor oldalán natív UMG-osztályok (`UUserWidget` leszármazottak) építik a widgetfát az elrendezés-adatból — `WBP_` asset csak szkriptből készül, ha a natív út nem elég. **Mérvadó adat:** köridő, szektor, különbség, pozíció és rajtállapot a versenybíró (U03) értéke — a HUD csak formáz, saját időt soha nem számol; a visszaszámláló és a rajtlámpa widget **csak megjelenít**.

| Elem (`ue5/Data/UI/hud_layout.json`, referencia 1920×1080) | Hely | Méret (px) | Ütem | Forrás |
|---|---|---|---|---|
| pozíció és kör | bal felül | 260×84 | 5 Hz | versenybíró |
| rangsor-torony (6 sor, hárombetűs névkód, időkülönbség) | alatta | 260×180 | 5 Hz | versenybíró |
| aktuális, utolsó, legjobb kör; szektorok | felül középen | 340×84 | 15 Hz | versenybíró |
| pályatérkép | jobb felül | 200×200 | 15 Hz | pályaadat, rangsor |
| fokozat, sebesség, fordulat-ív | jobb alul | 300×150 | 30 Hz | telemetria 5. réteg |
| állapotsáv: segédek, box, felület | bal alul | 240×48 | 15 Hz | formáló, box-állapotgép, `ApexWetness` |
| átmeneti sáv: rajtlámpa, zászló, szabálysértés, hiba, letiltás oka | középen felül | 560×84 | eseményre | versenybíró, szabályréteg |

Az állandó elemek területe 193 720 px². Levezetés: 1280×720-on a skála alsó korlátja 0,75, így a fedés = terület × 0,75² / (1280 × 720); a 12%-hoz legfeljebb 196 608 px² fér (a fenti 11,8%); az átmeneti sáv többlete 2,9% (≤ 3%).

**Szabályok (a W17 számai):** skála = clamp(0,75; min(szélesség / 1920, magasság / 1080); 2,0) × felhasználói skála (75–150%); betű 1280×720-on ≥ 14 px (másodlagos ≥ 12 px), kontraszt ≥ 4,5 : 1; biztonsági sáv 3%, a kép közepének 40% × 40%-a szabad; csonkolás tilos — a szótár rövid alakot ad („KÖR", „POZ"), az elrendezés 30%-kal hosszabb szöveget is elvisel; tizedesvessző (`1:23,456`, `+0,345`), hiányzó érték helyén „–:––,–––"; sűrűségmódok: teljes, közepes, minimális (csak a kötelező minimum: pozíció, kör, idő, fokozat, sebesség, térkép, rajt- és hibajelzés), tiszta; képkockánkénti kötés tilos. Ellenőrzött méretek: 1280×720, 1920×1080, 1920×1200, 2560×1440, 3440×1440, 3840×2160, két nyelven és ál-nyelven, nagy felhasználói skálával is — 1280×720 olvashatósága nem következtethető a nagyobb képből.

**Forrástábla** (`ue5/Data/UI/hud_fields.json`): elem csak akkor csatolódik fel, ha az autó adata a képességet jelzi **és** a forrás élő adatot ad. Felcsatolva: a fenti elemek, a boxjelzések (korlát és tényleges sebesség, távolság a boxhelyig, szervizidő) és a felület állapota; kipörgés- és blokkolásgátló csak akkor, ha a formáló (U02) ténylegesen adja. **Nincs felcsatolva** (nincs modell): DRS, hibrid, gumihő, fékhő, üzemanyag, kopás, sérülés, stratégiai előrejelzés. **Letiltott elem:** szürke, rövid magyar okkal a szabályréteg okkódjából (például „Box zárva: rajt előtt"); okkulcs nélkül a teszt bukik. Szövegek: `ue5/Data/UI/strings.hu.json` és `strings.en.json`, 100%-os lefedettséggel; a betűkészlet nyilvántartott asset. A CI a szövegszélességet a betűfájl előtolás-táblájából becsli; a kapu a futó build widget-dumpjából (`-ApexHudDump`) dönt.

### 4.9. Hang — ADR-U09 (motorhang-architektúra)

| Változat | Mellette | Ellene |
|---|---|---|
| **A (javasolt)** — mintavételezett rétegek fordulat és terhelés szerint, egy MetaSounds-forrásban; nézetfüggő (belső / külső) készlet | hiteles hangszín; a keverési matematika az `ApexCore`-ban tesztelhető és a W18-cal közös | mintaigény, memória |
| B — granuláris lejátszás egy fordulat-végigfutásból | kevesebb minta | gyengébb terhelés-karakter; hangolásigényes |
| C — tisztán szintetizált | nincs jogkérdés | a DEF-041 hibája; motorhangra elvetve |

**Döntési feltétel:** U05-G6. **Tartalék:** mintahiányos osztályra B, a hallgatási listán HOLD-dal; szintézis csak szélre, esőre, gördülésre és felülethangra.

**Motorforrás** (`MS_Engine`; autónként csak adat: `ue5/Data/Audio/<azonosító>.engine.json`): rétegek ≈ 1000 fordulatonként, terhelt és terheletlen hurokkal; átúsztatás egyenlő teljesítménnyel (`alsó = cos(x·π/2)`, `felső = sin(x·π/2)`); lejátszási ráta = fordulat / névleges fordulat; a gázelvétel a terhelési karaktert váltja, nem csak a hangerőt; fordulat-simítás ≤ 15 ms, paraméter-rámpa 5–30 ms; **egy tartós forrás autónként, csak paraméter frissül** — képkockánként új hang nem indul; **a váltáshang a tényleges áttételváltás eseménye** (a `gear` változása), nem a gombnyomásé; távoli ellenfelek: csökkentett készlet, legfeljebb 6 valódi motorforrás, a többi virtuális (−60 dB becsült szint alatt; 5–300 m) — a kiosztást az `ApexCore` adja, determinisztikusan.

**További hangok:** gumi — a gördülési alap (sebesség, `surface_id`) és a csúszás (`slip_ratio`, `slip_angle_deg`) külön forrás; a csúszáshang a tapadási csúcs ≈ 80%-ánál indul és monoton nő; szél a sebességből; eső és permet az `ApexWetness`-ből, fedett szakaszon csillapítva — **az eső nem némítja a motort** (eső be/ki között az `engine_player` sín szintje ≤ 1 dB-t változik; ez az éppen észlelhető különbség nagyságrendje); ütközés az impulzus arányában; box-, felület- és rajthangok a versenybíró eseményeire. **Keverés** (`ue5/Data/Audio/mix.json`): sínek `engine_player`, `engine_others`, `tyres`, `environment`, `impacts`, `pit`, `ui`, `radio`; a fő sín −6 dBFS tartalékkal megy a −1 dBFS-es limiterre; a játékos motorja soha nem vész el. A motor megfelelő hangbeállításainak pontos neve a célverzió dokumentációjából veendő.

**Jogtisztaság:** saját vagy megbízásos felvétel, játékba építve terjeszthető könyvtár, CC0 vagy CC BY; tilos az NC licenc, az ismeretlen eredet, a más játékból kivett hang, a valódi márka a fájlnévben vagy a metaadatban. Csővezeték: 48 kHz-es veszteségmentes mester → szintre hozás → hurokpont-ellenőrzés → import szkriptből. **Gépi próbák:** a fő sín és a limiter előtti jel felvétele a csomagolt buildben (`-ApexAudioCapture=<mp>`), elemző: `ue5/Tools/content/audio_analyze.py` — AT-SWEEP (fordulat-végigfutás rajtzár alatt), AT-GRID12, AT-RACE60, AT-EVENTS, AT-PAUSE.

### 4.10. Rajt: lámpa és rajtkarakterek

A versenybíró mérvadó állapota (U03) adja a rajteseményt és oldja a rajtzárat (`SetDriveLocked`); a rajtkapu lámpasora, a HUD lámpája, a rajthang és a rajtkarakter animációja csak **reagál**. A rajtkarakter csak kijelölt utcai futamon aktív (`start_ceremony`; itt: `harbor-night`), szerepválasztással; klipek: `idle`, `flag_up`, `start_signal`, `step_aside`; álláspontja a pályaadatból jön, zóna-ellenőrzéssel; jóváhagyás előtt szemle elölről, hátulról, profilból és az arcról, méretarány- és animáció-ellenőrzéssel. Jóvá nem hagyott karakter helyett a **tartalék lámpa** él, amely animációs gráf nélkül is működik. Hibamód-próba (`Apex.Start.Fault <mód>`): `anim_late`, `asset_missing`, `camera_cut`, `widget_off` — a rajtzár feloldása mind a négyben ugyanabban a fizikai lépésben történik, mint a rajtesemény; hiányzó látványesemény a futamot nem állítja meg.

### 4.11. Alap box

A boxutca a pályaadat része (behajtóvonal, sebességzóna, boxhelyek, kihajtóvonal, besoroló sáv). Állapotgép az `ApexCore`-ban, autónként:

| Állapot | Szabály |
|---|---|
| `Approach` (közelítés) | boxkérés (`IA_PitRequest`) a behajtóvonal előtt |
| `Limiter` (korlátozó) | sebesség ≤ a pályaadat korlátja; túllépés: `pit_speeding` |
| `Stop` (megállás) | a saját boxhelyen hosszban ±0,5 m, keresztben ±0,3 m, < 0,1 m/s |
| `Service` (szerviz) | rajtzár `pit_service` okkal; időtartam adatból (kiinduló 3,0 s — a W10 2,5–3,5 s-os sávjának közepe); keverékcsere, ha az adat több keveréket ad |
| `Release` (kiengedés) | csak szabad sávra: nincs autó, amely 2,0 s-on belül a boxhely vonalába ér (60 km/h-nál 33 m) |
| `Exit` (kihajtás) | a korlát a kihajtóvonalig él; a besoroló sáv elhagyása: `pit_exit_line` |

A játékos kézzel hajt be; a korlátozó választható segéd a 3. (szabály-) rétegben, megnevezett okkal. Boxhelyenként egy autó, várakozóhellyel; holtpont nem alakulhat ki (SC-PIT-12). A szabálysértés naplózott és az eredményen megjelenő tény; AI-nál 0 megengedett.

### 4.12. Menük, termékhurok, mentés

**Hurok** (a kézikönyv 10.4 pontja): menü → pálya és autó → segédek → rajt → futam (tiszta vagy hibás) → eredmény → újraindítás vagy kilépés; állapotgép az `ApexCore`-ban (`Boot`, `MainMenu`, `Select`, `Assists`, `Loading`, `Grid`, `Race`, `Results`, `Pause`, `Error`). Az `L_Boot` (U01) marad az indítópálya; innen nyílik a szkriptből épített `L_Menu`.

- Képernyők natív UMG-ben, billentyűvel és kontrollerrel végigjárhatók; a főmenüben látszik a **build-azonosító**; a segédlista a formáló tényleges segédeiből épül.
- Egyszerre egy bemenet-fogyasztó; az eredmény után nem marad régi versenyállapot: a gyors újraindítás kezdőállapota megegyezik a friss rajtéval. A gyors újraindítás és a teljes menü-visszaállítás külön művelet.
- **Ismeretlen pálya- vagy autóazonosító** (mentésből, `-ApexTrack=`, `-ApexCar=`): hibaképernyő és `APEX_ERROR: unknown_track <azonosító>` naplósor — soha nem néma átváltás a kontrollpályára.
- **Friss profil:** az alapértelmezett pálya az `apex-oval`; napló: `APEX_FIRST_RUN track=… profile=… fallback=0` (a kézikönyv 12.2 pontja).
- Előnézeti kép csak a futó buildből készülhet; addig szöveges kártya áll a helyén.
- **Mentés:** szöveges, verziózott (`schemaVersion`), az `ApexCore` sorosítójával (`ue5/Docs/SAVE_SCHEMA.md`): beállítások, utolsó választás, rekordok **stabil azonosítóval** kulcsolva — a megjelenített név átírása eredményt nem veszíthet. Atomi írás; sérült fájlról másolat és látható értesítés; újabb sémaverzióra kontrollált hiba. Felhasználónév és eszköz-sorozatszám nem kerül bele.

### 4.13. Költségkeretek, parancsok, kapcsolók

Keretek: HUD ≤ 0,3 ms ütemenként, a p95 képkockaidő változása HUD be/ki ≤ 0,5 ms (W17-G2); valódi hangforrás ≤ 48, betöltött hangminta ≤ 64 MB (W18-G4, -G6); teljes kör 12 autóval, 1920×1080, `high`, mindkét nézetben: p95 ≤ 16,7 ms, p99 ≤ 25 ms (a QG-PERF-01 számai; a teljes mátrix az U06 dolga). Küszöbfájl: `ue5/Data/Gates/content.json`.

Saját kapcsolók és parancsok: `-ApexCondition=<azonosító>`, `-ApexHudDump`, `-ApexAudioCapture=<mp>`; `Apex.Hud.Density`, `Apex.Hud.Scale`, `Apex.Hud.Pseudo`, `Apex.Audio.Solo`, `Apex.Audio.Debug`, `Apex.Pit.Request`, `Apex.Pit.ForceAll <kör>`, `Apex.Start.Fault`, `Apex.Track.VisualLayer`. Az U02 önfuttató módja (`-APEXProbe=<jel>`) új jelekkel bővül: `C-CARD` (mérőkamerás képsor), `C-LAP50` (kép 50 m-enként), `C-PERF`, `C-HUD`, `C-START-FAULT`, `C-PIT`, `C-LOOP`, `C-NEG-ID`, `C-FIRST-RUN`, `AT-*`.

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. Motor-API, konzolváltozó és konfigurációs kulcs nevét a célverzió dokumentációjából vedd — kitalált név tilos. Bináris assetet nem készítesz: adatot, kódot, ellenőrzőt és idempotens szerkesztő-szkriptet írsz. Valódi márka-, pálya- és helynév sehol nem szerepelhet. Amit nem a CI igazol, az NOT RUN, amíg a tulaj bizonyítéka meg nem érkezik; képet és hangot nem pontozol. Egy feladat = egy PR.

**T-U05-01 — ADR-U08, nyilvántartás, importmanifeszt, karantén**
Cél: 4.4–4.6. Lépések: ADR a megrendelői specifikációval; licenctábla; `check_asset_register.py`, `check_import_manifest.py`; csomag-keresztellenőrzés a kapufuttatóban; a váz autójegyzékének törlése a tulaj jóváhagyásával. Elfogadás: az ellenőrzők jó és szándékosan hibás mintákon a várt ítéletet adják (U05-G1); az U05-G2 CI-része zöld.

**T-U05-02 — Négy pálya adata és vezetett szürke-doboz**
Cél: 4.1; 4.2 1–4. lépése. Lépések: pályaadat a közös sémában; `.content.json` (`lanes_section`, `critical`); szintek a szkriptelt pályaépítővel; mérősáv-próba. Elfogadás: az U03 validátora zöld; pályánként 3 érvényes kézi kör és 12 autós AI-futam; a mérősávok eredménye.

**T-U05-03 — Készletek és berendezési terv**
Cél: 4.3. Lépések: készletek importja manifeszttel; anyagpéldányok az U04 mesteranyagaiból (a mesteranyag nem változik); `dressing` blokk; `dress_track.py`; `check_dressing.py`. Elfogadás: az ellenőrző 0 hibát ad; a szkript második futtatása nem változtat; a látvány nélküli kör teljesíthető.

**T-U05-04 — Hangulat, mérőkamerák, pályakártya-eszköz**
Cél: 4.1; 4.2 5–8. lépése. Lépések: megvilágítási változatok; MK-1…MK-6 állások; `C-CARD`, `C-LAP50`, `C-PERF`; `make_track_card.py`. Elfogadás: pályánként teljes kártya-csomag (12.2) a tulaj gépéről; a 4.13 teljesítmény-kerete.

**T-U05-05 — Három autó importja és átvétele**
Cél: 4.6, 4.7. Lépések: `import_vehicle.py`; csont-, forgáspont- és méretellenőrző; LOD-lánc; ütközőtest; a `DA_Vehicle_<azonosító>` összekötése a végleges hálóval. Elfogadás: U05-G3; a `.chaos.json` fájlok változatlanok.

**T-U05-06 — Belső nézet, tükör, műszerek, festések**
Cél: 4.7. Lépések: szempont-egyezés ellenőrzője; tükör a szint szerinti minőséggel; kormánykijelző a pillanatképből; 12 festés osztályonként; fék- és esőlámpa. Elfogadás: U05-G4; a rajtrácson 0 ismétlődő színpár és rajtszám.

**T-U05-07 — HUD-mag az `ApexCore`-ban**
Cél: 4.8. Lépések: pillanatkép, mintavevő, formázók, forrástábla, elrendezés-számoló, szövegtáblák, ál-nyelv, arany-kimenetek. Elfogadás: az U05-G1 HUD-sorai.

**T-U05-08 — UMG-widgetek és HUD-próba**
Cél: 4.8. Lépések: natív widgetek az elrendezés-adatból; sűrűségmódok; ütemezett frissítés; letiltás okkal; `-ApexHudDump`; `C-HUD` képernyőkép-mátrix. Elfogadás: U05-G5.

**T-U05-09 — ADR-U09 és a motorhang**
Cél: 4.9. Lépések: ADR; keverési mag és forráskiosztó az `ApexCore`-ban; `MS_Engine`; hangadat autónként; minta-csővezeték; váltáshang a tényleges váltásra. Elfogadás: az U05-G1 hangsorai; AT-SWEEP és AT-EVENTS a tulaj gépén.

**T-U05-10 — Gumi, szél, eső, ütközés, keverés, hangelemző**
Cél: 4.9. Lépések: gördülés és csúszás külön forrásból; eső-, ütközés-, box- és rajthangok; sínek; `-ApexAudioCapture`; `audio_analyze.py` mintafájlokon tesztelve. Elfogadás: U05-G6.

**T-U05-11 — Rajt és alap box**
Cél: 4.10, 4.11. Lépések: lámpák és rajthang a versenybíró eseményeire; rajtkarakter tartalék lámpával; `Apex.Start.Fault`; box-állapotgép; `IA_PitRequest` a `bindings.json`-ban; korlátozó segéd; SC-PIT-12. Elfogadás: az U05-G7 rajt- és box-sorai.

**T-U05-12 — Menük, termékhurok, mentés**
Cél: 4.12. Lépések: hurok-állapotgép; `L_Menu` szkriptből; képernyők; build-azonosító a menüben; mentés migrációval és arany-fájlokkal; hibaképernyő; a friss profil naplósora. Elfogadás: az U05-G7 hurok- és mentés-sorai; az U01-G3 a menüvel együtt is PASS.

**T-U05-13 — Zárás: futammátrix, kézi futamok, regresszió**
Cél: 8. és 9. fejezet. Lépések: `Run-Gate.ps1 -Gate U05-ALL`; futamlapok; a tulaj pontozása, hallgatási listája és kézi futamai; a korábbi kapuk újrafuttatása. Elfogadás: U05-G8…G10; a 9. fejezet listája kipipálva.

## 6. Kódminőségi elvárások

- A HUD, a hang, a box, a termékhurok és a mentés logikája az `ApexCore`-ban él, motor nélkül tesztelve; a motor-osztályok vékony illesztők.
- A HUD, a hang és a kamera **csak olvas** (5. réteg, versenybíró-állapot); a parancsútba nem ír — statikus kereső őrzi.
- Nincs képkockánkénti kötés, képkockánkénti hangindítás; a fizikai lépésben nincs felület- és hanghívás.
- Nincs kódba égetett felirat és tartalomlista: szöveg a szövegtáblából, pálya, autó, festés, hangkészlet adatból. Azonosító angol, felirat magyar, mértékegység a névben.
- Ismeretlen azonosítóra, hiányzó assetre, sérült mentésre kontrollált, látható hiba; néma tartalék tilos.
- Asset csak manifeszttel és nyilvántartási sorral; kiadási tartalom a `Dev` mappára nem hivatkozik.
- Hangolható szám adatfájlban él, indoklással; háromszögszám és textúraméret felső keret, soha nem cél.
- Fájl ≤ 500 sor, függvény ≤ 80 sor; új naplókategóriák: `LogApexUI`, `LogApexAudio`.

## 7. Tesztterv

**1. Statikus (CI):** az U01 ellenőrzői (névszabály, tiltott szavak — az új adatokra, szövegtáblákra, hang-metaadatra is); nyilvántartás- és manifeszt-ellenőrző; az U03 pályaadat-validátora a négy pályára; `check_dressing.py`; szövegtábla-lefedettség; a forrástábla minden mezőjének van forrása; kereső: a HUD-, hang- és kamerakód nem hív parancsutat.

**2. Egységtesztek (CI, `ApexCore`):** formázók (`1:23,456`; 59,9996 s kerekítése `1:00,000`; hiányzó érték); elrendezés-számoló (skála-határok, biztonsági sáv, szabad közép, fedés); keverési mag (a két erősítés négyzetösszege 1; monotonitás; véges értékek); forráskiosztó (≤ 6 ellenfél-motor; a játékosé megmarad); a box-állapotgép megengedett és tiltott átmenetei; hurok-állapotgép; mentés (oda-vissza sorosítás, migráció, sérült és újabb verziójú fájl, átírt megjelenített név).

**3. Determinisztikus szcenáriók (CI):** SC-PIT-12 (12 autó ugyanabban a körben áll ki: holtpont 0, kétszer futtatva azonos eseménysor); SC-LOOP (három hurok — gyors újraindítással, menü-visszaállítással, kilépéssel zárva); SC-HUD (rögzített versenybíró-napló → kijelzett szövegsor, az arany-kimenettel azonos); SC-AUDIO (rögzített fordulat- és terhelésgörbe → rétegenkénti erősítés és ráta; ugrás a réteghatárokon ≤ 3%).

**4. Motor-automatizált tesztek (a tulaj gépe):** minden pálya és autó betöltése; csont-, forgáspont- és méretegyezés; a widget-téglalapok egyezése a számolt elrendezéssel (≤ 2 px); nem támogatott rendszer widgetje nincs felcsatolva; látvány nélküli kör; az U01 tartalom-validátora.

**5. Önfuttató vagy funkcionális próbák csomagolt buildben (a tulaj gépe):** az átvétel manőverei mindhárom autóval; `C-HUD`; az `AT-*` hangpróbák felvétellel; `C-START-FAULT`; `C-PIT`; `C-LOOP`; `C-NEG-ID`; `C-FIRST-RUN` (friss profil, a játékos indítójáról). Egy parancs: `Run-Gate.ps1 -Gate U05-ALL`; pályánként külön is futtatható.

**6. Képernyős, illetve teljesítmény-ellenőrzés (a tulaj gépe):** MK-képek pályánként, két nézetben, két változatban; `C-LAP50` képsor; a belső nézet képsor-elemzése; HUD-képernyőképek hat méreten; képkockaidő p50/p95/p99 teljes körön 12 autóval, mindkét nézetben, HUD-dal és nélküle (az U04 eljárásával).

**7. Kézi próba (a tulaj):** pályánként 3 körös futam 11 ellenféllel, a tulaj eszközprofiljával; boxkiállás kézzel legalább egy pályán; a hallgatási lista (12.3), ugyanabban a kanyarban belső és követő nézetben is; a hat tengely pontozása pályánként; 10 perc folyamatos futam.

## 8. QA-kapuk

**Belépési kapu:** az U04 kilépési kapui PASS (vagy dokumentáltan HOLD a tulajra váró soroknál); az első import előtt megvan az ADR-U08 tulajdonosi döntése.

**Kilépési kapuk:**

| Kapu | Mérőszám | Küszöb | Parancs | Visszaküldendő |
|---|---|---|---|---|
| U05-G1 | `ApexCore` tesztek és eszközök | minden zöld; elrendezés 6 méret × 3 nyelv: 0 túlcsordulás, 0 átfedés, fedés ≤ 12% (1280×720); SC-PIT-12: holtpont 0; `check_dressing.py`: 0 hiba | CI | a futás hivatkozása |
| U05-G2 | licenc-nyilvántartás — QG-LEGAL-01 | minden kiadott assethez terjesztést engedő bejegyzés (párosítatlan csomagelem 0); nincs licenc nélküli valódi márka (tiltott-szó találat 0) | CI + `Run-Gate.ps1 -Gate U05-G2` | ellenőrző kimenete, csomag-jegyzék |
| U05-G3 | autó-átvétel (3 autó) | modell ↔ adat ≤ 1 cm; kerék-forgáspont ≤ 2 mm; M-REST, M-ROLL, K-1…K-5 az U02-G2 küszöbeivel; `apx-gt3`: U02-G3…G6; `apx-formula`, `apx-hyper`: U02-G7; mindhárom: U02-G8 | `-Gate U05-G3` | összesítők, telemetria |
| U05-G4 | belső nézet és kamera (3 autó) — QG-STAB-02, -03 | középső 60%-os képmezőben képkockánként ≤ 2% közel fekete képpont, egyetlen képkocka sem > 10%; kamera ≥ 0,30 m minden átlátszatlan ütközőtől, minden képkockán és kameramódban; kabin-takarás 25–45% (zárt), 10–30% (formula); szempont-eltérés ≤ 1 cm | `-Gate U05-G4` | képsor-elemzés, képek |
| U05-G5 | HUD — QG-HUD-01 | 1280×720-on fedés ≤ 12%, nincs csonkolt szöveg, minden kijelzett érték mögött élő adat; hat méreten, két nyelven és ál-nyelven 0 túlcsordulás, 0 átfedés, 0 csonkolás; kijelzett idők ↔ futamnapló: 0 eltérés; rajtlámpa: HUD, versenybíró, 3D rajtkapu ±1 képkockán belül; HUD be/ki p95-változás ≤ 0,5 ms | `-Gate U05-G5` | widget-dump, képernyőképek, napló |
| U05-G6 | hang — QG-AUDIO-01 | csúcs ≤ −1 dBFS; nem véges minta 0; szakadás 0; a limiter az idő 95%-ában ≤ 3 dB-t fog; hangmagasság monoton, ugrás a réteghatárokon ≤ 3%; valódi forrás ≤ 48, ellenfél-motor ≤ 6; váltáshangok száma = tényleges váltások száma; a hallgatási lista mind a 15 pontja „megfelel" | `-Gate U05-G6` + a tulaj hallgatja | felvételek, elemzés, lista |
| U05-G7 | rajt, box, hurok, mentés | négy hibamód: a feloldás és a rajtesemény eltérése 0 fizikai lépés; visszaszámlálás a beállított idő ± 50 ms; box: megállás ±0,5 m / ±0,3 m, AI-sebességtúllépés 0, holtpont 0; három hurok: dupla bemenet 0, beragadt állapot 0; ismeretlen azonosító: hibaképernyő + naplósor, a kontrollpálya nem töltődik be; mentés: az arany-fájlok betöltődnek, átírt név után elveszett rekord 0; friss profil: `fallback=0` | `-Gate U05-G7` | naplók, képernyőképek, telemetria |
| U05-G8 | pályakártya (4 pálya) — QG-VIS-01 | tengelyenként ≥ 2, kizáró ok nélkül (a tulaj pontoz); a kártya teljes: 6 mérőkamera × 2 nézet × 2 változat = 24 kép és egy teljes kör felvétele; aszfalt-fényesség 60–110, a legsötétebb szakaszon ≥ 25 | `-Gate U05-G8` + a tulaj pontoz | pályakártyák |
| U05-G9 | futammátrix (4 pálya × 8 sor, 12.2) | minden sor PASS; rajt + AI: 0 beragadt autó, 0 teleport, minden kör érvényes; teljesítmény: p95 ≤ 16,7 ms és p99 ≤ 25 ms | `-Gate U05-G9` | futamlapok |
| U05-G10 | kézi futam és stabilitás | pályánként egy jegyzőkönyvezett, 3 körös kézi futam; 10 perces futamban végzetes hiba 0, hibaszintű `LogApex*` sor 0; a látvány nélküli kör teljesíthető | kézi + `-Gate U05-G10` | jegyzőkönyv, napló |

Az U05-G2 csomag-része és az U05-G3…G10 csak a tulaj gépén adható ki; bizonyíték nélkül **NOT RUN**, soha nem PASS. Hiányzó eszköz (kontroller, kormány) sora NOT RUN. A tengelypontozás és a hallgatási lista a tulajé — a fejlesztő önpontozása nem bizonyíték, és nem a futó buildből származó kép nem pontozható (tiltólista 9. pont).

## 9. Nulla-regresszió ellenőrzőlista

- [ ] U01-G1…G7 újrafuttatva és zöld; az U01-G3 a menüvel együtt is: indulás, `APEX_BUILD_ID=`, `APEX_BOOT_OK`, 60 s után kilépés 0 kóddal.
- [ ] U02-G1 zöld; a `.chaos.json` fájlok bitre azonosak a sprint előttivel (ha nem: teljes U02-G2…G8 és kézi A–B–B–A); az U02-G2…G8 mindhárom végleges autóval lefutott (U05-G3); a telemetria-séma (U02-G9) változatlan.
- [ ] Az U03 kilépési kapuinak versenybíró-, időmérés-, AI- és futam-sorai újrafuttatva az `L_ApexOval` és az `L_Dev_RaceLab` pályán; a szabálykód nem változott, csak új fogyasztók iratkoztak fel.
- [ ] Az U04 kilépési kapui az `L_Dev_WetNightLab` pályán újrafuttatva; a mesteranyagok hash-e változatlan (csak új példányok készültek).
- [ ] A kontrollpálya adata és assetjei érintetlenek; friss profil: `apex-oval`, `fallback=0`.
- [ ] HUD-dal és hanggal, illetve nélkülük az M-STEP eredménye az U02-G8 tűrésén belül azonos (a megjelenítés nem hat vissza).
- [ ] A változtatás csak `ue5/**` alatt történt; a `game/**` és a legacy érintetlen.
- [ ] A csomagban nincs `Dev` tartalom, nyilvántartás nélküli asset és a karanténba tett jegyzékből származó elem; a tiltott-szó kereső a teljes `ue5/**` fán zöld.
- [ ] Az előző build mentése betöltődik; a sémaverzió csak migrációval együtt nőtt.
- [ ] Hangolt HUD- vagy hangadat változása után az U05-G5, illetve az U05-G6 újrafutott; pályaadat vagy berendezés változása után az adott pálya U05-G8 és U05-G9 sora is.

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| Nincs jóváhagyott autóforrás a T-U05-05 kezdetéig | nincs végleges autó | ADR-U08 tartaléka; az érintett kártya HOLD; a többi munka a tesztautóval halad |
| Egy készlet licence nem engedi a játékba építve terjesztést | U05-G2 bukik | az ellenőrző az import **előtt** állít meg; csere vagy saját modul |
| A natív UMG-út a célverzióban nem elég | a HUD késik | szkriptből létrehozott vékony `WBP_` gyermek; dokumentált kézi kivétel |
| A szövegszélesség-becslés eltér a valós rajzolástól | hamis zöld a CI-ben | a kapu a futó build dumpjából dönt; a metrika-tábla javítandó |
| A fő sín felvétele csomagolt buildben nem érhető el | nincs gépi hangpróba | a gépi sorok HOLD; a hallgatási lista ettől még kötelező |
| A berendezés rontja a képkockaidőt | az U05-G9 teljesítmény-sora bukik | költségellenőrzés pályánként; a modulsűrűség adat, csökkenthető |
| Kereszteződés: szegmensugrás az AI-nál vagy az időmérésben | érvénytelen körök | `segment_id`-alapú vetítés; külön próba a felüljáró két irányára; a `figure-eight` utolsóként készül |
| A rajtkarakter nem hagyható jóvá | nincs karakter | tartalék lámpa — a futam azonosan működik |
| A tulaj gépideje szűk (4 pálya × mátrix) | NOT RUN sorok | egy parancs (`U05-ALL`), pályánként bontható; részleges bizonyíték = HOLD |

**Visszaállás:** feladatonként egy PR készül, így bármelyik `git revert`-tel visszavonható (a binárisok LFS-mutatói vele együtt állnak vissza). A tartalom adatvezérelt: egy bukott pálya vagy autó a `release: false` kapcsolóval kód változtatása nélkül kivehető a menüből és a csomagból. Az ADR-U09 változatai autónként adatból válthatók. A kontrollpálya és az U02 tesztautója mindig megmarad mérési alapnak; a korábbi csomag érintetlen, új jelölt csak külön könyvtárba kerül (U01 4.9).

## 11. Leadandók és Definition of Done

**Leadandók:** ADR-U08, ADR-U09; licenctábla, bizonyíték-mappa, nyilvántartás- és manifeszt-ellenőrző; négy pálya adata, `.content.json` fájlja, szintje, megvilágítási változatai; nyolc készlet manifeszttel; `dress_track.py`, `check_dressing.py`, `make_track_card.py`; három autó manifeszttel, LOD-lánccal, belsővel, festésekkel; HUD-mag, natív widgetek, `hud_layout.json`, `hud_fields.json`, szövegtáblák; keverési mag, forráskiosztó, `MS_Engine`, hangadatok, `mix.json`, `audio_analyze.py`; rajtlámpa és rajtkarakter; box-állapotgép; hurok-állapotgép, `L_Menu`, mentés és `SAVE_SCHEMA.md`; `content.json` küszöbfájl; négy pályakártya, futamlapok, hallgatási lista; `ue5/Evidence/U05/`.

**Kész, ha:**

- [ ] a T-U05-01…13 lezárva;
- [ ] U05-G1 és az U05-G2 CI-része PASS;
- [ ] U05-G2…G10 PASS a tulaj visszaküldött bizonyítékával — vagy dokumentáltan NOT RUN, illetve HOLD, és a sprint HOLD;
- [ ] a 9. fejezet listája kipipálva;
- [ ] a `plans/README.md` állapottáblája frissítve.

## 12. Függelék

### 12.1. A közös kapuk megfeleltetése

| Közös kapu | UE-kapu | Mérés | Eltérés a web méréstől |
|---|---|---|---|
| QG-LEGAL-01 | U05-G2 | nyilvántartás-ellenőrző + csomag-keresztellenőrzés | a web `data/licenses.json` fájlja helyett `ASSET_REGISTER.csv` és licenctábla; a küszöb azonos |
| QG-HUD-01 | U05-G5 | elrendezés-számoló (CI) + widget-dump a futó buildből | DOM helyett UMG-téglalapok; a 844×390-es mobil méret helyett 1920×1200; a küszöb azonos |
| QG-AUDIO-01 | U05-G6 | a fő sín felvétele + elemző + hallgatási lista | gépi kirenderelés helyett valós idejű felvétel; a 128 mintás esemény-tűrés helyett számegyezés (a motor hangpufferekben kever) |
| QG-VIS-01 | U05-G8 | pályakártya, a tulaj pontoz | nincs |
| QG-STAB-02, -03 | U05-G4 | képsor-elemző; kameratávolság-napló | nincs |
| QG-HAND-01…04 | U05-G3 | az U02 manőverei a végleges autókkal | U02 12.1; állapot-hash helyett tűréses egyezés (U02-G8) |
| QG-AI-01, QG-PERF-01 | U05-G9 | 12 autó, 3 kör; az U04 képkockaidő-mérése | a web 20 autója helyett az U03 12 autós futama, D-REF helyett T-REF; a számok azonosak, a 20 autós mátrix az U06 dolga |
| QG-LOAD-03, QG-STAB-01 | U05-G7, G10 | visszaszámlálás hossza; 10 perces futam naplóelemzése | `console.error` helyett végzetes hiba és hibaszintű `LogApex*` sor |

### 12.2. Pályakártya és futamlap — leadandó-sablon

Az U05-höz a kézikönyv nem rendel külön labort (A: U02, B: U03, C: U04, D: U06); a labor-leadandó megfelelője itt a pályakártya és a futamlap.

**Pályakártya (nyolc kötelező tétel):** (1) azonosítók: pálya, változat, build, szint, felbontás; (2) képek: MK-1…MK-6 × követő és belső nézet × kiemelt és nappali kontroll; (3) egy teljes kör felvétele követő nézetben, 60 FPS; (4) hibakereső nézetek: ütközők, kapuk, kritikus réteg, `C-LAP50` képsor; (5) mérések: képkockaidő p50/p95/p99, aszfalt-fényesség, HUD-fedés; (6) pontozás a tulajtól, hat tengelyen 0–3: felület, világítás, környezeti identitás, jármű és nézet, mozgási stabilitás, vezethetőség; (7) kizáró okok: hiányzó árnyaló, foltos ütköző, sötét kép látványhaladás nélkül, rossz indító, valódi márka vagy helyszín mása, doboz-geometria a közeli rétegben; (8) eredmény: PASS / HOLD / FAIL — az átlag nem írhat felül bukott tengelyt.

**Futamlap** (a kézikönyv 14. fejezete) — fejléc: Dátum · Build · Pálya/változat · Autó/osztály · Bemenet · Időjárás · Kamera · Grafikai mód és megjelenítő · Felbontás és skála · Kontrollfutam · Kézi/automata. Pályánkénti sorok:

| Sor | Küszöb |
|---|---|
| Alapindítás (friss profil, a játékos indítójáról) | a kért pálya töltődik be; `fallback=0` |
| Teljes kör (kézi) | 1 érvényes kör a versenybíró szerint |
| Rajt + AI (12 autó, 3 kör) | 0 beragadt autó, 0 teleport, minden kör érvényes |
| Kötelező száraz és nedves | egy-egy teljes kör; a `surface_id` értékek helyesek; a mérősávok eredménye megvan |
| Pilótaszem és követő nézet | ugyanaz a kör mindkét nézetben; az U05-G4 küszöbei ezen a pályán is |
| Kézi eszközprofil | a tulaj eszközével; hiányzó eszköz: NOT RUN |
| p95/p99 (teljes kör, 12 autó, 1920×1080, `high`) | p95 ≤ 16,7 ms; p99 ≤ 25 ms |
| Kidolgozott környezet | U05-G8 PASS |

A grafikai cél és a stabil build két külön státusz.

### 12.3. Hallgatási lista (15 pont, „megfelel" / „nem felel meg")

1 alapjárat · 2 fordulat-végigfutás · 3 gázadás és gázelvétel · 4 fel- és visszaváltás · 5 leszabályozás · 6 aluljáró, illetve híd alatti szakasz · 7 elhaladás (Doppler) · 8 rajt 12 autóval · 9 rázókő · 10 blokkoló fékezés · 11 csúszás: a határ előbb hallható · 12 vizes pálya · 13 enyhe és erős ütközés · 14 boxkiállás · 15 szünet és folytatás.

### 12.4. Célkép-tábla

A megrendelő képei célok vagy megjelölt hibák; a rajtuk látható valódi nevek, logók és helyszínek **nem** vehetők át — a tábla a szerkezetet és a mérhető elvárást rögzíti. (A 9–11. és a 13–16. kép a felsoroltak ismétlése.)

| Kép | Mit mutat | Mérhető elvárás | Kapu |
|---|---|---|---|
| 1 (hiba) | fekete folt a kép közepén; csonkolt feliratok; ugyanaz az adat három panelen | középső 60%: ≤ 2% közel fekete képpont; 0 csonkolás; egy adat egy helyen | G4, G5 |
| 2 | boxutca szürkületben: korlátozó-sáv a tényleges sebességgel, távolság a boxhelyig, becsült állásidő | a korlát a pályaadatból; megállás ±0,5 m / ±0,3 m; stratégiai előrejelzés modell híján nem jelenik meg | G7, G5 |
| 3 | követő nézet nappal: rangsor-torony időkülönbséggel, fokozat–sebesség–fordulat; féktávtáblák 150/100/50 m; rázókő, lelátó | különbség a versenybírótól; féktávtábla minden fékezési pont előtt; kamera ≥ 0,30 m; fékhő-kijelző nincs felcsatolva | G5, G8, G4 |
| 4 | belső nézet nyitott kerekes autóból esőben: fejvédő ív, két élő tükör, kormánykijelző; letiltott funkció indokkal | kabin-takarás 10–30%; tükör ütemenként egy; letiltott elem szürke, rövid magyar okkal | G4, G5 |
| 5 | éjszakai nedves utcai pálya színes tükröződéssel, permettel; magyar HUD: pozíció, kör, idők, szektorok, torony névkóddal, térkép | fedés ≤ 12% (1280×720); tizedesvessző; hárombetűs névkód; aszfalt-fényesség 60–110 | G5, G8 |
| 6 | belső nézet zárt autóból naplementében: visszapillantó, műszerfal; virágzó fasor, óriáskerék, híd a pálya fölött | kabin-takarás 25–45%; szempont-eltérés ≤ 1 cm; a kormány a kerékszöggel forog; a képen hibás felirat helyett szótári „LEGJOBB KÖR" | G4, G5, G8 |
| 7 | követő nézet aranyórában: pálmasor, pasztell homlokzatok, kikötő; sebességmérő, pedálsávok, térkép | az árnyék–napfény átmenetnél a féktávtábla olvasható (MK-5); a toronyban gyártónév helyett fiktív csapatnév | G8, G5, G2 |
| 8 | belső nézet éjszaka: sziklafal fényvetítéssel, fénygyűrű a pálya fölött; különbség-kijelző | a féktáv sötétben is látszik; a fényjáték nem okoz mozgási hibát (mozgási stabilitás ≥ 2) | G8, G5 |
| 12 | sűrű mezőny kanyarban: három autó egymás mellett, rázókő-por, közönség | a rajtrácson 0 ismétlődő színpár és rajtszám; csak fiktív szponzor | G4, G2, G9 |
| 17 | éjszakai nedves rajtegyenes: lelátó, kivetítő, szökőkút, sziluett, tűzijáték | az MK-1 képen mindhárom réteg jelen van; tűzijáték csak eseményre (rajt, cél) | G8 |
| 18 | minimális HUD: sebesség, pozíció, idő | „minimális" sűrűségmód: csak a kötelező minimum | G5 |
| 19 | autó közelről: kerék és kerékjárat illeszkedése, fényezés | kerék-forgáspont ≤ 2 mm; M-REST: négy kerék a talajon | G3 |
| 20 | éjszakai út meleg lámpafénnyel, korláttal, világító ablakokkal | lámpatest 35–50 m-enként, 4000–5700 K; a legsötétebb szakaszon a fényesség ≥ 25 | G8 |

### 12.5. A meglévő váz megfelelői

| Meglévő állapot | Új állapot |
|---|---|
| HUD-struct képkockánkénti olvasással, widget nélkül | `ApexCore` pillanatkép ütemezett mintavevővel; natív UMG-widgetek elrendezés-adatból |
| a HUD-összeállító maga számol köridőt | a HUD a versenybíró mérvadó idejét formázza |
| nitró, modell nélküli kopás, üzemanyag, sérülés, DRS a pillanatképben | forrástábla: modell nélkül nincs felcsatolt elem |
| kódba égetett felirat, tizedespont, különbség méterben | szövegtábla hu/en, tizedesvessző, időkülönbség |
| box: gombnyomásra nullázás | hatállapotú box-állapotgép a pályaadat boxutcájával |
| hangkód nincs; a terv képkockánkénti frissítést ír | réteges MetaSounds-forrás, `ApexCore` keverési mag, gépi próbák, hallgatási lista |
| menü és mentés csak tervben | hurok-állapotgép, natív képernyők, verziózott mentés stabil azonosítóval |
| négy valódi helyszínre szóló pályaterv „felismerhető" tereptárgyakkal | négy fiktív pálya saját identitással és pályakártyával |
| 78 valódi márkájú modell jegyzéke licencmező nélkül | három fiktív autó az ADR-U08 szerint; nyilvántartás és QG-LEGAL megfelelő |
| forrás-háromszögszám mint cél | felső költségkeret LOD-onként; a minőséget a pályakártya méri |
| import: feltételezett orrirány, eltérő mérettűrések | importmanifeszt kötelező tengelyekkel; egyetlen tűrés (≤ 1 cm) és átvételi mérések |
| rögzített belső kamerapont minden osztályra | szempont az adatból, modell-egyezéssel, képteszttel, tükörrel és műszerrel |
