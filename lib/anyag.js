/* A belső nézet anyagai és építőelemei: domborzatos bőr, karbon, szövet, fülkefény, esőcseppek.
   Minden uv méterben értendő, a textúrák ismétlése ebből számol. */
import * as THREE from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {EG} from "./feny.js";

export const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export const rng=s=>()=>((s=(s*16807)%2147483647)-1)/2147483646;
export function canvas(w,h,draw,repeat){
  const c=document.createElement("canvas");c.width=w;c.height=h;draw(c.getContext("2d"),w,h);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
  if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1/repeat,1/repeat);}return t;}
/* Magasságtérképből normáltérkép; f(x,y) 0..1, a széleken folytonos */
function domb(n,ero,csempe,f){
  const h=new Float32Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++)h[y*n+x]=f(x/n,y/n);
  const t=canvas(n,n,x=>{const im=x.createImageData(n,n),d=im.data;
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=(h[j*n+(i+1)%n]-h[j*n+(i+n-1)%n])*ero,b=(h[((j+1)%n)*n+i]-h[((j+n-1)%n)*n+i])*ero,l=1/Math.hypot(a,b,1),k=(j*n+i)*4;
      d[k]=127.5-a*l*127.5;d[k+1]=127.5+b*l*127.5;d[k+2]=127.5+l*127.5;d[k+3]=255;}x.putImageData(im,0,0);},csempe);
  t.colorSpace=THREE.NoColorSpace;return t;}
function sejt(n,mag){ // sejtes bőrbarázda: távolság a két legközelebbi pont között
  const r=rng(mag),p=[];for(let i=0;i<n*n;i++)p.push([r(),r()]);
  return(x,y)=>{const X=Math.floor(x*n),Y=Math.floor(y*n);let a=9,b=9;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const q=p[((Y+j+n)%n)*n+(X+i+n)%n],d=Math.hypot(X+i+q[0]-x*n,Y+j+q[1]-y*n);if(d<a){b=a;a=d;}else if(d<b)b=d;}return Math.min(1,(b-a)*2.6);};}

let T=null;
export function texturak(kicsi){
  if(T)return T;const N=kicsi?128:256;
  const s1=sejt(kicsi?14:26,71),s2=sejt(9,13);
  const szal=(x,y)=>{const n=4,i=Math.floor(x*n),j=Math.floor(y*n),o=((i+j)%4)<2,u=(o?y:x)*n%1;return[o,u];}; // 2/2 sávolykötés
  T={
    bor:domb(N,2.4,.052,(x,y)=>s1(x,y)*.8+s2(x,y)*.2),
    puha:domb(N,1.3,.030,(x,y)=>s1(x,y)),
    kot:domb(64,1.5,.0068,(x,y)=>{const u=x*4%1,v=(y*4+Math.abs(u-.5)*1.1)%1;return Math.sin(Math.PI*u)*.6+Math.sin(Math.PI*v)*.6;}),
    karbonN:domb(128,2.2,.014,(x,y)=>{const[o,u]=szal(x,y);return Math.pow(Math.sin(Math.PI*Math.min(.999,u)),.5)*.8+(o?.06:0);}),
    karbon:canvas(128,128,(x,w)=>{const im=x.createImageData(w,w);for(let j=0;j<w;j++)for(let i=0;i<w;i++){const[o,u]=szal(i/w,j/w),f=(o?i:j)%3===0?.86:1,g=(o?58:34)*(.62+.38*Math.sin(Math.PI*u))*f,k=(j*w+i)*4;im.data[k]=g;im.data[k+1]=g*1.02;im.data[k+2]=g*1.07;im.data[k+3]=255;}x.putImageData(im,0,0);},.014),
    racs:canvas(64,64,(x,w)=>{x.fillStyle="#34373d";x.fillRect(0,0,w,w);x.fillStyle="#020202";for(const[a,b]of[[16,16],[48,48]]){x.beginPath();x.arc(a,b,12,0,7);x.fill();}},.0125),
    gumi:canvas(1024,256,(x,w,h)=>{const r=rng(5);x.fillStyle="#191919";x.fillRect(0,0,w,h);
      for(let i=0;i<5200;i++){const v=r();x.fillStyle=v<.55?"rgba(0,0,0,.28)":"rgba(150,146,138,.10)";x.fillRect(r()*w,h*.2+r()*h*.6,3+r()*22,1);}
      for(let i=0;i<340;i++){x.fillStyle="rgba(120,114,104,.22)";x.beginPath();x.ellipse(r()*w,h*.22+r()*h*.56,2+r()*5,1+r()*2,0,0,7);x.fill();}
      x.fillStyle="rgba(255,255,255,.05)";x.fillRect(0,h*.19,w,2);x.fillRect(0,h*.81,w,2);})};
  T.gumi.wrapS=THREE.RepeatWrapping;
  return T;}

