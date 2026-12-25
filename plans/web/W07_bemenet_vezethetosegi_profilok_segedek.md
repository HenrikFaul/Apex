# W07 — Bemenet és vezethetőségi profilok, segédek, A/B telemetria

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | Web |
| Előfeltétel | W06 (járműmodell a 4.13 csatlakozási pontjaival, manőver-tesztpad a `pad-flat` próbafelülettel); rajta keresztül W02 (parancssor, telemetria) és W05 (`apex-test`, `apex-oval`) |
| Érintett könyvtárak | `game/src/game/input-devices/**` (eszközréteg, DOM-függő), `game/src/sim/input/**` (profilok), `game/src/sim/assist/**` (segédek), `game/data/input-profiles/**`, `game/schemas/**`, `game/tests/**`, `game/tools/ab-report/**` |
| Tiltott területek | a legacy; a `sim/vehicle` és a `sim/tire` módosítása (a beavatkozó mezőket a W06 4.13 készen adja); a fizikai paraméterek (`data/cars/**`, `data/tires/**`) |
| Kapcsolódó hibák | DEF-012, DEF-013, DEF-015 |
| Kapcsolódó kapuk | QG-HAND-01 (teljes lánc, teljes analóg lépcsővel), QG-HAND-04, QG-CODE-02; sprintkapuk: W07-G1…G6 |
| Átvett elemek | RE-006 (a legacy digitális ráták kiinduló értékként), RE-012 (billentyű- és kontroller-kiosztás), RE-025 (rétegenkénti vezetési napló elve), RE-079 (a kézikönyv 3–5. fejezetének próbái) |
| Közös szabályok | `plans/KOZOS_ALAP.md`, `plans/SPRINT_TERKEP.md` W07 szakasza |

## 1. Cél és eredmény

**Cél:** minden eszközön kiszámítható, mérhetően jó irányítás. A játékos szándéka egyetlen, átlátható profilrétegen megy át; a segédek külön, kikapcsolható rétegben ülnek; a fizikai mag semmit nem tud arról, milyen eszközzel vezetnek.

**Mérhető eredmények:**

1. A billentyű-éltől az első szimulációs válaszig legfeljebb egy szimulációs lépés és egy képkocka telik el (QG-HAND-04).
2. A szkriptelt próbák (koppintás, lépcső, irányváltás, hosszú fék, gáz+fék) eredménye 30, 60 és 144 FPS megjelenítésnél tickre azonos (W07-G3).
3. Teljes, lépcsős analóg kormányparancsra (kontroller-profil) a GT3 yaw-rátája 80–180 ms alatt éri el a végérték 63%-át, legfeljebb 15% túllövéssel (QG-HAND-01); billentyűvel a teljes lánc 120–260 ms (W07-G1).
4. Egy 80 ms-os koppintás soha nem vész el, és nem „ragad be": az autó kis irányváltást kap, majd egyenesen halad tovább (W07-G2).
5. A segédek hatása mérve van (W07-G5): a blokkolásgátló fékútja legfeljebb 5%-kal hosszabb a legjobb modulált fékezésénél; a kipörgésgátlóval a csúszós 0–100 legfeljebb 10%-kal lassabb a legjobb állandó gázállásnál; a stabilitás-segéd legalább 30%-kal csökkenti a kipörgésbe vezetett autó legnagyobb úszási szögét.
6. A tulaj A–B–B–A vezetési próbája billentyűvel és kontrollerrel legalább „vállalható" (2-es) vezethetőségi pontot ad.

**Nem cél:** az újrakiosztás és a beállítások felülete (W17 — itt az adatmodell készül el); erő-visszacsatolás kormányra (a webes korlátokat a 4.4 pont rögzíti).

## 2. Kiinduló állapot

### 2.1. A legacy

A kormány jelútja **hat egymásra rakott fokozatból** áll, és a kód maga veszi el a kormányt a játékostól (DEF-012, DEF-013). Egy adott eszköz jele ebből ötön megy át: a 2. fokozat csak analóg, a 3. csak billentyűs bemenetre hat.

1. Eszköz-választás nagyság szerint: [index.html:39460] `const _cand=[[input.padSteer,2,.12],[touch.steer,1,.05],[input.left-input.right,0,0]]`.
2. Holtzóna és görbe: [index.html:39474] `Math.pow((Math.abs(steerIn)-dz)/(1-dz),1.35); // finom közép, teljes végkitérés`.
3. 80 ms-os aluláteresztő a billentyűjelre: [index.html:39483] `(steerIn-(p._ref10Steer||0))*(1-Math.exp(-dt/.08));steerIn=p._ref10Steer;` (az ágat a sor eleji `!analog` feltétel nyitja).
4. Tapadásból számolt kormánylimit: [index.html:39480] `const _baseLimit=THREE.MathUtils.clamp(over*capYaw*_circle/Math.max(yawPerSteer,1e-6),.06,1);`, ahol a megengedett túllépés az alap segédszinten 2%, az enyhébben 8%, kikapcsolt segéddel 35%: [index.html:39477] `const over=cfg.assist===0?1.35:_P0DRIVE?(cfg.assist===2?1.02:1.08)`. A korlát a pillanatnyi gumitapadásból, leszorítóerőből és hosszgyorsulásból számolódik, ezért a játékos számára kiszámíthatatlanul változik; az ellenkormányt is levágja.
5. Rátakorlát, amely a 4. pont limitjével együtt változik: [index.html:39488] `p.steer+=THREE.MathUtils.clamp(target-p.steer,-rate*dt,rate*dt);`.
6. Yaw-aluláteresztő: [index.html:39540] `p._yawSm+=(_yawT-p._yawSm)*(1-Math.exp(-dt/(_REF10DRIVE&&_P0DRIVE?.055:_P0DRIVE?.045:.07)));`.

Időbeli késleltetés ebből három (3., 5., 6. fokozat), és erre jön negyediknek a kamera 190–250 ms-os időállandója ([index.html:41482] `dampF(P0STEER?5.2-speed01*1.2:3.4-speed01*1.3,dt); // P0: tau ~190-250 ms`). További hibák:

- A bemenet képkockánként egyszer, fali órával mintavételez: [index.html:39236] `const now=performance.now(),pdt=Math.min((now-_pollT)/1000,.05);_pollT=now;` — a gáz- és fékrámpa fali időben, képkockánként egy lépcsőben halad; az 50 ms-os plafon miatt 20 FPS alatt lelassul, a szimulációs lépések pedig ugyanazt a régi értéket kapják a következő képkockáig (DEF-015).
- Három profil van definiálva, de a gáz és a fék rámpája mindig a digitálisból jön: [index.html:39252] `const _prof=APEX_INPUT_PROFILES.digital;`; az érintő és a kontroller kormány-holtzónája és görbéje a fizikai lépésbe van beégetve (a fenti 1. és 2. fokozat), a saját profilmezőjüket semmi nem olvassa.
- Az alap segédszintet egy kill-switch dönti el: [index.html:4901] `brakeBias:56,assist:_P0DRIVE?2:1,glb:null`.
- Ami jó: fókuszvesztéskor a játék szünetel ([index.html:42940] `addEventListener("blur",()=>pauseRace(true));`), és a lenyomott billentyűk törlődnek ([index.html:42925] `for(const k in keys)keys[k]=false; /* beragadt billentyű ellen */`). Ezt a viselkedést a 4.6 megtartja.

**Tanulság:** a „szűrési csapda" (a kézikönyv 3.1 pontja): ha több réteg tompít, a késleltetések összeadódnak, és egyik sem látszik a naplóban. Az új láncban **egy** időbeli profilréteg van, a többi késés fizikai (kormánymű, gumi-relaxáció) és külön mérhető.

### 2.2. A meglévő váz (`main`, `699b8be`) előzetes értékelése

A `main` ágon e sprint első változata már él (`sim/input`, `sim/assist`, `game/input-devices`, négy profilfájl, próbák). Kiindulás, nem elfogadott eredmény: a `game/evidence/W07/` szerint a QG-HAND-01, a W07-G1, -G2 és -G6 NOT RUN, a QG-HAND-04, a W07-G4 és -G5 HOLD, és a `commit` mező `nogit`, vagyis a W07-G3 ott jelzett PASS-a sem köthető buildhez. Megfigyelések:

