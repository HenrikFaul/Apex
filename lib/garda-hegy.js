/* Garda: a távoli hegyek készre sütve a mért domborzatból (assets/tex/garda-hegy*, készíti: scripts/props/garda_hegy.py).
   Az úttól nagyjából egy kilométernél távolabb ez a háló áll; a képpontonkénti formát és színt két kép adja, ezért olcsó. */
import * as THREE from "three";
import {kep,tart,LEG,LEGF,LEGU,HEGYU,HEGYF} from "./garda-kozos.js";
let job=null;
export const hegyek=()=>job||(job=(async()=>{
  const r=await fetch("./assets/tex/garda-hegy.bin");if(!r.ok)throw new Error("garda-hegy.bin: "+r.status);const b=await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const d=new Int16Array(b),n=d[0],T=new Map(),l=[];let o=1;for(let k=0;k<n;k++,o+=4){const t={i:d[o],j:d[o+1],p:d[o+2],t:d[o+3]};l.push(t);T.set(t.i*64+t.j,t);}
  for(const ki of["x","y","z"])for(const t of l){const a=t[ki]=new Int16Array(t.p);let v=0;for(let i=0;i<t.p;i++)a[i]=v+=d[o++];}
  for(const t of l){const a=t.ix=new Uint16Array(t.t*3);let v=0;for(let i=0;i<a.length;i++)a[i]=v+=d[o++];}
  return{tabla:(x,z)=>T.get((x+11520)/1280*64+(z+12800)/1280),falu:d.subarray(o)};
})().catch(e=>{job=null;throw e;}));
let _h=null;
export function hegyAnyag(){
  if(_h)return _h;const m=_h=tart(new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:0,envMapIntensity:.55}));
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,LEGU,HEGYU(),{tPa:{value:kep("gnd-park")}});
    s.vertexShader="varying vec3 vWP;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vWP=(modelMatrix*vec4(position,1.)).xyz;");
    s.fragmentShader=LEGF+HEGYF+"uniform sampler2D tPa;\n"+s.fragmentShader.replace("#include <color_fragment>","diffuseColor.rgb=hSzin(tPa,vWP,length(vViewPosition));")
      .replace("#include <normal_fragment_begin>","float faceDirection=1.;vec3 normal=normalize(mat3(viewMatrix)*hNorm(vWP.xz));vec3 nonPerturbedNormal=normal;")
      .replace("#include <fog_fragment>",LEG);};
  m.customProgramCacheKey=()=>"gardahegy";return m;
}
/* t: a kirajzolandó 1280 m-es táblák bal felső sarka; nagyobb tömbökben mennek a kártyára */
export function hegyEpit(A,l,G){
  const cs=new Map(),mat=hegyAnyag();let db=0;for(const[x,z]of l){const t=A.tabla(x,z);if(!t)continue;const k=Math.floor(x/3840)+","+Math.floor(z/3840);if(!cs.has(k))cs.set(k,[]);cs.get(k).push([x,z,t]);}
  for(const q of cs.values()){const n=q.reduce((a,t)=>a+t[2].p,0),m=q.reduce((a,t)=>a+t[2].t*3,0),p=new Float32Array(n*3),no=new Int8Array(n*4),ix=n>65535?new Uint32Array(m):new Uint16Array(m);let o=0,i=0;
    for(const[x,z,t]of q){for(let k=0;k<t.p;k++){const a=(o+k)*3;p[a]=x+t.x[k]*20;p[a+1]=t.y[k]*.1;p[a+2]=z+t.z[k]*20;no[(o+k)*4+1]=127;}for(let k=0;k<t.ix.length;k++)ix[i++]=t.ix[k]+o;o+=t.p;}
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(p,3));g.setAttribute("normal",new THREE.BufferAttribute(no,4,true));g.setIndex(new THREE.BufferAttribute(ix,1));
    const o1=new THREE.Mesh(g,mat);o1.name="terrain";o1.castShadow=o1.receiveShadow=false;o1.userData.noMerge=true;G.add(o1);db+=m/3;}
  return db;
}
