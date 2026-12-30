/* GRAND PRIX HELVETIA — környezet: Grindelwald, Lauterbrunnen, a négy tó, Brünig, Bürgenstock, Luzern.
   A domborzat, a hegytömbök, a növényzet és a fények a Dolomitok pálya függvényeire épülnek (lib/dolomiti*.js), saját táblázatokkal. */
import {HS,tengerszint} from "./helvetia-palya.js";
import {sm,sav,zaj,fbm,U} from "./garda-kozos.js";
import {racs,tervezo,szelvenyezo,terep,rezsu,fenyvaltas} from "./dolomiti.js";
import {hegyek} from "./dolomiti-hegyek.js";
import {novenyzet} from "./dolomiti-fak.js";
import {tavak,staubbach,tav} from "./helvetia-to.js";
import {tervez,berendez,helvetiaJel,HELVETIA_MODELLEK,ATKELO,GAL} from "./helvetia-falu.js";
import {vasutTerv,elet,ELET_MODELLEK} from "./helvetia-elet.js";
const MODELLEK=[...HELVETIA_MODELLEK,...ELET_MODELLEK];export {helvetiaJel,MODELLEK as HELVETIA_MODELLEK};
/* a tömbök közepe a térképen — egyezik a helvetia_terep.py HEGY táblájával */
const F=.9,HEGY=Object.fromEntries(Object.entries({eiger:[-900,3640],wetter:[1350,3900],jungfrau:[-4600,3450],falj:[-2230,2600],falb:[-2200,3340],faulhorn:[-4900,500],rothorn:[-1560,250],schwarz:[-4250,-2350],wiler:[-1400,-4350],titlis:[900,-4350],stanser:[-560,-900],burgen:[2330,-2720],uri:[3300,-4250],lopper:[4520,-650],pilatus:[2420,2080],rigi:[4650,1350]}).map(([n,[x,z]])=>["hv_"+n,[Math.round(x*F),Math.round(z*F)]]));
const PARA=[["hv_eiger",640,300,3,460,.55],["hv_wetter",620,330,3,430,.6],["hv_jungfrau",640,560,4,520,.9],["hv_faulhorn",620,330,4,420,.7],["hv_rothorn",620,360,4,430,.7],["hv_wiler",700,400,4,480,.8],["hv_titlis",720,460,4,500,.9],["hv_uri",720,450,4,500,.8],["hv_pilatus",760,440,5,520,.85],["hv_rigi",520,300,3,380,.7],["hv_stanser",560,300,3,380,.7]];
export const varos=s=>s>HS.musegg-60||s<230;
const partos=s=>s>HS.interlaken-60&&s<HS.brienz+120||s>HS.hergiswil-120&&s<HS.musegg;
export async function buildHelvetia(C){
  const R=await racs("helvetia");if(!C.el())return;C.stats.dolomiti=C.stats.helvetia={};const T=tervezo(C,R);C.T=T;
  /* üde alpesi rét, a hágókon és a Bürgenstock napos lejtőin halványabb */
  T.arany=(x,z)=>.03+.17*Math.exp(-((x+2500)**2+(z+2050)**2)/7e5)+.14*Math.exp(-((x-2100)**2+(z+2000)**2)/4e5)+.12*fbm(x*.004,z*.004);
  /* lombos fák aránya: a tavaknál és a völgyekben sok, a hágón kevés, magasan semmi */
  T.lomb=(x,z)=>{const y=T.racs(x,z);return (.12+.80*(1-sm(30,130,y)))*(1-sm(130,215,y))*sm(.20,.46,fbm(x*.008+9,z*.008)+.12*(1-sm(20,60,y)));};
  /* sziklás rézsűk; a vízparton és a Bürgenstock falánál meredek az út széle */
  T.szikla=(s,sg)=>sav(s,HS.stansstad+380,HS.hergiswil-420,120)*(sg>0?.75:.55)+sav(s,HS.staubbach-500,HS.lauter+500,150)*.32+sav(s,HS.brienz+250,HS.brunig+900,150)*.38+sav(s,HS.hergiswil-200,HS.musegg-200,80)*(sg<0?.8:.35)+sav(s,HS.alagut-60,HS.alagutki+500,80)*.8+sav(s,HS.interlaken,HS.brienz,60)*.3;
  T.mer=q=>{const s=q*C.segLen;return .70+1.55*sav(s,HS.burgenstock-420,HS.burgenstock+520,70)+(partos(s)?.45:0)+(varos(s)?.6:0);};
  szelvenyezo(C,T);
  /* városi rakpart és hídfő: ott a burkolat alatt sima a talaj */
  const elt=T.elt;T.part=(s,sg)=>{const m=C.sampleAt(s),l=C.W/2+15;return tav(m.pos.x+m.side.x*sg*l,m.pos.z+m.side.z*sg*l)[0]>-9;};T.elt=(s,sg,j,v)=>varos(s)&&T.part(s,sg)?[-.45,0,0]:elt(s,sg,j,v);
  /* Luzernben a házsorok lábáig kövezett a talaj, nem fű */
  T.felszin=(x,z)=>{const[d,q]=T.ut(x,z);return q<0||!varos(q*C.segLen)?1:1+.98*(1-sm(11.5,17,d));};
  T.viz=(x,z)=>{const[d,y]=tav(x,z);return d>-70&&T.fold(x,z)<y+.45;};T.ritka=(x,z)=>tav(x,z)[0]>-60||T.sinnel(x,z);T.szabad=(x,z,r)=>T.szabadO(x,z,r)&&!T.viz(x,z);
  if(C.nap)U.uNap.value.set(C.nap.x,C.nap.y,C.nap.z);C.anims.push(t=>{U.uIdo.value=t;});
  vasutTerv(C,T);tervez(C,T);await terep(C,T);if(!C.el())return;await rezsu(C,T);if(!C.el())return;await hegyek(C,T,{HEGY,PARA});if(!C.el())return;
  tavak(C);staubbach(C,T);await berendez(C,T);if(!C.el())return;await elet(C,T);if(!C.el())return;await novenyzet(C,T);
}
/* ---------- Kockánkénti állapot: szakaszonkénti nedvesség, hőfok, visszhang, a nap útja ---------- */
export const helvetiaNed=s=>Math.max(.30*sav(s,HS.staubbach-620,HS.lauter+520,140),.95*(1-sm(26,78,Math.abs(s-HS.staubbach))),.55*(1-sm(20,60,Math.abs(s-HS.staubbach-190))),.10*sav(s,HS.musegg,HS.hossz+200,80));
/* a festett átkelők és a macskaköves szegély csúszósabb */
export const helvetiaTapadas=s=>1-.16*helvetiaNed(s)-(ATKELO.some(a=>Math.abs(s-a)<2.6)?.05:0);
const HO=[[0,24],[HS.rajt-600,16],[HS.staubbach,14],[HS.interlaken,26],[HS.brienz,26],[HS.brunig,22],[HS.sarnen,24],[HS.burgenstock,21],[HS.hergiswil,24],[HS.musegg,24],[HS.hossz,24]];
const hofok=s=>{let i=0;while(i<HO.length-2&&s>HO[i+1][0])i++;const[a,x]=HO[i],[b,y]=HO[i+1];return x+(y-x)*sm(a,b,s);};
const all={s:0,b:0,szem:0,ned:0,hom:26,vissz:0,viz:0,suru:1,feny:1};
export function helvetiaHely(s,y,dt,j){
  const{ej,nap,eso,eg}=j,L=HS.hossz,ny=s<HS.rajt-150?1-sm(1100,2700,s):.42*sm(HS.burgenstock+300,HS.hergiswil+500,s)+.58*sm(HS.musegg-500,HS.kapell-100,s);
  /* reggel Grindelwaldban, délután a tavaknál, naplemente Hergiswilnél, tűzpiros alkony Luzernben */
  const k=fenyvaltas({...j,L,alk:ny,ton:[.80,.82,.86],ho:.95,sv:1,del:.55*sav(s,HS.interlaken,HS.burgenstock,900)},s,dt);
  U.uEj.value=ej?1:0;U.uSut.value=nap?1:0;U.uPara.value=nap?1.18*(1-.38*k):0;U.uKod.value=eso?1:nap?.16:0;eg.uPara.value=Math.min(1,U.uPara.value*.63);const ek=eso&&eg.uPhotoK.value>.5?1:0;U.uEgK.value=eg.uKodEg.value=ek;if(ek){U.uEg.value=eg.uPhoto.value;U.uEgO.value=eg.uPhotoOff.value;U.uEgT.value.copy(eg.uPhotoTint.value);U.uEgF.value.copy(eg.uFogCol.value);}
  const g=sav(s,GAL[0],GAL[1],8);all.s=s;all.b=g*.5;all.ned=helvetiaNed(s)+(ATKELO.some(a=>Math.abs(s-a)<2.6)?.3:0);all.viz=nap?Math.max(helvetiaNed(s),.72*k*sav(s<HS.rajt?s+L:s,HS.seebrucke,L+420,160)):helvetiaNed(s);all.suru=Math.pow(1-2.25577e-5*tengerszint(y),4.25588);all.hom=hofok(s)-2*all.ned;
  all.vissz=Math.max(g*.85,.45*sav(s,HS.musegg-40,HS.seebrucke-60,40),.38*sav(s,HS.kapell-60,HS.hossz-40,60),.5*sav(s,HS.alagut,HS.alagutki,40),.22*sav(s,HS.staubbach-500,HS.lauter+400,120));all.feny=1-.10*k;return all;
}
