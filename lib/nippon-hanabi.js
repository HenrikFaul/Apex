/* Nippon: hanabi — hosszú, ívelt fénycsíkokból álló tűzijáték (pünkösdi rózsa, aranyfűz, pálma), megvilágított füsttel,
   és a város fénypárája az éjszakai látóhatáron. A robbanások színe a vízre, az útra és az autókra is rávetül. */
import * as THREE from "three";
import {NS} from "./nippon-palya.js";
import {propU} from "./props.js";
import {U} from "./garda-kozos.js";
import {HANA} from "./nippon-viz.js";
let _hn=null;
/* a robbanások felvillanó fénye a tájon és az autókon */
export const villanas=()=>_hn?_hn.f:null;
export const hanabiVege=()=>{_hn=null;};
const SZ=[[1,.05,.05],[1,.42,.06],[.05,.95,.48],[.08,.32,1],[.60,.08,1],[1,.10,.42],[1,.58,.20],[.04,.80,1]],ARANY=[1,.50,.13];
export function hanabi(C){
  const kis=C.mobil||C.low,DB=C.mobil?10:C.low?14:20,R=C.mobil?60:C.low?80:190,SG=kis?3:5,r=C.rng(0x4a4a),v=Math.random;
  const uP=Array.from({length:DB},()=>new THREE.Vector4(0,0,0,-9)),uC=Array.from({length:DB},()=>new THREE.Vector4(1,1,1,120)),uK=Array.from({length:DB},()=>new THREE.Vector4(1,1,1,0)),un={uP:{value:uP},uC:{value:uC},uK:{value:uK},uN:propU.night,uT:U.uIdo,uH:{value:720}};
  const KOZ=`uniform vec4 uP[${DB}],uC[${DB}],uK[${DB}];uniform float uN,uH;
vec3 hol(vec4 p,vec3 d,float R,float tip,float z,float s){float k=1.-exp(-s*(tip>.5&&tip<1.5?1.25:1.8));return p.xyz+d*R*k-vec3(0.,(tip>.5&&tip<1.5?9.5:5.)*s*s*(.6+.4*z),0.);}
`;
  /* ---------- sugarak: 0 pünkösdi rózsa, 1 aranyfűz, 3 pálma kevés vastag ággal ---------- */
  const D=[],I=[],S=[],ix=[],P=[];let n=0;
  for(let i=0;i<DB;i++)for(let k=0;k<R;k++){const u=1-2*(k+.5)/R,a=k*2.39996+r()*.25,q=Math.sqrt(1-u*u),m=k%6===0?.46:.93+r()*.09,z=r();for(let j=0;j<=SG;j++)for(const o of[-1,1]){P.push(0,0,0);D.push(q*Math.cos(a)*m,u*m,q*Math.sin(a)*m);I.push(i,z,k%6===0?1:0,k/R);S.push(j/SG,o);}for(let j=0;j<SG;j++){const q=n+j*2;ix.push(q,q+1,q+2,q+1,q+3,q+2);}n+=2*SG+2;}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(P,3));g.setAttribute("aD",new THREE.Float32BufferAttribute(D,3));g.setAttribute("aI",new THREE.Float32BufferAttribute(I,4));g.setAttribute("aS",new THREE.Float32BufferAttribute(S,2));g.setIndex(ix);
  const o=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:un,vertexShader:KOZ+`attribute vec3 aD;attribute vec4 aI;attribute vec2 aS;varying vec4 vC;
 void main(){int i=int(aI.x+.5);vec4 p=uP[i],c=uC[i],kk=uK[i];float t=p.w,tip=kk.w,f=0.,sz=1.;vec3 q=vec3(0.),e=vec3(0.),d=aD;vec3 col=c.rgb;
 if(t<0.){/* felszálló rakéta szikracsíkja */if(aI.y<.03){float s=1.+t/1.5-(1.-aS.x)*.20,s2=s+.01;q=vec3(p.x+sin(s*9.)*2.,p.y*max(0.,s*(2.-s)),p.z);e=vec3(p.x+sin(s2*9.)*2.,p.y*s2*(2.-s2),p.z);f=step(0.,s)*aS.x*.75;col=vec3(1.,.72,.38);}}
 else{float fuz=step(.5,tip)*step(tip,1.5),pal=step(2.5,tip),lag=mix(mix(.42,1.45,fuz),.95,pal),s=max(0.,t-lag*(1.-aS.x)*smoothstep(0.,lag,t));if(pal>.5&&fract(aI.w*150./7.)>.17)f=-9.;
  q=hol(p,d,c.w,tip,aI.y,s);e=hol(p,d,c.w,tip,aI.y,s+.03);float el=mix(3.,4.6,max(fuz,pal*.6)),h=smoothstep(el,el*.45,t+aI.y*.5);
  f+=h*pow(aS.x,mix(1.5,.8,fuz))*exp(-t*mix(.42,.22,fuz))*1.25;f*=mix(1.,.45+.9*step(.45,fract(t*8.+aI.y*17.)),smoothstep(el*.5,el*.75,t));sz=1.+pal*1.2;
  col=mix(c.rgb,kk.rgb,aI.z>.5?1.:smoothstep(.9,1.7,t));col=mix(col,vec3(1.,.50,.16),(1.-aS.x)*.30);col+=vec3(.8,.7,.5)*exp(-t*6.)*aS.x;}
 vec4 a=viewMatrix*vec4(q,1.),b=viewMatrix*vec4(e,1.);vec3 ir=b.xyz-a.xyz,ol=cross(ir,a.xyz);ol/=max(length(ol),1e-4);float w=max(.62*sz*(.45+.55*aS.x),-a.z*1.35/(uH*projectionMatrix[1][1]*.5));a.xyz+=ol*aS.y*w;vC=vec4(col*max(f,0.)*.78*(t<0.?1.:mix(.22,1.,smoothstep(.05,.75,t))),aS.y);gl_Position=f>.004&&uN>.87?projectionMatrix*a:vec4(2.,2.,2.,1.);}`,
   fragmentShader:"varying vec4 vC;void main(){float a=1.-vC.w*vC.w;gl_FragColor=vec4(vC.rgb*a,1.);\n#include <colorspace_fragment>\n}"}));
  /* ---------- füst: a szikrák színében derengő gomolyok ---------- */
  const fp=[],fs=[],fi=[],FU=kis?1:3;let m=0;for(let i=0;i<DB;i++)for(let k=0;k<FU;k++){const z=r();for(const[x,y]of[[-1,-1],[1,-1],[-1,1],[1,1]]){fp.push(0,0,0);fs.push(x,y,i,z);}fi.push(m,m+1,m+2,m+1,m+3,m+2);m+=4;}
  const fg=new THREE.BufferGeometry();fg.setAttribute("position",new THREE.Float32BufferAttribute(fp,3));fg.setAttribute("aF",new THREE.Float32BufferAttribute(fs,4));fg.setIndex(fi);
  const fo=new THREE.Mesh(fg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:un,vertexShader:KOZ+`attribute vec4 aF;varying vec4 vF;varying vec3 vC;
 void main(){int i=int(aF.z+.5);vec4 p=uP[i],c=uC[i];float t=max(p.w,0.),h=aF.w*40.,k=step(0.,p.w)*(exp(-t*.95)*smoothstep(0.,.12,t));vec3 q=p.xyz+vec3(sin(h),.35*cos(h*1.7),cos(h))*c.w*.38+vec3(t*7.,-t*t*2.,0.);vec4 v=viewMatrix*vec4(q,1.);v.xy+=aF.xy*c.w*(.62+.16*t);
 vF=vec4(aF.xy,aF.w,t);vC=mix(c.rgb,vec3(1.,.8,.6),.25)*k*.13;gl_Position=k>.01&&uN>.87?projectionMatrix*v:vec4(2.,2.,2.,1.);}`,
   fragmentShader:`varying vec4 vF;varying vec3 vC;float zh(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float zz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(zh(i),zh(i+vec2(1,0)),f.x),mix(zh(i+vec2(0,1)),zh(i+vec2(1,1)),f.x),f.y);}
 void main(){float k=max(0.,1.-dot(vF.xy,vF.xy));vec2 q=vF.xy*2.1+vF.z*30.+vF.w*.12;float n=zz(q)*.5+zz(q*2.3)*.3+zz(q*5.1)*.2;gl_FragColor=vec4(vC*k*k*smoothstep(.22,.80,n+.15*k),1.);
#include <colorspace_fragment>
}`}));
  for(const[q,nev,ro]of[[fo,"fust",7],[o,"",8]]){q.name="nippon-hanabi"+nev+"-uj-";q.frustumCulled=false;q.renderOrder=ro;q.userData.noMerge=true;C.G.add(q);}
  /* ---------- a város fénypárája: a kamerával együtt mozgó, hajnalpír nélküli bíbor-narancs derengés ---------- */
  {const h=new THREE.CylinderGeometry(5200,5200,2600,48,8,true),c=C.sampleAt((NS.neon+NS.asakusa)/2).pos,m=new THREE.Mesh(h,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.BackSide,blending:THREE.AdditiveBlending,uniforms:{uNi:propU.night,uV:{value:new THREE.Vector2(c.x,c.z)},uHp:HANA.uHp,uHc:HANA.uHc},vertexShader:"varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+vec3(cameraPosition.x,cameraPosition.y,cameraPosition.z),1.);}",
    fragmentShader:`uniform float uNi;uniform vec2 uV;uniform vec3 uHp,uHc;varying vec3 vP;float zh(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float zz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(zh(i),zh(i+vec2(1,0)),f.x),mix(zh(i+vec2(0,1)),zh(i+vec2(1,1)),f.x),f.y);}
 void main(){vec3 d=normalize(vP);vec2 k=uV-cameraPosition.xz;float ta=length(k),v=mix(.75,dot(normalize(d.xz),k/max(ta,1.))*.5+.5,smoothstep(500.,1800.,ta)),el=max(d.y,0.),a=atan(d.z,d.x),n=zz(vec2(a*9.,d.y*22.))*.6+zz(vec2(a*23.,d.y*51.+3.))*.4,s=smoothstep(-.03,.01,d.y);
 vec3 c=vec3(1.,.42,.16)*exp(-el*15.)*.085+vec3(.55,.18,.62)*exp(-el*6.5)*.075*(.55+.9*n)+vec3(.10,.10,.30)*exp(-el*3.)*.05;c*=.35+.9*v*v;
 vec3 h=normalize(uHp-cameraPosition);c+=uHc*(pow(max(dot(d,h),0.),9.)*.022*(.4+1.2*n));gl_FragColor=vec4(c*s*smoothstep(.235,.12,d.y)*smoothstep(.55,1.,uNi),1.);
#include <colorspace_fragment>
}`}));m.name="nippon-varosderenges-uj-";m.frustumCulled=false;m.renderOrder=-1;m.userData.noMerge=true;C.G.add(m);C.anims.push(()=>{m.visible=propU.night.value>.5;});}
  /* ---------- kilövés: a kamera előtti, közeli helyek közül ---------- */
  const a=C.sampleAt(NS.rainbow+340),c=C.sampleAt(NS.cel),hy=[];for(const[q,l]of[[430,-330],[640,90],[330,420],[820,-520],[960,330],[-300,-600],[900,-160],[-500,480]])hy.push([a.pos.x+a.tan.x*q+a.side.x*l,a.pos.z+a.tan.z*q+a.side.z*l]);for(const[q,l]of[[560,-260],[640,300],[820,20],[480,140],[-900,-520]])hy.push([c.pos.x+c.tan.x*q+c.side.x*l,c.pos.z+c.tan.z*q+c.side.z*l]);
  const ir=new THREE.Vector3();let el=-1,uj=true;
  _hn={f:{r:0,g:0,b:0}};C.anims.push(t=>{const f=_hn&&_hn.f,n=propU.night.value;o.visible=fo.visible=n>.87;const dt=el<0||t<el?0:Math.min(.1,t-el);el=t;if(!f)return;f.r=f.g=f.b=0;HANA.uHc.value.setRGB(0,0,0);if(!o.visible){uj=true;return;}un.uH.value=C.renderer?C.renderer.domElement.height:innerHeight*(devicePixelRatio||1);const cam=C.camera.position;C.camera.getWorldDirection(ir);let leg=0;
    for(let i=0;i<DB;i++){const p=uP[i],e=p.w,veg=uK[i].w===1?4.8:3.7;p.w+=dt;if(uj||e<=-1.5&&p.w>-1.5||p.w>veg){const l=hy.map(h=>{const x=h[0]-cam.x,z=h[1]-cam.z,d=Math.hypot(x,z);return[(x*ir.x+z*ir.z)/d+(d<300?-1:0)-d/2600+v()*.55,h];}).sort((a,b)=>b[0]-a[0])[0][1],q=v(),tip=q<.60?0:q<.80?1:3,s=tip===1||tip===3&&v()<.6?ARANY:SZ[Math.floor(v()*8)],b=tip===1?[1,.62,.24]:SZ[Math.floor(v()*8)];
       if(uj)p.w=-1.5+5.2*(i+v()*.6)/DB;else if(p.w>veg)p.w=-1.5-v()*.5;p.x=l[0]+(v()-.5)*230;p.z=l[1]+(v()-.5)*230;p.y=175+v()*170;uC[i].set(...s,(tip===1?125:105)+v()*100);uK[i].set(...b,tip);}
      if(p.w>0&&p.w<2){const d=Math.hypot(p.x-cam.x,p.z-cam.z),k=Math.exp(-p.w*2.2)*Math.min(1,p.w*14)*Math.exp(-d/1500);f.r+=uC[i].x*k;f.g+=uC[i].y*k;f.b+=uC[i].z*k;if(k>leg){leg=k;HANA.uHp.value.set(p.x,p.y,p.z);HANA.uHc.value.setRGB(uC[i].x*k*3,uC[i].y*k*3,uC[i].z*k*3);}}}
    uj=false;for(const q of["r","g","b"])f[q]=Math.min(.30,f[q]*.15);});
}
