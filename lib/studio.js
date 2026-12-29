/* A csapat műhelye a menük mögött: sütött fényű terem (scripts/props/muhely.py), benne a játékos valódi autója.
   Ugyanaz a renderelő rajzolja, mint a versenyt. Csak akkor dolgozik, ha mozog valami; rajtkor mindent felszabadít. */
import * as THREE from "three";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {MeshoptDecoder} from "three/addons/libs/meshopt_decoder.module.js";
import {EG} from "./feny.js";
import {propU} from "./props.js";

/* A padló tükörképe nyers (tónus nélküli) fényt kér, a vászon kész színt. Két külön árnyaló helyett egy: a köd nélküli anyagok
   negatív expozíciónál kihagyják a tónust és a kijelzőszínt. A menü nagy autóárnyalóinak fele így nem is készül el. */
const NY="defined(TONE_MAPPING)&&!defined(USE_FOG)",CH=THREE.ShaderChunk;
if(!CH.tonemapping_fragment.includes("toneMapping( gl_FragColor.rgb )")||!CH.colorspace_fragment.startsWith("gl_FragColor = linearToOutputTexel"))throw new Error("A tónus kódja megváltozott, a műhely tükörképe nem köthető be");
CH.tonemapping_fragment=`#if ${NY}\n if(toneMappingExposure>=0.)\n#endif\n${CH.tonemapping_fragment}`;
CH.colorspace_fragment=`#if ${NY}\n if(toneMappingExposure>=0.)\n#endif\n${CH.colorspace_fragment}`;
/* a tónus nélküli anyagok (terem, felirat) tükörképéhez tónusos ikertestvér kell, amely a negatív expozíciót érti */
const iker=new WeakMap(),nyers=[];
function nyersek(){nyers.length=0;scene.traverse(o=>{const m=o.material;if(!o.isMesh||!m||Array.isArray(m)||m.toneMapped||o===padlo)return;let t=iker.get(m);if(!t){t=m.clone();t.toneMapped=true;iker.set(m,t);}nyers.push([o,m,t]);});}

/* nézet: [elfordulás (fok), távolság, célpont magassága, kameramagasság, látószög, célpont hossztengelyen (− = orr)] */
const NEZET={menu:[34,8.4,.95,1.35,37,0],garazs:[40,8.4,.85,1.6,36,0],bolt:[-38,7.6,.6,1.3,30,0],pilota:[22,7.8,.62,.95,30,0],beall:[34,8.4,.62,1.2,30,0],
 elol:[0,7.6,.8,1.1,32,0],oldal:[90,8.5,.8,1.1,38,0],hatul:[205,8.2,.85,1.5,35,0],felul:[48,8.6,.3,4.4,36,0],
 motor:[28,4.7,.75,2.0,30,-1.1],turbo:[206,4.6,.45,.9,30,1.4],valto:[118,5.6,.4,1.1,28,.6],fek:[66,3.5,.36,.75,28,-1.35],gumi:[104,3.7,.36,.6,28,1.35],futomu:[52,3.9,.4,.62,28,-1.35],aero:[214,5.2,.85,1.9,30,1.5],suly:[74,5.6,.75,1.5,30,.1]};
let R=null,MOB=false,scene=null,cam=null,vcam=null,rt=null,padlo=null,env=null,autoHely=null,auto=null,kesz=false,toltes=null,elo=false,piszkos=0,lassu=0,utolso=0,porog=0,eb=()=>{};
const most={yaw:34,d:9.5,cy:.62,ky:1.2,f:30,h:0,ox:0,oy:0},cel={...most};let huz=null,elsoKep=null;
const TM=new THREE.Matrix4(),UR={tR:{value:null},uTM:{value:TM},uE:{value:1}},regi={a:new THREE.Color(),t:new THREE.Color(),i:new THREE.Vector3(),s:new THREE.Color()};

