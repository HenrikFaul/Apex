# APEX UE5 — Közös pályapreset: Nanite / Lumen / VSM / World Partition

> Dátum: 2026-12-19. Alap: `Tracks/PALYAEPITES.md` (520 sor, meglévő terv),
> `Config/DefaultEngine.ini`, tananyag (`apex-assets/ue5-course/TANANYAG.md`),
> skill (`custom-skills/ue5-racing-game/SKILL.md`),
> GEOMETRY_BUDGET.md + VISUAL_QUALITY_GATE.md.
> **Őszinte korlát:** UE5 editor Linux VM-ben, GPU nélkül nem fut. Minden
> érték kiinduló preset László Windows/RTX gépére (RTX 5060 Ti 16 GB,
> 64 GB RAM a README szerint); FPS, renderelt háromszög és képminőség
> csak ott mérhető. Placeholder nem jelenthető késznek.

## 1. Pályánkénti kiinduló adatok (mért JSON-ból)

| Pálya | Hossz | Szélesség | Kontroll / spline pont | Checkpoint | Befoglaló (m) | Z (m) | Napszak-terv |
|---|---|---|---|---|---|---|---|
| Qiddiya | 7 200 m | 14 m | 16 / 288 | 14 | 1 654×2 400 | 0–45,3 | éjszaka, nedves |
| Singapore | 4 940 m | 11 m | 12 / 198 | 10 | 1 268×1 682 | 0–4,0 | éjszaka, nedves |
| Miami | 5 412 m | 11 m | 16 / 216 | 11 | 1 478×1 693 | 0–6,2 | aranyóra, száraz |
| Suzuka | 5 807 m | 13 m | 16 / 232 | 12 | 1 094×1 864 | 2–18,2 | aranyóra, száraz |

Spline-hossz hiba mind a 4 pályán <0,04% (poligonális visszaellenőrzés
a 2026-12-19-i adatjavítás után: Qiddiya −0,017%, Singapore −0,033%,
Miami −0,030%, Suzuka −0,026%). Gépi preset: `Tracks/track_presets.json`.
Részletek: `ADATELLENORZES_2026-12-19.md`, gépi eredmény:
`Tracks/track_validation.json` (`Tracks/validate_tracks.py`).

## 2. Project Settings / DefaultEngine.ini — már meglévő + bővítés

Már az INI-ben van: Lumen GI+Reflections (`r.DynamicGlobalIlluminationMethod=1`,
`r.ReflectionMethod=1`), mesh distance field, `r.Nanite.ProjectEnabled=True`,
VSM (`r.Shadow.Virtual.Enable=1`), ray tracing opciók, volumetrikus köd,
virtual texturing, DX12, magyar culture, Chaos substepping (6 substep,
0,016667 s). Első editor-megnyitáskor ellenőrizendő, hogy a Project
Settings felülírta-e őket (az INI kommentje is jelzi).

Bővítendő konzol-/preset-értékek (Scalability / Device Profile, pályánként
finomítva, FPS-mérés után):

| Beállítás | Cinematic | Quality | Performance | Megjegyzés |
|---|---|---|---|---|
| `r.Nanite.MaxPixelsPerEdge` | 1,0 | 1,0 | 2,0 | forrás ≥2M/autó, pálya milliárdos könyvtár |
| `r.Lumen.Reflections.MaxRoughnessToTrace` | 0,4 | 0,4 | 0,25 | nedves aszfalt (Singapore/Qiddiya) |
| Lumen Final Gather Quality | 2,0 | 1,0–1,5 | 0,5 | Miami 1,5 (pasztell visszapattanás) |
| `r.LumenScene.SurfaceCache.CardTexelDensityScale` | 100 | 100 | 50 | éjszakai emissive |
| `r.Shadow.Virtual.MaxPhysicalPages` | 6 144 | 4 096 | 2 048 | Singapore reflektorárnyék miatt magasabb |
| VSM Clipmap szint | 6 | 6 | 4 | aranyóra hosszú árnyék |
| Anti-aliasing | TSR Quality, Screen % 100 | TSR 100 | TSR 75–85 | `r.AntiAliasingMethod=4` |
| `r.VolumetricFog.GridPixelSize` / GridSizeZ | 8 / 128 | 8 / 128 | 16 / 64 | lézer/reflektorkúp |
| `r.Streaming.PoolSize` | 8 192 | 6 000 | 4 096 | 16 GB VRAM-hoz; méret nem korlát, VRAM igen |
| `r.ViewDistanceScale` | 1,2 | 1,0 | 0,8 | Qiddiya sziklafal látótáv |

Szabály (GEOMETRY_BUDGET): forrás-háromszög és renderelt
háromszög/frame mindig külön jelentve. A landmark-forrásköltségvetés
`Tracks/landmarks.json`-ban van pályánként; ez a könyvtár-cél, nem
az, amit a GPU egy frame-ben kirajzol (Nanite cluster-LOD + HLOD +
World Partition streaming dönt).

## 3. World Partition pályánként

