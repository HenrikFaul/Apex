# APEX Chaos Vehicles preset — osztályok és pályafelület

**Egyetlen futásidejű forrás:** `Source/ApexMotorsport/ApexVehiclePawn.cpp`
`GetOsztalyPreset()` (5 osztály). Gépi tükör: `Tracks/chaos_vehicles_preset.json`
(eltérésnél a C++ az irányadó). Asset-oldali leírás:
`AssetPipeline/ASSET_PIPELINE.md` 5. pont — 2026-12-19-én ehhez a táblához
egységesítve (korábban három, egymástól eltérő értéksor élt a C++/JSON/
pipeline doksiban; a core Torque/RPM/tömeg/aero a C++ értékei maradtak).
Tananyag-alap: AI throttle 0,5, Max Torque 500 / Max RPM 3500 AI-teszt,
lookahead tangent×500 cm, Delta Rotator relatív szög,
Map Range −90…90° → −1…1, rajtvisszaszámlálás 5 mp.
**Kiinduló értékek** — UE 5.6 editorban, valós GPU-n hangolandók;
fizika itt nem igazolt, szám csak mért editor-eredményként jelenthető.

## Fizika-alap (DefaultEngine.ini, már meglévő)

Chaos substepping be, MaxSubstepDeltaTime 0,016667 s, MaxSubsteps 6
→ 60 Hz fizika mellett legfeljebb 360 Hz kerékszimuláció. Ez nem
1 000 Hz; jelentésben így szerepeljen. Gravitáció −980 cm/s².

## Osztály-presetek (C++ = JSON = pipeline)

| Osztály | Torque (Nm) | MaxRPM / alapjárat | Tömeg (kg) | Drag | Downforce | Fokozat (végáttétel) | Kormány lassú/gyors | Fék (Nm/kerék) | Gumi rel./absz. | Felfüggesztés (N/m, csill.) | CoM (cm) | Boxlimiter | Cél csúcstelj. / végseb. |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| F1 | 800 | 15 000 / 4 000 | 798 | 0,55 | 3,0 | 8 (3,4) | 24°/7° | 4 200 | 1,25 / 2,50 | 180 000, 0,85 | 28 | 80 km/h | 560 kW ICE / ~350 km/h |
| GT3 | 650 | 8 500 / 1 200 | 1 300 | 0,42 | 1,8 | 6 (3,6) | 32°/10° | 3 200 | 1,10 / 2,20 | 120 000, 0,75 | 38 | 60 km/h | 410 kW / ~290 km/h |
| Hypercar | 900 | 9 500 / 1 400 | 1 030 | 0,38 | 2,2 | 7 (3,3) | 28°/8° | 3 800 | 1,18 / 2,36 | 140 000, 0,80 | 32 | 60 km/h | 500 kW BoP össz / ~330 km/h |
| NASCAR | 1 000 | 9 000 / 1 500 | 1 500 | 0,45 | 0,9 | 5 (3,8) | 30°/9° | 2 800 | 1,00 / 2,00 | 90 000, 0,70 | 42 | 60 km/h | 500 kW / ~320 km/h |
| Street (utcai) | 450 | 7 000 / 900 | 1 450 | 0,32 | 0,5 | 6 (3,9) | 36°/12° | 2 200 (+kézifék 1 800) | 0,92 / 1,84 | 70 000, 0,65 | 48 | 60 km/h | 260 kW / ~270 km/h |

- Áttételek fokozatonként, differenciál (F1/GT3/Hypercar limited-slip,
  NASCAR locked, Street open), váltási idő (0,05–0,12 mp) a JSON-ban és a
  C++ presetben. NASCAR Next Gen 5 fokozatos (korábbi terv 4-et írt, javítva).
- Gumi: relatív skála (1,0 = NASCAR), abszolút Chaos `FrictionMultiplier`
  = skála × 2,0. Kopással a tapadás `absz. × (1 − 0,25 × kopás)`
  (`GetGumiTapadasSzorzo()`), a kerékosztályra Blueprintből kötendő.
