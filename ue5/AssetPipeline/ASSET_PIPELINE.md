# APEX Motorsport UE5 — Asset Pipeline (4. csomag)

> Cél: a meglévő 78 GLB autóból UE5 (5.6+, Chaos Vehicles, Nanite/Lumen) járművek,
> ismételhető, ellenőrzött folyamattal László Windows/RTX gépén.
> Szabály: **csak licencelt asset**. EA/Codemasters ERP mod nem köthető be.
> Forrás-triangulum és renderelt háromszög külön jelentendő; cél forrás ≥2M tri/autó.

## 0. Kiinduló állapot (2026-12-19, mért)

| Kategória | Egyedi autó | Összméret | Tri medián | Tri min–max |
|---|---:|---:|---:|---:|
| F1 | 10 | 33,52 MB | 239 260 | 113 110–252 402 |
| Formula | 8 | 17,13 MB | 239 989 | 200 501–248 388 |
| GT3 | 20 | 79,41 MB | 239 979 | 173 522–687 248 |
| Hypercar | 12 | 37,48 MB | 240 557 | 130 105–257 889 |
| NASCAR | 6 | 18,00 MB | 239 948 | 137 745–267 566 |
| Utcai | 22 | 54,11 MB | 230 206 | 107 547–289 109 |
| **Összes** | **78** | **239,65 MB** | **239 931** | **107 547–687 248** |

- `vehicles/` alatt összesen **157 GLB**: 78 forrás + 78 `*-lod` változat + 1 `test_synthetic_gt3.glb` (teszt, nem autó).
- `workspace/apex-assets/sketchfab/optimized/` alatt **68 GLB** = a 78-ból a nem-F1 rész (8+20+12+6+22); a 10 F1 nincs ott.
- Részletek autónként: `cars_manifest.json` (méret, tri, vertex, mesh/material/node/textúra darabszám, LOD-útvonal).
- **Őszinte caveat (számokkal):** **0/78 autó éri el a ≥2M tri forrást.** Medián 239 931 tri =
  a cél **12,0%-a, 8,34× szorzó** kellene; autónként mediánban **1 760 069 tri hiányzik**.
  A legjobb autó is csak 687 248 tri (`audi-r8-lms-gt3.glb`, a cél 34,4%-a), a második 298 794.
  Teljes állomány: 17,9M tri a 78×2M=156M célhoz képest (**138,1M tri hiány**), méret 239,65 MB.
  Kategóriánként a medián egységesen ~230–241k (8,31–8,69× hiány) = a korábbi
  decimate/optimalizálás nyoma, nem eredeti felbontás. 20 autós mezőny forrás-tri mediánnal
  ~4,8M, célértékkel 40M (Nanite renderelt tri ennél kevesebb, külön mérendő).
  Azonos bytes/tri sűrűséggel (~14 B/tri) 2M tri/autó ≈ 28 MB/autó GLB-egyenérték,
  78 autóra ~2,2 GB. A 2M célhoz az eredeti, decimálatlan licencelt forrásokat kell
  újra beszerezni; subdivision/remesh + detail-normal nem valódi geometria, külön jelölendő.
  Részletes tábla: `Docs/Tracks/CHAOS_VEHICLES_PRESET.md` geometria-szakasza.
  Osztályleképezés: F1+Formula (18 autó) → F1 preset, GT3 20, Hypercar 12, NASCAR 6, Utcai 22 → Street.

## 1. Mappaszerkezet (UE5 projektben)

```
Content/APEX/
  Vehicles/<Kategoria>/<AutoId>/
    SM_<AutoId>_Body.uasset        (Nanite static mesh, karosszéria+interior)
    SM_<AutoId>_Wheel_FL/FR/RL/RR (külön mesh, forgáspont = kerékközép)
    SK_<AutoId>.uasset             (ha skeletal: kormany, fuggony; opcionális)
    BP_<AutoId>.uasset             (Chaos WheeledVehiclePawn)
    MI_<AutoId>_Paint / _Carbon / _Tire / _Glass / _Interior
    T_<AutoId>_BaseColor_4K, _Normal_4K, _ORM_4K (AO/Rough/Metal csomagolva)
  Materials/M_APEX_Paint_Clearcoat, M_APEX_Carbon, M_APEX_Tire, M_APEX_Glass
  Physics/PM_APEX_Tire_Asphalt, PM_APEX_Body
  Data/DA_CarSetup_<Kategoria>     (Chaos preset osztályonként, lásd 5. pont)
```

