# W07 — Bemenet és vezethetőségi profilok, segédek, A/B telemetria

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | Web |
| Előfeltétel | W06 (járműmodell és manőver-tesztpad); W02 (parancssor, telemetria) |
| Érintett könyvtárak | `game/src/game/input-devices/**` (eszközréteg, DOM-függő), `game/src/sim/input/**` (profilok), `game/src/sim/assist/**` (segédek), `game/data/input-profiles/**`, `game/tests/**`, `game/tools/ab-report/**` |
| Tiltott területek | a legacy; a `sim/vehicle` és `sim/tire` módosítása (a fizikai mag érintetlen marad) |
| Kapcsolódó hibák | DEF-012, DEF-013, DEF-015 |
| Kapcsolódó kapuk | QG-HAND-01, QG-HAND-04; sprintkapuk: W07-G1…G6 |
| Átvett elemek | a legacy digitális profil felfutási/elengedési arányai kiinduló értékként; a kézikönyv 3–5. fejezetének próbái |
| Közös szabályok | `plans/KOZOS_ALAP.md`, `plans/SPRINT_TERKEP.md` W07 szakasza |

## 1. Cél és eredmény

**Cél:** minden eszközön kiszámítható, mérhetően jó irányítás. A játékos szándéka egyetlen, átlátható profilrétegen megy át; a segédek külön, kikapcsolható rétegben ülnek; a fizikai mag semmit nem tud arról, milyen eszközzel vezetnek.

**Mérhető eredmények:**

1. A billentyű-éltől az első szimulációs válaszig legfeljebb egy szimulációs lépés és egy képkocka telik el (QG-HAND-04).
2. A szkriptelt próbák (koppintás, lépcső, irányváltás, hosszú fék, gáz+fék) eredménye 30, 60 és 144 FPS megjelenítésnél tickre azonos.
3. Analóg lépcsős kormányparancsra a GT3 yaw-rátája 80–180 ms alatt éri el a végérték 63%-át (QG-HAND-01); billentyűvel a teljes lánc 120–260 ms.
4. Egy 80 ms-os koppintás soha nem vész el, és nem „ragad be".
5. A segédek hatása mérve van: a blokkolásgátló nem rontja a fékutat 5%-nál jobban a legjobb modulált fékezéshez képest, a kipörgésgátló és a stabilitás-segéd bizonyíthatóan csökkenti a kipörgést és a túllövést.
6. A tulaj A–B–B–A vezetési próbája billentyűvel és kontrollerrel legalább „vállalható" (2-es) vezethetőségi pontot ad.

**Nem cél:** az újrakiosztás és a beállítások felülete (W17 — itt az adatmodell készül el); erő-visszacsatolás kormányra (a webes korlátokat a 4.4 pont rögzíti).

## 2. Kiinduló állapot

A legacy irányítása azért rossz, mert a jel **hat egymásra rakott fokozaton** megy át, és a kód maga veszi el a kormányt a játékostól (DEF-012, DEF-013):

1. Eszköz-választás nagyság szerint: [index.html:39460] `const _cand=[[input.padSteer,2,.12],[touch.steer,1,.05],[input.left-input.right,0,0]]`.
2. Holtzóna és görbe: [index.html:39474] `Math.pow((Math.abs(steerIn)-dz)/(1-dz),1.35); // finom közép, teljes végkitérés`.
3. 80 ms-os aluláteresztő a billentyűjelre: [index.html:39483] `(steerIn-(p._ref10Steer||0))*(1-Math.exp(-dt/.08));steerIn=p._ref10Steer;`.
4. Tapadásból számolt kormánylimit: [index.html:39480] `const _baseLimit=THREE.MathUtils.clamp(over*capYaw*_circle/Math.max(yawPerSteer,1e-6),.06,1);`, ahol a megengedett túllépés 2–8%: [index.html:39477] `const over=cfg.assist===0?1.35:_P0DRIVE?(cfg.assist===2?1.02:1.08)`.
5. Rátakorlát: [index.html:39488] `p.steer+=THREE.MathUtils.clamp(target-p.steer,-rate*dt,rate*dt);`.
6. Yaw-aluláteresztő: [index.html:39540] `p._yawSm+=(_yawT-p._yawSm)*(1-Math.exp(-dt/(_REF10DRIVE&&_P0DRIVE?.055:_P0DRIVE?.045:.07)));`.

