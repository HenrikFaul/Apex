/* Fák minden pályán: tölgy, bükk, hárs, nyár, erdeifenyő, luc, bokor; datolya-, kanári, legyező- és kókuszpálma, ciprus; a sivatagban óriáskaktusz, józsuafa, bokor és száraz fű.
   Közel levélcsomós (a pálmáknál levélcsíkos) modell, távol a kamera felé forduló kép saját felületiránnyal. A modelleket és a képeket a scripts/props/lomb_fak.py, palma_fak.py és sivatag.py készíti.
   lombok(C,L): L a kártyafák listája {x,y,z,h,w,v,c}; a visszaadott lista azoké, amelyeknek itt nincs megfelelőjük (pálma, bambusz…), ezek kártyák maradnak.
   C: {G,camera,anims,rangedAdd,szunet,el,low,mobil,osz,nap: a nap iránya (Vector3),sivatag: a szárnyas pálma datolya, máshol kanári is; hosszu: sok kilométeres pálya, a távoli cellák kikapcsolnak} */
import * as THREE from "three";
import {kep,tart,megtart} from "./garda-kozos.js";
import {fakBe} from "./dolomiti-fak.js";
import {propU} from "./props.js";
import {kodTav} from "./valos.js";
import {zajU,zajF} from "./zajkep.js";
/* kártyafajta → [fajta, magassági szorzó, szín] */
const LUC=[5,1.16,[.66,.71,.78]],FAJ={0:LUC,1:LUC,2:LUC,3:[2,1.05,[1.0,1.02,.92]],4:[0,1.12,[.98,1,.88]],5:[0,1.08,[1.06,1.02,.86]],6:[2,1.05,[.96,1.06,.92]],7:[7,.95,[.84,.90,.80]],11:[12,1.04,[1,1,1]],12:[4,1,[.95,1,.9]],13:[0,1,[.92,.98,.86]],14:[1,1,[1,1,.88]],15:[4,1,[1.1,1.06,1]],16:[1,1.25,[1.75,.98,1.28],1],17:[1,1,[1.08,1.1,.9]],18:[4,1,[1,1,.95]],21:[1,1,[.80,.95,.84]],8:[8,1.10,[1,1,1]],9:[10,1.06,[1,1,1]],10:[11,1.08,[1,1,1]],23:[15,1.05,[1,1,1]],24:[13,1,[1,1,1]],25:[14,1,[1,1,1]],26:[16,1,[1,1,1]]};
/* a kép szélessége a magassághoz: ugyanakkora, mint a modellé */
const PA=8,SZ=13 /* 8-tól pálma és ciprus, 13-tól sivatagi növény */,kesz=i=>i<PA?"l":i<SZ?"p":"s",SK=i=>i===7?1.05:1,TM=[1.015,1.015,1.93,1.33] /* a sivatagi növények távoli képe ennyivel kisebb a mezőjénél */,U={uK:{value:new THREE.Vector3()},uR:{value:80},uNap:{value:new THREE.Vector3(.5,.6,.3)},uT:propU.time,uEj:propU.night,uHo:propU.snow};
const ZAJ=zajF("zz")+`
uniform vec3 uNap;uniform float uEj,uHo;
`;
/* virágzó vagy őszi fa: a zöld levél a példány színét kapja, a fényessége marad */
const SZIN="if(vColor.r>vColor.g*1.3){float l=dot(diffuseColor.rgb,vec3(.25,.65,.1));diffuseColor.rgb=vColor*pow(l,.72)*1.05;}else diffuseColor.rgb*=vColor;";
const HO="if(uHo>0.){float sl=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.67,.75)*(.55+sl*2.5),uHo*.85*smoothstep(.10,.85,(inverse(mat3(viewMatrix))*normal).y+.25*zz(vWP.xz*3.+vWP.y*2.)));}";
const FENY=(k,lev)=>`#include <lights_fragment_end>
 {float nl=clamp(uNap.y*3.+.15,0.,1.)*(1.-uEj),at=pow(max(dot(normalize(vWP-cameraPosition),uNap),0.),2.)*${lev};reflectedLight.directDiffuse+=diffuseColor.rgb*(at*${k}*vec3(1.,.95,.5)*nl);reflectedLight.indirectDiffuse*=1.+.55*(1.-uEj)*${lev};reflectedLight.directSpecular*=.2;reflectedLight.indirectSpecular*=.1;}`;
