# Saját modellek a webes játékhoz (átadó ág)

Ez az ág csak átadásra való, nem kell beolvasztani. A kiválasztott fájlokat így lehet áthozni egy munkaágra:

```bash
git fetch origin claude/web-modellek
git checkout origin/claude/web-modellek -- modellek/palyaelem/betonfal.glb
```

- 43 modell, mindegyikhez közeli (`nev.glb`) és távoli (`nev_lod1.glb`) változat; összesen 86 fájl, kb. 60 MB.
- Mind saját készítésű: a projekt tulajdonosa engedélyezte a nyilvános játékban való használatot. Szerzőt feltüntetni nem kell.
- `modellek/jegyzek.json`: háromszögszám, befoglaló méret, anyagnevek, csomópontok, a lámpák helye és fényárama, mire való.

## Beépítés

- **Betöltés:** `GLTFLoader` + `MeshoptDecoder` (a játékban már megvan). A képek WebP-ek.
- **Tengelyek:** méter; +Y fel, −Z előre, +X jobbra; az origó a talajon, középen.
- **Autók:** `body`, `glass`, `interior`, `Wheel_FL/FR/RL/RR` (a forgástengely X), `SteeringWheel` (a saját Z tengelye körül forog), `Caliper_*`, `Cam_Cockpit`. A `paint` anyag színtextúra nélküli, ezért átszínezhető; a csíkok `paint_2` és `paint_3`; a lámpák `light_front` és `light_rear`.
- **Éjszaka és nappal:** az emissive képben az ablakok és a homlokzatra eső lámpafény is benne van. Nappali pályán `emissiveIntensity = 0`.
- **Irányok:** a három palota és a téglaraktár főhomlokzata +X felé néz. A `henris/torony` és a `henris/emblema_aries` közös origójú: ugyanoda kell tenni őket.

## Ismert gyengék

- `fa_tavoli_a`, `fa_tavoli_b`, `bokorsor`: 25 méteren belül lapszerűek; közelre a platán és a díszfa való.
- A paloták és a téglaraktár kb. 5 méteren belül életlenek, a torony a talpánál is.
- A `fuggohid_lod1` 23 600 háromszög, mert ennél kevesebbel eltűntek a láncok.
- A fájlokat a játék three.js-ével beolvasva ellenőriztük; magában a játékban még nem.
