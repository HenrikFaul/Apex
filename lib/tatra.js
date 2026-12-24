/* TOUR DE TATRAS — környezet: valódi domborzat (assets/tex/tatra.bin), erdők, a szakasz fényei: tiszta dél, meleg délután, borult szurdok, naplemente.
   A domborzat, a növényzet és a fényváltás a Dolomitok pálya függvényeire épül (lib/dolomiti*.js). */
import {TS,tengerszint} from "./tatra-palya.js";
import {HIDAK} from "./tatra-adat.js";
import {sm,sav,fbm,U} from "./garda-kozos.js";
import {DU} from "./dolomiti-kozos.js";
import {racs,tervezo,szelvenyezo,terep,rezsu,fenyvaltas} from "./dolomiti.js";
import {felhok} from "./dolomiti-hegyek.js";
import {novenyzet} from "./dolomiti-fak.js";
import {tervez,berendez,tatraJel,tatraModellek} from "./tatra-falu.js";
export {tatraJel,tatraModellek};
const RACS={X0:-12800,Z0:-12800,CE:20,W:1153,H:1281};
/* felhőpárák a gerincek előtt: a csúcsok helye a pálya koordinátáiban */
const CSUCS={havran:[-3700,-2150],zdiarska:[-2650,-1750],lomnicky:[-6300,4300],kezmarsky:[-5500,4000],slavkovsky:[-6000,7600]},PARA=[["havran",1500,820,5,900,.8],["zdiarska",1500,760,5,880,.75],["kezmarsky",1500,980,5,1000,.8],["lomnicky",1500,1080,5,1000,.75],["slavkovsky",1700,900,4,950,.6]];
const VA=TS.viaduktA,VB=TS.viaduktB,HA=TS.hatar-18,HB=TS.hatar+24;
export async function buildTatra(C){
  const R=await racs("tatra",RACS);if(!C.el())return;C.stats.dolomiti=C.stats.tatra={};const T=tervezo(C,R);C.T=T;
  T.hoh=[600,800,780,1080];T.csucs=720;T.vorosfenyo=.05; /* törmelék és hó határa (m a rajt fölött); e magasság fölött sűrűbb a háló */
  T.arany=(x,z)=>-.14+.16*sm(.45,.75,fbm(x*.0021+3,z*.0021))+.30*sm(560,760,T.racs(x,z));
  T.szikla=(s,sg)=>sav(s,VA-500,VB+420,120)*(sg>0?1:.5)+sav(s,TS.hatar-160,TS.hatar+90,40)*(sg<0?.9:.3)+.06;
  /* hidak: nincs töltés a pálya alatt; a viadukt a völgy felől, a határhíd mindkét oldalt függőleges */
  T.leer=q=>{const s=q*C.segLen;return s>VA&&s<VB||s>HA&&s<HB;};
  T.falas=(s,sg)=>s>VA&&s<VB&&sg<0||s>HA&&s<HB;
  /* a híd alatti meder és a viadukt völgye: a 20 m-es rács elkenné a peremet */
  T.arok=(x,z,y)=>{const[d,q]=T.ut(x,z);if(q<0||d<6||d>60||!T.leer(q))return y;const s=q*C.segLen,p=C.samples[q],e=C.sides[q],bal=(x-p.x)*e.x+(z-p.z)*e.z<0;if(s>TS.viaduktA-1){if(!bal)return y;const h=p.y-9*sm(0,16,Math.min(s-VA,VB-s)+6);return y+(Math.min(y,h)-y)*(1-sm(34,58,d));}return Math.min(y,p.y-4.9+Math.max(0,d-22)*.35);};
  szelvenyezo(C,T);if(C.nap)U.uNap.value.set(C.nap.x,C.nap.y,C.nap.z);C.anims.push(t=>{U.uIdo.value=t;});
  T.tomeg=()=>0;tervez(C,T);await terep(C,T);if(!C.el())return;await rezsu(C,T);if(!C.el())return;
  felhok(C,CSUCS,PARA);await berendez(C,T);if(!C.el())return;await novenyzet(C,T);
}
/* ---------- Kockánkénti állapot ---------- */
/* a szurdok és a vízesés permete: a leghosszabb vizes rész a viadukton */
export const tatraNed=s=>Math.max(.62*sav(s,VA-420,VB+520,150),.95*(1-sm(35,110,Math.abs(s-TS.vizeses))),.35*(1-sm(14,40,Math.abs(s-TS.hatar))));
export const tatraTapadas=s=>1-.18*tatraNed(s);
const all={s:0,b:0,szem:0,ned:0,hom:22,vissz:0,viz:0,suru:1,feny:1,hang:{viz:0,patak:0,kolomp:0,boleny:0}};
const koz=(s,a,R)=>{const d=Math.max(0,1-Math.abs(s-a)/R);return d*d;};
export function tatraHely(s,y,dt,j){
  const{ej,nap,eso,eg}=j,bo=nap?sav(s,VA-1500,VB+900,500):0,alk=sm(VB+1500,TS.lomnica-3600,s);
  const k=fenyvaltas({...j,L:TS.hossz,alk,ton:[.80,.82,.86],ho:1,hoh:[640,1120],hat:430,bo,del:.55*(1-sm(3000,9000,s))},s,dt);
  U.uEj.value=ej?1:0;U.uSut.value=nap?1:0;U.uPara.value=nap?.62*(1-.4*k)+.55*bo:0;U.uKod.value=eso?1:nap?Math.max(.12,.5*bo):0;eg.uPara.value=U.uPara.value*(1-bo);eg.uBor.value=bo;const ek=eso&&eg.uPhotoK.value>.5?1:0;U.uEgK.value=eg.uKodEg.value=ek;if(ek){U.uEg.value=eg.uPhoto.value;U.uEgO.value=eg.uPhotoOff.value;U.uEgT.value.copy(eg.uPhotoTint.value);U.uEgF.value.copy(eg.uFogCol.value);}
  all.s=s;all.ned=tatraNed(s);all.viz=nap?Math.max(all.ned,.30*k):all.ned;all.suru=Math.pow(1-2.25577e-5*tengerszint(y),4.25588);all.hom=22-7*k-2*all.ned;
  all.vissz=.5*sav(s,VA-120,VB+120,60)+.25*sav(s,HA,HB,10);all.feny=1-.10*k;
  const h=all.hang;h.viz=koz(s,TS.vizeses,420);h.patak=koz(s,TS.hatar,260);h.kolomp=Math.max(koz(s,15600,500),koz(s,19200,420));h.boleny=koz(s,TS.boleny,300);return all;
}
