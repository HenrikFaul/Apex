/* Tour de Tatras berendezése: házak, hidak, vízesés, állatok, kerítések, nézők. A tárgyak helye a lib/tatra-targyak.js adatfájlból jön.
   A modellek menetirányra néző oldala +X; a pálya sideSpot()-ja +Z-vel néz az útra, ezért fel(p)=p.rot-90°. */
import * as THREE from "three";
import {SZ,TS,TG,EL,EGY} from "./tatra-palya.js";
import {vaganyok,volgyhidak,gyaloghid,szarvasok,VASUT_MODELLEK} from "./tatra-vasut.js";
import {alagut,FELUL,befuto,kaszalok} from "./tatra-lipto.js";
import {huzott} from "./garda.js";
import {markaAnyag} from "./garda-halo.js";
import {birok} from "./alakok.js";
import {sm,zaj,tart,kep,legAnyag} from "./garda-kozos.js";
import {vizFuggony,permet} from "./helvetia-to.js";
/* név: [az út felőli kinyúlás, hátsó mélység, fél szélesség] m; ezek kapnak sík helyet és tiltják a fákat */
const HAZ={allomas:[2.4,6.8,8],viztorony:[1.8,3.4,1.8],koliba_zdiar:[3.9,12.1,14.5],koliba_podhale_a:[4.5,12,10.2],koliba_kis:[3.6,9.8,7.5],zdiar_haz_a:[1,7.6,7],zdiar_haz_c:[1.4,7.4,8.1],ronkhaz_kis:[.7,5.7,3.9],villa_a:[2.5,11.9,8.8],szallo:[2.5,14.3,18.4],templom:[4.2,10.5,15.6],kapolna:[3.1,8.5,3.5],altanka:[1,5.6,3.5],pajta:[1.4,6,4.1],bacowka:[.9,6.4,4.5],goral_haz_a:[2.4,12.6,5.8],goral_haz_b:[3.1,9.5,6.9],goral_haz_c:[1.9,7.9,7.3],goral_haz_d:[1.7,11.6,9],sajtosbode:[.8,3.3,3.1]};
/* név: [közeli példányok száma, közeli táv, láthatóság, kinyúlás] */
const KIS={gozmozdony:[1,140,1200,1.1],erdei_kocsi:[3,110,900,1.2],hatarjel:[2,40,300,.9],sziklafal_a:[3,90,900,2.7],sziklafal_c:[3,90,900,1.4],sziklafal_f:[3,90,900,3.1],sziklatomb_a:[4,30,240,1],sziklatomb_c:[4,40,300,1.2],sziklatomb_e:[4,45,420,1.8],legelokerites:[14,45,330,.2],fakerites:[8,45,330,.2],pad_asztal:[6,40,260,1],napernyo_fa:[3,45,320,1.9],szenaboglya_a:[4,60,520,1.7],tehen_a:[4,60,420,1.2],tehen_b:[4,60,420,1.2],boleny_a:[4,75,520,1.4],boleny_b:[4,75,520,1.3],boleny_c:[4,75,520,1],farakas:[2,50,320,1],viragladak:[3,30,200,.3],medve_all:[2,50,300,1.1],medve_kotalpon:[2,50,300,.7],kanyarnyil_sarga:[4,45,340,.1],molino_b:[4,45,320,.1],zaszlo_sk:[5,60,460,.2],zaszlo_tdt:[5,60,460,.2],tabla_hod:[1,60,220,.1],sin:[8,40,360,0],felsovezetek:[4,50,600,0],megallo_villamos:[1,60,420,.1]};
const EGYEB=["racshid","racshid_veg","racshid_veg_b","viadukt_iv","viadukt_piller_4","viadukt_hidfo","hatarkapu","celkapu_11","vizeses","kis_vizeses","sas"],t_=n=>"t_"+n;
/* telefonon csak a kapuk, a híd, a vízesés és a koliba kap közeli modellt: 24 MB helyett 10 */
const KIEMELT=new Set(["alagut_portal","gozmozdony","koliba_zdiar","racshid","racshid_veg","racshid_veg_b","hatarkapu","celkapu_11"]);
const CSAK2=new Set(["racshid_veg","racshid_veg_b","viadukt_iv","viadukt_piller_4","viadukt_hidfo","hatarkapu","vizeses","kis_vizeses","templom","sziklafal_a","sziklafal_c","sziklafal_f","hatarjel","sin","zdiar_haz_a","zdiar_haz_c"]),CSAK3=new Set(["bacowka","megallo_villamos"]),CSAK1=new Set(["goral_haz_a","goral_haz_b","goral_haz_c","goral_haz_d","sajtosbode","medve_kotalpon"]),
  NEM1=new Set([...["racshid_veg","racshid_veg_b","viadukt_iv","viadukt_piller_4","viadukt_hidfo","hatarkapu","vizeses","kis_vizeses","sziklafal_c","sziklafal_f","hatarjel","sin","felsovezetek","megallo_villamos","szallo","villa_a","zdiar_haz_a","zdiar_haz_c","zaszlo_sk"]]);
