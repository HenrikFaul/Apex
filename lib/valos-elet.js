/* Élet a mért világpályák körül: hőlégballonok, pálmasorok fényfüzérrel, sátortáborok, kempingek, néződombok, lampionok és fénykapuk az út fölött,
   éjjel a város fényei és derengése a látóhatáron. A modelleket a scripts/props/vilag_modellek.py készíti; a leírásokat a lib/valos-vilag.js ELET táblája adja. */
import * as THREE from "three";
import {borit,vizTav} from "./valos.js";
import {hazRajta} from "./valos-hazak.js";
import {fairyLights} from "./street.js";
import {palmak} from "./rio-fak.js";
import {tart} from "./garda-kozos.js";
import {propU} from "./props.js";
const szabad=(C,x,z,r,ut)=>C.tav(x,z)[0]>ut&&!hazRajta(x,z,r)&&borit(x,z)!==80&&vizTav(x,z)<-r&&!C.zonak.some(q=>(q.x-x)**2+(q.z-z)**2<(q.r+r)**2);
/* egymástól távoli, r sugarú üres helyek a pálya mentén; az eleje a pálya felé néz */
function helyek(C,r,db,mag,tol,ig,koz=260){
  const v=C.rng(mag),l=[],lep=C.trackLen/Math.max(1,db*7);
  for(let k=0;k<3&&l.length<db;k++)for(let s=v()*lep;s<C.trackLen&&l.length<db;s+=lep*(.7+v()*.6)){
    const g=v()<.5?-1:1,p=C.sideSpot(s,g,C.W/2+C.wall+tol+r+v()*(ig-tol));if(l.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<koz)||!szabad(C,p.x,p.z,r,C.W/2+C.wall+tol+r-2))continue;
    let jo=1;for(let i=0;i<8&&jo;i++)if(Math.abs(C.talaj(p.x+Math.cos(i*.785)*r,p.z+Math.sin(i*.785)*r)-C.talaj(p.x,p.z))>r*.14)jo=0;if(!jo)continue;
    l.push({x:p.x,z:p.z,y:C.talaj(p.x,p.z),rot:p.rot,s0:s,g});}
  return l;}
const elt=(h,a,b)=>{const c=Math.cos(h.rot),q=Math.sin(h.rot);return[h.x+c*a+q*b,h.z-q*a+c*b];}; /* a: oldalra, b: a pálya felé */
/* az út fölé kifeszített tárgy a kért hely közelében, ahol elfér */
function folott(C,n,hol,meret,o={}){
  const l=[];for(const f of hol){let j=null;for(let k=0;k<28&&!j;k++){const s=((f*C.trackLen+(k&1?-1:1)*Math.ceil(k/2)*12)%C.trackLen+C.trackLen)%C.trackLen,a=C.sideSpot(s,1,C.W/2+C.wall+2.6),b=C.sideSpot(s,-1,C.W/2+C.wall+2.6),w=Math.hypot(a.x-b.x,a.z-b.z);
    if(w>(o.max||58)||hazRajta(a.x,a.z,3)||hazRajta(b.x,b.z,3)||Math.abs(a.y-b.y)>1.6)continue;j={x:(a.x+b.x)/2,z:(a.z+b.z)/2,y:Math.min(a.y,b.y)-.2,rot:Math.atan2(-(b.z-a.z),b.x-a.x),s:w/meret,a,b};}
    if(j){l.push(j);C.zonak.push({x:j.a.x,z:j.a.z,r:4},{x:j.b.x,z:j.b.z,r:4});}}
  if(l.length)C.G.add(C.modelMesh(n,l,{shadow:false,kozel:C.low?0:2,tav:220}));}
function nep(C,L,h,db,r,szel,mely,elo=0){for(let i=0;i<db;i++){const[x,z]=elt(h,(r()-.5)*szel,elo-r()*mely);if(hazRajta(x,z,.5))continue;L.push({x,y:C.talaj(x,z),z,row:r()<.45?0:2});}}
/* éjjeli fénypontok a távolban: utcák rácsa */
const pont=()=>tart(new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uT:propU.time},
  vertexShader:"attribute vec4 aC;uniform float uT;varying vec3 vC;void main(){vec4 v=modelViewMatrix*vec4(position,1.);float d=-v.z;vC=aC.rgb*(.82+.18*sin(uT*(1.+aC.w*3.)+aC.w*60.))*exp(-d*.00022)*smoothstep(160.,420.,d);gl_Position=projectionMatrix*v;gl_PointSize=clamp(5200./max(d,1.),1.8,6.);}",
  fragmentShader:"varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*pow(max(0.,1.-d),1.6),1.);}"}));
