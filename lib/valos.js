/* VALÓDI VERSENYPÁLYÁK: mért nyomvonal valódi méretben, valódi magassággal; a környék domborzata, erdői és vizei a helyükön.
   Az adat a lib/valos-adat.js-ben (nyomvonal) és az assets/tex/valos/<id>.bin-ben (magasság, felszínborítás) van; készítői: scripts/props/valos_*.py */
import * as THREE from "three";
import {VALOS} from "./valos-adat.js";
const sm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
let CE=20; /* a pálya rácsának lépésköze méterben */
/* A választó pályái közül a mértek megkapják a nyomvonalukat. A pontok csak kéréskor bomlanak ki. */
export function valosPalyak(lista){
  for(const t of lista){const V=VALOS[t.id];if(!V)continue;let p=null;
    t.valos=V;t.mintak=Math.max(1000,Math.round(V.L/5));t.control_points=V.t.map(([x,y])=>({x,y}));
    Object.defineProperty(t,"pontok",{enumerable:true,get(){if(!p){const b=Uint8Array.from(atob(V.p),c=>c.charCodeAt(0)),f=new Float32Array(b.buffer);p=[];for(let i=0;i<f.length;i+=3)p.push([f[i],f[i+1],f[i+2]]);}return p;}});}
}
let R=null,BK=null;
export const valosBukoBe=b=>{BK=b;}; /* a bukóterek: lib/valos-buko.js */
export const valosVan=()=>!!R;
export async function valosBe(def){
  R=null;BK=null;TY=null;const V=def.valos;if(!V)return null;CE=V.ce||20;
  const r=await fetch("./assets/tex/valos/"+def.id+".bin");if(!r.ok)throw new Error(def.id+".bin: "+r.status);
  const b=await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(),{W,H}=V,n=W*H,q=new Int16Array(b,0,n),h=new Float32Array(n),c=new Uint8Array(b,2*n,n),sf=V.sf?new Int8Array(b,3*n,n):null; /* sf: pontos távolság a parttól, fél méterben */
  for(let i=0;i<n;i++)h[i]=q[i]/10;
  return{id:def.id,W,H,X0:V.x0,Z0:V.z0,h,c,sf,sd:null,sz:null,tavak:[]};
}
/* A pálya mintái ismeretében: tavak, folyók, tenger szintje és partvonala; az út közeli magasságának gyorsrácsa */
export function valosKesz(G,S,el,dont,seg=5){ /* dont(i,o): a bedöntött út magassága az i. mintánál, o m-re a tengelytől, a tengelyhez képest */
  R=G;if(!G)return;G.seg=seg;const{W,H,h,c,X0,Z0}=G,n=W*H,cim=new Int32Array(n),tav=[null];
  for(let i=0;i<n;i++)if(c[i]===80&&!cim[i]){const k=tav.length,l=[i];cim[i]=k;for(let a=0;a<l.length;a++){const u=l[a],x=u%W;for(const v of[x?u-1:-1,x<W-1?u+1:-1,u-W,u+W])if(v>=0&&v<n&&c[v]===80&&!cim[v]){cim[v]=k;l.push(v);}}
    if(l.length<10){for(const u of l)cim[u]=-1;tav.push(null);continue;}
    const y=l.map(u=>h[u]).sort((a,b)=>a-b);tav.push({y:y[Math.floor(y.length*.35)],l});}
  /* a víz mindig a mellette futó út alatt van */
  for(const t of tav)if(t)for(let s=0;s<S.length;s+=6){const p=S[s];if(t.y>p.y-1.6&&t.l.some(u=>Math.hypot(X0+u%W*CE-p.x,Z0+Math.floor(u/W)*CE-p.z)<90))t.y=p.y-1.6;}
  const sd=G.sd=new Float32Array(n),sz=G.sz=new Float32Array(n),I=new Int32Array(n);
  /* távolság a partig (pozitív a vízben), két irányból söpörve */
  for(const benn of[0,1]){const d=new Float32Array(n).fill(1e6);for(let i=0;i<n;i++)if((cim[i]>0?1:0)!==benn){d[i]=0;I[i]=i;}
    const lep=(u,v,w)=>{if(d[v]+w<d[u]){d[u]=d[v]+w;I[u]=I[v];}};
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){const u=j*W+i;if(i)lep(u,u-1,1);if(j){lep(u,u-W,1);if(i)lep(u,u-W-1,1.41);if(i<W-1)lep(u,u-W+1,1.41);}}
    for(let j=H-1;j>=0;j--)for(let i=W-1;i>=0;i--){const u=j*W+i;if(i<W-1)lep(u,u+1,1);if(j<H-1){lep(u,u+W,1);if(i<W-1)lep(u,u+W+1,1.41);if(i)lep(u,u+W-1,1.41);}}
    for(let i=0;i<n;i++){if(benn){if(cim[i]>0){sd[i]=(d[i]-.5)*CE;sz[i]=tav[cim[i]].y;}}else if(cim[i]<=0){sd[i]=-(Math.min(d[i],400)-.5)*CE;sz[i]=d[i]<1e5?tav[cim[I[i]]].y:-1e3;}}}
  if(G.sf)for(let i=0;i<n;i++){const v=G.sf[i]/2;if(Math.abs(v)<62&&cim[i]>0===v>0)sd[i]=v;}
  G.tavak=tav.filter(Boolean);
  /* az út közeli mintái cellánként */
  const CG=60;G.S=S;G.dont=dont;G.el=el;G.hid=S.map((p,i)=>S.some((q,j)=>j%3===0&&p.y-q.y>4&&(p.x-q.x)**2+(p.z-q.z)**2<680&&Math.min(Math.abs(i-j),S.length-Math.abs(i-j))>30));
  const kozel=hid=>{const m=new Map();return(x,z)=>{const a=Math.floor(x/CG),b=Math.floor(z/CG),k=a*100003+b;let l=m.get(k);if(l===undefined){l=[];const u=(a+.5)*CG,v=(b+.5)*CG;for(let i=0;i<S.length;i+=3)if((hid||!G.hid[i])&&(S[i].x-u)**2+(S[i].z-v)**2<(210)**2)l.push(i);if(!l.length)l=null;m.set(k,l);}return l;};};
  G.koz=kozel(0);G.kozM=kozel(1); /* a talajhoz a hídon futó szakasz nem számít, a távolsághoz igen */
}
/* hídon fut-e az út az i. mintánál (kis ráhagyással) */
export const valosHidon=(i,r=6)=>{if(!R)return false;const n=R.hid.length;for(let k=-r;k<=r;k++)if(R.hid[(i+k+n)%n])return true;return false;};
export const valosKi=()=>{R=null;};
const cella=(x,z)=>{const f=Math.min(R.W-1.001,Math.max(0,(x-R.X0)/CE)),g=Math.min(R.H-1.001,Math.max(0,(z-R.Z0)/CE));return[Math.floor(g)*R.W+Math.floor(f),f%1,g%1];};
const be=(a,x,z)=>{const[q,u,v]=cella(x,z),W=R.W;return(a[q]*(1-u)+a[q+1]*u)*(1-v)+(a[q+W]*(1-u)+a[q+W+1]*u)*v;};
/* felszínborítás: 10 fa, 20 cserje, 30 fű, 40 szántó, 50 beépített, 60 csupasz, 80 víz, 90 mocsár */
export const borit=(x,z)=>{const f=Math.round((x-R.X0)/CE),g=Math.round((z-R.Z0)/CE);return f<0||g<0||f>=R.W||g>=R.H?0:R.c[g*R.W+f];};
export const nyersMagas=(x,z)=>be(R.h,x,z);
export const vizTav=(x,z)=>be(R.sd,x,z);
export const vizSzint=(x,z)=>{const[q]=cella(x,z);return R.sz[q];};
/* Kőrakpart ott, ahol a valóságban is kikötő vagy kiépített part van; a teteje RAK méterrel a víz fölött */
export const RAK=1.55;
const PARTOK={monaco:()=>true,singapore:()=>true,baku:()=>true,"abu-dhabi":(x,z)=>x>-60&&x<700&&z>-40&&z<760};
export const rakpart=(x,z)=>!!(R&&R.sf&&PARTOK[R.id]&&PARTOK[R.id](x,z));
export const valosRacs=()=>R&&{X0:R.X0,Z0:R.Z0,X1:R.X0+(R.W-1)*CE,Z1:R.Z0+(R.H-1)*CE,ce:CE,sf:!!R.sf};
/* Talajmagasság: a műholdas domborzat az út mellett az út magasságához simul */
export function valosMagas(x,z,d){
  let y=be(R.h,x,z)+(Math.sin(x*.031+Math.sin(z*.023)*1.9)*.5+Math.sin(z*.041+1.1)*.4)*sm(50,200,d)*.6;const e=R.el,l=R.koz(x,z);
  if(l){let s=0,w=0,mi=1e9;for(const i of l){const p=R.S[i],q=(p.x-x)**2+(p.z-z)**2,k=1/((q+30)*(q+30)*(q+30)),h=p.y+R.dont(i,x-p.x,z-p.z);s+=h*k;w+=k;if(q<e*e*2.2)mi=Math.min(mi,h);}
    const by=s/w,t=sm(e+5,e+100,d);y=(by-.45)*(1-t)+y*t;if(mi<1e8)y=Math.min(y,mi-.5);y=Math.min(y,by-.5+Math.max(0,d-e-3)*.42);y=Math.max(y,by-.6-Math.max(0,d-e-2)*.55);}
  const q=vizTav(x,z),v=vizSzint(x,z);if(q>-900&&v>-900){const P=R.sf&&rakpart(x,z);if(P&&q<0){y+=(Math.min(y,v+RAK+Math.max(0,-q-20)*.42)-y)*sm(e+2,e+26,d)*sm(-110,-35,q);if(q>-60)y=Math.max(y,v+RAK-.12);}
    const k=(P?sm(-1.5,5,q):sm(-16,24,q))*sm(e*.8,e+9,d);y=k>0?y*(1-k)+(v-4.5)*k:y;if(q<-16&&!P)y=Math.max(y,v+.35+(q+16)*.3);}
  return y;
}
/* Távoli hegyoldal: a légtávlat kékes és átlátszó marad (addig a köd fehéresre mosta, és fakóbb volt a mögötte álló hegyeknél), a messzi erdő pedig foltos lomb, nem sima felület.
   Sűrű ködben (eső, köd) minden a régi. */
