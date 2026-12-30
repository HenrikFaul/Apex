/* Dolomitok: a rétek, törmeléklejtők és sziklafalak közös anyaga, valamint az alkonyi hegyizzás (enrosadira) */
import * as THREE from "three";
import {kep,tart,sm,LEG,LEGF,LEGU} from "./garda-kozos.js";
/* uAlk: 0 nappal .. 1 alkonyizzás; uHat: e magasság alatt már árnyékban van a táj */
export const DU={uAlk:{value:0},uHat:{value:-500},uTon:{value:new THREE.Color(1,1,1)},uFaT:{value:new THREE.Vector3(1,1,1)},uHo:{value:0},uSv:{value:0},uGr:{value:0},uHoh:{value:new THREE.Vector2(330,820)},uFu:{value:new THREE.Vector4(0,0,0,0)}}; /* uTon: a kőzet színezése, uHo: hófoltok a magas párkányokon (0 = nincs), uSv: svájci kőzet és kaszáló (0 = dolomit), uGr: trópusi gránit és esőerdei talaj, uFu: vulkánkúp közepe, ereje, hóhatára (z = 0: nincs) */
/* a rét színe hely szerint: 1 = őszi arany (Falzarego, Giau, Pocol), 0 = üde zöld (Val Badia, Sella, Colle Santa Lucia) */
const FOLT=[[1500,150,900,1],[1750,800,800,1],[2600,150,700,.75],[700,-250,600,.62],[-900,-1500,900,.0],[-2300,-750,700,.34],[-3050,250,700,.22],[-2100,650,600,.42],[-900,550,900,.25],[1150,1750,700,.1],[2900,-450,500,.45]];
export const arany=(x,z)=>{let w=.02,a=.006;for(const[px,pz,r,v]of FOLT){const q=Math.exp(-((x-px)**2+(z-pz)**2)/(r*r));w+=q;a+=q*v;}return a/w;};
/* a nap fénye az esti határ alatt nem ér le; fölötte narancs-rózsaszín */
export const ALKF="uniform float uAlk,uHat;\n",ALK=`#include <lights_fragment_end>
 {float hf=mix(1.,mix(.62,2.45,smoothstep(uHat-45.,uHat+95.,vWP.y)),uAlk);reflectedLight.directDiffuse*=hf;reflectedLight.directSpecular*=hf;}`;
