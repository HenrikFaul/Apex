# W12 — Utófeldolgozás és atmoszféra: élsimítás, takarás, tükröződés, bloom, köd, dinamikus felbontás

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | Web |
| Előfeltétel | W11 kilépési kapui (HDR-lánc, árnyék, anyagok, lezárt tónusleképezés-ADR) |
| Érintett könyvtárak | `game/src/render/passes/**`, `game/src/render/postfx/**`, `game/src/render/atmosphere/**`, `game/src/render/quality/**`; a `game/src/render/` közvetlen fájljaiból csak a képkocka-gráf, a felbontás-számítás és a közös típusok bővítése; `game/data/graphics/**`, `game/schemas/**`, `game/tests/**`, `game/tools/visual-metrics/**`, `game/tools/gates.json` és a `selftest:gates` mintái, `game/docs/adr/**`, `game/evidence/W12/**` |
| Tiltott területek | a legacy; a `sim/**`; a W11 anyag- és fényadatai; funkció futásidejű, végleges kikapcsolása hiba elfedésére |
| Kapcsolódó hibák | DEF-005, DEF-022, DEF-031, DEF-026, DEF-046 |
| Kapcsolódó kapuk | QG-PERF-01 (teljes lánccal), QG-STAB-02, QG-STAB-04, QG-VIS-02; újramérve: QG-SIM-01, QG-MEM-02 számlálói; sprintkapuk: W12-G1…G6 |
| Átvett elemek | RE-014: a legacy sebességérzet-effektjeinek szándéka (mozgáselmosás) — megvalósítás nélkül; tanulságként RE-028, RE-042, RE-071 |
| Közös szabályok | `plans/KOZOS_ALAP.md`, `plans/SPRINT_TERKEP.md` W12 szakasza; a kézikönyv 9.2, 9.4 és 12.1 pontja |

## 1. Cél és eredmény

**Cél:** mozgásban stabil, mozifilmes kép a képkocka-költségvetésen belül — úgy, hogy minden utófeldolgozó lépés önállóan tesztelt, mért és **soha nem ad fekete képet**: ha egy képességet az eszköz nem támogat, a lépés jól definiáltan kimarad.

**Mérhető eredmények:**

1. A teljes lánccal a kontrollpályán 20 autóval D-REF gépen (`high`) p50 ≤ 12 ms, p95 ≤ 16,7 ms, p99 ≤ 25 ms; M-REF (`mobile`) és D-MIN (`low`) gépen p50 ≤ 28 ms, p95 ≤ 33,3 ms, p99 ≤ 50 ms (QG-PERF-01).
2. Mozgó tesztklipen az élek villódzása legfeljebb fele az élsimítás nélkülinek, az élek élessége a referencia legalább 70%-a, a mozgó autó mögötti szellemkép legfeljebb 2 képpont (W12-G1).
3. Minden lépéshez tartozik elszigetelt arany-kép és lépésenkénti időmérés.
4. A dinamikus felbontás terhelés-lépcső után ≤ 6 s alatt beáll, álló terhelésen 30 s alatt legfeljebb három irányváltása van, és a szimulációt nem érinti (W12-G3).
5. Bármely képesség „nem támogatott" állapotában a kép érvényes marad (W12-G2).

**Nem cél:** eső, tócsák, részecskék (W13 — a képernyőtéri tükröződés és a puha részecskék fogadása itt készül el); visszajátszás és fotómód felülete (W20 — a mélységélesség lépése itt készül el, csak ott kapcsolható).

## 2. Kiinduló állapot

A legacy utófeldolgozása azért szegényes, mert a fekete képet adó lépéseket **kikapcsolták**, és kikapcsolva hagyták (DEF-005, DEF-022):

- A lánc többmintás élsimításának mintaszáma a kiszámítás után nullázódik: [index.html:6031] `msaa=0; /* composer MSAA tiltva: bloom+MSAA fekete jelenet (diag10), lasd setupComposer */`. Ami maradt: egy kijelző-térbeli FXAA a lánc végén.
- A környezeti takarás csak URL-kapcsolóval él: [index.html:5976] `const ssaoWanted=!IS_MOBILE&&new URLSearchParams(location.search).get("ssao")==="1";`. A mélységtextúra visszacsatolási hurkát a kód közben javította ([index.html:5986] `composer.writeBuffer.depthTexture=new THREE.DepthTexture(`), a lépés mégis kikapcsolva maradt.
- Mobilon a lánc 4×4-es csonk ([index.html:5972] `const _tiny=P0PERF&&IS_MOBILE; /* APEX-P0PERF: mobilon composer sosem`), és mobilon, valamint `low` szinten egyáltalán nem fut: [index.html:44640] `cfg.quality!=="low"&&!IS_MOBILE)composer.render();`.
- A bloom shaderét futásidőben szövegcserével módosítják: [index.html:5994] `_lh.fragmentShader=_lh.fragmentShader.replace("float v = dot( texel.xyz, luma );"`.
- Élsimítás, színkorrekció, peremsötétítés és nap-csillogás egyetlen lépésben, a tónusleképezés **után**: [index.html:5288] `Az OutputPass UTÁN fut (tone mapping + sRGB után, kijelző-térben),`, [index.html:5307] `c+=vec3(1.0,0.62,0.34)*(gl*0.55+streak*0.45)*uGlare;`.

A két letiltás oka nincs bizonyítva: elképzelhető, hogy a „fekete jelenet" mögött is a DEF-046 NaN-forrása állt (audit 4.1, RE-042). Ezt a T-W12-03 kísérlete dönti el.

A minőség-szabályozás pedig **önmagát rontja** (DEF-031):

- Két külön degradációs létra, asztali ([index.html:5193] `return {stage:s,bloomOff:s>=1,speedOff:s>=1,reflOff:s>=2,cinematicLow:s>=2,`) és mobil ([index.html:5284] `const _DEGRADE_PR=[1,.85,.72,.6,.5],_DEGRADE_FPS=[30,28,25,22,20];`), és egy harmadik, mindkettőre ráhúzott „hővédelem".
- A „hővédelem" asztali gépen is fut, és **a felbontást véglegesen csökkenti**: [index.html:6030] `pr=Math.max(.6,pr*Math.pow(.8,_thermalStage));` — a lépcsőszámot a kód sehol nem csökkenti, és mobilon a visszaépülést is tiltja ([index.html:43427] `_mobileDegrade>0&&_thermalStage===0`). A funkció-kapcsolói közben hatástalanok: a [index.html:44558] `if(bloomPass)bloomPass.enabled=false;reflDisabled=true;cinematicLow=true;` sort a rögtön utána hívott minőség-beállítás felülírja ([index.html:6022] `reflDisabled=gs.reflOff;cinematicLow=gs.cinematicLow;`).
- A mobil létra a képfrissítés kvantálása miatt **saját magát viszi lejjebb**. A képkocka-sapka: [index.html:44545] `if(window.__apexFrameAcc<1/(_capFps+2))return;`. 25-ös sapkánál 1/27 s = 37 ms, 60 Hz-en ez 50 ms, azaz 20 FPS; a lefelé lépés küszöbe 25 · 0,82 = 20,5 FPS ([index.html:43424] `if(mfps<cap*0.82&&_mobileDegrade<4)`), tehát a létra a terheléstől függetlenül továbblép a 22-es sapkára. Onnan a visszaút 22 · 0,97 = 21,3 FPS-t kérne: nem jön vissza. Ugyanebbe a csapdába esne minden szabályozó, amely a megjelenítési közt nézi (4.9).
- Az őr vak a legrosszabb képkockákra (a 0,25 s-nál hosszabbat eldobja): [index.html:43433] `if(cfg.quality!=="auto"||mode!=="race"||!(dt>0)||dt>0.25)return;`.

További jel: láthatatlan, mégis létrehozott felhők ([index.html:6283] `clouds.visible=false; // P7: fbm-felhő váltja ki, fallback: true`) és egy teljes egészében eldobódó szélvonal-effekt: az átlátszóság csúcsonként számolódik ([index.html:43595] `float across=1.0-abs(position.y*2.0);`), a lap minden csúcsa ±0,5-nél van, így mindenhol 0, és a képpont-árnyaló mindent eldob ([index.html:43617] `" if(vA<0.003)discard;",`).

**Tanulság:** a minőségi szint legyen **adat és döntés**, ne futás közben összeomló kapcsolók sora; a terhelést egyetlen dolog szabályozza (a megjelenítési felbontás), a funkciókat a profil rögzíti.

**Az új váz állapota (`main`, `699b8be`, 2026-12-22).** A W01–W11 első változata él; W12-lépés nincs: a `game/src/render/` alatt nincs `passes`, `postfx`, `atmosphere`, `quality` könyvtár, a `game/data/graphics/` alatt nincs `profiles.json`. A W11 a saját bizonyítékfájlja szerint HOLD, tehát a W12 belépési kapuja még nem teljesül. A meglévő kód három pontja ütközik a 4. fejezettel, ezeket a T-W12-01 és a T-W12-10 első lépése rendezi:

