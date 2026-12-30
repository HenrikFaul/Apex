/* Garda: országúti burkolat — javítófoltos, repedezett aszfalt szaggatott felezővonallal, kavicsos-füves útpadka, rázókő csak a kanyarokban,
   napfény csak ott, ahol a hegy beengedi, és fénypászmák az alagutak kijáratánál */
import * as THREE from "three";
import {SZ} from "./garda-palya.js";
import {ALAGUTAK,forraAlagutak} from "./garda-galeria.js";
import {kep,sm,sav,fbm,tart,U} from "./garda-kozos.js";
const ZAJ=`float uH(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float uN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(uH(i),uH(i+vec2(1,0)),f.x),mix(uH(i+vec2(0,1)),uH(i+vec2(1,1)),f.x),f.y);}
/* lehullott levelek: x = fedés, y = színválasztó */
vec2 uLev(vec2 W,float su){vec2 g=W/.24,c=floor(g);float h=uH(c*1.37+3.1),a=h*43.;vec2 q=fract(g)-vec2(uH(c+7.),uH(c+19.))*.5-.25;q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;
 return vec2((1.-smoothstep(.13,.18,length(q*vec2(1.,2.2))))*step(1.-su*(.25+1.5*uN(W*.35)),uH(c+41.)),uH(c+61.));}
vec3 uLsz(float k){return mix(mix(vec3(.30,.15,.045),vec3(.42,.31,.09),smoothstep(.2,.6,k)),vec3(.17,.20,.06),smoothstep(.7,.9,k));}
`;
const NAP=`
#ifdef GARDAUT
 reflectedLight.directDiffuse*=1.-.93*vUt.x;reflectedLight.directSpecular*=1.-vUt.x;
#endif
`;
const csucs=s=>{s.vertexShader="#ifdef GARDAUT\nattribute vec3 aUt;varying vec3 vUt;varying vec3 vUw;\n#endif\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n#ifdef GARDAUT\n vUt=aUt;vUw=(modelMatrix*vec4(position,1.)).xyz;\n#endif\n");};
/* Az aszfalt alapszíne túránként: a Garda és a Rio napszítta, világos; a hegyi túrák és Japán sötétebb, hűvösebb */
const TON={nippon:[.56,.60,.70],helvetia:[.62,.66,.74],dolomiti:[.66,.69,.75]},UT={value:null};
export const utSzin=id=>{UT.value=TON[id]||[1,1,1];};utSzin();
/* A közös út- és rázókő-anyagra épül: csak a GARDAUT kapcsolóval fordul bele bármi, a többi pályán változatlan */
export function utFolt(m,ut){
  const elo=m.onBeforeCompile,kulcs=m.customProgramCacheKey;
  m.onBeforeCompile=(s,r)=>{elo.call(m,s,r);csucs(s);s.uniforms.uUtT=UT;
    s.fragmentShader="#ifdef GARDAUT\nvarying vec3 vUt;varying vec3 vUw;uniform vec3 uUtT;\n"+ZAJ+"#endif\n"+s.fragmentShader.replace("#include <lights_fragment_end>","#include <lights_fragment_end>"+NAP);
    if(ut)s.fragmentShader=s.fragmentShader.replace("#include <roughnessmap_fragment>",`
#ifdef GARDAUT
{float S=vMapUv.y*11.,X=(vMapUv.x-.5)*11.5,d=length(vViewPosition),ko=smoothstep(75.,18.,d);vec2 W=vUw.xz;vec3 a=diffuseColor.rgb;float vil=dot(a,vec3(.33)),fest=smoothstep(.33,.5,vil)*step(5.2,abs(X));
 float n1=uN(W*.09),n2=uN(W*.83+3.),n3=uN(W*3.7),nf=uN(W*17.);
 a=mix(a,vec3(vil),.6)*vec3(1.92,1.70,1.44)*uUtT;a*=.80+.26*n1+.12*n2;a*=mix(1.,.86+.28*nf,ko);
 {float c=floor(S/21.),h=uH(vec2(c,2.7)),px=(uH(vec2(c,5.1))-.5)*7.4,pw=.8+uH(vec2(c,8.3))*1.7,pl=1.2+uH(vec2(c,3.9))*6.5,ps=(c+.36+.28*uH(vec2(c,1.3)))*21.;   // javítófoltok kátrányos szegéllyel
  vec2 q=vec2(abs(X-px)-pw,abs(S-ps)-pl);float f=max(q.x,q.y)+(n3-.5)*.10,v=step(.52,h);a*=mix(1.,h>.78?.70:1.13,v*(1.-smoothstep(-.03,.03,f)));a*=1.-.5*v*(1.-smoothstep(.02,.08,abs(f)));}
 if(ko>.01){vec2 J=W+(vec2(uN(W*3.1),uN(W*3.1+50.))-.5)*.55+(vec2(uN(W*11.),uN(W*11.+50.))-.5)*.16;float w=.006+.0007*d;                 // szögletes hajszálrepedések: hosszanti varratok és hálós foltok
  float hv=abs(X-(uN(vec2(S*.035,floor(X/3.)))-.5)*2.6-floor(X/3.)*3.-1.5+(uN(vec2(S*.9,7.))-.5)*.34+(nf-.5)*.05),v1=(1.-smoothstep(w,w*2.6,hv))*smoothstep(.50,.62,uN(vec2(S*.045,floor(X/3.)*7.)));
  vec2 g=J*1.15,ig=floor(g),fg=fract(g);float d1=9.,d2=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(float(x),float(y)),q=o+vec2(uH(ig+o),uH(ig+o+37.))-fg;float e=dot(q,q);if(e<d1){d2=d1;d1=e;}else if(e<d2)d2=e;}
  float hl=(1.-smoothstep(w*1.2,w*3.6,sqrt(d2)-sqrt(d1)))*smoothstep(.60,.72,uN(W*.10+40.)*.75+uN(W*.45)*.25);a*=1.-ko*(.46*v1+.40*hl*(.5+.5*n3));}
 a=mix(a,vec3(.33,.285,.215),smoothstep(4.3,5.75,abs(X))*(.12+.38*uN(W*.42+5.))*(1.-.6*gAsphaltWet.x));                              // felhordott por a szélén
 a=mix(a,vec3(.70,.69,.66),fest*(.45+.55*smoothstep(.2,.55,n3*.6+n2*.4)));
 {float t=fract(S/9.),sz=max(.065,d*.0011),v=max(smoothstep(0.,.012,t)*(1.-smoothstep(.44,.452,t)),step(.5,vUt.x));                 // felezővonal: 4 m csík, 5 m köz; alagútban záróvonal
  a=mix(a,vec3(.74,.73,.70)*(1.-.3*gAsphaltWet.x),v*(1.-smoothstep(sz,sz+.02+d*.0007,abs(X)))*(.50+.42*smoothstep(.22,.55,n3*.6+n2*.4))*smoothstep(420.,160.,d));}
 if(vUt.z>.01){vec2 l=uLev(W,vUt.z*(.02+.34*smoothstep(1.2,5.7,abs(X))));a=mix(a,uLsz(l.y)*(.7+.5*n3),l.x*smoothstep(60.,25.,d)*.92);a=mix(a,vec3(.17,.12,.05),vUt.z*.16*smoothstep(3.,5.7,abs(X))*smoothstep(20.,60.,d));}
 diffuseColor.rgb=a;}
#endif
#include <roughnessmap_fragment>`);};
  m.customProgramCacheKey=()=>kulcs.call(m)+"|gut";return m;
}
export const utKapcsolo=(l,be)=>{for(const m of l){if(!!(m.defines&&m.defines.GARDAUT)===be)continue;m.defines=m.defines||{};if(be)m.defines.GARDAUT="";else delete m.defines.GARDAUT;m.needsUpdate=true;}};
/* Útpadka: töredezett aszfaltszél, kavics, száraz fű; a szurdokban nedves, mohás és leveles */
const padkaAnyag=tart((()=>{const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.96,metalness:0,envMapIntensity:.4});m.defines.GARDAUT="";
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{tDr:{value:kep("gnd-dry")},tPk:{value:kep("gnd-park")},tKv:{value:kep("gravel")}});csucs(s);
    s.vertexShader="varying vec2 vPu;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vPu=uv;");
    s.fragmentShader="varying vec2 vPu;varying vec3 vUt;varying vec3 vUw;uniform sampler2D tDr,tPk,tKv;float gB;\n"+ZAJ+s.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
{vec2 W=vUw.xz;float X=vPu.x,S=vPu.y,d=length(vViewPosition),n1=uN(W*.21),n2=uN(W*1.3+5.),n3=uN(W*5.1);
 vec3 kv=texture2D(tKv,W*.42).rgb*texture2D(tDr,W*.05).rgb*2.3,fo=texture2D(tDr,W*.31).rgb,fu=texture2D(tPk,W*.36).rgb;
 kv=mix(kv,vec3(dot(kv,vec3(.33))),.45)*vec3(1.16,1.06,.92);fo=mix(fo,vec3(dot(fo,vec3(.33))),.3)*vec3(1.02,.92,.74);
 vec3 c=mix(kv,fo,smoothstep(.35,.65,n1*.6+n2*.4));float zo=smoothstep(.50,.66,n2*.45+n1*.25+X*.17+n3*.14-vUt.x*.6+vUt.z*.06);
 c=mix(c,fu*mix(vec3(.98,.92,.52),vec3(.60,.74,.36),max(vUt.z,smoothstep(.4,.7,uN(W*.13+8.))))*(.62+.7*n3),zo*.92);                  // fűfoltok, a külső szélen sűrűbben
 float sz=.20+.34*uN(vec2(S*.45,3.))+.16*uN(vec2(S*2.1,9.))+.05*(n3-.5),asz=1.-smoothstep(sz-.03,sz+.03,X);                          // letöredezett aszfaltszél
 vec3 as=vec3(.165,.158,.148)*(.8+.45*n3)*(.85+.3*n1);as=mix(as,fo*.8,smoothstep(.35,.75,n2)*.45);c*=1.-.45*(1.-smoothstep(0.,.10,abs(X-sz-.05)));c=mix(c,as,asz);
 vec2 l=uLev(W+3.,vUt.z*.62);c=mix(c,uLsz(l.y)*(.7+.5*n3),l.x*smoothstep(50.,22.,d));
 c*=1.-.34*vUt.z;c*=1.-.38*vUt.x;c*=1.-.32*smoothstep(1.75,2.4,X);diffuseColor.rgb=c;gB=dot(c,vec3(.33))*smoothstep(45.,12.,d);}`)
      .replace("#include <roughnessmap_fragment>","float roughnessFactor=mix(.97,.70,vUt.z);")
      .replace("#include <normal_fragment_maps>","{vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition),p=cross(b,normal),q=cross(normal,a);float D=dot(a,p);normal=normalize(abs(D)*normal-sign(D)*(dFdx(gB)*p+dFdy(gB)*q)*.05);}")
      .replace("#include <lights_fragment_end>","#include <lights_fragment_end>"+NAP);};
  m.customProgramCacheKey=()=>"gardapadka";return m;})());
/* Mennyire van sötétben az út (a beeső napfény sávja kimarad), és mennyi a lehullott levél */
let nez=()=>0;
const kertv=a=>{const m=a.tip==="szikla"?17:3.5;return[a.s0+(nez(a.s0)<-.25?m:2),a.s1-(nez(a.s1)>.25?m:2)];};
export function sotet(s){let k=0;for(const a of ALAGUTAK){if(a.tip==="galeria"||s<a.s0-3||s>a.s1+3)continue;const[b,e]=kertv(a);k=Math.max(k,sm(b-1.5,b+3,s)*(1-sm(e-3,e+1.5,s)));}return k;}
const level=s=>sav(s,SZ.porto+40,SZ.fv-20,60)*(.35+.65*sm(.36,.62,fbm(s*.011,8.1)));
export function gardaUt(C){
  const{N,segLen,curv,signedCurv,tangents,nap}=C,E=C.W/2,sajat=C.sajat;if(!sajat)forraAlagutak(C);const nh=Math.hypot(nap.x,nap.z);
  nez=s=>{const t=tangents[Math.round(s/segLen)%N];return(t.x*nap.x+t.z*nap.z)/Math.hypot(t.x,t.z)/nh;};
  /* rázókő: belül az ív közepén, kívül a bejáratnál és a kijáratnál */
  const kb={1:new Float32Array(N),"-1":new Float32Array(N)},v=[];
  for(let i=0;i<N;){if(curv[i]<.0075){i++;continue;}let j=i,er=Math.sign(signedCurv[i]),cs=0;while(j<N&&curv[j]>.0052&&Math.sign(signedCurv[j])===er){cs=Math.max(cs,curv[j]);j++;}if((j-i)*segLen>13)v.push([i*segLen,j*segLen,er,cs]);i=Math.max(j,i+1);}
  const fest=(sg,a,b)=>{for(let i=Math.floor(a/segLen);i<=Math.ceil(b/segLen);i++){const q=(i+N)%N,s=i*segLen;kb[sg][q]=Math.max(kb[sg][q],sm(a-1,a+4,s)*(1-sm(b-4,b+1,s)));}};
  for(const[a,b,er,cs]of v){fest(-er,a+2,b-2);if(cs>.0105){fest(er,b-Math.min(14,(b-a)*.3),b+24);fest(er,a-20,a+Math.min(8,(b-a)*.2));}}
  const kap=(sg,f)=>{const i=Math.floor(f),t=f-i;return kb[sg][i%N]*(1-t)+kb[sg][(i+1)%N]*t;};
  let m=0;for(const sg of[1,-1])for(let i=0;i<N;i++)if(kb[sg][i]>.02)m+=segLen;
  return{padka:padkaAnyag,hol:sg=>f=>kap(sg,f),van:(i,sg)=>kb[sg][i]>.05,ut:f=>{const s=f*segLen;return sajat?sajat(s):[sotet(s),1,level(s)];},E,kerbM:Math.round(m),kanyar:v.length};
}

/* ---------- Napsugarak: a kijárat nyílásán ferdén beeső fénypászmák és a nyílás ragyogó párája ---------- */
const sugarAnyag=tart(new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{uT:U.uIdo,uSut:U.uSut},
  vertexShader:"attribute vec4 aP;varying vec2 q;varying vec4 vP;varying float vD;void main(){q=uv;vP=aP;vec4 m=modelViewMatrix*vec4(position,1.);vD=-m.z;gl_Position=projectionMatrix*m;}",
  fragmentShader:`uniform float uT,uSut;varying vec2 q;varying vec4 vP;varying float vD;${ZAJ}
