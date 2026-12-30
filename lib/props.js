/* Saját kellékkészlet: Blenderben készült, közös képre sütött modellek, tömegfigurák és homlokzat-csempék.
   A képek és modellek forrása: scripts/props/. Előre a +z irány, talaj az y=0. */
import * as THREE from "three";
import {MARKA} from "./marka.js";

const SETS=["camp","venue","houses"],BASE="./assets/props/";
export const propU={night:{value:0},time:{value:0},excite:{value:.2},rain:{value:0},party:{value:-99},snow:{value:0}};
const geos={},mats={},CELLS=2;
export const facade={img:null,glass:null,lamp:null,rough:null,tex:null,mask:null};
let crowdMat=null,ready=null;const masks=[];

const image=n=>new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>no(new Error("Hiányzó kép: "+n));im.src=BASE+n+".webp";});
function texture(im,srgb,flip){const t=new THREE.Texture(im);t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.flipY=flip;t.anisotropy=4;t.needsUpdate=true;return t;}

function parse(buf,set){
  const n=new Uint32Array(buf,0,1)[0],head=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n))),o0=4+n;
  for(const [name,h] of Object.entries(head)){
    const pos=new Float32Array(h.v*3),nor=new Float32Array(h.v*3),uv=new Float32Array(h.v*2),tint=new Float32Array(h.v),d=new DataView(buf,o0+h.o,h.v*14);
    for(let i=0;i<h.v;i++){const q=i*14;
      for(let k=0;k<3;k++){pos[i*3+k]=d.getInt16(q+k*2,true)/32767*h.s;nor[i*3+k]=d.getInt8(q+10+k)/127;}
      uv[i*2]=d.getUint16(q+6,true)/65535;uv[i*2+1]=d.getUint16(q+8,true)/65535;tint[i]=d.getUint8(q+13)/255;}
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(pos,3));g.setAttribute("normal",new THREE.BufferAttribute(nor,3));
    g.setAttribute("uv",new THREE.BufferAttribute(uv,2));g.setAttribute("aTint",new THREE.BufferAttribute(tint,1));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf.slice(o0+h.o+h.v*14,o0+h.o+h.v*14+h.i*2)),1));g.computeBoundingSphere();g.computeBoundingBox();
    g.userData.set=set;geos[name]=g;}
}
/* map: szín x árnyékolás; m: (árnyékolás, érdesség, éjszakai fény) */
function material(im,mm,wonder){
  const m=new THREE.MeshStandardMaterial({map:texture(im,true,true),roughness:1,metalness:0,envMapIntensity:.8});
  const mt=texture(mm,false,true);
  m.onBeforeCompile=sh=>{sh.uniforms.uM={value:mt};sh.uniforms.uNight=propU.night;sh.uniforms.uSnow=propU.snow;
    sh.vertexShader="attribute float aTint;varying float vTint;varying vec3 vL;\n"+sh.vertexShader.replace("#include <uv_vertex>","#include <uv_vertex>\n vTint=aTint;vL=vec3(position.y*length(instanceMatrix[1].xyz),instanceMatrix[3].xz*.004);vL.y+=position.x*.012;");
    sh.fragmentShader="uniform sampler2D uM;uniform float uNight,uSnow;varying float vTint;varying vec3 vL;\n"+sh.fragmentShader
      .replace("#include <normal_fragment_maps>","#include <normal_fragment_maps>\n if(uSnow>0.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.85,.92),uSnow*smoothstep(.35,.75,inverseTransformDirection(normal,viewMatrix).y)*.9);")
      .replace("#include <color_fragment>","vec3 pm=texture2D(uM,vMapUv).rgb;\n#if defined(USE_INSTANCING_COLOR)||defined(USE_COLOR)\n diffuseColor.rgb*=mix(vec3(1.),vColor,vTint);\n#endif")
      .replace("#include <roughnessmap_fragment>","float roughnessFactor=clamp(pm.g,.06,1.);")
      .replace("#include <emissivemap_fragment>",wonder?`#include <emissivemap_fragment>
 totalEmissiveRadiance+=diffuseColor.rgb*(pm.b*mix(.5,3.2,uNight)+vTint*uNight*exp(-max(vL.x,0.)*.030)*(vec3(1.5,.72,.34)+vec3(.7,.35,1.1)*(.5+.5*sin(vL.y*9.+vL.z*5.))));`:"#include <emissivemap_fragment>\n totalEmissiveRadiance+=pm.b*uNight*vec3(1.25,.98,.66);");};
  masks.push(mt);m.customProgramCacheKey=()=>wonder?"apexWonder":"apexProp";
  m.userData.shared=true;return m;
}
/* Tömeg: 16 ember x 8 testhelyzet (scripts/props/nezok.py), a kamera felé fordulva. Aki ünnepel, két kép között integet, ugrál vagy a feje fölött tapsol; minden második alak tükrözve jelenik meg */
function crowdMaterial(im){
  const m=new THREE.MeshLambertMaterial({map:texture(im,true,true),alphaTest:.45,side:THREE.DoubleSide});
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{uT:propU.time,uEx:propU.excite,uNight:propU.night,uRain:propU.rain});
    sh.vertexShader="uniform float uT,uEx;attribute vec3 aP;varying float vP,vM;\n"+sh.vertexShader
      .replace("#include <uv_vertex>",`#include <uv_vertex>
 float up=aP.y<3.5?step(1.-uEx*1.15-.03,sin(uT*(.35+fract(aP.z*7.)*.5)+aP.z*40.)*.5+.5):0.;vP=aP.z;vM=uv.y;
 float ut=step(.5,fract(uT*(1.3+fract(aP.z*13.)*.9)+aP.z*9.)),sor=aP.y+up;if(up>.5)sor=aP.y<1.?mix(1.,5.,ut):fract(aP.z*23.)<.3?mix(3.,7.,ut):mix(3.,6.,ut);
 vMapUv=vec2((aP.x+.02+(fract(aP.z*31.)<.5&&aP.y<3.5?1.-uv.x:uv.x)*.96)/16.,1.-(sor+1.-uv.y*.985)/8.);`)
      .replace("#include <defaultnormal_vertex>","vec3 transformedNormal=normalMatrix*vec3(0.,1.,0.);")
      .replace("#include <project_vertex>",`vec4 ic=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);vec2 td=normalize(cameraPosition.xz-ic.xz);
 float sc=length(instanceMatrix[1].xyz);
 vec4 mvPosition=viewMatrix*vec4(ic.xyz+vec3(td.y*position.x,position.y+up*.07*abs(sin(uT*6.+aP.z*50.)),-td.x*position.x)*sc,1.);
 gl_Position=projectionMatrix*mvPosition;`);
    sh.fragmentShader="uniform float uNight,uRain,uT;varying float vP,vM;\n"+sh.fragmentShader
      .replace("#include <map_fragment>",`#include <map_fragment>
 diffuseColor.a*=1.+clamp(length(vViewPosition)*.012,0.,1.3);
 if(vP>=0.){vec3 q=diffuseColor.rgb;float k=fract(vP*57.),l=dot(q,vec3(.3,.59,.11)); /* egy képből sokféle ruha: a sárga, zöld és kék pólók alakonként más színt kapnak, a bőr marad */
  if(vM>.42){if(q.r>q.b*2.8&&q.g>q.r*.62)q=k<.2?q:k<.42?vec3(l*1.15):k<.62?q.bbr*vec3(.5,.7,.75):k<.8?vec3(.62,.60,.55)*l*1.4:q*vec3(.95,.42,.8);
   else if(q.g>q.r*1.25||q.b>q.r*1.35)q=k<.25?q:k<.45?q.rrb+l*.12:k<.65?vec3(l*.42):k<.82?q.gbr*.9:vec3(l*1.25);}
  l=dot(q,vec3(.3,.59,.11));diffuseColor.rgb=mix(vec3(l),q,.74)*(.72+.42*fract(vP*91.))*mix(.42,1.04,smoothstep(.04,.62,vM));}`)
      .replace("float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;","float faceDirection=1.;")
      .replace("#include <normal_fragment_begin>","#include <normal_fragment_begin>\n normal=normalize(vNormal);")
      .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\n diffuseColor.rgb*=1.-uNight*(.34+.26*fract(vP*7.3));totalEmissiveRadiance+=diffuseColor.rgb*mix(.16,.20,uNight)+vec3(1.)*uNight*step(.9985,fract(sin(floor(uT*5.)*12.98+vP*781.)*43758.5));");};
  m.userData.shared=true;return m;
}
const cardGeo=(()=>{const g=new THREE.PlaneGeometry(.97,1.94);g.translate(0,.97,0);return g;})();

