/* Rio útja: a hét alagút, a Joá tengerparti viaduktja, a felüljáró, korlátok, betonfalak, hullámmintás kőmozaik járda, útfestés. */
import * as THREE from "three";
import {RALAG,RS,RFEL} from "./rio-palya.js";
import {huzott} from "./garda.js";
import {kep,zaj,sm,sav,LEG,LEGF,LEGU} from "./garda-kozos.js";
import {epit} from "./dolomiti.js";
import {hegyAnyag} from "./dolomiti-kozos.js";
import {any,E,L,alag,alagI,hid,HIDAK,felul,rajz,sok,savok} from "./rio-kozos.js";
const D2=THREE.DoubleSide;
/* mennyire vagyunk alagútban: 0..1 */
export const bent=s=>{let k=0;for(const[a,b]of RALAG)if(s>a-2&&s<b+2)k=Math.max(k,sm(a-1,a+16,s)*(1-sm(b-16,b+1,s)));return k;};
const FOK={value:0};export const alagutFeny=b=>{FOK.value=b;};
/* a felüljáró hídnyílása a Barata Ribeiro fölött */
const NY0=72228-17,NY1=72228+17;
/* ---------- a domborzat igazítása: az alagutak fölött ép a hegy, a hidak alatt süllyed ---------- */
export function talajmunka(C,T){
  const P=C.samples,sl=C.segLen,CG=48,al=new Map(),hi=new Map(),be=(m,q,R)=>{const p=P[q];for(let i=Math.floor((p.x-R)/CG);i<=Math.floor((p.x+R)/CG);i++)for(let j=Math.floor((p.z-R)/CG);j<=Math.floor((p.z+R)/CG);j++){const k=i*100003+j,c=m.get(k);c?c.push(q):m.set(k,[q]);}};
  const kod=new Uint8Array(C.N);for(let q=0;q<C.N;q++){const s=q*sl;kod[q]=alag(s)?1:hid(s,2)?2:felul(s)?3:0;}
  for(const[a,b]of RALAG)for(let q=Math.ceil(a/sl);q*sl<b;q++)be(al,q,34);
  for(let q=0;q<C.N;q++)if(kod[q]>1)be(hi,q,40);
  const leg=(m,x,z)=>{const l=m.get(Math.floor(x/CG)*100003+Math.floor(z/CG));if(!l)return null;let b=1e12,bi=-1;for(const q of l){const d=(P[q].x-x)**2+(P[q].z-z)**2;if(d<b){b=d;bi=q;}}return[Math.sqrt(b),bi];};
  T.alagq=q=>kod[q]===1;T.leer=q=>kod[q]>1;T.nyitott=s=>{const q=Math.min(C.N-1,Math.floor(T.s2(s)/sl));return kod[q]>0;};T.falas=s=>kod[Math.min(C.N-1,Math.floor(T.s2(s)/sl))]>0;
  /* a felüljáró alatti utca szintje: a feljárók két vége között */
  const y0=C.sampleAt(RFEL[0]).pos.y,y1=C.sampleAt(RFEL[1]).pos.y;T.utca=s=>y0+(y1-y0)*(s-RFEL[0])/(RFEL[1]-RFEL[0]);
  T.arok=(x,z,y)=>{const a=leg(al,x,z);if(a&&a[0]<34){const q=a[1],s=q*sl,i=alagI(s);if(i>=0){const[A,B]=RALAG[i],m=C.tangents[q],e=(x-P[q].x)*m.x+(z-P[q].z)*m.z,k=s+e;if(k>A&&k<B)y=Math.max(y,P[q].y+8.9-Math.max(0,a[0]-12)*.55);}}
    const h=leg(hi,x,z);if(h&&h[0]<40){const q=h[1],p=P[q].y,d=h[0];if(kod[q]===3){if(d<14)y=Math.min(y,T.utca(q*sl)-.35);}else{const i=HIDAK.find(([a,b])=>q*sl>a-3&&q*sl<b+3)||[0,0],k=sm(0,22,Math.min(q*sl-i[0],i[1]-q*sl));y=Math.min(y,p-.8-4.4*k+Math.max(0,d-10)*1.5);}}
    return y;};
  T.szoknya=(x,z,y,le)=>{const a=leg(al,x,z);return a&&a[0]<34?Math.min(le,Math.max(.3,y-P[a[1]].y-7.3)):le;}; // a boltozat teteje 6,85 m
  /* az alagút fölött álló fa, bokor, ember a hegyre kerül, nem a kapuban futó út szintjére (T.ut az alagutat nem látja) */
  const fold=T.fold;T.fold=(x,z)=>{const a=leg(al,x,z);if(a&&a[0]<34){const q=a[1],m=C.tangents[q],s=q*sl,i=alagI(s),k=s+(x-P[q].x)*m.x+(z-P[q].z)*m.z;if(i>=0&&k>RALAG[i][0]&&k<RALAG[i][1])return T.Hr(x,z);}return fold(x,z);};
  /* a kapuk körül kihagyott háromszögek: itt a homlokfal és a boltozat dombja zár */
  const KA=RALAG.flatMap(([a,b])=>[[C.sampleAt(a),1],[C.sampleAt(b),-1]]);
  T.lyuk=(x,z,c=0)=>{for(const[m,e]of KA){const dx=x-m.pos.x,dz=z-m.pos.z;if(dx*dx+dz*dz>3000)continue;const l=(dx*m.tan.x+dz*m.tan.z)*e;
      if(l<-5.4){/* a kapu elé nyúló mező, amelynek egyik sarka már a boltozat fölé emelt hegyen ül: kúpként állna az úton */
        if(l>-c&&[-1,1].some(i=>[-1,1].some(j=>{const X=dx+i*c/2,Z=dz+j*c/2;return(X*m.tan.x+Z*m.tan.z)*e>-.5&&Math.abs(X*m.side.x+Z*m.side.z)<17;})))return true;continue;}
      if(l>42)continue;const q=leg(al,x,z);let d=Math.abs(dx*m.side.x+dz*m.side.z);if(q&&l>4)d=q[0];if(d<15)return true;}return false;};
}
/* ---------- alagutak ---------- */
export function alagutak(C,T){
  const{low}=C;
  const fal=any("fal",()=>new THREE.ShaderMaterial({side:D2,
    vertexShader:"varying vec2 vQ;void main(){vQ=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`varying vec2 vQ;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float z(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){float s=vQ.x,a=vQ.y,d=(fract(s/15.)-.5)*15.,n=z(vQ*vec2(.35,.9))*.6+z(vQ*vec2(1.9,3.1))*.4;
  float fe=exp(-d*d*.034)*exp(-abs(a-10.)*.27);vec3 lam=vec3(1.,.72,.40);
  float cs=smoothstep(2.75,2.8,a)*(1.-smoothstep(5.9,5.95,a));vec2 r=abs(fract(vec2(s/.6,a/.45))-.5);float fu=smoothstep(.485,.47,max(r.x,r.y));
  /* fölül nyers, lőtt gránit; alul csempe, zöld-sárga sávval */
  float k1=z(vQ*vec2(.8,1.1)),k2=z(vQ*vec2(2.7,3.3)+5.);vec3 ko=mix(vec3(.17,.15,.135),vec3(.42,.38,.34),k1*.6+k2*.5)*(.55+.75*n);
  vec3 c=mix(ko,vec3(.80,.79,.73)*(.80+.25*n)*mix(.55,1.,fu),cs);
  c=mix(c,vec3(.02,.36,.12),smoothstep(5.95,5.98,a)*(1.-smoothstep(6.16,6.19,a)));c=mix(c,vec3(.95,.66,.03),smoothstep(6.19,6.22,a)*(1.-smoothstep(6.32,6.35,a)));
  c*=1.-.62*(1.-smoothstep(2.8,4.4,a))*n;float t=smoothstep(.93,.97,abs(fract(s/7.5)-.5)*2.);c*=1.-.45*t*(1.-cs);
  c*=lam*(.10+1.55*fe);
  float q=abs(fract(s/7.5)-.5)*7.5;c+=vec3(1.6,.75,.12)*smoothstep(.13,.05,length(vec2(q,a-1.55)));
  float m=(fract(s/45.)-.5)*45.;c+=vec3(.03,1.05,.42)*step(abs(m),.55)*step(abs(a-6.85),.18)*(.55+.6*step(.5,fract(m*1.7+.3)));
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`}));
  const PR=[[E+1.5,-.9],[E+1.5,.17],[8.85,.21],[9.15,1.5],[9.1,3],[8.35,4.7],[6.8,5.95],[4.2,6.65],[0,6.85]],add={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending};
  const tocsa=any("tocsa",()=>new THREE.ShaderMaterial({...add,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,side:D2,vertexShader:"varying vec2 vQ;void main(){vQ=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
     fragmentShader:"varying vec2 vQ;void main(){float d=(fract(vQ.x/15.)-.5)*15.;gl_FragColor=vec4(vec3(1.,.72,.40)*exp(-d*d*.03)*exp(-pow((vQ.y-1.6)*.34,2.))*.17,1.);}"})),
   nyilas=any("nyilas",()=>new THREE.ShaderMaterial({...add,side:D2,uniforms:{uK:FOK},vertexShader:"varying vec2 vQ;varying float vD;void main(){vQ=position.xy;vec4 v=modelViewMatrix*vec4(position,1.);vD=-v.z;gl_Position=projectionMatrix*v;}",
     fragmentShader:"uniform float uK;varying vec2 vQ;varying float vD;void main(){float r=length(vQ*vec2(.105,.17));gl_FragColor=vec4(vec3(1.10,1.0,.84)*uK*smoothstep(1.12,.35,r)*smoothstep(12.,70.,vD),1.);}"})),
   ko=any("homlok",()=>new THREE.MeshStandardMaterial({map:kep("kofal"),normalMap:kep("kofal-n",false),color:0xa9a196,roughness:.95,side:D2}));
  const l=[],kap=[];for(const[A,B]of RALAG){
    for(let s=A+.6;s<B-1;s+=64){const e=Math.min(B-.6,s+64);for(const sg of[-1,1]){const m=huzott(C,s,e,sg,PR,fal,{lep:2.5,uv:1,csak:1});m.name="rio-alagut";m.castShadow=m.receiveShadow=false;C.rangedAdd(m,900);
      const q=huzott(C,s,e,sg,[[E+1.5,.05],[0,.07]],tocsa,{lep:3,uv:1,csak:1});q.receiveShadow=q.castShadow=false;q.renderOrder=3;q.name="rio-alagutfeny";C.rangedAdd(q,700);}}
    for(let s=Math.ceil((A-7.5)/15)*15+7.5;s<B-3;s+=15){if(s<A+3)continue;const m=C.sampleAt(s);for(const x of[-4.6,4.6])l.push({x:m.pos.x+m.side.x*x,y:m.pos.y+6.36,z:m.pos.z+m.side.z*x,rot:Math.atan2(-m.tan.x,-m.tan.z)});}
    for(const s of[A+.3,B-.3]){const p=C.sampleAt(s),g=new THREE.Mesh(new THREE.PlaneGeometry(26,15),nyilas);g.position.set(p.pos.x,p.pos.y+2.6,p.pos.z);g.rotation.y=Math.atan2(-p.tan.x,-p.tan.z);g.renderOrder=6;g.name="rio-alagutkapu";g.userData.noMerge=true;C.rangedAdd(g,500);}
    /* kapu: homlokfal és a mögötte emelkedő domb, amely a kihagyott terepet fedi */
    for(const[S0,e]of[[A,1],[B,-1]]){const p0=C.sampleAt(S0);kap.push({x:p0.pos.x,y:p0.pos.y,z:p0.pos.z,rot:Math.atan2(-p0.tan.x*e,-p0.tan.z*e),s:1});
      const O=[0,4,8,11.5,15,19,23.5,28],TA=[.6,3,8,14,20,27,34,41,48,55],mag=(p,x,k)=>{const X=p.pos.x+p.side.x*x,Z=p.pos.z+p.side.z*x,a=Math.abs(x),h=T.H(X,Z)-p.pos.y;return a>27?h-1.4:Math.max(h+.12,7.9-Math.max(0,a-10.5)*.55+.4*zaj(X*.13,Z*.13)*sm(5,14,a))-(k===TA.length-1?1.2:0);};
      const g=[],a=[],q=[],ix=[],K=O.length;for(const sg of[-1,1]){const v0=g.length/3;TA.forEach((d,k)=>{const p=C.sampleAt(S0+e*d);for(const o of O){const x=sg*o,X=p.pos.x+p.side.x*x,Z=p.pos.z+p.side.z*x;g.push(X,p.pos.y+mag(p,x,k),Z);a.push(T.arany(X,Z),T.erdo(X,Z),1,0);q.push(0,0);}});
        for(let i=0;i<TA.length-1;i++)for(let j=0;j<K-1;j++){const v=v0+i*K+j;(sg*e>0)?ix.push(v,v+1,v+K,v+1,v+K+1,v+K):ix.push(v,v+K,v+1,v+1,v+K,v+K+1);}}
      epit(C,hegyAnyag(low),[[g,null,a,q,ix]],"dolomiti-alagutdomb",!low,low?1400:2600);
      const p=C.sampleAt(S0+e*.6),v=[],u=[],t=[];for(const sg of[-1,1]){const k=v.length/3,X=[[0,6.85],[4.2,6.65],[6.8,5.95],[8.35,4.7],[9.1,3],[9.15,-2],[12,-2],[15,-2],[19,-2],[23.5,-2],[27,-2]];X.forEach(([o,y0])=>{const y1=Math.max(mag(p,sg*o,0)+.35,o<16?8.6:-1.9);for(const y of[y0,y1]){v.push(p.pos.x+p.side.x*sg*o,p.pos.y+y,p.pos.z+p.side.z*sg*o);u.push(o*.24,y*.24);}});for(let i=0;i<X.length-1;i++){const w=k+i*2;t.push(w,w+1,w+2,w+1,w+3,w+2);}}
      const f=new THREE.BufferGeometry();f.setAttribute("position",new THREE.Float32BufferAttribute(v,3));f.setAttribute("uv",new THREE.Float32BufferAttribute(u,2));f.setIndex(t);f.computeVertexNormals();const m=new THREE.Mesh(f,ko);m.name="rio-homlokfal";m.receiveShadow=true;m.userData.noMerge=true;C.rangedAdd(m,1300);}}
  {const g=new THREE.BoxGeometry(.4,.12,1.7);sok(C,g,any("lampa",()=>new THREE.MeshBasicMaterial({color:new THREE.Color(4.2,2.9,1.5)})),l,700,"rio-alagutlampa");}
  if(C.hasModel("t_alagut_portal"))for(const k of kap)C.rangedAdd(C.modelMesh("t_alagut_portal",[k],{shadow:!low}),1400);
}
/* ---------- hidak: a Joá kétszintes viaduktja a sziklafal és a tenger között ---------- */
const festett=()=>any("fb",()=>{const t=rajz(512,64,(x,b,h)=>{for(let i=0;i<4;i++){x.fillStyle=i%2?"#d9d6cc":["#0b7038","#e3b510"][i>>1];x.fillRect(i*128,0,128,h);x.fillStyle="rgba(20,18,16,.75)";x.fillRect(i*128,0,3,h);}for(let i=0;i<900;i++){x.fillStyle="rgba("+(i%3?"30,26,22":"235,230,220")+","+(.03+.07*((i*37)%10)/10)+")";x.fillRect((i*97)%b,(i*53)%h,4+(i*31)%46,1+(i%3));}});t.wrapS=t.wrapT=THREE.RepeatWrapping;return new THREE.MeshStandardMaterial({map:t,roughness:.72,side:D2});});
const beton=()=>any("bt",()=>new THREE.MeshStandardMaterial({map:kep("concrete"),color:0xb9b4a8,roughness:.86,side:D2})),
 /* városi betonfalak: hullámmozaik, kék-fehér csempe, trópusi levelek és színes háromszögek váltakozó táblái */
 festmeny=()=>any("fm",()=>{const m=new THREE.MeshStandardMaterial({map:kep("concrete"),color:0xb9b4a8,roughness:.72,side:D2});m.onBeforeCompile=s=>{Object.assign(s.uniforms,LEGU);
  s.vertexShader="varying vec3 vWP;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vWP=position;");
  s.fragmentShader=LEGF+`vec3 pal(float k){k=fract(k)*6.;return k<1.?vec3(.90,.62,.06):k<2.?vec3(.85,.20,.16):k<3.?vec3(.05,.42,.55):k<4.?vec3(.88,.32,.50):k<5.?vec3(.10,.48,.22):vec3(.95,.88,.70);}
`+s.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
 {float X=vMapUv.x/.3,Y=vMapUv.y/.3,P=floor(X/26.),px=X-P*26.,tk=zh(vec2(P,3.7)),dv=length(vViewPosition),kz=smoothstep(130.,35.,dv);float be=smoothstep(.5,.54,px)*smoothstep(25.5,25.46,px)*smoothstep(.10,.13,Y)*smoothstep(1.08,1.05,Y);vec3 c;
  if(tk<.30){float f=abs(fract((Y+.13*sin(px*2.417))/.46)-.5)*2.;c=mix(vec3(.045),vec3(.82,.80,.75),smoothstep(.44,.56,f));c*=mix(1.,.80+.35*zh(floor(vec2(px,Y)/.045)),kz);}
  else if(tk<.55){vec2 t=vec2(px,Y)/.24,q=fract(t)-.5;float r=length(q),a=atan(q.y,q.x),mo=max(smoothstep(.055,.03,abs(r-.30-.09*cos(4.*a))),smoothstep(.13,.11,r));vec2 e=.5-abs(q);mo=max(mo,smoothstep(.17,.15,length(e)));c=mix(vec3(.80,.83,.82),vec3(.03,.14,.42),mix(.36,mo,kz));c*=mix(1.,(.88+.2*zh(floor(t)))*(1.-.5*smoothstep(.03,.01,min(e.x,e.y))),kz);}
  else if(tk<.80){c=mix(vec3(.015,.10,.095),vec3(.03,.17,.12),Y);for(int i=0;i<3;i++){float o=float(i),w=.95-.16*o;vec2 g=vec2(px/w+o*.37,0.);float id=floor(g.x),h=zh(vec2(id,o+P));vec2 q=vec2((fract(g.x)-.5)*w,Y-.42-.25*(h-.5));float a=1.57+(h-.5)*1.9;q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;float t=clamp(q.x/.92+.5,0.,1.),sz=.23*sin(3.1416*pow(t,.75)),le=smoothstep(.012,-.006,abs(q.y)-sz)*step(abs(q.x),.46);vec3 lc=h>.72?pal(h*9.):mix(vec3(.05,.34,.13),vec3(.36,.58,.12),fract(h*7.));lc*=.70+.45*step(0.,q.y);lc=mix(lc,lc*1.7+.05,kz*max(smoothstep(.012,.004,abs(q.y)),.6*smoothstep(.10,.04,abs(fract((q.x-abs(q.y)*.8)/.085)-.5))*.5));c=mix(c,lc,le);}}
  else{vec2 q=vec2(px,Y)*1.65,i=floor(q),f=fract(q);float t=zh(i+P)<.5?step(f.x,f.y):step(f.x+f.y,1.);c=pal(zh(i*1.7+t*3.1+P));float r=length(vec2(fract(px/3.2)-.5,Y/3.2-.17))*3.2;c=mix(c,pal(floor(r*5.)*.29+P*.13),step(r,.52));}
  diffuseColor.rgb=mix(diffuseColor.rgb,c*(.55+.75*diffuseColor.g/.5)*.92,be*(.93-.25*smoothstep(.55,.8,zz(vec2(X*.6,Y*2.)))));}`).replace("#include <fog_fragment>",LEG);};m.customProgramCacheKey=()=>"riofestmeny";return m;}),
 horgany=()=>any("h",()=>new THREE.MeshStandardMaterial({color:0xaab0b4,roughness:.40,metalness:.6,side:D2})),
 terko=()=>any("tk",()=>new THREE.MeshStandardMaterial({map:kep("kofal"),normalMap:kep("kofal-n",false),color:0x8f948a,roughness:.95,side:D2}));
