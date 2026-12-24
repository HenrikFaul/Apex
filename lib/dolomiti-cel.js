/* Dolomitok: az esti befutó fényei — lámpák, fényfüzérek, reflektorok, görögtűz és a nedves aszfalton elnyúló tükörképük —, zászlók a célnál.
   Minden fény az alkonnyal (DU.uAlk) gyullad ki, nappal nem látszik. */
import * as THREE from "three";
import {DU} from "./dolomiti-kozos.js";
import {sm,tart,U} from "./garda-kozos.js";
/* látszólagos nedvesség a városi szakaszon alkonyatkor: csak a felület csillog, a tapadást nem változtatja */
export const celNedv=(s,L,cel,k)=>k*Math.max(sm(cel-L-250,cel-L+150,s>L*.5?s-L:s)*(1-sm(420,640,s>L*.5?s-L:s)),0);
/* a fények ereje: alkony, éjszaka vagy eső */
export const FENY={value:0};
let _g=null,_c=null;const _z={};
/* fénygömb: a kamera felé forduló pont, [szín], [méter, villódzás, -, -] */
const gombAnyag=()=>_g||(_g=tart(new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uA:FENY,uT:{value:0},uH:{value:720}},
  vertexShader:"attribute vec3 aC;attribute vec2 aS;uniform float uA,uT,uH;varying vec3 vC;void main(){float v=1.-aS.y*(.35+.35*sin(uT*31.+position.x*7.)*sin(uT*17.+position.z*3.));vec4 q=modelViewMatrix*vec4(position,1.);float d=-q.z;vC=aC*v*smoothstep(.25,.8,uA)*exp(-max(d,0.)*.0022);gl_Position=uA>.05?projectionMatrix*q:vec4(2.,2.,2.,1.);gl_PointSize=clamp(aS.x*uH*projectionMatrix[1][1]*.5/max(1.,d),1.5,340.);}",
  fragmentShader:"varying vec3 vC;void main(){float r=length(gl_PointCoord*2.-1.);if(r>1.)discard;float a=1.-r;gl_FragColor=vec4(vC*(a*a*a*.5+smoothstep(.16,.02,r)*1.5),1.);}"})));
/* tükörkép: a lámpa és a kamera közé, az útra fektetett sáv */
const csikAnyag=()=>_c||(_c=tart(new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,uniforms:{uA:FENY,uT:{value:0},uUt:{value:0}},
  vertexShader:`attribute vec4 aP;attribute vec3 aC;uniform float uA,uUt;varying vec3 vC,vW;varying vec2 vQ;void main(){
 vec2 k=cameraPosition.xz-aP.xz;float d=length(k);k/=max(d,.1);float hc=max(.6,cameraPosition.y-uUt),t=aP.w/(aP.w+hc),kz=d*t,h=min(d*.17,13.);vQ=vec2(position.x*2.,position.y*2.);
 vec3 p=vec3(aP.x,mix(aP.y,uUt,t)+.035,aP.z);p.xz+=k*(kz+position.y*2.*h)+vec2(-k.y,k.x)*position.x*2.*(.34+d*.011);vW=p;vC=aC*smoothstep(.35,.9,uA)*smoothstep(170.,50.,d)*smoothstep(4.,12.,d);
 gl_Position=uA>.05?projectionMatrix*viewMatrix*vec4(p,1.):vec4(2.,2.,2.,1.);}`,
  fragmentShader:`varying vec3 vC,vW;varying vec2 vQ;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float z(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){float a=exp(-vQ.x*vQ.x*5.)*pow(max(0.,1.-vQ.y*vQ.y),1.6)*(1.-smoothstep(.8,1.,abs(vQ.x)));vec2 q=mod(vW.xz,512.);a*=.35+.95*smoothstep(.3,.72,z(q*1.3)*.6+z(q*5.)*.4);gl_FragColor=vec4(vC*a*.42,1.);}`})));
