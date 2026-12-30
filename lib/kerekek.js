/* Az autók kerekei: hol van a négy gumi, a karosszériába olvadt kerék kivágása (hogy forogjon és kormányozható legyen),
   és a hátsó lökhárító alja a gumik mögött, hogy hátulról is látsszon, min áll az autó.
   Mért adat modellenként, méterben, a kész (talajra tett, orral -Z felé néző) autón:
   első [z, középmagasság, sugár, belső x, külső x], hátsó ugyanígy. */
import * as THREE from "three";

export const KEREK={
  "veltra":[[-1.355,.358,.358,.80,.98],[1.481,.378,.378,.78,1.00]],
  "kupe":[[-1.397,.364,.358,.74,.96],[1.334,.376,.376,.72,1.00]],
  "apexgt":[[-1.454,.358,.358,.72,.96],[1.358,.370,.370,.68,.98]],
  "porsche-992-gt3r":[[-1.322,.347,.344,.72,.98],[1.235,.359,.356,.72,.98]],
  "toyota-gr-gt3":[[-1.364,.327,.324,.70,.98],[1.302,.345,.342,.70,.98]],
  "mclaren-720s-gt3":[[-1.268,.372,.372,.74,1.00],[1.505,.399,.372,.74,1.00]],
  "ford-mustang-gt3":[[-1.405,.328,.324,.70,.94],[1.248,.337,.335,.68,.92]],
  "mercedes-amg-gt3-evo":[[-1.409,.355,.348,.78,1.02],[1.334,.370,.366,.78,1.02]],
  "mercedes-amg-gt3-redbull":[[-1.409,.355,.348,.78,1.02],[1.334,.370,.366,.78,1.02]],
  "audi-r8-lms-gt3":[[-1.346,.367,.362,.76,.98],[1.529,.380,.376,.74,1.02]],
  "ferrari-296-gt3":[[-1.255,.350,.348,.74,.98],[1.475,.362,.360,.72,.98]],
  "huracan-gt3-evo":[[-1.238,.356,.350,.72,1.00],[1.516,.374,.364,.70,1.00]],
  "aston-vantage-gt3":[[-1.445,.373,.350,.76,1.05],[1.423,.372,.366,.74,1.06]],
  "lexus-rcf-gt3":[[-1.409,.359,.360,.70,1.00],[1.326,.372,.362,.68,1.00]],
  "nissan-gtr-nismo-gt3":[[-1.402,.357,.330,.72,.96],[1.354,.352,.344,.70,.96]],
  "acura-nsx-gt3":[[-1.254,.352,.336,.74,1.02],[1.490,.370,.366,.74,.98]],
  "bentley-gt3-pikes-peak":[[-1.413,.340,.340,.70,.94],[1.267,.339,.334,.68,.94]],
  "lamborghini-revuelto":[[-1.290,.340,.338,.74,.96],[1.493,.340,.340,.76,.96]],
  "skyline-gtr-gt500":[[-1.346,.375,.358,.62,.91],[1.310,.365,.358,.62,.90]],
  "koenigsegg-jesko":[[-1.274,.346,.343,.74,.96],[1.404,.364,.360,.68,.96]],
  "ferrari-laferrari":[[-1.150,.327,.324,.70,.96],[1.484,.375,.340,.70,.96]],
  "mclaren-senna":[[-1.091,.356,.348,.80,1.06],[1.571,.375,.367,.82,1.06]],
  "toyota-supra-gt":[[-1.307,.313,.306,.66,.94],[1.298,.313,.306,.66,.94]],
  "aston-valkyrie-amr":[[-1.319,.343,.326,.74,.98],[1.367,.366,.356,.70,.96]],
  "mercedes-amg-one":[[-1.349,.340,.335,.76,.98],[1.363,.342,.336,.76,.98]],
  "ferrari-sf90-xx":[[-1.051,.335,.324,.74,.96],[1.457,.332,.328,.76,.95]],
  "porsche-911-gt3rs":[[-1.193,.345,.342,.66,.90],[1.213,.367,.364,.65,.91]],
  "pagani-huayra":[[-1.202,.345,.334,.72,.90],[1.531,.356,.344,.72,.96]],
  "ford-gt-lm":[[-1.250,.332,.332,.66,.92],[1.361,.348,.346,.64,.93]],
  "audi-r8-v10":[[-1.227,.358,.348,.66,.94],[1.433,.366,.362,.68,.94]],
  "nissan-gtr-nismo":[[-1.382,.364,.356,.66,.90],[1.382,.363,.353,.70,.94]],
  "mclaren-p1-gtr":[[-1.190,.320,.316,.72,.90],[1.411,.340,.336,.70,.90]],
  "ferrari-499p":[[-1.590,.352,.352,.70,.96],[1.562,.355,.354,.70,.96]],
  "bmw-m-hybrid-v8":[[-1.502,.352,.352,.70,.94],[1.637,.355,.352,.68,.94]],
  "peugeot-9x8":[[-1.457,.347,.344,.72,1.00],[1.568,.357,.354,.68,1.00]],
  "cadillac-vseries-r":[[-1.478,.386,.353,.69,.92],[1.661,.360,.354,.66,.92]],
  "alpine-a480":[[-1.334,.355,.350,.61,.93],[1.602,.358,.352,.64,.95]],
  "aston-valkyrie-lmh":[[-1.395,.392,.348,.68,.94],[1.745,.357,.354,.68,.94]],
  "nascar-camaro-earnhardt":[[-1.595,.372,.372,.68,.96],[1.358,.372,.372,.68,.96]],
  "2008-mclaren-mp423":[[-1.379,.333,.330,.60,.88],[1.778,.335,.330,.58,.88]]
};
/* ezeknél a modell nem ad használható, külön kerékcsomópontot: a mért henger szerint vágjuk ki; tukor: a jobb oldali kerék hiányzik a modellből, a balból készül */
const VAGNI={"ferrari-sf90-xx":1,"mercedes-amg-one":1,"mclaren-senna":1,"aston-valkyrie-amr":1,"pagani-huayra":1,"audi-r8-v10":1,"nissan-gtr-nismo":1,"alpine-a480":1,
  "mclaren-720s-gt3":"tukor","huracan-gt3-evo":1,"bentley-gt3-pikes-peak":1,"ferrari-laferrari":1,"nissan-gtr-nismo-gt3":1,"koenigsegg-jesko":1,"2008-mclaren-mp423":1};
