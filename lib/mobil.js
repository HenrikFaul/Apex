/* Telefon és tablet: telepítés a kezdőképernyőre, választható kormányzás (két gomb, döntés, csúszka).
   A döntés a nehézségi erő képernyősíkbeli irányából számol, ezért mindkét fekvő helyzetben helyes az előjele. */
const KULCS="apex-mobil",$=i=>document.getElementById(i);
const B={mod:"gomb",erz:100,nulla:0,...(()=>{try{return JSON.parse(localStorage.getItem(KULCS)||"{}");}catch(e){console.warn("APEX mobil beállítás:",e.message);return{};}})()};
const ment=()=>{try{localStorage.setItem(KULCS,JSON.stringify(B));}catch(e){console.warn("APEX mobil beállítás nem menthető:",e.message);}};
const erinto=matchMedia("(pointer:coarse)"),telepitve=()=>matchMedia("(display-mode:fullscreen),(display-mode:standalone)").matches||navigator.standalone===true;
const ios=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);

/* ---- döntés ---- */
export function dolesSzog(beta,gamma,kepszog){ // fok; pozitív = jobbra döntve
  const r=Math.PI/180,x=Math.cos(beta*r)*Math.sin(gamma*r),y=-Math.sin(beta*r),z=-Math.cos(beta*r)*Math.cos(gamma*r),t=kepszog*r;
  const sx=x*Math.cos(t)-y*Math.sin(t),sy=x*Math.sin(t)+y*Math.cos(t);return Math.atan2(sx,Math.hypot(sy,z*.55))/r;}
export function dolesKormany(szog,nulla,erz){const HOLT=1.2,teli=30/(erz/100),d=szog-nulla,a=Math.max(0,Math.abs(d)-HOLT)/(teli-HOLT);return Math.sign(d)*Math.min(1,a);}
let szog=null,sima=0,utolso=0,ujNulla=0,minta=[],figyel=false,allapot="ki",T=null,uzen=()=>{},verseny=()=>false;
const kepszog=()=>((screen.orientation&&typeof screen.orientation.angle==="number"?screen.orientation.angle:window.orientation||0)+360)%360;
function erzekelo(e){if(e.beta==null||e.gamma==null)return;const most=performance.now(),dt=Math.min(.1,(most-utolso)/1000);utolso=most;
  szog=dolesSzog(e.beta,e.gamma,kepszog());if(allapot!=="el"){allapot="el";frissit();}
  if(ujNulla&&most>ujNulla-600){minta.push(szog);if(most>=ujNulla){minta.sort((a,b)=>a-b);const k=minta[minta.length>>1];B.nulla=Math.abs(k)<25?k:0;ujNulla=0;minta=[];ment();}}
  const cel=B.mod==="dontes"&&verseny()?dolesKormany(szog,B.nulla,B.erz):0;sima+=(cel-sima)*(1-Math.exp(-dt/.045));
  if(B.mod==="dontes"){T.steer=Math.abs(sima)<.004?0:-sima;const j=$("m-doles");if(j)j.style.transform=`translateX(${(sima*50).toFixed(1)}%)`;}}
export function kozep(){ujNulla=performance.now()+600;minta=[];}
let varo=0;
async function dontesBe(){
  if(typeof DeviceOrientationEvent==="undefined")return nincs("Ezen a készüléken nincs mozgásérzékelő.");
  if(!isSecureContext)return nincs("A döntéshez biztonságos (https) kapcsolat kell.");
  if(typeof DeviceOrientationEvent.requestPermission==="function"&&allapot!=="el"){
    let v;try{v=await DeviceOrientationEvent.requestPermission();}catch(e){allapot="engedely";frissit();return;} // csak érintésből kérhető: a következő érintés újra kéri
    if(v!=="granted")return nincs("A mozgásérzékelő nincs engedélyezve. Safari: zárd be és nyisd meg újra a játékot, majd válaszd az Engedélyezés gombot.");}
  if(!figyel){addEventListener("deviceorientation",erzekelo);figyel=true;}
  if(allapot!=="el"){allapot="var";frissit();clearTimeout(varo);varo=setTimeout(()=>{if(allapot==="var")nincs("Nem érkezik jel a mozgásérzékelőtől.");},2500);}
}
function nincs(ok){allapot="nincs";B.ok=ok;T.steer=0;frissit();uzen("DÖNTÉS NEM ELÉRHETŐ — KÉT GOMB",2600);}
const tenyleges=()=>B.mod==="dontes"&&allapot==="nincs"?"gomb":B.mod;
export function valaszt(m){B.mod=m;T.steer=0;T.left=T.right=0;sima=0;if(m==="dontes"){if(allapot==="nincs")allapot="ki";dontesBe();kozep();}else if(figyel){removeEventListener("deviceorientation",erzekelo);figyel=false;allapot="ki";}ment();frissit();}

