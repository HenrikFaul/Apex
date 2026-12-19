# APEX UE5 — Import ellenőrző lista autónként

Használat: autónként másold ki a blokkot (vagy vezess táblázatot a 78 autóról),
és csak akkor mehet éles mezőnybe, ha minden kötelező pont pipa.
Forrás: `cars_manifest.json`; folyamat: `ASSET_PIPELINE.md`; konverzió: `convert_glb_to_fbx.py`.

## Autó: ____________  Kategória: F1 / Formula / GT3 / Hypercar / NASCAR / Utcai
## Dátum: __________  Ellenőr: __________  Státusz: OK / NEEDS_REVIEW / ELUTASÍTVA

### 0. Licenc és forrás
- [ ] Licenc igazolt (Sketchfab/Fab/stb., licenctípus rögzítve); EA/Codemasters ERP mod **nem** szerepel
- [ ] Forrás GLB a manifestben szerepel (id, méret, tri egyezik)
- [ ] Forrás tri rögzítve: ______ (cél ≥2 000 000; alatta indoklás/újraforrás terve: ____________)

### 1. Konverzió (Blender headless)
- [ ] `convert_glb_to_fbx.py` lefutott, `conversion_report.json` státusz OK (vagy figyelmeztetés kezelve)
- [ ] Méret valós: hossz ______ m, szélesség ______ m, magasság ______ m (kategória ±2%)
- [ ] Orrirány UE5-ben +X, talaj Z=0, origin tengelytáv-középen
- [ ] Nincs negatív scale, normálok kifelé, sima árnyalás ép

### 2. Kerekek
- [ ] Négy külön mesh/bone pontos névvel: `Wheel_FL` `Wheel_FR` `Wheel_RL` `Wheel_RR`
- [ ] Bal/jobb helyes (vezetőülésből), első/hátsó nem felcserélve
- [ ] Kerék origin = kerékközép; sugár ______ cm, szélesség ______ cm (első/hátsó külön, ha eltér)
- [ ] Féknyereg külön (`Brake_FL`…), nem forog a kerékkel
- [ ] Kormányzásnál nem ütközik a kerékdobba (teljes lock, mindkét irány)

### 3. UE5 import
- [ ] `SM_<Auto>_Body` Nanite be, fallback 25%; kerekeken Nanite be
- [ ] Material slot sorrend: Paint / Carbon / Glass / Interior / Tire / Rim / Light
- [ ] Collision egyszerű (UCX doboz/hull), complex collision kikapcsolva
- [ ] LOD: Nanite mellett nincs kézi; fallback LOD a `*-lod` forrásból, screen size 1.0/0.35/0.12
- [ ] Distance Field generálva (Lumen), Virtual Texturing be

### 4. Anyagok és textúrák
- [ ] Paint clearcoat MI (ClearCoat 1,0, ClearCoatRoughness 0,05–0,12), szín/livery helyes
- [ ] Tire roughness 0,78–0,90, oldalfal-felirat olvasható, nem tükrözött
- [ ] Carbon weave normal, üveg átlátszóság, interior anyagok rendben
- [ ] Textúrák: karosszéria 4K BaseColor/Normal/ORM, BC7/BC5, sRGB csak BaseColor-on
- [ ] Nincs hamis felskálázás jelöletlenül; <4K forrásnál jelölés a manifestben

### 5. Chaos Vehicles setup (forrás: ApexVehiclePawn.cpp preset + chaos_vehicles_preset.json)
- [ ] `BP_<Auto>` az osztálypresetből (`DA_CarSetup_*`), tömeg ______ kg, MaxTorque ______ Nm, MaxRPM ______ (F1 800/15 000/798, GT3 650/8 500/1 300, Hypercar 900/9 500/1 030, NASCAR 1 000/9 000/1 500, Street 450/7 000/1 450; Formula → F1 preset)
- [ ] Nyomatékgörbe beállítva: mért csúcsteljesítmény ______ kW (cél F1 560+ERS, GT3 410, Hypercar 500 BoP, NASCAR 500, Street 260) — lapos nyomaték tilos
- [ ] Sebességváltó fokozatok/áttétel (F1 8, GT3 6, Hypercar 7, NASCAR 5 Next Gen, Street 6), hajtás/differenciál osztály szerint
- [ ] Gumi abszolút FrictionMultiplier (2,50/2,20/2,36/2,00/1,84), féknyomaték/kerék (4 200/3 200/3 800/2 800/2 200 Nm), kormányzási szög lassú/gyors, felfüggesztés (180/120/140/90/70 kN/m) beállítva
- [ ] Aero: drag/downforce osztály szerint; DRS csak F1 (zóna+1 s, ≥120 km/h, fékre zár), ERS F1 120 kW/4 MJ / Hypercar 200 kW/3 MJ, nitro csak Street 110 kW — működés mérve
- [ ] ABS/TC osztály szerint (F1/NASCAR: nincs; GT3/Hypercar/utcai: van), boxlimiter (F1 80, többi 60 km/h) működik
- [ ] AI hangolás külön: ügyesség szerinti MaxTorque/MaxRPM skálázás (0,85: ×0,958/×0,97, gázplafon 0,925); játékosautó nem korlátozott; 500 Nm/3 500 RPM csak tananyag-teszt

### 6. Teszt valódi GPU-n (László RTX gépe)
- [ ] Tesztkör: gyorsulás, fékezés, kanyar, kerékvető, ütközés — nincs beragadás/felborulás alaphelyzetben
- [ ] Végsebesség ______ km/h (cél osztály szerint), 0–100 ______ s
- [ ] FPS chase nézetben, 20 autós mezőnnyel: ______ (cél 60+)
- [ ] Renderelt tri rögzítve külön a forrás tritól: ______
- [ ] Screenshot: chase / cockpit / garázs (HDRI IBL) — vizuális kapu: ____ / 10
- [ ] Hang: motor RPM-követés, gumi, szél (MetaSounds) — vagy külön feladatba téve

### 7. Lezárás
- [ ] Manifest frissítve (státusz, tri, FPS, screenshot útvonal)
- [ ] Git commit (UE5 projekt) + változásleírás
- [ ] Ismert hibák feljegyezve: ____________________________________________

---

## Haladás összesítő (78 autó)

| Kategória | Összes | OK | NEEDS_REVIEW | Hátralévő |
|---|---:|---:|---:|---:|
| F1 | 10 | 0 | 0 | 10 |
| Formula | 8 | 0 | 0 | 8 |
| GT3 | 20 | 0 | 0 | 20 |
| Hypercar | 12 | 0 | 0 | 12 |
| NASCAR | 6 | 0 | 0 | 6 |
| Utcai | 22 | 0 | 0 | 22 |
| **Összes** | **78** | **0** | **0** | **78** |

Javasolt sorrend: 1 referenciaautó osztályonként (6 autó) végig a teljes láncon,
utána tömeges konverzió+import scripttel, osztályonként mezőnyteszt.
Referencia-javaslat a manifest alapján (legnagyobb tri osztályonként):
F1 `2001-minardi-ps01` (252 402), Formula `formula-e-gen4` (248 388),
GT3 `audi-r8-lms-gt3` (687 248), Hypercar `peugeot-9x8` (257 889),
NASCAR `nascar-camry` (267 566), Utcai `bugatti-chiron-pursport` (289 109).
