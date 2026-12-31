# CHANGELOG — ROSSA

## 2026-12-31 — Szépítés, 8. kör, sivatag: homokkő kanyon, tanúhegyek, térbeli kaktuszok, rendes boltfalak

- **Sivatagi Hegyi Autópálya, kanyonfalak** (`lib/sivatag.js`): a lapos, csíkos szalag helyén igazi metszetű fal áll: törmeléklejtő, bordás függőleges fal, párkány, sapkakőzet, a két végén lekerekített sziklaorr.
  A kőzet egy homokkőfotóból és magasság szerinti rétegekből áll, a falon sötét lefolyások vannak. A fal egyetlen útszakaszhoz sem ér közel.
- **Sziklák és tanúhegyek:** Blenderben formált tömbök, kőcsoportok és tanúhegyek (`scripts/props/sivatag.py`, `s_ko.bin`) a hengerek és gömbök helyén, a Qiddiyán és a többi kitalált sivatagi pályán is.
- **Növények:** óriáskaktusz, józsuafa, sivatagi bokor és száraz fűcsomó a közös farendszerben (`lib/lombok.js`, harmadik készlet). A bokor Bahreinben, Katarban és Abu-Dzabiban is a lapos kártyát váltja.
- **Fény és ég:** a sivatagi pálya eddig rajzolt felhőket kapott lila foltokkal; most ugyanazt a fotós eget és fényt használja, mint a többi pálya. A háttérben zöld hegyek helyett vörös vonulatok vannak.
- **Boltok oldalfala** (`lib/street.js`): a durva kockás minta helyén méretarányos tégla, klinker vagy vakolat, lábazat, párkány, emeleti ablakok. Minden városi pályán látszik.
- A sivatagi pálya képenként 4–13 százalékkal kevesebb háromszöget rajzol, mint eddig, 10–22 rajzolási hívással többet; Bahreinben a háromszögek száma nem változott, a hívások száma 9–11-gyel nőtt.

## 2026-12-31 — Nippon: a díszletek a helyükön, szabad kilátás az öbölre

- A Nippon is megkapta a `vizszintes:true` jelzőt (`lib/nippon-palya.js`, `scripts/props/nippon_palya_ki.py`): a szerpentintől kezdve az úthoz kötött díszlet, a hidak és a tokiói utcák eddig legfeljebb 10 méterrel
  a hozzájuk készült domborzat és partvonal előtt álltak. Az út vonala nem változott, a kiírt hossz 28 607 helyett 28 597 m.
- A Hakone Turnpike cseresznyefa-alagútjából végig szabad a kilátás a Fudzsira: ami fa az út felől a hegy elé esne, hátrébb áll és alacsonyabb (`lib/nippon-falu.js`). Az alagút saját véletlen sorozatból épül,
  így a pálya többi részének változása nem rendezi át.
- A távoli város (`lib/nippon-varos.js`) nem tehet házat közvetlenül az út mellé a yokohamai öbölparton és a Wangan vízparti szakaszán.
- A tokiói nedves út fényszalagja (`ts-nippon.webp`) az új méterezéssel és a mostani reklámtáblákkal újra elkészült.

## 2026-12-31 — Szépítés, 7. kör, közös elemek: térbeli pálmák és ciprusok, igazi homok és városi talaj, rácsos kijelzők

- **Pálmák és ciprusok:** a régi lapos, rajzfilmszerű képek helyén Blenderben készült datolya-, kanári, legyező- és kókuszpálma, valamint lángformájú ciprus áll (`scripts/props/palma_fak.py`,
  `assets/props/uj/p_fak.bin`, `assets/tex/p-*.webp`). Közel térbeliek és mozognak a szélben, távol saját felületirányú képek.
- **Minden pályán egyféle fák:** eddig csak a mért versenypályákon voltak térbeli fák. Most a Gardán, a városi és a kitalált pályákon is a `lib/lombok.js` rakja ki őket; az építés közben a `lombLista` gyűjti,
  a végén a `fakKirak()` teszi le. Házfalnak, az út fölé vagy kijelző elé nem kerül fa; szorosan a ház mellé karcsú legyezőpálma jut.
- **Talaj** (`lib/talaj.js`): Katarban és Bahreinben világos homok kavicsos foltokkal és szélfodrokkal, éjjel a kivilágított pályán kívül sötétebb; a homokos kifutó színe egyezik vele. A mért városi pályákon
  járdalapok, a lejtőkön és foltokban gyep.
- **Kijelzőtáblák:** a két rúdon álló fekete doboz helyett rácsos lábak betontalpon, esővédő tető és reflektorsor (`kijelzoAllvany`).
- **Javítva:** Monacóban a kikötő vize, a rakpart és a medence terasza nem ég ki fehérre; a lapos tetők közelről nem elmosottak; Budapesten nem csillog víz a házak között a járda helyén.
- A rajzolási munka mérve: a hívások száma Gardán 13–18-cal kevesebb a sűrű részeken, máshol néhány hívásnyi az eltérés; a háromszögek száma ±3 százalékon belül maradt.

## 2026-12-31 — Dolomitok és Helvetia: a díszletek a helyükön

- A két pálya helyeinek táblázata vízszintesen mért méterben készült, a játék viszont az emelkedővel együtt mérte az utat. Emiatt az úthoz kötött házak, korlátok, táblák, nézők egyre korábban álltak,
  mint a hozzájuk készült domborzat: a kör végére a Dolomitokon 52, a Helvetián 16 méterrel. Mindkét pálya megkapta a `vizszintes:true` jelzőt (`lib/dolomiti-palya.js`, `lib/helvetia-palya.js` és a készítő szkriptek).
- Az út vonala nem változott. A kör kiírt hossza a Dolomitokon 22 524 helyett 22 472 m, a Helvetián 25 655 helyett 25 639 m.

## 2026-12-31 — Szépítés, 6. kör, közös elemek: igazi reklámtáblák, gumisáv az ideális íven, természetesebb fák

- **Reklámtáblák és palánkok:** mind a tíz kitalált márka saját arculatot kapott (`lib/plakat.js`). A pálya melletti palánkon 8 méteres mezők váltják egymást: a pálya neve a saját színeiben és pályánként más három
  hirdető. Az óriásplakátok vasszerkezeten, beton lábakon állnak, a hátuljuk lemez. A fényfalas éjszakai pályák képe nem változott.
- **Gumisáv az úton:** a véletlenszerű fekete csíkok helyén egy felgumizott sáv követi az ideális ívet (`lib/gumi.js`): a féktávokon és a kanyarokban sötét, az egyenesekben halvány. Az aszfalt többi része tiszta.
- **Fák:** a lombos fák vázágai a törzs különböző magasságából indulnak, a korona nem pamacsokból áll, a levelek feleakkorák, az ágak a lomb alatt árnyékban vannak (`scripts/props/lomb_fak.py`).
  A riói virágzó fák és esőerdei lombok levélcsomói is finomabbak (`scripts/props/rio_fak.py`).
- **Égbolt:** nappal a naptól távolabbi ég nem sötétedik feketéskékbe.
- **Féktávjelzők:** új 150-100-50 táblák két oszlopon; a pálya összes ilyen táblája 42 helyett 2 rajzolási hívás.
- A rajzolási munka mérve ugyanannyi, mint eddig: a hívások száma ±3, a háromszögeké +0–3 százalék, a képek száma kevesebb. A gumisáv képe a menü után, üresjáratban készül el.

## 2026-12-31 — Szépítés, 6. kör: naplementés gerincek, melegebb ég, a tükröződés az új ablakfényekkel

- **Távoli hegyek naplementében** (Spa, Nürburgring, Suzuka, Silverstone, Monza, Imola, Le Mans, Daytona): a fényképes gerinc fekete vagy szürke, sima sáv volt. Most a nap felé átvilágított, meleg pára ül rajta,
  a hegyoldal fenyves rajzolatú, a gerincvonala fák csúcsaiból áll. Pályánként a `lib/looks.js` `hegyPara` mezője kapcsolja be, nélküle semmi nem változik (`lib/valos.js`: `GERINC…`).
- **Ég:** Monza és Imola sárgásszürke esti ege narancsosabb (`lombard`), Daytonáé sárga helyett narancs és rózsaszín (`florida`).
- **Nedves utak fényszalagja:** a 12 városi és éjszakai pályáé újra elkészült az új toronyházak, boxok és nézők fényeivel (`assets/tex/ts-*.webp`).
  A riói (Sambódromo) is: a pálya méterezésének javítása után a régi szalag kb. 100 méterrel elcsúszott a házaktól.

## 2026-12-31 — Nincs többé fal az úton; „Hűvösebb telefon” beállítás

Minden pályát végignéztünk 7 méterenként, mi áll az út fölötti sávban. Négy pályán volt valódi akadály, mind megszűnt:

- **Rio:** a domborzattáblák széléről lelógó hézagtakaró függöny nyolc helyen beért az alagutakba: ez volt a sötét fal, ponyva. Most az alagút fölött ér véget (`T.szoknya`, `lib/dolomiti.js`, `lib/rio-ut.js`).
  Az alagútszájak előtt álló földkúp, a szájban álló fák és a járatba lógó házak is eltűntek. A 2,3 km-nél az út fölötti átjáró nem a kereszteződés fölött állt: a pálya hossza a lejtőkkel együtt számolódott, a díszlet
  a térképi hosszal, a kör végére 113 m volt az eltérés. A Rio most térképi hosszal mér (`vizszintes`, 73 042 m). A Vista Chinesa pagoda talapzata nem ér az útra.
- **Garda és rövid Garda:** a hegy hálója átvágott az alagutakon (3640, 3764, 5617 m), a Tremosine-hajtűnél zöld földkúp állt az úton, és a felső barlang sziklája belógott az alsó szárra. A háló kimarad a járatból, a kúp és a
  belógó szikla helyén függőleges sziklafal áll az út mellett (`lib/garda.js`, `lib/garda-galeria.js`).
- **Hajtűk minden hegyi pályán:** a felső szár töltése nem emelkedhet kúpként az alsó útra (`lib/dolomiti.js`).
- **Nippon:** a két nagy szamurájszobor kőlépcsője átfutott az úton (9760 és 12 216 m); most a padkánál véget ér.
- **Új ellenőrzés:** `scripts/ellenor/utfal.cjs` bármelyik pályán megkeresi, mi áll az úton, és hibával tér vissza, ha van ilyen.
- **Hűvösebb telefon:** a beállítások között telefonon választható „Hűvösebb telefon — kisebb felbontás”. A következő rajttól kevesebb képpontot rajzol, ezért kevesebbet dolgozik a grafikus egység. Alapból kikapcsolva, a
  megszokott kép nem változik (`lib/kepor.js`, `lib/beallitas.js`).

## 2026-12-30 — Garda: igazi hegyek és naplemente; hűvösebb telefon; látható hátsó kerekek

- **Távoli hegyek a Gardán:** a sima, folt alakú dombok helyén a tó valódi hegyei állnak, a mért domborzatból előre elkészítve (`scripts/props/garda_hegy.py`, `lib/garda-hegy.js`): gerincek, vízmosások,
  erdő, kopár szikla, a túlparton falvak. A telefon ezeket eddig a rajt előtt maga számolta ki, most kész hálót kap. Vékonyabb a pára is, így látszik a rajzolatuk.
  Az egy-két kilométerre lévő dombokon lombkoronák és tisztások látszanak, éjjel pedig világítanak a túlparti házak ablakai.
- **Naplemente:** a citromsárga ég és pára helyett narancs és rózsaszín, minden pálya aranyórás egén.
- **Hátsó kerekek:** a lökhárító a gumi mögött feljebb és kijjebb ér véget, a világosabb futófelület pedig a gumi teljes szélességét kitölti (eddig a külső fele fekete maradt, és beleolvadt az autó aljába).
  Hátulról, menet közben is jól látszik mindkét hátsó kerék. A kipufogócsövek egyben emelkednek a lökhárítóval, nem ferdülnek el.
- **Melegedés:**
  - Az égbolt minden képpontjára lefutott a rajzolt felhők számítása akkor is, amikor a fényképes ég teljesen eltakarta. Kimarad.
  - A nap mellett három-öt halvány derítőlámpa világít; ezek teljes csillogásszámítása minden felület minden képpontjára lefutott. Matt felületen már csak a szórt fényüket számoljuk
    (`lib/derito.js`). A rajzolóprogramok rövidebbek, a fordításuk mérve 15–20 százalékkal gyorsabb.
  - A sziklák, füvek, lombok foltjait egy 256×256-os kész tábla adja, nem képpontonként újraszámolt véletlen számok (`lib/zajkep.js`).
  - Telefonon a rajt előtt egyszerre legfeljebb három rajzolóprogram fordul; eddig mind a száz egyszerre indult, és az összes processzormagot kihajtotta.
  - A saját autó és az ugyanolyan ellenfél képei telefonon egyszer kerülnek a memóriába (kb. 22 MB-tal kevesebb).

## 2026-12-30 — Szépítés, 5. kör: belátható boxok, igazi csarnokok és toronyházak, feliratos lelátóoldal

- **Boxépület:** a nyitott boxokba be lehet látni: hátfal képernyőkkel, szerszámos szekrény, mennyezeti fénycsövek, a legtöbben autó áll. Minden csapatnak saját színe és (kitalált) neve van a kapu fölött.
  Az emeleteken tükröződő üvegfal, erkélykorlát, fényes belső. Ahol a térképen nincs meg a valódi boxépület (például Miami, Spa, Red Bull Ring), a régi, elemekből sorolt helyett ugyanez az épület áll, a pálya ívét
  követve (`boxEpulet`, `lib/valos-hazak.js`).
- **Csarnokok:** színes sávos vagy bordás lemezfal, lábazat, ereszcsatorna, keretes redőnykapuk, néhány nyitva; a nagyokon cégtábla kitalált névvel.
- **Toronyházak és lakóházak:** háromféle tagolás (pillérek, erkélysorok, függönyfal), gépészeti szint, üzletszint, táblánként eltérő tükröződés, függönyök. Éjjel a szintek eltérő arányban, többnyire meleg
  fénnyel világítanak, távolról sem lesznek fehér pöttyök.
- **Lelátók:** az oldaluk a csupasz fehér beton helyett sötét, feliratos burkolat.
- **Ég:** Barcelona, Bahrain, Spa és Silverstone látóhatára citromsárga helyett narancs és rózsaszín (`scripts/props/egek.py`).
- **Nézők éjjel:** nem világítanak fehéren, látszik a ruhájuk színe.
- **Neon City:** a fák alatti lámpák lapos sárga kúpjai puha, fölfelé elfogyó fénnyé váltak.
- **Fű:** a kifutón a sötét, lapos foltok helyett szétnyíló szálú, a talajhoz illő fűcsomók nőnek.

## 2026-12-30 — Nedves neonutak telefonon is, szebb Nippon, sötétebb hegyi utak

- **Nedves út tükröződése telefonon:** eddig csak gépen tükröződött a nedves út, mert ahhoz az egész képet kétszer kell kirajzolni, és az a telefont melegíti. Most az utca két oldaláról előre
  elkészített fényszalagból (`lib/tukorsav.js`, `assets/tex/ts-*.webp`) tükröz: a neontáblák, lampionok, lelátók és kivilágított házak a valódi helyükön, a víztől függőleges csíkká nyúlva látszanak az úton,
  második kirajzolás nélkül. Nippon éjszakai Tokiója, a riói Sambódromo, valamint éjjel és esőben Szingapúr, Las Vegas, Monaco, Abu-Dzabi, Neon City, Dzsidda, Miami, Baku, Budapest, Qiddiya, Bahrein és Katar.
  Gépen ugyanez veszi át a szerepet, ha a lassulásvédelem kikapcsolta a valódi tükröt. Száraz úton nem számol semmit; esti nedves úton egy képkocka munkája mérve 4 százalékkal több (a teljes második kirajzolás ennek sokszorosa lenne). A fehér kirakatok fénye visszafogott, hogy a színes neon látszódjon. A szalagokat a `scripts/props/tukorsav.cjs` készíti a játék saját díszletéből.
- **Aszfalt:** a Nippon, a Helvetia és a Dolomitok útja a mintaképek szerint sötétebb, hűvösebb szürke; a Garda, a Rio és a Tátra világos, napszítta útja változatlan.
- **Nippon:** tisztább Fudzsi összefüggő hósapkával és kékeslila oldallal; ellenfényben átvilágló cseresznyevirágok a bordóra sötétedő távoli fák helyett; a Rainbow Bridge pilonja nem ég ki fehérre,
  látszanak a lemezei; a Tokiói-torony narancsvörös, nem sárga; naplementében az őszi domb is átveszi az alkony színét.
- **Mért versenypályák hegyei:** a távoli hegyoldalt és a távoli fákat a köd fehéresre mosta, ezért az Alpenringen fakó púp, Spában tószerű sáv látszott, és a közelebbi domb halványabb volt a mögötte
  álló hegyeknél. Most kékes légtávlatba vesznek, a messzi erdő foltos lomb (`lib/valos.js`: `valosTav`, `kodTav`; a távoli fák: `lib/lombok.js`). Sűrű ködben és esőben minden a régi.
- **Helvetia:** mélyebb zöld, foltosabb rétek; erősebb pára a távoli hegyeken; Luzernben a házsorok lábáig kövezett a talaj, a tóparti sétány gránitlapos.
- **Daytona:** esti, felhős ég az üres kék helyett.
- **Suzuka:** a hulló szirmok mérete a képernyőhöz igazodik; telefonon eddig két és félszer akkorák voltak.
- **Javítás:** az árnyékkép gyorsítása után a mélységkép írása kikapcsolva maradt, ezért ha a böngésző két képet rajzolt egymás után bemutatás nélkül, a régi mélység sötétkék lyukakat vágott az újba.

## 2026-12-30 — Szépítés, 4. kör: esti fények, levegős fák, élethű nézők, monacói alagút

- **Ég:** Spa, Silverstone és a Nürburgring áttört fényű esti eget kapott, a Garda és Monaco lágy tóparti eget, a Hungaroring felhős aranyórát. A többi égkép sávos tömörítési hibája eltűnt (jobb minőségben,
  az eredeti képből mentve). A Garda égszíne kevésbé harsány.
- **Fák:** a tölgy, bükk, hárs és nyár koronája kisebb lombcsomókból áll, résekkel és látható ágakkal; a korona belseje árnyékos, a törzs sötétebb. A közeli háló és a távoli kép ugyanabból a tervből készül
  (`scripts/props/lomb_fak.py`).
- **Nézők:** ruháik színe és világossága egyénenként eltér, a rikító sárga, zöld és kék eltűnt, a sorok alja árnyékos.
- **Lelátók:** minden lelátó elején szponzorfal áll. A kétféle fedett lelátó névtáblája eddig a falba süllyedt, most látszik.
- **Monaco, alagút:** a kapu előlapja a kivágás hibája miatt eddig nem rajzolódott ki. Most betonkapu áll ott felirattal, bent zománcozott falpanelek, a lámpák alatt meleg fénnyel; a mélye sötétebb.
- **Fű:** a közeli fűcsomók vékonyabb szálakból állnak, és a talaj színéből nőnek ki.
- Az árnyalók száma pályánként lényegében változatlan, új számítás nem került a képbe. Egy közeli lombos fa hálója 654–1094 háromszög helyett 562–992.

## 2026-12-29 — Kerekek: minden autó az úton ül, és hátulról is látszik a gumija

Versenyben a követő kamera olyan közelről és magasról nézte a saját autót, hogy az alja a kerekekkel együtt kilógott a képből, ezért lebegni látszott. Néhány autó valóban lebegett is.

- **Kamera:** a saját autó mögött kicsit hátrébb és alacsonyabban áll, így a két hátsó gumi és a kipufogó is a képben van.
- **Lebegés:** a Ferrari SF90 XX 20, a Mercedes-AMG One 27, a Peugeot 9X8 5 centivel az út fölött állt, mert a méretezés a ferdén álló alkatrészek befoglaló dobozából számolt. Most a valódi pontokból
  számol; minden autó legalsó pontja az út síkja.
- **Kerekek:** 15 modellnél a kerék egybe volt öntve a kasztnival, ezért nem forgott és nem kanyarodott. A mért kerékhengerek alapján külön alkatrész lett (`lib/kerekek.js`). A McLaren 720S GT3
  hiányzó jobb oldali kerekei a bal oldaliak tükörképei.
- **Hátsó sarok:** a lökhárító a gumi mögött feljebb ér véget, a saját autó gumijain kopott futófelület-mintázat van.
- **Melegedés verseny közben:** telefonon az alagutak és az esti szakaszok tükörképe kétszer akkora volt, mint az égbolté. A méret minden felület árnyalójába bele van írva, ezért az első alagútnál vagy
  sötétedéskor verseny közben újrafordult a fél készlet. Most egyforma (`lib/tukorkep.js`). Verseny közben készülő árnyaló: Garda 23 helyett 1, Rio 52 helyett 9, Dolomitok 20 helyett 2. A rajt előtt a Nippon
  167 helyett 113, a Helvetia 124 helyett 96 árnyalót fordít.
- **Garda felépítése:** a magasságszámítás nem keresi újra minden rácsponthoz a hidakat; a pálya mind a 78 hálófajtájának ellenőrző összege változatlan.
- **Fényszóró:** ahol sosem gyullad fel (nappal, száraz pályán, a menet közben sötétedő Nippon és Rio kivételével), ott egyetlen felület számításában sem szerepel.
- **Garda repkénye:** a játék többi részével közös faképet használ, nem tölti be másodszor.

## 2026-12-29 — Kevesebb munka megnyitáskor és a rajt előtt (melegedés)

A telefon rendszermonitora szerint a processzor a játék megnyitásakor és a pálya betöltésekor dolgozik teljes erővel, verseny közben nem. Ennek nagy része árnyalók (a felületek kirajzolását
leíró kis programok) fordítása volt, és ezek közül sok kétszer vagy fölöslegesen készült el. A kép közben nem változott: a műhelyé képpontra azonos.

