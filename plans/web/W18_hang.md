# W18 — Hang: minta-alapú motorhang, rétegzett hangkép, térbeliség, szinkron a szimulációval

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | Web |
| Előfeltétel | W06 (járműállapot, ütközés-események), W09 (versenybíró eseményei), W04 (manifest, betöltő); adatforrásként: W10 (box), W13 (eső, permet), W16 (pálya-arculat), W17 (hangerő-beállítások) |
| Érintett könyvtárak | `game/src/audio/**`, `game/assets-src/audio/**`, `game/data/audio/**`, `game/tools/audio-build/**`, `game/tests/unit/**`, `game/tests/audio/**` |
| Tiltott területek | a legacy; a `sim/**` (a hang csak olvas); licenc nélküli hangminta; hangerő-paraméter ugrásszerű írása lejátszás közben |
| Kapcsolódó hibák | DEF-041 (szintetizált motorhang, képkockánkénti hangfrissítés), DEF-030 (felszabadítás nélküli erőforrások) |
| Kapcsolódó kapuk | QG-AUDIO-01, QG-LEGAL-01, QG-STAB-01; sprintkapuk: W18-G1…G7 |
| Átvett elemek | a legacy hangmotor busz- és kompresszor-gondolata, a kameramód szerinti szűrés ötlete; kód és szintézis nem |
| Közös szabályok | `plans/KOZOS_ALAP.md` (3.1: Web Audio, minta-alapú motorhang, buszok, limiter), `plans/SPRINT_TERKEP.md` W18 szakasza |

## 1. Cél és eredmény

**Cél:** **információt adó**, rétegzett hangkép. A motorhangból hallani a fordulatot és a terhelést, a gumiból a tapadási határt, a környezetből a sebességet és az időjárást — és mindez pontosan akkor szól, amikor a szimulációban történik.

**Mérhető eredmények:**

1. Nincs kattanás és torzítás: egy 60 másodperces szkriptelt futam gépi (nem valós idejű) kirenderelésén a csúcsszint ≤ −1 dBFS, a jel véges, és nincs szakadás (W18-G1).
2. A motorhang hangmagassága a fordulattal folytonosan és monoton változik; a rétegek határán nincs 3%-nál nagyobb ugrás (W18-G2).
3. A szimulációs események (váltás, ütközés, rajtlámpa) hangja az esemény idejétől legfeljebb egy hangfeldolgozási egységnyire (128 minta, kb. 2,7 ms) tér el (W18-G3).
4. Az egyszerre szóló valódi hangforrások száma a kereten belül marad (asztali 48, mobil 32), és tíz perc után sincs csomópont-növekmény (W18-G4).
5. A hang a böngésző automatikus lejátszási szabályai mellett is kiszámíthatóan indul, és lapváltáskor, szünetnél kattanás nélkül áll meg és indul újra (W18-G5).
6. Minden hangmintához terjesztést engedő licenc-bejegyzés tartozik (QG-LEGAL-01).

**Nem cél:** zene (külön döntés, ADR-rel); beszédhangú mérnök-rádió felvételei (a rádió-busz és a feliratozott üzenetek elkészülnek, hangfelvétel nélkül); erő-visszacsatolás.

## 2. Kiinduló állapot

- **A motorhang öt oszcillátor összege,** minta nélkül: [index.html:38912] `const types = ["sine", "sawtooth", "sawtooth", "square", "sawtooth"];` és [index.html:38914] `for (let i = 0; i < 5; i++) {`. A fájlban egyetlen hangminta-dekódolás sincs (a `decodeAudioData` hívások száma 0) — a teljes hangkép szintézis (DEF-041).
- **Az ellenfelek egyetlen közös fűrészjel:** [index.html:38966] `S.oppOsc = C.createOscillator(); S.oppOsc.type = "sawtooth"; S.oppOsc.frequency.value = 120;`.
- **A hangfrissítés a játékos fizikai lépéséből hívódik,** minden lépésben beállítva az osztályt, a kamerát és az időjárást is: [index.html:39797] `AudioSys.setClass&&AudioSys.setClass(cfg.car);AudioSys.setCamera&&AudioSys.setCamera(camMode);`.
- **A rajt alatt a motorhang nem a motor állapotát, hanem a gázpedált követi:** [index.html:44582] `if(player)AudioSys.update(.35+input.gas*.55,input.gas,0,true);`.
- **Ami jó és átvehető gondolat:** a főkimenetre tett kompresszor ([index.html:38883] `S.comp = C.createDynamicsCompressor();`) és a kameramód szerinti hangszín.

