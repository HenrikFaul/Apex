/* A mért pályák bukóterei: a kanyarok külső ívén a korlát kijjebb kerül, előtte kavicságy vagy aszfaltos kifutó.
   A szélesség az érkezési sebességből adódik; víz, meredek domboldal, másik pályaszakasz és a rajt környéke szűkíti.
   Ahol nincs bukótér, füves sáv fut az út mellett. */
import * as THREE from "three";
import {vizTav,nyersMagas,valosVan,valosHidon,valosBukoBe,valosKozel} from "./valos.js";
import {hazPontok} from "./valos-hazak.js";
import {ZAJ} from "./nappal.js";
import {zajU} from "./zajkep.js";
/* m: legnagyobb többletszélesség (m) · a: az aszfaltos kifutók aránya · k: a kavics színe · f: festett sávok színpárja az aszfalton */
const T={
 "abu-dhabi":{m:36,a:1,k:[1.10,1.0,.84],f:[0x0f98a6,0x0b5f86]},hungaroring:{m:20,a:.35,k:[1.10,1.0,.84],f:[0xb8202c,0x2f7a4a]},
 spa:{m:28,a:.4,k:[1.02,.95,.84]},silverstone:{m:34,a:.5,k:[1.08,1.0,.86]},monza:{m:26,a:.3,k:[1.06,1.02,.95]},suzuka:{m:15,a:.18,k:[1.04,.93,.78]},
 "red-bull-ring":{m:24,a:.3,k:[1.0,.99,.96]},"apex-alpen":{m:18,a:.2,k:[1.02,1.0,.96]},"le-mans":{m:17,a:.25,k:[1.10,.98,.80]},"nurburgring-gt":{m:3.5,a:.1,k:[.96,.93,.88]},
 zandvoort:{m:13,a:.15,k:[1.16,1.05,.86]},imola:{m:17,a:.2,k:[1.06,1.0,.90]},interlagos:{m:12,a:.55,k:[1.05,.94,.80]},cota:{m:34,a:.85,k:[1.08,.98,.82],f:[0xb3261c,0x1f4fa0]},
 bahrain:{m:32,a:.9,k:[1.12,1.0,.82],f:[0xb8a27a,0x7d2a26]},qatar:{m:30,a:.45,k:[1.14,1.03,.86],f:[0x7a1f3d,0x2f9aa0]},barcelona:{m:26,a:.4,k:[1.12,1.0,.84]},
 shanghai:{m:32,a:.7,k:[1.04,.99,.92]},"mexico-city":{m:15,a:.6,k:[1.0,.96,.90]},melbourne:{m:12,a:.2,k:[1.10,1.0,.84]}};