- **Saját autó:** egy vágósík miatt minden anyagának külön árnyalókészlete volt, amely közvetlenül a rajt előtt, a lapot megállítva fordult le. A mostani belső nézet ezt a síkot sosem használja,
  így a saját autó és az ellenfelek közös készletet kapnak.
- **Régi belső nézet:** minden rajtnál felépült egy teljes, senki által nem látott beépített autó a saját képeivel. Már csak a `?nop0cock=1` kapcsolónál készül el, ahol tényleg látszik.
- **Menü:** a műhely padlójának tükörképe ugyanazokkal az árnyalókkal készül, mint maga a kép (`lib/studio.js`), nem egy második készlettel.
- **Lombos fák és fenyők:** fajtánként külön árnyaló helyett kettő van, az eltérések számként érkeznek (`lib/lombok.js`).
- **Gumifeliratok:** egy menetben rajzolódnak, kettő helyett.
- **Rajt előtti bemelegítő kép:** a betöltőképernyő takarja, ezért telefonon csak a sarkát színezzük ki; a feltöltés ugyanúgy megtörténik.

Mérve (alappálya, telefonos nézet): a menüben 28 helyett 19, az első körrel együtt összesen 118 helyett 90 árnyaló készül; a nagyokból 68 helyett 43. A rajt a mérőgépen 12,1 helyett 10,1 másodperc.

## 2026-12-29 — Verseny közben hűvösebb telefon: ugyanaz a kép, kevesebb munkával

A felbontás, a részletesség, az élsimítás, az árnyék és a képkockaszám változatlan. Csak olyan számítás maradt ki, amelynek nincs nyoma a képen (`lib/takarekos.js`).

- **Domboldalak, sziklák, erdők festése** (Dolomitok, Helvetia, Nippon, Rio, Tátra, Garda): eddig minden pontban kiszámolódott a szikla, a fű, az erdő, a város és a homok mintája is, akkor is,
  ha abból a pontban semmi sem látszott. Most csak az számolódik, ami ott látszik.
- **Árnyék:** a lágy szélhez pontonként 16 olvasás kell. A napos részeken, ahol nincs mit árnyékolni, most egy is elég; a naptól elforduló oldalakon egy sem kell.
- **Lámpák:** a kikapcsolt vagy hátulról sütő lámpa csillogását nem számolja ki.
- **Sorrend:** előbb a közeli tárgyak, az autók, fák és házak készülnek el, utána az út, a domboldal és a távoli hegyek, így a takarásban lévő részt nem kell kifesteni.
- **Helyek:** egy pályán 1500–15 000 tárgy van, és eddig mindegyiknek a helye újraszámolódott minden képkockában. Most csak azé, amelyik mozog és látszik.
- **Kerítés és gumifelirat:** képkockánként tizenkétszer épült újra az anyaguk, most egyszer sem.
- **Hó és víz számítása** a fákon, tárgyakon és az úton csak akkor fut, ha van hó vagy víz.

## 2026-12-29 — A Garda-tó a valódi úton

- **A vonal a mért valóság:** a Circuito del Garda eddig valódi helyek közt, de kézzel rajzolt út volt. Most Limonétól a Gardesana alagútjain, a Strada della Forra szurdokán, Pievén, Vesión és Voltinón át
  vissza Limonéig a valódi utakon fut, 20,8 km hosszan, 503 méterig emelkedve. A vonal átlagosan 6 centiméterre, a legszűkebb hajtűben 3 méterre követi a mért utat.
- **A rövid változat szakaszverseny lett:** ugyanennek az útnak az első 10,2 km-e, céllal Pieve főutcáján, mert a valóságban nincs rövidebb kör a tóparton.
- **A táj a térképi helyén:** valódi domborzat és partvonal, 1395 valódi ház a saját helyén, irányában és méretében, a 15 alagút és a hidak, a szurdok patakja, a túlpart falvai,
  és erdő ott, ahol a valóságban is erdő van. A délelőtti nap a tó felől süt.
- **Rajzolás:** az út hosszában darabolva készül, a távoli tárgyak nagyobb csoportokban, így a hosszabb pálya sem terheli jobban a gépet, mint a régi.
- **Régi mentés** a Garda-pályákon nem folytatható, mert megváltozott az út; a játék ezt kiírja.
- **Mérőkapu:** a `scripts/ellenor/palyavonal.mjs` már a két Garda-pályát is méri. A vonal más motoroknak (Unreal): `tracks/valodi-garda.json`.

## 2026-12-29 — Élesebb, filmszerűbb kép telefonon és gépen

Semmi nem került ki a játékból: minden pálya, díszlet, funkció és beállítás megmaradt. A legalsó képfokozat felbontása pontosan a korábbi.

- **Telefon:** eddig a kijelző felbontásának kevesebb mint felével, élsimítás nélkül rajzolt, ezért voltak fűrészesek az élek. Most jó telefonon másfélszer olyan finom (2,6-szor annyi képpont),
  simított élekkel. Az ég, a víz, a köd és a fények színe is helyes lett: eltűnt a nap körüli világos téglalap és a mesterkélten sötét ég, a telefon képe ugyanaz, mint a gépé.
- **Gép:** a „Gördülékeny” beállításban sem élsimítás, sem fényragyogás nem volt. Most négyszeres élsimítás, ragyogás, finomabb árnyék és nagyobb felbontású táblák, homlokzatok, lombok járnak hozzá.
- **Levelek, rácsok, kerítések:** a szélük lágy, nem recés.
- **Filmes színek:** gazdagabb kontraszt, hűvösebb árnyékok, melegebb fények, finom élesítés. Az ég nem ég ki: rajzosabb felhők, mélyebb kék és arany; a hegyi és tóparti túrák ellenfényben valóban aranylóak.
- **Kerek nap:** a nap és az udvara eddig szögletes foltnak látszott, mert az égbolt lapjain belül torzult a számítása. Most képpontonként készül, izzó, kerek nap lett belőle.
- **Garda-kör:** telt arany ég a hegyek fölött, fölül mély kék; a pára színe is ehhez igazodik.
- **Fenyők közelről:** a világosabb lucfenyő nem vált többé mentazöldre, amikor az autó a közelébe ér.
- **Műhely és garázs telefonon** a kijelzőhöz illő, finomabb felbontással.
- **Lassú gép védelme:** a rajt előtt, a betöltő képernyő mögött a játék megméri, mit bír a készülék, és a legszebb olyan képet választja, ami simán fut. Ha verseny közben mégis lassul, fokozatonként
  visszavesz, legfeljebb a korábbi képig (`lib/kepor.js`, ellenőrzése: `node scripts/ellenor/kepfokozat.mjs`). A képlánc: `lib/keplanc.js`.
- **Nem ég ki a kép:** a lapos napfényben az út (például Helvetia falujában) és a tenger (Monaco) fehérre égett; most látszik az aszfalt és kék a víz. Az éjszakai és esős tükröződés érintetlen.
- **Szünet:** szünetben is ugyanaz a kép látszik, mint verseny közben, nem változik meg a színe.

## 2026-12-29 — Gyorsabb indulás, nincs fekete képernyő, kevesebb memória

A látvány nem változott: a rajzolt minták képpontra azonosak, a menü, a garázs és a műhely ugyanúgy néz ki.

- **Indulás:** az oldal azonnal a műhely teljes képével nyit, és amint a menü használható, rögtön az látszik. Lassított telefonos próbán a menü 13 helyett 2–3 másodperc alatt áll készen,
  a másodszori indulás 1 másodperc körüli és nem tölt le semmit. A menühöz 142 helyett 5 fájl kell. A menüre többé nem ül rá betöltő ablak, és az autó neve az első pillanattól a helyes.
- **Rajt:** a gomb megnyomásától a rajtig végig látszik a pálya rajza és a haladó csík, fekete kép nincs. A betöltő képernyő mögött a játék nem rajzol, így minden erő a betöltésé.
- **Félig fekete kép:** ha a telefon elforgatáskor vagy teljes képernyőre váltáskor nem szólt a méretváltozásról, a kép fele üres maradt. A játék most maga is figyeli a méretét.
- **Memória:** pályaváltáskor az előző pálya modelljei, képei és terepe bent maradt, ezért minden új pályával nőtt a foglalás. Most felszabadul (Suzuka–Garda–Monza után telefonos beállítással 920 helyett 555 MB kép).
- **Akadás:** a távoli ellenfelek egyszerű alakja telefonon a betöltés alatt készül el, nem verseny közben (a leghosszabb képkocka munkája 191 helyett 24 ezredmásodperc).
- **Kiadás:** a `scripts/kiadas.mjs` a játék kódját egy tömör fájlba fogja (`k/jatek-<ujjlenyomat>.js`), a `sw.js` csak a megváltozott fájlokat tölti le, hálózat nélkül is indul. Fejlesztéskor az `index.html` változatlanul, közvetlenül fut.

## 2026-12-25 — Kiírjuk, melyik túra rövidített

- A Dolomitok, a Helvetia és a Nippon kártyáján, a főmenüben és a kezdőoldalon ott áll: „Rövidített túra”. A Garda-kör kézzel rajzolt út valódi helyek sorrendjében, ez is ki van írva.
- Rio és a teljes Tátra: „Valódi út, valódi hosszban”; a négy tátrai pálya: „Szakaszverseny 1/4–4/4”. A feliratok egy helyen, a `lib/turak.js` fájlban vannak.

## 2026-12-25 — A valódi pályák vonala a mért valóság

- **Hat kiemelt pálya új vonalon:** Monaco, Las Vegas, Yas Marina, Szingapúr, Baku és a Hungaroring eddig közelítő rajz volt (átlagosan 10–156, a legrosszabb helyen 23–322 méterre a valóditól).
  Most a mért középvonalon fut, valódi méretben, valódi magassággal, menetiránnyal és rajthellyel.
- **A másik 21 valódi pálya pontosabb forrásból:** a vonaluk átlagosan 1–3 métert igazodott. A játék vonala mind a 27 pályán átlagosan 1–4 centiméterre követi a mért vonalat
  (a legszűkebb kanyarokban legfeljebb 4 méter), a hosszok 0,55%-on belül egyeznek a hivatalossal.
- **A díszlet a térképi helyén:** valódi partvonal rakparttal és kikötött hajókkal, valódi épületek és utcák; Monaco alagútja zárt, boltozatos; a yas-szigeti szálloda az út fölött áll;
  Las Vegas gömbje és rácstornya, Szingapúr óriáskereke és szállodatornyai, Baku óvárosfala és tornyai a valódi helyükön.
- **Szabály minden kiadásra** (`AGENTS.md`, `docs/VALODI_PALYAK.md`): ami valódi pálya nevét viseli, annak a vonala a valóság. A mért vonalak más motoroknak (Unreal): `tracks/valodi-vonalak.json`.
- **Mérőkapu:** a `scripts/ellenor/palyavonal.mjs` mind a 27 pályát a nyers mért vonalhoz méri (`scripts/props/valos_vonal.json`), külső forrás nélkül is futtatható.
- **Kezdőoldal:** a körvonalak sűrűbb pontokból, a szűk kanyarok is látszanak.
- **Mentett verseny:** ha a pálya azóta új vonalat kapott, a régi állás nem folytatható, és a játék ezt megmondja. Négy helyen még a régi név látszott, ez is javítva.
- **Apró javítások:** pályaváltás után a lelátók hátfaláról eltűnt a kép; a támfalak felirata a jobb oldalon tükörírással látszott; havazásban a városi pályák talaja zöld maradt.

## 2026-12-25 — A pályák rajza a valódi, nem a tükörképe

- **Pályalista és főmenü:** minden pálya képe tükrözve látszott (a vezetett vonal jó volt). Most észak van felül, a mért versenypályák képe a sűrű mért vonalból készül,
  a rajttól célig vezető pályák végei nincsenek összekötve.
- **Kezdőoldal:** ugyanez a javítás mind a 43 körvonalon; a mért pályákét a `scripts/kezdolap_palyak.mjs` frissíti.
- **Mérőkapu** (`scripts/ellenor/palyavonal.mjs`): jelzi, ha egy valódi versenypálya vonala 5 méternél, hossza 0,5%-nál jobban eltér, fordított az iránya vagy máshol van a rajtja.
  Most hibás: Monaco, Las Vegas, Yas Marina, Szingapúr, Baku, Hungaroring (nincs mért vonaluk), Interlagos és Mexikóváros (rövidebbek 0,6-0,7%-kal).

## 2026-12-25 — Fiók, közös verseny és fizetés: elkészült alapok, kikapcsolva

- **Kapcsolók** (`lib/kapcsolok.js`): mindhárom rész áll. Így a menüben nem látszik semmi belőlük, és a játék semmilyen szervert nem hív.
  A bekapcsolás lépései és a szükséges döntések: `docs/FIOK_TOBBJATEKOS_FIZETES.md`.
- **Fiók** (`lib/fiok.js`): regisztráció, belépés, jelszócsere, adatletöltés, törlés; a karrier, a félbehagyott versenyek és a beállítások követik a játékost.
- **Közös verseny** (`lib/tobbjatekos.js`): szobakód, legfeljebb nyolc játékos, közös rajt, névtábla a barátok autója fölött, élő végeredmény.
- **Fizetés** (`lib/penztar.js`, `supabase/functions/`): Stripe vagy Paddle a saját fizetőoldalán; egy kinézeti termék, a támogatói csomag arany-fekete festéssel.
- **Szerveroldal** (`supabase/`): adatbázis soronkénti jogosultsággal, szerverfüggvények, helyben futó próbák.
- **Beállítások megőrzése** (ez él): a grafika, a nehézség, a vezetési segéd, a műhely beállításai és a legutóbbi autó a következő indításkor is megmaradnak.
- **Csapatrádió** (ez él): a játékost a saját nevén szólítja.

## 2026-12-25 — Kezdőoldal, új logó és ikon

- **Kezdőoldal** (`kezdolap/`): a www.rossaracing.com nyitólapja játékból felvett filmmel, a hat nagy túrával, a 43 pálya kirajzolt nyomvonalával,
  váltható időjárás-képekkel, a három saját autóval és az irányítással. Telefonra külön, kisebb film készült; ha a gép kevesebb mozgást kér, a film áll.
- **A játék címe:** `/jatek`. A telepített alkalmazás ezt nyitja; net nélkül a kezdőoldal címén is a játék indul.
- **Logó:** a ROSSA RACING logó a menü fejlécében és a betöltőképernyőn, az R jel a kapuk tábláin; az R lett az alkalmazás és a böngészőfül ikonja.
  A HENRISLABS név és a kos a csapaté: az autókon, a műhely falán és a kezdőoldal alján változatlan.
- **Kiadás:** a `scripts/kiadas.mjs` állítja össze a weboldalt; `node scripts/kiadas.mjs --helyi mappa` helyben is kipróbálható.

## 2026-12-25 — Valódi versenypályák, 3. kör: fény, éjszaka és élet 11 pályán

- **Aranyórás égboltok:** négy új, valódi felvételből színezett ég (`sky-arany`, `sky-sugar`, `sky-tort`, `sky-homok`), hozzájuk hangolt nappal és párával:
  Interlagos, Montréal, Sanghaj, Mexikóváros, Bahrein, Katar, Barcelona, Austin. Készítő: `scripts/props/egek.py`.
- **Éjszaka:** a város derengése a látóhatáron, világító ablakok a távoli toronyházakon, utcafények; Bahreinben és Katarban tűzijáték, lézer, fényfüzéres pálmasor,
  Katarban és Bahreinben világító kapuk az út fölött. Futam közbeni időváltásra is felkapcsolnak.
- **Élet a pálya körül** (`lib/valos-elet.js`): lassan úszó hőlégballonok (Austin, Barcelona, Mexikóváros, Melbourne, Katar), sivatagi sátortáborok, kempingek,
  néződombok, Sanghajban lampionsorok az út fölött. A tárgyak kikerülik a valódi épületeket, a vizet és a bukótereket.
- **Kilátás:** Miamiban megnyílik az utca a stadion felé, Montréalban fák nélkül látszik a rácsgömb; nagyobb, közelebbi városkép Interlagosnál és Montréalnál.
- Ellenőrizve: teljes futam mind a 11 pályán és Spában, mentés és folytatás Katarban, Rio pálmái, esős, éjszakai és telefonos kép.

## 2026-12-25 — Új név: ROSSA – Realistic World Car Tour
- **Név:** a menüben, a versenykijelzőn, a reklámtáblákon, neonokon, molinókon, rajttáblán, graffitiken és a telepített alkalmazásban is ROSSA, illetve ROSSA RACING áll az APEX helyén. A menüben a név alatt az alcím is látszik.
- **Egy beállítás:** a név, az alcím, a cégnév és a weboldal a `lib/marka.js` tábláiból jön; a képekbe égetett nevek helyére a játék rajzolja az aktuálisat.
- **Jel:** a pályák fölötti kapukon a régi „A” alakú jel helyén a név kezdőbetűje áll dőlt táblán, mellette az alcím.
- **Weboldal:** www.rossaracing.com. A mentett karrier megmarad, de címenként külön tárolódik: a régi címen szerzett haladás az új címen nem jelenik meg.

## 2026-12-25 — Valódi versenypályák, 2. kör: valódi épületek, bukóterek, jellegzetes helyek
- **Bukóterek:** a kanyarok külső ívén széles kavicságyak és aszfaltos kifutók, kijjebb tett korláttal; a szélességük az érkezési sebességhez igazodik.
- **Épületek:** 21 pályán a térkép szerinti lelátók, boxutcák, hangárok, házak és belső utak állnak a helyükön, a valódi alaprajzukkal.
- **Monza:** a régi, döntött ovál maradványai és a hídja a pálya fölött. **Nürburgring:** a várrom a hegyen, a Karussell betonlapjai, útra festett üzenetek.
- **Red Bull Ring:** kosszobor a kapuíven. **Suzuka:** óriáskerék és hullámvasút mozgó kocsikkal. **Le Mans:** az abroncs alakú híd.
- **Víz és hó:** a tavak és folyók hulláma távolodva kisimul, mélyebb színű a víz; havazásban a háztetők is fehérek. Éjjel a boxépületek ablakai egyenletesen világítanak.
- **Javítás:** hosszú pályáról rövidebbre váltva nem akad el a játék a kifutók számításánál; a Hungaroring lelátóinak száma a régi.
- **Silverstone:** a Wing boxépület. **Daytona:** emeletes, üvegezett lelátósor. **Zandvoort:** víztorony, narancsszínű füst. **Imola:** a Rocca.

## 2026-12-25 — Valódi versenypályák, 2. kör: jellegzetes helyek 11 pályán
Saját Blender-modellek a valódi helyükön (`lib/valos-vilag.js`, `scripts/props/vilag_modellek.py`):
- **Austin:** 77 m-es kilátó vörös csőfátyollal, lábánál szabadtéri színpad. **Miami:** stadion a pálya közepén. **Mexikóváros:** rézkupola, a stadionszakasz fölött papírzászlók.
- **Montréal:** rácsgömb, bordás szigeti palota, acélhíd, belvárosi látkép, vitorlások. **Melbourne:** a belváros tornyai, vitorlások a tavon. **Interlagos:** lakótornyok a dombokon, víztorony, adótornyok.
- **Sanghaj:** két szárnyhíd a célegyenes fölött, lótusztetők. **Bahrein:** kerek torony sátortetővel. **Katar:** arany aréna és félhold-torony. **Barcelona:** fűrészfogas sziklahegy.
- **Dzsidda:** a tengerre épült mecset; a víz felőli oldalon szabad a kilátás, a felhőkarcoló-fal eltűnt.
- Hét pályán a sorsolt dobozvárost a valódi irányban álló látkép váltja. A távoli fák nagyobb csoportokban rajzolódnak (Melbourne: 69 helyett 20 rajzolási hívás).
- A külső modellű autók letöltése nem függ a webcímtől: a saját címen (nem `vercel.app`) sem indul előtte fölösleges, 404-es kérés.

## 2026-12-25 — Valódi versenypályák: valódi lombú erdők (22 pálya)
- **Fák:** a mért pályákon a lapos fakártyák helyett Blenderben készült tölgy, bükk, hárs, nyár, erdeifenyő, luc és bokor áll: közel levélcsomós modell, távol a kamera felé forduló kép saját fénnyel.
- **Fasorok:** a barnás, régi platánok helyén ugyanez a fakészlet.
- **Árnyék:** sűrű erdőben a fák alatti árnyékfoltok már nem adódnak össze feketére.
- A pálmák, a bambusz és a sivatagi bokrok, valamint a többi pálya fái változatlanok.

## 2026-12-25 — Grande Prêmio do Rio, 7. látványkör: élő közönség, valódi utcakép
- **Közönség minden pályán:** új, Blenderben készült nézők természetes testtartással, nyári ruhában, sapkában; van, aki telefonnal filmez, integet, ugrál vagy tapsol. Az ünneplők mozognak, nyolc testhelyzet az eddigi öt helyett.
- **Parkoló autók (Rio):** ferdehátú, szedán, sárga taxi kék csíkkal, terepes és kétszínű kisbusz, fényes fényezéssel, tükröződő üveggel, felnivel.
- **Megváltó:** a Paineiras-úton több szakaszon a teljes szobor látszik az út fölött.

## 2026-12-25 — Valódi versenypályák: pontos vonal, valódi méret, valódi táj (22 pálya)
Spa, Silverstone, Monza, Suzuka, Interlagos, Austin, Zandvoort, Red Bull Ring, Bahrein, Dzsidda, Melbourne, Sanghaj, Miami, Imola, Barcelona, Montréal, Mexikóváros, Katar, Le Mans, Daytona, Nürburgring Nordschleife és a ROSSA Alpenring.
- **Nyomvonal:** a pályák a valódi, térképen mért vonalukat követik, kicsinyítés nélkül. A Nordschleife 20,7 km, Le Mans 13,6 km, Spa 7 km. A rajtvonal és a menetirány is a valódi.
- **Emelkedők:** a valódi szintkülönbségek: Spa 105 méter, a Nordschleife 288 méter. Suzukában a pálya hídon keresztezi önmagát.
- **Táj:** a dombok, erdők, tavak, folyók és tengerpartok a helyükön vannak. Melbourne-ben a tó, Montréalban a sziget, Dzsiddában a tengerpart látszik.
- **Települések:** ahol a valóságban házak állnak, ott a játékban is házak állnak.
- **Döntött kanyarok:** Daytona meredek fala és Zandvoort két döntött kanyarja.
- **ROSSA Alpenring:** a kitalált pálya új, valódi méretű vonalat kapott egy alpesi völgyben.
- **Mentett versenyek:** az új nyomvonalú pályákon a régi mentés nem folytatható, a játék ezt jelzi.

