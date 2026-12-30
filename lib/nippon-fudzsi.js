/* Nippon: a Fudzsi — szabályos, felfelé meredekedő kúp lapos kráterperemmel, a vízmosásokban lefutó hónyelvekkel, lilásbarna salakoldalakkal, lábánál párával.
   Saját, sugárirányú hálója van; a magasságrács a kúp alatt lapos (scripts/props/nippon_terep.py ugyanezt az alapívet használja). */
import * as THREE from "three";
import {FUDZSI} from "./nippon-palya.js";
import {tart,sm,LEG,LEGF,LEGU} from "./garda-kozos.js";
import {DU} from "./dolomiti-kozos.js";
const R0=170,Rk=2200,TALP=232,g=r=>Math.exp(-(r-R0)/Rk),c0=g(3500);
export const kup=r=>TALP+Math.max(0,1350*(g(Math.max(r,R0))-c0)/(1-c0));
/* körben záródó zaj: n osztás a teljes kerületen */
const h1=(i,k)=>{const h=Math.sin(i*127.1+k*311.7)*43758.5453;return h-Math.floor(h);};
const kz=(a,n,k)=>{const q=((a/6.283185+1)%1)*n,i=Math.floor(q),f=q-i,u=f*f*(3-2*f);return h1(i%n,k)*(1-u)+h1((i+1)%n,k)*u;};
let _m=null;
const anyag=()=>{if(_m)return _m;const m=_m=tart(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.92,metalness:0,envMapIntensity:.55}));
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,LEGU,DU,{uFk:{value:new THREE.Vector2(...FUDZSI)}});
    s.vertexShader="attribute float aG;varying float vG;varying vec3 vWP,vWN;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vG=aG;vWP=(modelMatrix*vec4(position,1.)).xyz;vWN=normal;");
    s.fragmentShader="varying float vG;varying vec3 vWN;uniform vec2 uFk;uniform float uAlk,uEj;vec3 gP;float gH;\n"+LEGF+`float cs(float a,float r,float k,float q){return zz(vec2(a*k,r*q+k));}
`+s.fragmentShader.replace("#include <color_fragment>",`{vec2 d=vWP.xz-uFk;float r=length(d),a=atan(d.y,d.x),y=vWP.y,a1=a+.05*(zz(vec2(a*7.,r*.0016))-.5);
 float b1=cs(a1,r,38.,.0010),b2=cs(a1,r,96.,.0021),b3=cs(a1,r,230.,.0048),b4=cs(a1,r,520.,.011),sv=b1*.30+b2*.32+b3*.24+b4*.14,e=.004;
 float sd=(cs(a1+e,r,96.,.0021)-b2)*.8+(cs(a1+e*.4,r,230.,.0048)-b3)*.7;vec3 ol=normalize(vec3(-d.y,0.,d.x));gP=-ol*sd*.95*smoothstep(150.,420.,r);
 /* hó: a csúcson összefüggő, lejjebb a vízmosásokban lefutó, elvékonyodó nyelvek */
 float hs=(y-900.-80.*(cs(a,r,5.,.0004)-.5)*2.)/390.,ho=smoothstep(-.10,.20,hs+(vG-.5)*.80+(sv-.5)*2.1);ho=max(ho,smoothstep(1110.,1300.,y+120.*(b2-.5)));ho*=1.-.50*smoothstep(.64,.76,b3)*smoothstep(.95,.1,hs);
 /* salak: lilásbarna, sugárirányú sávokkal; lent ritkás erdő */
 vec3 ro=mix(vec3(.046,.044,.098),vec3(.140,.104,.172),sv*1.15-.08);ro=mix(ro,vec3(.27,.185,.19),.36*smoothstep(.55,.8,b1)*smoothstep(400.,800.,y));ro*=.86+.28*b4;
 float er=smoothstep(640.,430.,y+150.*(b2-.5)+110.*(zz(vWP.xz*.008)-.5));ro=mix(ro,vec3(.055,.072,.058)*(.65+.7*zz(vWP.xz*.021)),er);
 gH=ho;diffuseColor.rgb=mix(ro,1.22*mix(vec3(.66,.76,.96),vec3(.95,.96,1.),clamp(sv*1.4,0.,1.)),ho);}`)
      .replace("#include <roughnessmap_fragment>","float roughnessFactor=mix(.96,.70,gH);")
      .replace("#include <normal_fragment_maps>","normal=normalize(normal+mat3(viewMatrix)*gP*faceDirection);")
      .replace("#include <fog_fragment>",`vec3 tisz=gl_FragColor.rgb;{float pa=exp(-max(0.,vWP.y-250.)/210.);gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor*mix(vec3(.90,.84,1.02),vec3(1.),uEj),(.04+.60*pa)*mix(1.,.75,uEj));}
`+LEG+"\n gl_FragColor.rgb=mix(gl_FragColor.rgb,tisz,.58*smoothstep(420.,800.,vWP.y)*(1.-uEj)*(1.-uKod)+.16*(1.-uEj)*(1.-uKod));");};
  m.customProgramCacheKey=()=>"nipfudzsi";return m;};
