/* Tour de Tatras, 3. szakasz: a tátrai villamos vágánya, felsővezetéke és járó szerelvényei; völgyhidak, gyaloghíd, szarvasok.
   A vágány nyomvonala valódi (lib/tatra-targyak-3.js, VAGANY, ODbL). */
import * as THREE from "three";
import {TS,TG,EL} from "./tatra-palya.js";
import {huzott} from "./garda.js";
import {tart,zaj} from "./garda-kozos.js";
export const VASUT_MODELLEK=["villamos","szarvas_bika","szarvas_tehen"];
const TAV=9.6; /* a vágány tengelye legalább ennyire van az út közepétől */
const fel=p=>p.rot-Math.PI/2;
/* ---------- vágány ---------- */
const racsk=(x,z)=>Math.floor(x/16)*4096+Math.floor(z/16);
export const vaganyok={
  terv(C,T){
    const vonal=[];
    for(const a of TG.VAGANY){let l=[],jobb=0;for(let i=0;i<a.length;i+=3){const p={x:a[i]/10+EL[0],z:a[i+1]/10+EL[2]};const[d,q]=T.ut(p.x,p.z);if(q>=0){const m=C.samples[q],e=C.sides[q],o=(p.x-m.x)*e.x+(p.z-m.z)*e.z>0?1:-1;if(d<TAV){p.x+=e.x*o*(TAV-d);p.z+=e.z*o*(TAV-d);}}l.push(p);}
      /* két lágyítás, hogy az eltolás ne törje meg az ívet, majd egyenletes 6 m-es lépés */
      for(let k=0;k<2;k++)l=l.map((p,i)=>i&&i<l.length-1?{x:(l[i-1].x+2*p.x+l[i+1].x)/4,z:(l[i-1].z+2*p.z+l[i+1].z)/4}:p);
      const o=[l[0]];let m=0;for(let i=1;i<l.length;i++){const u=l[i-1],v=l[i],d=Math.hypot(v.x-u.x,v.z-u.z);let t=6-m;while(t<=d){o.push({x:u.x+(v.x-u.x)*t/d,z:u.z+(v.z-u.z)*t/d});t+=6;}m=d-(t-6);}
      /* az út a menetirány szerinti jobb oldalon legyen: így az oszlopok a túloldalra kerülnek */
      for(let i=5;i<o.length-1;i+=10){const p=o[i],[,q]=T.ut(p.x,p.z);if(q<0)continue;const m=C.samples[q];jobb+=-(o[i+1].z-p.z)*(m.x-p.x)+(o[i+1].x-p.x)*(m.z-p.z)>0?1:-1;}
      vonal.push(jobb<0?o.reverse():o);}
    const H=new Map();for(const l of vonal)for(const p of l){const k=racsk(p.x,p.z);(H.get(k)||H.set(k,[]).get(k)).push(p);}
    T.vagany=(x,z,r)=>{for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const l=H.get(racsk(x+i*16,z+j*16));if(l)for(const p of l)if((p.x-x)**2+(p.z-z)**2<r*r)return true;}return false;};
    const sz=T.szabad;T.szabad=(x,z,r)=>sz(x,z,r)&&!T.vagany(x,z,3.6+r);
    return vonal;
  },
  epit(C,T,St){
    const{low}=C;
    /* a töltés képe: zúzottkő és betonaljak */
    const kepe=()=>{const c=document.createElement("canvas");c.width=256;c.height=128;const x=c.getContext("2d"),d=x.createImageData(256,128);for(let i=0;i<d.data.length;i+=4){const n=i/4,X=n%256,Y=n/256|0,al=X>66&&X<190&&(Y%64)>14&&(Y%64)<38,v=(al?150:92)+(Math.random()-.5)*(al?22:74)+22*(zaj(X*.11,Y*.11)-.5);d.data[i]=v*1.02;d.data[i+1]=v*.97;d.data[i+2]=v*.90;d.data[i+3]=255;}x.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;};
    const mk=tart(new THREE.MeshStandardMaterial({map:kepe(),roughness:.96})),ms=tart(new THREE.MeshStandardMaterial({color:0x8d8a86,roughness:.34,metalness:.85}));
    const PR=[[-2.1,-.55,0],[-1.35,.10,.22],[1.35,.10,.78],[2.1,-.55,1]],SI=[[-.545,.10],[-.545,.25],[-.475,.25],[-.475,.10]];
    const oszl=[];St.sin=0;
    for(const l of T.sinek){
      let y=l.map(p=>Math.max(T.fold(p.x,p.z),T.fold(p.x+1.4,p.z),T.fold(p.x-1.4,p.z)));for(let k=0;k<4;k++)y=y.map((v,i)=>i&&i<y.length-1?(y[i-1]+2*v+y[i+1])/4:v);l.forEach((p,i)=>{p.y=y[i]+.16;const a=l[Math.max(0,i-1)],b=l[Math.min(l.length-1,i+1)],h=Math.hypot(b.x-a.x,b.z-a.z);p.tx=(b.x-a.x)/h;p.tz=(b.z-a.z)/h;});St.sin+=l.length*6;
      for(let a=0;a<l.length-1;a+=50){const e=Math.min(l.length-1,a+50),K=e-a+1,sav=(pr,uv,m,nev,tav)=>{const p=[],u=[],ix=[],n=pr.length;for(let i=a;i<=e;i++)for(const q of pr){const o=l[i];p.push(o.x-o.tz*q[0],o.y+q[1],o.z+o.tx*q[0]);u.push(q[2]||0,i*uv);}for(let i=0;i<K-1;i++)for(let j=0;j<n-1;j++){if(q4(j,n))continue;const q=i*n+j;ix.push(q,q+1,q+n,q+1,q+n+1,q+n);}
          const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();const o=new THREE.Mesh(g,m);o.receiveShadow=true;o.name=nev;o.userData.noMerge=true;C.rangedAdd(o,tav);};
        const q4=(j,n)=>n===8&&j===3;sav(PR,5,mk,"tatra-toltes",low?700:1300);sav([...SI,...SI.map(([x,h])=>[-x,h]).reverse()],1,ms,"tatra-sin",low?220:460);}
      for(let i=0;i+5<l.length;i+=5){const a=l[i],b=l[i+5];oszl.push({x:a.x,y:a.y-.1,z:a.z,rot:Math.atan2(-(b.x-a.x),-(b.z-a.z)),s:1});}
    }
    if(C.hasModel("t_felsovezetek_lod1"))C.putCells(oszl,q=>C.modelMesh("t_felsovezetek",q,{kozel:low?2:4,tav:low?30:50,shadow:false}),low?380:620);
    const ug=new THREE.BoxGeometry(2.3,.92,29.8);ug.translate(0,2.36,0);const ue=tart(new THREE.MeshStandardMaterial({color:0x22313a,roughness:.08,metalness:.2,transparent:true,opacity:.5,envMapIntensity:1.6,depthWrite:false}));
    /* járó szerelvények: a leghosszabb vonalakon ingáznak, a végeken megfordulnak */
    if(!C.hasModel("t_villamos_lod1"))return;
    /* egyvágányú pálya: minden szerelvénynek saját szakasza van, így nem találkozhatnak */
    const V=T.sinek.filter(l=>l.length>90).flatMap(l=>{const n=Math.max(1,Math.round(l.length*6/1300)),o=[];for(let i=0;i<n;i++)o.push(l.slice(Math.floor(i*l.length/n),Math.floor((i+1)*l.length/n)));return o;});for(const[k,l]of V.entries()){const L=(l.length-1)*6;{
      const g=new THREE.Group();g.add(C.modelMesh("t_villamos",[{x:0,y:0,z:0,rot:0}],{shadow:!low}));g.add(new THREE.Mesh(ug,ue));g.name="tatra-villamos-uj-";g.userData.noMerge=true;C.G.add(g);const v=15,f=L*(.3+k*.77%2),hol=s=>{const i=Math.min(l.length-2,Math.max(0,s/6|0)),t=s/6-i,a=l[i],b=l[i+1];return[a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,a.z+(b.z-a.z)*t];};
      C.anims.push(t=>{let s=(t*v+f)%(2*L);if(s>L)s=2*L-s;s=Math.min(L-16,Math.max(16,s));const a=hol(s-9),b=hol(s+9),h=Math.hypot(b[0]-a[0],b[2]-a[2]);g.position.set((a[0]+b[0])/2,(a[1]+b[1])/2-.06,(a[2]+b[2])/2);g.rotation.set(Math.atan2(b[1]-a[1],h),Math.atan2(-(b[0]-a[0]),-(b[2]-a[2])),0,"YXZ");g.visible=g.position.distanceToSquared(C.camera.position)<(low?8e5:2.2e6);});}}
  }
};
/* ---------- völgyhidak: betonpálya, mellvéd, pillérek a völgy aljáig ---------- */
const beton=()=>tart(new THREE.MeshStandardMaterial({color:0xa9a59c,roughness:.9,side:THREE.DoubleSide}));
export function volgyhidak(C,T,ko,hidak){
  const E=C.W/2,mb=beton();
  for(const[a,b]of hidak){
    for(const sg of[-1,1])huzott(C,a-9,b+9,sg,[[E+2.34,-.35],[E+2.34,.84],[E+2.70,.84],[E+2.70,-.62],[E+2.0,-.72],[E+.6,-.95],[2.7,-2.2],[0,-2.2]],mb,{name:"tatra-volgyhid",tav:1400,lep:4.9,uv:.2});
    /* pillér nem állhat az alatta átvezető úton */
    const n=Math.round((b-a)/21),ut=s=>{const m=C.sampleAt(s);for(let q=0;q<C.N;q++){const p=C.samples[q];if(Math.abs(q*C.segLen-s)>200&&(p.x-m.pos.x)**2+(p.z-m.pos.z)**2<(E+4.5)**2)return true;}return false;},hol=[];for(let i=1;i<n;i++)if(!ut(a+(b-a)*i/n))hol.push(i);
    const D=new THREE.Object3D(),o=new THREE.InstancedMesh(new THREE.BoxGeometry(4.6,1,1.5),mb,hol.length),f=new THREE.InstancedMesh(new THREE.BoxGeometry(7.6,1.1,2),mb,hol.length);
    for(const[k,i]of hol.entries()){const m=C.sampleAt(a+(b-a)*i/n),y0=Math.min(...[-1,1].map(e=>T.fold(m.pos.x+m.side.x*e*(E+9),m.pos.z+m.side.z*e*(E+9))))-2.5,y1=m.pos.y-2.1,h=Math.max(1,y1-y0),r=Math.atan2(-m.tan.x,-m.tan.z);D.rotation.set(0,r,0);D.position.set(m.pos.x,y0+h/2,m.pos.z);D.scale.set(1,h,1);D.updateMatrix();o.setMatrixAt(k,D.matrix);D.position.y=y1-.4;D.scale.set(1,1,1);D.updateMatrix();f.setMatrixAt(k,D.matrix);}
    for(const q of[o,f]){q.name="tatra-piller";q.castShadow=!C.low;q.receiveShadow=true;q.userData.noMerge=true;q.computeBoundingSphere();C.rangedAdd(q,1400);}
    /* hídfők terméskőből */
    for(const[s,e]of[[a,1],[b,-1]]){const m=C.sampleAt(s+e*.5),g=new THREE.Mesh(new THREE.BoxGeometry(2*E+5.6,9,3),ko);g.position.set(m.pos.x,m.pos.y-5.2,m.pos.z);g.rotation.y=Math.atan2(-m.tan.x,-m.tan.z);g.name="tatra-hidfo";g.userData.noMerge=true;C.rangedAdd(g,900);}
  }
}
/* ---------- gyaloghíd az út fölött: rácsos tartók kőtornyokon, molinóval ---------- */
export function gyaloghid(C,T,ko,marka){
  const m=C.sampleAt(TS.gyalog),rot=Math.atan2(-m.tan.x,-m.tan.z),F=12,Y=5.9,l=[],hely=(x,y,z)=>({x:m.pos.x+m.side.x*x+m.tan.x*z,y:m.pos.y+y,z:m.pos.z+m.side.z*x+m.tan.z*z});
  if(C.hasModel("t_racshid_lod1")){for(const e of[-1,1])for(let i=0;i<6;i++)l.push({...hely(-F+2+i*4.0,Y,e*1.35),rot:rot+(e>0?-1:1)*Math.PI/2,s:.89});C.rangedAdd(C.modelMesh("t_racshid",l,{shadow:!C.low}),900);}
  const mf=tart(new THREE.MeshStandardMaterial({color:0x5b4632,roughness:.85})),doboz=(b,h,d,x,y,z,a)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(b,h,d),a);const p=hely(x,y,z);o.position.set(p.x,p.y,p.z);o.rotation.y=rot;o.castShadow=!C.low;o.receiveShadow=true;o.name="tatra-gyaloghid";o.userData.noMerge=true;C.rangedAdd(o,900);return o;};
  doboz(2*F+2,.28,2.9,0,Y-.05,0,mf);for(const e of[-1,1]){doboz(2.6,Y+8,3.6,e*(F+.9),Y/2-4,0,ko);doboz(3.2,.35,4.2,e*(F+.9),Y+.12,0,mf);}
  const p=[],u=[],ix=[];for(const e of[-1,1])for(const[x0,k]of[[-7.4,1],[-2.4,7],[2.6,4]]){const v=p.length/3;for(const[a,b]of[[0,0],[4.8,0],[0,1.15],[4.8,1.15]]){const q=hely(e*(x0+a),Y+.12+b,e*-1.62);p.push(q.x,q.y,q.z);u.push(a?1:0,1-(k+(b?0:1))/8);}ix.push(v,v+1,v+2,v+1,v+3,v+2);}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();const o=new THREE.Mesh(g,marka);o.name="tatra-reklam";o.userData.noMerge=true;C.rangedAdd(o,900);
}
/* ---------- szarvasok az erdőszélen ---------- */
export const szarvasok={
  terv(C,T){const r=C.rng(0x5ca4a5),E=C.W/2;T.szarvas=[];for(const[s,sg,d]of TS.hidak?[[6900,1,15],[22900,-1,17],[25300,1,16],[34150,-1,26],[37000,-1,24],[40300,1,15]]:[[TS.zapor-2600,-1,15],[TS.hidB+1900,1,17],[TS.erdo-650,1,15],[TS.erdo+260,-1,16],[TS.legelo+900,1,24]])for(let i=0;i<5;i++){const p=C.sideSpot(s+(i-2)*5.5+r()*3,sg,E+d+r()*7-i%2*3);if(T.vagany&&T.vagany(p.x,p.z,4))continue;T.szarvas.push({x:p.x,z:p.z,rot:r()*6.28,s:.96+r()*.14,b:i===1});T.foglalt.push({x:p.x,z:p.z,r:3.4});}},
  epit(C,T){for(const[n,b]of[["szarvas_bika",true],["szarvas_tehen",false]])if(C.hasModel("t_"+n+"_lod1"))C.putCells(T.szarvas.filter(p=>p.b===b).map(p=>({...p,y:Math.max(T.fold(p.x,p.z),(T.fold(p.x+7,p.z)+T.fold(p.x-7,p.z))/2,(T.fold(p.x,p.z+7)+T.fold(p.x,p.z-7))/2)-.03})),q=>C.modelMesh("t_"+n,q,{kozel:3,tav:55,shadow:!C.low}),420);}
};
