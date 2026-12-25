# W11 — Világítás és anyagok: HDRI, kaszkádolt árnyék, expozíció, PBR mesteranyagok

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | Web |
| Előfeltétel | W03 (renderer-alap, lezárt render-ADR), W04 (asset-pipeline: textúrák, HDRI). Nem belépési feltétel, de egyes tételekhez kell: W05, W08, W09, W10 — a 4.9 mondja meg, mihez, és mi helyettesíti addig |
| Érintett könyvtárak | `game/src/render/lighting/**`, `game/src/render/materials/**`, `game/src/render/passes/**`, `game/src/game/**` (bekötés), `game/src/debug/**` (hibakereső nézetek), `game/assets-src/hdri/**`, `game/assets-src/texture-set/**`, `game/data/graphics/**`, `game/data/licenses.json`, `game/data/tracks/apex-oval/environment.json` (fények, szondák), `game/schemas/**`, `game/tools/materials/**`, `game/tools/gates.json`, `game/docs/adr/**`, `game/tests/**`, `game/evidence/W11/**` |
| Tiltott területek | a legacy (alapvonal: `699b8be`); `game/src/sim/**` és a pályák `track.json` fájljai; canvasra rajzolt textúra és kódból generált „környezettérkép" a játékban |
| Kapcsolódó hibák | DEF-020, DEF-021, DEF-023, DEF-005, DEF-046 |
| Kapcsolódó kapuk | QG-VIS-02, QG-PERF-01, QG-STAB-02, QG-STAB-04; az új assetek és a preset-váltás miatt újra: QG-LEGAL-01, QG-MEM-02; sprintkapuk: W11-G1…G6 |
| Átvett elemek | RE-007 (a napszak-presetek hangulat-leírása: aranyóra, eső, éjszaka — célként, szám és shader nélkül); tanulságként RE-028 (hiányzó anyagmező), RE-040 (kiégett éjszakai kép), RE-041 (átúsztatás közben készült képernyőkép) |
| Közös szabályok | `plans/KOZOS_ALAP.md`, `plans/SPRINT_TERKEP.md` W11 szakasza; a kézikönyv 8. és 9.2 pontja |

## 1. Cél és eredmény

**Cél:** fizikailag következetes fény és anyag, amely **kalibrálható**. A célképek minőségének alapja nem effekt, hanem az, hogy a fény valódi égboltból jön, az árnyék stabil és a kocsit a talajhoz köti, az aszfalt, a festék, az üveg és a gumi pedig egymástól megkülönböztethető anyag.

**Mérhető eredmények:**

1. A kalibrációs jelenet 18%-os szürke gömbje minden napszak-preseten a 4.1 táblájának sávjába esik (W11-G2); az arany-képek rögzítve (QG-VIS-02).
2. A kaszkádolt árnyék lassú kameramozgásnál nem „úszik": rögzített világpontok árnyéktényezőjének időbeli szórása ≤ 0,005 (W11-G3).
3. Minden anyag átmegy a paraméter-validátoron (az aszfalt nem fém, a színek fizikai tartományban; W11-G4), és minden preseten, minden profilon 0 a nem véges képpont (QG-STAB-04).
4. A pálya közeli felületeinek területre számolva legalább 95%-a megfelel a texel-sűrűség szabványnak (W11-G5).
5. A kontrollpálya világítással és 20 autóval a képkockaidő-költségvetésen belül marad D-REF, D-MIN és M-REF gépen, és marad hely a W12 lépéseinek (QG-PERF-01, 4.8).

**Nem cél:** élsimítás, környezeti takarás, képernyőtéri tükröződés, bloom, köd (W12); nedves felületek (W13 — az aszfalt-anyag bemenetei előkészítve); a hős-autók és pályák végleges tartalma (W14–W16).

## 2. Kiinduló állapot

- **A környezeti fény kódból készül, nem mért égboltból** (DEF-020). Két forrása van. Az első egy 8 bites, vászonra rajzolt színátmenet: [index.html:6113] `const c=document.createElement("canvas");c.width=512;c.height=256;`. A második, a legtöbb pályán ezt felülíró modul képletből számol fél-lebegőpontos égboltot, napkoronggal és színes foltokkal: [index.html:38348] `const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.HalfFloatType);`; a hívásból a hó és a sivatagi pálya marad ki: [index.html:38558] `if(w!=="snow"&&currentTrack.id!=="desert-highway")apexLightGI.apply(w,currentTrack.id);`. HDRI-fájlt a kód nem tölt be. A nagy fényességtartomány tehát részben megvolt; a valódi égbolt és a kalibráció hiányzott.
- **Egyetlen, nem kaszkádolt árnyéktérkép.** A fedett terület fél szélessége 40, 52 vagy 68 m, azaz a játékos autója körül 80–136 m széles négyzet: [index.html:6058] `const ext=q==="high"?68:q==="low"?40:52;      // szűkebb ortho = finomabb texel` (DEF-021). A texel `high` minőségen (2048²) 6,6 cm, `auto` és `medium` minőségen (1024²) 10,2 cm, `low` minőségen (512²) 15,6 cm; a négyzeten kívül nincs vetett árnyék.
- **Ritkított árnyék-frissítés:** [index.html:5110] `renderer.shadowMap.autoUpdate=false; // sprint40/29: perf29FrameTick utemezi`, és a `high`-nál alacsonyabb minőségen csak minden második vagy harmadik képkockán: [index.html:23994] `shadowEvery: {high: 1, medium: 2, auto: 2, low: 3},`. A térkép a mozgó autókat is tartalmazza, ezért az árnyékuk a kihagyott képkockákon a régi helyükön marad.
- **Színkorrekció a kész képen, élsimítással, vignettával és napfolttal egy lépésben;** a túlcsorduló színt a legnagyobb csatornával osztja, ezért a csúcsfény nem fut fehérbe: [index.html:5309] `" float mx=max(c.r,max(c.g,c.b));if(mx>1.0)c/=mx;c=max(c,vec3(0.0)); return c+(n-0.5)/255.0;}",`.
- **Expozíció-simítás védelem nélkül:** [index.html:6308] `renderer.toneMappingExposure=exposureSm;` — végesség-ellenőrzés nincs, egyetlen NaN a simított értékben végleg ott marad. Az éjszakai kép ki is égett, mert az éjszakai expozíció volt [ITERATION_LOG.md:2323] `a legmagasabb minden napszak közül` (RE-040).
- **Szonda-sütés a főciklusból** (három pályán), képkockánként egy szonda, a futam alatt is: [index.html:44634] `if(sgProbe2)sgProbe2.tick(dt);`.
- **Rajzolt textúrák és kódból épített geometria:** a fájlban 32 vászon-textúra és 782 hálóanyag-konstruktor van; az `onBeforeCompile` 36 helyen fordul elő, ebből 15 tényleges futásidejű shader-felülírás (DEF-023).
- **A fejlesztők saját értékelése:** [CHANGELOG.md:9] `~20-27/60, kapu 42 — nem cinematic kész.`

**Ami átvehető:** a presetek hangulata (RE-007: [index.html:37938] `golden: _preset({`), és az árnyékablak texel-rácsra kerekítésének elve ([index.html:6292] `_snap.addScaledVector(_sunRight,Math.round(rx/texel)*texel-rx)`) . A legacy ablaka emellett állandó méretű; a kaszkádoknak a két feltételt együtt kell teljesíteniük (4.3).

**Az új váz állapota (`main`, `699b8be`, 2026-12-22).** A sprint első változata él: tiszta számítások és adatok (`render/lighting`, `render/materials`, `data/graphics/lighting-presets.json`, `cascade-profiles.json`, `materials.json`), megjelenítés nélkül. Forrásolvasás eredménye, nem állapotítélet; kaput csak bizonyíték zár.

| # | Megfigyelés | Teendő |
|---|---|---|
| V-01 | Egyetlen közös `evidence/W11/result.json` van, `nogit-20261222` azonosítóval, HOLD státusszal: G1 és G6 HOLD, G2, G3, G5 NOT RUN, G4 „gépi rész". SHA nélkül a 02-es fájl É1 szabálya szerint érvénytelen | minden kapu újramérendő, kapunként külön könyvtárba |
| V-02 | A két modult a `src` többi része nem importálja: árnyék, képalapú fény és mesteranyag még nem jut a képre | T-W11-02…08 |
| V-03 | A preset azonosítója zárt felsorolás; a borult preset kitalált napirányt és 0,6-os napot kap, pedig a W04 4.5 nap nélküli HDRI-hez nem ad nap-metaadatot | 4.2, 12.1; T-W11-02 |
| V-04 | A végesség-szabály a `clearcoatRoughness` és az `alphaTest` mezőt nem nézi, több mező elhagyható — ez a DEF-046 mintája. Az eszköz (`validate.mjs`) saját, szűkebb szabálymásolatból dolgozik. Fém alapszínére nincs szabály | egyetlen szabálykészlet, 4.5; T-W11-09 |
| V-05 | A texel-megfelelés darabszámra számol, nem területre; a preset-, a kaszkád- és az anyagadat TypeScriptben és JSON-ban is él | 4.5, 6.; T-W11-09 |
| V-06 | Az árnyékablak mérete nincs a legnagyobb látószöghöz rögzítve, a ritkított kaszkádban az autók árnyéka is ritkulna | 4.3; T-W11-03 |

**A célképek közös nevezője** (a tulaj által megadott képek alapján): egyetlen, olvasható kulcsfény hosszú, lágy szélű árnyékkal; valódi égbolt-tükröződés a fényezésen; az aszfalton látható mikroszerkezet, gumicsík és nagyléptékű foltosság; a nedves és száraz felület eltérő érdessége; éjszaka helyi lámpák meleg és hideg színhőmérséklettel. Ezek mind e sprint és a W12–W13 tárgyai.

