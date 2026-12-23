/* Saját autó kerekei: feliratos gumioldal és fékezéskor felizzó féktárcsa. A Wheel_* csomópontokra kerül, azokkal forog. */
import * as THREE from "three";

let felirat=null;
function gumiKep(){
  if(felirat)return felirat;const S=1024,c=document.createElement("canvas");c.width=c.height=S;const x=c.getContext("2d"),K=S/2;x.translate(K,K);
  const iv=(t,a0,R,px,szin,koz)=>{x.font=`italic 900 ${px}px Arial`;x.fillStyle=szin;x.textAlign="center";x.textBaseline="middle";let W=0;const w=[...t].map(k=>{const q=x.measureText(k).width+koz;W+=q;return q;});let a=a0-W/2/R;
    [...t].forEach((k,i)=>{a+=w[i]/2/R;x.save();x.rotate(a);x.fillText(k,0,-R);x.restore();a+=w[i]/2/R;});};
  x.strokeStyle="rgba(255,196,0,.92)";x.lineWidth=7;for(const a of[0,Math.PI]){x.beginPath();x.arc(0,0,K*.80,a+.52-Math.PI/2,a+Math.PI-.52-Math.PI/2);x.stroke();}
  iv("OKTAN+",0,K*.868,56,"#ffc800",9);iv("OKTAN+",Math.PI,K*.868,56,"#ffc800",9);iv("RACING  305/680-18",Math.PI/2,K*.862,36,"rgba(236,236,232,.85)",5);iv("RACING  305/680-18",-Math.PI/2,K*.862,36,"rgba(236,236,232,.85)",5);
  felirat=new THREE.CanvasTexture(c);felirat.colorSpace=THREE.SRGBColorSpace;felirat.anisotropy=8;felirat.userData.shared=true;return felirat;
}
const izzas=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uH:{value:0}},
  vertexShader:"varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader:"uniform float uH;varying vec2 vP;void main(){float r=length(vP),s=smoothstep(.46,.52,r)*(1.-smoothstep(.72,.80,r)),l=.75+.25*sin(atan(vP.y,vP.x)*36.+r*30.);gl_FragColor=vec4(mix(vec3(.75,.05,.01),vec3(1.5,.42,.06),uH*uH)*l,s*min(1.,uH*1.3)*.92);}"});
let gumi=null;
export function kerekResz(group){
  if(group.userData.kerekResz)return;group.updateMatrixWorld(true);
  const inv=group.matrixWorld.clone().invert(),v=new THREE.Vector3(),b=new THREE.Box3(),s=new THREE.Vector3(),l=[];
  group.traverse(o=>{if(/^Wheel_[FR][LR]$/.test(o.name||"")&&!l.some(w=>{let q=o.parent;while(q&&q!==w)q=q.parent;return q;}))l.push(o);});if(!l.length)return;group.userData.kerekResz=l.length;
  gumi=gumi||new THREE.MeshStandardMaterial({name:"gumifelirat",map:gumiKep(),transparent:true,depthWrite:false,roughness:.8,envMapIntensity:.4,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  for(const w of l){
    b.makeEmpty();const wi=w.matrixWorld.clone().invert();w.traverse(o=>{if(!o.isMesh)return;o.geometry.boundingBox||o.geometry.computeBoundingBox();b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).applyMatrix4(wi));});
    b.getSize(s);const k=s.x<s.y&&s.x<s.z?"x":s.y<s.z?"y":"z",R=Math.max(s.x,s.y,s.z)/2,c=b.getCenter(new THREE.Vector3());
    const kul=c.clone();kul[k]+=1;const jobb=v.setFromMatrixPosition(w.matrixWorld).applyMatrix4(inv).x>0,d=kul.applyMatrix4(w.matrixWorld).applyMatrix4(inv).x-c.clone().applyMatrix4(w.matrixWorld).applyMatrix4(inv).x,j=(d>0)===jobb?1:-1;
    const forg=o=>{if(k==="x")o.rotation.y=j*Math.PI/2;else if(k==="y")o.rotation.x=-j*Math.PI/2;else if(j<0)o.rotation.y=Math.PI;};
    /* a gumi valódi oldalprofilja: sugaranként a legkülső pont, ehhez simul a felirat */
    const N=24,pr=new Array(N+1).fill(-9),e=["x","y","z"].filter(q=>q!==k);
    w.traverse(q=>{if(!q.isMesh)return;const a=q.geometry.attributes.position,M=wi.clone().multiply(q.matrixWorld);for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(M).sub(c);const r=Math.hypot(v[e[0]],v[e[1]])/R,t=(r-.70)/.30*N;if(t<0||t>N+.5)continue;const n=Math.min(N,Math.round(t));pr[n]=Math.max(pr[n],v[k]*j);}});
    const ismert=pr.map((z,i)=>[i,z]).filter(q=>q[1]>0),mely=r=>{const t=(r-.70)/.30*N;let A=ismert[0],B=ismert[ismert.length-1];for(const q of ismert){if(q[0]<=t)A=q;else{B=q;break;}}return A===B||B[0]<=A[0]?A[1]:A[1]+(B[1]-A[1])*Math.max(0,Math.min(1,(t-A[0])/(B[0]-A[0])));};
    if(!ismert.length)continue;
    const g=new THREE.RingGeometry(R*.785,R*.955,72,12),p=g.attributes.position; // a gumi oldala domború: a gyűrű követi
    const uv=g.attributes.uv;for(let i=0;i<p.count;i++){const X=p.getX(i),Y=p.getY(i),r=Math.hypot(X,Y)/R;uv.setXY(i,.5+X/R/2,.5+Y/R/2);p.setZ(i,mely(r)+.006);}g.computeVertexNormals();
    const o=new THREE.Mesh(g,gumi);o.name="uj-gumifelirat";o.position.copy(c);forg(o);
    const t=new THREE.Mesh(new THREE.CircleGeometry(1,40),izzas);t.name="uj-tarcsaizzas";t.scale.setScalar(R*.80);t.position.copy(c);t.position[k]+=j*s[k]*.12;forg(t);t.visible=false;
    for(const q of[o,t]){q.userData.noMerge=true;q.castShadow=false;w.add(q);}}
}
export function kerekFrissit(group,ho){const h=Math.max(0,Math.min(1,(ho-430)/330));izzas.uniforms.uH.value=h;
  const l=group.userData.izzok||(group.userData.izzok=(()=>{const a=[];group.traverse(o=>{if(o.name==="uj-tarcsaizzas")a.push(o);});return a;})());for(const o of l)o.visible=h>.02;}