- a gráf passonként egyetlen kimenetet ismer, és ugyanannak a célpuffernek a második íróját mindig elutasítja; az előmenetnek négy kimenete, a jelenetpuffernek több írója van (4.1);
- a célpuffer-készlet minden méretváltáskor minden célpuffert újrafoglal; a skálaváltás fél másodpercenként ugyanezt tenné (4.9);
- a profil neve zárt felsorolás, `mobile` nélkül, a skála pedig a képpont-keret levágása előtt hat (W03 R-02, R-05; ha a W03 még nem zárta le, itt belépési feltétel).

## 3. Hatókör

**Benne van:** a képkocka-gráf bővítése (előmenet, sebesség-puffer, formátumok, gráf-validáció); időbeli élsimítás és tartalékai; környezeti takarás; képernyőtéri tükröződés szonda-tartalékkal, nedves útra és fényezésre; bloom, visszafogott lencsehatások; mozgáselmosás; mélységélesség; égbolt és felhőréteg; magassági köd és légtávlat, fénypászmák; minőségi profilok adatként és automatikus profilválasztás; dinamikus felbontás; lépésenkénti arany-képek, stabilitás-mérőszámok, időmérés.

**Nincs benne:** részecske-rendszer és nedves felületek (W13); a HUD (DOM-réteg, az utófeldolgozás nem érinti).

## 4. Műszaki specifikáció

### 4.1. A lépések sorrendje

```
 1. árnyék-kaszkádok (W11)
 2. előmenet: mélység (W11), normál + érdesség, sebesség, lineáris mélységmásolat
 3. környezeti takarás (fél felbontás); képernyőtéri érintkezési árnyék (W11)
 4. átlátszatlan jelenet HDR célpufferbe; a takarást az árnyalás olvassa,
    csak a közvetett fény szorzójaként
 5. égbolt és felhőréteg
 6. képernyőtéri tükröződés (fél felbontás), szonda-tartalékkal
 7. köd és légtávlat az átlátszatlan képen
 8. átlátszó felületek, részecskék, fénykúpok (puha mélység-átmenettel, a ködöt
    a saját mélységükön számolva; W13 tölti fel); nappali fénypászma
 9. időbeli élsimítás
10. bloom
11. mozgáselmosás; mélységélesség (csak visszajátszás/fotó)
12. tónusleképezés és színkorrekció (W11)
13. morfológiai élsimítás, ahol a profil ezt írja elő
14. felskálázás kimeneti méretre, élesítés, peremsötétítés
```

Három hely kötött, más sorrendben a lépés hibás képet ad:

- **A takarás az átlátszatlan lépés előtt fut.** A kész HDR képben a közvetlen és a közvetett fény már nem választható szét; az utólag rászorzott takarás a napfényt is sötétítené.
- **A köd az átlátszó felületek előtt fut.** A teljes képernyős köd az átlátszatlan mélységgel számol: ha a részecskék után futna, az ég előtt, 5 m-re lévő permet az ég teljes ködét kapná, és eltűnne.
- **A morfológiai élsimítás a tónusleképezés után fut**, mert az élkeresés küszöbe megjelenítési térben értelmezett; HDR értékeken a fényes élek kimaradnak.

Célpuffer-formátumok: jelenet és előzmény fél-lebegőpontos; mélység 24 vagy 32 bites (ADR-001); sebesség kétcsatornás fél-lebegőpontos, képpont/képkocka egységben; lineáris mélységmásolat egycsatornás fél-lebegőpontos, méterben (hibája 100 m-en 0,06 m, 1000 m-en 0,5 m); takarás egycsatornás 8 bites. A W03 célpuffer-leírójának formátumlistája ezekkel bővül (`rg16f`, `r16f`, `r8`).

**Sebesség-puffer:** a két utolsó **kirajzolt** (interpolált) helyzet különbsége az eltolás nélküli mátrixokkal; nem a két szimulációs lépésé, különben 60 FPS-en fele akkora lenne. Ugrás-sorszám változásakor (W03 4.6) 0. A kerék 200 km/h-nál képkockánként 156°-ot fordul (0,34 m-es sugár, 60 FPS), ebből képernyőtéri vektor nem képezhető: 45°/képkocka fölött a pufferbe csak a kerékagy mozgása kerül, a pörgést a W14 elmosott tárcsája mutatja.

**Gráf-validáció:** a képkocka-gráf (W03 4.5) build- és indítási időben ellenőrzi, hogy egyetlen lépés sem olvas olyan célpuffert vagy mélységet, amelybe ugyanakkor rajzol, és hogy minden bemenet előállítója megelőzi a felhasználót. A legacy takarás-hibája (a mélységtextúra visszacsatolási hurka) így szerkezetileg kizárt. Két bővítés kell hozzá:

- **Deklarált hozzáírás.** A jelenetpuffert a 4–8. lépés egymás után írja. Minden írás új változatnevet kap (`scene@1`, `scene@2`…), az olvasó a változatot nevezi meg; amelyik lépés a jelenet színét olvassa is (6., 9–11.), új célpufferbe ír. Deklarálatlan kettős írás hiba.
- **Mélységmásolat.** A puha részecske úgy olvasna mélységet, hogy a mélységteszt ugyanahhoz a pufferhez kötött — ez pontosan a legacy hurka. A takarás, a tükröződés, a köd és a részecskék ezért a másolatot olvassák. Előmenet nélküli profilon a 4. lépés után fél felbontású másolat készül a részecskékhez, a köd pedig az anyag-árnyalóban számolódik.

### 4.2. Élsimítás

- **Elsődleges:** időbeli élsimítás — képpont alatti eltolás (8 elemű sorozat, ±0,5 képpont), sebesség-alapú visszavetítés (kamera és önálló mozgású objektumok: autók, kerekek), szomszédság-alapú korlátozás a szellemkép ellen, fénysűrűséggel fordítottan súlyozott keverés (egyetlen nagyon fényes minta ne villogjon), reaktív maszk a részecskékre és átlátszó felületekre, utána élesítés. Az új képkocka súlya 0,1 (adat).
- **Az előzmény élettartama:** skálaváltáskor **megmarad** — a visszavetítés az előző képkocka használt téglalapjából, annak skálájával mintavételez. Ha a skálaváltás is eldobná, a szabályozó (4.9) fél másodpercenként élsimítás nélküli képkockát adna. Eldobandó: a kimeneti méret változásakor, kameraváltáskor, ugrás-sorszám változásakor, kontextus-helyreállás után; képpontonként pedig ott, ahol a visszavetített hely a képen kívül esik, vagy a mélységmásolat szerint takarásból bukkan elő.
- **Tartalék:** morfológiai élsimítás a közepes, az alacsony és a mobil profilon; többmintás élsimítás választható az előmenet nélküli profilokon, ha a megjelenítési út (W03 ADR) támogatja. Időbeli élsimítás előmenet (sebesség-puffer) nélkül nem engedélyezhető — a profil-séma elutasítja.
- **Regressziós követelmény:** többmintás vagy időbeli élsimítás **bloommal együtt** nem adhat fekete képet — erre külön teszt van (W12-G4), mert a legacy éppen ezen bukott el.
- **Mérőszámok** (a `tools/visual-metrics` számolja, rögzített lépésközű klipből, mozgáselmosás és szabályozó nélkül; a szellemkép-klip másodszor előre megadott skála-sorral is fut: 100% → 80% → 100%, 5 százalékpontos lépésekkel):
  - *Él-villódzás arány* (SC-PAN-EDGE: statikus geometria, 120 képkocka svenk, külön klip 0,1, 0,25 és 0,5 képpont/képkocka sebességgel; a legrosszabb számít): a fénysűrűség időbeli szórása **ugyanazon a világponton**, a svenk ismert elmozdulásával visszakövetve, az élek mentén; osztva az élsimítás nélküli klip ugyanígy mért értékével. Küszöb: ≤ 0,5. Rögzített képpontban mért szórás nem jó: abban a svenk maga is villódzásnak számít.
  - *Élesség-arány* (ugyanaz a klip): az élek menti gradiens mediánja a 64-szeres túlmintavételezésű referenciához képest. Küszöb: ≥ 0,7. Enélkül a villódzás-mérőszámot egy erős elmosás is teljesítené.
  - *Szellemkép* (SC-GHOST-200: álló kamera, egyszínű középszürke háttér, az autó 20 m-re 200 km/h-val halad el; 60°-os látószögnél 77 képpont/képkocka): az autó sziluettje mögött a 8/255-nél nagyobb, az autó nélküli képhez mért eltérés hossza a mozgás irányában. Küszöb: ≤ 2 képpont.

### 4.3. Környezeti takarás

Horizont-alapú takarás fél felbontáson (magas profil: 2 irány × 6 lépés), a lineáris mélységmásolatból és a normálpufferből, éltartó felskálázással; a sugár világméterben adott (1,5 m) távolsági elhalványítással. **Csak a közvetett megvilágítást** csökkenti (a napfényt nem), ezért az átlátszatlan lépés előtt készül (4.1). Közepes profilon egyszerűsített változat (1 irány × 6 lépés); alacsonyon és mobilon csak az előre sütött takarás (a kocsi alatti folt a W11-ből marad).

