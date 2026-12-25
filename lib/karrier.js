/* Karrier: pénz, szint, autófejlesztés, festések, napi feladatok, szezonút, szponzorok.
   Csak adat és számítás; a képernyők a lib/felulet.js-ben vannak. Mentés: localStorage "apex-karrier". */

/* Bevételi kapcsolók. Amíg eles=false, a játék sehol nem kér pénzt; bekapcsoláskor csak a pénzért is használható
   autók maradnak a listában (lásd docs/BEVETEL.md). */
import {BE} from "./kapcsolok.js";
export const UZLET={eles:BE.fizetes,szabad:m=>!!m.sajat};

/* ---------- alkatrészek: szintenként ennyit javítanak ---------- */
export const RESZEK=[
 {id:"motor",nev:"Motor",ar:1.3,h:{accel:.030,top:.012,power:.045},le:"Nagyobb teljesítmény, magasabb végsebesség.",sz:["Sport leömlő","Verseny vezérműtengely","Kovácsolt dugattyúk","Csapat V8-as blokk"]},
 {id:"turbo",nev:"Turbó",ar:1.2,h:{accel:.024,top:.010,power:.050,boost:.08},le:"Erősebb kigyorsítás és nagyobb lökés a nitrótól.",sz:["Nagyobb töltőhűtő","Golyóscsapágyas turbó","Dupla turbó","Verseny turbó, 2,4 bar"]},
 {id:"valto",nev:"Váltó",ar:.9,h:{accel:.024},le:"Gyorsabb kapcsolás, kevesebb elveszett lendület.",sz:["Rövid kapcsolási út","Egyenes fogazás","Szekvenciális váltó","Karbon váltóház"]},
 {id:"fek",nev:"Fék",ar:.8,h:{brake:.05,fekF:.035},le:"Később fékezhetsz, rövidebb a féktáv.",sz:["Sport betétek","Hűtött tárcsák","Hatdugattyús nyereg","Karbon-kerámia fék"]},
 {id:"gumi",nev:"Gumi",ar:.8,h:{grip:.016,kopas:-.07},le:"Jobb tapadás, lassabb kopás.",sz:["Sport keverék","Félslick","Slick","Csapat slick"]},
 {id:"futomu",nev:"Futómű",ar:.9,h:{grip:.012,fekF:.01},le:"Az autó pontosabban fordul és stabilabb.",sz:["Rövid rugók","Állítható csillapító","Verseny futómű","Aktív futómű"]},
 {id:"aero",nev:"Aerodinamika",ar:1,h:{downforce:.08,drag:-.025},le:"Nagyobb leszorítóerő a gyors kanyarokban.",sz:["Első légterelő","Hátsó diffúzor","Karbon szárny","Szélcsatornás csomag"]},
 {id:"suly",nev:"Súlycsökkentés",ar:1.1,h:{mass:-.025,accel:.016,brake:.012,grip:.004},le:"Könnyebb autó: jobban gyorsul, fékez és fordul.",sz:["Csupasz utastér","Karbon ülés","Karbon ajtók, motorháztető","Teljes karbon karosszéria"]}];
const RESZ=Object.fromEntries(RESZEK.map(r=>[r.id,r])),SZINTAR=[4000,10000,22000,45000],OSZTAR={gt3:1,hyper:1.5,formula:1.7};
export const MAXSZINT=SZINTAR.length;

/* Egy osztályon belül is van karaktere az autóknak. A saját három kézzel hangolt, a többié a nevéből adódik. */
const JELLEM=[{nev:"Kiegyensúlyozott",h:{}},{nev:"Kanyarvadász",h:{grip:1.022,downforce:1.05,top:.980}},{nev:"Végsebesség-király",h:{top:1.026,drag:.95,grip:.985}},{nev:"Rajtrakéta",h:{accel:1.045,top:.985,brake:.99}},{nev:"Féktáv-mester",h:{brake:1.05,fekF:1.03,grip:1.008,accel:.975}}];
const SAJATJELL={veltra:0,kupe:1,apexgt:2};
export function jellem(id){if(id in SAJATJELL)return JELLEM[SAJATJELL[id]];let h=7;for(const c of id||"")h=(h*31+c.charCodeAt(0))>>>0;return JELLEM[h%JELLEM.length];}

