/* Versenyzői fiók: regisztráció, belépés, jelszócsere, felhőmentés (karrier, félbehagyott versenyek, beállítások), adatletöltés, törlés.
   Csak akkor él, ha a lib/kapcsolok.js bekapcsolja; addig se kérés, se gomb. Szerveroldal: supabase/migrations. */
import {BE,JOGI} from "./kapcsolok.js";
import {szerver,van} from "./szerver.js";
export {van};
import * as K from "./karrier.js";
export const E=(t,o={},...gy)=>{const e=document.createElement(t);for(const k in o)if(o[k]!=null)k==="on"?e.onclick=o[k]:k==="cls"?e.className=o[k]:k==="txt"?e.textContent=o[k]:e.setAttribute(k,o[k]);e.append(...gy.filter(x=>x!=null));return e;};
const HELY={karrier:"apex-karrier",futam:"apex-futam",beallitas:"apex-beallitas"},SZINK="rossa-szinkron",sz=n=>Math.round(n||0).toLocaleString("hu-HU");
let A=null,sb=null,felh=null,profil=null,allas="",dolgozik=false,megegyszer=false,idozit=0;
const figyelok=[];export const figyel=f=>figyelok.push(f);const szol=()=>figyelok.forEach(f=>f());
export const be=()=>!!felh,en=()=>felh&&{id:felh.id,nev:profil?profil.nev:""},kliens=()=>sb;

/* ---------- hibák magyarul ---------- */
const HIBA={invalid_credentials:"Az e-mail-cím vagy a jelszó nem jó.",email_not_confirmed:"Előbb erősítsd meg a címedet a levélben kapott gombbal.",user_already_exists:"Ezzel a címmel már van fiók. Lépj be.",email_exists:"Ezzel a címmel már van fiók. Lépj be.",
  weak_password:"Ez a jelszó túl gyenge. Legalább 8 karakter legyen, betű és szám is.",same_password:"Ez a mostani jelszavad. Adj meg egy másikat.",email_address_invalid:"Ez az e-mail-cím nem jó.",validation_failed:"Nézd át a mezőket, valamelyik hibás.",signup_disabled:"Most nem lehet regisztrálni.",
  over_email_send_rate_limit:"Túl sok levelet kértél. Próbáld újra egy óra múlva.",over_request_rate_limit:"Túl sok próbálkozás. Várj pár percet.","23505":"Ez a versenyzőnév már foglalt.","23514":"A név 3–14 karakter legyen: betű, szám, szóköz, pont vagy kötőjel."};
export const hibaSzoveg=e=>HIBA[e.code]||(e.name==="AuthRetryableFetchError"||/fetch|network/i.test(e.message)?"Nincs kapcsolat a szerverrel. Próbáld újra.":"Nem sikerült: "+e.message);
const kell=r=>{if(r.error)throw r.error;return r.data;};

/* ---------- ablakok ---------- */
export function ablak(cim,...tart){const d=E("dialog",{cls:"fiok-ablak","aria-label":cim});d.append(E("button",{cls:"fiok-x","aria-label":"Bezárás",on:()=>d.close()},"×"),E("h3",{txt:cim}),...tart);d.addEventListener("close",()=>d.remove());
  d.addEventListener("keydown",e=>e.stopPropagation());document.body.append(d);d.showModal();return d;}
