# Legacy-alapvonal mérése (tulajdonosi futtatás, W01-G5)

Állapot: **NOT RUN** — a mérést a tulaj D-REF gépén, valódi GPU-val kell
elvégezni. A sprint e kapuja addig HOLD, és a W20 nem indítható nélküle.
A jegyzőkönyv alapján a mérés kb. 30 perc.

## Előkészítés

1. Címke az auditált commitra (ha még nincs): `legacy-baseline-901104b`.
2. Nyisd meg a legacy játékot az éles címen vagy helyi statikus
   kiszolgálóról, az éles assetekkel. Ne módosíts legacy fájlt.
3. Böngésző: Chrome/Edge, teljes képernyő, alapértelmezett minőség,
   12 autós mezőny, alapértelmezett autó.

## Szcenáriók

Három pálya: egy nappali, egy éjszakai városi, egy vegyes. Pályánként öt
ismétlés, a medián számít:

- hideg betöltés a menüig (s)
- „Verseny" kattintás → visszaszámlálás kezdete (s)
- visszaszámlálás tényleges hossza (s)
- képkockaidő p50/p95/p99 egy teljes körön (ms)
- rajzolási hívások és háromszögek képkockánként
- JS heap a kör végén és öt újraindítás után (MB)
- konzolhibák száma

Segédszkript: illeszd be a `legacy-baseline-console.js` tartalmát a
böngésző konzoljába a menü betöltése után. A szkript csak olvas
(teljesítmény-interfészek és a legacy nyilvános hibakereső kampói),
semmit nem módosít. A kimenet JSON, másold a jegyzőkönyvbe.

## Arany-képek

Pályánként három rögzített helyzetből (rajtrács, egy kiemelt kanyar
bejárata, célegyenes), követő és belső nézetből: 3 pálya × 3 helyzet ×
2 nézet = 18 kép.

## Kimenet

- `game/evidence/W01/legacy-baseline/result.json` a bizonyíték-séma
  szerint (`status: PASS`, `profile: D-REF`, hardver és böngésző
  megjelölve, mérések és küszöbök kitöltve)
- a 18 arany-kép ugyanebbe a könyvtárba

Amíg a mérés nem futott le, a státusz NOT RUN marad — gépi futásból,
szoftveres megjelenítőn ez a kapu nem adható ki.
