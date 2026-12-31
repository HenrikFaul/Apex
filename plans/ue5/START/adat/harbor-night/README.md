# Kikötői éjszaka – kiinduló pályaadat

Saját tervezésű, kitalált kikötői utcai pálya. Valós helyszínt nem másol, szabadon használható az új projektben. Az U05 `harbor-night` pályájának kiinduló adata, és a hős-jelenet (K02) környezetének alapja.

| Fájl | Tartalom |
|---|---|
| `track.json` | középvonal (519 kontrollpont), falak, 22 rázókő, kifutók, rajtrács 24 helyre, kapuk és szektorok, 13 kameraállás |
| `landmarks.json` | alagút, vízpart vonala, konténerzónák, hajtű, kanyarnevek, faltávolságok 5 méterenként |

## Koordináták

Méter; `x` = kelet, `y` = fel, `z` = dél; az oldaltávolság pozitív iránya a haladás szerinti bal. Az `s` ívhossz a célvonalnál 0, és a haladás irányában nő. Unreal-ba: centiméter, Z felfelé, balsodrású tengelyrend; az átváltót egy ismert ponton és egy bal kanyaron ellenőrizd, mert tükrözve is szabályosnak látszik.

## Mit igazoltunk vele

- Hossz: 2596,2 m. A legkisebb ívsugár 15,6 m (`s` = 1156 m). A pályaellenőrző 0 hibát ad.
- Tíz autós, esős AI-futam három különböző kezdőértékkel: minden autó célba ért, 0 megpördülés, 0 beragadás, 0 visszahelyezés; átlagos kör 96 s, legnagyobb sebesség 174 km/h.
- Az adat a W05 séma szerinti, a `RegiForras\game\src\sim\track` olvassa.

## Mért kormánytartomány (GT3-adat, nedves út)

A régi alapérték 60 km/h alatt teljes kormányszöget enged, ettől az autó nagy tempónál túlkormányzott és kicsúszik. A tapadási határhoz mért, bevált tartomány (a legnagyobb kerékszög 0,55 rad):

| km/h | 0 | 30 | 60 | 80 | 100 | 140 | 180 | 250 | 320 |
|---|---|---|---|---|---|---|---|---|---|
| a legnagyobb szög hányada | 0,85 | 0,56 | 0,275 | 0,185 | 0,13 | 0,086 | 0,067 | 0,055 | 0,05 |

A billentyűs felfutás 0,16 s, a visszaengedés 0,13 s. Chaos-járműnél új mérés kell, mert ott más a gumimodell: ez csak a hangolás kiindulópontja.
