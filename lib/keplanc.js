/* Képlánc: élsimítás, felbontás és színfeldolgozás minden pályának.
   - JelenetPass: gépen a jelenet külön, többmintás célba készül, és onnan másoljuk a képláncba. (A ragyogás visszakever
     a saját bemenetébe, ezért a többmintás képlánc korábban fekete képet adott: a feloldás utáni tartalom elveszett.)
   - telefonSzinek: telefonon a pálya közvetlenül a vászonra rajzolódik. A saját árnyalók (ég, víz, fények) itt eddig
     kimaradtak a színfeldolgozásból, a köd pedig utána keveredett a képbe; most ugyanazt a képet kapja, mint a gép.
   - lombEl: a levelek, rácsok, kerítések széle a többmintás képen lágy, nem fűrészes.
   Hogy melyik gép melyik fokozatot bírja, azt a lib/kepor.js dönti el. */
import * as THREE from "three";
import {Pass,FullScreenQuad} from "three/addons/postprocessing/Pass.js";

const MASOLO={uniforms:{tKep:{value:null}},vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}",
  fragmentShader:"uniform sampler2D tKep;varying vec2 vUv;void main(){gl_FragColor=vec4(texture2D(tKep,vUv).rgb,1.);}",depthTest:false,depthWrite:false,toneMapped:false};
export class JelenetPass extends Pass{
  constructor(scene,camera){super();this.scene=scene;this.camera=camera;this.needsSwap=false;this.minta=0;this.w=this.h=1;this.cel=null;this.lap=new FullScreenQuad(new THREE.ShaderMaterial(MASOLO));}
  setSize(w,h){this.w=Math.max(1,Math.round(w));this.h=Math.max(1,Math.round(h));if(this.cel)this.cel.setSize(this.w,this.h);}
  render(r,ki,be){
    const ac=r.autoClear;r.autoClear=false;
    if(!this.minta&&this.cel){this.cel.dispose();this.cel=null;}
    if(this.minta&&(!this.cel||this.cel.samples!==this.minta)){if(this.cel)this.cel.dispose();
      this.cel=new THREE.WebGLRenderTarget(this.w,this.h,{type:THREE.HalfFloatType,samples:this.minta});this.cel.texture.generateMipmaps=false;}
    r.setRenderTarget(this.cel||be);r.clear();r.render(this.scene,this.camera);
    if(this.cel){this.lap.material.uniforms.tKep.value=this.cel.texture;r.setRenderTarget(be);this.lap.render(r);}
    r.autoClear=ac;}
  dispose(){if(this.cel)this.cel.dispose();this.cel=null;this.lap.material.dispose();this.lap.dispose();}
}
/* Kivárja a videokártyát, és megnézi, van-e egyáltalán kép: néhány képpont a vászonról. Üres, ha mind koromfekete. */
const PX=new Uint8Array(4);
export function kepUres(r){const g=r.getContext(),w=g.drawingBufferWidth,h=g.drawingBufferHeight;r.setRenderTarget(null);
  for(const[x,y]of[[.5,.92],[.5,.5],[.15,.75],[.85,.75],[.3,.2],[.7,.2]]){g.readPixels(Math.floor(w*x),Math.floor(h*y),1,1,g.RGBA,g.UNSIGNED_BYTE,PX);if(PX[0]+PX[1]+PX[2]>0)return false;}
  return true;}

/* Levél, rács, kerítés: az alfa széle egy képpontnyi átmenet, amit a többmintás kép fed le.
   A LAGYEL jel nélkül a three.js az átlátszatlan anyag alfáját 1-re írja, és a lágy szél elvész. */