Erre jön a kamera 190–250 ms-os késése ([index.html:41482] `dampF(P0STEER?5.2-speed01*1.2:3.4-speed01*1.3,dt); // P0: tau ~190-250 ms`). További hibák:

- A bemenet képkockánként egyszer, fali órával mintavételez: [index.html:39236] `const now=performance.now(),pdt=Math.min((now-_pollT)/1000,.05);_pollT=now;` — a rámpa a képkockasebességtől függ (DEF-015).
- Három profil van definiálva, de mindig a digitális fut: [index.html:39252] `const _prof=APEX_INPUT_PROFILES.digital;`.
- Az alap segédszintet egy kill-switch dönti el: [index.html:4901] `brakeBias:56,assist:_P0DRIVE?2:1,glb:null`.

**Tanulság:** a „szűrési csapda" (a kézikönyv 3.1 pontja): ha több réteg tompít, a késleltetések összeadódnak, és egyik sem látszik a naplóban. Az új láncban **egy** profilréteg van, a többi késés fizikai (kormánymű, gumi-relaxáció) és külön mérhető.

## 3. Hatókör

**Benne van:** eszközréteg (billentyű, kontroller, kormány, érintő) tick-bélyegzéssel; profilréteg eszközönként; segédréteg (blokkolásgátló, kipörgésgátló, stabilitás, kormánysegéd, automata váltó); szabályok (semleges, elsőbbség, fókuszvesztés, lecsatlakozás, rajtzár); telemetria-csatornák; szkriptelt próbák és A/B jelentés; késleltetés-mérés; újrakiosztás adatmodellje; alapértelmezett profilok és hangolásuk.

**Nincs benne:** beállítás-képernyők (W17); a rajtzár szabályának versenybírói oldala (W09 — itt a `driveEnabled` bemenet készül el).

## 4. Műszaki specifikáció

### 4.1. A jelút rétegei

```
eszköz → nyers minta → [profil] → vezetői parancs → [segédek] → járműparancs → fizika (W06)
```

Minden nyíl külön telemetria-csatorna. Hiba keresésekor az első kérdés mindig: melyik rétegben tér el a jel az elvárttól?

| Réteg | Hely | Determinisztikus? | Mit tud |
|---|---|---|---|
| Eszköz | `game/input-devices` | nem (valós idejű események) | DOM-események, kontroller-lekérdezés |
| Tick-bélyegzés | `game/input-devices` → parancssor (W02) | a bélyegzés után igen | a nyers mintát szimulációs lépéshez rendeli |
| Profil | `sim/input` | igen | eszközfüggő leképezés szimulációs időben |
| Segéd | `sim/assist` | igen | a parancsot a járműállapot alapján módosítja |
| Fizika | `sim/vehicle` | igen | nem ismeri az eszközt és a segédet |

### 4.2. Eszközréteg és tick-bélyegzés

- **Billentyű:** fizikai billentyűkód szerint (kiosztásfüggetlen); az ismétlődő lenyomás-események figyelmen kívül maradnak.
- **Kontroller:** lekérdezés képkockánként; szabványos kiosztás; nem szabványos eszköznél kézi hozzárendelés.
- **Kormány:** a kontroller-interfészen át tengelyekként; kalibráció szükséges (4.4).
- **Érintő:** mutató-események; többujjas kezelés azonosítóval.
- **Bélyegzés:** a képkocka elején az addig beérkezett események a képkocka szimulációs lépéseire kerülnek az esemény időbélyege szerint arányosan. **Él-megőrzés:** egy lenyomás–felengedés pár akkor is legalább egy lépésnyi impulzust ad, ha két képkocka között zajlott le — rövid koppintás nem vész el.
- A bélyegzett minták a parancsnaplóba kerülnek (W02), így a vezetés visszajátszható és a próbák reprodukálhatók.