| # | Megfigyelés | Teendő |
|---|---|---|
| S-01 | A próbák csak profilszinten futnak, állandó sebességgel; járműmodell nincs a láncban | T-W07-08 |
| S-02 | A segédréteg kerekenkénti fékszorzót ad, a fizika parancsa viszont egyetlen fékértéket fogad; a futam-harness ezért a négy kerék átlagát adja tovább, így kerekenkénti beavatkozás nincs | a mezőket a W06 adja (W06 4.13), a bekötés T-W07-05 |
| S-03 | A blokkolásgátló a gumimodell relaxált csúszását szabályozza; ez a jel késik, a szabályozó leng (12.4) | T-W07-05 |
| S-04 | A stabilitás-segéd `K` értéke minden autóra 0,0015 s²/m, tapadási korlátja pedig a gumifájl csúcstapadását olvassa | T-W07-06: mért `K`, saját segédadat |
| S-05 | A kormánytartomány a végkitérés százaléka (120 km/h-nál 72%), a rámpa pedig ettől független: a W07-G1 és a W07-G2 így nem teljesíthető (12.4) | T-W07-02, T-W07-06 |

## 3. Hatókör

**Benne van:** eszközréteg (billentyű, kontroller, kormány, érintő) tick-bélyegzéssel; profilréteg eszközönként; segédréteg (blokkolásgátló, kipörgésgátló, stabilitás, kormánysegéd, automata váltó, fékezési segéd); szabályok (semleges, elsőbbség, fókuszvesztés, lecsatlakozás, rajtzár); telemetria-csatornák; szkriptelt próbák és A/B jelentés; késleltetés-mérés; újrakiosztás adatmodellje; alapértelmezett profilok és hangolásuk.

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

**Hely a szimulációs lépésben** (W02 4.1 rögzített sorrendje): a profil az 1. helyen fut (a tickre esedékes parancsok), a versenybíró (2.) és az AI (3.) után jönnek a segédek (4.), majd a felület, a járműfizika és a többi. A segédek ezért az **előző** lépés végén mért szenzorértékeket látják; ez egy lépés (8,3 ms) holtidő, a 4.5 erősítései ezzel együtt értendők.

**Előjelek, minden rétegben azonosan:** a kormányparancs, a kerékszög, a yaw-ráta (`ψ'`), az oldalgyorsulás és az úszási szög **jobbra pozitív**; `β = atan2(v_oldal, v_hossz)` a jármű keretében, vagyis jobbkanyarban kitörő faránál `β < 0`. A csúszási arány hajtásnál pozitív, fékezésnél negatív (W06 4.5). A `VehicleSensors` a W06 már átváltott telemetria-mezőiből töltődik (W06 4.1: `yawRateRadPs = −ω · fel`), nem a szögsebesség-vektorból; előjelteszt védi, mert fordított előjellel a stabilitás-segéd megpörgeti az autót.

### 4.2. Eszközréteg és tick-bélyegzés

- **Billentyű:** fizikai billentyűkód szerint (kiosztásfüggetlen); az ismétlődő lenyomás-események figyelmen kívül maradnak.
- **Kontroller:** lekérdezés a képkocka elején; szabványos kiosztás; nem szabványos eszköznél kézi hozzárendelés. A lekérdezett érték a következő, még le nem futott lépéstől érvényes, így a várakozás legfeljebb egy képkocka; két lekérdezés között lezajlott gombnyomás nem látszik, ezt a korlátot a dokumentáció közli.
- **Kormány:** a kontroller-interfészen át tengelyekként; kalibráció szükséges (4.4).
- **Érintő:** mutató-események; többujjas kezelés azonosítóval.
- **Bélyegzés abszolút időből** (billentyű, érintő), nem a képkocka arányában:

```
t_szim = T_szim − (t_képkocka − t_esemény)                            [s]
tick   = max( ⌊t_szim · 120⌋ , az első, még le nem futott lépés )      a k. lépés a [k/120, (k+1)/120) s szakasz
```

  `T_szim` az a szimulációs idő, ameddig ez a képkocka elér; a léptetés **előtt** számolva `(tick + alpha)/120 + képkockaidő`, az eldobott időadósság nélkül (W02 4.1). Képkockánként újraszámolt, ezért a szünet és az időadósság nem csúsztatja el. Az az esemény, amelynek lépése ebben a képkockában még nem esedékes, a sorban marad.
  *Miért nem arányosan:* 144 FPS-nél a képkockák egy részében egyetlen lépés sem fut. Az eseményt a képkocka lépései közt arányosan elosztó változat 2000 véletlen eseményből 649-et más tickre tett 144 FPS-en, mint 60-on, tehát a W07-G3 nem teljesülhetne; az abszolút bélyegzésnél az eltérés 0, és a várakozás legfeljebb egy képkocka és egy lépés.
- **Él-megőrzés:** műveletenként a felengedés tickje legalább a lenyomásé + 1, a következő lenyomásé legalább az előző felengedésé; a sorrend nem cserélődhet. Így egy lenyomás–felengedés pár akkor is legalább egy lépésnyi impulzust ad, ha egyetlen lépésen belül zajlott le — rövid koppintás nem vész el.
- **Napló:** a visszajátszás egysége az `InputFrame` (12.1): a profil utáni parancs tickenként, 6 bájtra kvantálva (kormány 16 bit, gáz, fék és kézifék 8–8 bit, gombok 8 bit). **A szimuláció is a kvantált értéket használja**, különben a visszajátszás nem lehet bitre azonos (W20 4.1). A segédszintek futam közbeni változása külön, tickelt parancs. A nyers minták a telemetria eseménysorába kerülnek (4.7), hogy a profil hibája utólag is elkülöníthető legyen.

### 4.3. Profilréteg — billentyű (digitális)

A billentyű 0 vagy 1 értéket ad; a profil ebből szimulációs időben képez **normált** parancsot (`u`: kormány −1…1, pedálok 0…1). A normált kormány 1,0 értéke a pillanatnyi kormánytartomány teljes kitérését jelenti; a tartományt a kormánysegéd adja (4.5), nem a profil. Így a felfutás minden sebességen ugyanannyi ideig tart.

| Paraméter | Alapérték | Megjegyzés |
|---|---|---|
| Kormány felfutása `u` = 0 → 1 | 0,22 s | lineáris: `Δu = dt / 0,22 s` |
| Kormány elengedése `u` = 1 → 0 | 0,16 s | `Δu = dt / 0,16 s`; kisebb kitérésről arányosan rövidebb |
| Ellenirány: `u` = 1-ről nulláig | 0,12 s, onnan a felfutási ráta | a nullátmenetet tartalmazó lépés ideje a két ráta közt megoszlik; a nullátmenet a naplóban látszik |
| Gáz felfutása / elengedése | 0,20 s / 0,10 s | |
| Fék felfutása / elengedése | 0,12 s / 0,08 s | |
| Mindkét irány lenyomva | semleges | |
| Gáz és fék együtt | a fék élvez elsőbbséget: a gáz **célja** 0, a rámpa 0,10 s alatt leér | beállítható (`brake`, `throttle`, `both`) |

Ellenőrző szám: a 80 ms-os koppintás a fázisától függően 9 vagy 10 lépés; `u` csúcsa 9 · (1/120) / 0,22 = 0,341, illetve 0,379.

### 4.4. Profilréteg — kontroller, kormány, érintő

**Kontroller:** kar-holtzóna és válaszgörbe:

```
q = clamp( (|x| − d_b) / (d_k − d_b), 0, 1 )      d_b = 0,08 (belső), d_k = 0,97 (külső)
u = előjel(x) · q^p                                 p = 1,6
```

A `clamp` nem elhagyható: `|x| < d_b` esetén a zárójel negatív, és a törtkitevős hatvány NaN-t ad. Ellenőrző pontok: x = 0,05 → 0; 0,50 → 0,301; 0,97 és fölötte → 1. Ravaszok: holtzóna 0,02, utána lineáris; simítás alapból nincs. A kormánysegéd 1-es szintje a kontrolleren is alapértelmezés (4.5). Rezgés-visszajelzés rázókőre, blokkolásra, kipörgésre, ahol a böngésző támogatja.

