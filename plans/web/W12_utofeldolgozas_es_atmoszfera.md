# W12 — Utófeldolgozás és atmoszféra: élsimítás, takarás, tükröződés, bloom, köd, dinamikus felbontás

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | Web |
| Előfeltétel | W11 kilépési kapui (HDR-lánc, árnyék, anyagok, lezárt tónusleképezés-ADR) |
| Érintett könyvtárak | `game/src/render/passes/**`, `game/src/render/postfx/**`, `game/src/render/atmosphere/**`, `game/src/render/quality/**`, `game/data/graphics/**`, `game/tests/**`, `game/tools/visual-metrics/**` |
| Tiltott területek | a legacy; a `sim/**`; funkció futásidejű, végleges kikapcsolása hiba elfedésére |
| Kapcsolódó hibák | DEF-005, DEF-022, DEF-031, DEF-026, DEF-046 |
| Kapcsolódó kapuk | QG-PERF-01 (teljes lánccal), QG-STAB-02, QG-VIS-02; sprintkapuk: W12-G1…G6 |
| Átvett elemek | a legacy sebességérzet-effektjeinek szándéka (mozgáselmosás, látószög) — megvalósítás nélkül |
| Közös szabályok | `plans/KOZOS_ALAP.md`, `plans/SPRINT_TERKEP.md` W12 szakasza; a kézikönyv 9.2, 9.4 és 12.1 pontja |

## 1. Cél és eredmény

**Cél:** mozgásban stabil, mozifilmes kép a képkocka-költségvetésen belül — úgy, hogy minden utófeldolgozó lépés önállóan tesztelt, mért és **soha nem ad fekete képet**: ha egy képességet az eszköz nem támogat, a lépés jól definiáltan kimarad.

**Mérhető eredmények:**

1. A teljes lánccal a kontrollpályán 20 autóval D-REF gépen p50 ≤ 12 ms, p95 ≤ 16,7 ms, p99 ≤ 25 ms; M-REF gépen a mobil profil p95 ≤ 33,3 ms (QG-PERF-01).
2. Mozgó tesztklipen az élek villódzása és a mozgó autó mögötti szellemkép a rögzített küszöb alatt marad.
3. Minden lépéshez tartozik elszigetelt arany-kép és lépésenkénti időmérés.
4. A dinamikus felbontás terhelés-lépcsőkre lengés nélkül áll be, és a szimulációt nem érinti.
5. Bármely képesség „nem támogatott" állapotában a kép érvényes marad.

**Nem cél:** eső, tócsák, részecskék (W13 — a képernyőtéri tükröződés és a puha részecskék fogadása itt készül el); visszajátszás és fotómód felülete (W20 — a mélységélesség lépése itt készül el, csak ott kapcsolható).

## 2. Kiinduló állapot

A legacy utófeldolgozása azért szegényes, mert a hibás lépéseket **kikapcsolták**, nem megjavították (DEF-005, DEF-022):

- Az élsimítás mintaszáma a kiszámítás után nullázódik: [index.html:6031] `msaa=0; /* composer MSAA tiltva: bloom+MSAA fekete jelenet (diag10), lasd setupComposer */`.
- A környezeti takarás csak URL-kapcsolóval él: [index.html:5976] `const ssaoWanted=!IS_MOBILE&&new URLSearchParams(location.search).get("ssao")==="1";`.
- Mobilon a lánc 4×4-es csonk: [index.html:5972] `const _tiny=P0PERF&&IS_MOBILE; /* APEX-P0PERF: mobilon composer sosem`.
- A bloom shaderét futásidőben szövegcserével módosítják: [index.html:5994] `_lh.fragmentShader=_lh.fragmentShader.replace("float v = dot( texel.xyz, luma );"`.
- Élsimítás, színkorrekció és nap-csillogás egyetlen lépésben, a megjelenítési térben: [index.html:5309] `" float mx=max(c.r,max(c.g,c.b));if(mx>1.0)c/=mx;c=max(c,vec3(0.0)); return c+(n-0.5)/255.0;}",`.

