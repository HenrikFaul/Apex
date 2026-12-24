# Kármentés 14 – részletes pilótafülke és mobilos változat

## Pilótafülke
- `lib/anyag.js`: karbon, bőr, velúr, szálcsiszolt fém és rács anyagok valós mintaméretben; a fülke fénye a pálya egéből és napjából jön. Zárt autóban a nap csak az üvegen át süt be, esőben vízcseppek ülnek a külső felületeken.
- `lib/kormany.js`: külön GT- és formulakormány, 3D nyomógombok, recés forgatók skálával, billenőkapcsolók, csavarok, varrás, váltófülek, élő kijelző (fokozat, sebesség, fordulat, helyezés, kör, köridő, gumi, fék, üzemanyag, nitró).
- `lib/kez.js`: kesztyűs kéz ujjakkal, varrással, csúszásgátló betéttel, mintás overallujj.
- `lib/cockpit.js`: zárt autó (műszerfal, szellőzők, hangszóró, bukócső párnával, motorháztető, tükrök) és formula (karbon halo, orr, tükrök, felfüggesztés, kaszni, a pilóta lábai).

## Mobil
- Telepíthető (`manifest.webmanifest`, `sw.js`): teljes képernyő, fekvő nézet. Androidon a játék saját gombja nyitja a telepítést, iPhone-on és iPaden rövid útmutató jelenik meg.
- `sw.js`: mindig a hálózat az első, így új kiadásnál az új játék indul. Net nélkül a legutóbb használt fájlok szolgálnak ki; a nagy fájlok tára legfeljebb kb. 90 MB.
- `lib/mobil.js`: kormányzás két gombbal, döntéssel vagy csúszkával. A menüben (Kormány-beállítás) és a szünet ablakban bármikor váltható, a készülék megjegyzi.
- Döntés: rajtkor és a KÖZÉP gombbal nulláz, állítható érzékenység, 1,2° holtsáv, simítás, mindkét fekvő helyzetben helyes irány. Érzékelő vagy engedély nélkül két gombra vált, és kiírja az okát.
- Telefonon nagyobb gombok, a kijelző elemei nem kerülnek a gombok alá; a bal szélen 24 képpont szabad a visszalépő mozdulatnak.

## Ellenőrzés
32 pálya hiba nélkül; két kör Melbourne, Monza, Szingapúr falnak ütközés nélkül; három verseny egymás után hiányzó kép nélkül; 844×390, 667×375 és 1180×820 kijelzőn átfedésvizsgálat; döntés, engedélykérés és elutasítás szimulált érzékelővel; telepíthetőség, frissülés, tárkorlát és net nélküli indulás helyi kiszolgálóval.
Valódi telefonon a folyamatosság, a döntés érzete és az iPhone-os engedélykérés nincs kipróbálva.