### 4.4. Képernyőtéri tükröződés

Fél felbontású sugárkövetés a nézeti térben (32 lineáris lépés + bináris finomítás; közepes profilon 16), érdességfüggő elmosással, elhalványítással a képszéleken; az időbeli élsimítással együtt halmozódik (közepes profilon csak térbeli szűrővel).

- **Összetétel:** `L' = max(0, L + a · F · (L_tükör − L_szonda))`, ahol `a` (0–1) a találat, a képszél és az érdesség súlyának szorzata, `F` a Fresnel-tag. Az átlátszatlan lépés a szonda tükröződését (W11) már beleszámolta: a képernyőtéri érték ezt **váltja le**, nem ráadódik. `L_szonda` ugyanazzal a mintavevő függvénnyel készül, mint a 4. lépésben. Ahol a sugár nem talál, `a` = 0, és a szonda értéke marad — nincs lyuk.
- **Érdesség-súly:** 0,3-ig 1, onnan 0,45-ig egyenletesen 0-ra csökken; fölötte a lépés az adott képponton nem fut. A nyirkos aszfalt (0,35), a vízfilm (0,1), a tócsa (0,03 — W13 4.5) és a fényezés lakkrétege kap tükröződést, a száraz aszfalt (0,6–0,95 — W11 4.5) nem. Költséget csak ott okoz, ahol látszik.
- Fő fogyasztói a nedves aszfalt és a tócsák (W13), valamint az autófényezés (W14).

### 4.5. Bloom

Energiaőrző, kemény küszöb nélküli lánc: 5–6 szintű lekicsinyítés és sátorszűrős felskálázás; `ki = (1 − k) · jelenet + k · elmosott`, `k` = 0,03–0,06 (adat). Mivel a világító felületek ereje kalibrált (W11), a fényszórók, féklámpák és neonok éjszaka **maguktól** ragyognak (W11 4.1: a féklámpa éjszaka 79, nappal 0,16 egység), a szürke aszfalt nem: `k` = 0,04-nél egy 18%-os szürke tárgy az 5%-os háttér peremét kb. 2 fokozattal emeli (a 255-ből, tónusgörbe nélkül számolva), egy 50-szeres fényerejű világító tárgy 40-nél jóval többel.

**Lencsehatások:** lencsekosz és lencsefény alapból nincs; nap-fényfolt kapcsolhatóan. A peremsötétítés a sarkokban legfeljebb 12% (a legacy értéke: [index.html:5293] `uVig:{value:.12}`), a felskálázó lépés része, 0-ra állítható.

**Bemenet-védelem (DEF-046).** A többlépcsős elmosás egyetlen hibás képpontot is a fél képernyőre szétterít: a legacy láncban néhány képpontos NaN-folt a kép szélességének 51%-át takarta el. Ezért:

- a lánc első lekicsinyítése a nem véges bemenetet nullára cseréli, a fényességet pedig rögzített felső határra, 32 768-ra vágja (a fél-lebegőpontos puffer 65 504 fölött végtelenre csordul, a végtelenből pedig a tónusgörbe osztása NaN-t, azaz szintén fekete képpontot ad);
- a nem véges érték felismerése a szám kitevő-bitjeiből történik, nem `x != x` összehasonlítással: a shader-fordító feltételezheti, hogy NaN nincs, és az összehasonlítást elhagyhatja;
- a védelem **második vonal**, nem megoldás: fejlesztői és tesztbuildben a cserélt képpontok száma mérve van, és a QG-STAB-04 körbejárásán nullánál nagyobb érték a kapu bukása. A hibát a forrásnál kell javítani;
- ugyanez a szabály érvényes minden olyan lépésre, amely a szomszédos vagy az előző képkocka képpontjait olvassa (időbeli élsimítás, takarás, tükröződés, mozgáselmosás, mélységélesség, morfológiai élsimítás, felskálázás): ezek a hibás értéket térben vagy időben továbbadják. A csere egyetlen közös segédfüggvény, lépésenként külön számlálóval; a láncban elöl álló lépés védelme nélkül a bloomé már későn jönne, mert az időbeli élsimítás előbb fut.

### 4.6. Mozgáselmosás és mélységélesség

- **Mozgáselmosás:** objektumonkénti sebességből (autók, kerekek) és a kamera mozgásából, magas profilon 8 mintával; hossza = sebesség-puffer × zárszög / 360°, legfeljebb a képmagasság 4%-a (1080p-n 43 képpont); a zárszög beállítás (0–180°); alapértelmezés: követő nézetben 90°-os zárszöggel be, belső nézetben ki; a beállításokban kapcsolható. A HUD-ot nem érinti (külön DOM-réteg).
- **Mélységélesség:** csak `Replay` és `Photo` állapotban (az állapotgép őrfeltétele); mintaszáma profilonként adat.

### 4.7. Égbolt, köd, légtávlat, fénypászmák

- **Égbolt:** a W11 HDRI-je a háttér, ugyanazzal az expozícióval, mint a jelenet; minden képpontot lefed (W03 4.2).
- **Felhők:** az alap a HDRI-re fényképezett felhőzet (a W11 öt presete: tiszta, borult, aranyóra, alkony, éjszaka; a köztük lévő átmenetet a W13 keveri). Fölötte egyetlen félgömb-réteg előre gyártott, csempézhető felhőtextúrával (1 rajzolási hívás), amely a szimulációs időből számolt eltolással lassan mozog; a napkorong 5°-os környezetében átlátszó. Alacsony és mobil profilon a réteg nem jön létre — nem láthatatlanul létezik, mint a legacyben.
- **Köd és légtávlat:** a sűrűség a magassággal csökken: `σ(y) = σ₀ · e^(−(y − h₀)/H)` [1/m], ahol `h₀` a pálya legalacsonyabb pontja. A látósugár menti optikai mélység zárt alakban, `d` távolságra, `y_k` kamera- és `y_c` célmagassággal:

```
τ = σ₀ · d · e^(−max(0, y_k − h₀)/H) · φ(x),   x = (y_c − y_k)/H
φ(x) = (1 − e^(−x))/x;  ha |x| < 0,01:  φ(x) = 1 − x/2
T = e^(−τ);   szín = L · T + L_be · (1 − T)
```

  A `φ` külön ága kötelező: vízszintes nézésnél (`y_c` = `y_k`) az alapképlet 0/0, vagyis NaN — éppen az a hiba, amelyet a bloom szétkenne —, 10⁻⁸ körül pedig egyszeres pontossággal 0, azaz a köd eltűnik. `L_be` az égbolt elmosott színe a sugár vízszintes irányában, a nap felé erősödő szórással: a távoli tárgyak a horizont színébe olvadnak, nem egy önkényes ködszínbe. Az égbolt képpontjaira a lépés nem hat (a HDRI a légkört már tartalmazza).
- **Köd-presetek** (`data/graphics/atmosphere.json`, kiinduló értékek, az időjárás-azonosító a kulcs; a `front` alatt a W13 a presetek között folytonosan kever). A kézikönyv 9.3 pontja szerint a köd mélységet ad, nem takar, ezért minden presetre `T(300 m) ≥ 0,5`, azaz `σ₀ ≤ 0,0023 1/m`. A `T` oszlopok vízszintes látósugárra, `h₀` magasságban értendők:

| Preset | σ₀ (1/m) | H (m) | T(300 m) | T(1000 m) |
|---|---|---|---|---|
| `dry` | 0,0001 | 400 | 0,97 | 0,90 |
| `overcast` | 0,0003 | 300 | 0,91 | 0,74 |
| `drying` | 0,0004 | 200 | 0,89 | 0,67 |
| `damp` | 0,0008 | 150 | 0,79 | 0,45 |
| `rain_medium` | 0,0012 | 120 | 0,70 | 0,30 |
| `rain_heavy` | 0,0020 | 120 | 0,55 | 0,14 |

- **Fénypászmák:** nappal képernyőtéri, a napból kiinduló sugaras elmosás (olcsó), csak ha a nap a képen vagy annak 20%-os peremén belül van; éjszaka a pályalámpák fénykúpjai puha mélység-átmenetű, a kamera felé forduló kúp-geometriával. Valódi térfogati köd (ADR-007) csak akkor, ha a W03-ban választott megjelenítési úton D-REF gépen a teljes „Köd, pászmák" sor vele is ≤ 0,4 ms (4.10); egyébként a kúpos megoldás a végleges.

### 4.8. Minőségi profilok (adat)

`data/graphics/profiles.json` (a W03 első változatának bővítése, sémával; az azonosító validált szöveg, új profil kódmódosítás nélkül vehető fel):