**Tanulság:** a szintetizált motorhang soha nem lesz hiteles egy versenyautó hangjaként, és nem ad információt a terhelésről. A hangnak a szimuláció **állapotát** kell követnie (fordulat, nyomaték, csúszás), nem a bemenetet, és a megjelenítéstől független ütemben kell frissülnie.

## 3. Hatókör

**Benne van:** hangmotor-mag (kontextus, buszok, limiter, paraméter-rámpák); minta-csővezeték és betöltés; hangforrás-kezelő (prioritás, virtualizálás, térbeliség, hallgató); motorhang osztályonként; ellenfelek és Doppler; gumi és felület; szél, eső, környezet, közönség; ütközés, alváz, box, rajtjelek; UI-hangok és rádió-busz; szinkron és életciklus; gépi kirenderelés tesztekhez; források és licencek.

**Nincs benne:** zene; hangfelvételek készítése (beszerzési feladat — a 4.11 írja le); a beállítások felülete (W17).

## 4. Műszaki specifikáció

### 4.1. Architektúra

```
pillanatkép (interpolált) + események (tickkel) ──► audio/bind ──► hangrendszerek ──► hangforrás-kezelő ──► buszok ──► limiter ──► kimenet
```

- A hang a `render`-hez hasonlóan **csak olvas**; a szimulációba nem ír, a hash-t nem befolyásolja.
- **Vezérlési ütem:** a hangrendszerek legfeljebb 60 Hz-en frissítik a paramétereket; minden hangerő-, szűrő- és sebességváltozás **rámpával** történik (5–30 ms időállandó) — közvetlen, ugrásszerű értékírás lejátszás közben nincs. Ezt a burok felülete kényszeríti ki: csak `rampTo` jellegű művelet létezik.
- **Események ütemezése:** az egyszeri hangok a hangkontextus órájához képest 20–40 ms előretartással indulnak, mintapontosan (4.9).
- **ADR-011:** a motorhang alapmegoldása rétegzett hurkok átúsztatása; szemcsés (granuláris) szintézis külön hangfeldolgozó szálon csak akkor, ha a mért minőség indokolja és a költség belefér.

### 4.2. Buszok és hangerő-szerkezet

| Busz | Tartalom | Megjegyzés |
|---|---|---|
| `engine_player` | a játékos motorja, váltó, kipufogó | soha nem némul el más javára |
| `engine_others` | az ellenfelek motorjai | távolság és prioritás szerint |
| `tyres` | gördülés, csúszás, blokkolás, rázókő | a tapadási határ jelzése |
| `environment` | szél, eső, közönség, pálya-alaphang | kameramód szerint szűrve |
| `impacts` | ütközés, súrlódás, alváz-leérés | — |
| `pit` | kerékcsere, emelő, tankolás, korlátozó | — |
| `ui` | menü- és jelzőhangok, rajtjelek | nem térbeli |
| `radio` | versenyirányítás-jelzések | megszólaláskor a motor-buszokat 3–4 dB-lel halkítja |

- **Főkimenet:** a buszok összege tartalékkal készül (a tervezett csúcs a limiter előtt −6 dBFS); utána limiter −1 dBFS küszöbbel. A limiter az idő 95%-ában legfeljebb 3 dB-t fog — ha többet, a keverés túl hangos, és a buszszinteket kell csökkenteni, nem a limitert terhelni.
- **Kameramód:** belső nézetben a külső hangok aluláteresztő szűrőt kapnak, a váltó- és hajtáslánc-hang erősebb; külső nézetben a kipufogó dominál.
- **Felhasználói hangerők** (W17): fő, motor, effektek, környezet, UI — a megfelelő buszok erősítésére képezve.

### 4.3. Motorhang

