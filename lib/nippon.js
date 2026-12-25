/* GRAND PRIX NIPPON — környezet: Fudzsi, Hakone, Tokiói-öböl, éjszakai Tokió. A domborzat valódi arányú kúppal az assets/tex/nippon.bin fájlban van.
   A nap végigmegy az úton: rózsaarany reggel, tiszta délelőtt, ködös hágó, bíbor naplemente, majd neonfényes éjszaka. */
import * as THREE from "three";
import {NS,FUDZSI,tengerszint} from "./nippon-palya.js";
import {sm,sav,fbm,U} from "./garda-kozos.js";
import {DU} from "./dolomiti-kozos.js";
import {racs,tervezo,szelvenyezo,terep,rezsu,fenyvaltas} from "./dolomiti.js";
import {felhok} from "./dolomiti-hegyek.js";
import {novenyzet} from "./dolomiti-fak.js";
import {vizek,tav} from "./nippon-viz.js";
import {oszi,levelszin,utfestes,juharok,szerp,SZ0,SZ1} from "./nippon-hakone.js";
import {fudzsi} from "./nippon-fudzsi.js";
import {szakurak,szirmok,szirmokAll} from "./nippon-fak.js";
import {tervez,berendez,nipponJel,NIPPON_MODELLEK,VIAD,viad,varos,alagut,ATKELO} from "./nippon-falu.js";
import {tokio,villanas,varosVege} from "./nippon-varos.js";
import {pasztak,gomolyok,legkorAll,ragyogas,hangulatEg,egbolt,egAll} from "./nippon-legkor.js";
export {nipponJel,NIPPON_MODELLEK,ragyogas};
let MOB=false; /* telefonon nincs filmes fényleképezés: ott halványabb a hajnali ég, hogy ne égjen ki */
const CSUCS={fudzsi:FUDZSI,elo:[-4600,-900],hakone:[-700,3300]},PARA=[["fudzsi",2300,640,7,900,.55],["elo",1300,430,4,620,.55],["hakone",900,330,3,480,.7]];
export async function buildNippon(C){
  varosVege();MOB=!!C.mobil;const R=await racs("nippon",{X0:-9000,Z0:-5120,CE:20,W:761,H:513});if(!C.el())return;C.stats.dolomiti=C.stats.nippon={};const T=tervezo(C,R);C.T=T;
  T.hoh=[5000,5100,5200,5300];T.csucs=330;T.nyar=true;T.vorosfenyo=0;
  /* a szentély hágója körül sűrű cédruserdő, mohás aljjal */
  {const e=T.erdo,p=C.sampleAt(NS.szentely).pos,px=p.x,pz=p.z;T.erdo=(x,z)=>{const v=e(x,z),d=Math.hypot(x-px,z-pz);return d>520?v:Math.max(v,.98*(1-sm(330,520,d)));};}
  T.fakszin=[.80,.70,.70];const osz=T.osz=oszi(C);T.suru=osz;T.lombszin=(x,z,r)=>osz(x,z)>.15+r()*.5?levelszin(x,z,r):null;T.arany=(x,z)=>{const o=osz(x,z);return(.04+.16*fbm(x*.004,z*.004))*(1-o)+.92*o;};
  /* cédrus és ciprus a hegyoldalon, lombos fák lent */
  T.lomb=(x,z)=>{const o=osz(x,z);return o>.16?.86*o+lomb(x,z)*(1-o):lomb(x,z);};const lk=C.sampleAt(NS.szentely).pos,lomb=(x,z)=>sm(330,520,Math.hypot(x-lk.x,z-lk.z))*lomb0(x,z),lomb0=(x,z)=>.42*(1-sm(60,230,T.racs(x,z)))+.16*sm(.45,.62,fbm(x*.006+9,z*.006));
  T.szikla=(s,sg)=>sav(s,NS.szentely-1900,NS.szentely+900,200)*(sg>0?.45:.35)+sav(s,NS.szentely+900,NS.part-900,200)*.28+.05;
  T.mer=q=>{const s=q*C.segLen;return .70+(varos(s)?.6:0)+.5*sav(s,NS.szentely-300,NS.szentely+300,60);};
  T.leer=q=>viad(q*C.segLen);T.falas=T.nyitott=viad;
  T.arok=(x,z,y)=>{const[d,q]=T.ut(x,z);if(q<0||d>46||!T.leer(q))return y;const s=q*C.segLen,k=sm(0,26,Math.min(s-VIAD[0],VIAD[1]-s));return Math.min(y,C.samples[q].y-.8-4.6*k+Math.max(0,d-26)*.4);};
  szelvenyezo(C,T);const elt=T.elt;T.elt=(s,sg,j,v)=>varos(s)?[-.45,0,0]:elt(s,sg,j,v);
  T.viz=(x,z)=>{const[d,y]=tav(x,z);return d>-60&&T.fold(x,z)<y+.45;};T.ritka=(x,z)=>tav(x,z)[0]>-60;T.szabad=(x,z,r)=>T.szabadO(x,z,r)&&!T.viz(x,z);
  if(C.nap)U.uNap.value.set(C.nap.x,C.nap.y,C.nap.z);C.anims.push(t=>{U.uIdo.value=t;});
  T.tomeg=()=>0;tervez(C,T);juharok(C,T);await terep(C,T);if(!C.el())return;await rezsu(C,T);if(!C.el())return;felhok(C,CSUCS,PARA);fudzsi(C,T);vizek(C);
  await berendez(C,T);if(!C.el())return;utfestes(C,T);await tokio(C,T);if(!C.el())return;await szakurak(C,T.szakura);if(!C.el())return;
  szirmok(C,[[20,2300,.55],[NS.turnpike-320,NS.turnpikevege+420,1.5],[NS.szamuraj-200,NS.szamuraj+200,.6],[NS.neon-250,NS.neonvege+200,.35],[NS.cel-330,NS.cel+200,.7],[SZ0-150,SZ1+120,1.6,1]]);
  /* a virágos szakaszokon és a városban nem nő fenyőerdő az út szélén */
  const sz=T.szabad;T.szabad=(x,z,r)=>{if(!sz(x,z,r))return false;const[d,q]=T.ut(x,z);if(q<0)return true;const s=q*C.segLen;if(s>NS.szentely-185&&s<NS.szentely+80&&d<62){const m=C.samples[q],e=C.sides[q];if(((x-m.x)*e.x+(z-m.z)*e.z)*T.szam2.sg>0)return false;}return varos(s)||viad(s)?false:alagut(s)?d>16:s>NS.szamuraj-190&&s<NS.szamuraj+90&&d<64?false:s<2400?d>78:szerp(s)?d>14.5:d>13;};
  await novenyzet(C,T);if(!C.el())return;pasztak(C,T);gomolyok(C,T);egbolt(C);
}
/* ---------- Kockánkénti állapot ---------- */
const eso=s=>sav(s,NS.neon-420,NS.neonvege+120,160);
export const nipponNed=s=>Math.max(.10*(1-sm(1500,2600,s)),.62*sav(s,NS.szentely-620,NS.szentely+640,300),.84*sav(s,NS.neon-330,NS.neonvege+260,170),.52*sav(s,NS.asakusa-150,NS.hossz+300,160));
/* a festett átkelők nedvesen jóval csúszósabbak */
export const nipponTapadas=s=>1-.17*nipponNed(s)-(ATKELO.some(a=>Math.abs(s-a)<2.8)?.07:0);
const HO=[[0,14],[NS.turnpike,16],[NS.ashi,19],[NS.szentely,17],[NS.part,23],[NS.baybridge,24],[NS.rainbow,20],[NS.neon,18],[NS.asakusa,19],[NS.hossz,19]];
const hofok=s=>{let i=0;while(i<HO.length-2&&s>HO[i+1][0])i++;const[a,x]=HO[i],[b,y]=HO[i+1];return x+(y-x)*sm(a,b,s);};
/* sziromhullás ereje */
const szirom=s=>Math.max(.55*(1-sm(1900,2700,s)),.95*sav(s,NS.turnpike-380,NS.turnpikevege+470,110),.62*sav(s,SZ0-160,SZ1+140,120),.30*sav(s,NS.ashi-200,NS.szamuraj+330,250),.34*sav(s,NS.neon-280,NS.neonvege+240,80),.42*sm(NS.celegyenes-350,NS.celegyenes,s));
/* a nap mindig úgy jár, hogy a nagy látnivalók ellenfényben álljanak: a rajtnál, a virágalagútban és a tónál elölről, balról süt; az ég képe vele fordul */
const NP={ko:-1,al:0,ut:new THREE.Vector3(9,9,9),az:0,y:.4,off:0};
function napUt(eg,s,nap){const v=eg.sunDir.value;if(!v.equals(NP.ut)){NP.az=Math.atan2(v.z,v.x);NP.y=v.y;NP.off=eg.uPhotoOff.value;}
  const d=nap?1.5+.2*sm(3000,NS.turnpike,s)+1.2*sm(NS.turnpikevege+100,NS.ashi+900,s)-1.4*sm(NS.szamuraj+150,NS.szentely-350,s)+1.07*sm(NS.szentely+300,NS.part,s):0,y=nap?NP.y*(1-.50*sm(NS.part-1200,NS.baybridge-200,s)):NP.y,h=Math.sqrt(1-y*y);v.set(Math.cos(NP.az+d)*h,y,Math.sin(NP.az+d)*h);NP.ut.copy(v);eg.uPhotoOff.value=NP.off-d*.15915494;U.uNap.value.copy(v);}