### 4.3. Profilréteg — billentyű (digitális)

A billentyű 0 vagy 1 értéket ad; a profil ebből szimulációs időben képez parancsot.

| Paraméter | Alapérték | Megjegyzés |
|---|---|---|
| Kormány felfutása teljes kitérésig | 0,22 s | lineáris ráta: `Δ = ráta · dt` |
| Kormány elengedése középre | 0,16 s | |
| Ellenirány: áthaladás nullán | 0,12 s a nulláig, onnan a felfutási ráta | a nullátmenet a naplóban látszik |
| Sebességfüggő kormánytartomány | 60 km/h alatt 100%, 250 km/h-nál 35%, köztük görbe | **explicit segéd**, kikapcsolható; nem függ tapadás-becsléstől |
| Gáz felfutása / elengedése | 0,20 s / 0,10 s | |
| Fék felfutása / elengedése | 0,12 s / 0,08 s | |
| Mindkét irány lenyomva | semleges | |
| Gáz és fék együtt | a fék élvez elsőbbséget, a gáz 0 | beállítható |

A sebességfüggő tartomány a legacy tapadás-alapú levágásától lényegesen különbözik: itt a játékos a tapadási határt **túllépheti** (a kocsi megcsúszik, alul- vagy túlkormányoz), a tartomány csak a billentyű durvaságát ellensúlyozza nagy sebességnél, és a beállításokban látható, állítható érték.

### 4.4. Profilréteg — kontroller, kormány, érintő

**Kontroller:** kar-holtzóna (belső 0,08, külső 0,97) és válaszgörbe: `ki = előjel(x) · ((|x| − d)/(1 − d))^p`, alapérték `p = 1,6`; ravaszok holtzónája 0,02, lineáris; simítás alapból nincs. Rezgés-visszajelzés rázókőre, blokkolásra, kipörgésre, ahol a böngésző támogatja.

**Kormány:** kalibrációs adatok tengelyenként (közép, minimum, maximum); az eszköz forgástartományának leképezése a jármű kormányáttételére lineárisan; pedálok kalibrációval és választható görbével; kuplung és H-váltó csak akkor „támogatott", ha fizikai eszközzel teszteltük. **Erő-visszacsatolás:** a webes kontroller-interfész csak rezgést ad, valódi nyomaték-visszacsatolást nem — ezt a dokumentáció és a beállítások őszintén közlik; a kormánynyomaték jele (a gumimodell visszatérítő nyomatéka) ki van vezetve a jövőbeli támogatáshoz. Fizikai eszköz nélkül a kormány-kapuk státusza **NOT RUN**.

**Érintő:** kormányzás bal oldali csúszkával (választhatóan döntéssel), analóg pedálok függőleges húzással, választható automata gáz. A gombok mérete és elrendezése a W17-ben; itt a leképezés és a holtzónák.

Minden profil adat (`data/input-profiles/<eszköz>.json`), sémával validálva, mértékegységgel.

### 4.5. Segédréteg

Minden segéd a vezetői parancsot és a járműállapotot kapja, járműparancsot ad, külön kapcsolható, és a beavatkozását telemetria-csatornán és HUD-jelzésen (W17) mutatja.

