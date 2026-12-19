# Suzuka — naplemente, sakura, nyolcas, UE5 pályaépítési terv

Referencia-szint: Suzuka naplemente sakurával, fotorealisztikus
cinematic, magyar HUD. Adat: `Tracks/suzuka_spline.json`,
landmark-adat: `Tracks/landmarks.json` (`suzuka` kulcs).

## Adatok (mért)

- 5 807 m, 18 kanyar (forrás), 13 m széles, 16 kontrollpont →
  232 spline-pont (25,03 m), 12 checkpoint (~484 m-enként).
- Befoglaló 1 094×1 864 m, Z 2–18,2 m (modellezett).
- Rajtrács 12 autó (12–56 m mögött, ±3,25 m, min. távolság
  7,63 m). Boxutca jobb oldal +12,5 m, 33 pont, 827,8 m
  rámpákkal, 12 box.
- **Nyolcas-keresztezés igazolva az adatban:** legközelebbi nem
  szomszédos szakasz 1 427 m és 4 806 m között, XY-távolság
  7,9 m, Z-különbség **10,2 m** — felüljáró építhető, min. 6,5 m
  szabad magasság teljesül a modellezett profilban.
- **Javítva (2026-12-19, adatból):** legkisebb sugár 85,5 →
  **61,4 m @1 427 m** (becsült min. kanyarsebesség ~112 km/h)
  a cp4 (−0,9 faktor, 135,0 m) és cp8 (−0,45, 67,5 m) kifelé
  élesítésével, naplózva a JSON-ban. Max. irányváltozás
  23,4°/25 m (a szűk ív velejárója), ívtörés-delta 9,0°.
  Degner/Casino Triangle pontos ívei és az Esses ritmusa
  továbbra is UE-ben, referencia alapján finomítandó
  (~64 Landscape Spline pont).
- Szektorhatárok (1 935,7 / 3 871,3 m) checkpointra esnek — a
  4 pálya közül egyedül itt (12 checkpoint osztható 3-mal).

## Level / World Partition

- `L_Suzuka` Open World. Cell Size 25 600 cm, Loading Range
  64 000 cm (nyolcas miatt távoli ág gyakran látszik), HLOD
  kötelező fákra/lelátókra/hegyháttérre.
- Landscape 3,5×3,5 km hullámzó, Raise/Lower Terrain be,
  Side Falloff 800–1 200 cm, kavicságy gyors kanyarok külső
  ívén (RVT festés), fűkifutó, gumifal 130R/Spoon külső ív.
- Felső ág hídmesh (pillér, korlát, kerítés, „APEX” decal),
  alsó ág Landscape Spline; AI-spline mindkét ágon folytonos,
  ütközés-ellenőrzés a 10,0 m Z-különbséggel.

## Út / anyag / fény

- Száraz aszfalt aranyórában: Roughness 0,52–0,68, kopott
  versenyív-maszk, kerékvető piros-fehér, világos kavicsanyag
  Nanite scatter kövekkel a szélben.
- Napállás Elevation 8–12°, azimut úgy, hogy Esses és célegyenes
  ellenfényt kapjon; hosszú VSM-árnyék fákról. Fog Density 0,006
  rózsaszín-narancs inscattering (sakura + naplemente).
- Tapadásfaktor 1,0; `NS_Dust` padkáról, `NS_Petals` sziromhullás.

## Landmarkok

| Landmark | Horgony | Méret (m) | Forrás-tris | Építés |
|---|---|---|---|---|
| Óriáskerék | 400 m | 100×25×100 | 6M | kapszulák, 1 fordulat/5 perc, emissive küllőcsík |
| Sakura fasorok | 800 m-től | 1 200×200×12 sáv | 40M | PCG 250–450 db/km², ~30% sakura, alfa-lomb, `NS_Petals` 200–400 részecske |
| Nyolcas felüljáró | 1 377 / 4 631 m | 220×16×10 | 4M | hídmesh, pontos collision, `DL_Track` |
| Esses lelátók | 1 000 m | 300×40×25 | 8M | 3 000–4 000 fő instanced, zászlóanimáció |
| Hegyháttér + rizsföldek | körben | 3,5×3,5 km | 60M | Landscape + HLOD impostor |

Összes landmark-forrásköltségvetés: **118M háromszög**.
Vidámpark-elemek generikus sziluettként az óriáskerék körül.
Checkpoint-kapuk diszkrét keret, rejtett opcióval (állandó pálya
jellege). Tűzijáték visszafogott, csak célkor az óriáskerék mögött;
fő effekt a sziromhullás és a por. Foliage Nanite WPO szél csak
200 m-en belül.

## Screenshot-kapuk

(1) Esses sakurával ellenfényben, (2) felüljáró alul/felül ág
együtt, (3) célegyenes óriáskerékkel naplementében, (4) 130R
gumifal/kavicságy. Pontozás a quality gate 6 pontja szerint.
