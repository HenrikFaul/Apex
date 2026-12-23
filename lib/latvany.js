/* Nagy látványelemek saját geometriából: háromtornyos öbölparti szálloda (Szingapúr), lágy szélű fénycsóvák. Minden méret méter. */
import * as THREE from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";

/* Fénycsóva kúpra: középen és a forrásnál erős, a szélén és a végén elenyészik */
export function csovaMat(color,ero=.3){
  return new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color(color)},e:{value:ero}},
    vertexShader:"varying vec3 n,v;varying float h;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=p.xyz;h=uv.y;gl_Position=projectionMatrix*p;}",
    fragmentShader:"uniform vec3 c;uniform float e;varying vec3 n,v;varying float h;void main(){float f=abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(c*e*f*f*h*h*h,1.);}"});
}
function homlokzat(night){
  const W=1024,H=1024,mk=()=>{const c=document.createElement("canvas");c.width=W;c.height=H;return[c,c.getContext("2d")];},[a,g]=mk(),[b,e]=mk(),R=64,C=28,ch=H/R,cw=W/C;
  let q=7;const r=()=>(q=(q*16807)%2147483647)/2147483647;
  g.fillStyle="#8b8f96";g.fillRect(0,0,W,H);e.fillStyle="#000";e.fillRect(0,0,W,H);
  for(let j=0;j<R;j++){for(let i=0;i<C;i++){const x=i*cw,y=j*ch;g.fillStyle=["#1b2733","#22303e","#2a3947"][Math.floor(r()*3)];g.fillRect(x+3,y+5,cw-6,ch-8);g.fillStyle="#c9ccd0";g.fillRect(x+cw*.48,y+5,2,ch-8);
      if(r()<.5){const l=.12+r()*r()*.8;e.fillStyle="rgba(255,"+(188+r()*40|0)+","+(110+r()*70|0)+","+l+")";e.fillRect(x+4,y+6,(r()<.6?cw*.44:cw-8),ch-10);}}
    g.fillStyle="#e6e3dc";g.fillRect(0,j*ch,W,4);e.fillStyle="rgba(255,205,140,.32)";e.fillRect(0,j*ch,W,2);}
  const u=e.createLinearGradient(0,0,0,H);u.addColorStop(0,"rgba(255,190,120,.34)");u.addColorStop(.18,"rgba(120,140,200,.10)");u.addColorStop(.75,"rgba(120,140,200,.08)");u.addColorStop(1,"rgba(255,180,100,.42)");e.fillStyle=u;e.fillRect(0,0,W,H);
  const t=c=>{const k=new THREE.CanvasTexture(c);k.colorSpace=THREE.SRGBColorSpace;k.anisotropy=8;return k;};
  return new THREE.MeshStandardMaterial({map:t(a),emissive:0xffffff,emissiveMap:t(b),emissiveIntensity:night?2.3:.05,roughness:.35,metalness:.2,envMapIntensity:.7});
}
export function haromTorony(night){
  const G=new THREE.Group(),H=168,falak=[],veg=[];G.name="uj-szallo";
  const lap=(x,ives)=>{const g=new THREE.BoxGeometry(44,H,9,1,18,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const t=(p.getY(i)+H/2)/H,k=(1-t)**2;p.setXYZ(i,p.getX(i)+x,t*H,p.getZ(i)+(ives?-5-k*25:5+k*3));}g.computeVertexNormals();return g.toNonIndexed();};
  for(const x of[-66,0,66])for(const v of[0,1]){const g=lap(x,v),n=g.attributes.position.count,al=[],ol=[];for(let i=0;i<n;i+=3)(Math.abs(g.attributes.normal.getZ(i))>.6?al:ol).push(i,i+1,i+2);
    const resz=l=>{const o=new THREE.BufferGeometry();for(const k of["position","normal","uv"]){const s=g.attributes[k],f=new Float32Array(l.length*s.itemSize);l.forEach((i,j)=>{for(let c=0;c<s.itemSize;c++)f[j*s.itemSize+c]=s.array[i*s.itemSize+c];});o.setAttribute(k,new THREE.BufferAttribute(f,s.itemSize));}return o;};
    falak.push(resz(al));veg.push(resz(ol));}
  const add=(g,m)=>{const o=new THREE.Mesh(g,m);o.name="uj-szallo";o.userData.noMerge=true;G.add(o);return o;},fem=new THREE.MeshStandardMaterial({color:0xb8bcc4,roughness:.4,metalness:.5,emissive:0x3a4660,emissiveIntensity:night?.7:0});
  add(mergeGeometries(falak),homlokzat(night));add(mergeGeometries(veg),fem);
  // égi park: hosszú, csónak alakú tető, az egyik vége messze túlnyúlik
  const s=new THREE.Shape();s.moveTo(-104,0);s.bezierCurveTo(-96,-17,-50,-19,0,-19);s.bezierCurveTo(70,-19,120,-14,146,0);s.bezierCurveTo(120,14,70,19,0,19);s.bezierCurveTo(-50,19,-96,17,-104,0);
  const fedel=(d,k)=>new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:k,bevelThickness:k,bevelSegments:3,curveSegments:24}).rotateX(-Math.PI/2);
  const test=fedel(5,2.4);test.translate(0,H+1,0);add(test,fem);
  const izzo=c=>new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(night?3:.8)}),L=s.getPoints(40).map(p=>new THREE.Vector3(p.x*1.018,H+7.2,-p.y*1.06)),also=L.map(p=>new THREE.Vector3(p.x,H+.4,p.z));
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L,true),160,1.1,5,true),izzo(0xffd79a));add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(also,true),160,.8,5,true),izzo(0x9a7bff));
  const fak=[];let q=3;const r=()=>(q=(q*16807)%2147483647)/2147483647;for(let i=0;i<46;i++){const g=new THREE.IcosahedronGeometry(1.6+r()*1.7,1);g.scale(1,.8+r()*.5,1);g.translate(-88+i*4.7+r()*2,H+10.4+r()*1.2,(r()-.5)*18);fak.push(g);}
  add(mergeGeometries(fak),new THREE.MeshStandardMaterial({color:0x2c5a34,roughness:.95,emissive:0x2f5a30,emissiveIntensity:night?.5:0}));
  const alap=new THREE.BoxGeometry(236,15,52);alap.translate(6,7.5,2);const u=alap.attributes.uv;for(let i=0;i<u.count;i++)u.setY(i,u.getY(i)*.085);add(alap,G.children[0].material);
  G.scale.setScalar(.6);return G;
}
