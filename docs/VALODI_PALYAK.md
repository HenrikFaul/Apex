# Valódi versenypályák

28 pálya valódi méretben: 27 valódi versenypálya a mért nyomvonalával, és a kitalált ROSSA Alpenring valódi alpesi terepen.

## A szabály
**Ami valódi pálya vagy valódi út nevét viseli, annak a vonala a valóság.** A tulajdonos kérése, minden kiadásra érvényes (web, Unreal, Godot, Android):
- a kanyarok sorrendje, iránya, íve, a pálya hossza, a menetirány és a rajtvonal helye a mért vonalé; ránézésre vagy emlékezetből rajzolt vonal nem mehet ki;
- a vonalat nem nyújtjuk, nem forgatjuk, nem tükrözzük, nem „szebbítjük” a díszlet kedvéért: a díszlet igazodik a vonalhoz;
- a valódi helyek (épület, alagút, híd, part, lelátó) a térképen mért helyükre kerülnek;
- a kitalált pályának kitalált neve van, és a leírása megmondja, hogy kitalált;
- új vagy módosított vonal csak akkor kész, ha a `node scripts/ellenor/palyavonal.mjs` hiba nélkül lefut.

A mért vonal:
- `scripts/props/valos_vonal.json`: a nyers mért vonal hosszúság–szélesség fokban, a hivatalos hosszal, mind a 27 pályához. Ez az igazodási pont.
- `tracks/valodi-vonalak.json`: ugyanez kisimítva, méterben, magassággal; **az Unreal és minden más motor ezt használja.** x kelet, y dél, z fel: Unrealben százszorozva, tengelycsere nélkül helyes.
- `lib/valos-adat.js`: ugyanez a webes játéknak.
- **Garda-tó:** a nyers mért vonal `scripts/props/garda_vonal.json`, a webes játéknak `lib/garda-adat.js`, más motoroknak méterben `tracks/valodi-garda.json` (x kelet, y dél, z fel). Limone, Gardesana, Strada della Forra, Pieve, Vesio, Voltino, Limone:
  20,8 km a valódi utakon. A rövid változat ennek az eleje céllal Pievében, mert a valóságban nincs rövidebb kör a tóparton.
- A `tracks/tracks.json` `control_points` mezője régi, közelítő rajz: **valódi pályához nem használható**, csak a hossz, a kanyarszám és a leírás érvényes belőle.

## Hogyan készül
1. `scripts/props/valos_palyak.py <gyorsítótár> [pályák]`: letölti a domborzatot és a felszínborítást, elkészíti a 8 méterenkénti nyomvonalat magassággal, és a környék 20 méteres
   (Monacónál 10 méteres) rácsát (`assets/tex/valos/<id>.bin`). A vízparti városokban a partvonal a térképről jön (`valos_viz.py`).
2. `scripts/props/valos_ossze.py <gyorsítótár>`: összerakja a `lib/valos-adat.js` és a `tracks/valodi-vonalak.json` fájlt.
3. `scripts/props/valos_hazak.py`: a valódi épületek, lelátók és utak (`assets/tex/valos/<id>-h.bin`).
4. `scripts/props/valos_modellek.py`: a jellegzetes helyek modelljei (`assets/props/uj/v_*.glb`).
5. `node scripts/kezdolap_palyak.mjs`: a kezdőoldal körvonalai.

A Garda-tó külön készül: `scripts/props/garda_terep.py <gyorsítótár>` tölti le az utakat, épületeket, partvonalat, alagutakat, domborzatot és erdőtérképet, és írja a `lib/garda-adat.js`, `assets/tex/garda.bin`, `scripts/props/garda_vonal.json` és `tracks/valodi-garda.json` fájlt.

Az Alpenring vonala a `valos_palyak.py` elején, az `ALPEN` listában szerkeszthető.

## A játékban
- `lib/valos.js`: a pályák bekötése, talajmagasság, erdő-, víz- és településhelyek, a terep felépítése, Suzuka hídja.
- `index.html`: `valosPalyak(...)` köti be a nyomvonalakat; a `valosVan()` ágak a mért környezetet használják. A többi pályát ez nem érinti.
- `lib/valos-hazak.js`: a valódi épületek, lelátók, boxutcák és belső utak. `lib/valos-buko.js`: kavicságyak, aszfaltos kifutók, kijjebb tett korlát; a helyük a kanyarívből, a szélességük az érkezési sebességből számított.
- `lib/valos-varos.js`: Monaco, Las Vegas, Szingapúr, Baku, Yas Marina és a Hungaroring díszleteinek valódi helye a térképen; `lib/valos-epit.js`: rakpart, kikötői hajók, alagút, rácstorony;
  `lib/yas-szallo.js`: a rácshéjas szálloda az út fölött.
- `lib/valos-disz.js`: pályánkénti látványosságok névsora; a jellegzetes helyek a `lib/valos-europa.js` fájlban vannak.
- `lib/looks.js`: pályánként a hangulat, a fák, a házak; `varos:[legkisebb, legnagyobb]` a távolabbi házak magassága méterben.

## Ellenőrzés
- `node scripts/ellenor/palyavonal.mjs [pálya ...]`: a játék vonala oda-vissza mérve a nyers mért vonalhoz, a hossz, a menetirány és a rajt; hibánál a kilépési kód 1.
- `node scripts/kezdolap_palyak.mjs`: új vagy módosított vonal után a kezdőoldal rajzait is frissíteni kell; az `--ellenor` jelzi, ha elmaradt.

## Pontosság
- A játék vonala átlagosan 1–4 centiméterre, a legszűkebb kanyarokban legfeljebb 4 méterre fut a térképi mért vonaltól; a hosszok 0,55%-on belül egyeznek a hivatalossal.
- Maga a térképi vonal az útközép légifotóról és műholdas mérésből: néhány deciméter–néhány méter a pontossága. Ahol volt független, nyílt mérés (TU München), ott az átlagos eltérés többnyire 0,4–2 méter volt. Centiméteres
  egyezés csak helyszíni (lézeres) felméréssel érhető el.
- A domborzat felbontása 10–30 méter: a kis buckák, rézsűk hiányozhatnak.
- Az út szélessége pályánként egy érték, a rázókövek általánosak.
- A bukóterek számítottak, nem a térképről valók: a helyük nagyjából egyezik, a méretük eltérhet a valóditól.
- Az épületek és lelátók helye és alaprajza valódi. A magasságuk ott valódi, ahol a térkép tudja, máshol becsült; a homlokzatuk a játéké.
- A fák nem egyenként mértek: a helyük a valódi erdőket követi.

## Források
Az ASSETS_LICENSES.md „Valódi versenypályák” fejezetében és a játék LICENCEK lapján.
