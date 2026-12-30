/* A nedves út fényszalagja: a pálya két oldalát 12 méterenként, ferdén előre, ahogy a pilóta látja, „lefotózza” éjszakai fényben, és képszalagba rakja (lib/tukorsav.js olvassa).
   Használat: a játék mappájában fut egy webszerver (python3 -m http.server 8000), majd
   node scripts/props/tukorsav.cjs <pálya> <időjárás> <kezdet m> <vég m> <kimenet.webp> [mag=45] [ablak=3]
   (a vég lehet 0: akkor a teljes kör készül el)
   Sor: 1016 m hasznos hossz (2048 képpont, 0,5 m/képpont, két végén 4 m átfedés); minden sorhoz két sáv: bal, majd jobb oldal, 48-48 képpont, a magasság négyzetgyökösen osztva.
   Képpont = gyök(fény/4). */
const {chromium}=require("playwright"),fs=require("fs");
const [,,T,WE,S0,S1,KI,MAG=45,ABL=3]=process.argv,s0=+S0,D=12,PORT=process.env.PORT||8000;
let s1=+S1,n=0;
async function resz(i){
  const br=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]}),p=await br.newPage({viewport:{width:640,height:360}});
  p.on("pageerror",e=>console.log("HIBA",String(e).slice(0,300)));if(process.env.UT)await require(process.env.UT)(p);
  await p.addInitScript(()=>{window.__h=1;window.requestAnimationFrame=f=>window.__h?setTimeout(()=>f(performance.now()),60):(window.__f=f,1);});
  await p.goto(`http://localhost:${PORT}/index.html?noautostart=1&quality=medium`);await p.waitForFunction(()=>window.__apex,null,{timeout:90000});
  await p.evaluate(async([t,w])=>{await __apex.selectTrack(t);const e=document.getElementById("sel-weather");e.value=w;e.dispatchEvent(new Event("change",{bubbles:true}));await __apex.startRace({x:1});__apex.skipCountdown();},[T,WE]);
  await p.waitForFunction(()=>!document.querySelector("#glb-loading").classList.contains("on"),null,{timeout:90000});
  if(!s1)s1=await p.evaluate(()=>__apex.trackLen);n=Math.ceil((s1-s0+8)/D);const db=Math.ceil(n/ABL),a=i*db,b=Math.min(n,a+db),ki=[];
  for(let k=a;k<b;k+=12){const e=Math.min(b,k+12);
    await p.evaluate(async([m])=>{const A=__apex;window.__h=1;if(window.__f){const f=__f;window.__f=null;requestAnimationFrame(f);}A.teleport(m,0,10);for(let j=0;j<20;j++)A.step(1/30);await new Promise(r=>setTimeout(r,260));window.__h=0;await new Promise(r=>setTimeout(r,90));},[s0-4+(k+6)*D]);
    ki.push(await p.evaluate(([k,e,D,s0,MAG])=>{
      const A=__apex,X=A.THREE,R=A.renderer,CA=Math.cos(1.0),SA=Math.sin(1.0),FAL=14,HAT=(FAL-window.__apexAsphaltWD.roadW/2)/CA+2,W=96,H=256,U=24,V=48,rt=window.__rt||(window.__rt=new X.WebGLRenderTarget(W,H,{type:X.HalfFloatType})),c=window.__oc||(window.__oc=new X.OrthographicCamera(-D/2*CA,D/2*CA,MAG/2,-MAG/2,.1,HAT+75)),q=new Uint16Array(W*H*4),out=[];
      /* csak a pálya díszlete látszik: autó, eső, részecske, égbolt, út fölötti tűzijáték nem */
      const rejt=[],ki=o=>{if(o.visible){o.visible=false;rejt.push(o);}};for(const o of A.scene.children)if(!o.isLight&&!o.getObjectByName("terrain"))ki(o);A.scene.traverse(o=>{if(/szirom|hanabi|konfetti|foltok/i.test(o.name||""))ki(o);});
      const cc=R.getClearColor(new X.Color()),ca=R.getClearAlpha(),bg=A.scene.background;A.scene.background=null;R.setClearColor(0,1);const sm=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;
      for(let i=k;i<e;i++)for(const o of[-1,1]){const m=A.sampleAt(s0-4+(i+.5)*D),tx=m.tan.x,tz=m.tan.z,x=m.side.x*o*CA+tx*SA,z=m.side.z*o*CA+tz*SA,px=m.pos.x+m.side.x*o*FAL,pz=m.pos.z+m.side.z*o*FAL;c.position.set(px-x*HAT,m.pos.y+MAG/2,pz-z*HAT);c.up.set(0,1,0);c.lookAt(px,m.pos.y+MAG/2,pz);c.updateMatrixWorld();R.setRenderTarget(rt);R.clear();R.render(A.scene,c);R.readRenderTargetPixels(rt,0,0,W,H,q);
        /* a jobb oldali képen a menetirány balra mutat: ott tükrözve olvassuk */
        const t=new Float32Array(U*V*3);for(let v=0;v<V;v++){const a0=(v/V)**2*H,b0=Math.max(Math.floor(a0)+1,((v+1)/V)**2*H);for(let u=0;u<U;u++){let r=0,g=0,b=0,w=0;for(let y=Math.floor(a0);y<b0&&y<H;y++)for(let h=0;h<4;h++){const xx=(o<0?u*4+h:W-1-u*4-h),j=(y*W+xx)*4;r+=Math.min(12,X.DataUtils.fromHalfFloat(q[j]));g+=Math.min(12,X.DataUtils.fromHalfFloat(q[j+1]));b+=Math.min(12,X.DataUtils.fromHalfFloat(q[j+2]));w++;}t.set([r/w,g/w,b/w],(v*U+u)*3);}}out.push(Array.from(t,f=>Math.round(255*Math.sqrt(Math.min(1,Math.max(0,f)/4)))));}
      R.setRenderTarget(null);A.scene.background=bg;R.setClearColor(cc,ca);R.shadowMap.autoUpdate=sm;for(const o of rejt)o.visible=true;return out;
    },[k,e,D,s0,+MAG]));process.stdout.write(".");}
  await br.close();return ki.flat();
}
(async()=>{const t0=Date.now(),R=(await Promise.all([...Array(+ABL)].map((_,i)=>new Promise(r=>setTimeout(r,i*3500)).then(()=>resz(i))))).flat();
  const W=2048,sor=Math.ceil((s1-s0)/1016),V=48,H=sor*2*V,kep=Buffer.alloc(W*H*3);
  for(let s=0;s<sor;s++)for(let u=0;u<W;u++){const x=s*2032+u,i=Math.floor(x/24),f=x%24;if(i>=n)continue;for(let o=0;o<2;o++){const t=R[i*2+o];for(let v=0;v<V;v++)for(let c=0;c<3;c++)kep[(((s*2+o)*V+v)*W+u)*3+c]=t[(v*24+f)*3+c];}}
  fs.writeFileSync(KI+".ppm",Buffer.concat([Buffer.from(`P6\n${W} ${H}\n255\n`),kep]));
  require("child_process").execFileSync("python3",["-c","import sys;from PIL import Image;Image.open(sys.argv[1]+'.ppm').save(sys.argv[1],quality=86,method=6)",KI]);fs.unlinkSync(KI+".ppm");console.log(T,W+"x"+H,fs.statSync(KI).size,"bájt",Date.now()-t0,"ms");process.exit();
})().catch(e=>{console.log("HIBA",String(e).slice(0,500));process.exit(1);});