/* Fülkefény: az ég színe a szélvédő felől, a talaj visszavert fénye, a nap iránya. Az esőcseppek is itt készülnek. */
export const FU={uElore:{value:V(0,0,-1)},uSzem:{value:V(0,0,0)},uKi:{value:.3},uNap:{value:.3},uMely:{value:1},uZart:{value:0},uEso:{value:0},uMusz:{value:new THREE.Color(0,0,0)}};
const FENY_V="varying vec3 vBn,vBp,vBo,vBon;\n",
FENY_F=`varying vec3 vBn,vBp,vBo,vBon;uniform vec3 uElore,uSzem,uEgAlja,uEgTeteje,uNapIrany,uNapSzin,uMusz;uniform float uKi,uNap,uMely,uEso,uZart;float gCsepp=0.;
float bh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float csepp(vec2 p){float h=0.;for(int k=0;k<2;k++){vec2 q=p*(k==0?90.:210.)+float(k)*7.3,i=floor(q),f=fract(q)-.5;float a=bh(i),b=bh(i+9.1),r=(.10+.30*b*b)*step(.42,a);vec2 o=(vec2(bh(i+3.7),bh(i+5.3))-.5)*.36;float d=length((f-o)*vec2(1.,.86));if(r>0.)h=max(h,sqrt(max(0.,1.-d*d/(r*r)))*r/(k==0?90.:210.));}return h;}
`;
export function fulke(m,o={}){
  const regi=m.onBeforeCompile;m.defines={...(m.defines||{}),FULKE:1};
  m.onBeforeCompile=(sh,r)=>{regi&&regi.call(m,sh,r);
    Object.assign(sh.uniforms,FU,{uEgAlja:EG.uEgAlja,uEgTeteje:EG.uEgTeteje,uNapIrany:EG.uNapIrany,uNapSzin:EG.uNapSzin});
    sh.vertexShader=FENY_V+sh.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vBo=position;vBon=normal;vBp=(modelMatrix*vec4(position,1.)).xyz;vBn=normalize(mat3(modelMatrix)*normal);");
    let f=FENY_F+sh.fragmentShader;
    if(o.eso)f=f.replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
 if(uEso>.01){vec3 a=abs(vBon);vec2 p=a.y>a.x&&a.y>a.z?vBo.xz:a.x>a.z?vBo.zy:vBo.xy;float h=csepp(p)*uEso;gCsepp=smoothstep(0.,.0004,h);
  vec3 q1=dFdx(-vViewPosition),q2=dFdy(-vViewPosition),r1=cross(q2,normal),r2=cross(normal,q1);float hx=dFdx(h)*1.4,hy=dFdy(h)*1.4,dt=dot(q1,r1);
  normal=normalize(abs(dt)*normal-sign(dt)*(hx*r1+hy*r2)+1e-9);}`)
      .replace("#include <lights_physical_fragment>","roughnessFactor=mix(roughnessFactor*(1.-.35*uEso),.06,gCsepp);\n#include <lights_physical_fragment>");
    sh.fragmentShader=f.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
 {vec3 n=normalize(vBn);if(!gl_FrontFacing)n=-n;vec3 hn=normalize(n+inverseTransformDirection(normal,viewMatrix)*.9);vec3 d=vBp-uSzem;
  float mely=mix(1.,smoothstep(-1.02,-.30,d.y)*.86+.14,uMely),elol=max(0.,dot(hn,normalize(uElore*.75+vec3(0.,.8,0.)))),fel=.5+.5*hn.y;
  float su=1.;if(uZart>.5){ // zárt autó: a nap csak az üvegen át süt be, az oszlopok árnyékot vetnek
   vec3 jb=normalize(cross(uElore,vec3(0.,1.,0.)));vec3 q=vec3(dot(d,jb),d.y,dot(d,uElore)),s=vec3(dot(uNapIrany,jb),uNapIrany.y,dot(uNapIrany,uElore));
   float t=(.92-q.z)/max(.02,s.z);vec2 h=q.xy+s.xy*t;float el=s.z>.02?smoothstep(.76,.70,abs(h.x))*smoothstep(.27,.22,h.y)*smoothstep(-.40,-.33,h.y):0.;
   float ou=abs(s.x)>.05?(sign(s.x)*.85-q.x)/s.x:9.;vec2 o=q.zy+s.zy*ou;float ol=smoothstep(.70,.62,o.x)*smoothstep(-.34,-.28,o.y)*smoothstep(.24,.18,o.y);su=max(el,ol*step(.05,abs(s.x)))*2.6;}
  vec3 ea=mix(uEgAlja,vec3(dot(uEgAlja,vec3(.3,.5,.2))),.6),et=mix(uEgTeteje,vec3(dot(uEgTeteje,vec3(.3,.5,.2))),.7);
  vec3 L=mix(ea*.30,ea*.55+et*.35,fel)*(.30+.95*elol)+uNapSzin*uNap*su*pow(max(0.,dot(hn,uNapIrany)),1.2)
   +uMusz*max(0.,dot(hn,normalize(uSzem+uElore*.62+vec3(0.,-.33,0.)-vBp)))*.05/(.03+dot(vBp-uSzem-uElore*.62+vec3(0.,.33,0.),vBp-uSzem-uElore*.62+vec3(0.,.33,0.)));
  totalEmissiveRadiance+=diffuseColor.rgb*L*uKi*mely*${(o.ero??1).toFixed(2)}+gCsepp*uEgAlja*.10*uKi;}`);};
  m.customProgramCacheKey=()=>"fulke"+(o.eso?1:0)+(o.ero??1);return m;}

