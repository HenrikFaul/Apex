/* A mért pályák valódi környéke: épületek alaprajza, lelátók, boxutca, utak a helyükön (assets/tex/valos/<id>-h.bin, készítője: scripts/props/valos_hazak.py).
   © OpenStreetMap contributors (ODbL), Overture Maps. A homlokzatok csempéi: assets/props/facades.webp (props.js). */
import * as THREE from "three";
import {propU,facade} from "./props.js";
import {KIHAGY} from "./valos-vilag.js";
import {MARKA} from "./marka.js";
import {VAROS} from "./valos-varos.js";
import {valosVan,valosKozel,valosTerepY,vizTav} from "./valos.js";
/* h: házak homlokzatcsempéi (facades.webp, 0-15) · f: falszínek · r: tetőszínek · l: lapostető aránya · t: toronyházak csempéi */
const VK=[0xffffff,0xf2e8d8,0xe8dcc8],ZS=0x55585e,CS=0xa8553a,BA=0x6a4436,S={
 spa:{h:[2,4,10],f:[0xf4f0e8,0xdcd6cc,0xffffff],r:[0x3c4047,0x474a50,0x5a4a44],l:.08,t:[0,7]},
 silverstone:{h:[4,4,10],f:[0xfff2e6,0xe8d4c4,0xf4ece0],r:[0x6e4a3c,0x5c4a44,0x7a5a48],l:.1,t:[0,1]},
 monza:{h:[3,10,3],f:[0xfff0d8,0xf4d8b0,0xffe0c8,0xf0e8d8],r:[CS,0x9a4c34,0xb46646],l:.2,t:[5,7,10]},
 imola:{h:[3,10,3],f:[0xfff0d0,0xf4d0a0,0xf0d8c0,0xe8c8b0],r:[CS,0x9a4c34,0xb46646],l:.15,t:[5,7,10]},
 suzuka:{h:[6,10,6],f:[0xffffff,0xeeeae0,0xe0dcd4],r:[0x3f4a5a,0x5a5e64,0x6a4a40,0x34383e],l:.25,t:[0,5,6]},
 "red-bull-ring":{h:[10,3,10],f:[0xffffff,0xfaf2e2,0xf4e4c4],r:[0x6e4334,0x5a4038,0x7c5240],l:.05,t:[7,0]},
 zandvoort:{h:[4,4,10],f:[0xf8e0d0,0xfff4ec,0xe8d0c0],r:[0xa8583a,0x4a4c52,0x8a4a38],l:.3,t:[7,0,5]},
 "le-mans":{h:[2,10,10],f:[0xfff8ec,0xf4ecdc,0xf0e4d0],r:[0x8a4e3a,0x50545c,0x9a5c44],l:.12,t:[7,0,10]},
 "nurburgring-gt":{h:[10,2,10],f:[0xffffff,0xfaf4ea,0xf0ece4],r:[0x3a3d44,0x44464c,0x6a4238],l:.06,t:[0,7]},
 daytona:{h:[10,0,10],f:[0xfaf0e0,0xf0e0cc,0xffffff],r:[0x7a7874,0x8c8478,0x9a8a78],l:.5,t:[1,9,7]},
 interlagos:{h:[6,10,5],f:[0xfff0e0,0xf0d0b0,0xe0e4e8,0xd8b8a0,0xf4e8a8],r:[0xb0603e,0x9a5a42,0x8a8682],l:.4,t:[5,7,0,10]},
 cota:{h:[10,4,10],f:[0xf4ead8,0xe8dcc8,0xffffff],r:[0x6e6a66,0x7e766c,0x5c4c44],l:.25,t:[1,0]},
 bahrain:{h:[8,6,10],f:[0xfff4e0,0xf4e4c8,0xffffff],r:[0xc8bca4,0xb8ac98],l:1,t:[9,1,11]},
 qatar:{h:[8,6,10],f:[0xfff6e6,0xf4e8d0,0xffffff],r:[0xd0c4ac,0xc0b49c],l:1,t:[9,1,11]},
 jeddah:{h:[8,6,10],f:[0xfff6e6,0xf4e8d0,0xffffff],r:[0xd0c4ac,0xc0b49c],l:1,t:[9,1,11]},
 melbourne:{h:[4,10,10],f:[0xf8e4d4,0xfff8ec,0xf0e4d4],r:[0x8a4636,0x5c6066,0x6e4a40],l:.15,t:[1,7,9,0]},
 shanghai:{h:[5,6,0],f:[0xffffff,0xf0ece4,0xe4e0da],r:[0x8a8682,0x4a5a70,0x7a5048],l:.6,t:[5,6,0,1]},
 miami:{h:[10,10,6],f:[0xffffff,0xfaf0e4,0xffe8dc,0xe8f4f0],r:[0xc8b8a4,0xa88470,0x8c8884],l:.35,t:[7,9,1]},
 barcelona:{h:[3,10,3],f:[0xfff0d8,0xf4dcbc,0xf0d0b0],r:[CS,0xa85c40,0xb87050],l:.35,t:[5,7,10]},
 montreal:{h:[4,0,4],f:[0xf4dccc,0xe8d0c0,0xf0ece6],r:[0x55585c,0x4a4a4e,0x6c5c54],l:.5,t:[1,0,7]},
 monaco:{h:[3,2,3],f:[0xfff0d8,0xf8dcb8,0xffe4c8,0xf4ecd8,0xf6d0b0],r:[0xb8643e,0xa85a3c,0xc4b8a4],l:.6,t:[7,5,7]},
 "las-vegas":{h:[10,1,10],f:[0xf4e6cc,0xe8d6b8,0xfff4e4],r:[0xb8a890,0xa89880,0xc4b8a4],l:.9,t:[1,9,11,7]},
 "abu-dhabi":{h:[8,6,10],f:[0xfff6e6,0xf4e8d0,0xffffff],r:[0xd0c4ac,0xc0b49c],l:1,t:[9,1,0]},
 singapore:{h:[6,5,10],f:[0xffffff,0xf4eee0,0xe8ece8],r:[0xa89c90,0x9a5a42,0x8a8682],l:.7,t:[1,9,0,6]},
 baku:{h:[8,2,8],f:[0xf4e4c4,0xe8d4ac,0xfff0d8],r:[0xa8583a,0x9a8a78,0xb4a48c],l:.7,t:[4,7,8]},
 hungaroring:{h:[4,10,4],f:[0xfff8ec,0xf8e8c8,0xf4dcc0,0xf0f0e4],r:[0x9a4a34,0x8a4636,0x6e4a40],l:.08,t:[7,0]},
 "mexico-city":{h:[6,10,5],f:[0xffe8d0,0xf8c8a0,0xe8f0e4,0xf4e0a0,0xe8c0b0],r:[0xa89c90,0x98908a,0xa8644a],l:.85,t:[5,0,1]}};