- **Mintakészlet osztályonként:** fordulat-rétegek kb. 1000 fordulatonként (pl. nyolc réteg 1500–8500 között), rétegenként **terhelt** (gázon) és **terheletlen** (motorféken) hurok; belső és külső hangkép (két készlet, vagy alacsony profilon egy készlet szűrővel).
- **Lejátszás:** az aktuális fordulat két szomszédos rétege szól, egyenlő teljesítményű átúsztatással; a rétegek lejátszási sebessége a fordulat és a réteg névleges fordulatának aránya (szomszédos rétegek között legfeljebb kb. ±19%, hogy a hangszín ne torzuljon); a terhelt és terheletlen készlet között a motor nyomatéka (terhelése) szerinti átúsztatás.
- **Bemenet a szimulációból:** motorfordulat (interpolált), gázállás, nyomaték/terhelés, fokozat, kuplung, leszabályozás jelzője; váltás-események tickkel.
- **Simítás:** a fordulat-paraméter időállandója ≤ 15 ms; lépcsőzés nem hallható.
- **Kiegészítők:** leszabályozás „dadogása"; visszadurrogás motorféken (esemény); váltáskori nyomatékmegszakítás és koppanás; hajtáslánc-vinnyogás a sebességgel; a hypercar hibrid-hangja; alapjárat és indítás.
- **A rajt alatt** a hang a motor tényleges fordulatát követi (a rajtzár alatt a motor pörgethető — W07), nem a pedált.

### 4.4. Ellenfelek és Doppler

Csökkentett készlet (csak külső hangkép, négy fordulat-réteg); legfeljebb hat ellenfél-motor szól valódi forrásként, a többi virtuális (4.8). **Doppler:** a hangmagasság a hallgató és a forrás közti sugárirányú relatív sebességből, 0,7–1,4 közötti szorzóra korlátozva; a váltás sima (nincs ugrás a virtuális és valódi állapot közti átmenetkor).

### 4.5. Gumi és felület — a tapadási határ hangja

- **Gördülés:** felületenkénti hurok (aszfalt, rázókő, fű, kavics, vizes aszfalt), hangerő és hangmagasság a sebességgel.
- **Csúszás:** a csúszási szögből és arányból, a kerékterheléssel súlyozva. **Információs szabály:** a csúszáshang a csúcstapadáshoz tartozó csúszás kb. 80%-ánál kezdődik, és a csúszással **monoton** erősödik — a játékos a határt *előbb* hallja, mint ahogy az autó elindul. A leképezés görbéje adat, a monotonitását teszt ellenőrzi.
- **Blokkolás és kipörgés:** külön hangszín; a blokkolásgátló beavatkozása hallható.
- **Rázókő:** a bordák távolságából és a keréksebességből számolt ütemű zúgás.
- **Nedves pálya:** a vízmélységgel és sebességgel arányos sziszegés és fröccsenés (W13); vízen futáskor megváltozó hangszín.

### 4.6. Szél, eső, környezet

- **Szél:** a sebesség négyzetével; nyitott pilótafülkénél erősebb.
- **Eső:** az intenzitás szerint a karosszérián és a szélvédőn; ablaktörlő (W13, W14).
- **Közönség:** a lelátók közelében elhelyezett térbeli források; rajtnál és célba érésnél erősödik.
- **Pálya-alaphang:** a pálya arculat-csomagjából (W16): kikötő, sivatagi szél, tengerpart.
- **Fedett szakasz:** aluljáróban és híd alatt a motorhang visszaverődése (rövid zengés vagy szűrő) — a fedettség-adatból (W13, W16).

### 4.7. Ütközés, box, rajtjelek, UI

- **Ütközés:** a W06 eseményeinek impulzusa szerint válogatott és skálázott minták (autó–autó, fal, alváz-leérés); falon csúszáskor súrlódó hurok.
- **Box:** légkulcs, emelő, tankolás, a sebességkorlátozó jelzése (W10 állapotgépe szerint).
- **Rajtjelek:** a lámpák felgyulladásának és kialvásának hangja a versenybíró ütemezéséből — a lámpákkal mintapontosan együtt.
- **UI:** navigáció, megerősítés, vissza, hiba; rövid, nem térbeli hangok.

### 4.8. Hangforrás-kezelő