export function anyagok({accent,body,livery,zart,kicsi}){
  const t=texturak(kicsi),e=zart?.42:.8,S=(p,o)=>fulke(new THREE.MeshStandardMaterial(p),o),P=(p,o)=>fulke(new THREE.MeshPhysicalMaterial(p),o),D=THREE.DoubleSide,n=k=>new THREE.Vector2(k,k);
  return{
    karbon:P({map:t.karbon,normalMap:t.karbonN,normalScale:n(.5),roughness:.42,metalness:.05,clearcoat:.7,clearcoatRoughness:.12,envMapIntensity:e,side:D},{eso:1,ero:1.6}),
    karbonM:S({map:t.karbon,normalMap:t.karbonN,normalScale:n(.7),roughness:.55,envMapIntensity:e*.8,side:D},{eso:1,ero:1.6}),
    bor:S({color:0x232529,normalMap:t.bor,normalScale:n(.85),roughness:.56,envMapIntensity:e*.8,side:D},{ero:2.1}),
    puha:S({color:0x2e3036,normalMap:t.puha,normalScale:n(.7),roughness:.82,envMapIntensity:e*.55,side:D},{ero:1.9}),
    velur:S({color:0x2a2c31,normalMap:t.kot,normalScale:n(.35),roughness:.97,envMapIntensity:e*.35,side:D},{ero:1.8}),
    racs:S({map:t.racs,roughness:.7,envMapIntensity:e*.5},{ero:1.9}),
    muanyag:S({color:0x17181c,roughness:.48,envMapIntensity:e*.8},{eso:1,ero:1.7}),
    fekete:S({color:0x060607,roughness:.75,envMapIntensity:e*.4},{ero:1.3}),
    fem:S({color:0x92969d,roughness:.30,metalness:.95,envMapIntensity:e*1.5},{ero:.55}),
    femS:S({color:0x3c4046,roughness:.36,metalness:.85,envMapIntensity:e*1.4},{ero:.8}),
    trim:S({color:accent,roughness:.62,envMapIntensity:e*.6},{ero:1.2}),
    feher:S({color:0xe9e9ea,roughness:.6,envMapIntensity:e*.6},{ero:.95}),
    parna:S({color:new THREE.Color(accent).multiplyScalar(.55),normalMap:t.kot,normalScale:n(.6),roughness:.95,envMapIntensity:e*.3},{ero:1.3}),
    test:P({color:body,roughness:livery?.30:.32,clearcoat:.9,clearcoatRoughness:.08,envMapIntensity:livery?.55:.85,side:D},{eso:1}),
    gumi:S({map:t.gumi,roughness:.86,envMapIntensity:e*.6},{ero:1.5})};}

