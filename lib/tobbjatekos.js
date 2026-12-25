/* Többjátékos szobák: kóddal lehet belépni, legfeljebb nyolcan. Alapból kikapcsolva (lib/kapcsolok.js).
   - A szoba zárt Realtime csatornáján (szoba:KÓD) látszik, ki van bent, és ott találják meg egymást a gépek.
   - Verseny közben a gépek közvetlenül, WebRTC-n beszélnek (másodpercenként 20 üzenet); amíg ez nem áll össze, ritkábban a szoba csatornáján.
   - Mindenki a saját autóját számolja. A gépi ellenfeleket egyvalaki, és ha kiszáll, a következő veszi át.
   - Minden üzenet a teljes pillanatnyi állapotot viszi, ezért egy-egy elveszett üzenet nem számít. Az idők a házigazda órájához igazodnak. */
import {BE,JEG} from "./kapcsolok.js";
import * as FIOK from "./fiok.js";
const E=FIOK.E;
let A=null,cs=null,kod="",gazda="",en="",ablak=null,ora=null,sor=0,f=null,elteres=0,legjobbRtt=Infinity,utolsoAdas=0,utolsoSzoba=0;
const tars=new Map(),jelen=new Map(),most=()=>performance.now(),szobaIdo=()=>most()+elteres,kerek=(v,n=100)=>Math.round(v*n)/n;
export const el=()=>BE.tobbjatekos&&FIOK.van();
export const fut=()=>!!f;
const vezeto=()=>jelen.has(gazda)?gazda:[...jelen.keys()].sort()[0]||en;
const nevOf=id=>(jelen.get(id)||{}).nev||(f&&f.nevek[id])||"Versenyző";
/* a gépi autókat a házigazda viszi; ha célba ért vagy kiszállt, a következő, aki még versenyez */
function gepes(){if(!f)return"";const ok=id=>id===en?!f.cel:jelen.has(id)&&tars.has(id)&&!tars.get(id).cel&&most()-tars.get(id).kapott<4000,s=Object.keys(f.v.racs).sort(),v=vezeto();return ok(v)&&v in f.v.racs?v:s.find(ok)||en;}

/* ---------- közvetlen kapcsolat ---------- */
function tarsak(){for(const id of jelen.keys())if(id!==en&&!tars.has(id)){const t={id,pc:null,ut:null,kapott:0,t:0,n:0,a:null,cel:0,kesz:"",vissza:null,varo:[]};tars.set(id,t);if(en<id)hiv(t);}
  for(const[id,t]of tars)if(!jelen.has(id)&&(!f||most()-t.kapott>8000)){if(t.pc)t.pc.close();tars.delete(id);}}
function vonal(t){if(t.pc)t.pc.close();t.varo=[];const pc=t.pc=new RTCPeerConnection({iceServers:JEG});
  pc.onicecandidate=e=>{if(e.candidate)jelez(t.id,{jelolt:e.candidate.toJSON()});};pc.ondatachannel=e=>csatorna(t,e.channel);
  pc.onconnectionstatechange=()=>{if(t.pc===pc&&pc.connectionState==="failed"){t.ut=null;if(en<t.id&&jelen.has(t.id))setTimeout(()=>{if(t.pc===pc)hiv(t);},3000);}};return pc;}
function csatorna(t,c){t.ut=c;c.onmessage=e=>kap(JSON.parse(e.data));c.onclose=()=>{if(t.ut===c)t.ut=null;};}
const baj=t=>e=>console.warn("Közvetlen kapcsolat ("+nevOf(t.id)+"):",e.message);
function hiv(t){const pc=vonal(t);csatorna(t,pc.createDataChannel("allas",{ordered:false,maxRetransmits:0}));pc.createOffer().then(o=>pc.setLocalDescription(o)).then(()=>jelez(t.id,{leiras:pc.localDescription})).catch(baj(t));}
const jelez=(kinek,adat)=>cs&&cs.send({type:"broadcast",event:"jel",payload:{ki:en,kinek,...adat}});
async function jel(q){if(q.kinek!==en||!jelen.has(q.ki))return;tarsak();const t=tars.get(q.ki);if(!t)return;
  try{if(q.leiras){const pc=q.leiras.type==="offer"?vonal(t):t.pc;if(!pc)return;await pc.setRemoteDescription(q.leiras);if(q.leiras.type==="offer"){await pc.setLocalDescription(await pc.createAnswer());jelez(t.id,{leiras:pc.localDescription});}
      for(const j of t.varo.splice(0))await pc.addIceCandidate(j);}
    else if(q.jelolt){if(t.pc&&t.pc.remoteDescription)await t.pc.addIceCandidate(q.jelolt);else t.varo.push(q.jelolt);}}catch(e){baj(t)(e);}}

