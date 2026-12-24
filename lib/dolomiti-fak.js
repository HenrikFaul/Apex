/* Dolomitok: lucfenyves és aranyló vörösfenyő (közel modell, távol kép), leomlott sziklatömbök, fűcsomók.
   A modellt és a képeket a scripts/props/dolomiti_fak.py készíti. */
import * as THREE from "three";
import {sm,zaj,fbm,kep,tart,megtart,LEG,LEGF,LEGU,U} from "./garda-kozos.js";
import {hegyAnyag,ALK,ALKF,DU} from "./dolomiti-kozos.js";
let job=null;
export const fakBe=()=>job||(job=(async()=>{const r=await fetch("./assets/props/uj/d_fak.bin");if(!r.ok)throw new Error("d_fak: "+r.status);const b=await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(),v=new DataView(b),n=v.getUint32(0,true),fej=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n)));let o=4+n;
  const ol=(k,db,f)=>{const a=new Float32Array(db);for(let i=0;i<db;i++)a[i]=k===2?v.getInt16(o+2*i,true)/f:v.getInt8(o+i)/f;o+=k*db;return a;};
  return fej.map(([nv,nt])=>{const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(ol(2,nv*3,30000),3));g.setAttribute("normal",new THREE.BufferAttribute(ol(1,nv*3,127),3));g.setAttribute("uv",new THREE.BufferAttribute(ol(2,nv*2,30000),2));const ix=new Uint16Array(nt);for(let i=0;i<nt;i++)ix[i]=v.getUint16(o+2*i,true);o+=2*nt;g.setIndex(new THREE.BufferAttribute(ix,1));return megtart(g);});})().catch(e=>{job=null;throw e;}));
