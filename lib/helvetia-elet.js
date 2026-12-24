/* Helvetia élete: hegyi vasút kőviadukttal, siklóernyősök, virágos kaszálók, havasi kürtösök, sárga túratáblák, platánsor a rakparton.
   A vasutTerv() a domborzat előtt fut (sík pályatestet kér), az elet() a berendezés után. */
import * as THREE from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {HS} from "./helvetia-palya.js";
import {huzott} from "./garda.js";
import {sm,sav,fbm,tart,kep,U} from "./garda-kozos.js";
import {DU} from "./dolomiti-kozos.js";
export const ELET_MODELLEK=["h_vonat_m","h_vonat_k","h_kurtos","platan_a","platan_a_lod1","platan_b","platan_b_lod1"];
/* [kezdet, vég, oldal, távolság a tengelytől, viadukt eleje, vége, magassága, sebesség] — az úttal párhuzamos keskeny nyomköz */
const VONAL=[[3815,5545,-1,31,4420,4860,6.4,15],[6905,8040,1,31,7290,7560,5.6,13]];
const mag=(v,s)=>1.15+v[6]*sav(s,v[4],v[5],75);
const pont=(C,v,s)=>{const m=C.sampleAt(s);return{x:m.pos.x+m.side.x*v[2]*v[3],y:m.pos.y+C.bankY(m.idx,v[2]*7)+mag(v,s),z:m.pos.z+m.side.z*v[2]*v[3]};};
export function vasutTerv(C,T){
  /* az út és a sín között ritkább az erdő, hogy a vonat látszódjon */
  const kz=new Set();for(const v of VONAL)for(let s=v[0];s<=v[1];s+=5)for(const o of[12,18,24]){const p=C.sideSpot(s,v[2],o);kz.add(Math.floor(p.x/8)+","+Math.floor(p.z/8));}T.sinnel=(x,z)=>kz.has(Math.floor(x/8)+","+Math.floor(z/8));
  for(const v of VONAL)for(let s=v[0]-12;s<=v[1]+12;s+=7){const p=pont(C,v,s),y=p.y-mag(v,s);T.foglalt.push({x:p.x,z:p.z,r:5.5});T.sik.push([p.x,p.z,4.5,y-.1,8]);}
  /* kürtösök helye: rajt, Brünig, Lungern, luzerni rakpart */
  T.kurt=[];for(const[s,sg,n]of[[HS.rajt+200,-1,3],[HS.brunig+62,-1,3],[HS.lungern-44,1,2],[HS.iseltwald+92,-1,3]])for(let i=0;i<n;i++){const p=C.sideSpot(s+i*2.3,sg,C.W/2+8.4);T.foglalt.push({x:p.x,z:p.z,r:1.9});T.sik.push([p.x,p.z,3,C.sampleAt(s).pos.y-.05,4]);T.kurt.push({s:s+i*2.3,sg,x:p.x,z:p.z,rot:p.rot});}}
const A={},any=(k,f)=>A[k]||(A[k]=tart(f()));
const acel=()=>any("ac",()=>new THREE.MeshStandardMaterial({color:0x8d8780,roughness:.36,metalness:.7,side:THREE.DoubleSide})),vas=()=>any("va",()=>new THREE.MeshStandardMaterial({color:0x59605f,roughness:.6,metalness:.4})),
 zuzalek=()=>any("zu",()=>new THREE.MeshStandardMaterial({map:kep("gravel"),color:0xa89f94,roughness:1,side:THREE.DoubleSide})),koves=()=>any("ko",()=>new THREE.MeshStandardMaterial({map:kep("kofal"),normalMap:kep("kofal-n",false),color:0xd9d2c4,roughness:.95,side:THREE.DoubleSide})),
 rez=()=>any("re",()=>new THREE.MeshStandardMaterial({map:kep("gravel"),color:0x8d9a63,roughness:1,side:THREE.DoubleSide}));
