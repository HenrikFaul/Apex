# ROSSA — architektúra

A játék neve egyetlen helyen van: `lib/marka.js`. Névváltoztatás: a tábla átírása, majd `node scripts/marka.mjs`.
A képeken és modelleken üres a tábla, a nevet betöltéskor a `lib/marka-rajz.js` rajzolja rá. A forráskód belső azonosítói
(`APEX_…`, `__apex`, `apex-…` mentéskulcsok, pályaazonosítók) szándékosan maradtak: a játékos nem látja őket, az átírásuk a mentett karriert törölné.

Böngészős, cinematikus autószimulátor-prototípus (Formula 1 × Gran Turismo × Asphalt),
amely ugyanazzal a kóddal fut asztali böngészőben, hosztolt weboldalon (pl. Vercel)
és Android WebView-shellben (APK), teljesen offline.

## Futtatás

A mappa statikus: bármilyen statikus szerverről vagy hosztolásról működik
(`index.html` + `lib/` relatív útvonalakkal, importmap). Dupla kattintással
(`file://`) a böngészők ES-modul CORS-szabálya miatt nem indul — használj
szervert: `python3 -m http.server` a mappában, vagy a hosztolt linket / APK-t.
Internetes CDN-függőség nincs: a Three.js 0.160 lokálisan van a `lib/` mappában
(EffectComposer/UnrealBloomPass/OutputPass/GLTFLoader addonsokkal).

URL-paraméterek (teszteléshez): `?quality=low|auto|high&weather=golden|rain|night&car=formula|gt3|hyper&autostart=1`

## Mi fut most (őszintén)

- **Render:** Three.js WebGL, ACES Filmic tone mapping, PCFSoft árnyékok,
  UnrealBloom (magas küszöbbel — csak fények/izzzó féktárcsa ragyog),
  égbolt-shader napkoronggal, köd, felhők, csillagok, gradiens-kockatérképes
  környezeti tükröződés (IBL-helyettesítő), clearcoat autófényezés,
  kontaktárnyék minden autó alatt, nedves aszfalt tükröződés-érzet esőben.
  FPS-őr: gyenge GPU-n automatikusan kikapcsolja a bloom-ot és csökkenti a felbontást.
- **Autók:** beépített, formázott (loft-profilos) karosszériák — Formula V24
  (Halo, DRS, ERS), VELTRA R9 GT3, Hypercar Vesper — részletes kerekekkel
  (kormányzás/forgás, féknyereg, hőmérsékletre izzó féktárcsa), livery
  canvas-textúrával, kormány + élő műszerfal-kijelző cockpit nézetben.
  Ez tudatos menüválasztás, nem néma helyettesítés.
- **Pálya:** ~1,96 km zárt spline emelkedőkkel, rázókövek, szalagkorlát,
  gumifal, lelátó közönséggel, boxépület, rajtgép, reflektorok, reklámtáblák,
  fák (instanced), hegyek, terep.
- **Fizika:** sebességfüggő kormányzás, tapadás/csúszás, drift/kézifék,
  snap-oversteer csillapítás, pályán kívül lassulás+por, korlát- és
  AI-ütközés sérüléssel és szikrákkal, gumihőmérséklet/nyomás/kopás,
  üzemanyag, féktárcsa-hő, ERS/nitro, DRS, setup (szárny/keverék/
  fékegyensúly/TC-ABS) élő hatással. Fix lépésközű rész-lépésekkel fut
  (nem 1000 Hz — böngészős kompromisszum, nem állítjuk az ellenkezőjét).
- **AI:** 11 ellenfél spline-követéssel, féktáv-előretekintéssel, előzési
  ívváltással, eltérő tempóval. Rajt-visszaszámlálás, körök/szektorok/delta,
  időmérő torony, minimap élő pontokkal.
- **Boxkiállás:** B a célegyenesben → referencia-stílusú KERÉKCSERE képernyő,
  keverék/tankolás/javítás, valós állóidő (a mezőny közben versenyez).
