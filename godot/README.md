# APEX Motorsport — Godot 4 Windows változat

Cinematikus autószimulátor: Formula 1, Gran Turismo és Asphalt erősségeivel.
Godot 4.8 stable, Forward+ (Vulkan), magyar UI, 78 GLB autó, 29 pálya
(24 F1 + Le Mans + Daytona + Nürburgring + Neon City), Las Vegas cinematic
környezet (Sphere LED, hotel-tornyok, szökőkút, pálmák, neon).

## Telepítés Windowsra (F: meghajtó)

1. Töltsd le az `ApexMotorsport_Godot.zip` csomagot.
2. Csomagold ki ide: `F:\ApexMotorsport_Godot\`
   (a mappa tartalmazza: `ApexMotorsport.exe`, `ApexMotorsport.pck`,
   valamint a teljes Godot projektforrást `project\` almappában).
3. Indítsd: `F:\ApexMotorsport_Godot\ApexMotorsport.exe`
   - Nem kell telepíteni, relatív útvonalakkal működik.
   - Első indításkor a Windows SmartScreen jelezhet (aláíratlan exe):
     „További információ” → „Futtatás mindenképpen”.
4. Rendszerigény: Windows 10/11 64-bit, Vulkan-képes GPU (RTX ajánlott),
   16 GB RAM, kb. 2 GB szabad hely (későbbi asset-bővítéssel akár 10 GB).

## Irányítás

- WASD / nyilak: gáz, fék, kormányzás
- C: kamera (chase / cockpit / TV)
- R: vissza a pályára
- Esc: vissza a menübe

## Godot editor megnyitása (fejlesztéshez)

1. Töltsd le a Godot 4.8 stable Windows editort: https://godotengine.org/download/windows/
2. Indítsd el, „Import” → válaszd ki: `F:\ApexMotorsport_Godot\project\project.godot`
3. Első megnyitáskor az editor importálja az asseteket (156 GLB modell,
   eltarthat néhány percig), utána F5-tel futtatható.
4. Windows export: Project → Export → „Windows Desktop” preset
   (export template-ek: Editor → Manage Export Templates → Download).

## Tartalom

- `project/scripts/main.gd` — teljes játéklogika (menü, garázs, pályaépítő,
  Vegas-környezet, fizika, AI, HUD)
- `project/data/tracks.json` — 27 pálya adatbázis + Alpenring + Neon City kódból
- `project/data/cars.json` — 78 autó katalógus szerzővel/licenccel
- `project/assets/models/` — 156 GLB (78 játékos + 78 AI LOD),
  Meshopt-kvantálásból Godot-kompatibilis formára alakítva
- `project/docs/` — gyártási lánc, cinematic-track-builder skill, pálya-tervek
- `project/ASSETS_LICENSES.md` — licencek

Őszinte állapot: a build Linuxon, headless módban készült és tesztelt;
Windowson és valódi GPU-n a futtatás/ellenőrzés a te gépeden történik.
Ha hibát látsz, screenshot + konzol-log alapján iterálunk.