export const TAVU={uMert:{value:0}}; /* 1: mért pálya */
const TAVKOD=`kf=mix(min(kf,.40),kf,su);gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor*mix(vec3(.27,.36,.47),vec3(1.),su),kf);`;
/* más anyagok (távoli fák) ugyanabba a légtávlatba kerülnek */
export function kodTav(s){s.uniforms.uMert=TAVU.uMert;s.fragmentShader="uniform float uMert;\n"+s.fragmentShader.replace("#include <fog_fragment>",`#ifdef USE_FOG
 {float su=max(1.-uMert,smoothstep(.00055,.00110,fogDensity)),kf=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);${TAVKOD}}
#endif`);}
export function valosTav(m){
  const e=m.onBeforeCompile,k=m.customProgramCacheKey.call(m);
  m.onBeforeCompile=(s,r)=>{e.call(m,s,r);s.fragmentShader=s.fragmentShader.replace("#include <common>",`#include <common>
float vtH(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
float vtZ(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(vtH(i),vtH(i+vec2(1,0)),f.x),mix(vtH(i+vec2(0,1)),vtH(i+vec2(1,1)),f.x),f.y);}`).replace("#include <fog_fragment>",`#ifdef USE_FOG
 {float d=vFogDepth,su=smoothstep(.00055,.00110,fogDensity),kf=1.-exp(-fogDensity*fogDensity*d*d);
 #ifdef USE_COLOR
 float er=smoothstep(.74,.56,vColor.g)*smoothstep(110.,330.,d);
 if(er>0.){vec2 q=vTBWorld.xz;float n=vtZ(vec2(q.x*.8+q.y*.6,q.y*.8-q.x*.6)*.13);gl_FragColor.rgb*=mix(1.,.46+.92*n,er*.9);}
 #endif
 ${TAVKOD}}
#endif`);};
  m.customProgramCacheKey=()=>k+"|tav";return m;
}
/* Fotózott hegylánc alacsony napnál: a fénykép maga sötét és hideg, ezért naplementében fekete, sima sávnak látszott. A nap felé meleg, átvilágított pára ül rá,
   a nappal szemben meleg fény éri, és a lába párásabb, mint a gerince. A look() hegyPara száma kapcsolja be pályánként (nélküle nem változik semmi).
   uGn: a nap vízszintes iránya (x,z) és a hatás ereje; esőben, hóban, éjjel nulla. */
