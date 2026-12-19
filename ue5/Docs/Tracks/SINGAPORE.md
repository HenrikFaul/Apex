# Singapore — Marina Bay éjszaka, UE5 pályaépítési terv

Referencia-szint László szerint: Marina Bay éjszaka, fotorealisztikus
cinematic, magyar HUD. Adat: `Tracks/singapore_spline.json`,
landmark-adat: `Tracks/landmarks.json` (`singapore` kulcs).
Közös preset: `00_KOZOS_PRESET_NANITE_LUMEN_VSM_WP.md`.

## Adatok (mért)

- 4 940 m, 19 kanyar (forrás), 11 m széles, 12 kontrollpont →
  198 spline-pont (24,95 m lépés), 10 checkpoint (~494 m-enként).
- Befoglaló 1 268×1 682 m, Z 0–4,0 m (sík, modellezett).
- Rajtrács: 12 autó, 12–56 m a rajtvonal mögött, ±2,75 m oldal,
  min. autótávolság 6,80 m. Boxutca: bal oldal, −11,5 m eltolás,
  33 pont, 780,4 m poligonhossz a 100 m-es rámpákkal, 12 box.
- **Javítva (2026-12-19, adatból):** legkisebb sugár 92,8 →
  **59,7 m @2 545 m** (becsült min. kanyarsebesség ~110 km/h)
  a cp2 és cp6 kontrollpont −0,35 faktorú kifelé élesítésével
  (79,5–79,5 m elmozdulás, naplózva a JSON-ban). Max.
  irányváltozás 23,9°/25 m — ez a ≤60 m sugarú ív matematikai
  velejárója 25 m-es mintán, nem ívtörés (delta 10,1°, kapu
  ≤14°). További finomítás UE-ben: 12 → 50–60 Landscape Spline
  pont, valós hajtű/sikán referencia alapján.

## Level / World Partition

- `L_Singapore` Open World, GameMode Override APEX verseny,
  PlayerStart = `starting_grid[0]`.
- World Partition Cell Size 12 800 cm, Loading Range 51 200 cm,
  `DL_City` külön a felhőkarcoló-tömböknek, `DL_NightFX` a
  lézer/tűzijáték/szökőkút rétegnek. HLOD proxy 800 m-en túl.
- Landscape 3×3 km lapos háttér/vízpart, Raise/Lower Terrain ki;
  útmesh sík városi alapra ül, betonfal + kerítés mindkét oldalon
  végig (instanced 2 m-es elem, Nanite), kifutó csak festett sáv.

## Út / anyag / fény

- Nedves aszfalt legerősebb fokozat: Roughness 0,15–0,28, tócsa
  0,05, Clear Coat 0,4; városi útfestés (sáv, zebra) decalokkal a
  versenypálya-festés alatt; csatornafedél/javítás normal-decal.
- Reflektorok 40–50 m-enként, valós SpotLight ~45 db hideg fehér,
  többi emissive + Lumen (`MaxRoughnessToTrace=0,4`); VSM
  `MaxPhysicalPages=6144` cinematic presetben.
- Fog Density 0,012–0,015 párás trópusi éjszaka, erős volumetrikus
  a reflektoroknál; `NS_TireSpray` kötelező, tapadásfaktor 0,82
  (`Tracks/chaos_vehicles_preset.json`).

## Landmarkok (horgony = tervezett spline-távolság, nem felmérés)

| Landmark | Horgony | Méret (m) | Forrás-tris költségvetés | Építés |
|---|---|---|---|---|
| Hajó-torony (3 torony + hajótest) | 600 m | 340×60×200 | 18M | Nanite, ablak-emissive, tetőmedence fénycsík, HLOD |
| Szuperfák (12–18 db) | 1 500 m | 120×120×50 | 9M | 25/35/50 m változat, korona színciklus 20 mp |
| Lótusz épület | 900 m | 90×90×60 | 6M | 10 szirom, fehér anyag, emissive él |
| Flyer óriáskerék | 2 600 m | 150×30×165 | 8M | 28 kapszula, 1 fordulat/5 perc |
| **Öböl szökőkút** | 1 100 m | 160×40×35 | 0,5M + Niagara | `NS_Fountain` 3 sugársor, LED-megvilágítás, célkor szinkron |
| Tüskés kupolák | 3 200 m | 120×80×30 | 5M | 2 kupola, instanced tüskék |
| Felhőkarcoló-tömbök | körben | — | 120M | tömbönként Nanite, ablak-emissive, HLOD |

Összes landmark-forrásköltségvetés: **166,5M háromszög** (könyvtár-cél;
renderelt/frame külön mérendő RTX-en). Öböl vízfelület tükröződő,
hajók instanced, híd a pálya fölött a Z-profil hídszakaszánál.
Checkpoint-kapuk látható LED-kapuk magyar felirattal (nem rejtett).
Tűzijáték az öböl fölött célkor, lézer a hajó-tetőről/szuperfákról
(8 nyaláb). Pálma 100 db/km², városi fa 60 db/km², lelátó
3 000–5 000 fő.

## Screenshot-kapuk

Chase + cockpit: (1) célegyenes hajó-torony háttérrel, (2) szuperfák
belső ív nedves tükröződéssel, (3) szökőkút/öböl szakasz spray-vel,
(4) Flyer alatti egyenes. Pontozás: növényzet, fény/árnyék, anyag,
mezőny/kamera, HUD, geometria — külön-külön, nem összesítve.
