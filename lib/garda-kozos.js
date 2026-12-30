/* Garda: közös segédek — zaj, sávok, képek, és a hegyoldal anyaga */
import * as THREE from "three";
import {zajU,zajF} from "./zajkep.js";
const TL=new THREE.TextureLoader(),kepT={};
export const kep=(n,sz=true)=>kepT[n]||(kepT[n]=(()=>{const t=TL.load("./assets/tex/"+n+".webp",undefined,undefined,()=>console.error("Hiányzó kép: "+n));t.wrapS=t.wrapT=THREE.RepeatWrapping;if(sz)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;})());
/* a játék által már betöltött kép közös használata: ne kerüljön kétszer a memóriába */
export const kepAd=(n,t)=>{kepT[n]=t;};
export const sm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
export const sav=(s,a,b,r=20)=>sm(a-r,a+r,s)*(1-sm(b-r,b+r,s));
const hs=(i,j)=>{let h=Math.imul(i,374761393)+Math.imul(j,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296;};
export const zaj=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return(hs(i,j)*(1-a)+hs(i+1,j)*a)*(1-b)+(hs(i,j+1)*(1-a)+hs(i+1,j+1)*a)*b;};
export const fbm=(x,y)=>zaj(x,y)*.5+zaj(x*2.1+7,y*2.1)*.27+zaj(x*4.3,y*4.3+3)*.15+zaj(x*8.7+1,y*8.7)*.08;

/* ---------- Anyag: szikla, fű-bozót, rakott kőfal, nedves moha egyetlen árnyalóban ---------- */
export const U={uIdo:{value:0},uEj:{value:0},uSut:{value:1},uPara:{value:0},uKod:{value:0},uNap:{value:new THREE.Vector3(0,1,0)},uEg:{value:null},uEgO:{value:0},uEgK:{value:0},uEgT:{value:new THREE.Color(1,1,1)},uEgF:{value:new THREE.Color(.1,.13,.15)}};
/* amit a légtávlat minden anyagban használ */
export const LEGU={tZaj:zajU.tZaj,uNap:U.uNap,uPara:U.uPara,uKod:U.uKod,uT:U.uIdo,uEj:U.uEj,uEg:U.uEg,uEgO:U.uEgO,uEgK:U.uEgK,uEgT:U.uEgT,uEgF:U.uEgF};
const EGF=`uniform sampler2D uEg;uniform float uEgO,uEgK;uniform vec3 uEgT,uEgF;
vec3 egSz(vec3 d){float h=max(d.y,0.);return mix(textureLod(uEg,vec2(fract(atan(d.z,d.x)*.15915494+.5+uEgO),asin(clamp(h,.004,1.))*.63661977),0.).rgb*uEgT,uEgF,max(exp(-h*17.)*.42,exp(-h*8.)*.92));}
`;
/* Légtávlat: a völgy alján sűrűbb pára, a nap felé aranyló, máshol kékes; esőben vonuló ködpadok a hegyoldalon, a csúcsok pedig a felhőbe vesznek: ott ugyanaz az ég látszik, ami mögöttük van */
export const LEG=`
#ifdef USE_FOG
{vec3 lv=vWP-cameraPosition;float ld=length(lv),lg=pow(max(dot(normalize(lv.xz+1e-4),normalize(uNap.xz))*.5+.5,0.),5.),lh=exp(-max(0.,vWP.y)*.0011)*mix(1.,.52,smoothstep(70.,300.,cameraPosition.y)); // fentről ritkább a pára
 float lf=1.-exp(-fogDensity*fogDensity*ld*ld);lf=mix(lf,min(.74,max(lf*.62,1.-exp(-ld*.000082*lh))),uPara);
 if(uKod>.01&&ld>500.){float lb=zz(vec2((vWP.x-vWP.z)*.0012+uT*.005,vWP.y*.0062))*.6+zz(vec2((vWP.x+vWP.z)*.0034-uT*.008,vWP.y*.014+5.))*.4;lf=mix(lf,1.,uKod*smoothstep(.44,.72,lb)*smoothstep(500.,2400.,ld)*smoothstep(1300.,250.,vWP.y)*.85);}
 if(uEgK>.01)lf=min(lf,1.-.16*uEgK);
 gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(mix(fogColor*mix(1.,mix(1.12,.70,smoothstep(20.,460.,vWP.y)),uEgK),fogColor*vec3(.31,.46,.72),uPara),vec3(.46,.23,.13),lg*uPara*.92),clamp(lf,0.,1.));
 if(uEgK>.01&&ld>600.){float fe=smoothstep(390.,780.,vWP.y+330.*(zz(vec2((vWP.x+vWP.z)*.0015+uT*.002,vWP.y*.0021))-.5)+170.*(zz(vec2((vWP.x-vWP.z)*.0052-uT*.005,vWP.y*.0063+3.))-.5));
  gl_FragColor.rgb=mix(gl_FragColor.rgb,egSz(lv/ld),uEgK*max(fe*smoothstep(600.,2100.,ld),smoothstep(3200.,9000.,ld)*.55));}}
#endif
`;
const ZZ="float zh(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}\n"+zajF("zz");
/* más anyagok (tó, távoli házak) ugyanabba a légtávlatba kerülnek: a hívó shadere kapja a vWP-t */
export const LEGF="uniform float uPara,uKod,uT;uniform vec3 uNap;varying vec3 vWP;\n"+EGF+ZZ;
export function legAnyag(m,kulcs){m.onBeforeCompile=s=>{Object.assign(s.uniforms,LEGU);
  s.vertexShader="varying vec3 vWP;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n#ifdef USE_INSTANCING\n vWP=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;\n#else\n vWP=(modelMatrix*vec4(position,1.)).xyz;\n#endif");
  s.fragmentShader=LEGF+s.fragmentShader.replace("#include <fog_fragment>",LEG);};m.customProgramCacheKey=()=>"leg"+(kulcs||"");return m;}