A minőség-szabályozás pedig **önmagát rontja** (DEF-031):

- Két párhuzamos degradációs létra: [index.html:5284] `const _DEGRADE_PR=[1,.85,.72,.6,.5],_DEGRADE_FPS=[30,28,25,22,20];`.
- A „hővédelem" asztali gépen is lekapcsolja a funkciókat, és nem állítja vissza: [index.html:44558] `if(bloomPass)bloomPass.enabled=false;reflDisabled=true;cinematicLow=true;`.
- Az őr vak a legrosszabb képkockákra: [index.html:43433] `if(cfg.quality!=="auto"||mode!=="race"||!(dt>0)||dt>0.25)return;`.

További jel: láthatatlan, mégis létrehozott felhők ([index.html:6283] `clouds.visible=false; // P7: fbm-felhő váltja ki, fallback: true`) és egy teljes egészében eldobódó szélvonal-effekt ([index.html:43617] `" if(vA<0.003)discard;",`).

**Tanulság:** a minőségi szint legyen **adat és döntés**, ne futás közben összeomló kapcsolók sora; a terhelést egyetlen dolog szabályozza (a megjelenítési felbontás), a funkciókat a profil rögzíti.

## 3. Hatókör

**Benne van:** a képkocka-gráf bővítése (előmenet, sebesség-puffer, formátumok, gráf-validáció); időbeli élsimítás és tartalékai; környezeti takarás; képernyőtéri tükröződés szonda-tartalékkal; bloom; mozgáselmosás; mélységélesség; köd és légtávlat, fénypászmák; minőségi profilok adatként és automatikus profilválasztás; dinamikus felbontás; lépésenkénti arany-képek, stabilitás-mérőszámok, időmérés.

**Nincs benne:** részecske-rendszer és nedves felületek (W13); a HUD (DOM-réteg, az utófeldolgozás nem érinti).

## 4. Műszaki specifikáció

### 4.1. A lépések sorrendje

```
 1. árnyék-kaszkádok (W11)
 2. előmenet: mélység, normál, érdesség, sebesség
 3. átlátszatlan jelenet HDR célpufferbe
 4. égbolt
 5. környezeti takarás (fél felbontás) → csak a közvetett fényre hat
 6. képernyőtéri tükröződés (fél felbontás), szonda-tartalékkal
 7. átlátszó felületek és részecskék (puha mélység-átmenettel; W13 tölti fel)
 8. köd, légtávlat, fénypászmák
 9. időbeli élsimítás (vagy tartaléka)
10. bloom
11. mozgáselmosás; mélységélesség (csak visszajátszás/fotó)
12. tónusleképezés és színkorrekció (W11)
13. élesítés, visszafogott vignetta
```

Célpuffer-formátumok: jelenet és előzmény fél-lebegőpontos; mélység 24 vagy 32 bites; sebesség kétcsatornás fél-lebegőpontos; takarás egycsatornás 8 bites.

**Gráf-validáció:** a képkocka-gráf (W03) build- és indítási időben ellenőrzi, hogy egyetlen lépés sem olvas olyan célpuffert, amelybe ugyanakkor ír, és hogy minden bemenet előállítója megelőzi a felhasználót. A legacy takarás-hibája (a mélységtextúra visszacsatolási hurka) így szerkezetileg kizárt.

### 4.2. Élsimítás

