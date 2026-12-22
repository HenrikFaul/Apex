# ITERATION_LOG — APEX MOTORSPORT SIMULATION

## 2026-12-21 — P0 vezethetőség/nyomvonal/egyéniség/drift (László 14:03+14:08)

- Terv: workspace/apex-assets/p0-drive-plan/PLAN.md, 31 pályás státusz: STATUS-31.md.
- Vezethetőség (?nop0drive=1 kill): attack/yaw-lag, lágy súrlódási kör, trail-brake
  segéd, kis-sebességű lock, kifutó mu, segéd alapból 2. Szimulált teljes kör
  emberi inputtal: Hungaroring fal 5/3/2→0/0/0, Miami 5/3/2→0/0/0, Monaco 13/11/13→5/3/3
  (régi geometrián mérve; új nyomvonalon Monaco audit PASS, Rmin 17,3 m).
- Monaco eltűnés gyökérok: visszaforduló kontrollpontok 141° törés/Rmin 12,7 m
  ~1 km-nél, út önmagára hajtódott. Mind a 31 pálya audit: 21/31→26/31 PASS szigorú
  geometriai küszöbbel (5 FAIL valós hajtű, Rmin≥12,6 m), végigjárás 31/31.
- Valós nyomvonal mind a 31 pályán: 814 új kontrollpont, forgásirány-hiba 19/26→0/26,
  Suzuka nyolcas híd e-mezővel, kill ?layout=old. Részleges: Le Mans/Nürburgring plafon,
  Qiddiya feltételezett.
- Egyéniség mind a 31 pályán (?nop0identity=1): szélesség/kerb/kifutó/fal-közelség/
  emelkedés/tapadás/köd/sűrűség/kártya-címke, nincs új mesh/draw.
- Drift (?nop0drift=1): nagy gomb desktop+mobil, slip-kijelzés, állapotgép,
  ellenkormányzással ≥2,9 s tartható drift 60/90/130 km/h-n, sima visszahozás.
- Melléklelet: szintaxishiba az index.html-ben (játék nem bootolt) javítva.
- Pontozás: növényzet 7,2 fény 7,7 anyag 7,4 mezőny/kamera 6,8 HUD 8,0 geometria 4.
  Nem cinematic kész. Forrás játékosautó 935 036 tri (cél ≥2M).


Perzisztens fejlesztési napló Vale szabálya szerint: **iterációnként javíts, mérj,
tesztelj, értékelj, tervezz, javíts — visszarontás nem lehet, csak előre.**
Minden kör végén regresszió-ellenőrzés: menü, garázs, 3 autóosztály, 3 időjárás,
box (B), telemetria, érintőgombok, konzolhiba-mentesség, screenshot-összevetés
a referenciákkal. Csak javuló screenshot fogadható el.

## Iteráció 2026-12-18 — Qiddiya Speed Park cinematic (László referencia-képei/videói)

- Új pálya: qiddiya (30. pálya a választóban), 21 kanyar, 7,2 km névleges,
  éjszakai preset, meredek emelkedők, tracks.json + beágyazott TRACK_DB.
- Cinematic elemek saját assetekkel/feliratokkal: Tuwaiq sziklafal
  fényvetítéssel (3 szegmens), világító Blade-gyűrű LED-pontokkal és
  forgó lézersugarakkal, emelt szakasz LED-oldalfala görgő felirattal
  (2 szakasz), hullámvasút mozgó szerelvénnyel, vízpark medencékkel/
  csúszdákkal/vízeséses sziklaheggyel, íves LED-stadiontető, tűzijáték
  rendszer (6 kilövő, rakéta+robbanás fázis), terasz-lelátók tömeggel,
  kivetítők, gyalogoshidak, pálmasorok, festett SPEED PARK/BLADE aszfalt.
- Mérés: 1682 mesh, 39 instanced (4489 instance), 262 731 háromszög,
  konzolhiba 0. Vizuális regresszió Qiddiya/Las Vegas/Monaco/Baku
  8/8 PASS, fekete-arány <=0,084.
- Screenshotok: screenshots/iter-qiddiya-{blade,coaster,waterpark,
  stadium,start}.png. Caveat: böngészős WebGL, képkocka-pontos másolás
  nem lehetséges; felismerhető cinematic hatás procedurális skinekkel.

## Iteráció 2026-12-18 — GLB alapértelmezés + rajtkapu (Vale screenshotja alapján)

- **Gyökérok:** alapértelmezésben `cfg.glb=null` volt, ezért a játékos
  beépített low-poly autóval indult; a rajt nem várta meg az AI LOD
  parse-t, így az ellenfelek is beépített doboz-autók voltak
  (43-as számú karosszéria Vale képernyőképén).
- **Alapértelmezett játékosautó GLB:** indításkor automatikusan,
  kattintás nélkül töltődik az osztály alapmodellje (GT3: Porsche
  992 GT3 R 240 609 háromszög, Formula: Red Bull RB16B, Hypercar:
  Ferrari 499P). Osztálykártya-kattintás is GLB-t tölt. Beépített
  low-poly csak külön „vész-tartalék" gombbal választható
  (`cfg.builtinExplicit`, `?builtin=1` teszt-paraméter).
- **Rajtkapu:** versenyindításkor töltőképernyő várja meg a játékos
  GLB-t és legalább 6 AI LOD modellt (3 párhuzamos parse,
  in-flight dedupe); az AI mezőny így mindig GLB. Low-poly mezőnnyel
  csak az „AZONNALI RAJT BEÉPÍTETT AUTÓKKAL" külön gombbal lehet
  indulni. GLB-hiba esetén explicit hibaüzenet, néma helyettesítés
  nincs.
- **Előtöltési prioritás:** aktuális kategória játékos high-poly →
  aktuális LOD → aktuális high → többi LOD → többi high. Előtöltés
  szünetel játékos-betöltés és rajtkapu alatt; AI LOD parse
  kerék-szétválasztás nélkül gyorsabb (nevesített kerekek pivotot
  kapnak). Fényszóró-kúp opacity csökkentve (óriás dómok ellen).
- **Teszt** (`apex-assets/tools/test_glb_field.mjs`, headless
  SwiftShader, Las Vegas): alapértelmezett Porsche GLB kattintás
  nélkül 46,2 s, rajtkapu kész 226,1 s (CPU-renderelés, valódi
  GPU-n nem mérvadó), játékos GLB 240 609 háromszög, **AI 11/11
  GLB**, pool 8 modell (53 643–434 535 háromszög), konzolhiba 0,
  PASS. Screenshot: `screenshots/glb-field-las-vegas.png`.
  Vizuális regresszió kiemelt pályákon (Monaco, Las Vegas,
  Hungaroring, Le Mans, Nürburgring GT): **10/10 PASS**, hiba 0.
- **Godot ág ellenőrizve:** alapértelmezett autó ott is GLB
  (2024 Porsche 992 GT3 R), AI 11 LOD modell, headless verseny
  Las Vegas pályán hiba nélkül indult, MISSING_ASSET_ERROR nincs —
  módosítás és újraexport nem kellett.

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

## Iteráció — F1 GLB modellek bekötése (2026-12-18)

### Cél
Vale 10 feltöltött F1 modellje (SF71H, RB16B, SF-26, RB22, Audi R26,
Cadillac MAC-26, R.S.18, MP4/23, F60, PS01) játszható Formula autóként,
AI LOD mezőnnyel, visszarontás nélkül.

### Mérés (audit)
- Nyers GLB összesen ~337 MB, 125k–739k háromszög modellenként.
- 6 modell összeolvasztott mesh (baked kerekek), 4 modellen nevesített
  kerék-node, RB16B-n DRS node. Részletek: workspace/apex-assets/f1/AUDIT.md.

### Változtatás
- Optimalizálás glTF-Transformmal: dedup/prune/weld/simplify
  (meshoptimizer), WebP textúra (játékos max 1024, LOD 512), Meshopt
  geometria-tömörítés. Játékos: 2,7–4,7 MB / 113k–252k tri;
  AI LOD: 1,0–2,5 MB / 45k–104k tri.
- Meshopt dekóder bekötve (lib/addons/libs/meshopt_decoder.module.js,
  MIT), GLTFLoader.setMeshoptDecoder.
- Garázs: FORMULA 1 MODELLEK kártyák (év, csapat, háromszög, MB),
  töltőképernyő, automatikus skálázás 5,6 m-re, földre ültetés,
  modellenkénti cockpit-kamera, baked modelleknél statikus kerék
  (allowBaked, explicit jelöléssel a státuszban), nevesített
  kerekeknél forgás+kormányzás (LF/RF/LR/RR mintákkal bővítve).
- AI mezőny: 6 LOD modell háttérben előtöltve, klónozva (megosztott
  geometria/anyag), amíg nincs kész, beépített autók.
- Hosztolás: közvetlen fájl (assets/models/vehicles/f1/) vagy
  chunk-manifest (assets/chunks/manifest.json, 80 KB-os darabok,
  sha256 ellenőrzéssel előkészítve: workspace/apex-vercel-assets/).
- Licenc: ismeretlen, nem kereskedelmi, Kreditek + ASSETS_LICENSES.md.

### Teszt
- Headless Chromium screenshotok: SF71H Monaco, RB16B Las Vegas,
  SF-26 Abu Dhabi + regresszió (menü, garázs F1 kártyák, 28 pálya).
- Hibajavítás teszt közben: baked modellnél hiányzó kerék-pivot
  összeomlást okozott — javítva, explicit státuszjelzéssel.

### Értékelés / következő
- A játékos autó most valódi high-poly F1 modell; a baked kerekek
  statikusak (6 modell), kerék-szétválasztás geometria alapján
  következő iteráció lehet.
- GT3/NASCAR/Le Mans modellek Vale feltöltésére várnak; ugyanez a
  pipeline fogadja őket.

### Iteráció 2 — fény/kamera/környezet (screenshot-összevetés alapján)
- Hiány: Monaco/Abu Dhabi épületek sötét kockák, Vegas túl sötét,
  GLB autó ellenfényben fekete, chase kamera távoli.
- Javítás: nappali/éjszakai épület-textúra (világos homlokzat,
  tükröződő ablakok nappal; kisebb lit ablakok éjjel), hemi/fill
  erősítés, játékost követő derítőfény, GLB envMapIntensity 1,55,
  közelebbi/alacsonyabb chase kamera, GLB fénycsíkok + fényszóró
  (eső/éjszaka), AI-előtöltés csendes (nem takarja a képernyőt).
- Teszt: Monaco screenshot újra, konzolhiba nincs, regresszió OK
  (10 F1 kártya, 3 osztálykártya, 28 pálya).
- Kapu-állapot: részben teljesül; baked kerekek, GT3/NASCAR/Le Mans
  modellek és síktükrözés hátra van (lásd jelentés).

## Iteráció — baked kerekek, síktükrözés, Neon City, telemetria (2026-12-18)

### Új referencia-kapu (Vale, 2026-12-18 07:49)
GT7/LMU sűrű GT3 mezőny, Nürburgring-csata, nedves naplemente,
VELTRA garázs/kollázs (műhely, kormány, pilótaprofil), Asphalt neon
város sárkánnyal, APEX telemetria-HUD (G-load, futómű, gumihő,
szektorok, fékhő, FFB). Ezek beépültek a minőségi kapuba.

### 1. Baked kerék-szétválasztás — KÉSZ, 6/6
- Runtime geometria-partíció a loaderben (`splitBakedWheels`):
  gumi/felni anyagminták (tyre/tire/tread/sidewall/rim/wheel hub)
  alapján, kvadráns-klaszterekből számolt kerékközéppontokkal,
  biztonsági feltételekkel (klaszter ≥800 bejegyzés, átmérő
  0,5–1,0 m, |x|≥0,5, tengelytáv ≥2,2 m, ≥4000 áthelyezett tri).
  Sikertelenség esetén explicit baked státusz, modell nem törik.
- Igazolás: mind a 6 baked modellnél (SF71H, R.S.18, Audi R26,
  Cadillac MAC-26, SF-26, RB22) a szigorú rig-ellenőrzés már csak
  a `SteeringWheel` node-ot hiányolja — a 4 kerék megvan.
  SF71H: 61 459 áthelyezett háromszög, középpontok FL/FR
  (±0,66; 0,29; −1,76), RL/RR (±0,69; 0,29; +1,40).
  RB22: 35 446 tri, FL/FR (±0,66; 0,32; −1,74), RL/RR
  (±0,70; 0,32; +1,31). Pivotok: Wheel_FL/FR/RL/RR, forgás +
  első kormányzás játékosnál és AI LOD klónoknál is.
- Kormány-node továbbra is hiányzik a 6 baked modellen (explicit
  státusz a Garázsban: „szétválasztott forgó/kormányzó kerekek").
- Chunk-asset nem változott (runtime partíció), manifest változatlan.

### 2. Nedves síktükrözés — KÉSZ
- Saját planar reflector: 512×256 render target, tükrözött kamera,
  projektív mintavétel aszfalt-zaj torzítással, távolság-fade,
  fényerő-alapú alfa. Csak esőben (erősség 0,34) és éjszaka
  (0,24), low minőségen ki, FPS-őr visszalépéskor kikapcsolja.
  Nincs oblique frustum clipping (közelítés, caveat).
- Féklámpa/fényszóró fénycsík AI GLB autókon is.
- Screenshot: round-rain-reflector.png, round2-vegas-night.png,
  round2-neon-gate.png — tükröződés látható a pályafelületen.

### 3. Pálya-sűrítés + Neon City — KÉSZ
- Városi sűrűség pályánként: Singapore (skip 0,10, magasság
  42+0–155), Las Vegas (0,14, neon 0,42), Baku (0,20), Monaco
  (0,16), Neon City (0,08, neon 0,55).
- Singapore: híd világító kábelekkel, öböl-tornyok hajó-tetővel,
  óriáskerék (animáció javítva). Baku: szemközti várfal, 3
  lángtorony-jellegű torony. Monaco: hajszálkanyar szoros falakkal.
  Hungaroring: trikolór zászlósor, második lelátó.
- ÚJ pálya: Neon City (29. pálya) — éjszakai utcai, neonfeliratok,
  cseresznyefák, sárkány-kapu neon gerinccel/világító szemmel,
  nedves tükröződés.
- Természeti pályák: kemping-sátrak + lakóautók (7 klaszter),
  fa-generálás középpontja javítva (envCenter).

### 4. Világítás — finomítva screenshot alapján
- Éjszaka: exposure 1,26, hemi 0,78, fill 0,24; ablak-emissive
  1,35→0,8 és bloom 0,85→0,55 (kiégett ablakok ellen).
- Aranyóra exposure 1,17, eső 1,19. Hegygerincek alacsonyabbak/
  távolabbiak/párásabbak. Chase kamera minimum-magasság emelve.

### 5. Mezőny/effektek/HUD/menük (új referencia-kör)
- Szorosabb csata: gumiszalag 260→170 m, AI követési tartalék
  +2,5→+1,4 m/s.
- Új részecskék: fékfüst (játékos blokkolás/drift + AI fékezés),
  kipufogó-láng (váltás/gázelvétel, AI fékezés vége), AI
  rázókő-szikra. Meglévő: spray, szikra, por.
- Telemetria-HUD panel magyarul: G-load kör + oldal/hossz G,
  fékhő sáv, futómű-út 4 oszlop, szektoridők (tárolt
  sectorTimes), gumihő/nyomás és időmérő torony gap-ekkel már
  megvolt. T billentyű: telemetria+torony ki/be.
- Új képernyők: MŰHELY/FUTÓMŰ (rugómerevség → karosszéria-dőlés,
  kerékdőlés), KORMÁNY-BEÁLLÍTÁS (érzékenység, holtjáték, FFB),
  meglévő garázs/pilótaprofil mellé, látványterv-hátterekkel.

### Teszt / regresszió
- JS szintaxis OK (node --check kinyert modulon).
- 29/29 pálya felépült hiba nélkül, 178–1440 ms/pálya
  (SwiftShader). Menü, műhely, kormány, profil, garázs
  screenshotok; 3 osztály (GT3 128, Formula 137, Hyper 136 km/h
  szimulált lépések után); box B gombbal nyit (mode=pit);
  telemetria értékek élnek; konzolhiba: nincs.
- Screenshotok: screenshots/round-*.png, round2-*.png.
- Kerék-forgás igazolás numerikusan: SF71H pivotok rotation.x=2,4,
  Wheel_FL kormányzás rotation.y=0,42 beállítva és visszaolvasva.
  A 240k háromszöges modell screenshotja SwiftShaderben
  timeoutba futott (tesztkörnyezet-korlát, nem játékhiba).

### Minőségi kapu állapota
- [x] Baked kerekek forgás+kormányzás (6/6)
- [x] Nedves síktükrözés eső/éjszaka, teljesítmény-őrrel
- [x] Singapore/Baku/Hungaroring/Monaco/Vegas sűrítés
- [x] Neon City pálya neonnal, cseresznyefával, sárkány-kapuval
- [x] Telemetria-HUD (G, fékhő, futómű, szektor, gumi, torony)
- [x] Műhely/kormány képernyők, garázs, pilótaprofil
- [x] Fékfüst/kipufogó-láng/szikra/spray effektek, szorosabb AI
- [ ] GT3/Hypercar/NASCAR/Le Mans high-poly GLB (Vale fájljaira vár)
- [ ] Valódi HDRI/4K PBR, SSR, fotorealizmus (böngészős korlát)
- [ ] Daytona bankelés, Le Mans falvak/hosszú egyenes, GPS-pontosság
- [ ] Baked modellek kormány-node-ja (geometria nem választható szét
      biztonságosan — explicit státusz marad)

### Őszinte caveat
A 3D látvány továbbra is böngészős WebGL prototípus-szint: a
referencia-képek (GT7/LMU/ACC) fotorealizmusát nem éri el.
A menük látványterv-alapúak, a pályák felismerhető közelítések,
nem GPS-pontos másolatok. Deploy/GitHub/APK a fő agent feladata.

## 2026-12-18 — Sketchfab GT3 + Hypercar + NASCAR + Formula + utcai sport (68 modell)

### Cél
Vale Sketchfab API-tokenjével letöltött 68 modell bekötése:
GT3 20, Hypercar 12, NASCAR 6, Formula 8 (a meglévő 10 F1 mellé),
utcai sport 22. Audit: workspace/apex-assets/sketchfab/AUDIT.md.

### Változtatás
- Audit minden modellre (tri, mesh, textúra, kerék-node, méret,
  szerző, licenc). McLaren 720S / Huracán EVO és néhány további
  modell textúra nélküli, anyag-színű forrás.
- Optimalizálás glTF-Transform + WebP + Meshopt: játékos
  jellemzően 108–299k tri / 1,2–5,7 MB (Audi R8 LMS 687k / 8,0 MB,
  simplify-korlát), AI LOD 42–114k tri.
- Garázs-kártyák kategóriánként (GT3 20, Hypercar 12, NASCAR 6,
  Formula 8, utcai 22, F1 10 = 78 autó), név/szerző/licenc/tri/MB,
  töltőképernyő, skálázás (GT3 4,85 m, Hypercar 5,0 m, NASCAR
  5,3 m, Formula 5,6 m, utcai modellenként), földre ültetés,
  modellenkénti cockpit-kamera, AI LOD mezőny klónokkal.
- Auto menetirány-fordítás kerékpozíció alapján (vecarz modellek
  orra +Z felé nézett: Ferrari 296, Mustang screenshottal igazolva),
  kerék-node validálás (lebegő kerék ellen), baseRotY megőrzés.
- Chunk-manifest 20 → 156 modell (4621 chunk, 356 MB), sha256
  visszaillesztéssel ellenőrizve; F1 chunkok változatlanok.
- Kreditek + ASSETS_LICENSES.md szerzőnként/licencenként
  (CC BY / CC BY-NC-SA, nem kereskedelmi).

### Mérés / teszt
- Kártyák: GT3 20, Hypercar 12, NASCAR 6, Formula 8, utcai 22,
  F1 10; 29 pálya.
- Screenshotok: Porsche 992 GT3 R Nürburgring, Ferrari 296 GT3
  Monaco, Mustang GT3 Daytona, Ferrari 499P Le Mans, NASCAR
  Camaro Daytona, Revuelto Neon City, McLaren MCL38 Silverstone.
- SwiftShaderben modellbetöltés 70–150 s (CPU-renderelés, nem
  mérvadó GPU-ra); AI LOD háttértöltés ugyanígy lassú, ezért a
  screenshotokon az AI mezőny részben beépített autókból állt,
  korábban GT3 LOD klónok igazolva (11 AI GLB).
- Regresszió: menü/garázs, box B gomb, telemetria, konzolhiba.

### Minőségi kapu állapota
- [x] GT3 high-poly GLB játékos + LOD mezőny (20 modell)
- [x] Hypercar high-poly GLB (12), NASCAR (6), Formula +8, utcai 22
- [x] Szerző/licenc minden modellen, Kreditekben is
- [ ] Audi R8 LMS simplify (687k tri marad), McLaren LOD 210k
- [ ] Néhány modell tengelyaránya szokatlan (GR010, Porsche 963,
      NASCAR Camry, Chiron) — vizuális finomítás következő kör
- [ ] Valódi HDRI/4K PBR, SSR, fotorealizmus (böngészős korlát)

### Őszinte caveat
A modellek valódi high-poly GLB-k, de a környezet továbbra is
generált low-poly, a pályák közelítések; GT7/LMU fotorealizmus
böngészőben nem érhető el. Deploy/GitHub/APK a fő agent feladata;
a chunk-csomag 356 MB / 4621 fájl, deploy előtt érdemes mérlegelni.


## Iteráció — Las Vegas cinematic + előtöltés + terep-bugfix (2026-12-18)

### Las Vegas
- Cinematic kit (újrahasznosítható típusok + canvas-skinek):
  hotelTorony, íves torony, LED-gömb, neonfelirat, pálmasor,
  lelátó tömeggel, gyalogoshíd, óriáskivetítő, szökőkút-tó,
  óriáskerék, Eiffel-torony, festett aszfalt, távoli skyline.
  Skill: workspace/custom-skills/cinematic-track-builder/SKILL.md.
- Screenshot-körök javításai: homlokzat-irány (placeOnTrack +z a
  pálya felé), híd-orientáció és tükrözött felirat, íves torony
  homlokzata kifelé, Sphere/óriáskerék közelebb és nagyobb,
  generikus épületek ritkítása + landmark-kizárási sugarak,
  pálmafrond orientáció/alpha, kerítés dupla-repeat és korlát
  fémesség okozta fekete sávok megszüntetése.
- Mérés (headless, SwiftShader): 1674 mesh, 18 instanced,
  3730 instance, 259 604 háromszög, konzolhiba 0.
  Screenshotok: screenshots/vegas-1..6-*.png.

### Automatikus előtöltés
- 156 fájl (78 LOD + 78 high), sorrend: aktuális kategória LOD ->
  többi LOD -> aktuális high -> többi high; 3 worker, chunk-fetch
  limiter 8, Cache Storage apex-models-v1.
- Teszt: 1. futás 12 LOD / 26,3 MB letöltve, cache 12 kulcs;
  2. futás ugyanaz a 12 cache-ből, 0 MB letöltés. Parsed LOD
  LRU max 14; versenyben AI 11/11 GLB klón. Konzolhiba 0.
- Őszinte szám: teljes első letöltés ~356 MB (manifest-méret),
  utána cache-ből megy; adatspórolás (saveData) esetén csak az
  aktuális kategória töltődik. Verseny közben a nem lényeges
  előtöltés szünetel.

### Terep/kamera bugfix (Vale screenshotjai)
- Gyökérok (igazolt): korlát/oszlop InstancedMesh túlcsordulás
  (332 férőhely, 334 instance) -> szemét instance-mátrixok óriás
  síkokként. Emellett: durva terep-facettek (22,6 m rács) gyors domb-
  felfutással átvágták a pályát/kamerát; hegygerinc-gyűrűk túl
  közel/magasan (1700 m, 250-440 m) tömör síkként hatottak;
  chase kamerának nem volt ütközésvizsgálata (pörgéskor épületbe
  ment); nearestIdx ±70 ablaka párhuzamos pályaszakaszra ugorhatott.
- Javítás: 150-es terep-rács (14 m), 85 m lapos folyosó,
  dombok 560 m-en felfutva, by-9..by+24 korláttal, 34 m-en belül
  terep mindig út alatt; gerincek extent+1750/2300/2900 m,
  68/125/190 m; kamera raycast-ütközés + minimum-magasság;
  nearestIdx ±28.
- Vizuális regresszió (WebCaseDriver-módszer): pályánként
  rajt+közép screenshot, fekete-arány < 0,45, |lat| < 14,
  konzolhiba 0, egy újrapróbálás. Részhalmaz (Monaco, Vegas,
  Le Mans, Nürburgring, Hungaroring): 10/10 PASS,
  fekete-arány 0-0,06.
- Regresszió: 29/29 pálya épül, box B -> pit mód, telemetria OK,
  konzolhiba 0.

## Iteráció 2026-12-18 — Orientáció + környezet (Vale: fejjel lefelé autók, gyerekrajz környezet)

- Audit 156 fájl, 82 gyanús; gyökérokok: Y-hossz, duplikált geometria,
  visible-only bbox hiánya (Box3 rejtett mesh-t is számol), fehér anyagok.
- Javítás: MODEL_FIX, pruning 0,32 magasságarány-küszöbbel, ground-pass,
  pivot-validálás, tint, rajtrács-eltolás, környezet-sűrítés.
- Mérés: BMW magasság 2,96→1,44 m; Alpine 1,32 m; AI minYrel 0;
  screenshotok screenshots/models/, screenshots/env-*.png.
- Caveat: BMW livery részben fehér marad (forrásanyag), Godot csomag
  újraexport hátravan, minden 78 autó vizuális ellenőrzése nem teljes.

## Iteráció 2026-12-18 16:30 — Monaco + Abu Dhabi cinematic

- Hiány: Vegas cinematic szintje mellett Monaco/Abu Dhabi generikus
  városi díszlet volt (sötét kockák, kevés landmark).
- Monaco: 7 világos mediterrán lakótorony (saját feliratok), 3
  sziklaoldal teraszfalakkal, uszoda-sikán medencékkel/napernyőkkel,
  2 kikötői lelátó, 3 óriáskivetítő, gyalogoshíd (MONACO felirat),
  pálmasorok, festett MONACO aszfalt; generikus sűrűség ritkítva
  (skip .16→.58), landmark-kizárási sugarak.
- Abu Dhabi: éjszakai preset (alkonyból éjszakába, LED olvasható),
  vörös tetős APEX ARENA, 2 íves LED-torony, 3 hotel-torony,
  szökőkút-tó, óriáskerék, 2 lelátó, 3 kivetítő, 2 gyalogoshíd
  (ABU DHABI felirat — korábban LAS VEGAS maradt, javítva),
  cián/magenta fénycsíkok, pálmasorok, festett ABU DHABI aszfalt;
  generikus skip .62. Meglévő hotel-ív megmaradt.
- Javítás screenshot-körben: szikla-kúpok pályára lógtak → kisebb,
  távolabb; lelátó-tető túl közel → offset növelve; aréna közelebb.
- Mérés: Monaco 1728 mesh / 213 466 tri, Abu Dhabi 1590 mesh /
  245 312 tri (SwiftShader). Vizuális regresszió Monaco/Abu
  Dhabi/Las Vegas 6/6 PASS, fekete-arány ≤0,055, konzolhiba 0,
  node --check OK. Screenshotok: screenshots/iter-*.png.
- Caveat: környezet továbbra is generált low-poly, nem fotoreális;
  Godot ág ebben a körben nem változott (böngészős iteráció),
  újraexport nem kellett. Következő: Daytona bankelés, Le Mans
  falvak/hosszú egyenes, Singapore cinematic.

## Iteráció 2026-12-18 18:30 — Singapore cinematic

- Hiány: Vegas/Monaco/Abu Dhabi cinematic szintje mellett Singapore
  generikus toronyerdő volt, durva óriáskerékkel és hajó-tető
  dobozzal.
- Új típusok ugyanazzal a kittel: hajó-tetős hármas torony
  (VELTRA BAY felirat, fedélzeti medence-sáv, fák), tüskés
  kupolapár (300 instanced tüske, pulzáló emissive), 7 fás
  szuperfa-liget (instanced fénypontok, színciklus), lótusz-
  múzeum, Flyer óriáskerék, szökőkút-tó, 6 feliratos torony,
  3 lelátó, 4 kivetítő, 2 gyalogoshíd (APEX · SINGAPORE),
  pálmasorok, festett SINGAPORE/MARINA BAY aszfalt, fehér-kék
  fénycsíkok. Régi durva Singapore-blokk törölve.
- Screenshot-körök javításai: landmark-offsetek (hajó-torony
  távolabb, kupola/lótusz/Flyer takarásból ki), generikus
  sűrűség ritkítva (skip .10→.74, magasság 42+155→30+92),
  landmark-kizárási sugarak; éjszakai síktükrözés .24→.13
  (túl tükörszerű volt száraz éjszakai pályán); tömeg-textúra
  emissive .52→.34; íves torony fin-emissive .34→.16;
  óriáskivetítő helyszín-felirat paraméterezve (korábban minden
  pályán LAS VEGAS állt).
- Mérés: 1715 mesh, 43 instanced (4556 instance), 268 900 tri,
  konzolhiba 0. Vizuális regresszió Singapore/Vegas/Monaco/
  Abu Dhabi 8/8 PASS, fekete-arány ≤0,121. node --check OK.
  Screenshotok: screenshots/iter-singapore-*.png.
- Caveat: környezet továbbra is generált low-poly, nem
  fotoreális; Godot ág nem változott, újraexport nem kellett.
  Következő: Daytona bankelés, Le Mans falvak/hosszú egyenes,
  Baku cinematic.

## Iteráció 2026-12-18 19:39 — Baku cinematic

- Hiány: Vegas/Monaco/Abu Dhabi/Singapore cinematic szintje mellett
  Baku generikus toronyerdő volt, durva kúp-lángtornyokkal és
  textúra nélküli várfallal.
- Új típusok ugyanazzal a kittel: lángtorony-hármas (lathe-profil,
  148/172/132 m, LED lángnyelv-bőr, pulzáló emissive), Szűz-torony
  jellegű kőtorony (csipkézett párkány, támpillér), feltekert
  szőnyeg-múzeum mintás bőrrel és spirál-véggel, csavart torony
  (17 forgatott szint), zászlórúd-tér hullámzó APEX-zászlóval,
  óriáskerék, szökőkút-tó, 6 világos kő/üveg feliratos torony
  nappali bőrrel, 3 lelátó, 4 kivetítő, 2 gyalogoshíd
  (APEX · BAKU), pálmasorok, festett BAKU/CASPIAN BOULEVARD
  aszfalt, türkiz/vörös fénycsíkok. Régi kúp-lángtornyok törölve;
  várfal kőtextúrát kapott.
- Screenshot-körök javításai: lángtornyok közelebb/magasabbra és
  a takaró szálloda átkerült a túloldalra; generikus sűrűség
  ritkítva (skip .20→.76, magasság 26+105→20+54),
  landmark-kizárási sugarak; íves torony fin-színe kőszínre
  (zöld lapként lógott ki); Szűz-torony távolabb a pályahuroktól.
- Mérés: 1666 mesh, 41 instanced (4163 instance), 246 652
  háromszög, konzolhiba 0. Vizuális regresszió Baku/Singapore/
  Las Vegas/Monaco 8/8 PASS, fekete-arány ≤0,076. node --check OK.
  Screenshotok: screenshots/iter-baku-*.png.
- Caveat: környezet továbbra is generált low-poly, nem
  fotoreális; Godot ág nem változott, újraexport nem kellett.
  Következő: Daytona bankelés, Le Mans falvak/hosszú egyenes.

## 2026-12-18 — Asphalt módszertan iteráció
- Fájllista-elemzés: 4 773 fájl, 97% hash-nevű konténer, manifest-vezérelt csomagolás.
- Implementálva: drift-lánc, near-miss, takedown, shockwave, stílus-HUD.
- Következő: ramp/airtime, textúra-atlasz, s-ablak culling.

## Iteráció 2026-12-18 20:04 — Daytona bankelés + speedway cinematic

- Hiány: Daytona lapos, generikus park/kemping környezet volt, döntött
  kanyar nélkül (baseline screenshot), pedig a 31 fokos bankelés a
  pálya lényege.
- Bankelés-rendszer (minden pályára): mintánkénti banks[] görbületből,
  Daytona max 26 fok (valós 31 fok 18 m úton 10,8 m szintkülönbség
  lenne), Zandvoort ~11 fok, máshol enyhe camber; körkörös simítás.
  Út/kerb/runoff/korlát/kerítés/fal/festés követi (bankY), játékos és
  AI magassága + karosszéria-dőlése is, tapadás-bónusz döntött íven
  (játékos mu +38%·tan, AI kanyarsebesség +55%·tan).
- Daytona cinematic: tri-ovál lelátófal (5 lelátó, 125-160 m),
  pontozótorony APEX 500 táblával, infield tó + 5 garázs/vendéglátó
  épület, 4 kivetítő, 2 gyalogoshíd, infield pálmasorok, festett
  DAYTONA/TRI-OVAL aszfalt, zöld infield talaj, generikus tornyok
  és kikötő/jachtok kikapcsolva. Lelátó-kit javítás: tömegsík
  előrébb + erősebb emissive, világosabb beton/tető.
- Mérés: 1523 mesh, 36 instanced (3580 instance), 225 878
  háromszög, bankMax 26 fok, konzolhiba 0. Screenshotok:
  screenshots/iter-daytona-*.png. Vizuális regresszió
  Daytona/Zandvoort/Baku/Monaco/Le Mans 10/10 PASS,
  fekete-arány <=0,016, node --check OK.
- Caveat: környezet továbbra is generált low-poly; Godot ág nem
  változott, újraexport nem kellett. Következő: Le Mans falvak/
  Mulsanne, Miami stadion, Suzuka óriáskerék.

## 2026-12-18 — Taxonómia 973 kategória + 40 ügynökös asset-gyártás
- Taxonómia 397 → 973 kategória (+576), 16 ág, 1013 kapcsolat, validátor 0 hiba.
- 40 párhuzamos gyártó ügynök: 40 csomag workspace/apex-assets/generated/ alatt, ~1164 asset-definíció, 817 JSON, 814 PNG, 17 WAV, 40 README, 40 generátor, 108,8 MB. Saját generált assetek, kitalált márkák.

## Iteráció 2026-12-18 20:29 — Le Mans cinematic (falvak + Mulsanne)

- Hiány: Le Mans generikus erdei pálya volt (baseline screenshot:
  1341 mesh / 523 077 háromszög), falu, híd és Mulsanne-identitás
  nélkül, miközben Vegas/Monaco/Abu Dhabi/Singapore/Baku/Daytona
  már cinematic szintű.
- Új típusok ugyanazzal a kittel: francia kőház (zsalugáteres,
  virágládás canvas-bőr, meredek pala-/cseréptető prizma-geometriával),
  templom óratoronnyal és sisakkal, íves endurance-híd
  (VELTRA · LE MANS 24H banner, saját márka).
- Összeállítás: 35 kőház 6 faluszakaszban (Mulsanne vége, Arnage,
  Veltra-kanyarok, cél előtt; CAFE SARTHE / BOULANGERIE /
  HOTEL DU CIRCUIT feliratok), 2 templom, íves híd a célegyenes
  után, óriáskerék, 4 lelátó (Tertre Rouge, Arnage,
  Veltra-kanyarok, Le Mans 24H), 4 kivetítő, 2 gyalogoshíd,
  Mulsanne nyárfa-fasor (66 fa, instanced), 16 reflektoroszlop
  (éjszakai endurance), 50 kőfal-szakasz (instanced), festett
  LE MANS / MULSANNE / ARNAGE aszfalt. Landmark-kizárási zónák
  a fák ellen (clearZones). Lelátó-kit tetőanyaga világosítva
  (oldalnézetben sötét lap volt).
- Screenshot-kör javítása: Veltra-kanyarok lelátó .82→.845 és
  offset +38→+46 (kamera mellé lógott); mesh-keret miatt híd-
  szegmens 13→8, kémények és lelátósorok ritkítva.
- Mérés: 1583 mesh (+242 a baseline-hoz, kereten belül),
  52 instanced (12 973 instance), 526 261 háromszög (+3184),
  konzolhiba 0, node --check OK. Screenshotok:
  screenshots/iter-lemans-*.png (baseline-lemans-*.png az előtte).
  Vizuális regresszió Le Mans/Daytona/Monaco/Baku/Singapore
  10/10 PASS, fekete-arány ≤0,032.
- Caveat: környezet továbbra is generált low-poly, nem fotoreális;
  Godot ág nem változott (böngészős iteráció), újraexport nem
  kellett. Következő: Miami stadion, Suzuka óriáskerék/felüljáró,
  Spa Eau Rouge.
- Deploy-javítás: game.js.gz 105 807 B base64-ben túllépte a
  MAX_ARG_STRLEN limitet, ezért a hosztolt build két részre
  osztja (game.js.gz 51 504 B + game2.js.gz 55 618 B, loader
  összefűzi). Vercel production HTTP 200: index, game.js.gz,
  game2.js.gz, manifest.json.

## 2026-12-18 Qiddiya fotorealisztikus iteráció (2 kör)
- Referencia-összevetés: legnagyobb eltérés a ritka/sötét környezet, fehér ablakrács-tornyok, láthatatlan sziklafal, lapos pálmák, tükör-aszfalt volt.
- 1. kör: sűrű meleg szórakoztató negyed (4 skin, 600 instanced épület pályaszakasz-ellenőrzéssel), 2600 városi fénypont, 36 reflektor fényfolttal, sziklafal 2048px rétegzett textúra 130 sávval, Blade-gyűrű 58→76 m sugár.
- 2. kör: ablakok finomítása (26x22 rács, lit .42), épületek távolabb/alacsonyabbak, fényfolt és éjszakai tükrözés visszafogva (.13→.055), pálma emissive csökkentve, tornyok melegebbek.
- Mérés: 1794 mesh, 43 instanced (5089 instance), 278 739 tri, 5 nézőpont screenshot, konzolhiba 0.
- Caveat: WebGL procedurális skinekkel nem fotorealisztikus; következő körök: tetőteraszok, tömeg-teraszok, vízpark részletek, sziklafal láthatóság chase-nézetből.

## Iteráció 2026-12-18 21:15 — Miami cinematic (stadion + marina)

- Hiány: Miami generikus bézs toronykanyon volt (baseline screenshot:
  1467 mesh / 218 146 háromszög), stadion és ál-kikötő nélkül, pedig
  a landmark-lista ezt ígéri; Vegas/Monaco/Abu Dhabi/Singapore/Baku/
  Daytona/Le Mans/Qiddiya már cinematic szintű.
- Új típusok ugyanazzal a kittel: ovális VELTRA STADIUM íves
  ablakos homlokzat-bőrrel, belső üléssor-tállal, pályával,
  tetőgyűrűvel, 4 sarokpilonnal + kábelekkel, reflektorokkal,
  VELTRA STADIUM / MIAMI felirattal; ál-kikötő (marina) türkiz
  vízfelülettel, 5 stéggel, 10 jachttal/vitorlással (színes csík,
  flybridge, vitorla), MARINA · APEX kapuval, 3 vízimentőtoronnyal
  és napernyőkkel; 6 pasztell art-deco hotel (LAGUNA, CORAL BAY,
  VELTRA PALMS, APEX SHORES, NORDWALD, MIRAGE); 3 lelátó, 4 kivetítő,
  2 gyalogoshíd (APEX · MIAMI), pálmasorok, festett MIAMI/MARINA
  aszfalt, türkiz/korall fénycsíkok. Generikus sűrűség ritkítva
  (skip .34→.74, magasság 26+105→16+55), landmark-kizárási sugarak;
  a régi generikus kikötő (durva jachtok) Miami-n kikapcsolva.
- Screenshot-kör javításai: feliratok a pályától elfelé néztek
  (stadion/marina/hotel táblák átfordítva, marina-banner tükrözve
  látszott); marina közelebb (offset 102→88) és emelve, jachtok
  nagyobbak; deco pasztell telítettebb, emissive .38→.2 (kimosott
  fehér volt).
- Mérés: 1638 mesh (+171), 36 instanced (3783 instance),
  227 299 háromszög (+9153), konzolhiba 0, node --check OK.
  Screenshotok: screenshots/iter-miami-*.png (baseline-miami-*.png
  az előtte). Vizuális regresszió Miami/Las Vegas/Monaco/Baku/
  Daytona 10/10 PASS, fekete-arány ≤0,058.
- Caveat: környezet továbbra is generált low-poly, nem fotoreális;
  a marina vize chase-kamerából alig látszik (jachtok+banner viszi);
  Godot ág nem változott (böngészős iteráció), újraexport nem
  kellett. Következő: Suzuka óriáskerék/felüljáró, Spa Eau Rouge,
  Hungaroring lelátók/magyar zászló.

## Iteráció 2026-12-18 22:00 — Suzuka cinematic (vidámpark + felüljáró)

- Hiány: Suzuka generikus városi toronyerdő volt (kind=city a "város"
  környezet-szó miatt), miközben Vegas/Monaco/Abu Dhabi/Singapore/
  Baku/Daytona/Le Mans/Miami/Qiddiya már cinematic szintű; a valós
  Suzuka zöld, vidámparkos pálya óriáskerékkel és nyolcas-felüljáróval.
- Javítás: trackEnvKind suzuka -> park (terep, erdő, kemping), új
  buildSuzukaCinematic(clearZones) ugyanazzal a kittel: óriáskerék
  (36 m), hullámvasút zárt CatmullRom csősínnel + mozgó szerelvénnyel
  (1,35x/1,55x méretezés), körhinta 12 lóval és csíkos tetővel,
  nyolcas-felüljáró útpálya-deckkel, korlátokkal, pillérekkel és
  SUZUKA · APEX bannerrel, boxépület SUZUKA/VELTRA felirattal és
  irányítótoronnyal, 4 alacsony paddock-épület világos bőrrel,
  3 lelátó (Esses/Spoon/130R), 3 kivetítő, 2 gyalogoshíd
  (APEX · SUZUKA), 61 cseresznyevirág-fa instanced lombbal,
  16 zászló (japán + APEX) a célegyenes mentén, piros/zöld
  fénycsíkok, festett SUZUKA/130R/SPOON aszfalt. Landmark-zónák
  clearZones-szal a fák ellen.
- Screenshot-kör javításai: felüljáró-orientáció (pillér az út
  közepén volt -> forgatás javítva, banner olvasható), kivetítők
  hátoldala látszott -> Math.PI yaw, hullámvasút/körhinta közelebb
  és nagyobb, zászlósor a célegyenesre áthelyezve, sakura-lomb
  kisebb (2,15 -> 1,75).
- Mérés (headless, SwiftShader, quality=low): 1592 mesh,
  55 instanced (9503 instance), 421 167 háromszög, konzolhiba 0,
  node --check OK. Screenshotok: screenshots/iter-suzuka-*.png
  (start/ferris/coaster/overpass/spoon).
- Caveat: környezet továbbra is generált low-poly, nem fotoreális;
  a gép CPU-túlterhelése (load 16-41, párhuzamos futások) miatt a
  quality=high betöltés és a 4 pályás vizuális regresszió timeoutolt,
  a Suzuka screenshot-kör (4 nézőpont, errors 0) viszont lefutott.
  Godot ág nem változott (böngészős iteráció), újraexport nem kellett.
  Következő: Spa Eau Rouge, Hungaroring lelátók/magyar zászló,
  Silverstone hangárok.

## Iteráció 2026-12-18 22:56 — Hungaroring cinematic (Mogyoród)

- Hiány: a Hungaroring generikus erdei pálya volt 14 kis zászlóval és
  egy klónozott lelátóval, miközben Vegas/Monaco/Abu Dhabi/Singapore/
  Baku/Daytona/Le Mans/Miami/Suzuka/Qiddiya már cinematic szintű.
- Új buildHungaroringCinematic(clearZones) ugyanazzal a kittel:
  domboldali HUNGARORING felirat trikolór-sávokkal, íves kapu a
  célegyenes fölött (HUNGARORING · APEX), 4 nevesített lelátó
  (1-es kanyar, Sikán, Mogyoród, Célegyenes), 3 óriáskivetítő,
  2 gyalogoshíd (APEX · HUNGARORING), Mogyoród falu 18 házzal
  3 csoportban (CSÁRDA/LÁNGOS/FAGYIZÓ/VENDÉGHÁZ/BOROZÓ/PÉKSÉG/
  KÁVÉZÓ feliratok) + templom óratoronnyal, 20 animált zászló
  (magyar trikolór + APEX) a célegyenes mentén, poros középső
  szektor (29 porfolt + 6 szalmabála instanced), piros/zöld
  fénycsíkok, festett HUNGARORING/MOGYORÓD, SIKÁN, APEX aszfalt.
  A régi kis zászlósor + klón-lelátó blokk törölve.
- Screenshot-kör javításai: neonTexture automatikus betűméret-
  illesztés (a híd felirata levágódott: „EX · HUNGARORI"), a
  dombfelirat közelebb/magasabbra és előrébb (.55/-105 -> .585/-88),
  hogy chase-kamerából látszódjon.
- Mérés (headless, SwiftShader, quality=low): 1616 mesh,
  53 instanced (8987 instance), 373 802 háromszög, konzolhiba 0,
  node --check OK. Screenshotok: screenshots/iter-hungaroring-*.png
  (start/hillsign/village/final). Vizuális regresszió Hungaroring/
  Suzuka/Monaco/Baku 8/8 PASS, fekete-arány <=0,007, hiba 0.
- Caveat: környezet továbbra is generált low-poly, nem fotoreális;
  a gép CPU-túlterhelése (load 16-60, párhuzamos futások) miatt a
  baseline és az első screenshot-körök timeoutoltak, a végső kör
  viszont lefutott. Godot ág nem változott (böngészős iteráció),
  újraexport nem kellett. Következő: Spa Eau Rouge, Silverstone
  hangárok, Zandvoort dűnék.

## Iteráció 2026-12-19 00:12 — Alfa-lomb növényzetrendszer (minőségi kapu 1. pont)

- Irányváltás szerint nem új landmark, hanem közös vizuális rendszer:
  a tömör faceted gömb/kúp lomb helyett procedurális alfa-levélfürt
  textúrák (leafTex lombos/bokor/sövény, needleTex fenyő, blossomTex
  sakura), alphaTest .42, DoubleSide, instance-színnel szorozva,
  1,5x anyag-fényerő kompenzációval. Pálmakorona 5→8 levél.
- Fa/bokor kontaktárnyék-korongok instanced (Hungaroring 953,
  Suzuka 1291), a növényzet földhöz kötése shadow-map nélkül is.
- Előtte/utána screenshot ugyanarról a nézőpontról:
  screenshots/baseline-foliage-*.png vs iter-foliage-*.png
  (Hungaroring zöld, Monaco városi, Singapore éjszakai, Suzuka sakura).
  Konzolhiba 0 mind a 4 pályán, node --check OK.
- Mérés: Hungaroring 1617 mesh, 9892 instance, 445 713 háromszög
  (367 751-ről, +21% a részletesebb bokor/nyárfa/sövény + árnyék-
  korongok miatt); Monaco 213 946, Singapore 269 362, Suzuka 505 719 tri.
- Őszinte pontozás a látványtervhez (10-es skála): növényzet 3→5,
  fény/árnyék 4, anyagok 4, mezőny/kamera 3, HUD 2. Nem "cinematic
  kész": a lomb sziluettje továbbra is low-poly, csak a felület és a
  rétegzettség javult.
- Következő legnagyobb hiány: fény/kontaktárnyék rendszer az autón
  (kapu 2. pont: autó alatti kontaktárnyék, napirány/hosszú árnyék,
  égbolt-haze/expozíció), utána HUD.
- Godot ág nem változott (böngészős iteráció), újraexport nem kellett.

## Iteráció 2026-12-19 00:28 — Fény/kontaktárnyék rendszer (minőségi kapu 2. pont)

- Hiány (baseline screenshot, quality=medium): az autó lebegett —
  a kontaktárnyék gyenge kör-gradiens volt (alpha .62), low
  minőségen a shadowMap teljesen ki volt kapcsolva, az ég
  kimosott rózsaszín, a hemi/fill fény elmosta az árnyékokat.
- Javítás (közös rendszer, minden pálya): autó-formájú
  kontaktárnyék-textúra (karosszéria-sziluett + 4 kerékfolt,
  mag-alpha .82–.9, 3,5×6,6 m sík, polygonOffset, renderOrder 1),
  időjárásonkénti opacitás (golden .96 / eső .78 / éj .9);
  shadowMap low-on is be (1024), medium 2048, high 4096;
  nap-árnyékkamera ±95→±70 m, radius 2,2→1,2, normalBias .02;
  golden: nap 3,4→3,9, hemi .6→.42, fill .3→.18, expozíció
  1,17→1,12, köd 210/2050, mélyebb ég (0x2c5a94/0xee9a5c);
  égbolt-shader horizont-haze + nap-azimut meleg szórás;
  éj: hemi .78→.6, holdfény .8→.55; eső: hemi .92→.8.
- Teszt: előtte/utána screenshot ugyanarról a nézőpontról
  (baseline-light-* vs iter-light-*, Hungaroring zöld /
  Monaco városi / Singapore éjszakai, start+mid), konzolhiba 0
  mind a 6 képen, node --check OK. Monaco-ban az autó most
  földhöz kötött, épületárnyék látszik az úton; Hungaroringen
  faárnyékok és sötétebb autó-alatti folt. A festett aszfalt
  bloom-fénye továbbra is túl erős (anyag/HUD körben javítandó).
- Geometria (külön jelentve): forrás-asset — autók medián
  133 493 tri (cél ≥2M/autó, ~15x hiány), pályajelenet összesen
  Hungaroring 445 713 / Monaco 213 946 / Singapore 269 362 tri
  (cél: milliárdos forrás-assetkönyvtár, nagyságrendekkel alatta).
  Renderelt tri/frame: a renderer.info több frame alatt
  halmozódott SwiftShaderben (135k–553k), frame-pontos mérés
  rAF-számlálóval következő körben pótlandó.
- Őszinte pontozás (10-es skála): növényzet 5, fény/árnyék 4→5,
  anyagok 4, mezőny/kamera 3, HUD 2, geometria-sűrűség 1.
  Nem "cinematic kész".
- Következő legnagyobb hiány: HUD (kapu 5. pont, 2/10 —
  időkép-torony, sebesség/delta panel, minimap a látványterv
  szerint), utána anyagok (aszfalt/fű részlet, paint-glow).
- Godot ág nem változott (böngészős iteráció), újraexport nem kellett.

## Iteráció 2026-12-19 01:25 — Broadcast HUD (minőségi kapu 5. pont)

- Hiány (baseline screenshot, HUD-dal, 1280×720, quality=medium):
  a HUD a képernyő 25,6%-át (Singapore bannerrel 27,7%) takarta,
  a telemetria-panel alapból is látszott, a torony sima szöveglista
  volt csapat-szín és gumikeverék nélkül, a minimap vékony fehér
  vonal, a delta csak szám. A korábbi körök screenshotjai a HUD-ot
  elrejtették, ezért nem látszott a probléma.
- Javítás (közös rendszer, minden pálya): broadcast-panelstílus
  (gradiens + piros/amber él, árnyék); időkép-torony ÁLLÁS fejléccel
  (pályanév), soronként helyezés + csapat-színsáv + név +
  gumikeverék-chip (S/M/H/I) + gap, játékos-sor kiemelve;
  posbox pálya/időjárás címkével és kör-progressz sávval;
  minimap vastagabb hármas vonallal (sötét kontúr/fehér/piros),
  rajtjel, színes ellenfél-pontok, játékos gyűrűvel, pálya+kör
  felirat; delta ±2 s-os vizuális sávval; sebességdoboz amber
  fokozat-chippel (váltásjelzés pirosan rpm>.92); telemetria-panel
  alapból rejtett ([T] kapcsolja); rádió/minimap/stylebox
  átfedések megszüntetve; hosszú pályanevek ellipszissel vágva.
  AI-autók gumikeveréket és színt kaptak a toronyhoz.
- Teszt: előtte/utána screenshot ugyanarról a nézőpontról
  (baseline-hud-* vs iter-hud-*, Hungaroring zöld / Monaco városi /
  Singapore éjszakai, start+mid), konzolhiba 0 mind a 6 képen,
  node --check OK. HUD-takarás 25,6% → 21,2% (Hungaroring végső mérés;
  Monaco 22,2–22,3%, Singapore bannerrel 27,7% → 24,0% a
  chip-padding javítás előtt, utána ~0,9%-kal kevesebb). Megfigyelés: Monaco mid nézőpontban a
  kamera szikla-geometriába lóg (korábbi hiba, nem HUD).
- Geometria (külön jelentve): forrás-asset — autók medián
  133 493 tri (cél ≥2M/autó, ~15x hiány), pályajelenet összesen
  Hungaroring 445 713 / Monaco 213 946 / Singapore 269 362 tri
  (cél: milliárdos forrás-assetkönyvtár, nagyságrendekkel alatta).
  Renderelt tri/frame (egy explicit render-pass, árnyékkal):
  Hungaroring 483 693–541 925, Monaco 135 220–188 966,
  Singapore 159 042–171 504; draw call/frame 306–1253.
- Őszinte pontozás (10-es skála): növényzet 5, fény/árnyék 5,
  anyagok 4, mezőny/kamera 3, HUD 2→6, geometria-sűrűség 1.
  Nem "cinematic kész".
- Következő legnagyobb hiány: anyagok (kapu 3. pont — aszfalt/fű
  részlet, festett aszfalt bloom-fénye túl erős), utána
  mezőny/kamera (sűrű mezőny, közeli chase, Monaco kamera-kollízió).
- Godot ág nem változott (böngészős iteráció), újraexport nem kellett.

## Iteráció 2026-12-19 01:58 — Anyagrendszer (minőségi kapu 3. pont)

- Hiány (baseline screenshot): a festett aszfalt neonfényben úszott
  (MeshBasicMaterial + shadowBlur glow, bloom felerősítette), az út
  aranyórában is vizes tükörként csillogott — a roughnessMap maga az
  aszfalttextúra volt, így a roughness ~0,25-re szorzódott.
- Javítás (közös rendszer, minden pálya): roughnessMap eltávolítva,
  bumpMap az útra/szegélyre/kifutóra/fűre/apronra, anizotrópia 8→16;
  aszfalt sötétebb alap, csillogó adalékanyag, kátrányvarrat;
  golden preset matt (roughness .93, envMap .32), éj .66/.7;
  festett aszfalt világított MeshStandardMaterial, glow nélkül,
  9000 kopás-pötty (destination-out), polygonOffset, árnyékfogadás.
- Teszt: előtte/utána screenshot ugyanarról a nézőpontról
  (baseline-mat-* vs iter-mat-*, Hungaroring zöld / Monaco városi /
  Singapore éjszakai, start+mid), konzolhiba 0 mind a 6 képen,
  node --check OK. A MOGYORÓD/SINGAPORE festés olvasható, nem neon;
  az út matt, gumicsík és szemcse látszik.
- Geometria (külön jelentve): forrás-asset — autók medián
  133 493 tri (cél ≥2M/autó, ~15x hiány), pályajelenet összesen
  Hungaroring 445 713 / Monaco 213 946 / Singapore 269 362 tri
  (cél: milliárdos forrás-assetkönyvtár, nagyságrendekkel alatta).
  Renderelt tri/frame: Hungaroring 483 693–540 725,
  Monaco 135 220–188 994, Singapore 159 044–171 504;
  draw call/frame 307–1202. Ebben a körben geometria nem változott.
- Őszinte pontozás (10-es skála): növényzet 5, fény/árnyék 5,
  anyagok 4→6, mezőny/kamera 3, HUD 6, geometria-sűrűség 1.
  Nem "cinematic kész".
- Következő legnagyobb hiány: mezőny/kamera (kapu 4. pont —
  sűrű mezőny a képen, közeli chase, Monaco kamera-kollízió),
  utána geometria-sűrűség (UE5/Nanite előkészítés).
- Godot ág nem változott (böngészős iteráció), újraexport nem kellett.

## Iteráció 2026-12-19 02:25 — Geometria-sűrűség kör (minőségi kapu 6. pont)

- Hiány (László 01:41 korrekciója): pályák szétesnek/kockásodnak, kevés
  a háromszög. Auditált okok: pixelRatio-plafon 1,6 + FPS-őr egy lépésben
  1,0-ra, FXAA/SMAA nincs, épületek egység-box (12 tri), gömb/kúp/henger
  alacsony szegmens, AI-autó mindig LOD (közelről is), aszfalt 512px.
- Javítás (közös rendszer, minden pálya; modulok:
  workspace/apex-assets/geometry-fix/01–06): pixelRatio high 2,5 /
  medium+auto 2,0 / low 1,25, FPS-őr 0,85× lépcsőkkel, padló 1,25,
  visszaépüléssel; MSAA min(8,maxSamples) + luma-FXAA az OutputPass
  után; anizotrópia eszközmaximum; chamferelt épület-prizma (12→32 tri,
  landmark 44 tri, külön tetőanyag — nincs ablakos tető); szegmensemelés
  18 gömb / 13 kúp / 59 henger / 8 icosahedron lomb; aszfalt albedo
  2048 + normal/roughness 1024 (158×186 px/m), fű 1024 + PBR, apron
  UV-nyúlás megszüntetve; autó távolság-LOD hiszterézissel (auto: max
  4 közeli AI high 90/115 m, high: 6 AI 120/150 m), clearcoat-osztályozás,
  kerék/szárny prune-védelem. Integrálás közbeni canvasTex-hiba
  (t is not defined) javítva.
- Teszt: screenshot Hungaroring (zöld) / Monaco (városi) / Singapore
  (éjszakai) start nézőpont, 1280×720, quality=auto (headless DPR=1,
  tényleges pixelRatio=1 — a plafonemelés valós eszközön hat),
  iter-geometry-*-start.png; node --check OK. A friss teljes census
  (forrás-tri pályánként) SwiftShader-lassúság miatt részleges maradt.
- Geometria (külön jelentve): forrás-asset — autók high medián
  ~240 000 tri (cél ≥2M/autó, a cél 12%-a, ~8x hiány), pályakörnyezet
  baseline 135 192–295 528 tri/pálya (cél: milliárdos forrás-assetkönyvtár,
  nagyságrendekkel alatta — ez hiány, nem eredmény). Renderelt
  tri/frame: Hungaroring chase 1 119 504 tri / 1 598 draw call
  (960×540, medium, pixelRatio=1, builtin GT3); autó-renderelt auto
  minőségben medián modellekkel ~1,65M tri/frame csak autóra.
  A draw call (1 598) túl sok: szektor-chunkolás kell.
- Őszinte pontozás (10-es skála): növényzet 5, fény/árnyék 5,
  anyagok 6, mezőny/kamera 3, HUD 6, geometria-sűrűség 1→2.
  Nem "cinematic kész": a forrás-geometria továbbra is nagyságrendekkel
  a cél alatt, a pálma/épület sziluett még lapos.
- Következő legnagyobb hiány: szektor-chunkolás + növényzet/épület
  sűrűség (geometry-fix/06 javaslat: fa 1 360→~2 600, bokor 430→1 200,
  épület-sűrűség és második skyline-sor), utána mezőny/kamera.
- Godot ág nem változott (böngészős iteráció), újraexport nem kellett.

## 2026-12-19 — Sprint19 audit + P0 hotfixek (László: hátrafelé autók, szaggatás, ultrapixeles, playmobil)
6 párhuzamos audit: workspace/apex-assets/sprint19/01-06 (2030 sor).
Mért: orientáció bizonyítottan jó 29/78, hátrafelé 6+1, ismeretlen 42 (54%); GLB fallback 5 kerülőút;
draw call autók ~1370/2125 (mesh merge nincs); pixelesség fő oka DPR=1-en pr=1.0 (nincs supersampling);
fizika végsebesség 186/226/226 vs spec 298/342/352, oldal-G 15,4, fizika+AI patch NINCS bekötve (teszt 31/31 PASS).
Bekötött hotfixek: supersampling padló high 1.5/medium-auto 1.25, composer HalfFloat RT,
azonnali builtin gomb letiltva, ?builtin csak =1, ütközés relatív sebesség + dt-skálázott csillapítás + sérülés-cooldown.
node --check OK. Hátravan: orientáció MODEL_FIX 42 ismeretlen modellre, mesh merge, fizika/AI patch bekötés,
regresszió orientáció/GLB/pixel kapukkal, deploy+push (fő agent, cron-iterációval ütközés elkerülésére).

## Iteráció 2026-12-19 04:29 — Autó-orientáció MODEL_FIX (sprint19/01 bekötés)

- Hiány: orientáció bizonyítottan jó csak 29/78 modellnél, 7 hátrafelé,
  42 ismeretlen (54%); minden kerék vizuálisan hátrafelé gördült.
- Javítás (közös rendszer, minden pálya/modell): MODEL_FIX 9→51 bejegyzés
  (36 flip:true, 13 flip:false, 2 tint-only; bmw-m4/nascar-camry
  rotX:-90+rotZ:180 Euler-csapda miatt, toyota-gr010 rotY:23),
  autoFlip-guard explicit flip esetén (nincs dupla fordítás),
  crash-guard hiányzó FR/RR keréknél, kerék-spin előjel javítva 4 helyen
  (játékos+AI, procedurális+GLB pivot). Audit: geometriai orr-pontozó
  35/36 validálva ismert modellen, 42 ismeretlenből 31 orr +Z, 11 orr -Z,
  játékos/LOD előjel-eltérés 0/42.
- Teszt: node --check OK; screenshot Hungaroring (zöld) + Monaco (városi)
  start nézőpont, 800x450, quality=low, pixelRatio=1,
  iter-orient-*-start.png, konzolhiba 0. Singapore (éjszakai) iter-shot
  VM-újraindulás miatt elmaradt, párhuzamos sprint19-regresszió futott;
  baseline-density-singapore-start.png az előtte-kép.
  A sűrűség-kör (chunkolt instancing) ezzel mérve: Hungaroring
  63 259 instance / 265 instanced mesh, Monaco 8 678 / 151.
- Geometria (külön jelentve): forrás-asset — autók high medián ~240 000 tri
  (cél ≥2M/autó, a cél 12%-a); pályakörnyezet census (instanced kibontva)
  Hungaroring 1 931 870, Monaco 630 986 tri (cél: milliárdos
  forrás-assetkönyvtár — továbbra is nagyságrendekkel alatta, hiány).
  Renderelt tri/frame (árnyékpasszal, low, 800x450): Hungaroring chase
  2 420 726 / 1 134 draw call, verseny 2 447 862 / 1 841; Monaco chase
  509 338 / 1 419, verseny 512 192 / 1 495. Draw call továbbra is sok:
  mesh-merge (sprint19/02) a következő teljesítmény-lépés.
- Őszinte pontozás (10-es skála): növényzet 5, fény/árnyék 5, anyagok 6,
  mezőny/kamera 3 (üres pálya a screenshoton, builtin autó playmobil),
  HUD 6, geometria-sűrűség 2. Nem "cinematic kész".
- Következő legnagyobb hiány: mezőny/kamera + GLB-mezőny láthatósága
  (kapu 4. pont), mesh-merge draw call ellen, fizika/AI patch (sprint19/03).
- Godot ág nem változott (böngészős iteráció), újraexport nem kellett.

## Iteráció 2026-12-19 09:26 — Mesh-merge + mezőny/kamera (kapu 4. pont)

- Hiány: mezőny/kamera 3/10 (üres pálya, kicsi autó a screenshoton),
  draw call 1 134–1 841/frame fojtotta a sűrű mezőnyt; rajtrács
  12 m-es sorokkal 60 m-re szórta a 12 autót, chase 6,1–8,3 m-ről.
- Javítás (közös rendszer, minden pálya/modell): sprint19/02
  mesh-merge bekötve (bindGLB végén, ?nomerge=1 kill switch,
  skinned-bake, BLEND-normalizálás, dequantizálás); rajtrács
  sor 12→8,6 m, stagger 5→3,6 m, oldal ±3,4→±3,2 m; chase
  távolság 6,1+kmh/80 → 5,3+kmh/95 (max 7,3 m), magasság
  2,55→2,2 m, lookAt 9→7,5 m előre.
- Teszt: headless screenshot Hungaroring (zöld) / Monaco (városi) /
  Singapore (éjszakai) rajt, 960×540, quality=low, pixelRatio=1,
  iter-merge-*-start.png, konzolhiba 0, node --check OK.
  Mezőny-gap a játékostól: -9…+37 m (korábban -14…+53 m körül),
  kamera-távolság 5,74 m; a képen 8+ autó látszik sűrűn.
  GLB merge mért: Porsche 992 GT3 R 126→64 mesh (23 csoport),
  Toyota GR GT3 LOD 115→29, BMW M4 GT3 EVO LOD 67→6,
  McLaren 720S GT3 LOD 182→13 (168 skinned bake).
- Geometria (külön jelentve): forrás-asset — autók high medián
  ~240 000 tri (cél ≥2M/autó, a cél 12%-a, ~8x hiány; Porsche
  992 GT3 R mért 233 759 tri), pályakörnyezet-census korábbi
  Hungaroring 1 931 870 / Monaco 630 986 tri (cél: milliárdos
  forrás-assetkönyvtár — nagyságrendekkel alatta, hiány).
  Renderelt tri/frame (árnyékkal, low, 960×540, builtin mezőny):
  Hungaroring 1 845 460 tri / 2 437 call, Monaco 1 801 233 /
  1 332, Singapore 1 466 106 / 1 005. A call-szám builtin
  autókkal még magas (környezet), GLB-mezőnnyel a merge
  autónként 50–90%-ot vág; környezet-chunkolás a következő.
- Őszinte pontozás (10-es skála): növényzet 5, fény/árnyék 5,
  anyagok 6, mezőny/kamera 3→5, HUD 6, geometria-sűrűség 2.
  Nem "cinematic kész": builtin autó továbbra is playmobil,
  forrás-geometria nagyságrendekkel a cél alatt.
- Következő legnagyobb hiány: fizika/AI patch bekötése
  (sprint19/03, végsebesség 186→287+ km/h) + környezet
  draw call (chunkolás), utána UE5/Nanite előkészítés.
- Godot ág nem változott (böngészős iteráció), újraexport nem kellett.

## Iteráció 2026-12-19 10:15 — Fizika/AI patch bekötése (sprint19/03)

- Hiány: fizika/AI patch kész, de bekötetlen volt (APEX_PHYS 0 előfordulás);
  GT3 végsebesség 186 km/h (spec 298), oldal-G 14,1 G 200 km/h-nál,
  AI ütközés-sérülés halott ág, AI–AI ütközés nem létezett.
- Javítás (közös rendszer, minden pálya/modell): sprint19/03 bekötve
  assertált cserékkel (hidden_files/iter-physics-apply.py): APEX_PHYS modul,
  spec accel/brake, stepPlayer-mag (súrlódási kör, leszorítás, DRS/ERS),
  gumi/fékhő/kopás, komponens-sérülés (aero/futómű/fék) fallal és autóval,
  AI versenyvonal-relaxáció + előzés/védekezés + determinisztikus skill
  (0,947–0,965), 7.1–7.4 igazítások (rögzített szárny, eső-paritás,
  leszorításos kanyarlimit, köbös gyorsulás), összevont aiCollisionStep
  (AI–AI lágy ütközés, vektor-relatív sérülés, takedown-recovery),
  box javítási idő/sérülés-reset, érintő kézifék-állapot.
- Teszt: node --check OK, fizika unit 30/30 PASS; headless screenshot
  Hungaroring (zöld) / Monaco (városi) / Singapore (éjszakai) rajt,
  960×540, quality=low, pixelRatio=1, iter-physics-*-start.png,
  konzolhiba 0, vizuális regresszió nincs (előtte: iter-merge-*).
  Mért játékban: GT3 végsebesség 286,5 km/h (186 → 286,5), 0–100 3,32 s,
  oldal-G 200 km/h-nál 1,66 G (14,1 → 1,66), oldalsó érintés sérülés 0,
  10 m/s ráfutás +6,7% egyszer; AI mezőny 90 s Hungaroringen:
  minden AI 3 844–4 065 m, max 256,7 km/h, AI–AI átfedés 0 pár-s.
  Megfigyelés: parkoló játékos mögött 2 AI megáll (követési logika),
  mozgó mezőnyben nem jelentkezik.
- Geometria (külön jelentve): forrás-asset — autók high medián
  ~240 000 tri (cél ≥2M/autó, a cél 12%-a, ~8x hiány), pályakörnyezet-census
  korábbi Hungaroring 1 931 870 / Monaco 630 986 tri (cél: milliárdos
  forrás-assetkönyvtár — nagyságrendekkel alatta, hiány).
  Renderelt tri/frame (árnyékkal, low, 960×540, builtin mezőny):
  Hungaroring 1 845 210 tri / 2 428 call, Monaco 460 010 / 2 325,
  Singapore 584 206 / 2 302. Ebben a körben geometria nem változott;
  a call-szám környezet-chunkolást kér.
- Őszinte pontozás (10-es skála): növényzet 5, fény/árnyék 5,
  anyagok 6, mezőny/kamera 5, HUD 6, geometria-sűrűség 2.
  Nem "cinematic kész": a fizika/AI most valós, de a látvány és a
  forrás-geometria továbbra is a látványterv alatt.
- Következő legnagyobb hiány: környezet draw call / szektor-chunkolás
  (2 300–2 400 call/frame) + növényzet/épület sűrűség (kapu 1. és 6. pont),
  utána UE5/Nanite előkészítés.
- Godot ág nem változott (böngészős iteráció), újraexport nem kellett.

## Iteráció 2026-12-19 10:26 — Környezet-chunk finomítás + pollInput javítás

- Hiány: környezet draw call 2 300–2 400/frame (960×540 mérés), a
  chunkolt instancing ritka (<10 példányos) chunkjai külön hívást
  adtak, bounding sphere lazább volt a kelleténél, azonos anyagokból
  álló anyag-tömb csoportonként rajzolt; pollInput al-lépésenként
  futott, többször simítva a gázt/féket.
- Javítás (közös rendszer, minden pálya): ritka chunkok a
  legközelebbi szomszédba olvasztva (csak CELL-en belüli
  centroid-távolságnál), bounding sphere centroid/AABB-középpont
  közül a szorosabb, azonos anyagú tömb egy anyagra omlasztva,
  instanceMatrix StaticDrawUsage + matrixAutoUpdate=false,
  pollInput frame-enként egyszer az animate()-ben.
- Teszt: node --check OK; headless screenshot Hungaroring (zöld) /
  Monaco (városi) / Singapore (éjszakai), 640×360, quality=low,
  pixelRatio=1, iter-physchunk-before/after-*.png, konzolhiba 0,
  requestFailed 0, vizuális regresszió nincs. Chunk-mesh:
  Hungaroring 242→166 (-31%, 76 ritka chunk beolvasztva),
  Monaco 115→84 (31), Singapore 117→96 (21); instanced mesh összesen
  265→189 / 151→120 / 153→132. Draw call (pozíciófüggő, nem
  közvetlenül összevethető): 1 030→1 159 / 936→588 / 746→714.
  Fizika-végsebesség változatlan: GT3 287,1 / Formula 331,4 /
  Hyper 340,3 km/h; AI skill 0,947–0,965 mindhárom pályán.
- Geometria (külön jelentve): forrás-asset — autók high medián
  ~240 000 tri (cél ≥2M/autó, a cél 12%-a, ~8x hiány),
  pályakörnyezet-census korábbi Hungaroring 1 931 870 / Monaco
  630 986 tri (cél: milliárdos forrás-assetkönyvtár —
  nagyságrendekkel alatta, hiány). Renderelt tri/frame (low,
  640×360, builtin mezőny): Hungaroring 1 645 514, Monaco 196 206,
  Singapore 169 678. Ebben a körben forrás-geometria nem változott.
- Őszinte pontozás (10-es skála): növényzet 5, fény/árnyék 5,
  anyagok 6, mezőny/kamera 5, HUD 6, geometria-sűrűség 2.
  Nem "cinematic kész".
- Következő legnagyobb hiány: statikus (nem instanced) környezet
  ~1 750–1 830 mesh/frame anyag+szektor szerinti összeolvasztása
  (animált elemek kizárásával), növényzet/épület sűrűség
  (kapu 1. és 6. pont), utána UE5/Nanite előkészítés.
- Godot ág nem változott (böngészős iteráció), újraexport nem kellett.

## Iteráció 2026-12-19 — Competitor-fix integráció (03,02,04,01,05)
- Sorrendben alkalmazva: 03 textúrák/homlokzat (55 hunk, emissive/rough
  szétválasztás, 9 homlokzat-bucket, kerb/gravel/lomb/kerítés 512/256,
  boxépület lap-specifikus, banner/bigScreen/paintedAsphalt emelés,
  surfaceMaps beton/fém/gumi), 02 autóanyagok (30 csere, clearcoat
  narancshéj, kerék/felni/féktárcsa, lámpa-intenzitások, GLB
  osztályozás, livery 1024; G env-hunk kimaradt, 04 fedi), 04
  fény/kamera (18 hunk, FogExp2, FXAA-grade, speed-blur pass, égbolt
  v2 fbm-felhő, equirect env napfolttal, chase-kamera csere, FPS-őr),
  01 városi sűrűség (6 hunk, buildCityDensityPatch, nedves aszfalt
  shader/RT, éjszakai aszfalt roughness .38; horgony igazítva a 04
  expozíciójához 1.18), 05 HUD/érintés (31 hunk, 11 gomb + analóg
  csúszka, syncTouch, közelség/rossz-irány, tizedesvessző).
  Apply-scriptek: apex-assets/competitor-fix/apply/apply0{1..5}.py,
  assert horgonyokkal. index.html 9297 -> 10127 sor.
- Teszt: node --check minden lépés után OK. Headless screenshot
  3 pályán (Hungaroring/Singapore/Monaco) többszöri próbára sem
  készült: SwiftShader renderer-crash (frame detached) __apex előtt,
  konzolhiba 0, load 14-27, VM-újraindítás is volt; GLB-mezőnyös
  regresszió goto 123 s, consoleErrors 0, fatal frame detached.
  Screenshot pótlandó nyugodt gépen.
- Geometria külön: forrás autók medián ~240k tri (cél >=2M, ~8x
  hiány), pályakörnyezet korábbi census Hungaroring 1 931 870 /
  Monaco 630 986 (cél milliárdos könyvtár, hiány). Renderelt
  tri/frame ebben a körben nem mérhető (crash).
- Őszinte pontozás: növényzet 5, fény/árnyék 6, anyagok 7,
  mezőny/kamera 6, HUD 7, geometria 2. Nem cinematic kész.
- Következő hiány: screenshot/QA nyugodt gépen, statikus környezet
  merge, geometria-sűrűség, UE5/Nanite.

## Iteráció 2026-12-19 11:35 CET — Statikus környezet-merge (draw call)

- Hiány: statikus (nem instanced) környezet mesh-enként rajzolva;
  előző kör diagnózisa ~1 750 mesh/frame a jelenetben, draw call
  Hungaroring 1 159 / Monaco 588 / Singapore 714 (640×360, low,
  pixelRatio=1, iter-envmerge-before-* = physchunk-after állapot).
- Javítás (közös rendszer, minden pálya): mergeStaticEnv() a
  buildEnvironment végén — anyag + attribútum-aláírás + renderOrder +
  árnyék-flagek + 520 m cella szerint összeolvasztás világ-koordinátába.
  Kizárva: instanced, átlátszó, többanyagos, animált gyökér
  (userData.noMerge: óriáskerék, beams, vonat, körhinta, zászlók),
  élő hivatkozású (floodHeads/floodCones/trackFlags/reflMesh),
  tükrözött/morph/skinned. Kamera-colliderek az eredeti mesh-eket
  tartják (collect merge előtt, külső collect őrrel). ?nomergeenv=1
  kill switch. Patch: hidden_files/iter-envmerge-apply.py.
- Teszt: node --check OK; headless screenshot Hungaroring (zöld) /
  Monaco (városi) / Singapore (éjszakai), 640×360, quality=low,
  pixelRatio=1, iter-envmerge-after-*.png, konzolhiba 0, reqFail 0,
  vizuális regresszió nincs. Merge mért: Hungaroring 187→24 mesh,
  Monaco 371→54, Singapore 308→49 (összesen 866→127, -85%),
  failedGroups 0, camColliders 244/418/384 megmaradt.
  Draw call utána: 903 / 639 / 716 — Monaco/Singapore közben más
  körök környezet-bővítése is bekerült (chunkedSystems 38→74/77),
  ezért a draw call nem tisztán összevethető; a mesh-összeolvasztás
  a közvetlen bizonyíték. Fizika változatlan: GT3 287,1 /
  Formula 331,4 / Hyper 340,3 km/h.
- Geometria (külön jelentve): forrás-asset — autók high medián
  ~240 000 tri (cél ≥2M/autó, a cél 12%-a, ~8x hiány),
  pályakörnyezet-census korábbi Hungaroring 1 931 870 / Monaco
  630 986 tri (cél: milliárdos forrás-assetkönyvtár —
  nagyságrendekkel alatta, hiány). Renderelt tri/frame (low,
  640×360, builtin mezőny): Hungaroring 1 718 910, Monaco 319 086,
  Singapore 294 960. Ebben a körben forrás-geometria nem változott;
  a merge a sűrítés draw-call költségét csökkenti.
- Őszinte pontozás (10-es skála): növényzet 5, fény/árnyék 5,
  anyagok 6, mezőny/kamera 5, HUD 6, geometria-sűrűség 2.
  Nem "cinematic kész".
- Következő legnagyobb hiány: növényzet/épület sűrűség
  (kapu 1. és 6. pont, geometry-fix/06: fa 1 360→~2 600,
  bokor 430→1 200, második skyline-sor), utána UE5/Nanite előkészítés.
- Godot ág nem változott (böngészős iteráció), újraexport nem kellett.

## Iteráció 2026-12-19 12:27 CET — Növényzet-sűrűség + lomb-LOD (kapu 1. és 6. pont)

- Hiány: Hungaroring 2 400 fa, de csak 143 közeli (tier0), bokor 950,
  aljnövényzet 8 200, lombkártya 31 806; városi pálmasor ritka.
- Javítás (közös rendszer, minden természeti/városi pálya): erdősáv
  lépés 3,6→2,7 m, pályához közelebb torlódó offset-eloszlás, második
  sor valószínűsége fel, mezőkitöltés 1 750→2 350, távoli gyűrű
  650→850 (fa-cél 2 400→3 200); bokor 950→1 450, aljnövényzet
  8 200→11 800; lomb-LOD szétválasztva (tier1 detail1, tier2
  detail0, 80→20 tri), növényzet chunk-cella 520/430/390→340/340/320 m;
  városi pálma lépés 13→10, skip .45→.38, levél 12→14/pálma.
  Patch: hidden_files/iter-veg-apply.py (assertált cserék).
- Teszt: node --check OK; headless screenshot ugyanarról a
  rajtrács-nézőpontról Hungaroring (zöld) / Monaco (városi) /
  Singapore (éjszakai), 640×360, quality=low, pixelRatio=1,
  iter-veg-before/after-*.png, konzolhiba 0, requestFailed 0,
  vizuális regresszió nincs. Első after-futás 420 s timeouttal
  elakadt (load 27, párhuzamos futások), 900 s timeouttal kész.
  Mért Hungaroring: fa 2 400→3 200 (közeli 143→247, közép
  698→813, távoli 1 559→2 140), bokor 950→1 450, lombkártya
  31 806→44 726, aljnövényzet 8 200→11 800, kontaktárnyék
  1 791→2 510, instance 63 259→84 378.
- Geometria (külön jelentve): forrás-asset — autók high medián
  ~240 000 tri (cél ≥2M/autó, a cél 12%-a, ~8x hiány);
  jelenet-census (instanced kibontva, builtin mezőnnyel)
  Hungaroring 2 184 232→2 386 572 tri, Monaco 871 070→874 454,
  Singapore 1 203 476→1 207 144 (cél: milliárdos
  forrás-assetkönyvtár — nagyságrendekkel alatta, hiány).
  Renderelt tri/frame (low, 640×360, pixelRatio=1, rajtrács):
  Hungaroring 2 149 718→2 550 358 / 2 322→2 467 call,
  Monaco 830 286→837 054 / 2 335 call,
  Singapore 952 794→960 130 / 2 332 call. A Hungaroring
  renderelt +19%-a a közeli sűrítés ára; draw call továbbra is
  magas (2 300+), a következő teljesítmény-lépés ez.
- Őszinte pontozás (10-es skála): növényzet 5→6, fény/árnyék 5,
  anyagok 6, mezőny/kamera 5, HUD 6, geometria-sűrűség 2.
  Nem "cinematic kész": a forrás-geometria nagyságrendekkel a
  cél alatt, builtin autó továbbra is dobozos.
- Következő legnagyobb hiány: draw call (2 300–2 470/frame,
  árnyékpass + apró mesh-ek) és fény/kontaktárnyék (kapu 2. pont),
  utána UE5/Nanite előkészítés.
- Godot ág nem változott (böngészős iteráció), újraexport nem kellett.

## 2026-12-19 — Competitor2 (versenytárs-szint kör, 6 sáv)
- Városi nedves éjszaka: blade neon ~182, street-wall +136, pálma-boulevard ~187, nedves csík ~542, tükröződés effektív alfa 0,086→~0,21, Qiddiya/Abu Dhabi bevonva, Miami neon 10→65.
- Természet: havas gerinc ridgeRing2, sivatagi sziklák 430/95 mesa, sakura ~248 fa, parti falu világító ablakkal, víz normal+csík.
- Autó: kék nitro shader-láng valódi kipufogóvégeken, simított fékfény 1,8→5,4, GLB lámpaanyag-gyűjtés, kerék-blur.
- HUD: üvegpanelek, ablakozott torony 12→7 sor, rádió auto-hide, magyar címkék. Takarás cél 20,5%→10,7% (720p).
- Fény/motion: naplemente eleváció 15,8°, bloom küszöb 1,18, speed-blur 100 km/h-tól, FOV kick, roll 3°.
- Őszinte pontozás integrálás előtt: átlag 3,3/10 (növényzet 3, fény 3, anyag 3, mezőny/kamera 5, HUD 4, geometria 2), versenytárs ~4,8, referencia 9-10. Nem cinematic kész.
- Geometria külön: forrás játékosautó 233 759 tri (≥2M cél 11,7%); jelenet Hungaroring 2 386 572 forrás / 2 550 358 renderelt, Monaco 874 454/837 054, Singapore 1 207 144/960 130.
- Teszt: node --check OK. Screenshot headless frame detached load miatt nem készült, QA pótlandó.

## Iteráció 2026-12-19 13:22 CET — Terep/aszfalt-ribbon 4× (tri4x/03 integráció, kapu 3. és 6. pont)

- Hiány: pályaszalagok 2 oszlopos, 1× mintavételű ribbonok (facet-sávozás
  kanyarban), természeti terep 150 seg (14 m cella, 45 000 tri), városi
  talaj 1×1 = 2 tri sík, gerinc 220 seg függőleges fal. A tri4x/03 patch
  kész volt, de nem integrált; horgonyai a competitor2 után elcsúsztak
  (nedves tükörréteg ROAD_W+3,2; terep-horgony kétszer fordult elő).
- Javítás (közös rendszer, minden pálya): ribbon hosszirány ×2
  (Hermite-középpont érintőkkel) + keresztirány 3 oszlop profillal
  (útkorona +3,5 cm, kerb +3 cm, runoff-tál), normál-simítás és
  rajtvonal-varrat eltüntetése; természeti terep 150→300 seg
  mikrodomborzattal + 2 menetes Laplacian normál-simítás; városi/
  sivatagi talaj 128×128 seg domborzattal és vertex-színnel; gerinc
  220→440 seg középső sorral. Patch:
  hidden_files/iter-terrain4x-apply.py (8 assertált csere).
- Teszt: node --check OK; headless screenshot ugyanarról a
  rajtrács-nézőpontról Hungaroring (zöld) / Monaco (városi) /
  Singapore (éjszakai), 640×360, quality=low, pixelRatio=1,
  iter-terrain4x-before/after-*.png, konzolhiba 0, requestFailed 0,
  vizuális regresszió nincs (rózsaszín táblahátoldal Singapore-on
  továbbra is látszik — külön hiány).
- Geometria (külön jelentve): forrás-asset — autók high medián
  ~240 000 tri (cél ≥2M/autó, a cél 12%-a, ~8× hiány, ebben a
  körben változatlan); jelenet-census (instanced kibontva, builtin
  mezőnnyel) Hungaroring 2 401 764→2 596 764 tri (+195 000:
  terep 45 000→180 000, ribbon összesen 80 000), Monaco
  902 454→983 220 (ribbon 64 000, városi talaj 32 768), Singapore
  1 244 184→1 336 950 (ribbon 80 000, talaj 32 768). Cél:
  milliárdos forrás-assetkönyvtár — nagyságrendekkel alatta, hiány.
  Renderelt tri/frame (low, 640×360, pixelRatio=1, rajtrács):
  Hungaroring 1 405 058→1 594 058, Monaco 558 048→638 814,
  Singapore 697 156→789 922; draw call változatlan 1 320/1 392/1 436.
- Őszinte pontozás (10-es skála): növényzet 6, fény/árnyék 5,
  anyagok 6, mezőny/kamera 5, HUD 6, geometria-sűrűség 2.
  Nem "cinematic kész".
- Következő legnagyobb hiány: tri4x/02-env és tri4x/01-cars
  integráció (környezet/autó 4×, horgony-drift javítással), draw
  call 1 320–1 436, táblahátoldalak, UE5/Nanite előkészítés.
- Godot ág nem változott (böngészős iteráció), újraexport nem kellett.

## Iteráció 2026-12-19 14:07 CET — Környezet 4× (tri4x/02-env integráció, kapu 1. és 6. pont)

- Hiány: környezet-assetek ritkák (fa 3 200, bokor 1 450,
  lombkártya 44 726 Hungaroringen; városi épület 164/199
  Monaco/Singapore), a tri4x/02-env patch (88 csere) kész volt,
  de nem integrált. Horgony-ellenőrzés az aktuális indexen:
  88/88 OK, drift nélkül alkalmazva.
- Javítás (közös rendszer, minden pálya): erdősáv 2,7→1,8 m +
  3. sor, mező 2 350→4 800, távoli gyűrű 850→1 900 fa (medium),
  lomb-blob 5/4/3→8/6/4, mid-blob 80→320 tri, far 20→80,
  lombkártya ~1,9× és 2→8 tri/kártya, aljnövényzet
  11 800→28 000, bokor 1 450→3 400; épületlépés 5→3, skyline
  9→5, homlokzati fin/sáv ~2,2×; pálma lépés 10→6, levél
  14→22 és 2→42 tri/levél, új ültetőláda-bokorsor; korlát/
  gumifal/kerítés/tábla/lámpa/tömeg/kemping sűrítve.
  Chunkolás és instancing változatlan, low-on TD=0,45.
- Teszt: node --check OK; headless screenshot ugyanarról a
  rajtrács-nézőpontról Hungaroring (zöld) / Monaco (városi) /
  Singapore (éjszakai), 640×360, quality=low, pixelRatio=1,
  iter-env4x-after-*.png, konzolhiba 0, requestFailed 0.
  Vizuálisan sűrűbb erdősáv és városfal, regresszió nincs;
  rózsaszín táblahátoldal Singapore-on továbbra is látszik.
  Mért (low): Hungaroring fa-közeli 247→432, lombkártya
  44 726→66 443, instance 84 378→118 153; Monaco épület
  164→344, pálma 57→92; Singapore épület 199→490, pálma 52→112.
- Geometria (külön jelentve): forrás-asset — autók high medián
  ~240 000 tri (cél ≥2M/autó, a cél 12%-a, ~8× hiány, ebben a
  körben változatlan, tri4x/01-cars még nem integrált);
  jelenet-census (instanced kibontva, builtin mezőnnyel, low)
  Hungaroring 2 596 764→6 769 404 tri (medium census a
  párhuzamos mérésben 11 646 036), Monaco 983 220→2 641 818,
  Singapore 1 336 950→3 330 592 (cél: milliárdos
  forrás-assetkönyvtár — továbbra is nagyságrendekkel alatta).
  Renderelt tri/frame (low, 640×360, pixelRatio=1, rajtrács):
  Hungaroring 1 594 058→4 229 422 / 1 320→1 325 call,
  Monaco 638 814→2 165 186 / 1 392→1 468 call,
  Singapore 789 922→2 487 954 / 1 436→1 535 call.
  A renderelt tri ~2,7–3,4× nőtt közel változatlan draw call
  mellett; SwiftShader-idő nem FPS-mérés, célgépen mérendő.
- Őszinte pontozás (10-es skála): növényzet 6, fény/árnyék 5,
  anyagok 6, mezőny/kamera 5, HUD 5 (takarás továbbra is nagy),
  geometria-sűrűség 3. Nem "cinematic kész": builtin autó
  dobozos, lomb továbbra is blob-alapú, forrás-autó 8× a cél alatt.
- Következő legnagyobb hiány: tri4x/01-cars integráció
  (autó 240k→960k medián, PN A/B screenshottal), táblahátoldalak,
  HUD-takarás, UE5/Nanite előkészítés.
- Godot ág nem változott (böngészős iteráció), újraexport nem kellett.

## 2026-12-19 sprint40 batch A+B+C
29-perf, 01-feny cherry-pick, 38 hook, 32-menu részleges, 22/23/24 pálya,
13-hang, 19 szélcsík integrálva. Kapu: Hungaroring 592 call/2,03M tri,
Singapore 781 call/650k tri, screenshot iter-sprint40-*.png.
Következő: 33-eso, 07+09, 25-hungaroring, 27-vegas, 21-qiddiya,
03-aszfalt, 06+10, 28-ai kalibrálással, Miami/Suzuka screenshot pótlás.

## Iteráció 2026-12-19 14:25 CET — Autó 4× (tri4x/01-cars) QA-kapu, kapu 6. pont
- Állapot: a tri4x/01-cars patch (midpoint subdivision, merge után,
  ?tri4x=0/high/pn kapcsolókkal) a párhuzamos sprint40-körben
  integrálódott (index 14:27); ez a kör a független
  screenshot-kapu, mérés, deploy (dpl_4qVQ6tnE5xpgggML3dUWUgrF9R99)
  és push (7c1af30) volt,
  ütközés elkerülésére index-írás nélkül.
- Teszt: headless, 640×360, quality=low, pixelRatio=1, GLB
  játékosautó (Porsche 992 GT3 R), rajtrács-nézőpont Hungaroring
  (zöld) / Monaco (városi) / Singapore (éjszakai),
  iter-cars4x-after-*.png + iter-cars4x-after-report.json,
  konzolhiba 0, requestFailed 0. Production index/game/manifest
  HTTP 200.
- Geometria (külön jelentve): forrás-asset — játékosautó
  233 759 → 935 036 tri pontosan 4,000× (64 mesh, skipped 0,
  subdivision 671 ms ezen a VM-en; medián high 240 074 → 960 296,
  cél ≥2M/autó, tehát továbbra is ~2,1× hiány, a sík felezés
  önmagában nem ad új részletet — PN A/B még hátra van).
  Jelenet-census (instanced kibontva, low): Hungaroring
  7 075 680, Monaco 3 842 134, Singapore 6 638 480 tri
  (cél milliárdos forrás-assetkönyvtár — nagyságrendekkel alatta).
  Renderelt tri/frame (low, 640×360, rajtrács): Hungaroring
  4 594 878 / 1 270 call, Monaco 3 622 238 / 1 429 call,
  Singapore 7 893 100 / 1 074 call (ott már 11 GLB LOD AI is
  betöltött: AI-autó 2 368 828 tri subdivided LOD-dal).
  SwiftShader-idő nem FPS-mérés, célgépen mérendő.
- Őszinte pontozás (10-es skála): növényzet 6 (blob/kúp lomb
  továbbra is), fény/árnyék 5, anyagok 5 (rózsaszín táblahátoldal
  Singapore-on továbbra is látszik), mezőny/kamera 5, HUD 5
  (takarás ~40%+ 640×360-on), geometria-sűrűség 3→4.
  Nem "cinematic kész".
- Következő legnagyobb hiány: táblahátoldalak közös javítása
  (kétoldalas olvasható tábla minden pályán), PN A/B screenshot
  (?tri4x=pn repedés-ellenőrzés), HUD-takarás, UE5/Nanite.
- Godot ág nem változott (böngészős QA-kör), újraexport nem kellett.

## Iteráció 2026-12-19 15:15 CET — Táblarendszer: olvasható feliratok minden irányból (kapu 3. pont)
- Hiány: Singapore rajtrács-screenshoton tömör pasztell téglalapok
  (rózsaszín/mentazöld/kék) lebegtek a pálya mellett: az üzletsávok
  (shopBands) textúra nélküli, egyszínű dobozok voltak 1,45×
  fényerővel; a szponzortáblák hátoldala üres volt (csak előlap).
- Javítás (közös rendszer, minden városi/természeti pálya):
  üzletsáv márkánkénti textúrás tábla (sötét alap, neon keret,
  márkanév + APEX MOTORSPORT, 1024×112 canvas), doboz előlap/hátlap
  külön UV-val, mindkét oldalon olvasható, nem tükrözött; fényerő
  éjjel 1,45→1,35 textúrával. Szponzortáblák (big + low panel)
  hátoldali olvasható feliratot kaptak (180° fordítva, keret mögött).
  Patch: hidden_files/iter-signs-apply.py (3 assertált csere).
- Teszt: node --check OK; headless screenshot ugyanarról a
  rajtrács-nézőpontról Hungaroring (zöld) / Monaco (városi) /
  Singapore (éjszakai), 640×360, quality=low, pixelRatio=1,
  iter-signs-before/after-*.png, konzolhiba 0, requestFailed 0.
  Singapore: pasztell sávok eltűntek, olvasható neon feliratok
  (pl. LAGUNA) látszanak. Monaco kamera továbbra is falban a
  rajtnál (előtte/utána azonos, nem ez a kör okozta).
  Táblák: Hungaroring 46 big + 177 low, Monaco 38+153 (üzletsáv 46),
  Singapore 38+149 (üzletsáv 70); hátoldal minden táblára.
- Geometria (külön jelentve): forrás-asset — játékosautó
  233 759 → 935 036 tri (4,000× subdivision, cél ≥2M/autó,
  továbbra is ~2,1× hiány); jelenet-census (instanced kibontva,
  low, GLB/AI-LOD betöltési időzítéstől függően) after:
  Hungaroring 7 076 126, Monaco 5 945 144, Singapore 6 458 144 tri
  (cél: milliárdos forrás-assetkönyvtár — nagyságrendekkel alatta).
  A tábla-javítás forrás-deltája: +446/+382/+374 tri (hátlapok),
  üzletsáv tri változatlan. Renderelt tri/frame (low, 640×360,
  rajtrács, after): Hungaroring 4 670 218 / 1 298 call,
  Monaco 7 574 746 / 1 075, Singapore 6 460 662 / 991
  (AI LOD betöltöttség miatt a before-nal nem tisztán összevethető;
  a tiszta részfutásban Hungaroring renderelt +432 tri / +21 call).
- Őszinte pontozás (10-es skála): növényzet 6, fény/árnyék 5,
  anyagok 5→6, mezőny/kamera 5 (Monaco kamera falban), HUD 5
  (takarás ~40% 640×360-on), geometria-sűrűség 4.
  Nem "cinematic kész".
- Következő legnagyobb hiány: Monaco rajtkamera falban
  (kamera-collider/rajtpozíció), HUD-takarás, PN A/B (?tri4x=pn),
  UE5/Nanite előkészítés.
- Godot ág nem változott (böngészős iteráció), újraexport nem kellett.

## Iteráció 2026-12-19 15:45 CET — Kamera-ütközés rendszer (kapu 4. pont, mezőny/kamera)
- Hiány (diagnózis méréssel): Monaco rajtrács-screenshoton a kép alsó
  kétharmadát tömör barna felület töltötte ki. Ok nem fal: a rajt-kamera
  9 m-ről indult a játékos mögött, a mögöttes AI (slot 11) 8,6 m-re áll
  ugyanabban a sávban — a kamera az AI autóba lógott (mért camDist
  8,44 m, camLat 3,39). Második hiba: collectCamColliders kizárta az
  összes InstancedMesh-t, így az instanced épületek/falak/táblák sosem
  voltak kamera-colliderek; a behúzás padlója 2,3 m + y-emelés tall
  épületbe is visszanyomhatta a kamerát, és a simított camPos-t
  szennyezte (pop-in/out).
- Javítás (közös rendszer, minden pálya): (1) rajt-kamera spline-alapon
  5,6 m-re, játékos-sávban, 1,95 m magasan indul; teleport 8→5,6 m.
  (2) Instanced nagy rendszerek (city*/building/villageHouses/
  desertMesas/extraStands/boards/hedges/lowWalls) AABB-proxy dobozokat
  kapnak (magasság ≥2 m, lábnyom ≥2,5 m), szakasz-slab teszttel.
  (3) AI-autók OBB-proxyja is ütközik a kamerával. (4) Behúzási határ
  simítva (be k=18, ki k=4, snap nagy dt-nél), camPos nem szennyeződik,
  padló 2,3→1,35 m, nincs y-visszanyomás. Patch:
  hidden_files/iter-cam-apply.py (5 assertált csere), segBoxT egységteszt OK.
- Teszt: node --check OK; headless screenshot ugyanarról a
  rajtrács-nézőpontról Hungaroring (zöld) / Monaco (városi) /
  Singapore (éjszakai), 640×360, quality=low, pixelRatio=1,
  iter-cam-before/after-*.png, konzolhiba 0, requestFailed 0.
  Monaco: barna felület eltűnt, mezőny+város látszik; camDist
  8,44→3,89 m (közeli akadály miatt behúzva), Hungaroring 8,45→5,91,
  Singapore 5,78. Proxy-doboz: Hungaroring 104, Monaco 715,
  Singapore 969; nem-instanced collider 274/448/422.
- Geometria (külön jelentve): forrás-asset — játékosautó
  233 759 → 935 036 tri (4,000× subdivision, cél ≥2M/autó, ~2,1×
  hiány); jelenet-census (instanced kibontva, low, AI-LOD
  betöltési időzítéstől függően) after: Hungaroring 7 076 126,
  Monaco 3 842 516 (AI-LOD még nem töltött be teljesen),
  Singapore 6 638 854 tri (cél: milliárdos forrás-assetkönyvtár —
  nagyságrendekkel alatta). Ebben a körben forrás-geometria nem
  változott. Renderelt tri/frame (low, 640×360, rajtrács, after):
  Hungaroring 4 661 596 / 1 277 call, Monaco 3 615 494 / 1 437,
  Singapore 7 406 816 / 1 169.
- Őszinte pontozás (10-es skála): növényzet 6, fény/árnyék 5,
  anyagok 6, mezőny/kamera 5→6, HUD 5 (takarás ~40% 640×360-on),
  geometria-sűrűség 4. Nem "cinematic kész".
- Következő legnagyobb hiány: HUD-takarás csökkentése közös
  rendszerben (kis képernyőn is), PN A/B (?tri4x=pn), UE5/Nanite
  előkészítés.
- Godot ág nem változott (böngészős iteráció), újraexport nem kellett.

## Iteráció 2026-12-19 16:42 CET — HUD-takarás + delta-bekötés (kapu 5. pont)
- Hiány (méréssel): 640×360-on a HUD-panelek uniója 53,89%
  (Hungaroring/Monaco), Singapore bannerrel 54,83%. A korábbi
  kis-képernyős media query-ket a későbbi HUD-blokk felülírta.
  Külön hiba: a delta-panel a speedboxon kívül, position:static-kal
  teljes szélességű (640×53) rejtett sávként ült a kép tetején,
  sosem látszott.
- Javítás (közös rendszer, minden pálya): delta bekötve a
  speedboxba (egy soros felirat+érték); kompakt HUD
  max-width:980px / max-height:600px alatt valódi méretcsökkentéssel
  (posbox 161×111→125×57, torony 138×138→134×109, minimap
  115×97→98×77, tyrebox 184×121→152×48 a részlet-rács
  elrejtésével, speedbox 255×119→170×97), érintős (coarse pointer)
  eltolás megtartva, cockpit-sűrűség tovább szűkít.
  Patch: hidden_files/iter-hud-apply.py + apply2/apply3.
- Teszt: node --check OK; headless screenshot ugyanarról a
  rajtrács-nézőpontról Hungaroring (zöld) / Monaco (városi) /
  Singapore (éjszakai), 640×360, quality=low, pixelRatio=1,
  iter-hud-before/after-*.png, konzolhiba 0, requestFailed 0.
  HUD-unió: 53,89%→23,06% (Hungaroring/Monaco),
  54,83%→27,92% (Singapore, bannerrel). Delta most látszik.
- Geometria (külön jelentve, ebben a körben változatlan):
  forrás-asset — játékosautó 233 759 → 935 036 tri (4,000×
  subdivision, cél ≥2M/autó, ~2,1× hiány); jelenet-census
  (instanced kibontva, low, AI-LOD időzítéstől függően) after:
  Hungaroring 7 076 126, Monaco 5 945 144, Singapore 6 638 854 tri
  (cél: milliárdos forrás-assetkönyvtár — nagyságrendekkel alatta).
  Renderelt tri/frame (low, 640×360, rajtrács, after):
  Hungaroring 4 667 980 / 1 280 call, Monaco 7 072 776 / 1 032,
  Singapore 7 406 816 / 1 169. SwiftShader-idő nem FPS-mérés.
- Őszinte pontozás (10-es skála): növényzet 6 (blob/kúp lomb
  továbbra is), fény/árnyék 5, anyagok 6, mezőny/kamera 6,
  HUD 5→6 (takarás felezve, delta él; 640×360-on még 23%),
  geometria-sűrűség 4. Nem "cinematic kész".
- Következő legnagyobb hiány: PN A/B (?tri4x=pn repedés-ellenőrzés),
  fény/kontaktárnyék (kapu 2. pont), UE5/Nanite előkészítés.
- Godot ág nem változott (böngészős iteráció), újraexport nem kellett.

## Iteráció 2026-12-19 16:47 CET — PN-triangle A/B kapu, alapból BE (kapu 6. pont)
- Hiány: a tri4x autó-subdivision PN-eltolása (?tri4x=pn) eddig
  kikapcsolva várt repedés-ellenőrzésre; sík felezés önmagában nem ad
  új sziluettet, a PN a valódi simítás.
- Mérés: közeli 3/4 nézőpont a játékos GT3-ra, 640×360, quality=low,
  pixelRatio=1. Hungaroring PN ki/be ugyanarról a nézőpontról:
  pixel-diff >8: 0,68%, autó-régióban 2,91%; nagyított crop-on
  repedés/panelhézag-sérülés 0. PN be Monaco (városi) képen is
  repedésmentes. Singapore (éjszakai) screenshot SwiftShaderen
  ~25 perc alatt nem készült el (terhelt gép), a harness leállítva;
  ugyanaz a GT3-modell, éjszakai ellenőrzés következő körben pótlandó.
  Screenshot: iter-pn-off-hungaroring.png,
  iter-pn-pn-{hungaroring,monaco}.png, konzolhiba 0
  (off futás), requestFailed 0.
- Javítás: PN alapból BE minden autó-asseten, ?tri4x=nopn kapcsolja
  ki. Háromszögszám nem változik (eltolás, nem új geometria).
  node --check OK. Repo index.html szinkronizálva a your_files
  változattal (208 sor lemaradás volt).
- Geometria (külön jelentve): forrás-asset — játékosautó
  233 759 → 935 036 tri (4,000×, cél ≥2M/autó, ~2,1× hiány);
  jelenet-census Hungaroring 7 076 126 tri (cél milliárdos
  forrás-assetkönyvtár — nagyságrendekkel alatta). Renderelt
  tri/frame (low, 640×360, közeli nézőpont): PN ki 4 953 986 /
  1 379 call, PN be 5 025 750 / 1 384 call (frustum-szórás).
- Deploy: dpl_BVWkUKirwJW7udRMEmux7X7P2SfG, apex-alpha.vercel.app
  index/game.js.gz/manifest HTTP 200.
- Őszinte pontozás (10-es skála): növényzet 6, fény/árnyék 5,
  anyagok 6, mezőny/kamera 6, HUD 6, geometria-sűrűség 4
  (PN-sziluett javul, tri nem nő). Nem "cinematic kész".
- Következő legnagyobb hiány: fény/kontaktárnyék (kapu 2. pont,
  sprint40/17 SSAO-lite + kontakt-blob v2 még nincs bekötve),
  UE5/Nanite előkészítés.
- Godot ág nem változott, újraexport nem kellett.

## 2026-12-19 V3 szintézis integráció (20 sáv)
- HUD v3 CSS: takarás 720p 14,85%→10,99%, 640×360 23,04%→17,73%.
- Bloom éjjel thr .95→1.10, smoothWidth .65→.35; puddle 37,6%→17,9%;
  nedves aszfalt metalness .30→0; expozíció golden 1,24 / night 1,42.
- 19/20 sáv kész, patch-ek: workspace/apex-assets/v3/, SZINTEZIS_V3.md.
- Pontozás: 6/5,5/6/6/6/4. Nem cinematic kész.

## Iteráció 2026-12-19 19:13 CET — UE5 szektorhatár checkpointra igazítva (párhuzamos SSAO-kör mellett)
- Állapot: a sprint40/17 SSAO+kontakt integráció párhuzamos futásban
  folyamatban (index 17:43 és 18:13 UTC módosítva, after-screenshot
  még nincs, load ~23-27), ezért ez a kör ütközés nélkül az UE5-ágon
  dolgozott, index/deploy/push érintése nélkül.
- Javítás (UE5 tananyag: checkpoint/kör): a szektorhatár eddig a
  pályahossz harmadánál volt, checkpoint nélkül (validator 3/4 pályán
  figyelmeztetett), külön szektoridő-logikát igényelve. Most a
  harmadhoz legközelebbi checkpoint a szektorhatár
  (checkpoint_index + is_sector_boundary jelöléssel, a checkpoint
  sector mezője is ehhez igazítva): Miami 1968/3444 m (cp 4/7),
  Qiddiya 2571/4629 m (cp 5/9), Singapore 1482/3458 m (cp 3/7),
  Suzuka 1936/3871 m (cp 4/8, változatlan, eleve checkpointon volt).
  Egy Track Gate adja a checkpoint- és szektoridőt is.
  Fájlok: apex-ue5/Tracks/convert_tracks_to_ue5.py + 4 spline JSON,
  szinkronizálva apex-motorsport-repo/ue5/Tracks alá.
- Teszt: convert + validate_tracks.py mind a 4 pályán
  figyelmeztetés nélkül zöld (hosszhiba 0,000 m, checkpoint
  11/14/10/12, rács 12); sprint40/36 budget.test OK (13,5 ms GPU).
  Böngészős screenshot ebben a körben nem készült (párhuzamos
  SSAO-teszt terheli a gépet, load 23+).
- Geometria (külön jelentve, ebben a körben változatlan):
  forrás-asset — játékosautó 233 759 → 935 036 tri (4,000× PN
  subdivision, cél ≥2M/autó, ~2,1× hiány); jelenet-census
  Hungaroring 7 076 126 / Monaco 5 945 144 / Singapore 6 638 854 tri
  (cél milliárdos forrás-assetkönyvtár — nagyságrendekkel alatta).
  Renderelt tri/frame (low, 640×360, legutóbbi mérés):
  4 667 980 / 7 072 776 / 7 406 816.
- Őszinte pontozás (10-es skála, változatlan): növényzet 6,
  fény/árnyék 5 (SSAO-kapu még fut), anyagok 6, mezőny/kamera 6,
  HUD 6, geometria-sűrűség 4. Nem "cinematic kész".
- Következő legnagyobb hiány: SSAO after-screenshot-kapu 3 pályán
  + deploy/push lezárás, utána növényzet alfa-lomb (kapu 1. pont).
- Godot ág nem változott, újraexport nem kellett.

## 2026-12-19 polished 60 ügynökös kör — köztes integráció (19:47 CET)
- Integrálva és élesítve több batchben: szín/expozíció, planar oblique,
  neon város 1+2, Miami polished+round2, Singapore éj+probe2, Qiddiya
  sziklafal/Blade/stadion, sivatagi autópálya pálya, hó preset Alpenringre,
  autópálya-felüljáró/graffiti/Singapore panoráma, interior-mapping
  homlokzat, bloom/grade, motion, kamera-blend, cockpit, FPS-őr A/B,
  égbolt-presetek, táblarendszer, Suzuka60, fény/GI HDR env, PBR autó,
  aszfalt nedves/száraz blending, Monaco polished, Hungaroring polished,
  tűzijáték/lézer, növényzet blending H0/H1, broadcast HUD+telemetria,
  garázs VELTRA stúdió, tömeg/lelátó crowd60, víz shader, terep blending,
  SSAO v2, spray/eső/szikra.
- Hibajavítások screenshot-kapu alapján: asphaltWD IIFE-ből kiemelve
  (pageerror volt), Miami uCloudCover szám→uniform .value (pageerror volt),
  boot: animate első frame RAF-ra halasztva, hogy __apex regisztrálódjon.
- Hosztolt build 6 részre osztva (game.js.gz..game6.js.gz), minden végpont
  cache-bypass HTTP 200, legutóbbi deploy dpl_5FZwX1jNZcuNWtQdsuCna9HuKPhy.
- Screenshot-kapu: Miami kétszer waitApex timeout pageerrorral (fent javítva),
  harmadik futás folyamatban. Vizuális kész állapot screenshot nélkül NEM
  jelenthető; pontozás a kapu után frissítendő. Nem cinematic kész.

## Iteráció 2026-12-19 20:30 CET — UE5 AI sebességprofil + SSAO fekete-jelenet lelet
- Állapot: párhuzamos P0 javítás fut a főmenü nyers CSS-szivárgására
  (.vg60 szabályok szövegként, László 20:19-es screenshotja) és
  screenshot-kapu (las-vegas/hungaroring/miami) is megy, load ~7-11,
  ezért ez a kör index/deploy/push érintése nélkül az UE5-ágon dolgozott.
  Élő oldal ellenőrzés: apex-alpha.vercel.app index/style.css/
  game.js.gz/game6.js.gz/manifest cache-bypass HTTP 200 mind.
- LELET (következő kör P0-ja): SSAO bekapcsolva fekete jelenet —
  iter-ssao-after-hungaroring.png és iter-ssao-diag-on1/on3.png
  azonos hash (5a2ce997…), csak HUD látszik, 3D fekete; diag-off
  eltér. A polished60 SSAO v2 integráció screenshot-kapuja így
  NEM ment át, amíg ez nincs javítva (depth-texture/composer sorrend
  gyanú). Fény/árnyék pont ezért nem emelhető.
- Javítás (UE5 tananyag: spline AI): minden spline-pontra
  ai_target_speed_kmh (görbületből, a_lat 15,5 m/s², v_max 286,6
  km/h a mért GT3-végsebességből), ai_lookahead_m sebességfüggően
  (8–55 m, tananyag-alap 500 cm), ai_braking jelölés; fék- (13
  m/s²) és gyorsítási (7,5 m/s²) korlát zárt hurkon iterálva.
  BP_CarAI: Delta Rotator → Map Range -90..90 → -1..1 kormányzás,
  gáz/fék a célsebesség-hibából, nem állandó 0,5.
  Fájlok: apex-ue5/Tracks/convert_tracks_to_ue5.py + 4 spline JSON,
  szinkronizálva apex-motorsport-repo/ue5/Tracks alá.
  Patch: hidden_files/iter-ue5-ai-apply.py.
- Teszt: convert + validate_tracks.py mind a 4 pályán figyelmeztetés
  nélkül zöld; új AI-kapu: féktáv-sértés 0 (legrosszabb szükséges
  lassulás 13,04–13,07 m/s² ≈ korlát), köridő-konzisztencia OK.
  Profilok: Miami 116–287 km/h, átl. 245, 8 féktáv, kör ~84,5 s;
  Qiddiya 125–287, átl. 259, 7 féktáv, ~104,9 s; Singapore
  110–287, átl. 221, 9 féktáv, ~86,1 s; Suzuka 111–287, átl. 241,
  9 féktáv, ~91,9 s. Caveat: greybox-sugarak (min 60–77 m, nincs
  hajtű), ezért a min. kanyarsebesség és köridő optimista;
  UE-ben kézi ívfinomítás után újra kell számolni.
- Geometria (külön jelentve, ebben a körben változatlan):
  forrás-asset — játékosautó 233 759 → 935 036 tri (4,000× PN
  subdivision, cél ≥2M/autó, ~2,1× hiány); jelenet-census
  Hungaroring 7 076 126 / Monaco 5 945 144 / Singapore 6 638 854
  tri (cél milliárdos forrás-assetkönyvtár — nagyságrendekkel
  alatta). Renderelt tri/frame (low, 640×360, legutóbbi mérés):
  4 667 980 / 7 072 776 / 7 406 816.
- Őszinte pontozás (10-es skála, változatlan): növényzet 6,
  fény/árnyék 5 (SSAO fekete-jelenet lelet miatt nem emelhető),
  anyagok 6, mezőny/kamera 6, HUD 6, geometria-sűrűség 4.
  Nem "cinematic kész".
- Következő legnagyobb hiány: SSAO fekete-jelenet javítása +
  3 pályás screenshot-kapu, főmenü CSS-szivárgás lezárása
  (párhuzamos P0), utána növényzet alfa-lomb (kapu 1. pont).
- Godot ág nem változott, újraexport nem kellett.

## 2026-12-19 P0 javítás (20:13-20:19 CET László fotói)
- Gyökérok menü: garázs CSS kommentben literális záró style tag volt,
  ez kiszakította a style blokkot, nyers .vg60 CSS ömlött a menübe és
  a hosztolt style.css csonka volt (45 371 B -> javítás után 58 268 B,
  root 39 455 -> 26 518 B). Javítva, egyetlen záró style tag maradt.
- Memória/fekete képernyő: auto DPR plafon 1,75->1,25, MSAA 4->2,
  pixelszám 4,67->2,07 Mpx, shadow 2048->1024, low MSAA 0/shadow 512,
  SSAO csak high vagy kapcsolóval, tri4x alapból KI (kapcsolóval),
  preload alapból csak aktuális kategória LOD 1 workerrel (full kapcsoló),
  AI high slot auto 4->2, LRU 8->4, anizotrópia cap 4.
- Dispose: buildEnvironment eddig csak scene.remove-ot hívott;
  referencia-számolt env dispose pályaváltáskor (__apexEnvDispose).
- Deploy dpl_95TFxDP9CzaPFou2csR7TTY9ZR4g, végpontok 200.
  Screenshot-kapu Las Vegas/Hungaroring/Miami auto folyamatban.

## Iteráció 2026-12-19 21:08 CET — P0 textúra-cap integráció (kapu 3. pont / memória)
- Hiány: kész, nem integrált p0-texture patch (polished/12 adaptáció);
  auto minőségen nem volt osztályonkénti canvas-textúra plafon, a
  homlokzat/banner/crowd textúrák authored méretben mentek VRAM-ba
  (fekete képernyő / memória-nyomás egyik oka László gépén).
- Javítás (közös rendszer, minden pálya): 44 horgonyos patch
  alkalmazva, előtte a mobil-cap horgony adaptálva (IS_MOBILE 1024-es
  plafon capTexSize-ban megőrizve). TEX_CAPS/ANISO_CAPS osztályonként
  (facade/banner/crowd/screen/foliage/livery…), canvasTex authored
  koordinátában rajzol skálázott kontextussal, facade-aux userData
  textúrák dispose-a, _kitGeo védelem, InstancedMesh-buffer dispose,
  __apexTexDispose alias, __apexRenderInfo texQuality/texCount.
  Modell (p0-texture README): városi canvas-VRAM auto 355,6→192,7 MiB
  (−46%), low →59,6 MiB; természeti auto 205,4→142,8 MiB (−30%).
  Párhuzamos kör +2 sora is bent: quality URL/mobil-low már
  env-építés előtt cfg-be íródik.
- Teszt: node --check OK, egyetlen záró style tag; screenshot-kapu
  640×360 low ugyanarról a start-nézőpontról Hungaroring (zöld) /
  Monaco (városi) / Singapore (éjszakai): 3/3 pass, konzolhiba 0,
  pageerror 0, failedReq 0. Képek: iter-texcap-before-{hungaroring,
  las-vegas}.png, iter-texcap-after-{hungaroring,monaco,singapore}.png.
  A p0-texture egységteszt integrálás után már nem futtatható
  (már patch-elt fájlon hibával áll le, tervezett viselkedés).
- Geometria (külön jelentve, ebben a körben változatlan):
  forrás-asset — játékosautó 233 759 → 935 036 tri (4,000× PN
  subdivision, cél ≥2M/autó, ~2,1× hiány); jelenet-census legutóbbi:
  Hungaroring 7 076 126 / Monaco 5 945 144 / Singapore 6 638 854 tri
  (cél milliárdos forrás-assetkönyvtár — nagyságrendekkel alatta).
  Renderelt tri/frame (low, 640×360, start, after): Hungaroring
  8 084 146 / 3 252 call, Monaco 5 231 920 / 3 137, Singapore
  5 675 130 / 3 642. Textúrák: Hungaroring 245 db.
- Deploy: dpl_6AnR8tdifQVZMKE7GCVSC9rJkLnC, apex-alpha.vercel.app
  index/game.js.gz/game6.js.gz/style.css/manifest HTTP 200.
- Őszinte pontozás (10-es skála): növényzet 5 (pálmalevél lapos,
  neon-zöld sík Monaco/Singapore képen), fény/árnyék 5, anyagok 6
  (aszfalt jó, VRAM-plafon most osztályozott), mezőny/kamera 6,
  HUD 6 (felül még átfedés 640×360-on), geometria-sűrűség 4.
  Nem "cinematic kész".
- Következő legnagyobb hiány: növényzet alfa-lomb/pálma-anyag
  (kapu 1. pont), boot-blokk szétterítés (p0-boot jelentés:
  modul ~20 s + első frame shader-compile), HUD felső átfedés.
- Godot ág nem változott, újraexport nem kellett.

## 2026-12-19 P0 mobil/hővédelem (20:51 CET László telefonja)
- Mobil alapértelmezés: low, DPR max 1, MSAA 0, shadow 512, bloom/SSAO/
  planar ki, tri4x/PN ki, AI csak LOD (maxHigh 0), előtöltés tilos,
  textúra-cap 1024 (TEX_CAPS integrálva), menüben nincs 3D render
  low/mobilon, versenyben 30 FPS cél, háttérben RAF-render leáll,
  hővédelem tartós <24 FPS-nél 3 lépcsőben + figyelmeztetés.
- Boot: minőség env-építés előtt olvasódik, ?track dupla env-építés
  megszűnt, low/mobilon env és showcase halasztva (menü először),
  low-on composer helyett közvetlen render.
- Mérés headless low menü: boot 8,4 s, JS heap 25,8 MB használt /
  29,6 MB összes, konzolhiba 0, pageerror 0, buffer 960x540 MSAA0,
  estBuffer 25 MiB. Screenshot: screenshots/p0-menu.png (CSS-szivárgás nincs).
- Pálya-kapu low 640x360: Las Vegas draw 2881 tri 4,96M fekete 2,63%
  luma 79,1; Hungaroring draw 3252 tri 8,08M fekete 2,75% luma 121,1;
  Miami draw 2744 tri 6,03M fekete 4,25% luma 85,1; konzolhiba 0 mind.
  Őszinte KPI-hiány: draw <300 és tri <1,5M mobil cél NINCS elérve,
  további merge/LOD munka kell. László telefonon még ne nyissa meg.
- Deploy dpl_2x4TbPuUBYf7i6Q1Xf4BiPbQmX2J.

## Iteráció 2026-12-19 21:34 CET — közös pálma-frond rendszer (kapu 1. pont)
- Hiány: mind az 6 pálmarendszer (palmRows, Miami V2, palm2, palmRow,
  frondTex2, desert/city) vonalrajz-textúrával, lapos síkkal és
  transparent+alphaTest+generateMipmaps=false anyaggal futott —
  lapos neon-legyező, rendezetlen átlátszóság (VB-audit szabálysértés:
  Miami 11, Singapore 9 frond-mesh).
- Javítás (közös rendszer, minden pálya): palmFrondTex (512×256,
  72 levélkepár kitöltött, lágy peremű levélkékkel, sötét tő →
  világos hegy gradiens, száraz levélkék, gerinc), palmFrondGeo
  (14×5 szegmens, lehajlás + V-hajtás, 140 tri/frond), palmFrondMat
  (VB.frondMaterial: opaque sor, A2C, mip, alfa-élesítés,
  emissive .14–.55 → .07). Miami sway láncolva a blendPatch elé,
  alfa-mélységanyag sway-jel; palmRows castShadow + alfa-árnyék.
  Patch: hidden_files/iter-frond-apply.py + iter-frond-apply2.py.
- Teszt: node --check OK; screenshot-kapu 640×360 low ugyanarról a
  start-nézőpontról Miami (városi) / Singapore (éjszakai) /
  Hungaroring (zöld, regresszió): frond-szabálysértés 11/9/0 → 0/0/0,
  konzolhiba 0, pageerror 0, failedReq 0. Képek:
  iter-frond-before-{miami,singapore,hungaroring}.png,
  iter-frond-after2-{miami,singapore,hungaroring}.png. A pálmák
  sötétebbek, lehajlók, nem neon-legyezők; még stilizáltak.
- Geometria (külön jelentve): forrás-asset — játékosautó 233 759 →
  935 036 tri (cél ≥2M/autó, ~2,1× hiány); jelenet-census (low,
  start, after2) Miami 4 324 314 / Singapore 4 555 639 /
  Hungaroring 5 630 032 tri (cél milliárdos forrás-assetkönyvtár —
  nagyságrendekkel alatta; a frond-geometria önmagában ~+1,3M tri
  Miami jelenetben, 9 735 frond × 140 tri). Renderelt tri/frame
  (low, 640×360, after2): Miami 3 623 811 / 1 491 call, Singapore
  3 813 774 / 1 120, Hungaroring 4 938 001 / 1 024.
- Őszinte pontozás (10-es skála): növényzet 5→6 (pálma rendben,
  lombkorona még blob), fény/árnyék 5, anyagok 6, mezőny/kamera 6,
  HUD 6, geometria-sűrűség 4. Nem "cinematic kész".
- Következő legnagyobb hiány: lombkorona alfa-kártya rétegzés
  (sprint40/15 foliage-density még nincs integrálva), boot-blokk
  szétterítés (p0-boot), HUD felső átfedés, SSAO fekete-jelenet.
- Godot ág nem változott, újraexport nem kellett.

## 2026-12-19 este screenshot-kapu + éjszaka javítás
- Low simplify mobil/low: apró propok és halvány átlátszók rejtve,
  env castShadow ki, merge cella 520->1500 m. Hungaroring draw
  3263->3127, tri 8,05M->7,13M. KPI cél továbbra sincs elérve.
- Null-guard stepPlayer/stepAI/aiCollisionStep: pageerror 10->0.
- Qiddiya fekete-kapu FAIL volt (fekete 60,24%, luma 25,8 start;
  65,92%/23,2 mid): éjszaka hemi 0,40->0,66, sun 0,36->0,58,
  expozíció 1,51->1,68, köd 0,00095->0,00068. Újramérés PASS:
  fekete 16,64%, luma 54,8, draw 3675, tri 5,39M, konzolhiba 0.
- Suzuka PASS: draw 2153, tri 10,16M, fekete 0,10%, luma 109,7.
- Desert/Alpen/Neon kapu PASS low: desert draw 2574 tri 0,70M fekete
  6,74% luma 132,3; alpen (hó) draw 3049 tri 10,86M fekete 0,60%
  luma 125,6; neon draw 3365 tri 6,21M fekete 3,71% luma 67,7.
  Konzolhiba/pageerror 0 mind. Deploy dpl_69N25RJNyBVA97NJPv9HEquAzcgP.

## Iteráció 2026-12-20 03:37 CET — UE5 rossz-irány jelzés (párhuzamos polished80 QA mellett)
- Állapot: polished80 QA (hungaroring/monaco/singapore/miami) párhuzamosan
  fut az indexen (02:37 UTC óta), ezért ez a kör index/deploy/push
  érintése nélkül az UE5-ágon dolgozott. Élő oldal: index/game.js.gz/
  style.css HTTP 200, manifest.json 404 (következő deploy-kör ellenőrizze).
- Friss screenshot (polished80-hungaroring.png) őszinte olvasata: HUD felső
  átfedés/csonkolás és blob-lombkorona továbbra is a legnagyobb hiány;
  REFERENCE_GATE chase 19/60, cockpit 11/60 — nem cinematic kész.
- Javítás (UE5 tananyag: spline tangent World): FrissitRosszIrany a
  GameMode-ban, 0,25 mp-enként a pozíciófrissítéssel: sebességvektor ·
  tangent, küszöb 15 km/h, dot < -0,5 gyűjt, 1,0 mp után bRosszIrany,
  dot > -0,2 vagy megállás nulláz, köztes sáv tart (hiszterézis).
  HUD-mezők: bRosszIrany + RosszIranyIdo. Fájlok: ApexRaceGameMode.h/.cpp,
  ApexHUDData.h, szinkronizálva apex-motorsport-repo/ue5 alá.
  Patch: hidden_files/iter-ue5-wrongway-apply.py.
- Teszt: hiszterézis-logika 6/6 OK (banner 1 mp után, lassú tolatás nem
  jelez, jó irány/megállás nulláz); validate_tracks.py 4/4 pálya zöld.
  Böngészős screenshot ebben a körben nem készült (párhuzamos QA).
- Geometria (külön, változatlan): forrás-asset — játékosautó 233 759 →
  935 036 tri (cél ≥2M/autó, ~2,1× hiány); jelenet-census Hungaroring
  7 076 126 / Monaco 5 945 144 / Singapore 6 638 854 tri (cél milliárdos
  forrás-assetkönyvtár). Renderelt tri/frame (low, 640×360, legutóbbi):
  4 667 980 / 7 072 776 / 7 406 816.
- Őszinte pontozás (10-es): növényzet 6, fény/árnyék 5, anyagok 6,
  mezőny/kamera 6, HUD 6, geometria-sűrűség 4. Nem "cinematic kész".
- Következő legnagyobb hiány: polished80 QA lezárása + deploy (manifest
  404 ellenőrzéssel), HUD felső átfedés, lombkorona alfa-rétegzés.
- Godot ág nem változott, újraexport nem kellett.

## Iteráció 2026-12-20 04:55 CET — HUD-csonkolás kis viewporton (kapu 5. pont)
- Állapot: polished80 QA kész (menu/hungaroring/monaco/singapore/miami,
  konzolhiba 0 mind; renderelt tri low: Monaco 1 957 766/1 449 draw,
  Singapore 1 768 025/1 460, Miami 2 302 944/2 414). Élő oldal index/
  game.js.gz/game6.js.gz/style.css/assets/chunks/manifest.json HTTP 200
  (gyökér /manifest.json 404, de nincs rá hivatkozás — a chunks-manifest
  a valódi).
- Hiány (640×360 kapu-képek): bcstrip 124px szűk, speedbox flags-sora
  balra kilógott („RO 70%”), delta-címke „KÜLÖNBSÉG” (a kis-képernyős
  „DELTA” rövidítést későbbi szabály felülírta), maplabel csonkolt,
  rádió szövege vágódott, és a banner fél szélességgel jobbra csúszva
  a minimap alá lógott (#hud .hudbox transform:none felülírta a
  translateX(-50%)-t; Singapore banner x=320).
- Javítás (közös HUD-rendszer, csak ≤820px/≤480px, CSS):
  APEX-ITER-HUDCLIP v1–v3 — bcstrip 124→172px, speedbox 132→150px
  flags 8px/gap3, delta „DELTA”, map-lap rejtve (duplikált), rádió
  box-sizing+wrap, banner transform visszaállítva (x 320→170, középen).
  Patch: hidden_files/iter-hudclip-apply.py (újrafuttatható, markerelt).
- Teszt: screenshot-kapu ugyanarról a start-nézőpontról 640×360 low,
  Hungaroring (zöld) / Monaco (városi) / Singapore (éjszakai),
  előtte/utána: iter-hudclip-{before,after2}-{hungaroring,monaco,
  singapore}.png + after3-singapore (banner). Konzolhiba 0, pageerror 0,
  failedReq 0 mind. HUD-unió: 20,24→20,72% / 17,08→17,47% /
  19,51→19,76% (kicsit nőtt a szélesebb bcstrip/speedbox miatt, cserébe
  nincs levágott szöveg; #h-gap ellipsis szándékos). Flags-sor most
  teljesen látszik: „NITRO 70% DRS BOX [B]”.
- Geometria (külön jelentve, CSS-kör, változatlan): forrás-asset —
  játékosautó 233 759 → 935 036 tri (cél ≥2M/autó, ~2,1× hiány);
  jelenet-census (low, start, after2) Hungaroring 2 371 845 / Monaco
  1 868 048 / Singapore 2 223 092 tri (cél milliárdos
  forrás-assetkönyvtár — nagyságrendekkel alatta). Renderelt tri/frame
  (low, 640×360, pixelRatio 1): 1 522 752/734 draw, 1 861 034/916,
  2 190 622/941.
- Őszinte pontozás (10-es): növényzet 6, fény/árnyék 5, anyagok 6,
  mezőny/kamera 6, HUD 6 (csonkolás javítva, toronynevek még
  ellipszisesek), geometria-sűrűség 4. Nem „cinematic kész”.
- Következő legnagyobb hiány: lombkorona alfa-rétegzés / blob-bokrok
  (Singapore jobb oldal), fény/kontaktárnyék, boot-blokk szétterítés.
- Godot ág nem változott, újraexport nem kellett.

## 2026-12-20 next kör: draw-vágás + referencia grade
- Miami autó-merge atlasz + env leftover merge + sysKey culling fix (?nomiamiDraw=1), közös env-draw (?noenvdraw=1): LOD2 low-on is, bake-kiterjesztés, singleton-rescue, post-merge culling, chunk konszolidáció.
- Referencia grade patch: neon/hó/Miami/Suzuka/Singapore/Qiddiya/rain preset értékek, cockpit emissive, scene HUD akcent (0 új draw).
- Óriás backdrop/sky/terrain merge-kizárás (lavender fal regresszió javítva, screenshot next-miami-fixed.png).
- QA low builtin: Miami 459 draw / 1 012 867 tri (guard előtt mérve; guard után screenshot OK, KPI evaluate timeout terhelés miatt INCONCLUSIVE), konzolhiba 0. Cél draw<300 még nincs elérve.
- Deploy dpl_JCEsqCrXvU4ZNmicSbjgyaBf7MDQ, végpontok HTTP 200.

## Iteráció 2026-12-20 05:58 CET — lomb/bokor blob-geometria 4× (kapu 1.+6. pont)
- Hiány (screenshot): Singapore jobb oldali planter-bokrok és általában a
  lomb-blobok faceted, solid, flatShading gömbök. Ok: a low/mobil
  geometria-LOD minden ≥120 tri ikozaédert jitter nélküli detail1-re
  (80 tri) cserélt; planterShrubs/hwShrubs/acacia solid színnel,
  textúra nélkül futott.
- Javítás (közös rendszer, minden pálya): LOD-padló detail2 (320 tri,
  4×) jitterrel; acacia-korona, hwShrubs, planterShrubs detail2 +
  jitter + leafTex foliageMat (alphaTest/A2C), világos tint;
  blobsFar, sakura-blob, sivatagi boulder detail1→2, scree 0→1.
  Patch: hidden_files/iter-blob-apply.py (APEX-ITER-BLOB, 14 marker).
- Teszt: node --check OK; screenshot-kapu 640×360 low ugyanarról a
  start-nézőpontról Hungaroring (zöld) / Monaco (városi) / Singapore
  (éjszakai) előtte/utána: iter-blob-{before,after}-*.png +
  after2-singapore (tint-finomítás). Konzolhiba/pageerror/failedReq
  0/0/0 mind. A bokrok most leveles textúrájúak, nem faceted gömbök;
  a korona egésze még blob-alapú.
- Geometria (külön jelentve): forrás-asset — játékosautó 233 759 →
  935 036 tri (cél ≥2M/autó, ~2,1× hiány); jelenet-census (low, start)
  Hungaroring 2 371 845→2 908 645, Monaco 1 868 048→1 947 548,
  Singapore 2 223 092→2 308 892 tri (cél milliárdos
  forrás-assetkönyvtár — nagyságrendekkel alatta). Renderelt tri/frame
  (low, 640×360, pixelRatio 1): 1 522 056→2 057 404/694 draw,
  1 860 506→1 939 962/897, 2 171 482→2 257 282/947.
- Őszinte pontozás (10-es): növényzet 6→6,5, fény/árnyék 5, anyagok 6,
  mezőny/kamera 6, HUD 6, geometria-sűrűség 4. Nem "cinematic kész".
- Következő legnagyobb hiány: fény/kontaktárnyék (5/10, legalacsonyabb),
  éjszakai aszfalt túl barna/zajos, boot-blokk szétterítés.
- Godot ág nem változott, újraexport nem kellett.

## 2026-12-20 draw-rank + reference7 QA harness
- Draw-rank terv: workspace/apex-assets/polished80/next/DRAW_RANK_PLAN.md (Miami 459 draw / 1,013M tri, cél <300 / <1,5M).
- Integrálva rank1+5: nulla-opacity beam/streak visible-kapu játékos+AI, shadow whitelist mobil/low (transparent/FX/cockpit nem caster). Patch: polished80/next/patch-draw-rank.py, marker APEX-DRAW-RANK x5, node --check OK.
- Reference7 QA harness: scripts/qa-reference7.mjs (4 pálya KPI + 7 jelenet chase/cockpit + mobil low builtin), node --check OK.
- QA futás INCONCLUSIVE: gép load 9-12, párhuzamos iterációk; Miami KPI apexWait/screenshot/evaluate timeout, konzolhiba 0, report screenshots/reference7-report.json. Nyugodt gépen újra futtatandó, KPI/screenshot bizonyíték még nincs.
- Referencia audit: polished80/next/REFERENCE7_AUDIT.md, 115/420 (27%), 0/7 kapu, legjobb Singapore 23/60.
- Deploy dpl_7XieeiUaNaLfZCvANi1SGj1bVyNX, végpontok HTTP 200; GitHub commit 8ef68a163d51, push után újraélesítve.
- Pontozás őszintén: növényzet 6, fény 5,5, anyag 6, mezőny/kamera 6, HUD 6, geometria 4. Nem cinematic kész, mobil draw<300 nincs bizonyítva.

## 2026-12-20 AI detail-strip v2 + env mega-merge
- Integrálva patch-ai-detail-v2.py (4 hunk, APEX-AI-DETAIL-V2): mobil/low AI tier 25/45m rank>=2, 2 legközelebbi védett, impostor rank>=4 125->85m, kill ?nodrawrank=ai,impostor. Modell -15..-60 draw.
- Integrálva patch-env-mega.py (25 hunk, APEX-ENV-MEGA): kis-tri merge cella 780m, singleton rescue kiterjesztés, Miami transparent leftover bake, instanced sparse, felhő sprite 28->8 (jelenleg rejtett, 0 draw), kill ?nodrawrank=env,inst,fx. Modell -25..-80 draw, tri +0..4%.
- node --check OK. Reference7 QA újra inconclusive: load/párhuzamos iteráció, Miami apexWait 180s timeout, screenshot/evaluate timeout, konzolhiba 0, 4 KPI eset flags false, 7 jelenet chase/cockpit screenshot nincs. Draw<300 nincs bizonyítva, audit 115/420 27% 0/7 változatlan bizonyíték nélkül.

## Iteráció 2026-12-20 05:58 CET — éjszakai talaj/út barna-mosás (kapu 2.+3. pont)
- Hiány (screenshot): Singapore éjszaka az út/talaj barna-tan, nem
  kékesszürke; barna pixelarány 29,70%, képátlag RGB (92,74,63).
  Okok: applyWeather csak road/kerb/ridge anyagot tintelt (kavics
  #665a48, fű-apron, beton, világos fal tint nélkül); SG/night preset
  nedves-tükör út (rough 0,18/0,22, env 1,50/1,30) meleg env-lobe-okkal;
  planáris reflexió-overlay száraz éjjel is 0,78/0,74 erősséggel.
- Javítás (közös rendszer, minden pálya): APEX-ITER-GROUND talaj-tint
  időjárásonként (éjjel runoff 0x54657a, apron 0x46586a, beton
  0x5d6d80, világos fal 0x66758a; esőben hidegebb/sötétebb; golden
  változatlan), GROUND2 száraz éjszakai út (SG rough 0,38/env 0,90/
  szín 0x6e7f92, bounce 0,34→0,20, sat 1,14→1,07; night rough
  0,36/env 0,95), GROUND3 reflexió-overlay száraz éjjel 0,78→0,36
  (SG) / 0,74→0,40 (általános), esőben változatlan 0,85/0,80.
  Patch: hidden_files/iter-ground-apply.py (újrafuttatható).
- Teszt: node --check OK; screenshot-kapu 640×360 low ugyanarról a
  start-nézőpontról Hungaroring (zöld) / Monaco (városi) / Singapore
  (éjszakai) előtte/utána: iter-ground-{before,after,after2,after3}-*.png.
  Konzolhiba/pageerror/failedReq 0/0/0 minden körben. Singapore barna
  pixelarány 29,70→26,85%, átlag (92,74,63)→(88,71,62); járda/talaj
  hidegebb, de az útfelület meleg reflektor-mosása megmaradt (crop-
  átlag változatlan (133,95,67) — következő kör célja). Golden
  Hungaroring/Monaco gyakorlatilag változatlan (szándékos).
- Geometria (külön jelentve, fény-kör, változatlan): forrás-asset —
  játékosautó 233 759 → 935 036 tri (cél ≥2M/autó, ~2,1× hiány);
  jelenet-census (low, start, after3) Hungaroring 2 916 389 / Monaco
  1 947 548 / Singapore 2 308 892 tri (cél milliárdos
  forrás-assetkönyvtár — nagyságrendekkel alatta). Renderelt
  tri/frame (low, 640×360, pixelRatio 1): 2 059 800/577 draw,
  1 941 114/596, 2 258 632/641 (draw-csökkenés párhuzamos körből).
- Őszinte pontozás (10-es): növényzet 6,5, fény/árnyék 5→5,5,
  anyagok 6, mezőny/kamera 6, HUD 6, geometria-sűrűség 4.
  Nem "cinematic kész".
- Következő legnagyobb hiány: meleg reflektor-mosás az útfelületen
  éjjel (floodlight spot/pool szín és erősség), boot-blokk
  szétterítés, lombkorona alfa-rétegzés.
- Godot ág nem változott, újraexport nem kellett.

## Iteráció 2026-12-20 05:58 CET — éjszakai reflektor hidegfehér (kapu 2. pont)
- Hiány: Singapore éjjel meleg/barna mosás. Fontos mérés-tanulság: a
  screenshot-kapu eddig a 2,4 s-os preset-blend elején készült (rAF
  kikapcsolva, step() nem hív GI-update-et), ezért golden-preset
  látszott éjjel is. Most __apex.lightGI teszt-hook + update(3) a
  kapuban: blend befejezve mérünk. Blend után is meleg volt:
  barna pixelarány 6,76%, képátlag (93,92,89), útcrop (41,46,52).
- Okok: singapore-night/night env-lobe meleg fehér (0xfff0d8 i=14,
  0xffe6c0 i=12, 0xffc46b i=9), meleg fill/bounce/neonA, legacy
  éj-branch (fill 0xffc46b, út rough 0,24/env 1,15, exposure 1,68),
  reflektor pool/cone additív meleg (0xffdf9e op 0,07), meleg
  fényszóró/kúp/halo/csík.
- Javítás (közös rendszer, minden éjszakai pálya): APEX-ITER-FLOOD
  (19 hunk) + FLOOD2 (8) + FLOOD3 fényerő-vissza: hidegfehér lobe
  (0xeaf2ff i=12,5 / 0xdceaff i=11 / 0xcfdce8 i=7), SG exposure
  1,46→1,56, út rough 0,38→0,46 env 0,90→0,70, fill/bounce/neonA
  hidegebb, legacy éj = preset-értékek, pool op 0,07→0,045
  hideg színnel, lámpafej/halo/csík/fényszóró hidegfehér.
  Patch: hidden_files/iter-flood-apply.py + iter-flood2-apply.py.
- Teszt: node --check OK; screenshot-kapu 640×360 low, blend
  befejezve, Hungaroring (zöld) / Monaco (városi) / Singapore
  (éjszakai): iter-flood-before2-singapore.png (régi kód),
  iter-flood-after4-*.png, after5-singapore (fényerő-finomítás).
  Konzolhiba/pageerror/failedReq 0/0/0. Singapore barna pixelarány
  6,76→3,13%, képátlag (93,92,89)→(82,90,100), útcrop
  (41,46,52)→(37,46,58): kékesszürke floodlit-út, meleg akcentus
  az épületeken/neonon maradt. Golden pályák változatlanok
  (szándékos).
- Geometria (külön jelentve, fény-kör, változatlan): forrás-asset —
  játékosautó 233 759 → 935 036 tri (cél ≥2M/autó, ~2,1× hiány);
  jelenet-census (low, start, after4) Hungaroring 2 916 389 /
  Monaco 1 947 548 / Singapore 2 308 892 tri (cél milliárdos
  forrás-assetkönyvtár — nagyságrendekkel alatta). Renderelt
  tri/frame (low, 640×360, pixelRatio 1): 2 059 800/577 draw,
  1 949 154/577, 2 269 152/627.
- Őszinte pontozás (10-es): növényzet 6,5, fény/árnyék 5,5→6,
  anyagok 6, mezőny/kamera 6, HUD 6, geometria-sűrűség 4.
  Nem "cinematic kész".
- Következő legnagyobb hiány: lombkorona alfa-rétegzés (blob-alap
  még), kontaktárnyék-erősség, boot-blokk szétterítés.
- Godot ág nem változott, újraexport nem kellett.

## Iteráció 2026-12-20 07:28 CET — lombkorona alfa-rétegzés (kapu 1. pont)
- Hiány (screenshot): a lomb tömör blob-mag volt, a kártyaréteg nem törte
  a sziluettet; Singapore planter-bokrai lime-zölden világítottak éjjel
  (lime-pixelarány 2,69%, zöld-átlag RGB (96,150,103)). Okok: foliageMat
  minden kindra 1,38× fényerő; planter-tint li 0,40–0,60 és akác
  li 0,68–0,86 (fa-rendszer: 0,09–0,21); kártya csak 10/5/3 blobonként
  (near/mid/far, TD-súlyozva), maggal azonos tónusban.
- Javítás (közös rendszer, minden pálya): APEX-ITER-CANOPY (5 hunk) —
  kind-alapú fényerő (blob-mag 1,10, needle 1,08, hedge 1,12, kártya
  1,44, tuft 1,24), blobFill mag-tint li×0,8, kártya 18/9/4 + nyárfa 12
  + bokor 10 blobonként, méret near 1,12→1,30, elhelyezés rr 0,86–1,22
  (sziluett-törés), kártyahegy li +0,11 (cap 0,40). CANOPY2 (3 hunk):
  planter li 0,17–0,28, akác li 0,30–0,42, graffiti-cserje paletta
  sötétítve. Patch: hidden_files/iter-canopy-apply.py +
  iter-canopy2-apply.py.
- Teszt: screenshot-kapu 640×360 low ugyanarról a start-nézőpontról
  Hungaroring (zöld) / Monaco (városi) / Singapore (éjszakai)
  előtte/utána: iter-canopy-{before,after,after2}-*.png.
  Konzolhiba/pageerror/failedReq 0/0/0 minden körben. Singapore
  lime-pixel 2,69→2,38→1,81%, zöld-átlag (96,150,103)→(57,105,68):
  sötét éjszakai bokor, nem neon. Hungaroring: sötétebb mag,
  világosabb kártyahegyek, tört sziluett; zöld-pixel 3,13→2,45%
  (kevesebb lapos zöld felület). Monaco gyakorlatilag változatlan.
- Geometria (külön jelentve): forrás-asset — játékosautó 233 759 →
  935 036 tri (cél ≥2M/autó, ~2,1× hiány); jelenet-census (low, start)
  Hungaroring 2 916 389→2 934 713 (+18 324, +9 158 kártya-példány),
  Monaco 1 622 883, Singapore 2 308 892 tri (cél milliárdos
  forrás-assetkönyvtár — nagyságrendekkel alatta). Renderelt
  tri/frame (low, 640×360, pixelRatio 1): 2 059 800→2 078 124/581
  draw, 1 235 732/635, 2 269 152/627.
- Őszinte pontozás (10-es): növényzet 6,5→7, fény/árnyék 6,
  anyagok 6, mezőny/kamera 6, HUD 6, geometria-sűrűség 4.
  Nem "cinematic kész".
- Következő legnagyobb hiány: kontaktárnyék-erősség az autók alatt /
  boot-blokk szétterítés, fenyő-kártyaréteg (needle card hiányzik),
  geometria-sűrűség (4/10).
- Godot ág nem változott, újraexport nem kellett.

## Iteráció 2026-12-20 08:58 CET — kontaktárnyék-erősség (kapu 2. pont)
- Hiány (screenshot): az autók alatt alig látható árnyékpool, az AI-mezőny
  lebeg. Mérés: shadowTex mag-alfa 0,60 × opacity 0,52 (golden, SSAO
  nélkül) = 0,31 effektív sötétítés; referenciákon 0,55–0,7. További hiba:
  placeContact() a nap-azimut felé FORGATTA a blobot
  (rotation.z=atan2(-lx,-lz)), így a textúrába égetett kerékfoltok és
  sill-sávok lecsúsztak a kerekekről, amint a nap nem a kocsi
  tengelyében állt.
- Javítás (közös rendszer, minden pálya/autó): APEX-ITER-CONTACT
  (6 hunk) — shadowTex alfa: halo 0,30→0,34, sziluett 0,48→0,62, mag
  0,60→0,80, sill 0,42→0,55, kerékfolt 0,78→0,92, gradiens-stop
  0,68→0,78 (élesebb perem); baseOpacity golden 0,52→0,70, rain
  0,30→0,40, night 0,44→0,60; ssaoFactor 0,76/0,85/0,82→0,82/0,88/0,86;
  placeContact forgatás nélkül (csak eltolás+nyújtás, stretch golden
  1,22→1,14). Patch: hidden_files/iter-contact-apply.py.
- Teszt: node --check OK; screenshot-kapu 640×360 low ugyanarról a
  start-nézőpontról Hungaroring (zöld) / Monaco (városi) / Singapore
  (éjszakai) előtte/utána: iter-contact-{before,after}-*.png.
  Konzolhiba/pageerror/failedReq 0/0/0 mindkét körben. Játékosautó
  alatti crop (215,245–425,315): Hungaroring átlagfény 79,2→74,0,
  sötét pixel (lum<40) 33,9→40,5%; Monaco 90,2→88,7, sötét
  14,0→18,9%; Singapore 90,4→88,4, sötét 33,5→34,0% (éjjel a pool
  finomabb, nem neon). Vizuálisan sötétebb, földelt pool játékos és
  AI alatt, nem túlzott.
- Geometria (külön jelentve, fény-kör, változatlan): forrás-asset —
  játékosautó 233 759 → 935 036 tri (cél ≥2M/autó, ~2,1× hiány);
  jelenet-census (low, start) Hungaroring 2 907 785 / Monaco
  1 947 548 / Singapore 2 145 740 tri (cél milliárdos
  forrás-assetkönyvtár — nagyságrendekkel alatta). Renderelt
  tri/frame (low, 640×360, pixelRatio 1): 2 053 748/435 draw,
  1 949 154/577, 2 022 480/616.
- Őszinte pontozás (10-es): növényzet 7, fény/árnyék 6→6,5,
  anyagok 6, mezőny/kamera 6, HUD 6, geometria-sűrűség 4.
  Nem "cinematic kész".
- Következő legnagyobb hiány: fenyő-kártyaréteg (needle card hiányzik),
  boot-blokk szétterítés, geometria-sűrűség (4/10).
- Godot ág nem változott, újraexport nem kellett.

## Iteráció 2026-12-20 10:37 CET — fenyő tűlevél-kártyaréteg (kapu 1. pont)
- Hiány: a lombos/nyárfa/bokor alfa-kártyát kapott, a fenyő csak 5 tömör
  needleTex-kúp volt — sima kúp-sziluett minden természeti pályán.
- Javítás (közös rendszer): APEX-ITER-NEEDLE(+2/3/4 finomítás crop-
  bizonyíték alapján) — új needleCardTex (vékony tűlevelek, coverage
  0,68), hajlított ágkártya-geometria, radiális droop-elhelyezés a kúp
  helyi sugarához igazítva (rr = sx*(0,5+fy)*0,78–0,96), tier-LOD
  14/8/2 kártya/réteg × TD, csúcsréteg (li=4) kártya nélkül (az lógott
  ki az égbe lebegő darabként), li=3 fél sűrűség. Monaco/Singapore
  városi pályán nincs nature-rendszer, ott geometria változatlan.
  Patch: hidden_files/iter-needle{,2,3,4}-apply.py.
- Teszt: node --check OK; screenshot-kapu 640×360 low ugyanarról a
  start-nézőpontról Hungaroring (zöld) / Monaco (városi) / Singapore
  (éjszakai) előtte/utána: iter-needle-{before,after,after2,after3,
  after4}-*.png + iter-needle-crop-compare4.png. Konzolhiba/pageerror/
  failedReq 0/0/0 minden körben. Első változat lebegő kártyadarabjait
  a crop mutatta ki, 3 finomító kör kellett; végül a fenyő-sziluett
  ágrendszerszerű, ég-darabok eltűntek.
- Geometria (külön jelentve): forrás-asset — játékosautó 233 759 →
  935 036 tri (cél ≥2M/autó, ~2,1× hiány); jelenet-census (low, start)
  Hungaroring 2 907 805→2 917 433 (+9 628), Monaco 1 947 500,
  Singapore 2 145 740 tri (cél milliárdos forrás-assetkönyvtár —
  nagyságrendekkel alatta). Renderelt tri/frame (low, 640×360,
  pixelRatio 1): 2 041 036→2 050 664/411 draw, 1 951 476/533,
  2 067 420/588.
- Őszinte pontozás (10-es): növényzet 7, fény/árnyék 6,5, anyagok 6,
  mezőny/kamera 6, HUD 6, geometria-sűrűség 4. Nem "cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10), boot-blokk
  szétterítés, havas fenyők (snowPines) kártyarétege hiányzik.
- Godot ág nem változott, újraexport nem kellett.

## Iteráció 2026-12-20 11:55 CET — havas fenyő geometria+kártyaréteg (kapu 1+6. pont)
- Hiány: a havas fenyő (buildSnowPolished, Alpenring) az utolsó tömör
  növényzet volt: ConeGeometry(1,1,8) flatShading, textúra nélkül —
  világoszöld lapos "karácsonyfa" a crop-on, miközben a normál fenyő
  már needleTex + tűlevél-kártyát kapott. Hósapka szintén 8 szegmenses
  flat kúp, törzs 6 szegmens.
- Javítás (közös rendszer, minden havas pálya): APEX-ITER-SNOWPINE —
  kúp jitterGeo(Cone(1,1,26,4)) needleTex foliageMat-tal (8→208 tri,
  26×), hósapka jitterelt Cone(1,1,20,3) simított árnyalással, törzs
  6→12 szegmens, plusz tűlevél-kártyaréteg (snowPineCards, low 6 /
  egyébként 12 kártya/réteg, hajlított ágkártya, droop-elhelyezés,
  havas világosabb tint; a meglévő snowPine LOD/cull/density szabályok
  érvényesek rá). Patch: hidden_files/iter-snowpine-apply.py.
- Teszt: screenshot-kapu 640×360 low ugyanarról a start-nézőpontról
  Alpenring (havas) / Hungaroring (zöld) / Singapore (éjszakai) +
  Monaco ellenőrzés: iter-snowpine-{before,after,after2}-*.png +
  iter-snowpine-crop-compare.png. Konzolhiba/pageerror/failedReq
  0/0/0 minden körben. Crop: lapos világoszöld kúp helyett sötét
  tűlevél-textúrás, rétegzett, kártyás fenyő. Megjegyzés: az
  Alpenring→Hungaroring sorrendben futott census hó-maradványt mért,
  ezért Hungaroring/Monaco frissen, egyedül újramérve (változatlan).
  A hósapka a start-nézőpontból továbbra sem látszik (előtte sem) —
  külön vizsgálandó.
- Geometria (külön jelentve): forrás-asset — játékosautó 233 759 →
  935 036 tri (cél ≥2M/autó, ~2,1× hiány); jelenet-census (low, start)
  Alpenring 3 087 707→3 265 111 (+177 404), Hungaroring 2 917 433
  (változatlan), Monaco 1 947 500, Singapore 2 145 740 tri (cél
  milliárdos forrás-assetkönyvtár — nagyságrendekkel alatta).
  Renderelt tri/frame (low, 640×360, pixelRatio 1): Alpenring
  2 142 044→2 308 668/557 draw, Hungaroring 2 053 324/411,
  Monaco 1 952 790/534, Singapore 2 067 420/588.
- Őszinte pontozás (10-es): növényzet 7, fény/árnyék 6,5, anyagok 6,
  mezőny/kamera 6, HUD 6, geometria-sűrűség 4. Nem "cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10), boot-blokk
  szétterítés, hósapka láthatósága, aszfalt túl sötét/fehér zajos
  (anyagok 6/10).
- Godot ág nem változott, újraexport nem kellett.

## Iteráció 2026-12-20 11:22 CET — aszfalt-anyag: sötét + fehér zaj javítása (kapu 3. pont)
- Hiány: az aszfalt túl sötét volt, erős fehér adalék-csillogással és
  per-pixel szemcsével (crop-on fehér pöttyös zaj), erős normalScale-lel.
- Javítás (közös rendszer, minden pálya): APEX-ITER-ASPHALT (6 hunk) —
  albedo-alap 0,345→0,405, grain ±0,055→±0,025, aggHi 0,13→0,07,
  olajfolt-sötétítés 0,30→0,22, felgumizott sáv 0,28→0,20, csillogó
  adalék 16 000→5 000 db halványabb/sötétebb, normalScale 0,85→0,55,
  roadMat envMapIntensity 0,4→0,55. Patch: hidden_files/iter-asphalt-apply.py.
- Teszt: screenshot-kapu 640×360 low ugyanarról a start-nézőpontról
  Hungaroring (zöld) / Monaco (városi) / Singapore (éjszakai)
  előtte/utána: iter-asphalt-{before,after}-*.png +
  iter-asphalt-crop-compare.png. Konzolhiba/pageerror/failedReq 0/0/0
  mindkét körben. Útfelület-crop (60,260–220,350) átlagfény:
  Hungaroring 53,2→60,1, Monaco 58,9→66,2, Singapore 34,1→37,4;
  sötét pixel (lum<40): 22,4→19,6%, 7,8→2,4%, 72,2→64,4%.
  Crop: fehér zaj eltűnt, repedések/anyag olvasható, Singapore nedves
  reflexiója megmaradt.
- Geometria (külön jelentve, anyag-kör, geometria változatlan):
  forrás-asset — játékosautó 233 759 → 935 036 tri (cél ≥2M/autó,
  ~2,1× hiány); jelenet-census (low, start) Hungaroring 2 917 433,
  Monaco 1 947 500, Singapore 2 145 740 tri (cél milliárdos
  forrás-assetkönyvtár — nagyságrendekkel alatta; az after-kör
  censusában pályaváltási maradvány miatt Monaco alacsonyabbat mért,
  a patch nem nyúl geometriához). Renderelt tri/frame (low, 640×360,
  pixelRatio 1): 2 053 982, 1 249 312 (maradvány-hatás), 2 137 600.
- Őszinte pontozás (10-es): növényzet 7, fény/árnyék 6,5,
  anyagok 6→6,5, mezőny/kamera 6, HUD 6, geometria-sűrűség 4.
  Nem "cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10), boot-blokk
  szétterítés, hósapka láthatósága, fű-anyag részletessége.
- Godot ág nem változott, újraexport nem kellett.

## Iteráció 2026-12-20 12:20 CET — fű+kavics-kifutó anyag (kapu 3. pont)
- Hiány: aranyórában a fű lapos olíva volt (subpixel fűszálak, halvány
  kaszálási sáv), a crop pedig megmutatta, hogy a domináns talaj a
  barna kavics-kifutó — földútnak látszott minden pályán.
- Javítás (közös rendszer): APEX-ITER-GRASS (6 hunk: mélyebb zöld alap
  #3e6027→#33591f, erősebb kaszálási sáv, nagyobb világos csúcsú
  fűszál-csomók 150k→110k, kevesebb száraz/földfolt, normal 1,6→2,3)
  + APEX-ITER-GRASS2 (4 hunk: kavics-alap #665a48→#63625c, kőszín
  melegsége g·0,74→g·0,93 kékarány, bump 0,15→0,08).
  Patch: hidden_files/iter-grass-apply.py (+GRASS2 inline).
- Teszt: screenshot-kapu 640×360 low ugyanarról a start-nézőpontról
  Hungaroring (zöld) / Monaco (városi) / Singapore (éjszakai)
  előtte/utána/utána2: iter-grass-{before,after,after2}-*.png +
  iter-grass-crop-compare.png. Konzolhiba/pageerror/failedReq 0/0/0
  mindhárom körben. Kifutó-crop (450,150–635,260) átlagfény:
  Hungaroring 110,0→114,6, Monaco 126,5→130,2, Singapore 78,7→79,6;
  meleg pixel Monaco 78,3→52,6%. Crop: barna földút helyett szürke
  kavics, zöldebb fűsáv a kerb mellett.
- Geometria (külön jelentve, anyag-kör, geometria változatlan):
  forrás-asset — játékosautó 233 759 → 935 036 tri (cél ≥2M/autó,
  ~2,1× hiány); jelenet-census (low, start) Hungaroring 2 917 433,
  Monaco 1 947 500, Singapore 2 145 740 tri (cél milliárdos
  forrás-assetkönyvtár — nagyságrendekkel alatta). Renderelt
  tri/frame (low, 640×360, pixelRatio 1): 2 053 324/411 draw,
  1 952 790/534, 2 067 420/588.
- Őszinte pontozás (10-es): növényzet 7, fény/árnyék 6,5,
  anyagok 6,5, mezőny/kamera 6, HUD 6, geometria-sűrűség 4.
  Nem "cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10), boot-blokk
  szétterítés, hósapka láthatósága, égbolt/felhő lapossága.
- Godot ág nem változott, újraexport nem kellett.

## Iteráció 2026-12-20 13:36 CET — kontaktárnyék fekete trapéz javítása (kapu 2. pont)
- Hiány: az autók alatt éles peremű, tiszta fekete trapéz volt minden
  pályán (screenshot-kapu). Diagnózis raycast+pixel-méréssel: a
  kontakt-sík opacity-je 1 maradt mind a 12 anyagon, mert az
  applyWeather a kocsik létrehozása előtt futott; pixel (320,330)
  Hungaroring (0,0,0), kontakt nélkül (107,86,84), 0,35 opacity-vel
  (70,56,55). A blob-textúra alfa-szerkesztése önmagában nem
  változtatott a renderen (after3=after4 alsó fél) — nyitott kérdés,
  miért; az opacity a bizonyított kar.
- Javítás (közös rendszer, minden pálya/autó): APEX-ITER-CONTACT2
  (lágyabb gradiens), CONTACT2b (blob-margó), CONTACT2c
  (placeContact minden hívásnál beállítja az időjárás szerinti
  opacity-t), CONTACT2d (réteg-alfák), CONTACT2e (opacity
  aranyóra 0,70→0,42, eső 0,40→0,26, éj 0,60→0,36 minden
  beállítási ponton: SSAO baseOpacity, applyWeather, placeContact).
  Patchok: hidden_files/iter-contact2{,b,c,d,e}-apply.py.
- Teszt: screenshot-kapu 640×360 low ugyanarról a start-nézőpontról
  Hungaroring (zöld) / Monaco (városi) / Singapore (éjszakai)
  előtte/utána5: iter-contact2-{before,after5}-*.png +
  iter-contact2-crop-compare.png. Konzolhiba/pageerror/failedReq
  0/0/0 minden körben. Autó melletti útsáv (175–235 + 425–485,
  300–355) átlagfény / sötét pixel (lum<25): Hungaroring
  13,4→47,2 / 79,5→2,6%, Monaco 67,3→67,3 / 0,0% (sáv nem a
  kontakton), Singapore 46,3→61,1 / 46,3→41,2%. Crop: az út
  textúrája átlátszik az árnyékon, a trapéz-perem még látszik,
  de nem fekete folt többé.
- Előző kör pótlása: APEX-ITER-GEOSEG (11:24, napló nélkül maradt):
  alacsony szegmensű primitívek ~4× tri (12 típus, 20 előfordulás),
  screenshot-kapu 0 hiba; census-ugrás pályaváltási maradvánnyal
  kevert, nem a patch eredménye.
- Geometria (külön jelentve, árnyék-kör, geometria változatlan):
  forrás-asset — játékosautó 233 759 → 935 036 tri (cél ≥2M/autó,
  ~2,1× hiány); jelenet-census (low, start) Hungaroring 3 785 629,
  Monaco 2 261 004, Singapore 2 535 028 tri (cél milliárdos
  forrás-assetkönyvtár — nagyságrendekkel alatta). Renderelt
  tri/frame (low, 640×360, pixelRatio 1): 2 169 848/429 draw,
  2 053 190/488, 2 263 348/545.
- Őszinte pontozás (10-es): növényzet 7, fény/árnyék 6,5→7,
  anyagok 6,5, mezőny/kamera 6, HUD 6, geometria-sűrűség 4.
  Nem "cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10), HUD
  jobb-felső átfedés (CSAPAT/minimap), blob-textúra alfa-hatástalanság
  oka, boot-blokk szétterítés, hósapka láthatósága.
- Godot ág nem változott, újraexport nem kellett.

## Iteráció 2026-12-20 next8 — Miami draw-kapu + HUD/fetch (P0)
- APEX-NEXT8: env tavolsag-kapu (merge utan maradt kis/kozepes mesh bounding-sphere regisztracio), palm chunk maxDist sapka 340, neon 400, mobil/low env cull-skala x0.72, AI caster-kapu rank<1/38m, shadowEvery low+mobil 3->4. Kill: ?nonext8=1|shadow,palm,neon,gate,cull
- APEX-NEXT8B: HUD lassu-ag DOM-cache (_hudSet), t-drs/t-pit per-frame cache, fetch-abort registry (gate cancel/timeout abortalja a futo chunk-fetch-eket, slot-varok elutasitva, retry nelkul), chunk-worker yield, preload abort ujra-sorba. Kill: ?nonext8hud=1 / ?nonext8fetch=1
- Meres Miami low builtin qa-light: baseline 316 draw (QA sav) / census 320; gate v1 census 315 frame median 321; cull-kapuval censusFrustum 295 draw (env 192, auto 103), frame min/median/p95 298/301/335 (arnyek-frame), tri median 1,703M, heap 33,5-45,2 MB, konzolhiba 0. Census-cel <300 elerve, frame-median 301 hatareset, tri-cel <1,5M NINCS elerve (geoseg tri-noves).
- Drive qa-drive smoke Hungaroring: falutkozes 0 mindharom fazisban, egyenes drift 0,004 m, steer bal 0,143 jobb 0,186, konzolhiba 0; SwiftShader frame-cel miatt inconclusive (gas-kapu fail a keves frame miatt).
- Screenshot: screenshots/next8-miami.png (qa-out2; qa-out3 screenshot timeout).

## Iteráció 2026-12-20 14:35 CET — égbolt/felhő láthatóság + rajt-RAF fallback (kapu 2. pont)
- Hiány: lapos, felhőtlen ég minden pályán. Gyökérokok: (1) a lightGI
  applyState low minőségben 0-ra állította az uCloudCover-t; (2) a
  felhő-küszöb ct=0,72−0,42·cover túl magas volt; (3) a dens
  horizont-fade (0,02–0,22) a chase-kamera ég-sávjában elnyomta a
  felhőt; (4) cirrus low-on ki volt kapcsolva; (5) a fogAmt a felhők
  után mosott. Plusz boot-hiba: startRace dupla-RAF-ra várt fallback
  nélkül — RAF-álláskor (háttérfül/teszt) a rajt örökre beragadt.
- Javítás (közös rendszer): APEX-ITER-SKY/SKY2/SKY3 — low cover
  0→cloudBase·0,7, ct 0,56−0,38·cover, horizont-fade 0,008–0,10,
  cirrus low-on is, fogAmt 0,55/0,34→0,42/0,26, dens-keverés 0,92,
  uCloudBase 0,34→0,52; startRace RAF-várakozás 120 ms timeouttal.
  Patch: hidden_files/iter-sky-apply.py (+SKY2/SKY3 inline).
- Teszt: screenshot-kapu 640×360 low Hungaroring (zöld) / Monaco
  (városi) / Singapore (éjszakai) előtte/utána: iter-sky-{before,
  after3}-*.png + iter-sky-crop-compare.png. Konzolhiba/pageerror/
  failedReq 0/0/0 minden körben. Ég-crop (180,0–460,90) átlagfény:
  Hungaroring 80,0→93,0 (szórás 45,7→46,9), Monaco 105,1→105,2,
  Singapore 66,3→66,3. Crop: üres gradiens helyett lágy felhősávok.
- Geometria (külön jelentve, shader-kör, geometria változatlan):
  forrás-asset — játékosautó 233 759 → 935 036 tri (cél ≥2M/autó,
  ~2,1× hiány); jelenet-census (low, start) Hungaroring 3 785 629,
  Monaco 2 261 004, Singapore 2 794 313 tri (cél milliárdos
  forrás-assetkönyvtár — nagyságrendekkel alatta). Renderelt
  tri/frame (low, 640×360, pixelRatio 1): 2 169 848/422 draw,
  2 053 190/481, 1 950 692/470.
- Őszinte pontozás (10-es): növényzet 7, fény/árnyék 6,5→7,
  anyagok 6,5, mezőny/kamera 6, HUD 6, geometria-sűrűség 4.
  Nem "cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10), hósapka
  láthatósága, Singapore túlvilágított mezőny (fehér kiégés).
- Godot ág nem változott, újraexport nem kellett.

## Iteráció 2026-12-20 14:31 CET — csapatrádió/minimap átfedés (kapu 5. pont)
- Hiány: a csapatrádió a minimap helyén állt; megjelenéskor a minimap
  leugrott, elrejtésekor azonnal visszaugrott, miközben a rádió 0,25 s
  alatt tűnt el — a két doboz egymást fedte (Singapore kapu-kép:
  „CSAPAT…" a minimap alatt). Determinisztikusan reprodukálva:
  rádió kényszerített show majd hide, screenshot az áttűnés alatt.
- Javítás (közös rendszer, minden pálya): APEX-ITER-HUDRADIO — rádió
  fixen a minimap alatt (top = --g + clamp(50px,7.7vw,106px) + 26px),
  a minimap soha nem mozdul, bc-flag kis képernyőn rádió esetén a
  rádió alá kerül (top --g+138px). Patch:
  hidden_files/iter-hudradio-apply.py.
- Teszt: screenshot-kapu 640×360 low Hungaroring (zöld) / Monaco
  (városi) / Singapore (éjszakai) előtte/utána:
  iter-hudradio-{before,after}-*.png + iter-hudradio-crop-compare.png.
  Konzolhiba/pageerror/failedReq 0/0/0 mindkét körben. Rádió-rect
  y 6→82 (minimap y 6, h 69, rés 7 px), átfedés show-állapotban
  0 px² mindhárom pályán; áttűnés-crop: előtte fedés, utána tiszta.
- Geometria (külön jelentve, CSS-kör, geometria változatlan):
  forrás-asset — játékosautó 233 759 → 935 036 tri (cél ≥2M/autó,
  ~2,1× hiány); jelenet-census (low, start, before-kör)
  Hungaroring 3 785 629 / Monaco 2 261 004 / Singapore 3 212 511 tri
  (cél milliárdos forrás-assetkönyvtár — nagyságrendekkel alatta;
  after-kör Monaco/Singapore censusában pályaváltási maradvány).
  Renderelt tri/frame (low, 640×360, pixelRatio 1): 2 169 848/422
  draw, 2 053 190/481, 2 346 676/454.
- Őszinte pontozás (10-es): növényzet 7, fény/árnyék 7, anyagok 6,5,
  mezőny/kamera 6, HUD 6→6,5, geometria-sűrűség 4.
  Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10), hósapka
  láthatósága, Singapore túlvilágított mezőny (fehér kiégés),
  minimap-címke csonkolása („MARINA BAY S…", „CIRCUIT DE M…").
- Godot ág nem változott, újraexport nem kellett.

## Iteráció 2026-12-20 next9 — Miami tri <1,5M + async env yield
- APEX-NEXT9 tri szegmens-sapka mobil/low: kokusz/bulb sphere 20x16->10x8, frond plane 14x5->9x3, palm trunk tube 10x9->7x7, tireStack cylinder 32->14, hedge/blob icosa detail2->1. Kill: ?nonext9=1|tri,car,async
- AI far-strip rank>=2 & >62m (volt 90m).
- Async env: buildEnvironment async, _envYield szakaszhatarokon (city/nature, pre/post-merge, gates), generacio-token stale-abort, selectTrack/startRace await, raceGate progress nem tunik el epites elott.
- Meres Miami low builtin qa-light: censusFrustum 295 draw (env192 auto103), frame median 301 draw / 1,406M tri (volt 1,703M), p95 arnyek-frame 335/1,649M, heap 61MB, screenshot kesz. Tri-cel <1,5M median ELERVE, draw <300 median meg nincs (301).
- Konzolhiba: 1 env-stale pageerror a QA futasban, utana stale-catch javitva boot selectTrack-re.
- Deploy dpl_BtgaNRwegbJQNpcJQd4XBgWbbmFf, vegpontok HTTP200, NEXT9 marker eloben igazolva.

## Iteráció 2026-12-20 next10 — crowd tri + draw <300 + árnyék-tri (mobil/low)
- APEX-NEXT10 crowd: személy-geometria 266->162 tri/fő low-on (fej
  sphere 12x8->8x6, kar cylinder 10->6 seg), zászló plane 14x5->6x2
  (140->24 tri), crowd LOD 150/265->110/200 m + determinisztikus
  shuffle (tier1 ritkítás egyenletes, nem sor-üresedés), loose
  150/460->95/320 m, tetőzászló+rúd csak tier0 (-2 draw/lelátó),
  kézi zászló + bunting low-on ki (-2 draw/tier0 lelátó),
  persons receiveShadow ki. Kill: ?nocrowdlow=1|geo,lod,draw
- Árnyék gyökérok: builtin AI kimaradt a rank/távolság caster-kapuból
  (updateCarLOD csak _lod-os GLB AI-t rangsorolt) -> mind a 11 builtin
  AI castolt, p95 árnyék-frame +34 draw / +243k tri. Most builtin is
  rank<1 & <=38 m, whitelist carAtlasMerged/cabinMerged6, GLB traverse
  whitelist mobil/low-on, shadowEvery degradáció-override javítva
  (Math.max). Kill: ?noshadowgate=1
- Mérés Miami low builtin qa-light (480x270, konzolhiba 0): frame
  median 301->295 draw / 1,406M->1,185M tri, p95 (árnyék-frame)
  335->297 draw / 1,649M->1,189M tri, censusFrustum 287 draw
  (env184 auto103) / 1,141M tri, shadowCaster census 5 draw / 29 986
  tri (volt ~34/243k), heap 77,6 MB. Draw <300 ÉS tri <1,5M medianban
  és p95-ben is ELÉRVE ezen a mérésen (4 frame-minta, SwiftShader).
- Drive qa-drive Hungaroring teljes: inconclusive (straight 41/60
  frame cap miatt), de falütközés 0 mindhárom fázisban, straight drift
  0,032 m, steer bal/jobb 0,229/0,229, konzolhiba 0.
- Screenshot: screenshots/next10-miami.png

## Iteráció 2026-12-20 15:xx CET — éjszakai highlight soft-clip (kapu 2. pont)
- Hiány: Singapore túlvilágított mezőny/homlokzat (fehér kiégés), az
  előző körök által jelölt hiány. Gyökérok: az éjszakai expozíció volt
  a legmagasabb minden napszak közül (lightGI night 1,52, Singapore-
  városi 1,56, applyWeather night 1,52, SG-paletta 1,46; nappali
  golden 1,30), emissiveScale éjjel 1,55, bloom 0,54–0,58.
- Javítás (közös rendszer, minden éjszakai pálya): APEX-ITER-NIGHTCLIP
  — night preset 1,52→1,30 (bloom 0,58→0,50), Singapore-városi
  1,56→1,34 (bloom 0,54→0,48), applyWeather night 1,52→1,30,
  SG 1,46→1,32, emissiveScale 1,55→1,28, expozíció-snap pálya/
  időjárás-váltáskor (|diff|>0,25). Patch:
  hidden_files/iter-nightclip-apply.py.
- Teszt: screenshot-kapu 640×360 low Hungaroring (zöld) / Monaco
  (városi) / Singapore (éjszakai) előtte/utána, expozíció-beállással:
  iter-nightclip-{before2,after2}-*.png + iter-nightclip-compare.png.
  Konzolhiba/pageerror/failedReq 0/0/0 mindkét körben. Singapore
  (HUD/countdown kizárva): tiszta fehér ≥245 0,173%→0,097% (−44%),
  átlagfény 90,2→87,8, sötét <16 1,67%→2,03%; fényes ≥230
  0,861%→0,986% (bloom-maradvány, őszintén jelölve). Nappali pályák
  gyakorlatilag változatlanok (Hungaroring fehér 0,001%→0,001%,
  Monaco 0,009%→0,009%). A kapuban mért expozíció ~1,37 mindkét
  körben (simítási átmenet), a célérték-csökkentés valós játékban
  érvényesül.
- Geometria (külön jelentve, fény-kör, geometria változatlan):
  forrás-asset — játékosautó 233 759 → 935 036 tri (cél ≥2M/autó,
  ~2,1× hiány); jelenet-census (low, after2) Hungaroring 2 644 251,
  Monaco 2 607 975, Singapore 2 793 714 tri (cél milliárdos
  forrás-assetkönyvtár — nagyságrendekkel alatta). Renderelt
  tri/frame (low, 640×360, pixelRatio 1): 1 506 408/357 draw,
  1 820 496/366, 1 919 245/533.
- Őszinte pontozás (10-es): növényzet 7, fény/árnyék 7→7,5,
  anyagok 6,5, mezőny/kamera 6, HUD 6,5, geometria-sűrűség 4.
  Nem "cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10), minimap-
  címke csonkolása ("MARINA BAY S…", "CIRCUIT DE M…"), hósapka
  láthatósága.
- Godot ág nem változott, újraexport nem kellett.

## Iteráció 2026-12-20 15:xx CET — HUD címke-csonkolás megszüntetése (kapu 5. pont)
- Hiány: előző körök által jelölt minimap-címke csonkolás („MARINA BAY
  S…", „CIRCUIT DE M…") + h-gap sor levágása: 213 px szöveg 114 px
  dobozban, clipCount=1 mindhárom kapu-pályán (640×360 low).
- Javítás (közös rendszer, minden pálya, csak ≤820 px / ≤480 px):
  APEX-ITER-HUDLABEL — h-gap rövid forma (▲ vezetéknév +delta ·
  ▼ vezetéknév −delta), minimap-név generikus rövidítése (STREET
  CIRCUIT/CIRCUIT DE/… elhagyása: MARINA BAY, MONACO); HUDLABEL2:
  h-gap 9 px; HUDLABEL3: bal oszlop 132→146 px (toronynevek is
  kiférnek: PIASTRI/TERAMA/JEFFEN/MARTIN/JUDGE). Asztali változatlan.
  Patch: hidden_files/iter-hudlabel{,2,3}-apply.py.
- Teszt: screenshot-kapu Hungaroring (zöld) / Monaco (városi) /
  Singapore (éjszakai) előtte/utána: iter-hudlabel-{before,after3}-*.png
  + iter-hudlabel-compare.png. Konzolhiba/pageerror/failedReq 0/0/0.
  h-gap 213/114 → 128/128 px, clipCount 1→0 mindhárom pályán;
  HUD-takarás 20,72→21,8% (Singapore 23,84→24,92%, bannerrel).
- Geometria (külön jelentve, HUD-kör, geometria változatlan):
  forrás-asset — játékosautó 233 759 → 935 036 tri (cél ≥2M/autó,
  ~2,1× hiány); jelenet-census (low, after3) Hungaroring 2 644 251,
  Monaco 1 930 492 (pályaváltási maradvány, before 2 189 777),
  Singapore 2 803 727 tri (cél milliárdos forrás-assetkönyvtár —
  nagyságrendekkel alatta). Renderelt tri/frame (low, 640×360,
  pixelRatio 1): 1 506 408/357 draw, 1 659 004/433, 2 049 042/429.
- Őszinte pontozás (10-es): növényzet 7, fény/árnyék 7,5, anyagok 6,5,
  mezőny/kamera 6, HUD 6,5→7, geometria-sűrűség 4.
  Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10), hósapka
  láthatósága, mezőny/kamera (6/10).
- Godot ág nem változott, újraexport nem kellett.

## Iteráció 2026-12-20 16:xx CET — aszfalt-repedés/varrat (kapu 3. pont)
- Hiány: minden pályán sötét pókháló-repedések az aszfalton (26 repedés/
  11 m-es csempe, alfa 0,55, 1,6k vonal) + erős kátrányvarrat csempénként
  (alfa 0,5) — a referenciák sima, finom szemcsés aszfaltjához képest
  játékos, ismétlődő minta.
- Javítás (közös rendszer, minden pálya): APEX-ITER-CRACK — repedés
  26→8/csempé, alfa 0,55→0,30, vonal 1,6k→0,9k, szegmens rövidebb;
  kátrányvarrat alfa 0,5→0,26, vastagság 3k→2k. Patch:
  hidden_files/iter-crack-apply.py.
- Teszt: screenshot-kapu 640×360 low Hungaroring (zöld) / Monaco
  (városi) / Singapore (éjszakai) előtte/utána ugyanarról a nézőpontról:
  iter-crack-{before,after}-*.png + iter-crack-compare.png.
  Konzolhiba/pageerror/failedReq 0/0/0 mindkét körben. Út-crop
  (140,225–270,345): Monaco sötét (<28) pixel 0,37%→0,17% (−54%),
  átlagfény 71,6→72,0; Hungaroring 55,5→56,1; Singapore 54,2→54,3
  (utóbbi kettő cropja árnyékot is tartalmaz, őszintén jelölve).
- Geometria (külön jelentve, anyag-kör, geometria változatlan):
  forrás-asset — játékosautó 233 759 → 935 036 tri (cél ≥2M/autó,
  ~2,1× hiány); jelenet-census (low, after) Hungaroring 2 644 251,
  Monaco 2 189 777 (pályaváltási maradvány; before 1 930 492),
  Singapore 2 803 727 tri (cél milliárdos forrás-assetkönyvtár —
  nagyságrendekkel alatta). Renderelt tri/frame (low, 640×360,
  pixelRatio 1): 1 506 408/357 draw, 1 424 512/382, 2 049 042/429.
- Őszinte pontozás (10-es): növényzet 7, fény/árnyék 7,5,
  anyagok 6,5→7, mezőny/kamera 6, HUD 7, geometria-sűrűség 4.
  Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10) mobil
  draw/tri-kerettel, mezőny/kamera (6/10), hósapka láthatósága.
- Godot ág nem változott, újraexport nem kellett.

## 2026-12-20 unreal30 (30 ügynök)
- 30 sáv audit/patch: workspace/apex-assets/unreal30/ (30 README, 5148 sor).
- Integrálva: fizika U17 (guminyomás, tengelyterhelés, traction cap, yaw-kick, FFB), hang19, tram06 pedál-HUD+sín, kamera16 (trauma-shake, FOV, lookback, replay, fotómód), minimap15 hibajavítások, AI védekezés/előzés, növényzet11 (fade, alfa-depth, tri-vágás), heap26 cache-leak javítás.
- QA Miami low builtin: draw medián 295/p95 297, tri medián 1,183M, heap 82,4 MB, konzolhiba 0, 11 AI.
- KPI másik pálya: Hungaroring 249/1,076M kapun belül; Alpen 313 draw, Singapore 372 draw kapu felett.
- Őszinte pontozás: QA rubrika 0/7 jelenet, átlag 20,9/60 pontozható képeken. Nem cinematic kész.

## Iteráció 2026-12-20 17:xx CET — P0NEXT syntax-fix + draw/tri kapu
- Kritikus hiány: a P0NEXT2 Miami-patch az első
  `function buildMiamiCinematic(){` előfordulásra, egy kommentbe
  szúródott be; a csonka fejléc-komment miatt az egész modul
  SyntaxErrorral ("Unexpected strict mode reserved word") állt le,
  a játék nem töltött be (QA: Alpen/Hungaroring/Miami/Singapore
  timeout-not-race, pageerror 1). Az élő deploy még a P0NEXT előtti,
  szintaktikailag ép változat volt (live game.js node --check OK,
  P0NEXT marker 0), tehát a törött kód nem ment ki.
- Javítás: APEX-ITER-SYNTAXFIX — a Miami polished fejléc-komment
  helyreállítva (hidden_files/iter-syntaxfix-apply.py), node --check
  a modulra OK. Ezzel a korábban elkészült, nem integrált P0NEXT/
  P0NEXT2 is érvénybe lépett: GLB low LOD, AI tier/impostor
  szigorítás (24/12 m, impostor 36 m), GLB caster-whitelist,
  látható builtin-fallback jelzés, gatewatch, Miami pálma-queue +
  chase-kamera, Suzuka cockpit keretezés.
- Teszt: screenshot-kapu 640x360 low Hungaroring (zöld) / Miami
  (városi) / Singapore (éjszakai): iter-drawgate-after-*.png +
  iter-drawgate-compare.png. Konzolhiba/pageerror/failedReq 0/0/0,
  GLB játékosautó betöltött (Porsche 992 GT3 R). Miami képén a
  180 lépéses szimuláció után a kamera falat mutat (qa-fast Miami
  builtin képe normális) — kamera-collider/mezőny-tolás őszintén
  következő hiányként jelölve.
- Geometria (külön jelentve): forrás-census (low, start)
  Hungaroring 2 559 434 / Miami 2 127 942 / Singapore 2 624 996 tri
  (cél milliárdos forrás-assetkönyvtár — nagyságrendekkel alatta;
  játékosautó forrás 935 036 tri, cél >=2M/autó, ~2,1x hiány).
  Renderelt tri/frame + draw (low, 640x360, pixelRatio 1):
  Hungaroring 1 402 926/327 (CRACK-kör: 1 506 408/357),
  Miami 1 084 560/250, Singapore 1 155 614/335 (CRACK-kör:
  2 049 042/429; unreal30 QA: 372 draw). Tri-cél <1,5M mindhárom
  pályán elérve ezen a mérésen, draw <300 csak Miamin.
- Őszinte pontozás (10-es): növényzet 7, fény/árnyék 7,5,
  anyagok 7, mezőny/kamera 6, HUD 7, geometria-sűrűség 4.
  Nem "cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10),
  Hungaroring/Singapore draw >300 low-on (unnamed/Object_ mesh-ek,
  bldgTrim csoportok), Miami kamera-fal a rajt utáni tolakodásban.
- Godot ág nem változott, újraexport nem kellett.

## 2026-12-20 P0NEXT (GLB KPI + fallback + Miami/Suzuka)
- Látható builtin fallback jelzés + gatewatch QA paraméter + ?mobile=1.
- GLB low/mobil: játékos LOD, caster-whitelist (árnyék-pass vágás), AI tier/impostor szigorítás, env cull/scatter vágás.
- Miami B1 pálma-merge+keretezés, Suzuka cockpit tükör/kamera/tetőpanel takarás javítás.
- GLB mobil KPI builtinExplicit=false: Alpen 353 draw/1,488M tri, Singapore 406/1,568M, Hungaroring 294/1,703M (előtte Alpen GLB 883/4,204M). Draw/tri kapu GLB-ben még nincs mindenhol elérve.
- Miami builtin 285 draw/1,173M tri, Suzuka cockpit 244/1,172M, konzolhiba 0.
- Vercel Git auto-deploy kikapcsolva (ignored build step exit 0), hosted deploy az egyetlen út.

## Iteráció 2026-12-20 17:xx CET — pályaváltás utáni kamera-fal (kapu 4. pont)
- Hiány: Miami rajtnál a kamera épületfalat mutatott (drawgate-kép),
  kamera-autó távolság 27,87 m, kamera-lat −20,35 (épületben), miközben
  Hungaroring/Singapore 5,9/5,88 m. Gyökérok: startRace snapelte a
  camPos-t, de a CAM16 chase-rugó állapota (_cam16Spring) a régi pálya
  koordinátáin maradt, és a rugó húzta vissza a kamerát; a 34 m-es
  snap-küszöb nem fogta meg (27,9 m < 34 m).
- Javítás (közös rendszer, minden pálya): APEX-ITER-CAMWALL — rugó-reset
  startRace-ben és teleportban; updateCamera biztonsági háló: camPos
  vagy rugó-pozíció >14 m eltérés a chase-céltól → azonnali snap
  (chase-táv 5,6–7,2 m, 14 m csak teleport/váltás/reset lehet).
  Patch: hidden_files/iter-camwall-apply.py, node --check OK.
- Teszt: screenshot-kapu 640×360 low Hungaroring (zöld) / Miami
  (városi) / Singapore (éjszakai) előtte/utána, azonos sorrendben:
  iter-camwall-{before,after}-*.png + iter-camwall-compare.png.
  Konzolhiba/pageerror/failedReq 0/0/0 mindkét körben. Miami kamera
  27,87→5,85 m, lat −20,35→+3,21, képközép egyedi színek
  2 066→30 173 (fal helyett rajtrács+város); Hungaroring/Singapore
  kamera változatlan (5,90/5,88 m).
- Geometria (külön jelentve, kamera-kör, geometria változatlan):
  forrás-asset — játékosautó 935 036 tri (cél ≥2M/autó, ~2,1× hiány);
  jelenet-census (low, after) Hungaroring 2 511 434 / Miami 2 075 622 /
  Singapore 2 580 676 tri (cél milliárdos forrás-assetkönyvtár —
  nagyságrendekkel alatta; census-szórás AI-LOD időzítésből).
  Renderelt tri/frame + draw (low, 640×360, pixelRatio 1):
  1 080 520/307, 1 771 612/408, 1 111 294/334. Őszintén: Miami
  draw/tri most azért magasabb a before-nél (250/1,085M), mert a
  kamera nem falat néz — a valós rajtrács-nézet 408 draw / 1,77M tri,
  a <300 draw / <1,5M tri mobilkapu felett.
- Őszinte pontozás (10-es): növényzet 7, fény/árnyék 7,5, anyagok 7,
  mezőny/kamera 6→6,5, HUD 7, geometria-sűrűség 4.
  Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10) mobil
  draw/tri-kerettel (Miami rajtrács 408 draw, Singapore 334,
  Hungaroring 307 — mind >300), Suzuka cockpit kitakarás,
  Miami aszfalt teal/víz-hatás.
- Godot ág nem változott, újraexport nem kellett.

## 2026-12-20 P0NEXT2 (env tri + Singapore transparent + GLB singleton + wall + cockpit)
- Env szerkezeti tri-vágás mobil/low: ribbon SUB, terrain cap, merged bucket split, Singapore additív FX chunk-konszolidáció, scatter geo-swap; kill ?noenvsg=1|ribbon,terrain,split,trans,scatter.
- GLB singleton merge 2. menet mobil/low, kill ?noglbsingleton=1; stats window.__apexGlbSingleton.
- Suzuka cockpit fehér takarás gyökérok: cabin tető body-atlaszba olvadt, cockpit toggle nem rejthette; cabinParts keep-listára került, cabinMerged6 úton rejthető.
- KPI qa-fast low: Singapore GLB mobil builtinExplicit=false, 11 AI, draw medián 375, tri medián 1,444M, census 351/1,343M, env199/683k, car152/660k, transparent69/109k, heap87,5MB, konzolhiba0. Előtte 376/1,489M, census352/1,388M. Draw<300 GLB-ben továbbra sincs elérve, tri<1,5M mediánban igen.
- Miami builtin 285/1,109M, heap45,2MB; Suzuka cockpit builtin 242/0,889M, heap104MB; konzolhiba mindkettőnél 0.
- Pontozás canvas-direct HUD nélkül: Miami16/60, Suzuka cockpit13/60 (előtte5/60), 42/60 nincs elérve.
- Wall: pure/node teszt ALL PASS; böngészős qa-wall integráció inconclusive (launch pipe javítva, majd 300s race-wait timeout terhelés alatt, checks0), nem jelenthető bizonyítottnak.
- Forrás-asset játékosautó 935036 tri cél>=2M; renderelt tri fent külön. Nem cinematic kész, telefonon hosszú játékra nem biztonságos.

## Iteráció 2026-12-20 18:xx CET — árnyék-caster trim (kapu 6. pont / teljesítmény)
- Hiány: low-on a GLB-autók minden merged csoportja castolt
  (P0NEXT2 whitelist minden merged_-t megtartott): shadow casters
  Hungaroring 55 / Miami 90 / Singapore 94, shadow tri
  245 587 / 396 270 / 880 777 — Singapore render-tri 79%-a árnyékpass.
- Javítás (közös rendszer, minden pálya/autó): APEX-ITER-DRAWMERGE —
  low/mobilon bucketenként (szülőnként) csak a legnagyobb tri-számú
  merged/carAtlasMerged csoport castol (karosszéria, kerekek),
  dísz/üveg/lámpa csoportok nem. Kill: ?nodrawmerge=1.
  Patch: hidden_files/iter-drawmerge-apply.py, node --check OK.
  Census-korrekció is: egyanyagú multi-group geometry 1 draw
  (korábbi visDraws túlbecsült: 372→252 Hungaroring).
- Teszt: screenshot-kapu 640×360 low Hungaroring (zöld) / Miami
  (városi) / Singapore (éjszakai) előtte/utána:
  iter-drawmerge-{before,after}-*.png + iter-drawmerge-compare.png.
  Konzolhiba/pageerror/failedReq 0/0/0. Pixel-diff kicsi
  (changedPx 3,0/3,1/0,5%, animáció+árnyékrészlet), autóárnyék megvan.
- Eredmény: shadow casters 55→35 / 90→57 / 94→35 (−36…−63%),
  shadow tri 245 587→222 539 / 396 270→294 897 / 880 777→483 848
  (−9/−26/−45%). Őszintén: render drawCalls nem csökkent
  (307/372→408 Miami AI-LOD időzítési szórással, 334) — az árnyékkamera
  a grid nagy részét eleve kizárta; a nyereség árnyékpass-tri és
  caster-szám, nem headline draw.
- Geometria (külön jelentve): forrás-asset — játékosautó 935 036 tri
  (cél ≥2M/autó, ~2,1× hiány); jelenet-census (low, after)
  Hungaroring 2 511 434 / Miami 2 075 622 / Singapore 2 580 676 tri
  (cél milliárdos forrás-assetkönyvtár — nagyságrendekkel alatta).
  Renderelt tri/frame + draw (low, 640×360, pixelRatio 1):
  1 080 520/307, 1 771 612/408, 1 111 294/334.
- Őszinte pontozás (10-es): növényzet 7, fény/árnyék 7,5,
  anyagok 7, mezőny/kamera 6,5, HUD 7, geometria-sűrűség 4.
  Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10); Miami
  rajtrács draw 408 és aszfalt teal/víz-hatás; Suzuka cockpit kitakarás.
- Godot ág nem változott, újraexport nem kellett.

## Iteráció 2026-12-20 18:xx CET — Miami száraz aszfalt (kapu 3. pont, anyagok)
- Hiány: Miami aranyóra aszfaltja korábbi képen türkiz/vizes tükör,
  e kör before-képén sötét vörösbarna, szemcse nélkül (út-crop
  átlag RGB 71,48,47). Ok: roadRough 0,62 + roadEnv 0,55 + cián
  env-lobe-ok (2,2/1,6) + neonB 0,18 + additív neon-film 0,12.
- Javítás (APEX-ITER-ASPHALT2): roadRough 0,62→0,68, roadEnv
  0,55→0,50, roadColor 0xbdb4a8→0xece0cc, neonB 0,18→0,11,
  cián lobe 2,2→1,3 és 1,6→0,9, neon-film opacitás 0,12→0,07.
  Első próbálkozás (0,80/0,36) túl sötét lett (67,38,37), ezért
  köztes érték. Patch: hidden_files/iter-asphalt2-apply.py,
  node --check OK.
- Teszt: screenshot-kapu 640×360 low Hungaroring (zöld) / Miami
  (városi) / Singapore (éjszakai) előtte/utána:
  iter-asphalt2-{before,after}-*.png + iter-asphalt2-compare.png.
  Konzolhiba/pageerror/failedReq 0/0/0. Miami út-crop átlag
  71,48,47→78,46,46, türkiz-pixel 0,04% mindkét körben (ezen a
  nézőponton a türkiz nem reprodukálódott, a sötét tükör igen);
  Hungaroring/Singapore pixel-azonos (preset csak Miami).
- Geometria (külön jelentve, anyag-kör, geometria változatlan):
  forrás-asset — játékosautó 935 036 tri (cél ≥2M/autó, ~2,1×
  hiány); jelenet-census (low) Hungaroring 2 511 434 / Miami
  2 075 622 / Singapore 2 580 676 tri (cél milliárdos
  forrás-assetkönyvtár — nagyságrendekkel alatta).
  Renderelt tri/frame + draw (low, 640×360, pixelRatio 1):
  1 080 520/307, 1 771 612/406, 1 111 348/330.
- Őszinte pontozás (10-es): növényzet 7, fény/árnyék 7,5,
  anyagok 7→7,2, mezőny/kamera 6,5, HUD 7, geometria-sűrűség 4.
  Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10); Miami
  rajtrács draw 406 (>300 mobilkapu), Suzuka cockpit kitakarás.
- Godot ág nem változott, újraexport nem kellett.

## 2026-12-20 NEXT11 (Singapore GLB draw + wall/Suzuka + Miami anyag)
- Singapore GLB draw-vágás mobil/low (APEX-NEXT11-SGDRAW, kill ?nonext11sg=1): streak/beam kapu tier2/impostor AI-n, merged üveg/fejlámpa tier2-rejtés, impostor 4→2 draw + küszöb 36→26 m, neon atlasz-merge, cityBuildings egyanyagú, sector2 kis-bucket merge. NEXT11b: AI tier 16/8→12/6 m.
- Mérés qa-fast low mobile GLB builtinExplicit=false 11 AI konzolhiba0: Singapore draw medián 375→351→335, tri 1,444M→1,187M, census 351→311, heap 87,5→82,4 MB. Draw<300 GLB-ben továbbra sincs elérve (335), tri<1,5M igen.
- Miami builtin qa-fast: 283 draw / 1,109M tri, census280, heap48,1 MB, konzolhiba0. Miami aszfalt teal gyökérok: env bounce/lobe türkiz + additív streak-film + halott road-paraméterek; javítva meleg bounce/tint, streak opacity .24→.12 (kill ?nonext11miami=1, 0 új draw).
- Wall/Suzuka (APEX-NEXT11WALL, kill ?nonext11wall=1): __apexWall stats hook stepPlayer-ből, Suzuka tükörlap bake-kizárás + élő render-target hátrakamera cockpitban, HUD takarásmérés __apexHud11 + kis viewport CSS, vista anchor ferris/torii .14→.10 sakura .03→.012. Node teszt ALL PASS; böngészős wall/Suzuka probe ebben a körben nem futott (terhelés), nem bizonyított.
- Integrációs ütközés javítva: _n11Part névütközés sgdraw/wall között (wall → _n11wPart), node --check OK.
- Forrás-asset játékosautó 935036 tri cél>=2M; renderelt tri fent külön. Nem cinematic kész, telefonon hosszú játékra nem biztonságos.

## Iteráció 2026-12-20 19:xx CET — reklámtábla-atlasz (kapu 6. pont / draw)
- Hiány: boards+boardBacks 10 márka × 2 típus külön anyaga chunkolva
  26/28/18 látható draw volt (Hungaroring/Miami/Singapore, low),
  összes draw 307/406/330 — mind a <300 mobilkapu felett.
- Javítás (közös rendszer, minden pálya): APEX-ITER-BOARDATLAS —
  big/low atlasz (ugyanaz a canvas-pixelmennyiség, márkánként egy sor)
  + merged quad-mesh elöl/hátul = 4 draw; hátoldal továbbra is
  olvasható (nem tükrözött), kamera-proxy AABB-k megőrizve
  (userData.camProxyList), kill: ?noboardatlas=1.
  Patch: hidden_files/iter-boardatlas-apply.py, node --check OK.
- Teszt: screenshot-kapu 640×360 low Hungaroring (zöld) / Miami
  (városi) / Singapore (éjszakai) előtte/utána:
  iter-boardatlas-{before,after}-*.png + iter-boardatlas-compare.png.
  Konzolhiba/pageerror/failedReq 0/0/0 mindkét körben. Táblák
  vizuálisan azonosak (Miami changedPx 0,16%; Hungaroring/Singapore
  diff HUD/AI-időzítés). Draw 307→271 / 406→374 / 330→297:
  Hungaroring és Singapore e harnessben <300, Miami még 374.
- Geometria (külön jelentve, draw-kör, forrásgeometria változatlan):
  forrás-asset — játékosautó 935 036 tri (cél ≥2M/autó, ~2,1× hiány);
  jelenet-census (low) Hungaroring 2 511 434 / Miami 2 075 622 /
  Singapore 2 580 676 tri (cél milliárdos forrás-assetkönyvtár —
  nagyságrendekkel alatta).
  Renderelt tri/frame + draw (low, 640×360, pixelRatio 1):
  1 080 520/271, 1 771 642/374, 1 111 382/297 (tri gyakorlatilag
  változatlan, +0/+4/+34: az egész pálya táblái rajzolódnak).
- Őszinte pontozás (10-es): növényzet 7, fény/árnyék 7,5,
  anyagok 7,2, mezőny/kamera 6,5, HUD 7, geometria-sűrűség 4.
  Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10); Miami
  rajtrács draw 374 (Object_# 54 + merged_0 43 + unnamed 29),
  Suzuka cockpit kitakarás.
- Godot ág nem változott, újraexport nem kellett.

## Iteráció 2026-12-20 19:xx CET — marshal/LED tábla-merge + wiper tier (kapu 6. pont / draw)
- Diagnózis (iter-unnamed-diag, 3 pálya): a marshal LED panelek
  (14 × panel+hátlap+keret+oszlop = 56 mesh) és a LED-kivetítők
  keret/oszlopai a csoport `noMerge` jelölése miatt minden pályán
  külön draw-ként maradtak (staticMerged skipWhy noMerge:
  Hungaroring 70 / Miami 99 / Singapore 130), pedig statikus
  geometria közös anyagokkal. Az AI Toyota ablaktörlője
  (Object_50 < Chassis-Wiper) a tier-classify névregexe miatt
  tier0 maradt (ősfanév nem számított), minden távolságból rajzolódott.
- Javítás (közös rendszer, minden pálya): APEX-ITER-SIGNSMERGE —
  mobil/low alatt a signsMarshal/signsLedScreen csoport nem kap
  noMerge-t, így a mergeStaticEnv összevonja őket; a közös mMat
  élő marshal-textúra képviselő anyagként megmarad, a
  textúra-frissítés változatlan. Kill: ?nosignsmerge=1. Plusz a
  tier-classify mirror/wiper/etc. regexe az ősfanevet is nézi
  (wiper tier1, >6 m-en rejtve rank>=1 AI-n).
  Patch: hidden_files/iter-signsmerge-apply.py + iter-wiper-apply.py,
  node --check OK.
- Teszt: screenshot-kapu 640×360 low Hungaroring (zöld) / Miami
  (városi) / Singapore (éjszakai) előtte/utána:
  iter-signsmerge-{before,after}-*.png + iter-signsmerge-compare.png.
  Konzolhiba/pageerror/failedReq 0/0/0 mindkét körben; jelenet
  vizuálisan azonos (pixel-diff 9,7–13,4% csak HUD rádió/torony
  időzítés). staticMerged: noMerge-skip 70→6 / 99→35 / 130→66
  (−64/pálya), merged mesh 398→460 / 914→977 / 928→990, into
  48→49 / 76→74 / 88→87 — a jelenet mesh-száma ~62-vel kevesebb
  pályánként.
- Őszintén: a rajtrács-nézőponton a marshal panelek nem voltak
  frustumban, az összevont egészpályás mesh viszont mindig
  rajzolódik, ezért a headline draw alig mozdult: 271→271 /
  374→373 / 297→297, render-tri +2 916 / +1 522 / +4 238
  (a távoli panelek trije is bekerül). A nyereség verseny közben
  jelentkezik (több panel egyszerre látszik: 4 draw/panel helyett
  összesen ~3), nem a rajtrács-mérésen.
- Geometria (külön jelentve, draw-kör, forrásgeometria változatlan):
  forrás-asset — játékosautó 935 036 tri (cél ≥2M/autó, ~2,1×
  hiány); jelenet-census (low) Hungaroring 2 511 434 / Miami
  2 075 622 / Singapore 2 580 676 tri (cél milliárdos
  forrás-assetkönyvtár — nagyságrendekkel alatta).
  Renderelt tri/frame + draw (low, 640×360, pixelRatio 1):
  1 083 436/271, 1 773 164/373, 1 115 620/297.
- Őszinte pontozás (10-es): növényzet 7, fény/árnyék 7,5,
  anyagok 7,2, mezőny/kamera 6,5, HUD 7, geometria-sűrűség 4.
  Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10); Miami
  rajtrács draw 373 (Object_# 54 = AI gumi+wiper, merged_0 43;
  a harness rAF nélkül nem futtatja az AI LOD/impostor frissítést,
  ezért ez a szám pesszimista), Suzuka cockpit kitakarás.
- Godot ág nem változott, újraexport nem kellett.

## 2026-12-20 APEX-HENRIS-TOWER
- HenrisLabs HQ torony minden pályán landmarkként, rajt közelében,
  pályától legalább 105 m-re, homlokzattal a pálya felé, 172,7 m magasan.
- Mobil/low LOD: 1,31 MB, 22 657 tri, 17 prim -> vertex-color bake
  solid/glow/glass bucket, cél ~3 draw. Desktop high: 18,62 MB,
  338 742 tri, 92 prim, 4 textúra -> anyagonkénti merge, max 24 draw.
- Streaming csak pályaépítéskor, chunk manifestből (mobil 16, high 228
  chunk), generáció-guard pályaváltásra, kill ?nohenris=1.
- QA: Miami A/B és qa-light terhelés miatt inconclusive, konzolhiba 0;
  KPI/screenshot bizonyíték alacsony loadnál pótlandó.

## 2026-12-20 20:xx CET — COCKPIT P0: GLB fekete lapok javítva
- Gyökérok (László Las Vegas telefon-screenshot): GLB játékosnál
  cockpit/steerWheel/helmet null volt, kamera nyers GLB belsejében,
  takaró karosszéria (halo/ülés/oldalfal/tető) fekete lapként.
- Javítás APEX-COCKPIT-P0 (kill ?nocockpitp0=1): osztályonkénti
  szempozíció (formula y1.06/z0.12, gt3/nascar/street y1.20-1.22/z0.38,
  hyper y1.12/z0.28), near 0.15 cockpitban, FOV 70-72+sebesség,
  GLB-re builtin cockpit overlay (kormány/kéz/dash/tükör), GLB
  anyag-klónokra clipping plane szem mögött 0.42m (cabin/tető/szárny/
  ülés takarás vágva), hyper canopyFrame cabinParts-ba.
- Teszt DOM screenshot HUD-dal 480x270 low: Las Vegas F1 GLB
  (builtinExplicit=false, RB16B, clippedMats 28, overlay true)
  pálya/kormány/dash/HUD látható, draw312 tri1.002M heap61MB err0:
  screenshots/cockpit-p0-las-vegas-f1.jpg. Suzuka GT3 GLB helyben
  fallback builtin (fetch timeout), cockpit/kormány/tükör látható.
  Miami inconclusive (settle timeout terhelés), Singapore fut.
- Forrás-asset külön: játékos GLB LOD 49 093 tri (cél >=2M/autó);
  renderelt Las Vegas cockpit 1 001 522 tri/frame, draw 312
  (mobil cél <300, kicsivel felette).
- Nem cinematic kész, pályák referencia-szint alatt.

## Iteráció 2026-12-20 19:55 CET — felüljáró-forgalom bake (kapu 6. pont / draw)
- Diagnózis (iter-unnamed2, 3 pálya): a highwayPanorama felüljáró-autói
  noMerge alatt autónként 5 anyag-mesh-sel futottak (test/üveg/gumi/
  fényszóró/zárófény), Singapore 9 autó = 45 mesh + 9 éjjeli streak,
  Miami 6 autó = 30 mesh. Rajtrács-nézőponton frustumon kívül, verseny
  közben viszont minden felüljárónál draw-t esznek.
- Javítás (közös rendszer, minden városi pálya): APEX-ITER-OVERPASSBAKE —
  mobil/low alatt vertex-color bake: standard részek (test+üveg+gumi)
  egy mesh, basic lámpák (HDR színnel) egy mesh, azaz 5→2 mesh/autó.
  Kill: ?nooverpassbake=1. Patch: hidden_files/iter-overpassbake-apply.py,
  node --check OK.
- Teszt: screenshot-kapu 640×360 low Hungaroring (zöld) / Miami (városi) /
  Singapore (éjszakai) előtte/utána: iter-overpassbake-{before,after}-*.png
  + iter-overpassbake-compare.png. Konzolhiba/pageerror/failedReq 0/0/0.
  Jelenet vizuálisan azonos (diff csak HUD-időzítés). Highway mesh-szám
  Miami 360→342 (−18 = 6 autó×3), Singapore 528→501 (−27 = 9 autó×3);
  probe: SG 9 autó, 18 baked mesh + 9 streak, konzolhiba 0.
  Rajtrács draw: Hungaroring 280→280, Singapore 306→306 (felüljáró
  frustumon kívül), Miami 382→346, de ez AI-pool véletlennel kevert,
  nem tulajdonítható tisztán a bake-nek.
- Geometria (külön jelentve, draw-kör, forrásgeometria változatlan):
  forrás-asset — játékosautó 935 036 tri (cél ≥2M/autó, ~2,1× hiány);
  jelenet-census (low) Hungaroring 2 547 251 / Miami 2 111 439→2 370 724
  (AI-pool eltérés) / Singapore 2 616 493 tri (cél milliárdos
  forrás-assetkönyvtár — nagyságrendekkel alatta).
  Renderelt tri/frame + draw (low, 640×360, pixelRatio 1):
  1 115 087/280, 1 609 902/346, 1 147 271/306.
- Őszinte pontozás (10-es): növényzet 7, fény/árnyék 7,5, anyagok 7,2,
  mezőny/kamera 6,5, HUD 7, geometria-sűrűség 4. Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10); Miami/Singapore
  rajtrács draw 346/306 (>300 mobilkapu, Object_# AI-részek +
  merged_0 játékosautó-csoportok), Suzuka cockpit kitakarás.
- Godot ág nem változott, újraexport nem kellett.

## Iteráció 2026-12-20 20:xx CET — reflektor-rendszer instancing (kapu 6. pont / draw)
- Diagnózis (iter-unnamed3-diag, Miami): a közös reflektor-rendszer
  pályánként 16 fej + 16 fény-kúp + 16 fényfolt = 48 külön mesh és
  48 külön anyag volt, live-jelölés miatt merge-ből kizárva; éjjel
  mind rajzolódott, nappal a kúp/folt opacity 0-val is mesh maradt.
- Javítás (közös rendszer, minden pálya): APEX-ITER-FLOODINST —
  3 InstancedMesh közös anyaggal (floodHeadsInst/floodConesInst/
  floodPoolsInst, frustumCulled=false), applyWeather
  userData.floodKind alapján állít opacityt és visible-t (nappal
  kúp/folt nem rajzolódik), lowSimplify kivétel a floodKind-ra
  (eddig low-on a 0,006 opacitys kúp éjjel is rejtve maradt).
  Kill: ?nofloodinst=1. Patch: hidden_files/iter-floodinst-apply.py,
  node --check OK.
- Teszt: screenshot-kapu 640×360 low Hungaroring (zöld) / Miami
  (városi) / Singapore (éjszakai) előtte/utána:
  iter-floodinst-{before,after}-*.png + iter-floodinst-compare.png.
  Konzolhiba/pageerror/failedReq 0/0/0. Hungaroring pixel-azonos
  (changedPx 0,0%), Miami/Singapore diff AI-pool/HUD-időzítés.
  Jelenet mesh-szám Hungaroring 770→725 (−45 = 48−3), Singapore
  1167→1116. Probe Singapore éjjel: 3 instanced mesh ×16,
  visible, fej emissiveIntensity 4,4, kúp opacity 0,006,
  folt 0,045, chunk-culling nem fogja őket.
- Őszintén: rajtrács headline draw alig mozdult (Hungaroring
  280→280, Singapore 327→309 AI-pool szórással, Miami 339→382
  AI-pool eltéréssel nem összevethető), mert a chunk-culling a
  távoli reflektorokat eddig is elrejtette; a nyereség mesh/anyag-
  szám (−45/pálya) és verseny közbeni draw, amikor több oszlop
  egyszerre látszik éjjel.
- Geometria (külön jelentve, draw-kör, forrásgeometria változatlan):
  forrás-asset — játékosautó 935 036 tri (cél ≥2M/autó, ~2,1×
  hiány); jelenet-census (low, after) Hungaroring 2 547 251 /
  Miami 2 111 439 (AI-pool eltérés) / Singapore 2 616 493 tri
  (cél milliárdos forrás-assetkönyvtár — nagyságrendekkel alatta).
  Renderelt tri/frame + draw (low, 640×360, pixelRatio 1):
  1 115 267/280, 1 804 995/382, 1 157 307/309.
- Őszinte pontozás (10-es): növényzet 7, fény/árnyék 7,5,
  anyagok 7,2, mezőny/kamera 6,5, HUD 7, geometria-sűrűség 4.
  Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10); Miami
  rajtrács draw AI-pool függően 339–382 (>300 mobilkapu,
  Object_#/merged_0 AI-részek), Suzuka cockpit kitakarás.
- Godot ág nem változott, újraexport nem kellett.

## Iteráció 2026-12-20 21:xx CET — HUD kompakt v4 + visszaszámláló-race (kapu 5. pont)
- Diagnózis (iter-fieldgrid before, 640×360 low): HUD panelek
  ~33%-ot takartak (torony/rádió/lower-third/sebesség/minimap),
  a skipCountdown után az async startRace folytatása visszatette
  a „3" visszaszámlálót a kép közepére. A mezőny hiánya a
  screenshoton harness-műtermék: 6 s álló lépés után az AI-k
  50–96 m-re voltak elöl (aiProbe), nem játékhiba.
- Javítás (közös rendszer, minden pálya): APEX-ITER-HUDC4 —
  kis viewporton posbox 140, torony 128×113, minimap 84×67,
  rádió 128×46, lower-third max 279×38, speedbox 148×91,
  banner/count kisebb; HUD-takarás ~33%→~25% (dobozösszeg,
  vignette nélkül). skipCountdown flaget az async startRace
  tiszteletben tartja, „3" nem tér vissza. Kill: ?nohudc4=1.
  Patch: hidden_files/iter-hudc4-apply.py, node --check OK.
- Teszt: screenshot-kapu 640×360 low Hungaroring (zöld) / Miami
  (városi) / Singapore (éjszakai) előtte/utána:
  iter-fieldgrid-{before,after}-*.png + iter-fieldgrid-compare.png.
  Konzolhiba/pageerror/failedReq 0/0/0.
- Geometria (külön jelentve, HUD-kör, forrásgeometria változatlan):
  forrás-asset — játékosautó 935 036 tri (cél ≥2M/autó, ~2,1×
  hiány); jelenet-census (low) Hungaroring 2 547 251 / Miami
  2 111 439 / Singapore 2 616 493 tri (cél milliárdos
  forrás-assetkönyvtár — nagyságrendekkel alatta).
  Renderelt tri/frame + draw (low, 640×360, pixelRatio 1, after):
  1 106 273/272, 1 733 107/367, 1 099 562/293 (Miami/Singapore
  AI-pool szórás, nem a HUD-kör hatása).
- Őszinte pontozás (10-es): növényzet 7, fény/árnyék 7,5,
  anyagok 7,2, mezőny/kamera 6,5, HUD 7,5, geometria-sűrűség 4.
  Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10); Miami
  rajtrács draw 367 (>300 mobilkapu, Object_#/merged_0 AI-részek).
- Godot ág nem változott, újraexport nem kellett.

## Iteráció 2026-12-20 21:50 CET — kerék-árnyékcaster vágás low/mobilon (kapu 6. pont / draw)
- Diagnózis (iter-shadowtrim before, 640×360 low): minden AI-autó a
  karosszéria mellett 4 kerék-buckettal is castolt (GLB: merged_1..4
  Wheel_FL/FR/RL/RR alatt, Miami/Singapore 44 caster; atlas-ág:
  wheelRearMerged, Hungaroring 11 caster). A kerékárnyék a
  karosszéria + kontaktárnyék lábnyomán belül van.
- Javítás (közös rendszer, minden pálya/autó): APEX-ITER-SHADOWTRIM —
  bindGLB-ben Wheel_*/wheel*Merged pivot alatti mesh low/mobilon nem
  castol; apexCarDrawCut keepCaster kizárja a wheelRearMerged szülőt.
  Kill: ?noshadowtrim=1. Patch: hidden_files/iter-shadowtrim-apply.py,
  node --check OK.
- Teszt: screenshot-kapu 640×360 low Hungaroring (zöld) / Miami
  (városi) / Singapore (éjszakai) előtte/utána:
  iter-shadowtrim-{before,after}-*.png + iter-shadowtrim-compare.png.
  Konzolhiba/pageerror/failedReq 0/0/0. Jelenet vizuálisan azonos,
  diff HUD-időzítés/AI-pool (changedPx 2,7/2,7/7,0%).
  Shadow-caster: Hungaroring 35→24, árnyék-tri 222 539→138 235
  (−84 304); Miami 57→13, 294 897→175 217 (−119 680); Singapore
  57→13 (AI-pool eltérés miatt árnyék-tri nem összevethető).
  Őszintén: a headline draw (272/367/293) nem mozdult, mert az
  árnyék-pass ütemezett (perf29, low-on nem minden frame) és a
  harness manuális renderje nem tartalmazta; a nyereség
  árnyék-frame-enként −11 (Hungaroring) / −44 (Miami, Singapore)
  draw és a fenti árnyék-tri.
- Geometria (külön jelentve, draw-kör, forrásgeometria változatlan):
  forrás-asset — játékosautó 935 036 tri (cél ≥2M/autó, ~2,1×
  hiány); jelenet-census (low, after) Hungaroring 2 547 251 /
  Miami 2 111 439 / Singapore 2 616 493 tri (cél milliárdos
  forrás-assetkönyvtár — nagyságrendekkel alatta).
  Renderelt tri/frame + draw (low, 640×360, pixelRatio 1, after,
  árnyék-pass nélkül): 1 106 273/272, 1 733 107/367, 1 099 562/293.
- Őszinte pontozás (10-es): növényzet 7, fény/árnyék 7,5,
  anyagok 7,2, mezőny/kamera 6,5, HUD 7,5, geometria-sűrűség 4.
  Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10); Miami
  főpass-draw 367 (>300 mobilkapu) — Object_# AI-részek (53 draw:
  Tire Object_ 4×11 + Wiper 11, Toyota GR GT3 singletonok) és
  merged_0_# 41 a következő célpont.
- Godot ág nem változott, újraexport nem kellett.

## 2026-12-20 APEX-HENRIS-QA HenrisTower QA bizonyíték
- Gyökérok javítva (APEX-HENRIS-QA-FIX): meshopt+quantized GLB
  interleaved attribútumai miatt merge elbukott, torony 17 draw-val
  láthatatlan/hibás bboxszal jelent meg. _henrisNormalizeGeo most
  kézzel deinterleave+dequantize, bounding box/sphere, visible+
  frustumCulled=false, live/noMerge jelölés.
- Miami A/B (480×270 low builtin, file://): ON __apexHenrisTower
  mobile 22 657 tri, prim 17, draw 1, height 172,7 m, x -420,3
  z -59,4, minTrackDist 175 m, s 0; mode race, AI 11, konzolhiba 0.
  Chase+cockpit tower visible, frustum true, cornersInView 2,
  size 66,3×172,7×51,6 m. KPI ON draw medián 280 / tri 1 116 678 /
  heap 48,1 MB; OFF 279 / 1 094 021 / 48,1 MB. Delta +1 draw,
  +22 657 tri, heap +0,0 MB. Screenshot: henris-miami-{on,off}-
  {chase,cockpit}.jpg (apex-assets/henris-tower/qa-out/).
- Őszintén: Hungaroring/Singapore/Las Vegas A/B terhelés (load
  10-24, SwiftShader) és navigation/wait timeout miatt inconclusive;
  Las Vegas state race/AI11/player, env gates-done, henris null
  420 s után — többpályás screenshot-bizonyíték pótlás kell.
  Miami elhelyezés nem takarásban: torony középen chase+cockpit
  nézetben látszik, homlokzat pálya felé.

## Iteráció 2026-12-20 22:xx CET — AI LOD gumi/ablaktörlő singleton draw-vágás (kapu 6. pont / draw)
- Diagnózis (iter-aidraw before + sg-stats, 640×360 low): minden AI LOD
  GLB autón 5 singleton maradt merge után (4 gumi Object_# a kerék-
  pivotokban + 1 ablaktörlő), Miami rajtrácson Object_# 47–53 draw.
  A felni merged célpont anyaga transparent-flagű (blendJunk), ezért
  az első próbában noTarget volt a skip-ok.
- Javítás (közös rendszer, minden pálya/AI LOD autó): APEX-ITER-AIDRAW
  — low/mobilon a gumi-singleton a saját kerék-pivotja legnagyobb
  opaque (vagy opacity≥0,98) merged meshébe olvad vertex-color
  sötétítéssel (0,10), az ablaktörlő-singleton rejtve. Játékosautó és
  desktop nem-low érintetlen. Kill: ?noaidraw=1.
  Patch: hidden_files/iter-aidraw-apply.py, node --check OK.
  Toyota GR GT3 (AI LOD) template: tires 4, wipers 1, skipped 0.
- Teszt: screenshot-kapu 640×360 low Hungaroring (zöld) / Miami
  (városi) / Singapore (éjszakai) előtte/utána:
  iter-aidraw-{before,after,compare}-*.png. Konzolhiba/pageerror/
  failedReq 0/0/0. Miami azonos AI-pool census mellett (srcTris
  2 111 439): Object_# 48→28 (csak játékosautó maradt), headline draw
  357→337 (shadowtrim-kör 367). Őszintén: a before-futás AI-poolja
  eltért (Miami draw 333, srcTris 2 370 724), ezért a −20 az azonos
  censusú köztes futáshoz mérve érvényes; Singapore pool is eltért.
  ChangedPx Hungaroring 0,33% / Miami 0,40% (HUD-időzítés), vizuálisan
  azonos; Singapore 5,38% AI-pool eltérés.
- Geometria (külön jelentve, draw-kör, forrásgeometria változatlan):
  forrás-asset — játékosautó 935 036 tri (cél ≥2M/autó, ~2,1×
  hiány); jelenet-census (low, after) Hungaroring 2 547 251 /
  Miami 2 111 439 / Singapore 2 198 295 (pool-eltérés) tri (cél
  milliárdos forrás-assetkönyvtár — nagyságrendekkel alatta).
  Renderelt tri/frame + draw (low, 640×360, pixelRatio 1, after):
  1 106 273/272, 1 734 407/337, 980 650/295.
- Őszinte pontozás (10-es): növényzet 7, fény/árnyék 7,5,
  anyagok 7,2, mezőny/kamera 6,5, HUD 7,5, geometria-sűrűség 4.
  Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10); Miami
  főpass-draw 337 (>300 mobilkapu) — merged_0_# 41 (AI karosszéria-
  bucketek) és (unnamed) 28 a következő célpont.
- Godot ág nem változott, újraexport nem kellett.

## GT30 QA finomhangolás — 2026-12-20
- GT GLB overlay kormány feljebb/közelebb/nagyobb (y0,98, z-0,48, scale1,22),
  kis magasságon touch gombok és steerpad kisebbek, cockpit takarás csökkent.
- Soros GLB DOM/HUD QA Las Vegas/Singapore/Qiddiya chase+cockpit: draw 142–244,
  renderelt tri 361 184–880 870/frame, heap 57,5 MB, konzolhiba 0.
- Pontozás /60: Las Vegas 25, Singapore 23, Qiddiya 19; kapu 42, nem cinematic kész.

## Iteráció 2026-12-20 22:xx CET — textúra nélküli Physical karosszéria-vödrök bake (kapu 6. pont / draw)
- Diagnózis (iter-bodydraw before, 640×360 low): az
  upgradeCarMaterial clearcoat miatt szinte minden autóanyag
  MeshPhysicalMaterial, az apexBakeKey viszont csak
  MeshStandardMaterialt fogad — a textúra nélküli vödrök
  (karbon/ülés/kipufogó/féknyereg/occlusion/rim) autónként külön
  draw-ként maradtak; játékosautón 21 merged_0 vödör, Miami
  merged_0 összesen 43 draw.
- Javítás (közös rendszer, minden autó/pálya, low/mobil):
  APEX-ITER-BODYDRAW — textúra nélküli, átlátszatlan,
  emissive/transmission/sheen/iridescence nélküli Physical anyag
  ugyanabba a vertex-color bake-osztályba sül (szín pontos,
  rough/metal kvantált, clearcoat low-on elmarad); textúrás/
  lámpa/üveg/decal érintetlen. Bake-csoport castShadow = bármely
  rész castolt. Kill: ?nobodydraw=1.
  Patch: hidden_files/iter-bodydraw-apply.py, node --check OK.
- Teszt: screenshot-kapu 640×360 low Hungaroring (zöld) / Miami
  (városi) / Singapore (éjszakai) előtte/utána, azonos
  src-census mellett: iter-bodydraw-{before,after,compare}-*.png.
  Konzolhiba/pageerror/failedReq 0/0/0. Vizuálisan azonos
  (changedPx Hungaroring 0,09%; Miami 2,71% rádió-HUD időzítés;
  Singapore 7,42% mozgó mezőny). Játékosautó merged_0 21→16.
  Draw: Hungaroring 272→259, Miami 310→292 (300-as mobilkapu
  alá), Singapore 293→279. Őszintén: renderelt tri Miami
  +1 914, Singapore +8 696 (nagyobb közös bounding sphere /
  singleton-merge), árnyék-tri +9,3k/+10,1k/+10,1k (any-cast).
- Geometria (külön jelentve, draw-kör, forrásgeometria változatlan):
  forrás-asset — játékosautó 935 036 tri (cél ≥2M/autó, ~2,1×
  hiány); jelenet-census (low) Hungaroring 2 547 251 / Miami
  2 788 922 / Singapore 2 606 480 tri (cél milliárdos
  forrás-assetkönyvtár — nagyságrendekkel alatta).
  Renderelt tri/frame + draw (low, 640×360, pixelRatio 1, after):
  1 106 273/259, 1 685 153/292, 1 102 409/279.
- Őszinte pontozás (10-es): növényzet 7, fény/árnyék 7,5,
  anyagok 7,2, mezőny/kamera 6,5, HUD 7,5, geometria-sűrűség 4.
  Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10);
  (unnamed) env 76/23/35 mesh (Hungaroring 81 draw) és
  Object_# 21–27 a következő draw-célpont; Miami draw pool-
  függően újra 300 fölé mehet (rosszabb poolnál 337 volt).
- Godot ág nem változott, újraexport nem kellett.

## Iteráció 2026-12-20 23:xx CET — egyedi textúrás kis env-meshek atlasz-merge-e (kapu 6. pont / draw)
- Diagnózis (iter-envdraw-diag, 640×360 low): a (unnamed) env-maradék
  nem egy rendszer: pályaszalagok (6×4000+8000 tri, védett), mozgó
  autóalkatrészek (Hungaroring 121 mesh mozdult 90 step alatt) és kis
  statikus textúrás táblák/panelek. Utóbbiak oka: apexBakeKey textúrás
  anyagot nem fogad, apexPoolKey map-uuid szerint bont — 21 féktávtábla
  (3 tartalom × 7 zóna, külön canvas), 12 signGantry, 4 signsPost,
  bigScreen/pedBridge/frHouse panelek egyenként rajzolódtak.
- Javítás (közös rendszer, minden pálya, low/mobil): APEX-ITER-ENVATLAS
  — bizonyítottan statikus, átlátszatlan, ≤64 tri, ≤40 m sugarú,
  UV 0..1, map==emissiveMap vagy nincs más map, custom-shader nélküli
  meshek anyag-osztályonként atlasz-canvasba sülnek UV-remappal,
  240 m-es térbeli klaszterekben (globális bucket mérve +2/+1/+2 draw
  volt a rajtrácson, ezért klaszter + maxDist 700 culling).
  Desktop nem-low érintetlen. Kill: ?noenvatlas=1.
  Patch: hidden_files/iter-envatlas-apply.py, node --check OK.
  Atlaszba sütve: Hungaroring 48→10, Miami 34→8, Singapore 37→9 mesh.
- Teszt: screenshot-kapu 640×360 low Hungaroring (zöld) / Miami
  (városi) / Singapore (éjszakai) előtte/utána, azonos src-census:
  iter-envatlas-{before,after,compare}-*.png. Konzolhiba/pageerror/
  failedReq 0/0/0. Vizuálisan azonos (changedPx 2,52/2,54/7,23%
  rádió-HUD fade + mozgó mezőny). Rajtrács-headline draw változatlan
  259/292/279, renderelt tri változatlan — ott kevés atlasz-elem volt
  látható. Több-nézőpontos env-only A/B (8 pozíció, kill-switch):
  Miami átlagdraw 266,5→257,0, Singapore 266,9→260,8, tri-átlag
  gyakorlatilag változatlan (+11/+8); Hungaroring első 6 nézőpont
  189,7→178,3, utolsó 2 nézőpont chunk-culling időzítés miatt
  szennyezett, nem számolva.
- Geometria (külön jelentve, draw-kör, forrásgeometria változatlan):
  forrás-asset — játékosautó 935 036 tri (cél ≥2M/autó, ~2,1×
  hiány); jelenet-census (low) Hungaroring 2 547 251 / Miami
  2 788 922 / Singapore 2 606 480 tri (cél milliárdos
  forrás-assetkönyvtár — nagyságrendekkel alatta).
  Renderelt tri/frame + draw (low, 640×360, pixelRatio 1, after):
  1 106 273/259, 1 685 153/292, 1 102 409/279.
- Őszinte pontozás (10-es): növényzet 7, fény/árnyék 7,5,
  anyagok 7,2, mezőny/kamera 6,5, HUD 7,5, geometria-sűrűség 4.
  Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10);
  (unnamed) maradék: pályaszalagok (védett, ~42 mesh/32k tri),
  átlátszó kis meshek (10×2 tri + pedBridge-üveg 4), Object_# 21–27
  (játékosautó GLB-részek); Miami draw rosszabb AI-poolnál újra
  300 fölé mehet.
- Godot ág nem változott, újraexport nem kellett.

## Iteráció 2026-12-20 23:xx CET — cockpit-belső GLB meshek cam-cullingja (kapu 6. pont / draw)
- Diagnózis (iter-objdraw-diag, 640×360 low): a játékosautó
  (Porsche 992 GT3 R) 21 látható Object_# draw-ja: 8 kerék-pivot
  (4 rim nomap Physical + 4 tyre map, mozgó), 1 kormány
  (INT_Steer), 3 külső statikus egyedi anyag (EXT_Grid_2 átlátszó,
  EXT_Details normalMap, EXT_Mechanics nomap+normalMap), 2
  féktárcsa (EXT_Disc/_0 egyedi map), 7 cockpit-belső singleton
  (BELT/INT_SAS/INT_ELECTRONICS/SPARCO_FOAM/DISPLAY/DISPLAY_SAS/
  LED_RACELOGIC). Miért nem sülnek össze: egyedi anyag/map miatt
  singletonok, a poolKey map-uuid szerint bont, a bake textúrást/
  normalMapot nem fogad; az UV csempézett (v=1..2, öv
  -3,6..9,9), ezért atlasz-merge nem biztonságos. A belső
  részek chase/hood/roof nézetben az üvegen át gyakorlatilag
  nem látszanak, mégis minden frame rajzolódtak (+3 merged INT_
  bucket: INT_DECALS/INT_Racelogic/INT_LED).
- Javítás (közös rendszer, minden GLB autó/pálya, low/mobil):
  APEX-ITER-OBJDRAW — mergeCarMeshes belső mesheket jelöl
  (COCKPIT/CINTURE/DISPLAY/LED lánc vagy INT_/DISPLAY/BELT_/
  SPARCO anyag; kormány/kerék/üveg/ablakháló/tükör kizárva):
  játékosautón csak cockpit nézetben látszanak
  (apexCarDrawCamVis), AI LOD autón mindig rejtve (Singapore
  Ford Mustang GT3 AI LOD: 18 mesh). Desktop nem-low
  érintetlen. Kill: ?noobjdraw=1.
  Patch: hidden_files/iter-objdraw-apply.py, node --check OK.
  Első próbában a castShadow-szűrő mindent kiszűrt (bind
  merge-időben mindenkin true-ra állítja) — javítva, újramérve.
- Teszt: screenshot-kapu 640×360 low Hungaroring (zöld) / Miami
  (városi) / Singapore (éjszakai) előtte/utána:
  iter-objdraw-{before,after,compare}-*.png. Konzolhiba/
  pageerror/failedReq 0/0/0. Vizuálisan azonos (changedPx
  1,70/2,44/2,45% HUD-időzítés). Azonos src-census mellett:
  Hungaroring draw 259→249, Singapore 274→264 (mindkettő -10 =
  7 Object_ + 3 merged INT_), renderelt tri -1 806 mindkettőn;
  Object_# Hungaroring 21→14, Singapore 23→16. Miami AI-pool
  eltért (src 2 111 439→2 370 724), headline nem összevethető,
  játékosautón ott is 10 jelölt mesh. Cam-verify (Hungaroring,
  kill-switch A/B): chase draw 318 vs 328 (-10), cockpit
  291=291 (belső 10/10 látható), hood 204=204, roof 172 vs
  182; kill-switchnél jelölés nincs. Konzolhiba 0.
- Geometria (külön jelentve, draw-kör, forrásgeometria
  változatlan): forrás-asset — játékosautó 935 036 tri (cél
  ≥2M/autó, ~2,1× hiány); jelenet-census (low, after)
  Hungaroring 2 547 251 / Miami 2 370 724 (pool-eltérés) /
  Singapore 2 616 493 tri (cél milliárdos
  forrás-assetkönyvtár — nagyságrendekkel alatta).
  Renderelt tri/frame + draw (low, 640×360, pixelRatio 1,
  after): 1 104 467/249, 1 575 753/292 (pool-eltérés),
  1 099 852/264.
- Őszinte pontozás (10-es): növényzet 7, fény/árnyék 7,5,
  anyagok 7,2, mezőny/kamera 6,5, HUD 7,5, geometria-sűrűség 4.
  Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10);
  Object_# maradék 14 (8 kerék rim/tyre mozgó pivotban, 1
  kormány, 3 külső statikus, 2 féktárcsa — kerék rim+tyre
  egybeolvasztása vertex-colorral a következő jelölt);
  (unnamed) env Hungaroring 76 mesh/81 draw; Miami draw
  pool-függően újra 300 fölé mehet.
- Godot ág nem változott, újraexport nem kellett.

## Iteráció 2026-12-21 00:xx CET — rajt-/pit-komplexum draw-vágás (kapu 6. pont / draw)
- Diagnózis (iter-unnamed4-diag + iter-startdraw before, 640×360
  low): a logban jelölt kerék rim+tyre merge a játékosautón nem
  biztonságos — rim fém (metal 1, rough 0,3, nomap, szín 505050),
  tyre matt textúrás (rough 0,96, map); egy anyaggal valamelyik
  romlik (fém felni mattá / gumi fémessé, textúravesztés). Ezért
  az (unnamed) env-maradékból a minden pályán megépülő közös
  rajt-/pit-komplexum a cél: pit-hall BoxGeometry 6 anyagcsoport,
  de csak 3 különböző anyag (pitSide×3, roof×2, pitFront×1);
  irányítótorony-kabin 6 csoport / 3 anyag; rajtgantry 5 lámpa
  külön mesh+anyag (floodHeads[0..4]), pedig mindig együtt
  kapcsolnak (countdown slice(0,5) 3,4→0, applyWeather i>=5).
- Javítás (közös rendszer, minden pálya, low/mobil):
  APEX-ITER-STARTDRAW — apexRegroupBoxMats az indexet anyag
  szerint átrendezi (6→3 csoport, vertex/anyag változatlan,
  pixel-azonos); az 5 lámpa egy merged mesh közös anyaggal, a
  floodHeads index-szerződés miatt ugyanaz a mesh 5× kerül be.
  Desktop nem-low érintetlen. Kill: ?nostartdraw=1.
  Patch: hidden_files/iter-startdraw-apply.py, node --check OK.
  Regroup pályánként 2 mesh (12→6 csoport), lámpa 5→1.
- Teszt: screenshot-kapu 640×360 low Hungaroring (zöld) / Miami
  (városi) / Singapore (éjszakai) előtte/utána:
  iter-startdraw-{before,after,compare}-*.png. Konzolhiba/
  pageerror/failedReq 0/0/0. Hungaroring azonos src-census és
  kamera mellett draw 249→242 (−7 rajtrácson; a másik doboz
  frustumon kívül volt), renderelt tri változatlan 1 104 467,
  changedPx 0,00% (pixel-azonos). Kill-switch A/B Hungaroring:
  249 vs 242, tri azonos, csoportok 6/6 vs 3/3. Miami AI-pool
  eltért (src 2 788 922→2 370 724), headline nem összevethető
  (282→285), unnamed draw 28→20; Singapore pool enyhén eltért,
  draw 269→257, changedPx 4,50% mozgó mezőny/HUD-időzítés.
- Geometria (külön jelentve, draw-kör, forrásgeometria
  változatlan): forrás-asset — játékosautó 935 036 tri (cél
  ≥2M/autó, ~2,1× hiány); jelenet-census (low, after)
  Hungaroring 2 547 251 / Miami 2 370 724 (pool-eltérés) /
  Singapore 2 616 493 tri (cél milliárdos forrás-assetkönyvtár
  — nagyságrendekkel alatta). Renderelt tri/frame + draw (low,
  640×360, pixelRatio 1, after): 1 104 467/242,
  1 575 753/285 (pool-eltérés), 1 099 852/257.
- Őszinte pontozás (10-es): növényzet 7, fény/árnyék 7,5,
  anyagok 7,2, mezőny/kamera 6,5, HUD 7,5, geometria-sűrűség 4.
  Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10);
  Object_# maradék 14 (kerék rim/tyre anyagromlás nélkül nem
  olvasztható — multi-material csoport továbbra is 2 draw);
  (unnamed) Hungaroring 71 mesh/73 draw (AI builtin meshek +
  pályaszalagok védettek); Miami draw pool-függően újra 300
  fölé mehet.
- Godot ág nem változott, újraexport nem kellett.

## Iteráció 2026-12-21 01:xx CET — kis viewport HUD-takarás (kapu 5. pont)
- Diagnózis (mobil mód, 640×360 low, pixelRatio 1): a HUD-panelek
  (posbox+tower+radio+minimap+speedbox+bcstrip+bc-lower) a képernyő
  25,3%-át fedték mindhárom tesztpályán; Singapore-on átmeneti
  banner/prox/battle elemekkel 37,6%. László P0 panasza a
  használhatatlan felület telefonon.
- Javítás (közös rendszer, minden pálya, CSS-only):
  APEX-ITER-HUDC5 — ≤820px széles vagy ≤480px magas viewporton
  torony 128→118px, sebességpanel 148→132px, minimap 84→74px,
  rádió 128→116px, lower-third max 279→240px, posbox 140→128px,
  bcstrip 172→150px. Desktop érintetlen. Kill: ?nohudc4=1.
  Patch: hidden_files/iter-hudc5-apply.py.
- Teszt: screenshot-kapu mobil módban Hungaroring (zöld) / Miami
  (városi) / Singapore (éjszakai) előtte/utána:
  iter-mobshadow-{before,after}-*.png, iter-hudc5-compare-*.png.
  Konzolhiba/pageerror/failedReq 0/0/0. HUD-fedettség
  25,3%→21,9% (Hungaroring/Miami), Singapore 37,6%→34,1%
  (átmeneti elemekkel). Azonos census/kamera mellett draw és
  renderelt tri változatlan mindhárom pályán.
- Geometria (külön jelentve, HUD-kör, forrásgeometria
  változatlan): forrás-asset — játékosautó 935 036 tri (cél
  ≥2M/autó, ~2,1× hiány); jelenet-census (low+mobil, after)
  Hungaroring 2 547 251 / Miami 1 752 102 / Singapore 1 569 331
  tri (cél milliárdos forrás-assetkönyvtár — nagyságrendekkel
  alatta). Renderelt tri/frame + draw (low+mobil, 640×360,
  pixelRatio 1, after): 1 104 467/242, 1 321 413/298,
  830 891/274. Árnyék-pass census 147 528 tri / 24 caster
  (harnessban LOD-kapu előtti állapot; éles loopban a kapu
  0,25 s-on belül csak a legközelebbi AI-t engedi castolni).
- Őszinte pontozás (10-es): növényzet 7, fény/árnyék 7,5,
  anyagok 7,2, mezőny/kamera 6,5, HUD 7,5→7,8,
  geometria-sűrűség 4. Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10) és a
  mobil render-terhelés (Miami 298 draw / 1,32M tri low+mobilon;
  bldgTrim ~152k látható tri, Hungaroring trees 477k látható
  tri) — távolsági instance-vágás a következő jelölt.
- Godot ág nem változott, újraexport nem kellett.

## 2026-12-21 — APEX kézikönyv kör (vezethetőség/AI/checkpoint/Marina/build)

- Input profilok digital/touch/pad (default legacy), `?inputprof=B` fékelsőbbség; telemetria A/B opt-in 60 Hz ring `?teleAB=1`; checkpoint 12-kapus validátor sorrend+irány, best-guard, negatív tesztek 5/5; AI `_tele` + seedelt hiba.
- Marina Bay preset-tulajdonos: hemiI 0,50, bloomT 1,12, contrast 1,02; Jeddah klón régi értékekkel; pályakártya aláírás+bizonyíték; build ID + deploy-napló; UE5 5.8 másolat egyesítve, DefaultScalability.ini.
- QA Singapore night low/mobil 640×360 A/B chase+cockpit: konzolhiba 0, failed 0, heap 61 MB; B chase 234 draw/635 477 tri, cockpit 215/615 769. Frametime SwiftShader/manual render miatt nem valós GPU bizonyíték (p99 kiugrások). Nem cinematic kész.
- Screenshot: screenshots/handbook-singapore-{chase,cockpit}.jpg; jelentés workspace/apex-assets/handbook/REPORT.md.


## Iteráció 2026-12-21 01:xx CET — mega-chunk szétvágás (kapu 6. pont / mobil terhelés)
- Diagnózis (iter-trimdens-diag, 640×360 low+mobil): a trees/
  bldgTrim/tireStacks chunk-sugarak 400–944 m voltak (sparse-merge
  2,5×CELL távolságig + bldgTrim instSmall 780-as cella), ezért a
  frustum- és távolság-culling gyakorlatilag sosem vágott:
  Hungaroring trees 477 334 látható tri (19 mesh), Miami bldgTrim
  152 028 tri, Singapore bldgTrim 79 668 tri.
- Javítás (közös rendszer, minden pálya, low/mobil):
  APEX-ITER-CHUNKCUT — chunkedInst-ban trees/tireStacks cella
  ≤300 m, bldgTrim ≤260 m, sparse-küszöb ≤48, sparse-merge csak
  1,1×CELL-en belül. Közeli részlet 100% marad (nincs ritkítás),
  desktop nem-low érintetlen. Kill: ?nochunkcut=1.
  Patch: hidden_files/iter-chunkcut-apply.py, node --check OK.
  Hangolási körök mérve: 190/230 cella −189k tri Hungaroringon,
  de Miami draw 322; 300/340 cella Miami draw 312 (nem monoton);
  sparse 64 Hungaroring tri +43k. Végleges: 260/300/48.
- Teszt: screenshot-kapu 640×360 low+mobil Hungaroring (zöld) /
  Miami (városi) / Singapore (éjszakai) előtte/utána:
  iter-chunkcut-{before,after,compare}-*.png. Konzolhiba/
  pageerror/failedReq 0/0/0. Vizuálisan azonos (changedPx
  0,20/2,20/2,01% HUD-időzítés). Kill-switch A/B Hungaroring:
  242 draw / 1 104 467 tri = pontos baseline.
  Renderelt tri/frame: Hungaroring 1 104 467→914 441 (−17,2%),
  Miami 1 321 413→1 235 917 (−6,5%), Singapore
  830 891→798 107 (−3,9%). Draw: 242→262, 298→306 (300-as
  mobilkapu fölé +6, őszintén), 274→286 — a tri-vágásért cserébe.
  Látható tri: trees 477 334→287 308, Miami bldgTrim
  152 028→133 392, Singapore bldgTrim 79 668→71 448.
- Geometria (külön jelentve, chunk-kör, forrásgeometria
  változatlan): forrás-asset — játékosautó 935 036 tri (cél
  ≥2M/autó, ~2,1× hiány); jelenet-census (low+mobil, after)
  Hungaroring 2 548 009 / Miami 1 752 102 / Singapore 1 569 331
  tri (cél milliárdos forrás-assetkönyvtár — nagyságrendekkel
  alatta). Renderelt tri/frame + draw (low+mobil, 640×360,
  pixelRatio 1, after): 914 441/262, 1 235 917/306, 798 107/286.
- Őszinte pontozás (10-es): növényzet 7, fény/árnyék 7,5,
  anyagok 7,2, mezőny/kamera 6,5, HUD 7,8, geometria-sűrűség 4.
  Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10) és Miami
  draw 306 (crowdPersons ~439k chunk-tri / 4×~100k chunk,
  palmFronds/palmCoconuts mega-chunk a következő jelölt;
  crowd távoli chunk ritkítása vagy szétvágása).
- Godot ág nem változott, újraexport nem kellett.

## Iteráció 2026-12-21 01:55 CET — palm/shrub mega-chunk vágás (kapu 6. pont / mobil terhelés)
- Diagnózis (640×360 low+mobil): Miami palmFronds egyetlen
  InstancedMesh 1617 példány/87 318 tri R538, palmCoconuts
  441/61 740 tri R538, palmTrunks R537, palmSkirts R538 —
  frustum- és távolság-culling sosem vágott (nearest −80 m).
  Singapore planterShrubs 762/60 960 tri R465 egyetlen chunk,
  palmRows-fronds 928/50 112 tri R501. Crowd Miami 439 266 tri
  (7 chunk, R37–61, kompakt lelátó) — következő kör.
- Javítás (közös rendszer, mobil/low): APEX-ITER-PALMCUT —
  palmRows() és miamiPalmRowsV2() közvetlen InstancedMesh-ei
  chunkedInst-on mennek (380 m cella, sparse ≤48, 1,1×CELL
  merge), density-scatter 55%-os count-vágás visszaállítva
  (nincs ritkítás), hajlított frond-geometria védve a
  chunkedInst plane-LOD cseréjétől (parameters törölve; első
  mérésben ez 54→2 tri/frond laposítást okozott, javítva).
  planterShrubs is 380 m cellát kap. Desktop nem-low érintetlen.
  Kill: ?nopalmcut=1. Patch: hidden_files/iter-palmcut-apply.py,
  node --check OK.
- Teszt: screenshot-kapu Hungaroring (zöld, kontroll) / Miami
  (városi) / Singapore (éjszakai) előtte/utána:
  iter-mobshadow-{crowdcull-before,palmcut-after2}-*.png,
  iter-palmcut-compare-*.png. Konzolhiba/pageerror/failedReq
  0/0/0. Vizuálisan azonos (changedPx 0,40% Miami, 1,76%
  Singapore, HUD-időzítés). Census megőrizve: Miami src
  2 788 922→2 788 924, Singapore 2 606 480→2 606 528 tri.
  Chunk-sugár max: Miami fronds 538→482 (összes palm-rendszer),
  coconuts 538→276, trunks 537→315; Singapore planterShrubs
  465→229 (1→7 chunk), fronds 501→346. Renderelt tri/frame:
  Miami 1 597 851→1 581 473 (−1,0%), Singapore
  1 067 819→1 024 507 (−4,1%); draw őszintén nőtt:
  283→292, 274→280 (chunkolás ára; valós loopban a távoli
  palm-chunkok maxDist 280 m-en kívül cullolnak, a harness
  RAF-off miatt ezt nem mutatja). Hungaroring kontroll
  változatlan: 262 draw / 914 441 tri / src 2 548 009.
  Kill-switch Miami: 306 draw / src 1 752 102 = chunkcut
  baseline (AI-pool eltér az after2-től).
- Geometria (külön jelentve, chunk-kör, forrásgeometria
  változatlan): forrás-asset — játékosautó 935 036 tri (cél
  ≥2M/autó, ~2,1× hiány); jelenet-census (low+mobil, after)
  Hungaroring 2 548 009 / Miami 2 788 924 / Singapore
  2 606 528 tri (cél milliárdos forrás-assetkönyvtár —
  nagyságrendekkel alatta). Renderelt tri/frame + draw
  (low+mobil, 640×360, pixelRatio 1, after): 914 441/262,
  1 581 473/292, 1 024 507/280. AI-pool futásonként eltér,
  headline csak azonos poolnál összevethető.
- Őszinte pontozás (10-es): növényzet 7, fény/árnyék 7,5,
  anyagok 7,2, mezőny/kamera 6,5, HUD 7,8,
  geometria-sűrűség 4. Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10);
  Miami crowdPersons 439k tri / 162 tri/fő, távoli lelátó
  LOD-sík a harnessban nem érvényesül; palmRowTrunks/
  palmRowFronds R~490 chunkok még vágatlanok.
- Deploy: Vercel dpl_8Tu1hCHjiL67Thk9HyCu4z6NQskZ, build
  71322cb5482c, apex-alpha.vercel.app index/game.js.gz/
  manifest HTTP 200. Godot ág nem változott, újraexport
  nem kellett.

## Iteráció 2026-12-21 02:xx CET — palmRow/palm2 mega-chunk + frond-laposítás javítás (kapu 1./6. pont)
- Diagnózis: palmRowTrunks/palmRowFronds/palmTrunks2/palmFronds2/
  palmNuts kimaradtak a PALMCUT-ból: 430 m cella, R~490 chunk,
  a hajlított frond-geometria (54 tri) mobil/low-on plane-LOD-dal
  2 tri-s lapos síkra cserélődött, plusz 55%-os scatter count-vágás.
- Javítás (közös rendszer, mobil/low): APEX-ITER-ROWCUT —
  chunkedInst-ban _rowCut ág: 340 m cella, sparse ≤48, 1,1×CELL
  merge, frond plane-LOD kihagyva, count 100% (nincs ritkítás).
  Desktop nem-low érintetlen. Kill: ?norowcut=1.
  Patch: hidden_files/iter-rowcut-apply.py, node --check OK
  (első körben kommentzáró-hiba javítva).
- Teszt: screenshot-kapu 640×360 low+mobil Hungaroring (zöld,
  kontroll: 262 draw / 914 441 tri, változatlan) / Miami
  (városi) / Singapore (éjszakai) előtte/utána:
  iter-mobshadow-rowcut-{before,after}-*.png,
  iter-rowcut-compare-*.png. Konzolhiba/pageerror/failedReq
  0/0/0. ChangedPx: Hungaroring 0,66%, Miami 3,8%, Singapore
  4,83% (teltebb pálmalomb + HUD/AI-pool szórás). Kill-switch
  ?norowcut=1 lefutott, konzolhiba 0.
  Renderelt tri/frame (low+mobil, 640×360, pixelRatio 1):
  Hungaroring 914 441/262 draw, Miami 1 473 879→1 779 469/
  302→299 draw, Singapore 1 023 756→1 186 541/275→285 draw.
  Őszintén: a tri-növekedés a frond-részlet visszaállítása
  (2→54 tri/frond, count 55→100%), AI-pool futásonként eltér,
  headline csak azonos poolnál összevethető; valós loopban a
  340 m chunkok maxDist-cullingja vág, a harness RAF-off miatt
  ezt nem mutatja.
- Geometria (külön jelentve): forrás-asset — játékosautó
  935 036 tri (cél ≥2M/autó, ~2,1× hiány); jelenet-census
  (low+mobil, after) Hungaroring 2 548 009 / Miami 3 001 800 /
  Singapore 2 783 602 tri (cél milliárdos forrás-assetkönyvtár —
  nagyságrendekkel alatta). Renderelt tri/frame + draw fent.
- Őszinte pontozás (10-es): növényzet 7→7,2, fény/árnyék 7,5,
  anyagok 7,2, mezőny/kamera 6,5, HUD 7,8,
  geometria-sűrűség 4. Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10);
  Miami crowdPersons ~439k tri / 162 tri/fő távoli lelátó-LOD,
  mezőny/kamera 6,5.
- Godot ág nem változott, újraexport nem kellett.

## Iteráció 2026-12-21 02:25 CET — crowd ember-LOD geometria (kapu 6. pont / mobil terhelés)
- Diagnózis: mobil/low ember 162 tri/fő, ebből a fejgömb (8×6)
  ~80 tri (49%), karok 12 tri/kar; Miami crowdPersons 2707 fő
  ~439k tri, Hungaroring 5739 fő, Singapore 2549 fő censusban.
  A rajt-nézőpontból a lelátó nem látszik, a terhelés a lelátó
  mellett elhaladva jelentkezik (tier-LOD mellett is).
- Javítás (közös rendszer, mobil/low): APEX-ITER-CROWDGEO —
  fej SphereGeometry 8×6→6×4 (80→36 tri), kar CylinderGeometry
  6→5 szegmens (12→10 tri/kar); fő 162→114 tri (−29,6%),
  létszám/sziluet/sapka-haj shader változatlan, desktop nem-low
  érintetlen. Kill: ?nocrowdgeo=1 (régi low geometria).
  Patch: hidden_files/iter-crowdgeo-apply.py, node --check OK.
- Teszt: screenshot-kapu 640×360 low+mobil Hungaroring (zöld) /
  Miami (városi) / Singapore (éjszakai) előtte/utána:
  iter-mobshadow-crowdgeo-{before,after}-*.png,
  iter-crowdgeo-compare-*.png. Konzolhiba/pageerror/failedReq
  0/0/0, kill-switch Miami lefutott, hiba 0. ChangedPx:
  Hungaroring 1,96%, Miami 0,08%, Singapore 2,50%
  (HUD-időzítés/AI-pool szórás, crowd a nézőpontból nem látszik).
  Census: Hungaroring src 2 548 009→2 272 537 (−275 472 =
  pontosan 5739 fő × 48 tri), Singapore 2 793 615→2 661 250
  (−132 365; crowd-megtakarítás 2549×48=122 352, maradék
  AI-pool szórás), Miami AI-pool miatt nem összevethető
  (crowd-megtakarítás elméletben 2707×48=129 936 tri).
  Renderelt tri/frame: Hungaroring 914 441→883 625 (−3,4%),
  Singapore 1 185 790→1 155 725 (−2,5%), Miami 1 671 875→
  1 688 941 (AI-pool szórás, őszintén nem a patch hatása);
  draw 262/309→299/280→285 (AI-pool szórással).
- Geometria (külön jelentve): forrás-asset — játékosautó
  935 036 tri (cél ≥2M/autó, ~2,1× hiány), desktop crowd
  változatlan; jelenet-census (low+mobil, after) Hungaroring
  2 272 537 / Miami 2 871 864 / Singapore 2 661 250 tri (cél
  milliárdos forrás-assetkönyvtár — nagyságrendekkel alatta;
  a census-csökkenés mobil LOD, nem forrásvesztés).
  Renderelt tri/frame + draw fent (low+mobil, 640×360,
  pixelRatio 1).
- Őszinte pontozás (10-es): növényzet 7,2, fény/árnyék 7,5,
  anyagok 7,2, mezőny/kamera 6,5, HUD 7,8,
  geometria-sűrűség 4. Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10) és
  mezőny/kamera (6,5); Miami draw a 300-as mobilkapu körül
  ingadozik AI-pooltól függően.
- Deploy: Vercel dpl_F9oRfYxK8eNQVaRiM3qQrRmpxiTk, build
  1aa7ae01c8fe, apex-alpha.vercel.app index/game.js.gz/
  manifest HTTP 200, éles build-id egyezik. Godot ág nem
  változott, újraexport nem kellett.

## Iteráció 2026-12-21 03:02 CET — GLB AI kontaktárnyék instanced (kapu 2./4. pont)
- Diagnózis: a GLB AI-autók nem kaptak kontaktárnyékot (csak a
  játékos GLB és a builtin autók); mobil/low-on a valódi
  shadow-caster kapu 1–3 autóra vág, így a mezőny többi része
  lebegett. Mérés rajtrács-nézőpontból (12 step): Miami és
  Singapore AI 0/11 kontakt, Hungaroring builtin 11/11.
- Javítás (közös rendszer, minden pálya): APEX-ITER-AICONTACT —
  egy InstancedMesh mind a 11 AI-ra (+1 draw összesen, nem +11),
  napirány-eltolás/nyújtás a placeContact matekjával, opacity a
  contactMats közös vezérlésével, rejtett AI-nál nulla skála,
  buildRace + swapAIVisuals újraépíti. Kill: ?noaicontact=1.
  Patch: hidden_files/iter-aicontact-apply.py, node --check OK.
- Teszt: screenshot-kapu rajtrácsról 640×360 low+mobil
  Hungaroring (zöld) / Miami (városi) / Singapore (éjszakai)
  előtte/utána: iter-grid-aicontact-{before,after}-*.png,
  iter-aicontact-compare-*.png. Konzolhiba/pageerror/failedReq
  0/0/0, kill-switch Miami lefutott, hiba 0. Hungaroring azonos
  poolnál draw 325→326 (+1 instanced), renderelt tri
  981 453→981 475 (+22 = 11 instance × 2 tri), changedPx 0,87%.
  Miami/Singapore AI-pool futásonként eltér (src/draw headline
  nem összevethető; Singapore after draw 802 a high-LOD pool
  betöltődése miatt, nem a patch), changedPx 5,68%/10,16%
  pool-szórás + kontaktárnyék.
- Geometria (külön jelentve): forrás-asset — játékosautó
  935 036 tri (cél ≥2M/autó, ~2,1× hiány); jelenet-census
  (low+mobil, after, rajtrács) Hungaroring 2 272 559 / Miami
  2 871 886 / Singapore 2 490 288 tri (cél milliárdos
  forrás-assetkönyvtár — nagyságrendekkel alatta).
  Renderelt tri/frame + draw (after): 981 475/326,
  2 236 663/336, 3 277 689/802 (pool-szórás, l. fent).
- Őszinte pontozás (10-es): növényzet 7,2, fény/árnyék
  7,5→7,6, anyagok 7,2, mezőny/kamera 6,5→6,7, HUD 7,8,
  geometria-sűrűség 4. Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10);
  rajtrácson a draw minden pályán 300 felett (325–398 before),
  Miami/Singapore AI-pool betöltődése nem determinisztikus.
- Godot ág nem változott, újraexport nem kellett.
- Deploy: Vercel dpl_6zCp99gjHWqmz6zULRvs9V58avJz, build
  11ffb5ae0dfc, apex-alpha.vercel.app index/game.js.gz/
  game8.js.gz/manifest HTTP 200, éles build-id egyezik.
  GitHub push kétszer service-restart miatt megszakadt, remote
  head változatlan (dde1cb2) — következő kör újrapróbálja.

## Iteráció 2026-12-21 05:52 CET — névtelen kerék/tábla mesh atlasz (kapu 6. pont / draw)
- Diagnózis: a Hungaroring rajtrács 118 névtelen meshéből 110 volt
  11 builtin AI × 10: féktárcsa 4/autó (Cylinder 176 tri, discMat),
  rajtszám-tábla 4/autó (Plane 2 tri, plateMat), hátsó féknyereg
  2/autó (Box 12 tri, accentMat). Egyik sem olvadt atlaszba:
  (a) a globális discTex nem volt a heap keep-listán és a clearRace()
  nem hívta a _heapKeepGlobals-t, így egy dispose image=null-ra
  ürítette, utána drawTile(discMat) minden buildnél bukott (disc +
  hátsó nyereg merge sosem futott, a tárcsatextúra is halott volt);
  (b) plateMat emissiveIntensity .08 miatt az eligible()
  emissive-kizárása fogta a táblákat (tile 3 már az atlaszban volt);
  (c) a hátsó nyereg gyűjtése a bukó _dlDisc mögé volt kötve.
- Javítás (közös rendszer, mobil/low): APEX-ITER-WHEELCUT —
  discTex/treadTex/paintPeelTex heap-keep + clearRace keep-globals,
  plateMat emissive-kivétel 1.08 vertex-color bake-kel, nyereg-
  gyűjtés leválasztva _dlDisc-ről. Desktop nem-low: csak a keep-lista
  bővül (osztott textúra nem semmisül meg), merge továbbra is
  mobil/low. Kill: ?nowheelcut=1.
  Patch: hidden_files/iter-wheelcut-apply.py, node --check OK.
- Teszt: screenshot-kapu rajtrácsról 640×360 low+mobil
  Hungaroring (zöld) / Miami (városi) / Singapore (éjszakai)
  előtte/utána: iter-grid-wheelcut-{before,after}-*.png,
  iter-wheelcut-compare-*.png. Konzolhiba/pageerror/failedReq
  0/0/0. Hungaroring azonos poolnál draw 326→239 (−87 = frustumban
  lévő 35 tárcsa + 35 tábla + 17 nyereg), visMeshes 284→197,
  névtelen 118→31, renderelt tri 981 475→982 369 (+0,09%, a tárcsa
  most a castShadow kerék-atlaszban van, shadowTri +4 224).
  Miami 399/2 149 153 és Singapore 376/1 935 801 változatlan
  (GLB AI-pool, builtin mezőny ott nincs; a javítás builtin
  mezőnyre/playerre hat). ChangedPx 4,64%/4,25%/4,56% — HUD-popup
  zaj (Miami/Singapore render-számai bitre azonosak), mezőny
  vizuálisan azonos. Kill-switch Hungaroring lefutott: draw 326,
  pontosan a before számok, hiba 0.
- Geometria (külön jelentve): forrás-asset — játékosautó
  935 036 tri (cél ≥2M/autó, ~2,1× hiány); jelenet-census
  (low+mobil, after, rajtrács) Hungaroring 2 280 303 / Miami
  2 194 403 / Singapore 2 671 285 tri (cél milliárdos
  forrás-assetkönyvtár — nagyságrendekkel alatta; census +7 744
  Hungaroringon a rejtett disc-glow duplikátumok miatt, csak forró
  tárcsánál látszanak, axelenként 1-1 mergelt meshként).
  Renderelt tri/frame + draw (after): 982 369/239,
  2 149 153/399, 1 935 801/376 (Miami/Singapore GLB-pool draw
  továbbra is 300 felett).
- Őszinte pontozás (10-es): növényzet 7,2, fény/árnyék 7,6,
  anyagok 7,2, mezőny/kamera 6,7, HUD 7,8,
  geometria-sűrűség 4. Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10);
  Miami/Singapore GLB-pool rajtrács draw 376–399 (merged_0/Object_
  GLB mesh-ek), AI-pool betöltődése nem determinisztikus.
- Godot ág nem változott, újraexport nem kellett.
- Deploy: Vercel dpl_GwwrStpuTeXzq2DW2kLMKc6CDG5E, build
  e6ee372447a2, apex-alpha.vercel.app index/game.js.gz/
  game8.js.gz/manifest HTTP 200, éles build-id egyezik.

## Iteráció 2026-12-21 06:49 CET — shadow-caster kapu init + GLB whitelist (kapu 2./4. pont)
- Diagnózis: a shadow-caster rank-kapu (NEXT8/NEXT10) csak az
  updateCarLOD első kiértékelésekor (0,25 s) lépett életbe, addig
  mind a 11 AI castolt a rajtrácson: Hungaroring 24 caster /
  151 752 árnyék-tri, Miami 13 / 184 510, Singapore 13 / 423 107.
  Az updateCarLOD GLB-whitelistje csak builtin neveket engedett
  (carAtlasMerged/cabinMerged6), így a legközelebbi GLB AI is
  elvesztette a valódi árnyékát; high-LOD váltáskor az új csoport
  casterei kapu nélkül kapcsolódtak be; a blendJunk karosszéria
  (transparent, opacity>=.98) fx-szűrője a Miami legközelebbi AI
  casterét is megölte.
- Javítás (közös rendszer, mobil/low): APEX-ITER-SHADOWGATE —
  buildRace + swapAIVisuals után azonnali kapu (legközelebbi AI
  <=38 m castol, többi nem, kontaktárnyék mindenkinek marad),
  eredeti bind-trim caster-halmaz userData.apexCaster taggel
  (kerék/lámpa caster nem kapcsol vissza), updateCarLOD és
  setAIHigh ugyanezt a taget használja, blendJunk castolhat.
  Desktop nem-low érintetlen. Kill: ?noshadowgateinit=1.
  Patch: hidden_files/iter-shadowgate-apply.py, node --check OK.
- Teszt: screenshot-kapu rajtrácsról 640x360 low+mobil
  Hungaroring (zöld) / Miami (városi) / Singapore (éjszakai)
  előtte/utána: iter-grid-{glbcut-before,shadowgate-after}-*.png,
  iter-shadowgate-compare-*.png. Konzolhiba/pageerror/failedReq
  0/0/0. Caster 24→4 / 13→3 / 13→3, árnyék-tri 151 752→30 252
  (−80%) / 184 510→33 230 (−82%) / 423 107→113 253 (−73%);
  a megmaradó caster a játékos + legközelebbi AI. Renderelt
  draw/tri headline változatlan (239/982 369, 399/2 149 153,
  376/1 935 801), mert a grid kézi renderje nem frissíti az
  árnyéktérképet — a nyereség az árnyék-pass censusában van,
  éles animate-loopban shadow-frissítéskor jelentkezik.
  ChangedPx 2,17%/2,11%/0,01% (HUD-popup zaj, Singapore
  gyakorlatilag azonos). Kill-switch mindhárom pályán bitre a
  before számokat adta, hiba 0.
- Geometria (külön jelentve): forrás-asset — játékosautó
  935 036 tri (cél >=2M/autó, ~2,1x hiány); jelenet-census
  (low+mobil, after, rajtrács) Hungaroring 2 280 303 / Miami
  2 194 403 / Singapore 2 671 285 tri (cél milliárdos
  forrás-assetkönyvtár — nagyságrendekkel alatta).
  Renderelt tri/frame + draw (after): 982 369/239,
  2 149 153/399, 1 935 801/376 (Miami/Singapore GLB-pool draw
  továbbra is 300 felett).
- Őszinte pontozás (10-es): növényzet 7,2, fény/árnyék
  7,6→7,7, anyagok 7,2, mezőny/kamera 6,7, HUD 7,8,
  geometria-sűrűség 4. Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10);
  Singapore legközelebbi AI caster-body 95 151 tri (LOD-modell
  túl sűrű), Miami/Singapore rajtrács draw 376–399.
- Godot ág nem változott, újraexport nem kellett.
- Deploy: Vercel dpl_EhcuMCpmgjNY4XFX2bAdSaParw6b, build
  65570416930e, apex-alpha.vercel.app index/game.js.gz/
  game8.js.gz/manifest HTTP 200, éles build-id egyezik.

## Iteráció 2026-12-21 09:47 CET — TINTFIX: narancs AI-autó anyaghiba (kapu 3./4. pont)
- Diagnózis: a Singapore/Miami rajtrácson lapos narancs AI-autó a
  McLaren 720S GT3 volt. GLB-jében 0 textúra/kép és nincs
  baseColorFactor (minden anyag fehér-default), a színt az
  anyagnevek kódolják (720s18_black1, PRIMARY=festék, grill,
  dials, PHYS_CAR_VOID). A bindGLB tint (0xff8000) MINDEN map
  nélküli közel-fehér anyagot narancsra festett — fekete trimet,
  kerekeket, rácsot, belsőt is (merged body+kerék vertex-color
  átlaga egységesen 1/0,216/0). Nem flood/emissive-kimosás.
- Javítás (közös rendszer, minden pálya/minőség):
  APEX-ITER-TINTFIX — ha a modellnek van paint-jellegű fehér
  anyaga (paint/primary/body/livery/carpaint/exterior/shell), a
  névben kódolt nem-festék anyagok a nevüknek megfelelő színt
  kapják (black/carbon/gumi/rács/void 0x101114, belső/dials
  0x1b1b1e, chrome/mirror fém szürke, fék szürke; üveg/lámpa
  fehér marad). Egymanyagos tint-modelleknél (Williams DISCS,
  Huracan STO CSR2_Badge, NASCAR) legacy egész-autós tint marad.
  Kill: ?notintfix=1. Patch: hidden_files/iter-tintfix-apply.py,
  node --check OK.
- Teszt: screenshot-kapu rajtrácsról 640×360 low+mobil
  Hungaroring/Miami/Singapore előtte/utána/kill:
  iter-grid-tintfix-{before,after,kill}-*.png,
  iter-tintfix-compare-*.png. Konzolhiba/pageerror/failedReq
  0/0/0. AI-pool nem determinisztikus: Miami azonos poolnál
  render-tri/census változatlan (2 236 663 / 2 871 886), draw
  336→342 (+6, McLarenenként +2 bucket — a helyes színek ára);
  kill bitre a before számokat adta. Anyag-bizonyíték after:
  PRIMARY 94 887 tri továbbra is narancs (csak a festék),
  fekete bucket 83 861 tri átlaga 0,021, kerekek 0,005–0,007.
  ChangedPx 4,26%/2,71%/9,51% (Singapore-ban pool-szórás is).
  Mellékdiagnózis: 21 névtelen mesh/32 028 tri = 7 talajréteg +
  14 chunk-culling darab, merge nem éri meg; HUD kis viewporton
  a képernyő 30,3–33,9%-át fedi.
- Geometria (külön jelentve): forrás-asset — játékosautó
  935 036 tri (cél ≥2M/autó, ~2,1× hiány); jelenet-census
  (low+mobil, after) Hungaroring 2 631 896 / Miami 2 871 886 /
  Singapore 2 661 272 tri (cél milliárdos forrás-assetkönyvtár —
  nagyságrendekkel alatta). McLaren LOD önmagában 210 332
  tri/AI a többi AI 24–53k-jával szemben.
  Renderelt tri/frame + draw (after): 1 706 515/363,
  2 236 663/342, 1 790 743/451 (pool-szórás, nem patch-hatás).
- Őszinte pontozás (10-es): növényzet 7,2, fény/árnyék 7,7,
  anyagok 7,2→7,4, mezőny/kamera 6,7→6,8, HUD 7,8,
  geometria-sűrűség 4. Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10) —
  McLaren LOD decimálás, Miami/Singapore rajtrács draw 300
  felett; utána HUD-fedése kis viewporton (30–34%).
- Godot ág nem változott, újraexport nem kellett.
- Deploy: Vercel dpl_2mr2AJXaX7QSCPaLvUZ5UVVrpbSD, build
  c32c4b6febc1, apex-alpha.vercel.app index/style/game.js.gz/
  game8.js.gz/manifest+0+3 HTTP 200, éles build-id egyezik.

## Iteráció 2026-12-21 10:15 CET — DETAILGATE: AI detail-tier init (kapu 4./6. pont)
- Diagnózis: az AI detail-tier (rank>=1, tier1 >6 m, tier2 >12 m
  mobil/low) csak az updateCarLOD első kiértékelésekor (0,25 s)
  lépett életbe, swapAIVisuals után (pool-betöltés verseny
  közben) minden új GLB AI teljes részletességgel rajzolódott:
  rajtrács-censusban minden AI _lod.dist=Infinity, tier nélkül.
- Javítás (közös rendszer, csak mobil/low, élő versenyben):
  APEX-ITER-DETAILGATE — buildRace + swapAIVisuals után azonnal
  detail-tier ugyanazzal a _apexAiDetailTier-rel (hiszterézis/
  key-cache változatlan, impostor initkor nem kapcsol). Rank
  minden AI között (pool-betöltéskor subset-rank a legközelebbi
  GLB-t is tier2-re tette), távolság chase-kameráról ha az a
  játékos mögött van, különben játékos-távolság+4,5 m; menü/
  showcase alatt nem fut (régi pozíciók fordított rankot adnának).
  Desktop nem-low érintetlen. Kill: ?nodetailgateinit=1.
  Patch: hidden_files/iter-detailgate-apply.py, node --check OK.
- Teszt: screenshot-kapu rajtrácsról 640x360 low+mobil
  Hungaroring (zöld) / Miami (városi) / Singapore (éjszakai)
  előtte/utána/kill: iter-grid-detailgate-{before,after5,kill}-*.png.
  Konzolhiba/pageerror/failedReq 0/0/0. Azonos forrás-census
  mellett Miami draw 355→337 (-18), renderelt tri
  1 835 457→1 736 794 (-98 663); Singapore draw 382→348 (-34),
  tri 1 935 801→1 837 115 (-98 686); Hungaroring builtin
  mezőny, bitre változatlan 239/982 369. Kill-futás poolja
  eltért, headline nem összevethető. Megjegyzés: harnessban a
  kamera initkor nem chase, ezért a játékos mögötti két AI
  tier2-t kapott; az első valódi updateCarLOD-kiértékelés
  kamera-távolsággal ezt tier0/1-re korrigálja (hiszterézis
  <10 m-en enged).
- Geometria (külön jelentve): forrás-asset — játékosautó
  935 036 tri (cél >=2M/autó, ~2,1x hiány); jelenet-census
  (low+mobil, rajtrács) Hungaroring 2 280 303 / Miami
  2 453 688 / Singapore 2 671 285 tri (cél milliárdos
  forrás-assetkönyvtár — nagyságrendekkel alatta).
  Renderelt tri/frame + draw (after): 982 369/239,
  1 736 794/337, 1 837 115/348 (Miami/Singapore draw továbbra
  is 300 felett).
- Őszinte pontozás (10-es): növényzet 7,2, fény/árnyék 7,7,
  anyagok 7,4, mezőny/kamera 6,8, HUD 7,8,
  geometria-sűrűség 4. Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10) —
  McLaren LOD 210k tri/AI decimálás, Miami/Singapore rajtrács
  draw 300 felett; utána HUD-fedése kis viewporton.
- Godot ág nem változott, újraexport nem kellett.
- Deploy: Vercel dpl_D5gtSRdia5MVKYnxDtiRd83SULmE, build
  de5f4a181f53, apex-alpha.vercel.app index/style/game.js.gz/
  game8.js.gz/manifest HTTP 200, éles build-id egyezik.
  GitHub HenrikFaul/Apex push: 8ec82337602c.

## Iteráció 2026-12-21 10:27 CET — HUDC6: kis viewport HUD-fedése (kapu 5. pont)
- Diagnózis: 640×360 rajtrácson a HUD-panelek (vignette nélkül)
  a képernyő 29,6%-át (Hungaroring/Miami), bannerrel 33,9%-át
  (Singapore) fedték HUDC5 után is. Legnagyobb elemek: prox
  270×46, bc-battle 262×23, banner 256×38, bc-lower 240×38,
  tower 118×111, speedbox 132×87 — a mezőny/kamera látványát
  takarták telefonos fekvő nézetben.
- Javítás (közös rendszer, csak <=820px széles vagy <=480px
  magas viewport, desktop érintetlen): APEX-ITER-HUDC6 —
  átmeneti elemek kompaktálva (prox 200×30, bc-battle 200×19
  ellipsis-szel, banner 218×30, bc-lower 190×30), tower
  108×99, speedbox 118×84, posbox 118, radio 104×38, minimap
  68×56, bcstrip 136. Információ nem tűnik el; rádiócím és
  NITRO-flag vágása külön javítva. Kill: ?nohudc6=1.
  Patch: hidden_files/iter-hudc6-apply.py.
- Teszt: screenshot-kapu rajtrácsról 640×360 low+mobil
  Hungaroring (zöld) / Miami (városi) / Singapore (éjszakai)
  előtte/utána/kill: iter-grid-hudc6-{before,after2,kill}-*.png,
  iter-hudc6-compare-*.png. Konzolhiba/pageerror/failedReq
  0/0/0 minden futásban. HUD-fedése 29,6%→21,9% / 29,6%→21,9% /
  33,9%→24,7%. Kill-futás pontosan a before-fedést adta vissza
  (29,6/29,6/33,9%), render-számok after/kill azonosak.
  ChangedPx 14,33%/18,10%/16,61% (HUD-átrendeződés; Miami
  AI-poolja before/after eltért, after/kill azonos pool).
- Geometria (külön jelentve): forrás-asset — játékosautó
  935 036 tri (cél ≥2M/autó, ~2,1× hiány); jelenet-census
  (low+mobil, rajtrács) Hungaroring 2 280 303 / Miami
  2 871 886 / Singapore 2 661 272 tri (cél milliárdos
  forrás-assetkönyvtár — nagyságrendekkel alatta).
  Renderelt tri/frame + draw (after): 982 369/239,
  2 138 000/324, 1 690 413/401 (Miami/Singapore draw továbbra
  is 300 felett, pool-szórás).
- Őszinte pontozás (10-es): növényzet 7,2, fény/árnyék 7,7,
  anyagok 7,4, mezőny/kamera 6,8, HUD 7,8→8,0,
  geometria-sűrűség 4. Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10) —
  McLaren LOD 210k tri/AI decimálás, Miami/Singapore rajtrács
  draw 300 felett.
- Godot ág nem változott, újraexport nem kellett.
- Deploy: Vercel dpl_Eyk8U9q3vFUw1NcSgL1wKMiNCBev, build
  54791d3a7e3e, apex-alpha.vercel.app index/style/game.js.gz/
  game8.js.gz/manifest HTTP 200, éles build-id egyezik,
  style.css-ben HUDC6 jelen.
  GitHub HenrikFaul/Apex push: 263b3661bcc9.

## Iteráció 2026-12-21 11:15 CET — TINYSIGN + interior merged + HEAVYLOD (kapu 6. pont / draw)
- Diagnózis: Miami/Singapore rajtrács draw 367/348 (640×360 low+mobil),
  főpassz-census 250/252 draw; legnagyobb csoport merged_0_# 43/49.
  A Cockpit (4 084 tri/autó) és script_rt_dials_race (12 029 tri/autó)
  merged interior bucketek AI-n is rajzolódtak, mert anyagnevük nem
  INT_ prefixű, így az OBJDRAW rejtés nem fogta őket. Nehéz LOD-assetek
  (McLaren 210 204, Audi R8 686 748, Bugatti 146 627 tri; 78 LOD-ból
  3 db ≥120k) rank 1-ben 125 m-ig teljes részletességgel mentek.
  Apró signage rendszerek (shopAwnings/bladePoles/bladeEdges/
  neonStrips) chunkonként rajzolódtak pár száz tri-ért.
- Javítás (közös rendszer, mobil/low, desktop érintetlen):
  APEX-ITER-TINYSIGN — ≤8000 tri teljes rendszerű signage egy bucket;
  OBJDRAW interior-regex kiterjesztve Cockpit/dials/dashboard/
  interior nevekre; APEX-ITER-HEAVYLOD — rank 1 + lodTris ≥120 000
  esetén impostor 48 m-től (hiszterézis 40 m), rank 0 sosem érintett.
  Kill: ?notinysign=1 / ?noobjdraw=1 / ?noheavylod=1.
  Patch: hidden_files/iter-tinysign-apply.py, node --check OK.
- Teszt: screenshot-kapu rajtrácsról 640×360 low+mobil Hungaroring
  (zöld) / Miami (városi) / Singapore (éjszakai) előtte/utána/kill:
  iter-grid-{aicore-before,tinysign-after,tinysign-kill}-*.png,
  iter-tinysign-compare-*.png. Konzolhiba/pageerror/failedReq 0/0/0
  minden futásban. Azonos census mellett draw Miami 367→358 (−9),
  Singapore 348→342 (−6), Hungaroring 239 változatlan (builtin mezőny);
  renderelt tri Miami 1 951 853→1 915 097 (−36 756), Singapore
  1 837 115→1 788 776 (−48 339), Hungaroring 982 369 változatlan.
  Kill-futás Singapore azonos census mellett 358 draw / 1 838 921 tri
  (visszaadja a vágást); Miami kill poolja eltért (census
  2 453 688 vs 2 194 403), headline nem összevethető. ChangedPx
  3,95%/4,50%/6,86% — HUD-popup zaj (Hungaroring render-számai
  bitre azonosak), mezőny vizuálisan azonos.
- Geometria (külön jelentve): forrás-asset — játékosautó 935 036 tri
  (cél ≥2M/autó, ~2,1× hiány); jelenet-census (low+mobil, rajtrács,
  after) Hungaroring 2 280 303 / Miami 2 194 403 / Singapore
  2 671 285 tri (cél milliárdos forrás-assetkönyvtár — nagyságrendekkel
  alatta). Renderelt tri/frame + draw (after): 982 369/239,
  1 915 097/358, 1 788 776/342 (Miami/Singapore draw továbbra is
  300 felett, AI-pool szórás).
- Őszinte pontozás (10-es): növényzet 7,2, fény/árnyék 7,7,
  anyagok 7,4, mezőny/kamera 6,8, HUD 8,0, geometria-sűrűség 4.
  Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10) — forrás-autó
  935k vs ≥2M cél, Miami/Singapore rajtrács draw 300 felett,
  AI-pool betöltődése nem determinisztikus.
- Godot ág nem változott, újraexport nem kellett.
- Deploy: Vercel dpl_3iD2Z39jZ3T3R3ckqqzr8q4QxxCb, build
  4f1fc001c55e, apex-alpha.vercel.app index/style/game.js.gz/
  game8.js.gz/manifest HTTP 200, éles build-id egyezik,
  TINYSIGN/HEAVYLOD az éles game chunkokban jelen.
  GitHub HenrikFaul/Apex push: 7803f9951297.

## 2026-12-21 APEX-P0DESK — desktop fekete téglalap + beragadó countdown + drift
- László desktop screenshot (Marina Bay, P10, countdown 3→1 perceken át,
  középen ~70% fekete téglalap, oldalsávokban pálya/HUD, PC-n nincs drift).
- Gyökérokok:
  1. Countdown idődilatáció: countdownT clampelt dt-ből fogyott
     (max 0,05 s/frame), min. 72 frame; lassú frame-nél perceken át tartott.
     Javítás: falióra-countdown (performance.now végidő), 6 s watchdog
     kényszer-GO, pause-korrekció, __apexCountdown időbélyeges log.
     Kill: ?nop0desk=1.
  2. Kamera-ütközés a chase kamerát min. 1,35 m-re húzhatta a fejhez
     (rajtrács AI-box / proxy-AABB t=0 hamis találat) → saját karosszéria
     fekete tömegként töltötte ki a kép közepét. Javítás: min. 3,4 m
     chase-táv, 1,2 m-nél közelebbi találat ignorálása, proxy-AABB
     matrixWorld beszorzása, __apexCamColl telemetria, composer RT=canvas
     kényszerített méretezés countdown-indításkor.
  3. floodHeads vegyes mesh+anyag lista: h.material anyag-elemnél
     undefined → kivétel desktop boot/start úton (applyWeather,
     startRace, countdown GO). Őrözött anyag-hozzáférés mindhárom helyen.
  4. WebGL context-restore nem indította újra a RAF-loopot: scheduleAnimate.
  5. Drift PC-n: látható DRIFT gomb desktopon (egérrel tartható,
     "Space / X" felirattal), X alias, slip-generálás kézifék+kormányzásnál
     (eddig vr kézifékkel csak elhalt, drift nem keletkezett), help frissítve.
- QA desktop viewport, valódi GLB (builtinExplicit=false, 11 AI):
  Singapore 1366×768 GT3 éjjel countdown/chase/cockpit screenshot,
  fekete téglalap nincs, DRIFT gomb látszik; chase 53 km/h, cockpit
  63 km/h; draw 448, renderelt tri 2 624 281/frame, heap 57,5 MB.
  Hungaroring 1920×1080 F1 golden countdown/chase, draw 321,
  tri 978 109/frame, heap 54,2 MB. Miami 1366×768 GT3 éjjel chase
  43–53 km/h, draw 582, tri 3 159 693/frame, heap 35,6 MB.
  Konzolhiba/pageerror/failed request 0/0/0 minden futásban.
  Screenshotok: screenshots/p0desk-*.jpg.
  Caveat: QA SwiftShader + quality=low desktop viewporton; auto minőség
  SwiftShader alatt frame-percek miatt nem screenshot-kapuzható itt.
  Countdown-log: arm→első frame a végidő után GO (wall), screenshot-
  capture blokkolás alatt is egy frame alatt átvált, nem 72 frame.
- Drift teszt (90 km/h, A+Space 1 s): kontroll maxVr 0,80 m/s,
  slip 1,4°; kézifékkel maxVr 4,77 m/s, slip 12,5°, Δheading
  0,30→0,67 rad. X alias input.hand=1, egérgomb mouseHand=1/pressed,
  elengedésre 0.
- Geometria külön: forrás-asset játékosautó 935 036 tri (cél ≥2M),
  renderelt tri/frame fent pályánként (cél mobil <1,5M — desktop low
  QA-ban Singapore/Miami felette, pool-szórás).
- Őszinte pontozás (10): növényzet 7,2, fény 7,7, anyag 7,4,
  mezőny/kamera 6,8, HUD 8,0, geometria 4. Nem cinematic kész.

## Iteráció 2026-12-21 12:05 CET — MERGEBUDGET + GROUPCUT + NEONCUT (kapu 6. pont / draw)
- Diagnózis: Miami/Singapore rajtrács draw 358/342 (640×360 low+mobil),
  cél <300. A TINYSIGN-ból kimaradt neonBlades/neonBladesV variánsonként
  külön chunkedInst-hívás (Miami 8+6 mesh / 164+88 tri), a shopBands
  anyag-tömbje [edge×4,face×2] 6 csoport/2 anyag; az envDraw2 merge
  bucket>=3, cap 16k, budget 70k tri korlátokkal hagyott külön draw-okat.
- Javítás (közös rendszer, mobil/low, desktop érintetlen):
  APEX-ITER-NEONCUT — neon signage család (neonBlades/V, neonShop*,
  neonBlade*, neonVending*) egy bucket <=8000 tri teljes rendszer esetén,
  kill ?noneoncut=1; APEX-ITER-GROUPCUT — ismétlődő anyagú anyag-tömb
  csoport-összevonás chunkedInst-ben (shopBands Miami 8 rendszer
  48→16 csoport, Singapore 16 rendszer 96→32), kill ?nogroupcut=1;
  APEX-ITER-MERGEBUDGET — envDraw2 merge bucket>=2, cap 26k/12k,
  budget 120k tri, kill ?nomergebudget=1.
  Patch: hidden_files/iter-{neoncut,groupcut,mergebudget}-apply.py.
- Őszinte mérés: NEONCUT+GROUPCUT önmagában headline-neutrális volt
  (a multi-material flatten a shopBands-t már egy draw-ra vitte, a neon
  variánsok chunkjai a rajtrács-frustumban eleve mind látszottak);
  a mért nyereség a MERGEBUDGET-é. Screenshot-kapu rajtrácsról
  640×360 low+mobil Hungaroring (zöld) / Miami (városi) / Singapore
  (éjszakai) előtte/utána/kill: iter-grid-{neoncut-before,
  mergebudget-after,mergebudget-kill}-*.png,
  iter-mergebudget-compare-*.png. Konzolhiba/pageerror/failedReq
  0/0/0 minden futásban. Draw 239→238 / 358→357 / 342→342,
  renderelt tri 982 369→982 779 (+410) / 1 915 097 változatlan /
  1 788 776→1 788 848 (+72); Singapore envMerged 7→6 mesh.
  Kill-futás mindhárom pályán pontosan a before-számokat adta vissza.
  ChangedPx Miami 0,00% (pixel-azonos), Hungaroring 2,24% /
  Singapore 7,73% — HUD-banner/időtorony időzítési zaj, a jelenet
  vizuálisan azonos (compare-képeken ellenőrizve).
- Geometria (külön jelentve): forrás-asset — játékosautó 935 036 tri
  (cél ≥2M/autó, ~2,1× hiány); jelenet-census (low+mobil, rajtrács)
  Hungaroring 2 280 303 / Miami 2 194 403 / Singapore 2 671 285 tri
  (cél milliárdos forrás-assetkönyvtár — nagyságrendekkel alatta).
  Renderelt tri/frame + draw (after): 982 779/238, 1 915 097/357,
  1 788 848/342 (Miami/Singapore draw továbbra is 300 felett).
- Őszinte pontozás (10-es): növényzet 7,2, fény/árnyék 7,7,
  anyagok 7,4, mezőny/kamera 6,8, HUD 8,0, geometria-sűrűség 4.
  Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10) — forrás-autó
  935k vs ≥2M cél; Miami/Singapore rajtrács draw 300 felett, a
  fennmaradó draw zöme AI-autó merged bucket + bldgTrim chunk,
  ezekhez LOD/decimálás kell, nem további merge-korlát-emelés.
- Godot ág nem változott, újraexport nem kellett.
- Deploy: Vercel dpl_CoYPyZhzWySRk2hwu7ga23UCkiq8, build
  6fb565ed46ab, apex-alpha.vercel.app index/style/game.js.gz/
  game8.js.gz/manifest HTTP 200, éles build-id egyezik,
  MERGEBUDGET az éles game6 chunkban jelen.
  GitHub HenrikFaul/Apex push: 22a1f41a11c7.

## Iteráció 2026-12-21 12:55 CET — INSTCOMBINE + DRIFT kompakt (kapu 6. pont / draw + HUD)
- Diagnózis: Miami/Singapore rajtrács draw 357/342 (640×360 low+mobil),
  cél <300. Draw-probe (onAfterRender + shadow-különbség): árnyékpassz
  csak +3 draw/+33k tri, a többlet főpassz. Azonos nevű/anyagú
  instanced rendszerek (bldgTrim:*) több chunkedInst-hívásból,
  hívásanként chunkolva épülnek; neonBladesV/shopBands variánsonként
  saját textúrát használ, atlasz nélkül nem vonható össze.
  A 124×56-os DRIFT gomb 640×360-on takarta a rádiót.
- Javítás (közös rendszer, mobil/low, desktop nem-low érintetlen):
  APEX-ITER-INSTCOMBINE — env-építés végén azonos név/anyag/
  geometria/flag instanced rendszerek példányainak egyben
  újrachunkolása (densityScatter/instanceColor kizárva), csak
  ≥25% draw-megtakarításnál; kill ?noinstcombine=1. V1 ugyanakkora
  cellával groups=0-t adott (őszintén mérve, a 331-es Miami draw
  pool-szórás volt), INSTCOMBINE2: ≤20k tri rendszer egy bucket,
  közepesekre nagyobb cella (360–620 m). DRIFT gomb ≤820px széles
  vagy ≤480px magas viewporton kompakt (96×42, felirat nélkül).
  Patch: hidden_files/iter-instcombine{,2}-apply.py.
- Teszt: screenshot-kapu rajtrácsról 640×360 low+mobil Hungaroring
  (zöld) / Miami (városi) / Singapore (éjszakai) előtte/utána/kill:
  iter-grid-instcombine-{before,after3,kill}-*.png,
  iter-instcombine-compare-*.png. Konzolhiba/pageerror/failedReq
  0/0/0 minden futásban. Draw 238→238 / 357→353 (−4) / 342→335 (−7),
  renderelt tri 982 779 változatlan / 1 915 097→1 915 193 (+96) /
  1 788 848→1 788 812 (−36). InstCombine stat: Miami 2 csoport
  13→8 mesh, Singapore 2 csoport 15→9 mesh. Kill-futás pontosan a
  before-számokat adta vissza (238/357/342). ChangedPx
  5,49%/4,95%/8,34% — HUD-banner időzítés + DRIFT-gomb mérete,
  jelenet vizuálisan azonos (compare-képeken ellenőrizve).
- Geometria (külön jelentve): forrás-asset — játékosautó 935 036 tri
  (cél ≥2M/autó, ~2,1× hiány); jelenet-census (low+mobil, rajtrács)
  Hungaroring 2 280 303 / Miami 2 194 403 / Singapore 2 671 285 tri
  (cél milliárdos forrás-assetkönyvtár — nagyságrendekkel alatta).
  Renderelt tri/frame + draw (after): 982 779/238, 1 915 193/353,
  1 788 812/335 (Miami/Singapore draw továbbra is 300 felett).
- Őszinte pontozás (10-es): növényzet 7,2, fény/árnyék 7,7,
  anyagok 7,4, mezőny/kamera 6,8, HUD 8,0, geometria-sűrűség 4.
  Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10) — forrás-autó
  935k vs ≥2M cél; Miami/Singapore draw 300 felett, a fennmaradó
  draw zöme AI-autó merged bucket + saját textúrás signage
  variánsok (atlasz kell hozzájuk).
- Godot ág nem változott, újraexport nem kellett.
- Deploy: Vercel dpl_CtLstQfimYjKRVSsdNRtAZMfF3y8, build
  1e08a5de0f6f, apex-alpha.vercel.app index/style/game.js.gz/
  game8.js.gz/manifest HTTP 200, éles build-id egyezik,
  INSTCOMBINE az éles game6 chunkban és style.css-ben jelen.
  GitHub HenrikFaul/Apex push: 637d858cdb30.

## Iteráció 2026-12-21 13:05 CET — SIGNATLAS (kapu 6. pont / draw)
- Diagnózis: Miami/Singapore rajtrács draw 353/335 (640×360 low+mobil),
  cél <300. A neon/shop signage variánsonként külön textúrát/anyagot
  használt (neonBlades 6 + neonBladesV 8 + shopBands 8 = 22 mesh
  Miami, ~900 tri összesen), ezért az INSTCOMBINE/TINYSIGN nem tudta
  összevonni őket.
- Javítás (közös rendszer, mobil/low, desktop érintetlen):
  APEX-ITER-SIGNATLAS — a signage instanced rendszerek egy
  2048×2048 atlaszba sütve egyetlen merged meshbe (signAtlasMerged),
  anyag-szín (éjjeli 1,35–2,0 scalar) vertex-colorba égetve,
  textúra nélküli csoport (shopBand él) fehér atlasz-cellára mutat.
  Kill: ?nosignatlas=1. Patch: hidden_files/iter-signatlas-apply.py.
- Teszt: screenshot-kapu rajtrácsról 640×360 low+mobil Hungaroring
  (zöld) / Miami (városi) / Singapore (éjszakai) előtte/utána/kill:
  iter-grid-signatlas-{before,after,kill}-*.png,
  iter-signatlas-compare-*.png. Konzolhiba/pageerror/failedReq
  0/0/0 minden futásban. Azonos census mellett draw
  238→238 / 353→332 (−21) / 335→314 (−21), renderelt tri
  bitre azonos: 982 779 / 1 915 193 / 1 788 812. Kill-futás
  pontosan a before-számokat adta vissza (238/353/335). ChangedPx
  2,24%/1,89%/8,17% — HUD-banner időzítési zaj, jelenet
  vizuálisan azonos (compare-képeken ellenőrizve, signage olvasható).
- Geometria (külön jelentve): forrás-asset — játékosautó 935 036 tri
  (cél ≥2M/autó, ~2,1× hiány); jelenet-census (low+mobil, rajtrács)
  Hungaroring 2 280 303 / Miami 2 194 403 / Singapore 2 671 285 tri
  (cél milliárdos forrás-assetkönyvtár — nagyságrendekkel alatta).
  Renderelt tri/frame + draw (after): 982 779/238, 1 915 193/332,
  1 788 812/314 (Miami/Singapore draw továbbra is 300 felett).
- Őszinte pontozás (10-es): növényzet 7,2, fény/árnyék 7,7,
  anyagok 7,4, mezőny/kamera 6,8, HUD 8,0, geometria-sűrűség 4.
  Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10) — forrás-autó
  935k vs ≥2M cél; Miami/Singapore draw 300 felett, a fennmaradó
  draw zöme AI-autó merged bucket (merged_0 34/43) + lampCluster +
  bldgTrim chunk.
- Godot ág nem változott, újraexport nem kellett.
- Deploy: Vercel dpl_4HpR2ZptSbxQhAkDkwE6z7xwYeCp, build
  65b6e3de65de, apex-alpha.vercel.app index/style/game.js.gz/
  game8.js.gz/manifest HTTP 200, éles build-id egyezik,
  SIGNATLAS az éles game6 chunkban jelen.
  GitHub HenrikFaul/Apex push: 8734f2f75384.

## Iteráció 2026-12-21 13:39 CET — TRIMCELL (kapu 6. pont / draw)
- Diagnózis: Miami/Singapore rajtrács draw 332/314 (640×360 low+mobil),
  cél <300. A bldgTrim rendszerek (parapet/cornice/rooftop, 12
  tri/példány, 20–65k tri/rendszer) a INSTCOMBINE 20k küszöbe felett
  360–620 m cellákra estek: Miami 24, Singapore 14 látható trim-draw.
  Melléklelet: CELL=1e9 mellett floor(x/CELL) negatív koordinátán −1,
  így az „egy bucket" valójában 4 kvadráns-cella volt.
- Javítás (közös rendszer, mobil/low, desktop érintetlen):
  APEX-ITER-TRIMCELL — ≤24 tri/példány és ≤65k rendszer-tri esetén
  egy bucket (max. tri-expozíció rendszerenként 65k), nagy CELL-nél
  egyetlen „all" kulcs. Kill: ?notrimcell=1.
  Patch: hidden_files/iter-trimcell-apply.py.
- Teszt: screenshot-kapu rajtrácsról 640×360 low+mobil Hungaroring
  (zöld) / Miami (városi) / Singapore (éjszakai) előtte/utána/kill:
  iter-grid-trimcell-{before,after2,kill}-*.png,
  iter-trimcell-compare-*.png. Konzolhiba/pageerror/failedReq 0/0/0.
  Azonos census (Singapore): draw 314→302 az első lépcsőben,
  trim-mesh 35→4 a véglegesben; Miami trim-mesh 33→8, látható
  trim-draw 24→7 (cornice 32 tri/példány, küszöbön kívül marad).
  Hungaroring változatlan 238 draw / 982 779 tri. Kill-futás
  pontosan a before-számokat adta vissza (238/332/314). Az after2
  futásban az AI-pool eltért (Miami census 2 871 886, Singapore
  merged_0 69 mesh), ezért az összesített draw (272/344) nem
  összevethető — a trim-mesh/draw számok a mérvadók. ChangedPx
  0,56%/5,01%/5,41% — AI-pool + HUD-időzítés, épületek/trim
  vizuálisan azonosak (compare-képeken ellenőrizve).
- Geometria (külön jelentve): forrás-asset — játékosautó 935 036 tri
  (cél ≥2M/autó, ~2,1× hiány); jelenet-census (low+mobil, rajtrács,
  before) Hungaroring 2 280 303 / Miami 2 194 403 /
  Singapore 2 671 285 tri (cél milliárdos forrás-assetkönyvtár —
  nagyságrendekkel alatta). Renderelt tri/frame + draw (before):
  982 779/238, 1 915 193/332, 1 788 812/314; Singapore azonos
  census mellett after 1 788 848 tri / 302 draw.
- Őszinte pontozás (10-es): növényzet 7,2, fény/árnyék 7,7,
  anyagok 7,4, mezőny/kamera 6,8, HUD 8,0, geometria-sűrűség 4.
  Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10) — forrás-autó
  935k vs ≥2M cél; draw-ban a cornice (32 tri/példány) és az
  AI-autó merged bucketek (merged_0 34–69, pool-függő) maradtak.
- Godot ág nem változott, újraexport nem kellett.
- Deploy: Vercel dpl_eRVvYbPGeUSVUJ3XeE7LNLQjWmfc, build
  25799c974b06, apex-alpha.vercel.app index/style/game.js.gz/
  game8.js.gz/assets/chunks/manifest.json HTTP 200, éles build-id
  egyezik, TRIMCELL az éles game6 chunkban jelen.
  GitHub HenrikFaul/Apex push: 2ff13db9995e.

## Iteráció 2026-12-21 14:34 CET — CORNICECELL (kapu 6. pont / draw)
- Diagnózis: a TRIMCELL után Miami cornice rendszerek maradtak
  chunkolva (32 tri/példány, a ≤24 küszöbön kívül): rajtrácson
  cornice 3 + cornice#it 4 látható draw / 60 384 tri. Új
  instCombine detail-probe mérte: rendszer-tri csak 40 512 /
  34 176 (≤65k plafon alatt). Első lépcső 900 m cella nem hatott
  (4-4 cella, cornice#it a ≥75% kapun elbukott, headline
  bitre azonos — őszintén mérve, after/after2 log).
- Javítás (közös rendszer, mobil/low, desktop érintetlen):
  APEX-ITER-CORNICECELL — TRIMCELL egy-bucket kiterjesztve
  ≤36 tri/példányra változatlan ≤65k rendszer-tri plafonnal;
  65–130k rendszerre 900 m cella. Kill: ?nocornicecell=1.
  Patch: hidden_files/iter-cornicecell-apply.py. Mellékhiba:
  a detail-probe első változata szintaxishibát vitt be
  (names:{}},detail), a QA betöltés elakadt; node --check
  kapuval javítva, utána SYNTAX_OK.
- Teszt: screenshot-kapu rajtrácsról 640×360 low+mobil
  Hungaroring (zöld) / Miami (városi) / Singapore (éjszakai)
  előtte/utána/kill: iter-grid-cornicecell-{before,after3,kill}-*.png,
  iter-cornicecell-compare-*.png. Konzolhiba/pageerror/failedReq
  0/0/0 minden futásban. Azonos census (Miami 2 194 403,
  Singapore 2 671 285) mellett draw 238→238 / 312→305 (−7) /
  290→290, visDraws 198/204→199/216, renderelt tri bitre
  azonos: 982 779 / 1 915 193 / 1 788 848. Miami instCombine
  38→6 mesh (cornice −5, cornice#it −4). Kill-futás pontosan
  a before-számokat adta vissza (238/312/290). ChangedPx
  1,66%/3,41%/8,26% — AI-pool + HUD-banner időzítés, jelenet
  vizuálisan azonos (compare-képeken ellenőrizve).
- Geometria (külön jelentve): forrás-asset — játékosautó
  935 036 tri (cél ≥2M/autó, ~2,1× hiány); jelenet-census
  (low+mobil, rajtrács) Hungaroring 2 280 303 / Miami
  2 194 403 / Singapore 2 671 285 tri (cél milliárdos
  forrás-assetkönyvtár — nagyságrendekkel alatta).
  Renderelt tri/frame + draw (after): 982 779/238,
  1 915 193/305, 1 788 848/290. Miami/Singapore draw a
  300-as cél körül/felett pool-függően (Miami ebben a
  poolban 305, Singapore 290).
- Őszinte pontozás (10-es): növényzet 7,2, fény/árnyék 7,7,
  anyagok 7,4, mezőny/kamera 6,8, HUD 8,0,
  geometria-sűrűség 4. Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10) —
  forrás-autó 935k vs ≥2M cél; draw-ban az AI-autó merged
  bucketek (merged_0 34 Miami / 43 Singapore) és a palm
  rendszerek (detail-probe: palmFronds/Fronds2/RowFronds/
  Nuts mind a ≥75% kapun buknak, 54–120 tri/példány)
  maradtak.
- Godot ág nem változott, újraexport nem kellett.
- Deploy: Vercel dpl_41PrrJdEokF3fw3Z2uuwNCiDT5kQ, build
  0d9f72478702, apex-alpha.vercel.app index/style/game.js.gz/
  game8.js.gz/assets/chunks/manifest.json HTTP 200, éles
  build-id egyezik, CORNICECELL az éles game6 chunkban jelen.
  GitHub HenrikFaul/Apex push: a2d0df892854.

## Iteráció 2026-12-21 15:21 CET — PALMCELL (kapu 6. pont / draw)
- Diagnózis: a palm rendszerek (palmFronds/Fronds2/RowFronds/Nuts,
  54–120 tri/példány, rendszerenként 44–111k tri) 360–620 m
  cellával 4–8 cellára estek, a ≥75% kapu mindet kihagyta.
  Egy bucket túl nagy tri-expozíció (Miami összesen ~334k tri).
- Javítás (közös rendszer, mobil/low, desktop érintetlen):
  APEX-ITER-PALMCELL — palm* rendszerekre 900 m cella
  (triPer≤120, sysTri≤130k) + szigorú cells<list kapu, csak
  valódi draw-megtakarításnál chunkol újra. Kill: ?nopalmcell=1.
  Patch: hidden_files/iter-palmcell-apply.py. Mellékmérések:
  1400 m cella is 4 kvadráns-cella maradt; fél-sík bucket
  Miami −8 draw, de +64 320 renderelt tri (+3,4%) — elvetve,
  marad a 900 m cella (PALMCELL2 megjegyzés a kódban).
  Megjegyzés: futás közben párhuzamos P0/LAYOUT-V2 módosítás
  érkezett az index.html-be, ezért a before/after összevetés
  az új layouton kill-futással készült, azonos census mellett.
- Teszt: screenshot-kapu rajtrácsról 640×360 low+mobil
  Hungaroring (zöld) / Miami (városi) / Singapore (éjszakai)
  kill/after: iter-grid-palmcell-{kill,after4}-*.png,
  iter-palmcell-compare-*.png. Konzolhiba/pageerror/failedReq
  0/0/0 minden futásban. Azonos census mellett draw
  243→243 / 332→330 (−2) / 270→266 (−4), renderelt tri
  1 035 117 változatlan / 1 897 635 változatlan /
  1 721 353→1 728 205 (+6 852, +0,4%). Miami palm mesh
  20→16, Singapore 18→12. ChangedPx 1,60%/2,21%/4,36% —
  HUD-banner időzítés, jelenet vizuálisan azonos
  (compare-képeken ellenőrizve).
- Geometria (külön jelentve): forrás-asset — játékosautó
  935 036 tri (cél ≥2M/autó, ~2,1× hiány); jelenet-census
  (low+mobil, rajtrács) Hungaroring 2 271 955 / Miami
  2 085 621 / Singapore 2 533 651 tri (cél milliárdos
  forrás-assetkönyvtár — nagyságrendekkel alatta).
  Renderelt tri/frame + draw (after): 1 035 117/243,
  1 897 635/330, 1 728 205/266. Miami draw továbbra is
  300 felett (új layout, merged_0 37).
- Őszinte pontozás (10-es): növényzet 7,2, fény/árnyék 7,7,
  anyagok 7,4, mezőny/kamera 6,8, HUD 8,0,
  geometria-sűrűség 4. Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10) —
  forrás-autó 935k vs ≥2M cél; draw-ban az AI-autó merged
  bucketek (merged_0 37 Miami / 42 Singapore) és a
  palmCoconuts (140 tri/példány, küszöbön kívül) maradtak.
- Godot ág nem változott, újraexport nem kellett.
- Deploy: Vercel dpl_EjAZfgVRX3PLe9mQ2g5Awr5QXvEK, build
  547873b74ec7, apex-alpha.vercel.app index/style/game.js.gz/
  game8.js.gz/assets/chunks/manifest.json HTTP 200, éles
  build-id egyezik, PALMCELL az éles game6 chunkban jelen.
  GitHub HenrikFaul/Apex push: 9f5fdebba02f.

## Iteráció 2026-12-21 15:38 CET — COLORCELL (kapu 6. pont / draw)
- Diagnózis: az instCombine kizárta az instanceColor-os rendszereket,
  így a planterShrubs (Singapore 6 chunk / 59 280 tri, Miami 4 chunk /
  61 200 tri, 80 tri/példány) sosem chunkolódott újra. A
  palmCoconuts (140 tri/példány, 61 740 tri, list 4 / cells 4) és a
  lampHeads/lampHeads2 (~40k tri, list 4 / cells 4) 900 m cellával is
  4 kvadráns-cella maradna, egy bucket pedig +40–62k tri-expozíció —
  mérve elvetve, nem erőltetve.
- Javítás (közös rendszer, mobil/low, desktop érintetlen):
  APEX-ITER-COLORCELL — instanceColor rendszerek beengedve az
  instCombine-ba, példányonkénti színmásolással (getColorAt/
  setColorAt), színes/szintelen kulcs szétválasztva, 900 m cella
  triPer≤160 esetén, cells<list kapuval. Kill: ?nocolorcell=1.
  Patch: hidden_files/iter-colorcell-apply.py, node --check SYNTAX_OK.
  Megjegyzés: egy after-futást szolgáltatás-újraindulás ölt meg
  (TargetCloseError), újrafuttatva.
- Teszt: screenshot-kapu rajtrácsról 640×360 low+mobil Hungaroring
  (zöld) / Miami (városi) / Singapore (éjszakai)
  before/after/kill: iter-grid-{coconutcell-before,colorcell-after,
  colorcell-kill}-*.png. Konzolhiba/pageerror/failedReq 0/0/0 minden
  futásban. Strukturális hatás: Singapore planterShrubs 6→4 mesh
  (−2 draw), Miami list 4 / cells 4 miatt kihagyva (0), Hungaroring
  instCombine csoport 0 (trees densityScatter/maxDist tervezett
  kizárás, érintetlen). Kill-futás: Miami bitre azonos census/draw/
  tri az afterrel (276 draw / 1 973 562 tri / src 2 763 104),
  Hungaroring bitre azonos a before-ral (243 / 1 035 117 /
  2 271 955), planterShrubs a killben nem chunkolódik. Singapore
  headline draw (after 597 / kill 320) AI-pool/LOD betöltési
  szórás miatt nem összevethető — a mesh-szám a mérvadó.
  ChangedPx after-vs-kill 6,19%/1,62%/4,0% — AI-pool + HUD-időzítés.
- Geometria (külön jelentve): forrás-asset — játékosautó 935 036 tri
  (cél ≥2M/autó, ~2,1× hiány); jelenet-census (low+mobil, rajtrács,
  before/kill) Hungaroring 2 271 955 / Miami 2 763 104 (kill) /
  Singapore 2 533 651 (before) tri (cél milliárdos
  forrás-assetkönyvtár — nagyságrendekkel alatta). Renderelt
  tri/frame + draw (before/kill): 1 035 117/243, 1 973 562/276
  (kill, azonos after), Singapore pool-függő. Miami draw továbbra
  is 300 körül/felett pool-függően, merged_0 a legnagyobb tétel.
- Őszinte pontozás (10-es): növényzet 7,2, fény/árnyék 7,7,
  anyagok 7,4, mezőny/kamera 6,8, HUD 8,0, geometria-sűrűség 4.
  Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10) — forrás-autó
  935k vs ≥2M cél; draw-ban az AI-autó merged_0 bucketek
  (37–78 mesh pool-függően) és az AI LOD tri-terhelése
  (egy AI-autó merged bucketjei ~180k tri Singapore-on).
- Godot ág nem változott, újraexport nem kellett.
- Deploy: Vercel dpl_5Dqc4nVb1ATrw95VK2AVgx15y71L, build
  25cccbb03035, apex-alpha.vercel.app index/style.css/game.js.gz/
  game8.js.gz/assets/chunks/manifest.json HTTP 200, éles build-id
  egyezik, COLORCELL az éles game6 chunkban jelen (7 találat).
  GitHub HenrikFaul/Apex push: 95c5b0bc078c.

## 2026-12-21 APEX-LAYOUT-V3 (F1 nyomvonal-javítás László referencia-képei alapján)
- Gyökérok: a v2 kontrollpontok minden pályát közel négyzetes
  0..1 tartományba nyújtottak, a képarány és sziluett torzult.
- 24 F1 pálya újraírva a két referencia-sziluett-rács alapján
  (elsődleges 2025-ös), 559 kontrollpont, saját közelítés,
  valós képarány, forgásirány shoelace-ellenőrzéssel mind
  egyezik a valós iránnyal (Suzuka nyolcas, 1 keresztezés),
  önmetszés máshol 0. Monaco/Barcelona plakát-tájolásra
  forgatva (-35/-25 fok, kiralitás megőrizve); Monza/
  Zandvoort plakátja tükrözött tájolású, ott a valós
  forgásirány maradt.
- Bizonyíték: workspace/apex-assets/p0-layout-v3/
  f1-24-elotte-utana.png (piros v3, szürke v2, sárga rajt),
  REPORT.md pályánkénti táblával, audit-v3.json.
- Portimao/Istanbul nincs a játékban — őszinte hiány.
- Nem-F1 (Le Mans, Daytona, Nürburgring, Qiddiya, Alpen,
  Neon, Desert) változatlan v2, spline zárt.
- Kill switch: ?layout=v2 vagy ?layout=old.
- Deploy: Vercel dpl_9hdEAMB58PZsWbN3qmPGQgkcAsD8, build
  6ec20565d19c, apex-alpha.vercel.app végpontok HTTP 200,
  APEX_LAYOUT_V3 az éles game2 chunkban jelen.
- CSV-kör: László racetrack-database csomagja (LGPL-3.0, OSM-alap)
  alapján 14 F1 pálya valós középvonalból (Austin, Budapest,
  Melbourne, MexicoCity, Montreal, Monza, Sakhir, SaoPaulo,
  Shanghai, Silverstone, Spa, Spielberg, Suzuka, Zandvoort);
  Catalunya/YasMarina CSV régi, ott kézi maradt. Licenc rögzítve
  ASSETS_LICENSES.md-ben. Deploy dpl_9iV4c8rH9iHv6Y3WNyb3k4ACfBVs,
  build 2a0d0db90f83, végpontok HTTP 200.

## Iteráció 2026-12-21 16:24 CET — SMALLCELL (kapu 6. pont / draw)
- Diagnózis: az instCombine list<4 rendszereket átugrotta, pedig
  2–3 chunkos kis-tri rendszerek (Miami bldgTrim:roof/parapet,
  palmTrunks/Trunks2/RowTrunks/Skirts; Singapore bldgTrim:roof,
  rails/railPosts) egy bucketbe vonhatók a meglévő korlátokkal.
  Mellékpróba: CARPOOL (pool-kulcs a fő autó-merge-ben) mérve
  nulla hatású mindhárom pályán (kill bitre azonos), visszavonva.
- Javítás (közös rendszer, mobil/low, desktop érintetlen):
  APEX-ITER-SMALLCELL — list>=2, de csak egy-bucket esetben
  (CELL=1e9: sysTri<=20k, ill. trim sysTri<=65k és triPer<=36).
  Kill: ?nosmallcell=1. Patch: hidden_files/iter-smallcell-apply.py,
  node --check SYNTAX_OK.
- Teszt: screenshot-kapu rajtrácsról 640×360 low+mobil
  Hungaroring (zöld) / Miami (városi) / Singapore (éjszakai)
  before/after/kill: iter-grid-{carpool-kill,smallcell-after,
  smallcell-kill}-*.png. Konzolhiba/pageerror/failedReq 0/0/0.
  Azonos census mellett draw 322→322 / 464→458 (−6) /
  361→358 (−3), renderelt tri 1 623 763 változatlan /
  2 174 062→2 174 074 (+12) / 1 825 346→1 825 406 (+60).
  Miami instCombine 45→58 mesh bemenet, 6 új kis rendszer;
  Singapore 51→58, 3 új kis rendszer. Kill Miami bitre a
  baseline-t adta (464); Hungaroring/Singapore kill-futásba
  párhuzamos LAYOUT-V3 módosítás érkezett (eltérő rajtpozíció/
  AI-pool), ezért ott a before-szám a mérvadó. ChangedPx
  after-vs-baseline 0,33%/0,24%/0,24% — HUD-időzítés.
- Geometria (külön jelentve): forrás-asset — játékosautó
  935 036 tri (cél ≥2M/autó, ~2,1× hiány); jelenet-census
  (low+mobil, rajtrács) Hungaroring 2 264 251 / Miami
  2 010 929 / Singapore 2 512 933 tri (cél milliárdos
  forrás-assetkönyvtár — nagyságrendekkel alatta).
  Renderelt tri/frame + draw (after): 1 623 763/322,
  2 174 074/458, 1 825 406/358. Draw továbbra is 300 felett
  mindhárom pályán az új layout rajthelyein.
- Őszinte pontozás (10-es): növényzet 7,2, fény/árnyék 7,7,
  anyagok 7,4, mezőny/kamera 6,8, HUD 8,0,
  geometria-sűrűség 4. Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10) —
  forrás-autó 935k vs ≥2M cél; draw-ban az (unnamed) env
  mesh-ek (Miami 60, Singapore 55), merged_0 AI-bucket
  (37/43) és envMerged (28/18) a legnagyobb tételek.
- Godot ág nem változott, újraexport nem kellett.
- Deploy: Vercel dpl_52Y1gLLPhACRwVMCt7eaQNDiCppV, build
  2a0d0db90f83, apex-alpha.vercel.app index/style.css/
  game.js.gz/game8.js.gz/assets/chunks/manifest.json
  HTTP 200, éles build-id egyezik, SMALLCELL az éles
  game6 chunkban jelen (2 találat). A deploy a párhuzamos
  LAYOUT-V3 módosítást is tartalmazza.

## Iteráció 2026-12-21 16:51 CET — CROWD-TIER (kapu 6. pont / tri)
- Diagnózis: low-on a lelátó crowd tier-küszöbe 110/200 m volt
  (teljes létszám 110 m-ig, 55% 200 m-ig), loose tömeg 95 m /
  láthatóság 320 m. Egy személy 114 tri, egy lelátó ~640 fő =
  ~73k tri; 80 m felett mobil felbontáson szubpixeles.
  Mellékkísérlet: SCATTERCELL (canopy/tuft/contact cella
  340–460→220/180 m) mérve rossz csere (canopy draw 12→30,
  tri csak −3k; crowdPersons nem chunkedInst-on megy),
  visszavonva.
- Javítás (közös rendszer, csak low, desktop érintetlen):
  APEX-ITER-CROWD-TIER — lelátó tier [82,150,70,132] m,
  loose [70,56] m, loose láthatóság 240 m. Kill: ?nocrowdtier=1.
  Patch: hidden_files/iter-crowdtier-apply.py, node --check
  SYNTAX_OK. Hatás sávonként: 82–110 m-en lelátónként
  ~32,8k tri, 150–200 m-en ~40,1k tri megtakarítás
  (LOD-sík a személyek helyett).
- Teszt: screenshot-kapu rajtrácsról 640×360 low+mobil
  Hungaroring (zöld) / Miami (városi) / Singapore (éjszakai)
  before/after: iter-grid-{boardcam-before,crowdtier-after}-*.png.
  Konzolhiba/pageerror/failedReq 0/0/0. Headline draw/tri
  AI-pool szórás miatt nem összevethető (before 374/404/412,
  after 317/418/358). A grid-QA rAF-kikapcsolása miatt a crowd
  tier-frissítés (animate/cinematicAnims) ott nem fut, ezért
  külön valós-rAF probe: Hungaroring közeli lelátók (36/42 m)
  teljes létszám, távoliak (304–420 m) tier2 rejtve; Miami
  121 m-es lelátó tier1 347/630 fő. Kill-futás Hungaroringon
  azonos (lelátók 82 m alatt vagy 200 m felett), Miami kill
  probe swiftshader-lassúság miatt leállítva — a gridponton
  ott sem várható eltérés (121 m mindkét küszöbbel tier1).
  Screenshot vizuálisan azonos.
- Geometria (külön jelentve): forrás-asset — játékosautó
  935 036 tri (cél ≥2M/autó, ~2,1× hiány); jelenet-census
  (low+mobil, rajtrács, after) Hungaroring 2 157 103 /
  Miami 2 270 214 / Singapore 2 512 933 tri (cél milliárdos
  forrás-assetkönyvtár — nagyságrendekkel alatta).
  Renderelt tri/frame + draw (after): 1 769 401/317,
  1 876 714/418, 1 825 406/358. Draw továbbra is 300 felett,
  legnagyobb tételek: (unnamed) env 58–60, trees 58
  (Hungaroring, 594k tri), merged_0 AI-bucket 13–43.
- Őszinte pontozás (10-es): növényzet 7,2, fény/árnyék 7,7,
  anyagok 7,4, mezőny/kamera 6,8, HUD 8,0,
  geometria-sűrűség 4. Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10) —
  forrás-autó 935k vs ≥2M cél; renderelt oldalon trees
  594k tri / 58 draw Hungaroringon és az (unnamed) env
  mesh-ek (58–60 draw) a legnagyobb tételek.
- Godot ág nem változott, újraexport nem kellett.
- Deploy: Vercel dpl_8FsgKwQmUU8uHJVRXrcC7poFM5Ce, build
  463f54bb1389, apex-alpha.vercel.app index/style.css/
  game.js.gz/game8.js.gz/assets/chunks/manifest.json
  HTTP 200, éles build-id egyezik, CROWD-TIER az éles
  game chunkban jelen (3 találat).
  GitHub HenrikFaul/Apex push: ad4680850e21.

## Iteráció 2026-12-21 17:08 CET — PITBOX (kapu 6. pont / draw)
- Diagnózis: az (unnamed) Group<Scene MeshStandardMaterial
  21 mesh / 32 028 tri mindhárom pályán = 7 útszalag-ribbon
  (8 000 + 6×4 000 tri, védett road/kerb/runoff/apron anyag,
  jogosan nem vonódik össze) + 14 db 2-tri festés-kvad.
  Ebből 10 db boxutca pitBox-kvad (azonos anyag, op 0,8,
  depthWrite) minden pályán kimaradt az envMerge-ből az
  op<0,85 mergeTransp kapu miatt (kihagyás 10/12/10),
  miközben a slotMat festés 36 kvadja már egy bucketbe
  olvadt. A maradék kvadok egyediek (checker, pitLine,
  paintedAsphalt textúrák), nem vonhatók össze.
- Javítás (közös rendszer, mobil/low, desktop érintetlen):
  APEX-ITER-PITBOX — szűk kivétel az envDraw2 merge-ben:
  kis-tri (<=12), textúramentes, depthWrite-os festés-kvad
  op>=0,75 esetén pool-kulccsal összevonható. Kill:
  ?nopitbox=1. Patch: hidden_files/iter-pitbox-apply.py,
  node --check SYNTAX_OK.
- Teszt: screenshot-kapu rajtrácsról 640×360 low+mobil
  Hungaroring (zöld) / Miami (városi) / Singapore
  (éjszakai) before/after/kill:
  iter-grid-pitbox-{before,after,kill}-*.png.
  Konzolhiba/pageerror/failedReq 0/0/0 minden futásban.
  Azonos census mellett draw 317→311 / 404→398 /
  412→406 (mind −6), renderelt tri +6 mindhárom pályán
  (a frustumon kívüli 3 pitBox-kvad a bucketben már
  rajzolódik). Unnamed mesh 58→51 / 60→53 / 55→48,
  envMerged2_pool bucket +1 pályánként. Kill Hungaroring/
  Miami bitre a before-számokat adja, Singapore unnamed
  55/60 visszaáll (headline AI-pool szórás). ChangedPx
  1,59%/1,53%/4,37% — HUD-banner időzítés, jelenet
  vizuálisan azonos.
- Geometria (külön jelentve): forrás-asset — játékosautó
  935 036 tri (cél ≥2M/autó, ~2,1× hiány); jelenet-census
  (low+mobil, rajtrács) Hungaroring 2 157 103 / Miami
  2 688 412 / Singapore 2 502 920 tri (cél milliárdos
  forrás-assetkönyvtár — nagyságrendekkel alatta).
  Renderelt tri/frame + draw (after): 1 769 407/311,
  2 250 007/398, 1 690 739/406. Draw továbbra is 300
  felett, legnagyobb tételek: merged_0 AI-bucket
  (43 Miami / 69 Singapore), trees 58 draw / 594k tri
  Hungaroringon, (unnamed) env 48–53.
- Őszinte pontozás (10-es): növényzet 7,2, fény/árnyék 7,7,
  anyagok 7,4, mezőny/kamera 6,8, HUD 8,0,
  geometria-sűrűség 4. Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10) —
  forrás-autó 935k vs ≥2M cél; renderelt oldalon a
  merged_0 AI-bucket draw/tri-terhelése és a trees
  594k tri / 58 draw Hungaroringon.
- Godot ág nem változott, újraexport nem kellett.
- Deploy: Vercel dpl_F32a8auAhjFM1YyjYPAUufjWLcMr, build
  8c6173acb64a, apex-alpha.vercel.app index/style.css/
  game.js.gz/game8.js.gz/assets/chunks/manifest.json
  HTTP 200, éles build-id egyezik, PITBOX az éles game6
  chunkban jelen (1 találat).
  GitHub HenrikFaul/Apex push: 309fc652867e.

## Iteráció 2026-12-21 17:24 CET — VEGSEG (kapu 1./6. pont / tri)
- Diagnózis: a NEXT9 tri-tierből kimaradt növényzet-geometriák
  mobil/low-on is teljes szegmensszámmal rajzolódtak:
  pálmalevél 54 tri/példány (Miami rajtrács 4 903 látható
  példány = 264k tri, Singapore 2 118 = 114k), fenyőkúp
  18×3 = 126 tri (Hungaroring 1 938 példány = 244k tri; a
  chunkedInst geo-LOD 160 tri küszöbe alatt, ezért sosem
  kapott LOD-ot), kókusz 10×8 = 140, palmNuts 14×10 → LOD
  120, fa-kontaktkorong 30 tri/példány.
- Javítás (közös növényzet-rendszer, csak mobil/low, desktop/
  high változatlan): APEX-ITER-VEGSEG — levél 7×2 = 28,
  fenyőkúp 12×2 = 60, kókusz/nuts 8×6 = 80, kontaktkorong
  18 szegmens. Kill: ?novegseg=1. Patch:
  hidden_files/iter-vegseg-apply.py, node --check SYNTAX_OK.
- Teszt: screenshot-kapu rajtrácsról 640×360 low+mobil
  Hungaroring (zöld) / Miami (városi) / Singapore (éjszakai)
  before/after/kill: iter-grid-vegseg-{before,after,kill}-*.png.
  Konzolhiba/pageerror/failedReq 0/0/0 minden futásban.
  Renderelt tri 1 769 407→1 645 089 (−124 318, −7,0%) /
  2 250 007→2 077 669 (−172 338, −7,7%) /
  1 690 739→1 613 067 (−77 672, −4,6%); draw 311→311 /
  398→389 / 406→399 (instCombine cella-küszöb mellékhatás).
  Trees látható tri Hungaroringon 594 108→466 200.
  Kill mindhárom pályán bitre a before-számokat adja.
  ChangedPx 0,15%/1,82%/2,34% — HUD-banner/rádió időzítés,
  jelenet vizuálisan azonos.
- Geometria (külön jelentve): forrás-asset — játékosautó
  935 036 tri (cél ≥2M/autó, ~2,1× hiány); jelenet-census
  (low+mobil, rajtrács, after) Hungaroring 1 989 555 /
  Miami 2 516 074 / Singapore 2 404 848 tri (cél milliárdos
  forrás-assetkönyvtár — nagyságrendekkel alatta; a census
  csökkenése a mobil LOD-tier, nem a forráskönyvtáré).
  Renderelt tri/frame + draw (after): 1 645 089/311,
  2 077 669/389, 1 613 067/399. Draw továbbra is 300 felett,
  legnagyobb tételek: merged_0 AI-bucket (43 Miami /
  69 Singapore), trees 58 draw / 466k tri Hungaroringon,
  (unnamed) env 48–53.
- Őszinte pontozás (10-es): növényzet 7,2, fény/árnyék 7,7,
  anyagok 7,4, mezőny/kamera 6,8, HUD 8,0,
  geometria-sűrűség 4. Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10) —
  forrás-autó 935k vs ≥2M cél; renderelt oldalon a
  merged_0 AI-bucket draw/tri-terhelése és a trees
  466k tri / 58 draw Hungaroringon.
- Godot ág nem változott, újraexport nem kellett.
- Deploy: Vercel dpl_B69X7AABzxh6UNaXmYLdEK8zD1uH, build
  a52524256382, apex-alpha.vercel.app index/style.css/
  game.js.gz/game8.js.gz/assets/chunks/manifest.json
  HTTP 200, éles build-id egyezik, VEGSEG az éles game
  chunkokban jelen (6 találat).
  GitHub HenrikFaul/Apex push: 028011d995e8.

## Iteráció 2026-12-21 19:12 CET — CROWDSEG (kapu 4./6. pont / tri)
- Diagnózis: teljes instanced-probe (iter-allprobe.log) szerint a
  crowdPersons a legnagyobb közös tétel mindhárom tesztpályán:
  114 tri/fő ülő, 118 álló, látható tri rajtrács low+mobil
  Hungaroring 291 156 (2 554 fő), Miami 144 552 + 21 594 álló,
  Singapore 73 758. A CROWDGEO tier után is fej 36 tri (6×4 gömb),
  kar 10 tri/kar (5 szegmens), sapka+haj kupola 6+6 tri maradt.
- Javítás (közös crowd-rendszer, csak mobil/low, desktop/high és
  ?nocrowdgeo=1 legacy változatlan): APEX-ITER-CROWDSEG — fej
  5×3 = 20 tri, kar 4 szegmens = 8 tri/kar, kupola 5 tri.
  Ülő 114→92, álló 118→96 tri/fő (−19%). Kill: ?nocrowdseg=1.
  Patch: hidden_files/iter-crowdseg-apply.py, node --check a fő
  scriptre SYNTAX_OK (a 0. blokk importmap JSON).
- Teszt: screenshot-kapu rajtrácsról 640×360 low+mobil
  Hungaroring (zöld) / Miami (városi) / Singapore (éjszakai)
  before/after/kill: iter-grid-crowdseg-{before,after,kill}-*.png.
  Konzolhiba/pageerror/failedReq 0/0/0 minden futásban.
  Renderelt tri azonos AI-pool mellett Hungaroring
  1 645 089→1 561 115 (−83 974, −5,1%), Miami
  2 077 669→2 018 115 (−59 554, −2,9%); draw 311→311 / 389→389.
  Singapore headline AI-pool szórás miatt before-ral nem
  összevethető; azonos poolú after/kill párban renderelt
  1 719 369 vs 1 747 727 (−28 358), látható tri különbség
  14 234 = 647 látható fő × 22 tri pontosan. Kill Hungaroringon
  bitre a before-számokat adja (311 / 1 645 089 / census
  1 989 555). ChangedPx after-vs-before 0,83% / 0,0% (Miami
  pixelazonos) / 4,2% (pool-szórás).
- Geometria (külön jelentve): forrás-asset — játékosautó
  935 036 tri (cél ≥2M/autó, ~2,1× hiány); jelenet-census
  (low+mobil, rajtrács, after) Hungaroring 1 877 597 /
  Miami 2 456 520 / Singapore 2 358 783 tri (cél milliárdos
  forrás-assetkönyvtár — nagyságrendekkel alatta; a census
  csökkenése a mobil LOD-tier, nem a forráskönyvtáré).
  Renderelt tri/frame + draw (after): 1 561 115/311,
  2 018 115/389, 1 719 369/343 (pool-függő). Draw továbbra is
  300 felett, legnagyobb tételek: merged_0 AI-bucket
  (43 Miami / 42–69 Singapore pool-függően), trees 58 draw /
  466k tri Hungaroringon, (unnamed) env 48–53.
- Őszinte pontozás (10-es): növényzet 7,2, fény/árnyék 7,7,
  anyagok 7,4, mezőny/kamera 6,8, HUD 8,0,
  geometria-sűrűség 4. Nem „cinematic kész".
- Következő legnagyobb hiány: geometria-sűrűség (4/10) —
  forrás-autó 935k vs ≥2M cél; renderelt oldalon a merged_0
  AI-bucket draw/tri-terhelése és a trees 466k tri / 58 draw
  Hungaroringon.
- Godot ág nem változott, újraexport nem kellett.
- Deploy: Vercel dpl_73DXRzRUvAgrT5Dgj3dpmFWDo2Q1, build
  8ed57ea67f99, apex-alpha.vercel.app index/style.css/
  game.js.gz/game8.js.gz/assets/chunks/manifest.json
  HTTP 200, éles build-id egyezik, CROWDSEG az éles game.js.gz
  chunkban jelen (9 találat).
  GitHub HenrikFaul/Apex push: e0ab66fc229d.

## Zárás 2026-12-21 20:58 CET — 3 napos perzisztens kör vége
- A 3 napos, kérdezés nélküli iterációs kör lejárt; az
  apex-persistent-iterations ütemezés leállítva, új iteráció
  ebben a futásban nem indult. Folytatás László döntésére vár
  (csendes folytatás / óránkénti jelentés / leállítás).
- Utolsó iteráció: CROWDSEG (19:12 CET), deploy
  dpl_73DXRzRUvAgrT5Dgj3dpmFWDo2Q1, build 8ed57ea67f99,
  GitHub HenrikFaul/Apex push e0ab66fc229d (majd bd3b2a96e038).
  Élő ellenőrzés záráskor: apex-alpha.vercel.app index és
  assets/chunks/manifest.json HTTP 200.
- Állás: 31 pálya, 24 F1 nyomvonal valós képaránnyal (14 CSV-
  középvonalból, 10 kézi közelítés), P0 vezethetőség/drift/
  egyéniség élesben. Őszinte pontozás (10-es): növényzet 7,2,
  fény/árnyék 7,7, anyagok 7,4, mezőny/kamera 6,8, HUD 8,0,
  geometria-sűrűség 4. Nem „cinematic kész".
- Geometria külön: forrás játékosautó 935 036 tri (cél
  ≥2M/autó, ~2,1× hiány); jelenet-census low+mobil rajtrács
  Hungaroring 1 877 597 / Miami 2 456 520 / Singapore
  2 358 783 tri (cél milliárdos forráskönyvtár — alatta).
  Renderelt tri/frame + draw: 1 561 115/311, 2 018 115/389,
  1 719 369/343 (pool-függő).
- Nyitott: László telefonos elfogadása nem igazolt; UE5
  Content üres, Windows/RTX fordítás hátravan; Godot ág nem
  változott a záró körökben, újraexport nem kellett.
  Következő legnagyobb hiány: geometria-sűrűség (4/10).

## 2026-12-21 REF10 nagy kör (10+6+10 referencia-kép, 11 sáv)
- Singapore: landmark méret/pozíció, éjjeli spray-floor, beacon/lézer/
  sheen-ribbon/flood-glow, magyar HUD-chip (+4 draw mobil, kill
  ?noref10sg=1). Qiddiya: óriás Blade-gyűrű R95, hullámvasút-sziluett,
  stadion-kupola, vízpark-fény, cockpit halo-sáv/szögletes kormány/
  LED/gombok (+6 draw mobil, ?noref10qd=1).
- HenrisTower éjjeli vörös neon (mobil glow 2,7x, desktop ruby core
  3,4 bloom fölé, meleg üveg-emissive) + neon város nedves csík 1,4x,
  planar 0,44->0,70 (0 új draw, ?noref10hn=1).
- Alpen hó: talaj-fehérítés albedo-levétellel, fenyő-hó, hópehely
  bokeh (+1 draw); tram TRAM ONLY + felsővezeték + lámpafolt + hold
  (+3 draw, ?noref10at=1). Jelölők neon-city-n is.
- Irányíthatóság: teljes kör szimuláció Singapore/Qiddiya fal 0/0/0,
  Monaco 2/2/2, Hungaroring 0/0/1 -> patch után 0/0/0; digitális
  kormány-cél szűrés tau80ms, yaw-tau 55ms, cockpit szem-Y/look-pitch
  (?noref10drive=1). Drift tartható 2,7-2,8s slip>10 fok.
- GT3: spray-görbe, aranyóra damp, nap 11,7 fok melegebb fény,
  livery-részlet, mezőny-sűrűség (0 új draw, ?noref10gt3=1).
- Budapest vista Hungaroringon: Duna, Parlament, Lánchíd, lámpasor,
  tükörfény-csíkok (+5 draw, ?noref10bp=1). Esős cockpit: csepp-
  overlay 0 WebGL draw, halo APEX tábla, tükör/dash glow (+4 draw
  csak cockpit, ?noref10rain=1). Rajtjelenet: ceremónia-mesh,
  lámpasor, GO-burst, RAJT HUD-tábla, kamera-sweep (+3 draw,
  ?noref10start=1). Garázs: fekete-vörös neon, oszlop-neoncsövek,
  hero-gyűrű, Veronica 2D kártya (+2+1 draw, ?noref10garage=1);
  fotorealisztikus 3D Veronica asset nélkül nem megy, sprite-bekötési
  pont adott.
- Skill: ue5-racing-game 47->252 sor, cinematic-track-builder
  130->282 sor, kézikönyv + internetes forrásellenőrzéssel.
- QA mobil/low 640x360 builtin: Singapore chase draw 320 tri
  807956, Qiddiya 345/772853, neon 185/879148, Alpen 153/390632,
  Hungaroring 157-293 (mód/pool függő), heap 54-65MB, konzolhiba/
  pageerror/failed 0/0/0. Screenshotok ref10-*.jpg, ref10b-*.jpg.
- Geometria külön: forrás-játékosautó 935036 tri (cél >=2M),
  renderelt tri/frame fent pályánként. Pontozás jelenetenként
  ~18-24/60, kapu 42/60 — NEM cinematic kész, referencia-szint
  nincs elérve. Következő legnagyobb hiány: landmark-vista
  kompozíció + HUD/drift méret kis viewporton + GLB hero mezőny.

## 2026-12-21 REF11 kör (8 sáv, László: „nem adhatunk alá")
- Singapore vista-precinct: MBS/lótusz/Supertree/Flyer rajtról FOV-n belülre
  mozgatva (+2 draw, ?noref11sg=1). Qiddiya vista+rajt: Blade-gyűrű/
  sziklafal/stadion/coaster rajtrács elé, generic város visszavéve,
  sivatagi arany (+3 draw, ?noref11qd=1). Vista-multi: Vegas/neon/Alpen/
  Budapest közös vista-horgony (+2..3 draw/pálya, ?noref11vm=1).
- HUD kis képernyőn: fedés 640x360 állandó 18,35->11,22%, érintő
  34,07->17,36%; 480x270 állandó 32,63->14,60% (?noref11hud=1).
- GLB hero: részleges fallback (hero nem dobódik el), mobil 3/desktop 8
  AI-modell, outlier LOD kizárva (?noref11glb=1). Vista-kamera V gombbal,
  replay UI, fotómód HUD-rejtés (?noref11vcam=1).
- Veronica: Meshy rigelt GLB 80k tri/1,12MB + LOD 31,5k/356KB garázsba
  kötve (?noref11vero=1); hosztolt csomagba base64-limit miatt még nem
  került be (404 -> 2D kártya fallback), chunkolás következő kör.
- Drive audit: regresszió nincs; Vegas/Qiddiya/Singapore fal 0, Monaco 2,
  Miami 3 (féktáv), Suzuka 2-5 (vonal). Drift 2,7-2,8s.
- QA mobil/low 640x360 builtin, 8 eset, konzolhiba/failed 0/0, draw
  163-364, renderelt tri 576k-909k/frame, heap 57,5MB. Forrás-játékosautó
  935036 tri (cél >=2M) külön. Screenshot ref11-*.jpg: RAJT-banner és
  épületkanyon a grid-képeken még takarja a vistát — pontozás jelenetenként
  ~20-27/60, kapu 42/60, NEM cinematic kész, látványterv-szint nincs elérve.
- Hosted build NPART 8->10 (game8 base64 limit). Deploy
  dpl_9BKoucuuUVMarWSXi8C5CJkfb8Zo build 92e468f1e405, végpontok HTTP 200.

## 2026-12-21 P0 épület-az-úton + cockpit (László telefonos screenshot)
- Épület-guard APEX-P0BLD (?nop0bld=1): forgatott alaprajz mérve a középvonal
  minden szakaszához, zóna = fél pályaszélesség + kifutó + 2 m, sértésnél
  kifelé tolás/eldobás. Audit 31 pálya előtt: 15 319 asset, 885 zóna-sértés,
  826 blokkoló, 141 úttesten. Monaco hotel:NORDWALD középvonal dist=0 volt
  (túloldali szakasz futott át rajta). After 8 pálya: Monaco 34/30/2 -> 4/1/0,
  Neon/Interlagos/Singapore/Hungaroring -> 0/0/0, Suzuka 4/2/1, Las Vegas
  4/4/2, Qiddiya 50/6/2 (szikla/felüljáró kivételek). Kill bitre eredeti.
- Cockpit APEX-P0COCK (?nop0cock=1): független rig kormány+kéz+élő dash+
  tükör, formula halo+orr, zárt autó A-oszlop/tetőkeret/motorháztető.
  Gyökérokok: kamera-Y dupla hozzáadás (local.y add után) 2 m-rel emelte a
  kamerát; mobil cockpitMerged/steer bake takarta a kilátást; builtinre nem
  volt clipping; régi overlay duplázott. Mind javítva, probe screenshot
  GT3 + formula cockpitban kormány/dash/A-oszlop/halo látszik, kilátás szabad.
- QA: konzolhiba/pageerror/failed 0/0/0, draw 142-465, renderelt tri
  448k-1,17M/frame mobil/low, heap ~30 MB. Forrás-játékosautó 935 036 tri
  (cél >=2M) külön. Pontozás nem változott érdemben: ~20-27/60, kapu 42,
  NEM cinematic kész. László telefonos elfogadása hátravan.

## 2026-12-22 — Plans audit sprint W01+W02 (tiszta újraírás)
- plans branch leltár: README, KOZOS_ALAP, SPRINT_TERKEP, audit A01/A02/A04/A05 létezik; 00/01/02/03/04, A03/A06–A16, web/W01–W20, ue5/U01–U06 részletes fájlok hiányoznak.
- W01 váz game/ alatt (Vite+TS strict), gate PASS 8/8; W02 core 13 modul integrálva, lane-tesztek 70/70, lefedettség 98,51% sor.
- Legacy index.html érintetlen (sha256 376952ec…50999), éles deploy nem történt, legacy alapvonal HOLD (D-REF NOT RUN), UE5 U01 NOT RUN, verzió-döntés 5.6 vs 5.8 nyitott.

## 2026-12-22 — APEX integrációs sáv (W03+W04+gap után): harness devOnly, perf HOLD
- W03 harness kizárva az éles bundle-ből: `vite build` csak játék-entry;
  harness külön devOnly build (`npm run build:harness`, `--mode harness`
  → `dist-harness/`, gitignore), `tools/w03-harness.mjs` azt szolgálja ki
  (hiány esetén megépíti). Éles JS: 1 251 347 B → 577 625 B (egyetlen
  main chunk, gzip ~146 kB).
- Perf-kapu őszintén HOLD, keret nem lazítva: 577 625 B > 524 288 B.
  Ok bizonyítva: a three.js `WebGLRenderer` önmagában 535 851 B
  minifikálva (named vs namespace import azonos, esnext target azonos),
  tehát three-alapú éles bundle 512 KiB alatt nem fér el. Döntés
  (keret ADR-rel / render-út váltás) tulajdonos/W19.
- Függőségek pontos verzión: `@types/three` 0.188.0, `playwright-core`
  1.57.0 — package.json már pontos volt, package-lock.json gyökér
  bejegyzései `^`-ról pontosra szinkronizálva (telepített verziók
  változatlanok).
- `npm test`: 157/157 PASS (18 fájl, coverage sor 99,83% / ág 93,51%
  core+sim). `npm run gate`: 13/14 PASS, egyetlen bukás perf-smoke
  (577 625 > 524 288 B), bizonyíték game/evidence/W01/gate/result.json.
- CI: bináris minta-assetek nem részei az UTF-8 snapshotnak, a
  game-ci static/build job determinisztikusan generálja őket
  (assets:samples + assets:build, idempotens, hash-azonos).
- Legacy index.html érintetlen (sha256 376952ec…50999), éles deploy
  nem történt (új váz).
- GitHub push (HenrikFaul/Apex main, game/ + .github/, 185 UTF-8 fájl,
  590 172 B; 12 bináris minta-asset kizárva, CI generálja): jóváhagyási
  kártya approved, de a GitHub MCP push_files 403 „Resource not
  accessible by integration" hibával elutasította (tree létrehozás).
  Távoli main változatlan: 1337a69d0267012992f2add9ec06285e8bab43ac.
  Push NEM történt; GitHub App írási jogosultság/repo-kiválasztás
  tulajdonosi ellenőrzése kell, utána a manifesttel újra futtatható.

## 2026-12-22 — W05 palyarendszer v2 + W11 vilagitas/anyagok (plans sprint)
- W05 sav A: sim/track mag (Catmull-Rom, ivhossz, keretek, sutott
  mintasor, project/surfaceAt/sweepWalls/gatesCrossed allokacio-
  mentesen, zona-validator teljes nyomvonalra, idealis iv +
  sebessegprofil), 63/63 sajat teszt, coverage sim/track sor
  96,74% / ag 84,5%. Mikro: surfaceAt 0,48 us, sweepWalls 0,93 us,
  project 2,68 us (koltsegvetes 2,0 — D-REF ujrameres kell).
- W05 sav B: kontrollpalyak apex-oval 2730,97 m / apex-test
  3383,74 m validalva PASS, geometria 30 158 / 41 690 tri, 7 draw
  (koztes JSON, meg nem GLB/manifest). Legacy-import: forras 27
  palya (nem 31), 19 PASS jelolt / 8 FAIL okokkal, W05-G2 HOLD.
- W11: lighting (5 preset, expozicio, kaszkad-tabla + texel-snap,
  ejszakai B-logika) + materials (16 mesteranyag, 17 szabalyos
  validator, texel-suruseg), 55/55 teszt, materials:validate PASS
  0 sertes. ADR-005/006 vaz HOLD, HDRI/textura not-acquired,
  GPU-kapuk NOT RUN.
- Integracio: package.json scriptek (track:*, materials:validate),
  determinizmus-tesztek explicit 60 s timeout (assert valtozatlan,
  megosztott VM terheles), structuredClone lint javitas.
- Meres: npm test 275/275 PASS (30 fajl), gate 13/14, egyetlen
  bukas perf-smoke bundle 577 625 > 524 288 B (valtozatlan,
  keret nem lazitva). Legacy index.html erintetlen sha256 376952ec.
- Eles deploy nem tortent (uj vaz, HOLD kapuk).

## 2026-12-22 — W06 járműfizika + W07 bemenet/profilok (plans sprint)
- W06: determinisztikus járműmodell Pacejka gumival, GT3/formula/hypercar adatból; GT3 fékút 200-ról 91,1 m, oldalgyorsulás 1,505 g, 0–100 3,55 s; determinizmus hash azonos 30/60/144 FPS. Kapuk PASS, W06-G4 HOLD (D-REF), evidence HOLD.
- W07: eszközréteg (billentyű/kontroller/kormány/érintő), profilok, segédek (ABS/TC/ESC), determinisztikus InputFrame 120 Hz, replay-formátum, A/B generátor. W07-G3 PASS, emberi A–B–B–A NOT RUN (László).
- Tesztek 275 → 429/429 PASS (41 fájl), gate 13/14 (bundle 577 625 > 524 288 B, keret nem lazítva).
- GitHub push végre sikerült: W03–W05+W11 commit 9f9dddde703c (267 fájl); korábbi 403 lehetséges oka .github/workflows fájl workflows-engedély nélkül.
- Legacy index.html érintetlen, éles deploy nem történt.

## 2026-12-22 — W10 AI v2 + strategia/box/gumi/serules (plans sprint)
- 4 parhuzamos sav: gumi ho/kopas (29 teszt, allandosult 104 C,
  szakadek 12/20/32 kor), uzemanyag/fekho/serules/ERS/DRS (25 teszt,
  merlegek zartak), box-allapotgep (23 teszt, SC-PIT elokeszites
  holtpont 0), AI taktika/strategia (18 teszt).
- apex-test mezoeny 20x2: erintes 57 -> 5, beragadas 8 -> 1;
  apex-oval 0 erintes. Elozes-regresszio (gyorsabb AI nem elozott)
  gyokerok-javitassal zarva, teszt nem gyengitve.
- Tesztek reszekben: unit 475/475, sim 130/130 + w09 8/8;
  teljes npm test SIGTERM megosztott VM alatt. Bundle 577 625 B
  valtozatlan, gate bukas tovabbra is csak bundle-keret.
- HOLD: T-W10-11 hosszu futam szcenariok, HUD szerzodes
  forras-tesztek, app-bekotes kovetkezo kor. Legacy erintetlen,
  eles deploy nem tortent. Evidence: game/evidence/W10/result.json.
