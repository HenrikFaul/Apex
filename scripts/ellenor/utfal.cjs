/* Áll-e valami az úton? (sötét fal, lelógó domborzat, belógó szikla, ház az alagútban)
   Végigmegy a pályán, és 7 méterenként megnézi, hogy az útfelület fölötti sávban (0,8 m-től TETO m-ig, az út széle nélkül) van-e bármilyen tárgy. Az autókat, az eget, a fényfoltokat és a szándékos páragomolyokat kihagyja,
   a távolság miatt elrejtett tárgyakat is nézi.

     node scripts/ellenor/utfal.cjs <cím> <pálya>[,<pálya>…] [tól m] [ig m]
     node scripts/ellenor/utfal.cjs http://localhost:8020/jatek rio,garda
     TETO=5 node scripts/ellenor/utfal.cjs http://localhost:8020/jatek garda 5200 5700     (az alagutak mennyezetéig)
     GEP=1 …  asztali gépes változat (sűrűbb domborzat); enélkül a telefonos

   20 % fedés fölött hiba (kilépési kód 1); alatta csak kiírja: az többnyire az út széle fölé hajló ág. Playwright kell hozzá; egy 5 km-es pálya kb. fél perc. */
const {chromium}=require("playwright");
const [,,cim,palyak,TOL,IG]=process.argv,TETO=+(process.env.TETO||2.9),LEP=7,ALL=220,HATAR=20;
if(!palyak){console.log("használat: node scripts/ellenor/utfal.cjs <cím> <pálya>[,<pálya>…] [tól m] [ig m]");process.exit(2);}
async function egy(b,tr){
const c=await b.newContext({viewport:{width:480,height:216},deviceScaleFactor:1,isMobile:!process.env.GEP,hasTouch:!process.env.GEP,serviceWorkers:"block"}),p=await c.newPage();p.on("pageerror",e=>console.log("HIBA AZ OLDALON",e.message));
/* a képkockákat vizsgálat közben megállítjuk, hogy a játék ne rajzoljon közbe */
await p.addInitScript(()=>{localStorage.setItem("kep-szint","3");const r=window.requestAnimationFrame.bind(window);window.__sor=[];window.requestAnimationFrame=f=>window.__all?(window.__sor.push(f),0):r(f);window.__tovabb=()=>{window.__all=0;const l=window.__sor;window.__sor=[];for(const f of l)r(f);};});
await p.goto(cim);await p.waitForFunction(()=>{const e=document.getElementById("track-summary");return e&&e.textContent.length>3;},null,{timeout:40000,polling:100});await p.waitForTimeout(800);
await p.evaluate(t=>__apex.selectTrack(t),tr);await p.evaluate(()=>{__apex.cfg.weather="golden";});
await p.evaluate(()=>document.getElementById("btn-race").click());await p.waitForFunction(()=>(__apex.mode==="race"||__apex.mode==="countdown")&&!document.getElementById("glb-loading").classList.contains("on"),null,{timeout:80000,polling:200});
await p.evaluate(()=>__apex.skipCountdown());
await p.evaluate(teto=>{const A=__apex,T=A.THREE,R=A.renderer;window.__f={rt:new T.WebGLRenderTarget(24,12),cam:new T.OrthographicCamera(-1,1,1,-1,.05,8),px:new Uint8Array(24*12*4),db:0};
 window.__vizsgal=(s0,s1,lep)=>{const F=__f,S=A.scene,ki=[],rej=[];const be=[];S.traverse(o=>{if(o.userData&&o.userData.range&&!o.visible){o.visible=true;be.push(o);}});const auto=new Set([A.player.mesh,A.player.group,A.player.obj,...A.ais.flatMap(a=>[a.mesh,a.group,a.obj])].filter(Boolean));
  S.traverse(o=>{if(!o.visible)return;const n=(o.name||'')+'|'+((o.material&&o.material.name)||'');if(auto.has(o)||o===(A.cfg.glb&&A.cfg.glb.group)||/sky|gomoly|tavoli-auto|^eg\b|ideal|iv-|nyil|racing/i.test(n)||o.isPoints||o.isSprite||(o.material&&o.material.blending===T.AdditiveBlending)||(o.material&&o.material.isShaderMaterial&&o.material.side===T.BackSide&&o.geometry&&o.geometry.type==='SphereGeometry')){o.visible=false;rej.push(o);}});
  const bg=S.background,sa=R.shadowMap.autoUpdate,cc=R.getClearColor(new T.Color()),ca=R.getClearAlpha();S.background=null;R.shadowMap.autoUpdate=false;R.setClearColor(0xff00ff,0);
  const w=A.track().width||A.track().track_width_m||(A.track().prof&&A.track().prof.w)||10,fel=Math.min(w,14)/2-1.1,c=F.cam;c.left=-fel;c.right=fel;c.top=teto-1.75;c.bottom=-.95;const V=(p)=>new T.Vector3(p.x,p.y,p.z);let le=lep;
  for(let s=s0;s<s1;s+=le){le=lep;const pa=V(A.sampleAt(s).pos);for(const q of[24,17,12]){if(q<=lep)break;const e=V(A.sampleAt(s+q).pos),jo=[.25,.5,.75].every(k=>V(A.sampleAt(s+q*k).pos).distanceTo(pa.clone().lerp(e,k))<.28);if(jo){le=q;break;}}const qb=V(A.sampleAt(s+le).pos);c.far=le+.6;c.updateProjectionMatrix();c.position.set(pa.x,pa.y+1.75,pa.z);c.up.set(0,1,0);c.lookAt(qb.x,qb.y+1.75,qb.z);c.updateMatrixWorld(true);
   R.setRenderTarget(F.rt);R.clear();R.render(S,c);R.readRenderTargetPixels(F.rt,0,0,24,12,F.px);let n=0,r=0,g=0,bl=0,ix=-1,iy=-1;for(let i=0;i<288;i++){const k=i*4;if(F.px[k+3]>40){n++;r+=F.px[k];g+=F.px[k+1];bl+=F.px[k+2];ix+=i%24;iy+=i/24|0;}}
   if(n>2)ki.push({le,s:Math.round(s),n,x:+(ix/n/24*2-1).toFixed(2),y:+(iy/n/12*2-1).toFixed(2),szin:[r/n,g/n,bl/n].map(Math.round).join()});}
  /* név: az első találatnál tárgyanként külön rajzolva; amelyik a legtöbbet takar, az a bűnös */
  let elozo=-1e9;for(const k of ki){if(k.s-elozo>lep*3){const a=V(A.sampleAt(k.s).pos),b=V(A.sampleAt(k.s+k.le).pos);c.far=k.le+.6;c.updateProjectionMatrix();c.position.set(a.x,a.y+1.75,a.z);c.lookAt(b.x,b.y+1.75,b.z);c.updateMatrixWorld(true);
     const l=[];S.traverseVisible(o=>{if(o.isMesh)l.push([o,o.layers.mask]);});for(const[o]of l)o.layers.set(7);let mx=0;
     for(const[o]of l){o.layers.set(0);R.setRenderTarget(F.rt);R.clear();R.render(S,c);R.readRenderTargetPixels(F.rt,0,0,24,12,F.px);o.layers.set(7);let n=0;for(let i=0;i<288;i++)if(F.px[i*4+3]>40)n++;
       if(n>mx){mx=n;const m=Array.isArray(o.material)?o.material[0]:o.material;k.nev=(o.name||(o.parent&&o.parent.name)||"?")+" ("+(m.name||m.type)+(m.transparent?", áttetsző":"")+")";}}
     for(const[o,m]of l)o.layers.mask=m;}elozo=k.s;}
  R.setRenderTarget(null);S.background=bg;R.shadowMap.autoUpdate=sa;R.setClearColor(cc,ca);for(const o of be)o.visible=false;for(const o of rej)o.visible=true;return ki;};},TETO);
const T=await p.evaluate(()=>__apex.trackLen),a=+(TOL||0),e=Math.min(T,+(IG||T)),ossz=[];
for(let s=a;s<e;s+=ALL){await p.evaluate(q=>{if(window.__all)__tovabb();__apex.teleport(q,0,0);},Math.max(0,s-30));await p.waitForTimeout(s===a?600:60);
 /* a több szakaszból álló túra menet közben tölti be a következő szakaszt: megvárjuk */
 if(await p.evaluate(()=>document.getElementById("glb-loading").classList.contains("on"))){await p.waitForFunction(()=>!document.getElementById("glb-loading").classList.contains("on"),null,{timeout:80000,polling:200});await p.waitForTimeout(400);}
 ossz.push(...await p.evaluate(async([x,y,l])=>{window.__all=1;await new Promise(r=>setTimeout(r,30));return __vizsgal(x,y,l);},[s,Math.min(e,s+ALL),LEP]));}
await c.close();
let g=null;const G=[];for(const k of ossz){if(g&&k.s-g.b<=30&&k.s>=g.b){g.b=k.s;g.n=Math.max(g.n,k.n);if(k.nev&&!g.nev)g.nev=k.nev;}else{g={a:k.s,b:k.s,n:k.n,x:k.x,y:k.y,nev:k.nev};G.push(g);}}
let rossz=0;for(const k of G){const f=Math.round(k.n/2.88);if(f>=HATAR)rossz++;console.log(`  ${f>=HATAR?"HIBA":"    "} ${k.a}–${k.b} m, fedés ${f} %, oldalt ${k.x}, magasság ${k.y}, ${k.nev||"?"}`);}
console.log(`${rossz?"HIBA":"jó  "} ${tr}: ${Math.round(e-a)} m, ${rossz} akadály az úton`);return rossz;}
(async()=>{const b=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]});let n=0;for(const t of palyak.split(","))n+=await egy(b,t);await b.close();process.exit(n?1:0);})().catch(e=>{console.log(String(e).slice(0,400));process.exit(1);});
