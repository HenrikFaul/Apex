/* A tulaj saját, Unrealben is használt modelljei (assets/props/uj/*.glb): betöltés, sorolás, közeli és távoli változat.
   Anyagonként egy rajzolási hívás; a legközelebbi példányok a részletes változatot kapják. */
import * as THREE from "three";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {MeshoptDecoder} from "three/addons/libs/meshopt_decoder.module.js";
import {markaKep,vanMarka} from "./marka-rajz.js";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {propU} from "./props.js";

const BASE="./assets/props/uj/",kesz={},jobs={},loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
/* Őszi lomb: 1 = sárga-rozsda */
export const osz={value:0};
const GET=["getX","getY","getZ"];
/* A csomagolt (kerekített) csúcsokat lebegőpontosra bontjuk, hogy a részek összeolvaszthatók legyenek */
function plain(g,mx){
  const o=new THREE.BufferGeometry();
  for(const [n,k] of[["position",3],["normal",3],["uv",2]]){const a=g.attributes[n],f=new Float32Array(g.attributes.position.count*k);if(a)for(let i=0;i<a.count;i++)for(let c=0;c<k;c++)f[i*k+c]=a[GET[c]](i);o.setAttribute(n,new THREE.BufferAttribute(f,k));}
  const n=g.attributes.position.count,cs=g.attributes.color;if(cs){const f=new Float32Array(n*3);for(let i=0;i<n;i++)for(let c=0;c<3;c++)f[i*3+c]=cs[GET[c]](i);o.setAttribute("color",new THREE.BufferAttribute(f,3));}
  const ix=new Uint32Array(g.index?g.index.count:n);for(let i=0;i<ix.length;i++)ix[i]=g.index?g.index.getX(i):i;o.setIndex(new THREE.BufferAttribute(ix,1));
  return o.applyMatrix4(mx);
}
/* esti ablakfény a kőházakon: az üveget a kékes-sötét színéről ismeri fel, szobánként más erővel ég, a harmaduk sötét */
const ABLAK=`{vec3 c=sampledDiffuseColor.rgb;float m=max(c.g,c.b),q=c.b/max(c.r,.004),u=smoothstep(.014,.024,m)*smoothstep(.11,.088,m)*smoothstep(1.14,1.26,q)*smoothstep(2.1,1.8,q)*step(c.g,c.b);
 float r=ab1(vHely*vec3(.42,.31,.42)+7.),e=smoothstep(.30,.42,r)*(.45+.75*ab1(vHely*vec3(.42,.31,.42)+31.));totalEmissiveRadiance+=vec3(1.,.52,.17)*u*e*uNight*1.25;}`;