- **Keret:** egyszerre legfeljebb 48 valódi forrás asztali gépen, 32 mobilon.
- **Prioritás:** (1) a játékos motorja — soha nem vehető el; (2) UI, rádió, rajtjelek; (3) a játékos gumijai és ütközései; (4) a legközelebbi ellenfelek motorjai; (5) környezet.
- **Virtualizálás:** a kereten kívüli vagy a hallhatóság alatt becsült (távolság szerinti csillapítás után −60 dB alatti) forrás virtuális: az állapota követett, de nincs hangcsomópontja. A valódi és virtuális állapot közti váltás hiszterézissel és rövid be-, illetve kiúsztatással történik.
- **Térbeliség:** alapból egyenlő teljesítményű sztereó panoráma távolságfüggő csillapítással (referencia-távolság 5 m, legnagyobb távolság 300 m); magas profilon legfeljebb nyolc forrásra fejhallgatós térhatás választható.
- **Hallgató:** belső nézetben a pilóta fejénél (W14 `Driver_Head`); követő nézetben a kameránál, a saját autó felé húzva, hogy a saját motor jelen legyen; visszajátszás-kameránál a kameránál.
- **Életciklus:** minden csomópont erőforrás-hatókörben él (W02); az egyszeri hangok a végükön lecsatlakoznak; tízperces futam után a csomópontszám nem nő.

### 4.9. Szinkron a szimulációval

- **Időleképezés:** az esemény hangideje = a hangkontextus aktuális ideje + (az esemény szimulációs ideje − a megjelenített szimulációs idő) + előretartás. Az események tick szerint sorban várnak.
- **Késés kezelése:** ha egy esemény ideje már elmúlt, 50 ms-on belül azonnal megszólal, azon túl az egyszeri hang kimarad; az `audioLateEvents` számláló rögzíti.
- **Előre ismert események:** a rajtlámpák ütemét a versenybíró a tartás kisorsolásakor már ismeri — a hangok előre ütemezhetők, így a lámpa és a hang pontosan együtt történik.
- **Szünet:** a motor- és effekt-buszok 50 ms alatt elhalkulnak, a kontextus felfüggesztődik; folytatáskor fordítva.
- **Lassított lejátszás** (W20): a lejátszási sebesség és a hangmagasság a visszajátszás sebességével skálázódik (kampó).

### 4.10. Automatikus lejátszás és életciklus

- A hangkontextus felfüggesztve indul; a menü első felhasználói művelete (kattintás, érintés, billentyű) indítja el. A felület jelzi a hang állapotát; ha az indítás nem sikerül, **hibaállapot** látszik (nincs néma kudarc).
- Lapváltáskor és a lap elrejtésekor a kontextus felfüggesztődik; visszatéréskor elhalkításból indul.
- Kimeneti eszköz váltása és a kontextus állapotváltozása kezelt esemény.
- A mobil eszközök sajátosságai (némító kapcsoló, megszakítás hívás miatt) a dokumentációban szerepelnek.

### 4.11. Források, formátumok, licenc

| Forrás | Mire | Feltétel |
|---|---|---|
| Saját vagy megbízásos felvétel | motorhangok, gumi | írásos jogátruházás; márkasemleges fájlnevek |
| Licencelt hangkönyvtár | motor, ütközés, box, közönség | a licenc engedje a játékban (letölthető fájlként) való terjesztést |
| Szabad licenc (CC0, CC BY) | környezet, UI | CC BY esetén megjelölés a stáblistán (W17) |
| Szintézis | szél, eső, gördülési zaj, UI-jelek | nincs licenckérdés; csak ahol hitelesen szól |

- **Tiltott:** nem kereskedelmi (NC) licenc; ismeretlen eredetű felvétel; valódi márka neve fájlnévben vagy metaadatban.
- **Csővezeték** (`tools/audio-build`): forrás 48 kHz-es veszteségmentes fájl → szintkiegyenlítés → hurokpontok ellenőrzése (kattanásmentes illesztés) → tömörített kiadási formátum(ok) → manifest-bejegyzés hurokpontokkal, hash-sel és licenc-azonosítóval. A lejátszható formátumot a betöltő képesség-próbával választja.
- **Memóriakeret** (dekódolt hang): asztali ≤ 64 MB, mobil ≤ 32 MB. A játékos osztályának teljes készlete töltődik be, az ellenfelek osztályaiból csak a csökkentett készlet; a hurkok monók.

### 4.12. Költségvetés