export const tatraModellek=(mobil,sz=2)=>(sz===4?[...CSAK4]:[...Object.keys(HAZ),...Object.keys(KIS),...EGYEB,...(sz===3?VASUT_MODELLEK:[])]).filter(n=>sz===4||!VASUT4.has(n)&&(sz===1?!NEM1.has(n):!CSAK1.has(n)&&!(sz===3?CSAK2:CSAK3).has(n))).flatMap(n=>mobil&&!KIEMELT.has(n)?[t_(n)+"_lod1"]:[t_(n),t_(n)+"_lod1"]);
/* a 4. szakasz teljes modellsora */
const CSAK4=new Set("pajta legelokerites boleny_a boleny_b boleny_c sas ronkhaz_kis bacowka szenaboglya_a tehen_a tehen_b molino_b kanyarnyil_sarga sziklatomb_a sziklatomb_c sziklatomb_e sziklafal_a zaszlo_sk zaszlo_tdt medve_all medve_kotalpon koliba_podhale_a koliba_zdiar koliba_kis pad_asztal napernyo_fa farakas altanka tabla_hod zdiar_haz_a zdiar_haz_c fakerites viragladak sin gozmozdony erdei_kocsi allomas viztorony alagut_portal racshid celkapu_11 szarvas_bika szarvas_tehen".split(" ")),VASUT4=new Set(["gozmozdony","erdei_kocsi","allomas","viztorony"]);
const JEL=[];
export const tatraJel=T=>JEL.forEach((m,i)=>{m.emissiveIntensity=T<3&&T>=i*.52?1.35:0;});
const fel=p=>p.rot-Math.PI/2;
/* adatsor -> {x,y,z,rot,s} */
const sor=n=>{const a=TG.TARGY[n]||[],l=[];for(let i=0;i<a.length;i+=5)l.push({x:a[i]/10+EL[0],z:a[i+1]/10+EL[2],y:a[i+2]/10+EL[1],rot:a[i+3]/100,s:a[i+4]/100});return l;};
export async function tervez(C,T){
  const E=C.W/2;T.kerti=[];T.nagyko=[];T.haz={};T.kis={};
  /* a játék útja 1,3 m-rel szélesebb a valódinál: ami belógna, kijjebb kerül */
  if(SZ===3)T.sinek=vaganyok.terv(C,T);if(SZ===4)FELUL.terv(C,T);
  const ki=(p,k,min)=>{const[d,q]=T.ut(p.x,p.z);if(q<0||d-k>=min)return p;const m=C.samples[q],e=C.sides[q],o=(p.x-m.x)*e.x+(p.z-m.z)*e.z>0?1:-1,t=min+k-d;p.x+=e.x*o*t;p.z+=e.z*o*t;return p;};
  for(const n in HAZ){const[el,ha,fsz]=HAZ[n];T.haz[n]=sor(n).map(p=>ki(p,el*p.s,E+3.2)).filter(p=>{const cx=(el-ha)/2*p.s,x=p.x+Math.cos(p.rot)*cx,z=p.z-Math.sin(p.rot)*cx,a=(el+ha)/2*p.s,R=Math.max(a,fsz*p.s);
    if(T.foglalt.some(f=>f.h&&(f.x-x)**2+(f.z-z)**2<(f.r+Math.min(a,fsz*p.s))**2*.72))return false; /* egymásba érő adatpontok közül egy marad */
    T.foglalt.push({x,z,r:R,h:1});T.sik.push([x,z,R*.92,p.y-.05,9]);return true;});await C.szunet();if(!C.el())return;}
  for(const n in KIS){T.kis[n]=sor(n).map(p=>ki(p,KIS[n][3]*p.s,n==="kanyarnyil_sarga"||n==="molino_b"?E+2.55:E+2.9));await C.szunet();if(!C.el())return;}
  for(const n of["sziklafal_a","sziklafal_c","sziklafal_f"])for(const p of T.kis[n])T.foglalt.push({x:p.x,z:p.z,r:5*p.s});
  for(const n of["tehen_a","tehen_b","boleny_a","boleny_b","boleny_c","szenaboglya_a","napernyo_fa","pad_asztal"])for(const p of T.kis[n])T.foglalt.push({x:p.x,z:p.z,r:3.2});
  for(const p of T.kis.felsovezetek)for(const q of[-24,-12,0,12,24])T.foglalt.push({x:p.x+Math.sin(p.rot)*q,z:p.z+Math.cos(p.rot)*q,r:6});
  if(SZ===3||SZ===4)szarvasok.terv(C,T);if(SZ===4)kaszalok(C,T);if(SZ!==2)return;
  /* vízesések: a sziklafal a hegyoldalba ül */
  T.viz1=(()=>{const p=ki(sor("vizeses")[0],5.4,E+3.4);p.rot+=.12;p.y=C.sampleAt(TS.vizeses).pos.y-.2;return p;})();T.viz2=(()=>{const p=C.sideSpot(TS.hatar+3,-1,E+9+6.4);return{x:p.x,z:p.z,y:C.sampleAt(TS.hatar).pos.y-4.4,rot:fel(p)};})();
  for(const[p,a]of[[T.viz1,18],[T.viz2,10]]){T.foglalt.push({x:p.x-Math.cos(p.rot)*a*.45,z:p.z+Math.sin(p.rot)*a*.45,r:a});}
}
const rajz=(b,h,fn)=>{const c=document.createElement("canvas");c.width=b;c.height=h;fn(c.getContext("2d"),b,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;};
const A={};const any=(k,f)=>A[k]||(A[k]=tart(f()));
const horgany=()=>any("h",()=>new THREE.MeshStandardMaterial({color:0xa4abae,roughness:.44,metalness:.55,side:THREE.DoubleSide})),kofal=()=>any("k",()=>new THREE.MeshStandardMaterial({map:kep("kofal"),normalMap:kep("kofal-n",false),color:0xc4c4c0,roughness:.95,side:THREE.DoubleSide}));
/* Podhale több ezer háza: távolról egyszerű, meredek tetős tömeg; közelről eltűnik, ott a részletes modell áll */
const TOMEG={goral_haz_a:[12.4,0,6.2],goral_haz_b:[9.8,1,4.6],goral_haz_c:[7.8,1,3.2],goral_haz_d:[12.8,1,5.4],pajta:[4.6,1,2.4],ronkhaz_kis:[5.6,1,2.6]};
const KOZEL={value:0};
function tavoliHazak(C,T){KOZEL.value=C.low?255:550; /* ennél közelebb a részletes modell látszik */
  const geo=h=>{const p=[],c=[],ix=[],F=(l,k)=>{const v=p.length/3;for(const q of l){p.push(...q);c.push(...k);}ix.push(v,v+1,v+2);if(l.length>3)ix.push(v,v+2,v+3);},a=.44,te=.56,f=[.20,.125,.075],w=[.17,.105,.062],o=[.075,.062,.055];
    /* gerinc Z mentén; h: eresz magassága a teljes magassághoz */
    F([[a,0,a],[a,0,-a],[a,h,-a],[a,h,a]],f);F([[-a,0,-a],[-a,0,a],[-a,h,a],[-a,h,-a]],w);F([[-a,0,a],[a,0,a],[a,h,a],[-a,h,a]],w);F([[a,0,-a],[-a,0,-a],[-a,h,-a],[a,h,-a]],f);F([[-a,h,a],[a,h,a],[0,.97,a]],f);F([[a,h,-a],[-a,h,-a],[0,.97,-a]],f);
    F([[te-.02,h-.07,te-.06],[te-.02,h-.07,-te+.06],[0,1,-te+.06],[0,1,te-.06]],o);F([[-te+.02,h-.07,-te+.06],[-te+.02,h-.07,te-.06],[0,1,te-.06],[0,1,-te+.06]],o);
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("color",new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();return g;};
  const m=any("tz",()=>{const q=legAnyag(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92,side:THREE.DoubleSide}),"tathaz"),f=q.onBeforeCompile;q.onBeforeCompile=s=>{s.uniforms.uKozel=KOZEL;f(s);s.vertexShader="uniform float uKozel;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n transformed*=step(uKozel,distance(cameraPosition.xz,instanceMatrix[3].xz));");};return q;}),D=new THREE.Object3D(),cs=new Map();
  for(const n in TOMEG)for(const p of T.haz[n]){const k=Math.floor(p.x/900)+","+Math.floor(p.z/900)+","+TOMEG[n][2];(cs.get(k)||cs.set(k,[]).get(k)).push([p,n]);}
  const gs={};for(const l of cs.values()){const n0=l[0][1],g=gs[n0]||(gs[n0]=geo(TOMEG[n0][2]/TOMEG[n0][0])),o=new THREE.InstancedMesh(g,m,l.length);
    l.forEach(([p,n],i)=>{const[el,ha,fsz]=HAZ[n],[H,z]=TOMEG[n],k=.86*p.s,cx=(el-ha)/2*p.s,a=(el+ha)*k,b=2*fsz*k;D.position.set(p.x+Math.cos(p.rot)*cx,p.y-.4,p.z-Math.sin(p.rot)*cx);D.rotation.set(0,p.rot+(z?0:Math.PI/2),0);D.scale.set(z?a:b,H*.94*p.s,z?b:a);D.updateMatrix();o.setMatrixAt(i,D.matrix);});
    o.name="tatra-tavolihaz";o.userData.noMerge=true;o.computeBoundingSphere();C.rangedAdd(o,C.low?1900:3600);}
}
const MARKA=[["VELTRA","#0d1014","#ffffff","#c8202c"],["TOUR DE TATRAS","#7a1420","#f4e6c4","#d8a840"],["OKTAN+","#f1efe9","#c8202c","#111111"],["STRADA","#16181b","#e8c020","#e8c020"],["ALPENRING","#1b2a4a","#ffffff","#e8702a"],["NORDWALD","#f1efe9","#1f5a3a","#1f5a3a"],["VOLTRIC","#0e1c3a","#ffffff","#58b0f0"],["HENRISLABS","#101318","#ff0000","#ff0000"]];
export async function berendez(C,T){
  const{sideSpot,sampleAt,W,low,curv,signedCurv,segLen,N,trackLen:L}=C,E=W/2,r=C.rng(0x7a72a),St=C.stats.dolomiti,nep=[];
  const kint=(n,l,o,tav,cel)=>{if(l.length&&C.hasModel(t_(n)+"_lod1"))C.putCells(l,q=>C.modelMesh(t_(n),q,o),tav);};
  let db=0;for(const n in HAZ){db+=T.haz[n].length;kint(n,T.haz[n],SZ===1?{kozel:low?2:3,tav:low?48:80,shadow:!low}:{kozel:low?2:4,tav:low?45:n==="szallo"||n==="koliba_zdiar"?150:95,shadow:!low},SZ===1?low?260:560:low?1300:2600);}St.hazak=db;if(SZ===1)tavoliHazak(C,T);await C.szunet();if(!C.el())return;
  for(const n in KIS){const[k,t,R]=KIS[n];kint(n,T.kis[n].map(p=>({...p,y:T.fold(p.x,p.z)+(n==="sin"?.02:n==="felsovezetek"?0:-.03)})),{kozel:low?Math.ceil(k/2):k,tav:low?t*.6:t,shadow:!low&&R>300},low?R*.7:R);}
  /* ---------- kapuk: rajt lámpákkal, cél, határ ---------- */
  const kapu=(n,s,m)=>{const q=sampleAt(s),rot=Math.atan2(-q.tan.x,-q.tan.z);if(C.hasModel(t_(n)))C.rangedAdd(C.modelMesh(t_(n),[{x:q.pos.x,y:q.pos.y,z:q.pos.z,rot,s:m}],{shadow:!low}),1500);return[q,rot];};
  if(SZ===2)kapu("hatarkapu",TS.hatar+30,1.14);for(const h of EGY?C.hatar:[])kapu("celkapu_11",h,1.04);if(!EGY||SZ===4)kapu("celkapu_11",TS.cel,1.04);
  if(!EGY||SZ===1){const[m,rot]=kapu("celkapu_11",TS.rajt,1.04),g=new THREE.Group();g.position.copy(m.pos);g.rotation.y=rot;g.name="uj-rajtkapu";g.userData.noMerge=true;C.G.add(g);JEL.length=0;const k=new THREE.CircleGeometry(.23,20),h=new THREE.Mesh(new THREE.BoxGeometry(4.5,1.3,.16),any("jh",()=>new THREE.MeshStandardMaterial({color:0x0c0d0f,roughness:.5})));h.position.set(0,5.35,.72);g.add(h);
   for(let i=0;i<5;i++){const lm=new THREE.MeshStandardMaterial({color:0x3a0303,roughness:.3,emissive:0xff0000,emissiveIntensity:0});JEL.push(lm);for(const y of[5.65,5.05]){const l=new THREE.Mesh(k,lm);l.position.set(-1.72+i*.86,y,.81);l.userData.noMerge=true;g.add(l);C.floodHeads.push(l);}}tatraJel(0);}
  if(SZ===3)vaganyok.epit(C,T,St);if(SZ!==2){volgyhidak(C,T,kofal(),SZ===4?TS.hidak:SZ===1?[[TS.hidA,TS.hidB],[TS.hidC,TS.hidD],[TS.hidE,TS.hidF]]:[[TS.hidA,TS.hidB],[TS.hidC,TS.hidD]]);gyaloghid(C,T,kofal(),any("tb",()=>markaAnyag(MARKA)));if(SZ>=3)szarvasok.epit(C,T);if(SZ===4){T.ko=kofal();alagut(C,T);FELUL.epit(C,T,horgany());}}
  /* ---------- határhíd: rácsos tartó két oldalt, alatta patak ---------- */
  if(SZ===2){const l=[],v=[],w=[],a=TS.hatar-18,b=TS.hatar+24,H=4.5*1.25;for(const sg of[-1,1]){for(let s=a+H/2;s<b;s+=H){const p=sideSpot(s,sg,E+2.42);l.push({x:p.x,y:p.y-.02,z:p.z,rot:fel(p),s:1.25});}for(const[s,e]of[[a,-1],[b,1]]){const p=sideSpot(s,sg,E+2.42);(e*sg>0?v:w).push({x:p.x,y:p.y-.02,z:p.z,rot:fel(p),s:1.25});}}
   for(const[n,q]of[["racshid",l],["racshid_veg",v],["racshid_veg_b",w]])if(C.hasModel(t_(n)))C.rangedAdd(C.modelMesh(t_(n),q,{shadow:!low}),700);
   const m=sampleAt(TS.hatar+3),g=new THREE.PlaneGeometry(190,8,40,1);g.rotateX(-Math.PI/2);const p=g.attributes.position,n=C.hullam;/* a híd alatt vízszintes, kijjebb a terepre simul, a végén elkeskenyedik */
   const kz=x=>5*Math.sin(x*.035),mel=x=>{const z=kz(x);return T.fold(m.pos.x+m.side.x*x+m.tan.x*z,m.pos.z+m.side.z*x+m.tan.z*z)+.10-(m.pos.y-4.3);};
   for(let i=0;i<p.count;i++){const x=p.getX(i),a=Math.abs(x),f=sm(24,40,a);p.setZ(i,p.getZ(i)*(1-.85*sm(35,92,a))+kz(x));if(f>0){let y=0;for(let q=24;q<=a;q+=6)y=Math.min(y,mel(Math.sign(x)*q));p.setY(i,f*(x>0?Math.min(0,Math.max(y,mel(x))):Math.max(0,mel(x))));}}g.computeVertexNormals();
   const o=new THREE.Mesh(g,any("pt",()=>{n.wrapS=n.wrapT=THREE.RepeatWrapping;const t=n.clone();t.repeat.set(24,1);t.needsUpdate=true;return new THREE.MeshStandardMaterial({color:0x24383a,roughness:.14,metalness:0,normalMap:t,envMapIntensity:1.4});}));o.position.set(m.pos.x,m.pos.y-4.3,m.pos.z);o.rotation.y=Math.atan2(-m.side.z,m.side.x);o.name="water";o.userData.noMerge=true;C.rangedAdd(o,600);C.anims.push(t=>{o.material.normalMap.offset.x=-t*.16%1;});}
  /* ---------- viadukt a szurdok falán ---------- */
  if(SZ===2){const M=1.12,K=8.96*M,a=TS.viaduktA,b=TS.viaduktB,n=Math.floor((b-a)/K),iv=[],pi=[],hf=[];for(let i=0;i<=n;i++){const q=(s,e=0)=>{const m=sampleAt(s);return{x:m.pos.x,y:m.pos.y-.36,z:m.pos.z,rot:Math.atan2(-m.tan.x,-m.tan.z)+e,s:M};};if(i<n)iv.push(q(a+(i+.5)*K));pi.push(q(a+i*K));if(!i)hf.push(q(a,0));if(i===n)hf.push(q(b,Math.PI));}
   for(const[nn,q]of[["viadukt_iv",iv],["viadukt_piller_4",pi],["viadukt_hidfo",hf]])if(C.hasModel(t_(nn)+"_lod1"))C.rangedAdd(C.modelMesh(t_(nn),q,{shadow:!low,kozel:low?5:q.length,tav:120}),1500);
   for(const sg of[-1,1])huzott(C,a-14,b+14,sg,[[E+2.42,-.3],[E+2.36,.86],[E+2.28,.88],[E+2.28,1.04],[E+3.02,1.04],[E+3.02,.88],[E+2.94,.86],[E+2.98,-.5]],kofal(),{name:"tatra-mellved",tav:900,lep:4.9,uv:.32});}
  await C.szunet();if(!C.el())return;
  /* ---------- vízesések: sziklafal-modell, előtte hulló víz és permet ---------- */
  if(SZ===2)for(const[n,p,sz,m]of[["vizeses",T.viz1,8,1.05],["kis_vizeses",T.viz2,2.6,1]]){if(!C.hasModel(t_(n)+"_lod1"))continue;const G=C.modelMesh(t_(n),[{...p,s:m}],{kozel:1,tav:low?130:260,shadow:!low});C.rangedAdd(G,2200);
    /* a fal legkijjebb álló pontja magasságsávonként, a vízsugár sávjában */
    const pr=new Map(),B=1.5;G.children[0].geometry.computeBoundingBox();const q=G.children[0].geometry.attributes.position;for(let i=0;i<q.count;i++){if(Math.abs(q.getZ(i))>sz*.45)continue;const k=Math.floor(q.getY(i)/B),x=q.getX(i);if(k<0)continue;if(x>(pr.get(k)??-1e9))pr.set(k,x);}
    const ks=[...pr.keys()].sort((a,b)=>b-a);let top=ks[0];while(top>4&&(pr.get(top)??-1e9)+1.6<(pr.get(top-2)??1e9))top--;const l=[];let ki=-1e9;for(let k=top;k>=ks[ks.length-1];k--){ki=Math.max(ki+.06,Math.min(ki<-1e8?1e9:ki+1.1,(pr.get(k)??ki)+.30));l.push([(k+.6)*B*m,ki*m]);}for(let i=l.length-2;i>=0;i--)l[i][1]=Math.max(l[i][1],l[i+1][1]-(l[i][0]-l[i+1][0])*.5);
    const g=new THREE.Group();g.position.set(p.x,p.y,p.z);g.rotation.y=p.rot;g.name="tatra-"+n+"-uj-";g.userData.noMerge=true;g.add(vizFuggony(l,sz*.42,sz*.85));const f=l[l.length-1];g.add(permet(C,{x:f[1],y:f[0],sz:sz*2.2,ki:n==="vizeses"?17:9,h:n==="vizeses"?13:5,db:low?70:n==="vizeses"?230:90}));C.rangedAdd(g,2200);}
  /* ---------- szalagkorlátok: külső ívek, meredek oldalak; építési kerítés helyén hirdetősor ---------- */
  const vedo=(s,sg)=>TG.VEDO.some(v=>v[2]===sg&&s>v[0]&&s<v[1]),hid=SZ===4?s=>TS.hidak.some(h=>s>h[0]-10&&s<h[1]+10)||s>TS.alagutA-2&&s<TS.alagutB+2:SZ===1?s=>s>TS.hidA-10&&s<TS.hidB+10||s>TS.hidC-10&&s<TS.hidD+10||s>TS.hidE-10&&s<TS.hidF+10:SZ===3?s=>s>TS.hidA-10&&s<TS.hidB+10||s>TS.hidC-10&&s<TS.hidD+10:s=>s>TS.hatar-22&&s<TS.hatar+28||s>TS.viaduktA-16&&s<TS.viaduktB+16,falu=s=>SZ===4?s>TS.peter-700&&s<TS.peter+900||s>TS.pribylina-300&&s<TS.pribylina+1500:SZ===1?s<6400||s>TS.poronin&&s<13300||s>14800&&s<18600||s>TS.jurgow&&s<23200:SZ===3?s<1500||s>TS.smokovec-300&&s<TS.smokovec+2500:s>TS.zdiar-2200&&s<TS.zdiar+4400||s>TS.lomnica-300;
  /* rajt, cél és szakaszkapuk: a kapu két oldalán a szomszéd szakaszban is ugyanaz a korlát és hirdetősor áll */
  const kapuk=[...(EGY&&SZ>1?[]:[[TS.rajt-120,TS.rajt+150]]),...(EGY&&SZ<4?[]:[[TS.cel-220,L]]),...(EGY?C.hatar.map(h=>[h-215,h+215]):[])],hird=[...(EGY&&SZ>1?[]:[[TS.rajt-60,TS.rajt+130]]),...(EGY&&SZ<4?[]:[[TS.cel-210,TS.cel+40]]),...(EGY?C.hatar.map(h=>[h-54*3.9,h+50*3.9+4]):[])].flatMap(q=>[[...q,-1],[...q,1]]),vedoSor=EGY?TG.VEDO.filter(v=>!C.hatar.some(h=>v[1]>h-215&&v[0]<h+205)):TG.VEDO;
  const mi=(s,sg)=>{if(hid(s))return"";const i=Math.round(s/segLen)%N,kul=curv[i]>.0075&&(signedCurv[i]>0?1:-1)===sg,v=T.szelv(s,sg);return kapuk.some(k=>s>k[0]&&s<k[1])||kul||vedo(s,sg)||v.up<-1.9&&!falu(s)?"s":"";};
  const kar=[];for(const sg of[-1,1]){const V=[];for(let q=0;q<L;q+=9.75)V.push(mi(q,sg));for(let i=1;i<V.length-1;i++)if(!V[i]&&V[i-1]&&V[i+1]&&!hid(i*9.75))V[i]=V[i-1];for(let i=0;i<V.length;){let j=i;while(j<V.length&&j-i<14&&V[j]===V[i])j++;if(V[i]){const a=i*9.75,e=Math.min(L-.1,j*9.75);huzott(C,a,e,sg,[[E+2.36,.38],[E+2.28,.46],[E+2.36,.54],[E+2.36,.58],[E+2.28,.66],[E+2.36,.74]],horgany(),{name:"tatra-korlat",tav:low?420:700,lep:4.9});for(let q=a;q<e;q+=3.25)kar.push(sideSpot(q,sg,E+2.5));}i=j;}}
  const sok=(g,m,l,tv,nev)=>{const D=new THREE.Object3D();C.putCells(l,q=>{const o=new THREE.InstancedMesh(g,m,q.length);q.forEach((p,i)=>{D.position.set(p.x,p.y,p.z);D.rotation.set(0,p.rot||0,0);D.updateMatrix();o.setMatrixAt(i,D.matrix);});o.name=nev;o.receiveShadow=true;o.userData.noMerge=true;o.computeBoundingSphere();return o;},tv);};
  {const g=new THREE.BoxGeometry(.11,1.05,.14);g.translate(0,.26,0);sok(g,horgany(),kar,300,"tatra-karo");}
  /* hirdetősor a korláton: rajt, védett kanyarok, cél */
  {const p=[],u=[],ix=[];for(const[a,b,sg]of[...hird,...vedoSor])for(let s=a,h=EGY?C.hatar.find(h=>a<h&&b>h):0;s<Math.min(b-4,L-5);s+=3.9){const v=p.length/3,k=(Math.floor(h?(s-h)/3.9+200.5:s/3.9)*5+3)%8;for(const[q,h]of[[s+.05,.05],[s+3.85,.05],[s+.05,.98],[s+3.85,.98]]){const m=sampleAt(q),l=sg*(E+2.05);p.push(m.pos.x+m.side.x*l,m.pos.y+C.bankY(m.idx,sg*(E+2))+h,m.pos.z+m.side.z*l);}
     u.push(sg>0?1:0,1-(k+1)/8,sg>0?0:1,1-(k+1)/8,sg>0?1:0,1-k/8,sg>0?0:1,1-k/8);sg<0?ix.push(v,v+1,v+2,v+1,v+3,v+2):ix.push(v,v+2,v+1,v+1,v+2,v+3);}
   const q=new THREE.BufferGeometry();q.setAttribute("position",new THREE.Float32BufferAttribute(p,3));q.setAttribute("uv",new THREE.Float32BufferAttribute(u,2));q.setIndex(ix);q.computeVertexNormals();const o=new THREE.Mesh(q,any("tb",()=>markaAnyag(MARKA)));o.name="tatra-reklam";o.userData.noMerge=true;C.G.add(o);}
  await C.szunet();if(!C.el())return;
  /* ---------- nézők: a csomag csoportjai, rajt és cél ---------- */
  const allo=(x,z,row=2)=>{const[d,q]=T.ut(x,z);if(EGY&&q>=0&&C.hatar.some(h=>Math.abs(q*segLen-h)<170))return;if(d>E+3.1&&T.szabad(x,z,.3))nep.push({x,y:T.fold(x,z),z,row});},kd=low?3:6;
  const NEZO=TG.NEZO;for(let i=0;i<NEZO.length;i+=2)for(let k=0;k<kd;k++)allo(NEZO[i]/10+EL[0]+(r()-.5)*5,NEZO[i+1]/10+EL[2]+(r()-.5)*5,r()<.75?2:4);
  for(const[a,b,n]of[[TS.rajt+20,150,320],[TS.cel-60,190,420],...(SZ===1?[[TS.gyalog-70,80,70],[TS.poronin,130,60],[8590,75,220],[TS.bukowina+230,200,150],[17000,260,120],[TS.boleny2+60,90,60],[TS.jurgow+400,300,110]]:SZ===4?[[TS.gyalog-60,70,80],[TS.koliba,110,150],[TS.vychodna-120,90,60],[TS.peter+60,170,130],[TS.pribylina+260,260,150],[TS.zarandok,130,220],[TS.cel+40,150,260]]:SZ===3?[[TS.smokovec+900,700,260],[TS.gyalog-60,70,70],[TS.hagy,160,70],[TS.mengusovce,200,110]]:[[TS.zdiar,150,160],[TS.hatar+70,60,60]])])for(let i=0;i<n*(low?.45:1);i++){const s=Math.min(L-6,Math.max(4,a+(r()+r()-1)*b));if(hid(s))continue;const p=sideSpot(s,r()<.5?1:-1,E+3.3+Math.pow(r(),2)*7);allo(p.x,p.z,r()<.75?2:4);}
  C.putCrowd(nep,41);St.nep=nep.length;
  C.foglalt=T.foglalt;C.alag=hid;C.tiltott=()=>false;birok({...C,stats:{garda:St}},{...T,szelv:(s,sg)=>({...T.szelv(s,sg),e:{cl:0}})});await C.szunet();if(!C.el())return;
  if(SZ===4){const m=T.kis.gozmozdony[0];befuto(C,T,m&&{...m,y:T.fold(m.x,m.z)},sok);}
  /* ---------- helységnévtáblák ---------- */
  {const NEV={podspady:"Podspády",zdiar:"Ždiar",kotlina:"Tatranská Kotlina",lomnica:"Tatranská Lomnica",smokovec:"Starý Smokovec",hagy:"Vyšné Hágy",mengusovce:"Mengusovce",zakopane:"Zakopane",poronin:"Poronin",bukowina:"Bukowina Tatrzańska",jurgow:"Jurgów",peter:"Liptovský Peter",pribylina:"Pribylina"},PL=SZ===1,pg=new THREE.CylinderGeometry(.04,.04,2.5,8);pg.translate(0,1.05,0);for(const[n,s,sg]of TG.NEVTABLA){if(!NEV[n]||SZ===4&&n==="zakopane")continue;const p=sideSpot(s,sg,E+3.6),g=new THREE.Group(),sz=n.length>6?2.7:1.7,q=sampleAt(s);g.position.set(p.x,T.fold(p.x,p.z),p.z);g.rotation.y=Math.atan2(-q.tan.x,-q.tan.z);g.name="tatra-tabla-uj-";g.userData.noMerge=true;
     const t=new THREE.Mesh(new THREE.PlaneGeometry(sz,.62),new THREE.MeshStandardMaterial({roughness:.5,side:THREE.DoubleSide,map:rajz(sz*190|0,118,(x,b,h)=>{x.fillStyle=PL?"#0c6a3c":"#fff";x.fillRect(0,0,b,h);x.strokeStyle=PL?"#fff":"#111";x.lineWidth=5;x.strokeRect(7,7,b-14,h-14);x.fillStyle=PL?"#fff":"#111";x.font="600 52px Arial";x.textAlign="center";x.textBaseline="middle";x.fillText(NEV[n],b/2,h/2+3,b-36);})}));t.position.set(0,2.0,.05);g.add(t);for(const e of[-1,1]){const o=new THREE.Mesh(pg,horgany());o.position.x=e*sz*.36;g.add(o);}C.rangedAdd(g,260);}}
  /* ---------- köröző sasok ---------- */
  if(C.hasModel("t_sas_lod1"))sor("sas").forEach((p,i)=>{const g=new THREE.Group();g.add(C.modelMesh("t_sas",[{x:0,y:0,z:0,rot:0}],{shadow:false}));g.name="tatra-sas-uj-";g.userData.noMerge=true;C.G.add(g);const R=26+i*5,y=Math.max(p.y,T.racs(p.x,p.z)+32);C.anims.push(t=>{const a=t*.16+i*2.1;g.position.set(p.x+Math.cos(a)*R,y+3*Math.sin(t*.13+i),p.z+Math.sin(a)*R);g.rotation.set(0,-a,-.22,"YXZ");});});
  /* kerti fák a házak körül */
  for(const n of["zdiar_haz_a","zdiar_haz_c","ronkhaz_kis","villa_a","goral_haz_a","goral_haz_c"])for(const h of T.haz[n]){if(SZ===1&&r()<.6)continue;const a=r()*6.28,R=HAZ[n][2]+4+r()*7,x=h.x+Math.cos(a)*R,z=h.z+Math.sin(a)*R;if(T.ut(x,z)[0]>E+7&&T.szabad(x,z,1.2))T.kerti.push([x,z,.5+r()*.35]);}
}