| Mező | `ultra` | `high` | `medium` | `low` | `mobile` |
|---|---|---|---|---|---|
| Mérőgép, célsebesség | D-REF, 30 FPS | D-REF, 60 FPS | D-REF, 60 FPS | D-MIN, 30 FPS | M-REF, 30 FPS |
| Képpont-keret (W03 4.4) | 3 686 400 | 2 073 600 | 1 440 000 | 921 600 | 1 000 000 |
| Alap render-skála; a szabályozó sávja | 1,0; 70–100% | 1,0; 70–100% | 1,0; 70–100% | 1,0; 70–100% | 1,0; 60–100% |
| Árnyék (W11 4.3) | 4 × 2048² | 4 × 2048² | 3 × 1536² | 2 × 1024² | 2 × 1024² |
| Előmenet | van | van | van | nincs | nincs |
| Takarás | 2 × 6 lépés | 2 × 6 lépés | 1 × 6 lépés | előre sütött | előre sütött |
| Képernyőtéri tükröződés | 32 lépés | 32 lépés | 16 lépés | nincs (szonda) | nincs (szonda) |
| Élsimítás | időbeli | időbeli | morfológiai | morfológiai | morfológiai |
| Bloom-szintek | 6 | 6 | 5 | 5 | 5 |
| Mozgáselmosás mintaszáma | 8 | 8 | 4 | 0 | 0 |
| Felhőréteg; nappali pászma | van; van | van; van | van; van | nincs; nincs | nincs; nincs |
| Részecske-szorzó (W13: 60 000 = 1) | 1 | 1 | 0,5 | 0,2 | 0,1 |
| LOD-eltolás | 0 | 0 | 0 | 0 | +1 |
| Legnagyobb textúra (W04 4.6) | 4096 | 2048 | 2048 | 1024 | 1024 |
| Anizotrópia (az eszköz korlátjáig) | 16 | 8 | 4 | 4 | 2 |

- A profil **rögzíti** a funkciókat: futás közben egyetlen funkció sem kapcsol ki magától.
- **Séma-szabályok:** időbeli élsimítás, képernyőtéri takarás, tükröződés vagy mozgáselmosás előmenet nélkül hiba; 4096-os textúra csak az `ultra` profilon; hiányzó vagy ismeretlen mező hiba.
- A felhasználó render-skálája (W17) az alapot írja felül, a szabályozó sávja ahhoz képest értendő.
- **„Automatikus" választás** tiszta függvénnyel, a képesség-jelentésből (W03) és egy 5 másodperces mérésből. A mérés **a már használható menü háttérjelenetén** fut (a W14 garázsáig a kontrollpálya rajtrácsán), `medium` profillal, az első másodperc eldobásával. A menü elérése **előtt** nem futhat: hideg indításnál a menünek 4,0 s alatt kell megjelennie (QG-LOAD-01), ebbe egy 5 s-os mérés nem fér bele. A „Verseny" gomb megszakítja, a következő menübe lépés újraindítja. Addig a kiinduló profil: érintőképernyős mobilon `mobile`, egyébként `medium`.
- **Döntés:** a `low` < `medium` < `high` sorból a legmagasabb, amelynek becsült GPU-ideje (a mért 75. percentilis × a profilok W12-G5-ben mért költségaránya; az első mérésig a képpont-keretek aránya) ≤ a saját célértékének (4.9) 80%-a; ha egyik sem, `low`. Időmérő nélkül: ha a mérés alatt nem volt csúszott képkocka (4.9), marad a `medium`, különben `low`. `ultra` csak kézzel választható. Az eredmény naplózott és tárolt, a felhasználó felülírhatja; a költségarány-táblát a W19 frissíti.
- Profilváltás csak menüből vagy szünetből, erőforrás-hatókörön át (szivárgásmentesen).

### 4.9. Dinamikus felbontás

Az **egyetlen** futásidejű terhelés-szabályozó.

- **Skála:** tengelyenkénti arány a profil alapjához képest, 70–100% (mobilon 60–100%); a jelenetméret a már levágott kimeneti méret × skála (W03 4.4). 0,7-nél a képpontok 49%-a rajzolódik.
- **Jel:** a GPU-idő 75. percentilise (`g`) a legutóbbi 0,5 másodperces ablakban; skálaváltás után az első négy képkocka kimarad (az időmérő eredménye késve érkezik). Döntés ablakonként egyszer, és csak a léptető állapotokban (W02 4.4) és `Replay` alatt; betöltés, szünet és elrejtett lap után új ablak indul.
- **Célérték:** `T_cél = 0,87 × célperiódus` — 60 FPS-nél 14,5 ms, 30 FPS-nél 29,0 ms. Ez **beavatkozási szint**, nem várt érték: a QG-PERF-01 p50-je (≤ 12 ms) csak úgy teljesül, ha a skála az idő nagy részében 100%-on áll. A tartósan dolgozó szabályozó túl nehéz profilt jelez (W19 4.5).
- **Törvény** (növekményes: maga a skála az integrátor):

```
e = (T_cél − g) / T_cél
e < 0        →  Δ = −max(0,01; min(0,05; 0,35 · |e|))          csökkentés, mindig szabad
0 ≤ e < 0,15 →  Δ = 0                                          holtsáv (hiszterézis)
e ≥ 0,15     →  Δ = +min(0,05; 0,01 + 0,35 · (e − 0,15))       emelés, ha nincs tiltva
skála ← közé szorítva(skála + Δ; min; max), 0,01-re kerekítve
```

  Egy döntés így legfeljebb 5 **százalékpont**. A holtsáv szélessége nem önkényes: 0,7-ről 0,75-re lépve a képpontok száma 15%-kal nő, tehát 0,85 · `T_cél` alatti terhelésről emelve az új érték is `T_cél` alatt marad.
- **Irányváltás-korlát:** 30 másodpercen belül a harmadik irányváltás csak csökkentés lehet, és utána 30 másodpercig nincs emelés. A csökkentés a tiltás alatt is szabad: ha a zár mindkét irányt rögzítené, egy közben megugró terhelés (eső, mezőny) 30 másodpercig túlterhelten tartaná a képet.
- **Miért nincs külön integrátor-tag:** a 100%-os felső határon hosszú, könnyű szakaszokon feltelne, és a terhelés megugrásakor sokáig nem engedne csökkenteni (szimulálva, 0,3-es arányos és 0,4-es integráló erősítéssel: 60 s 10 ms-os terhelés után a 20 ms-os ugrásra 30 s alatt sem lépett; a fenti alak 2,5 s alatt beáll).
- **Időmérő nélkül a képkockaköz nem hasonlítható a `T_cél`-hoz:** 60 Hz-en a köz sosem kisebb 16,7 ms-nál, tehát `e` mindig negatív, és a skála 8 ms-os valódi terhelésnél is a minimumra csúszna (a legacy mobil létrájának csapdája, 2. fejezet). Tartalék-jel ezért a **csúszott képkockák aránya** (köz > 1,2 × célperiódus): ablakonként ≥ 10% → −5 százalékpont; ha 10 s-on át ≤ 1% → +5 százalékpont próba; ha a próba után 2 s-on belül csúszás jön, visszalép, és 30 s-ig nem próbálkozik.
- **Főszál-korlát:** ha időmérő nélkül a főszál-idő 75. percentilise > `T_cél`, a skála nem csökken — a kisebb kép ezen nem segít.
- **Célpufferek:** a legnagyobb jelenetméretre egyszer foglaltak; a skála csak a használt téglalapot (nézetablak és mintavételi szorzó) szűkíti. Skálaváltás nem foglal memóriát. A téglalap határán túli mintavétel fél képponttal belülre szorítva, különben a bloom és a felskálázás régi tartalmat húzna be a szélen.
- **Felskálázás** éltartó szűrővel és élesítéssel, a lánc végén; a HUD mindig natív felbontású.
- **A szimulációt nem érinti** (a QG-SIM-01 hash változatlan).
- **Javaslat:** ha a skála 20 másodpercig a minimumon áll, és a cél így sem teljesül, a játék eseményt ad (futamonként egyszer), és a felület alacsonyabb profilt **javasol**; a döntés a felhasználóé. Néma, végleges degradáció nincs.

### 4.10. Lépésenkénti költségvetés (1080p)

D-MIN gépen a `low` profil 1280×720-on, M-REF gépen a `mobile` profil a képpont-keretén értendő.

| Lépés | D-REF (`high`) | D-MIN (`low`) | M-REF (`mobile`) |
|---|---|---|---|
| Árnyék-kaszkádok (W11) | 2,5 ms | 3,5 ms | 4,0 ms |
| Érintkezési árnyék (W11) | 0,6 ms | folt, az átlátszatlan sorban | folt, az átlátszatlan sorban |
| Előmenet | 1,0 ms | — | — |
| Takarás | 0,8 ms | — | — |
| Átlátszatlan jelenet, égbolt, felhőréteg | 3,6 ms | 12,0 ms | 12,0 ms |
| Tükröződés (nedvesen teljes, szárazon csak a fényezés) | 1,2 ms | — | — |
| Átlátszó + részecske (W13), mélységmásolat | 1,5 ms | 2,5 ms | 2,5 ms |
| Köd, pászmák | 0,4 ms | 0,8 ms | 0,5 ms |
| Élsimítás | 0,6 ms | 1,2 ms | 1,5 ms |
| Bloom | 0,5 ms | 1,2 ms | 1,0 ms |
| Mozgáselmosás | 0,4 ms | — | — |
| Tónus, felskálázás, élesítés | 0,3 ms | 0,8 ms | 0,5 ms |
| **GPU összesen** | **≤ 13,4 ms** | **≤ 22 ms** | **≤ 22 ms** |
| Főszál (W19 4.4) | ≤ 6 ms | ≤ 10 ms | ≤ 10 ms |