let _m=null;
/* aM: arany, erdő, sütött árnyék, törmelék; aR: szikla, hó */
export function hegyAnyag(low){
  if(_m)return _m;const m=_m=tart(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.96,metalness:0,envMapIntensity:.55}));
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,LEGU,DU,{tSz:{value:kep("cliff-a")},tSb:{value:kep("cliff-b")},tSn:{value:kep("cliff-a-n",false)},tBn:{value:kep("cliff-b-n",false)},tFu:{value:kep("gnd-dry")},tPa:{value:(t=>{t.anisotropy=low?4:12;return t;})(kep("grass"))},tKv:{value:kep("gravel")}});
    s.vertexShader="attribute vec4 aM;attribute vec2 aR;varying vec4 vM;varying vec2 vR;varying vec3 vWN;varying vec3 vWP;\n"+s.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
 vM=aM;vR=aR;
 #ifdef USE_INSTANCING
 vWP=(instanceMatrix*vec4(position,1.)).xyz;vWN=mat3(instanceMatrix)*normal;
 #else
 vWP=(modelMatrix*vec4(position,1.)).xyz;vWN=mat3(modelMatrix)*normal;
 #endif`);
    s.fragmentShader=ALKF+LEGF+`uniform vec3 uTon;uniform float uHo,uSv,uGr;uniform vec2 uHoh;uniform vec4 uFu;varying vec4 vM;varying vec2 vR;varying vec3 vWN;uniform sampler2D tSz,tSb,tSn,tBn,tFu,tPa,tKv;vec3 gPe,gPu;float gRo;
/* csak az az oldalvetület olvas képet, amelyik látszik is */
vec3 ket(sampler2D t,vec3 p,vec2 w,float k){vec3 c=vec3(0.);if(w.x>.004)c+=texture2D(t,p.zy*k).rgb*w.x;if(w.y>.004)c+=texture2D(t,p.xy*k).rgb*w.y;return c;}
vec3 dom(sampler2D t,vec3 p,vec2 w,float k){vec2 a=vec2(0.),b=vec2(0.);if(w.x>.004)a=(texture2D(t,p.zy*k).xy*2.-1.)*w.x;if(w.y>.004)b=(texture2D(t,p.xy*k).xy*2.-1.)*w.y;return vec3(b.x,a.y+b.y,a.x);}
float fz(vec2 p){return zz(p)*.5+zz(p*2.1+7.)*.3+zz(p*4.3+3.)*.2;}
`+s.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
{vec3 n=normalize(vWN),p=vWP;float d=length(vViewPosition);vec2 w=pow(abs(n.xz),vec2(5.));w/=w.x+w.y+1e-5;
 float n1=fz(p.xz*.011),n2=fz(p.xz*.047+9.),n3=zz(p.xz*.31),al=1.-smoothstep(.0,.35,abs(n.y)),kz=smoothstep(160.,30.,d),tv=smoothstep(200.,900.,d),k1=0.,k2=0.,er=0.,ys=0.,cs=0.,l=.3,sk=vR.x,tk=0.,ho=0.;
 float va=smoothstep(.25,.75,vM.z-1.+(n2-.5)*.5)*smoothstep(.74,.90,n.y),hk=smoothstep(.28,.62,-vR.y+(n2-.5)*.35);
 vec3 c=vec3(0.),ro=vec3(0.),g=vec3(0.);gPe=gPu=vec3(0.);
 /* Verseny közben a telefon csak azt számolja, ami az adott helyen látszik: a rét alatt nem festünk sziklát, a sziklafal alá rétet, a város és a homok alá egyiket sem. A határok ott vannak, ahol a kihagyott rész súlya már nulla. */
 if(max(va,hk)<.999||uAlk>0.){
 if(uGr>0.){er=smoothstep(.12,.55,vM.y);k1=fz(p.xz*.23+p.y*vec2(.13,.19)+5.);k2=zz(p.xz*1.7+p.y*vec2(1.1,.8));}
 if(vR.x>0.||vR.y>0.||n.y<.925||uSv>0.&&p.y>175.||uFu.z>0.&&p.y>310.||uHo>0.){
 /* --- szikla: halványszürke dolomit, vízszintes padok, okker leválások, fekete vízcsíkok --- */
 float mb=smoothstep(.3,.6,zz(vec2((p.x+p.z)*.02,p.y*.03))),lf=smoothstep(.6,.85,n.y);vec3 pv=p*vec3(1.,.72,1.),r=vec3(0.);
 if(lf<.999){if(mb<.998)r+=ket(tSz,pv,w,.052)*(1.-mb);if(mb>.002)r+=ket(tSb,pv+5.3,w,.041)*mb;r=mix(r,r*.35+ket(tSb,pv+31.,w,.0107)*.95,.35+.30*tv);if(d>260.)r=mix(r,ket(tSz,vec3(pv.x+.35*pv.y,pv.y+60.*n1,pv.z-.3*pv.y),w,.0043),.62*smoothstep(260.,900.,d));}
 if(lf>.001)r=mix(r,texture2D(tSb,p.xz*.05).rgb,lf);l=dot(r,vec3(.33));
 ro=mix(vec3(l),r,.22)*vec3(1.05,1.0,.93);ro=pow(ro*1.62,vec3(.86));
 ys=p.y+5.*zz(p.xz*.012)+1.6*zz(p.xz*.06);float pd=zz(vec2(ys*.19,3.))*.55+zz(vec2(ys*.055,9.))*.45;ro*=(.72+.52*pd)*uTon;                                                                     // padok
 if(al>0.){float ok=smoothstep(.50,.74,fz(vec2((p.x-p.z)*.0085,p.y*.0105+2.)))*al;ro=mix(ro,ro*vec3(1.20,.93,.62),ok*.62*(1.-.9*uSv));                                               // friss, okkersárga letörés
  cs=zz(vec2((p.x+p.z)*.16+3.*zz(p.xz*.03),p.y*.012))*.6+zz(vec2((p.x-p.z)*.43,p.y*.02+7.))*.4;ro*=1.-.44*smoothstep(.56,.80,cs)*al*smoothstep(.35,.6,zz(vec2((p.x+p.z)*.013,p.y*.009+4.)));}        // vízcsíkok
 /* svájci kőzet: hűvös, sötét mészkő és pala, ferdén futó rétegekkel */
 if(uSv>0.){float q1=zz(vec2((p.x*.6+p.z*.8)*.019+p.y*.031,p.y*.007+3.)),q2=zz(vec2((p.x*.8-p.z*.6)*.055-p.y*.082,7.)),q3=fz(p.xz*.004+p.y*.003);ro=mix(ro,vec3(dot(ro,vec3(.33)))*mix(vec3(.70,.76,.84),vec3(.90,.86,.80),q3*.7)*(.50+.52*q1+.30*q2),uSv*.9);}
 if(d<420.){vec3 kd=vec3(0.);if(mb<.998)kd+=dom(tSn,pv,w,.052)*(1.-mb);if(mb>.002)kd+=dom(tBn,pv+5.3,w,.041)*mb;gPe=kd*1.25*smoothstep(420.,60.,d);}
 if(d<1300.)gPe+=dom(tBn,pv+31.,w,.0107)*1.5*smoothstep(1300.,250.,d);
 gPe=(gPe+dom(tSn,pv+11.,w,.0031)*.9)*(1.-.7*smoothstep(.6,.9,n.y));
 /* trópusi gránit: barnásszürke, fekete vízcsíkokkal, zuzmóval */
 if(uGr>0.){float ho0=zz(vec2((p.x+p.z)*.055+2.*zz(p.xz*.02),p.y*.011))*.6+zz(vec2((p.x-p.z)*.021,p.y*.017+4.))*.4;ro=mix(ro,vec3(pow(l*1.5,1.1))*uTon*(.55+.95*ho0),.72);
  ro=vec3(dot(ro,vec3(.33)))*mix(vec3(.94,.83,.70),vec3(.74,.70,.65),smoothstep(.35,.65,fz(p.xz*.021+p.y*.03)))*(.62+.30*k1);ro*=1.-.45*smoothstep(.50,.78,cs)*al;ro=mix(ro,vec3(.060,.088,.026)*(.7+.7*k2),smoothstep(.56,.80,k1*.55+max(n.y,0.)*.45+.08*er)*.85*(1.-.80*vR.x));}
 sk=clamp(max(vR.x,smoothstep(.72,.55,n.y+(l-.3)*.35+(n2-.5)*.2)),0.,1.);
 if(uGr>0.)sk*=1.-.88*max(er,smoothstep(.1,.5,vM.y))*step(vR.x,.35)*smoothstep(.60,.84,n.y+(n2-.5)*.26);
 }
 if(sk<.998||n.y>.59){
 /* --- törmelék: krémszürke, lejtésirányú sávokkal --- */
 vec2 le=n.xz*n.xz;float ll=smoothstep(.3,.7,le.x/(le.x+le.y+1e-5)),sv=(ll<1.?zz(p.xz*vec2(.09,.010))*(1.-ll):0.)+(ll>0.?zz(p.zx*vec2(.09,.010)+5.)*ll:0.),kf=smoothstep(.63,.78,n2*.55+n3*.25+(1.-n.y)*.9);
 tk=smoothstep(.35,.65,vM.w+(n2-.5)*.6+(n1-.5)*.45+(sv-.5)*.55);vec3 to=vec3(0.);
 if(uGr<=0.&&max(tk,kf)>0.){float kl=dot(texture2D(tKv,p.xz*.21).rgb,vec3(.33));to=mix(vec3(.47,.445,.405),vec3(.35,.335,.31),sv)*(mix(1.,.45+1.5*kl,.35+.65*kz))*(.86+.28*n2);}
 /* --- gyep: arany és zöld --- */
 float a=clamp(vM.x+(n1-.5)*.55+(n2-.5)*.3,0.,1.),am=smoothstep(.18,.82,a),fl=0.,pl=0.;
 if(am>0.||uGr>0.){fl=dot(texture2D(tFu,p.xz*.19).rgb,vec3(.33))/.25;fl=min(2.2,.12+.88*pow(fl,1.35))*(.45+.55*dot(texture2D(tFu,p.zx*.047+.3).rgb,vec3(.33))/.25);}
 if(am<1.||uGr>0.){pl=dot(texture2D(tPa,p.xz*.26).rgb,vec3(.33))/.086;pl=min(2.4,.10+.90*pow(pl,1.25))*(.45+.55*dot(texture2D(tPa,p.zx*.061+.4).rgb,vec3(.33))/.086);}
 g=mix(mix(vec3(.150,.205,.052),vec3(.225,.275,.075),n2)*.74*pl,mix(vec3(.345,.235,.085),vec3(.255,.200,.075),n2)*.90*fl,am);g*=.78+.44*fz(p.xz*.09);
 {float h1=zz(p.xz*.9)*.6+zz(p.xz*2.6)*.4,h2=zz(p.xz*vec2(.22,.31)+7.);g*=mix(1.,.66+.68*h1,.3+.5*smoothstep(75.,12.,d));g*=.84+.32*h2;
 if(d<70.){vec2 e=vec2(.22,0.);float z0=zz(p.xz*1.7);gPu=vec3(z0-zz((p.xz+e.xy)*1.7),0.,z0-zz((p.xz+e.yx)*1.7))*.9*smoothstep(70.,15.,d);}
 vec2 f=vec2(2.5,0.);float q=fz(p.xz*.05);gPu+=vec3(q-fz((p.xz+f.xy)*.05),0.,q-fz((p.xz+f.yx)*.05))*1.0;}g=mix(g,g*vec3(.62,.72,.60),smoothstep(.56,.72,fz(p.xz*.020+4.))*.75);                                                          // törpefenyő, áfonyás foltok
 g=mix(g,to*.92,kf*.55);                                                                                                                             // kikopott föld, kő
 /* kaszálók: eltérő zöldű parcellák, sárga és fehér virágfoltok */
 if(uSv>0.){vec2 u=vec2(p.x*.86+p.z*.5,p.z*.86-p.x*.5)+14.*(vec2(zz(p.xz*.013),zz(p.zx*.013+5.))-.5),pc=floor(u/vec2(52.,88.));float hp=fract(sin(dot(pc,vec2(12.98,78.23)))*43758.5),la=smoothstep(.80,.93,n.y),cs=.5+.5*sin(u.x*1.15),vi=smoothstep(.50,.74,fz(p.xz*.021+11.))*(1.-smoothstep(.45,.6,hp)),po=d<70.?mix(.16,smoothstep(.70,.80,zz(p.xz*5.3))*smoothstep(.35,.6,zz(p.xz*1.9)),smoothstep(70.,22.,d)):.16;
  vec3 zs=g*vec3(.80,.90,.56)*(.78+.44*zz(p.xz*.0085+21.));zs*=mix(1.,mix(.80,1.26,hp)+.10*(cs-.5)*step(.62,hp),la);zs=mix(zs,mix(vec3(.62,.50,.045),vec3(.66,.66,.60),step(.3,hp)),vi*po*la*.75);g=mix(g,zs,uSv);}
 /* erdő messziről: a fák közötti sötét talaj, a távolban összeérő lomb */
 if(vM.y>.12){vec3 lo=mix(vec3(.030,.050,.022),mix(vec3(.052,.080,.030),vec3(.33,.165,.030),smoothstep(.50,.66,zz(p.xz*.085)*.5+zz(p.xz*.021+3.)*.5)*smoothstep(.35,.9,vM.x)),.35+.65*zz(p.xz*.13));g=mix(g,mix(g*.52,lo,tv),smoothstep(.12,.55,vM.y)*(.55+.45*tv));}
 /* trópusi gránit alatt avaros, mohás esőerdei talaj */
 if(uGr>0.){to=mix(vec3(.125,.084,.046),vec3(.058,.088,.026),smoothstep(.35,.62,k1))*(.55+.75*k2)*(.7+.5*fl);g=mix(g*vec3(.80,1.,.72),mix(vec3(.034,.062,.017),vec3(.088,.120,.034),k1)*(.45+1.0*k2)*(.55+.45*pl),max(er,mix(.35,.94,smoothstep(.90,.74,n.y))));if(al>0.)g*=mix(1.,.45+.95*zz(p.xz*.55+p.y*vec2(.45,.35)),smoothstep(.92,.76,n.y)*al);}
 c=mix(g,to,tk);
 }
 {float zp=vR.x*smoothstep(.70,.86,n.y+(n3-.5)*.2)*smoothstep(330.,250.,p.y+80.*(n1-.5))*(1.-max(vR.y,0.));c=mix(c,ro,sk);c=mix(c,g*1.05,zp*.75*(1.-.85*uGr));}
 if(vR.y>0.)ho=vR.y*smoothstep(.34,.60,n.y+(n2-.5)*.45+(l-.3)*.3);if(uHo>0.){float mg=smoothstep(uHoh.x,uHoh.y,p.y+190.*(zz(p.xz*.011+p.y*.004)-.5)),pz=zz(vec2(ys*.11,(p.x-p.z)*.012))*.55+zz(vec2(ys*.034,(p.x+p.z)*.006+4.))*.45;ho=max(ho,uHo*smoothstep(.62,.80,n.y*.75+mg*.42+(pz-.5)*.62+(n2-.5)*.20)*smoothstep(.02,.22,mg));}
 if(uSv>0.){c=mix(c,g*.82,uSv*smoothstep(.70,.84,n.y+(n2-.5)*.18)*smoothstep(330.,215.,p.y+90.*(n1-.5))*sk*.85);
  if(p.y>175.){float mg=smoothstep(255.,600.,p.y+150.*(fz(p.xz*.006)-.5)),cu=zz(vec2((p.x+p.z)*.030+2.*zz(p.xz*.02),p.y*.0036))*.6+zz(vec2((p.x-p.z)*.073,p.y*.0062+5.))*.4;ho=max(ho,uSv*step(.01,mg)*smoothstep(.52,.70,n.y*.62+cu*.50+(mg-.5)*.34+(l-.3)*.3)*smoothstep(0.,.25,mg));}}
 /* vulkánkúp: sötét, vöröses bazaltsalak, a csúcsról lefutó vízmosásokban hónyelvekkel */
 if(uFu.z>0.&&p.y>310.){vec2 fq=p.xz-uFu.xy;float fr=length(fq),an=atan(fq.y,fq.x),fk=uFu.z*smoothstep(360.,520.,p.y+90.*(n1-.5)),b1=zz(vec2(an*23.,fr*.0011+3.)),b2=zz(vec2(an*57.,fr*.0026+9.)),b3=zz(vec2(an*131.,fr*.006)),cs=b1*.46+b2*.32+b3*.22;
  c=mix(c,mix(vec3(.080,.066,.072),vec3(.215,.155,.135),b2*.6+b3*.4)*(.75+.5*l)*(.8+.4*zz(vec2(an*9.,p.y*.03))),fk);sk=mix(sk,.35,fk);tk*=1.-fk;
  float hs=(p.y-uFu.w)/300.+(cs-.52)*2.9;ho=mix(ho,smoothstep(-.10,.34,hs)*(1.-.35*smoothstep(.60,.74,b3)*smoothstep(1.4,.3,hs)),fk);}
 c=mix(c,vec3(.80,.85,.92)*(.92+.12*n2),ho);gPe*=sk*(1.-.75*ho);gPe+=gPu*(1.-.9*uGr*smoothstep(.92,.76,n.y))*(1.-sk)*(1.-tk)*(1.-ho);
 }
 if(vR.x>0.){vec3 la=normalize(cross(dFdx(vWP),dFdy(vWP)));gPe+=(la*sign(dot(la,n)+1e-4)-n)*.6*vR.x*smoothstep(3500.,900.,d);}
 gRo=mix(.97,.62,ho);
 /* nagyváros (vM.z 1..2) és tengerparti homok (vR.y < 0) */
 {if(va>0.){vec2 kq=p.xz/mix(3.2,.62,uSv);float ka=max(abs(fract(kq.x)-.5),abs(fract(kq.y)-.5)),bt=zz(p.xz*.035+3.),kz2=smoothstep(60.,15.,d);vec3 vb=mix(vec3(.17,.165,.155),vec3(.30,.285,.255),smoothstep(.42,.60,bt))*(.80+.34*n3)*(1.-.35*smoothstep(.470,.495,ka)*kz2)*(.88+.24*zz(p.xz*2.7));vb=mix(vb,vec3(.075,.115,.035)*(.7+.6*n3),smoothstep(.60,.66,zz(p.xz*.022+17.))*(1.-uSv));c=mix(c,vb,va);gPe*=1.-va;gRo=mix(gRo,.88,va);}
 if(hk>0.){float hu=zz(p.xz*vec2(.9,1.3))*.55+zz(p.xz*vec2(2.7,3.6))*.45,ne=smoothstep(2.1,.7,p.y+(n2-.5)*.6),la=smoothstep(.50,.72,zz(p.xz*1.9)*.5+zz(p.xz*4.7+3.)*.5);vec3 hs=mix(vec3(.60,.485,.325),vec3(.72,.61,.44),n2)*(.82+.30*hu)*(1.-.22*la*smoothstep(70.,15.,d));hs=mix(hs,vec3(.31,.245,.165),ne*.85);c=mix(c,hs,hk);gPe=mix(gPe,vec3(zz(p.xz*2.3)-zz(p.xz*2.3+vec2(.5,0.)),0.,zz(p.xz*2.3)-zz(p.xz*2.3+vec2(0.,.5)))*.55*smoothstep(60.,12.,d),hk);gRo=mix(gRo,mix(.95,.28,ne),hk);}}
 c*=mix(.42,1.,min(vM.z,1.));gPe-=uNap*max(0.,dot(gPe,uNap))*smoothstep(.12,-.12,dot(n,uNap));
 c=mix(c,c*vec3(1.20,.74,.58),uAlk*max(sk,tk*.6));diffuseColor.rgb=c;}`)
     .replace("#include <fog_fragment>",LEG).replace("#include <roughnessmap_fragment>","float roughnessFactor=gRo;").replace("#include <lights_fragment_end>",ALK+"\n reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(.12)+.4*reflectedLight.directDiffuse);")
     .replace("#include <normal_fragment_maps>","normal=normalize(normal+mat3(viewMatrix)*gPe*faceDirection);");};
  m.customProgramCacheKey=()=>"dolomithegy";return m;
}
