# Valódi versenypályák

22 pálya valódi méretben: 21 valódi versenypálya a mért nyomvonalával, és a kitalált ROSSA Alpenring valódi alpesi terepen.

## Hogyan készül
1. `scripts/props/valos_palyak.py <f1-circuits mappa> <gyorsítótár> [pályák]`: letölti a domborzatot és a felszínborítást, elkészíti a 8 méterenkénti nyomvonalat magassággal, és a környék 20 méteres rácsát (`assets/tex/valos/<id>.bin`).
2. `scripts/props/valos_ossze.py <gyorsítótár>`: összerakja a `lib/valos-adat.js` fájlt.

3. `scripts/props/valos_hazak.py`: a valódi épületek, lelátók és utak (`assets/tex/valos/<id>-h.bin`).
4. `scripts/props/valos_modellek.py`: a jellegzetes helyek modelljei (`assets/props/uj/v_*.glb`).

Le Mans, a Nordschleife és Daytona vonala a `scripts/props/valos_osm.json` fájlban van. Az Alpenring vonala a `valos_palyak.py` elején, az `ALPEN` listában szerkeszthető.

## A játékban
- `lib/valos.js`: a pályák bekötése, talajmagasság, erdő-, víz- és településhelyek, a terep felépítése, Suzuka hídja.
- `index.html`: `valosPalyak(...)` köti be a nyomvonalakat; a `valosVan()` ágak a mért környezetet használják. A többi pályát ez nem érinti.
- `lib/valos-hazak.js`: a valódi épületek, lelátók, boxutcák és belső utak. `lib/valos-buko.js`: kavicságyak, aszfaltos kifutók, kijjebb tett korlát; a helyük a kanyarívből, a szélességük az érkezési sebességből számított.
- `lib/valos-disz.js`: pályánkénti látványosságok névsora; a jellegzetes helyek a `lib/valos-europa.js` fájlban vannak.
- `lib/looks.js`: pályánként a hangulat, a fák, a házak; `varos:[legkisebb, legnagyobb]` a távolabbi házak magassága méterben.

## Ellenőrzés
- `node scripts/ellenor/palyavonal.mjs --forras <f1-circuits mappa>`: a vonal, a hossz, a menetirány és a rajt mérése; hibánál a kilépési kód 1. Forrás nélkül az F1-pályáknak csak a hosszát méri.
- `node scripts/kezdolap_palyak.mjs`: új vagy módosított vonal után a kezdőoldal rajzait is frissíteni kell; az `--ellenor` jelzi, ha elmaradt.

## Pontosság
- A hosszok 0,5%-on belül egyeznek a hivatalos adattal, Interlagos (-0,66%) és Mexikóváros (-0,62%) kivételével.
- A domborzat felbontása 10–30 méter: a kis buckák, rézsűk hiányozhatnak.
- Az út szélessége pályánként egy érték, a rázókövek általánosak.
- A bukóterek számítottak, nem a térképről valók: a helyük nagyjából egyezik, a méretük eltérhet a valóditól.
- Az épületek és lelátók helye és alaprajza valódi. A magasságuk ott valódi, ahol a térkép tudja, máshol becsült; a homlokzatuk a játéké.
- A fák nem egyenként mértek: a helyük a valódi erdőket követi.

## Források
Az ASSETS_LICENSES.md „Valódi versenypályák” fejezetében és a játék LICENCEK lapján.