- **A sorok p95-keretek.** A QG-PERF-01 p50-je szigorúbb: a képkockaidő a főszál- és a GPU-idő nagyobbika (W03 4.8), ezért D-REF gépen a GPU-idő mediánja ≤ 12 ms kell legyen; a 13,4 ms-os összeg állandó terhelésként megbuktatná. Száraz, nappali kontrollpályán a tükröződés (≤ 0,2 ms, csak a fényezés) és a részecske (≤ 0,3 ms) miatt a sorok összege 11,2 ms.
- **Éjszakai megosztás D-REF gépen** (W11 4.8): az árnyék 1,0 ms, érintkezési árnyék nincs, az így felszabaduló 2,1 ms az átlátszatlan soré (5,7 ms, benne az anyagok ≤ 1,5 és a helyi fények ≤ 2,0 ms-os többlete); a három sor összege nappal és éjszaka is 6,7 ms. A W11 lépései együtt ≤ 8,0 / 16,3 / 16,5 ms-ot, a W12 és a W13 lépései 5,4 / 5,7 / 5,5 ms-ot kapnak.
- Sor túllépése a sorok közti átcsoportosítással rendezhető, az összeg nem nőhet.
- **Célpuffer-memória** (számítás; a mért érték a `stats.json` `targetBytes` mezője): `high` profilon négy fél-lebegőpontos teljes méretű puffer (két jelenet, két előzmény; 32 bájt/képpont), mélység, normál + érdesség, sebesség, mélységmásolat, 8 bites kép (18), fél és kisebb méretű lépések (9,8) — összesen 59,8 bájt/képpont × 2,07 megapixel = 124 MB, a kaszkádokkal (W11 4.3: 50 MB) **174 MB**. `mobile` profilon egyetlen jelenetpuffer van, a bloom a tónusleképező lépésben keveredik vissza: 28 + 6 = **34 MB** (keret: 40 MB). A W04 4.6 és a W19 4.6 `high` sora 130 MB, ezt a lánc nem tartja; a többlet a QG-MEM-01 keretében elfér (980 → 1024 MB ≤ 1,5 GB), a két táblát a mért értékhez kell igazítani.

### 4.11. Minden lépés négy kötelező kísérője

1. Gráf-deklaráció teszttel (bemenetek, kimenetek, formátum).
2. Elszigetelt arany-kép a kalibrációs jeleneten (a lépés be- és kikapcsolt állapotának különbsége).
3. Időmérő bejegyzés a `stats.json`-ban.
4. Képesség-ellenőrzés: ha az eszköz nem támogatja, a lépés **bejelentetten kimarad** (a `stats.json`-ban és a naplóban az ok), és a kép érvényes marad.

| Hiányzó képesség (`RenderCaps`, W03) | Következmény |
|---|---|
| lebegőpontos célpuffer | egylépéses út: tónusleképezés az anyag-árnyalóban, köd az anyagban, részecskék puha átmenet nélkül; a 2–3., 6. és 9–11. lépés kimarad, a morfológiai élsimítás és a felskálázás fut |
| időmérő | a szabályozó a csúszott képkockák jelét használja (4.9); a lépésenkénti idő „n/a" |
| többmintás célpuffer (mintaszám < 4) | a többmintás élsimítás helyett morfológiai |
| fordított mélység | az ADR-001 pótlása; a lineáris mélységmásolat miatt a többi lépés változatlan |
| a kért textúra- vagy célpuffer-méret (legnagyobb textúraméret kisebb) | a kimeneti méret és a textúra-szint lefelé vágva |

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. Hibás lépést javítani kell, nem kikapcsolni. Futás közben csak a render-skála változhat magától. Minden lépés a 4.11 négy kísérőjével együtt kész. Teljesítmény- és látványállítás csak valódi GPU-n mért adatból. Az érintett könyvtárak, a tiltások és a bizonyíték helye a fejlécből és a 8. fejezetből öröklődik. A lépéspróbák (T-W12-04…08 számszerű feltételei) mért értékei a QG-VIS-02 `result.json`-jába kerülnek, bukásuk a kapu bukása.

**T-W12-01 — Gráf-bővítés: előmenet, sebesség-puffer, validáció**
Cél: 4.1. Lépések: a gráf bővítése több kimenetre és deklarált hozzáírásra; a W11 mélység-előmenetének bővítése normállal, érdességgel, sebességgel, lineáris mélységmásolattal; formátumok; a gráf-validáció szabályai (nincs írás–olvasás ugyanarra; változatnevek; sorrend); a használt téglalap és a foglalt méret szétválasztása (4.9); hibás gráf-minták a `selftest:gates`-be. Elfogadás: W12-G6; ismert sebességű próbaobjektumon (haladó doboz, forgó kerék, álló objektum mozgó kamerával) a puffer értéke az analitikus elmozdulástól ≤ 0,1 képponttal tér el, 45°/képkocka fölötti forgásnál a kerékagyéval egyezik; a W03-G3 célpuffer-invariánsa a foglalt méretre PASS.

**T-W12-02 — Időbeli élsimítás**
Cél: 4.2 elsődleges megoldása. Lépések: eltolás-sorozat; visszavetítés; szomszédság-korlátozás; reaktív maszk; élesítés; az előzmény megtartása skálaváltáskor és eldobása a 4.2 felsorolt eseteiben. Elfogadás: W12-G1; egységteszt mind a hat eldobási okra (négy teljes képes, két képpontonkénti) és a megtartásra; eldobás után az első képkocka bemenetei között nincs előzmény (a lépés naplózza az érvényességét).

**T-W12-03 — Tartalék élsimítás és a bloom-regresszió**
Cél: 4.2 tartalékai. Lépések: morfológiai élsimítás a tónusleképezés után; választható többmintás út az előmenet nélküli profilokon; teszt az élsimítás + bloom együttesre minden profilon; **a legacy „fekete jelenet" okának kísérlete** mérő-buildben, kikapcsolt bemenet-védelemmel: NaN-felület (van, nincs) × élsimítás (nincs, többmintás, időbeli) × takarás (nincs, van) — 12 kép (a mérő-build itt átlépheti a profil-séma szabályait), képenként a fekete-arány és a legnagyobb fekete téglalap. Elfogadás: W12-G4; a 12 soros tábla a W12-G4 bizonyítékában, benne az ítélettel: ha NaN nélkül egyik kombináció sem fekete, NaN-nal viszont igen, a legacy letiltásainak valószínű oka is a DEF-046.

**T-W12-04 — Környezeti takarás**
Cél: 4.3. Lépések: horizont-alapú számítás fél felbontáson; éltartó felskálázás; bekötés az átlátszatlan árnyalás közvetett tagjába; profil-változatok. Elfogadás: elszigetelt arany-kép; csak nappal megvilágított (környezeti fény = 0) jeleneten a lépés be- és kikapcsolt képe képpontonként ≤ 1/255-del tér el; csak környezeti fénnyel a fal tövében a fényesség legalább 10%-kal csökken.

**T-W12-05 — Képernyőtéri tükröződés**
Cél: 4.4. Lépések: sugárkövetés; érdesség-elmosás; képszéli elhalványítás; összetétel a szonda leváltásával; érdesség-súly. Elfogadás próba-jeleneten, tükröző padlóval: a tükrözött rúd képi helye az analitikus tükörképtől ≤ 2 képpont; képernyőn kívüli tartalomnál a padló a kikapcsolt lépés képétől ≤ 2/255-del tér el (a szonda marad); egyszínű környezetben, ahol a sugár és a szonda ugyanazt látja, a be- és kikapcsolt kép eltérése ≤ 2/255 (nincs kétszeres tükröződés); 0,6-os érdességű padlón a két kép azonos.

**T-W12-06 — Bloom**
Cél: 4.5. Lépések: lekicsinyítő és felskálázó lánc; energia-arány; profil szerinti szintszám; bemenet-védelem számlálóval. Elfogadás: W12-G4 NaN-része (a számláló jelez, a kész képen nincs fekete téglalap); a kalibrációs jelenet szürke gömbje körül, a sziluettől 2–10 képpontra a be- és kikapcsolt bloom eltérése ≤ 3/255; a fehér diffúz 50-szeresével világító gömb szélétől 10 képpontra ≥ 40/255; állandó színű képen a lánc a fényességet ≤ 1%-kal változtatja (energiaőrzés); elszigetelt arany-kép.