export function hidak(C,T){
  const p=[],f=[],b=new THREE.BoxGeometry(1,1,1);for(const[A,B]of HIDAK){const kis=B-A<120,m=kis&&T.er(A,1)>60?terko():beton();
    for(let a=A-3;a<B+3;a+=117){const e=Math.min(B+3,a+117),o={tav:2600,lep:4.9,uv:.25};for(const sg of[-1,1]){
      huzott(C,a,e,sg,[[E+1.70,-.02],[E+1.84,.30],[E+1.94,.90],[E+2.16,.90],[E+2.20,.70],[E+2.24,-.04]],m,{...o,name:"rio-hidfal"});
      huzott(C,a,e,sg,[[E+2.2,-.02],[E+3.0,-.02],[E+3.06,.22],[E+3.36,.22],[E+3.36,-.80],[E+1.4,-1.15],[4.6,kis?-1.7:-2.9],[0,kis?-1.7:-2.9]],m,{...o,name:"rio-hidgerenda"});
      huzott(C,a,e,sg,[[E+3.16,1.0],[E+3.24,1.05],[E+3.24,1.12],[E+3.16,1.12]],horgany(),{...o,tav:500,name:"rio-hidkorlat"});}}
    for(let s=A+(kis?B-A:42)/2;s<B;s+=kis?1e9:42){const m=C.sampleAt(s),y0=Math.min(T.racs(m.pos.x,m.pos.z),-1.2),h=Math.min(90,m.pos.y-2.9-y0+2);if(h<3||kis)continue;const rot=Math.atan2(m.tan.x,m.tan.z);p.push({x:m.pos.x,y:m.pos.y-4.2-h/2,z:m.pos.z,rot,sx:5.4,sy:h,sz:2.1});f.push({x:m.pos.x,y:m.pos.y-3.6,z:m.pos.z,rot,sx:14.5,sy:1.7,sz:2.5});}}
  sok(C,b,beton(),p,2600,"rio-hidlab",1);sok(C,b,beton(),f,2600,"rio-hidlab",1);
  /* a felüljáró: feljárók töltésfallal, középen nyílás a keresztező útnak */
  const[A,B]=RFEL,ny=s=>s>NY0&&s<NY1;for(const[a,e]of[[A,NY0],[NY0,NY1],[NY1,B]])for(const sg of[-1,1]){const o={tav:1500,lep:4.9,uv:.25};
    huzott(C,a,e,sg,[[E+1.70,-.02],[E+1.84,.30],[E+1.94,.90],[E+2.16,.90],[E+2.24,-.04],[E+2.5,-.05],[E+2.5,-.9]],beton(),{...o,name:"rio-hidfal"});
    ny((a+e)/2)?huzott(C,a,e,sg,[[E+2.5,-.9],[5,-1.35],[0,-1.35]],beton(),{...o,name:"rio-hidgerenda"}):huzott(C,a,e,sg,s=>[[E+2.45,-.85],[E+2.45,Math.min(-.9,T.utca(s)-C.sampleAt(s).pos.y-1)]],terko(),{...o,uv:.24,name:"rio-toltesfal"});}
  for(const[s,e]of[[NY0,1],[NY1,-1]]){const m=C.sampleAt(s),y=T.utca(s)-1,h=m.pos.y-1-y;sok(C,b,terko(),[{x:m.pos.x-m.tan.x*e*.5,y:y+h/2,z:m.pos.z-m.tan.z*e*.5,rot:Math.atan2(m.tan.x,m.tan.z),sx:E*2+5,sy:h,sz:1}],1200,"rio-hidfo");}
}
/* ---------- járdaburkolatok: portugál kőmozaik ---------- */
const kocka=(x,b,szin)=>{const d=x.getImageData(0,0,b,b),q=d.data,r=8;for(let j=0;j<b;j++)for(let i=0;i<b;i++){const ci=Math.floor(i/r),cj=Math.floor(j/r),f=szin((ci+.5)*r/b,(cj+.5)*r/b),h=Math.sin(ci*12.98+cj*78.23)*43758.5,z=h-Math.floor(h),fu=(i%r===0||j%r===0)?.62:1,v=(f?38+z*26:205+z*42)*fu,o=(j*b+i)*4;q[o]=v;q[o+1]=v*(f?1:.985);q[o+2]=v*(f?1.02:.93);q[o+3]=255;}x.putImageData(d,0,0);};
const mozaik=(nev,fn)=>any(nev,()=>{const t=rajz(512,512,(x,b)=>kocka(x,b,fn));t.wrapS=t.wrapT=THREE.RepeatWrapping;return new THREE.MeshStandardMaterial({map:t,color:0xf2efe8,roughness:.62,side:D2});});
const S6=Math.PI*2,hullam=()=>mozaik("mh",(u,v)=>Math.sin(S6*(v+.27*Math.sin(S6*u)))>0),
 kocka2=()=>mozaik("mk",(u,v)=>{const a=(u*2)%1,b=(v*2)%1,k=(Math.floor(u*2)+Math.floor(v*2))%2,d=Math.max(Math.abs(a-.5),Math.abs(b-.5));return d<.13||(k?d>.24&&d<.36:Math.abs(a-.5)+Math.abs(b-.5)<.30&&d>.2);}),
 sima=()=>mozaik("ms",(u,v)=>Math.abs(((u*2)%1)-.5)+Math.abs(((v*2)%1)-.5)<.11);
