/* A valódi városi pályák saját építményei: kőrakpart és kikötői hajók, a monacói alagút, a Las Vegas-i rácstorony.
   A partvonal, az alagút és a tornyok helye a térképről való; a kidolgozásuk a játéké. */
import * as THREE from "three";
import {valosRacs,rakpart,RAK,vizTav,vizSzint,valosUt} from "./valos.js";
const zaj="float eh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n";
/* kőfal és járólap a világkoordinátákból: nem ismétlődik, nincs hozzá kép */
export function koAnyag(o={}){const m=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.86,side:THREE.DoubleSide,...o});
  m.onBeforeCompile=s=>{s.vertexShader="varying vec3 vKo;varying vec3 vKn;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vKo=(modelMatrix*vec4(position,1.)).xyz;vKn=mat3(modelMatrix)*normal;");
    s.fragmentShader="varying vec3 vKo;varying vec3 vKn;\n"+zaj+s.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
{vec3 n=normalize(vKn);float all=step(abs(n.y),.6);vec2 t=normalize(vec2(-n.z,n.x)+1e-5);vec2 q=all>.5?vec2(dot(vKo.xz,t)/1.9,vKo.y/.62):vKo.xz/1.5;q.x+=.5*mod(floor(q.y),2.);
 vec2 f=fract(q),w=max(fwidth(q),vec2(.001));vec2 e=smoothstep(vec2(.012),vec2(.012)+w*1.5,f)*smoothstep(vec2(.012),vec2(.012)+w*1.5,1.-f);float k=clamp(1.-max(w.x,w.y)*1.7,0.,1.);
 float h=eh(floor(q)+floor(n.xz*7.));diffuseColor.rgb*=mix(1.,(.72+.28*min(e.x,e.y))*(.86+.24*h),k);diffuseColor.rgb*=.93+.10*eh(floor(vKo.xz*7.)+floor(vKo.y*9.))*k;}`);};
  m.customProgramCacheKey=()=>"varosKo";return m;}
/* a partvonal szakaszai: a vízszintes távolságmező nulla vonala */
let vonal=null;
function part(){
  const G=valosRacs();if(!G||!G.sf)return[];const L=10,ki=[],nx=Math.floor((G.X1-G.X0)/L),nz=Math.floor((G.Z1-G.Z0)/L),a=[];for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++)a.push(vizTav(G.X0+i*L,G.Z0+j*L));
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const w=nx+1,v=[a[j*w+i],a[j*w+i+1],a[(j+1)*w+i+1],a[(j+1)*w+i]],m=(v[0]>0)+(v[1]>0)+(v[2]>0)+(v[3]>0);if(!m||m===4)continue;const x=G.X0+i*L,z=G.Z0+j*L;if(!rakpart(x+L/2,z+L/2))continue;
    const S=[[x,z],[x+L,z],[x+L,z+L],[x,z+L]],p=[];for(let k=0;k<4;k++){const u=v[k],q=v[(k+1)%4];if(u>0!==q>0){const t=u/(u-q),A=S[k],B=S[(k+1)%4];p.push([A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t]);}}
    for(let k=0;k+1<p.length;k+=2){let A=p[k],B=p[k+1];const dx=B[0]-A[0],dz=B[1]-A[1],l=Math.hypot(dx,dz);if(l<.05)continue;/* a víz mindig az A->B jobb oldalán */if(vizTav((A[0]+B[0])/2-dz/l*2,(A[1]+B[1])/2+dx/l*2)<vizTav((A[0]+B[0])/2+dz/l*2,(A[1]+B[1])/2-dx/l*2)){const t=A;A=B;B=t;}ki.push([A,B,l]);}}
  return ki;}
const be=(x,z)=>{const e=5,gx=vizTav(x+e,z)-vizTav(x-e,z),gz=vizTav(x,z+e)-vizTav(x,z-e),l=Math.hypot(gx,gz)||1;return[-gx/l,-gz/l];}; /* a szárazföld felé */
export function rakpartFal(C){
  const S=part().filter(s=>C.tav(s[0][0],s[0][1])<1300);vonal=null;if(!S.length)return null;const p=[],n=[],c=[],ix=[],tri=(P,N,sz)=>{const v=p.length/3;for(const q of P){p.push(...q);n.push(...N);c.push(...sz);}ix.push(v,v+1,v+2,v,v+2,v+3);};
  for(const[A,B]of S){const v=vizSzint((A[0]+B[0])/2,(A[1]+B[1])/2);if(v<-900)continue;const y=v+RAK,l=Math.hypot(B[0]-A[0],B[1]-A[1]),N=[-(B[1]-A[1])/l,0,(B[0]-A[0])/l],a=be(...A),b=be(...B),
      sz=(q,d)=>{let w=9.5;const t=C.tav(q[0],q[1]);if(t<C.ut+w+3)w=Math.max(1.1,Math.min(w,t-C.ut-1.5));while(w>1.2&&vizTav(q[0]+d[0]*w,q[1]+d[1]*w)>-w*.55)w*=.7;return w;},wa=sz(A,a),wb=sz(B,b),P=(q,d,w,h)=>[q[0]+d[0]*w,y+h,q[1]+d[1]*w];
    tri([[A[0],v-3,A[1]],[B[0],v-3,B[1]],[B[0],y+.16,B[1]],[A[0],y+.16,A[1]]],N,[.40,.375,.33]);
    tri([P(A,a,0,.16),P(B,b,0,.16),P(B,b,.8,.16),P(A,a,.8,.16)],[0,1,0],[.50,.475,.425]);tri([P(A,a,.8,.16),P(B,b,.8,.16),P(B,b,.8,-.1),P(A,a,.8,-.1)],[-N[0],0,-N[2]],[.42,.40,.355]);
    tri([P(A,a,.8,.04),P(B,b,.8,.04),P(B,b,wb,.04),P(A,a,wa,.04)],[0,1,0],[.40,.375,.335]);}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("normal",new THREE.Float32BufferAttribute(n,3));g.setAttribute("color",new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);
  const m=new THREE.Mesh(g,koAnyag());m.name="rakpart";m.receiveShadow=true;m.userData.noMerge=true;return m;}
/* A rakpartra farral kikötött jachtok, egymás mellett, átfedés nélkül */
const KIKOTO={monaco:{n:190,kis:70,tav:950}};
export function kikotoHajok(id,r,b,low){
  const K=KIKOTO[id];if(!K)return;const S=part(),H=[],R=new Map(),kulcs=(x,z)=>Math.floor(x/12)*9973+Math.floor(z/12),foglalt=(x,z,q)=>{for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const o of R.get(kulcs(x+i*12,z+j*12))||[])if(Math.hypot(o[0]-x,o[1]-z)<o[2]+q)return true;return false;};
  const vedett=(x,z,nx,nz)=>{for(const f of[0,.5,-.5]){const c=Math.cos(f),q=Math.sin(f);let van=false;for(let l=30;l<430;l+=18)if(vizTav(x+(nx*c-nz*q)*l,z+(nz*c+nx*q)*l)<0){van=true;break;}if(!van)return false;}return true;}; /* nyílt tenger felé nem áll hajó */
  for(let i=S.length-1;i>0;i--){const j=Math.floor(r()*(i+1)),t=S[i];S[i]=S[j];S[j]=t;}
  for(const[A,B]of S){if(H.length>=(low?K.kis:K.n))break;const l=Math.hypot(B[0]-A[0],B[1]-A[1]),nx=-(B[1]-A[1])/l,nz=(B[0]-A[0])/l;
    for(const t of l>7?[.25,.75]:[.5]){const x=A[0]+(B[0]-A[0])*t,z=A[1]+(B[1]-A[1])*t,d=valosUt(x,z)[0];if(d>K.tav)continue;const q=r(),h=q<.16?1.9:q<.5?1.25:.72,hossz=25*h,sz=3.1*h,kx=x+nx*(hossz/2+2.5),kz=z+nz*(hossz/2+2.5);
      if(!vedett(kx,kz,nx,nz)||vizTav(x+nx*(hossz+5),z+nz*(hossz+5))<7||vizTav(kx,kz)<hossz*.35)continue;let ok=true;const kor=[];for(let e=-.42;e<=.43;e+=.21)kor.push([kx+nx*hossz*e,kz+nz*hossz*e,sz]);for(const o of kor)if(foglalt(...o)){ok=false;break;}if(!ok)continue;
      for(const o of kor){const k=kulcs(o[0],o[1]);if(!R.has(k))R.set(k,[]);R.get(k).push(o);}H.push(1);(q<.62?b.jacht:b.vitorlas).push({x:kx,z:kz,y:vizSzint(kx,kz),rot:Math.atan2(nx,nz),s:h*(q<.62?1:1.15),c:[0xf4f6f8,0xf4f6f8,0x1d3f66,0xe6dcc8][Math.floor(r()*4)]});}}}
/* alagútkapu homloklapja: zsaluzott beton, fedkő, boltív-keret, korom az ív fölött és tábla (W x 14,4 m) */
function kapuKep(W,iv){
  const c=document.createElement("canvas");c.width=1024;c.height=512;const x=c.getContext("2d"),X=q=>(q/W+.5)*1024,Y=q=>512-(q+5)/14.4*512,r=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(411),rg=(a,b,d,q)=>`rgba(${a},${b},${d},${q})`;
  x.fillStyle="#8d8679";x.fillRect(0,0,1024,512);for(let y=-5;y<9.4;y+=.6){x.fillStyle=rg(20,18,14,.05+r()*.08);x.fillRect(0,Y(y),1024,1.5);x.fillStyle=r()<.5?rg(255,250,235,.035):rg(20,18,14,.05);x.fillRect(0,Y(y+.6),1024,21);}
  for(let q=-W/2;q<W/2;q+=2.4){x.fillStyle=rg(20,18,14,.30);x.fillRect(X(q),0,2,512);x.fillStyle=rg(255,250,235,.12);x.fillRect(X(q)+2,0,1,512);for(let y=-4;y<9;y+=1.8){x.fillStyle=rg(20,18,14,.35);x.beginPath();x.arc(X(q+.5),Y(y),2.2,0,7);x.arc(X(q+1.9),Y(y),2.2,0,7);x.fill();}}
  for(let i=0;i<150;i++){const a=r()*1024,h=30+r()*170,b=Y(8.8),g=x.createLinearGradient(0,b,0,b+h);g.addColorStop(0,rg(38,32,24,.10+r()*.16));g.addColorStop(1,rg(38,32,24,0));x.fillStyle=g;x.fillRect(a,b,1+r()*5,h);}
  const ut=()=>{x.beginPath();iv.forEach(([a,b],i)=>i?x.lineTo(X(a),Y(b)):x.moveTo(X(a),Y(b)));};x.lineJoin="round";
  for(const[w,a]of[[150,.10],[100,.13],[60,.18]]){x.strokeStyle=rg(16,14,12,a);x.lineWidth=w;ut();x.stroke();}
  x.strokeStyle="#5d574d";x.lineWidth=46;ut();x.stroke();x.strokeStyle="#b3ab9b";x.lineWidth=36;ut();x.stroke();x.strokeStyle=rg(255,250,238,.25);x.lineWidth=2;ut();x.stroke();
  x.fillStyle="#b6ae9f";x.fillRect(0,0,1024,Y(8.75));x.fillStyle=rg(16,14,12,.55);x.fillRect(0,Y(8.75),1024,6);
  const a=X(-3.3),b=Y(8.35),w=X(3.3)-a,h=Y(7.55)-b;x.fillStyle="#0e1a30";x.fillRect(a,b,w,h);x.strokeStyle="#d9b469";x.lineWidth=2;x.strokeRect(a+3,b+3,w-6,h-6);x.fillStyle="#f3ead6";x.font=`700 ${h*.62|0}px Georgia,serif`;x.textAlign="center";x.textBaseline="middle";x.fillText("TUNNEL · MONTE-CARLO",a+w/2,b+h*.54,w-22);
  const T=new THREE.CanvasTexture(c);T.colorSpace=THREE.SRGBColorSpace;T.anisotropy=8;return T;}
/* alagútfal: zománcozott panelek és bennük a lámpák meleg fényfoltja; u: egy lámpaköz (5,2 m), v: a boltív a bal lábától a jobbig */
let falA=null;
function falAnyag(){
  if(falA&&falA.map.image&&falA.map.image.width>2)return falA; /* pályaváltáskor a takarító kiüríti a képét, olyankor újra megrajzoljuk */
  const kep=(f)=>{const c=document.createElement("canvas");c.width=256;c.height=512;f(c.getContext("2d"));const T=new THREE.CanvasTexture(c);T.colorSpace=THREE.SRGBColorSpace;T.wrapS=THREE.RepeatWrapping;T.anisotropy=8;return T;},r=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(733),t=(n,a)=>`rgba(${n},${n},${n},${a})`;
  const map=kep(x=>{x.fillStyle="#e9e6dd";x.fillRect(0,0,256,512);for(const o of[0,1])for(let j=0;j<6;j++){const y=o?512-(j+1)*28:j*28;for(let i=0;i<2;i++){x.fillStyle=t(r()<.5?0:255,.03+r()*.05);x.fillRect(i*128,y,128,28);x.fillStyle=t(0,.42);x.fillRect(i*128,y,1.6,28);x.fillStyle=t(255,.4);x.fillRect(i*128+2,y,1,28);}x.fillStyle=t(0,.34);x.fillRect(0,y,256,1.4);}
    x.fillStyle="#b9b2a4";x.fillRect(0,168,256,176);for(let i=0;i<260;i++){x.fillStyle=t(r()<.6?0:255,.03+r()*.05);x.fillRect(r()*256,168+r()*170,10+r()*60,1+r()*4);}x.fillStyle=t(0,.5);x.fillRect(0,166,256,3);x.fillRect(0,343,256,3);x.fillRect(0,168,2,176);
    for(const[a,b]of[[0,74],[512,438]]){const g=x.createLinearGradient(0,a,0,b);g.addColorStop(0,"rgba(26,22,17,.80)");g.addColorStop(.5,"rgba(26,22,17,.34)");g.addColorStop(1,"rgba(26,22,17,0)");x.fillStyle=g;x.fillRect(0,Math.min(a,b),256,74);}
    for(let i=0;i<70;i++){const o=r()<.5,h=20+r()*70;x.fillStyle=`rgba(50,42,30,${.04+r()*.08})`;x.fillRect(r()*256,o?90+r()*60:512-150-r()*60,1+r()*2,h*.5);}}),
   feny=kep(x=>{x.fillStyle="#000";x.fillRect(0,0,256,512);x.globalCompositeOperation="lighter";for(const y of[132,380])for(const q of[-256,0,256]){x.save();x.translate(128+q,y);x.scale(1,.78);const g=x.createRadialGradient(0,0,4,0,0,150);g.addColorStop(0,"rgba(255,206,138,.95)");g.addColorStop(.35,"rgba(226,160,92,.42)");g.addColorStop(1,"rgba(120,70,30,0)");x.fillStyle=g;x.fillRect(-160,-160,320,320);x.restore();}});
  falA=new THREE.MeshStandardMaterial({map,emissiveMap:feny,emissive:0xffffff,emissiveIntensity:.42,vertexColors:true,roughness:.42,side:THREE.DoubleSide});falA.userData.shared=true;return falA;}
/* Alagút a pálya vonalán: boltozott, fénysoros belső, kő külső héj, két kapu. C: {sampleAt, s0, s1, w: belső félszélesség} */
export function alagut(C){
  const G=new THREE.Group(),n=Math.max(2,Math.round((C.s1-C.s0)/4)),w=C.w,B=[[-w,-.4],[-w,1.1],[-w,4.3],[-w+.5,5.5],[-w+1.6,6.35],[-w+3.6,6.9],[0,7.25],[w-3.6,6.9],[w-1.6,6.35],[w-.5,5.5],[w,4.3],[w,1.1],[w,-.4]],K=[[-w-1.3,-6],[-w-1.3,8.6],[w+1.3,8.6],[w+1.3,-6]],
    M=Array.from({length:n+1},(_,i)=>C.sampleAt(C.s0+(C.s1-C.s0)*i/n)),P=(m,o,y)=>[m.pos.x+m.side.x*o,m.pos.y+y,m.pos.z+m.side.z*o],
    test=(pr,szin,be)=>{const p=[],c=[],ix=[],uv=[],q=pr.length-1,iv=[0];for(let e=0;e<q;e++)iv.push(iv[e]+Math.hypot(pr[e+1][0]-pr[e][0],pr[e+1][1]-pr[e][1]));for(let e=0;e<q;e++)for(let i=0;i<=n;i++){for(const k of[e,e+1]){p.push(...P(M[i],...pr[k]));c.push(...szin(e,k,i));uv.push(((C.s1-C.s0)*i/n-3)/5.2+.5,iv[k]/iv[q]);}if(i){const v=e*(n+1)*2+(i-1)*2;be?ix.push(v,v+1,v+2,v+1,v+3,v+2):ix.push(v,v+2,v+1,v+1,v+2,v+3);}}
      const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("color",new THREE.Float32BufferAttribute(c,3));if(be)g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;};
  const bent=new THREE.Mesh(test(B,(e,k,i)=>{const q=Math.min(i,n-i)*4,f=.34+.66*Math.exp(-q/13);return[.62*f,.60*f,.55*f];},1),falAnyag());bent.name="alagut";bent.receiveShadow=true;
  const kint=new THREE.Mesh(test(K,()=>[.46,.43,.38],0),koAnyag());kint.name="alagutHej";kint.castShadow=kint.receiveShadow=true;
  G.add(bent,kint);
  /* két fénysor a boltozat vállán, köztük a menekülőút zöld lámpái */
  const F=[],Z=[],D=new THREE.Object3D();for(let s=C.s0+3;s<C.s1-2;s+=5.2){const m=C.sampleAt(s),a=Math.atan2(m.tan.x,m.tan.z);for(const o of[-1,1])F.push([P(m,o*(w-2.3),6.33),a,o]);if(Math.round((s-C.s0)/5.2)%8===3)Z.push([P(m,w-.08,2.5),a,1]);}
  const sor=(g,mat,l,dol)=>{const I=new THREE.InstancedMesh(g,mat,l.length);l.forEach(([p,a,o],i)=>{D.position.set(...p);D.rotation.set(0,a,0,"YXZ");if(dol)D.rotateZ(-o*.42);D.updateMatrix();I.setMatrixAt(i,D.matrix);});I.computeBoundingSphere();I.userData.noMerge=true;G.add(I);};
  const fm=new THREE.MeshBasicMaterial({color:0xffe6bd});fm.color.multiplyScalar(2.6);const zm=new THREE.MeshBasicMaterial({color:0x2fe08a});zm.color.multiplyScalar(1.4);sor(new THREE.BoxGeometry(.42,.10,3.1),fm,F,1);sor(new THREE.BoxGeometry(.06,.34,.9),zm,Z,0);
  /* fényfoltok a falon és az úton: halvány, összeadódó sávok */
  /* kapuk: a külső téglalap és a belső boltív közötti kőlap */
  let kepL=null;for(const[m,ir]of[[M[0],-1],[M[n],1]]){const s=new THREE.Shape([[-w-2.2,-5],[-w,-5],...B.slice(1,-1),[w,-5],[w+2.2,-5],[w+2.2,9.4],[-w-2.2,9.4]].map(q=>new THREE.Vector2(...q))); /* egyetlen körvonal: kivágásként az ív a lap aljánál kilógott, és a kapu nem rajzolódott ki */
    const g=new THREE.ExtrudeGeometry(s,{depth:1.1,bevelEnabled:false});g.translate(0,0,-.55);const c=new Float32Array(g.attributes.position.count*3);for(let i=0;i<c.length;i+=3){c[i]=.44;c[i+1]=.41;c[i+2]=.36;}g.setAttribute("color",new THREE.BufferAttribute(c,3));
    const o=new THREE.Mesh(g,koAnyag());o.position.copy(m.pos);const f=new THREE.Vector3(m.side.x,0,m.side.z).normalize();o.rotation.y=Math.atan2(-f.z,f.x);o.castShadow=true;o.name="alagutKapu";o.userData.noMerge=true;G.add(o);
    const W=2*w+4.4,sg=new THREE.ShapeGeometry(s),u=sg.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,(i=>(ir*Math.sign(f.z*m.tan.x-f.x*m.tan.z)||1)>0?-i:i)(sg.attributes.position.getX(i))/W+.5,(sg.attributes.position.getY(i)+5)/14.4);
    const h=new THREE.Mesh(sg,new THREE.MeshStandardMaterial({map:kepL||(kepL=kapuKep(W,B.slice(1,-1))),roughness:.88,side:THREE.DoubleSide}));h.position.copy(m.pos);h.position.x+=m.tan.x*ir*.57;h.position.z+=m.tan.z*ir*.57;h.rotation.y=o.rotation.y;h.receiveShadow=true;h.name="alagutHomlok";h.userData.noMerge=true;G.add(h);}
  for(const o of[bent,kint])o.userData.noMerge=true;return G;}
/* Rácsos vastorony a valódi arányaival: négy ívelt láb, három terasz, aranyfény */
export function eiffel(h,ejjel){
  const G=new THREE.Group();G.name="eiffel";const L=(t,l)=>{for(let i=0;i+1<l.length;i++)if(t<=l[i+1][0]){const u=(t-l[i][0])/(l[i+1][0]-l[i][0]);return l[i][1]+(l[i+1][1]-l[i][1])*u;}return l[l.length-1][1];},
    KI=[[0,.193],[.06,.168],[.12,.143],[.177,.118],[.25,.088],[.32,.066],[.357,.057],[.45,.041],[.56,.029],[.70,.0195],[.85,.0125],[.91,.0105]],BE=[[0,.116],[.06,.101],[.12,.085],[.177,.068],[.25,.045],[.32,.024],[.357,.014],[.42,0]];
  const c=document.createElement("canvas");c.width=c.height=128;const x=c.getContext("2d");x.clearRect(0,0,128,128);x.strokeStyle="#fff";x.lineCap="square";x.lineWidth=13;x.strokeRect(0,0,128,128);x.lineWidth=8;for(const[a,b,d,e]of[[0,0,128,128],[128,0,0,128]]){x.beginPath();x.moveTo(a,b);x.lineTo(d,e);x.stroke();}x.lineWidth=5;x.beginPath();x.moveTo(0,64);x.lineTo(128,64);x.stroke();
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;t.colorSpace=THREE.SRGBColorSpace;
  const m=new THREE.MeshStandardMaterial({color:0x8a6a40,map:t,alphaMap:null,transparent:false,alphaTest:.32,side:THREE.DoubleSide,roughness:.6,metalness:.4,emissive:0xffa53a,emissiveMap:t,emissiveIntensity:ejjel?1.15:.05}),
    tm=new THREE.MeshStandardMaterial({color:0x7a5c38,roughness:.6,metalness:.4,emissive:0xffb455,emissiveIntensity:ejjel?.75:.03}),p=[],uv=[],ix=[];
  /* egy vízszintesen (x0..x1, z0..z1) fekvő négyzetes szár oldalai két szint között */
  const szar=(q0,q1,y0,y1)=>{for(let k=0;k<4;k++){const a=q0[k],b=q0[(k+1)%4],d=q1[(k+1)%4],e=q1[k],w=Math.hypot(b[0]-a[0],b[1]-a[1]),v=p.length/3,n=Math.max(1,Math.round(w/(h*.030)));p.push(a[0],y0,a[1],b[0],y0,b[1],d[0],y1,d[1],e[0],y1,e[1]);const V0=y0/(h*.030),V1=y1/(h*.030);uv.push(0,V0,n,V0,n,V1,0,V1);ix.push(v,v+1,v+2,v,v+2,v+3);}};
  const sz=[0,.03,.06,.09,.12,.15,.177,.21,.25,.29,.32,.357,.40,.42,.47,.52,.56,.63,.70,.78,.85,.91];
  for(let i=0;i+1<sz.length;i++){const a=sz[i],b=sz[i+1],ka=L(a,KI)*h,kb=L(b,KI)*h,ba=a<.42?L(a,BE)*h:0,bb=b<.42?L(b,BE)*h:0;
    if(a<.4199)for(const u of[-1,1])for(const v of[-1,1])szar([[u*ba,v*ba],[u*ka,v*ba],[u*ka,v*ka],[u*ba,v*ka]],[[u*bb,v*bb],[u*kb,v*bb],[u*kb,v*kb],[u*bb,v*kb]],a*h,b*h);
    else szar([[-ka,-ka],[ka,-ka],[ka,ka],[-ka,ka]],[[-kb,-kb],[kb,-kb],[kb,kb],[-kb,kb]],a*h,b*h);}
  /* a lábak közti ívek */
  for(let o=0;o<4;o++){const N=18,R=h*.122,C2=Math.cos(o*Math.PI/2),S2=Math.sin(o*Math.PI/2);for(let i=0;i<N;i++){const f=k=>{const a=Math.PI*k/N,q=[];for(const r of[R,R*1.13]){const u=Math.cos(a)*r*.95,y=h*.035+Math.sin(a)*r*.98,z=L(Math.min(.177,y/h),KI)*h*1.005;q.push([u*C2+z*S2,y,-u*S2+z*C2]);}return q;},a=f(i),b=f(i+1),v=p.length/3;p.push(...a[0],...b[0],...b[1],...a[1]);uv.push(i,0,i+1,0,i+1,1,i,1);ix.push(v,v+1,v+2,v,v+2,v+3);}}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();const R=new THREE.Mesh(g,m);R.castShadow=true;R.userData.noMerge=true;G.add(R);
  const d=(y,w,v)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(w*h,v*h,w*h),tm);q.position.y=y*h;G.add(q);};d(.177,.262,.017);d(.190,.246,.010);d(.357,.140,.013);d(.368,.128,.009);d(.905,.036,.010);d(.918,.026,.018);for(const u of[-1,1])for(const v of[-1,1]){const q=new THREE.Mesh(new THREE.BoxGeometry(.092*h,.022*h,.092*h),new THREE.MeshStandardMaterial({color:0xb8a888,roughness:.9}));q.position.set(u*.155*h,.008*h,v*.155*h);G.add(q);}
  const cs=new THREE.Mesh(new THREE.CylinderGeometry(.0022*h,.006*h,.075*h,8),tm);cs.position.y=.964*h;G.add(cs);return G;}