**T-W12-07 — Mozgáselmosás és mélységélesség**
Cél: 4.6. Lépések: sebesség-alapú elmosás; zárszög-beállítás; nézetenkénti alapérték; mélységélesség az állapotgép őrfeltételével. Elfogadás: a mélységélesség `Racing` állapotban nem kapcsolható (teszt); 0 mintaszámnál az elmosás nincs a gráfban, a `stats.json` passlistájában nem szerepel; 30 képpont/képkocka vízszintes mozgásnál, 180°-os zárszöggel az elmosott él szélessége 15 ± 2 képpont.

**T-W12-08 — Égbolt, felhők, köd, légtávlat, fénypászmák, ADR-007**
Cél: 4.7. Lépések: felhőréteg; sűrűség-modell egyetlen, a teljes képernyős lépés, az átlátszó felületek és az anyag-árnyaló által közösen használt függvényben; hat preset; beszóródás a nap és az ég színéből; nappali pászma; éjszakai fénykúpok; a térfogati köd mérése és ADR (`game/docs/adr/0007-volumetric-fog.md`). Elfogadás: 100, 300 és 1000 m-re tett próbalapokon a HDR pufferből visszaszámolt `T` minden preseten ≤ 0,02-dal tér el a CPU-referenciától; `T(300 m)` ≥ 0,5; vízszintes nézésnél 0 nem véges képpont; az átlátszó lépésben rajzolt, teljesen fedő (alfa = 1) lap színe 5 m-re, az ég előtt ≤ 2/255-del tér el ugyanannak a lapnak az 5,5 m-re álló fal előtti színétől; alacsony és mobil profilon a felhőréteg objektuma nem létezik.

**T-W12-09 — Minőségi profilok és automatikus választás**
Cél: 4.8. Lépések: profil-séma a 4.8 szabályaival; adatfájl; alkalmazás erőforrás-hatókörön át; mérő a menü háttérjelenetén; `chooseProfile` tiszta függvény; tárolás. Elfogadás: W12-G5 (benne a 20 profilváltás változatlan erőforrásszámmal); a mérés a menü első kezelhető képkockája előtt nem indul, a „Verseny" megszakítja (teszt); a választó egységtesztje időmérővel és nélküle.

**T-W12-10 — Dinamikus felbontás**
Cél: 4.9. Lépések: szabályozó tiszta függvényként, két jelforrással; holtsáv és irányváltás-korlát; használt téglalap; felskálázás; javaslat-esemény; a skála-idősor a `stats.json`-ban. Elfogadás: W12-G3 (szimulált terhelés-lépcsőkkel fej nélkül, a 12.4 számpéldáival) és valós mérés D-REF gépen.

**T-W12-11 — Mérőszám-eszközök, arany-képek, hangolás**
Cél: a kapuk bizonyítékai. Lépések: `tools/visual-metrics` (villódzás-arány, élesség-arány, szellemkép); az SC-PAN-EDGE, SC-GHOST-200 és SC-NAN-SURFACE szcenárió; lépésenkénti arany-képek; lépésenkénti időmérés a kontrollpályán és az éjszakai mérőjeleneten; hangolás a 4.10 táblára; a kapuk lépéssora és küszöbei a `tools/gates.json`-ban. Elfogadás: QG-PERF-01, QG-VIS-02, W12-G1.

## 6. Kódminőségi elvárások

- Minden lépés egy modul: deklaráció, erőforrások, végrehajtás; nincs lépések közti rejtett globális állapot.
- A szabályozó (4.9) és a mérőszámok megjelenítő nélkül tesztelhető tiszta függvények.
- Nincs „ha szoftveres megjelenítő" vagy „ha ez a GPU" ág: a képességeket a `RenderCaps` írja le.
- Az effekt-paraméterek adatok (profil, preset), mértékegységgel (méter, fok, ms); kapuküszöb csak a `tools/gates.json`-ban van, kódban nincs.
- A shaderek minden osztása, normalizálása és hatványozása a W03 4.10 védett segédfüggvényein át történik.
- A hibakereső nézetek (lépésenkénti kimenet megjelenítése, túlrajzolás-hőtérkép) éles buildben nincsenek a csomagban.

## 7. Tesztterv

**1. Statikus:** típus, lint; profil- és köd-séma, a 4.8 séma-szabályainak hibás mintáival; gráf-validáció mind az öt profil tényleges gráfján.

**2. Egységtesztek**
- Gráf-validáció: írás–olvasás ütközés színre és mélységre, hiányzó bemenet, kör, deklarálatlan kettős írás — mind elutasítva; deklarált hozzáírás a megadott sorrendben.
- Eltolás-sorozat: a 8 minta mind különböző, átlaguk tengelyenként ≤ 0,1 képpont, mindegyik a ±0,5 képpontos tartományban.
- Szomszédság-korlátozás: a tartományon kívüli előzmény visszavágva.
- Dinamikus felbontás: a 12.4 számpéldái; terhelés-lépcső fel és le; egy döntés ≤ 5 százalékpont; három irányváltás után nincs emelés, de a csökkentés a tiltás alatt is működik; 60 s könnyű terhelés utáni ugrásra ≤ 6 s beállás; időmérő nélkül, 8 ms-os terhelésen 60 s után is 100%; főszál-korlátnál nem csökken; 20 s minimum után pontosan egy javaslat.
- Köd-képlet: a 4.7 táblázata; `y_c` = `y_k` és |x| = 10⁻⁸ esetén véges, az 1-hez 10⁻⁶-on belüli `φ`; a két ág eltérése a |x| = 0,01 határon ≤ 2 · 10⁻⁵; színkeverés.
- Profilválasztó: mért időből, időmérő nélkül, hiányzó mérésnél.
- Mérőszámok: szintetikus klipen ismert villódzás-arány, élesség-arány és nyomhossz visszamérése; egy 5 képpontos elmosásnak az élesség-arányon (≈ 0,45) buknia kell.

**3. Determinisztikus szcenáriók:** a szimuláció hash-ei bármely profillal és a dinamikus felbontás működése közben is változatlanok.

**4. Integráció:** profilváltás menüből; előzmény-puffer érvénytelenítése átméretezéskor, ugrásnál és kameraváltásnál (a váltás utáni 1. képkocka az előzmény nélkülivel azonos); 100 skálaváltás alatt a célpuffer-foglalások száma 0; a javaslat-esemény kiadása futamonként egyszer.

**5. Böngészős füstteszt (CI, funkcionális):** minden profil megjelenik; a képességek egyenkénti „nem támogatott" szimulálásával is érvényes a kép (W12-G2); az SC-NAN-SURFACE minden profilon (W12-G4); konzolhiba nincs.

**6. Képernyős és teljesítményteszt (D-REF, D-MIN, M-REF)**
- Lépésenkénti arany-képek a kalibrációs jeleneten (W03 4.12: 1280×720, skála 1), a szabályozó kikapcsolásával, álló kamerával, 64 képkocka felhalmozás után, az eltolás-sorozat azonos fázisában — különben az időbeli élsimítás képe futásonként eltér.
- Mozgó klipek: SC-PAN-EDGE (villódzás, élesség), SC-GHOST-200 (szellemkép; rögzített és változó skálával is), gyors irányváltás belső nézetben.
- Képkockaidő lépésenként a kontrollpályán nappal és az éjszakai mérőjeleneten (W11 4.4), 20 autóval; a skála-idősor mellékelve.
- Dinamikus felbontás valós terheléssel (szándékosan megnövelt felbontás, majd vissza).

**7. Kézi próba (a tulaj):** vezetés a kontrollpályán magas profilon követő és belső nézetben: zavaró villódzás, elkenődés, „úszó" kép nincs; a mozgáselmosás ki- és bekapcsolva; megjegyzések a „mozgási stabilitás" tengelyhez.

## 8. QA-kapuk

**Belépési kapuk:** W11 kilépési kapui, benne a lezárt ADR-005; a W03 célpuffer-invariánsa (W03-G3) és a vágás utáni render-skála (W03 4.4).

**Kilépési kapuk** (a parancs eleje mindenhol `cd game && npm run gate --`; a teljes sor: `all --sprint W12 --profile <gép>`):

