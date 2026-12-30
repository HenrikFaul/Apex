/* Rio növényei: esőerdei óriások, liános fák, sárga és lila ipék, kókuszpálmák, az út szélén monsterák, banánok, páfrányok, hibiszkuszok.
   Közel ágkártyás modell, távol a kamera felé forduló kép. A modelleket és képeket a scripts/props/rio_fak.py készíti. */
import * as THREE from "three";
import {kep,tart,megtart,LEG,LEGF,LEGU,fbm,zaj,sm} from "./garda-kozos.js";
import {ALK,ALKF,DU} from "./dolomiti-kozos.js";
import {fakBe} from "./dolomiti-fak.js";
import {RS} from "./rio-palya.js";
import {propU} from "./props.js";
import {E,L,alag,hid,felul} from "./rio-kozos.js";
const FK={uK:{value:new THREE.Vector3()},uR:{value:80}},FRAG=" reflectedLight.directSpecular*=.25;reflectedLight.indirectSpecular*=.12;";
let _k=null,_t=null,_q=null;
/* az atlasz mezői: 0 fényes nagylevél, 1 keskeny levél, 2 ipêvirág, 3 pálmalevél, 4 monstera, 5 banán, 6 páfrány, 7 hibiszkusz */
/* levélcsomó: a lap a csomó közepén áll, és mindig a kamera (árnyéknál a nap) felé fordul */
const CSOMO=`vec2 cs=vec2(0.);{float mv=floor(uv.x*4.)+(1.-floor(uv.y*2.))*4.;if(uv.x>=0.&&(mv<2.5||mv>6.5)){float hs=fract(sin(dot(position,vec3(127.1,311.7,74.7))+instanceMatrix[3].x)*43758.5),q=(hs-.5)*1.1;cs=sign(fract(uv*vec2(4.,2.))-.5);if(fract(hs*7.)>.5)cs.x=-cs.x;cs=mat2(cos(q),sin(q),-sin(q),cos(q))*cs;
 vec2 e=cs*(mv>6.5?.36:mv>1.5?.180:.195)*(.72+.72*fract(hs*13.))*.5*length(instanceMatrix[1].xyz);transformed+=inverse(mat3(instanceMatrix))*(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*e.x+vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])*e.y);}}`;
let _a=null;const arnyek=()=>{if(_a)return _a;const m=_a=tart(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:kep("r-ag"),alphaTest:.38,side:THREE.DoubleSide}));
  m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n "+CSOMO);s.fragmentShader=s.fragmentShader.replace("#include <map_fragment>","if(vMapUv.x>=0.)diffuseColor=texture2D(map,vMapUv);");};m.customProgramCacheKey=()=>"riofaarnyek";return m;};
