# U03 — Pálya-pipeline, versenybíró, AI: közös pályaadatból szabályosan mért, 12 autós futam

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | UE5 |
| Előfeltétel | U02 (rögzített 1/120 s fizikai lépés, a jelút öt rétege, `SetDriveLocked`, `ApexTelemetry`, önfuttató próbák, felület-azonosítók, mérőkamera), rajta keresztül U01 (`ApexCore`, kapufuttató, szerkesztő-szkriptek kerete). A közös pályaadat-séma a web W05 4.1 pontja; amíg a `game/data/tracks/` fájljai nem léteznek, az U03 magfájlokkal dolgozik (4.1) |
| Érintett könyvtárak | `ue5/Source/**`, `ue5/Tools/track/**`, `ue5/Tools/vehicle/**` (burok-eszköz), `ue5/Tools/Gates/**`, `ue5/Data/Tracks/**`, `ue5/Data/Race/**` (új), `ue5/Data/Gates/**`, `ue5/Data/Vehicles/*.envelope.json`, `ue5/Tracks/**` (kivezetés), `ue5/Docs/**`, `ue5/Evidence/U03/**`; szkripttel létrehozott assetek: `/Game/Apex/Tracks/ApexOval`, `/Game/Apex/Maps/L_Dev_RaceLab`; a repó gyökerében kizárólag `.github/workflows/ue5-*.yml` |
| Tiltott területek | a legacy web játék és a `game/**` (csak olvasható forrás); valós pálya neve vagy vonalvezetése kiadható tartalomban; átfedés-eseményre épülő időmérés; világbeli távolságból számolt rangsor; az AI-nak adott rejtett tapadás, teljesítmény vagy teleport; felület-animáció végéhez kötött rajtengedély; kézzel kattintott, szkript nélküli pályaelem; az U02 járműadatainak, formálójának és Chaos-beállításának módosítása |
| Kapcsolódó hibák | DEF-042 (soha nem fordított váz). Tanulságként: DEF-008 (az óra az első képkocka előtt indul), DEF-014 (képkockasebesség-függő logika), DEF-016 (láthatatlan fal), DEF-018 (sínen futó, gumiszalagos AI), DEF-019 (a körérvényesítés nem védi a körszámlálást), DEF-039 (valós pályanevek), DEF-002 (tereptárgy az úttesten) |
| Kapcsolódó kapuk | U03-G1…G10; a QG-RACE-01 (U03-G3) és a QG-AI-01 (U03-G9) UE-beli megfelelői |
| Átvett elemek | a régi átváltó ívhossz-táblája bináris kereséssel; a zárt hurok normalizálása; a „csak a soron következő kapu számít" elv; a rajtot a játékmód adja, nem a felület; az állandó gáz–kormány tesztmód; a web W05 sémája és validálási szabályai, a W09 szabályai és kiinduló értékei |
| Közös szabályok | `plans/KOZOS_ALAP.md`, `plans/SPRINT_TERKEP.md` U03 szakasza, a kézikönyv 1., 2., 6., 7. és 13. fejezete (Labor B), valamint a 14. fejezet futamlapja |

**Az UE5 sáv alapszabálya itt is érvényes:** a fejlesztő ügynök Linuxon dolgozik, motor és GPU nélkül. Ezért a sprint súlypontja szándékosan oda kerül, ahol a CI bizonyítani tud: az átváltó, a validátor, a pálya-matematika, a versenybíró és az AI teljes logikája Python-eszközökben és az `ApexCore`-ban él, teszttel. A motorban vékony illesztő marad; minden állítás, amely Chaos-járműről, épített pályáról vagy képről szól, a tulaj Windows + RTX gépén, csomagolt buildben, egy paranccsal (`Run-Gate.ps1 -Gate <kapu>`) mért adat — bizonyíték nélkül **NOT RUN**.

## 1. Cél és eredmény

**Cél:** a web sávval közös pályaadatból **vezethető, szabályosan mért futam** álljon elő (12 autó, 3 kör) úgy, hogy a versenyszabály és az AI logikája motor nélkül, a CI-ben bizonyított, a motor pedig csak végrehajtja.

**Mérhető eredmények:**

1. A pályaadat egyetlen forrásból, átváltón és validátoron át jut a motorba; a mértékegység- és tengelyváltás tesztelt, a kimenet ismételhető (U03-G2).
2. A három útvonal — fizikai út, versenyhaladás, versenyív — külön adat és külön kód; a spline-kulcs nem léphet be a logikába (U03-G1, G2).
3. A kontrollpálya (`L_ApexOval`) és a laborpálya (`L_Dev_RaceLab`) szkriptből épül, kattintás nélkül; a felszín az adattal 1 cm-en belül egyezik (U03-G6).
4. Az időmérés szakasz-metszéssel, lépésen belüli interpolációval történik; a pontosság ≤ 1 ms (U03-G4).
5. A körérvényesítés negatív tesztjei a QG-RACE-01 küszöbével teljesülnek (U03-G3).
6. A rajtengedély egyetlen mérvadó esemény, az első megjelenített képkocka után; a rács 12 autóval ütközés nélkül áll fel (U03-G4, G7).
7. Az AI ívhosszú célpontot követ, előre számított sebességprofillal, **ugyanazzal az autóval**, mint a játékos (U03-G5, G8).
8. A 12 autós, 3 körös futam a QG-AI-01 küszöbével teljesül mindkét pályán (U03-G9).
9. A Labor B leadandói és a tulaj kézi próbája jegyzőkönyvezett (U03-G10).

**Nem cél:** látvány (U04); a négy fiktív versenypálya tartalma, végleges HUD, hang, box (U05); 20 autós teljesítmény és streaming (U06). A két pálya itt szürke-dobozos mérőeszköz — és ez így helyes: a szabály és az AI nem a díszleten múlik.

## 2. Kiinduló állapot

A váz pálya-, verseny- és AI-kódja (1925 sor nyolc fájlban) soha nem futott, szint egy sincs. A statikus olvasás a következőket mutatja. (Az idézett sorok az auditált `901104b` commit állapotát mutatják; az U01 átnevezése után az angol megfelelőket az `ue5/Docs/IDENTIFIER_MAP.csv` adja — a fejlesztő azokra keressen.)

**Pályaadat és átváltó**

- **A forrás a repón kívül van:** [ue5/Tracks/convert_tracks_to_ue5.py:45] `os.path.join(SCRIPT_DIR, "..", "..", "apex-assets", "tracks", "tracks.json")` — a könyvtár nem létezik, a szkript tiszta klónban megáll. (Ellenőrizve: a gyökér `tracks/tracks.json` fájljára átirányítva három kimenet bitre azonosan előáll; a negyedik, a `qiddiya`, abból hiányzik — annak a forrása nincs meg.)
- **Valós pályák közelítései:** [ue5/Tracks/convert_tracks_to_ue5.py:48] `TARGET_IDS = ["qiddiya", "singapore", "miami", "suzuka"]`, pályánként 12–16 kontrollpontból ([ue5/Tracks/suzuka_spline.json:89] `"control_point_count": 16,`; [ue5/Tracks/singapore_spline.json:89] `"control_point_count": 12,`), modellezett, nem mért magassággal ([ue5/Tracks/suzuka_spline.json:18] `a magasság modellezett, nem mért`). Jogi kockázat (DEF-039) és túl durva geometria egyszerre.
- **A hossz nem mérés, hanem kalibráció:** [ue5/Tracks/convert_tracks_to_ue5.py:211] `scale *= target_length_m / spline.length_m`, ezért lehet a hiba kereken nulla ([ue5/Tracks/suzuka_spline.json:31] `"length_error_m": 0.0,`); az ellenőrző mégis erre épít kaput ([ue5/Tracks/validate_tracks.py:39] `if abs(length_err_pct) > 1.0:`) — körkörös bizonyítás.
- **Az adatot igazították az ellenőrzőhöz:** a „nincs valódi hajtű" feltétel ([ue5/Tracks/validate_tracks.py:69] `if r_min > 80.0:`) miatt a kontrollpontokat utólag élesítették ([ue5/Tracks/convert_tracks_to_ue5.py:91] `{"move": {}, "sharpen": {4: -0.9, 8: -0.45}},`).
- **A közös séma szabályait sérti:** kapu 500 m-enként ([ue5/Tracks/convert_tracks_to_ue5.py:50] `CHECKPOINT_STEP_M = 500.0`; a közös szabály 100–400 m); a szektorhatár harmadol ([ue5/Tracks/convert_tracks_to_ue5.py:305] `s = length_m * sector / 3.0`), így a négy pályából háromnál nem esik kapura ([ue5/Tracks/track_validation.json:105] `szektorhatár nem esik checkpointra`) — a negyediknél is csak azért, mert ott a kapuk száma véletlenül osztható hárommal; a rajthelyek hosszában 4 m-re követik egymást ([ue5/Tracks/convert_tracks_to_ue5.py:316] `behind = GRID_FIRST_ROW_BEHIND_M + row * GRID_ROW_SPACING_M + col * 4.0`; a közös szabály legalább 8 m); a szélesség pályánként egyetlen szám, dőlés nélkül ([ue5/Tracks/convert_tracks_to_ue5.py:250] `width_m = float(track["track_width_m"])`).
- **A kereszteződés kezeletlen:** a nyolcas alakú pálya két ága keresztezi egymást (a 25 m-es mintákon 7,9 m-re, 10,2 m szintkülönbséggel: [ue5/Tracks/track_validation.json:405] `"closest_nonadjacent_xy_m": 7.9,`); az ellenőrző ezt kiírja, de szabályt nem köt hozzá ([ue5/Tracks/track_validation.json:416] `"issues": []`). A saját fejléce szerint a küszöbei nem is mérések: [ue5/Tracks/validate_tracks.py:7] `A küszöbök tervezési kapuk, nem mért UE5-eredmények (GPU-s editor kell hozzá).`
- **Az építés kézi:** [ue5/Tracks/PALYAEPITES.md:113] `- A kontrollpontokat Ctrl+kattintással végigrakjuk a terepen` (a leírás Python-importot is említ, de ilyen szkript nincs a repóban); a kapuláncot pipettával kell összekötni ([ue5/Docs/BLUEPRINT_TERV.md:563] `kattintás a következő kapura. Mindig az előzőn állítjuk a`), a rajtrácsot kézzel forgatni ([ue5/Docs/BLUEPRINT_TERV.md:343] `Irány: pályairányba fordítva (Local Transform ellenőrzése).`). Az ügynök ezt nem látja, a tulaj nem tudja megismételni.
- **Díszlet-adatok:** pályánkénti tapadásszorzó ([ue5/Tracks/track_presets.json:91] `"grip_factor": 0.85,` — az U02 4.6 törli); a tereptárgyak csak ívhosszal horgonyzottak ([ue5/Tracks/landmarks.json:1] `"anchor_distance_m":1200`, mellette befoglaló méret és szövegesen megadott oldal), alaprajzi helyzet, irány és foglalás-ellenőrzés nélkül (a DEF-002 hibaosztálya).

**Pálya-osztály**

- **Egy spline három szerepben:** [ue5/Source/ApexMotorsport/ApexTrackSpline.h:1] `pályaspline (ideális ív / racing line)` — ugyanaz a görbe a középvonal, a versenyív és a haladás mércéje; a fél szélesség állandó ([ue5/Source/ApexMotorsport/ApexTrackSpline.h:30] `float UtFelSzelessegCm = 700.0f;`). A kézikönyv 7.1 pontja szerint ez három külön útvonal.
- **Globális, ablak nélküli keresés:** [ue5/Source/ApexMotorsport/ApexTrackSpline.cpp:83] `const float InputKey = Spline->FindInputKeyClosestToWorldLocation(VilagPozicio);` — hajtűnél és kereszteződésnél a legközelebbi pont a másik ágra ugorhat (a kézikönyv 6.1 pontja).
- **Az előretekintés egyenesen megy:** [ue5/Source/ApexMotorsport/ApexTrackSpline.cpp:144] `const FVector KozelitoPont = AutoPozicio + Tangent * FMath::Max(LookaheadCm, 0.0f);`, majd újabb globális keresés ([ue5/Source/ApexMotorsport/ApexTrackSpline.cpp:148] `FVector CelPont = GetLegkozelebbiPont(KozelitoPont);`) — pontosan az „érintő × távolság" hiba.

**Kapu és versenylogika**

