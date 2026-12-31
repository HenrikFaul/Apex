# W17 — HUD és UI/UX: közvetítés-stílusú HUD, menük, beállítások, betöltő- és hibaképernyők

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | Web |
| Előfeltétel | W03 (megjelenítő-burok, állapotok), W09 (versenyblokk-adatszerződés), W10 (autóblokk: gumi, üzemanyag, ERS/DRS, box); adatforrásként, ha már elkészült: W07 (újrakiosztás), W13 (előrejelzés), W14 (garázs), W16 (pálya-metaadat) |
| Érintett könyvtárak | `game/src/ui/store/**`, `game/src/ui/hud/**`, `game/src/ui/menu/**`, `game/src/ui/i18n/**`, `game/src/ui/layout/**`, `game/data/ui/**`, `game/tests/unit/**`, `game/tests/e2e/**` |
| Tiltott területek | a legacy; a `sim/**` (a felület csak olvas); saját időmérés vagy játékszabály a felületen; dinamikus adat `innerHTML`-lel |
| Kapcsolódó hibák | DEF-029 (képkockánkénti DOM-írás), DEF-040 (rétegzett HUD-ok, csonkolt feliratok, dekorációs értékek) |
| Kapcsolódó kapuk | QG-HUD-01, QG-STAB-01; sprintkapuk: W17-G1…G7 |
| Átvett elemek | a legacy HUD magyar feliratkészlete és a „csak változáskor írunk a DOM-ba" elv; a sűrűség-módok gondolata kameránként |
| Közös szabályok | `plans/KOZOS_ALAP.md` (3.1: DOM + CSS keretrendszer nélkül), `plans/SPRINT_TERKEP.md` W17 szakasza; a kézikönyv 10. fejezete |

## 1. Cél és eredmény

**Cél:** a célképek szerinti, **olvasható, magyar nyelvű, közvetítés-stílusú HUD** és egy teljes, minden eszközzel kezelhető menüfolyam — úgy, hogy a felület a szimulációnak csak tükre: semmit nem számol, semmit nem dönt el, és minden kijelzett szám mögött élő adat áll.

**Mérhető eredmények:**

1. 1280×720-on a HUD állandó elemeinek fedése ≤ 12%, a kép közepe szabad, nincs csonkolt szöveg (QG-HUD-01).
2. Hat nézetméreten, két nyelven, három sűrűség-módban nincs túlcsordulás, átfedés vagy levágott felirat (W17-G1).
3. A HUD frissítése D-REF gépen ≤ 0,3 ms, és a HUD be- illetve kikapcsolása a képkockaidő p95 értékét legfeljebb 0,5 ms-mal változtatja (W17-G2).
4. Minden kijelzett mezőhöz megnevezett szimulációs forrás tartozik; nem támogatott rendszer (pl. ERS a GT3-on) eleme nem jelenik meg (W17-G3).
5. A teljes út a főmenütől az eredményig billentyűvel, kontrollerrel és érintéssel is végigjárható (W17-G5).
6. Tízperces futam alatt nincs nem kezelt hiba és `console.error` (QG-STAB-01).

**Nem cél:** visszajátszás- és fotómód-felület (W20); hangbeállítások mögötti hangmotor (W18 — a csúszkák adatmodellje itt készül); többjátékos felület.

## 2. Kiinduló állapot