- **Elsődleges:** időbeli élsimítás — képpont alatti eltolás (8 elemű sorozat), sebesség-alapú visszavetítés (kamera és önálló mozgású objektumok: autók, kerekek), szomszédság-alapú korlátozás a szellemkép ellen, reaktív maszk a részecskékre és átlátszó felületekre, utána élesítés.
- **Tartalék:** morfológiai élsimítás közepes és alacsony profilon; többmintás élsimítás választható, ha a megjelenítési út (W03 ADR) támogatja.
- **Regressziós követelmény:** többmintás vagy időbeli élsimítás **bloommal együtt** nem adhat fekete képet — erre külön teszt van (W12-G4), mert a legacy éppen ezen bukott el.
- **Mérőszámok** (a `tools/visual-metrics` számolja mozgó klipből): él-villódzás = a statikus geometria éleinek időbeli fénysűrűség-szórása lassú svenk alatt; szellemkép = a 200 km/h-val elhaladó autó mögött maradó nyom hossza képpontban (küszöb: ≤ 2 képpont).

### 4.3. Környezeti takarás

Horizont-alapú takarás fél felbontáson (magas profil: 2 irány × 6 lépés), éltartó felskálázással; a sugár világméterben adott (1,5 m) távolsági elhalványítással. **Csak a közvetett megvilágítást** csökkenti (a napfényt nem). Alacsony profilon egyszerűsített változat vagy csak az előre sütött takarás; mobilon kikapcsolva (a kocsi alatti folt a W11-ből marad).

### 4.4. Képernyőtéri tükröződés

Fél felbontású sugárkövetés a nézeti térben (32 lineáris lépés + bináris finomítás), érdességfüggő elmosással, elhalványítással a képszéleken; ahol a sugár nem talál, a helyi vagy globális szonda (W11) ad értéket; az időbeli élsimítással együtt halmozódik. Érdességküszöb fölött (száraz aszfalt) a lépés az adott felületen automatikusan nem fut — költséget csak ott okoz, ahol látszik. A nedves aszfalt és a tócsák (W13) ennek a lépésnek a fő fogyasztói.

### 4.5. Bloom

Energiaőrző, kemény küszöb nélküli lánc: 5–6 szintű lekicsinyítés és sátorszűrős felskálázás, a teljes energia 3–6%-ának visszakeverésével. Mivel a világító felületek ereje kalibrált (W11), a fényszórók, féklámpák és neonok **maguktól** ragyognak, a szürke aszfalt nem. Lencsekosz és lencsefény alapból nincs (legfeljebb visszafogott nap-fényfolt, kapcsolhatóan).

**Bemenet-védelem (DEF-046).** A többlépcsős elmosás egyetlen hibás képpontot is a fél képernyőre szétterít: a legacy láncban néhány képpontos NaN-folt a kép szélességének 51%-át takarta el. Ezért:

- a lánc első lekicsinyítése a nem véges bemenetet nullára cseréli, a fényességet pedig a lebegőpontos célpuffer tartományán belüli rögzített felső határra vágja (a túlcsordult érték a tónusleképezésben szintén feketét ad);
- a védelem **második vonal**, nem megoldás: fejlesztői és tesztbuildben a cserélt képpontok száma mérve van, és nullánál nagyobb érték a QG-STAB-04 bukása. A hibát a forrásnál kell javítani;
- ugyanez a szabály érvényes minden olyan lépésre, amely a szomszédos vagy az előző képkocka képpontjait olvassa (időbeli élsimítás, takarás, tükröződés, mozgáselmosás): ezek a hibás értéket térben vagy időben továbbadják.

### 4.6. Mozgáselmosás és mélységélesség

- **Mozgáselmosás:** objektumonkénti sebességből (autók, kerekek) és a kamera mozgásából, magas profilon 8 mintával; a zárszög beállítás (0–180°); alapértelmezés: követő nézetben alacsony erősséggel be, belső nézetben ki; a beállításokban kapcsolható. A HUD-ot nem érinti (külön DOM-réteg).
- **Mélységélesség:** csak `Replay` és `Photo` állapotban (az állapotgép őrfeltétele), minőségi szintekkel.

### 4.7. Égbolt, köd, légtávlat, fénypászmák

