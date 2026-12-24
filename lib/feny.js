/* Éjszakai fények: a hátsó lámpák vörös tükörcsíkja a vizes úton, utcai fények a fényezésen, díszvilágítás a házakon */
import * as THREE from "three";
import {propU} from "./props.js";

/* Vörös csíkok az autók mögött. Autónként egy lap, az autó mátrixával mozog. */
const MAX=26,csikMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-5,uniforms:{uE:{value:0}},
  vertexShader:"attribute float aF;varying vec2 vP;varying vec3 vW;varying float vF;void main(){vP=position.xz;vF=aF;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}",
  fragmentShader:`uniform float uE;varying vec2 vP;varying vec3 vW;varying float vF;
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){float z=(vP.y-1.6)/8.4,g=n(vec2(vP.x*15.,vP.y*.9+vW.x*.15))*.62+n(vW.xz*46.)*.38,k=n(vW.xz*vec2(2.1,2.1)),x=abs(vP.x)+(g-.5)*.16,w=.26+z*.34,sq=(x-.66)/w,s=exp(-sq*sq);
 float a=s*exp(-z*2.7)*smoothstep(0.,.05,z)*(1.-smoothstep(.75,1.,z))*(.45+.75*g)*(.6+.7*k);gl_FragColor=vec4(vec3(1.,.035,.02)*a*vF*uE,1.);}`});
const geo=new THREE.PlaneGeometry(3,8.4,1,4);geo.rotateX(-Math.PI/2);geo.translate(0,.045,5.8);geo.setAttribute("aF",new THREE.InstancedBufferAttribute(new Float32Array(MAX),1));
export const farokCsik=new THREE.InstancedMesh(geo,csikMat,MAX);farokCsik.name="farokCsik";farokCsik.frustumCulled=false;farokCsik.renderOrder=4;farokCsik.userData.noMerge=true;farokCsik.visible=false;
export function farokFrissit(autok,ero){
  farokCsik.visible=ero>.01;if(!farokCsik.visible)return;csikMat.uniforms.uE.value=ero;let k=0;
  for(const o of autok.slice().reverse()){const g=o&&o.visual&&o.visual.group;if(!g||!g.visible||k>=MAX)continue;g.updateMatrixWorld();farokCsik.setMatrixAt(k,g.matrixWorld);geo.attributes.aF.array[k++]=(k===0?.62:.8)+1.1*Math.min(1,o.brakeInput||0);}
  farokCsik.count=k;farokCsik.instanceMatrix.needsUpdate=true;geo.attributes.aF.needsUpdate=true;
}
/* Fényezés éjjel: elsuhanó lámpasor, a látóhatáron a város meleg sávja. Az autó saját terében számol. */
export const FENYEZES=`{vec3 vp=(vec4(-vViewPosition,0.)*viewMatrix).xyz,wn=inverseTransformDirection(normal,viewMatrix),R=mat3(uCarInv)*reflect(normalize(vp),wn);
 float fr=.10+.90*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),4.),az=atan(R.x,R.z);
 vec3 L=vec3(1.,.62,.30)*exp(-abs(R.y-.10)*8.)*(.35+.65*sin(az*9.+uCarInv[3].z*.21)*sin(az*23.-uCarInv[3].z*.13))*.9+vec3(.10,.15,.34)*smoothstep(-.1,.7,R.y);
 if(R.y>.06){vec3 H=vCarP+R*(8.2/R.y);vec2 q=vec2(abs(H.x)-7.,(fract((H.z-uCarInv[3].z)/18.)-.5)*18.);L+=vec3(1.,.80,.55)*7.*exp(-dot(q,q)*.38)*exp(-length(H.xz)*.03);}
 totalEmissiveRadiance+=max(L,0.)*fr*uTeamNight*.75*gW*uLakk;
 /* nappal: tiszta, éles lakk — ég, látóhatár, fasor és út tükre, benne a nap csillanása */
 vec3 Rw=reflect(normalize(vp),wn);float t=1.-fr,az2=atan(Rw.x,Rw.z),fa=.055+.05*sin(az2*7.+uCarInv[3].z*.05)*sin(az2*17.+uCarInv[3].x*.04)+.02*sin(az2*61.);
 vec3 E=mix(uEgAlja,uEgTeteje,smoothstep(.02,.62,Rw.y))*(1.+.35*exp(-abs(Rw.y-.16)*9.));
 E=mix(uEgAlja*vec3(.13,.17,.11),E,smoothstep(fa-.015,fa+.03,Rw.y));E=mix(uEgAlja*vec3(.17,.17,.18),E,smoothstep(-.03,.0,Rw.y));
 float f5=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);f5*=f5*f5*f5;
 E*=.075+.62*f5;E+=uNapSzin*pow(max(dot(Rw,uNapIrany),0.),700.)*1.3;
 totalEmissiveRadiance+=E*uLakk*gW*(1.-uTeamNight)*(1.-.55*dot(diffuseColor.rgb,vec3(.33)));}`;
/* Amit a lakk nappal tükröz; képkockánként a pálya egéhez igazítva */
export const EG={uEgAlja:{value:new THREE.Color(.7,.78,.85)},uEgTeteje:{value:new THREE.Color(.2,.36,.7)},uNapIrany:{value:new THREE.Vector3(0,1,0)},uNapSzin:{value:new THREE.Color(1,.9,.75)}};
export function egFrissit(kod,nap,szin,ero){EG.uEgAlja.value.copy(kod);EG.uEgTeteje.value.setRGB(kod.r*.34,kod.g*.50,kod.b*.86);EG.uNapIrany.value.copy(nap).normalize();EG.uNapSzin.value.copy(szin).multiplyScalar(ero);}
/* Díszvilágítás a városi házakon: alulról meleg fény, a magas tornyok tetején színes fénykorona */
export const DISZFENY=`{float sor=vApexBldg.y,mag=vApexUv.y*sor*3.4,old=1.-step(.5,abs(vApexNormalO.y)),sz=fract(vApexBldg.z*.6180339);
 vec3 kor=sz<.3?vec3(.22,.45,1.):sz<.5?vec3(1.,.62,.24):sz<.68?vec3(.70,.28,1.):sz<.82?vec3(.12,.85,.95):vec3(1.,.82,.6);
 float ma=smoothstep(9.,16.,sor),teteje=(1.-vApexUv.y)*sor*3.4,borda=exp(-abs(fract(vApexUv.x*floor(vApexBldg.x*.5+1.))-.5)*9.);
 totalEmissiveRadiance+=old*uNight*(diffuseColor.rgb*vec3(1.,.66,.36)*(1.15*exp(-mag*.10)+.10)+ma*kor*(2.4*step(teteje,.9)+.34*exp(-teteje*.10)*(.35+.65*borda)));}`;
export function keepFeny(G,M){G.add(geo);M.add(csikMat);}