/* ---------- kozmetika ---------- */
export const SZINEK=[["#0c0d10","Éjfekete"],["#e9ebee","Gyöngyház fehér"],["#8d949e","Ezüst"],["#3b4048","Grafit"],["#c8102e","Versenyvörös"],["#7a0f1c","Bordó"],["#ff6a13","Narancs"],["#ffcf0a","Napsárga"],["#a9f01c","Lime"],["#0d6b34","Versenyzöld"],["#0b8f86","Türkiz"],["#19b5e6","Égkék"],["#1546b8","Királykék"],["#0b1c46","Éjkék"],["#5a24a8","Lila"],["#ff3f8e","Magenta"]];
export const BOLT={
 minta:{nev:"Festésminta",t:[["csapat","Csapat",0],["sima","Egyszínű",0],["nyil","Nyíl",3000],["villam","Villám",4500],["savos","Dupla sáv",3000],["lang","Láng",6000],["digi","Pixel",6000],["sokszog","Kristály",8000],["arany","Arany-fekete",0,"tamogato"]]},
 felulet:{nev:"Fényezés",t:[["gyongy","Gyöngyház",0],["metal","Metál",0],["matt","Matt",0],["szaten","Szatén",3500],["krom","Króm",12000]]},
 felni:{nev:"Felni színe",t:[["","Gyári",0],["#101114","Fekete",2500],["#c9a24a","Arany",3500],["#b8652a","Bronz",2500],["#c8102e","Piros",2500],["#e9ebee","Fehér",2500],["#19b5e6","Kék",3000]]},
 neon:{nev:"Aláfény",t:[["","Nincs",0],["#ff1a10","Piros",4000],["#1e6bff","Kék",4000],["#19ff7a","Zöld",4000],["#a030ff","Lila",4000],["#ffffff","Fehér",4000],["#ffae1a","Arany",6000]]},
 lang:{nev:"Nitró lángja",t:[["","Gyári kék",0],["#ff3b12","Tűzvörös",3000],["#35ff6a","Zöld",3000],["#b13cff","Lila",3000],["#ffd23a","Arany",5000]]}};
export const kozm=(tip,id)=>BOLT[tip].t.find(q=>q[0]===id);
export const ALAP={minta:"csapat",a:"#0c0d10",b:"#c8102e",felulet:"gyongy",felni:"",neon:"",lang:"",szam:27};

/* ---------- szponzorok (kitalált márkák) ---------- */
export const SZPONZOROK=[
 {id:"oktan",nev:"OKTAN+",felt:"Minden célba érésért",szint:1,fizet:r=>900},
 {id:"kavos",nev:"KAVOS",felt:"Dobogós helyezésért",szint:3,fizet:r=>r.pos<=3?2200:0},
 {id:"nordwald",nev:"NORDWALD",felt:"Tiszta futamért, koccanás nélkül",szint:5,fizet:r=>r.tiszta?2600:0},
 {id:"voltric",nev:"VOLTRIC",felt:"Győzelemért",szint:8,fizet:r=>r.pos===1?4500:0},
 {id:"laguna",nev:"LAGUNA",felt:"Hosszú futamért (10 km fölött)",szint:10,fizet:r=>r.km>=10?3800:0}];

/* ---------- napi feladatok ---------- */
const FELADAT=[
 {id:"futam",nev:"Érj célba 3 futamon",cel:3,cr:3500,xp:120,ad:r=>1},{id:"dobogo",nev:"Állj fel a dobogóra",cel:1,cr:3000,xp:120,ad:r=>r.pos<=3?1:0},
 {id:"tiszta",nev:"Fuss le egy versenyt koccanás nélkül",cel:1,cr:3000,xp:120,ad:r=>r.tiszta?1:0},{id:"km",nev:"Vezess 25 kilométert",cel:25,cr:3500,xp:120,ad:r=>r.km},
 {id:"eloz",nev:"Szerezz 12 helyet a rajtokhoz képest",cel:12,cr:3500,xp:120,ad:r=>Math.max(0,r.rajt-r.pos)},{id:"eso",nev:"Érj célba esőben",cel:1,cr:2500,xp:100,ad:r=>r.ido==="rain"?1:0},
 {id:"ej",nev:"Érj célba éjszaka",cel:1,cr:2500,xp:100,ad:r=>r.ido==="night"?1:0},{id:"uj",nev:"Érj célba egy új pályán",cel:1,cr:3000,xp:120,ad:r=>r.uj?1:0},
 {id:"fejl",nev:"Fejlessz egy alkatrészt",cel:1,cr:2000,xp:80,ad:()=>0}];
const FEL=Object.fromEntries(FELADAT.map(f=>[f.id,f]));
export const BELEPO=[1000,1500,2000,2500,3000,4000,8000];

