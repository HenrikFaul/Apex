/* A mért pályák valódi környéke: épületek alaprajza, lelátók, boxutca, utak a helyükön (assets/tex/valos/<id>-h.bin, készítője: scripts/props/valos_hazak.py).
   © OpenStreetMap contributors (ODbL), Overture Maps. A homlokzatok csempéi: assets/props/facades.webp (props.js). */
import * as THREE from "three";
import {propU,facade} from "./props.js";
import {KIHAGY} from "./valos-vilag.js";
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
  let F=1;const be=(x,z)=>{const i=Math.floor((x-R.x0)/C),j=Math.floor((z-R.z0)/C);if(i>=0&&j>=0&&i<W&&j<H)g[j*W+i]|=F;};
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
/* van-e ház vagy út (m=3: vagy burkolt udvar) az r sugarú körben */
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
/* aH: x a felület fajtája (0 lakóház, 1 csarnok, 2 boxépület, 3 toronyház, 4 cseréptető, 5 lapostető, 6 fémtető, 7 beton), y magasság, z véletlen, w a fal hossza; aT: homlokzatcsempe */
function falAnyag(){
  if(falM)return falM;const m=falM=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:0,envMapIntensity:.7});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uNi:propU.night,uSn:propU.snow,tFa:{value:facade.tex},tFm:{value:facade.mask}});
    s.vertexShader="attribute vec4 aH;attribute float aT;attribute vec2 aU;flat varying vec4 vH;varying vec2 vU;flat varying float vT;varying vec3 vP;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vH=aH;vU=aU;vT=aT;vP=position;");
    s.fragmentShader="flat varying vec4 vH;varying vec2 vU;flat varying float vT;varying vec3 vP;uniform float uNi,uSn;uniform sampler2D tFa,tFm;vec3 gE=vec3(0.);float gRo=.86,gMe=0.;\n"+ZH+s.fragmentShader.replace("#include <color_fragment>",`{
 vec3 al=vColor.rgb;float k=floor(vH.x+.5),se=vH.z*91.,H=vH.y,L=vH.w,dv=length(vViewPosition),kz=1./(1.+dv*.02);vec2 u=vU;vec3 c=al;
 float fol=zz(u*.13+se)*.6+zz(u*.55+se*2.)*.4;
 if(k<.5||k>2.5&&k<3.5){float n=max(1.,floor(L/3.3+.5));vec2 g=vec2(u.x/L*n,u.y/3.05),dx=dFdx(g)*.125,dy=dFdy(g)*.125;float van=step(2.3,L)*step(0.,u.y)*step((floor(g.y)+1.)*3.05,H+.5);
  vec2 q=vec2(mix(1.,g.x,van),g.y),ce=clamp(fract(q*.5),vec2(.004),vec2(.996)),tq=(vec2(mod(vT,4.),3.-floor(vT*.25))+ce)*.25;vec3 tx=textureGrad(tFa,tq,dx,dy).rgb,mk=textureGrad(tFm,tq,dx,dy).rgb;float ab=smoothstep(.25,.6,mk.r)*van;
  c=mix(tx*al,tx,ab);vec2 ci=floor(g);float a1=h1(ci+se);c=mix(c,c*(.8+.7*a1)+vec3(.02,.03,.04),ab);gRo=mix(.88,.18,ab);gMe=ab*.2;
  vec3 V=normalize(vViewPosition);float fr=pow(1.-abs(dot(normalize(vNormal),V)),2.);c+=ab*vec3(.30,.40,.52)*(.05+.45*fr)*(1.-uNi);gE=ab*step(.52,h1(ci*1.7+se+3.))*mix(vec3(1.,.72,.38),vec3(.9,.93,1.),step(.8,a1))*uNi*.9;
  c*=1.-.30*smoothstep(.55,.85,zz(vec2(u.x*1.1+se,u.y*.07)))*smoothstep(.2,1.,fol);}
 else if(k<1.5){/* csarnok: bordás lemez, beton lábazat, kapuk, felül szalagablak */float b=.5+.5*sin(u.x*18.);c=al*(.86+.14*mix(.5,b,min(1.,kz*3.)));c*=.90+.14*fol;
  float lab=step(u.y,1.05);c=mix(c,vec3(.40,.39,.37)*(.8+.3*fol),lab);float n=floor(L/13.),bw=L/max(1.,n);vec2 q=vec2((fract(u.x/bw)-.5)*bw,u.y);float ka=step(.5,n)*step(abs(q.x),2.2)*step(u.y,4.6)*step(5.6,H)*step(.35,h1(vec2(floor(u.x/bw),se)));
  c=mix(c,vec3(.52,.54,.56)*(.72+.28*step(.12,fract(u.y*2.1)))*(.8+.35*h1(vec2(floor(u.x/bw),se+2.))),ka);float sz=step(H-2.2,u.y)*step(u.y,H-1.1)*step(6.,H)*step(8.,L)*(1.-step(.92,fract(u.x/1.6)));c=mix(c,vec3(.07,.09,.11),sz);gRo=mix(mix(.55,.9,lab),.15,sz);gMe=.12*(1.-lab);gE=sz*vec3(.9,.93,1.)*uNi*.5;
  c*=1.-.22*smoothstep(.6,.9,zz(vec2(u.x*1.3+se,u.y*.05)));c=mix(c,al*.55,step(H-.45,u.y));}
 else if(k<2.5){/* boxépület: garázskapuk, fölötte üvegsávok fehér födémekkel */float bw=L/max(1.,floor(L/6.2+.5)),fx=fract(u.x/bw),y=u.y,em=H>18.?(H-5.2)/3.:3.7,os=H>18.?2.6:1.55;vec3 fe=vec3(.80,.81,.82)*(.92+.1*fol);
  if(y<4.5){float ny=step(.055,fx)*step(fx,.945)*step(y,3.75)*step(3.,L);vec3 be=mix(vec3(.05,.055,.06),vec3(.30,.31,.33),smoothstep(3.7,1.2,y)*.45)+vec3(.24,.25,.26)*step(.5,h1(vec2(floor(fx*7.),floor(u.x/bw)+se)))*step(y,2.2)*.35;c=mix(fe,be,ny);c=mix(c,al,step(3.95,y));gRo=mix(.5,.35,ny);gE=ny*vec3(.75,.82,.9)*(.05+.40*uNi)*smoothstep(1.,3.6,y);}
  else{float f=fract((y-4.5)/em),mu=step(.965,fract(u.x/os)),uv=step(.10,f)*step(f,.80)*step(y,H-.7);c=mix(fe,vec3(.045,.075,.10)*(.7+.6*h1(vec2(floor(u.x/os),floor((y-4.5)/em))+se)),uv*(1.-mu));vec3 V=normalize(vViewPosition);c+=uv*(1.-mu)*vec3(.32,.42,.54)*(.08+.5*pow(1.-abs(dot(normalize(vNormal),V)),2.))*(1.-uNi);gRo=mix(.45,.08,uv);gMe=uv*.3;gE=uv*(1.-mu)*vec3(1.,.84,.62)*uNi*.46*(.28+.80*smoothstep(.08,.80,f))*(.55+.75*h1(vec2(floor(u.x/os),floor((y-4.5)/em))+se+9.))*step(.4,h1(vec2(floor(u.x/6.2),floor((y-4.5)/em))+se));}}
 else if(k<4.5){/* cserép */vec2 q=vec2(u.x/.24,u.y/.34);float r=floor(q.y),a=h1(vec2(floor(q.x+.5*mod(r,2.)),r)+se),kk=min(1.,kz*2.4);c=al*(.80+.34*fol);c*=mix(1.,(.80+.34*a)*(.70+.30*smoothstep(.0,.30,fract(q.y))),kk);c=mix(c,vec3(.20,.21,.13),smoothstep(.62,.88,zz(u*.35+se*3.))*.35);gRo=.82;}
 else if(k<5.5){/* lapostető: kavics, tócsafoltok, szigetelőcsíkok */c=al*(.62+.30*zz(vP.xz*.11)+.16*(zz(vP.xz*2.3)-.5)*kz*2.);c*=1.-.10*step(.97,fract(vP.x*.2))-.18*smoothstep(.62,.78,zz(vP.xz*.07+31.));gRo=.95;}
 else if(k<6.5){/* fémtető, bevilágítókkal */float b=smoothstep(.0,.08,abs(fract(u.x*1.6)-.5));c=al*(.86+.12*fol)*mix(1.,.82+.18*b,min(1.,kz*3.));float sk=step(.80,fract(u.x/11.+se))*step(.12,fract(u.y/9.))*step(.5,H);c=mix(c,vec3(.62,.70,.72),sk*.8);gRo=.5;gMe=.15;}
 else{/* beton */c=al*(.74+.34*fol);c*=1.-.35*smoothstep(.55,.85,zz(vec2(u.x*1.4+se,u.y*.10)))*smoothstep(.1,.8,zz(u*.21+se));c*=1.-.16*step(.985,fract(u.x/3.))*kz*2.;gRo=.93;}
 if(k<3.5||k>6.5)c*=.62+.38*smoothstep(-.4,1.6,u.y);else c=mix(c,vec3(.8,.85,.92),uSn*.88);
 diffuseColor.rgb=c;}`).replace("#include <roughnessmap_fragment>","float roughnessFactor=gRo;").replace("#include <metalnessmap_fragment>","float metalnessFactor=gMe;").replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\n totalEmissiveRadiance+=gE;");};
  m.customProgramCacheKey=()=>"valosHaz";return m;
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
  const fal=(q,c,y0,y1,k,s,szin,t,le)=>{for(let i=0;i<c.length;i++){const a=c[i],b=c[(i+1)%c.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.25)continue;const m=1.6+(le?le(a,b):0),P=[[a[0],y0-m,a[1]],[b[0],y0-m,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]]],n=[(a[1]-b[1])/l,0,(b[0]-a[0])/l];lap(q,P,[[0,-m],[l,-m],[l,y1-y0],[0,y1-y0]],n,[k,y1-y0,s,l],szin,t);}};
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
    if(h.t===3||h.t===5){const cs=CS2[Math.floor(s*50)%CS2.length],y1=y0+H;fal(q,c,y0,y1+.6,h.t===3?1:2,s,h.t===3?cs:TR,0);sik(q,c,y1,h.t===3?6:5,s,h.t===3?CS2[0]:LAP[0]);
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
/* a rajthoz legközelebbi, t típusú épület befoglaló téglalapja: közép, irány, hossz, mélység, tetőmagasság, ki: melyik oldala néz a pályára */
export function hazKeret(t){
  if(!hazVan())return null;const h=D.h.filter(h=>h.t===t&&h.d<120).sort((a,b)=>b.r-a.r)[0];if(!h)return null;const c=h.c;let bl=0,ux=1,uz=0;for(let i=0;i<c.length;i++){const a=c[i],b=c[(i+1)%c.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>bl){bl=l;ux=(b[0]-a[0])/l;uz=(b[1]-a[1])/l;}}
  let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9,mi=1e9,ma=-1e9;for(const p of c){const u=p[0]*ux+p[1]*uz,v=-p[0]*uz+p[1]*ux,y=valosTerepY(p[0],p[1]);u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);mi=Math.min(mi,y);ma=Math.max(ma,y);}
  const u=(u0+u1)/2,v=(v0+v1)/2,x=ux*u-uz*v,z=uz*u+ux*v,d=e=>valosKozel(x-uz*e,z+ux*e).d;return{x,z,ux,uz,w:u1-u0,m:v1-v0,y:Math.min(ma,mi+2.2)-.05+h.H,ki:d(20)<d(-20)?1:-1};
}