- **Égbolt:** a W11 HDRI-je a háttér, helyes expozícióval.
- **Köd és légtávlat:** távolság- és magasságfüggő sűrűség; a beszóródás színe a nap és az égbolt színéből — a távoli tárgyak a horizont színébe olvadnak, nem egy önkényes ködszínbe. Sűrűség-presetek időjárásonként. A kézikönyv 9.3 pontja szerint a köd mélységet ad, nem takar.
- **Fénypászmák:** nappal képernyőtéri, a napból kiinduló sugaras elmosás (olcsó); éjszaka a pályalámpák fénykúpjai puha mélység-átmenetű, a kamera felé forduló kúp-geometriával. Valódi térfogati köd (ADR-007) csak akkor, ha a W03-ban választott megjelenítési úton a mért költsége belefér; egyébként a kúpos megoldás a végleges.

### 4.8. Minőségi profilok (adat)

`data/graphics/profiles.json`: `ultra`, `high`, `medium`, `low`, `mobile`. Profilonként: alap render-skála, árnyék-konfiguráció (W11), takarás módja, képernyőtéri tükröződés be/ki, élsimítás típusa, bloom-szintek száma, mozgáselmosás mintaszáma, részecske-költségvetés szorzója, LOD-eltolás, legnagyobb textúraméret, anizotrópia.

- A profil **rögzíti** a funkciókat: futás közben egyetlen funkció sem kapcsol ki magától.
- „Automatikus" választás: a képesség-jelentés (W03) és egy első indításkori, 5 másodperces mérőjelenet alapján; az eredmény tárolódik, a felhasználó felülírhatja.
- Profilváltás csak menüből vagy szünetből, erőforrás-hatókörön át (szivárgásmentesen).

### 4.9. Dinamikus felbontás

Az **egyetlen** futásidejű terhelés-szabályozó.

- Cél: a képkockaidő a profil célja alatt (60 FPS-nél 14,5 ms tartalékkal).
- Szabályozó: arányos–integráló a GPU-időre (ahol nincs időmérő, a teljes képkockaidőre); a render-skála a profil alapjának 70–100%-a (mobilon 60–100%).
- Hiszterézis: legfeljebb 5% változás 0,5 másodpercenként; három irányváltás után 30 másodperces rögzítés (nincs lengés).
- Felskálázás éltartó szűrővel és élesítéssel; a HUD mindig natív felbontású.
- **A szimulációt nem érinti** (a QG-SIM-01 hash változatlan).
- Ha a skála 20 másodpercig a minimumon áll és a cél így sem teljesül: a játék **javaslatot** tesz alacsonyabb profilra (értesítés), a döntés a felhasználóé. Néma, végleges degradáció nincs.

### 4.10. Lépésenkénti költségvetés (1080p)

| Lépés | D-REF (magas) | M-REF (mobil) |
|---|---|---|
| Árnyék | 2,5 ms | 4,0 ms |
| Előmenet | 1,0 ms | — |
| Átlátszatlan jelenet | 4,0 ms | 12,0 ms |
| Takarás | 0,8 ms | — |
| Tükröződés (csak nedvesen) | 1,2 ms | — |
| Átlátszó + részecske (W13) | 1,5 ms | 2,5 ms |
| Köd, pászmák | 0,4 ms | 0,5 ms |
| Élsimítás | 0,7 ms | 1,5 ms |
| Bloom | 0,5 ms | 1,0 ms |
| Mozgáselmosás | 0,5 ms | — |
| Tónus, élesítés | 0,3 ms | 0,5 ms |
| **GPU összesen** | **≤ 13,4 ms** | **≤ 22 ms** |
| CPU (szimuláció + előkészítés + UI) | ≤ 6 ms | ≤ 10 ms |

### 4.11. Minden lépés négy kötelező kísérője

