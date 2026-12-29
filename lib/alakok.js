/* Emberek a rajtrácson és a pálya mentén: szerelők és zászlós pályabírók. Egy-egy háló 22 csonttal; a tartásokat és a mozgást kód írja.
   Az alaptest a MakeHuman CC0 emberi hálójából készült (scripts/props/garda_emberek.py). Karaktertér: +x bal kéz felé, +y fel, +z előre. */
import * as THREE from "three";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {modelMesh,hasModel,loadModelsLazan} from "./modell.js";
const kesz={};let job=null;
export const hasAlak=n=>!!kesz[n];
export function loadAlakok(mobil){
  return job||(job=Promise.allSettled([loadModelsLazan(["g_kerekkocsi","g_generator","g_gumioszlop"],true),...["szerelo","biro"].map(n=>new GLTFLoader().loadAsync("./assets/props/uj/alak_"+n+".glb").then(g=>{
    let sk=null;g.scene.updateMatrixWorld(true);g.scene.traverse(o=>{if(o.isSkinnedMesh)sk=o;});const m=sk.material,ix={},fej={},q=new THREE.Matrix4();
    sk.skeleton.bones.forEach((b,i)=>{ix[b.name]=i;fej[b.name]=new THREE.Vector3().setFromMatrixPosition(q.copy(sk.skeleton.boneInverses[i]).invert());});
    if(mobil&&m.normalMap){m.normalMap.dispose();m.normalMap=null;}for(const k of["map","normalMap","roughnessMap"])if(m[k])m[k].anisotropy=4;m.metalnessMap=null;m.metalness=0;m.envMapIntensity=.85;m.userData.shared=true;
    kesz[n]={g:sk.geometry,m,ix,fej,n:sk.skeleton.bones.length,szin:new Map()};}))]).then(l=>{l.slice(1).forEach(e=>{if(e.status==="rejected"){console.warn("alak hiányzik:",e.reason&&e.reason.message);job=null;}});}));
}
/* a piros részek csapatonként más színt kapnak */
function anyag(K,szin){
  if(!szin)return K.m;if(K.szin.has(szin))return K.szin.get(szin);const m=K.m.clone();m.userData.shared=true;const u={value:new THREE.Color(szin)};
  m.onBeforeCompile=s=>{s.uniforms.uCs=u;s.fragmentShader="uniform vec3 uCs;\n"+s.fragmentShader.replace("#include <map_fragment>","#include <map_fragment>\n{float e=max(diffuseColor.g,diffuseColor.b),k=smoothstep(.03,.12,diffuseColor.r-e);diffuseColor.rgb=mix(diffuseColor.rgb,uCs*diffuseColor.r*1.9+e*.5,k);}");};
  m.customProgramCacheKey=()=>"alak-szin";K.szin.set(szin,m);return m;
}
export const keepAlakok=(G,M,T)=>{for(const n in kesz){const k=kesz[n];G.add(k.g);for(const m of[k.m,...k.szin.values()]){M.add(m);for(const t of["map","normalMap","roughnessMap"])if(m[t])T.add(m[t]);}}for(const k in all_)G.add(all_[k].g);for(const g of[rudG,vaszonG,kulcsG])if(g)G.add(g);for(const m of[rudM,kulcsM,tomloM,...Object.values(zaszM)])if(m)M.add(m);};
/* ---------- tartás -> csontmátrixok ---------- */
const V=(x,y,z)=>new THREE.Vector3(x,y,z),q0=new THREE.Quaternion(),e0=new THREE.Euler(),a0=V(0,0,0),b0=V(0,0,0);
const LANC=[["pelvis"],["spine_01","pelvis"],["spine_02","spine_01"],["spine_03","spine_02"],["neck_01","spine_03"],["head","neck_01"]];
for(const o of["_l","_r"])LANC.push(["clavicle"+o,"spine_03"],["upperarm"+o,"clavicle"+o,"lowerarm"+o],["lowerarm"+o,"upperarm"+o,"hand"+o],["hand"+o,"lowerarm"+o],["thigh"+o,"pelvis","calf"+o],["calf"+o,"thigh"+o,"foot"+o],["foot"+o,"calf"+o,"ball"+o],["ball"+o,"foot"+o]);
/* t: {csip:[x,y,z], ger:[x,y,z], fej:[x,y,z], kl,kr:[felkar,alkar], ll,lr:[comb,lábszár,lábfej]} */
function megold(K,t,ki){
  const H=K.fej,P=ki.P,Q=ki.Q;
  for(const[n,sz,gy]of LANC){
    const p=P[n]||(P[n]=V(0,0,0)),q=Q[n]||(Q[n]=new THREE.Quaternion());
    if(!sz){p.copy(H[n]);q.setFromEuler(e0.set(...t.csip));continue;}
    p.copy(H[n]).sub(H[sz]).applyQuaternion(Q[sz]).add(P[sz]);q.copy(Q[sz]);
    if(n.startsWith("spine"))q.multiply(q0.setFromEuler(e0.set(t.ger[0]/3,t.ger[1]/3,t.ger[2]/3)));
    else if(n==="neck_01"||n==="head")q.multiply(q0.setFromEuler(e0.set(t.fej[0]/2,t.fej[1]/2,t.fej[2]/2)));
    else if(gy){const o=n.slice(-1),kar=n[0]==="u"||n[0]==="l",c=(kar?t["k"+o]:t["l"+o])[n[0]==="u"||n[0]==="t"?0:n[0]==="f"?2:1];a0.copy(H[gy]).sub(H[n]).normalize().applyQuaternion(q);b0.set(...c).normalize();q.premultiply(q0.setFromUnitVectors(a0,b0));}
  }
  /* a legalsó talp, lábujj vagy térd a földön */
  let al=1e9;for(const o of["_l","_r"])al=Math.min(al,P["foot"+o].y-H["foot"+o].y,P["ball"+o].y-H["ball"+o].y,P["calf"+o].y-.065);ki.al=al-(t.fel||0);
  return ki;
}
const matrix=(K,ki,n,m)=>m.compose(a0.copy(ki.P[n]).setY(ki.P[n].y-ki.al),ki.Q[n],b0.set(1,1,1)).multiply(MT.makeTranslation(-K.fej[n].x,-K.fej[n].y,-K.fej[n].z)),MT=new THREE.Matrix4();
/* ---------- tartások ---------- */
const all={csip:[0,0,0],ger:[.02,0,0],fej:[.03,0,0],kl:[[.24,-1,.02],[.10,-1,.24]],kr:[[-.24,-1,.02],[-.10,-1,.24]],ll:[[.10,-1,.03],[.02,-1,-.05],[.28,-.30,1]],lr:[[-.10,-1,.0],[-.02,-1,-.05],[-.28,-.30,1]]};
const val=(o)=>({...all,...o});
export const TART={all,
  csipo:val({ger:[-.03,.05,0],kl:[[.80,-.66,-.22],[-.72,-.62,.34]],kr:[[-.80,-.66,-.22],[.72,-.62,.34]],ll:[[.16,-1,.02],[.06,-1,-.04],[.35,-.30,1]],lr:[[-.13,-1,.05],[-.03,-1,-.05],[-.22,-.30,1]]}),
  terdel:val({csip:[.16,0,0],ger:[.42,.10,0],fej:[-.22,0,0],kl:[[.30,-.62,.72],[-.22,.10,1]],kr:[[-.30,-.78,.55],[.12,.16,1]],ll:[[.22,-.03,1],[.05,-1,-.03],[.12,-.30,1]],lr:[[-.16,-1,.06],[-.03,.17,-1],[-.02,-1,-.42]]}),
  hajol:val({csip:[.34,0,0],ger:[.62,-.08,0],fej:[-.45,.1,0],kl:[[.20,-.86,.62],[-.06,-.62,.78]],kr:[[-.24,-.80,.68],[.02,-.50,.86]],ll:[[.14,-1,.24],[.02,-1,-.20],[.2,-.3,1]],lr:[[-.12,-1,-.05],[-.02,-1,-.24],[-.2,-.3,1]]}),
  jelez:val({ger:[-.04,-.1,0],kr:[[-.62,.34,.55],[-.10,.95,.38]],kl:[[.30,-1,.05],[.14,-1,.30]]}),
  zaszlo:val({ger:[0,.12,0],kr:[[-.80,.12,.58],[-.40,.80,.45]],kl:[[.34,-1,-.06],[.02,-1,.30]],ll:[[.17,-1,.04],[.07,-1,-.04],[.35,-.30,1]]}),
  leeng:val({kr:[[-.34,-1,.12],[-.20,-.72,.62]],kl:[[.80,-.66,-.22],[-.72,-.62,.34]],fej:[.05,.35,0]}),
  figyel:val({kl:[[.42,-.88,.30],[-.86,-.05,.52]],kr:[[-.42,-.86,.32],[.84,.10,.55]],fej:[.06,-.3,0]})};