function sok(C,g,m,l,tv,nev,arny){const D=new THREE.Object3D();C.putCells(l,q=>{const o=new THREE.InstancedMesh(g,m,q.length);q.forEach((p,i)=>{D.position.set(p.x,p.y,p.z);D.rotation.set(0,p.rot||0,0);D.scale.set(p.sx||1,p.sy||1,p.sz||1);D.updateMatrix();o.setMatrixAt(i,D.matrix);});o.name=nev;o.castShadow=!!arny&&!C.low;o.receiveShadow=true;o.userData.noMerge=true;o.computeBoundingSphere();return o;},tv);}
/* viaduktív: 9,8 m-es falmező félköríves nyílással; a teteje y=0 */
const ivmezo=h=>{const s=new THREE.Shape([[-4.9,-h],[-3.7,-h],[-3.7,-4.6]].map(q=>new THREE.Vector2(...q)));s.absarc(0,-4.6,3.7,Math.PI,0,true);for(const q of[[3.7,-h],[4.9,-h],[4.9,-.05],[-4.9,-.05]])s.lineTo(...q);const g=new THREE.ExtrudeGeometry(s,{depth:3.6,bevelEnabled:false,curveSegments:9});g.translate(0,0,-1.8);const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*.3,u.getY(i)*.3);const p=new THREE.BoxGeometry(9.9,.34,4.5);p.translate(0,-.05,0);const l=[g,p.toNonIndexed()];const k=mergeGeometries(l);k.computeVertexNormals();return k;};
function vasut(C,T){
  const low=C.low,talp=[],oszlop=[],iv=[];
  for(const v of VONAL){const[a,b,sg,o,va,vb]=v,h=s=>mag(v,s),hid=s=>s>va-46&&s<vb+46;
    for(let s=a;s<b;s+=78){const e=Math.min(b,s+78);
      huzott(C,s,e,sg,q=>[[o-1.7,h(q)-.42],[o-1.2,h(q)],[o+1.2,h(q)],[o+1.7,h(q)-.42]],zuzalek(),{name:"helvetia-vasut",tav:low?500:1100,lep:4.875,uv:.4});
      for(const k of[-.5,.5])huzott(C,s,e,sg,q=>[[o+k-.035,h(q)-.02],[o+k-.035,h(q)+.17],[o+k+.035,h(q)+.17],[o+k+.035,h(q)-.02]],acel(),{name:"helvetia-sin",tav:low?200:420,lep:4.875});}
    /* töltés a viadukton kívül */
    for(const[s0,s1]of[[a,va-46],[vb+46,b]])for(let s=s0;s<s1;s+=78){const e=Math.min(s1,s+78);for(const k of[-1,1])huzott(C,s,e,sg,q=>{const l=[[o+k*1.65,h(q)-.40],[o+k*(2.6+h(q)*1.5),-.5]];return k>0?l:l.reverse();},rez(),{name:"helvetia-toltes",tav:900,lep:4.875,uv:.3});}
    for(let s=a+.4;s<b;s+=low?1.3:.65){const p=pont(C,v,s),m=C.sampleAt(s);talp.push({x:p.x,y:p.y+.02,z:p.z,rot:Math.atan2(m.tan.x,m.tan.z)});}
    for(let s=va-41;s<vb+42;s+=9.75*o/(o)){const p=pont(C,v,s),q=pont(C,v,s+9.75),D=Math.hypot(q.x-p.x,q.z-p.z);iv.push({x:(p.x+q.x)/2,y:(p.y+q.y)/2-.40,z:(p.z+q.z)/2,rot:Math.atan2(-(q.z-p.z),q.x-p.x),sx:D/9.8});}
    /* felsővezeték */
    const H=[];for(let s=a+6;s<b;s+=39){const p=pont(C,v,s),m=C.sampleAt(s);oszlop.push({x:p.x+m.side.x*sg*2.0,y:p.y-.5,z:p.z+m.side.z*sg*2.0,rot:Math.atan2(-m.side.x*sg,-m.side.z*sg)});if(s+39<b){const q=pont(C,v,s+39);for(let i=0;i<4;i++)for(const f of[i/4,(i+1)/4]){const g=pont(C,v,s+39*f);H.push(g.x,g.y+5.32,g.z);}for(let i=0;i<4;i++)for(const f of[i/4,(i+1)/4]){const g=pont(C,v,s+39*f);H.push(g.x,g.y+6.2-Math.sin(Math.PI*f)*.62,g.z);}}}
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(H,3));const l=new THREE.LineSegments(g,any("fv",()=>new THREE.LineBasicMaterial({color:0x2b2f31})));l.name="helvetia-felsovezetek";l.userData.noMerge=true;C.rangedAdd(l,420);
    /* a szerelvény: motorkocsi, három kocsi, motorkocsi; a végeken megáll, majd visszaindul */
    if(C.hasModel("h_vonat_m")&&C.hasModel("h_vonat_k")){const K=17.75,n=low?3:5,cs=[];for(let i=0;i<n;i++){const G=new THREE.Group();G.name="helvetia-vonat-uj-";G.userData.noMerge=true;G.add(C.modelMesh(i&&i<n-1?"h_vonat_k":"h_vonat_m",[{x:0,y:0,z:0,rot:i===n-1?Math.PI:0}],{shadow:!low}));G.traverse(q=>{q.frustumCulled=false;});C.G.add(G);cs.push(G);}
      const fel=n*K/2,s0=a+fel+3,s1=b-fel-3,UT=(s1-s0)/v[7],ALL=9,P=2*(UT+ALL),lag=q=>{/* lágy indulás és fékezés */const e=.10;return q<e?q*q/(2*e*(1-e)):q>1-e?1-(1-q)*(1-q)/(2*e*(1-e)):(q-e/2)/(1-e);};
      C.anims.push(t=>{let q=((t+v[0]*.013)%P+P)%P,c;if(q<UT)c=s0+(s1-s0)*lag(q/UT);else if(q<UT+ALL)c=s1;else if(q<2*UT+ALL)c=s1-(s1-s0)*lag((q-UT-ALL)/UT);else c=s0;
        cs.forEach((G,i)=>{const s=c+(fel-K/2)-i*K,e=pont(C,v,s+5.4),f=pont(C,v,s-5.4),dx=e.x-f.x,dz=e.z-f.z,D=Math.hypot(dx,dz);G.position.set((e.x+f.x)/2,(e.y+f.y)/2+.17,(e.z+f.z)/2);G.rotation.set(-Math.atan2(e.y-f.y,D),Math.atan2(dx,dz),0,"YXZ");});});}
  }
  const t=new THREE.BoxGeometry(1.75,.16,.24);sok(C,t,any("ta",()=>new THREE.MeshStandardMaterial({color:0x5b4b3d,roughness:.95})),talp,low?110:190,"helvetia-talpfa");
  sok(C,ivmezo(12),koves(),iv,1800,"helvetia-viadukt",1);
  {const o=[],b=(x,y,z,a,c,d)=>{const g=new THREE.BoxGeometry(a,c,d);g.translate(x,y,z);o.push(g);};b(0,3.4,0,.20,6.8,.20);b(0,6.35,1.1,.07,.07,2.3);b(0,5.75,1.0,.05,.05,2.1);sok(C,mergeGeometries(o),vas(),oszlop,low?420:800,"helvetia-vezetekoszlop",1);}
  C.stats.dolomiti.vasut=[talp.length,iv.length];
}
/* ---------- siklóernyősök a völgyek fölött ---------- */
function ernyok(C,T){
  const r=C.rng(0x5e11),l=[];for(const[s,sg,o,y,n]of[[HS.staubbach-360,-1,95,95,4],[HS.lauter+260,1,120,120,3],[HS.interlaken+420,1,210,105,5],[HS.lungern-60,1,170,110,3],[HS.rajt+300,-1,190,120,3]])for(let i=0;i<n;i++){const p=C.sideSpot(s+(r()-.5)*260,sg,o+(r()-.5)*90);l.push({x:p.x,y:Math.max(C.sampleAt(s).pos.y,T.fold(p.x,p.z))+y*(.55+r()*.9),z:p.z,R:26+r()*44,w:(r()<.5?-1:1)*(.10+r()*.08),f:r()*6.28,h:r()*6});}
  const g=new THREE.PlaneGeometry(9.4,2.5,14,3);{const p=g.attributes.position,c=[];for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),a=x/9.4*2.35,f=1-.30*Math.pow(Math.abs(x)/4.7,2.6);p.setXYZ(i,Math.sin(a)*4.6,6.1+Math.cos(a)*2.6-2.6+.22*Math.sin((y/2.5+.5)*Math.PI),y*f);const k=Math.abs(x)<1.6?1:.42+.58*(Math.floor((x+9)/1.34)%2);c.push(k,k,k);}g.setAttribute("color",new THREE.Float32BufferAttribute(c,3));}
  const z=q=>{const n=q.index?q.toNonIndexed():q,c=new Float32Array(n.attributes.position.count*3).fill(.10);n.setAttribute("color",new THREE.BufferAttribute(c,3));return n;},re=[g.toNonIndexed()];for(const x of[-3.6,-1.7,1.7,3.6])for(const q of[-.7,.7]){const a=new THREE.Vector3(Math.sign(x)*.25,1.2,0),b=new THREE.Vector3(x,5.95+.25*(3.6-Math.abs(x)),q),d=b.clone().sub(a),c=new THREE.CylinderGeometry(.014,.014,d.length(),3);c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize()));c.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);re.push(z(c));}
  {const c=new THREE.CapsuleGeometry(.24,.62,3,8);c.translate(0,.72,0);re.push(z(c));const b=new THREE.CapsuleGeometry(.15,.85,3,6);b.rotateX(Math.PI/2);b.translate(0,.36,.55);re.push(z(b));const f=new THREE.SphereGeometry(.17,8,6);f.translate(0,1.36,.02);re.push(z(f));}
  for(const q of re)q.computeVertexNormals();const m=new THREE.InstancedMesh(mergeGeometries(re),any("er",()=>new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7,side:THREE.DoubleSide,emissive:0x111111})),l.length),D=new THREE.Object3D(),SZ=[0xe02420,0xf2b705,0x1b6fd0,0xf4f2ec,0xe8641c,0x2a9d58,0xc21f6b];l.forEach((_,i)=>m.setColorAt(i,new THREE.Color(SZ[i%7])));m.name="helvetia-siklo-uj-";m.frustumCulled=false;m.userData.noMerge=true;C.G.add(m);
  C.anims.push(t=>{m.visible=U.uKod.value<.9&&U.uEj.value<.5;if(!m.visible)return;l.forEach((q,i)=>{const a=q.f+t*q.w;D.position.set(q.x+Math.cos(a)*q.R,q.y+Math.sin(t*.13+q.h)*7,q.z+Math.sin(a)*q.R);D.rotation.set(0,Math.atan2(-Math.sin(a)*q.w,Math.cos(a)*q.w),-Math.sign(q.w)*.30,"YXZ");D.updateMatrix();m.setMatrixAt(i,D.matrix);});m.instanceMatrix.needsUpdate=true;});
}
/* ---------- virágos rét: pitypang, margaréta, harangvirág, vörös lóhere foltokban ---------- */
function viragok(C,T){
  const r=C.rng(0xb1a6),E=C.W/2,cel=new Map(),SZ=[[.92,.66,.03],[.92,.66,.03],[.90,.90,.84],[.36,.27,.78],[.74,.20,.42]];let db=0;
  for(let k=0;k<(C.mobil?24000:C.low?60000:190000);k++){const s=1300+r()*(HS.musegg-1500),sg=r()<.5?-1:1,o=E+3.1+Math.pow(r(),1.6)*42,q=C.sideSpot(s,sg,o),n=fbm(q.x*.035+3,q.z*.035);if(r()>sm(.32,.56,n)||!T.szabad(q.x,q.z,.3)||T.erdo(q.x,q.z)>.45||T.tomeg(q.x,q.z)>1.5||T.ut(q.x,q.z)[0]<E+2.9)continue;
    const f=fbm(q.x*.012+20,q.z*.012),c=SZ[r()<.72?(f<.42?0:f<.55?2:f<.66?3:4):Math.floor(r()*5)],e=.75+r()*.4,i=Math.floor(q.x/80)+","+Math.floor(q.z/80);if(!cel.has(i))cel.set(i,[[],[]]);const l=cel.get(i);l[0].push(q.x,T.talaj(s,sg,o)+.10+r()*.20,q.z);l[1].push(c[0]*e,c[1]*e,c[2]*e);db++;}
  const m=any("vi",()=>{const c=document.createElement("canvas");c.width=c.height=32;const x=c.getContext("2d");x.fillStyle="#fff";for(let i=0;i<6;i++){const a=i*1.047;x.beginPath();x.arc(16+Math.cos(a)*7,16+Math.sin(a)*7,6,0,7);x.fill();}x.beginPath();x.arc(16,16,7,0,7);x.fill();return new THREE.PointsMaterial({size:.17,map:new THREE.CanvasTexture(c),alphaTest:.5,vertexColors:true});});
  for(const[p,c]of cel.values()){const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("color",new THREE.Float32BufferAttribute(c,3));g.computeBoundingSphere();const o=new THREE.Points(g,m);o.name="helvetia-virag";o.userData.noMerge=true;C.rangedAdd(o,C.low?70:120);}
  C.anims.push(()=>m.color.setScalar(.95*(1-.93*U.uEj.value)*(1-.62*DU.uAlk.value)*(1-.35*U.uKod.value)));C.stats.dolomiti.virag=db;
}
/* ---------- sárga túratáblák a falvakban ---------- */
function turatablak(C,T){
  const N=[["Kleine Scheidegg","3 h 10"],["Bachalpsee","2 h 45"],["Trümmelbachfälle","50 min"],["Mürren","2 h 30"],["Giessbachfälle","1 h 20"],["Brünigpass","1 h 45"],["Kaiserstuhl","1 h 05"],["Bürgenstock","2 h 15"]],W=512,H=96,c=document.createElement("canvas");c.width=W;c.height=H*8;const x=c.getContext("2d");
  N.forEach(([a,b],i)=>{const y=i*H;x.fillStyle="#f6c500";x.fillRect(0,y,W,H);x.fillStyle="#fff";x.fillRect(0,y,54,H);x.fillStyle="#c8101c";x.fillRect(0,y+32,54,32);x.fillStyle="#14120c";x.font="700 40px Arial,sans-serif";x.fillText(a,68,y+44,W-150);x.font="600 32px Arial,sans-serif";x.fillText(b,68,y+82);});
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const m=any("tt",()=>new THREE.MeshStandardMaterial({map:t,roughness:.6,side:THREE.DoubleSide})),E=C.W/2;
  const nyil=(k,y,d)=>{const s=new THREE.Shape([[0,0],[1.05,0],[1.25,.14],[1.05,.28],[0,.28]].map(q=>new THREE.Vector2(...q))),g=new THREE.ShapeGeometry(s),u=g.attributes.uv,p=g.attributes.position;for(let i=0;i<u.count;i++)u.setXY(i,p.getX(i)/1.25,1-(k+1-p.getY(i)/.28)/8);const h=g.clone();if(d<0){g.translate(-1.25,0,0);g.scale(1,1,1);const q=g.attributes.position;for(let i=0;i<q.count;i++)q.setX(i,-1.25-q.getX(i)-.0);for(let i=0;i<u.count;i++)u.setX(i,1-u.getX(i));}(d<0?g:h).translate(d*.05,y,.05);return d<0?g:h;};
  [[HS.rajt+212,1,0,1],[HS.rajt-290,-1,1,0],[HS.staubbach-120,1,2,3],[HS.lauter+90,-1,3,2],[HS.iseltwald-150,-1,4,5],[HS.brunig-24,-1,5,6],[HS.lungern+18,1,6,5],[HS.burgenstock-30,-1,7,6]].forEach(([s,sg,a,b])=>{const p=C.sideSpot(s,sg,E+4.1),y=T.talaj(s,sg,E+4.1),G=new THREE.Group(),r=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,2.9,8).translate(0,1.3,0),vas());r.userData.noMerge=true;G.add(r);const q=new THREE.Mesh(mergeGeometries([nyil(a,2.32,1),nyil(b,1.98,-1),nyil((a+3)%8,1.64,1)]),m);q.userData.noMerge=true;G.add(q);G.position.set(p.x,y,p.z);const f=C.sampleAt(s).tan;G.rotation.y=Math.atan2(-f.x,-f.z)+sg*.35;G.name="helvetia-turatabla";G.userData.noMerge=true;G.scale.setScalar(1.25);C.rangedAdd(G,240);});
}
export async function elet(C,T){
  vasut(C,T);await C.szunet();if(!C.el())return;ernyok(C,T);viragok(C,T);turatablak(C,T);
  if(C.hasModel("h_kurtos"))C.putCells(T.kurt.map(k=>({x:k.x,y:T.talaj(k.s,k.sg,C.W/2+8.4),z:k.z,rot:k.rot,s:1.04})),q=>C.modelMesh("h_kurtos",q,{shadow:!C.low}),320);
  /* platánsor a luzerni rakparton */
  {const l=[[],[]];for(let s=HS.kapell+30,i=0;s<HS.hossz+170;s+=17,i++)for(const sg of[-1,1])if(T.part(T.s2(s),sg)){const p=C.sideSpot(T.s2(s+8.5),sg,C.W/2+5.6);l[i%2].push({x:p.x,y:C.sampleAt(T.s2(s+8.5)).pos.y+.1,z:p.z,rot:i*2.1,s:.62+(i*7%5)*.03});}["platan_a","platan_b"].forEach((n,i)=>{if(l[i].length&&C.hasModel(n))C.putCells(l[i],q=>C.modelMesh(n,q,{kozel:C.low?1:3,tav:42,shadow:!C.low}),700);});}
}