| Elem | D-REF | M-REF |
|---|---|---|
| Hang-frissítés a főszálon képkockánként | ≤ 0,3 ms | ≤ 0,6 ms |
| Allokáció frissítésenként | 0 | 0 |
| Valódi hangforrás | ≤ 48 | ≤ 32 |
| Dekódolt hang a memóriában | ≤ 64 MB | ≤ 32 MB |
| Késett esemény tízperces futamban (≥ 30 FPS mellett) | 0 | 0 |

### 4.13. Hallgatási lista (kézi)

1. Alapjárat — egyenletes, nincs hurok-kattanás.
2. Fordulat-végigfutás üresben — nincs lépcső a rétegek határán.
3. Gázadás és gázelvétel — a terhelt és terheletlen hang közti átmenet sima.
4. Fel- és visszaváltás — a megszakítás és a koppanás a váltással együtt.
5. Leszabályozás — hallható, nem torz.
6. Aluljáró — a visszaverődés megjelenik és megszűnik.
7. Elhaladás álló kamera előtt — Doppler ugrás nélkül.
8. Rajt húsz autóval — nincs torzítás, a saját motor kihallható.
9. Rázókő — az ütem a sebességgel változik.
10. Blokkoló fékezés — külön hang; blokkolásgátlóval más.
11. Csúszás a határon — a csúszáshang a megcsúszás **előtt** megszólal.
12. Vizes pálya — sziszegés, permet, eső a szélvédőn.
13. Enyhe és erős ütközés — arányos hangerő.
14. Boxkiállás — a műveletek sorrendje hallható.
15. Szünet, folytatás, lapváltás — kattanás nélkül.

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. A hang a szimuláció állapotát követi, nem a bemenetet. Paraméter csak rámpával változhat. Hangminta csak licenc-bejegyzéssel, a csővezetéken át kerülhet a játékba. A hang nem ír a szimulációba.

**T-W18-01 — Hangmotor-mag**
Cél: 4.1 és 4.2. Lépések: kontextus-burok; busz-gráf; limiter; rámpa-burok (közvetlen értékírás nem érhető el); a gráf felépítése úgy, hogy valós idejű és gépi kirenderelő kontextuson is fusson. Elfogadás: egységtesztek a buszokra; a burok nem enged ugrásszerű írást.

**T-W18-02 — Minta-csővezeték és betöltés**
Cél: 4.11. Lépések: `tools/audio-build`; hurokpont-ellenőrzés; manifest-bejegyzések; betöltés a W04 betöltőjével; formátum-választás; memóriakeret figyelése. Elfogadás: W18-G6; hibás hurokpontú minta megállítja a buildet.

**T-W18-03 — Hangforrás-kezelő**
Cél: 4.8. Lépések: prioritás és keret; virtualizálás hiszterézissel; térbeliség; hallgató kameramódonként; életciklus. Elfogadás: W18-G4; a döntési logika tiszta függvényként tesztelve.

**T-W18-04 — Motorhang**
Cél: 4.3. Lépések: réteg-választó és átúsztatás-matematika; lejátszási sebesség; terhelés szerinti keverés; simítás; kiegészítők; bekötés a pillanatképhez. Elfogadás: W18-G2; a hallgatási lista 1–5. pontja.

**T-W18-05 — Ellenfelek és Doppler**
Cél: 4.4. Lépések: csökkentett készlet; forrás-kiosztás a kezelőn át; Doppler korláttal. Elfogadás: húszautós rajt gépi kirenderelésén nincs torzítás; a hallgatási lista 7–8. pontja.

**T-W18-06 — Gumi és felület**
Cél: 4.5. Lépések: gördülés felületenként; csúszás-leképezés adatból; blokkolás; rázókő-ütem; nedves hangok. Elfogadás: a csúszás → hangerő leképezés monoton (teszt); a csúszáshang kezdete a csúcs 80%-ánál.

**T-W18-07 — Szél, eső, környezet, közönség**
Cél: 4.6. Lépések: szél; eső és ablaktörlő; közönség-források a pályaadatból; pálya-alaphang; fedett szakasz hatása. Elfogadás: a hallgatási lista 6. és 12. pontja; a források száma a kereten belül.

