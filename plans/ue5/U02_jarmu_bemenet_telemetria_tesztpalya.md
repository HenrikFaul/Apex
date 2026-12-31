# U02 — Jármű (Chaos), bemenet, telemetria és tesztpálya: mérhetően irányítható autó három osztályban

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | UE5 |
| Előfeltétel | U01 (forduló, csomagolható váz; `ApexCore`; kapufuttató). A közös járműparaméter-séma a web W06 4.2 pontjából származik; ha a W06 adatfájljai még nem léteznek, az U02 ideiglenes magfájlokkal dolgozik (4.3) |
| Érintett könyvtárak | `ue5/Source/**`, `ue5/Data/Vehicles/**`, `ue5/Data/Input/**`, `ue5/Data/Gates/**`, `ue5/Tools/**`, `ue5/Config/**`, `ue5/Docs/**`, `ue5/Evidence/U02/**`; szkripttel létrehozott assetek: `/Game/Apex/Vehicles/Mule`, `/Game/Apex/Input`, `/Game/Apex/Maps/L_Dev_Proving` |
| Tiltott területek | a legacy web játék és a `game/**` (csak olvasható forrás); karosszériára ható „rásegítő" erő; rejtett tapadás- vagy teljesítmény-szorzó; simítás a bemeneti kontextusban; kézzel kattintott, szkript nélküli asset |
| Kapcsolódó hibák | DEF-042 (soha nem fordított váz). Tanulságként, hogy ugyanaz a hiba ne épüljön be újra: DEF-012 (egymásra rakott szűrők), DEF-013 (rejtett kormány-levágás), DEF-014 (képkockasebesség-függő szimuláció), DEF-015 (bemenet képkockánként egyszer, egyetlen profil) |
| Kapcsolódó kapuk | U02-G1…G10; a QG-HAND-01…04 UE-beli megfelelői (U02-G3…G6) |
| Átvett elemek | a váz osztálypresetjeinek számai kiinduló értékként (tömeg, áttételek, féknyomaték); a billentyű- és kontroller-kiosztás; a web W06 célsávjai és manőverei, a W07 profilértékei és próbái |
| Közös szabályok | `plans/KOZOS_ALAP.md`, `plans/SPRINT_TERKEP.md` U02 szakasza, a kézikönyv 3., 4., 5. és 13. fejezete (Labor A) |

**Az UE5 sáv alapszabálya itt is érvényes:** a fejlesztő ügynök nem lát motort. Amit a CI igazolni tud (az `ApexCore` logikája, az átváltók, a sémák), azt a CI igazolja; minden járműdinamikai állítás a tulaj Windows + RTX gépén, csomagolt buildben, egy paranccsal mért adat — bizonyíték nélkül **NOT RUN**.

## 1. Cél és eredmény

**Cél:** három járműosztály (`apx-gt3`, `apx-formula`, `apx-hyper`) **mérhetően** irányítható legyen: a billentyűtől a keréken át a mért mozgásig minden réteg naplózható, egyenként kapcsolható, és a viselkedés nem függ a képkockasebességtől.

**Mérhető eredmények:**

1. A jelút öt rétege (4.1) külön naplózott; a saját formáló és a Chaos beépített rátaszűrője **nem** rakódik egymásra (U02-G6).
2. A fizikai lépés rögzített; ugyanaz a próba 30, 60, 120 és 144 FPS-korlát mellett tűrésen belül azonos eredményt ad (U02-G8).
3. A GT3 teljesíti a QG-HAND-01…04 kapuk UE-beli megfelelőit (U02-G3…G6); a Formula és a Hyper a W06 4.9 célsávjait (U02-G7).
4. A paraméterek mértékegység-leképezését öt kalibrációs mérés igazolja — nem a fejléc megjegyzése (U02-G2).
5. A telemetria a kézikönyv 5. fejezetének sémáját követi, futás-fejléccel (U02-G9).
6. A Labor A leadandói elkészültek: három idősor, egy reprodukciós út, két mérhető állítás, egy megmaradt kockázat (U02-G9).
7. A tulaj kézi A–B–B–A próbája jegyzőkönyvezett (U02-G10).

**Nem cél:** pálya, versenybíró, AI (U03); látvány (U04); végleges autómodellek, hang, HUD (U05). A jármű ebben a sprintben egy generált tesztautó — és ez így helyes: a vezethetőség nem a karosszéria szépségén múlik.

## 2. Kiinduló állapot

A váz járműkódja (1268 sor a két fájlban) soha nem futott; a statikus olvasás a következőket mutatja:

- **A bemenet a régi rendszeren megy, formálás nélkül.** A kötés: [ue5/Source/ApexMotorsport/ApexVehiclePawn.cpp:618] `PlayerInputComponent->BindAxis(TEXT("Throttle"), this, &AApexVehiclePawn::BemenetGaz);` — az Enhanced Input csak függőségként szerepel. A billentyű 0/1 értéke egyenesen a mozgáskomponensbe megy ([ue5/Source/ApexMotorsport/ApexVehiclePawn.cpp:378] `Mozgas->SetBrakeInput(Fekallas);`), ahol a Chaos saját, itt be nem állított és nem naplózott rátaszűrője dolgozik rajta. A kézikönyv 3. fejezete pontosan ezt a helyzetet írja le: a nyers fék 0 → 1, a Chaos saját felfutása ismeretlen — a „kettős szűrés" csapdája előkészítve.
- **A paraméterek többsége soha nem jut el a fizikáig.** A presetben szerepel áttételsor ([ue5/Source/ApexMotorsport/ApexVehiclePawn.cpp:116] `Preset.Attetelek = {2.90f, 2.10f, 1.65f, 1.35f, 1.12f, 0.95f};`), kormányszög, féknyomaték, gumisúrlódás, rugómerevség, tömegközéppont-magasság — a komponensre azonban csak a motor két értéke ([ue5/Source/ApexMotorsport/ApexVehiclePawn.cpp:286] `Mozgas->EngineSetup.MaxTorque = AktualisPreset.MaxTorque * TorqueSzorzo;`), a tömeg és a két aero-együttható kerül ([ue5/Source/ApexMotorsport/ApexVehiclePawn.cpp:263] `Mozgas->Mass = AktualisPreset.TomegKg;`). A többi halott adat.
- **Díszlet-fizika:** a gumikopás tapadás-szorzója definiált, de sehol nem hívott függvény ([ue5/Source/ApexMotorsport/ApexVehiclePawn.cpp:341] `float AApexVehiclePawn::GetGumiTapadasSzorzo() const`).
- **A teljesítmény nem jön ki a számokból:** a megjegyzés maga rögzíti, hogy az állandó nyomaték × legnagyobb fordulat irreális ([ue5/Source/ApexMotorsport/ApexVehiclePawn.h:75] `(F1: 800 Nm x 15000 RPM = 1257 kW)`), a nyomatékgörbét pedig „az editorban" kellene megformálni — görbe nincs.
- **Árkád-erő a karosszérián:** [ue5/Source/ApexMotorsport/ApexVehiclePawn.cpp:498] `Mesh->AddForce(GetActorForwardVector() * EroNewton * 100.0f);` — a hibrid rásegítés és a nitró tolóerőként hat a testre, a hajtásláncot és a tapadási határt megkerülve.
- **Az AI más autót vezet:** [ue5/Source/ApexMotorsport/ApexVehiclePawn.cpp:298] `Hangolas.MaxTorqueSzorzo = 0.72f + 0.28f * Hangolas.Ugyesseg;` — a nehézség rejtett teljesítmény-szorzó. A kézikönyv 6. fejezete szerint a nehézség előrelátás, következetesség és sebességprofil kérdése, soha nem rejtett tapadásé vagy erőé.
- **A gázparancsba szabálylogika keveredik:** a bemeneti függvény maga vág üzemanyag, sérülés és boxlimiter szerint ([ue5/Source/ApexMotorsport/ApexVehiclePawn.cpp:360] `Korlatozott *= (1.0f - Serules * 0.5f);`) — a „mit kért a vezető" és a „mit kapott a hajtáslánc" így nem választható szét a naplóban.
- **A fizikai lépés a képkockasebességtől függ.** A beállítás: [ue5/Config/DefaultEngine.ini:65] `MaxSubstepDeltaTime=0.016667` és [ue5/Config/DefaultEngine.ini:67] `bTickPhysicsAsync=False`. A preset-fájl megjegyzése szerint ez 360 Hz-es kerékszimulációt jelent ([ue5/Tracks/chaos_vehicles_preset.json:242] `60 Hz fizika 6 substeppel = 360 Hz kerékszimuláció felső korlát`). A beállítás jelentése szerint azonban a részlépés csak a 16,67 ms-nál **hosszabb** képkockát osztja fel: 60 FPS-nél egyetlen 16,67 ms-os lépés fut, 120 FPS-nél egy 8,33 ms-os — ugyanaz a hibaosztály, mint a legacy DEF-014. (Az állítás a beállítás olvasatán alapul; a célverzióban a 4.11 P-FPS próbája igazolja vagy cáfolja.)
- **A nedves pálya egyetlen szorzó:** [ue5/Tracks/chaos_vehicles_preset.json:260] `"grip_factor": 0.82,` — pályánként egy szám, felület-azonosító és mérés nélkül.
- **Kamera:** a belső nézet minden osztályban ugyanazon a rögzített ponton ül ([ue5/Source/ApexMotorsport/ApexVehiclePawn.cpp:34] `CameraCockpit->SetRelativeLocation(FVector(30.0f, 0.0f, 120.0f));`) — formulaautóban ez a karosszérián kívül vagy a héjban lenne (a legacy DEF-003 megfelelője).
- **Ami jó és megtartandó:** a mértékegységek tudatos kezelése (a sebesség-átváltás, a newton–motoregység szorzó megjegyzése), az osztályonkénti preset gondolata, a billentyű- és kontroller-kiosztás.

## 3. Hatókör

**Benne van:** a jelút rétegei; rögzített fizikai lépés (ADR-U02); paraméter-átváltó a közös sémából és beállítási lap; Chaos-leképezés három osztályra; kalibrációs mérések; generált tesztautó (ADR-U03); az árkád-maradványok eltávolítása; Enhanced Input műveletek és eszközönkénti kontextusok; saját bemenet-formáló a kettős szűrés kizárásával; telemetria-komponens; tesztpálya; manőverek és próbák önfuttató módban; hibakereső parancsok; mérő- és vezetői kamera; Labor A; kézi A–B–B–A.

**Nincs benne:** kormánykerék erő-visszacsatolása (külön sprint-utáni tétel; eszköz nélkül NOT RUN); sérülés, kopás, üzemanyag (az U05-ben, valós modellel); DRS és hibrid rendszer (ha lesz: hajtásláncon át, nem testre ható erővel); végleges kamera-hangolás autónként (U05).

## 4. Műszaki specifikáció

### 4.1. A jelút öt rétege

| # | Réteg | Hol él | Naplózott jel |
|---|---|---|---|
| 1 | Eszköz → **nyers jel** | Enhanced Input művelet-érték, simítás nélkül | `raw_*`, eseménysor |
| 2 | **Formált parancs** | `ApexCore` bemenet-formáló (eszközprofil, ráták, holtjáték, explicit segédek) | `shaped_*` |
| 3 | **Korlátozott parancs** | szabályréteg (rajtzár, boxlimiter — külön, megnevezett okkal) | `cmd_*`, `limit_reason` |
| 4 | **Alkalmazott parancs** | amit a Chaos a saját feldolgozása után ténylegesen használ | `applied_*`, `wheel_angle_deg` |
| 5 | **Mért mozgás** | a fizikai állapot | sebesség, yaw-ráta, gyorsulások, kerékállapot |

Szabályok: (a) az AI ugyanezt az utat használja a 2. rétegtől — parancsot ad, nem billentyűt játszik vissza és nem teleportál; (b) a HUD, a hang és a kamera az 5. réteget olvassa, és nem ír vissza; (c) bármelyik réteg kimenete külön kikapcsolható vagy helyettesíthető a próbákhoz (4.11).

### 4.2. Fizikai időlépés — ADR-U02

| Változat | Leírás | Mellette | Ellene |
|---|---|---|---|
| **A (javasolt)** | rögzített, aszinkron fizikai lépés **1/120 s**; a megjelenítés interpolál | képkockasebesség-független vezethetőség; egyezik a web sáv 120 Hz-ével | a játékszál interpolált állapotot lát; a telemetriát a fizikai lépésben kell mintavételezni |
| B | részlépés 1/120 s felső korláttal | egyszerűbb | 120 FPS fölött a lépés rövidül, vagyis továbbra is változó |
| C | rögzített képkockasebesség | — | nem tartható, gépfüggő |