`<AutoId>` = a GLB fájlnév kiterjesztés nélkül, pl. `porsche-992-gt3r` → `Porsche992GT3R`
(PascalCase, kötőjel nélkül; a manifest `id` mezője az eredeti).

## 2. GLB → FBX konverzió (Blender headless)

Miért FBX: UE5-ben a Skeletal/Static Mesh FBX import a legkiszámíthatóbb (csont, socket,
material slot, LOD, collision UCX_ prefix). GLB közvetlen import (glTF importer) tartalék,
de kerék-node és slot-sorrend ott kevésbé kontrollálható.

Futtatás László gépén (Blender 4.x):

```powershell
& "C:\Program Files\Blender Foundation\Blender 4.2\blender.exe" -b --factory-startup `
  -P convert_glb_to_fbx.py -- `
  --input  D:\APEX\assets\models\vehicles `
  --output D:\APEX\ue5\FBX `
  --manifest cars_manifest.json
```

A `convert_glb_to_fbx.py` (ebben a mappában) lépései autónként:

1. Scene ürítés, GLB import (`bpy.ops.import_scene.gltf`).
2. **Mértékegység/irány:** glTF méter, Y-up → Blender Z-up; FBX export `axis_forward='-Z'`,
   `axis_up='Y'`, `apply_unit_scale=True`, UE5-ben 1 unit = 1 cm. Autó orra UE5-ben +X felé
   nézzen: ha a GLB orra -Z (glTF konvenció), export előtt 180° Y-fordítás ellenőrzése
   bounding-box + kerékpozíció alapján, nem vakon.
3. **Origin:** karosszéria origin a talaj síkján, tengelytáv közepén (X előre, Z fel);
   kerék-mesh origin pontosan a kerékközépen, tengelye Y (UE5 kerék X-tengely körül forog
   a VehicleMovement lokális terében — a bone/socket orientációt import után ellenőrizni).
4. **Kerék-leválasztás és átnevezés** (lásd 4. pont): név-/pozíció-heurisztika, bizonytalan
   esetben a script `NEEDS_REVIEW` jelöléssel jelent, nem talál ki.
5. Transform apply (location/rotation/scale), negatív scale javítás, normálok újraszámítása
   csak ha hibás (sima árnyalás megtartása), triangulálás exportkor (`use_triangulate` —
   Nanite triangulált mesh-t vár; quad-forrás külön mentve `.blend`-ként).
6. Material slotok egységesítése a 6. pont szerinti nevekre; textúrák kicsomagolása
   `Textures/<AutoId>/` alá PNG-ben (FBX `path_mode='COPY'` helyett külön, mert UE5-be
   a textúrát külön importáljuk 4K szabályokkal).
7. FBX export: `mesh_smooth_type='FACE'`, `use_mesh_modifiers=True`, `add_leaf_bones=False`,
   `bake_anim=False` (statikus autó; animáció csak kormány/ajtó esetén külön).
8. Jelentés: `conversion_report.json` — tri/vertex/méret (m), kerékpozíciók, slotok, figyelmeztetések.
   Méret-ellenőrzés: hossz F1 ~5,6 m, GT3 ~4,6–4,9 m, Hypercar ~4,9–5,1 m, NASCAR ~5,1 m,
   utcai 4,4–4,9 m; eltérés >10% → skálázási hiba, megállás.

Vázlat (a teljes script külön fájl):

```python
import bpy, sys, json, pathlib
argv = sys.argv[sys.argv.index("--") + 1:]          # --input/--output/--manifest
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(glb_path))   # GLB be
# ... origin, kerekek Wheel_FL/FR/RL/RR, slotok, apply transform ...
bpy.ops.export_scene.fbx(filepath=str(fbx_path), axis_forward='-Z', axis_up='Y',
                         apply_unit_scale=True, use_triangulate=True,
                         mesh_smooth_type='FACE', add_leaf_bones=False)
```

## 3. UE5 import beállítások

Static Mesh (karosszéria + kerekek külön):

