/* Ugyanaz a kép kevesebb munkával: a telefon verseny közben ezért melegszik kevésbé.
   Itt csak olyan számítás marad ki, amelynek az eredménye biztosan nulla (vagy biztosan 1), ezért a kép képpontra változatlan. */
import * as THREE from "three";
const C=THREE.ShaderChunk;
const csere=(k,a,b)=>{if(!C[k]||!C[k].includes(a))throw new Error("A three.js "+k+" kódja megváltozott, a takarékos számítás nem köthető be");C[k]=C[k].replace(a,()=>b);};

/* 1. Fény: a kikapcsolt, a hátulról sütő és a leárnyékolt lámpa nem ad fényt, így a csillogását sem számoljuk ki */
csere("lights_physical_pars_fragment","clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat(","if(ccIrradiance!=vec3(0.))clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat(");
csere("lights_physical_pars_fragment","sheenSpecularDirect += irradiance * BRDF_Sheen(","if(irradiance!=vec3(0.))sheenSpecularDirect += irradiance * BRDF_Sheen(");
csere("lights_physical_pars_fragment","reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );","if(irradiance==vec3(0.))return;\n\treflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );");
/* a naptól elforduló felület úgyis sötét: ott az árnyékot sem kérdezzük meg */
C.lights_fragment_begin=`
#ifdef USE_CLEARCOAT
#define SUTI ( dot( geometryNormal, directLight.direction ) > 0. || dot( geometryClearcoatNormal, directLight.direction ) > 0. )
#elif defined( TOON )
#define SUTI true
#else
#define SUTI ( dot( geometryNormal, directLight.direction ) > 0. )
#endif
`+C.lights_fragment_begin;
csere("lights_fragment_begin","( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]","( directLight.visible && receiveShadow && SUTI ) ? getShadow( directionalShadowMap[ i ]");

/* 2. Árnyék: a lágy szélhez képpontonként 16 olvasás kell, pedig az út nagy részén nincs is mit árnyékolni.
   Az árnyékkép végére ezért egy kicsinyített kép kerül: 8×8 képpontos csempénként a legközelebbi árnyékvető mélysége, a szomszédokéval együtt.
   Ha a felület ennél is közelebb van a naphoz, semmi sem árnyékolhatja: egyetlen olvasás elég, az eredmény pontosan 1. */
const SAV=1/8;
csere("shadowmap_pars_fragment","return step( compare, unpackRGBAToDepth( texture2D( depths, uv ) ) );","return step( compare, unpackRGBAToDepth( texture2D( depths, vec2( uv.x, min( uv.y, gVeg ) * gSav ) ) ) );");
csere("shadowmap_pars_fragment","float texture2DCompare(","float gSav=1.,gVeg=1.;\n\tfloat texture2DCompare(");
csere("shadowmap_pars_fragment","if ( frustumTest ) {",`gSav=1.;gVeg=1.;
		if ( frustumTest ) {
		float magas=float(textureSize(shadowMap,0).y);
		if(magas>shadowMapSize.y+.5){gSav=shadowMapSize.y/magas;gVeg=1.-.5/shadowMapSize.y;
			vec2 cs=min(floor(shadowCoord.xy*shadowMapSize*${SAV}),shadowMapSize*${SAV}-1.)+.5;
			if(shadowCoord.z<=unpackRGBAToDepth(texture2D(shadowMap,vec2(cs.x/shadowMapSize.x,(shadowMapSize.y+cs.y)/magas))))return 1.;}`);

const CSUCS=`precision highp float;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,.5,1.);}`;
/* a legközelebbi mélység eredeti, csomagolt képpontja megy tovább, így kerekítés sincs */
const anyag=(n,ho)=>new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,depthTest:false,depthWrite:false,blending:THREE.NoBlending,uniforms:{tKep:{value:null},uHol:{value:new THREE.Vector2()}},vertexShader:CSUCS,
  fragmentShader:`precision highp float;precision highp sampler2D;uniform sampler2D tKep;uniform vec2 uHol;out vec4 ki;
const vec4 K=vec4(255./256./vec3(256.*256.*256.,256.*256.,256.),255./256.);
void main(){ivec2 q=ivec2(gl_FragCoord.xy-uHol),h=textureSize(tKep,0)-1;float m=2.;ki=vec4(1.);
 for(int y=0;y<${n};y++)for(int x=0;x<${n};x++){vec4 t=texelFetch(tKep,clamp(${ho}+ivec2(x,y),ivec2(0),h),0);float z=dot(t,K);if(z<m){m=z;ki=t;}}}`});
