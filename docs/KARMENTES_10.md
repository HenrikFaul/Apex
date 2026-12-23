# Kármentés 10 – nappali pályák

| Elem | Hely |
|---|---|
| Fű, kavics, fűcsomó, lombárnyék, füstkép | `lib/nappal.js` |
| Füves kifutó anyaga | `fuMat`, ha a pálya `runoff` értéke `grass` |
| Fűcsomók kiosztása | `buildFucsomok()` |
| Reklámfal helye és színei | `szalagTerv()`; a színek a pálya `trim` és `kerb` értékéből jönnek |
| Álló nézők | `buildSajat()`, `st.nezok` |
| Kivetítők | `bigScreen()`, `signsLedScreen` |

## Ismert hiányok
- A sebességet valódi videokártyán még nem mértük.
- A 250 méternél távolabbi kivetítők képe a gyorsítás miatt sötét.