/* levélcsomó: a lap a csomó közepén áll, és mindig a kamera felé fordul */
const CSOMO=`vec2 cs=vec2(0.);if(uv.x>=0.){float mv=floor(uv.x*4.),hs=fract(sin(dot(position,vec3(127.1,311.7,74.7))+instanceMatrix[3].x)*43758.5),q=(hs-.5)*1.1;cs=sign(fract(uv*vec2(4.,1.))-.5);if(fract(hs*7.)>.5)cs.x=-cs.x;cs=mat2(cos(q),sin(q),-sin(q),cos(q))*cs;
 vec2 e=cs*meret*(.72+.72*fract(hs*13.))*.5*length(instanceMatrix[1].xyz);transformed+=inverse(mat3(instanceMatrix))*(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*e.x+vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])*e.y);}`;
/* levélcsomó mérete fajtánként a fa magasságához; a kéreg színe lent és fent (az erdeifenyőé fölfelé vörösödik, a lombos fáké a korona árnyékában sötétedik).
   Ezek számok, nem kódrészek: így nyolc nagy árnyaló helyett kettő fordul le (lombos és tűlevelű). */
const MER=[.152,.134,.114,.084,.165,0,0,.40],KEREG=i=>i===4?[[.16,.11,.075],[.44,.235,.12]]:luc(i)?[[.17,.12,.085],[.17,.12,.085]]:[[.205,.172,.135],[.088,.075,.058]],AM={};let _q=null;
export const vanFaja=v=>!!FAJ[v];
const luc=i=>i===5||i===6;
/* pálma: uv.x<0 törzs (-1 rombuszos levélalapok, -.5 gyűrűs, -.75 termés, -.25 a ciprus sötét belseje, -.12 bordás kaktusz, uv.y a körbejárás), uv.y<0 száraz levél */
const _p={},palma=ke=>_p[ke]||(_p[ke]=(()=>{const m=tart(new THREE.MeshStandardMaterial({map:kep(ke+"-ag"),alphaTest:.36,side:THREE.DoubleSide,roughness:.72,envMapIntensity:.5}));
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,zajU);
    s.vertexShader="varying vec3 vWP;varying float vFa,vAo,vMa,vSz;varying vec2 vKe;uniform float uT;\n"+s.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
 vFa=uv.x<0.?1.:0.;vMa=position.y;vAo=smoothstep(.38,1.,length(normal));vKe=uv;vSz=0.;if(uv.x>=0.&&uv.y<0.){vSz=1.;vMapUv.y=uv.y+1.05;}vec3 b=instanceMatrix[3].xyz;
 if(uv.x>=0.||uv.x<-.2)transformed.xz+=position.y*position.y*.014*vec2(sin(uT*.9+b.x),cos(uT*.8+b.z));{float ki=(1.-vFa)*length(position.xz);transformed+=ki*.030*vec3(sin(uT*1.7+position.x*9.+b.x),sin(uT*2.1+position.z*11.+b.z),cos(uT*1.9+position.y*13.));}
 vWP=(instanceMatrix*vec4(transformed,1.)).xyz;`);
    s.fragmentShader=ZAJ+"varying vec3 vWP;varying float vFa,vAo,vMa,vSz;varying vec2 vKe;\n"+s.fragmentShader.replace("float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;","float faceDirection=1.;")
     .replace("#include <map_fragment>","if(vFa<.5){vec4 q=texture2D(map,vMapUv);q.a*=1.+clamp(length(vViewPosition)*.016,0.,1.3);if(vSz>.5)q.rgb=dot(q.rgb,vec3(.25,.65,.1))*vec3(1.02,.80,.54);diffuseColor=q;}")
     .replace("#include <color_fragment>",`{float g=zz(vec2((vWP.x+vWP.z)*9.,vWP.y*3.))*.6+zz(vec2((vWP.x-vWP.z)*27.,vWP.y*9.))*.4,ko=smoothstep(70.,24.,length(vViewPosition));if(vFa>.5){
 if(vKe.x<-.9){vec2 q=vec2(vKe.y/.12*9.,vMa*54.);float a=fract(q.x+q.y*.5),c=fract(q.x-q.y*.5),e=min(min(a,1.-a),min(c,1.-c));diffuseColor.rgb=mix(vec3(.135,.100,.068),vec3(.275,.215,.150),g)*mix(.86,.42+.95*smoothstep(.02,.30,e)-.30*c*(1.-a),ko);}
 else if(vKe.x<-.6)diffuseColor.rgb=vec3(.36,.17,.045)*(.55+.7*g);
 else if(vKe.x>-.2){float q=abs(fract(vKe.y*15.)-.5)*2.,h=fract(vMa*46.+floor(vKe.y*15.)*.5);diffuseColor.rgb=mix(vec3(.088,.128,.040),vec3(.148,.190,.066),g)*mix(.80,1.22-.90*smoothstep(.35,1.,q),ko);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.43,.30),ko*.62*smoothstep(.20,.06,q)*smoothstep(.34,.16,abs(h-.5)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.19,.155,.115)*(.6+.8*g),smoothstep(.20,.03,vMa+.10*(g-.5))*.8);}
 else if(vKe.x>-.4)diffuseColor.rgb=vec3(.022,.037,.014)*(.6+.8*g);
 else{float e=abs(fract(vMa*64.+g*.25)-.5)*2.;diffuseColor.rgb=mix(vec3(.17,.145,.115),vec3(.32,.285,.235),g)*mix(.92,.62+.42*smoothstep(.04,.40,e),ko);}
 diffuseColor.rgb*=mix(.62,1.,smoothstep(.0,.06,vMa));}
 else diffuseColor.rgb*=vColor*(.72+.56*g)*mix(.42,1.16,vAo);}`)
     .replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
 if(vFa>.5&&vKe.x>-.2){vec3 to=cross(viewMatrix[1].xyz,normal);normal=normalize(normal-to*(fract(vKe.y*15.)-.5)*1.7*smoothstep(80.,20.,length(vViewPosition)));}
`+HO).replace("#include <lights_fragment_end>",FENY(".55","(1.-vFa)"));};
  m.customProgramCacheKey=()=>"lombokpalma";return m;})());
