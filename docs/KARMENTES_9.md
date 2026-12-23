# Kármentés 9 – fények, vetítés, viharos ég

| Elem | Hely |
|---|---|
| Vörös lámpafény az úton, utcai fény a festésen, díszfény a házakon | `lib/feny.js` |
| Sziklavetítés, izzó gyűrű, LED-felüljáró | `lib/vetites.js`; helyük Qiddiyán: `felulLED()` hívásai |
| Égboltok: `varosi`, `viharkek`, `kekora`, `attoro`, `rozsa` | `lib/looks.js` `SKIES` |
| Nyirkos aszfalt száraz futamon | `nyirkos:1` a pálya sorában (`lib/looks.js`) |
| Sötét éjszakai aszfalt | `AsphaltWetDry.apply()`, csak `street` pályán |
| Vizes tükröződés | `updateReflection()` |
| Amit a távolság nem rejthet el | `perf29RegisterChunk()` és `_LOD2_PROTECT` |

## Ismert hiányok
- A sebességet valódi videokártyán még nem mértük.