function facadeCanvases(im,mm){
  const c=document.createElement("canvas");c.width=mm.width;c.height=mm.height;const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(mm,0,0);
  const src=x.getImageData(0,0,c.width,c.height).data,out=(f)=>{const q=document.createElement("canvas");q.width=c.width;q.height=c.height;const y=q.getContext("2d"),d=y.createImageData(c.width,c.height);
    for(let i=0;i<src.length;i+=4){const v=f(src[i],src[i+1],src[i+2]);d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255;}y.putImageData(d,0,0);return q;};
  facade.img=im;facade.glass=out(r=>r>120?Math.min(255,r*1.3):0);facade.lamp=out((r,g)=>g);facade.rough=out((r,g,b)=>r>120?22:Math.max(150,b));
  facade.tex=texture(im,true,true);facade.mask=texture(mm,false,true);facade.tex.anisotropy=facade.mask.anisotropy=8;
}
export function loadProps(){
  return ready||(ready=(async()=>{
    const jobs=SETS.map(async s=>{const [b,i,m]=await Promise.all([fetch(BASE+s+".bin").then(r=>{if(!r.ok)throw new Error("Hiányzó modell: "+s);return r.arrayBuffer();}),image(s),image(s+"-m")]);parse(b,s);mats[s]=material(i,m);});
    jobs.push(image("crowd").then(i=>{crowdMat=crowdMaterial(i);}));
    jobs.push(Promise.all([image("facades"),image("facades-m")]).then(a=>facadeCanvases(...a)));
    await Promise.all(jobs);})().catch(e=>{ready=null;throw e;}));
}
/* Nagy látványelemek: csak azok a pályák töltik le, amelyeknek kell */
let wonderReady=null;
export function loadWonder(){return wonderReady||(wonderReady=Promise.all([fetch(BASE+"wonder.bin").then(r=>{if(!r.ok)throw new Error("Hiányzó modell: wonder");return r.arrayBuffer();}),image("wonder"),image("wonder-m")]).then(([b,i,m])=>{parse(b,"wonder");mats.wonder=material(i,m,true);}));}
/* A modellek, anyagok és képek minden pályán közösek: pályaváltáskor a takarító nem dobhatja el őket */
export function keepProps(G,M,T){
  Object.values(geos).forEach(g=>G.add(g));G.add(cardGeo);
  for(const m of [...Object.values(mats),crowdMat,confetti,hatlap,lemez])if(m){M.add(m);if(m.map)T.add(m.map);}
  masks.forEach(t=>T.add(t));
  T.add(facade.tex);T.add(facade.mask);
}
export const propGeo=n=>{if(!geos[n])throw new Error("Nincs ilyen kellék: "+n);return geos[n];};
export const propMat=n=>mats[propGeo(n).userData.set];

