/* A játék kezelőfelülete: fejléc, főmenü, garázs, műhely, bolt, pilóta, pályaválasztó, beállítások.
   A játék adatait és műveleteit az index.html adja át (api); a pénz és a fejlesztés számítása a lib/karrier.js-ben van. */
import {MARKA} from "./marka.js";
import * as K from "./karrier.js";
import * as FIOK from "./fiok.js";
import * as PENZTAR from "./penztar.js";
import {studio} from "./studio.js";
import {JELLEG} from "./turak.js";

const $=id=>document.getElementById(id),sz=n=>Math.round(n).toLocaleString("hu-HU"),tiz=(n,d=1)=>n.toFixed(d).replace(".",",");
const E=(t,o={},...gy)=>{const e=document.createElement(t);for(const k in o)k==="on"?e.onclick=o[k]:k==="cls"?e.className=o[k]:k==="txt"?e.textContent=o[k]:k==="st"?e.style.cssText=o[k]:e.setAttribute(k,o[k]);e.append(...gy.filter(x=>x!==null&&x!==undefined));return e;};
const KEP="assets/props/ui/";
let A=null,kep="scr-menu",resz="motor",gFul=0,wFul=0,bFul=0,sFul=0,sorozat=null,szuro=0,autoFut=false;
const SOROZAT=[["gt3","GT3",["gt3"]],["f1","FORMULA",["f1","formula"]],["hyper","HYPERCAR",["hyper"]],["nascar","NASCAR",["nascar"]],["street","UTCAI",["street"]]];
const id=()=>A.modellId()||"alap-"+A.cfg.car,alap=()=>A.CARS[A.cfg.car];
const nev=()=>A.cfg.glb?A.cfg.glb.label:A.varNev()||alap().name;
export const autoNeve=nev;
const kat=()=>A.cfg.car;

/* ---------- közös elemek ---------- */
function fulek(hova,nevek,akt,fn){const h=$(hova);h.replaceChildren(...nevek.map((n,i)=>E("button",{cls:i===akt?"sel":"",txt:n,"aria-pressed":i===akt,on:()=>fn(i)})));}
function csik(n,v,max,uj,egys,tj=0){const p=Math.min(100,v/max*100),q=uj===undefined?p:Math.min(100,uj/max*100);const d=uj===undefined?0:uj-v;
  return E("div",{cls:"csik"},E("span",{txt:n}),E("i",{},E("u",{st:"width:"+Math.max(p,q)+"%;background:var(--grn)"}),E("u",{st:"width:"+Math.min(p,q)+"%"})),E("b",{txt:tiz(v,tj)+egys}),Math.abs(d)>=.5*Math.pow(10,-tj)?E("em",{txt:(d>0?"+":"−")+tiz(Math.abs(d),tj)}):null);}
const szazra=s=>{let v=0,t=0;while(v<27.78&&t<20){v+=s.accel*Math.max(0,1-Math.pow(v/(s.top/3.6),3))*.01;t+=.01;}return t;};
function adatok(s,u){const f=(k,m=1)=>u?u[k]*m:undefined;return E("div",{cls:"csikok"},csik("Gyorsulás",s.accel,17,f("accel")," m/s²",1),csik("Végsebesség",s.top,410,f("top")," km/h"),csik("Tapadás",s.grip*100,160,f("grip",100),"%"),csik("Fékerő",s.brake,32,f("brake")," m/s²",1),csik("Leszorítóerő",s.downforce*100,230,f("downforce",100),"%"));}
const jelveny=s=>{const i=K.index(s);return E("span",{cls:"jelveny o"+K.betu(i)},E("b",{txt:K.betu(i)}),String(i));};
const pottyok=n=>E("span",{cls:"pottyok"},...Array.from({length:K.MAXSZINT},(_,i)=>E("i",{cls:i<n?"be":""})));
function fizet(txt,ar,fn,tilt){const b=E("button",{cls:"btn primary fizet",on:fn},txt,E("span",{txt:sz(ar)+" CR"}));if(tilt||K.S.cr<ar){b.disabled=true;if(K.S.cr<ar)b.title="Még "+sz(ar-K.S.cr)+" CR hiányzik";}return b;}
function valt(sel,v){const e=$(sel);e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}));e.dispatchEvent(new Event("change",{bubbles:true}));}
function autonev(hova,plusz){const s=K.hangolt(alap(),id());$(hova).replaceChildren(E("div",{},E("b",{txt:nev()}),E("small",{txt:(SOROZAT.find(x=>x[2].includes(A.kategoria()))||["",alap().cls])[1]+" · "+K.jellem(id()).nev})),jelveny(s),...(plusz||[]));}