const mezo=(nev,cimke,tip,ac,egyeb={})=>E("label",{},cimke,E("input",{name:nev,type:tip,autocomplete:ac,required:"",...egyeb}));
const URLAP={
 belepes:["Belépés","BELÉPEK",()=>[mezo("email","E-mail","email","email"),mezo("jelszo","Jelszó","password","current-password")],[["regisztracio","Még nincs fiókom"],["elfelejtett","Elfelejtettem a jelszavam"]],
  async q=>{kell(await sb.auth.signInWithPassword({email:q.email,password:q.jelszo}));}],
 regisztracio:["Regisztráció","REGISZTRÁLOK",()=>[mezo("nev","Versenyzőnév","text","nickname",{minlength:3,maxlength:14,pattern:"[\\p{L}\\p{N} .\\-]+",title:"Betű, szám, szóköz, pont vagy kötőjel"}),mezo("email","E-mail","email","email"),mezo("jelszo","Jelszó (legalább 8 karakter)","password","new-password",{minlength:8}),
   JOGI.adatkezeles?E("label",{cls:"pipa"},E("input",{type:"checkbox",name:"jogi",required:""}),E("span",{},"Elolvastam az ",E("a",{href:JOGI.adatkezeles,target:"_blank",rel:"noopener",txt:"adatkezelési tájékoztatót"}),...(JOGI.aszf?[" és elfogadom a ",E("a",{href:JOGI.aszf,target:"_blank",rel:"noopener",txt:"feltételeket"})]:[]),".")):null],[["belepes","Már van fiókom"]],
  async q=>{const d=kell(await sb.auth.signUp({email:q.email,password:q.jelszo,options:{data:{nev:q.nev.trim()},emailRedirectTo:location.origin+location.pathname}}));
   return d.session?"":"Küldtünk egy levelet erre a címre: "+q.email+". Kattints benne a gombra, és már bent is vagy. Ha nem jön, nézd meg a levélszemét között.";}],
 elfelejtett:["Új jelszó kérése","LEVELET KÉREK",()=>[mezo("email","E-mail","email","email")],[["belepes","Vissza a belépéshez"]],
  async q=>{kell(await sb.auth.resetPasswordForEmail(q.email,{redirectTo:location.origin+location.pathname}));return"Ha van fiók ezzel a címmel, pár percen belül megérkezik a levél az új jelszóhoz.";}],
 ujjelszo:["Új jelszó","MENTEM",()=>[mezo("jelszo","Új jelszó (legalább 8 karakter)","password","new-password",{minlength:8})],[],async q=>{kell(await sb.auth.updateUser({password:q.jelszo}));A.toast("Az új jelszavad él.",2200);}],
 nev:["Versenyzőnév","MENTEM",()=>[mezo("nev","Így látnak a többiek","text","nickname",{minlength:3,maxlength:14})],[],async q=>{await nevet(q.nev.trim());}]};
export function nyit(mi="belepes"){const[cim,gomb,mezok,masik,tesz]=URLAP[mi],hiba=E("p",{cls:"fiok-hiba",role:"alert"}),g=E("button",{cls:"btn primary",type:"submit",txt:gomb}),f=E("form",{},...mezok().filter(Boolean),hiba,g);
  const d=ablak(cim,f,E("div",{cls:"fiok-masik"},...masik.map(([m,n])=>E("button",{type:"button",on:()=>{d.close();nyit(m);}},n))));
  f.onsubmit=async e=>{e.preventDefault();hiba.textContent="";g.disabled=true;try{if(!sb)throw new Error("fetch");const u=await tesz(Object.fromEntries(new FormData(f)));if(u)f.replaceChildren(E("p",{cls:"fiok-kesz",role:"status",txt:u}));else d.close();}
    catch(h){hiba.textContent=hibaSzoveg(h);}finally{g.disabled=false;}};
  f.querySelector("input").focus();return d;}
const valaszt=(cim,szov,...lap)=>new Promise(jo=>{let v=null;const d=ablak(cim,E("p",{txt:szov}),E("div",{cls:"fiok-ket"},...lap.map(([id,n,sorok])=>E("button",{cls:"mv",on:()=>{v=id;d.close();}},E("b",{txt:n}),...sorok.map(s=>E("small",{txt:s}))))));d.addEventListener("close",()=>jo(v));});

/* ---------- profil ---------- */
async function nevet(nev){profil=kell(await sb.from("profil").upsert({id:felh.id,nev},{onConflict:"id"}).select("nev").single());K.S.nev=profil.nev;K.ment();szol();}
async function profilBe(){profil=kell(await sb.from("profil").select("nev").eq("id",felh.id).maybeSingle());
  if(profil){if(K.S.nev!==profil.nev){K.S.nev=profil.nev;K.ment();}return;}
  const j=(felh.user_metadata||{}).nev;if(j)try{await nevet(j);return;}catch(e){A.toast(hibaSzoveg(e)+" Válassz másikat.",3000);}
  nyit("nev");}
/* a Pilóta képernyőn átírt név a fiókban is átíródik */
async function nevKovet(){const n=K.S.nev;if(!felh||!profil||!n||n===profil.nev)return;try{await nevet(n);}catch(e){A.toast(hibaSzoveg(e),2600);K.S.nev=profil.nev;K.ment();szol();}}

/* ---------- felhőmentés ----------
   Mentésenként megjegyezzük, melyik felhőváltozatból és milyen helyi tartalomból indultunk; ebből látszik, hogy itt, a felhőben vagy mindkettőben változott-e. */
