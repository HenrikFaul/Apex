# Valódi versenypályák

22 pálya valódi méretben: 21 valódi versenypálya a mért nyomvonalával, és a kitalált APEX Alpenring valódi alpesi terepen.

## Hogyan készül
1. `scripts/props/valos_palyak.py <f1-circuits mappa> <gyorsítótár> [pályák]`: letölti a domborzatot és a felszínborítást, elkészíti a 8 méterenkénti nyomvonalat magassággal, és a környék 20 méteres rácsát (`assets/tex/valos/<id>.bin`).
2. `scripts/props/valos_ossze.py <gyorsítótár>`: összerakja a `lib/valos-adat.js` fájlt.

Le Mans, a Nordschleife és Daytona vonala a `scripts/props/valos_osm.json` fájlban van. Az Alpenring vonala a `valos_palyak.py` elején, az `ALPEN` listában szerkeszthető.

## A játékban
- `lib/valos.js`: a pályák bekötése, talajmagasság, erdő-, víz- és településhelyek, a terep felépítése, Suzuka hídja.
- `index.html`: `valosPalyak(...)` köti be a nyomvonalakat; a `valosVan()` ágak a mért környezetet használják. A többi pályát ez nem érinti.
- `lib/looks.js`: pályánként a hangulat, a fák, a házak; `varos:[legkisebb, legnagyobb]` a távolabbi házak magassága méterben.

## Pontosság
- A hosszok 0,5%-on belül egyeznek a hivatalos adattal.
- A domborzat felbontása 10–30 méter: a kis buckák, rézsűk hiányozhatnak.
- Az út szélessége pályánként egy érték, a rázókövek és bukóterek általánosak.
- A házak, lelátók és fák nem egyenként mért épületek: a helyük a valódi borítást követi, a formájuk a játéké.

## Források
Az ASSETS_LICENSES.md „Valódi versenypályák” fejezetében és a játék LICENCEK lapján.
