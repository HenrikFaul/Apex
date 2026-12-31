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
| Bölény (Tour de Tatras) | assets/props/uj/t_boleny_*.glb | Shivam Singh | https://sketchfab.com/3d-models/b6b2dc7eaadd4abbbc30ddb2b773bd0d | CC BY 4.0, módosítva | 4 500 | 0,7 MB | bekötve |
| Tehén (Tour de Tatras) | assets/props/uj/t_tehen_*.glb | cloud w | https://sketchfab.com/3d-models/6bd39061bfa54659a97aa138226db29f | CC BY 4.0, módosítva | 4 500 | 0,5 MB | bekötve |
| Szarvasbika (Tour de Tatras) | assets/props/uj/t_szarvas_bika*.glb | iRahulRajput | https://sketchfab.com/3d-models/f27d14c45f2848059377cb9d7d35334f | CC BY 4.0, módosítva | 3 832 | 0,2 MB | bekötve |
| Szarvas tehén (Tour de Tatras) | assets/props/uj/t_szarvas_tehen*.glb | blendertojo | https://sketchfab.com/3d-models/7fc717257b5f4c7f9d868c9d973a88e2 | CC BY 4.0, módosítva | 3 151 | 0,1 MB | bekötve |
| ROSSA RACING logó, R ikon | assets/team/rossa-*, ikon-* | a tulajdonos saját jele | tulajdonos | saját | — | 0,2 MB | bekötve |
| Archivo betűcsalád (kezdőoldal) | kezdolap/archivo-*.woff2 | The Archivo Project Authors | https://github.com/Omnibus-Type/Archivo | SIL OFL 1.1 | — | 54 KB | bekötve |
| supabase-js 2.121.0 (szerverkapcsolat, csak bekapcsolt fióknál töltődik le) | lib/kulso/supabase.js | Supabase | https://github.com/supabase/supabase-js | MIT | — | 223 KB | kikapcsolva |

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

## GT3 modellek — Sketchfab (2026-12-18)

Forrás: Sketchfab Download API Vale fiókjával (`candidates.json` P1
GT3 lista). Minden modell CC-licenccel, szerzőmegjelöléssel, csak
nem kereskedelmi használatra. Optimalizált változatok (Meshopt +
WebP, `assets/models/vehicles/gt3/` és `gt3-lod/`) ugyanezt a
licencet öröklik. Audit: `workspace/apex-assets/sketchfab/AUDIT.md`.
A játék Kreditek képernyője modellenként mutatja a szerzőt és licencet.

| Modell | Nyers | Optimalizált (játékos / AI LOD) | Szerző | Licenc | Sketchfab UID |
|---|---|---|---|---|---|
| Porsche 992 GT3 R | 19.2 MB / 489k tri | 3.18 MB / 241k · 1.33 MB / 65k | Dave Love SketchFab | CC BY | uid b76c9b2ae2d548c3869426eac4ab8a19 |
| Toyota GR GT3 | 52 MB / 483k tri | 3.53 MB / 202k · 1.22 MB / 45k | toddeppe | CC BY | uid e0dd16fe1f524bab82e237b645c53faa |
| BMW M4 GT3 EVO | 27.6 MB / 524k tri | 3.49 MB / 222k · 1.91 MB / 84k | MattDoesBlender | CC BY | uid 0feb1f9793c14b35971518a93a97d688 |
| McLaren 720S GT3 | 9.9 MB / 584k tri | 2.6 MB / 299k · 2.04 MB / 210k | MattDoesBlender | CC BY | uid 67fbb4c2111e43b9aaf11a137c7c3233 |
| Ford Mustang GT3 | 81.8 MB / 597k tri | 5.69 MB / 241k · 2.22 MB / 75k | vecarz | CC BY | uid edc0d377ada74c8d8dcf12f719f81c65 |
| Mercedes-AMG GT3 Evo | 37.9 MB / 497k tri | 5.52 MB / 240k · 1.92 MB / 72k | vecarz | CC BY | uid 39e77243109f4e5cb7134b6f31c8f619 |
| Audi R8 LMS GT3 | 12.6 MB / 729k tri | 8.01 MB / 687k · 8.0 MB / 687k | srush651 | CC BY | uid d446483c0dc44723a520d1dc5019ef41 |
| Ferrari 296 GT3 | 37.7 MB / 464k tri | 4.78 MB / 241k · 1.94 MB / 62k | Dave Love SketchFab | CC BY | uid b2dcbf78f04a4e108321f7cdfc2a5c44 |
| Lamborghini Huracán GT3 EVO | 7.9 MB / 450k tri | 1.52 MB / 241k · 0.62 MB / 64k | kevin (ケビン) | CC BY | uid 6d03247f40e3498fb0742d62db723b7c |
| Aston Martin Vantage GT3 | 75.6 MB / 448k tri | 5.71 MB / 230k · 1.93 MB / 61k | Design Studio Poland | CC BY | uid fbd3494e950c40ecb536f1335296345d |
| Lamborghini Huracán GT3 EVO2 | 28.7 MB / 361k tri | 4.3 MB / 240k · 1.83 MB / 73k | Kevin Love SketchFab | CC BY | uid 29ca2f2a57ba4d3d87b02fd8bf8a591e |
| Ferrari 488 GT3 | 42.8 MB / 338k tri | 3.71 MB / 240k · 1.38 MB / 55k | vecarz | CC BY | uid f84da5945d9148dfb231db9af8c213cf |

