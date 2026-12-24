/* Helvetia: gleccservizű tavak, a Staubbach-vízesés permettel, és a lapátkerekes gőzhajók hullámai */
import * as THREE from "three";
import {TAVAK,HS} from "./helvetia-palya.js";
import {U,LEG,LEGF,LEGU,tart,sm} from "./garda-kozos.js";
import {paraM} from "./garda-disz.js";
import {DU} from "./dolomiti-kozos.js";
/* előjeles távolság a partvonaltól: a tóban pozitív */
const benne=(P,x,z)=>{let b=false,d=1e18;for(let i=0,j=P.length-1;i<P.length;j=i++){const[ax,az]=P[j],[bx,bz]=P[i],ex=bx-ax,ez=bz-az,t=Math.max(0,Math.min(1,((x-ax)*ex+(z-az)*ez)/(ex*ex+ez*ez||1))),q=(x-ax-ex*t)**2+(z-az-ez*t)**2;if(q<d)d=q;if((az>z)!==(bz>z)&&x<ex*(z-az)/ez+ax)b=!b;}return(b?1:-1)*Math.sqrt(d);};
const TO=Object.entries(TAVAK).map(([n,t])=>{const xs=t.p.map(q=>q[0]),zs=t.p.map(q=>q[1]);return{n,y:t.y,p:t.p,x0:Math.min(...xs)-80,x1:Math.max(...xs)+80,z0:Math.min(...zs)-80,z1:Math.max(...zs)+80};});
/* a legközelebbi tó: [távolság a parttól befelé, vízszint]; messze: [-999,0] */
export const tav=(x,z)=>{let b=-999,y=0;for(const t of TO)if(x>t.x0&&x<t.x1&&z>t.z0&&z<t.z1){const d=benne(t.p,x,z);if(d>b){b=d;y=t.y;}}return[b,y];};
let _v=null;
const vizAnyag=hu=>{if(_v){_v.userData.tHu.value=hu;return _v;}const m=_v=tart(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.1,metalness:0,envMapIntensity:.42}));m.userData.tHu={value:hu};
  m.onBeforeCompile=s=>{s.uniforms.tHu=m.userData.tHu;Object.assign(s.uniforms,LEGU,DU);
    s.vertexShader="attribute vec2 aT;varying vec2 vT;varying vec3 vWP;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vT=aT;vWP=(modelMatrix*vec4(position,1.)).xyz;");
    s.fragmentShader="uniform sampler2D tHu;uniform float uEj,uAlk;varying vec2 vT;\n"+LEGF+s.fragmentShader.replace("#include <fog_fragment>",LEG)
      /* part mellett világos türkiz, kijjebb smaragd, a mélyben kékeszöld; alkonyatkor sötét, az eget tükrözi */
      .replace("#include <color_fragment>",`{float k=1.-exp(-max(vT.x,0.)/55.),k2=1.-exp(-max(vT.x,0.)/420.),fo=zz(vWP.xz*.006+uT*.004)*.6+zz(vWP.xz*.021)*.4;
 vec3 c=mix(vec3(.050,.330,.275),mix(vec3(.006,.185,.165),vec3(.006,.140,.175),vT.y),k);c=mix(c,vec3(.004,.070,.098),k2*mix(.55,.85,vT.y));c*=.86+.28*fo;
 c=mix(c,vec3(.030,.050,.075),uAlk*.80);c=mix(c,vec3(.006,.02,.035),uEj);diffuseColor.rgb=mix(c,vec3(.038,.075,.082),uEgK*.9);}`)
      .replace("#include <roughnessmap_fragment>","float vd=length(vViewPosition);float roughnessFactor=mix(.09,.32,smoothstep(60.,1500.,vd));")
      .replace("#include <normal_fragment_maps>","{vec2 q=vWP.xz;vec3 a=texture2D(tHu,q*.055+uT*vec2(.010,.016)).xyz*2.-1.,b=texture2D(tHu,q.yx*.017-uT*vec2(.006,.004)).xyz*2.-1.,c=texture2D(tHu,q*.0031+uT*.0012).xyz*2.-1.;float e=1./(1.+vd*.012);vec2 n=a.xy*.12*e+b.xy*.09*(.25+.75*e)+c.xy*.045;normal=normalize(mat3(viewMatrix)*normalize(vec3(n.x,1.,n.y)));}")
      .replace("#include <emissivemap_fragment>","totalEmissiveRadiance+=diffuseColor.rgb*mix(.30,.08,max(uEj,uAlk));");};
  m.customProgramCacheKey=()=>"helvto";return m;};