## 2026-12-25 — Grande Prêmio do Rio, 6. látványkör: valódi lombok, összefüggő őserdő
- **Fák:** a korona Blenderben, valódi levelekből készült levélcsomókból áll; természetes törzsek és ágak, kevesebb háromszögből.
- **Távoli erdő:** nyolc új, Blenderben sütött fa- és erdőkép saját felületiránnyal; a domboldalakat egybefüggő őserdő borítja a gömbölyű bokrok helyett.
- **Fény:** a lombok árnyékos oldala nem fullad feketébe, éjszaka pedig nem világítanak a fák.
- **Megváltó, Cascatinha:** eltűnt a téglaház a szobor mellől, a vízesés elől kikerültek a fák.

## 2026-12-25 — Grande Prêmio do Rio, 3–5. látványkör: élő város, gránitfal, óriás vízesés
- **Házak:** a Blenderben sütött homlokzatokkal változatos irodaházak, erkélyes tömbök, spalettás gyarmati épületek állnak az egyforma ablakrácsok helyén.
- **Utcai élet:** kávézóteraszok színes, rojtos napernyőkkel, parkoló autók, járókelők végig a városi járdákon.
- **Fák:** finom, rétegzett levelek, természetes zöldek; a városi fák nem hajlanak az út fölé és nem takarják a házakat.
- **Niemeyer út:** az útra szakadó gránitfal, a párkányain pálmák és virágzó bokrok; a másik oldalon szabad kilátás a tengerre.
- **Cascatinha:** szélesebb, magasabb vízesés; a domboldalakon az elkent fű helyén aljnövényzet és szikla.
- **Vista Chinesa, Corcovado:** nagyobb pagoda teraszán nézősereg; a Megváltó csupasz gránitcsúcson áll.
- **Flamengo és Botafogo:** pálmasoros, korláttal szegett sugárút; a szambastadion lelátói nem lógnak az út fölé.
- **Fény:** melegebb nappal, sötétebb aszfalt, narancs-bíbor alkony, világosabb hajnal; a zászlók felirata hátulról sem tükröződik.

## 2026-12-25 — Grande Prêmio do Rio, 2. látványkör: festett falak, valódi erkélyek, látható Megváltó
- **Betonfalak:** a szürke városi falakon copacabanai hullámmozaik, kék-fehér csempe, trópusi levelek és színes mértani minta váltakozik.
- **Megváltó-szobor:** a Paineiras úton teljes egészében látszik a vezetőülésből, és a Botanikus kert felől messziről is felismerhető.
- **Házak:** az út mentén valódi, kiugró erkélyek, párkányok és előtetők; színesebb homlokzatok, polcos kirakatok, cégtáblák, visszafogottabb falfestmények.
- **Este:** az utcalámpák, ablakok és kirakatok már alkonyatkor és hajnalban is világítanak.
- **Fák:** közelről apróbb levelek, szabálytalan koronák; a meredek domboldalak szürke foltjai helyén erdő.
- **Rajt:** a lelátó a célvonalon túl is folytatódik.
- **Javítás minden pályán:** egy-egy vakító képpont körül nem jelenik meg fehér négyzet.

## 2026-12-25 — Grand Prix Nippon, 6. kör: lángoló naplemente, élő ablakok, mély vizű tó
- **Festett égbolt:** a Yokohama-öböl fölött narancs és bíbor felhősávok lángolnak, a rajtnál rózsás reggel, az Asi-tónál aranyló horizont fölött kék ég.
- **Éjszakai Tokió:** a kivilágított ablakok mögött mennyezetlámpás szobák, irodák, félig leengedett redőnyök látszanak. A távoli házak sötétebbek, melegebb és ritkább fényekkel; a neonutca nem fullad lilába.
- **Hídpilonok:** hegesztett acéllemezek, csavarsorok, lefolyó por; a belső oldalt mossák a reflektorok. A Yokohama Bay Bridge-nél eltűnt az úton átfutó fehér fénycsík.
- **Asi-tó:** sötét, mély víz, benne az erdő és az ég tükre, a nap alatt apró csillanásokkal.
- **Útfestés:** közelről kopott, szemcsés a Hakone szerpentin színe és a narancs felező is.
- **Szentélyhágó:** a gömb alakú lombos fák helyén cédrusok állnak.
- **Telefon:** világosabb város, több és fényesebb tűzijáték.
- **Terhelés:** kevesebb teljes részletességű fa rajzolódik egyszerre a virágalagútban és az őszi erdőben.

## 2026-12-25 — Grand Prix Nippon, 5. kör: őszi Hakone Turnpike, új Fudzsi, látványos hídátkelés
- **Hakone Turnpike:** hét egymás alatti hajtű az őszi erdőben. Vörös, narancs és sárga juharok érnek az útig, kékes aszfalt, a kanyarokban bordó lassítócsíkok, dupla sárga felező ferde fehér jelekkel, nyilak, japán „lassíts” felirat, hulló őszi levelek. Lejjebb néhány nagy kanyar teljes szélességben vöröses burkolatú. A pálya így 28,6 km.
- **Fudzsi:** új, részletes hegy: szabályos ívű kúp lapos csúccsal, lefutó hónyelvekkel, lilás oldalakkal és párás lábbal; az Asi-tó tükörképe is ezt követi.
- **Rainbow Bridge:** áttört fémkorlát, mögötte látszik az öböl; piros-fehér szegély, fehér jelek az út szélén, gyöngysor a tartókábeleken, zöldesfehéren megvilágított pilonok, közeli felhőkarcolók. A Tokiói-toronyra a hídról és a célegyenesből is szabad a kilátás.
- **Tűzijáték:** hosszú, ívelt fénycsíkok, aranyfűz és színes robbanások megvilágított füsttel; fényük a vízen csillog.
- **Éjszakai város:** a távoli házak ablakai rendes ablakoknak látszanak, a látóhatár fölött dereng a város fénye.

## 2026-12-25 — Grand Prix Nippon, 4. kör: természetesebb színek, világos hidak
- **Cseresznyevirág:** halványabb, természetesebb rózsaszín közelről és távolról is.
- **Reggeli ég:** nem ég ki fehérre a rajtnál és a tónál, látszik a színátmenete; telefonon sem rikító sárga.
- **Asi-tó:** sziklatömbök az álló szamuráj lábánál és az út mentén.
- **Yokohama Bay Bridge:** narancsosabb, bíborabb naplemente.
- **Éjszakai út:** a lámpák fénye tényleg megvilágítja az aszfaltot a hidakon és a gyorsforgalmin; eddig túl halvány volt. Aszakuszában erősebb a lampionok fénye az úton.

## 2026-12-25 — Grande Prêmio do Rio: Copacabana – Tijuca – Sambódromo
- **Új pálya:** 73 km-es kör Rio valódi utcáin: Copacabana, Ipanema, Niemeyer, Joá, Vista Chinesa, Cascatinha, Paineiras, Lapa, Sambódromo, Botafogo.
- **Nevezetes helyek:** a Cukorsüveg a célegyenes végében, a Megváltó a hegycsúcson, vízesés az út mellett, fehér vízvezeték sárga villamossal, falfestmények, sikló és vitorlások.
- **Karnevál éjszaka:** világító jaguár és főnix kocsi, tele lelátók, fénykévék, színes füst, konfetti és szambadob.
- **Esőerdő:** óriásfák, lila és sárga ipék, monstera, banán, hibiszkusz, arapapagájok, köd és napsugarak, nedves út.
- **Egy kör egy nap:** délelőtti strand, délutáni erdő, naplementés belváros, éjszakai szambastadion, hajnali cél.

## 2026-12-25 — Grand Prix Nippon, 3. kör: virágalagút, szikrák, aranyló tó
- **Összeboruló cseresznyefák:** a Hakone Turnpike fölött nagyobb, szélesebb koronák zárnak össze.
- **Festett sárkányfejek:** vörös homlok, tusrajz a pofán.
- **Piros-fehér rázókő** a kanyarok belső ívén és a szűk kanyarok kijáratán.
- **Szikrák:** nagy tempónál a fenéklemez szakaszosan szikrát húz, az ellenfeleké is.
- **Asi-tó:** mélyebb smaragd víz, a nap alatt arany csillogással.
- **Este:** a hegyek és a távoli erdő átveszik az alkony színét, a házfalakra alulról felkúszik az utca fénye, több ablak világít, egyszerre több tűzijáték látszik.

## 2026-12-25 — Grand Prix Nippon, 2. kör: fények, köd, sárkányok
- **Aranyló reggel:** a rajtnál, a virágalagútban és az Asi-tónál elölről, balról süt az alacsony nap; a cseresznyefák, a szobor és az út meleg ellenfényben állnak.
- **Szentélyhágó:** mohás, repedezett kőszobor valódi kőtömb talapzaton, fénypászták a cédrusok közt, gomolygó köd, nedvesen csillogó út.
- **Yokohama Bay Bridge:** kék fénnyel alulról megvilágított pilonok, közel kétszer annyi, vékonyabb kábel, felfestett sávok, bíborabb alkony. A Rainbow Bridge pilonjai is fényt kaptak.
- **Aszakusza:** belülről világító, drótvázas papírsárkányok, az első feje az út felé fordul.
- **Éjszakai Tokió:** a neon, a lampionok és a görögtűz megfesti a házakat és az utat, erősebb a fények ragyogása; a célnál piros és fehér füst száll a lelátók fölött.
- **Közelebbről is szebb:** a virágfürtök és a fenyőágak nem egyszínű lapok, a kéreg rostos.

## 2026-12-25 — A teljes Tour de Tatras egyetlen pályán
- **Új pálya:** Zakopane – Pribylina, 117,3 km a valódi úton, megállás és újratöltés nélkül. A négy szakasz pontosan egymáshoz illik; külön-külön is választhatók maradtak.
- **Egy nap íve:** reggel Zakopanéban, dél és meleg délután Ždiarnál, zápor Smokovecnél, aranyfény Važecnél, lila alkony és tűzijáték a célban.
- **Szakaszváltás menet közben:** a következő szakasz tája a háttérben, kis adagokban épül, és a szakaszkapunál, völgyi ködben cserélődik. Az elhagyott táj memóriája felszabadul, így egyszerre legfeljebb két szakasz van a gépben. Ha egy lassú gép nem készül el időben, a játék rövid töltőképernyővel megvárja.
- **Mentés:** a futammentés itt is működik; mentett versenynél rögtön az a szakasz épül fel, ahol a játékos járt.
- **Üzemanyag és gumi:** a hosszú túrán lassabban fogynak, mert nincs boksz.

## 2026-12-25 — Grand Prix Nippon: Fudzsi – Hakone Turnpike – Tokió
- **Új pálya:** 27,8 km rajttól célig, egyetlen menetben reggeltől éjszakáig: Fudzsi, cseresznyefa-alagút, Asi-tó, ködös szentélyhágó, Yokohama Bay Bridge, Rainbow Bridge, Sindzsuku, Aszakusza.
- **Két szamuráj-kolosszus:** egy 35 méteres álló bronzszobor a tónál és egy 30 méteres térdelő kőszobor a szentély hajtűkanyarjában.
- **Éjszakai Tokió:** esős neonkanyon, tükröződő aszfalt, tűzijáték az öböl fölött, lampionfüzérek, világító sárkányok, dobszó.
- **Hulló szirmok:** az elhaladó autó örvénye felkapja őket.
- **Képhűség:** ágas-bogas cseresznyefák, szélnyírta fenyők, rózsaarany hajnali ég, nézők a rajt fölötti töltésen, torii a tóban, cédruserdő a térdelő szobor körül, sötét, kivilágított városkép, sűrűbb tűzijáték.
- **Javítva:** másik hegyi pályáról tátrai pályára váltva elromlott a kép fényereje és hibát jelzett a hang; a pálya állapotát a játék most csak a felépülése után frissíti.
- Leírás: `docs/NIPPON.md`.

## 2026-12-25 — Futammentés és a Tour de Tatras utolsó szakasza
- **Futammentés minden pályán:** szünetben a MENTÉS ÉS KILÉPÉS gomb elteszi a verseny teljes állását (minden autó helye, sebessége, köre, gumija, üzemanyaga, sérülése, az idő és a beállítások). A főmenü MENTETT VERSENY kártyájáról folytatható: a játék szünetben tölti vissza, a FOLYTATÁS után 3-2-1 van.
- **Önműködő mentés:** 20 másodpercenként és minden szünetnél, így a lap bezárása vagy összeomlása után is megvan a verseny. Célba érés és kilépés törli; a kézi mentés csak célba éréskor vagy a ✕ gombbal törlődik. Legfeljebb 10 mentés fér el, csak ezen a gépen, ebben a böngészőben.
- **Új pálya:** Liptó és a finálé, Mengusovce – Važec – Pribylina, 41,3 km a valódi úton, rajttól célig. Ezzel a teljes tátrai túra kész.
- **Fények:** délutánból aranyfény, naplemente Važec után, lila alkony, esti cél füzérekkel, tűzijátékkal és gőzmozdonnyal.
- **Út mente:** 254 méteres kivilágított alagút, 21 híd, 7 felüljáró, bölények, szarvasok, tehenek, szénaboglyák.
- **Javítva:** a szünet gombjait többé nem takarhatja el a töltőképernyő; telefonon a gombok a szünet tetején vannak. Alacsony ablakban a főmenü kártyái nem csúsznak egymásra, az oszlop görgethető.

## 2026-12-24 — Tour de Tatras, Podhale: Zakopane – Poronin – Bukowina Tatrzańska – Jurgów
- **Új pálya:** 26,1 km a valódi úton, rajttól célig; ez a túra első szakasza, a célja a határ előtt van, ahol a `tatra` pálya kezdődik.
- **Gorál falvak:** faházak, pajták, templomok és kápolna a csomag valódi helyein; távolról egyszerűbb alakjuk látszik, hogy a gép bírja.
- **Fények:** aranyló reggel Zakopanéban, völgyi köd Olczánál, tiszta délelőtt Bukowinától, a végén a havas Tátra szemben.
- **Út mente:** a poronini felüljáró, amely alatt az út saját maga alatt megy át, két további völgyhíd, gyaloghíd, két bölénylegelő, medvék, szénaboglyás rét. Lengyel, zöld helységnévtáblák.
- **Gyorsabb pályaépítés:** a foglalt helyek keresése rácsból megy, nem végignézi az összeset.
- Források a Licencek lapon és a `docs/TATRA.md` fájlban.

## 2026-12-24 — Tour de Tatras, Szabadság útja: Tatranská Lomnica – Starý Smokovec – Mengusovce
- **Új pálya:** 21,1 km a valódi úton, rajttól célig, a Gerlach, a Slavkovský štít és a Kriváň valódi gerincei alatt.
- **Tátrai villamos:** a valódi vágány és felsővezeték végig az út mellett fut, rajta járó piros szerelvényekkel, megállókkal.
- **Átvonuló zápor:** Smokovecnél sötét felhők, eső, vizes, csúszósabb út és távoli mennydörgés; utána kitisztul, szivárvány áll be, a völgy arany fényben, a cél alkonyban van.
- **Út mente:** két völgyhíd pilléreken, rácsos gyaloghíd kőtornyokkal, szarvasok, tehenek, bölények; hat helyen kilátás nyílik a hegyláncra.
- **Javítva:** az eltolt helyzetű tárgyakat a játék tévesen takartnak vette, ezért nem látszott például a patak a határhíd alatt. Nyárra zöldek a vörösfenyők is mindkét tátrai szakaszon.
- Források a Licencek lapon és a `docs/TATRA.md` fájlban.

## 2026-12-24 — Tour de Tatras, első szakasz: Jurgów – Ždiar – Tatranská Lomnica
- **Új pálya:** 28,2 km a valódi út nyomvonalán, kicsinyítés és körré zárás nélkül, rajttól célig. Útvonal: OpenStreetMap; domborzat: Copernicus magassági adatok, a Magas- és a Bélai-Tátra valódi gerinceivel, hófoltokkal.
- **Helyszínek:** rácsos határhíd a patak fölött, Ždiar faházai és kolibája, viadukt és vízesés a kotlinai szurdokban, bölénylegelő, naplemente Tatranská Lomnicában. A 723 épület, a kerítések és az állatok az átadott csomag valódi helyein állnak.
- **Fény és hang:** tiszta dél, meleg délután, borult és nedves szurdok, naplemente; vízesés, patak, kolomp és bölény hangja a maga helyén.
- **Eltérés a valóságtól:** az úttest 7,7 helyett 9 m széles, hogy két autó elférjen egymás mellett.
- **Telefon:** a pálya 24 helyett 7 MB modellt tölt le.
- Források a Licencek lapon és a `docs/TATRA.md` fájlban.

## 2026-12-24 — Nyílt (rajttól célig tartó) pályák alapja
- A pályaleírás `nyilt:true`, `rajt` és `cel` (méter) mezőivel a pálya nem záródik körbe: egy menet van, a célvonal után kifutó, a két végén megáll az autó és a mezőny. A zárt pályák számítása változatlan.
- Új pálya még nincs benne; ez a tátrai pálya előkészítése.

## 2026-12-24 — Helvetia 2: saját svájci arculat
- **Hegyek:** hűvös, sötét kőzet, havas csúcsok és hókuloárok, zöld párkányok; a lapos tetejű tömbök helyett csúcsok és lejtős völgyfalak.
- **Növényzet:** a vörösfenyő helyett bükk és nyír a tavaknál és a völgyekben, parcellás kaszálók, virágfoltok, platánsor a luzerni rakparton.
- **Hegyi vasút:** piros motorvonat két szakaszon az út mellett, kőviadukton (Grindelwald–Lauterbrunnen, Interlaken előtt).
- **Falvak:** új berni parasztház íves oromzattal, a házak a homlokzatukat fordítják az út felé, a távoli házakon is van erkély; havasi kürtösök, sárga túratáblák, siklóernyősök.
- Más pályán nincs változás.

## 2026-12-24 — Új pálya: Grand Prix Helvetia
- **25,6 km Grindelwaldtól Luzernig:** Eiger, Lauterbrunnen, Iseltwald, Brünig, Lungern, Bürgenstock, Hergiswil, Museggmauer, Seebrücke, Kapellbrücke. A rajt Grindelwaldban van, a cél a luzerni rakparton.
- **Blenderben készült hegyek és épületek:** 16 hegytömb, faházak, óvárosi házak, tóparti kastély, várfal, fedett fahíd víztoronnyal, templomok, szállók, gőzhajó.
- **Négy gleccsertó és a Staubbach-vízesés:** a vízesés permete vizes foltot hagy az úton, ott csúszósabb.
- **Napszakváltás egy körön belül:** délelőtti rajt, délutáni tavak, naplemente Hergiswilnél, alkonyi befutó kivilágított várossal.
- Más pályán nincs változás. Részletek: `docs/HELVETIA.md`.

## 2026-12-24 — Kármentés 21: kormányirány, éles pilótafülke, ép festés minden autón
- **Kormány:** a pilótafülkében a kormány és a kerekek arra fordulnak, amerre a játékos kormányoz (eddig fordítva).
- **Felbontás:** minden nézet ugyanazzal a felbontással indul. Lassú gépen előbb a látványelemek és a tükör frissítése esnek vissza, a kép csak utána és kevéssé; ha a gép bírja, visszajön a teljes minőség.
- **Autók festése:** a minta a karosszéria simított alakját követi, ezért a tagolt autókon sem esik szilánkokra; a kos, a rajtszám és a HENRISLABS felirat minden autónál a saját ajtajához és sárvédőjéhez igazodik, ahol pedig nem férne el, lemarad (`lib/livery.js`).
- **McLaren 720S:** a kereket eltakaró fekete hengerek eltűntek; az Audi láthatatlan segédvonalai sem terhelik a gépet.
- **Garázs:** élesebb kirajzolás, gyenge gépen magától visszavesz.

## 2026-12-24 — Kármentés 20: új kezelőfelület, műhely, autófejlesztés, bevételi terv
- **Új menü:** Blenderben épített műhely a háttérben, benne a saját, forgatható autóddal; Verseny, Garázs, Műhely, Bolt, Pilóta (`lib/felulet.js`, `lib/studio.js`).
- **Autófejlesztés:** nyolc alkatrész, egyenként négy szint; a hatásuk a köridőben is mérhető, mellette ingyenes beállítás.
- **Festés:** nyolc minta, öt fényezés, felniszín, aláfény, nitróláng, rajtszám; a versenyen és a pilótafülkéből is látszik (`lib/festek.js`).
- **Kredit, szintek, napi feladatok, szponzorok, ingyenes szezonút** (`lib/karrier.js`). Valódi pénzt a játék nem kér; a bevételi terv: `docs/BEVETEL.md`.
- **HENRISLABS** mindenhol egybeírva, #FF0000 színnel; a kos mögött sehol nincs háttér.
- **Javítva:** a „Körbenézek” üres tájat mutatott, amíg a pálya nem épült fel. Részletek: `docs/KARMENTES_20.md`.

## 2026-12-24 — Dolomitok 3: felvonók, szerpentin, esti befutó, szállodák
- **Falzarego:** nagy piros függőkabinok járnak az út fölött a Lagazuoi peremére, a csúcson állomásépülettel.
- **Gardena:** a hajtűk fölött sárga kabinok, terméskő támfalak, menedékház; ritkább erdő, hogy az egymás fölötti utak látsszanak.
- **Esti befutó:** fényfüzérek, lámpák, reflektorok és görögtűz tükröződnek a nedvesen csillogó úton; kockás és olasz zászlók, sűrűbb nézősereg, FINISH felirat. A csillogás a tapadást nem változtatja.
- **Szállodák:** virágos erkélyek, cégtáblák, fali lámpák, sarokkövek, padok, virágládák.