/* ---- telepítés ---- */
let keres=null;
addEventListener("beforeinstallprompt",e=>{e.preventDefault();keres=e;frissit();});
addEventListener("appinstalled",()=>{keres=null;frissit();});
async function telepit(){if(keres){const k=keres;keres=null;k.prompt();const v=await k.userChoice;if(v.outcome!=="accepted")elrejt();frissit();}else $("m-utmutato").classList.add("on");}
function elrejt(){B.rejtve=Date.now();ment();frissit();}

const NEV={gomb:"KÉT GOMB",dontes:"DÖNTÉS",csuszka:"CSÚSZKA"};
function frissit(){const m=tenyleges(),b=document.body;for(const k in NEV)b.classList.toggle("m-"+k,m===k);
  document.querySelectorAll("[data-mkorm]").forEach(g=>{const on=g.dataset.mkorm===B.mod;g.classList.toggle("primary",on);g.setAttribute("aria-pressed",on);});
  const s={ki:"",var:"Várom az érzékelő jelét…",el:"Az érzékelő működik. Tartsd kényelmesen a készüléket, és nyomd meg a KÖZÉP gombot.",engedely:"Koppints az ENGEDÉLYEZÉS gombra.",nincs:(B.ok||"")+" Addig a két gomb működik."}[allapot];
  document.querySelectorAll(".m-allapot").forEach(e=>e.textContent=B.mod==="dontes"?s:"");
  document.querySelectorAll(".m-dontesbeall").forEach(e=>e.hidden=B.mod!=="dontes");document.querySelectorAll(".m-enged").forEach(e=>e.hidden=!(B.mod==="dontes"&&(allapot==="engedely"||allapot==="nincs")));
  const t=!telepitve()&&(keres||erinto.matches);$("m-telepitgomb").hidden=!t;$("m-ajanlat").classList.toggle("on",!!(erinto.matches&&t&&!(B.rejtve&&Date.now()-B.rejtve<14*864e5)));}