| Kapu | Mérőszám | Küszöb | Mérés | Bizonyíték |
|---|---|---|---|---|
| QG-PERF-01 | képkockaidő (W03 4.8) a teljes lánccal, 20 autóval, a kontrollpályán | D-REF: p50 ≤ 12, p95 ≤ 16,7, p99 ≤ 25 ms; M-REF és D-MIN: p50 ≤ 28, p95 ≤ 33,3, p99 ≤ 50 ms | `QG-PERF-01 --sprint W12 --track apex-oval --profile D-REF`, majd `M-REF`, `D-MIN` | `game/evidence/W12/QG-PERF-01/<gép>/`, skála-idősorral |
| QG-STAB-02 | közel fekete és jelzőszínű képpontok a körbejáráson, minden 10. képkockán, mind az öt grafikai profilon, nappali és éjszakai presettel; ha a W08 lezárult, minden állvánnyal is (belső nézetben a szélvédő-maszkon belül) | minden mintán ≤ 2% közel fekete, 10% fölött P0; jelzőszín 0 képpont | `QG-STAB-02 --sprint W12 --scenario SC-TRACK-FLY --track apex-oval --profile CI`; D-REF ismétlés | `game/evidence/W12/QG-STAB-02/<grafikai profil>/` |
| QG-STAB-04 | nem véges képpont a HDR jelenetpufferben két ponton (az 5. és a 8. lépés után) ugyanazon a körbejáráson, mind az öt grafikai profilon | 0; minden lépés védelmi számlálója is 0 | `QG-STAB-04 --sprint W12 --scenario SC-TRACK-FLY --track apex-oval --profile CI`; D-REF ismétlés | `game/evidence/W12/QG-STAB-04/<grafikai profil>/` |
| QG-VIS-02 | lépésenkénti (`high`) és teljes láncú (mind az öt grafikai profil) arany-képek; a T-W12-04…08 lépéspróbái | eltérő képpont ≤ 0,5%; szerkezeti hasonlóság ≥ 0,98; minden lépéspróba a saját határán belül | `QG-VIS-02 --sprint W12 --profile D-REF` | `game/evidence/W12/QG-VIS-02/` |
| W12-G1 | időbeli stabilitás (4.2), `high` profil | él-villódzás arány ≤ 0,5; élesség-arány ≥ 0,7; szellemkép ≤ 2 képpont, rögzített és változó skálával is | `W12-G1 --profile D-REF` (SC-PAN-EDGE, SC-GHOST-200) | `game/evidence/W12/W12-G1/` + klipek |
| W12-G2 | képesség-hiány kezelése: a 4.11 táblázat minden sora egyenként | közel fekete ≤ 2%, jelzőszín 0, nem véges képpont 0, konzolhiba 0; a kimaradó lépés oka a `stats.json`-ban | `W12-G2 --profile CI` | `game/evidence/W12/W12-G2/` |
| W12-G3 | dinamikus felbontás | terhelés-lépcső után ≤ 6 s alatt a GPU-idő ≤ célérték, ha a sávon belül elérhető; álló terhelésen 30 s alatt ≤ 3 irányváltás, a terjedelem ≤ 5 százalékpont (időmérő nélkül ≤ 10); 100 skálaváltás alatt 0 célpuffer-foglalás; az SC-DET-01 hash-e bármely skála-idősorral azonos | `W12-G3 --profile CI` (szimulált terhelés), majd `--profile D-REF` | `game/evidence/W12/W12-G3/<gép>/` |
| W12-G4 | élsimítás + bloom; NaN-felületes próbajelenet (SC-NAN-SURFACE) | minden profil × a sémában megengedett élsimítás-típus: közel fekete ≤ 2%; a NaN-felülettel a legnagyobb fekete téglalap ≤ a kép 0,5%-a, és a számláló > 0; a T-W12-03 12 soros táblája kitöltve | `W12-G4 --profile CI`, majd `--profile D-REF` | `game/evidence/W12/W12-G4/<gép>/` |
| W12-G5 | profil-mátrix | `high`, `medium` D-REF gépen: p50 ≤ 12, p95 ≤ 16,7, p99 ≤ 25 ms; `ultra` D-REF, `low` D-MIN, `mobile` M-REF gépen: p50 ≤ 28, p95 ≤ 33,3, p99 ≤ 50 ms; a GPU-idő a 4.10 összegén belül (`high`, `low`, `mobile`); 20 profilváltás alatt a geometria-, textúra- és célpuffer-szám változatlan | `W12-G5 --profile D-REF`, majd `D-MIN`, `M-REF` (a számlálók CI-ben is) | `game/evidence/W12/W12-G5/<gép>/` + költségarány-tábla |
| W12-G6 | gráf-validáció | 0 írás–olvasás ütközés és 0 deklarálatlan kettős írás mind az öt profil gráfján; minden hibás minta a várt hibával elutasítva | `W12-G6 --profile CI` | `game/evidence/W12/W12-G6/` |

A QG-PERF-01, a QG-VIS-02, a W12-G1 és a W12-G5 csak valódi GPU-n, a tulaj mérésével adható ki (`CI` profilon NOT RUN). A QG-STAB-02, a QG-STAB-04, a W12-G3 és a W12-G4 CI-eredménye funkcionális: a FAIL ott is érvényes, a végleges PASS a D-REF ismétlésé. Az SC-NAN-SURFACE szándékos hibája nem része a QG-STAB-04 körbejárásának.

## 9. Nulla-regresszió ellenőrzőlista

- [ ] Minden korábban PASS kapu a zárandó builden újrafuttatva PASS (a hardvereseket a tulaj méri újra; nem mért sor NOT RUN, a sprint HOLD):
  - W01: QG-CODE-01, QG-BUILD-01, QG-STAB-01, W01-G1…G5; W02: QG-SIM-01, QG-SIM-02, QG-CODE-02, QG-CODE-03, W02-G1…G4;
  - W03: QG-STAB-01, QG-STAB-02, QG-STAB-04, QG-PERF-01 (üres és kalibrációs jelenet), W03-G1…G6; W04: QG-LOAD-02 (asset-rész), QG-LEGAL-01, QG-MEM-02, W04-G1…G5;
  - W05: QG-RACE-01 (infrastruktúra), QG-STAB-02, W05-G1…G6; W11: QG-VIS-02, QG-PERF-01, QG-STAB-02, QG-STAB-04, W11-G1…G6;
  - ha addigra lezárult — W06: QG-HAND-01 (fizikai szint), QG-HAND-02, QG-HAND-03, W06-G1…G6; W07: QG-HAND-01, QG-HAND-04, W07-G1…G6; W08: QG-STAB-03, W08-G1…G5; W09: QG-AI-01, QG-RACE-01, W09-G1…G5; W10: QG-AI-01 (SC-RACE-20x20), W10-G1…G6.
- [ ] A szimulációs arany-hash-ek (SC-DET-01 és a lezárt sprintek hash-naplói) bitre változatlanok, bekapcsolt szabályozóval is.
- [ ] A W11 arany-képei a `w11-baseline` tesztprofillal (minden W12-lépés kihagyva; csak mérő-buildben létezik) változatlanok; a teljes láncú új arany-képek külön PR-ban rögzítve, előtte/utána képpel.
- [ ] A QG-STAB-03 (kamera-invariáns) változatlanul PASS; a kameraváltás utáni első képkocka az előzmény nélkülivel azonos.
- [ ] A QG-MEM-02 számlálói 20 profilváltásra is változatlanok (W12-G5).
- [ ] A W03 kontextusvesztés-tesztje (W03-G2) a teljes lánccal is 20/20; az előzmény-puffer a helyreállás után érvénytelen.
- [ ] A `selftest:gates` bővült: önmagát (színt vagy mélységet) olvasó lépés; deklarálatlan kettős írás; időbeli élsimítás előmenet nélküli profilon; könyvtári shader szövegcseréje; funkciót futás közben kapcsoló kód; a render-skálát a szabályozón kívül író kód.
- [ ] A legacy tiltott útvonalai érintetlenek (0 változás a `699b8be` óta; a `legacy-untouched` feladat zöld).

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| Az időbeli élsimítás szellemképes gyors oldalmozgásnál | zavaró kép versenyben | objektumonkénti sebesség; szomszédság-korlátozás; mért küszöb; tartalék élsimítás profilból |
| A képernyőtéri tükröződés zajos | villódzó nedves út (W13) | időbeli halmozás; érdesség-elmosás; szonda-tartalék |
| A lánc költsége M-REF gépen | QG-PERF bukás | a mobil profil előmenet nélkül, kevesebb lépéssel; a 4.10 tábla az irányadó |
| Az időmérő hiánya egyes böngészőkben | a szabályozó durvább, 5 százalékpontos lépésekkel dolgozik | a csúszott képkockák aránya mint tartalék-jel (4.9), nem a képkockaköz; a kapumérés B módban fut (W03 4.8) |
| A W11 lépései túllépik a 4.10-ben nekik jutó részt | a szabályozó tartósan dolgozik, a kép elmosódik | a skála-idősor a kapu bizonyítékában; a W11 4.8 sorai újramérve a teljes lánccal, a hangolás sorrendje a W19 4.5 szerint |
| A felhasználó a „javaslatot" zavarónak találja | UX-panasz | futamonként legfeljebb egy értesítés; a beállításokban kikapcsolható |
| A térfogati köd csábító, de drága | költségvetés-túllépés | ADR-007 mérés; a kúpos megoldás a biztos alap |

**Visszaállás:** minden lépés a profilból kapcsolható adat szinten (támogatott konfiguráció, nem kill-switch).