- **Telemetria:** szünetben Engineering Labs grafikonok + CSV export.
- **Hang:** WebAudio motorhang (oszcillátor+szűrő) + csúszászaj, némítható.
- **Mobil/Android:** nagy érintőgombok, teljes képernyő + landscape kérés,
  reszponzív HUD.

## Külső 3D asset-pipeline (szerződés)

Valódi high-poly modell a Garázsban tölthető be (saját `.glb` fájl, vagy
interneten CDN-tesztautó). A betöltő a `vehicle_rig_map.json` node-nevezéktana
alapján köti be regex-mintákkal: `Wheel_FL/FR/RL/RR`, `SteeringWheel`
(kötelező), továbbá `Caliper_*`, `BrakeDisc_*`, `SteeringDisplay`,
`Wiper_Blade`, `Mirror_*`, `Wing_Front/Rear`, `DRS_Flap`, `Diffuser_Rear`,
`Cam_Cockpit/TCam/Chase/Hood`. Hiányzó kötelező node vagy hibás fájl esetén
explicit `MISSING_ASSET_ERROR` jelenik meg — a modell nem kerül használatba,
néma geometria-fallback nincs. Draco/Meshopt tömörítésű GLB-t a böngészős
loader nem dekódol (szintén explicit hibával) — exportáld tömörítetlenül.

Tervezett asset-mappaszerkezet (jelenleg üres, az auditor jelenti a hiányokat):

```
assets/models/vehicles/formula_apex_v24.glb   (cél: 80k–250k háromszög)
assets/models/vehicles/gt3_strada.glb
assets/models/vehicles/hypercar_vesper.glb
assets/models/characters/driver_cockpit.glb, pit_crew_rigged.glb, driver_bust_highpoly.glb
assets/models/props/gantry_lights.glb, tire_barrier.glb, kerb_segment.glb
assets/textures/pbr/{asphalt_dry,asphalt_wet,carbon_weave,alcantara_black,kerb_worn}/ (albedo+normal+ORM)
assets/textures/portraits/driver_profile_4k.png
assets/hdri/{spa_sunset_4k,silverstone_day_4k,night_endurance_4k}.exr
```

Ellenőrzés: `python3 scripts/verify_assets.py` → `asset_audit_report.json`
(GLB fejléc/JSON parse, háromszög-becslés, UV, kötelező node-ok, kerék-pivot,
PBR-csatornák; hiány = `MISSING_ASSET_ERROR`, kilépési kód 1).

### Hiányzó assetek beszerzése (Vale-nak)

Sketchfab (CC licenc) / Fab / CGTrader keresőszavak: „Formula 1 car 2024 glb",
„GT3 race car interior glb", „LMDh hypercar glb". Fontos: külön kerekekre
bontott modell kell, lehetőleg a fenti node-nevekkel; ha más a nevezéktan,
a rig-map regexei a legtöbb elnevezést elkapják. A letöltött fájlt a
Garázsban azonnal ki lehet próbálni, telepítés nélkül.

## Ismert korlátok

- Nem PC-natív motor: nincs path tracing, valódi HDRI-IBL, 4K PBR asset,
  1000 Hz fizika vagy FEM roncsolódás — ezek böngészőben/Androidon nem
  vállalhatók őszintén. A látvány a jóváhagyott látványtervek nyelvét követi
  (sötét üveg-HUD, narancs akcent, dőlt fehér számok, aranyóra/eső/éjszaka).
- A beépített autók formázott, de nem high-poly modellek; a nagy ugrás a
  fenti GLB-pipeline-on keresztül érkezik.
- A boxkiállás a célegyenesben érhető el (B gomb), külön boxutca-ív nincs.

## Nagy GLB modellek: betöltés és optimalizálási pipeline