**Kormány:** kalibrációs adatok tengelyenként (közép, minimum, maximum); az eszköz forgástartományának leképezése a jármű kormányáttételére lineárisan: `u = clamp( x · (Θ/2) / (i · δ_max), −1, 1 )`, ahol `x` a kalibrált tengely (−1…1), `Θ` az eszköz teljes forgástartománya (fok), `i` a kormányáttétel és `δ_max` a legnagyobb kerékszög a járműadatból (W06 4.2). Példa: Θ = 900°, i = 8,6, δ_max = 31,5° → a teljes parancs az eszköz 271°-ánál, x = 0,602-nél van. A kormánysegéd kormányon alapból 0; pedálok kalibrációval és választható görbével; kuplung és H-váltó csak akkor „támogatott", ha fizikai eszközzel teszteltük. **Erő-visszacsatolás:** a webes kontroller-interfész csak rezgést ad, valódi nyomaték-visszacsatolást nem — ezt a dokumentáció és a beállítások őszintén közlik; a kormánynyomaték jele (a W06 4.5 visszatérítő nyomatéka) telemetria-csatornaként ki van vezetve a jövőbeli támogatáshoz, a parancsra nem hat vissza. Fizikai eszközös próba nélkül a kormány a jelentésben és a kiadásban „nem támogatott, ki nem hirdetett" tétel; leképezését szimulált eszköz teszteli, külön kapuja nincs.

**Érintő:** kormányzás bal oldali csúszkával (választhatóan döntéssel), analóg pedálok függőleges húzással, választható automata gáz. Kiinduló értékek: kormány-holtzóna 0,05, kitevő 1,35 (a legacy érintő-profil értékei); a csúszka teljes útja 120, a pedálé 80 CSS-képpont; a kormánysegéd alapból 2. A gombok mérete és elrendezése a W17-ben; itt a leképezés és a holtzónák.

Minden profil adat (`data/input-profiles/<eszköz>.json`), sémával validálva, mértékegységgel.

### 4.5. Segédréteg

Minden segéd a vezetői parancsot és a járműállapotot kapja, járműparancsot ad, külön kapcsolható, és a beavatkozását telemetria-csatornán és HUD-jelzésen (W17) mutatja.

| Segéd | Működés | Szintek |
|---|---|---|
| Blokkolásgátló | kerekenként a **mért** csúszási arányt a csúcs körüli ablakban tartja a fékezőnyomaték csökkentésével | ki / alacsony / magas |
| Kipörgésgátló | a hajtott kerekek **mért** csúszási arányát korlátozza a gáz visszavételével; arányos–integráló szabályozó telítésvédelemmel | ki / alacsony / magas |
| Stabilitás | a mért yaw-rátát egy **tapadási határral korlátozott** referencia-modellhez hasonlítja; eltérésnél kerekenkénti fék, túlkormányzásnál gázelvétel is | ki / alacsony / magas |
| Kormánysegéd (billentyű, kontroller, érintő) | 1: sebességfüggő kormánytartomány; 2: ezen felül ellenkormány-segéd | 0 / 1 / 2 |
| Automata váltó és kuplung | fel- és visszaváltás fordulat és terhelés szerint, hiszterézissel | be / ki |
| Fékezési segéd | gyors (≥ 6 1/s) és 0,7 fölötti féknyomásnál a parancsot 1,0-ra emeli; alapból ki | be / ki |

**Beavatkozó mezők.** A segédréteg a W06 járműparancsának készen kapott mezőit írja (W06 4.6, 4.13, 12.1); a fizikai kódhoz nem nyúl:

| Mező | Semleges érték | Hatás a fizikában |
|---|---|---|
| `brakeAdd` (4 kerék) | 0 | `T_fék,i = min(1, fék + brakeAdd_i) · brakeScale_i · T_max,i` |
| `brakeScale` (4 kerék) | 1 | ugyanott; a blokkolásgátló a stabilitás-segéd fékimpulzusát is csökkentheti |
| `driveScale` | 1 | a hajtónyomaték szorzója; 0-nál a kuplung nyitva, a motor a gázra szabadon pörög |

A lánc minden lépésben a semleges értékekről indul. A réteg sorrendje rögzített: kormánysegéd → fékezési segéd → stabilitás → kipörgésgátló → blokkolásgátló → automata váltó; minden segéd ugyanazt a járműparancsot módosítja tovább. Új segéd (pl. a W10 boxlimitere és boxutca-kormányzása) saját azonosítóval, e lista bővítésével vehető fel.

**Kormánysegéd, 1-es szint — sebességfüggő tartomány.** A normált parancsot kerékszöggé skálázza; csak a sebességet és az osztály állandó adatait olvassa:

```
δ_t(v) = k_t · a_ref · (1 + ½·ρ·ClA·v²/(m·g)) · L / v²               [rad], v ≥ 1 m/s
δ_meg  = min( δ_max , δ_t(v) + max(0, előjel(u)·β − 3°) )
kormány = u · δ_meg / δ_max                                            a W06 parancsa, −1…1
k_t = 1,10;   a_ref = 14,7 (GT3), 16,7 (formula), 15,7 (hypercar) m/s²     az aero nélküli határ, az M-SKID 50 m-es köréből pontosítandó
β = 0, ha v_hossz < 5 m/s (tolatás, kis sebesség)
```

GT3 (L = 2,7 m, δ_max = 31,5°): 32 km/h alatt teljes kitérés; 60 km/h-nál 9,2°, 90-nél 4,2°, 120-nál 2,5°, 180-nál 1,2°, 250-nél 0,8°.

- *Ellenőrző adat:* 120 km/h-nál `δ_t` nem lehet nagyobb a W06 kimért M-STEP-MAX kerékszögénél, az alapértékű `k_t`-vel (GT3 2,75°, formula 5,2°, hypercar 3,5°); a képlet 2,5°, 4,6° és 3,1°-ot ad, kb. 10% tartalékkal. A segédadat validátora ezt ellenőrzi.
- *Miért ennyi:* a GT3 120 km/h-nál a tapadási határon 2–3° kerékszöggel fordul. Ha a teljes kitérés ennek a tízszerese (a végkitérés 70–80%-a), az első gumi azonnal telítődik: a yaw-ráta 63%-a 33–83 ms alatt áll be, a túllövés 70% fölötti, vagyis sem a QG-HAND-01, sem a W07-G1 nem teljesíthető (12.4).
- *Miben más, mint a legacy levágása (DEF-013):* nem lát pillanatnyi tapadást, terhelést, kopást, felületet, ezért nem változik a játékos alatt. Száraz, egyenletes kanyarban a teljes kitérés a határ kb. 90%-áig visz; nedvesen, fékezve vagy gázt adva a határ **túlléphető**, a kocsi megcsúszik.
- *Ellenkormány:* ha a játékos a csúszás irányába kormányoz (`u·β > 0`), a tartomány az úszási szöggel együtt nyílik. Egy 15°-os, 35°/s-os kitörésnél (120 km/h) ugyanaz a szkriptelt ellenkormányzás rögzített tartománnyal 76°-os pördülést, ezzel 17°-os csúcsot és 0,5 s alatti rendeződést adott (12.4).
- `k_t` a beállításokban 0,8–2,0 között állítható; az érvényes tartomány telemetria-csatorna. A 0-s szint teljes kitérést ad minden sebességen.

**2-es szint — ellenkormány-segéd:** `|β| > 3,5°` fölött a kerékszöghöz `előjel(β) · (|β| − 3,5°)` adódik, legfeljebb 11°.

**Blokkolásgátló.** `κ_i = (ω_i·R − v) / max(v, 3 m/s)` a keréksebességből; **nem** a gumimodell relaxált csúszása, mert annak késése a szabályozót lengésbe viszi (200 km/h-ról 6–19%-kal hosszabb fékút, hatból öt beállításnál 0,15 s fölötti blokkolás; 12.4). Ha `−κ_i` a felső határ fölött van, `brakeScale_i` 20 1/s, ha az alsó alatt, 7 1/s rátával csökken, illetve nő; köztük tart; tartománya 0,1–1. Ablak a csúcs csúszási arányának (GT3: 0,13) arányában: magas 0,75–1,25, alacsony 1,0–1,6. 10 km/h alatt a skála 1: a megállás végén a kerék megállhat.