let D=null,R=null;
export const hazVan=()=>!!D&&valosVan();
export const hazBox=()=>hazVan()?D.box:1; /* a boxutca oldala: 1 a menetirány szerint jobbra, -1 balra */
export async function hazBe(id){
  D=R=null;if(!S[id])return null;const r=await fetch("./assets/tex/valos/"+id+"-h.bin");if(!r.ok)throw new Error(id+"-h.bin: "+r.status);
  const q=JSON.parse(await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).text()),pt=(a,n)=>{let x=a[n],z=a[n+1];const c=[[x*.2,z*.2]];for(let i=n+2;i<a.length;i+=2){x+=a[i];z+=a[i+1];c.push([x*.2,z*.2]);}return c;};
  const ki=h=>(KIHAGY[id]||[]).some(k=>Math.hypot(h.x-k.x,h.z-k.z)<k.r),ma=t=>({...t,h:t.h.filter(h=>!ki(h)),sajat:VAROS[id]?t.h.filter(ki):[]}); /* sajat: ezek helyén a játék saját modellje áll */
  return ma({id,box:q.box,u:q.u.map(a=>({t:a[0],w:a[1]/2,c:pt(a,2)})),h:q.h.map(a=>{const c=pt(a,3);let x=0,z=0;for(const p of c){x+=p[0]/c.length;z+=p[1]/c.length;}return{t:a[0],H:a[1]/2,s:(a[2]+.5)/97,c,x,z,r:Math.max(...c.map(p=>Math.hypot(p[0]-x,p[1]-z)))};})});
}
/* A pálya mintáival: ki van közel, boxutca burkolata, foglaltsági rács (4 m). G: {samples, sides, fal: a korlát távolsága az út közepétől, tr: hossz} */
/* itt saját látványosság áll (óriáskerék, hullámvasút), a térkép kis épületei kimaradnak alóla */
const KI={"nurburgring-gt":[[-709,1918,135]],suzuka:[[764,-208,30],[834,-232,34],[884,-228,26]]};
export function hazKesz(d,G){
  D=d;R=null;if(!d)return;const ki=KI[d.id];if(ki)d.h=d.h.filter(h=>!ki.some(k=>Math.hypot(h.x-k[0],h.z-k[1])<k[2]+h.r*.7));let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const h of d.h){x0=Math.min(x0,h.x-h.r);z0=Math.min(z0,h.z-h.r);x1=Math.max(x1,h.x+h.r);z1=Math.max(z1,h.z+h.r);}
  const C=4,W=Math.ceil((x1-x0)/C)+3,H=Math.ceil((z1-z0)/C)+3,g=new Uint8Array(W*H);R={x0:x0-C,z0:z0-C,C,W,H,g};
  let F=5;const be=(x,z)=>{const i=Math.floor((x-R.x0)/C),j=Math.floor((z-R.z0)/C);if(i>=0&&j>=0&&i<W&&j<H)g[j*W+i]|=F;};
  for(const h of[...d.h,...d.sajat]){const k=valosKozel(h.x,h.z);h.d=k.d;h.k=k;const b=h.c;let a0=1e9,a1=-1e9;for(const p of b){a0=Math.min(a0,p[1]);a1=Math.max(a1,p[1]);}
    for(let z=a0-1;z<=a1+1;z+=2.5){const m=[];for(let i=0;i<b.length;i++){const p=b[i],q=b[(i+1)%b.length];if((p[1]>z)!==(q[1]>z))m.push(p[0]+(z-p[1])/(q[1]-p[1])*(q[0]-p[0]));}m.sort((a,b)=>a-b);for(let i=0;i+1<m.length;i+=2)for(let x=m[i];x<=m[i+1]+2;x+=2.5)be(Math.min(x,m[i+1]),z);}
    for(let i=0;i<b.length;i++){const p=b[i],q=b[(i+1)%b.length],l=Math.hypot(q[0]-p[0],q[1]-p[1]);for(let s=0;s<l;s+=2.5)be(p[0]+(q[0]-p[0])*s/l,p[1]+(q[1]-p[1])*s/l);}}
  /* a boxépület és a pálya közötti burkolat, mögötte a depó udvara: [közel, távol] pontpárok sora */
  /* ahol a térkép nem jelöli a boxépületet, a rajt melletti hosszú csarnok az */
  {const kz=h=>Math.min(h.k.s,G.tr-h.k.s)<230&&h.k.lat*d.box>0&&h.d<60;if(!d.h.some(h=>h.t===5&&kz(h)))for(const h of d.h)if((h.t===3||h.t===1||h.t===2)&&h.r>40&&kz(h))h.t=5;}
  d.burk=[];d.hat=0;for(const h of d.h){if(h.t===4||h.d>95||h.r<14||h.k.lat*d.box<0||h.t!==5&&!(Math.min(h.k.s,G.tr-h.k.s)<260&&h.r>28))continue;let t=0;const b=h.c;for(let i=0;i<b.length;i++){const p=b[i],q=b[(i+1)%b.length];t+=p[0]*q[1]-q[0]*p[1];}const o=t<0?1:-1;
    for(let i=0;i<b.length;i++){const p=b[i],q=b[(i+1)%b.length],l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(l<9)continue;const nx=o*(p[1]-q[1])/l,nz=o*(q[0]-p[0])/l,k=valosKozel((p[0]+q[0])/2,(p[1]+q[1])/2),s=G.sides[k.i],e=-Math.sign(k.lat),f=(nx*s.x+nz*s.z)*e;if(Math.abs(f)<.72)continue;
      const n=Math.max(1,Math.round(l/6)),r=[];for(let j=0;j<=n;j++){const x=p[0]+(q[0]-p[0])*j/n,z=p[1]+(q[1]-p[1])*j/n,m=valosKozel(x,z),a=G.samples[m.i],L=Math.abs(m.lat);d.hat=Math.max(d.hat,L);if(f>0){const g=Math.min(1,Math.max(0,(L-G.fal-.7)/L));r.push([[x,z],[x+(a.x-x)*g,z+(a.z-z)*g]]);}else r.push([[x,z],[x+nx*34,z+nz*34]]);}
      if(f>0||h.t===5||h.d<70)d.burk.push(r);}}
  F=2;for(const r of d.burk)for(let i=0;i+1<r.length;i++)for(let u=0;u<=1;u+=.5){const a=r[i],b=r[i+1],p=[a[0][0]+(b[0][0]-a[0][0])*u,a[0][1]+(b[0][1]-a[0][1])*u],q=[a[1][0]+(b[1][0]-a[1][0])*u,a[1][1]+(b[1][1]-a[1][1])*u],n=Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/2.5);for(let j=0;j<=n;j++)be(p[0]+(q[0]-p[0])*j/n,p[1]+(q[1]-p[1])*j/n);}
  F=1;for(const u of d.u)for(let i=0;i+1<u.c.length;i++){const p=u.c[i],q=u.c[i+1],l=Math.hypot(q[0]-p[0],q[1]-p[1]),nx=(q[1]-p[1])/l,nz=(p[0]-q[0])/l;for(let s=0;s<l;s+=3)for(let o=-u.w/2;o<=u.w/2;o+=2.5)be(p[0]+(q[0]-p[0])*s/l+nx*o,p[1]+(q[1]-p[1])*s/l+nz*o);}
}
/* van-e ház vagy út (m=3: vagy burkolt udvar; m=4: csak ház) az r sugarú körben */
export function hazRajta(x,z,r=3,m=3){if(!R||!valosVan())return false;const c=R.C,i0=Math.max(0,Math.floor((x-r-R.x0)/c)),i1=Math.min(R.W-1,Math.floor((x+r-R.x0)/c)),j0=Math.max(0,Math.floor((z-r-R.z0)/c)),j1=Math.min(R.H-1,Math.floor((z+r-R.z0)/c));for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)if(R.g[j*R.W+i]&m)return true;return false;}
/* a boxépület hátsó falának távolsága az út közepétől (0: nincs adat) */
export const hazHat=()=>hazVan()?D.hat:0;
/* az út melletti épületek pontjai: a bukótér nem nyúlhat beléjük */
export function hazPontok(){const l=[];if(D)for(const h of D.h)if(h.d<130)for(let i=0;i<h.c.length;i++){const p=h.c[i],q=h.c[(i+1)%h.c.length],n=Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/4);for(let k=0;k<n;k++)l.push([p[0]+(q[0]-p[0])*k/n,p[1]+(q[1]-p[1])*k/n]);}return l;}
/* áll-e valódi boxépület / főlelátó a rajtnál */
export function hazRajt(tr){if(!hazVan())return{box:false,tribun:false};const k=(h,o)=>Math.min(h.k.s,tr-h.k.s)<230&&h.k.lat*D.box*o>0&&h.d<95;return{box:D.h.some(h=>h.t!==4&&h.r>28&&k(h,1)),tribun:D.h.some(h=>h.t===4&&k(h,-1))};}
/* lelátók: hely, szélesség, mélység a modellekhez */
export function hazLelatok(){if(!hazVan())return[];
  return D.h.filter(h=>h.t===4).map(h=>{const[a,b,,d]=h.c,w=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.hypot(d[0]-a[0],d[1]-a[1]),nx=(a[0]-d[0])/m,nz=(a[1]-d[1])/m,x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,k=m<11.4?"lelato_a":m<15.2?"lelato_b":"lelato_c",e=(k==="lelato_a"?8:k==="lelato_b"?10:12);
    const y=Math.max(valosTerepY(x,z),valosTerepY(a[0],a[1]),valosTerepY(b[0],b[1]),(valosTerepY(x,z)+valosTerepY(x-nx*m,z-nz*m))/2);return{x,z,y,rot:Math.atan2(nx,nz),w:Math.max(e,Math.round(w/e)*e),m,kind:k,idx:h.k.i,d:h.d,valodi:1};}).filter(p=>p.d<420).sort((a,b)=>a.d-b.d);}