/* éjjel látszik, napközben nem: az idő futam közben is válthat */
function ejjeli(C,o){o.visible=false;C.G.add(o);C.anims.push(()=>{o.visible=propU.night.value>.6;});}
/* a toronyházak szélessége, mélysége, magassága; ablakfények a pálya felé néző oldalukon */
const TORONY={t1:[46,38,270],t2:[44,30,215],t3:[26,20,122],t4:[34,28,120],t5:[40,28,235],t6:[34,17,58]};
function varosfeny(C,l){
  const p=[],c=[],r=C.rng(5521),m=1880;
  for(const q of C.tornyok||[]){const[w,d,h]=TORONY[q.t],co=Math.cos(q.rot),si=Math.sin(q.rot),e=Math.hypot(q.x,q.z),fx=-q.x/e,fz=-q.z/e,hu=r();
    for(const[nx,nz,a,b]of[[0,1,w,d],[0,-1,w,d],[1,0,d,w],[-1,0,d,w]]){const vx=co*nx+si*nz,vz=-si*nx+co*nz;if(vx*fx+vz*fz<.22)continue;const n=Math.max(3,Math.round(a/9)),k=Math.round(h*q.s/(e<1700?9:13));
      for(let i=0;i<n;i++)for(let j=1;j<k;j++){if(r()>.42)continue;const u=((i+.5)/n-.5)*a*q.s*.92,o=(b/2+1.6)*q.s,z=.55+r()*.9;p.push(q.x+vx*o+vz*u,q.y+j*h*q.s/k,q.z+vz*o-vx*u);c.push(...(r()<.74+hu*.2?[1.0*z,.68*z,.34*z]:[.62*z,.82*z,1.0*z]),r());}}
    if(h*q.s>90){p.push(q.x,q.y+h*q.s*1.06,q.z);c.push(2.6,.12,.08,r());}}
  for(const[x0,z0,Rx,Rz,db]of l)for(let i=0;i<db;i++){const f=r()*6.283,q=Math.sqrt(r());let a=Math.cos(f)*q*Rx,b=Math.sin(f)*q*Rz;if(r()<.72){if(r()<.5)a=Math.round(a/120)*120;else b=Math.round(b/120)*120;}const x=x0+a*.94+b*.34,z=z0-a*.34+b*.94;if(C.tav(x,z)[0]<190)continue;
    const d=Math.hypot(x,z),k=d>m?m/d:1,w=r();p.push(x,C.talaj(x*k,z*k)+5+(r()<.3?r()*46:r()*9),z);const e=.5+r()*1.3;c.push(...(w<.62?[1.0*e,.60*e,.24*e]:w<.9?[.95*e,.90*e,.74*e]:w<.96?[.45*e,.75*e,1.1*e]:[1.1*e,.16*e,.12*e]),r());}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("aC",new THREE.Float32BufferAttribute(c,4));const o=new THREE.Points(g,pont());o.name="uj-varosfeny";o.userData.noMerge=true;o.frustumCulled=false;o.renderOrder=4;ejjeli(C,o);}
