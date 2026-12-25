/* Spa, Nordschleife, Red Bull Ring, Alpenring, Suzuka, Le Mans, Silverstone, Zandvoort, Imola, Monza, Daytona saját látványosságai (lib/valos-disz.js) */
import {MARKA} from "./marka.js";
import * as THREE from "three";
import {propU,buildStand} from "./props.js";
import {hazLelatok,hazKeret} from "./valos-hazak.js";
import {valosTerepY,valosKozel} from "./valos.js";
const V3=THREE.Vector3,ZH="float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float zz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}\n";
/* anyag saját színfüggvénnyel: vU a felület (m), vP a világpont; kod: c, ro, me, em beállítása */
function festett(kulcs,kod,o={}){
  const m=new THREE.MeshStandardMaterial({roughness:.9,metalness:0,envMapIntensity:.6,...o});
  m.onBeforeCompile=s=>{s.uniforms.uNi=propU.night;s.uniforms.uT=propU.time;s.vertexShader="varying vec2 vU;varying vec3 vP;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vU=uv;vP=position;");
    s.fragmentShader="varying vec2 vU;varying vec3 vP;uniform float uNi,uT;\n"+ZH+s.fragmentShader.replace("#include <color_fragment>",`float ro=.9,me=0.,al=1.;vec3 em=vec3(0.);{vec2 u=vU;vec3 c=vec3(.5);float kz=1./(1.+length(vViewPosition)*.03);${kod}
 diffuseColor.rgb=c;diffuseColor.a*=al;}`).replace("#include <roughnessmap_fragment>","float roughnessFactor=ro;").replace("#include <metalnessmap_fragment>","float metalnessFactor=me;").replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\n totalEmissiveRadiance+=em;");};
  m.customProgramCacheKey=()=>"ve-"+kulcs;return m;
}
/* szalag keresztmetszetek sorából: R[i][j]=[x,y,z,u,v] */
function halo(R,mat,nev,o={}){
  const p=[],uv=[],ix=[],m=R[0].length;for(const r of R)for(const q of r){p.push(q[0],q[1],q[2]);uv.push(q[3],q[4]);}
  for(let i=0;i+1<R.length;i++)if(!R[i].lyuk)for(let j=0;j+1<m;j++){const a=i*m+j,b=a+m;o.ford?ix.push(a,b,a+1,a+1,b,b+1):ix.push(a,a+1,b,a+1,b+1,b);}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();const k=new THREE.Mesh(g,mat);k.name="uj-"+nev;k.castShadow=o.arny!==false;k.receiveShadow=true;k.userData.noMerge=true;return k;
}
function csoRud(l,mat,nev,seg=6){ // l: [[a,b,r],...] egyetlen hálóban
  const G=new THREE.CylinderGeometry(1,1,1,seg,1,true),m=new THREE.InstancedMesh(G,mat,l.length),q=new THREE.Quaternion(),M=new THREE.Matrix4(),U=new V3(0,1,0),d=new V3();
  l.forEach(([a,b,r],i)=>{d.subVectors(b,a);const h=d.length();q.setFromUnitVectors(U,d.divideScalar(h||1));M.compose(new V3().addVectors(a,b).multiplyScalar(.5),q,new V3(r,h,r));m.setMatrixAt(i,M);});m.computeBoundingSphere();m.name="uj-"+nev;m.castShadow=true;m.receiveShadow=true;m.userData.noMerge=true;return m;
}
const parok=a=>{const l=[];for(let i=0;i<a.length;i+=2)l.push([a[i],a[i+1]]);return l;};
/* ---------- Monza: a régi gyorsasági ovál döntött betonkanyarjai; az északi átível a pálya fölött ---------- */
const OVAL=parok([-343,-26,-335,-49,-326,-71,-316,-93,-304,-114,-290,-133,-276,-152,-259,-170,-242,-186,-223,-201,-203,-215,-182,-227,-161,-238,-139,-247,-116,-255,-92,-260,-69,-263,-45,-264,-21,-264,3,-262,27,-258,50,-252,73,-246,96,-238,118,-228,139,-217,159,-203,178,-188,195,-172,211,-153,225,-134,238,-114,249,-93,259,-71,267,-48,273,-25,278,-2,281,22,284,46,285,70,285,94,285,118,283,142,282,166,280,190,277,214,274,238,271,262,269,286,266,309,263,333,260,357,257,381,254,405,251,429,248,453,245,477,243,501,240,525,237,548,234,572,231,596,228,620,225,644,222,668,220,692,217,716,214,740,211,763,208,787,205,811,202,835,199,859,197,883,194,907,191,931,188,955,185,979,182,1002,180,1026,177,1050,174,1074,171,1098,168,1122,165,1146,161,1169,156,1193,151,1217,145,1240,138,1263,130,1285,120,1307,110,1329,98,1350,85,1370,71,1389,55,1408,38,1423,18,1437,-3,1449,-24,1461,-46,1470,-68,1478,-91,1485,-115,1490,-139,1492,-163,1493,-187,1493,-210,1491,-234,1487,-257,1481,-280,1473,-302,1463,-322,1451,-342,1437,-361,1422,-378,1406,-395,1388,-410,1370,-424,1350,-436,1329,-447,1308,-455,1286,-462,1262,-468,1239,-472,1216,-475,1192,-476,1168,-476,1144,-476,1120]);
const BETON=()=>festett("oval",` float a=zz(vP.xz*.09),b=zz(vP.xz*.8),g=mix(.5,h1(floor(vP.xz*26.)),kz),d=zz(vec2(u.x*.35,u.y*1.7));c=mix(vec3(.34,.325,.295),vec3(.47,.45,.41),a)*(.80+.24*b+.24*(g-.5));
 vec2 t=vec2(u.x/6.,u.y/3.6),f=abs(fract(t)-.5);float r=max(smoothstep(.482,.496,f.x),smoothstep(.482,.494,f.y));c*=.84+.32*h1(floor(t));c=mix(c,mix(vec3(.10,.095,.08),vec3(.13,.17,.06),smoothstep(.45,.7,zz(vP.xz*.5))),r*.85);
 c*=1.-.45*smoothstep(.60,.63,zz(vP.xz*.42+9.))*smoothstep(.66,.63,zz(vP.xz*.42+9.));c*=1.-.35*smoothstep(.5,.85,d);c=mix(c,vec3(.15,.18,.08)*(.7+.6*b),smoothstep(.62,.80,zz(vP.xz*.17+40.))*.7);ro=.93;`);
