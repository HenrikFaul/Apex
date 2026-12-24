/* Zárt autók (GT, hypercar, stock car, utcai) tisztítása betöltéskor: a valódi márkák matricái, emblémái és gumifeliratai
   eltűnnek, a gumi saját anyagot kap; a felirat a lib/kerek.js-ből jön. */
import * as THREE from "three";
import {CAR_PAINT} from "./livery-cars.js";

const MATRICA=/decal|stickers?|_banner|badge|emblem|numberplate|nuberplate|manufacturerplate|grille_log|(^|_)logos?(_|\d|\.|$)|driver_number|rim_?blur|ext_blur/i,
  BELSO=/^int_|interior|inside|steer|seets|gauge|_sw$|^sw_/i,
  GUMI=/(^|_)ty(re|res|re_inst)(_|\.|$|\d)|tyre_flex|tyre_-_wall|^tyre|^tire|wheel1a_tire/i;
/* ezeknél a kiolvasott anyagnevek félrevezetők */
const KIVETEL={"nissan-gtr-nismo-gt3":/^EXT_Rim_Decals(_(?!0$|6$|39$)\d+)?$/,"porsche-911-gt3r-991":/./,"huracan-sto":/./};
/* autónként: eltűnő anyagok, illetve amelyek alakja marad, de a képe helyett sima sötét / fém / tiszta üveg jön */
const TOBB={"audi-r8-lms-gt3":/^material$/,"bentley-gt3-pikes-peak":/Carbon1Details|CallipersCalliperB/,"acura-nsx-gt3":/^Caliper_Label$/,
"peugeot-9x8":/^boulon_(12|18|19|29|33|35|36|37|38|41|51|52|57|60|66)$/,
"ferrari-laferrari":/^Material\.113$/,"skyline-gtr-gt500":/^(material|Sparco)$/,"ford-gt-lm":/^chassi\.6$/},
  SOTET={"ferrari-499p":/^Bottom$/,"nissan-gtr-nismo-gt3":/^EXT_Rim_Decals_4$/,"peugeot-9x8":/^boulon_(28|58|69)$/},
  FEM={"audi-r8-lms-gt3":/Wheel1A_Rim/,"ferrari-laferrari":/^rim\.001$/,"ferrari-sf90-xx":/3DWheel1C/},
  UVEG={"ferrari-499p":/^Glass$/,"skyline-gtr-gt500":/^(Window2?|Glass_EEVEE_002)$/,"ford-gt-lm":/^(glass\.001|windscreen_ok\.1|door_rf_ok\.13|boot_ok\.8)$/,
"nissan-gtr-nismo":/^(d_)?glass$/,"nissan-gtr-nismo-gt3":/^EXT_Rim_Decals_(12|28)$/},
  PIROS={"audi-r8-lms-gt3":/OEM_Audi/,"ferrari-sf90-xx":/^phong1/};
/* orr-emblémák a kész autó saját terében (m): [anyag, x középtől, y tól-ig, z tól-ig]; a dobozban lévő háromszögek kimaradnak */
const JEL={"mercedes-amg-gt3-evo":[/Exterior_Details/,.185,.26,.63,-2.41,-2.27],"toyota-supra-gt":[null,.08,.40,.48,-2.12,-2.0]};
export function jelLe(wrap,id){
  const J=JEL[id];if(!J)return;wrap.updateMatrixWorld(true);const inv=wrap.matrixWorld.clone().invert(),v=new THREE.Vector3(),M=new THREE.Matrix4();
  wrap.traverse(o=>{if(!o.isMesh||Array.isArray(o.material)||J[0]&&!J[0].test(o.material.name))return;const g=o.geometry,P=g.attributes.position,I=g.index;if(!I)return;
    M.multiplyMatrices(inv,o.matrixWorld);const be=new Uint8Array(P.count);let n=0;
    for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(M);if(Math.abs(v.x)<J[1]&&v.y>J[2]&&v.y<J[3]&&v.z>J[4]&&v.z<J[5]){be[i]=1;n++;}}
    if(!n)return;
    let u=null;if(!J[0]){u=new Int32Array(P.count);const K=new Map();for(let i=0;i<P.count;i++){const k=P.getX(i)+"|"+P.getY(i)+"|"+P.getZ(i);if(!K.has(k))K.set(k,i);u[i]=K.get(k);}
      const f=i=>{while(u[i]!==i)i=u[i]=u[u[i]];return i};for(let i=0;i<I.count;i+=3){const a=f(I.getX(i)),b=f(I.getX(i+1));u[b]=a;u[f(I.getX(i+2))]=f(a);}
      const kint=new Set();for(let i=0;i<P.count;i++){u[i]=f(i);if(!be[i])kint.add(u[i]);}for(let i=0;i<P.count;i++)if(kint.has(u[i]))be[i]=0;}
    const ki=[];for(let i=0;i<I.count;i+=3){const a=I.getX(i),b=I.getX(i+1),c=I.getX(i+2);if(!(be[a]&&be[b]&&be[c]))ki.push(a,b,c);}
    if(ki.length<I.count){o.geometry=g.clone();o.geometry.setIndex(ki);}});
}
export function zartTisztit(root,id){
  const fest=CAR_PAINT[id]||[],kiv=KIVETEL[id],tobb=TOBB[id],sot=SOTET[id],fem=FEM[id],uv=UVEG[id],pir=PIROS[id],ki=[];let pm=null,gumi=null,sm=null,fm=null,um=null;const S=o=>new THREE.MeshPhysicalMaterial(o);
  root.traverse(o=>{if(!o.isMesh||Array.isArray(o.material))return;const m=o.material,n=m.name||"",t=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3;
    if(tobb&&tobb.test(n))return void ki.push(o);
    if(sot&&sot.test(n)){o.material=sm=sm||S({name:"sotet_zart",color:0x17181b,roughness:.6});return;}
    if(fem&&fem.test(n)){o.material=fm=fm||S({name:"rim_forma",color:0x34373d,roughness:.36,metalness:.8,side:THREE.DoubleSide});return;}
    if(pir&&pir.test(n)){o.material=pm=pm||S({name:"piros_zart",color:0xb3101a,roughness:.35,metalness:.1,clearcoat:.8,side:THREE.DoubleSide});return;}
    if(uv&&uv.test(n)){o.material=um=um||S({name:"glass_zart",color:0x0b0d10,roughness:.06,transparent:true,opacity:.42,depthWrite:false});return;}
    if(!(id==="nissan-gtr-nismo-gt3"&&n==="EXT_Rim_Decals_38")&&(fest.includes(n)||BELSO.test(n)||kiv&&kiv.test(n)))return;
    if((GUMI.test(n)||id==="nissan-gtr-nismo-gt3"&&n==="EXT_Rim_Decals_38")&&m.map){gumi=gumi||S({name:"tyre_forma",color:0x1d1d20,roughness:.9,metalness:0,envMapIntensity:.4});o.material=gumi;}
    else if(MATRICA.test(n)&&t<12000)ki.push(o);});
  for(const o of ki)o.parent.remove(o);
}
