/* Tour de Tatras, 4. szakasz: a Lučivnái alagút, a völgyi felüljárók és az esti befutó a gőzmozdony mellett. */
import * as THREE from "three";
import {TS} from "./tatra-palya.js";
import {huzott} from "./garda.js";
import {tart,zaj,sm,sav} from "./garda-kozos.js";
import {epit} from "./dolomiti.js";
import {hegyAnyag,DU} from "./dolomiti-kozos.js";
import {celFenyek,FENY} from "./dolomiti-cel.js";
import {fireworks} from "./show.js";
const any=(k,f)=>any[k]||(any[k]=tart(f()));
export const bent=s=>sm(TS.alagutA-1,TS.alagutA+16,s)*(1-sm(TS.alagutB-16,TS.alagutB+1,s));
const FOK={value:0}; /* mennyire vagyunk bent: a kijárat fénykapuja ezzel erősödik */
export const alagutFeny=b=>{FOK.value=b;};
/* ---------- az alagút: betonboltozat csempézett fallal, nátriumlámpák, füves domb a tetején ---------- */
export function alagut(C,T){
  const E=C.W/2,A=TS.alagutA,B=TS.alagutB,{low}=C;
  const fal=any("fal",()=>new THREE.ShaderMaterial({side:THREE.DoubleSide,
    vertexShader:"varying vec2 vQ;varying vec3 vP;void main(){vQ=uv;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`varying vec2 vQ;varying vec3 vP;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float z(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){float s=vQ.x,a=vQ.y,d=(fract(s/15.)-.5)*15.,n=z(vQ*vec2(.35,.9))*.6+z(vQ*vec2(1.9,3.1))*.4;
  float fe=exp(-d*d*.034)*exp(-abs(a-10.)*.27);vec3 lam=vec3(1.,.66,.33);
  float cs=smoothstep(2.75,2.8,a)*(1.-smoothstep(5.9,5.95,a));vec2 r=abs(fract(vec2(s/.6,a/.45))-.5);float fu=smoothstep(.485,.47,max(r.x,r.y));
  vec3 c=mix(vec3(.30,.29,.27)*(.55+.75*n),vec3(.80,.79,.73)*(.80+.25*n)*mix(.55,1.,fu),cs);
  c=mix(c,vec3(.62,.07,.05),smoothstep(5.95,5.98,a)*(1.-smoothstep(6.22,6.25,a))*.9);
  c*=1.-.62*(1.-smoothstep(2.8,4.4,a))*n;float t=smoothstep(.93,.97,abs(fract(s/7.5)-.5)*2.);c*=1.-.45*t*(1.-cs);
  c*=lam*(.10+1.55*fe);
  float q=abs(fract(s/7.5)-.5)*7.5;c+=vec3(1.6,.75,.12)*smoothstep(.13,.05,length(vec2(q,a-1.55)));
  float m=(fract(s/45.)-.5)*45.;c+=vec3(.03,1.05,.42)*step(abs(m),.55)*step(abs(a-6.75),.22)*(.55+.6*step(.5,fract(m*1.7+.3)));
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`}));
  const PR=[[E+1.5,-.9],[E+1.5,.17],[8.85,.21],[9.15,1.5],[9.1,3],[8.35,4.7],[6.8,5.95],[4.2,6.65],[0,6.85]];
  for(let s=A+.6;s<B-1;s+=64){const e=Math.min(B-.6,s+64);for(const sg of[-1,1]){const m=huzott(C,s,e,sg,PR,fal,{lep:2.5,uv:1,csak:1});m.name="tatra-alagut";m.castShadow=m.receiveShadow=false;C.rangedAdd(m,900);}}
  /* lámpasor és fénytócsák az aszfalton */
  const l=[];for(let s=Math.ceil((A-7.5)/15)*15+7.5;s<B-3;s+=15){if(s<A+3)continue;const m=C.sampleAt(s);for(const x of[-4.6,4.6])l.push({x:m.pos.x+m.side.x*x,y:m.pos.y+6.36,z:m.pos.z+m.side.z*x,rot:Math.atan2(-m.tan.x,-m.tan.z)});}
  {const g=new THREE.BoxGeometry(.4,.12,1.7),q=new THREE.InstancedMesh(g,any("lampa",()=>new THREE.MeshBasicMaterial({color:new THREE.Color(4.2,2.7,1.25)})),l.length),D=new THREE.Object3D();l.forEach((p,i)=>{D.position.set(p.x,p.y,p.z);D.rotation.set(0,p.rot,0);D.updateMatrix();q.setMatrixAt(i,D.matrix);});q.name="tatra-alagutlampa";q.userData.noMerge=true;q.computeBoundingSphere();C.rangedAdd(q,700);}
  const add={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending};
  {const m=any("tocsa",()=>new THREE.ShaderMaterial({...add,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,side:THREE.DoubleSide,vertexShader:"varying vec2 vQ;void main(){vQ=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
     fragmentShader:"varying vec2 vQ;void main(){float d=(fract(vQ.x/15.)-.5)*15.;gl_FragColor=vec4(vec3(1.,.66,.33)*exp(-d*d*.03)*exp(-pow((vQ.y-1.6)*.34,2.))*.17,1.);}"}));
   for(const sg of[-1,1]){const q=huzott(C,A+1,B-1,sg,[[E+1.5,.05],[0,.07]],m,{lep:3,uv:1,csak:1});q.receiveShadow=q.castShadow=false;q.renderOrder=3;q.name="tatra-alagutfeny";C.rangedAdd(q,700);}}
  /* a két nyílás belülről: vakító, aranyló kinti fény */
  {const m=any("nyilas",()=>new THREE.ShaderMaterial({...add,side:THREE.DoubleSide,uniforms:{uK:FOK,uE:FENY},vertexShader:"varying vec2 vQ;varying float vD;void main(){vQ=position.xy;vec4 v=modelViewMatrix*vec4(position,1.);vD=-v.z;gl_Position=projectionMatrix*v;}",
     fragmentShader:"uniform float uK,uE;varying vec2 vQ;varying float vD;void main(){float r=length(vQ*vec2(.105,.17));gl_FragColor=vec4(vec3(1.25,1.02,.74)*(1.-.85*uE)*uK*smoothstep(1.12,.35,r)*smoothstep(12.,70.,vD),1.);}"}));
   for(const s of[A+.3,B-.3]){const p=C.sampleAt(s),g=new THREE.Mesh(new THREE.PlaneGeometry(26,15),m);g.position.set(p.pos.x,p.pos.y+2.6,p.pos.z);g.rotation.y=Math.atan2(-p.tan.x,-p.tan.z);g.renderOrder=6;g.name="tatra-alagutkapu";g.userData.noMerge=true;C.rangedAdd(g,500);}}
  if(C.hasModel("t_alagut_portal_lod1"))C.rangedAdd(C.modelMesh("t_alagut_portal",[[A,1],[B,-1]].map(([s,e])=>{const p=C.sampleAt(s);return{x:p.pos.x,y:p.pos.y,z:p.pos.z,rot:Math.atan2(-p.tan.x*e,-p.tan.z*e),s:1};}),{shadow:!low}),1400);
  /* a domb: a bevágást fedi, a széle a valódi terepre simul */
  const O=[0,4,8,12,16,20,25,31],n=Math.round((B-A-2.4)/6),mag=(p,x,e)=>{const X=p.pos.x+p.side.x*x,Z=p.pos.z+p.side.z*x,t=T.racs(X,Z)-p.pos.y,a=Math.abs(x);return a>30?T.H(X,Z)-p.pos.y-.8:Math.max(t,7.75-Math.max(0,a-10.5)*.46+.5*zaj(X*.11,Z*.11)*sm(6,14,a),T.H(X,Z)-p.pos.y+.12);};
  const g=[],a=[],q=[],ix=[],K=O.length;for(const sg of[-1,1]){const v0=g.length/3;for(let i=0;i<=n;i++){const p=C.sampleAt(A+1.2+(B-A-2.4)*i/n);for(const o of O){const x=sg*o,X=p.pos.x+p.side.x*x,Z=p.pos.z+p.side.z*x;g.push(X,p.pos.y+mag(p,x),Z);a.push(T.arany(X,Z),0,1,0);q.push(0,0);}}
    for(let i=0;i<n;i++)for(let j=0;j<K-1;j++){const v=v0+i*K+j;sg>0?ix.push(v,v+1,v+K,v+1,v+K+1,v+K):ix.push(v,v+K,v+1,v+1,v+K,v+K+1);}}
  epit(C,hegyAnyag(low),[[g,null,a,q,ix]],"dolomiti-alagutdomb",!low,low?1400:2600);
  /* a portál mögötti homlokfal a domb széléig */
  for(const[s,e]of[[A+1.2,1],[B-1.2,-1]]){const p=C.sampleAt(s),v=[],u=[],t=[];for(const sg of[-1,1]){const k=v.length/3;for(const o of[9.4,12,16,20,25,30])for(const y of[-1.2,mag(p,sg*o)+.05]){v.push(p.pos.x+p.side.x*sg*o,p.pos.y+Math.max(-1.2,y),p.pos.z+p.side.z*sg*o);u.push(o*.25,y*.25);}for(let i=0;i<5;i++){const w=k+i*2;t.push(w,w+1,w+2,w+1,w+3,w+2);}}
    const f=new THREE.BufferGeometry();f.setAttribute("position",new THREE.Float32BufferAttribute(v,3));f.setAttribute("uv",new THREE.Float32BufferAttribute(u,2));f.setIndex(t);f.computeVertexNormals();const m=new THREE.Mesh(f,T.ko);m.name="tatra-homlokfal";m.userData.noMerge=true;C.rangedAdd(m,900);}
}
/* ---------- helyi utak felüljárói a völgyi gyorsforgalmi fölött: betonhíd, szalagkorlát, füves rámpák ---------- */
export const FELUL={
  terv(C,T){for(const[s,f]of TS.felul){const m=C.sampleAt(s),a=f*Math.PI/180,x=m.side.x*Math.cos(a)+m.tan.x*Math.sin(a),z=m.side.z*Math.cos(a)+m.tan.z*Math.sin(a);for(const e of[-1,1])for(let q=12;q<74;q+=6)T.foglalt.push({x:m.pos.x+x*q*e,z:m.pos.z+z*q*e,r:9});}},
  epit(C,T,horgany){const{low}=C,mb=any("fb",()=>new THREE.MeshStandardMaterial({color:0xb0aba0,roughness:.88})),ma=any("fa",()=>new THREE.MeshStandardMaterial({color:0x3c3d3f,roughness:.95}));
    for(const[s,f]of TS.felul){const m=C.sampleAt(s),w=f*Math.PI/180,ux=m.side.x*Math.cos(w)+m.tan.x*Math.sin(w),uz=m.side.z*Math.cos(w)+m.tan.z*Math.sin(w),G=new THREE.Group(),H=6.1,FL=17/Math.cos(w);G.position.set(m.pos.x,m.pos.y,m.pos.z);G.rotation.y=Math.atan2(-uz,ux);G.name="tatra-feluljaro";G.userData.noMerge=true;
      const d=(b,h,k,x,y,z,a)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(b,h,k),a);o.position.set(x,y,z);o.castShadow=!low;o.receiveShadow=true;G.add(o);return o;};
      d(2*FL+2,.9,8.4,0,H-.10,0,mb);d(2*FL+2,.5,5.2,0,H-.75,0,mb);d(2*FL+40,.08,6.6,0,H+.40,0,ma);for(const e of[-1,1]){d(2*FL+2,.55,.35,0,H+.6,e*4.05,mb);d(2*FL+8,.09,.09,0,H+1.35,e*4.05,horgany);d(2*FL+8,.07,.07,0,H+1.08,e*4.05,horgany);for(let x=-FL;x<=FL;x+=2.4)d(.08,.6,.08,x,H+1.1,e*4.05,horgany);
        for(const z of[-2.3,2.3]){const o=new THREE.Mesh(new THREE.CylinderGeometry(.48,.55,H+1.4,low?10:16),mb);o.position.set(e*10.6/Math.cos(w),H/2-1.2,z);o.castShadow=!low;G.add(o);}d(1.1,.7,6.6,e*10.6/Math.cos(w),H-1.1,0,mb);d(1.4,4,9,e*(FL+.6),H-1.9,0,mb);}
      C.rangedAdd(G,1500);
      /* rámpák */
      const g=[],a=[],q=[],ix=[];for(const e of[-1,1]){const v0=g.length/3,n=14,K=6;for(let i=0;i<=n;i++){const t=i/n,x=e*(FL+.2+t*62),X0=m.pos.x+ux*x,Z0=m.pos.z+uz*x,ta=T.H(X0,Z0),y=Math.max(ta+.15,m.pos.y+H+.36+(ta-m.pos.y-H-.36)*sm(0,1,t));
          for(const z of[-1,-.36,-.3,.3,.36,1]){const k=Math.abs(z)===1,W=k?4.3+Math.max(.5,y-ta)*1.6:Math.abs(z)*11.6,X=X0-uz*Math.sign(z)*W,Z=Z0+ux*Math.sign(z)*W;g.push(X,k?Math.min(y,T.H(X,Z)-.25):y-(Math.abs(z)>.33?.12:0),Z);a.push(T.arany(X,Z),0,1,0);q.push(0,0);}}
          for(let i=0;i<n;i++)for(let j=0;j<K-1;j++){const v=v0+i*K+j;e>0?ix.push(v,v+1,v+K,v+1,v+K+1,v+K):ix.push(v,v+K,v+1,v+1,v+K,v+K+1);}}
      epit(C,hegyAnyag(low),[[g,null,a,q,ix]],"dolomiti-rampa",!low,1500);}
  }
};
/* ---------- a befutó: fények, füzérek, görögtűz, gőzölgő mozdony, tűzijáték ---------- */
/* szlovák zászló címerrel: a 256 × 64-es kép jobb fele */
function szlovak(x){["#ffffff","#1d4b9e","#c8202c"].forEach((s,i)=>{x.fillStyle=s;x.fillRect(128,i*21.4,128,22);});
  const pajzs=(m)=>{x.beginPath();x.moveTo(148-m,11-m);x.lineTo(180+m,11-m);x.lineTo(180+m,34);x.quadraticCurveTo(179+m,47+m,164,54+m);x.quadraticCurveTo(149-m,47+m,148-m,34);x.closePath();};
  x.save();x.fillStyle="#ffffff";pajzs(2.5);x.fill();x.fillStyle="#c8202c";pajzs(0);x.fill();x.clip();
  x.fillStyle="#1d4b9e";for(const[a,b,r]of[[153,50,9],[175,50,9],[164,46,10]]){x.beginPath();x.arc(a,b,r,0,7);x.fill();}
  x.fillStyle="#ffffff";x.fillRect(162,14,4,25);x.fillRect(156,18,16,3.6);x.fillRect(153,26,22,3.6);x.restore();}
export function befuto(C,T,mozdony,sok){
  const{low}=C,E=C.W/2,cel=TS.cel,r=C.rng(0x11970),at=s=>C.sampleAt(s+cel),ss=(s,sg,l)=>C.sideSpot(s+cel,sg,l),lampak=[],v=[];
  for(let s=-330;s<430;s+=21)for(const sg of[-1,1]){if(sg>0&&s>40&&s<110||Math.abs(s)<16)continue;const p=ss(s,sg,E+3.5),y=T.fold(p.x,p.z);if(!T.szabad(p.x,p.z,.2))continue;lampak.push({x:p.x,y,z:p.z,s});v.push({x:p.x,y,z:p.z,rot:p.rot});}
  {const o=new THREE.CylinderGeometry(.06,.09,4.4,8);o.translate(0,2.2,0);sok(o,any("oszlop",()=>new THREE.MeshStandardMaterial({color:0x2a221b,roughness:.8})),v,500,"tatra-lampaoszlop");const f=new THREE.CylinderGeometry(.20,.13,.42,6);f.translate(0,4.4,0);sok(f,any("bura",()=>{const m=new THREE.MeshStandardMaterial({color:0xf3dcb0,emissive:0xffa648,emissiveIntensity:0,roughness:.4});C.anims.push(()=>{m.emissiveIntensity=2.2*FENY.value;});return m;}),v,500,"tatra-lampabura");}
  const To={...T,s2:q=>q,szabadO:T.szabad,talaj:(q,sg,l)=>T.talaj(q+cel,sg,l)};
  celFenyek({...C,sampleAt:at,sideSpot:ss},To,lampak,{zaszlo:szlovak});
  /* tűzijáték a rét fölött, a hegyek előtt */
  {const l=[[-60,-1,150],[90,1,170],[230,-1,190],[330,1,150]].map(([s,sg,d])=>{const p=ss(s,sg,d);return{x:p.x,y:at(s).pos.y+105,z:p.z,r:66};}),g=new THREE.Group();g.add(fireworks(low?l.slice(0,3):l,r,low));g.position.set(0,0,0);g.name="tatra-tuzijatek";g.userData.noMerge=true;C.G.add(g);C.anims.push(()=>{const c=C.camera.position;g.visible=DU.uAlk.value>.8&&(c.x-l[0].x)**2+(c.z-l[0].z)**2<2.4e6;});}
  fust(C,T,To.fustok);if(mozdony)goz(C,T,mozdony);
}
const ZAJ="float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float z(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}";
const pontok=(C,n,ad,mat,nev,tav)=>{const p=new Float32Array(n*3),a=new Float32Array(n*4);for(let i=0;i<n;i++){const[q,b]=ad(i);p.set(q,i*3);a.set(b,i*4);}const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(p,3));g.setAttribute("aF",new THREE.BufferAttribute(a,4));g.computeBoundingSphere();g.boundingSphere.radius+=40;const o=new THREE.Points(g,mat);o.name=nev;o.renderOrder=6;o.userData.noMerge=true;C.rangedAdd(o,tav);C.anims.push(t=>{mat.uniforms.uT.value=t%3600;});};
/* a nézők piros-zöld füstje */
function fust(C,T,F){const r=C.rng(0xf057);if(!F||!F.length)return;pontok(C,C.low?200:520,i=>{const q=F[i%F.length];return[q.slice(0,3),[r(),r(),r(),q[3]]];},new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:{value:0},uA:FENY},
  vertexShader:"attribute vec4 aF;uniform float uT,uA;varying vec4 vF;void main(){float t=fract(uT*.12+aF.x);vF=vec4(aF.w,t,aF.y,uA);vec3 q=position+vec3(sin(aF.y*6.28)*t*4.+t*7.,t*9.+sin(t*9.+aF.z*6.)*.5,cos(aF.y*6.28)*t*4.);vec4 v=modelViewMatrix*vec4(q,1.);gl_Position=uA>.05?projectionMatrix*v:vec4(2.,2.,2.,1.);gl_PointSize=clamp((1.2+t*6.5)*760./max(1.,-v.z),2.,420.);}",
  fragmentShader:"varying vec4 vF;"+ZAJ+"void main(){vec2 p=gl_PointCoord*2.-1.;float d=1.-dot(p,p);if(d<0.)discard;vec2 q=p*(1.4+vF.y)+vF.z*37.;float n=z(q*1.6)*.55+z(q*3.7)*.30+z(q*8.)*.15;d*=smoothstep(.30,.72,n+.18*d);vec3 c=vF.x>.5?vec3(.08,.16,.62):vec3(.62,.04,.05);c=mix(c*2.6,mix(c*1.25,vec3(.42,.32,.40),.62),smoothstep(0.,.42,vF.y))*(.72+.5*n);gl_FragColor=vec4(c,d*.27*(1.-vF.y)*smoothstep(0.,.03,vF.y)*vF.w);}"}),"tatra-fust",900);}
/* gőz a mozdony kéményéből és a hengerek mellől; alkonyatkor alulról a lámpák melegítik */
function goz(C,T,m){
  const r=C.rng(0x6072),c=Math.cos(m.rot),e=Math.sin(m.rot),at=(x,y,z)=>[m.x+x*c+z*e,m.y+y,m.z-x*e+z*c],K=[[0,3.3,2.35,1],[1.05,.7,1.5,.35],[-1.05,.7,1.5,.35]];
  pontok(C,C.low?90:260,i=>{const k=K[i%5<3?0:i%5-2];return[at(k[0],k[1],k[2]),[r(),r(),r(),k[3]]];},new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:{value:0},uA:FENY,uK:DU.uAlk},
    vertexShader:"attribute vec4 aF;uniform float uT;varying vec4 vF;void main(){float k=step(.6,aF.w),t=fract(uT*mix(.42,.15,k)+aF.x),l=mix(.35,1.,k);vF=vec4(aF.w,t,aF.y,mix(.6,1.,.5+.5*sin(uT*2.6-aF.x*6.28)));vec3 q=position+vec3(sin(aF.y*6.28)*t*mix(2.2,1.8,k)+t*t*9.*k,(t*15.-t*t*5.)*k+t*1.1*(1.-k)+sin(t*7.+aF.z*6.)*.35*t,cos(aF.y*6.28)*t*mix(2.2,1.8,k));vec4 v=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp((.55+t*7.5)*l*780./max(1.,-v.z),2.,460.);}",
    fragmentShader:"uniform float uA,uK;varying vec4 vF;"+ZAJ+"void main(){vec2 p=gl_PointCoord*2.-1.;float d=1.-dot(p,p);if(d<0.)discard;vec2 q=p*(1.3+vF.y*.8)+vF.z*41.;float n=z(q*1.5)*.55+z(q*3.4)*.30+z(q*7.5)*.15;d*=smoothstep(.26,.70,n+.22*d);float f=clamp(.55-p.y*.5+(n-.5)*.7,0.,1.);vec3 c=mix(vec3(.62,.64,.68),vec3(1.05,1.02,.97),f);c=mix(c,mix(vec3(.24,.17,.30),vec3(.95,.52,.44),f),uK);c+=vec3(.9,.42,.14)*uA*(1.-smoothstep(0.,.30,vF.y))*(1.-f)*.8;gl_FragColor=vec4(c,d*.42*vF.w*(1.-vF.y)*smoothstep(0.,.04,vF.y));}"}),"tatra-goz",1200);
  /* fényszóró és a tűztér parázsa */
  const feny=(p,col,mer)=>{const o=new THREE.Sprite(any("fsz"+col.join(),()=>new THREE.SpriteMaterial({map:gomb(),color:new THREE.Color(...col),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false})));o.position.set(...p);o.scale.setScalar(mer);o.name="tatra-mozdonyfeny-uj-";o.userData.noMerge=true;C.rangedAdd(o,1200);C.anims.push(t=>{o.scale.setScalar(mer*(.25+.75*FENY.value)*(1+.05*Math.sin(t*23)));});};
  feny(at(0,2.55,3.55),[2.4,1.9,1.2],5.2);feny(at(0,1.5,-3.0),[1.5,.45,.10],3.4);
}
const gomb=()=>any("gomb",()=>{const c=document.createElement("canvas");c.width=c.height=64;const x=c.getContext("2d"),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,"rgba(255,255,255,1)");g.addColorStop(.12,"rgba(255,255,255,.75)");g.addColorStop(.35,"rgba(255,255,255,.18)");g.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);});
/* alacsony, szemből sütő nap: korong, udvar és vízszintes fénycsík; estére a látóhatár alá süllyed */
export function napkorong(C){
  const c=document.createElement("canvas");c.width=c.height=256;const x=c.getContext("2d"),g=x.createRadialGradient(128,128,0,128,128,128);for(const[q,a]of[[0,1],[.035,1],[.055,.62],[.12,.34],[.26,.15],[.5,.05],[1,0]])g.addColorStop(q,`rgba(255,255,255,${a})`);x.fillStyle=g;x.fillRect(0,0,256,256);
  const h=x.createLinearGradient(0,0,256,0);h.addColorStop(0,"rgba(255,255,255,0)");h.addColorStop(.5,"rgba(255,255,255,.35)");h.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=h;x.fillRect(0,127,256,2);
  const m=new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}),o=new THREE.Sprite(m);o.scale.setScalar(2300);o.name="tatra-nap-uj-";o.userData.noMerge=true;o.frustumCulled=false;o.renderOrder=2;o.visible=false;C.G.add(o);
  /* e: erő 0..1, t: 0 késő délután .. 1 naplemente */
  return(irany,e,t)=>{o.visible=e>.01;if(!o.visible)return;const h=Math.hypot(irany.x,irany.z)||1,y=.20-.17*t,p=C.camera.position;o.position.set(p.x+irany.x/h*2350,p.y+2350*y,p.z+irany.z/h*2350);m.color.setRGB(2.1*e,(1.42-.62*t)*e,(.78-.52*t)*e);};
}
/* szénaboglyás kaszálók és tehéncsordák a völgyi réteken */
export function kaszalok(C,T){
  const r=C.rng(0x5ce7a),E=C.W/2,B=T.kis.szenaboglya_a,jo=(x,z,R)=>T.erdo(x,z)<.10&&T.ut(x,z)[0]>E+6&&T.szabad(x,z,R)&&!TS.felul.some(([s])=>{const p=C.sampleAt(s).pos;return(p.x-x)**2+(p.z-z)**2<9e3;});
  const nyilt=s=>!TS.hidak.some(h=>s>h[0]-30&&s<h[1]+30)&&!(s>TS.alagutA-60&&s<TS.alagutB+60);
  for(const[a,b]of[[620,2200],[5600,9900],[10700,17000],[17500,23000],[23700,28500],[30100,37500],[38000,41150]])for(let s=a+r()*160;s<b;s+=190+r()*260){const sg=r()<.5?-1:1,te=r()<.24,o0=E+(te?13:8)+r()*16,n=te?6:3+(r()*4|0);
    for(let i=0;i<n;i++)for(let k=0;k<(te?1:3);k++){const q=s+(te?r()*46:i*13+r()*2.5),o=o0+(te?r()*22:k*15+r()*2.5);if(!nyilt(q))continue;const m=C.sampleAt(q),x=m.pos.x+m.side.x*sg*o,z=m.pos.z+m.side.z*sg*o;if(!jo(x,z,2))continue;
      (te?T.kis[r()<.6?"tehen_a":"tehen_b"]:B).push({x,z,y:0,rot:r()*6.28,s:te?.94+r()*.16:.82+r()*.34});T.foglalt.push({x,z,r:3});}}
}
export const mozdonyKozel=s=>{const d=Math.max(0,1-Math.abs(s-TS.gozos)/420);return d*d;};