export const GERINC={value:new THREE.Vector3(1,0,0)};
export const GERINC_VS="varying vec2 vGi;\n",GERINC_FS=`varying vec2 vGi;uniform vec3 uGn;
float gH(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float gZ(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gH(i),gH(i+vec2(1,0)),f.x),mix(gH(i+vec2(0,1)),gH(i+vec2(1,1)),f.x),f.y);}
`;
/* a gerinc vonala fák csúcsaiból áll: a képet oszloponként kicsit följebb-lejjebb olvassuk */
export const GERINC_KEP=`{float gj=0.;if(uGn.z>.001){float gx=vMapUv.x*2300.,gi=floor(gx);gj=.016*(gH(vec2(gi,3.))*(1.-abs(fract(gx)-.5)*2.)-.35);}
 diffuseColor*=texture2D(map,vec2(vMapUv.x,clamp(vMapUv.y-gj,.002,.998)));}`;
export const GERINC_KOD=`if(uGn.z>.001){float gn=max(dot(normalize(vGi),uGn.xy),0.),g4=gn*gn*gn*gn,gl=dot(gl_FragColor.rgb,vec3(.3,.6,.1)),fl=dot(fogColor,vec3(.3,.6,.1)),gv=smoothstep(.03,.22,gl);
 /* a messzi fényképen nincs már fa: fenyves és vízmosások rajza kerül rá */
 vec2 gq=vMapUv*vec2(2300.,30.);float ge=gZ(gq)*.62+gZ(vec2(gq.x*.075+gq.y*.5,gq.y*.21)+7.)*.68;
 vec3 gs=mix(vec3(gl),gl_FragColor.rgb,.58)*(.40+.92*ge)*mix(mix(vec3(1.36,1.50,.84),vec3(.56,.56,.50),gv),vec3(.92,.98,.66),gn);
 float gh=(mix(.42,.14,smoothstep(.04,.72,vMapUv.y))+.17*g4)*(.62+.38*min(uHaze,1.));
 gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(gs,fl*mix(vec3(.36,.40,.56),vec3(1.10,.68,.62),g4),gh)*min(.55+2.1*sqrt(gl),1.12)*(.72+.43*ge),uGn.z);}`;
