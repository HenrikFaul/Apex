# Kármentés 5 – valódi modellek és valóban különböző pályák

Kiindulás: a tulajdonos 8 képernyőképe (2026-12-23). Két külön hiba látszik rajtuk.

## A) Játékfigura-szerű elemek (leltár)
| Elem | Mi most | Mi lesz |
|---|---|---|
| Sátor | 4 oldalú gúla | kupola-, alagútsátor, pavilon Blenderből |
| Lakókocsi, lakóautó | 3 doboz | lekerekített karosszéria ablakkal, kerékkel, előtetővel |
| Parkoló autó | 2 doboz + 4 henger | 3 karosszéria (ferdehátú, kombi, terepjáró) |
| Vendégsátor | doboz + piros gúla | pagodasátor, üvegfalú vendéglátó épület |
| Gumifal | sima henger, elszórt kupacok | mintás gumi, összefüggő, hevederrel fogott fal a kanyarokban |
| Sövény | nyújtott golyó | fotózott bokrok |
| Szalagkorlát | különálló, lógó darabok | folytonos, ívet követő szalag |
| Néző | dobozember | felöltöztetett embermodellről készült képek |
| Lelátó | tömör lépcső, dobozülés | acélvázas, betontetős és ideiglenes típus |
| Box, torony, bírói állás | doboz rajzolt ablakkal | tagolt épület, valódi mélységgel |
| Városi ház | doboz + fehér lap | tagolt homlokzat, stílusonként más |
| Pálma | műanyag levél | leveles fotókártya, kérges törzs |
| Óriáskerék | cső + golyó | rácsos szerkezet kabinokkal |
| Lámpa, reflektor | henger + golyó | rácsos torony, valódi lámpafej |

## B) Egyforma pályák (ok)
- 31 pálya összesen két sablonból épül: „erdős” és „felhőkarcolós”.
- Az erdősben a 18 kemping, 20 ház, 5 parkoló, 4 lelátó, box és torony mindenhol
  ugyanazon a pályaarányon áll, ugyanazzal a színnel.
- Bahrein, Katar, Interlagos, Sanghaj és Mexikóváros tévesen felhőkarcolós utcai pályának épül.

Megoldás: `lib/looks.js`, pályánként egy sor: égbolt, fény, talaj, fafajok, sűrűség, hegyek, kerékvető- és
kifutószín, lelátótípus és -helyek, boxépület, háttérépületek, kellékek, reklámok.

## Sorrend
1. Modellgyártás (Blender, a gyártó szkriptek a `scripts/props/` mappában).
2. Betöltés egy közös atlaszból, példányosítva.
3. Csere a játékban, a régi elemek törlése.
4. Pályánkénti arculat.
5. Ellenőrzés: mind a 31 pálya képe egymás mellett, körök, mobil, időjárások.

Források: saját modell, Poly Haven (CC0), MakeHuman (CC0). Új valódi márka nem kerül be.


## A `lib/looks.js` mezői
| Mező | Jelentés |
|---|---|
| `env` | pályasablon felülírása (`park`, `desert`) |
| `sky`, `night` | nappali és éjszakai égkép; a hozzá tartozó napállás, fény és köd a `SKIES` táblában |
| `ground`, `tint`, `pave` | talajkép (`grass`, `park`, `dry`, `sand`), talajszín, városi burkolat színe |
| `trees`, `td`, `bushes`, `hedge`, `palm`, `tufts` | fafajok súllyal, sűrűség, bokrok, sövény, pálmák, fűcsomók |
| `hill`, `ridge`, `dunes`, `coast`, `boats` | domborzat, hegylánc, dűnék, tengerpart (irány, távolság), hajók |
| `kerb`, `trim`, `fill` | rázókő két színe, díszítőszínek, lelátó kitöltőszín |
| `stand`, `main`, `stands`, `crowd` | lelátótípus, főlelátó hossza, lelátók száma, nézősűrűség |
| `pit`, `tower` | boxépület és irányítótorony típusa |
| `houses`, `hn`, `town`, `fac` | háztípusok és számuk, háttérváros, homlokzatstílusok |
| `camp`, `cars`, `flood`, `screens`, `bridge`, `extra` | sátrak, parkoló autók, reflektorok, kivetítők, híd, egyedi kellékek |

## Eredmény (ellenőrizve)
- Mind a 31 pálya felépül, JavaScript-hiba és hiányzó kép nélkül (helyi, videokártya nélküli teszt).
- Két teljes kör emberi hibákkal vezetve, falütközés nélkül: Spa, Monaco, Suzuka, Hungaroring, Bahrein.
- Rajzolási hívások (6 pont pályánként): Spa 104–421 (volt 116–406), Szingapúr 191–526 (volt 223–530), Monza 102–442 (volt 118–410).
- Háromszögek: Spa 0,23–0,77 millió (volt 0,31–0,65), Monza 0,21–0,95 millió (volt 0,29–0,62). Ez több, mint eddig.
- Első letöltés: kb. 5,6 MB-tal nagyobb.
- Valódi videokártyán nem mértük.

## Ami még nem jó
- A nevezetes épületek (Szingapúr hajós szálloda, Eiffel-torony, gömb, hidak) még kódból rajzolt formák.
- A közönség távolról jó, egészen közelről látszik, hogy kép.
- Havas időben a talaj zöld marad az egyszerűbb beállításon.
- A menüben szereplő autómodelleken gyári feliratok vannak; ezek korábbról származnak.