export function tavak(C){
  const m=vizAnyag(C.hullam),c=C.low?48:32;let db=0;
  for(const t of TO){const w=Math.ceil((t.x1-t.x0)/c),h=Math.ceil((t.z1-t.z0)/c),p=[],a=[],ix=[],id=new Int32Array((w+1)*(h+1)).fill(-1),D=new Float32Array((w+1)*(h+1));
    for(let j=0;j<=h;j++)for(let i=0;i<=w;i++)D[j*(w+1)+i]=benne(t.p,t.x0+i*c,t.z0+j*c);
    const v=(i,j)=>{const q=j*(w+1)+i;if(id[q]<0){id[q]=p.length/3;p.push(t.x0+i*c,t.y,t.z0+j*c);a.push(D[q],t.n==="luzern"?1:0);}return id[q];};
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){const q=j*(w+1)+i;if(Math.max(D[q],D[q+1],D[q+w+1],D[q+w+2])<-c*.9)continue;const A=v(i,j),B=v(i+1,j),E=v(i,j+1),F=v(i+1,j+1);ix.push(A,E,B,B,E,F);}
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("aT",new THREE.Float32BufferAttribute(a,2));g.setAttribute("normal",new THREE.Float32BufferAttribute(p.map((_,i)=>i%3===1?1:0),3));g.setIndex(ix);
    const o=new THREE.Mesh(g,m);o.name="water";o.receiveShadow=!C.low;o.userData.noMerge=true;C.G.add(o);db+=ix.length/3;}
  C.stats.dolomiti.tavak=db;
}
/* ---------- Staubbach: a hegytömb homlokfalán leváló, lefelé fátyolossá szélesedő vízesés ---------- */
let _f=null;
const fatyol=()=>_f||(_f=tart(new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uT:U.uIdo,uEj:U.uEj,uKod:U.uKod},vertexShader:"attribute float aH;varying vec2 q;varying float vH;varying float vD;void main(){q=uv;vH=aH;vec4 m=modelViewMatrix*vec4(position,1.);vD=-m.z;gl_Position=projectionMatrix*m;}",
  fragmentShader:`uniform float uT,uEj,uKod;varying vec2 q;varying float vH,vD;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float x=q.x*2.-1.,le=1.-q.y,t=mod(uT,900.);x+=(n(vec2(q.y*7.+t*.35,3.))-.5)*.5*le;float y=vH*.060+t*(1.15+.25*n(vec2(q.x*5.,1.)));
 float a=n(vec2(x*7.,y))*.50+n(vec2(x*17.,y*2.3+4.))*.32+n(vec2(x*41.,y*5.1))*.18,cs=n(vec2(x*3.2+5.,y*.42)),mag=exp(-x*x*mix(5.5,2.4,le)),su=mix(.95,.62,le);
 a=smoothstep(.30,.78,a*.62+cs*.45)*mag;float ko=mag*le*le*.42*(.5+n(vec2(x*2.+t*.1,q.y*4.+t*.22)));float o=clamp(a*su+ko,0.,1.)*smoothstep(1.,.985,q.y)*smoothstep(0.,.05,q.y)*(1.-smoothstep(.7,1.,abs(x)));
 vec3 c=mix(vec3(.66,.75,.80),vec3(1.05,1.07,1.08),a);c=mix(c,vec3(.50,.55,.58),uKod*.6)*mix(1.,.14,uEj);c=mix(c,vec3(.72,.80,.88)*mix(1.,.14,uEj),1.-exp(-vD*.00035));gl_FragColor=vec4(c,o);}`})));