const TAMFAL=()=>festett("tamfal",` float x=abs(fract(u.x/3.2)-.5)*3.2,H=u.y;float os=smoothstep(1.34,1.30,x);/* pillérek között sötét mező */c=mix(vec3(.44,.42,.385),vec3(.075,.07,.06),os*step(.5,H));c*=.72+.42*zz(vP.xz*.5+vP.y*.7);c*=1.-.45*smoothstep(.5,.85,zz(vec2(u.x*1.3,H*.22)));c=mix(c,vec3(.12,.15,.06),smoothstep(1.6,.2,H)*zz(vec2(u.x*.7,H))*.8);`,{side:THREE.DoubleSide});
async function monza(C){
  const n=OVAL.length,cv=[];/* sűrítés: 6 m-enként, a döntés a kanyarodásból */
  const K=new THREE.CatmullRomCurve3(OVAL.map(([x,z])=>new V3(x,0,z)),false,"centripetal"),L=K.getLength(),M=Math.round(L/6),P=K.getSpacedPoints(M),W=11,E=C.W/2+C.wall;
  const T=P.map((p,i)=>new V3().subVectors(P[Math.min(M,i+1)],P[Math.max(0,i-1)]).normalize()),nyers=P.map((p,i)=>{const a=T[Math.max(0,i-4)],b=T[Math.min(M,i+4)];return a.x*b.z-a.z*b.x;});
  const sim=(a,k,q=2)=>{for(let j=0;j<q;j++)a=a.map((v,i)=>{let s=0,c=0;for(let u=-k;u<=k;u++){const w=a[Math.min(a.length-1,Math.max(0,i+u))];s+=w;c++;}return s/c;});return a;};
  const kan=sim(nyers,8),dol=kan.map(v=>Math.min(1,Math.max(0,(Math.abs(v)-.035)/.06))),D=sim(dol,7),jel=kan.reduce((s,v)=>s+v,0)>0?1:-1;/* 1: jobbra kanyarodik, a külső ív balra esik */
  let kr=0,km=1e9;const tv=P.map((p,i)=>{const k=valosKozel(p.x,p.z);if(i>20&&i<M-20&&k.d<km){km=k.d;kr=i;}return k;}),y=sim(P.map(p=>valosTerepY(p.x,p.z)),9,2),yk=C.samples[tv[kr].i].y+6.7;
  const hid=i=>Math.abs(i-kr)*6<E+7,Y=y.map((v,i)=>{const d=Math.abs(i-kr)*6,t=Math.max(0,1-Math.max(0,d-24)/190),w=t*t*(3-2*t);return v+.12+Math.max(0,yk-v)*w;});
  const pr=[0,.12,.28,.45,.62,.80,1],R=[],F=[],B=[],sin=[];
  for(let i=0;i<=M;i++){const p=P[i],t=T[i],nx=t.z*jel,nz=-t.x*jel,b=D[i],s=i*6,s0=-W/2,q=(o,h)=>[p.x+nx*o,h,p.z+nz*o];/* n: kifelé (a külső ív felé) */
    const r=pr.map(u=>{const h=Y[i]+b*6.3*Math.pow(u,1.75);return[...q(s0+u*W,h),s,u*W*(1+.12*b)];});r.lyuk=false;R.push(r);
    const top=r[6],g=Math.min(valosTerepY(top[0],top[2]),top[1]-.3),h=top[1]-g;const f=[[top[0],top[1],top[2],s,Math.max(.6,h)],[top[0]+nx*.35,top[1]-.02,top[2]+nz*.35,s,Math.max(.6,h)],[top[0]+nx*.5,g-1.2,top[2]+nz*.5,s,-1.2]];f.lyuk=hid(i)||hid(i+1);F.push(f);
    const a0=r[0],g0=Math.min(valosTerepY(a0[0],a0[2]),a0[1]-.1),e=[[a0[0]-nx*.4,g0-1.2,a0[2]-nz*.4,s,-1.2],[a0[0]-nx*.3,a0[1]-.02,a0[2]-nz*.3,s,Math.max(.3,a0[1]-g0)],[a0[0],a0[1],a0[2],s,Math.max(.3,a0[1]-g0)]];e.lyuk=f.lyuk;B.push(e);
    if(i%2===0)C.zonak.push({x:p.x,z:p.z,r:11});if(b>.12||hid(i)||Math.abs(i-kr)*6<150)sin.push([top[0]+nx*.1,top[1],top[2]+nz*.1,s,i]);
    if(i%80===79){await C.szunet();if(!C.el())return;}}
  const be=BETON(),ta=TAMFAL(),ford=jel>0,add=m=>C.G.add(m);
  for(let a=0;a<M;a+=60){const v=x=>x.slice(a,a+61);if(v(R).length<2)break;add(halo(v(R),be,"monza-oval",{ford}));add(halo(v(F),ta,"monza-tamfal",{ford}));add(halo(v(B),ta,"monza-tamfal",{ford}));}
  /* a híd: két hídfő, vastag pályalemez fehér-zöld szegéllyel */
  const hr=[],al=[];for(let i=kr;i>0&&hid(i-1);i--)hr.unshift(i-1);for(let i=kr;i<M&&hid(i);i++)hr.push(i);hr.push(hr[hr.length-1]+1);hr.unshift(hr[0]-1);
  const lem=festett("hid",` c=vec3(.47,.455,.42)*(.72+.42*zz(vP.xz*.4+vP.y));c*=1.-.45*smoothstep(.5,.85,zz(vec2(u.x*1.1,u.y*.35)));if(u.y>.25&&u.y<1.05&&u.y>0.)c=mix(vec3(.80,.80,.77),vec3(.03,.27,.12),step(.5,fract(u.x/5.)))*(.75+.3*zz(vP.xz*.7));`,{side:THREE.DoubleSide});
  const sor=hr.map(i=>{const r=R[i],p=P[i],t=T[i],nx=t.z*jel,nz=-t.x*jel,a=r[0],b=r[6],s=i*6;return[[a[0]-nx*.35,a[1]+.95,a[2]-nz*.35,s,1.05],[a[0]-nx*.35,a[1]-1.1,a[2]-nz*.35,s,0],[b[0]+nx*.35,Math.min(b[1],a[1]+.6)-1.1,b[2]+nz*.35,s,-9],[b[0]+nx*.35,b[1]+.95,b[2]+nz*.35,s,1.05]];});
  {const m=halo(sor,lem,"monza-hid");add(m);}
  for(const i of[hr[0],hr[hr.length-1]]){const r=R[i],a=r[0],b=r[6],t=T[i],w=1.2,g=Math.min(valosTerepY(a[0],a[2]),valosTerepY(b[0],b[2]))-1.5,sg=i===hr[0]?1:-1,q=(o,e)=>[o[0]+t.x*e*sg,o[2]+t.z*e*sg];const S=[q(a,0),q(b,0)],Z=[[S[0][0],a[1]-.4,S[0][1],0,a[1]-g],[S[1][0],b[1]-.4,S[1][1],W,b[1]-g]],Al=[[S[0][0],g,S[0][1],0,0],[S[1][0],g,S[1][1],W,0]];add(halo([Z,Al],festett("hidfo",` c=vec3(.42,.405,.375)*(.66+.5*zz(vec2(u.x*.9,u.y*.8)));c*=1.-.5*smoothstep(.45,.85,zz(vec2(u.x*1.6,u.y*.16)));c*=1.-.25*step(.94,fract(u.y/1.4));`,{side:THREE.DoubleSide}),"monza-hidfo"));}
  /* rozsdás szalagkorlát a felső peremen */
  const ko=festett("oval-korlat",` c=mix(vec3(.46,.47,.47),vec3(.30,.13,.055),smoothstep(.42,.72,zz(vec2(u.x*.5,u.y*4.))));c*=.7+.4*zz(vec2(u.x*2.,u.y*9.));ro=.55;me=.35;`,{side:THREE.DoubleSide});let sz=[];const kl=[];
  const zar=()=>{if(sz.length>2){add(halo(sz.map(q=>[.42,.56,.70,.84].map((h,j)=>[q[0],q[1]+h,q[2],q[3],j*.14])),ko,"monza-korlat"));}sz=[];};
  for(const q of sin){if(sz.length&&q[4]!==sz[sz.length-1][4]+1)zar();sz.push(q);if(q[4]%1===0)kl.push([new V3(q[0],q[1]-.2,q[2]),new V3(q[0],q[1]+.86,q[2]),.05]);}zar();if(kl.length)add(csoRud(kl,new THREE.MeshStandardMaterial({color:0x4a3a30,roughness:.8,metalness:.3}),"monza-karo",5));
  C.stats.oval=[Math.round(L),Math.round(kr*6),tv[kr].i];
}
/* ---------- Nordschleife: a nürburgi várrom a kúpján, betonkarusszel, szurkolói feliratok az aszfalton ---------- */
const FELIRAT=["HENRISLABS",MARKA.nev,"GO GO GO","LENA ♥ JAN","NORDWALD","VELTRA","24H","TURAN","ALLEZ","VOLL GAS","MIRAGE","TOM & EVA","20.832","HELIX","OKTAN+","♥ RING ♥"];
function feliratKep(low){
  const c=document.createElement("canvas"),k=low?.5:1;c.width=1024*k;c.height=1024*k;const x=c.getContext("2d");x.scale(k,k);let sd=5;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;
  FELIRAT.forEach((t,i)=>{const X=i%2*512,Y=(i>>1)*128;x.save();x.beginPath();x.rect(X+4,Y+4,504,120);x.clip();x.translate(X+256,Y+64);x.rotate((r()-.5)*.05);x.font=`${r()<.5?900:700} ${i%3===1?96:86}px "Arial Narrow",Arial,sans-serif`;x.textAlign="center";x.textBaseline="middle";const w=x.measureText(t).width;x.scale(Math.min(1.35,470/w),1);x.fillStyle=i%5===3?"#f2d14a":"#eceae4";if(i%4===2){x.lineWidth=9;x.strokeStyle=x.fillStyle;x.strokeText(t,0,4);}else x.fillText(t,0,4);x.restore();});
  /* kopás: foltokban visszatörölt festék */
  x.globalCompositeOperation="destination-out";for(let i=0;i<2600;i++){x.fillStyle=`rgba(0,0,0,${.12+r()*.5})`;const s=1+r()*r()*13;x.fillRect(r()*1024,r()*1024,s,1+r()*3);}
  const T=new THREE.CanvasTexture(c);T.colorSpace=THREE.SRGBColorSpace;T.anisotropy=8;return T;
}
function utraFest(C,l,mat,nev,emel=.038){ // l: [s, oldal, hossz, szélesség, mező]; a felirat a versenyző felől olvasható
  const p=[],uv=[],ix=[];for(const[s,lat,h,w,m]of l){const v0=p.length/3,n=Math.max(2,Math.round(h/3)),u0=(m%2)*.5,vt=1-(m>>1)*.125;for(let i=0;i<=n;i++){const q=C.sampleAt(s+h*i/n);for(const e of[-1,1]){const o=lat+e*w/2;p.push(q.pos.x+q.side.x*o,q.pos.y+C.bankY(q.idx,o)+emel,q.pos.z+q.side.z*o);uv.push(u0+.004+(e>0?.492:0),vt-.121+.117*i/n);}if(i){const a=v0+(i-1)*2;ix.push(a,a+1,a+2,a+1,a+3,a+2);}}}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();if(g.attributes.normal.getY(0)<0){for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t;}g.setIndex(ix);g.computeVertexNormals();}
  const m=new THREE.Mesh(g,mat);m.name="uj-"+nev;m.receiveShadow=true;m.userData.noMerge=true;m.renderOrder=1;C.G.add(m);return m;
}
function karusszel(C,s0,s1,szel){ // a belső ív betonlapjai
  const i0=Math.round((s0+s1)/2/C.segLen)%C.N,sg=C.signedCurv[i0]>0?-1:1,R=[],n=Math.round((s1-s0)/3);for(let i=0;i<=n;i++){const s=s0+(s1-s0)*i/n,q=C.sampleAt(s),v=Math.min(1,Math.min(i,n-i)/4),r=[];for(let j=0;j<=4;j++){const o=sg*(C.W/2-.35-(szel*v+.05)*(1-j/4));r.push([q.pos.x+q.side.x*o,q.pos.y+C.bankY(q.idx,o)+.036,q.pos.z+q.side.z*o,s,j/4*szel]);}R.push(r);}
  C.G.add(halo(R,festett("karusszel",` float a=zz(vP.xz*.3),b=zz(vP.xz*2.1),g=mix(.5,h1(floor(vP.xz*30.)),kz);c=mix(vec3(.40,.385,.355),vec3(.52,.505,.47),a)*(.82+.2*b+.22*(g-.5));vec2 t=vec2(u.x/2.9,u.y/2.);vec2 f=abs(fract(t)-.5);c*=.86+.26*h1(floor(t));c=mix(c,vec3(.09,.085,.075),max(smoothstep(.478,.492,f.x),smoothstep(.472,.488,f.y))*.9);c=mix(c,vec3(.07),smoothstep(.55,.95,zz(vec2(u.x*.05,u.y*2.3)))*.55);`,{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-8}),"karusszel",{ford:sg<0,arny:false}));
}
async function nurburg(C){
  const x=-709,z=1918,y=C.talaj(x,z);C.zonak.push({x,z,r:150});/* a bazaltkúp: a domborzati adat 30 m-es rácsa ellapítja, ezért a csúcsa saját alakzat */
  {const R=[],r=C.rng(927),k=C.low?28:56,fok=Array.from({length:k+1},(_,i)=>.86+.28*(.5+.5*Math.sin(i/k*6.283*3+1))+(i<k?r()*.10:0));fok[k]=fok[0];for(const[a,h]of[[70,24],[79,22.6],[93,15],[112,7],[146,-3]])R.push(Array.from({length:k+1},(_,i)=>{const w=i/k*6.2832,q=a*(a<72?1:fok[i]),X=x+Math.cos(w)*q,Z=z+Math.sin(w)*q;return[X,(h>0?y+h:C.talaj(X,Z)-3),Z,w*60,a];}));R.unshift(R[0].map(q=>[x,y+24.4,z,q[3],0]));
   C.G.add(halo(R,festett("varhegy",` float a=zz(vP.xz*.11+vP.y*.13),b=zz(vP.xz*.7+vP.y*.5),mr=1.-normalize(cross(dFdx(vP),dFdy(vP))).y*sign(normalize(cross(dFdx(vP),dFdy(vP))).y);c=mix(vec3(.075,.105,.035),vec3(.15,.17,.065),a)*(.75+.5*b);c=mix(c,vec3(.20,.185,.165)*(.6+.8*zz(vec2(u.x*.6,vP.y*.35))),smoothstep(.16,.30,mr+(a-.5)*.18));`,{side:THREE.DoubleSide}),"varhegy"));}
  C.G.add(C.modelMesh("v_varrom_lod1",[{x,y:y+22.6,z,rot:.7,s:1.9}]));
  /* erdő a várhegy oldalán: a romok a lombok fölé emelkednek */
  {const r=C.rng(1166),l=[],n=C.low?130:330;for(let i=0;i<n;i++){const w=r()*6.283,q=84+Math.pow(r(),.8)*170,X=x+Math.cos(w)*q,Z=z+Math.sin(w)*q,v=[0,2,14,13,13,14][Math.floor(r()*6)],h=C.TREE_H[v]*(.75+r()*.5),e=[[79,22.6],[93,15],[112,7],[146,-3]];let m=C.talaj(X,Z);for(let j=0;j<3;j++)if(q>=e[j][0]&&q<e[j+1][0])m=Math.max(m,y+e[j][1]+(e[j+1][1]-e[j][1])*(q-e[j][0])/(e[j+1][0]-e[j][0])-1.5);if(C.tav(X,Z)[0]<C.W/2+C.wall+8)continue;const k=1.5+r()*.6;l.push({x:X,y:m-.4,z:Z,v,h,w:h*C.TREE_ASPECT[v],c:[k*.95,k,k*.86]});}C.treeInst(l,"uj-varerdo");}
  /* a Döttinger Höhe jobb oldalán rét: onnan látszik fel a vár */
  for(let s=18480;s<19300;s+=30)for(let o=30;o<150;o+=32){const q=C.sampleAt(s);C.zonak.push({x:q.pos.x+q.side.x*o,z:q.pos.z+q.side.z*o,r:23});}
  karusszel(C,11868,11999,4.4);karusszel(C,16905,17005,3.6);
  const r=C.rng(20832),l=[],gyujt=(a,b,n)=>{for(let i=0;i<n;i++){const h=5+r()*5,w=3+r()*3.4;l.push([a+(b-a)*(i+r()*.7)/n,(r()-.5)*(C.W-w-1.6),h,w,Math.floor(r()*16)]);}};
  gyujt(300,1100,9);gyujt(2300,3300,7);gyujt(5050,5420,7);gyujt(9300,9900,5);gyujt(11700,11860,5);gyujt(12080,12500,6);gyujt(14000,14560,20);gyujt(14700,15420,20);gyujt(16100,16600,5);gyujt(17300,17900,6);gyujt(18400,20300,12);
  utraFest(C,l,new THREE.MeshStandardMaterial({map:feliratKep(C.low),transparent:true,opacity:.86,roughness:.85,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-10}),"feliratok");
}
/* ---------- Red Bull Ring: óriás kos rozsdás acélívben a belső dombon ---------- */
function kosSzobor(C,x,z,rot,s=1){
  const y=C.talaj(x,z)+1.2,k=.80*s,re=rot-Math.PI/2,c=new V3(15.22,170.38-9.52,-8.39).multiplyScalar(k),cs=Math.cos(re),sn=Math.sin(re);/* az embléma lapja x felé néz */C.zonak.push({x,z,r:26*s});
  C.G.add(C.modelMesh("v_kosiv",[{x,y,z,rot,s:1.3*s}],{kozel:1,tav:260}));const g=C.modelMesh("emblema_aries",[{x:x-(c.x*cs+c.z*sn),y:y+1.2*s-c.y,z:z-(-c.x*sn+c.z*cs),rot:re,s:k}]);g.traverse(o=>{if(o.isMesh){o.frustumCulled=false;}});C.G.add(g);
}
/* ---------- Suzuka: hullámvasút a pálya melletti vidámparkban, futó kocsikkal ---------- */
async function suzuka(C){
  const X=846,Z=-236,k=1.55,q=[[-40,-34],[-44,-16],[-34,-2],[-6,6],[26,12],[52,8],[58,-6],[46,-18],[24,-16],[2,-8],[-16,-12],[-24,-24],[-14,-36],[8,-36],[26,-30],[40,-34],[36,-46],[8,-50],[-22,-46]],H=[5,15,26,31,29,10,4,15,20,9,4,13,18,7,4,11,13,6,3.5],g0=C.talaj(X,Z);
  const K=new THREE.CatmullRomCurve3(q.map(([a,b],i)=>new V3(X+a*k,g0+H[i]+2,Z+(b+18)*k)),true,"catmullrom",.6),n=C.low?200:360,P=K.getSpacedPoints(n),rud=[],gerinc=[],lab=[],U=new V3(0,1,0),sin=[[],[]];
  const fr=i=>{const p=P[i%n],t=new V3().subVectors(P[(i+1)%n],P[(i+n-1)%n]).normalize(),t2=new V3().subVectors(P[(i+6)%n],P[(i+n-6)%n]),t3=new V3().subVectors(P[(i+12)%n],P[i%n]),f=Math.max(-.9,Math.min(.9,(t2.x*t3.z-t2.z*t3.x)*.02)),o=new V3().crossVectors(t,U).normalize(),up=new V3().crossVectors(o,t).normalize().multiplyScalar(Math.cos(f)).addScaledVector(o,Math.sin(f)).normalize();return{p,t,o:new V3().crossVectors(t,up).normalize(),up};};
  const F=Array.from({length:n},(_,i)=>fr(i));for(let i=0;i<n;i++){const a=F[i],b=F[(i+1)%n];for(const e of[-1,1])rud.push([a.p.clone().addScaledVector(a.o,e*.62),b.p.clone().addScaledVector(b.o,e*.62),.09]);gerinc.push([a.p.clone().addScaledVector(a.up,-.75),b.p.clone().addScaledVector(b.up,-.75),.26]);if(i%2===0)for(const e of[-1,1])gerinc.push([a.p.clone().addScaledVector(a.up,-.75),a.p.clone().addScaledVector(a.o,e*.62),.06]);
    if(i%(C.low?12:9)===0){const y=C.talaj(a.p.x,a.p.z),h=a.p.y-y-1;if(h>2)for(const e of[-1,1]){const l=new V3(a.p.x+a.o.x*e*h*.16,y-.5,a.p.z+a.o.z*e*h*.16);lab.push([l,a.p.clone().addScaledVector(a.up,-.95),.17]);}}}
  const an=(h,r=.35)=>new THREE.MeshStandardMaterial({color:h,roughness:r,metalness:.25});C.G.add(csoRud(rud,an(0xd0202a),"hullamvasut-sin"),csoRud(gerinc,an(0xd0202a),"hullamvasut-gerinc"),csoRud(lab,an(0xe9edf0,.5),"hullamvasut-lab",8));
  for(const[a,b,r]of[[0,0,46],[-46,-6,34],[48,-4,34]])C.zonak.push({x:X+a,z:Z+b,r});
  const kg=new THREE.BoxGeometry(1.5,1.1,2.4,2,2,2);{const p=kg.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>.2&&p.getZ(i)>.5)p.setY(i,.1);kg.computeVertexNormals();}const vm=new THREE.InstancedMesh(kg,an(0xf2c230,.3),12);vm.name="uj-hullamvasut-kocsi";vm.castShadow=true;vm.frustumCulled=false;vm.userData.noMerge=true;C.G.add(vm);
  const M=new THREE.Matrix4(),B=new THREE.Matrix4(),ut=[0,n/2];let el=null;const e0=P.map(p=>Math.sqrt(Math.max(9,2*9.81*(g0+34-p.y))));
  C.anims.push(t=>{const dt=Math.min(.05,el===null?0:t-el);el=t;for(let v=0;v<2;v++){ut[v]=(ut[v]+e0[Math.floor(ut[v])%n]*dt*n/K.getLength()+n)%n;for(let j=0;j<6;j++){const q=(ut[v]-j*2.75*n/K.getLength()+n)%n,i=Math.floor(q),f=q-i,a=F[i%n],b=F[(i+1)%n],p=a.p.clone().lerp(b.p,f).addScaledVector(a.up,.75);B.makeBasis(a.o,a.up,a.t.clone().negate());M.copy(B).setPosition(p);vm.setMatrixAt(v*6+j,M);}}vm.instanceMatrix.needsUpdate=true;});
}
/* ---------- Silverstone: a hosszú boxépület hullámzó, szárnyformájú teteje ---------- */
async function silverstone(C){
  const h=hazKeret(5);if(!h)return;const{x,z,ux,uz,w,m,y,ki}=h,n=Math.round(w/5),vx=-uz*ki,vz=ux*ki,R=[],A=[];/* v: a pálya felé */
  for(let i=0;i<=n;i++){const t=i/n,u=(t-.5)*(w+14),hm=2.2+3.4*Math.pow(.5+.5*Math.cos((t-.12)*Math.PI*4),1.6),elo=m/2+4+3.2*Math.sin(t*Math.PI*4+.6),r=[],a=[];
    const q=(v,h,s)=>[x+ux*u+vx*v,y+h,z+uz*u+vz*v,u,s];const pr=[[-m/2-2,1.2],[-m*.25,1.9+hm*.25],[0,2.2+hm*.7],[m*.25,2.1+hm],[elo*.86,1.7+hm*1.06],[elo,1.5+hm*.98]];pr.forEach(([v,h],j)=>r.push(q(v,h,j*5)));R.push(r);[...pr].reverse().forEach(([v,h],j)=>a.push(q(v,h-(j===0?.25:j===5?.5:1.5),j*5)));A.push(a);}
  const fm=festett("szarnyteto",` c=vec3(.74,.76,.78)*(.86+.16*zz(vP.xz*.2));c*=1.-.22*step(.965,fract(u.x/2.4))*kz*2.;c*=1.-.18*smoothstep(.55,.85,zz(vec2(u.x*.6,u.y*.12)));ro=.36;me=.35;`,{side:THREE.DoubleSide}),al=festett("szarnyalj",` c=vec3(.30,.32,.35)*(.8+.3*step(.06,fract(u.x/3.)));ro=.5;me=.2;em=vec3(.9,.95,1.)*(.05+uNi*.9)*step(.93,fract(u.x/6.))*step(u.y,14.);`,{side:THREE.DoubleSide});
  const a=halo(R,fm,"szarnyteto"),b=halo(A,al,"szarnyteto-alj");C.G.add(a,b);
  const E=[];for(let i=0;i<=n;i++){const p=R[i][5],q=A[i][0];E.push([[p[0],p[1],p[2],p[3],1],[q[0],q[1],q[2],q[3],0]]);}C.G.add(halo(E,festett("szarnyel",` c=vec3(.80,.82,.84);ro=.3;me=.3;em=vec3(.55,.75,1.)*uNi*.8;`,{side:THREE.DoubleSide}),"szarnyel"));
  const T=[];for(let i=2;i<n;i+=3){const p=R[i][4],q=[x+ux*p[3]+vx*(m/2-.4),y-.4,z+uz*p[3]+vz*(m/2-.4)];T.push([new V3(...q),new V3(p[0],p[1]-1.2,p[2]),.16]);}C.G.add(csoRud(T,new THREE.MeshStandardMaterial({color:0xe6eaee,roughness:.4,metalness:.3}),"szarny-tam",8));
}
/* ---------- Zandvoort: víztorony, narancs füst és zászlóerdő a lelátókon ---------- */
function fust(C,l,szin){ // l: [x,y,z,magasság]; lágy, sodródó füstoszlop hat lapból
  const n=l.length*7,g=new THREE.PlaneGeometry(1,1),a=new Float32Array(n*4),b=new Float32Array(n*3),m=new THREE.InstancedMesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:propU.time,uNi:propU.night,uC:{value:new THREE.Color(szin)}},
    vertexShader:"attribute vec4 aP;attribute vec3 aQ;uniform float uT;varying vec2 vU;varying float vA,vS;void main(){float t=fract(uT*.045*aQ.y+aQ.x),h=aP.w*t;vec3 p=aP.xyz+vec3(h*.55+sin(uT*.3+aQ.x*9.)*2.*t,h,h*.22);float s=(2.5+aP.w*.62*t)*aQ.z;vA=smoothstep(0.,.10,t)*pow(1.-t,1.4);vS=aQ.x;vU=uv;vec4 v=modelViewMatrix*vec4(p,1.);v.xy+=position.xy*s;gl_Position=projectionMatrix*v;}",
    fragmentShader:"uniform float uT,uNi;uniform vec3 uC;varying vec2 vU;varying float vA,vS;\n"+ZH+"void main(){vec2 q=vU-.5;float d=length(q);float f=zz(vU*4.+vS*17.+vec2(0.,-uT*.25))*.6+zz(vU*9.+vS*31.)*.4,a=smoothstep(.5,.12,d+(f-.5)*.34)*vA*.62;if(a<.01)discard;vec3 c=uC*(.72+.5*f+.25*(vU.y-.5))*mix(1.,.16,uNi);gl_FragColor=vec4(c,a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}"}),n),I=new THREE.Matrix4();
  let i=0;for(const[x,y,z,h]of l)for(let j=0;j<7;j++,i++){a.set([x,y,z,h],i*4);b.set([j/7+x*.013%1,.8+(j*37%10)*.04,.8+(j*53%10)*.05],i*3);m.setMatrixAt(i,I);}
  g.setAttribute("aP",new THREE.InstancedBufferAttribute(a,4));g.setAttribute("aQ",new THREE.InstancedBufferAttribute(b,3));m.frustumCulled=false;m.renderOrder=6;m.name="uj-szines-fust";m.userData.noMerge=true;C.G.add(m);
}
async function zandvoort(C){
  const x=-974,z=1490;C.zonak.push({x,z,r:14});C.G.add(C.modelMesh("v_viztorony_lod1",[{x,y:C.talaj(x,z)-.5,z,rot:.5}]));
  if(!/rain|storm|snow/.test(C.idojaras||"")){const l=hazLelatok().filter(p=>p.d<90),v=[];for(let i=0;i<l.length&&v.length<(C.low?3:7);i+=Math.max(1,Math.floor(l.length/7))){const p=l[i];v.push([p.x-Math.sin(p.rot)*p.m*.6,p.y+6,p.z-Math.cos(p.rot)*p.m*.6,26+i%3*6]);}fust(C,v,0xff4a00);}
}
/* ---------- Imola: a téglavár a város szélén ---------- */
async function imola(C){const x=-171,z=-1345;C.zonak.push({x,z,r:46});C.G.add(C.modelMesh("v_rocca_lod1",[{x,y:C.talaj(x,z)-.6,z,rot:.35}]));}
/* ---------- Le Mans: a félbe vágott gumiabroncs alakú híd a sikán utáni dombtetőn ---------- */
function abroncsKep(low){const c=document.createElement("canvas"),k=low?.5:1;c.width=2048*k;c.height=128*k;const x=c.getContext("2d");x.scale(k,k);x.fillStyle="#ffd21f";x.textAlign="center";x.textBaseline="middle";x.font="900 104px Arial,sans-serif";x.save();x.translate(1024,70);x.scale(1.35,1);x.fillText("V E L T R A",0,0);x.restore();x.font="800 56px Arial,sans-serif";x.fillText("LE MANS",330,68);x.fillText("24 HEURES",1718,68);x.fillRect(560,58,60,14);x.fillRect(1428,58,60,14);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;}
async function leMans(C){
  const q=C.sampleAt(985),T=q.tan||C.tangents[q.idx],S=q.side,P=q.pos,a=C.W/2+C.wall+2.4,b=10.4,th=4.6,d=4.6,n=C.low?36:72,y0=P.y-.2,le=3.2;
  const pt=(f,r,z)=>{const c=Math.cos(f),s=Math.sin(f),nx=c/a,ny=s/b,L=Math.hypot(nx,ny),u=a*c+nx/L*r,h=b*s+ny/L*r;return[P.x+S.x*u+T.x*z,y0+h,P.z+S.z*u+T.z*z];};
  /* f: a fél ellipszis szöge, a lábak le méterrel a talaj alá nyúlnak */
  const F=[];let hossz=0;for(let i=0;i<=n;i++)F.push(Math.PI*i/n);const iv=F.map((f,i)=>{if(i){const e=F[i-1];hossz+=Math.hypot((a+th/2)*(Math.cos(f)-Math.cos(e)),(b+th/2)*(Math.sin(f)-Math.sin(e)));}return hossz;});
  const pr=[[0,-d*.82],[0,d*.82],[.22,d*.95],[.6,d],[1.1,d*.985],[th*.55,d*1.03],[th-.75,d*1.0],[th-.25,d*.93],[th,d*.78],[th+.06,0],[th,-d*.78],[th-.25,-d*.93],[th-.75,-d*1.0],[th*.55,-d*1.03],[1.1,-d*.985],[.6,-d],[.22,-d*.95],[0,-d*.82]];let v=0;const pv=pr.map((e,j)=>{if(j)v+=Math.hypot(e[0]-pr[j-1][0],e[1]-pr[j-1][1]);return v;});
  const sor=(f,s,le)=>pr.map(([r,z],j)=>{const e=pt(f,r,z);e[1]-=le;return[...e,s,pv[j]];}),R=[sor(0,-le,le),...F.map((f,i)=>sor(f,iv[i],0)),sor(Math.PI,hossz+le,le)];
  const g=festett("abroncs",` float v=u.y,a=${pv[1].toFixed(2)},t0=${pv[7].toFixed(2)},t1=${pv[11].toFixed(2)};float z=zz(vP.xy*.6+vP.z*.4);c=vec3(.030,.031,.034)*(.75+.5*z);ro=.62;
 if(v<a){c=vec3(.16,.165,.17)*(.8+.3*z);c*=1.-.5*step(.96,fract(u.x/2.4));float l=step(abs(v-a*.5),.16)*step(.25,fract(u.x/2.4));c=mix(c,vec3(.9),l);em=l*vec3(1.,.95,.85)*(.25+uNi*1.6);}
 else if(v>t0&&v<t1){float w=(v-t0)/(t1-t0),m=abs(w-.5)*2.;float r=step(.88,fract(m*2.2+.06));r=max(r,step(.80,fract(u.x/.95+m*1.3+step(.5,w)*.5))*step(.30,m));c=mix(c*1.35,vec3(.008),r);ro=.85;}
 else{float k=v<t0?(v-a)/(t0-a):(v-t1)/(${pv[17].toFixed(2)}-t1);k=v<t0?k:1.-k;c*=1.+.5*step(.5,fract(k*16.))*step(k,.16);c=mix(c,vec3(.62,.46,.03),smoothstep(.010,.004,abs(k-.20))+smoothstep(.010,.004,abs(k-.86)));}`);
  C.G.add(halo(R,g,"abroncshid",{ford:true}));
  const fm=new THREE.MeshStandardMaterial({map:abroncsKep(C.low),transparent:true,alphaTest:.3,roughness:.5,emissive:0xffd21f,emissiveIntensity:C.ejjel?.55:.12,side:THREE.DoubleSide});fm.emissiveMap=fm.map;
  for(const e of[-1,1]){const L=[];for(let i=0;i<=n;i++){const u=e<0?1-iv[i]/hossz:iv[i]/hossz;if(u<.03||u>.97)continue;const t=(u-.03)/.94;L.push([[...pt(F[i],1.35,e*(d*1.03+.05)),t,0],[...pt(F[i],th-1.05,e*(d*1.03+.05)),t,1]]);}
    const m=halo(L,fm,"abroncs-felirat",{arny:false});C.G.add(m);}
  /* lépcsőfeljárók a két láb mellett: betontömb, fokokkal, korláttal */
  const lb=festett("lepcso",` c=vec3(.40,.39,.37)*(.72+.4*zz(vP.xz*.6+vP.y));c*=1.-.35*smoothstep(.5,.85,zz(vec2(u.x*1.2,u.y*.3)));`),l=[];
  for(const e of[-1,1]){const u=e*(a+th*.55+2.2),x=P.x+S.x*u,z=P.z+S.z*u,yt=Math.max(y0,C.talaj(x,z)),k=new THREE.Mesh(new THREE.BoxGeometry(6.4,5.2,d*2+3.4),lb);k.position.set(x,yt-1.4,z);k.rotation.y=Math.atan2(T.x,T.z);k.name="uj-abroncs-lab";k.castShadow=k.receiveShadow=true;k.userData.noMerge=true;C.G.add(k);C.zonak.push({x,z,r:9});
    for(const w of[-1,1])for(let j=-3;j<=3;j++){const X=x+S.x*e*3+T.x*(j*1.9),Z=z+S.z*e*3+T.z*(j*1.9);if(w>0)l.push([new V3(X,yt+1.2,Z),new V3(X,yt+2.3,Z),.035]);}}
  C.G.add(csoRud(l,new THREE.MeshStandardMaterial({color:0xb9bec4,roughness:.4,metalness:.6}),"abroncs-korlat",5));
}
/* ---------- Daytona: a célegyenes toronymagas lelátója, második karéjjal és üvegezett folyosókkal ---------- */
async function daytona(C){
  const l=hazLelatok().filter(p=>p.m>15.2&&p.d<140),r=C.rng(500),uv=festett("folyoso",` float f=fract(u.y/4.4),x=fract(u.x/3.),k=step(.05,x)*step(f,.80)*step(.10,f);c=mix(vec3(.72,.73,.74)*(.8+.25*zz(vP.xz*.3+vP.y)),vec3(.05,.07,.09),k);ro=mix(.6,.1,k);me=.25*k;em=k*vec3(1.,.86,.62)*(.03+uNi*.75)*step(.35,h1(floor(vec2(u.x/3.,u.y/4.4))));if(fract(u.x/36.)<.09)c=mix(c,vec3(.72,.05,.06),.9);`,{side:THREE.DoubleSide});
  let i=0;for(const p of l){const sx=Math.sin(p.rot),cz=Math.cos(p.rot),b=17,h=14.6,at=(lx,lz)=>[p.x+lx*cz+lz*sx,p.z-lx*sx+lz*cz],g=buildStand({w:p.w,kind:"lelato_c",trim:[0xc8202c,0x24508c][i%2],fill:.86,hat:true},r);const q=at(0,-b+1.5);g.position.set(q[0],p.y+h,q[1]);g.rotation.y=p.rot;C.G.add(g);
    if(!C.low&&p.m>50){const f=buildStand({w:p.w,kind:"lelato_c",trim:[0x24508c,0xc8202c][i%2],fill:.7,hat:true},r),o=at(0,-2*b+3);f.position.set(o[0],p.y+2*h,o[1]);f.rotation.y=p.rot;C.G.add(f);}
    const w=p.w/2,y0=p.y-1,y1=p.y+(!C.low&&p.m>50?2*h:h)+.4,z0=-b-1,z1=-b*(!C.low&&p.m>50?3:2)+3,S=[[-w,z0],[-w,z1],[w,z1],[w,z0],[-w,z0]];let u=0;const R=S.map(([a,c],j)=>{if(j)u+=Math.hypot(a-S[j-1][0],c-S[j-1][1]);const e=at(a,c);return[[e[0],y0,e[1],u,0],[e[0],y1,e[1],u,y1-y0]];});C.G.add(halo(R,uv,"daytona-folyoso"));C.zonak.push({x:at(0,-b*1.5)[0],z:at(0,-b*1.5)[1],r:w+6});if(++i%4===0){await C.szunet();if(!C.el())return;}}
  C.stats.daytonaLelato=i;
}
const M=(l,kis)=>kis?l.map(n=>n+"_lod1"):l.flatMap(n=>[n,n+"_lod1"]);
export const EUROPA={
 monza:{epit:monza},
 "nurburgring-gt":{modellek:["v_varrom_lod1"],epit:nurburg},
 "red-bull-ring":{modellek:k=>[...M(["v_kosiv"],k),k?"emblema_aries_lod1":"emblema_aries"],epit:async C=>kosSzobor(C,-300,-70,1.17,1.15)},
 suzuka:{epit:suzuka},
 silverstone:{epit:silverstone},
 zandvoort:{modellek:["v_viztorony_lod1"],epit:zandvoort},
 imola:{modellek:["v_rocca_lod1"],epit:imola},
 "le-mans":{epit:leMans},
 daytona:{epit:daytona}};