const keep={M:new Set(),G:new Set()};
export const tart=m=>{keep.M.add(m);return m;},megtart=g=>{keep.G.add(g);return g;};
/* a megtartott anyagok rajzolt képei is maradnak: pályaváltáskor különben kiürülne a háló, a táblák és a kijelző vászna */
export function keepGarda(G,M,T){keep.M.forEach(m=>{M.add(m);for(const k in m)if(m[k]&&m[k].isTexture)T.add(m[k]);});keep.G.forEach(g=>G.add(g));for(const k in kepT)T.add(kepT[k]);T.add(zajU.tZaj.value);}
let _taj=null;
/* A domborzatból sütött két kép: a felszín színe és a domborzati normál (kelet, dél; két csatorna, a memóriában fele akkora, mint egy színes kép). Készíti: scripts/props/garda_hegy.py */
const hKep=(n,sz)=>{const t=kep(n,sz);t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;if(!sz)t.format=THREE.RGFormat;return t;};
export const HEGYU=()=>({tHn:{value:hKep("garda-hegy-n",false)},tHc:{value:hKep("garda-hegy",true)}});
/* p: hely, d: távolság -> szín és normál; a lombkorona szemcséje egy meglévő fűképből jön, távolodva elsimul */
export const HEGYF=`uniform sampler2D tHn,tHc;
vec2 hUv(vec2 p){return vec2((p.x+12160.)/27200.,1.-(p.y+13000.)/27200.);}
vec3 hNorm(vec2 p){vec2 n=texture2D(tHn,hUv(p)).xy*2.-1.;return vec3(n.x,sqrt(max(.02,1.-dot(n,n))),n.y);}
vec3 hSzin(sampler2D t,vec3 p,float d){vec3 c=texture2D(tHc,hUv(p.xz)).rgb;float e=smoothstep(5200.,900.,d),g=texture2D(t,p.xz*.0121+p.y*.004).g*.6+texture2D(t,p.zx*.0037).g*.4;c*=mix(1.,.42+3.1*g,e*.85+.15);
 float k=smoothstep(5200.,1400.,d);if(k>0.){vec2 q=p.xz*.052+vec2(p.y*.021,0.),u=normalize(uNap.xz+1e-4)*.42;float a=zz(q)*.62+zz(q*2.3+7.)*.38,b=zz(q+u)*.62+zz(q*2.3+u*2.3+7.)*.38,l=smoothstep(.30,.62,zz(p.xz*.0061+3.)*.6+zz(p.xz*.019)*.4);
  float fo=smoothstep(-.006,.012,c.g-c.r);c=mix(c,mix(c*vec3(1.65,1.45,1.05),c*1.45*(.38+1.25*smoothstep(.2,.75,a))*clamp(1.+(a-b)*3.,.4,2.),max(l,fo*.55)),k);} // lombkoronák és tisztások: a korona nap felőli oldala világosabb
 return c;}
`;
export function tajAnyag(low){
  if(_taj)return _taj;
  const m=_taj=tart(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.95,metalness:0,envMapIntensity:.55}));
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,LEGU,HEGYU(),{tSz:{value:kep("cliff-a")},tSb:{value:kep("cliff-b")},tSn:{value:kep("cliff-a-n",false)},tBn:{value:kep("cliff-b-n",false)},tFu:{value:kep("gnd-dry")},tPa:{value:kep("gnd-park")},tKo:{value:kep("kofal")},tKn:{value:kep("kofal-n",false)}});kep("kofal").anisotropy=kep("kofal-n",false).anisotropy=low?8:16;
    s.vertexShader="attribute vec4 aM;attribute float aS;varying vec4 vM;varying float vS;varying vec3 vWP,vWN;\n"+s.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>

 vM=aM;vS=aS;
 #ifdef USE_INSTANCING
 vWP=(instanceMatrix*vec4(position,1.)).xyz;vWN=mat3(instanceMatrix)*normal;vS=aS+instanceMatrix[3].x+instanceMatrix[3].z;
 #else
 vWP=(modelMatrix*vec4(position,1.)).xyz;vWN=mat3(modelMatrix)*normal;
 #endif