let B=null;
export const bukoVan=()=>!!B&&valosVan();
/* a többletszélesség az i. mintánál, illetve s méternél a megadott oldalon */
export const bukoE=(i,sgn)=>bukoVan()?B.E[sgn>0?1:0][i]||0:0;
export function bukoS(s,sgn){if(!bukoVan())return 0;const E=B.E[sgn>0?1:0],n=B.N,f=((s/B.seg)%n+n)%n,i=Math.floor(f)%n,a=f-Math.floor(f);return E[i]*(1-a)+E[(i+1)%n]*a;}
export const bukoLejt=(s,sgn)=>(bukoS(s+2,sgn)-bukoS(s-2,sgn))/4;
/* a talaj az út mellett: "gravel" | "asphalt" | null (füves sáv) */
export function bukoTalaj(i,lat){if(!bukoVan())return null;const m=B.M[lat>0?1:0][i];if(!(m>=0))return null;/* pályaváltáskor az autó helye még a régi pályáé lehet */const g=B.L[m],o=Math.abs(lat)-g.o0,v=Math.min((i-g.i0+B.N)%B.N,(g.i1-i+B.N)%B.N)*B.seg*.55;return Math.min(o,v)>0?g.asz?"asphalt":"gravel":null;}
/* C: {id,samples,sides,tangents,curv,signedCurv,N,segLen,W2: fél útszélesség, el: a korlát alaphelye, kerbW} */
export function bukoTerv(C){
  B=null;valosBukoBe(null);const K=T[C.id];if(!K||!valosVan())return;
  const{samples:S,sides:D,N,segLen:seg,el}=C,c=new Float32Array(N),I=i=>(i%N+N)%N,sm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
  for(let i=0;i<N;i++){let q=0;for(let k=-2;k<=2;k++)q+=C.signedCurv[I(i+k)];c[i]=q/5;}
  /* milyen gyorsan érkezik, aki nem fékez */
  const vk=c.map(q=>Math.min(88,Math.sqrt(30/Math.max(Math.abs(q),.0005)))),v=Float32Array.from(vk);
  for(let k=0;k<2*N;k++){const i=k%N,j=I(k+1),q=v[i];v[j]=Math.min(vk[j],Math.sqrt(q*q+2*seg*9.5*Math.max(.04,1-q/95)));}
  /* kanyarok */
  const kk=[];for(let i=0;i<N;i++){if(Math.abs(c[i])<=.0026||Math.abs(c[I(i-1)])>.0026&&c[I(i-1)]*c[i]>0)continue;
    let n=1,q=c[i]*seg,mi=vk[i];while(n<N/3&&c[I(i+n)]*c[i]>0&&Math.abs(c[I(i+n)])>.0026){q+=c[I(i+n)]*seg;mi=Math.min(mi,vk[I(i+n)]);n++;}
    if(Math.abs(q)>.2)kk.push({i,n,q,mi,be:v[I(i-Math.round(20/seg))]});}
  const L=[],E=[new Float32Array(N),new Float32Array(N)],hs=i=>{const x=Math.sin(i*127.1+C.id.length*31.7)*43758.5;return x-Math.floor(x);};
  kk.forEach((k,j)=>{const ko=kk[(j+1)%kk.length],sg=k.q>0?1:0,di=Math.max(0,k.be*k.be-k.mi*k.mi),ig=Math.min(1,Math.min(1,di/4600)*.8+Math.min(1,Math.max(0,k.mi-28)/45)*.62)*sm(.16,.7,Math.abs(k.q));
    const sikan=ko&&ko.q*k.q<0&&((ko.i-k.i-k.n+2*N)%N)*seg<70&&k.be-k.mi>28,i0=k.i-Math.round(32/seg),n=k.n+Math.round((32+Math.min(75,20+k.mi*.9))/seg);
    if(K.m*ig<2.6)return; /* lassú, kis kanyar: csak füves szegély */
    L.push({sg,i0,n,m:K.m*ig,be:k.n,asz:sikan||hs(j+1)<K.a});});
  /* egy oldalon egymásba érő ágyak összevonása */
  for(const sg of[0,1]){const l=L.filter(g=>g.sg===sg).sort((a,b)=>a.i0-b.i0);for(let q=1;q<l.length;q++){const a=l[q-1],b=l[q];if(a.i0+a.n>=b.i0-2){const v=a.i0+a.n;if(a.asz===b.asz||b.n<14||a.n<14){b.asz=a.n>b.n?a.asz:b.asz;b.reszek=(a.reszek||[{...a}]).concat([{...b}]);b.n=Math.max(v,b.i0+b.n)-a.i0;b.i0=a.i0;a.ki=1;}else{const h=Math.round((v+b.i0)/2);a.n=h-a.i0-1;b.n=b.i0+b.n-h;b.i0=h;}}}}
  const ag=L.filter(g=>!g.ki&&g.n>5);
  for(const g of ag)for(const r of g.reszek||[g]){const e=E[g.sg];for(let k=0;k<=g.n;k++){const s=(g.i0+k-r.i0),w=r.m*sm(0,Math.max(6,32/seg+r.be*.3),s)*(1-sm(r.n-Math.min(12,r.n*.4),r.n,s));if(s>=0&&s<=r.n){const i=I(g.i0+k);e[i]=Math.max(e[i],w);}}}
  /* ami szűkíti: valódi épületek és lelátók, víz, domboldal, másik pályaszakasz, a rajt környéke */
  for(const[x,z]of hazPontok()){const k=valosKozel(x,z),o=Math.abs(k.lat);if(o<el||k.d>o+6)continue;for(let q=-2;q<=2;q++){const i=I(k.i+q),e=E[k.lat>0?1:0];e[i]=Math.min(e[i],Math.max(0,o-el-3));}}
  for(const sg of[0,1]){const e=E[sg],sgn=sg?1:-1;for(let i=0;i<N;i++){if(e[i]<=0)continue;const s=i*seg,p=S[i],d=D[i];if(s<130||s>N*seg-200||valosHidon(i,14)){e[i]=0;continue;}
    for(let j=0;j<N;j++){if(Math.min(Math.abs(i-j),N-Math.abs(i-j))*seg<70)continue;const x=S[j].x-p.x,z=S[j].z-p.z;if(Math.abs(x*d.z-z*d.x)>22)continue;const l=(x*d.x+z*d.z)*sgn;if(l>0&&l<2*el+2*K.m+12)e[i]=Math.min(e[i],Math.max(0,(l-2*el-7)*.5));}
    for(let o=el+2;o<el+e[i]+3;o+=4){const x=p.x+d.x*sgn*o,z=p.z+d.z*sgn*o;if(vizTav(x,z)>-20||Math.abs(nyersMagas(x,z)-p.y)>6.5){e[i]=Math.max(0,o-el-5);break;}}}
    for(let k=0;k<2*N;k++)e[k%N]=Math.min(e[k%N],e[I(k-1)]+.27*seg);for(let k=2*N;k>0;k--)e[k%N]=Math.min(e[k%N],e[(k+1)%N]+.27*seg);
    for(let q=0;q<3;q++){const f=Float32Array.from(e);for(let i=0;i<N;i++)e[i]=(f[I(i-1)]+2*f[i]+f[I(i+1)])/4;}
    for(let i=0;i<N;i++)if(e[i]<.05)e[i]=0;}
  const M=[new Int16Array(N).fill(-1),new Int16Array(N).fill(-1)];
  ag.forEach((g,q)=>{g.o0=C.W2+C.kerbW+(g.asz?-.04:1.9);g.i1=I(g.i0+g.n);g.i0=I(g.i0);for(let k=0;k<=g.n;k++)M[g.sg][I(g.i0+k)]=q;});
  B={E,M,L:ag,N,seg,el,K,id:C.id};valosBukoBe({E,S,D,T:C.tangents,N,seg,el});
}
/* A kavicságyak és kifutók felülete. A: {fu: füves anyag (saját másolat), kavics, aszfalt: textúrák} */
let anyagom=null;
function anyag(A){
  if(anyagom)return anyagom;const m=anyagom=A.fu;m.polygonOffset=true;m.polygonOffsetFactor=-1.5;m.polygonOffsetUnits=-3;
  const prev=m.onBeforeCompile,key=m.customProgramCacheKey.call(m),U=m.userData.U={uKav:{value:A.kavics},uAsz:{value:A.aszfalt},uKs:{value:new THREE.Vector3(1,1,1)},uF1:{value:new THREE.Color()},uF2:{value:new THREE.Color()},uFe:{value:0}};
  m.onBeforeCompile=(sh,r)=>{prev.call(m,sh,r);Object.assign(sh.uniforms,U);
    sh.vertexShader="attribute vec4 aB;varying vec4 vB;varying vec3 vBp;\n"+sh.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vB=aB;vBp=(modelMatrix*vec4(position,1.)).xyz;");
    sh.fragmentShader="varying vec4 vB;varying vec3 vBp;uniform sampler2D uKav,uAsz;uniform vec3 uKs,uF1,uF2;uniform float uFe;float mM=0.,mA=0.;\n"+sh.fragmentShader.replace("#include <roughnessmap_fragment>",`{
 vec2 p=vBp.xz;float ta=vB.z,kz=1./(1.+length(vViewPosition)*.045),za=nN(p*.55+3.)*.62+nN(p*2.3+9.)*.38,dd=min(vB.x+(za-.5)*1.15*(1.-ta),vB.y+(za-.5)*2.4*(1.-ta)),w=max(fwidth(dd),.02);
 float m=smoothstep(-w,w,dd);mM=m;mA=m*ta;
 float a=nN(p*.11),b=nN(p*.7+3.),c=nN(p*15.),d=nN(p*37.),o=vB.x+vB.w;
 /* kavics: szemcse, gereblyézett barázdák, egy-egy keréknyom, a fű felé földes szegély */
 vec3 kv=texture2D(uKav,p*.42).rgb;kv=mix(vec3(dot(kv,vec3(.333))),kv,.5)*uKs*1.30;
 float br=sin(o*9.4+nN(p*.4)*2.)*.5+.5,ny=smoothstep(.70,.84,nN(vec2(o*.9,p.x*.012+p.y*.012+4.)))*(.5+.5*sin(o*5.));
 kv*=.80+.22*a+.18*(b-.5)+kz*(.7*(c-.5)+.6*(d-.5))+(br-.5)*.15*(.35+kz);kv*=1.-.22*ny;
 kv=mix(kv*vec3(.62,.56,.46),kv,smoothstep(.0,.55,dd));kv=mix(kv,kv*vec3(.80,.90,.66),smoothstep(.70,.86,nN(p*.19+53.))*.55);
 /* aszfalt: a pályánál világosabb, kopott, sávosan terített, halvány guminyomokkal */
 /* messziről a kép átlaga, hogy az ismétlődés ne rajzoljon rácsot */vec3 as=vec3(mix(dot(textureLod(uAsz,p*.16,9.).rgb,vec3(.333)),dot(texture2D(uAsz,p*.16).rgb,vec3(.333)),clamp(28./length(vViewPosition),0.,1.)))*vec3(1.02,1.01,1.0)*1.75;as*=.86+.20*a+.12*(b-.5)+kz*.35*(d-.5);
 float sv=floor(o/4.2);as*=.95+.10*fract(sin(sv*17.3)*43.7);as*=1.-.35*smoothstep(.06,.0,abs(fract(o/4.2)-.5)*4.2-2.04);
 as*=1.-.30*smoothstep(.66,.84,nN(vec2(o*1.7,p.x*.02+p.y*.017)));
 if(uFe>.5){float f=fract((o-5.5)/5.),q=max(fwidth(o/5.),.003),s1=smoothstep(.0,q,f)*(1.-smoothstep(.42,.42+q,f));vec3 fc=mod(floor((o-5.5)/5.),2.)<.5?uF1:uF2;as=mix(as,fc*(.55+.9*as),s1*step(5.5,o)*(.72+.28*c));}
 diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.30*(1.-ta)*smoothstep(-.7,.0,dd)),mix(kv,as,ta),m);}
#include <roughnessmap_fragment>
 roughnessFactor=mix(roughnessFactor,mix(1.,.86,vB.z),mM);`).replace("#include <normal_fragment_maps>","#include <normal_fragment_maps>\n normal=normalize(mix(normal,nonPerturbedNormal,mA*.85+mM*.1));");
    sh.uniforms.tZaj=zajU.tZaj;if(sh.fragmentShader.indexOf("float nN(")<0)sh.fragmentShader=ZAJ+"\n"+sh.fragmentShader;};
  m.customProgramCacheKey=()=>key+"|buko";return m;
}
export function bukoEpit(C,A){
  if(!bukoVan())return null;const{E,L,N,seg,el,K}=B,{samples:S,sides:D,bankY}=C,p=[],b=[],uv=[],ix=[],m=anyag(A),U=m.userData.U;U.uKs.value.set(...K.k);U.uFe.value=K.f?1:0;if(K.f){U.uF1.value.set(K.f[0]);U.uF2.value.set(K.f[1]);}
  for(const g of L){const sgn=g.sg?1:-1,OSZ=9,i0=g.i0,v0=p.length/3,kezd=g.asz?C.W2+C.kerbW-.05:C.W2+C.kerbW+.6;
    for(let k=0;k<=g.n;k++){const i=(i0+k)%N,ki=el+E[g.sg][i]+.32,h=Math.min(k,g.n-k)*seg*.55;for(let q=0;q<=OSZ;q++){const f=q/OSZ,o=kezd+(ki-kezd)*f*(.55+.45*f);
      p.push(S[i].x+D[i].x*sgn*o,S[i].y+bankY(i,sgn*o)+(g.asz?.026-.03*Math.min(1,f*3):-.016),S[i].z+D[i].z*sgn*o);b.push(o-g.o0,h,g.asz?1:0,g.o0-C.W2);uv.push(o/6.5,(i0+k)*seg/6.5);}}
    for(let k=0;k<g.n;k++)for(let q=0;q<OSZ;q++){const u=v0+k*(OSZ+1)+q,w=u+OSZ+1;sgn>0?ix.push(u,u+1,w,u+1,w+1,w):ix.push(u,w,u+1,u+1,w,w+1);}}
  if(!ix.length)return null;
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("aB",new THREE.Float32BufferAttribute(b,4));g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
  /* a körüljárás iránya pályánként azonos, de a biztonság kedvéért a felület mindig felfelé néz */
  const n=g.attributes.normal;let fel=0;for(let i=0;i<n.count;i++)fel+=n.getY(i);if(fel<0){for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t;}g.setIndex(ix);g.computeVertexNormals();}
  const o=new THREE.Mesh(g,m);o.name="bukoter";o.receiveShadow=true;o.userData.noMerge=true;return o;
}
/* a terep ne nőjön át a bukótéren: az i. mintánál ellenőrizendő oldaltávok */
export const bukoPontok=i=>{if(!bukoVan())return[];const l=[];for(const sg of[0,1]){const e=B.E[sg][i];if(e>.5)for(let o=B.el;o<B.el+e+3;o+=5)l.push(o*(sg?1:-1));}return l;};
/* az ágyak listája ellenőrzéshez: [kezdet m, vég m, oldal, aszfalt, legnagyobb többletszélesség] */
export const bukoLista=()=>bukoVan()?B.L.map(g=>{let m=0;for(let k=0;k<=g.n;k++)m=Math.max(m,B.E[g.sg][(g.i0+k)%B.N]);return[Math.round(g.i0*B.seg),Math.round((g.i0+g.n)*B.seg),g.sg?1:-1,g.asz?1:0,+m.toFixed(1)];}):[];