const kartya=`<h3>Kormányzás telefonon</h3><div class="m-sor"><button type="button" class="btn" data-mkorm="gomb">KÉT GOMB</button><button type="button" class="btn" data-mkorm="dontes">DÖNTÉS</button><button type="button" class="btn" data-mkorm="csuszka">CSÚSZKA</button></div>
<p class="m-allapot" role="status"></p><div class="m-dontesbeall"><label class="lab">DÖNTÉS ÉRZÉKENYSÉGE: <b class="m-erz"></b></label><input type="range" class="m-csuszka" min="60" max="200" step="10" aria-label="Döntés érzékenysége" style="width:100%"><div class="m-sor"><button type="button" class="btn m-kozep">KÖZÉP BEÁLLÍTÁSA</button><button type="button" class="btn m-enged">ENGEDÉLYEZÉS</button></div></div>`;
const STILUS=`.m-sor{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}.m-sor .btn{flex:1 1 92px;min-height:46px;padding:8px 10px;font-size:14px;text-align:center}
[hidden]{display:none!important}#m-ajanlat{position:fixed;left:50%;bottom:calc(10px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:25;display:none;align-items:center;gap:12px;width:min(560px,calc(100vw - 24px));padding:10px 12px;background:rgba(9,13,19,.96);border:1px solid var(--line);border-left:4px solid var(--red)}
#m-ajanlat img{width:44px;height:44px;border-radius:9px}#m-ajanlat p{flex:1;font-size:13px;line-height:1.3;margin:0}#m-ajanlat .btn{min-height:44px;padding:8px 14px;font-size:13px;width:auto}
body:not(.m-menuben) #m-ajanlat.on{display:none}body.m-menuben #m-ajanlat.on{display:flex}
#m-utmutato ol{margin:14px 0 18px 22px;line-height:1.7;font-size:16px}
#m-dolesjelzo{display:none;position:absolute;left:calc(26px + env(safe-area-inset-left));bottom:calc(20px + env(safe-area-inset-bottom));width:168px;pointer-events:auto}
#m-dolesjelzo .sav{height:8px;border-radius:4px;background:rgba(10,14,20,.55);border:1px solid var(--line);overflow:hidden;position:relative}#m-dolesjelzo .sav::after{content:"";position:absolute;left:50%;top:0;bottom:0;width:2px;margin-left:-1px;background:rgba(255,255,255,.7)}
#m-doles{position:absolute;inset:0}#m-doles::after{content:"";position:absolute;left:50%;top:0;bottom:0;width:26px;margin-left:-13px;background:var(--red);border-radius:4px}
#m-dolesjelzo button{margin-top:8px;width:100%;height:46px;border-radius:12px;border:1px solid var(--line);background:rgba(10,14,20,.5);color:#fff;font-weight:900;font-size:13px;letter-spacing:.08em;touch-action:none}
body.m-dontes #m-dolesjelzo{display:block}body.m-dontes #steerpad,body.m-gomb #steerpad{display:none!important}body.m-csuszka #steerpad{display:block!important;left:calc(26px + env(safe-area-inset-left))!important}
body.m-dontes #touch .tbtn[data-k=left],body.m-dontes #touch .tbtn[data-k=right],body.m-csuszka #touch .tbtn[data-k=left],body.m-csuszka #touch .tbtn[data-k=right]{display:none!important}
#touch .trow-main{padding-left:calc(24px + env(safe-area-inset-left))!important}
body.m-gomb #touch .tbtn[data-k=left],body.m-gomb #touch .tbtn[data-k=right]{width:clamp(74px,11vw,104px)!important;height:clamp(74px,11vw,104px)!important;border-radius:22px;font-size:30px;touch-action:none}
html,body{overscroll-behavior:none;touch-action:manipulation}html.vezet,html.vezet body,html.vezet canvas{touch-action:none}
@media(pointer:coarse){#scr-menu .wrap{padding-bottom:96px}#drift-btn span{display:none!important}}
@media(pointer:coarse) and (max-width:900px),(pointer:coarse) and (max-height:500px){#ref10-veronica-card{display:none!important}#scr-menu .menu{max-width:none!important}}
/* telefon: hüvelykujjnyi gombok, a kijelző elemei fölöttük és mellettük */
@media(max-width:820px) and (pointer:coarse),(max-height:480px) and (pointer:coarse){
 body.ref11hud .tbtn.mini{width:40px;height:36px;font-size:11px}
 body.ref11hud .trow-main{padding-right:calc(10px + env(safe-area-inset-right))!important;padding-bottom:calc(10px + env(safe-area-inset-bottom))!important}
 body.ref11hud .tbtn[data-k=gas]{width:64px;height:88px;padding-top:56px;font-size:13px}body.ref11hud .tbtn[data-k=brake]{width:64px;height:62px;padding-top:32px;font-size:12px}
 body.ref11hud .tbtn[data-k=boost]{width:50px;height:50px}
 body.ref11hud #touch .tbtn[data-k=hand]{display:none}
 body.ref11hud #hud #speedbox{right:calc(10px + env(safe-area-inset-right));bottom:calc(106px + env(safe-area-inset-bottom))}
 body.ref11hud #drift-btn{right:calc(150px + env(safe-area-inset-right));bottom:calc(84px + env(safe-area-inset-bottom));width:78px;height:42px}
 body.ref11hud #hud #minimap,body.ref11hud #hud #radio.show ~ #minimap{left:calc(24px + env(safe-area-inset-left));top:auto;bottom:calc(112px + env(safe-area-inset-bottom))}
 body.ref11hud #hud #bc-lower{left:calc(100px + env(safe-area-inset-left));bottom:calc(116px + env(safe-area-inset-bottom))}
}
/* tablet: a pályarajz és a fordulatszámmérő a gombok fölé kerül */
@media(pointer:coarse) and (min-width:821px) and (min-height:481px){
 #hud #rh-map{bottom:calc(140px + env(safe-area-inset-bottom))}#hud #rh-g{bottom:calc(150px + env(safe-area-inset-bottom))}
 #hud #bc-lower{bottom:calc(176px + 9.4vw + env(safe-area-inset-bottom))!important}
 #hud #rh-ty,#hud[data-density=cockpit] #rh-ty{right:auto;left:2vw;bottom:auto;top:23vw}#hud #rh-dl{top:74px}
 body.p0drift #drift-btn,body.ref11hud #drift-btn{left:auto;right:calc(300px + env(safe-area-inset-right));bottom:calc(24px + env(safe-area-inset-bottom));transform:none}
}`;

