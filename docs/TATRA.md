# Tour de Tatras

A tátrai átadócsomag (`claude/web-tatra` ág) 2. szakasza a játékban: 26,3–54,5 km, Jurgów határhíd – Ždiar – Tatranská Kotlina – Tatranská Lomnica. Nyílt pálya: rajttól célig tart, egy menet.

| Fájl | Mi van benne |
|---|---|
| `lib/tatra-adat.js`, `lib/tatra-targyak.js` | útvonal, hidak, tárgyak helye — **adatbázis, ODbL 1.0**, ezért külön fájl |
| `assets/tex/tatra.bin` | domborzat és erdősűrűség 20 m-es rácson (23 × 25,6 km) |
| `lib/tatra-palya.js`, `lib/tatra.js`, `lib/tatra-falu.js` | pályaleírás, környezet és fények, berendezés |
| `assets/props/uj/t_*.glb` | a csomag modelljei kisebb képekkel; `_lod1` a távoli változat |
| `scripts/props/tatra_terep.py`, `tatra_targyak.py`, `tatra_modellek.mjs` | ezek készítik a fentieket a csomagból |

Új szakaszhoz a `tatra_terep.py` elején az `S0, S1, RAJT, CEL, OX, OZ` értékeket kell átírni, és saját kimeneti nevet adni.

## Kötelező feltüntetés

- Útvonal, épületek helye: © OpenStreetMap contributors, Overture Maps Foundation – Open Database License 1.0.
- Copernicus DEM GLO-30: © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA; all rights reserved.
- Sentinel-2: contains modified Copernicus Sentinel data.
- ESA WorldCover, CC BY 4.0.
- High Resolution Canopy Height Maps by WRI and Meta, Tolan et al. 2024, CC BY 4.0.
- Bölény: „Detailed 3D model of American Bison", Shivam Singh, CC BY 4.0, módosítva (géppel készült forrásmodell) – https://sketchfab.com/3d-models/b6b2dc7eaadd4abbbc30ddb2b773bd0d
- Tehén: „Dairy Cow", cloud w, CC BY 4.0, módosítva – https://sketchfab.com/3d-models/6bd39061bfa54659a97aa138226db29f
- Hangok: National Park Service, Yellowstone Sound Library (közkincs); „Relaxing River Sound", IceVFX (CC0) – https://freesound.org/people/IceVFX/sounds/722875/
- Egyéb modellek: saját munka, Poly Haven CC0 részletmintákkal.