/* ---------- állapot küldése és fogadása ---------- */
function csomag(){const p=f&&A.autom(),q={ki:en,n:++sor,t:kerek(szobaIdo(),10)};
  if(vezeto()===en)q.e=Object.fromEntries([...tars.values()].filter(t=>t.vissza&&most()-t.vissza[1]<2000).map(t=>[t.id,[t.vissza[0],kerek(most()-t.vissza[1],10)]]));else q.h=kerek(most(),10);
  if(f){q.v=f.v.id;q.k=f.kesz?1:0;if(f.cel)q.c=f.cel;if(f.rajt&&vezeto()===en)q.r=f.rajt;if(p&&!f.cel)q.a=p.map(x=>kerek(x,1000));
    if(!f.cel&&f.rajt&&gepes()===en)q.g=A.gepek().filter(g=>!g.ember).map(g=>[g.racs,kerek(g.s),kerek(g.lat),kerek(g.speed),kerek(g.acc||0),kerek(g.latVel||0)]);}
  return q;}
function ad(){if(!cs||jelen.size<2)return;const q=csomag(),sz=JSON.stringify(q);let hiany=false;
  for(const t of tars.values()){if(t.ut&&t.ut.readyState==="open"){if(t.ut.bufferedAmount<65536)t.ut.send(sz);}else hiany=true;}
  if(hiany&&most()-utolsoSzoba>(f?200:1000)){utolsoSzoba=most();cs.send({type:"broadcast",event:"allas",payload:q});}}
const szamok=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite);
function kap(q){const t=q&&tars.get(q.ki);if(!t||!(q.n>t.n)||!Number.isFinite(q.t))return;t.n=q.n;t.kapott=most();if(q.h)t.vissza=[q.h,most()];
  if(q.ki===vezeto()&&q.e&&szamok(q.e[en],2)){const[k,tart]=q.e[en],rtt=Math.max(0,most()-k-tart);if(rtt<=legjobbRtt+2){legjobbRtt=rtt;elteres=q.t+rtt/2-most();}else legjobbRtt+=.2;}
  if(!f||q.v!==f.v.id)return;t.kesz=q.k?q.v:"";
  if(Number.isFinite(q.c)&&!t.cel){t.cel=q.c;A.toast(nevOf(q.ki)+" célba ért",1800);lista();}
  if(q.ki===vezeto()&&Number.isFinite(q.r)&&!f.rajt)f.rajt=q.r;
  if(szamok(q.a,6)&&q.t>t.t){t.a=q.a;t.t=q.t;}
  if(Array.isArray(q.g)&&q.ki===gepes()&&q.t>f.gt){f.gt=q.t;for(const g of q.g)if(szamok(g,6))f.gep[g[0]]=[...g.slice(1),0];}}
function utem(){if(!cs)return;tarsak();const v=vezeto()===en;
  if(v&&!f){const b=JSON.stringify(A.beallitas());if(b!==ora.b){ora.b=b;koveti();}}
  if(f&&v&&!f.rajt&&f.kesz){const var_=Object.keys(f.v.racs).filter(id=>id!==en&&jelen.has(id)&&(tars.get(id)||{}).kesz!==f.v.id);if(!var_.length||most()-f.kesz>40000)f.rajt=kerek(szobaIdo()+4200);}
  if(most()-utolsoAdas>(f&&f.rajt?46:300)){utolsoAdas=most();ad();}
  if(f&&f.rajt){const c=A.cel(),i=szobaIdo()-f.rajt;for(const g of A.gepek())if(!g.ember&&!g.celIdo&&(f.cel&&f.gep[g.racs]?f.gep[g.racs][0]:g.s)>=c)g.celIdo=i;}
  if(f&&f.cel&&most()-f.lista>500)lista();}

