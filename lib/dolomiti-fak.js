/* Dolomitok: lucfenyves és aranyló vörösfenyő (közel modell, távol kép), leomlott sziklatömbök, fűcsomók.
   A modellt és a képeket a scripts/props/dolomiti_fak.py készíti. */
import * as THREE from "three";
import {sm,zaj,fbm,kep,tart,megtart,LEG,LEGF,LEGU,U} from "./garda-kozos.js";
import {hegyAnyag,ALK,ALKF,DU} from "./dolomiti-kozos.js";
const JOB={};
/* nev: a fafajta-csomag neve (d_fak: lucfenyő, vörösfenyő; h_lomb: bükk, nyír) */
export const fakBe=(nev="d_fak")=>JOB[nev]||(JOB[nev]=(async()=>{const r=await fetch("./assets/props/uj/"+nev+".bin");if(!r.ok)throw new Error(nev+": "+r.status);const b=await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(),v=new DataView(b),n=v.getUint32(0,true),fej=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n)));let o=4+n;
  const ol=(k,db,f)=>{const a=new Float32Array(db);for(let i=0;i<db;i++)a[i]=k===2?v.getInt16(o+2*i,true)/f:v.getInt8(o+i)/f;o+=k*db;return a;};
  return fej.map(([nv,nt])=>{const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(ol(2,nv*3,30000),3));g.setAttribute("normal",new THREE.BufferAttribute(ol(1,nv*3,127),3));g.setAttribute("uv",new THREE.BufferAttribute(ol(2,nv*2,30000),2));const ix=new Uint16Array(nt);for(let i=0;i<nt;i++)ix[i]=v.getUint16(o+2*i,true);o+=2*nt;g.setIndex(new THREE.BufferAttribute(ix,1));return megtart(g);});})().catch(e=>{delete JOB[nev];throw e;}));
const FU={uK:{value:new THREE.Vector3()},uR:{value:80}};
const FRAG=` reflectedLight.directSpecular*=0.;reflectedLight.indirectSpecular*=0.;`;
let _k=null,_t=null,_q=null,_lk=null,_lt=null;
/* közeli fa: ágkártyák, belül sötétebb korona, áttetsző tűk */
const kozelAnyag=()=>{if(_k)return _k;const m=_k=tart(new THREE.MeshStandardMaterial({map:kep("d-ag"),alphaTest:.4,side:THREE.DoubleSide,roughness:1,envMapIntensity:1.05}));
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,LEGU,DU);
    s.vertexShader="varying vec3 vWP;varying float vAg,vFa;uniform float uT;\n"+s.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
 vFa=uv.x<0.?1.:0.;vAg=fract(uv.x*2.);{vec3 b=instanceMatrix[3].xyz;float r=length(position.xz);transformed.xz*=mix(1.,.38,smoothstep(.90,.99,position.y));transformed.xz+=position.y*position.y*.006*vec2(sin(uT*1.1+b.x),cos(uT*.9+b.z));transformed.y+=r*.03*sin(uT*2.1+b.x*3.+position.x*9.+position.z*7.);}
 vWP=(instanceMatrix*vec4(transformed,1.)).xyz;`);
    s.fragmentShader=ALKF+LEGF+"varying float vAg,vFa;\n"+s.fragmentShader.replace("float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;","float faceDirection=1.;").replace("#include <normal_fragment_begin>","#include <normal_fragment_begin>\n normal=normalize(vNormal);")
     .replace("#include <map_fragment>","if(vFa<.5){vec4 q=texture2D(map,vMapUv);q.a*=1.+clamp(length(vViewPosition)*.02,0.,1.2);if(abs(vAg-.5)>.485||abs(vMapUv.y-.5)>.485)q.a=0.;diffuseColor=q;}").replace("#include <color_fragment>",`if(vFa>.5)diffuseColor.rgb=vec3(.115,.085,.062)*(.6+.8*zz(vec2(vMapUv.y*160.,vWP.y*3.)));else diffuseColor.rgb*=vColor*mix(.26,.86,smoothstep(.05,.85,vAg));`)
     .replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
 {float at=pow(max(dot(normalize(vWP-cameraPosition),uNap),0.),3.)*(1.-vFa);reflectedLight.directDiffuse+=diffuseColor.rgb*at*vec3(1.,.86,.55)*.35*(1.-uKod);}`+ALK.replace("#include <lights_fragment_end>","")+FRAG).replace("#include <fog_fragment>",LEG);};
  m.customProgramCacheKey=()=>"dolofa";return m;};