- **Átfedés-eseményes időmérés:** [ue5/Source/ApexMotorsport/ApexCheckpoint.cpp:37] `ErzekeloDoboz->OnComponentBeginOverlap.AddDynamic(this, &AApexCheckpoint::OnDobozAtfedesKezdete);` egy 500 cm vastag dobozon ([ue5/Source/ApexMotorsport/ApexCheckpoint.cpp:18] `ErzekeloDoboz->SetBoxExtent(FVector(250.0f, 900.0f, 300.0f));`). Következmény: az esemény akkor keletkezik, amikor az autó orra a doboz elülső lapjához ér, legalább 2,5 m-rel a vonal előtt — 20 m/s-nál 0,125 s-mal korábban, 90 m/s-nál 0,028 s-mal, vagyis a mért köridő a be- és kilépő sebességtől függ; az 5 m-es doboz és egy kb. 4,5 m-es karosszéria együtt 9,5 m, ezt 340 km/h-nál (94,4 m/s) egy 0,10 s-nál hosszabb képkocka (akadás) át is ugorhatja. Az irányt csak 10 cm/s fölött vizsgálja ([ue5/Source/ApexMotorsport/ApexCheckpoint.cpp:66] `if (Sebesseg.SizeSquared() > 100.0f`): a kapuban szinte álló autó rossz irányból is érvényes. A kapulánc kézzel fűzött ([ue5/Source/ApexMotorsport/ApexCheckpoint.h:37] `TObjectPtr<AApexCheckpoint> NextMarker;`).
- **Az óra a betöltéskor indul és képkockaidőn jár:** [ue5/Source/ApexMotorsport/ApexRaceGameMode.cpp:25] `InditsVisszaszamlalast();` a `BeginPlay`-ben (a DEF-008 megfelelője), [ue5/Source/ApexMotorsport/ApexRaceGameMode.cpp:291] `VisszaszamlalasHatravan -= DeltaSeconds;`, és a versenyidő is ([ue5/Source/ApexMotorsport/ApexRaceGameMode.cpp:328] `VersenyIdo += DeltaSeconds;`) — a köridő felbontása egy képkocka.
- **A korai rajt egy naplósor:** [ue5/Source/ApexMotorsport/ApexRaceGameMode.cpp:316] `korai rajt jelzés a játékostól` — szabály és következmény nélkül.
- **A rangsor a globálisan legközelebbi spline-pont elmozdulásából gyűlik:** [ue5/Source/ApexMotorsport/ApexRaceGameMode.cpp:394] `Versenyzo.OsszesHaladasCm += DeltaCm;`, fél körös átfordulás-kezeléssel ([ue5/Source/ApexMotorsport/ApexRaceGameMode.cpp:386] `if (DeltaCm > PalyaHosszCm * 0.5f)`); egy téves ág-ugrás a nyolcas pálya kereszteződésénél 2428 m-t (a kör 42%-át) ír jóvá vagy von le, amíg a keresés vissza nem ugrik; kapuhoz a haladás nem kötött. A HUD különbsége is ebből, centiméterben számol ([ue5/Source/ApexMotorsport/ApexRaceGameMode.cpp:690] `const float KulonbozetCm = Masik.OsszesHaladasCm - Versenyzo->OsszesHaladasCm;`).
- **A visszahelyezés a globálisan legközelebbi pontra tesz:** [ue5/Source/ApexMotorsport/ApexRaceGameMode.cpp:211] `PalyaSpline->GetSplineTavolsagPoziciohoz(Jarmu->GetActorLocation());` — levágás után előnyt adhat.
- **A futam nem biztos, hogy véget ér:** csak akkor zárul, ha mindenki célba ért ([ue5/Source/ApexMotorsport/ApexRaceGameMode.cpp:342] `bool bMindenkiCelban = Versenyzok.Num() > 0;`), időkorlát nincs; az azonos képkockában célba érők holtversenye feloldatlan ([ue5/Source/ApexMotorsport/ApexRaceGameMode.cpp:413] `else if (Masik.bCelbaErt && Versenyzo.bCelbaErt && Masik.CelIdo < Versenyzo.CelIdo)`).
- **Nincs rajtrács adatból:** a mezőny a szinten kézzel elhelyezett autókból áll ([ue5/Source/ApexMotorsport/ApexRaceGameMode.cpp:61] `for (TActorIterator<AApexVehiclePawn> It(GetWorld()); It; ++It)`); az állapotgép öt állapotú, betöltés, rács és eredmény nélkül ([ue5/Source/ApexMotorsport/ApexHUDData.h:11] `enum class EApexRaceState : uint8`).

**AI**

- **Kormány:** az irányhiba lineárisan, sebességtől függetlenül válik paranccsá ([ue5/Source/ApexMotorsport/ApexAIController.cpp:112] `FVector2D(-90.0f, 90.0f), FVector2D(-1.0f, 1.0f), DeltaRotacio.Yaw);`).
- **Sebesség:** nincs profil; a „görbület" előre nézett irányváltozás fokban ([ue5/Source/ApexMotorsport/ApexAIController.cpp:171] `const float GorbulesFok = PalyaSpline->GetMaxGorbulesFok(SplineTavolsagCm, EloreNezesCm, 1000.0f);`), a kanyarsebesség sugár és tapadás nélküli képlet ([ue5/Source/ApexMotorsport/ApexAIController.cpp:176] `const float MinKanyarSebessegKmh = 55.0f + Ugyesseg * 45.0f;`), a fék a pillanatnyi sebességhibából jön ([ue5/Source/ApexMotorsport/ApexAIController.cpp:341] `Fek = FMath::Clamp((SebessegKmh - CelSebessegKmh) / 60.0f, 0.15f, 1.0f);`) — visszafelé korlátozott fékezés nincs. Az előrenézés ([ue5/Source/ApexMotorsport/ApexAIController.cpp:168] `const float EloreNezesCm = 1500.0f + SebessegKmh * 30.0f;`) 300 km/h-nál 105 m, miközben 22 m/s-ra lassítani 15 m/s²-tel is kb. 215 m: az AI szükségképpen későn fékez.
- **Forgalom:** az előzésről egyetlen, 25 m-es előre néző sugár dönt ([ue5/Source/ApexMotorsport/ApexAIController.cpp:279] `const float TavolsagElottunkCm = MerjAutoElottunk(2500.0f, ElottunkAuto);`), amely csak azt mutatja, mi van most elöl; az oldalt az aktuális eltolás előjele adja ([ue5/Source/ApexMotorsport/ApexAIController.cpp:295] `const float ElozesiOldal = (AktualisOffsetCm >= 0.0f) ? 1.0f : -1.0f;`), nem a szabad hely; a kitérést két rövid ferde sugár vezérli; az oldaleltolás képkockaidővel simított ([ue5/Source/ApexMotorsport/ApexAIController.cpp:313] `AktualisOffsetCm = FMath::FInterpTo(AktualisOffsetCm, CelOffsetCm, DeltaSeconds, 1.5f);`).
- **Más autó, díszlet-rendszerek:** gyengített motor ([ue5/Source/ApexMotorsport/ApexAIController.cpp:45] `SajatAuto->AlkalmazAIHangolas(Ugyesseg);` — az U02 4.6 törli), modell nélküli ERS-, nitró- és DRS-kapcsolás ([ue5/Source/ApexMotorsport/ApexAIController.cpp:373] `SajatAuto->SetERSAktiv(Gaz > 0.8f && FMath::Abs(Kormany) < 0.15f);`), hiányzó spline esetén világkeresés a `Tick`-ben ([ue5/Source/ApexMotorsport/ApexAIController.cpp:131] `for (TActorIterator<AApexTrackSpline> It(GetWorld()); It; ++It)`).

**Ami jó és megtartandó:** az ívhossz-tábla bináris kereséssel ([ue5/Tracks/convert_tracks_to_ue5.py:164] `def _build_arc_table(self, samples_per_segment=400):`); a kulcs azonnali ívhosszra váltása ([ue5/Source/ApexMotorsport/ApexTrackSpline.cpp:86] `return Spline->GetDistanceAlongSplineAtSplineInputKey(InputKey);`) és a zárt hurok normalizálása ([ue5/Source/ApexMotorsport/ApexTrackSpline.cpp:97] `float Eredmeny = FMath::Fmod(TavolsagCm, Hossz);`); a „csak a soron következő kapu számít" elv ([ue5/Source/ApexMotorsport/ApexRaceGameMode.cpp:487] `if (Versenyzo->KovetkezoCheckpoint != Checkpoint)`); a rajtot a játékmód adja, nem a felület ([ue5/Source/ApexMotorsport/ApexRaceGameMode.cpp:273] `Versenyzo.Jarmu->SetVezetesTiltva(false);`); az állandó gáz–kormány tesztmód ([ue5/Source/ApexMotorsport/ApexAIController.cpp:155] `SajatAuto->SetGaz(TesztGaz);`); a tudatos mértékegység-váltás ([ue5/Source/ApexMotorsport/ApexAIController.cpp:85] `const float SebessegCmS = FMath::Abs(SajatAuto->GetSebessegKmh()) / 0.036f;`) és a dokumentált koordináta-rendszer.

## 3. Hatókör

**Benne van:** ADR-U04 (pályaadat forrása, a négy régi fájl sorsa); magfájlok; pályaadat-átváltó mértékegység- és tengelyellenőrzéssel; validátor hibás mintákkal; a három útvonal szétválasztása, boxág, visszahelyezési pontok, rajtrács, jelölők és táblák adatként; hálógenerátor és szkriptelt pályaépítő; `L_ApexOval` és `L_Dev_RaceLab`; `ApexCore` pálya-matematika (ívhossz-tábla, ablakos vetítés, ívhosszú célpont); ADR-U05 és a szakasz-metszéses kapu-érzékelés; versenybíró (állapotgép, rajtprocedúra, körérvényesítés, rangsor, eredmény, visszahelyezés, korai rajt); rajtrács és rajtlámpa-jelző; AI (sebességprofil, ívkövetés, hosszirányú szabályozó, három jelölt ív, visszatérés, nehézség); motor-illesztők, futamnapló, hibakereső réteg; `segment_id` a telemetriában; önfuttató próbák; Labor B; 12 autós, 3 körös futam; kézi próba.

**Nincs benne:** boxkiállás (megállás, szerviz, sebességkorlát kényszerítése, AI-stratégia — U05; a boxutca itt geometria és haladási ág); gumihő, kopás, üzemanyag, sérülés; DRS és hibrid rendszer (modell nélkül szabály sincs — a váz DRS-számítása és az AI DRS/ERS-kapcsolása törlődik); helyi sárga és kék zászló; időbüntetés **alkalmazása** (a mechanizmus kész, alapból kikapcsolva — 4.9); AI hibamodell, védekezés, taktikai párharc (a web W10 megfelelője, sprint utáni tétel); végleges HUD, lámpa-modell, hang (U05); versenyív-optimalizáló (a közös adat része; a magfájlban a versenyív a középvonal); 20 autós gépi futam kapuként (U06); pályastreaming (U06).

## 4. Műszaki specifikáció

### 4.1. A pályaadat forrása — ADR-U04

**Forrás:**

| Változat | Leírás | Mellette | Ellene |
|---|---|---|---|
| **A (javasolt)** | a web sávval közös `track.json` (W05 4.1) az egyetlen forrás; az UE oldal mindent ebből generál | egy igazság két sávra; ugyanaz a szabálylista fut mindkét validátorban; saját, jogtiszta nyomvonalak | a közös fájlok még nincsenek meg → magfájl kell |
| B | a négy `*_spline.json` továbbvitele, javítva | már létezik | valós pályák közelítése; 12–16 kontrollpont; modellezett magasság; hosszra kalibrált lépték; a web sáv a legacy kontrollpontokat nem viszi tovább (W16 4.10) → két igazság |
| C | pálya kézzel, a szerkesztőben rajzolva | gyors látvány | az ügynök nem látja; nem ismételhető; nincs közös adat |

**A négy meglévő spline-fájl és kísérőik sorsa** (`*_spline.json`, `track_presets.json`, `landmarks.json`, `track_validation.json`, a régi átváltó és ellenőrző):

| Változat | Leírás | Mellette | Ellene |
|---|---|---|---|
| **T1 (javasolt)** | törlés a munkafából; a git-történet megőrzi | az `ue5/Tracks/**` alatt nem marad valós pályanév és -vonal; nincs mit véletlenül becsomagolni | a régi kimenet nincs kéznél összevetésre |
| T2 (tartalék) | privát műszaki tesztadat: áthelyezve `ue5/Tools/track/tests/legacy_private/` alá, leírással; csomagolásból és cookból kizárva; a tiltott-szó ellenőrző erre az egy mappára kap kivételt | a régi formátum mintája megmarad | a kivétel maga kockázat; a fájlok az új átváltónak nem bemenetei (más séma), érdemi tesztet nem adnak |
| T3 | kiadható tartalomba kerülnek | — | elvetve: jogi kockázat és a 2. fejezet hibái |

Döntési feltétel: az A változat és a T1 a T-U03-01 PR-jában, a tulaj jóváhagyásával lép életbe; jóváhagyásig a T2 karanténja érvényes; a T3 semmilyen esetben. A régi átváltó egyetlen értéke, az ívhossz-tábla, az új eszközbe átemelve él tovább.

- **Pontos fájllista:** a döntés csak a fent felsorolt pályafájlokra és a `PALYAEPITES.md`-re szól (ezt az `ue5/Docs/TRACK_PIPELINE.md` váltja). A mellettük fekvő `chaos_vehicles_preset.json` **járműadat, nem pályaadat** — az U02 forrásjegyzete, az U03 nem mozgatja és nem törli. A valós pályákról elnevezett `ue5/Docs/Tracks/*.md` leírások „elavult, nem előírás" fejlécet kapnak; sorsukról a tartalomsprint (U05) dönt.
- **Hivatkozások:** a tervfájlok forráshivatkozásai a `901104b` commitra szólnak, a törlés nem érvényteleníti őket.
- **Eltérés a sprinttérkép szövegétől:** a térkép a meglévő spline-fájlok és az átváltó auditját *és javítását* írja elő. Az audit a 2. fejezet; a javítás helyett az ADR-U04 új átváltót ír elő, mert a hiba gyökere a bemenet (valós vonalak, 12–16 pont), és a régi átváltó szabályai (hosszra kalibrált lépték, 500 m-es kapuk, 4 m-es rajthely-köz) a közös sémával összeegyeztethetetlenek. Az eltérést az ADR rögzíti, és a tulaj a T1-gyel együtt hagyja jóvá.

**Útvonalak és feloldás:**

- Közös forrás (csak olvasva): `game/data/tracks/<azonosító>/track.json`.
- Magfájl, amíg a közös fájl nincs meg: `ue5/Data/Tracks/seed/<azonosító>/track.json`, ugyanabban a sémában — az `apex-oval`-ra a W05 4.9 paramétereiből generálva (`ue5/Tools/track/make_seed_track.py`). A közös fájl megjelenésekor a mag törlendő.
- UE-saját fejlesztői pálya: `ue5/Data/Tracks/dev/dev-racelab/track.json` — tartósan az UE sávban él, ugyanazzal a sémával és validátorral.
- Feloldási sorrend: közös → `seed/` → `dev/`. Ugyanarra az azonosítóra két forrás **hiba**, nem néma elsőbbség.

### 4.2. Átváltó: mértékegység, tengely, kimenet

`ue5/Tools/track/track_to_ue.py <azonosító>` → `ue5/Data/Tracks/<azonosító>.ue.json`. A kimenet determinisztikus (rendezett kulcsok, rögzített számformátum: helyzet 0,01 cm, irányvektor 1e-6), verziókezelt, a fejlécében a forrás sha256-ával.

