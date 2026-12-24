# Kármentés 20 – új kezelőfelület, műhely, autófejlesztés, bevételi lehetőségek

## Kezelőfelület
- **Új menü (`lib/felulet.js`, `lib/studio.js`).** A háttér egy Blenderben épített műhely, benne a játékos saját, forgatható autója. Fent öt menüpont: Verseny, Garázs, Műhely, Bolt, Pilóta, mellettük a szint és a kredit.
- Telefonon fekvő és álló nézetben is elfér minden. A „Körbenézek” előbb felépíti a pályát, így mindig a valódi tájat mutatja.
- A futam végén tételesen látszik a kereset, és egy gomb egyenesen a műhelybe visz.

## Műhely és garázs
- **Nyolc fejleszthető rész** (motor, turbó, váltó, fék, gumi, futómű, szárny, súly), részenként négy szinttel. A hatás a vezetésben is érződik: Monzán a robotvezető 73,8 mp helyett 67,7 mp-es kört ment a teljesen kiépített autóval.
- **Beállítás** ingyen: a hangolás csúszkái a menetet változtatják, erőt nem adnak.
- **Festés, fényezés, felni, aláfény, nitróláng, rajtszám** (`lib/festek.js`). A választott színek a versenyen és a pilótafülkéből is látszanak.
- Amelyik autó felnije nem különíthető el, ott a felület kiírja, hogy a felni nem színezhető.

## Pénz, szintek, feladatok (`lib/karrier.js`)
- Kredit jár helyezésért, tiszta futamért, új pályáért és szponzori szerződésért; napi feladatok, napi ajándék, pilótaszintek, 20 lépcsős ingyenes szezonút.
- Minden a játékos készülékén tárolódik. **Valódi pénzt a játék sehol nem kér.**

## Bevételi lehetőségek
- A terv: `docs/BEVETEL.md`. A boltban a „Támogatás” lap mutatja a három tervezett lehetőséget, „hamarosan” jelzéssel. Bekapcsolásukhoz tulajdonosi döntés és fizetési szolgáltató kell.

## HENRISLABS és a kos
- A név mindenhol egybeírva, `#FF0000` színnel: műhely, autó, rajttáblák, neonok, palánkok, szerelők, kesztyű, kormány, pilótafülke, a torony betűi.
- A kos mögött nincs háttér: műhelyfal, menü, rajttáblák, neonok, ikonok. A telefonok kezdőképernyőjére készülő `ikon-maszk.png` alapja sötét maradt, mert azt a telefon mindig kitölti.
- Eszközök: `scripts/props/muhely.py`, `livery.py`, `neon.py`, `rajttabla.py`, `emblema_nev.mjs`, `garda_emberek.py`.

## Ellenőrzés
- Teljes menet valódi kattintásokkal Monzán, Spában és a Garda sprinten (telefonméretben): fejlesztés, újratöltés, pályaválasztás, futam, kifizetés, menü, második futam. Hiba nélkül.
- Minden gomb megnyomva a hat képernyőn, asztali és telefonméretben: vásárlás, felszerelés, szezonút, szponzor. Az egyetlen hibajelzés a külső címről töltött „Tesztautó” gombé, mert az a cím innen nem érhető el.
- Saját festés 23 autón képen ellenőrizve.
- Nincs kipróbálva: valódi telefon és folyamatosság valódi videokártyán.