## 2026-12-24 — Dolomitok 2: pontosabb hegyek, élőbb út mente
- **Újrafaragott hegyek:** a sziklafalakat víz- és omlásszimuláció formálja, alattuk valódi törmelékkúpok; a csúcsok körül felhőpárák úsznak.
- **Út mente:** törpefenyő, kibukkanó sziklacsoportok, nagy tömbök a hágókon, részletesebb gyep, változatosabb fenyők és vörösfenyők.
- **Épületek:** új Valparola-erőd zászlókkal és új Badia-kastély kerek bástyával; parkolók autókkal, fehér sátrak a rajtnál, betonfal fugákkal és guminyomokkal.
- **Alkony:** narancs horizont, ibolya felhők, csak a csúcsok izzanak.
- **Javítás:** verseny közben hosszabb pályáról rövidebbre váltva nem fut hibára a vezetéssegéd.

## 2026-12-24 — Új pálya: Gran Premio delle Dolomiti
- **22,5 km-es hegyi kör:** Cortina, Falzarego, Valparola, Badia, Corvara, Gardena, Sella, Pordoi, Arabba, Colle Santa Lucia, Giau.
- **Blenderben készült hegyek és falvak:** 19 sziklatömb, szállók, menedékházak, harangtorony, templom, kastély, erőd, felvonók, tengerszem, tehenek.
- **Napszakváltás egy körön belül:** délelőtti rajt, déli hágók, alkonyi izzó sziklák a Giaunál, kivilágított ablakok és füst a célnál.
- **Magashegyi levegő:** a hágókon kisebb a leszorítóerő, a légellenállás és a motorerő; az árnyékos szakaszokon olvadékvíz. Más pályán nincs változás. Részletek: `docs/DOLOMITOK.md`.

## 2026-12-24 — Kármentés 19: gáz és kormány, sima futás, ideális ív, Garda-sziklák
- **A gáz kanyarban is gáz marad:** a kormányozás nem lassítja le az autót, billentyűvel és telefonos gombokkal sem.
- **Eltűnt a pattogás:** az autó az út két mérési pontja között simán halad, nem lépcsőzik.
- **Ideális ív minden pályán:** zöld, sárga és piros nyilak az aszfalton mutatják az ívet és a féktávot, az autó pillanatnyi tempójához igazítva; a beállításokban állítható (`lib/iv.js`).
- **Garda, valódi sziklafalak:** Blenderben készült réteges mészkőtömbök az út mentén és a hegyoldalakon, barlangszerű alagútszájak, terméskő falak, oszlopos citromkert, két új terméskő háztípus, kilátás a tóra (`lib/garda-szikla.js`, `scripts/props/sziklak.py`).
- **Új eső minden pályán:** finom esőcsíkok, amelyek menet közben szembejönnek, úton fekvő cseppgyűrűk; a Garda hegyei felhőbe vesznek (`lib/eso.js`).
- **Szikrák** az autók alól; este világító ablakok a Garda házaiban. Részletek: `docs/KARMENTES_19.md`.

## 2026-12-24 — Kármentés 18: Garda, patak, rajtrács, országút
- **Patak a szurdok mélyén:** türkiz víz zúgókkal és vízesésekkel, kőhíd az úton, vízimalom és gyalogoshíd a túlparton (`lib/garda-patak.js`).
- **Élő rajtrács:** szerelők dolgoznak az autókon, a rajt előtt leszaladnak a pályáról; zászlós pályabírók, gumioszlopok, kompresszor. Pályabírók a kanyaroknál is (`lib/alakok.js`).
- **Új rajtkapu** öt lámpaoszloppal és élő kijelzővel (READY, GO!, kör és helyezés).
- **Országút:** kopott aszfalt, szaggatott felezővonal, földes padka; rázókő csak a kanyarokban. Napsugarak az alagutak kijáratánál (`lib/garda-ut.js`).
- **Magas védőháló és hirdetőtáblák** a célegyenesben (`lib/garda-halo.js`).
- Javítva: a szurdok gerincén lebegő bokrok, tüskés sziklaél és elnyúlt sziklaminta az alagút bejáratánál. Részletek: `docs/KARMENTES_18.md`.

## 2026-12-24 — Kármentés 17: Garda, a tulaj képei szerint
- **Új fény és színek:** tiszta kék ég, világosszürke mészkő és terméskő, türkiz tó, zöldebb hegyoldalak, tagolt gerincű túlpart.
- **Olajfaligetek az út mentén,** új olajfamodellel: csavart törzs, keskeny ezüstös levelek (`scripts/props/olajfa.py`).
- **Változatos falvak:** két új háztípus (üzletes városi ház napellenzővel, tornyos villa loggiával), és minden ház más vakolatszínt kap.
- **A szurdokban** lecsüngő repkény és bozót a sziklán; a lejtőkön bokrok, fűcsomók, kibukkanó kövek.
- Javítva: esőben a túlparti hegyek világosszürke foltként ültek a sötét ég előtt.
- **Szörfösök és sárkányok** a tavon a galériák előtt. Részletek: `docs/KARMENTES_17.md`.

## 2026-12-24 — Kármentés 16: gyorsabb Garda, Lakeside Sprint, valódi sziklafalak
- **A teljes Garda-kör a tervezett tempójú:** gépi ellenfelekkel mérve a leggyorsabb hypercar 5:14, a leggyorsabb formaautó 5:01 (eddig kb. 6:16 és 6:00). A kanyarok íve tágabb lett, a hossz maradt 19,5 km.
- **Új rövid változat: Lakeside Sprint** (9,85 km): a galériák közepén fordul fel a hegyre, és a ciprusos lejtőn csatlakozik vissza.
- **Új sziklafalak:** repedezett mészkő, kiugró kőpadok, moha, víznyomok, párkánybokrok, leomlott kövek, a sziklán lezúduló vízesés (`cliff-*.webp`, Poly Haven, CC0).
- Javítva: ha töltés közben egy anyag eldobódott, a rajt feleslegesen 12 másodpercet várt. Részletek: `docs/KARMENTES_16.md`.

## 2026-12-24 — Kármentés 15: Circuito del Garda, szellemautók vége
- **Új pálya: CIRCUITO DEL GARDA – Gran Premio della Forra.** 19,5 km körút a Garda-tó partján: citromkertek, sziklagalériák, a Forra szurdoka vízesésekkel, kilátóterasz a tó fölött, ciprusos lejtő, pálmás célegyenes márványkapuval. Saját, Blenderben készült modellek (`scripts/props/garda_modellek.py`).
- A szurdokban hűvösebb gumi és foltokban nedves, csúszósabb út; az alagútban visszhang, kihajtáskor vakító fény. Egy kör az alapbeállítás.
- **Javítva: telefonon a távoli ellenfelek fehér dobozként látszottak.** Most minden autó a saját formáját és csapatszínét kapja távolról is (`lib/tavoliauto.js`).
- A GT-, hypercar-, stock car- és utcai autókról eltűntek a valódi márkajelek és gumifeliratok (`lib/zart.js`). A sok feliratos stock car modell kikerült a választékból.
- Alpenring: eltűntek a nyári völgyben fehéren világító hófoltok; a lelátók hátfala burkolatot kapott. Részletek: `docs/KARMENTES_15.md`.

## 2026-12-24 — Kármentés 14: részletes pilótafülke és mobilos változat
- Új pilótafülke: GT- és formulakormány 3D gombokkal, forgatókkal, élő kijelzővel, kesztyűs kézzel, karbonnal, bőrrel, varrással, esőcseppekkel.
- Telepíthető telefonra és tabletre: teljes képernyő, fekvő nézet, magától frissül.
- Választható kormányzás: két gomb, döntés vagy csúszka; döntésnél középállás és érzékenység. Részletek: `docs/KARMENTES_14.md`.

## 2026-12-23 — Kármentés 13: a Forma-autók
- A Forma-autókról eltűntek a modellek textúráiba égetett valódi márkák: csapatfestésünk, saját gumi, felni és karbon került a helyükre (`lib/forma.js`).
- A Forma-mezőny a kitalált csapatok (NORDWALD, OKTAN+, SOLYOM…) festését viseli.
- **Javítva: az egyik Forma-autó félig átlátszó volt, a padlólemeze krómként csillogott.**
- OKTAN+ feliratú gumi, amely minden autó oldalfalához hozzásimul.
- Nyitott belső nézet: HENRIS LABS felirat a glórián, fekete-piros orr, varrott fülkeperem, szélterelő. A kijelzőn fordulatszám és helyezés is látszik.

## 2026-12-23 — Kármentés 12: az autók közelről
- Mélyebb, élesebb fényezés: az ég, a fasor és az út tükröződik a lakkon, napfényben csillanással (`lib/feny.js`).
- Saját autók kerekei (`lib/kerek.js`): OKTAN+ feliratú gumi, erős fékezéskor felizzó féktárcsa.
- **Javítva: az autók alatti árnyék az aszfalt alá került, a kerekek pedig 3–5 cm-re az útba süllyedtek.** Az autók most az úton állnak.
- Új belső nézet zárt autókban (`lib/cockpit.js`): szénszálas műszerfal, dupla varrás, kapcsolósor, indítópult, párnázott bukócső, napellenző csík. Éjjel és esőben világosabb.
- A saját autók műanyag idomai nem csillognak krómként.

## 2026-12-23 — Kármentés 11: fekete ablakok vége, szurkolói falvak
- **Javítva: véletlenszerű, fél képernyőt takaró fekete téglalapok.** Egyetlen hibás (NaN) képpontot a fényragyogás óriási téglalappá terített. A korábbi védelem rossz mezőnevet keresett, ezért sosem kapcsolódott be. Most a ragyogás bemenete, a mozgási elmosás és minden beépített anyag kimenete védett (`lib/epszin.js`); a lézer, a nitró, a féklámpacsík és a kirakatfény képletéből is kikerült a hibalehetőség.
- Szurkolói falvak a természeti pályákon: lépcsős dobogó nézőkkel, a pálya nevével, sátrakkal, büfével, zászlókkal.
- A zászlók ritkábban állnak, és nem takarják a reklámtáblákat.
- A kivetítők messziről is élő képet mutatnak.

## 2026-12-23 — Kármentés 10: a nappali pályák új környezete
- Igazi fű az út mellett: eddig zöldre festett kavics volt. Nyírt, száraz és kopott foltok, fűcsomók a korlát tövében (`lib/nappal.js`).
- Kavics- és homokágyak szemcsével, gereblyenyommal, keréknyommal.
- Színes reklámfal a természeti pályák egyenesein, pályánként saját színekkel; álló nézők a kerítés mögött; fák lombárnyéka az úton.
- Foszló, gomolygó gumifüst és por a kerek pamacsok helyett; az alja nem vágódik el az úton.
- Barcelona délutáni, COTA felhős eget kapott. A kivetítők hátulja is él, és nem lógnak a szomszédos pályaszakasz fölé.
- Suzuka: a felüljáróról eltűnt a lebegő növényzet.

## 2026-12-23 — Kármentés 9: éjszakai fények, Qiddiya vetítés, viharos ég
- Éjszakai utcai pályák: sötét, tükröző aszfalt, hosszú színes fénycsíkok, vörös lámpafény minden autó mögött, viharkék és kékórás égbolt, megvilágított homlokzatok (`lib/feny.js`).
- Qiddiya: vetítés a sziklafalakon, izzó óriásgyűrűk, LED-oldalú felüljárók (`lib/vetites.js`).
- Spa, Silverstone, Nürburgring: borús ég áttörő nappal, nyirkos, csillogó aszfalt. Miami: világosabb, melegebb naplemente.
- Hibajavítás: a távoli toronyházaknak és a boxutca-tábláknak csak a fele látszott, mert a gyorsítás külön rejtette el a részeiket.
- A csapatautó hátsó lámpája nappal is mélyvörös; az üzletházak sima oldalfala téglát kapott.

## 2026-12-23 — Kármentés 8: saját versenymezőny, szingapúri szálloda, miami kikötő
- Az ellenfelek a tulaj három saját autómodelljével indulnak, 11 kitalált csapat festésében, rajtszámmal (`lib/mezony.js`). A Formula–1 és a NASCAR marad a maga autóinál.
- Az alapautó a VELTRA R a csapatfestéssel; a három saját autó a garázsban, a GT3 fül elején választható.
- A mezőny könnyebb: a távoli autó 13 ezer háromszög a korábbi 45–90 ezer helyett, a két legközelebbi ellenfél részletes modellt kap.
- Szingapúr: háromtornyos szálloda égi parkkal a rajtegyenes végében; a fénycsóvák széle lágy (`lib/latvany.js`).
- Miami: szabad kilátás a kikötőre, fehér jachtok; a stadion, amely eddig a kikötőben állt, máshová került.
- Budapest, Monaco: a háttérben is kőpaloták állnak a szürke dobozházak helyén.
- Új rajtkapu minden pályán, betonfalak a természeti pályák szűk kanyarjainál.

## 2026-12-23 — Kármentés 7: a tulaj saját modelljei, Budapest, élő városok
- Új pálya: Budapest, Duna-part. Paloták, kandeláberek, díszkorlát, őszi platánok, a túlparton kupolás palota és függőhíd, a házsor fölött a Henris-torony.
- A közös modellcsomag (`claude/web-modellek`) beépítve (`lib/modell.js`, `assets/props/uj`): új Henris-torony minden pályán; paloták és kandeláberek Monacóban, Bakuban;
  valódi 3D-fák, téglaraktár, kémény, víztorony, konténerek a természeti pályákon; tollzászlók, kordonok, bóják mindenhol; a parkoló autók közelről az új autómodellek.
- Hibajavítás: a távoli épületeket a gyorsítás egyszínű szürke dobozra cserélte, a nevezetességeket elrejtette. A magas épületek most végig láthatók.
- Hibajavítás: a vizes út tükröződésének kódja egy hiányzó szorzásjel miatt a 3. kör óta el sem indult. Most működik.
- Hibajavítás: a fák egyedi színe sosem jutott el a képernyőre.
- Hibajavítás: 3-4 pályaváltás után a játék leállhatott, mert a memóriatakarító a közös tükröződés-képet is kiürítette.
- Miami: rózsaszín naplemente, art deco szállodasor. Kirakatok: 12 berendezett üzletbelső emberekkel.
- Városi pályák: nyomtatott vagy LED-es palánk, tűzijáték, lézerek, fényfüzéres pálmák, parkoló autók, járókelők.
- Törölve: régi Henris-torony kódja, szürke monacói toronyházak, narancssárga pályabírói bódék, a szállodák elé lógó reklámtáblák a palánkos városokban.
- Mérések és hiányok: `docs/KARMENTES_7.md`.

## 2026-12-23 — Kármentés 6: csapatautó, éjszakai városok, naplemente, hó
- A saját csapat autója: fekete-piros festés a kosos logóval (`lib/livery.js`); az egyetlen anyagból álló modellek eredeti festése marad.
- Rajttáblás csapattagok a rajtnál, kosos táblával; a rajt után hátralépnek és eltűnnek.
- Éjszakai városok: kivilágított üzletsor, neontáblák, lámpaudvarok, fénytócsák (`lib/street.js`), valódi tükröződés a vizes úton.
- Nagy látványelemek: Neon City robotsárkányai, Qiddiya fénygyűrűi, sziklafala, hullámvasútja és stadionja, Szingapúr szuperfái.
- Suzuka: naplemente, cseresznyefasor, hulló szirmok. Alacsony napállásnál a nap a rajtegyenes végén áll.
- Havas idő: behavazott fák, talaj és kellékek. Tisztább, csíkos rázókövek.
- Törölve: hamis festett fénycsíkok, kemény szélű fénykorongok, régi kirakatok, táblák és sziklák.
- Mérések és hiányok: `docs/KARMENTES_6.md`.

## 2026-12-23 — Kármentés 5: valódi modellek, 31 különböző pálya
- Új, saját készítésű modellek a dobozok helyett: nézők, lelátók, boxépületek, tornyok, sátrak, lakóautók,
  parkoló autók, gumifalak, házak, jachtok, óriáskerék, lámpák (`lib/props.js`, `assets/props`, `scripts/props`).
- Minden pálya saját arculatot kapott: égbolt, fény, talaj, fák, hegyek, színek, házak, lelátók (`lib/looks.js`).
- Bahrein, Katar, Interlagos, Sanghaj, Mexikóváros, Melbourne már nem felhőkarcolós utcai pályának épül.
- Folytonos szalagkorlát; tagolt városi homlokzatok; lebegő ablakok és neonoszlopok helyett valódi tornyok.
- Selymesebb autófény: eltűnt a hullámos krómhatás. Hungaroring: a kartondoboz-városkép törölve.
- Terv, mezőleírás, mérések és hiányok: `docs/KARMENTES_5_TERV.md`.

## 2026-12-23 — Kármentés 4: irányíthatóság és látvány
- Irányítás: finomabb billentyűs kormányzás, kiszámíthatóbb tapadás, közelebbi külső kamera.
- Új belső nézet (`lib/cockpit.js`): Formula halóval és forgó kerekekkel, zárt autó műszerfallal,
  élő tükrökkel, esőben ablaktörlővel és vízcseppekkel.
- Fotózott égbolt, aszfalt, fű, fák, szikla és hegylánc minden pályán (Poly Haven, CC0).
- Festett kifutók a városi pályákon, kopott rázókövek, hosszú fénycsíkok a vizes úton,
  mozgáselmosás alapbeállításon.
- Monaco: nyitott kilátás a kikötőre és a tengerre.
- Javítva: víz, domb vagy lelátó az úton; háttal álló lelátók és féktáblák; tükörírásos cégtáblák;
  nem a kiválasztott autó indult; esőben kiégetett autók.

## 2026-12-23 — Kármentés 3: autók, eltűnő verseny, színek, házak, hang
- A kerékleválasztás a tömörített modelleknél rossz méretet olvasott: sok autó láthatatlan vagy
  szétesett volt. Javítva; a 27 menthetetlen modell kikerült a választékból.
- Asztali gépen az ellenfél már nem vált fehér dobozra, és nem tűnnek el az alkatrészei.
- A menü késleltetett autóbemutatója letörölhette a már felépített versenyt (autó nélküli pálya).
- Hibás képpontok (NaN) a felniken: ettől lett fekete a kép. Szingapúrban eltűnő út: javítva.
- Az utat fedő kék fólia és a lila/arany színezés visszavéve, utófeldolgozás alapbeállításon is.
- Az épületek alját takaró sima szürke doboz helyett látszik a kész földszint.
- Motorhang felvétel-hurkokból, valódi zenefájl (assets/audio); a szintetizált változat törölve.

## 2026-12-23 — Kármentés 2: lag, lefagyás, rajt, hang, autóválasztó
- Alapbeállítás a takarékos pályaépítés: Szingapúr 5015 → kb. 200-320 rajzolás és
  10,4 → 0,9 millió háromszög képkockánként; asztali gépen nincs 30 fps korlát.
- Autómodell feldolgozása verseny közben soha nem fut; 5-féle ellenfél-modell a memóriában
  (eddig 14 + 4 részletes), textúraplafon; a shaderek a háttérben fordulnak.
- A rajtot töltőképernyő takarja, amíg a pálya ki nem rajzolódott (fekete / víz alatti kép).
- Új hegyek (mountainRange) a kúpok helyett; az autó alatti piros sáv megszűnt.
- Új motorhang (gyújtásonként felépített, osztályonként eltérő) és saját zene (N / szünet menü).
- Autóválasztó: Formula 1, GT3, Hypercar, NASCAR, utcai sportautók.

## 2026-12-23 — Kármentés a webes játékon
- Indulás: a rajt legfeljebb 4 s-ot vár az autómodellekre, a többi menet közben cserélődik be;
  a 3-2-1 csak kész kép után indul.
- Kamera: a követő rugó előreszaladt (gyenge gépen az autóba); javítva, a pálya falain belül marad.
- Irányítás: kormányválasz 90 km/h-nál 183 → 100 ms, 180-nál 133 → 83 ms (szimulált mérés);
  gyenge gépen 8 kép/mp-ig nem lassul le a játékidő.
- Úttest: az aszfaltra lógó tárgyak kikerülnek (clearRoadway); az eldobott épületeket az
  összevonás már nem teszi vissza.
- Fény: a pálya a saját fényével indul; gyengébb éjszakai fényszóró; a szélcsíkok látszanak.
- Kijelző és menü: egy tiszta elrendezés, nagy VERSENY gomb, fejlesztői feliratok nélkül.

## 2026-12-22 — W05 pályarendszer v2 + W11 világítás/anyagok (plans)
- game/src/sim/track: pályaadat, geometria, lekérdezések,
  zóna-validátor; kontrollpályák apex-oval/apex-test;
  legacy-import 19 PASS jelölt / 8 FAIL (forrás 27 pálya).
- game/src/render/lighting + materials: presetek, expozíció,
  kaszkád-árnyék konfiguráció, 16 PBR mesteranyag validátorral.
- Tesztek 275/275, gate 13/14 (bundle-keret bukás változatlan).
  Legacy érintetlen, éles deploy nem történt.

## 2026-12-21 — REF11 vista/HUD/GLB-hero/Veronica (8 sáv)
- Singapore/Qiddiya/Vegas/neon/Alpen/Budapest vista-kompozíció,
  HUD-fedés 640x360 állandó 18,35->11,22%, GLB részleges fallback,
  vista-kamera (V), replay UI, Meshy Veronica rigelt GLB garázsban.
  Kill switchek: ?noref11sg/qd/vm/hud/glb/vcam/vero=1.
- QA 8 eset mobil/low, konzolhiba 0, draw 163-364. Pontozás
  ~20-27/60, kapu 42 — nem cinematic kész.

## 2026-12-21 — CROWDSEG crowd 2. mobil tier (tri −19%/fő)
- APEX-ITER-CROWDSEG (mobil/low): fej 6×4=36→5×3=20 tri,
  kar 5→4 szegmens, sapka/haj kupola 6→5 tri; ülő 114→92,
  álló 118→96 tri/fő. Desktop/high változatlan.
  Kill ?nocrowdseg=1.