export const kerekVagni=id=>!!VAGNI[id];

const lathatoE=(o,wrap)=>{for(let q=o;q&&q!==wrap;q=q.parent)if(!q.visible)return false;return true;};
export function kerekKivag(root,wrap,id){
  const K=KEREK[id];if(!K||!VAGNI[id])return null;
  wrap.updateMatrixWorld(true);const inv=wrap.matrixWorld.clone().invert(),M=new THREE.Matrix4(),N=new THREE.Matrix3(),v=new THREE.Vector3(),b=new THREE.Box3();
  const W=[["Wheel_FL",-1,K[0]],["Wheel_FR",1,K[0]],["Wheel_RL",-1,K[1]],["Wheel_RR",1,K[1]]].map(([nev,oldal,a])=>{const g=new THREE.Group();g.name=nev;g.position.set(oldal*(a[3]+a[4])/2,a[1],a[0]);return{nev,oldal,z:a[0],y:a[1],r2:(a[2]+.012)**2,x0:a[3]-.03,x1:a[4]+.012,g,db:0};});
  const l=[];root.traverse(o=>{if(o.isMesh&&lathatoE(o,wrap)&&o.geometry&&o.geometry.attributes.position)l.push(o);});
  for(const o of l){
    M.multiplyMatrices(inv,o.matrixWorld);const g=o.geometry;g.boundingBox||g.computeBoundingBox();b.copy(g.boundingBox).applyMatrix4(M);
    const jelolt=W.filter(w=>{const r=Math.sqrt(w.r2),a=w.oldal<0?-w.x1:w.x0,c=w.oldal<0?-w.x0:w.x1;return b.max.x>a&&b.min.x<c&&b.max.y>w.y-r&&b.min.y<w.y+r&&b.max.z>w.z-r&&b.min.z<w.z+r;});
    const m0=Array.isArray(o.material)?o.material[0]:o.material;if(!jelolt.length||/calip/i.test((m0&&m0.name||"")+o.name))continue;
    const p=g.attributes.position,n=p.count,melyik=new Uint8Array(n);let van=false;
    for(let i=0;i<n;i++){v.fromBufferAttribute(p,i).applyMatrix4(M);for(const w of jelolt){const x=v.x*w.oldal;if(x<w.x0||x>w.x1)continue;const y=v.y-w.y,z=v.z-w.z;if(y*y+z*z<=w.r2){melyik[i]=W.indexOf(w)+1;van=true;break;}}}
    if(!van)continue;
    const ix=g.index,T=(ix?ix.count:n)/3,csop=[[],[],[],[],[]];let kerekes=0;
    for(let t=0;t<T;t++){const A=ix?ix.getX(t*3):t*3,B=ix?ix.getX(t*3+1):t*3+1,C=ix?ix.getX(t*3+2):t*3+2,k=melyik[A]&&melyik[A]===melyik[B]&&melyik[A]===melyik[C]?melyik[A]:0;csop[k].push(A,B,C);if(k)kerekes++;}
    if(!kerekes)continue;
    N.getNormalMatrix(M);const tukrozott=M.determinant()<0;
    for(let k=1;k<5;k++){const T=csop[k];if(!T.length)continue;const w=W[k-1],uj=new Map(),sor=[],idx=new Array(T.length);
      for(let i=0;i<T.length;i++){let q=uj.get(T[i]);if(q===undefined){q=sor.length;uj.set(T[i],q);sor.push(T[i]);}idx[i]=q;}
      if(tukrozott)for(let i=0;i<idx.length;i+=3){const q=idx[i];idx[i]=idx[i+1];idx[i+1]=q;} // tükrözött csomópont: a háromszögek körüljárása is fordul
      const ng=new THREE.BufferGeometry();
      for(const nev in g.attributes){const a=g.attributes[nev],s=a.itemSize,ki=new Float32Array(sor.length*s);if(nev==="skinIndex"||nev==="skinWeight")continue;
        for(let i=0;i<sor.length;i++){ki[i*s]=a.getX(sor[i]);if(s>1)ki[i*s+1]=a.getY(sor[i]);if(s>2)ki[i*s+2]=a.getZ(sor[i]);if(s>3)ki[i*s+3]=a.getW(sor[i]);
          if(nev==="position"){v.fromArray(ki,i*3).applyMatrix4(M).sub(w.g.position).toArray(ki,i*3);}
          else if(nev==="normal"){v.fromArray(ki,i*3).applyMatrix3(N).normalize().toArray(ki,i*3);}
          else if(nev==="tangent"){v.fromArray(ki,i*4).transformDirection(M).toArray(ki,i*4);}}
        ng.setAttribute(nev,new THREE.BufferAttribute(ki,s));}
      ng.setIndex(idx);const q=new THREE.Mesh(ng,o.material);q.name="kerek_"+(m0&&m0.name||"")+"_"+w.nev.slice(-2);w.g.add(q);w.db+=T.length/3;}
    if(csop[0].length){const u=g.clone();u.setIndex(csop[0]);o.geometry=u;}else o.visible=false;
  }
  if(VAGNI[id]==="tukor")for(const [bal,jobb] of[[W[0],W[1]],[W[2],W[3]]]){jobb.g.clear();jobb.db=bal.db;
    for(const q of bal.g.children){const u=q.geometry.clone(),i=u.index.array;for(const nev of["position","normal","tangent"]){const a=u.attributes[nev];if(a)for(let k=0;k<a.count;k++)a.setX(k,-a.getX(k));}
      for(let k=0;k<i.length;k+=3){const t=i[k];i[k]=i[k+1];i[k+1]=t;}const m=new THREE.Mesh(u,q.material);m.name=q.name.replace(/L$/,"R");jobb.g.add(m);}}
  if(W.some(w=>w.db<60))console.warn("Kerékkivágás: kevés rész",id,W.map(w=>w.db).join());
  const piv={};for(const w of W){wrap.add(w.g);piv[w.nev]=w.g;}wrap.updateMatrixWorld(true);return piv;
}

