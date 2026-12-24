/* Távoli ellenfelek telefonon: az autó saját alakjából és festéséből egyetlen, könnyű háló készül.
   A csúcsok ~6 cm-es rácsra vonódnak össze, a festés színe csúcsonként a textúrából jön. */
import * as THREE from "three";
import {FESTVE} from "./livery.js";
const kepek=new WeakMap(),kesz=new Map();
const anyag=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.4,metalness:.12,envMapIntensity:1});anyag.userData.shared=true;
function kep(t){ // textúra -> kis színtábla
  const im=t&&t.image;if(!im||!(im.width||im.videoWidth))return null;if(kepek.has(im))return kepek.get(im);
  let r=null;try{const c=document.createElement("canvas"),w=c.width=256,h=c.height=256,x=c.getContext("2d",{willReadFrequently:true});x.drawImage(im,0,0,w,h);r={d:x.getImageData(0,0,w,h).data,w,h};}catch(e){console.warn("APEX távoli autó textúra:",e.message);}
  kepek.set(im,r);return r;
}
const sz=(e0,e1,x)=>{const t=Math.min(1,Math.max(0,(x-e0)/(e1-e0)));return t*t*(3-2*t);},kl=(a,b,x)=>Math.min(b,Math.max(a,x)),W=new THREE.Vector3(),WN=new THREE.Vector3(),I=new THREE.Matrix4(),IN=new THREE.Matrix3();
/* ugyanaz a vetítés, mint a lib/livery.js árnyalójában */
function festes(f,wp,wn,ki){const k=kep(f.kep);if(!k)return false;const p=W.copy(wp).applyMatrix4(I),n=WN.copy(wn).applyMatrix3(IN).normalize(),qx=p.x/f.box.x,qy=p.y/f.box.y,qz=p.z/f.box.z,l=kl(.002,.998,.5-qz),h=kl(.004,.996,qy),w=kl(.004,.996,qx+.5),ax=Math.abs(n.x),ay=Math.abs(n.y),az=Math.abs(n.z);
  const veg=n.z>0?[w*.5,.125*h]:[.5+(1-w)*.5,.125*h],u=qz>.33&&n.z>.12&&ax<.75&&qy<.86?veg:ay>.62?[l,.125+.375*(1-w)]:az>ax*1.15?veg:n.x>0?[l,1-.25*(1-h)]:[1-l,.75-.25*(1-h)];
  const d=(((1-u[1])*(k.h-1)|0)*k.w+(u[0]*(k.w-1)|0))*4;ki.setRGB(k.d[d]/255,k.d[d+1]/255,k.d[d+2]/255,THREE.SRGBColorSpace);return true;}
