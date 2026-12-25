/* A Yas-szigeti pálya szállodája: két épületszárny a valódi alaprajzával (OpenStreetMap, ODbL), köztük híd az út fölött, az egészen fénylő rácshéj.
   x kelet, z dél, méter a pálya közepétől. */
import * as THREE from "three";
import {propU} from "./props.js";
const NYUGAT=[[-34,193],[5,198.5],[34,194.5],[43,200],[80,196],[80,228],[76.6,230],[74.4,245.3],[70,247],[41,255.6],[-75.9,272.6],[-78.5,290.4],[-84.5,293.9],[-112.4,293.9],[-118,287],[-122.3,246],[-58.8,232.5]],
 KELET=[[111.3,188],[108,143.5],[112,138],[117.3,135.7],[123,138.5],[128.6,144],[135,158],[138.5,171.5],[144,206],[147.7,245.3],[145,262],[139.5,270.5],[131,267],[122.6,260.6],[119,242],[114.7,222.4]],
 HID=[[79,196.5],[105,193],[112.5,187],[115.5,223],[108.4,218.4],[79,229.5]];
const zaj="float yh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n";
/* homlokzat: szintenként üvegsáv, fehér erkélyszegély, esténként kivilágított szobák */
function homlokzat(){const m=new THREE.MeshStandardMaterial({color:0xf2f0ec,roughness:.55,metalness:.05});
  m.onBeforeCompile=s=>{s.uniforms.uNi=propU.night;s.vertexShader="varying vec3 vW;varying vec3 vN2;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vW=position;vN2=normal;");
    s.fragmentShader="varying vec3 vW;varying vec3 vN2;uniform float uNi;vec3 yE=vec3(0.);float yR=.6;\n"+zaj+s.fragmentShader.replace("#include <color_fragment>",`{if(abs(vN2.y)<.5){float u=dot(vW.xz,vec2(-vN2.z,vN2.x)),f=vW.y/3.5,sz=fract(f),ab=step(.16,sz)*step(sz,.84),os=fract(u/3.8),ke=step(.045,os)*step(os,.955),ko=clamp(max(fwidth(u)/3.8,fwidth(f))*2.2-.25,0.,1.);ab=mix(ab,.62,ko);ke=mix(ke,.9,ko);float k=mix(yh(vec2(floor(u/3.8),floor(f))+floor(vN2.xz*3.)),.5,ko);
 vec3 uv=vec3(.05,.08,.12)*(.7+.8*k);diffuseColor.rgb=mix(diffuseColor.rgb*(.86+.14*smoothstep(.0,.16,sz)),uv,ab*ke);yR=mix(.6,.1,ab*ke);yE=ab*ke*mix(step(.66,k)*(.35+k*.5),.24,ko)*mix(vec3(1.,.66,.36),vec3(.80,.88,1.),step(.90,k))*uNi*.62*(.35+.65*smoothstep(.84,.2,sz));}else diffuseColor.rgb*=.72;}`)
     .replace("#include <roughnessmap_fragment>","float roughnessFactor=yR;").replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\n totalEmissiveRadiance+=yE;");};
  m.customProgramCacheKey=()=>"yasFal";return m;}