function kornyezet(terem){ // tükröződések: maga a terem, a lámpák valódi erejével
  const s=new THREE.Scene(),t=terem.clone(true);t.traverse(o=>{if(o.isMesh)o.material=new THREE.MeshBasicMaterial({map:o.material.map,color:0x999999});});s.add(t);
  const lap=(c,e,x,y,z,sx,sy,sz)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(e)}));m.position.set(x,y,z);s.add(m);};
  for(const x of[-2.6,0,2.6])lap(0xfff4e8,9,x,4.3,0,.34,.05,6.4);for(const z of[-2.4,0,2.4])lap(0xfff4e8,6,0,4.32,z,6.2,.05,.16);
  lap(0xff1208,7,-7.6,2.4,0,.05,.16,10);lap(0xff1208,7,7.6,2.4,0,.05,.16,10);lap(0xdfe9ff,2.6,0,2.6,7.4,9,2.2,.05);
  const p=new THREE.PMREMGenerator(R),k=p.fromScene(s,.012,.1,40);p.dispose();return k;
}
async function betolt(){
  const g=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync("./assets/props/uj/muhely.glb"),terem=g.scene;
  terem.traverse(o=>{if(!o.isMesh)return;const t=o.material.map;if(!t){o.material=new THREE.MeshBasicMaterial({color:0xff0000,toneMapped:false});o.matrixAutoUpdate=false;return;} /* a HENRISLABS betűi */t.anisotropy=4;o.matrixAutoUpdate=false;
    if(/padlo/.test(o.name)||/padlo/.test(o.material.name)){padlo=o;o.material=new THREE.MeshBasicMaterial({map:t,toneMapped:false});
      o.material.onBeforeCompile=q=>{Object.assign(q.uniforms,UR);
        q.vertexShader="uniform mat4 uTM;varying vec4 vT;varying vec3 vPw;\n"+q.vertexShader.replace("#include <project_vertex>","#include <project_vertex>\n vPw=(modelMatrix*vec4(transformed,1.)).xyz;vT=uTM*vec4(vPw,1.);");
        q.fragmentShader="uniform sampler2D tR;uniform float uE;varying vec4 vT;varying vec3 vPw;\n"+q.fragmentShader.replace("#include <opaque_fragment>",`vec3 nez=normalize(cameraPosition-vPw);float fr=.10+.62*pow(1.-clamp(nez.y,0.,1.),3.);
 vec2 u=vT.xy/vT.w;vec3 t=vec3(0.);float s=0.;for(int i=0;i<${MOB?5:9};i++){float a=float(i)*2.4,d=sqrt(float(i))*.0034;float w=1.-float(i)*.06;t+=min(texture2D(tR,u+vec2(cos(a),sin(a)*1.7)*d).rgb,vec3(4.))*w;s+=w;}
 outgoingLight+=t/s*fr*uE;
#include <opaque_fragment>`);};
    }else o.material=new THREE.MeshBasicMaterial({map:t,toneMapped:false,side:THREE.DoubleSide});});
  scene=new THREE.Scene();scene.background=new THREE.Color(0x050506);scene.add(terem);{const t=await new THREE.TextureLoader().loadAsync("./assets/team/kos.webp");t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;const k=new THREE.Mesh(new THREE.PlaneGeometry(2.7,1.8),new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,toneMapped:false}));k.position.set(-4.4,2.62,-5.02);scene.add(k);} /* a kos háttér nélkül, közvetlenül a falon */terem.updateMatrixWorld(true);
  env=kornyezet(terem);scene.environment=env.texture;
  const l=(c,e,x,y,z)=>{const d=new THREE.DirectionalLight(c,e);d.position.set(x,y,z);scene.add(d);};l(0xfff3e4,1.9,-3,6,5);l(0xdfe8ff,.9,5,4,3);l(0xff2a18,1.4,-5,2.4,-4);scene.add(new THREE.HemisphereLight(0xcfd6e2,0x1a1214,.45));
  autoHely=new THREE.Group();scene.add(autoHely);cam=new THREE.PerspectiveCamera(30,1,.1,60);vcam=new THREE.PerspectiveCamera(30,1,.1,60);
  rt=new THREE.WebGLRenderTarget(MOB?384:1024,MOB?216:576,{type:THREE.HalfFloatType,colorSpace:THREE.SRGBColorSpace});rt.isXRRenderTarget=true;/* a three.js ettől ugyanazt az árnyalót adja, mint a vászonra */UR.tR.value=rt.texture;kesz=true;if(auto)beall(auto);piszkos=3;eb();
}
function beall(g){for(const o of[...autoHely.children])if(o!==g)autoHely.remove(o);g.position.set(0,.02,0);g.rotation.set(0,0,0);autoHely.add(g);}