/* távoli fa: a kamera felé forduló kép, kúpos fényezéssel */
const tavolAnyag=()=>{if(_t)return _t;const m=_t=tart(new THREE.MeshStandardMaterial({map:kep("d-fa"),alphaTest:.42,roughness:1,envMapIntensity:.6}));
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,LEGU,DU,FU);
    s.vertexShader="attribute vec4 aH;attribute vec4 aC;varying vec3 vWP,vCo;varying vec2 vQ;varying vec3 vJo;uniform vec3 uK;uniform float uR;\n"+s.vertexShader.replace("#include <uv_vertex>","#include <uv_vertex>\n vMapUv=vec2((uv.x+floor(aC.w))*.125,uv.y);").replace("#include <begin_vertex>",`
 vec3 kv=cameraPosition-aH.xyz;vec2 jo=normalize(vec2(kv.z,-kv.x));float be=step(uR,distance(aH.xz,uK.xz));vQ=uv;vCo=aC.rgb;vJo=vec3(jo.x,0.,jo.y);
 vec3 transformed=aH.xyz+be*aH.w*vec3(jo.x*position.x*.5,position.y,jo.y*position.x*.5);vWP=transformed;`);
    s.fragmentShader=ALKF+LEGF+"uniform vec3 uFaT;varying vec3 vCo;varying vec2 vQ;varying vec3 vJo;\n"+s.fragmentShader.replace("#include <map_fragment>","{vec4 q=texture2D(map,vMapUv);q.a*=1.+clamp(length(vViewPosition)*.0016,0.,1.);if(abs(vQ.x-.5)>.48||vQ.y>.985)q.a=0.;diffuseColor=q;}").replace("#include <color_fragment>","diffuseColor.rgb*=uFaT*vCo*mix(vec3(1.16,1.22,1.1),vec3(1.10,1.34,1.15),smoothstep(.3,.6,vCo.r))*mix(.72,1.12,smoothstep(.0,.8,vQ.y));")
     .replace("#include <normal_fragment_begin>","float faceDirection=1.;vec3 kf=normalize(vec3(-vJo.z,0.,vJo.x));float ox=(vQ.x-.5)*2./max(.12,1.-vQ.y*.85);vec3 nw=normalize(vJo*clamp(ox,-1.,1.)*1.1+kf*.75+vec3(0.,.42,0.));vec3 normal=normalize(mat3(viewMatrix)*nw);vec3 nonPerturbedNormal=normal;")
     .replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
 {float at=pow(max(dot(normalize(vWP-cameraPosition),uNap),0.),3.);reflectedLight.directDiffuse+=diffuseColor.rgb*at*vec3(1.,.86,.55)*.45*(1.-uKod);}`+ALK.replace("#include <lights_fragment_end>","")+FRAG).replace("#include <fog_fragment>",LEG);};
  m.customProgramCacheKey=()=>"dolofatavol";return m;};
const lap=()=>_q||(_q=megtart((()=>{const g=new THREE.PlaneGeometry(1,1);g.translate(0,.5,0);return g;})()));
/* lombos fa (T.lomb): közelről levélkártyák gömbös koronával, távolról a kamera felé forduló kép */
const lombKozel=()=>{if(_lk)return _lk;const m=_lk=tart(new THREE.MeshStandardMaterial({map:kep("h-lomb-ag"),alphaTest:.36,side:THREE.DoubleSide,roughness:.9,envMapIntensity:.9}));
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,LEGU,DU);
    s.vertexShader="varying vec3 vWP;varying float vFa,vBe;uniform float uT;\n"+s.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
 vFa=uv.x<0.?1.:0.;vBe=smoothstep(.10,.40,length(position-vec3(0.,.58,0.)));{vec3 b=instanceMatrix[3].xyz;transformed.xz+=position.y*position.y*.010*vec2(sin(uT*1.1+b.x),cos(uT*.9+b.z));transformed+=(1.-vFa)*.004*vec3(sin(uT*3.1+position.y*40.+b.x),sin(uT*2.7+position.x*50.),cos(uT*3.4+position.z*40.));}
 vWP=(instanceMatrix*vec4(transformed,1.)).xyz;`);
    s.fragmentShader=ALKF+LEGF+"varying float vFa,vBe;\n"+s.fragmentShader.replace("float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;","float faceDirection=1.;").replace("#include <normal_fragment_begin>","#include <normal_fragment_begin>\n normal=normalize(vNormal);")
     .replace("#include <map_fragment>","if(vFa<.5){vec4 q=texture2D(map,vMapUv);q.a*=1.+clamp(length(vViewPosition)*.02,0.,1.1);if(vColor.b<0.){float z1=zz(vec2(vWP.x*3.1+vWP.y*2.3,vWP.z*3.1-vWP.y*2.9)),z2=zz(vec2(vWP.x*8.3-vWP.y*6.7,vWP.z*8.3+vWP.y*7.1)),z3=zz(vec2(vWP.x*17.+vWP.y*13.,vWP.z*17.-vWP.y*15.));q.a-=smoothstep(.62,.20,z1*.45+z2*.55)*1.1*smoothstep(4.,22.,length(vViewPosition));q.rgb*=.50+1.0*(z1*.25+z2*.40+z3*.35);}diffuseColor=q;}").replace("#include <color_fragment>",`if(vFa>.5)diffuseColor.rgb=mix(vec3(.13,.105,.08),vec3(.42,.40,.36),step(1.9,vColor.r+vColor.g*2.4)*step(0.,vColor.b))*(.6+.8*zz(vec2(vMapUv.y*140.,vWP.y*3.)));else{/* negatív kék: őszi lomb, a levélkép világossága a megadott színnel */if(vColor.b<0.){float lu=dot(diffuseColor.rgb,vec3(.3,.55,.15))*2.15;vec3 o=vec3(vColor.rg,-vColor.b);o.g*=.62+.80*zz(vec2(vWP.x*.9+vWP.y*.7,vWP.z*.9-vWP.y*.6));diffuseColor.rgb=lu*o*mix(.22,1.12,vBe);}else diffuseColor.rgb*=vColor*mix(.22,.80,vBe);diffuseColor.rgb*=.52+.72*zz(vec2(vWP.x*1.5+vWP.y*1.1,vWP.z*1.5-vWP.y*.9));}`)
     .replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
 {float at=pow(max(dot(normalize(vWP-cameraPosition),uNap),0.),2.)*(1.-vFa);reflectedLight.directDiffuse+=diffuseColor.rgb*at*vec3(1.,.92,.45)*.22*(1.-uKod);}`+ALK.replace("#include <lights_fragment_end>","")+FRAG).replace("#include <fog_fragment>",LEG);};
  m.customProgramCacheKey=()=>"lombkozel";return m;};
const lombTavol=()=>{if(_lt)return _lt;const m=_lt=tart(new THREE.MeshStandardMaterial({map:kep("h-lomb-fa"),alphaTest:.42,roughness:1,envMapIntensity:.6}));
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,LEGU,DU,FU);
    s.vertexShader="attribute vec4 aH;attribute vec4 aC;varying vec3 vWP,vCo;varying vec2 vQ;varying vec3 vJo;uniform vec3 uK;uniform float uR;\n"+s.vertexShader.replace("#include <uv_vertex>","#include <uv_vertex>\n vMapUv=vec2((uv.x+floor(aC.w))*.25,uv.y);").replace("#include <begin_vertex>",`
 vec3 kv=cameraPosition-aH.xyz;vec2 jo=normalize(vec2(kv.z,-kv.x));float be=step(uR,distance(aH.xz,uK.xz));vQ=uv;vCo=aC.rgb;vJo=vec3(jo.x,0.,jo.y);
 vec3 transformed=aH.xyz+be*aH.w*vec3(jo.x*position.x,position.y,jo.y*position.x);if(aC.z<0.){/* őszi gömbkorona: felülről nézve is a néző felé fordul */vec3 k3=normalize(cameraPosition-aH.xyz),f3=cross(k3,vec3(jo.x,0.,jo.y));f3*=sign(f3.y);float dl=smoothstep(.30,.75,k3.y);transformed+=be*aH.w*dl*(normalize(mix(vec3(0.,1.,0.),f3,.9))-vec3(0.,1.,0.))*(position.y-.62);transformed+=be*aH.w*vec3(jo.x*position.x,0.,jo.y*position.x)*.16;}vWP=transformed;`);
    s.fragmentShader=ALKF+LEGF+"uniform vec3 uFaT;varying vec3 vCo;varying vec2 vQ;varying vec3 vJo;\n"+s.fragmentShader.replace("#include <map_fragment>","{vec4 q=texture2D(map,vMapUv);q.a*=1.+clamp(length(vViewPosition)*.0014,0.,.8);if(abs(vQ.x-.5)>.48||vQ.y>.99)q.a=0.;diffuseColor=q;}").replace("#include <color_fragment>","if(vCo.b<0.){diffuseColor.rgb=dot(diffuseColor.rgb,vec3(.3,.55,.15))*3.4*vec3(vCo.rg,-vCo.b);diffuseColor.g*=.72+.55*vQ.y;}else diffuseColor.rgb*=vCo;diffuseColor.rgb*=uFaT*mix(.85,1.22,smoothstep(.25,.95,vQ.y));")
     .replace("#include <normal_fragment_begin>","float faceDirection=1.;vec3 kf=normalize(vec3(-vJo.z,0.,vJo.x));vec2 ox=clamp((vQ-vec2(.5,.6))*vec2(2.4,2.5),-1.,1.);vec3 nw=normalize(vJo*ox.x+vec3(0.,ox.y+.25,0.)+kf*sqrt(max(.08,1.-dot(ox,ox))));vec3 normal=normalize(mat3(viewMatrix)*nw);vec3 nonPerturbedNormal=normal;")
     .replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
 {float at=pow(max(dot(normalize(vWP-cameraPosition),uNap),0.),2.);reflectedLight.directDiffuse+=diffuseColor.rgb*at*vec3(1.,.92,.45)*.45*(1.-uKod);}`+ALK.replace("#include <lights_fragment_end>","")+FRAG).replace("#include <fog_fragment>",LEG);};
  m.customProgramCacheKey=()=>"lombtavol";return m;};
