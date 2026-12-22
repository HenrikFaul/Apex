# A01 — Főciklus, rajtfolyamat, boot, versenyállapot

> **Részjegyzet.** Az ezt író ügynök a használati limiten megszakadt, ezért a megállapítások nyers munkaközi jegyzetek; a kódhivatkozások viszont gépileg ellenőrzöttek. Az összevont értékelés és a hibaregiszter: `../00_AUDIT_KODMINOSEG.md`.

> Auditált commit: 901104b · Lefedettség: index.html 38571–38799 és 43002–44682 teljesen elolvasva; mintavétel: 42868–43001, 36696–36805, 37160–37374, 21880–21980, 5960–6095, 23940–24060, 24150–24260, 44683–44917 (MUNKAKÖZI ÁLLAPOT — a függőségek mintavétele és a végleges szöveg még hátravan)

## 1. Megállapítások

(Munkaközi jegyzetek az első két szelet után; a végleges, rangsorolt lista a teljes olvasás után készül.)

- **A01-N01 Rajtkapu: 45 s-os watchdog asztali gépen, 9 GLB-re várva** — [index.html:43306] `(isFinite(_gw)&&_gw>=1000&&_gw<=300000)?_gw:(IS_MOBILE?12000:45000)));` · [index.html:43294] `const _needAI=_ref11glbOff()?(IS_MOBILE?1:6):(IS_MOBILE?3:8);`
- **A01-N02 A visszaszámlálás fali órája a build után azonnal, az első kirajzolt képkocka előtt indul** — [index.html:43367] `mode="countdown";countdownT=3.6;_cdArm();syncTouch();` · [index.html:38579] `function _cdArm(){_cdEnd=performance.now()+3600;_cdPauseAt=0;`
- **A01-N03 Watchdog kényszer-rajt 6 s után** — [index.html:38582] `if(!_P0DESK_OFF)_cdWatch=setTimeout(()=>{if(mode==="countdown"&&!document.hidden)_cdForceGo("watchdog");},6000);}`
- **A01-N04 Az újrabelépés-őr csak a kapu idejére él** — [index.html:43329] `}finally{_raceStarting=false;}`
- **A01-N05 FPS-őr vak a 250 ms feletti képkockákra** — [index.html:43433] `if(cfg.quality!=="auto"||mode!=="race"||!(dt>0)||dt>0.25)return;`
- **A01-N06 clearRace a teljes jelenetet bejárja keep-set építéshez** — [index.html:38607] `if(_heap82Part("race")&&typeof scene!=="undefined")keepRoots.push(scene);`
- **A01-N07 Globális, string alapú állapot** — [index.html:38572] `let mode="menu",raceGroup=null,player=null,ais=[],entries=[];`
- **A01-N08 Nincs shader-előmelegítés: a visszaszámlálás alatt fordul minden program** — a fájlban nincs `compileAsync`/`renderer.compile(` hívás (grep: 0 találat); low/mobil menüben 3D render sincs: [index.html:44520] `clock.getDelta();return;} /* APEX-REF11-VISTACAM */`
- **A01-N09 A fejlesztők maguk rögzítették az 1–3 s-os képkockákat a visszaszámlálás alatt** — [index.html:44572] `/* APEX-P0DESK: faliora, nem clampelt dt — lassu frame (1-3 s) eseten`
- **A01-N10 GLB-parse és AI-csere kifejezetten a visszaszámlálás/verseny alatt** — [index.html:37183] `if(mode==="race"||mode==="countdown")swapAIVisuals();}` · [index.html:43342] `if(!IS_MOBILE)ensureCategoryAI();`
- **A01-N11 Szektor-probe sütés (6 jelenet-render + PMREM) a főciklus tickjében** — [index.html:44080] `try { state.cubeCam.update(ctx.renderer, ctx.scene); }` · [index.html:44634] `if(sgProbe2)sgProbe2.tick(dt);`
- **A01-N12 Fix lépés 1/60, max 3 lépés/képkocka, interpoláció nélkül** — [index.html:44597] `while(_P0S.acc>=_P0S.STEP-1e-9&&steps<3){_P0S.acc-=_P0S.STEP;steps++;}`
- **A01-N13 „Hővédelem” asztali gépen is, visszafordíthatatlan; a saját applyQuality() hívása felülírja a kapcsolóit** — [index.html:44558] `if(bloomPass)bloomPass.enabled=false;reflDisabled=true;cinematicLow=true;` · [index.html:6022] `reflDisabled=gs.reflOff;cinematicLow=gs.cinematicLow;`
- **A01-N14 Szélvonal-shader: az alfa csúcsonként számolódik és minden csúcsban 0 → a teljes effekt eldobódik** — [index.html:43594] `" float along=1.0-abs(position.x*2.0);",` · [index.html:43617] `" if(vA<0.003)discard;",`
- **A01-N15 Mobil FPS-sapka létra 30/28/25/22/20 — vsync-kvantálás miatt önmagát degradálja** — [index.html:5284] `const _DEGRADE_PR=[1,.85,.72,.6,.5],_DEGRADE_FPS=[30,28,25,22,20];`
- **A01-N16 „RAJT!” felirat 0,6 s-mal a tényleges indulás előtt** — [index.html:44577] `const c=Math.ceil(countdownT-.6);` · [index.html:44583] `if(countdownT<=0){mode="race";raceT=0;player.lapStart=0;lastCount=4;`
- **A01-N17 Árnyék és tükröződés ugyanarra a páros képkockára ütemezve** — [index.html:23994] `shadowEvery: {high: 1, medium: 2, auto: 2, low: 3},` · [index.html:23998] `reflEvery: {rain: 2, night: 2},`

## 2. Zónatérkép

(nem készült el — lásd az összevont auditot)

## 3. Kódminőségi értékelés

(nem készült el — lásd az összevont auditot)

## 4. Átvihető elemek

(nem készült el — lásd az összevont auditot)

## 5. Tanulságok az újraíráshoz

(nem készült el — lásd az összevont auditot)

## 6. Nyitott kérdések

(nem készült el — lásd az összevont auditot)
