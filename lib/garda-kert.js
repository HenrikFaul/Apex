/* Garda: citromkert (limonaia) — rakott kőpillérek, támfal lapos fedkövekkel, fölötte hasított gesztenyegerendák rácsa. Egy mező 12,05 m; a +z az út felé néz */
import * as THREE from "three";
import {tajAnyag,tart,zaj} from "./garda-kozos.js";

/* dobozok egyetlen testben: [szélesség, magasság, mélység, x, y, z, {n: osztás a hossztengelyen, raz: egyenetlenség, ko, ao, rx: dőlés}] */
function test(l,fa){
  const p=[],n=[],u=[],a=[],s=[],ix=[];
  l.forEach(([w,h,d,x,y,z,o={}],q)=>{
    const k=o.n||1,t=w>=h&&w>=d?0:h>=d?1:2,g=new THREE.BoxGeometry(w,h,d,t===0?k:1,t===1?k:1,t===2?k:1),P=g.attributes.position,N=g.attributes.normal,b=p.length/3,H=[w,h,d][t],c=Math.cos(o.rx||0),e=Math.sin(o.rx||0);
    for(let i=0;i<P.count;i++){const v=[P.getX(i),P.getY(i),P.getZ(i)],m=[N.getX(i),N.getY(i),N.getZ(i)],f=v[t]/H,r=o.raz||0;
      /* faragatlan él: a keresztmetszet szakaszonként kicsit eltolódik */
      for(let j=0;j<3;j++)if(j!==t&&r)v[j]+=(zaj(f*k*1.3+q*7.1+j*3,q*2.3+(v[j]>0?5:0))-.5)*r*2;
      const hv=v[t],kv=Math.abs(m[0])>.5?v[t===2?1:2]:v[t===0?(Math.abs(m[1])>.5?2:1):0];u.push(hv*.55+q*.37,kv*2.2+q*.61);
      const Y=v[1]*c-v[2]*e,Z=v[1]*e+v[2]*c,nY=m[1]*c-m[2]*e,nZ=m[1]*e+m[2]*c;p.push(v[0]+x,Y+y,Z+z);n.push(m[0],nY,nZ);
      if(!fa){a.push(o.ko||1,o.ned||0,(o.ao||1)*(o.also?(.62+.38*Math.min(1,(v[1]+h/2)/1.2)):1),0);s.push(v[0]+x+Z+z);}}
    for(const i of g.index.array)ix.push(i+b);g.dispose();});
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("normal",new THREE.Float32BufferAttribute(n,3));
  if(fa)g.setAttribute("uv",new THREE.Float32BufferAttribute(u,2));else{g.setAttribute("aM",new THREE.Float32BufferAttribute(a,4));g.setAttribute("aS",new THREE.Float32BufferAttribute(s,1));}
  g.setIndex(ix);return g;
}
/* megszürkült, repedezett gerenda képe */
const fa=(()=>{let m=null;return()=>m||(m=(()=>{const c=document.createElement("canvas");c.width=512;c.height=256;const x=c.getContext("2d",{willReadFrequently:true}),d=x.createImageData(512,256);
  for(let j=0;j<256;j++)for(let i=0;i<512;i++){const y=j+zaj(i*.012,j*.03)*16,e=zaj(y*.42,i*.006)*.5+zaj(y*1.3+9,i*.02)*.3+zaj(y*3.1,i*.07+4)*.2,f=zaj(i*.01+30,j*.02),r=Math.pow(Math.max(0,1-Math.abs(zaj(y*.19+40,i*.004)-.5)*26),1)*.62,l=(.36+.62*e)*(1-r),q=(j*512+i)*4;
    d.data[q]=255*Math.min(1,l*(.70+.10*f));d.data[q+1]=255*Math.min(1,l*(.585+.07*f));d.data[q+2]=255*Math.min(1,l*(.455+.12*f));d.data[q+3]=255;}
  x.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return tart(new THREE.MeshStandardMaterial({map:t,roughness:.9,metalness:0,envMapIntensity:.6}));})());})();
export function citromkert(C,lim){
  const lo=C.low,ko=[],ge=[],T=new THREE.Object3D();
  for(const x of[-4.52,-1.5,1.51,4.5]){ko.push([.66,5.95,.66,x,3.2,2.6,{n:lo?4:9,raz:.035,also:1}],[.78,.12,.78,x,6.22,2.6,{ko:2}],[.56,4.7,.56,x,5.3,-3.25,{n:lo?3:7,raz:.03}]);}
  ko.push([12.05,4.6,.6,0,1.2,-3.62,{ao:.8}],[12.05,2.05,.55,0,-.62,2.95,{also:1}],[12.05,.13,.74,0,.47,2.95,{ko:2}]);
  ge.push([12.05,.17,.19,0,6.38,2.62,{n:lo?3:8,raz:.02}],[12.05,.15,.17,0,6.98,-.4,{n:lo?3:8,raz:.02}],[12.05,.17,.19,0,7.62,-3.22,{n:lo?2:6,raz:.02}]);
  for(let i=0;i<8;i++)ge.push([.13,.17,7.3,-5.28+i*1.508+(zaj(i*3.7,1)-.5)*.12,7.06+(zaj(i,5)-.5)*.05,-.42,{n:lo?2:6,raz:.018,rx:.212}]);
  for(let i=0;i<4;i++)ge.push([12.05,.07,.09,0,6.66+i*.335,1.95-i*1.55,{n:lo?2:5,raz:.02}]);
  const kg=test(ko,0),gg=test(ge,1);
  for(const[g,m,n]of[[kg,tajAnyag(lo),"garda-limonaia-ko"],[gg,fa(),"garda-limonaia-fa"]])C.putCells(lim,l=>{const q=new THREE.InstancedMesh(g,m,l.length);l.forEach((p,i)=>{T.position.set(p.x,p.y,p.z);T.rotation.set(0,p.rot,0);T.updateMatrix();q.setMatrixAt(i,T.matrix);});q.name=n;q.castShadow=!lo||n.endsWith("ko");q.receiveShadow=true;q.userData.noMerge=true;q.computeBoundingSphere();return q;},700);
}
