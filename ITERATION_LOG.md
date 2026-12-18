# ITERATION_LOG — APEX MOTORSPORT SIMULATION

Perzisztens fejlesztési napló Vale szabálya szerint: **iterációnként javíts, mérj,
tesztelj, értékelj, tervezz, javíts — visszarontás nem lehet, csak előre.**
Minden kör végén regresszió-ellenőrzés: menü, garázs, 3 autóosztály, 3 időjárás,
box (B), telemetria, érintőgombok, konzolhiba-mentesség, screenshot-összevetés
a referenciákkal. Csak javuló screenshot fogadható el.

## Kiinduló állapot (2026-12-18, első kiadás)

- `index.html` ~704 KB (egyfájlos, lokális Three.js 0.160 `lib/`), APK 3,2 MB,
  Vercel: https://apex-alpha.vercel.app, GitHub: HenrikFaul/Apex (privát).
- 3 osztály (Formula/GT3/Hypercar), 3 időjárás, 11 AI, box, telemetria, GLB-betöltés.
- Látvány: menük látványterv-alapúak; a 3D verseny prototípus-szintű
  (low-poly piramis-hegyek, egyszerű fák/épületek, sötét aszfalt, dobozos autók).
- Vale visszajelzése: „a játék még sehogy sem áll" + referencia-képek
  (ACC/Le Mans Ultimate szintű GT3 cockpit esőben, nedves tükröződés, spray,
  VELTRA R9 garázs, Nürburgring-szerű erdei pálya) és Assetgarázs GLB-modellek
  (Porsche 992 GT3 R: 489 304 tri / 35 MB; Ferrari 488 GT3: 411 750 tri / 53 MB;
  Mustang/McLaren/BMW/Toyota GT3 — CC BY-NC-SA).

## Iteráció 1 — Látvány- és játékélmény-ugrás + GLB-pipeline (2026-12-18)

### Cél
Screenshotokon felismerhető ugrás a referenciák irányába: részletes autók és
cockpit, sűrű pályakörnyezet (kerítés, lelátó, reklám), nedves tükröződés és
spray, egyedi livery-k; plusz nagy GLB-modellek (35–90 MB) befogadására kész
pipeline, hogy Vale fájljai azonnal beköthetők legyenek.

### Változtatás
- **Autók:** formázottabb loft-karosszéria; szárnyak véglemezzel és rajtszám-
  táblákkal (ajtó + véglemez), splitter/canardok, diffúzor-strakék, tükrök,
  LED fényszóró/DRL, féklámpa-sáv + villogó esőlámpa, hűtőrács-mesh textúra,
  karbon-szövés textúra, kerékjárat-ívek és bélés, küszöb, kipufogó-króm,
  antenna/cápauszony, tetőbeömlő, Formula halo/airbox/DRS/bargeboard/fékcsatorna.
  Kerekek: 10 küllős felni féktárcsával a küllők mögött, gumioldalfal-felirat,
  féknyereg minden autón, játékos GT3 arany felni (VELTRA referencia).
  Livery canvas-textúra mintavariánsokkal; minden AI egyedi szín/akcent/
  szponzor-felirat/szám (saját márkák, nem valós logók).
- **Cockpit:** bukókeret (A-oszlop/tetőív/ajtórudak), műszerfal középkijelzővel,
  részletes kormány (színes gombok, forgókapcsolók, LED-sor, élő kijelző),
  kesztyűs kezek, belső és oldalsó tükrök, animált ablaktörlő esőben,
  esőcsepp-textúra a szélvédőn. Formula: halo + tükrök + dash.