| Beállítás | Érték | Miért |
|---|---|---|
| Import Mesh / Combine Meshes | be / **ki** (kerék külön) | Chaos kerék külön mesh/bone |
| Generate Lightmap UVs | ki | Lumen, nincs baked lightmap |
| Build Nanite | **be** (Body), keréken be | 240k–2M tri; Nanite LOD-ot maga kezel |
| Nanite Fallback / Keep Percent Triangles | 100% / fallback 25% | távolsági/WPO nélküli fallback |
| Import Materials / Textures | ki / ki | saját master material + MI, külön textúra-import |
| Material slot sorrend | Paint, Carbon, Glass, Interior, Tire, Rim, Light | MI-kiosztás scriptelhető |
| Collision | **Simple**: UCX_ box/hull a FBX-ben vagy UE5-ben 1-2 doboz + 4 kerék-sphere trace | Chaos: complex collision autón tilos (teljesítmény, beragadás) |
| Physics → Simulate / Mass | BP-ben, osztálypresetből (5. pont) | ne mesh-szinten |
| LOD | Nanite mellett nincs kézi LOD; nem-Nanite fallback: LOD0 forrás, LOD1 `*-lod` GLB-ből (~40–60%), LOD2 15%, screen size 1.0/0.35/0.12 | meglévő LOD-mappák felhasználása |
| Virtual Texturing | be (4K textúrák) | memória 78 autónál |
| Distance Field | be (Lumen GI/AO) | `Generate Mesh Distance Fields` projekt-szinten is |

Skeletal változat (ha kormány/forgó alkatrész kell): ugyanaz + `Import Morph Targets` ki,
csontok: `root`, `Wheel_FL/FR/RL/RR`, `SteeringWheel`; PhysicsAsset: body 1 doboz,
kerékcsontokra nincs test (Chaos raycast kerék).

Import automatizálás: Editor Utility / Python (`unreal.AssetImportTask`, `FbxImportUI`)
a manifest alapján; kézi import csak az első (referencia) autón, utána script.

## 4. Kerék-node nevezéktan

Kötelező, pontosan így (Chaos `WheelClass` BoneName / mesh-név):

```
Wheel_FL   bal első   (Front Left)
Wheel_FR   jobb első  (Front Right)
Wheel_RL   bal hátsó  (Rear Left)
Wheel_RR   jobb hátsó (Rear Right)
```

- Bal/jobb: vezetőülésből előre nézve; UE5 +X előre, +Y jobbra → FL: X>0,Y<0; FR: X>0,Y>0; RL: X<0,Y<0; RR: X<0,Y>0.
- Kerék-mesh: gumi+felni egy mesh, egy slotpár (`Tire`, `Rim`); féknyereg külön, nem forog (`Brake_FL`…), a felfüggesztéshez rögzítve.
- Minden kerék: sugár és szélesség lemérve a manifest/jelentés alapján → Chaos `WheelRadius`, `WheelWidth` cm-ben; első/hátsó eltérhet (F1/GT3 szélesebb hátsó).
- Ha a GLB-ben a kerekek egy mesh-ben vannak a karosszériával: Blenderben `separate by loose parts` + pozíció alapján szétválasztás; ha nem választható tisztán, az autó `NEEDS_REVIEW`, nem megy élesbe.

## 5. Chaos Vehicles setup osztályonként

**Egyetlen futásidejű forrás:** `Source/ApexMotorsport/ApexVehiclePawn.cpp`
`GetOsztalyPreset()`; gépi tükör `Tracks/chaos_vehicles_preset.json`;
részletes logika (DRS/ERS/nitro/AI) `Docs/Tracks/CHAOS_VEHICLES_PRESET.md`.
Az alábbi tábla 2026-12-19-én ehhez egységesítve (korábban ez a doksi
eltérő Torque/tömeg/drag/gumi értékeket írt, mint a C++/JSON).
Értékek UE5 Chaos egységeiben: tömeg kg, nyomaték Nm, RPM.

