/* Dolomitok berendezése: falvak, hágók, erőd, kastély, templom, felvonók, tó, korlátok, védőháló, táblák, nézők, tehenek.
   A modelleket a scripts/props/dolomiti_modellek.py készíti. A tervez() a domborzat előtt fut: sík helyet kér az épületeknek. */
import * as THREE from "three";
import {DS} from "./dolomiti-palya.js";
import {huzott} from "./garda.js";
import {epitHalo,markaAnyag} from "./garda-halo.js";
import {birok} from "./alakok.js";
import {buildStand} from "./props.js";
import {sm,sav,zaj,fbm,tart,legAnyag,kep} from "./garda-kozos.js";
import {hegyAnyag} from "./dolomiti-kozos.js";
import {tomb} from "./dolomiti-fak.js";
import {celFenyek,FENY} from "./dolomiti-cel.js";
/* név: [szélesség, mélység] a helyfoglaláshoz */
const MER={hotel_a:[21,19],hotel_b:[30,18],haz_a:[14,14],haz_b:[15,16],haz_c:[16,15],menedek:[19,15],albergo:[29,16],pajta:[11,12],campanile:[8,8],templom_c:[17,38],templom_colle:[24,26],erom:[38,34],kastely:[44,36],allomas:[16,22],emlekmu:[5,4]};
const VILLA=["hotel_a","hotel_b","haz_a","haz_b","haz_c","menedek","albergo","pajta"];
export const DOLOMITI_MODELLEK=[...Object.keys(MER),...VILLA.map(n=>n+"_lod1"),"kapu","pilon","kabin","kabinp","tehen"].map(n=>"d_"+n).concat("zaszlo_toll_lod1","zaszlo_toll","kandelaber","kandelaber_lod1","d_auto");
const JEL=[];
/* rajtlámpák: T a visszaszámlálás kezdete óta eltelt idő */
export const dolomitiJel=T=>JEL.forEach((m,i)=>{m.emissiveIntensity=T<3&&T>=i*.52?1.35:0;});
export function tervez(C,T){
  const E=C.W/2,r=C.rng(0xd01f),L=C.trackLen,H=T.haz=[],pl=C.sampleAt;T.kerti=[];T.nagyko=[];
  const szab=(x,z,R)=>T.ut(x,z)[0]>E+2.6+R&&T.foglalt.every(f=>(f.x-x)**2+(f.z-z)**2>(f.r+R)**2);
  /* a ház téglalapja három körrel; igaz, ha elfért */
  const tesz=(n,x,z,rot,y,o={})=>{const[w,d]=MER[n],a=Math.min(w,d)/2,h=Math.max(w,d)/2-a,ux=w>d?Math.cos(rot):Math.sin(rot),uz=w>d?-Math.sin(rot):Math.cos(rot),k=h>1?[-h,0,h]:[0];
    if(!o.eros&&!k.every(q=>szab(x+ux*q,z+uz*q,a*.92)))return false;for(const q of k){T.foglalt.push({x:x+ux*q,z:z+uz*q,r:a});if(!o.nosik)T.sik.push([x+ux*q,z+uz*q,a+(o.ter??1),y-.05,o.at??9]);}H.push({n,x,y,z,rot,s:1});return true;};
  const ut=(n,s,sg,koz,o={})=>{const p=C.sideSpot(T.s2(s),sg,E+koz+MER[n][1]/2);return tesz(n,p.x,p.z,p.rot+(o.f||0),(o.y??0)+pl(T.s2(s)).pos.y,o);};
  /* utcasor: egymás melletti házak a két oldalon */
  const sor=(a,b,sg,l,koz,hez)=>{let s=a,i=0;while(s<b){const n=l[Math.floor(r()*l.length)],w=MER[n][0];if(ut(n,s+w/2,sg,koz+r()*2.4,{f:(r()-.5)*.05}))s+=w+hez+r()*4;else s+=9;if(++i>400)break;}};
  /* szórt házak a lejtőn, a völgy felé fordulva */
  const szor=(s0,s1,db,l,tol,ig)=>{for(let k=0,j=0;k<db*14&&j<db;k++){const s=s0+r()*(s1-s0),sg=r()<.5?-1:1,p=C.sideSpot(T.s2(s),sg,E+tol+r()*(ig-tol)),n=l[Math.floor(r()*l.length)];if(Math.abs(T.racs(p.x+9,p.z)-T.racs(p.x-9,p.z))>7||Math.abs(T.racs(p.x,p.z+9)-T.racs(p.x,p.z-9))>7)continue;if(tesz(n,p.x,p.z,p.rot+(r()-.5)*.7,T.racs(p.x,p.z)+.4,{ter:.5,at:7}))j++;}};
  /* ---------- Cortina ---------- */
  ut("campanile",128,-1,15,{ter:4});ut("templom_c",168,-1,24,{f:Math.PI/2,ter:3});
  T.lelato=[-206,-146,-86,-26,46];for(const s of T.lelato){const p=C.sideSpot(T.s2(s),1,E+7.4);for(const q of[-21,-7,7,21]){const c=Math.cos(p.rot),e=Math.sin(p.rot),x=p.x+q*c-6*e,z=p.z-q*e-6*c;T.foglalt.push({x,z,r:9});T.sik.push([x,z,10,pl(T.s2(s)).pos.y-.05,8]);}}
  ut("hotel_a",22,-1,9);ut("hotel_b",-16,-1,9.4);ut("hotel_a",-50,-1,9);ut("haz_b",70,-1,9);
  const varos=["hotel_a","hotel_b","haz_b","haz_c","hotel_a","haz_a"];sor(DS.cel-L+60,-70,-1,varos,8.5,5);sor(200,DS.varosveg-40,-1,varos,7.5,6);sor(96,DS.varosveg-30,1,varos,7.5,6);sor(DS.cel-L+60,-250,1,varos,8,6);
  for(const sg of[-1,1])sor(DS.cel-L+80,DS.varosveg-120,sg,["haz_a","haz_b","haz_c","hotel_b"],sg>0?40:36,9);szor(-500,560,26,["haz_a","haz_b","haz_c"],62,230);
  /* ---------- hágók ---------- */
  ut("allomas",DS.falzarego-60,-1,18);ut("menedek",DS.falzarego+20,-1,14);
  {const m=pl(DS.valparola),y=m.pos.y;ut("erom",DS.valparola+28,1,9,{ter:4,at:16,y:.6});
   T.to={s:DS.valparola-6,l:[]};for(const[ds,o,R]of[[-34,34,17],[-8,42,25],[24,36,18],[2,62,22]]){const p=C.sideSpot(DS.valparola+ds,-1,E+o-10);T.to.l.push([p.x,p.z,R]);T.sik.push([p.x,p.z,R*.55,y-4.6,R*.8]);T.foglalt.push({x:p.x,z:p.z,r:R});}T.to.y=y-1.7;T.to.x=T.to.l[1][0];T.to.z=T.to.l[1][1];}
  ut("menedek",DS.gardena+30,1,15);ut("allomas",DS.gardena-55,-1,16);ut("pajta",DS.gardena+110,1,24);
  /* a gardenai szerpentin: felvonó-állomás, menedékház terasszal a felső hajtűnél */
  ut("allomas",8545,-1,17);ut("menedek",8330,1,17,{ter:4});ut("pajta",8372,1,20);ut("pajta",8290,1,30);
  T.ritka=(x,z)=>x>-1850&&x<-1565&&z>-935&&z<-665;
  ut("albergo",DS.sella+64,1,16,{ter:3});ut("menedek",DS.sella-90,-1,16);ut("menedek",DS.pordoi-46,1,14);ut("allomas",DS.pordoi+42,-1,15);ut("emlekmu",DS.pordoi+6,1,7);ut("hotel_b",DS.pordoi-96,-1,13);
  ut("menedek",DS.giau+34,1,24,{ter:3});ut("pajta",DS.giau-70,1,38);ut("haz_c",DS.pocol+20,1,12);ut("menedek",DS.pocol-60,-1,13);
  /* ---------- parkolók a hágókon: [méter, oldal, távolság, autók, sorok] ---------- */
  T.parkol=[];for(const[s,sg,o,n,m]of[[DS.falzarego-22,1,11,8,2],[DS.falzarego+58,-1,10,7,1],[DS.valparola+66,1,9,7,1],[DS.gardena+66,1,10,9,2],[DS.gardena-20,-1,12,6,1],[DS.sella+22,1,12,8,1],[DS.sella+110,1,10,10,2],[DS.pordoi-10,1,11,9,2],[DS.pordoi+84,-1,9,9,1],[DS.pordoi-140,1,10,8,1],[DS.giau+4,1,12,9,2],[DS.giau+72,1,10,6,1],[DS.badia-20,-1,10,6,1],[DS.colle+30,1,9,5,1],[DS.pocol-20,1,10,6,1]]){
    const w=n*2.75,d=m*5.4,k=Math.max(1,Math.round(w/(d+3))),c=C.sideSpot(T.s2(s),sg,E+o+d/2),y=pl(T.s2(s)).pos.y-.02,R=d/2+1.4,l=[];let jo=true;
    for(let i=0;i<=k;i++){const u=(i/k-.5)*Math.max(0,w-d),x=c.x+u*Math.cos(c.rot),z=c.z-u*Math.sin(c.rot);if(!szab(x,z,R*.8)){jo=false;break;}l.push([x,z]);}
    if(!jo)continue;for(const[x,z]of l){T.foglalt.push({x,z,r:R});T.sik.push([x,z,R+1.2,y,8]);}T.parkol.push({x:c.x,z:c.z,rot:c.rot,y,n,m,w,d});}
  T.torm=(x,z)=>{for(const p of T.parkol){const a=x-p.x,b=z-p.z,c=Math.cos(p.rot),q=Math.sin(p.rot);if(Math.abs(a*c-b*q)<p.w/2+2.5&&Math.abs(a*q+b*c)<p.d/2+3)return 1;}return 0;};
  /* ---------- falvak ---------- */
  const falu=["haz_a","haz_b","haz_c","haz_b","hotel_b"];
  {const p=C.sideSpot(DS.badia+40,1,E+62),y=pl(DS.badia+40).pos.y;tesz("kastely",p.x,p.z,p.rot-.55,y+15,{eros:1,ter:1,at:30});}
  sor(DS.badia-260,DS.badia+330,-1,falu,9,16);sor(DS.badia-200,DS.badia+60,1,falu,12,20);szor(DS.badia-450,DS.badia+500,20,["haz_a","haz_b","haz_c","pajta"],42,230);
  for(const sg of[-1,1])sor(DS.corvara-230,DS.corvara+240,sg,varos,8.5,8);szor(DS.corvara-450,DS.corvara+450,26,["haz_a","haz_b","haz_c"],44,240);
  for(const sg of[-1,1])sor(DS.arabba-200,DS.arabba+230,sg,varos,8.5,9);szor(DS.arabba-420,DS.arabba+460,18,["haz_a","haz_b","haz_c"],44,220);
  {const x=1290,z=1850,[,q]=T.ut(x,z),y=(q<0?T.racs(x,z):C.samples[q].y)+8.5;tesz("templom_colle",x,z,Math.atan2(pl(DS.colle).pos.x-x,pl(DS.colle).pos.z-z),y,{eros:1,ter:2,at:13});}
  sor(DS.colle-190,DS.colle+240,1,["haz_c","haz_b","pajta","haz_a"],11,9);sor(DS.colle-190,DS.colle+240,-1,["haz_c","haz_b","pajta","haz_a"],11,12);szor(DS.colle-320,DS.colle+380,16,["haz_a","haz_c","pajta"],36,170);
  /* szénapajták a réteken */
  for(let s=1100;s<L-900;s+=190+r()*260)szor(s-60,s+60,r()<.7?1:2,["pajta","pajta","haz_a"],26,190);
  /* nagy sziklatömbök a képek szerint: Sella, Falzarego, Gardena */
  for(const[s,sg,o,m]of[[DS.sella-60,-1,17,4.6],[DS.sella-38,-1,26,3.2],[DS.sella+20,1,15,4.2],[DS.sella+8,1,24,2.8],[DS.torri+140,1,16,3.4],[DS.torri+30,-1,19,3.0],[DS.gardena-160,1,17,3.6],[DS.valparola-90,-1,14,3.2],[DS.valparola-62,1,13,2.6],[DS.giau-150,-1,20,3.],[DS.sella+24,-1,13,4.4],[DS.sella+37,-1,20,3.3],[DS.sella+49,-1,12.5,2.5],[DS.sella-16,-1,14,3.6],[DS.valparola+92,1,15,4.2],[DS.valparola+104,1,23,3.2],[DS.valparola+116,1,14,2.6],[DS.valparola-104,1,17,3.8],[DS.torri+60,1,15,2.8],[DS.torri-70,-1,16,3.6],[DS.falzarego-150,-1,15,3.4],[DS.falzarego-138,-1,22,2.6],[DS.gardena-190,1,15,2.8],[DS.gardena+170,-1,15,3.4],[DS.pordoi-210,-1,16,3.2],[DS.giau-128,-1,14,2.4],[DS.giau+130,-1,16,3.6],[DS.giau+146,-1,23,2.8]]){const p=C.sideSpot(s,sg,E+o);T.nagyko.push([p.x,p.z,m]);}
}
const rajz=(w,h,fn)=>{const c=document.createElement("canvas");c.width=w;c.height=h;fn(c.getContext("2d"),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;};
const A={};const any=(k,f)=>A[k]||(A[k]=tart(f()));
const horgany=()=>any("h",()=>new THREE.MeshStandardMaterial({color:0xa4abae,roughness:.44,metalness:.55,side:THREE.DoubleSide})),deszka=()=>any("d",()=>new THREE.MeshStandardMaterial({color:0x6d5a47,roughness:.92,side:THREE.DoubleSide})),beton=()=>any("b",()=>new THREE.MeshStandardMaterial({color:0xaaa79e,roughness:.92,side:THREE.DoubleSide}));
/* rajtegyenes betonfala: 6 m-es elemek fugával, eső- és guminyomokkal */
const betonfal=()=>any("bf",()=>{const t=rajz(2048,512,(x,w,h)=>{let k=7;const v=()=>(k=(k*16807)%2147483647)/2147483647;x.fillStyle="#a9a69c";x.fillRect(0,0,w,h);
  for(let i=0;i<9000;i++){const q=v();x.fillStyle=q<.5?"rgba(60,58,52,.07)":"rgba(235,232,222,.08)";x.beginPath();x.arc(v()*w,v()*h,1+v()*v()*22,0,7);x.fill();}
  for(let i=0;i<150;i++){const a=v()*w,g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,"rgba(48,45,38,.34)");g.addColorStop(.3+v()*.6,"rgba(48,45,38,0)");x.fillStyle=g;x.fillRect(a,0,2+v()*14,h);}
  for(let i=0;i<34;i++){const y=h*(.42+v()*.42),a=v()*w,l=60+v()*520;x.strokeStyle="rgba(18,18,20,"+(.10+v()*.30)+")";x.lineWidth=2+v()*9;x.beginPath();x.moveTo(a,y);x.bezierCurveTo(a+l*.3,y+v()*8-4,a+l*.7,y+v()*14-7,a+l,y+v()*24-12);x.stroke();}
  const g=x.createLinearGradient(0,h*.72,0,h);g.addColorStop(0,"rgba(50,46,36,0)");g.addColorStop(1,"rgba(50,46,36,.62)");x.fillStyle=g;x.fillRect(0,h*.72,w,h*.28);
  for(const a of[0,w/2])for(const[d,q,c]of[[-7,14,"rgba(30,29,26,.9)"],[-15,6,"rgba(225,222,212,.5)"]]){x.fillStyle=c;x.fillRect(a+d,0,q,h);x.fillRect(a+d+w,0,q,h);}
  x.fillStyle="rgba(28,27,25,.75)";for(const a of[.12,.38,.62,.88]){x.beginPath();x.arc(a*w,h*.30,9,0,7);x.fill();}});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1,4);
  return new THREE.MeshStandardMaterial({map:t,roughness:.93,side:THREE.DoubleSide});});
