# render/camera — kamera-rendszer invariánsokkal (W08)

Követő / belső / motorháztető / tető / szabad kamera, döntési sorrenden
alapuló tartalék-stratégiával és futásidejű invariáns-őrrel
(QG-STAB-03: külső állványnál a kamera ≥ 0,30 m-re minden opak
ütközőtől, és nincs a saját autó tiltott térfogatában).

- A kamera a megjelenítési időben él, a szimulációba nem ír; a
  `sim`-ből csak típust importál.
- Helyzet-interpoláció állványváltáskor nincs (vágás/elhalványítás),
  láthatóság render-réteg maszkokkal, név szerinti keresés nélkül.
- Beállítások: `data/cameras/default.json` (séma:
  `schemas/cameras.schema.json`), mintaautó-horgonyok:
  `data/cameras/sample-car-anchors.json`.
- Bekötés (koordinátor/`game` réteg): nézet töltése interpolált
  pillanatképből, ütközők W05 proxykból (`wallsFromBoundaries`),
  dinamikus OBB-k a többi autóra, póz + réteg-maszk a renderernek,
  `fadeAlpha01` overlay, statisztika a `stats.json`-ba.
- Bizonyíték: `evidence/W08/` (HOLD: D-REF/GPU kapuk NOT RUN).
