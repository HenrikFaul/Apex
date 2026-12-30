/* Garda: tóparti sziklagalériák és alagutak a Gardesanán, rövid sziklaalagutak a Forra-szurdokban */
import * as THREE from "three";
import {tukorkep} from "./tukorkep.js";
import {SZ,ALAG} from "./garda-palya.js";
import {huzott,suru,vajat,hossz} from "./garda.js";
import {tajAnyag,sm,zaj,fbm,tart} from "./garda-kozos.js";
import {sotet,napsugarak} from "./garda-ut.js";

/* s0..s1 méterben a rajttól: a valódi alagutak a térképi helyükön (lib/garda-adat.js). tip: galeria = a tóparti fal ablakos járata, alagut = kivilágított alagút, szikla = a Forra nyers sziklába vájt járata; ned: nedvesség */
export const ALAGUTAK=[];
export function forraAlagutak(){
  ALAGUTAK.length=0;for(const[s0,s1]of ALAG){const h=s1-s0,k=s0;if(h<12)continue;
    if(k<SZ.reamol+600)ALAGUTAK.push({tip:"galeria",s0,s1});
    else if(h>800){const m=s0+250;ALAGUTAK.push({tip:"galeria",s0,s1:m},{tip:"alagut",s0:m,s1,folyt:1});}          // a Porto di Tremosine alatti nagy alagút: az első 250 m még a part mellett fut
    else ALAGUTAK.push({tip:h>300||k>SZ.fv?"alagut":"szikla",s0,s1,ned:k>SZ.porto-220?.8:.12});}
}
/* mennyire vagyunk bent (0..1), és milyen nedves az út (a szurdok foltokban) */
export function bent(s,gal){let k=0;for(const a of ALAGUTAK){if(s<a.s0-14||s>a.s1+14||gal&&a.tip!=="galeria")continue;k=Math.max(k,sm(a.s0-6,a.s0+12,s)*(1-sm(a.s1-12,a.s1+6,s))*(a.tip==="galeria"?.62:1));}return k;}
const E=4.5,R=E+2.45;
const FALT=[[R,-.12,.7],[R,3.6],[R-.35,4.9],[R-1.3,6.1],[R-2.9,7.05],[R-5.2,7.7],[0,8],[-(R-5.2),7.7],[-(R-2.9),7.05],[-(R-1.3),6.1],[-(R-.35),4.9],[-R,3.6],[-R,-.12,.7]];
const GBEL=[[R,-.12,.7],[R,4.4],[R-.4,5.6],[R-1.5,6.7],[R-3.4,7.3],[0,7.5],[-(R-.2),7.4],[-(R+1.15),7.3]];
/* az alagút földtakarója a két oldal tényleges hegyéhez igazodik: völgy felé lejt, hegy felé belesimul.
   Hajtűnél a takaró nem lóghat a szomszédos, alacsonyabb útszár fölé: ott az út mellett függőleges sziklafalként áll meg (hely) */
const hely=(T,s,g)=>{const l=T.szar[g],q=T.szarY[g],k=T.seg,N=l.length;let h=99;for(let d=-15;d<=15;d+=3){const i=((Math.round((s+d)/k)%N)+N)%N;if(l[i]<48&&q[i]<4)h=Math.min(h,l[i]-E-3.4);}return Math.max(R+.9,h);};
const takaro=(T,s)=>{const f=g=>{const h=hely(T,s,g);return ff(g).map(([x,y])=>[Math.min(x,h),y]);},ff=g=>{let u=0;for(const d of[-6,0,6])u+=T.szelv(s+d,g).up/3;const w=sm(-2,6,u),k=(a,b)=>a+(b-a)*w;return[[k(R+10,R+16.2),k(-9,u-.9)],[k(R+8.4,R+11),k(2,6.5+u*.5)],[k(R+6.2,R+6),k(8,10+u*.22)],[R+2.5,k(12.5,12.4+u*.06)]];};
  return[...f(-1).map(([x,y])=>[-x,y]),[0,14.8],...f(1).reverse()];};
