/* Szikrák: izzó, a mozgás irányába nyúló csíkok (fenéklemez, rázókő, falérintés, ütközés). A kilövés adataiból a kártya
   számolja a pályájukat — légellenállás, esés, pattogás az úton —, a processzor csak az új szikrákat írja be egy körpufferbe. */
import * as THREE from "three";
const DB=3600,geo=new THREE.InstancedBufferGeometry(),tomb=n=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(DB*4),4);a.setUsage(THREE.DynamicDrawUsage);geo.setAttribute(n,a);return a;};
geo.setAttribute("position",new THREE.Float32BufferAttribute([-1,0,0,1,0,0,-1,1,0,1,1,0],3));geo.setIndex([0,1,2,2,1,3]);geo.instanceCount=DB;
const P=tomb("aP"),V=tomb("aV"),S=tomb("aS"); // hely + kezdet · sebesség + élettartam · padló, vastagság (m), hő, fajta (0 csík, 1 fényfolt)
const u={uT:{value:0},uKam:{value:new THREE.Vector3()},uKep:{value:new THREE.Vector2(1,1)}};
const anyag=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:u,
  vertexShader:`uniform float uT;uniform vec3 uKam;uniform vec2 uKep;attribute vec4 aP,aV,aS;varying vec3 vQ;varying float vF;
vec3 hely(float t){float e=(1.-exp(-.8*t))/.8,y=aP.y,v=aV.y,r=t;const float G=15.;
 for(int i=0;i<4;i++){if(i==3){y=aS.x;break;}float d=sqrt(max(v*v+2.*G*(y-aS.x),0.)),m=(v+d)/G;if(r<=m){y+=v*r-.5*G*r*r;break;}r-=m;y=aS.x;v=d*(.46-.1*float(i));}
 return vec3(aP.x+aV.x*e,y,aP.z+aV.z*e);}
void main(){float t=uT-aP.w,q=t/aV.w;vF=aS.w;gl_Position=vec4(2.,2.,2.,1.);if(t<0.||q>=1.)return;
 vec3 a=hely(t);vec4 va=viewMatrix*vec4(a,1.);if(va.z>-.25)return;
 if(aS.w>.5){vec2 k=vec2(position.x,position.y*2.-1.);vQ=vec3(k,q);va.xy+=k*vec2(1.7,.55)*aS.y;gl_Position=projectionMatrix*va;vec4 e=projectionMatrix*vec4(va.xy,min(-.25,va.z+aS.y*.8),1.);gl_Position.z=e.z/e.w*gl_Position.w;vF+=aS.z;return;} // az izzás alját ne vágja el az út
 vec3 b=hely(max(0.,t-.02)),cs=(a-b)/max(min(t,.02),1e-3)-uKam;vec4 vb=viewMatrix*vec4(a-cs*min(t+.004,.021),1.);vb.z=min(vb.z,-.25);
 vec4 pa=projectionMatrix*va,pb=projectionMatrix*vb;vec2 d=(pb.xy/pb.w-pa.xy/pa.w)*uKep;float l=length(d);d=l>1e-5?d/l:vec2(0.,1.);
 float w=max(aS.y*projectionMatrix[1][1]/-va.z*uKep.y*(1.-.5*q),.95);                       // képpontban, legalább egy képpont széles
 vec4 c=mix(pa,pb,position.y);vec2 n=vec2(-d.y,d.x)*position.x-d*(1.-2.*position.y);c.xy+=n*w/uKep*c.w;gl_Position=c;vQ=vec3(position.xy,q);vF=-aS.z*min(1.,.35+aS.y*projectionMatrix[1][1]/-va.z*uKep.y);}`,
  fragmentShader:`varying vec3 vQ;varying float vF;
void main(){float q=vQ.z;vec3 c;
 if(vF>.5){float r=dot(vQ.xy,vQ.xy);if(r>1.)discard;c=vec3(1.,.50,.13)*(exp(-r*5.)-.0067)*(1.-q)*(vF-1.)+vec3(1.,.85,.6)*exp(-r*60.)*(vF-1.)*2.;}
 else{float m=exp(-vQ.x*vQ.x*2.6)*pow(1.-vQ.y,.8);c=mix(mix(vec3(1.,.78,.42),vec3(1.,.44,.08),smoothstep(0.,.3,q)),vec3(.95,.14,.015),smoothstep(.35,1.,q));c*=m*(-vF)*pow(1.-q,.6);}
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
export const szikrak=new THREE.Mesh(geo,anyag);szikrak.name="szikrak";szikrak.frustumCulled=false;szikrak.renderOrder=20;szikrak.visible=false;szikrak.userData.noMerge=true;
let fej=0,elso=0,uj=0,vege=0,kocka=0;const elozo=new THREE.Vector3(),most=new THREE.Vector3();let van=false;
/* egy szikra: hely, sebesség, élettartam, a padló magassága, vastagság, hő, fajta; elore: a képkockán belüli születési idő */
export function szikra(x,y,z,vx,vy,vz,elet,padlo=y-.12,vast=.014,ho=5,fajta=0,elore=0){
  const i=fej;fej=(fej+1)%DB;uj=Math.min(DB,uj+1);P.setXYZW(i,x,y,z,u.uT.value+elore);V.setXYZW(i,vx,vy,vz,elet);S.setXYZW(i,padlo,vast,ho,fajta);vege=Math.max(vege,u.uT.value+elet);
}
/* kockánként egyszer: idő, a kamera sebessége (ehhez képest nyúlnak meg a csíkok), az új szikrák feltöltése */
export function szikraKep(dt,kamera,szel,mag){
  kocka++;u.uT.value+=dt;most.setFromMatrixPosition(kamera.matrixWorld);if(dt>1e-4){elozo.subVectors(most,elozo).divideScalar(dt);if(van&&elozo.lengthSq()<14400)u.uKam.value.lerp(elozo,.5);else u.uKam.value.set(0,0,0);elozo.copy(most);van=true;}
  u.uKep.value.set(szel/2,mag/2);szikrak.visible=vege>u.uT.value;
  if(uj){for(const a of[P,V,S]){a.clearUpdateRanges();const n=Math.min(uj,DB-elso);a.addUpdateRange(elso*4,n*4);if(uj>n)a.addUpdateRange(0,(uj-n)*4);a.needsUpdate=true;}elso=fej;uj=0;}
  if(u.uT.value>900&&!szikrak.visible){u.uT.value=vege=0;P.array.fill(-1e4);P.clearUpdateRanges();P.needsUpdate=true;} // a számábrázolás pontos maradjon
}
/* Hol ér le a fenéklemez: a pálya adott pontjain, minden autónál ugyanott (12–40 méteres hullámok) */
const vl=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
export const bukkano=(s,suru=.34)=>{const c=Math.floor(s/72),h=vl(c);if(h>suru)return 0;const k=(c+.3+.4*vl(c+.5))*72,f=6+14*vl(c+7.3),d=Math.abs(s-k)/f;return d<1?(1-d*d)*(.55+.45*vl(c+3.1)):0;};
/* Fenékszikra egy autó alól; a képkocka idejére eső úton egyenletesen szóródik, ezért lassú gépen is folytonos.
   o: az autó, (x,y,z) a farka alatti hely, (fx,fz) menetirány, v sebesség m/s, ero 0..1, old: melyik oldalon (0: középen), ritka: 0..1 a távolság miatt */
export function fenek(o,x,y,z,fx,fz,v,ero,dt,old=0,ritka=1){
  if(o._szK!==kocka){o._szK=kocka;o._szT=0;}const kezd=o._szT+=dt;
  o._sz=(o._sz||0)+ero*dt*1700*ritka;let n=Math.floor(o._sz);if(!n)return;o._sz-=n;n=Math.min(n,90);const rx=-fz,rz=fx;
  while(n--){const e=old||(Math.random()<.5?-1:1),l=e*(old?.78+Math.random()*.2:.22+Math.random()*.42),k=1-.05-.62*Math.pow(Math.random(),1.7),o2=(Math.random()-.5)*6+e*Math.random()*4.5,g=Math.random(),r=Math.random()*dt,hx=x-fx*v*r,hz=z-fz*v*r;
    szikra(hx+rx*l,y+.05,hz+rz*l,fx*v*k+rx*o2,.5+4.6*g*g+(Math.random()<.07?2.6:0),fz*v*k+rz*o2,.14+.52*Math.pow(Math.random(),1.5),y+.012,.003+.007*Math.pow(Math.random(),2),2.2+5*Math.random(),0,kezd-r);}
  const l=old*.8;szikra(x+rx*l+rx*(Math.random()-.5)*.7,y+.05,z+rz*l+rz*(Math.random()-.5)*.7,fx*v,0,fz*v,.05+.03*Math.random(),y,.22+.3*Math.random()*ero,.12+.3*ero*Math.random(),1,kezd);
}
