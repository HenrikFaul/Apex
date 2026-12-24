# Kármentés 19 – gáz és kormány, sima futás, ideális ív, Garda-sziklák

## Vezetés
- **Gáz és kormány együtt.** A gáz elvesztésének több oka volt: a vezetéssegéd kanyarban visszavette, a telefonos gázgomb elengedettnek látszott, ha az ujj elcsúszott róla, a füves padka pedig túl erősen fékezett. Lenyomott gáznál most csak a gumi tapadása lassít.
- **Pattogás.** Az autó magassága és dőlése a legközelebbi pályapontból jött, ezért 5 méterenként lépett egyet. Most a pontok között folyamatosan számolódik; a legnagyobb egy képkocka alatti eltérés 3,4 cm a Gardán és 1,9 cm Spában.
- **Ideális ív (`lib/iv.js`).** A vonal a pálya pontjaiból számolódik (kint–bent–kint), a nyilak színe az autó sebességéből, tapadásából és fékjéből: zöld gáz, sárga tempó tartása, piros fék. Hajtűben és S-kanyarban ráhagyással jelez. A beállításokban kikapcsolható, vagy csak a kanyarokra szűkíthető.

## Garda
- **Sziklák (`lib/garda-szikla.js`, `scripts/props/sziklak.py`).** Hat Blenderben formált, sütött árnyékú mészkőtömb közeli és távoli változatban. Az út mellett sorban állnak, a magasabb hegyoldalakon nagyban, a lejtő dőléséhez igazítva.
- **Alagutak, falak, citromkert.** Egyenetlen, barlangszerű alagútszáj, falazott galériakapu, rakott terméskő támfal (`scripts/props/kofal.py`), kőoszlopos citromkert citromfákkal.
- **Házak.** `villa_f` (kő parasztház külső lépcsővel, lugassal) és `villa_g` (keskeny falusi ház faerkéllyel). Este a házak ablakaiban ég a villany.
- **Kilátás.** A terasznál és Vesiónál a hegyoldal megnyílik a tó felé; pára és aranyló fény a tó fölött, a túlparti hegylánc vége természetesen lefut.

## Eső és szikrák
- **`lib/eso.js`:** két henger a kamera körül finom csíkokkal; a tengelyük a cseppek autóhoz képesti útjára áll. Alagútban és galériában nem esik. A felvert cseppek elnyúlt csíkok, a gyűrűk az úton fekszenek.
- A Garda hegyei esőben ugyanabba az égképbe olvadnak, ami mögöttük látszik.
- **`lib/szikra.js`:** hosszú, pattogó szikrák a saját autó és az ellenfelek alól.

## Ellenőrzés
- 34 pálya hiba nélkül elindul. A nyilakat követő robotvezető 17 pályán mind végigért, összesen három falérintéssel (Spa, COTA, Montreal). Mindkét Garda-változaton a teljes mezőny körbeért.
- Gáz és kormány együtt billentyűvel és érintőgombbal; pattogásmérés; újraindítás és kilépés visszaszámlálás közben; éjszaka, eső, internet nélküli indulás, telefonos elrendezés.
- Nincs kipróbálva: valódi telefon és folyamatosság valódi videokártyán.
