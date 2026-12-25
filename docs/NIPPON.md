# Grand Prix Nippon — Fudzsi → Hakone Turnpike → Tokió

A 224 km-es japán útvonal rövidített változata: 28,6 km-es nyílt pálya rajttól célig, a nevezetes helyeket sorrendben fűzi fel. A nyomvonal kézzel készült, nem felmérés: a helyek sorrendje, egymáshoz mért iránya és magassága követi a valóságot. A Turnpike az Asi-tó elé került, hogy az alagút végén a Fudzsi álljon.

| Szakasz | Méter |
|---|---|
| Fujiyoshida: rajt, pagoda, Fudzsi szemben | 300–2400 |
| Hakone Turnpike, cseresznyefa-alagút | 5022–6626 |
| Asi-tó, álló szamuráj (35 m), vízi torii | 7290–9810 |
| Hakone-szentély hágója, térdelő szamuráj (30 m) | 12192 |
| Hakone Turnpike, őszi szerpentin (hét hajtű) | 12708–14084 |
| Yokohama Bay Bridge | 18288–19140 |
| Wangan-autópálya | 19716 |
| Rainbow Bridge | 22376–23070 |
| Sindzsuku, Sibuja | 24516–25666 |
| Aszakusza, sárkányünnep | 26174–26840 |
| Cél | 28318 |

## Napszak és idő
Aranyló időjárásban a kör egy teljes nap: rózsás reggel, tiszta délelőtt, ködös hágó, bíbor naplemente a Bay Bridge-nél, a Wangan végétől éjszaka. A nap közben keletről nyugatra vándorol (`napUt`). Az éjszakát a `fenyvaltas` új `ejj` értéke adja, a tűzijáték felvillanását a `villan`; mindkettő nélkül a többi pálya változatlan. Sindzsukuban eső esik.

## Úton
- Tapadás: legfeljebb 14%-kal kisebb a neonkanyon vizes útján, a festett átkelőkön további 7%-kal.
- A cseresznyefa-alagútban, a házak között és Aszakuszában erősebb a visszhang.
- A fenéklemez nagy tempónál szikrát húz (`gardaAll.szik`); a hiánya a többi pályán a régi viselkedést adja. A `T.suru` sűrű, útig érő erdőt, a `T.lombszin` saját lombszínt ad (a negatív kék az átfestést jelzi); ezek nélkül a többi pálya erdeje változatlan. A távoli fák alkonyi színe a `faTon` értékből jön (alap: 1,1,1).
- Aszakuszában dobkar, a Rainbow Bridge-nél és a célnál távoli tűzijáték szól (`scripts/nippon_hangok.py`, saját szintézis).

## Fájlok
- `lib/nippon-palya.js` — generált pályaadatok, tavak, szakaszok
- `lib/nippon.js` — környezet, napszak, nedvesség
- `lib/nippon-viz.js` — Asi-tó a Fudzsi tükörképével, Tokiói-öböl
- `lib/nippon-fak.js` — cseresznyefák, japán fenyők, hulló szirmok az autó örvényében
- `lib/nippon-falu.js` — épületek, szobrok, korlátok, nézők, átkelők
- `lib/nippon-varos.js` — hidak, felhőkarcolók, neonfeliratok, lampionok
- `lib/nippon-hanabi.js` — tűzijáték fénycsíkokból, füst, a város fénypárája az égen
- `lib/nippon-hakone.js` — az őszi szerpentin: juharok, levélszínek, útfestés
- `lib/nippon-fudzsi.js` — a Fudzsi saját hálója; az alapív a `nippon_terep.py`-ban is szerepel, együtt kell módosítani
- `lib/nippon-legkor.js` — festett égbolt (`egbolt`: reggel, tó, naplemente; súlyait az `egAll` állítja), fénypászták, köd, görögtűz füstje, sávfestés, mohás kő, papírsárkány és hídpilon fénye, éjszakai ragyogás, a szakaszok saját visszfénye
- `assets/tex/nippon.bin` — domborzat; a Fudzsi alatt lapos, mert a hegynek saját hálója van
- `assets/tex/n-*.webp`, `assets/props/uj/n_*` — saját képek és modellek

Minden cégnév a feliratokon kitalált, a többi felirat általános szó vagy helynév.

## Újragyártás
`nippon_utvonal.py` → `nippon_palya_ki.py` → `nippon_terep.py`, majd `nippon_modellek.py`, `nippon_szinkitolt.py` (a modellek képeinek üres részeit tölti ki), `nippon_fak.py`, `nippon_feliratok.py` (mind a `scripts/props` mappában).