1. *Egy lépés hibás:* a `profiles.json` érintett mezője a következő egyszerűbb értékre áll (pl. élsimítás: időbeli → morfológiai); utána újrafut a QG-STAB-02, a QG-STAB-04, a W12-G2, a W12-G4 és a W12-G6. A kapcsolódó kapu a javításig **HOLD**, és a hiányt a `plans/README.md` állapottáblája jelzi.
2. *A gráf-bővítés vagy a szabályozó hibás:* a feladat PR-jének `git revert`-je; a szabályozó külön modul, nélküle a skála a profil alapértékén áll.
3. *Az egész sprint:* a W12 PR-jeinek visszavonása fordított sorrendben. Ellenőrzése: a W11 kapui és az SC-DET-01 hash-e változatlanul PASS. A `sim` és a pályaadat nem érintett, adatmigráció nincs.

## 11. Leadandók és Definition of Done

**Leadandók:** `render/passes` és `render/postfx` lépések a 4.11 kísérőivel; `render/atmosphere` köd, felhőréteg és pászmák; `render/quality` profilkezelő, profilválasztó és dinamikus felbontás; `data/graphics/profiles.json` (teljes) és `atmosphere.json` sémával; `tools/visual-metrics`; az SC-PAN-EDGE, SC-GHOST-200 és SC-NAN-SURFACE szcenárió; a kapuk sorai a `tools/gates.json`-ban; `game/docs/adr/0007-volumetric-fog.md`; új arany-képek; `game/evidence/W12/`.

**Átadott felületek:** képernyőtéri tükröződés, mélységmásolat puha részecskékhez, közös köd-függvény, köd-presetek, részecske-szorzó (W13); teljes lánc és sebesség-puffer (W14); köd-preset az arculat-leíróhoz (W15, W16); profil-lista, felhasználói render-skála, mozgáselmosás-beállítás, javaslat-esemény (W17); profilok, költségarány-tábla, skála-idősor (W19); mélységélesség és az eltolás-sorozat halmozott mintavételezéshez (W20); mérőszámok és a szabályozó modellje (U04).

**Kész, ha:**

- [ ] a T-W12-01…11 lezárva, bizonyítékkal;
- [ ] W12-G2, W12-G6, valamint a QG-STAB-02, a QG-STAB-04, a W12-G3 és a W12-G4 CI-része **PASS**;
- [ ] QG-PERF-01, QG-VIS-02, W12-G1, W12-G5, valamint a QG-STAB-02, a QG-STAB-04, a W12-G3 és a W12-G4 D-REF ismétlése PASS a tulaj D-REF, D-MIN és M-REF mérésével, vagy dokumentáltan NOT RUN és a sprint HOLD;
- [ ] ADR-007 eldöntve, a mért költséggel; a T-W12-03 kísérletének ítélete az audit 4.1 pontjához jelezve;
- [ ] a 9. fejezet listája kipipálva, az `npm run gate -- all --sprint W12` kimenete csatolva;
- [ ] a `plans/README.md` állapottáblája frissítve.

## 12. Függelék

### 12.1. Típusvázlatok

```ts
interface GraphicsProfile {
  readonly id: string;                     // validált azonosító, nem zárt felsorolás
  readonly pixelBudget: number;            // képpont (W03 4.4)
  readonly targetFps: 30 | 60;
  readonly baseRenderScale: number;        // (0, 1]
  readonly dynResMin: number;              // az alap hányada: 0,7, mobilon 0,6
  readonly shadows: CascadeConfig;         // W11
  readonly prepass: boolean;
  readonly ao: 'gtao' | 'lite' | 'off';    // 'off' = csak előre sütött
  readonly ssrSteps: 0 | 16 | 32;          // 0 = nincs, a szonda marad
  readonly aa: 'taa' | 'smaa' | 'msaa4';   // 'taa' csak prepass mellett, 'msaa4' csak nélküle
  readonly bloomLevels: number;
  readonly motionBlurSamples: number;      // 0 = a lépés nincs a gráfban
  readonly cloudLayer: boolean;
  readonly sunShafts: boolean;
  readonly particleBudgetScale: number;
  readonly lodBias: number;
  readonly maxTextureSize: 1024 | 2048 | 4096;
  readonly anisotropy: number;
}

interface LoadSample {                     // egy 0,5 s-os ablak
  readonly gpuP75Ms: number | null;        // null = nincs időmérő
  readonly slippedRatio: number;           // köz > 1,2 × célperiódus
  readonly mainThreadP75Ms: number;
}

interface DynResState {
  readonly scale: number;
  readonly lastDirection: -1 | 0 | 1;
  readonly reversalTimesSec: readonly number[];   // az utolsó 30 s
  readonly raiseBlockedUntilSec: number;
  readonly calmSinceSec: number;           // időmérő nélküli próbához
  readonly lastRaiseSec: number;           // sikertelen próba felismeréséhez (2 s)
  readonly atMinSinceSec: number | null;
  readonly suggestionSent: boolean;
}

/** Tiszta függvény: ablakonként egy döntés; az idő szimulált órából is jöhet. */
function stepDynRes(state: DynResState, sample: LoadSample, targetMs: number, nowSec: number,
                    limits: { readonly min: number; readonly max: number }):
                    { readonly state: DynResState; readonly suggestLowerProfile: boolean };

interface FogPreset { readonly sigma0PerM: number; readonly scaleHeightM: number; }

interface VisualMetrics { edgeFlickerRatio: number; edgeSharpnessRatio: number; ghostTrailPx: number; }
```

### 12.2. A terhelés-szabályozás összevetése

| | Legacy | Új |
|---|---|---|
| Mit állít | képpontarány, bloom, tükröződés, árnyék, „hővédelem" — több, egymásra ható létra | kizárólag a render-skálát |
| Visszaáll-e | az asztali létra igen; a mobil a 25-ös sapkát elérve 60 Hz-en a 22-esen ragad; a „hővédelem" felbontás-csökkentése soha | igen, hiszterézissel |
| Mit lát a felhasználó | fokozatosan eltűnő effekteket, magyarázat nélkül | állandó funkciókészletet; tartós túlterhelésnél javaslatot |
| Hat-e a játékmenetre | igen: a sapka 20 FPS-re visz, ahol a képkockánként legfeljebb három lépés már semmilyen elmaradást nem pótol (lassuló szimuláció) | nem |

### 12.3. A legacy megfelelői

| Legacy megoldás | Új megoldás |
|---|---|
| a többmintás élsimítás fixen nullázva, a lánc végén FXAA | időbeli élsimítás, tartalékokkal, regressziós teszttel a bloomra |
| környezeti takarás URL-kapcsolóval | profil szerinti takarás, gráf-validációval |
| bloom szövegcserés shaderrel | saját, energiaőrző lánc |
| élsimítás + színkorrekció + csillogás egy lépésben | külön, önállóan tesztelt lépések |
| két degradációs létra és a rájuk épülő „hővédelem" | egyetlen dinamikus felbontás-szabályozó |
| mobilon csonk lánc | saját mobil profil költségvetéssel |
| 8–28 láthatatlan felhő-objektum | egyetlen felhőréteg, ahol a profil kéri; máshol nem jön létre |

### 12.4. Számpéldák a szabályozóhoz

Terhelésmodell az egységteszthez: `GPU-idő = L · (0,2 + 0,8 · skála²)`, zaj nélkül; célérték 14,5 ms, kiinduló skála 1,0, tíz másodpercig `L` = 10 ms, utána ugrás.

| `L` (ms, 100%-on) | Beállt skála | GPU-idő | Beállás |
|---|---|---|---|
| 12 | 1,00 | 12,0 ms | nincs lépés |
| 16 | 0,93 | 14,3 ms | 2,0 s |
| 18 | 0,87 | 14,5 ms | 2,0 s |
| 20 | 0,81 | 14,5 ms | 2,5 s |
| 22 | 0,75 | 14,3 ms | 3,5 s |
| 35 | 0,70 (minimum) | 20,7 ms | a cél nem érhető el; javaslat 20 s-mal a minimum elérése után |

3%-os ablakzajjal (80 seed, 8–23 ms álló terhelés) a legrosszabb eset 30 s alatt két irányváltás és 3 százalékpont terjedelem; a sávon belül elérhető ugrások leglassabb beállása 4,0 s (70–100%), illetve 5,0 s (60–100%). A W12-G3 küszöbei (≤ 3; ≤ 5 százalékpont; ≤ 6 s) ehhez képest hagynak tartalékot.

### 12.5. A W12-G1 küszöbeinek alapja

Egydimenziós modell (véletlen sávminta 0,6–20 képpontos sávokkal, 8 elemű eltolás-sorozat, 0,1-es új képkocka-súly, 3 képpontos szomszédság-korlátozás, 60 kiértékelt képkocka): az él-villódzás arány a három svenk-sebességen 0,17–0,41, az élesség-arány (2–20 képpontos sávokon, élesítés nélkül) 0,84–1,0, egy 5 képpontos elmosásé 0,42–0,46. A ≤ 0,5 és a ≥ 0,7 tehát teljesíthető, és mindkettő megbuktat egy hibás megoldást: az első az élsimítás nélkülit (1,0), a második az elmosót. A valódi jeleneten mért érték a bizonyítékban; a küszöb lazítása ADR-köteles.