/* futás és járás: f = fázis, k = 1 futás, 0 járás */
export function lepes(f,k,alap){
  const lab=o=>{const s=Math.sin(o),c=Math.cos(o),h=(.10+.58*s)*(.55+.45*k),t=.16+(.55+.75*k)*Math.pow(Math.max(0,c),1.3)+.10*(1-k)*Math.max(0,-s),b=h-t,l=b*.75-.10;return[[.05,-Math.cos(h),Math.sin(h)],[0,-Math.cos(b),Math.sin(b)],[.05,-.30*Math.cos(l)+Math.sin(l),Math.cos(l)+.30*Math.sin(l)]];};
  const kar=(o,sg)=>{const h=-.12-.62*Math.sin(o)*(.4+.6*k),a=h+(.45+1.05*k);return[[sg*.22,-Math.cos(h),Math.sin(h)],[-sg*.12*k,-Math.cos(a),Math.sin(a)]];},tk=(l,sg)=>l.map((v,i)=>i===1?v:[v[0]*sg,v[1],v[2]]);
  const t={csip:[.06+.10*k,.10*Math.sin(f),0],ger:[.06+.14*k,-.26*Math.sin(f)*(.4+.6*k),0],fej:[-.10*k,.10*Math.sin(f),0],kl:kar(f,1),kr:kar(f+Math.PI,-1),ll:tk(lab(f),1),lr:tk(lab(f+Math.PI),-1),fel:.035*k*Math.abs(Math.sin(f))};
  return alap?{...t,...alap}:t;
}
const mixv=(a,b,k)=>a.map((x,i)=>x+(b[i]-x)*k);
export const kever=(a,b,k)=>k<=0?a:k>=1?b:{csip:mixv(a.csip,b.csip,k),ger:mixv(a.ger,b.ger,k),fej:mixv(a.fej,b.fej,k),fel:(a.fel||0)*(1-k)+(b.fel||0)*k,
  kl:a.kl.map((v,i)=>mixv(v,b.kl[i],k)),kr:a.kr.map((v,i)=>mixv(v,b.kr[i],k)),ll:a.ll.map((v,i)=>mixv(v,b.ll[i],k)),lr:a.lr.map((v,i)=>mixv(v,b.lr[i],k))};