/* A lökhárító sarka sok modellen egészen az útig ér, ezért hátulról nézve egyetlen gumi sem látszott, az autó lebegni látszott.
   A gumik mögötti sávban a karosszéria alja feljebb kerül (sima átmenettel, lyuk nélkül); a gumik, a közép és az oldalak nem változnak. */
const ELE=.42,FELSO=.66,ATMENET={apexgt:[.30,.48],"ferrari-laferrari":[.36,.58]}; // az átmenet sávja oldalirányban; a saját GT kipufogója a sarokban ül, az egészben emelkedik
/* A kis különálló darabok (kipufogócsövek) csúcsai: ezek egyben emelkednek, különben elferdülnének. csúcs -> {x: a külső szélük, y: a közepük} */
function merevek(g,m,z0,x0){
  const p=g.attributes.position,ix=g.index,n=p.count,ki=new Map(),v=new THREE.Vector3(),sz=new Int32Array(n).fill(-1),kulcs=new Map(),P=[],K=[];
  for(let i=0;i<n;i++){v.fromBufferAttribute(p,i).applyMatrix4(m);if(v.y>=FELSO||v.z<z0||Math.abs(v.x)<x0)continue;const q=Math.round(v.x*2e3)+","+Math.round(v.y*2e3)+","+Math.round(v.z*2e3);let j=kulcs.get(q);if(j===undefined){j=P.length;kulcs.set(q,j);P.push(j);K.push([v.x,v.x,v.y,v.y,0]);}sz[i]=j;}
  if(!P.length)return ki;const gy=a=>{while(P[a]!==a)a=P[a]=P[P[a]];return a;},T=ix?ix.count:n;
  const ossz=(a,b)=>{a=gy(a);b=gy(b);if(a===b)return;P[b]=a;const A=K[a],B=K[b];A[0]=Math.min(A[0],B[0]);A[1]=Math.max(A[1],B[1]);A[2]=Math.min(A[2],B[2]);A[3]=Math.max(A[3],B[3]);A[4]|=B[4];};
  for(let t=0;t<T;t+=3){const a=sz[ix?ix.getX(t):t],b=sz[ix?ix.getX(t+1):t+1],c=sz[ix?ix.getX(t+2):t+2];if(a<0&&b<0&&c<0)continue;if(a<0||b<0||c<0){for(const q of[a,b,c])if(q>=0)K[gy(q)][4]=1;continue;}ossz(a,b);ossz(a,c);}
  for(let i=0;i<n;i++)if(sz[i]>=0){const k=K[gy(sz[i])];if(!k[4]&&k[1]-k[0]<.24&&k[3]-k[2]<.24&&k[0]*k[1]>0)ki.set(i,k.v||(k.v={x:(Math.abs(k[0]+k[1]))/2+.05,y:(k[2]+k[3])/2}));}
  return ki;
}
export function sarokEmel(wrap,id){
  const K=KEREK[id];if(!K||/^20\d\d-/.test(id))return 0;const [zk,yk,R,xi,xo]=K[1],[a0,a1]=ATMENET[id]||[xi-.20,xi-.07];
  wrap.updateMatrixWorld(true);const inv=wrap.matrixWorld.clone().invert(),M=new THREE.Matrix4(),vi=new THREE.Matrix4(),v=new THREE.Vector3(),b=new THREE.Box3(),l=[];
  const sm=(a,c,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(c-a)));return t*t*(3-2*t);};
  wrap.traverse(o=>{if(!o.isMesh||!o.geometry||!lathatoE(o,wrap))return;for(let q=o;q&&q!==wrap;q=q.parent)if(/^Wheel_/.test(q.name||""))return;
    M.multiplyMatrices(inv,o.matrixWorld);o.geometry.boundingBox||o.geometry.computeBoundingBox();b.copy(o.geometry.boundingBox).applyMatrix4(M);
    if(b.max.z<zk+R*.5||b.min.y>FELSO||Math.max(b.max.x,-b.min.x)<a0)return;l.push([o,M.clone()]);});
  const gumi=()=>{const y=v.y-yk,z=v.z-zk;return y*y+z*z<(R+.015)**2;};
  let also=9;for(const [o,m] of l){const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m);const x=Math.abs(v.x);if(v.y<also&&x>xi&&x<xo+.1&&v.z>zk+R*.85&&!gumi())also=v.y;}}
  if(also>ELE-.02)return 0;const k=(FELSO-ELE)/(FELSO-also);let db=0;
  for(const [o,m] of l){const p=o.geometry.attributes.position;let uj=null;vi.copy(m).invert();const csovek=merevek(o.geometry,m,zk+R*.5,a0-.3);
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m);if(v.y>=FELSO||v.z<zk+R*.5||gumi())continue;const cs=csovek.get(i),w=sm(a0,a1,cs?cs.x:Math.abs(v.x))*(cs?1:sm(zk+R*.5,zk+R*.85,v.z));if(w<=0)continue;
      if(!uj){uj=new Float32Array(p.count*3);for(let j=0;j<p.count;j++){uj[j*3]=p.getX(j);uj[j*3+1]=p.getY(j);uj[j*3+2]=p.getZ(j);}}
      const y=cs?cs.y:v.y;v.y+=w*((FELSO-(FELSO-y)*k)-y);v.applyMatrix4(vi).toArray(uj,i*3);db++;}
    if(uj){const g=o.geometry.clone();g.setAttribute("position",new THREE.BufferAttribute(uj,3));g.computeBoundingBox();g.computeBoundingSphere();o.geometry=g;}}
  return db;
}