export function staubbach(C,T){
  const m0=C.sampleAt(HS.staubbach),x0=m0.pos.x;let me=null;C.G.traverse(o=>{if(o.name==="hegy-hv_falj")me=o;});if(!me)throw new Error("Staubbach: hiányzik a hv_falj hegytömb");
  /* a homlokfal (dél felé) legkijjebb álló pontja magasságsávonként */
  const p=me.geometry.attributes.position,B=6,z=new Map();for(let i=0;i<p.count;i++){if(Math.abs(p.getX(i)+me.position.x-x0)>17)continue;const k=Math.floor(p.getY(i)/B),q=p.getZ(i)+me.position.z;if(q>(z.get(k)??-1e9))z.set(k,q);}
  const ks=[...z.keys()].sort((a,b)=>b-a);/* a perem: ahol a lejtős tető függőleges falba vált */let i0=ks.findIndex((k,i)=>i+4<ks.length&&z.get(k)>me.position.z+40&&z.get(ks[i+4])-z.get(k)<13);if(i0<0)i0=0;const top=(ks[i0]+.6)*B,pos=[],uv=[],aH=[],ix=[];let zf=z.get(ks[i0]);let y=top,l=[];
  for(let k=ks[i0];k>=ks[ks.length-1];k--){const q=z.get(k)??zf;zf=Math.max(zf+.30,q+2.2);const yy=k*B;/* a törmeléklejtő tetején ér véget: ahol a fal kifut laposba */if(yy<top*.36&&q-l[l.length-1][1]>7){break;}l.push([yy,zf]);if(yy<T.fold(x0,zf)-1)break;}
  /* szabadon hulló víz: a párkányok fölött már följebbről ível ki, nem lépcsőzik */for(let i=l.length-2;i>=0;i--)l[i][1]=Math.max(l[i][1],l[i+1][1]-(l[i][0]-l[i+1][0])*.42);
  zf=l[l.length-1][1];const alj=Math.max(l[l.length-1][0]-2,T.fold(x0,zf)-.5),n=l.length-1;l.forEach(([yy,zz],i)=>{const t=i/n,w=3.2+10*Math.pow(t,1.3);for(let s=0;s<3;s++)for(const e of[-1,0,1]){pos.push(x0+e*w*(1+s*.16)+s*1.3,Math.max(yy,alj),zz+s*2.2*t+(e?-1.2:0));uv.push(e*.5+.5+s*.0,1-t);aH.push(yy+s*37);}});
  for(let i=0;i<n;i++)for(let s=0;s<3;s++)for(let e=0;e<2;e++){const q=i*9+s*3+e;ix.push(q,q+9,q+1,q+1,q+9,q+10);}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));g.setAttribute("aH",new THREE.Float32BufferAttribute(aH,1));g.setIndex(ix);
  const o=new THREE.Mesh(g,fatyol());o.name="helvetia-vizeses-uj-";o.renderOrder=4;o.userData.noMerge=true;C.G.add(o);
  /* permet: a fal tövében sűrű, az út fölött lengő fátyol */
  const pp=[],pf=[],r=C.rng(0x57ab);for(let k=0;k<(C.low?70:190);k++){const t=Math.pow(r(),1.5),zz=zf+t*(m0.pos.z+4-zf),x=x0+(r()-.5)*(26+t*70);pp.push(x,Math.max(T.fold(x,zz),alj-6)+r()*(16-10*t),zz);pf.push(r());}
  const g2=new THREE.BufferGeometry();g2.setAttribute("position",new THREE.Float32BufferAttribute(pp,3));g2.setAttribute("aF",new THREE.Float32BufferAttribute(pf,1));const q=new THREE.Points(g2,paraM);q.name="helvetia-permet-uj-";q.renderOrder=6;q.userData.noMerge=true;C.G.add(q);g2.computeBoundingSphere();g2.boundingSphere.radius+=30;
  T.foglalt.push({x:x0,z:zf,r:22});C.stats.dolomiti.vizeses=[Math.round(top-alj),Math.round(m0.pos.z-zf)];
}
/* ---------- Gőzhajó: lassú oda-vissza járat, mögötte szétnyíló hullám ---------- */
let _h=null;const hullamAnyag=()=>_h||(_h=tart(new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:U.uIdo,uEj:U.uEj,uAlk:DU.uAlk},vertexShader:"varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader:`uniform float uT,uEj,uAlk;varying vec2 q;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float x=abs(q.x*2.-1.),y=q.y,t=mod(uT,900.),e=.08+.80*y,sz=exp(-pow((x-e)/(.035+.05*y),2.)),ko=smoothstep(.13,.02,x)*exp(-y*2.6),z=n(vec2(q.x*46.,y*70.-t*1.6))*.6+n(vec2(q.x*110.,y*160.-t*2.4))*.4;float a=(sz*.75*(1.-y)+ko)*smoothstep(.28,.72,z)+exp(-y*4.)*smoothstep(.22,.05,x)*.25;gl_FragColor=vec4(vec3(.90,.96,.95)*mix(1.,.30,max(uEj,uAlk*.7)),a*.85*smoothstep(1.,.75,y));}`})));
export function gozosok(C,utak){
  if(!C.hasModel("h_gozos"))return;const g=new THREE.PlaneGeometry(46,150);g.rotateX(-Math.PI/2);g.translate(0,.12,-75-8);{const u=g.attributes.uv,p=g.attributes.position;for(let i=0;i<u.count;i++)u.setY(i,(-p.getZ(i)-8)/150);}
  utak.forEach(([x0,z0,x1,z1,y,v,f0],i)=>{const G=new THREE.Group();G.name="helvetia-gozos-uj-";G.userData.noMerge=true;const m=C.modelMesh("h_gozos",[{x:0,y:0,z:0,rot:0}],{shadow:!C.low});G.add(m);const w=new THREE.Mesh(g,hullamAnyag());w.renderOrder=3;w.userData.noMerge=true;G.add(w);C.G.add(G);
    const L=Math.hypot(x1-x0,z1-z0),R=60;C.anims.push(t=>{/* egyenes, a végén széles forduló */const T_=2*L+2*Math.PI*R,s=((t*v+f0*T_)%T_+T_)%T_,ux=(x1-x0)/L,uz=(z1-z0)/L,px=-uz,pz=ux;let a,b,k;if(s<L){a=s;b=0;k=0;}else if(s<L+Math.PI*R){k=(s-L)/R;a=L+Math.sin(k)*R;b=R-Math.cos(k)*R;}else if(s<2*L+Math.PI*R){a=2*L+Math.PI*R-s;b=2*R;k=Math.PI;}else{k=Math.PI+(s-2*L-Math.PI*R)/R;a=Math.sin(k)*R;b=R-Math.cos(k)*R;}
      G.position.set(x0+ux*a+px*b,y+Math.sin(t*.7+i)*.04,z0+uz*a+pz*b);const dx=ux*Math.cos(k)+px*Math.sin(k),dz=uz*Math.cos(k)+pz*Math.sin(k);G.rotation.set(0,Math.atan2(dx,dz),Math.sin(t*.5+i)*.006);});});
}

/* ---------- Vízfüggöny és permet más pályák vízeséséhez: l = [[y, kinyúlás x felé], ...] fentről lefelé, f0/f1: fél szélesség fent és lent ---------- */
export function vizFuggony(l,f0,f1){
  const n=l.length-1,pos=[],uv=[],aH=[],ix=[];l.forEach(([y,x],i)=>{const t=i/n,w=f0+(f1-f0)*Math.pow(t,1.3);for(let s=0;s<3;s++)for(const e of[-1,0,1]){pos.push(x+s*.5*t-(e?.5:0),y,e*w*(1+s*.16)+s*.4);uv.push(e*.5+.5,1-t);aH.push(y*2.2+s*37);}});
  for(let i=0;i<n;i++)for(let s=0;s<3;s++)for(let e=0;e<2;e++){const q=i*9+s*3+e;ix.push(q,q+9,q+1,q+1,q+9,q+10);}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));g.setAttribute("aH",new THREE.Float32BufferAttribute(aH,1));g.setIndex(ix);
  const o=new THREE.Mesh(g,fatyol());o.name="vizeses-uj-";o.renderOrder=4;o.userData.noMerge=true;return o;}
export function permet(C,{x,y,sz,ki,h,db}){
  const pp=[],pf=[],r=C.rng(0x57ac);for(let k=0;k<db;k++){const t=Math.pow(r(),1.5);pp.push(x+t*ki,y+r()*h*(1-.6*t),(r()-.5)*sz*(1+t));pf.push(r());}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pp,3));g.setAttribute("aF",new THREE.Float32BufferAttribute(pf,1));const q=new THREE.Points(g,paraM);q.name="permet-uj-";q.renderOrder=6;q.userData.noMerge=true;g.computeBoundingSphere();g.boundingSphere.radius+=30;return q;}
