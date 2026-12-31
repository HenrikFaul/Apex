/* Éjszakai utca: kivilágított üzletsor, neontáblák, lámpaudvarok és fénytócsák. Egy-egy rajzolási hívás fajtánként.
   Képek: assets/team/shops.webp (scripts/props/shops.py), assets/team/neon.webp (scripts/props/neon.py) */
import * as THREE from "three";
import {propU} from "./props.js";
import {markaKep,vanMarka} from "./marka-rajz.js";

const load=n=>{const t=new THREE.TextureLoader().load("./assets/team/"+n+".webp",k=>{if(vanMarka(n))markaKep(k,n);},undefined,()=>console.error("Hiányzó kép: "+n));t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;};
const shopTex=load("shops"),neonTex=load("neon"),D=new THREE.Object3D();
/* A bolt oldalfala méterben: tégla, világos klinker vagy vakolat (épületenként más), lábazat, párkány, emeleti ablakok; a mész és a kosz lefelé folyik.
   Messziről a fugák az átlagszínbe simulnak, nem vibrálnak. abl: 1 üveg, 2 kivilágított üveg */
const OLDAL=`float hs(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
vec3 oldal(){vec2 m=vMe.xy;float H=vMe.z,px=max(fwidth(m.x),fwidth(m.y)),n1=hs(floor(vec2(m.x*1.7,3.))),n2=hs(floor(vec2(m.x*1.7+1.,3.))),nx=fract(m.x*1.7),cs=mix(n1,n2,nx*nx*(3.-2.*nx));
 bool vak=vSeed>.62;vec2 b=vec2(m.x/.26,m.y/.085);b.x+=.5*mod(floor(b.y),2.);vec2 q=fract(b);float ko=smoothstep(.10,.025,px),fu=smoothstep(0.,.05,q.x)*smoothstep(1.,.95,q.x)*smoothstep(0.,.14,q.y)*smoothstep(1.,.88,q.y);
 vec3 te=vSeed<.36?vec3(.205,.078,.050):vec3(.300,.225,.155),c=vak?mix(vec3(.420,.385,.330),vec3(.250,.300,.310),step(.82,vSeed)):mix(te*.96+.012,mix(vec3(.24,.22,.20),te*(.72+.56*hs(floor(b))),fu),ko);
 if(vak){vec2 f=abs(fract(m/vec2(2.4,1.6)+.5)-.5)*vec2(2.4,1.6);c*=1.-.28*smoothstep(.03+px,.01,min(f.x,f.y));}
 c*=1.-.42*cs*smoothstep(H-2.6,H,m.y)-.30*smoothstep(1.1,0.,m.y)*(.4+.6*cs);
 float em=floor((m.y-3.4)/3.1),y=m.y-3.4-em*3.1,x=(fract(m.x/2.7)-.5)*2.7;if(em>=0.&&H-(3.4+em*3.1)>2.9){vec2 w=vec2(abs(x),abs(y-1.55));float r=max(w.x-.62,w.y-.85);
  if(r<0.){float fk=hs(vec2(floor(m.x/2.7),em+vSeed*31.));abl=fk>.6?2.:1.;c=mix(vec3(.020,.027,.034),vec3(.115,.150,.185),smoothstep(-.8,.9,y-1.55+x*.5));c=mix(c,vec3(.30,.27,.22),step(.72,fk)*step(1.55+(.2-fk)*1.2,y)*.7);if(min(-r,abs(x))<.045){c=vec3(.23,.23,.22);abl=0.;}}
  else if(r<.10)c=vec3(.34,.325,.30);else if(w.x<.80&&y>.52&&y<.62)c=vec3(.36,.345,.32);else c*=1.-.35*step(w.x,.62)*smoothstep(.6,0.,.60-y)*step(y,.60)*cs;}
 if(m.y>H-.42)c=vec3(.33,.315,.29)*(m.y>H-.10?1.15:.86);else c*=1.-.5*smoothstep(H-.85,H-.42,m.y);
 c*=.78;if(m.y<.45)c=vec3(.155,.150,.145)*(.8+.4*cs);return c;}
`;
/* az uv a példány mezőjére esik: aCell = (x0,y0,szélesség,magasság) a képen */
function cellMat(map,front,key,glow){
  const m=new THREE.MeshStandardMaterial({map,roughness:.55,metalness:.1});
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{uNight:propU.night,uT:propU.time});
    sh.vertexShader="attribute vec4 aCell;varying float vFront,vSeed;varying vec2 vOld;varying vec3 vMe;\n"+sh.vertexShader.replace("#include <uv_vertex>",`#include <uv_vertex>
 vFront=${front};vMapUv=aCell.xy+uv*aCell.zw;vOld=vec2(uv.x,uv.y*step(abs(normal.y),.5)-step(.5,abs(normal.y))*9.);vSeed=fract(sin(dot(instanceMatrix[3].xz,vec2(12.98,78.23)))*43758.5);vMe=vec3(uv.x*length(instanceMatrix[abs(normal.x)>.5?2:0].xyz),uv.y*length(instanceMatrix[1].xyz),length(instanceMatrix[1].xyz));`);
    sh.fragmentShader="uniform float uNight,uT;varying float vFront,vSeed;varying vec2 vOld;varying vec3 vMe;float abl;\n"+OLDAL+sh.fragmentShader
      .replace("#include <map_fragment>","#include <map_fragment>\n vec3 cm=diffuseColor.rgb;abl=0.;vec3 tegla=vFront<.5&&vOld.y>=0.?oldal():vec3(.10);diffuseColor.rgb=mix(tegla,cm*"+(glow>1.5?".5":".75")+",step(.5,vFront));")
      .replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
 totalEmissiveRadiance+=(1.-step(.5,vFront))*step(0.,vOld.y)*uNight*diffuseColor.rgb*vec3(1.,.72,.42)*(.25+2.6*exp(-pow(abs((fract(vOld.x*2.)-.5)*(2.2+3.4*vOld.y)),2.)*2.)*vOld.y*vOld.y)*(1.-abl)+vec3(1.,.66,.34)*max(0.,abl-1.)*uNight*.8;totalEmissiveRadiance+=cm*step(.5,vFront)*mix(${glow>1.5?".9":".22"},${glow.toFixed(2)},uNight)${glow>1.5?"*(1.-.75*step(.985,vSeed)*step(.6,fract(sin(floor(uT*11.))*91.7)))":""};`);};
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
export const shopMesh=l=>inst(shopMat,l,"shops",c=>[c%2*.5+.001,1-(Math.floor(c/2)+1)/6+.001,.498,1/6-.002]);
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
/* Fényfüzér a pálmatörzsek körül: list {x,y,z,h} */
const fairyMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uNight:propU.night,uT:propU.time},
  vertexShader:`attribute float aR;uniform float uNight,uT;varying float vA;void main(){vec4 p=modelViewMatrix*vec4(position,1.);float d=-p.z;vA=uNight*(.72+.28*sin(uT*3.+aR*50.))*(1.-smoothstep(150.,260.,d));gl_Position=vA<.01?vec4(2.,2.,2.,1.):projectionMatrix*p;gl_PointSize=clamp(.17*projectionMatrix[1][1]*420./max(d,1.),1.6,26.);vA*=min(1.,45./d+.25);}`,
  fragmentShader:"varying float vA;void main(){float r=length(gl_PointCoord*2.-1.),f=max(0.,1.-r);gl_FragColor=vec4(vec3(1.,.66,.28)*vA*(f*f*.8+smoothstep(.42,.1,r)*2.),1.);}"});
export function fairyLights(list){
  const p=[],a=[];for(const t of list)for(let y=.5,k=0;y<t.h;y+=.16,k++){const q=k*1.25;p.push(t.x+Math.cos(q)*.27,t.y+y,t.z+Math.sin(q)*.27);a.push((k*.37+t.x)%1);}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("aR",new THREE.Float32BufferAttribute(a,1));
  const m=new THREE.Points(g,fairyMat);m.name="fairyLights";m.userData.noMerge=true;m.frustumCulled=false;m.renderOrder=5;return m;
}
/* Hulló cseresznyeszirmok a kamera körül: a mozgást a grafikus kártya számolja */
const petalMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:propU.time,uNight:propU.night,uMag:{value:540}},
  vertexShader:`uniform float uMag;uniform float uT;attribute float aR;varying float vR,vA;void main(){vec3 b=vec3(52.,15.,52.),p=position*b;p.y-=uT*(.7+aR*.7);p.x+=uT*1.3+sin(uT*1.4+aR*40.)*.8;p.z+=cos(uT*1.1+aR*70.)*.8;
 p=mod(p-cameraPosition+b*.5,b)-b*.5;vec4 v=viewMatrix*vec4(p+cameraPosition,1.);float d=-v.z;vA=smoothstep(1.2,4.,d)*(1.-smoothstep(18.,26.,length(p)));vR=aR*40.+uT*(1.+aR*3.);gl_Position=projectionMatrix*v;gl_PointSize=clamp((.040+aR*.028)*projectionMatrix[1][1]*uMag/max(d,.5),1.5,.045*uMag);}`,
  fragmentShader:`uniform float uNight;varying float vR,vA;void main(){vec2 q=gl_PointCoord*2.-1.;float c=cos(vR),s=sin(vR);q=mat2(c,-s,s,c)*q;q.y/=.35+.35*abs(sin(vR*.7));if(dot(q,q)>1.||vA<.02)discard;
 gl_FragColor=vec4(mix(vec3(1.,.55,.66),vec3(1.,.82,.86),q.x*.5+.5)*mix(1.,.5,uNight),vA*.92);
 #include <colorspace_fragment>
 }`});
export function petalField(n){
  const p=new Float32Array(n*3).map(()=>Math.random()),g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(p,3));g.setAttribute("aR",new THREE.BufferAttribute(new Float32Array(n).map(()=>Math.random()),1));
  const m=new THREE.Points(g,petalMat);m.name="petals";m.userData.noMerge=true;m.frustumCulled=false;m.renderOrder=7;
  /* a szirom mérete a rajzfelület magasságához igazodik: telefonon eddig két és félszer akkora volt */
  m.onBeforeRender=r=>{const c=r.getRenderTarget();petalMat.uniforms.uMag.value=(c?c.height:r.domElement.height)/2;};return m;
}
/* Díszes háztömbök: Cycles-szel készült homlokzat nappali színnel és esti fénnyel, a kiálló részek valódi mélységgel.
   deco: Miami art deco szállodái (scripts/props/deco.py), pal: Duna-parti paloták (scripts/props/palota.py) */
export const BLOCKS={
  deco:{w:14,h:16,body:14.3,d:11,wall:[.06,.262],relief:[[-1.15,1.15,4,16,.9],[-6.9,-1.5,6.46,6.64,.75],[1.5,6.9,6.46,6.64,.75],[-6.9,-1.5,9.56,9.74,.75],[1.5,6.9,9.56,9.74,.75],[-6.9,-1.5,12.66,12.84,.75],[1.5,6.9,12.66,12.84,.75],[-7,7,13.45,14.3,.32],[-6.95,-1.45,2.56,3.66,1.3],[1.45,6.95,2.56,3.66,1.3],[-1.5,1.5,3.36,3.64,1.9]]},
  pal:{w:18,h:20.57,body:18,d:14,wall:[.02,.262],relief:[[-9,9,17.45,18,1.05],[-9,9,14.1,14.32,.6],[-9,9,5,5.3,.5],...[-8.8,-6,-3,0,3,6,8.8].flatMap(x=>[[x-.4,x+.4,5.4,13.9,.36],[x-.3,x+.3,14.4,17,.22]])]}};
const blockT={};
function blockAssets(k){
  if(blockT[k])return blockT[k];const B=BLOCKS[k],p=[],n=[],u=[],x=[];
  const face=(v,N,q)=>{const o=p.length/3;v.forEach((a,i)=>{p.push(...a);n.push(...N);u.push(...q[i]);});x.push(o,o+1,o+2,o,o+2,o+3);};
  const U=(a,b)=>[(a+B.w/2)/B.w,b/B.h],box=(x0,x1,z0,z1,d,back)=>{const F=[U(x0,z0),U(x1,z0),U(x1,z1),U(x0,z1)],e=.12,L=x=>[U(x,z0),U(x+e,z0),U(x+e,z1),U(x,z1)],W=[B.wall,B.wall,B.wall,B.wall];
    face([[x0,z0,d],[x1,z0,d],[x1,z1,d],[x0,z1,d]],[0,0,1],F);
    const sL=back<0?[U(x1-B.d,z0),U(x1,z0),U(x1,z1),U(x1-B.d,z1)]:L(x0),sR=back<0?[U(x0,z0),U(x0+B.d,z0),U(x0+B.d,z1),U(x0,z1)]:L(x1-e);
    face([[x0,z0,back],[x0,z0,d],[x0,z1,d],[x0,z1,back]],[-1,0,0],sL);face([[x1,z0,d],[x1,z0,back],[x1,z1,back],[x1,z1,d]],[1,0,0],sR);
    face([[x0,z1,d],[x1,z1,d],[x1,z1,back],[x0,z1,back]],[0,1,0],W);if(back>=0)face([[x0,z0,0],[x1,z0,0],[x1,z0,d],[x0,z0,d]],[0,-1,0],W);};
  const w=B.w/2;box(-w,w,0,B.body,0,-B.d);for(const r of B.relief)box(...r,0);
  face([[-w,B.body,-.05],[w,B.body,-.05],[w,B.h,-.05],[-w,B.h,-.05]],[0,0,1],[U(-w,B.body),U(w,B.body),U(w,B.h),U(-w,B.h)]);
  const g=new THREE.BufferGeometry();[["position",p,3],["normal",n,3],["uv",u,2]].forEach(([a,l,i])=>g.setAttribute(a,new THREE.Float32BufferAttribute(l,i)));g.setIndex(x);
  const day=load(k),night=load(k+"-n"),m=new THREE.MeshStandardMaterial({map:day,roughness:.7,alphaTest:.5,side:THREE.DoubleSide});
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{uNight:propU.night,uGlow:blockGlow,tN:{value:night}});
    sh.vertexShader="attribute vec4 aCell;\n"+sh.vertexShader.replace("#include <uv_vertex>","#include <uv_vertex>\n vMapUv=aCell.xy+uv*aCell.zw;");
    sh.fragmentShader="uniform sampler2D tN;uniform float uNight,uGlow;\n"+sh.fragmentShader.replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\n {vec3 e=texture2D(tN,vMapUv).rgb;totalEmissiveRadiance+=e*(1.+1.6*dot(e,e)*.33)*mix(uGlow,1.35,uNight);}");};
  m.customProgramCacheKey=()=>"haztomb";return blockT[k]={g,m,day,night};
}
export const blockGlow={value:.2};
export function blockMesh(k,list){ // {x,y,z,rot,c}
  const A=blockAssets(k),g=A.g.clone(),a=new Float32Array(list.length*4),m=new THREE.InstancedMesh(g,A.m,list.length);
  list.forEach((t,i)=>{D.position.set(t.x,t.y,t.z);D.rotation.set(0,t.rot,0);D.scale.set(1,1,1);D.updateMatrix();m.setMatrixAt(i,D.matrix);a.set([t.c%2*.5+.0006,1-(Math.floor(t.c/2)+1)/3+.0006,.4988,1/3-.0012],i*4);});
  g.setAttribute("aCell",new THREE.InstancedBufferAttribute(a,4));m.name="blocks";m.userData.noMerge=true;m.castShadow=m.receiveShadow=true;m.computeBoundingSphere();return m;
}
export function keepStreet(G,M,T){for(const k in blockT){G.add(blockT[k].g);M.add(blockT[k].m);T.add(blockT[k].day);T.add(blockT[k].night);}G.add(boxGeo);for(const m of [shopMat,signMat,haloMat,poolMat,petalMat,fairyMat])M.add(m);T.add(shopTex);T.add(neonTex);}