1. **Séma-ellenőrzés** a W05 4.1 blokkjaira; hiányzó kötelező blokk vagy ismeretlen sémaverzió megállítja.
2. **Sütés** a W05 4.2 szerint: zárt, centripetális Catmull–Rom; adaptív ívhossz-tábla bináris kereséssel és lineáris interpolációval; csavarodás-minimalizált keretek záródási korrekcióval; mintasor **1,0 m** ívhossz-lépéssel. Az átváltó mindig maga süt (a web sütött mintasora build-termék, nem forrás); ha a web terméke a CI-ben elérhető, kereszt-ellenőrzés fut: helyzeteltérés < 1 cm mintánként, körhossz-eltérés < 0,1%. Eltérésnél egyik sáv sem „javít" csendben — közös hibajegy készül.
3. **Tengely- és mértékegység-váltás:**

| Közös séma (W04 4.2: jobbkezes, Y fel, 1 egység = 1 m; a jármű előre −Z, jobbra +X) | UE (balkezes, Z fel, cm; előre +X, jobbra +Y) |
|---|---|
| `x` | `Y = 100 · x` |
| `y` (magasság) | `Z = 100 · y` |
| `z` | `X = −100 · z` |

A leképezés determinánsa −1 (kézfelcserélés), ezért **szöget másolni tilos**: az irányszög és a dőlés nem előjelcserével, hanem a három keretvektor (előre, jobbra, fel) egyenkénti átvitelével és újraszámolásával áll elő (`YawDeg = atan2(Forward.Y, Forward.X)`); a görbület előjele UE-oldalon „jobbra pozitív".

4. **Ellenőrzések** — hibára az átváltó megáll, kimenet nem készül:

| Jel | Ellenőrzés | Feltétel |
|---|---|---|
| C-1 | nagyságrend | körhossz 500 m és 10 000 m között (a közös pályák 2–6 km-esek; egy méter–centiméter tévesztés ezen biztosan kívül esik) |
| C-2 | kézfelcserélés | minden mintán `dot(cross(Forward, Right), Up) ≥ 0,999` |
| C-3 | kanyarirány | a görbület előjeles körösszege a forrás irány-mezőjével egyezik: az `apex-oval`-on ±360°, a `dev-racelab`-on 0° |
| C-4 | dőlés | döntött kanyarban a belső él az alacsonyabb: az `apex-oval` 9°-os kanyarjában 14 m szélességnél 14 · sin 9° = 2,19 m (± 1 cm) |
| C-5 | rajt | minden rajthely a célvonal mögött van: `dot(GridPos − FinishPos, FinishForward) < 0` |
| C-6 | kapuirány | a kapu `Forward` vektora és a pálya érintője: skalárszorzat ≥ 0,99 |
| C-7 | oda-vissza | a `.ue.json` visszaváltva a forrás tengelyeire és méterre a sütött mintasortól < 1 cm-re van (a W05-G3 küszöbe) |
| C-8 | ívhossz | analitikus görbén (kör, klotoid) a hiba < 0,1% (W05 4.2) |
| C-9 | ismételhetőség | kétszeri futtatás bitre azonos; a `SourceSha256` a forrásból újraszámolva egyezik |

### 4.3. A három útvonal és a kiegészítő adatok

A `.ue.json` blokkjai — a kézikönyv 7.1 pontja szerint három **külön** útvonal, egymásból nem „kiolvasva":

| Blokk | Tartalom (mértékegység a névben) |
|---|---|
| `Source` | forrás útja, `SourceSha256`, sémaverzió, átváltó-verzió, `TrackVersion` (a `Source` blokk **nélküli** kimenet sha256-ának első 12 jegye — a mező a saját értékét nem hash-elheti) |
| `Frame` | `Unit` (cm), tengelyleírás, a 4.2 leképezése, `LapLengthCm` |
| `Road` — **fizikai út** | mintasor 100 cm-enként: `SCm`, `PosCm`, `Forward`, `Right`, `Up`, `CurvaturePerM` (jobbra pozitív), `WidthLeftCm`, `WidthRightCm`, `BankDeg`, `GradePct`, `LevelId`; felületzónák (`SStartCm`, `SEndCm`, `LatMinCm`, `LatMaxCm`, `SurfaceId`); rázókövek; fal-polilinek nyílásokkal; kereszteződések a két `s` tartománnyal és a szintkülönbséggel |
| `Progress` — **versenyhaladás** | kapuk: `GateId`, `OrderIndex`, `SCm`, `LeftCm`, `RightCm` (végpontok: a teljes pályaszélesség, mindkét oldalon a rázókő szélességével és 1,0 m-rel megtoldva), `Forward`, `BranchId`, `bSectorEnd`; szektorok; ágak: fő ág és boxág (`SEntryCm`, `SExitCm`, saját mintasor, bejárati és kihajtóvonal); visszahelyezési pontok kapunként |
| `RacingLine` — **versenyív** | mintánként `LateralCm`; generátor-azonosító. A sebességprofil **nem** itt él: az `ApexCore` számolja autóosztályra és felületre (4.11) |
| `Grid` | rajthelyek: `SlotIndex`, `SCm`, `LateralCm`, `HeadingOffsetDeg`, a kiszámolt `PosCm` és `YawDeg`; `DropHeightCm` |
| `Markers` | mérőkamera-állások (`MK-R1…R4`), pályakamerák, távolság- és féktáblák, a szkriptelt vezető tesztútvonalai |

**Miért szélesebb a kapu az útnál:** a pályahatár-szabály szerint a két kerékkel az úton vagy a rázókövön haladó autó szabályos, a vonatkoztatási pontja viszont ilyenkor már az útszélen kívül lehet; pontosan útszélességű kapunál a szabályos kör kihagyott kapunak számítana.

Féktábla 150, 100 és 50 m-rel minden olyan kanyarbelépő előtt áll, amelynek sugara legfeljebb 200 m, és legalább 150 m egyenes előzi meg — tisztán geometriai szabály (építési paraméter), mert a sebességprofil az autó burkától függ, a pályaadat pedig nem változhat egy új járműméréstől. Távolságtábla 500 m-enként. Minden jelölő a foglalt zónán kívül, alaprajzzal kerül az adatba — tereptárgy az úttestre nem kerülhet.

### 4.4. Validátor

`ue5/Tools/track/validate_track.py` — a forráson és a kimeneten is fut, a CI minden pályára. A W05 szabályai szó szerint, az UE-kiegészítések jelölve:

| Jel | Szabály | Forrás |
|---|---|---|
| V-01 | zárt hurok: a kör végén a helyzet < 1 cm-re, a keret 0,5°-on belül egyezik a kezdővel | W05 4.2 |
| V-02 | minimális sugár ≥ 12 m | W05 4.3 |
| V-03 | nincs be nem jelentett önmetszés; bejelentett kereszteződésnél legalább 5 m szintkülönbség — **szintenként kezelve**: az alsó és a felső ág külön `LevelId`-t kap | W05 4.2, 4.3 |
| V-04 | teljes szélesség 8–20 m | W05 4.3 |
| V-05 | legnagyobb emelkedő ≤ 12% | W05 4.3 |
| V-06 | a görbület ugrása a küszöb alatt — a küszöb a W05 validátorából veendő; amíg ott nincs rögzítve, a szabály jelent, de nem buktat | W05 4.3 |
| V-07 | egységes körüljárási irány — a kontrollpontok sorrendje, a `meta` irány-mezője, a kapuk és a rajthelyek iránya egyezik (nyolcas pályán az előjeles körösszeg 0, ezért az előjel önmagában nem elég) | W05 4.3 |
| V-08 | a szomszédos párhuzamos szakaszok távolsága nagyobb a szélességek összegénél plusz 4 m (a bejelentett kereszteződés kivétel) | W05 4.3 |
| V-09 | a kapuk a középvonalra merőleges szakaszok a teljes pályaszélességben, iránnyal; sorrendjük a haladás szerint szigorúan növekvő; UE: a 4.3 szerinti túlnyúlás megvan, és a fő ág kapuja nem ér át a boxágra vagy szomszédos szakaszra | W05 4.7 |
| V-10 | két szomszédos kapu távolsága 100–400 m | W05 4.7 |
| V-11 | a szektorhatárok kapura esnek | W05 4.7 |
| V-12 | a rajthelyek a pályán belül, egymástól legalább 8 m-re hosszában és a célvonal mögött vannak; számuk legalább 24 (UE-saját, `dev-` azonosítójú pályán legalább 12) | W05 4.7, 4.1 |
| V-13 | a boxutca be- és kijárata a határok bejelentett nyílásaira esik | W05 4.7 |
| V-14 (UE) | minden kapunak, amelynek `s` értéke a boxutca be- és kijárata közé esik, van boxági szakasza — különben a boxon áthajtó autó köre nem zárható | a 4.7 ágkezeléséből |
| V-15 (UE) | minden felületzóna `SurfaceId`-je az U02 azonosítói közül való (`dry_asphalt`, `wet_asphalt`, `kerb`, `grass`) | U02 4.10 |
| V-16 (UE) | minden kapuhoz tartozik visszahelyezési pont: a pályán belül, a versenyíven, pályairányban | a 4.9 visszahelyezési szabályából |

**Hibás minták:** minden V-szabályhoz és a C-1…C-6, C-9 ellenőrzéshez legalább egy, az `apex-oval` vagy a `dev-racelab` forrásából mutációval képzett minta (`ue5/Tools/track/tests/fixtures/`): nyitott hurok, 10 m-es sugár, be nem jelentett önmetszés, 3 m-es szintkülönbség, 6 m-es szélesség, 15%-os emelkedő, felcserélt kapusorrend, 450 m-es kapuköz, kapun kívüli szektorhatár, 4 m-es rajthely-köz, célvonal elé tett rajthely, nyílás nélküli boxkijárat, boxági szakasz nélküli kapu, ismeretlen felület, kapu visszahelyezési pont nélkül, görbület-ugrás, a kapukkal ellentétes pontsorrend, 20 m-re fekvő párhuzamos szakaszok, útszélességnél keskenyebb kapu, centiméterben megadott forrás, felcserélt tengelyek, tükrözött kanyarirány, kifelé dőlő kanyar, megfordított kapuvektor, kézzel átírt kimenet (hash-eltérés). A V-06 mintája a küszöb rögzítéséig jelentést vár el, nem bukást. A kapu feltétele: megfogott minták száma = minták száma. A validátor nem javít: hibás pályát nem tol és nem simít.

### 4.5. A két pálya

| | `apex-oval` (kontroll) | `dev-racelab` (Labor B) |
|---|---|---|
| Szint | `/Game/Apex/Tracks/ApexOval/L_ApexOval` | `/Game/Apex/Maps/L_Dev_RaceLab` |
| Forrás | közös (addig mag), a W05 4.9 szerint | UE-saját (`dev/`) |
| Nyomvonal | két 800 m-es egyenes, két 180 m sugarú, 9°-ban döntött kanyar, 14 m szélesség; névleges hossz 2 · 800 + 2π · 180 = 2731,0 m | 25 elemű, 12 m széles nyolcas; névleges hossz 2156,9 m (12.5) |
| Mire szolgál | alapvonal: rajt, időmérés, mezőny, a futamlap első kontrollja | hajtű, kereszteződés, egymás melletti útvonalak, boxkijárat, nedves hajtű, levágható terület |
| Célvonal, boxutca | `s = 0` az egyik egyenes közepén (így a 24 rajthely és a kapuk 400 m egyenesen elférnek); boxutca nincs, a `pitLane` blokk üres, a V-13 és a V-14 itt nem értelmezett | `s = 0` a főegyenesen; boxutca a jobb oldalon |
| Kapuk, szektorok | 14 kapu kb. 195 m-enként; 3 szektor kapuhatáron | 13 kapu (110–220 m); 3 szektor a 0., 4. és 8. kapunál |
| Rajthelyek | 24, 8 m-enként, a célvonal mögött | 24, 8 m-enként, a 210 m-es célegyenes-szakaszon |

A `dev-racelab` elemei és az, amit próbára tesznek:

| Elem | Méret | Próba |
|---|---|---|
| főegyenes és 40 m sugarú derékszög | 510 m; a kanyarbelépő `s = 300 m` | AI-féktáv: a profil fékpontja és a tényleges belépő sebesség |
| száraz és nedves hajtű | 15 m sugár, 180°; a szárak 30 m-re egymástól | ívhosszú célpont a régi egyenes előretekintéssel szemben; a nedves hajtű `wet_asphalt` zónában (`s = 1400…1640 m`) kisebb célsebességgel |
| nyolcas kereszteződés | 7,0 m szintkülönbség; alul `s = 40,0 m`, felül `s = 1148,5 m` | ablakos vetítés és szintszűrés; a rangsor nem keveredik |
| felüljáró-rámpák | 150 m, koszinuszos átmenet: legnagyobb emelkedő (π/2) · 7,0 / 150 = 7,3%; a domború ív görbülete (π²/2) · 7,0 / 150² = 0,00154 1/m, ami 50 m/s-nál 0,39 g tehermentesítés — az autó nem emelkedik el | a szabály a 12%-os határon belül marad |
| boxutca | a főegyenes jobb oldalán 14 m-re; bejárat `s = 1986,9 m`, kijárat `s = 140,0 m`; a felüljáró fölötte is átmegy | haladási ág, célvonal a boxban, „fő ív és boxkijárat" |
| levágható belső terület | mindkét hajtűnél fű, fal nélkül: 190 m pálya helyett 70 m egyenesen | a „levágás" negatív teszt (a 4., illetve a 9. kapu kimarad) |

A magfájl kontrollpontjait a generátor a névleges rajzból mintavételezi; a kapuk és zónák `s` értékei a sütött mintasorra vonatkoznak, a generátor a névleges és a sütött hossz arányával igazítja őket, a tényleges hosszt az átváltó naplózza. A magfájlban a versenyív a középvonal (`centerline-v0`) — a Labor B ezt tudatosan vállalja: előbb egy íven legyen szabályos mezőny (a kézikönyv 6.2 pontja).

### 4.6. Szkriptelt pályaépítő

Két lépés, mert az ügynök csak az elsőt látja:

1. **Hálógenerátor** (`ue5/Tools/track/track_mesh.py`, Linuxon tesztelt): a `.ue.json`-ból szöveges csereformátumú hálókat ír (ahogy az U02 tesztautó-generátora) — úttest (hosszában 1–2 m, keresztben 6–8 szegmens), rázókő kihúzott profillal, fű- és kifutószalag, a fal-polilinek mentén kihúzott 1,0 m magas fal, a felüljáró pályája saját falakkal, rajtvonal és rajthely-jelek, táblák; legfeljebb 250 m-es darabokban, felületzónánként külön anyaghellyel. CI-tesztek: a generált úttest és az adat felszíne minden mintaponton 1 cm-en belül egyezik; **minden ütköző-geometriához látható háló tartozik** (láthatatlan fal nincs); háromszög nem lóg az úttestre a foglalt zónán kívülről.
2. **Szerkesztő-szkript** (`ue5/Tools/track/build_track.py`, az U01 4.8 keretében, a tulaj gépén): importál; az úttest, a rázókő és a fal ütközését a megjelenített hálóból képezi (a beállítás pontos neve a célverzió dokumentációjából veendő); az anyaghelyekre az U02 fizikai anyagait teszi a `SurfaceId` szerint; létrehozza a pályaadat-assetet (`DA_Track_<Id>`), a rajtlámpa-jelzőt, a mérőkamera-állásokat, az olcsó égboltot és fényt (az U02 4.10 elve: a mérést látvány nem zavarhatja); a szintbe beírja a `TrackVersion` bélyeget.

