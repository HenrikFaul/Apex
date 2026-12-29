/* Garda berendezése: növényzet, falvak, citromkertek, kikötő, kilátóterasz, vár, célkapu, közönség, táblák. A modellek: scripts/props/garda_modellek.py */
import * as THREE from "three";
import {SZ,rajtTav} from "./garda-palya.js";
import {ALAGUTAK,jelol} from "./garda-galeria.js";
import {huzott} from "./garda.js";
import {patakHazak,patakNoveny,parton,hidon,nyilt} from "./garda-patak.js";
import {epitHalo} from "./garda-halo.js";
import {citromkert} from "./garda-kert.js";
import {birok} from "./alakok.js";
import {buildStand,crowdMesh} from "./props.js";
import {kep,sm,sav,zaj,fbm,tart,tajAnyag,U} from "./garda-kozos.js";

const nev=["villa_a","villa_b","villa_c","villa_d","villa_e","templom","var","kohid","malom","riva","jacht","terrazza","molo","kapu","tabla_nyil","villa_a_lod1","villa_b_lod1","villa_c_lod1","villa_d_lod1","villa_e_lod1","villa_f","villa_f_lod1","villa_g","villa_g_lod1","olajfa","olajfa_lod1","citromfa","citromfa_lod1"].map(n=>"g_"+n);
export const GARDA_MODELLEK=[...nev,"zaszlo_toll_lod1","zaszlo_toll","kordon_lod1","kordon","korlat_lod1","korlat"];
/* a házak vakolata házanként más színű: a sütött kép vakolatszínét (szín, ereszmagasság) cseréli, a kő, a zsalu és a tető marad */
const VAKOLAT={villa_a:[.80,.52,.22,7.1],villa_b:[.72,.30,.19,10.3],villa_d:[.76,.66,.50,12.2],villa_e:[.78,.62,.42,11.6]};
function vakolat(m,a){
  if(m.userData.vakolat)return;m.userData.vakolat=1;const elobb=m.onBeforeCompile;
  m.onBeforeCompile=s=>{elobb(s);s.uniforms.uVa={value:new THREE.Vector4(...a)};
    s.vertexShader="varying vec3 vVs;varying float vVy;\n"+s.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
 vVy=position.y;vVs=vec3(1.);
 #ifdef USE_INSTANCING
 {float h=fract(sin(dot(floor(instanceMatrix[3].xz*2.),vec2(12.9898,78.233)))*43758.5453)*9.;
 vVs=h<1.?vec3(.80,.52,.22):h<2.?vec3(.72,.33,.21):h<3.?vec3(.82,.73,.54):h<4.?vec3(.84,.64,.30):h<5.?vec3(.74,.47,.37):h<6.?vec3(.60,.27,.13):h<7.?vec3(.52,.55,.38):h<8.?vec3(.83,.79,.70):vec3(.66,.52,.36);}
 #endif`);
    s.fragmentShader="varying vec3 vVs;varying float vVy;uniform vec4 uVa;\n"+s.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
 {vec3 L=vec3(.3,.6,.1),c=diffuseColor.rgb;float l=dot(c,L),b=dot(uVa.rgb,L);float k=smoothstep(.17,.07,distance(c/max(l,.01),uVa.rgb/b))*step(vVy,uVa.w)*smoothstep(.02,.08,l);
 diffuseColor.rgb=mix(c,vVs*l/b,k);}`);};
  m.customProgramCacheKey=()=>"gardavakolat";m.needsUpdate=true;
}
export async function berendez(C,T){
  const {samples:P,W,sampleAt,sideSpot,rng,modelMesh,putCells,rangedAdd,G,low,N,segLen,trackLen:L}=C,E=W/2,r=rng(0x6a2da),H=T.H,ut=T.ut,foglalt=[];
  const szabad=(x,z,R)=>ut(x,z)[0]>E+3.4+R&&!T.vizben(x,z,R*.5)&&foglalt.every(q=>(q.x-x)**2+(q.z-z)**2>(q.r+R)**2);
  const alag=s=>ALAGUTAK.some(a=>s>a.s0-8&&s<a.s1+8);
  const tegy=(n,l,tav,o,cella)=>{if(l.length&&C.hasModel("g_"+n))putCells(l,q=>{const g=modelMesh("g_"+n,q,o);if(VAKOLAT[n])g.children.forEach(k=>vakolat(k.material,VAKOLAT[n]));return g;},tav,cella);};
  const hely=(s,sg,off,R)=>{const p=sideSpot(s,sg,off);p.y=T.talaj(s,sg,off);return p;};

  T.ablakok();C.stats.garda.ablak=[1,-1].map(q=>Math.round(T.ablak[q].reduce((a,b)=>a+b,0)*segLen));C.hely=hely;C.foglalt=foglalt;C.szabad=szabad;C.r=r;C.tegy=tegy;C.alag=alag;C.olajsor=[];patakHazak(C,T);C.nep=[];celter(C,T);epuletek(C,T);kikoto(C,T);utmenti(C,T);epitHalo(C,T);C.tiltott=s=>hidon(s)||nyilt(s);birok(C,T);vizeses(C,T);await C.szunet();if(!C.el())return;
  /* ---------- Fák: ciprus, olajfa, mediterrán lombos, bozót ---------- */
  const fak=[],olaj=C.olajsor;
  const fa=(x,z,v,k=1,c,y)=>{const h=C.TREE_H[v]*k*(.75+r()*.5),q=.8+r()*.35;if(T.takar(x,z,(y??H(x,z))+h)&&(v!==11||r()>.14))return;fak.push({x,y:(y??H(x,z))-.35,z,v,h,w:h*C.TREE_ASPECT[v],c:c||[q,q,q*.95]});};
  const db=low?.8:1.5;
  for(const p of C.palmak)fa(p.x,p.z,r()<.75?8:9,.62+r()*.15,[1,1,.9],p.y);
  for(let k=0;k<26000*db*L/19500;k++){const s=r()*L,sg=r()<.5?-1:1,o=E+4.5+Math.pow(r(),1.7)*190,m=sampleAt(s),x=m.pos.x+m.side.x*sg*o,z=m.pos.z+m.side.z*sg*o,d=T.szaraz(x,z);
    if(d<6||!szabad(x,z,2.6))continue;if(o<25&&(T.szelv(s,sg).e.cl>.5||alag(s)))continue;const y=o<25?T.talaj(s,sg,o):T.Hr(x,z),e=2.5,mx=Math.abs(H(x+e,z)-y),mz=Math.abs(H(x,z+e)-y);if(Math.max(mx,mz)>e*1.25||y<1||T.kilat(x,z))continue;
    const n=fbm(x*.013,z*.013),f=sav(s,SZ.porto+40,SZ.fv+60,80),t=s>SZ.pieve&&s<SZ.vesio,u=r(),er=T.A.erdo(x,z);
    /* ahol a térkép szerint erdő áll: tölgyes-gyertyános lombos elegy fenyőkkel; máshol ligetes kert és rét */
    if(f>.5||er>.45+r()*.25){if(f>.5&&n<.42&&u<.5)continue;fa(x,z,u<.30?7:u<.62?13:u<.84?5:u<.95?17:3,u<.30?1.1:.62+r()*.2,f>.5?[.62,.72,.55]:[1.0+r()*.35,1.15+r()*.3,.78],y);continue;}
    if(n<.40&&u<.72||r()<.45)continue;
    if(u<.17)fa(x,z,11,.72+r()*.35,[.85,.95,.8],y);else if(u<.42&&(t||s>SZ.vesio||s<SZ.reamol)){if(!T.takar(x,z,y+4.4))olaj.push({x,y:y-.2,z,rot:r()*6.28,s:.8+r()*.5});}
    else if(u<.62)fa(x,z,7,.9,[.8,.85,.6],y);else if(u<.72)fa(x,z,12,.8,0,y);else if(u<.86)fa(x,z,13,.6,[.8,.85,.65],y);else fa(x,z,17,.55,[.85,.9,.7],y);}
  /* ciprussor a lejtőn és a partszakaszon */
  for(let s=SZ.vesio+300;s<SZ.part;s+=9.5){const b=Math.sin(s*.0068)+Math.sin(s*.0031+2);if(b<.35)continue;const p=hely(s,b>1.1?-1:1,E+7.2,1);if(szabad(p.x,p.z,.7))fa(p.x,p.z,11,.8+r()*.2,[.85,.95,.8],p.y);}
  /* sziklafalak: bokrok a párkányokon, leomlott kövek a fal tövében */
  const kovek=[[],[]];
  for(let k=0;k<5200*db*L/19500;k++){const s=r()*L,sg=r()<.5?-1:1,e=T.oldal(s,sg);if(e.cl<.5)continue;const v=T.szelv(s,sg);if(v.up<6)continue;
    if(k%4===0){if(!alag(s)&&C.curv[Math.round(s/segLen)%N]<.016){const q=sideSpot(s,sg,E+2.75+r()*.7),z=.22+Math.pow(r(),2.2)*.75;kovek[k%8?1:0].push({x:q.x,y:q.y-.12+z*.25,z:q.z,rot:r()*6.28,rx:r()*6.28,sx:z*(1+r()*.5),sy:z*.8,sz:z});}continue;}
    const q=5+Math.floor(r()*r()*16),a=T.sziklapont(s,sg,q),b=T.sziklapont(s,sg,q+1),h=a[1]-v.y0;if(h<4.5||h>46)continue;const ki=Math.hypot(b[0]-a[0],b[2]-a[2])/Math.max(.2,b[1]-a[1]);if(ki<.25&&r()<.6)continue;
    const u=r();fa(a[0],a[2],u<.8?7:19,u<.8?.45+r()*.6:.7+r()*.6,[.95+r()*.3,1.1,.8],a[1]+.12);}
  {const kg=n=>{const g=new THREE.IcosahedronGeometry(1,C.low?1:2),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),f=.72+.62*fbm(x*1.3+n*7+20,y*1.3+z*1.7+20);p.setXYZ(i,x*f,Math.max(-.55,y*f*.85),z*f);}g.computeVertexNormals();return jelol(g,0,.5,.85,1);};
   kovek.forEach((l,i)=>inst(C,kg(i),tajAnyag(low),l,low?240:420,{name:"garda-ko"}));C.stats.garda.kovek=kovek[0].length+kovek[1].length;}
  /* repkény: a sziklát követő, lecsüngő lombfoltok */
  {const p=[],nn=[],u=[],ix=[],cs=new Map(),m=new THREE.MeshStandardMaterial({map:kep("trees2"),alphaTest:.4,side:THREE.DoubleSide,roughness:.9,envMapIntensity:.5,color:0xe2ecc0});m.map.generateMipmaps=true;
    m.onBeforeCompile=s=>{s.vertexShader="varying vec3 vRe;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vRe=position;");s.fragmentShader="varying vec3 vRe;\n"+s.fragmentShader.replace("#include <map_fragment>","#include <map_fragment>\n diffuseColor.rgb*=mix(vec3(.62,.74,.6),vec3(1.7,1.5,.9),smoothstep(.2,.8,.5+.25*sin(vRe.x*.9+vRe.y*1.7)+.25*sin(vRe.z*1.3-vRe.y*.8)));\n diffuseColor.a*=1.+clamp(length(vViewPosition)*.006,0.,1.6);").replace("#include <emissivemap_fragment>","totalEmissiveRadiance+=diffuseColor.rgb*.05;").replace("#include <normal_fragment_begin>","#include <normal_fragment_begin>\n normal=normalize(vNormal);");};
    for(let k=0;k<(low?6500:9000)*L/19500;k++){const s=r()*L,sg=r()<.5?-1:1,e=T.oldal(s,sg);if(e.cl<.5||e.obol>.2)continue;const v=T.szelv(s,sg);if(v.up<7||alag(s))continue;
      const w=3.5+r()*5,h1=5+r()*r()*Math.min(26,v.up*.6),mg=2.2+r()*3.6,q0=[];let jo=true;
      for(let i=0;i<4;i++){const ss=s+(i/3-.5)*w,o=[];for(let q=3;q<22;q++)o.push(T.sziklapont(ss,sg,q));for(let j=0;j<4;j++){const y=v.y0+h1-mg*j/3;let a=0;while(a<17&&o[a+1][1]<y)a++;const A=o[a],B=o[a+1],t=Math.min(1,Math.max(0,(y-A[1])/((B[1]-A[1])||1))),d=C.sampleAt(ss).side;q0.push([A[0]+(B[0]-A[0])*t-d.x*sg*.28,y,A[2]+(B[2]-A[2])*t-d.z*sg*.28,-d.x*sg,-d.z*sg]);}}
      if(h1-mg<2.6)jo=false;if(!jo)continue;const ck=Math.floor(s/160);if(!cs.has(ck))cs.set(ck,{p:[],n:[],u:[],ix:[]});const c=cs.get(ck),b=c.p.length/3,fl=r()<.5;
      q0.forEach((a,i)=>{c.p.push(a[0],a[1],a[2]);c.n.push(a[3]*.95,.28,a[4]*.95);const f=Math.floor(i/4)/3;c.u.push(.7525+.245*(fl?1-f:f),.4975-.245*(i%4)/3);});
      for(let i=0;i<3;i++)for(let j=0;j<3;j++){const a=b+i*4+j;c.ix.push(a,a+1,a+4,a+1,a+5,a+4);}}
    for(const{s,q}of C.lomb||[]){const ck="sz"+Math.floor(s/160);if(!cs.has(ck))cs.set(ck,{p:[],n:[],u:[],ix:[]});const c=cs.get(ck),b=c.p.length/3,fl=r()<.5;q.forEach((a,i)=>{c.p.push(a[0],a[1],a[2]);c.n.push(a[3]*.95,.28,a[4]*.95);const f=Math.floor(i/4)/3;c.u.push(.7525+.245*(fl?1-f:f),.4975-.245*(i%4)/3);});for(let i=0;i<3;i++)for(let j=0;j<3;j++){const a=b+i*4+j;c.ix.push(a,a+1,a+4,a+1,a+5,a+4);}}
    let db2=0;for(const c of cs.values()){const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(c.p,3));g.setAttribute("normal",new THREE.Float32BufferAttribute(c.n,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(c.u,2));g.setIndex(c.ix);const o=new THREE.Mesh(g,m);o.name="garda-repkeny";o.receiveShadow=true;o.userData.noMerge=true;rangedAdd(o,low?520:800);db2+=c.p.length/48;}
    C.stats.garda.repkeny=db2;}
  /* út menti bozót és fűcsomók a lejtőkön */
  const boz=[],csom=[];patakNoveny(C,T,fa,boz,csom);
  for(let k=0;k<(C.mobil?7000:low?15000:22000)*L/19500;k++){const s=r()*L,sg=r()<.5?-1:1,e=T.oldal(s,sg);if(e.cl>.5&&e.obol<.3||alag(s))continue;
    const be=k%4===0,o=be?E+3.6+Math.pow(r(),1.6)*42:E+3.0+Math.pow(r(),1.8)*13,q=sideSpot(s,sg,o),y=T.talaj(s,sg,o);if(y<.7||T.szaraz(q.x,q.z)<3||hidon(s)||T.vizben(q.x,q.z)||T.kilat(q.x,q.z)&&be&&k%16||ut(q.x,q.z)[0]<E+2.7||!foglalt.every(f=>(f.x-q.x)**2+(f.z-q.z)**2>f.r*f.r))continue;
    const c=.8+r()*.4,n=fbm(q.x*.03,q.z*.03);if(be){if(n<.40)continue;const u=r(),v=u<.42?7:u<.62?23:u<.85?20:19,h=C.TREE_H[v]*(v===19?.55:.7)*(.6+r()*.8);if(!T.takar(q.x,q.z,y+h))boz.push({x:q.x,y:y-.12,z:q.z,v,h,w:h*C.TREE_ASPECT[v]*(v>=19?.6:1),c:v===7||v===19?[c*1.1,c*1.15,c*.75]:[c*1.2,c*1.1,c*.8]});}
    else csom.push({x:q.x,y:y-.05,z:q.z,w:.6+r()*.8,h:.22+Math.pow(r(),2)*.62,rot:r()*6.28,c:[c*1.05,c*.98,c*.66]});}
  /* a szurdok fölötti lejtők sűrű bozótja */
  for(let k=0;k<(C.mobil?9000:low?16000:22000);k++){const s=SZ.porto+r()*(SZ.fv+150-SZ.porto),sg=r()<.5?-1:1;const o=E+15+Math.pow(r(),1.4)*75,q=sideSpot(s,sg,o);if(ut(q.x,q.z)[0]<E+13||T.vizben(q.x,q.z,1)||T.kilat(q.x,q.z)&&k%6)continue;
    const y=o<E+18.6?T.talaj(s,sg,o):T.Hr(q.x,q.z),l=Math.hypot(H(q.x+2,q.z)-H(q.x,q.z),H(q.x,q.z+2)-H(q.x,q.z))/2;if(l>11||y<1||fbm(q.x*.04,q.z*.04)<.36)continue;const c=.75+r()*.5,v=r()<.72?7:19,h=C.TREE_H[v]*(v===7?.7+r()*.9:.9+r()*.7);boz.push({x:q.x,y:y-.5,z:q.z,v,h,w:h*C.TREE_ASPECT[v]*(v===19?.55:1.15),c:[c*.95,c*1.1,c*.65]});}
  C.csomok(csom);{const c2=new Map();for(const b of boz){const k=Math.floor(b.x/220)+","+Math.floor(b.z/220);if(!c2.has(k))c2.set(k,[]);c2.get(k).push(b);}
    for(const l of c2.values()){const e=G.children.length;C.treeInst(l,"gardaBozot");for(const m of G.children.slice(e)){m.computeBoundingSphere();m.boundingSphere.radius+=6;m.frustumCulled=true;rangedAdd(m,low?380:600);}}}
  C.stats.garda.boz=[boz.length,csom.length];
  /* távoli erdő a hegyoldalakon: nagy, sötét lombkártyák ritkán */
  for(let k=0;k<9000*db*L/19500;k++){const q=P[Math.floor(r()*N)],a=r()*6.28,o=200+r()*900,x=q.x+Math.cos(a)*o,z=q.z+Math.sin(a)*o,d=T.szaraz(x,z);if(d<12||ut(x,z)[0]<60)continue;if(T.A.erdo(x,z)<.5)continue;const y=T.Hr(x,z);if(y<2||Math.abs(H(x+6,z)-y)>8||Math.abs(H(x,z+6)-y)>8)continue;fa(x,z,[13,5,17,2][k%4],.85+r()*.4,[.95+r()*.3,1.1+r()*.25,.75]);}
  await C.szunet();if(!C.el())return;
  const cel=new Map();for(const f of fak){const k=Math.floor(f.x/600)+","+Math.floor(f.z/600);if(!cel.has(k))cel.set(k,[]);cel.get(k).push(f);}
  for(const l of cel.values()){const e=G.children.length;C.treeInst(l,"gardaFak");for(const m of G.children.slice(e)){m.computeBoundingSphere();m.boundingSphere.radius+=18;m.frustumCulled=true;rangedAdd(m,low?1500:2400);}}
  tegy("olajfa",olaj,low?260:420,{kozel:low?3:8,tav:low?28:46,shadow:!low});
  C.stats.garda.fak=fak.length;C.stats.garda.olaj=olaj.length;
}

const OBJ=new THREE.Object3D();
const inst=(C,g,m,l,tav,o={})=>{if(l.length)C.putCells(l,q=>{const k=new THREE.InstancedMesh(g,m,q.length);q.forEach((p,i)=>{OBJ.position.set(p.x,p.y,p.z);OBJ.rotation.set(p.rx||0,p.rot||0,0,"YXZ");OBJ.scale.set(p.sx||1,p.sy||1,p.sz||1);OBJ.updateMatrix();k.setMatrixAt(i,OBJ.matrix);});k.name=o.name||"garda-inst";k.userData.noMerge=true;k.receiveShadow=!o.feny;k.castShadow=!C.low&&!o.feny;if(o.feny)k.renderOrder=5;k.computeBoundingSphere();return k;},tav,o.cella);};
const lok=(p,lx,lz)=>{const c=Math.cos(p.rot),s=Math.sin(p.rot);return{x:p.x+lx*c+lz*s,z:p.z-lx*s+lz*c};};

/* ---------- Falvak, citromkertek, templom, vár, kilátó ---------- */
function epuletek(C,T){
  const {hely,szabad,foglalt,r,tegy,alag,samples:P}=C,E=C.W/2,H=T.H,RV={villa_a:9.5,villa_b:7.2,villa_c:9.5,villa_d:6.8,villa_e:8.6,villa_f:9.8,villa_g:6.6},V={},lim=[],cit=[],nep=C.nep,templom=[];for(const n in RV)V[n]=[];
  /* Terrazza del Brivido: a valódi helyén, a szakadék peremén; a tó felé néz */
  {const t={x:-2400,z:2381},g=[T.szaraz(t.x+30,t.z)-T.szaraz(t.x-30,t.z),T.szaraz(t.x,t.z+30)-T.szaraz(t.x,t.z-30)],l=Math.hypot(...g),dx=-g[0]/l,dz=-g[1]/l;let b=0,mb=-1e9;for(let k=-40;k<=60;k+=4){const e=H(t.x+dx*k,t.z+dz*k)-H(t.x+dx*(k+22),t.z+dz*(k+22));if(e>mb){mb=e;b=k;}}
   t.x+=dx*b;t.z+=dz*b;t.y=H(t.x,t.z)+.3;t.rot=Math.atan2(dx,dz)+Math.PI;T.terrazza=t;tegy("terrazza",[{x:t.x,y:t.y,z:t.z,rot:t.rot+Math.PI}],0);foglalt.push({x:t.x,z:t.z,r:15});
   for(let i=0;i<(C.low?90:170);i++){const q=lok({...t,rot:t.rot+Math.PI},(r()-.5)*24.6,(r()<.55?9.7+r()*.9:r()*9.5));nep.push({x:q.x,y:t.y,z:q.z,row:2});}}
  /* a valódi házak a térképi helyükön, irányukkal és méretükkel; ami belógna az út mellé, legfeljebb hat métert húzódik hátra */
  const tav=C.mobil?130:C.low?190:330,sor=Object.keys(RV).sort((a,b)=>RV[a]-RV[b]);let ki=0;
  for(const h of T.A.haz){const[d,q]=T.ut(h.x,h.z);if(q<0&&tav<170||q<0&&r()<.45)continue;if(d>tav)continue;let x=h.x,z=h.z;const p=P[Math.max(0,q)],ux=q<0?0:(x-p.x)/(d||1),uz=q<0?0:(z-p.z)/(d||1),ca=Math.cos(h.rot),sa=Math.sin(h.rot);
    const he=Math.abs(ux*ca+uz*sa)*h.l/2+Math.abs(-ux*sa+uz*ca)*h.w/2,hi=E+3.3+he-d;if(q>=0&&hi>6){ki++;continue;}if(hi>0&&q>=0){x+=ux*hi;z+=uz*hi;}
    const R=Math.hypot(h.l,h.w)/2,Rb=Math.min(R,h.w*.75);if(T.szaraz(x,z)<Rb*.6||T.vizben(x,z,Rb)||!foglalt.every(f=>f.haz||(f.x-x)**2+(f.z-z)**2>(f.r+Rb)**2)){ki++;continue;}
    /* homlokzat (+z) az út, távolabb a tó felé */
    let nx=-sa,nz=ca;const fx=q>=0&&d<70?-ux:T.szaraz(x-20,z)-T.szaraz(x+20,z),fz=q>=0&&d<70?-uz:T.szaraz(x,z-20)-T.szaraz(x,z+20);if(nx*fx+nz*fz<0){nx=-nx;nz=-nz;}
    const y4=[[1,1],[1,-1],[-1,1],[-1,-1]].map(([a,b])=>H(x+ca*a*h.l*.4-sa*b*h.w*.4,z+sa*a*h.l*.4+ca*b*h.w*.4)),y=Math.min(...y4);if(Math.max(...y4)-y>9||y<.4){ki++;continue;}
    const rot=Math.atan2(nx,nz);foglalt.push({x,z,r:Math.max(3.5,Rb*.9),haz:1});
    if(h.templom&&R>6){templom.push({x,y:y-.2,z,rot,s:Math.min(1.15,Math.max(.55,R/15))});continue;}
    let bi=0;for(let i=1;i<sor.length;i++)if(Math.abs(RV[sor[i]]-R)<Math.abs(RV[sor[bi]]-R))bi=i;const n=sor[Math.min(sor.length-1,Math.max(0,bi+Math.floor(r()*3)-1))];
    V[n].push({x,y:y-.15,z,rot,s:Math.min(1.35,Math.max(.62,R/RV[n]))});}
  tegy("templom",templom,0);
  /* citromkertek: 12 m-es teraszmezők sorai az út hegy felőli oldalán, ahol nem áll ház */
  for(const[a,b]of[[SZ.rajt+155,SZ.reamol-30],[SZ.voltino,C.trackLen-270]])for(let s=a;s<b;){const n=3+Math.floor(r()*5);let db=0;
    for(let i=0;i<n&&s<b;i++,s+=12.1){const sg=T.szelv(s,1).up>T.szelv(s,-1).up?1:-1;if(C.curv[Math.round(s/C.segLen)%C.N]>.0075||alag(s)||T.szelv(s,sg).up<1){s+=5;continue;}
      for(let k=0;k<3;k++){const o=E+8.6+k*8.4,p=hely(s,sg,o,0);if(k&&(r()<.12||!db))continue;if(!szabad(p.x,p.z,4.4)||T.takar(p.x,p.z,p.y+7))continue;const y=T.talaj(s,sg,o-2.5)+.35;if(Math.abs(H(p.x,p.z)-y)>7)continue;db++;lim.push({x:p.x,y,z:p.z,rot:p.rot});
        for(const lx of[-3,0,3]){const q=lok(p,lx+(r()-.5)*.6,.1+r()*.7);cit.push({x:q.x,y:y+.15,z:q.z,rot:r()*6.28,s:1.15+r()*.4});}}}
    s+=16+r()*(s>SZ.voltino?170:26);}
  for(const l of lim)foglalt.push({x:l.x,z:l.z,r:4.8});
  /* olajfaligetek a kőteraszokon: sorok az út fölött és alatt */
  for(let s=SZ.fv+40;s<Math.min(SZ.part-120,C.trackLen-60);s+=9.5)for(const sg of[-1,1]){if(alag(s)||zaj(s*.0045+sg*9,3.7)<.40)continue;
    for(let k=0;k<4;k++){if(r()<.16)continue;const o=E+6.2+k*8.2+(r()-.5)*2,p=hely(s+(r()-.5)*3,sg,o,0),y=T.talaj(s,sg,o);if(y<1||T.takar(p.x,p.z,y+4.6)||!szabad(p.x,p.z,1.6)||Math.abs(H(p.x+3,p.z)-H(p.x-3,p.z))+Math.abs(H(p.x,p.z+3)-H(p.x,p.z-3))>9)continue;C.olajsor.push({x:p.x,y:y-.2,z:p.z,rot:r()*6.28,s:.95+r()*.55});foglalt.push({x:p.x,z:p.z,r:1.5});}}
  for(const n in V)tegy(n,V[n],C.low?1000:1500,{kozel:C.low?6:14,tav:C.low?62:105,shadow:!C.low},440);
  citromkert(C,lim);tegy("citromfa",cit,C.low?150:240,{kozel:C.low?4:10,tav:C.low?24:40,shadow:!C.low});
  tegy("var",[{x:T.var.x,y:T.var.y+.2,z:T.var.z,rot:T.var.rot}],0);foglalt.push({x:T.var.x,z:T.var.z,r:30});
  C.stats.garda.haz=Object.values(V).map(l=>l.length);C.stats.garda.lim=lim.length;C.stats.garda.kimaradt=ki;
}

/* ---------- Rajtlámpák és pontmátrix kijelzők a kapun ----------
   T: a visszaszámlálás kezdete óta eltelt idő; a lámpák oszloponként gyulladnak, a rajtnál (3,0 s) egyszerre alszanak ki */
const JEL={lampa:[],tex:null,mat:null,kep:""};
export function rajtJel(T,kor,db,hely){
  JEL.lampa.forEach((m,i)=>{m.emissiveIntensity=T<3&&T>=i*.52?1.35:0;});
  const rajt=T<3?"READY":T<7?"GO!":"P"+hely,k=(T<3?"GARDA":"LAP "+Math.min(kor,db)+"/"+db)+"|"+rajt;if(k===JEL.kep||!JEL.tex)return;JEL.kep=k;
  const c=JEL.tex.image,x=c.getContext("2d"),s=document.createElement("canvas"),W=128,H=20;s.width=W;s.height=H;const y=s.getContext("2d",{willReadFrequently:true});y.fillStyle="#fff";y.font="bold 17px Arial,sans-serif";y.textAlign="center";y.textBaseline="middle";k.split("|").forEach((t,i)=>y.fillText(t,W/4+i*W/2,H/2+1.5,W/2-6));
  const d=y.getImageData(0,0,W,H).data;x.fillStyle="#050607";x.fillRect(0,0,c.width,c.height);for(let j=0;j<H;j++)for(let i=0;i<W;i++){const a=d[(j*W+i)*4+3]/255;x.fillStyle=a>.42?(i>=W/2&&T>=3&&T<7?"#46ff6a":i<W/2&&T>=3?"#ffc648":"#f4f6ff"):"#111417";x.beginPath();x.arc(i*8+4,j*8+4,a>.42?3.7:2.2,0,7);x.fill();}
  JEL.tex.needsUpdate=true;
}

/* ---------- Célegyenes, sétány, kikötő, hajók ---------- */
function celter(C,T){
  const {hely,foglalt,r,tegy,sampleAt,sideSpot}=C,E=C.W/2,nep=C.nep,S0=SZ.rajt;C.palmak=[];
  /* célkapu és rajtlámpák */
  const m=sampleAt(S0),rot=Math.atan2(-m.tan.x,-m.tan.z),kapuk=[{x:m.pos.x,y:m.pos.y,z:m.pos.z,rot}];if(SZ.nyilt){const c=sampleAt(SZ.cel);kapuk.push({x:c.pos.x,y:c.pos.y,z:c.pos.z,rot:Math.atan2(-c.tan.x,-c.tan.z)});}
  tegy("kapu",kapuk,0,{shadow:!C.low});for(const k of kapuk)foglalt.push({x:k.x,z:k.z,r:9});
  const g=new THREE.Group();g.position.copy(m.pos);g.rotation.y=rot;g.name="uj-rajtkapu";g.userData.noMerge=true;C.G.add(g);
  JEL.lampa=[];JEL.kep="";const kor=new THREE.CircleGeometry(.245,20),ket=new THREE.BufferGeometry();{const a=[],b=[],c=[];for(const y of[6.77,6.15]){const o=a.length/3;for(let i=0;i<kor.attributes.position.count;i++){a.push(kor.attributes.position.getX(i),kor.attributes.position.getY(i)+y,.545);b.push(0,0,1);}for(const i of kor.index.array)c.push(i+o);}ket.setAttribute("position",new THREE.Float32BufferAttribute(a,3));ket.setAttribute("normal",new THREE.Float32BufferAttribute(b,3));ket.setIndex(c);}
  for(let i=0;i<5;i++){const lm=new THREE.MeshStandardMaterial({color:0x3a0303,roughness:.3,emissive:0xff0000,emissiveIntensity:0});JEL.lampa.push(lm);const l=new THREE.Mesh(ket,lm);l.position.x=-1.72+i*.86;l.userData.noMerge=true;g.add(l);C.floodHeads.push(l);}
  if(!JEL.tex){const c=document.createElement("canvas");c.width=1024;c.height=160;JEL.tex=new THREE.CanvasTexture(c);JEL.tex.colorSpace=THREE.SRGBColorSpace;JEL.tex.anisotropy=8;JEL.mat=tart(new THREE.MeshBasicMaterial({map:JEL.tex}));}
  for(const q of[0,1]){const k=new THREE.PlaneGeometry(3.24,.94),u=k.attributes.uv;for(let i=0;i<4;i++)u.setX(i,(u.getX(i)+q)/2);const l=new THREE.Mesh(k,JEL.mat);l.position.set(q?5.35:-5.35,6.61,.505);l.userData.noMerge=true;g.add(l);}
  rajtJel(0,1,1,10);
  /* lelátók a jobb oldalon */
  for(const s of[-212,-150,-88,-26,46,108]){const p=sideSpot(S0+s,1,E+7.4),q=buildStand({w:56,kind:"lelato_a",trim:s%4?0xb01c28:0x1f7a46,fill:.92,banner:C.bannerTex(["GARDA GP","VELTRA","KAVOS","LAGUNA","OKTAN+","NORDWALD"][Math.abs(Math.round(s/62))%6],"#0b2a3a","#ffffff")},r);q.position.set(p.x,p.y-.1,p.z);q.rotation.y=p.rot;q.name="garda-lelato";q.userData.noMerge=true;q.traverse(o=>{o.userData.noMerge=true;});C.rangedAdd(q,900);for(const lx of[-22,-8,8,22]){const k=lok(p,lx,-7);foglalt.push({x:k.x,z:k.z,r:10});}}
  /* pálmák, zászlók, sétálók az út tó felőli szélén */
  const zasz=[];
  for(let s=-240;s<300;s+=13){for(const o of[E+6.4,E+13])if(Math.abs(s)>12&&r()<.8){const p=hely(S0+s+(o>12?6:0),-1,o,0);if(T.szaraz(p.x,p.z)>4)C.palmak.push(p);}if(Math.round(s/13)%2){const p=hely(S0+s,-1,E+3.6,0);zasz.push({...p,rot:p.rot+Math.PI/2});}
    for(let k=0;k<(C.low?6:13);k++){const p=hely(S0+s+r()*13,-1,E+3.3+Math.pow(r(),2.2)*7,0);nep.push({x:p.x,y:p.y,z:p.z,row:r()<.8?2:4});}}
  if(C.hasModel("zaszlo_toll"))C.putCells(zasz,l=>modelMeshZ(C,l),320);
}
/* a valódi partvonal pontjai az út s0..s1 szakasza alatt: hely, a víz felé mutató irány */
function partvonal(C,T,s0,s1,lep){
  const o=[];for(let s=s0;s<=s1;s+=lep){const m=C.sampleAt(C.nyilt?s:((s%C.trackLen)+C.trackLen)%C.trackLen);let x=m.pos.x,z=m.pos.z,i=0;for(;i<40;i++){const d=T.szaraz(x,z);if(Math.abs(d)<.6)break;const gx=T.szaraz(x+4,z)-T.szaraz(x-4,z),gz=T.szaraz(x,z+4)-T.szaraz(x,z-4),l=Math.hypot(gx,gz)||1;x-=gx/l*d*.8;z-=gz/l*d*.8;}
    const gx=T.szaraz(x+6,z)-T.szaraz(x-6,z),gz=T.szaraz(x,z+6)-T.szaraz(x,z-6),l=Math.hypot(gx,gz)||1,e=o[o.length-1];if(e&&Math.hypot(e.x-x,e.z-z)<lep*.45)continue;o.push({x,z,s,dx:-gx/l,dz:-gz/l,rot:Math.atan2(-gx/l,-gz/l)});}
  return o;
}
/* ---------- A valódi part: partfal, sétány, mólók, csónakok, jachtok, vitorlások ---------- */
function kikoto(C,T){
  const {foglalt,r,tegy,trackLen:L}=C,nep=C.nep,mat=tajAnyag(C.low),S0=SZ.rajt,part=partvonal(C,T,S0-(C.nyilt?S0:760),S0+470,6);
  /* partfal: vízszintes kőperem a part vonalán */
  for(let a=0;a<part.length-1;a+=24){const l=part.slice(a,a+25),p=[],am=[],as=[],ix=[];l.forEach((q,i)=>{[[-5,Math.max(1.25,T.Hr(q.x-q.dx*5,q.z-q.dz*5)+.05)],[-.2,1.25],[.3,1.25],[.34,-3]].forEach(([o,y])=>{p.push(q.x+q.dx*o,y,q.z+q.dz*o);am.push(1,y<0?.8:.1,1,0);as.push(q.s);});if(i&&Math.hypot(q.x-l[i-1].x,q.z-l[i-1].z)<30)for(let j=0;j<3;j++){const v=(i-1)*4+j;ix.push(v,v+1,v+4,v+1,v+5,v+4,v,v+4,v+1,v+1,v+4,v+5);}});if(l.length<2)break;
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("aM",new THREE.Float32BufferAttribute(am,4));g.setAttribute("aS",new THREE.Float32BufferAttribute(as,1));g.setIndex(ix);const n=new Float32Array(p.length);for(let i=0;i<l.length;i++)for(let j=0;j<4;j++){const k=(i*4+j)*3;if(j<3)n[k+1]=1;else{n[k]=l[i].dx;n[k+2]=l[i].dz;}}g.setAttribute("normal",new THREE.BufferAttribute(n,3));
    const o=new THREE.Mesh(g,mat);o.name="garda-part";o.receiveShadow=true;o.userData.noMerge=true;C.rangedAdd(o,1300);}
  for(let i=2;i<part.length;i+=3){const q=part[i];if(r()<.72)C.palmak.push({x:q.x-q.dx*3.4,y:1.25,z:q.z-q.dz*3.4});for(let k=0;k<(C.low?1:3);k++)nep.push({x:q.x-q.dx*(1+r()*3)+q.dz*(r()-.5)*14,y:1.25,z:q.z-q.dz*(1+r()*3)-q.dx*(r()-.5)*14,row:r()<.8?2:4});}
  /* mólók, csónakok, jachtok, vitorlások */
  const mo=[],ri=[],ja=[],vi=[];let i=0;
  for(let n=4;n<part.length-3;n+=7,i++){const q=part[n],p={x:q.x,z:q.z,rot:q.rot};if(T.szaraz(q.x+q.dx*30,q.z+q.dz*30)>-14)continue;mo.push({x:p.x,y:0,z:p.z,rot:p.rot});for(const[k,a]of[[-3.0,.05],[3.0,Math.PI+.05],[-3.2,0]]){const j=k===-3.2,h=lok(p,j?3.1:k,j?13.5:8.2);if(r()<.86)ri.push({x:h.x,y:.02,z:h.z,rot:p.rot-Math.PI/2+a+(r()-.5)*.08,s:1});}
    if(i%2===0){const h=lok(p,4+r()*20,52+r()*40);if(T.szaraz(h.x,h.z)<-25)ja.push({x:h.x,y:0,z:h.z,rot:p.rot+(r()-.5)*1.3+(r()<.5?0:Math.PI),s:.85+r()*.4});}}
  /* véletlen pont a nyílt vízen az út s0..s1 szakasza előtt, a parttól a..b méterre */
  const vizen=(s0,s1,a,b)=>{for(let k=0;k<14;k++){const m=C.sampleAt(s0+r()*(s1-s0)),f=r()*6.28,d=20+r()*(b+90),x=m.pos.x+Math.cos(f)*d,z=m.pos.z+Math.sin(f)*d,t=-T.szaraz(x,z);if(t>a&&t<b)return{x,z};}return null;};
  for(let k=0;k<80;k++){const p=vizen(S0,k%3?SZ.forra:SZ.porto,60,60+Math.pow(r(),1.2)*1300);if(p)vi.push({x:p.x,y:0,z:p.z,rot:r()*6.28,s:1.1+r()*.5,c:[0xf4f1ea,0x1d4f86,0xc8302c,0xf4f1ea][k%4]});}
  for(let k=0;k<18;k++){const p=vizen(S0,SZ.forra,30,300);if(p)(k%3?ri:ja).push({x:p.x,y:0,z:p.z,rot:r()*6.28,s:1});}
  /* szörfösök és sárkányok a galériák előtt: ívelt, kétszínű vitorla, deszka, hátradőlő alak */
  {const ossz=l=>{const p=[],c=[],ix=[];for(const[q,k,t]of l){const o=p.length/3;q.forEach(v=>{p.push(...v);c.push(...k);});t.forEach(i=>ix.push(i+o));}const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("color",new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();return g;};
    const test=(g,k,x,y,z,rx=0)=>{g.rotateX(rx);g.translate(x,y,z);const a=g.attributes.position;return[Array.from({length:a.count},(_,i)=>[a.getX(i),a.getY(i),a.getZ(i)]),k,[...g.index.array]];};
    const lap=(y0,y1,k)=>{const q=[],t=[];for(let j=0;j<=4;j++)for(let i=0;i<=4;i++){const y=y0+(y1-y0)*j/4,u=i/4,h=y/4.7,w=2.15*Math.pow(Math.max(0,1-h),.62)*(.55+.45*Math.min(1,h*4));q.push([.1+Math.sin(u*2.6)*.34*(1-h*.5),y+.35-u*.25*(1-h),.45-u*w-h*.35]);}for(let j=0;j<4;j++)for(let i=0;i<4;i++){const a=j*5+i;t.push(a,a+1,a+5,a+1,a+6,a+5);}return[q,k,t];};
    const surf=s=>ossz([lap(.25,1.7,s[0]),lap(1.7,3.2,s[1]),lap(3.2,4.65,s[0]),test(new THREE.CapsuleGeometry(.3,2.1,2,6),[.93,.93,.9],0,.12,0,Math.PI/2),test(new THREE.CapsuleGeometry(.17,.72,2,6),[.05,.06,.08],-.62,1.02,-.25,.12),test(new THREE.SphereGeometry(.13,6,5),[.55,.36,.25],-.72,1.72,-.2)]);
    const sark=k=>{const q=[],t=[];for(let i=0;i<=10;i++){const a=(i/10-.5)*2.5,w=1.5*Math.cos(a*.95)+.12;for(const e of[-1,0,1])q.push([Math.sin(a)*4.2,Math.cos(a)*2.9+(e?0:.28),e*w]);}for(let i=0;i<10;i++)for(const e of[0,1]){const a=i*3+e;t.push(a,a+1,a+3,a+1,a+4,a+3);}return ossz([[q.slice(0,15),k[0],t.filter((_,i)=>i<48)],[q.slice(12),k[1],t.slice(48).map(i=>i-12)]]);};
    const m=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.6,envMapIntensity:.7});m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace("#include <emissivemap_fragment>","totalEmissiveRadiance+=diffuseColor.rgb*.22;");};
    [[[.78,.05,.04],[.95,.62,.03]],[[.02,.32,.55],[.92,.92,.88]],[[.95,.75,.03],[.05,.42,.25]]].forEach((sz,n)=>{const a=[],b=[];for(let k=0;k<(C.mobil?26:C.low?38:55);k++){const p=vizen(SZ.reamol-250,SZ.forra,22,40+Math.pow(r(),1.5)*320);if(!p)continue;a.push({x:p.x,y:0,z:p.z,rot:r()*6.28,rx:0,sx:1.35,sy:1.35,sz:1.35});if(k%5===0)b.push({x:p.x+20+r()*50,y:22+r()*26,z:p.z+r()*40,rot:r()*6.28,rx:.5});}
      inst(C,surf(sz),m,a,1300,{name:"garda-szorf",cella:2500});inst(C,sark(sz),m,b,1500,{name:"garda-sarkany",cella:9000});});}
  tegy("molo",mo,700,0,900);tegy("riva",ri,520,0,600);tegy("jacht",ja,1600,0,4000);C.putCells(vi,l=>C.propMesh("vitorlas",l),2600,6000);
  C.stats.garda.hajo=ri.length+ja.length+vi.length;
}
const modelMeshZ=(C,l)=>C.modelMesh("zaszlo_toll",l);

/* ---------- Mellvéd, vaskorlát, szalagkorlát, gumifal, nyíltáblák, útjelzők, nézők ---------- */
function rajz(w,h,fn){const c=document.createElement("canvas");c.width=w;c.height=h;fn(c.getContext("2d"),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;}
function utmenti(C,T){
  const {hely,r,alag,sideSpot,trackLen:L,curv,signedCurv,segLen,N,foglalt}=C,E=C.W/2,mat=tajAnyag(C.low),nep=C.nep;
  const vas=tart(new THREE.MeshStandardMaterial({color:0x1d2124,roughness:.5,metalness:.6,side:THREE.DoubleSide})),acel=tart(new THREE.MeshStandardMaterial({color:0xa9b0b5,roughness:.42,metalness:.55,side:THREE.DoubleSide})),osz=[],kar=[],gumi=[],nyil=[],koo=[];
  /* melyik oldalon mi áll: m = kő mellvéd, v = mellvéd + vaskorlát, a = szalagkorlát */
  const mi=(s,sg)=>{if(alag(s))return"";if(hidon(s))return"m";if(parton(s,sg))return"k";if(T.ablak[sg][Math.round(s/segLen)%N])return"a";const up=T.szelv(s,sg).up;if(up>2.4)return"";const rt=rajtTav(s);if(sg>0&&rt>-262&&rt<152)return"a";if(s<SZ.reamol||s>SZ.cel&&!SZ.nyilt)return up<-1?"v":"a";if(s<SZ.pieve)return"m";if(s<SZ.vesio)return up<-1.5?"v":"m";return zaj(s*.006,sg*5)>.5?"a":"m";};
  for(const sg of[-1,1]){let s=0;while(s<L){const k=mi(s,sg);let e=s;while(e<L&&e-s<130&&mi(e,sg)===k)e+=9.75;e=Math.min(L,e);
    if(k==="m"||k==="v")huzott(C,s,e,sg,[[E+2.34,-.12],[E+2.34,.74],[E+2.27,.78],[E+2.27,.88],[E+2.9,.88],[E+2.9,.78],[E+2.83,.74],[E+2.83,-1.8]],mat,{ko:2,name:"garda-mellved",tav:700,lep:C.low?4.9:2.44});
    if(k==="v"){for(const h of[1.12,1.42])huzott(C,s,e,sg,[[E+2.56,h],[E+2.56,h+.045]],vas,{name:"garda-korlat",tav:260,lep:4.9});for(let q=s;q<e;q+=2.44)osz.push({...sideSpot(q,sg,E+2.56)});}
    if(k==="k"){huzott(C,s,e,sg,[[E+2.34,-.12],[E+2.34,.30],[E+2.9,.30],[E+2.9,-1.8]],mat,{ko:2,name:"garda-mellved",tav:700,lep:C.low?4.9:2.44});for(const h of[.52,.76,1.0])huzott(C,s,e,sg,[[E+2.58,h],[E+2.58,h+.05]],vas,{name:"garda-korlat",tav:300,lep:4.9});for(let q=s;q<e;q+=4.875)koo.push({...sideSpot(q,sg,E+2.62)});}
    if(k==="a"){huzott(C,s,e,sg,[[E+2.36,.38],[E+2.28,.46],[E+2.36,.54],[E+2.36,.58],[E+2.28,.66],[E+2.36,.74]],acel,{name:"garda-szalagkorlat",tav:420,lep:4.9});for(let q=s;q<e;q+=4.9)kar.push({...sideSpot(q,sg,E+2.5)});}
    s=e;}}
  {const g=new THREE.BoxGeometry(.05,.62,.05);g.translate(0,1.16,0);inst(C,g,vas,osz,170,{name:"garda-oszlop"});const h=new THREE.BoxGeometry(.12,.95,.12);h.translate(0,.3,0);inst(C,h,acel,kar,220,{name:"garda-karo"});
   const k=jelol(new THREE.BoxGeometry(.46,1.34,.46),1,.15,1.1,0);k.translate(0,.46,0);inst(C,k,mat,koo,320,{name:"garda-kooszlop"});}
  /* hajtűk: gumifal és nyíltáblák a külső íven, nézők */
  for(let i=0;i<N;i++){const c=Math.max(curv[i],curv[(i-5+N)%N]);if(c<.021)continue;const s=i*segLen,sg=signedCurv[i]>0?1:-1;if(alag(s))continue;
    if(c>.034&&T.szelv(s,sg).up<4)for(const d of[0,segLen/2])gumi.push({...sideSpot(s+d,sg,E+1.75),c:Math.floor(s/9)%2?0xc8202c:0xf0ece2});if(i%2===0){const p=sideSpot(s,sg,E+2.75);nyil.push({...p,y:p.y+1.75,sx:sg>0?-1:1});}
    if(s>SZ.pieve&&r()<.5||s>SZ.vesio)for(let k=0;k<5;k++){const o=E+4+r()*5,p=hely(s+r()*5,sg,o,0),v=T.szelv(s,sg);if(v.up>-2.5&&v.up<5)nep.push({x:p.x,y:p.y,z:p.z,row:2});}}
  C.putCells(gumi,l=>C.propMesh("gumifal",l),C.low?150:420);
  {const t=rajz(256,128,(x,w,h)=>{x.fillStyle="#f4f1e8";x.fillRect(0,0,w,h);x.fillStyle="#b3141c";for(let k=0;k<3;k++){const a=18+k*78;x.beginPath();x.moveTo(a,10);x.lineTo(a+34,10);x.lineTo(a+72,h/2);x.lineTo(a+34,h-10);x.lineTo(a,h-10);x.lineTo(a+38,h/2);x.fill();}}),m=new THREE.MeshStandardMaterial({map:t,roughness:.6,side:THREE.DoubleSide});inst(C,new THREE.PlaneGeometry(2.6,1.3),m,nyil,380,{name:"garda-nyil"});}
  /* útjelző táblák: kék alagúttábla, barna látnivaló */
  const tb=[["GALLERIA","m 250",0],["STRADA DELLA FORRA","SP 38",1],["TERRAZZA DEL BRIVIDO","m 400",1],["TREMOSINE","sul Garda",0],["LIMONE","sul Garda",0],["VESIO","",0]],
    hol=[[SZ.reamol+10,0],[SZ.forra-1210,0],[SZ.forra-120,1],[SZ.pieve-160,3],[SZ.pieve+60,2],[SZ.vesio-460,5],[SZ.part-250,4]];
  const at=rajz(512,768,(x,w,h)=>tb.forEach(([a,b,k],i)=>{const y=i*128;x.fillStyle=k?"#6b3f1c":"#0d3f8a";x.fillRect(0,y,w,128);x.strokeStyle="#fff";x.lineWidth=6;x.strokeRect(7,y+7,w-14,114);x.fillStyle="#fff";x.textAlign="center";x.font="700 46px Arial,sans-serif";x.fillText(a,w/2,y+(b?62:80),w-40);if(b){x.font="600 32px Arial,sans-serif";x.fillText(b,w/2,y+104);}})),tm=new THREE.MeshStandardMaterial({map:at,roughness:.55,side:THREE.FrontSide});
  for(const[s0,i]of hol){if(s0+470>L)continue;let s=s0;while(alag(s)||hidon(s))s+=10;const p=hely(s,T.szelv(s,1).up>-3?1:-1,E+3.3,0),m=C.sampleAt(s),g=new THREE.PlaneGeometry(2.9,.95),u=g.attributes.uv;for(let k=0;k<4;k++)u.setY(k,1-(i+1-u.getY(k))/6);const o=new THREE.Mesh(g,tm),v=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,3.4,7),acel);v.position.set(0,-1.2,-.05);o.add(v);o.position.set(p.x,m.pos.y+3.1,p.z);o.rotation.y=Math.atan2(-m.tan.x,-m.tan.z);o.name="garda-tabla";o.userData.noMerge=v.userData.noMerge=true;C.rangedAdd(o,300);}
  /* reklámok a célegyenes jobb oldalán */
  ["VELTRA","KAVOS","OKTAN+","LAGUNA","NORDWALD","STRADA","GARDA GP","HENRISLABS"].forEach((n,i)=>{for(const s of[-250+i*56,-222+i*56]){const p=sideSpot(SZ.rajt+s,1,E+2.75),m=new THREE.Mesh(new THREE.PlaneGeometry(26,1.05),new THREE.MeshStandardMaterial({map:C.bannerTex(n+"      "+n+"      "+n,["#0b2a3a","#7a1118","#0d5a3c","#1b1d22"][i%4],i===7?"#ff0000":"#ffffff"),roughness:.6}));m.position.set(p.x,p.y+.72,p.z);m.rotation.y=p.rot;m.name="garda-reklam";m.userData.noMerge=true;C.rangedAdd(m,420);}});
  /* út menti oltárok a kilátóknál */
  const ol=[];for(let s=SZ.vesio+420;s<SZ.part;s+=760){const p=hely(s,-1,E+5.2,0);ol.push({x:p.x,y:p.y-.1,z:p.z,rot:p.rot});foglalt.push({x:p.x,z:p.z,r:1.4});}C.tegy("tabla_nyil",ol,300);
  /* nézők csoportokban a kerítés mögött */
  for(let q=0;q<(C.low?26:60)*L/19500;q++){const s=r()*L,sg=r()<.5?-1:1,v=T.szelv(s,sg);if(alag(s)||v.e.cl>.5||v.up<-3||v.up>9)continue;const n=6+Math.floor(r()*18);for(let k=0;k<n;k++){const p=hely(s+(r()-.5)*n*.9,sg,E+3.9+Math.pow(r(),1.6)*4,0);if(C.szabad(p.x,p.z,-2.6))nep.push({x:p.x,y:p.y,z:p.z,row:2});}}
  C.putCrowd(nep,31);C.stats.garda.nep=nep.length;
  /* fénypászmák a galériák boltívein át */
  const D=C.nap,sug=[],sm2=tart(new THREE.ShaderMaterial({uniforms:{uSut:U.uSut},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,vertexShader:"varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}",fragmentShader:"uniform float uSut;varying vec2 q;void main(){float a=smoothstep(0.,.25,q.x)*smoothstep(1.,.75,q.x)*q.y*smoothstep(1.,.86,q.y);gl_FragColor=vec4(vec3(1.,.80,.52)*a*.20*uSut,1.);}"}));
  if(D){const l=[];for(const a of ALAGUTAK)if(a.tip==="galeria")for(let s=a.s0+3.1,k=(a.s1-a.s0)/Math.round((a.s1-a.s0)/6.2);s<a.s1;s+=k)l.push(s);
    for(let i=0;i<l.length;i+=300){const w=l.slice(i,i+300),ps=[],uv=[],ix=[];w.forEach((s,k)=>{const m=C.sampleAt(s),v=k*4,H0=5.7;for(const[a,b]of[[-1.9,0],[1.9,0],[-1.9,1],[1.9,1]]){const t=b*(H0/D.y);ps.push(m.pos.x-m.side.x*(E+3.1)+m.tan.x*a-D.x*t*.62,m.pos.y+H0-H0*b*.62,m.pos.z-m.side.z*(E+3.1)+m.tan.z*a-D.z*t*.62);uv.push(a>0?1:0,1-b);}ix.push(v,v+2,v+1,v+1,v+2,v+3);});
      const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(ps,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);const m=sm2;m.vertexShader=m.vertexShader.replace("*instanceMatrix","");const o=new THREE.Mesh(g,m);o.name="garda-pászma";o.renderOrder=6;o.userData.noMerge=true;C.rangedAdd(o,400);}}
}

/* ---------- Vízesések a Forrában: lezúduló víz, pára, medence ---------- */
export const vizM=tart(new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uT:U.uIdo,uEj:U.uEj},vertexShader:"varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader:`uniform float uT,uEj;varying vec2 q;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float y=q.y*7.+uT*1.9;float a=n(vec2(q.x*16.,y*.9))*.55+n(vec2(q.x*38.,y*2.1))*.45;float sz=smoothstep(0.,.22+.12*n(vec2(q.y*9.,uT)),q.x)*smoothstep(1.,.78-.12*n(vec2(q.y*9.+4.,uT)),q.x);float v=n(vec2(q.x*6.,y*.33+3.)),f=n(vec2(q.x*70.,y*3.4));a=smoothstep(.26,.74,a+(f-.5)*.22)*sz;gl_FragColor=vec4(mix(vec3(.47,.58,.60),vec3(.96,.99,1.),a)*(.74+.34*v)*mix(1.,.20,uEj),a*(.70+.22*v)+sz*.14);}`}));
export const paraM=tart(new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:U.uIdo,uEj:U.uEj},vertexShader:"attribute float aF;uniform float uT;varying float vA;void main(){float t=fract(uT*.16+aF);vA=sin(t*3.14)*.16;vec3 p=position+vec3(sin(aF*40.)*2.6,t*4.6,cos(aF*31.)*2.2);vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp((900.+t*900.)/-m.z,2.,260.);}",
  fragmentShader:"uniform float uEj;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.86,.9,.92)*mix(1.,.2,uEj),vA*pow(max(0.,1.-d),1.6));}"}));
function vizeses(C,T){
  const E=C.W/2,pp=[],pf=[];
  for(const v of T.vizesesek){const z=T.szelv(v.s,v.sg),K=C.low?22:34,h1=Math.min(34,z.up*.86),p=[],u=[],ix=[];
    /* a víz a szikla kiugró pontjain bukik alá: magasságonként a legkijjebb álló kő elé kerül, és lefelé nem húzódik vissza a fal alá */
    const kp=[];for(let q=3;q<22;q++)for(const d of[-2.4,-.8,.8,2.4]){const a=T.sziklapont(v.s+d,v.sg,q),m=C.sampleAt(v.s+d);kp.push([a[1]-z.y0,((a[0]-m.pos.x)*m.side.x+(a[2]-m.pos.z)*m.side.z)*v.sg]);}
    const fal=h=>{let b=40;for(const[y,l]of kp)if(y>h-1.6)b=Math.min(b,l+Math.max(0,h-y)*.4);return Math.max(E+2.65,(b>30?E+9:b)-.5);};
    for(let i=0;i<=K;i++){const t=i/K,h=h1*(1-t);const o=fal(h),kk=v.s+Math.sin(t*5+v.s)*.7;for(const e of[-1,1]){const m=C.sampleAt(kk+e*(1.7+1.5*t)),l=o;p.push(m.pos.x+m.side.x*v.sg*l,z.y0+h-.2,m.pos.z+m.side.z*v.sg*l);u.push(e>0?1:0,1-t);}if(i<K){const q=i*2;ix.push(q,q+1,q+2,q+1,q+3,q+2);}}
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);const o=new THREE.Mesh(g,vizM);o.name="garda-vizeses";o.renderOrder=4;o.userData.noMerge=true;C.rangedAdd(o,700);
    const m=C.sampleAt(v.s),l=E+5.6,w=new THREE.Mesh(new THREE.CircleGeometry(3.6,20),tart(new THREE.MeshStandardMaterial({color:0x1f4a48,roughness:.06,metalness:.1,envMapIntensity:1.3})));w.rotation.x=-Math.PI/2;w.position.set(m.pos.x+m.side.x*v.sg*l,z.y0+.12,m.pos.z+m.side.z*v.sg*l);w.scale.set(1.5,1,1);w.name="garda-medence";w.userData.noMerge=true;C.rangedAdd(w,300);
    for(let k=0;k<26;k++){pp.push(w.position.x,z.y0+.1,w.position.z);pf.push(k/26+C.r()*.03);}}
  if(pp.length){const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pp,3));g.setAttribute("aF",new THREE.Float32BufferAttribute(pf,1));const o=new THREE.Points(g,paraM);o.name="garda-para";o.frustumCulled=false;o.renderOrder=6;o.userData.noMerge=true;C.G.add(o);}
  C.stats.garda.vizeses=T.vizesesek.map(v=>Math.round(v.s*v.sg));
}
