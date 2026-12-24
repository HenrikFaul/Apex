/* Garda: ívelt tetejű, magas védőháló a tóparton, a lelátók előtt és a kanyarok külső ívén, tövében hirdetőtáblákkal */
import * as THREE from "three";
import {SZ} from "./garda-palya.js";
import {ALAGUTAK} from "./garda-galeria.js";
import {hidon,nyilt} from "./garda-patak.js";
import {zaj,tart} from "./garda-kozos.js";
/* az oszlop vonala: [befelé hajlás, magasság] */
const IV=[[0,-.25],[0,1.2],[0,2.55],[-.09,3.0],[-.34,3.42],[-.74,3.72],[-1.12,3.86]],MEZO=3.9;
const haloKep=()=>{const c=document.createElement("canvas");c.width=c.height=256;const x=c.getContext("2d");x.lineCap="round";
  for(const[sz,w,o]of[["#5d6266",4.2,1.2],["#c3c9cc",2.4,0]]){x.strokeStyle=sz;x.lineWidth=w;for(let i=-8;i<=16;i++){x.beginPath();x.moveTo(i*32+o,-4);x.lineTo(i*32+264+o,260);x.moveTo(i*32+o,260);x.lineTo(i*32+264+o,-4);x.stroke();}}
  x.fillStyle="#8d9397";x.fillRect(0,124,256,8);x.fillStyle="#d8dcde";x.fillRect(0,124,256,3);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;};