function dress(m){
  m.userData.shared=true;m.envMapIntensity=.9;if(m.alphaMode==="MASK"||m.alphaTest>0||/level|racs|soveny/.test(m.name)){m.alphaTest=.45;m.transparent=false;m.depthWrite=true;m.side=THREE.DoubleSide;}
  for(const k of["map","normalMap","roughnessMap","emissiveMap"])if(m[k])m[k].anisotropy=4;
  if(/^palota/.test(m.name))m.color.setRGB(1.55,1.45,1.28); // a mészkő nappal világos
  const leaf=/^level/.test(m.name),ernyo=/^ernyo/.test(m.name),olaj=m.name==="level_olaj",villa=/^villa_/.test(m.name);
  m.onBeforeCompile=s=>{s.uniforms.uNight=propU.night;s.uniforms.uSnow=propU.snow;s.uniforms.uEso=propU.rain;s.uniforms.uOsz=osz;
   if(olaj)s.fragmentShader=s.fragmentShader.replace("#include <normal_fragment_begin>","#include <normal_fragment_begin>\n normal=normalize(vNormal);"); // a lombnormálisok kifelé állnak, a hátlapon sem fordulnak
   if(olaj)s.fragmentShader=s.fragmentShader.replace("#include <lights_fragment_end>","#include <lights_fragment_end>\n reflectedLight.directSpecular*=0.;reflectedLight.indirectSpecular*=0.;"); // élükről nézve se fehéredjenek ki
   if(leaf)s.vertexShader="varying float vHue;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n#ifdef USE_INSTANCING\n vHue=fract(sin(dot(floor(instanceMatrix[3].xz),vec2(12.98,78.23)))*43758.5);\n#endif");
   if(ernyo){/* napernyők: kávézónként, strandszakaszonként más szín */s.vertexShader="varying vec3 vEr;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vEr=vec3(1.);\n#ifdef USE_INSTANCING\n {float k=fract(sin(dot(floor(instanceMatrix[3].xz/23.),vec2(12.98,78.23)))*43758.5)*6.;vEr=k<1.?vec3(.95,.55,.04):k<2.?vec3(.05,.36,.14):k<3.?vec3(.70,.06,.04):k<4.?vec3(.05,.20,.52):k<5.?vec3(.95,.30,.10):vec3(.06,.42,.46);}\n#endif");}
   if(villa)s.vertexShader="varying vec3 vHely;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n#ifdef USE_INSTANCING\n vHely=(instanceMatrix*vec4(position,1.)).xyz;\n#else\n vHely=(modelMatrix*vec4(position,1.)).xyz;\n#endif");
   s.fragmentShader="uniform float uNight,uSnow,uOsz,uEso;"+(leaf?"varying float vHue;":ernyo?"varying vec3 vEr;":villa?"varying vec3 vHely;float ab1(vec3 p){return fract(sin(dot(floor(p),vec3(12.98,37.7,78.23)))*43758.5);}":"")+"\n"+s.fragmentShader
    .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\n totalEmissiveRadiance*="+(/^led/.test(m.name)?"1.+0.*":"")+"uNight*"+(m.name==="kandelaber"?"7.":/^palota|kupolas/.test(m.name)?"2.1":"1.6")+";"+(leaf?"totalEmissiveRadiance+=diffuseColor.rgb*mix(.18,.26,uNight);":villa?ABLAK:""))
    .replace("#include <normal_fragment_maps>","#include <normal_fragment_maps>\n diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.85,.92),uSnow*smoothstep(.35,.75,inverseTransformDirection(normal,viewMatrix).y)*.9);")
    .replace("#include <map_fragment>",leaf?"#include <map_fragment>\n diffuseColor.a*=1.+clamp(length(vViewPosition)*"+(olaj?".003,0.,.5":".008,0.,1.4")+");":"#include <map_fragment>")
    .replace("#include <color_fragment>",leaf?"#include <color_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb*vec3("+(olaj?".41,.44,.325)*(1.-.45*uEso":".66,.86,.52")+"),mix(vec3(1.,.42,.07),vec3(.95,.66,.16),vHue)*pow(dot(diffuseColor.rgb,vec3(.33)),.6)*1.7,uOsz);":ernyo?"#include <color_fragment>\n diffuseColor.rgb*=vEr;":"#include <color_fragment>");};
  m.customProgramCacheKey=()=>"ujmodell"+(olaj?9:leaf?1:ernyo?6:villa?5:0)+(/^led/.test(m.name)?"led":"")+(m.name==="kandelaber"?2:/^palota|kupolas/.test(m.name)?3:0);return m;
}
/* Pályánként más modellek kellenek. Pályaépítéskor új kör indul (modellKor); ami az új pályának nem kell, azt a modellTakarit elengedi,
   különben minden kipróbált pálya összes modellje és képe a memóriában maradna. Újra kérve a böngésző gyorstárából jön vissza. */
let kor=0;const kell={},tartos=new Set();
export const modellKor=()=>{kor++;};
export function modellTakarit(){for(const n in kesz){if(tartos.has(n)||kell[n]===kor)continue;
  for(const{g,m}of kesz[n]){g.dispose();for(const k in m)if(m[k]&&m[k].isTexture)m[k].dispose();m.dispose();}delete kesz[n];delete jobs[n];}}
