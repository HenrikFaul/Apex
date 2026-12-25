# Tour de Tatras

A tátrai átadócsomag (`claude/web-tatra` ág) négy szakasza a játékban; ezzel a teljes, 118 km-es túra kész. Mindegyik nyílt pálya: rajttól célig tart, egy menet.

- **A teljes túra egyben** (`tatrak`): 117,3 km, Zakopane – Pribylina, megállás nélkül.
- **1. szakasz** (`tatra1`): 0–26,3 km, Podhale: Zakopane – Poronin – Bukowina Tatrzańska – Jurgów.
- **2. szakasz** (`tatra`): 26,3–54,5 km, Jurgów határhíd – Ždiar – Tatranská Kotlina – Tatranská Lomnica.
- **3. szakasz** (`tatra3`): 54,5–75,6 km, Szabadság útja, Tatranská Lomnica – Starý Smokovec – Mengusovce.
- **4. szakasz** (`tatra4`): 75,6–118 km, Liptó és a finálé, Mengusovce – Važec – Východná – Hybe – Liptovský Hrádok – Pribylina.

| Fájl | Mi van benne |
|---|---|
| `lib/tatra-adat*.js`, `lib/tatra-targyak*.js` | útvonal, hidak, tárgyak, vágány helye — **adatbázis, ODbL 1.0**, ezért külön fájl |
| `assets/tex/tatra*.bin` | domborzat és erdősűrűség 20 m-es rácson (szakaszonként kb. 25 × 25 km) |
| `lib/tatra-palya.js`, `lib/tatra.js`, `lib/tatra-falu.js`, `lib/tatra-vasut.js`, `lib/tatra-lipto.js` | pályaleírás, környezet és fények, berendezés, villamos és hidak, a 4. szakasz alagútja, felüljárói és gőzmozdonyos célja |
| `assets/props/uj/t_*.glb` | a csomag modelljei kisebb képekkel; `_lod1` a távoli változat |
| `scripts/props/tatra_terep.py`, `tatra_targyak.py`, `tatra_modellek.mjs` | ezek készítik a fentieket a csomagból |

Új szakaszhoz a `tatra_terep.py` elején a `SZAK` táblába kell egy sort írni, majd a két Python-szkriptet a szakasz számával futtatni; a pályaleírás a `lib/tatra-palya.js` fájlban van.

## Hogyan áll össze a teljes túra

A négy szakasz útvonala 560–560 méteren ugyanazokat a pontokat tartalmazza, ezért a `lib/tatra-palya.js` egyszerűen összefűzi őket egy közös koordináta-rendszerben (`TATRAK`, `szakaszok`). Az út, a mezőny, a térkép és a mentés a teljes hosszon egyben fut; a táj szakaszonként épül (`szakaszEpit`, `szakaszValt`, `turaTick` az `index.html`-ben):

- egyszerre egy szakasz tája látszik, a következő 16 km-rel a kapu előtt kezd a háttérben, képkockánként néhány ezredmásodperces adagokban épülni;
- a csere a szakaszkapunál, ködfoltban történik; a kapu két oldalán a korlát és a hirdetősor mindkét szakaszban azonos;
- az elhagyott szakasz memóriája 2,5 másodperccel később felszabadul;
- ha a következő szakasz nem készült el, vagy a játékos máshonnan folytat, töltőképernyő mögött várja meg a játék.

## Kötelező feltüntetés

- Útvonal, épületek helye: © OpenStreetMap contributors, Overture Maps Foundation – Open Database License 1.0.
- Copernicus DEM GLO-30: © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA; all rights reserved.
- Sentinel-2: contains modified Copernicus Sentinel data.
- ESA WorldCover, CC BY 4.0.
- High Resolution Canopy Height Maps by WRI and Meta, Tolan et al. 2024, CC BY 4.0.
- Bölény: „Detailed 3D model of American Bison", Shivam Singh, CC BY 4.0, módosítva (géppel készült forrásmodell) – https://sketchfab.com/3d-models/b6b2dc7eaadd4abbbc30ddb2b773bd0d
- Tehén: „Dairy Cow", cloud w, CC BY 4.0, módosítva – https://sketchfab.com/3d-models/6bd39061bfa54659a97aa138226db29f
- Szarvasbika: „Realistic (Stag) Deer animal 3d model free", iRahulRajput, CC BY 4.0, módosítva (géppel készült forrásmodell) – https://sketchfab.com/3d-models/f27d14c45f2848059377cb9d7d35334f
- Szarvas tehén: „FREE High quality Red Deer 3D model (animals)", blendertojo, CC BY 4.0, módosítva (géppel készült forrásmodell) – https://sketchfab.com/3d-models/7fc717257b5f4c7f9d868c9d973a88e2
- Hangok (a gőzmozdonyé is): National Park Service, Yellowstone Sound Library (közkincs); „Relaxing River Sound", IceVFX (CC0) – https://freesound.org/people/IceVFX/sounds/722875/; „Rain and Thunder Ambience Tübingen", Sheyvan (CC0) – https://freesound.org/people/Sheyvan/sounds/369547/
- Egyéb modellek: saját munka, Poly Haven CC0 részletmintákkal.