- Screenshot-kapu Hungaroring/Miami/Singapore
  előtte/utána/kill, konzolhiba 0; renderelt tri azonos
  pool mellett −83 974 / −59 554, Singapore azonos poolú
  after/kill −28 358, kill Hungaroringon bitre before.

## 2026-12-21 — SMALLCELL 2–3 chunkos kis rendszerek egy bucketben
- APEX-ITER-SMALLCELL (mobil/low): az instCombine list<4
  rendszerei is összevonódnak, csak egy-bucket esetben
  (sysTri<=20k, ill. trim <=65k/<=36 tri-per). Kill
  ?nosmallcell=1, desktop érintetlen. CARPOOL-próba mérve
  nulla hatású, visszavonva.
- Screenshot-kapu Hungaroring/Miami/Singapore, konzolhiba 0;
  azonos census mellett draw 322/464→458/361→358,
  renderelt tri gyakorlatilag változatlan (+0/+12/+60).

## 2026-12-21 — P0 vezethetőség/nyomvonal/egyéniség/drift (László 14:03+14:08)

- Terv: workspace/apex-assets/p0-drive-plan/PLAN.md, 31 pályás státusz: STATUS-31.md.
- Vezethetőség (?nop0drive=1 kill): attack/yaw-lag, lágy súrlódási kör, trail-brake
  segéd, kis-sebességű lock, kifutó mu, segéd alapból 2. Szimulált teljes kör
  emberi inputtal: Hungaroring fal 5/3/2→0/0/0, Miami 5/3/2→0/0/0, Monaco 13/11/13→5/3/3
  (régi geometrián mérve; új nyomvonalon Monaco audit PASS, Rmin 17,3 m).
- Monaco eltűnés gyökérok: visszaforduló kontrollpontok 141° törés/Rmin 12,7 m
  ~1 km-nél, út önmagára hajtódott. Mind a 31 pálya audit: 21/31→26/31 PASS szigorú
  geometriai küszöbbel (5 FAIL valós hajtű, Rmin≥12,6 m), végigjárás 31/31.
- Valós nyomvonal mind a 31 pályán: 814 új kontrollpont, forgásirány-hiba 19/26→0/26,
  Suzuka nyolcas híd e-mezővel, kill ?layout=old. Részleges: Le Mans/Nürburgring plafon,
  Qiddiya feltételezett.
- Egyéniség mind a 31 pályán (?nop0identity=1): szélesség/kerb/kifutó/fal-közelség/
  emelkedés/tapadás/köd/sűrűség/kártya-címke, nincs új mesh/draw.
- Drift (?nop0drift=1): nagy gomb desktop+mobil, slip-kijelzés, állapotgép,
  ellenkormányzással ≥2,9 s tartható drift 60/90/130 km/h-n, sima visszahozás.
- Melléklelet: szintaxishiba az index.html-ben (játék nem bootolt) javítva.
- Pontozás: növényzet 7,2 fény 7,7 anyag 7,4 mezőny/kamera 6,8 HUD 8,0 geometria 4.
  Nem cinematic kész. Forrás játékosautó 935 036 tri (cél ≥2M).

## 2026-12-21 — CORNICECELL cornice egy-bucket (Miami draw −7)
- APEX-ITER-CORNICECELL (mobil/low): TRIMCELL egy-bucket
  ≤36 tri/példányig kiterjesztve, változatlan ≤65k
  rendszer-tri plafonnal (Miami cornice 40 512 + cornice#it
  34 176 tri rendszer); 65–130k rendszerre 900 m cella.
  instCombine detail-probe (név/list/triPer/sysTri/cell/cells).
  Kill ?nocornicecell=1, desktop érintetlen.
- Screenshot-kapu Hungaroring/Miami/Singapore előtte/utána/kill,
  konzolhiba 0; azonos census mellett draw 238/312→305/290,
  renderelt tri bitre azonos, kill pontosan a before-számokat
  adja vissza.

## 2026-12-21 — TRIMCELL bldgTrim egy-bucket (draw-csökkentés)

- APEX-ITER-TRIMCELL (mobil/low): ≤24 tri/példány és ≤65k
  rendszer-tri instanced rendszerek (bldgTrim parapet/rooftop)
  egyetlen bucketbe; a CELL=1e9 kvadráns-hiba (floor negatív
  koordinátán) is javítva. Kill: ?notrimcell=1.
- Teszt: rajtrács-screenshot Hungaroring/Miami/Singapore
  előtte/utána/kill, konzolhiba 0. Singapore azonos census
  mellett draw 314→302 (első lépcső), trim-mesh 35→4; Miami
  trim-mesh 33→8, látható trim-draw 24→7; Hungaroring
  változatlan 238. Forrás-census külön: 2 280 303 /
  2 194 403 / 2 671 285 tri; renderelt/frame before
  982 779 / 1 915 193 / 1 788 812 tri (low, 640×360).

## 2026-12-21 — SIGNATLAS signage-atlasz (draw −21 városi pályákon)

- APEX-ITER-SIGNATLAS (mobil/low): neonBlades/neonBladesV/shopBands
  variánsok (22 mesh Miami, külön textúra/anyag) egy 2048×2048
  atlaszba sütve egyetlen merged meshbe, anyag-szín vertex-colorban.
  Kill: ?nosignatlas=1.
- Teszt: rajtrács-screenshot Hungaroring/Miami/Singapore
  előtte/utána/kill, konzolhiba 0. Azonos census mellett draw
  238→238 / 353→332 / 335→314, renderelt tri bitre azonos
  (982 779 / 1 915 193 / 1 788 812). Forrás-census külön:
  2 280 303 / 2 194 403 / 2 671 285 tri.

## 2026-12-21 — TINYSIGN + interior merged rejtés + HEAVYLOD kapu

- APEX-ITER-TINYSIGN (mobil/low): ≤8000 tri teljes rendszerű apró
  signage (shopAwnings/bladePoles/bladeEdges/neonStrips) egy bucket;
  OBJDRAW interior-regex kiterjesztve Cockpit/script_rt_dials_race/
  dashboard/interior nevekre (AI-n eddig 4 084 + 12 029 tri/autó
  feleslegesen rajzolódott). APEX-ITER-HEAVYLOD: rank 1 + lodTris
  ≥120 000 esetén impostor 48 m-től (hiszterézis 40 m), rank 0
  sosem érintett. Kill: ?notinysign=1 / ?noobjdraw=1 / ?noheavylod=1.
- Teszt: rajtrács-screenshot Hungaroring/Miami/Singapore
  előtte/utána/kill, konzolhiba 0. Azonos census mellett draw
  Miami 367→358, Singapore 348→342, Hungaroring 239 változatlan;
  renderelt tri −36 756 / −48 339 / 0. Forrás-census külön:
  2 280 303 / 2 194 403 / 2 671 285 tri; renderelt/frame
  982 369 / 1 915 097 / 1 788 776 tri (low, 640×360).

## 2026-12-21 — AI detail-tier azonnali init (rajtrács/pool-swap)

- APEX-ITER-DETAILGATE: mobil/low-on a detail-tier eddig csak az
  updateCarLOD első kiértékelésekor (0,25 s) lépett életbe;
  pool-swap után minden új GLB AI teljes részletességgel
  rajzolódott. Most buildRace/swapAIVisuals után azonnal tier
  (rank minden AI között, chase-kamera-távolság, impostor
  initkor nem). Kill: ?nodetailgateinit=1.
- Teszt: rajtrács-screenshot Hungaroring/Miami/Singapore
  előtte/utána, konzolhiba 0. Azonos census mellett draw
  Miami 355→337, Singapore 382→348, renderelt tri -98,7k/-98,7k;
  Hungaroring változatlan. Forrás-census külön:
  2 280 303 / 2 453 688 / 2 671 285 tri.

## 2026-12-21 — GLB AI kontaktárnyék (instanced, +1 draw)

- APEX-ITER-AICONTACT: a GLB AI-autók eddig kontaktárnyék nélkül
  lebegtek, ahol a mobil shadow-caster kapu nem engedte őket.
  Most egy InstancedMesh ad mind a 11 AI-nak napirány-eltolt
  kontaktárnyékot (+1 draw összesen), közös opacity-vezérléssel.
  Kill: ?noaicontact=1.
- Teszt: rajtrács-screenshot Hungaroring/Miami/Singapore
  előtte/utána, konzolhiba 0. Hungaroring azonos poolnál draw
  325→326, renderelt tri +22. Forrás-census külön:
  2 272 559 / 2 871 886 / 2 490 288 tri; renderelt/frame
  981 475 / 2 236 663 / 3 277 689 tri (AI-pool szórás).

## 2026-12-21 — Mega-chunk szétvágás low/mobilon (trees/bldgTrim/tireStacks)

- APEX-ITER-CHUNKCUT: a 400–944 m sugarú instanced chunkok miatt a
  frustum/távolság-culling nem vágott. Most low/mobilon trees/
  tireStacks cella ≤300 m, bldgTrim ≤260 m, sparse-küszöb ≤48,
  sparse-merge csak szomszédos cellába. Közeli részlet 100% marad,
  desktop érintetlen. Kill: ?nochunkcut=1.
- Teszt: screenshot Hungaroring/Miami/Singapore előtte/utána,
  konzolhiba 0, vizuálisan azonos. Renderelt tri/frame
  1 104 467→914 441 / 1 321 413→1 235 917 / 830 891→798 107;
  draw 242→262 / 298→306 / 274→286 (Miami a 300-as kapu fölé).
  Forrás-census külön: 2 548 009 / 1 752 102 / 1 569 331 tri.

## 2026-12-21 — APEX kézikönyv kör (vezethetőség/AI/checkpoint/Marina/build)

- Input profilok digital/touch/pad (default legacy), `?inputprof=B` fékelsőbbség; telemetria A/B opt-in 60 Hz ring `?teleAB=1`; checkpoint 12-kapus validátor sorrend+irány, best-guard, negatív tesztek 5/5; AI `_tele` + seedelt hiba.
- Marina Bay preset-tulajdonos: hemiI 0,50, bloomT 1,12, contrast 1,02; Jeddah klón régi értékekkel; pályakártya aláírás+bizonyíték; build ID + deploy-napló; UE5 5.8 másolat egyesítve, DefaultScalability.ini.
- QA Singapore night low/mobil 640×360 A/B chase+cockpit: konzolhiba 0, failed 0, heap 61 MB; B chase 234 draw/635 477 tri, cockpit 215/615 769. Frametime SwiftShader/manual render miatt nem valós GPU bizonyíték (p99 kiugrások). Nem cinematic kész.
- Screenshot: screenshots/handbook-singapore-{chase,cockpit}.jpg; jelentés workspace/apex-assets/handbook/REPORT.md.

## 2026-12-21 — Kis viewport HUD-takarás csökkentése

- APEX-ITER-HUDC5 (CSS-only, minden pálya): ≤820px széles vagy
  ≤480px magas viewporton kompaktabb torony (128→118px),
  sebességpanel (148→132px), minimap (84→74px), rádió
  (128→116px), lower-third (max 279→240px), posbox (140→128px),
  bcstrip (172→150px). Desktop érintetlen. Kill: ?nohudc4=1.
- Teszt: screenshot mobil módban Hungaroring/Miami/Singapore
  előtte/utána, konzolhiba 0. HUD-fedettség 640×360-on
  25,3%→21,9% (Singapore átmeneti elemekkel 37,6%→34,1%),
  draw/renderelt tri változatlan: 242/1 104 467,
  298/1 321 413, 274/830 891. Forrás-census külön:
  2 547 251 / 1 752 102 / 1 569 331 tri.

## 2026-12-21 — Rajt-/pit-komplexum draw-vágás low/mobilon

- APEX-ITER-STARTDRAW: pit-hall és irányítótorony-kabin
  anyag-tömbös doboza 6 csoport helyett 3 (index-átrendezés
  anyag szerint, pixel-azonos), rajtgantry 5 lámpája egy merged
  mesh közös anyaggal (floodHeads index-szerződés megőrizve).
  Minden pálya, desktop nem-low érintetlen. Kill: ?nostartdraw=1.
  A kerék rim+tyre merge elvetve: fém felni vs matt textúrás
  gumi egy anyaggal anyagromlást okozna a játékosautón.
- Teszt: screenshot Hungaroring/Miami/Singapore előtte/utána,
  konzolhiba 0. Hungaroring azonos census mellett draw 249→242,
  renderelt tri változatlan 1 104 467, changedPx 0,00%;
  kill-switch A/B 249 vs 242. Miami/Singapore AI-pool eltért,
  headline nem összevethető (unnamed draw Miami 28→20).
  Forrás-census külön: 2 547 251 / 2 370 724 / 2 616 493 tri;
  renderelt/frame 1 104 467/242, 1 575 753/285, 1 099 852/257
  tri/draw (low, 640×360).

## 2026-12-20 — Cockpit-belső GLB meshek csak cockpit nézetben low/mobilon

- Diagnózis: a játékosautó 21 Object_# draw-jából 7 cockpit-belső
  singleton (öv/SAS/elektronika/hab/display/LED, egyedi map,
  csempézett UV — atlasz nem biztonságos) + 3 merged INT_ bucket
  chase nézetben is minden frame rajzolódott. Most low/mobilon
  belső meshek csak cockpit nézetben látszanak, AI LOD autón
  mindig rejtve; kormány/üveg/ablakháló érintetlen, desktop
  változatlan. Kill: ?noobjdraw=1.
- Teszt: screenshot Hungaroring/Miami/Singapore előtte/utána,
  konzolhiba 0, vizuálisan azonos. Azonos census mellett draw
  Hungaroring 259→249, Singapore 274→264 (-10), renderelt tri
  -1 806; Miami pool-eltérés miatt headline nem összevethető.
  Cam-verify kill-switch A/B: chase -10 draw, cockpit azonos.
  Forrás-census külön: 2 547 251 / 2 370 724 / 2 616 493 tri;
  renderelt/frame 1 104 467/249, 1 575 753/292, 1 099 852/264
  tri/draw (low, 640×360).

## 2026-12-20 — Egyedi textúrás kis env-táblák atlasz-merge-e low/mobilon

- A féktávtáblák/signGantry/signsPost/bigScreen/pedBridge/frHouse
  panelek (egyedi canvas-textúra miatt singletonok) anyag-osztályonként
  atlaszba sülnek 240 m-es térbeli klaszterekben; statikus, átlátszatlan,
  ≤64 tri meshek, desktop érintetlen. Kill: ?noenvatlas=1.
- Teszt: screenshot Hungaroring/Miami/Singapore előtte/utána, azonos
  census, konzolhiba 0, vizuálisan azonos. Atlasz: 48→10 / 34→8 /
  37→9 mesh; rajtrács-draw változatlan 259/292/279, több-nézőpontos
  env-only átlagdraw Miami 266,5→257,0, Singapore 266,9→260,8.
  Forrás-census külön: 2 547 251 / 2 788 922 / 2 606 480 tri;
  renderelt/frame 1 106 273/259, 1 685 153/292, 1 102 409/279
  tri/draw (low, 640×360).

## 2026-12-20 — Textúra nélküli Physical karosszéria-vödrök bake low/mobilon

- A clearcoat miatt Physical-lá vált, textúra nélküli autóanyagok
  (karbon/ülés/kipufogó/féknyereg/occlusion) most vertex-color
  bake-osztályba olvadnak; szín pontos, textúrás/lámpa/üveg
  érintetlen. Kill: ?nobodydraw=1.
- Teszt: screenshot Hungaroring/Miami/Singapore előtte/utána,
  azonos census, konzolhiba 0, vizuálisan azonos. Draw
  272→259 / 310→292 / 293→279 (Miami a 300-as mobilkapu alá);
  renderelt tri Miami +1 914, Singapore +8 696, árnyék-tri
  ~+10k pályánként. Forrás-census külön: 2 547 251 /
  2 788 922 / 2 606 480 tri; renderelt/frame 1 106 273/259,
  1 685 153/292, 1 102 409/279 tri/draw (low, 640×360).

## 2026-12-20 — AI LOD gumi/ablaktörlő singletonok draw-vágása

- Low/mobilon az AI LOD autók 4 gumi-singletonja a kerék-pivot merged
  meshébe olvad (vertex-color sötétítés), az ablaktörlő rejtve;
  játékosautó/desktop érintetlen. Kill: ?noaidraw=1.
- Teszt: screenshot Hungaroring/Miami/Singapore előtte/utána,
  konzolhiba 0. Miami azonos pool-census mellett Object_# 48→28,
  draw 357→337. Forrás-census külön: 2 547 251 / 2 111 439 /
  2 198 295 tri; renderelt/frame 1 106 273/272, 1 734 407/337,
  980 650/295 tri/draw (low, 640×360) — Miami draw továbbra is a
  mobilkapu felett, ez a következő hiány.

## 2026-12-20 — Kerék-árnyékcasterek vágva low/mobilon

- AI-autónként a 4 kerék-bucket (GLB) / hátsó kerék-atlasz nem
  castol többé low/mobilon; karosszéria + kontaktárnyék marad.
  Kill: ?noshadowtrim=1.
- Teszt: screenshot Hungaroring/Miami/Singapore előtte/utána,
  konzolhiba 0. Shadow-caster 35→24 / 57→13 / 57→13, árnyék-tri
  Hungaroring −84 304, Miami −119 680 (árnyék-frame-enként
  −11/−44 draw; headline draw az ütemezett árnyék-pass miatt
  változatlan 272/367/293). Forrás-census külön: 2 547 251 /
  2 111 439 / 2 616 493 tri; renderelt/frame 1 106 273/272,
  1 733 107/367, 1 099 562/293 tri/draw (low, 640×360) — Miami
  főpass-draw továbbra is a mobilkapu felett, ez a következő hiány.

## 2026-12-20 — HUD kompakt v4 kis képernyőn

- Kis viewporton a torony/rádió/lower-third/sebesség/minimap
  kompaktabb, HUD-takarás ~33%→~25% (640×360); a visszaszámláló
  nem tér vissza skip után. Kill: ?nohudc4=1.
- Teszt: screenshot Hungaroring/Miami/Singapore előtte/utána,
  konzolhiba 0. Forrás-census külön: 2 547 251 / 2 111 439 /
  2 616 493 tri; renderelt/frame 1 106 273/272, 1 733 107/367,
  1 099 562/293 tri/draw (low, 640×360) — Miami draw továbbra
  is a mobilkapu felett, ez a következő hiány.

## 2026-12-20 — Cockpit P0: GLB fekete lapok megszüntetve

- GLB autónál cockpit overlay (kormány/kéz/kijelző/tükör), osztály
  szemmagasság, near 0.15, FOV 70-72+, takaró karosszéria clipping
  plane-nel vágva cockpitban. Kill: ?nocockpitp0=1.
- Bizonyíték: Las Vegas F1 GLB DOM screenshot HUD-dal, pálya látható,
  draw 312, tri 1.002M/frame, heap 61MB, konzolhiba 0.

## 2026-12-20 — Miami aszfalt: száraz, matt, nem türkiz tükör

- A Miami aranyóra útja sötét, fényes, helyenként türkiz/vizes
  hatású volt; most világosabb meleg szürkésbarna, látható
  szemcsével, kevesebb cián neon-filmmel.
- Teszt: screenshot Hungaroring/Miami/Singapore előtte/utána,
  konzolhiba 0. Miami út-átlag RGB 71,48,47→78,46,46.
  Forrás-census külön: 2 511 434 / 2 075 622 / 2 580 676 tri;
  renderelt/frame 1 080 520/307, 1 771 612/406, 1 111 348/330
  tri/draw (low, 640×360) — Miami draw továbbra is a mobilkapu
  felett, ez a következő hiány.

## 2026-12-20 — Pályaváltás után nem falat néz a kamera

- A chase-kamera rugója pályaváltáskor a régi pálya koordinátáin
  maradt, ezért Miami rajtjánál a kamera épületen át repült
  (27,9 m-re az autótól, fal töltötte ki a képet). Most a rugó
  rajtnál/teleportnál resetel, és 14 m-nél nagyobb eltérésnél a
  kamera azonnal a chase-pozícióra ugrik — minden pályán.
- Teszt: screenshot Hungaroring/Miami/Singapore előtte/utána,
  konzolhiba 0. Miami kamera 27,87→5,85 m, lat −20,35→+3,21.
  Forrás-census külön: 2 511 434 / 2 075 622 / 2 580 676 tri;
  renderelt/frame 1 080 520/307, 1 771 612/408, 1 111 294/334
  tri/draw (low, 640×360) — Miami valós rajtrács-nézete a mobil
  draw/tri kapu felett van, ez a következő hiány.

## 2026-12-20 — Betöltési hiba javítása + mobil draw/tri vágás

- A Miami patch egy kommentbe szúródott be, ezért a játék
  SyntaxErrorral nem töltött be; a fejléc-komment helyreállt,
  a modul újra parse-olható és verseny indul.
- Érvénybe lépett a P0NEXT/P0NEXT2 csomag: GLB autók low
  minőségben is LOD-ot kapnak, az AI részletesség/impostor
  távolságok szigorodtak, csak a merged karosszéria castol
  árnyékot low/mobilon, a csendes builtin-fallback látható
  jelzést kap, Miami pálma-queue és chase-kamera, Suzuka
  cockpit keretezés.
- Teszt: screenshot Hungaroring/Miami/Singapore, konzolhiba 0.
  Renderelt/frame: 1 402 926/327, 1 084 560/250,
  1 155 614/335 tri/draw (low, 640x360); forrás-census külön:
  2 559 434 / 2 127 942 / 2 624 996 tri.

## 2026-12-20 — Aszfalt: pókháló-repedések megszüntetése

- A repedések száma csempénként 26→8, alfa 0,55→0,30, vonalvastagság
  1,6k→0,9k; a kátrányvarrat alfa 0,5→0,26 — minden pályán.
- Teszt: screenshot Hungaroring/Monaco/Singapore előtte/utána,
  konzolhiba 0. Monaco út-crop sötét pixel 0,37%→0,17%.
  Forrás-census külön: 2 644 251 / 2 189 777 / 2 803 727 tri;
  renderelt/frame 1 506 408 / 1 424 512 / 2 049 042 tri (low, 640×360).

