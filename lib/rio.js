/* GRANDE PRÊMIO DO RIO — Circuito Carioca: 73 km valódi riói utakon. A domborzat az assets/tex/rio.bin (Copernicus), a házak a rio-haz.bin (Overture Maps / OpenStreetMap).
   Egy kör egy nap: tiszta reggel Copacabanán, déli hőség a strandokon, párás esőerdő, aranyló Megváltó, naplemente a belvárosban, éjszaka a szambastadionban, narancslila hajnal a befutónál. */
import * as THREE from "three";
import {RS} from "./rio-palya.js";
import {sm,sav,fbm,U} from "./garda-kozos.js";
import {DU} from "./dolomiti-kozos.js";
import {racs,tervezo,szelvenyezo,terep,rezsu,fenyvaltas} from "./dolomiti.js";
import {felhok} from "./dolomiti-hegyek.js";
import {alagutEg} from "./garda-galeria.js";
import {zonak,ejIdo,alag,hid,felul,L,EST} from "./rio-kozos.js";
import {vizek,VU} from "./rio-viz.js";
import {bent,alagutFeny,talajmunka,alagutak,hidak,utkepzes} from "./rio-ut.js";
import {hazak,epitHazak,fenyek,fenyKesz,tuzijatek,tuzijatekEro,villanas,varosVege} from "./rio-varos.js";
import {novenyek} from "./rio-fak.js";
import {tervez,berendez,csucsok,hazKi,rioJel,RIO_MODELLEK,HE} from "./rio-falu.js";
import {legkor,legkorAll,karneval,hangulatEg} from "./rio-legkor.js";
export {rioJel,RIO_MODELLEK};
const CSUCS={corcovado:[2380,220],gavea:[-5040,5400],cukor:[8150,-45],tijuca:[-4200,-600]},PARA=[["corcovado",900,520,4,620,.5],["gavea",900,610,5,680,.6],["cukor",420,300,2,360,.4],["tijuca",1500,640,5,900,.5]];
export async function buildRio(C){
  varosVege();const R=await racs("rio",{X0:-7800,Z0:-7000,CE:20,W:861,H:781},C.szunet);if(!C.el())return;C.stats.dolomiti=C.stats.rio={};csucsok(R);const T=tervezo(C,R);C.T=T;
  T.hoh=[5000,5100,5200,5300];T.csucs=150;T.nyar=true;T.fakszin=[.52,.86,.40];T.arany=(x,z)=>.05+.12*fbm(x*.004,z*.004);T.tomeg=()=>0;
  T.szikla=(s,sg)=>.95*sav(s,RS.niemeyer-600,RS.vidigal+1900,150)+1.2*sav(s,14300,18900,200)+.45*sav(s,RS.castorina,RS.vista+600,300)+.35*sav(s,RS.boavista,50000,400)+.05;
  T.mer=q=>{const s=q*C.segLen;return .70+.6*sav(s,RS.niemeyer-300,RS.vidigal+1500,100)+.3*sav(s,30500,50500,300);};
  zonak(C,T);talajmunka(C,T);
  /* csupasz gránit: a nagy sziklatornyok és a Joá, Niemeyer bevágásai */
  T.kopar=(x,z)=>{let k=0;for(const[a,b,r,h]of[[HE.cukor[0],HE.cukor[1],290,60],[HE.urca[0],HE.urca[1],170,95],[-740,4600,250,235],[HE.krisztus[0],HE.krisztus[1],210,560],[-5040,5400,560,590]]){const d=Math.hypot(x-a,z-b);if(d<r)k=Math.max(k,(1-sm(r*.8,r,d))*sm(h-25,h+35,T.racs(x,z)+45*(fbm(x*.02,z*.02)-.5)));}
    if(k<1){const[d,q]=T.ut(x,z);if(q>=0&&d>7&&d<44){const s=q*C.segLen;if(s>8800&&s<18900&&T.szikla(s,1)>.85)k=Math.max(k,(1-sm(26,44,d))*sm(.38,.60,fbm(x*.05+3,z*.05)+.12));}}return k;};if(C.nap)U.uNap.value.set(C.nap.x,C.nap.y,C.nap.z);C.anims.push(t=>{U.uIdo.value=t;});
  szelvenyezo(C,T);const elt=T.elt;T.elt=(s,sg,j,v)=>{const k=Math.max(T.part(s,sg)?1:0,sm(50,90,T.vaz(s,sg)));if(k<=0||T.nyitott(s))return elt(s,sg,j,v);if(k>=1)return[-.10,0,0];const e=elt(s,sg,j,v);return[e[0]*(1-k)-.10*k,e[1]*(1-k),e[2]*(1-k)];};
  T.szabad=(x,z,r)=>T.szabadO(x,z,r)&&!T.viz(x,z);tervez(C,T);utkepzes(C,T);await hazak(C,T,hazKi(C,T));if(!C.el())return;
  await terep(C,T);if(!C.el())return;await rezsu(C,T);if(!C.el())return;felhok(C,CSUCS,PARA);await vizek(C,T);if(!C.el())return;
  alagutak(C,T);hidak(C,T);await C.szunet();if(!C.el())return;await berendez(C,T);if(!C.el())return;await epitHazak(C,T);if(!C.el())return;await novenyek(C,T);if(!C.el())return;
  fenyek(C,T);T.stadfeny();fenyKesz(C,T);tuzijatek(C,T);legkor(C,T);
}
/* ---------- Kockánkénti állapot ---------- */
/* nedves út: 48% a Tijuca ködében, zápor utáni tükörfényes aszfalt a szambastadionban, harmatos hajnal a befutónál */
export const rioNed=s=>Math.max(.24*sav(s,RS.castorina-800,51000,900),.80*sav(s,RS.boavista-1500,RS.cascatinha+1600,700),.72*sav(s,RS.vargas-500,RS.apoteose+250,250),.34*sm(L-1200,L-500,s));
/* a parton a kihordott homok, az erdőben a moha és a nedvesség viszi a tapadást; az alagutak szárazak */
const homokos=s=>Math.max(sav(s,-200,RS.leme+300,150),sav(s,5100,RS.leblon+500,150),sav(s,RS.conrado-700,RS.conrado+500,150),.6*sm(L-700,L-350,s));
export const rioTapadas=s=>1-(alag(s)?0:.20*rioNed(s)+.045*homokos(s));
const HO=[[0,31],[2500,36],[5400,44],[RS.leblon,46],[RS.vidigal,41],[RS.conrado,42],[18900,38],[27300,34],[RS.vista,28],[RS.cascatinha,25],[RS.paineiras,26],[RS.teresa,29],[RS.lapa,33],[RS.maua,31],[RS.sapucai,27],[RS.flamengo,25],[L-600,25],[L,26]];
const hofok=s=>{let i=0;while(i<HO.length-2&&s>HO[i+1][0])i++;const[a,x]=HO[i],[b,y]=HO[i+1];return x+(y-x)*sm(a,b,s);};
/* a nap valódi égtájak szerint jár: keleten kel a tenger fölött, délben északon áll, a Vargas sugárút végében nyugszik, és a Cukorsüveg mögött kel újra. [út, irányszög, magasság] */
const NK=[[0,100,.46],[3500,60,.70],[7000,12,.86],[16000,345,.84],[26000,325,.76],[34000,310,.62],[41000,302,.52],[47000,296,.44],[50000,288,.36],[RS.lapa,284,.20],[RS.maua,288,.115],[RS.maua+900,268,.06],[63400,268,.05],[64600,96,.05],[RS.botafogo,95,.075],[L-500,96,.10],[L,97,.12]];
const NP={off:0,az:0,ut:new THREE.Vector3(9,9,9),ko:-1,al:0};
function napUt(eg,s,nap,haj){const v=eg.sunDir.value;if(!v.equals(NP.ut)){NP.az=Math.atan2(v.z,v.x);NP.y=v.y;NP.off=eg.uPhotoOff.value;}
  if(!nap){NP.ut.copy(v);U.uNap.value.copy(v);return;}let i=0;while(i<NK.length-2&&s>NK[i+1][0])i++;const[a,p,h0]=NK[i],[b,q,h1]=NK[i+1],t=Math.min(1,(s-a)/(b-a));let d=q-p;if(d>180)d-=360;if(d<-180)d+=360;let A=p+d*t,y=h0+(h1-h0)*t;if(haj>0){A+=(97-A)*haj;y+=(.12-y)*haj;}
  const w=(A-90)*Math.PI/180,h=Math.sqrt(1-y*y);v.set(Math.cos(w)*h,y,Math.sin(w)*h);NP.ut.copy(v);eg.uPhotoOff.value=NP.off-(w-NP.az)*.15915494;U.uNap.value.copy(v);}
