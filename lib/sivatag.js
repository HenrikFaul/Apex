/* Sivatagi táj: homokkő kanyonfal a pálya mellett, sziklatömbök, kőcsoportok és tanúhegyek.
   A kőzet színe világmagasság szerint rétegzett, a részletet egyetlen homokkőfotó adja két vetületben; a formák a scripts/props/sivatag.py-ból jönnek (s_ko.bin). */
import * as THREE from "three";
import {kep,tart} from "./garda-kozos.js";
import {fakBe} from "./dolomiti-fak.js";
import {ZAJ} from "./nappal.js";
import {zajU} from "./zajkep.js";
import {propU} from "./props.js";
/* uv.x a törmeléklejtő aránya, uv.y a darab saját fényessége, a normál hossza a takartság; lp: egy fotó mérete méterben */
const AM={},koAnyag=lp=>AM[lp]||(AM[lp]=(()=>{const m=tart(new THREE.MeshStandardMaterial({roughness:.96,envMapIntensity:.4}));
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,zajU,{tKo:{value:kep("s-ko")},uLp:{value:lp},uEj:propU.night,uHo:propU.snow});
    s.vertexShader="varying vec3 vKp,vKn,vKa;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vKp=(modelMatrix*vec4(position,1.)).xyz;vKn=normal;vKa=vec3(length(normal),uv);");
    s.fragmentShader="varying vec3 vKp,vKn,vKa;uniform sampler2D tKo;uniform float uLp,uEj,uHo;float kM,kPor;\n"+ZAJ+"\n"+s.fragmentShader.replace("#include <color_fragment>",`{vec3 n=normalize(vKn);float D=length(vViewPosition),wx=smoothstep(.38,.62,abs(n.x)/(abs(n.x)+abs(n.z)+1e-4));
 float gy=(nN(vKp.xz*.013)-.5)*11.,y=vKp.y+gy;vec2 ua=vec2(vKp.z,y)/uLp,ub=vec2(vKp.x+7.3,y)/uLp;
 vec4 t=mix(texture2D(tKo,ub),texture2D(tKo,ua),wx);kM=t.a;
 float s1=nN(vec2(y*.115,3.)),s2=nN(vec2(y*.42,17.)),nagy=nN(vKp.xz*.031+y*.017+31.);
 vec3 c=mix(vec3(.255,.080,.036),vec3(.435,.170,.070),smoothstep(.25,.75,s1));c=mix(c,vec3(.560,.330,.180),smoothstep(.70,.86,s2)*.75);c*=.82+.30*s2;
 float f=dot(t.rgb,vec3(.3,.6,.1))/.135;c*=mix(1.,f,.88)*(.78+.44*nagy);c=mix(c,t.rgb*vec3(1.5,1.02,.80),.25);
 float allo=smoothstep(.62,.30,n.y)*(1.-vKa.y),lakk=allo>.02?smoothstep(.42,.78,nN(vKp.xz*.42+y*.02+61.)):0.; /* sötét sivatagi máz a falak lefolyásaiban */
 c=mix(c,c*vec3(.34,.33,.40)+vec3(.012,.008,.007),lakk*allo*.72);
 float por=max(vKa.y,smoothstep(.55,.85,n.y)*.85);vec3 h=vec3(.400,.205,.105)*(.72+.5*nN(vKp.xz*.09));float k=clamp(1.2-D*.008,0.,1.),g1=nN(vKp.xz*1.3+vKp.y*.6),ko=smoothstep(.62,.80,g1*.75+nagy*.35);
 kPor=por*.85;h=mix(h,c*.95,ko*.65);h*=1.+(g1-.5)*.34*k;c=mix(c,h,por);
 c*=mix(.30,1.,smoothstep(.25,1.,vKa.x))*vKa.z*mix(1.,.74,uEj);diffuseColor.rgb=mix(c,vec3(.62,.67,.75),uHo*.85*smoothstep(.45,.8,n.y+.2*(nagy-.5)));}`)
     .replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
 {float D=length(vViewPosition),e=.022*uLp*clamp(1.1-D*.011,0.,1.)*(1.-kPor);if(e>0.){vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float de=dot(sx,r1);vec3 g=sign(de)*(clamp(dFdx(kM)*e,-.6,.6)*r1+clamp(dFdy(kM)*e,-.6,.6)*r2);vec3 q=abs(de)*normal-g;normal=dot(q,q)>1e-12?normalize(q):normal;}}`)
     .replace("#include <lights_fragment_end>","#include <lights_fragment_end>\n reflectedLight.directSpecular*=.15;reflectedLight.indirectSpecular*=.15;");};
  m.customProgramCacheKey=()=>"homokko";return m;})());
const haj=(rng,mag)=>{const r=rng(mag),T=Float32Array.from({length:257},()=>r()*2-1);return x=>{x=((x%256)+256)%256;const i=Math.floor(x),f=x-i,u=f*f*(3-2*f);return T[i]+(T[(i+1)%256]-T[i])*u;};},S=THREE.MathUtils.smoothstep;
/* a fal metszete: [magasságarány, hátrálás a magasság arányában, hátrálás méterben, törmelék] */
const MET=[[-.05,0,-2,1],[.08,.10,0,1],[.18,.25,0,1],[.27,.40,0,.95],[.31,.445,0,.3],[.40,.455,0,0],[.50,.462,.4,0],[.60,.470,0,0],[.69,.478,.6,0],[.715,.485,2.2,0],[.725,.50,7.5,.5],[.80,.507,8.2,0],[.88,.515,8.0,0],[.955,.525,8.8,0],[.985,.535,10.5,0],[1.0,.55,17,.4],[.99,.60,62,.6]];
/* C: {G,trackLen,sampleAt,trackDist,rng,low}; f0..f1 a pálya aránya, sgn az oldal. A két vég lekerekített sziklaorr: ott a metszet a fennsík széle körül fordul körbe.
   Visszaadja: talp(s) a fal tövének távolsága az út közepétől, magas(s,t) a fal felszíne t méterre az út közepétől (null: a fal előtt, NaN: a függőleges falon vagy a tetején) */
export function kanyonFal(C,f0,f1,sgn,mag){
  const{trackLen:TL,rng}=C,L=(f1-f0)*TL,st=C.low?9:5.5,n=Math.max(12,Math.round(L/st)),V=C.low?9:14,W=n+2*V,R=MET.length,a1=haj(rng,mag),a2=haj(rng,mag+1),a3=haj(rng,mag+2),a4=haj(rng,mag+3);
  const talp=s=>39+9*a1(s/120)+5*a3(s/47+9),P=new Float32Array((W+1)*R*3),K=new Float32Array((W+1)*R*2);
  for(let k=0;k<=W;k++){const ki=k<V?V-k:k>W-V?k-W+V:0,dir=k<V?-1:1,te=ki/V*2.3,s0=Math.max(0,Math.min(n,k-V))/n*L,s=s0+dir*te*75,sm=C.sampleAt(f0*TL+s0),veg=S(Math.min(s0,L-s0),0,150),
      H=(34+30*(.5+.5*a2(s0/210))+12*Math.sign(a4(s0/330))*S(Math.abs(a4(s0/330)),.05,.16))*(.72+.28*veg),ov=talp(s0),kp=ov+.60*H+62,co=Math.cos(te),si=Math.sin(te)*dir;
    for(let j=0;j<R;j++){const[q,hh,hm,tm]=MET[j],g=1-Math.abs(a3(s/58+q*.35)),g2=1-Math.abs(a4(s/21+q*.9+40)),be=(13*g*g*g+4.2*g2*g2)*(1-.62*tm)*S(q,-.05,.3)*Math.min(1,H/40)+1.3*a1(s/9+j*3.7)*(1-tm*.4),r=kp-(ov+hh*H+hm*Math.min(1,H/45)+be),lat=sgn*(kp-r*co);
      const x=sm.pos.x+sm.side.x*lat+sm.tan.x*si*r,z=sm.pos.z+sm.side.z*lat+sm.tan.z*si*r,d=C.trackDist(x,z)[0],o=(k*R+j);P[o*3]=x;P[o*3+2]=z;P[o*3+1]=sm.pos.y-1.2+Math.min(q*H+(q>.4&&q<.99?2.2*a2(s0/80+7):0),Math.max(-2.5,(d-27)*1.3));K[o*2]=tm;K[o*2+1]=1-.62*Math.max(0,Math.min(1,be/15));}}
  const N3=new Int8Array((W+1)*R*3),a=new THREE.Vector3(),b=new THREE.Vector3(),v=(k,j,c)=>c.fromArray(P,(Math.max(0,Math.min(W,k))*R+Math.max(0,Math.min(R-1,j)))*3),c=new THREE.Vector3(),e=new THREE.Vector3();
  for(let k=0;k<=W;k++)for(let j=0;j<R;j++){a.copy(v(k+1,j,c)).sub(v(k-1,j,e));b.copy(v(k,j+1,c)).sub(v(k,j-1,e));a.cross(b).multiplyScalar(-sgn).normalize();if(a.y<0&&j>R-3)a.negate();const o=k*R+j,ao=K[o*2+1]*127;N3[o*3]=a.x*ao;N3[o*3+1]=a.y*ao;N3[o*3+2]=a.z*ao;}
  /* árnyékot nem fogad: a lapos napfényben a saját árnyéka kockásodna rajta, az árnyas oldalt a felületirány adja */
  const db=C.low?36:58;for(let k0=0;k0<W;k0+=db){const k1=Math.min(W,k0+db),o=k0*R,m=(k1-k0+1)*R,g=new THREE.BufferGeometry(),uv=new Float32Array(m*2),ix=[];for(let i=0;i<m;i++){uv[i*2]=K[(o+i)*2];uv[i*2+1]=1;}
    for(let k=0;k<k1-k0;k++)for(let j=0;j<R-1;j++){const p=k*R+j,q=p+R;if(sgn<0)ix.push(p,q,p+1,p+1,q,q+1);else ix.push(p,p+1,q,p+1,q+1,q);}
    g.setAttribute("position",new THREE.BufferAttribute(P.slice(o*3,(o+m)*3),3));g.setAttribute("normal",new THREE.BufferAttribute(N3.slice(o*3,(o+m)*3),3,true));g.setAttribute("uv",new THREE.BufferAttribute(uv,2));g.setIndex(ix);
    const h=new THREE.Mesh(g,koAnyag(15));h.name="uj-kanyonfal";h.castShadow=!C.low;h.receiveShadow=false;h.userData.noMerge=true;C.G.add(h);}
  const magas=(s,t)=>{const p=s-f0*TL;if(p<0||p>L)return t>28?NaN:null; /* a sziklaorr mellé nem kerül semmi */
    const k=V+Math.round(p/L*n),q=C.sampleAt(f0*TL+L*(k-V)/n);let e0=-1e9,y0=0;for(let j=0;j<R;j++){const o=(k*R+j)*3,e=sgn*((P[o]-q.pos.x)*q.side.x+(P[o+2]-q.pos.z)*q.side.z);if(e>=t)return j?MET[j][3]<.9?NaN:y0+(P[o+1]-y0)*(t-e0)/Math.max(.01,e-e0):null;e0=e;y0=P[o+1];}return NaN;};
  return{f0:f0-110/TL,f1:f1+110/TL,sgn,talp:s=>talp(s-f0*TL),magas};}
/* L: {x,y,z,s: méret,r: elfordulás,f: 0-3 tömb, 4 kőcsoport, 5-7 tanúhegy,ny: magassági szorzó}; cellánként egy-egy összevont háló. C: {G,rangedAdd,szunet,el,low} */
export async function kovek(C,L){
  if(!L.length)return;const F=await fakBe("s_ko");if(!C.el())return;const cel=new Map();
  for(const t of L){const o=t.f<4?0:t.f===4?1:2,m=[520,300,1400][o],k=o+"|"+Math.floor(t.x/m)+"|"+Math.floor(t.z/m);let l=cel.get(k);if(!l)cel.set(k,l=[]);l.push(t);}
  let i=0;for(const[k,l]of cel){if(!(++i%8)){await C.szunet();if(!C.el())return;}
    let nv=0,ni=0;for(const t of l){nv+=F[t.f].attributes.position.count;ni+=F[t.f].index.count;}
    const P=new Float32Array(nv*3),N=new Int8Array(nv*3),U=new Float32Array(nv*2),X=new(nv>65535?Uint32Array:Uint16Array)(ni);let a=0,b=0;
    for(const t of l){const g=F[t.f],p=g.attributes.position.array,n=g.attributes.normal.array,u=g.attributes.uv.array,x=g.index.array,c=Math.cos(t.r),s=Math.sin(t.r),ny=t.ny||1,m=p.length/3,fe=.84+.32*(Math.abs(Math.sin(t.x*3.1+t.z*1.7)*91.7)%1);
      for(let j=0;j<m;j++){const q=(a+j)*3,w=j*3;P[q]=t.x+(p[w]*c+p[w+2]*s)*t.s;P[q+1]=t.y+p[w+1]*t.s*ny;P[q+2]=t.z+(p[w+2]*c-p[w]*s)*t.s;N[q]=(n[w]*c+n[w+2]*s)*127;N[q+1]=n[w+1]*127;N[q+2]=(n[w+2]*c-n[w]*s)*127;U[(a+j)*2]=u[j*2];U[(a+j)*2+1]=fe;}
      for(let j=0;j<x.length;j++)X[b+j]=x[j]+a;a+=m;b+=x.length;}
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(P,3));g.setAttribute("normal",new THREE.BufferAttribute(N,3,true));g.setAttribute("uv",new THREE.BufferAttribute(U,2));g.setIndex(new THREE.BufferAttribute(X,1));
    const o=k[0],h=new THREE.Mesh(g,koAnyag(o==="2"?30:7));h.name=["uj-sziklak","uj-kocsoport","uj-tanuhegy"][o];h.receiveShadow=false;h.castShadow=o==="0"&&!C.low;h.userData.noMerge=true;C.rangedAdd(h,o==="1"?(C.low?240:420):0);}}
