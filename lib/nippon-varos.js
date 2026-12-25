/* Nippon, éjszakai Tokió: autópálya-híd, Yokohama Bay Bridge, Rainbow Bridge, felhőkarcolók, neonkanyon, lampionfüzérek, tűzijáték.
   Minden fény az alkonnyal és az éjjellel (propU.night) erősödik. */
import * as THREE from "three";
import {NS} from "./nippon-palya.js";
import {huzott} from "./garda.js";
import {propU} from "./props.js";
import {kep,sm,zaj,fbm,tart,LEG,LEGF,LEGU,U} from "./garda-kozos.js";
import {tav,HANA} from "./nippon-viz.js";
import {VIAD,viad,sok} from "./nippon-falu.js";
const A={};const any=(k,f)=>A[k]||(A[k]=tart(f()));
const L=NS.hossz,NI={uNi:propU.night},UP=new THREE.Vector3(0,1,0);
/* ---------- homlokzat: ablakrács, éjjel kivilágított irodák, földszinti üzletek, élekre futó díszfény ---------- */
const hazAnyag=()=>any("haz",()=>{const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.45,metalness:.05,envMapIntensity:.75});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,LEGU,NI,{tBo:{value:kep("n-bolt")}});
    s.vertexShader="attribute vec4 aB;flat varying vec4 vB;flat varying vec3 vN0,vS;varying vec3 vL,vWP;\n"+s.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
 vS=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vL=position*vS;vN0=normal;vB=aB;vWP=(instanceMatrix*vec4(position,1.)).xyz;`);
    s.fragmentShader="flat varying vec4 vB;flat varying vec3 vN0,vS;varying vec3 vL;uniform float uNi;uniform sampler2D tBo;vec3 gE;float gRo;float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n"+LEGF+s.fragmentShader.replace("#include <color_fragment>",`{float ox=step(.5,abs(vN0.x)),te=step(.5,vN0.y),st=vB.y,se=vB.x*91.;vec2 q=vec2(mix(vL.x,vL.z+317.,ox),vL.y);float sz=mix(vS.x,vS.z,ox),u=(ox>.5?vL.z:vL.x)+sz*.5;
 float ww=st<1.?1.5:st<2.?3.1:st<3.?2.2:1.8,fh=st<2.&&st>=1.?3.2:3.9;vec2 g=vec2(u/ww,q.y/fh),c=floor(g),f=fract(g);vec2 fw=fwidth(g);float fa=smoothstep(.16,.75,max(fw.x,fw.y));
 vec2 lo=st<1.?vec2(.04,.10):st<2.?vec2(.22,.28):st<3.?vec2(.10,.02):vec2(.02,.34),hi=1.-vec2(lo.x,st<1.?.06:st<2.?.18:st<3.?.02:.06);
 vec2 e=clamp((f-lo)/max(fw,.02)+.5,0.,1.)*clamp((hi-f)/max(fw,.02)+.5,0.,1.);float ab=mix(e.x*e.y,(hi.x-lo.x)*(hi.y-lo.y),fa);
 float a1=h1(c+se),a2=h1(c.yy*1.7+se+3.),em=h1(vec2(floor(c.x/5.),c.y)+se*1.3),be=step(a1,vB.z)*.75+step(em,vB.z*.55)*.6+step(a2,.10)*.5;be=mix(be,vB.z*1.05,fa*.8);
 vec3 fal=st<1.?vec3(.16,.19,.22):st<2.?mix(vec3(.46,.44,.41),vec3(.60,.57,.52),h1(vec2(se,2.))):st<3.?vec3(.30,.31,.33):vec3(.09,.09,.105);fal*=.72+.36*h1(vec2(se,7.));fal*=.9+.2*zz(q*.13+se);
 vec3 uv=mix(vec3(.045,.075,.095),vec3(.10,.15,.18),h1(c+se+9.));diffuseColor.rgb=mix(fal,uv,ab);gRo=mix(.82,.12,ab*(1.-fa*.5));
 vec3 mel=mix(vec3(1.,.66,.34),vec3(.72,.86,1.),step(.58,h1(vec2(floor(c.x/4.),c.y+se))));{float bl=step(f.y,1.-.55*step(.55,h1(c+se+21.))*h1(c+se+33.)),bu=smoothstep(.42,.36,f.y)*step(.35,fract(f.x*2.7+h1(c)*3.))*.55;gE=mel*be*ab*(.05+.50*h1(c*1.9+se)*h1(c*1.9+se))*mix(mix(.45,1.35,f.y*f.y)*(1.-bu*.8)*mix(.30,1.,bl),.8,fa);}
 /* földszint: világos kirakatok */
 float ny=vL.y-.9,fs=step(0.,ny)*step(ny,5.4)*step(.5,vB.w),bw=sz/max(1.,floor(sz/7.2+.5)),kc=floor(u/bw),bi=floor(h1(vec2(kc,se+.7))*8.);if(fs>.5){vec2 bf=vec2(clamp(fract(u/bw),.004,.996),clamp(ny/5.4,.004,.996));vec3 bo=textureGrad(tBo,vec2((mod(bi,4.)+bf.x)*.25,1.-(floor(bi/4.)+1.-bf.y)*.5),dFdx(vec2(u/bw*.25,ny/10.8)),dFdy(vec2(u/bw*.25,ny/10.8))).rgb;gE=bo*bo*1.15+bo*.10;diffuseColor.rgb=bo*.5;gRo=.35;}
 /* díszfény az éleken és a tetőperemen */
 vec3 ne=.55+.45*cos(6.283*(vB.w*3.7+vec3(0.,.33,.67)));float el=min(u,sz-u),ev=step(3.,st)*max(smoothstep(.55,.25,el),smoothstep(.9,.4,vS.y-vL.y));gE=mix(gE,ne*2.4,ev);gE+=ne*step(3.,st)*exp(-el*.45)*.10;
 if(te>.5){diffuseColor.rgb=vec3(.20,.20,.21)*(.7+.5*zz(vL.xz*.6));gE=vec3(.012,.012,.02);gRo=.9;}
 diffuseColor.rgb*=mix(.62,1.,smoothstep(0.,9.,vL.y));}`)
      .replace("#include <roughnessmap_fragment>","float roughnessFactor=gRo;").replace("#include <emissivemap_fragment>","totalEmissiveRadiance+=gE*smoothstep(.30,1.,uNi)*1.35;").replace("#include <lights_fragment_end>","#include <lights_fragment_end>\n reflectedLight.indirectSpecular*=mix(1.,.22,uNi);").replace("#include <fog_fragment>",LEG);};
  m.customProgramCacheKey=()=>"niphaz";return m;});
/* ---------- fénypontok: [x,y,z, r,g,b, méret, villódzás] ---------- */
const pontAnyag=()=>any("pont",()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uNi:propU.night,uT:U.uIdo,uH:{value:720}},
  vertexShader:"attribute vec3 aC;attribute vec2 aS;uniform float uNi,uT,uH;varying vec3 vC;void main(){float v=aS.y>1.5?step(.5,fract(uT*.7+position.x*.013)):1.-aS.y*(.22+.22*sin(uT*21.+position.x*7.)*sin(uT*13.+position.z*3.));vec4 q=modelViewMatrix*vec4(position,1.);float d=-q.z,n=smoothstep(.35,.85,uNi);vC=aC*v*n*exp(-max(d,0.)*(aS.y>1.5?.0003:.0011));gl_Position=n>.02?projectionMatrix*q:vec4(2.,2.,2.,1.);gl_PointSize=clamp(aS.x*uH*projectionMatrix[1][1]*.5/max(1.,d),1.6,260.);}",
  fragmentShader:"varying vec3 vC;void main(){float r=length(gl_PointCoord*2.-1.);if(r>1.)discard;float a=1.-r;gl_FragColor=vec4(vC*(a*a*a*.42+smoothstep(.20,.02,r)*1.35),1.);}"}));
/* fényfolt az úton a lámpák, cégérek, lampionok alatt */
const foltAnyag=()=>any("folt",()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,uniforms:{uNi:propU.night},
  vertexShader:"attribute vec3 aC;varying vec3 vC;varying vec2 q;uniform float uNi;void main(){q=uv*2.-1.;vC=aC*smoothstep(.4,.95,uNi);vec4 v=viewMatrix*instanceMatrix*vec4(position,1.);vC*=exp(v.z*.0035);gl_Position=projectionMatrix*v;}",
  fragmentShader:"varying vec3 vC;varying vec2 q;void main(){float a=max(0.,1.-dot(q,q));gl_FragColor=vec4(vC*a*a,1.);}"}));
/* rudak, kábelek két pont között */
function rudak(C,l,mat,nev,tv,g){const D=new THREE.Object3D(),a=new THREE.Vector3(),b=new THREE.Vector3(),k=new THREE.Vector3(),m=new THREE.InstancedMesh(g||new THREE.CylinderGeometry(1,1,1,5,1,true),mat,l.length);l.forEach(([p,q,r],i)=>{a.set(...p);b.set(...q);k.subVectors(b,a);const h=k.length();D.position.copy(a).add(b).multiplyScalar(.5);D.quaternion.setFromUnitVectors(UP,k.normalize());D.scale.set(r,h,r);D.updateMatrix();m.setMatrixAt(i,D.matrix);});m.name=nev;m.userData.noMerge=true;m.castShadow=false;m.computeBoundingSphere();C.rangedAdd(m,tv);return m;}
/* feliratok az n-neon képről: [x,y,z,rot,szélesség,magasság,fajta,sorszám] — f függő, v fekvő, l LED-fal */
const UVK={f:i=>[i%16/16,1-640/2048,1/16,640/2048],v:i=>[i%4/4,1-(800+160*Math.floor(i%16/4))/2048,1/4,160/2048],l:i=>[i%4/4,1-(1664+384*Math.floor(i%8/4))/2048,1/4,384/2048]};
const neonAnyag=()=>any("neon",()=>{const m=new THREE.MeshBasicMaterial({map:kep("n-neon")});m.onBeforeCompile=s=>{s.uniforms.uNi=propU.night;s.uniforms.uT=U.uIdo;s.vertexShader="attribute vec4 aU;varying float vS;\n"+s.vertexShader.replace("#include <uv_vertex>","#include <uv_vertex>\n vMapUv=aU.xy+uv*aU.zw;vS=instanceMatrix[3].x*.37+instanceMatrix[3].y;");
  s.fragmentShader="uniform float uNi,uT;varying float vS;\n"+s.fragmentShader.replace("#include <map_fragment>","#include <map_fragment>\n {float v=fract(vS)<.10?.65+.35*step(.12,fract(sin(floor(uT*9.)+vS)*437.5)):1.;diffuseColor.rgb*=mix(.55,1.75,smoothstep(.3,1.,uNi))*v;}");};m.customProgramCacheKey=()=>"nipneon";return m;});
function cegerek(C,l,tv){const D=new THREE.Object3D(),keret=[],cs=new Map();for(const q of l){const k=Math.floor(q[0]/260)+","+Math.floor(q[2]/260);if(!cs.has(k))cs.set(k,[]);cs.get(k).push(q);if(q[6]!=="v"||q[1]>9)keret.push({x:q[0]-Math.sin(q[3])*.16,y:q[1],z:q[2]-Math.cos(q[3])*.16,rot:q[3],sx:q[4]+.2,sy:q[5]+.2,sz:.24});}
  for(const c of cs.values()){const g=new THREE.PlaneGeometry(1,1),u=new Float32Array(c.length*4),m=new THREE.InstancedMesh(g,neonAnyag(),c.length);c.forEach((q,i)=>{D.position.set(q[0],q[1],q[2]);D.rotation.set(0,q[3],0);D.scale.set(q[4],q[5],1);D.updateMatrix();m.setMatrixAt(i,D.matrix);u.set(UVK[q[6]](q[7]),i*4);});g.setAttribute("aU",new THREE.InstancedBufferAttribute(u,4));m.name="nippon-neon";m.userData.noMerge=true;m.computeBoundingSphere();C.rangedAdd(m,tv);}
  sok(C,new THREE.BoxGeometry(1,1,1),any("ke",()=>new THREE.MeshStandardMaterial({color:0x15161a,roughness:.6})),keret,900,"nippon-ceger");}
export async function tokio(C,T){
  const{sideSpot,sampleAt,W,low,mobil}=C,E=W/2,r=C.rng(0x70c10),St=C.stats.dolomiti,F=T.feny,folt=[],hazak=[],jel=[],pl=s=>sampleAt(T.s2(s));
  const tomb=(x,z,rot,w,d,h,st,lit,ne=r(),y=T.racs(x,z)-1)=>hazak.push({x,y,z,rot,w,d,h,b:[r(),st+.5,lit,ne]});
  const lampaFolt=(s,c,sz=W+5,h=22,o=0)=>{const m=pl(s);folt.push({x:m.pos.x+m.side.x*o,y:m.pos.y+C.bankY(m.idx,o)+.05,z:m.pos.z+m.side.z*o,rot:Math.atan2(m.tan.x,m.tan.z),p:-Math.asin(m.tan.y),sx:sz,sz:h,c});};
  const feherM=any("hf",()=>new THREE.MeshStandardMaterial({map:kep("concrete"),color:0xdfe2e4,roughness:.62,side:THREE.DoubleSide})),betonM=any("hb",()=>new THREE.MeshStandardMaterial({map:kep("concrete"),color:0x9fa2a4,roughness:.85,side:THREE.DoubleSide})),
   kabelM=any("kb",()=>{const m=new THREE.MeshStandardMaterial({color:0xf2f4f6,roughness:.4,emissive:0xbfd4ff,emissiveIntensity:0});return m;}),aszf=any("af",()=>new THREE.MeshStandardMaterial({map:kep("concrete"),color:0x55575b,roughness:.8,side:THREE.DoubleSide}));
  C.anims.push(()=>{const n=propU.night.value;kabelM.emissiveIntensity=.62*sm(.4,1,n);});
  /* ---------- autópálya-híd: mellvéd, pályalemez, gerenda, pillérek ---------- */
  const hidS=s=>s>NS.baybridge-30&&s<NS.baybridgevege+30||s>NS.rainbow-30&&s<NS.rainbowvege+30;
  for(let a=VIAD[0]-4;a<VIAD[1];a+=117){const e=Math.min(VIAD[1]+4,a+117),o={tav:low?1500:2600,lep:4.9,uv:.25};for(const sg of[-1,1]){const ki=q=>sm(0,40,Math.min(Math.abs(q-NS.baybridge),Math.abs(q-NS.baybridgevege),Math.abs(q-NS.rainbow),Math.abs(q-NS.rainbowvege)))*(hidS(q)?1:0)*3.0,B=q=>9.1+ki(q);
    huzott(C,a,e,sg,[[E+2.2,-.02],[E+2.34,.32],[E+2.46,.92],[E+2.66,.92],[E+2.74,-.04]],feherM,{...o,name:"nippon-hidfal"});
    huzott(C,a,e,sg,q=>[[E+2.7,-.02],[B(q),-.02]],aszf,{...o,name:"nippon-hidlemez"});
    huzott(C,a,e,sg,q=>[[B(q),.5],[B(q)+.3,.5],[B(q)+.3,-.75],[B(q)-1.4,-1.1],[5.4,-3.0],[0,-3.0]],feherM,{...o,name:"nippon-hidgerenda"});
    huzott(C,a,e,sg,[[E+2.52,1.18],[E+2.60,1.22],[E+2.60,1.30],[E+2.52,1.30]],any("rl",()=>new THREE.MeshStandardMaterial({color:0xb9c0c5,roughness:.35,metalness:.6,side:THREE.DoubleSide})),{...o,tav:600,name:"nippon-hidkorlat"});}}
  for(const sg of[-1,1])for(let a=VIAD[0]-4;a<L-4;a+=117)huzott(C,a,Math.min(L-2,a+117),sg,[[E-.02,.012],[E+.10,.035],[E+2.36,.03]],any("pd",()=>new THREE.MeshStandardMaterial({map:kep("concrete"),color:0x4b4c50,roughness:.62,side:THREE.DoubleSide})),{name:"nippon-padka",tav:900,lep:4.9,uv:.3});
  {const p=[],f=[];for(let s=VIAD[0]+12;s<VIAD[1];s+=39){if(s>NS.baybridge+20&&s<NS.baybridgevege-20||s>NS.rainbow+20&&s<NS.rainbowvege-20)continue;const m=pl(s),y0=Math.min(T.racs(m.pos.x,m.pos.z),-1),h=m.pos.y-3-Math.min(y0,T.racs(m.pos.x,m.pos.z))+3;if(h<2)continue;p.push({x:m.pos.x,y:m.pos.y-4.4-h/2,z:m.pos.z,rot:Math.atan2(m.tan.x,m.tan.z),sx:5.6,sy:h,sz:2.4});f.push({x:m.pos.x,y:m.pos.y-3.7,z:m.pos.z,rot:Math.atan2(m.tan.x,m.tan.z),sx:13,sy:1.7,sz:2.6});}const g=new THREE.BoxGeometry(1,1,1);sok(C,g,betonM,p,2600,"nippon-hidlab",1);sok(C,g,betonM,f,2600,"nippon-hidlab");}
  /* ---------- Yokohama Bay Bridge: két H-pilon, legyezőben futó ferdekábelek ---------- */
  const at=(s,l,y)=>{const m=pl(s);return[m.pos.x+m.side.x*l,m.pos.y+y,m.pos.z+m.side.z*l];};
  {const kb=[];for(const s of[NS.baybridge+218,NS.baybridgevege-218]){const m=pl(s),rot=Math.atan2(m.tan.x,m.tan.z);if(C.hasModel("n_pilon_y"))C.rangedAdd(C.modelMesh("n_pilon_y",[{x:m.pos.x,y:m.pos.y,z:m.pos.z,rot}],{shadow:!low}),6000);
    for(let k=1;k<=10;k++)for(const e of[-1,1])for(const sg of[-1,1]){const q=s+e*(8+k*20.5);kb.push([at(s,sg*(10.6-.1*k),52+k*3.6),at(q,sg*11.6,.3),.15]);if(k%2===0)F.push([...at(q,sg*11.7,.9),.75,.86,1.,2.6,0]);}for(const sg of[-1,1])F.push([...at(s,sg*9.3,95.5),1.,.06,.04,9,2]);}rudak(C,kb,kabelM,"nippon-kabel",3800);}
  /* ---------- Rainbow Bridge: függőhíd, fehér portálok, színes fénysor a kábeleken ---------- */
  {const kb=[],fu=[],a=NS.rainbow+4,b=NS.rainbowvege-4,t1=a+152,t2=b-152,mg=s=>s<t1?1+65*Math.pow((s-a)/(t1-a),1.55):s>t2?1+65*Math.pow((b-s)/(b-t2),1.55):6.5+59.5*Math.pow((2*s-t1-t2)/(t2-t1),2),x=12.9;
   for(const s of[t1,t2]){const m=pl(s);if(C.hasModel("n_pilon_r"))C.rangedAdd(C.modelMesh("n_pilon_r",[{x:m.pos.x,y:m.pos.y,z:m.pos.z,rot:Math.atan2(m.tan.x,m.tan.z)}],{shadow:!low}),6000);for(const sg of[-1,1])F.push([...at(s,sg*x,68.5),1.,.06,.04,8,2]);}
   for(const sg of[-1,1]){let i=0;for(let s=a;s<b-1;s+=7.6,i++){const e=Math.min(b,s+7.6);kb.push([at(s,sg*x,mg(s)),at(e,sg*x,mg(e)),.34]);if(mg(s)>3)fu.push([at(s,sg*x,mg(s)),at(s,sg*12,-.1),.055]);const h=((s-a)/(b-a)*1.6)%1,c=[0,.33,.67].map(q=>.62+.38*Math.cos(6.283*(h+q)));F.push([...at(s,sg*x,mg(s)+.5),...c,3.4,0]);if(i%2===0)F.push([...at(s,sg*12.3,-.4),...c.map(q=>q*.8),2.4,0]);}}
   rudak(C,kb,kabelM,"nippon-kabel",3800);rudak(C,fu,kabelM,"nippon-kabel",1500);}
  /* lámpaoszlopok: a hídon, a neonkanyonban és a célegyenesen */
  {const o=[],k=[],go=new THREE.CylinderGeometry(.07,.11,1,6);go.translate(0,.5,0);for(let s=VIAD[0]+20,i=0;s<L-20;i++,s+=viad(s)?41:33){if(s>NS.asakusa-150&&s<NS.asakusavege+200)continue;const hd=viad(s)||s<NS.neon-300,sg=i%2?1:-1,p=sideSpot(T.s2(s),sg,hd?E+2.62:E+3.0),h=hd?9.4:8.2,c=hd?[1.,.86,.66]:[.96,.84,.78],kx=Math.sin(p.rot),kz=Math.cos(p.rot);o.push({x:p.x,y:p.y,z:p.z,sx:1,sy:h,sz:1});k.push({x:p.x+kx*1.1,y:p.y+h,z:p.z+kz*1.1,rot:p.rot,sx:.30,sy:.14,sz:2.4});F.push([p.x+kx*2.0,p.y+h-.1,p.z+kz*2.0,...c,4.2,0]);lampaFolt(s,c.map(q=>q*.075),W+6,27,sg*2);}
   const m=any("lo",()=>new THREE.MeshStandardMaterial({color:0x8d9397,roughness:.45,metalness:.5}));sok(C,go,m,o,800,"nippon-lampa",1);sok(C,new THREE.BoxGeometry(1,1,1),m,k,800,"nippon-lampa");}
  /* zöld autópálya-táblák a pálya fölött */
  {const m=any("az",()=>{const q=new THREE.MeshStandardMaterial({map:kep("n-tabla"),roughness:.45,emissive:0xffffff,emissiveIntensity:0});q.emissiveMap=q.map;return q;}),ac=any("ac",()=>new THREE.MeshStandardMaterial({color:0x9aa1a6,roughness:.45,metalness:.5}));C.anims.push(()=>{m.emissiveIntensity=.75*sm(.4,1,propU.night.value);});
   for(const[s,i]of[[NS.baybridge-190,0],[NS.wangan+70,1],[NS.wangan+950,1],[NS.rainbow-260,2],[NS.neon-520,3]]){const q=sampleAt(s),G=new THREE.Group();G.position.copy(q.pos);G.rotation.y=Math.atan2(-q.tan.x,-q.tan.z);G.userData.noMerge=true;const b=(x,y,z,w,h,d)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),ac);o.position.set(x,y,z);o.castShadow=!low;o.userData.noMerge=true;G.add(o);};for(const x of[-E-2.75,E+2.75]){b(x,3.9,0,.34,7.8,.34);}b(0,7.0,0,2*E+5.8,.28,.28);b(0,8.6,0,2*E+5.8,.28,.28);for(let x=-7.5;x<8;x+=2.5)b(x,7.8,0,.12,1.5,.12);
    const g=new THREE.PlaneGeometry(8.4,2.63),u=g.attributes.uv;for(let k=0;k<4;k++)u.setXY(k,(i%2+u.getX(k))/2,1-(Math.floor(i/2)+1-u.getY(k))*320/1024);const t=new THREE.Mesh(g,m);t.position.set(0,7.7,.32);t.userData.noMerge=true;G.add(t);b(0,7.7,.2,8.6,2.8,.12);G.name="nippon-autopalyatabla";C.rangedAdd(G,900);}}
  await C.szunet();if(!C.el())return;
  /* ---------- neonkanyon: két épületsor az út mentén, cégérekkel és LED-falakkal ---------- */
  for(const sg of[-1,1])for(let s=NS.neon-190;s<NS.neonvege+190;){const w=11+r()*13,d=16+r()*9,c=s+w/2,p=sideSpot(c,sg,E+8.8+d/2),nagy=r()<.34,h=nagy?46+r()*48:20+r()*24;s+=w+.4+(r()<.12?7:0);if(T.ut(p.x,p.z)[0]<E+8+d*.45||!T.szabad(p.x,p.z,6))continue;
    const y=pl(c).pos.y-.9,st=Math.floor(r()*4);tomb(p.x,p.z,p.rot,w,d,h,st,.42+r()*.30,.55+r()*.45,y);if(nagy)tomb(p.x-Math.sin(p.rot)*2,p.z-Math.cos(p.rot)*2,p.rot,w*.72,d*.7,h+9+r()*22,st,.45,.55+r()*.4,y);
    const el=(l,o)=>{const m=sideSpot(c,sg,o);return[m.x+l*Math.cos(p.rot),m.z-l*Math.sin(p.rot)];},f0=E+8.8;
    for(let k=0,n=1+Math.floor(r()*2.6);k<n;k++){const hh=5.4+r()*4.6,ww=hh*.2,yy=y+7.4+hh/2+k*(hh*.55+3)*r(),i=Math.floor(r()*16),[x,z]=el((r()-.5)*(w-2),f0-.35-ww/2);for(const q of[Math.PI/2,-Math.PI/2])jel.push([x+Math.sin(p.rot+q)*.15,yy,z+Math.cos(p.rot+q)*.15,p.rot+q,ww,hh,"f",i]);}
    if(r()<.85){const ww=Math.min(w-1.5,6+r()*4),[x,z]=el((r()-.5)*(w-ww),f0-.22);jel.push([x,y+6.6+ww*.16,z,p.rot,ww,ww/3.2,"v",Math.floor(r()*16)]);}
    if(r()<.42&&h>26){const ww=Math.min(w-1.4,7.5+r()*5),[x,z]=el(0,f0-.24);jel.push([x,y+15+ww*.4+r()*Math.max(0,h-30),z,p.rot,ww,ww*.75,"l",Math.floor(r()*8)]);}
    else if(r()<.5&&h>24){const ww=Math.min(w-1.4,8),[x,z]=el(0,f0-.22);jel.push([x,y+h-4,z,p.rot,ww,ww/3.2,"v",Math.floor(r()*16)]);}
    {const c1=[[1.,.12,.50],[.08,.72,1.],[1.,.62,.14],[.55,.22,1.],[1.,.16,.12],[.15,1.,.5]][Math.floor(r()*6)];lampaFolt(c,c1.map(q=>q*.055),13,w*1.5,sg*(E+1));}}
  /* LED-falak a kanyon végein, szemben az érkezővel */
  for(const[s,sg,i]of[[NS.neon-40,1,2],[NS.neon+330,-1,1],[NS.neon+620,1,0],[NS.neon+900,-1,4],[NS.neonvege-60,1,3],[NS.neonvege+120,-1,2]]){const p=sideSpot(s,sg,E+8.9),m=pl(s),rot=Math.atan2(-m.tan.x+m.side.x*-sg*.7,-m.tan.z+m.side.z*-sg*.7);jel.push([p.x,p.y+16.5,p.z,rot,14,10.5,"l",i]);}
  /* második és harmadik sor: tornyok a kanyon fölött */
  for(const sg of[-1,1])for(const[o,h0,h1]of[[46,60,150],[92,80,210],[150,50,170]])for(let s=NS.neon-260;s<NS.neonvege+300;s+=34+r()*16){const p=sideSpot(s,sg,E+o+r()*10);if(T.ut(p.x,p.z)[0]<E+34||!T.szabad(p.x,p.z,14))continue;const w=20+r()*16,h=h0+Math.pow(r(),1.6)*(h1-h0);tomb(p.x,p.z,p.rot+(r()<.2?.4:0),w,18+r()*14,h,Math.floor(r()*4),.30+r()*.3,r()*.5);if(h>90&&r()<.6)tomb(p.x,p.z,p.rot,w*.6,12,h+14+r()*20,Math.floor(r()*3),.3,.2);if(h>85)F.push([p.x,p.y+h+(r()<.5?1:16),p.z,1.,.05,.03,9,2]);}
  /* ---------- távoli város: Yokohama, a Wangan ipari partja, Tokió ---------- */
  {const P=C.samples,vm=[],K=[];for(let i=0;i<C.N;i+=10)vm.push([P[i].x,P[i].z,i*C.segLen]);const kp=(s,q=0,o=0)=>{const m=pl(s);return[m.pos.x+m.tan.x*q+m.side.x*o,m.pos.z+m.tan.z*q+m.side.z*o];};
   K.push([...kp((NS.neon+NS.neonvege)/2),420,130],[...kp(NS.rainbowvege,520,-420),520,120],[T.kerek.x,T.kerek.z,430,120],[...kp(NS.baybridge+300,0,-520),420,85],[...kp(NS.cel,-900,500),520,95],[...kp(NS.neon,300,-900),520,150],[T.ttorony.x,T.ttorony.z,520,70]);
   const lep=low?92:62,max=mobil?700:low?1200:3400;let db=0;for(let x=700;x<6100;x+=lep)for(let z=-4950;z<2700;z+=lep){const X=x+(r()-.5)*lep*.5,Z=z+(r()-.5)*lep*.5;let d=1e9,s=0;for(const v of vm){const q=(v[0]-X)**2+(v[1]-Z)**2;if(q<d){d=q;s=v[2];}}d=Math.sqrt(d);if(s<NS.part-250&&d<900||d>1900||d<E+34)continue;if(varosos(s)&&d<190)continue;const y=T.racs(X,Z);if(y>38||y<1||tav(X,Z)[0]>-16)continue;
     let g=0;for(const[a,b,R,h]of K)g=Math.max(g,h*Math.exp(-((X-a)**2+(Z-b)**2)/(R*R)));const as=Math.exp(-((X-kp(NS.asakusa+300)[0])**2+(Z-kp(NS.asakusa+300)[1])**2)/9e4),n=fbm(X*.004+3,Z*.004);if(r()>(d<700?.80:.42)*sm(.30,.46,n+g*.002+.14*sm(NS.wangan+900,NS.baybridge,s))||as>.45&&d<70)continue;if(!T.szabad(X,Z,13)||++db>max)continue;
     const kt=s<NS.rainbow&&g<30,h=kt?7+r()*13+(r()<.06?40:0):(12+r()*26+g*(.35+1.1*Math.pow(r(),1.7)))*(1-.75*as),w=(kt?26:17)+r()*17;tomb(X,Z,Math.floor(r()*4)*1.571+(n-.5)*1.4,w,(kt?22:15)+r()*15,h,h<24?1+Math.floor(r()*1.4):Math.floor(r()*3.35),kt?.14:.22+r()*.28,r()*.45);if(h>88&&r()<.7)F.push([X,y+h+1.5,Z,1.,.05,.03,11,2]);}
   /* Yokohama: magas, felfelé keskenyedő torony és vitorla alakú szálló */
   {const[x,z]=[T.kerek.x+130,T.kerek.z-70],y=Math.max(1,T.racs(x,z))-1;for(const[w,h]of[[44,150],[38,205],[30,238]])tomb(x,z,.5,w,w,h,2,.45,.2,y);F.push([x,y+240,z,1.,.05,.03,13,2]);
    const v=new THREE.Shape();v.moveTo(0,0);v.lineTo(46,0);v.bezierCurveTo(44,60,30,104,2,132);v.lineTo(0,132);v.closePath();const g=new THREE.ExtrudeGeometry(v,{depth:17,bevelEnabled:false,curveSegments:14}),m=new THREE.Mesh(g,any("vit",()=>{const m=new THREE.MeshStandardMaterial({map:rajzAblak(),color:0xe4e4e0,roughness:.5,emissive:0xffffff,emissiveIntensity:0});m.emissiveMap=m.map;m.map.repeat.set(1/16,1/16);C.anims.push(()=>{m.emissiveIntensity=.55*sm(.4,1,propU.night.value);});return m;}));m.position.set(T.kerek.x-120,Math.max(1,T.racs(T.kerek.x-120,T.kerek.z+40))-1,T.kerek.z+40);m.rotation.y=-.7;m.name="nippon-vitorla";m.userData.noMerge=true;C.rangedAdd(m,6000);}
   St.varoshaz=hazak.length;}
  {const g0=new THREE.BoxGeometry(1,1,1);g0.translate(0,.5,0);const cs=new Map(),D=new THREE.Object3D();for(const h of hazak){const k=Math.floor(h.x/700)+","+Math.floor(h.z/700);if(!cs.has(k))cs.set(k,[]);cs.get(k).push(h);}
   for(const c of cs.values()){const g=g0.clone(),b=new Float32Array(c.length*4),m=new THREE.InstancedMesh(g,hazAnyag(),c.length);c.forEach((h,i)=>{D.position.set(h.x,h.y,h.z);D.rotation.set(0,h.rot,0);D.scale.set(h.w,h.h,h.d);D.updateMatrix();m.setMatrixAt(i,D.matrix);b.set(h.b,i*4);});g.setAttribute("aB",new THREE.InstancedBufferAttribute(b,4));m.name="nippon-varoshaz";m.userData.noMerge=true;m.receiveShadow=!low;m.computeBoundingSphere();C.rangedAdd(m,low?3200:6500);}}
  cegerek(C,jel,low?900:1700);St.ceger=jel.length;await C.szunet();if(!C.el())return;
  /* ---------- Aszakusza: piros és arany lampionfüzérek az utca fölött ---------- */
  {const l=[],w=[],po=[];for(let s=NS.asakusa-150,j=0;s<NS.asakusavege+190;s+=low?17:12.5,j++){const o=E+5.2,n=11,m=pl(s),y=t=>m.pos.y+7.9-4*t*(1-t)*1.25,p=t=>[m.pos.x+m.side.x*o*(2*t-1),y(t),m.pos.z+m.side.z*o*(2*t-1)];for(let i=0;i<n;i++){const t=(i+.5)/n,q=p(t),a=(i+j)%3===0;l.push({x:q[0],y:q[1]-.52,z:q[2],rot:i,s:.9+.2*r(),a});if(!low||i%2)F.push([q[0],q[1]-.5,q[2],1.,a?.62:.20,a?.18:.07,2.3,0]);w.push([p(i/n),p((i+1)/n),.018]);}for(const sg of[-1,1]){const q=sideSpot(s,sg,o);po.push({x:q.x,y:m.pos.y,z:q.z,sx:.8,sy:7.95,sz:.8});}
     lampaFolt(s,[.15,.050,.016],W+9,15);}
   const g=new THREE.LatheGeometry([[0,-.40],[.20,-.40],[.22,-.34],[.37,-.20],[.42,0],[.37,.20],[.22,.34],[.20,.40],[0,.40]].map(q=>new THREE.Vector2(...q)),10),k=new THREE.Color(),m=any("lp",()=>{const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.7});m.onBeforeCompile=s=>{s.uniforms.uNi=propU.night;s.vertexShader="varying float vY;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vY=position.y;");s.fragmentShader="uniform float uNi;varying float vY;\n"+s.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>\n float ka=step(.335,abs(vY)),bo=.80+.20*sin(vY*62.);diffuseColor.rgb=mix(diffuseColor.rgb*bo,vec3(.05,.03,.02),ka);").replace("#include <emissivemap_fragment>","totalEmissiveRadiance+=diffuseColor.rgb*(1.-ka)*smoothstep(.3,1.,uNi)*mix(1.9,1.0,abs(vY)*2.4);");};m.customProgramCacheKey=()=>"niplampion";return m;});
   sok(C,g,m,l,420,"nippon-lampion",0,p=>p.a?k.setRGB(1,.62,.16):k.setRGB(.92,.075,.045));rudak(C,w,any("dr",()=>new THREE.MeshStandardMaterial({color:0x1a1714,roughness:.8})),"nippon-fuzer",520);const o=new THREE.CylinderGeometry(.09,.12,1,7);o.translate(0,.5,0);sok(C,o,any("po",()=>new THREE.MeshStandardMaterial({color:0x8e1a12,roughness:.6})),po,420,"nippon-lampionrud",1);}
  /* célegyenes: görögtűz a nézők között, lampionsor, meleg fény */
  for(let i=0;i<(low?16:34);i++){const s=NS.cel-300+i*(low?24:11.5)+r()*4,sg=i%2?1:-1,p=sideSpot(T.s2(s),sg,E+4.4+r()*1.6),v=i%3===1;F.push([p.x,p.y+2.3,p.z,...(v?[1.,.95,.86]:[1.,.09,.05]),5.2,1]);lampaFolt(T.s2(s),(v?[.2,.19,.17]:[.26,.022,.014]),9,15,sg*(E-1));}
  for(const s of[NS.rajt,NS.cel])for(const d of[-5,5])lampaFolt(s+d,[.30,.24,.17],W+8,20);
  sarkanyfust(C,T);
  /* minden fénypont egyetlen hálóban */
  {const n=F.length,p=new Float32Array(n*3),c=new Float32Array(n*3),s=new Float32Array(n*2);F.forEach((f,i)=>{p.set(f.slice(0,3),i*3);c.set(f.slice(3,6),i*3);s.set(f.slice(6,8),i*2);});const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(p,3));g.setAttribute("aC",new THREE.BufferAttribute(c,3));g.setAttribute("aS",new THREE.BufferAttribute(s,2));const M=pontAnyag(),o=new THREE.Points(g,M);o.name="nippon-fenyek-uj-";o.frustumCulled=false;o.renderOrder=7;o.userData.noMerge=true;C.G.add(o);C.anims.push(()=>{o.visible=propU.night.value>.36;M.uniforms.uH.value=C.renderer?C.renderer.domElement.height:innerHeight*(devicePixelRatio||1);});}
  {const g0=new THREE.PlaneGeometry(1,1);g0.rotateX(-Math.PI/2);const D=new THREE.Object3D();C.putCells(folt,l=>{const g=g0.clone(),m=new THREE.InstancedMesh(g,foltAnyag(),l.length),c=new Float32Array(l.length*3);l.forEach((f,i)=>{D.position.set(f.x,f.y,f.z);D.rotation.set(f.p,f.rot,0,"YXZ");D.scale.set(f.sx,1,f.sz);D.updateMatrix();m.setMatrixAt(i,D.matrix);c.set(f.c,i*3);});g.setAttribute("aC",new THREE.InstancedBufferAttribute(c,3));m.name="nippon-fenyfolt";m.renderOrder=4;m.userData.noMerge=true;m.computeBoundingSphere();return m;},700);}
  St.fenypont=[F.length,folt.length];hanabi(C,T);
}
const varosos=s=>s>NS.neon-280&&s<NS.neonvege+320;
const rajzAblak=()=>{const c=document.createElement("canvas");c.width=c.height=128;const x=c.getContext("2d");x.fillStyle="#6d6a62";x.fillRect(0,0,128,128);for(let j=0;j<4;j++)for(let i=0;i<4;i++){x.fillStyle=zaj(i*3.3+1,j*2.9)>.42?"#ffdca4":"#25303a";x.fillRect(i*32+6,j*32+9,20,16);}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t;};
/* ---------- a sárkányok lehelete: szikrával teli zöld-arany gőz ---------- */
function sarkanyfust(C,T){
  const p=[],d=[],a=[],r=C.rng(0xd4a6),n=C.low?70:190;for(const h of T.haz){if(h.n!=="n_sarkany")continue;const c=Math.cos(h.rot),s=Math.sin(h.rot);for(let i=0;i<n;i++){const x=-14.2,y=6.6,z=-1.4;p.push(h.x+x*c+z*s,h.y+y,h.z-x*s+z*c);d.push(-c+(r()-.5)*.5,.16+(r()-.5)*.42,s+(r()-.5)*.5);a.push(r(),i%3?0:1);}}
  if(!p.length)return;const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("aD",new THREE.Float32BufferAttribute(d,3));g.setAttribute("aF",new THREE.Float32BufferAttribute(a,2));
  const o=new THREE.Points(g,any("sf",()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uNi:propU.night,uT:U.uIdo},vertexShader:"attribute vec3 aD;attribute vec2 aF;uniform float uNi,uT;varying float vA,vS;void main(){float t=fract(uT*(.42+.2*aF.y)+aF.x),be=smoothstep(-.35,.25,sin(uT*.8+position.x));vS=aF.y;vec3 q=position+aD*t*(5.+3.*aF.y)+vec3(0.,t*t*(aF.y>.5?-1.2:2.2),0.);vA=(1.-t)*smoothstep(0.,.06,t)*be*(.25+.75*uNi);vec4 v=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp((aF.y>.5?70.:(260.+1500.*t))/-v.z,1.5,150.);}",
   fragmentShader:"varying float vA,vS;void main(){float r=length(gl_PointCoord*2.-1.);if(r>1.)discard;gl_FragColor=vec4(vS>.5?vec3(1.6,1.0,.3)*vA*(1.-r)*1.6:mix(vec3(.10,.30,.10),vec3(.34,.26,.08),vA)*vA*(1.-r)*(1.-r)*.55,1.);}"})));
  o.name="nippon-lehelet-uj-";o.renderOrder=6;o.userData.noMerge=true;C.rangedAdd(o,700);
}
/* ---------- tűzijáték ---------- */
let _hn=null;
function hanabi(C,T){
  const DB=C.mobil?6:C.low?8:14,R=C.low?90:210,CS=C.low?3:5,r=C.rng(0x4a4a),D=[],A2=[],P=[];
  for(let i=0;i<DB;i++)for(let k=0;k<R;k++){const u=r()*2-1,a=r()*6.283,q=Math.sqrt(1-u*u),m=k%7===0?.45:.90+r()*.12,z=r();for(let c=0;c<CS;c++){D.push(q*Math.cos(a)*m,u*m,q*Math.sin(a)*m);A2.push(i,c/CS,z,k%7===0?1:0);P.push(0,0,0);}}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(P,3));g.setAttribute("aD",new THREE.Float32BufferAttribute(D,3));g.setAttribute("aI",new THREE.Float32BufferAttribute(A2,4));
  const uP=Array.from({length:DB},()=>new THREE.Vector4(0,0,0,-9)),uC=Array.from({length:DB},()=>new THREE.Vector4(1,1,1,120)),uK=Array.from({length:DB},()=>new THREE.Vector3(1,1,1));
  const M=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uP:{value:uP},uC:{value:uC},uK:{value:uK},uN:propU.night,uH:{value:720}},
   vertexShader:`attribute vec3 aD;attribute vec4 aI;uniform vec4 uP[${DB}],uC[${DB}];uniform vec3 uK[${DB}];uniform float uN,uH;varying vec3 vC;void main(){int i=int(aI.x+.5);vec4 p=uP[i],c=uC[i];float t=p.w-aI.y*.34;vec3 q;float f;
 if(p.w<0.){float e=1.+p.w/1.5-aI.y*.09;q=vec3(p.x+sin(e*9.)*1.5,p.y*max(0.,e*(2.-e)),p.z);f=step(0.,e)*step(aI.z,.05)*(1.-aI.y)*.8;vC=vec3(1.,.72,.38)*f;}
 else{float s=max(t,0.),k=1.-exp(-s*1.75);q=p.xyz+aD*c.w*k-vec3(0.,5.2*s*s*(.55+.45*aI.z),0.);f=step(0.,t)*exp(-s*(.72+.5*aI.z))*smoothstep(3.9,2.2,s)*(1.-aI.y*.85);f*=mix(1.,.35+.9*step(.5,fract(s*9.+aI.z*13.)),smoothstep(1.4,2.2,s));vC=mix(c.rgb,uK[i],aI.w>.5?1.:smoothstep(.9,1.9,s))*f*2.6+vec3(1.)*exp(-s*7.)*f;}
 vec4 v=viewMatrix*vec4(q,1.);gl_Position=f>.004&&uN>.87?projectionMatrix*v:vec4(2.,2.,2.,1.);gl_PointSize=clamp((1.-aI.y*.5)*4.0*uH*projectionMatrix[1][1]*.5/max(1.,-v.z),1.6,18.);}`,
   fragmentShader:"varying vec3 vC;void main(){float r=length(gl_PointCoord*2.-1.);if(r>1.)discard;gl_FragColor=vec4(vC*(1.-r)*(1.1+1.6*smoothstep(.5,0.,r)),1.);}"});
  const o=new THREE.Points(g,M);o.name="nippon-hanabi-uj-";o.frustumCulled=false;o.renderOrder=8;o.userData.noMerge=true;C.G.add(o);
  const m=C.sampleAt(NS.rainbow+340),c=C.sampleAt(NS.cel),hy=[];for(const[q,l]of[[380,-420],[620,120],[250,520],[-300,-600],[900,-260],[-500,480]])hy.push([m.pos.x+m.tan.x*q+m.side.x*l,m.pos.z+m.tan.z*q+m.side.z*l]);for(const[q,l]of[[560,-260],[640,300],[820,20],[480,140],[-900,-520]])hy.push([c.pos.x+c.tan.x*q+c.side.x*l,c.pos.z+c.tan.z*q+c.side.z*l]);
  const SZ=[[1,.16,.12],[1,.70,.20],[.20,1,.42],[.22,.55,1],[.85,.25,1],[1,.40,.70],[.95,.95,1],[.15,.95,1]],v=Math.random,ir=new THREE.Vector3();let el=-1;for(const p of uP)p.w=-1.5-v()*4.5;
  _hn={f:{r:0,g:0,b:0}};C.anims.push(t=>{const n=propU.night.value;o.visible=n>.87;const dt=el<0||t<el?0:Math.min(.1,t-el);el=t;_hn.f.r=_hn.f.g=_hn.f.b=0;HANA.uHc.value.setRGB(0,0,0);if(!o.visible)return;M.uniforms.uH.value=C.renderer?C.renderer.domElement.height:innerHeight*(devicePixelRatio||1);const cam=C.camera.position;C.camera.getWorldDirection(ir);let leg=0;
    for(let i=0;i<DB;i++){const p=uP[i];const e=p.w;p.w+=dt;if(e<=-1.5&&p.w>-1.5||p.w>3.9){/* új kilövés: a kamera előtti, közeli helyek közül */const l=hy.map(h=>{const x=h[0]-cam.x,z=h[1]-cam.z,d=Math.hypot(x,z);return[(x*ir.x+z*ir.z)/d+(d<260?-1:0)-d/2600+v()*.55,h];}).sort((a,b)=>b[0]-a[0])[0][1],a=SZ[Math.floor(v()*8)],b=SZ[Math.floor(v()*8)];if(p.w>3.9)p.w=-1.5-v()*1.6;p.x=l[0]+(v()-.5)*170;p.z=l[1]+(v()-.5)*170;p.y=170+v()*150;uC[i].set(...a,92+v()*92);uK[i].set(...b);}
      if(p.w>0&&p.w<2){const d=Math.hypot(p.x-cam.x,p.z-cam.z),k=Math.exp(-p.w*2.6)*Math.min(1,p.w*14)*Math.exp(-d/1500);_hn.f.r+=uC[i].x*k;_hn.f.g+=uC[i].y*k;_hn.f.b+=uC[i].z*k;if(k>leg){leg=k;HANA.uHp.value.set(p.x,p.y,p.z);HANA.uHc.value.setRGB(uC[i].x*k*3,uC[i].y*k*3,uC[i].z*k*3);}}}
    for(const q of["r","g","b"])_hn.f[q]=Math.min(.55,_hn.f[q]*.30);});
}
/* a robbanások felvillanó fénye a tájon és az autókon */
export const villanas=()=>_hn?_hn.f:null;
export const varosVege=()=>{_hn=null;};