| Segéd | Működés | Szintek |
|---|---|---|
| Blokkolásgátló | kerekenként a relaxált csúszási arányt a csúcs körüli ablakban tartja a fékezőnyomaték csökkentésével | ki / alacsony / magas |
| Kipörgésgátló | a hajtott kerekek csúszási arányát korlátozza a gáz visszavételével; arányos–integráló szabályozó telítésvédelemmel | ki / alacsony / magas |
| Stabilitás | a mért yaw-rátát egy referencia-modellhez (`ψ' = v·δ / (L + K·v²)`) hasonlítja; eltérésnél kerekenkénti fék és gázelvétel | ki / alacsony / magas |
| Kormánysegéd (billentyű) | sebességfüggő tartomány; választható ellenkormány-segéd nagy úszási szögnél | 0 / 1 / 2 |
| Automata váltó és kuplung | fel- és visszaváltás fordulat és terhelés szerint | be / ki |
| Fékezési segéd | alapból ki | be / ki |

Előre beállított csomagok: „Könnyű", „Normál", „Profi"; az alapértelmezés eszközfüggő (billentyű: Normál, kormány: Profi mínusz blokkolásgátló alacsonyon). **A segédek nem adnak rejtett tapadást**, és nem módosítják a fizikai paramétereket.

### 4.6. Szabályok

- Fókuszvesztés, lapváltás: minden parancs semleges, `Racing` állapotban szünet-kérés (W02).
- Eszköz lecsatlakozása: semleges parancs, szünet és üzenet; visszacsatlakozáskor megerősítés.
- **Rajtzár:** a visszaszámlálás alatt a gáz pörgeti a motort, de hajtónyomaték csak a versenybíró `LIGHTS_OUT` eseménye után jut a kerekekre (`driveEnabled`); korai indulási kísérlet eseményt ad (W09).
- Több eszköz egyszerre: az utoljára használt eszköz az aktív; váltás csak semleges állásban.

### 4.7. Telemetria, próbák, A/B jelentés

**Csatornák** (a kézikönyv 5. fejezete szerint): bemeneti eseménysor — tick, forrás, nyers érték, művelet, él; mintasor — nyers kormány, profil utáni, segéd utáni, kerékszög (fok), gáz és fék három szinten, sebesség, yaw-ráta (fok/s), oldalgyorsulás, csúszási szögek, segéd-beavatkozások.

**Szkriptelt próbák** a teljes láncon (szimulált eszköz → profil → segéd → fizika), GT3-mal a mérőpályán:

| Jel | Próba | Mit mér |
|---|---|---|
| P-TAP80 | 80 ms kormánykoppintás 120 km/h-nál | yaw-csúcs, oldalelmozdulás 1 s múlva, visszatérés egyenesbe |
| P-STEP | tartós kormány 120 km/h-nál | yaw 63% és 90% ideje, túllövés |
| P-REV | bal–jobb gyors váltás | nullátmenet ideje, túllövés |
| P-BRAKE | hosszú fék 200 km/h-ról | fékút, stabilitás, blokkolás ideje |
| P-WS | gáz és fék együtt, majd elengedés minden sorrendben | nincs maradó gáz vagy fék |
| P-FOCUS | fókuszvesztés gázadás közben | semleges parancs a következő lépésben |
| P-FPS | a P-STEP és P-TAP80 30/60/144 FPS-nek megfelelő képkockaidőkkel | tickre azonos telemetria |