## GT3 (P2 kiegészítés) modellek — Sketchfab (2026-12-18)

| Modell | Nyers | Optimalizált (játékos / AI LOD) | Szerző | Licenc | Sketchfab UID |
|---|---|---|---|---|---|
| Lexus RC F GT3 | 17.4 MB / 324k tri | 4.91 MB / 240k · 1.88 MB / 59k | Dave Love SketchFab | CC BY | uid fabc1118765741c895f0ef50478706c8 |
| Nissan GT-R NISMO GT3 | 10.7 MB / 290k tri | 2.64 MB / 240k · 1.04 MB / 54k | Dave Love SketchFab | CC BY | uid 7497eb706fc046a2ab39a4af1ea57bb8 |
| Acura NSX GT3 | 9.7 MB / 219k tri | 2.91 MB / 189k · 1.73 MB / 79k | DisneyCars | CC BY | uid 158fe0e7d98f45769437744317f5737f |
| Corvette Z06 GT3.R | 8.6 MB / 204k tri | 1.58 MB / 174k · 0.65 MB / 53k | MattDoesBlender | CC BY | uid a9bd82c632274806b64496416adbbfa2 |
| Bentley Continental GT3 | 44.7 MB / 1186k tri | 3.25 MB / 244k · 1.26 MB / 67k | vecarz | CC BY | uid 307f699c20344fa594a758527bb7979c |
| Mercedes-AMG GT3 Red Bull | 37.7 MB / 497k tri | 5.53 MB / 240k · 1.92 MB / 72k | VTX | CC BY-NC-SA | uid 035f061cb6624effbc483d5f9b5ecaba |
| Porsche 911 GT3 R (991) | 8.8 MB / 390k tri | 1.63 MB / 240k · 0.69 MB / 64k | MattDoesBlender | CC BY-NC-SA | uid 20130bd871534e1190b197ffa5dedce9 |
| Bentley Continental GT3 Pikes Peak | 8 MB / 247k tri | 4.91 MB / 197k · 3.45 MB / 60k | Ddiaz Design | CC BY-NC-SA | uid 9f24126ba6cc466a938dc4ed46172534 |

## Hypercar / LMDh / LMH modellek — Sketchfab (2026-12-18)

