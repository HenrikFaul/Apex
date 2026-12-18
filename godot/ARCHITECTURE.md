# Architektúra — APEX Motorsport Godot

- Motor: Godot 4.8 stable, Forward+ renderer (Vulkan), GDScript.
- Egy jelenet (`scenes/main.tscn`) + egy fő script (`scripts/main.gd`, ~780 sor):
  menü/garázs/pályaválasztás kódból épített UI, látványterv-háttérrel.
- Pálya: `data/tracks.json` kontrollpontok → Curve3D (Catmull-Rom),
  aszfalt-szalag SurfaceTool-lal, fal/rázókő/lámpa spline mentén,
  városi környezet (hotel-skin textúrák kódból generálva, Sphere LED,
  szökőkút, MultiMesh pálmák) vagy természeti (MultiMesh fák).
- Autók: GLB PackedScene import, AABB-alapú normalizálás osztályhosszra,
  földre ültetés, kerék-node felismerés név alapján.
  Fontos: a böngészős Meshopt/KHR_mesh_quantization GLB-ket Godot nem
  támogatja — `dequantize_godot.mjs` alakítja sima GLB-re (156 modell).
- Fizika: arcade modell 120 Hz-en, spline-távolság alapú fal-ütközés,
  AI spline-követés LOD modellekkel (11 ellenfél).
- Világítás: WorldEnvironment ACES, glow, köd, SSAO, SSR, SDFGI,
  éjszakai preset városi pályákon.
- Újrahasznosítás: minden böngészős asset/terv átkerült — 68 Sketchfab +
  10 F1 autó, pálya-adatbázis, gyártási lánc és skill a `docs/` alatt.