**T-W18-08 — Ütközés, box, rajtjelek**
Cél: 4.7 első három pontja. Lépések: ütközés-minták impulzus szerint; súrlódó hurok; box-hangok az állapotgépből; rajtjelek előre ütemezve. Elfogadás: W18-G3 a rajtjelekre és az ütközésekre.

**T-W18-09 — UI-hangok, rádió-busz, beállítások**
Cél: 4.7 utolsó pontja és 4.2 felhasználói hangerői. Lépések: UI-hangkészlet; halkítás rádió alatt; a W17 hangerő-beállításainak bekötése. Elfogadás: a csúszkák azonnal, kattanás nélkül hatnak.

**T-W18-10 — Szinkron és életciklus**
Cél: 4.9 és 4.10. Lépések: időleképezés; eseménysor; késés-kezelés és számláló; szünet; lapváltás; automatikus lejátszás kezelése; hibaállapot. Elfogadás: W18-G3, W18-G5.

**T-W18-11 — Gépi kirenderelés, mérések, hallgatási lista**
Cél: a kapuk bizonyítékai. Lépések: szkriptelt 60 másodperces futam kirenderelése a gépi kontextuson; csúcs-, szakadás- és hangmagasság-elemzők; költségmérés; a hallgatási lista előkészítése a tulajnak. Elfogadás: W18-G1, W18-G2, QG-AUDIO-01.

## 6. Kódminőségi elvárások

- A keverő-, átúsztatás-, Doppler- és prioritás-számítások **tiszta függvények**, hangkontextus nélkül tesztelhetők.
- A hangrendszerek nem tartanak hivatkozást szimulációs objektumokra; a pillanatképből és az eseménysorból dolgoznak.
- Minden görbe (csúszás → hangerő, sebesség → szél, távolság → csillapítás) adat a `data/audio/` alatt, mértékegységgel.
- A hangcsomópontok létrehozása és megszüntetése egyetlen modulon megy át; „elszabadult" csomópont nem maradhat.
- A frissítési úton nincs allokáció; nincs időzítő-alapú hangütemezés (kizárólag a hangkontextus órája).
- Lefedettség az `audio` tiszta moduljain ≥ 85% sor.

## 7. Tesztterv

**1. Statikus:** típus, lint; hang-adat sémák; licenc-ellenőrzés; tiltott minta: közvetlen paraméter-értékírás a burkon kívül.

**2. Egységtesztek**
- Átúsztatás: az egyenlő teljesítményű súlyok négyzetösszege 1; rétegválasztás a tartomány szélein.
- Lejátszási sebesség: a réteg névleges fordulatán pontosan 1.
- Terhelés szerinti keverés: szélső értékek és középállás.
- Doppler: közeledő és távolodó forrás; korlátok.
- Csúszás-leképezés: monotonitás; kezdőpont.
- Prioritás és virtualizálás: a keret betartása; a játékos motorja soha nem esik ki; hiszterézis.
- Időleképezés: jövőbeli, éppen esedékes és késett esemény.
- Távolsági csillapítás és hallhatósági becslés.

**3. Gépi kirenderelés (determinisztikus hangtesztek)**
- AT-RACE60: szkriptelt 60 másodperc (rajt, gyorsítás, váltások, fékezés, csúszás, ütközés) — csúcsszint, véges jel, szakadás-keresés.
- AT-SWEEP: fordulat-végigfutás — a becsült hangmagasság monoton, ugrás ≤ 3%.
- AT-EVENTS: ismert idejű események — a hangkezdetek eltérése ≤ 128 minta.
- AT-PAUSE: szünet és folytatás — nincs szakadás a jelben.
- AT-GRID20: húsz autó rajtja — a limiter terhelése a korláton belül.

**4. Integráció:** a hang a teljes futammal fej nélküli böngészőben: `audioLateEvents` = 0; csomópontszám stabil; a szimuláció hash-e hanggal és hang nélkül azonos.

**5. Böngészős füstteszt:** a kontextus felhasználói művelet nélkül felfüggesztve marad, művelet után elindul; lapváltás; hiányzó hangminta → hibaállapot (nem némaság).

**6. Teljesítményteszt (D-REF, M-REF):** a hangfrissítés költsége; a képkockaidő hanggal és nélküle; ahol a böngésző lejátszási statisztikát ad az alulcsordulásról, annak rögzítése.

