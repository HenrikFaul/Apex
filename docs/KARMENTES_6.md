# Kármentés 6 – látvány a mintaképek szerint

## Mi hol van
| Elem | Hely | Kapcsoló a `lib/looks.js`-ben |
|---|---|---|
| Csapatfestés, rajttáblások | `lib/livery.js`, `lib/livery-cars.js`, `assets/team/` | minden pályán |
| Üzletsor, neon, lámpaudvar, fénytócsa, szirom | `lib/street.js` | `street`, `neon`, `petals` |
| Sárkány, gyűrű, szikla, hullámvasút, stadion, szuperfa | `lib/props.js` (`loadWonder`), `assets/props/wonder*` | `wonder` |
| Hó a fákon, talajon, kellékeken | `propU.snow` | havas időnél |

Az üzletsor kerül le először, a többi ház utána, hogy ne foglalják el egymás helyét.

## Mérés (alacsony minőség, 6 pályapont, a 5. kör utáni élő változathoz képest)
| Pálya | Rajzolási hívás előtte → utána | Ezer háromszög előtte → utána |
|---|---|---|
| Szingapúr | 200–535 → 192–542 | 443–917 → 410–970 |
| Neon City | 210–515 → 178–502 | 701–1057 → 497–881 |
| Suzuka | 146–524 → 149–530 | 413–1024 → 409–1022 |
| Qiddiya | 202–248 → 177–236 | 352–466 → 546–708 |

Az induló letöltés 12,9 → 13,8 MB. Képkockasebességet nem mértünk: a gépben nincs videokártya.

## Ismert hiányok
- A rajttáblások álló képkártyák, nem mozognak; a mintakép fehérneműs öltözéke helyett csapatruhában vannak.
- Az üzletek belseje kép, a sárkány nem mozog.
- Az autófestés vetített: a hátsó lökhárító résein a minta megtörhet.
- 10 modell egyetlen anyagból áll (pl. `redbull-rb19`, `ferrari-sf23`): ezeken az eredeti festés marad. A többi autó közül hármat néztünk meg képen, a Porschén kívül.