const MARKA=[["VELTRA","#0d1014","#ffffff","#c8202c"],["GP DELLE DOLOMITI","#5a0d14","#f4efe2","#d8b25a"],["OKTAN+","#f1efe9","#c8202c","#111111"],["STRADA","#16181b","#e8c020","#e8c020"],["ALPENRING","#1b2a4a","#ffffff","#e8702a"],["NORDWALD","#f1efe9","#1f5a3a","#1f5a3a"],["KAVOS","#c8202c","#ffffff","#ffffff"],["HENRIS LABS","#101318","#ffffff","#c8202c"]];
/* példányok cellánként */
function sok(C,g,m,l,tav,nev,arny){const D=new THREE.Object3D();C.putCells(l,q=>{const o=new THREE.InstancedMesh(g,m,q.length);q.forEach((p,i)=>{D.position.set(p.x,p.y,p.z);D.rotation.set(0,p.rot||0,0);D.scale.set(p.sx||1,p.sy||1,p.sz||1);D.updateMatrix();o.setMatrixAt(i,D.matrix);});o.name=nev;o.castShadow=!!arny&&!C.low;o.receiveShadow=true;o.userData.noMerge=true;o.computeBoundingSphere();return o;},tav);}
export async function berendez(C,T){
  const{sideSpot,sampleAt,trackLen:L,W,low,curv,signedCurv,segLen,N}=C,E=W/2,r=C.rng(0xd0122),nep=[],tel=(s,a,b,k)=>sav(s,a,b,k||20);
  const hely=(s,sg,o)=>{const p=sideSpot(T.s2(s),sg,o);p.y=T.talaj(s,sg,o);return p;},loc=(p,x,z)=>{const c=Math.cos(p.rot),q=Math.sin(p.rot);return{x:p.x+x*c+z*q,z:p.z-x*q+z*c};};
  /* elmozgatott önálló háló: csoportban, mert a látótáv-szűrő világhelyzetű gömböt tesz rá, amit a kamera-vágás félreértene */
  const egyedul=(o,t)=>{const g=new THREE.Group();g.add(o);g.userData.noMerge=true;C.rangedAdd(g,t);};
  /* ---------- épületek ---------- */
  const cs={};for(const h of T.haz)(cs[h.n]||(cs[h.n]=[])).push(h);
  for(const n in cs)if(C.hasModel("d_"+n))C.putCells(cs[n],q=>C.modelMesh("d_"+n,q,VILLA.includes(n)?{kozel:low?2:4,tav:low?45:120,shadow:!low}:{shadow:!low}),low?1500:3400);
  C.stats.dolomiti.hazak=T.haz.length;await C.szunet();if(!C.el())return;
  /* rajtkapu a lámpákkal */
  {const m=sampleAt(0),rot=Math.atan2(-m.tan.x,-m.tan.z);if(C.hasModel("d_kapu"))C.rangedAdd(C.modelMesh("d_kapu",[{x:m.pos.x,y:m.pos.y,z:m.pos.z,rot}],{shadow:!low}),1600);
   const g=new THREE.Group();g.position.copy(m.pos);g.rotation.y=rot;g.name="uj-rajtkapu";g.userData.noMerge=true;C.G.add(g);JEL.length=0;const k=new THREE.CircleGeometry(.25,20);
   for(let i=0;i<5;i++){const lm=new THREE.MeshStandardMaterial({color:0x3a0303,roughness:.3,emissive:0xff0000,emissiveIntensity:0});JEL.push(lm);for(const y of[6.77,6.15]){const l=new THREE.Mesh(k,lm);l.position.set(-1.72+i*.86,y,.545);l.userData.noMerge=true;g.add(l);C.floodHeads.push(l);}}dolomitiJel(0);}
  T.lelato.forEach((s,i)=>{const p=sideSpot(T.s2(s),1,E+7.4),q=buildStand({w:56,kind:"lelato_a",trim:i%2?0xb01c28:0x1f7a46,fill:.94,banner:C.bannerTex(["GP DOLOMITI","VELTRA","NORDWALD","OKTAN+","ALPENRING"][i],"#5a0d14","#ffffff")},r);q.position.set(p.x,p.y-.1,p.z);q.rotation.y=p.rot;q.name="dolomiti-lelato";q.traverse(o=>{o.userData.noMerge=true;});C.rangedAdd(q,900);});
  /* ---------- a tengerszem ---------- */
  {const g=new THREE.CircleGeometry(58,48);g.rotateX(-Math.PI/2);const m=any("to",()=>{const q=legAnyag(new THREE.MeshStandardMaterial({color:0x1c7468,roughness:.16,metalness:0,envMapIntensity:.42,normalMap:C.hullam,normalScale:new THREE.Vector2(.16,.16)}),"dto");return q;});const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*9,u.getY(i)*9);
   const o=new THREE.Mesh(g,m);o.position.set(T.to.x,T.to.y,T.to.z);o.name="dolomiti-to";o.receiveShadow=true;o.userData.noMerge=true;egyedul(o,1300);C.anims.push(t=>{m.normalMap.offset.set(t*.006,t*.004);});}
  /* ---------- korlátok: s szalagkorlát a völgy felőli oldalon és az íveken, k kő mellvéd a hágókon, b betonfal a városban ---------- */
  const varos=s=>s<DS.varosveg-20||s>DS.cel+60,falu=s=>Math.abs(s-DS.badia)<330||Math.abs(s-DS.corvara)<260||Math.abs(s-DS.arabba)<240||Math.abs(s-DS.colle)<230,rajt=s=>s<172||s>L-262;
  const hago=[[DS.falzarego,90],[DS.valparola,130],[DS.gardena,110],[DS.sella,150],[DS.pordoi,110],[DS.giau,130],[8340,95]],nh=s=>hago.some(([a,b])=>Math.abs(s-a)<b);
  const mi=(s,sg)=>{if(rajt(s))return sg<0?"b":"s";const v=T.szelv(s,sg),i=Math.round(s/segLen)%N,kul=curv[i]>.0065&&(signedCurv[i]>0?1:-1)===sg;if(varos(s))return kul?"s":"";if(sg<0&&Math.abs(s-DS.valparola)<62)return"k";if(kul)return"s";if(v.up<-1.4)return zaj(s*.0021,sg*3+7)>.62&&!falu(s)?"k":"s";return"";};
  const kar=[],kof=[],fk=[],hap=[];
  for(const sg of[-1,1]){let s=0,k0="",db=0;const V=[];for(let q=0;q<L;q+=9.75)V.push(mi(q,sg));for(let i=1;i<V.length-1;i++)if(!V[i]&&V[i-1]&&V[i+1])V[i]=V[i-1];for(let i=0;i<V.length;){const k=V[i];let j=i;while(j<V.length&&j-i<14&&V[j]===k)j++;const a=i*9.75,e=Math.min(L,j*9.75);i=j;if(!k)continue;
      if(k==="s"){huzott(C,a,e,sg,[[E+2.36,.38],[E+2.28,.46],[E+2.36,.54],[E+2.36,.58],[E+2.28,.66],[E+2.36,.74]],horgany(),{name:"dolomiti-korlat",tav:low?420:700,lep:4.9});for(let q=a;q<e;q+=3.25)kar.push(sideSpot(q,sg,E+2.5));}
      if(k==="b")huzott(C,a,e,sg,[[E+2.62,-.2],[E+2.36,.12],[E+2.44,.34],[E+2.5,1.0],[E+2.74,1.0],[E+2.8,-.5]],betonfal(),{name:"dolomiti-betonfal",tav:700,lep:4.9,uv:1/6});
      if(k==="k")for(let q=a+.8;q<e;q+=2.3){const p=sideSpot(q,sg,E+2.72);kof.push({...p,y:p.y+.18});}}}
  {const g=new THREE.BoxGeometry(.11,1.05,.14);g.translate(0,.26,0);sok(C,g,horgany(),kar,300,"dolomiti-karo");kof.forEach(p=>{p.rot+=(r()-.5)*.5;p.sx=.95+r()*.35;p.sy=.50+r()*.22;p.sz=.44+r()*.14;p.y+=.1;});const k=tomb(5,true);sok(C,k,hegyAnyag(low),kof,480,"dolomiti-prellko",1);}
  /* terméskő támfalak a bevágások hegy felőli oldalán: a gardenai szerpentinen végig, a többi hágón szakaszosan; a végük a földbe fut */
  {const fal=any("tf",()=>new THREE.MeshStandardMaterial({map:kep("kofal"),normalMap:kep("kofal-n",false),color:0xd6d2c8,roughness:.95,side:THREE.DoubleSide}));let db=0;
   for(const sg of[-1,1]){let a=-1;const v=s=>{const u=T.szelv(s,sg).up,g=s>7420&&s<8480;return!mi(s,sg)&&!falu(s)&&!varos(s)&&(g?u>1.7:u>5&&T.szikla(s,1)>.25&&zaj(s*.006,sg*5+2)>.55);};
     for(let s=1000;s<L-900;s+=9.75){const k=v(s);if(k&&a<0)a=s;if((!k||s-a>200)&&a>=0){const s0=a,s1=s;a=k?s:-1;if(s1-s0<29)continue;db++;
       let teljes=1; /* az első hívás adja a kőmintázat hosszát: ott a teljes magasság kell */
       huzott(C,s0,s1,sg,q=>{const h=teljes?1:Math.min(1,Math.min(q-s0,s1-q)/14);teljes=0;const y=-.35+h*(Math.min(2.3,.75+T.szelv(q,sg).up*.17)+.35)+.12*(zaj(q*.4,3)-.5);return[[E+3.0,-.5],[E+3.12,y],[E+3.55,y+.04],[E+3.6,-.8]];},fal,{name:"dolomiti-tamfal",tav:low?420:760,lep:4.875,uv:.30});}}}C.stats.dolomiti.tamfal=db;}
  /* hókarók a hágóutakon, kilométerkövek */
  {const t=rajz(8,128,(x,w,h)=>{for(let i=0;i<8;i++){x.fillStyle=i%2?"#d8d6cf":"#b5161d";x.fillRect(0,i*16,w,16);}}),g=new THREE.CylinderGeometry(.03,.03,2.3,5);g.translate(0,1.0,0);const l=[];for(let s=900;s<L-900;s+=26)if(!falu(s)){const m=sampleAt(s);if(m.pos.y>95)for(const sg of[-1,1])l.push(sideSpot(s,sg,E+2.95));}sok(C,g,any("hk",()=>new THREE.MeshStandardMaterial({map:t,roughness:.6})),l,260,"dolomiti-hokaro");
   const kt=rajz(128,256,(x,w,h)=>{x.fillStyle="#ecebe4";x.fillRect(0,0,w,h);x.fillStyle="#8c1a1c";x.fillRect(0,0,w,70);x.fillStyle="#fff";x.font="700 44px Arial";x.textAlign="center";x.fillText("SS 48",w/2,52);}),kg=new THREE.BoxGeometry(.5,.95,.22);kg.translate(0,.42,0);const q=[];for(let s=1000;s<L-900;s+=1000)q.push(hely(s,1,E+3.4));sok(C,kg,any("km",()=>new THREE.MeshStandardMaterial({map:kt,roughness:.8})),q,220,"dolomiti-kmko");}
  await C.szunet();if(!C.el())return;
  /* ---------- fakerítés a hágókon és a faluszéleken, mögötte nézők ---------- */
  const ker=[];const kerit=(a,b,sg,o=E+5.2)=>{for(let s=a;s<b;s+=2.6){const p=hely(s,sg,o),q=hely(s+2.6,sg,o);if(!T.szabadO(p.x,p.z,.3)||T.ut(p.x,p.z)[0]<E+3.4)continue;ker.push({...p,sy:1,dy:q.y-p.y});}};
  for(const[a,b]of hago)for(const sg of[-1,1])if(a!==DS.valparola||sg>0)kerit(a-b*1.1,a+b*1.1,sg);for(const a of[DS.badia,DS.corvara,DS.arabba,DS.colle])for(const sg of[-1,1])kerit(a-330,a+330,sg,E+4.6);for(let s=1300;s<L-900;s+=900)kerit(s,s+240,zaj(s,3)>.5?1:-1,E+6.5);
  {const o=new THREE.BoxGeometry(.13,1.3,.13);o.translate(0,.4,0);sok(C,o,deszka(),ker,260,"dolomiti-kerites",1);const cel=new Map();for(const p of ker){const k=Math.floor(p.x/170)+","+Math.floor(p.z/170);if(!cel.has(k))cel.set(k,[]);cel.get(k).push(p);}const D=new THREE.Object3D(),g=new THREE.BoxGeometry(2.7,.13,.05);for(const l of cel.values()){const m=new THREE.InstancedMesh(g,deszka(),l.length*2);l.forEach((p,i)=>{const jx=Math.cos(p.rot),jz=-Math.sin(p.rot),t=sampleAt(p.idx*segLen).tan,e=jx*t.x+jz*t.z>0?1:-1;for(let j=0;j<2;j++){D.position.set(p.x+t.x*1.3,p.y+p.dy/2+.48+j*.42,p.z+t.z*1.3);D.rotation.set(0,p.rot,0);D.rotateZ(Math.atan2(p.dy,2.6)*e);D.updateMatrix();m.setMatrixAt(i*2+j,D.matrix);}});m.name="dolomiti-kerites";m.castShadow=!low;m.receiveShadow=true;m.userData.noMerge=true;m.computeBoundingSphere();C.rangedAdd(m,340);}}
  const allo=(s,sg,o,row=2)=>{const p=hely(s,sg,o),v=p.y-sampleAt(T.s2(s)).pos.y;if(Math.abs(v)<7&&T.szabadO(p.x,p.z,.3)&&T.ut(p.x,p.z)[0]>E+3.1)nep.push({x:p.x,y:p.y,z:p.z,row});};
  const kd=low?.45:1;for(const[a,b]of hago)for(let k=0;k<230*kd;k++)allo(a+(r()+r()-1)*b*1.15,r()<.5?-1:1,E+5.7+Math.pow(r(),2)*7,r()<.85?2:4);
  for(const a of[DS.badia,DS.corvara,DS.arabba,DS.colle])for(let k=0;k<150*kd;k++)allo(a+(r()+r()-1)*310,r()<.5?-1:1,E+5.1+Math.pow(r(),2)*5,r()<.8?2:4);
  for(let s=-430;s<DS.varosveg-40;s+=1)for(let k=0;k<(low?1:2);k++)if(r()<.8)allo(s,r()<.68?-1:1,E+3.7+Math.pow(r(),1.8)*4.4,r()<.8?2:4);
  for(let k=0;k<(low?150:420);k++)allo(-190+r()*260,r()<.75?-1:1,E+3.5+Math.pow(r(),1.4)*4.4,r()<.55?2:4);
  for(let k=0;k<(low?120:330);k++){const s=7560+r()*860,sg=(signedCurv[Math.round(s/segLen)%N]>0?1:-1)*(r()<.8?1:-1);allo(s,sg,E+4.4+Math.pow(r(),1.5)*8,r()<.7?2:4);}
  for(let i=0;i<N;i+=2){const s=i*segLen;if(curv[i]<.021||r()>.55)continue;const sg=signedCurv[i]>0?1:-1;for(let k=0;k<4*kd;k++)allo(s+r()*9,sg,E+4.2+Math.pow(r(),1.6)*7);}
  /* ---------- parkoló autók, lakóautók, büfék, sátrak ---------- */
  {const au=[],la=[],sa=[],bu=[],F=[0x9a1518,0x1c222c,0xb8bcc2,0x1f4a86,0xe4e2da,0x3a3d42,0x5d6a4a,0x14605a,0x8a929c,0xc7b590].map(h=>new THREE.Color(h));
   for(const p of T.parkol){for(let b=0;b<p.m;b++)for(let a=0;a<p.n;a++){if(r()<.14)continue;const q=loc(p,-p.w/2+(a+.5)*2.75+(r()-.5)*.25,-p.d/2+(b+.5)*5.4+(r()-.5)*.4),t={...q,y:p.y+.02,rot:p.rot+(r()<.5?0:Math.PI)+(r()-.5)*.05,c:F[Math.floor(r()*10)]};if(r()<.10&&p.m<2)la.push({...t,c:new THREE.Color(3.2,3.1,2.9)});else au.push(t);}
     for(let i=0;i<5+r()*7;i++){const q=loc(p,(r()-.5)*p.w,-p.d/2-.9-r()*1.1);nep.push({...q,y:p.y,row:r()<.5?2:4});}
     const q=loc(p,p.w/2+2.6,p.d/2-1);if(r()<.6&&T.ut(q.x,q.z)[0]>E+6)bu.push({...q,y:p.y,rot:p.rot,c:new THREE.Color(1.6,.10,.09)});}
   for(const[s,o]of[[-34,4.6],[-28,4.6],[8,4.6],[42,4.6],[48,4.6],[88,4.8],[104,4.8],[DS.varosveg-230,4.6],[DS.varosveg-170,4.6]]){const p=hely(s,-1,o+E*.0+E);if(T.szabadO(p.x,p.z,1.6)&&T.ut(p.x,p.z)[0]>E+4.2)sa.push({x:p.x,y:p.y,z:p.z,rot:p.rot,c:new THREE.Color(1.55,1.52,1.45),s:1});}
   if(au.length&&C.hasModel("d_auto"))C.putCells(au,q=>{const g=C.modelMesh("d_auto",q,{shadow:!low});for(const m of g.children)q.forEach((t,i)=>m.setColorAt(i,t.c));return g;},low?320:520);
   if(la.length)C.putCells(la,q=>C.propMesh("lakokocsi",q),520);if(bu.length)C.putCells(bu,q=>C.propMesh("bufe",q),420);if(sa.length)C.putCells(sa,q=>C.propMesh("pavilon",q),460);C.stats.dolomiti.auto=[au.length,la.length,bu.length,sa.length];}
  C.putCrowd(nep,37);C.stats.dolomiti.nep=nep.length;
  /* ---------- védőháló és hirdetőtáblák ---------- */
  const shim={...C,stats:{garda:C.stats.dolomiti}},Tsh={...T,szelv:(s,sg)=>({...T.szelv(s,sg),e:{cl:0}})};
  const foto=[[DS.sella-120,DS.sella+130,1],[DS.badia-230,DS.badia-60,1],[DS.colle-60,DS.colle+140,1],[DS.gardena-330,DS.gardena-160,-1]];
  epitHalo(shim,Tsh,{kell:(s,sg,kul)=>rajt(s)?1:varos(s)&&sg>0?zaj(s*.012,4)>.35?1:0:falu(s)&&kul?1:0,tabla:s=>true,anyag:any("tb",()=>markaAnyag(MARKA))});
  {const g=[];for(const[a,b,sg]of foto)for(let s=a;s<b;s+=3.9)g.push([s,sg]);const p=[],u=[],ix=[];for(const[s,sg]of g){const v=p.length/3,k=(Math.floor(s/3.9)*5+3)%8;for(const[q,h]of[[s+.05,.05],[s+3.85,.05],[s+.05,.98],[s+3.85,.98]]){const m=sampleAt(T.s2(q)),l=sg*(E+3.0);p.push(m.pos.x+m.side.x*l,m.pos.y+C.bankY(m.idx,sg*(E+2))+h,m.pos.z+m.side.z*l);}u.push(sg>0?1:0,1-(k+1)/8,sg>0?0:1,1-(k+1)/8,sg>0?1:0,1-k/8,sg>0?0:1,1-k/8);sg<0?ix.push(v,v+1,v+2,v+1,v+3,v+2):ix.push(v,v+2,v+1,v+1,v+2,v+3);}
    const q=new THREE.BufferGeometry();q.setAttribute("position",new THREE.Float32BufferAttribute(p,3));q.setAttribute("uv",new THREE.Float32BufferAttribute(u,2));q.setIndex(ix);q.computeVertexNormals();const o=new THREE.Mesh(q,any("tb"));o.name="dolomiti-reklam";o.userData.noMerge=true;C.G.add(o);}
  C.foglalt=T.foglalt;C.alag=()=>false;C.tiltott=()=>false;birok({...C,stats:{garda:C.stats.dolomiti}},Tsh);await C.szunet();if(!C.el())return;
  /* ---------- nyíltáblák és gumifal a hajtűkben, hágótáblák ---------- */
  const nyil=[],gumi=[];for(let i=0;i<N;i++){if(curv[i]<.019)continue;const s=i*segLen,sg=signedCurv[i]>0?1:-1;for(const d of[0,2.44])gumi.push({...sideSpot(T.s2(s+d),sg,E+1.75),c:Math.floor(s/9)%2?0xc8202c:0xf0ece2});if(i%2===0){const p=sideSpot(s,sg,E+2.8);nyil.push({...p,y:p.y+1.72,sx:sg>0?-1:1});}}
  C.putCells(gumi,l=>C.propMesh("gumifal",l),330);
  sok(C,new THREE.PlaneGeometry(2.4,1.15),any("ny",()=>new THREE.MeshStandardMaterial({map:rajz(256,128,(x,w,h)=>{x.fillStyle="#14161a";x.fillRect(0,0,w,h);x.fillStyle="#f4f1e8";for(let k=0;k<3;k++){const a=18+k*78;x.beginPath();x.moveTo(a,10);x.lineTo(a+34,10);x.lineTo(a+72,h/2);x.lineTo(a+34,h-10);x.lineTo(a,h-10);x.lineTo(a+38,h/2);x.fill();}}),roughness:.6,side:THREE.DoubleSide})),nyil,420,"dolomiti-nyil");
  {const tb=[["PASSO FALZAREGO","m 2105",1,DS.falzarego-34],["PASSO VALPAROLA","m 2192",1,DS.valparola-70],["PASSO GARDENA","m 2121",1,DS.gardena-22],["PASSO SELLA","m 2240",1,DS.sella-24],["PASSO PORDOI","m 2239",1,DS.pordoi-20],["PASSO GIAU","m 2236",1,DS.giau-24],["CORTINA D'AMPEZZO","",0,DS.cel+30],["BADIA","",0,DS.badia-330],["CORVARA","",0,DS.corvara-270],["ARABBA","",0,DS.arabba-250],["COLLE SANTA LUCIA","",0,DS.colle-240],["CINQUE TORRI","",1,DS.torri-160]],n=tb.length;
   const t=rajz(512,128*n,(x,w)=>tb.forEach(([a,b,k],i)=>{const y=i*128;x.fillStyle=k?"#6b3f1c":"#f4f3ee";x.fillRect(0,y,w,128);x.strokeStyle=k?"#fff":"#16181a";x.lineWidth=6;x.strokeRect(7,y+7,w-14,114);x.fillStyle=k?"#fff":"#16181a";x.textAlign="center";x.font="700 46px Arial,sans-serif";x.fillText(a,w/2,y+(b?62:80),w-40);if(b){x.font="600 34px Arial,sans-serif";x.fillText(b,w/2,y+106);}})),m=any("ht",()=>new THREE.MeshStandardMaterial({map:t,roughness:.55})),fa=deszka();
   tb.forEach(([,,,s],i)=>{const p=hely(s,1,E+3.5),q=sampleAt(s),g=new THREE.PlaneGeometry(3.2,.82),u=g.attributes.uv;for(let k=0;k<4;k++)u.setY(k,1-(i+1-u.getY(k))/n);const o=new THREE.Mesh(g,m);for(const x of[-1.35,1.35]){const v=new THREE.Mesh(new THREE.BoxGeometry(.14,3.5,.14),fa);v.position.set(x,-1.1,-.1);v.userData.noMerge=true;o.add(v);}const c=new THREE.Mesh(new THREE.BoxGeometry(3.5,1.05,.08),fa);c.position.z=-.20;c.userData.noMerge=true;o.add(c);o.position.set(p.x,q.pos.y+2.75,p.z);o.rotation.y=Math.atan2(-q.tan.x,-q.tan.z);o.name="dolomiti-tabla";o.userData.noMerge=true;egyedul(o,340);});}
  /* zászlók és lámpák a városban */
  {const z=[],k=[];for(let s=DS.cel-L+90;s<DS.varosveg-60;s+=19)for(const sg of[-1,1]){if(sg>0&&s>-262&&s<100)continue;const p=hely(s,sg,E+3.6);(Math.round(s/19)%2?z:k).push({...p,s:1,rot:p.rot+Math.PI/2,ut:s});}T.lampak=k.map(p=>({x:p.x,y:p.y,z:p.z,s:p.ut}));if(C.hasModel("zaszlo_toll"))C.putCells(z,l=>C.modelMesh("zaszlo_toll",l),360);if(C.hasModel("kandelaber"))C.putCells(k,l=>C.modelMesh("kandelaber",l,{kozel:3,tav:45}),520);}
  /* ---------- felvonók ---------- */
  /* a kötél az oszlopok fején fut: egyenes vonalban, de sehol sem mélyebben, mint 13 m a talaj fölött */
  const vonal=(s,sg,o,cx,cz,ch,db,oszl,kab="d_kabin",v=7)=>{const p=hely(s,sg,o),a=new THREE.Vector3(p.x,p.y+6.4,p.z),b=new THREE.Vector3(cx,ch,cz),d=b.clone().sub(a),V=Math.hypot(d.x,d.z),ol=new THREE.Vector3(-d.z,0,d.x).normalize().multiplyScalar(3.4),lab=[],T_=[0],Y_=[a.y],fu=(x,z)=>T.fold(x,z)+T.tomeg(x,z);
    for(let i=1;i<=oszl;i++){const t=i/(oszl+1),x=a.x+d.x*t,z=a.z+d.z*t,h=fu(x,z);if(T.ut(x,z)[0]<E+6)continue;const y=Math.min(h+20,Math.max(h+13,a.y+d.y*t));lab.push({x,y:y-20,z,rot:Math.atan2(d.x,d.z)});T_.push(t);Y_.push(y);}T_.push(1);Y_.push(b.y);
    const at=t=>{let i=0;while(i<T_.length-2&&t>T_[i+1])i++;const u=(t-T_[i])/(T_[i+1]-T_[i]),q=(T_[i+1]-T_[i])*V;return Y_[i]+(Y_[i+1]-Y_[i])*u-4*u*(1-u)*q*.016;};
    /* nyiladék az erdőben a kötél alatt; a legkisebb szabad magasság az út fölött */
    let sz=99;for(let q=0;q<=V;q+=9){const t=q/V,x=a.x+d.x*t,z=a.z+d.z*t,[u,n]=T.ut(x,z);if(u<E+3)sz=Math.min(sz,at(t)-C.samples[n].y);if(u>E+13)T.foglalt.push({x,z,r:8});}(C.stats.dolomiti.kotel||(C.stats.dolomiti.kotel=[])).push(+sz.toFixed(1));
    if(C.hasModel("d_pilon")&&lab.length)C.rangedAdd(C.modelMesh("d_pilon",lab),low?1200:2600);const P=[];for(const k of[-1,1])for(let i=0;i<60;i++)for(const t of[i/60,(i+1)/60])P.push(a.x+d.x*t+ol.x*k,at(t),a.z+d.z*t+ol.z*k);
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(P,3));const l=new THREE.LineSegments(g,any("kot",()=>new THREE.LineBasicMaterial({color:0x23272a})));l.name="dolomiti-kotel";
    {const q=[],n=48,R=kab==="d_kabin"?.032:.05;for(const k of[-1,1])for(let i=0;i<n;i++){const P_=t=>[a.x+d.x*t+ol.x*k,at(t),a.z+d.z*t+ol.z*k],A=P_(i/n),B=P_((i+1)/n),e=ol.clone().normalize().multiplyScalar(R);for(const[ux,uy,uz]of[[e.x,0,e.z],[0,R,0]]){const w=[[A,-1],[B,-1],[B,1],[A,-1],[B,1],[A,1]];for(const[c,f]of w)q.push(c[0]+ux*f,c[1]+uy*f,c[2]+uz*f);}}
     const f=new THREE.BufferGeometry();f.setAttribute("position",new THREE.Float32BufferAttribute(q,3));const m=new THREE.Mesh(f,any("ko2",()=>new THREE.MeshBasicMaterial({color:0x1d2023,side:THREE.DoubleSide})));m.name="dolomiti-kotel-uj-";m.userData.noMerge=true;C.rangedAdd(m,900);}l.userData.noMerge=true;C.rangedAdd(l,1500);
    if(!C.hasModel(kab))return;const kl=Array.from({length:db},()=>({x:a.x,y:a.y,z:a.z,rot:Math.atan2(d.x,d.z)})),K=C.modelMesh(kab,kl),D=new THREE.Object3D();K.traverse(m=>{m.frustumCulled=false;});C.rangedAdd(K,low?1200:2400);let u=0;
    C.anims.push(t=>{if(!K.visible)return;for(let i=0;i<db;i++){let f=((t*v/V/2+i/db)%1)*2,k=1;if(f>1){f=2-f;k=-1;}D.position.set(a.x+d.x*f+ol.x*k,at(f)+Math.sin(t*1.3+i)*.05,a.z+d.z*f+ol.z*k);D.rotation.set(0,kl[i].rot,Math.sin(t*.8+i*2)*.025);D.updateMatrix();K.children.forEach(m=>{m.setMatrixAt(i,D.matrix);m.instanceMatrix.needsUpdate=true;});}});};
  /* a Falzarego felvonója a bal oldali állomásról az út fölött megy a Lagazuoi peremére, a tetején állomásépülettel */
  {const p=hely(DS.falzarego-60,-1,E+20);let J=null;for(let x=560;x<=980;x+=20)for(let z=-700;z<=-300;z+=20){const h=q=>T.racs(x+q[0],z+q[1])+T.tomeg(x+q[0],z+q[1]),y=h([0,0]),l=Math.max(...[[20,0],[-20,0],[0,20],[0,-20]].map(q=>Math.abs(h(q)-y))),D=Math.hypot(x-p.x,z-p.z);if(l>22||T.tomeg(x,z)<60)continue;const e=y-l*2-D*.22;if(!J||e>J.e)J={e,x,z,y};}
   if(J){const f=Math.atan2(p.x-J.x,p.z-J.z);C.rangedAdd(C.modelMesh("d_allomas",[{x:J.x,y:J.y-3,z:J.z,rot:f}]),low?1200:2400);vonal(DS.falzarego-60,-1,E+20,J.x+Math.sin(f)*7,J.z+Math.cos(f)*7,J.y+3.4,6,0,"d_kabinp",6);}C.stats.dolomiti.csucs=J&&[J.x,Math.round(J.y),J.z];}
  vonal(8545,-1,E+20,-1500,-742,T.racs(-1500,-742)+9,16,6);vonal(DS.gardena-55,-1,E+20,-2230+34,-1204,T.racs(-2196,-1204)+150,14,3);vonal(DS.pordoi+42,-1,E+20,-1950,300,T.racs(-1950,300)+300,6,1);
  celFenyek(C,T,T.lampak);
  /* piros és zöld füst a célnál, ha beesteledett */
  {const n=low?260:640,F=T.fustok,p=new Float32Array(n*3),a=new Float32Array(n*4);for(let i=0;i<n;i++){const q=F[i%F.length];p.set(q.slice(0,3),i*3);a.set([r(),r(),r(),q[3]],i*4);}
   const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(p,3));g.setAttribute("aF",new THREE.BufferAttribute(a,4));g.computeBoundingSphere();g.boundingSphere.radius+=30;
   const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:{value:0},uA:FENY},vertexShader:"attribute vec4 aF;uniform float uT,uA;varying vec4 vF;void main(){float t=fract(uT*.12+aF.x);vF=vec4(aF.w,t,aF.y,uA);vec3 q=position+vec3(sin(aF.y*6.28)*t*4.+t*7.,t*9.+sin(t*9.+aF.z*6.)*.5,cos(aF.y*6.28)*t*4.);vec4 v=modelViewMatrix*vec4(q,1.);gl_Position=uA>.05?projectionMatrix*v:vec4(2.,2.,2.,1.);gl_PointSize=clamp((1.2+t*6.5)*760./max(1.,-v.z),2.,420.);}",
    fragmentShader:"varying vec4 vF;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float z(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){vec2 p=gl_PointCoord*2.-1.;float d=1.-dot(p,p);if(d<0.)discard;vec2 q=p*(1.4+vF.y)+vF.z*37.;float n=z(q*1.6)*.55+z(q*3.7)*.30+z(q*8.)*.15;d*=smoothstep(.30,.72,n+.18*d);vec3 c=vF.x>.5?vec3(.05,.42,.13):vec3(.62,.04,.05);c=mix(c*2.6,mix(c*1.25,vec3(.42,.32,.36),.62),smoothstep(0.,.42,vF.y))*(.72+.5*n);gl_FragColor=vec4(c,d*.27*(1.-vF.y)*smoothstep(0.,.03,vF.y)*vF.w);}"}),o=new THREE.Points(g,m);o.name="dolomiti-fust";o.renderOrder=6;o.userData.noMerge=true;C.rangedAdd(o,900);C.anims.push(t=>{m.uniforms.uT.value=t;});}
  /* sasok köröznek a hágók fölött */
  {const v=[],T2=(...q)=>v.push(...q.flat()),f=[0,0,.42],h=[0,0,-.5];for(const k of[-1,1]){T2([0,.03,.22],[k*.55,.10,.26],[0,.02,-.16],[k*.55,.10,.26],[k*.5,.08,-.18],[0,.02,-.16],[k*.55,.10,.26],[k*1.05,.07,.10],[k*.5,.08,-.18],[k*1.05,.07,.10],[k*.98,.05,-.16],[k*.5,.08,-.18]);T2(f,[k*.09,0,.05],[0,.07,0],[k*.09,0,.05],h,[0,.07,0]);T2([0,0,-.3],[k*.17,.01,-.66],[0,0,-.62]);}
   const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(v,3));g.computeVertexNormals();const m=any("sas",()=>new THREE.MeshStandardMaterial({color:0x2c2119,roughness:.9,side:THREE.DoubleSide}));
   for(const[s,sg,o,H,R]of[[DS.pordoi+90,1,46,24,26],[DS.valparola+150,-1,60,34,38],[DS.giau+60,-1,70,30,34],[DS.sella+150,1,60,34,30]]){const p=sideSpot(s,sg,E+o),q=new THREE.Group(),b=new THREE.Mesh(g,m);b.scale.setScalar(1.5);b.userData.noMerge=true;b.frustumCulled=false;q.add(b);q.position.set(p.x,p.y+H,p.z);q.name="dolomiti-sas";q.userData.noMerge=true;C.rangedAdd(q,480);C.anims.push(t=>{if(!q.visible)return;const a=t*.24+s,w=Math.max(0,Math.sin(t*.5+s)-.6)*Math.sin(t*9);b.position.set(Math.cos(a)*R,Math.sin(t*.31+s)*3+w*.25,Math.sin(a)*R);b.rotation.set(0,-a,.32,"YXZ");b.scale.y=1.5*(1+w*4);});}}
  /* tehenek a réteken */
  {const l=[];for(const[s,sg,db]of[[DS.giau-90,-1,9],[DS.giau+120,1,7],[DS.sella-170,-1,8],[DS.gardena+190,-1,7],[DS.pordoi+190,1,6],[DS.badia-420,1,8],[DS.pocol-330,-1,7],[DS.torri-300,1,6]])for(let k=0;k<db;k++){const p=hely(s+(r()-.5)*70,sg,E+15+r()*34);if(T.szabadO(p.x,p.z,1.6)&&T.tomeg(p.x,p.z)<3)l.push({x:p.x,y:T.fold(p.x,p.z)-.03,z:p.z,rot:r()*6.28,s:.92+r()*.2});}if(C.hasModel("d_tehen"))C.putCells(l,q=>C.modelMesh("d_tehen",q),low?300:560);C.stats.dolomiti.tehen=l.length;}
  /* kerti fák az utcákban */
  for(const h of T.haz)if(VILLA.includes(h.n)&&h.n!=="pajta")for(let k=0;k<2;k++){const a=r()*6.28,q=MER[h.n],R=Math.max(...q)*.62+2+r()*7,x=h.x+Math.cos(a)*R,z=h.z+Math.sin(a)*R;if(T.ut(x,z)[0]>E+7&&T.szabadO(x,z,1.2))T.kerti.push([x,z,.55+r()*.35]);}
}
