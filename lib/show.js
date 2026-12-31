/* Nyomtatott és LED-palánk, tűzijáték, lézerek. Minden képe itt, vászonra rajzolva készül. */
import * as THREE from "three";
import {propU} from "./props.js";
import {mezoRajz} from "./plakat.js";

const F="'Arial Black',Impact,Arial,sans-serif",css=(c,a)=>a===undefined?"#"+c.toString(16).padStart(6,"0"):`rgba(${c>>16},${c>>8&255},${c&255},${a})`;
/* A = {led, bg:[2 szín], ink:[3 szín], text:[feliratok], art}; 32 m-es ismétlődő sáv: nyomtatva négy 8 m-es mező (a márkák a saját arculatukkal, lib/plakat.js), fényfalon nyolc 4 m-es */
export function wallTexture(A,rnd){
  const c=document.createElement("canvas"),W=4096,H=160,x=c.getContext("2d");c.width=W;c.height=H;
  if(A.led)for(let i=0;i<8;i++){const a=x.createLinearGradient(i*512,0,i*512+512,H),k=A.bg;a.addColorStop(0,css(k[i%2]));a.addColorStop(1,css(k[1-i%2]));x.fillStyle=a;x.fillRect(i*512,0,513,H);}
  if(A.led){ // folyó fényszálak
    x.globalCompositeOperation="lighter";
    for(let k=0;k<26;k++){const c0=A.ink[k%A.ink.length],y0=rnd()*H,am=14+rnd()*50,n=1+Math.floor(rnd()*4),ph=rnd()*6.28;x.strokeStyle=css(c0,.05+rnd()*.16);x.lineWidth=2+rnd()*22;x.beginPath();
      for(let q=0;q<=W;q+=16){const t=q/W*6.2832,y=y0+am*Math.sin(t*n+ph)+am*.4*Math.sin(t*(n+3)+ph*2);q?x.lineTo(q,y):x.moveTo(q,y);}x.stroke();}
    x.globalCompositeOperation="source-over";
  }
  const palm=(px,s,col)=>{x.strokeStyle=x.fillStyle=col;x.lineWidth=5*s;x.beginPath();x.moveTo(px,H);x.quadraticCurveTo(px+4,H-50*s,px+12*s,H-86*s);x.stroke();for(let k=0;k<9;k++){const a=-.3-k*.33;x.beginPath();x.ellipse(px+12*s+Math.cos(a)*24*s,H-86*s+Math.sin(a)*13*s+4,27*s,5*s,a*.75,0,7);x.fill();}};
  x.textBaseline="middle";
  if(!A.led)for(let i=0;i<4;i++){const vil=A.art==="miami"&&i===1,m=vil?[0xf6f1ea,0xf3e4e2]:A.bg,sotet=vil||(A.bg[0]>>8&255)>=140;x.save();x.beginPath();x.rect(i*1024,0,1024,H);x.clip();x.translate(i*1024,0);
    const w=mezoRajz(x,1024,H,A.text[i%A.text.length],m.map(q=>css(q)),A.ink.map(q=>css(q)),sotet);x.restore();if(A.art==="miami"&&w){x.save();x.beginPath();x.rect(i*1024,0,1024,H);x.clip();palm(i*1024+w+74,1.6,css(A.ink[i%2]));palm(i*1024+w+128,1.15,css(A.ink[1-i%2]));x.restore();}}
  else for(let i=0;i<8;i++){const t=A.text[i%A.text.length],big=i%2===0;let z=big?104:62;x.font=`italic 900 ${z}px ${F}`;const m=x.measureText(t).width,mw=big?470:285;if(m>mw){z*=mw/m;x.font=`italic 900 ${z}px ${F}`;}
    const X=i*512+(big?22:14),nev=t==="HENRISLABS";if(!nev){x.shadowColor=css(A.ink[i%A.ink.length]);x.shadowBlur=26;}
    if(nev){const s=Math.min(mw,m);x.fillStyle="#08080b";x.beginPath();x.moveTo(X+2,H*.52-z*.66);x.lineTo(X+s+30,H*.52-z*.66);x.lineTo(X+s+8,H*.52+z*.62);x.lineTo(X-20,H*.52+z*.62);x.fill();}
    x.fillStyle=nev?"#ff0000":"#fff";x.fillText(t,X,H*.52);x.shadowBlur=0;}
  if(A.led){x.fillStyle="rgba(0,0,0,.22)";for(let q=0;q<W;q+=64)x.fillRect(q,0,1.5,H);for(let y=0;y<H;y+=40)x.fillRect(0,y,W,1.5);}
  else{for(let q=0;q<W;q+=512){x.fillStyle=q%1024?"rgba(0,0,0,.22)":"rgba(0,0,0,.55)";x.fillRect(q,0,q%1024?2:4,H);}
    for(let k=0;k<260;k++){x.fillStyle=`rgba(${rnd()<.6?"20,20,22":"225,222,215"},${.04+rnd()*.13})`;x.fillRect(rnd()*W,H*(.35+rnd()*.6),30+rnd()*260,1+rnd()*4);}
    const d=x.createLinearGradient(0,H*.6,0,H);d.addColorStop(0,"rgba(18,16,14,0)");d.addColorStop(1,"rgba(18,16,14,.6)");x.fillStyle=d;x.fillRect(0,0,W,H);}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;t.anisotropy=8;return t;
}
export function wallMaterial(A,rnd){
  const map=wallTexture(A,rnd),m=new THREE.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:1,roughness:A.led?.3:.62,side:THREE.DoubleSide});
  m.onBeforeCompile=sh=>{sh.uniforms.uNight=propU.night;sh.uniforms.uT=propU.time;
    sh.vertexShader="varying float vWx;\n"+sh.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vWx=position.x*.03+position.z*.023;");
    sh.fragmentShader="uniform float uNight,uT;varying float vWx;\n"+sh.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
 float front=step(.004,vMapUv.y);totalEmissiveRadiance*=front*${A.led?"mix(.5,1.25,uNight)*(.75+.35*sin(vWx*2.-uT*1.6))":"mix(.02,.42,uNight)"};diffuseColor.rgb=mix(vec3(.32,.32,.33),diffuseColor.rgb,front);`);};
  m.customProgramCacheKey=()=>"palank"+(A.led?1:0);return m;
}

/* Tűzijáték: minden szikra egy vonal a pályája mentén (fej + csóva), a mozgást a grafikus kártya számolja */
export function fireworks(sites,rnd,low){
  const B=low?2:4,P=low?90:190,n=sites.length*B*P,a=new Float32Array(n*6),o=new Float32Array(n*6),c=new Float32Array(n*6),s=new Float32Array(n*4);let k=0;
  const pal=[[1,.36,.16],[1,.75,.32],[.25,.75,1],[1,.22,.62],[.62,.4,1],[.35,1,.62],[1,.92,.8]];
  sites.forEach((q,qi)=>{for(let b=0;b<B;b++){const ph=rnd(),col=pal[(qi*3+b*2)%7],col2=pal[(qi+b*3+1)%7],R=(q.r||62)*(.6+rnd()*.7),ox=(rnd()-.5)*110,oy=(rnd()-.5)*50,oz=(rnd()-.5)*110,ring=b%4===3;
    for(let i=0;i<P;i++,k++){const u=rnd()*2-1,t=rnd()*6.2832,w=Math.sqrt(1-u*u),sp=R*(ring?1:.72+.28*rnd()),d=ring?[Math.cos(i/P*6.2832),Math.sin(i/P*6.2832)*.93,Math.sin(i/P*6.2832)*.36]:[w*Math.cos(t),u,w*Math.sin(t)],C=i%3?col:col2;
      for(let e=0;e<2;e++){const j=(k*2+e)*3;a.set([q.x+ox,q.y+oy,q.z+oz],j);o.set([d[0]*sp,d[1]*sp,d[2]*sp],j);c.set(C,j);s.set([ph,e+rnd()*.0001],(k*2+e)*2);}}}});
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(a,3));g.setAttribute("aO",new THREE.BufferAttribute(o,3));g.setAttribute("aC",new THREE.BufferAttribute(c,3));g.setAttribute("aS",new THREE.BufferAttribute(s,2));
  const m=new THREE.LineSegments(g,fwMat);m.name="tuzijatek";m.frustumCulled=false;m.userData.noMerge=true;m.renderOrder=5;
  const pg=new THREE.BufferGeometry(),np=sites.length*B,pp=new Float32Array(np*3),pc=new Float32Array(np*3),ps=new Float32Array(np*2);for(let i=0;i<np;i++){const j=i*P*2;pp.set(a.subarray(j*3,j*3+3),i*3);pc.set(c.subarray(j*3+6,j*3+9),i*3);ps.set([s[j*2],0],i*2);}
  pg.setAttribute("position",new THREE.BufferAttribute(pp,3));pg.setAttribute("aC",new THREE.BufferAttribute(pc,3));pg.setAttribute("aS",new THREE.BufferAttribute(ps,2));
  const gl=new THREE.Points(pg,glowMat);gl.name="tuzijatekFeny";gl.frustumCulled=false;gl.userData.noMerge=true;gl.renderOrder=4;m.add(gl);return m;
}
const add={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending};
const fwMat=new THREE.ShaderMaterial({...add,uniforms:{uT:propU.time,uN:propU.night},
  vertexShader:`uniform float uT,uN;attribute vec3 aO,aC;attribute vec2 aS;varying vec3 vC;void main(){float t=fract(uT*.155+aS.x)*6.45-.4,e=floor(aS.y+.5),q=max(t-e*(.10+t*.10),0.),f=1.-exp(-q*1.9);
 vec3 p=position+aO*f;p.y-=q*q*2.6;float tw=.55+.45*sin(uT*31.+aO.x*9.+aO.z*7.);
 vC=aC*uN*step(0.,t)*(1.-smoothstep(1.7,3.9,t))*(2.6+3.*exp(-t*3.))*mix(1.,tw,smoothstep(1.2,2.4,t))*(1.-e*.82);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);if(vC.r+vC.g+vC.b<.01&&t>4.)gl_Position=vec4(2.,2.,2.,1.);}`,
  fragmentShader:"varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);}"});
const glowMat=new THREE.ShaderMaterial({...add,uniforms:{uT:propU.time,uN:propU.night},
  vertexShader:`uniform float uT,uN;attribute vec3 aC;attribute vec2 aS;varying vec3 vC;void main(){float t=fract(uT*.155+aS.x)*6.45-.4;vC=aC*uN*step(0.,t)*(exp(-t*1.4)*.34+exp(-t*9.)*1.2);vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=vC.r+vC.g+vC.b<.01?vec4(2.,2.,2.,1.):projectionMatrix*v;gl_PointSize=min(150.*projectionMatrix[1][1]*420./max(-v.z,1.),420.);}`,
  fragmentShader:"varying vec3 vC;void main(){float r=length(gl_PointCoord*2.-1.),f=max(0.,1.-r);gl_FragColor=vec4(vC*f*f*f,1.);}"});
/* Lézerlegyező: vékony, a kamera felé fordított fénysávok; tövüknél erősek, felfelé elfogynak */
const lzMat=new THREE.ShaderMaterial({...add,side:THREE.DoubleSide,uniforms:{uT:propU.time,uN:propU.night,uR:propU.rain},
  vertexShader:`uniform float uT;attribute vec3 aD,aC;attribute vec2 aQ;varying vec2 vQ;varying vec3 vC;void main(){float w=sin(uT*.35+aD.y*17.+position.x)*.16;vec3 d=normalize(vec3(aD.x*cos(w)-aD.z*sin(w),aD.y,aD.x*sin(w)+aD.z*cos(w)));
 vec4 a=modelViewMatrix*vec4(position+d*aQ.x*520.,1.);vec3 v=normalize((modelViewMatrix*vec4(d,0.)).xyz),s=normalize(cross(v,normalize(a.xyz))+vec3(1e-5,0.,0.));a.xyz+=s*aQ.y*(.55+.0016*length(a.xyz)+aQ.x*2.2);vQ=aQ;vC=aC;gl_Position=projectionMatrix*a;}`,
  fragmentShader:"uniform float uN,uR;varying vec2 vQ;varying vec3 vC;void main(){float e=max(1.-abs(vQ.y),0.);gl_FragColor=vec4(vC*uN*(e*e*.5+pow(e,9.)*.9)*pow(max(1.-vQ.x,0.),1.7)*(.8+uR*.4),1.);}"});
export function lasers(sites,rnd){
  const p=[],d=[],c=[],q=[],x=[],pal=[[.15,.55,1],[.5,.2,1],[.1,.9,1],[1,.18,.7]];let v=0;
  for(const s of sites)for(let i=0;i<7;i++){const a=s.rot+(i-3)*.27+(rnd()-.5)*.1,e=.42+rnd()*.5,D=[Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)],C=pal[(i+(s.hue||0))%4];
    for(const [l,w] of[[0,-1],[0,1],[1,-1],[1,1]]){p.push(s.x,s.y,s.z);d.push(...D);c.push(...C);q.push(l,w);}x.push(v,v+1,v+2,v+1,v+3,v+2);v+=4;}
  const g=new THREE.BufferGeometry();[["position",p,3],["aD",d,3],["aC",c,3],["aQ",q,2]].forEach(([n,l,k])=>g.setAttribute(n,new THREE.Float32BufferAttribute(l,k)));g.setIndex(x);
  const m=new THREE.Mesh(g,lzMat);m.name="lezerek";m.frustumCulled=false;m.userData.noMerge=true;m.renderOrder=5;return m;
}
export function keepShow(M){for(const m of [fwMat,glowMat,lzMat])M.add(m);}