/* sziklatömb: néhány síkkal levágott gömb, letört élekkel */
export function tomb(mag,low){const g=new THREE.IcosahedronGeometry(1,typeof low==="number"?low:low?4:6),p=g.attributes.position,v=(i,k)=>{const h=Math.sin(mag*91.7+i*12.98+k*78.23)*43758.5;return h-Math.floor(h);},S=[];for(let i=0;i<15;i++){const a=v(i,1)*6.283,y=v(i,2)*2-1,q=Math.sqrt(1-y*y);S.push([q*Math.cos(a),y,q*Math.sin(a),.52+v(i,3)*.36]);}
  const n=p.count,am=new Float32Array(n*4),ar=new Float32Array(n*2);for(let i=0;i<n;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);let r=1;for(const s of S){const d=x*s[0]+y*s[1]+z*s[2];if(d>.05)r=Math.min(r,s[3]/d);}r*=.90+.20*fbm(x*2.6+mag*7+20,y*2.6+z*3.1+20)+.05*(zaj(x*9+30,y*9+z*7+30)-.5)-.05*sm(.42,.5,Math.abs((y*r*3.1+.4*x+9)%1-.5));p.setXYZ(i,x*r,y*r*.82,z*r);am.set([.5,0,sm(-.75,.1,y*r*.82)*.6+.4,0],i*4);ar[i*2]=1;}
  g.setAttribute("aM",new THREE.BufferAttribute(am,4));g.setAttribute("aR",new THREE.BufferAttribute(ar,2));g.deleteAttribute("uv");return g;}
