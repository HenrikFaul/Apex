/* TOUR DE TATRAS — környezet: valódi domborzat (assets/tex/tatra*.bin), erdők, a szakaszok fényei.
   2.: tiszta dél, meleg délután, borult szurdok, naplemente. 3.: arany délután, átvonuló zápor, szivárvány, arany völgy, alkony.
   A domborzat, a növényzet és a fényváltás a Dolomitok pálya függvényeire épül (lib/dolomiti*.js). */
import * as THREE from "three";
import {SZ,TS,tengerszint} from "./tatra-palya.js";
import {sm,sav,fbm,U} from "./garda-kozos.js";
import {racs,tervezo,szelvenyezo,terep,rezsu,fenyvaltas} from "./dolomiti.js";
import {felhok} from "./dolomiti-hegyek.js";
import {novenyzet} from "./dolomiti-fak.js";
import {tervez,berendez,tatraJel,tatraModellek} from "./tatra-falu.js";
export {tatraJel,tatraModellek};
const RACS={2:["tatra",{X0:-12800,Z0:-12800,CE:20,W:1153,H:1281}],3:["tatra3",{X0:-12800,Z0:-12800,CE:20,W:1281,H:1281}]};
/* felhőpárák a gerincek előtt: a csúcsok helye a pálya koordinátáiban */
const CSUCS2={havran:[-3700,-2150],zdiarska:[-2650,-1750],lomnicky:[-6300,4300],kezmarsky:[-5500,4000],slavkovsky:[-6000,7600]},PARA2=[["havran",1500,820,5,900,.8],["zdiarska",1500,760,5,880,.75],["kezmarsky",1500,980,5,1000,.8],["lomnicky",1500,1080,5,1000,.75],["slavkovsky",1700,900,4,950,.6]];
const CSUCS3={gerlach:[-460,-3750],slavkovsky:[1600,-3600],lomnicky:[1300,-6900],krivan:[-10200,-3600],rysy:[-3700,-5000]},PARA3=[["gerlach",1600,1050,5,1000,.8],["slavkovsky",1500,900,4,950,.7],["krivan",1700,980,5,1000,.7],["rysy",1600,1000,4,1000,.6]];
/* kilátás a hegyláncra: itt az út jobb, illetve bal oldalán 150 m-ig csak szórványos fák állnak (a rálátás a domborzatból számolva) */
const KILATO=[[[2350,2800],[6150,6480],[7480,7780],[8580,9100],[11520,12950],[13300,13850]],[[5050,5500],[14450,14750],[18500,18700]]];
let VA,VB,HA,HB,hidak=[]; /* a kiválasztott szakasz hídjai */
export async function buildTatra(C){
  const H3=SZ===3;VA=TS.viaduktA;VB=TS.viaduktB;HA=TS.hatar-18;HB=TS.hatar+24;hidak=H3?[[TS.hidA,TS.hidB],[TS.hidC,TS.hidD]]:[[VA,VB],[HA,HB]];
  const R=await racs(...RACS[SZ]);if(!C.el())return;C.stats.dolomiti=C.stats.tatra={};const T=tervezo(C,R);C.T=T;iv=null;
  T.hoh=[600,800,780,1080];T.csucs=720;T.nyar=true;T.vorosfenyo=.05; /* törmelék és hó határa (m a rajt fölött); e magasság fölött sűrűbb a háló */
  T.arany=(x,z)=>-.14+.16*sm(.45,.75,fbm(x*.0021+3,z*.0021))+.30*sm(560,760,T.racs(x,z));
  T.szikla=(s,sg)=>H3?.04+.25*sav(s,TS.hidA-200,TS.hidD+300,200):sav(s,VA-500,VB+420,120)*(sg>0?1:.5)+sav(s,TS.hatar-160,TS.hatar+90,40)*(sg<0?.9:.3)+.06;
  /* hidak: nincs töltés a pálya alatt; a viadukt a völgy felől, a határhíd mindkét oldalt függőleges */
  T.leer=q=>{const s=q*C.segLen;return hidak.some(h=>s>h[0]&&s<h[1]);};
  T.falas=(s,sg)=>H3?hidak.some(h=>s>h[0]&&s<h[1]):s>VA&&s<VB&&sg<0||s>HA&&s<HB;
  if(H3)T.nyitott=s=>hidak.some(h=>s>h[0]&&s<h[1]);
  /* a híd alatti meder és a viadukt völgye: a 20 m-es rács elkenné a peremet */
  T.arok=(x,z,y)=>{const[d,q]=T.ut(x,z);if(q<0||d<6||d>60||!T.leer(q))return y;const s=q*C.segLen,p=C.samples[q],e=C.sides[q],bal=(x-p.x)*e.x+(z-p.z)*e.z<0;if(H3){const h=hidak.find(h=>s>h[0]&&s<h[1]);return y+(Math.min(y,p.y-13*sm(0,34,Math.min(s-h[0],h[1]-s)))-y)*(1-sm(34,58,d));}if(s>TS.viaduktA-1){if(!bal)return y;const h=p.y-9*sm(0,16,Math.min(s-VA,VB-s)+6);return y+(Math.min(y,h)-y)*(1-sm(34,58,d));}return Math.min(y,p.y-4.9+Math.max(0,d-22)*.35);};
  szelvenyezo(C,T);if(C.nap)U.uNap.value.set(C.nap.x,C.nap.y,C.nap.z);C.anims.push(t=>{U.uIdo.value=t;});
  T.tomeg=()=>0;tervez(C,T);await terep(C,T);if(!C.el())return;await rezsu(C,T);if(!C.el())return;
  H3?felhok(C,CSUCS3,PARA3):felhok(C,CSUCS2,PARA2);if(H3)szivarvany(C);await berendez(C,T);if(!C.el())return;if(H3){const sz=T.szabad;T.szabad=(x,z,r)=>{if(!sz(x,z,r))return false;const[d,q]=T.ut(x,z);if(q<0)return true;const s=q*C.segLen,p=C.samples[q],e=C.sides[q],i=(x-p.x)*e.x+(z-p.z)*e.z>0?0:1;return !KILATO[i].some(a=>s>a[0]&&s<a[1])||fbm(x*.31+7,z*.31)>.74;};}
  await novenyzet(C,T);
}
/* szivárvány a nappal szemben: 42 fokos ív, a hegyek mögötte, a közeli fák előtte */
let iv=null;
function szivarvany(C){
  const u={uK:{value:0}},R=2600,g=new THREE.RingGeometry(R*Math.tan(.690),R*Math.tan(.752),96,1,0,Math.PI*2),m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
    vertexShader:"varying float vR;varying float vY;void main(){vR=length(position.xy);vec4 w=modelMatrix*vec4(position,1.);vY=w.y-cameraPosition.y;gl_Position=projectionMatrix*viewMatrix*w;}",
    fragmentShader:`uniform float uK;varying float vR;varying float vY;void main(){float t=(vR/${R.toFixed(1)}-${Math.tan(.690).toFixed(5)})/${(Math.tan(.752)-Math.tan(.690)).toFixed(5)};
      vec3 c=clamp(vec3(smoothstep(.45,.75,t)+.45*(1.-smoothstep(.05,.24,t)),smoothstep(.22,.48,t)*(1.-smoothstep(.62,.84,t)),(1.-smoothstep(.30,.52,t))),0.,1.);
      gl_FragColor=vec4(c*uK*smoothstep(0.,.14,t)*(1.-smoothstep(.86,1.,t))*smoothstep(-60.,260.,vY),1.);}`}));
  m.name="tatra-szivarvany-uj-";m.userData.noMerge=true;m.frustumCulled=false;m.renderOrder=3;m.visible=false;C.G.add(m);iv={m,u,R,kam:C.camera};
}
/* ---------- Kockánkénti állapot ---------- */
/* a szurdok és a vízesés permete: a leghosszabb vizes rész a viadukton */
const zapor=s=>sav(s,TS.zapor-500,TS.hidB+150,900);
export const tatraNed=s=>SZ===3?Math.max(.85*sav(s,TS.zapor-500,TS.hidB+400,800),.45*sav(s,TS.hidB,TS.szivarvany+3200,900)):Math.max(.62*sav(s,VA-420,VB+520,150),.95*(1-sm(35,110,Math.abs(s-TS.vizeses))),.35*(1-sm(14,40,Math.abs(s-TS.hatar))));
export const tatraTapadas=s=>1-.18*tatraNed(s);
const all={s:0,b:0,szem:0,ned:0,hom:22,vissz:0,viz:0,suru:1,feny:1,hang:{viz:0,patak:0,kolomp:0,boleny:0,zapor:0},zapor:0};
const koz=(s,a,R)=>{const d=Math.max(0,1-Math.abs(s-a)/R);return d*d;};
export function tatraHely(s,y,dt,j){
  if(SZ===3)return hely3(s,y,dt,j);
  const{ej,nap,eso,eg}=j,bo=nap?sav(s,VA-1500,VB+900,500):0,alk=sm(VB+1500,TS.lomnica-3600,s);
  const k=fenyvaltas({...j,L:TS.hossz,alk,ton:[.80,.82,.86],ho:1,hoh:[640,1120],hat:430,bo,del:.55*(1-sm(3000,9000,s))},s,dt);
  U.uEj.value=ej?1:0;U.uSut.value=nap?1:0;U.uPara.value=nap?.62*(1-.4*k)+.55*bo:0;U.uKod.value=eso?1:nap?Math.max(.12,.5*bo):0;eg.uPara.value=U.uPara.value*(1-bo);eg.uBor.value=bo;const ek=eso&&eg.uPhotoK.value>.5?1:0;U.uEgK.value=eg.uKodEg.value=ek;if(ek){U.uEg.value=eg.uPhoto.value;U.uEgO.value=eg.uPhotoOff.value;U.uEgT.value.copy(eg.uPhotoTint.value);U.uEgF.value.copy(eg.uFogCol.value);}
  all.s=s;all.ned=tatraNed(s);all.viz=nap?Math.max(all.ned,.30*k):all.ned;all.suru=Math.pow(1-2.25577e-5*tengerszint(y),4.25588);all.hom=22-7*k-2*all.ned;
  all.vissz=.5*sav(s,VA-120,VB+120,60)+.25*sav(s,HA,HB,10);all.feny=1-.10*k;
  const h=all.hang;h.viz=koz(s,TS.vizeses,420);h.patak=koz(s,TS.hatar,260);h.kolomp=Math.max(koz(s,15600,500),koz(s,19200,420));h.boleny=koz(s,TS.boleny,300);h.zapor=all.zapor=0;return all;
}
/* 3. szakasz: arany délután, Smokovecnél zápor, a völgyhidak után kitisztul és szivárvány áll be, a völgyben mély arany fény, a célnál alkony */
function hely3(s,y,dt,j){
  const{ej,nap,eso,eg}=j,za=nap?zapor(s):0,bo=nap?sav(s,TS.smokovec-900,TS.hidB+900,900):0,alk=Math.max(.34*(1-sm(1500,TS.smokovec,s)),.30*sm(TS.szivarvany,TS.erdo,s)+.62*sm(TS.legelo-900,TS.cel-900,s));
  const k=fenyvaltas({...j,L:TS.hossz,alk,ton:[.80,.82,.86],ho:1,hoh:[640,1120],hat:300,bo,vihar:za,del:.35},s,dt);
  U.uEj.value=ej?1:0;U.uSut.value=nap?1:0;U.uPara.value=nap?.60*(1-.3*k)*(1-.85*bo):0;U.uKod.value=eso?1:nap?Math.max(.14,.80*za,.45*bo):0;eg.uPara.value=U.uPara.value*(1-bo);eg.uBor.value=bo+za;const ek=eso&&eg.uPhotoK.value>.5?1:0;U.uEgK.value=eg.uKodEg.value=ek;if(ek){U.uEg.value=eg.uPhoto.value;U.uEgO.value=eg.uPhotoOff.value;U.uEgT.value.copy(eg.uPhotoTint.value);U.uEgF.value.copy(eg.uFogCol.value);}
  all.s=s;all.ned=tatraNed(s);all.viz=nap?Math.max(all.ned,.22*k):all.ned;all.zapor=za;all.suru=Math.pow(1-2.25577e-5*tengerszint(y),4.25588);all.hom=19-6*k-4*za;
  all.vissz=.22*sav(s,TS.hidA,TS.hidB,15)+.22*sav(s,TS.hidC,TS.hidD,15);all.feny=1-.10*k;
  if(iv){const c=(nap?1:0)*sav(s,TS.szivarvany-900,TS.erdo+900,900);iv.u.uK.value=.115*c;iv.m.visible=c>.01;if(c>.01){const n=eg.sunDir.value,h=Math.hypot(n.x,n.z)||1,p=iv.kam.position;iv.m.position.set(p.x-n.x/h*iv.R*.985,p.y-iv.R*.17,p.z-n.z/h*iv.R*.985);iv.m.lookAt(p);}}
  const h=all.hang;h.viz=h.patak=0;h.zapor=za;h.kolomp=Math.max(koz(s,TS.mengusovce-500,600),koz(s,TS.legelo,500));h.boleny=koz(s,TS.boleny,320);return all;
}