const FU={uK:{value:new THREE.Vector3()},uR:{value:80}};
const FRAG=` reflectedLight.directSpecular*=0.;reflectedLight.indirectSpecular*=0.;`;
let _k=null,_t=null,_q=null;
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
    s.fragmentShader=ALKF+LEGF+"varying vec3 vCo;varying vec2 vQ;varying vec3 vJo;\n"+s.fragmentShader.replace("#include <map_fragment>","{vec4 q=texture2D(map,vMapUv);q.a*=1.+clamp(length(vViewPosition)*.0016,0.,1.);if(abs(vQ.x-.5)>.48||vQ.y>.985)q.a=0.;diffuseColor=q;}").replace("#include <color_fragment>","diffuseColor.rgb*=vCo;")
     .replace("#include <normal_fragment_begin>","float faceDirection=1.;vec3 kf=normalize(vec3(-vJo.z,0.,vJo.x));float ox=(vQ.x-.5)*2./max(.12,1.-vQ.y*.85);vec3 nw=normalize(vJo*clamp(ox,-1.,1.)*1.1+kf*.75+vec3(0.,.42,0.));vec3 normal=normalize(mat3(viewMatrix)*nw);vec3 nonPerturbedNormal=normal;")
     .replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
 {float at=pow(max(dot(normalize(vWP-cameraPosition),uNap),0.),3.);reflectedLight.directDiffuse+=diffuseColor.rgb*at*vec3(1.,.86,.55)*.45*(1.-uKod);}`+ALK.replace("#include <lights_fragment_end>","")+FRAG).replace("#include <fog_fragment>",LEG);};
  m.customProgramCacheKey=()=>"dolofatavol";return m;};
const lap=()=>_q||(_q=megtart((()=>{const g=new THREE.PlaneGeometry(1,1);g.translate(0,.5,0);return g;})()));
/* sziklatömb: néhány síkkal levágott gömb, letört élekkel */
export function tomb(mag,low){const g=new THREE.IcosahedronGeometry(1,low?4:8),p=g.attributes.position,v=(i,k)=>{const h=Math.sin(mag*91.7+i*12.98+k*78.23)*43758.5;return h-Math.floor(h);},S=[];for(let i=0;i<15;i++){const a=v(i,1)*6.283,y=v(i,2)*2-1,q=Math.sqrt(1-y*y);S.push([q*Math.cos(a),y,q*Math.sin(a),.52+v(i,3)*.36]);}
  const n=p.count,am=new Float32Array(n*4),ar=new Float32Array(n*2);for(let i=0;i<n;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);let r=1;for(const s of S){const d=x*s[0]+y*s[1]+z*s[2];if(d>.05)r=Math.min(r,s[3]/d);}r*=.90+.20*fbm(x*2.6+mag*7+20,y*2.6+z*3.1+20)+.05*(zaj(x*9+30,y*9+z*7+30)-.5)-.05*sm(.42,.5,Math.abs((y*r*3.1+.4*x+9)%1-.5));p.setXYZ(i,x*r,y*r*.82,z*r);am.set([.5,0,sm(-.75,.1,y*r*.82)*.6+.4,0],i*4);ar[i*2]=1;}
  g.setAttribute("aM",new THREE.BufferAttribute(am,4));g.setAttribute("aR",new THREE.BufferAttribute(ar,2));g.deleteAttribute("uv");return g;}
export async function novenyzet(C,T){
  const ge=await fakBe();if(!C.el())return;const{G,low,W,segLen,samples:P,N,trackLen:L}=C,E=W/2,r=C.rng(0xd0105),l=[],szab=T.szabad;
  const szin=(la,a)=>{const u=r();if(!la){const k=.78+u*.5;return[.150*k,.205*k*(.94+r()*.12),.085*k];}const k=.8+u*.45,g=sm(.12,.62,a+(r()-.5)*.45);return[(.24+.60*g)*k,(.33+.20*g)*k,(.10-.015*g)*k];};
  const fa=(x,z,k=1,la)=>{const a=T.arany(x,z),y=T.fold(x,z);if(la===undefined)la=r()<.22+.52*sm(.05,.7,a);const h=(la?13.5:16)*k*(.62+Math.pow(r(),.8)*.72);l.push({x,y:y-.25,z,h,v:(la?2:0)+(r()<.5?0:1),c:szin(la,a)});};
  /* erdő: rács szerint, a távolsággal ritkuló, de magasabb foltokkal */
  const kor=low?900:1900,X=[1e9,-1e9,1e9,-1e9];for(let i=0;i<N;i+=20){const p=P[i];X[0]=Math.min(X[0],p.x);X[1]=Math.max(X[1],p.x);X[2]=Math.min(X[2],p.z);X[3]=Math.max(X[3],p.z);}
  let db=0;const alap=low?13:9;
  for(let i=Math.floor((X[0]-kor)/72);i<(X[1]+kor)/72;i++){for(let j=Math.floor((X[2]-kor)/72);j<(X[3]+kor)/72;j++){const cx=i*72+36,cz=j*72+36;let d=1e9;for(let q=0;q<N;q+=12){const p=P[q],e=(p.x-cx)**2+(p.z-cz)**2;if(e<d)d=e;}d=Math.sqrt(d);if(d>kor)continue;
      if(T.erdo(cx,cz)<.02&&d>400)continue;const st=alap*(d<190?1:d<420?1.35:d<900?2:2.9),n=Math.ceil(72/st),k=d<420?1:d<900?1.15:1.35;
      for(let a=0;a<n;a++)for(let b=0;b<n;b++){const x=i*72+(a+r())*72/n,z=j*72+(b+r())*72/n,e=T.erdo(x,z),u=T.ut(x,z)[0],cs=fbm(x*.017+5,z*.017),m=Math.min(.97,e*1.6)*sm(.20,.42,cs+e*.35)+(u<140?.035:.007)*sm(.5,.62,cs);
        if(r()>m||u<E+6.5||!szab(x,z,2.4)||T.tomeg(x,z)>5)continue;if(u<E+15&&r()<.45)continue;fa(x,z,k*(e<.25?.72:1));}}
    if((++db&7)===0){await C.szunet();if(!C.el())return;}}
  T.fak=l;for(const f of T.kerti||[])fa(...f);
  const cel=new Map(),rac=new Map();for(const f of l){const k=Math.floor(f.x/380)+","+Math.floor(f.z/380);if(!cel.has(k))cel.set(k,[]);cel.get(k).push(f);const q=Math.floor(f.x/40)*4096+Math.floor(f.z/40);if(!rac.has(q))rac.set(q,[]);rac.get(q).push(f);}
  const tm=tavolAnyag();for(const c of cel.values()){const n=c.length,h=new Float32Array(n*4),s=new Float32Array(n*4),g=new THREE.InstancedBufferGeometry(),b=new THREE.Box3();g.index=lap().index;g.setAttribute("position",lap().attributes.position);g.setAttribute("normal",lap().attributes.normal);g.setAttribute("uv",lap().attributes.uv);
    c.forEach((f,i)=>{h.set([f.x,f.y,f.z,f.h],i*4);s.set([...f.c,f.v*2+(i&1)],i*4);b.expandByPoint(new THREE.Vector3(f.x,f.y,f.z));b.expandByPoint(new THREE.Vector3(f.x,f.y+f.h,f.z));});
    g.setAttribute("aH",new THREE.InstancedBufferAttribute(h,4));g.setAttribute("aC",new THREE.InstancedBufferAttribute(s,4));g.instanceCount=n;g.boundingBox=b;g.boundingSphere=b.getBoundingSphere(new THREE.Sphere());const m=new THREE.Mesh(g,tm);m.name="dolomiti-erdo";m.receiveShadow=false;m.userData.noMerge=true;C.rangedAdd(m,low?1700:3600);}
  /* közeli fák: a kamera körüli példányok részletes modellel */
  const R=low?42:88,max=low?26:120;FU.uR.value=R;const kz=ge.map((g,i)=>{const m=new THREE.InstancedMesh(g,kozelAnyag(),max);m.name="dolomiti-fa";m.count=0;m.frustumCulled=false;m.castShadow=!low;m.receiveShadow=!low;m.userData.noMerge=true;m.setColorAt(0,new THREE.Color(1,1,1));G.add(m);return m;}),utolso=new THREE.Vector3(1e9,0,0),D=new THREE.Object3D(),K=new THREE.Color();FU.uK.value.set(1e9,0,0);
  C.anims.push(()=>{const c=C.camera.position;if((c.x-utolso.x)**2+(c.z-utolso.z)**2<36)return;utolso.copy(c);const q=[];for(let i=Math.floor((c.x-R)/40);i<=(c.x+R)/40;i++)for(let j=Math.floor((c.z-R)/40);j<=(c.z+R)/40;j++)for(const f of rac.get(i*4096+j)||[]){const d=(f.x-c.x)**2+(f.z-c.z)**2;if(d<R*R)q.push([d,f]);}
    let r2=R;if(q.length>max){q.sort((a,b)=>a[0]-b[0]);r2=Math.sqrt(q[max][0]);q.length=max;}FU.uK.value.copy(c);FU.uR.value=r2;for(const m of kz)m.count=0;
    for(const[,f]of q){const m=kz[f.v];D.position.set(f.x,f.y,f.z);D.rotation.set(0,(f.x*7+f.z*3)%6.28,0);D.scale.setScalar(f.h);D.updateMatrix();m.setMatrixAt(m.count,D.matrix);m.setColorAt(m.count,K.setRGB(...f.c));m.count++;}
    for(const m of kz){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;}});
  /* sziklatömbök: a hágók rétjein nagyok, a törmelék alatt sűrűn */
  const ko=[[],[],[],[]],tegy=(x,z,m,suly=.3)=>{if(T.ut(x,z)[0]<E+3.4+m*1.05||!szab(x,z,m)||T.tomeg(x,z)>8)return;ko[Math.floor(r()*4)].push({x,y:T.fold(x,z)+m*(.42-suly),z,m,rot:r()*6.28,d:(r()-.5)*.5});};
  for(let k=0;k<(low?3200:9000);k++){const q=P[Math.floor(r()*N)],a=r()*6.28,o=9+Math.pow(r(),1.6)*170,x=q.x+Math.cos(a)*o,z=q.z+Math.sin(a)*o,i=T.ut(x,z)[1],ss=i<0?0:i*segLen,sk=T.szikla(ss,1),n=zaj(x*.013+40,z*.013);if(r()>.05+sk*1.5*sm(.35,.65,n))continue;tegy(x,z,.22+Math.pow(r(),5)*3.4);}
  for(const[x,z,m]of T.nagyko||[])tegy(x,z,m,.12);
  ko.forEach((q,i)=>{const g=tomb(i+3,low),cl=new Map();for(const t of q){const k=Math.floor(t.x/330)+","+Math.floor(t.z/330);if(!cl.has(k))cl.set(k,[]);cl.get(k).push(t);}
    for(const c of cl.values()){const m=new THREE.InstancedMesh(g,hegyAnyag(low),c.length);m.name="dolomiti-tomb";m.castShadow=!low;m.receiveShadow=true;m.userData.noMerge=true;c.forEach((t,j)=>{D.position.set(t.x,t.y,t.z);D.rotation.set(t.d,t.rot,t.d*.7);D.scale.set(t.m*1.15,t.m,t.m*.95);D.updateMatrix();m.setMatrixAt(j,D.matrix);});m.computeBoundingSphere();C.rangedAdd(m,low?420:760);}});
  /* fűcsomók a padka mögött: száraz arany vagy üde zöld */
  const cs=[];for(let k=0;k<(C.mobil?12000:low?24000:60000);k++){const s=r()*L,sg=r()<.5?-1:1,o=E+2.7+Math.pow(r(),1.7)*17,q=C.sideSpot(s,sg,o),d=T.ut(q.x,q.z)[0];if(d<E+2.45||!szab(q.x,q.z,.4))continue;const n=fbm(q.x*.05,q.z*.05);if(n<.36&&r()<.7)continue;const a=sm(.18,.8,T.arany(q.x,q.z)+(n-.5)*.7),c=.75+r()*.45;
    cs.push({x:q.x,y:T.talaj(s,sg,o)-.05,z:q.z,w:.55+r()*.85,h:.16+Math.pow(r(),2)*.5,rot:r()*6.28,c:[(.50+.50*a)*c,(.62+.10*a)*c,(.34+.12*a)*c]});}
  C.csomok(cs);C.stats.dolomiti.fak=l.length;C.stats.dolomiti.kovek=ko.reduce((a,b)=>a+b.length,0);
}