/* ---------- a szoba ---------- */
const koveti=(verseny)=>{if(cs)cs.track({nev:FIOK.en().nev,be:vezeto()===en?A.beallitas():null,v:verseny||(f&&f.sajat?f.v:null)});};
async function csatlakozik(k){const sb=FIOK.kliens(),r=await sb.from("szoba").select("kod,gazda").eq("kod",k).single();if(r.error)throw r.error;
  kod=k;gazda=r.data.gazda;en=FIOK.en().id;elteres=0;legjobbRtt=Infinity;await sb.realtime.setAuth();
  const c=sb.channel("szoba:"+k,{config:{private:true,broadcast:{self:false},presence:{key:en}}});
  c.on("broadcast",{event:"jel"},q=>jel(q.payload)).on("broadcast",{event:"allas"},q=>kap(q.payload)).on("presence",{event:"sync"},()=>{jelen.clear();const s=c.presenceState();for(const id in s)jelen.set(id,s[id][s[id].length-1]);jelenlet();});
  await new Promise((jo,rossz)=>c.subscribe((a,e)=>{if(a==="SUBSCRIBED"){cs=c;koveti();jo();}else if(a==="CHANNEL_ERROR"||a==="TIMED_OUT"){if(!cs){sb.removeChannel(c);rossz(e||new Error("A szoba csatornája nem nyílt meg"));}}}));
  ora={b:JSON.stringify(A.beallitas()),i:setInterval(utem,23)};A.valtozott();}
function jelenlet(){tarsak();rajzol();A.valtozott();
  const q=(jelen.get(vezeto())||{}).v;if(q&&!f&&q.id!==ora_volt&&q.racs&&en in q.racs&&vezeto()!==en&&A.menuben())indul(q,false);}
let ora_volt="";
export async function kilep(){const sb=FIOK.kliens(),k=kod;if(!cs)return;clearInterval(ora.i);ora=null;const c=cs;cs=null;f=null;kod="";for(const t of tars.values())if(t.pc)t.pc.close();tars.clear();jelen.clear();
  await sb.removeChannel(c);const r=gazda===en?await sb.from("szoba").delete().eq("kod",k):await sb.from("szoba_tag").delete().eq("kod",k).eq("jatekos",en);if(r.error)console.warn("Kilépés a szobából:",r.error.message);A.valtozott();}

/* ---------- a verseny ---------- */
function rajtol(){const ids=[...jelen.keys()].sort((a,b)=>(b===gazda)-(a===gazda)||(a<b?-1:1)).slice(0,8),racs={};ids.forEach((id,i)=>racs[id]=3+i); /* egymás mellett, a mezőny közepén: van kit előzni */
  const v={id:crypto.randomUUID(),be:A.beallitas(),racs,nevek:Object.fromEntries(ids.map(i=>[i,nevOf(i)]))};koveti(v);return indul(v,true);}
async function indul(v,sajat){ora_volt=v.id;f={v,sajat,nevek:v.nevek||{},kesz:0,rajt:0,cel:0,gep:{},gt:0,lista:0};for(const t of tars.values())Object.assign(t,{cel:0,a:null,t:0,kesz:""});
  if(ablak)ablak.close();try{await A.indit(v.be);if(!A.versenyben())throw new Error("a pálya nem épült fel");}catch(e){console.warn("Közös verseny:",e);f=null;A.toast("A közös verseny nem indult el. Próbáljátok újra!",4000);}}
/* a játék ezeket hívja */
export const racs=alap=>f&&en in f.v.racs?f.v.racs[en]:alap;
export function mezony(ais,nevek){if(!f)return;const ember=Object.fromEntries(Object.entries(f.v.racs).map(([id,r])=>[r,id]));
  let gep=0;for(const a of[...ais].sort((x,y)=>x.racs-y.racs)){const id=ember[a.racs];if(id){a.ember=id;a.name=nevOf(id);a.tabla=A.tabla(a.name);}else a.name=nevek[gep++];}}
