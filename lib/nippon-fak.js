/* Nippon: virágzó cseresznyefák (közel ágkártyás modell, távol kép), japán fenyők, hulló szirmok az autók örvényében.
   A modellt és a képeket a scripts/props/nippon_fak.py készíti. */
import * as THREE from "three";
import {kep,tart,megtart,LEG,LEGF,LEGU,U,sav} from "./garda-kozos.js";
import {ALK,ALKF,DU} from "./dolomiti-kozos.js";
import {fakBe} from "./dolomiti-fak.js";
import {propU} from "./props.js";
const FK={uK:{value:new THREE.Vector3()},uR:{value:80}},NI={uNi:propU.night},FRAG=" reflectedLight.directSpecular*=0.;reflectedLight.indirectSpecular*=0.;";
let _k=null,_t=null,_q=null,_s=null,_f=null;
/* a virágfelhő éjjel alulról kivilágítva; a fenyő (vFe) nem */
const kozel=()=>{if(_k)return _k;const m=_k=tart(new THREE.MeshStandardMaterial({map:kep("n-szakura-ag"),alphaTest:.38,side:THREE.DoubleSide,roughness:.9,envMapIntensity:.9}));
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,LEGU,DU,NI);
    s.vertexShader="varying vec3 vWP;varying float vFa,vBe,vMa;uniform float uT;\n"+s.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
 vFa=uv.x<0.?1.:0.;vMa=position.y;vBe=smoothstep(.16,.62,length((position-vec3(0.,.58,0.))*vec3(1.,1.5,1.)));{vec3 b=instanceMatrix[3].xyz;transformed.xz+=position.y*position.y*.010*vec2(sin(uT*1.1+b.x),cos(uT*.9+b.z));transformed+=(1.-vFa)*.0045*vec3(sin(uT*3.1+position.y*40.+b.x),sin(uT*2.7+position.x*50.),cos(uT*3.4+position.z*40.));}
 vWP=(instanceMatrix*vec4(transformed,1.)).xyz;`);
    s.fragmentShader=ALKF+LEGF+"varying float vFa,vBe,vMa;uniform float uNi,uEj;\n"+s.fragmentShader.replace("float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;","float faceDirection=1.;").replace("#include <normal_fragment_begin>","#include <normal_fragment_begin>\n normal=normalize(vNormal);")
     .replace("#include <map_fragment>","float fe=step(.5,vMapUv.x)*step(vMapUv.y,.5);if(vFa<.5){vec4 q=texture2D(map,vMapUv);float tv=length(vViewPosition),z1=zz(vec2(vWP.x*3.1+vWP.y*2.3,vWP.z*3.1-vWP.y*2.9)),z2=zz(vec2(vWP.x*8.3-vWP.y*6.7,vWP.z*8.3+vWP.y*7.1));q.a*=1.+clamp(tv*.018,0.,1.1);q.a-=smoothstep(8.,46.,tv)*smoothstep(.60,.18,z1*.6+z2*.4)*.95;q.rgb*=mix(1.,.62+.76*(z1*.45+z2*.55),.35+.5*smoothstep(8.,60.,tv));diffuseColor=q;}")
     .replace("#include <color_fragment>",`if(vFa>.5){float gy=zz(vec2((vWP.x+vWP.z)*13.,vWP.y*3.))*.6+zz(vec2((vWP.x-vWP.z)*31.,vWP.y*9.))*.4,cs=smoothstep(.66,.82,zz(vec2((vWP.x+vWP.z)*3.2,vWP.y*26.)))*smoothstep(.35,.7,zz(vWP.xz*5.+vWP.y*3.)),mo=smoothstep(.45,.75,zz(vWP.xz*2.3+vWP.y*.8));diffuseColor.rgb=mix(vec3(.088,.064,.056)*(.45+1.05*gy),vec3(.21,.165,.145),cs*.32);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.10,.035),mo*.35*smoothstep(.22,.02,vMa));}else if(vColor.b<0.){/* negatív kék: őszi japán juhar */float lu=dot(diffuseColor.rgb,vec3(.3,.55,.15))*2.9,fo=zz(vec2(vWP.x*1.7+vWP.y*1.1,vWP.z*1.7-vWP.y*.9));vec3 o=vec3(vColor.rg,-vColor.b);o.g*=.60+.85*zz(vec2(vWP.x*.8+vWP.y*.6,vWP.z*.8-vWP.y*.5));diffuseColor.rgb=lu*o*mix(.34,1.10,vBe)*(.62+.66*fo);}else{float fo=zz(vec2(vWP.x*1.7+vWP.y*1.1,vWP.z*1.7-vWP.y*.9));diffuseColor.rgb*=vColor*mix(mix(vec3(.78,.66,.70),vec3(1.12,1.22,1.16),vBe)*(.76+.46*fo),vec3(.92,.84,.56)*mix(.20,.92,vBe)*(.50+.72*fo),fe);}`)
     .replace("#include <emissivemap_fragment>","totalEmissiveRadiance+=diffuseColor.rgb*(1.-vFa)*(1.-fe)*(.15+uNi*step(0.,vColor.b)*mix(.40,.10,smoothstep(.45,1.,vMa)));")
     .replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
 {float at=pow(max(dot(normalize(vWP-cameraPosition),uNap),0.),2.)*(1.-vFa);reflectedLight.directDiffuse+=diffuseColor.rgb*at*vec3(1.,.86,.72)*.75*(1.-uKod)*(1.-uEj);}`+ALK.replace("#include <lights_fragment_end>","")+FRAG).replace("#include <fog_fragment>",LEG);};
  m.customProgramCacheKey=()=>"szakurakozel";return m;};