/* Mozgó alak: saját csontmátrixokkal */
export function alak(n,szin){
  const K=kesz[n],cs=Array.from({length:K.n},()=>{const b=new THREE.Bone();b.matrixAutoUpdate=b.matrixWorldAutoUpdate=false;return b;}),m=new THREE.SkinnedMesh(K.g,anyag(K,szin));
  m.bindMode="detached";m.bind(new THREE.Skeleton(cs,cs.map(()=>new THREE.Matrix4())),new THREE.Matrix4());m.boundingSphere=new THREE.Sphere(V(0,1,0),1.5);m.castShadow=m.receiveShadow=true;m.name="alak-"+n;m.userData.noMerge=true;
  const ki={P:{},Q:{},al:0};m.userData.ki=ki;m.userData.K=K;m.userData.tart=t=>{megold(K,t,ki);for(const b in K.ix)if(ki.P[b])matrix(K,ki,b,cs[K.ix[b]].matrixWorld);m.userData.kez&&m.userData.kez(ki);};return m;
}
/* Álló alak kész hálóként, sokszorosításhoz */
export function allo(n,t){
  const K=kesz[n],ki=megold(K,t,{P:{},Q:{},al:0}),M=[],g=new THREE.BufferGeometry(),p=K.g.attributes.position,no=K.g.attributes.normal,si=K.g.attributes.skinIndex,sw=K.g.attributes.skinWeight,o=new Float32Array(p.count*3),q=new Float32Array(p.count*3),u=new Float32Array(p.count*2),v=V(0,0,0),w=V(0,0,0);
  for(const b in K.ix)M[K.ix[b]]=ki.P[b]?matrix(K,ki,b,new THREE.Matrix4()):new THREE.Matrix4();
  for(let i=0;i<p.count;i++){for(let k=0;k<4;k++){const s=sw.getComponent(i,k);if(!s)continue;const m=M[si.getComponent(i,k)];v.fromBufferAttribute(p,i).applyMatrix4(m);w.fromBufferAttribute(no,i).transformDirection(m);o[i*3]+=v.x*s;o[i*3+1]+=v.y*s;o[i*3+2]+=v.z*s;q[i*3]+=w.x*s;q[i*3+1]+=w.y*s;q[i*3+2]+=w.z*s;}u[i*2]=K.g.attributes.uv.getX(i);u[i*2+1]=K.g.attributes.uv.getY(i);}
  g.setAttribute("position",new THREE.BufferAttribute(o,3));g.setAttribute("normal",new THREE.BufferAttribute(q,3));g.setAttribute("uv",new THREE.BufferAttribute(u,2));g.setIndex(K.g.index);g.computeBoundingSphere();
  const h=ki.P.hand_r.clone();h.y-=ki.al;return{g,m:K.m,kez:h,irany:V(...t.kr[1]).normalize()};
}
/* ---------- zászló: rúd és lobogó vászon ---------- */
const ido={value:0},zaszM={},FORD=new THREE.Quaternion(0,1,0,0); // a vászon a testtől kifelé áll
export const alakIdo=t=>{ido.value=t;};
function zaszloAnyag(sz){return zaszM[sz]||(zaszM[sz]=(()=>{const m=new THREE.MeshStandardMaterial({color:sz,side:THREE.DoubleSide,roughness:.8,envMapIntensity:.6});m.userData.shared=true;m.onBeforeCompile=s=>{s.uniforms.uId=ido;
  s.vertexShader="uniform float uId;varying float vHj;\n"+s.vertexShader.replace("#include <begin_vertex>",`vec3 transformed=position;{float x=uv.x,f=x*7.-uId*8.5+position.y*2.;
  #ifdef USE_INSTANCING
  f+=instanceMatrix[3].x;
  #endif
  transformed.z+=sin(f)*.085*x+sin(f*1.7+1.)*.03*x;transformed.y-=x*x*.13+cos(f)*.02*x;transformed.x*=1.-.07*x;vHj=cos(f)*x;}`);
  s.fragmentShader="varying float vHj;\n"+s.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>\n diffuseColor.rgb*=.86+.24*vHj;");};m.customProgramCacheKey=()=>"alak-zaszlo";return m;})());}
let rudG=null,vaszonG=null,rudM=null;
export function zaszlo(sz){
  rudG=rudG||new THREE.CylinderGeometry(.013,.015,1.35,7).translate(0,.50,0);vaszonG=vaszonG||new THREE.PlaneGeometry(.98,.74,14,6).translate(.50,.80,0);rudM=rudM||Object.assign(new THREE.MeshStandardMaterial({color:0xd8d4c8,roughness:.5}),{userData:{shared:true}});
  const g=new THREE.Group();g.add(new THREE.Mesh(rudG,rudM),new THREE.Mesh(vaszonG,zaszloAnyag(sz)));g.children.forEach(m=>{m.castShadow=true;m.userData.noMerge=true;});return g;
}
export const zaszloReszek=sz=>{zaszlo(sz);return[[rudG,rudM],[vaszonG,zaszloAnyag(sz)]];};
/* ---------- pályabírók a pálya mentén: a kanyarok külső ívén, a háló vagy a korlát mögött, kettesével ---------- */
const all_={};
const alloK=(n,k)=>all_[n+k]||(all_[n+k]=allo(n,TART[k]));
export function birok(C,T){
  if(!hasAlak("biro"))return;const{N,segLen,curv,signedCurv,trackLen:L}=C,E=C.W/2,l=[],m1=s=>((s%L)+L)%L;let a=-1,c=0,db=0;
  for(let i=0;i<=N;i++){const k=i<N&&curv[i]>.0112;if(k){if(a<0){a=i;c=i;}if(curv[i]>curv[c])c=i;}else if(a>=0){const s=c*segLen,e=l[l.length-1];if(!e||s-e[0]>110)l.push([s,signedCurv[c]>0?1:-1]);a=-1;}}
  for(let s=330;s<L-300;s+=430)if(l.every(q=>Math.abs(q[0]-s)>170))l.push([s,(s/430&1)?1:-1]);
  for(const[s0,sg0]of l){let kesz_=0;for(const[ds,k]of[[-8,1],[10,1],[-26,1],[26,1],[-8,-1],[14,-1]]){if(kesz_)break;const s=m1(s0+ds),sg=sg0*k;if(C.alag(s)||C.tiltott(s)||T.szelv(s,sg).e.cl>.5)continue;
    const P=[[s,E+3.95],[s+1.9,E+4.15]].map(([u,o])=>{const p=C.sideSpot(m1(u),sg,o),q=C.sampleAt(m1(u));p.y=T.talaj(m1(u),sg,o);p.dy=p.y-q.pos.y-C.bankY(q.idx,sg*E);p.irany=Math.atan2(-q.side.x*sg-q.tan.x*.8,-q.side.z*sg-q.tan.z*.8);return p;});
    if(P.some(p=>Math.abs(p.dy)>1.05||!C.foglalt.every(f=>(f.x-p.x)**2+(f.z-p.z)**2>(f.r+.5)**2)))continue;kesz_=1;db++;
    const G=new THREE.Group(),z=(db%3)?0x12b24a:0xf2c40c,x=P[0];G.name="garda-biro";G.userData.noMerge=true;G.position.set(x.x,x.y,x.z);
    P.forEach((p,i)=>{if(i&&C.mobil)return;const t=i?(db%2?"figyel":"csipo"):"zaszlo",A=alloK("biro",t),b=new THREE.Mesh(A.g,A.m),g=new THREE.Group();b.castShadow=!C.mobil;b.receiveShadow=true;g.add(b);g.position.set(p.x-x.x,p.y-x.y,p.z-x.z);g.rotation.y=p.irany+(i?.35:0);
      if(!i){const f=zaszlo(z);f.position.copy(A.kez).add(new THREE.Vector3(-.02,-.02,.02));f.quaternion.setFromUnitVectors(a0.set(0,1,0),b0.set(-.40,.86,.34).normalize()).multiply(FORD);g.add(f);}G.add(g);C.foglalt.push({x:p.x,z:p.z,r:1.1});});
    G.traverse(o=>{o.userData.noMerge=true;});C.rangedAdd(G,C.mobil?130:C.low?190:280);}}
  C.stats.garda.biro=db;
}
/* ---------- légkulcs ---------- */
let kulcsG=null,kulcsM=null;
function kulcs(){
  if(!kulcsG){const l=[[new THREE.CylinderGeometry(.035,.042,.20,9).rotateX(Math.PI/2),0,.02,.07],[new THREE.CylinderGeometry(.022,.022,.09,8).rotateX(Math.PI/2),0,.02,.21],[new THREE.BoxGeometry(.035,.15,.05).rotateX(.2),0,-.07,.01]],p=[],n=[],ix=[];
    for(const[g,x,y,z]of l){g.translate(x,y,z);const o=p.length/3;p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);ix.push(...Array.from(g.index.array,i=>i+o));}
    kulcsG=new THREE.BufferGeometry();kulcsG.setAttribute("position",new THREE.Float32BufferAttribute(p,3));kulcsG.setAttribute("normal",new THREE.Float32BufferAttribute(n,3));kulcsG.setIndex(ix);kulcsM=new THREE.MeshStandardMaterial({color:0xc89a12,roughness:.35,metalness:.4});kulcsM.userData.shared=true;}
  const m=new THREE.Mesh(kulcsG,kulcsM);m.castShadow=true;m.userData.noMerge=true;return m;
}
const tomloM=new THREE.MeshStandardMaterial({color:0x0c0c0e,roughness:.45});tomloM.userData.shared=true;
/* ---------- Rajtrács ----------
   C: {autok:[{s,lat,szin}] (az első a játékosé), W, hely(s,lat)->{x,y,z,tx,tz}, mobil}; a tick(t,verseny) t-t kap: a visszaszámlálásból hátralévő idő, versenyben az eltelt */
const sima=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
export function rajtracs(C){
  const G=new THREE.Group();G.name="rajtracs";G.userData.noMerge=true;if(!hasAlak("szerelo")||!hasAlak("biro"))return null;
  const L=[],E=C.W/2,tesz=(o,s,lat,ir)=>{const h=C.hely(s,lat);o.position.set(h.x,h.y,h.z);o.rotation.y=Math.atan2(h.tx,h.tz)+ir;return o;};
  /* szerelő: munka az autónál (ds előre, dl oldalt), majd fut a pálya szélére, és ott megáll */
  const szerel=(a,ds,dl,tart,ir,cs,ke,vege,o={})=>{const m=alak("szerelo",a.szin),f0=Math.random()*6;if(o.kulcs){const k=kulcs();m.add(k);m.userData.kez=q=>{const p=q.P.hand_r;k.position.set(p.x+q.dx*.08,p.y-q.al+q.dy*.08,p.z+q.dz*.08);k.quaternion.setFromUnitVectors(a0.set(0,0,1),b0.set(q.dx,q.dy,q.dz));};}G.add(m);
    const sg=cs,l0=a.lat+dl,l1=sg*(E+(o.ki||.95)),s0=a.s+ds,s1=s0+(o.elore||1.4),ut=Math.hypot(l1-l0,s1-s0),irf=Math.atan2(-(l1-l0),s1-s0);  // oldalt +lat a menetirány jobbja = a karakter -x-e
    L.push((t,v)=>{const T=v?3.6+t:3.6-t,k=(T-ke)/(ut/3.4);let tt,s=s0,l=l0,i=ir;const ido2=v?t:0;
      if(k<=0){const w=Math.sin((T+f0)*7)*.02,al=tart===TART.terdel?{...tart,kr:[tart.kr[0],[tart.kr[1][0],tart.kr[1][1]+w*2,1]],ger:[tart.ger[0]+w,tart.ger[1],0]}:{...tart,ger:[tart.ger[0]+w,tart.ger[1]+w,0]};tt=kever(al,lepes(f0,1),sima(-.28,0,k));i=ir+(kul(irf,ir))*sima(-.30,0,k);}
      else if(k<1){s=s0+(s1-s0)*k;l=l0+(l1-l0)*k;tt=lepes(f0+k*ut/3.4*8.6,1);i=irf;}
      else{const u=(k-1)*ut/3.4;s=s1;l=l1;const vi=sg*Math.PI/2;i=irf+kul(vi+(o.nez||0),irf)*sima(0,.45,u);tt=kever(lepes(f0+ut/3.4*8.6,1),vege,sima(0,.4,u));if(vege===TART.jelez){const w=Math.sin(ido2*9)*.12;tt={...tt,kr:[tt.kr[0],[tt.kr[1][0]+w,tt.kr[1][1],tt.kr[1][2]]]};}}
      const ki=m.userData.ki;b0.set(...tt.kr[1]).normalize();ki.dx=b0.x;ki.dy=b0.y;ki.dz=b0.z;m.userData.tart(tt);tesz(m,s,l,i);});return m;};
  const kul=(a,b)=>{let d=a-b;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return d;};
  /* zászlós pályabíró: arccal a mezőny felé, a zászlót lengeti */
  const biro=(s,sg,sz,o={})=>{const m=alak("biro"),z=zaszlo(sz),f0=Math.random()*6;m.add(z);G.add(m);m.userData.kez=q=>{const p=q.P.hand_r;z.position.set(p.x+q.zx*.06,p.y-q.al+q.zy*.06-.02,p.z+q.zz*.06);z.quaternion.setFromUnitVectors(a0.set(0,1,0),b0.set(q.zx,q.zy,q.zz)).multiply(FORD);};
    let fr=0;L.push((t,v)=>{const T=(v?3.6+t:3.6-t)+f0,w=Math.sin(T*(v?5.2:3.4))*(v?.34:.16),ki=m.userData.ki,tt={...TART.zaszlo,kr:[[-.80+w*.3,.12+w*.35,.58],[-.40-w*1.1,.80,.45-w*.2]],ger:[0,.12+w*.12,0]};b0.set(-.34-w*1.5,.86,.42).normalize();ki.zx=b0.x;ki.zy=b0.y;ki.zz=b0.z;
      if(o.ritka&&fr++%2)return;m.userData.tart(tt);tesz(m,s,sg*(E+(o.ki||1.25)),Math.PI-sg*.55);});return m;};
  const gep=(n,s,lat,ir)=>{if(!hasModel("g_"+n))return null;const g=modelMesh("g_"+n,[{x:0,y:0,z:0}]);g.traverse(m=>{m.frustumCulled=false;});tesz(g,s,lat,ir);G.add(g);return g;};
  const[p,...t]=C.autok,kuls=a=>a.lat>=0?1:-1,db=C.mobil?2:C.low?4:7;
  if(p){const k=kuls(p),s=p.s;
    const m1=szerel(p,1.35,k*1.60,TART.terdel,k*Math.PI/2,k,.75,TART.jelez,{kulcs:1,ki:.75});                       // külső első kerék
    szerel(p,1.05,-k*1.60,TART.hajol,-k*Math.PI/2,-k,.55,TART.csipo,{ki:1.0,elore:2.6});
    if(!C.mobil)szerel(p,2.75,k*.25,TART.hajol,Math.PI,k,.35,TART.all,{ki:1.3,elore:1.9});
    /* kerékkocsit toló szerelő a külső szélen */
    const m=alak("szerelo",p.szin),kocsi=gep("kerekkocsi",s+7,k*(E-.1),0);G.add(m);L.push((q,v)=>{const T=v?3.6+q:3.6-q,u=Math.min(T,4.2),x=s+6+u*1.05,l=k*(E-.45+.44*u),jar=T<4.2,f=u*5.4,ir=-k*.40;m.userData.ki.dx=0;
      m.userData.tart(jar?lepes(f,.12,{ger:[.30,0,0],csip:[.16,0,0],fej:[-.2,0,0],kl:[[.12,-.78,.62],[.02,-.10,1]],kr:[[-.12,-.78,.62],[-.02,-.10,1]]}):TART.csipo);tesz(m,x,l,jar?ir:Math.PI/2*k);if(kocsi)tesz(kocsi,x+.96,l+k*.40,ir);});
    /* kompresszor, és a földön kanyargó tömlő; a szerelő magával húzza a pálya szélére */
    const gs=s+3.4,gl=k*(E+1.75),P=[],o0=C.hely(s+2,k*(E-.5));gep("generator",gs,gl,k>0?-1.2:1.2);
    for(let i=0;i<=26;i++){const u=i/26,a=s+1.5+(gs-.3-s-1.5)*u+Math.sin(u*9.5)*.55*Math.sin(u*Math.PI),b=p.lat+k*1.95+(gl-k*.5-p.lat-k*1.95)*u+Math.cos(u*12)*.32*Math.sin(u*Math.PI),h=C.hely(a,b);P.push(new THREE.Vector3(h.x-o0.x,h.y-o0.y+.022,h.z-o0.z));}
    const cso=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P),70,.017,5),tomloM);cso.receiveShadow=true;cso.userData.noMerge=cso.userData.sajat=true;G.add(cso);
    L.push((q,v)=>{const T=v?3.6+q:3.6-q,u=sima(.75,2.0,T)*(E+.4-Math.abs(p.lat)-1.6),h=C.hely(s+2,k*(E-.5+u));cso.position.set(h.x,h.y,h.z);});
    /* zászlós pályabírók a korlátnál */
    const zo=0x12b24a,sa=0xf2c40c;biro(s+12.4,k,sa,{ki:1.2});biro(s+18.4,-k,zo,{ki:1.1});if(!C.mobil){biro(s+27,-k,sa,{ritka:1,ki:1.2});biro(s+31,k,zo,{ritka:1,ki:1.3});biro(s+50,k,sa,{ritka:1});biro(s+53,-k,zo,{ritka:1});}
    gep("gumioszlop",s+16.8,k*(E+1.45),0);gep("gumioszlop",s+12.6,-k*(E+1.2),1);if(!C.mobil){gep("gumioszlop",s+17.8,k*(E+1.5),2);gep("generator",s+22,k*(E+1.3),-.4);gep("generator",s+14.5,-k*(E+1.1),.5);}}
  G.userData.tick=(t,v)=>{for(const f of L)f(t,v);};G.userData.db=L.length;return G;
}
/* a csontképek és a gépek példányai a rajtrácshoz tartoznak; a közös hálót és anyagot nem dobjuk el */
export function rajtracsVege(G){G.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.dispose();else if(o.isInstancedMesh)o.dispose();else if(o.userData.sajat)o.geometry.dispose();});G.removeFromParent();}