export function mobilIndit({touch,toast,mod}){
  T=touch;uzen=toast;verseny=()=>mod()==="race"||mod()==="countdown";
  const st=document.createElement("style");st.textContent=STILUS;document.body.append(st);
  const k=document.createElement("div");k.className="card";k.id="m-kartya";k.innerHTML=kartya;$("scr-wheel").querySelector(".grid").prepend(k);
  const p=document.createElement("div");p.id="m-szunet";p.innerHTML=kartya;p.hidden=!erinto.matches;$("modal-pause").querySelector(".row").after(p);
  const j=document.createElement("div");j.id="m-dolesjelzo";j.innerHTML='<div class="sav"><i id="m-doles"></i></div><button type="button" class="m-kozep">KÖZÉP</button>';$("touch").append(j);
  const g=document.createElement("button");g.className="btn";g.id="m-telepitgomb";g.hidden=true;g.innerHTML="TELEPÍTÉS<small>Ikon a kezdőképernyőre, teljes képernyős indítás</small>";$("btn-credits").before(g);g.onclick=telepit;
  const a=document.createElement("div");a.id="m-ajanlat";a.innerHTML='<img src="assets/team/ikon-192.png" alt=""><p><b>Tedd ki az APEX-et a kezdőképernyőre!</b><br>Teljes képernyőn, fekvő nézetben indul.</p><button type="button" class="btn primary">TELEPÍTÉS</button><button type="button" class="btn" aria-label="Bezárás">✕</button>';document.body.append(a);
  a.querySelectorAll("button")[0].onclick=telepit;a.querySelectorAll("button")[1].onclick=elrejt;
  const u=document.createElement("div");u.className="modal";u.id="m-utmutato";u.innerHTML=`<div class="inner" role="dialog" aria-modal="true" aria-label="Telepítés"><h2 class="title">TELEPÍTÉS</h2><ol>${ios?"<li>Nyisd meg a játékot a <b>Safariban</b>.</li><li>Koppints a <b>Megosztás</b> gombra (négyzet, felfelé nyíllal).</li><li>Válaszd a <b>Főképernyőhöz adás</b> sort, majd a <b>Hozzáadás</b> gombot.</li><li>Indítsd a játékot az új APEX ikonról.</li>":"<li>Nyisd meg a böngésző menüjét (három pont).</li><li>Válaszd a <b>Telepítés</b> vagy a <b>Hozzáadás a kezdőképernyőhöz</b> sort.</li><li>Indítsd a játékot az új APEX ikonról.</li>"}</ol><button type="button" class="btn primary">RENDBEN</button></div>`;document.body.append(u);
  u.querySelector("button").onclick=()=>{u.classList.remove("on");elrejt();};
  document.querySelectorAll("[data-mkorm]").forEach(b=>b.onclick=()=>valaszt(b.dataset.mkorm));
  document.querySelectorAll(".m-kozep").forEach(b=>b.onclick=()=>{kozep();toast("KÖZÉPÁLLÁS BEÁLLÍTVA",1000);});document.querySelectorAll(".m-enged").forEach(b=>b.onclick=()=>{allapot="ki";dontesBe();});
  const cs=document.querySelectorAll(".m-csuszka"),ki=()=>{cs.forEach(c=>c.value=B.erz);document.querySelectorAll(".m-erz").forEach(e=>e.textContent=B.erz+" %");};cs.forEach(c=>c.oninput=()=>{B.erz=+c.value;ment();ki();});ki();
  /* iOS minden megnyitáskor érintésből kéri az engedélyt */
  document.addEventListener("click",()=>{if(B.mod==="dontes"&&(allapot==="ki"||allapot==="engedely"))dontesBe();},true);
  if(B.mod==="dontes"&&typeof DeviceOrientationEvent!=="undefined"&&typeof DeviceOrientationEvent.requestPermission!=="function")dontesBe();
  let elozo="";const menu=()=>{const m=mod();if(m==="countdown"&&elozo!=="countdown"&&B.mod==="dontes")kozep();if(!verseny()&&B.mod==="dontes"&&T.steer)T.steer=0;elozo=m;document.body.classList.toggle("m-menuben",$("scr-menu").classList.contains("on"));};setInterval(menu,250);menu();
  erinto.addEventListener("change",()=>{p.hidden=!erinto.matches;frissit();});frissit();

  if("serviceWorker"in navigator&&isSecureContext)navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).catch(e=>console.warn("APEX telepítés:",e.message));
  /* ikonról napokkal később előhívott játék: ha van új kiadás, a menüben magától frissül */
  let cimke=null,mikor=Date.now();const nez=async()=>{const r=await fetch("index.html",{method:"HEAD",cache:"no-store"});return r.ok?r.headers.get("etag"):null;};
  document.addEventListener("visibilitychange",async()=>{if(document.hidden||Date.now()-mikor<6e5||!navigator.onLine)return;mikor=Date.now();try{const e=await nez();if(cimke&&e&&e!==cimke&&mod()==="menu")location.reload();else if(!cimke)cimke=e;}catch(h){console.warn("APEX frissítés:",h.message);}});
  addEventListener("load",()=>setTimeout(()=>{if(location.protocol==="https:")nez().then(e=>{cimke=e;},h=>console.warn("APEX frissítés:",h.message));},8000),{once:true});
}
