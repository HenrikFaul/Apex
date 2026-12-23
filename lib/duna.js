/* Budapest, Duna-part: folyó rakparttal, kandeláberekkel és kovácsoltvas korláttal, lánchíd, a túlparton az Országház és a paloták.
   Képek: assets/team/duna.webp (scripts/props/duna.py). Minden méret méter. */
import * as THREE from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {propU} from "./props.js";
import {blockMesh,haloPoints} from "./street.js";

const load=n=>{const t=new THREE.TextureLoader().load("./assets/team/"+n+".webp",undefined,undefined,()=>console.error("Hiányzó kép: "+n));t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;};
let A=null;const keep={G:new Set(),M:new Set(),T:new Set()};
const std=o=>{const m=new THREE.MeshStandardMaterial(o);keep.M.add(m);return m;};
function assets(){
  if(A)return A;const day=load("duna"),night=load("duna-n");keep.T.add(day);keep.T.add(night);
  const card=std({map:day,alphaTest:.5,side:THREE.DoubleSide,roughness:.85});
  card.onBeforeCompile=s=>{s.uniforms.tN={value:night};s.uniforms.uNight=propU.night;s.fragmentShader="uniform sampler2D tN;uniform float uNight;\n"+s.fragmentShader.replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\n totalEmissiveRadiance+=texture2D(tN,vMapUv).rgb*mix(.25,1.25,uNight);");};
  card.customProgramCacheKey=()=>"dunakep";
  return A={card,stone:std({color:0xb9ab93,roughness:.82}),iron:std({color:0x14181a,roughness:.45,metalness:.6}),glass:std({color:0xfff0d8,emissive:0xffc070,emissiveIntensity:3.2,roughness:.4})};
}
const V=2048,UV={orszaghaz:[0,0,2048,764],hid:[0,768,2048,1109],kapu:[0,1112,468,2048]};
function plane(k,w,h){const g=new THREE.PlaneGeometry(w,h),[a,b,c,d]=UV[k],u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,(a+1+u.getX(i)*(c-a-2))/V,1-(b+1+(1-u.getY(i))*(d-b-2))/V);return g;}
/* Háromkarú öntöttvas kandeláber: 6,2 m, a talapzat kőből */
function lampGeo(){
  const P=(l,seg=12)=>new THREE.LatheGeometry(l.map(p=>new THREE.Vector2(...p)),seg),L=(x,y,z)=>new THREE.Matrix4().makeTranslation(x,y,z),iron=[P([[.34,1.0],[.34,1.12],[.2,1.3],[.24,1.5],[.13,1.75],[.1,2.6],[.13,2.68],[.09,2.8],[.075,4.3],[.13,4.4],[.07,4.5],[.05,5.35],[.14,5.42],[.02,5.5]])],lamp=[];
  for(const s of[-1,1]){const c=new THREE.CatmullRomCurve3([[0,4.15],[.35,4.0],[.72,4.25],[.8,4.62]].map(p=>new THREE.Vector3(p[0]*s,p[1],0)));iron.push(new THREE.TubeGeometry(c,12,.035,6));iron.push(P([[.16,0],[.1,-.1],[.02,-.16]]).applyMatrix4(L(.8*s,4.72,0)));}
  for(const [x,y,r] of[[-.8,4.98,.25],[.8,4.98,.25],[0,5.72,.29]]){lamp.push(new THREE.SphereGeometry(r,14,10).applyMatrix4(L(x,y,0)));iron.push(P([[.12,0],[.14,.03],[.02,.14],[.02,.22],[0,.24]],8).applyMatrix4(L(x,y+r-.03,0)));}
  const stone=[[1.05,.18,.09],[.86,.7,.5],[1.0,.14,.93]].map(([w,h,y])=>new THREE.BoxGeometry(w,h,w).translate(0,y,0));
  const m=l=>mergeGeometries(l.map(g=>g.index?g.toNonIndexed():g));return[m(stone),m(iron),m(lamp)];
}
/* Díszkorlát egy 3 m-es eleme: pálcák, körök, kőoszlop */
function railGeo(){
  const b=(w,h,d,x,y,z=0)=>new THREE.BoxGeometry(w,h,d).translate(x,y,z),iron=[b(3,.06,.07,0,1.1),b(3,.04,.05,0,.86),b(3,.05,.05,0,.2)];
  for(let i=0;i<15;i++)iron.push(b(.022,.9,.022,-1.4+i*.2,.65));for(let i=0;i<7;i++)iron.push(new THREE.TorusGeometry(.085,.013,5,12).translate(-1.2+i*.4,.98,0));
  const stone=[b(.42,1.2,.42,1.5,.6),b(.52,.1,.52,1.5,1.24),b(3,.14,.36,0,.07)],m=l=>mergeGeometries(l.map(g=>g.toNonIndexed()));return[m(stone),m(iron)];
}
const D=new THREE.Object3D();
function inst(g,m,l,name){const o=new THREE.InstancedMesh(g,m,l.length);l.forEach((t,i)=>{D.position.set(t.x,t.y,t.z);D.rotation.set(0,t.rot||0,0);D.scale.set(t.sx||1,1,1);D.updateMatrix();o.setMatrixAt(i,D.matrix);});o.name=name;o.userData.noMerge=true;o.computeBoundingSphere();return o;}
/* x0: a rakpart széle, x1: túlpart, z0..z1: a szakasz hossza, y: a rakpart szintje, water: vízfelület-készítő, hidZ, hazZ: híd és Országház helye */
export function buildDuna(G,{x0,x1,z0,z1,y,edge,hidZ,hazZ,mkWater,cityLamps}){
  const a=assets(),wl=y-5.6,W=x1-x0,far=[],a0=z0-500,a1=z1+500,L=a1-a0,zc=(a0+a1)/2;
  const add=(g,m,x,yy,z,ry=0,name="duna")=>{const o=new THREE.Mesh(g,m);o.position.set(x,yy,z);o.rotation.y=ry;o.name=name;o.userData.noMerge=true;G.add(o);return o;};
  mkWater(x0+W/2,wl,zc,W+4,L);
  add(new THREE.BoxGeometry(1.4,7,L),a.stone,x0+.4,y-3.7,zc);add(new THREE.BoxGeometry(2,7,L),a.stone,x1+1,y-3.5,zc);          // partfalak
  add(new THREE.BoxGeometry(x0-edge+3,.5,L),a.stone,(x0+edge-3)/2+.4,y-.32,zc,0,"rakpart");
  const [ls,li,lg]=lampGeo(),[rs,ri]=railGeo(),lamps=[],rails=[],halos=[];
  for(let z=z0-160;z<z1+160;z+=3)rails.push({x:x0+.3,y:y-.08,z:z+1.5,rot:Math.PI/2});
  for(let z=z0-160;z<z1+160;z+=21){lamps.push({x:x0-.9,y:y-.08,z,rot:Math.PI/2});halos.push({x:x0-.9,y:y+5.2,z,s:7.5,c:[1,.70,.36]});}
  for(const p of cityLamps){lamps.push(p);halos.push({x:p.x,y:p.y+5.2,z:p.z,s:7.5,c:[1,.70,.36]});}
  G.add(inst(ls,a.stone,lamps,"dunaLampa"),inst(li,a.iron,lamps,"dunaLampa"),inst(lg,a.glass,lamps,"dunaLampa"),inst(rs,a.stone,rails,"dunaKorlat"),inst(ri,a.iron,rails,"dunaKorlat"));
  for(let z=a0+9;z<a1;z+=60)halos.push({x:x1-1,y:y+4,z,s:11,c:[1,.66,.32]});G.add(haloPoints(halos));
  for(let i=0,z=a0+9;z<a1;z+=18.12,i++)if(Math.abs(z-hazZ)>142&&Math.abs(z-hidZ)>13)far.push({x:x1+(i%7===3?16:10),y:y-.2+(i*7%5)*.4,z,rot:-Math.PI/2,c:(i*5+(i>>2))%6});
  G.add(blockMesh("pal",far));
  const haz=add(plane("orszaghaz",268,100),a.card,x1+12,y-.5+50-4,hazZ,-Math.PI/2,"orszaghaz");haz.renderOrder=1;
  // lánchíd: két oldalkép, úttest, két kőkapu elöl-hátul
  const by=y-11.6,s=W/300,mid=x0+W/2;for(const q of[-1,1])add(plane("hid",W,50),a.card,mid,by+21,hidZ+q*6.6,0,"lanchid");
  add(new THREE.BoxGeometry(W,.9,13),a.iron,mid,by+11.2,hidZ,0,"lanchid");
  for(const q of[-75,75])for(const d of[-1,1])add(plane("kapu",24,48),a.card,mid+q*s+d*5.4*s,by+22,hidZ,Math.PI/2*d,"lanchid");
  return{lamps:lamps.length,far:far.length};
}
export function keepDuna(M,T){keep.M.forEach(m=>M.add(m));keep.T.forEach(t=>T.add(t));}
