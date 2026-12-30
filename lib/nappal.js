/* Nappali pályák: valódi fű a pálya szélén, fűcsomók, fák lombárnyéka az úton, foszló gumifüst */
import * as THREE from "three";
import {propU} from "./props.js";

export const ZAJ=`float nH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float nN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(nH(i),nH(i+vec2(1,0)),f.x),mix(nH(i+vec2(0,1)),nH(i+vec2(1,1)),f.x),f.y);}`;
/* Fű: világléptékű minta, nyírt sávok, száraz és kopott foltok; a távolban sem olvad egyszínűvé */
export function fuves(m){
  const prev=m.onBeforeCompile,key=m.customProgramCacheKey.call(m);
  m.onBeforeCompile=(sh,r)=>{prev.call(m,sh,r);
    sh.vertexShader="varying vec3 vFu;\n"+sh.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vFu=(modelMatrix*vec4(position,1.)).xyz;");
    sh.fragmentShader="varying vec3 vFu;\n"+ZAJ+"\n"+sh.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
 {vec2 p=vFu.xz;float a=nN(p*.13),b=nN(p*.55+7.),c=nN(p*2.7),d=nN(p*11.),kz=1./(1.+length(vViewPosition)*.05);
 float vil=.62+.50*a+.24*(b-.5)+.34*(c-.5)+(d-.5)*.9*kz;
 vec3 zold=diffuseColor.rgb*vil;float sz=smoothstep(.60,.86,b*.6+a*.5);
 zold=mix(zold,dot(zold,vec3(.35,.55,.1))*vec3(1.55,1.18,.62),sz*.62);
 float kop=smoothstep(.70,.86,nN(p*.31+31.)*.7+c*.32);
 diffuseColor.rgb=mix(zold,vec3(.17,.125,.082)*(.7+.6*d),kop*.6);}`);};
  m.customProgramCacheKey=()=>key+"|fuves";return m;
}
/* Kavics és homok: szemcsék, gereblyézett sávok, keréknyomok */
export function kavicsos(m){
  const prev=m.onBeforeCompile,key=m.customProgramCacheKey.call(m);
  m.onBeforeCompile=(sh,r)=>{prev.call(m,sh,r);
    sh.vertexShader="varying vec3 vFu;\n"+sh.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vFu=(modelMatrix*vec4(position,1.)).xyz;");
    sh.fragmentShader="varying vec3 vFu;\n"+ZAJ+"\n"+sh.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
 {vec2 p=vFu.xz,u=vMapUv;float kz=1./(1.+length(vViewPosition)*.045),a=nN(p*.16),b=nN(p*.9+3.),c=nN(p*17.),d=nN(p*39.);
 float barazda=.5+.5*sin(u.x*46.+nN(p*.5)*2.4),nyom=smoothstep(.62,.80,nN(vec2(u.x*7.,u.y*.35+11.)))*smoothstep(.35,.6,nN(p*.07+19.));
 diffuseColor.rgb*=.66+.36*a+.30*(b-.5)+kz*(.85*(c-.5)+.7*(d-.5))+(barazda-.5)*.16;
 diffuseColor.rgb*=1.-.42*nyom;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.86,.92,.72),smoothstep(.62,.8,nN(p*.24+53.))*.7);}`);};
  m.customProgramCacheKey=()=>key+"|kavicsos";return m;
}
/* Fűcsomó: keresztbe tett kártyák, szálanként rajzolt képpel, széllel */
let csomoMat=null,csomoGeo=null;
function csomoKep(){
  const c=document.createElement("canvas");c.width=256;c.height=128;const x=c.getContext("2d");let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  /* hat töből legyezőszerűen szétnyíló szálak; a színük világos, mert a talaj színe szorozza */
  for(let i=0;i<150;i++){const t=i%6,k=26+t*41+(r()-.5)*16,o=(r()+r()-1),px=k+o*13,h=(46+r()*78)*(1-Math.abs(k-128)/420),d=o*46+(r()-.5)*18,w=2.3+r()*2.0,l=47+r()*19,a=84+r()*20,te=20+r()*12;
    const g=x.createLinearGradient(0,128,0,128-h);g.addColorStop(0,`hsl(${a},${te}%,${l*.80}%)`);g.addColorStop(1,`hsl(${a-8},${te+6}%,${l+12}%)`);
    x.fillStyle=g;x.beginPath();x.moveTo(px-w,128);x.quadraticCurveTo(px-w*.5+d*.25,128-h*.6,px+d,128-h);x.quadraticCurveTo(px+w*.7+d*.25,128-h*.55,px+w,128);x.fill();}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
export function csomoAnyag(){
  if(csomoMat)return csomoMat;
  const m=csomoMat=new THREE.MeshLambertMaterial({color:new THREE.Color(1.14,1.04,1.10),map:csomoKep(),alphaTest:.42,side:THREE.DoubleSide});
  m.onBeforeCompile=sh=>{sh.uniforms.uT=propU.time;sh.uniforms.uSnow=propU.snow;
    sh.vertexShader="uniform float uT;\n"+sh.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
 {vec4 o=instanceMatrix*vec4(0.,0.,0.,1.);transformed.x+=position.y*.16*sin(uT*1.9+o.x*.35+o.z*.27);}`)
      .replace("#include <defaultnormal_vertex>","vec3 transformedNormal=normalMatrix*vec3(0.,1.,0.);");
    sh.fragmentShader="uniform float uSnow;\n"+sh.fragmentShader.replace("#include <normal_fragment_begin>","#include <normal_fragment_begin>\n normal=normalize(vNormal);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.85,.92),uSnow*.85);")
      .replace("#include <map_fragment>","#include <map_fragment>\n diffuseColor.a*=1.+clamp(length(vViewPosition)*.020,0.,.80);");};
  m.customProgramCacheKey=()=>"fucsomo3";return m;
}
export function csomoForma(){
  if(csomoGeo)return csomoGeo;const p=[],u=[],n=[];
  for(let q=0;q<2;q++){const a=q*1.5708+.4,x=Math.cos(a)*.5,z=Math.sin(a)*.5;p.push(-x,0,-z,x,0,z,x,1,z,-x,0,-z,x,1,z,-x,1,-z);u.push(0,0,1,0,1,1,0,0,1,1,0,1);}
  for(let i=0;i<12;i++)n.push(0,1,0);
  csomoGeo=new THREE.BufferGeometry();csomoGeo.setAttribute("position",new THREE.Float32BufferAttribute(p,3));csomoGeo.setAttribute("uv",new THREE.Float32BufferAttribute(u,2));csomoGeo.setAttribute("normal",new THREE.Float32BufferAttribute(n,3));return csomoGeo;
}
/* Lombárnyék: fánként egy foltos ellipszis ott, ahová a nap az árnyékát veti. Csak az út környékére eső árnyék rajzolódik ki. */
const arnyMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.ZeroFactor,blendDst:THREE.SrcColorFactor,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,uniforms:{uEro:{value:.6}},
  vertexShader:"varying vec2 vP;varying vec3 vW;void main(){vP=uv*2.-1.;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}",
  fragmentShader:`uniform float uEro;varying vec2 vP;varying vec3 vW;
 ${ZAJ}
 void main(){float d=length(vP),l=nN(vW.xz*.9)*.5+nN(vW.xz*2.3+5.)*.32+nN(vW.xz*6.1)*.18;
 float a=smoothstep(.36,.60,l+.46*(1.-d*1.15))*smoothstep(1.,.72,d);a*=uEro*clamp(1.4-distance(cameraPosition,vW)/170.,0.,1.);
 gl_FragColor=vec4(mix(vec3(1.),vec3(.36,.42,.56),a),1.);}`});
const arnyGeo=new THREE.PlaneGeometry(2,2);
export let lombArny=null;let fak=[],ut=null,elozo=null;
export function lombArnyek(lista,palya,csoport){
  fak=lista;ut=palya;elozo=null;lombArny=null;if(!lista.length)return;
  lombArny=new THREE.InstancedMesh(arnyGeo,arnyMat,Math.min(700,lista.length));lombArny.name="lombArny";lombArny.count=0;lombArny.frustumCulled=false;lombArny.renderOrder=1;lombArny.userData.noMerge=true;csoport.add(lombArny);
}
export function lombFrissit(nap,ero){
  if(!lombArny)return;arnyMat.uniforms.uEro.value=ero;lombArny.visible=ero>.02&&nap.y>.05;
  if(!lombArny.visible||(elozo&&elozo.distanceToSquared(nap)<1e-4))return;elozo=nap.clone();
  const h=Math.hypot(nap.x,nap.z)||1,dx=-nap.x/h,dz=-nap.z/h,nyul=Math.min(4.5,h/nap.y),M=new THREE.Matrix4(),X=new THREE.Vector3(),Y=new THREE.Vector3(),Z=new THREE.Vector3(),C=new THREE.Vector3(),{samples,sides,tangents,half}=ut;let k=0;
  for(const t of fak){if(k>=lombArny.instanceMatrix.count)break;
    const L=t.h*.62*nyul,cx=t.x+dx*L,cz=t.z+dz*L;let b=1e9,j=0;for(let i=0;i<samples.length;i+=3){const q=samples[i],e=(q.x-cx)**2+(q.z-cz)**2;if(e<b){b=e;j=i;}}
    const R=t.r*(1+.32*Math.min(2.6,nyul-1>0?nyul-1:0));if(Math.sqrt(b)>half+R)continue;
    /* az út síkjában: hosszirányú és oldalirányú emelkedés */
    const p=samples[j],T=tangents[j],S=sides[j],lej=T.y/(Math.hypot(T.x,T.z)||1),ol=(ut.bank?(ut.bank(j,3)-ut.bank(j,-3))/6:0),mag=(x,z)=>{const ox=x-p.x,oz=z-p.z;return p.y+(ox*T.x+oz*T.z)*lej+(ox*S.x+oz*S.z)*ol;};
    C.set(cx,mag(cx,cz)+.05,cz);X.set(dx*R,0,dz*R);X.y=mag(cx+X.x,cz+X.z)+.05-C.y;Y.set(-dz*t.r,0,dx*t.r);Y.y=mag(cx+Y.x,cz+Y.z)+.05-C.y;Z.crossVectors(X,Y).normalize();if(Z.y<0){Y.negate();Z.negate();}
    M.makeBasis(X,Y,Z).setPosition(C);lombArny.setMatrixAt(k++,M);}
  lombArny.count=k;lombArny.instanceMatrix.needsUpdate=true;
}
/* Füst: több egymásra csúszó gomoly, foszló széllel */
export function fustKep(){
  const S=128,c=document.createElement("canvas");c.width=c.height=S;const x=c.getContext("2d"),im=x.createImageData(S,S);
  const h=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v);},n=(a,b)=>{const i=Math.floor(a),j=Math.floor(b);let f=a-i,g=b-j;f=f*f*(3-2*f);g=g*g*(3-2*g);return(h(i,j)*(1-f)+h(i+1,j)*f)*(1-g)+(h(i,j+1)*(1-f)+h(i+1,j+1)*f)*g;};
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){const u=i/S*2-1,v=j/S*2-1,z=n(i*.045,j*.045)*.55+n(i*.11+9,j*.11)*.3+n(i*.26,j*.26+4)*.15,d=Math.hypot(u,v)+(z-.5)*.75,a=Math.max(0,1-d/.86),k=(j*S+i)*4,f=.78+.22*z;
    im.data[k]=im.data[k+1]=im.data[k+2]=255*f;im.data[k+3]=255*Math.pow(a,1.25)*(.35+.65*z)*(Math.hypot(u,v)<.98?1:0);}
  x.putImageData(im,0,0);return new THREE.CanvasTexture(c);
}
export function keepNappal(G,M,T){G.add(arnyGeo);M.add(arnyMat);if(csomoGeo)G.add(csomoGeo);if(csomoMat){M.add(csomoMat);T.add(csomoMat.map);}}
