/* Rio: közös segédek — szakaszok jellege (tenger, homok, város, erdő), alagutak és hidak helye, anyagtár */
import * as THREE from "three";
import {RALAG,RHID,RFEL,RS} from "./rio-palya.js";
import {tart,sm} from "./garda-kozos.js";
export const L=73050,E=6;
/* a város fényei: már alkonyatkor égnek, és hajnalig világítanak */
export const EST={value:0};
export const any=(k,f)=>any[k]||(any[k]=tart(f()));
export const alagI=s=>{for(let i=0;i<RALAG.length;i++)if(s>RALAG[i][0]&&s<RALAG[i][1])return i;return -1;};
export const alag=s=>alagI(s)>=0;
/* az utolsó „híd" a Barata Ribeiro fölötti felüljáró: annak töltésfala van, külön épül */
export const HIDAK=RHID.slice(0,-1);
export const felul=s=>s>RFEL[0]&&s<RFEL[1];
export const hid=(s,r=0)=>{for(const[a,b]of HIDAK)if(s>a-r&&s<b+r)return true;return false;};
export const kozel=(s,a,r)=>Math.abs(((s-a+L*1.5)%L)-L/2)<r;
/* hol jár a nap: 0 = reggel, nappal; éjszaka a Sambódromón; az átmenetek az alagútban */
export const T0=RS.teresa,EJ0=RS.lapa,EJ1=RS.vargas;
export const ejIdo=s=>sm(RS.maua+500,RS.vargas+500,s)*(1-sm(64500,64900,s));
export function zonak(C,T){
  const{X0,Z0,CE,W,H,h}=T.R,n=W*H,t=new Uint8Array(T.R.e.buffer,3*n,n),at=(x,z)=>Math.min(H-1,Math.max(0,Math.round((z-Z0)/CE)))*W+Math.min(W-1,Math.max(0,Math.round((x-X0)/CE)));
  const bi=f=>(x,z)=>{const a=Math.min(W-1.001,Math.max(0,(x-X0)/CE)),b=Math.min(H-1.001,Math.max(0,(z-Z0)/CE)),i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,q=j*W+i;return(f(t[q])*(1-u)+f(t[q+1])*u)*(1-v)+(f(t[q+W])*(1-u)+f(t[q+W+1])*u)*v;};
  const va=bi(v=>v>0&&v<128?Math.min(1,v/90):0),ho=bi(v=>v>=128?Math.min(1,(v-127)/90):0);
  T.varos=va;T.homok=ho;T.felszin=(x,z)=>1+va(x,z);T.viz=(x,z)=>h[at(x,z)]<-.6;
  /* meredek domboldalon nincs beépített, szürke talaj: a sziklás lejtők zöldek maradnak */
  for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){const q=j*W+i;if(!t[q]||t[q]>127)continue;const l=(Math.abs(h[q+1]-h[q-1])+Math.abs(h[q+W]-h[q-W]))/(2*CE);if(l>.24)t[q]=Math.round(t[q]*(1-Math.min(1,(l-.24)*7)));}
  /* az Aterro do Flamengo nem burkolt tér, hanem füves park */
  for(let s=65430;s<69600;s+=12)for(const sg of s<68150?[-1,1]:[-1])for(let d=s<68150?9:15;d<130;d+=10){const p=C.sideSpot(s,sg,d),q=at(p.x,p.z);if(t[q]<128)t[q]=0;}
  const K=Math.ceil(C.trackLen/10),Z={ten:[new Uint8Array(K),new Uint8Array(K)],hom:[new Uint8Array(K),new Uint8Array(K)],va:[new Uint8Array(K),new Uint8Array(K)],er:[new Uint8Array(K),new Uint8Array(K)]};
  for(let k=0;k<K;k++)for(const o of[0,1]){const sg=o?1:-1,s=k*10;let ten=255,hom=0;for(let d=10;d<=240;d+=10){const p=C.sideSpot(s,sg,d),q=at(p.x,p.z);if(h[q]<-.6){ten=d;break;}if(d<=90&&t[q]>=160)hom++;}
    const a=C.sideSpot(s,sg,18),b=C.sideSpot(s,sg,40);Z.ten[o][k]=ten;Z.hom[o][k]=hom;Z.va[o][k]=Math.round(100*(va(a.x,a.z)+va(b.x,b.z)));Z.er[o][k]=Math.round(100*(T.erdo(a.x,a.z)+T.erdo(b.x,b.z)));}
  const ki=a=>(s,sg)=>a[sg>0?1:0][Math.floor((((s%C.trackLen)+C.trackLen)%C.trackLen)/10)%K];
  /* tenger távolsága (255: nincs), homoksáv szélessége tízméterenként, beépítettség és erdő 0..200 */
  T.ten=ki(Z.ten);T.hom=ki(Z.hom);T.vaz=ki(Z.va);T.er=ki(Z.er);
  T.part=(s,sg)=>T.hom(s,sg)>=2&&!alag(s);
}
export const rajz=(b,h,fn)=>{const c=document.createElement("canvas");c.width=b;c.height=h;fn(c.getContext("2d"),b,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;};
export function sok(C,g,m,l,tv,nev,arny,szin){const D=new THREE.Object3D();C.putCells(l,q=>{const o=new THREE.InstancedMesh(g,m,q.length);q.forEach((p,i)=>{D.position.set(p.x,p.y,p.z);D.rotation.set(p.rx||0,p.rot||0,p.rz||0,"YXZ");D.scale.set(p.sx||p.s||1,p.sy||p.s||1,p.sz||p.s||1);D.updateMatrix();o.setMatrixAt(i,D.matrix);if(szin)o.setColorAt(i,szin(p));});o.name=nev;o.castShadow=!!arny&&!C.low;o.receiveShadow=true;o.userData.noMerge=true;o.computeBoundingSphere();return o;},tv);}
const UP=new THREE.Vector3(0,1,0);
/* rudak, kábelek két pont között: [[x,y,z],[x,y,z],sugár] */
export function rudak(C,l,mat,nev,tv){const D=new THREE.Object3D(),a=new THREE.Vector3(),b=new THREE.Vector3(),k=new THREE.Vector3(),m=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,5,1,true),mat,l.length);l.forEach(([p,q,r],i)=>{a.set(...p);b.set(...q);k.subVectors(b,a);const h=k.length();D.position.copy(a).add(b).multiplyScalar(.5);D.quaternion.setFromUnitVectors(UP,k.normalize());D.scale.set(r,h,r);D.updateMatrix();m.setMatrixAt(i,D.matrix);});m.name=nev;m.userData.noMerge=true;m.computeBoundingSphere();C.rangedAdd(m,tv);return m;}
/* járófelületek hálói az úton: [s0,s1,oldalra,félszélesség] sávok 1,6 km-es darabokban */
export function savok(C,l,y,mat,nev,tv){const cs=new Map();for(const q of l){const k=Math.floor(q[0]/800);if(!cs.has(k))cs.set(k,[]);cs.get(k).push(q);}
  for(const c of cs.values()){const p=[],ix=[];for(const[a,b,l0,w]of c){const n=Math.max(1,Math.round((b-a)/4.9)),v0=p.length/3;for(let i=0;i<=n;i++){const m=C.sampleAt(a+(b-a)*i/n);for(const q of[l0-w,l0+w])p.push(m.pos.x+m.side.x*q,m.pos.y+C.bankY(m.idx,q)+y,m.pos.z+m.side.z*q);}for(let i=0;i<n;i++){const v=v0+i*2;ix.push(v,v+1,v+2,v+1,v+3,v+2);}}
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();const o=new THREE.Mesh(g,mat);o.name=nev;o.receiveShadow=true;o.userData.noMerge=true;C.rangedAdd(o,tv);}}