**Kipörgésgátló.** `κ = (ω·R − v) / max(v, 5 m/s)` a leggyorsabb hajtott keréken, `e = κ − κ_cél`; `elvétel = clamp(3·e + I, 0, 1)`, `dI/dt = 4·e` [1/s], `I` 0 és 1 között, telített kimenetnél csak csökkenhet; `gáz' = gáz · (1 − elvétel)`. `κ_cél`: magas 0,12, alacsony 0,20. A nevező alsó korlátja számít: álló helyzetből minden kis csúszás nagy aránynak látszik, 1 m/s-os korláttal a száraz 0–100 ideje 14%-kal nőtt.

**Stabilitás.**

```
ψ'_ref = clamp( v·δ / (L + K·v²) , ± a_ref·(1 + ½·ρ·ClA·v²/(m·g)) / v )     elsőrendű követéssel, τ = 0,1 s
e      = ψ' − ψ'_ref                                                           [rad/s]
```

`K` a kormányzási gradiens [s²/m], osztályonként az M-SKID-ből (GT3 kiinduló érték: 2,5·10⁻⁴). Ha `e` a yaw-ráta irányába mutat (túlkormányzás): a **külső első** kerék kap fékimpulzust (jobbkanyarban a bal első) és a gáz csökken; ha azzal ellentétes (alulkormányzás): a **belső hátsó** (jobbkanyarban a jobb hátsó). `brakeAdd = min(korlát, erősítés · (|e| − holtsáv))`:

| Szint | Holtsáv túl-/alulkormányzásra | Erősítés | Korlát túl-/alulkormányzásra | Gázelvétel |
|---|---|---|---|---|
| magas | 0,05 / 0,12 rad/s | 5 s | 0,6 / 0,3 | 2 s · (\|e\| − holtsáv) |
| alacsony | 0,10 / 0,18 rad/s | 3 s | 0,6 / 0,3 | 2 s · (\|e\| − holtsáv) |

**A tapadási korlát kötelező:** nélküle a határon túli kormányszögre a referencia elérhetetlenül nagy, a segéd „alulkormányzást" lát, a belső hátsó kereket fékezi, és megpörgeti azt az autót is, amely segéd nélkül stabil (120 km/h, 4° kerékszög: 4,7° helyett 44° úszási szög). 5 m/s alatt és hátramenetben a segéd ki van kapcsolva.

**Automata váltó.** Felváltás a felső, visszaváltás az alsó fordulatküszöbnél (járműadat), két váltás közt legalább 0,45 s. Hiszterézis-feltétel minden szomszédos fokozatpárra: `n_fel · i_(k+1)/i_k ≥ 1,15 · n_vissza`; a profil-validátor ellenőrzi. Futam közben a W06 `autoShift` mezője hamis, hogy ne két váltólogika fusson.

**Csomagok:**

| Segéd | Könnyű | Normál | Profi |
|---|---|---|---|
| Blokkolásgátló · kipörgésgátló · stabilitás | magas | alacsony | ki |
| Kormánysegéd | 2 | 1 | 0 |
| Automata váltó | be | be | ki |
| Fékezési segéd | be | ki | ki |

Alapértelmezés: billentyű és kontroller „Normál", érintő „Könnyű", kormány „Profi", alacsony blokkolásgátlóval. Az AI (W09) útja: blokkolásgátló és kipörgésgátló igen, **kormánysegéd 0** — az AI kerékszöget számol, a tartomány ezt elrontaná. **A segédek nem adnak rejtett tapadást**, és nem módosítják a fizikai paramétereket. A segédadatok (`a_ref`, `K`, ablakok, holtsávok) osztályonként a `data/input-profiles/assists.json` fájlban állnak, sémával.

### 4.6. Szabályok

- **Fókuszvesztés, lapváltás:** minden parancs rámpa nélkül, azonnal semleges, a rámpák belső állapota törlődik, `Racing` és `Countdown` állapotban szünet-kérés (W02). Visszatéréskor a már lenyomva tartott gomb nem hat: csak új lenyomás-él, tengelynél pedig a holtzónán át vezető út aktivál.
- **Eszköz lecsatlakozása:** semleges parancs, szünet és üzenet; visszacsatlakozáskor megerősítés.
- **Rajtzár:** a versenybíró `driveEnabled` jelét a segédréteg képezi le `driveScale`-re. A visszaszámlálás alatt a gáz pörgeti a motort, de hajtónyomaték csak a versenybíró `LIGHTS_OUT` eseménye után jut a kerekekre. Korai indulási kísérlet (gáz > 0,5 és fék < 0,1 zárt hajtás mellett, élenként egyszer) eseményt ad; a következményt a W09 dönti el.
- **Több eszköz egyszerre:** az utoljára használt eszköz az aktív. Váltás akkor történik, ha az új eszköz jele átlépi a saját holtzónáját, és a régi eszköz semleges: a pedáljai a holtzónában vannak, a kormánytengelye pedig vagy a holtzónában, vagy (kormánykeréknél, amely ritkán áll pontosan középen) 0,5 s óta 0,02-nél kevesebbet mozdult. Lecsatlakozott eszköz mindig semlegesnek számít. Váltáskor az új profil a semleges állapotból indul, ugrás nélkül.

### 4.7. Telemetria, próbák, A/B jelentés

**Csatornák** (a kézikönyv 5. fejezete szerint): bemeneti eseménysor — tick, forrás, nyers érték, művelet, él; mintasor — kormány, gáz és fék három szinten (`raw`, `profile`, `assist`), a pillanatnyi kormánytartomány (`steer_range_deg`), kerékszög (fok), sebesség, yaw-ráta (fok/s), úszási szög (fok), oldalgyorsulás, csúszási szögek, segédenként a beavatkozás mértéke. A futás-fejléc tartalmazza a segédszinteket és a profil hash-ét.

**Szkriptelt próbák** a teljes láncon (szimulált eszköz → profil → segéd → fizika). Közös feltételek: GT3, a W06 `pad-flat` próbafelülete (a P-STEP teljes kitérése az `apex-test` egyeneséről 1–2 s alatt lefutna), száraz; kormánysegéd 1-es szinten, minden más segéd kikapcsolva, a fejlécben naplózva; kormánypróbáknál szkriptelt sebességtartó gáz (120 ± 5 km/h). **Végérték** = a yaw-ráta átlaga az él utáni 1,0–2,0 s között; a mérés érvénytelen, ha e szakasz két felének átlaga 3%-nál jobban eltér. Túllövés = (csúcs − végérték) / végérték.

| Jel | Próba | Mit mér | Elfogadás |
|---|---|---|---|
| P-TAP80 | 80 ms kormánykoppintás 120 km/h-nál, mindkét fázisban (9 és 10 lépés) | yaw-csúcs, oldalelmozdulás és iránytörés 1 s múlva, megmaradó yaw-ráta | W07-G2 |
| P-STEP | tartós, teljes kormány 120 km/h-nál, kontrollerrel és billentyűvel | yaw 63% és 90% ideje, túllövés | QG-HAND-01, W07-G1 |
| P-REV | teljes bal, 1 s múlva teljes jobb | nullátmenet ideje, túllövés | `u` nullátmenete ≤ 0,13 s (billentyű); yaw-túllövés ≤ 20% |
| P-BRAKE | hosszú fék 200 km/h-ról, alacsony blokkolásgátlóval | fékút, oldalra sodródás, blokkolás ideje | a W07-G5 fékút- és blokkolás-küszöbe; oldalelmozdulás ≤ 0,5 m |
| P-WS | gáz és fék együtt, majd elengedés minden sorrendben | nincs maradó gáz vagy fék | 0,2 s-mal az utolsó elengedés után mindkettő 0 (W07-G4) |
| P-FOCUS | fókuszvesztés gázadás közben | semleges parancs a következő lépésben | W07-G4 |
| P-FPS | a P-STEP és a P-TAP80 30/60/144 FPS-es és szabálytalan képkockaidőkkel; kontrollernél bélyegzett mintasorral | tickre azonos telemetria és állapot-hash | W07-G3 |

**Segéd-manőverek** (a W07-G5 bemenete, segéddel és nélküle):

