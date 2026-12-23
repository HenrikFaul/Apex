# Kármentés 7 – a tulaj modelljei, Budapest, élő városok

## Mi hol van
| Elem | Hely | Kapcsoló a `lib/looks.js`-ben |
|---|---|---|
| Saját modellek betöltése, sorolása, közeli/távoli csere | `lib/modell.js`, `assets/props/uj/*.glb` | pályánként a `trackModels()` válogatja (`index.html`) |
| Zászlók, kordonok, bóják, 3D-fák, ipari udvar | `buildSajat()` | `kerti` (fák), `nincsIpar` |
| Budapest, Duna-part | `lib/duna.js`, `planDuna()` | `duna`, `platan`, `autumn` |
| Díszes háztömbök (art deco, paloták) | `lib/street.js` `blockMesh`, `scripts/props/deco.py`, `palota.py` | `street.block` |
| Palánkok, tűzijáték, lézerek | `lib/show.js` | `wall`, `show` |
| Fényfüzéres pálmák | `lib/street.js` `fairyLights` | `fairy` |

A modellek a `claude/web-modellek` ágról valók; új elem onnan: `git checkout origin/claude/web-modellek -- modellek/…`, majd másolás az `assets/props/uj` mappába.

## Ellenőrzés
- Mind a 32 pálya felépül, konzolhiba nélkül.
- Két-két kör „emberi” vezetővel: Budapest, Miami, Monza; falérintés nélkül.
- Öt pálya egymás után, versenyindítással.

## Mérés (alacsony minőség, 6 pályapont, a 6. kör utáni élő változathoz képest)
| Pálya | Rajzolási hívás előtte → utána | Ezer háromszög előtte → utána |
|---|---|---|
| Monaco | 138–499 → 156–551 | 340–752 → 509–1255 |
| Monza | 104–446 → 118–477 | 206–954 → 329–1057 |
| Szingapúr | 189–542 → 225–570 | 402–970 → 602–1083 |
| Miami | 183–471 → 196–484 | 387–672 → 500–931 |
| Budapest (új) | 186–558 | 911–2031 |

A látvány tehát drágább lett: Monacóban kb. másfélszeres a rajzolt háromszög, Budapest a legnehezebb pálya.

Az induló letöltés 13,8 → 14,2 MB; egy pálya a saját modelljeit az első megnyitáskor tölti le.
Képkockasebességet nem mértünk: a gépben nincs videokártya.

## Ismert hiányok
- A modellcsomag autói csak parkolnak, az ellenfelek a régi autómodelleket használják.
- A rajtkapu, a betonfal és a daru egy része még nincs beépítve.
- A paloták öt méteren belül életlenek; az üzletek belseje kép.
- Szingapúr három tornyos szállodája hiányzik, Miami kikötője szerény.
- A rajttáblások álló képkártyák, csapatruhában.