- **Pálya:** aszfalt kopással/repedéssel/felgumizott ívvel + roughnessMap,
  rázókő árnyékolt textúrával, kavicságy, zöld apron, rajtvonal (kockás),
  rajtkockák, boxutca-festés és boxhelyek, dupla szalagkorlát oszlopokkal,
  kétsoros gumifal, drótkerítés (catch fencing) mindkét oldalon, féktávjelző
  táblák (150/100/50), pályabírói posztok, reklámtáblák kerettel/oszloppal,
  lelátó közönséggel + banner + zászlók, boxépület garázsajtókkal és
  tetőegységekkel, irányítótorony APEX felirattal, reflektor-fénykúpok és
  fényfoltok éjszaka/esőben. Piramis-hegyek helyett három réteg zajos
  hegygerinc-sziluett köddel (haze). Fák: fenyő + lombos rétegek instanced,
  bokrok a pálya mentén.
- **Világítás/poszt:** ACES expozíció időjárásonként, bloom-küszöb, kitöltő fény,
  nedves aszfalt (roughness 0,09, envmap 2,1), féklámpa/fényszóró fénycsíkok
  az úton esőben/éjszaka, sűrűbb spray, sebesség-FOV + finom kamera-rázkódás +
  sebességvonal-vignetta, ütközési rázkódás és mély hang.
- **Játékélmény:** analóg gáz/fék rámpa, kerékpörgés rajtban, ellen-kormány
  segéd, AI rajtreakció és enyhe gumiszalag, szélzaj sebességgel, váltáshang,
  HUD: teljes 12-es időmérő torony, előtted/mögötted gap, pozícióváltozás-nyíl
  és rádióüzenet, utolsó kör jelzés, legjobb kör toast, eredményképernyő
  gap-ekkel és konfettivel dobogónál.
- **GLB-pipeline:** töltőképernyő haladással (streamelt olvasás + fázisok),
  automatikus orientáció/skálázás osztályhosszra/földre ültetés, kerék-node
  felismerés rig-mappal + pozíció-kvadráns tartalék, kerék-pivotok
  (forgás+kormányzás), anyagfinomítás (anizotrópia, envmap, clearcoat a
  fényezés-jellegű anyagokra), statisztika (tri/mesh/anyag/textúra),
  irány-megfordító gomb, szerző/licenc mezők → Kreditek képernyő.
  AI mezőny optimalizált beépített autókkal (LOD), játékos teljes GLB-vel.
- **Licenc:** ASSETS_LICENSES.md nyilvántartás; Kreditek képernyő a menüben;
  CC BY-NC-SA = csak nem kereskedelmi, szerzőmegjelöléssel.

### Mérés / teszt
- `node --check` a kinyert modul-JS-re: OK.
- Headless Chromium (SwiftShader, CDP pipe) screenshotok autopilot-szimulációval:
  főmenü, GT3 chase aranyóra, GT3 cockpit eső, Formula cockpit eső,
  Hypercar éjszaka, box. Konzolhiba: lásd a kör végi jelentést.
- Szintetikus GLB (`assets/models/vehicles/test_synthetic_gt3.glb`, saját
  generálású, Wheel_FL/FR/RL/RR + SteeringWheel node-okkal) betöltés-teszt
  a játék loaderével: statisztika és pivot-bekötés ellenőrizve.

### Értékelés a referenciákhoz
- GT3 cockpit esőben: bukókeret, kormány gombokkal/kijelzővel, kesztyű,
  ablaktörlő, cseppek, tükrök — megvan formázott geometriával; fotórealizmus
  nincs (böngészős WebGL, canvas-textúrák).
- Nedves aszfalt: tükröződés-érzet envmap + fénycsíkok + spray — irány helyes,
  valódi síktükrözés (planar reflection) még nincs.
- Környezet: kerítés, korlát, lelátó, reklám, erdőrétegek, gerincek — sűrűbb,
  de a fák/épületek továbbra is low-poly.
- Autók: felismerhetően részletes versenyautók, nem dobozok; a 489k tri-s
  GLB-szint csak a valódi modellek bekötésével érhető el.

