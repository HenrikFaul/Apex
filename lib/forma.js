/* Forma-autók tisztítása betöltéskor: a modellek textúráiban valódi márkák vannak, ezek nem látszhatnak.
   A matricák eltűnnek, a karosszéria festhető, a gumi, a felni és a karbon saját anyagot kap. */
import * as THREE from "three";

/* festendő karosszéria modellenként */
const FEST={"2001-minardi-ps01":/^(Sponsor|WCCARBODY)$/,"2008-mclaren-mp423":/^(side_left|side_right|front_nose)$/,"2009-ferrari-f60":/^car_chassis/,
"2018-ferrari-sf71h":/^(Body|Rear_Wing|Front_Wing|frontb|Sides)\.001$/,"2018-renault-rs18":/^lotus_paint$/,"2021-redbull-rb16b":/^redbull_paint$/,
"2026-audi-r26":/^sauber_paint/,"2026-cadillac-mac-26":/^gm_cadillac_paint$/,"2026-ferrari-sf-26":/^sf25_paints$/,"2026-redbull-rb22":/^redbull_paint/,
"ferrari-f1-2019":/^Main$/,"mclaren-mcl38":/^BODY$/,"redbull-rb20":/^BODY$/,"redbull-rb19":/^Full_Body_Baked$/,"ferrari-sf23":/^Body_PBR_Material$/,
"formula-e-gen4":/^(2022_Chassis_CF[12]|ST_White)$/};
const BELSO=/^(int_|sw_|stw|seat)|_sw_|steer|cockpit|cpit|cinture/i,
  MATRICA=/decal|sticker|stiker|number|logo|badge|shields|rim_?blur|_blur$|rim_covers|rb_paint|^Wheel_Cap$|^EXT_HR$/i,
  GUMI=/^(tire|tyre|tread|sidewall|side$|gp_2009_(tread|tyres)|RSS_T1|Material #2[79])/i,
  /* egyetlen textúrán a festék és a karbon/gumi: csak a színes képpontok kapják a festést (lib/livery.js) */
  VEGYES=/^(Main|Full_Body_Baked|Body_PBR_Material)$/,
  FELNI=/^(Brembo_Cal|PS01_Cal|brake|brake\.001|calliper(_0)?|EXT_Caliper\.001)$|^FLASKS$|FIX_ROUE|wheel_hub|gp_2009_hub|f60_cover$|^rim(\.|_alpha)|oz_racing|_rims$|EXT_Rim2/i,
  KARBON=/carbon|susbody|suspcar|2022_Chassis_M_DARK/i;

let szovet=null,feher=null;
function karbonKep(){
  if(szovet)return szovet;const c=document.createElement("canvas");c.width=c.height=64;const x=c.getContext("2d"),s=16;
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){const o=((i+j)%4)<2,g=o?x.createLinearGradient(i*s,0,(i+1)*s,0):x.createLinearGradient(0,j*s,0,(j+1)*s);g.addColorStop(0,"#15171a");g.addColorStop(.5,o?"#2e3237":"#1c1e22");g.addColorStop(1,"#101214");x.fillStyle=g;x.fillRect(i*s,j*s,s,s);}
  szovet=new THREE.CanvasTexture(c);szovet.wrapS=szovet.wrapT=THREE.RepeatWrapping;szovet.colorSpace=THREE.SRGBColorSpace;szovet.anisotropy=8;szovet.userData.shared=true;return szovet;
}
function egyszinu(){if(!feher){feher=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);feher.colorSpace=THREE.SRGBColorSpace;feher.needsUpdate=true;feher.userData.shared=true;}return feher;}
/* Segédtestek, amelyeknek nem szabad látszaniuk: a kereket eltakaró fekete hengerek és a teljesen átlátszó élvonalak */
export function segedKi(root){const ki=[];root.traverse(o=>{if(o.isMesh&&!Array.isArray(o.material)&&(/CAR_VOID/.test(o.material.name||"")||o.material.transparent&&o.material.opacity===0))ki.push(o);});for(const o of ki)o.parent.remove(o);}
export const formaE=id=>!!FEST[id];
export function formaTisztit(root,id){
  const fest=FEST[id];if(!fest)return;
  const S=o=>new THREE.MeshPhysicalMaterial(o),uj={ // autónként négy közös anyag
    paint:S({name:"paint_forma",map:egyszinu(),roughness:.3,metalness:.1,clearcoat:.45,side:THREE.DoubleSide}),
    gumi:S({name:"tyre_forma",color:0x1d1d20,roughness:.9,metalness:0,envMapIntensity:.4}),
    felni:S({name:"rim_forma",color:0x5b6068,roughness:.38,metalness:.5,side:THREE.DoubleSide}),
    karbon:S({name:"carbon_forma",map:karbonKep(),roughness:.5,metalness:0,clearcoat:.25,clearcoatRoughness:.2,envMapIntensity:.45,side:THREE.DoubleSide})};
  const regi=/^20(08|09)-/.test(id),ki=[],kesz=new Set();
  root.traverse(o=>{if(!o.isMesh||Array.isArray(o.material))return;const m=o.material,n=m.name||"";
    if(fest.test(n)){
      if(VEGYES.test(n)&&m.map){if(!uj.vegyes){uj.vegyes=uj.paint.clone();uj.vegyes.map=m.map;uj.vegyes.userData.vegyes=true;if(/^(Full|Body_PBR)/.test(n))uj.vegyes.userData.kerek=true;}o.material=uj.vegyes;}
      else o.material=uj.paint;}
    else if(BELSO.test(n))return void kesz.add(m);
    else if(MATRICA.test(n))ki.push(o);
    else if(GUMI.test(n))o.material=uj.gumi;
    else if(FELNI.test(n)||(regi&&n==="material"))o.material=uj.felni;
    else if(KARBON.test(n))o.material=uj.karbon;
    else kesz.add(m);});
  for(const o of ki)o.parent.remove(o);
  for(const m of kesz)if(!m.map&&m.color&&Math.min(m.color.r,m.color.g,m.color.b)>.5&&!/glass|light|led|lcd/i.test(m.name||""))m.color.setHex(0x26282c); // textúra nélkül maradt, vakító fehér részek
  /* a régi exportok teljesen átlátszónak és krómnak jelölték a tömör alkatrészeket is */
  for(const m of kesz)if(!/glass|wind|tape|blur/i.test(m.name||"")&&(m.opacity??1)>.9&&(id==="2021-redbull-rb16b"||id==="ferrari-f1-2019")){m.transparent=false;m.depthWrite=true;m.metalness=Math.min(m.metalness,.3);m.roughness=Math.max(m.roughness,.5);}
}
/* az általános autófényezés után: a karbon legyen selymes, ne kékes tükör */
export function formaVeg(group){group.traverse(o=>{for(const m of [].concat(o.material||[]))if(m.name==="carbon_forma"){m.envMapIntensity=.35;m.clearcoat=.12;m.specularIntensity=.45;m.roughness=.55;m.clearcoatNormalMap=null;}});}