const zaszloAnyag=o=>_z[o.zaszlo?1:0]||(_z[o.zaszlo?1:0]=tart((()=>{const c=document.createElement("canvas");c.width=256;c.height=64;const x=c.getContext("2d");for(let i=0;i<8;i++)for(let j=0;j<6;j++){x.fillStyle=(i+j)%2?"#17181a":"#eeece6";x.fillRect(i*16,j*10.7,16,11);}if(o.zaszlo)o.zaszlo(x);else ["#1f7a46","#eeece6","#b01c28"].forEach((s,i)=>{x.fillStyle=s;x.fillRect(128+i*42.7,0,43,64);});
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;const m=new THREE.MeshStandardMaterial({map:t,roughness:.85,side:THREE.DoubleSide});m.userData.uT={value:0};
  m.onBeforeCompile=s=>{s.uniforms.uT=m.userData.uT;s.vertexShader="attribute float aZ;uniform float uT;\n"+s.vertexShader.replace("#include <uv_vertex>","#include <uv_vertex>\n vMapUv=vec2(uv.x*.5+aZ*.5,uv.y);").replace("#include <begin_vertex>","#include <begin_vertex>\n {float f=uT*5.+instanceMatrix[3].x*3.;transformed.z+=uv.x*.20*sin(uv.x*5.-f);transformed.y+=uv.x*(.06*sin(f*.6)-.10);}");};m.customProgramCacheKey=()=>"dolozaszlo";return m;})()));
