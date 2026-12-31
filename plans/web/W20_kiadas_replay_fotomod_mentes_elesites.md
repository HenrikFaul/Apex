# W20 — Kiadás: visszajátszás, fotómód, mentés, offline működés, élesítés és a legacy lecserélése

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | Web |
| Előfeltétel | W01–W19 kilépési kapui |
| Érintett könyvtárak | `game/src/sim/replay/**`, `game/src/game/replay/**`, `game/src/game/photo/**`, `game/src/game/save/**`, `game/src/sw/**`, `game/data/ids/**`, `game/tools/release/**`, `game/docs/release/**`, `game/tests/**`; a kiadás PR-jában — és csak ott, tulajdonosi jóváhagyással — a gyökér `vercel.json` és (B változat esetén) a legacy fájlok helye |
| Tiltott területek | a legacy fájlok **tartalma** (helyük is csak a 4.12 szerint változhat); élesítés a kapumátrix bizonyítékai nélkül; újraépítés az elfogadott build helyett |
| Kapcsolódó hibák | DEF-036 (nem reprodukálható build, kapu nélküli élesítés), DEF-043 (párhuzamos replay-megoldások), DEF-039 (jogi kockázat — végső ellenőrzés) |
| Kapcsolódó kapuk | **az összes globális kapu**, QG-REG-01; sprintkapuk: W20-G1…G9 |
| Átvett elemek | a legacy visszajátszás-rendező beállítás-típusai (ötletként); a magyar kiadási szövegek |
| Közös szabályok | `plans/KOZOS_ALAP.md`, `plans/SPRINT_TERKEP.md` W20 szakasza, `plans/02_NULLA_REGRESSZIO_ES_QA_KAPUK.md` |

## 1. Cél és eredmény

**Cél:** az új játék **bizonyítottan jobb a réginél**, és **visszaállítható módon** kerül élesbe. A kiadás nem esemény, hanem ellenőrzött folyamat: ugyanaz a build megy élesbe, amelyik a kapukat teljesítette, és bármikor egy lépésben visszavonható.

**Mérhető eredmények:**

1. Egy 20 autós, ötkörös futam visszajátszása minden ellenőrzőponton bitre azonos állapot-hash-t ad; a keresés bármely pontra helyes (W20-G1).
2. Az eltérést, a verzió-ütközést és a sérült fájlt a rendszer felismeri és megnevezi — néma hibás lejátszás nincs (W20-G2).
3. A fotómód a futó buildből készít legfeljebb 3840×2160-as képet metaadattal; a kamera-invariáns ott is érvényes (W20-G4).
4. A mentés verziózott, atomi, migrálható; a tartalom-azonosítók kiadások között stabilak (W20-G5).
5. A játék az első betöltés után hálózat nélkül is elindul; a frissítés soha nem szakít meg futamot (W20-G6).
6. Az élesített build azonosítója megegyezik a kapukat teljesítő jelöltével; a visszaállás próbával igazoltan ≤ 5 perc (W20-G7).
7. A „jobb a réginél" tábla minden sora „jobb" vagy „azonos" (W20-G8).
8. A régi játék a `/legacy/` útvonalon változatlan tartalommal elérhető (W20-G9).

**Nem cél:** többjátékos mód; felhőmentés; visszajátszások megosztása eszközök és böngészők között (ADR-014 rögzíti a hatályt); új tartalom.

## 2. Kiinduló állapot

- **Kapu nélküli, kézi élesítés.** A git-alapú telepítés ki van kapcsolva ([vercel.json:4] `"git": { "deploymentEnabled": false }`), a modellek nincsenek a repóban ([.gitignore:3] `assets/models/vehicles/*.glb`), így az éles állapot a repóból nem állítható elő; az audit szerint a legutóbbi hat éles telepítés 7,4 óra alatt, kézzel ment ki (DEF-036).
- **Nem azonosítható build:** a játékban nincs build-azonosító; verziójelölés csak modulonként, kézzel karbantartva létezik ([index.html:4521] `version: "polished60-15",`).
- **Visszajátszás pózfelvételből, korlátokkal:** 20 Hz-es, 120 másodperces gyűrűpuffer 12 autóra ([index.html:40907] `const _cam16Replay = CAM16.createReplay({ hz: 20, seconds: 120, cars: 12 });`) — a 20 autós mezőny nem fér bele, a kerekek, a hang és a részecskék nem állíthatók elő belőle. Erre egy második rendező-réteg került ([index.html:41004] `/* APEX-REF11-VISTACAM — vista-kamera (V), javitott replay-rendezo,`), miután kiderült, hogy a funkciónak nem volt felülete ([index.html:41183] `// (csak __apexCam16.replay.start konzol-API).`) (DEF-043).
- **Fotómód a kameraágba ékelve** ([index.html:40927] `if (_cam16PhotoOn) {`), nagy felbontású mentés és metaadat nélkül.
- **Verziózatlan mentés kitalált kezdőértékkel:** a pályafutás-adat alapértelmezése egy új játékosnál is 128 futam és 36 győzelem ([index.html:42977] `'{"races":128,"wins":36,"podiums":74}'`).
- **A csapat saját mércéje szerint sem kész:** [CHANGELOG.md:9] `~20-27/60, kapu 42 — nem cinematic kész.` — mégis éles.

**Tanulság:** ami nem azonosítható, nem reprodukálható és nem vonható vissza, az nem kiadás. A visszajátszás a determinisztikus szimuláció (W02) természetes terméke — nem külön felvevő rendszer.

## 3. Hatókör