/* ---------- fejléc ---------- */
function fejlec(){const s=K.szint();$("f-szint").textContent=s.n;$("f-xp").style.width=s.xp/s.kell*100+"%";$("f-cr").textContent=sz(K.S.cr);}

/* ---------- főmenü ---------- */
const IDO=[["golden","Aranyóra","☀"],["rain","Eső","🌧"],["night","Éjszaka","🌙"],["snow","Hó","❄"]],KOR=["1","3","5","8"],AI=[["0.92","Klub"],["0.97","Profi"],["1.01","Világb."],["1.05","Legenda"]];
/* a pálya körvonala felülnézetben, észak felül (a pontok y-ja dél felé nő); a mért pályáké a sűrű mért vonalból */
export function terkep(c,t){const x=c.getContext("2d"),p=t.valos?t.pontok.filter((_,i,l)=>i%Math.ceil(l.length/320)===0).map(q=>({x:q[0],y:q[2]})):t.control_points,W=c.width,H=c.height;x.clearRect(0,0,W,H);const X=p.map(q=>q.x),Y=p.map(q=>q.y),a=Math.min(...X),b=Math.max(...X),d=Math.min(...Y),e=Math.max(...Y),k=Math.min((W-28)/(b-a),(H-28)/(e-d)),P=p.map(q=>[(q.x-(a+b)/2)*k+W/2,(q.y-(d+e)/2)*k+H/2]),n=P.length;
  const v=i=>t.nyilt?P[Math.max(0,Math.min(n-1,i))]:P[(i+n)%n];
  x.beginPath();for(let i=0;i<n-(t.nyilt?1:0);i++){const A0=v(i-1),B=P[i],C=v(i+1),D=v(i+2);if(!i)x.moveTo(...B);x.bezierCurveTo(B[0]+(C[0]-A0[0])/6,B[1]+(C[1]-A0[1])/6,C[0]-(D[0]-B[0])/6,C[1]-(D[1]-B[1])/6,...C);}
  x.lineJoin="round";x.strokeStyle="rgba(0,0,0,.6)";x.lineWidth=13;x.stroke();x.strokeStyle="#f2f5f8";x.lineWidth=6;x.stroke();x.fillStyle="#ff3b1f";x.beginPath();x.arc(...P[0],8,0,7);x.fill();}
function gyors(){const sor=(cim,l,akt,fn)=>E("div",{cls:"valaszto"},E("span",{txt:cim}),E("div",{role:"group","aria-label":cim},...l.map(q=>E("button",{cls:q[0]===akt?"sel":"",title:q[1],"aria-pressed":q[0]===akt,on:()=>{fn(q[0]);gyors();dij();}},q[2]||q[1],q[2]?E("small",{txt:q[1]}):null))));
  $("m-gyors").replaceChildren(sor("Idő",IDO,$("sel-weather").value,v=>valt("sel-weather",v)),sor("Kör",KOR.map(k=>[k,k]),$("sel-laps").value,v=>valt("sel-laps",v)),sor("Ellenfelek",AI,$("sel-ai").value,v=>valt("sel-ai",v)));}
function dij(){const km=A.palyaKm()*A.cfg.laps,sr=A.cfg.ai<.95?.8:A.cfg.ai<1?1:A.cfg.ai<1.03?1.3:1.7;$("m-dij").textContent="Győzelem: kb. "+sz(Math.round((2500+km*450)*sr/100)*100)+" CR";}
function napiLap(){const n=K.napi(),l=$("m-napi");l.replaceChildren(E("span",{cls:"felirat",txt:"NAPI FELADATOK"}),...n.f.map(q=>{const f=K.feladatAdat(q);return E("div",{cls:"feladat"+(q.kesz?" kesz":"")},E("div",{},E("b",{txt:f.nev}),E("i",{},E("u",{st:"width:"+q.all/f.cel*100+"%"}))),E("span",{txt:q.kesz?"✓":"+"+sz(f.cr)}));}),
  n.belepo?E("p",{cls:"sugo",txt:"A mai ajándékot átvetted. Holnap: "+sz(K.belepoAr())+" CR."}):E("button",{cls:"btn kis teljes",on:()=>{const a=K.belepo();A.toast("NAPI AJÁNDÉK: +"+sz(a)+" CR",1800);napiLap();}},"NAPI AJÁNDÉK: "+sz(K.belepoAr())+" CR"));}