/* lampak: kandeláberek [{x,y,z}]; rejt: fénygömbök más forrásból */
export function celFenyek(C,T,lampak,O={}){
  const E=C.W/2,L=C.trackLen,r=C.rng(0xd0ce1),{sampleAt,sideSpot,low}=C,p=[],c=[],s=[],R=[],Rc=[],drot=[];
  const feny=(x,y,z,col,m,v=0)=>{p.push(x,y,z);c.push(...col);s.push(m,v);},tukor=(x,y,z,h,col)=>{R.push(x,y,z,h);Rc.push(...col);};
  const MEL=[1.,.60,.26],REF=[1.,.84,.62],PIR=[1.,.09,.05],ZOL=[.10,.95,.28];
  for(const l of lampak){feny(l.x,l.y+4.35,l.z,MEL,7.5);if(Math.abs(l.s)<620)tukor(l.x,l.y,l.z,4.4,MEL.map(q=>q*1.15));}
  /* reflektorok és felirat a célkapun */
  {const m=sampleAt(0),f=m.tan,e=m.side;for(const x of[-7.6,-4.3,4.3,7.6])for(const y of[-1.5,1.5]){const X=m.pos.x+e.x*x+f.x*y,Z=m.pos.z+e.z*x+f.z*y;feny(X,m.pos.y+10.15,Z,REF,5.5);if(y<0)tukor(X,m.pos.y,Z,10.1,REF.map(q=>q*.9));}
   for(const x of[-5.3,5.3])tukor(m.pos.x+e.x*x,m.pos.y,m.pos.z+e.z*x,7,[1.5,.62,.16]);tukor(m.pos.x,m.pos.y,m.pos.z,9,[.9,.12,.08]);}
  /* fényfüzérek az utca fölött */
  for(let q=-330;q<560;q+=q<60?31:47){if(Math.abs(q)<24)continue;const m=sampleAt(T.s2(q)),o=E+4.4,n=low?15:23,y=t=>m.pos.y+8.6-4*t*(1-t)*1.5,at=t=>[m.pos.x+m.side.x*o*(2*t-1),y(t),m.pos.z+m.side.z*o*(2*t-1)];
    for(let i=0;i<n;i++){const t=(i+.5)/n;feny(...at(t),MEL,1.7);drot.push(...at(i/n),...at((i+1)/n));}for(const sg of[-1,1]){const g=T.talaj(q,sg,o),v=at(sg>0?1:0);drot.push(v[0],g,v[2],v[0],v[1],v[2]);}
    tukor(m.pos.x,m.pos.y,m.pos.z,7.3,MEL.map(q=>q*.26));}
  /* görögtűz a nézők kezében */
  T.fustok=[];for(let i=0;i<(low?12:22);i++){const q=-165+i*(low?18:9.4)+r()*5,sg=i%2?1:-1,z=i%3===1,a=sideSpot(T.s2(q),sg,E+4.6+r()*2.2),y=T.talaj(q,sg,E+5)+2.25;T.fustok.push([a.x,y,a.z,z?1:0]);feny(a.x,y,a.z,z?ZOL:PIR,4.6,1);tukor(a.x,y-2.2,a.z,2.3,(z?ZOL:PIR).map(v=>v*1.1));}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("aC",new THREE.Float32BufferAttribute(c,3));g.setAttribute("aS",new THREE.Float32BufferAttribute(s,2));
  const G=gombAnyag(),o=new THREE.Points(g,G);o.name="dolomiti-fenyek-uj-cel";o.frustumCulled=false;o.renderOrder=7;o.userData.noMerge=true;C.G.add(o);
  const h=new THREE.InstancedBufferGeometry(),k=new THREE.PlaneGeometry(1,1,1,6);h.index=k.index;h.setAttribute("position",k.attributes.position);h.setAttribute("aP",new THREE.InstancedBufferAttribute(new Float32Array(R),4));h.setAttribute("aC",new THREE.InstancedBufferAttribute(new Float32Array(Rc),3));h.instanceCount=R.length/4;
  const Q=csikAnyag(),t=new THREE.Mesh(h,Q);t.name="dolomiti-tukor-uj-cel";t.frustumCulled=false;t.renderOrder=5;t.userData.noMerge=true;C.G.add(t);
  {const d=new THREE.BufferGeometry();d.setAttribute("position",new THREE.Float32BufferAttribute(drot,3));const l=new THREE.LineSegments(d,tart(new THREE.LineBasicMaterial({color:0x1b1a19})));l.name="dolomiti-fuzer";l.userData.noMerge=true;C.rangedAdd(l,700);}
  C.anims.push(t=>{FENY.value=Math.max(DU.uAlk.value,U.uEj.value,U.uKod.value>.9?.62:0);const a=FENY.value>.04;o.visible=a;const cam=C.camera.position,i=a?T.ut(cam.x,cam.z)[1]:-1;Q.visible=i>=0;if(!a)return;G.uniforms.uT.value=t%600;G.uniforms.uH.value=C.renderer?C.renderer.domElement.height:innerHeight*(devicePixelRatio||1);if(i>=0)Q.uniforms.uUt.value=C.samples[i].y;});
  /* lobogó kockás és olasz zászlók a nézők fölött */
  {const l=[];for(let i=0;i<(low?44:96);i++){const q=-215+r()*285,sg=r()<.62?-1:1,a=E+3.9+r()*3.6,m=sideSpot(T.s2(q),sg,a);if(!T.szabadO(m.x,m.z,.2))continue;l.push({...m,y:T.talaj(q,sg,a)+2.35+r()*.7,rot:m.rot+(r()-.5)*1.6,s:.8+r()*.5,k:r()<.55?0:1});}
   const f=new THREE.PlaneGeometry(1.15,.76,6,1);f.translate(.6,0,0);f.setAttribute("aZ",new THREE.InstancedBufferAttribute(new Float32Array(l.map(q=>q.k)),1));const D=new THREE.Object3D(),M=zaszloAnyag(O),v=new THREE.InstancedMesh(f,M,l.length),b=new THREE.CylinderGeometry(.014,.018,1.7,5);b.translate(0,-.45,0);const n=new THREE.InstancedMesh(b,tart(new THREE.MeshStandardMaterial({color:0x8d8a80,roughness:.6})),l.length);
   l.forEach((q,i)=>{D.position.set(q.x,q.y,q.z);D.rotation.set(0,q.rot,(i%7-3)*.06);D.scale.setScalar(q.s);D.updateMatrix();v.setMatrixAt(i,D.matrix);n.setMatrixAt(i,D.matrix);});for(const m of[v,n]){m.name="dolomiti-zaszlo";m.userData.noMerge=true;m.computeBoundingSphere();C.rangedAdd(m,420);}C.anims.push(t=>{M.userData.uT.value=t%600;});}
  C.stats.dolomiti.fenyek=[p.length/3,R.length/4];
}