/* ---------- szezonút: ingyenes sor ---------- */
export const SZEZON={nev:"1. szezon — Téli kupa",lepcso:500,dij:[["cr",2000],["cr",2500],["neon","#ff1a10"],["cr",3000],["minta","nyil"],["cr",3500],["felni","#b8652a"],["cr",4000],["lang","#ff3b12"],["cr",6000],["felulet","szaten"],["cr",5000],["neon","#1e6bff"],["cr",6000],["minta","digi"],["cr",7000],["felni","#c9a24a"],["cr",9000],["lang","#ffd23a"],["felulet","krom"]]};
export const dijNev=([t,v])=>t==="cr"?v.toLocaleString("hu-HU")+" CR":BOLT[t].nev+": "+kozm(t,v)[1];

/* ---------- mentés ---------- */
const KULCS="apex-karrier";let menthet=true;
const uj=()=>({v:1,cr:8000,xp:0,futam:0,gyoz:0,dobogo:0,tiszta:0,km:0,kereset:0,palyak:{},autok:{},birt:[],szezon:{xp:0,atvett:0},napi:{nap:"",f:[],belepo:0,sor:0},szponzor:"oktan"});
function olvas(){
  let a=null;try{a=JSON.parse(localStorage.getItem(KULCS)||"null");
    if(!a){a=uj();const r=JSON.parse(localStorage.getItem("apex-career")||"null"); // a régi, kitalált számokról induló számláló: csak a valódi futamok számítanak
      if(r){a.futam=Math.max(0,r.races-128);a.gyoz=Math.max(0,r.wins-36);a.dobogo=Math.max(0,r.podiums-74);a.cr+=Math.min(20,a.futam)*1500;a.xp=a.futam*120;}}
  }catch(e){menthet=!/denied|insecure/i.test(e.message);console.warn("A karrier nem olvasható, új indul:",e.message);a=uj();}
  return Object.assign(uj(),a);
}
export const S=olvas();
const figyelok=[];export const figyel=f=>figyelok.push(f);
/* a felhőből letöltött karrier életbe léptetése */
export function ujraolvas(){const a=olvas();for(const k in S)delete S[k];Object.assign(S,a);for(const f of figyelok)f();}
export function ment(){for(const f of figyelok)f();if(!menthet)return;try{localStorage.setItem(KULCS,JSON.stringify(S));}catch(e){menthet=false;console.warn("A karrier nem menthető:",e.message);}}

/* ---------- szint ---------- */
export const szintXP=n=>400+(n-1)*150; // ennyi kell az n. szintről a következőre
export function szint(xp=S.xp){let n=1;while(xp>=szintXP(n)){xp-=szintXP(n);n++;}return{n,xp,kell:szintXP(n)};}

/* ---------- autó ---------- */
export function auto(id){return S.autok[id]||(S.autok[id]={f:{},k:{}});}
export const festes=id=>{const k={...ALAP,...((S.autok[id]||{}).k||{})};if(!birtok("minta",k.minta))k.minta="csapat";return k;};
export const reszSzint=(id,r)=>((S.autok[id]||{}).f||{})[r]||0;
export function ara(kat,id,r){const n=reszSzint(id,r);return n>=MAXSZINT?null:Math.round(SZINTAR[n]*RESZ[r].ar*(OSZTAR[kat]||1)/100)*100;}
export function hangolt(alap,id,plusz){ // plusz: {rész:1} – előnézet a következő szinttel
  const s={...alap,kopas:1,fekF:1,boost:1},j=jellem(id).h;for(const k in j)s[k]*=j[k];
  const o={};for(const r of RESZEK){const n=reszSzint(id,r.id)+((plusz&&plusz[r.id])||0);for(const k in r.h)o[k]=(o[k]||0)+r.h[k]*n;}
  for(const k in o)s[k]*=1+o[k];s.power=Math.round(s.power);s.mass=Math.round(s.mass);return s;
}
export const index=s=>Math.min(999,Math.round(420*Math.pow(s.accel/9.2*.3+s.top/298*.25+s.grip/1.12*.3+s.brake/17*.06+s.fekF*.04+s.downforce/.95*.05,2)));
export const betu=i=>i<470?"C":i<550?"B":i<650?"A":i<780?"S":"X";
export function fejleszt(kat,id,r){const a=ara(kat,id,r);if(a===null||S.cr<a)return false;S.cr-=a;const q=auto(id);q.f[r]=reszSzint(id,r)+1;feladat("fejl",1);ment();return true;}