function szezonLap(){const p=K.szezonSzint(),var_=p-K.S.szezon.atvett,L=K.SZEZON.lepcso,b=p>=K.SZEZON.dij.length?L:K.S.szezon.xp%L;
  $("m-szezon").replaceChildren(E("span",{cls:"felirat",txt:K.SZEZON.nev.toUpperCase()}),E("div",{cls:"feladat"},E("div",{},E("b",{txt:p+". lépcső / "+K.SZEZON.dij.length}),E("i",{},E("u",{st:"width:"+b/L*100+"%"}))),E("span",{txt:p<K.SZEZON.dij.length?K.dijNev(K.SZEZON.dij[p]):"kész"})),
    E("button",{cls:"btn kis teljes"+(var_?" primary":""),on:()=>{bFul=1;nyit("scr-bolt");}},var_?var_+" JUTALOM ÁTVEHETŐ":"SZEZONÚT MEGNYITÁSA"));}
function menu(){const t=A.palya();$("m-palya").textContent=t.name;$("track-summary").textContent=t.city+", "+t.country+" · "+tiz(t.length_km)+" km · "+t.corners+" kanyar"+(JELLEG[t.id]?" · "+JELLEG[t.id]:"");terkep($("m-terkep"),t);gyors();dij();napiLap();szezonLap();mentesLap();
  autonev("m-auto",[E("button",{cls:"btn kis",txt:"AUTÓT VÁLTOK",on:()=>nyit("scr-garage")}),E("button",{cls:"btn kis",txt:"FEJLESZTEM",on:()=>nyit("scr-workshop")})]);}