1. Gráf-deklaráció teszttel (bemenetek, kimenetek, formátum).
2. Elszigetelt arany-kép a kalibrációs jeleneten (a lépés be- és kikapcsolt állapotának különbsége).
3. Időmérő bejegyzés a `stats.json`-ban.
4. Képesség-ellenőrzés: ha az eszköz nem támogatja, a lépés **bejelentetten kimarad**, és a kép érvényes marad.

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. Hibás lépést javítani kell, nem kikapcsolni. Futás közben csak a render-skála változhat magától. Minden lépés a 4.11 négy kísérőjével együtt kész. Teljesítmény- és látványállítás csak valódi GPU-n mért adatból.

**T-W12-01 — Gráf-bővítés: előmenet, sebesség-puffer, validáció**
Cél: 4.1. Lépések: előmenet mélységgel, normállal, érdességgel, sebességgel; formátumok; a gráf-validáció szabályai (nincs írás–olvasás ugyanarra; sorrend); hibás gráf-minták a `selftest:gates`-be. Elfogadás: W12-G6; a sebesség-puffer helyes egy mozgó próbaobjektumra.

**T-W12-02 — Időbeli élsimítás**
Cél: 4.2 elsődleges megoldása. Lépések: eltolás-sorozat; visszavetítés; szomszédság-korlátozás; reaktív maszk; élesítés; előzmény-puffer kezelése átméretezéskor és teleportnál (előzmény eldobása). Elfogadás: W12-G1.

**T-W12-03 — Tartalék élsimítás és a bloom-regresszió**
Cél: 4.2 tartalékai. Lépések: morfológiai élsimítás; választható többmintás út; teszt az élsimítás + bloom együttesre minden profilon. Elfogadás: W12-G4.

**T-W12-04 — Környezeti takarás**
Cél: 4.3. Lépések: horizont-alapú számítás fél felbontáson; éltartó felskálázás; csak a közvetett fényre alkalmazva; profil-változatok. Elfogadás: elszigetelt arany-kép; a napsütötte felület fényessége a lépéstől nem változik (mérve).

**T-W12-05 — Képernyőtéri tükröződés**
Cél: 4.4. Lépések: sugárkövetés; érdesség-elmosás; képszéli elhalványítás; szonda-tartalék; érdességküszöb. Elfogadás: próba-jelenet tükröző padlóval: a tükörkép helyes; a képernyőn kívüli tartalomnál a szonda ad értéket (nincs lyuk, nincs fekete).

**T-W12-06 — Bloom**
Cél: 4.5. Lépések: lekicsinyítő és felskálázó lánc; energia-arány; profil szerinti szintszám; bemenet-védelem számlálóval. Elfogadás: a NaN-felületes próbajelenetben a kész képen nincs fekete téglalap, miközben a számláló jelez; a kalibrációs jelenet szürke gömbje körül nincs ragyogás; egy 50× fényerejű világító gömb körül van; elszigetelt arany-kép.

**T-W12-07 — Mozgáselmosás és mélységélesség**
Cél: 4.6. Lépések: sebesség-alapú elmosás; zárszög-beállítás; nézetenkénti alapérték; mélységélesség az állapotgép őrfeltételével. Elfogadás: a mélységélesség `Racing` állapotban nem kapcsolható (teszt); az elmosás kikapcsolva nulla költségű.

**T-W12-08 — Köd, légtávlat, fénypászmák, ADR-007**
Cél: 4.7. Lépések: sűrűség-modell és presetek; beszóródás a nap és az ég színéből; nappali pászma; éjszakai fénykúpok; a térfogati köd mérése és ADR. Elfogadás: a kontrollpályán 1 km-re lévő tárgy a horizont színébe olvad; az út 300 m-ig olvasható minden preseten (a kézikönyv láthatósági elve).

**T-W12-09 — Minőségi profilok és automatikus választás**
Cél: 4.8. Lépések: profil-séma és adatfájl; alkalmazás erőforrás-hatókörön át; első indításkori mérő; tárolás. Elfogadás: W12-G5; 20 profilváltás szivárgás nélkül.

