/* Budapest, Duna-part: folyó rakparttal, kandeláberekkel és kovácsoltvas korláttal, lánchíd, a túlparton az Országház és a paloták.
   A paloták, a híd, a lámpák és a korlát a tulaj saját modelljei (lib/modell.js). Minden méret méter. */
import * as THREE from "three";
import {blockMesh,haloPoints} from "./street.js";
import {modelMesh} from "./modell.js";

let A=null;const keep={G:new Set(),M:new Set(),T:new Set()};
const std=o=>{const m=new THREE.MeshStandardMaterial(o);keep.M.add(m);return m;};
function assets(){
  if(A)return A;
  return A={stone:std({color:0xb9ab93,roughness:.82}),iron:std({color:0x14181a,roughness:.45,metalness:.6}),glass:std({color:0xfff0d8,emissive:0xffc070,emissiveIntensity:3.2,roughness:.4})};
}
/* x0: a rakpart széle, x1: túlpart, z0..z1: a szakasz hossza, y: a rakpart szintje, water: vízfelület-készítő, hidZ, hazZ: híd és Országház helye */
export function buildDuna(G,{x0,x1,z0,z1,y,edge,hidZ,hazZ,mkWater,cityLamps,put}){
  const a=assets(),wl=y-5.6,W=x1-x0,far=[],a0=z0-500,a1=z1+500,L=a1-a0,zc=(a0+a1)/2;
  const add=(g,m,x,yy,z,ry=0,name="duna")=>{const o=new THREE.Mesh(g,m);o.position.set(x,yy,z);o.rotation.y=ry;o.name=name;o.userData.noMerge=true;G.add(o);return o;};
  mkWater(x0+W/2,wl,zc,W+4,L);
  add(new THREE.BoxGeometry(1.4,7,L),a.stone,x0+.4,y-3.7,zc);add(new THREE.BoxGeometry(2,7,L),a.stone,x1+1,y-3.5,zc);          // partfalak
  add(new THREE.BoxGeometry(x0-edge+3,.5,L),a.stone,(x0+edge-3)/2+.4,y-.32,zc,0,"rakpart");
  const lamps=[],rails=[],halos=[],pal=[[],[],[]];
  for(let z=z0-160;z<z1+160;z+=3)rails.push({x:x0+.3,y:y-.08,z:z+1.5});
  for(let z=z0-160;z<z1+160;z+=21){lamps.push({x:x0-.9,y:y-.08,z,rot:Math.PI/2});halos.push({x:x0-.9,y:y+6.35,z,s:7,c:[1,.70,.36]});}
  for(const p of cityLamps){lamps.push(p);halos.push({x:p.x,y:p.y+6.35,z:p.z,s:7,c:[1,.70,.36]});}
  put(lamps,l=>modelMesh("kotalapzat",l),420);put(lamps.map(p=>({...p,y:p.y+1.36})),l=>modelMesh("kandelaber",l,{kozel:4,tav:38}),420);put(rails,l=>modelMesh("korlat",l,{kozel:12,tav:26}),260);
  for(let z=a0+9;z<a1;z+=60)halos.push({x:x1-1,y:y+4,z,s:11,c:[1,.66,.32]});G.add(haloPoints(halos));
  for(let i=0,z=a0+9;z<a1;z+=18.12,i++)if(Math.abs(z-hazZ)>142&&Math.abs(z-hidZ)>13)(i%3===1?pal[(i/3|0)%3]:far).push({x:x1+(i%3===1?20:10),y:y-.2+(i%3===1?0:(i*7%5)*.4),z,rot:i%3===1?Math.PI:-Math.PI/2,c:(i*5+(i>>2))%6});
  G.add(blockMesh("pal",far));
  pal.forEach((l,i)=>G.add(modelMesh("palota_"+"abc"[i],l,{shadow:false})));
  G.add(modelMesh("kupolas_palota",[{x:x1+58,y:y-1,z:hazZ,rot:-Math.PI/2,s:1.15}],{shadow:false}),modelMesh("fuggohid",[{x:x0+W/2,y:wl,z:hidZ,rot:Math.PI/2}],{shadow:false}));
  return{lamps:lamps.length,far:far.length};
}
export function keepDuna(M,T){keep.M.forEach(m=>M.add(m));keep.T.forEach(t=>T.add(t));}