export function builder(){ // anyagonként gyűjtött geometriák, a végén egyetlen háló
  const m=new Map();
  return{add(geo,mat,pos,rot,scl){
      let g=geo.index?geo.toNonIndexed():geo.clone();g.applyMatrix4(new THREE.Matrix4().compose(pos||V(0,0,0),new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rot||[0,0,0]))),scl||V(1,1,1)));
      for(const k of Object.keys(g.attributes))if(!/^(position|normal|uv)$/.test(k))g.deleteAttribute(k);
      if(!g.attributes.uv)g.setAttribute("uv",new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
      if(!m.has(mat))m.set(mat,[]);m.get(mat).push(g);return this;},
    tube(pts,r,mat,seg=40,rad=12){return this.add(cso(pts.map(p=>[...p,r]),seg,rad),mat);},
    bar(a,b,r,mat,r2){const A=V(...a),B=V(...b),d=B.clone().sub(A),g=new THREE.CylinderGeometry(r2??r,r,d.length(),14),u=g.attributes.uv,L=d.length();
      for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*r*6.28,u.getY(i)*L);
      const e=new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()));
      return this.add(g,mat,A.add(B).multiplyScalar(.5),[e.x,e.y,e.z]);},
    into(parent){for(const[mat,gs]of m){const o=new THREE.Mesh(mergeGeometries(gs),mat);o.frustumCulled=false;parent.add(o);}return parent;}};}

/* Változó sugarú cső: pontok [x,y,z,r], lapos = a keresztmetszet z irányú aránya, f(t,szög) = sugárszorzó */
export function cso(p,seg,rad,lapos=1,f){
  const c=new THREE.CatmullRomCurve3(p.map(q=>V(q[0],q[1],q[2]))),F=c.computeFrenetFrames(seg,false),L=c.getLength(),pos=[],uv=[],idx=[],n=p.length-1;
  for(let j=0;j<=seg;j++){const t=j/seg,q=c.getPoint(t),k=Math.min(n-1,Math.floor(t*n)),u=t*n-k,s=u*u*(3-2*u),r=p[k][3]*(1-s)+p[k+1][3]*s;
    for(let i=0;i<=rad;i++){const a=i/rad*Math.PI*2,R=r*(f?f(t,a):1),N=F.normals[j],B=F.binormals[j],x=Math.cos(a)*R,y=Math.sin(a)*R*lapos;
      pos.push(q.x+N.x*x+B.x*y,q.y+N.y*x+B.y*y,q.z+N.z*x+B.z*y);uv.push(i/rad*r*6.283,t*L);
      if(j&&i){const A=(j-1)*(rad+1)+i-1,C=j*(rad+1)+i-1;idx.push(A,A+1,C,A+1,C+1,C);}}}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  const N=g.attributes.normal;for(let j=0;j<=seg;j++){const a=j*(rad+1),b=a+rad,v=V(N.getX(a)+N.getX(b),N.getY(a)+N.getY(b),N.getZ(a)+N.getZ(b)).normalize();N.setXYZ(a,v.x,v.y,v.z);N.setXYZ(b,v.x,v.y,v.z);} // varratmentes
  return g;}
/* Felület pontsorok között: rows=[[ [x,y,z],... ],...]; uv: mért ívhossz méterben, vagy 0..1 ha egyseg=true */
export function felulet(rows,egyseg){
  const n=rows[0].length,pos=[],uv=[],idx=[],D=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);let v=0;
  rows.forEach((p,j)=>{if(j)v+=D(p[n>>1],rows[j-1][n>>1]);let u=0;p.forEach((q,i)=>{if(i)u+=D(q,p[i-1]);pos.push(...q);uv.push(egyseg?i/(n-1):u,egyseg?j/(rows.length-1):v);
    if(j&&i){const a=(j-1)*n+i-1,c=j*n+i-1;idx.push(a,a+1,c,a+1,c+1,c);}});});
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;}
export function simit(p,k=4,zart){return new THREE.CatmullRomCurve3(p.map(q=>V(q[0],q[1],q[2]||0)),!!zart,"centripetal").getPoints(p.length*k).map(q=>[q.x,q.y,q.z]);}
export function doboz(w,h,d,r){const s=new THREE.Shape(),a=w/2,b=h/2;r=Math.min(r,a*.98,b*.98);
  s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);
  const e=Math.min(r,d)*.3,g=new THREE.ExtrudeGeometry(s,{depth:d-2*e,bevelSize:e,bevelThickness:e,bevelSegments:3,curveSegments:8});g.translate(0,0,-d/2+e);return g;}
export function lemez(pts,d,e=.003){const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],p[1])));const g=new THREE.ExtrudeGeometry(s,{depth:Math.max(.0005,d-2*e),bevelSize:e,bevelThickness:e,bevelSegments:3});g.translate(0,0,-d/2+e);return g;}
