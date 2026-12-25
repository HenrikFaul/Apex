/* Valódi pénzes vásárlás, alapból kikapcsolva (lib/kapcsolok.js). A játék csak elkéri a szervertől a szolgáltató fizetőoldalának címét,
   és átviszi oda a vevőt; kártyaadat itt sehol nincs. A megvett dolgot a szerver írja jóvá a szolgáltató aláírt jelzése után. Csak kinézet vehető, erő nem. */
import {BE,JOGI,ARAK} from "./kapcsolok.js";
import * as FIOK from "./fiok.js";
import * as K from "./karrier.js";
const E=FIOK.E,OLDALAK=["checkout.stripe.com","pay.paddle.io","sandbox-pay.paddle.io"],VAR="rossa-vasarlas";
export const TERMEKEK={tamogato:["Támogatói csomag","Arany-fekete festés bármelyik saját színezésű autódra, és TÁMOGATÓ felirat a pilótalapon. Egyszeri fizetés, nem előfizetés."]};
let A=null,varok=false;
export const el=()=>BE.fizetes&&FIOK.van();
async function jogok(){const r=await FIOK.kliens().from("jogosultsag").select("termek");if(r.error)throw r.error;K.jogotAd(r.data.map(q=>q.termek));return K.JOG;}
/* visszatérés a fizetőoldalról: a jelzés pár másodperc alatt ér a szerverre */
async function megjott(){let t=null;try{t=JSON.parse(sessionStorage.getItem(VAR));}catch(e){console.warn("Vásárlás:",e.message);}if(!t||varok)return;varok=true;
  for(let i=0;i<12;i++){if((await jogok()).has(t.termek)){sessionStorage.removeItem(VAR);varok=false;A.toast("Köszönjük! "+TERMEKEK[t.termek][0]+": a tiéd.",4000);A.frissit();return;}await new Promise(z=>setTimeout(z,2500));}
  varok=false;sessionStorage.removeItem(VAR);}
export function nyit(termek){if(!el())return;if(!FIOK.be()){FIOK.nyit("belepes");return;}
  const[nev,leiras]=TERMEKEK[termek],hiba=E("p",{cls:"fiok-hiba",role:"alert"}),g=E("button",{cls:"btn primary",type:"submit",txt:"TOVÁBB A FIZETÉSHEZ"}),
    f=E("form",{},E("label",{cls:"pipa"},E("input",{type:"checkbox",name:"azonnali",required:""}),E("span",{},"Azonnal szeretném használni, és tudomásul veszem, hogy ezzel elvesztem a 14 napos elállási jogomat.",...(JOGI.aszf?[" ",E("a",{href:JOGI.aszf,target:"_blank",rel:"noopener",txt:"Vásárlási feltételek"})]:[]))),hiba,g);
  const d=FIOK.ablak(nev,E("p",{txt:leiras}),E("p",{},E("b",{txt:ARAK[termek]||"Az árat a fizetőoldal mutatja."})),f);
  f.onsubmit=async e=>{e.preventDefault();g.disabled=true;hiba.textContent="";
    const r=await FIOK.kliens().functions.invoke("penztar",{body:{termek,azonnali:true}});let h=r.error,url=null;
    if(h&&h.context&&h.context.json)try{h=(await h.context.json()).hiba||h;}catch(x){console.warn("Pénztár:",x.message);}
    if(!h)try{url=new URL(r.data.url);}catch(x){h=x;}
    if(h==="mar_megvan"){await jogok();d.close();A.frissit();A.toast("Ez már a tiéd.",2200);return;}
    if(h||url.protocol!=="https:"||!OLDALAK.includes(url.hostname)){console.warn("Pénztár:",h&&h.message||h||url.hostname);hiba.textContent="A fizetőoldal most nem nyílt meg. Nem vontunk le semmit, próbáld újra később.";g.disabled=false;return;}
    sessionStorage.setItem(VAR,JSON.stringify({termek}));location.assign(url.href);};}
/* a Bolt TÁMOGATÁS lapjának kártyái; null, ha a fizetés nincs bekapcsolva */
export const kartyak=()=>!el()?null:Object.entries(TERMEKEK).map(([t,[n,l]])=>{const m=K.JOG.has(t);return E("div",{cls:"mv"+(m?" enyem":"")},E("b",{txt:n}),E("p",{txt:l}),m?E("small",{txt:"A TIÉD"}):E("button",{cls:"btn primary kis",on:()=>nyit(t)},ARAK[t]?"MEGVESZEM: "+ARAK[t].replace(/ /g,"\u00a0"):"MEGVESZEM"));});
export function indit(api){A=api;if(!el()){if(K.JOG.size)K.jogotAd([]);return;}let volt=null;
  FIOK.figyel(()=>{const u=FIOK.en(),i=u?u.id:null;if(i===volt)return;volt=i;if(!i)return;jogok().then(()=>{A.frissit();return megjott();}).catch(e=>console.warn("Vásárlások:",e.message));});}