Döntési feltétel: az U02-G8. Ha az A változat a célverzióban hibásan működik a Chaos-járművel, a B változat a tartalék, a mért szórás dokumentálásával és HOLD státusszal. A beállítási kulcsok nevét a célverzió dokumentációjából kell venni; a csomagolt build induláskor naplózza a ténylegesen feloldott lépésközt.

**Telemetria-mintavétel:** elsődlegesen fizikai lépésenként, szimulációs visszahívásból; ha ez a célverzióban nem járható, játékszálról, a lépésszámláló és a lépésidő rögzítésével — a döntés az ADR része, a fejlécben jelölve (`sampling: physics|game`).

### 4.3. Járműparaméterek: közös forrás, átváltó, beállítási lap

- **Forrás:** a web sáv `game/data/cars/<azonosító>.json` és `game/data/tires/<keverék>.json` fájljai (csak olvasva). Amíg nem léteznek: `ue5/Data/Vehicles/seed/<azonosító>.json` a W06 4.2 sémája szerint — a közös fájl megjelenésekor a mag törlendő.
- **Átváltó** (`ue5/Tools/vehicle/params_to_chaos.py`, Linuxon tesztelt): a forrásból `ue5/Data/Vehicles/<azonosító>.chaos.json`-t állít elő a Chaos mezőire és mértékegységeire váltva, a forrás sha256-ával. A kimenet determinisztikus és verziókezelt.
- **Beállítási lap:** a W06 származtatott ellenőrzései — statikus egyensúlyban a rugóösszenyomás a rugóút 30–60%-a; tengelyenkénti sajátfrekvencia 2–7 Hz; csillapítási arány 0,3–0,8; súlyeloszlás; számított csúcsteljesítmény a nyomatékgörbéből. Hibás lap megállítja az átváltót.
- **Betöltés:** szerkesztő-szkript írja a `.chaos.json` értékeit egy adat-assetbe (`DA_Vehicle_<azonosító>`) és a kerék-osztályokba; a jármű induláskor az adat-assetből áll be. Kódba égetett preset nem marad.
- **Őszinte korlát:** a Chaos gumimodellje egyszerűbb a web sáv modelljénél (nincs terhelésérzékeny csúszásgörbe). Ezért **a célsáv és a mérés közös, nem a paraméterérték**: a közös fájl a kiindulás, a Chaos-specifikus mezők (4.4, „hangolt") a manőver-tesztpadon állnak be a W06 4.9 sávjaira, és a `.chaos.json` külön `tuned` blokkjában élnek, indoklással.

### 4.4. Chaos-leképezés

| Közös séma (SI) | Chaos-oldal | Megjegyzés |
|---|---|---|
| `massKg`, tehetetlenségek | tömeg; tehetetlenségi skála | a tehetetlenség a kalibráció része (yaw-válasz) |
| `cgHeightM`, `cgToFrontAxleM` | tömegközéppont-felülírás | cm-re váltva; a súlyeloszlást a nyugalmi kerékterhelés igazolja |
| `wheelRadiusM`, kerék-tehetetlenség | kerék-osztály sugara, tömege | a tesztautó geometriája ugyanebből készül (4.5) |
| rugóállandó, csillapítás, rugóút, stabilizátor | kerék-osztály rugó-, csillapítás-, kiemelkedés/lesüllyedés- és stabilizátor-mezői | **a mértékegység méréssel igazolandó (K-1)** |
| féknyomaték tengelyenként, fékegyensúly | kerekenkénti legnagyobb féknyomaték | K-2 |
| nyomatékgörbe, leszabályozás | motor nyomatékgörbéje, legnagyobb és alapjárati fordulat | görbe kötelező; állandó nyomaték tilos; K-3 |
| áttételek, végáttétel, váltási idő | váltó előremeneti áttételei, végáttétel, váltási idő, automata váltás | — |
| hajtott tengely, differenciálmű | differenciálmű típusa és elosztása | — |
| `cdAM2` | légellenállás-együttható × homlokfelület | a szorzat egyezzen; K-4 |
| `clAFrontM2`, `clARearM2` | leszorítóerő elöl–hátul megosztva | a komponens szárnyelemeivel, ha a célverzióban elérhetők; különben saját erőtörvény a fizikai lépésben, teszttel; K-5 |
| legnagyobb kerékszög | kerék-osztály legnagyobb kormányszöge | a Chaos sebességfüggő kormánygörbéje **lapos (1,0)** — lásd 4.8 |
| gumi (keverék) | súrlódási szorzó, kanyarmerevség, csúszási küszöbök — **hangolt** | a felület súrlódása a fizikai anyagból jön |

A mezők pontos nevét és mértékegységét a célverzió fejlécéből kell venni; ahol a fejléc megjegyzése és a mérés ellentmond, **a mérés dönt**.

**Kalibrációs mérések (U02-G2):**

| Jel | Mérés | Elvárás |
|---|---|---|
| K-1 | statikus besüllyedés kerekenként | a rugóállandóból és a kerékterhelésből számított értékhez képest ≤ 10% eltérés |
| K-2 | részfékezés blokkolási határ alatt, 100 km/h-ról | lassulás = Σ féknyomaték / (keréksugár × tömeg), ≤ 10% |
| K-3 | gyorsítás rögzített fokozatban, ismert fordulaton | gyorsulás = nyomaték × áttétel × hatásfok / (keréksugár × tömeg), ≤ 10% |
| K-4 | kigurulás 250 km/h-ról üresben | a légellenállásból számított lassuláshoz képest ≤ 10% |
| K-5 | rugóösszenyomás-többlet 200 km/h-nál | a leszorítóerőből számított értékhez képest ≤ 15%, tengelyenként |

### 4.5. Tesztautó — ADR-U03

A Chaos-járműhöz csontvázas háló kell kerék-csontokkal; tartalom viszont nincs, és az ügynök bináris assetet nem tud készíteni.

- **Javasolt út:** generátor (`ue5/Tools/vehicle/make_mule.py`) a járműparaméterekből szöveges csereformátumú modellt ír — karosszéria-doboz a tengelytáv és a nyomtáv szerint, négy henger a keréksugárral, csontváz gyökérrel és négy kerék-csonttal. Szerkesztő-szkript importálja, létrehozza az egyszerű, összetett ütközőtestet (a kerekekre külön test nem kell), a kerék-osztályokat és a jármű-Blueprintet. Előny: saját, jogtiszta, megismételhető, és **a geometria pontosan egyezik a fizikai paraméterekkel**.
- **Tartalék:** a motor jármű-sablonjának autója mérő-tesztautóként, dokumentált kézi lépéssel átvéve — vezethetőségi mérésre alkalmas, a kiadható tartalomba nem kerül.
- **Átvételi ellenőrzés** (a kézikönyv 1. és 4. fejezete): csont-tengelyek és forgáspontok; keréksugár; nyugalomban mind a négy kerék a síkon áll; lassú gurulási próba egyenesen, húzás nélkül (M-REST, M-ROLL).

### 4.6. Az árkád-maradványok eltávolítása

| Maradvány | Sors |
|---|---|
| testre ható „rásegítő" tolóerő (hibrid, nitró) | törölve; jövőbeli hibrid rendszer csak hajtónyomatékként, a hajtásláncon át |
| nitró-mezők és -műveletek | törölve |
| az AI nyomaték- és fordulat-szorzója, gázplafonja | törölve; az AI ugyanazt az autót vezeti (a nehézség az U03 dolga) |
| sérülésből fakadó gázlevágás; díszlet-gumikopás; üzemanyag-fogyás | kikerül a parancsútból; állapotmező csak valós modell mellett térhet vissza (U05) |
| szabálylogika a bemeneti függvényben | a 3. rétegbe kerül, megnevezett okkal naplózva |
| pályánkénti tapadás-szorzó és AI-gázplafon | törölve; a tapadás a felület fizikai anyagából jön (4.10) |

Minden törlés előtt–után ellenőrzött: a statikus kereső nem talál testre ható erő-hívást a járműkódban, kivéve a 4.4 szerinti, tesztelt aero-erőtörvényt.

### 4.7. Enhanced Input: műveletek és kontextusok

- **Műveletek:** `IA_Steer`, `IA_Throttle`, `IA_Brake` (egytengelyű), `IA_Handbrake`, `IA_GearUp`, `IA_GearDown`, `IA_Camera`, `IA_LookBack`, `IA_Reset`, `IA_Pause`.
- **Kontextusok eszközönként:** `IMC_Keyboard`, `IMC_Gamepad`, `IMC_Wheel`. A kiosztás forrása `ue5/Data/Input/bindings.json`; az asseteket szerkesztő-szkript hozza létre belőle (megismételhető, nincs kézi kattintás).
- **A kontextusban tilos a simítás és a holtjáték-módosító** — csak tengelyirány és előjel. A holtjáték és a görbe a formálóban él (tesztelhető).
- **Aktív eszköz:** az utoljára jelet adó eszköz profilja érvényes; a váltás naplózott esemény. Fókuszvesztéskor minden parancs semleges a következő lépésben.
- **Eszköz nélküli profil státusza NOT RUN** — kontroller vagy kormány hiányában a hozzá tartozó kapusor nem kaphat PASS-t (a kézikönyv 3. fejezete).

### 4.8. Bemenet-formálás és a kettős szűrés kizárása

**Formáló (`ApexCore`, rögzített lépésben):**

| Paraméter (billentyű) | Alapérték | Megjegyzés |
|---|---|---|
| Kormány felfutása teljes kitérésig / elengedése | 0,22 s / 0,16 s | lineáris ráta: `Δ = ráta · dt` |
| Ellenirány | 0,12 s a nulláig, onnan a felfutási ráta | a nullátmenet a naplóban látszik |
| Gáz felfutása / elengedése | 0,20 s / 0,10 s | |
| Fék felfutása / elengedése | 0,12 s / 0,08 s | A–B jelölt: 0,20 s száraz / 0,27 s nedves (a kézikönyv kísérleti értékei — mérendők, nem szabványok) |
| Mindkét irány lenyomva | semleges | |
| Gáz és fék együtt | fék-elsőbbség, a gáz 0 | beállítható |
| Sebességfüggő kormánytartomány | 60 km/h alatt 100%, 250 km/h-nál 35% | **explicit, kikapcsolható segéd**; a tapadási határ túlléphető |

Az értékek a web W07 4.3 táblájával azonosak — a két sáv ugyanarról a kiindulásról hangol.

**Kontroller:** `sign(x) · clamp((|x| − d) / (1 − d), 0, 1)^p`, alapból `d = 0,08`, `p = 1,6` a kormányra; a ravaszokra `d = 0,04`, `p = 1,0`. **Kormány és pedál:** kalibrált végállások, lineáris leképezés.

**A kettős szűrés kizárása:**

1. A Chaos saját bemeneti rátái (kormány, gáz, fék felfutása és visszaesése) **áteresztőre** állítva: a teljes úthoz szükséges idő kisebb egy fizikai lépésnél.
2. A Chaos sebességfüggő kormánygörbéje lapos; a sebességfüggés egyetlen helyen, a formálóban él.
3. **Bizonyítás méréssel:** lépcsős parancsra az alkalmazott érték (4. réteg) egy fizikai lépésen belül eléri a formált értéket (2. réteg); az eltérés ≤ 0,02 (U02-G6).
4. `-LegacyDigitalControls`: a formálót megkerülő, nyers 0/1 út — kizárólag összehasonlító próbához (a Labor A „régi bemenete").
5. Hangolási szabály: egyszerre egyetlen réteg egyetlen paramétere változhat; minden változtatás A–B próbával jár.

**Rajtzár:** a jármű `SetDriveLocked` felülete — zárva a gáz pörgeti a motort (hang, fordulat), de hajtónyomaték nem jut a kerékre, és az autó nem gurul. A feloldás egyetlen, naplózott esemény; a versenybíró (U03) hívja, soha nem felület-animáció vége.

### 4.9. Telemetria

- **Komponens:** `ApexTelemetry` — előre lefoglalt gyűrűpuffer az `ApexCore`-ban; lépésenként 0 halomfoglalás; a lemezre írás blokkonként, munkaszálon történik. Kikapcsolva nulla költség.
- **Fájlok** futásonként (`Saved/ApexTelemetry/<futás-azonosító>/`): `header.json`, `input_events.csv`, `samples.csv`, `summary.json`.
- **Fejléc:** build-azonosító, platform, motorverzió, bemeneti profil, pálya, autó, gumi, segédek, időjárás, seed, képkocka-korlát, mintavételi sűrűség és mód, fizikai lépésköz. **Eszköz-sorozatszám és felhasználónév nem kerülhet bele.**
- **Eseménysor:** `event_t, source, raw_value, action, edge`.
- **Mintasor:** `sim_t, frame_id, step_dt` · a kormány, a gáz és a fék **négy szinten** (`raw`, `shaped`, `cmd`, `applied`) · `wheel_angle_deg, speed_mps, yaw_deg_s, long_acc_mps2, lat_acc_mps2, wheel_contact_mask, surface_id[4], slip_ratio[4], slip_angle_deg[4], suspension_mm[4], wheel_load_n[4], gear, rpm, limit_reason, segment_id`.
- **Összesítő:** a próba kiértékelt mérőszámai (4.11) és a küszöbök szerinti ítélet.
- **Séma-ellenőrző** (CI): az oszlopok, a mértékegységek és a fejléc kötelező mezői; a tulaj által visszaküldött fájlokra is lefut.

### 4.10. Tesztpálya (`L_Dev_Proving`)

Szerkesztő-szkript építi (megismételhetően), a web mérőpályájával közös elemekkel:

| Elem | Méret | Mire szolgál |
|---|---|---|
| Sík egyenes | 1 km közös szakasz + 2 km meghosszabbítás | gyorsítás, végsebesség, fékút |
| Körpályák | 50 m és 150 m sugár | tartós oldalgyorsulás, alul-/túlkormányzás |
| Szlalom | jelölések 30 m-enként | irányváltás |
| Rázókő-sáv | egységes profil, generált hálóból | függőleges terhelés |
| Száraz és nedves sáv egymás mellett | 2 × 6 m széles, 400 m | nedves fékút; kétfelületes próba |
| Technikás hurok | 1,6 km: 15 m sugarú hajtű, sikán, 220 m sugarú gyors ív | kézi A–B–B–A kör |

- **Felületek:** fizikai anyagok stabil azonosítóval (`dry_asphalt`, `wet_asphalt`, `kerb`, `grass`); a nedves felület tapadása a közös gumiadat nedves aránya. A teljes vízállapot-szolgáltatás az U04 dolga; itt két rögzített felület van.
- **Olcsó megjelenítés:** egyszínű anyagok, rács-textúra, jelölőtáblák — a mérést látvány nem zavarhatja.
- **Jelölők:** nevesített rajtpontok minden manőverhez (`PG_Straight_Start`, `PG_Skid150`, `PG_Slalom`, `PG_Split`, `PG_Loop`).

### 4.11. Manőverek és próbák

Önfuttató mód csomagolt Development buildben: `-APEXProbe=<jel>` — a szkript a megadott rétegben adja a jelet, a végén `summary.json`-t ír és kilép. A kézikönyvben nevesített `-APEXKeyProbe` és `-APEXTurnProbe` a P-BRAKE, illetve a P-STEP álneve.

**Járműdinamikai manőverek** (parancsszinten, a formálót megkerülve — a jármű válaszát mérik):

| Jel | Manőver | Mért érték |
|---|---|---|
| M-REST | álló autó 60 s | elmozdulás, legnagyobb sebesség, kerék-érintkezés |
| M-ROLL | lassú gurulás 20 km/h-val egyenesen | oldalirányú elhúzás 200 m-en |
| M-ACC / M-TOP | padlógáz automata váltással | 0–100, 0–200 idő; végsebesség |
| M-BRK-200 / M-BRK-100 | teljes fék egyenesben | fékút a fékparancs lépésétől a megállásig (< 0,1 m/s), átlagos lassulás, blokkolás |
| M-STEP | lépcsős kormány 120 km/h-nál a legnagyobb oldalgyorsulás 60%-ára | yaw-ráta 63% és 90% ideje, túllövés |
| M-SKID | állandó sugarú kör (50 m, 150 m) lassan növelt sebességgel | legnagyobb tartós oldalgyorsulás, kormányzási gradiens |
| M-SLALOM | 30 m-es bóják | legnagyobb hibátlan sebesség |
| M-LIFT | gázelvétel terhelt kanyarban | a yaw-változás korlátos, az autó visszaállítható |
| M-KERB | rázókő-sáv 100 km/h-val | legnagyobb függőleges gyorsulás, nincs elszállás |
| M-SPLIT | teljes fék, bal kerekek nedvesen, jobb kerekek szárazon | az autó a nagyobb tapadású oldal felé húz; a kerekenkénti felület-azonosító a naplóban helyes |

**Láncpróbák** (a nyers rétegben, szimulált eszközzel — a teljes utat mérik):

| Jel | Próba | Mit mér |
|---|---|---|
| P-TAP80 | 80 ms kormánykoppintás 120 km/h-nál | yaw-csúcs, oldalelmozdulás 1 s múlva, visszatérés |
| P-STEP | tartós kormány 120 km/h-nál | yaw 63% és 90% ideje, túllövés |
| P-REV | bal–jobb gyors váltás | nullátmenet ideje, túllövés |
| P-BRAKE | hosszú fék 200 km/h-ról | fékút, stabilitás, blokkolás ideje |
| P-WS | gáz és fék együtt, majd elengedés minden sorrendben | nincs maradó gáz vagy fék |
| P-FOCUS | fókuszvesztés gázadás közben | semleges parancs a következő lépésben |
| P-LAT | billentyű-él → első fizikai válasz | késleltetés lépésben és képkockában |
| P-FPS | a P-STEP, P-TAP80 és M-BRK-200 30/60/120/144 FPS-korláttal, 3 ismétléssel | szórás a korlátok között |

A körpályás és szlalom-manőverhez egyszerű útvonal-követő tesztvezető tartozik (tesztkód, nem az U03 AI-ja). Megjelenítő nélküli futtatás logikai ellenőrzésre jó, **vezethetőségi bizonyítékra nem** — a PASS-hoz a játékos útja, látható kamera és teljesített kör kell (a kézikönyv 5. fejezete).

### 4.12. Hibakereső parancsok és indítókapcsolók

| Parancs | Hatás |
|---|---|
| `Apex.Telemetry.Start` / `Stop` | felvétel be/ki |
| `Apex.Probe.Run <jel>` | manőver vagy próba indítása futás közben |
| `Apex.Vehicle.Class <azonosító>` | osztályváltás újraépítéssel |
| `Apex.Vehicle.Place <jelölő>` | áthelyezés nevesített rajtpontra, nullázott sebességgel (csak fejlesztési buildben) |
| `Apex.Input.Profile <azonosító>` | bemeneti profil váltása |
| `Apex.Debug.Input 0/1` | a négy parancsszint élő kijelzése |
| `Apex.Debug.Wheels 0/1` | érintkezési pontok, kerékterhelés, csúszás, rugóút rajzolása |
| `Apex.FrameCap <n>` | képkocka-korlát a P-FPS-hez |

Indítókapcsolók: `-APEXProbe=`, `-ApexCar=`, `-ApexTrack=`, `-ApexSeed=`, `-ApexFrameCap=`, `-LegacyDigitalControls`, `-ApexAutoQuit=`. A motor beépített járműdiagnosztikájának a célverzióban elérhető parancsait az `ue5/Docs/VEHICLE_DEBUG.md` sorolja fel — kipróbálva, nem emlékezetből.

### 4.13. Kamerák

- **Mérőkamera:** rögzített látószög, nincs késleltetés, rögzített expozíció; nevesített állások a tesztpályán (`MK-P1…P4`). A bizonyíték-felvétel ebből készül.
- **Követő kamera:** rugós kar dokumentált hosszal és késleltetéssel; ütközés-vizsgálat, hogy ne kerüljön geometriába (legalább 0,30 m távolság az átlátszatlan ütközőktől — a QG-STAB-03 megfelelője). **A kamera nem kormányoz:** semmilyen kameraérték nem hat vissza a parancsra.
- **Belső nézet:** a szempont a jármű adatfájljából jön (`eyePointM`), nem kódból; ellenőrző igazolja, hogy a pont a karosszéria-dobozon belül, a tető alatt van. Képteszt: a kép középső 60%-ában a közel fekete képpontok aránya ≤ 2% (a QG-STAB-02 megfelelője) — a tesztautóval is.
- A hátranézés a kamera saját állapota, nem a rugós kar elforgatása menet közben.

### 4.14. Költségvetés

| Elem | Keret |
|---|---|
| Bemenet-formáló | ≤ 0,01 ms / lépés |
| Telemetria (felvétel közben) | ≤ 0,05 ms / lépés; 0 halomfoglalás lépésenként |
| Telemetria hatása a képkockaidőre | p95 különbség be/ki ≤ 0,3 ms |
| 20 jármű fizikája 120 Hz-en a tulaj gépén | a mérés az U06 dolga; itt 1 és 12 autóval feljegyzendő |

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. Motor-API nevét a célverzió fejlécéből vedd. Amit nem a CI igazol, az NOT RUN, amíg a tulaj bizonyítéka meg nem érkezik. Egy feladat = egy PR.

**T-U02-01 — ADR-U02 és a rögzített fizikai lépés**
Cél: 4.2. Lépések: ADR; beállítás; a feloldott lépésköz indítási naplózása; lépésszámláló. Elfogadás: a csomagolt build naplója a rögzített lépésközt mutatja; U02-G8 előfeltétele.

**T-U02-02 — Paraméter-átváltó és beállítási lap**
Cél: 4.3. Lépések: magfájlok három osztályra; `params_to_chaos.py`; származtatott ellenőrzések; tesztek. Elfogadás: U02-G1 része; hibás lapra az átváltó megáll.

**T-U02-03 — Tesztautó-generátor és import-szkript (ADR-U03)**
Cél: 4.5. Lépések: generátor; import; ütközőtest; kerék-osztályok; Blueprint; átvételi ellenőrzés. Elfogadás: M-REST és M-ROLL a tulaj gépén.

**T-U02-04 — Chaos-leképezés adat-assetből**
Cél: 4.4. Lépések: `DA_Vehicle_*` betöltése; a komponens és a kerék-osztályok teljes beállítása; nyomatékgörbe; a kódba égetett presetek törlése. Elfogadás: a komponens minden értéke az adatból jön (indítási dump a naplóban).

**T-U02-05 — Az árkád-maradványok eltávolítása**
Cél: 4.6. Lépések: a tábla szerinti törlések; statikus kereső a testre ható erőkre; a szabálylogika kiemelése a 3. rétegbe. Elfogadás: a kereső zöld; a HUD-adat nem mutat modell nélküli értéket.

**T-U02-06 — Enhanced Input műveletek és kontextusok**
Cél: 4.7. Lépések: `bindings.json`; asset-létrehozó szkript; aktív eszköz kezelése; fókuszvesztés. Elfogadás: P-FOCUS; a régi kötések törölve.

**T-U02-07 — Bemenet-formáló és a kettős szűrés kizárása**
Cél: 4.8. Lépések: formáló az `ApexCore`-ban tesztekkel; a Chaos rátáinak áteresztőre állítása; lapos kormánygörbe; `-LegacyDigitalControls`; rajtzár. Elfogadás: U02-G1 része; U02-G6.

**T-U02-08 — Telemetria-komponens**
Cél: 4.9. Lépések: gyűrűpuffer; mintavétel az ADR szerint; blokkos írás; fejléc; séma-ellenőrző. Elfogadás: U02-G9 séma-része; a 4.14 keretei.

**T-U02-09 — Tesztpálya**
Cél: 4.10. Lépések: építő-szkript; fizikai anyagok; jelölők; mérőkamera-állások. Elfogadás: a pálya egy paranccsal újraépíthető; második futtatás nem változtat.

**T-U02-10 — Manőverek, próbák, kiértékelő**
Cél: 4.11. Lépések: önfuttató mód; tesztvezető; kiértékelő az `ApexCore`-ban (felfutási idő, túllövés, fékút, tartós oldalgyorsulás) rögzített mintaadatokon tesztelve; küszöbök a `ue5/Data/Gates/handling.json`-ban. Elfogadás: a kiértékelő tesztjei zöldek a CI-ben; a próbák a tulaj gépén lefutnak.

**T-U02-11 — Hibakereső parancsok és kamerák**
Cél: 4.12, 4.13. Lépések: parancsok; mérőkamera; követő és belső kamera az invariánsokkal; szempont-ellenőrző. Elfogadás: a belső nézet képtesztje; a parancsok dokumentálva.

**T-U02-12 — Kalibráció, osztályhangolás, Labor A**
Cél: 4.4 K-1…K-5, 4.11, a kézikönyv Labor A-ja. Lépések: kalibrációs kör; a `tuned` blokk beállítása a célsávokra (egyszerre egy paraméter); Labor A jegyzőkönyv; kézi A–B–B–A űrlap. Elfogadás: U02-G2…G10.

## 6. Kódminőségi elvárások

- A formáló, a kiértékelő, az átváltó és a telemetria-puffer az `ApexCore`-ban él, motor nélkül tesztelve; a motor-osztályok vékony illesztők.
- Mértékegység minden név végén; a centiméter–méter és a motoregység–newton átváltás egy helyen.
- A parancsútban nincs rejtett szorzó: minden beavatkozás megnevezett segéd vagy szabály, naplózott okkal.
- A fizikai lépésben nincs halomfoglalás, fájlművelet, naplósor.
- Hangolt érték csak adatfájlban élhet, indoklással és a mérés hivatkozásával.
- Ismeretlen autó-azonosítóra kontrollált hiba; néma tartalék tilos.
- Fájl ≤ 500 sor, függvény ≤ 80 sor.

## 7. Tesztterv

**1. Statikus (CI):** az U01 ellenőrzői; kereső a testre ható erőkre és a régi bemeneti kötésekre; a telemetria-séma és a `bindings.json` ellenőrzése; a `.chaos.json` forrás-hash egyezése.

**2. Egységtesztek (CI, `ApexCore`):** formáló — ráták, nullátmenet, mindkét irány, fék-elsőbbség, `dt`-függetlenség (30/60/120/144 Hz-nek megfelelő lépésfelbontással azonos kimenet a rögzített lépésben); holtjáték-képlet a határokon; gyűrűpuffer túlcsordulása; átváltó és beállítási lap; kiértékelő ismert jelalakokon.

**3. Determinisztikus szcenáriók (CI):** rögzített nyers bemenetsor → formált parancs: kétszer futtatva bitre azonos; a kiértékelő rögzített telemetria-mintákon a várt mérőszámot adja.

**4. Motor-automatizált tesztek (a tulaj gépe):** adat-asset betöltése; a komponens értékeinek egyezése a `.chaos.json`-nal; a rajtzár viselkedése; a belső nézet szempont-ellenőrzője.

**5. Önfuttató próbák (a tulaj gépe, csomagolt build):** K-1…K-5; M-*; P-*; a P-FPS mátrixa. Egy parancs: `Run-Gate.ps1 -Gate U02-ALL`.

**6. Képernyős ellenőrzés (a tulaj gépe):** mérőkamerás felvétel az M-BRK-200 és az M-STEP futásáról; a belső nézet képtesztje; a hibakereső rétegek képernyőképe.

**7. Kézi próba (a tulaj):** A–B–B–A a technikás hurkon — ugyanaz a vezető, autó, pálya, körülmény; változatonként három érvényes kör; A = alapprofil, B = a fék-jelölt (4.8). Feljegyzendő: köridők, hibák oka, korrigálhatóság, bemelegedés. Ezután 10 perc szabad vezetés.

## 8. QA-kapuk

**Belépési kapu:** U01-G1…G8 PASS (vagy dokumentáltan HOLD a tulajra váró soroknál).

**Kilépési kapuk:**

| Kapu | Mérőszám | Küszöb | Parancs | Visszaküldendő |
|---|---|---|---|---|
| U02-G1 | `ApexCore` tesztek | minden zöld | CI | a futás hivatkozása |
| U02-G2 | kalibráció és nyugalom | K-1…K-4 ≤ 10%, K-5 ≤ 15%; M-REST: elmozdulás ≤ 1 cm, sebesség ≤ 0,02 m/s, négy kerék a talajon; M-ROLL: elhúzás ≤ 0,2 m / 200 m | `Run-Gate.ps1 -Gate U02-G2` | összesítők, telemetria |
| U02-G3 | lépcsős kormányválasz (GT3, 120 km/h, száraz) — QG-HAND-01 | yaw-ráta 63%-a 80–180 ms alatt; túllövés ≤ 15% | `-Gate U02-G3` | M-STEP telemetria, felvétel |
| U02-G4 | fékút (GT3, száraz) — QG-HAND-02 | 200 → 0: 90–115 m; 100 → 0: 25–32 m | `-Gate U02-G4` | M-BRK telemetria, felvétel |
| U02-G5 | tartós oldalgyorsulás (GT3, 150 m sugár) — QG-HAND-03 | 1,5–2,0 g | `-Gate U02-G5` | M-SKID telemetria |
| U02-G6 | késleltetés és kettős szűrés — QG-HAND-04 | a beolvasás képkockájától az első fizikai válaszig ≤ 1 fizikai lépés (a beolvasás előtt legfeljebb 1 képkocka várakozás); `applied` − `shaped` ≤ 0,02 egy lépés után | `-Gate U02-G6` | P-LAT, P-STEP telemetria |
| U02-G7 | osztály-célsávok | a Formula és a Hyper a W06 4.9 minden sorában a sávon belül | `-Gate U02-G7` | összesítők |
| U02-G8 | képkockasebesség-függetlenség | 4 korlát × 3 ismétlés: fékút szórása ≤ 1%; yaw 63% ideje ≤ 1 fizikai lépés eltérés; oldalgyorsulás-csúcs ≤ 2% | `-Gate U02-G8` | P-FPS mátrix |
| U02-G9 | Labor A és telemetria-séma | a leadandók teljesek (12.2); a fájlok a sémának megfelelnek; nincs eszköz-sorozatszám | `-Gate U02-G9` + CI | jegyzőkönyv, fájlok |
| U02-G10 | kézi próba és stabilitás | A–B–B–A jegyzőkönyv változatonként 3 érvényes körrel; 10 perc alatt 0 végzetes hiba; telemetria be/ki p95 ≤ 0,3 ms | kézi + `-Gate U02-G10` | űrlap, napló |

Az U02-G2…G10 csak a tulaj gépén adható ki; bizonyíték nélkül **NOT RUN**. Eszköz hiányában a kontroller- és kormányprofil sorai NOT RUN-ok, és ez a sprintet nem buktatja meg — de PASS-ként nem jelenthető.

## 9. Nulla-regresszió ellenőrzőlista

- [ ] U01-G1…G7 újrafuttatva és zöld (fordítás, csomag, minták, higiénia).
- [ ] A változtatás csak `ue5/**` alatt történt; a `game/**` és a legacy érintetlen (a közös adatfájl csak olvasott).
- [ ] A `.chaos.json` fájlok a forrásukból újragenerálva bitre azonosak.
- [ ] A hangolás után minden korábban PASS manőver újrafutott (egyetlen paraméter változása is a teljes U02-G2…G8 sort indítja).
- [ ] A telemetria kikapcsolva nem változtat a viselkedésen (P-STEP be/ki azonos tűrésen belül).
- [ ] A törölt árkád-elemekre semmi nem hivatkozik (statikus kereső; a HUD-adat mezői rendezve).
- [ ] Az indítópálya (U01) továbbra is elindul és kilép.

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| Az aszinkron rögzített lépés a célverzióban hibás a járművel | változó lépés marad | ADR-U02 B változata, mért szórással, HOLD |
| A Chaos gumimodellje nem éri el a célsávot | U02-G5 vagy G7 bukik | `tuned` blokk; ha nem elég, ADR az eltérésről vagy saját gumierő-modell későbbi sprintben |
| A mértékegység-leképezés hibás | hamis hangolás | K-1…K-5 a hangolás **előtt** |
| A generált modell importja a célverzióban nem megy | nincs tesztautó | ADR-U03 tartalék útja |
| A fizikai lépésenkénti mintavétel nem elérhető | pontatlan idősor | játékszál-mintavétel lépésszámlálóval, a fejlécben jelölve |
| A tulajnak nincs kontrollere vagy kormánya | hiányzó profilok | NOT RUN, külön jelölve |
| A hangolás „érzésre" történik | visszatérő viták | minden állítás mért mennyiség; A–B–B–A |

**Visszaállás:** a formáló kikapcsolható (`-LegacyDigitalControls`), a hangolt blokk adatfájl (visszaállítható commit); az ADR-U02 változatai konfigurációból válthatók.

## 11. Leadandók és Definition of Done

**Leadandók:** ADR-U02, ADR-U03; magfájlok és `.chaos.json` három osztályra beállítási lappal; tesztautó-generátor és import-szkript; adat-assetből beálló jármű; Enhanced Input műveletek és kontextusok szkriptből; formáló, kiértékelő, telemetria-puffer az `ApexCore`-ban; telemetria-komponens és séma-ellenőrző; `L_Dev_Proving` építő-szkript; önfuttató manőverek és próbák; hibakereső parancsok és `VEHICLE_DEBUG.md`; mérő-, követő és belső kamera; `handling.json` küszöbfájl; Labor A jegyzőkönyv; A–B–B–A űrlap; `ue5/Evidence/U02/`.

**Kész, ha:**

- [ ] a T-U02-01…12 lezárva;
- [ ] U02-G1 PASS a CI-ben;
- [ ] U02-G2…G10 PASS a tulaj visszaküldött bizonyítékával — vagy dokumentáltan NOT RUN és a sprint HOLD;
- [ ] a 9. fejezet listája kipipálva;
- [ ] a `plans/README.md` állapottáblája frissítve.

## 12. Függelék

### 12.1. A QG-HAND kapuk megfeleltetése

| Közös kapu | UE-kapu | Manőver | Eltérés a web méréstől |
|---|---|---|---|
| QG-HAND-01 | U02-G3 | M-STEP | nincs; a küszöb azonos |
| QG-HAND-02 | U02-G4 | M-BRK-200, M-BRK-100 | nincs |
| QG-HAND-03 | U02-G5 | M-SKID (150 m) | nincs |
| QG-HAND-04 | U02-G6 | P-LAT | a „szimulációs lépés" itt a rögzített fizikai lépés |

A web sáv állapot-hash egyezése helyett az UE sávban **tűréses** egyezés a kapu (U02-G8), mert a motor fizikája futások között nem garantáltan bitre azonos.

### 12.2. Labor A — leadandó-sablon

| Elem | Tartalom |
|---|---|
| Elrendezés | egy autó (GT3), az egyenes; száraz és nedves sáv |
| Jelek | 80 ms impulzus (P-TAP80), tartós fék (P-BRAKE), irányváltás (P-REV) |
| Három idősor | régi bemenet (`-LegacyDigitalControls`), új bemenet (formált), fizikai kimenet — egymás fölött, közös időtengelyen |
| Képkocka-korlát | 30, 60, 120 |
| Kézi ellenpróba | ugyanaz a szakasz kézzel vezetve |
| Reprodukciós út | a pontos parancs és a build-azonosító |
| Két mérhető állítás | pl. „rövid impulzusnál a yaw-csúcs X%-kal kisebb"; „a fékút szórása a három korlát között Y%" |
| Megmaradt kockázat | egy megnevezett, még nem mért helyzet |

### 12.3. A meglévő váz megfelelői

| Meglévő állapot | Új állapot |
|---|---|
| régi tengely-kötés, nyers 0/1 a komponensbe | Enhanced Input, saját formáló, négy naplózott parancsszint |
| ismeretlen Chaos-ráta a saját logika alatt | a Chaos rátái áteresztők; méréssel igazolva |
| a preset nagy része halott adat | minden érték adat-assetből, indítási dumppal igazolva |
| állandó nyomaték, „majd az editorban" görbe | nyomatékgörbe az adatfájlból; számított csúcsteljesítmény a beállítási lapon |
| testre ható rásegítő erő, nitró | törölve |
| AI-nak gyengített motor | azonos autó; a nehézség az U03-ban |
| képkockától függő fizikai lépés | rögzített 1/120 s (ADR-U02) |
| pályánkénti tapadás-szorzó | felület-azonosító és fizikai anyag |
| rögzített belső kamerapont minden osztályra | szempont a jármű adatából, ellenőrzővel és képteszttel |
| nincs mérés | manőverek, próbák, telemetria, kalibráció, Labor A |