- **Egymásra rétegzett HUD-rendszerek.** Az eredeti HUD ([index.html:1653] `<div id="hud">`) fölé külön mobil-javító réteg került ([index.html:1081] `APEX-POLISHED80-HUD-MOBILE v1 — mobil HUD átfedés-javítás`), majd egy harmadik, kis képernyős „közvetítés" réteg saját kill-switch-csel: [index.html:44736] `<style id="ref11hud-css">/* APEX-REF11-HUD kis kepernyos kompakt broadcast HUD.` és [index.html:44737] `Kill: ?noref11hud=1 (osztaly nem kerul fel). Csak A/B tier, desktop erintetlen. */` (DEF-040).
- **Képpontra égetett elrendezés,** amely más méreten szétesik: [index.html:44741] `body.ref11hud #hud #posbox{top:6px;left:6px;width:118px;height:39px;`.
- **Csonkolt feliratok szándékosan:** [index.html:66] `#h-gap{color:#cfdae5;font-size:11.5px;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}` — a hosszabb szöveg három ponttal levágódik.
- **A HUD a megjelenítési ciklusból frissül,** egyetlen hosszú függvényben: [index.html:42684] `function updateHUD(dt){`, benne dinamikus szöveg HTML-ként beillesztve: [index.html:42691] `if(styleTxt!==p._styleShown){p._styleShown=styleTxt;$("stylebox").innerHTML=styleTxt;}`. A fájlban 33 `innerHTML`, 91 `textContent` és 107 közvetlen stílusírás található (DEF-029).
- **Árkád-maradványok a kijelzésen** (stíluspont, drift-lánc, „lökéshullám") és valós rendszer nélküli értékek (DEF-040).
- **Ami jó és átvehető:** a magyar feliratkészlet; a „csak akkor írunk, ha változott" gyakorlat; a kameránkénti sűrűség gondolata (a legacy `data-density` jelölője).

**Tanulság (a kézikönyv 10. fejezete):** a HUD információs hierarchia, nem dísz. Egyetlen rendszer kell, amely minden méreten ugyanabból a szabályból rendezi el magát, és amelyről gépi teszt bizonyítja, hogy nem takar és nem vág le.

## 3. Hatókör

**Benne van:** felület-mag (jelzés-tároló, adatkötés, elem-életciklus); formázók és i18n (hu/en); elrendezés-rendszer (horgonyok, skála, biztonsági zónák, sűrűség-módok); a HUD összes eleme; boxutca-segéd és boxstratégia-képernyő; szünet, eredmény, telemetria-oldal; menüfolyam (fő, pálya, autó, futambeállítás); beállítások (grafika, irányítás és újrakiosztás, hang, akadálymentesség, nyelv); őszinte betöltőképernyő; hibaképernyők; érintő-vezérlők elrendezése; elrendezés-, fedés- és költségtesztek.

**Nincs benne:** a beállítások mentése (W20 — a tároló interfésze elkészül); visszajátszás és fotómód (W20); a garázs háromdimenziós jelenete (W14).

## 4. Műszaki specifikáció

### 4.1. Architektúra

```
szimulációs pillanatkép (W02) ──► adatkötés (15 Hz; gyors elemek 30 Hz) ──► jelzés-tároló ──► HUD-elemek (DOM)
versenybíró eseményei (W09)   ──► üzenetsor ───────────────────────────────────────────────► zászlók, üzenetek
```

- **Jelzés-tároló** (`ui/store`): típusos értékek változásfigyeléssel; az elem csak akkor kap értesítést, ha a **megjelenített** érték (a formázott szöveg) változott.
- **Adatkötés** (`ui/store/bind`): a pillanatkép verseny- és autóblokkjából (W09 4.6, W10 4.10) tölti a tárolót; a felület **nem számol** időt, különbséget, sorrendet — csak formáz.
- **Elem-életciklus:** minden HUD-elem modul: `mount(gyökér)`, `update()`, `dispose()`; a csomópontokra a felcsatoláskor szerzett hivatkozások élnek (futás közben nincs keresés a dokumentumban).
- **DOM-fegyelem:** dinamikus adat csak `textContent`-tel vagy osztályváltással; frissítési úton nincs elrendezést kiolvasó hívás; mozgás csak `transform` és `opacity` átmenettel; a HUD gyökere elszigetelt elrendezési egység (`contain`); a számok táblázatos (azonos szélességű) számjegyekkel, rögzített szélességű dobozban — a kijelzés nem „ugrál".
- **Állapotok:** a felület az alkalmazás állapotgépének (W02) állapotaira reagál; saját játékállapota nincs.

### 4.2. A HUD elemei

| Elem | Tartalom | Adatforrás | Ütem | Hely |
|---|---|---|---|---|
| Pozíció és kör | helyezés / mezőny, kör / összes, utolsó és legjobb kör | versenyblokk | 15 Hz | bal fent |
| Időmérő torony | sorok: helyezés, rajtszám, hárombetűs név, különbség (a vezetőhöz vagy az előzőhöz, váltható), keverék betűjele, box-állapot, büntetés, leggyorsabb kör jele; a játékos sora kiemelve és mindig látható | versenyblokk + autóblokk | 5 Hz | bal oldal |
| Rajtlámpák | öt lámpa a versenybíró `lightsOn` értékéből | versenyblokk | képkockánként a rajt alatt | közép fent |
| Zászlók és üzenetek | sárga szektor, kék, zöld, kockás; büntetés; „kihagyott ellenőrzőpont"; „rossz irány"; versenyirányítás | események | eseményre | közép fent |
| Delta | ±0,000 a saját legjobb körhöz; szektorjelzők (legjobb összesített, saját legjobb, lassabb) | versenyblokk | 15 Hz | közép fent, a zászlók alatt |
| Sebesség, fokozat, fordulat | km/h egészre; fokozat; 15 szegmenses váltófény-sor; boxutcai korlátozó jele | autóblokk | 30 Hz | jobb lent |
| Gumik | négy kerék: futófelület-hőmérséklet színskálán **és** számmal, kopás %-ban; keverék betűjele | autóblokk (W10) | 5 Hz | jobb lent, a sebesség mellett |
| Üzemanyag | kg, becsült hátralévő körök, fogyasztás körönként | autóblokk (W10) | 2 Hz | jobb lent |
| ERS és DRS | energiakeret, üzemmód; DRS: elérhető / aktív / tiltva + a tiltás oka | autóblokk (W10) | 15 Hz | jobb lent — **csak** az ilyen rendszerű osztályoknál |
| Sérülés | autó-sziluett három zónával, szintenként jelölve | autóblokk (W10) | eseményre | bal lent |
| Segéd-jelzők | blokkolásgátló, kipörgésgátló, stabilitás beavatkozása | autóblokk (W07) | 30 Hz | a sebesség fölött |
| Minitérkép | pályavonal szektorokkal, autók pontjai, a játékos kiemelve, sárga szektor, a felüljáró megszakítással | pálya-metaadat (W16) + versenyblokk | 15 Hz | jobb fent |
| Időjárás | intenzitás, pályanedvesség-szint, előrejelzés 5 és 15 percre | időjárás-állapot (W13) | 1 Hz | jobb fent, a minitérkép alatt |
| Boxutca-segéd | sebességkorlát, távolság a boxhelyig, megállási útmutató (± m), a szolgáltatás hátralévő ideje | autóblokk (W10) | 15 Hz | közép lent, csak a boxutcában |
| Bemenet-sáv (választható) | gáz, fék, kormány | autóblokk (W07) | 30 Hz | közép lent |

A keverékek jelölése betűvel **és** színnel: L (lágy), K (közepes), H (kemény), Á (átmeneti), E (eső) — színre önmagában semmi nem épül.

Az árkád-elemek (stíluspont, drift-lánc, „lökéshullám") **nem kerülnek át**.

### 4.3. Képernyők verseny közben

- **Boxstratégia** (menet közben gyorsmenüből vagy a boxban): keverék, üzemanyag-mennyiség, javítás; a várható állásidő becslése a W10 becslőjéből; a választás a W10 box-adatmodelljébe ír (parancsként, a parancssoron át).
- **Szünet:** folytatás, újraindítás, beállítások, kilépés a menübe; megerősítés a romboló műveleteknél.
- **Telemetria-oldal** (szünetből): köridők és szektorok táblája, gumihő és kopás alakulása körönként.
- **Eredmény:** helyezések, összidő vagy hátrány, legjobb körök, büntetések; „Új verseny", „Menü" (a „Visszajátszás" gomb a W20-ban kap funkciót, addig nem jelenik meg).

### 4.4. Elrendezés

- **Horgonyok:** kilenc tartomány (sarkok, élközepek, közép); az elemek tartományhoz kötve, egymás mellé és alá rendezve — képpontra égetett helyzet nincs.
- **Skála:** a terv alapja 1920×1080; `skála = clamp(0,75; min(szélesség/1920, magasság/1080); 2,0)`, szorozva a felhasználói HUD-skálával (75–150%).
- **Biztonsági zónák:** a szélektől 3% (mobilon 5% és a készülék biztonsági sávjai).
- **Szabad közép:** a kép középső 40% × 40%-os tartományába állandó HUD-elem nem lóghat (kivétel: rajtlámpák és átmeneti üzenetek a felső harmadában).
- **Ultraszéles:** alapból a HUD egy középre igazított 16:9-es keretben marad; a beállításokban a szélekre húzható.
- **Mobil fekvő:** az érintő-vezérlők zónái (4.8) foglaltak; a HUD-elemek ezeket elkerülik.
- **Tesztméretek:** 1280×720, 1920×1080, 2560×1440, 3440×1440, 3840×2160, 844×390.
- **Sűrűség-módok:** *teljes* (követő nézet), *közepes* (motorháztető- és tetőkamera: rövidebb torony, nincs bemenet-sáv), *minimális* (belső nézet: a sebesség- és fokozat-elem elrejtve, mert a műszerfal mutatja — W14), *tiszta* (csak zászlók és rajtlámpák). A mód a kameramódból adódik, a beállításokban felülírható.

### 4.5. Fedés és olvashatóság (QG-HUD-01)

- **Fedés:** az állandó elemek 0,1-nél nagyobb átlátszatlanságú területének összege a nézet területéhez viszonyítva; 1280×720-on, *teljes* sűrűségben ≤ 12%. Az átmeneti üzenetek további legfeljebb 3%-ot foglalhatnak.
- **Betűméret:** 1280×720-on az elsődleges adatok ≥ 14 képpont, a másodlagosak ≥ 12 képpont.
- **Kontraszt:** szöveg és háttérpanel között ≥ 4,5 : 1; a panelek félig áttetsző sötét felületek (háttér-elmosás csak magas profilon, mobilon nincs).
- **Csonkolás tilos:** a HUD-ban a három ponttal levágott szöveg hiba. Ahol kevés a hely, a szótár **rövidített alakot** ad (hárombetűs névkód, „KÖR", „POZ").
- **Betűkészlet:** szabad licencű, táblázatos számjegyekkel; a manifestből töltődik (külső hálózati forrás nincs), licenc-bejegyzéssel.

### 4.6. Formázók és i18n

- **Nyelvek:** magyar (elsődleges), angol. Minden felirat kulcson át; kódban szöveg nincs.
- **Számformátum magyarul:** tizedesvessző (`1:23,456`, `+0,345`, `12,5 kg`); ezres tagolás nem törő szóközzel.
- **Időformátumok:** köridő `p:mm,eee`; különbség `+m,eee` vagy `+N kör`; visszaszámlálás `m,e s`.
- **Tűrés a szöveghosszra:** az elrendezés 30%-kal hosszabb szövegekkel is megáll (ál-nyelvvel tesztelve).
- **Egységek:** km/h, kg, °C; a beállításokban váltható mérföld/óra — a formázó dolga, a szimuláció mindig SI.

### 4.7. Menük és beállítások

**Folyam:** Indítás → **Főmenü** → Verseny: *pálya* → *autó* → *futambeállítás* → *betöltés* → rajtrács. Mellette: Garázs (W14), Beállítások, Stáblista és licencek, (Kilépés, ahol értelmezett).

- **Pályaválasztó:** a pálya-metaadatból (W16): név, hossz, kanyarszám, előnézeti kép a futó buildből, legjobb saját kör.
- **Autóválasztó:** osztály, autó, fényezés (W14); a garázs-jelenet előnézetével.
- **Futambeállítás:** körszám, mezőnyméret, nehézség (AI-képesség), szabálycsomag (W10), időjárás-forgatókönyv (W13), rajthely, segédcsomag (W07).
- **Beállítások:**
  - *Grafika:* profil (W12; „automatikus" is), render-skála, mozgáselmosás, látószög, kamerarázás, HUD-skála.
  - *Irányítás:* eszköz, újrakiosztás ütközés-jelzéssel (W07 4.9), holtzónák, érzékenység, segédek egyenként.
  - *Hang:* buszonkénti hangerő (W18).
  - *Akadálymentesség:* nagy kontraszt, színtévesztő-barát paletta, csökkentett mozgás, feliratozott rádióüzenetek, HUD-skála.
  - *Nyelv.*
- **Kezelhetőség:** minden képernyő billentyűvel, kontrollerrel és érintéssel is; látható fókusz; minden képernyőről van visszaút; a romboló művelet megerősítést kér.
- **Stáblista és licencek:** a licenc-nyilvántartásból (W04) generált lista — a szerzőmegjelölést igénylő assetek itt jelennek meg (QG-LEGAL-01).

### 4.8. Betöltő- és hibaképernyők

- **Őszinte betöltés:** a haladásjelző a manifest csomagjainak **valós** bájtjait és fázisait követi (letöltés, dekódolás, feltöltés, előmelegítés); monoton nő; álhaladás nincs. Tíz másodperc fölött megmutatja, melyik fázis tart; megszakítható.
- **Hibaképernyők** — néma tartalék helyett:

| Hiba | Tartalom |
|---|---|
| Hiányzó vagy hibás hash-ű asset | mi hiányzik; újrapróbálás; vissza a menübe |
| Nem támogatott megjelenítés | a képesség-jelentés (W03) érthető összefoglalója; teendő |
| Kontextusvesztés | visszaállítás folyamatban; ha nem sikerül: újraindítás |
| Hálózati megszakadás betöltés közben | újrapróbálás; a gyorsítótárból elérhető tartalom jelzése |
| Sérült mentés (W20) | visszaállítás biztonsági másolatból vagy alaphelyzet |

Minden hibaképernyőn hibakód, emberi nyelvű magyarázat, teendő, és „hibajelentés másolása" (build-azonosító, képesség-jelentés, az utolsó események) — személyes adat nélkül.

### 4.9. Érintő-vezérlők

A W07 érintő-profiljának megjelenése: bal oldalon kormányzó zóna, jobb oldalon gáz és fék; kiegészítő gombok (váltás, DRS, kamera, szünet). Gombméret legalább 48 × 48 CSS-képpont, köztük legalább 8 képpont; helyzet, méret és átlátszóság állítható; a zónák nem fedik a HUD-elemeket; a böngésző görgetési és nagyítási gesztusai a játéktéren tiltva.

### 4.10. Költségvetés

| Elem | D-REF | M-REF |
|---|---|---|
| HUD-frissítés ütemenként | ≤ 0,3 ms | ≤ 0,8 ms |
| DOM-írások ütemenként | ≤ 40 | ≤ 40 |
| Kényszerített elrendezés-számítás a frissítési úton | 0 | 0 |
| HUD-csomópontok száma | ≤ 400 | ≤ 300 |
| A HUD hatása a képkockaidő p95 értékére | ≤ 0,5 ms | ≤ 1,0 ms |

### 4.11. „Minden érték mögött élő adat"

Az elem-nyilvántartás minden megjelenített mezőhöz rögzíti a pillanatkép-forrás útvonalát. Teszt bizonyítja: (a) a forrás létezik a pillanatkép típusában; (b) a forrás változása megváltoztatja a kijelzést; (c) ha az autó osztályában a rendszer nem létezik, az elem **fel sem csatolódik** — helykitöltő vagy álérték nincs.

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. A felület csak olvas és formáz: időt, sorrendet, szabályt nem számol. Dinamikus adat csak `textContent`-tel. Képpontra égetett helyzet és csonkolt szöveg tilos. Egy HUD-rendszer van; „javító réteg" nem építhető rá.

**T-W17-01 — Felület-mag**
Cél: 4.1. Lépések: jelzés-tároló; adatkötés a pillanatképből két ütemmel; elem-életciklus és nyilvántartás; üzenetsor az eseményekhez. Elfogadás: egységtesztek a változásfigyelésre; az adatkötés megjelenítő nélkül tesztelhető.

**T-W17-02 — Formázók és i18n**
Cél: 4.6. Lépések: idő-, különbség-, szám- és egységformázók; kulcsszótár hu/en; ál-nyelv a teszthez; hiányzó kulcs build-hibaként. Elfogadás: W17-G6; a formázók tiszta függvények teljes ági lefedettséggel.

**T-W17-03 — Elrendezés-rendszer**
Cél: 4.4. Lépések: horgony-tartományok; skála-számítás; biztonsági zónák; szabad közép; sűrűség-módok; ultraszéles keret. Elfogadás: az elrendezés-számítás egységtesztjei a hat méretre.

**T-W17-04 — HUD I.: pozíció, torony, delta, rajtlámpák, zászlók**
Cél: 4.2 megfelelő sorai. Lépések: elemek a mag felületén; a torony sorainak újrahasznosítása (nincs újraépítés frissítéskor); üzenet-prioritás. Elfogadás: W17-G4; a torony 20 autóval is ≤ 40 írás ütemenként.

**T-W17-05 — HUD II.: sebesség, gumik, üzemanyag, ERS/DRS, sérülés, segédek, időjárás**
Cél: 4.2 többi sora. Lépések: elemek; osztályfüggő felcsatolás; színskála és szám együtt. Elfogadás: W17-G3; a GT3-on nincs ERS- és DRS-elem.

**T-W17-06 — Minitérkép**
Cél: 4.2 minitérkép-sora. Lépések: vonal a metaadatból (SVG vagy vászon — méréssel eldöntve); autópontok mozgatása `transform`-mal; szektor- és zászlószínezés; felüljáró-megszakítás. Elfogadás: a pontok helye megegyezik a pályamenti hellyel (teszt); költség a kereten belül.

**T-W17-07 — Boxutca-segéd és boxstratégia**
Cél: 4.2 boxutca-sora és 4.3 első pontja. Lépések: segéd-elem; stratégia-képernyő; parancsküldés a parancssoron át. Elfogadás: szkriptelt kiállás a felületről indítva végigmegy; a becsült és a tényleges állásidő eltérése ≤ 0,5 s.

**T-W17-08 — Szünet, eredmény, telemetria-oldal**
Cél: 4.3 többi pontja. Lépések: képernyők; megerősítések; az eredménytábla a versenybíró befagyasztott eredményéből. Elfogadás: az eredmény megegyezik a futamnaplóval (teszt).

**T-W17-09 — Menüfolyam**
Cél: 4.7 folyama. Lépések: főmenü; pálya-, autó-, futambeállítás-képernyők; fókuszkezelés; visszaút; bemenet mindhárom eszközről. Elfogadás: W17-G5.

**T-W17-10 — Beállítások**
Cél: 4.7 beállításai. Lépések: grafika, irányítás (újrakiosztás ütközés-jelzéssel), hang, akadálymentesség, nyelv; a beállítás-tároló interfésze (mentés a W20-ban). Elfogadás: minden beállítás azonnal hat vagy jelzi, mikor fog; az újrakiosztás ütközése nem menthető.

**T-W17-11 — Betöltő- és hibaképernyők**
Cél: 4.8. Lépések: haladásjelző a betöltő (W04) valós eseményeiből; hibaosztályok képernyői; hibajelentés-másolás. Elfogadás: W17-G7.

**T-W17-12 — Érintő-vezérlők, elrendezés-, fedés- és költségmérés**
Cél: 4.9, 4.5, 4.10. Lépések: érintő-elrendezés; elrendezés-teszt a hat méreten × két nyelv × sűrűség-módok; fedés-mérő; költségmérés HUD-dal és nélküle. Elfogadás: QG-HUD-01, W17-G1, W17-G2.

## 6. Kódminőségi elvárások

- Egy HUD-rendszer, elemenként egy modul; az elemek egymásról nem tudnak, csak a tárolót és az elrendezést ismerik.
- A felület kódjában nincs játékszabály és időszámítás — a review-lista külön pontja.
- A stílusok tervezési jelölőkre (szín, térköz, betűméret) épülnek; elemenként nincs egyedi „varázsszám".
- Minden figyelő és időzítő erőforrás-hatókörön át jön létre (W02), és a képernyő elhagyásakor megszűnik.
- A felület szövegei kizárólag a szótárból jönnek; a hiányzó kulcs build-hiba.
- Lefedettség az `ui/store`, `ui/i18n` és a formázók alatt ≥ 85% sor.

## 7. Tesztterv

**1. Statikus:** típus, lint; i18n-kulcsok teljessége; tiltott minták (`innerHTML` dinamikus adattal, `text-overflow: ellipsis` a HUD-ban, rögzített képpontos helyzet).

**2. Egységtesztek**
- Formázók: köridő, különbség (idő és körhátrány), tizedesvessző, ezres tagolás, kerekítés, nem véges érték (jól definiált üres jel, nem „NaN").
- Tároló: változásfigyelés; értesítés csak megjelenített változásra.
- Adatkötés: hiányzó blokk (pl. nincs ERS) kezelése.
- Elrendezés: skála a hat méretre; szabad közép; biztonsági zónák; sűrűség-módok elemlistája.
- Üzenetsor: prioritás, időtartam, torlódás.
- Fedés-számító szintetikus elemlistán.

**3. Determinisztikus szcenáriók:** a szimuláció hash-e a felülettel és nélküle azonos (a felület nem ír a szimulációba).

**4. Integráció:** futam a felülettel fej nélküli böngészőben: a torony sorrendje, a köridők és a zászlók megegyeznek a futamnaplóval; a rajtlámpák a versenybíróval szinkronban.

**5. Böngészős füstteszt (CI)**
- Elrendezés-mátrix: hat méret × két nyelv (+ ál-nyelv) × sűrűség-módok — minden elemre: a szöveg nem lóg ki a dobozából, az elemek nem fedik egymást, semmi nem lóg ki a biztonsági zónából.
- Menüfolyam végig billentyűvel és szimulált kontrollerrel; érintéssel mobil nézetben.
- Hibaosztályok előidézése (hiányzó asset, megszakított hálózat, szimulált kontextusvesztés).
- Tízperces gyorsított futam: konzolhiba 0.

**6. Képernyős és teljesítményteszt (D-REF, M-REF):** HUD-költség; képkockaidő HUD-dal és nélküle; kényszerített elrendezés-számítások figyelése a frissítési úton; képek a hat méreten a bizonyítékok közé.

**7. Kézi próba (a tulaj):** egy teljes futam a menüből indítva, billentyűvel és kontrollerrel, majd telefonon érintéssel: olvasható-e minden menet közben; összevetés a célképek HUD-jával; megjegyzések az információs sorrendhez.

## 8. QA-kapuk

**Belépési kapuk:** W03, W09, W10 kilépési kapui.

**Kilépési kapuk:**

| Kapu | Mérőszám | Küszöb | Mérés | Bizonyíték |
|---|---|---|---|---|
| QG-HUD-01 | fedés és olvashatóság 1280×720-on | fedés ≤ 12%; nincs csonkolt szöveg; minden kijelzett érték mögött élő adat | fedés-mérő + elrendezés-teszt + W17-G3 | `evidence/W17/QG-HUD-01/` |
| QG-STAB-01 | nem kezelt hiba és `console.error` 10 perces futamban | 0 | füstteszt | `evidence/W17/QG-STAB-01/` |
| W17-G1 | elrendezés-mátrix | 0 túlcsordulás, 0 átfedés, 0 csonkolás a hat méreten, két nyelven és ál-nyelven | füstteszt | `evidence/W17/W17-G1/` |
| W17-G2 | HUD-költség | ≤ 0,3 ms ütemenként (D-REF); a p95 képkockaidő változása ≤ 0,5 ms; 0 kényszerített elrendezés-számítás | teljesítmény-harness | `evidence/W17/W17-G2/` |
| W17-G3 | élő adat | minden mezőhöz forrás; a forrás változása megjelenik; nem támogatott rendszer eleme nincs felcsatolva | egység- és integrációs teszt | `evidence/W17/W17-G3/` |
| W17-G4 | szinkron | rajtlámpa: HUD, versenybíró és 3D rajtkapu ±1 képkockán belül; a kijelzett idők megegyeznek a futamnaplóval | integrációs teszt | `evidence/W17/W17-G4/` |
| W17-G5 | menüfolyam | végigjárható billentyűvel, kontrollerrel, érintéssel; minden képernyőről van visszaút; a fókusz mindig látható | füstteszt | `evidence/W17/W17-G5/` |
| W17-G6 | i18n | 100% kulcslefedettség hu és en nyelven; tizedesvessző; 30%-kal hosszabb szöveggel sincs túlcsordulás | statikus + füstteszt | `evidence/W17/W17-G6/` |
| W17-G7 | őszinte betöltés és hibák | a haladásjelző monoton és a valós bájtokat követi; minden hibaosztályhoz megjelenik a megfelelő képernyő | füstteszt | `evidence/W17/W17-G7/` |

## 9. Nulla-regresszió ellenőrzőlista

- [ ] W01–W16 kapui újrafuttatva PASS; a szimulációs arany-hash-ek változatlanok.
- [ ] A QG-PERF-01 a HUD-dal együtt mérve mind az öt pályán PASS.
- [ ] A QG-LOAD-01 és QG-LOAD-02 a valódi menüvel és betöltőképernyővel mérve PASS.
- [ ] A W08 belső nézetében a *minimális* sűrűség nem takarja a szélvédő-kúpot (a W14-G2 fedési sávja a HUD-dal együtt is teljesül).
- [ ] A pályakártyák képei HUD nélkül és HUD-dal is elkészülnek; a HUD-os változat a QG-HUD-01 bizonyítéka.
- [ ] Új arany-referenciák: a HUD képei a hat méreten (szintetikus, rögzített pillanatképből).
- [ ] A `selftest:gates` bővült: `innerHTML` dinamikus adattal; csonkoló stílus a HUD-ban; időszámítás az `ui` alatt; szöveg a kódban szótárkulcs helyett.
- [ ] A legacy tiltott útvonalai érintetlenek.

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| A DOM-HUD költsége mobilon | QG-PERF kockázat | írás csak változáskor; alacsony ütem; kevés csomópont; elszigetelt elrendezés; ha a mérés indokolja, ADR a vászonra rajzolt HUD-ra a gyors elemeknél |
| A sok információ túlterheli a képet | olvashatatlan HUD | sűrűség-módok; fedés-kapu; a tulaj kézi próbája |
| A magyar szövegek hosszabbak a tervezettnél | túlcsordulás | rövidített alakok a szótárban; ál-nyelves teszt |
| A kontroller- és érintő-navigáció hiányos | elakadó felhasználó | W17-G5 minden képernyőre; fókusz-teszt |
| A beállítások sokasága hibás kombinációkat enged | nehezen reprodukálható hibák | a beállítások típusos, sémával validált objektum (W02); a profil rögzíti a funkciókat (W12) |
| Az élő adat hiánya egy elemnél a határidő miatt „ideiglenes" álértékhez vezet | DEF-040 visszatér | a W17-G3 kapu; az elem inkább nem jelenik meg |

**Visszaállás:** a felület a `ui` rétegben él, a szimuláció érintése nélkül revertálható. Egy hibás elem a nyilvántartásból kivehető; a HUD többi része működik.

## 11. Leadandók és Definition of Done

**Leadandók:** `ui/store`, `ui/i18n`, `ui/layout`, `ui/hud` elemek, `ui/menu` képernyők; szótárak (hu, en, ál-nyelv); tervezési jelölők; betűkészlet licenc-bejegyzéssel; elrendezés-, fedés- és költségmérő tesztek; a beállítás-tároló interfésze; `evidence/W17/`.

**Kész, ha:**

- [ ] a T-W17-01…12 lezárva, bizonyítékkal;
- [ ] QG-HUD-01, QG-STAB-01, W17-G1, W17-G3…G7 **PASS**;
- [ ] W17-G2 PASS a tulaj D-REF/M-REF mérésével, vagy dokumentáltan NOT RUN és a sprint HOLD;
- [ ] a 9. fejezet listája kipipálva;
- [ ] a `plans/README.md` állapottáblája frissítve.

## 12. Függelék

### 12.1. Típusvázlatok

```ts
interface Signal<T> { get(): T; subscribe(fn: (v: T) => void): Disposable; }

interface HudWidget {
  readonly id: string;
  /** A megjelenített mezők és pillanatkép-forrásaik (W17-G3). */
  readonly fields: readonly { name: string; source: string }[];
  /** Hamis, ha az autó osztályában a rendszer nem létezik: az elem nem csatolódik fel. */
  supported(car: CarClassInfo): boolean;
  mount(root: HTMLElement, store: HudStore): Disposable;
}

type Density = 'full' | 'medium' | 'minimal' | 'clean';

interface LayoutInput { widthPx: number; heightPx: number; userScale: number; density: Density; touch: boolean; safeInsets: Insets; }

/** Tiszta függvény: elemenként horgony-tartomány, méret, láthatóság. */
function computeLayout(input: LayoutInput, widgets: readonly HudWidget[]): LayoutResult;

function formatLapTime(sec: number, locale: 'hu' | 'en'): string;   // 83.456 → "1:23,456" (hu)
function formatGap(sec: number, laps: number, locale: 'hu' | 'en'): string;
```

### 12.2. Információs sorrend

| Szint | Mit kell egy pillantásból látni | Elemek |
|---|---|---|
| 1. Azonnali | merre, mennyivel, mit tilos | rajtlámpák, zászlók, sebesség és fokozat, váltófény |
| 2. Versenyhelyzet | hol állok, ki van előttem és mögöttem | pozíció és kör, delta, a torony szomszédos sorai, minitérkép |
| 3. Autó állapota | meddig bírja | gumik, üzemanyag, sérülés, ERS/DRS |
| 4. Háttér | mi várható | időjárás, a torony többi sora |

A sűrűség-módok az alsó szintektől felfelé rejtenek el; az 1. szint elemei minden módban megmaradnak (belső nézetben a sebességet a műszerfal adja).

### 12.3. A legacy megfelelői

| Legacy megoldás | Új megoldás |
|---|---|
| három egymásra rétegzett HUD saját kill-switch-csel | egy HUD-rendszer, sűrűség-módokkal |
| képpontra égetett helyzetek | horgony-tartományok, skála, biztonsági zónák |
| három ponttal csonkolt feliratok | rövidített alakok a szótárból; a csonkolás tesztelt hiba |
| HUD-frissítés a megjelenítési ciklusból | 15 Hz-es adatkötés, írás csak változáskor |
| dinamikus szöveg HTML-ként | `textContent` és osztályváltás |
| árkád- és dekorációs értékek | minden mező forrás-teszttel; nem támogatott elem nem jelenik meg |
| a HUD maga számolt (visszaszámláló felirat) | a felület csak a versenybíró állapotát mutatja |