export function gerincNap(d,ero){const h=Math.hypot(d.x,d.z)||1;GERINC.value.set(d.x/h,d.z/h,ero);}
/* A terep színe a borítás szerint: erdő alatt sötét, szántón sárgás, városban szürke */
const SZ={10:[.50,.60,.42],20:[.86,.88,.66],30:[1,1,1],40:[1.16,1.04,.70],50:[1.32,1.02,1.35],60:[1.22,1.10,.90],90:[.78,.86,.62]};
/* Városban a talaj alapja világos kő: a parkok, kertek és a hegyoldal zöldje, a burkolat homokszíne adja a képet */
const SZV={10:[.40,.56,.30],20:[.62,.72,.42],30:[.60,.74,.40],40:[.90,.84,.56],50:[1.02,.98,.92],60:[1.08,.98,.82],90:[.60,.70,.46]};
export function valosSzin(x,z,d,o,T=SZ){
  let r=0,g=0,b=0,n=0;for(const[u,v]of[[0,0],[9,4],[-8,7],[3,-10]]){const s=T[borit(x+u,z+v)]||T[30];r+=s[0];g+=s[1];b+=s[2];n++;}const k=sm(22,70,d)/n;o[0]=1+(r-n)*k;o[1]=1+(g-n)*k;o[2]=1+(b-n)*k;return o;
}
/* A tavak, folyók, tenger lapja a partvonalat kicsit túlnyúlva; a part rézsűje takarja a szélét */
export function valosViz(){
  if(!R||!R.tavak.length)return null;const{W,H,sd,sz,X0,Z0}=R,p=[],uv=[],ix=[],V=new Map(),cs=(i,j,y)=>{const k=j*W+i+"|"+y;let q=V.get(k);if(q===undefined){q=p.length/3;const x=X0+i*CE,z=Z0+j*CE;p.push(x,y,z);uv.push(x/3400,z/3400);V.set(k,q);}return q;};
  for(let j=0;j<H-1;j++)for(let i=0;i<W-1;i++){const q=j*W+i;if(Math.max(sd[q],sd[q+1],sd[q+W],sd[q+W+1])<-9)continue;const y=sd[q]>sd[q+1]?sz[q]:sz[q+1],a=cs(i,j,y),b=cs(i+1,j,y),c=cs(i,j+1,y),d=cs(i+1,j+1,y);ix.push(a,c,b,b,c,d);}
  /* a rács szélén túl a nagy vizek a látóhatárig folytatódnak */
  const F=2600;for(const[i0,j0,di,dj,nx,nz,l]of[[0,0,1,0,0,-1,W],[0,H-1,1,0,0,1,W],[0,0,0,1,-1,0,H],[W-1,0,0,1,1,0,H]])for(let k=0;k<l-1;k++){const i=i0+di*k,j=j0+dj*k,q=j*W+i,q2=q+di+dj*W;if(sd[q]<25||sd[q2]<25)continue;
    const y=sz[q],n=p.length/3,x=X0+i*CE,z=Z0+j*CE,x2=x+di*CE,z2=z+dj*CE;for(const[a,b]of[[x,z],[x2,z2],[x+nx*F,z+nz*F],[x2+nx*F,z2+nz*F]]){p.push(a,y,b);uv.push(a/3400,b/3400);}
    (di?nz:-nx)>0?ix.push(n,n+2,n+1,n+1,n+2,n+3):ix.push(n,n+1,n+2,n+1,n+3,n+2);}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));g.setAttribute("normal",new THREE.Float32BufferAttribute(new Float32Array(p.length).map((_,i)=>i%3===1?1:0),3));g.setIndex(ix);
  const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial());m.name="water";m.userData.noMerge=true;return m;
}
/* Tavak, folyók: nyugodtabb, távolodva kisimuló hullám és mélyebb, zöldesebb szín, hogy magasról se legyen zajos */
export function valosVizAnyag(m,ej){
  if(!m)return;const elo=m.onBeforeCompile,kulcs=m.customProgramCacheKey.bind(m);if(!ej){m.color.set(0x17383d);m.emissive.set(0x0b2d33);m.envMapIntensity*=.45;} /* nappal a víz ne legyen világosabb a fölötte álló égnél */m.roughness=Math.max(m.roughness,.12);
  m.onBeforeCompile=(s,r)=>{elo(s,r);const a="normal = normalize(mix(normal, waterNormalV, uWaterWave.y));";if(!s.fragmentShader.includes(a))console.warn("víz: a hullám csillapítása nem illeszthető");
    s.fragmentShader=s.fragmentShader.replace(a,a+"\n  { float nyug = .05 + .36 * exp(-gWaterDist / 130.); vec3 fel = normalize(mat3(viewMatrix) * vec3(0., 1., 0.)); normal = normalize(mix(fel, normal, nyug)); gWaterNormalW = normalize(mix(vec3(0., 1., 0.), gWaterNormalW, .12 + .7 * exp(-gWaterDist / 160.))); }");};
  m.customProgramCacheKey=()=>kulcs()+"|valosviz";m.needsUpdate=true;
}
/* Véletlen hely, ahol a borítás illik: f(borítás) a valószínűség */
export function valosHely(r,f,proba=30){for(let k=0;k<proba;k++){const x=R.X0+40+r()*(R.W*CE-80),z=R.Z0+40+r()*(R.H*CE-80);if(r()<f(borit(x,z)))return[x,z];}return null;}
/* A környék átlagos magassága a középponttól r távolságra: ide ülnek a látóhatár hegyei */
export const valosSzint=(x,z,r)=>{let s=0;for(let i=0;i<24;i++)s+=be(R.h,x+Math.cos(i*.2618)*r,z+Math.sin(i*.2618)*r);return s/24;};
export const valosTer=()=>R&&{x:R.X0+R.W*CE/2,z:R.Z0+R.H*CE/2,m:Math.max(R.W,R.H)*CE,T:R.W*R.H*CE*CE};
/* Távolság a pályától és az út magassága ott (a közeli minták rácsából gyorsan; messze durvább) */
export function valosUt(x,z){
  const l=R.kozM(x,z),S=R.S,n=l?l.length:S.length,q=l?1:24;let bd=1e12,b=0;for(let k=0;k<n;k+=q){const i=l?l[k]:k,p=S[i],d=(p.x-x)**2+(p.z-z)**2;if(d<bd){bd=d;b=i;}}
  if(!BK||!l)return[Math.sqrt(bd),S[b].y];
  /* a bukótér mentén a korlát kijjebb van: a távolság annyival kevesebb, így minden díszlet a korláton túlra kerül */
  const N=BK.N,b0=b;for(let k=-2;k<=2;k++){const i=(b0+k+N)%N,p=S[i],d=(p.x-x)**2+(p.z-z)**2;if(d<bd){bd=d;b=i;}}
  const p=S[b],t=BK.T[b],D=BK.D[b],u=Math.max(-.5,Math.min(.5,((x-p.x)*t.x+(z-p.z)*t.z)/BK.seg)),d=Math.hypot(x-p.x-u*BK.seg*t.x,z-p.z-u*BK.seg*t.z),
    E=BK.E[(x-p.x)*D.x+(z-p.z)*D.z>0?1:0],e=E[b]*(1-Math.abs(u))+E[(b+(u<0?N-1:1))%N]*Math.abs(u);
  return[d<=BK.el?d:d<=BK.el+e?BK.el:d-e,p.y];
}
/* Terep változó sűrűséggel: az út mellett finom, távolabb ritkuló háló, külön kirajzolható tömbökben.
   C: {samples,sides,N,bankY,ex: az útpadka széle, W2: fél útszélesség, low, tint} */