let _h=null,_o=null,_b=null;
const haloAnyag=()=>_h||(_h=tart(new THREE.MeshStandardMaterial({map:haloKep(),transparent:true,depthWrite:false,side:THREE.DoubleSide,roughness:.5,metalness:.35,envMapIntensity:.8})));
const acel=()=>_o||(_o=tart(new THREE.MeshStandardMaterial({color:0xa9afb2,roughness:.42,metalness:.75,envMapIntensity:.9})));
/* kitalált márkák egyetlen képen: 8 tábla egymás alatt */
const MARKA=[["VELTRA","#0d1014","#ffffff","#c8202c"],["CIRCUITO DEL GARDA","#0f3a5c","#f4efe2","#d8b25a"],["OKTAN+","#f1efe9","#c8202c","#111111"],["STRADA","#16181b","#e8c020","#e8c020"],["LAGUNA","#0e5a63","#ffffff","#7ed0c8"],["NORDWALD","#f1efe9","#1f5a3a","#1f5a3a"],["KAVOS","#c8202c","#ffffff","#ffffff"],["ALPENRING","#1b2a4a","#ffffff","#e8702a"]];
const tablaAnyag=()=>_b||(_b=markaAnyag(MARKA));
export const markaAnyag=MARKA=>(tart(new THREE.MeshStandardMaterial({roughness:.55,metalness:0,envMapIntensity:.5,map:(()=>{const c=document.createElement("canvas");c.width=1024;c.height=1536;const x=c.getContext("2d");
  MARKA.forEach(([t,b,f,k],i)=>{const y=i*192;x.fillStyle=b;x.fillRect(0,y,1024,192);x.fillStyle=k;x.beginPath();x.moveTo(0,y+192);x.lineTo(0,y+118);x.lineTo(150,y+192);x.moveTo(1024,y);x.lineTo(1024,y+74);x.lineTo(874,y);x.fill();x.fillStyle=f;x.textAlign="center";x.textBaseline="middle";let m=118;do{x.font="italic 900 "+m+"px Arial, sans-serif";m-=4;}while(x.measureText(t).width>800);x.fillText(t,512,y+100);x.strokeStyle="rgba(0,0,0,.35)";x.lineWidth=4;x.strokeRect(2,y+2,1020,188);});
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;})()})));
/* o: más pálya saját szabálya — kell(s,oldal), tabla(s,oldal), anyag (hirdetőképek) */
export function epitHalo(C,T,o_={}){
  const{sampleAt,curv,signedCurv,segLen,N,trackLen:L}=C,E=C.W/2,m1=s=>((s%L)+L)%L,oszl=[],szak=[],tab=[];
  const alag=s=>ALAGUTAK.some(a=>s>a.s0-5&&s<a.s1+5);
  /* a kanyarok külső íve, 30 m ráfutással */
  const kul={1:new Uint8Array(N),"-1":new Uint8Array(N)},rf=Math.round(28/segLen);
  for(let i=0;i<N;i++)if(curv[i]>.0112){const sg=signedCurv[i]>0?1:-1;for(let k=-rf;k<=rf;k++)kul[sg][(i+k+N)%N]=1;}
  const kell=(s0,sg)=>{if(o_.kell)return o_.kell(m1(s0),sg,kul[sg][Math.round(m1(s0)/segLen)%N]);const s=m1(s0),i=Math.round(s/segLen)%N;if(alag(s)||hidon(s)||nyilt(s)||T.szelv(s,sg).e.cl>.5)return 0;
    if(sg>0&&(s>L-262||s<152))return 1;                                                      // a lelátók előtt
    if(sg<0&&s>560&&s<SZ.reamol-60)return s>905&&s<985||s>1610&&s<1700||s>2345&&s<2425?1:0;      // a tóparton csak rövid szakaszokon: a víz és a hegyek látsszanak
    if(sg>0&&s>300&&s<SZ.reamol-60)return zaj(s*.0060,7.9)>.40?1:0;
    return kul[sg][i];};
  for(const sg of[1,-1]){let a=-1;const n=Math.floor(L/MEZO);for(let k=0;k<=n;k++){const be=k<n&&kell(k*MEZO,sg);if(be&&a<0)a=k;if(!be&&a>=0){if(k-a>=6)for(let q=a;q<k;q+=24)szak.push([q,Math.min(k,q+24),sg,Math.min(k,q+24)===k]);a=-1;}}}
  const R=E+3.02,pont=(s,sg,l,h)=>{const m=sampleAt(m1(s));return[m.pos.x+m.side.x*sg*(R+l),m.pos.y+C.bankY(m.idx,sg*(E+2))+h,m.pos.z+m.side.z*sg*(R+l)];};
  for(const[a,b,sg,veg]of szak){const p=[],u=[],ix=[],K=IV.length-1;
    for(let k=a;k<=b;k++){let v=0;for(let j=1;j<=K;j++){if(j>1)v+=Math.hypot(IV[j][0]-IV[j-1][0],IV[j][1]-IV[j-1][1]);p.push(...pont(k*MEZO,sg,IV[j][0],j===1?.25:IV[j][1]));u.push(k*MEZO/.62,v/.62);}
      if(k<b||veg){const m=C.sideSpot(m1(k*MEZO),sg,R);oszl.push({x:m.x,y:pont(k*MEZO,sg,0,0)[1],z:m.z,rot:m.rot});}}
    for(let k=0;k<b-a;k++)for(let j=0;j<K-1;j++){const q=k*K+j;ix.push(q,q+1,q+K,q+1,q+K+1,q+K);}
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();
    const o=new THREE.Mesh(g,haloAnyag());o.name="garda-halo";o.renderOrder=4;o.userData.noMerge=true;C.rangedAdd(o,C.low?420:760);
    const mm=m1(a*MEZO);if(o_.tabla?o_.tabla(mm,sg):mm<SZ.reamol&&mm>160&&sg>0)for(let k=a;k<b;k++)if(zaj(k*.11,5.5)>.42)tab.push([k,sg]);}
  /* oszlop: hajlított cső, felül befelé dől; sideSpot +Z iránya az út felé néz */
  const cs=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(IV.map(([l,h])=>new THREE.Vector3(0,h,-l)),false,"catmullrom",.2),C.low?8:14,.055,C.low?5:8);
  C.putCells(oszl,l=>{const o=new THREE.InstancedMesh(cs,acel(),l.length),D=new THREE.Object3D();l.forEach((p,i)=>{D.position.set(p.x,p.y,p.z);D.rotation.set(0,p.rot,0);D.updateMatrix();o.setMatrixAt(i,D.matrix);});o.name="garda-haloszlop";o.castShadow=!C.mobil;o.userData.noMerge=true;o.computeBoundingSphere();return o;},C.low?360:620);
  /* hirdetőtáblák a háló tövében */
  const cel=new Map();tab.forEach(([k,sg])=>{const q=Math.floor(k/24)+"|"+sg;if(!cel.has(q))cel.set(q,[]);cel.get(q).push(k);});
  for(const[q,l]of cel){const sg=+q.split("|")[1],p=[],u=[],ix=[];for(const k of l){const b=((Math.floor(k/1)*5+3)%8+8)%8,v=p.length/3,a=k*MEZO+.08,e=(k+1)*MEZO-.08;
      for(const[s,h]of[[a,.42],[e,.42],[a,1.30],[e,1.30]])p.push(...pont(s,sg,-.24,h));u.push(sg>0?1:0,1-(b+1)/8,sg>0?0:1,1-(b+1)/8,sg>0?1:0,1-b/8,sg>0?0:1,1-b/8);sg<0?ix.push(v,v+1,v+2,v+1,v+3,v+2):ix.push(v,v+2,v+1,v+1,v+2,v+3);}
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();const o=new THREE.Mesh(g,o_.anyag||tablaAnyag());o.name="garda-tabla";o.receiveShadow=true;o.userData.noMerge=true;C.rangedAdd(o,520);}
  C.stats.garda.halo=[szak.length,oszl.length,tab.length];
}