### Következő lépés
1. Vale GLB-fájljainak bekötése (Porsche/Ferrari/Mustang…), optimalizálás
   gltfpack/meshopt + textúra-KTX2/WebP pipeline-nal (ARCHITECTURE.md).
2. Nedves síktükrözés vagy képernyőtér-tükröződés (SSR) a pályára.
3. AI-autók GLB-LOD változatai (egyszerűsített mesh, közös textúra-atlasz).

## Iteráció 2 — Pályarendszer: 28 pálya adatvezérelten (2026-12-18)

### Cél
Vale: „a világ összes F1 pályája legyen leképezve” — Monaco, Las Vegas,
Abu Dhabi, Singapore, Baku, Hungaroring kiemelten; NASCAR/GT/Le Mans irány.

### Változtatás
- Adatforrás: `workspace/apex-assets/tracks/tracks.json` (27 pálya: 24 F1 +
  Le Mans + Daytona + Nordschleife) beágyazott másolata + APEX Alpenring.
- CatmullRom zárt spline kontrollpontokból, `length_km` alapján 0,45×
  játék-skála (max 5,2 km), pályaszélesség típus szerint (utcai 11 m,
  állandó 13 m, Daytona 18 m), emelkedő az `elevation` leírásból.
- Pályaválasztó képernyő magyarul, 28 kártya (név/város/ország/hossz/
  kanyarok/típus/napszak/környezet), kiemelt jelöléssel; a napszak
  (`time_of_day`) állítja a világítást, Garázsban felülírható. `?track=monaco`
  URL-paraméter teszteléshez.
- Környezet-generátor `environment`+`landmarks` alapján:
  - város: felhőkarcolók világító ablakokkal (instanced, 3 textúra-variáns),
    neonfeliratok saját márkákkal (APEX/VELTRA/NORDWALD/MIRAGE/ALPENRING/
    LAGUNA), utcai lámpák, pálmafák;
  - kikötő: vízfelület envmap-tükröződéssel, jachtok árboccal;
  - sivatag: homoktalaj, alacsonyabb épületek, pálmafák;
  - természet: terep dombokkal, hegygerincek, erdő (Alpenring/Hungaroring/Spa…).
- Landmarkok: Las Vegas világító LED-gömb, Monaco alagút belső fényekkel +
  kaszinóépület oszlopokkal, Abu Dhabi világító hotel-ív a pálya fölött,
  Baku várfal + torony, Singapore óriáskerék kabinokkal.
- Minden pályán: rázókövek, dupla szalagkorlát, gumifal, drótkerítés,
  reklámtáblák, lelátó, boxépület, rajtgép, reflektorok, rajtkockák,
  boxutca-festés, minimap az aktuális vonalvezetéssel.

### Mérés / teszt
- Mind a 28 pálya felépítése automatizáltan ellenőrizve headless Chromiumban
  (selectTrack végigjárása): hiba nélkül, pályánként ~0,2–0,6 s építési idő
  SwiftShader környezetben (Alpenring terepe lassabb, optimalizálva).
- Screenshotok: Monaco, Las Vegas (éjszaka), Abu Dhabi + regresszió
  (főmenü, GT3 chase, cockpit eső, Formula cockpit, Hypercar éjszaka, box).
- Konzolhiba a végső körökben: nincs. `node --check`: OK.
- Asset-audit továbbra is FAIL a hiányzó külső high-poly assetek miatt
  (explicit MISSING_ASSET_ERROR, ez a szerződés szerinti állapot).

### Értékelés / caveat
- A vonalvezetések felismerhető, méretarányosított közelítések, nem GPS-pontos
  pályamásolatok; a városi díszlet generált, nem valós épületek másolata
  (valós kaszinó/hotel logókat nem használunk).
- Következő: pályánkénti finomítás (Monaco hajszálkanyar-szűkítés, Vegas
  Strip-egyenes neon-sűrűség), NASCAR ovál-specifikus bankelés, Le Mans
  hosszú egyenes + falvak, nedves síktükrözés.