void main(){float f;if(vP.w<.5){float x=q.x*2.-1.;f=pow(max(0.,1.-x*x),1.6)*(.55+.45*uN(vec2(q.x*7.+vP.y*9.,vP.y)))*smoothstep(0.,.05,q.y)*exp(-q.y*1.5)*(1.-smoothstep(.86,1.,q.y));
  f*=.62+.38*sin(uT*.35+vP.y*17.)+.5*(uN(vec2(q.x*3.+vP.y*31.,q.y*5.-uT*.22))-.5);f*=vP.x*smoothstep(1.5,9.,vD);}
 else{vec2 p=q*2.-1.;float l=length(vec2(p.x,max(0.,p.y+.35)*.8));f=(1.-smoothstep(.55,1.02,l))*(.45+.55*smoothstep(-1.,1.,p.x*vP.y+p.y*.7))*vP.x*smoothstep(4.,26.,vD);f*=.8+.35*uN(vec2(q*3.+uT*.06));}
 gl_FragColor=vec4(vec3(1.,.79,.49)*f*uSut*smoothstep(260.,120.,vD),1.);}`}));
export function napsugarak(C){
  if(!C.nap)return;const nh=Math.hypot(C.nap.x,C.nap.z),e0=C.nap.y/nh,r=C.rng(0x5a6a);let db=0;
  for(const a of ALAGUTAK){if(a.tip==="galeria")continue;const m=C.sampleAt(a.s1),tl=Math.hypot(m.tan.x,m.tan.z),sl=Math.hypot(m.side.x,m.side.z);
    let el=(m.tan.x*C.nap.x+m.tan.z*C.nap.z)/tl/nh,ol=(m.side.x*C.nap.x+m.side.z*C.nap.z)/sl/nh;if(el<-.05)continue;
    const nyers=el;if(el<.72){el=.72;ol=Math.sign(ol)*Math.sqrt(1-el*el);}                                       // a tó felől súroló napot kissé befelé fordítjuk
    const P=(l,h,t)=>[m.pos.x+m.side.x*l-m.tan.x*t,m.pos.y+h,m.pos.z+m.side.z*l-m.tan.z*t],ps=[],uv=[],ap=[],ix=[],n=C.low?13:20;
    const lap=(q,ero,az,tip)=>{const k=ps.length/3;q.forEach(p=>ps.push(...p));uv.push(0,0,1,0,0,1,1,1);for(let i=0;i<4;i++)ap.push(ero,az,0,tip);ix.push(k,k+1,k+2,k+1,k+3,k+2);};
    for(let i=0;i<n;i++){const f=(i+.2+r()*.6)/n,l=(f*2-1)*7.4,te=3.3+4.5*Math.pow(Math.max(0,1-Math.pow(Math.abs(l)/8.1,2.6)),.385),h=Math.max(1.6,te*(.55+.45*r())),w=.35+r()*r()*1.5;
      /* a lap a sugár irányában fut, szélessége a menetirányra merőleges */
      const B=[-ol,-e0,el],c=[-B[1],B[0]],cl=Math.hypot(...c)||1,wx=c[0]/cl*w,wy=c[1]/cl*w,t=Math.min(h/e0,26);                // B: oldalt, le, befelé egy méter vízszintes úton
      const s=(u,k)=>P(l+B[0]*u+wx*k,h+B[1]*u+wy*k,-.6+B[2]*u);lap([s(0,-1),s(0,1),s(t,-1),s(t,1)],(.13+.30*r()*r()+.06*r())*(nyers>.3?1.15:1.05),r(),0);}
    lap([P(-9,-.4,.3),P(9,-.4,.3),P(-9,9.4,.3),P(9,9.4,.3)],nyers>.3?.15:.13,Math.sign(ol),1);
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(ps,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));g.setAttribute("aP",new THREE.Float32BufferAttribute(ap,4));g.setIndex(ix);
    const o=new THREE.Mesh(g,sugarAnyag);o.name="garda-napsugár";o.renderOrder=7;o.userData.noMerge=true;C.rangedAdd(o,300);db++;}
  C.stats.garda.sugar=db;
}
