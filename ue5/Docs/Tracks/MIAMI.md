# Miami — GT3 aranyóra, stadion, marina, UE5 pályaépítési terv

Referencia-szint: Miami GT3 cinematic, magyar HUD. Terv-napszak
aranyóra (forrásban nappal — HUD/menü: „Miami — Aranyóra”).
Adat: `Tracks/miami_spline.json`, landmark: `Tracks/landmarks.json`
(`miami` kulcs).

## Adatok (mért)

- 5 412 m, 19 kanyar (forrás), 11 m széles, 16 kontrollpont →
  216 spline-pont (25,06 m), 11 checkpoint (492 m-enként).
- Befoglaló 1 478×1 693 m, Z 0–6,2 m (felüljáró/rámpa jelleg,
  modellezett).
- Rajtrács 12 autó (12–56 m, ±2,75 m, min. távolság 6,78 m).
  Boxutca jobb oldal +11,5 m, 33 pont, 766,9 m rámpákkal, 12 box.
- **Javítva (2026-12-19, adatból):** a 4 pálya legsúlyosabb
  hibája, a rajt előtti ívtörés 49,4°/25 m @5 387 m (delta
  26,1°) a cp0 (+0,035, −0,030) eltolásával (109,4 m, naplózva
  a JSON-ban) **21,3°/25 m @5 262 m**-re csökkent, delta
  **12,4°** (kapu ≤14°), az ív ~200 m-en oszlik el
  (21,3/20,3/19,3/20,0° egymást követő lépésekben). Legkisebb
  sugár 29,1 → **67,3 m** (~117 km/h becsült min. sebesség):
  a korábbi „szűk szakasz” maga az ívtörés volt, nem hajtű;
  valós szűk kanyar UE-ben kézzel alakítandó. Hosszhiba
  −0,030%, rajtrács min. 6,80 m, boxutca 768,6 m.

## Level / World Partition

- `L_Miami` Open World. Cell Size 12 800 cm, Loading Range
  51 200 cm. Landscape 3,5×3,5 km lapos, Raise/Lower Terrain ki;
  0–6 m Z-profil hídmeshként (pillér + korlát), nem terepformálás.
- Utcai jelleg: betonfal + kerítés, festett kifutó türkiz/rózsaszín
  pasztellben, kerékvető türkiz-fehér.

## Út / anyag / fény

- Száraz aszfalt aranyórában: Roughness 0,5–0,65, Directional
  Light Elevation 10–14°, azimut célegyenessel szemben-lateral
  (ellenfény/lens flare jelleg hosszú egyeneseken), Sky Atmosphere
  + Volumetric Cloud kevés felhővel, VSM Clipmap 6 szint.
- Lumen Final Gather Quality 1,5 (meleg visszapattanás pasztell
  falakról). Fog Density 0,005 meleg narancs. Tapadásfaktor 1,0.
- Épületek világos vakolat/pasztell, üveg nap-tükröződéssel.
  Checkpoint LED-keret nappali láthatóságra erősített emissive-val.
  Tűzijáték csak célkor rövid sorozat stadion fölött, konfetti
  dobogónál; lézer aranyórában nem domináns.

## Landmarkok

| Landmark | Horgony | Méret (m) | Forrás-tris | Építés |
|---|---|---|---|---|
| Stadion íves tetőnyílással | 1 200 m | 320×260×55 | 45M | pálya körbeveszi, 5 000 fő, LED-sáv magyar felirattal, HLOD |
| Marina jachtokkal | 2 400 m | 300×180×25 | 35M | 15–25 jacht 3 változatban, móló, pálmasor, aranyóra-víztükröződés |
| Art-deco negyed | 3 600 m | 500×80×45 | 50M | pasztell homlokzat, neoncsík, generikus felirat védjegy nélkül |
| Pálmasorok | végig | — | 30M | PCG 150 db/km², legsűrűbb a 4 pálya közül |
| Skyline + tenger | körben | 3,5×3,5 km | 80M | HLOD impostor, napkorong tenger felől |

Összes landmark-forrásköltségvetés: **240M háromszög**.
Sövény/virágágy 2 000 instance/cella sétányokon, floridai
csatorna/híd egy szakaszon.

## Screenshot-kapuk

(1) Stadion körüli lassú szekvencia GT3 mezőnnyel, (2) marina
belső ív jachtokkal ellenfényben, (3) art-deco egyenes neonnal
aranyóra végén, (4) célegyenes naplementével. Pontozás a
quality gate 6 pontja szerint; az ívtörés adatjavítása megtörtént
(21,3°/25 m, delta 12,4°), greybox-kapu adható.
