/* TOUR DE TATRAS — környezet: valódi domborzat (assets/tex/tatra*.bin), erdők, a szakaszok fényei.
   1.: aranyló reggel, völgyi köd, tiszta délelőtt.    2.: tiszta dél, meleg délután, borult szurdok, naplemente. 3.: arany délután, átvonuló zápor, szivárvány, arany völgy, alkony. 4.: szemből sütő késő délutáni nap, alagút, izzó Kriváň, vörös, majd bíbor alkony.
   A domborzat, a növényzet és a fényváltás a Dolomitok pálya függvényeire épül (lib/dolomiti*.js). */
import * as THREE from "three";
import {SZ,TS,EL,EGY,tengerszint} from "./tatra-palya.js";
import {sm,sav,fbm,U} from "./garda-kozos.js";
import {racs,racsKi,tervezo,szelvenyezo,terep,rezsu,fenyvaltas} from "./dolomiti.js";
import {felhok} from "./dolomiti-hegyek.js";
import {novenyzet} from "./dolomiti-fak.js";
import {tervez,berendez,tatraJel,tatraModellek} from "./tatra-falu.js";
import {bent,alagutFeny,mozdonyKozel,napkorong} from "./tatra-lipto.js";
import {alagutEg} from "./garda-galeria.js";
export {tatraJel,tatraModellek};
export const tatraRacsKi=n=>racsKi(RACS[n][0]);
const RACS={1:["tatra1",{X0:-12800,Z0:-12800,CE:20,W:1281,H:1401}],2:["tatra",{X0:-12800,Z0:-12800,CE:20,W:1153,H:1281}],3:["tatra3",{X0:-12800,Z0:-12800,CE:20,W:1281,H:1281}],4:["tatra4",{X0:-16640,Z0:-12800,CE:20,W:1665,H:1281}]};
/* felhőpárák a gerincek előtt: a csúcsok helye a pálya koordinátáiban */
const CSUCS2={havran:[-3700,-2150],zdiarska:[-2650,-1750],lomnicky:[-6300,4300],kezmarsky:[-5500,4000],slavkovsky:[-6000,7600]},PARA2=[["havran",1500,820,5,900,.8],["zdiarska",1500,760,5,880,.75],["kezmarsky",1500,980,5,1000,.8],["lomnicky",1500,1080,5,1000,.75],["slavkovsky",1700,900,4,950,.6]];
const CSUCS3={gerlach:[-460,-3750],slavkovsky:[1600,-3600],lomnicky:[1300,-6900],krivan:[-10200,-3600],rysy:[-3700,-5000]},PARA3=[["gerlach",1600,1050,5,1000,.8],["slavkovsky",1500,900,4,950,.7],["krivan",1700,980,5,1000,.7],["rysy",1600,1000,4,1000,.6]];
const CSUCS1={giewont:[-9000,1600],swinica:[-3200,5300],havran:[9000,2050],lomnicky:[6400,8500],gerlach:[4640,11650],olcza:[-4950,-6850],koz:[-7300,-6900],poronin:[-3300,-8300]},PARA1=[["giewont",1700,900,5,1000,.7],["swinica",1700,1000,5,1100,.7],["havran",1500,820,5,950,.75],["lomnicky",1600,1120,4,1000,.7],["gerlach",1700,1080,4,1100,.65],["olcza",380,-118,5,430,.85],["koz",420,-105,5,460,.8],["poronin",420,-120,5,430,.7]];
const CSUCS4={krivan:[3911,-2017],krivan2:[1060,-4150],baranec:[-14957,-3263],bystra:[-8459,-3842],rohace:[-11129,-3797],nyugat:[-14155,-2284],rackova:[-7035,-4154]},PARA4=[["krivan",1700,1120,5,1050,.75],["krivan2",1600,900,4,950,.6],["bystra",1700,900,5,1000,.75],["rohace",1700,860,5,1000,.7],["baranec",1700,930,5,1000,.7],["rackova",1500,820,4,900,.6]];
/* kilátás a hegyláncra: itt az út jobb, illetve bal oldalán 150 m-ig csak szórványos fák állnak (a rálátás a domborzatból számolva) */
const KILATO1=[[[8200,8380],[12900,14950],[15400,15750],[17000,17500],[22250,22750],[22980,24950],[25000,25650],[25900,26400]],[[16950,17550],[20480,20900],[25920,26080]]],KILATO4=[[[440,2250],[5950,6650],[7800,8560],[12000,12250],[28350,28550],[29750,31050],[35500,36600],[41400,41900]],[[10650,11600],[12000,12250],[30850,36450],[36550,39900],[40050,41900]]],KILATO=[[[2350,2800],[6150,6480],[7480,7780],[8580,9100],[11520,12950],[13300,13850]],[[5050,5500],[14450,14750],[18500,18700]]];
let VA,VB,HA,HB,hidak=[],hidSz=0; /* a kiválasztott szakasz hídjai */
function hidBe(){if(hidSz===SZ)return;hidSz=SZ;VA=TS.viaduktA;VB=TS.viaduktB;HA=TS.hatar-18;HB=TS.hatar+24;hidak=SZ===4?TS.hidak:SZ===1?[[TS.hidA,TS.hidB],[TS.hidC,TS.hidD],[TS.hidE,TS.hidF]]:SZ===3?[[TS.hidA,TS.hidB],[TS.hidC,TS.hidD]]:[[VA,VB],[HA,HB]];}
/* a csúcsok és a párák a teljes túra közös rendszerében */
const parak=(C,H,P)=>{const h={};for(const n in H)h[n]=[H[n][0]+EL[0],H[n][1]+EL[2]];felhok(C,h,P.map(p=>[p[0],p[1],p[2]+EL[1],...p.slice(3)]));};
/* C.be: menet közben, a háttérben épülő szakasznál minden várakozás után ez teszi vissza az épülő szakasz adatait */
export async function buildTatra(C){
  const H1=SZ===1,H3=SZ===3,[nev,RG]=RACS[SZ],alap=await racs(nev,RG,C.szunet);if(!C.el())return;if(C.be)C.be();hidBe();
  const DY=EL[1],R={...alap,X0:RG.X0+EL[0],Z0:RG.Z0+EL[2],dy:DY},ujra=C.szunet;C.szunet=async()=>{await ujra();hidBe();};C.stats.dolomiti=C.stats.tatra={};const T=tervezo(C,R);C.T=T;if(H3)iv=null;
  if(H1&&!EGY)suru0=null;T.hoh=(SZ===4?[540,760,700,980]:H1?[520,720,600,880]:[600,800,780,1080]).map(h=>h+DY);T.csucs=720+DY;T.nyar=true;T.vorosfenyo=.05; /* törmelék és hó határa (m a rajt fölött); e magasság fölött sűrűbb a háló */
  T.arany=(x,z)=>(SZ===4?.10+.30*sm(.38,.70,fbm(x*.0034+11,z*.0034)):-.14)+.16*sm(.45,.75,fbm(x*.0021+3,z*.0021))+.30*sm(560+DY,760+DY,T.racs(x,z));
  T.szikla=(s,sg)=>H1?.05+.5*sav(s,TS.medve-90,TS.medve+130,40)*(sg>0?1:.3):SZ===4?.05+.35*sav(s,TS.alagutA-160,TS.alagutB+160,80):H3?.04+.25*sav(s,TS.hidA-200,TS.hidD+300,200):sav(s,VA-500,VB+420,120)*(sg>0?1:.5)+sav(s,TS.hatar-160,TS.hatar+90,40)*(sg<0?.9:.3)+.06;
  /* hidak: nincs töltés a pálya alatt; a viadukt a völgy felől, a határhíd mindkét oldalt függőleges */
  T.leer=q=>{const s=q*C.segLen;return hidak.some(h=>s>h[0]&&s<h[1]);};
  T.falas=(s,sg)=>SZ!==2?hidak.some(h=>s>h[0]&&s<h[1]):s>VA&&s<VB&&sg<0||s>HA&&s<HB;
  if(SZ!==2)T.nyitott=s=>hidak.some(h=>s>h[0]&&s<h[1])||SZ===4&&s>TS.alagutA+1&&s<TS.alagutB-1;
  /* a híd alatti meder és a viadukt völgye: a 20 m-es rács elkenné a peremet */
  T.arok=(x,z,y)=>{const[d,q]=T.ut(x,z);if(q<0||d<6||d>60||!T.leer(q))return y;const s=q*C.segLen,p=C.samples[q],e=C.sides[q],bal=(x-p.x)*e.x+(z-p.z)*e.z<0;if(H1){/* a poronini felüljáró alatt az alsó út már kivágta a helyét, ott csak keveset süllyed */const h=hidak.find(h=>s>h[0]&&s<h[1]);if(!h)return y;return y+(Math.min(y,p.y-(h===hidak[0]?5.2:8.5)*sm(0,26,Math.min(s-h[0],h[1]-s)))-y)*(1-sm(30,56,d));}if(SZ===4){/* a völgy valódi; csak ott mélyül, ahol a 20 m-es rács a híd alá érne */const h=hidak.find(h=>s>h[0]&&s<h[1]);return h?y+(Math.min(y,p.y-Math.min(6.5,h[2])*sm(0,18,Math.min(s-h[0],h[1]-s)))-y)*(1-sm(30,56,d)):y;}if(H3){const h=hidak.find(h=>s>h[0]&&s<h[1]);return y+(Math.min(y,p.y-13*sm(0,34,Math.min(s-h[0],h[1]-s)))-y)*(1-sm(34,58,d));}if(s>TS.viaduktA-1){if(!bal)return y;const h=p.y-9*sm(0,16,Math.min(s-VA,VB-s)+6);return y+(Math.min(y,h)-y)*(1-sm(34,58,d));}return Math.min(y,p.y-4.9+Math.max(0,d-22)*.35);};
  szelvenyezo(C,T);if(C.nap&&!C.hatter)U.uNap.value.set(C.nap.x,C.nap.y,C.nap.z);C.anims.push(t=>{U.uIdo.value=t;});
  T.tomeg=()=>0;await tervez(C,T);if(!C.el())return;await terep(C,T);if(!C.el())return;await rezsu(C,T);if(!C.el())return;
  SZ===4?parak(C,CSUCS4,PARA4):H1?parak(C,CSUCS1,PARA1):H3?parak(C,CSUCS3,PARA3):parak(C,CSUCS2,PARA2);if(H3)szivarvany(C);if(SZ===4){korong=napkorong(C);const sz=T.szabad;T.szabad=(x,z,r)=>{const[d,q]=T.ut(x,z);if(q>=0&&d<34){const s=q*C.segLen;if(s>TS.alagutA-6&&s<TS.alagutB+6)return false;}return sz(x,z,r);};}await berendez(C,T);if(!C.el())return;/* a szakaszkapuk körül tisztás: a váltásnál semmi közeli nem cserélődik */if(C.hatar){const sz=T.szabad;T.szabad=(x,z,r)=>{const[d,q]=T.ut(x,z);return !(q>=0&&d<75&&C.hatar.some(h=>Math.abs(q*C.segLen-h)<170))&&sz(x,z,r);};}if(SZ!==2){const sz=T.szabad,KI=SZ===4?KILATO4:H1?KILATO1:KILATO;T.szabad=(x,z,r)=>{if(!sz(x,z,r))return false;const[d,q]=T.ut(x,z);if(q<0)return true;const s=q*C.segLen,p=C.samples[q],e=C.sides[q],i=(x-p.x)*e.x+(z-p.z)*e.z>0?0:1;return !KI[i].some(a=>s>a[0]&&s<a[1])||fbm(x*.31+7,z*.31)>.74;};}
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
const nedv=s=>SZ===4?.30*sav(s,TS.vychodna-300,TS.vychodna+900,300):SZ===1?Math.max(.42*sav(s,TS.olcza-350,TS.gyalog+500,400),.14*sav(s,0,TS.poronin-600,700)):SZ===3?Math.max(.85*sav(s,TS.zapor-500,TS.hidB+400,800),.45*sav(s,TS.hidB,TS.szivarvany+3200,900)):Math.max(.62*sav(s,VA-420,VB+520,150),.95*(1-sm(35,110,Math.abs(s-TS.vizeses))),.35*(1-sm(14,40,Math.abs(s-TS.hatar))));
export const tatraNed=s=>{hidBe();return nedv(s);};
export const tatraTapadas=s=>1-.18*tatraNed(s);
const all={s:0,b:0,szem:0,ned:0,hom:22,vissz:0,viz:0,suru:1,feny:1,hang:{viz:0,patak:0,kolomp:0,boleny:0,zapor:0,mozdony:0},zapor:0};
const koz=(s,a,R)=>{const d=Math.max(0,1-Math.abs(s-a)/R);return d*d;};
/* A köd sűrűsége: k a szakasz saját szorzója az időjárás alapsűrűségéhez; j.kapu (0..1): a szakaszkapu ködfoltja, ott 100 m-re csökken a látótáv */
let suru0=null,szorzo=1;
const suruseg=(f,kapu)=>{if(!f)return;if(!suru0||f.density!==suru0.ki)suru0={be:f.density,ki:0};f.density=suru0.ki=suru0.be*szorzo+(Math.max(.0105,suru0.be*szorzo)-suru0.be*szorzo)*kapu*kapu;};
export function tatraHely(s,y,dt,j){
  hidBe();all.hang.mozdony=0;szorzo=1;j.dy=EL[1];const kapu=j.kapu=j.kapu||0;(SZ===1?hely1:SZ===4?hely4:SZ===3?hely3:hely2)(s,y,dt,j);
  if(SZ===1||EGY)suruseg(j.scene.fog,kapu);if(kapu&&j.nap){U.uPara.value*=1-kapu;U.uKod.value*=1-kapu;j.eg.uPara.value*=1-kapu;j.eg.uBor.value=Math.max(j.eg.uBor.value,kapu);j.eg.uKodEg.value=Math.max(j.eg.uKodEg.value,kapu);}
  return all;
}
/* 2. szakasz: tiszta dél, meleg délután, borult szurdok, naplemente (a teljes túrán a nap még magasabban marad) */
function hely2(s,y,dt,j){
  const{ej,nap,eso,eg}=j,bo=nap?Math.max(j.kapu,sav(s,VA-1500,VB+900,500)):0,alk=(EGY?.34:1)*sm(VB+1500,TS.lomnica-3600,s);
  const k=fenyvaltas({...j,L:TS.hossz,alk,ton:[.80,.82,.86],ho:1,hoh:[640,1120],hat:430,bo,del:.55*(1-sm(3000,9000,s))},s,dt);
  U.uEj.value=ej?1:0;U.uSut.value=nap?1:0;U.uPara.value=nap?.62*(1-.4*k)+.55*bo:0;U.uKod.value=eso?1:nap?Math.max(.12,.5*bo):0;eg.uPara.value=U.uPara.value*(1-bo);eg.uBor.value=bo;const ek=eso&&eg.uPhotoK.value>.5?1:0;U.uEgK.value=eg.uKodEg.value=ek;if(ek){U.uEg.value=eg.uPhoto.value;U.uEgO.value=eg.uPhotoOff.value;U.uEgT.value.copy(eg.uPhotoTint.value);U.uEgF.value.copy(eg.uFogCol.value);}
  all.s=s;all.ned=tatraNed(s);all.viz=nap?Math.max(all.ned,.30*k):all.ned;all.suru=Math.pow(1-2.25577e-5*tengerszint(y),4.25588);all.hom=22-7*k-2*all.ned;
  all.vissz=.5*sav(s,VA-120,VB+120,60)+.25*sav(s,HA,HB,10);all.feny=1-.10*k;
  const h=all.hang;h.viz=koz(s,TS.vizeses,420);h.patak=koz(s,TS.hatar,260);h.kolomp=Math.max(koz(s,15600,500),koz(s,19200,420));h.boleny=koz(s,TS.boleny,300);h.zapor=all.zapor=0;return all;
}
/* 1. szakasz: aranyló reggel Zakopanéban, völgyi köd Olczánál, Poronintól tiszta délelőtt, Jurgównál fehér déli fény */
const KODSZ=new THREE.Color(.86,.72,.57);
function hely1(s,y,dt,j){
  const{ej,nap,eso,eg}=j,kod=nap?Math.max(.30*(1-sm(400,2600,s)),sav(s,TS.olcza-900,TS.gyalog+900,1100)):0,alk=.44*(1-sm(900,4400,s))+.10*(1-sm(5200,7400,s)),bo=nap?Math.max(j.kapu,.30*kod):0;
  fenyvaltas({...j,L:TS.hossz,alk,ton:[.80,.82,.86],ho:1,hoh:[430,860],hat:-400,bo,del:.42*sm(6800,12000,s)},s,dt);
  /* a köd a völgyben sűrűsödik; a szorzó az időjárás alapsűrűségére kerül */
  const f=j.scene.fog;szorzo=(1+15*kod*kod)*(1-.68*sm(7600,10500,s));if(f){f.color.lerp(KODSZ,.6*kod);eg.uFogCol.value.lerp(KODSZ,.6*kod);}
  U.uEj.value=ej?1:0;U.uSut.value=nap?1:0;U.uPara.value=nap?.54-.16*sm(7600,10500,s):0;U.uKod.value=eso?1:nap?.10+.25*kod:0;eg.uPara.value=Math.max(U.uPara.value,.95*kod);eg.uBor.value=.40*kod;const ek=eso&&eg.uPhotoK.value>.5?1:0;U.uEgK.value=eg.uKodEg.value=ek;if(ek){U.uEg.value=eg.uPhoto.value;U.uEgO.value=eg.uPhotoOff.value;U.uEgT.value.copy(eg.uPhotoTint.value);U.uEgF.value.copy(eg.uFogCol.value);}
  all.s=s;all.ned=tatraNed(s);all.viz=nap?all.ned:all.ned;all.zapor=0;all.suru=Math.pow(1-2.25577e-5*tengerszint(y),4.25588);all.hom=9+11*sm(3000,16000,s);
  all.vissz=.35*sav(s,TS.alul-22,TS.alul+22,8)+.15*hidak.reduce((q,h)=>Math.max(q,sav(s,h[0],h[1],12)),0);all.feny=1-.06*kod;
  const h=all.hang;h.viz=h.zapor=0;h.patak=Math.max(...hidak.map(q=>koz(s,(q[0]+q[1])/2,200)));h.kolomp=Math.max(koz(s,TS.ret,520),koz(s,3000,350),.7*koz(s,14340,300));h.boleny=Math.max(koz(s,TS.boleny,320),koz(s,14260,260),koz(s,TS.boleny2,320));return all;
}
/* 3. szakasz: arany délután, Smokovecnél zápor, a völgyhidak után kitisztul és szivárvány áll be, a völgyben mély arany fény, a célnál alkony */
function hely3(s,y,dt,j){
  const{ej,nap,eso,eg}=j,za=nap?zapor(s):0,bo=nap?Math.max(j.kapu,sav(s,TS.smokovec-900,TS.hidB+900,900)):0,alk=Math.max(.34*(1-sm(1500,TS.smokovec,s)),.30*sm(TS.szivarvany,TS.erdo,s)+(EGY?.20:.62)*sm(TS.legelo-900,TS.cel-900,s));
  const k=fenyvaltas({...j,L:TS.hossz,alk,ton:[.80,.82,.86],ho:1,hoh:[640,1120],hat:300,bo,vihar:za,del:.35},s,dt);
  U.uEj.value=ej?1:0;U.uSut.value=nap?1:0;U.uPara.value=nap?.60*(1-.3*k)*(1-.85*bo):0;U.uKod.value=eso?1:nap?Math.max(.14,.80*za,.45*bo):0;eg.uPara.value=U.uPara.value*(1-bo);eg.uBor.value=bo+za;const ek=eso&&eg.uPhotoK.value>.5?1:0;U.uEgK.value=eg.uKodEg.value=ek;if(ek){U.uEg.value=eg.uPhoto.value;U.uEgO.value=eg.uPhotoOff.value;U.uEgT.value.copy(eg.uPhotoTint.value);U.uEgF.value.copy(eg.uFogCol.value);}
  all.s=s;all.ned=tatraNed(s);all.viz=nap?Math.max(all.ned,.22*k):all.ned;all.zapor=za;all.suru=Math.pow(1-2.25577e-5*tengerszint(y),4.25588);all.hom=19-6*k-4*za;
  all.vissz=.22*sav(s,TS.hidA,TS.hidB,15)+.22*sav(s,TS.hidC,TS.hidD,15);all.feny=1-.10*k;
  if(iv){const c=(nap?1:0)*sav(s,TS.szivarvany-900,TS.erdo+900,900);iv.u.uK.value=.115*c;iv.m.visible=c>.01;if(c>.01){const n=eg.sunDir.value,h=Math.hypot(n.x,n.z)||1,p=iv.kam.position;iv.m.position.set(p.x-n.x/h*iv.R*.985,p.y-iv.R*.17,p.z-n.z/h*iv.R*.985);iv.m.lookAt(p);}}
  const h=all.hang;h.viz=h.patak=0;h.zapor=za;h.kolomp=Math.max(koz(s,TS.mengusovce-500,600),koz(s,TS.legelo,500));h.boleny=koz(s,TS.boleny,320);return all;
}
/* 4. szakasz: szemből sütő késő délutáni nap, az alagútban nátriumfény, Liptótól mélyülő arany, Pribylinánál a völgy árnyékban, a Kriváň izzik; a végén bíbor */
let szem=0,korong=null;
function hely4(s,y,dt,j){
  const{ej,nap,eso,eg}=j,b=bent(s),bo=nap?j.kapu:0,alk=.50+.24*sm(4500,TS.vazec-1500,s)+.02*sm(TS.vychodna,TS.hradok,s)+.08*sm(TS.hradok+1500,TS.pribylina+600,s)+.16*sm(TS.pribylina+1200,TS.utolso+700,s),lila=sm(TS.utolso-900,TS.cel-700,s);
  const k=fenyvaltas({...j,L:TS.hossz,alk,ton:[.82,.83,.85],ho:1,hoh:[560,960],hat:-420+780*sm(TS.peter-1500,TS.pribylina+900,s),bo,del:0,lila,arany:(1-bo)*(1-sm(TS.hradok,TS.peter+1500,s)),bent:b,bentEg:alagutEg},s,dt);
  szem+=(b-szem)*(1-Math.exp(-dt*(b>szem?2.6:1.5)));alagutFeny(ej?0:b);if(korong)korong(eg.sunDir.value,nap?(1-b)*(1-bo)*(1-sm(.80,.95,k))*.9:0,sm(9000,TS.pribylina-1500,s));
  U.uEj.value=ej?1:0;U.uSut.value=nap?1:0;U.uPara.value=nap?.52*(1-.25*k):0;U.uKod.value=eso?1:nap?.12:0;eg.uPara.value=U.uPara.value*(1-b);eg.uBor.value=0;const ek=eso&&eg.uPhotoK.value>.5?1:0;U.uEgK.value=eg.uKodEg.value=ek;if(ek){U.uEg.value=eg.uPhoto.value;U.uEgO.value=eg.uPhotoOff.value;U.uEgT.value.copy(eg.uPhotoTint.value);U.uEgF.value.copy(eg.uFogCol.value);}
  all.s=s;all.ned=tatraNed(s);all.viz=nap?Math.max(all.ned,.26*k,.85*sm(TS.cel-420,TS.cel-160,s)):all.ned;all.zapor=0;all.suru=Math.pow(1-2.25577e-5*tengerszint(y),4.25588);all.hom=21-9*k;
  all.vissz=Math.max(b,.18*hidak.reduce((q,h)=>Math.max(q,sav(s,h[0],h[1],15)),0));all.feny=(1-.08*k-(nap?.10*(1-sm(TS.hradok,TS.peter+1500,s)):0))*(1+.38*szem);
  const h=all.hang;h.viz=h.zapor=0;h.patak=Math.max(koz(s,TS.hybe+280,420),koz(s,TS.hradok+260,420),koz(s,TS.cel-1750,200));h.kolomp=Math.max(koz(s,900,420),koz(s,TS.vazec,600),koz(s,TS.hybe+800,420),koz(s,34700,420));h.boleny=Math.max(koz(s,TS.boleny,380),koz(s,TS.boleny2,320));h.mozdony=mozdonyKozel(s);return all;
}