function lenyomat(s){let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677);}a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909);return 4294967296*(2097151&b)+(a>>>0);}
const jegyzet=()=>{const j=JSON.parse(localStorage.getItem(SZINK)||"{}");return j&&j.f?j:{f:"",k:{}};},jegyez=j=>localStorage.setItem(SZINK,JSON.stringify(j));
const friss=s=>{const a=JSON.parse(s);return !a.futam&&!a.xp&&!Object.keys(a.autok||{}).length;};
const osszeg=a=>["Szint: "+K.szint(a.xp||0).n,"Futam: "+sz(a.futam)+", győzelem: "+sz(a.gyoz),sz(a.cr)+" CR"];
async function fel(j,k,szov,alap){const v=kell(await sb.rpc("mentes_fel",{p_kulcs:k,p_adat:JSON.parse(szov),p_alap:alap}));if(v===null){megegyszer=true;return;}j.k[k]={v,h:lenyomat(szov)};jegyez(j);}
function ideir(j,k,adat,v){const regi=localStorage.getItem(HELY[k]),uj=JSON.stringify(adat);if(regi&&k==="karrier")localStorage.setItem("rossa-elozo",regi);localStorage.setItem(HELY[k],uj);j.k[k]={v,h:lenyomat(uj)};jegyez(j);if(k==="karrier")K.ujraolvas();if(k==="beallitas")A.beallitas();}
async function egyMentes(j,k,f,masE,csakFel){
  const it=localStorage.getItem(HELY[k]),m=j.k[k]||{v:0,h:0},itt=!!it&&lenyomat(it)!==m.h,ott=(f?f.valtozat:0)!==m.v;
  if(!f){if(!it||!itt&&m.v===0)return;
    if(masE&&k==="karrier"&&!friss(it)&&await valaszt("Kié ez a karrier?","Ezen a gépen egy másik fiók karrierje van. Folytassam a tiédként, vagy kezdj tiszta lappal?",["viszem","Folytatom",osszeg(JSON.parse(it))],["tiszta","Tiszta lap",["Új karrier indul"]])!=="viszem"){localStorage.setItem("rossa-elozo",it);for(const n in HELY)localStorage.removeItem(HELY[n]);K.ujraolvas();return;}
    return fel(j,k,it,0);}
  if(!itt&&!ott)return;if(itt&&!ott)return fel(j,k,it,m.v);if(csakFel)return;
  const adat=kell(await sb.from("mentes").select("adat").eq("kulcs",k).single()).adat;
  if(!itt||masE||k==="beallitas"||k==="karrier"&&friss(it))return ideir(j,k,adat,f.valtozat);
  if(k==="futam"){const h=JSON.parse(it),mind=[h.auto,...h.l,adat.auto,...adat.l].filter(Boolean).sort((a,b)=>b.ido-a.ido),l=mind.filter((q,i)=>mind.findIndex(x=>x.fut===q.fut)===i).slice(0,10);
    ideir(j,k,{v:h.v,auto:null,l},f.valtozat);return fel(j,k,localStorage.getItem(HELY[k]),f.valtozat);}
  const v=await valaszt("Két különböző karriered van","Az egyik ezen a gépen, a másik a fiókodban. Melyikkel folytatod?",["itt","Ez a gép",osszeg(JSON.parse(it))],["ott","A fiókom",osszeg(adat)]);
  if(v==="itt")return fel(j,k,it,f.valtozat);if(v==="ott")return ideir(j,k,adat,f.valtozat);}
export async function szinkron(csakFel=false){
  if(!felh)return;if(dolgozik){megegyszer=true;return;}
  dolgozik=true;allas="Mentés…";szol();
  try{let j=jegyzet();const masE=!!j.f&&j.f!==felh.id;if(j.f!==felh.id)j={f:felh.id,k:{}};
    for(let i=0;i<3;i++){megegyszer=false;const l=kell(await sb.from("mentes").select("kulcs,valtozat"));for(const k in HELY)await egyMentes(j,k,l.find(q=>q.kulcs===k),masE,csakFel||!A.menuben());if(!megegyszer)break;}
    allas="Mentve: "+new Date().toLocaleTimeString("hu-HU",{hour:"2-digit",minute:"2-digit"});}
  catch(e){allas="A felhőmentés most nem megy. A haladásod ezen a gépen megvan.";console.warn("Felhőmentés:",e.message);}
  finally{dolgozik=false;szol();}}