const VF={r:0,g:0,b:0};
function varosfeny(s){const v=villanas(),n=sav(s,RS.sapucai-200,RS.apoteose+150,150),k=.45+.55*Math.sin(U.uIdo.value*1.3);VF.r=(v?v.r:0)+.17+.30*n;VF.g=(v?v.g:0)+.11+.22*n;VF.b=(v?v.b:0)+.06+.10*n*k;return VF;}
const all={s:0,b:0,szem:0,ned:0,hom:31,vissz:0,viz:0,suru:1,feny:1,zapor:0,ejj:0,tukor:false,szik:1,ugras:false,hang:{viz:0,patak:0,kolomp:0,boleny:0,zapor:0,samba:0,hanabi:0}};
export function rioHely(s,y,dt,j){
  const{ej,nap,eso,eg}=j,elso=j.ut<L*.5,/* az első rajtnál tiszta reggel van, a következő körök elején még tart a hajnal */
    haj=elso||!nap?0:1-sm(300,2200,s),bn=bent(s),e=nap?ejIdo(s):0,kod=nap?sav(s,RS.boavista-1800,RS.cascatinha+1900,900):0,erd=nap?sav(s,RS.castorina-1200,50400,900):0;
  if(elso&&s>L*.9&&j.ut<0)s=0;
  const este=sm(RS.teresa+900,RS.maua,s)*(1-sm(64300,64900,s)),hajnal=Math.max(sm(64500,64900,s),haj),ar=nap?Math.max(.85*sav(s,RS.paineiras-900,RS.lapa-900,1400),1.0*sav(s,RS.lapa-900,RS.maua+400,900))*(1-e):0,alk=Math.max(.62*este,.95*e,.92*hajnal);
  napUt(eg,s,nap,haj);const k=fenyvaltas({...j,L,alk,ton:[.58,.54,.51],faTon:[1-.35*alk,1-.40*alk,1-.34*alk],ho:0,hat:-400,bo:.42*kod,del:.55*sav(s,3000,30000,3000),ejj:e,villan:varosfeny(s),sajatEg:bn>.45?null:e>.5?"ejszaka":erd>.6?"erdo":null,sajatEgK:hangulatEg,arany:ar,lila:nap?Math.max(.9*hajnal,.55*sm(RS.maua,RS.maua+800,s)*(1-e)):0,kep:"sky-red",kepU:.642,kepK:Math.max(sm(RS.teresa+1500,RS.lapa-200,s)*(1-hajnal),hajnal),kepSz:1-.9*e,
      kepT:hajnal>.01?[1.75,1.06,1.10]:[1.95-1.86*e,1.30-1.215*e,1.00-.84*e],par:nap?[1.0,.66,.50,Math.max(.55*hajnal,.35*ar)*(1-e)]:undefined,bent:bn,bentEg:alagutEg},s,dt);
  alagutFeny(bn);DU.uGr.value=1;
  const fg=j.scene.fog;if(fg&&fg.density!==undefined){if(fg.density!==NP.ko)NP.al=fg.density;fg.density=NP.ko=NP.al+(nap?.0021*kod*kod+.00009*erd:0)+.0009*bn;if(kod>0&&nap)fg.color.lerp(PZ,.45*kod);}
  const ni=Math.max(e,ej?1:0);EST.value=Math.max(ni,eso&&!nap?.55:0,nap?Math.max(.80*sm(RS.teresa+1700,RS.maua,s)*(1-sm(69800,72000,s)),.45*sm(69800,72000,s),.5*haj*(1-bn)):0);U.uEj.value=ni;U.uSut.value=nap?1-e:0;U.uPara.value=nap?(.62*(1-.30*k)+.4*kod)*(1-.85*e)*(1-bn):0;U.uKod.value=eso?1:nap?.42*kod:0;eg.uPara.value=U.uPara.value*(1-kod*.6);eg.uBor.value=kod*.30;VU.uHaj.value=nap?hajnal*(1-e):0;
  const ek=eso&&eg.uPhotoK.value>.5?1:0;U.uEgK.value=eg.uKodEg.value=ek;if(ek){U.uEg.value=eg.uPhoto.value;U.uEgO.value=eg.uPhotoOff.value;U.uEgT.value.copy(eg.uPhotoTint.value);U.uEgF.value.copy(eg.uFogCol.value);}
  const ka=karneval(s,elso&&s<L*.5),ny=1-bn,h=all.hang;tuzijatekEro(nap||ej?Math.max(Math.max(e,ej?1:0)*sav(s,RS.vargas-600,RS.apoteose+700,500),hajnal*.8*sm(L-1500,L-900,s),.6*haj*(1-sm(200,900,s))):0);
  legkorAll(s,nap?1:0,ni,kod*(eso?.5:1),fg?fg.color:null,elso&&s<L*.5);
  h.viz=ny*Math.max(.75*sav(s,-300,900,200),.75*sav(s,5000,17200,300)*(alag(s)?0:1),.5*sav(s,68300,69400,200),.7*sm(L-600,L-300,s),sav(s,HE.viz-230,HE.viz+230,120));h.patak=.6*kod*ny;h.samba=ny*ka;h.hanabi=ni*.85*sav(s,RS.sapucai-300,RS.apoteose+400,300);h.zapor=all.zapor=0;
  all.ugras=Math.abs(s-all.s)>300;all.s=s;all.ejj=ni;all.ned=rioNed(s)*(1-bn);all.tukor=all.ned>.2&&(ni>.4||kod>.5||hajnal>.5);all.viz=all.ned;all.suru=Math.pow(1-2.25577e-5*Math.max(0,y),4.25588);all.hom=hofok(s);
  all.vissz=Math.max(.72*bn,.34*sav(s,RS.lapa,RS.maua,120),.40*sav(s,RS.sapucai-60,RS.apoteose+30,50));all.feny=1-.10*k;all.szem=0;return all;
}
const PZ=new THREE.Color(.66,.74,.66);