- **Nyomatékgörbe kötelező:** a MaxTorque csúcsérték. Lapos nyomatékkal a
  redline-on F1 1 257 kW, GT3 579 kW, Hypercar 895 kW, NASCAR 942 kW,
  Street 330 kW jönne ki — irreális. Editorban a TorqueCurve-t úgy kell
  beállítani (csúcs a MaxRPM 65–75%-ánál, redline felé letörve), hogy a
  mért csúcsteljesítmény a tábla célértéke körül legyen.

### Mi él hol (őszinte határ)

- **C++ közvetlenül alkalmazza:** EngineSetup MaxTorque/MaxRPM (AI
  skálázással), Mass, Drag/DownforceCoefficient, DRS aero-szorzók,
  ERS/nitro erő és energia, boxlimiter gázelvétel, gumi/üzemanyag/sérülés.
- **Blueprint/DataAsset (WheelClass/TransmissionSetup) feladata:** áttételek,
  differenciál, sebességfüggő MaxSteerAngle, MaxBrakeTorque/
  MaxHandBrakeTorque, FrictionMultiplier, SpringRate/DampingRatio, CoM.
  Ezek értékei a presetben/JSON-ban készen vannak, de a C++ nem írja felül
  a WheelClass CDO-kat futásidőben — editorban kell bekötni és mérni.
- Presetváltás BeginPlay után: a Chaos szimuláció újraépítése kellhet
  (új spawn / komponens-újraregisztrálás), editorban ellenőrizendő.

## DRS / ERS / nitro logika (C++)

- **DRS (csak F1):** nyitás csak ha a GameMode engedélyezte (zóna +
  ≤1 mp / 100 m autó elöl, első körben nincs), sebesség ≥120 km/h, nincs
  fékezés. Nyitva drag ×0,55, downforce ×0,60. Automatikus zárás:
  fékezés >0,05, kormányzás >0,35, sebesség <120 km/h, engedély megszűnése.
  AI egyenesben nyitja (gáz >0,8, kormány <0,1).
- **ERS (F1 120 kW/4 MJ, Hypercar 200 kW/3 MJ):** teljesítmény-alapú erő
  `F = P/v` plafonnal (F1: 100 km/h-nál 4 320 N, 200-nál 2 160 N,
  300-nál 1 440 N; plafon 7 000/8 000 N). Kisütés csak gáz >0,2 és
  >30 km/h felett; teljes töltés F1 33,3 mp, Hypercar 15 mp. Rekuperáció
  fékezéskor (F1 120 kW, Hypercar 150 kW, fékállással arányos).
- **Nitro (csak Street):** 110 kW, 0,44 MJ egyenérték = 4 mp teljes
  töltésről, csak gáz >0,5 és >20 km/h; visszatöltés ~33 mp alatt.
  AI egyenesben használja.
- **Egységjavítás:** az UE/Chaos erőegysége kg·cm/s², 1 N = 100 egység.
  A korábbi fix 6 000/9 000 érték így csak 60/90 N volt (hatástalan);
  most Newton × 100 megy az `AddForce`-ba. Editorban gyorsulásméréssel
  igazolandó.
- **Boxlimiter:** `SetBoxLimiterAktiv()`; aktív állapotban a limitersebesség
  (F1 80, többi 60 km/h) felett a gáz 0.

## AI Max Torque / RPM hangolás (tananyag alapján)

A videó módszere: az AI sebességét a Vehicle Movement Component
Max Torque / Max RPM csökkentésével korlátozzuk (sablonautón 500 Nm /
3 500 RPM, alapgáz 0,5). Abszolút értékben ez F1-en (15 000 RPM) értelmetlen,
ezért APEX-ben relatív skálázás él (`SzamolAIHangolas`, csak AI autóra,
játékosautóra a kód nem engedi):

| Ügyesség | MaxTorque × | MaxRPM × | Gázplafon | Példa GT3 (650 Nm / 8 500) | Példa F1 (800 / 15 000) |
|---|---|---|---|---|---|
| 0,00 | 0,720 | 0,800 | 0,500 | 468 Nm / 6 800 | 576 Nm / 12 000 |
| 0,50 | 0,860 | 0,900 | 0,750 | 559 Nm / 7 650 | 688 Nm / 13 500 |
| 0,85 (alap) | 0,958 | 0,970 | 0,925 | 623 Nm / 8 245 | 766 Nm / 14 550 |
| 1,00 | 1,000 | 1,000 | 1,000 | 650 Nm / 8 500 | 800 Nm / 15 000 |

