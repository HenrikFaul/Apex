/* Nippon légköre: fénypászták a cédrusok és a cseresznyefák közt, gomolygó hajnali köd, görögtűz füstje, sávfestés az autópályán;
   a kőszobor mohája, a papírsárkányok belső fénye és a hídpilonok alsó megvilágítása. */
import * as THREE from "three";
import {NS} from "./nippon-palya.js";
import {propU} from "./props.js";
import {kep,tart,LEG,LEGF,LEGU,U,sav} from "./garda-kozos.js";
const A={};const any=(k,f)=>A[k]||(A[k]=tart(f()));
const LU={uFeny:{value:0},uKod2:{value:0},uKs:{value:new THREE.Color(1,1,1)},uT:U.uIdo,uNap:U.uNap,uNi:propU.night,uVk:{value:0}};
/* a nippon.js kockánként állítja: hol jár az autó, milyen fényben */
export function legkorAll(s,nap,ni,kod,fg){LU.uFeny.value=nap*(1-ni)*Math.max(kod,1.*sav(s,NS.turnpike-250,NS.turnpikevege+250,250));LU.uKod2.value=nap*(1-ni)*Math.max(.9*kod,.55*sav(s,NS.ashi-500,NS.szamuraj+400,300),.5*(1-ni)*(s<1700?1:0));LU.uVk.value=ni;if(fg)LU.uKs.value.copy(fg);}
/* ---------- fénypászták: a Nap irányába dőlő, a néző felé forduló puha sávok ---------- */
export function pasztak(C,T){
  const E=C.W/2,r=C.rng(0xfe21),P=[],R=[],Q=[],I=[];let n=0;
  const egy=(x,y,z,h,w,e)=>{const f=r();for(let k=0;k<4;k++){P.push(x,y,z);R.push(k&1?1:-1,k>>1);Q.push(h,w,e,f);}I.push(n,n+1,n+2,n+1,n+3,n+2);n+=4;};
  const s2=C.low?.4:1;
  for(let i=0;i<150*s2;i++){const s=NS.szentely-430+r()*820,sg=r()<.5?-1:1,o=E+1+Math.pow(r(),1.4)*34,p=C.sideSpot(s,sg,o);egy(p.x,T.talaj(s,sg,o)-1,p.z,26+r()*16,1.8+r()*3.4,.34+r()*.42);}
  for(let i=0;i<130*s2;i++){const s=NS.turnpike-160+r()*(NS.turnpikevege-NS.turnpike+320),sg=r()<.5?-1:1,o=r()*(E+9),p=C.sideSpot(s,sg,o);egy(p.x,T.talaj(s,sg,Math.max(o,E))-.4,p.z,12+r()*6,.9+r()*1.9,.7+r()*.7);}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(P,3));g.setAttribute("aR",new THREE.Float32BufferAttribute(R,2));g.setAttribute("aQ",new THREE.Float32BufferAttribute(Q,4));g.setIndex(I);
  const o=new THREE.Mesh(g,any("pa",()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:LU,vertexShader:`attribute vec2 aR;attribute vec4 aQ;uniform vec3 uNap;uniform float uT,uFeny;varying vec3 vQ;
 void main(){vec3 t=normalize(vec3(uNap.x,max(uNap.y,.55)*1.5,uNap.z)),b=position+t*aQ.x*aR.y,c=normalize(cross(t,cameraPosition-b));vec3 p=b+c*aR.x*aQ.y*(.75+.5*aR.y);float d=distance(p,cameraPosition);
 vQ=vec3(aR,aQ.z*(.55+.45*sin(uT*.23+aQ.w*40.))*smoothstep(14.,46.,d)*smoothstep(330.,130.,d)*uFeny);gl_Position=vQ.z>.004?projectionMatrix*viewMatrix*vec4(p,1.):vec4(2.,2.,2.,1.);}`,
   fragmentShader:"varying vec3 vQ;void main(){float a=1.-vQ.x*vQ.x;a*=a*smoothstep(0.,.22,vQ.y)*smoothstep(1.,.45,vQ.y);gl_FragColor=vec4(vec3(1.,.84,.58)*a*vQ.z*.17,1.);}"})));
  o.name="nippon-fenypaszta-uj-";o.frustumCulled=false;o.renderOrder=6;o.userData.noMerge=true;C.G.add(o);C.stats.dolomiti.paszta=n/4;
}
/* ---------- ködfoszlányok és füst: a néző felé forduló, zajból szőtt gomolyok ---------- */
export function gomolyok(C,T){
  const E=C.W/2,r=C.rng(0x60d1),P=[],R=[],Q=[],K=[],I=[];let n=0;
  const egy=(x,y,z,w,h,e,k)=>{const f=r();for(let q=0;q<4;q++){P.push(x,y,z);R.push(q&1?1:-1,q>>1?1:-1);Q.push(w,h,e,f);K.push(k);}I.push(n,n+1,n+2,n+1,n+3,n+2);n+=4;};
  const s2=C.low?.4:1,pad=(a,b,db,o0,o1,sgk,e)=>{for(let i=0;i<db*s2;i++){const s=a+r()*(b-a),sg=sgk||(r()<.5?-1:1),o=E+o0+r()*(o1-o0),p=C.sideSpot(s,sg,o),h=2.2+r()*3.4;egy(p.x,T.talaj(s,sg,o)+h*.62,p.z,12+r()*16,h,e*(.6+.5*r()),0);}};
  pad(NS.szentely-520,NS.szentely+460,90,8,60,0,.62);pad(NS.ashi-300,NS.szamuraj+260,34,26,90,0,.42);pad(60,1500,40,24,80,0,.34);
  /* görögtűz füstje a célegyenes nézői fölött: piros és fehér */
  for(let i=0;i<34;i+=C.low?2:1){const s=NS.cel-300+i*11.5+r()*4,sg=i%2?1:-1,p=C.sideSpot(T.s2(s),sg,E+4.8+r()*1.6);for(let k=0;k<(C.low?3:7);k++)egy(p.x,p.y+2.4,p.z,1,1,.8,i%3===1?2:1);}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(P,3));g.setAttribute("aR",new THREE.Float32BufferAttribute(R,2));g.setAttribute("aQ",new THREE.Float32BufferAttribute(Q,4));g.setAttribute("aK",new THREE.Float32BufferAttribute(K,1));g.setIndex(I);
  const o=new THREE.Mesh(g,any("go",()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:LU,vertexShader:`attribute vec2 aR;attribute vec4 aQ;attribute float aK;uniform float uT,uKod2,uVk;varying vec4 vQ;varying vec3 vK;
 void main(){vec3 p=position;vec2 m=aQ.xy;float a=aQ.z*uKod2,f=0.;if(aK>.5){float t=fract(uT*.085+aQ.w*7.31);m=vec2(.8+t*7.);p+=vec3(t*t*6.*sin(aQ.w*40.)+t*2.5,t*12.,t*t*6.*cos(aQ.w*31.));a=1.5*aQ.z*uVk*smoothstep(0.,.05,t)*(1.-t)*sqrt(1.-t);f=1.-t;}else p.xz+=3.*vec2(sin(uT*.05+aQ.w*50.),cos(uT*.043+aQ.w*37.));
 float d=distance(p,cameraPosition);a*=smoothstep(4.,aK>.5?9.:26.,d)*smoothstep(560.,260.,d);vK=vec3(aK,f,aQ.w);vQ=vec4(aR,a,aQ.w);vec4 v=viewMatrix*vec4(p,1.);v.xy+=aR*m;gl_Position=a>.006?projectionMatrix*v:vec4(2.,2.,2.,1.);}`,
   fragmentShader:`uniform float uT;uniform vec3 uKs;varying vec4 vQ;varying vec3 vK;float zh(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float zz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(zh(i),zh(i+vec2(1,0)),f.x),mix(zh(i+vec2(0,1)),zh(i+vec2(1,1)),f.x),f.y);}
 void main(){vec2 q=vQ.xy*(vK.x>.5?vec2(1.6):vec2(3.,1.1))+vQ.w*60.+vec2(uT*.05,-uT*.02);float n=zz(q*1.3)*.55+zz(q*2.9+7.)*.30+zz(q*6.1)*.15,k=max(0.,1.-dot(vQ.xy,vQ.xy)),a=k*k*smoothstep(.22,.78,n+k*.25)*vQ.z;
 vec3 c=uKs*1.12;if(vK.x>.5){vec3 f=vK.x>1.5?vec3(.62,.60,.58):vec3(.95,.075,.045);c=f*(.20+1.7*vK.y*vK.y*vK.y)+vec3(.035,.022,.030);}if(a<.004)discard;gl_FragColor=vec4(c,a*.75);}`})));
  o.name="nippon-gomoly-uj-";o.frustumCulled=false;o.renderOrder=5;o.userData.noMerge=true;C.G.add(o);C.stats.dolomiti.gomoly=n/4;
}
/* ---------- festett sávok az autópályán: két szaggatott vonal a középső mellett ---------- */
export function savok(C,T,a,b,sok){
  const l=[],g=new THREE.PlaneGeometry(1,1);g.rotateX(-Math.PI/2);for(let s=a;s<b;s+=12)for(const o of[-3,3]){const m=C.sampleAt(T.s2(s));l.push({x:m.pos.x+m.side.x*o,y:m.pos.y+C.bankY(m.idx,o)+.028,z:m.pos.z+m.side.z*o,rx:-Math.asin(m.tan.y),rot:Math.atan2(m.tan.x,m.tan.z),sx:.17,sy:1,sz:5.4});}
  sok(C,g,any("sv",()=>new THREE.MeshStandardMaterial({color:0xd6d6d0,roughness:.62,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4})),l,520,"nippon-sav");
}
/* ---------- közös: helyi hely, világirányú normális ---------- */
const VS=s=>{s.vertexShader="varying vec3 vWP,vWN,vLP;\n"+s.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
 vLP=position;
#ifdef USE_INSTANCING
 vWP=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;vWN=mat3(modelMatrix)*mat3(instanceMatrix)*normal;
#else
 vWP=(modelMatrix*vec4(position,1.)).xyz;vWN=mat3(modelMatrix)*normal;
#endif`);};
const DOMB=`vec3 domb(vec3 n,float h){vec3 sx=dFdx(vViewPosition),sy=dFdy(vViewPosition),a=cross(sy,n),b=cross(n,sx);float d=dot(sx,a);vec3 g=sign(d)*(dFdx(h)*a+dFdy(h)*b);return normalize(abs(d)*n+g);}
float z3(vec3 p,vec3 w){return zz(p.zy)*w.x+zz(p.xz+9.)*w.y+zz(p.xy+17.)*w.z;}
`;
/* mállott kő mohával (te=1) vagy patinás bronz (te=0); a talapzat valódi kőfalból, tal: a talapzat teteje a modellben */
export function szoborAnyag(m,te,tal){
  const ku={value:kep("kofal")};m.userData.reszlet=1;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,LEGU,{tKu:ku});VS(s);
    s.fragmentShader=LEGF+"uniform sampler2D tKu;varying vec3 vWN,vLP;\n"+s.fragmentShader.replace("void main() {",DOMB+"void main() {")
     .replace("#include <color_fragment>",`#include <color_fragment>
 vec3 wn=normalize(vWN),tw=pow(abs(wn),vec3(4.));tw/=tw.x+tw.y+tw.z;float tv=1./(1.+length(vViewPosition)*.012),n1=z3(vWP*.55,tw),n2=z3(vWP*2.3,tw),n3=z3(vWP*8.5,tw),n4=z3(vWP*23.,tw),mag=0.,moh=0.,tl=smoothstep(${tal.toFixed(2)}+.05,${tal.toFixed(2)}-.05,vLP.y);
 vec3 ko=texture2D(tKu,vWP.zy*.21).rgb*tw.x+texture2D(tKu,vWP.xz*.21).rgb*tw.y+texture2D(tKu,vWP.xy*.21).rgb*tw.z;ko=mix(ko*vec3(.92,.94,.88),vec3(.20,.205,.185)*(.7+.6*n2),smoothstep(.55,.85,wn.y));
 float cs=smoothstep(.42,.75,z3(vec3(vWP.x*2.6,vWP.y*.16,vWP.z*2.6),tw)),rep=smoothstep(.06,.0,abs(n1*.6+n2*.4-.5))*step(.45,n3);
 {vec3 c=diffuseColor.rgb;c*=${te?".58+.55*n2+.36*(n3-.5)+.30*(n4-.5)":".80+.30*n2+.20*(n3-.5)"};c*=1.-${te?".46":".30"}*cs;c*=1.-${te?".55":".20"}*rep;c=mix(c,c*vec3(1.18,1.04,.84),smoothstep(.55,.8,n1)*${te?".5":".7"});
  ${te?"":"c=mix(c,vec3(.115,.225,.190)*(.6+.8*n3),smoothstep(.50,.78,n2*.6+cs*.45+max(0.,wn.y)*.18)*.55);"}
  c=mix(c,ko*(.62+.5*n1),tl);
  float fel=wn.y*.62+(n1-.5)*1.5+(n2-.5)*.75+(1.-smoothstep(.03,.20,dot(diffuseColor.rgb,vec3(.33))))*.20;moh=smoothstep(.30,.62,fel+${te?".05":"-.32"}+tl*.12);
  vec3 mz=mix(vec3(.052,.082,.018),vec3(.175,.205,.045),n3*.6+n4*.4)*(.75+.5*n2);diffuseColor.rgb=mix(c,mz,moh*${te?".92":".6"})*${te?"1.":"1.35"};}
 mag=(mix(${te?".050*n2+.028*n3+.010*n4-.05*rep":".012*n2+.008*n3"},dot(ko,vec3(.33))*.16,tl)+moh*(.05+.030*n3+.018*n4))*tv;`)
     .replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
 roughnessFactor=mix(roughnessFactor*(1.-${te?".40":".10"}*cs),.97,moh);`)
     .replace("#include <normal_fragment_maps>","#include <normal_fragment_maps>\n normal=domb(normal,mag);")
     .replace("#include <fog_fragment>",LEG);};
  m.customProgramCacheKey=()=>"nipszobor"+te+tal;m.needsUpdate=true;}
/* papírsárkány: drótvázra feszített, festett papír, belülről izzókkal; a váz és a tusvonal sötét */
export function nebutaAnyag(m){
  m.emissiveMap=null;m.emissive.setRGB(0,0,0);m.roughness=.62;m.userData.reszlet=1;
  m.onBeforeCompile=s=>{s.uniforms.uNi=propU.night;Object.assign(s.uniforms,LEGU);VS(s);
    s.fragmentShader=LEGF+"uniform float uNi;varying vec3 vWN,vLP;\n"+s.fragmentShader
     .replace("#include <emissivemap_fragment>",`{vec3 c=diffuseColor.rgb;float lu=dot(c,vec3(.30,.55,.15)),sm=max(c.r,max(c.g,c.b));c=c*pow(max(lu,.02)*3.2,.55);c=mix(vec3(lu),c,1.28);
 vec3 vi=normalize(vViewPosition);float fa=clamp(dot(normalize(normal),vi),0.,1.);
 /* festett fej: vörös homlok és orr, fehér tusrajz a pofán */ float fj=smoothstep(-8.6,-9.8,vLP.x)*smoothstep(3.6,4.6,vLP.y);{float a=zz(vLP.xy*vec2(1.5,2.6)+vLP.z*2.),b=abs(fract(vLP.y*1.35+.55*sin(vLP.x*2.1)+vLP.z*.3)-.5);vec3 f=mix(c,vec3(.95,.13,.03),smoothstep(.42,.62,a+.25*smoothstep(6.6,8.2,vLP.y)));f=mix(f,vec3(1.,.86,.62),smoothstep(.40,.47,b)*.85);f=mix(f,vec3(.02,.09,.04),smoothstep(.035,.0,abs(b-.36))*.8);c=mix(c,f,fj*.85);lu=dot(c,vec3(.30,.55,.15));}
 vec3 q=vLP*vec3(.62,.75,.9);float iz=.35+1.05*pow(zz(q.xy*1.15+q.z),1.4),fo=0.;{vec2 g=abs(fract(vec2(vLP.x*.62+vLP.y*.12,vLP.y*.70))-.5);fo=max(smoothstep(.478,.496,g.x),smoothstep(.478,.496,g.y))*smoothstep(90.,30.,length(vViewPosition));}
 float be=mix(.22,1.35,pow(fa,1.25))*iz;c*=mix(vec3(1.05,.82,.62),vec3(1.28,1.06,.66),fa);
 totalEmissiveRadiance+=(c*be*mix(1.35,.70,smoothstep(.25,.62,lu))+vec3(1.,.55,.16)*pow(fa,5.)*iz*.05)*(1.-.55*fo)*smoothstep(.25,1.,uNi);diffuseColor.rgb*=mix(1.,.35,uNi);}`)
     .replace("#include <fog_fragment>",LEG);};
  m.customProgramCacheKey=()=>"nipnebuta";m.needsUpdate=true;}
/* pilon: a lábaknál álló reflektorok alulról mossák fényükkel; szin: a fény színe, elo: erő */
export function pilonAnyag(m,szin,ero,mag){
  m.emissiveMap=null;m.emissive.setRGB(0,0,0);m.userData.reszlet=1;const c=szin.map(v=>v.toFixed(3)).join();
  m.onBeforeCompile=s=>{s.uniforms.uNi=propU.night;Object.assign(s.uniforms,LEGU);VS(s);s.vertexShader="varying vec3 vLN;\n"+s.vertexShader.replace("vLP=position;","vLP=position;vLN=normal;");
    s.fragmentShader=LEGF+"uniform float uNi;varying vec3 vWN,vLP,vLN;\n"+s.fragmentShader
     .replace("#include <emissivemap_fragment>",`{/* az útpálya fölé érő gerendaél nem látszik */if(abs(vLP.x)<9.3&&abs(vLP.y)<.95)discard;float y=vLP.y,n=smoothstep(.30,.85,uNi),h=clamp(y/${mag.toFixed(1)},0.,1.),
 su=y<0.?.55*exp(y*.05):.20+1.10*exp(-y*.050)+.40*exp(-abs(y-30.)*.11)*step(28.,y)+.22*exp(-(${mag.toFixed(1)}-y)*.09),
 ol,ko=smoothstep(170.,35.,length(vViewPosition));vec3 an=abs(normalize(vLN));/* a belső oldal kapja a reflektorok fényét, a menetirányú lap félárnyékos */ol=an.x*1.05+an.z*.70+an.y*.30;float hv=an.x>an.z?vLP.z:vLP.x,va=smoothstep(.488,.496,abs(fract(y/6.2)-.5))+.7*smoothstep(.490,.497,abs(fract(hv/2.6+.5*step(.5,fract(y/12.4)))-.5));ol*=1.-.30*min(1.,va)*ko;
 /* hegesztett acéllemezek árnyalata, csavarsorok, lefolyó por */{float le=fract(sin(dot(floor(vec2(hv/2.6,y/6.2)),vec2(12.98,78.23)))*43758.5);vec2 cv=vec2(hv/.31,y/.31),cf=fract(cv)-.5;float cs=smoothstep(.20,.10,length(cf))*step(.455,abs(fract(y/6.2)-.5))*smoothstep(60.,18.,length(vViewPosition));ol*=(.90+.10*le)*(.80+.20*zz(vec2(hv*2.3,y*.16)))*(.88+.12*zz(vWP.xz*.4+y*.13))*(1.+.35*cs);}
 totalEmissiveRadiance+=mix(vec3(${c}),vec3(.80,.92,1.),smoothstep(.75,1.35,su)*.55)*su*ol*n*${ero.toFixed(2)};diffuseColor.rgb*=mix(1.,.40,n);}`)
     .replace("#include <fog_fragment>",LEG);};
  m.customProgramCacheKey=()=>"nippilon"+c+ero+mag;m.needsUpdate=true;}
/* ---------- fényragyogás: éjjel erősebb, a pálya elhagyásakor minden visszaáll ---------- */
const RA={a:null,i:null};
export function ragyogas(b,n){
  if(!b)return;const q=RA.i;if(q&&(b.strength!==q[0]||b.radius!==q[1]||b.threshold!==q[2]))RA.i=RA.a=null;
  if(n<.01){if(RA.i){[b.strength,b.radius,b.threshold]=RA.a;RA.i=RA.a=null;}return;}
  if(!RA.a)RA.a=[b.strength,b.radius,b.threshold];const[x,y,z]=RA.a;b.strength=x+(Math.max(x,.42)-x)*n;b.radius=y+(Math.max(y,.55)-y)*n;b.threshold=z+(Math.min(z,1.06)-z)*n;RA.i=[b.strength,b.radius,b.threshold];}
/* ---------- a szakaszok saját visszfénye: aranyló reggel, illetve párás erdő sötét fafallal, hogy a nedves úton ne kék ég csillanjon ---------- */
export function hangulatEg(renderer,f){
  const s=new THREE.Scene(),g=new THREE.SphereGeometry(10,40,28),c=[],p=g.attributes.position,k=new THREE.Color(),q=f==="kod"?[[-1,.05,.055,.04],[-.02,.07,.075,.05],[.10,.10,.12,.075],[.38,.16,.175,.12],[.60,.52,.50,.41],[1,.70,.68,.60]]:[[-1,.16,.13,.10],[-.02,.30,.22,.15],[.02,1.35,.88,.52],[.16,1.15,.86,.66],[.45,.62,.66,.78],[1,.34,.46,.70]];
  for(let i=0;i<p.count;i++){const y=p.getY(i)/10+(f==="kod"&&Math.abs(p.getY(i))<6?.07*Math.sin(Math.atan2(p.getZ(i),p.getX(i))*11):0);let j=0;while(j<q.length-2&&y>q[j+1][0])j++;const a=q[j],b=q[j+1],t=Math.min(1,Math.max(0,(y-a[0])/(b[0]-a[0])));k.setRGB(a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t,a[3]+(b[3]-a[3])*t);c.push(k.r,k.g,k.b);}
  g.setAttribute("color",new THREE.Float32BufferAttribute(c,3));const m=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide});s.add(new THREE.Mesh(g,m));const e=new THREE.PMREMGenerator(renderer),t=e.fromScene(s,.02).texture;e.dispose();g.dispose();m.dispose();return t;}
/* ---------- festett égbolt: rózsás reggel a rajtnál, aranyló horizont a tónál, lángoló felhősávok a Yokohama-öböl fölött ---------- */
const EGU={uSz:{value:new THREE.Vector3()},uNap:U.uNap,uT:U.uIdo};
export function egAll(a,b,c){EGU.uSz.value.set(a,b,c);}
export function egbolt(C){
  const g=new THREE.SphereGeometry(13800,48,20,0,6.2832,0,1.62),m=new THREE.Mesh(g,any("eb",()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.BackSide,uniforms:EGU,
    vertexShader:"varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}",
    fragmentShader:`uniform vec3 uSz,uNap;uniform float uT;varying vec3 vP;float zh(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float zz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(zh(i),zh(i+vec2(1,0)),f.x),mix(zh(i+vec2(0,1)),zh(i+vec2(1,1)),f.x),f.y);}
 float fb(vec2 p){float a=0.,k=.5;for(int i=0;i<${C.mobil?4:6};i++){a+=k*zz(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;k*=.5;}return a;}
 vec3 sav4(float e,vec3 a,vec3 b,vec3 c,vec3 d){return mix(mix(mix(a,b,smoothstep(0.,.10,e)),c,smoothstep(.07,.30,e)),d,smoothstep(.24,.85,e));}
 void main(){vec3 d=normalize(vP);float e=max(d.y,0.);vec2 n=normalize(uNap.xz);float sa=dot(normalize(d.xz),n)*.5+.5,s2=sa*sa;
 vec2 p=d.xz/(e+.09)*vec2(1.);vec2 w=vec2(dot(p,vec2(.86,.51))*.42,dot(p,vec2(-.51,.86))*1.35)+uT*.0012;float t1=fb(w),t2=fb(w+n*.16),fe=smoothstep(.44,.72,t1+.10*zz(w*.31)),el=clamp((t1-t2)*5.+.5,0.,1.),lt=smoothstep(.0,.035,e);
 vec3 r=sav4(e,vec3(1.20,.74,.52),vec3(.98,.66,.62),vec3(.50,.50,.74),vec3(.20,.31,.60));r*=.80+.42*s2;r=mix(r,mix(vec3(.62,.46,.58),vec3(1.35,.84,.70),el*(.4+.6*s2)),fe*.55*lt);
 vec3 a=sav4(e,vec3(1.18,.86,.56),vec3(.98,.84,.68),vec3(.44,.60,.80),vec3(.16,.32,.62));a*=.82+.36*s2;a=mix(a,mix(vec3(.66,.66,.72),vec3(1.25,1.02,.80),el),fe*.35*lt);
 vec3 l=sav4(e,mix(vec3(.62,.20,.16),vec3(1.70,.50,.12),s2),mix(vec3(.46,.17,.22),vec3(1.05,.27,.13),s2),vec3(.30,.13,.24),vec3(.070,.075,.17));
 l=mix(l,mix(vec3(.12,.075,.14),mix(vec3(.95,.23,.20),vec3(1.95,.55,.13),smoothstep(.34,.02,e)*(.35+.65*s2)),smoothstep(.22,.85,el)*mix(.35,1.,smoothstep(.60,.05,e))),fe*.92*lt);
 float k=uSz.x+uSz.y+uSz.z;if(k<.004)discard;vec3 c=(r*uSz.x+a*uSz.y+l*uSz.z)/k;gl_FragColor=vec4(c,min(k,1.)*smoothstep(-.035,.012,d.y));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`})));
  m.name="nippon-egbolt-uj-";m.frustumCulled=false;m.renderOrder=-3;m.userData.noMerge=true;C.G.add(m);C.anims.push(()=>{const u=EGU.uSz.value;m.visible=u.x+u.y+u.z>.004;});}