**7. Kézi próba (a tulaj):** a 4.13 hallgatási lista tizenöt pontja fejhallgatóval és hangszóróval; pontonként megfelel / nem felel meg, megjegyzéssel.

## 8. QA-kapuk

**Belépési kapuk:** W06, W09, W04 kilépési kapui.

**Kilépési kapuk:**

| Kapu | Mérőszám | Küszöb | Mérés | Bizonyíték |
|---|---|---|---|---|
| QG-AUDIO-01 | kattanás és torzítás; a motorhang követi a fordulatot és a terhelést; forrásszám | a W18-G1, G2, G4 együtt PASS, és a hallgatási lista megfelel | összesítő | `evidence/W18/QG-AUDIO-01/` |
| QG-LEGAL-01 | licenc-nyilvántartás a hangokra | minden mintához terjesztést engedő bejegyzés | `npm run gate -- QG-LEGAL-01` | `evidence/W18/QG-LEGAL-01/` |
| QG-STAB-01 | nem kezelt hiba 10 perces futamban hanggal | 0 | füstteszt | `evidence/W18/QG-STAB-01/` |
| W18-G1 | csúcsszint és jelépség (AT-RACE60, AT-GRID20) | csúcs ≤ −1 dBFS; nem véges minta 0; szakadás 0; a limiter az idő 95%-ában ≤ 3 dB-t fog | gépi kirenderelés | `evidence/W18/W18-G1/` |
| W18-G2 | hangmagasság-követés (AT-SWEEP) | monoton; ugrás a réteghatárokon ≤ 3% | gépi kirenderelés + elemző | `evidence/W18/W18-G2/` |
| W18-G3 | esemény-szinkron (AT-EVENTS; élő futam) | eltérés ≤ 128 minta; késett esemény 0 tízperces futamban | gépi kirenderelés + integrációs teszt | `evidence/W18/W18-G3/` |
| W18-G4 | forrás-keret és életciklus | valódi forrás ≤ 48 (mobil ≤ 32); csomópontszám-növekmény 10 perc után 0 | integrációs teszt | `evidence/W18/W18-G4/` |
| W18-G5 | automatikus lejátszás és életciklus | indulás csak felhasználói művelet után; lapváltás és szünet szakadás nélkül (AT-PAUSE); hiba esetén látható állapot | füstteszt + gépi kirenderelés | `evidence/W18/W18-G5/` |
| W18-G6 | csővezeték és memória | minden hurok kattanásmentes illesztésű; dekódolt hang ≤ 64 MB (mobil ≤ 32 MB) | build-ellenőrző + mérés | `evidence/W18/W18-G6/` |
| W18-G7 | hallgatási lista | mind a 15 pont „megfelel" | a tulaj hallgatja | `evidence/W18/listening.md` |

## 9. Nulla-regresszió ellenőrzőlista

- [ ] W01–W17 kapui újrafuttatva PASS; a szimulációs arany-hash-ek hanggal és hang nélkül is változatlanok.
- [ ] A QG-PERF-01 hanggal együtt mérve mind az öt pályán PASS.
- [ ] A QG-MEM-01 és QG-MEM-02 a hangmintákkal együtt PASS (pálya- és autóváltáskor a készletek felszabadulnak).
- [ ] A QG-LOAD-02 a hangkészletek betöltésével együtt PASS (a hang nem késlelteti a rajtot: a nem létfontosságú készletek a háttérben érkeznek).
- [ ] A W17 beállítás-képernyőjének hangerő-csúszkái élnek.
- [ ] Új arany-referenciák: AT-RACE60 és AT-SWEEP elemzési összesítői (csúcs, hangmagasság-görbe).
- [ ] A `selftest:gates` bővült: oszcillátor-alapú motorhang; közvetlen paraméterírás; licenc nélküli hangfájl.
- [ ] A legacy tiltott útvonalai érintetlenek.

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| Nincs jó minőségű, terjeszthető motorhang-felvétel | a motorhang gyenge marad | beszerzési lista és költségkeret a tulajnak; megbízásos felvétel; a készlet-szerkezet már a kevesebb rétegű kezdőkészlettel is működik |
| A rétegek határán hallható az átmenet | „lépcsős" motor | sűrűbb rétegek; fázisra illesztett hurkok; AT-SWEEP kapu; ADR-011 szemcsés megoldás |
| Sok forrás torzít a rajtnál | rossz első benyomás | busz-tartalék; virtualizálás; AT-GRID20 |
| Böngészők közti eltérés a formátumokban és az indításban | néma játék egyes eszközökön | képesség-próba; két kiadási formátum; látható hibaállapot |
| A hang késik gyenge gépen | szinkronhiba | előretartás; késés-számláló; a rajtjelek előre ütemezve |
| A hangkészlet megnöveli a letöltést | QG-LOAD kockázat | a létfontosságú készlet kicsi; a többi háttérben töltődik; mono hurkok |

