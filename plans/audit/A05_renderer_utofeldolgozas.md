# A05 — Renderer, jelenet, fények, árnyék, shaderek, SSAO, utófeldolgozás, minőségi szintek

> **Részjegyzet.** Az ezt író ügynök a használati limiten megszakadt, ezért a megállapítások nyers munkaközi jegyzetek; a kódhivatkozások viszont gépileg ellenőrzöttek. Az összevont értékelés és a hibaregiszter: `../00_AUDIT_KODMINOSEG.md`.

> Auditált commit: 901104b · Lefedettség: teljesen elolvasva index.html 4988–6317 (a teljes zóna); mintavételezve: – (MUNKAKÖZI ÁLLAPOT: a kereszthivatkozások ellenőrzése és a végleges megállapítás-lista folyamatban)

## 1. Megállapítások

(Munkaközi jegyzetek az első szeletből, 4988–5317 — a végleges, súlyosság szerint rendezett lista a teljes olvasás után készül.)

- N01 · A renderer a vásznon is kér MSAA-t asztali gépen, miközben a kép composer-láncon megy át: [index.html:5105] `const renderer=new THREE.WebGLRenderer({antialias:!IS_MOBILE,powerPreference:`
- N02 · A fekete képre adott első válasz tünetkezelés (nem fekete clear-szín): [index.html:5106] `renderer.setClearColor(0x101722,1); /* fekete jelenet ellen: sosem tiszta fekete clear */`
- N03 · Context-loss: csak jelző + toast, visszaállításkor applyQuality + loop-újraindítás üres catch-csel: [index.html:5108] `try{applyQuality();}catch(e){}try{scheduleAnimate();}catch(e){}`
- N04 · Árnyéktérkép kézi ütemezéssel frissül (autoUpdate=false): [index.html:5110] `renderer.shadowMap.autoUpdate=false; // sprint40/29: perf29FrameTick utemezi`
- N05 · AA-politika a fekete képernyő/memória után visszavágva: [index.html:5151] `const AA_POLICY={ /* P0 2026-12-19: biztonsagos alapertelmezes, fekete kepernyo/memoria utan */`
- N06 · Elavult kommentek (a kód már mást csinál): [index.html:5143] `//   ?fg_maxmpx=3.24          auto pixelszám-plafon Mpx (alap 4,67, 0,5–16)` vs. [index.html:5153] `auto:  {prCap:1.25,ssFloor:1.0,  msaa:2, maxPixels:2073600, shadow:1024, bloom:true},`
- N07 · Dupla legacy-konstanskészlet: [index.html:5123] `const PIXEL_RATIO_CAPS={high:2.5,medium:2.0,auto:2.0,low:1.25}; // legacy A-oldal` és [index.html:5161] `const LEGACY_CAPS={high:2.5,medium:2.0,auto:2.0,low:1.25};`
- N08 · Heap-takarítás csak mobil/low ágon aktív: [index.html:5014] `return (typeof IS_MOBILE!=="undefined"&&IS_MOBILE)||`
- N09 · Globális, modul-szintű mutable render-állapot: [index.html:5280] `let composer=null,bloomPass=null,fxaaPass=null,speedPass=null,ssaoPass=null,guardSpeedOff=false,guardSsaoOff=false;`
- N10 · Két párhuzamos degradációs létra (FPS-őr + mobil termál): [index.html:5284] `const _DEGRADE_PR=[1,.85,.72,.6,.5],_DEGRADE_FPS=[30,28,25,22,20];`
- N11 · FXAA + színkorrekció + nap-glare egy passzban, kijelző-térben (tone mapping után): [index.html:5309] `" float mx=max(c.r,max(c.g,c.b));if(mx>1.0)c/=mx;c=max(c,vec3(0.0)); return c+(n-0.5)/255.0;}",`

- N12 · Composer MSAA globálisan letiltva a fekete jelenet miatt (az AA_POLICY.msaa mező halott): [index.html:6031] `msaa=0; /* composer MSAA tiltva: bloom+MSAA fekete jelenet (diag10), lasd setupComposer */`
- N13 · SSAO alapból ki, URL opt-in (fekete kép miatt): [index.html:5976] `const ssaoWanted=!IS_MOBILE&&new URLSearchParams(location.search).get("ssao")==="1";`
- N14 · SSAO depth-feedback-loop története (composer ping-pong pufferek közös depth textúrája): [index.html:5986] `if(ssaoWanted){composer.writeBuffer.depthTexture=new THREE.DepthTexture(innerWidth,innerHeight);`
- N15 · ?ssao=debug ág elérhetetlen (ssaoWanted csak "1"-re igaz): [index.html:5991] `debug:new URLSearchParams(location.search).get("ssao")==="debug"});`
- N16 · Mobilon a composer 4×4-es csonk, „sosem renderel": [index.html:5972] `const _tiny=P0PERF&&IS_MOBILE; /* APEX-P0PERF: mobilon composer sosem`
- N17 · Bloom high-pass shader futásidejű string-patch-csel módosítva: [index.html:5994] `_lh.fragmentShader=_lh.fragmentShader.replace("float v = dot( texel.xyz, luma );"`
- N18 · Egyetlen, nem kaszkádolt árnyéktérkép ±40/52/68 m-re: [index.html:6058] `const ext=q==="high"?68:q==="low"?40:52;      // szűkebb ortho = finomabb texel`
- N19 · Környezeti megvilágítás forrása: 512×256-os 2D canvas-gradiens PMREM-ezve (nincs HDRI, nincs jelenet-probe): [index.html:6113] `const c=document.createElement("canvas");c.width=512;c.height=256;`
- N20 · applyQuality a teljes jelenetet bejárja anizotrópia miatt: [index.html:6070] `scene.traverse(o=>{ /* APEX-P0PERF: aniso-traverse csak q/env/race váltáskor */`
- N21 · Rejtett, sosem látszó sprite-felhők létrehozva: [index.html:6283] `clouds.visible=false; // P7: fbm-felhő váltja ki, fallback: true`
- N22 · Expozíció-simítás NaN-védelem nélkül: [index.html:6308] `renderer.toneMappingExposure=exposureSm;`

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