/* a kirajzolt terepháló magassága egy pontban (a háló lapjain, nem a képlet szerint) */
let TY=null;
export const valosTerepY=(x,z)=>TY?TY(x,z):valosMagas(x,z,valosUt(x,z)[0]);
/* a legközelebbi hely az úton: i minta, s méter, d távolság, lat előjeles oldaltáv (+: sides iránya) */
export function valosKozel(x,z){
  const S=R.S,l=R.kozM(x,z),n=l?l.length:S.length,q=l?1:12;let bd=1e12,b=0;for(let k=0;k<n;k+=q){const i=l?l[k]:k,d=(S[i].x-x)**2+(S[i].z-z)**2;if(d<bd){bd=d;b=i;}}
  const N=S.length;for(let m=l?2:12,c=b,k=-m;k<=m;k++){const i=(c+k+N)%N,d=(S[i].x-x)**2+(S[i].z-z)**2;if(d<bd){bd=d;b=i;}}
  const a=S[(b+N-1)%N],c=S[(b+1)%N],tx=c.x-a.x,tz=c.z-a.z,L=Math.hypot(tx,tz)||1;return{i:b,s:b*R.seg,d:Math.sqrt(bd),lat:(-(x-S[b].x)*tz+(z-S[b].z)*tx)/L};
}
export async function valosTerep(C,szunet){
  const{X0,Z0,W,H}=R,B=8,T=160,X1=X0+(W-1)*CE,Z1=Z0+(H-1)*CE,nx=Math.ceil((X1-X0)/T),nz=Math.ceil((Z1-Z0)/T),h=new Map(),KU=1<<15,S=C.samples,cx=(X0+X1)/2,cz=(Z0+Z1)/2;
  const lep=C.low?[2,4,10]:[1,2,5];
  const mag=(i,j)=>{const k=i*KU+j;let y=h.get(k);if(y===undefined){const x=X0+i*B,z=Z0+j*B,d=valosUt(x,z)[0];y=valosMagas(x,z,d)+(Math.sin(x*.22+Math.sin(z*.17)*1.7)*.5+Math.sin(z*.27+1.3)*.3)*.16*sm(42,150,d);h.set(k,y);}return y;};
  /* csempék finomsága */
  const fok=new Uint8Array(nx*nz).fill(2);
  for(let k=0;k<C.N;k+=6){const p=S[k],a=(p.x-X0)/T,b=(p.z-Z0)/T;for(let j=Math.floor(b)-4;j<=b+4;j++)for(let i=Math.floor(a)-4;i<=a+4;i++){if(i<0||j<0||i>=nx||j>=nz)continue;const d=Math.hypot(Math.max(0,i-a,a-i-1),Math.max(0,j-b,b-j-1))*T,f=d<70?0:d<430?1:2,q=j*nx+i;if(f<fok[q])fok[q]=f;}}
  if(szunet)await szunet();
  for(let q=0;q<fok.length;q++)if(!fok[q]){const i0=q%nx*20,j0=Math.floor(q/nx)*20,c=lep[0];for(let j=0;j<=20;j+=c)for(let i=0;i<=20;i+=c)mag(i0+i,j0+j);if(szunet&&q%60===0)await szunet();}
  /* a domb sehol se nőjön át az úton */
  {const c=lep[0],cs=B*c,offs=[-C.ex,-C.W2,0,C.W2,C.ex];
   for(let m=0;m<3;m++)for(let k=0;k<C.N;k++){if(R.hid[k])continue;for(const o of C.tobb?offs.concat(C.tobb(k)):offs){const x=(S[k].x+C.sides[k].x*o-X0)/cs,z=(S[k].z+C.sides[k].z*o-Z0)/cs,i=Math.floor(x)*c,j=Math.floor(z)*c,u=x%1,v=z%1,q=[[i,j],[i+c,j],[i,j+c],[i+c,j+c]],y=q.map(a=>mag(...a));
     const top=Math.max(y[0]*(1-u)*(1-v)+y[1]*u*(1-v)+y[2]*(1-u)*v+y[3]*u*v,u+v<1?y[0]+(y[1]-y[0])*u+(y[2]-y[0])*v:y[3]+(y[2]-y[3])*(1-u)+(y[1]-y[3])*(1-v)),t=top-(S[k].y+C.bankY(k,o)-.14);
     if(t>0)for(const[a,b]of q)h.set(a*KU+b,h.get(a*KU+b)-t);}}}
  if(szunet)await szunet();
  TY=(x,z)=>{const a=Math.floor((x-X0)/T),b=Math.floor((z-Z0)/T);if(a<0||b<0||a>=nx||b>=nz)return valosMagas(x,z,valosUt(x,z)[0]);const s=lep[fok[b*nx+a]],f=(x-X0)/(B*s),g=(z-Z0)/(B*s),i=Math.floor(f)*s,j=Math.floor(g)*s,u=f%1,v=g%1,p=mag(i+s,j),q=mag(i,j+s);
    if(u+v<1){const y=mag(i,j);return y+(p-y)*u+(q-y)*v;}const y=mag(i+s,j+s);return y+(q-y)*(1-u)+(p-y)*(1-v);};
  const ki=[],TB=8,o=[1,1,1];let tri=0;
  for(let tj=0;tj<nz;tj+=TB)for(let ti=0;ti<nx;ti+=TB){
    const p=[],n=[],c=[],uv=[],ix=[];
    const pont=(i,j,le,cc)=>{const x=X0+i*B,z=Z0+j*B,y=mag(i,j),gx=mag(i-cc,j)-mag(i+cc,j),gz=mag(i,j-cc)-mag(i,j+cc),l=Math.hypot(gx,gz,2*cc*B),d=valosUt(x,z)[0];
      p.push(x,y-le,z);n.push(gx/l,2*cc*B/l,gz/l);uv.push((x-cx)/2100+.5,.5-(z-cz)/2100);
      const w=Math.sin(x*.010+Math.sin(z*.0068)*2.2)*.5+Math.sin(z*.0125+1.7)*.3+Math.sin((x+z)*.0034)*.2,dry=Math.max(0,Math.sin(x*.0042-1.3)*Math.cos(z*.0038+.6))*.55,far=sm(240,900,d);
      let r=.80+.30*w+dry*.42-far*.12,g=.82+.26*w-dry*.10-far*.04,b=.74+.19*w-dry*.48+far*.07;if(d<52){r*=.94;g*=.99;b*=.9;}valosSzin(x,z,d,o,C.varos?SZV:SZ);
      c.push(Math.min(1.4,Math.max(.3,r*o[0]))*C.tint[0],Math.min(1.2,Math.max(.3,g*o[1]))*C.tint[1],Math.min(1.4,Math.max(.26,b*o[2]))*C.tint[2]);return p.length/3-1;};
    for(let b=tj;b<Math.min(nz,tj+TB);b++)for(let a=ti;a<Math.min(nx,ti+TB);a++){const f=fok[b*nx+a],s=lep[f],m=20/s,i0=a*20,j0=b*20,v0=p.length/3;
      for(let j=0;j<=m;j++)for(let i=0;i<=m;i++)pont(i0+i*s,j0+j*s,0,f===2?s:Math.max(1,s));
      for(let j=0;j<m;j++)for(let i=0;i<m;i++){const q=v0+j*(m+1)+i;ix.push(q,q+m+1,q+1,q+1,q+m+1,q+m+2);}
      /* szoknya, ahol más sűrűségű csempe jön */
      for(const[da,db]of[[0,-1],[0,1],[-1,0],[1,0]]){const na=a+da,nb=b+db;if(na<0||nb<0||na>=nx||nb>=nz||fok[nb*nx+na]===f)continue;
        const e=[];for(let k=0;k<=m;k++){const i=da?(da<0?0:m):k,j=db?(db<0?0:m):k,q=v0+j*(m+1)+i,w=p.length/3;for(const[A,z]of[[p,3],[n,3],[c,3]])for(let y=0;y<z;y++)A.push(A[q*z+y]);uv.push(uv[q*2],uv[q*2+1]);p[w*3+1]-=5;e.push(q,w);}
        for(let k=0;k<m;k++){const A=e[2*k],A2=e[2*k+1],Q=e[2*k+2],Q2=e[2*k+3];ix.push(A,A2,Q,Q,A2,Q2,A,Q,A2,Q,Q2,A2);}}}
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("normal",new THREE.Float32BufferAttribute(n,3));g.setAttribute("color",new THREE.Float32BufferAttribute(c,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeBoundingSphere();ki.push(g);tri+=ix.length/3;
    if(szunet)await szunet();
  }
  /* a mért környéken túl a táj lankásan folytatódik a látóhatár hegyeiig */
  {const K=7,L=[0,90,240,480,850,1400,2300,3800],sx=[],p=[],n=[],c=[],uv=[],ix=[],tx=[],tz=[];const oszt=(A,B2,o2)=>{const m=Math.round((B2-A)/200);for(let i=K;i>0;i--)o2.push(A-L[i]);for(let i=0;i<=m;i++)o2.push(A+(B2-A)*i/m);for(let i=1;i<=K;i++)o2.push(B2+L[i]);return m;};
   const A1=X0+nx*T,B1=Z0+nz*T,mx=oszt(X0,A1,tx),mz=oszt(Z0,B1,tz),w=tx.length,y=(x,z)=>{const q=Math.hypot(Math.max(0,X0-x,x-A1),Math.max(0,Z0-z,z-B1));return be(R.h,x,z)-(q<1?1.5:0)+sm(0,1200,q)*(Math.sin(x*.0021+1)*Math.cos(z*.0026)*16+Math.sin((x-z)*.0011)*14);};
   tz.forEach(z=>tx.forEach(x=>{const v=vizTav(x,z)>25&&vizSzint(x,z)>-900;p.push(x,v?vizSzint(x,z)-9:y(x,z),z);valosSzin(x,z,900,o,C.varos?SZV:SZ);c.push(.72*o[0]*C.tint[0],.80*o[1]*C.tint[1],.70*o[2]*C.tint[2]);uv.push((x-cx)/2100+.5,.5-(z-cz)/2100);}));
   for(let j=0;j<tz.length-1;j++)for(let i=0;i<w-1;i++){if(i>=K&&i<K+mx&&j>=K&&j<K+mz)continue;const q=j*w+i;ix.push(q,q+w,q+1,q+1,q+w,q+w+1);}
   const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("color",new THREE.Float32BufferAttribute(c,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();ki.push(g);tri+=ix.length/3;}
  return{lista:ki,tri};
}
/* A régi, rövidített vonalvezetéshez írt helyek (a kör hányadában) átszámítása a valódi kanyarokhoz */
const HELY={
 "suzuka":[[.10,.155],[.14,.17],[.575,.595],[.58,.64],[.62,.68],[.68,.70],[.76,.73],[.84,.755],[.88,.875],[.885,.815],[.90,.865]],
 "le-mans":[[.045,.0665],[.16,.135],[.315,.50],[.48,.52],[.64,.722],[.655,.73],[.695,.768],[.72,.79],[.76,.885],[.845,.872],[.94,.975]]};
const SAV={"le-mans":[[.54,.62,.012],[.66,.715,.07],[.92,.965,-.008]]};
export function hely(id,f){if(!R)return f;const h=(HELY[id]||[]).find(q=>Math.abs(q[0]-f)<1e-6);if(h)return h[1];const s=(SAV[id]||[]).find(q=>f>=q[0]&&f<=q[1]);return s?f+s[2]:f;}
/* Híd ott, ahol a pálya önmaga fölött megy át (Suzuka): vasbeton lemez, mellvéd, két hídfő */
export function valosHid(C,anyag){
  const ki=[],{samples:S,sides:D,N}=C,b=C.W2+4.2;if(!R||!R.hid.some(Boolean))return ki;
  for(let i=0;i<N;i++){if(!R.hid[i]||R.hid[(i+N-1)%N])continue;let n=1;while(R.hid[(i+n)%N])n++;const a=i-3,m=n+6,p=[],ix=[],pf=[[-b,.95],[-b-.45,.95],[-b-.45,-1.75],[-b+1.4,-2.15],[b-1.4,-2.15],[b+.45,-1.75],[b+.45,.95],[b,.95],[b,-.45],[-b,-.45]],q=pf.length,I=k=>((a+k)%N+N)%N;
    for(let k=0;k<=m;k++){const j=I(k);for(let e=0;e<q;e++)for(const[o,y]of[pf[e],pf[(e+1)%q]])p.push(S[j].x+D[j].x*o,S[j].y+C.bankY(j,Math.sign(o)*Math.min(Math.abs(o),C.W2))+y,S[j].z+D[j].z*o);}
    for(let k=0;k<m;k++)for(let e=0;e<q;e++){const u=(k*q+e)*2,v=u+q*2;ix.push(u,v,u+1,u+1,v,v+1);}
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();ki.push(g);
    for(const k of[2,m-2]){const j=I(k),w=new THREE.BoxGeometry(2*b+.6,9,1.6);w.rotateY(Math.atan2(-D[j].z,D[j].x));w.translate(S[j].x,S[j].y-6.4,S[j].z);ki.push(w);}}
  return ki.map(g=>{const o=new THREE.Mesh(g,anyag);o.name="valosHid";o.castShadow=o.receiveShadow=true;return o;});
}
