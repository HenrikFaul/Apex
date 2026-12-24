/* Csapatfestés: a kosos HENRISLABS dizájn a játékos autóján. A kép nem a modell saját uv-jére kerül, hanem az autó
   méreteire vetítve (oldal, felülnézet, eleje, hátulja), ezért minden modellen ugyanúgy a helyén van.
   Készítése: scripts/props/livery.py */
import * as THREE from "three";
import {propU} from "./props.js";
import {CAR_PAINT} from "./livery-cars.js";
import {FENYEZES,EG} from "./feny.js";

const tex=new THREE.TextureLoader().load("./assets/team/csapat.webp");
tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;tex.generateMipmaps=true;

/* Melyik anyagra melyik festés kerül: a távoli autó (lib/tavoliauto.js) ebből színez */
export const FESTVE=new WeakMap();
function paint(m,uInv,uBox,kep=tex,feny=1){
  const uKep={value:kep},uFeny={value:feny},uLakk={value:1};
  const prev=m.onBeforeCompile,key=m.customProgramCacheKey?m.customProgramCacheKey():"";
  m.onBeforeCompile=(sh,r)=>{if(prev)prev.call(m,sh,r);
    Object.assign(sh.uniforms,EG,{uCarInv:uInv,uCarBox:uBox,tTeam:uKep,uFeny,uLakk,uTeamNight:propU.night});
    sh.vertexShader="uniform mat4 uCarInv;varying vec3 vCarP,vCarN;\n"+sh.vertexShader
      .replace("#include <project_vertex>","#include <project_vertex>\n vCarP=(uCarInv*modelMatrix*vec4(transformed,1.)).xyz;vCarN=mat3(uCarInv)*mat3(modelMatrix)*objectNormal;");
    sh.fragmentShader=`uniform vec3 uEgAlja,uEgTeteje,uNapIrany,uNapSzin;uniform float uFeny,uLakk;uniform vec3 uCarBox;uniform sampler2D tTeam;uniform float uTeamNight;uniform mat4 uCarInv;varying vec3 vCarP,vCarN;vec3 gTeam;float gW=1.;
vec3 teamColor(){vec3 n=normalize(vCarN),q=vec3(vCarP.x/uCarBox.x,vCarP.y/uCarBox.y,vCarP.z/uCarBox.z);
 float l=clamp(.5-q.z,.002,.998),h=clamp(q.y,.004,.996),w=clamp(q.x+.5,.004,.996);
 vec2 side=n.x>0.?vec2(l,1.-.25*(1.-h)):vec2(1.-l,.75-.25*(1.-h));
 vec2 top=vec2(l,.125+.375*(1.-w));
 vec2 end=n.z>0.?vec2(w*.5,.125*h):vec2(.5+(1.-w)*.5,.125*h);
 vec3 a=abs(n);vec2 dx=dFdx(vCarP.xy)+dFdx(vCarP.zz),dy=dFdy(vCarP.xy)+dFdy(vCarP.zz);float g=max(length(dx),length(dy))*.13;
 bool tail=q.z>.33&&n.z>.12&&a.x<.75&&q.y<.86;vec2 u=tail?end:a.y>.62?top:a.z>a.x*1.15?end:side;return textureGrad(tTeam,u,vec2(g,0.),vec2(0.,g)).rgb;}
`+sh.fragmentShader
      .replace("#include <color_fragment>","#include <color_fragment>\n gTeam=teamColor();"+(m.userData.vegyes?"{vec3 o=sqrt(max(diffuseColor.rgb,0.));float hi=max(o.r,max(o.g,o.b)),w=max(smoothstep(.035,.07,hi-min(o.r,min(o.g,o.b))),smoothstep(.45,.6,hi));"+(m.userData.kerek?"vec2 kz=vec2(vCarP.z+1.5,vCarP.z-2.07);if(abs(vCarP.x)>.6&&vCarP.y<.8&&min(abs(kz.x),abs(kz.y))<.41)w=0.;else if(vCarP.z<-2.||vCarP.z>2.5||(abs(vCarP.x)<.56&&vCarP.z>2.15&&vCarP.y>.5))w=1.;":"")+"gW=w;gTeam=mix(vec3(.02,.021,.023),gTeam,w);}":"")+"diffuseColor.rgb=gTeam;")
      .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\n totalEmissiveRadiance+=uFeny*gTeam*smoothstep(.25,.7,gTeam.r-max(gTeam.g,gTeam.b))*mix(.42,1.05,uTeamNight);\n"+FENYEZES);
    if(m.userData.vegyes)sh.fragmentShader=sh.fragmentShader.replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\n roughnessFactor=mix(.66,roughnessFactor,gW);")
      .replace("#include <lights_physical_fragment>","#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\n material.clearcoat*=max(gW,.25);\n#endif");};
  m.customProgramCacheKey=()=>key+"|csapat"+(m.userData.vegyes?m.userData.kerek?"k":"v":"");
  if(m.color)m.color.set(0xffffff);
  m.metalness=.1;m.roughness=.3;m.envMapIntensity=.5;if("clearcoat" in m){m.clearcoat=.45;m.clearcoatRoughness=.08;m.specularIntensity=.6;}m.needsUpdate=true;return{kep,uKep,uFeny,uLakk};
}
export function markPaint(root,id){const list=CAR_PAINT[id];if(list)root.traverse(o=>{for(const m of [].concat(o.material||[]))if(list.includes(m.name))m.userData.teamPaint=true;});}
/* kiv(anyag): festendő-e; csere(anyag): saját példány autónként */
export function teamPaint(group,kiv,kep,csere){
  const uInv={value:new THREE.Matrix4()},uBox={value:new THREE.Vector3(2,1.3,4.7)},done=new Set(),names=[];
  group.updateMatrixWorld(true);const inv=group.matrixWorld.clone().invert(),box=new THREE.Box3(),b=new THREE.Box3();
  group.traverse(o=>{if(!o.isMesh||(o.userData&&o.userData.apexEphemeral))return;
    [].concat(o.material).forEach((q,i)=>{if(!q||!q.isMeshStandardMaterial||!kiv(q))return;let m=q;
      if(csere){m=csere(q);if(Array.isArray(o.material))o.material[i]=m;else o.material=m;}
      if(!done.has(m)){done.add(m);names.push(m.name);FESTVE.set(m,{...paint(m,uInv,uBox,kep,csere?0:1),box:uBox.value,group,uInv});}
      o.onBeforeRender=()=>uInv.value.copy(group.matrixWorld).invert();
      o.geometry.boundingBox||o.geometry.computeBoundingBox();box.union(b.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).applyMatrix4(inv));});});
  if(!box.isEmpty()){const s=box.getSize(new THREE.Vector3());uBox.value.set(s.x,box.max.y,s.z);}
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
export function gridCrew(){
  const g=new THREE.Group();g.name="gridCrew";
  for(let i=0;i<3;i++){const q=new THREE.PlaneGeometry(1.78,3.56);q.translate(0,1.78,0);const u=q.attributes.uv;for(let k=0;k<4;k++)u.setX(k,(i+u.getX(k))/3);
    const n=q.attributes.normal;for(let k=0;k<4;k++)n.setXYZ(k,0,.6,.8);
    const m=new THREE.Mesh(q,crewMat);m.castShadow=true;m.userData.noMerge=true;g.add(m);}
  return g;
}
export const teamTextures=[tex,crewTex];
export const keepTeam=M=>M.add(crewMat);