/* Tetszőleges csoportba: [{x,y,z,rot,s,sx,sy,sz,c}] */
const D=new THREE.Object3D(),K=new THREE.Color();
export function setProp(t,i,m){D.position.set(t.x,t.y||0,t.z);D.rotation.set(0,t.rot||0,0);const s=t.s||1;D.scale.set((t.sx||1)*s,(t.sy||1)*s,(t.sz||1)*s);D.updateMatrix();m.setMatrixAt(i,D.matrix);m.setColorAt(i,K.set(t.c===undefined?0xffffff:t.c));}
export function propMesh(name,list){
  const m=new THREE.InstancedMesh(propGeo(name),propMat(name),list.length);list.forEach((t,i)=>setProp(t,i,m));
  m.name="prop-"+name;m.castShadow=true;m.receiveShadow=true;m.userData.noMerge=true;m.computeBoundingSphere();return m;
}
/* [{x,y,z,row,s}] row: 0 ül, 2 áll, 4 személyzet */
export function crowdMesh(list,rnd){
  const g=cardGeo.clone(),a=new Float32Array(list.length*3),m=new THREE.InstancedMesh(g,crowdMat,list.length);
  list.forEach((p,i)=>{D.position.set(p.x,p.y,p.z);D.rotation.set(0,0,0);D.scale.setScalar((p.s||1)*(.95+rnd()*.1));D.updateMatrix();m.setMatrixAt(i,D.matrix);a[i*3]=Math.floor(rnd()*16);a[i*3+1]=p.row;a[i*3+2]=rnd();});
  g.setAttribute("aP",new THREE.InstancedBufferAttribute(a,3));m.name="crowdCards";m.userData.noMerge=true;m.computeBoundingSphere();return m;
}

