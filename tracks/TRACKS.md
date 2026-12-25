# ROSSA — Pálya-adatbázis

Összesen **27 pálya**: 24 Forma-1 + Le Mans + Daytona ovál (NASCAR) + Nürburgring GT.
Adatok: `tracks.json` (kontrollpontok zárt hurokban, spline-hoz). Előnézet: `tracks_preview.png`.

> **A pályák vonala nem innen való.** A `tracks.json` `control_points` mezője régi, közelítő rajz. A 27 valódi pálya mért középvonala méterben, magassággal: `valodi-vonalak.json`
> (web, Unreal, Godot egyaránt ezt használja). A szabály: `docs/VALODI_PALYAK.md`.

## 1. prioritás — látványos utcai/éjszakai + Hungaroring

| Pálya | Ország / város | Hossz (km) | Kanyar | Típus | Környezet | Napszak | Jellegzetes elemek |
|---|---|---|---|---|---|---|---|
| Baku City Circuit | Azerbajdzsán / Baku | 6.003 | 20 | utcai | város/felhőkarcoló, tengerpart/kikötő | nappal | középkori várfal szűk várnegyedi szakasz; 2,2 km hosszú célegyenes; Flame Towers lángtornyok; Kaszpi-tenger partja; Szűz-torony; modern felhőkarcolók |
| Circuit de Monaco | Monaco / Monte Carlo | 3.337 | 19 | utcai | tengerpart/kikötő, város/felhőkarcoló | nappal | kikötő jachtokkal; alagút; Casino tér; Fairmont hajszálkanyar; uszoda-sikán; sziklás domboldal lakótornyokkal; Sainte Dévote; Tabac; Rascasse |
| Hungaroring | Magyarország / Mogyoród (Budapest mellett) | 4.381 | 14 | állandó | erdő/hegy, dombos síkság | nappal | dombos, kanyargós vonalvezetés; magyar zászló és lelátók; Mogyoród dombjai; poros, technikás középső szektor; célegyenes lejtővel |
| Las Vegas Strip Circuit | USA / Las Vegas | 6.201 | 17 | utcai | város/felhőkarcoló, sivatag | éjszaka | Las Vegas Strip neonokkal; Sphere-gömb LED-felülettel; kaszinótornyok; hosszú egyenesek derékszögű kanyarokkal; óriáskerék; sivatagi háttérhegyek |
| Marina Bay Street Circuit | Szingapúr / Marina Bay | 4.94 | 19 | utcai | város/felhőkarcoló, tengerpart/kikötő | éjszaka | Marina Bay felhőkarcolók éjszaka; Marina Bay Sands hajó-tető; Singapore Flyer óriáskerék; Esplanade kupolák; híd a pálya fölött; reflektoros éjszakai verseny |
| Yas Marina Circuit | Egyesült Arab Emírségek / Abu Dhabi (Yas-sziget) | 5.281 | 16 | állandó | tengerpart/kikötő, sivatag | alkony | világító W Hotel épület a pálya fölött; kikötő jachtokkal; alkonyatból éjszakába futó verseny; Ferrari World piros tető; pálmafák és reflektorok |

## 2. prioritás — klasszikusok + Le Mans / NASCAR / GT

| Pálya | Ország / város | Hossz (km) | Kanyar | Típus | Környezet | Napszak | Jellegzetes elemek |
|---|---|---|---|---|---|---|---|
| Autodromo Nazionale Monza | Olaszország / Monza | 5.793 | 11 | állandó | erdő/hegy, síkság | nappal | Sebesség Temploma; Rettifilo sikán; Curva Grande; Lesmo kanyarok; Ascari sikán; Parabolica; királyi park fái; régi beton döntött ovál |
| Autódromo José Carlos Pace (Interlagos) | Brazília / São Paulo | 4.309 | 15 | állandó | város, dombos | nappal | Senna S kanyar; dombos, óramutatóval ellentétes kör; tó a pálya mellett; favela és városi háttér; Junção emelkedő |
| Circuit Zandvoort | Hollandia / Zandvoort | 4.259 | 14 | állandó | tengerpart/kikötő, dűnék | nappal | döntött kanyarok (Arie Luyendyk); Északi-tenger partja; homokdűnék; Tarzanbocht; narancssárga lelátók |
| Circuit de Spa-Francorchamps | Belgium / Stavelot (Ardennek) | 7.004 | 19 | állandó | erdő/hegy | nappal | Eau Rouge–Raidillon emelkedő; ardennes-i erdő; Kemmel-egyenes; Pouhon dupla balos; Blanchimont; ködös hegyi időjárás |
| Circuit de la Sarthe (Le Mans) | Franciaország / Le Mans | 13.626 | 38 | állandó | erdő/hegy, síkság, falvak | alkony | Mulsanne egyenes sikánokkal; Dunlop-híd; Porsche-kanyarok; Arnage; éjszakai endurance reflektorokkal; falusi utak és erdő |
| Circuit of the Americas | USA / Austin, Texas | 5.513 | 20 | állandó | síkság, dombos | nappal | meredek emelkedő az 1-es kanyarhoz; Esses szekvencia; kilátótorony; texasi dombok; hosszú hátsó egyenes |
| Daytona International Speedway (ovál) | USA / Daytona Beach, Florida | 4.023 | 4 | ovál | tengerpart/kikötő, síkság | alkony | 31 fokos döntött kanyarok; tri-ovál célegyenes; hatalmas lelátók; Daytona 500 hangulat; pálmafák |
| Nürburgring Nordschleife (GT rövidített) | Németország / Nürburg (Eifel) | 20.832 | 73 | állandó | erdő/hegy | nappal | Zöld Pokol erdei emelkedőkkel; Karussell döntött beton kanyar; ködös Eifel-hegység; vár a dombtetőn; hosszú, hullámzó szakaszok |
| Red Bull Ring | Ausztria / Spielberg (Stájerország) | 4.318 | 10 | állandó | erdő/hegy | nappal | alpesi hegyek; meredek emelkedő a 3-as kanyarhoz; óriási bika szobor; három hosszú egyenes; zöld stájer dombok |
| Silverstone Circuit | Nagy-Britannia / Silverstone | 5.891 | 18 | állandó | síkság | nappal | Maggotts–Becketts–Chapel gyors szekvencia; Copse; Stowe; régi repülőtér hangárok; BRDC épület |
| Suzuka Circuit | Japán / Suzuka | 5.807 | 18 | állandó | síkság, város | nappal | nyolcas alakú vonalvezetés felüljáróval; Esses gyors szekvencia; Degner kanyarok; Spoon Curve; 130R; óriáskerék |