| Jel | Manőver | Mért érték |
|---|---|---|
| M-BRK-200, M-BRK-100 | teljes fékparancs blokkolásgátlóval; összevetés a W06 azonos nevű, modulált manőverével | fékút aránya; kerekenként összegzett blokkolási idő (`κ < −0,9`, 10 km/h fölött) |
| M-ACC-LOW | teljes gáz csúszós felületen: `pad-flat`, a W06 `muScale` módosítója mind a négy keréken **rögzítve** 0,72 (nedves aszfalt nagyságrendje; a vízmélységgel számoló nedves modell a W13-é) | 0–100 ideje; viszonyítás: 5%-os lépésekben végigpróbált állandó gázállások legjobbja |
| M-LIFT-SPIN | 144 km/h, 0,09 rad kerékszög-lépcső (kormánysegéd 0), 2,5 s múlva gázelvétel | a legnagyobb úszási szög; érvénytelen, ha segéd nélkül 10° alatt marad (ekkor a kerékszög 0,01 rad lépésekben nő) |
| M-CORNER-12 | állandósult kanyar 120 km/h-nál 1,2 g-vel | a stabilitás-segéd beavatkozásainak száma |

**A/B jelentés** (`tools/ab-report`): két profilváltozat próbáit egymás mellé teszi táblázatban és görbéken (három egymás fölötti görbe: jel, kerékszög/fékhatás, yaw és sebesség), és kiemeli a küszöböt sértő eltéréseket. Állítás csak mért mennyiséggel tehető („rövid impulzusnál 30%-kal kisebb a yaw-csúcs"), „simább" jellegű megállapítás nem elfogadható.

**Emberi A–B–B–A jegyzőkönyv:** ugyanaz a vezető, autó, pálya és körülmény; változatonként három érvényes kör a két blokkjában együtt; feljegyzendő a hibák oka, a korrigálhatóság, a bemelegedési idő, a vezethetőségi pont (0 hiányzó, 1 prototípus, 2 vállalható, 3 saját referencia). Az űrlap a `02_NULLA_REGRESSZIO_ES_QA_KAPUK.md` 7.3 pontja. **Kizáró ok:** beragadó parancs, elveszett koppintás, ugrás eszközváltáskor.

### 4.8. Késleltetés-mérés

Négy mérőpont: (1) az esemény időbélyege (kontrollernél az előző lekérdezésé — ez a legrosszabb eset); (2) a tick, amelyben a parancs érvényesül; (3) annak a képkockának a kezdő időbélyege, amelyben a kerékszög első, 0,01°-nál nagyobb változását adó lépés lefutott; (4) a képkocka megjelenítési időbélyege. A lépések számítási ideje külön oszlop. A küszöb azért ilyen kicsi, mert billentyűnél az első lépés 120 km/h-n csak kb. 0,023° kerékszöget ad. A harness 200 billentyű- és 200 kontroller-eseményre eloszlást ír; kiszűrt esemény nincs.

**QG-HAND-04:** (3) − (1) minden eseményre ≤ egy lépés (8,3 ms) + a lépést futtató képkocka tényleges hossza (60 FPS-nél ≤ 25 ms). Az abszolút bélyegzés ezt minden fázisban teljesíti: a legrosszabb esemény épp a képkocka vége előtti, még nem esedékes lépésbe esik, és egy képkockát vár. A (4) − (1) értéke tájékoztató: a kép kirakása további legalább egy képkocka, ezért nem fér a kapuba, de a jegyzőkönyvbe kerül.

### 4.9. Újrakiosztás adatmodellje

Műveletek: kormány balra/jobbra, gáz, fék, kézifék, fel- és visszaváltás, DRS, ERS-bevetés és boxhívás (a W10 köti be), hátranézés, kameraváltás, szünet, visszahelyezés. Hozzárendelés eszköztípusonként; ütközés-felismerés (egy billentyű két művelethez); alapértelmezések visszaállítása; a hozzárendelések a felhasználói beállítások részei (mentés: W20).

**Alapkiosztás billentyűn** (RE-012; a két sáv eltérése itt feloldva, az UE-sáv kiosztása az irányadó): W/S vagy fel/le nyíl gáz és fék; A/D vagy bal/jobb nyíl kormány; szóköz kézifék; `E`/`Q` fel- és visszaváltás; `F` DRS (a legacy `E`-je megszűnik); bal Shift ERS; `B` box; `C` kamera; `V` hátranézés; `R` visszahelyezés; `Esc` vagy `P` szünet.

### 4.10. Költségvetés

Bemenet és segédek együtt ≤ 5 µs lépésenként autónként (D-REF), allokáció nincs. Húsz autóval ez ≤ 0,1 ms, a 20 autós lépés ≤ 1,3 ms-os keretének közös, ≤ 0,2 ms-os részéből (járműfizika ≤ 40 µs + AI ≤ 15 µs autónként a W06-ban és a W09-ben).

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. A `sim/vehicle` és a `sim/tire` nem módosítható. A profil- és segédréteg szimulációs időben számol; fali óra csak az eszközrétegben lehet. Az előjelek a 4.1 szerint, mindenhol jobbra pozitívak. Egyszerre egy réteget hangolj, és minden változtatást próbával igazolj. A bizonyíték helye `game/evidence/W07/<kapu>/`.

**T-W07-01 — Eszközréteg és tick-bélyegzés**
Cél: 4.2. Lépések: (1) a 2.2 S-01…S-05 pontjainak ellenőrzése a meglévő vázon, tételes hiánylista a `game/evidence/W07/gap-report.md`-be; (2) billentyű, kontroller, érintő kezelése; (3) bélyegzés abszolút időből, várakozó sorral; (4) él-megőrzés; (5) kvantált `InputFrame` a parancsnaplóba. Elfogadás: 5 ms-os koppintás egyetlen lépésen belül is pontosan egylépésnyi impulzust ad; ismétlődő lenyomás nem ad új élt; 2000 seedelt esemény 30/60/144 FPS-en és szabálytalan képkockaidőkkel azonos tickre kerül, egyik sem a már lefutott lépésre; a naplóból visszajátszott futás hash-e bitre azonos.

**T-W07-02 — Profil-séma és billentyűprofil**
Cél: 4.3. Lépések: séma mértékegységekkel; ráta-alapú rámpák szimulációs időben, normált parancsra; ellenirány nullátmenettel; szabályok (két irány, gáz+fék). Elfogadás: a rámpa a megadott időt követő első lépésben áll a célon (eltérés ≤ 1 lépés), 30/60/144 FPS-en azonosan; a nullátmenet a telemetriában látszik; a 9, illetve 10 lépéses koppintás `u` csúcsa 0,341 és 0,379 (± 0,001).

**T-W07-03 — Kontrollerprofil**
Cél: 4.4 első része. Lépések: holtzóna és görbe folytonos leképezése; ravaszok; rezgés-visszajelzés eseményekre; kalibrációs adatmodell. Elfogadás: a 4.4 három ellenőrző pontja 0,001 pontossággal; a leképezés a holtzóna mindkét határán folytonos és monoton; nem véges bemenet → 0, tartományon kívüli → a határérték.

**T-W07-04 — Kormány- és érintőprofil**
Cél: 4.4 többi része. Lépések: kalibráció és tartomány-leképezés; pedálgörbék; az erő-visszacsatolás korlátjának dokumentálása és a W06 nyomatékjelének kivezetése; érintő-leképezés. Elfogadás: szimulált eszközzel a 4.4 példája (x = 0,602 → 1,0) és a kalibráció szélső esetei (min = közép, fordított tengely) tesztelve; fizikai eszközös próba nélkül a jelentés a kormányt „nem támogatott" tételként rögzíti.

**T-W07-05 — Blokkolásgátló és kipörgésgátló**
Cél: a 4.5 beavatkozó mezőinek bekötése és első két segédje. Lépések: (1) a W06 4.13 mezőinek meglétét és semlegességi tesztjét ellenőrizd (ha hiányzik, a feladat megáll, a pótlás a T-W06-05 és -06 dolga), majd kösd be a láncot a négy kereket átlagoló kerülőút helyére; (2) szabályozók a mért kerékcsúszásra; (3) telítésvédelem; (4) szintek és osztályonkénti segédadat; (5) beavatkozás-csatornák. Tiltás: a gumi állapotának vagy paraméterfájljának olvasása a segédből. Elfogadás: kikapcsolt segédekkel a lánc kimenete bitre azonos a közvetlen parancséval; a W07-G5 blokkolásgátló- és kipörgésgátló-sora mindkét szinten.

**T-W07-06 — Stabilitás, kormánysegéd, automata váltó**
Cél: 4.5 többi része. Lépések: `K` és `a_ref` kimérése osztályonként az M-SKID-del; korlátozott referencia-modell; kerekenkénti fékimpulzus; sebességfüggő tartomány az ellenkormány-nyitással; ellenkormány-segéd; váltási logika hiszterézissel; csomagok. Elfogadás: a W07-G5 stabilitás-sora; előjelteszt: jobb- és balkanyarban, túl- és alulkormányzásnál (4 eset) a 4.5-ben megnevezett kerék kap féket; a tartomány 4.5-beli értékei 0,1° pontossággal; az automata váltó állandó 60, 80, … 240 km/h-nál, sebességenként 30 s alatt, az első 3 s után egyszer sem vált.

**T-W07-07 — Szabályok**
Cél: 4.6. Lépések: fókusz- és láthatóság-kezelés; lecsatlakozás; rajtzár-bemenet; aktív eszköz váltása. Elfogadás: W07-G4 (P-WS, P-FOCUS, lecsatlakozás és eszközváltás szimulált eszközzel); zárt hajtásnál teljes gázzal 5 s alatt az autó elmozdulása < 1 cm, a motorfordulat nő; a feloldás utáni első lépésben van hajtónyomaték.

**T-W07-08 — Telemetria, próbák, A/B jelentés**
Cél: 4.7. Lépések: csatornák; a hét próba és a négy segéd-manőver szkriptje a **teljes láncon, járműmodellel**; jelentés-generátor táblákkal és görbékkel; küszöb-ellenőrzés; a mérés érvénytelenségének jelzése. Elfogadás: `npm run test:sim -- probes` minden próbát futtat, és kilépési kódja hibát jelez, ha egy próba a küszöbén kívül van vagy érvénytelen; a jelentés két mintaprofilra elkészül.

**T-W07-09 — Késleltetés-mérés**
Cél: 4.8. Lépések: mérőpontok; harness; eloszlás-jelentés. Elfogadás: QG-HAND-04 a tulaj D-REF gépén mérve (addig HOLD); CI-ben a lépésszintű rész bizonyítva: a parancs tickjében a kerékszög már 0,01°-nál többet változik, és a bélyegzés miatti várakozás szimulált képkockaidőkkel ≤ 1 képkocka + 1 lépés.

**T-W07-10 — Újrakiosztás adatmodellje és alapprofilok**
Cél: 4.9 és az alapértelmezett profilfájlok. Lépések: műveletlista; hozzárendelések; ütközés-felismerés; a négy eszköz profilfájlja és a segédadat-fájl. Elfogadás: egységtesztek az ütközésre és a visszaállításra; az alapkiosztásban 0 ütközés; minden művelethez van billentyű; minden fájl átmegy a sémán.

**T-W07-11 — Hangolás és emberi próba előkészítése**
Cél: W07-G1, W07-G2 és a W07-G6 előfeltételei. Lépések: a próbák alapján a billentyű- és kontrollerprofil hangolása (egyszerre egy paraméter, A/B jelentéssel); a jegyzőkönyv és a futtatási útmutató a tulajnak (A = a 4.3–4.5 kiinduló értékei, B = a hangolt változat; blokkonként egy kivezető és legalább egy érvényes kör, változatonként összesen három). Tiltás: a fizikai paraméterek módosítása a profil hibájának elfedésére. Elfogadás: a 4.7 mindkét táblájának minden küszöbe teljesül a hangolt profillal; az útmutató szerinti program becsült ideje ≤ 30 perc: két eszköz × 10 kör × kb. 60 s a technikás hurkon, eszközönként két ellenőrző kör az oválon, és az űrlapok.

## 6. Kódminőségi elvárások

- A profil- és segédfüggvények tiszták: bemenet (minta, állapot, paraméter, lépésköz), kimenet (parancs, belső állapot); megjelenítő és DOM nélkül tesztelhetők.
- Egy profilban **egy** időbeli simítás lehet irányonként; második simító réteg hozzáadása review-n elutasítandó. A sebességfüggő tartomány egyetlen helyen, a kormánysegédben hat.
- A segédek nem írnak a járműállapotba és nem olvasnak tapadási „titkot" (relaxált csúszás, gumifájl, felület-szorzó): csak a `VehicleSensors`-t látják, vagyis azt, amit egy valós jármű szenzora is adna (kerékfordulat, hosszsebesség, yaw-ráta, kormányszög, úszási szög, gyorsulások), és a saját, osztályonkénti segédadatukat.
- Minden küszöb és ráta névvel, mértékegységgel, adatfájlban. Az eszköz- és segéd-azonosító validált szöveg, nem zárt felsorolás: új segéd (W10) típusmódosítás nélkül vehető fel.
- Lefedettség a `sim/input` és `sim/assist` alatt ≥ 85% sor, ≥ 75% ág.

## 7. Tesztterv

**1. Statikus:** típus, lint, profil-sémák; a `sim/input` és `sim/assist` nem importál DOM-ot.

**2. Egységtesztek**
- Leképezések: nem véges bemenet (NaN, ±végtelen → 0), tartományon kívüli érték, `|x| < d_b` (nem ad NaN-t), előjel-szimmetria, holtzóna-határ folytonossága, a görbe monotonitása, a 4.4 ellenőrző pontjai.
- Rámpák: a cél elérése a megadott időn belül, legfeljebb egy lépés eltéréssel; elengedés; ellenirány nullán át.
- Bélyegzés: az azonos eseménysor tickjei 30/60/144 FPS-en, szabálytalan képkockaidővel, szünet és időadósság után; él-megőrzés egy lépésen belüli lenyomás–felengedés–lenyomás sorra; ismétlődés-szűrés.
- Napló: kvantálás oda-vissza, 6 bájt képkockánként.
- Szabályok: két irány, gáz+fék mindhárom elsőbbségi beállítással, fókuszvesztés és a nyomva tartott gomb visszatéréskor, eszközváltás (nem középen álló kormányról is), zárt hajtás.
- Segédek: a blokkolásgátló a csúszási arányt az ablakban tartja szintetikus kerékmodellen; a kipörgésgátló integrálója telített kimenet alatt nem nő; a stabilitás referenciája egyenesben nulla, és a tapadási korlátot soha nem lépi túl; előjelteszt a négy esetre (jobb/bal × túl-/alulkormányzás); a kormánytartomány 4.5-beli értékei; az ellenkormány-nyitás csak `u·β > 0` esetén hat; a váltó hiszterézis-feltétele.
- Beavatkozó mezők: kikapcsolt segédekkel minden mező pontosan semleges, a járműlépés kimenete bitre azonos a közvetlen parancséval.
- Újrakiosztás: ütközés, visszaállítás.

**3. Determinisztikus szcenáriók:** a 4.7 hét próbája és négy segéd-manővere; P-FPS hash-egyezés; a W06 teljes manővercsomagja közvetlen paranccsal (az eredmény nem változhat a W06 arany-jelentéséhez képest); a P-STEP mindhárom járműosztállyal (tájékoztató a formula és a hypercar soraira, a W06 4.9 sávjaival összevetve).

**4. Integráció:** szimulált eszköz → teljes lánc → jármű az `apex-test` pályán; parancsnaplóból visszajátszva azonos eredmény.

**5. Böngészős füstteszt:** valódi billentyű-események a böngészőben → az autó elindul, kanyarodik, megáll; szimulált kontroller; fókuszvesztés.

**6. Képernyős és teljesítményteszt (D-REF):** késleltetés-eloszlás 200 eseményre billentyűvel és kontrollerrel.

**7. Kézi próba (a tulaj):** A–B–B–A jegyzőkönyv billentyűvel és kontrollerrel az `apex-test` technikás hurkán, szárazon, „Normál" csomaggal; változatonként három érvényes kör; utána a választott változattal eszközönként két ellenőrző kör az `apex-oval` pályán. A „Profi" csomag kipróbálása ajánlott, nem kapufeltétel.

## 8. QA-kapuk

**Belépési kapuk:** W06 kilépési kapui PASS (a D-REF gépet kérő W06-G4 lehet dokumentált HOLD).

**Kilépési kapuk:**

| Kapu | Mérőszám | Küszöb | Mérés | Bizonyíték |
|---|---|---|---|---|
| QG-HAND-01 | teljes, lépcsős analóg kormány (kontroller-profil, kormánysegéd 1, más segéd ki), GT3, 120 km/h, száraz | yaw 63% 80–180 ms alatt, túllövés ≤ 15% | `npm run gate -- QG-HAND-01 --sprint W07 --car gt3` (P-STEP a teljes láncon) | `game/evidence/W07/QG-HAND-01/` |
| QG-HAND-04 | él → első szimulációs válasz (4.8), 200 billentyű- és 200 kontroller-esemény | minden esemény ≤ 1 lépés + 1 képkocka | `npm run gate -- QG-HAND-04 --sprint W07 --profile D-REF`; CI-ben ugyanez `--profile CI`-vel csak a lépésszintű rész | `game/evidence/W07/QG-HAND-04/` |
| W07-G1 | billentyűs lépcső, kormánysegéd 1, GT3, 120 km/h | yaw 63% 120–260 ms alatt, túllövés ≤ 15% | `npm run gate -- W07-G1` (P-STEP billentyűprofillal) | `game/evidence/W07/W07-G1/` |
| W07-G2 | 80 ms koppintás billentyűvel és kontrollerrel, 120 km/h | mindkét fázisban, 1 s múlva: oldalelmozdulás 0,2–1,2 m, iránytörés ≤ 3°, megmaradó yaw-ráta ≤ 0,5 fok/s | `npm run gate -- W07-G2` (P-TAP80) | `game/evidence/W07/W07-G2/` |
| W07-G3 | képkockasebesség-függetlenség | P-FPS: a telemetria és az állapot-hash tickre azonos 30/60/144 FPS-en és szabálytalan képkockaidővel | `npm run gate -- W07-G3` | `game/evidence/W07/W07-G3/` |
| W07-G4 | szabályok | P-WS, P-FOCUS, lecsatlakozás, eszközváltás: 0 maradó parancs; zárt hajtásnál < 1 cm elmozdulás | `npm run gate -- W07-G4` (szcenárió + füstteszt) | `game/evidence/W07/W07-G4/` |
| W07-G5 | segédek hatása, alacsony és magas szinten | blokkolásgátló: fékút ≤ 1,05 × a W06 modulált fékútja (200 és 100 km/h-ról), kerekenként összesen ≤ 0,15 s blokkolás 10 km/h fölött; kipörgésgátló: M-ACC-LOW ideje ≤ 1,10 × a legjobb állandó gázállásé; stabilitás (magas): M-LIFT-SPIN legnagyobb úszási szöge legalább 30%-kal kisebb, M-CORNER-12-n 0 beavatkozás | `npm run gate -- W07-G5` (segéd-manőverek) | `game/evidence/W07/W07-G5/` |
| W07-G6 | emberi A–B–B–A próba | vezethetőségi pont ≥ 2 billentyűvel és kontrollerrel is; nincs kizáró ok (4.7) | a tulaj futtatja a D-REF gépen, a `02_…` 7.3 űrlapjával | `game/evidence/W07/W07-G6/` (űrlap + telemetria) |

Érvénytelen mérés (4.7: be nem állt végérték, nem kiprovokált kipörgés, nem naplózott segédszint) eredménye NOT RUN, és a javított beállítással meg kell ismételni. A QG-CODE-02 a `sim/input` és a `sim/assist` alatt is számít.

A W07-G6 és a QG-HAND-04 képkocka-része a tulaj futtatásáig NOT RUN; a sprint ekkor HOLD.

## 9. Nulla-regresszió ellenőrzőlista

Minden korábban PASS kapu a jelölt builden újrafut és PASS marad (`npm run gate -- all`, QG-REG-01); a korábban HOLD vagy NOT RUN sorok állapota nem romolhat:

- [ ] W01: QG-CODE-01, QG-BUILD-01, QG-STAB-01, W01-G1…G4.
- [ ] W02: QG-SIM-01, QG-SIM-02, QG-CODE-02, QG-CODE-03, W02-G1…G4.
- [ ] W03: QG-STAB-01, QG-STAB-02, QG-STAB-04, QG-PERF-01, W03-G1…G6.
- [ ] W04: QG-LOAD-02 (asset-rész), QG-LEGAL-01, QG-MEM-02, W04-G1…G5.
- [ ] W05: QG-CODE-02, QG-RACE-01 (infrastruktúra), QG-STAB-02, W05-G1…G6.
- [ ] W06: QG-SIM-01, QG-CODE-02, QG-HAND-01 (fizikai szint), QG-HAND-02, QG-HAND-03, W06-G1…G6.
- [ ] A W06 arany manőver-jelentései **bitre változatlanok**: a fizikai mag nem módosult, a manőverek közvetlen parancsot használnak.
- [ ] Az SC-DET-01 és a kontrollpályák arany-hash-ei változatlanok.
- [ ] Új arany-referenciák: a hét próba és a négy segéd-manőver telemetria-összesítője profilonként és segédszintenként. Profil- vagy segédadat változása viselkedésváltozás: külön PR, A/B jelentéssel.
- [ ] A `selftest:gates` bővült: fali óra a `sim/input` alatt; DOM-import a segédrétegben; gumifájl vagy relaxált csúszás olvasása a segédrétegből.
- [ ] A legacy tiltott útvonalai érintetlenek.

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| A billentyűprofil hangolása szubjektív vitává válik | elhúzódó sprint | döntés csak próba-adatból és A–B–B–A jegyzőkönyvből; a profil adatfájl, gyorsan cserélhető |
| A kontroller-interfész böngészőnként eltér | hibás tengelyek | szabványos kiosztás az alap; kézi hozzárendelés; a tesztelt eszközök listája a dokumentációban |
| Nincs valódi erő-visszacsatolás a weben | csalódás kormánnyal | őszinte közlés; a nyomatékjel kivezetve a jövőre; rezgés-visszajelzés |
| A segédek elfedik a fizikai modell hibáját | hamis jó érzet | a manőverek segéd nélkül is a W06 sávjaiban maradnak (regressziós pont) |
| Az esemény-időbélyeg és a képkocka-időbélyeg órája böngészőnként eltér | elcsúszó vagy késő parancsok | a már lefutott lépésre eső minta a következő lépésre kerül, és a „késett parancs" számláló (W02) mutatja; egységtesztek ismert időbélyegekkel |
| A kormánytartomány túl szűk vagy tág egy új autóhoz | tompa vagy túllövő kormány | osztályonkénti `a_ref` az M-SKID-ből; a P-STEP mindhárom osztállyal fut; `k_t` a játékosnál is állítható |
| Nedves pályán a száraz `a_ref` túl nagy referenciát ad a stabilitás-segédnek | későn avatkozik be, vagy alulkormányzást lát | a segéd nedves hatása ebben a sprintben nincs kapuzva; a segédadat sémája nedves sort is fogad, értékét a W13 nedves szcenáriói adhatják |
| A tulaj nem futtatja az emberi próbát | a vezethetőség nincs igazolva | a sprint HOLD-ban zár; a W09 a W07-G6 PASS vagy dokumentált HOLD állapotával indulhat, kiadás HOLD mellett nincs |

**Visszaállás:** (1) hibás hangolás: a profil- vagy segédadat-fájl előző változatának visszaállítása, utána a QG-HAND-01 és a W07-G1, -G2, -G5 újrafuttatása; (2) hibás segéd: a szintje a csomagokban „ki", a W06 manőverei e nélkül is a sávjukban vannak; (3) hibás réteg: a sprint PR-jeinek visszavonása. A fizikai mag nem változik, ezért a W06 arany-hash-ei előtte és utána azonosak; ezt a W06-csomag újrafuttatása bizonyítja.

## 11. Leadandók és Definition of Done

**Leadandók:** eszközréteg; `sim/input` profilok és `sim/assist` segédek; négy profilfájl és a segédadat-fájl sémával; hét próba, négy segéd-manőver és A/B jelentés-generátor; késleltetés-harness; újrakiosztás adatmodellje; a tulajnak szóló vezetési jegyzőkönyv és útmutató; `game/evidence/W07/`.

**Kész, ha:**

- [ ] a T-W07-01…11 lezárva, bizonyítékkal;
- [ ] QG-HAND-01, W07-G1…G5 **PASS**, a QG-CODE-02 a `sim/input` és a `sim/assist` alatt is teljesül;
- [ ] QG-HAND-04 és W07-G6 PASS a tulaj mérésével, vagy dokumentáltan NOT RUN és a sprint HOLD;
- [ ] a 2.2 minden S-tétele lezárva;
- [ ] a 9. fejezet listája kipipálva;
- [ ] a `plans/README.md` állapottáblája frissítve.

## 12. Függelék

### 12.1. Típusvázlatok

```ts
type DeviceId = string;                  // validált: keyboard, gamepad, wheel, touch

interface RawInputSample {
  readonly tick: number;                 // a bélyegzés eredménye
  readonly device: DeviceId;
  readonly action: InputAction;
  readonly value: number;                // nyers: 0/1 vagy −1…1
  readonly edge: 'down' | 'up' | 'none';
}

interface DriverCommand {                // a profil vagy az AI (W09) kimenete
  steer: number;                         // −1…1, jobbra pozitív
  throttle: number; brake: number; handbrake: number;     // 0…1
  gearRequest: -1 | 0 | 1; drs: boolean;
}

interface InputFrame extends DriverCommand {   // a napló egysége (W20), 6 bájtra kvantálva
  readonly tick: number;
  buttons: number;                       // váltás, DRS, ERS, visszahelyezés bitjei
}

interface InputProfile {
  reset(): void;                         // semleges állapot, rámpa nélkül
  step(samples: readonly RawInputSample[], stepDtSec: number, out: DriverCommand): void;
}

interface VehicleSensors {               // az előző lépés végén mért értékek, jobbra pozitív
  speedMps: number; yawRateRadPs: number; bodySlipRad: number;
  roadWheelAngleRad: number; latAccelMps2: number; longAccelMps2: number;
  readonly wheelSpeedRadPs: Float64Array;   // 4 kerék, a W06 kerék-sorrendjében
  engineRpm: number; gear: number;
}

interface Assist {
  readonly id: string;                   // validált: steerHelp, brakeAssist, esc, tc, abs, autoGear, …
  reset(): void;
  /** Helyben módosítja a W06 VehicleCommand-ot (W06 12.1); a beavatkozás mértékét adja vissza (0…1). */
  apply(sensors: VehicleSensors, stepDtSec: number, cmd: VehicleCommand): number;
}
```

A lánc a `DriverCommand` mezőit átmásolja a `VehicleCommand`-ba, a beavatkozó mezőket semlegesre állítja, a `driveScale`-t a versenybíró jeléből tölti, majd a segédeket a 4.5 sorrendjében futtatja.

### 12.2. A késleltetések számvetése (billentyű, GT3, 120 km/h)

| Forrás | Nagyságrend | Hol mérhető |
|---|---|---|
| Esemény → szimulációs lépés | ≤ 8,3 ms + a képkocka maradéka | QG-HAND-04 |
| Profil-rámpa a kitérés 63%-áig | 0,14 s (0,63 × 0,22 s); a teljesig 0,22 s | `steer_profile` csatorna |
| Kormánymű | 30 ms időállandó | `wheel_angle_deg` |
| Gumi-relaxáció | `σ/v` ≈ 0,4 m / 33 m/s ≈ 12 ms | csúszási szög |
| Jármű yaw-tehetetlensége | 60–100 ms | `yaw_deg_s` |

Az időállandók nem adódnak össze pontosan (a rámpa közben a jármű már fordul); a lánc modellen mért eredője 233 ms, a kontrolleré 117 ms (12.4), mindkettő a kapu sávjában.

A rétegek külön láthatók; ha a válasz lassú, a naplóból megmondható, melyik réteg a felelős — ez a különbség a legacy hat, egymásba olvadó fokozatához képest.

### 12.3. A legacy megfelelői

| Legacy megoldás | Új megoldás |
|---|---|
| hat egymásra rakott fokozat | egy profilréteg + fizikai késések |
| tapadás-alapú kormánylevágás, ellenkormányra is | csak sebességtől függő, állítható, kikapcsolható tartomány, amely ellenkormánynál nyílik |
| fali órás rámpa képkockánként | ráta szimulációs időben, lépésenként |
| gáz és fék mindig a digitális profilból, analóg görbe a fizikában | eszközönkénti profil adatfájlból |
| segédszint kill-switchből | segédcsomagok a beállításokban, beavatkozás-kijelzéssel |

### 12.4. A kapuk teljesíthetőségének ellenőrzése

Tervellenőrző számítás a `main` ágon élő járműmodellel (`699b8be`, GT3, sík, száraz, 120 Hz), szkriptelt paranccsal. **Tájékoztató adat, nem kapu-bizonyíték**: azt igazolja, hogy a küszöbök a 4. fejezet kiinduló értékeivel együtt elérhetők, a korábbi tervértékekkel pedig nem voltak azok.

| Mérés | Változat | Eredmény | Küszöb |
|---|---|---|---|
| P-STEP, kontroller, 120 km/h | teljes végkitérés (31,5°) | 63%: 33–42 ms, túllövés 74–87% | 80–180 ms, ≤ 15% |
| ugyanaz | 4.5 tartománya (2,5°) | 63%: 117 ms, túllövés 10,5% | ugyanaz |
| P-STEP, billentyű, 120 km/h | a végkitérés 72%-a, abszolút rámpa | 63%: 67–83 ms, túllövés 81–169% | 120–260 ms, ≤ 15% |
| ugyanaz | 4.3 normált rámpája + 4.5 tartománya | 63%: 233 ms, túllövés 9,6% | ugyanaz |
| P-TAP80, billentyű | a végkitérés 72%-a, abszolút rámpa | 3,2 m, 8,0° iránytörés | 0,2–1,2 m, ≤ 3° |
| P-TAP80, billentyű / kontroller | 4.3 + 4.5, 9–10 lépés | 0,26–0,32 / 0,90–0,99 m; 0,8° / 2,3°; megmaradó yaw-ráta < 0,01 fok/s | ugyanaz, ≤ 0,5 fok/s |
| P-REV, billentyű / kontroller | 4.3 + 4.5 | túllövés 12,6 / 14,5% | ≤ 20% |
| M-BRK-200 (modulált: 91,1 m) | szabályozás a relaxált csúszásra | 96,7–108,6 m | ≤ 95,6 m |
| ugyanaz | szabályozás a mért kerékcsúszásra, magas / alacsony | 90,5 / 92,0 m, 0 s blokkolás | ≤ 95,6 m, ≤ 0,15 s |
| M-ACC-LOW (legjobb állandó gáz: 5,43 s) | kipörgésgátló magas / alacsony; teljes gáz nélküle | 4,95 / 5,28 s; 6,95 s | ≤ 5,97 s |
| M-LIFT-SPIN, legnagyobb úszási szög | segéd nélkül / magas szinten | 41,7° / 5,1° | legalább −30% |

**Miért nem lehet a P-TAP80 feltétele az eredeti irány visszaállása:** az autónak nincs iránytartó ereje. Az impulzus után a yaw-ráta nullára cseng le, de az addig összegyűlt irányszög megmarad. 1 s alatt 0,3 m oldalelmozdulás 33 m/s-nál átlagosan 0,5° irányszöget jelent, 1,2 m pedig 2°-ot, ezért a korábbi „0,3–1,2 m" és „az irány ±0,5°-on belül visszatér" feltétel együtt nem teljesíthető. A helyes követelmény: az irányváltás korlátos, és utána az autó egyenesen halad.

**Miért nem az M-LIFT yaw-túllövése a stabilitás-segéd mérőszáma:** a tapadási határon belüli gázelvételnél a GT3 segéd nélkül is csak 7–13%-ot lő túl, ebbe a segédnek nem kell beavatkoznia; a kipörgésbe vezetett autó yaw-rátája pedig már a gázelvétel előtt elszalad, így a hányados (1%) semmit nem mutat. Az úszási szög mindkét esetben értelmes mérőszám.