| Modell | Nyers | Optimalizált (játékos / AI LOD) | Szerző | Licenc | Sketchfab UID |
|---|---|---|---|---|---|
| Ferrari 499P | 19.9 MB / 464k tri | 3.39 MB / 243k · 1.48 MB / 65k | vecarz | CC BY | uid f87c672819f34a759ee171733284c53c |
| Toyota GR010 Hybrid | 74.5 MB / 734k tri | 4.52 MB / 251k · 2.46 MB / 114k | MattDoesBlender | CC BY | uid 10ed98fd5c2c450985d5d8e93d3559f3 |
| Porsche 963 LMDh | 28.6 MB / 355k tri | 2.87 MB / 240k · 1.11 MB / 56k | MattDoesBlender | CC BY | uid 03f9725ce3b44683ab8e345c015565fd |
| BMW M Hybrid V8 | 21.8 MB / 535k tri | 2.7 MB / 242k · 1.13 MB / 60k | typh12 | CC BY | uid 3feed6e8c8b3420eb935c967747b8939 |
| Peugeot 9X8 | 17.2 MB / 605k tri | 3.61 MB / 258k · 1.92 MB / 89k | kilianhoffmann13 | CC BY | uid f77715deedb14cda8afe96a83c4daf31 |
| Alpine A424 | 38.6 MB / 472k tri | 4.27 MB / 241k · 1.89 MB / 79k | Dave Love SketchFab | CC BY | uid a9e29a73196244979cce065fe25f9589 |
| Cadillac V-Series.R | 14.6 MB / 441k tri | 2.42 MB / 238k · 1.01 MB / 60k | Dave Love SketchFab | CC BY | uid 61280bb015234d46ae04e601de94ca0f |
| Acura ARX-06 | 12.6 MB / 684k tri | 1.7 MB / 250k · 0.82 MB / 75k | MattDoesBlender | CC BY | uid 13b2cf42674e4bd38c1d0580e6ab7591 |
| Lamborghini SC63 | 33.5 MB / 401k tri | 3.72 MB / 240k · 1.45 MB / 65k | MattDoesBlender | CC BY | uid d5743416c58d46f4a4a95b7f6980684a |
| Isotta Fraschini Tipo 6 LMH-C | 31 MB / 344k tri | 3.68 MB / 240k · 1.36 MB / 60k | MattDoesBlender | CC BY | uid ae6607405db8486b902859e5bbc6a9fb |
| Alpine A480 | 11.7 MB / 153k tri | 1.38 MB / 130k · 0.62 MB / 50k | vecarz | CC BY | uid 159929c503fc4cd1be443c71b92ef533 |
| Aston Martin Valkyrie LMH | 19.3 MB / 344k tri | 3.23 MB / 241k · 1.54 MB / 76k | typh12 | CC BY | uid 68ae6eb5e0334c549dfd82df7a7afe16 |

## NASCAR modellek — Sketchfab (2026-12-18)

| Modell | Nyers | Optimalizált (játékos / AI LOD) | Szerző | Licenc | Sketchfab UID |
|---|---|---|---|---|---|
| NASCAR Stock Car #12 | 41.2 MB / 941k tri | 2.87 MB / 240k · 0.75 MB / 50k | zairiq-123 | CC BY | uid 11de61a8ea9a4262b4f7671441558578 |
| NASCAR Camaro ZL1 Earnhardt | 6.8 MB / 201k tri | 2.56 MB / 138k · 1.98 MB / 108k | Tim Mosca | CC BY | uid 9e0bb1049cda4944a4d3aa33ae05ef12 |
| NASCAR Toyota Camry | 13.7 MB / 1004k tri | 2.47 MB / 268k · 1.6 MB / 102k | Nieve5677 | CC BY | uid 31d5343e8469462b8319d15f7ccdd326 |
| NASCAR Camaro ZL1 Next Gen | 4.8 MB / 183k tri | 4.08 MB / 142k · 3.31 MB / 50k | Ddiaz Design | CC BY | uid ee5c5a92b1c44fac8ed070f684108225 |
| NASCAR Mustang | 36.1 MB / 550k tri | 4.64 MB / 244k · 2.45 MB / 94k | MattDoesBlender | CC BY-NC-SA | uid c2a0c818cbfd412fb6a6f36f8b877e1c |
| NASCAR Camry #18 Kyle Busch | 6.1 MB / 353k tri | 1.38 MB / 240k · 0.42 MB / 50k | gilles_3DR | CC BY | uid e1c67c3f8caa4f749a102adeca30cf83 |

## Formula (Sketchfab) modellek — Sketchfab (2026-12-18)

