# Pályaprogram

> A tulaj kérése (2026-12-23): minden Forma–1-pálya, a többi híres versenypálya részletei, és további tíz ultralátványos saját pálya. Ez a fájl a jegyzék és a sorrend; pályánként egy adatlap van a `palyak\` mappában.
> Jelenleg: **54 kész adatlap az 54-ből, 3243 egyedi tétel, 943 leírt kanyar, 44 kész nyomvonal.**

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
| [N03](palyak/N03.json) | Ausztrália, Melbourne | 5,28 km | 14 | 3 m | kész | 53 |  |
| [N04](palyak/N04.json) | Japán, Suzuka | 5,81 km | 18 | 40 m | kész | 62 | K10, K12 |
| [N05](palyak/N05.json) | Kína, Sanghaj | 5,45 km | 16 | 7 m | kész | 48 |  |
| [N06](palyak/N06.json) | USA, Miami | 5,41 km | 19 | 5 m | kész | 53 | K14 |
| [N07](palyak/N07.json) | Kanada, Montréal | 4,36 km | 14 | 5 m | kész | 56 |  |
| [N08](palyak/N08.json) | Monaco | 3,34 km | 19 | 42 m | kész | 62 |  |
| [N09](palyak/N09.json) | Portugália, Portimão | 4,65 km | 15 | 29 m | kész | 47 |  |
| [N10](palyak/N10.json) | Nagy-Britannia, Silverstone | 5,89 km | 18 | 11 m | kész | 64 | K17 |
| [N11](palyak/N11.json) | Ausztria, Spielberg | 4,32 km | 10 | 65 m | kész | 55 |  |
| [N12](palyak/N12.json) | Belgium, Spa | 7,00 km | 19 | 102 m | kész | 59 |  |
| [N13](palyak/N13.json) | Magyarország, Budapest | 4,38 km | 14 | 36 m | kész | 65 | K18, K20 |
| [N14](palyak/N14.json) | Olaszország, Monza | 5,79 km | 11 | 13 m | kész | 57 | K19 |
| [N15](palyak/N15.json) | Spanyolország, Madrid | 5,42 km | 22 | 23 m | kész | 58 |  |
| [N16](palyak/N16.json) | Azerbajdzsán, Baku | 6,00 km | 20 | 27 m | kész | 63 |  |
| [N17](palyak/N17.json) | Törökország, Isztambul | 5,34 km | 14 | 46 m | kész | 56 |  |
| [N18](palyak/N18.json) | Szingapúr | 4,93 km | 19 | 5 m | kész | 58 | K08, K11 |
| [N19](palyak/N19.json) | USA, Austin | 5,51 km | 20 | 41 m | kész | 55 |  |
| [N20](palyak/N20.json) | Mexikó, Mexikóváros | 4,30 km | 17 | 3 m | kész | 51 |  |
| [N21](palyak/N21.json) | Brazília, São Paulo | 4,31 km | 15 | 43 m | kész | 54 |  |
| [N22](palyak/N22.json) | USA, Las Vegas | 6,20 km | 17 | 10 m | kész | 56 |  |
| [N23](palyak/N23.json) | Katar, Luszail | 5,42 km | 16 | 5 m | kész | 55 |  |
| [N24](palyak/N24.json) | Abu-Dzabi, Yas-sziget | 5,28 km | 16 | 11 m | kész | 52 |  |

## 5. A többi híres pálya

| Jel | Pálya | Hossz | Kanyar | Szint | Nyomvonal | Egyedi tétel | Mintakép |
|---|---|---|---|---|---|---|---|
| [H01](palyak/H01.json) | Németország, Nürburg: Nordschleife | 20,83 km | 73 | 300 m | a gépen készül | 63 |  |
| [H02](palyak/H02.json) | Németország, Nürburg: nagydíjpálya | 5,15 km | 15 | 56 m | kész | 51 |  |
| [H03](palyak/H03.json) | Franciaország, Le Mans | 13,63 km | 38 | 40 m | a gépen készül | 62 |  |
| [H04](palyak/H04.json) | Ausztrália, Bathurst | 6,21 km | 23 | 174 m | a gépen készül | 59 | K16 |
| [H05](palyak/H05.json) | USA, Monterey: Laguna Seca | 3,60 km | 11 | 55 m | a gépen készül | 54 |  |
| [H06](palyak/H06.json) | USA, Daytona Beach | 5,73 km | 12 | 10 m | a gépen készül | 56 |  |
| [H07](palyak/H07.json) | USA, Indianapolis | 4,02 km | 18 | 5 m | kész | 60 |  |
| [H08](palyak/H08.json) | Olaszország, Imola | 4,91 km | 19 | 32 m | kész | 57 |  |
| [H09](palyak/H09.json) | Hollandia, Zandvoort | 4,26 km | 14 | 9 m | kész | 62 |  |
| [H10](palyak/H10.json) | Spanyolország, Barcelona | 4,66 km | 14 | 30 m | kész | 57 |  |
| [H11](palyak/H11.json) | Németország, Hockenheim | 4,57 km | 17 | 5 m | kész | 61 |  |
| [H12](palyak/H12.json) | Nagy-Britannia, Brands Hatch | 3,92 km | 9 | 35 m | a gépen készül | 63 |  |
| [H13](palyak/H13.json) | Makaó | 6,12 km | 22 | 30 m | a gépen készül | 59 |  |
| [H14](palyak/H14.json) | USA, Watkins Glen | 5,43 km | 11 | 54 m | kész | 54 |  |
| [H15](palyak/H15.json) | USA, Elkhart Lake: Road America | 6,51 km | 14 | 49 m | a gépen készül | 55 |  |
| [H16](palyak/H16.json) | USA, Sebring | 6,02 km | 17 | 3 m | a gépen készül | 56 |  |
| [H17](palyak/H17.json) | Japán, Fudzsi | 4,56 km | 16 | 35 m | a gépen készül | 48 |  |
| [H18](palyak/H18.json) | Dél-Afrika, Kyalami | 4,52 km | 16 | 71 m | kész | 56 |  |
| [H19](palyak/H19.json) | Malajzia, Sepang | 5,54 km | 15 | 22 m | kész | 51 |  |
| [H20](palyak/H20.json) | Olaszország, Mugello | 5,25 km | 15 | 41 m | kész | 53 |  |

Nyomvonal nélkül: H01, H03, H04, H05, H06, H12, H13, H15, H16, H17. Ezeket a gépen, OpenStreetMap-adatból kell előállítani (`highway=raceway`), a kötelező forrásmegjelöléssel. További kész nyomvonalak, adatlap nélkül: X01 Paul Ricard, X02 Magny-Cours, X03 Estoril, X04 Szocsi, X05 Buenos Aires, X06 Jacarepaguá.

## 6. Tíz saját látványpálya

| Jel | Pálya | Hossz | Kanyar | Szint | Nyomvonal | Egyedi tétel | Mintakép |
|---|---|---|---|---|---|---|---|
| [L01](palyak/L01.json) | Budapest, Duna-part | 6,95 km | 24 | 59 m | kész | 79 | K01, K02 |
| [L02](palyak/L02.json) | Sivatagi fénygyűrű | 5,55 km | 16 | 59 m | kész | 74 | K09, K13, K15 |
| [L03](palyak/L03.json) | Virágzó hágó | 6,52 km | 17 | 60 m | kész | 74 |  |
| [L04](palyak/L04.json) | ALPENRING | 6,95 km | 17 | 170 m | kész | 75 | K07 |
| [L05](palyak/L05.json) | Trópusi öböl | 5,98 km | 18 | 38 m | kész | 76 |  |
| [L06](palyak/L06.json) | Vulkánsziget | 6,96 km | 18 | 105 m | kész | 77 |  |
| [L07](palyak/L07.json) | Északi fény | 6,17 km | 17 | 78 m | kész | 76 |  |
| [L08](palyak/L08.json) | Toronyváros | 6,48 km | 19 | 73 m | kész | 77 | K06 |
| [L09](palyak/L09.json) | Vízesés-kanyon | 6,47 km | 16 | 69 m | kész | 74 |  |
| [L10](palyak/L10.json) | Óceángyűrű | 6,84 km | 18 | 30 m | kész | 76 |  |

- **L01 Budapest, Duna-part** ([térkép](palyak/terkep/L01.png)): Sötét, tükröződő városi pálya: a kikötő darui közül indul, kétszer kel át a Dunán, átbújik a Várhegy alatt, majd ki is kapaszkodik a tetejére. A gyors rakpartok és a szűk várbeli fordítók váltása adja a ritmusát, a falak végig közel vannak. Senki más nem mutatja meg ugyanabban a körben a kivilágított Országházat először a folyó túlpartjáról, aztán a saját árkádjai alól.
- **L02 Sivatagi fénygyűrű** ([térkép](palyak/terkep/L02.png)): Vidámpark, stadion és hegyi pálya egyszerre: LED-del burkolt viadukton repül a csúszdák fölött, élő vetítés alatt kapaszkodik a sziklafalra, majd a peremről 58 métert zuhan egy óriási fénygyűrűn át. A gyors, hosszú ívek után három kőkemény fékezés követi egymást, végig fej fej mellett a hullámvasúttal. A Perem vak bukkanója az a kanyar, amelyről mindenki beszél.
- **L03 Virágzó hágó** ([térkép](palyak/terkep/L03.png)): Nyolcas alakú hegyi pálya: a célegyenes átfut a saját hídja alatt, aztán négy egymásba fűzött ív visz fel a cseresznyefák közé 57 méter magasra. A tó körüli hosszú ív után a híd egyenesen a lemenő napba és az óriáskerékbe céloz. Aki az első kapaszkodóban elveszti a ritmust, a fél körre elveszti.
- **L04 ALPENRING** ([térkép](palyak/terkep/L04.png)): Igazi hágóverseny: egy kilométeres völgyi egyenes után négy hajtű viszi fel a mezőnyt 170 méterrel a völgy fölé, egészen a gleccserig. A lefelé vezető út a Csiga nevű spirálviadukton önmaga alatt bújik át, majd vízesés mögötti alagútból zuhan vissza a tóhoz. Nyáron ritmus- és fékpróba, télen hófalak közötti tánc.
- **L05 Trópusi öböl** ([térkép](palyak/terkep/L05.png)): Meleg, színes és gyors: a pasztell szállodasortól a jachtok között egy vízen futó, 300 méteres íves töltésre repül ki a mezőny. A sziklafokon 40 méter magasan van a fordulópont, onnan sötét alagút zuhan vissza a strandra. A vége a stadion szűk, ordító katlana, ahol egymás mellett lehet fékezni.
- **L06 Vulkánsziget** ([térkép](palyak/terkep/L06.png)): A kör a fekete homokos partról indul, dzsungelbeli szerpentinen kapaszkodik a működő kráter peremére, üvegpadlós hídon kel át a lávafolyó felett, majd az óceáni sziklafal szélén zúdul vissza a tengerhez. Az első harmad fékezésből és kigyorsításból él, a középső rész csaknem padlógázas ív a tűz fölött, a vége lendületes, lejtős ritmus. Összetéveszthetetlenné a talaj izzása teszi: a pályát éjjel alulról világítja meg a hegy.
- **L07 Északi fény** ([térkép](palyak/terkep/L07.png)): A kikötő cölöpjein kezdődik, a nyugati fjordparton lendületes kanyarfüzérrel kapaszkodik a gleccserig, átfúrja a jeget, majd a keleti sziklafal gerincén végighullámzik a világítótoronyig. A nehézsége a ritmus: hat gyors, összefüggő ív után hirtelen hajtű jön a szélfútta fokon. Összetéveszthetetlen a kék jégalagút és az, hogy a célegyenes fölött, a víz tükrében is táncol a sarki fény.
- **L08 Toronyváros** ([térkép](palyak/terkep/L08.png)): A pálmákkal szegett sugárútról indul, neonutcákon át egy másfél fordulatos toronyrámpán tör a háztetőkig, hatvan méter magasan kanyarog a tornyok között, majd spirálban zuhan vissza és átszáguld egy működő metróállomáson. Lent centiméteres falközeli vezetés és kemény fékezések, fönt széles, gyors ívek a mélység fölött. Összetéveszthetetlen, hogy egyetlen körön belül a város alól a felhők aljáig jutunk, miközben az esőben minden fény kétszer látszik.
- **L09 Vízesés-kanyon** ([térkép](palyak/terkep/L09.png)): Nyolcas alakú pálya egy folyószurdokban: a rajtegyenes a víz mellett fut, majd a kör felkapaszkodik a kanyon peremére, átbújik egy vízesés mögött, és ötven méterrel feljebb, függőhídon szeli át saját magát. A felső hurok gyors és bátor, az alsó hurok a benőtt romok között technikás és árnyékos. Összetéveszthetetlen, hogy a hídról a fejünk alatt elszáguldó célegyenest látjuk, a vízesés mögött pedig pár másodpercre megszűnik a világ.
- **L10 Óceángyűrű** ([térkép](palyak/terkep/L10.png)): Az erőműgát tetejéről indulva a kör három hatalmas, csaknem padlógázas ívben követi a nyílt óceán felőli hullámtörőt, majd a lagúna mesterséges szigetein és az úszó stadion körül kanyarog. A legmélyebb pontján közel hatszáz méteres üvegalagútban rohan a zátony alatt, végül a viharsarkon szó szerint a hullámok alá fordul. Összetéveszthetetlen a kettőssége: a külső oldalon a tomboló nyílt víz, belül a tükörsima, türkiz lagúna.

## 7. Nevek és jogok

A `nev_valodi` csak a fejlesztői változatban jelenhet meg; a kiadott játékban a `nev_munka` él, saját táblákkal, amíg nincs írásos licenc (`CLAUDE.md`, két kötelező kivétel). A valódi pályák nyomvonala nyilvános térképi adatból származik: f1-circuits, Tomislav Bacinger, MIT-licenc. A magasság: „© DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA; all rights reserved". Mindkét forrás kerüljön a stáblistába.
