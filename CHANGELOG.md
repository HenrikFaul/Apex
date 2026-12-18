# CHANGELOG — APEX MOTORSPORT SIMULATION

## 2026-12-18 — Baked kerekek, síktükrözés, Neon City, telemetria

- 6 baked F1 modell (SF71H, R.S.18, Audi R26, Cadillac MAC-26,
  SF-26, RB22) kerekei geometria alapján szétválasztva: forognak
  és az elsők kormányoznak, játékosnál és AI LOD mezőnynél is.
- Nedves síktükrözés esős/éjszakai pályán (planar reflector
  512×256, FPS-őrrel kapcsolható), AI fénycsíkok.
- Új pálya: Neon City (29 pálya összesen) neonfeliratokkal,
  cseresznyefákkal, sárkány-kapuval; Singapore/Baku/Monaco/
  Vegas/Hungaroring sűrítés, kemping-sátrak természeti pályákon.
- Telemetria-HUD: G-load, fékhő, futómű-út, szektoridők (T gomb).
- Műhely/Futómű és Kormány-beállítás képernyők működő csúszkákkal.
- Fékfüst, kipufogó-láng, AI rázókő-szikra, szorosabb AI-csaták.
- Éjszakai világítás finomítva (ablak-emissive, bloom, exposure).

## 2026-12-18 — F1 GLB modellek

- 10 valódi F1 modell a Garázsban (Ferrari SF71H/SF-26/F60, Red Bull
  RB16B/RB22, Audi R26, Cadillac MAC-26, Renault R.S.18, McLaren
  MP4/23, Minardi PS01), optimalizálva: 2,7–4,7 MB, Meshopt + WebP.
- AI mezőny LOD változatokkal, töltőképernyő, modellenkénti cockpit.
- Chunk-manifest hosztoláshoz (80 KB-os darabok + sha256).
- Licenc ismeretlen — csak nem kereskedelmi használat, lásd Kreditek.

## 2026-12-18 — Első játszható böngészős kiadás

- Főmenü, garázs/setup, pilótaprofil, irányítás képernyők a jóváhagyott
  látványtervekkel (VELTRA R9 GT3, GT3 chase, Formula cockpit, Hypercar box).
- 3 autóosztály (Formula Apex V24, VELTRA R9 GT3, Hypercar Vesper),
  3 időjárás (aranyóra / esős felszáradó / éjszakai endurance).
- Three.js 0.160 lokálisan (`lib/`, importmap) — offline működés böngészőben
  és Android WebView-ban; ACES tone mapping, UnrealBloom, árnyékok,
  égbolt-shader, köd, eső/vízpermet/szikra/por részecskék, izzó féktárcsa.
- 12 autós mezőny (11 AI), rajt-visszaszámlálás, kör/szektor/delta,
  időmérő torony, minimap, team rádió, DRS/ERS, drift, sérülés, gumikopás.
- Boxkiállás (B) referencia-stílusú képernyővel és valós állóidővel.
- Engineering Labs telemetria szünetben + CSV export.
- Külső GLB betöltés a Garázsban `vehicle_rig_map.json` szerződéssel,
  explicit `MISSING_ASSET_ERROR` hibakezeléssel (nincs néma fallback).
- `scripts/verify_assets.py` asset-auditor + `asset_audit_report.json`.
- Érintővezérlés, teljes képernyő/landscape kérés, FPS-alapú minőség-őr.
- Tesztelve headless Chromiumban (SwiftShader): menü/garázs/profil/eső/box
  screenshotok, fizika-szimuláció (kör teljesítés, AI tempó), konzolhiba nélkül.
  Javítva teszt közben: NaN HUD-értékek, fekete composer-kép (UnsignedByte RT),
  tükrözött táblák, kamera terep alá kerülése, AI tempó/gumikopás egyensúly.

## 2026-12-18 — Iteráció 1: látványugrás + cockpit + GLB-pipeline

Részletek és mérések: ITERATION_LOG.md. Főbb pontok:

- Részletes autók (szárny/rajtszám/splitter/canard/diffúzor/tükör/LED/
  rács/karbon/kerékjárat), egyedi AI livery-k, játékos GT3 arany felni.
- Cockpit-belsőtér: bukókeret, műszerfal-kijelző, gombos kormány kesztyűs
  kezekkel, tükrök, animált ablaktörlő, esőcseppek a szélvédőn.
- Pálya: kopott aszfalt, rajtvonal/rajtkockák/boxfestés, dupla korlát,
  drótkerítés, féktávtáblák, lelátó zászlókkal, boxépület garázsajtókkal,
  irányítótorony, hegygerinc-sziluettek, rétegelt erdő.
- Nedves tükröződés-érzet, féklámpa-fénycsíkok, sűrűbb spray, reflektor-kúpok.
- Játékélmény: analóg pedálok, AI rajtreakció/gumiszalag, szélzaj, HUD gap-ek
  és pozícióváltozás, utolsó kör/legjobb kör jelzés, konfetti dobogónál.
- Nagy GLB (35–90 MB) betöltés töltőképernyővel, auto-orientáció/skálázás,
  kerék-pivotok, anyagfinomítás, statisztika, szerző/licenc → Kreditek
  képernyő, ASSETS_LICENSES.md, szintetikus GLB loader-teszt.

## 2026-12-18 — Iteráció 2: 28 pálya (F1 + Le Mans + Daytona + Nordschleife)

- Adatvezérelt pályarendszer tracks.json alapján, pályaválasztó képernyő.
- Kiemelt pályák landmarkokkal: Monaco (alagút, kikötő, kaszinó), Las Vegas
  (éjszakai neon, LED-gömb), Abu Dhabi (hotel-ív, kikötő), Singapore
  (óriáskerék), Baku (várfal), Hungaroring (dombos erdő).
- Városi/sivatagi/kikötői környezet-generátor világító ablakokkal és
  neonfeliratokkal (saját márkák).
