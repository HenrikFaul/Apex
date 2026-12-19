# Qiddiya Speed Park — éjszaka, sziklafal, Blade, UE5 pályaépítési terv

Referencia-szint: Qiddiya Speed Park cinematic éjszaka, magyar HUD.
Adat: `Tracks/qiddiya_spline.json`, landmark: `Tracks/landmarks.json`
(`qiddiya` kulcs). **Rippelt Qiddiya EGO/Asphalt asset kizárva** —
minden elem saját/licencelt, generikus megformálásban.

## Adatok (mért)

- 7 200 m (leghosszabb a 4 közül), 21 kanyar (forrás), 14 m
  széles, 16 kontrollpont → 288 spline-pont (25,0 m),
  14 checkpoint (~514 m-enként).
- Befoglaló 1 654×2 400 m, Z 0–45,3 m (Blade emelt szakasz,
  modellezett, nem mért).
- Rajtrács 12 autó (12–56 m, ±3,5 m, min. távolság 7,21 m).
  Boxutca jobb oldal +13,0 m, 33 pont, 765,7 m rámpákkal, 12 box.
- **Javítva (2026-12-19, adatból):** a rajt előtti ívtörés
  34,0°/25 m volt (ívtörés-delta 17,1°). A cp0 kontrollpont
  (+0,025, −0,025) normalizált eltolásával (103,3 m, naplózva a
  JSON `control_point_adjustments` mezőjében) az ív ~200 m-re
  oszlik: max. irányváltozás **18,5°/25 m @7 175 m**, delta
  **7,9°** (kapu ≤14°). Mellékhatás: legkisebb sugár
  42,2 → **77,4 m** (~125 km/h becsült min. sebesség) — a
  greyboxban most nincs valódi szűk kanyar; a Blade szűk íveit
  UE-ben, referencia alapján kell kézzel behúzni (finer spline-
  mintavétellel, mert 25 m-en a ≤60 m sugár ≥23,9°/25 m).
  Rajtrács min. távolság 7,62 m, boxutca 766,2 m.

## Level / World Partition

- `L_Qiddiya` Open World (alapértelmezett indulópálya az INI-ben).
  Cell Size 25 600 cm, Loading Range 76 800 cm (hosszú egyenesek,
  sziklafal látótáv), HLOD kötelező sziklafalra/stadionra.
- Landscape 4×4 km sivatagi fennsík; nyugati/északi oldalon
  sziklafal: sculpt + Nanite szikladarabok 4K–8K textúrával,
  RVT blend. Side Falloff sziklaoldalban 1 500 cm, fennsíkon 600 cm.
- Blade-szakasz (Z 38–45 m): emelt hídmesh spline mentén sütve,
  pillér 40 m-enként, LED-oldalfal animált színátmenettel;
  `End` snap tilos, Z a JSON-ból. Alatta átvezetett szakasz/
  vízpark — magassági ütközés ellenőrzendő.

## Út / anyag / fény

- Széles aszfalt nedves éjszakai Instance: Roughness 0,2–0,3,
  tócsa 0,05, Clear Coat 0,35; kerékvető türkiz/lila LED-szegély
  emissive csíkkal külső íveken (cinematic döntés).
- Reflektor íves oszlopokon 60 m-enként váltott oldalon, valós
  SpotLight minden 3. oszlopon (~35 db), többi emissive + Lumen.
  Lumen Final Gather Quality 2,0 cinematic presetben.
- Fog Density 0,01 mély lila-kék, volumetrikus a reflektor-
  kúpokhoz/lézerekhez. Tapadásfaktor 0,85, `NS_TireSpray`.

## Landmarkok

| Landmark | Horgony | Méret (m) | Forrás-tris | Építés |
|---|---|---|---|---|
| Sziklafal fényvetítéssel | 3 000 m | 500×80×180 | 150M | `M_CliffProjection` animált mintázat, célkor villanás-szinkron |
| Blade-gyűrű | 1 800 m | 180×180×60 | 10M | emissive gyűrű + `NS_LaserShow` 12 nyaláb |
| Hullámvasút | 4 200 m | 600×200×120 | 25M | sín spline-mesh, 2 szerelvény, pálya fölött ≥8 m |
| Vízpark | 5 200 m | 350×250×40 | 30M | medence Roughness 0,03, csúszdák, pálma-oázis 120 db/km² |
| LED-tetős stadion | 200 m | 280×220×60 | 40M | animált LED magyar felirattal, 4 000–6 000 fő |

Összes landmark-forrásköltségvetés: **255M háromszög** (legnagyobb
a 4 pálya közül, a sziklafal miatt). Háttér: dűnék, távoli
városfény-derengés fogszínben, csillagos ég + hold. Sziklatörmelék
500 db/km², sivatagi cserje ~1 000 instance/cella. Tűzijáték
stadion és Blade fölött rajt/célkor.

## Screenshot-kapuk

(1) Blade emelt kanyar gyűrűvel, (2) sziklafal vetítés
célegyenesből, (3) stadion LED-tető rajtkor, (4) vízpark/hullámvasút
áthaladás. Pontozás a quality gate 6 pontja szerint.