**Visszaállás:** a hang önálló réteg; kikapcsolt állapotban a játék teljes értékűen fut (támogatott, tesztelt konfiguráció). Egy hibás hangrendszer a nyilvántartásból kivehető; a kapcsolódó kapu ilyenkor HOLD.

## 11. Leadandók és Definition of Done

**Leadandók:** `audio` mag, buszok, forráskezelő, hangrendszerek; `tools/audio-build`; mintakészletek három osztályra és a környezetre licenc-bejegyzéssel; hang-adatfájlok (görbék, keverés); gépi kirenderelő tesztek és elemzők; ADR-011; hallgatási lista a tulajnak; `evidence/W18/`.

**Kész, ha:**

- [ ] a T-W18-01…11 lezárva, bizonyítékkal;
- [ ] QG-LEGAL-01, QG-STAB-01, W18-G1…G6 **PASS**;
- [ ] QG-AUDIO-01 és W18-G7 PASS a tulaj hallgatási próbájával, vagy dokumentáltan NOT RUN és a sprint HOLD;
- [ ] a 9. fejezet listája kipipálva;
- [ ] a `plans/README.md` állapottáblája frissítve.

## 12. Függelék

### 12.1. Típusvázlatok

```ts
interface EngineLayer { readonly rpm: number; readonly onLoad: SampleId; readonly offLoad: SampleId; }

interface EngineMix { lower: number; upper: number; blend: number; rateLower: number; rateUpper: number; loadBlend: number; }

/** Tiszta függvény: a fordulatból és a terhelésből a két szomszédos réteg keverése. */
function engineMix(rpm: number, load01: number, layers: readonly EngineLayer[], out: EngineMix): void;

interface VoiceRequest { readonly priority: 1 | 2 | 3 | 4 | 5; readonly estGainDb: number; readonly position: Vec3 | null; }

/** Tiszta függvény: mely kérések kapnak valódi forrást a kereten belül. */
function allocateVoices(requests: readonly VoiceRequest[], budget: number, previous: readonly boolean[]): boolean[];

interface AudioClock { /** A szimulációs időhöz tartozó hangkontextus-idő. */ toAudioTime(simTimeSec: number): number; }

interface ParamHandle { rampTo(value: number, timeConstantSec: number): void; }   // közvetlen értékírás nincs
```

### 12.2. Az egyenlő teljesítményű átúsztatás

Két szomszédos réteg között a keverési arány `x` (0…1) a fordulat helyéből adódik a két névleges fordulat között. A súlyok: `alsó = cos(x · π/2)`, `felső = sin(x · π/2)`; a négyzetösszegük mindig 1, ezért a hangosság az átmenet közben nem „ül be". A lejátszási sebesség rétegenként `fordulat / névleges fordulat`; 1000-es rétegtávolságnál 5000 és 6000 között az alsó réteg legfeljebb 1,2-szeres, a felső legalább 0,83-szoros sebességgel szól.

### 12.3. A legacy megfelelői

| Legacy megoldás | Új megoldás |
|---|---|
| öt oszcillátor mint motorhang | rétegzett, terhelés szerint kevert mintakészlet osztályonként |
| egy közös fűrészjel az ellenfeleknek | autónkénti források prioritással és virtualizálással, Dopplerrel |
| hangfrissítés a fizikai lépésből | önálló vezérlési ütem, rámpákkal; események mintapontos ütemezéssel |
| a rajt alatt a pedált követő hang | a motor tényleges fordulatát követő hang |
| nincs mintabetöltés | manifest, licenc, hurokpont-ellenőrzés |
| nincs hangteszt | gépi kirenderelés csúcs-, szakadás- és hangmagasság-elemzéssel + hallgatási lista |