## 2026-12-20 — Miami mobil KPI: draw <300, tri <1,5M (crowd + árnyék)

- Crowd low-on olcsóbb: személy 266->162 tri (fej/kar szegmens),
  zászló 140->24 tri, LOD 150/265->110/200 m egyenletes ritkítással,
  tető/kézi zászló és bunting low-on kapuzva.
- Árnyék: builtin AI-k eddig mind castoltak (rank-kapu csak GLB-re
  hatott); most csak a legközelebbi AI <=38 m-en, atlasz-whitelisttel.
- Mérés Miami low builtin: median 295 draw / 1,185M tri, p95
  árnyék-frame 297 / 1,189M (volt 301/1,406M és 335/1,649M),
  shadowCaster 5 draw / 30k tri, konzolhiba 0. Drive-teszt
  Hungaroring: falütközés 0, drift 0,032 m, steer 0,229 (inconclusive
  frame-cél miatt).

## 2026-12-20 — HUD: csapatrádió a minimap alatt, átfedés nélkül

- A csapatrádió nem a minimap helyén áll többé: fixen a minimap
  alatt jelenik meg, a minimap nem ugrál, elrejtésekor az áttűnő
  rádió és a minimap nem fedik egymást — minden pályán.
- Teszt: screenshot Hungaroring/Monaco/Singapore előtte/utána +
  crop, konzolhiba 0. Rádió y 6→82 px, minimap y 6 (rés 7 px),
  átfedés 0 px². Forrás-census külön: 3 785 629 / 2 261 004 /
  3 212 511 tri; renderelt/frame 2 169 848 / 2 053 190 /
  2 346 676 tri (low, 640×360).

## 2026-12-20 — Égbolt: felhők low minőségben is + rajt-RAF fallback

- Az ég nem lapos gradiens többé: low minőségben a felhőfedettség
  nem 0, alacsonyabb felhő-küszöb, korábbi horizont-fade, cirrus
  low-on is, gyengébb ködmosás a felhőkön — minden pályán.
- A rajt nem ragad be, ha a requestAnimationFrame áll (120 ms
  timeout-fallback a dupla-RAF várakozásra).
- Teszt: screenshot Hungaroring/Monaco/Singapore előtte/utána +
  crop, konzolhiba 0. Ég-crop átlagfény Hungaroring 80,0→93,0.
  Forrás-census külön: 3 785 629 / 2 261 004 / 2 794 313 tri;
  renderelt/frame 2 169 848 / 2 053 190 / 1 950 692 tri (low, 640×360).

## 2026-12-20 — Kontaktárnyék: nem fekete trapéz többé

- Az autók alatti éles, tiszta fekete trapéz megszűnt: a kontakt-
  anyagok opacity-je 1 maradt (az időjárás-beállítás a kocsik
  létrehozása előtt futott), most minden képkockában az időjárás
  szerinti érték áll be (aranyóra 0,42 / eső 0,26 / éj 0,36),
  lágyabb blob-gradienssel és margóval.
- Teszt: screenshot Hungaroring/Monaco/Singapore előtte/utána +
  crop, konzolhiba 0. Autó melletti útsáv sötét pixelaránya
  Hungaroring 79,5→2,6%, Singapore átlagfény 46,3→61,1.
  Forrás-census külön: 3 785 629 / 2 261 004 / 2 535 028 tri;
  renderelt/frame 2 169 848 / 2 053 190 / 2 263 348 tri
  (low, 640×360).

## 2026-12-20 — Aszfalt-anyag: világosabb, zajmentes

- Az aszfalt nem sötét, fehér pöttyös zaj többé: világosabb albedo,
  halványabb/kevesebb adalék-csillogás, finomabb szemcse és
  felgumizott sáv, lágyabb normál, erősebb env-visszaverődés —
  minden pályán, nedves éjszakai reflexió megőrizve.
- Teszt: screenshot Hungaroring/Monaco/Singapore előtte/utána + crop,
  konzolhiba 0. Út-átlagfény 53,2→60,1 / 58,9→66,2 / 34,1→37,4.
  Forrás-census külön: 2 917 433 / 1 947 500 / 2 145 740 tri;
  renderelt/frame 2 053 982 / — / 2 137 600 tri (low, 640×360).

## 2026-12-20 — Havas fenyő geometria + tűlevél-kártyaréteg

- A havas fenyő nem 8 szegmenses flat tömör kúp többé: jitterelt
  26×4 needleTex-kúp (8→208 tri), simított hósapka, 12 szegmenses
  törzs és tűlevél-kártyaréteg (snowPineCards) minden havas pályán.
- Teszt: screenshot Alpenring/Hungaroring/Singapore/Monaco + crop,
  konzolhiba 0. Forrás-census külön: Alpenring 3 087 707→3 265 111,
  Hungaroring 2 917 433, Monaco 1 947 500, Singapore 2 145 740 tri;
  renderelt/frame 2 308 668 / 2 053 324 / 1 952 790 / 2 067 420 tri
  (low, 640×360).

## 2026-12-20 — Fenyő tűlevél-kártyaréteg

- A fenyő nem sima kúp többé: minden kúp-réteg peremére hajlított,
  lehajló tűlevél-kártyák kerülnek (saját needleCardTex, tier-LOD
  14/8/2 kártya/réteg), a kúp helyi sugarához igazítva, csúcsréteg
  nélkül — a sziluett ágrendszerszerű.
- Teszt: screenshot Hungaroring/Monaco/Singapore előtte/utána +
  crop-összevetés, konzolhiba 0. Forrás-census külön: Hungaroring
  2 907 805→2 917 433, Monaco 1 947 500, Singapore 2 145 740 tri;
  renderelt/frame 2 050 664 / 1 951 476 / 2 067 420 tri (low, 640×360).

## 2026-12-20 — Lombkorona alfa-rétegzés

- A lomb nem tömör blob többé: sötétebb mag (kind-alapú fényerő,
  blob 1,10×), sűrűbb és nagyobb alfa-kártyaréteg világosabb
  hegyekkel (near 10→18 kártya/blob), sziluettet törő elhelyezéssel.
- Városi planter-bokrok és akácok tintje normalizálva: Singapore
  éjjel nem lime-zöld a bokor (lime-pixel 2,69→1,81%).
- Teszt: screenshot Hungaroring/Monaco/Singapore előtte/utána,
  konzolhiba 0. Forrás-census külön: 2 934 713 / 1 622 883 /
  2 308 892 tri; renderelt/frame 2 078 124 / 1 235 732 /
  2 269 152 tri (low, 640×360).

## 2026-12-20 — Éjszakai reflektor hidegfehér

- Singapore és minden éjszakai pálya meleg/barna mosása megszűnt:
  hidegfehér floodlight env-lobe-ok, hidegebb fill/bounce, szárazabb
  éjszakai aszfalt (rough 0,46, env 0,70), hideg fényfolt/kúp/halo
  és fényszóró. A screenshot-kapu most befejezett preset-blenddel mér
  (__apex.lightGI hook), nem a golden→éj átmenet elején.
- Teszt: screenshot Hungaroring/Monaco/Singapore, konzolhiba 0;
  Singapore barna pixelarány 6,76→3,13%, útcrop (41,46,52)→(37,46,58).
  Forrás-census külön: 2 916 389 / 1 947 548 / 2 308 892 tri;
  renderelt/frame 2 059 800 / 1 949 154 / 2 269 152 tri (low, 640×360).

## 2026-12-20 — Éjszakai talaj/út hidegebb tónus

- Időjárás-tint a talajanyagokra is (kavics, fű-apron, beton, világos
  fal): éjjel kékesszürke, esőben hidegebb, aranyórában változatlan.
- Száraz éjszakai aszfalt: nem nedves tükör többé (Singapore rough
  0,18→0,38, env 1,50→0,90), reflexió-overlay száraz éjjel
  0,78→0,36, esőben marad erős.
- Teszt: screenshot Hungaroring/Monaco/Singapore előtte/utána,
  konzolhiba 0; Singapore barna pixelarány 29,70→26,85%.
  Forrás-census külön: 2 916 389 / 1 947 548 / 2 308 892 tri;
  renderelt/frame 2 059 800 / 1 941 114 / 2 258 632 tri (low, 640×360).

## 2026-12-20 — Lomb/bokor blob-geometria 4×

- A low/mobil LOD eddig jitter nélküli detail1 (80 tri) gömbre cserélte
  a lombot: faceted solid blobok. Most LOD-padló detail2 (320 tri, 4×)
  jitterrel; acacia, highway-cserje és városi planter-bokor leveles
  leafTex anyagot kapott solid flatShading helyett.
- Teszt: screenshot Hungaroring/Monaco/Singapore előtte/utána,
  konzolhiba 0. Forrás-census külön: 2 908 645 / 1 947 548 /
  2 308 892 tri; renderelt/frame 2 057 404 / 1 939 962 /
  2 257 282 tri (low, 640×360).

## 2026-12-20 — HUD-csonkolás javítása kis képernyőn

- 640×360-on a felső delta-sáv 124→172px, a sebességpanel 132→150px:
  a „NITRO 70% DRS BOX [B]” sor már nem lóg ki, a delta-címke rövid
  („DELTA”), a minimap pályaneve kifér, a csapatrádió szövege nem
  vágódik.
- A banner középre igazítása helyreállt (eddig fél szélességgel
  jobbra csúszva a minimap alá lógott).
- Teszt: screenshot Hungaroring/Monaco/Singapore előtte/utána,
  konzolhiba 0. Forrás-census külön: 2 371 845 / 1 868 048 /
  2 223 092 tri; renderelt/frame 1 522 752 / 1 861 034 /
  2 190 622 tri (low, 640×360).

## 2026-12-19 — Közös pálma-frond rendszer

- Mind a 6 pálmarendszer egységesítve: kitöltött levélkés
  512×256 textúra (nem vonalrajz), lehajló/V-hajtott 140 tri
  frond-geometria, VB.frondMaterial (opaque sor, alphaToCoverage,
  mip, alfa-élesítés), emissive visszafogva — vége a lapos
  neon-legyezőnek és a rendezetlen átlátszóságnak.
- Teszt: screenshot Miami/Singapore/Hungaroring előtte/utána,
  frond-anyag szabálysértés 11/9 → 0/0, konzolhiba 0.
  Forrás-census külön: Miami 4 324 314 / Singapore 4 555 639 /
  Hungaroring 5 630 032 tri; renderelt/frame 3 623 811 /
  3 813 774 / 4 938 001 tri (low, 640×360).

## 2026-12-19 — PN-triangle simítás alapból bekapcsolva

- Az autó-geometria 4× subdivisionja mostantól PN-triangle
  eltolással fut alapból (?tri4x=nopn kikapcsolja): a felezőpontok
  a vertex-normálok görbült felületére kerülnek, kemény élen
  (normál-cos < 0,5) eltolás nélkül.
- A/B kapu: közeli nézőpont Hungaroring/Monaco (Singapore éjszakai kép
  SwiftShader-időtúllépés miatt következő körben pótlandó),
  repedés 0, pixel-diff 0,68% (autó-régió 2,91%), konzolhiba 0.
  Forrás-census külön: Hungaroring 7 076 126 tri; renderelt/frame
  4 953 986 (PN ki) / 5 025 750 (PN be) tri, low 640×360.

## 2026-12-19 — HUD-takarás csökkentése + delta-bekötés

- Delta-panel bekötve a speedboxba (eddig teljes szélességű rejtett
  sávként sosem látszott); kompakt HUD kis képernyőn valódi
  méretcsökkentéssel minden pályán.
- Mért HUD-unió 640×360-on: 53,89% → 23,06% (Hungaroring/Monaco),
  54,83% → 27,92% (Singapore bannerrel); screenshot előtte/utána
  3 pályán, konzolhiba 0. Forrás-census külön: 7 076 126 /
  5 945 144 / 6 638 854 tri; renderelt/frame 4 667 980 /
  7 072 776 / 7 406 816 tri (low, 640×360).

## 2026-12-19 — Kamera-ütközés rendszer

- Rajt-kamera spline-alapon 5,6 m-ről indul (nem 9 m-ről, a mögöttes
  AI autó helyéről); teleport-kamera 8→5,6 m.
- Instanced épületek/falak/táblák/lelátók AABB-proxy kamera-collidert
  kaptak (Hungaroring 104, Monaco 715, Singapore 969 doboz), AI-autók
  OBB-proxyval; behúzási határ simítva, pop-in nélkül.
- Teszt: screenshot Hungaroring/Monaco/Singapore előtte/utána,
  konzolhiba 0; Monaco camDist 8,44→3,89 m, a barna takarófelület
  eltűnt. Forrás-census külön: 7 076 126 / 3 842 516 / 6 638 854 tri;
  renderelt/frame 4 661 596 / 3 615 494 / 7 406 816 tri (low, 640×360).

## 2026-12-19 — Táblarendszer (olvasható feliratok)

- Üzletsávok: egyszínű pasztell doboz helyett márkánkénti textúrás,
  kétoldalas olvasható neon felirat minden városi pályán.
- Szponzortáblák (big + low) hátoldali olvasható feliratot kaptak.
- Teszt: screenshot Hungaroring/Monaco/Singapore előtte/utána,
  konzolhiba 0. Forrás-census külön: Hungaroring 7 076 126 /
  Monaco 5 945 144 / Singapore 6 458 144 tri; renderelt/frame
  4 670 218 / 7 574 746 / 6 460 662 tri (low, 640×360).

## 2026-12-19 — TRI4X integráció (01-cars + 02-env tune + 03-terrain)

- 01-cars patch alkalmazva (runtime midpoint subdivision,
  ?tri4x=0/high/pn kapcsolók), 02-env v1 már bent volt, a
  tune_patch delta (11 csere) alkalmazva, 03-terrain már bent volt.
- Forrás-census (medium, autó nélkül): Hungaroring 9 831 190,
  Singapore 5 179 884, Monaco 4 053 088 tri. Renderelt/frame
  (start, árnyékpass-szal): 9 817 188 / 4 955 694 / 4 623 498 tri.
- Autó: Porsche 992 GT3 R forrás 233 759 → 935 036 tri (4,000×,
  skipped 0, 182 ms); AI LOD-ok szintén 4,000×. Autóval együtt
  Hungaroring renderelt 11 691 996 tri/1 060 call (medium).
- Teszt: node --check OK, konzolhiba 0 (3 pálya + autó-GLB),
  screenshot mindhárom pályán. CSS-kommentben lévő záró
  style-tag javítva (csonkította a hosztolt style.css-t).

## 2026-12-19 — Autó 4× (tri4x/01-cars) QA-kapu

- Midpoint subdivision integrálva (párhuzamos kör), független
  QA ebben a körben: Porsche 992 GT3 R forrás 233 759 →
  935 036 tri (4,000×, skipped 0); screenshot Hungaroring/
  Monaco/Singapore, konzolhiba 0, production HTTP 200.
- Renderelt (low, 640×360): Hungaroring 4 594 878 tri/1 270
  call, Monaco 3 622 238/1 429, Singapore 7 893 100/1 074.
  Forrás-census külön: 7 075 680 / 3 842 134 / 6 638 480 tri.

## 2026-12-19 — Környezet 4× (tri4x/02-env)

- Növényzet/épület/prop sűrítés minden pályán (88 csere):
  erdősáv 1,8 m + 3. sor, lomb-blob és lombkártya részletesebb,
  aljnövényzet 28 000, épületlépés 3, pálmalevél 42 tri,
  ültetőláda-bokrok; chunk/instancing változatlan, low TD=0,45.
- Teszt: node --check OK, screenshot Hungaroring/Monaco/Singapore,
  konzolhiba 0. Forrás-census (low) Hungaroring
  2 596 764→6 769 404 tri; renderelt 1 594 058→4 229 422 tri/frame
  (low, 640×360), draw call 1 320→1 325.

## 2026-12-19 — Terep/aszfalt-ribbon 4× (tri4x/03)

- Ribbon-sűrítés ×4 tri (Hermite hosszirány ×2, 3 oszlopos
  keresztprofil útkoronával/kerb-lekerekítéssel, normál-simítás),
  természeti terep 150→300 seg mikrodomborzattal, városi talaj
  2 tri → 128×128 seg, gerinc 220→440 seg középső sorral.
- Teszt: node --check OK, screenshot Hungaroring/Monaco/Singapore
  előtte/utána, konzolhiba 0. Forrás-census Hungaroring
  2 401 764→2 596 764 tri; renderelt 1 405 058→1 594 058 tri/frame
  (low, 640×360), draw call változatlan.

## 2026-12-19 — Competitor-fix (textúra, autóanyag, fény/kamera, város, HUD)

- 03 homlokzat emissive/rough szétválasztás + lépték-bucketok,
  környezeti textúrák emelése, surfaceMaps; 02 clearcoat fényezés,
  kerék/lámpa részletek, GLB anyag-osztályozás; 04 FogExp2,
  FXAA-grade, speed-blur, égbolt v2, kamera-csere; 01 városi
  sűrűség + nedves aszfalt; 05 HUD 11 érintőgomb analóg csúszkával,
  közelség/rossz-irány jelzés, tizedesvessző.
- Teszt: node --check minden lépés után OK; headless screenshot
  renderer-crash miatt elmaradt (konzolhiba 0, load 14-27).

## 2026-12-19 — Autó-orientáció MODEL_FIX

- MODEL_FIX 9→51 bejegyzés: 7 bizonyítottan hátrafelé + 42 ismeretlen
  modell orr-irány audit alapján rögzítve (36 flip:true, 13 flip:false),
  autoFlip-guard dupla fordítás ellen, kerék-spin előjel javítva
  (minden kerék hátrafelé gördült).
- Teszt: node --check OK, screenshot Hungaroring/Monaco, konzolhiba 0.
  Forrás-tri (Hungaroring környezet 1 931 870, Monaco 630 986; autó
  medián ~240k, cél ≥2M) és renderelt tri/frame (Hungaroring
  2 420 726, Monaco 509 338) külön mérve.

## 2026-12-19 — Geometria-sűrűség kör

- Kockásodás ellen: pixelRatio-plafon high 2,5 / medium+auto 2,0 /
  low 1,25; FPS-őr lassú 0,85× lépcsőkkel, 1,25 padlóval és
  visszaépüléssel (nem zuhan egy lépésben 1,0-ra); MSAA 8× + FXAA;
  anizotrópia eszközmaximum.
- Épületek chamferelt prizmával (12→32 tri, landmark 44 tri, külön
  tetőanyag), gömb/kúp/henger/lomb szegmensemelés minden pályán.
- Aszfalt 2048 albedo + 1024 normal/roughness PBR, fű 1024 + PBR,
  apron UV-nyúlás javítva.
- Autó távolság-LOD: a közeli AI is high-poly (auto max 4, high max 6),
  clearcoat-osztályozás, kerék/szárny védelem.
- Teszt: screenshot Hungaroring/Monaco/Singapore, node --check OK.
  Forrás-tri (autó medián ~240k, cél ≥2M) és renderelt tri/frame
  (Hungaroring chase 1 119 504) külön mérve — a geometria továbbra is
  a legnagyobb hiány.

## 2026-12-19 — Anyagrendszer

- Festett aszfalt: neon glow megszüntetve, világított, kopott festék
  minden pályán; az út matt (roughnessMap-hiba javítva), bumpMap
  útra/szegélyre/kifutóra/fűre, anizotrópia 16.
- Teszt: előtte/utána screenshot Hungaroring/Monaco/Singapore,
  konzolhiba 0, node --check OK.

## 2026-12-19 — Broadcast HUD

- Időkép-torony ÁLLÁS fejléccel: helyezés, csapat-színsáv, név,
  gumikeverék-chip (S/M/H/I), gap; játékos-sor kiemelve.
- Posbox pálya/időjárás címkével és kör-progressz sávval; minimap
  hármas vonallal, rajtjellel, színes ellenfél-pontokkal és
  játékos-gyűrűvel; delta ±2 s vizuális sávval; amber fokozat-chip
  váltásjelzéssel.
- Telemetria-panel alapból rejtett ([T] kapcsolja); HUD-takarás
  25,6% → 21,2% (1280×720, Hungaroring).
- Teszt: előtte/utána screenshot Hungaroring/Monaco/Singapore,
  konzolhiba 0, node --check OK.

## 2026-12-19 — Fény/kontaktárnyék rendszer

- Autó-formájú kontaktárnyék (karosszéria-sziluett + kerékfoltok)
  minden autón, időjárásonkénti opacitással; shadowMap low
  minőségen is bekapcsolva (1024/2048/4096 minőség szerint),
  szűkebb és élesebb nap-árnyékkamera (±70 m).
- Golden preset kontrasztosabb: erősebb nap, kevesebb ambient,
  mélyebb ég, horizont-haze az égbolt-shaderben; éjszaka/eső
  ambient csökkentve.
- Teszt: előtte/utána screenshot Hungaroring/Monaco/Singapore,
  konzolhiba 0, node --check OK.

## 2026-12-19 — Alfa-lomb növényzetrendszer

- A tömör faceted gömb/kúp lomb helyett procedurális alfa-levélfürt
  textúrák minden pályán: lombos fa, fenyő (tűlevél), nyárfa, bokor,
  sövény és Suzuka sakura; pálmakorona 5→8 levél.
- Instanced kontaktárnyék-korongok a fák/bokrok alatt.
- Teszt: előtte/utána screenshot Hungaroring/Monaco/Singapore/Suzuka,
  konzolhiba 0, node --check OK. Hungaroring 445 713 háromszög.

## 2026-12-18 — Suzuka cinematic

- Suzuka zöld parkos pályaként épül újra (generikus toronyerdő helyett):
  vidámpark óriáskerékkel, hullámvasúttal (mozgó szerelvény) és
  körhintával, nyolcas-felüljáró SUZUKA · ROSSA bannerrel, boxépület
  irányítótoronnyal, 61 cseresznyevirág-fa, 16 zászló a célegyenesen,
  Esses/Spoon/130R lelátók, kivetítők, gyalogoshidak, festett aszfalt.
