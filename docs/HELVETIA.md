# Grand Prix Helvetia — Grindelwald → Luzern

A valódi, mintegy 120 km-es útvonal rövidített változata: 25,6 km-es zárt kör, amely a nevezetes helyeket sorrendben fűzi fel. A Luzern és Grindelwald közötti visszavezető szakasz (Pilatus-szurdok) kitalált összekötő.

| Szakasz | Méter (0 = luzerni célvonal) |
|---|---|
| Pilatus-szurdok | 764–1234 |
| Grindelwald, rajt | 3116 |
| Lauterbrunnen, Staubbach-vízesés | 6010 |
| Interlaken, Iseltwald, Brienz | 8344, 9590, 10510 |
| Brünig-hágó | 12892 |
| Lungern, Sarnen, Stansstad | 14780, 15880, 16832 |
| Bürgenstock | 19170 |
| Hergiswil, tóparti galéria | 21645, 22253 |
| Museggmauer, Seebrücke, Kapellbrücke | 23321, 24127, 24683 |

## Eltolt rajt
A pálya leírásában a `rajt` mező mondja meg, hol áll a rajtrács. A kör továbbra is a 0 méternél, Luzernben zárul. Ahol nincs `rajt`, ott minden a régi.

## Úton
- A vízesésnél 26 m-en belül szinte teljesen vizes az út, 78 m-ig fokozatosan szárad; a tapadás legfeljebb 16%-kal kisebb.
- A sárga festett átkelőkön 5%-kal kisebb a tapadás.
- A galériában, a szurdokban és Luzern házai között erősebb a visszhang.
- A magasabb szakaszokon ritkább a levegő, ugyanazzal a képlettel, mint a Dolomitokon.

## Fájlok
- `lib/helvetia-palya.js` — generált pályaadatok (`scripts/props/helvetia_palya_ki.py`)
- `lib/helvetia.js` — környezet, nedvesség, fények
- `lib/helvetia-to.js` — tavak, vízesés, gőzhajók
- `lib/helvetia-falu.js` — épületek, korlátok, nézők, zászlók
- `assets/tex/helvetia.bin` — domborzat (`helvetia_terep.py`)
- `assets/props/uj/d_h_hv_*.bin` — hegyek (`helvetia_hegyek.py`)
- `assets/props/uj/h_*.glb` — modellek (`helvetia_modellek.py`)

A domborzat, az erdő és a fények a Dolomitok függvényeit használják. Az ottani új kapcsolók alapértéke a korábbi viselkedés.

## Újragyártás
`helvetia_utvonal.py` → `helvetia_palya_ki.py` → `helvetia_terep.py` → `helvetia_hegyek.py` és `helvetia_modellek.py`, mindegyik a munkamappával mint első paraméterrel (a modelleknél a kimeneti mappával).

## Svájci arculat (2. kör)
- `lib/helvetia-elet.js`: hegyi vasút (`VONAL` tábla), siklóernyősök, virágok, kürtösök, túratáblák, platánsor.
- `scripts/props/helvetia_fak.py` → `h_lomb.bin`, `h-lomb-ag.webp`, `h-lomb-fa.webp`; a fák arányát a `T.lomb(x,z)` adja, e nélkül az erdő a Dolomitoké marad.
- `DU.uSv` (a `fenyvaltas` `sv` értéke): svájci kőzet, hó és kaszáló; 0 = dolomit.
- `helvetia_modellek.py`: `villa_bern`, `vonat_m`, `vonat_k`, `kurtos`.