/* derengés az ég alján: [irány x, z, félszélesség rad, magasság m, erő, szín] */
function dereng(C,l){
  const n=l.length,g=new THREE.CylinderGeometry(6400,6400,2600,64,1,true);g.translate(0,1180,0);
  const m=tart(new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.BackSide,blending:THREE.AdditiveBlending,uniforms:{uA:{value:l.map(q=>new THREE.Vector4(Math.atan2(q[1],q[0]),q[2],q[3],q[4]))},uS:{value:l.map(q=>new THREE.Color(q[5]))}},
    vertexShader:"varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`uniform vec4 uA[${n}];uniform vec3 uS[${n}];varying vec3 vP;void main(){float a=atan(vP.z,vP.x),h=max(vP.y,0.);vec3 c=vec3(0.);for(int i=0;i<${n};i++){float d=abs(mod(a-uA[i].x+3.14159265,6.2831853)-3.14159265)/uA[i].y;c+=uS[i]*uA[i].w*exp(-d*d)*exp(-h/uA[i].z);}
 c*=smoothstep(2480.,1500.,vP.y);c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.0012;gl_FragColor=vec4(max(c,0.),1.);}`}));
  const o=new THREE.Mesh(g,m);o.name="uj-dereng";o.userData.noMerge=true;o.frustumCulled=false;o.renderOrder=-1;ejjeli(C,o);}
/* szabad kilátás egy nevezetességre: a menetirányban előrenéző sofőr és a cél közé nem kerül fa */
export function kilatas(C,x,z,{tol=90,ig=620,elore=.6,hossz=260,koz=[30,62,100,145,195]}={}){
  let jo=[],akt=[];for(let s=0;s<C.trackLen*1.2;s+=20){const m=C.sampleAt(s%C.trackLen),dx=x-m.pos.x,dz=z-m.pos.z,d=Math.hypot(dx,dz),e=(dx*m.tan.x+dz*m.tan.z)/d;if(d>tol&&d<ig&&e>elore)akt.push([m.pos.x,m.pos.z,dx/d,dz/d,d]);else{if(akt.length>jo.length)jo=akt;akt=[];}}
  if(akt.length>jo.length)jo=akt;const n=Math.round(hossz/20);jo=jo.slice(-n);for(const[a,b,u,v,d]of jo)for(const k of koz)if(k<d-40)C.zonak.push({x:a+u*k,z:b+v*k,r:9+k*.09});return jo.length;}
export async function elet(C,E){
  const r=C.rng(40127),N=[],low=C.low;
  if(E.kapu)folott(C,"w_feniv",E.kapu,44);
  if(E.lampion)folott(C,"w_lampion",E.lampion,44);
  /* sátortábor: két-három sátorsor, előtte emberek */
  if(E.sator){const l=[];for(const h of helyek(C,24,low?Math.ceil(E.sator*.6):E.sator,611,9,46)){C.zonak.push({x:h.x,z:h.z,r:27});for(let k=0;k<2;k++){const[x,z]=elt(h,0,8-k*19);l.push({x,z,y:C.talaj(x,z)-.05,rot:h.rot,s:1});}nep(C,N,h,low?10:26,r,36,5,22);}
    if(l.length)C.G.add(C.modelMesh("w_sator",l,{shadow:!low,kozel:low?0:3,tav:120}));}
  /* kemping: lakókocsik sorban, mellettük pavilon és emberek */
  if(E.kemping){const la=[],pa=[];for(const h of helyek(C,30,low?Math.ceil(E.kemping*.6):E.kemping,877,8,70)){C.zonak.push({x:h.x,z:h.z,r:32});for(let j=0;j<3;j++)for(let i=0;i<5;i++){if(r()<.16)continue;const[x,z]=elt(h,(i-2)*10+(r()-.5)*1.6,18-j*17);if(hazRajta(x,z,3))continue;(r()<.72?la:pa).push({x,z,y:C.talaj(x,z),rot:h.rot+(r()<.5?0:Math.PI)+(r()-.5)*.16,s:1});}nep(C,N,h,low?12:34,r,48,46,26);}
    if(la.length)C.putCells(la,q=>C.propMesh("lakokocsi",q),620);if(pa.length)C.putCells(pa,q=>C.propMesh("pavilon",q),520);}
  /* néződomb: tömeg a füvön, közvetlenül a korlát mögött */
  if(E.domb)for(const h of helyek(C,13,low?Math.ceil(E.domb*.6):E.domb,1291,3,12,190)){C.zonak.push({x:h.x,z:h.z,r:17});nep(C,N,h,low?26:68,r,34,22,11);}
  if(N.length)C.putCrowd(N,43);await C.szunet();if(!C.el())return;
  /* pálmasorok: [kezdet, vég] a kör arányában, oldalanként */
  if(E.palma){const l=[],k=E.palmaKoz||17;for(const[a,b,old]of E.palma)for(const g of old?[old]:[-1,1])for(let s=a*C.trackLen;s<b*C.trackLen;s+=k){const p=C.sideSpot(s,g,C.W/2+C.wall+3.4);if(!szabad(C,p.x,p.z,.8,C.W/2+C.wall+1.6))continue;const q=r();l.push({x:p.x,y:p.y-.25,z:p.z,h:9.5+q*3.2,w:.92+r()*.2,c:[.86+r()*.2,.88+r()*.16,.60+r()*.14]});}
    if(l.length){await palmak(C,l);if(!C.el())return;ejjeli(C,fairyLights(l.map(t=>({x:t.x,y:t.y,z:t.z,h:t.h*.58}))));C.stats.palmasor=l.length;}}
  if(E.ballon){const F=["w_holeg_a","w_holeg_b","w_holeg_c"],l=[[],[],[]],db=E.ballon;for(let i=0;i<db;i++){const m=C.sampleAt(C.trackLen*(i+.2+r()*.6)/db),g=i%2?-1:1,o=170+r()*330,x=m.pos.x+m.side.x*g*o+m.tan.x*200,z=m.pos.z+m.side.z*g*o+m.tan.z*200;l[i%3].push({x,z,y:m.pos.y+48+r()*150,rot:r()*6.283,s:1.05+r()*.35});}
    l.forEach((q,i)=>{if(!q.length)return;const G=C.modelMesh(F[i],q,{shadow:false});G.traverse(o=>{o.frustumCulled=false;});C.G.add(G);C.anims.push(t=>{G.visible=propU.night.value<.2&&propU.rain.value<.5&&propU.snow.value<.5;G.position.set(Math.sin(t*.021+i*2)*26,Math.sin(t*.11+i*1.7)*3.4,Math.cos(t*.017+i)*22);});});}
  if(E.fenyek||C.tornyok)varosfeny(C,E.fenyek||[]);if(E.dereng)dereng(C,E.dereng);
}
export const eletModellek=E=>k=>[...(E.kapu?["w_feniv"]:[]),...(E.lampion?["w_lampion"]:[]),...(E.sator?k?["w_sator_lod1"]:["w_sator","w_sator_lod1"]:[]),...(E.ballon?["w_holeg_a","w_holeg_b","w_holeg_c"]:[])];
