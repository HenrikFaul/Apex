# Minden állítható – kódolás nélkül

> A tulaj követelménye (2026-12-23, kissé simítva): „Az egész koncepciót úgy kell megoldani, hogy ha bárminek a színén, bárhol, vagy bármilyen beállításon változtatni akarunk, ne kelljen mindent átkódolni, újraírni."
> Ez a fájl a `CLAUDE.md` 3. pontjának részletezése. Minden sprintre érvényes, az első naptól.

## 1. Az elv

**A kód azt tudja, hogyan működik valami. Azt, hogy milyen, az adat mondja meg.** Szín, méret, erősség, darabszám, felirat, kép, modell, hang és szabály soha nem állhat a kódban vagy az anyagban rögzítve.

Egy változtatás útja mindig ez: a tulaj átír egy értéket a hangolóablakban → a futó játékban azonnal látszik → mentés → újraindítás után is úgy marad. Fordítás, csomagolás és programozó nélkül.

## 2. Hol laknak az adatok

| Réteg | Mit tartalmaz | Forma |
|---|---|---|
| `Jatek\Adat\` | minden beállítás forrása: paletták, pályák, autók, napszakok, időjárás, kijelző, hang, szabályok, ellenfelek | JSON, témánként egy fájl, sémával ellenőrizve; szövegként összevethető és visszaállítható |
| Adat-asset a motorban | ugyanez a motor formájában, automatikusan előállítva a JSON-ból | `PrimaryDataAsset`, `DataTable`; kézzel nem szerkesztendő |
| Felülírások | a tulaj saját módosításai, külön fájlban | `Jatek\Adat\felulirasok\*.json`; a frissítés soha nem törli |

Minden érték egy **beállítási katalógusban** szerepel: azonosító, magyar név, leírás, típus, mértékegység, legkisebb és legnagyobb érték, alapérték, csoport, és hogy menet közben vagy újratöltéskor lép életbe. A hangolóablak ebből épül fel magától, ezért új beállításhoz nem kell új felületet írni.

## 3. Öröklődés: egy helyen átírni, mindenhol változik

Az érték a legközelebbi megadott szintről jön:

**játék → pálya → napszak és időjárás → tárgytípus → egyedi példány**

- Ha a tulaj a rázókövek pirosát a játék szintjén írja át, minden pályán változik, kivéve, ahol a pálya saját színt adott meg.
- Ha egyetlen lelátó székeit akarja kékre, csak azt a példányt írja felül.
- Minden felülírás mellett ott a „vissza az alapra” gomb, és látszik, honnan jön az érték.

## 4. Színek

- **Nevesített színek**, nem számok: `rabako.a`, `rabako.b`, `kifuto.1`, `fal.led`, `szek.1…4`, `lampa.meleg`, `kijelzo.kiemelo`, `auto.szin.1…3`, `csapat.<név>.*`. Anyag, fény, effekt és kijelző csak névre hivatkozhat.
- **Paletta** = nevesített színek készlete. Van közös paletta, pályánkénti paletta (kiindulás a `palyak\*.json` `szinek` mezője), autó- és csapatfestés, kijelző-téma. Palettát cserélni egy kattintás.
- Megvalósítás az anyagokban: közös értékhez anyagparaméter-gyűjtemény (Material Parameter Collection); típusonként anyagpéldány; példányonként egyedi szín külön anyag nélkül, példányadattal (Custom Primitive Data, illetve példányonkénti adat a sokszorosított hálókon). Tömeges változatossághoz (székek, nézők ruhái, konténerek) paletta-textúra indexszel.
- A tananyag megoldása (színenként kézzel lemásolt anyag és egy beégetett lista) **itt tilos**: egyetlen paraméteres anyag van, a szín adat.

## 5. Tárgyak és cserék

- A pálya nem modellre, hanem **készletelem-azonosítóra** hivatkozik (`keszlet.lampa.kikoto`, `keszlet.kerites.varosi`). Az azonosító mögötti modell, anyag, hang és ütköző egy adat-asset. Ha az egyiket jobbra cseréljük, minden pályán az új jelenik meg.
- A jelenet nagy részét **szabály helyezi el** a pályaadatból (kerítésoszlop, lámpa, tábla, fa, néző): sűrűség, távolság, szórás, magvérték mind adat. A kézzel mozgatott vagy törölt elem felülírásként él tovább az újraépítés után is.
- Reklámtábla, kivetítő, zászló, autómatrica: a kép és a szöveg fájlból jön. Két **márkacsomag** van: `sajat` (alap) és `licencelt`; a kiadott játékba csak engedélyezett csomag kerülhet.
- Felirat csak szövegtáblából jön (magyar, angol).

## 6. Amit legalább állítani kell tudni

| Terület | Beállítások |
|---|---|
| Kép | napszak percre, nap iránya, felhő, köd, eső, nedvesség, száradás üteme, lámpák színe és ereje, expozíció, színvilág, mozgáselmosás, mélységélesség |
| Pálya | útszélesség, felület, tapadás, rázókő színe és profilja, vonalak, gumicsík, tócsák, kifutó típusa és színe, falak, kerítés, táblák, lelátók, tömeg sűrűsége és öltözete, növényzet fajtája, sűrűsége, évszaka |
| Autó | festés, matrica, rajtszám, felni, gumi, tömeg, súlypont, motorgörbe, áttétel, fék, rugó, leszorítóerő, segédek, sérülékenység, kosz, lámpák, hang |
| Vezetés | billentyű-, kontroller- és kormányprofil minden görbéje |
| Kamera | távolság, magasság, látószög, rugózás, rázkódás, nézetenként és autónként |
| Verseny | körszám, mezőny, rajtsorrend, büntetések, box, ellenfelek tudása, hibázása, támadókedve |
| Kijelző | elemek helye, mérete, színe, betűje, láthatósága; magyar és angol szöveg |
| Hang | minden sáv és forrás hangereje, motorhang rétegei |
| Effektek | permet, füst, szikra, tűzijáték, lézer, szirom, hó: szín, mennyiség, időzítés |

## 7. A hangolóablak

- Fejlesztői és belső változatban `F10`-re nyílik, futás közben, szünetelt és mozgó játékban is.
- Kereshető; csoportosítva a 6. pont szerint; csúszka, színválasztó, lista. Kattintás egy tárgyra a képen: rögtön az ő beállításai jelennek meg.
- Visszavonás, A/B összevetés egy gombbal, mentés névvel ellátott készletbe („éjszakai, sötétebb”), készletek betöltése.
- A kiadott játékban ebből csak a játékosnak szánt beállítások maradnak.

## 8. Hogyan őrizzük meg

- **Géppel ellenőrzött szabály** (`Eszkozok\Allithatosag.ps1`, minden fordítás előtt): nincs színkód és magyarázat nélküli szám a játékkódban; nincs név nélküli szín- vagy szám-állandó az anyagokban; nincs közvetlen modellhivatkozás a pályákon; minden beállítás szerepel a katalógusban; minden JSON megfelel a sémájának. Hiba esetén a fordítás megáll.
- Az adatfájlok verziószámot viselnek; formátumváltáskor átalakító készül, a tulaj felülírásai megmaradnak.
- Rossz érték nem okozhat hibát: a tartományon kívüli szám a határra áll, a hiányzó kép helyett jól látható „hiányzik” kép jelenik meg, és mindkettő a naplóba kerül.

## 9. Próba: tizenöt változtatás, kód nélkül

Az U07 (hős-jelenet) csak akkor fogadható el, ha ezek mindegyike egy percen belül elvégezhető a futó játékban, azonnal látszik, és újraindítás után is megmarad:

1. rázókövek két színe egy pályán, majd minden pályán;
2. a saját autó alapszíne, csíkja és rajtszáma;
3. a kijelző kiemelőszíne;
4. lámpák színe melegről hidegre;
5. napszak éjszakáról naplementére;
6. eső erőssége és a tócsák mennyisége;
7. egy reklámtábla képe és felirata;
8. lelátó székszínei és a tömeg sűrűsége;
9. egy lámpatípus lecserélése másik modellre az egész pályán;
10. a fák fajtája és évszaka;
11. motorerő, tapadás, fékerő;
12. követő kamera távolsága és látószöge;
13. ellenfelek tudása és támadókedve;
14. a motorhang és a tömeg hangereje;
15. a tűzijáték színei és időzítése.