const kozel=()=>{if(_k)return _k;const m=_k=tart(new THREE.MeshStandardMaterial({map:kep("r-ag"),alphaTest:.38,side:THREE.DoubleSide,roughness:.74,envMapIntensity:.32}));
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,LEGU,DU);
    s.vertexShader="varying vec3 vWP;varying float vFa,vBe,vMa,vAo;varying vec2 vCn;uniform float uT;uniform vec3 uNap;float gCs=0.;\n"+s.vertexShader.replace("#include <shadowmap_vertex>","\n#ifdef USE_SHADOWMAP\n worldPosition.xyz+=uNap*gCs;\n#endif\n#include <shadowmap_vertex>").replace("#include <begin_vertex>",`#include <begin_vertex>
 vFa=uv.x<0.?1.:0.;vMa=position.y;vBe=smoothstep(.10,.55,length((position-vec3(0.,.60,0.))*vec3(1.,1.4,1.)));vAo=smoothstep(.40,1.,length(normal));vec3 b=instanceMatrix[3].xyz;
 ${CSOMO}
 vCn=cs;if(cs.x!=0.)gCs=.17*length(instanceMatrix[1].xyz);{ transformed.xz+=position.y*position.y*.012*vec2(sin(uT*.9+b.x),cos(uT*.8+b.z));transformed+=(1.-vFa)*.006*vec3(sin(uT*2.6+position.y*30.+b.x),sin(uT*2.2+position.x*40.+b.z),cos(uT*2.9+position.z*30.));}
 vWP=(instanceMatrix*vec4(transformed,1.)).xyz;`);
    s.fragmentShader=ALKF+LEGF+"varying float vFa,vBe,vMa,vAo;varying vec2 vCn;uniform float uEj;vec3 gJ=vec3(0.);\n"+s.fragmentShader.replace("float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;","float faceDirection=1.;").replace("#include <normal_fragment_begin>","#include <normal_fragment_begin>\n normal=normalize(vNormal+vec3(vCn,0.)*.16+gJ);")
     .replace("#include <map_fragment>",`vec2 me=floor(vMapUv*vec2(4.,2.));float mz=me.x+(1.-me.y)*4.,ip=step(1.5,mz)*step(mz,2.5),ta=step(3.5,mz)*step(mz,6.5);if(vFa<.5){vec4 q=texture2D(map,vMapUv);q.a*=1.+clamp(length(vViewPosition)*.009,0.,.75);if(ip>.5)q.rgb=q.rgb*1.35;
 if(mz<2.5)gJ=(vec3(zz(vWP.xz*5.+vWP.y*4.),zz(vWP.yx*5.+vWP.z*4.+9.),zz(vWP.zy*5.+vWP.x*4.+17.))-.5)*.55*smoothstep(90.,30.,length(vViewPosition));
 diffuseColor=q;}`)
     .replace("#include <color_fragment>",`{float fo=zz(vec2(vWP.x*1.5+vWP.y*1.1,vWP.z*1.5-vWP.y*.9));if(vFa>.5){float gy=zz(vec2((vWP.x+vWP.z)*9.,vWP.y*2.))*.6+zz(vec2((vWP.x-vWP.z)*27.,vWP.y*7.))*.4,mo=smoothstep(.42,.72,zz(vWP.xz*2.3+vWP.y*.7));diffuseColor.rgb=mix(vec3(.150,.120,.090),vec3(.30,.265,.21),gy)*(.55+.6*gy);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.115,.030),mo*.6*smoothstep(.75,.1,vMa));}
 else if(mz<2.5||mz>6.5)diffuseColor.rgb*=(mz>6.5?vec3(.95,1.,.9):vColor)*(.66+.50*fo)*mix(ip>.5?.60:.42,ip>.5?1.10:1.02,vAo);else diffuseColor.rgb*=(ta>.5?(mz<6.5?vec3(.74,.70,.62):vec3(.95,.86,.80))*min(vColor*1.25,vec3(1.1)):(mz>2.5&&mz<3.5)?vec3(.92,.92,.80):vColor.r+vColor.b>1.7*vColor.g?vec3(.9,1.05,.8):vColor)*mix(.60+.40*ta,1.12,vBe)*(.62+.52*fo);}`)
     .replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
 {float at=pow(max(dot(normalize(vWP-cameraPosition),uNap),0.),2.)*(1.-vFa);reflectedLight.directDiffuse+=diffuseColor.rgb*at*vec3(1.,.95,.50)*.42*(1.-uKod)*(1.-uEj);if(vFa<.5){reflectedLight.indirectDiffuse*=(1.+1.15*(1.-uEj))*(1.-.42*uEj);reflectedLight.directDiffuse*=.86;}}`+ALK.replace("#include <lights_fragment_end>","")+FRAG).replace("#include <fog_fragment>",LEG);};
  m.customProgramCacheKey=()=>"riofakozel";return m;};
const tavol=()=>{if(_t)return _t;const m=_t=tart(new THREE.MeshStandardMaterial({map:kep("r-fa"),alphaTest:.42,roughness:1,envMapIntensity:.6}));
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,LEGU,DU,FK,{uNo:{value:kep("r-fn")}});
    s.vertexShader="attribute vec4 aH;attribute vec4 aC;varying vec3 vWP,vCo;varying vec2 vQ;varying vec3 vJo;varying float vIp,vTk;uniform vec3 uK;uniform float uR;\n"+s.vertexShader.replace("#include <uv_vertex>","#include <uv_vertex>\n {float id=floor(aC.w);vMapUv=vec2((uv.x+mod(id,4.))*.25,(uv.y*.994+.003+(id<3.5?1.:0.))*.5);}").replace("#include <begin_vertex>",`
 vec2 jo=normalize(vec2(viewMatrix[0][0],viewMatrix[2][0])+1e-5);float tk=fract(aH.x*.371+aH.z*.713)>.5?-1.:1.;float be=max(step(3.5,aC.w),step(uR,distance(aH.xz,uK.xz)));vQ=uv;vCo=aC.rgb;vJo=vec3(jo.x,0.,jo.y);vTk=tk;vIp=floor(aC.w)==2.?1.:0.;float sz=fract(aC.w)*2.;
 vec3 transformed=aH.xyz+be*aH.w*vec3(jo.x*position.x*sz,position.y,jo.y*position.x*sz);vMapUv.x=mix(vMapUv.x,(floor(vMapUv.x*4.-1e-4*uv.x)+1.-uv.x)*.25,step(tk,0.));vWP=transformed;`);
    s.fragmentShader=ALKF+LEGF+"uniform vec3 uFaT;uniform float uEj;uniform sampler2D uNo;varying vec3 vCo;varying vec2 vQ;varying vec3 vJo;varying float vIp,vTk;\n"+s.fragmentShader.replace("#include <map_fragment>","{vec4 q=texture2D(map,vMapUv);q.a*=1.+clamp(length(vViewPosition)*.0014,0.,.8);if(abs(vQ.x-.5)>.485||vQ.y>.99)q.a=0.;diffuseColor=q;}").replace("#include <color_fragment>","{float vi=vIp*smoothstep(.05,.16,min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)))*smoothstep(.22,.34,vQ.y);diffuseColor.rgb*=uFaT*mix(vIp>.5?vec3(.75):vCo,vCo*1.7,vi)*1.02*(1.-.58*uEj);}")
     .replace("#include <normal_fragment_begin>","float faceDirection=1.;vec3 kf=normalize(vec3(-vJo.z,0.,vJo.x));vec3 bn=texture2D(uNo,vMapUv).xyz*2.-1.;vec3 nw=normalize(vJo*bn.x*vTk*1.15+vec3(0.,bn.y+.12,0.)+kf*max(bn.z,.12)*.85);vec3 normal=normalize(mat3(viewMatrix)*nw);vec3 nonPerturbedNormal=normal;")
     .replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
 {float at=pow(max(dot(normalize(vWP-cameraPosition),uNap),0.),2.);reflectedLight.directDiffuse+=diffuseColor.rgb*at*vec3(1.,.95,.50)*.30*(1.-uKod);}`+ALK.replace("#include <lights_fragment_end>","")+" reflectedLight.directSpecular*=0.;reflectedLight.indirectSpecular*=0.;").replace("#include <fog_fragment>",LEG);};
  m.customProgramCacheKey=()=>"riofatavol";return m;};