/* Kopott, poros futófelület a saját autó négy gumiján: a gumi így nem olvad bele a fekete lökhárító aljába, és látszik, hogy forog. */
let futo=null;
function futoAnyag(){
  if(futo)return futo;const c=document.createElement("canvas");c.width=128;c.height=128;const x=c.getContext("2d");x.fillStyle="#6c6967";x.fillRect(0,0,128,128);
  let s=7;const r=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<900;i++){const v=60+r()*62|0;x.fillStyle=`rgba(${v},${v},${v-3},.35)`;x.fillRect(r()*128,r()*128,1+r()*3,1+r()*7);}
  x.fillStyle="#19191a";for(const g of[26,51,76,101])x.fillRect(g-2.5,0,5,128); // hosszanti barázdák
  x.strokeStyle="#1e1e1f";x.lineWidth=4;for(let y=-32;y<160;y+=32){x.beginPath();x.moveTo(0,y+14);x.lineTo(24,y);x.moveTo(104,y);x.lineTo(128,y+14);x.moveTo(30,y+16);x.lineTo(47,y+8);x.moveTo(81,y+8);x.lineTo(98,y+16);x.stroke();}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;t.userData.shared=true;
  futo=new THREE.MeshStandardMaterial({name:"futofelulet",map:t,roughness:.96,metalness:0,envMapIntensity:1.9});return futo;
}
/* A mintázat minden saját autóé közös: autóváltáskor a memóriatakarítás nem ürítheti ki. */
export function keepKerekek(M,T){if(futo){M.add(futo);T.add(futo.map);}}
export function futofelulet(group,id){
  const K=KEREK[id];if(!K||group.userData.futofelulet)return;group.userData.futofelulet=1;group.updateMatrixWorld(true);const inv=group.matrixWorld.clone().invert(),M=new THREE.Matrix4(),v=new THREE.Vector3();
  for(const [nev,oldal,a] of[["Wheel_FL",-1,K[0]],["Wheel_FR",1,K[0]],["Wheel_RL",-1,K[1]],["Wheel_RR",1,K[1]]]){
    let w=null;group.traverse(o=>{if(!w&&o.name===nev)w=o;});if(!w)continue;const [z,y,R0,xi,xo]=a;let R=R0;w.traverse(o=>{if(!o.isMesh||!o.visible)return;const p=o.geometry.attributes.position;M.multiplyMatrices(inv,o.matrixWorld);for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(M);const x=v.x*oldal,q=Math.hypot(v.y-y,v.z-z);if(x>xi&&x<xo-.03&&q>R&&q<R0+.02)R=q;}});let be=xi,ku=xo-.02;w.traverse(o=>{if(!o.isMesh||!o.visible)return;const p=o.geometry.attributes.position;M.multiplyMatrices(inv,o.matrixWorld);for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(M);const x=v.x*oldal,q=Math.hypot(v.y-y,v.z-z);if(q>R-.02&&q<R+.01){if(x>ku&&x<xo+.12)ku=x;if(x<be&&x>xi-.06)be=x;}}}); // a modell gumijának valódi sugara
    const sz=ku-be-.005,F=48,pr=[[0,-.014],[.09,.001],[.3,.003],[.7,.003],[.91,.001],[1,-.014]],P=[],U=[],I=[];
    for(let i=0;i<=F;i++){const f=i/F*Math.PI*2;for(const [u,d] of pr){P.push(oldal*(be+.005+u*sz),y+Math.sin(f)*(R+d),z+Math.cos(f)*(R+d));U.push(u,i/F*9);}}
    const n=pr.length;for(let i=0;i<F;i++)for(let k=0;k<n-1;k++){const q=i*n+k;oldal>0?I.push(q,q+1,q+n,q+1,q+n+1,q+n):I.push(q,q+n,q+1,q+1,q+n,q+n+1);}
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(P,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(U,2));g.setIndex(I);
    g.applyMatrix4(M.copy(w.matrixWorld).invert().multiply(group.matrixWorld));g.computeVertexNormals();const o=new THREE.Mesh(g,futoAnyag());o.name="uj-futofelulet";o.userData.noMerge=true;o.castShadow=false;o.receiveShadow=true;w.add(o);
  }
}
