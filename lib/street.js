/* Éjszakai utca: kivilágított üzletsor, neontáblák, lámpaudvarok és fénytócsák. Egy-egy rajzolási hívás fajtánként.
   Képek: assets/team/shops.webp (scripts/props/shops.py), assets/team/neon.webp (scripts/props/neon.py) */
import * as THREE from "three";
import {propU} from "./props.js";

const load=n=>{const t=new THREE.TextureLoader().load("./assets/team/"+n+".webp",undefined,undefined,()=>console.error("Hiányzó kép: "+n));t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;};
const shopTex=load("shops"),neonTex=load("neon"),D=new THREE.Object3D();
/* az uv a példány mezőjére esik: aCell = (x0,y0,szélesség,magasság) a képen */
function cellMat(map,front,key,glow){
  const m=new THREE.MeshStandardMaterial({map,roughness:.55,metalness:.1});
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{uNight:propU.night,uT:propU.time});
    sh.vertexShader="attribute vec4 aCell;varying float vFront,vSeed;\n"+sh.vertexShader.replace("#include <uv_vertex>",`#include <uv_vertex>
 vFront=${front};vMapUv=aCell.xy+uv*aCell.zw;vSeed=fract(sin(dot(instanceMatrix[3].xz,vec2(12.98,78.23)))*43758.5);`);
    sh.fragmentShader="uniform float uNight,uT;varying float vFront,vSeed;\n"+sh.fragmentShader
      .replace("#include <map_fragment>","#include <map_fragment>\n vec3 cm=diffuseColor.rgb;diffuseColor.rgb=mix(vec3(.045,.048,.055)*(.7+vSeed),cm*"+(glow>1.5?".5":".75")+",step(.5,vFront));")
      .replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
 totalEmissiveRadiance+=cm*step(.5,vFront)*mix(${glow>1.5?".9":".22"},${glow.toFixed(2)},uNight)${glow>1.5?"*(1.-.75*step(.985,vSeed)*step(.6,fract(sin(floor(uT*11.))*91.7)))":""};`);};
  m.customProgramCacheKey=()=>"utca"+key;return m;
}
const boxGeo=new THREE.BoxGeometry(1,1,1);boxGeo.translate(0,.5,0);
const shopMat=cellMat(shopTex,"step(.5,normal.z)","bolt",.95),signMat=cellMat(neonTex,"step(.5,abs(normal.z))","neon",2.3);
function inst(mat,list,name,cell){ // {x,y,z,rot,w,h,d,c}
  const g=boxGeo.clone(),a=new Float32Array(list.length*4),m=new THREE.InstancedMesh(g,mat,list.length);
  list.forEach((t,i)=>{D.position.set(t.x,t.y,t.z);D.rotation.set(0,t.rot,0);D.scale.set(t.w,t.h,t.d);D.updateMatrix();m.setMatrixAt(i,D.matrix);a.set(cell(t.c),i*4);});
  g.setAttribute("aCell",new THREE.InstancedBufferAttribute(a,4));m.name=name;m.userData.noMerge=true;m.computeBoundingSphere();return m;
}
const S=1/2048;
export const shopMesh=l=>inst(shopMat,l,"shops",c=>[c%2*.5+.001,1-(Math.floor(c/2)+1)*.25+.001,.498,.248]);
/* c<16: függőleges tábla, 16-35: fekvő */
export const signMesh=l=>inst(signMat,l,"neonSigns",c=>c<16?[(c*128+1)*S,1-767*S,126*S,766*S]:[((c-16)%4*512+2)*S,1-(768+(Math.floor((c-16)/4)+1)*256-2)*S,508*S,252*S]);
/* Fényudvar a lámpák körül: kamerafelé forduló, összeadódó pontok; közelről halványul, hogy ne takarjon */
const haloMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uNight:propU.night,uRain:propU.rain},
  vertexShader:`attribute float aS;attribute vec3 aC;uniform float uNight,uRain;varying vec3 vC;void main(){vec4 p=modelViewMatrix*vec4(position,1.);float d=-p.z;
 vC=aC*uNight*(.55+.45*uRain)*smoothstep(3.,14.,d)*(1.-smoothstep(240.,420.,d));gl_Position=vC.r+vC.g+vC.b<.004?vec4(2.,2.,2.,1.):projectionMatrix*p;gl_PointSize=min(aS*projectionMatrix[1][1]*420./max(d,1.),260.);}`,
  fragmentShader:`varying vec3 vC;void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q);if(r>1.)discard;float f=1.-r;
 float star=exp(-abs(q.x)*26.)*exp(-abs(q.y)*3.2)+exp(-abs(q.y)*26.)*exp(-abs(q.x)*3.2);gl_FragColor=vec4(vC*(f*f*f*.26+exp(-r*18.)*1.5+star*.22*f),1.);}`});
export function haloPoints(list){ // {x,y,z,s,c:[r,g,b]}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(list.flatMap(t=>[t.x,t.y,t.z]),3));
  g.setAttribute("aS",new THREE.Float32BufferAttribute(list.map(t=>t.s),1));g.setAttribute("aC",new THREE.Float32BufferAttribute(list.flatMap(t=>t.c),3));
  const m=new THREE.Points(g,haloMat);m.name="halos";m.userData.noMerge=true;m.renderOrder=6;m.frustumCulled=false;return m;
}
/* Lágy fénytócsák: 5x5 pontos foltok, amelyek az út dőlését és ívét követik. list: [{p: 25 pont, c}] */
const poolMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,side:THREE.DoubleSide,uniforms:{uNight:propU.night},
  vertexShader:"attribute vec3 aC;varying vec2 vQ;varying vec3 vK;void main(){vQ=uv;vK=aC;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader:"uniform float uNight;varying vec2 vQ;varying vec3 vK;void main(){float f=max(0.,1.-dot(vQ,vQ));gl_FragColor=vec4(vK*f*f*uNight,1.);}"});
export function poolMesh(list){
  const n=list.length,p=new Float32Array(n*75),u=new Float32Array(n*50),c=new Float32Array(n*75),x=[],g=new THREE.BufferGeometry();
  list.forEach((t,k)=>{p.set(t.p,k*75);for(let i=0;i<25;i++){u[k*50+i*2]=Math.floor(i/5)/2-1;u[k*50+i*2+1]=i%5/2-1;c.set(t.c,k*75+i*3);}
    for(let a=0;a<4;a++)for(let b=0;b<4;b++){const o=k*25+a*5+b;x.push(o,o+1,o+5,o+1,o+6,o+5);}});
  g.setAttribute("position",new THREE.BufferAttribute(p,3));g.setAttribute("uv",new THREE.BufferAttribute(u,2));g.setAttribute("aC",new THREE.BufferAttribute(c,3));g.setIndex(x);
  const m=new THREE.Mesh(g,poolMat);m.name="lightPools";m.userData.noMerge=true;m.renderOrder=3;m.frustumCulled=false;return m;
}
/* Hulló cseresznyeszirmok a kamera körül: a mozgást a grafikus kártya számolja */
const petalMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:propU.time,uNight:propU.night},
  vertexShader:`uniform float uT;attribute float aR;varying float vR,vA;void main(){vec3 b=vec3(52.,15.,52.),p=position*b;p.y-=uT*(.7+aR*.7);p.x+=uT*1.3+sin(uT*1.4+aR*40.)*.8;p.z+=cos(uT*1.1+aR*70.)*.8;
 p=mod(p-cameraPosition+b*.5,b)-b*.5;vec4 v=viewMatrix*vec4(p+cameraPosition,1.);float d=-v.z;vA=smoothstep(1.2,4.,d)*(1.-smoothstep(18.,26.,length(p)));vR=aR*40.+uT*(1.+aR*3.);gl_Position=projectionMatrix*v;gl_PointSize=min((.07+aR*.05)*projectionMatrix[1][1]*560./max(d,.5),34.);}`,
  fragmentShader:`uniform float uNight;varying float vR,vA;void main(){vec2 q=gl_PointCoord*2.-1.;float c=cos(vR),s=sin(vR);q=mat2(c,-s,s,c)*q;q.y/=.35+.35*abs(sin(vR*.7));if(dot(q,q)>1.||vA<.02)discard;
 gl_FragColor=vec4(mix(vec3(1.,.55,.66),vec3(1.,.82,.86),q.x*.5+.5)*mix(1.,.5,uNight),vA*.92);
 #include <colorspace_fragment>
 }`});
export function petalField(n){
  const p=new Float32Array(n*3).map(()=>Math.random()),g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(p,3));g.setAttribute("aR",new THREE.BufferAttribute(new Float32Array(n).map(()=>Math.random()),1));
  const m=new THREE.Points(g,petalMat);m.name="petals";m.userData.noMerge=true;m.frustumCulled=false;m.renderOrder=7;return m;
}
export function keepStreet(G,M,T){G.add(boxGeo);for(const m of [shopMat,signMat,haloMat,poolMat,petalMat])M.add(m);T.add(shopTex);T.add(neonTex);}