## 3. Hatókör

**Benne van:** színkezelés és HDR-lánc fotometriai egységekkel; tónusleképezés (ADR); expozíció; képalapú megvilágítás valódi HDRI-kből napszak-presetekkel; mélység-előmenet az érintkezési árnyékhoz; helyi tükröződés-szondák; nap és kaszkádolt árnyék; érintkezési árnyék; éjszakai helyi fények stratégiája (ADR méréssel); PBR mesteranyagok; texel-sűrűség szabvány és ellenőrző; anyagparaméter-validátor; hibakereső nézetek; kalibráció és arany-képek; a kontrollpálya nappali „öltöztetése" az új anyagokkal.

**Nincs benne:** utófeldolgozó effektek (W12); eső és nedvesség (W13); pálya- és autótartalom (W14–W16).

## 4. Műszaki specifikáció

### 4.1. Színkezelés, HDR-lánc, expozíció

- A megvilágítás lineáris, jelenet-referált térben számolódik fél-lebegőpontos célpufferbe (W03); a megjelenítési transzformáció (tónusleképezés + sRGB) a lánc legvégén, egyszer történik.
- **Egységek.** Minden preset megad egy viszonyító megvilágítást (`refIlluminanceLux`, a továbbiakban `E_ref`; kiinduló adat: nappal 100 000 lux, éjszaka 200 lux). A jelenet számai ehhez képest értendők:

| Mennyiség | Átváltás |
|---|---|
| megvilágítás (lux) | `E_rel = E / E_ref` |
| szórt felület, ρ alapszínnel | `L_rel = ρ · E_rel` |
| világító felület (cd/m²) | `L_rel = π · L / E_ref` |
| pontszerű lámpa (cd), `d` méterről, merőlegesen | `E_rel = I / (d² · E_ref)` |

  Példa: egy 5000 cd/m²-es féklámpa nappal 0,16, éjszaka 79 egység — ettől ragyog éjszaka, nappal nem (a W12 4.5 bloomja erre a kalibrációra épül). **π-csapda:** ha a könyvtár szórt tagja ρ/π, az irányfény átadott ereje `π · E_rel`; a kihagyott π a szürke gömböt 118-ról 68-ra, a kétszer számolt 198-ra viszi.
- **Kalibrációs konvenció.** A mérték a W03 4.11 jelenetének 18%-os szürke gömbjén egy rögzített folt: középpontjában a normál `n_ref`, sugara a gömb vetített sugarának 10%-a. Ha van kulcsfény, `n_ref` felé mutat, és az ég úgy van elforgatva, hogy a fény azimutja 45°-ra legyen a kamera irányától; ha nincs, `n_ref` a kamera felé, 45°-ban felfelé néz. A skálatényező a HDRI metaadatából és gömbi harmonikusaiból (W04 4.5) jön, nem kézi becslésből:

  `k = E_cél / (E_nap · max(0, n_ref · s) + E_ég(n_ref))`, ahol `E_cél = lin(greyTargetSrgb) / (0,18 · 2^exposureEv)`

  `sunIntensity = k · E_nap`, `envIntensity = k`. Példa: `E_nap` = 85 000, `E_ég` = 15 000 (a HDRI saját egységében), `E_cél` = 1 → `k` = 10⁻⁵, a nap 0,85, az ég 0,15 egység. Kézzel megadott (`authored`) fénynél a `sunIntensity` adott, és `k = (E_cél − sunIntensity) / E_ég(n_ref)`.

| Preset (kiinduló készlet) | Kulcsfény (`sunSource`) | A szürke folt célja (sRGB) | Elfogadott sáv |
|---|---|---|---|
| `day-clear` | `hdri` | 119 | 110–128 |
| `overcast` | `none` | 119 | 111–127 |
| `golden-hour` | `hdri` | 112 | 104–120 |
| `dusk` | `hdri`, vagy `none`, ha a nap a horizont alatt van | 88 | 80–96 |
| `night-city` | `authored` (hold) vagy `none` | 52 | 44–60 |

  A mérés, az arany-képek és a QG-VIS-02 idejére az automata expozíció ki van kapcsolva: ±1 fényérték a 118-as szürkét 85 és 162 közé engedné. Az 52-es éjszakai cél `E_rel` = 0,19-et jelent; ebben a lámpa nélküli háttérfényben a 0,08-as aszfalt 33, a gumifal 12 sRGB, tehát az éjszakai ≤ 2%-os feketeküszöb (5/255) lámpa nélkül is tartható.
- **Tónusleképezés (ADR-005):** jelöltek: filmes görbe, semleges görbe, modern, telítettséget jobban őrző görbe. Minden jelölt `T*(x) = T(s · x)` alakban fut, `s` úgy választva, hogy `T*(0,18) = 0,18`. E nélkül a szürke a három görbén 127, 105 és 128 sRGB (12.4), tehát a semleges görbe hibátlan fénnyel is kiesne a nappali sávból. **Kizáró feltétel:** telített piros, kék és bíbor rámpán, −2…+4 fényérték között, amíg a szín telítettsége (OkLab C) ≥ 0,05, a színezet eltolódása ≤ 15°. **Rangsor** a megmaradók között: (1) a szürke 10- és 50-szeresének távolsága a kész képen (a fényezés és az ég csúcsfényei ne mosódjanak össze), (2) a középtónus meredeksége 0,18-nál, (3) a tulaj választása három célkép-helyzetről (nappali kontrollpálya, aranyóra, éjszakai mérőjelenet), a görbék nevének ismerete nélkül. A választott görbe CPU-oldali tiszta függvénye is elkészül, mert a W03 4.11 színtábla-ellenőrzése abból számol.
- **Színkorrekció:** pályánkénti LUT a tónusleképezés és az sRGB-kódolás után, **korlátozott erősséggel**: a W03 színtáblájának 24 mezőjén csatornánként legfeljebb `gradeMaxDeviation` = 0,15 (38/255) eltérés a semlegestől; ennél erősebb LUT-ot a validátor elutasít (a W16 4.3 erre a korlátra hivatkozik). A kézikönyv 11. fejezete szerint a pálya arculata nem egy globális szűrő.
- **Expozíció:** `EV = exposureEv + EV_pálya + c`; az első kettő kézi alapérték, `c` a választható automata korrekció:

  `c → clamp(log₂(L_ref / L_mért), −R, +R)`, `R = autoExposureRangeEv` ≤ 1

  `L_mért` a HDR jelenetpuffer **expozíció előtti** fénysűrűségének súlyozott mértani átlaga; `L_ref` ugyanez a preset mérőállásán, így ott `c` = 0. Sötétebb képnél `c` pozitív, a kép világosodik. Az expozíció után mért érték a szabályozó saját kimenetét is tartalmazná, és a korrekciónak csak a fele valósulna meg. Súly: Gauss-folt a kép közepén (σ = a képmagasság 20%-a), az égbolt és a kép felső 30%-a nélkül; a HUD külön DOM-réteg, a pufferben nincs benne.
  - `c` másodpercenként legfeljebb 0,6-et nő (világosodás) és 1,2-et csökken (sötétedés); mindkettő adat, a lépés a megjelenítési időből (≤ 0,1 s-ra vágva) számolódik, ezért képkockasebességtől független.
  - Kameramód-váltáskor az állapot megmarad: a váltás utáni képkockán a változás legfeljebb 1,2 · dt (60 FPS-nél 0,02 fényérték).
  - Nem véges vagy nem pozitív `L_mért` esetén `c` változatlan; a kiírt érték mindig véges.
- **Túlcsordulás-korlát.** A fél-lebegőpontos puffer 65 504 fölött végtelent tárol, és az a QG-STAB-04 szerint hiba. A tükröző csúcs merőlegesen `L_rel = F · E_rel / (4 · r⁴)` (`r` az érdesség): r = 0,05-nél 40 000 · F · E_rel. Napfényben (0,85) ez legfeljebb 34 000, éjszaka viszont egy 20 000 kandelás lámpától 3 m-re (`E_rel` = 11) 440 000 · F. Ezért a tükröző tag minden profilon 32 bites pontossággal számolódik, és az anyag kimenete a pufferbe írás előtt 60 000-nél vágott. A vágás a NaN-t nem tüntetheti el: a W03 4.10 önpróbájának a vágással együtt is buknia kell.

### 4.2. Képalapú megvilágítás

- **Források:** szabad felhasználású HDRI-k napszak-presetenként: tiszta nappal, borult, aranyóra, alkony, éjszakai város. Mindegyik leíróval (`assets-src/hdri/<azonosító>/asset.json`) és licenc-bejegyzéssel (`data/licenses.json`).
- **Előkészítés (W04 4.5):** előszűrt tükröződési lánc és diffúz besugárzás (kilenc együtthatós gömbi harmonikus) offline; a nap iránya és megvilágítása metaadat, a korong a térképből kivonva. Két következménye van:
  - a háttéren a napkorongot külön kell kirajzolni a metaadatból, különben a tükörképen és az égen sincs nap;
  - nap nélküli HDRI-hez (`hasSun: false`) nincs metaadat, és a preset sem talál ki helyette: `sunSource: 'none'`, irányfény és kaszkád nélkül. A holdfény `authored`: kézzel megadott, így is jelölt adat.
