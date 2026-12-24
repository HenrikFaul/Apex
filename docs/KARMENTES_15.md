# Kármentés 15 – Circuito del Garda, szellemautók vége, márkajelek nélkül

## Circuito del Garda – Gran Premio della Forra
- 19,5 km, óramutató járásával, 68 és 423 m között. Szektorok: Rajt & Citrompart, Gardesana Galériák, Strada della Forra, Terrazza del Brivido, Ciprus-lejtő & Vízparti Befutó. Szektorhatáron felirat jelenik meg.
- `lib/garda-palya.js` nyomvonal, `lib/garda.js` terep, tó, vízesések, `lib/garda-galeria.js` sziklagalériák, `lib/garda-kozos.js` közös anyagok, `lib/garda-disz.js` épületek, kikötő, növényzet, út menti elemek.
- Modellek: `scripts/props/garda_modellek.py` (Blender, `bpy`) → `assets/props/uj/g_*.glb`: villák, templom, vár, citromház, motorcsónak, jacht, kilátóterasz, móló, márványkapu, olajfa, citromfa. Hiányzó modell nem állítja meg a pályaépítést, csak kimarad.
- A szurdokban hűvösebb a gumi és foltokban csúszik az út, a gépi ellenfeleknek is. Alapbeállítás: egy kör (minden pályán választható egy kör is).

## Javítások
- Távoli ellenfelek telefonon: `lib/tavoliauto.js` színes, saját formájú távoli autót ad a fehér doboz helyett.
- Zárt autók: `lib/zart.js` eltünteti a matricákat, emblémákat, gumifeliratokat; négy modellen rendes üveg került a fehér lapok helyére; a sok feliratos stock car kikerült a választékból.
- Formaautók: két modell szárnyairól eltűnt a régi feliratok halvány nyoma (`lib/livery.js`).
- Alpenring: a völgyi hófoltok eltűntek, a hóhatár feljebb került. A lelátók hátfala burkolatot és feliratot kapott.

## Ellenőrzés
33 pálya betöltése hiba nélkül; két kör Melbourne, Monza, Szingapúr falnak ütközés nélkül; a Gardán 11 gépi autó végigmegy a teljes körön (412–420 mp GT-autókkal); három–négy verseny egymás után hiányzó kép és memórianövekedés nélkül; telefonnézet átfedésvizsgálata, telepíthetőség és net nélküli indulás.
Nincs kipróbálva: valódi telefon, folyamatosság valódi videokártyán, a Garda-kör ideje hypercarral és formaautóval. Az autók választómenüjében a nevek változatlanok. A 9,8 km-es rövid változat nem készült el.