## 3. prioritás — a többi F1 pálya

| Pálya | Ország / város | Hossz (km) | Kanyar | Típus | Környezet | Napszak | Jellegzetes elemek |
|---|---|---|---|---|---|---|---|
| Albert Park Circuit | Ausztrália / Melbourne | 5.278 | 14 | utcai | város, tópart | nappal | Albert Park tó; Melbourne belvárosi felhőkarcolók; parkos utcai pálya; pálmafák |
| Autodromo Enzo e Dino Ferrari | Olaszország / Imola | 4.909 | 19 | állandó | erdő/hegy, folyópart | nappal | Tamburello; Acque Minerali; Santerno folyó; olasz dombok és fák; Rivazza |
| Autódromo Hermanos Rodríguez | Mexikó / Mexikóváros | 4.304 | 17 | állandó | város, síkság (magaslati) | nappal | stadionszakasz lelátóval; ritka magaslati levegő; hosszú célegyenes; városi háttér |
| Bahrain International Circuit | Bahrein / Sakhir | 5.412 | 15 | állandó | sivatag | éjszaka | sivatagi reflektoros éjszakai verseny; Sakhir-torony; homokdűnék; hosszú egyenesek |
| Circuit Gilles-Villeneuve | Kanada / Montreal | 4.361 | 14 | utcai | tengerpart/kikötő, sziget | nappal | Bajnokok Fala; Notre Dame-sziget; Szent Lőrinc folyó; hosszú egyenesek sikánokkal; kaszinóépület |
| Circuit de Barcelona-Catalunya | Spanyolország / Montmeló (Barcelona) | 4.657 | 14 | állandó | síkság, dombos | nappal | gyors 3-as kanyar; Campsa kanyar; katalán dombok; tesztpálya-hangulat |
| Jeddah Corniche Circuit | Szaúd-Arábia / Jeddah | 6.174 | 27 | utcai | tengerpart/kikötő, város | éjszaka | Vörös-tenger partja; gyors utcai pálya falak között; éjszakai reflektorok; corniche sétány |
| Lusail International Circuit | Katar / Lusail (Doha) | 5.419 | 16 | állandó | sivatag | éjszaka | reflektoros sivatagi éjszaka; gyors, áramló kanyarok; Doha fényei a távolban |
| Miami International Autodrome | USA / Miami Gardens | 5.412 | 19 | utcai | város, síkság | nappal | Hard Rock Stadium; ál-kikötő jachtokkal; pálmafák; floridai napfény |
| Shanghai International Circuit | Kína / Sanghaj | 5.451 | 16 | állandó | síkság, város | nappal | csiga alakú 1-2-es kanyar; hosszú hátsó egyenes; lótuszlevél tetős főépület |

## Használat a játékban

- A `control_points` zárt Catmull-Rom spline-ként adja a pályaközépvonalat; skálázás `length_km` alapján (vagy játékbarát rövidítéssel, pl. 0,45×).
- `track_width_m` alapján épül aszfalt, rázókő és fal/korlát; utcai pályán fal, állandó pályán kavicságy/fű.
- `environment` + `landmarks` vezérli a díszletezést: felhőkarcolók/neon (Las Vegas, Singapore), kikötő jachtokkal (Monaco, Abu Dhabi), várfal (Baku), erdő/hegy (Spa, Nürburgring), sivatag (Bahrain, Qatar).
- `time_of_day`: nappal / alkony / éjszaka világítási preset (Las Vegas, Singapore, Jeddah, Bahrain, Qatar éjszaka; Abu Dhabi, Le Mans, Daytona alkonyból éjszakába).
- `elevation` alapján szintprofil rendelhető a spline pontjaihoz (Monaco, Spa, Red Bull Ring, COTA emelkedői; Daytona döntött ovál).