const tavol=()=>{if(_t)return _t;const m=_t=tart(new THREE.MeshStandardMaterial({map:kep("n-szakura-fa"),alphaTest:.42,roughness:1,envMapIntensity:.6}));
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,LEGU,DU,FK,NI);
    s.vertexShader="attribute vec4 aH;attribute vec4 aC;varying vec3 vWP,vCo;varying vec2 vQ;varying vec3 vJo;varying float vFe;uniform vec3 uK;uniform float uR;\n"+s.vertexShader.replace("#include <uv_vertex>","#include <uv_vertex>\n vMapUv=vec2((uv.x+floor(aC.w))*.25,uv.y);").replace("#include <begin_vertex>",`
 vec3 kv=cameraPosition-aH.xyz;vec2 jo=normalize(vec2(kv.z,-kv.x));float be=step(uR,distance(aH.xz,uK.xz));vQ=uv;vCo=aC.rgb;vJo=vec3(jo.x,0.,jo.y);vFe=step(2.5,aC.w);float sz=mix(1.43,1.,vFe)*fract(aC.w)*2.;
 vec3 transformed=aH.xyz+be*aH.w*vec3(jo.x*position.x*sz,position.y,jo.y*position.x*sz);vWP=transformed;`);
    s.fragmentShader=ALKF+LEGF+"varying vec3 vCo;varying vec2 vQ;varying vec3 vJo;varying float vFe;uniform float uNi,uEj;\n"+s.fragmentShader.replace("#include <map_fragment>","{vec4 q=texture2D(map,vMapUv);q.a*=1.+clamp(length(vViewPosition)*.0014,0.,.8);if(abs(vQ.x-.5)>.485||vQ.y>.99)q.a=0.;diffuseColor=q;}").replace("#include <color_fragment>","if(vCo.b<0.){diffuseColor.rgb=mix(diffuseColor.rgb,dot(diffuseColor.rgb,vec3(.3,.55,.15))*5.3*vec3(vCo.rg,-vCo.b),smoothstep(.22,.38,vQ.y));diffuseColor.rgb*=mix(vec3(1.),vec3(.42,.34,.55),uAlk);}else diffuseColor.rgb*=vCo*mix(mix(vec3(.93,.80,.83),vec3(1.90,1.98,1.94),smoothstep(.35,.95,vQ.y)),vec3(.80,.76,.56),vFe);")
     .replace("#include <emissivemap_fragment>","totalEmissiveRadiance+=diffuseColor.rgb*(1.-vFe)*step(.40,vQ.y)*(.10+uNi*step(0.,vCo.b)*mix(.38,.10,smoothstep(.45,1.,vQ.y)));")
     .replace("#include <normal_fragment_begin>","float faceDirection=1.;vec3 kf=normalize(vec3(-vJo.z,0.,vJo.x));vec2 ox=clamp((vQ-vec2(.5,.6))*vec2(2.2,2.5),-1.,1.);vec3 nw=normalize(vJo*ox.x+vec3(0.,ox.y+.25,0.)+kf*sqrt(max(.08,1.-dot(ox,ox))));vec3 normal=normalize(mat3(viewMatrix)*nw);vec3 nonPerturbedNormal=normal;")
     .replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
 {float vi=smoothstep(.30,.50,vQ.y)*(1.-vFe),at=pow(max(dot(normalize(vWP-cameraPosition),uNap),0.),2.);reflectedLight.directDiffuse+=(diffuseColor.rgb*.30+vec3(.10,.055,.068)*dot(diffuseColor.rgb,vec3(.4)))*vi*(.42+1.05*at)*vec3(1.,.90,.80)*(1.-uKod*.6)*(1.-uEj)*(1.-.8*uAlk*step(vCo.b,0.));}`+ALK.replace("#include <lights_fragment_end>","")+FRAG).replace("#include <fog_fragment>",LEG);};
  m.customProgramCacheKey=()=>"szakuratavol";return m;};
const lap=()=>_q||(_q=megtart((()=>{const g=new THREE.PlaneGeometry(1,1);g.translate(0,.5,0);return g;})()));
/* l: [{x,y,z,h,v,w,c}] — v 0,1 világos, 2 élénk cseresznye, 3 fenyő; w a korona szélessége */
export async function szakurak(C,l){
  const ge=await fakBe("n_szakura");if(!C.el())return;const{G,low}=C,cel=new Map(),rac=new Map();
  for(const f of l){const k=Math.floor(f.x/380)+","+Math.floor(f.z/380);if(!cel.has(k))cel.set(k,[]);cel.get(k).push(f);const q=Math.floor(f.x/40)*4096+Math.floor(f.z/40);if(!rac.has(q))rac.set(q,[]);rac.get(q).push(f);}
  for(const c of cel.values()){const n=c.length,h=new Float32Array(n*4),s=new Float32Array(n*4),g=new THREE.InstancedBufferGeometry(),b=new THREE.Box3();g.index=lap().index;for(const a of["position","normal","uv"])g.setAttribute(a,lap().attributes[a]);
    c.forEach((f,i)=>{h.set([f.x,f.y,f.z,f.h],i*4);s.set([...f.c,f.v+Math.min(.99,f.w*.5)],i*4);b.expandByPoint(new THREE.Vector3(f.x-f.h*.7,f.y,f.z-f.h*.7));b.expandByPoint(new THREE.Vector3(f.x+f.h*.7,f.y+f.h,f.z+f.h*.7));});
    g.setAttribute("aH",new THREE.InstancedBufferAttribute(h,4));g.setAttribute("aC",new THREE.InstancedBufferAttribute(s,4));g.instanceCount=n;g.boundingBox=b;g.boundingSphere=b.getBoundingSphere(new THREE.Sphere());const m=new THREE.Mesh(g,tavol());m.name="nippon-szakura";m.userData.noMerge=true;C.rangedAdd(m,low?1100:2400);}
  const R=low?55:108,max=low?26:84,kz=ge.map(g=>{const m=new THREE.InstancedMesh(g,kozel(),max);m.name="nippon-fa";m.count=0;m.frustumCulled=false;m.castShadow=!low;m.receiveShadow=!low;m.userData.noMerge=true;m.setColorAt(0,new THREE.Color(1,1,1));G.add(m);return m;}),utolso=new THREE.Vector3(1e9,0,0),D=new THREE.Object3D(),K=new THREE.Color();FK.uK.value.set(1e9,0,0);
  C.anims.push(()=>{const c=C.camera.position;if((c.x-utolso.x)**2+(c.z-utolso.z)**2<36)return;utolso.copy(c);const q=[];for(let i=Math.floor((c.x-R)/40);i<=(c.x+R)/40;i++)for(let j=Math.floor((c.z-R)/40);j<=(c.z+R)/40;j++)for(const f of rac.get(i*4096+j)||[]){const d=(f.x-c.x)**2+(f.z-c.z)**2;if(d<R*R)q.push([d,f]);}
    let r2=R;if(q.length>max){q.sort((a,b)=>a[0]-b[0]);r2=Math.sqrt(q[max][0]);q.length=max;}FK.uK.value.copy(c);FK.uR.value=r2;for(const m of kz)m.count=0;
    for(const[,f]of q){const m=kz[f.v];D.position.set(f.x,f.y,f.z);D.rotation.set(0,(f.x*7+f.z*3)%6.28,0);D.scale.set(f.h*f.w,f.h,f.h*f.w);D.updateMatrix();m.setMatrixAt(m.count,D.matrix);m.setColorAt(m.count,K.setRGB(...f.c));m.count++;}
    for(const m of kz){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;}});
  C.stats.dolomiti.szakura=l.length;
}
/* ---------- szirmok ---------- */
const sziromForma=()=>{const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute([0,-.5,0,.40,.05,.10,.16,.48,0,-.16,.48,0,-.40,.05,.10],3));g.setIndex([0,1,2,0,2,3,0,3,4]);return g;};
const PU={uKo:{value:new THREE.Vector3()},uIr:{value:new THREE.Vector2(0,1)},uSe:{value:0},uSu:{value:0},uY:{value:0},uT:U.uIdo,uNi:propU.night,uFe:{value:new THREE.Color(1,1,1)}};
export const szirmokAll=(s,p,ir,seb,be,feny)=>{PU.uSu.value=be;PU.uY.value=p.y;PU.uKo.value.copy(p);PU.uIr.value.set(ir.x,ir.z);PU.uSe.value=Math.min(1,seb/55);PU.uFe.value.copy(feny);if(_s)_s.visible=be>.01;};
export function szirmok(C,foltok){
  const n=C.mobil?380:C.low?700:2600,g=new THREE.InstancedBufferGeometry(),b=sziromForma(),r=C.rng(0x5a4a),a=new Float32Array(n*4);for(let i=0;i<n*4;i++)a[i]=r();g.index=b.index;g.setAttribute("position",b.attributes.position);g.setAttribute("aR",new THREE.InstancedBufferAttribute(a,4));g.instanceCount=n;
  /* a kamera körüli dobozban körbeforduló szirmok; az autó mögött felkapja és megpörgeti őket az örvény */
  const m=_s=new THREE.Mesh(g,_f||(_f=tart(new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:PU,vertexShader:`attribute vec4 aR;uniform vec3 uKo;uniform vec2 uIr;uniform float uSe,uSu,uY,uT;varying float vF,vA;
 mat3 fo(vec3 e,float a){float s=sin(a),c=cos(a),o=1.-c;return mat3(o*e.x*e.x+c,o*e.x*e.y-e.z*s,o*e.z*e.x+e.y*s,o*e.x*e.y+e.z*s,o*e.y*e.y+c,o*e.y*e.z-e.x*s,o*e.z*e.x-e.y*s,o*e.y*e.z+e.x*s,o*e.z*e.z+c);}
 void main(){vec3 B=vec3(46.,11.,46.);vec3 w=vec3(1.1+.5*sin(uT*.31),-.62-.4*aR.w,.7*cos(uT*.23));vec3 q=fract(aR.xyz+(w*mod(uT,2000.)-vec3(cameraPosition.x,0.,cameraPosition.z))/B);vec3 p=vec3(cameraPosition.x+(q.x-.5)*B.x,uY+.05+q.y*B.y,cameraPosition.z+(q.z-.5)*B.z);
 p.xz+=.45*vec2(sin(uT*1.7+aR.w*40.),cos(uT*1.3+aR.x*40.));vec2 d=p.xz-uKo.xz,ol=vec2(-uIr.y,uIr.x);float h=-dot(d,uIr),l=dot(d,ol),y=p.y-uKo.y,k=uSe*smoothstep(-1.5,1.5,h)*smoothstep(34.,6.,h)*smoothstep(6.5,2.2,abs(l))*smoothstep(7.,2.5,y);
 /* két ellentétes örvényhenger a hátsó sarkok mögött */
 float ol2=l<0.?-1.:1.,ce=ol2*1.5,x2=l-ce,y2=y-1.25,ra=length(vec2(x2,y2)),an=atan(y2,x2)-ol2*(uT*8.+h*.55),r2=mix(ra,.45+.9*aR.w+h*.045,.8);vec2 uj=vec2(ce+cos(an)*r2,1.25+sin(an)*r2+h*.03);vec2 e=mix(vec2(l,y),uj,k);p.xz+=ol*(e.x-l)+uIr*k*(2.5*aR.z);p.y=max(uY+.03,uKo.y+e.y);
 vF=aR.w;vA=step(aR.x*.999,uSu);vec3 t=normalize(aR.zxy-.5);vec3 f=fo(t,uT*(2.+5.*aR.y+k*14.)+aR.w*30.)*position*(.055+.045*aR.y)*(1.+.9*step(.88,fract(aR.w*7.3)));vec4 v=viewMatrix*vec4(p+f,1.);vA*=step(2.4,-v.z);gl_Position=vA>.5?projectionMatrix*v:vec4(2.,2.,2.,1.);}`,
 fragmentShader:"varying float vF,vA;uniform float uNi;uniform vec3 uFe;void main(){gl_FragColor=vec4(mix(vec3(1.,.47,.62),vec3(1.,.74,.81),vF)*uFe*mix(1.,.62,uNi),1.);}"}))));
  m.name="nippon-szirom-uj-";m.frustumCulled=false;m.userData.noMerge=true;C.G.add(m);
  /* az úton és a padkán fekvő szirmok */
  const l=[];for(const[a0,b0,s,osz]of foltok)for(let i=0,db=(b0-a0)*s*(C.mobil?.8:C.low?1.6:7);i<db;i++){const q=a0+r()*(b0-a0),e=r()<.5?-1:1,o=C.W/2*(.35+Math.pow(r(),.45)*.95)*e,m=C.sampleAt(q);l.push({x:m.pos.x+m.side.x*o,y:m.pos.y+C.bankY(m.idx,o)+.045+.035*(1-Math.min(1,Math.abs(o)/(C.W/2))),z:m.pos.z+m.side.z*o,rot:r()*6.28,s:osz?.13+r()*.10:.08+r()*.07,c:r(),osz});}
  const D=new THREE.Object3D(),K=new THREE.Color(),mat=tart(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.8,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3})),f=sziromForma();f.computeVertexNormals();
  C.putCells(l,q=>{const o=new THREE.InstancedMesh(f,mat,q.length);q.forEach((p,i)=>{D.position.set(p.x,p.y,p.z);D.rotation.set(-Math.PI/2,0,p.rot,"YXZ");D.scale.setScalar(p.s);D.updateMatrix();o.setMatrixAt(i,D.matrix);o.setColorAt(i,p.osz?K.setRGB(.62+.3*p.c,.06+.34*p.c*p.c,.02):K.setRGB(1,.62+.2*p.c,.74+.14*p.c));});o.name="nippon-foldiszirom";o.receiveShadow=true;o.userData.noMerge=true;o.computeBoundingSphere();return o;},C.low?60:110);C.stats.dolomiti.szirom=[n,l.length];
}