- Teszt: screenshot-kör 4 nézőpont, konzolhiba 0, node --check OK;
  Suzuka 1592 mesh, 421 167 háromszög. A 4 pályás vizuális regresszió
  a gép CPU-túlterhelése miatt timeoutolt (következő körben pótlandó).

## 2026-12-18 — Miami cinematic

- Ovális VELTRA STADIUM íves ablakos homlokzattal, üléssor-tállal,
  tetőgyűrűvel és 4 sarokpilonnal; ál-kikötő 10 jachttal/vitorlással,
  MARINA · ROSSA kapuval és vízimentőtornyokkal; 6 pasztell art-deco
  hotel, lelátók, kivetítők, gyalogoshidak, festett MIAMI aszfalt;
  generikus toronyerdő ritkítva landmark-kizárással.
- Teszt: vizuális regresszió 10/10 PASS (Miami/Las Vegas/Monaco/
  Baku/Daytona), konzolhiba 0; Miami 227 299 háromszög, 1638 mesh.

## 2026-12-18 — Qiddiya Speed Park cinematic

- Új éjszakai pálya (30. a választóban): Tuwaiq sziklafal vetítéssel,
  Blade-gyűrű lézerekkel, emelt LED-oldalfal, hullámvasút mozgó
  szerelvénnyel, vízpark, LED-stadion, tűzijáték, terasz-lelátók.
- Teszt: vizuális regresszió 8/8 PASS, konzolhiba 0;
  Qiddiya 262 731 háromszög, 1682 mesh, 4489 instance.

## 2026-12-18 — Baku cinematic

- Lángtorony-hármas LED lángnyelv-bőrrel, Szűz-torony jellegű
  kőtorony, feltekert szőnyeg-múzeum, csavart torony,
  zászlórúd-tér hullámzó zászlóval, óriáskerék, szökőkút-tó,
  világos feliratos toronysor, lelátók, kivetítők, gyalogoshidak,
  festett BAKU aszfalt; várfal kőtextúrával, generikus díszlet
  ritkítva landmark-kizárással.
- Teszt: vizuális regresszió 8/8 PASS (Baku/Singapore/Las Vegas/
  Monaco), konzolhiba 0; Baku 246 652 háromszög, 1666 mesh.

## 2026-12-18 — Monaco + Abu Dhabi cinematic

- Monaco: mediterrán lakótornyok, sziklaoldalak, uszoda-sikán
  medencékkel, kikötői lelátók, kivetítők, gyalogoshíd, festett
  MONACO aszfalt, ritkított generikus díszlet landmark-kizárással.
- Abu Dhabi: éjszakai preset, vörös tetős ROSSA ARENA, íves
  LED-tornyok, hotel-tornyok, szökőkút-tó, óriáskerék, lelátók,
  gyalogoshidak helyes felirattal, fénycsíkok, festett aszfalt.
- Teszt: vizuális regresszió 6/6 PASS (Monaco/Abu Dhabi/Las Vegas),
  konzolhiba 0; Monaco 213k, Abu Dhabi 245k háromszög.

## 2026-12-18 — GLB alapértelmezés + rajtkapu (Vale screenshotja alapján)

- **Gyökérok:** alapértelmezésben `cfg.glb=null` volt, ezért a játékos
  beépített low-poly autóval indult; a rajt nem várta meg az AI LOD
  parse-t, így az ellenfelek is beépített doboz-autók voltak
  (43-as számú karosszéria Vale képernyőképén).
- **Alapértelmezett játékosautó GLB:** indításkor automatikusan,
  kattintás nélkül töltődik az osztály alapmodellje (GT3: Porsche
  992 GT3 R 240 609 háromszög, Formula: Red Bull RB16B, Hypercar:
  Ferrari 499P). Osztálykártya-kattintás is GLB-t tölt. Beépített
  low-poly csak külön „vész-tartalék" gombbal választható
  (`cfg.builtinExplicit`, `?builtin=1` teszt-paraméter).
- **Rajtkapu:** versenyindításkor töltőképernyő várja meg a játékos
  GLB-t és legalább 6 AI LOD modellt (3 párhuzamos parse,
  in-flight dedupe); az AI mezőny így mindig GLB. Low-poly mezőnnyel
  csak az „AZONNALI RAJT BEÉPÍTETT AUTÓKKAL" külön gombbal lehet
  indulni. GLB-hiba esetén explicit hibaüzenet, néma helyettesítés
  nincs.
- **Előtöltési prioritás:** aktuális kategória játékos high-poly →
  aktuális LOD → aktuális high → többi LOD → többi high. Előtöltés
  szünetel játékos-betöltés és rajtkapu alatt; AI LOD parse
  kerék-szétválasztás nélkül gyorsabb (nevesített kerekek pivotot
  kapnak). Fényszóró-kúp opacity csökkentve (óriás dómok ellen).
- **Teszt** (`apex-assets/tools/test_glb_field.mjs`, headless
  SwiftShader, Las Vegas): alapértelmezett Porsche GLB kattintás
  nélkül 46,2 s, rajtkapu kész 226,1 s (CPU-renderelés, valódi
  GPU-n nem mérvadó), játékos GLB 240 609 háromszög, **AI 11/11
  GLB**, pool 8 modell (53 643–434 535 háromszög), konzolhiba 0,
  PASS. Screenshot: `screenshots/glb-field-las-vegas.png`.
  Vizuális regresszió kiemelt pályákon (Monaco, Las Vegas,
  Hungaroring, Le Mans, Nürburgring GT): **10/10 PASS**, hiba 0.
- **Godot ág ellenőrizve:** alapértelmezett autó ott is GLB
  (2024 Porsche 992 GT3 R), AI 11 LOD modell, headless verseny
  Las Vegas pályán hiba nélkül indult, MISSING_ASSET_ERROR nincs —
  módosítás és újraexport nem kellett.

## 2026-12-18 — Las Vegas cinematic, automatikus autó-előtöltés, terep/kamera bugfix

- **Las Vegas full cinematic** (cinematic-track-builder skill alapján,
  alap asset-típusok + canvas-skinek): LED-gömb animált „Welcome to
  Las Vegas" mintával és fényudvarral, íves vörös VELTRA RESORT torony
  LED-logóval, arany PALAZZO torony függőleges neonnal, kaszinó-sor
  (NORDWALD, MIRAGE BAY, LAGUNA, ALPENRING, ROSSA TOWER/CASINO),
  Bellagio-jellegű szökőkút-tó animált vízsugarakkal és világító
  gyűrűkkel, Eiffel-torony sziluett, High Roller óriáskerék világító
  kabinokkal, gyalogoshidak, animált óriáskivetítők, lelátók
  tömeg-textúrával, festett „LAS VEGAS" aszfaltfelirat, pálmasorok,
  út menti neon fénycsíkok, távoli skyline és hegygerinc-sziluett.
  Saját márkák, valós logó nincs másolva. Mérés: 1674 mesh,
  18 instanced mesh (3730 instance), 259 604 háromszög a jelenetben,
  konzolhiba nélkül.
