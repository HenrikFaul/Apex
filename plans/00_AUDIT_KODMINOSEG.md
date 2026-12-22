# 00 — Kódaudit és kódminőség (összevont jelentés)

> Auditált commit: `901104b` (`main`, 2026-12-22 00:33 CET). Tárgy: a böngészős játék (`index.html`, 44 917 sor) és a mellékprojektek. Ez a jelentés **kódolvasáson és statikus mérőszámokon** alapul; a képernyős, futásidejű mérések külön fájlba kerülnek (`01_AUDIT_FUTASIDEJU.md`), a tulaj kérése szerint csak a kódaudit után.
> Kivétel: a fekete téglalap okát (4.1, DEF-046) célzott futtatással is igazoltuk, mert kódolvasásból egyedül nem volt eldönthető.
> Bizonyíték-formátum: `[fájl:sor]` + pontos részlet a sorból; a hivatkozásokat szkript ellenőrzi a fenti commit ellen.

## 1. Vezetői összefoglaló — miért bugos még mindig

A játék nem azért hibás, mert egy-két rossz sor van benne, hanem mert a **szerkezete és a fejlesztési folyamata termeli a hibákat**. Hét, egymást erősítő ok:

1. **Egyetlen 3 MB-os fájl, közös névtérben** 1013 függvénnyel és több száz modul-szintű változóval. Bármely javítás bármit elronthat, és ezt semmi nem jelzi, mert nincs teszt, típusellenőrzés, lint és CI.
2. **A hibákat nem javították, hanem kapcsoló mögé tették.** 97 URL kill-switch és 171 iterációs réteg él egymáson; a régi és az új viselkedés párhuzamosan a kódban marad. A lehetséges konfigurációk száma tesztelhetetlen.
3. **A hibát elnyelő kód elrejti a hibás állapotot.** A 225 `try` blokkból 68 üres `catch`. Ami elromlik, az csendben romlik el, és fekete képként, lefagyott rajtként vagy furcsa irányításként jön elő.
4. **A minőségi funkciókat a fekete-kép hibák miatt kikapcsolták** ahelyett, hogy megjavították volna őket: az élsimítás mintaszáma a kiszámítás után fixen 0, a környezeti takarás csak URL-kapcsolóval él, alacsony és mobil szinten nincs utófeldolgozás. A látvány ezért nem tud közelíteni a célképekhez.
5. **Az irányítás modellje nem szimulátor, hanem egymásra foltozott arcade-képletek sora**: a kocsi irányát egy „yaw-igény" integrálja, a kormányt a kód maga vágja le a tapadási határ közelében, és a jel hat egymásra rakott szűrőn megy át. Alacsony képkockasebességnél ráadásul az egész szimuláció lelassul.
6. **A tartalom futásidőben, a böngészőben készül**: a pálya és a környezet JavaScriptben épül fel, a modellek a főszálon dolgozódnak fel, a rajt 9 modell betöltésére vár 45 másodperces időkorláttal.
7. **A mérés félrevezetett.** A minőségi kapuk 640×360-as, szoftveres megjelenítőn futottak; a célok között hiúsági mérőszám szerepelt (forrás-háromszögszám ≥ 2 millió); az éles oldalra kapu nélkül, kézzel ment ki napi több build.

**A legfontosabb egyedi lelet:** a kép közepét kitakaró fekete téglalap oka bizonyított és reprodukált (4.1). Egyetlen, a kódból kimaradt anyagmező (`anisotropyRotation`) hibás képpontokat ad az autókon, és ezt a bloom a fél képernyőre szétkeni. A projekt december 21-én lezárta ezt a hibát, de más okot javított (6. pont).

A következmény: minden „javítás" új foltot és új kapcsolót adott, miközben az alapokok érintetlenek maradtak. Ezért a döntés a tiszta újraírás, a jelen audit pedig azt rögzíti, **mit nem szabad megismételni** és **mit érdemes átvinni**.

## 2. Lefedettség — mit olvastunk el ténylegesen

| Terület | Sorok (`index.html`) | Mélység |
|---|---|---|
| Főciklus, rajtfolyamat, boot, versenyállapot | 38571–38799, 43002–44682 | teljes olvasás (részjegyzet: `audit/A01_…`) |
| Fizikai modell, bemenet, játékos-fizika | 4537–4988, 39199–39807 | teljes olvasás (részjegyzet: `audit/A02_…`) |
| Kamera, replay, vista, cockpit-rig | 40354–41912 | teljes olvasás (részjegyzet: `audit/A04_…`) |
| Renderer, utófeldolgozás, minőségi szintek | 4988–6317 | teljes olvasás (részjegyzet: `audit/A05_…`) |
| Előtöltés, rajtkapu, TRI4X fejléc | 35789–35822, 37160–37345 | teljes olvasás |
| AI-lépés eleje | 39811–39862 | teljes olvasás |
| A teljes fájl | 1–44917 | statikus mérőszámok (3. pont), szakasz-térkép |
| Pályánkénti környezet-építők | kb. 8900–21836, 25709–29630 | **nem olvastuk végig**; csak mérőszám és függvényméret |
| LOD/merge-réteg, autóépítés, GLB-betöltő törzse, HUD-logika, hang | — | **nem olvastuk végig**; célzott keresés és mérőszám |
| UE5 váz | `ue5/Source/**` (3513 sor) | fejlécminta + szerkezet |
| QA-szkript, konfiguráció, naplók | `scripts/qa-reference7.mjs`, `vercel.json`, `.gitignore`, `CHANGELOG.md`, `ITERATION_LOG.md` | célzott olvasás |

A négy `audit/A0x` fájl munkaközi részjegyzet (az ügynökök a használati limiten megszakadtak), de mind a 84 hivatkozásuk gépileg ellenőrzött és pontos.

