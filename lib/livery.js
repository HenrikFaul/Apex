/* Csapatfestés: a kosos HENRISLABS dizájn a játékos autóján. A kép nem a modell saját uv-jére kerül, hanem az autó
   méreteire vetítve (oldal, felülnézet, eleje, hátulja), ezért minden modellen ugyanúgy a helyén van.
   Készítése: scripts/props/livery.py */
import * as THREE from "three";
import {markaVaszon} from "./marka-rajz.js";
import {propU} from "./props.js";
import {CAR_PAINT} from "./livery-cars.js";
import {FENYEZES,EG} from "./feny.js";

const tex=new THREE.TextureLoader().load("./assets/team/csapat.webp");
tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;tex.generateMipmaps=true;

/* Melyik anyagra melyik festés kerül: a távoli autó (lib/tavoliauto.js) ebből színez */
export const FESTVE=new WeakMap();
function paint(m,uInv,uBox,uIll,kep=tex,feny=1){
  const uKep={value:kep},uFeny={value:feny},uLakk={value:1},uAlap={value:new THREE.Color(kep.userData.alap||0x0b0b0e)};
  const prev=m.onBeforeCompile,key=m.customProgramCacheKey?m.customProgramCacheKey():"";
  m.onBeforeCompile=(sh,r)=>{if(prev)prev.call(m,sh,r);
    Object.assign(sh.uniforms,EG,{uCarInv:uInv,uCarBox:uBox,tTeam:uKep,uFeny,uLakk,uAlap,uAjto:uIll.ajto,uHatul:uIll.hatul,uVan:uIll.van,uTeamNight:propU.night});
    sh.vertexShader="uniform mat4 uCarInv;attribute vec3 aSima;varying vec3 vCarP,vCarN,vSima;\n"+sh.vertexShader
      .replace("#include <project_vertex>","#include <project_vertex>\n vCarP=(uCarInv*modelMatrix*vec4(transformed,1.)).xyz;vCarN=mat3(uCarInv)*mat3(modelMatrix)*objectNormal;vSima=mat3(uCarInv)*mat3(modelMatrix)*aSima;");
    sh.fragmentShader=`uniform vec3 uEgAlja,uEgTeteje,uNapIrany,uNapSzin;uniform float uFeny,uLakk;uniform vec3 uCarBox,uAlap;uniform vec2 uAjto,uHatul;uniform vec3 uVan;uniform sampler2D tTeam;uniform float uTeamNight;uniform mat4 uCarInv;varying vec3 vCarP,vCarN,vSima;vec3 gTeam;float gW=1.;
vec3 teamColor(){vec3 nv=normalize(vCarN),n=dot(vSima,vSima)>.02?normalize(vSima):nv,q=vec3(vCarP.x/uCarBox.x,vCarP.y/uCarBox.y,vCarP.z/uCarBox.z);
 float l=clamp(.5-q.z,.002,.998),h=clamp(q.y,.004,.996),w=clamp(q.x+.5,.004,.996);
 vec3 a=abs(n);float ho=h;h=mix(h,h*uHatul.x+uHatul.y,smoothstep(.11,.14,l)*(1.-smoothstep(.29,.33,l)));h=mix(h,ho*uAjto.x+uAjto.y,smoothstep(.29,.33,l)*(1.-smoothstep(.67,.74,l)));bool ures=ho>.18&&h<.18,sav=l>.13&&l<.30&&h>.585&&h<.695&&a.x>.18;if(ho<.18)h=ho;h=clamp(h,.004,.996);
 vec2 side=n.x>0.?vec2(l,1.-.25*(1.-h)):vec2(1.-l,.75-.25*(1.-h));
 vec2 top=vec2(l,.125+.375*(1.-w));
 h=ho;vec2 end=n.z>0.?vec2(w*.5,.125*h):vec2(.5+(1.-w)*.5,.125*h);
 vec2 dx=dFdx(vCarP.xy)+dFdx(vCarP.zz),dy=dFdy(vCarP.xy)+dFdy(vCarP.zz);float g=max(length(dx),length(dy))*.13;
 bool tail=q.z>.33&&n.z>.12&&a.x<.75&&q.y<.86;vec2 u=sav?side:tail?end:a.y>.62&&ho>.24?top:a.z>a.x*1.15?end:side;return mix(uAlap,textureGrad(tTeam,u,vec2(g,0.),vec2(0.,g)).rgb,uVan.z<.5&&u==top&&l>.33&&l<.51&&abs(w-.5)<.33||u==side&&(ures||uVan.x<.5&&l>.53&&l<.67&&h<.62||uVan.y<.5&&l>.13&&l<.30&&h>.56&&h<.72)?0.:smoothstep(.05,.35,dot(nv,n)+(sav?.3:0.)));}
`+sh.fragmentShader
      .replace("#include <color_fragment>","#include <color_fragment>\n gTeam=teamColor();"+(m.userData.vegyes?"{vec3 o=sqrt(max(diffuseColor.rgb,0.));float hi=max(o.r,max(o.g,o.b)),w=max(smoothstep(.035,.07,hi-min(o.r,min(o.g,o.b))),smoothstep(.45,.6,hi));"+(m.userData.kerek?"vec2 kz=vec2(vCarP.z+1.5,vCarP.z-2.07);if(abs(vCarP.x)>.6&&vCarP.y<.8&&min(abs(kz.x),abs(kz.y))<.41)w=0.;else if(vCarP.z<-2.||vCarP.z>2.5||(abs(vCarP.x)<.56&&vCarP.z>2.15&&vCarP.y>.5))w=1.;":"")+"gW=w;gTeam=mix(vec3(.02,.021,.023),gTeam,w);}":"")+"diffuseColor.rgb=gTeam;")
      .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\n totalEmissiveRadiance+=uFeny*gTeam*smoothstep(.25,.7,gTeam.r-max(gTeam.g,gTeam.b))*mix(.42,1.05,uTeamNight);\n"+FENYEZES);
    if(m.userData.vegyes)sh.fragmentShader=sh.fragmentShader.replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\n roughnessFactor=mix(.66,roughnessFactor,gW);")
      .replace("#include <lights_physical_fragment>","#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\n material.clearcoat*=max(gW,.25);\n#endif");};
  m.customProgramCacheKey=()=>key+"|csapat"+(m.userData.vegyes?m.userData.kerek?"k":"v":"");
  if(m.color)m.color.set(0xffffff);
  m.metalness=.1;m.roughness=.3;m.envMapIntensity=.5;if("clearcoat" in m){m.clearcoat=.45;m.clearcoatRoughness=.08;m.specularIntensity=.6;}m.needsUpdate=true;return{kep,uKep,uFeny,uLakk,uAlap};
}
/* A vetítés iránya nem az egyes élek, hanem a karosszéria simított alakja szerint dől el: így a légbeömlők, peremek és
   szoknyák nem darabolják szét a mintát. A simított irány csúcsonként kerül a modellbe (aSima). Közben kiderül az is, hogy
   az ajtó és a hátsó sárvédő oldala milyen magasan van (uAjto, uHatul: szorzó, eltolás): a kos, a szám és a név oda igazodik. */