| Paraméter | F1 | GT3 | Hypercar (LMH/LMDh) | NASCAR | Utcai (Street) |
|---|---:|---:|---:|---:|---:|
| Tömeg (kg) | 798 | 1 300 | 1 030 | 1 500 | 1 450 |
| MaxTorque (Nm, csúcs) | 800 | 650 | 900 | 1 000 | 450 |
| MaxRPM / alapjárat | 15 000 / 4 000 | 8 500 / 1 200 | 9 500 / 1 400 | 9 000 / 1 500 | 7 000 / 900 |
| Cél csúcsteljesítmény | 560 kW ICE (+ERS 120 kW) | 410 kW | 500 kW BoP össz | 500 kW | 260 kW |
| Sebességváltó | 8 fok., váltás 0,05 s | 6 fok., 0,08 s | 7 fok., 0,06 s | 5 fok. Next Gen, 0,10 s | 6 fok., 0,12 s |
| Áttétel vég | 3,4 | 3,6 | 3,3 | 3,8 (pályafüggő) | 3,9 |
| Hajtás / differenciál | hátsó, limited-slip | hátsó, limited-slip | össz (hibrid), limited-slip | hátsó, locked | hátsó/össz, open |
| Gumi súrlódás rel. / absz. | 1,25 / 2,50 slick | 1,10 / 2,20 slick | 1,18 / 2,36 slick | 1,00 / 2,00 | 0,92 / 1,84 utcai |
| Fék MaxBrakeTorque (Nm/kerék) | 4 200 | 3 200 | 3 800 | 2 800 | 2 200 |
| Kézifék (Nm) | nincs | nincs | nincs | nincs | 1 800 (drift/árkád) |
| Kormány lassú/gyors | 24°/7° | 32°/10° | 28°/8° | 30°/9° | 36°/12° |
| Drag / Downforce coeff. | 0,55 / 3,0 (DRS: ×0,55 / ×0,60) | 0,42 / 1,8 | 0,38 / 2,2 | 0,45 / 0,9 | 0,32 / 0,5 |
| DRS | van, zóna+1 s, ≥120 km/h | nincs | nincs | nincs | nincs |
| ERS/hibrid | 120 kW, 4 MJ, rekup. 120 kW | nincs | 200 kW, 3 MJ, rekup. 150 kW | nincs | nincs |
| Nitro | nincs | nincs | nincs | nincs | 110 kW, 4 mp teljes töltésről |
| ABS / TC | nincs (pilóta) | van, állítható | van | nincs | van, kikapcsolható |
| Felfüggesztés (N/m, csillapítás) | 180 000, 0,85 | 120 000, 0,75 | 140 000, 0,80 | 90 000, 0,70 | 70 000, 0,65 |
| Tömegközéppont-magasság | 28 cm | 38 cm | 32 cm | 42 cm | 48 cm |
| Boxlimiter / cél végsebesség | 80 km/h / ~350 km/h | 60 / ~290 | 60 / ~330 | 60 / ~320 | 60 / ~270 |

Megjegyzések:
- **Nyomatékgörbe kötelező:** lapos nyomatékkal a redline-on 330–1 257 kW
  jönne ki osztálytól függően; a TorqueCurve csúcsa a MaxRPM 65–75%-ánál
  legyen, redline felé letörve, a mért csúcsteljesítmény a tábla célján.
- AI-változat a tananyag módszerével: MaxTorque/MaxRPM relatív skálázása
  ügyesség szerint (0: ×0,72/×0,80, gázplafon 0,5; 0,85: ×0,958/×0,97,
  gázplafon 0,925; 1,0: változatlan), csak AI-presetben, játékosautón soha.
  A videó abszolút 500 Nm / 3 500 RPM értéke külön tesztmód
  (`AlkalmazTananyagAITeszt`), éles mezőnyben nem használandó.
- C++ közvetlenül: motor/tömeg/aero/DRS/ERS/nitro/boxlimiter. Kerék- és
  váltómezők (áttétel, fék, súrlódás, felfüggesztés, kormánygörbe, CoM)
  Blueprint/DataAsset (`DA_CarSetup_*`, WheelClass) beállítása a preset
  értékeivel — bekötés és mérés editorban, valódi GPU-n.
- Gumi: kopással tapadás ×(1 − 0,25 × kopás); esőben slick 0,45×,
  intermediate 0,75×, wet 0,9× szorzó a felületi tapadásra.
- BoP: GT3/Hypercar mezőnyben tömeg/nyomaték korrekció autónként ±3%
  sávban, data table-ben, nem kódban. Utcai szuperautók (pl. Chiron)
  autónkénti preset-felülírást kapnak, nem az osztályalap 450 Nm-t.

## 6. Anyagok (master material + Material Instance)