const C=THREE.ShaderChunk;
C.alphatest_fragment=`#ifdef USE_ALPHATEST
 #ifdef LAGYEL
 diffuseColor.a=clamp((diffuseColor.a-alphaTest)/max(fwidth(diffuseColor.a),1e-4)+.5,0.,1.);if(diffuseColor.a<=.12)discard;
 #else
 if(diffuseColor.a<alphaTest)discard;
 #endif
#endif`;
if(!C.opaque_fragment.includes("#ifdef OPAQUE"))throw new Error("Az átlátszatlan anyagok kódja megváltozott, a lágy lombszél nem köthető be");
C.opaque_fragment=C.opaque_fragment.replace("#ifdef OPAQUE","#if defined(OPAQUE)&&!defined(LAGYEL)");
export function lombEl(gyoker){let n=0;
  gyoker.traverse(o=>{if(!o.material)return;for(const m of Array.isArray(o.material)?o.material:[o.material]){
    if(!m||m.isShaderMaterial||m.transparent||!(m.alphaTest>0)||m.blending!==THREE.NormalBlending||m.defines&&m.defines.LAGYEL)continue;
    m.defines={...m.defines,LAGYEL:""};m.alphaToCoverage=true;m.needsUpdate=true;n++;}});
  return n;}

/* Filmes színezés a kész, kijelzőre szánt képen: enyhe S-görbe, hűvösebb árnyék és melegebb fény.
   A gépen a záró lépés (az időjárás telítettségével és kontrasztjával együtt), telefonon maguk az anyagok végzik. */
export const FILMES=v=>`{${v}=clamp(${v},0.,1.);float fl=dot(${v},vec3(.299,.587,.114));${v}=mix(${v},${v}*${v}*(3.-2.*${v}),.16);${v}=max(vec3(0.),${v}+vec3(-.010,-.001,.012)*fl*(1.-fl)*(1.-fl)*3.+vec3(.014,.004,-.012)*fl*fl);}`;

/* Nappal a lapos fényben az aszfalt és a vízfelszín ne égjen ki fehérre: a k fölötti fényesség fokozatosan (e) lassulva nő, mint a filmen.
   Éjjel és esőben (uNappal 0) a fénytükröződések érintetlenek. Az opaque_fragment elé kerül. */
export const NAPPAL={value:0};
export const tompit=(k,e,szin="1.")=>`{float tl=dot(outgoingLight,vec3(.2126,.7152,.0722));if(uNappal>.5&&tl>${k}){float tm=(${k}+(tl-${k})/(1.+(tl-${k})*${e}))/tl;outgoingLight*=tm*mix(vec3(1.),vec3(${szin}),1.-tm);}}\n`;

/* Telefon: közvetlen rajz a vászonra. A sorrend itt is köd → tónus → kijelzőszín legyen, mint a gép képláncában. */
export function telefonSzinek(scene){
  const VEG="\t#include <tonemapping_fragment>\n\t#include <colorspace_fragment>\n",KOD="#include <fog_fragment>\n";let n=0;
  for(const k in THREE.ShaderLib){const s=THREE.ShaderLib[k],f=s.fragmentShader;if(!f||!f.includes(VEG)||!f.includes(KOD))continue;s.fragmentShader=f.replace(VEG,"").replace(KOD,KOD+VEG);n++;}
  if(!n)throw new Error("A beépített anyagok kódja megváltozott, a telefon színei nem köthetők be");
  /* a köd színe lineárisan kell, mert a tónus utána jön */
  scene.fog.color.getRGB=function(t){t.r=this.r;t.g=this.g;t.b=this.b;return t;};
  /* a versenyjelenet anyagai (van köd) a gép záró színezését is megkapják; a műhelyé marad, ahogy volt */
  const SZIN="\n#if defined(TONE_MAPPING)&&(defined(USE_FOG)||defined(SAJAT_VEG))\ngl_FragColor.rgb=mix(vec3(dot(gl_FragColor.rgb,vec3(.299,.587,.114))),gl_FragColor.rgb,1.07);\n"+FILMES("gl_FragColor.rgb")+"\n#endif\n";
  C.colorspace_fragment+=SZIN;
  const P=THREE.ShaderMaterial.prototype;
  P.onBeforeCompile=function(s){if(this.isRawShaderMaterial||this.blending!==THREE.NormalBlending&&this.blending!==THREE.NoBlending||/tonemapping_fragment|colorspace_fragment/.test(s.fragmentShader))return;
    const i=s.fragmentShader.lastIndexOf("}");s.fragmentShader="#define SAJAT_VEG\n"+s.fragmentShader.slice(0,i)+"\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n"+s.fragmentShader.slice(i);};
  P.customProgramCacheKey=function(){return"tel"+this.blending;};
}