/* magasabb házak a pálya mellett (neonfeliratokhoz): hely, magasság, s méter a rajttól, o oldal */
export function hazTornyok(H,d){if(!hazVan())return[];return D.h.filter(h=>h.t!==4&&h.H>=H&&h.d<d).map(h=>({x:h.x,z:h.z,y:valosTerepY(h.x,h.z),H:h.H,s:h.k.s,o:Math.sign(h.k.lat)||1,r:h.r}));}
/* díszletnek foglalt körök a nagyobb, közeli épületek körül */
export function hazZonak(){const l=[];if(D)for(const h of D.h)if(h.d<260&&h.t!==4&&h.r>7){const a=h.c[0],b=h.c[1],w=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(w/24)),ux=(b[0]-a[0])/w,uz=(b[1]-a[1])/w,m=Math.min(h.r,Math.max(6,h.r*h.r*2.4/Math.max(w,1)/2));if(n<2)l.push({x:h.x,z:h.z,r:h.r+1});else for(let i=0;i<n;i++){const s=((i+.5)/n-.5)*w;l.push({x:h.x+ux*s,z:h.z+uz*s,r:Math.max(13,Math.min(m+4,30))});}}return l;}
const ZH="float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float zz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}\n";
let falM=null,utM=null;
/* feliratlap a boxok és csarnokok cégtábláihoz: 2 x 8 sáv, kitalált nevek, csak világosságkép */
const CEG=["VELTRA","NORDWALD","OKTAN+","STRADA","KAVOS","LAGUNA","ALPENRING","TURAN","HELIX","VOLTRIC","MIRAGE",MARKA.nev,"TURAN LOGISTIC","KAVOS CARGO","NORDWALD STEEL","HELIX TOOLS"];
let cegK=null;
function cegLap(){if(cegK)return cegK;const c=document.createElement("canvas");c.width=1024;c.height=512;const x=c.getContext("2d");x.fillStyle="#000";x.fillRect(0,0,1024,512);x.fillStyle="#fff";x.textAlign="center";x.textBaseline="middle";
  CEG.forEach((n,i)=>{let m=52;do x.font=`italic 900 ${m}px "Barlow Condensed","Arial Narrow",Arial,sans-serif`;while(x.measureText(n).width>470&&--m>20);x.fillText(n,256+512*(i%2),34+64*(i>>1));});
  cegK=new THREE.CanvasTexture(c);cegK.format=THREE.RedFormat;cegK.anisotropy=8;return cegK;}