/* rácshéj: rombuszok fehér acélból és üvegből; este végigfutó lila-kék-türkiz fény */
function heja(){const u={uT:{value:0}},m=new THREE.MeshStandardMaterial({color:0xe8edf2,roughness:.35,metalness:.35,transparent:true,depthWrite:false,side:THREE.DoubleSide});
  m.onBeforeCompile=s=>{s.uniforms.uNi=propU.night;s.uniforms.uT=u.uT;s.vertexShader="attribute vec2 aR;varying vec2 vR;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vR=aR;");
    s.fragmentShader="varying vec2 vR;uniform float uNi,uT;vec3 yE=vec3(0.);\n"+zaj+s.fragmentShader.replace("#include <color_fragment>",`{vec2 q=vec2(vR.x+vR.y,vR.x-vR.y)*.5,g=abs(fract(q)-.5),fw=max(fwidth(q),vec2(.0005));vec2 v=1.-smoothstep(vec2(.045),vec2(.045)+fw*1.4,.5-g);float vo=max(v.x,v.y),k=yh(floor(q)),tv=clamp(max(fw.x,fw.y)*1.6,0.,1.);vo=mix(vo,.24,tv);
 float h=.5+.5*sin(vR.x*.085-uT*.45+sin(vR.y*.13+uT*.21)*1.4);vec3 sz=mix(vec3(.38,.10,1.),vec3(.05,.55,1.),h);sz=mix(sz,vec3(1.,.12,.62),smoothstep(.72,1.,.5+.5*sin(vR.x*.05+uT*.27)));
 yE=sz*(vo*1.9+(1.-vo)*.26*(.45+.9*k))*uNi;diffuseColor.a=mix(vo*.95+(1.-vo)*(.16+.12*k),vo*.95+(1.-vo)*(.16+.16*k),uNi);diffuseColor.rgb=mix(vec3(.40,.52,.62)*(.8+.4*k),diffuseColor.rgb,vo);}`)
     .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\n totalEmissiveRadiance+=yE;");};
  m.customProgramCacheKey=()=>"yasHej";return{m,u};}
export function yasSzallo(C){
  const G=new THREE.Group(),Y=C.talaj(20,225),fal=homlokzat();G.name="yas-szallo";
  const test=(c,y0,y1)=>{const s=new THREE.Shape(c.map(([x,z])=>new THREE.Vector2(x,-z))),g=new THREE.ExtrudeGeometry(s,{depth:y1-y0,bevelEnabled:false,curveSegments:1});g.rotateX(-Math.PI/2);g.translate(0,y0,0);const m=new THREE.Mesh(g,fal);m.castShadow=!C.low;m.receiveShadow=true;m.userData.noMerge=true;G.add(m);};
  test(NYUGAT,-3,38.5);test(KELET,-6,38.5);test(HID,13.5,24.5);
  const NU=C.low?70:150,NV=C.low?20:40,P=[],R=[],I=[],lg=(x,l)=>{for(let i=0;i+1<l.length;i++)if(x<=l[i+1][0]||i+2===l.length){const a=l[i],b=l[i+1],t=Math.min(1,Math.max(0,(x-a[0])/(b[0]-a[0]))),k=t*t*(3-2*t);return a[1]+(b[1]-a[1])*k;}};
  /* a héj a keresztmetszeteivel: x -> tengely z, fél szélesség, alja, teteje */
  const ZK=[[-62,238],[0,226],[60,222],[94,212],[124,205],[151,212]],SZ=[[-62,3],[-44,30],[10,37],[62,33],[93,24],[108,48],[126,73],[143,58],[152,6]],AL=[[-62,20],[-30,9],[60,10],[84,15.5],[104,15],[118,6],[152,16]],TE=[[-62,24],[-40,42],[20,48],[70,44],[93,35],[118,46],[140,42],[152,19]];
  for(let i=0;i<=NU;i++){const x=-62+214*i/NU,w=lg(x,SZ),z=lg(x,ZK),a=lg(x,AL),t=lg(x,TE);for(let j=0;j<=NV;j++){const f=Math.PI*j/NV,c=Math.cos(f),s=Math.sin(f);P.push(x,a+(t-a)*Math.pow(s,.72),z+w*Math.sign(c)*Math.pow(Math.abs(c),.86));R.push(x/3.1,(f-Math.PI/2)*(w+t-a)*.62/3.1);if(i&&j){const v=(i-1)*(NV+1)+j-1,q=v+NV+1;I.push(v,q,v+1,q,q+1,v+1);}}}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(P,3));g.setAttribute("aR",new THREE.Float32BufferAttribute(R,2));g.setIndex(I);g.computeVertexNormals();
  const h=heja(),m=new THREE.Mesh(g,h.m);m.name="yas-hej";m.userData.noMerge=true;m.renderOrder=2;G.add(m);C.anims.push(t=>{h.u.uT.value=t;});
  G.position.y=Y;C.G.add(G);
  for(const[x,z,r]of[[-95,270,34],[-55,250,34],[-15,232,38],[30,226,38],[62,222,34],[118,165,26],[127,200,28],[133,240,30]])C.zonak.push({x,z,r});
  return G;
}
