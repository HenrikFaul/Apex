/* Dolomitok: a hegytömbök betöltése (scripts/props/dolomiti_hegyek.py saját, tömör formátuma) és távolságfüggő váltása */
import * as THREE from "three";
import {sm} from "./garda-kozos.js";
import {hegyAnyag,arany} from "./dolomiti-kozos.js";
/* név: a tömb közepe a térképen [x, z] — egyezik a dolomiti_terep.py HEGY táblájával */
const HEGY={tofane:[1480,-840],lagazuoi:[760,-560],torri:[985,385],gusela:[1660,455],settsass:[-430,-430],varella:[330,-1560],sassongher:[-1650,-1420],cir:[-2230,-1200],sella:[-1960,-60],sassolungo:[-3560,980],marmolada:[-1150,2330],pelmo:[3120,2330],civetta:[900,3650],pomagagnon:[3250,-1640],cristallo:[4700,-900],croda:[2830,1300],sorapiss:[4750,1250],catinaccio:[-5150,-250],puez:[-1250,-2900]};
const tar=new Map();
const nyers=n=>{let p=tar.get(n);if(!p){p=(async()=>{const r=await fetch("./assets/props/uj/d_h_"+n+".bin");if(!r.ok)throw new Error("d_h_"+n+": "+r.status);return new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());})().catch(e=>{tar.delete(n);throw e;});tar.set(n,p);}return p;};
function bont(b,T,[kx,kz]){let o=4+(b[0]|b[1]<<8|b[2]<<16|b[3]<<24);const fej=JSON.parse(new TextDecoder().decode(b.subarray(4,o)));
  return fej.map(f=>{const n=f.v,p=new Float32Array(n*3),no=new Int8Array(n*4),m=new Uint8Array(n*4),r=new Uint8Array(n*2);
    for(let k=0;k<3;k++){let v=0;for(let i=0;i<n;i++){v=(v+(b[o+k*n+i]|b[o+(k+3)*n+i]<<8))&65535;p[i*3+k]=v*f.sk[k]+f.mi[k];}}o+=6*n;
    for(let k=0;k<3;k++)for(let i=0;i<n;i++)no[i*4+k]=b[o+k*n+i];o+=3*n;
    for(let i=0;i<n;i++){const x=p[i*3]+kx,z=p[i*3+2]+kz,y=p[i*3+1],sz=b[o+n+i],h=y-T.racs(x,z);m[i*4]=arany(x,z)*255;m[i*4+1]=T.erdo(x,z)*255*(1-sm(10,45,h));m[i*4+2]=b[o+i];m[i*4+3]=255*Math.max(sz/255,sm(24,105,h)*.95);r[i*2]=sz;r[i*2+1]=b[o+2*n+i];}o+=3*n;
    const ix=new Uint32Array(f.t);let hw=0;for(let i=0;i<f.t;i++){const v=hw-(b[o+i]|b[o+f.t+i]<<8|b[o+2*f.t+i]<<16);ix[i]=v;if(v>=hw)hw=v+1;}o+=3*f.t;
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(p,3));g.setAttribute("normal",new THREE.BufferAttribute(no,4,true));g.setAttribute("aM",new THREE.BufferAttribute(m,4,true));g.setAttribute("aR",new THREE.BufferAttribute(r,2,true));g.setIndex(new THREE.BufferAttribute(ix,1));return g;});}
export async function hegyek(C,T){
  const mat=hegyAnyag(C.low),nev=Object.keys(HEGY),l=[];let db=0;
  /* mennyivel áll a tömb (fal, törmelék) a terep fölött: ide nem kerül fa */
  const CR=20,rac=new Map();T.tomeg=(x,z)=>rac.get(Math.floor(x/CR)*4096+Math.floor(z/CR))||0;
  await Promise.all(nev.map(nyers));if(!C.el())return;
  for(const n of nev){const k=HEGY[n],ge=bont(await nyers(n),T,k),q=ge.map((g,i)=>{const m=new THREE.Mesh(g,mat);m.name="hegy-"+n+(i?"-tavol":"");m.position.set(k[0],0,k[1]);m.updateMatrixWorld();m.matrixAutoUpdate=false;m.userData.noMerge=true;m.visible=!!i;C.G.add(m);g.computeBoundingSphere();return m;});
    {const p=ge[0].attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)+k[0],z=p.getZ(i)+k[1],q=Math.floor(x/CR)*4096+Math.floor(z/CR),h=p.getY(i)-T.racs(x,z);if(h>(rac.get(q)||0))rac.set(q,h);}}
    db+=ge[0].index.count/3;l.push([k,q,Math.max(900,ge[0].boundingSphere.radius*(C.low?1.1:2.3))]);await C.szunet();if(!C.el())return;}
  C.anims.push(()=>{const c=C.camera.position;for(const[k,q,r]of l){const e=Math.hypot(c.x-k[0],c.z-k[1])<r*(q[0].visible?1.06:1);q[0].visible=e;q[1].visible=!e;}});
  C.stats.dolomiti.hegyek=db;
}