- **Negatív besugárzás:** a kilenc együtthatós közelítés erősen irányított fénynél (éjszakai város) az ellenoldalon a csúcs −3,7%-áig negatívba megy. A kiolvasott érték 0-nál alulról vágott; negatív szín nem juthat hatványozásba (NaN).
- **Illesztés:** az égbolt csak a függőleges tengely körül forgatható, a pályaadat azimutjára; a napmagasság a HDRI-é, elforgatni nem lehet. A környezeti intenzitás a 4.1 szerint.
- **Preset-keverés bemenete:** a megjelenítő két környezeti térképet, két együttható-készletet és két napot fogad egy 0–1 súllyal; ebben a sprintben a súly 0. A W13 4.9 átmenetei erre épülnek.
- **Helyi szondák:** pályaszektoronként elhelyezett tükröződés-szondák doboz-vetítéses korrekcióval (utcaszakaszok, lelátók közti részek), adatuk az `environment.json`-ban: hely, doboz (`boxMin`, `boxMax`). Előállításuk **offline**; betöltés közben csak akkor, ha az összes szonda együtt ≤ 0,5 s D-REF-en, és a W03 4.3 szerinti újraépítő művelet is regisztrálva van. Verseny közben nincs jelenet-renderelés szondába; kész szonda betöltése (W16) megengedett.
- **Keverés:** szondánként `w = clamp(d / 10 m, 0, 1)`, `d` a mért pont távolsága a doboz falától befelé (kívül 0). A két legnagyobb súlyú helyi szonda számít, a globálisé `max(0, 1 − Σw)`, és ha `Σw` > 1, a súlyok az összegükkel osztódnak. Így a szondaváltás folytonos: 300 km/h-nál a 10 m-es sáv 0,12 s. Egy ponton legfeljebb két doboz fedheti egymást — ezt a validátor ellenőrzi, különben a harmadik belépése ugrást adna.
- **Memória** (a W04 4.6 HDRI-sora és a W19 4.6 „HDRI és szondák" sora együtt 24, illetve 8 MB):

| Tétel | `high` | `mobile` |
|---|---|---|
| Háttér, 4 bájt/képpont (megosztott kitevő) | 2048×1024: 8,4 MB | 1024×512: 2,1 MB |
| Előszűrt lánc, fél-lebegőpontos, mip-ekkel | 256²-es lap: 4,2 MB | 128²: 1,05 MB |
| Helyi szonda, ugyanígy | 128²: 1,05 MB, egyszerre ≤ 10 | 64²: 0,26 MB, egyszerre ≤ 8 |
| **Összesen** | **23,1 MB** | **5,2 MB** |

  Két preset keverésekor (W13) a második háttér negyed képpontszámú, és egyszerre legfeljebb 4 helyi szonda élhet: 8,4 + 2,1 + 2 · 4,2 + 4 · 1,05 = 23,1 MB.

### 4.3. Nap és árnyék

- Legfeljebb egy irányfény (nap vagy hold); színe és ereje a presetből. `sunSource: 'none'` mellett nincs árnyék-menet; `authored` (hold) mellett csak az első két kaszkád él (4.8).
- **Kaszkádolt árnyék** (`data/graphics/cascade-profiles.json`):

| Profil | Kaszkádok | Felbontás | Távolság | Szűrés | Frissítés kaszkádonként (képkocka) |
|---|---|---|---|---|---|
| `ultra`, `high` (D-REF) | 4 | 2048² | 250 m | lágy, 5×5 | 1, 1, 2, 4 |
| `medium` | 3 | 1536² | 180 m | lágy, 3×3 | 1, 2, 4 |
| `low` (D-MIN) | 2 | 1024² | 120 m | 3×3 | 1, 2 |
| `mobile` (M-REF) | 2 | 1024² | 100 m | 2×2 | 1, 4 |

- **Felosztás:** a logaritmikus és az egyenletes osztás keveréke `splitLambda` = 0,75-tel, 0,2 m-es közelsíktól. A határok és a texelméretek számpéldája: 12.4.
- **Állandó ablakméret.** A texel-rácsra illesztés önmagában nem elég: ha az ablak mérete a kamera irányával vagy a sebességfüggő látószöggel (W08 4.2: 60–72°) változik, a texel mérete is változik, és az él ugyanúgy villódzik, mintha nem volna illesztés (12.4). Ezért minden kaszkád ablaka a szelet köré írt **gömb**, amelyet az állvány legnagyobb látószögével (`f_max` + felhasználói eltolás) és a képaránnyal kell számolni:

  `T = tan(f_max / 2) · √(1 + képarány²)`; `c = min(f, (n + f)/2 · (1 + T²))`; `R = √((f − c)² + (f · T)²)`

  (`n`, `f` a szelet közel- és távolsíkja, `c` a gömb közepe a nézeti tengelyen.) Az ablak fél mérete `R + g`, a texel `t = 2 · (R + g) / N`; a közepe a fénytérben mindkét tengelyen `t` egész többszörösére kerekítve. A méret csak állványváltáskor, beállítás- és ablakméret-változáskor módosulhat.
- **Kaszkádhatárok:** a szelet utolsó 10%-ában átmenet a következőbe; az utolsó kaszkád végén az árnyék ugyanekkora sávban kifut.
- **Eltolás (bias):** a felületi normál irányába `o = (m/2) · √2 · t · sin θ`, ahol `m` a szűrő mérete texelben, `θ` a normál és a fényirány szöge. 12°-os napmagasságnál az úton az első kaszkádban (t = 2,4 cm) 8 cm, a negyedikben (38 cm) 1,3 m: a távoli autó alja ezért a vetett árnyékból kimarad, a talajhoz a folt köti (lent).
- **Ritkított frissítés, két feltétellel:**
  - *Csak a statikus geometria gyorsítótárazható.* A mozgó autók árnyéka minden képkockán, a gyorsítótárazott mélység másolatára rajzolódik (példányosítva, a legdurvább LOD-dal). Ha az autók is ritkítva frissülnének, 330 km/h-nál a négy képkockánként rajzolt kaszkádban az árnyék 4,6 m-rel lemaradna a kocsitól.
  - *Az ablaknak tartaléka van.* A gyorsítótárazott kaszkád a kirajzolásakor használt mátrixszal él tovább; a peremsáv `g ≥ (v_max + c · ω_max) · k / fps`, ahol `v_max` = 91,7 m/s, `ω_max` = 1 rad/s, `k` a frissítési köz. Példa: `high`, 4. kaszkád: (91,7 + 250) · 4 / 60 = 22,8 m; `mobile`, 2. kaszkád: (91,7 + 100) · 4 / 30 = 25,6 m. Ha a szükséges ablak kilóg a tárolt ablakból (vágás, visszahelyezés, hátranézés), a kaszkád ugyanazon a képkockán frissül.
  - Az ütemezőt a képkocka-gráf deklarálja (nem szétszórt jelzők); a ritkított kaszkádok fázisa eltolt, hogy két távoli frissítés ne essen egy képkockára.
- **Memória:** 16 bites mélység, a ritkított kaszkádokhoz egy-egy statikus másolat: `high` 6 × 2048² = 50,3 MB, `medium` 23,6 MB, `low` és `mobile` 6,3 MB. 32 biten a `high` 100,7 MB volna, és a W04 4.6 / W19 4.6 130 MB-os célpuffer-keretébe a HDR-lánc már nem férne be. A W03 `TargetDesc` formátumlistája ehhez `depth16`-tal bővül.
- **Érintkezési árnyék:** `ultra` és `high` profilon, ha `sunSource` = `hdri`, képernyőtéri érintkezési árnyék a kocsi és a talaj között (W12 4.1, 3. lépés). A holdfényhez nem kell: ott a folt elég, és a költsége a helyi fényeké (4.8). Ehhez **mélység-előmenet** kell az átlátszatlan lépés előtt: a W03 4.5 tiltja, hogy egy lépés abból a mélységből olvasson, amelybe rajzol. Ez a sprint a csak mélységet író előmenetet hozza létre; a W12 T-W12-01 bővíti normállal, érdességgel és sebességgel.
- **Takarás-folt:** minden profilon és preseten a kocsi alá vetített lágy folt, a kocsi magasságával halványulva; csak a **közvetett** fényt csökkenti, így a vetett árnyékkal nem ad kétszeres sötétítést. Mérőszám: a kerekek közti talajsáv lineáris fénysűrűsége a kocsitól 2 m-re, a fény felőli oldalon mért azonos úténak ≤ 50%-a. A kocsi egyik profilon sem „lebeghet".

### 4.4. Éjszakai helyi fények (ADR-006)

Mérőjelenet: 400 m-es utcaszakasz 64 lámpával, `night-city` preseten, 20 mintaautóval, nedves aszfalt nélkül (az a W13).

- **A jelölt:** fürtözött megvilágítás sok dinamikus fénnyel, ha a választott megjelenítési út (ADR-001) hatékonyan támogatja.
- **B jelölt:** előre sütött fény, három részből, hogy semmi ne kapja meg kétszer ugyanazt a lámpát:
  - *statikus környezet:* fénytérkép a szórt fénnyel, saját, nem átfedő UV-készlettel (a W05 két UV-je mellett harmadik), 4 texel/m a közeli rétegben (W15 4.3);
  - *mozgó tárgyak:* sütött fényszonda-sor az úttest mentén (5 m-enként, keresztben 3 ponton, kilenc együtthatós gömbi harmonikussal), így a távoli autó is lámpafényt kap, nemcsak a kamera közelében lévő;
  - *csúcsfény:* a kamerához legközelebbi legfeljebb 8 árnyék nélküli dinamikus fény, **csak tükröző taggal**. Az erejük `clamp((d₉ − d) / (0,2 · d₉), 0, 1)`-gyel kifut (`d₉` a kilencedik lámpa távolsága), ezért a csere nem pattan.
- **M-REF és D-MIN:** a B egyszerűsítve: fénytérkép és fényszonda-sor, legfeljebb 2 csúcsfény.

**Döntési szabály:** az A a választott, ha D-REF-en a helyi fények többlete p95-ben ≤ 2,0 ms, és az alábbi olvashatósági feltétel teljesül; különben a B, ugyanezzel a két feltétellel. Ha egyik sem felel meg, a W11-G6 FAIL. M-REF-en és D-MIN-en a B egyszerűsített változatának többlete ≤ 3,0 ms.

A pályafények a környezeti adatban szerepelnek (`environment.json`, `TrackLight`): hely, irány, teljes kúpszög, színhőmérséklet, erősség **kandelában**, hatósugár; a távolsági csökkenés a négyzetes törvény szerinti, a hatósugárnál nullára futtatva.

**Olvashatóság** (a kézikönyv 9.2 pontja; a W15-G3 küszöbe, itt a mérőjeleneten): az ideális ív (a mérőjeleneten az út középvonala) mentén, 10 m-enként mérve, az aszfalt megjelenített fényessége a legsötétebb ponton ≥ 25, a megvilágított zónákban 60–110 (sRGB). A 0,08-as fénysűrűségű aszfalton ez `E_rel` ≥ 0,12, illetve 0,56–1,95, azaz 200 lux viszonyítással ≥ 24, illetve 113–390 lux; a tartomány alsó szélén (0,04) a legsötétebb pontnak kétszer ennyi fény kell. A legnagyobb összefüggő, mindhárom csatornán ≥ 250-es folt a kép ≤ 1%-a (nem olvadnak össze fehér mezővé a lámpák). A világító felület nem helyettesíti a valódi fényt ott, ahol az út olvashatósága múlik rajta.

Fényszórók: a játékos autóján két fénykúp (`ultra` és `high` profilon az egyik árnyékkal); a mezőny autóin világító felület és az útra vetített fényfolt. A költségük a „helyi fények többletébe" számít.

### 4.5. PBR mesteranyagok

Minden anyag paraméterezett definíció (adat + árnyaló gráf), a W04 textúrakészleteivel.

**Aszfalt (réteges):**

| Réteg | Tartalom | Lépték |
|---|---|---|
| Mikroszerkezet | alapszín, normál, érdesség csempézve, a W05 méteres UV-jén | 4 m-es csempe |
| Makrovariáció | alacsony frekvenciás szín- és érdességeltérés a W05 normalizált második UV-jéből (keresztben 0–1, hosszában `s/L`) visszaszámolt méterben | 60–120 m |
| Gumicsík | az ideális ív menti sáv, az árnyalóban számolva: `m = exp(−((o − o_ív(s)) / 1,2 m)²)`; sötétebb, simább | a pálya hossza mentén |
| Javítófoltok, repedések | matricák, seedelt elhelyezéssel, adatból | elszórva |
| Festés | vonalak, rajthelyek, feliratok külön anyagként: más érdesség, 5 mm-es kiemelkedés (W03 4.1) | — |
| Nedvesség-bemenetek | `wetness` (0–1) és `waterDepthMm` (mm), mindkettő 0; a W13 4.5 kétcsatornás textúrája tölti fel | — |

A gumicsík `o_ív(s)` értéke a `racingLine` oldaleltolása 1 m-enként, egydimenziós textúrában. Teljes pályára feszített maszk nem jó: 2048 képpont a 2,73 km-es oválon 0,75 képpont/m, vagyis a sáv széle lépcsős volna.

Tartományok (a validátor ellenőrzi): fémesség 0; a száraz aszfalt alapszínének fénysűrűsége 0,04–0,12; érdesség szárazon 0,6–0,95 — a makrovariáció és a gumicsík hatásával együtt is.

**Csempézés-mutató:** 200 m-es, felülnézeti alapszín-sáv hosszirányú teljesítményspektrumában a csempe alapfrekvenciája és első három felharmonikusa (0,25; 0,5; 0,75; 1,0 1/m) együtt az 1 m-nél hosszabb hullámok szórásnégyzetének ≤ 10%-a. Makrovariáció nélkül az érték 100% — ez az önpróba, ennek buknia kell.

**További mesteranyagok:** festett rázókő; beton; horganyzott korlát; gumifal (alapszín fénysűrűsége 0,02–0,04, érdesség 0,85–0,95); fű (kártyás, alfa-teszttel, a szimulációs időtől függő szélmozgással a csúcs-árnyalóban, távolban sík textúrává egyszerűsítve); kavics; üveg (áteresztés, színezés, peremfény); autófényezés (alapszín, fémpehely-réteg, lakkréteg narancshéj-normállal; a W14 4.7 zónamaszk-csatornáinak és matrica-atlaszának bemenetével); karbon; abroncs (oldalfal-normál, alacsony tükröződés); féktárcsa (izzás 525 °C-tól, a szemmel látható izzás alsó határától, 900 °C-ig; a hőmérséklet a W10 4.4 adata); világító táblák és LED-falak (cd/m²-ben, 4.1); kárpit; belső műanyag. Együtt 16 mesteranyag.

**Texel-sűrűség szabvány:** közeli felületek 512 képpont/m (LOD0), középtáv 128, távol 32. Közeli az úttest, a rázókő, a fal és a kifutó az úttest szélétől 30 m-ig (W15 4.2). A sűrűség háromszögenként `d = √(A_uv · W · H / A_világ)` (`A_uv` az UV-terület, `W × H` a textúra képpontban); a W11-G5 aránya **terület** szerint súlyozott. Megfelel, ha `d` a szabvány 0,5–2-szerese (a határ beleértve), és a két UV-irány sűrűségének aránya ≤ 2.

- A 4 m-es csempe 2048-as textúrával pontosan 512 képpont/m; a mobil 1024-es változat 256, az `ultra` 4096-os 1024 képpont/m — mindkettő a sáv szélén, ezért a csempe nem nyújtható.
- A mérés az alapréteg (alapszín, normál, ORM) csempézett textúráira szól. A makrovariáció (60 m-en 2048 képpont: 34 képpont/m), a maszkok és a fénytérkép kivétel, különben minden aszfalt hibalistára kerülne.
- Az eszköz a sűrűséget hőtérképen is mutatja; a sávon kívüli felület hibalistára kerül.

**Paraméter-validátor** (egyetlen szabálykészlet, ezt használja az egységteszt, az eszköz és a build):

| Szabály | Határ |
|---|---|
| fémesség | nem fémnél ≤ 0,05, aszfaltnál pontosan 0, fémnél ≥ 0,8; köztes érték csak jelölt maszkos átmenetnél és a fényezés pehelyrétegében |
| alapszín | nem fém, nem világító anyagnál csatornánként sRGB 30–240; fémnél a legnagyobb csatorna 170–255 (a közös 240-es határ a 245-ös alumíniumot kizárná) |
| érdesség | 0,05–1; az alsó határ a lakkrétegre és a W13 vízfelületére is áll (4.1, túlcsordulás-korlát) |
| világító anyag | fénysűrűség > 0 cd/m² |
| textúrák | a normáltérkép színtere lineáris, `+Y` irányú; az ORM: R = takarás, G = érdesség, B = fémesség (W04 4.5) |
| teljesség | **minden mező kitöltött és véges**, a kategória kötelező mezői is; kivétel csak a W03 4.10 névvel vezetett listáján. Az üveg elnyelési távolsága nálunk kötelezően véges adat |

**Teljes anyagleírás (DEF-046 szerkezeti kizárása).** Az anyagok egyetlen gyártófüggvényen át, teljes sémából készülnek: minden mező kötelező vagy sémában rögzített alapértékű, definiálatlan érték nem jut a megjelenítőig. Kész anyag típusának futásidejű átalakítása és mezőmásolása tilos. Irányfüggő (anizotróp) anyag — szálcsiszolt felni, karbon — csak akkor engedélyezett, ha a sémában az erősség **és** az irányszög is szerepel, és a háló érvényes tangens-térrel rendelkezik; ezt a validátor ellenőrzi.

### 4.6. Hibakereső nézetek és mérőjelenetek

Csak alapszín; érdesség; fémesség; normál; takarás; csak megvilágítás (fehér alapszínnel); árnyék-kaszkádok színezve; texel-sűrűség hőtérkép; helyi szondák hatóköre. A nézetek a fejlesztői overlayről kapcsolhatók, és a pályakártyák diagnosztikájához (W15) is ezek kellenek.

| Szcenárió | Tartalom | Mire való |
|---|---|---|
| `SC-CALIB-FLY` | a W03 kalibrációs jelenete és körbejárása, presetenként | W11-G2, QG-STAB-02, -04 |
| `SC-CALIB-MAT` | 16 anyag-gömb a mesteranyagokkal, rögzített kamera, presetenként (a W03 4.13 húsz hívásos kerete erre nem vonatkozik) | QG-VIS-02, QG-STAB-04 |
| `SC-SHADOW-PAN` | mintaautó, oszlopsor és fal; 600 képkocka 1/60 s-os rögzített lépéssel, közben a kamera 20 m-t halad, 90°-ot fordul, a látószöge 60°-ról 72°-ra és vissza változik | W11-G3 |
| `SC-NIGHT-400` | a 4.4 mérőjelenete | W11-G6 |
| `SC-TRACK-FLY` | a W05 teljes körös körbejárása az `apex-oval` pályán, presetenként | QG-STAB-02, -04 |

**Az árnyékstabilitás mérése.** A mozgó kamera egy-egy képpontja képkockánként más felületet lát, ezért a kész kép időbeli szórása a jó árnyéknál is nagy. A mérőlépés ehelyett legalább 2000, az árnyékszéleken rögzített **világpont** árnyéktényezőjét (0–1; induláskor 0,1 és 0,9 között) közvetlenül a kaszkádokból írja egy kis célpufferbe. Az időbeli szórás pontonként és kaszkádonként számolódik, az átmeneti sávba eső minták nélkül; a kapu a mediánra szól: ≤ 0,005. A szintetikus próbán (12.4) a jó megoldás 0,0001–0,002, a texel-illesztés nélküli és a változó ablakméretű legalább 0,012 — mindkettő hibás minta, amelyen a kapunak buknia kell.

### 4.7. A kontrollpálya nappali öltöztetése

Az „Apex Oval" (`apex-oval`) megkapja az új aszfaltot, rázókövet, falat, füvet és a tiszta nappali presetet — ez lesz a **látvány-alapvonal**, amelyhez a későbbi pályák és az effektek hatása mérhető (a kézikönyv 11. fejezete: egységes nappal, egyértelmű rács, tiszta aszfalt). Az öt rögzített kamera a pályaadat `cameras` blokkjából jön (W05 4.1).

### 4.8. Költségvetés

D-REF: `high`, 1920×1080 · D-MIN: `low`, 1280×720 · M-REF: `mobile`, a W03 4.4 szerinti legfeljebb 1,0 megapixel. A sorok a funkció be- és kikapcsolt állapotának GPU-különbségei, p95-ben, rögzített render-skálával.

| Elem | D-REF | D-MIN | M-REF |
|---|---|---|---|
| Árnyék-menet összesen, nappal | ≤ 2,5 ms | ≤ 3,5 ms | ≤ 4,0 ms |
| Árnyék-menet éjszaka (hold: csak az első két kaszkád) | ≤ 1,0 ms | ≤ 3,5 ms | ≤ 4,0 ms |
| Mélység-előmenet | ≤ 1,0 ms | — | — |
| Érintkezési árnyék, csak nappal | ≤ 0,6 ms | — | — |
| Takarás-folt | ≤ 0,1 ms | ≤ 0,1 ms | ≤ 0,1 ms |
| Éjszakai helyi fények többlete, fényszórókkal | ≤ 2,0 ms | ≤ 3,0 ms | ≤ 3,0 ms |
| Anyagok többlete (mesteranyag − egyszínű kontrollanyag) | ≤ 1,5 ms | ≤ 2,5 ms | ≤ 2,5 ms |
| **GPU összesen, nappal és éjszaka** | **≤ 8,0 ms** | **≤ 16,3 ms** | **≤ 16,5 ms** |
| Teljes képkocka a kontrollpályán 20 autóval (p50 / p95 / p99) | ≤ 12 / 16,7 / 25 ms | ≤ 28 / 33,3 / 50 ms | ≤ 28 / 33,3 / 50 ms |

**Miért kell GPU-összeg.** Utófeldolgozás nélkül a teljes képkocka kerete önmagában semmit nem véd: egy 13 ms-os W11-jelenet átmenne, és a W12-t lehetetlenné tenné. A W12 4.10 összegéből (13,4 / 22 / 22 ms) az itt még nem létező lépések 5,4 / 5,7 / 5,5 ms-ot visznek el; ami marad, az a W11 kerete.

- D-REF, nappal: 1,0 előmenet + 2,5 árnyék + 0,6 érintkezési árnyék + 3,6 átlátszatlan jelenet és égbolt (ebben az anyagok 1,5 ms-a) + 0,3 kimenet = 8,0.
- D-REF, éjszaka: az árnyékon megspórolt 1,5 és az érintkezési árnyék 0,6 ms-a a helyi fényeké: 1,0 + 1,0 + 5,7 (ebben az anyagok 1,5 és a fények 2,0 ms-a) + 0,3 = 8,0. A nappali 3,6 ms-ba a két többlet az alap-árnyalás mellett nem férne bele.
- A sorok felső korlátok, az összeg a kötelező: sorok közt átcsoportosítható, de nem nőhet.
- Ahol az időmérő nem érhető el, a GPU-sorok értéke „n/a" (becslés tilos), és a teljes képkockaidő viseli a tartalékot: p95 ≤ 16,7 − 5,4 = 11,3 ms, 33,3 − 5,7 = 27,6 ms, illetve 33,3 − 5,5 = 27,8 ms.

### 4.9. Ami szomszéd sprintből jön, de nem belépési feltétel

A `KOZOS_ALAP.md` 9. pontja szerint a W11 a W03 és a W04 után indulhat, a W05–W10 ággal párhuzamosan.

| Elem | Forrás | Mihez kell | Amíg nincs |
|---|---|---|---|
| méteres és normalizált UV, `racingLine`, az `apex-oval` geometriája, `SC-TRACK-FLY` | W05 | T-W11-07, T-W11-10, W11-G5, QG-STAB-02, -04 | a mesteranyag egy 200 × 14 m-es próbaszalagon készül; a pályás kapurész NOT RUN |
| minden kameramód a körbejáráson | W08 | QG-STAB-02, QG-STAB-03 | csak a W05 egyszerű kamerája; a W08 zárásakor pótolandó |
| 20 autós futamkör, a játékos autóját is AI vezeti | W09 | QG-PERF-01 | a 20 mintaautó rögzített íven mozog; ez előzetes mérés, a kapu NOT RUN |
| tárcsahőmérséklet (°C) | W10 | T-W11-08 | 20–900 °C próbaérték a hibakereső felületről |

NOT RUN kapuval a sprint HOLD, nem zárható.

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. Az érintett könyvtárak, a tiltások és a bizonyíték helye a fejlécből és a 8. fejezetből öröklődik. Minden feladat első lépése a `main` ágon élő kód összevetése az adott ponttal (2. fejezet, V-tételek); hibajavítás csak a hibát kimutató, bukó teszttel együtt. Textúra csak a W04 csővezetékén át, licenc-bejegyzéssel kerülhet a játékba; vászonra rajzolt textúra és kódból generált környezettérkép tilos. Látvány- és teljesítményállítás csak valódi GPU-n mért adatból tehető. A sötét kép nem javítható több fénnyel vagy bloommal, ha a hiba a geometriában vagy az anyagban van.

**T-W11-01 — Egységek, tónusleképezés-ADR, expozíció**
Cél: 4.1. Lépések: (1) a fotometriai átváltás és a `k` tényező tiszta függvényként; (2) lineáris lánc ellenőrzése; (3) a jelöltek kapcsolhatóan, `s` normálással, CPU-oldali tiszta párjukkal; (4) a színezet- és csúcsfény-mérés, összehasonlító képek, ADR-005 a rangsorral; (5) expozíció kézi alapértékkel és korlátozott automatával, az expozíció előtti pufferből mérve; (6) LUT-kampó a `gradeMaxDeviation` validátorával; (7) a 60 000-es kimeneti vágás. Elfogadás: W11-G1; a 7.2 expozíció-, egység- és görbe-tesztjei zöldek; állványváltás utáni képkockán a változás ≤ 1,2 · dt.

**T-W11-02 — Képalapú megvilágítás és napszak-presetek**
Cél: a 4.2 a szondák nélkül. Lépések: öt HDRI beszerzése, leírója és licence; előkészítés a W04-en át; diffúz (0-nál vágott) és tükröződő komponens; égbolt-forgatás; külön napkorong; preset-adatok `sunSource` mezővel; a két térkép közti keverés bemenete. Elfogadás: W11-G2 mind az öt preseten; nap nélküli preseten nincs irányfény és árnyék-menet; 0,5-ös keverési súlynál a szürke folt HDR-pufferben mért fénysűrűsége, azonos `n_ref` mellett, a két végérték átlaga ± 2%.

**T-W11-03 — Kaszkádolt árnyék**
Cél: 4.3. Lépések: kaszkádok a profil-tábla szerint; állandó méretű ablak a legnagyobb látószögre; texel-illesztés; átmeneti sávok; eltolás-számítás; gráfban deklarált ütemező statikus gyorsítótárral, peremsávval, azonnali frissítéssel vágáskor; autók minden képkockán; `depth16` a célpuffer-leíróban; kaszkád-színező nézet. Elfogadás: W11-G3 a két hibás mintával; 330 km/h-val haladó mintaautó árnyéka a ritkított kaszkádban is a pillanatnyi helyéhez tartozik (eltérés ≤ 2 texel); a költség és a memória a 4.8 és a 4.3 szerint.

**T-W11-04 — Mélység-előmenet, érintkezési árnyék, takarás-folt**
Cél: a 4.3 utolsó két pontja. Lépések: csak mélységet író előmenet gráf-deklarációval; képernyőtéri megoldás `ultra` és `high` profilra; folt minden profilra, a kocsi magasságához igazodó erősséggel, csak a közvetett fényre. Elfogadás: a kerekek közti talajsáv fénysűrűsége minden profilon és mind az öt preseten a 2 m-re lévő azonos úténak ≤ 50%-a; a folt be- és kikapcsolása a napsütötte, folton kívüli talajt nem változtatja.

**T-W11-05 — Helyi tükröződés-szondák**
Cél: a 4.2 szonda-pontjai. Lépések: szonda-adatmodell az `environment.json`-ban, validátorral (legfeljebb két átfedő doboz); offline előállító eszköz; doboz-vetítés; keverés a globálissal. Elfogadás: egy próba-utcaszakasz falán lévő világító jelző tükörképe a síktükör számított irányától ≤ 3°-ra van; a szondák határán 300 km/h-val áthaladva 60 FPS-nél a képkockánkénti súlyváltozás ≤ 0,15; verseny közben 0 szonda-renderelés (számláló).

**T-W11-06 — Éjszakai helyi fények: mérés és megvalósítás**
Cél: 4.4. Lépések: `SC-NIGHT-400`; mindkét jelölt megvalósítása és mérése; ADR-006 a döntési szabállyal; a választott megoldás; fény-adatmodell kandelában; fényszórók; olvashatóság-mérő. Elfogadás: W11-G6.

**T-W11-07 — Mesteranyagok I.: aszfalt, festés, rázókő**
Cél: 4.5 aszfaltja. Lépések: textúrakészletek beszerzése, leírója és licence; réteges anyag; gumicsík az ideális ív oldaleltolásából; festés; `wetness` és `waterDepthMm` bemenet. Elfogadás: csempézés-mutató ≤ 10%, makrovariáció nélkül a mérés bukik; a `wetness` 0-ról 1-re állítása megváltoztatja a képet, visszaállítása bitre azonos képet ad; a validátor 0 sértés.

**T-W11-08 — Mesteranyagok II.: jármű- és környezeti anyagok**
Cél: 4.5 többi anyaga. Lépések: fényezés pehely- és lakkréteggel, zónamaszk- és matrica-bemenettel; üveg; karbon; abroncs; féktárcsa-izzás; korlát, beton, gumifal, fű, kavics, világító táblák, kárpit, műanyag. Elfogadás: `SC-CALIB-MAT` arany-képei; a validátor 0 sértés; QG-STAB-04 minden anyag-gömbön 0, éjszaka 3 m-ről 20 000 kandelás lámpával is.

**T-W11-09 — Texel-sűrűség, validátor, hibakereső nézetek**
Cél: 4.5 utolsó pontjai és 4.6. Lépések: terület szerint súlyozott sűrűség-számító és hőtérkép; egyetlen szabálykészlet, amelyet az `npm run materials:validate`, az egységteszt és a build is használ; a szabályok egyenként tesztelve, köztük minden mezőre hiányzó és nem véges mintával; a kettős adatforrás megszüntetése (a JSON marad); nézetek. Elfogadás: W11-G4 és W11-G5.

**T-W11-10 — A kontrollpálya nappali öltöztetése, kalibráció, mérés**
Cél: 4.7 és a kapuk bizonyítékai. Lépések: az `apex-oval` az új anyagokkal és presettel; arany-képek a rögzített kamerákból; teljesítménymérés 20 autóval; a `tools/gates.json` W11-es lépéssorai; az induló készlet mérete (W04 4.7) az új HDRI-vel és textúrákkal; pontozólap a „felület" és „világítás" tengelyre. Elfogadás: QG-VIS-02, QG-PERF-01, QG-STAB-02, QG-STAB-04 (a hardveres rész a tulaj D-REF, D-MIN és M-REF mérésével); az induló készlet ≤ 20 / 8 MB.

## 6. Kódminőségi elvárások

- Az anyagok definíciói adatvezéreltek; az árnyaló gráf anyagonként egy modul, közös építőelemekkel; nincs könyvtári shader szövegcseréje.
- A világítási beállítások (presetek, kaszkád-tábla, fények) adatok, sémával validálva; kódban nincs pálya-specifikus fényérték.
- Minden GPU-erőforrás erőforrás-hatókörön át jön létre (W02), a profil-váltás szivárgásmentes; a GPU-n előállított tartalom (statikus árnyékmásolat, szonda) újraépítő műveletet regisztrál (W03 4.3).
- Egy adatnak egy forrása van: a preset-, kaszkád- és anyagadat a `data/graphics/` JSON-jaiban él, TypeScript-másolat nélkül; az azonosítók validált szövegek, új preset vagy anyag kódmódosítás nélkül vehető fel.
- A `render` a `sim`-ből csak típust, pillanatképet és a kompozíciós gyökértől kapott `TrackQuery` felületet használ.
- A validátor, a sűrűség-számító, a kaszkád-, expozíció-, egység- és görbeszámítás megjelenítő nélkül tesztelhető tiszta függvény.
- A hibakereső nézetek éles buildben nem fordulnak be a csomagba.

## 7. Tesztterv

**1. Statikus:** típus, lint; preset- és anyag-sémák; a licenc-nyilvántartás minden új textúrára és HDRI-re (QG-LEGAL-01).

**2. Egységtesztek**
- Egységek: a 4.1 számpéldái (100 000 lux nappal → 1 egység; 5000 cd/m² nappal 0,16, éjszaka 78,5; `k` = 10⁻⁵); a szürke 1 egységnél 117,6 sRGB; hiányzó és kétszeres π-vel a teszt bukik (68, illetve 198).
- Görbék: mindhárom jelöltre `T*(0,18) = 0,18` ± 10⁻⁴; monoton; 0-ra és 65 504-re véges.
- Expozíció: az automata korrekció a ±1 fényérték tartományban marad; feleakkora mért fénysűrűségre +1, négyszeresre −1 (vágva); 30, 60 és 144 FPS-en 1 s alatt azonos eredmény ± 0,01; nem véges, 0 és negatív bemenetre az előző érték marad; `R = 0` mellett `c` = 0.
- Besugárzás: egyetlen fényes irányból álló HDRI-n a nyers minimum a csúcs −3,7%-a ± 0,2 százalékpont, a kiolvasott érték sehol nem negatív.
- Kaszkád-felosztás: a határok a 12.4 táblája szerint ± 0,1 m; az ablak mérete 1000 véletlen kameraállásban és 60–72° közötti látószögnél azonos; a szelet nyolc sarka mindig az ablakban van; illesztés után az ablak közepe `t` egész többszöröse ± 0,001 texel.
- Ütemező: a ritkított kaszkádok fázisa nem esik egybe; vágás, visszahelyezés és hátranézés után ugyanazon a képkockán frissülnek; a peremsáv a 4.3 két számpéldájával egyezik.
- Eltolás-számítás: kaszkádonként a 4.3 képletével, a két számpéldára.
- Paraméter-validátor: minden szabályra megfelelő és sértő minta; a séma minden mezőjére egy hiányzó és egy NaN értékű minta.
- Texel-sűrűség: 4 × 4 m-es síklapon 0–1 UV-vel és 2048-as textúrával 512; 1024-essel 256, megfelel; 1000-essel 250, nem felel meg; a terület-súlyozás két különböző méretű lapon.
- Szonda-keverés: a súlyok összege 1; a hatókörön kívül a globális érvényes; a dobozhatáron a súly folytonos; három átfedő doboz validálási hiba.
- B jelölt csúcsfényei: a kilencedik és a nyolcadik lámpa cseréjénél az erő 0; azonos távolságnál az azonosító dönt.

**3. Determinisztikus szcenáriók:** a szimuláció hash-ei változatlanok (a megjelenítés nem hat rájuk): SC-DET-01, és ha a W09 már él, SC-RACE-20x5.

**4. Integráció:** preset-váltás futás közben szivárgás nélkül (20 váltás, változatlan geometria-, textúra-, célpuffer- és programszám); profilváltás (`high` ↔ `low`, 6 váltás) közben 0 fekete képkocka; kontextusvesztés után az árnyék, a szondák és a környezeti fény visszaáll (a W03-G2 eljárásával, ≤ 0,5% eltérő képpont).

**5. Böngészős füstteszt (CI, funkcionális):** a kalibrációs jelenet, az anyag-gömbök és a kontrollpálya megjelenik minden preseten; nem fekete, 0 jelzőszínű és 0 nem véges képpont; konzolhiba nincs. A mélység-előmenet, az árnyék- és az érintkezési lépés önálló képi tesztje. PR-onként a `low` profil fut, naponta és záráskor mind az öt.

**6. Képernyős és teljesítményteszt (D-REF, D-MIN, M-REF — a tulaj gépén)**
- Arany-képek: kalibrációs jelenet és anyag-gömbök presetenként; a kontrollpálya öt rögzített kamerából.
- Árnyékstabilitás: `SC-SHADOW-PAN` a 4.6 szerint, a két hibás mintával együtt.
- Képkockaidő a kontrollpályán 20 autóval, lépésenkénti bontásban; a 4.8 funkciónkénti be–ki különbségei.
- Éjszakai mérőjelenet mindkét jelölttel: idő, legsötétebb és megvilágított útfényesség, legnagyobb kiégett folt.

**7. Kézi próba (a tulaj):** a kontrollpálya nappal követő és belső nézetből; pontozólap a „felület" és a „világítás" tengelyre (0–3), egy-egy konkrét jó és hibás részlettel; összevetés a célképekkel.

## 8. QA-kapuk

**Belépési kapuk:** W03 kilépési kapui (a W03-G1 PASS: a render-ADR lezárva); W04 kilépési kapui. A W05, W08, W09 és W10 hiánya a 4.9 szerint egyes kapukat NOT RUN állapotban tart.

**Kilépési kapuk** (a parancs eleje mindenhol `cd game && npm run gate --`, a sorokban `--sprint W11` is; a teljes sor: `all --sprint W11 --profile <profil>`; a bizonyíték a `game/evidence/W11/<kapu>/` könyvtárban, profilonként alkönyvtárban):

| Kapu | Mérőszám | Küszöb | Mérés | Bizonyíték |
|---|---|---|---|---|
| QG-VIS-02 | arany-képek (kalibráció és anyag-gömbök öt preseten, kontrollpálya öt kamerából) | a jóváhagyott képhez, külön futásban: eltérő pixel ≤ 0,5%; szerkezeti hasonlóság ≥ 0,98 | `QG-VIS-02 --profile D-REF` | `QG-VIS-02/` + arany, jelölt, különbségkép |
| QG-PERF-01 | képkockaidő a kontrollpályán 20 autóval, nappal | D-REF: p50 ≤ 12, p95 ≤ 16,7, p99 ≤ 25 ms; D-MIN és M-REF: p50 ≤ 28, p95 ≤ 33,3, p99 ≤ 50 ms; GPU p95 ≤ 8,0 / 16,3 / 16,5 ms (D-REF / D-MIN / M-REF); a 4.8 funkciónkénti sorai | `QG-PERF-01 --track apex-oval --profile D-REF`, majd `D-MIN`, `M-REF` | `QG-PERF-01/<profil>/` + lépésenkénti bontás |
| QG-STAB-02 | közel fekete képpont a középső mezőben, minden 10. képkockán, mind az öt preseten; jelzőszín | mintánként ≤ 2%, éjszakai preseten is; 10% fölött P0; jelzőszín 0 képpont | `QG-STAB-02 --scenario SC-CALIB-FLY`, majd `--scenario SC-TRACK-FLY --track apex-oval`, a W08 zárása után minden kameramóddal; CI, záráskor D-REF | `QG-STAB-02/<preset>/` + öt kép |
| QG-STAB-04 | nem véges képpont a HDR jelenetpufferben: `SC-CALIB-FLY`, `SC-CALIB-MAT`, `SC-TRACK-FLY`, és a mintaautó nyolc irányból; mind az öt profil × öt preset | 0; a NaN-felületes önpróba bukik, és megnevezi az objektumot | `QG-STAB-04 --profile CI`, záráskor D-REF ismétlés | `QG-STAB-04/<profil>/` |
| QG-LEGAL-01 | az új HDRI-k és textúrák licence a `dist`-ben | minden assethez terjesztést engedő bejegyzés; 0 valódi márka | `QG-LEGAL-01 --profile CI` | `QG-LEGAL-01/` + kreditlista |
| QG-MEM-02 | szivárgás 10 újraindítás és 10 pályaváltás után; e sprintben 20 preset- és 6 profilváltással bővítve | geometria-, textúra- és célpufferszám változatlan; heap-növekmény ≤ 5 MB | `QG-MEM-02 --profile D-REF`; a számlálók CI-ben is | `QG-MEM-02/` |
| W11-G1 | tónusleképezés eldöntve | mindhárom jelölt mérve; a választott görbe színezet-eltolódása ≤ 15°, `T*(0,18)` = 0,18 ± 10⁻⁴; a rangsor számai az ADR-ben | `W11-G1 --profile D-REF` | `W11-G1/` + `game/docs/adr/0005-tonemap.md` |
| W11-G2 | szürke-kalibráció presetenként | a szürke folt megjelenített értéke a 4.1 táblájának sávjában: nappal 110–128, a többi preseten a rögzített célérték ± 8 | `W11-G2 --scenario SC-CALIB-FLY --profile D-REF` | `W11-G2/` |
| W11-G3 | árnyékstabilitás (4.6) | az árnyéktényező időbeli szórásának mediánja ≤ 0,005 legalább 2000 világponton; a két hibás minta bukik | `W11-G3 --scenario SC-SHADOW-PAN --profile D-REF` | `W11-G3/` |
| W11-G4 | anyag- és preset-validáció | 0 sértés az összes anyagon és preseten; minden sértő minta elutasítva | `W11-G4 --profile CI` (benne `npm run materials:validate`) | `W11-G4/` |
| W11-G5 | texel-sűrűség | a pálya közeli felületének terület szerint ≥ 95%-a a szabvány 0,5–2-szeres sávjában, asztali és mobil változatban | `W11-G5 --track apex-oval --profile CI` | `W11-G5/` + hőtérkép |
| W11-G6 | éjszakai fények stratégiája | ADR-006 a két jelölt mérési táblájával és a döntési szabállyal; többlet p95 ≤ 2,0 ms (D-REF), ≤ 3,0 ms (D-MIN, M-REF), a GPU-összeg a 4.8 szerint; aszfalt ≥ 25, megvilágítva 60–110 sRGB; legnagyobb kiégett folt ≤ 1% | `W11-G6 --scenario SC-NIGHT-400 --profile D-REF`, majd `D-MIN`, `M-REF` | `W11-G6/<profil>/` + `game/docs/adr/0006-night-lights.md` |

A QG-VIS-02, a QG-PERF-01, a W11-G1, -G2, -G3, -G6, a QG-MEM-02 heap-része és a QG-STAB-02, -04 D-REF ismétlése a tulaj gépén futtatandó; bizonyíték nélkül NOT RUN, a sprint HOLD. A CI PASS-a a QG-STAB-02 és -04 sorban csak funkcionális érvényű. Az éjszakai preseten a QG-STAB-02 mellé a W15-G3 fényesség-feltétele is kell, nem helyette: itt a W11-G6 méri a mérőjeleneten.

A látvány-pontozólap (QG-VIS-01) „felület" és „világítás" tengelye itt kap először értéket; a teljes kapu a W15-ben zárul.

## 9. Nulla-regresszió ellenőrzőlista

Záráskor minden korábban PASS állapotú kapu újrafut a jelölt builden (`npm run gate -- all`); a W11-gyel párhuzamosan futó, még le nem zárt sprint kapuja nem feltétel.

- [ ] W01: QG-CODE-01, QG-BUILD-01, QG-STAB-01, W01-G1…G5 · W02: QG-SIM-01, QG-SIM-02, QG-CODE-02, QG-CODE-03, W02-G1…G4.
- [ ] W03: QG-STAB-02, QG-STAB-04, QG-PERF-01 (üres és kalibrációs jelenet, a W03 4.13 kereteivel), W03-G1…G6; a W03-G2 (kontextusvesztés) az új árnyék-, szonda- és környezeti erőforrásokkal is 20/20.
- [ ] W04: QG-LOAD-02 asset-része az `apex-oval` új induló készletével (≤ 20 / 8 MB, ebből a HDRI ≤ 2,5 / 0,8 MB), QG-LEGAL-01, QG-MEM-02, W04-G1…G5 · W05: QG-RACE-01 (infrastruktúra), QG-STAB-02, W05-G1…G6.
- [ ] Ha már PASS voltak: W06 (QG-HAND-01…03, W06-G1…G6), W07 (QG-HAND-04, W07-G1…G6), W08 (QG-STAB-03, W08-G1…G5: az állványok az új anyagokkal és a fű-kártyákkal is), W09 (QG-AI-01, QG-RACE-01, W09-G1…G5), W10 (W10-G1…G6).
- [ ] A szimulációs arany-hash-ek bitre változatlanok; a kapuk küszöbei nem változtak.
- [ ] Az arany-képek csak beállt állapotban készülnek: preset-átúsztatás, betöltés és alkalmazkodó expozíció közben a felvevő hibát ad (W03 4.12, RE-041).
- [ ] A W03 kalibrációs, a W05 szürke-dobozos és a W08-G1 arany-képei **szándékosan változnak** (valódi HDRI, új tónusleképezés, új anyagok): az új képek külön PR-ban, előtte/utána képpel és indoklással kerülnek rögzítésre. Más arany-kép nem változhat. A W03 színtáblája az új görbe CPU-oldali függvényével is ≤ 8/255.
- [ ] A `selftest:gates` bővült, mindegyik hibás mintával: vászon-textúra létrehozása a `render` alatt; fémes aszfalt; hiányzó `anisotropyRotation`; NaN `clearcoatRoughness`; licenc nélküli HDRI; kikapcsolt texel-illesztés; változó árnyékablak; makrovariáció nélküli aszfalt; három átfedő szonda.
- [ ] A `tools/gates.json` a 8. fejezet minden sorát tartalmazza, a küszöbökkel együtt.
- [ ] A legacy tiltott útvonalai a `699b8be` állapothoz képest érintetlenek.

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| A kaszkádolt árnyék költsége mobilon | QG-PERF bukás | két kaszkád, ritkított távoli frissítés, vetített folt az autók alatt |
| Kevés a jó minőségű, szabad felhasználású textúra és HDRI | minőségi plafon | beszerzési lista és költségkeret a tulajnak; saját fotózás/szkennelés lehetősége; a licenc-nyilvántartás kötelező |
| A tónusleképezés-váltás minden képet megváltoztat | arany-képek tömeges frissítése | a döntés e sprint elején; utána a görbe rögzített, változása ADR-köteles |
| Az előre sütött fénytérkép munkafolyamata nehézkes | lassú pályagyártás | a W11-G6 mérése dönt; ha a W15 hős-pályáján a döntés nem tartható, új ADR kell; a `TrackLight` adatmodell mindkét jelöltet kiszolgálja |
| A tulaj mérései vagy a HDRI-licencek késnek | G1, G2, G3, G6 nem zárul | a sprint HOLD; a tiszta függvények, az adatok és a CI-rész addig is elkészül; ideiglenes görbe csak kapcsolható jelöltként, arany-kép nélkül |
| A 130 MB-os célpuffer-keret szoros (árnyék 50 MB) | QG-MEM-01 bukás a W19-ben | 16 bites árnyékmélység; a `stats.json` célpuffer-bájtja minden profilon naplózva |
| A helyi szondák éles váltása látszik a fényezésen | zavaró ugrás | 10 m-es keverési sáv; legfeljebb két átfedő szonda, a validátor ellenőrzi |
| Az anyagok „szépítése" elfedi a geometria hiányát | hamis haladás | pontozás csak a futó buildből, a hibakereső nézetekkel együtt; a kézikönyv 9.2 tanulsága |

**Visszaállás:** a világítás és az anyagok a `render` rétegben élnek, adatvezérelten; a szimuláció érintetlen.

1. Hibás preset, anyag vagy kaszkád-adat: a `data/graphics/` érintett fájljának előző változata, majd `npm run materials:validate` és a W11-G2.
2. Hibás textúra vagy HDRI: az `assets.lock.json` és a leíró előző változata, `npm run assets:pull`, `npm run build`, QG-LEGAL-01.
3. Hibás kód: a PR `git revert`-je; ha arany-kép is változott, az arany-frissítő PR-é is, különben a QG-VIS-02 hamisan bukik.
4. Utána: `npm run gate -- all --sprint W11` és `--sprint W03`, valamint az SC-DET-01 hash-naplója változatlan.

Az ADR-005 görbéje a W12 indulásáig fordítható meg olcsón; utána a teljes láncú arany-képek is cserélendők, ezért csak új ADR-rel.

## 11. Leadandók és Definition of Done

**Leadandók:** `render/lighting` (egységek, IBL, árnyék, szondák, helyi fények, expozíció); mélység-előmenet és érintkezési árnyék a `render/passes` alatt; `render/materials` 16 mesteranyaggal; a `data/graphics/` preset-, kaszkád- és anyagadatai, sémákkal; öt HDRI és a textúrakészletek leíróval és licenc-bejegyzéssel; anyag-validátor, sűrűség-eszköz és szonda-előállító; hibakereső nézetek; a 4.6 új szcenáriói; ADR-005 és ADR-006; az öltöztetett kontrollpálya; új arany-képek; a kapuk lépéssorai a `tools/gates.json`-ban; `game/evidence/W11/`.

**Átadott felületek:** görbe és LUT (W12, W16); mélység-előmenet, kaszkád-konfiguráció, világító felületek kalibrált ereje (W12); szondák a tükröződés tartalékaként (W12, W13); preset-keverés bemenete, `wetness` és `waterDepthMm` bemenet, gumicsík-maszk (W13); jármű-anyagok, zónamaszk- és matrica-bemenet, féktárcsa-izzás, fényszórók (W14); `TrackLight`, szonda-adatmodell, ADR-006, texel- és anyagellenőrzés (W15, W16); anyag-tartományok, texel-sűrűség, szürke-kalibráció (U04).

**Kész, ha:**

- [ ] a T-W11-01…10 lezárva, bizonyítékkal; a 2. fejezet V-01…V-06 tétele lezárva, vagy ADR-rel indokolva;
- [ ] QG-STAB-02, QG-STAB-04, QG-LEGAL-01, W11-G4, W11-G5 **PASS**;
- [ ] QG-VIS-02, QG-PERF-01 (mindhárom gépen), QG-MEM-02, W11-G1, W11-G2, W11-G3, W11-G6 és a QG-STAB-02, -04 D-REF ismétlése PASS a tulaj mérésével, vagy dokumentáltan NOT RUN és a sprint HOLD;
- [ ] a 7. fejezet 1–5. szintje a CI-ben zöld;
- [ ] a 9. fejezet listája kipipálva, az `npm run gate -- all --sprint W11` kimenete csatolva;
- [ ] a `plans/README.md` állapottáblája frissítve.

## 12. Függelék

### 12.1. Típusvázlatok

A mezőnevek a `main` ágon élő adatfájlokét követik; ami új, meg van jelölve.

```ts
interface LightingPreset {
  readonly id: string;                  // validált azonosító; a kiinduló készlet öt eleme: 4.1
  readonly hdriAssetId: string | null;  // null csak hdriStatus: 'not-acquired' mellett, az a preset nem adható ki
  readonly hdriStatus: 'not-acquired' | 'licensed';
  readonly sunSource: 'hdri' | 'authored' | 'none';   // új; 'none': sunDirection null, sunIntensity 0
  readonly sunDirection: Vec3 | null;   // a fény felé mutató egységvektor
  readonly refIlluminanceLux: number;   // új; E_ref
  readonly sunIntensity: number;        // E_rel a fényre merőlegesen
  readonly envIntensity: number;        // a HDRI saját egységének szorzója (k)
  readonly sunColorTempK: number;
  readonly exposureEv: number;
  readonly autoExposureRangeEv: number; // R; 0 = kikapcsolva, legfeljebb 1
  readonly autoBrightenEvPerSec: number; readonly autoDarkenEvPerSec: number;
  readonly greyTargetSrgb: number; readonly greyToleranceSrgb: number;
  readonly gradeLutAssetId: string | null;
  readonly gradeMaxDeviation: number;   // 0…1, csatornánként a színtáblán
}

interface CascadeConfig {
  readonly profile: string;
  readonly count: 2 | 3 | 4;
  readonly resolution: 1024 | 1536 | 2048;
  readonly maxDistanceM: number;
  readonly filterSize: 2 | 3 | 5;
  readonly splitLambda: number;
  readonly updateEveryFrames: readonly number[];   // kaszkádonként; 1 = minden képkockán
  readonly transitionBandRatio: number;
  readonly contactShadow: 'screen-space' | 'projected-blob';
}

interface MaterialRule {
  readonly id: string;
  check(m: MaterialParams): string | null;   // null = megfelel; egyébként az ok
}

interface TrackLight {
  readonly id: string;
  readonly position: Vec3; readonly direction: Vec3;   // m; egységvektor
  readonly coneDeg: number;                            // teljes kúpszög
  readonly colorTempK: number;
  readonly intensity: number;                          // cd
  readonly rangeM: number;                             // új; itt fut nullára
}

interface ReflectionProbe {              // az environment.json `probes` eleme (W15 12.1)
  readonly position: Vec3; readonly boxMin: Vec3; readonly boxMax: Vec3;
}
```

### 12.2. A hat tengely közül itt érintettek

| Tengely | Mit nézünk | 2-es („vállalható") szint |
|---|---|---|
| Felület | aszfalt mikro- és makroszerkezete, festés, rázókő, anyagok megkülönböztethetősége | közelről és távolról sem látszik csempézés; a festés és az aszfalt érdessége eltér; nincs „műanyag" hatás |
| Világítás | kulcsfény olvashatósága, árnyék minősége és stabilitása, tükröződések forrása | stabil, lágy szélű árnyék; a fényezésen valódi égbolt; a kocsi a talajon ül |

Kizáró okok (a pontszámtól függetlenül bukás): hiányzó vagy hibás shader; sötét, olvashatatlan úttest; lebegő autó; nem a futó buildből készült kép.

### 12.3. A legacy megfelelői

| Legacy megoldás | Új megoldás |
|---|---|
| rajzolt színátmenet és képletből számolt égbolt mint környezet | valódi HDRI, előszűrve, kalibrálva, licenccel |
| egy árnyéktérkép ±40–68 m-re, az autókkal együtt ritkítva frissítve | 2–4 stabil kaszkád 100–250 m-re; az autók árnyéka minden képkockán friss |
| kézi árnyék-ütemezés jelzőkkel | a képkocka-gráf deklarált ütemezője |
| színkorrekció, élsimítás, vignetta és napfolt egy lépésben a kész képen | lineáris lánc, a végén egyetlen megjelenítési transzformáció, mért erősségű LUT-tal |
| vászonra rajzolt textúrák | PBR textúrakészletek texel-sűrűség szabvánnyal |
| szektor-szonda sütése a főciklusban | szondák offline vagy az előmelegítés alatt |

### 12.4. Számpéldák

**Kaszkádok** (16:9, legnagyobb látószög 72°, közelsík 0,2 m, `splitLambda` = 0,75, `v_max` = 91,7 m/s, `ω_max` = 1 rad/s):

| Profil | Kaszkád | Vége (m) | Gömbsugár `R` (m) | Peremsáv `g` (m) | Texel `t` (cm) |
|---|---|---|---|---|---|
| `high` | 1 / 2 / 3 / 4 | 16,6 / 36,6 / 78,4 / 250 | 24,5 / 54,2 / 116,2 / 370,5 | 0 / 0 / 5,7 / 22,8 | 2,4 / 5,3 / 11,9 / 38,4 |
| `medium` | 1 / 2 / 3 | 16,5 / 44,0 / 180 | 24,4 / 65,2 / 266,8 | 0 / 4,5 / 18,1 | 3,2 / 9,1 / 37,1 |
| `low` | 1 / 2 | 18,7 / 120 | 27,7 / 177,8 | 0 / 14,1 | 5,4 / 37,5 |
| `mobile` | 1 / 2 | 15,9 / 100 | 23,5 / 148,2 | 0 / 25,6 | 4,6 / 33,9 |

**Árnyékstabilitás, szintetikus próba** (forgatott téglalap és oszlop széle, 300 világpont, 200 képkocka; az árnyéktényező időbeli szórásának mediánja, 2,4–36 cm-es texelnél):

| Szűrés | Illesztett, állandó ablak | Illesztés nélkül | Illesztett, de 20%-kal változó ablak |
|---|---|---|---|
| 2×2 | 0,0002–0,0018 | 0,044–0,064 | 0,060–0,070 |
| 3×3 | 0,0001–0,0018 | 0,030–0,035 | 0,035–0,037 |
| 5×5 | 0,0001–0,0011 | 0,012–0,013 | 0,013–0,015 |

A 0,005-ös küszöb mindkét irányban legalább 2,4-szeres távolságra van.

**Tónusgörbék** (a jelöltek közismert, nyilvános képleteivel számolva; tájékoztató, az ADR-005 a rögzített könyvtárverzióval számol újra):

| Jelölt | 0,18 normálás nélkül (sRGB) | `s` | Meredekség 0,18-nál (log–log) | Legnagyobb színezet-eltolódás (piros / kék / bíbor) | A szürke 10- és 50-szerese (sRGB) |
|---|---|---|---|---|---|
| filmes | 127 | 0,88 | 1,32 | 36° / 17° / 11° | 238 / 253 |
| semleges | 105 | 1,22 | 1,22 | 10° / 14° / 0° | 251 / 254 |
| telítettség-őrző | 128 | 0,81 | 0,85 | 8° / 7° / 3° | 214 / 247 |