- **Automatikus előtöltés**: indításkor minden autó töltődik
  háttérben — először az aktuális kategória AI LOD modelljei, utána
  a többi LOD, majd a high-poly játékos modellek (156 fájl, 78 autó).
  Cache Storage perzisztens cache (apex-models-v1), párhuzamos
  chunk-letöltés, garázs-státusz és kártya-jelölés („✓ kész"),
  AI mezőny kategória-LOD klónokból, menet közbeni csere ha még tölt.
  Parsed LOD LRU max 14, high-poly parse csak választáskor.
- **Terep/kamera bugfix** (Vale éles tesztje alapján): finomabb
  terep-rács, széles lapos pályafolyosó, korlátozott dombok,
  hegygerincek távolabb/alacsonyabban, chase kamera ütközésvizsgálat
  épületekkel, szűkebb pályapozíció-keresés. Valódi gyökérok:
  korlát/oszlop InstancedMesh darabszám-túlcsordulás
  (Math.floor(N/6)*2=332 helyett 334 instance) — a túlcsordult
  instance-mátrixok óriás síkokként jelentek meg a pályán.
- **Vizuális regresszió**: minden pályán rajt+közép screenshot,
  fekete-képpont arány és állapot-ellenőrzés
  (tools/test_visual_regression.mjs, WebCaseDriver-módszer).

## 2026-12-18 — Sketchfab modellek: GT3, Hypercar, NASCAR, Formula, utcai sport

- 68 Sketchfab modell bekötve CC-licenccel, szerzőmegjelöléssel:
  GT3 20 (Porsche 992 GT3 R, Ferrari 296/488, Mustang, AMG, BMW,
  McLaren, Huracán, Audi, Aston, Toyota, Lexus, Nissan, Acura,
  Corvette, Bentley…), Hypercar 12 (Ferrari 499P, Toyota GR010,
  Porsche 963, BMW M Hybrid V8, Peugeot 9X8…), NASCAR 6,
  Formula +8 (MCL38, RB19/RB20, SF-23, Formula E, IndyCar…),
  utcai sport 22 (Revuelto, Jesko, LaFerrari, Senna, AMG One…).
- Optimalizálva Meshopt + WebP: játékos 1,2–5,7 MB, AI LOD mezőny
  klónokkal, töltőképernyő, modellenkénti cockpit-kamera.
- Auto menetirány-fordítás és kerék-node validálás.
- Chunk-manifest 156 modellre bővítve (sha256 ellenőrizve).
- Kreditek és ASSETS_LICENSES.md frissítve szerzőnként.

## 2026-12-18 — Baked kerekek, síktükrözés, Neon City, telemetria

- 6 baked F1 modell (SF71H, R.S.18, Audi R26, Cadillac MAC-26,
  SF-26, RB22) kerekei geometria alapján szétválasztva: forognak
  és az elsők kormányoznak, játékosnál és AI LOD mezőnynél is.
- Nedves síktükrözés esős/éjszakai pályán (planar reflector
  512×256, FPS-őrrel kapcsolható), AI fénycsíkok.
- Új pálya: Neon City (29 pálya összesen) neonfeliratokkal,
  cseresznyefákkal, sárkány-kapuval; Singapore/Baku/Monaco/
  Vegas/Hungaroring sűrítés, kemping-sátrak természeti pályákon.
- Telemetria-HUD: G-load, fékhő, futómű-út, szektoridők (T gomb).
- Műhely/Futómű és Kormány-beállítás képernyők működő csúszkákkal.
- Fékfüst, kipufogó-láng, AI rázókő-szikra, szorosabb AI-csaták.
- Éjszakai világítás finomítva (ablak-emissive, bloom, exposure).

## 2026-12-18 — F1 GLB modellek

- 10 valódi F1 modell a Garázsban (Ferrari SF71H/SF-26/F60, Red Bull
  RB16B/RB22, Audi R26, Cadillac MAC-26, Renault R.S.18, McLaren
  MP4/23, Minardi PS01), optimalizálva: 2,7–4,7 MB, Meshopt + WebP.
- AI mezőny LOD változatokkal, töltőképernyő, modellenkénti cockpit.
- Chunk-manifest hosztoláshoz (80 KB-os darabok + sha256).
- Licenc ismeretlen — csak nem kereskedelmi használat, lásd Kreditek.

## 2026-12-18 — Első játszható böngészős kiadás

- Főmenü, garázs/setup, pilótaprofil, irányítás képernyők a jóváhagyott
  látványtervekkel (VELTRA R9 GT3, GT3 chase, Formula cockpit, Hypercar box).
- 3 autóosztály (Formula V24, VELTRA R9 GT3, Hypercar Vesper),
  3 időjárás (aranyóra / esős felszáradó / éjszakai endurance).
- Three.js 0.160 lokálisan (`lib/`, importmap) — offline működés böngészőben
  és Android WebView-ban; ACES tone mapping, UnrealBloom, árnyékok,
  égbolt-shader, köd, eső/vízpermet/szikra/por részecskék, izzó féktárcsa.
- 12 autós mezőny (11 AI), rajt-visszaszámlálás, kör/szektor/delta,
  időmérő torony, minimap, team rádió, DRS/ERS, drift, sérülés, gumikopás.
- Boxkiállás (B) referencia-stílusú képernyővel és valós állóidővel.
- Engineering Labs telemetria szünetben + CSV export.
- Külső GLB betöltés a Garázsban `vehicle_rig_map.json` szerződéssel,
  explicit `MISSING_ASSET_ERROR` hibakezeléssel (nincs néma fallback).
- `scripts/verify_assets.py` asset-auditor + `asset_audit_report.json`.
- Érintővezérlés, teljes képernyő/landscape kérés, FPS-alapú minőség-őr.
- Tesztelve headless Chromiumban (SwiftShader): menü/garázs/profil/eső/box
  screenshotok, fizika-szimuláció (kör teljesítés, AI tempó), konzolhiba nélkül.
  Javítva teszt közben: NaN HUD-értékek, fekete composer-kép (UnsignedByte RT),
  tükrözött táblák, kamera terep alá kerülése, AI tempó/gumikopás egyensúly.

## 2026-12-18 — Iteráció 1: látványugrás + cockpit + GLB-pipeline

Részletek és mérések: ITERATION_LOG.md. Főbb pontok:

- Részletes autók (szárny/rajtszám/splitter/canard/diffúzor/tükör/LED/
  rács/karbon/kerékjárat), egyedi AI livery-k, játékos GT3 arany felni.
- Cockpit-belsőtér: bukókeret, műszerfal-kijelző, gombos kormány kesztyűs
  kezekkel, tükrök, animált ablaktörlő, esőcseppek a szélvédőn.
- Pálya: kopott aszfalt, rajtvonal/rajtkockák/boxfestés, dupla korlát,
  drótkerítés, féktávtáblák, lelátó zászlókkal, boxépület garázsajtókkal,
  irányítótorony, hegygerinc-sziluettek, rétegelt erdő.
- Nedves tükröződés-érzet, féklámpa-fénycsíkok, sűrűbb spray, reflektor-kúpok.
- Játékélmény: analóg pedálok, AI rajtreakció/gumiszalag, szélzaj, HUD gap-ek
  és pozícióváltozás, utolsó kör/legjobb kör jelzés, konfetti dobogónál.
- Nagy GLB (35–90 MB) betöltés töltőképernyővel, auto-orientáció/skálázás,
  kerék-pivotok, anyagfinomítás, statisztika, szerző/licenc → Kreditek
  képernyő, ASSETS_LICENSES.md, szintetikus GLB loader-teszt.

## 2026-12-18 — Iteráció 2: 28 pálya (F1 + Le Mans + Daytona + Nordschleife)

- Adatvezérelt pályarendszer tracks.json alapján, pályaválasztó képernyő.
- Kiemelt pályák landmarkokkal: Monaco (alagút, kikötő, kaszinó), Las Vegas
  (éjszakai neon, LED-gömb), Abu Dhabi (hotel-ív, kikötő), Singapore
  (óriáskerék), Baku (várfal), Hungaroring (dombos erdő).
- Városi/sivatagi/kikötői környezet-generátor világító ablakokkal és
  neonfeliratokkal (saját márkák).

## 2026-12-18 — Modell-orientáció mélyjavítás + környezet-kör (Vale screenshotjai)

- 156 fájlos modell-audit (`apex-assets/MODEL_AUDIT.md`): 82 gyanús fájl,
  hossz Y-on (BMW M4 GT3, NASCAR Camry), duplikált/tükrözött geometria,
  7 textúra nélküli modell, alpha=0 rim-blur.
- Explicit `MODEL_FIX` tábla, outlier-pruning visible-only bboxszal,
  végső földre ültetés pivotokkal, kerék-pivot validálás, textúra nélküli
  fehér anyagokra tint, eltolt rajtrács (12 m sor, ±3,4 m oldal).
- Környezet: rétegelt lombkoronás fák, terep-textúra, kerítés csak ahol
  kell, reklámtáblák/lelátók/épületek sűrítése, felhő javítás.
- Teszt: BMW 2,06×1,44×4,85 m minY 0; McLaren 720S narancs, 1,30 m;
  Alpine A424 1,32 m, AI mezőny magasság 1,28–1,34 m, minYrel 0;
  JS szintaxis OK. Skill: `custom-skills/vehicle-integration/`.

## 2026-12-18 — Singapore cinematic + éjszakai tükrözés finomítás

- Singapore Marina Bay cinematic szintre emelve: hajó-tetős
  hármas torony, tüskés kupolapár, szuperfa-liget, lótusz-
  múzeum, Flyer, szökőkút, feliratos tornyok, lelátók,
  kivetítők, hidak, festett aszfalt.
- Éjszakai síktükrözés gyengítve, kivetítő-feliratok
  helyszínenként helyesek.

## 2026-12-18 — Asphalt-ihletű arcade réteg
- Drift-lánc stílusponttal és nitro-visszatöltéssel, near-miss +150,
  takedown boost-ütközésnél +750, shockwave teli nitróval dupla Shiftre,
  nitro-láng és FOV-kick. Módszertan: ASPHALT_METHODS.md (asset-másolás nélkül).

## 2026-12-18 — Daytona bankelés + speedway

- Döntött kanyarok: Daytona 26 fok, Zandvoort ~11 fok, máshol camber;
  út, korlát, kerítés, autók magassága/dőlése és tapadása követi.
- Daytona tri-ovál lelátófal, pontozótorony, infield tó/garázsok,
  kivetítők, hidak, festett aszfalt.

## 2026-12-18 — Le Mans cinematic (falvak + Mulsanne)

- 35 francia kőház zsalugáteres bőrrel 6 faluszakaszban, 2 templom
  óratoronnyal, íves VELTRA-híd, óriáskerék, 4 lelátó, 4 kivetítő,
  2 gyalogoshíd.
- Mulsanne nyárfa-fasor (66 instanced fa), 16 reflektoroszlop,
  50 kőfal-szakasz, festett LE MANS/MULSANNE/ARNAGE aszfalt.
- Lelátó-kit tető világosítva. Mérés: 1583 mesh, 526 261
  háromszög, regresszió 10/10 PASS, konzolhiba 0.

## 2026-12-18 — Hungaroring cinematic (Mogyoród)

- Domboldali HUNGARORING felirat trikolórral, íves kapu, 4 nevesített
  lelátó (1-es kanyar/Sikán/Mogyoród/Célegyenes), 3 kivetítő, 2 híd.
- Mogyoród falu: 18 ház (csárda/lángos/fagyizó/vendégház feliratok) +
  templom; 20 animált magyar/ROSSA zászló a célegyenes mentén.
- Poros középső szektor porfoltokkal és szalmabálákkal, piros/zöld
  fénycsíkok, festett aszfaltfeliratok.
- Neonfelirat betűméret-illesztés (hosszú felirat nem vágódik le).
- Mérés: 1616 mesh, 373 802 háromszög, regresszió 8/8 PASS, hiba 0.

## 2026-12-19 — Mesh-merge + sűrűbb mezőny, közelebbi chase

- Autó mesh-merge minden GLB modellen (anyag szerint, kerék-pivotok
  megmaradnak): Porsche 992 GT3 R 126→64, McLaren 720S LOD 182→13 mesh.
- Rajtrács sűrítve (8,6 m sor), chase-kamera közelebb (5,3–7,3 m):
  a mezőny sűrűn látszik a képen. Konzolhiba 0, 3 pályán tesztelve.

## 2026-12-19 — Fizika/AI bekötés (APEX_PHYS + versenyvonal-AI)

- Valós végsebesség: GT3 186 → 286,5 km/h játékban mérve, 0–100 3,32 s,
  oldal-G 200 km/h-nál 14,1 → 1,66 G (súrlódási kör, leszorítás).
- AI: versenyvonal, előzés/védekezés, determinisztikus skill,
  AI–AI ütközés; 90 s mezőnyteszt: átfedés 0 pár-s, max 256,7 km/h.
- Sérülés komponensenként (aero/futómű/fék), boxban javítható;
  oldalsó érintés nem sérít, ráfutás arányosan igen. Konzolhiba 0,
  3 pályán screenshot-tesztelve.

## 2026-12-19 — Környezet-chunk finomítás + input-javítás

- Ritka instancing-chunkok beolvasztva, szorosabb bounding sphere,
  azonos anyagú tömb egy draw call: chunk-mesh Hungaroring
  242→166, Monaco 115→84, Singapore 117→96, konzolhiba 0.
- pollInput frame-enként egyszer fut (nem fizika-al-lépésenként):
  gáz/fék simítás és shockwave-duplatap frame-pontos.

## 2026-12-19 — Statikus környezet-merge

- A statikus pályakörnyezet anyag+szektor szerint összeolvasztva:
  Hungaroring 187→24, Monaco 371→54, Singapore 308→49 mesh
  (animált/élő elemek kizárva, kamera-collider megmarad).
  Konzolhiba 0, 3 pályán screenshot-tesztelve, ?nomergeenv=1 kapcsoló.

## 2026-12-19 — Növényzet-sűrűség + lomb-LOD

- Természeti pályákon fa 2 400→3 200 (közeli 143→247), bokor
  950→1 450, aljnövényzet 8 200→11 800, lombkártya 31 806→44 726
  (Hungaroring mérés); távoli lomb olcsóbb LOD-dal, finomabb
  chunk-culling. Városi pálmasor sűrűbb, 14 levél/pálma.
- Konzolhiba 0, 3 pályán (zöld/városi/éjszakai) előtte/utána
  screenshot ugyanarról a nézőpontról.

## 2026-12-19 — Competitor2
- Nedves városi éjszaka, természeti tájak, nitro láng, HUD üveg/torony, fény/motion hangolás integrálva (10 210→11 389 sor).

## 2026-12-19 — Sprint40 integráció batch A+B+C

- 0–1. fázis: 29-perf chunk-culling/árnyék-ütemezés/tükröződés-ritkítás
  (?noperf29=1 kill switch), 01-feny bloom-plafon 1920×1080 + smoothWidth
  0,65, 38-teszt hook (applyWeather/perf29), 32-menu magyar javítások.
- 5. fázis: 22-singapore neon, 23-miami marina V2 + pálmasorok,
  24-suzuka sakura óriáskerék.
- 4. fázis: 13-hang új hangmotor (6 osztálypreset), 19-sebesseg 3D
  szélcsíkok (1 draw call, max 280 instance), CSS speedlines kikapcsolva.
- Screenshot-kapu low 640×360: Hungaroring 592 draw call / 2 031 240
  renderelt tri, Singapore éjjel 781 call / 650 170 tri, konzolhiba 0
  (diag). Miami/Suzuka kapu SwiftShader-timeout párhuzamos tri4x
  terhelés alatt, vizuálisan még nem igazolt.

## V3 (2026-12-19)
- HUD üvegpanel viewport-arányos, bloom/puddle/nedves aszfalt/expozíció
  hangolás referencia pixel-metrika alapján (lum 58,4 vs ref 90,0).

## 2026-12-19 — Polished 60 (köztes)
- Miami/Qiddiya/Singapore/Suzuka/Monaco/Hungaroring jelenet-polish,
  sivatagi és havas autópálya, neon város, garázs stúdió, broadcast HUD.
- HDR env fény/GI, SSAO v2, interior-mapping, PBR autó, nedves aszfalt
  blending, víz/terep/növényzet blending, spray/eső/szikra, tűzijáték.
- Boot pageerror-javítások (asphaltWD, uCloudCover), hosztolt build 6 rész.

## 2026-12-19 — P0 textúra-cap integráció

- Osztályonkénti canvas-textúra és anizotrópia plafon minden pályán
  (facade/banner/crowd/screen/foliage/livery), mobil 1024-es plafon
  megőrizve; facade-aux dispose, InstancedMesh-buffer dispose.
- Modell: városi canvas-VRAM auto 355,6→192,7 MiB (−46%), low
  →59,6 MiB. Teszt: screenshot-kapu Hungaroring/Monaco/Singapore
  3/3 pass, konzolhiba 0; renderelt 8 084 146 / 5 231 920 /
  5 675 130 tri/frame (low, 640×360), forrás-census külön:
  7 076 126 / 5 945 144 / 6 638 854 tri.
- Deploy dpl_6AnR8tdifQVZMKE7GCVSC9rJkLnC, végpontok HTTP 200.

## 2026-12-20 — Kontaktárnyék-erősség (APEX-ITER-CONTACT)
- shadowTex alfa-profil erősítve (mag 0,60→0,80, kerékfolt 0,78→0,92),
  kontakt-opacity golden/rain/night 0,52/0,30/0,44→0,70/0,40/0,60,
  placeContact forgatás nélkül (kerékfolt a keréken marad).
- Screenshot-kapu Hungaroring/Monaco/Singapore előtte/utána, konzolhiba
  0; autó alatti sötét pixel Hungaroring 33,9→40,5%, Monaco
  14,0→18,9%, Singapore 33,5→34,0%.

## 2026-12-20 — Fű + kavics-kifutó anyag (APEX-ITER-GRASS/GRASS2)
- Fű: mélyebb zöld alap, erősebb kaszálási sáv, nagyobb világos
  csúcsú fűszál-csomók, kevesebb száraz folt, erősebb normal.
- Kavics-kifutó: barna földút-jelleg megszüntetve, hűvös szürke-bézs
  kőszín, finomabb bump. Screenshot-kapu 3 pályán, konzolhiba 0.

## 2026-12-20 — Éjszakai highlight soft-clip (APEX-ITER-NIGHTCLIP)
- Éjszakai expozíció-presetek csökkentve (night 1,52→1,30, Singapore
  1,56→1,34, SG 1,46→1,32), emissiveScale 1,55→1,28, bloom
  0,54–0,58→0,48–0,50, expozíció-snap váltáskor.
- Screenshot-kapu Hungaroring/Monaco/Singapore előtte/utána,
  konzolhiba 0; Singapore tiszta fehér pixel 0,173%→0,097% (−44%),
  nappali pályák változatlanok.

## 2026-12-20 — HUD címke-csonkolás (APEX-ITER-HUDLABEL)
- Kis viewporton h-gap rövid forma (▲/▼ vezetéknév + delta),
  minimap pályanév generikusan rövidítve (MARINA BAY, MONACO),
  bal HUD-oszlop 132→146 px; asztali elrendezés változatlan.
- Screenshot-kapu Hungaroring/Monaco/Singapore előtte/utána,
  konzolhiba 0; h-gap 213/114→128/128 px, clipCount 1→0 mindhárom
  pályán, toronynevek is teljesen kiférnek.

## 2026-12-20 unreal30 (30 ügynök)
- 30 sáv audit/patch: workspace/apex-assets/unreal30/ (30 README, 5148 sor).
- Integrálva: fizika U17 (guminyomás, tengelyterhelés, traction cap, yaw-kick, FFB), hang19, tram06 pedál-HUD+sín, kamera16 (trauma-shake, FOV, lookback, replay, fotómód), minimap15 hibajavítások, AI védekezés/előzés, növényzet11 (fade, alfa-depth, tri-vágás), heap26 cache-leak javítás.
- QA Miami low builtin: draw medián 295/p95 297, tri medián 1,183M, heap 82,4 MB, konzolhiba 0, 11 AI.
- KPI másik pálya: Hungaroring 249/1,076M kapun belül; Alpen 313 draw, Singapore 372 draw kapu felett.
- Őszinte pontozás: QA rubrika 0/7 jelenet, átlag 20,9/60 pontozható képeken. Nem cinematic kész.

## 2026-12-20 P0NEXT2
- Env tri szerkezeti vágás + Singapore transparent FX konszolidáció mobil/low.
- GLB singleton merge mobil/low.
- Suzuka cockpit cabin/tető takarás javítása.
- QA: Singapore GLB 375 draw/1,444M tri builtinExplicit=false; Miami285/1,109M; Suzuka cockpit242/0,889M; konzolhiba0.

## 2026-12-20 APEX-ITER-DRAWMERGE
- Low/mobil GLB shadow-caster trim: bucketenként csak a legnagyobb
  merged csoport castol. Shadow casters −36…−63%, shadow tri
  −9…−45% (Hungaroring/Miami/Singapore), konzolhiba 0.

## 2026-12-20 NEXT11
- Singapore GLB mobil draw 375→335, tri 1,444M→1,187M (qa-fast, konzolhiba 0); draw<300 még nincs.
- Miami aszfalt teal/víz-hatás anyagjavítás, Miami builtin 283 draw/1,109M tri.
- Wall stats hook, Suzuka élő tükör/HUD-mérés/vista anchor (böngészős bizonyíték hátravan).

## 2026-12-20 APEX-ITER-BOARDATLAS
- Reklámtáblák: 10 márka × 2 típus külön anyaga helyett big/low
  atlasz + merged quad-mesh elöl/hátul (4 draw), kamera-proxy
  megőrizve, kill ?noboardatlas=1.
- Screenshot-kapu Hungaroring/Miami/Singapore előtte/utána,
  konzolhiba 0; draw 307→271 / 406→374 / 330→297 (low 640×360).

## 2026-12-20 APEX-ITER-SIGNSMERGE
- Marshal LED panelek (56 mesh) + LED-kivetítő keret/oszlop mobil/low
  alatt mergeStaticEnv-be kerül (noMerge feloldva, élő marshal-textúra
  képviselő anyagként marad), kill ?nosignsmerge=1.
- AI tier-classify: wiper/mirror/etc. ősfanév alapján is tier1.
- Screenshot-kapu Hungaroring/Miami/Singapore előtte/utána,
  konzolhiba 0; noMerge-skip −64/pálya, jelenet mesh −~62/pálya,
  rajtrács draw 271→271 / 374→373 / 297→297 (low 640×360).

## 2026-12-20 HenrisTower HQ
- HenrisLabs HQ torony landmark minden pályán, mobil LOD és desktop high
  GLB streaminggel, KPI-őrző merge-dzsel.

## 2026-12-20 APEX-ITER-OVERPASSBAKE
- Felüljáró-forgalom autói mobil/low alatt vertex-color bake-kel
  5→2 mesh/autó (standard test/üveg/gumi + basic lámpák HDR-rel),
  kill ?nooverpassbake=1.
- Screenshot-kapu Hungaroring/Miami/Singapore előtte/utána,
  konzolhiba 0; highway mesh Miami −18, Singapore −27.

## 2026-12-20 APEX-ITER-FLOODINST
- Reflektor-rendszer: 16 fej + 16 fény-kúp + 16 fényfolt (48 mesh/
  anyag pályánként) helyett 3 InstancedMesh közös anyaggal, minden
  pályán; applyWeather floodKind-alapú opacity/visible, low-on az
  éjszakai kúp többé nem rejtett. Kill: ?nofloodinst=1.
- Screenshot-kapu Hungaroring/Miami/Singapore előtte/utána,
  konzolhiba 0, Hungaroring pixel-azonos; jelenet mesh −45/pálya,
  rajtrács draw Hungaroring 280→280, Singapore 327→309 (AI-pool
  szórással).

## 2026-12-20 APEX-GT30 GT cockpit + Vegas/Marina Bay/Qiddiya
- GT szem szerzői pont közelébe (gt3 y1,16 z0,16), eső-offset előre,
  fix autó-lokális clipping-z (gt3 −0,34), near 0,12.
- Kamera simítás: heading/Y/latG/accel damp, sin-bob ki, shake cockpitban
  22%, karosszéria bob/roll/pitch 0,55–0,65× öröklés overlay-szinkronra,
  kormány-forgatás 1,15×, dupla GLB-kormány cockpitban rejtve.
- Las Vegas qiddiya-night neon preset, strip ×2,3; Singapore nedves
  planar 0,36→0,62, grade; Qiddiya planar 0,46, exposure/bloom clip ellen.
- HUD: las-vegas neon scene-akcentus. Kill: ?nogt30=1.
- QA: load>13 mellett SwiftShader inconclusive, screenshot/KPI pótlás kell;
  nem cinematic kész.

## 2026-12-20 APEX-HENRIS-QA
- HenrisTower meshopt/quantized GLB merge-javítás: mobil 17→1 draw,
  torony látható 172,7 m landmark minden pályán (kill ?nohenris=1).
- Miami A/B bizonyíték: delta +1 draw / +22 657 tri / heap +0 MB,
  konzolhiba 0, chase+cockpit screenshot. Több pálya QA terhelés
  miatt inconclusive, pótlás kell.

- GT30 QA: GT cockpit kormány/dash láthatóság és kis kijelzős touch takarás javítva;
  Las Vegas, Singapore, Qiddiya GLB chase/cockpit DOM screenshot és KPI rögzítve.

## 2026-12-21 APEX-ITER-PALMCUT
- Pálma/planter mega-chunkok (Miami fronds 87k tri R538,
  coconuts 62k R538, Singapore planterShrubs 61k R465)
  chunkedInst-ra téve mobil/low-on, 380 m cellával,
  ritkítás nélkül, hajlított frond-geometriával.
  Kill ?nopalmcut=1.
- Screenshot-kapu Hungaroring/Miami/Singapore előtte/utána,
  konzolhiba 0, vizuálisan azonos; renderelt tri Miami
  −1,0%, Singapore −4,1%, draw +9/+6 (chunkolás ára).

## 2026-12-21 APEX-ITER-ROWCUT
- palmRow/palm2 rendszerek (430 m cella, R~490 chunk, frond
  plane-LOD laposítás 54→2 tri, 55% count) chunkedInst _rowCut
  ágra téve mobil/low-on: 340 m cella, frond-geometria védve,
  count 100%. Kill ?norowcut=1.
- Screenshot-kapu Hungaroring/Miami/Singapore előtte/utána,
  konzolhiba 0; Hungaroring kontroll változatlan, Miami draw
  302→299, renderelt tri a frond-részlet visszaállítása miatt
  nőtt (AI-pool szórással).

## 2026-12-21 APEX-ITER-CROWDGEO
- Mobil/low crowd ember-LOD: fejgömb 8×6→6×4 (80→36 tri),
  kar 6→5 szegmens; fő 162→114 tri (−29,6%), létszám és
  sziluet megőrizve, desktop érintetlen. Kill ?nocrowdgeo=1.
- Screenshot-kapu Hungaroring/Miami/Singapore előtte/utána,
  konzolhiba 0; Hungaroring census −275 472 tri (5739×48),
  renderelt tri −3,4% / Singapore −2,5%.

## 2026-12-21 APEX-ITER-WHEELCUT
- Névtelen builtin-autó mesh-ek atlaszba mobil/low-on: féktárcsa
  4/autó (discTex heap-keep + clearRace keep-globals, eddig
  image=null miatt bukott a disc-atlasz), rajtszám-tábla 4/autó
  (plateMat emissive-kivétel, 1.08 vertex-color bake), hátsó
  féknyereg 2/autó (gyűjtés leválasztva _dlDisc-ről).
  Kill ?nowheelcut=1.
- Screenshot-kapu Hungaroring/Miami/Singapore előtte/utána,
  konzolhiba 0; Hungaroring rajtrács draw 326→239 (−87),
  névtelen mesh 118→31, Miami/Singapore GLB-pool változatlan.

## 2026-12-21 APEX-ITER-SHADOWGATE
- Shadow-caster rank-kapu azonnal buildRace/swap után mobil/low-on
  (legközelebbi AI <=38 m castol, többi kontaktárnyékkal), eredeti
  caster-halmaz userData.apexCaster taggel; updateCarLOD GLB
  whitelist és setAIHigh ugyanezt használja, blendJunk castolhat.
  Kill ?noshadowgateinit=1.
- Screenshot-kapu Hungaroring/Miami/Singapore előtte/utána,
  konzolhiba 0; caster 24→4 / 13→3 / 13→3, árnyék-tri
  −80%/−82%/−73%, render headline változatlan (grid nem frissít
  árnyéktérképet).

## 2026-12-21 APEX-ITER-TINTFIX
- McLaren 720S GT3 AI egységes narancs anyaghiba javítva: a
  tint csak a paint/primary anyagra kerül, a névben kódolt
  fekete trim/kerék/rács/belső a nevüknek megfelelő sötét színt
  kapja; egymanyagos tint-modelleknél legacy viselkedés marad.
  Kill ?notintfix=1.
- Screenshot-kapu Hungaroring/Miami/Singapore előtte/utána/kill,
  konzolhiba 0; Miami azonos poolnál tri/census változatlan,
  draw +6.

## 2026-12-21 APEX-ITER-HUDC6
- Kis viewport (<=820px / <=480px magas) HUD-fedése csökkentve:
  640×360 rajtrácson 29,6%→21,9% (Hungaroring/Miami),
  33,9%→24,7% (Singapore). Átmeneti elemek (prox/battle/
  banner/lower-third) és tower/speedbox/posbox/radio/minimap
  kompaktabbak, információvesztés nélkül, desktop érintetlen.
  Kill ?nohudc6=1.
- Screenshot-kapu Hungaroring/Miami/Singapore előtte/utána/kill,
  konzolhiba 0; kill pontosan a before-fedést adja vissza.

## 2026-12-21 APEX-P0DESK
- Desktop P0: falióra-countdown + watchdog (beragadó 3-2-1 vége),
  chase kamera min. 3,4 m (fekete téglalap saját karosszériából vége),
  floodHeads anyag-kivétel javítva, context-restore loop-újraindítás,
  desktop DRIFT gomb (egér/Space/X) + működő slip-generálás.
  Kill: ?nop0desk=1.
- QA: Singapore/Hungaroring/Miami desktop viewport GLB screenshotok,
  konzolhiba 0, drift vr 0,80→4,77 m/s kézifékkel.

## 2026-12-21 APEX-ITER-MERGEBUDGET + GROUPCUT + NEONCUT
- envDraw2 merge mobil/low-on: bucket>=2, cap 26k/12k tri, budget
  120k tri (kill ?nomergebudget=1); neon signage család egy bucket
  <=8000 tri esetén (kill ?noneoncut=1); ismétlődő anyagú
  anyag-tömb csoport-összevonása chunkedInst-ben (kill
  ?nogroupcut=1). Desktop érintetlen.
- Screenshot-kapu Hungaroring/Miami/Singapore előtte/utána/kill,
  konzolhiba 0; draw 239→238 / 358→357 / 342→342, renderelt tri
  +410 / 0 / +72; kill pontosan a before-számokat adja vissza,
  Miami pixel-azonos.

## 2026-12-21 APEX-ITER-INSTCOMBINE + DRIFT kompakt
- Azonos nevű/anyagú instanced env-rendszerek (bldgTrim:*) egyben
  újrachunkolva mobil/low-on, ≥25% draw-megtakarítási kapuval
  (kill ?noinstcombine=1); ≤20k tri rendszer egy bucket.
- DRIFT gomb kis viewporton (≤820×480) kompakt 96×42, nem takarja
  a rádiót.
- Screenshot-kapu Hungaroring/Miami/Singapore előtte/utána/kill,
  konzolhiba 0; draw 238→238 / 357→353 / 342→335, renderelt tri
  +0/+96/−36; kill pontosan a before-számokat adja vissza.

## 2026-12-21 APEX-ITER-PALMCELL
- Palm instanced rendszerek (palmFronds/Fronds2/RowFronds/Nuts)
  900 m cellával újrachunkolva mobil/low-on, cells<list kapuval
  (kill ?nopalmcell=1). Fél-sík bucket mérve elvetve
  (+64k renderelt tri Miami).
- Screenshot-kapu Hungaroring/Miami/Singapore kill/after,
  konzolhiba 0; draw 243→243 / 332→330 / 270→266, renderelt
  tri változatlan / változatlan / +6 852.

## 2026-12-21 APEX-ITER-COLORCELL
- instCombine instanceColor rendszerekre is (planterShrubs
  Singapore 6→4 mesh), példányonkénti színmásolással, 900 m
  cellával, cells<list kapuval (kill ?nocolorcell=1). Desktop
  érintetlen.
- Screenshot-kapu Hungaroring/Miami/Singapore before/after/kill,
  konzolhiba 0; Miami kill bitre azonos az afterrel, Hungaroring
  kill bitre azonos a before-ral; Singapore headline draw
  AI-pool szórás miatt nem összevethető.

## 2026-12-21 APEX-LAYOUT-V3
- Mind a 24 F1 pálya nyomvonala újraírva László referencia-
  sziluettjei alapján: valós képarány, jellegzetes szakaszok,
  forgásirány ellenőrizve, 559 kontrollpont. Kill: ?layout=v2.
- Előtte/utána összesítő ábra és pályánkénti tábla:
  workspace/apex-assets/p0-layout-v3/REPORT.md.

## 2026-12-21 APEX-ITER-CROWD-TIER
- Low-on szigorúbb crowd LOD: lelátó tier-küszöb 110/200 m →
  82/150 m, loose tömeg 95→70 m, loose láthatóság 320→240 m
  (kill ?nocrowdtier=1). Desktop érintetlen. Sávonként
  lelátónként ~33–40k tri megtakarítás verseny közben.
- Screenshot-kapu Hungaroring/Miami/Singapore before/after,
  konzolhiba 0, vizuálisan azonos; valós-rAF probe igazolta a
  tier-viselkedést. SCATTERCELL kísérlet mérve elvetve
  (canopy +18 draw, −3k tri).

## 2026-12-21 APEX-ITER-PITBOX
- A boxutca pitBox festés-kvadok (10 db/pálya, op 0,8) az
  envMerge op<0,85 kapuja miatt sosem vonódtak össze;
  szűk kivétel kis-tri, textúramentes, depthWrite-os
  festés-kvadokra op>=0,75 esetén (kill ?nopitbox=1).
  Desktop érintetlen. Az (unnamed) 21 mesh/32k tri többi
  része útszalag-ribbon és egyedi festés, jogosan külön.
- Screenshot-kapu Hungaroring/Miami/Singapore
  before/after/kill, konzolhiba 0; azonos census mellett
  draw −6 mindhárom pályán, renderelt tri +6.

## 2026-12-21 APEX-ITER-VEGSEG
- A NEXT9 tri-tierből kimaradt növényzet-geometriák mobil/low
  szegmens-tierje: pálmalevél 54→28, fenyőkúp 126→60,
  kókusz/palmNuts 140/120→80, fa-kontaktkorong 30→18
  tri/példány (kill ?novegseg=1). Desktop/high változatlan.
- Screenshot-kapu Hungaroring/Miami/Singapore before/after/kill,
  konzolhiba 0; renderelt tri −124k/−172k/−78k (−7,0/−7,7/−4,6%),
  draw 311→311 / 398→389 / 406→399; kill bitre a before-számokat
  adja, jelenet vizuálisan azonos.

## 2026-12-21 REF10
- Singapore/Qiddiya/Henris-neon/Alpen-tram/drive/GT3/Budapest/
  esős-cockpit/rajtjelenet/garázs patchek, kill switchekkel.
  Részletek ITERATION_LOG.md REF10 bejegyzés.

## 2026-12-21 P0 épület + cockpit
- Épület-az-úton guard minden pályára (?nop0bld=1 kill).
- Cockpit rig + kamera-Y és merge-takarás javítás (?nop0cock=1 kill).

## 2026-12-22
- Új game/ kódbázis váz (W01) és motor-mag (W02) a plans audit alapján; legacy játék változatlan.

## 2026-12-22 APEX integráció (W03+W04+gap)
- W03 harness devOnly buildbe (`build:harness` → dist-harness/); éles
  JS 1 251 347 → 577 625 B. Perf-kapu HOLD: 577 625 > 524 288 B keret
  (three.js WebGLRenderer önmagában 535 851 B), keret nem lazítva.
- @types/three 0.188.0 és playwright-core 1.57.0 pontos verzióra
  rögzítve package.json + package-lock.json-ban.
- Teszt 157/157 PASS, gate 13/14 (egyetlen bukás perf-smoke).
  Legacy index.html változatlan, deploy nem történt.
- GitHub push blokkolva: 403 Resource not accessible by integration
  (kártya jóváhagyva); távoli main változatlan 1337a69, push nem történt.

## 2026-12-22
- game/: W06 járműfizika+gumimodell, W07 bemenet/profilok/segédek; tesztek 429/429.
- GitHub main: 9f9dddde703c (W03–W05+W11).

## 2026-12-22
- game/: W10 gumi ho/kopas, uzemanyag/fekho/serules/ERS/DRS,
  box-allapotgep, AI taktika/strategia; apex-test erintes 57 -> 5.