Képlet: nyomaték ×(0,72+0,28u), RPM ×(0,80+0,20u), gázplafon 0,5+0,5u.
A tananyag abszolút tesztmódja külön elérhető (`AlkalmazTananyagAITeszt`:
min(preset, 500 Nm) / min(preset, 3 500 RPM), gázplafon 0,5) — csak
sablon/utcai tesztelésre. Az AI vezérlő possesskor alkalmazza a hangolást,
a gázplafont minden tickben érvényesíti; osztályváltás után is megmarad.
AI pályakövetés: sebességfüggő lookahead 500 cm alap + 18 cm/km/h, max.
4 500 cm; görbület-alapú célsebesség `v = sqrt(mu·g·radius_m)`;
racing line offset, előzés/ütközés-elkerülés.
Felület: Singapore nedves tapadás 0,82 (AI gázplafon 0,88, spray kötelező),
Qiddiya nedves 0,85 (0,90), Miami/Suzuka száraz 1,0.

## Geometria: ≥2M tri/autó cél vs jelenlegi állomány (őszinte hiány)

Forrás: `AssetPipeline/cars_manifest.json` (mért, 2026-12-19), 78 egyedi autó.

| Kategória → osztály | Autó | Tri medián | Medián a 2M cél %-ában | Szorzó a célhoz | Tri max |
|---|---:|---:|---:|---:|---:|
| F1 → F1 | 10 | 239 260 | 12,0% | 8,36× | 252 402 |
| Formula → F1 preset | 8 | 239 989 | 12,0% | 8,33× | 248 388 |
| GT3 → GT3 | 20 | 239 979 | 12,0% | 8,33× | 687 248 |
| Hypercar → Hypercar | 12 | 240 557 | 12,0% | 8,31× | 257 889 |
| NASCAR → NASCAR | 6 | 239 948 | 12,0% | 8,34× | 267 566 |
| Utcai → Street | 22 | 230 206 | 11,5% | 8,69× | 289 109 |
| **Összes** | **78** | **239 931** | **12,0%** | **8,34×** | **687 248** |

- **0/78 autó éri el a ≥2M tri forrást.** A legjobb is csak 687 248 tri
  (GT3 `audi-r8-lms-gt3`, a cél 34,4%-a); a második 298 794.
- Medián autónként **1 760 069 tri hiányzik**; a teljes 78 autós állomány
  17,9M tri a 156M célhoz képest (**138,1M tri hiány**). A ~240k-s plafon
  minden kategóriában azonos = korábbi decimate/optimalizálás nyoma,
  nem az eredeti forrás felbontása.
- 20 autós mezőny forrás-tri: mediánnal ~4,8M, 2M/autóval 40M. Nanite
  mellett a renderelt tri ennél jóval kevesebb, de a forráscél így is
  csak decimálatlan, licencelt eredetik újrabeszerzésével érhető el;
  subdivision/remesh + detail-normal nem valódi geometria, külön jelölendő.
- Méretbecslés azonos bytes/tri sűrűséggel (~14 B/tri): ~28 MB/autó
  GLB-egyenérték 2M trinél, 78 autóra ~2,2 GB — textúrákkal együtt a
  10 GB feletti végső játékcél reális, a jelenlegi 239,65 MB-os
  autóállomány viszont nagyságrenddel alatta van.

## Ellenőrzési kapu editorban

Osztályonként: 0–100 km/h, végsebesség (cél a táblában), fékút
200→0 km/h, csúcsteljesítmény nyomatékgörbével, DRS nyit/zár feltételek,
ERS/nitro gyorsuláshatás (erőegység-igazolás), AI ügyesség 0/0,5/0,85/1,0
köridő-szórás mind a 4 pályán (előbb throttle 0,5 tananyag-teszt, majd
görbület-alapú fék/gáz), boxkiállás limiterrel, 20 autós mezőny FPS
chase+cockpit, forrás- és renderelt tri külön rögzítve.