export const kesz=()=>{f.kesz=most();if(jelen.size>1)A.toast("Várjuk a többieket…",3000);};
/* 0: nem közös verseny; -1: még várunk; különben a rajt helyi ideje */
export const rajt=()=>!f?0:f.rajt?f.rajt-elteres:-1;
export const tavoli=a=>!!f&&(a.ember?jelen.has(a.ember)||most()-(tars.get(a.ember)||{kapott:0}).kapott<4000:gepes()!==en);
/* másik gépen számolt autó: az utolsó ismert állapotból a jelenbe vetítjük, az eltérést pedig simán dolgozzuk le */
export function lep(a,dt,max){const t=a.ember?tars.get(a.ember):null,q=t?t.a:f.gep[a.racs],kor=q?(szobaIdo()-(t?t.t:f.gt))/1000:0;
  if(a.tabla&&a.tabla.parent!==a.visual.group)a.visual.group.add(a.tabla);
  if(!q){a.speed=a.acc=0;return;}
  const d=Math.max(0,Math.min(.45,kor)),el=kor>1.5&&!(t&&t.cel),v=el?0:Math.max(0,q[2]+q[3]*d*.5),s=q[0]+v*d,lat=q[1]+q[4]*Math.min(d,.25);
  if(t&&t.cel){a.speed+=(22-a.speed)*Math.min(1,dt*.5);a.s+=a.speed*dt;a.acc=0;return;} /* aki célba ért, kigurul */
  const e=s-a.s;if(Math.abs(e)>25){a.s=s;a.lat=lat;}else{a.s+=v*dt;a.s+=(s-a.s)*Math.min(1,dt*7);a.lat+=(lat-a.lat)*Math.min(1,dt*9);}
  a.speed+=(v-a.speed)*Math.min(1,dt*10);a.acc=el?0:q[3];a.latVel=0;a.spinYaw=(a.spinYaw||0)+(q[5]-(a.spinYaw||0))*Math.min(1,dt*10);a.recoverT=0;a.s=Math.min(a.s,max);}
export function celban(){if(!f)return;f.cel=kerek(Math.max(1,szobaIdo()-f.rajt));ad();lista();}
function lista(){if(!f||!f.cel)return;f.lista=most();const l=[{nev:nevOf(en),cel:f.cel,te:true,s:0}];
  for(const g of A.gepek()){const t=g.ember&&tars.get(g.ember);l.push({nev:g.name,cel:t?t.cel:g.celIdo||0,s:t&&t.a?t.a[0]:(f.gep[g.racs]||[g.s])[0],ember:!!g.ember,ki:!!g.ember&&!jelen.has(g.ember)&&!(t&&t.cel)});}
  l.sort((a,b)=>(a.cel?0:1)-(b.cel?0:1)||(a.cel?a.cel-b.cel:b.s-a.s));A.sorrend(l.map(q=>({nev:q.nev,te:q.te,ember:q.ember,ido:q.cel?q.cel/1000:0,ki:q.ki})));}
/* menübe visszatérve a szoba megmarad */
export function menube(){if(!f)return;f=null;koveti();if(cs)setTimeout(()=>{if(cs&&A.menuben())nyit();},400);}
export function szunet(){if(ablak)return;ablak=FIOK.ablak("Kiszállsz a versenyből?",E("p",{txt:"A verseny közben is megy tovább: a többiek nem állnak meg."}),E("button",{cls:"btn primary",on:()=>ablak.close()},"VEZETEK TOVÁBB"),E("button",{cls:"btn",on:()=>{ablak.close();A.menube();}},"KISZÁLLOK"));ablak.addEventListener("close",()=>{ablak=null;});}

