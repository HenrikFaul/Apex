/* Nippon: Hakone Turnpike — hét egymás alatti hajtű az őszi erdőben. Vörös, narancs és sárga juharok, kékes aszfalt, a kanyarokban
   keresztirányú bordó lassítócsíkok, fehér szegély, a felező két oldalán ferde fehér szaggatás, nyilak és felfestett japán felirat. */
import * as THREE from "three";
import {NS} from "./nippon-palya.js";
import {tart,sm,zaj,fbm,kep} from "./garda-kozos.js";
export const SZ0=NS.szerpentin,SZ1=NS.szerpentinvege,szerp=s=>s>SZ0-190&&s<SZ1+150;
const VEG=NS.part-1150; /* idáig tart az ősz a lejtőn */
/* az őszi erdő helye: 1 a hajtűk körül, a szélén 0-ra fogy */
export function oszi(C){
  const P=[];for(let s=SZ0-120;s<VEG;s+=70){const p=C.sampleAt(s).pos;P.push([p.x,p.z]);}
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const[x,z]of P){x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);}
  return(x,z)=>{if(x<x0-560||x>x1+560||z<z0-560||z>z1+560)return 0;let d=1e12;for(const p of P)d=Math.min(d,(p[0]-x)**2+(p[1]-z)**2);return 1-sm(240,540,Math.sqrt(d));};
}
/* levélszínek: tűzpiros, vörösnarancs, narancs, borostyán, sárga; a negatív kék jelzi a fák anyagának, hogy a zöld képet át kell festeni */
const LEV=[[.60,.030,.020],[.72,.085,.022],[.86,.200,.026],[.88,.300,.034],[.80,.420,.045],[.52,.110,.050]];
export const levelszin=(x,z,r)=>{const f=fbm(x*.021+3,z*.021),q=Math.min(5,Math.max(0,Math.floor((f-.5)*11+2.4+(r()-.5)*3.4))),c=LEV[q],k=.78+r()*.44;return[c[0]*k,c[1]*k*(.85+.3*r()),-c[2]*k];};
/* japán juharok az út mentén: széles, ernyős koronák a korlát mögött, mögöttük kezdődik a nagy erdő */
export function juharok(C,T){
  const r=C.rng(0x3a71),E=C.W/2;for(let s=SZ0-230;s<VEG;s+=szerp(s)?6.4:11)for(const g of[-1,1]){if(!szerp(s)&&zaj(s*.01,g*3+2)<.36)continue;
    for(const[o0,o1,h0,q]of[[4.6,3.2,6.6,.92],[10,5,8.4,.45]]){if(r()>q)continue;const p=C.sideSpot(s+r()*5,g,E+o0+r()*o1);if(T.ut(p.x,p.z)[0]<E+4.3)continue;T.szakura.push({x:p.x,z:p.z,h:h0+r()*2.6,v:Math.floor(r()*3),w:1.02+r()*.2,c:levelszin(p.x,p.z,r)});}}
}
let _m=null;
const festek=()=>{if(_m)return _m;const m=_m=tart(new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,transparent:true,depthWrite:false,roughness:.62,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));
  /* kopás: a kerekek nyomában és foltokban átüt az aszfalt */
  m.onBeforeCompile=s=>{s.uniforms.tKo={value:kep("concrete")};s.vertexShader="attribute float aL;varying vec3 vK;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vK=vec3(position.xz,aL);").replace("#include <project_vertex>","#include <project_vertex>\n mvPosition.xyz*=mix(1.,.990,smoothstep(15.,140.,-mvPosition.z));gl_Position=projectionMatrix*mvPosition;");
    s.fragmentShader="uniform sampler2D tKo;varying vec3 vK;\n"+s.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
 {float vt=length(vViewPosition),kf=dot(texture2D(tKo,vK.xy*1.37+.17).rgb,vec3(.33)),kg=dot(texture2D(tKo,vK.yx*4.1).rgb,vec3(.33)),fi=smoothstep(42.,9.,vt),k=dot(texture2D(tKo,vK.xy*.21).rgb,vec3(.33)),k2=dot(texture2D(tKo,vK.yx*.043+.3).rgb,vec3(.33)),ny=exp(-pow((abs(abs(vK.z)-2.9)-.85)*2.6,2.));diffuseColor.rgb*=(.45+1.65*k)*mix(1.,.30+1.9*kf*(.35+2.*kg),fi*.75)*(1.-.24*ny);diffuseColor.a*=clamp(1.08-.22*ny-.55*smoothstep(.318,.262,k*.6+k2*.4)-fi*(.42*smoothstep(.30,.20,kf)+.30*smoothstep(.27,.18,kg)),0.,1.);}`);};
  m.customProgramCacheKey=()=>"hakfest";return m;};
export function utfestes(C,T){
  const{W,curv,signedCurv,segLen,N}=C,E=W/2,p=[],c=[],l=[],ix=[],be=s=>{const f=s/segLen,i=Math.max(0,Math.min(N-2,Math.floor(f))),u=f-i;return signedCurv[i]*(1-u)+signedCurv[i+1]*u;};
  const pont=(s,o,h,q)=>{const m=C.sampleAt(s);p.push(m.pos.x+m.side.x*o,m.pos.y+C.bankY(m.idx,o)+h,m.pos.z+m.side.z*o);c.push(...q);l.push(o);return p.length/3-1;};
  /* szalag a..b közt, o0..o1 oldalra; f(s): átlátszóság; d: a jobb szél ennyivel előrébb jár (ferde csík) */
  const szalag=(a,b,o0,o1,h,q,{lep=2.4,k=1,f=null,d=0}={})=>{const n=Math.max(1,Math.ceil((b-a)/lep));let e=null;for(let i=0;i<=n;i++){const s=a+(b-a)*i/n,t=[];for(let j=0;j<=k;j++){const u=j/k;t.push(pont(s+d*u,o0+(o1-o0)*u,h,f?[q[0],q[1],q[2],q[3]*f(s)]:q));}if(e)for(let j=0;j<k;j++)ix.push(e[j],e[j+1],t[j],e[j+1],t[j+1],t[j]);e=t;}};
  const KEK=[.034,.135,.172,.72],VOR=[.285,.030,.034,.80],ROZ=[.40,.105,.100,.80],FEH=[.86,.87,.85,.95],SAR=[.86,.50,.07,.95],A=SZ0-185,B=SZ1+145,vege=s=>sm(A,A+50,s)*(1-sm(B-50,B,s));
  szalag(A,B,-E+.05,E-.05,.030,KEK,{k:4,f:vege});
  szalag(A,B,-.36,.36,.040,[.030,.085,.105,1],{f:vege});/* az út eredeti fehér felezője alatta marad */
  /* kanyarok: ahol a görbület nagy, az eleje és a vége ráhagyással */
  const kany=[];for(let s=A;s<VEG+200;s+=2){const g=be(s);if(Math.abs(g)>.017){const u=kany[kany.length-1];if(u&&s-u[1]<22&&Math.sign(g)===u[2])u[1]=s;else kany.push([s,s,Math.sign(g)]);}}
  const K=kany.filter(k=>k[1]-k[0]>30),bent=K.filter(k=>k[1]<SZ1+20);
  K.forEach((k,i)=>{const sz=k[1]<SZ1+20,a=k[0]-22,b=k[1]+22;
    if(!sz){/* lejjebb a nagy külső kanyarok teljes szélességben rózsavörösek */if(i%2===1)szalag(a,b,-E+.35,E-.35,.040,ROZ,{k:4,f:s=>sm(a,a+4,s)*(1-sm(b-4,b,s))});}
    else if(i>0)for(let s=a,j=0;s<b;s+=3.3,j++)for(const[u,v]of[[-E+.42,-.95],[.95,E-.42]])szalag(s,s+1.75,u,v,.046,VOR,{k:2});
    /* a felező két oldalán ferde fehér szaggatás, a kanyar előtt és után is */
    for(let s=a-14;s<b+14;s+=2.5)for(const q of[-1,1])szalag(s,s+1.25,q*.40,q*.84,.050,FEH,{d:.55*q});
    /* a belső ív mentén rövid, sűrű jelek */
    const o=-k[2];/* a kanyar belső oldala */for(let s=a;s<b;s+=3)szalag(s,s+1.4,o*(E-.98)-.17,o*(E-.98)+.17,.050,FEH);});
  for(const o of[-1,1]){szalag(A,B,o*(E-.36)-.085,o*(E-.36)+.085,.050,FEH,{lep:3,f:vege});szalag(A,B,o*.17-.07,o*.17+.07,.052,SAR,{lep:3,f:vege});}
  /* egyenes szárak: szaggatott szélső jelek és nyilak a következő kanyar előtt */
  const nyil=(s,o,w,h)=>{for(const q of[-1,1])szalag(s,s+h,o,o+q*w,.052,FEH,{d:-2.1,lep:1});};
  T.utirat=[];bent.forEach((k,i)=>{const e=i?bent[i-1][1]:A,a=e+24,b=k[0]-24;if(b-a>16)for(let s=a+2;s<b;s+=4.6)for(const o of[-1,1])szalag(s,s+2.0,o*(E-1.0)-.16,o*(E-1.0)+.16,.050,FEH);
    if(i%2===0||i===bent.length-1){const s0=k[0]-(i?30:34);for(let j=0;j<3;j++)nyil(s0+j*3.6,-E*.5-.2,1.75,.75);T.utirat.push([i?s0-9:s0-13,-E*.5-.2]);}});
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("color",new THREE.Float32BufferAttribute(c,4));g.setAttribute("aL",new THREE.Float32BufferAttribute(l,1));g.setIndex(ix);g.computeVertexNormals();
  {const n=g.attributes.normal;for(let i=0;i<n.count;i++)if(n.getY(i)<0)n.setXYZ(i,-n.getX(i),-n.getY(i),-n.getZ(i));}
  const m=festek();m.side=THREE.DoubleSide;const o=new THREE.Mesh(g,m);o.name="nippon-hakonefestes";o.receiveShadow=true;o.renderOrder=1;o.userData.noMerge=true;C.G.add(o);
  /* „lassíts” felirat az úton */
  for(const[s,q]of T.utirat){const w=2.5,h=11.5,v=[],u=[],i2=[];for(let i=0;i<=6;i++)for(const e of[0,1]){const m=C.sampleAt(s+h*(i/6-.5)),x=q+(e-.5)*w;v.push(m.pos.x+m.side.x*x,m.pos.y+C.bankY(m.idx,x)+.054,m.pos.z+m.side.z*x);u.push(e,i/6);}for(let i=0;i<6;i++){const a=i*2;i2.push(a,a+1,a+2,a+1,a+3,a+2);}
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(v,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(u,2));g.setIndex(i2);g.computeVertexNormals();
    const f=new THREE.Mesh(g,iratAnyag());f.name="nippon-utirat";f.renderOrder=2;f.receiveShadow=true;f.userData.noMerge=true;C.G.add(f);}
  C.stats.dolomiti.hakone=[K.length,bent.length,ix.length/3];
}
let _i=null;const iratAnyag=()=>_i||(_i=tart(new THREE.MeshStandardMaterial({map:kep("n-utirat"),color:0xdcdcd8,transparent:true,depthWrite:false,roughness:.6,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4})));
