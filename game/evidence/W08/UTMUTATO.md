# W08 kamera — tulaj kézi próba útmutató (T-W08-10)

A kamera bekötése után (koordinátor integrálja a játékba) ellenőrizendő:

1. **Fal-próba minden kameramódban:** vezesd az autót szándékosan falnak,
   sarokba, két fal közé, és pördítsd meg. A kép soha nem feketedhet el,
   a kamera nem kerülhet az autóba vagy a falba. Szűk helyen a kamera
   rövidül / megemelkedik / közeli horgonyra vált — jegyezd fel, ha a
   váltás zavaróan ugrál (hiszterézis hangolható: `fallbackHysteresisSec`).
2. **Követő érzet:** gyors kanyarokban „szorosan ül-e" a kamera az autón?
   Ha merevnek hat: `loose` profil (115 ms); ha lomhának: `tight` (85 ms).
   Mért alapértékek: lemaradás 0 cm, irány-időállandó 100 ms, túllövés 0%.
3. **Hátranézés:** íven fordul-e, nem a karosszérián át?
4. **Belső nézet:** a szélvédő-kúp szabad-e, a fejmozgás és kanyarba
   nézés nem zavaró-e? (Mintaautó; hős-autó a W14-ben.)
5. **Módváltás százszor:** nincs átmeneti fekete kép vagy karosszérián
   áthaladás; elhalványítás legfeljebb 120 ms.

Eredményt a jegyzőkönyvbe: dátum, profil, megjegyzések.