/* Konfetti a rajtnál: hat másodpercig hull a lelátók fölött */
const confetti=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:propU.time,uP:propU.party},
  vertexShader:`uniform float uT,uP;varying vec3 vC;varying float vA;void main(){float t=uT-uP,h=position.y;vA=step(0.,t)*(1.-smoothstep(5.,7.,t));vC=.5+.5*cos(6.28*(h*7.+vec3(0.,.33,.67)));
 vec4 p=modelViewMatrix*vec4(position.x+sin(t*2.+h*40.)*.7,20.-h*8.-t*(1.6+h*1.2),position.z,1.);gl_Position=vA>0.?projectionMatrix*p:vec4(2.,2.,2.,1.);gl_PointSize=clamp(140./-p.z,1.5,9.);}`,
  fragmentShader:"varying vec3 vC;varying float vA;void main(){gl_FragColor=vec4(vC,vA);}"});
/* Lelátók: elemekből sorolva, valódi ülésekkel és nézőkkel */
const STANDS={ // elem: szélesség, ülésszektorok [sor, mélység, magasság, z0, y0, feljáró]
  lelato_a:{w:8,depth:9.6,blocks:[[12,.8,.42,1.3,0,1.1]]},
  lelato_b:{w:10,depth:13,blocks:[[14,.82,.46,1.8,0,1.2]]},
  lelato_c:{w:12,depth:17,blocks:[[11,.84,.44,1.8,0,1.2],[7,.84,.5,8.6,9.64,1.2]]}};