## 3. Kódminőségi mérőszámok

| Mérőszám | Érték | Mit jelent |
|---|---|---|
| Fájlméret | 44 917 sor, 3 067 039 bájt, egyetlen `<script type="module">` (1781–44682) | nincs modulhatár, nincs felelősségi kör |
| Függvények | 1013 `function` deklaráció + 374 nyílfüggvény-konstans | közös névtér |
| Leghosszabb függvények | `buildHighwayPanoramaPolished` 919 sor, `buildNeonCityPolished` 891, `createCrowd60` 820, `mergeCarMeshes` 500 | áttekinthetetlen egységek |
| Modul-szintű állapot | 82 `let`, 438 `const`, 93 egyedi `window.__apex*` globális (190 hivatkozás) | bárhonnan írható állapot |
| Iterációs rétegek | 171 egyedi `APEX-…` jelölő, 1029 előfordulás | folt folton |
| Kapcsolók | 97 egyedi `?no…=` kill-switch, 156 `location.search` hivatkozás, 52 külön `URLSearchParams` példányosítás | tesztelhetetlen konfigurációs tér |
| Hibakezelés | 225 `try`, **68 üres `catch`**, 36 naplózó `catch`, 16 `throw` | elnyelt hibák |
| Életciklus | 831 geometria- és 782 anyag-konstruktor, 32 `CanvasTexture`, 6 render target ↔ 90 `dispose()` | szivárgásveszély |
| Figyelők, időzítők | 58 `addEventListener` / 8 `removeEventListener`; 33 `setTimeout` / 12 `clearTimeout`; 2 `setInterval` / 0 `clearInterval` | halmozódó mellékhatások |
| Forró út | 128 `traverse(`, 213 `new THREE.Vector3`, 174 `.clone()` | képkockánkénti munka és szemét |
| Nem-determinizmus | 121 `Math.random()`, 39 `performance.now()` | nem visszajátszható szimuláció |
| Shader-foltok | 36 `onBeforeCompile` | törékeny, verziófüggő injekciók |
| Beágyazott adat | 603 KB base64 JPEG egyetlen sorban | minden betöltéskor újra-parse |
| Minőségbiztosítás | nincs `package.json`, teszt, lint, típus, CI | nincs védőháló |

A beágyazott kép: [index.html:3393] `const IMG={menu:"data:image/jpeg;base64,`. A hibakereső kampó, amelyen át a teljes belső állapot kívülről írható: [index.html:44666] `window.__apex={renderer:renderer,scene:scene,camera:camera,THREE:THREE,`.

## 4. A panaszok gyökérokai

### 4.1. Fekete terület a kép közepén

**A bejelentett hiba bizonyított oka: hibás (NaN) képpont az autó anyagából, amelyet a bloom fekete téglalappá ken szét** (DEF-046). A hibalánc lépésenként:

1. A letöltött autómodellek egyszerű anyagát a játék futásidőben „fizikai" anyaggá alakítja. A megjegyzés szerint a hiányzó mezőket előbb pótolni kell, ezért van egy kézzel írt alapérték-lista: [index.html:36905] `const physDefaults={clearcoat:0,clearcoatRoughness:0,clearcoatNormalMap:null,`. **Ebből a listából kimaradt az `anisotropy` és az `anisotropyRotation`.**
2. A másolás ezért definiálatlan értéket visz át: [index.html:36918] `phys.copy(m);`.
3. A „karbon" (0,35) és a „felni" (0,6) osztály később bekapcsolja az anizotrópiát: [index.html:33798] `env: 1.3,  anisotropy: 0.35 }`, [index.html:33834] `mat.anisotropy = Math.max(mat.anisotropy || 0, p.anisotropy);`. A `|| 0` a definiálatlan erősséget elfedi, az irányszög viszont definiálatlan marad.
4. A könyvtár ebből irányvektort számol: [lib/three.module.min.js:6] `e.anisotropy*Math.cos(e.anisotropyRotation)`. A definiálatlan szög koszinusza NaN, így az anyag **minden** képpontja NaN.
5. Az `auto`, `medium` és `high` szinten fut a bloom: [index.html:5993] `bloomPass=new UnrealBloomPass(`. Az elmosás öt lépcsője a NaN-t vízszintesen és függőlegesen továbbadja, ezért a folt éles szélű, tengelypárhuzamos, tiszta fekete téglalap. NaN-védelem a teljes kódban nincs.

**Mérés** (fej nélküli böngésző, a repó változatlan másolata; `nurburgring-gt`, `auto` minőség, követő kamera, nyolc autóirány; az éles kiszolgálást utánzó, szabványos GLB-kkel, mert a valódi modellek nincsenek a repóban):

| Változat | NaN képpont | Közel fekete a kép középső 60%-ában |
|---|---|---|
| jelenlegi kód | 5 irányban 475–865 (fél felbontáson) | ezekben az irányokban 95–100% |
| `?nopbrcar=1` kapcsolóval | 0 | legfeljebb 6,9% |
| a két hiányzó mező pótlásával (csak memóriában) | 0 | legfeljebb 6,0% |

Kiegészítő próbák: `high` szinten 48 autóirányból 38 hibás; a beépített, nem letöltött autóval két pályán 96 irányból 0. Egyetlen, néhány képpontos mesterséges NaN-folt 2318 képpont széles képen 1181 képpont széles fekete téglalapot adott. A tulaj képén (1855 képpont széles) a folt lépcsős: felül 1080, alul 1332 képpont széles, és a bloom sugarával visszaszámolva a forrás oda esik, ahol követő nézetben a játékos autója van (becslés a kép alapján).