**T-W12-10 — Dinamikus felbontás**
Cél: 4.9. Lépések: szabályozó tiszta függvényként; hiszterézis és rögzítés; felskálázás; javaslat-értesítés. Elfogadás: W12-G3 (szimulált terhelés-lépcsőkkel fej nélkül) és valós mérés D-REF gépen.

**T-W12-11 — Mérőszám-eszközök, arany-képek, hangolás**
Cél: a kapuk bizonyítékai. Lépések: `tools/visual-metrics` (villódzás, szellemkép); rögzített mozgó klipek; lépésenkénti arany-képek; lépésenkénti időmérés a kontrollpályán és az éjszakai mérőjeleneten; hangolás a 4.10 táblára. Elfogadás: QG-PERF-01, QG-VIS-02, W12-G1.

## 6. Kódminőségi elvárások

- Minden lépés egy modul: deklaráció, erőforrások, végrehajtás; nincs lépések közti rejtett globális állapot.
- A szabályozó (4.9) és a mérőszámok megjelenítő nélkül tesztelhető tiszta függvények.
- Nincs „ha szoftveres megjelenítő" vagy „ha ez a GPU" ág: a képességeket a `RenderCaps` írja le.
- Az effekt-paraméterek adatok (profil, preset), mértékegységgel (méter, fok, ms).
- A hibakereső nézetek (lépésenkénti kimenet megjelenítése, túlrajzolás-hőtérkép) éles buildben nincsenek a csomagban.

## 7. Tesztterv

**1. Statikus:** típus, lint; profil-séma; gráf-validáció a tényleges gráfon.

**2. Egységtesztek**
- Gráf-validáció: írás–olvasás ütközés, hiányzó bemenet, kör — mind elutasítva.
- Eltolás-sorozat: a minták eloszlása; a vetítési mátrix eltolása képpont alatti.
- Szomszédság-korlátozás: a tartományon kívüli előzmény visszavágva.
- Dinamikus felbontás: terhelés-lépcső fel és le; a változás korlátja; rögzítés három irányváltás után; a minimumon töltött idő után javaslat.
- Köd-képlet: sűrűség a távolsággal és magassággal; színkeverés.
- Mérőszámok: szintetikus klipen ismert villódzás és nyomhossz visszamérése.

**3. Determinisztikus szcenáriók:** a szimuláció hash-ei bármely profillal és a dinamikus felbontás működése közben is változatlanok.

**4. Integráció:** profilváltás menüből; előzmény-puffer érvénytelenítése átméretezéskor, teleportnál és kameraváltásnál (nincs szellemkép a váltás utáni képkockákon).

**5. Böngészős füstteszt (CI, funkcionális):** minden profil megjelenik; a képességek egyenkénti „nem támogatott" szimulálásával is érvényes a kép (W12-G2); konzolhiba nincs.

**6. Képernyős és teljesítményteszt (D-REF, M-REF)**
- Lépésenkénti arany-képek a kalibrációs jeleneten.
- Mozgó klipek: lassú svenk (villódzás), 200 km/h-s elhaladás (szellemkép), gyors irányváltás belső nézetben.
- Képkockaidő lépésenként a kontrollpályán nappal és az éjszakai mérőjeleneten, 20 autóval.
- Dinamikus felbontás valós terheléssel (szándékosan megnövelt felbontás, majd vissza).

**7. Kézi próba (a tulaj):** vezetés a kontrollpályán magas profilon követő és belső nézetben: zavaró villódzás, elkenődés, „úszó" kép nincs; a mozgáselmosás ki- és bekapcsolva; megjegyzések a „mozgási stabilitás" tengelyhez.

## 8. QA-kapuk

**Belépési kapuk:** W11 kilépési kapui.

**Kilépési kapuk:**

