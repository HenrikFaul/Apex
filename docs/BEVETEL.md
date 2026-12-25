# Hogyan kereshet pénzt a ROSSA?

Rövid, őszinte terv. A játék ma teljesen ingyenes, és sehol nem kér valódi pénzt.
A játékon belüli pénz (CR), a műhely, a bolt, a szezonút és a szponzorok már működnek; ezekre épülhet rá a valódi bevétel.

## Ami már benne van

| Elem | Mire jó |
|---|---|
| Kredit (CR) | Futamokon keresed, a műhelyben és a boltban költöd. Ettől van értelme még egy kört menni. |
| Autófejlesztés | 8 alkatrész, egyenként 4 szint, minden autón külön. |
| Kinézeti bolt | Festésminták, fényezés, felni, aláfény, nitróláng. |
| Napi ajándék és napi feladatok | Ok arra, hogy a játékos holnap is visszajöjjön. |
| Szezonút | 20 ingyenes jutalom. Később mehet mellé egy fizetős sor. |
| Szponzorszerződések | Kitalált márkák. Később valódi hirdető is a helyükre kerülhet. |

## Lehetőségek, javasolt sorrendben

1. **Támogatói csomag** (egyszeri vásárlás): külön festés és névfelirat. A legegyszerűbb, és senkit nem hoz előnybe.
2. **Prémium szezonút** (szezononként egyszeri díj): második jutalomsor, csak kinézettel.
3. **Dupla jutalom videóért**: futam végén, csak ha a játékos kéri. Ehhez elég sok napi játékos kell, különben alig hoz valamit.
4. **Hirdetőtáblák a pályák mellett**: a kitalált márkák helyére valódi, fizető partner kerülhet. Előbb látogatottság kell hozzá.

Amit nem javaslok: erő vagy gyorsaság árulása valódi pénzért, és a véletlen tartalmú ládák.
Az első elriasztja a játékosokat, a másodikat több ország korlátozza.

## Mi akadályozza ma a fizetős változatot?

Ezeket meg kell oldani, **mielőtt** bármilyen valódi pénz bejön:

1. **Az autómodellek nagy része nem a miénk.** A Formula–1-es autók licence ismeretlen. Néhány GT3-as és más autó licence (CC BY-NC-SA) kifejezetten tiltja a pénzkeresést.
   Biztosan csak a három saját autónk használható: VELTRA R, ALPENRING GT, ROSSA GT.
2. **Valódi márkanevek.** Az autógyárak, a Formula–1 és a valódi versenypályák neve védjegy. Fizetős játékban engedély kell hozzájuk, vagy kitalált név.
3. **Zene és hangok.** A Suno-fiókod előfizetésétől függ, hogy üzleti célra is használhatók-e. Ezt a fiókban ellenőrizni kell.
4. **Számla, adó, elállás.** Eladóként cég vagy vállalkozás kell hozzá, felhasználási feltételekkel és adatkezelési tájékoztatóval. Ehhez könyvelő vagy jogász tanácsa kell.

A játékban erre már van egy kapcsoló (`UZLET.eles` a `lib/karrier.js` fájlban). Bekapcsolva a garázs listájában csak a saját autók látszanak.
A kapcsoló önmagában nem elég: az ellenfelek, a pályanevek és az adatok átnézése is kell az induláshoz.

## Ami technikailag még hiányzik

- Az alábbi első két pont alapja elkészült, kikapcsolva: `docs/FIOK_TOBBJATEKOS_FIZETES.md`.
- **Fizetési szolgáltató** (például Stripe vagy Paddle). A Paddle eladóként az áfát is intézi, ezért kis csapatnak kényelmesebb lehet.
- **Fiók és szerver.** A pénz és a fejlesztés most a játékos böngészőjében van elmentve. Ezt bárki átírhatja, és új gépen elölről indul.
  Valódi vásárláshoz bejelentkezés és szerveroldali ellenőrzés kell.
- **Mérés**: hányan játszanak naponta, és hányan jönnek vissza másnap. Enélkül csak találgatni lehet az árakat.

## Mit kell eldöntened?

1. Legyen-e fizetős változat, vagy maradjon ingyenes a játék?
2. Ha legyen: vállalod-e, hogy abban csak a saját autóink és kitalált pályanevek szerepeljenek?
3. Kinek a nevére szóljon a fizetési fiók?

Az első lépésnek a támogatói csomagot javaslom. A bejelentkezést is ezzel együtt érdemes megépíteni.
