# Kármentés 18 – Garda: patak, rajtrács, országút

## Patak és híd (`lib/garda-patak.js`)
- Két patakmeder a terepbe vágva, finom mederszalaggal; lépcsőzetes víztükör zúgókkal, habbal, két nagy eséssel. Az út `g_kohid` kőhídon megy át fölötte, a túlparton `g_malom` vízimalom és gyalogoshíd áll.
- Az út és a patakvölgy közti gerinc teteje lekerekített, a híd utáni alagútnál a völgy felőli oldal lankásabb. Az alagutak földtakarója a két oldal hegyéhez igazodik.

## Rajtrács és pályabírók (`lib/alakok.js`)
- Két alak (szerelő, pályabíró) egy-egy hálóval és 22 csonttal; a tartásokat és a mozgást kód írja. A szerelők ruhájának piros része csapatonként más színű.
- Az alakok a visszaszámlálás alatt elhagyják a pályát, és eltűnnek, ha a játékos továbbhajtott, újraindított vagy kilépett.
- `scripts/props/garda_emberek.py`: az alaptest és a csontsúlyok a MakeHuman / MPFB2 alaphálójából valók (CC0 1.0), a ruha szimulált, a képek rajzoltak. A nyers emberi adat nincs a tárolóban.
- Kellékek (`garda_modellek.py`): `kerekkocsi`, `generator`, `gumioszlop`. A feliratok az Inter betűkészletből (OFL) készült kép vagy háló; betűfájl nincs a tárolóban.

## Rajtkapu
- `g_kapu`: márványpillér fénycsíkkal, rácsos acéltartó, címer a két oldalán. A lámpák és a kijelző a `lib/garda-disz.js` `rajtJel` függvényéből élnek.

## Út (`lib/garda-ut.js`)
- A `GARDAUT` kapcsolóval a közös aszfaltanyag országúti burkolatot kap: foltok, repedések, felezővonal. Más pályára váltva a kapcsoló lekerül.
- Rázókő csak a kanyarokban, máshol padka. Napsugarak nyolc alagútkijáratnál.

## Védőháló (`lib/garda-halo.js`)
- Hajlított oszlopos háló és kitalált márkás hirdetőtáblák a célegyenes mentén.

## Javítások
- Pályaváltáskor a megtartott anyagok rajzolt képei kiürültek; a rajtkapu kijelzője emiatt harmadik pályánál megállította a felépítést (`keepGarda`).
- A növényzet a ténylegesen kirajzolt terephálóra kerül (`T.Hr`), nem a képlet magasságára.
- Ahol az út menti fal keresztbe fordul, a sziklaminta a világhoz igazodik, így nem nyúlik meg.

## Ellenőrzés
- 34 pálya hiba nélkül betölt; két kör Melbourne, Monza, Szingapúr falütközés nélkül; mindkét Garda-változaton teljes mezőny körbeért, a köridők nem változtak; négy verseny egymás után hiányzó kép nélkül, állandó memóriával; újraindítás és kilépés visszaszámlálás közben; éjszaka, eső, internet nélküli indulás, telefonos elrendezés.
- Nincs kipróbálva: valódi telefon és folyamatosság valódi videokártyán.