export const setany=(s,T)=>{/* a tengerparti sétány oldala: 1, -1 vagy 0 */for(const sg of[1,-1])if(T.part(s,sg)&&T.ten(s,sg)<200)return sg;return 0;};
export function utkepzes(C,T){
  const{sideSpot,curv,signedCurv,segLen,N,low}=C,St=C.stats.dolomiti,VAR=(s,sg)=>T.vaz(s,sg)>70||s>65440&&s<69650;
  /* az oldalak jellege tízméterenként: h = mozaikos sétány, j = városi járda, t = alagút, híd, egyébként természetes */
  const jel=(s,sg)=>alag(s)||hid(s)||felul(s)?"t":T.part(s,sg)&&T.ten(s,sg)<230?"h":VAR(s,sg)||T.part(s,sg)?"j":"";
  const V={};for(const sg of[-1,1]){const v=[];for(let s=0;s<L;s+=10)v.push(jel(s,sg));for(let i=2;i<v.length-2;i++)if(v[i]!=="t"&&v[i]!==v[i-1]&&(v[i+1]===v[i-1]||v[i+2]===v[i-1]))v[i]=v[i-1];V[sg]=v;}
  T.oldalj=(s,sg)=>V[sg][Math.floor(T.s2(s)/10)%V[sg].length];
  const szak=(sg,fn)=>{const v=V[sg];for(let i=0;i<v.length;){let j=i;while(j<v.length&&j-i<13&&v[j]===v[i])j++;fn(v[i],i*10,Math.min(L-.5,j*10));i=j;}};
  /* az út széle a korlátig: a városban, a parton és a hidakon aszfalt vízelvezető, nem fű */
  {const m=any("vf",()=>new THREE.MeshStandardMaterial({map:kep("concrete"),color:0x55565a,roughness:.9,side:D2}));for(const sg of[-1,1])szak(sg,(k,a,e)=>{if(k&&!alag((a+e)/2))huzott(C,a,e,sg,[[E+.04,.016],[E+1.2,.022],[E+2.0,.03]],m,{name:"rio-folyoka",tav:low?420:800,lep:4.9,uv:.3});});}
  let jd=0;for(const sg of[-1,1])szak(sg,(k,a,e)=>{if(k==="t"||!k)return;const p=k==="h",mt=p?(a>3500&&a<9000?kocka2():hullam()):sima();huzott(C,a,e,sg,p?[[E+1.95,.0],[E+2.5,.10],[E+2.56,.16],[E+11.5,.19]]:[[E+1.95,.0],[E+2.5,.10],[E+2.56,.16],[E+7.6,.18]],mt,{name:"rio-jarda",tav:low?500:1100,lep:4.9,uv:.25});if(p)huzott(C,a,e,sg,[[E+11.5,.19],[E+11.5,.62],[E+11.9,.62],[E+11.95,-1.6]],beton(),{name:"rio-setanyfal",tav:700,lep:4.9,uv:.3});jd++;});
  St.jarda=jd;
  /* ---------- korlátok ---------- */
  const mi=(s,sg)=>{const j=T.oldalj(s,sg);if(j==="t")return"";const i=Math.min(N-1,Math.round(s/segLen)),kul=curv[i]>.0065&&(signedCurv[i]>0?1:-1)===sg,v=T.szelv(s,sg);
    if(j==="h")return"a";if(j)return zaj(s*.0023,sg*5+2)>.5||kul?"f":"b";if(s>RS.niemeyer-300&&s<RS.vidigal+1500&&T.ten(s,sg)<200)return"p";if(s>RS.cascatinha-900&&s<RS.cascatinha+900&&(kul||v.up<-1))return"m";if(kul||v.up<-1.1)return zaj(s*.0011,sg*3+1)>.55?"m":"s";return"";};
  const kar=[],G={};for(const sg of[-1,1]){const v=[];for(let q=0;q<L-2;q+=9.75)v.push(mi(q,sg));for(let i=1;i<v.length-1;i++)if(!v[i]&&v[i-1]&&v[i+1]&&T.oldalj(i*9.75,sg)!=="t")v[i]=v[i-1];for(let i=0;i<v.length;){let j=i;while(j<v.length&&j-i<14&&v[j]===v[i])j++;const k=v[i],a=i*9.75,e=Math.min(L-1,j*9.75);(G[k]=G[k]||[]).push([a,e,sg]);i=j;}}
  for(const[a,e,sg]of G.s||[]){huzott(C,a,e,sg,[[E+2.36,.38],[E+2.28,.46],[E+2.36,.54],[E+2.36,.58],[E+2.28,.66],[E+2.36,.74]],horgany(),{name:"rio-korlat",tav:low?420:700,lep:4.9});for(let q=a;q<e;q+=3.25)kar.push(sideSpot(q,sg,E+2.5));}
  for(const[a,e,sg]of G.m||[])huzott(C,a,e,sg,[[E+2.45,-.5],[E+2.38,.62],[E+2.28,.64],[E+2.28,.80],[E+3.02,.80],[E+3.02,.64],[E+2.95,.62],[E+3.05,-1.6]],terko(),{name:"rio-mellved",tav:700,lep:4.9,uv:.32,zaj:.04});
  for(const[a,e,sg]of G.a||[]){for(const h of[.06,.32])huzott(C,a,e,sg,[[E+1.80,h],[E+1.71,h+.07],[E+1.80,h+.12],[E+1.71,h+.18],[E+1.80,h+.24]],horgany(),{name:"rio-korlat",tav:900,lep:4.9});for(let q=a;q<e;q+=2.44)kar.push(sideSpot(T.s2(q),sg,E+1.92));}
  for(const[a,e,sg]of G.f||[])huzott(C,a,e,sg,[[E+1.70,-.1],[E+1.74,.30],[E+1.86,.90],[E+2.10,.90],[E+2.22,-.1]],festett(),{name:"rio-betonfal",tav:900,lep:4.9,uv:.125});
  for(const[a,e,sg]of G.b||[])huzott(C,a,e,sg,[[E+1.72,-.1],[E+1.80,.26],[E+1.92,.86],[E+2.10,.86],[E+2.22,-.1]],festmeny(),{name:"rio-betonfal",tav:900,lep:4.9,uv:.3});
  for(const[a,e,sg]of G.p||[])huzott(C,a,e,sg,[[E+1.85,-.4],[E+1.92,.80],[E+1.86,.82],[E+1.86,.96],[E+2.42,.96],[E+2.42,.82],[E+2.36,.80],[E+2.5,-2.6]],beton(),{name:"rio-betonfal",tav:900,lep:4.9,uv:.3});
  {const g=new THREE.BoxGeometry(.11,1.05,.14);g.translate(0,.26,0);sok(C,g,horgany(),kar,260,"rio-karo");}
  T.korlat=(s,sg)=>{const j=T.oldalj(s,sg);return j;};
  /* ---------- piros-fehér rázókő a kanyarokban ---------- */
  {const l=[],g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute([-.42,0,-.5,.42,0,-.5,.30,.07,-.5,-.42,0,.5,.42,0,.5,.30,.07,.5],3));g.setIndex([0,3,2,2,3,5,2,5,1,1,5,4]);g.rotateY(Math.PI/2);g.computeVertexNormals();
   for(let i=2;i<N-2;i++){const s=i*segLen,c=curv[i];if(c<.0085||alag(s))continue;const bel=signedCurv[i]>0?-1:1;for(let q=0;q<segLen-.4;q+=1.22)for(const sg of c>.022?[bel,-bel]:[bel]){const p=sideSpot(s+q,sg,E+.40);l.push({x:p.x,y:p.y+.012,z:p.z,rot:p.rot,sx:1.24,sy:1,sz:1,k:Math.floor((s+q)/2.44)%2});}}
   const pr=new THREE.Color(.62,.028,.022),fh=new THREE.Color(.80,.79,.76);St.razoko=l.length;sok(C,g,any("rk",()=>new THREE.MeshStandardMaterial({color:0xffffff,roughness:.62,side:D2})),l,low?160:340,"rio-razoko",0,p=>p.k?pr:fh);}
  /* ---------- sárga felezővonal, fehér szegély ---------- */
  {const s1=[],s2=[];for(let s=30;s<L-30;s+=800){const e=Math.min(L-30,s+800);s2.push([s,e,-E+.42,.06],[s,e,E-.42,.06]);const er=T.er(s+400,1)>70;if(er)s1.push([s,e,-.16,.06],[s,e,.16,.06]);else for(let q=s;q<e-6;q+=14)s1.push([q,q+5,0,.07]);}
   const f=(n,c)=>any(n,()=>new THREE.MeshStandardMaterial({color:c,roughness:.62,side:D2,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));savok(C,s1,.048,f("fs",0xd8a012),"rio-felezo",620);savok(C,s2,.032,f("ff",0xc9c8c2),"rio-szegely",620);}
  /* ---------- gumifal és nyíltábla a szűk kanyarokban ---------- */
  const nyil=[],gumi=[];for(let i=0;i<N;i++){if(curv[i]<.021)continue;const s=i*segLen,sg=signedCurv[i]>0?1:-1;if(alag(s)||hid(s,4))continue;const j=T.oldalj(s,sg);if(i%2===0)for(const d of[0,2.44,4.88,7.3])gumi.push({...sideSpot(T.s2(s+d),sg,E+(j?1.42:1.8)),c:Math.floor(s/9)%2?0x0a7a3a:0xe8b812});if(i%3===0){const p=sideSpot(s,sg,E+2.85);nyil.push({...p,y:p.y+1.72,sx:sg>0?-1:1});}}
  C.putCells(gumi,l=>C.propMesh("gumifal",l),260);
  sok(C,new THREE.PlaneGeometry(2.4,1.15),any("ny",()=>new THREE.MeshStandardMaterial({map:rajz(256,128,(x,b,h)=>{x.fillStyle="#f2c412";x.fillRect(0,0,b,h);x.fillStyle="#121316";for(let k=0;k<3;k++){const a=18+k*78;x.beginPath();x.moveTo(a,10);x.lineTo(a+34,10);x.lineTo(a+72,h/2);x.lineTo(a+34,h-10);x.lineTo(a,h-10);x.lineTo(a+38,h/2);x.fill();}}),roughness:.6,side:D2})),nyil,380,"rio-nyil");
}