const kozel=i=>i>=PA?palma(kesz(i)):AM[i]||(AM[i]=(()=>{const L=luc(i),m=tart(new THREE.MeshStandardMaterial({map:kep(L?"d-ag":"l-ag"),alphaTest:.38,side:THREE.DoubleSide,roughness:.86,envMapIntensity:.5}));
  const kg=KEREG(i).map(q=>({value:new THREE.Vector3(...q)}));m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,zajU,{meret:{value:MER[i]},uKa:kg[0],uKb:kg[1]});
    s.vertexShader="varying vec3 vWP;varying float vFa,vAo,vMa;varying vec2 vCn;uniform float uT,meret;\n"+s.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
 vFa=uv.x<0.?1.:0.;vMa=position.y;vAo=${L?"smoothstep(.02,.17,length(position.xz)/max(.25,1.05-position.y))":"smoothstep(.40,1.,length(normal))"};vCn=vec2(0.);vec3 b=instanceMatrix[3].xyz;
 ${L?"":"{"+CSOMO+"vCn=cs;}"}
 transformed.xz+=position.y*position.y*.010*vec2(sin(uT*.9+b.x),cos(uT*.8+b.z));transformed+=(1.-vFa)*.004*vec3(sin(uT*2.6+position.y*30.+b.x),sin(uT*2.2+position.x*40.+b.z),cos(uT*2.9+position.z*30.));
 vWP=(instanceMatrix*vec4(transformed,1.)).xyz;`);
    s.fragmentShader=ZAJ+"varying vec3 vWP;varying float vFa,vAo,vMa;varying vec2 vCn;uniform vec3 uKa,uKb;\n"+s.fragmentShader.replace("float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;","float faceDirection=1.;")
     .replace("#include <normal_fragment_begin>",`#include <normal_fragment_begin>
 normal=normalize(vNormal+vec3(vCn,0.)*.16+(vFa<.5?(vec3(zz(vWP.xz*5.+vWP.y*4.),zz(vWP.yx*5.+vWP.z*4.+9.),zz(vWP.zy*5.+vWP.x*4.+17.))-.5)*.5*smoothstep(90.,30.,length(vViewPosition)):vec3(0.)));`)
     .replace("#include <map_fragment>","if(vFa<.5){vec4 q=texture2D(map,vMapUv);q.a*=1.+clamp(length(vViewPosition)*.010,0.,.9);diffuseColor=q;}")
     .replace("#include <color_fragment>",`{float fo=zz(vec2(vWP.x*1.5+vWP.y*1.1,vWP.z*1.5-vWP.y*.9));if(vFa>.5){float g=zz(vec2((vWP.x+vWP.z)*9.,vWP.y*2.))*.6+zz(vec2((vWP.x-vWP.z)*27.,vWP.y*7.))*.4;
 diffuseColor.rgb=mix(uKa,uKb,smoothstep(.15,.55,vMa))*(.45+.95*g);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.105,.032),.55*smoothstep(.42,.72,zz(vWP.xz*2.3+vWP.y*.7))*smoothstep(.5,.05,vMa));}
 else{${L?"diffuseColor.rgb*=vec3(.200,.285,.112);":""}${SZIN}diffuseColor.rgb*=(.70+.52*fo)*mix(${L?".26,.80":".40,.86"},vAo)*${L?"vec3(1.)":"vec3(.86,1.,.92)"};}}`)
     .replace("#include <normal_fragment_maps>","#include <normal_fragment_maps>\n"+HO).replace("#include <lights_fragment_end>",FENY(".42","(1.-vFa)"));};
  m.customProgramCacheKey=()=>"lombok"+(L?"tu":"lomb");return m;})());
const TV={},tavol=k=>{if(TV[k])return TV[k];const m=TV[k]=tart(new THREE.MeshStandardMaterial({map:kep(k+"-fa"),alphaTest:.42,roughness:1,envMapIntensity:.5}));
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,zajU,{uNo:{value:kep(k+"-fn",false)}});
    s.vertexShader="attribute vec4 aH,aC;varying vec3 vWP,vCo,vJo;varying vec2 vQ;varying float vTk;uniform vec3 uK;uniform float uR;\n"+s.vertexShader.replace("#include <uv_vertex>","#include <uv_vertex>\n {float id=floor(aC.w);vMapUv=vec2((uv.x*.994+.003+mod(id,4.))*.25,(uv.y*.994+.003+(id<3.5?1.:0.))*.5);}").replace("#include <begin_vertex>",`
 vec2 kv=normalize(cameraPosition.xz-aH.xz+1e-4),jo=vec2(kv.y,-kv.x);float tk=fract(aH.x*.371+aH.z*.713)>.5?-1.:1.,be=step(uR,distance(aH.xz,uK.xz)),sz=fract(aC.w)*4.;vQ=uv;vCo=aC.rgb;vJo=vec3(jo.x,0.,jo.y);vTk=tk;
 vec3 transformed=aH.xyz+be*aH.w*vec3(jo.x*position.x*tk*sz,position.y,jo.y*position.x*tk*sz);vWP=transformed;`);
    s.fragmentShader=ZAJ+"uniform sampler2D uNo;varying vec3 vWP,vCo,vJo;varying vec2 vQ;varying float vTk;\n"+s.fragmentShader.replace("#include <map_fragment>","{vec4 q=texture2D(map,vMapUv);q.a*=1.+clamp(length(vViewPosition)*.0018,0.,.60);if(vQ.y>.982||abs(vQ.x-.5)>.488)q.a=0.;diffuseColor=q;}")
     .replace("#include <color_fragment>",`{vec3 vColor=vCo;float zo=smoothstep(.0,.035,diffuseColor.g-diffuseColor.r*.92);vec3 re=diffuseColor.rgb;${SZIN}diffuseColor.rgb=mix(re,diffuseColor.rgb,vCo.r>vCo.g*1.3?zo:1.)*1.18;}`)
     .replace("float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;","float faceDirection=1.;")
     .replace("#include <normal_fragment_begin>","float faceDirection=1.;vec3 kf=vec3(-vJo.z,0.,vJo.x),bn=texture2D(uNo,vMapUv).xyz*2.-1.;vec3 normal=normalize(mat3(viewMatrix)*normalize(vJo*bn.x*vTk*1.15+vec3(0.,bn.y+.12,0.)+kf*max(bn.z,.12)*.85));vec3 nonPerturbedNormal=normal;")
     .replace("#include <normal_fragment_maps>",HO).replace("#include <lights_fragment_end>",FENY(".32","1."));kodTav(s);}; /* a távoli fa ugyanabba a kékes légtávlatba vész, mint a hegyoldal alatta */
  m.customProgramCacheKey=()=>"lomboktavol";return m;};
const lap=()=>_q||(_q=megtart((()=>{const g=new THREE.PlaneGeometry(1,1);g.translate(0,.5,0);return g;})()));
export async function lombok(C,L){
  const KE=[["l",PA],["p",SZ-PA],["s",4]],be=await Promise.all(KE.map(([k,db])=>L.some(t=>FAJ[t.v]&&kesz(FAJ[t.v][0])===k)?fakBe(k+"_fak"):Array(db).fill(null)));if(!C.el()||be.every(b=>!b[0]))return L;const{low,mobil}=C,marad=[],n0=L.length,A=new Float32Array(n0*9);let n=0;
  for(const t of L){const f=FAJ[t.v];if(!f){marad.push(t);continue;}const q=Math.abs(Math.sin(t.x*12.99+t.z*78.23)*43758.5)%1,q2=(q*17.3)%1;let v=f[0]===5?(q2<.5?5:6):f[0]===8&&!C.sivatag&&!t.szuk&&q2<.6?9:f[0],k=v>=PA?.86+q*.30:.80+q*.42,c=f[2].map(e=>e*k);
    if(C.osz&&v<PA&&v!==4&&!luc(v)&&!f[3]){const o=q2;c=[(1.15+o*.75)*k,(.42+o*.42)*k,.12*k];}
    A.set([t.x,t.y,t.z,t.h*f[1],v,.90+q2*.22,c[0],c[1],c[2]],n*9);n++;}
  U.uNap.value.copy(C.nap).normalize();
  const rac=new Map(),van2=new Set(),cel=new Map(),kulcs=(a,b)=>(a+4096)*8192+b+4096,tesz=(M,k,i)=>{let l=M.get(k);if(!l)M.set(k,l=[]);l.push(i);};
  for(let i=0;i<n;i++){const x=A[i*9],z=A[i*9+2];tesz(rac,kulcs(Math.floor(x/40),Math.floor(z/40)),i);{const pk=kesz(A[i*9+4]),cm=pk==="p"&&!C.hosszu?2100:840;van2.add(A[i*9+4]);tesz(cel,pk+kulcs(Math.floor(x/cm),Math.floor(z/cm)),i);}}
  for(const[ck,c]of cel){const m=c.length,h=new Float32Array(m*4),s=new Float32Array(m*4),g=new THREE.InstancedBufferGeometry(),b=new THREE.Box3(),v=new THREE.Vector3();g.index=lap().index;for(const a of["position","normal","uv"])g.setAttribute(a,lap().attributes[a]);
    c.forEach((i,j)=>{const o=i*9,x=A[o],y=A[o+1],z=A[o+2],v0=A[o+4],H=A[o+3]*(v0<SZ?1:TM[v0-SZ]),ma=Math.abs(x*3+z*5)%2<1?4:0;h.set([x,y,z,H],j*4);s.set([A[o+6],A[o+7],A[o+8],(v0<PA?v0:v0===12?7:v0>=SZ?v0-SZ+ma:v0-PA+(v0<11?ma:0))+Math.min(.99,A[o+5]*SK(v0)*.25)],j*4);b.expandByPoint(v.set(x-H,y,z-H));b.expandByPoint(v.set(x+H,y+H,z+H));});
    g.setAttribute("aH",new THREE.InstancedBufferAttribute(h,4));g.setAttribute("aC",new THREE.InstancedBufferAttribute(s,4));g.instanceCount=m;g.boundingBox=b;g.boundingSphere=b.getBoundingSphere(new THREE.Sphere());
    const o=new THREE.Mesh(g,tavol(ck[0]));o.name="lombok-tavol";o.userData.noMerge=true;C.rangedAdd(o,low?1700:C.hosszu?2600:0);}
  await C.szunet();if(!C.el())return[];
  const R=mobil?42:low?52:92,MX=low?[14,14,14,14,14,14,14,20,12,8,14,12,12,10,8,22,26]:[46,46,46,46,46,64,64,60,40,30,40,40,40,30,24,70,80],kz=be.flat().map((g,i)=>{if(!g||!van2.has(i))return null;const m=new THREE.InstancedMesh(g,kozel(i),MX[i]);m.name="lombok-kozel";m.count=0;m.frustumCulled=false;m.receiveShadow=!low;/* a földre vetett árnyékot a lombArnyek és az árnyékkorongok adják */m.userData.noMerge=true;m.setColorAt(0,new THREE.Color(1,1,1));C.G.add(m);return m;}),ut=new THREE.Vector3(1e9,0,0),D=new THREE.Object3D(),Ko=new THREE.Color();
  U.uR.value=0;U.uK.value.set(1e9,0,0);
  C.anims.push(()=>{const c=C.camera.position;if((c.x-ut.x)**2+(c.z-ut.z)**2<36)return;ut.copy(c);const q=[],a0=Math.floor((c.x-R)/40),a1=Math.floor((c.x+R)/40),b0=Math.floor((c.z-R)/40),b1=Math.floor((c.z+R)/40);
    for(let a=a0;a<=a1;a++)for(let b=b0;b<=b1;b++)for(const k of rac.get(kulcs(a,b))||[]){const d=(A[k*9]-c.x)**2+(A[k*9+2]-c.z)**2;if(d<R*R)q.push([d,k]);}
    q.sort((a,b)=>a[0]-b[0]);let r2=R*R;const db=Array(SZ+4).fill(0);
    /* a közeli sugarat az első telt fajta szabja meg, hogy a távoli kép hézag nélkül vegye át */
    for(const[d,k]of q)if(++db[A[k*9+4]]>MX[A[k*9+4]]){r2=d;break;}
    U.uK.value.copy(c);U.uR.value=Math.sqrt(r2);for(const m of kz)if(m)m.count=0;
    for(const[d,k]of q){if(d>=r2)break;const o=k*9,m=kz[A[o+4]],x=A[o],z=A[o+2],h=A[o+3],w=A[o+5];D.position.set(x,A[o+1],z);D.rotation.set(0,Math.abs(x*7+z*3)%6.28,0);D.scale.set(h*w,h,h*w);D.updateMatrix();m.setMatrixAt(m.count,D.matrix);m.setColorAt(m.count,Ko.setRGB(A[o+6],A[o+7],A[o+8]));m.count++;}
    for(const m of kz)if(m){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;}});
  return marad;
}