| Modell | Nyers | Optimalizált (játékos / AI LOD) | Szerző | Licenc | Sketchfab UID |
|---|---|---|---|---|---|
| McLaren MCL38 | 17.8 MB / 362k tri | 2.99 MB / 239k · 1.23 MB / 52k | MattDoesBlender | CC BY-NC-SA | uid a0609c7c692a47ac8df2fc5150a13df7 |
| Formula E Gen4 | 19 MB / 643k tri | 2.52 MB / 248k · 1.3 MB / 95k | typh12 | CC BY | uid 57f641844f0c46fdbf25c55ef157a8cf |
| Ferrari F1 SF90 | 15.9 MB / 655k tri | 1.73 MB / 201k · 0.6 MB / 42k | valvetin | CC BY | uid 1b050bffe4e749b586b4782ee7ff4fd0 |
| Red Bull RB19 | 38.4 MB / 675k tri | 2.02 MB / 240k · 0.76 MB / 61k | Redgrund | CC BY | uid e4afe46f3aab4b23a418da06fc163821 |
| Ferrari SF-23 | 36 MB / 713k tri | 2.3 MB / 240k · 0.89 MB / 61k | Redgrund | CC BY | uid ecb0f812bc454331bbe721655b0780ec |
| IndyCar | 5.1 MB / 284k tri | 1.16 MB / 240k · 0.41 MB / 51k | MattDoesBlender | CC BY | uid bc0cec32c3db489591ca0d0ac867a23f |
| Red Bull RB20 | 19.2 MB / 365k tri | 3.09 MB / 239k · 1.26 MB / 52k | Dave Love SketchFab | CC BY | uid 4315ff70ec694ef0b7ebfb84145ef48c |
| Williams FW46 | 7 MB / 384k tri | 1.32 MB / 240k · 0.44 MB / 51k | JC_YTB | CC BY | uid 30aadca90a4240b7800572cf75957853 |

## Utcai sport / Gran Turismo modellek — Sketchfab (2026-12-18)

| Modell | Nyers | Optimalizált (játékos / AI LOD) | Szerző | Licenc | Sketchfab UID |
|---|---|---|---|---|---|
| Lamborghini Revuelto | 25.6 MB / 548k tri | 2.86 MB / 229k · 1.64 MB / 65k | Anatolian Studios | CC BY | uid 099b60042519463ead19ce054d479724 |
| Nissan Skyline GT-R GT500 | 24 MB / 525k tri | 2.91 MB / 229k · 1.3 MB / 69k | Free Vehicle Archive | CC BY | uid 1a42d6f4ca6d4bdeb72158bb678487ea |
| Koenigsegg Jesko Attack | 53.3 MB / 515k tri | 5.23 MB / 245k · 2.71 MB / 86k | HYPR:IMPS 3D | CC BY | uid e4e966bcfdf14a8dbc6c837764cb026b |
| Ferrari LaFerrari | 12.9 MB / 587k tri | 1.72 MB / 172k · 0.99 MB / 81k | XENVOR creations | CC BY | uid f75b682bb0de4a14b3b6c1f52862ca48 |
| McLaren Senna | 29.2 MB / 497k tri | 2.4 MB / 256k · 1.26 MB / 110k | crxw.cgi | CC BY | uid 5d1f14a4b68b47c8aa65b7a8f1bb4c5a |
| Toyota Supra GT | 11.2 MB / 596k tri | 1.4 MB / 137k · 0.84 MB / 59k | Alien1974555 | CC BY | uid 2e8c5454354c45408b7b971b9f962533 |
| Aston Martin Valkyrie AMR Pro | 8.4 MB / 599k tri | 1.18 MB / 240k · 0.36 MB / 51k | kevin (ケビン) | CC BY | uid 30c337dedfed4430adead4d8dba9878a |
| Mercedes-AMG One | 12.4 MB / 479k tri | 2.75 MB / 215k · 1.33 MB / 56k | kevin (ケビン) | CC BY | uid c37cb44bb61649dabfba4ebe98f4b467 |
| Bugatti Chiron Pur Sport | 47.4 MB / 634k tri | 2.74 MB / 289k · 1.64 MB / 147k | crxw.cgi | CC BY | uid ec42872c0e974f0087af9fe113c34e67 |
| Ferrari SF90 XX Stradale | 10.2 MB / 388k tri | 2.63 MB / 238k · 1.01 MB / 54k | Jumping Jax | CC BY | uid ca9c89ce9ef84b6385fdfedf4f6a6bb1 |
| Porsche 911 GT3 RS Manthey | 19.7 MB / 730k tri | 4.37 MB / 251k · 2.53 MB / 96k | HYPR:IMPS 3D | CC BY | uid 09ccead93fb34944bde812d4b4684eff |
| McLaren P1 | 10.5 MB / 361k tri | 3.12 MB / 241k · 1.38 MB / 55k | Jumping Jax | CC BY | uid e6205e689c9d451ba7429ae78834c4a1 |
| Pagani Huayra | 5.1 MB / 291k tri | 1.69 MB / 240k · 0.78 MB / 71k | Black Snow | CC BY | uid c2d61a9f53a54a229547bb76e4b71e25 |
| Lamborghini Huracán STO | 3.6 MB / 272k tri | 1.28 MB / 231k · 0.41 MB / 50k | awesomeonion | CC BY | uid 196187b593a249e09a79f7c33e8f050f |
| Ford GT LM Spec II | 6.4 MB / 260k tri | 1.78 MB / 140k · 0.99 MB / 48k | kevin (ケビン) | CC BY | uid dd6c3effdb1e43ecadace447ccbda68d |
| Hyundai i20 WRC | 21.3 MB / 242k tri | 3.21 MB / 192k · 1.14 MB / 47k | vecarz | CC BY | uid 264b618c43594d72967e53d9c61a3452 |
| Toyota GR Yaris Rally1 WRC | 13.6 MB / 231k tri | 2.39 MB / 183k · 0.96 MB / 48k | vecarz | CC BY | uid 1c2ce5ff548f4ab49d72183d1e0f2afe |
| Audi R8 V10 Performance | 4.9 MB / 216k tri | 1.61 MB / 184k · 0.75 MB / 52k | DisneyCars | CC BY | uid 8dd1c237238244d1a2a49d764d321b87 |
| BMW M8 GTE | 14.9 MB / 216k tri | 2.59 MB / 177k · 1.1 MB / 52k | Dave Love SketchFab | CC BY | uid 401161aff65c4af1846bfe1cea9f5e1a |
| Nissan GT-R R35 Nismo | 17.5 MB / 1150k tri | 1.59 MB / 242k · 0.65 MB / 69k | vecarz | CC BY | uid 9cfbe4727b7f4af0a11772687c4a1f59 |
| McLaren P1 GTR | 3.8 MB / 139k tri | 2.24 MB / 108k · 1.74 MB / 47k | Ddiaz Design | CC BY | uid f822b82d7a444a4eab59d09c749eb4eb |
| Toyota GR Yaris | 9 MB / 431k tri | 2.42 MB / 235k · 1.11 MB / 50k | 007 | CC BY | uid 721482e4ac044f41942815ac98eb7924 |

