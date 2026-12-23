# Kármentés 13 – a Forma-autók

| Elem | Hely |
|---|---|
| Márkák eltávolítása, közös anyagok | `lib/forma.js`: `formaTisztit()` (betöltéskor, összevonás előtt), `formaVeg()` (az általános fényezés után) |
| Festendő anyag | `paint_forma`; a játékosé `applyTeamLivery()`, a mezőnyé `mezonyFestes()` |
| Egy textúrás modellek | `userData.vegyes`: csak a színes képpontok kapnak festést (`lib/livery.js`) |
| Gumifelirat | `kerekResz(group, .875)` |
| Belső nézet | `lib/cockpit.js`, `formula` ág |

Új Forma-modellnél a `FEST` táblába kell felvenni a karosszéria anyagnevét; a matrica, a gumi, a felni és a karbon név szerint ismerődik fel.

## Ismert hiányok
- Az autóválasztóban a modellek eredeti neve maradt.
- Néhány modellnél (RB16B, RB19, SF-23) a gumi nem külön alkatrész, ezért nincs rajta felirat.
- A GT-, hypercar-, NASCAR- és utcai modelleken még lehetnek valódi feliratok.
- A sebességet valódi videokártyán nem mértük.
