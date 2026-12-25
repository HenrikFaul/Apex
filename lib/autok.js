/* Parkoló autók márkajel nélkül: ferdehátú, szedán, sárga taxi, terepes, kétszínű kisbusz. Alak és rajz: scripts/props/autok.py
   Használat: await autokBe(); parkolok(C,[{x,y,z,rot,s}],r,{tav,taxi,busz,shadow}) ; az autó orra a +z felé néz */
import * as THREE from "three";
import {kep,tart,megtart} from "./garda-kozos.js";
const FAJ=["ferde","szedan","taxi","terepes","busz"],G={};let _be=null,_m=null;
const SZIN=[0xc9ccd0,0xe6e5e0,0x8d9399,0x24272c,0x3c4046,0x8c1216,0x1a3f78,0xb9b2a2,0x4b5a49,0xd9d9d4,0x5a1d22,0x2f5f86],BUSZ=[0x2f7f8c,0xb5361f,0x3f7a49,0xd39a1c,0x3566a0];
export const autokBe=()=>_be||(_be=fetch("./assets/props/uj/autok.bin").then(r=>{if(!r.ok)throw new Error("Hiányzó modell: autok");return r.arrayBuffer();}).then(b=>{
  const n=new DataView(b).getUint32(0,true),F=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),o=4+n;
  for(const k of FAJ){const f=F[k],g=G[k]=megtart(new THREE.BufferGeometry()),p=new Int16Array(b,o+f.p,f.v*3),q=new Float32Array(p.length);for(let i=0;i<p.length;i++)q[i]=p[i]/1000;
    g.setAttribute("position",new THREE.BufferAttribute(q,3));g.setAttribute("uv",new THREE.BufferAttribute(new Uint16Array(b,o+f.t,f.v*2),2,true));g.setAttribute("normal",new THREE.BufferAttribute(new Int8Array(b,o+f.n,f.v*4),4,true));g.setIndex(new THREE.BufferAttribute(new Uint16Array(b,o+f.x,f.i),1));}}));
/* a kép alfája az anyag: fényezés (a példány színével), fényes saját szín, üveg, lámpa, matt */
const anyag=()=>{if(_m)return _m;const m=_m=tart(new THREE.MeshStandardMaterial({map:kep("autok"),roughness:.3,metalness:0,envMapIntensity:1}));
  m.onBeforeCompile=s=>{s.fragmentShader="float gA=1.;\n"+s.fragmentShader.replace("#include <map_fragment>","{vec4 q=texture2D(map,vMapUv);gA=q.a;diffuseColor.rgb=q.rgb;}")
    .replace("#include <color_fragment>","diffuseColor.rgb*=mix(vec3(1.),vColor,smoothstep(.62,.70,gA));float gU=smoothstep(.27,.36,gA)*(1.-smoothstep(.46,.54,gA));")
    .replace("#include <roughnessmap_fragment>","float roughnessFactor=gA>.5?.26:gA>.3?.07:gA>.14?.16:.88;").replace("#include <metalnessmap_fragment>","float metalnessFactor=.55*gU;")
    .replace("#include <lights_fragment_end>","#include <lights_fragment_end>\n if(gA>.5){float fr=pow(1.-saturate(dot(normal,normalize(vViewPosition))),4.);reflectedLight.indirectSpecular*=1.+1.6*fr;}");};
  m.customProgramCacheKey=()=>"autok";return m;};
export function parkolok(C,l,r,o={}){
  const c=new THREE.Color(),D=new THREE.Object3D(),K=FAJ.map(()=>[]),tx=o.taxi??.16,bu=tx+(o.busz??.08);
  for(const t of l){const q=r(),k=q<tx?2:q<bu?4:q<bu+.24?3:q<bu+.52?0:1;K[k].push({...t,c:k===2?0xffffff:k===4?BUSZ[Math.floor(r()*5)]:SZIN[Math.floor(r()*12)]});}
  K.forEach((q,k)=>{if(q.length)C.putCells(q,e=>{const m=new THREE.InstancedMesh(G[FAJ[k]],anyag(),e.length);e.forEach((t,i)=>{D.position.set(t.x,t.y,t.z);D.rotation.set(0,t.rot,0);D.scale.setScalar(t.s||1);D.updateMatrix();m.setMatrixAt(i,D.matrix);m.setColorAt(i,c.set(t.c));});
    m.castShadow=!!o.shadow;m.receiveShadow=true;m.userData.noMerge=true;m.name="parkolo-"+FAJ[k];m.computeBoundingSphere();return m;},o.tav||420);});
}