const NX=14,NY=12,NZ=30,AJTO=[.16,.80],HATUL=[.50,.78];
function simit(lista,inv,box,uIll){
  const W=box.max.x-box.min.x,H=box.max.y,L=box.max.z-box.min.z,n3=NX*NY*NZ,F=new Float32Array(n3*3),M=new THREE.Matrix4(),N=new THREE.Matrix3(),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),n=new THREE.Vector3(),
    I=(x,y,z)=>x+NX*(y+NY*z),fog=(v,m)=>v<0?0:v>m-1?m-1:v,tet=new Uint8Array(12*8),hej=[0,1,2].map(()=>new Uint8Array(40*12));
  for(const o of lista){const g=o.geometry,p=g.attributes.position,ix=g.index,db=ix?ix.count:p.count;M.multiplyMatrices(inv,o.matrixWorld);const tuk=M.determinant()<0?-1:1;
    for(let i=0;i+2<db;i+=3){const k=q=>ix?ix.getX(i+q):i+q;a.fromBufferAttribute(p,k(0)).applyMatrix4(M);b.fromBufferAttribute(p,k(1)).applyMatrix4(M);c.fromBufferAttribute(p,k(2)).applyMatrix4(M);
      const x=(a.x+b.x+c.x)/3,y=(a.y+b.y+c.y)/3,z=(a.z+b.z+c.z)/3;b.sub(a);c.sub(a);n.crossVectors(b,c).multiplyScalar(tuk);const T=n.length();if(T<1e-9)continue;
      const kx=x/W*2,ky=(y-H*.4)/H*1.6,kz=z/L*2,ki=(n.x*kx+n.y*ky+n.z*kz*Math.abs(kz))/T;if(ki<=.05)continue; // csak a kifelé néző lapok számítanak
      const j=I(fog(Math.floor((x/W+.5)*NX),NX),fog(Math.floor(y/H*NY),NY),fog(Math.floor((z/L+.5)*NZ),NZ))*3;F[j]+=n.x*ki;F[j+1]+=n.y*ki;F[j+2]+=n.z*ki;}}
  let P=F;for(let kor=0;kor<2;kor++)for(const[dx,dy,dz]of[[1,0,0],[0,1,0],[0,0,1]]){const Q=new Float32Array(n3*3);for(let z=0;z<NZ;z++)for(let y=0;y<NY;y++)for(let x=0;x<NX;x++){const i=I(x,y,z)*3;for(let e=-1;e<=1;e++){const X=x+e*dx,Y=y+e*dy,Z=z+e*dz;if(X<0||Y<0||Z<0||X>=NX||Y>=NY||Z>=NZ)continue;const j=I(X,Y,Z)*3,s=e?1:2;Q[i]+=P[j]*s;Q[i+1]+=P[j+1]*s;Q[i+2]+=P[j+2]*s;}}P=Q;}
  const minta=(x,y,z)=>{const u=(x/W+.5)*NX-.5,v=y/H*NY-.5,w=(z/L+.5)*NZ-.5,x0=Math.floor(u),y0=Math.floor(v),z0=Math.floor(w);n.set(0,0,0);
    for(let q=0;q<8;q++){const X=x0+(q&1),Y=y0+(q>>1&1),Z=z0+(q>>2),s=(q&1?u-x0:1-u+x0)*(q>>1&1?v-y0:1-v+y0)*(q>>2?w-z0:1-w+z0),j=I(fog(X,NX),fog(Y,NY),fog(Z,NZ))*3;n.x+=P[j]*s;n.y+=P[j+1]*s;n.z+=P[j+2]*s;}return n.normalize();};
  for(const o of lista){const g=o.geometry,p=g.attributes.position,A=g.attributes.aSima?null:new Int8Array(p.count*4);M.multiplyMatrices(inv,o.matrixWorld);N.setFromMatrix4(M).invert();
    for(let i=0;i<p.count;i++){a.fromBufferAttribute(p,i).applyMatrix4(M);minta(a.x,a.y,a.z);
      if(A){n.applyMatrix3(N).normalize();A[i*4]=n.x*127;A[i*4+1]=n.y*127;A[i*4+2]=n.z*127;}}
    if(A)g.setAttribute("aSima",new THREE.BufferAttribute(A,4,true));}
  /* melyik magasságban van valódi, oldalra néző felület az ajtónál (0) és a hátsó sárvédőnél (1) */
  const lab=new THREE.Vector3();for(const o of lista){const g=o.geometry,p=g.attributes.position,ix=g.index,db=ix?ix.count:p.count;M.multiplyMatrices(inv,o.matrixWorld);
    for(let i=0;i+2<db;i+=3){const k=q=>ix?ix.getX(i+q):i+q;a.fromBufferAttribute(p,k(0)).applyMatrix4(M);if(a.z<-.2*L||a.z>.42*L)continue;const kint=Math.abs(a.x)>=W*.28;if(!kint&&a.y<H*.6)continue;b.fromBufferAttribute(p,k(1)).applyMatrix4(M).sub(a);c.fromBufferAttribute(p,k(2)).applyMatrix4(M).sub(a);
      lab.crossVectors(b,c).normalize();const lap=Math.abs(lab.x)>=.75,fel=Math.abs(lab.y)>.8;if(!kint&&!fel)continue;const d=Math.min(40,Math.ceil(Math.max(b.length(),c.length())/L*100));
      for(let u=0;u<=d;u++)for(let v=0;v<=d-u;v++){lab.copy(a).addScaledVector(b,u/d).addScaledVector(c,v/d);const l=.5-lab.z/L,s=l>.36&&l<.64?0:l>.14&&l<.29?1:-1;if(fel&&l>.36&&l<.48&&Math.abs(lab.x)<W*.2)tet[fog(Math.floor((l-.36)/.12*8),8)*12+fog(Math.floor((lab.x/W/.4+.5)*12),12)]=1;if(s<0||!kint)continue;if(s&&Math.abs(lab.x)>W*.33)hej[2][fog(Math.floor(lab.y/H*40),40)*12+fog(Math.floor((l-.14)/.15*12),12)]=1;if(!lap)continue;minta(lab.x,lab.y,lab.z);if(Math.abs(n.x)<.7)continue;
        hej[s][fog(Math.floor(lab.y/H*40),40)*12+fog(Math.floor((s?(l-.14)/.15:(l-.36)/.28)*12),12)]=1;}}}
  hej.slice(0,2).forEach((t,s)=>{let jo=[0,0],e=-1;const tele=h=>{let d=0;for(let k=0;k<12;k++)if(t[h*12+k]||!s&&(t[Math.min(39,h+1)*12+k]||t[Math.max(0,h-1)*12+k]))d++;return d>=(s?10:9);};
    for(let h=0;h<=40;h++){const v=h<40&&tele(h);if(v&&e<0)e=h;if(!v&&e>=0){if(h-e>jo[1]-jo[0])jo=[e,h];e=-1;}}
    const lo=jo[0]/40,hi=jo[1]/40,R=s?HATUL:AJTO;if(hi-lo<.06||s&&lo<.42)return;const m=Math.max(.85,Math.min(s?1.5:1.2,(R[1]-R[0])/(hi-lo)));(s?uIll.hatul:uIll.ajto).value.set(m,(R[0]+R[1])/2-m*(lo+hi)/2);uIll.mert=uIll.mert||[];uIll.mert[s]=[lo,hi];});
  /* ahol nincs elég felület a számnak vagy a névnek (keskeny F1-kasztni), ott inkább maradjon le, mint hogy félbevágva látsszon */
  const fedes=(t,ill,a,b,k0,k1)=>{let d=0,o=0;for(let h=0;h<40;h++){const q=(h+.5)/40*ill.x+ill.y;if(q<a||q>b)continue;for(let k=k0;k<k1;k++){o++;d+=t[h*12+k];}}return o?d/o:0;};
  const teto=tet.reduce((x,y)=>x+y,0)/96;uIll.van.value.set(fedes(hej[0],uIll.ajto.value,.36,.5,8,12)>.5?1:0,fedes(hej[2],uIll.hatul.value,.61,.67,0,12)>.6?1:0,teto>.7?1:0);uIll.mert=uIll.mert||[];uIll.mert[2]=[+fedes(hej[0],uIll.ajto.value,.36,.5,8,12).toFixed(2),+fedes(hej[2],uIll.hatul.value,.61,.67,0,12).toFixed(2),+teto.toFixed(2)];
}
export function markPaint(root,id){const list=CAR_PAINT[id];if(list)root.traverse(o=>{for(const m of [].concat(o.material||[]))if(list.includes(m.name))m.userData.teamPaint=true;});}
/* kiv(anyag): festendő-e; csere(anyag): saját példány autónként */
export function teamPaint(group,kiv,kep,csere){
  const uInv={value:new THREE.Matrix4()},uBox={value:new THREE.Vector3(2,1.3,4.7)},uIll={ajto:{value:new THREE.Vector2(1,0)},hatul:{value:new THREE.Vector2(1,0)},van:{value:new THREE.Vector3(1,1,1)}},lista=new Set(),done=new Set(),names=[];
  group.updateMatrixWorld(true);const inv=group.matrixWorld.clone().invert(),box=new THREE.Box3(),b=new THREE.Box3();
  group.traverse(o=>{if(!o.isMesh||(o.userData&&o.userData.apexEphemeral))return;
    [].concat(o.material).forEach((q,i)=>{if(!q||!q.isMeshStandardMaterial||!kiv(q))return;let m=q;
      if(csere){m=csere(q);if(Array.isArray(o.material))o.material[i]=m;else o.material=m;}
      if(!done.has(m)){done.add(m);names.push(m.name);FESTVE.set(m,{...paint(m,uInv,uBox,uIll,kep,csere?0:1),ill:uIll,box:uBox.value,group,uInv});}
      lista.add(o);o.onBeforeRender=()=>uInv.value.copy(group.matrixWorld).invert();
      o.geometry.boundingBox||o.geometry.computeBoundingBox();box.union(b.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).applyMatrix4(inv));});});
  if(!box.isEmpty()){const s=box.getSize(new THREE.Vector3());uBox.value.set(s.x,box.max.y,s.z);simit(lista,inv,box,uIll);}
  return names;
}
/* Másolat az autóról (pályanézet a menüből): a vetített festés a másolat helyzetét kövesse */
export function masolatFest(g){const c=g.clone(true);c.traverse(o=>{const f=o.isMesh&&[].concat(o.material).map(m=>FESTVE.get(m)).find(Boolean);if(f)o.onBeforeRender=()=>f.uInv.value.copy(c.matrixWorld).invert();});return c;}
export function applyTeamLivery(group,id){ // egyetlen anyagból álló modellnél marad az eredeti festés
  const list=CAR_PAINT[id];if(!list)return null;
  if(group.userData.teamLivery)return group.userData.teamLivery;
  return group.userData.teamLivery=teamPaint(group,m=>list.includes(m.name||""),tex);
}
/* Rajttáblások: assets/team/rajt.webp (scripts/props/grid.py), három 1,78 x 3,56 m-es kártya */
const crewTex=new THREE.TextureLoader().load("./assets/team/rajt.webp",undefined,undefined,()=>console.error("Hiányzó kép: rajt"));
crewTex.colorSpace=THREE.SRGBColorSpace;crewTex.anisotropy=8;
const crewMat=new THREE.MeshStandardMaterial({map:crewTex,emissiveMap:crewTex,emissive:0xffffff,emissiveIntensity:.32,alphaTest:.45,roughness:.85,side:THREE.DoubleSide});
const nevV=markaVaszon(374,122),nevTex=new THREE.CanvasTexture(nevV.c);nevTex.colorSpace=THREE.SRGBColorSpace;nevTex.anisotropy=8;nevV.kesz.then(()=>{nevTex.needsUpdate=true;});
const nevMat=new THREE.MeshStandardMaterial({map:nevTex,emissiveMap:nevTex,emissive:0xffffff,emissiveIntensity:.32,roughness:.85});
export function gridCrew(){
  const g=new THREE.Group();g.name="gridCrew";
  for(let i=0;i<3;i++){const q=new THREE.PlaneGeometry(1.78,3.56);q.translate(0,1.78,0);const u=q.attributes.uv;for(let k=0;k<4;k++)u.setX(k,(i+u.getX(k))/3);
    const n=q.attributes.normal;for(let k=0;k<4;k++)n.setXYZ(k,0,.6,.8);
    const m=new THREE.Mesh(q,crewMat);m.castShadow=true;m.userData.noMerge=true;g.add(m);
    if(i===2){const s=1.78/512,n=new THREE.Mesh(new THREE.PlaneGeometry(187*s,61*s),nevMat);n.position.set((353.5-256)*s,3.56-226.5*s,.004);n.userData.noMerge=true;m.add(n);}} // a tábla neve: lib/marka.js
  return g;
}
export const teamTextures=[tex,crewTex,nevTex];
export const keepTeam=M=>M.add(crewMat).add(nevMat);