/* aH: x a felület fajtája (0 lakóház, 1 csarnok, 2 boxépület, 3 toronyház, 4 cseréptető, 5 lapostető, 6 fémtető, 7 beton), y magasság, z véletlen, w a fal hossza; aT: homlokzatcsempe, boxépületnél 1 = hosszanti oldal */
const BELSO=`
/* élsimított vonal az egész értékeknél: w félszélesség, f képpontméret */
float von(float x,float w,float f){return clamp((w+f*.5-abs(fract(x+.5)-.5))/max(f,1e-4),0.,1.)*min(1.,2.*w/max(f,1e-4)+step(f,2.*w));}
float sav(float x,float a,float b,float f){f=max(f,1e-4);return clamp((x-a)/f+.5,0.,1.)*clamp((b-x)/f+.5,0.,1.);}
/* a nyílás mögötti szoba: p hely a nyíláson (m), s szélesség, magasság, mélység, d nézési irány a fal rendszerében; vissza: hely 0..1, w: 0 oldalfal, 1 plafon, 2 padló, 3 hátfal */
vec4 szoba(vec2 p,vec3 s,vec3 d,out float m){vec2 t=((step(0.,d.xy)*s.xy)-p)/d.xy;float z=s.z/d.z;m=min(min(t.x,t.y),z);vec3 h=vec3(p,0.)+d*m;return vec4(h/s,m==z?3.:m==t.x?0.:d.y>0.?1.:2.);}
float ceg(vec2 q,float i){vec2 a=step(vec2(0.),q)*step(q,vec2(1.));q=clamp(q,vec2(.004,.04),vec2(.996,.96));i=floor(i);return texture2D(tLo,vec2((q.x+mod(i,2.))*.5,1.-(floor(i*.5)+1.-q.y)*.125)).r*a.x*a.y;}
vec3 csapat(float a){a=floor(a*8.);return a<1.?vec3(.62,.03,.03):a<2.?vec3(.02,.10,.34):a<3.?vec3(.03,.28,.24):a<4.?vec3(.75,.30,.02):a<5.?vec3(.06,.06,.07):a<6.?vec3(.55,.56,.58):a<7.?vec3(.04,.24,.52):vec3(.72,.55,.03);}
`;
function falAnyag(){
  if(falM)return falM;const m=falM=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:0,envMapIntensity:.7});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uNi:propU.night,uSn:propU.snow,tFa:{value:facade.tex},tFm:{value:facade.mask},tLo:{value:cegLap()}});
    s.vertexShader="attribute vec4 aH;attribute float aT;attribute vec2 aU;flat varying vec4 vH;varying vec2 vU;flat varying float vT;varying vec3 vP,vNo;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vH=aH;vU=aU;vT=aT;vP=position;vNo=normal;");
    s.fragmentShader="flat varying vec4 vH;varying vec2 vU;flat varying float vT;varying vec3 vP,vNo;uniform float uNi,uSn;uniform sampler2D tFa,tFm,tLo;vec3 gE=vec3(0.),gN=vec3(0.);float gRo=.86,gMe=0.;\n"+ZH+BELSO+s.fragmentShader.replace("#include <color_fragment>",`{
 vec3 al=vColor.rgb;float k=floor(vH.x+.5),se=vH.z*91.,H=vH.y,L=vH.w,dv=length(vViewPosition),kz=1./(1.+dv*.02);vec2 u=vU,fu=max(fwidth(vU),vec2(1e-4));vec3 c=al;
 float fol=zz(u*.13+se)*.6+zz(u*.55+se*2.)*.4;
 vec3 wN=normalize(vNo),wT=vec3(wN.z,0.,-wN.x),I=normalize(vP-cameraPosition),d=vec3(dot(I,wT),I.y,-dot(I,wN));d.xy+=(step(0.,d.xy)-.5)*2e-4;d.z=max(d.z,.02);
 if(k<.5||k>2.5&&k<3.5){float n=max(1.,floor(L/3.3+.5)),to=step(2.5,k);vec2 g=vec2(u.x/L*n,u.y/3.05),fg=vec2(fu.x/L*n,fu.y/3.05),dx=dFdx(g)*.125,dy=dFdy(g)*.125;float kv=1.-smoothstep(.30,.95,max(fg.x,fg.y)),van=step(2.3,L)*step(0.,u.y)*step((floor(g.y)+1.)*3.05,H+.5);
  vec2 q=vec2(mix(1.,g.x,van),g.y),ce=clamp(fract(q*.5),vec2(.004),vec2(.996)),tq=(vec2(mod(vT,4.),3.-floor(vT*.25))+ce)*.25;vec3 tx=textureGrad(tFa,tq,dx,dy).rgb,mk=textureGrad(tFm,tq,dx,dy).rgb;float ab=smoothstep(.25,.6,mk.r)*van;
  vec2 ci=floor(g),fr=fract(g);float a1=h1(ci+se),a2=h1(ci*1.7+se+3.),st=fract(se*3.7),em=floor(H/3.05),v1=mix(.5,a1,kv);
  c=mix(tx*al,tx,ab);
  if(to>.5&&van>.5){/* toronyház: háromféle tagolás, gépészeti szint, üzletszint */
   if(st<.36){float pi=von(g.x/3.,.075,fg.x/3.);c=mix(c,al*vec3(.60,.59,.57),pi);ab*=1.-pi;gN+=wT*pi*sin((fract(g.x/3.+.5)-.5)*30.)*.25;}
   else if(st<.72){float er=step(.5,mod(floor(g.x*.5)+floor(se),3.)),sl=von(g.y,.045,fg.y)*er,ko=sav(fr.y,.045,.33,fg.y)*er;c=mix(c,al*vec3(.80,.79,.76),sl);c=mix(c,mix(al*.5,vec3(.30,.40,.44),.6),ko*.8);c*=1.-.45*er*smoothstep(.62,.97,fr.y);ab*=(1.-sl)*(1.-ko*.75);}
   else{float sl=von(g.y,.07,fg.y);c=mix(c,al*vec3(.66,.66,.65),sl);ab*=1.-sl;c*=1.-.25*step(3.5,mod(ci.x+floor(se),7.));}
   float ge=step(42.,H)*(step(abs(ci.y-floor(em*.56)),.5)+step(em-2.5,ci.y)*step(ci.y,em-1.5));c=mix(c,al*.17*(.8+.5*step(.5,fract(u.y*3.))*kv),ge);ab*=1.-ge;
   float uz=step(12.,H)*step(g.y,1.35);if(uz>.5){float os=von(g.x*.5,.055,fg.x*.5),la=sav(g.y,.08,1.12,fg.y)*(1.-os);c=mix(al*.55,vec3(.05,.06,.07),la);ab=la;}}
  /* üveg: valódi tükrözés, táblánként kissé más szögben; behúzott függönyök, redőnyök */
  float fu2=step(.62,a1)*step(1.-.22-.62*h1(ci+se+7.),fr.y)*kv*ab*(1.-to*step(g.y,1.35));vec3 uvg=mix(vec3(.30,.36,.42),mix(vec3(.24,.33,.36),vec3(.36,.32,.27),step(.7,fract(se*1.9))),to)*(.75+.5*v1);
  c=mix(c,uvg,ab);c=mix(c,mix(vec3(.62,.58,.50),vec3(.40,.42,.45),step(.5,a2))*(.7+.3*step(.25,fract(u.y*6.))),fu2);float gl=ab*(1.-fu2);gRo=mix(.88,.10,gl);gMe=gl*mix(.55,.72,to);gN+=(wT*(a1-.5)+vec3(0.,a2-.5,0.))*.05*gl*kv;
  /* esti ablakok: szintenként eltérő foglaltság, többnyire meleg fény, fent erősebb; távolról az átlaguk marad */
  float fo=.18+.62*h1(vec2(floor(ci.x/5.),ci.y)+se),eg=mix(fo*.55,step(1.-fo,a2)*(.30+.85*a1*a1),kv);vec3 fsz=mix(mix(vec3(1.,.60,.28),vec3(1.,.80,.54),v1),vec3(.72,.86,1.),step(.86,a1)*kv+.06);if(to>.5&&g.y<1.35&&H>12.){eg=.55+.35*zz(vec2(u.x*.9,2.));fsz=vec3(1.,.78,.50);}
  gE=ab*eg*fsz*(.55+.55*fr.y)*(1.-.35*fu2)*uNi*.95;c*=1.-.6*uNi*gl;
  c*=1.-.30*smoothstep(.55,.85,zz(vec2(u.x*1.1+se,u.y*.07)))*smoothstep(.2,1.,fol)*(1.-gl);c=mix(c,al*.62,to*sav(u.y,H-.1,H+2.,fu.y));}
 else if(k<1.5){/* csarnok: bordás vagy sima fallemez színes sávval, lábazat, ereszcsatornák, redőnykapuk, cégtábla */
  float fj=fract(se*2.3),n=floor(L/13.),bw=L/max(1.,n),bi=floor(u.x/bw),hb=h1(vec2(bi,se));vec2 q=vec2((fract(u.x/bw)-.5)*bw,u.y);vec3 cs=csapat(fract(se*5.1));cs=mix(vec3(dot(cs,vec3(.33))),cs,.55)*.75+.02;
  float bo=step(fj,.55),r1=u.x*16.;c=al*(.92+.14*fol);gN+=wT*cos(r1)*.38*bo*(1.-smoothstep(.6,2.2,fu.x*16.));c*=1.-.10*bo*(.5-.5*sin(r1))*(1.-smoothstep(.6,2.2,fu.x*16.));
  float le=mix(von(u.y/1.15,.012,fu.y/1.15),von(u.x/6.,.004,fu.x/6.),bo);c*=1.-.35*le;
  float ho=H*(.30+.12*fract(se*7.7)),al2=sav(u.y,-9.,ho,fu.y);c=mix(c,cs*(.85+.2*fol),al2*step(.25,fj));c=mix(c,vec3(.72),sav(u.y,ho,ho+.22,fu.y)*step(.25,fj));
  float lab=step(u.y,.85);c=mix(c,vec3(.36,.355,.34)*(.75+.4*fol),lab);
  float ov=von(u.x/max(6.,bw),.0075,fu.x/max(6.,bw))*step(3.,L);c=mix(c,al*.45,ov);
  float sz=sav(u.y,H-2.4,H-1.25,fu.y)*step(6.,H)*step(8.,L)*(1.-von(u.x/1.6,.045,fu.x/1.6))*step(.30,fract(se*1.3));c=mix(c,vec3(.20,.25,.30),sz);
  float kap=step(.5,n)*step(5.4,H)*step(.40,hb),ke=kap*sav(q.x,-2.45,2.45,fu.x)*step(u.y,4.75),ka=kap*sav(q.x,-2.15,2.15,fu.x)*step(u.y,4.45),ny=step(.82,hb);
  c=mix(c,vec3(.10,.10,.11),ke);vec3 kc=mix(vec3(.50,.52,.54),cs*1.2+.05,step(.62,hb))*(.80+.25*hb);float re=1.-smoothstep(.3,.9,fu.y*3.);gN.y+=ka*(1.-ny)*cos(u.y*19.)*.35*re;kc*=1.-.18*re*step(.86,fract(u.y*3.));
  if(ka>.0&&ny>.5&&dv<220.){float mm;vec4 r=szoba(vec2(q.x+2.45,max(u.y,0.)),vec3(4.9,5.,13.),d,mm);kc=(r.w>2.5?vec3(.34,.30,.24)*(.6+.5*step(.5,fract(r.x*4.))*step(.2,fract(r.y*4.))):r.w>1.5?vec3(.26):r.w>.5?vec3(.10):vec3(.30,.28,.25)*(.7+.4*step(.3,fract(r.y*4.)))) *(1.-.55*r.z);gE+=ka*kc*(.22+.35*uNi);kc*=.25;}
  c=mix(c,kc,ka);c=mix(c,mix(vec3(.65,.48,.03),vec3(.04),step(.5,fract(u.y*2.6))),kap*sav(abs(q.x),2.55,2.72,fu.x)*step(u.y,1.15));
  float lm=kap*exp(-(q.x*q.x*.10+pow(u.y-4.9,2.)*step(4.9,u.y)*3.+pow(max(0.,4.9-u.y),2.)*.07));gE+=lm*uNi*vec3(1.,.72,.40)*.30*c*2.;
  float tw=min(L*.42,15.),tb=tw*.125,te=0.;if(L>22.&&H>6.5&&dv<520.){vec2 tq=vec2((u.x-L*.5)/tw+.5,(u.y-(H-1.0-tb-1.3*step(.30,fract(se*1.3))))/tb);te=ceg(tq,8.+floor(fract(se*11.3)*8.));c=mix(c,mix(vec3(.85),cs*1.4,step(.5,fract(se*6.1))*step(ho,H*.5)),te);gE+=te*vec3(1.,.95,.88)*uNi*.75;}
  gRo=mix(mix(.52,.92,lab),.10,sz);gMe=mix(.18*(1.-lab)*(1.-ka),.65,sz);gE+=sz*vec3(1.,.90,.74)*uNi*.42*(.4+.6*h1(vec2(floor(u.x/6.4),se)));
  c*=1.-.34*smoothstep(.55,.9,zz(vec2(u.x*1.3+se,u.y*.05)))*(.35+.65*smoothstep(H-4.,H,u.y))*(1.-sz)*(1.-te);c=mix(c,al*.42,step(H-.35,u.y));}
 else if(k<2.5){/* boxépület: belátni a boxokba, fölöttük a csapatok táblája, feljebb erkélyes üvegszintek */
  float bw=L/max(1.,floor(L/6.2+.5)),bx=u.x/bw,bi=floor(bx),fx=fract(bx),y=u.y,em=H>18.?(H-5.2)/3.:3.7,os=bw/4.,fo=step(.5,vT),id=fract(se*.131+floor(bi*.5)*.375+.0625);vec3 fe=vec3(.74,.75,.76)*(.90+.14*fol),cs=csapat(id);
  if(y<5.05){float px=fx*bw,ny=fo*sav(px,.32,bw-.32,fu.x)*step(y,3.75)*step(3.,L);c=mix(fe,vec3(.20,.21,.22),von(bx,.052,fu.x/bw)*fo*step(y,3.75));
   if(ny>0.){vec3 be=vec3(.16,.165,.17);if(dv<260.){float mm;vec3 S=vec3(bw-.5,3.75,8.5);vec2 p0=vec2(clamp(px-.25,.01,S.x-.01),clamp(y,.01,3.74));vec4 r=szoba(p0,S,d,mm);
     if(r.w>2.5){be=mix(cs,vec3(.62,.63,.64),step(.60,r.y));be=mix(be,vec3(.02,.05,.09)+vec3(.05,.30,.42)*step(.5,h1(floor(r.xy*vec2(24.,40.))+id)),step(.36,r.y)*step(r.y,.54)*step(.12,fract(r.x*5.))*step(fract(r.x*5.),.88));be=mix(be,vec3(.09,.09,.10)*(1.+.8*step(.8,fract(r.y*22.))),step(r.y,.27));}
     else if(r.w>1.5)be=vec3(.33,.34,.35)*(.85+.25*step(.5,abs(r.x-.5)*2.6))+vec3(.5)*exp(-pow((r.x-.5)*7.,2.))*.25;
     else if(r.w>.5)be=vec3(.09)+vec3(2.6,2.7,2.8)*step(abs(abs(r.x-.5)-.22),.022)*step(.18,fract(r.z*3.));
     else{be=mix(vec3(.56,.57,.58),cs,step(.62,r.y)*step(r.y,.80));be=mix(be,vec3(.13),step(r.y,.30)*step(.08,fract(r.z*5.)));}
     be*=1.-.42*r.z;
     /* az autó a boxban, hátulról */float tc=3.1/d.z;if(tc<mm&&h1(vec2(bi,se+4.))>.28){vec2 a=vec2(abs(p0.x+d.x*tc-S.x*.5),p0.y+d.y*tc);float ka=step(a.x,.98-.10*step(.62,a.y))*step(.16,a.y)*step(a.y,.86),fk=step(a.x,.78-(a.y-.86)*.62)*step(.86,a.y)*step(a.y,1.22),kr=step(.62,a.x)*step(a.x,.97)*step(a.y,.42),sy=step(a.x,.96)*step(1.24,a.y)*step(a.y,1.31)+step(abs(a.x-.52),.035)*step(.86,a.y)*step(a.y,1.24);
       if(ka+fk+kr+sy>.5){be=cs*(.55+.6*a.y)+.03;be=mix(be,vec3(.02,.025,.03),max(fk*step(a.x,.66-(a.y-.86)*.62),max(kr,step(a.y,.34))));be=mix(be,vec3(1.4,.05,.03),step(.42,a.x)*step(a.x,.86)*step(abs(a.y-.68),.035));}}}
     gE=ny*be*(.34+.14*uNi);c=mix(c,be*.10,ny);}
   float tb=fo*sav(y,3.95,4.95,fu.y);c=mix(c,cs*.9,tb);if(tb>0.&&dv<420.){float te=ceg(vec2((px-bw*.5)/4.6+.5,(y-4.16)/.58),floor(id*8.));vec3 fc=mix(vec3(.88),vec3(.05),step(.5,dot(cs,vec3(.4,.5,.1))));c=mix(c,fc,te*tb);gE+=tb*mix(cs,fc,te)*uNi*.35;}
   gRo=mix(.55,.40,tb);}
  else{float ff=(y-5.05)/em,f=fract(ff),fs=fu.y/em,sz=floor(ff),abk=step(y,H-.75),uv=sav(f,.13,.86,fs)*abk*step(3.,L),mu=von(u.x/os,.018,fu.x/os),pl=von(bx,.030,fu.x/bw),h2=h1(vec2(floor(u.x/os),sz)+se);
   vec3 uvg=vec3(.22,.29,.35)*(.8+.4*h2);float vi=0.;vec3 be=vec3(.30,.22,.15);if(uv>0.&&dv<200.){float mm;vec4 r=szoba(vec2(fx*bw,f*em),vec3(bw,em*.9,6.),d,mm);be=r.w>2.5?mix(vec3(.42,.30,.18),vec3(.70,.66,.60),step(.5,h1(vec2(bi,sz)+se)))*(.6+.5*step(.3,fract(r.x*3.))):r.w>1.5?vec3(.20,.16,.13):r.w>.5?vec3(.34)+vec3(1.6,1.35,1.)*step(.72,fract(r.x*4.))*step(.5,fract(r.z*3.)):vec3(.42,.38,.33);be*=1.-.5*r.z;}
   vi=.30+.35*step(.45,h1(vec2(floor(bi*.5),sz)+se+5.));c=mix(fe,uvg,uv);c=mix(c,vec3(.10,.105,.11),uv*mu);c=mix(c,fe*.96,uv*pl);uv*=(1.-mu)*(1.-pl);
   gRo=mix(.6,.07,uv);gMe=uv*.62;gE=uv*be*(.07+uNi*vi*1.15);c*=1.-.35*uv*uNi;gN+=(wT*(h2-.5)+vec3(0.,.5-h2,0.))*.035*uv;
   /* erkélykorlát üvegtáblákkal, a födém alatti árnyék, színes párkány */float ko=sav(f,.13,.40,fs)*abk*fo;c=mix(c,vec3(.52,.60,.64),ko*.30);c=mix(c,vec3(.82),sav(f,.385,.41,fs)*abk*fo);c*=1.-.45*smoothstep(.66,.88,f)*uv;c=mix(c,al,step(H-.75,y)*.85);}
  c*=1.-.20*smoothstep(.62,.9,zz(vec2(u.x*.9+se,u.y*.06)))*(1.-gMe);}
 else if(k<4.5){/* cserép */vec2 q=vec2(u.x/.24,u.y/.34);float r=floor(q.y),a=h1(vec2(floor(q.x+.5*mod(r,2.)),r)+se),kk=min(1.,kz*2.4);c=al*(.80+.34*fol);c*=mix(1.,(.80+.34*a)*(.70+.30*smoothstep(.0,.30,fract(q.y))),kk);c=mix(c,vec3(.20,.21,.13),smoothstep(.62,.88,zz(u*.35+se*3.))*.35);gRo=.82;}
 else if(k<5.5){/* lapostető: kavics, tócsafoltok, szigetelőcsíkok */c=al*(.62+.30*zz(vP.xz*.11)+.16*(zz(vP.xz*2.3)-.5)*kz*2.);c*=1.-.10*step(.97,fract(vP.x*.2))-.18*smoothstep(.62,.78,zz(vP.xz*.07+31.));{float kk=min(1.,kz*2.2);c*=1.+(zz(vP.xz*9.)-.5)*.34*kk;vec2 t=abs(fract(vP.xz/1.2)-.5);c*=1.-.20*kk*smoothstep(.478,.492,max(t.x,t.y));c*=1.-.30*smoothstep(.55,.85,zz(vP.xz*.42+13.))*kk;c=mix(c,vec3(dot(c,vec3(.3,.6,.1))),.45);}gRo=.95;}
 else if(k<6.5){/* fémtető, bevilágítókkal */float b=smoothstep(.0,.08,abs(fract(u.x*1.6)-.5));c=al*(.86+.12*fol)*mix(1.,.82+.18*b,min(1.,kz*3.));float sk=step(.80,fract(u.x/11.+se))*step(.12,fract(u.y/9.))*step(.5,H);c=mix(c,vec3(.62,.70,.72),sk*.8);gRo=.5;gMe=.15;}
 else{/* beton */c=al*(.74+.34*fol);c*=1.-.35*smoothstep(.55,.85,zz(vec2(u.x*1.4+se,u.y*.10)))*smoothstep(.1,.8,zz(u*.21+se));c*=1.-.16*step(.985,fract(u.x/3.))*kz*2.;gRo=.93;}
 if(k<3.5||k>6.5)c*=.62+.38*smoothstep(-.4,1.6,u.y);else c=mix(c,vec3(.8,.85,.92),uSn*.88);
 diffuseColor.rgb=c;}`).replace("#include <roughnessmap_fragment>","float roughnessFactor=gRo;").replace("#include <metalnessmap_fragment>","float metalnessFactor=gMe;").replace("#include <normal_fragment_maps>","#include <normal_fragment_maps>\n normal=normalize(normal+mat3(viewMatrix)*gN);").replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\n totalEmissiveRadiance+=gE;");};
  m.customProgramCacheKey=()=>"valosHaz2";return m;
}
/* utak: aszfalt, vonalak, pályaszél, földút; aR: x oldaltáv, y szélesség, z fajta, w hossz */
function utAnyag(){
  if(utM)return utM;const m=utM=new THREE.MeshStandardMaterial({roughness:.93,metalness:0,envMapIntensity:.4,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6});
  m.onBeforeCompile=s=>{s.uniforms.uSn=propU.snow;s.vertexShader="attribute vec4 aR;varying vec4 vR;varying vec3 vP;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vR=aR;vP=position;");
    s.fragmentShader="varying vec4 vR;varying vec3 vP;uniform float uSn;\n"+ZH+s.fragmentShader.replace("#include <color_fragment>",`{
 vec2 p=vP.xz;float t=floor(vR.z+.5),o=abs(vR.x),h=vR.y*.5,fz=max(fwidth(vR.x),.01),a=zz(p*.12),b=zz(p*.9+5.),kz=1./(1.+length(vViewPosition)*.05),g=mix(.5,h1(floor(p*34.)),kz);vec3 c=vec3(.175,.177,.182)*(.74+.40*a+.22*(b-.5)+.5*(g-.5));{vec2 q=vec2(vR.w/5.5,step(0.,vR.x)),fr=fract(vec2(q.x,(o+.2)/max(h,.1)));c*=1.-.26*step(.86,h1(floor(q)+floor(p*.004)))*step(.06,fr.x)*step(fr.x,.62)*step(o,h-.3)*step(t,4.5)*step(2.5,t);}/* téglalap alakú foltozások */
 if(t<.5)c*=vec3(1.06,1.05,1.02)*1.12;else if(t<1.5)c*=.92;else if(t<3.5)c*=1.04;else if(t<4.5)c=c*vec3(1.10,1.07,1.0)*1.25;
 float vo=0.;if(t<1.5)vo=1.-smoothstep(.07,.07+fz,abs(o-h+.55));else if(t>2.5&&t<3.5)vo=max((1.-smoothstep(.06,.06+fz,o))*step(.55,fract(vR.w/9.))*step(5.4,vR.y),(1.-smoothstep(.05,.05+fz,abs(o-h+.3)))*step(6.2,vR.y));
 c=mix(c,vec3(.72)*(.7+.4*b),vo*.75);
 if(t>4.5){float n=smoothstep(.30,.0,abs(o-.75));c=mix(vec3(.23,.19,.13),vec3(.34,.29,.21),b)*(.8+.3*a);c=mix(vec3(.13,.16,.07),c,max(n,.25+.5*b));}
 if(t>5.5){c=vec3(.235,.235,.228)*(.78+.34*a+.16*(b-.5)+.30*(g-.5));vec2 j=abs(fract(p/6.)-.5);c*=1.-.35*step(.492,max(j.x,j.y))*kz*1.6;c*=1.-.30*smoothstep(.62,.80,zz(p*.21+40.));}
 c=mix(c,vec3(.8,.85,.92),uSn*.8);diffuseColor.rgb=c;
 diffuseColor.a=1.-smoothstep(h-.35,h,o+(zz(p*1.7)-.5)*.6*step(1.5,t));}`).replace("#include <opaque_fragment>","if(diffuseColor.a<.5)discard;diffuseColor.a=1.;\n#include <opaque_fragment>");};
  m.customProgramCacheKey=()=>"valosUt";return m;
}
/* C: {G, low, trim: a pálya színe, szunet: levegőhöz jutás, el: érvényes-e még az építés} */
export async function hazEpit(C){
  if(!hazVan())return;const K=S[D.id],Y=valosTerepY,{low}=C,cel=new Map(),col=new THREE.Color(),lin=h=>{const c=col.set(h);return[c.r,c.g,c.b];},VS=l=>l.map(lin),F=VS(K.f),RT=VS(K.r),TR=lin(C.trim),
    CS2=VS([0xc8ccd0,0xd8d4c8,0x9aa4ae,0x7c8c9c,0xb8bcb4,0x8c9a88,0xa89c8c]),LAP=VS([0x9a9690,0x8a8884,0xaaa49a]);let nh=0,tri=0;
  const cella=(x,z)=>{const k=Math.floor(x/420)*1000+Math.floor(z/420);let q=cel.get(k);if(!q)cel.set(k,q={p:[],n:[],u:[],h:[],t:[],c:[],i:[]});return q;};
  const lap=(q,P,UV,n,H,c,t=0)=>{const v=q.p.length/3;P.forEach((p,i)=>{q.p.push(...p);q.n.push(...n);q.u.push(...UV[i]);q.h.push(...H);q.t.push(t);q.c.push(...c);});for(let i=1;i+1<P.length;i++)q.i.push(v,v+i,v+i+1);};
  const nv=(a,b,c)=>{const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],wx=c[0]-a[0],wy=c[1]-a[1],wz=c[2]-a[2],x=uy*wz-uz*wy,y=uz*wx-ux*wz,z=ux*wy-uy*wx,l=Math.hypot(x,y,z)||1;return[x/l,y/l,z/l];};
  const fal=(q,c,y0,y1,k,s,szin,t,le)=>{for(let i=0;i<c.length;i++){const a=c[i],b=c[(i+1)%c.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.25)continue;const m=1.6+(le?le(a,b):0),P=[[a[0],y0-m,a[1]],[b[0],y0-m,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]]],n=[(a[1]-b[1])/l,0,(b[0]-a[0])/l];lap(q,P,[[0,-m],[l,-m],[l,y1-y0],[0,y1-y0]],n,[k,y1-y0,s,l],szin,typeof t==="function"?t(a,b,l):t);}};
  const sik=(q,c,y,k,s,szin,H=1)=>{const T=THREE.ShapeUtils.triangulateShape(c.map(p=>new THREE.Vector2(p[0],p[1])),[]),v=q.p.length/3;for(const p of c){q.p.push(p[0],y,p[1]);q.n.push(0,1,0);q.u.push(p[0],p[1]);q.h.push(k,H,s,1);q.t.push(0);q.c.push(...szin);}for(const t of T){const[a,b,d]=t.map(i=>c[i]);((b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0]))>0?q.i.push(v+t[0],v+t[2],v+t[1]):q.i.push(v+t[0],v+t[1],v+t[2]);}};
  const doboz=(q,x,y,z,w,h,d,ux,uz,k,s,szin)=>{const c=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+ux*a*w/2-uz*b*d/2,z+uz*a*w/2+ux*b*d/2]);const o=ter(c)<0?c:c.reverse();fal(q,o,y+1.6,y+h,k,s,szin,0);sik(q,o,y+h,5,s,szin);};
  const ter=c=>{let a=0;for(let i=0;i<c.length;i++){const p=c[i],q=c[(i+1)%c.length];a+=p[0]*q[1]-q[0]*p[1];}return a/2;};
  const LH=low?D.h.filter(h=>h.d<520||h.H>30).slice(0,850):D.h;
  for(const h of LH){const em=C.emel&&h.t!==4?C.emel(h):null;/* az út alagútja fölött álló ház: {y: az alja, benn(x,z): az alagút fölött van-e} */if(h.t===4||!em&&C.kihagy&&C.kihagy(h))continue;if(++nh%60===0){await C.szunet();if(!C.el())return;}
    let c=h.c;if(ter(c)>0)c=c.slice().reverse();/* így néznek kifelé a falak */const A=Math.abs(ter(c)),q=cella(h.x,h.z),s=h.s;let mi=1e9,ma=-1e9;for(const p of c){const y=Y(p[0],p[1]);mi=Math.min(mi,y);ma=Math.max(ma,y);}const y0=em?em.y:Math.min(ma,mi+2.2)-.05,H=em?Math.max(9,h.H-(em.y-mi)):h.H,le=em&&((a,b)=>{const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/6);let y=1e9;for(let i=0;i<=n;i++){const x=a[0]+(b[0]-a[0])*i/n,z=a[1]+(b[1]-a[1])*i/n;if(em.benn(x,z))return 0;y=Math.min(y,Y(x,z));}return Math.max(0,y0-1.6-y+.5);}),sz=F[Math.floor(s*F.length*7)%F.length],kr=.88+.2*((s*37)%1);
    if(vizTav(h.x,h.z)>0)continue;
    /* befoglaló téglalap a leghosszabb él szerint */
    let bi=0,bl=0;for(let i=0;i<c.length;i++){const a=c[i],b=c[(i+1)%c.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>bl){bl=l;bi=i;}}const a=c[bi],b=c[(bi+1)%c.length],ux=(b[0]-a[0])/bl,uz=(b[1]-a[1])/bl;let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const p of c){const u=(p[0]-h.x)*ux+(p[1]-h.z)*uz,v=-(p[0]-h.x)*uz+(p[1]-h.z)*ux;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);}
    const W=u1-u0,M=v1-v0,teg=A/(W*M),cx=h.x+ux*(u0+u1)/2-uz*(v0+v1)/2,cz=h.z+uz*(u0+u1)/2+ux*(v0+v1)/2,pt=(u,v,y)=>[cx+ux*u-uz*v,y,cz+uz*u+ux*v];
    if(h.t===7){const y1=y0+H;const t=c.map(p=>[p[0],p[1]]);sik(q,t,y1,6,s,CS2[0],0);{const v=q.p.length/3;fal(q,t,y1+1.25,y1,7,s,CS2[1],0);}for(const p of c.length>8?c.filter((_,i)=>i%2===0):c)doboz(q,p[0]+(h.x-p[0])*.04,Y(p[0],p[1])-.2,p[1]+(h.z-p[1])*.04,.35,y1-Y(p[0],p[1])+.1,.35,ux,uz,7,s,CS2[2]);continue;}
    const haz=!em&&(h.t===1||h.t===8||h.t===2&&H<13&&A<700),nyereg=haz&&teg>.80&&M<17&&s*1.37%1>=K.l,tort=haz&&!nyereg&&A<420&&M<17&&s*1.37%1>=K.l;
    if(h.t===3||h.t===5){const cs=CS2[Math.floor(s*50)%CS2.length],y1=y0+H;fal(q,c,y0,y1+.6,h.t===3?1:2,s,h.t===3?cs:TR,(a,b,l)=>+(Math.abs((b[0]-a[0])*ux+(b[1]-a[1])*uz)>.72*l));sik(q,c,y1,h.t===3?6:5,s,h.t===3?CS2[0]:LAP[0]);
      if(h.t===5&&teg>.6){/* kiugró tetőlemez a boxok fölött */const o=c.map(p=>[p[0]+Math.sign(p[0]-h.x)*0+(p[0]-h.x)/Math.max(6,Math.hypot(p[0]-h.x,p[1]-h.z))*2.2,p[1]+(p[1]-h.z)/Math.max(6,Math.hypot(p[0]-h.x,p[1]-h.z))*2.2]);fal(q,o,y1+2.4,y1+1.5,7,s,[.8,.81,.82],0);sik(q,o,y1+1.5,6,s,[.78,.79,.8],0);}
      if(!low&&h.d<700)for(let i=0;i<Math.min(9,A/420);i++){const g=(s*(i+3)*17.3)%1,g2=(s*(i+5)*29.7)%1,p=pt((g-.5)*W*.7,(g2-.5)*M*.6,0);if(teg>.75)doboz(q,p[0],y1-.1,p[2],2+g*3,1.1+g2*1.1,1.8+g2*1.6,ux,uz,7,g,CS2[4]);}
      continue;}
    if(h.t===6||!nyereg&&!tort){const ny=h.t===6||A>620||H>12,t=ny?K.t[Math.floor(s*K.t.length*11)%K.t.length]:h.t===8?2:K.h[Math.floor(s*K.h.length*5)%K.h.length],y1=y0+H,f=ny?[1,1,1]:sz;fal(q,c,y0,y1+.7,ny?3:0,s,f.map(v=>v*kr),t,le);sik(q,c,y1,5,s,LAP[Math.floor(s*9)%3]);
      if(!low&&H>9&&teg>.7&&h.d<1100)for(let i=0;i<2;i++){const g=(s*(i+3)*17.3)%1,p=pt((g-.5)*W*.5,((g*7)%1-.5)*M*.4,0);doboz(q,p[0],y1-.1,p[2],2.6+g*3,2.2+g,2.6,ux,uz,7,g,CS2[4]);}
      continue;}
    const t=h.t===8?2:K.h[Math.floor(s*K.h.length*5)%K.h.length],tc=RT[Math.floor(s*RT.length*13)%RT.length],lej=h.t===8?.95:.42+.22*((s*7)%1),fs=sz.map(v=>v*kr);
    if(nyereg){const g=M/2*lej,e=Math.max(2.4,H-g*.55),y1=y0+e,yg=y1+g,tl=.45,w=W/2,m=M/2,r=[pt(-w,-m,0),pt(w,-m,0),pt(w,m,0),pt(-w,m,0)].map(p=>[p[0],p[2]]),o=ter(r)<0?r:r.reverse();fal(q,o,y0,y1,0,s,fs,t);
      /* oromfal */for(const e2 of[-1,1]){const P=[pt(e2*w,-m,y1),pt(e2*w,m,y1),pt(e2*w,0,yg)];let n=nv(...P);if((n[0]*ux+n[2]*uz)*e2<0){P.reverse();n=nv(...P);}lap(q,P,P.map(p=>[1,p[1]-y0]),n,[0,1,s,1],fs,t);}
      const ys=y1-tl*lej,hl=Math.hypot(m+tl,(m+tl)*lej);for(const o2 of[-1,1]){const P=[pt(-w-tl,o2*(m+tl),ys),pt(w+tl,o2*(m+tl),ys),pt(w+tl,0,yg),pt(-w-tl,0,yg)],U=[[0,0],[2*w+2*tl,0],[2*w+2*tl,hl],[0,hl]];let n=nv(P[0],P[1],P[2]);if(n[1]<0){P.reverse();U.reverse();n=nv(P[0],P[1],P[2]);}lap(q,P,U,n,[4,1,s,1],tc);}
      if(!low&&h.d<420){/* kémény */const p=pt((s-.5)*w,m*.35,0);doboz(q,p[0],yg-m*.35*lej-.4,p[2],.7,1.9,.9,ux,uz,7,s,[.42,.28,.22]);}
      if(h.t===8){/* templomtorony */const p=pt(-w-1.5,0,0),th=H*1.7+6;doboz(q,p[0],y0-1.2,p[2],5.2,th,5.2,ux,uz,7,s,fs);const T=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[p[0]+ux*i*2.9-uz*j*2.9,y0+th-1.2,p[2]+uz*i*2.9+ux*j*2.9]),cs=[p[0],y0+th+7.5,p[2]];for(let i=0;i<4;i++){const P=[T[i],T[(i+1)%4],cs];let n=nv(...P);if(n[1]<0){P.reverse();n=nv(...P);}lap(q,P,[[0,0],[5.8,0],[2.9,9]],n,[4,1,s,1],tc);}}
      continue;}
    /* összetett alaprajz: minden oldalról lejtő, felül lapos */
    {const g=Math.min(2.6,M*.5*lej),y1=y0+Math.max(2.5,H-g*.5),k2=.45;fal(q,c,y0,y1,0,s,fs,t);const be=c.map(p=>[p[0]+(h.x-p[0])*k2,p[1]+(h.z-p[1])*k2]),ki=c.map(p=>[p[0]-(h.x-p[0])*.05,p[1]-(h.z-p[1])*.05]);
     for(let i=0;i<c.length;i++){const j=(i+1)%c.length,P=[[ki[i][0],y1-.1,ki[i][1]],[ki[j][0],y1-.1,ki[j][1]],[be[j][0],y1+g,be[j][1]],[be[i][0],y1+g,be[i][1]]],l=Math.hypot(ki[j][0]-ki[i][0],ki[j][1]-ki[i][1]);if(l<.2)continue;const U=[[0,0],[l,0],[l*.8,g*2.2],[l*.2,g*2.2]];let n=nv(P[0],P[1],P[2]);if(n[1]<0){P.reverse();U.reverse();n=nv(P[0],P[1],P[2]);}lap(q,P,U,n,[4,1,s,1],tc);}
     sik(q,be,y1+g,4,s,tc);}}
  const M=falAnyag();
  for(const q of cel.values()){if(!q.i.length)continue;const g=new THREE.BufferGeometry(),A=(n,a,k)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,k));A("position",q.p,3);A("normal",q.n,3);A("aU",q.u,2);A("aH",q.h,4);A("aT",q.t,1);A("color",q.c,3);g.setIndex(q.i);g.computeBoundingSphere();tri+=q.i.length/3;const m=new THREE.Mesh(g,M);m.name="valos-haz";m.castShadow=!low;m.receiveShadow=true;m.userData.noMerge=true;C.G.add(m);await C.szunet();if(!C.el())return;}
  /* utak */
  const uc=new Map();let ut=0;
  for(const u of D.u){if(low&&u.t>3)continue;if(u.t===2)continue;let el=null;const c=[],e=u.t<3?5:7;for(let i=0;i<u.c.length;i++){const p=u.c[i];if(el){const l=Math.hypot(p[0]-el[0],p[1]-el[1]),n=Math.max(1,Math.ceil(l/e));for(let k=1;k<=n;k++)c.push([el[0]+(p[0]-el[0])*k/n,el[1]+(p[1]-el[1])*k/n]);}else c.push(p);el=p;}
    const k=Math.floor(c[0][0]/600)*1000+Math.floor(c[0][1]/600);let q=uc.get(k);if(!q)uc.set(k,q={p:[],r:[],i:[]});let s=0;const v0=q.p.length/3,o=u.w>6?[-1,0,1]:[-1,1],O=o.length,emel=.10-u.t*.012;
    for(let i=0;i<c.length;i++){const a=c[Math.max(0,i-1)],b=c[Math.min(c.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l;if(i)s+=Math.hypot(c[i][0]-c[i-1][0],c[i][1]-c[i-1][1]);for(const f of o){const x=c[i][0]+nx*f*u.w/2,z=c[i][1]+nz*f*u.w/2;q.p.push(x,Math.max(Y(x,z),Y(c[i][0],c[i][1])-.12)+emel,z);q.r.push(f*u.w/2,u.w,u.t,s);}
      if(i)for(let f=0;f<O-1;f++){const v=v0+(i-1)*O+f,w=v+O;q.i.push(v,v+1,w,v+1,w+1,w);}}
    if(++ut%50===0){await C.szunet();if(!C.el())return;}}
  {const q={p:[],r:[],i:[]};for(const r of D.burk){const m=Math.max(1,Math.round(Math.max(...r.map(([a,b])=>Math.hypot(b[0]-a[0],b[1]-a[1])))/6)),v0=q.p.length/3;r.forEach(([a,b],i)=>{for(let j=0;j<=m;j++){const x=a[0]+(b[0]-a[0])*j/m,z=a[1]+(b[1]-a[1])*j/m;q.p.push(x,Y(x,z)+.045,z);q.r.push(0,9,6,0);if(i&&j){const v=v0+(i-1)*(m+1)+j-1,w=v+m+1,A=q.p,ny=(A[w*3+2]-A[v*3+2])*(A[v*3+3]-A[v*3])-(A[w*3]-A[v*3])*(A[v*3+5]-A[v*3+2]);ny>0?q.i.push(v,w,v+1,v+1,w,w+1):q.i.push(v,v+1,w,v+1,w+1,w);}}});}if(q.i.length)uc.set("burk",q);}
  const U=utAnyag();for(const q of uc.values()){if(!q.i.length)continue;const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(q.p,3));g.setAttribute("aR",new THREE.Float32BufferAttribute(q.r,4));g.setIndex(q.i);g.computeVertexNormals();const n=g.attributes.normal;if(q!==uc.get("burk")&&n.getY(0)<0){const ix=q.i;for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t;}g.setIndex(ix);g.computeVertexNormals();}tri+=q.i.length/3;const m=new THREE.Mesh(g,U);m.name="valos-ut";m.receiveShadow=true;m.userData.noMerge=true;C.G.add(m);}
  return{haz:nh,ut,tri:Math.round(tri)};
}
/* Boxépület ott, ahol a térképen nincs meg a valódi: a pálya ívét követő szakaszokból, ugyanazzal a felülettel, egyetlen testben.
   e: a homlokzat pontjai [{x,y,z,rot}] (rot: a pálya felé néz), H magasság, m mélység, szin a párkányé */