const FX=/shadow|contact|streak|beam|glow|flare|halo|smoke|heat|plume|decalfx/i;
export function tavoliAuto(forras,gyoker){
  gyoker.updateWorldMatrix(true,true);
  const inv=new THREE.Matrix4().copy(gyoker.matrixWorld).invert(),resz=[];let kulcs="";
  forras.traverse(o=>{if(!o.isMesh||!o.geometry||!o.geometry.attributes.position||FX.test(o.name||""))return;
    let p=o;while(p&&p!==forras){if(!p.visible)return;p=p.parent;}
    const ms=Array.isArray(o.material)?o.material:[o.material];if(!ms[0]||ms[0].blending===THREE.AdditiveBlending||(ms[0].transparent&&ms[0].opacity<.08))return;
    resz.push([o,ms]);const m=ms[0];{const f=FESTVE.get(m);if(f)kulcs+=f.kep.uuid;}kulcs+=o.geometry.uuid+(m.map?m.map.uuid:"")+(m.color?m.color.getHexString():"");});
  if(!resz.length)return null;
  if(!kesz.has(kulcs)){
    const cella=.06,hely=new Map(),P=[],C=[],A=[],ix=[],v=new THREE.Vector3(),n=new THREE.Vector3(),c=new THREE.Color(),t=new THREE.Color(),uv=new THREE.Vector2(),M=new THREE.Matrix4(),NM=new THREE.Matrix3(),im=new THREE.Matrix4();
    for(const[o,ms]of resz){const g=o.geometry,p=g.attributes.position,nn=g.attributes.normal,u=g.attributes.uv,db=o.isInstancedMesh?o.count:1,cs=g.index?g.index.count:p.count;
      for(let e=0;e<db;e++){M.multiplyMatrices(inv,o.matrixWorld);if(o.isInstancedMesh){o.getMatrixAt(e,im);M.multiply(im);}NM.getNormalMatrix(M);
        const cs0=new Int32Array(p.count).fill(-1),csop=g.groups.length&&ms.length>1?g.groups:[{start:0,count:cs,materialIndex:0}];
        for(const q of csop){const m=ms[q.materialIndex||0]||ms[0],fs=FESTVE.get(m),k=m.map?kep(m.map):null,uveg=m.transparent&&m.opacity<.95&&!m.map||/glass|window|uveg/i.test(m.name||"");
          const ind=i=>{const j=g.index?g.index.getX(i):i;if(cs0[j]>=0)return cs0[j];
            v.fromBufferAttribute(p,j).applyMatrix4(M);if(nn)n.fromBufferAttribute(nn,j).applyMatrix3(NM).normalize();else n.set(0,1,0);
            if(uveg)c.setRGB(.012,.016,.022);else{c.copy(m.color||t.set(0xffffff));
              if(k&&u){uv.fromBufferAttribute(u,j);m.map.matrixAutoUpdate&&m.map.updateMatrix();uv.applyMatrix3(m.map.matrix);const a=((uv.x%1)+1)%1,b=((uv.y%1)+1)%1,d=((m.map.flipY?1-b:b)*(k.h-1)|0)*k.w+(a*(k.w-1)|0);t.setRGB(k.d[d*4]/255,k.d[d*4+1]/255,k.d[d*4+2]/255,THREE.SRGBColorSpace);c.multiply(t);}
              if(m.emissive&&m.emissiveIntensity>0&&!m.emissiveMap)c.add(t.copy(m.emissive).multiplyScalar(Math.min(1,m.emissiveIntensity)*.6));}
            if(fs){I.copy(fs.group.matrixWorld).invert().multiply(gyoker.matrixWorld);IN.setFromMatrix4(I);
              if(festes(fs,v,n,t)){let s=1;if(m.userData.vegyes){const o=[c.r,c.g,c.b].map(x=>Math.sqrt(Math.max(x,0))),hi=Math.max(...o);s=Math.max(sz(.035,.07,hi-Math.min(...o)),sz(.45,.6,hi));}c.lerp(t,s);}}
            const ax=Math.abs(n.x)>Math.abs(n.y)?(Math.abs(n.x)>Math.abs(n.z)?0:2):(Math.abs(n.y)>Math.abs(n.z)?1:2),el=n.getComponent(ax)<0?ax+3:ax;
            const h=Math.round(v.x/cella)+","+Math.round(v.y/cella)+","+Math.round(v.z/cella)+","+el;let w=hely.get(h);
            if(w===undefined){w=P.length/3;hely.set(h,w);P.push(0,0,0);C.push(0,0,0);A.push(0);}
            P[w*3]+=v.x;P[w*3+1]+=v.y;P[w*3+2]+=v.z;C[w*3]+=c.r;C[w*3+1]+=c.g;C[w*3+2]+=c.b;A[w]++;return cs0[j]=w;};
          for(let i=q.start;i+2<Math.min(cs,q.start+q.count);i+=3){const a=ind(i),b=ind(i+1),d=ind(i+2);if(a!==b&&b!==d&&a!==d)ix.push(a,b,d);}}}}
    const volt=new Set(),jo=[];for(let i=0;i<ix.length;i+=3){const a=ix[i],b=ix[i+1],d=ix[i+2],k=Math.min(a,b,d)+"_"+(a+b+d)+"_"+Math.max(a,b,d);if(volt.has(k))continue;volt.add(k);jo.push(a,b,d);}
    for(let i=0;i<A.length;i++)for(let j=0;j<3;j++){P[i*3+j]/=A[i];C[i*3+j]/=A[i];}
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(P,3));g.setAttribute("color",new THREE.Float32BufferAttribute(C,3));g.setIndex(jo);g.computeVertexNormals();g.computeBoundingSphere();
    if(kesz.size>24)kesz.delete(kesz.keys().next().value);kesz.set(kulcs,g);}
  const m=new THREE.Mesh(kesz.get(kulcs),anyag);m.name="tavoli-auto";return m;
}
export const tavoliAllapot=()=>[...kesz.values()].map(g=>g.index.count/3);
export function keepTavoli(G,M){kesz.forEach(g=>G.add(g));M.add(anyag);}