const load1=n=>(kell[n]=kor,jobs[n])||(jobs[n]=loader.loadAsync(BASE+n+".glb").then(async g=>{
  if(vanMarka(n)){const t=new Set();g.scene.traverse(o=>{if(o.isMesh&&o.material.map)t.add(o.material.map);});for(const k of t)await markaKep(k,n);}
  g.scene.updateMatrixWorld(true);const by=new Map();
  g.scene.traverse(o=>{if(!o.isMesh)return;const e=by.get(o.material)||[];e.push(plain(o.geometry,o.matrixWorld));by.set(o.material,e);});
  kesz[n]=[...by].map(([m,l])=>{const q=l.length>1?mergeGeometries(l):l[0];q.computeBoundingSphere();q.computeBoundingBox();return{g:q,m:dress(m)};});
}));
export const loadModels=names=>Promise.all([...new Set(names)].map(load1));
/* mint fent, de egy meg nem érkezett modell nem állítja meg a pályát: kimarad, és legközelebb újra próbáljuk */
/* marad: pályától független modell (a rajtrács kellékei), pályaváltáskor sem engedjük el */
export const loadModelsLazan=async(names,marad)=>{const l=[...new Set(names)];if(marad)l.forEach(n=>tartos.add(n));const e=await Promise.allSettled(l.map(load1));e.forEach((q,i)=>{if(q.status==="rejected"){delete jobs[l[i]];console.warn("modell hiányzik:",l[i],q.reason&&q.reason.message);}});};
/* több alakzat egy fájlban: név -> geometria (helyzet, normális, csúcsszín) */
const reszek={};
export const loadResz=n=>reszek[n]||(reszek[n]=loader.loadAsync(BASE+n+".glb").then(g=>{const o={};g.scene.updateMatrixWorld(true);g.scene.traverse(m=>{if(m.isMesh)o[m.name]=plain(m.geometry,m.matrixWorld);});return o;}).catch(e=>{delete reszek[n];console.warn("modell hiányzik:",n,e&&e.message);return null;}));
export const hasModel=n=>!!kesz[n];
/* a modell z irányban túlnyúló részét (lépcső, rámpa) z-nél függőleges lappal zárja, hogy ne érjen az útra */
export function modellVag(n,z){for(const{g}of kesz[n]||[]){const p=g.attributes.position;for(let i=0;i<p.count;i++)if(p.getZ(i)>z)p.setZ(i,z);p.needsUpdate=true;g.computeBoundingSphere();g.computeBoundingBox();}}
const D=new THREE.Object3D(),LOD=new Set(),ZERO=new THREE.Matrix4().makeScale(0,0,0);
const mx0=(m,n)=>Array.from({length:n},(_,i)=>{const q=new THREE.Matrix4();m.getMatrixAt(i,q);return q;});
/* list: {x,y,z,rot,s,c}; o.kozel: ennyi legközelebbi példány kap részletes modellt (o.tav méteren belül) */
export function modelMesh(name,list,o={}){
  const G=new THREE.Group(),mx=list.map(t=>{D.position.set(t.x,t.y||0,t.z);D.rotation.set(0,t.rot||0,0);D.scale.setScalar(t.s||1);D.updateMatrix();return D.matrix.clone();});G.name="uj-"+name;
  const far=hasModel(name+"_lod1")?name+"_lod1":name,near=far!==name&&hasModel(name)?name:null;
  const mk=(n,c)=>kesz[n].map(p=>{const k=new THREE.InstancedMesh(p.g,p.m,c);k.name="uj-"+n;k.castShadow=o.shadow!==false;k.receiveShadow=true;k.userData.noMerge=true;k.userData.live=true;G.add(k);return k;});
  // o.tavoli: meglévő kellék a messzi példányokhoz, ilyenkor a mi távoli modellünk a közeli
  const F=o.tavoli?[o.tavoli]:mk(far,list.length);if(o.tavoli)G.add(o.tavoli);else F.forEach(k=>{mx.forEach((q,i)=>k.setMatrixAt(i,q));k.computeBoundingSphere();});
  if((near||o.tavoli)&&o.kozel){const N=mk(o.tavoli?far:near,o.kozel);N.forEach(k=>{k.count=0;k.frustumCulled=false;});LOD.add({G,F,N,mx:o.tavoli?mx0(o.tavoli,list.length):mx,nx:mx,list,tav:(o.tav||60)**2,cap:o.kozel,key:""});}
  return G;
}
/* Fél másodpercenként: a legközelebbi példányok átkerülnek a részletes modellbe */
let wait=0;
export function modelLod(dt,cam){
  if((wait-=dt)>0)return;wait=.4;
  for(const e of LOD){if(!e.G.parent){LOD.delete(e);continue;}
    const near=[];e.list.forEach((t,i)=>{const d=(t.x-cam.x)**2+(t.z-cam.z)**2;if(d<e.tav)near.push([d,i]);});near.sort((a,b)=>a[0]-b[0]);near.length=Math.min(near.length,e.cap);
    const ids=near.map(q=>q[1]).sort((a,b)=>a-b),key=ids.join();if(key===e.key)continue;e.key=key;const S=new Set(ids);
    for(const k of e.N){ids.forEach((i,j)=>k.setMatrixAt(j,e.nx[i]));k.count=ids.length;k.instanceMatrix.needsUpdate=true;}
    for(const k of e.F){e.mx.forEach((q,i)=>k.setMatrixAt(i,S.has(i)?ZERO:q));k.instanceMatrix.needsUpdate=true;}}
}
/* az eldobott táj közel-távol listái is mennek: különben a régi pálya egésze a memóriában marad, és félmásodpercenként végigszámoljuk */
export function lodElenged(gyoker){for(const e of LOD){let q=e.G;while(q&&q!==gyoker)q=q.parent;if(q)LOD.delete(e);}}
export function keepModels(G,M,T){for(const l of Object.values(kesz))for(const p of l){G.add(p.g);M.add(p.m);for(const k in p.m)if(p.m[k]&&p.m[k].isTexture)T.add(p.m[k]);}}