/* pálmalevél, bokrok: mélyzöld */
const lap=()=>_q||(_q=megtart((()=>{const g=new THREE.PlaneGeometry(1,1);g.translate(0,.5,0);return g;})()));
const SARGA=[.95,.58,.060],LILA=[.50,.27,.62],ROZSA=[.80,.36,.50];
/* fajták: 0 óriás, 1 liános, 2 ipê, 3 pálma; 4 monstera, 5 banán, 6 páfrány, 7 hibiszkusz — az utóbbi négynek nincs távoli képe */
export async function novenyek(C,T){
  const ge=await fakBe("r_fak");if(!C.el())return;const{low,mobil,samples:P,N,segLen}=C,r=C.rng(0x71c4);
  let A=new Float32Array(9*60000),n=0;const be=(x,y,z,h,v,w,c)=>{if((n+1)*9>A.length){const b=new Float32Array(A.length*2);b.set(A);A=b;}A.set([x,y,z,h,v,w,c[0],c[1],c[2]],n*9);n++;};
  const zold=()=>{const k=.98+r()*.70,m=(r()-.5)*.22;return[(.72+m)*k,.88*k,(.64-m*.3)*k];};
  /* a vízesés és az út között szabad a kilátás */
  const vA=T.vizes,vB=vA&&C.sampleAt(T.s2(RS.cascatinha+60)).pos,vizEl=(x,z)=>{if(!vA)return false;const ex=vB.x-vA.x,ez=vB.z-vA.z,t=Math.max(0,Math.min(1,((x-vA.x)*ex+(z-vA.z)*ez)/(ex*ex+ez*ez)));return Math.hypot(x-vA.x-ex*t,z-vA.z-ez*t)<13;};
  const fa=(x,z,k,v,c,o={})=>{if(vizEl(x,z))return;const y=o.y??T.fold(x,z);if(y<.6&&v!==3||y<.3)return;let h=(v===0?15+r()*9:v===1?11+r()*7:v===2?8+r()*4.5:9+r()*5.5)*k,su=o.m??.35;if(v!==3){const m=T.kilat(x,z)-y;if(h-su>m){if(v===2)return;/* kilátásnál a fa bokorrá zsugorodik */if(m<-2.5){/* itt maga a hegyoldal takar: alacsony fák állhatnak rajta */h=Math.min(h*.5,7);be(x,y-h*.30,z,h,1,1.05+r()*.3,c||zold());return;}if(m<2.2){if(o.u>62&&m>.6){be(x,y-.8,z,2.6+r()*1.2,r()<.5?10:11,1.7+r()*.28,zold());return;}if(T.ut(x,z)[0]<190&&n<4e5){be(x,y-.15,z,1.3+r()*1.5,r()<.55?6:4,1+r()*.4,[.60+r()*.25,.62+r()*.28,.48+r()*.2]);}return;}if(o.u>62){/* kilátás alatti domboldal: alacsony, összefüggő bozótos erdő */h=Math.max(3.2,Math.min(h*.62,m*1.35));be(x,y-h*.30,z,h,r()<.5?10:11,1.7+r()*.28,zold());return;}h=Math.min(h*.5,m*1.45);su=h*.32;v=1;}}if(su>1&&v!==3){/* a talajba süllyesztett, alacsony lomb nem lóghat az út fölé */const u=o.u??T.ut(x,z)[0];if(u<E+9)h=Math.min(h,Math.max(2.4,(u-E)*1.9));}be(x,y-(v===3?.1:su),z,h,v,.86+r()*.3,c||(v===2?(r()<.56?SARGA:r()<.85?LILA:ROZSA).map(q=>q*(.82+r()*.3)):zold()));};
  /* 1. az út menti kultúrnövények: pálmasor a tengerparton és a sugárutakon, ipék a parkokban */
  const E1=(s,sg,o)=>{const p=C.sideSpot(T.s2(s),sg,E+o);return T.ut(p.x,p.z)[0]>E+Math.min(o,3)-.6&&T.szabad(p.x,p.z,.7)?p:null;};
  for(const sg of[-1,1])for(let s=0;s<L;s+=10){const j=T.oldalj(s,sg);if(sg<0&&s<430)continue;if(j==="h"){if(s%20===0||r()<.35){const p=E1(s+r()*3,sg,r()<.5?8.6:5.2);if(p)fa(p.x,p.z,1,3,null,{y:p.y+.12});}if(r()<.5){const p=E1(s+r()*8,sg,17+r()*40);if(p&&T.homok(p.x,p.z)>.5)fa(p.x,p.z,.95+r()*.3,3);}}
      else if(j==="j"&&s%20===0&&!(s>RS.sapucai-60&&s<RS.apoteose+80)){const zo=zaj(s*.0017+3,sg*2+7),pm=zo>.58||s<900||s>65440&&s<69650,p=E1(s+r()*4,sg,pm?2.9+r()*.8:5.2+r()*1.2);const la=s>RS.lapa-330&&s<RS.lapa+170;if(la&&p){if(r()<.6)fa(p.x,p.z,.8,3,null,{y:p.y+.1});continue;}if(p&&r()<.72)fa(p.x,p.z,pm?.92:zo<.34?.62+r()*.14:.44+r()*.12,pm?3:zo<.34?2:1,null,{y:p.y+.1});}}
  /* Aterro do Flamengo: ligetes tengerparti park */
  for(let s=65460;s<68250;s+=low?9:4.5)for(const sg of[-1,1]){if(T.ten(s,sg)>250)continue;const p=C.sideSpot(s+r()*4,sg,E+4.5+Math.pow(r(),1.4)*95);if(T.ut(p.x,p.z)[0]<E+4||!T.szabad(p.x,p.z,1.5))continue;const q=r();if(q<.34)fa(p.x,p.z,.9+r()*.3,3);else if(q<.52)fa(p.x,p.z,.75,1);else if(q<.62)fa(p.x,p.z,.9,2);else be(p.x,T.fold(p.x,p.z)-.1,p.z,1.2+r()*1.4,q<.80?7:4,1.1,[.7,.75,.55]);}
  /* 2. erdő: a borításadat szerint, az úttól távolodva ritkuló, de egyre nagyobb foltokkal */
  const kor=low?700:1500,CL=60,X=[1e9,-1e9,1e9,-1e9];for(let i=0;i<N;i+=20){const p=P[i];X[0]=Math.min(X[0],p.x);X[1]=Math.max(X[1],p.x);X[2]=Math.min(X[2],p.z);X[3]=Math.max(X[3],p.z);}
  /* cellánként az út távolsága: durva távolságmező */
  const gx=Math.floor((X[0]-kor)/CL),gz=Math.floor((X[2]-kor)/CL),GW=Math.ceil((X[1]+kor)/CL)-gx+1,GH=Math.ceil((X[3]+kor)/CL)-gz+1,tm=new Float32Array(GW*GH).fill(1e9),K=Math.ceil(kor/CL);
  for(let i=0;i<N;i+=10){const p=P[i],a=Math.floor(p.x/CL)-gx,b=Math.floor(p.z/CL)-gz;for(let v=-K;v<=K;v++)for(let u=-K;u<=K;u++){const c=a+u,d=b+v;if(c<0||d<0||c>=GW||d>=GH)continue;const e=Math.hypot((c+gx+.5)*CL-p.x,(d+gz+.5)*CL-p.z);if(e<tm[d*GW+c])tm[d*GW+c]=e;}}
  const alap=low?10:7;for(let j=0;j<GH;j++){for(let i=0;i<GW;i++){const d=tm[j*GW+i];if(d>kor)continue;const cx=(i+gx+.5)*CL,cz=(j+gz+.5)*CL;if(T.erdo(cx,cz)<.03&&d>420)continue;const st=alap*(d<90?1:d<200?1.35:d<460?2.8:d<900?4:5.6),m=Math.ceil(CL/st),k=d<200?1:d<460?1.12:d<900?1.4:1.7;
      for(let a=0;a<m;a++)for(let b=0;b<m;b++){const x=(i+gx)*CL+(a+r())*CL/m,z=(j+gz)*CL+(b+r())*CL/m;let e=T.erdo(x,z);if(e<.5&&d<900){/* a beépített domboldalak meredek foltjai is zöldek */const l=(Math.abs(T.racs(x+14,z)-T.racs(x-14,z))+Math.abs(T.racs(x,z+14)-T.racs(x,z-14)))/28;if(l>.42)e=Math.max(e,.45);else if(l>.20&&T.homok(x,z)<.1)e=Math.max(e,.45*(l-.12)/.30);}if(r()>Math.min(.96,e*1.5)*sm(.12,.34,fbm(x*.017+5,z*.017)+e*.3))continue;const u=T.ut(x,z)[0];if(u<E+4.6||u<E+9&&r()<.35||T.homok(x,z)>.3||T.varos(x,z)>.75&&e<.44||T.kopar(x,z)>.4||!T.szabad(x,z,1.6))continue;const q=r(),tv=u>=62;if(u>215&&q<.965){/* a távoli lombtakaró: egybefüggő erdőfoltok, domborulattal */const y=T.fold(x,z),H=(17+r()*9)*(d>900?1.35:1),su=H*.30,m=T.kilat(x,z)-y;if(y<.6||H-su>m&&m>-2.5)continue;be(x,y-su,z,H,q<.5?10:11,1.55+r()*.40,zold());continue;}const vf=q<(tv?.22:.44)?0:q<.92?1:2,n0=n;fa(x,z,k*(e<.25?.75:1),vf,null,{m:tv?3.4*k:.35,u});if(n>n0&&u>110&&A[n0*9+4]<2&&r()<.55)A[n0*9+4]+=8;}}
    if(!(j&3)){await C.szunet();if(!C.el())return;}}
  C.stats.dolomiti.fak=n;const nFa=n;
  /* 3. aljnövényzet: a hegyi út két oldalán sűrűn */
  const rit=mobil?.35:low?.6:1;for(let s=0;s<L;s+=1.55/rit){for(const sg of[-1,1]){const er=T.er(s,sg);if(er<45||alag(s)||hid(s)||felul(s))continue;if(r()>.35+er/260)continue;const o=2.7+Math.pow(r(),1.7)*13,p=C.sideSpot(T.s2(s+r()),sg,E+o);if(T.ut(p.x,p.z)[0]<E+2.3||!T.szabad(p.x,p.z,.5))continue;const n1=zaj(s*.021+7,sg*4),q=r()*.7+n1*.45;let v=q<.36?6:q<.62?4:q<.80?5:7;if(o<4&&v===5)v=6;if(s>RS.niemeyer-600&&s<RS.vidigal+800&&r()<.5)v=7;const y=T.fold(p.x,p.z);if(y<1)continue;const h=v===4?1.3+r()*1.5:v===5?2.4+r()*1.9:v===6?.9+r()*1.0:1.4+r()*1.2;be(p.x,y-.12,p.z,h,v,.9+r()*.3,[.55+r()*.30,.62+r()*.30,.42+r()*.22]);}if((s|0)%2000<1){await C.szunet();if(!C.el())return;}}
  for(const q of T.kerti||[])q.v>3?be(q.x,q.y??T.fold(q.x,q.z)-.1,q.z,q.h,q.v,q.w||1,[.72,.78,.58]):fa(q.x,q.z,q.k||1,q.v,q.c,{y:q.y});
  C.stats.dolomiti.bokor=n-nFa;await kirak(C,A.slice(0,n*9),n);
}
/* pálmasorok más pályákon: l = {x,y,z,h,w,c}; a légtávlat ott a játék saját köde */
export async function palmak(C,l){
  LEGU.uPara.value=LEGU.uKod.value=LEGU.uEgK.value=DU.uAlk.value=0;DU.uFaT.value.set(1,1,1);LEGU.uNap.value.set(C.nap.x,C.nap.y,C.nap.z);C.anims.push(t=>{LEGU.uT.value=t;LEGU.uEj.value=propU.night.value>.6?1:0;});
  const A=new Float32Array(l.length*9);l.forEach((t,i)=>A.set([t.x,t.y,t.z,t.h,3,t.w||1,...(t.c||[.95,.92,.66])],i*9));await kirak(C,A,l.length);
}
/* A: kilences csoportokban x, y, z, magasság, fajta, szélesség, szín */
async function kirak(C,A,n){
  const{low}=C,ge=await fakBe("r_fak");if(!C.el())return;
  /* rácsok: 40 m a közeli példányokhoz, 380 m a távoli képekhez */
  const rac=new Map(),cel=new Map();for(let i=0;i<n;i++){const x=A[i*9],z=A[i*9+2],q=Math.floor(x/40)*8192+Math.floor(z/40);let c=rac.get(q);if(!c)rac.set(q,c=[]);c.push(i);if(A[i*9+4]>7){c.pop();if(!c.length)rac.delete(q);}if(A[i*9+4]<4||A[i*9+4]>7){const k=Math.floor(x/380)*8192+Math.floor(z/380);let l=cel.get(k);if(!l)cel.set(k,l=[]);l.push(i);}}
  for(const c of cel.values()){const m=c.length,h=new Float32Array(m*4),s=new Float32Array(m*4),g=new THREE.InstancedBufferGeometry(),b=new THREE.Box3(),v=new THREE.Vector3();g.index=lap().index;for(const a of["position","normal","uv"])g.setAttribute(a,lap().attributes[a]);
    c.forEach((i,j)=>{const o=i*9,x=A[o],y=A[o+1],z=A[o+2],H=A[o+3];h.set([x,y,z,H],j*4);s.set([A[o+6],A[o+7],A[o+8],(A[o+4]>7?A[o+4]-4:A[o+4])+Math.min(.99,A[o+5]*.5)],j*4);b.expandByPoint(v.set(x-H,y,z-H));b.expandByPoint(v.set(x+H,y+H,z+H));});
    g.setAttribute("aH",new THREE.InstancedBufferAttribute(h,4));g.setAttribute("aC",new THREE.InstancedBufferAttribute(s,4));g.instanceCount=m;g.boundingBox=b;g.boundingSphere=b.getBoundingSphere(new THREE.Sphere());const o=new THREE.Mesh(g,tavol());o.name="rio-erdo";o.userData.noMerge=true;C.rangedAdd(o,low?1500:3400);await C.szunet();if(!C.el())return;}
  const R=low?50:92,R2=low?34:62,MX=low?[14,14,8,12,40,16,60,24]:[44,60,20,40,190,70,260,110],kz=ge.map((g,i)=>{const m=new THREE.InstancedMesh(g,kozel(),MX[i]);m.name="rio-fa";m.count=0;m.frustumCulled=false;m.castShadow=!low;m.receiveShadow=!low;m.customDepthMaterial=arnyek();m.userData.noMerge=true;m.setColorAt(0,new THREE.Color(1,1,1));C.G.add(m);return m;}),ut=new THREE.Vector3(1e9,0,0),D=new THREE.Object3D(),Ko=new THREE.Color();FK.uK.value.set(1e9,0,0);
  C.anims.push(()=>{const c=C.camera.position;if((c.x-ut.x)**2+(c.z-ut.z)**2<36)return;ut.copy(c);const q=[];for(let i=Math.floor((c.x-R)/40);i<=(c.x+R)/40;i++)for(let j=Math.floor((c.z-R)/40);j<=(c.z+R)/40;j++)for(const k of rac.get(i*8192+j)||[]){const d=(A[k*9]-c.x)**2+(A[k*9+2]-c.z)**2;if(d<(A[k*9+4]<4?R*R:R2*R2))q.push([d,k]);}
    q.sort((a,b)=>a[0]-b[0]);let r2=R;const db=[0,0,0,0,0,0,0,0];
    /* a fák közeli sugarát az első telt fajta szabja meg, hogy a távoli kép hézag nélkül vegye át */
    for(const[d,k]of q){const v=A[k*9+4];if(v<4&&++db[v]>MX[v]){r2=Math.sqrt(d);break;}}FK.uK.value.copy(c);FK.uR.value=r2;for(const m of kz)m.count=0;
    for(const[d,k]of q){const o=k*9,v=A[o+4],m=kz[v];if(m.count>=MX[v]||v<4&&d>=r2*r2)continue;const x=A[o],z=A[o+2],h=A[o+3],w=A[o+5];D.position.set(x,A[o+1],z);D.rotation.set(0,Math.abs(x*7+z*3)%6.28,0);D.scale.set(h*w,h,h*w);D.updateMatrix();m.setMatrixAt(m.count,D.matrix);m.setColorAt(m.count,Ko.setRGB(A[o+6],A[o+7],A[o+8]));m.count++;}
    for(const m of kz){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;}});
}