export function gyorsArnyek(renderer,nap){
  const S=renderer.shadowMap,eredeti=S.render,A=anyag(8,"q*8"),B=anyag(3,"q-1"),geo=new THREE.BufferGeometry(),haromszog=new THREE.Mesh(geo,A),V=new THREE.Vector4();let kicsi=null;
  geo.setDrawRange(0,3);haromszog.frustumCulled=false;nap.shadow._frameExtents.set(1,1+SAV);
  S.render=function(lampak,scene,camera){
    const friss=this.enabled&&(this.autoUpdate||this.needsUpdate)&&lampak.includes(nap);
    eredeti.call(this,lampak,scene,camera);
    const map=nap.shadow.map;if(!friss||!map)return;
    const m=map.width*SAV,rt=renderer.getRenderTarget(),lap=renderer.getActiveCubeFace(),szint=renderer.getActiveMipmapLevel();
    if(!kicsi||kicsi.width!==m){if(kicsi)kicsi.dispose();kicsi=new THREE.WebGLRenderTarget(m,m,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthBuffer:false});}
    A.uniforms.tKep.value=map.texture;renderer.setRenderTarget(kicsi);renderer.renderBufferDirect(camera,null,geo,A,haromszog,null);
    B.uniforms.tKep.value=kicsi.texture;B.uniforms.uHol.value.set(0,map.width);renderer.setRenderTarget(map);renderer.state.viewport(V.set(0,map.width,m,m));renderer.renderBufferDirect(camera,null,geo,B,haromszog,null);
    /* a mélység írása vissza: enélkül a kép eleji törlés a mélységet békén hagyná, és az előző kép alakjai lyukat vágnának az újba */
    const b=renderer.state.buffers;b.depth.setTest(true);b.depth.setMask(true);
    renderer.setRenderTarget(rt,lap,szint);
  };
}

/* 3. Sorrend: a legdrágábban festett, hátul lévő felületek (út, domboldal, távoli hegyek) az autók, fák és házak után jönnek,
   így ami takarásban van, azt a kártya már ki sem festi. Az azonos sorrendjelű, tömör tárgyakon belül rendez, a képen nem változtat. */
const HATUL={"ut-darab":1,bukoter:2,"garda-szalag":2,"garda-szikla":2,"dolomiti-rezsu":2,terrain:3,ridge:4};
const hely=t=>{const o=t.object;if(o._hatul===undefined)o._hatul=HATUL[o.name]||(o.name.startsWith("hegy-")?4:0);return t.material.depthWrite===false||t.material.polygonOffset?5:o._hatul;};
/* A tömör tárgyak távolságsávja: ami közel van, előbb kerül sorra, mert az takarja a legtöbb mögötte lévő pontot. 150 m-en túl
   (és a pályányi, összevont tárgyaknál) nincs sáv: ott az egymásra simuló felületek sorrendje maradjon mindig ugyanaz. */
let kocka=0;const szem=new THREE.Vector3(),kp=new THREE.Vector3();
function sav(o){
  if(o._savK!==kocka){o._savK=kocka;const g=o.boundingSphere||o.geometry.boundingSphere;let d=1e9;
    if(g&&g.radius*o.matrixWorld.getMaxScaleOnAxis()<45)d=kp.copy(g.center).applyMatrix4(o.matrixWorld).distanceToSquared(szem);
    o._sav=d<144?0:d<900?1:d<4900?2:d<22500?3:4;}
  return o._sav;}
export const elolrol=(a,b)=>{let k=a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder;if(k)return k;const h=hely(a);
  return h-hely(b)||(h?0:sav(a.object)-sav(b.object))||a.material.id-b.material.id||a.z-b.z||a.id-b.id;};

/* 4. Helyek: egy pályán 1500–15 000 tárgy van, a legtöbb ház, fa, korlát sosem mozdul. Eddig minden képkockában mindegyiknek
   (a rejtetteknek is) újraszámolódott a helye; most csak annak, amelyik elmozdult vagy új szülőt kapott, és annak, amelyik látszik.
   A rejtett tárgy megjegyzi, ha közben elmozdult alóla a szülője, és amikor megjelenik, frissül. */
const ALAP=THREE.Object3D.prototype.updateMatrixWorld;
function frissit(o,eros){
  if(o.matrixAutoUpdate){const p=o.position,q=o.quaternion,s=o.scale,h=o._hely;
    if(h===undefined||h[0]!==p.x||h[1]!==p.y||h[2]!==p.z||h[3]!==q._x||h[4]!==q._y||h[5]!==q._z||h[6]!==q._w||h[7]!==s.x||h[8]!==s.y||h[9]!==s.z){
      const t=h||(o._hely=new Float64Array(10));t[0]=p.x;t[1]=p.y;t[2]=p.z;t[3]=q._x;t[4]=q._y;t[5]=q._z;t[6]=q._w;t[7]=s.x;t[8]=s.y;t[9]=s.z;o.updateMatrix();}}
  const sz=o.parent;
  if(eros||o.matrixWorldNeedsUpdate||o._szulo!==sz){
    if(sz===null)o.matrixWorld.copy(o.matrix);else o.matrixWorld.multiplyMatrices(sz.matrixWorld,o.matrix);
    o.matrixWorldNeedsUpdate=false;o._szulo=sz;eros=true;}
  const g=o.children;
  for(let i=0,n=g.length;i<n;i++){const c=g[i];if(c.matrixWorldAutoUpdate!==true&&!eros)continue;
    if(c.visible===false&&c._szulo===o){if(eros)c.matrixWorldNeedsUpdate=true;continue;}
    if(c.updateMatrixWorld===ALAP)frissit(c,eros);else{c.updateMatrixWorld(eros);c._szulo=o;}}
}
export function takarekosHelyek(renderer,jelenet){
  const rajz=renderer.render;
  renderer.render=function(sc,camera){
    kocka++;szem.setFromMatrixPosition(camera.matrixWorld);
    if(sc!==jelenet||sc.matrixWorldAutoUpdate!==true)return rajz.call(this,sc,camera);
    frissit(sc,false);sc.matrixWorldAutoUpdate=false;
    try{rajz.call(this,sc,camera);}finally{sc.matrixWorldAutoUpdate=true;}
  };
}