**A/B jelentés** (`tools/ab-report`): két profilváltozat próbáit egymás mellé teszi táblázatban és görbéken (három egymás fölötti görbe: jel, kerékszög/fékhatás, yaw és sebesség), és kiemeli a küszöböt sértő eltéréseket. Állítás csak mért mennyiséggel tehető („rövid impulzusnál 30%-kal kisebb a yaw-csúcs"), „simább" jellegű megállapítás nem elfogadható.

**Emberi A–B–B–A jegyzőkönyv:** ugyanaz a vezető, autó, pálya és körülmény; változatonként három érvényes kör; feljegyzendő a hibák oka, a korrigálhatóság, a bemelegedési idő. Az űrlap a `02_NULLA_REGRESSZIO_ES_QA_KAPUK.md` része.

### 4.8. Késleltetés-mérés

Mérőpontok: az esemény időbélyege → a tick, amelyben a parancs érvényesül → a tick, amelyben a járműállapot először változik (kerékszög a küszöb fölött) → a képkocka megjelenítési időbélyege. A harness 200 eseményre eloszlást ír. QG-HAND-04: az éltől az első szimulációs válaszig legfeljebb egy lépés és egy képkocka (60 FPS-nél ≤ 25 ms).

### 4.9. Újrakiosztás adatmodellje

Műveletek: kormány balra/jobbra, gáz, fék, kézifék, fel- és visszaváltás, DRS, hátranézés, kameraváltás, szünet, visszahelyezés. Hozzárendelés eszköztípusonként; ütközés-felismerés (egy billentyű két művelethez); alapértelmezések visszaállítása; a hozzárendelések a felhasználói beállítások részei (mentés: W20).

### 4.10. Költségvetés

Bemenet és segédek együtt ≤ 5 µs lépésenként autónként; allokáció nincs.

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. A `sim/vehicle` nem módosítható. A profil- és segédréteg szimulációs időben számol; fali óra csak az eszközrétegben lehet. Egyszerre egy réteget hangolj, és minden változtatást próbával igazolj.

**T-W07-01 — Eszközréteg és tick-bélyegzés**
Cél: 4.2. Lépések: billentyű, kontroller, érintő kezelése; bélyegzés arányosan; él-megőrzés; a parancsnapló táplálása. Elfogadás: egységteszt: 5 ms-os koppintás két képkocka között is legalább egy lépésnyi impulzust ad; ismétlődő lenyomás nem ad új élt.

**T-W07-02 — Profil-séma és billentyűprofil**
Cél: 4.3. Lépések: séma mértékegységekkel; ráta-alapú rámpák szimulációs időben; ellenirány nullátmenettel; sebességfüggő tartomány görbéje adatként; szabályok (két irány, gáz+fék). Elfogadás: a rámpa pontosan a megadott idő alatt éri el a célt 30/60/144 FPS-en; a nullátmenet a telemetriában látszik.

**T-W07-03 — Kontrollerprofil**
Cél: 4.4 első része. Lépések: holtzóna és görbe folytonos leképezése; ravaszok; rezgés-visszajelzés eseményekre; kalibrációs adatmodell. Elfogadás: a leképezés a holtzóna határán folytonos; szélső értékek (nem véges, tartományon kívüli) kezelve.

**T-W07-04 — Kormány- és érintőprofil**
Cél: 4.4 többi része. Lépések: kalibráció és tartomány-leképezés; pedálgörbék; az erő-visszacsatolás korlátjának dokumentálása és a nyomatékjel kivezetése; érintő-leképezés. Elfogadás: szimulált eszközzel a leképezés tesztelve; fizikai eszköz nélkül a kormány-kapuk NOT RUN státuszban, ezt a jelentés rögzíti.

**T-W07-05 — Blokkolásgátló és kipörgésgátló**
Cél: 4.5 első két sora. Lépések: szabályozók a relaxált csúszási arányra; telítésvédelem; szintek; beavatkozás-csatornák. Elfogadás: W07-G5 megfelelő részei.

**T-W07-06 — Stabilitás, kormánysegéd, automata váltó**
Cél: 4.5 többi része. Lépések: referencia-modell; kerekenkénti fékimpulzus; ellenkormány-segéd; váltási logika hiszterézissel. Elfogadás: az M-LIFT manőver túllövése magas szinten legalább 30%-kal kisebb, mint kikapcsolva; az automata váltó nem „vadászik" állandó sebességnél.

**T-W07-07 — Szabályok**
Cél: 4.6. Lépések: fókusz- és láthatóság-kezelés; lecsatlakozás; rajtzár-bemenet; aktív eszköz váltása. Elfogadás: P-WS és P-FOCUS; lecsatlakozás-teszt szimulált eszközzel.

**T-W07-08 — Telemetria, próbák, A/B jelentés**
Cél: 4.7. Lépések: csatornák; a hét próba szkriptje; jelentés-generátor táblákkal és görbékkel; küszöb-ellenőrzés. Elfogadás: `npm run test:sim -- probes` fut; a jelentés két mintaprofilra elkészül.

**T-W07-09 — Késleltetés-mérés**
Cél: 4.8. Lépések: mérőpontok; harness; eloszlás-jelentés. Elfogadás: QG-HAND-04 a tulaj D-REF gépén mérve (addig HOLD); CI-ben a lépésszintű rész (él → első szimulációs válasz ≤ 1 lépés) bizonyítva.

**T-W07-10 — Újrakiosztás adatmodellje és alapprofilok**
Cél: 4.9 és az alapértelmezett profilfájlok. Lépések: műveletlista; hozzárendelések; ütközés-felismerés; profilfájlok osztályonként, ha eltérnek. Elfogadás: egységtesztek az ütközésre és a visszaállításra.

**T-W07-11 — Hangolás és emberi próba előkészítése**
Cél: W07-G1, W07-G2 és a W07-G6 előfeltételei. Lépések: a próbák alapján a billentyű- és kontrollerprofil hangolása (egyszerre egy paraméter, A/B jelentéssel); a jegyzőkönyv és a futtatási útmutató a tulajnak. Tiltás: a fizikai paraméterek módosítása a profil hibájának elfedésére. Elfogadás: a próbák a sávokban; az útmutató alapján a tulaj 30 perc alatt elvégzi az A–B–B–A kört.

## 6. Kódminőségi elvárások

- A profil- és segédfüggvények tiszták: bemenet (minta, állapot, paraméter, lépésköz), kimenet (parancs, belső állapot); megjelenítő és DOM nélkül tesztelhetők.
- Egy profilban **egy** időbeli simítás lehet irányonként; második simító réteg hozzáadása review-n elutasítandó.
- A segédek nem írnak a járműállapotba és nem olvasnak tapadási „titkot": csak azt látják, amit egy valós jármű szenzora is adna (kerékfordulat, yaw-ráta, kormányszög, gyorsulások).
- Minden küszöb és ráta névvel, mértékegységgel, adatfájlban.
- Lefedettség a `sim/input` és `sim/assist` alatt ≥ 85% sor, ≥ 75% ág.

## 7. Tesztterv

**1. Statikus:** típus, lint, profil-sémák; a `sim/input` és `sim/assist` nem importál DOM-ot.

**2. Egységtesztek**
- Leképezések: nem véges bemenet, tartományon kívüli érték, előjel-szimmetria, holtzóna-határ folytonossága, a görbe monotonitása.
- Rámpák: a cél elérése pontosan a megadott idő alatt; elengedés; ellenirány nullán át; a tartomány-görbe interpolációja.
- Él-megőrzés és ismétlődés-szűrés.
- Szabályok: két irány, gáz+fék mindkét elsőbbségi beállítással, fókuszvesztés.
- Segédek: a blokkolásgátló a csúszási arányt az ablakban tartja szintetikus kerékmodellen; a kipörgésgátló integrálója nem telítődik; a stabilitás referencia-modellje egyenesben nullát ad.
- Újrakiosztás: ütközés, visszaállítás.

**3. Determinisztikus szcenáriók:** a 4.7 hét próbája; P-FPS hash-egyezés; a W06 manőverei segédekkel és nélkülük (a segéd nélküli eredmény nem változhat a W06 arany-jelentéséhez képest).

**4. Integráció:** szimulált eszköz → teljes lánc → jármű a mérőpályán; parancsnaplóból visszajátszva azonos eredmény.

**5. Böngészős füstteszt:** valódi billentyű-események a böngészőben → az autó elindul, kanyarodik, megáll; szimulált kontroller; fókuszvesztés.

**6. Képernyős és teljesítményteszt (D-REF):** késleltetés-eloszlás 200 eseményre billentyűvel és kontrollerrel.

**7. Kézi próba (a tulaj):** A–B–B–A jegyzőkönyv billentyűvel és kontrollerrel az oválon és a technikás hurkon, szárazon; változatonként három érvényes kör; a „Normál" és a „Profi" csomag összevetése.

## 8. QA-kapuk

**Belépési kapuk:** W06 kilépési kapui.

**Kilépési kapuk:**

| Kapu | Mérőszám | Küszöb | Mérés | Bizonyíték |
|---|---|---|---|---|
| QG-HAND-01 | analóg lépcsős kormány (kontroller teljes kitérés), GT3, 120 km/h | yaw 63% 80–180 ms alatt, túllövés ≤ 15% | P-STEP a teljes láncon | `evidence/W07/QG-HAND-01/` |
| QG-HAND-04 | él → első szimulációs válasz | ≤ 1 lépés + 1 képkocka | késleltetés-harness, D-REF | `evidence/W07/QG-HAND-04/` |
| W07-G1 | billentyűs lépcső, GT3, 120 km/h | yaw 63% 120–260 ms alatt, túllövés ≤ 15% | P-STEP billentyűprofillal | `evidence/W07/W07-G1/` |
| W07-G2 | 80 ms koppintás | az impulzus megjelenik; 1 s múlva az oldalelmozdulás 0,3–1,2 m, az irány ±0,5°-on belül visszatér | P-TAP80 | `evidence/W07/W07-G2/` |
| W07-G3 | képkockasebesség-függetlenség | P-FPS telemetriája tickre azonos | szcenárió | `evidence/W07/W07-G3/` |
| W07-G4 | szabályok | P-WS, P-FOCUS, lecsatlakozás: nincs maradó parancs | szcenárió + füstteszt | `evidence/W07/W07-G4/` |
| W07-G5 | segédek hatása | blokkolásgátló: fékút ≤ a legjobb modulált × 1,05, blokkolás ≤ 0,15 s; kipörgésgátló: nedves 0–100 a legjobb modulált 10%-án belül; stabilitás: túllövés −30% | manőverek | `evidence/W07/W07-G5/` |
| W07-G6 | emberi A–B–B–A próba | vezethetőségi pont ≥ 2 billentyűvel és kontrollerrel; nincs kizáró ok | a tulaj futtatja | `evidence/W07/human-ab/` |

A W07-G6 és a QG-HAND-04 képkocka-része a tulaj futtatásáig NOT RUN; a sprint ekkor HOLD.

## 9. Nulla-regresszió ellenőrzőlista

- [ ] W01–W06 kapui újrafuttatva PASS.
- [ ] A W06 arany manőver-jelentései **bitre változatlanok** (a fizikai mag nem módosult; a manőverek közvetlen parancsot használnak).
- [ ] Az SC-DET-01 és a kontrollpályák arany-hash-ei változatlanok.
- [ ] Új arany-referenciák: a hét próba telemetria-összesítője profilonként. Profilfájl változása viselkedésváltozás: külön PR, A/B jelentéssel.
- [ ] A `selftest:gates` bővült: fali óra a `sim/input` alatt; DOM-import a segédrétegben.
- [ ] A legacy tiltott útvonalai érintetlenek.

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| A billentyűprofil hangolása szubjektív vitává válik | elhúzódó sprint | döntés csak próba-adatból és A–B–B–A jegyzőkönyvből; a profil adatfájl, gyorsan cserélhető |
| A kontroller-interfész böngészőnként eltér | hibás tengelyek | szabványos kiosztás az alap; kézi hozzárendelés; a tesztelt eszközök listája a dokumentációban |
| Nincs valódi erő-visszacsatolás a weben | csalódás kormánnyal | őszinte közlés; a nyomatékjel kivezetve a jövőre; rezgés-visszajelzés |
| A segédek elfedik a fizikai modell hibáját | hamis jó érzet | a manőverek segéd nélkül is a W06 sávjaiban maradnak (regressziós pont) |
| A képkocka és a lépés közti arányos bélyegzés hibás | elcsúszó parancsok | egységtesztek ismert időbélyegekkel; a parancsnapló visszajátszása |
| A tulaj nem futtatja az emberi próbát | a vezethetőség nincs igazolva | a sprint HOLD-ban zár; a W09 belépési feltétele a W07-G6 |

**Visszaállás:** a profil- és segédréteg adatvezérelt; hibás hangolás a profilfájl visszaállításával azonnal visszavonható. A fizikai mag nem változik, ezért a W06 kapui nem sérülhetnek.

## 11. Leadandók és Definition of Done

**Leadandók:** eszközréteg; `sim/input` profilok és `sim/assist` segédek; profilfájlok sémával; próbák és A/B jelentés-generátor; késleltetés-harness; újrakiosztás adatmodellje; a tulajnak szóló vezetési jegyzőkönyv és útmutató; `evidence/W07/`.

**Kész, ha:**

- [ ] a T-W07-01…11 lezárva, bizonyítékkal;
- [ ] QG-HAND-01, W07-G1…G5 **PASS**;
- [ ] QG-HAND-04 és W07-G6 PASS a tulaj mérésével, vagy dokumentáltan NOT RUN és a sprint HOLD;
- [ ] a 9. fejezet listája kipipálva;
- [ ] a `plans/README.md` állapottáblája frissítve.

## 12. Függelék

### 12.1. Típusvázlatok

```ts
interface RawInputSample {
  readonly tick: number;                 // a bélyegzés eredménye
  readonly device: 'keyboard' | 'gamepad' | 'wheel' | 'touch';
  readonly action: InputAction;
  readonly value: number;                // nyers: 0/1 vagy −1…1
  readonly edge: 'down' | 'up' | 'none';
}

interface DriverCommand {               // a profil kimenete
  steer: number; throttle: number; brake: number; handbrake: number;
  gearRequest: -1 | 0 | 1; drs: boolean;
}

interface InputProfile {
  step(samples: readonly RawInputSample[], speedMps: number,
       stepDtSec: number, out: DriverCommand): void;
}

interface Assist {
  readonly id: 'abs' | 'tc' | 'esc' | 'steerHelp' | 'autoGear';
  apply(cmd: DriverCommand, sensors: VehicleSensors, stepDtSec: number,
        out: VehicleCommand): void;
}
```

### 12.2. A késleltetések számvetése (billentyű, GT3, 120 km/h)

| Forrás | Nagyságrend | Hol mérhető |
|---|---|---|
| Esemény → szimulációs lépés | ≤ 8,3 ms + a képkocka maradéka | QG-HAND-04 |
| Profil-rámpa a sebességfüggő tartományig | kb. 0,13 s (0,22 s × 60%) | `steer_profile` csatorna |
| Kormánymű | 30 ms időállandó | `wheel_angle_deg` |
| Gumi-relaxáció | `σ/v` ≈ 0,4 m / 33 m/s ≈ 12 ms | csúszási szög |
| Jármű yaw-tehetetlensége | 60–100 ms | `yaw_deg_s` |

A rétegek külön láthatók; ha a válasz lassú, a naplóból megmondható, melyik réteg a felelős — ez a különbség a legacy hat, egymásba olvadó fokozatához képest.

### 12.3. A legacy megfelelői

| Legacy megoldás | Új megoldás |
|---|---|
| hat egymásra rakott fokozat | egy profilréteg + fizikai késések |
| tapadás-alapú kormánylevágás | explicit, állítható sebességfüggő tartomány; a határ túlléphető |
| fali órás rámpa képkockánként | ráta szimulációs időben, lépésenként |
| mindig a digitális profil | eszközönkénti profil adatfájlból |
| segédszint kill-switchből | segédcsomagok a beállításokban, beavatkozás-kijelzéssel |
