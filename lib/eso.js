/* Esőfüggöny: két, a kamerával mozgó henger. A tengelyük a cseppek autóhoz képesti útjára áll,
   ezért álló helyzetben függőlegesen esik, nagy sebességnél szemből sodródik a kamerára. */
import * as THREE from "three";
const csik=(oszlop,cella,ero)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.BackSide,fog:false,
  uniforms:{uE:{value:0},uY:{value:0},uH:{value:.3},uC:{value:new THREE.Color(.62,.72,.80)},uN:{value:oszlop},uL:{value:cella},uA:{value:ero}},
  vertexShader:"varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader:`uniform float uE,uY,uH,uN,uL,uA;uniform vec3 uC;varying vec2 q;
 float h(float n){return fract(sin(n*91.345)*47453.5453);}
 void main(){float a=0.;for(int i=0;i<2;i++){float k=float(i),x=q.x*uN*(1.+k*.6),c=floor(x),r=h(c+k*71.),y=q.y*uL*(.75+.4*r)+uY*(.88+.24*h(c+3.))+r*37.,l=floor(y),f=y-l;
  a+=step(.52,h(c*1.7+mod(l,512.)*13.1))*smoothstep(.055+.06*r,0.,abs(fract(x)-.5-.3*(h(c+l)-.5)))*smoothstep(0.,uH*.35,f)*smoothstep(uH,uH*.55,f)*(.45+.55*r);}
 a*=smoothstep(0.,.3,q.y)*smoothstep(1.,.7,q.y);gl_FragColor=vec4(uC,a*uE*uA);if(gl_FragColor.a<.004)discard;}`});
const F=new THREE.CylinderGeometry(1,1,1,40,1,true),R=[[4.6,24,250,11,.26],[10,40,420,14,.24]];
export const esofal=new THREE.Group();esofal.name="esofal";esofal.visible=false;
for(const[r,l,n,c,a]of R){const m=new THREE.Mesh(F,csik(n,c,a));m.scale.set(r,l,r);m.frustumCulled=false;m.renderOrder=18;m.userData.noMerge=true;esofal.add(m);}
const v=new THREE.Vector3(),fel=new THREE.Vector3(0,1,0),irany=new THREE.Vector3(0,1,0);
/* kv: a kamera sebessége (m/s) vagy null; ero: 0..1; vilag: mennyire világosak a cseppek */
export function esoKep(kamera,kv,ero,dt,vilag=1){
  esofal.visible=ero>.02;if(!esofal.visible)return;
  v.set(-3.2,30,-1.1);if(kv){v.x+=kv.x*.8;v.z+=kv.z*.8;}const s=v.length();irany.lerp(v.multiplyScalar(1/s),Math.min(1,dt*6)).normalize();
  esofal.position.copy(kamera.position);esofal.quaternion.setFromUnitVectors(fel,irany);
  esofal.children.forEach((m,i)=>{const u=m.material.uniforms;u.uE.value=ero;u.uY.value=(u.uY.value+dt*s*R[i][3]/R[i][1])%4096;u.uH.value=Math.min(.55,.16+s*.0055);u.uC.value.setRGB(.62*vilag,.72*vilag,.80*vilag);});
}