/* félbehagyott, elmentett versenyek: a legfrissebb elöl */
let mTobb=false,mTorol=null;
function mentesLap(){const l=A.mentesek(),h=$("m-mentes");h.hidden=!l.length;if(!l.length)return;const nap=t=>new Date(t).toLocaleString("hu-HU",{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"});
  h.replaceChildren(E("span",{cls:"felirat",txt:"MENTETT VERSENY"+(l.length>1?" ("+l.length+")":"")}),...(mTobb?l:l.slice(0,1)).map(s=>{const el=mTorol===s.fut;return E("div",{cls:"mentes"},E("div",{},E("b",{txt:s.nev,title:s.nev}),E("small",{txt:"P"+s.hely+"/"+s.mezony+" · "+tiz(s.m/1000)+" / "+tiz(s.ossz/1000)+" km · "+nap(s.ido)}),E("i",{},E("u",{st:"width:"+Math.min(100,s.m/s.ossz*100)+"%"}))),
      E("button",{cls:"btn kis primary",txt:"FOLYTATOM",on:()=>A.folytat(s)}),E("button",{cls:"btn kis","aria-label":el?"Mentés végleges törlése":"Mentés törlése",txt:el?"TÖRLÖM":"✕",on:()=>{if(el){mTorol=null;A.mentesTorol(s.fut);}else mTorol=s.fut;mentesLap();}}));}),
    ...(l.length>1?[E("button",{cls:"btn kis teljes",txt:mTobb?"KEVESEBB":"MIND MUTATÁSA",on:()=>{mTobb=!mTobb;mentesLap();}})]:[]));}

/* ---------- garázs ---------- */
const NEZET=[["garazs","3/4"],["elol","ELÖL"],["oldal","OLDAL"],["hatul","HÁTUL"],["felul","FÖNT"]];
function garazs(){
  const akt=A.kategoria();if(!sorozat)sorozat=(SOROZAT.find(x=>x[2].includes(akt))||SOROZAT[0])[0];
  $("car-tabs").replaceChildren(...SOROZAT.map(([k,l])=>E("button",{cls:"car-tab"+(k===sorozat?" sel":""),txt:l,on:()=>{sorozat=k;garazs();}})));
  const l=[];for(const c of SOROZAT.find(x=>x[0]===sorozat)[2]){const C=A.KATEGORIAK.find(q=>q.key===c);for(const m of C.models){if(K.UZLET.eles&&!K.UZLET.szabad(m))continue;const s=K.hangolt(A.CARS[C.car],m.id),sel=A.modellId()===m.id&&akt===c,db=K.RESZEK.reduce((a,r)=>a+K.reszSzint(m.id,r.id),0);
    l.push(E("button",{cls:"autok"+(sel?" sel":""),"aria-pressed":sel,on:async()=>{if(autoFut)return;autoFut=true;try{await A.autot(c,m.id);}finally{autoFut=false;}garazs();}},E("span",{},E("b",{txt:m.name}),E("small",{txt:(m.sajat?"Saját csapat":m.year+(m.team?" · "+m.team:""))+" · "+K.jellem(m.id).nev+(db?" · "+db+" fejlesztés":"")})),jelveny(s)));}}
  $("car-grid").replaceChildren(...l);autonev("g-auto");festes();
  $("g-nezet").replaceChildren(...NEZET.map(([n,t])=>E("button",{cls:"btn kis",txt:t,on:()=>studio.nezet(n,...tolas(),false)})));
}
function festes(){
  fulek("g-fulek",["FESTÉS","FELNI","ALÁFÉNY","NITRÓ","RAJTSZÁM"],gFul,i=>{gFul=i;festes();studio.nezet(["garazs","gumi","oldal","hatul","oldal"][i],...tolas(),false);});
  const k=K.festes(id()),t=$("g-tart"),fel=o=>{K.felszerel(id(),o);A.festes();festes();},festheto=A.festheto();
  const lista=(tip,akt)=>E("div",{cls:"kocka"},...K.BOLT[tip].t.filter(lathato).map(([q,n,ar,jog])=>{const van=K.birtok(tip,q);return E("button",{cls:"mv"+(q===akt?" sel":""),"aria-pressed":q===akt,on:()=>{if(!van){vesz(tip,q,()=>fel({[tip]:q}));return;}fel({[tip]:q});}},minta(tip,q,k),E("b",{txt:n}),van?null:E("small",{txt:jog?"Támogatói csomag":sz(ar)+" CR"}));}));
  const szin=(m,cim)=>[E("span",{cls:"felirat",txt:cim}),E("div",{cls:"szinek"},...K.SZINEK.map(([h,n])=>E("button",{cls:k[m]===h?"sel":"",st:"background:"+h,title:n,"aria-label":n,"aria-pressed":k[m]===h,on:()=>fel({[m]:h})})))];
  const nincs=E("p",{cls:"sugo",txt:"Ennek az autónak egybeépített festése van, ezért a minta és a szín nem cserélhető rajta. Az aláfény és a nitró lángja igen."});
  if(gFul===0)t.replaceChildren(...(festheto?[E("span",{cls:"felirat",txt:"MINTA"}),lista("minta",k.minta),...(k.minta==="csapat"||k.minta==="arany"?[E("p",{cls:"sugo",txt:"Ennek a festésnek a színei kötöttek. Válassz másik mintát, ha saját színeket szeretnél."})]:[...szin("a","ALAPSZÍN"),...(k.minta==="sima"?[]:szin("b","MÁSODIK SZÍN"))]),E("span",{cls:"felirat",txt:"FÉNYEZÉS"}),lista("felulet",k.felulet)]:[nincs]));
  if(gFul===1)t.replaceChildren(E("span",{cls:"felirat",txt:"FELNI SZÍNE"}),A.felnis()?lista("felni",k.felni):E("p",{cls:"sugo",txt:"Ennek az autónak a felnije nem színezhető külön."}));
  if(gFul===2)t.replaceChildren(E("span",{cls:"felirat",txt:"FÉNY AZ AUTÓ ALATT"}),lista("neon",k.neon),E("p",{cls:"sugo",txt:"Éjszakai futamon látszik a legjobban."}));
  if(gFul===3)t.replaceChildren(E("span",{cls:"felirat",txt:"A NITRÓ LÁNGJA"}),lista("lang",k.lang),E("p",{cls:"sugo",txt:"Verseny közben a Shift gombra (telefonon a BOOST-ra) látszik."}));
  if(gFul===4){const b=E("input",{type:"number",min:1,max:99,value:k.szam,"aria-label":"Rajtszám",inputmode:"numeric"});b.onchange=()=>{const v=Math.max(1,Math.min(99,Math.round(+b.value)||27));fel({szam:v});};
    t.replaceChildren(E("span",{cls:"felirat",txt:"RAJTSZÁM (1–99)"}),E("div",{cls:"szamolo"},E("button",{cls:"btn",txt:"−",on:()=>fel({szam:k.szam>1?k.szam-1:99})}),b,E("button",{cls:"btn",txt:"+",on:()=>fel({szam:k.szam<99?k.szam+1:1})})),k.minta==="csapat"||!festheto?E("p",{cls:"sugo",txt:"A csapatfestésen a 27-es szám fix. Saját mintánál a te számod kerül az autóra."}):"");}
}
function minta(tip,q,k){ // kis minta a gombra
  if(tip==="minta"){const a=k.a,b=k.b,h={csapat:"center/contain no-repeat url(assets/team/kos.webp)",sima:a,nyil:`linear-gradient(115deg,${b} 45%,#fff0 45%,#fff0 52%,${b} 52%,${b} 58%,#fff0 58%),${a}`,villam:`linear-gradient(170deg,#fff0 50%,${b} 51%),${a}`,savos:`linear-gradient(#fff0 30%,${b} 30%,${b} 45%,#fff0 45%,#fff0 55%,${b} 55%,${b} 70%,#fff0 70%),${a}`,lang:`radial-gradient(circle at 100% 50%,${b} 40%,#fff0 70%),${a}`,digi:`repeating-conic-gradient(${b} 0 25%,${a} 0 50%) 0 0/12px 12px`,sokszog:`conic-gradient(from 40deg at 40% 60%,${a},${b},${a},${b},${a})`,arany:"linear-gradient(115deg,#8a6a1f,#f3d98b 38%,#a67c2a 50%,#0b0b0d 51%)"}[q];return E("i",{st:"background:"+h});}
  if(tip==="felulet")return E("i",{st:"background:"+{gyongy:"linear-gradient(160deg,#fff,#c8102e 30%,#5b0713)",metal:"linear-gradient(160deg,#fff,#9aa3ae 40%,#3b4048)",matt:"#3b4048",szaten:"linear-gradient(160deg,#9aa3ae,#4a515b)",krom:"linear-gradient(180deg,#fff,#7f8a97 45%,#20262e 50%,#dfe6ee)"}[q]});
  return E("i",{cls:tip==="neon"&&q?"izzik":"",st:q?"background:"+q+";color:"+q:"background:linear-gradient(135deg,#2a3038 46%,#ff3b1f 47%,#ff3b1f 53%,#2a3038 54%)"});
}
/* amihez valódi vásárlás kell, csak bekapcsolt fizetésnél látszik */
const lathato=q=>!q[3]||K.JOG.has(q[3])||PENZTAR.el();
function vesz(tip,q,kesz){const[,n,ar,jog]=K.kozm(tip,q);if(jog){PENZTAR.nyit(jog);return;}if(K.S.cr<ar){A.toast("Még "+sz(ar-K.S.cr)+" CR hiányzik. Futamokon keresed meg.",2200);return;}
  kerdez(K.BOLT[tip].nev+": "+n,sz(ar)+" CR-ért a tiéd lesz, és bármelyik autódra felrakhatod.",()=>{if(K.vesz(tip,q)){A.hang(1046);kesz();}});}
function kerdez(cim,sz_,igen){const d=E("div",{cls:"modal on kerdes",role:"dialog","aria-modal":"true","aria-label":cim}),zar=()=>d.remove();d.append(E("div",{cls:"inner"},E("h3",{txt:cim}),E("p",{txt:sz_}),E("div",{cls:"sor"},E("button",{cls:"btn primary",txt:"MEGVESZEM",on:()=>{zar();igen();}}),E("button",{cls:"btn",txt:"MÉGSE",on:zar}))));document.body.append(d);d.querySelector("button").focus();}

/* ---------- műhely ---------- */
function muhely(){
  fulek("w-fulek",["ALKATRÉSZEK","BEÁLLÍTÁS"],wFul,i=>{wFul=i;muhely();});$("w-reszek").hidden=!!wFul;$("w-beall").hidden=!wFul;autonev("w-auto");
  $("w-reszek").replaceChildren(...K.RESZEK.map(r=>{const n=K.reszSzint(id(),r.id),ar=K.ara(kat(),id(),r.id);return E("button",{cls:"resz"+(r.id===resz?" sel":""),"aria-pressed":r.id===resz,on:()=>{resz=r.id;muhely();studio.nezet(r.id,...tolas(),false);}},E("img",{src:KEP+r.id+".webp",alt:"",loading:"lazy"}),E("b",{txt:r.nev}),pottyok(n),E("small",{cls:ar!==null&&K.S.cr>=ar?"jo":"",txt:ar===null?"KÉSZ":sz(ar)+" CR"}));}));
  const r=K.RESZEK.find(q=>q.id===resz),n=K.reszSzint(id(),r.id),ar=K.ara(kat(),id(),r.id),s=K.hangolt(alap(),id()),u=ar===null?undefined:K.hangolt(alap(),id(),{[r.id]:1});
  const kul=u?szazra(s)-szazra(u):0,p=$("w-resz");
  p.replaceChildren(...[E("img",{cls:"nagy",src:KEP+r.id+".webp",alt:r.nev}),E("h3",{},r.nev,pottyok(n)),E("p",{cls:"sugo",txt:r.le}),E("p",{cls:"kov"},ar===null?"Minden szint beépítve: "+r.sz[n-1]:(n+1)+". szint: ",ar===null?null:E("b",{txt:r.sz[n]})),adatok(s,u),
    E("p",{cls:"sugo",txt:"0–100 km/h: "+tiz(szazra(s),2)+" mp"+(kul>.005?" → "+tiz(szazra(u),2)+" mp":"")+(u&&K.index(u)>K.index(s)?" · teljesítményszám "+K.index(s)+" → "+K.index(u):"")}),
    r.id==="gumi"&&u?E("p",{cls:"sugo",txt:"A gumi "+Math.round((1-u.kopas)*100)+"%-kal lassabban kopik."}):null,r.id==="turbo"&&u?E("p",{cls:"sugo",txt:"A nitró "+Math.round((u.boost-1)*100)+"%-kal erősebb."}):null,
    ar===null?null:fizet("BEÉPÍTEM",ar,()=>{if(K.fejleszt(kat(),id(),r.id)){A.hang(880);A.toast(r.nev.toUpperCase()+": "+K.reszSzint(id(),r.id)+". SZINT",1500);muhely();studio.nezet(r.id,...tolas(),false);}}),
    ar!==null&&K.S.cr<ar?E("p",{cls:"sugo",txt:"Még "+sz(ar-K.S.cr)+" CR hiányzik. Egy győzelem ezen a pályán ennél a nehézségnél: "+$("m-dij").textContent.replace(/^.*?kb\. /,"")+"."}):null].filter(Boolean));
}

/* ---------- bolt ---------- */
const TERV=[["Támogatói csomag","Egyszeri támogatás: exkluzív arany-fekete festés és névfelirat a pilótalapon."],["Prémium szezonút","Második jutalomsor a szezonúton, csak kinézeti tárgyakkal."],["Dupla jutalom videóért","Futam végén egy rövid reklám megnézéséért dupla kredit. Mindig választható, sosem kötelező."]];
function bolt(){
  fulek("b-fulek",["KINÉZET","SZEZONÚT","TÁMOGATÁS"],bFul,i=>{bFul=i;bolt();});const t=$("b-tart");
  if(bFul===0){const k=K.festes(id()),l=[];for(const tip in K.BOLT){const van=K.BOLT[tip].t.filter(q=>q[2]);l.push(E("span",{cls:"felirat",txt:K.BOLT[tip].nev.toUpperCase()}),E("div",{cls:"kocka nagyobb"},...van.map(([q,n,ar])=>{const m=K.birtok(tip,q);return E("button",{cls:"mv"+(m?" enyem":""),on:()=>{const fel=()=>{K.felszerel(id(),{[tip]:q});A.festes();bolt();studio.nezet({felni:"gumi",neon:"oldal",lang:"hatul"}[tip]||"bolt",...tolas(),false);};m?fel():vesz(tip,q,fel);}},minta(tip,q,k),E("b",{txt:n}),E("small",{txt:m?(k[tip]===q?"FELSZERELVE":"FELRAKOM"):sz(ar)+" CR"}));})));}t.replaceChildren(...l);}
  if(bFul===1){const p=K.szezonSzint(),at=K.S.szezon.atvett;t.replaceChildren(E("p",{cls:"sugo",txt:K.SZEZON.nev+". Minden futam és napi feladat tapasztalatpontot ad; "+K.SZEZON.lepcso+" pontonként jár egy jutalom. Az egész sor ingyenes."}),
    ...(p>at?[E("button",{cls:"btn primary teljes",txt:(p-at)+" JUTALOM ÁTVÉTELE",on:()=>{const l=K.szezonAtvesz();A.hang(1046);A.toast("ÁTVÉVE: "+l.map(K.dijNev).join(" · "),2600);bolt();}})]:[]),
    E("div",{cls:"szezon"},...K.SZEZON.dij.map((d,i)=>E("div",{cls:i<at?"atvett":i<p?"kesz":""},E("small",{txt:String(i+1)}),d[0]==="cr"?E("i",{cls:"cr",txt:"CR"}):minta(d[0],d[1],K.festes(id())),E("b",{txt:K.dijNev(d)}),E("em",{txt:i<at?"✓":i<p?"ÁTVEHETŐ":""})))));}
  const veheto=PENZTAR.kartyak();if(bFul===2&&veheto)t.replaceChildren(E("p",{cls:"sugo",txt:"A játék ingyenes. Ha tetszik, így támogathatod; erőt nem lehet venni, csak kinézetet."}),E("div",{cls:"kocka nagyobb terv"},...veheto));
  else if(bFul===2)t.replaceChildren(E("p",{cls:"sugo",txt:"A játék most teljesen ingyenes, sehol nem kér valódi pénzt. Ezek a lehetőségek készülnek; ha bekapcsoljuk őket, erőt akkor sem lehet venni, csak kinézetet."}),E("div",{cls:"kocka nagyobb terv"},...TERV.map(([n,l])=>E("div",{cls:"mv"},E("b",{txt:n}),E("p",{txt:l}),E("small",{txt:"HAMAROSAN"})))));
}

/* ---------- pilóta ---------- */
function pilota(){
  const S=K.S,s=K.szint(),b=E("input",{type:"text",maxlength:14,value:A.pilotaNev(),"aria-label":"Pilótanév"});b.onchange=()=>{S.nev=b.value.replace(/[^\p{L}\p{N} .\-]/gu,"").trim().slice(0,14);b.value=A.pilotaNev();K.ment();};
  $("p-fej").replaceChildren(E("span",{cls:"felirat",txt:K.JOG.has("tamogato")?"PILÓTA · TÁMOGATÓ":"PILÓTA"}),b,E("p",{cls:"sugo",txt:"A név a verseny állásában is megjelenik."}),E("div",{cls:"feladat"},E("div",{},E("b",{txt:s.n+". szint"}),E("i",{},E("u",{st:"width:"+s.xp/s.kell*100+"%"}))),E("span",{txt:sz(s.xp)+" / "+sz(s.kell)+" pont"})));
  const q=[["pf-races",S.futam,"FUTAM"],["pf-wins",S.gyoz,"GYŐZELEM"],["pf-podiums",S.dobogo,"DOBOGÓ"],["pf-poles",S.tiszta,"TISZTA FUTAM"],["pf-km",Math.round(S.km),"KILOMÉTER"],["pf-palya",Object.keys(S.palyak).length,"PÁLYA"],["pf-ker",S.kereset,"ÖSSZES KERESET"]];
  $("p-szam").replaceChildren(E("div",{cls:"szamok"},...q.map(([i,v,n])=>E("div",{},E("b",{id:i,txt:sz(v)}),n))));
  const regi=$("p-fiok"),fk=FIOK.kartya();if(regi)regi.remove();if(fk)$("p-fej").after(fk);
  $("p-szponzor").replaceChildren(E("p",{cls:"sugo",txt:"Egy szerződésed lehet egyszerre; bármikor cserélheted. A pénz a futam végén jár."}),...K.SZPONZOROK.map(p=>{const z=s.n<p.szint,a=S.szponzor===p.id;return E("button",{cls:"autok"+(a?" sel":""),"aria-pressed":a,on:()=>{if(z)return;S.szponzor=p.id;K.ment();pilota();},...(z?{disabled:""}:{})},E("span",{},E("b",{txt:p.nev}),E("small",{txt:p.felt})),E("span",{cls:"dij",txt:z?p.szint+". szinttől":"+"+sz(p.fizet({pos:1,tiszta:true,km:99}))+" CR"}));}));
}

/* ---------- pályák ---------- */
const SZURO=[["MIND",()=>true],["KIEMELT",t=>t.priority===1],["F1",t=>/F1/.test(t.series)],["VÁROSI",t=>/utcai/i.test(t.type)],["SAJÁT",t=>(t.series+t.name).includes(MARKA.nev)||/Garda/i.test(t.name)]];
let lattam=null;
function palyak(){
  fulek("t-szuro",SZURO.map(q=>q[0]),szuro,i=>{szuro=i;palyak();});if(lattam)lattam.disconnect();
  lattam=new IntersectionObserver(l=>{for(const e of l)if(e.isIntersecting){lattam.unobserve(e.target);terkep(e.target,e.target._t);}},{root:$("track-grid"),rootMargin:"200px"});
  $("track-grid").replaceChildren(...A.palyak.filter(SZURO[szuro][1]).map(t=>{const c=E("canvas",{width:200,height:130});c._t=t;lattam.observe(c);const n=K.S.palyak[t.id]||0,sel=t.id===A.palya().id;
    return E("button",{cls:"track-card"+(sel?" sel":""),"aria-pressed":sel,on:()=>{A.palyat(t.id);palyak();}},c,E("span",{},t.priority===1?E("span",{cls:"prio",txt:"★ KIEMELT"}):null,E("b",{txt:t.name}),JELLEG[t.id]?E("small",{cls:"jelleg",txt:JELLEG[t.id]}):null,E("small",{txt:t.city+", "+t.country}),E("small",{txt:tiz(t.length_km)+" km · "+t.corners+" kanyar · "+t.type+(n?" · "+n+" futam":" · új: +1 500 CR")}),A.palyaCimke(t)?E("small",{cls:"cimke",txt:A.palyaCimke(t)}):null));}));
}

/* ---------- beállítások ---------- */
function beall(){const l=[...$("s-tart").children];fulek("s-fulek",l.map(q=>q.dataset.lap),sFul,i=>{sFul=i;beall();});l.forEach((q,i)=>{q.hidden=i!==sFul;});}

/* ---------- eredmény ---------- */
export function eredmeny(r){const e=K.futamVege(r),d=E("div",{cls:"kereset"},E("span",{cls:"felirat",txt:"KERESET"}),...e.teteles.map(([n,v])=>E("div",{},n,E("b",{txt:(v<0?"−":"+")+sz(Math.abs(v))}))),E("div",{cls:"ossz"},"Összesen",E("b",{txt:"+"+sz(e.cr)+" CR"})),E("div",{},"Tapasztalat",E("b",{txt:"+"+e.xp+" pont"})),
  ...e.kesz.map(f=>E("div",{cls:"jo"},"Napi feladat kész: "+f.nev,E("b",{txt:"+"+sz(f.cr)+" CR"}))),e.szintlepes?E("div",{cls:"jo"},"SZINTLÉPÉS!",E("b",{txt:e.szint.n+". szint"})):null);return d;}

/* ---------- képernyőváltás ---------- */
const LAP={"scr-menu":menu,"scr-garage":garazs,"scr-workshop":muhely,"scr-bolt":bolt,"scr-profile":pilota,"scr-tracks":palyak,"scr-beall":beall},NEZ={"scr-menu":"menu","scr-garage":"garazs","scr-workshop":"garazs","scr-bolt":"bolt","scr-profile":"pilota","scr-tracks":"beall","scr-beall":"beall"};
const tolas=()=>{const k=innerWidth<=innerHeight;if(k)return[0,-.2];return kep==="scr-bolt"?[.27,0]:kep==="scr-tracks"||kep==="scr-beall"?[.3,0]:[0,kep==="scr-menu"?-.02:.0];};
export function nyit(i){A.mutat(i);}
/* a show(id) hívja minden képernyőváltáskor; null: verseny indul */
export function kepernyo(i){
  kep=i;const menuben=!!i;document.body.classList.toggle("menuben",menuben);
  document.querySelectorAll("#fejlec [data-ful]").forEach(b=>{const a=b.dataset.ful===i||(b.dataset.ful==="scr-menu"&&i==="scr-tracks");b.classList.toggle("sel",a);a?b.setAttribute("aria-current","page"):b.removeAttribute("aria-current");});
  if(!menuben){studio.ki(true);A.minoseg();return;}
  fejlec();if(LAP[i])LAP[i]();studio.be();autotHoz();studio.nezet(i==="scr-workshop"?resz:NEZ[i]||"menu",...tolas(),i!=="scr-workshop");
}
/* az autó a műhelybe áll; ha még nincs betöltve, előbb letöltjük */
let kert=false;
export function autotHoz(){if(!A||!kep)return;const g=A.autoCsoport();if(g){studio.auto(g);return;}if(kert)return;kert=true;A.autoKell().then(()=>{kert=false;if(kep){const q=A.autoCsoport(true);if(q)studio.auto(q);frissit();}},e=>{kert=false;console.warn("Az autó nem töltődött be a műhelybe:",e);});}
export function frissit(){if(!A||!kep)return;fejlec();if(LAP[kep]&&kep!=="scr-beall")LAP[kep]();}

export function feluletIndit(api){
  A=api;document.querySelectorAll("[data-ful]").forEach(b=>b.onclick=()=>{sorozat=null;nyit(b.dataset.ful);});
  $("btn-result-muhely").onclick=()=>{A.menube();nyit("scr-workshop");};
  $("btn-nezelod").onclick=()=>A.nezelod();$("btn-tracks").onclick=()=>nyit("scr-tracks");
  FIOK.figyel(()=>{if(kep==="scr-profile")pilota();});PENZTAR.indit({toast:api.toast,frissit:()=>{if(kep)kepernyo(kep);}});K.figyel(()=>{if(kep)fejlec();});addEventListener("resize",()=>{if(kep)studio.nezet(kep==="scr-workshop"?resz:NEZ[kep]||"menu",...tolas(),false);});
}
