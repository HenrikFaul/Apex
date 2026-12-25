# Grande Prêmio do Rio — Circuito Carioca

73,05 km-es körpálya Rio de Janeiro valódi utcáin: Copacabanáról a tengerparton, a Tijuca esőerdején és a belvároson át vissza Copacabanára. A nyomvonal valódi úttengelyekből készült, a domborzat valós magassági adatból.

| Szakasz | Méter |
|---|---|
| Avenida Atlântica, Copacabana: rajt, a Cukorsüveg szemben | 0 |
| Ipanema, Leblon: strand, a Dois Irmãos szemben | 5698–7922 |
| Avenida Niemeyer, Vidigal | 9470–10432 |
| São Conrado, Joá: sziklafal, alagutak, viadukt | 13444–18918 |
| Zuzu Angel-alagút, Jardim Botânico | 24650–28984 |
| Dona Castorina, Vista Chinesa pagodája | 31206–34328 |
| Alto da Boa Vista, Cascatinha-vízesés | 39236–40705 |
| Paineiras: a Megváltó szobra | 46000–50600 |
| Santa Teresa, Lapa-vízvezeték a sárga villamossal | 54620–57334 |
| Centro, Praça Mauá, falfestmények, fehér múzeum | 58674–59952 |
| Avenida Presidente Vargas, Sambódromo | 61622–63158 |
| Santa Bárbara-alagút, Flamengo, Botafogo-öböl | 64070–68526 |
| Copacabana: cél | 73047 |

## Eltérések a leírástól
- A Cascatinha bekötőútja és a Joaquim Murtinho zsákutcája kimaradt, mert oda-vissza ugyanazon az úton kellett volna fordulni. A vízesés ezért a főút mellett, a 40 705. méternél áll.
- A Cukorsüveg és a Dois Irmãos magasabb a valóságosnál, hogy a vezetőülésből is olyan hatalmas legyen, mint élőben. A Corcovado csúcsa 640 m-en áll (a valóságban 710), hogy a szobor a Paineiras úton is beleférjen a képbe; a szobor nagyobb az igazinál, és 900 m-nél messzebbről nézve enyhén tovább nő. A fehér múzeum a Rio Branco sugárút tengelyében áll.
- A kijelölt kilátásoknál (`T.kilat`) a fák bokorrá zsugorodnak, így semmi nem takarja a látványt.

## Napszak, idő, tapadás
Aranyló időjárásban egy kör egy nap: délelőtt a strandokon, délután az esőerdőben, naplemente a belvárosban, éjszaka a Sambódromóban, hajnal a Botafogo-öbölnél és a célban (`napUt`, valódi égtájakkal). A levegő 46 °C-ról 25 °C-ra hűl. Nedves az út a Cascatinhánál, a Sambódromóban és a célnál (`rioNed`); a strandnál felhordott homok csökkenti a tapadást (`rioTapadas`).

## Fájlok
- `lib/rio-palya.js` — generált nyomvonal és szakaszhatárok
- `lib/rio.js` — felépítés, napszak, nedvesség, tapadás
- `lib/rio-ut.js`, `lib/rio-viz.js`, `lib/rio-varos.js`, `lib/rio-fak.js`, `lib/rio-falu.js`, `lib/rio-legkor.js` — út és korlát, tenger, házak, növényzet, nevezetes helyek, füst és madarak
- `assets/tex/rio.bin` domborzat, `rio-haz.bin` házak, `assets/props/uj/r_*` modellek
- `scripts/props/rio_*.py`, `scripts/rio_hangok.py` — az adatok, modellek és a szambadob-hurok előállítása (Blender, illetve saját szintézis)

## Források
Úthálózat és épületek: Overture Maps Foundation, © OpenStreetMap contributors (ODbL). Domborzat: Copernicus DEM GLO-30, © DLR e.V. 2010–2014 és © Airbus Defence and Space GmbH 2014–2018, az Európai Unió és az ESA biztosításában. A táblákon kitalált márkák szerepelnek.
