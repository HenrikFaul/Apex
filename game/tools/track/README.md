# tools/track — pályaeszközök (W05 sáv B)

Önálló Node `.mjs` eszközök a pályaadat-sémára (W05 4.1; típusok:
`src/sim/track/types.ts`). Nem importálnak `src/`-ből; a közös geometria- és
validáló-logika a `geometry.mjs` + `track-data.mjs` fájlokban van, így az
import, a validátor és a geometria-építő ugyanúgy mér.

## Parancsok

```sh
node tools/track/generate-control-tracks.mjs [--config params.json]
node tools/track/import-legacy.mjs
node tools/track/validate.mjs <azonosító> [...] | --all | --selftest
node tools/track/build-geometry.mjs <azonosító> [...] [--out <könyvtár>]
node tools/track/write-evidence.mjs
```

Javasolt `package.json` scriptek (sáv B nem módosítja a `package.json`-t,
a fő ügynök vezesse be):

```json
"track:generate-control": "node tools/track/generate-control-tracks.mjs",
"track:import-legacy": "node tools/track/import-legacy.mjs",
"track:validate": "node tools/track/validate.mjs",
"track:build": "node tools/track/build-geometry.mjs",
"track:evidence": "node tools/track/write-evidence.mjs"
```

## Adatkonvenciók

- Hossz méterben, szög fokban az adatfájlban; Y felfelé; `lateralM` pozitív =
  bal oldal; `bankDeg` pozitív = bal oldal magasabb; célvonal `s=0`, `s` a
  haladás irányában nő és körbefordul. Ezért az Apex Oval 9°-os befelé dőlése
  `bankDeg=-9` (bal kanyar, a belső/bal oldal alacsonyabb).
- `data/surfaces.json`: numerikus `surfaceId` (0 aszfalt, 1 rázókő, 2 fű,
  3 kavics, 4 beton, 5 festék, 6 homok — a 0–5 a `sim/track` enumja),
  száraz/nedves tapadási szorzó, gördülési ellenállás, durvaság, anyag-hivatkozás.
- Sémák: `schemas/track.schema.json`, `schemas/surfaces.schema.json`.
  A validátor a séma-jellegű ellenőrzéseket kézzel, nevezett szabályokkal
  végzi (nincs ajv-függőség); a szemantikai/geometriai szabályok a W05
  4.3/4.6/4.7 szerintiek.
- Extra mezők a `track.json`-ban (a séma megengedi, a futásidő figyelmen kívül
  hagyhatja): `meta.measuredLengthM/elevationKnown/bankKnown/generator`,
  `defaultSurfaceId`, `pitLane.route`, `racingLine.status`,
  `occupancy.gridCellM`, `measurementZones` (mérőpálya), kamera `kind`.
- `racingLine` egyelőre helykitöltő (`generatorVersion: placeholder-v0`,
  nulla oldaleltolás, üres sebességprofil) — T-W05-07 tölti ki.

## Mérési módszer és küszöbök (dokumentált, mert a számok módszerfüggők)

Centripetális Catmull–Rom, 2 m-es ívhossz-minták, irány ±4 m-es húrból,
`kappa = -d(phi)/ds` (pozitív = bal kanyar), `Rmin = 1/max|kappa|`.
Küszöbök: hossz-eltérés ≤2%, `Rmin ≥ 12 m`, szélesség 8–20 m, emelkedő ≤12%,
görbület-ugrás ≤0,02 /m két szomszédos 2 m-es minta között (a specifikáció
nem ad számot; ez a választott, indokolt küszöb), nincs be nem jelentett
önmetszés, egyszeres körüljárás, párhuzamos szakaszok távolsága >
szélességösszeg + 4 m (ív-távolság >60 m, közel párhuzamos irány
`|cos|>0,7`, 10 m-es mintázás). Kapuk 100–400 m-enként, szektor kapura esik,
rajthely ≥24, hosszában ≥8 m, célvonal mögött, pályán belül; boxutca be-/ki-
járata bejelentett falnyílásra esik.

Zóna-validálás alapszint (4.6): ha a pálya mellett `env.json` van
(`{placements:[{id,x,z,footprintWidthM,footprintDepthM,heightM,overTrack?,
collisionProxy?}]}`), az alaprajz körülírt körrel, a teljes nyomvonal minden
szakaszához mérve nem metszheti a foglalt zónát (úttest + kifutó + ≥2,0 m
biztonsági sáv); `overTrack` csak ≥6,0 m szabad magassággal és ütközési
proxyval. A 0,5 m-es rácsra sütés és pontos sokszög-metszés későbbi finomítás.

## Kontrollpályák (4.9)

- `apex-oval`: 2×800 m egyenes, 2×R180 m 9°-ban döntött kanyar (60 m-es
  dőlés-rámpákkal), 14 m szélesség, névleges 2730,97 m. Megjegyzés: a
  Catmull–Rom átmenetben a mért minimális sugár ~161 m (az ív proper része
  R180; a belépési/kilépési átmenet görbület-túllövése).
- `apex-test` (mérőpálya): 1 km-es egyenes (célvonalon átívelő), száraz/nedves
  sáv, szlalom 30 m-enként, rázókő-sáv, ~1,6 km technikai hurok R15 hajtűvel,
  sikánnal (R50) és R220 gyors ívvel. **Eltérés:** az R50/R150 „körpálya"
  egyetlen zárt hurokban nem lehet teljes kör önmetszés nélkül, ezért
  félkör-ívekként valósul meg; a szakaszok `measurementZones`-ban jelölve.

## Legacy-import (4.3)

Bemenet csak olvasva: `../../tracks/tracks.json`. A forrás **27 pályát**
tartalmaz (a specifikáció 31-et említ; hiányzót nem találunk ki). Lépték a
névleges hosszhoz (eltérés ≤2%); validálás a fenti küszöbökkel; jelentés:
`evidence/W05/legacy-import/report.json` + `summary.md`; PASS jelöltek fiktív
névvel `data/tracks/_candidates/` alatt. Automatikus javítás nincs. A
magasságprofil és dőlés a forrásban nincs (lapos/0° helykitöltő,
figyelmeztetéssel), a képarány a normalizált forrásból nem ellenőrizhető.

## Geometria v0 (4.5)

`build-geometry.mjs` kimenete `data/tracks/<id>/geometry.v0.json`:
**dokumentált köztes formátum, még nem GLB és nincs a W04 manifestben**
(nyitott integrációs pont). Úttest-szalag görbület szerint 1–2 m hosszirányú
és 6 kereszt-szegmenssel, rázókövek, kifutók, falak (boxnyílások kihagyva),
rajtvonal + rajthelyek; UV méterben, `uv2 = UV/50`; tri/draw jelentés a
kimenetben és a `stats` mezőben. A forrás `track.json` sha256-a a fejlécben.
