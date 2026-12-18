# ASSETS_LICENSES — külső 3D modellek nyilvántartása

Minden külső modellhez kötelező sor. A játék Kreditek képernyője a betöltött
modell szerzőjét és licencét mutatja. **CC BY-NC-SA** (a Sketchfab GT3 modellek
többsége): csak **nem kereskedelmi** célra, szerzőmegjelöléssel, azonos
licencfeltételekkel továbbadva. Kereskedelmi kiadáshoz külön engedély kell
a szerzőtől, vagy saját/kereskedelmi licencű modell.

| Modell | Fájl | Szerző | Forrás (URL) | Licenc | Háromszög | Méret | Állapot |
|---|---|---|---|---|---|---|---|
| 2024 Porsche 992 GT3 R | (feltöltésre vár) | Sketchfab (pontos szerző a forras.json-ból) | Sketchfab / Vale Assetgarázsa | CC BY-NC-SA (ellenőrzendő) | 489 304 | 35,46 MB | pipeline kész, fájl kell |
| Ferrari 488 GT3 | (feltöltésre vár) | VTX | Sketchfab / Vale Assetgarázsa | CC BY-NC-SA | 411 750 | 53 MB | pipeline kész, fájl kell |
| Mustang GT3 #77 | (feltöltésre vár) | VTX | Sketchfab / Vale Assetgarázsa | CC BY-NC-SA | 309 047 | 89 MB | pipeline kész, fájl kell |
| McLaren 720S LMGT3 EVO | (feltöltésre vár) | VTX | Sketchfab / Vale Assetgarázsa | CC BY-NC-SA | 361 528 | 61 MB | pipeline kész, fájl kell |
| BMW M4 GT3 | (feltöltésre vár) | VTX | Sketchfab / Vale Assetgarázsa | CC BY-NC-SA | 2 560 887 | 205 MB | optimalizálás kötelező bekötés előtt |
| BMW M4 GT3 EVO | (feltöltésre vár) | VTX | Sketchfab / Vale Assetgarázsa | CC BY-NC-SA | 701 444 | 49 MB | pipeline kész, fájl kell |
| Toyota GR GT3 Concept | (feltöltésre vár) | VTX | Sketchfab / Vale Assetgarázsa | CC BY-NC-SA | 483 411 | 66 MB | pipeline kész, fájl kell |
| Szintetikus teszt GT3 | assets/models/vehicles/test_synthetic_gt3.glb | saját generálás (scripts) | helyi | saját | ~700 | 13 KB | loader-teszt |
| ferrari.glb (CDN teszt) | three.js examples | three.js közösség | https://threejs.org/examples/models/gltf/ferrari.glb | MIT (teszt) | — | — | csak tesztgomb |

## Bekötési szabályok

1. Fájl feltöltésekor a Garázsban add meg a szerzőt és a licencet — a Kreditek
   képernyő automatikusan mutatja.
2. Ebbe a táblázatba kerüljön be a pontos szerző, forrás-URL és licenc a
   modell `forras.json` adatlapjáról, mielőtt a modell a kiadásba kerül.
3. NC (non-commercial) modell nem kerülhet fizetős/kereskedelmi kiadásba.
4. Optimalizált változat (gltfpack/meshopt, KTX2) ugyanazt a licencet örökli.

## F1 modellek — Vale feltöltése (2026-12-18)

Forrás: Vale saját gyűjteménye (zip fájlok, source/*.glb + textures/).
**Licenc: ismeretlen** — a fájlokhoz nem tartozott licencadat. Használat:
csak nem kereskedelmi célra, szerzőmegjelöléssel a játék Kreditek
képernyőjén. Kereskedelmi kiadás előtt a licencet tisztázni kell, vagy a
modelleket saját/kereskedelmi licencű assetekre cserélni. Optimalizált
változatok (Meshopt + WebP, `assets/models/vehicles/f1/` és `f1-lod/`)
ugyanezt a státuszt öröklik. Audit: `workspace/apex-assets/f1/AUDIT.md`.

| Modell | Nyers | Optimalizált (játékos / AI LOD) | Szerző | Licenc |
|---|---|---|---|---|
| 2018 Ferrari SF71H | 22,6 MB / 301k tri | 4,7 MB / 240k · 2,5 MB / 47k | ismeretlen | ismeretlen, nem kereskedelmi |
| 2021 Red Bull RB16B | 15,3 MB / 241k tri | 3,0 MB / 214k · 1,5 MB / 48k | ismeretlen | ismeretlen, nem kereskedelmi |
| 2026 Ferrari SF-26 | 37,4 MB / 272k tri | 3,1 MB / 240k · 1,1 MB / 51k | ismeretlen | ismeretlen, nem kereskedelmi |
| 2026 Red Bull RB22 | 35,8 MB / 281k tri | 3,2 MB / 240k · 1,2 MB / 45k | ismeretlen | ismeretlen, nem kereskedelmi |
| 2026 Audi R26 | 39,9 MB / 265k tri | 2,9 MB / 239k · 1,0 MB / 45k | ismeretlen | ismeretlen, nem kereskedelmi |
| 2026 Cadillac MAC-26 | 39,7 MB / 260k tri | 2,8 MB / 234k · 1,0 MB / 49k | ismeretlen | ismeretlen, nem kereskedelmi |
| 2018 Renault R.S.18 | 27,7 MB / 169k tri | 2,7 MB / 152k · 1,9 MB / 104k | ismeretlen | ismeretlen, nem kereskedelmi |
| 2008 McLaren MP4/23 | 28,2 MB / 125k tri | 2,9 MB / 113k · 2,0 MB / 65k | ismeretlen | ismeretlen, nem kereskedelmi |
| 2009 Ferrari F60 | 41,6 MB / 575k tri | 4,3 MB / 249k · 1,8 MB / 58k | ismeretlen | ismeretlen, nem kereskedelmi |
| 2001 Minardi PS01 | 48,2 MB / 739k tri | 3,8 MB / 252k · 1,6 MB / 53k | ismeretlen | ismeretlen, nem kereskedelmi |
