/* Garda: tóparti sziklagalériák és alagutak a Gardesanán, rövid sziklaalagutak a Forra-szurdokban */
import * as THREE from "three";
import {SZ} from "./garda-palya.js";
import {huzott} from "./garda.js";
import {tajAnyag,sm,tart} from "./garda-kozos.js";
import {nyilt} from "./garda-patak.js";
import {sotet,napsugarak} from "./garda-ut.js";

/* s0..s1 méterben a rajttól */
export const ALAGUTAK=[];
function gardesana(){ALAGUTAK.length=0;let s=SZ.reamol+50;for(const[t,h,k]of[["galeria",250,70],["alagut",170,60],["galeria",330,90],["galeria",190,60],["alagut",210,70],["galeria",360,90],["alagut",150,60],["galeria",290,70],["galeria",230,60],["alagut",180,60],["galeria",300,0]]){if(s+h>SZ.porto-20)break;ALAGUTAK.push({tip:t,s0:s,s1:s+h});s+=h+k;}}
export function forraAlagutak(C){ // a szurdok egyenesebb részein
  gardesana();const{curv,segLen}=C;let s=SZ.porto+210;
  while(s<SZ.pieve-330){let e=s;while(e<s+105&&!nyilt(e)&&curv[Math.round(e/segLen)]<.0085)e+=5;if(e-s>=62){ALAGUTAK.push({tip:"szikla",s0:s,s1:e});s=e+300;}else s+=10;}
}
/* mennyire vagyunk bent (0..1), és milyen nedves az út (a szurdok foltokban) */
export function bent(s){let k=0;for(const a of ALAGUTAK){if(s<a.s0-14||s>a.s1+14)continue;k=Math.max(k,sm(a.s0-6,a.s0+12,s)*(1-sm(a.s1-12,a.s1+6,s))*(a.tip==="galeria"?.62:1));}return k;}
const E=5.75,R=E+2.45;
const FALT=[[R,-.12,.7],[R,3.6],[R-.35,4.9],[R-1.3,6.1],[R-2.9,7.05],[R-5.2,7.7],[0,8],[-(R-5.2),7.7],[-(R-2.9),7.05],[-(R-1.3),6.1],[-(R-.35),4.9],[-R,3.6],[-R,-.12,.7]];
const GBEL=[[R,-.12,.7],[R,4.4],[R-.4,5.6],[R-1.5,6.7],[R-3.4,7.3],[0,7.5],[-(R-.2),7.4],[-(R+1.15),7.3]];
/* az alagút földtakarója a két oldal tényleges hegyéhez igazodik: völgy felé lejt, hegy felé belesimul */
const takaro=(T,s)=>{const f=g=>{let u=0;for(const d of[-6,0,6])u+=T.szelv(s+d,g).up/3;const w=sm(-2,6,u),k=(a,b)=>a+(b-a)*w;return[[k(R+10,R+16.2),k(-9,u-.9)],[k(R+8.4,R+11),k(2,6.5+u*.5)],[k(R+6.2,R+6),k(8,10+u*.22)],[R+2.5,k(12.5,12.4+u*.06)]];};
  return[...f(-1).map(([x,y])=>[-x,y]),[0,14.8],...f(1).reverse()];};
const GKUL=[[-(R+1.15),5.4],[-(R+1.35),7.3],[-(R+1.3),8.7],[-R+1,9.3],[-3,9.9],[3,11.2],[R,13.5],[R+7,19]];
/* lámpafény az úton és a falon: 15 méterenként melegsárga folt */
const lampaAnyag=tart(new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,
  vertexShader:"attribute float aS;varying vec2 vQ;void main(){vQ=vec2(aS,uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader:"varying vec2 vQ;void main(){float a=(fract(vQ.x/15.)-.5)*15.;float f=exp(-a*a*.045)*exp(-pow((vQ.y-.5)*2.4,2.));gl_FragColor=vec4(vec3(1.,.72,.42)*f*.085,1.);}"}));
export function epitAlagutak(C,T){
  const mat=tajAnyag(C.low),lam=[],pill=[],G=[];
  for(const a of ALAGUTAK){const g=a.tip==="galeria",sz=a.tip==="szikla",o={tav:900};
    huzott(C,a.s0,a.s1,1,g?GBEL:FALT,mat,{...o,arny:1,ko:sz?0:1,szik:g?2:s=>sotet(s)>.5?3:2.2,ned:sz?.8:0,ao:g?.95:.8,zaj:sz?1.0:.12,name:"garda-belso"});
    huzott(C,a.s0,a.s1,1,g?GKUL:s=>takaro(T,s),mat,{...o,ko:0,szik:.25,ned:sz?.7:0,zaj:g?1.0:3.2,veg:!g,name:"garda-kulso"});
    if(g){huzott(C,a.s0,a.s1,-1,[[R+.45,-.1],[R+.45,.95],[R+1.0,.95],[R+1.0,-1.2],[R+1.6,-6]],mat,{...o,ko:1,name:"garda-mellved"});
      huzott(C,a.s0,a.s1,-1,[[R+1.18,7.4],[R+1.28,6.0]],mat,{...o,ko:1,ford:1,name:"garda-perem"});
      const n=Math.round((a.s1-a.s0)/6.2),k=(a.s1-a.s0)/n;for(let i=0;i<n;i++){const m=C.sideSpot(a.s0+(i+.5)*k,-1,R+.72);pill.push({x:m.x,y:m.y-.1,z:m.z,rot:m.rot,sx:k/6.2});}}
    for(const e of[a.s0,a.s1])G.push(homlok(C,e,g?GBEL:FALT,g?GKUL:takaro(T,e),e===a.s0,mat,sz));
    /* fénycsík az úton */
    const f=huzott(C,a.s0+2,a.s1-2,1,[[-E-1.6,.05],[0,.075],[E+1.6,.05]],lampaAnyag,{lep:3,uv:1/14.7,csak:1});f.renderOrder=3;f.receiveShadow=f.castShadow=false;C.rangedAdd(f,320);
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
  add(16,9,60,0,3,0,[.055,.045,.036],1);for(let i=-3;i<4;i++)add(1.2,.2,2.2,i%2?3:-3,7,i*8,[5,3,1.3]);add(12,6,.4,0,2.4,29,[1.5,1.35,1.2]);add(12,6,.4,0,2.4,-29,[1.5,1.35,1.2]);
  const p=new THREE.PMREMGenerator(renderer),t=p.fromScene(s,.03).texture;p.dispose();s.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});return t;
}