`);
    s.fragmentShader=`varying vec4 vM;varying float vS;varying vec3 vWP,vWN;uniform sampler2D tSz,tSb,tSn,tBn,tFu,tPa,tKo,tKn;uniform vec3 uNap;uniform float uPara,uKod,uT,uEj;float gRo;vec3 gBu,gPe;
${EGF}${ZZ}${HEGYF}vec3 ket(sampler2D t,vec3 p,vec2 w,float k){vec3 c=vec3(0.);if(w.x>.004)c+=texture2D(t,p.zy*k).rgb*w.x;if(w.y>.004)c+=texture2D(t,p.xy*k).rgb*w.y;return c;}
vec3 dom(sampler2D t,vec3 p,vec2 w,float k){vec2 a=vec2(0.),b=vec2(0.);if(w.x>.004)a=(texture2D(t,p.zy*k).xy*2.-1.)*w.x;if(w.y>.004)b=(texture2D(t,p.xy*k).xy*2.-1.)*w.y;return vec3(b.x,a.y+b.y,a.x);}
`+s.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
{vec3 n=normalize(vWN);vec3 p=vWP,Px=dFdx(vWP),Py=dFdy(vWP);float d=length(vViewPosition),Sx=dFdx(vS),Sy=dFdy(vS);
 vec2 w2=pow(abs(n.xz),vec2(6.));w2/=w2.x+w2.y+1e-5;float tav=smoothstep(90.,420.,d),nz=zz(p.xz*.045)*.6+zz(p.xz*.17)*.4,ned=vM.y,wm=1.-min(vM.w,1.),lum=.33,al=0.;
 #ifdef USE_INSTANCING
 bool sza=false;
 #else
 bool sza=vS>0.;
 #endif
 vec3 c=vec3(0.);gPe=vec3(0.);
 /* Csak azt számoljuk, ami az adott képponton látszik (a kihagyott rész súlya a határon nulla): tömör kőfal alatt nincs szikla és bozót, összefüggő erdő alatt sincs, meredek sziklán nincs fű. */
 float er=smoothstep(.16,.5,max(0.,-vM.x)+(nz-.5)*.3)*smoothstep(35.,170.,d);
 bool fal=vM.x>.73&&ned<=.01;
 /* a nyílt hegyoldal pár száz méterről már a domborzatból sütött képet mutatja: rajzosabb, és nem kell képpontonként kiszámolni */
 #ifdef USE_INSTANCING
 float hv=0.;
 #else
 float hv=sza||vM.x>.02||ned>.3?0.:smoothstep(260.,640.,d);
 #endif
 if(!fal&&er<.999&&hv<.999){
 vec3 P=p,U=vec3(0.,0.,1.);bool szm=false;if(sza){U=normalize(vec3(n.z,0.,-n.x)+1e-4);float ua=dot(Px,U),ub=dot(Py,U),ur=(ua*Sx+ub*Sy)/(ua*ua+ub*ub+1e-9);
  if(abs(ur)>.42||abs(n.y)>.8){szm=true;P=vec3(0.,p.y,vS);w2=vec2(1.,0.);U*=ur<0.?-1.:1.;}}   // az út menti falakon a minta az úttal fut; ahol a fal keresztbe fordul, ott a világhoz igazodik (nem nyúlik meg)
 vec3 r=vec3(0.);float fv=smoothstep(.55,.85,abs(n.y));
 if(fv<.999){float mb=smoothstep(.22,.5,zz(vec2((p.x+p.z)*.035,p.y*.05)));   // két sziklafal-kép váltakozik
  if(mb<.998)r+=ket(tSz,P,w2,.094)*(1.-mb);if(mb>.002)r+=ket(tSb,P+5.3,w2,.071)*mb;
  if(d<220.){vec3 kd=vec3(0.);if(mb<.998)kd+=dom(tSn,P,w2,.094)*(1.-mb);if(mb>.002)kd+=dom(tBn,P+5.3,w2,.071)*mb;gPe=kd*smoothstep(220.,60.,d)*1.15;}
  if(d<900.)gPe+=dom(tBn,P+31.,w2,.0137)*.75*smoothstep(900.,200.,d);
  if(szm)gPe=U*gPe.z+vec3(0.,gPe.y,0.);}
 if(fv>.001){r=mix(r,texture2D(tSb,p.xz*.071).rgb,fv);vec2 cn=vec2(0.);if(d<160.)cn=(texture2D(tBn,p.xz*.071).xy*2.-1.)*smoothstep(160.,40.,d);gPe=mix(gPe,vec3(cn.x,0.,cn.y),fv);}                       // párkány és mennyezet
 if(fv<.999)r*=mix(vec3(1.),ket(tSb,P+31.,w2,.0137)*2.3,(.42+.4*tav)*(1.-fv));r=mix(r,vec3(dot(r,vec3(.33)))*vec3(1.02,1.,.96),.62)*1.62;
 float reteg=zz(vec2(p.y*.42+zz(p.xz*.03)*4.,zz(p.xz*.02)*3.));r*=.80+.34*reteg;r=mix(r,r*vec3(1.08,.97,.84),smoothstep(.5,.85,zz(vec2((p.x+p.z)*.02,p.y*.035+7.)))*.6);
 float fx=p.x+p.z+13.*zz(vec2((p.x+p.z)*.021+3.,p.y*.017))+5.*zz(vec2((p.x-p.z)*.07,p.y*.05+9.));if(tav>0.)r*=1.-.4*tav*smoothstep(.5,.8,zz(vec2(fx*.045,p.y*.011)));                 // a függőleges sávok nem szabályos közűek
 float oml=zz(vec2(fx*.42,p.y*.035))*.62+zz(vec2(fx*.17+4.,p.y*.021))*.38;r=mix(r,r*vec3(.50,.50,.49),smoothstep(.54,.76,oml)*(.45+.4*vM.y)*(1.-.55*tav)*smoothstep(.25,.6,zz(p.xz*.05+p.y*.02)));           // víznyomok
 lum=dot(r,vec3(.33));c=r;
 float boz=smoothstep(.42,.62,zz(p.xz*.31+p.y*.2)*.55+zz(p.xz*.09-p.y*.06)*.45);
 float kib=n.y<.985?smoothstep(.56,.74,zz(p.xz*.075+4.)*.6+zz(p.xz*.21)*.4)*smoothstep(.985,.9,n.y):0.;float lap=n.y+(lum-.32)*.35+(nz-.5)*.22-kib*.3-(sza?.10:0.),k=smoothstep(.66,.84,lap-vM.y*.26)*(sza?1.-.8*smoothstep(.2,.35,vM.w):1.),bk=smoothstep(.24,.5,n.y+(nz-.5)*.5)*boz*(1.-min(vM.w*(sza?1.8:1.),1.))*(1.-.75*vM.y);
 gPe*=(1.-k*wm)*(1.-bk*.8);
 if(max(k*wm,bk)>0.){                              // bozót, fű, macchia
  vec3 g=ket(tPa,P,w2,.1);float gv=smoothstep(.35,.7,n.y);if(gv>0.)g=mix(g,texture2D(tPa,p.xz*.1).rgb,gv);
  vec3 b=g*mix(vec3(.22,.31,.15),vec3(.44,.52,.26),zz(sza?P.zy*1.7:p.xz*1.7+p.y));c=mix(c,b*1.05,bk*.92);
  if(k*wm>0.){vec3 f=texture2D(tFu,p.xz*.11).rgb*mix(vec3(1.),texture2D(tFu,p.xz*.017).rgb*1.7,.6);
   f=mix(f*vec3(.74,.84,.50),g*vec3(.62,.80,.42),.45+.45*smoothstep(.2,.75,nz));
   f=mix(f,b,max(max(boz*.8,smoothstep(120.,900.,d)*.75),min(1.,vM.y*1.2)));if(d<400.)f*=mix(1.,.45+1.25*smoothstep(.2,.8,zz(p.xz*.55+p.y*.4)*.6+zz(p.xz*1.9)*.4),max(vM.y,.45)*smoothstep(400.,60.,d));   // bokros foltok
   c=mix(c,f,k*wm);}}
 if(d<1100.&&wm>0.&&n.y>.74&&n.y<.985&&vM.y<.6){float tr=smoothstep(.45,.6,zz(p.xz*.006+3.))*smoothstep(.985,.965,n.y)*smoothstep(.74,.84,n.y)*wm*(1.-smoothstep(.2,.6,vM.y)),fr=fract((p.y+zz(p.xz*.03)*2.4)/3.4);tr*=smoothstep(0.,.05,fr)*(1.-smoothstep(.24,.32,fr))*smoothstep(1100.,350.,d);if(tr>0.)c=mix(c,texture2D(tKo,vec2((p.x+p.z)*.24,p.y*.30)).rgb*vec3(1.02,1.05,1.10)*(1.-.5*smoothstep(.12,0.,fr)),tr*.9);}
 }
 if(!fal&&er>0.&&hv<.999){                                              // erdő: lombkoronák felülről, tisztásokkal; közel aljnövényzet
  vec2 q=p.xz*.17+vec2(zz(p.xz*.05),zz(p.zx*.05))*1.5;float ko=zz(q)*.6+zz(q*2.3+7.)*.4,kn=smoothstep(.22,.72,ko),fj=zz(p.xz*.021+11.)*.6+zz(p.xz*.0043)*.4;
  vec3 er3=mix(vec3(.014,.024,.010),mix(vec3(.060,.094,.030),vec3(.098,.112,.040),smoothstep(.35,.7,fj)),kn)*(.75+.5*zz(p.xz*.6));er3=mix(er3,vec3(.034,.058,.030)*(.5+kn),smoothstep(.62,.78,zz(p.xz*.011+40.))*.7);
  c=mix(c,mix(er3,vec3(.048,.074,.030),smoothstep(700.,2600.,d)*.75),er);gPe*=1.-er;}
 if(hv>0.){c=mix(c,hSzin(tPa,p,d),hv);gPe=mix(gPe,hNorm(p.xz)-n,hv);}
 al=smoothstep(.35,.65,vM.x+(lum-.3)*.25);
 if(al>0.){vec3 kt=normalize(vec3(n.z,0.,-n.x)+1e-4);float ka=dot(Px,kt),kb=dot(Py,kt);kt*=ka*Sx+kb*Sy<0.?-1.:1.;bool kv=abs(n.y)>.72;vec3 ks,kp=vec3(0.);
 if(n.y>.8&&vM.x>1.5){float q=vS/.92+zh(vec2(floor(vS/9.2),3.))*.7,id=floor(q),fq=abs(fract(q)-.5),fu=smoothstep(.465,.492,fq)*smoothstep(90.,20.,d);vec2 ck=texture2D(tBn,p.xz*.31+id*.37).xy*2.-1.;ks=texture2D(tSb,p.xz*.31+id*.37).rgb;ks=mix(ks,vec3(dot(ks,vec3(.33))),.45)*vec3(1.75,1.66,1.50)*(.78+.44*zh(vec2(id,7.)))*(1.-.72*fu);kp=vec3(ck.x,0.,ck.y)*.8*smoothstep(60.,15.,d);}
 else if(n.y>.8){vec2 g=vec2(p.x*.829+p.z*.559,p.z*.829-p.x*.559)/vec2(.9,.6);g.x+=.5*mod(floor(g.y),2.);vec2 h=abs(fract(g)-.5);float fu=1.-smoothstep(.02,.02+.05*(1.+d*.08),.5-max(h.x,h.y));ks=vec3(.50,.46,.39)*(.72+.42*zh(floor(g)))*(.86+.28*zz(p.xz*2.7))*(1.-.45*fu*smoothstep(60.,10.,d));}
 else{vec2 ku=kv?p.xz*.3125:vec2(vS,p.y)*.3125;ks=texture2D(tKo,ku).rgb;if(d<150.){vec2 kn=(texture2D(tKn,ku).xy*2.-1.)*smoothstep(150.,40.,d)*1.25;kp=kv?vec3(kn.x,0.,kn.y):kt*kn.x+vec3(0.,kn.y,0.);}
 ks*=(.80+.40*zz(vec2(vS*.12,p.y*.4)))*(1.-.30*smoothstep(.5,.85,zz(vec2(vS*.55,p.y*.10+3.))));ks=mix(ks,vec3(dot(ks,vec3(.33))),.22)*vec3(1.04,1.02,1.);}
 c=mix(c,ks,al);gPe=mix(gPe,kp,al);}
 if(ned>.01){float mo=smoothstep(.52,.74,zz(p.xz*.6+p.y*.35)*.35+zz(vec2((p.x+p.z)*.55,p.y*.11))*.45+zz(vec2(p.x+p.z,p.y)*1.9)*.2+n.y*.28+gPe.y*.25);   // moha a párkányokon, lecsüngő sávokban
  c*=mix(1.,.72,ned);c=mix(c,mix(vec3(.055,.085,.022),vec3(.13,.17,.05),zz(p.xz*2.3+p.y*2.))*(.55+1.9*lum),mo*ned*.68);}
 gRo=ned>0.?mix(.95,mix(.62,.9,zz(p.xz*.9+p.y)),ned):.95;c*=vM.z;
 gPe-=uNap*max(0.,dot(gPe,uNap))*smoothstep(.12,-.12,dot(n,uNap));                                            // a naptól elforduló falon a domborzat se csillogjon
 diffuseColor.rgb=c;float hl=dot(c,vec3(.33))*(1.-al)*smoothstep(160.,20.,d);hl*=vM.w>1.5?.35:1.;gBu=vec3(dFdx(hl),dFdy(hl),0.)*smoothstep(.35,0.,dot(abs(gPe),vec3(1.)));}`)
     .replace("#include <fog_fragment>",LEG)
     .replace("#include <roughnessmap_fragment>","float roughnessFactor=gRo;")
     .replace("#include <emissivemap_fragment>",`if(vM.w>1.5){float a=(fract(vS/15.)-.5)*15.;totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.74,.46)*exp(-a*a*.05)*(vM.w>2.5?.62:.16);}`)
     .replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
 {float h=1.-.72*uEj*smoothstep(24.,60.,length(vViewPosition));reflectedLight.directDiffuse*=h;reflectedLight.directSpecular*=h;} // a holdfényes sziklaél nem hó
 if(vM.w>2.5){reflectedLight.directDiffuse*=.12;reflectedLight.directSpecular*=.1;}reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(.16)+.5*reflectedLight.directDiffuse);`)
     .replace("#include <normal_fragment_maps>",`{vec3 dpx=dFdx(-vViewPosition),dpy=dFdy(-vViewPosition),R1=cross(dpy,normal),R2=cross(normal,dpx);float D=dot(dpx,R1)*faceDirection;vec3 gr=sign(D)*(gBu.x*R1+gBu.y*R2)*.55;normal=normalize(abs(D)*normal-gr);normal=normalize(normal+mat3(viewMatrix)*gPe*faceDirection);}`);
    };
  m.customProgramCacheKey=()=>"gardataj";m.side=THREE.FrontSide;return m;
}