| Pálya | Cell Size | Loading Range | Landscape | Data Layer hangsúly |
|---|---|---|---|---|
| Qiddiya | 25 600 cm (256 m) | 76 800 cm | 4×4 km | DL_Landmarks (szikla/stadion HLOD), DL_NightFX |
| Singapore | 12 800 cm (128 m) | 51 200 cm | 3×3 km lapos | DL_City külön felhőkarcoló-réteg, DL_NightFX |
| Miami | 12 800 cm | 51 200 cm | 3,5×3,5 km lapos | DL_City art-deco, DL_Nature pálma |
| Suzuka | 25 600 cm | 64 000 cm | 3,5×3,5 km hullámzó | DL_Nature sakura/fa HLOD, nyolcas miatt távoli ág is látszik |

Közös rétegek: `DL_Track` (út, fal, kapu), `DL_Landmarks`,
`DL_City`/`DL_Nature`, `DL_Crowd`, `DL_NightFX`. A tananyag videója
kis pályán kikapcsolja a streaminget; APEX-méretben ez tudatos eltérés:
streaming marad, cellaméret + HLOD kezeli a terhelést.
HLOD: Nanite proxy / merged simplification távoli városra, sziklára,
fákra, lelátóra; HLOD proxy 800 m-en túl városi tömbökre.

## 4. Útmesh és anyag (közös rendszer — VISUAL_QUALITY_GATE 1–3. pont)

- Játékfelület: Spline Mesh 10 m-es szegmens (`SM_RoadSegment_10m`),
  aszfalt + kerékvető + padka egy meshben, külön anyaghelyekkel.
- Build-változat: 250 m-es darabokban statikus meshbe sütve, Nanite
  engedélyezve, egyszerűsített collision; World Partition cellánként
  streamelhető. Szerkesztéshez a Spline Mesh változat marad.
- `M_Asphalt_Master` 4K PBR, Material Instance pályánként:
  száraz Roughness 0,5–0,68; nedves 0,15–0,32, tócsa 0,05,
  Clear Coat 0,35–0,4. Gumilerakódás-maszk a versenyíven, RVT blend.
- Landscape Spline: Width = pályaszélesség + 2×2 m padka, Side Falloff
  600–1 500 cm, zárt hurok, külön `Layer Splines` réteg. Emelt
  szakaszokon (Blade, felüljáró, hidak) nincs `End` snap, Z a JSON-ból.
- Növényzet: PCG spline-távolság maszkkal (pályától ≥8–15 m), Nanite
  foliage, alfa-kártyás rétegzett lomb (nem gömb/kúp — quality gate
  1. pont), WPO szél csak közeli cellákban (Suzuka 200 m-en belül).

## 5. Fény / köd / Niagara (közös)

- Éjszaka (Singapore, Qiddiya): holdfény 0,3–0,8 lux jelleg +
  reflektorok; valós Spot/PointLight csak kulcspontokon (max. ~40–60
  db/pálya), a többi emissive + Lumen. Fog Density 0,01–0,015.
- Aranyóra (Miami, Suzuka): Directional Light Elevation 8–14°,
  3 200–3 800 K jelleg, Sky Atmosphere + Volumetric Cloud, hosszú
  VSM-árnyék, Fog Density 0,004–0,008 meleg inscattering.
- Niagara (GPU, eseményvezérelt, magyar HUD-eseményekhez kötve):
  `NS_Fireworks` (800–2 000 részecske/robbanás, max. 4 egyidejű),
  `NS_LaserShow` (8–16 nyaláb), `NS_TireSpray`/`NS_Dust`, `NS_Sparks`,
  `NS_Confetti`, `NS_Petals` (Suzuka), `NS_Fountain` (Singapore).

## 6. HUD / versenylogika kapcsolódás

Magyar HUD: pozíció spline-távolságból, szektoridő a
`sector_boundaries` alapján, checkpoint-sorrend, boxkiállás a
`pit_lane` spline-ra váltó AI-állapottal, DRS-zóna `radius_m > 400 m`
szakaszokon. Rajtvisszaszámlálás 5 mp (tananyag), checkpoint-kapu
pályafüggően rejtett vagy LED-kapu magyar felirattal.

## 7. Építési sorrend és kapuk (mind a 4 pálya)

1. Adatimport JSON-ból → kapu: hossz ±1%, AI tesztkör.
2. Greybox (Landscape Spline + útmesh + fal + landmark-proxy) →
   kapu: felülnézet vs. referencia, vezethetőség.
3. Anyag/fény preset → kapu: screenshot előtte/utána, pontozás
   (növényzet, fény/árnyék, anyag, mezőny/kamera, HUD, geometria).
4. Landmark + foliage + közönség, HLOD → kapu: FPS valódi GPU-n,
   forrás- vs. renderelt háromszög, streaming teszt teljes körön.
5. FX + HUD → kapu: teljes verseny 12 autóval, boxkiállással.

Csak licencelt/saját asset (GLB/FBX/OBJ/KN5, Fab/Bridge). Rippelt
Asphalt/Sochi/Qiddiya EGO asset, védjegyes logó és csapatfestés
kizárva; landmarkok felismerhető, de generikus megformálásban.
