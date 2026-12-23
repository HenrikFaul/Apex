/* Qiddiya: fényvetítés a sziklafalra, izzó LED-gyűrű, LED-oldalú felüljáró a pálya fölött */
import * as THREE from "three";
import {propU,propGeo} from "./props.js";
import {wallMaterial} from "./show.js";

let kep=null;
function vaszon(){ // két vetített kép egymás mellett: szintvonalak felirattal, illetve hegyek a kossal
  if(kep)return kep;const W=2048,H=512,c=document.createElement("canvas"),x=c.getContext("2d");c.width=W;c.height=H;
  const P=[];let q=11;const r=()=>(q=(q*16807)%2147483647)/2147483647;for(let i=0;i<14;i++)P.push([r()*.011+.002,r()*.014+.003,r()*6.3,.4+r()*.6]);
  const d=x.createImageData(W,H),mag=(i,j)=>P.reduce((s,[a,b,f,g],k)=>s+g*Math.sin(i*a*(k%2?1:-1)+j*b+f+Math.sin(j*.009+k)*1.3),0);
  let elozo=new Float32Array(W+1);for(let i=0;i<=W;i++)elozo[i]=mag(i,-1);
  for(let j=0;j<H;j++){const sor=new Float32Array(W+1);for(let i=0;i<=W;i++)sor[i]=mag(i,j);
    for(let i=0;i<W;i++){const v=sor[i]*1.9,g=Math.hypot(sor[i+1]-sor[i],elozo[i]-sor[i])*1.9+.004,t=Math.abs(v-Math.round(v))/g,f=Math.max(0,1-t/1.9),k=.5+.5*Math.sin(i*.004+j*.01),o=(j*W+i)*4;
      d.data[o]=f*(40+150*k)+10*k;d.data[o+1]=f*(215-110*k)+14*(1-k);d.data[o+2]=f*255+34;d.data[o+3]=255;}
    elozo=sor;}
  x.putImageData(d,0,0);x.globalCompositeOperation="lighter";
  for(let k=0;k<4;k++){const g=x.createLinearGradient(0,150+k*60,0,H);g.addColorStop(0,["rgba(40,220,255,.75)","rgba(90,110,255,.7)","rgba(190,70,255,.7)","rgba(255,60,190,.6)"][k]);g.addColorStop(.55,"rgba(20,20,90,.12)");g.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=g;x.beginPath();x.moveTo(1024,H);
    for(let i=0;i<=1024;i+=32)x.lineTo(1024+i,300+k*46-Math.abs(Math.sin(i*.0061+k*1.7))*150-r()*34);x.lineTo(W,H);x.fill();}
  x.globalCompositeOperation="source-over";x.textAlign="center";x.shadowColor="#19d8ff";x.shadowBlur=30;x.fillStyle="#fff";
  x.font="italic 900 118px 'Arial Black',Impact,Arial,sans-serif";for(let k=0;k<2;k++){x.fillText("SPEED PARK",512,250);x.font="700 54px Arial,sans-serif";x.fillText("A P E X   M O T O R S P O R T",512,330);x.font="italic 900 118px 'Arial Black',Impact,Arial,sans-serif";}
  kep=new THREE.CanvasTexture(c);kep.colorSpace=THREE.SRGBColorSpace;kep.anisotropy=4;kep.userData.shared=true;
  const im=new Image();im.onload=()=>{const h=400,w=h*im.width/im.height;x.shadowBlur=0;x.globalCompositeOperation="lighter";x.drawImage(im,1536-w/2,30,w,h);x.drawImage(im,1536-w/2,30,w,h);kep.needsUpdate=true;};im.onerror=()=>console.error("Hiányzó kép: kos");im.src="./assets/team/kos.webp";
  return kep;
}
const vMat={};
/* A szikla saját anyagának másolata, a pálya felőli oldalra vetített képpel */
export function vetit(mesh){
  const A=mesh.material;if(!vMat.m){const m=vMat.m=A.clone();m.userData.shared=true;
    m.onBeforeCompile=(sh,r)=>{A.onBeforeCompile(sh,r);sh.uniforms.tV={value:vaszon()};sh.uniforms.uVT=propU.time;
      sh.vertexShader="varying vec4 vVet;\n"+sh.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vVet=vec4(position.x,position.y,normal.z,step(.5,fract(sin(dot(instanceMatrix[3].xz,vec2(12.98,78.23)))*43758.5)));");
      sh.fragmentShader="uniform sampler2D tV;uniform float uVT;varying vec4 vVet;\n"+sh.fragmentShader.replace("#include <opaque_fragment>",`{vec2 q=vec2((vVet.x+58.)/116.,(vVet.y-9.)/46.);float be=smoothstep(0.,.05,q.x)*smoothstep(1.,.95,q.x)*smoothstep(0.,.12,q.y)*smoothstep(1.,.86,q.y)*smoothstep(.05,.35,vVet.z);
 vec3 v=texture2D(tV,vec2(clamp(q.x,.002,.998)*.5+vVet.w*.5,q.y)).rgb;outgoingLight=mix(outgoingLight,outgoingLight*.38,be*uNight)+v*be*uNight*(1.25+.35*sin(uVT*.8+vVet.x*.06));}
#include <opaque_fragment>`);};
    m.customProgramCacheKey=()=>"apexVetites";}
  mesh.material=vMat.m;return mesh;
}
/* Izzó gyűrű: türkizből bíborba */
export function izzoGyuru(R=38.4,y=40){
  const g=new THREE.TorusGeometry(R,.75,8,120),p=g.attributes.position,c=new Float32Array(p.count*3),K=new THREE.Color();
  for(let i=0;i<p.count;i++){const t=.5+.5*p.getX(i)/R;K.setRGB(.25+.75*(1-t)*.9,.95*t+.12,1).multiplyScalar(2.6);c.set([K.r,K.g,K.b],i*3);}
  g.setAttribute("color",new THREE.BufferAttribute(c,3));const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true}));m.position.y=y;m.name="wonder-gyuru-led";m.userData.noMerge=true;return m;
}
/* Felüljáró: beton hídtest, két oldalán folyó LED-fal; az x tengely keresztben áll a pályán. talp: x helyek a pilléreknek */
export function ledHid(A,rnd,hossz,talp,m0=8.4){
  const G=new THREE.Group();G.name="uj-ledhid";const beton=new THREE.MeshStandardMaterial({color:0x8d8578,roughness:.85}),s=new THREE.Shape();
  s.moveTo(-6.2,3.5);s.lineTo(-6.2,.6);s.lineTo(-3.2,-1.1);s.lineTo(3.2,-1.1);s.lineTo(6.2,.6);s.lineTo(6.2,3.5);s.lineTo(5.9,3.5);s.lineTo(5.9,1.2);s.lineTo(-5.9,1.2);s.lineTo(-5.9,3.5);
  const t=new THREE.ExtrudeGeometry(s,{depth:hossz,bevelEnabled:false});t.translate(0,m0,-hossz/2);t.rotateY(Math.PI/2);const o=(g,m)=>{const q=new THREE.Mesh(g,m);q.name="uj-ledhid";q.userData.noMerge=true;q.castShadow=true;G.add(q);return q;};o(t,beton);
  const led=wallMaterial(A,rnd);for(const z of[-1,1]){const g=new THREE.PlaneGeometry(hossz,3),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*hossz/76,.004+u.getY(i)*.99);if(z<0)g.rotateY(Math.PI);g.translate(0,m0+2.05,z*6.26);o(g,led);
    const e=new THREE.BoxGeometry(hossz,.14,.14);e.translate(0,m0+.48,z*6.28);o(e,new THREE.MeshBasicMaterial({color:new THREE.Color(z<0?0x37e0ff:0xff4fd0).multiplyScalar(2.4)}));}
  for(const x of talp){const g=new THREE.CylinderGeometry(3.1,1.35,m0,20,6),p=g.attributes.position;for(let i=0;i<p.count;i++){const k=(p.getY(i)/m0+.5);const w=1+k*k*k*.55;p.setX(i,p.getX(i)*w);p.setZ(i,p.getZ(i)*(.8+k*.35));}g.computeVertexNormals();g.translate(x,m0/2-1,0);o(g,beton);}
  return G;
}
export function keepVetites(M,T){if(vMat.m)M.add(vMat.m);if(kep)T.add(kep);}