/* ---------- ablak ---------- */
const HIBAK={nincs_ilyen_szoba:"Nincs ilyen szoba, vagy már lejárt.",megtelt:"Ez a szoba megtelt.",nincs_nev:"Előbb adj meg versenyzőnevet a Pilóta képernyőn."};
const magyar=e=>{for(const k in HIBAK)if(String(e.message).includes(k))return HIBAK[k];return FIOK.hibaSzoveg(e);};
export const gomb=()=>!el()?"":cs?"SZOBA "+kod+" · "+jelen.size+" versenyző":"VERSENY A BARÁTOKKAL";
export function nyit(){if(!el())return;if(!FIOK.be()){FIOK.nyit("belepes");return;}if(ablak)ablak.close();
  ablak=FIOK.ablak(cs?"Közös szoba":"Verseny a barátokkal",E("div",{cls:"szoba"}));const a=ablak;a.addEventListener("close",()=>{if(ablak===a)ablak=null;});rajzol();}
function rajzol(){const d=ablak&&ablak.querySelector(".szoba");if(!d)return;const hiba=E("p",{cls:"fiok-hiba",role:"alert"}),tesz=(g,fv)=>async()=>{g.disabled=true;hiba.textContent="";try{await fv();}catch(e){hiba.textContent=magyar(e);}g.disabled=false;};
  if(!cs){const uj=E("button",{cls:"btn primary",txt:"ÚJ SZOBÁT NYITOK"}),k=E("input",{name:"kod",autocomplete:"off",autocapitalize:"characters",maxlength:6,required:"","aria-label":"A szoba kódja",placeholder:"KÓD"}),be=E("button",{cls:"btn",type:"submit",txt:"BELÉPEK"}),
      sb=FIOK.kliens(),hivas=async(n,p)=>{const r=await sb.rpc(n,p);if(r.error)throw r.error;return r.data;},utana=async kd=>{await csatlakozik(kd);nyit();};
    uj.onclick=tesz(uj,async()=>utana(await hivas("szoba_nyit",{p_beallitas:A.beallitas(),p_ferohely:8})));const u=E("form",{cls:"szoba-kod"},k,be);
    u.onsubmit=e=>{e.preventDefault();const kd=k.value.trim().toUpperCase();tesz(be,async()=>{await hivas("szoba_belep",{p_kod:kd});await utana(kd);})();};
    d.replaceChildren(E("p",{txt:"Nyiss egy szobát, és küldd el a kódját a barátaidnak. Legfeljebb nyolcan versenyezhettek együtt."}),uj,E("p",{cls:"szoba-vagy",txt:"Kaptál egy kódot?"}),u,hiba);return;}
  const v=vezeto()===en,b=v?A.beallitas():(jelen.get(vezeto())||{}).be,ki=E("button",{cls:"btn",on:async()=>{ablak.close();await kilep();}},"KILÉPEK A SZOBÁBÓL"),be=E("button",{cls:"btn primary",txt:"INDUL A KÖZÖS VERSENY",disabled:jelen.size<2?"":null});be.onclick=tesz(be,rajtol);
  const mas=E("button",{cls:"fiok-masol",on:()=>navigator.clipboard.writeText(kod).then(()=>A.toast("A kód a vágólapon van",1600),()=>A.toast("A kód: "+kod,3000))},"Másolás");
  d.replaceChildren(E("div",{cls:"szoba-fej"},E("b",{txt:kod}),mas),E("ul",{},...[...jelen].map(([id,m])=>E("li",{},m.nev||"Versenyző",E("small",{txt:(id===vezeto()?"házigazda":"")+(id===en?(id===vezeto()?", te":"te"):"")})))),
    E("p",{txt:b?A.leiras(b):"A házigazda még választ."}),...(v?[E("p",{cls:"sugo",txt:jelen.size<2?"Várd meg, amíg legalább egy barátod belép.":"Pályát, időjárást és körszámot a főmenüben válthatsz, a szoba közben nyitva marad."}),be]:[E("p",{cls:"sugo",txt:"A versenyt a házigazda indítja."})]),ki,hiba);}
export function indit(api){A=api;addEventListener("pagehide",()=>{for(const t of tars.values())if(t.pc)t.pc.close();});}