/* törpefenyő: a tőből felfelé és kifelé hajló ágak, a lucfenyő ágképével */
const torpe=mag=>{const v=k=>{const h=Math.sin(mag*37.1+k*78.23)*43758.5;return h-Math.floor(h);},p=[],n=[],u=[],ix=[];let k=0;
  for(let g=0;g<4;g++){const db=[13,14,12,8][g],e=[.42,.80,1.12,1.38][g],R=[.92,.86,.82,.80][g];for(let i=0;i<db;i++){const a=(i+v(++k)*.7)/db*6.283+g,l=R*(.78+.4*v(++k)),w=l*.46,ca=Math.cos(a),sa=Math.sin(a),b=v(++k)<.5?0:.5,el=e+(v(++k)-.5)*.3,t=(v(++k)-.5)*1.5,o=p.length/3,x0=(v(++k)-.5)*(.4+g*.32),z0=(v(++k)-.5)*(.4+g*.32);
    for(let j=0;j<3;j++){const f=j/2,h=el+f*.45,rr=l*f*Math.cos(h),y=.02+l*f*Math.sin(h)*.66;for(const q of[-1,1]){const c=q*w*.5;p.push(x0+ca*rr-sa*c,Math.min(.86,y+q*t*w*.4),z0+sa*rr+ca*c);const nx=ca*(.35+f*.5)-sa*q*.35,nz=sa*(.35+f*.5)+ca*q*.35,m=Math.hypot(nx,.75,nz);n.push(nx/m,.75/m,nz/m);u.push(b+.012+.476*(.12+.88*f),.512+.476*(.5+q*.5));}}
    for(let j=0;j<2;j++)ix.push(o+j*2,o+j*2+1,o+j*2+2,o+j*2+1,o+j*2+3,o+j*2+2);}}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("normal",new THREE.Float32BufferAttribute(n,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);return g;};
export async function novenyzet(C,T){
  const lge=T.lomb?await fakBe("h_lomb"):[],ge=(await fakBe()).concat(lge);if(!C.el())return;if(C.be)C.be();const{G,low,W,segLen,samples:P,N,trackLen:L}=C,E=W/2,r=C.rng(0xd0105),l=[],szab=T.szabad;
  const szin=(la,a)=>{const u=r();if(!la){const k=.70+u*.85,m=r();return[(.140+.035*m)*k,(.205+.02*m)*k,(.092-.022*m)*k];}const k=.78+u*.5,g=sm(.10,.70,a+(r()-.5)*.75),n=r()*r()*.12;if(T.nyar)return[.17*k,(.275-n*.4)*k,.085*k];return[(.27+.56*g)*k,(.36+.20*g-n)*k,(.10+.01*g)*k];};
  const fa=(x,z,k=1,la)=>{const a=T.arany(x,z),y=T.fold(x,z);
    /* svájci erdő: vörösfenyő nélkül, lent lombos fákkal */if(T.lomb){const ny=r()<.3;if(r()<T.lomb(x,z)){const q=.80+r()*.5,m=(r()-.5)*.10,h=(ny?10.5:11.5)*k*(.62+Math.pow(r(),.8)*.72);l.push({x,y:y-.2,z,h,v:4+(ny?2:0)+(r()<.5?0:1),c:T.lombszin&&T.lombszin(x,z,r)||(ny?[(.40+m)*q,.44*q,.24*q]:[(.29+m)*q,.325*q,.18*q])});return;}la=false;}
    if(la===undefined)la=r()<(T.vorosfenyo??.22)+.52*sm(.05,.7,a);const h=(la?13.5:16)*k*(.62+Math.pow(r(),.8)*.72);l.push({x,y:y-.25,z,h,v:(la?2:0)+(r()<.5?0:1),c:T.fakszin?szin(la,a).map((q,i)=>q*T.fakszin[i]):szin(la,a)});};
  /* erdő: rács szerint, a távolsággal ritkuló, de magasabb foltokkal */
  const kor=low?900:1900,X=[1e9,-1e9,1e9,-1e9];for(let i=0;i<N;i+=20){const p=P[i];X[0]=Math.min(X[0],p.x);X[1]=Math.max(X[1],p.x);X[2]=Math.min(X[2],p.z);X[3]=Math.max(X[3],p.z);}
  const alap=low?13:9;
  for(let i=Math.floor((X[0]-kor)/72);i<(X[1]+kor)/72;i++){for(let j=Math.floor((X[2]-kor)/72);j<(X[3]+kor)/72;j++){const cx=i*72+36,cz=j*72+36;let d=1e9;for(let q=0;q<N;q+=12){const p=P[q],e=(p.x-cx)**2+(p.z-cz)**2;if(e<d)d=e;}d=Math.sqrt(d);if(d>kor)continue;
      if(T.erdo(cx,cz)<.02&&d>400)continue;/* T.suru: összefüggő, az útig érő lombkorona */const su=T.suru&&d<420&&T.suru(cx,cz)>.5,st=su?(low?7:5.8):alap*(d<190?1:d<420?1.35:d<900?2:2.9),n=Math.ceil(72/st),k=d<420?1:d<900?1.15:1.35;
      for(let a=0;a<n;a++)for(let b=0;b<n;b++){const x=i*72+(a+r())*72/n,z=j*72+(b+r())*72/n,e=T.erdo(x,z),u=T.ut(x,z)[0],cs=fbm(x*.017+5,z*.017),m=Math.min(.97,e*1.6)*sm(.20,.42,cs+e*.35)+(u<140?.035:.007)*sm(.5,.62,cs);
        if(r()>m*(T.ritka&&T.ritka(x,z)&&u<60?.22:1)||u<E+(su?4.4:6.5)||!szab(x,z,2.4)||T.tomeg(x,z)>5)continue;if(!su&&u<E+15&&r()<.45)continue;fa(x,z,k*(e<.25?.72:1)*(su&&low?1.14:1));}}
    await C.szunet();if(!C.el())return;}
  T.fak=l;for(const f of T.kerti||[])fa(...f);
  const cel=new Map(),rac=new Map();for(const f of l){const k=Math.floor(f.x/380)+","+Math.floor(f.z/380);if(!cel.has(k))cel.set(k,[]);cel.get(k).push(f);const q=Math.floor(f.x/40)*4096+Math.floor(f.z/40);if(!rac.has(q))rac.set(q,[]);rac.get(q).push(f);}
  for(const cc of cel.values())for(const lo of T.lomb?[0,1]:[0]){const c=T.lomb?cc.filter(f=>(f.v>3?1:0)===lo):cc,tm=lo?lombTavol():tavolAnyag(),n=c.length;if(!n)continue;const h=new Float32Array(n*4),s=new Float32Array(n*4),g=new THREE.InstancedBufferGeometry(),b=new THREE.Box3();g.index=lap().index;g.setAttribute("position",lap().attributes.position);g.setAttribute("normal",lap().attributes.normal);g.setAttribute("uv",lap().attributes.uv);
    c.forEach((f,i)=>{h.set([f.x,f.y,f.z,f.h],i*4);s.set([...f.c,lo?f.v-4:f.v*2+(i&1)],i*4);b.expandByPoint(new THREE.Vector3(f.x,f.y,f.z));b.expandByPoint(new THREE.Vector3(f.x,f.y+f.h,f.z));});
    g.setAttribute("aH",new THREE.InstancedBufferAttribute(h,4));g.setAttribute("aC",new THREE.InstancedBufferAttribute(s,4));g.instanceCount=n;g.boundingBox=b;g.boundingSphere=b.getBoundingSphere(new THREE.Sphere());const m=new THREE.Mesh(g,tm);m.name="dolomiti-erdo";m.receiveShadow=false;m.userData.noMerge=true;C.rangedAdd(m,low?1700:3600);await C.szunet();if(!C.el())return;}
  /* közeli fák: a kamera körüli példányok részletes modellel */
  const R=low?42:88,max=low?26:120;FU.uR.value=R;const kz=ge.map((g,i)=>{const m=new THREE.InstancedMesh(g,i>3?lombKozel():kozelAnyag(),max);m.name="dolomiti-fa";m.count=0;m.frustumCulled=false;m.castShadow=!low;m.receiveShadow=!low;m.userData.noMerge=true;m.setColorAt(0,new THREE.Color(1,1,1));G.add(m);return m;}),utolso=new THREE.Vector3(1e9,0,0),D=new THREE.Object3D(),K=new THREE.Color();FU.uK.value.set(1e9,0,0);
  C.anims.push(()=>{const c=C.camera.position;if((c.x-utolso.x)**2+(c.z-utolso.z)**2<36)return;utolso.copy(c);const q=[];for(let i=Math.floor((c.x-R)/40);i<=(c.x+R)/40;i++)for(let j=Math.floor((c.z-R)/40);j<=(c.z+R)/40;j++)for(const f of rac.get(i*4096+j)||[]){const d=(f.x-c.x)**2+(f.z-c.z)**2;if(d<R*R)q.push([d,f]);}
    let r2=R;if(q.length>max){q.sort((a,b)=>a[0]-b[0]);r2=Math.sqrt(q[max][0]);q.length=max;}FU.uK.value.copy(c);FU.uR.value=r2;for(const m of kz)m.count=0;
    for(const[,f]of q){const m=kz[f.v];D.position.set(f.x,f.y,f.z);D.rotation.set(0,(f.x*7+f.z*3)%6.28,0);D.scale.setScalar(f.h);D.updateMatrix();m.setMatrixAt(m.count,D.matrix);K.setRGB(...f.c);if(f.v<2){const g=f.c[1],k=g>.19?(.19+(g-.19)*.25)/g:1;K.r*=k;K.g*=k;K.b*=k*.85;}/* a világos lucfenyő közelről ne váltson mentazöldre: a távoli képéhez igazodik */m.setColorAt(m.count,K);m.count++;}
    for(const m of kz){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;}});
  /* sziklatömbök: a hágók rétjein nagyok, a törmelék alatt sűrűn */
  const ko=[[],[],[],[],[],[]],tegy=(x,z,m,suly=.3)=>{if(T.ut(x,z)[0]<E+3.4+m*1.05||!szab(x,z,m)||T.tomeg(x,z)>8)return;ko[m>1.3?Math.floor(r()*3):3+Math.floor(r()*3)].push({x,y:T.fold(x,z)+m*(.42-suly),z,m,rot:r()*6.28,d:(r()-.5)*.5});};
  for(let k=0;k<(low?3200:9000);k++){const q=P[Math.floor(r()*N)],a=r()*6.28,o=9+Math.pow(r(),1.6)*170,x=q.x+Math.cos(a)*o,z=q.z+Math.sin(a)*o,i=T.ut(x,z)[1],ss=i<0?0:i*segLen,sk=T.szikla(ss,1),n=zaj(x*.013+40,z*.013);if(r()>.05+sk*1.5*sm(.35,.65,n))continue;tegy(x,z,.22+Math.pow(r(),5)*3.4);}
  for(const[x,z,m]of T.nagyko||[])tegy(x,z,m,.12);
  /* kibukkanó sziklacsoportok az út mentén: nagyobb, félig eltemetett tömbök körül apróbbak */
  for(let k=0;k<(low?700:2300);k++){const s=r()*L,sg=r()<.5?-1:1,sk=T.szikla(s,1),q=C.sideSpot(s,sg,E+4.5+Math.pow(r(),1.5)*46);if(r()>.12+sk*1.7||T.erdo(q.x,q.z)>.7)continue;const m=.7+Math.pow(r(),2)*1.9;tegy(q.x,q.z,m,.62);
    for(let i=0,n=3+r()*6|0;i<n;i++){const a=r()*6.28,d=m*(.7+r()*1.9);tegy(q.x+Math.cos(a)*d,q.z+Math.sin(a)*d,m*(.16+r()*.5),.45);}}
  /* törpefenyő: foltokban a hágók rétjein, a törmelék szélén és a sziklák között */
  const tf=[[],[]];for(let k=0;k<(C.mobil?6000:low?12000:42000);k++){const s=r()*L,sg=r()<.5?-1:1,o=E+3.6+Math.pow(r(),1.4)*120,q=C.sideSpot(s,sg,o),n=fbm(q.x*.022+60,q.z*.022),sk=T.szikla(s,1);
    if(r()>(.10+sk*1.5)*sm(.40,.55,n)+.02+sk*.04||T.ut(q.x,q.z)[0]<E+3.4||!szab(q.x,q.z,1.4)||T.tomeg(q.x,q.z)>14||T.erdo(q.x,q.z)>.6)continue;const h=1.0+Math.pow(r(),1.6)*1.7,c=.75+r()*.6;tf[r()<.5?0:1].push({x:q.x,y:T.fold(q.x,q.z)-.12,z:q.z,h,w:h*(1.0+r()*.7),c:[.098*c,.128*c,.056*c]});}
  tf.forEach((q,i)=>{const g=torpe(i+2),cl=new Map();for(const t of q){const k=Math.floor(t.x/120)+","+Math.floor(t.z/120);if(!cl.has(k))cl.set(k,[]);cl.get(k).push(t);}
    for(const c of cl.values()){const m=new THREE.InstancedMesh(g,kozelAnyag(),c.length);m.name="dolomiti-torpefenyo";m.castShadow=!low;m.receiveShadow=true;m.userData.noMerge=true;c.forEach((t,j)=>{D.position.set(t.x,t.y,t.z);D.rotation.set(0,(t.x*7+t.z*3)%6.28,0);D.scale.set(t.w,t.h,t.w);D.updateMatrix();m.setMatrixAt(j,D.matrix);m.setColorAt(j,K.setRGB(...t.c));});m.computeBoundingSphere();C.rangedAdd(m,low?150:260);}});
  C.stats.dolomiti.torpefenyo=tf[0].length+tf[1].length;
  ko.forEach((q,i)=>{const g=tomb(i+3,i>2?(low?2:3):low),cl=new Map();for(const t of q){const k=Math.floor(t.x/330)+","+Math.floor(t.z/330);if(!cl.has(k))cl.set(k,[]);cl.get(k).push(t);}
    for(const c of cl.values()){const m=new THREE.InstancedMesh(g,hegyAnyag(low),c.length);m.name="dolomiti-tomb";m.castShadow=!low;m.receiveShadow=true;m.userData.noMerge=true;c.forEach((t,j)=>{D.position.set(t.x,t.y,t.z);D.rotation.set(t.d,t.rot,t.d*.7);D.scale.set(t.m*1.15,t.m,t.m*.95);D.updateMatrix();m.setMatrixAt(j,D.matrix);});m.computeBoundingSphere();C.rangedAdd(m,i>2?(low?220:360):low?420:760);}});
  /* fűcsomók a padka mögött: száraz arany vagy üde zöld */
  const cs=[];for(let k=0;k<(C.mobil?14000:low?30000:130000);k++){const s=r()*L,sg=r()<.5?-1:1,o=E+2.7+Math.pow(r(),1.7)*17,q=C.sideSpot(s,sg,o),d=T.ut(q.x,q.z)[0];if(d<E+2.45||!szab(q.x,q.z,.4))continue;const n=fbm(q.x*.05,q.z*.05);if(n<.36&&r()<.7)continue;const a=sm(.18,.8,T.arany(q.x,q.z)+(n-.5)*.7),c=.75+r()*.45;
    cs.push({x:q.x,y:T.talaj(s,sg,o)-.05,z:q.z,w:.5+r()*.8,h:.12+Math.pow(r(),2.4)*.42,rot:r()*6.28,c:[(.52+.78*a)*c,(.62+.26*a)*c,(.34+.10*a)*c]});}
  C.csomok(cs);C.stats.dolomiti.fak=l.length;C.stats.dolomiti.kovek=ko.reduce((a,b)=>a+b.length,0);
}