Vale Assetgarázs-szintű modellekre (300–700k háromszög, 35–90 MB, 30–90 anyag,
1024–4096 px textúrák) a betöltő fel van készítve:

- **Betöltés:** Garázs → saját `.glb` fájl. Streamelt olvasás töltőképernyővel
  és százalékkal, fázisjelzéssel (olvasás → feldolgozás → rig-bekötés).
  Szerző + licenc mező a Kreditek képernyőhöz (CC BY-NC-SA jelöléssel).
- **Auto-fit:** hosszabb vízszintes tengely = menetirány, skálázás az
  osztályhosszra (GT3 4,85 m / Formula 5,6 m / Hypercar 5,1 m), középre
  igazítás, földre ültetés. Fordított modellhez „GLB IRÁNY MEGFORDÍTÁSA” gomb.
- **Rig:** kerék-node-ok rig-map név-mintával, tartalékként a 4 legnagyobb
  kerék-szerű node pozíció-kvadráns alapján; minden kerék pivot-csoportba
  kerül (forgás sebességgel, első kerekek kormányzása). SteeringWheel kötelező,
  hiánya explicit `MISSING_ASSET_ERROR`.
- **Anyagok:** textúra-anizotrópia 8, envmap-erő emelve, fényezés-jellegű
  anyagok (név vagy roughness/metalness alapján) MeshPhysicalMaterial
  clearcoat-tal. Statisztika (háromszög/mesh/anyag/textúra) a Garázsban.
- **LOD-stratégia:** a játékos autója teljes GLB; a 11 AI optimalizált
  beépített autó (nem 12×489k háromszög). Következő lépés: AI GLB-LOD
  egyszerűsített mesh-sel és közös textúra-atlasszal.

### Optimalizálás bekötés előtt (ajánlott, eszközök)

1. **Geometria:** `gltfpack -i model.glb -o model_opt.glb -cc` (meshopt
   tömörítés + egyszerűsítés), vagy Blender Decimate a rejtett/belső
   felületekre. Cél: játékos ≤ 250k, AI-LOD ≤ 40k háromszög.
   Megjegyzés: meshopt/Draco tömörítésű GLB-t a jelenlegi böngészős loader
   nem dekódol — vagy tömörítetlen export, vagy MeshoptDecoder/DRACOLoader
   bekötése a `lib/addons/`-ba (tervezett lépés a fájlok megérkezésekor).
2. **Textúrák:** 4096 → 2048 (játékos) / 1024 (AI), KTX2 (Basis) vagy WebP;
   normál/roughness térképek külön csatornába csomagolva (ORM).
3. **Anyagok:** 89 anyag → anyag-egyesítés (gltf-transform `dedup`/`prune`),
   azonos anyagú mesh-ek összevonása draw-call csökkentésre.
4. **Node-ok:** kerekek és kormány külön node maradjon (rig-map szerződés),
   minden más statikus rész összevonható.
5. **Ellenőrzés:** `scripts/verify_assets.py` + játékbeli statisztika +
   screenshot-regresszió (ITERATION_LOG.md).

Licenc: lásd ASSETS_LICENSES.md — CC BY-NC-SA modellek csak nem kereskedelmi
célra, szerzőmegjelöléssel.

## Pályarendszer

28 pálya adatvezérelten: a `tracks.json` (workspace/apex-assets/tracks/)
beágyazott másolata az index.html-ben (`TRACK_DB`). Kontrollpontok →
CatmullRom zárt spline, 0,45× játék-skála, szélesség/emelkedő/napszak az
adatból. Környezet: `environment`+`landmarks` vezérelt generátor
(város/kikötő/sivatag/természet) + pálya-specifikus landmarkok
(Monaco alagút/kaszinó, Vegas LED-gömb, Abu Dhabi hotel-ív, Baku várfal,
Singapore óriáskerék). Pályaváltáskor a környezet-csoport újraépül;
a fizika/AI/HUD/minimap az új spline-t használja.