/* ---------- vásárlás ---------- */
const kulcs=(t,id)=>t+":"+id;
/* a megvásárolt, szerveren jóváírt dolgok; belépéskor frissül */
export const JOG=new Set((()=>{try{return JSON.parse(localStorage.getItem("rossa-jog"))||[];}catch(e){console.warn("Vásárlások:",e.message);return[];}})());
export function jogotAd(l){JOG.clear();l.forEach(q=>JOG.add(q));localStorage.setItem("rossa-jog",JSON.stringify(l));}
export const birtok=(t,id)=>kozm(t,id)[3]?JOG.has(kozm(t,id)[3]):!kozm(t,id)[2]||S.birt.includes(kulcs(t,id));
export function vesz(t,id){if(birtok(t,id))return true;const a=kozm(t,id)[2];if(S.cr<a)return false;S.cr-=a;S.birt.push(kulcs(t,id));ment();return true;}
export function felszerel(autoId,mi){Object.assign(auto(autoId).k,mi);ment();}

/* ---------- napi ---------- */
export const ma=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");};
export function napi(){
  const n=S.napi,m=ma();if(n.nap===m)return n;
  const tegnap=new Date();tegnap.setDate(tegnap.getDate()-1);const t=tegnap.getFullYear()+"-"+String(tegnap.getMonth()+1).padStart(2,"0")+"-"+String(tegnap.getDate()).padStart(2,"0");
  let h=0;for(const c of m)h=(h*131+c.charCodeAt(0))>>>0;const l=FELADAT.map(f=>f.id),f=[];while(f.length<3){h=(h*1103515245+12345)>>>0;f.push({id:l.splice((h>>>8)%l.length,1)[0],all:0,kesz:false});}
  S.napi={nap:m,f,belepo:0,sor:n.belepo&&n.nap===t?n.sor%BELEPO.length:0};ment();return S.napi;
}
export const feladatAdat=q=>FEL[q.id];
export const belepoAr=()=>BELEPO[napi().sor%BELEPO.length];
export function belepo(){const n=napi();if(n.belepo)return 0;const a=belepoAr();n.belepo=1;n.sor++;S.cr+=a;ment();return a;}
function feladat(id,db){const k=[];for(const q of napi().f)if(!q.kesz&&(q.id===id)&&db>0){q.all=Math.min(FEL[id].cel,q.all+db);if(q.all>=FEL[id].cel-1e-6){q.kesz=true;S.cr+=FEL[id].cr;xpAd(FEL[id].xp);k.push(FEL[id]);}}return k;}
function xpAd(x){S.xp+=x;S.szezon.xp+=x;}

/* ---------- szezon ---------- */
export const szezonSzint=()=>Math.min(SZEZON.dij.length,Math.floor(S.szezon.xp/SZEZON.lepcso));
export function szezonAtvesz(){const l=[];while(S.szezon.atvett<szezonSzint()){const d=SZEZON.dij[S.szezon.atvett++];
  if(d[0]==="cr")S.cr+=d[1];else if(birtok(...d))S.cr+=Math.round(kozm(...d)[2]/2);else S.birt.push(kulcs(...d));l.push(d);}if(l.length)ment();return l;}

/* ---------- futam vége ---------- */
const HELY=[1,.82,.7,.6,.53,.47,.42,.38,.34,.31,.28,.25];
/* r: {pos,rajt,km,ai,ido,tiszta,palya} -> tételes elszámolás */
export function futamVege(r){
  r.uj=!S.palyak[r.palya];const teteles=[],alap=Math.round((2500+r.km*450)*(HELY[r.pos-1]||.25)/10)*10,szorzo=r.ai<.95?.8:r.ai<1?1:r.ai<1.03?1.3:1.7;
  const elott=szint().n;let cr=alap;teteles.push([r.pos+". helyezés, "+r.km.toFixed(1).replace(".",",")+" km",alap]);
  const ad=(n,v)=>{v=Math.round(v/10)*10;if(v){cr+=v;teteles.push([n,v]);}};
  ad("Nehézség",alap*(szorzo-1));if(r.tiszta)ad("Tiszta futam",alap*.15);if(r.uj)ad("Új pálya",1500);
  const sp=SZPONZOROK.find(q=>q.id===S.szponzor);if(sp)ad("Szponzor: "+sp.nev,sp.fizet(r));
  S.cr+=cr;S.kereset+=cr;S.futam++;if(r.pos===1)S.gyoz++;if(r.pos<=3)S.dobogo++;if(r.tiszta)S.tiszta++;S.km+=r.km;S.palyak[r.palya]=(S.palyak[r.palya]||0)+1;
  const xp=Math.round(80+r.km*14+(13-r.pos)*12);xpAd(xp);
  const kesz=[];for(const f of FELADAT)kesz.push(...feladat(f.id,f.ad(r)));
  ment();return{cr,xp,teteles,kesz,szint:szint(),szintlepes:szint().n>elott};
}