/* a város saját fénye: a neon bíbora, a lampionok melege, a görögtűz pirosa, a hídlámpák sárgája — hozzá a tűzijáték villanása */
const VF={r:0,g:0,b:0};
function varosfeny(s){const v=villanas(),n=sav(s,NS.neon-200,NS.neonvege+200,200),a=sav(s,NS.asakusa-200,NS.asakusavege+200,200),c=sm(NS.cel-600,NS.cel-250,s),h=sav(s,NS.wangan,NS.neon-300,300);VF.r=(v?v.r:0)+.13*n+.42*a+.15*c+.13*h;VF.g=(v?v.g:0)+.08*n+.19*a+.05*c+.09*h;VF.b=(v?v.b:0)+.19*n+.05*a+.07*c+.055*h;return VF;}
const all={s:0,b:0,szem:0,ned:0,hom:14,vissz:0,viz:0,suru:1,feny:1,zapor:0,ejj:0,tukor:false,hang:{viz:0,patak:0,kolomp:0,boleny:0,zapor:0,taiko:0,hanabi:0}},FE=new THREE.Color();
export function nipponHely(s,y,dt,j){
  const{ej,nap,eso:es,eg}=j,kod=nap?sav(s,NS.szentely-1300,NS.szentely+1100,800):0;
  /* reggeli rózsaarany, délben tiszta, a Bay Bridge-nél bíbor naplemente; a Wangan végére teljes éjszaka */
  const haj=1-sm(1900,4700,s),reg=s<NS.szentely,alk=Math.max(.30*haj,sm(NS.part-1500,NS.baybridge-250,s)),e=nap?Math.max(.34*sm(NS.part-300,NS.baybridge,s),sm(NS.wangan+300,NS.rainbow-500,s)):0;
  const asz=e*sav(s,NS.asakusa-250,NS.asakusavege+200,250);napUt(eg,s,nap);const k=fenyvaltas({...j,L:NS.hossz,alk,ton:reg?[.62,.60,.60]:[.40,.34,.36],faTon:[1-.58*alk*(1-haj),1-.66*alk*(1-haj),1-.50*alk*(1-haj)],ho:0,hat:-400,bo:.80*kod,del:.70*sav(s,NS.turnpike,NS.szentely-1200,900),ejj:e,villan:varosfeny(s),sajatEg:s<NS.szamuraj+700?"arany":kod>.35?"kod":null,sajatEgK:hangulatEg,arany:reg?nap*Math.max(1.15*haj,.75*sav(s,NS.turnpike-200,NS.turnpikevege+300,500),1.0*sav(s,NS.ashi-700,NS.szamuraj+500,700),.8*kod):nap*.50*sav(s,SZ0-300,NS.part-1100,300),lila:nap?.75*sm(NS.part-300,NS.baybridge-300,s)*(1-e):0,...(reg?{kep:"sky-dusk",kepU:.577,kepK:nap?Math.max(haj,.72*sav(s,NS.ashi-600,NS.szamuraj+450,700)):0,kepSz:0,kepT:MOB?[1.22,1.06,.98]:[1.95,1.52,1.24],par:[1.0,.76,.56,nap?.80*haj:0]}:{kepSz:1-e,kepT:[1.62-1.55*e+.03*asz,.80-.71*e+.05*asz,.86-.72*e+.13*asz]})},s,dt);DU.uFu.value.set(FUDZSI[0],FUDZSI[1],1,900);
  /* pára ül a hágón: a köd sűrűsége a szentély körül nő, máshol az időjárásé marad */
  {const q=nap*(es?0:1)*(1-kod);egAll(q*.86*(1-sm(1900,3300,s)),q*.80*sav(s,NS.turnpikevege-300,NS.szamuraj+600,900),q*.90*sm(NS.part-1100,NS.baybridge-500,s)*(1-sm(NS.wangan+200,NS.rainbow-1100,s)));}
  const fg=j.scene.fog;if(fg&&fg.density!==undefined){if(fg.density!==NP.ko)NP.al=fg.density;const kk=nap?sav(s,NS.szentely-520,NS.szentely+420,420):0;fg.density=NP.ko=NP.al+.0030*kk*kk;}
  const ni=Math.max(e,ej?1:0);U.uEj.value=ni;U.uSut.value=nap?1-e:0;U.uPara.value=nap?(.66*(1-.35*k)+.4*kod)*(1-.85*e):0;U.uKod.value=es?1:nap?Math.max(.10*(1-e),.72*kod):0;eg.uPara.value=U.uPara.value*(1-kod);eg.uBor.value=kod*.85;
  const ek=es&&eg.uPhotoK.value>.5?1:0;U.uEgK.value=eg.uKodEg.value=ek;if(ek){U.uEg.value=eg.uPhoto.value;U.uEgO.value=eg.uPhotoOff.value;U.uEgT.value.copy(eg.uPhotoTint.value);U.uEgF.value.copy(eg.uFogCol.value);}
  const za=nap||ej?eso(s):0,h=all.hang;h.taiko=sav(s,NS.asakusa-150,NS.asakusavege+150,260);h.hanabi=ni*Math.max(.8*sav(s,NS.rainbow-700,NS.rainbowvege+700,500),.9*sav(s,NS.celegyenes-300,NS.hossz+400,350));all.ugras=Math.abs(s-all.s)>300;all.s=s;all.ejj=ni;all.szik=1;all.tukor=nipponNed(s)>.2&&(ni>.4||kod>.5);legkorAll(s,nap?1:0,ni,kod*(es?.5:1),fg?fg.color:null);all.ned=nipponNed(s)+(ATKELO.some(a=>Math.abs(s-a)<2.8)?.3:0);all.zapor=h.zapor=za*.55;all.viz=nap||ej?Math.min(1,nipponNed(s)*1.08+.10*e):nipponNed(s);all.suru=Math.pow(1-2.25577e-5*tengerszint(y),4.25588);all.hom=hofok(s)-1.5*all.ned;
  all.vissz=Math.max(.26*(alagut(s)?1:0),.58*sav(s,NS.neon-160,NS.neonvege+160,60),.42*sav(s,NS.asakusa-100,NS.asakusavege+150,60),.20*sav(s,NS.szentely-400,NS.szentely+400,100));all.feny=1-.10*k;
  /* szirmok: az autó örvénye felkapja őket; éjjel a fények festik */
  const p=j.jar;if(p){const v=p.vel,q=Math.hypot(v.x,v.z),t=q>2?{x:v.x/q,z:v.z/q}:{x:-Math.sin(p.heading||0),z:-Math.cos(p.heading||0)};(s>NS.szentely+250&&s<NS.part?FE.setRGB(1.0,.62,.10):FE.setRGB(1.05,.80,.88)).multiplyScalar((1-.72*ni)*(1-.25*kod));szirmokAll(s,p.pos,t,q,szirom(s)*(es?.4:1),FE);}
  return all;
}
