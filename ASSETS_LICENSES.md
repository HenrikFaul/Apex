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