| Slot | Master | Kulcsértékek |
|---|---|---|
| `Paint` | Clearcoat (Shading Model: Clear Coat) | BaseColor textúra/szín, Metallic 0,0–0,2 (metálfényezésnél 0,9 + roughness 0,35), Roughness 0,25–0,40, ClearCoat 1,0, ClearCoatRoughness 0,05–0,12 |
| `Carbon` | Default Lit + normal weave | BaseColor ~0,02 szürke, Metallic 0,4, Roughness 0,45, karbon szál normal 4K, clearcoat 0,6 |
| `Tire` | Default Lit | BaseColor 0,015–0,03, **Roughness 0,78–0,90** (kopott slick 0,78, utcai 0,90), Metallic 0, oldalfal-felirat decal/alpha |
| `Rim` | Default Lit | Metallic 1,0, Roughness 0,30–0,50 (magnézium mattabb) |
| `Glass` | Translucent / Thin Translucent | Opacity 0,12–0,25, Roughness 0,05, IOR 1,5, tint autónként |
| `Interior` | Default Lit | Alcantara roughness 0,95, bőr 0,65, karbon betét külön slot |
| `Light` | Emissive | Fényszóró emissive intensity nappal 2, éjjel 8; féklámpa eseményvezérelt |
| `BrakeDisc` | Default Lit + emissive | Hőmérséklet → emissive narancs (Niagara/anyagparaméter) |

- Egy master material slotonként, autónként csak MI (szín, roughness, decal atlasz) → 78 autó, ~8 shader.
- Festés/livery: BaseColor 4K atlasz + külön `Decal` réteg (rajtszám, szponzor) DBuffer decal-lel, hogy színváltozat ne igényeljen új textúrát.
- Eső: `Wetness` skalárparaméter minden masterben (roughness ↓, basecolor sötétítés), pályaállapot vezérli.

## 7. 4K PBR textúra szabályok

- Méret: karosszéria BaseColor/Normal/ORM **4096×4096**, kerék/gumi 2048×2048, interior 2048, apró alkatrész 1024. Nagyobb csak hero-garázs autónál (8K), indoklással.
- Formátum: forrás PNG/TGA (veszteségmentes), UE5-ben BC7 (BaseColor/ORM), BC5 (Normal). sRGB csak BaseColor-on; Normal/ORM lineáris, `Compression: Normalmap` ill. `Masks`.
- ORM csomagolás: R=AO, G=Roughness, B=Metallic (UE5 konvenció), egy textúra, három csatorna.
- UV: UV0 textúra (0–1, átfedés csak tükrözött alkatrésznél), texel-sűrűség egységes ~1024 px/m karosszérián; UV1 lightmap nem kell (Lumen), de Nanite/WPO esetén sem.
- Mip: `Mip Gen Settings: From Texture Group`, Virtual Texturing be, `Never Stream` tilos autón (78 autó memóriája).
- Nevezés: `T_<AutoId>_<Map>_4K`, pl. `T_Porsche992GT3R_BaseColor_4K`.
- Ha a GLB textúrája <4K (jellemző): nem felskálázni hamis részlettel; AI-upscale csak jelölve, vagy újrafestés Substance-ban. A manifest `images`/`textures` mezője mutatja a kiindulást.

## 8. HDRI / IBL világítás

- Környezet: `SkyAtmosphere` + `DirectionalLight` (nap) + `SkyLight` HDRI-vel (`Source Type: Specified Cubemap`), pályánként/ napszakonként külön HDRI (aranyóra, dél, éjszaka, eső-felhős).
- HDRI forrás: Poly Haven CC0 8K `.hdr` (licenc rendben), vagy saját pálya-cubemap render; `Intensity` 1,0 körül, `Cubemap Resolution` 1024 (garázs 2048).
- Garázs/menü: külön HDRI stúdió-IBL (softbox-szerű), alacsony kontraszt, hogy a clearcoat fényezés olvasható legyen; forgatható `SkyLight` rotáció a bemutató nézethez.
- Lumen: `Dynamic Global Illumination: Lumen`, `Reflections: Lumen` + Nanite mesh distance field; tükröződés-kritikus felületen (fényezés) `Reflection Capture` kiegészítés garázsban.
- Expozíció: ACES tonemapper, `Auto Exposure` szűk sávban (Min/Max EV100 ±1), cockpitban külön expozíció-kompenzáció.
- Éjszaka (Singapore/Qiddiya): HDRI alacsony intenzitás + pályafények (RectLight/SpotLight, IES profil), autó fényszóró SpotLight + emissive; volumetrikus köd mérsékelt sűrűséggel.

## 9. Minőségi kapu autónként

Lásd `import_checklist.md`. Röviden: méret ±2%, 4 kerék külön és jó helyen, slotok rendben,
Nanite be, collision egyszerű, Chaos preset osztály szerint, tesztkör FPS méréssel valódi
GPU-n, screenshot chase+cockpit+garázs, forrás- és renderelt tri külön rögzítve.
Ami nem felel meg: nem kerül éles mezőnybe, `NEEDS_REVIEW` jelölést kap a manifestben.