export const studio={
  indit(renderer,mobil,ebreszt){R=renderer;MOB=mobil;eb=ebreszt;const v=R.domElement;
    addEventListener("pointerdown",e=>{if(elo&&(e.target===v||e.target.matches&&e.target.matches(".screen.m3d,.lapok,.oszlop,.autonev")))huz={x:e.clientX,y:e.clientY,yaw:cel.yaw,ky:cel.ky};});
    addEventListener("pointermove",e=>{if(!huz)return;cel.yaw=huz.yaw-(e.clientX-huz.x)*.35;cel.ky=Math.max(.35,Math.min(4.8,huz.ky+(e.clientY-huz.y)*.012));porog=0;piszkos=2;eb();});
    for(const n of["pointerup","pointercancel"])addEventListener(n,()=>{huz=null;});},
  get elo(){return elo&&kesz;},
  /* tolt: a műhely képe még készül; keszul(ms): az első kész képig vár, legfeljebb ennyit */
  get tolt(){return elo&&!kesz&&!!toltes;},
  keszul(ms){return new Promise(r=>{if(elsoKep===true)return r();elsoKep=r;setTimeout(r,ms);});},get aktiv(){return elo;},get kamera(){return cam;},get szin(){return scene;},
  auto(g){auto=g;if(kesz)beall(g);piszkos=3;eb();},
  frissit(){piszkos=3;eb();},
  /* ox, oy: az autó eltolása a képernyő közepétől, a szélesség/magasság arányában */
  nezet(n,ox=0,oy=0,forog=true){const q=NEZET[n]||NEZET.menu;let y=q[0];while(y-cel.yaw>180)y-=360;while(y-cel.yaw<-180)y+=360;Object.assign(cel,{yaw:y,d:q[1],cy:q[2],ky:q[3],f:q[4],h:q[5],ox,oy});porog=forog?(MOB?6:26):0;piszkos=3;eb();},
  be(){if(elo)return;elo=true;piszkos=3;if(!toltes)toltes=betolt().catch(e=>{console.error("A műhely nem tölthető be:",e);toltes=null;R.domElement.classList.add("el");});},
  /* rajt vagy pályanézet előtt: a fényszámítás vissza a pályáé, a képek felszabadulnak */
  ki(torol){if(elo){elo=false;huz=null;}if(torol&&kesz){rt.dispose();scene.traverse(o=>{let p=o;while(p){if(p===autoHely)return;p=p.parent;}if(o.isMesh){o.geometry.dispose();o.material.map&&o.material.map.dispose();}});for(const[,,t]of nyers)t.dispose();}},
  kell(){return elo&&kesz&&(piszkos>0||porog>0||!!huz);},
  kep(t){ // igaz, ha rajzolt
    if(!elo||!kesz)return false;const dt=Math.min(.1,(t-utolso)/1000);if(dt<1/34)return false;if(t-utolso>70&&t-utolso<3000)lassu++;else if(lassu<4)lassu=0;utolso=t; // négy egymás utáni lassú kép után a műhely visszavesz a felbontásból
    if(!(piszkos>0||porog>0||huz))return false;
    if(porog>0&&!huz){porog-=dt;cel.yaw+=dt*7*Math.min(1,porog/3);}
    const k=1-Math.exp(-dt*5.5);let e=0;for(const n in most){const d=cel[n]-most[n];most[n]+=d*k;e=Math.max(e,Math.abs(d)*(n==="ox"||n==="oy"?20:1));}if(e>.02)piszkos=Math.max(piszkos,2);
    piszkos--;const w=innerWidth,h=innerHeight,arany=w/h;
    const dp=devicePixelRatio||1,pr=MOB?lassu>3?Math.min(dp,1.25):Math.max(Math.min(dp,1.25),Math.min(dp,2,Math.sqrt(1.8e6/(w*h)))):lassu>3?1:Math.min(2,Math.max(1.5,devicePixelRatio||1));if(R.getPixelRatio()!==pr)R.setPixelRatio(pr);const q=R.getSize(new THREE.Vector2());if(q.x!==w||q.y!==h)R.setSize(w,h);
    autoHely.rotation.y=(180-most.yaw)*Math.PI/180;const sz=new THREE.Vector3(0,0,most.h).applyAxisAngle(new THREE.Vector3(0,1,0),autoHely.rotation.y);
    const tav=most.d*Math.max(1,1.55/arany);cam.fov=most.f;cam.aspect=arany;cam.position.set(sz.x,most.ky,sz.z+tav);if(cam.position.z>8.6)cam.position.z=8.6;cam.lookAt(sz.x,most.cy,sz.z);cam.setViewOffset(w,h,-most.ox*w,-most.oy*h,w,h);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
    vcam.position.set(cam.position.x,-cam.position.y,cam.position.z);vcam.up.set(0,-1,0);vcam.lookAt(sz.x,-most.cy,sz.z);vcam.projectionMatrix.copy(cam.projectionMatrix);vcam.projectionMatrix.elements[8]*=-1;vcam.projectionMatrixInverse.copy(vcam.projectionMatrix).invert();vcam.updateMatrixWorld(true);
    TM.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse);
    regi.a.copy(EG.uEgAlja.value);regi.t.copy(EG.uEgTeteje.value);regi.i.copy(EG.uNapIrany.value);regi.s.copy(EG.uNapSzin.value);const ej=propU.night.value,exp=R.toneMappingExposure,arny=R.shadowMap.autoUpdate;
    EG.uEgAlja.value.setRGB(.10,.09,.095);EG.uEgTeteje.value.setRGB(.30,.29,.285);EG.uNapIrany.value.set(-.35,.85,.4).normalize();EG.uNapSzin.value.setRGB(1.2,1.1,1);propU.night.value=0;R.toneMappingExposure=1.05;R.shadowMap.autoUpdate=false;
    R.info.reset();const cel0=R.getRenderTarget();
    nyersek();for(const[o,,t]of nyers)o.material=t;padlo.visible=false;R.toneMappingExposure=-1;R.setRenderTarget(rt);R.clear();R.render(scene,vcam);padlo.visible=true;R.toneMappingExposure=1.05;for(const[o,m]of nyers)o.material=m;R.setRenderTarget(null);R.setViewport(0,0,w,h);R.setScissorTest(false);R.render(scene,cam);R.setRenderTarget(cel0);
    EG.uEgAlja.value.copy(regi.a);EG.uEgTeteje.value.copy(regi.t);EG.uNapIrany.value.copy(regi.i);EG.uNapSzin.value.copy(regi.s);propU.night.value=ej;R.toneMappingExposure=exp;R.shadowMap.autoUpdate=arny;if(auto&&elsoKep!==true){const f=elsoKep;elsoKep=true;R.domElement.classList.add("el");if(f)f();}return true;}
};