| Kapu | Mérőszám | Küszöb | Mérés | Bizonyíték |
|---|---|---|---|---|
| QG-PERF-01 | képkockaidő a teljes lánccal, 20 autóval | D-REF: p50 ≤ 12, p95 ≤ 16,7, p99 ≤ 25 ms; M-REF: p50 ≤ 28, p95 ≤ 33,3, p99 ≤ 50 ms | teljesítmény-harness | `evidence/W12/QG-PERF-01/` |
| QG-STAB-02 | fekete/jelző pixelek a körbejáráson minden profilon | ≤ 2% / képkocka; jelző 0% | körbejáró harness | `evidence/W12/QG-STAB-02/` |
| QG-VIS-02 | lépésenkénti és teljes láncú arany-képek | eltérő pixel ≤ 0,5%; szerkezeti hasonlóság ≥ 0,98 | arany-kép harness, D-REF | `evidence/W12/QG-VIS-02/` |
| W12-G1 | időbeli stabilitás | él-villódzás a rögzített küszöb alatt; szellemkép ≤ 2 képpont | `tools/visual-metrics`, D-REF | `evidence/W12/W12-G1/` |
| W12-G2 | képesség-hiány kezelése | minden képesség egyenkénti hiányával érvényes (nem fekete) kép | füstteszt | `evidence/W12/W12-G2/` |
| W12-G3 | dinamikus felbontás | lengés nélkül beáll; a szimulációs hash változatlan | egységteszt + D-REF mérés | `evidence/W12/W12-G3/` |
| W12-G4 | élsimítás + bloom | nincs fekete képkocka egyik profilon sem; a NaN-felületes próbajelenetben sem keletkezik fekete téglalap | füstteszt + D-REF | `evidence/W12/W12-G4/` |
| QG-STAB-04 | nem véges képpont az utófeldolgozás bemenetén (körbejárás, minden profil) | 0; a bloom védelmi számlálója is 0 | körbejáró harness; D-REF ismétlés | `evidence/W12/QG-STAB-04/` |
| W12-G5 | profil-mátrix | minden profil helyes képet ad és a saját költségvetésén belül marad a referencia-hardverén | teljesítmény-harness | `evidence/W12/W12-G5/` |
| W12-G6 | gráf-validáció | 0 írás–olvasás ütközés; a hibás minták elutasítva | egységteszt | `evidence/W12/W12-G6/` |

## 9. Nulla-regresszió ellenőrzőlista

- [ ] W01–W11 kapui újrafuttatva PASS; a szimulációs arany-hash-ek változatlanok.
- [ ] A W11 arany-képei a lánc **kikapcsolt** utófeldolgozásával változatlanok (a W11 állapota profilként visszaállítható); a teljes láncú új arany-képek külön PR-ban rögzítve.
- [ ] A QG-STAB-03 (kamera-invariáns) változatlanul PASS; a kameraváltás nem hagy szellemképet.
- [ ] A QG-MEM-02 profilváltásra PASS.
- [ ] A W03 kontextusvesztés-tesztje a teljes lánccal is 20/20.
- [ ] A `selftest:gates` bővült: önmagát olvasó lépés; könyvtári shader szövegcseréje; funkciót futás közben kapcsoló kód a szabályozón kívül.
- [ ] A legacy tiltott útvonalai érintetlenek.

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| Az időbeli élsimítás szellemképes gyors oldalmozgásnál | zavaró kép versenyben | objektumonkénti sebesség; szomszédság-korlátozás; mért küszöb; tartalék élsimítás profilból |
| A képernyőtéri tükröződés zajos | villódzó nedves út (W13) | időbeli halmozás; érdesség-elmosás; szonda-tartalék |
| A lánc költsége M-REF gépen | QG-PERF bukás | a mobil profil előmenet nélkül, kevesebb lépéssel; a 4.10 tábla az irányadó |
| Az időmérő hiánya egyes böngészőkben | a szabályozó pontatlan | teljes képkockaidő mint tartalék-jel; a kapu ott a teljes időre vonatkozik |
| A felhasználó a „javaslatot" zavarónak találja | UX-panasz | futamonként legfeljebb egy értesítés; a beállításokban kikapcsolható |
| A térfogati köd csábító, de drága | költségvetés-túllépés | ADR-007 mérés; a kúpos megoldás a biztos alap |