export function fudzsi(C,T){
  const na=C.mobil?220:C.low?320:720,nr=C.mobil?44:C.low?60:120,w=na+1,p=new Float32Array(w*(nr+1)*3),n=new Float32Array(p.length),G=new Float32Array(w*(nr+1)),ix=[],RR=[];
  for(let j=0;j<=nr;j++){const t=j/nr;RR.push(j<6?[1,70,115,142,160,170][j]:172+(3060-172)*Math.pow((j-5)/(nr-5),1.45));}
  /* vízmosás mélysége: 0 a gerincen, 1 az árok fenekén */
  const arok=(a,r)=>{const f=(n,k)=>1-Math.abs(kz(a+.03*(kz(a,11,7)-.5)*sm(200,1500,r),n,k)*2-1);return f(46,1)*.5+f(110,2)*.32+f(230,3)*.18;};
  const mag=(a,r)=>{let y=kup(r);const v=arok(a,r);y-=(v-.45)*(sm(R0,700,r)*46+sm(R0,260,r)*10)*(1-.65*sm(1300,2700,r));y+=(kz(a,9,4)-.5)*34*Math.exp(-(((r-R0)/120)**2));if(r<R0)y-=78*sm(R0,85,r);
    if(r>2620){const x=FUDZSI[0]+Math.cos(a)*r,z=FUDZSI[1]+Math.sin(a)*r,k=sm(2620,3040,r);y=y*(1-k)+(T.racs(x,z)-14)*k;}return y;};
  for(let j=0;j<=nr;j++)for(let i=0;i<=na;i++){const q=j*w+i,a=-Math.PI+i/na*6.283185,r=RR[j],e=Math.max(4,r*.0045),x=Math.cos(a),z=Math.sin(a),dr=(mag(a,r+e)-mag(a,Math.max(1,r-e)))/(r+e-Math.max(1,r-e)),da=(mag(a+e/r,r)-mag(a-e/r,r))/(2*e),nx=-dr*x+da*z,nz=-dr*z-da*x,l=Math.hypot(nx,1,nz);
    p.set([FUDZSI[0]+x*r,mag(a,r),FUDZSI[1]+z*r],q*3);n.set([nx/l,1/l,nz/l],q*3);G[q]=arok(a,r);if(i<na&&j<nr)ix.push(q,q+1,q+w,q+1,q+w+1,q+w);}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(p,3));g.setAttribute("normal",new THREE.BufferAttribute(n,3));g.setAttribute("aG",new THREE.BufferAttribute(G,1));g.setIndex(ix);
  const m=new THREE.Mesh(g,anyag());m.name="nippon-fudzsi";m.userData.noMerge=true;C.G.add(m);C.stats.dolomiti.fudzsi=ix.length/3;
}