## Pálya-középvonal adatbázis (2026-12-21, László küldte)
- Forrás: racetrack-database (TUM Chair of Automotive Technology,
  Alexander Heilmeier), tracks/*.csv középvonal + pályaszélesség,
  racelines/*.csv minimum-görbületű ideális ív.
- Licenc: GNU LGPL v3 (LICENSE fájl a csomagban). A középvonalak
  eredetileg OpenStreetMap GPS pontokból készültek (OSM ODbL
  megjelölés szükséges), simítással; szélességek műholdképből.
- Felhasználás a játékban: 14 F1 pálya nyomvonala CSV-középvonalból
  (Austin, Budapest, Melbourne, MexicoCity, Montreal, Monza,
  Sakhir, SaoPaulo, Shanghai, Silverstone, Spa, Spielberg,
  Suzuka, Zandvoort), játék-méretre skálázva, ~55 m-enként
  mintavételezve. Catalunya és YasMarina CSV régi vonalvezetés,
  ezért ott kézi közelítés maradt.

## Hangok (2026-12-23)
- `assets/audio/fozene.mp3` és `assets/audio/engine-*.wav`: a tulajdonos saját Suno-fiókjában
  generált zene és motorhangok; a motorhangokból kivágott, hangolt, kevert hurkok készültek.

## Kármentés 5 – kellékek, házak, nézők, égbolt, talaj (2026-12-23)
- `assets/props/*`, `assets/tex/trees2.webp`: saját modellek és renderek, a `scripts/props/` szkriptjeivel (Blender);
  felületképeik a Poly Haven gyűjteményéből (CC0, polyhaven.com).
- `assets/tex/sky-*.webp` (Poly Haven, CC0): syferfontein_18d_clear_puresky, table_mountain_1_puresky,
  kloofendal_28d_misty_puresky, qwantani_late_afternoon_puresky, kloppenheim_06_puresky, qwantani_dusk_2_puresky,
  belfast_sunset_puresky, qwantani_night_puresky.
- `assets/tex/sky-arany.webp`, `sky-sugar.webp`, `sky-tort.webp`, `sky-homok.webp` (Poly Haven, CC0): evening_road_01_puresky, scythian_tombs_puresky,
  citrus_orchard_puresky, wasteland_clouds_puresky; saját színezés (`scripts/props/egek.py`).
- `assets/tex/s-ko.webp` (Poly Haven, CC0): cliff_side, az átlátszóság helyén a mélységképpel; `assets/tex/s-ag.webp`, `s-fa.webp`, `s-fn.webp`,
  `assets/props/uj/s_fak.bin`, `s_ko.bin`: saját modellek és renderek (`scripts/props/sivatag.py`).
- `assets/tex/sky-attor.webp`, `sky-to.webp` (Poly Haven, CC0): drackenstein_quarry_puresky, quarry_04_puresky; saját színezés (`scripts/props/egek.py`).
- `assets/props/uj/w_holeg_a|b|c`, `w_lampion`, `w_sator`, `w_feniv`: saját modellek (`scripts/props/vilag_modellek.py`).
- `assets/tex/gnd-*.webp`, `stone-wall.webp` (Poly Haven, CC0): sand_01, withered_grass, forrest_ground_01,
  large_sandstone_blocks_01.
- Világpályák jellegzetes tárgyai (`assets/props/uj/w_*.glb`): saját, egyszerűsített értelmezések, a `scripts/props/vilag_modellek.py` készíti; feliratot, logót nem hordoznak.
- Nedves utak fényszalagjai (`assets/tex/ts-*.webp`): saját felvételek a játék díszletéről, a `scripts/props/tukorsav.cjs` készíti.
- Európai fák (`assets/tex/l-ag.webp`, `l-fa.webp`, `l-fn.webp`, `assets/props/uj/l_fak.bin`): saját, a `scripts/props/lomb_fak.py` rajzolja.
- Parkoló autók (`assets/props/uj/autok.bin`, `assets/tex/autok.webp`): saját, a `scripts/props/autok.py` rajzolja; márkajel és valódi típus nincs rajtuk.
- Nézők (`assets/props/crowd.webp`, `scripts/props/nezok.py`): MakeHuman alaptestről és az alapkészlet ruháiról, hajairól készült képek; közösségi feltöltés nincs köztük. Nem valódi személyek. A felhasznált npm-csomag
  metaadata AGPL3-at ír, a MakeHuman jogtulajdonosai az alaptestet és a rendszer-kellékeket később CC0 alatt adták ki.
  A játékba csak a kész kép kerül, modell nem.

## Kármentés 6 – csapatfestés, neonutca, nagy látványelemek (2026-12-23)
- `assets/team/csapat.webp`, `kos.webp`: a tulajdonos saját csapatlogója (kos) és az abból készült festés; betű: Inter (OFL).
- `assets/team/nyito.webp`: a játék saját műhelyének képernyőképe, ez látszik, amíg a műhely betölt.
- `assets/team/neon.webp`: saját neontáblák; betűk: Noto Sans JP, Pacifico, Zen Dots (mind OFL).
- `assets/team/shops.webp`, `assets/props/wonder*`: saját modellek és renderek (`scripts/props/`); sziklakép: Poly Haven cliff_side (CC0).
- `assets/team/rajt.webp`: MakeHuman alaptestről, ruhákról és hajakról készült kép, a nézőkkel azonos feltételekkel (lásd fent). Nem valódi személyek.

## Kármentés 7 – kirakatok, szállodák, paloták (2026-12-23)
- `assets/team/shops.webp`, `deco*.webp`, `pal*.webp`: saját jelenetek és renderek (`scripts/props/shops.py`, `deco.py`, `palota.py`).
  A bútorok, növények és felületképek a Poly Haven gyűjteményéből valók (CC0, polyhaven.com), pontos nevük a szkriptekben;
  az emberek a MakeHuman alaptestéről és ruháiról készültek, a nézőkkel azonos feltételekkel (lásd fent). A cégnevek kitaláltak.
- `assets/props/uj/*.glb`: a projekt tulajdonosának saját modelljei (Henris-torony és embléma, paloták, kupolás palota, függőhíd, kandeláber, korlát, platánok, autók, ipari épületek, zászló, kordon, bója, rajtkapu, betonfalak) a `claude/web-modellek` átadó ágról; az ág leírása szerint a tulajdonos engedélyezte a nyilvános játékban való használatot, szerzőt feltüntetni nem kell.
- Tűzijáték, lézerek, palánkok (`lib/show.js`): saját kód, kép nélkül.

## Valódi versenypályák – nyomvonal, domborzat, környezet (2026-12-25)
- `lib/valos-adat.js`, `assets/tex/valos/*.bin`; készítők: `scripts/props/valos_palyak.py`, `valos_ossze.py`.
- Nyomvonal (Melbourne, Mexikóváros, Las Vegas, Szingapúr, Baku): bacinger/f1-circuits, MIT licenc, a szövege lent.
- Nyomvonal (a többi 22 valódi pálya) és a vízparti városok partvonala (`scripts/props/valos_viz.py`): © OpenStreetMap contributors, Open Database License 1.0, Overture Maps- és
  Protomaps-kivonatból. A belőlük készült adat (`scripts/props/valos_vonal.json`, `tracks/valodi-vonalak.json`, `lib/valos-adat.js`, `assets/tex/valos/*.bin`) szintén ODbL 1.0 alatt használható.
- Rakpart, alagút, rácstorony, rácshéjas szálloda (`lib/valos-epit.js`, `lib/yas-szallo.js`): saját kód; a szálloda és a partok alaprajza © OpenStreetMap contributors, ODbL 1.0.
- Épületek, lelátók, boxépületek, környező utak: © OpenStreetMap contributors, Overture Maps Foundation (benne Microsoft és Esri Community Maps épületadatok), ODbL 1.0
  (Protomaps- és Overture-kivonatból, `scripts/props/valos_hazak.py`). A belőlük készült adat (`assets/tex/valos/*-h.bin`) szintén ODbL 1.0 alatt használható.
- Kosszobor talapzata, várrom, víztorony, Rocca (`assets/props/uj/v_*.glb`): saját modellek, `scripts/props/valos_modellek.py`.

## Márkabetű (2026-12-25)
- `assets/team/zen-dots.woff2`: Zen Dots, Copyright 2020 The Zen Dots Project Authors (https://github.com/googlefonts/zen-dots), SIL Open Font License 1.1 (https://openfontlicense.org).
- A ROSSA Alpenring nyomvonala saját, kitalált vonal.
- Domborzat: Terrain Tiles (Mapzen, AWS Open Data): EU-DEM – produced using Copernicus data and information funded by the European Union; SRTM, NED/3DEP, GMTED2010 – courtesy of the U.S. Geological Survey; ETOPO1 – NOAA; Contains public sector information licensed under the Open Government Licence v3.0 (UK Environment Agency); © Commonwealth of Australia (Geoscience Australia) 2017; INEGI, Continental relief, 2016; offene Daten Österreichs – data.gv.at.
- Erdők, vizek, beépített területek: © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium, CC BY 4.0.

```
Copyright (c) 2019-2025 Tomislav Bacinger

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Circuito del Garda: a valódi út és környéke (2026-12-29)

- Út, alagutak, hidak, a tó partvonala, a patak, épületek: © OpenStreetMap contributors, Overture Maps Foundation 2026-12-16.0, Open Database License 1.0. A belőlük készült adat (`lib/garda-adat.js`,
  `assets/tex/garda.bin`, `scripts/props/garda_vonal.json`, `tracks/valodi-garda.json`) szintén ODbL 1.0 alatt használható. Készíti: `scripts/props/garda_terep.py`.
- Domborzat: Terrain Tiles (Mapzen, AWS Open Data): EU-DEM – produced using Copernicus data and information funded by the European Union.
- Erdők aránya: © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium, CC BY 4.0.
- A távoli hegyek előre elkészített hálója és képei (`assets/tex/garda-hegy.bin`, `garda-hegy.webp`, `garda-hegy-n.webp`, készíti: `scripts/props/garda_hegy.py`) ugyanebből a három forrásból származnak: Terrain Tiles domborzat, ESA WorldCover 2021 felszínborítás (CC BY 4.0), OpenStreetMap/Overture tópart (ODbL 1.0).

## Pálmák és ciprus (2026-12-31)

- `assets/props/uj/p_fak.bin`, `assets/tex/p-ag.webp`, `assets/tex/p-fa.webp`, `assets/tex/p-fn.webp`: saját munka, Blenderben kódból modellezve (`scripts/props/palma_fak.py`). Átvett anyag nincs bennük.