Szabályok: a generált assetek a pálya mappájának `Generated` almappájában élnek, a szkript csak ezt törölheti és építheti újra; második futtatás 0 módosított assetet naplóz; a generált assetek az `ASSET_REGISTER.csv`-be kerülnek („generált: `build_track.py`, `TrackVersion`"). **A kapu nem szereplő a szinten, hanem adat** — pályastreaming (U06) így nem tüntetheti el (a kézikönyv 7.3 pontja).

### 4.7. `ApexCore` pálya-matematika

- **Mértékegység:** az `ApexCore` SI-ben számol (m, s, rad); a centiméter–méter váltás egyetlen helyen, az illesztő határán történik. Minden pályamenti mennyiség ívhossz méterben, `…SM` végű névvel; **spline-kulcs vagy paraméter a nyilvános felületen nem szerepel**.
- **Ívhossz-tábla:** 1,0 m-es minták; keresés bináris kereséssel és lineáris interpolációval; `PositiveMod(s, L)`; `DistanceAhead(sA, sB)` körbefordulással.
- **Ablakos vetítés** — `ProjectWindowed(pos, hint)` eredménye: `BranchId`, `SM`, `LateralM` (jobbra pozitív), `HeightDiffM`:
  1. keresés csak az előző `SM` ±30 m-es ablakában (a W05 4.4 értéke), az aktuális ágon;
  2. szintszűrés: csak az a szakasz jelölt, amelynek magassága az autóétól legfeljebb 2,5 m-re van (a legalább 5 m-es szintkülönbség fele) — a felső szinten haladó autó nem „esik át" az alsó szakasz adataira;
  3. folytonosság: az `SM` elfogadott változása legfeljebb `2 · Σ(|v| · dt) + 1,0 m`, ahol az összeg az **utolsó elfogadott vetítés óta** megtett út; nagyobb ugrás `ProjectionJump` hibaesemény, a `hint` nem frissül. (A 2-es szorzó oka: a belső íven az ívhossz gyorsabban nő a megtett útnál — 15 m sugárnál, 6 m-rel beljebb 15/9 = 1,67-szer. Az összegzésé: lépésenkénti korláttal egyetlen elutasítás után a vetítés végleg beragadna, mert az autó közben továbbhalad.) Az 1,5 s-nál hosszabb elutasítás-sorozat `ProjectionLost`: az AI a visszatérési ágra vált (4.11), a haladás az utolsó érvényes kapunál áll;
  4. **ágváltás kizárólag a boxbejárati és a kihajtóvonal szakasz-metszésével** (4.8) — közelség alapján soha;
  5. ablak nélküli keresés csak újra-inicializáláskor: munkamenet indulásakor (a rajthely `s` értéke adott), visszahelyezéskor (a pont `s` értéke adott) és hibakereső áthelyezéskor (itt valódi teljes keresés, szintszűréssel);
  6. **horgonyzás:** minden elfogadott kapu-áthaladáskor a `hint` a kapu `s` értékére áll. A kapu-érzékelés (4.8) a vetítéstől független geometria, ezért egy ±30 m-nél nagyobb kitérő vagy levágás után is helyreállítja a haladást; ágat a horgonyzás sem vált.
- **Boxág haladása:** `MainSM = PositiveMod(SEntryM + u · DistanceAhead(SEntryM, SExitM) / PitLengthM, L)`, ahol `u` a boxág saját ívhossza (a moduló kötelező: a boxutca átnyúlik a célvonalon). A leképezés a boxági kapuszakaszoknál horgonyzott, szakaszonként lineáris — így a kapu két oldalán sincs ugrás, és a rangsor a boxban sem ugrik.
- **Ívhosszú célpont:**

```
look_m   = clamp(speed_mps * preview_s, min_m, max_m)
target_s = positive_mod(s + look_m, lap_length_m)
```

Ellenőrző példa (a kézikönyv 1. kvízkérdése): 4927 m-es körön `s = 4920 m`, 25 m előretekintés → a cél **18 m**-nél van. Ha a 4920 spline-kulcs volna, a számítás hibás lenne — ezért kulcs nem léphet be az `ApexCore`-ba.

### 4.8. Időmérés és kapu-érzékelés — ADR-U05

| Változat | Leírás | Mellette | Ellene |
|---|---|---|---|
| **A (javasolt)** | szakasz-metszés az autó vonatkoztatási pontjának két egymást követő **fizikai lépésbeli** helyzete és a kapu szakasza között, lépésen belüli időinterpolációval | a felbontás a lépésköznél finomabb; képkockasebesség-független; az `ApexCore`-ban tesztelt; nincs kihagyott vagy duplázott esemény | fizikai lépésenkénti mintavétel kell (az U02 `sampling: physics` útja) |
| B (tartalék) | ugyanez a játékszál egymást követő képkockáinak helyzetei között | nem kell fizikai szálú mintavétel | a hiba a képkockaidőtől függ: `a · dt² / (8 · v)`, 30 FPS-nél, 15 m/s² és 10 m/s mellett 0,21 ms — a küszöbön belül, de akadásnál romlik |
| C (elvetve) | átfedés-esemény érzékelő dobozzal (a váz megoldása) | a motor adja | képkocka-felbontás; az esemény nem a vonalon keletkezik; akadásnál kihagyás lehetséges (2. fejezet); több ütköző test több nyers eseményt adhat, amit csak a láncszabály szűr ki |

Döntési feltétel: az U03-G4. Ha az U02 telemetria-fejléce `sampling: physics`, az A változat él; ha `sampling: game`, a B, a mért eltérés dokumentálásával. Ha egyik sem teljesíti az 1 ms-ot, a sprint HOLD. Az AI és a bíró lépésfüggvénye ugyanebből az ütemezésből fut — ez is az ADR része.

```
d0 = dot(P0 − A, F)      d1 = dot(P1 − A, F)        # A, B: a kapu bal és jobb végpontja; F: haladási irányú egységvektor
előre:  d0 < 0 és d1 ≥ 0        hátra:  d0 ≥ 0 és d1 < 0
f  = d0 / (d0 − d1)                                  # a lépésen belüli hányad
C  = P0 + f · (P1 − P0)        érvényes, ha 0 ≤ dot(C − A, B − A) / |B − A|² ≤ 1  és  |C.z − kapu.z| ≤ 2,5 m
t  = t0 + f · dt
```

- A félig nyitott feltétel (`d0 < 0 ≤ d1`) miatt a vonalon **álló** autó nem ad eseményt, és egy lépésben egy kapu egy pontra legfeljebb egy eseményt adhat. A vonalon oda-vissza **remegő** autó váltakozó előre–hátra eseményeket ad — ezeket nem a geometria, hanem a bíró várt-kapu szabálya szűri (`NotExpected`).
- Egy lépésben több kapu: `f` szerint rendezve, sorban feldolgozva.
- **A köridő felbontása** így nem a lépésköz (8,33 ms), hanem az interpoláció hibája: az A változatban 40 m/s² és 10 m/s mellett is csak 0,035 ms.
- A vonatkoztatási pont a jármű gyökérpontja, minden autóra ugyanazzal a szabállyal.
- **A kapu-esemény mezői:** `SessionId`, `TrackVersion`, `GateId`, `OrderIndex`, `Direction`, `CarId`, `BranchId`, `StepIndex`, `Fraction`, `SimTimeS`, `bAccepted`, `RejectReason` (`NotExpected`, `WrongDirection`, `Duplicate`, `SessionMismatch`, `TrackVersionMismatch`, `NotRacing`).

### 4.9. Versenybíró

A versenybíró (`ApexCore`) a rajt, a körök, a sorrend és az eredmény **egyetlen** forrása; a HUD, a hang, a lámpa és az AI csak olvassa (a kézikönyv 2. és 6.3 pontja).

| Állapot (W09 megfelelője) | Mi történik | Kilépés |
|---|---|---|
| `Loading` (—) | pályaadat betöltése; a `TrackVersion` egyezik a szint bélyegével; új `SessionId`; ismeretlen pálya- vagy autóazonosító **kontrollált hiba** — néma csere az oválra tilos | az adatok érvényesek |
| `Grid` (`Grid`) | autók a rajthelyeken, zárt hajtással (4.10) | minden autó nyugalomban **és** megjelent az első képkocka |
| `Countdown` (`Lights`) | 1,0 s nyugalmi idő; öt piros lámpa 1,0 másodpercenként (a 120., 240., 360., 480. és 600. lépésben); az ötödiktől tartás 0,8–2,2 s (96–264 lépés), seedelt véletlennel (`-ApexSeed=`). A „beállított idő" tehát 5,0 s + a tartás | lámpák ki → `LightsOut` |
| `Racing` (`Green`) | a `LightsOut` pillanatában a bíró minden autóra hívja a `SetDriveLocked(false)`-t — ez az **egyetlen** rajtengedély. A `LightsOut` lépésindexe a seedből előre ismert, ezért az illesztő a feloldást pontosan ebben a fizikai lépésben érvényesíti, nem a játékszál következő képkockájában (a B változatban a következő képkockában, a ± 50 ms-os kapun belül); időmérés, érvényesítés, rangsor | a vezető teljesíti az utolsó kört |
| `Finishing` (`Checkered`) | a többi autó a következő érvényes célvonal-áthaladásakor végez; időkorlát a vezető célba érése után: a legjobb köridő 1,5-szerese, utána besorolás a rangsor szerint | mindenki végzett vagy lejárt az idő |
| `Results` (`Finished`) | az eredmény **befagy**; `results.json` | újraindítás |

- **Időalap:** szimulációs idő = lépésszám × 1/120 s. Szünetben a lépés áll, így sem a visszaszámlálás, sem a köridő nem telik; falióra a szabályokban nem szerepel.
- **Első megjelenített képkocka:** a motor megfelelő jelzéséből (a pontos név a célverzió dokumentációjából veendő); tartalék a szint betöltése utáni harmadik megjelenített képkocka a képkockaszámláló szerint. A jelzés naplósora: `APEX_GATE: first_frame_presented`.
- **Újraindítás:** új `SessionId`; a függő időzítők, a sorban álló minták és események eldobva; régi munkamenet vagy más `TrackVersion` eseménye elutasítva.
- **Érvényes áthaladás:** az állapot `Racing` vagy `Finishing`; a kapu a várt kapu; az irány előre; ebben a körben még nem volt elfogadva. A célvonal a 0. kapu; a rajt utáni első érvényes áthaladása indítja az 1. kört (a rajthely és a célvonal közé eső kapu addig figyelmen kívül marad); kör akkor zárul, ha előtte minden kapu sorrendben megvolt.
- **Kihagyott kapu:** a mutató a kihagyott kapun marad, a haladás az utolsó érvényes kapunál befagy, `MissedGate` jelzés; a kör csak a hiányzó kapu pótlásával vagy visszahelyezéssel folytatható. **Rossz irány:** nem számít; `WrongDirection` jelzés 2 s után. **Állás a vonalon, oda-vissza mozgás:** az első érvényes áthaladás számít, a többi nem.
- **Érvénytelen kör — két külön fogalom:** (a) *nem teljesített kör*: a célvonal-áthaladás nem zár kört (hiányzó kapu, rossz irány), a körszám nem nő; (b) *teljesített, de érvénytelen kör* (`bValid = false`): a futamtávba beszámít, a legjobb körbe nem — oka visszahelyezés a körben, vagy előnyszerző pályaelhagyás (mind a négy kerék az úttesten és a rázókövön kívül 0,5 s-nál tovább, miközben a szakaszidő jobb a saját legjobbnál).
- **Rangsor:** rendezés (befejezett körök, utolsó érvényes kapu indexe, a kapu utáni megtett út) szerint; a megtett út az ablakos vetítés ívhosszából jön, 0 és a következő kapu távolsága közé korlátozva; egyenlőségnél a korábbi áthaladási idő dönt. Az első érvényes célvonal-áthaladásig a haladás negatív (mínusz a célvonalig hátralévő ívhossz) — a rácson így a rajthelyek sorrendje a rangsor. **Világbeli távolság nem szerepel benne.** A különbség idő: ugyanazon a kapun mért áthaladási idők különbsége; körhátránynál körszám.
- **Visszahelyezés:** kérésre (a játékosnál `IA_Reset`, az AI-nál végső eset), csak `Racing` és `Finishing` állapotban; az utolsó érvényes kapu visszahelyezési pontjára (az első érvényes áthaladás előtt a saját rajthelyére), pályairányban, álló helyzetből; **a bíró hajtja végre**, nem a jármű; 2 s-ig nem ütközik más autóval, utána szilárd — de csak ha a befoglaló doboza egyetlen autóval sem fed át (addig ütközésmentes marad, különben a szilárdulás pillanata lökné szét az autókat); a vetítés újra-inicializálva; a kör `bValid = false`, a **következő** teljes kör ismét érvényes lehet.
- **Korai rajt:** a rajtzár miatt hajtónyomaték nem jut a kerékre (a motor pörgethető; a korai gáz naplózott tény); ha egy autó a `LightsOut` előtt 0,3 m-nél többet mozdul a rajthelyéről, `JumpStart` szabálysértés keletkezik.
- **Szabálysértések** (`JumpStart`, `OffTrack`, `MissedGate`, `WrongDirection`, `Reset`): naplózott tények, az eredményben megjelennek. **Időbüntetés alapból nincs** — az U05 terve szerint az UE sávban a szabálysértés megjelenített tény. A W09 értékei (+5 s korai rajtra; a harmadik pályaelhagyás után +5 s) a `ue5/Data/Race/rules.json` kikapcsolt mezői; a mechanizmus egységteszttel kész, bekapcsolása adatváltoztatás és tulaji döntés.
- **Események:** `LightOn`, `LightsOut`, `JumpStart`, `GateCrossed`, `SectorCompleted`, `LapCompleted` (érvényességgel), `PositionChanged`, `InfractionLogged`, `CarFinished`, `RaceFinished`.
- **Pillanatkép a HUD-nak** (`RaceSnapshot`, az U05 fogyasztja): állapot, lámpák, autónként helyezés, kör, szektor, utolsó és legjobb köridő, különbség a vezetőhöz és az előtte haladóhoz, érvényesség, szabálysértések. A HUD saját időt nem számol.

### 4.10. Rajtrács és rajtlámpa

- **Adatból:** a rajthely `SCm`, `LateralCm`, `HeadingOffsetDeg` értékéből a pálya kerete adja a világhelyzetet. A sorrend a munkamenet beállítása; a játékos helye `-ApexGridSlot=<n>`.
- **A lehelyezés ellenőrzési sorrendje** (a kézikönyv 6.2 pontja):

| # | Ellenőrzés | Feltétel, hibajel |
|---|---|---|
| 1 | ütköző | a rajthely fölötti befoglaló doboz szabad; átfedésnél `GridBlocked` — „odébb tolás" nincs |
| 2 | szabad pályairány | az autó iránya a pálya érintőjétől ≤ 1,0°-kal tér el |
| 3 | ejtési magasság | legfeljebb 5 cm a nyugalmi magasság fölött (`DropHeightCm`; a váz visszahelyezéskor 100 cm-rel emel) |
| 4 | fizika élesítve | a test szimulál; a nyugalomban elalvó testet a feloldás ébreszti (különben az autó a rajtnál állva maradhat) |
| 5 | bemenetzár | `SetDriveLocked(true)` az első fizikai lépés előtt; a telemetriában `limit_reason = start_lock`; gázadás mellett a motor pörög, de a sebesség ≤ 0,02 m/s marad (az U02 4.8 rajtzára a hajtónyomatékot zárja, nem a gázparancsot nullázza) |

- **Nyugalom:** sebesség ≤ 0,02 m/s és négy kerék a talajon (az U02 M-REST feltétele) 0,5 s-on át. Ha 5,0 s alatt nem teljesül: `GridNotSettled` kontrollált hiba, a futam nem indul.
- **Rajtlámpa:** szkriptből létrehozott, öt lámpás jelző a rajtvonal fölött és a hibakereső réteg felirata; a bíró eseményeire reagál. **Megjelenítés, nem engedély:** hiányzó vagy hibás lámpa-asset a rajtot nem akaszthatja meg (a kézikönyv 10.2 pontja).
- Versenymunkamenet nélkül (például az U02 `L_Dev_Proving` pályáján) a rajtzár nyitva marad — az U02 próbái bíró nélkül is futnak.

### 4.11. AI

Az AI **parancsot** ad a jelút 2. rétegében; nem játszik vissza billentyűt, nem mozgat testet, nem kap tapadás-, teljesítmény- vagy tömegtöbbletet, és ugyanabból a `DA_Vehicle_*` adat-assetből álló autót vezeti. A logika az `ApexCore`-ban él; a vezérlő vékony illesztő. Kormányzás és hosszirány minden rögzített lépésben, tervezés minden negyedik lépésben; **képkockaidő a képletekben nem szerepel**.

**Első teszt** (a kézikönyv 1. fejezete): `Apex.AI.Mode const` — állandó gáz 0,5 és kormány 0,3 a 2. rétegben, bíró nélkül, az `L_Dev_Proving` pályán. Ez bizonyítja, hogy az AI ugyanazt a járművet hajtja ugyanazon az úton (R-EQ).

**Sebességprofil — előre számítva, sugárból és tapadásból:**

```
v_kanyar(s) = sqrt( a_lat(v, felület) · k_burok / |κ(s)| )                 # k_burok = 0,95–0,97; κ a versenyív görbülete
hátra:   v(i)   = min( v(i),   sqrt( v(i+1)² + 2 · a_fék(i)   · Δs ) )     # a fékezés visszafelé korlátoz
előre:   v(i+1) = min( v(i+1), sqrt( v(i)²   + 2 · a_gyors(i) · Δs ) )
a_fék, a_gyors = a burok hosszirányú határa · sqrt( 1 − (v² · |κ| / a_lat)² )   # súrlódási kör
```

- Zárt körön a két menet addig ismétlődik, amíg a legnagyobb változás 0,01 m/s alá nem csökken; döntött kanyarban az oldalirányú határhoz `g · sin(dőlés)` adódik; `wet_asphalt` zónában a burok nedves sora érvényes.
- Kimenet: `v(s)`, a jósolt kör- és szektoridők, a fékzónák (kezdet, vég, belépő sebesség).
- Ellenőrző példa (a kézikönyv 6.1 pontja): 55 m-re lévő, 18 m/s-ot kívánó kanyar, 5 m/s² fékezés → a megengedett sebesség `sqrt(18² + 2 · 5 · 55)` = **29,6 m/s**; aki 37 m/s-mal érkezik, elkésett.
- **Burok:** `ue5/Data/Vehicles/<azonosító>.envelope.json` — az U02 mért összesítőiből (`ue5/Tools/vehicle/envelope_from_summaries.py`): oldalgyorsulás az M-SKID-ből, lassulás az M-BRK-ből, gyorsulás az M-ACC-ből, végsebesség az M-TOP-ból, felületenként, a mérés hivatkozásával. Az oldalgyorsulás sebességfüggése az 50 m-es és a 150 m-es körpálya két pontjából illesztett `a_lat(v) = μ · (g + c · v²)`. Nedves körpálya az U02-ben nincs: a nedves oldalgyorsulás az M-BRK-100 nedves/száraz lassulásarányával becsült (`estimated` jelöléssel), és a B-SPEED nedves hajtűje ellenőrzi. Amíg a tulaj mérése nincs meg, a burok a W06 4.9 célsávjainak közepéből számolt mag (`source: seed`) — ilyennel gépi kapu nem adhat PASS-t.

**Ívkövetés:**

```
s, lat        = ProjectWindowed(pos, hint)                               # lat: jobbra pozitív
e_lat         = (versenyív oldaltávolsága(s) + jelölt oldaleltolás) − lat    # pozitív, ha az ív az autótól jobbra van
look_m        = clamp(speed_mps * preview_s, min_m, max_m)
target_s      = positive_mod(s + look_m, lap_length_m)
local_target  = (versenyív(target_s) + jelölt oldaleltolás) a jármű keretében (forward, right)
heading_error = atan2(local_target.right, local_target.forward)          # naplózott; |heading_error| > 45° → visszatérési ág
kappa         = 2 · local_target.right / (local_target.forward² + local_target.right²)   # = 2 · sin(heading_error) / céltávolság
steer         = clamp( (atan(kappa · tengelytáv) + k_lat · e_lat / max(v, v_min)) / legnagyobb kerékszög, −1, 1 )
```

**Előjel-szabály:** minden jobbra mutató mennyiség pozitív, a pozitív kormány jobbra fordít. Ha `e_lat` helyére a vetítés nyers oldaltávolsága kerül, a szabályozó az ívtől **elfelé** kormányoz (pozitív visszacsatolás) — erre külön egységteszt van: 1 m-rel az ívtől jobbra álló, párhuzamos autó kormányparancsa negatív.

**Hosszirány:** `v_cél = profil(s) · min(1, képesség-szorzó · (1 + zaj))` — a felső korlát miatt a zaj soha nem visz a profil fölé; a parancs `u = k_ff · a_profil(s) + k_p · (v_cél − v) + I`; `u > +h` esetén gáz, `u < −h` esetén fék, közte gurulás (hiszterézis). **Telítésvédelem:** az integráló tag korlátos (|I| ≤ 0,2), telített kimenetnél nem gyűlik, a hiba előjelváltásakor nullázódik — hosszú padlógáz után a fék nem késhet.

**Forgalom — három jelölt ív** (a kézikönyv 6.2 pontja): ideális, balra és jobbra tolt. A kiinduló eltolás ±3,0 m (kb. 2,0 m autószélesség + 1,0 m hézag), az út széléhez korlátozva.

- Jelölt csak akkor választható, ha végig az úttesten marad (legalább autószélesség + 1,0 m hely), a kanyar a tolt íven a profil sebességével bevehető, és 1,5 s-os előrejelzéssel egyetlen autóval sincs átfedés (oldalfoglaltság 0,6 m ráhagyással); mellette haladó autó felé az AI soha nem kormányoz.
- **Külön küszöb a kiváltáshoz és a visszatéréshez:** kiváltás, ha a zárási sebesség > 3 m/s és az ideális íven 1,5 s-on belül átfedés várható; visszatérés csak akkor, ha az ideális ív 2,5 s-ra előre szabad; két váltás között legalább 1,0 s telik el.
- Az oldaleltolás legfeljebb 2,0 m/s ütemben változik (szimulációs időben).
- **Ha nincs hely: lassít** — a célsebesség az előtte haladóéhoz igazodik; áthelyezés nincs.

**Visszatérés:** pályaelhagyás → gázelvétel, irány az ív felé, visszatérés előtt hézag-ellenőrzés; megpördülés (az irányhiba 45° fölött vagy hátrafelé haladás) → megállás, visszafordulás; beragadás (3 s-ig 1 m/s alatt gázadás mellett) → tolatásos kiszabadulás; végső esetben visszahelyezés a bírón át — ez a tesztekben hiba. **Célba érés után** az AI levezető körre vált (célsebesség ≤ 120 km/h, ahogy a váz is teszi), és nem áll meg az úttesten — a még versenyzőket nem akadályozhatja.

**Rajt és nehézség:** reakcióidő 0,15–0,40 s a `LightsOut` után (seedelt). A nehézség kizárólag előrelátás (`preview_s`, előrejelzési idő), következetesség (seedelt, lassan változó zaj a célsebességen, ±0,5–2%), sebességprofil (szorzó 90–100%) és reakcióidő. **Tapadást, motorerőt, tömeget soha.** A játékos helyzete a célsebességet nem befolyásolja.

A kiinduló értékek a `ue5/Data/Race/ai_drivers.json` fájlban élnek (`preview_s` = 0,7 a 0,6–0,9 sávból; `min_m` = 6; `max_m` = 60; `k_lat` = 1,0 1/s; `v_min` = 3 m/s; `k_ff` = 1 / a burok gyorsulása; `k_p` = 0,2 s/m; `h` = 0,05; a többi fent), indoklással — ezek kiindulások, nem mért értékek; a Labor B hangolja őket, egyszerre egyet.

### 4.12. Motor-illesztők, naplók, parancsok

| Meglévő elem | Sors |
|---|---|
| `AApexTrackSpline` | kiváltva: `DA_Track_<Id>` adat-asset és vékony pálya-szolgáltató, amely sima tömböket ad az `ApexCore`-nak; spline-komponens legfeljebb hibakereső rajzhoz |
| `AApexCheckpoint` | törölve mint időmérő; a kapu adat; látható kapujelölő csak a hibakereső rétegben |
| `AApexRaceGameMode` | vékony illesztő: mintákat ad a bírónak, eseményeket továbbít, a rajtzárat hívja; szabály nem marad benne; a DRS-számítás törölve |
| `AApexAIController` | vékony illesztő: állapotot olvas, az `ApexCore` AI-ját hívja, a 2. rétegbe ír; az ERS-, nitró- és DRS-kapcsolás törölve |
| `FApexHUDData` és kitöltője | a szerkezet marad (az U05 HUD-ja váltja), de versenymezői a `RaceSnapshot`-ból töltődnek; a centiméteres különbség helyén időkülönbség; saját számítás nem marad benne |

- **A bíró bemenete** autónként és lépésenként: a vonatkoztatási pont helyzete és sebessége, a négy kerék helyzete és felület-azonosítója, lépésindex — az U02 mintavételi útján, előre lefoglalt gyűrűpufferen át; a bíró a játékszálon, sorrendben dolgozza fel.
- **Az AI ütemezése:** autónként egy vezetőpéldány, amelyet a fizikai lépés hív (ADR-U05 A változat); a többi autót az előző lépés állapotképéből olvassa, így az autók feldolgozási sorrendje nem számít. A B változatban a játékszál a képkocka alatt lefutott lépéseket pótolja — ilyenkor a parancs legfeljebb egy képkockát késik, amit az R-FPS mér. A bíró és az AI külön példány: egyik sem hívja a másikat, csak pillanatképet olvas.
- **Naplók** futásonként, az U02 futáskönyvtárában: `race_events.csv` (a bíró minden eseménye lépésindexszel), `ai_samples.csv` (`sim_t`, autó, `s_m`, `lateral_m`, `target_s_m`, `look_m`, `heading_error_deg`, `v_target_mps`, `v_actual_mps`, jelölt ív, viselkedés-állapot), `results.json`. A `samples.csv` **`segment_id`** oszlopa: `BranchId · 1000 +` a kapuköz indexe. **Új oszlopok a sor végén:** `pos_x_m, pos_y_m, pos_z_m, yaw_deg` (a vonatkoztatási pont a fizikai lépésben, legalább 1 mm, illetve 0,01° felbontással) — az U02 mintasorában helyzet nincs, enélkül az áthaladási idő független újraszámolása (R-TIME), a rajthely-eltérés (R-GRID) és a kerék–zóna egyezés (R-SURF) nem mérhető. A bővítés csak hozzáad: a régi oszlopok sorrendje és jelentése változatlan, az új oszlop hiánya a régi fájlokban nem hiba. A séma-ellenőrző (CI) a visszaküldött fájlokra is lefut.

| Parancs, kapcsoló | Hatás |
|---|---|
| `Apex.Race.Restart`, `Apex.Race.State` | újraindítás; a bíró állapotának kiírása |
| `Apex.Debug.Track 0/1` | kapuk, a várt kapu autónként, ág, `s`, rangsor-tábla |
| `Apex.Debug.AI 0/1` | célpont és előretekintés, jelölt ívek, cél- és tényleges sebesség, viselkedés-állapot |
| `Apex.AI.Mode const / line / race` | állandó parancs; ívkövetés forgalom nélkül; teljes AI |
| `Apex.AI.Target arc / legacy` | ívhosszú célpont, illetve a régi egyenes előretekintés — **kizárólag** a Labor B összehasonlításához; a `legacy` ág tesztkód, kiadási (Shipping) buildbe nem fordul be |
| `-ApexLaps=`, `-ApexField=`, `-ApexGridSlot=`, `-ApexAISkill=` | körszám, AI-autók száma, a játékos rajthelye, képesség |

### 4.13. Szcenáriók és próbák

**CI-szcenáriók** helyettesítő járműmodellel (kinematikus kerékpármodell a burok korlátaival — **tesztkód, nem a játék fizikája**; logikai bizonyítékot ad, vezethetőségit nem):

| Jel | Tartalom | Elvárás |
|---|---|---|
| SC-RACE-20x5 | 20 AI, 5 kör, mindkét pálya | 0 beragadt, 0 visszahelyezett, minden kör érvényes; érintések átlaga ≤ 2 autónként |
| SC-SKILL | három képességszint | a köridők monoton rendezettek; a 100%-os AI a jósolt köridő 3%-án belül |
| SC-NOBAND | ugyanaz a futam a játékos autójával az élen, a végén és nélküle; a játékos itt ütközés és forgalom-észlelés nélküli jelző, hogy csak a gumiszalag-hatás mérődjön, a kitérés ne | az AI köridői azonosak |
| SC-RECOVER | megpördített és fűre tolt autók | visszatérnek, visszahelyezés nélkül |
| SC-DET | három futás azonos seeddel | azonos futamnapló-hash |
| SC-NEG | a hat érvényesítési eset (N-1…N-6) és a három gyakorlókör szkriptelt vezetővel | U03-G3 |
| SC-CROSS | két autó a kereszteződés alsó és felső ágán egyszerre | a rangsor és a `segment_id` nem keveredik; 0 `ProjectionJump` |
| SC-PIT | áthajtás a boxutcán futam közben | a haladás monoton; a célvonal a boxban is kört zár; helycsere csak valódi előzésnél |

**A hat érvényesítési eset** (a W09 készlete) — a várt ítélet a futtatás előtt rögzített:

| Jel | Eset | Várt ítélet |
|---|---|---|
| N-1 | kihagyott kapu | `MissedGate`; a mutató a kihagyott kapun marad, a célvonal nem zár kört |
| N-2 | célvonal rossz irányban, visszafordulás | `WrongDirection`; a körszám változatlan |
| N-3 | kettős célérintés egy képkockában (kétszer beadott lépéspár) | egy elfogadott áthaladás, a második `Duplicate` |
| N-4 | állás, majd oda-vissza mozgás a kapu vonalán | egy elfogadott áthaladás, a többi `NotExpected` vagy `WrongDirection` |
| N-5 | levágás a hajtű belső területén (a 4., illetve a 9. kapu kimarad) | nem teljesített kör; a haladás az utolsó érvényes kapunál áll |
| N-6 | visszahelyezés, majd tiszta kör — **pozitív kontroll** | a visszahelyezés köre `bValid = false`, a következő teljes kör érvényes |

**A három gyakorlókör** (a kézikönyv 1.1 pontja): normál → érvényes; szándékosan kihagyott kapu → nem teljesített; célvonal rossz irányban → nem számít.

**Önfuttató próbák** csomagolt Development buildben (`-APEXProbe=<jel>`; a végén összesítő és kilépés):

| Jel | Próba | Mit mér |
|---|---|---|
| R-GRID | 12 autó lehelyezése; a játékos az 1., a 6. és a 12. helyen | helyzet- és irányeltérés, nyugalom ideje, érintkezés |
| R-START | teljes rajtprocedúra | a visszaszámlálás hossza; első képkocka → `Countdown`; elmozdulás a `LightsOut` előtt; első hajtás |
| R-TIME | egy autó 3 köre az oválon | a bíró áthaladási ideje a telemetriából független eszközzel újraszámolt idővel szemben |
| R-SURF | 10 000 lefelé indított sugár a pálya felületén (seedelt pontok); egy autó végighajtása 40 km/h-val, a rázókövet és a nedves zónát is érintve | felszín és adat eltérése; kerekenkénti `surface_id` a zónaadattal szemben |
| R-EQ | ugyanaz az állandó parancs (gáz 0,5, kormány 0,3) az AI-illesztőn, illetve az U02 próbafuttatóján át, az `L_Dev_Proving` pályán | sebesség és yaw-ráta eltérése 10 s után |
| R-FPS | egy AI-autó 3 köre 30/60/120/144 FPS-korláttal, 3 ismétléssel | a köridő terjedelme a korlátok között |
| R-NEG | az N-1…N-6 és a három gyakorlókör a laborpályán, szkriptelt vezetővel | U03-G3 |
| R-RACE | 12 autó, 3 kör, mindkét pálya, seed 1–3 | U03-G9 |
| B-LOOK, B-SPEED, B-FIELD, B-PIT | a Labor B futásai (12.3) | U03-G8, G10 |

### 4.14. Költségvetés

| Elem | Keret |
|---|---|
| Versenybíró lépésenként, 20 autóval | ≤ 0,02 ms (a W09 4.7 kerete) |
| AI autónként, lépésenként | ≤ 0,015 ms (W09 4.7) |
| `ProjectWindowed` hívásonként | ≤ 0,002 ms (W05 4.11) |
| Halomfoglalás a bíró, az AI és a vetítés lépésében | 0 — CI-teszt számolja |
| 12 autó futama a tulaj gépén | a képkockaidő feljegyzendő; kapuvá az U04 mérőeszközével, az U06-ban válik |

Az időkeretek a CI-ben tájékoztató mikro-mérések, a tulaj gépén feljegyzendők; a nulla foglalás kapufeltétel (U03-G1).

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. Szabály, képlet és döntés csak az `ApexCore`-ba vagy Python-eszközbe kerülhet, teszttel; a motor-osztály vékony illesztő. Motor-API nevét a célverzió dokumentációjából vedd; szerkesztős lépés csak megismételhető szkript lehet. Amit nem a CI igazol, az NOT RUN, amíg a tulaj bizonyítéka meg nem érkezik. Egy feladat = egy PR.

**T-U03-01 — ADR-U04, a régi pályaadatok kivezetése, magfájlok**
Cél: 4.1, 4.5. Lépések: ADR a két döntési táblával; a 4.1-ben felsorolt pályafájlok karanténja (T2), tulaji jóváhagyás után törlése (T1) — a `chaos_vehicles_preset.json` marad; `make_seed_track.py` az `apex-oval` és a `dev-racelab` forrásához; forrásfeloldás a kettős forrás tiltásával. Elfogadás: a két forrásfájl a W05 sémájának megfelel; a tiltott-szó ellenőrző a `ue5/Data/Tracks/**` alatt 0 találatot ad; U03-G2 előfeltétele.

**T-U03-02 — Pályaadat-átváltó mértékegység- és tengelyellenőrzéssel**
Cél: 4.2, 4.3. Lépések: sütés a W05 4.2 szerint; a tengelyleképezés a keretvektorok átvitelével; a `.ue.json` blokkjai; C-1…C-9; kereszt-ellenőrzés a web termékével, ha elérhető. Elfogadás: C-1…C-9 zöld mindkét pályán; kétszeri futtatás bitre azonos (U03-G2).

**T-U03-03 — Validátor és hibás minták**
Cél: 4.4. Lépések: V-01…V-16; a minták generálása mutációval; CI-lépés minden pályára; olvasható jelentés a szabály jelével, az `s` értékkel és a mért számmal. Elfogadás: a két pályán 0 hiba; megfogott minták = minták száma (U03-G2).

**T-U03-04 — `ApexCore` pálya-matematika**
Cél: 4.7. Lépések: ívhossz-tábla; `PositiveMod`, `DistanceAhead`; ablakos vetítés szintszűréssel, összegzett folytonossági korláttal és kapu-horgonyzással; boxág leképezése modulóval; ívhosszú célpont; tesztadat a `.ue.json`-ból generált lapos szövegfájlból (JSON-olvasó nem kerül az `ApexCore`-ba). Elfogadás: a kvíz eredménye 18 m; a kereszteződés és a hajtű tesztjeiben 0 ágtévesztés; levágás után a vetítés a következő elfogadott kapunál helyreáll; 0 foglalás (U03-G1).

**T-U03-05 — ADR-U05 és a kapu-érzékelés**
Cél: 4.8. Lépések: ADR; szakasz-metszés a félig nyitott feltétellel; időinterpoláció; több kapu egy lépésben; szintszűrés; a kapu-esemény mezői és az elutasítási okok. Elfogadás: analitikus mozgáson az áthaladási idő eltérése ≤ 1 ms (U03-G4 CI-fele).

**T-U03-06 — Versenybíró**
Cél: 4.9. Lépések: állapotgép; rajtprocedúra szimulációs lépésben; érvényesítés; a két érvénytelenkör-fogalom; rangsor és különbség; célba érés időkorláttal; visszahelyezés; korai rajt; szabálysértés-napló és a kikapcsolt időbüntetés; újraindítás; `RaceSnapshot`; `rules.json`. Elfogadás: SC-NEG az N-1…N-6 esettel és a három gyakorlókörrel (U03-G3); a lámpák időzítése lépésre pontos (U03-G4).

**T-U03-07 — Hálógenerátor és szkriptelt pályaépítő**
Cél: 4.6. Lépések: `track_mesh.py` tesztekkel; `build_track.py`; fizikai anyagok anyaghelyenként; `DA_Track_<Id>`; `TrackVersion` bélyeg; a `Generated` mappa szabálya; nyilvántartás. Elfogadás: a CI-ben a háló és az adat eltérése < 1 cm, láthatatlan fal 0; a tulaj gépén U03-G6.

**T-U03-08 — Motor-illesztők és a régi kapu-, bíró- és AI-kód kiváltása**
Cél: 4.12. Lépések: pálya-szolgáltató; mintavétel a bírónak az U02 útján; esemény-továbbítás; az átfedés-kapu, a göngyölített távolság, a DRS/ERS-kapcsolás és a `Tick`-beli világkeresés törlése; `FApexHUDData` a `RaceSnapshot`-ból; a feloldás a `LightsOut` lépésében; `IDENTIFIER_MAP.csv` frissítése; `Apex.Debug.Track`. Elfogadás: a statikus kereső 0 találatot ad a törölt mintákra; a motor-automatizált tesztek zöldek a tulaj gépén.

**T-U03-09 — Rajtrács és rajtlámpa-jelző**
Cél: 4.10. Lépések: lehelyezés az öt ellenőrzéssel; nyugalom-figyelés; hibajelek; az első megjelenített képkocka jelzése és tartaléka; a lámpa-jelző szkriptből; `-ApexGridSlot=`. Elfogadás: U03-G7; U03-G4 gépi fele.

**T-U03-10 — AI I.: burok, sebességprofil, ívkövetés, hosszirány**
Cél: 4.11 első fele. Lépések: `envelope_from_summaries.py` és a mag-burok; profilgenerátor a zárt körös menetekkel; ívkövetés az előjel-szabállyal; hosszirányú szabályozó telítésvédelemmel; `const` és `line` mód; `ai_samples.csv`. Elfogadás: a fékpélda 29,6 m/s; a telítésvédelem tesztjében a fékparancs a profil fékpontjának első lépésében megjelenik (U03-G1); R-EQ a tulaj gépén (U03-G8).

**T-U03-11 — AI II.: forgalom, visszatérés, nehézség; a CI futam-szcenáriói**
Cél: 4.11 második fele, 4.13. Lépések: három jelölt ív a két küszöbbel; oldalfoglaltság; visszatérési állapotok; rajtreakció; képesség; helyettesítő járműmodell; az SC-szcenáriók. Elfogadás: U03-G5.

**T-U03-12 — Önfuttató próbák, naplók, küszöbfájl, kiértékelő**
Cél: 4.12, 4.13. Lépések: az R- és B-próbák; `race_events.csv`, `results.json` és a séma-ellenőrző bővítése; `segment_id` és a helyzet-oszlopok (4.12); a 4.14 mikro-mérései és foglalásszámlálója; `ue5/Data/Gates/race.json`; kiértékelő rögzített mintanaplókon tesztelve; `Run-Gate.ps1 -Gate U03-ALL`. Elfogadás: a kiértékelő tesztjei zöldek a CI-ben, hibás mintanaplón FAIL-t ad; a próbák a tulaj gépén lefutnak.

**T-U03-13 — Labor B, 12 autós futam, kézi próba**
Cél: a kézikönyv Labor B-je, 4.13, 7. Lépések: a labor futásai; AI-értékek hangolása egyszerre egy paraméterrel; R-RACE mindkét pályán; a kézi próba űrlapja az előre beírt várt eredménnyel; futamlap. Elfogadás: U03-G6…G10.

## 6. Kódminőségi elvárások

- A pálya-matematika, a kapu-érzékelés, a versenybíró, a profil és az AI az `ApexCore`-ban él, motor nélkül tesztelve; a motor-osztályok vékony illesztők, szabály nélkül.
- Az `ApexCore` SI-ben számol; mértékegység minden név végén; a centiméter–méter váltás egy helyen. Pályamenti mennyiség csak ívhossz lehet.
- A bíró- és AI-kódban képkockaidő nem szerepelhet; az idő lépésszámból jön. Véletlen csak seedelt folyamból, autónkénti elágaztatással.
- Lépésenként nincs halomfoglalás, fájlművelet, naplósor; a naplózás blokkonként, munkaszálon történik (az U02 elve).
- Képkockánkénti világkeresés tilos; a hivatkozások a munkamenet indulásakor oldódnak fel.
- Az `ApexCore` objektumai nem szálbiztosak: egy példányt egyetlen szál hív; szálak között előre lefoglalt gyűrűpuffer ad át.
- Az AI-nak nincs külön ága a járműkódban; rejtett szorzó nincs — a nehézség a 4.11 négy megnevezett értéke.
- Ismeretlen pálya-, autó- vagy felület-azonosítóra kontrollált hiba; néma tartalék tilos. A validátor és az átváltó nem javít adatot.
- Hangolt érték csak adatfájlban él (`ue5/Data/Race/**`), indoklással és a mérés hivatkozásával; a kapuk küszöbei a `ue5/Data/Gates/race.json`-ban.
- Valós pálya-, márka- vagy helynév nem kerülhet kódba, adatba, assetnévbe; `LogTemp` nem maradhat (naplókategória: `LogApexRace`, `LogApexAI`).
- Fájl ≤ 500 sor, függvény ≤ 80 sor.

## 7. Tesztterv

**1. Statikus (CI):** az U01 ellenőrzői; a forrás-`track.json`, a `.ue.json`, a `rules.json`, az `ai_drivers.json` és a naplók sémája; a `.ue.json` forrás-hash egyezése; tiltott minták keresője — képkockaidő a bíró- és AI-kódban, spline-kulcs az `ApexCore`-ban, átfedés-esemény a versenykódban, képkockánkénti világkeresés, AI-ág a járműkódban, `legacy` célpont-ág a kiadási konfigurációban; a tiltott-szó lista a pályaadatokra.

**2. Egységtesztek (CI, `ApexCore`):**
- Pálya: ívhossz analitikus görbén; `PositiveMod` negatív és körnél nagyobb értékre; a kvíz (18 m); vetítés hajtűben, kereszteződésben, boxágon (a célvonalon átnyúló moduló is); folytonossági korlát — elutasítás-sorozat után a vetítés újra befog; horgonyzás levágás után; NaN, túlcsordulás, negatív lépés, rossz irány (a kézikönyv 2. fejezete).
- Kapu: állandó sebességű pont ismert időpontban; két kapu egy lépésben; kétszer beadott minta; állás és remegés a vonalon; hátramenet; kapu a másik szinten.
- Bíró: lámpaidőzítés lépésre; tartás a tartományban és seedfüggő; `LightsOut` előtt nincs hajtásengedély; korai rajt 0,3 m-nél; szünet; újraindítás régi `SessionId`-vel; az N-1…N-6 eset; rajthely mögötti kapu; rangsor az első célvonal-áthaladás előtt; foglalt visszahelyezési pont; két kerékkel az úton haladó autó nem hagy ki kaput; rangsor körhátránnyal, holtversennyel, kereszteződő szakaszokkal; befagyasztás; időkorlát; időbüntetés be- és kikapcsolva.
- AI: a követő képlet előjelei balra és jobbra, külön az oldalhiba-tagé (jobbra álló autó → negatív kormány); a célsebesség a zajjal sem lépi túl a profilt; körbefordulás; a fékpélda (29,6 m/s); zárt körös profil konvergenciája; telítésvédelem; oldalfoglaltság; a két váltási küszöb; a képesség nem nyúl a burokhoz.
- Eszközök: átváltó C-1…C-9; validátor V-01…V-16 a hibás mintákkal; hálógenerátor.

**3. Determinisztikus szcenáriók (CI):** a 4.13 SC-sora; mindegyik kétszer futtatva azonos futamnapló-hash-t ad.

**4. Motor-automatizált tesztek (a tulaj gépe):** a `DA_Track_<Id>` tartalma egyezik a `.ue.json`-nal (elemszám és hash); a szint bélyege; ismeretlen pályaazonosító hibaútja; a rajtzár állapota lehelyezéskor és munkamenet nélkül; a fizikai anyag lekérdezése mintapontokon; a bíró mintavételi útja (lépésindex hézag nélkül).

**5. Önfuttató próbák csomagolt buildben (a tulaj gépe):** a 4.13 R- és B-sora. Egy parancs: `Run-Gate.ps1 -Gate U03-ALL`; a bizonyíték a `ue5/Evidence/U03/<kapu>/` alá kerül.

**6. Képernyős, illetve teljesítmény-ellenőrzés (a tulaj gépe):** mérőkamerás felvétel a rajtról (`MK-R1`: a lámpák és az első elmozdulás egy képen), a száraz hajtűről, a kereszteződésről és a nedves hajtűről; a hibakereső réteg képernyőképe (kapuk, várt kapu, AI-célpont); pályánként négy állókép az épített pályáról. A 12 autós rajt első 10 másodpercének képkockaideje feljegyzendő — itt nem kapu.

**7. Kézi próba (a tulaj):** a kézikönyv három gyakorlóköre a laborpályán — normál kör, szándékosan kihagyott kapu, rossz irányú célvonal-áthaladás; **a várt eredményt futtatás előtt kell beírni** az űrlapra (csak az első adhat érvényes kört). Ezután futam billentyűvel a 12. rajthelyről az `apex-oval`-on 3 körön: szándékos korai gáz, visszahelyezés, áthajtás a boxutcán a laborpályán; végül 10 perc szabad futam.

## 8. QA-kapuk

**Belépési kapu:** U01-G1…G8 és U02-G1…G10 PASS (vagy dokumentáltan HOLD a tulajra váró soroknál). A CI-ben igazolható feladatok (T-U03-01…06, 10, 11) az U02 gépi bizonyítéka nélkül is elkezdhetők; a gépi kapuk nem.

**Kilépési kapuk:**

| Kapu | Mérőszám | Küszöb | Parancs | Visszaküldendő |
|---|---|---|---|---|
| U03-G1 | `ApexCore` tesztek (pálya, kapu, bíró, profil, AI) | minden zöld; a kvíz 18 m; a fékpélda 29,6 m/s; 0 halomfoglalás lépésenként | CI | a futás hivatkozása |
| U03-G2 | pályaadat-lánc | mindkét pályán 0 validátor-hiba; C-1…C-9 zöld; megfogott hibás minták = minták száma; oda-vissza < 1 cm; ívhossz-hiba < 0,1%; újragenerálva bitre azonos | CI | az ellenőrzők kimenete |
| U03-G3 | körérvényesítés negatív tesztjei — QG-RACE-01 | N-1…N-5: mind helyesen elutasítva; N-6 (pozitív kontroll): a visszahelyezés köre érvénytelen, a következő tiszta kör érvényes — 6/6 helyes ítélet; a három gyakorlókörből pontosan egy érvényes | CI (SC-NEG) és `Run-Gate.ps1 -Gate U03-G3` (R-NEG) | futamnapló; a várt eredmények lapja |
| U03-G4 | időmérés és rajt | CI: ≤ 1 ms eltérés az analitikus áthaladási időtől; a lámpák időzítése lépésre pontos. Gép: a bíró és a telemetriából újraszámolt áthaladási idő eltérése ≤ 1 ms minden kapun; a visszaszámlálás hossza a beállított idő ± 50 ms; a `Countdown` csak az első megjelenített képkocka után indul; a `LightsOut` előtt 0 autó mozdul 0,3 m-nél többet | CI + `-Gate U03-G4` | futási napló, telemetria, `race_events.csv` |
| U03-G5 | logikai futam helyettesítő modellel | SC-RACE-20x5: 0 beragadt, 0 visszahelyezett, minden kör érvényes, érintések átlaga ≤ 2 autónként; SC-DET: azonos futamnapló-hash 3 futásban; SC-SKILL: a 100%-os AI köre a jósolt köridő 3%-án belül, a képesség monoton; SC-NOBAND: azonos AI-köridők; SC-CROSS, SC-PIT, SC-RECOVER zöld | CI | szcenárió-jelentés |
| U03-G6 | épített pálya (két szint) | az építő második futása 0 módosított assetet naplóz; a felszín és az adat eltérése < 1 cm 10 000 ponton; R-SURF: a kerekenkénti `surface_id` a zónaadattal 100%-ban egyezik a zónahatároktól 0,5 m-nél távolabb (a határsávban az eltérés feljegyzendő, nem bukás); a szint `TrackVersion` bélyege egyezik; ismeretlen pályaazonosítóra kontrollált hiba | `-Gate U03-G6` | építési napló, mérési jelentés, pályánként 4 kép |
| U03-G7 | rajtrács | 12/12 autó a rajthelyén: eltérés ≤ 0,10 m és ≤ 1,0°; nyugalom ≤ 2,0 s-on belül; 0 érintkezés a `LightsOut` előtt; a játékossal az 1., a 6. és a 12. helyen is | `-Gate U03-G7` | napló, telemetria, `MK-R1` felvétel |
| U03-G8 | azonos autó, képkockasebesség-függetlenség, profil | R-EQ: a sebesség eltérése ≤ 1%, a yaw-rátáé ≤ 2%; R-FPS: a négy korlát köridő-átlagainak terjedelme (legnagyobb − legkisebb) az átlag ≤ 1%-a; B-SPEED: a 100%-os AI köre a mért burokból jósolt köridő 3%-án belül, és minden fékzónában a belépő sebesség ≤ a profil 103%-a | `-Gate U03-G8` | telemetria, `ai_samples.csv` |
| U03-G9 | 12 autós, 3 körös futam — QG-AI-01 | 0 beragadt autó, 0 teleport, minden kör érvényes, az AI ugyanazt a fizikát használja; mindkét pályán, pályánként 3 futás (seed 1–3); érintések átlaga ≤ 2 autónként; a futam `Results` állapotba jut | `-Gate U03-G9` | `race_events.csv`, `results.json`, telemetria, felvétel |
| U03-G10 | Labor B és kézi próba | a 12.3 leadandói teljesek; a három gyakorlókör a beírt várt eredménnyel egyezik; futam a 12. helyről 3 körön; 10 perc alatt 0 végzetes hiba | `-Gate U03-G10` + kézi | jegyzőkönyv, futamlap |

Az U03-G6…G10, valamint a G3 és a G4 gépi fele csak a tulaj gépén adható ki; bizonyíték nélkül **NOT RUN** — soha nem PASS. Mag-burokkal, `-dirty` buildből vagy a helyettesítő modell eredményéből gépi kapu nem kaphat PASS-t. A küszöbök eredetét a 12.2 tábla rögzíti.

## 9. Nulla-regresszió ellenőrzőlista

- [ ] U01-G1…G8 újrafuttatva és zöld (fordítás, csomag, minták, `ApexCore`, azonosítók, higiénia; a G8 jegyzőkönyve az új buildre kitöltve).
- [ ] U02-G1 zöld a CI-ben; az U02-G2…G10 újrafuttatva a tulaj gépén, a korábbi eredménnyel tűrésen belül egyezően. Egyik sem hagyható ki: a bíró, a rajtzár és az új telemetria-oszlopok a jelútba és a mintavételbe kötnek be (a közös QG-REG-01 minden korábban PASS kaput előír); ami nem futott újra, NOT RUN, és a sprint HOLD.
- [ ] A `ue5/Data/Vehicles/**` (az új `.envelope.json` kivételével), a `ue5/Data/Input/**`, a bemenet-formáló és a jármű Chaos-beállítása nem változott (üres diff); ha mégis kell, az az U02 külön PR-ja — az U03 addig nem zárható, amíg az U02 teljes sora az új adattal nem PASS.
- [ ] A változtatás csak `ue5/**` alatt, a gyökér `.github/workflows/ue5-*.yml` fájljaiban és a `plans/README.md` állapotsorában történt; a `game/**` és a legacy érintetlen, a közös pályaadat csak olvasott.
- [ ] A `.ue.json` fájlok a forrásukból újragenerálva bitre azonosak; a szintek `TrackVersion` bélyege egyezik.
- [ ] Az indítópálya (U01) és az `L_Dev_Proving` (U02) továbbra is elindul; az U02 önfuttató próbái bíró nélkül, nyitott rajtzárral futnak.
- [ ] A telemetria sémája csak bővült (`segment_id` kitöltve; négy helyzet-oszlop a sor végén; új fájlok); a felvétel költsége az U02 4.14 keretében maradt; az U02 séma-ellenőrzője a régi futásokon is zöld.
- [ ] A törölt elemekre (átfedés-kapu, göngyölített távolság, DRS/ERS-kapcsolás, a régi pályafájlok) semmi nem hivatkozik; az `IDENTIFIER_MAP.csv` frissítve.
- [ ] Bíró-változás után az U03-G1, G3, G4, G5 teljes sora újrafutott; pályaadat-változás után a G2 és a G6; AI-érték változása után a G5, G8 és G9.
- [ ] A hangolt szabály- és AI-értékek csak a `ue5/Data/Race/**` fájljaiban változtak, indoklással.

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| A közös pályafájlok késnek, vagy a séma változik | két eltérő pályaadat | magfájl a W05 sémájában; forrás-hash; ismeretlen sémaverzióra megállás; kereszt-ellenőrzés a web termékével |
| A fizikai lépésenkénti mintavétel nem elérhető | romló időfelbontás | az ADR-U05 B változata, mért eltéréssel |
| Az első megjelenített képkocka jele nem megbízható | a visszaszámlálás korán indul (DEF-008) | tartalék a 4.9 szerint; az U03-G4 méri |
| A generált háló importja vagy a hálóból képzett ütközés nem megy | nincs pálya | tartalék: ütköző-primitívek a mintasorból, dokumentált eltéréssel; az 1 cm-es sor HOLD |
| Az új szint fekete képpel indul | hamis hibakeresés a látványban | a kézikönyv 1.1 sorrendje: játékmód → jármű → kamera → rajthely → ütközés; rossz irányú kép esetén a helyi tengelyek (C-2, C-6) |
| A Chaos-autó az AI-val instabil a határon | megpördülő mezőny | a profil a mért burok 95–97%-át használja; a képesség és a zaj szorzata nem lépi túl a 100%-ot; hangolás csak adatban |
| A motor fizikája futások között nem bitre azonos | nem ismételhető futam | CI: hash a helyettesítő modellel; gép: tűréses kapuk, 3 seed |
| A kereszteződésnél a vetítés ágat téveszt | rangsor-ugrás | ablak, szintszűrés, folytonossági korlát, kapu-horgonyzás; SC-CROSS és R-RACE a laborpályán |
| 12 autó a tulaj gépén akadozik | rossz élmény | itt nem kapu; a szabály lépésalapú, így az eredmény nem torzul; U04, U06 |
| A tulaj nem dönt a régi fájlokról | valós nevek maradnak a repóban | a T2 karanténja az alapállapot |
| Az AI „érzésre" hangolódik | visszatérő viták | minden állítás mért: profil és tényleges sebesség, `ai_samples.csv` |

**Visszaállás:** a pályák adatból újraépíthetők — a visszaút a `.ue.json` előző commitja és a `build_track.py` futtatása; a szabály- és AI-értékek adatfájlok (visszaállítható commit); az ADR-U05 változatai konfigurációból válthatók. A régi átfedés-kapu nem marad kapcsolóként a kódban: arra a visszaút a PR visszavonása. Az előző csomagolt build érintetlen marad (a kézikönyv 14. fejezete); a futamlap két kontrollja az `apex-oval` és a laborpálya nedves hajtűje.

## 11. Leadandók és Definition of Done

**Leadandók:** ADR-U04, ADR-U05; magfájl és UE-saját forrás a két pályához; `track_to_ue.py`, `validate_track.py`, `track_mesh.py`, `build_track.py`, `make_seed_track.py` tesztekkel és hibás mintákkal; két `.ue.json`; `L_ApexOval` és `L_Dev_RaceLab` építő-szkriptből; pálya-matematika, kapu-érzékelés, versenybíró, profil és AI az `ApexCore`-ban; helyettesítő járműmodell és SC-szcenáriók; burok-eszköz és burokfájlok; vékony illesztők, a régi kód kiváltva; rajtrács és lámpa-jelző; `rules.json`, `ai_drivers.json`, `race.json`; futamnapló, AI-napló, eredményfájl, séma-ellenőrző; hibakereső parancsok; önfuttató próbák; `ue5/Docs/TRACK_PIPELINE.md` (a régi építési leírás helyett); Labor B jegyzőkönyv; kézi űrlap és futamlap; `ue5/Evidence/U03/`.

**Kész, ha:**

- [ ] a T-U03-01…13 lezárva;
- [ ] U03-G1, G2, G5, valamint a G3 és a G4 CI-fele PASS a CI-ben;
- [ ] U03-G6…G10 és a G3, G4 gépi fele PASS a tulaj visszaküldött bizonyítékával — vagy dokumentáltan NOT RUN és a sprint HOLD;
- [ ] a 4. fejezet minden pontjához tartozik lezárt feladat, teszt és kapu vagy elfogadási feltétel;
- [ ] a 9. fejezet listája kipipálva;
- [ ] a `plans/README.md` állapottáblája frissítve.

## 12. Függelék

### 12.1. A közös kapuk megfeleltetése

| Közös kapu | UE-kapu | Mérés | Eltérés a web méréstől |
|---|---|---|---|
| QG-RACE-01 | U03-G3 | SC-NEG (CI), R-NEG (gép) | a küszöb azonos (minden negatív eset elutasítva); a W09 hatodik esete (N-6, visszahelyezés utáni tiszta kör) pozitív kontroll — ott a helyes ítélet az elfogadás, ezért a kapu „6/6 helyes ítélet"; a gépen szkriptelt vezető hajt |
| QG-AI-01 | U03-G9; logikai előképe U03-G5 | R-RACE: 12 autó, 3 kör; CI: 20 autó, 5 kör helyettesítő modellel | a küszöb szövege azonos; a mezőny és a körszám a sprinttérkép szerint 12 × 3 — a 20 autós, 5 körös gépi futam az U06 dolga (itt tájékoztató futásként feljegyzendő); „teleport" = visszahelyezés |
| QG-SIM-01 | U03-G5 (SC-DET), U03-G8 (R-FPS) | futamnapló-hash; köridő-szórás | bitre azonos hash csak a CI-ben, helyettesítő modellel; a gépen tűréses egyezés, mint az U02-G8 |
| W09-G1 | U03-G4 | rajt | a web `RENDER_READY` jele itt az első megjelenített képkocka; `LIGHTS_OUT` = `LightsOut` |
| W09-G2 | U03-G4 | időmérés | CI: azonos; gép: az analitikus idő helyett a telemetriából független eszközzel újraszámolt idő |
| W09-G3, W09-G4 | U03-G5, G8 | profil-egyezés; nincs gumiszalag | a burok az U02 manővereiből mért; a web „rejtett tapadás" tilalma itt statikus keresővel is ellenőrzött |
| W09-G5 | U03-G1 (0 foglalás), 4.14 | költség | az időkeret itt feljegyzendő, kapuvá az U06-ban válik |
| W05-G1, W05-G3 | U03-G2, G6 | validálás; pontosság | a „felület vs. geometria" a gépen sugárvetéssel mért |
| QG-LOAD-03 (az idő-fele) | U03-G4 | a visszaszámlálás hossza | a képkockaidő-fele az U04 mérőeszközével, az U06 mátrixában |

### 12.2. A saját küszöbök eredete

| Küszöb | Eredet |
|---|---|
| ±30 m vetítési ablak | W05 4.4 |
| 2,5 m szintszűrés | a W05 legalább 5 m-es szintkülönbségének fele |
| ≤ 1 ms áthaladási idő | W09-G2; az interpoláció becsült hibája 1/120 s-nál, 40 m/s² és 10 m/s mellett 0,035 ms |
| ± 50 ms visszaszámlálás | QG-LOAD-03 |
| 0,3 m korai rajt; 1,0 s nyugalom; öt lámpa; 0,8–2,2 s tartás; 1,5-szeres időkorlát; 2 s ütközésmentesség; 0,5 s pályaelhagyás | W09 4.1 |
| 100–400 m kapuköz; ≥ 8 m rajthely-köz; ≥ 12 m sugár; 8–20 m szélesség; ≤ 12% emelkedő; ≥ 5 m szintkülönbség; < 1 cm; < 0,1% | W05 4.2, 4.3, 4.7, W05-G3 |
| 3% profil-egyezés; 95–97% burok; ≤ 2 érintés autónként | W09-G3; W09 10.; W09 7. |
| a belépő sebesség ≤ a profil 103%-a | a W09-G3 3%-os sávja a fékzóna végére alkalmazva |
| 1% és 2% tűrés (R-EQ, R-FPS) | az U02-G8 fékút-, illetve oldalgyorsulás-tűrése |
| vetítési korlát: 2 × megtett út + 1,0 m; 1,5 s `ProjectionLost` | a belső ív legnagyobb ívhossz-aránya a laborpályán 15/(15 − 6) = 1,67, felfelé kerekítve; az 1,5 s az AI előrejelzési ideje (W09 4.4) |
| kapu túlnyúlása: rázókő + 1,0 m | fél autószélesség (kb. 1 m) a két kerékkel az úton haladó, szabályos autóhoz |
| 0,5 m-es határsáv a `surface_id` egyezésnél | a zónahatár és a kerék érintkezési pontjának együttes bizonytalansága; a sáv eltérései feljegyzendők |
| ≤ 0,10 m rajthely-eltérés | a korai rajt 0,3 m-es küszöbének harmada: a rács pontatlansága ne adhasson hamis korai rajtot |
| ≤ 1,0° irányeltérés | 8 m-es rajthely-közön 0,14 m oldaleltérés |
| nyugalom ≤ 2,0 s | a W09 1,0 s-os nyugalmi idejének kétszerese, az U02 M-REST feltételével |

### 12.3. Labor B — leadandó-sablon

| Elem | Tartalom |
|---|---|
| Elrendezés | `L_Dev_RaceLab`: egymás melletti útvonalak (hajtűszárak, boxutca), fő ív és boxkijárat, nedves hajtű; `apx-gt3` |
| B-LOOK | egy AI-autó 3 köre `Apex.AI.Target legacy` (állandó 25 m, egyenes előretekintés), majd `arc` móddal — oldalhiba (RMS és legnagyobb) a két hajtűben és a kereszteződésnél; a célpont `target_s` ugrásainak száma |
| B-SPEED | előre számított célsebesség: kívánt és tényleges sebesség közös tengelyen; a főegyenes végi fékzóna jósolt és mért féktávja; a nedves hajtű célsebessége a szárazéhoz képest |
| B-FIELD | 3, majd 12 autó: érintkezés a rajt előtt, beragadás, visszahelyezés, érvényes körök |
| R-NEG | kihagyott kapu (levágás a száraz hajtűnél) és visszahajtás a rajtvonalon; a három gyakorlókör |
| B-PIT | áthajtás a boxutcán a mezőny mellett: a haladás, a szektor érvényessége és a célbaérési esemény a naplóból. **Megoldási minta:** ha valaki a boxban előreugrik a rangsorban, előbb a haladási ágat, a szektor érvényességét és a célba érés eseményét kell ellenőrizni — nem a kijelző rendezését |
| Leadandó | az AI látott célpontjai (`ai_samples.csv`), kívánt és tényleges sebesség, érvényes és érvénytelen körök naplója (`race_events.csv`) |
| Reprodukciós út | a pontos parancs, a seed és a build-azonosító |
| Két mérhető állítás | például „ívhosszú célponttal a hajtű legnagyobb oldalhibája X m-ről Y m-re csökkent"; „a főegyenes végén a belépő sebesség a profil Z%-a" |
| Megmaradt kockázat | egy megnevezett, még nem mért helyzet |

### 12.4. A meglévő váz megfelelői

| Meglévő állapot | Új állapot |
|---|---|
| repón kívüli forrás, valós pályák 12–16 pontos közelítése | közös séma, saját nyomvonalak, forrás-hash; a régi fájlok kivezetve (ADR-U04) |
| hosszra kalibrált lépték, „nulla hiba" | mért ívhossz; mértékegység- és tengelyellenőrzés C-1…C-9 |
| az adat igazítva az ellenőrzőhöz | a validátor nem javít; minden szabályhoz hibás minta |
| egy spline három szerepben | fizikai út, versenyhaladás, versenyív külön blokkban és kódban |
| globális legközelebbi pont | ablakos vetítés szintszűréssel és ágazonosítóval |
| érintő × távolság előretekintés | ívhosszú célpont körbefordulással |
| érzékelő doboz, átfedés-esemény, kézzel fűzött lánc | adat-kapu, szakasz-metszés, interpolált idő (ADR-U05) |
| óra a betöltéstől, képkockaidőn | lépésalapú idő; rajt az első megjelenített képkocka után |
| korai rajt mint naplósor | rajtzár, 0,3 m-es szabály, naplózott szabálysértés |
| a globálisan legközelebbi pont göngyölített távolsága | (kör, kapuindex, kapu utáni út) rangsor; különbség időben |
| visszahelyezés a legközelebbi pontra | az utolsó érvényes kapu pontjára, a bírón át, érvénytelen körrel |
| a futam csak teljes célba érésnél zárul | időkorlát, befagyasztott eredmény |
| kézzel lerakott autók | rajtrács adatból, öt ellenőrzéssel |
| irányhibás kormány, képlet-sebesség, egy sugár | tiszta követés, előre számított profil, három jelölt ív |
| gyengített AI-motor, DRS/ERS-díszlet | azonos autó; a nehézség négy megnevezett érték |
| kézi pályaépítés a szerkesztőben | hálógenerátor és idempotens építő-szkript |

### 12.5. A `dev-racelab` névleges nyomvonala

Elemek a célvonaltól, haladási sorrendben (E = egyenes hossza m-ben; J és B = jobb-, illetve balkanyar, sugár/szög):

```
E 300 · J40/90 · E 140 · J40/90 · E 75 · B20/90 · E 40 · J15/180 · E 40 · B20/90 · E 75 · J40/90 ·
E 340 · B40/90 · E 70 · J20/90 · E 40 · B15/180 · E 40 · J20/90 · E 70 · B40/90 · E 120 · B40/90 · E 210
```

Az egyenesek összege 1560,0 m, az íveké 596,9 m, a kör 2156,9 m; a jobb- és a balkanyarok összege egyaránt 630° (nyolcas: az eredő elfordulás 0°); a nyomvonal a rajzon hézag nélkül záródik.

| Elem | `s` (m) |
|---|---|
| célvonal (0. kapu); alsó kereszteződés | 0; 40,0 |
| a féktáv-próba kanyarbelépője | 300,0 |
| száraz hajtű; levágás egyenesen | 712,1–759,2; 640,7 → 830,6 |
| felüljáró: rámpa fel, tető (7,0 m), rámpa le | 976,5–1126,5; 1126,5–1158,5; 1158,5–1308,5 |
| felső kereszteződés: a boxutca, majd a főegyenes fölött | 1134,5; 1148,5 |
| nedves zóna; nedves hajtű; levágás egyenesen | 1400–1640; 1512,7–1559,8; 1441,3 → 1631,2 |
| boxutca: bejárat, kijárat | 1986,9; 140,0 (14 m-rel jobbra) |
| rajthelyek | `s = L − 10 − 8 · (k − 1)`, k = 1…24; oldalt ±3,0 m váltakozva |
| kapuk (13) | 0; 200; 420; 620; 790; 900; 1060; 1240; 1400; 1575; 1690; 1830; 1955 |
| mérőkamerák | `MK-R1` rajt, `MK-R2` száraz hajtű, `MK-R3` kereszteződés, `MK-R4` nedves hajtű |