const GKUL=[[-(R+1.15),5.4],[-(R+1.35),7.3],[-(R+1.3),8.7],[-R+1,9.3],[-3,9.9],[3,11.2],[R,13.5],[R+7,19]];
/* Természetes barlangszáj: a vájat pereme kiszélesedik, és réteges, tagolt sziklafalba megy át, amely a hegyoldalhoz simul.
   Sorok: [arány a vájat és a takaró körvonala közt, távolság a szájtól kifelé (m), ennyivel a vájat belseje felé, egyenetlenség] */
const SOR=[[0,-3.2,-.35,0],[0,-2.2,.06,0],[0,-1.0,.10,0],[.02,.2,.05,.35],[.06,.95,0,.75],[.12,1.5,0,1],[.2,1.8,0,1],[.3,1.85,0,1],[.41,1.65,0,1],[.53,1.3,0,1],[.66,.85,0,1],[.8,.25,0,.9],[.93,-.5,0,.7],[1.06,-1.7,0,.55],[1.15,-3.4,0,.4],[1.0,-7,0,0]];
function szaj(C,T,s0,ki,prof,o,mat,ned,szik){
  const hh=hossz(prof),K=prof.length,kl=takaro(T,s0).reverse(),kh=hossz(kl),vg=kh[kh.length-1],q0=(s0*.137)%50,p=[],am=[],ix=[],sor=[];
  const kul=hh.map(h=>{const d=h/hh[K-1]*vg;let j=1;while(j<kl.length-1&&kh[j]<d)j++;const t=(d-kh[j-1])/(kh[j]-kh[j-1]);return[kl[j-1][0]+(kl[j][0]-kl[j-1][0])*t,kl[j-1][1]+(kl[j][1]-kl[j-1][1])*t];});
  const retn=(u,y)=>{const b=y/1.75+zaj(u*.07+q0,2.3)*1.6,i=Math.floor(b),f=b-i;return(.75*sm(0,.62,f)-.95*sm(.74,1,f))*(.35+.9*zaj(i*3.7+u*.11,q0));};
  /* hajtűnél a másik szár útja alig pár méterre fut a szájtól: a sziklafal ott nem lóghat rá, hanem függőlegesen áll meg az út mellett */
  const m0=C.sampleAt(s0).pos,L=C.trackLen,mas=[];C.samples.forEach((q,i)=>{let d=Math.abs(i*C.segLen-s0);if(!C.nyilt)d=Math.min(d,L-d);if(d>40&&Math.hypot(q.x-m0.x,q.z-m0.z)<70)mas.push(q);});
  const ralog=(x,y,z)=>{for(const q of mas)if((q.x-x)**2+(q.z-z)**2<(C.W/2+2.2)**2&&y<q.y+7&&y>q.y-3)return true;return false;};
  SOR.forEach(([w,o0,be,z],i)=>{const bel=vajat(prof,hh,o0<0?s0+ki*o0:s0,o,be),r=[];
    for(let j=0;j<K;j++){const a=bel[j],b=kul[j],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,u=hh[j]*(1+w*.8),v=w*l,per=z*Math.pow(1-Math.min(1,w),2)*(Math.max(0,zaj(u*.42+q0,1.7)-.22)*1.5+zaj(u*1.25,q0+5)*.32)*Math.min(1,Math.max(.25,(a[1]+.4)/2));
      let x=a[0]+dx*w+dx/l*per;const y=a[1]+dy*w+dy/l*per,ko=o0+z*((fbm(u*.10+q0,v*.12+3)-.5)*3.5+(zaj(u*.34+q0,v*.42)-.5)*1.5+(zaj(u*.9,v*1.05+q0)-.5)*.62+retn(u,y)*.9),m=C.sampleAt(s0+ki*ko);
      if(mas.length&&w>0)for(let n=0,x1=x;n<=5&&ralog(m.pos.x+m.side.x*x,m.pos.y+y,m.pos.z+m.side.z*x);n++)x=a[0]+(x1-a[0])*(1-n*.2);
      const P=[m.pos.x+m.side.x*x,m.pos.y+C.bankY(m.idx,Math.sign(x)*Math.min(Math.abs(x),7))+y,m.pos.z+m.side.z*x];p.push(...P);r.push(P);am.push(0,ned,o0<0?.8:Math.min(1,.62+.5*w+.12*sm(0,1.5,ko-o0+.6)),o0<-.5?szik:.34);}
    sor.push(r);});
  for(let i=0;i<SOR.length-1;i++)for(let j=0;j<K-1;j++){const q=i*K+j;ki>0?ix.push(q,q+1,q+K,q+1,q+K+1,q+K):ix.push(q,q+K,q+1,q+1,q+K,q+K+1);}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("aM",new THREE.Float32BufferAttribute(am,4));g.setAttribute("aS",new THREE.Float32BufferAttribute(new Float32Array(p.length/3),1));g.setIndex(ix);g.computeVertexNormals();
  const m=new THREE.Mesh(g,mat);m.name="garda-szaj";m.castShadow=m.receiveShadow=true;m.userData.noMerge=true;
  /* a perem fölött lecsüngő repkény */
  const k0=C.sampleAt(s0).tan,nx=k0.x*ki,nz=k0.z*ki;for(let j=2;j<K-5;j++){if(prof[j][1]<3||zaj(j*2.7+q0,9)<.50)continue;const f=6+Math.floor(zaj(j*1.9,q0)*4),e=[];for(let i=0;i<4;i++){const u=Math.min(K-1,j+i);for(let v=0;v<4;v++){const a=sor[Math.max(4,f-v)][u],le=v===3?.35+.9*zaj(u*3.1,q0):0;e.push([a[0]+nx*(.22+.1*v),a[1]-le,a[2]+nz*(.22+.1*v),nx,nz]);}}C.lomb.push({s:s0,q:e});j+=2;}
  return m;
}
/* a takaró körvonalát szakaszonként tovább osztja: részletesebb sziklahát */
const oszt=(p,n)=>{const q=[p[0]];for(let i=1;i<p.length;i++)for(let k=1;k<=n;k++)q.push([p[i-1][0]+(p[i][0]-p[i-1][0])*k/n,p[i-1][1]+(p[i][1]-p[i-1][1])*k/n]);return q;};
/* lámpafény az úton és a falon: 15 méterenként melegsárga folt */
const lampaAnyag=tart(new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,
  vertexShader:"attribute float aS;varying vec2 vQ;void main(){vQ=vec2(aS,uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader:"varying vec2 vQ;void main(){float a=(fract(vQ.x/15.)-.5)*15.;float f=exp(-a*a*.045)*exp(-pow((vQ.y-.5)*2.4,2.));gl_FragColor=vec4(vec3(1.,.82,.58)*f*.075,1.);}"}));
export function epitAlagutak(C,T){
  const mat=tajAnyag(C.low),lam=[],pill=[],G=[],ST=C.low?2:1.6,FA=suru(FALT,C.low?1.45:1.15),GA=suru(GBEL,C.low?1.5:1.2);C.lomb=[];
  for(const a of ALAGUTAK){const g=a.tip==="galeria",sz=a.tip==="szikla"&&a.ned>.5,o={tav:900};
    const v=g?{durva:.42,ki:.16}:{durva:.85,ki:.42},sk=s=>sotet(s)>.5?3:2.2;huzott(C,a.s0,a.s1,1,g?GA:FA,mat,{...o,...v,arny:1,ko:0,szik:g?2:sk,ned:sz?.8:0,ao:g?.95:.8,lep:ST,name:"garda-belso"});
    /* a külső földtakaró csak a kapuk mellett kell: beljebb a mért hegyoldal zárul az alagút fölé */
    for(const[p,q]of a.mely&&!g?[[a.s0,a.mely[0]+26],[a.mely[1]-26,a.s1]]:[[a.s0,a.s1]])huzott(C,p,q,1,g?GKUL:s=>oszt(takaro(T,s),3),mat,{...o,ko:0,szik:.25,ned:sz?.7:0,zaj:g?1.0:2.4,veg:!g,name:"garda-kulso"});
    if(g){huzott(C,a.s0,a.s1,-1,[[R+.45,-.1],[R+.45,.95],[R+1.0,.95],[R+1.0,-1.2],[R+1.6,-6]],mat,{...o,ko:2,name:"garda-mellved"});
      huzott(C,a.s0,a.s1,-1,[[R+1.18,7.4],[R+1.28,6.0]],mat,{...o,ko:1,ford:1,name:"garda-perem"});
      const n=Math.round((a.s1-a.s0)/6.2),k=(a.s1-a.s0)/n;for(let i=0;i<n;i++){const m=C.sideSpot(a.s0+(i+.5)*k,-1,R+.72);pill.push({x:m.x,y:m.y-.1,z:m.z,rot:m.rot,sx:k/6.2});}}
    for(const e of a.folyt?[a.s1]:[a.s0,a.s1])G.push(g?homlok(C,e,GBEL,GKUL,e===a.s0,mat,sz):szaj(C,T,e,e===a.s0?-1:1,FA,v,mat,sz?.8:.12,sk(e)));
    /* fénycsík az úton */
    const f=huzott(C,a.s0+2,a.s1-2,1,[[-E-1.6,.05],[0,.075],[E+1.6,.05]],lampaAnyag,{lep:3,uv:1/(2*E+3.2),csak:1});f.renderOrder=3;f.receiveShadow=f.castShadow=false;C.rangedAdd(f,320);
    for(let s=a.s0+7.5;s<a.s1-3;s+=15){const q=Math.ceil((s-7.5)/15)*15+7.5,m=C.sampleAt(q);if(q>a.s1-2)break;for(const v of g?[2.6]:[-3.4,3.4])lam.push({x:m.pos.x+m.side.x*v,y:m.pos.y+(g?7.28:7.3),z:m.pos.z+m.side.z*v,rot:Math.atan2(-m.tan.x,-m.tan.z)});}}
  G.forEach(m=>C.rangedAdd(m,1100));
  /* boltíves pillér: 6,2 m-es mező */
  {const s=new THREE.Shape([[-3.1,0],[3.1,0],[3.1,7.4],[-3.1,7.4]].map(p=>new THREE.Vector2(...p))),h=new THREE.Path();h.moveTo(-2.15,.02);h.lineTo(-2.15,3.7);h.absarc(0,3.7,2.15,Math.PI,0,true);h.lineTo(2.15,.02);h.closePath();s.holes.push(h);
    const g=new THREE.ExtrudeGeometry(s,{depth:1.25,bevelEnabled:true,bevelSize:.07,bevelThickness:.07,bevelSegments:1,curveSegments:C.low?7:12});g.translate(0,0,-.62);jelol(g,1,0,.92,0);
    C.putCells(pill,l=>{const m=new THREE.InstancedMesh(g,mat,l.length),D=new THREE.Object3D();l.forEach((p,i)=>{D.position.set(p.x,p.y,p.z);D.rotation.set(0,p.rot,0);D.scale.set(p.sx,1,1);D.updateMatrix();m.setMatrixAt(i,D.matrix);});m.castShadow=m.receiveShadow=true;m.userData.noMerge=true;m.name="garda-pillér";m.computeBoundingSphere();return m;},900);}
  {const g=new THREE.BoxGeometry(.42,.12,1.5),m=tart(new THREE.MeshBasicMaterial({color:new THREE.Color(3.6,2.3,1.05)}));
    C.putCells(lam,l=>{const q=new THREE.InstancedMesh(g,m,l.length),D=new THREE.Object3D();l.forEach((p,i)=>{D.position.set(p.x,p.y,p.z);D.rotation.set(0,p.rot,0);D.updateMatrix();q.setMatrixAt(i,D.matrix);});q.userData.noMerge=true;q.name="garda-lampa";q.computeBoundingSphere();return q;},420);}
  C.stats.garda={alagut:ALAGUTAK.length,pill:pill.length,lam:lam.length};napsugarak(C);
}
export function jelol(g,ko,ned,ao,szik){const n=g.attributes.position.count,a=new Float32Array(n*4),s=new Float32Array(n),p=g.attributes.position;for(let i=0;i<n;i++){a.set([ko,ned,ao,szik],i*4);s[i]=p.getX(i)+p.getZ(i);}g.setAttribute("aM",new THREE.BufferAttribute(a,4));g.setAttribute("aS",new THREE.BufferAttribute(s,1));return g;}
/* Kapuzat: a külső és belső körvonal közti fal, faragott ívkövekkel */
function homlok(C,s,bel,kul,elso,mat,sz){
  const g0=new THREE.Group(),m=C.sampleAt(s),al=v=>v.map(p=>new THREE.Vector2(p[0],p[1])),b0=al(bel),be=(p,d)=>{const x=p.x,y=p.y-3.4,l=Math.hypot(x,Math.max(0,y))||1;return y<.2?new THREE.Vector2(p.x-Math.sign(x)*d,p.y):new THREE.Vector2(x*(1-d/l),3.4+y*(1-d/l));},b=b0.map(p=>be(p,.07)),k=al(kul),jo=k[k.length-1],ba=k[0],sh=new THREE.Shape([...k,...(jo.y>-1?[new THREE.Vector2(jo.x,-1)]:[]),new THREE.Vector2(b[0].x,-1),...b,...(ba.y>-1?[new THREE.Vector2(b[b.length-1].x,-1),new THREE.Vector2(ba.x,-1)]:[])]);
  const g=jelol(new THREE.ExtrudeGeometry(sh,{depth:1.1,bevelEnabled:false}),sz?0:1,sz?.6:0,.95,sz?1:0);g0.add(new THREE.Mesh(g,mat));
  if(!sz){const bi=b0.map(p=>be(p,.15)),kq=b0.map((p,i)=>{const c=new THREE.Vector2(0,3.4),d=p.clone().sub(c),l=d.length();return p.y<3.5?new THREE.Vector2(p.x+Math.sign(p.x)*.75,p.y):c.add(d.multiplyScalar((l+.75)/l));}),r=new THREE.Shape([...bi,...kq.reverse()]);
    const q=jelol(new THREE.ExtrudeGeometry(r,{depth:1.7,bevelEnabled:false}),1,0,1.25,0);q.translate(0,0,-.3);g0.add(new THREE.Mesh(q,mat));}
  g0.position.copy(m.pos);const f=new THREE.Matrix4().makeBasis(m.side.clone(),new THREE.Vector3(0,1,0),m.side.clone().cross(new THREE.Vector3(0,1,0)));g0.quaternion.setFromRotationMatrix(f);
  g0.traverse(o=>{if(o.isMesh){o.castShadow=!C.low;o.receiveShadow=true;o.userData.noMerge=true;}});g0.name="garda-kapuzat";g0.userData.noMerge=true;
  if(!elso)g0.position.addScaledVector(m.tan,-1.1);return g0;
}
/* Belső környezeti tükörkép: sötét boltozat meleg lámpákkal, két végén világos nyílás */
export function alagutEg(renderer){
  const s=new THREE.Scene(),add=(w,h,d,x,y,z,c,bel)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:new THREE.Color(...c),side:bel?THREE.BackSide:THREE.FrontSide}));m.position.set(x,y,z);s.add(m);};
  add(16,9,60,0,3,0,[.062,.058,.055],1);for(let i=-3;i<4;i++)add(1.2,.2,2.2,i%2?3:-3,7,i*8,[4.6,3.5,2.2]);add(12,6,.4,0,2.4,29,[1.6,1.6,1.65]);add(12,6,.4,0,2.4,-29,[1.6,1.6,1.65]);
  const t=tukorkep(renderer,s,.03);s.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});return t;
}
/* A galéria belső fénye: a tó felőli oldal ég és víz, a hegy felőli kő; a galériák mind ugyanabba az irányba nyílnak */
export function galeriaEg(renderer,k){
  const s=new THREE.Scene(),g=new THREE.SphereGeometry(20,48,24),p=g.attributes.position,c=new Float32Array(p.count*3),X=.90,Z=.43;
  for(let i=0;i<p.count;i++){const x=p.getX(i)/20,y=p.getY(i)/20,z=p.getZ(i)/20,t=x*X+z*Z,l=Math.hypot(x,z)||1,o=sm(.10,.42,t/l),eg=o*sm(-.03,.03,y)*(1-sm(.42,.62,y)),to=o*(1-sm(-.03,.03,y))*sm(-.62,-.30,y),ko=y<-.3?.16:.13-.05*y;
    c.set([k*(eg*1.75+to*.55)+ko*1.08,k*(eg*1.85+to*.74)+ko,k*(eg*2.05+to*.86)+ko*.9],i*3);}
  g.setAttribute("color",new THREE.BufferAttribute(c,3));const m=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide});s.add(new THREE.Mesh(g,m));
  const t=tukorkep(renderer,s,.03);g.dispose();m.dispose();return t;
}