const hamarosan=()=>{clearTimeout(idozit);idozit=setTimeout(()=>{nevKovet();szinkron();},4000);};

/* ---------- fiók adatai ---------- */
async function letolt(){try{const t={};for(const n of["profil","mentes","vasarlas","jogosultsag"])t[n]=kell(await sb.from(n).select("*"));t.fiok={email:felh.email,letrehozva:felh.created_at};
  const u=URL.createObjectURL(new Blob([JSON.stringify(t,null,1)],{type:"application/json"}));E("a",{href:u,download:"rossa-racing-adataim.json"}).click();setTimeout(()=>URL.revokeObjectURL(u),5e3);}catch(e){A.toast(hibaSzoveg(e),2600);}}
function torles(){const hiba=E("p",{cls:"fiok-hiba",role:"alert"}),g=E("button",{cls:"btn",type:"submit",txt:"VÉGLEG TÖRLÖM"}),f=E("form",{},mezo("szo","Írd be: TÖRLÉS","text","off"),hiba,g),d=ablak("Fiók törlése",E("p",{txt:"A neved, a felhőmentéseid és a megvásárolt dolgaid végleg elvesznek. Az ezen a gépen lévő karriered megmarad."}),f);
  f.onsubmit=async e=>{e.preventDefault();if(f.szo.value.trim().toUpperCase()!=="TÖRLÉS"){hiba.textContent="A TÖRLÉS szót írd be.";return;}g.disabled=true;
    try{kell(await sb.functions.invoke("fiok-torles",{method:"POST"}));localStorage.removeItem(SZINK);await sb.auth.signOut({scope:"local"});d.close();A.toast("A fiókodat töröltük.",2600);}catch(h){hiba.textContent=hibaSzoveg(h);g.disabled=false;}};}
/* a Pilóta képernyő kártyája; null, ha a fiók nincs bekapcsolva */
export function kartya(){if(!van())return null;const l=E("div",{cls:"lap",id:"p-fiok"});
  if(!felh)l.append(E("span",{cls:"felirat",txt:"FIÓK"}),E("p",{cls:"sugo",txt:"Belépve a karriered minden gépeden és a telefonodon is veled van."}),E("div",{cls:"sor"},E("button",{cls:"btn primary kis",txt:"BELÉPEK",on:()=>nyit("belepes")}),E("button",{cls:"btn kis",txt:"REGISZTRÁLOK",on:()=>nyit("regisztracio")})));
  else l.append(E("span",{cls:"felirat",txt:"FIÓK"}),E("p",{},E("b",{txt:profil?profil.nev:""})," ",E("small",{txt:felh.email||""})),E("p",{cls:"sugo",role:"status",txt:allas}),
    E("div",{cls:"sor"},E("button",{cls:"btn kis",txt:"MENTÉS MOST",on:()=>szinkron()}),E("button",{cls:"btn kis",txt:"KILÉPEK",on:async()=>{await szinkron(true);await sb.auth.signOut({scope:"local"});}})),
    E("div",{cls:"fiok-masik"},E("button",{on:()=>nyit("ujjelszo")},"Jelszócsere"),E("button",{on:letolt},"Adataim letöltése"),E("button",{on:torles},"Fiók törlése")));
  return l;}
/* kötelező fióknál a rajt előtt: igaz, ha még be kell lépni (a belépőablak ki is nyílik) */
export function kapu(){if(BE.fiok!=="kotelezo"||!van()||felh)return false;nyit("belepes");return true;}

/* api: {toast(szöveg,ms), menuben(): bool, beallitas(): a letöltött beállítások életbe léptetése} */
export async function fiokIndit(api){A=api;if(!van())return;
  try{sb=await szerver();}catch(e){console.warn("Fiók:",e.message);return;}
  /* a visszahíváson belül nem szabad szerverhívásra várni, ezért a munka külön körben indul */
  sb.auth.onAuthStateChange((mi,ulesz)=>setTimeout(async()=>{const u=ulesz&&ulesz.user,uj=u&&(!felh||felh.id!==u.id);if(mi==="PASSWORD_RECOVERY")nyit("ujjelszo");
    if(!u){felh=profil=null;szol();return;}felh=u;if(!uj){szol();return;}szol();try{await profilBe();}catch(e){console.warn("Profil:",e.message);}szol();szinkron();},0));
  K.figyel(hamarosan);addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")szinkron(true);});addEventListener("online",hamarosan);}