**Visszaállás:** minden lépés a profilból kapcsolható adat szinten (támogatott konfiguráció, nem kill-switch); hibás lépés a profilból kivehető, amíg a javítás elkészül — de ilyenkor a kapcsolódó kapu **HOLD**, és a hiányt a `plans/README.md` állapottáblája jelzi.

## 11. Leadandók és Definition of Done

**Leadandók:** `render/passes` és `render/postfx` lépések a 4.11 kísérőivel; `render/atmosphere` köd és pászmák; `render/quality` profilkezelő és dinamikus felbontás; profil-adatfájl; `tools/visual-metrics`; mozgó tesztklipek leírása; ADR-007; új arany-képek; `evidence/W12/`.

**Kész, ha:**

- [ ] a T-W12-01…11 lezárva, bizonyítékkal;
- [ ] QG-STAB-02, QG-STAB-04, W12-G2, W12-G6 és a W12-G3 fej nélküli része **PASS**;
- [ ] QG-PERF-01, QG-VIS-02, W12-G1, W12-G4, W12-G5 PASS a tulaj D-REF/M-REF mérésével, vagy dokumentáltan NOT RUN és a sprint HOLD;
- [ ] a 9. fejezet listája kipipálva;
- [ ] a `plans/README.md` állapottáblája frissítve.

## 12. Függelék

### 12.1. Típusvázlatok

```ts
interface GraphicsProfile {
  readonly id: 'ultra' | 'high' | 'medium' | 'low' | 'mobile';
  readonly baseRenderScale: number;
  readonly shadows: CascadeConfig;
  readonly ao: 'gtao' | 'lite' | 'off';
  readonly ssr: boolean;
  readonly aa: 'taa' | 'smaa' | 'msaa4';
  readonly bloomLevels: number;
  readonly motionBlurSamples: number;      // 0 = ki
  readonly particleBudgetScale: number;
  readonly lodBias: number;
  readonly maxTextureSize: 1024 | 2048 | 4096;
}

interface DynResState { scale: number; integral: number; reversals: number; lockedUntilSec: number; }

/** Tiszta függvény: a mért képkockaidőből új skálát ad. */
function stepDynRes(state: DynResState, frameMs: number, targetMs: number,
                    nowSec: number, limits: { min: number; max: number }): DynResState;

interface VisualMetrics { edgeFlicker: number; ghostTrailPx: number; }
```

### 12.2. A terhelés-szabályozás összevetése

| | Legacy | Új |
|---|---|---|
| Mit állít | képpontarány, bloom, tükröződés, árnyék, „hővédelem" — több, egymásra ható létra | kizárólag a render-skálát |
| Visszaáll-e | részben; a „hővédelem" nem | igen, hiszterézissel |
| Mit lát a felhasználó | fokozatosan eltűnő effekteket, magyarázat nélkül | állandó funkciókészletet; tartós túlterhelésnél javaslatot |
| Hat-e a játékmenetre | igen (képkocka-sapka → lassuló szimuláció) | nem |

### 12.3. A legacy megfelelői

| Legacy megoldás | Új megoldás |
|---|---|
| élsimítás fixen kikapcsolva | időbeli élsimítás, tartalékokkal, regressziós teszttel a bloomra |
| környezeti takarás URL-kapcsolóval | profil szerinti takarás, gráf-validációval |
| bloom szövegcserés shaderrel | saját, energiaőrző lánc |
| élsimítás + színkorrekció + csillogás egy lépésben | külön, önállóan tesztelt lépések |
| két degradációs létra és „hővédelem" | egyetlen dinamikus felbontás-szabályozó |
| mobilon csonk lánc | saját mobil profil költségvetéssel |