**Mi nincs bizonyítva:** a valódi modellek anyagnevei innen nem ellenőrizhetők. A hiba azoknál a modelleknél lép fel, amelyek egyszerű anyagának neve illik a karbon- vagy felni-mintára ([index.html:36854] `if(/carbon|fibre|fiber|kevlar/.test(n))return "carbon";`). Ezt a tulaj egy perc alatt eldöntheti: az éles játékot `?nopbrcar=1` kiegészítéssel megnyitva a fekete téglalapnak el kell tűnnie.

**Nem vizsgált, de valószínű kapcsolat:** a többmintás élsimítást és a környezeti takarást a projekt szintén „fekete jelenet" miatt tiltotta le. Mivel ezek is szomszédos képpontokat olvasnak, elképzelhető, hogy ugyanaz a NaN-forrás állt mögöttük. Ezt a W12 a NaN-felületes próbajelenettel dönti el.

**Javítás a legacy játékban:** a tulaj külön kérésére önálló pull requestben elkészült, és a `main` ágba beolvasztva ([HenrikFaul/Apex#2](https://github.com/HenrikFaul/Apex/pull/2), `699b8be` commit): a `physDefaults` lista megkapta az `anisotropy:0, anisotropyRotation:0` mezőket. Ez egyetlen sor. A módosított fájllal két pályán, pályánként 12 irányból mérve a hibás irányok száma 10-ről 0-ra csökkent. Az összefésülés önmagában nem élesít, mert a git-alapú telepítés ki van kapcsolva. A DEF-046 az éles játékban addig nyitott, amíg az új telepítés ki nem megy, és a tulaj nem ellenőrizte.

A fentitől függetlenül a kódban **nincs olyan szabály, amely garantálná, hogy a kamera és a néző között nem áll opak geometria**, és nincs automata teszt, amely fekete képet keresne. Három további mechanizmus is tud sötét vagy takart képet adni:

- **Környezeti elem az úttesten.** A procedurális elhelyezés a pálya egy szakaszához igazít, a többi szakaszt nem nézi. A fejlesztők saját mérése a javítás előtt: [ITERATION_LOG.md:4473] `kifelé tolás/eldobás. Audit 31 pálya előtt: 15 319 asset, 885 zóna-sértés,` — ebből 826 blokkoló és 141 az úttesten. A pótlólagos „őr" ([index.html:8594] `/* ===== APEX-P0BLD — épület-az-úton guard (P0 sáv A) =====`) utólag tologat, a saját naplója szerint több pályán maradt sértés, és 23 pályát nem mértek újra.
- **Cockpit-kamera a karosszéria-héjban.** A belső nézet a kocsi összevont héján belül ül, a kilátást vágósík és láthatóság-kapcsolgatás adja; a módváltás közben a kamera átmegy a karosszérián, a láthatóság időzítése képletbe van égetve: [index.html:40411] `if (to === 1) { cockpit = e > 0.65; helmetCabin = e < 0.85; }`.
- **Követő kamera fal mellett.** Az ütközéskezelés a kamerát a kocsi felé húzza, de legfeljebb 3,4 m-ig: [index.html:41544] `Math.max(_camAllowed,3.4)`. Ha a fal ennél közelebb van, a kamera a fal túloldalára vagy a falba kerül. A megjegyzés maga rögzíti az előzményt: korábban a kamera a saját karosszériába került.

Ezekhez társul a renderlánc története: a többmintás célpuffer és a bloom együtt fekete jelenetet adott ([index.html:5969] `SwiftShader/ANGLE alatt elveszik -> fekete jelenet minden`), a környezeti takarás mélységtextúrája visszacsatolási hurkot okozott ([index.html:5986] `if(ssaoWanted){composer.writeBuffer.depthTexture=new THREE.DepthTexture(innerWidth,innerHeight);`), a válasz pedig mindkét esetben a funkció letiltása volt. A törlési szín megváltoztatása tünetkezelés: [index.html:5106] `renderer.setClearColor(0x101722,1); /* fekete jelenet ellen: sosem tiszta fekete clear */`.

**Gyökérok:** futásidejű anyagátalakítás ellenőrizetlen mezőmásolással, NaN-védelem nélküli renderlánc; emellett a kamera, a tartalom-elhelyezés és a renderlánc között nincs kikényszerített szerződés. A hibákat esetenként, kapcsolóval foltozták. **Az újraírásban:** a HDR jelenetpufferben nem lehet nem véges képpont (QG-STAB-04, W03), az anyagok teljes, validált adatból készülnek (W11, W14), a bloom bemenete védett (W12), kamera-invariáns (QG-STAB-03), zóna-validátor a pályaadaton (W05), valódi belső tér vágósík nélkül (W14), fekete-kép detektor minden körbejáráson (QG-STAB-02).

### 4.2. Lassú indulás és akadó visszaszámlálás

A „Verseny" gomb után a kód sorban a következőket teszi:

1. Megvárja a játékos nagy részletességű GLB-jét és az AI-mezőny LOD-modelljeit: [index.html:43294] `const _needAI=_ref11glbOff()?(IS_MOBILE?1:6):(IS_MOBILE?3:8);` — asztali gépen 8 AI-modell. Az alapértelmezett játékosautó valódi márkás modell: [index.html:37268] `const DEFAULT_GLB_BY_CAT={gt3:["gt3","porsche-992-gt3r"],`.
2. A modelleket három párhuzamos feldolgozó dolgozza fel **a főszálon**: [index.html:37326] `await Promise.all(_heap82Part("parse")?[worker()]:[worker(),worker(),worker()]);`.
3. Ha ez nem készül el, 45 másodperc után ad fel: [index.html:43306] `(isFinite(_gw)&&_gw>=1000&&_gw<=300000)?_gw:(IS_MOBILE?12000:45000)));`.
4. Ezután épül fel a pálya és a környezet JavaScriptben, majd a futam.
5. A visszaszámláló fali órája még az első kirajzolt képkocka **előtt** indul: [index.html:43367] `mode="countdown";countdownT=3.6;_cdArm();syncTouch();` és [index.html:38579] `function _cdArm(){_cdEnd=performance.now()+3600;_cdPauseAt=0;`. A fájlban nincs shader-előfordítás, így az első képkockák másodpercekig tarthatnak — ezt a kód megjegyzése is rögzíti: [index.html:44572] `/* APEX-P0DESK: faliora, nem clampelt dt — lassu frame (1-3 s) eseten`. Ha a képkockák elakadnak, 6 másodperc után egy időzítő kényszeríti a rajtot: [index.html:38582] `if(!_P0DESK_OFF)_cdWatch=setTimeout(()=>{if(mode==="countdown"&&!document.hidden)_cdForceGo("watchdog");},6000);}`.
6. A háttérben közben tovább folyik a modellek feldolgozása és cseréje, verseny alatt is: [index.html:37183] `if(mode==="race"||mode==="countdown")swapAIVisuals();}`.

Ehhez jön, hogy a 3 MB-os fájlt a böngésző minden betöltéskor újra értelmezi, a telepítésben nincs gyorsítótár-fejléc ([vercel.json:4] `"git": { "deploymentEnabled": false }` az egyetlen érdemi beállítás), és a modellek nincsenek a repóban ([.gitignore:3] `assets/models/vehicles/*.glb`).

**Gyökérok:** a tartalom-előkészítés futásidőben, a főszálon történik; a rajt logikája a megjelenítéshez és időzítőkhöz van kötve. **Az újraírásban:** offline asset-pipeline és worker-betöltő (W04), előre gyártott pályageometria (W05), a rajtengedélyt a versenybíró adja és csak betöltött, előmelegített jelenetre (W02, W09), kapuk: QG-LOAD-01…03.

### 4.3. Rossz irányíthatóság

- **A modell kinematikus.** A kocsi iránya közvetlenül integrálódik: [index.html:39544] `p.heading+=yawRate*dt;`, a sebességvektor az új irányból áll össze: [index.html:39574] `p.vel.copy(nf).multiplyScalar(vf).addScaledVector(nr,vr);`. Az oldalcsúszás nem gumierőből adódik, hanem exponenciálisan lecseng: [index.html:39554] `vr*=Math.exp(-gripRate*dt);`. A „tapadási határ" egy szögsebesség-korlát: [index.html:4612] `const cap = latCap(muVal, down) * circle * (hand ? 1.22 : 1) / speed;`. Nincs kerék, felfüggesztés, súlyáthelyezés, nyomatékgörbe vagy váltó: [index.html:4626] `return spec.accel * gas * Math.max(0, 1 - Math.pow(x, 3)) * (assist === 0 ? 1 : 0.985);`.
- **A kormányt a kód veszi el a játékostól.** A kormányparancs felső határa a tapadási határ 102–108%-a: [index.html:39477] `const over=cfg.assist===0?1.35:_P0DRIVE?(cfg.assist===2?1.02:1.08)`, és ez a limit szorozza a bemenetet: [index.html:39480] `const _baseLimit=THREE.MathUtils.clamp(over*capYaw*_circle/Math.max(yawPerSteer,1e-6),.06,1);`. A kocsit nem lehet a határon túl fordítani, ezért érződik tompának és alulkormányzottnak.
- **Hat egymásra rakott fokozat a jelútban:** eszköz-választás ([index.html:39460] `const _cand=[[input.padSteer,2,.12],[touch.steer,1,.05],[input.left-input.right,0,0]]`), holtzóna és görbe, 80 ms-os aluláteresztő ([index.html:39483] `(steerIn-(p._ref10Steer||0))*(1-Math.exp(-dt/.08));steerIn=p._ref10Steer;`), tapadásfüggő limit, rátakorlát ([index.html:39488] `p.steer+=THREE.MathUtils.clamp(target-p.steer,-rate*dt,rate*dt);`), végül yaw-aluláteresztő ([index.html:39540] `p._yawSm+=(_yawT-p._yawSm)*(1-Math.exp(-dt/(_REF10DRIVE&&_P0DRIVE?.055:_P0DRIVE?.045:.07)));`). Erre jön a kamera 190–250 ms-os követési késése: [index.html:41482] `dampF(P0STEER?5.2-speed01*1.2:3.4-speed01*1.3,dt); // P0: tau ~190-250 ms`.
- **A bemenet képkockánként egyszer, fali órával mintavételez:** [index.html:39236] `const now=performance.now(),pdt=Math.min((now-_pollT)/1000,.05);_pollT=now;`. Három eszközprofil van definiálva, de csak egy van bekötve: [index.html:39252] `const _prof=APEX_INPUT_PROFILES.digital;`.
- **Alacsony képkockasebességnél lassított felvétel.** A fix lépés 1/60 s, képkockánként legfeljebb három: [index.html:44597] `while(_P0S.acc>=_P0S.STEP-1e-9&&steps<3){_P0S.acc-=_P0S.STEP;steps++;}`; a többlet idő eldobódik, interpoláció nincs. Alacsony szinten a megjelenítés 30 FPS-re van korlátozva: [index.html:44544] `const _capFps=IS_MOBILE?_DEGRADE_FPS[Math.min(_mobileDegrade,4)]:30;`.
- **A fal láthatatlan oldalirányú korlát a középvonaltól mérve:** [index.html:39584] `const lim=ROAD_W/2+p0id(currentTrack).wall-1.05`; a kocsi magassága a spline-hoz van kötve, valódi ütközési geometria nincs. A falkezelés két, kapcsolóval választott változatban, duplikálva él.
- **Az alap segédszintet egy kill-switch dönti el:** [index.html:4901] `brakeBias:56,assist:_P0DRIVE?2:1,glb:null`.
- **Az AI más fizikával megy**, saját tapadás-kalibrációval és gumiszalaggal: [index.html:39836] `vTop *= 1 + clamp((-rel - 120) / 1400, -0.012, 0.018);`.

**Gyökérok:** nincs fizikai modell, csak hangolt képletek; a segédek a modell belsejébe vannak keverve; a szimuláció a megjelenítés ütemétől függ. **Az újraírásban:** merev test és gumimodell (W06), a segédek külön rétegben és a bemenet szimulációs lépésenként (W07), fix 120 Hz interpolációval (W02), mérhető kapuk: QG-HAND-01…04, QG-SIM-01…02.

### 4.4. Elmaradó grafika

- **Nincs valódi környezeti megvilágítás.** A tükröződések forrása egy rajzolt színátmenet: [index.html:6113] `const c=document.createElement("canvas");c.width=512;c.height=256;`.
- **Egyetlen, nem kaszkádolt árnyéktérkép** 40–68 m-es környezetre: [index.html:6058] `const ext=q==="high"?68:q==="low"?40:52;      // szűkebb ortho = finomabb texel`.
- **Kikapcsolt minőségi funkciók.** Az élsimítás mintaszáma a kiszámítás után nullázódik: [index.html:6031] `msaa=0; /* composer MSAA tiltva: bloom+MSAA fekete jelenet (diag10), lasd setupComposer */`; a környezeti takarás csak URL-kapcsolóval él: [index.html:5976] `const ssaoWanted=!IS_MOBILE&&new URLSearchParams(location.search).get("ssao")==="1";`; mobilon az utófeldolgozó lánc 4×4-es csonk: [index.html:5972] `const _tiny=P0PERF&&IS_MOBILE; /* APEX-P0PERF: mobilon composer sosem`.
- **A bloom shaderét futásidőben, szövegcserével írják át:** [index.html:5994] `_lh.fragmentShader=_lh.fragmentShader.replace("float v = dot( texel.xyz, luma );"` — a könyvtár frissítésekor csendben megszűnik működni.
- **A tartalom procedurális:** 831 geometria- és 782 anyag-konstruktor, 32 vászonra rajzolt textúra; a pályák dobozokból és rajzolt homlokzatokból állnak, textúrakészletek nélkül.
- **Az autók** vagy kódból formázott karosszériák, vagy valódi márkás, vegyes licencű (CC BY, CC BY-NC-SA, részben ismeretlen) letöltött modellek. A háromszög-négyszerezés a saját megjegyzése szerint sem ad részletet: [index.html:35797] `ŐSZINTE MEGJEGYZÉS: a sík felezés önmagában NEM ad új részletet`.
- **A fejlesztők saját értékelése:** [CHANGELOG.md:9] `~20-27/60, kapu 42 — nem cinematic kész.`

**Gyökérok:** a látványt kódból próbálták előállítani asset-pipeline és fényrendszer nélkül, a megjelenítési döntéseket pedig szoftveres megjelenítőn tapasztalt hibák vezérelték. **Az újraírásban:** renderer-alap méréssel (W03), valódi assetek (W04, W14–W16), fény és anyag (W11), utófeldolgozás (W12), kapuk: QG-VIS-01…02.

### 4.5. Memória- és processzor-túlhasználat

- **Erőforrás-életciklus nincs:** 1613 geometria- és anyag-konstruktorra 90 felszabadítás jut; a takarítás külön foltként, csak mobil/alacsony ágon aktív: [index.html:5014] `return (typeof IS_MOBILE!=="undefined"&&IS_MOBILE)||`.
- **Két megjelenítő kontextus:** a garázs saját renderert hoz létre ([index.html:3936] `var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: !isMobile`) a játéké mellé ([index.html:5105] `const renderer=new THREE.WebGLRenderer({antialias:!IS_MOBILE,powerPreference:`).
- **Képkockánkénti jelenet-bejárás és keresés:** a minőségbeállítás a teljes jelenetet bejárja ([index.html:6070] `scene.traverse(o=>{ /* APEX-P0PERF: aniso-traverse csak q/env/race váltáskor */`), a kamera név szerint keres a jelenetgráfban ([index.html:40530] `if (p.visual.cockpit) { const _rp=p.visual.cockpit.getObjectByName('cockpitRoof');`).
- **Drága munka a főciklusban:** szektoronkénti környezet-sütés hat jelenet-rendereléssel: [index.html:44080] `try { state.cubeCam.update(ctx.renderer, ctx.scene); }`.
- **Két párhuzamos degradációs létra** és egy vissza nem forduló „hővédelem", amely asztali gépen is lekapcsol funkciókat: [index.html:44558] `if(bloomPass)bloomPass.enabled=false;reflDisabled=true;cinematicLow=true;`.
- **Időzítő alapú állapot-szinkron:** [index.html:41198] `setInterval(() => {`.
- A mért terhelés (a fejlesztők naplója szerint) pályánként 2,2–2,7 millió forrás-háromszög és 1–3,3 millió kirajzolt háromszög képkockánként, alacsony szinten 238–464 rajzolási hívással.

**Gyökérok:** a tartalom mennyisége és a futásidejű összevonási/ritkítási rétegek heurisztikái helyettesítik a tervezett költségvetést. **Az újraírásban:** explicit erőforrás-hatókörök (W02), manifest szerinti memória-könyvelés (W04), költségvetés és szivárgás-kapuk (QG-PERF-01…02, QG-MEM-01…02, W19).

## 5. Kódminőségi megállapítások témánként

| Téma | Megállapítás | Bizonyíték |
|---|---|---|
| Állapotkezelés | A játék állapota egy modul-szintű sztring és egy maroknyi globális; az átmenetek szétszórva történnek | [index.html:38572] `let mode="menu",raceGroup=null,player=null,ais=[],entries=[];` |
| Render-állapot | A megjelenítő lánc elemei modul-szintű, bárhonnan írt változók | [index.html:5280] `let composer=null,bloomPass=null,fxaaPass=null,speedPass=null,ssaoPass=null,guardSpeedOff=false,guardSsaoOff=false;` |
| Hibakezelés | A kontextusvesztés utáni helyreállítás két üres `catch` | [index.html:5108] `try{applyQuality();}catch(e){}try{scheduleAnimate();}catch(e){}` |
| Halott konfiguráció | A minőségi tábla élsimítás-mezője semmit nem vezérel, mert később felülíródik | [index.html:5153] `auto:  {prCap:1.25,ssFloor:1.0,  msaa:2, maxPixels:2073600, shadow:1024, bloom:true},` |
| Duplikáció | Ugyanaz a tábla két helyen, két néven | [index.html:4546] `const OPT = { soft: 102, medium: 108, hard: 112, inter: 74 };` |
| Mellékhatás a szimulációban | A fizikai lépés véletlent használ és részecskét bocsát ki | [index.html:39501] `for(let i=0;i<3;i++)flame.emit(p.pos.x-fwd.x*2.4+(Math.random()-.5)*.6,p.pos.y+.42` |
| Szabálylogika | A kapu-validátor fut, de a körszámlálást és a futam végét nem védi | [index.html:39646] `if(lapNow>p.lap&&p.progress>0){` |
| Párhuzamos megoldások | Két replay-rendező él egymás mellett | [index.html:41243] `function _r11ReplayPose(dt) {` |
| Hibás effekt | A szélvonal-shader alfája minden csúcsban nulla, az effekt teljes egészében eldobódik | [index.html:43617] `" if(vA<0.003)discard;",` |
| Megtévesztő visszajelzés | A „RAJT!" felirat 0,6 másodperccel a tényleges indulás előtt jelenik meg | [index.html:44577] `const c=Math.ceil(countdownT-.6);` |
| Önmagát rontó szabályozó | A mobil képkocka-sapka létra a függőleges szinkron kvantálása miatt magát degradálja | [index.html:5284] `const _DEGRADE_PR=[1,.85,.72,.6,.5],_DEGRADE_FPS=[30,28,25,22,20];` |

Szempontonkénti értékelés (1 = elfogadhatatlan, 5 = kiváló):

| Szempont | Jegy | Indoklás |
|---|---|---|
| Szerkezet, felelősségi körök | 1 | egyetlen fájl, nincs modulhatár |
| Állapotkezelés | 1 | globális, sztring alapú, szétszórt |
| Hibakezelés | 1 | 68 elnyelt hiba, néma tartalékok |
| Tesztelhetőség | 1 | nincs teszt; a szimuláció a megjelenítéssel és a DOM-mal összefonódik |
| Determinizmus | 1 | véletlen és fali óra a szimulációban |
| Életciklus, memória | 2 | utólagos takarító foltok, részleges lefedéssel |
| Olvashatóság | 2 | sűrű, hosszú sorok; ugyanakkor sok a magyarázó megjegyzés |
| Őszinteség a kódban | 4 | a megjegyzések gyakran pontosan rögzítik a hiba okát és a kompromisszumot — ez az audit egyik legjobb forrása volt |
| Algoritmikus ötletek | 3 | több átvihető elem (lásd `03_UJRAHASZNOSITASI_LELTAR.md`) |

## 6. Folyamat-audit — hogyan keletkeztek a regressziók

- **Mérés rossz helyen.** A QA-szkript szoftveres megjelenítővel fut ([scripts/qa-reference7.mjs:313] `args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader",`), alapértelmezésben 640×360-on ([scripts/qa-reference7.mjs:21] `QA_W/QA_H (KPI viewport, alap 640x360)`). A megjelenítési döntések (pl. az élsimítás letiltása) így egy olyan környezet hibáihoz igazodtak, amelyet a játékos soha nem lát.
- **Hiúsági mérőszám célként.** [ITERATION_LOG.md:4485] `448k-1,17M/frame mobil/low, heap ~30 MB. Forrás-játékosautó 935 036 tri` — a cél „≥ 2 millió forrás-háromszög", ami sem a látványt, sem a teljesítményt nem javítja.
- **Önpontozás elfogadás helyett.** Ugyanaz a bejegyzés: [ITERATION_LOG.md:4487] `NEM cinematic kész. László telefonos elfogadása hátravan.` — a kapu (42/60) soha nem teljesült, a fejlesztés mégis új funkciókkal folytatódott.
- **Kapu nélküli élesítés.** A Vercel-projekten a legutóbbi hat éles telepítés 7,4 óra alatt ment ki kézzel; a git-alapú telepítés ki van kapcsolva, a modellek nincsenek a repóban, a játékban nincs build-azonosító. Egy hibajelentésről nem dönthető el, melyik kódra vonatkozik.
- **Téves gyökérok, bizonyítás nélkül.** A fekete téglalapot a projekt már egyszer lezárta: [ITERATION_LOG.md:3703] `APEX-P0DESK — desktop fekete téglalap + beragadó countdown + drift`. A bejegyzés a saját karosszériába húzott kamerát nevezte meg, és a legkisebb kameratávolságot emelte meg. A valódi forrást (4.1) nem kereste meg, ezért a hiba megmaradt. A záró próba ráadásul nem is láthatta a hibát: [ITERATION_LOG.md:3734] `Caveat: QA SwiftShader + quality=low desktop viewporton;`, alacsony szinten pedig nincs bloom ([index.html:44640] `renderer.render(scene,camera); /* P0 low: nincs composer */`). A tanulság: hibajavítás csak akkor zárható le, ha a hiba előbb reprodukálva volt, és a javítás önmagában megszünteti.
- **Kapcsoló minden iterációhoz.** Minden változás „biztonsági" kapcsolót kapott, így a hibás ág soha nem került ki a kódból, és a tesztelendő kombinációk száma minden nappal nőtt.
- **Dokumentáció-eltérés.** A leírás egyetlen, kb. 2 km-es pályáról szól ([ARCHITECTURE.md:31] `- **Pálya:** ~1,96 km zárt spline emelkedőkkel`), a kód 31 pályát tartalmaz.
- **Hatókör-szétfolyás.** Egy hét alatt párhuzamosan készült webes játék, Android-héj, Godot-változat és UE5-váz; egyik sem ért el elfogadott állapotot.
- **Jogi kockázat.** Az alapértelmezett autók valódi márkák letöltött, vegyes, részben ismeretlen licencű modelljei, a pályák valódi versenypályák nevét viselik, a játék pedig nyilvános címen fut.

## 7. Mellékprojektek

- **UE5 (`ue5/`)**: 3513 sor C++ váz UE 5.6-ra, tartalom nélkül (a `Content/` alatt csak helykitöltők). A kód ebben a környezetben soha nem fordult. Az azonosítók vegyesen magyarok és angolok: [ue5/Source/ApexMotorsport/ApexVehiclePawn.h:42] `float TomegKg = 1200.0f;`. Értéke: használható kiindulás az osztályszerkezethez és a pálya-spline adatokhoz, de minden állítása „NOT RUN" a tulaj gépén történő fordításig.
- **Godot (`godot/`)** és **Android (`android/`)**: kísérleti héjak a legacy játék köré; az újraírás nem épít rájuk. Az Android-csomagolást a W19 az új buildre építi újra.
- **Adatfájlok**: `tracks/tracks.json` (27 pálya, 381 kontrollpont; további 4 pálya csak az `index.html`-ben él, együtt 31 pálya, 814 pont), `vehicle_rig_map.json` (csomópont-elnevezési szerződés), `ue5/Tracks/*_spline.json` — ezek a legértékesebb átvihető elemek, karantén-validáció után.

## 8. A megkezdett újraírás állapota (`main`, `1337a69`)

Az audit ideje alatt a `main` ágra felkerült egy „W01+W02" commit, amely a `game/` könyvtárban létrehozta az új váz első változatát. Első észrevételek (a részletes állapotfelmérés a `web/W01_…` és `web/W02_…` fájlban):

- **Jó irány:** a fix lépésű ciklus egész számú akkumulátorral dolgozik, az eldobott időt naplózott időadósságként kezeli, típusos hibákat dob; van függőségi ellenőrző, manifest-séma és bizonyíték-séma.
- **Hiány:** a CI-folyamat a `game/.github/workflows/` alatt van, ahol a GitHub nem futtatja — a védőháló tehát még nem él. Nincs lefedettség-mérő eszköz, és a 12 magmodulra 4 tesztfájl jut, így a QG-CODE-02 nem igazolható. A ciklus képkockánként új jelentés-objektumot hoz létre.
- **Frissítés (`699b8be`):** a `main` ágon azóta a W01–W11 első változata is megjelent. Ezt ez az audit nem vizsgálta; az állapotukat a sprintfájlok kapuinak bizonyítéka dönti el.
- **Következmény:** a W01 és W02 sprint nem tekinthető lezártnak a részletes sprintfájl kapuinak bizonyítéka nélkül.

## 9. Hibaregiszter

Súlyosság: P0 = a tulaj öt panaszának közvetlen oka vagy a fejlesztést ellehetetlenítő hiány; P1 = súlyos; P2 = közepes. A „Megoldja" oszlop azt a sprintet jelöli, amelyben az új kódbázis a hibát **szerkezetileg kizárja**.

| ID | Súly | Hiba | Megoldja |
|---|---|---|---|
| DEF-001 | P0 | A kamera opak geometriába kerülhet; nincs invariáns és teszt | W08 |
| DEF-002 | P0 | Környezeti elemek az úttesten; elhelyezés zóna-ellenőrzés nélkül | W05, W15 |
| DEF-003 | P0 | Cockpit-kamera a karosszéria-héjban, vágósíkkal foltozva | W08, W14 |
| DEF-004 | P1 | Kontextusvesztés kezelése hiányos, elnyelt hibákkal | W03 |
| DEF-005 | P1 | Fekete-jelenet hibák javítás helyett funkció-letiltással kezelve | W03, W12 |
| DEF-006 | P0 | A rajt 9 modell betöltésére vár, 45 s időkorláttal, főszálas feldolgozással | W04 |
| DEF-007 | P0 | Pálya és környezet futásidőben, JavaScriptben épül | W04, W05, W15 |
| DEF-008 | P1 | A visszaszámláló órája az első képkocka előtt indul; nincs shader-előmelegítés | W02, W03, W09 |
| DEF-009 | P1 | 603 KB beágyazott kép, 3 MB-os modul, nincs gyorsítótár-stratégia | W01, W04 |
| DEF-010 | P2 | Modell-feldolgozás és -csere verseny közben | W04 |
| DEF-011 | P0 | Kinematikus „yaw-igény" modell gumimodell helyett | W06 |
| DEF-012 | P0 | Hat egymásra rakott fokozat a kormány jelútjában, plusz kamera-késés | W07, W08 |
| DEF-013 | P0 | A kormányparancs automatikus levágása a tapadási határnál | W06, W07 |
| DEF-014 | P0 | A szimuláció lelassul alacsony képkockasebességnél; nincs interpoláció | W02 |
| DEF-015 | P1 | Bemenet képkockánként egyszer, fali órával; csak egy profil bekötve | W07 |
| DEF-016 | P1 | A fal láthatatlan oldal-korlát; nincs ütközési geometria | W05, W06 |
| DEF-017 | P1 | Nem determinisztikus szimuláció, mellékhatásokkal a lépésben | W02, W06 |
| DEF-018 | P1 | Az AI külön, sínen futó modellel és gumiszalaggal megy | W09 |
| DEF-019 | P2 | A körérvényesítés nem védi a körszámlálást | W09 |
| DEF-020 | P0 | Nincs valódi környezeti megvilágítás (rajzolt színátmenet) | W11 |
| DEF-021 | P1 | Egyetlen, nem kaszkádolt árnyéktérkép | W11 |
| DEF-022 | P1 | Élsimítás, környezeti takarás, utófeldolgozás kikapcsolva | W12 |
| DEF-023 | P1 | Rajzolt textúrák és doboz-geometria a főszereplő felületeken | W11, W15 |
| DEF-024 | P1 | Autók: formázott karosszéria vagy jogilag nem kiadható modell | W14 |
| DEF-025 | P2 | Részletet nem adó háromszög-négyszerezés hiúsági cél miatt | W04 |
| DEF-026 | P2 | Megjelenítési döntések szoftveres megjelenítő hibái alapján | W03, W19 |
| DEF-027 | P1 | Nincs erőforrás-életciklus (1613 konstruktor / 90 felszabadítás) | W02, W04 |
| DEF-028 | P1 | Két megjelenítő kontextus (garázs + játék) | W14 |
| DEF-029 | P1 | Képkockánkénti jelenet-bejárás, allokáció és DOM-írás | W02, W17, W19 |
| DEF-030 | P2 | Figyelők és időzítők felszabadítás nélkül | W02 |
| DEF-031 | P2 | Párhuzamos degradációs létrák, vissza nem forduló „hővédelem" | W12, W19 |
| DEF-032 | P0 | Egyfájlos monolit globális állapottal | W01, W02 |
| DEF-033 | P0 | 97 kill-switch, 171 iterációs réteg | W02 |
| DEF-034 | P1 | 68 üres `catch`, néma tartalékok | W02 |
| DEF-035 | P0 | Nincs teszt, lint, típusellenőrzés, CI | W01 |
| DEF-036 | P0 | Nem reprodukálható build, kapu nélküli kézi élesítés | W01, W04, W20 |
| DEF-037 | P1 | Mérés szoftveres megjelenítőn és 640×360-on; önpontozás; hiúsági mérőszám | W01, W19 |
| DEF-038 | P2 | Dokumentáció-eltérés a kódtól | W01 |
| DEF-039 | P1 | Jogi kockázat: valódi márkák, pályanevek, hiányzó vagy korlátozott terjesztési jog | W04, W14, W16 |
| DEF-040 | P2 | Három egymásra rétegzett HUD-rendszer, csonkolt feliratok, dekorációs értékek | W17 |
| DEF-041 | P2 | Szintetizált motorhang, képkockánkénti hangfrissítés | W18 |
| DEF-042 | P2 | UE5 váz: soha nem fordított kód, vegyes nyelvű azonosítók, nincs tartalom | U01 |
| DEF-043 | P2 | Párhuzamos replay-megoldások, időzítős állapot-szinkron | W20 |
| DEF-044 | P2 | Hatókör-szétfolyás négy platformra | W19, U06 |
| DEF-045 | P1 | A nedvesség három független állapot: a fizika az egész pályára kétállású kapcsolót lát ([index.html:4586] `const wet = weather.wet > 0;`), a permet és a pályatükör saját állapotot vezet — a látvány és a tapadás szétcsúszik | W13 |
| DEF-046 | P0 | **A kép közepét kitakaró fekete téglalap:** a futásidejű anyagátalakításból kimaradt `anisotropyRotation` NaN képpontokat ad a karbon- és felni-anyagon, a bloom ezt szétkeni; NaN-védelem nincs (4.1) | W03, W11, W12, W14 |

## 10. Mit jelent ez a tervre nézve

- A hibák túlnyomó része **szerkezeti**: nem egyenként javítandó, hanem olyan felépítéssel kizárandó, amelyben nem tudnak létrejönni. Ezt rögzíti a `KOZOS_ALAP.md` tiltólistája és kapu-katalógusa.
- A sorrend a hibák függőségét követi: előbb védőháló és futtatómag (W01–W03), aztán adat és fizika (W04–W07), kamera és verseny (W08–W10), és csak erre épülve a látvány (W11–W16), majd a felület, hang, teljesítmény és kiadás (W17–W20).
- A legacy kód **értékes forrás marad**: megjegyzései pontosan dokumentálják, mi miért romlott el. Az átvihető elemeket a `03_UJRAHASZNOSITASI_LELTAR.md` sorolja fel.
- Ami ebből a jelentésből hiányzik: a pályánkénti környezet-építők, a LOD/merge-réteg, az autóépítés, a HUD-logika és a hang soronkénti olvasása. Ezek az újraírásban nem kerülnek átvételre kódként, ezért a hiány a sprinttervet nem befolyásolja; ha mégis szükség lesz rájuk, zónánként pótolhatók.