export function boxEpulet(e,H,m,szin,arnyek){
  const p=[],n=[],u=[],h=[],t=[],c=[],ix=[],K=new THREE.Color(szin),lap=(P,U,N,A,T,C)=>{const v=p.length/3;P.forEach((q,i)=>{p.push(...q);n.push(...N);u.push(...U[i]);h.push(...A);t.push(T);c.push(...C);});ix.push(v,v+1,v+2,v,v+2,v+3);};
  const hat=q=>[q.x-Math.sin(q.rot)*m,q.z-Math.cos(q.rot)*m],elo=(q,d)=>[q.x+Math.sin(q.rot)*d,q.z+Math.cos(q.rot)*d];
  for(let i=0;i+1<e.length;i++){const A=e[i],B=e[i+1],y=(A.y+B.y)/2,s=.02+i*.0629,a=[A.x,A.z],b=[B.x,B.z],a2=hat(A),b2=hat(B),kx=(a[0]+b[0]+a2[0]+b2[0])/4,kz=(a[1]+b[1]+a2[1]+b2[1])/4;
    const fal=(a,b,y0,y1,k,T,C)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);if((a[1]-b[1])*(a[0]-kx)+(b[0]-a[0])*(a[1]-kz)<0)[a,b]=[b,a];lap([[a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]]],[[0,y0-y],[l,y0-y],[l,y1-y],[0,y1-y]],[(a[1]-b[1])/l,0,(b[0]-a[0])/l],[k,H,s,l],T,C);};
    const teto=(q,y,fel,k,C)=>{let[a,b,c,d]=q;if(((b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0])<0)!==fel)[b,d]=[d,b];lap([a,b,c,d].map(p=>[p[0],y,p[1]]),[a,b,c,d],[0,fel?1:-1,0],[k,1,s,1],0,C);};
    const tr=[K.r,K.g,K.b],w=[.80,.81,.82];fal(a,b,y-1.6,y+H,2,1,tr);fal(a2,b2,y-1.6,y+H,2,0,tr);fal(a,a2,y-1.6,y+H,2,0,tr);fal(b,b2,y-1.6,y+H,2,0,tr);teto([a,b,b2,a2],y+H-.6,true,5,[.32,.31,.30]);
    /* kiugró tetőlemez a homlokzat fölött */const o=[elo(A,2.4),elo(B,2.4),hat({...B,rot:B.rot}),hat(A)],T=y+H+1.5;for(let j=0;j<4;j++)fal(o[j],o[(j+1)%4],T,T+.5,7,0,w);teto(o,T+.5,true,6,w);teto(o,T,false,7,[.55,.56,.57]);}
  const g=new THREE.BufferGeometry(),A=(k,a,q)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,q));A("position",p,3);A("normal",n,3);A("aU",u,2);A("aH",h,4);A("aT",t,1);A("color",c,3);g.setIndex(ix);g.computeBoundingSphere();
  const M=new THREE.Mesh(g,falAnyag());M.name="uj-boxepulet";M.castShadow=arnyek;M.receiveShadow=true;M.userData.noMerge=true;return M;
}
/* a rajthoz legközelebbi, t típusú épület befoglaló téglalapja: közép, irány, hossz, mélység, tetőmagasság, ki: melyik oldala néz a pályára */
export function hazKeret(t){
  if(!hazVan())return null;const h=D.h.filter(h=>h.t===t&&h.d<120).sort((a,b)=>b.r-a.r)[0];if(!h)return null;const c=h.c;let bl=0,ux=1,uz=0;for(let i=0;i<c.length;i++){const a=c[i],b=c[(i+1)%c.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>bl){bl=l;ux=(b[0]-a[0])/l;uz=(b[1]-a[1])/l;}}
  let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9,mi=1e9,ma=-1e9;for(const p of c){const u=p[0]*ux+p[1]*uz,v=-p[0]*uz+p[1]*ux,y=valosTerepY(p[0],p[1]);u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);mi=Math.min(mi,y);ma=Math.max(ma,y);}
  const u=(u0+u1)/2,v=(v0+v1)/2,x=ux*u-uz*v,z=uz*u+ux*v,d=e=>valosKozel(x-uz*e,z+ux*e).d;return{x,z,ux,uz,w:u1-u0,m:v1-v0,y:Math.min(ma,mi+2.2)-.05+h.H,ki:d(20)<d(-20)?1:-1};
}