let hatlap=null,lemez=null;
/* lelátó hátfala közelről: bordás lemezmezők acéloszlopok között, lépcsőkijáratok, esőcsíkok (12 m széles, 9 m magas mező) */
function hatfal(){
  if(lemez)return lemez;const c=document.createElement("canvas");c.width=512;c.height=384;const x=c.getContext("2d"),r=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(77),t=(n,a)=>`rgba(${n},${n},${n},${a})`;
  x.fillStyle="#767f88";x.fillRect(0,0,512,384);for(let i=0;i<512;i+=6){x.fillStyle=i%12?t(255,.10):t(0,.16);x.fillRect(i,0,3,384);}
  for(let i=0;i<4;i++)for(let j=0;j<3;j++){x.fillStyle=t(r()<.5?0:255,.04+r()*.05);x.fillRect(i*128,j*128,128,128);x.fillStyle=t(0,.35);x.fillRect(i*128,j*128,128,2);}
  for(let i=0;i<130;i++){const a=r()*512,b=r()*300,h=40+r()*190,g=x.createLinearGradient(0,b,0,b+h);g.addColorStop(0,"rgba(40,34,26,.16)");g.addColorStop(1,"rgba(40,34,26,0)");x.fillStyle=g;x.fillRect(a,b,1+r()*4,h);}
  for(const a of[0,170,341]){x.fillStyle="#3d444c";x.fillRect(a,0,12,384);x.fillStyle=t(255,.18);x.fillRect(a+1,0,2,384);x.fillStyle=t(0,.3);x.fillRect(a+12,0,5,384);}
  x.fillStyle="#3d444c";x.fillRect(0,250,512,8);x.fillStyle=t(0,.3);x.fillRect(0,258,512,4);
  x.fillStyle="#14181d";x.fillRect(196,290,108,94);x.fillStyle="#d8b23a";x.fillRect(196,286,108,5);x.fillStyle="#262c33";for(let i=0;i<8;i++)x.fillRect(200+i*4,378-i*11,100-i*4,3);
  x.fillStyle="#8d9197";x.fillRect(24,316,56,68);x.fillStyle=t(0,.4);x.strokeStyle=t(0,.45);x.strokeRect(24,316,56,68);x.fillRect(51,316,2,68);
  x.fillStyle="#55524c";x.fillRect(0,372,196,12);x.fillRect(304,372,208,12);const g=x.createLinearGradient(0,330,0,384);g.addColorStop(0,t(0,0));g.addColorStop(1,t(0,.35));x.fillStyle=g;x.fillRect(0,330,512,54);
  const T=new THREE.CanvasTexture(c);T.colorSpace=THREE.SRGBColorSpace;T.wrapS=THREE.RepeatWrapping;T.anisotropy=8;return lemez=new THREE.MeshStandardMaterial({map:T,roughness:.7,metalness:.15});
}
/* lelátó mellvédje a pálya felé: betonlábazat, táblamezők, a pálya színe és kitalált támogatók (24 m-enként ismétlődik) */
const mellvedek=new Map();
function mellved(szin,nevek){
  const kulcs=szin+(nevek?"n":"");const volt=mellvedek.get(kulcs);if(volt&&volt.map.image&&volt.map.image.width>2)return volt; /* pályaváltáskor a takarító kiüríti a képét, olyankor újra megrajzoljuk */
  const c=document.createElement("canvas");c.width=1024;c.height=384;const x=c.getContext("2d"),r=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(91+szin%997),K=new THREE.Color(szin),vil=K.r*.3+K.g*.59+K.b*.11>.3,css=(q,a=1)=>`rgba(${q},${q},${q},${a})`;
  x.fillStyle="#"+K.getHexString();x.fillRect(0,0,1024,128);const nev=["VELTRA","NORDWALD","OKTAN+","ALPENRING"];
  for(let i=0;i<4;i++){const a=i*256,m=i%2;x.fillStyle=m?(vil?"#15171b":"#e9ebee"):"#"+K.getHexString();x.fillRect(a,0,256,104);
    x.fillStyle=m?"#"+K.getHexString():vil?"#15171b":"#e9ebee";for(const q of[0,20]){x.beginPath();x.moveTo(a+q+16,104);x.lineTo(a+q+44,0);x.lineTo(a+q+54,0);x.lineTo(a+q+26,104);x.fill();}
    if(!nevek)continue;x.fillStyle=m===(vil?1:0)?"#f4f5f6":"#15171b";let h=54;do{x.font=`900 italic ${h}px "Arial Black",Arial,sans-serif`;h-=3;}while(x.measureText(nev[i]).width>168);x.textBaseline="middle";x.fillText(nev[i],a+74,54);}
  for(let i=0;i<=8;i++){x.fillStyle=css(0,.4);x.fillRect(i*128-1,0,2,104);x.fillStyle=css(255,.14);x.fillRect(i*128+1,0,1,104);for(const y of[8,94]){x.fillStyle=css(0,.45);x.fillRect(i*128+6,y,3,3);x.fillRect(i*128-10,y,3,3);}}
  x.fillStyle="#7d7f80";x.fillRect(0,104,1024,24);for(let i=0;i<90;i++){x.fillStyle=css(r()<.6?0:255,.05+r()*.07);x.fillRect(r()*1024,104+r()*20,8+r()*60,2+r()*6);}
  for(let i=0;i<120;i++){const a=r()*1024,q=10+r()*50;x.fillStyle=`rgba(46,40,30,${.04+r()*.09})`;x.fillRect(a,r()*70,1+r()*2,q);}
  let g=x.createLinearGradient(0,0,0,128);g.addColorStop(0,css(255,.10));g.addColorStop(.12,css(0,0));g.addColorStop(.6,css(0,.06));g.addColorStop(1,css(0,.42));x.fillStyle=g;x.fillRect(0,0,1024,128);
  /* alatta a lelátó oldalfala: sötét lemezburkolat, a nézőtér élén a pálya színe, alul a játék neve és a lépcsőház ajtaja */
  x.save();x.translate(0,128);x.beginPath();x.rect(0,0,1024,256);x.clip();x.fillStyle="#262b31";x.fillRect(0,0,1024,256);
  for(let i=0;i<16;i++){x.fillStyle=css(i%3?255:0,.02+r()*.05);x.fillRect(i*64,0,64,256);x.fillStyle=css(0,.55);x.fillRect(i*64,0,3,256);x.fillStyle=css(255,.10);x.fillRect(i*64+3,0,2,256);}
  for(const y of[62,126,190]){x.fillStyle=css(0,.45);x.fillRect(0,y,1024,3);x.fillStyle=css(255,.07);x.fillRect(0,y+3,1024,1);}
  x.fillStyle="#"+K.getHexString();x.fillRect(0,232,1024,24);for(const s of[-1,1])for(const q of[0,46]){x.beginPath();const a=512+s*(330+q);x.moveTo(a-11,232);x.lineTo(a+11,232);x.lineTo(a+11,150);x.lineTo(a-11,150);x.fill();}
  x.fillStyle="#eef0f2";x.textAlign="center";x.textBaseline="middle";{let h=78;do{x.font=`900 italic ${h}px "Arial Black",Arial,sans-serif`;h-=3;}while(x.measureText(MARKA.nev).width>400);x.fillText(MARKA.nev,512,192);}
  for(let i=0;i<70;i++){x.fillStyle=`rgba(20,18,14,${.05+r()*.10})`;x.fillRect(r()*1024,0,1+r()*3,60+r()*190);}
  g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,css(255,.10));g.addColorStop(.6,css(0,0));g.addColorStop(1,css(0,.35));x.fillStyle=g;x.fillRect(0,0,1024,256);x.restore();
  const T=new THREE.CanvasTexture(c);T.colorSpace=THREE.SRGBColorSpace;T.wrapS=THREE.RepeatWrapping;T.anisotropy=8;const m=new THREE.MeshStandardMaterial({map:T,roughness:.62,metalness:.05});m.userData.shared=true;mellvedek.set(kulcs,m);return m;
}
/* mellvéd és a két oldalfal egy testben (egy rajzolás): a mellvéd a kép felső harmada, az oldalfal az alsó kettő */
function oldalas(S,w,mh,y0,z,k){
  const p=[],n=[],u=[],q=(a,b,c,d,N,U)=>{for(const i of[0,1,2,0,2,3]){p.push(...[a,b,c,d][i]);n.push(...N);u.push(...U[i]);}},A=y0-mh/2,B=y0+mh/2,x=w/2;
  q([-x,A,z],[x,A,z],[x,B,z],[-x,B,z],[0,0,1],[[0,.668],[k,.668],[k,.999],[0,.999]]);
  const P=[[z,B]];for(const [r,d,h,h0,z0] of S.blocks)P.push([Math.min(z,-z0),h0+.1],[-(z0+r*d),h0+(r-1)*h+.1]);P.push([-S.depth,P[P.length-1][1]]);const H=P[P.length-1][1];
  for(const s of[-1,1])for(let i=0;i+1<P.length;i++){const [a,ya]=P[i],[b,yb]=P[i+1];if(a-b<.02)continue;const f=(t,y)=>[s>0?(z-t)/(z+S.depth):1-(z-t)/(z+S.depth),.001+y/H*.663],X=s*(x+.07);
    if(s>0)q([X,0,a],[X,0,b],[X,yb,b],[X,ya,a],[1,0,0],[f(a,0),f(b,0),f(b,yb),f(a,ya)]);else q([X,0,b],[X,0,a],[X,ya,a],[X,yb,b],[-1,0,0],[f(b,0),f(a,0),f(a,ya),f(b,yb)]);}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("normal",new THREE.Float32BufferAttribute(n,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(u,2));return g;
}
export function buildStand(o,rnd){ // {w,kind,trim,seat,fill,banner:Texture,hat: részletes hátfal}
  const S=STANDS[o.kind],n=Math.max(1,Math.round(o.w/S.w)),g=new THREE.Group(),mods=[],ppl=[];
  for(let i=0;i<n;i++){const x=(i-(n-1)/2)*S.w;mods.push({x,y:0,z:0,c:o.trim});
    for(const [r,d,h,z0,y0,gap] of S.blocks){const k=Math.floor((S.w-gap)/.5);
      for(let a=0;a<r;a++)for(let b=0;b<k;b++)if(rnd()<(o.fill||.82)*(.75+.35*Math.sin(x*.21+a*.4+b*.1)**2)){const up=rnd()<.10;
        ppl.push({x:x-S.w/2+gap+(b+.5)*(S.w-gap)/k+(rnd()-.5)*.08,y:z0+a*h,z:-(y0+a*d+d*(up?.3:.46)),row:up?2:0});}}}
  g.add(propMesh(o.kind,mods),crowdMesh(ppl,rnd));
  {const a=o.kind==="lelato_a",mh=a?.95:2.3,b=new THREE.Mesh(oldalas(S,n*S.w,mh,a?.72:1.15,a?.13:.24,Math.max(1,Math.round(n*S.w/(a?10:24)))),mellved(o.trim,!o.banner));b.receiveShadow=true;b.name="uj-mellved";g.add(b);}
  if(o.banner){const b=new THREE.Mesh(new THREE.PlaneGeometry(Math.min(n*S.w*.7,40),Math.min(n*S.w*.7,40)*.036+.35),new THREE.MeshStandardMaterial({map:o.banner,roughness:.6}));b.position.set(0,o.kind==="lelato_a"?.74:1.2,.27);g.add(b);}
  /* hátfal kívülről: sötét burkolat feliratcsíkkal, nem üres fehér lap */
  {const [r,,h,z0]=S.blocks[S.blocks.length-1],H=z0+(r-1)*h+1.1,B=(m,w,q,y,dz)=>{const b=new THREE.Mesh(new THREE.PlaneGeometry(w,q),m);b.rotation.y=Math.PI;b.position.set(0,y,-S.depth-dz);b.name="lelatoHat";g.add(b);return b;};
   if(!hatlap)hatlap=new THREE.MeshStandardMaterial({color:0x27313d,roughness:.75,metalness:.2});if(o.hat){const b=B(hatfal(),n*S.w,H,H/2,.12),u=b.geometry.attributes.uv,k=Math.max(1,Math.round(n*S.w/12));for(let i=0;i<4;i++)u.setX(i,u.getX(i)*k);}else B(hatlap,n*S.w,H,H/2,.12);
   if(o.banner)B(new THREE.MeshStandardMaterial({map:o.banner,roughness:.6}),Math.min(n*S.w*.8,40),Math.min(n*S.w*.8,40)*.036+.7,H*.72,.16);}
  const cn=260,cp=new Float32Array(cn*3);for(let i=0;i<cn;i++){cp[i*3]=(rnd()-.5)*n*S.w;cp[i*3+1]=rnd();cp[i*3+2]=2-rnd()*S.depth;}
  const cg=new THREE.BufferGeometry();cg.setAttribute("position",new THREE.BufferAttribute(cp,3));cg.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,8,-6),n*S.w);const cf=new THREE.Points(cg,confetti);cf.name="confetti";g.add(cf);
  g.userData.noMerge=true;g.userData.crowd={persons:ppl.length,depth:S.depth,totalSeats:ppl.length};g.name="stand:"+o.kind;return g;
}
/* Homlokzat festése egy vászonra csempékből: st stílus (0-15), cols x rows ablakcella */
export function paintFacade(x,w,h,bx,ex,rx,st,cols,rows,lit,rnd,tone){
  const I=facade.img.width/4,M=facade.glass.width/4,sx=st%4,sy=Math.floor(st/4),cw=w/cols,ch=h/rows,W=ex.canvas.width,H=ex.canvas.height,ew=W/cols,eh=H/rows;
  const cell=(c,im,q,i,j,a,b,ground)=>{const X=ground?ground%4:sx,Y=ground?Math.floor(ground/4):sy,r=rows-1-j;c.drawImage(im,(X+(i%2)/CELLS)*q,(Y+(1-r%2)/CELLS)*q,q/2,q/2,i*a,j*b,a+.6,b+.6);};
  const gs=j=>rows>=8&&j>=rows-2?(st===2||st===3||st===8?13:st===4||st===10?12:st===5||st===6?15:14):0;
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)cell(x,facade.img,I,i,j,cw,ch,gs(j));
  if(tone){x.globalCompositeOperation="multiply";x.fillStyle=tone;x.fillRect(0,0,w,h);x.globalCompositeOperation="source-over";}
  ex.fillStyle="#000";ex.fillRect(0,0,W,H);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){if(rnd()>(gs(j)?.9:lit))continue;const v=.35+rnd()*.65,k=rnd(),r=k<.7?[255,196,120]:k<.88?[255,226,180]:[190,214,255];
    const g=ex.createLinearGradient(0,j*eh,0,(j+1)*eh),q=a=>"rgb("+r.map(c=>Math.round(c*v*a)).join()+")";g.addColorStop(0,q(1));g.addColorStop(1,q(.45));ex.fillStyle=g;ex.fillRect(i*ew,j*eh,ew+1,eh+1);}
  ex.globalCompositeOperation="multiply";for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)cell(ex,facade.glass,M,i,j,ew,eh,gs(j));
  ex.globalCompositeOperation="lighter";for(let j=0;j<rows;j++)if(gs(j))for(let i=0;i<cols;i++)cell(ex,facade.lamp,M,i,j,ew,eh,gs(j));ex.globalCompositeOperation="source-over";
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)cell(rx,facade.rough,M,i,j,ew,eh,gs(j));
}