**Benne van:** visszajátszás (bemeneti napló, kulcs-pillanatképek, ellenőrzőpontok, keresés, rendező, azonnali visszajátszás); teljes állapot-sorosítás; fotómód; mentés-rendszer migrációval; stabil azonosítók; szolgáltatásmunkás és frissítési folyamat; kiadási folyamat és jegyzőkönyv; visszaállási terv és próba; „jobb a réginél" összevetés; a legacy elérhetősége `/legacy/` alatt; ismert hibák listája; a teljes regressziós csomag.

**Nincs benne:** visszajátszás-megosztás; szellemautó (a körrekord a visszajátszásra hivatkozhat, a szellem későbbi funkció); iOS; áruházi megjelenés ügyintézése.

## 4. Műszaki specifikáció

### 4.1. Visszajátszás: elv és adatmodell

A visszajátszás **újraszimulálás**: ugyanaz a szimuláció fut le újra ugyanazzal a kezdőállapottal és ugyanazokkal a külső bemenetekkel. Az AI bemenete nem kerül felvételre — a seedből determinisztikusan adódik (W09).

| Rész | Tartalom | Méret (20 perc, 20 autó) |
|---|---|---|
| Fejléc | formátum-verzió; build-azonosító; `simVersion` (a szimulációs kód és az adatsémák hash-e); pálya-, autó-, gumi-adatok hash-e; időjárás-forgatókönyv; seed; szabálycsomag; mezőny és rajtrács; numerikus ujjlenyomat (4.3) | < 4 KB |
| Bemeneti napló | tickenként a játékos vezérlő-képkockája (kormány, gáz, fék, váltás, gombok — W07) + a parancssor bejegyzései tickkel (pl. boxstratégia — W10) | nyersen 6 bájt × 120 Hz = 720 B/s → 864 KB |
| Ellenőrzőpontok | másodpercenként (120 tick) a teljes állapot-hash és alrendszerenkénti rész-hash-ek (jármű, gumi, AI, verseny, időjárás) | < 100 KB |
| Kulcs-pillanatképek | 5 másodpercenként (600 tick) a **teljes** szimulációs állapot | kb. 240 × 40 KB, tömörítve ≤ 4 MB |
| Eseménymutató | a versenybíró eseményei (előzés, incidens, boxkiállás, leggyorsabb kör) tickkel — az idővonalhoz | < 50 KB |

- **Felvétel:** a bemeneti napló előre lefoglalt tömbökbe íródik (allokáció nélkül); a kulcs-pillanatkép sorosítása 5 másodpercenként egyszer fut, a tömörítés munkásban.
- **Fájl:** egyetlen bináris állomány ellenőrző összeggel; tárolás a böngésző adatbázisában vagy a privát fájlrendszerében, a mentés-rendszer (4.6) indexével.
- **Memóriakeret futam közben:** ≤ 16 MB; ennél hosszabb futamnál a régebbi kulcs-pillanatképek ritkulnak (10, majd 20 másodperces közre) — a keresés ott lassabb, de helyes marad.

### 4.2. Teljes állapot-sorosítás és keresés

- Minden szimulációs modul megvalósítja az állapota írását és olvasását. A sorosító és az állapot-hash (W02 4.8) **ugyanabból a mező-nyilvántartásból** készül: ami a hash-ben benne van, az sorosítva is van, és fordítva.
- **Folytathatósági teszt:** futás `T` tickig → sorosítás → visszatöltés új példányba → futás `2T`-ig; a hash minden ellenőrzőponton megegyezik a megszakítás nélküli futáséval. Ez a teszt minden modulra és a teljes világra kötelező.
- **Keresés:** a célidő előtti legközelebbi kulcs-pillanatkép betöltése, majd újraszimulálás a célig megjelenítés nélkül. Keret: ≤ 1,0 s (D-REF), ≤ 2,0 s (M-REF).
- **Külön példány:** a lejátszás saját szimulációs világot használ. Az **azonnali visszajátszás** (szünetből, az utolsó 30 másodperc) alatt az élő futam világa érintetlen; kilépéskor az élő világ hash-e változatlan.

### 4.3. Eltérés-ellenőrzés és érvényesség (ADR-014)

