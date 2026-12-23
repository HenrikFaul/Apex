# Pályaprogram

> A tulaj kérése (2026-12-23): minden Forma–1-pálya, a többi híres versenypálya részletei, és további tíz ultralátványos saját pálya. Ez a fájl a jegyzék és a sorrend; pályánként egy adatlap van a `palyak\` mappában.
> Jelenleg: **16 kész adatlap az 54-ből, 904 egyedi tétel, 303 leírt kanyar, 34 kész nyomvonal.** Hátravan: N03, N04, N05, N13, N16, N18, N20, N21, N22, N23, N24, H03, H05, H06, H07, H08, H09, H10, H11, H12, H13, H14, H15, H16, H17, H18, H19, H20, L01, L02, L03, L04, L05, L06, L07, L08, L09, L10.

## 1. Miből áll egy pálya tételes listája

A képek jegyzéke 1040 tétel; a pályáké ennek a sokszorosa, három rétegben:

1. **Egyedi tételek** (`palyak\*.json`, `tetelek`): ami csak ott van, és amiről a pálya felismerhető. Mindegyiknek azonosítója és állapota van (`nincs` → `vázlat` → `folyamatban` → `bemutatható` → `kész`).
2. **Készletelemek:** kerítés, korlát, lámpa, tábla, gumifal, pályabíró-állás, fa, néző. Egyszer kell kiválóra megcsinálni, pályánként más színnel és változattal él.
3. **Elhelyezések:** minden egyes darab helye a pályán. Ezt nem kézzel írjuk, hanem a pályaadatból számoljuk, szabállyal. Egy 5 km-es pályán csak a kerítésoszlopból 2500 van, ha 4 méterenként áll mindkét oldalon; a fákkal, székekkel, nézőkkel együtt pályánként több tízezer darab.

Új részlet bármikor felvehető: a gépen fényképek és fedélzeti felvételek alapján minden pályánál külön átnézés jár (3. pont).

## 2. Sorrend

1. **L01 Budapest, Duna-part**: a rajtja a hős-jelenet (K02), és ezen van a HENRIS LABS torony (K01).
2. **N18 Szingapúr**, **N06 Miami**, **N04 Suzuka**, **L02 Sivatagi fénygyűrű**: a tulaj képeinek helyszínei.
3. **N13 Budapest** és **L04 ALPENRING**.
4. A naptár többi pályája, a naptár sorrendjében.
5. A többi látványpálya és a többi híres pálya, felváltva.

Egyszerre egy pálya készül végleges minőségre. Előtte viszont **mind az 54 bejárható szürke pályaként**, valódi szintekkel, ellenfelekkel: ez adatból épül, ezért olcsó, és korán kiderül, melyiken jó vezetni.

## 3. Hogyan épül fel egy pálya

| Lépés | Forrás | Kész, ha |
|---|---|---|
| nyomvonal és szintek | `nyomvonal\<jel>.json` | a hossz 1%-on belül egyezik, végigvezethető |
| szélesség, dőlés, rázókő, kifutó | adatlap (`adatok`, `szinek`, `kanyarok`) | a pályaellenőrző hibátlan |
| környező terep | `eszkozok\domborzat.py` (valódi domborzat, közeli és távoli kép) | a hegyek a helyükön látszanak a pilóta szeméből |
| készletek elhelyezése | szabályok a pályaadatból | nincs tárgy az úton, nincs lyuk a korláton |
| egyedi tételek | adatlap (`tetelek`) | minden sor `bemutatható` |
| fényképes átnézés | nyilvános fényképek, fedélzeti felvételek, térkép | kanyaronként egy összevetés; a hiányzó részletek felvéve |
| fény, időjárás, tömeg, hang | adatlap (`kornyezet`) | legalább két napszak vagy időjárás |
| próba | 10 autós, 3 körös futam | mindenki célba ér, beragadás nélkül |

Az adatlapok leírásokból, nyilvános keresésből és ismert adatokból készültek; **videót és fényképet ehhez nem néztünk**. A bizonytalan pontok a `bizonytalan` mezőben állnak, a színek közelítő kiinduló értékek. A fényképes átnézés ezért nem hagyható ki.

## 4. A 2027-es naptár

| Jel | Pálya | Hossz | Kanyar | Szint | Nyomvonal | Egyedi tétel | Mintakép |
|---|---|---|---|---|---|---|---|
| [N01](palyak/N01.json) | Bahrein, Sakhir | 5,41 km | 15 | 17 m | kész | 58 |  |
| [N02](palyak/N02.json) | Szaúd-Arábia, Dzsidda | 6,17 km | 27 | 5 m | kész | 51 |  |
| N03 | Ausztrália, Melbourne | – | – | – | kész | készül |  |
| N04 | Japán, Suzuka | – | – | – | kész | készül | K10, K12 |
| N05 | Kína, Sanghaj | – | – | – | kész | készül |  |
| [N06](palyak/N06.json) | USA, Miami | 5,41 km | 19 | 5 m | kész | 53 | K14 |
| [N07](palyak/N07.json) | Kanada, Montréal | 4,36 km | 14 | 5 m | kész | 56 |  |
| [N08](palyak/N08.json) | Monaco | 3,34 km | 19 | 42 m | kész | 62 |  |
| [N09](palyak/N09.json) | Portugália, Portimão | 4,65 km | 15 | 29 m | kész | 47 |  |
| [N10](palyak/N10.json) | Nagy-Britannia, Silverstone | 5,89 km | 18 | 11 m | kész | 64 | K17 |
| [N11](palyak/N11.json) | Ausztria, Spielberg | 4,32 km | 10 | 65 m | kész | 55 |  |
| [N12](palyak/N12.json) | Belgium, Spa | 7,00 km | 19 | 102 m | kész | 59 |  |
| N13 | Magyarország, Budapest | – | – | – | kész | készül | K18, K20 |
| [N14](palyak/N14.json) | Olaszország, Monza | 5,79 km | 11 | 13 m | kész | 57 | K19 |
| [N15](palyak/N15.json) | Spanyolország, Madrid | 5,42 km | 22 | 23 m | kész | 58 |  |
| N16 | Azerbajdzsán, Baku | – | – | – | kész | készül |  |
| [N17](palyak/N17.json) | Törökország, Isztambul | 5,34 km | 14 | 46 m | kész | 56 |  |
| N18 | Szingapúr | – | – | – | kész | készül | K08, K11 |
| [N19](palyak/N19.json) | USA, Austin | 5,51 km | 20 | 41 m | kész | 55 |  |
| N20 | Mexikó, Mexikóváros | – | – | – | kész | készül |  |
| N21 | Brazília, São Paulo | – | – | – | kész | készül |  |
| N22 | USA, Las Vegas | – | – | – | kész | készül |  |
| N23 | Katar, Luszail | – | – | – | kész | készül |  |
| N24 | Abu-Dzabi, Yas-sziget | – | – | – | kész | készül |  |

## 5. A többi híres pálya

| Jel | Pálya | Hossz | Kanyar | Szint | Nyomvonal | Egyedi tétel | Mintakép |
|---|---|---|---|---|---|---|---|
| [H01](palyak/H01.json) | Németország, Nürburg: Nordschleife | 20,83 km | 73 | 300 m | a gépen készül | 63 |  |
| [H02](palyak/H02.json) | Németország, Nürburg: nagydíjpálya | 5,15 km | 15 | 56 m | kész | 51 |  |
| H03 | Franciaország, Le Mans | – | – | – | a gépen készül | készül |  |
| [H04](palyak/H04.json) | Ausztrália, Bathurst | 6,21 km | 23 | 174 m | a gépen készül | 59 | K16 |
| H05 | USA, Monterey: Laguna Seca | – | – | – | a gépen készül | készül |  |
| H06 | USA, Daytona Beach | – | – | – | a gépen készül | készül |  |
| H07 | USA, Indianapolis | – | – | – | kész | készül |  |
| H08 | Olaszország, Imola | – | – | – | kész | készül |  |
| H09 | Hollandia, Zandvoort | – | – | – | kész | készül |  |
| H10 | Spanyolország, Barcelona | – | – | – | kész | készül |  |
| H11 | Németország, Hockenheim | – | – | – | kész | készül |  |
| H12 | Nagy-Britannia, Brands Hatch | – | – | – | a gépen készül | készül |  |
| H13 | Makaó | – | – | – | a gépen készül | készül |  |
| H14 | USA, Watkins Glen | – | – | – | kész | készül |  |
| H15 | USA, Elkhart Lake: Road America | – | – | – | a gépen készül | készül |  |
| H16 | USA, Sebring | – | – | – | a gépen készül | készül |  |
| H17 | Japán, Fudzsi | – | – | – | a gépen készül | készül |  |
| H18 | Dél-Afrika, Kyalami | – | – | – | kész | készül |  |
| H19 | Malajzia, Sepang | – | – | – | kész | készül |  |
| H20 | Olaszország, Mugello | – | – | – | kész | készül |  |

Nyomvonal nélkül: H01, H03, H04, H05, H06, H12, H13, H15, H16, H17, L01, L02, L03, L04, L05, L06, L07, L08, L09, L10. Ezeket a gépen, OpenStreetMap-adatból kell előállítani (`highway=raceway`), a kötelező forrásmegjelöléssel. További kész nyomvonalak, adatlap nélkül: X01 Paul Ricard, X02 Magny-Cours, X03 Estoril, X04 Szocsi, X05 Buenos Aires, X06 Jacarepaguá.

## 6. Tíz saját látványpálya

| Jel | Pálya | Hossz | Kanyar | Szint | Nyomvonal | Egyedi tétel | Mintakép |
|---|---|---|---|---|---|---|---|
| L01 | Budapest, Duna-part | – | – | – | a gépen készül | készül | K01, K02 |
| L02 | Sivatagi fénygyűrű | – | – | – | a gépen készül | készül | K09, K13, K15 |
| L03 | Virágzó hágó | – | – | – | a gépen készül | készül |  |
| L04 | ALPENRING | – | – | – | a gépen készül | készül | K07 |
| L05 | Trópusi öböl | – | – | – | a gépen készül | készül |  |
| L06 | Vulkánsziget | – | – | – | a gépen készül | készül |  |
| L07 | Északi fény | – | – | – | a gépen készül | készül |  |
| L08 | Toronyváros | – | – | – | a gépen készül | készül | K06 |
| L09 | Vízesés-kanyon | – | – | – | a gépen készül | készül |  |
| L10 | Óceángyűrű | – | – | – | a gépen készül | készül |  |


## 7. Nevek és jogok

A `nev_valodi` csak a fejlesztői változatban jelenhet meg; a kiadott játékban a `nev_munka` él, saját táblákkal, amíg nincs írásos licenc (`CLAUDE.md`, két kötelező kivétel). A valódi pályák nyomvonala nyilvános térképi adatból származik: f1-circuits, Tomislav Bacinger, MIT-licenc. A magasság: „© DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA; all rights reserved". Mindkét forrás kerüljön a stáblistába.
