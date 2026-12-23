# Kármentés 11 – fekete ablakok, szurkolói falvak

| Elem | Hely |
|---|---|
| Képpontvédelem (NaN, végtelen) | `lib/epszin.js`; bekötés: `setupComposer()` → `epBloom()` |
| Szurkolói falvak | `szurkoloiFalvak()` |
| Zászlók helye | `buildSajat()`, `szabad()` |
| Kivetítők | `bigScreen()`, `signsLedScreen` |

## A fekete téglalap oka
A fényragyogás több lépésben elmossa a képet. Ha egyetlen képpont értéke nem szám, az elmosás az egész környezetét azzá teszi, és egyenes szélű fekete téglalap lesz belőle.
Az ellenőrzés: egy szándékosan hibás folt a képen. A régi változat teljesen elsötétül, az új nem, `low`, `auto` és `high` minőségen sem.

Az árnyalókban `pow()` alapja sosem lehet negatív: `max(x,0.)` vagy szorzás kell.

## Ismert hiányok
- A hibás képpontot adó eredeti anyagot szoftveres kirajzolással nem tudtuk előidézni; a gyanús képleteket javítottuk, a védelem pedig minden forrást megfog.
- A sebességet valódi videokártyán még nem mértük.
