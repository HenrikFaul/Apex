# Gran Premio delle Dolomiti

22,5 km-es hegyi országút egy körben: Cortina – Cinque Torri – Falzarego – Valparola – Badia – Corvara – Gardena – Sella – Pordoi – Arabba – Colle Santa Lucia – Giau – Pocol – Cortina. A magasságok a valódi hágókhoz igazodnak (1224–2240 m), a távolságok tömörítettek.

## Fájlok
- `lib/dolomiti-palya.js` – nyomvonal, helyek, szakaszok (készíti: `scripts/props/dolomiti_utvonal.py`, `dolomiti_palya_ki.py`)
- `lib/dolomiti.js` – összeállítás, domborzat, napszak (`fenyvaltas`), levegősűrűség
- `lib/dolomiti-hegyek.js`, `lib/dolomiti-kozos.js` – hegyek és a kőzet anyaga (`dolomiti_hegyek.py`)
- `lib/dolomiti-fak.js` – vörösfenyők, lucok, sziklatömbök, fű (`dolomiti_fak.py`)
- `lib/dolomiti-falu.js` – falvak, hágóházak, erőd, kastély, templomok, felvonók, tó, korlátok, táblák, nézők, állatok (`dolomiti_modellek.py`)
- `lib/dolomiti-cel.js` – az esti befutó: fénygömbök, tükörképek az úton, fényfüzérek, zászlók; `celNedv` a látszólagos nedvesség (`viz`), a tapadás csak a `ned` értéktől függ

## Működés
- `tervez()` a domborzat előtt fut: kijelöli az épületek helyét, és sík helyet kér nekik (`T.sik`).
- Napszak: Cortinában délelőtt, a hágókon dél, Colle után alkony. A Giaunál a sziklák vörösen izzanak (`DU.uAlk`), a házakban fény gyúl, a célnál piros-zöld füst. A második égkép (`uPhoto2`) átúszással jön be; pályaváltáskor `dolomitiVege()` mindent visszaállít.
- Magasság: ritkább levegőben kisebb a leszorítóerő, a légellenállás és a motorerő (`APEX_PHYS.setSuru`); más pályán az érték 1.
- Olvadékvíz: a hágók árnyékos szakaszai nedvesek.
- Önálló, elmozgatott hálót csoportban kell a látótáv-szűrőbe adni (`egyedul`), különben a kamera-vágás eltünteti.

## Modellek újrasütése
`python scripts/props/dolomiti_modellek.py assets/props/uj [név…]`; `GYORS=1` félfelbontás, `TAVOL=1` csak a távoli változat.

Hegyek: `python scripts/props/dolomiti_hegyek.py <munkamappa> [név…]` (előtte `dolomiti_utvonal.py`, `dolomiti_terep.py`). A formát a `dolomiti_erozio.py` faragja (numba kell hozzá); a Cinque Torri a régi, torony alapú módszerrel készül.

## Tudnivalók
- Felhőpárák: `felhok()` a `dolomiti-hegyek.js`-ben; a háló nevében szerepelnie kell a `cloud` szónak, különben a távolsági szűrő elrejti.
- Parkolók: `T.parkol` a `tervez()`-ben; a helyük sík és kavicsos. A `d_auto` fehérre van sütve, a színét példányonként kapja.
- Felvonók: `vonal()`; a `stats.dolomiti.kotel` a kötelek legkisebb magassága az út fölött (99 = nem keresztez utat). A kabin 5–6,5 m-rel lóg a kötél alatt.
