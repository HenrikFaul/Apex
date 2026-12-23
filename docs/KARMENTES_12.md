# Kármentés 12 – az autók közelről

| Elem | Hely |
|---|---|
| Nappali lakktükröződés | `lib/feny.js`: `FENYEZES`, `EG`, `egFrissit()` (képkockánként az `updateReflection()` hívja) |
| Gumifelirat, izzó féktárcsa | `lib/kerek.js`: `kerekResz()`, `kerekFrissit()`; csak a `SAJAT` autókon |
| Autó és út magassága | `AUTO_EMEL` az `index.html`-ben |
| Talajárnyék | `shadowTex`, `placeContact()` |
| Belső nézet | `lib/cockpit.js`, zárt autó ága |

- Az út felszíne 2–6 cm-rel a pályavonal fölött van. Az autók képe ezért `AUTO_EMEL`-lel feljebb kerül; a fizika nem változott.
- A gumifelirat a kerék valódi oldalprofiljához simul, ezért új saját autónál sem kell kézzel igazítani.

## Ismert hiányok
- A nyitott (formula) autók belső nézete ebben a körben nem változott.
- A nem saját modellek kerekei az eredeti felirattal maradtak.
- A sebességet valódi videokártyán nem mértük.