- **Lejátszás közben** minden ellenőrzőponton összevetés a felvett hash-sel. Eltérésnél a lejátszás megáll, a felület megnevezi a tickét és az első eltérő alrendszert, és hibajelentés-csomag menthető. Néma, hibás lejátszás nincs.
- **Verzió:** más `simVersion` vagy adat-hash esetén a visszajátszás **nem indul el**; a lista jelzi az érvényességet („ebben a verzióban nem játszható le").
- **Numerikus ujjlenyomat:** a szimuláció által használt matematikai függvények rögzített tesztvektoron számolt hash-e. Ha a lejátszó motor ujjlenyomata eltér a felvevőétől, a felület figyelmeztet, és az ellenőrzőpontok döntenek.
- **ADR-014 — a visszajátszás hatálya:** a felvétel azon az eszközön és böngészőmotoron érvényes, amelyen készült, a felvevő buildben. Eszközök közötti megosztás nem cél (W02 4.8); ha az lesz, az a matematikai függvények saját megvalósítását igényli — külön döntés.
- **Sérült fájl:** ellenőrző összeg; hiba esetén a fájl nem töltődik be, a lista megjelöli.

### 4.4. Lejátszás: vezérlés, kamerák, rendező

- **Vezérlés:** lejátszás, szünet, sebesség 0,25×–4×, képkockánkénti léptetés, idővonal eseményjelölőkkel, autóválasztás.
- **Kamerák:** a W08 összes módja; a pálya adataiban rögzített közvetítő-kameraállások; szabad kamera (a fotómód kamerája).
- **Rendező:** automatikus vágás a fókuszált autóra: a rálátással rendelkező legközelebbi közvetítő-kamera; legrövidebb beállítás 3 másodperc; a vágási döntés a lejátszási idő tiszta függvénye (ugyanaz a visszajátszás mindig ugyanúgy néz ki; véletlen nincs).
- **Invariánsok:** a QG-STAB-03 (kamera ≥ 0,30 m minden átlátszatlan ütközőtől) és a fekete-kép detektor (QG-STAB-02) a visszajátszás kameráira is érvényes; a rendező bejárása része a kapuk mérésének.
- **Hang és felület:** a hang a lejátszási sebességgel skálázódik (W18 4.9); a HUD *tiszta* sűrűségben, visszajátszás-vezérlőkkel (W17).

### 4.5. Fotómód

- **Belépés:** szünetből (az élő futam megáll) vagy visszajátszásból (az aktuális képkockán).
- **Kamera:** szabad mozgás és körbejárás a fókuszált autó körül, legfeljebb 150 m-re; ütközik a világgal (a kamera-invariáns érvényes); legkisebb magasság a felszín fölött 0,2 m.
- **Beállítások:** látószög 15–100°; dőlés ±45°; mélységélesség (fókusztávolság kattintással, rekesz); expozíció-korrekció ±2 fényérték; mozgáselmosás erőssége; peremsötétítés; a mezőny, a pilóta és a pályabírók elrejtése.
- **Mérőkamerák:** a pályakártyák MK-1…MK-6 állásai (W15) egy lépésben előhívhatók — a pontozólap képei így mindig azonos helyről készülnek.
- **Nagy felbontású mentés:** legfeljebb 3840×2160, halmozott mintavételezéssel (16–64 eltolt minta) a tiszta élekért; a célpuffer mérete a memória-keretből ellenőrzött; kimenet veszteségmentes képfájl.
- **Metaadat:** build-azonosító, pálya, autó, időjárás, kameraparaméterek, profil — a képfájlba ágyazva. A fotómód képe **a futó build terméke**, külső utómunka nélkül: így érvényes bizonyíték a pontozólaphoz.
- **Kilépés:** minden megjelenítési beállítás visszaáll; az élő világ hash-e változatlan.

### 4.6. Mentés: adatmodell, verziózás, migráció

| Adat | Tartalom |
|---|---|
| Beállítások | grafika, irányítás-kiosztás, hang, akadálymentesség, nyelv (W17 tárolójának megvalósítása) |
| Profil | legjobb körök pálya × autó × körülmény-osztály szerint; az utolsó 50 futam eredménye; statisztika — **valós nulláról indul** |
| Garázs | választott autó és fényezés |
| Visszajátszás-index | metaadatok; az állományok külön tárolva |
| Offline készletek | a letöltött kötegek listája (W19 4.13) |

- **Tárolás:** a böngésző adatbázisa; a rendszerindításhoz szükséges két érték (nyelv, grafikai profil) tükrözve egy kis kulcsban a villanásmentes induláshoz — az adatbázis a mérvadó.
- **Verzió:** `saveVersion` egész szám. A migrációk tiszta függvények láncban (`vN → vN+1`), mindegyikhez rögzített bemenet–kimenet tesztpár tartozik.
- **Soha nem romboló:** migráció előtt a régi állapot biztonsági másolatba kerül (az utolsó kettő megmarad); sikertelen migrációnál visszaállás és a „sérült mentés" képernyő (W17 4.8).
- **Atomi írás:** tranzakcióban, ellenőrző összeggel; félbeszakadt írás után az előző állapot él.
- **Írási rend:** beállításoknál késleltetve (legfeljebb 2 másodpercenként egy írás); kiürítés a lap elrejtésekor; verseny közben a forró úton nincs írás.
- **Körrekord:** csak a versenybíró által érvényesnek jelölt kör (W09), a segédek és körülmények metaadatával és a `simVersion`-nel.
- **Kivitel és behozatal:** a mentés fájlba menthető és visszatölthető, séma- és összeg-ellenőrzéssel (biztonsági másolat; eredetváltás áthidalása).
- **A legacy mentése nem kerül át:** a régi kulcsok érintetlenek maradnak (a `/legacy/` tovább használja őket); a régi pályafutás-adat kitalált kezdőértékei miatt az új profil nulláról indul.
- **Adatvédelem:** személyes adat nincs; hálózati szinkron és adatküldés nincs.

### 4.7. Stabil azonosítók

- Pálya, autó, fényezés, keverék, szabálycsomag, bemeneti művelet azonosítója **stabil karakterlánc** — soha nem tömbindex vagy megjelenített név.
- `data/ids/ids.lock.json` rögzíti a kiadott azonosítókat. A CI elbukik, ha egy kiadott azonosító eltűnik álnév nélkül.
- Átnevezés csak álnév-táblával (`data/ids/aliases.json`: régi → új); a betöltő az álnevet feloldja, a mentést a következő íráskor frissíti.
- Megszűnt tartalomra mutató hivatkozás: alapértékre esik vissza **látható** értesítéssel; összeomlás vagy néma csere nincs.

### 4.8. Offline működés és frissítés

- **Szolgáltatásmunkás** a build-jegyzékből generálva: az alkalmazás-váz (hash-elt fájlok) előgyorsítótárazása; a hash-elt assetek gyorsítótár-elsőbbséggel (változhatatlanok); az oldal-navigáció hálózat-elsőbbséggel, gyorsítótár-tartalékkal. A W19 minimális változatát (ha készült) ez váltja.
- **Összetartozó pár:** az alkalmazás-váz és az asset-manifest mindig ugyanabból a buildből szolgálódik ki; régi váz új manifesttel (vagy fordítva) nem keveredhet.
- **Frissítés:** az új verzió a háttérben települ és vár; a játék **csak a menüben** kínálja fel („Új verzió érhető el"); elfogadáskor vált és újratölt. Futam közben nincs váltás és nincs újratöltés.
- **Takarítás:** aktiváláskor a régi buildek gyorsítótárai törlődnek, kivéve a jelenlegi manifest által hivatkozott (tartalom-címzett) asseteket.
- **Hatókör:** a `/legacy/` alatti kéréseket a munkás **nem** szolgálja ki és nem gyorsítótárazza — a régi játék viselkedése változatlan.
- **Vészfék:** a kiszolgálón lévő, gyorsítótár nélkül kért `release.json` megadja a visszavont build-azonosítókat; visszavont build a következő menübe lépéskor kötelezően frissít. Végső eszköz egy önmagát leiratkoztató, gyorsítótár-ürítő munkás kiadása (a visszaállási terv része).

### 4.9. Kiadási folyamat

| Lépés | Mi történik | Ki |
|---|---|---|
| 1. Jelölt | címke `v1.0.0-rc.N` a fő ág egy commitján; a build-azonosító ebből adódik | fejlesztő |
| 2. Automata kapuk | kód-, build-, szimulációs, füst-, licenc-kapuk és a kapuk önpróbája a CI-ben | automata |
| 3. Előnézet | pontosan ez a build változhatatlan előnézeti címre kerül | automata |
| 4. Hardveres kapuk | teljes kapumátrix (W19), látvány (pályakártyák), hang (hallgatási lista), HUD, hő-próba az előnézeten | tulaj |
| 5. Regressziós csomag | minden korábban PASS kapu újrafuttatva (QG-REG-01) | automata + tulaj |
| 6. Összevetés | „jobb a réginél" tábla (4.11) | tulaj |
| 7. Jegyzőkönyv | kapunkénti státusz, bizonyíték-útvonal, ismert hibák, döntés: mehet / nem mehet | tulaj írja alá |
| 8. Előléptetés | **ugyanaz a build-termék** kerül élesbe a tárhely előléptető műveletével — újraépítés nincs | tulaj |
| 9. Éles füstpróba | indulás, menü, futam a kontrollpályán; a kijelzett build-azonosító egyezik; `/legacy/` betölt; tíz perc konzolhiba nélkül | automata + tulaj |
| 10. Lezárás | címke `v1.0.0`; kiadási jegyzet; ismert hibák listája | fejlesztő |

- A jelölt bármely kapu bukásakor elvetendő; javítás után **új** jelölt készül (`rc.N+1`), és az érintett kapuk újrafutnak — a `02_…` dokumentum regressziós protokollja szerint.
- Az előléptetés és a visszaállítás pontos parancsát a rögzített eszközverzió dokumentációjából kell venni; a `tools/release/` szkriptjei ezeket csomagolják, és minden lépést naplóznak a jegyzőkönyvbe.
- Titok (telepítési jogkivonat, aláírókulcs) a repóban nem lehet.

### 4.10. Visszaállási terv

- **Kiváltó ok:** bármely P0 élesben (fekete kép, indulási hiba, adatvesztés, összeomlási hurok), vagy az éles füstpróba bukása.
- **Az első kiadásnál a visszaállás célja a régi játék:** a gyökér visszakapcsol a legacy-re (amely külön mentéskulcsokat használ, így az adatok nem ütköznek).
- **Későbbi kiadásoknál:** a tárhely előző éles telepítése. Szabály: a kiadást követő 14 napban a mentés-séma nem emelhető — így a visszaállt, régebbi build olvasni tudja a mentést. Ha mégis újabb sémájú mentéssel találkozik: nem írja felül, biztonsági másolatot készít, és érthető üzenetet ad.
- **Ügyféloldali rész:** a `release.json` visszavonja a hibás buildet; a már települt szolgáltatásmunkás a következő menübe lépéskor frissít.
- **Visszaállási próba (kötelező a kiadás előtt, előnézeti környezetben):** új verzió telepítése → munkás települ → visszaállítás → a kliens egy újratöltésen belül a régi verziót futtatja, a mentés ép. Mért idő a döntéstől a helyreállt szolgáltatásig: ≤ 5 perc.
- A terv lépésről lépésre le van írva (`docs/release/ROLLBACK.md`), a tulaj egyedül is végre tudja hajtani.

### 4.11. „Jobb a réginél" összevetés

Az alap a W01 4.13 szerint a tulaj D-REF gépén mért `legacy-baseline-901104b`. A régi és az új pályák **nem azonosak** (a valódi nevű pályák jogi okból kivezetve — W16 4.10), ezért az összevetés **típus-párosított**: `neon-city` ↔ `harbor-night`, `desert-highway` ↔ `desert-night`; azonos mezőny, kamera, felbontás, gép. Ezt a korlátot a jegyzőkönyv kimondja; az elsődleges mérce minden sorban az abszolút kapu.

| Panasz / mérőszám | Régi (alapvonal) | Új (kapu) | Ítélet feltétele |
|---|---|---|---|
| Fekete terület a kép közepén | a detektor körbejárásán mért arány | QG-STAB-02, QG-STAB-03 | PASS, és kisebb a mért arány |
| „Verseny" → rajtrács | mért idő (panasz: akár egy perc) | QG-LOAD-02: hideg ≤ 6,0 s | PASS, és rövidebb |
| Visszaszámlálás | mért hossz és szórás | QG-LOAD-03: ± 50 ms | PASS |
| Vezethetőség | nem mérhető a manőver-próbákkal (kinematikus modell) | QG-HAND-01…04 | PASS + a tulaj vakpróbája: az újat választja |
| Látvány | saját pontszám 20–27/60 | QG-VIS-01: mind a hat tengely ≥ 2, kizáró ok nélkül | PASS minden pályán |
| Képkockaidő | mért p50/p95/p99 | QG-PERF-01 | PASS, és nem rosszabb a p95 |
| Memória | heap a kör végén és öt újraindítás után | QG-MEM-01, QG-MEM-02 | PASS, és kisebb a növekmény |
| Stabilitás | konzolhibák száma | QG-STAB-01: 0 | PASS |

Bármely „rosszabb" sor kiadási akadály, kivéve ha a tulaj írásban, indoklással elfogadja (a jegyzőkönyvben rögzítve). Az öt eredeti panasz sorai nem fogadhatók el „rosszabb" ítélettel.

### 4.12. A legacy elérhetősége és áthelyezése

- A régi játék a `/legacy/` útvonalon elérhető marad, amíg a tulaj másként nem dönt. A legacy `index.html` relatív útvonalakat használ, így alkönyvtárból módosítás nélkül kiszolgálható — ezt füstpróba igazolja.
- **A változat (alapértelmezés, a repó érintése nélkül):** a kiadási build a legacy fájlokat a kimenet `legacy/` könyvtárába **másolja**; a repóban minden a helyén marad.
- **B változat (csak kifejezett tulajdonosi jóváhagyással):** a legacy fájlok a repóban is `legacy/` alá kerülnek. Ugyanebben a PR-ban a W01 4.11 őre az új helyet védi, és **fájlonkénti sha256-egyezéssel** bizonyítja, hogy áthelyezés történt, nem módosítás.
- **A bináris assetek:** a legacy modelljei nincsenek a repóban; a `/legacy/` csak akkor teljes értékű, ha a tulaj gépén lévő készlet az ADR-004 szerinti objektumtárba kerül `legacy-assets` címkével és hash-listával. Enélkül a W20-G9 **NOT RUN**.
- A gyökér `vercel.json` módosítása a kiadás PR-jának része; a változást a jegyzőkönyv tételesen rögzíti.

### 4.13. Ismert hibák és kiadási dokumentumok

- `KNOWN_ISSUES.md`: minden nyitott hiba súllyal, érintett profillal, megkerüléssel, tervezett javítással. Kiadáskor nyitott P0 és P1 nem lehet; P2 a tulaj jóváhagyásával.
- Kiadási jegyzet a sprintek bizonyítékaiból; stáblista és licencek a nyilvántartásból (QG-LEGAL-01 végső futása: valódi márka-, pálya- vagy helynév nincs a kiadott tartalomban — tiltott-szó ellenőrzéssel).
- A `plans/README.md` állapottáblája a kiadás napjára minden sprintre végleges státuszt mutat.

### 4.14. Költségvetés

| Elem | D-REF | M-REF |
|---|---|---|
| Felvétel többletköltsége képkockánként (átlag) | ≤ 0,1 ms | ≤ 0,2 ms |
| Kulcs-pillanatkép sorosítása (5 másodpercenként egyszer) | ≤ 0,5 ms | ≤ 1,5 ms |
| Felvétel memóriája futam közben | ≤ 16 MB | ≤ 16 MB |
| Tárolt visszajátszás (20 perc, 20 autó) | ≤ 6 MB | ≤ 6 MB |
| Keresés | ≤ 1,0 s | ≤ 2,0 s |
| Lejátszás | a QG-PERF-01 szerint | a QG-PERF-01 szerint |
| Mentés írása a forró úton | 0 | 0 |

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. A visszajátszás újraszimulálás — külön póz-felvevő nem építhető. A mentés soha nem romboló. Élesbe csak az a build mehet, amelyik a kapukat teljesítette; újraépítés tilos. A legacy tartalma nem változhat.

**T-W20-01 — Állapot-sorosítás**
Cél: 4.2. Lépések: mező-nyilvántartás; modulonkénti írás és olvasás; a hash és a sorosító közös forrása; folytathatósági teszt minden modulra. Elfogadás: a folytathatósági teszt a teljes világra három seeddel zöld.

**T-W20-02 — Felvétel**
Cél: 4.1. Lépések: fejléc; bemeneti napló előre lefoglalt tömbökben; ellenőrzőpontok rész-hash-ekkel; kulcs-pillanatképek; tömörítés munkásban; fájlformátum ellenőrző összeggel; ritkítás a memóriakeretnél. Elfogadás: W20-G3.

**T-W20-03 — Lejátszás és keresés**
Cél: 4.2, 4.3. Lépések: külön világpéldány; ellenőrzőpont-összevetés; verzió- és ujjlenyomat-ellenőrzés; keresés; azonnali visszajátszás; eltérés-diagnosztika; ADR-014. Elfogadás: W20-G1, W20-G2.

**T-W20-04 — Rendező és visszajátszás-felület**
Cél: 4.4. Lépések: vezérlők és idővonal; közvetítő-kamerák; determinisztikus vágás; invariánsok a visszajátszás-kamerákra; hang-kampók bekötése. Elfogadás: a rendező bejárásán QG-STAB-02 és QG-STAB-03 PASS mind az öt pályán.

**T-W20-05 — Fotómód**
Cél: 4.5. Lépések: szabad kamera ütközéssel; beállítások; mérőkamerák előhívása; halmozott, nagy felbontású mentés; metaadat; állapot-visszaállítás. Elfogadás: W20-G4.

**T-W20-06 — Mentés-rendszer**
Cél: 4.6. Lépések: adatmodell sémával; atomi írás; biztonsági másolat; migrációs lánc tesztpárokkal; kivitel és behozatal; a W17 beállítás-tárolójának bekötése. Elfogadás: W20-G5.

**T-W20-07 — Stabil azonosítók**
Cél: 4.7. Lépések: `ids.lock.json`; álnév-tábla; CI-ellenőrzés; árva hivatkozás kezelése értesítéssel. Elfogadás: az azonosító-ellenőrzés hibás mintán elbukik, helyesen zöld.

**T-W20-08 — Szolgáltatásmunkás és frissítés**
Cél: 4.8. Lépések: generálás a build-jegyzékből; összetartozó pár; frissítési felület a menüben; takarítás; `/legacy/` kizárása; `release.json` és vészfék. Elfogadás: W20-G6.

**T-W20-09 — Kiadási eszközök és jegyzőkönyv**
Cél: 4.9. Lépések: `tools/release/` (jelölt-címke, előnézet, előléptetés, éles füstpróba, naplózás); jegyzőkönyv-sablon; kiadási jegyzet generálása. Elfogadás: próbakiadás előnézeti környezetben végigmegy; a jegyzőkönyv gépileg ellenőrizhető.

**T-W20-10 — Visszaállási terv és próba**
Cél: 4.10. Lépések: `ROLLBACK.md`; a próba végrehajtása előnézeti környezetben; időmérés; a mentés-kompatibilitás ellenőrzése. Elfogadás: W20-G7 visszaállási része.

**T-W20-11 — A legacy `/legacy/` alatt és az összevetés**
Cél: 4.11, 4.12. Lépések: a legacy másolása a kimenetbe (A változat); füstpróba; hash-ellenőrzés; a bináris készlet bejegyzése; az összevetés-tábla kitöltése a tulaj méréseivel. Elfogadás: W20-G8, W20-G9.

**T-W20-12 — Teljes regressziós csomag és lezárás**
Cél: 4.9 5. lépése, 4.13. Lépések: `npm run gate -- all` minden sprintre; a hardveres kapuk listája a tulajnak; `KNOWN_ISSUES.md`; a `plans/README.md` állapottáblája; végső licenc- és tiltott-szó ellenőrzés. Elfogadás: QG-REG-01.

## 6. Kódminőségi elvárások

- A visszajátszás a `sim` rétegben nem ismer megjelenítést; a rendező és a felület a `game` és `ui` rétegben él.
- A sorosító mezőlistája és a hash mezőlistája egy forrásból generált; kézzel karbantartott párhuzamos lista tilos.
- A migrációk tiszta, mellékhatás nélküli függvények; meglévő migráció **soha nem módosítható**, csak új adható hozzá.
- A fájlformátumok (visszajátszás, mentés) verziószámmal és dokumentált elrendezéssel készülnek (`docs/formats/`).
- A kiadási szkriptek minden lépése idempotens és naplózott; „éles" művelet csak megerősítő kapcsolóval fut.
- Lefedettség a `sim/replay` és `game/save` alatt ≥ 90% sor.

## 7. Tesztterv

**1. Statikus:** típus, lint; mentés- és visszajátszás-sémák; azonosító-zár ellenőrzése; titok-kereső; tiltott-szó lista.

**2. Egységtesztek**
- Sorosító: minden mezőtípus oda-vissza; a hash és a sorosító mezőlistájának egyezése.
- Bemeneti napló: írás, olvasás, határesetek (üres futam, puffer-váltás).
- Ellenőrző összeg; sérült fejléc és csonka fájl felismerése.
- Migrációk: minden korábbi sémaverzióról a jelenlegire, rögzített tesztpárokkal; ismeretlen mező megőrzése.
- Atomi írás: megszakított tranzakció után az előző állapot olvasható.
- Álnév-feloldás; árva azonosító kezelése.
- Rendező: a vágási döntés a lejátszási idő tiszta függvénye.
- A munkás útválasztása: `/legacy/` alatti kérés nem kap gyorsítótárazott választ.

**3. Determinisztikus szcenáriók**
- SC-REPLAY-20x5: felvétel és visszajátszás — minden ellenőrzőpont egyezik, három futásban.
- SC-REPLAY-SEEK: keresés 20 véletlen (seedelt) pontra — a következő ellenőrzőpont egyezik.
- SC-REPLAY-INSTANT: azonnali visszajátszás után az élő világ hash-e változatlan.
- SC-REPLAY-DIVERGE: egyetlen bemenet megváltoztatása — az eltérés legkésőbb a következő ellenőrzőponton (≤ 1 s) jelez, és megnevezi az alrendszert.
- SC-CONTINUE: folytathatósági teszt a teljes világra.

**4. Integráció:** mentés → újratöltés → azonos beállítások és profil; kivitel → behozatal → bitre azonos adat; verzió-ütköző visszajátszás elutasítva, érthető üzenettel.

**5. Böngészős füstteszt (CI):** hálózat nélküli indulás az első betöltés után; frissítési folyamat két egymást követő builddel (az ajánlat csak a menüben jelenik meg); `/legacy/` betölt és a munkás nem nyúl hozzá; fotómód be- és kilépés előtti és utáni arany-kép azonos.

**6. Képernyős és teljesítményteszt (a tulaj gépein):** a teljes kapumátrix a jelölt builden; lejátszás közbeni QG-PERF-01; 4K fotó mentése; a pályakártyák képei a fotómód mérőkameráiból.

**7. Kézi próba (a tulaj):** egy teljes futam, majd annak visszajátszása rendezővel; három fotó; a kiadási jegyzőkönyv végigjárása; a visszaállási próba saját kezű végrehajtása a leírás alapján.

## 8. QA-kapuk

**Belépési kapuk:** W01–W19 kilépési kapui.

**Kilépési kapuk — sprintkapuk:**

| Kapu | Mérőszám | Küszöb | Mérés | Bizonyíték |
|---|---|---|---|---|
| W20-G1 | visszajátszás-determinizmus | SC-REPLAY-20x5, -SEEK, -INSTANT: 100% egyező ellenőrzőpont, három futásban | szcenárióteszt | `evidence/W20/W20-G1/` |
| W20-G2 | hibafelismerés | eltérés ≤ 1 s-on belül jelez; verzió-ütközés és sérült fájl elutasítva, megnevezett okkal | szcenárió- és egységteszt | `evidence/W20/W20-G2/` |
| W20-G3 | visszajátszás-költség | a 4.14 táblázata szerint | harness | `evidence/W20/W20-G3/` |
| W20-G4 | fotómód | kamera-invariáns érvényes; 3840×2160 mentés sikeres a memória-kereten belül; metaadat a fájlban; kilépés után az arany-kép és az élő hash változatlan | füstteszt + tulaj | `evidence/W20/W20-G4/` |
| W20-G5 | mentés | minden migrációs tesztpár zöld; sérült mentés → visszaállás másolatból; megszakított írás nem ront; azonosító-zár zöld; kivitel–behozatal azonos | egység- és integrációs teszt | `evidence/W20/W20-G5/` |
| W20-G6 | offline és frissítés | hálózat nélküli indulás; frissítés csak a menüben; nincs kevert váz–manifest pár; `/legacy/` érintetlen; vészfék-próba sikeres | füstteszt | `evidence/W20/W20-G6/` |
| W20-G7 | kiadási folyamat | az éles build-azonosító = a kapukat teljesítő jelölté; a jegyzőkönyv teljes és aláírt; visszaállási próba ≤ 5 perc, ép mentéssel | jegyzőkönyv + próba | `evidence/W20/W20-G7/` |
| W20-G8 | „jobb a réginél" | a 4.11 tábla minden sora „jobb" vagy „azonos"; az öt eredeti panasz sora PASS | tulaj mérése | `evidence/W20/W20-G8/` |
| W20-G9 | legacy elérhetősége | `/legacy/` betölt és futamot indít; a fájlok sha256-a megegyezik a `legacy-baseline-901104b` állapotéval | füstpróba + hash-lista | `evidence/W20/W20-G9/` |

**Kilépési kapuk — a teljes globális katalógus a jelölt builden:**

| Csoport | Kapuk | Hol mérve |
|---|---|---|
| Kód és build | QG-CODE-01, QG-CODE-02, QG-CODE-03, QG-BUILD-01 | CI |
| Stabilitás | QG-STAB-01, QG-STAB-02, QG-STAB-03 | CI + tulaj (mind az öt pálya, a visszajátszás-rendezővel is) |
| Betöltés | QG-LOAD-01, QG-LOAD-02, QG-LOAD-03 | tulaj, D-REF (W19 4.14) |
| Teljesítmény és memória | QG-PERF-01, QG-PERF-02, QG-MEM-01, QG-MEM-02 | tulaj, teljes mátrix (W19) |
| Szimuláció | QG-SIM-01, QG-SIM-02 | CI |
| Vezethetőség | QG-HAND-01, QG-HAND-02, QG-HAND-03, QG-HAND-04 | CI (manőver-tesztpad) + tulaj |
| Verseny és AI | QG-AI-01, QG-RACE-01 | CI |
| Látvány | QG-VIS-01, QG-VIS-02 | tulaj (pályakártyák) + arany-képek |
| Felület és hang | QG-HUD-01, QG-AUDIO-01 | CI + tulaj |
| Jog | QG-LEGAL-01 | CI |
| Regresszió | QG-REG-01 | összesítő: minden korábban PASS kapu újra PASS; arany-telemetria tűrésen belül |

Bizonyíték helye: `evidence/W20/rc-N/<kapu>/`. Egyetlen **FAIL** vagy **NOT RUN** mellett a kiadás nem léptethető elő; **HOLD** csak a tulaj írásos, tételes elfogadásával.

## 9. Nulla-regresszió ellenőrzőlista

- [ ] A teljes regressziós csomag (`npm run gate -- all`) zöld a jelölt builden.
- [ ] A szimulációs arany-hash-ek változatlanok felvétellel és anélkül (a felvétel nem ír a szimulációba).
- [ ] A QG-PERF-01 felvétel közben is PASS a legrosszabb cellában (W19 gyors mátrix).
- [ ] A szolgáltatásmunkás mellett a QG-LOAD-01 és QG-LOAD-02 hideg és meleg értékei PASS.
- [ ] A W17 beállításai a mentés-rendszerrel is azonnal hatnak, és újraindítás után megmaradnak.
- [ ] A W19 szivárgás-mátrixa kibővítve: visszajátszás be- és kilépés ×10, fotómód be- és kilépés ×10 — nulla növekmény.
- [ ] A pályakártyák képei a fotómód mérőkameráiból újragenerálva megegyeznek a korábbi arany-képekkel (tűrésen belül).
- [ ] A `selftest:gates` bővült: póz-alapú visszajátszás-felvevő; módosított régi migráció; éles művelet megerősítés nélkül; a munkás `/legacy/` kérést szolgál ki.
- [ ] A legacy fájlok tartalma változatlan (hash-lista).

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| Rejtett nem-determinizmus a visszajátszásban | eltérő lejátszás | ellenőrzőpontok rész-hash-ekkel; SC-REPLAY-DIVERGE; a folytathatósági teszt minden modulra |
| Kimaradó mező a sorosításból | hibás keresés | közös mező-nyilvántartás a hash-sel; folytathatósági teszt |
| Beragadt, hibás szolgáltatásmunkás | a felhasználók a hibás verzión maradnak | `release.json` visszavonás; önleiratkoztató vészfék; kötelező próba |
| Mentés-vesztés migrációnál | bizalomvesztés | biztonsági másolat; tesztpárok; atomi írás; kivitel |
| A tulaj mérései hiányosak a kiadás napján | nem bizonyított kiadás | a jelölt nem léptethető elő NOT RUN kapuval; a mérőlánc egy paranccsal indul (W19) |
| A legacy bináris készlete nincs meg | a `/legacy/` csonka | a W20-G9 NOT RUN; a kiadás a tulaj döntésével mehet, a hiány a jegyzőkönyvben |
| Az összevetés pályái nem azonosak | vitatható ítélet | típus-párosítás kimondva; az elsődleges mérce az abszolút kapu |
| Jogi kockázat a kiadott tartalomban | visszavonás | QG-LEGAL-01 végső futása; tiltott-szó ellenőrzés |

**Visszaállás:** a 4.10 terv. A visszajátszás, a fotómód és az offline működés egyenként kikapcsolható funkciójelzővel (gazdával és lejárati sprinttel), a kiadás többi részének érintése nélkül.

## 11. Leadandók és Definition of Done

**Leadandók:** `sim/replay` (sorosítás, napló, ellenőrzőpontok), `game/replay` (lejátszó, rendező), `game/photo`, `game/save` migrációs lánccal, `sw` szolgáltatásmunkás; `ids.lock.json` és álnév-tábla; formátum-leírások; `tools/release/` szkriptek; `docs/release/` (jegyzőkönyv-sablon, `ROLLBACK.md`, kiadási jegyzet); `KNOWN_ISSUES.md`; ADR-014; a kitöltött „jobb a réginél" tábla; `evidence/W20/rc-N/`.

**Kész, ha:**

- [ ] a T-W20-01…12 lezárva, bizonyítékkal;
- [ ] W20-G1…G6 **PASS**;
- [ ] a teljes globális katalógus PASS a jelölt builden (a hardveres kapuk a tulaj mérésével);
- [ ] W20-G7, W20-G8, W20-G9 PASS a tulaj közreműködésével;
- [ ] a kiadási jegyzőkönyv aláírva, a visszaállási próba dokumentálva;
- [ ] a 9. fejezet listája kipipálva;
- [ ] a `plans/README.md` állapottáblája végleges.

## 12. Függelék

### 12.1. Típusvázlatok

```ts
interface ReplayHeader {
  formatVersion: number;
  buildId: string;
  simVersion: string;                 // a szimulációs kód és az adatsémák hash-e
  contentHashes: { track: string; cars: string; tyres: string; rules: string };
  seed: number;
  numericFingerprint: string;
  session: SessionConfig;             // mezőny, rajtrács, időjárás-forgatókönyv
}

interface ReplayCheckpoint { tick: number; hash: bigint; sub: { vehicle: bigint; tyre: bigint; ai: bigint; race: bigint; weather: bigint }; }

interface StateWriter { f64(v: number): void; i32(v: number): void; u8(v: number): void; bytes(v: Uint8Array): void; }
interface StateReader { f64(): number; i32(): number; u8(): number; bytes(n: number): Uint8Array; }

interface Serializable { saveState(w: StateWriter): void; loadState(r: StateReader): void; }

type Migration = (old: unknown) => unknown;       // tiszta függvény; meglévő elem nem módosítható
const MIGRATIONS: readonly Migration[] = [/* v1→v2, v2→v3, … */];

interface SaveEnvelope { saveVersion: number; checksum: string; writtenByBuild: string; payload: unknown; }
```

### 12.2. Kiadási jegyzőkönyv (sablon)

| Mező | Tartalom |
|---|---|
| Jelölt | címke, commit, build-azonosító |
| Előnézeti cím | a változhatatlan telepítés címe |
| Kapuk | kapunként: státusz, bizonyíték-útvonal, mérő, dátum |
| Hardver | a mérésekhez használt gépek (D-REF, D-MIN, M-REF tényleges adatai) |
| „Jobb a réginél" | a 4.11 tábla kitöltve |
| Ismert hibák | hivatkozás a `KNOWN_ISSUES.md` aktuális állapotára |
| Elfogadott kivételek | HOLD kapuk és „rosszabb" sorok indoklással |
| Visszaállási próba | dátum, mért idő, eredmény |
| Döntés | mehet / nem mehet — a tulaj neve és a dátum |
| Élesítés | az előléptetés ideje; az éles füstpróba eredménye |

### 12.3. A legacy megfelelői

| Legacy megoldás | Új megoldás |
|---|---|
| 20 Hz-es pózfelvétel 12 autóra, 120 másodpercre | teljes futam újraszimulálása bemeneti naplóból, ellenőrzőpontokkal |
| két egymásra rétegzett visszajátszás-rendező | egy determinisztikus rendező a pályaadat kameraállásaiból |
| fotómód a kameraágba ékelve | önálló mód ütköző kamerával, nagy felbontású mentéssel, metaadattal |
| verziózatlan mentés kitalált kezdőértékekkel | verziózott, atomi, migrálható mentés; valós nulláról induló profil |
| kézi, kapu nélküli élesítés | jelölt → kapuk → előnézet → jegyzőkönyv → ugyanazon build előléptetése |
| nincs build-azonosító | beégetett azonosító a felületen, a bizonyítékokban és a jegyzőkönyvben |
| nincs visszaállási út | leírt és kipróbált visszaállás ≤ 5 perc alatt; a régi játék `/legacy/` alatt él |
