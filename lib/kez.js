/* Kesztyűs kéz és alkar. A kéz távolságmezőből (kapszulák sima egyesítése) készül, így az ujjak, a párnák
   és a csukló egybefüggő, organikus felületet adnak; az árnyékolás a mezőből számolt takarás. */
import * as THREE from "three";
import {V,rng,canvas,cso,fulke,texturak} from "./anyag.js";

const G=.176; // a markolat távolsága a kormány közepétől
/* kapszulák: a, b, sugár a, sugár b, egyesítés simasága */
const C=[
  [[G+.047,-.074,.052],[G+.034,-.012,.023],.0285,.0285,.02],[[G+.047,-.074,.052],[G+.036,.022,.004],.024,.019,.02],
  [[G+.044,-.070,.048],[G+.014,-.036,.034],.024,.019,.018]];
const uj=[[.042,.0118,-.026],[.0195,.0124,-.030],[-.0035,.0120,-.029],[-.026,.0106,-.025]]; // mutató, középső, gyűrűs, kis
uj.forEach(([y,r,z],i)=>{const K=[G+.039-(i===3?.003:0),y-.004,-.004],M=[G+.016,y,z-.004],H=[G-.014,y-.001,z+.002],E=[G-.0245,y-.002,-.006];
  C.push([[G+.042,-.05+.012*(1.5-i),.034],K,.016,r+.0035,.014],[K,M,r+.002,r+.0006,.0035],[M,H,r+.0004,r,.003],[H,E,r,r-.0012,.003]);});
C.push([[G+.030,-.044,.044],[G+.006,-.002,.039],.0225,.0175,.015],[[G+.006,-.002,.039],[G-.011,.024,.0350],.0162,.0142,.005],[[G-.011,.024,.0350],[G-.024,.047,.0290],.0146,.0128,.0035]); // hüvelykujj
C.push([[G+.047,-.074,.052],[G+.060,-.118,.092],.0275,.031,.016],[[G+.058,-.110,.085],[G+.061,-.121,.095],.0345,.0355,.004]); // csukló, mandzsetta
const seg=(p,c)=>{const[a,b,r,s]=c,ax=b[0]-a[0],ay=b[1]-a[1],az=b[2]-a[2],px=p[0]-a[0],py=p[1]-a[1],pz=p[2]-a[2];let t=(px*ax+py*ay+pz*az)/(ax*ax+ay*ay+az*az);t=t<0?0:t>1?1:t;return Math.hypot(px-ax*t,py-ay*t,pz-az*t)-(r+(s-r)*t);};
export function mezo(p){let d=1;for(const c of C){const e=seg(p,c),k=c[4],h=Math.max(0,k-Math.abs(d-e))/k;d=Math.min(d,e)-h*h*k*.25;}
  return d+.0005*Math.sin(p[0]*310+p[1]*190)*Math.sin(p[2]*260-p[1]*120);}
const E=.0009,lejt=p=>{const d=mezo(p),n=[mezo([p[0]+E,p[1],p[2]])-d,mezo([p[0],p[1]+E,p[2]])-d,mezo([p[0],p[1],p[2]+E])-d],l=Math.hypot(...n)||1;return n.map(q=>q/l);};
const vet=(p,ki=0)=>{for(let i=0;i<6;i++){const d=mezo(p)-ki,n=lejt(p);p=p.map((q,j)=>q-n[j]*d);}return p;};

/* Felületháló: cellánként egy pont az él-metszések átlagában */
function haloz(lep){
  const A=[G-.050,-.165,-.052],B=[G+.106,.074,.142],n=A.map((a,i)=>Math.ceil((B[i]-a)/lep)),[X,Y,Z]=n,f=new Float32Array(X*Y*Z),I=(i,j,k)=>i+X*(j+Y*k);
  for(let k=0;k<Z;k++)for(let j=0;j<Y;j++)for(let i=0;i<X;){const d=mezo([A[0]+i*lep,A[1]+j*lep,A[2]+k*lep]);f[I(i,j,k)]=d;let m=1;const u=Math.floor(Math.abs(d)/lep)-1;while(u>=m&&i+m<X){f[I(i+m,j,k)]=d;m++;}i+=m;}
  const id=new Int32Array(X*Y*Z).fill(-1),pos=[],idx=[];
  for(let k=0;k<Z-1;k++)for(let j=0;j<Y-1;j++)for(let i=0;i<X-1;i++){let s=0,x=0,y=0,z=0,c=0;const g=[];
    for(let q=0;q<8;q++){g[q]=f[I(i+(q&1),j+(q>>1&1),k+(q>>2))];if(g[q]<0)s++;}if(!s||s===8)continue;
    for(let q=0;q<8;q++)for(const e of[1,2,4]){if(q&e)continue;const a=g[q],b=g[q|e];if(a<0===b<0)continue;const t=a/(a-b);x+=(q&1)+(e===1?t:0);y+=(q>>1&1)+(e===2?t:0);z+=(q>>2)+(e===4?t:0);c++;}
    id[I(i,j,k)]=pos.length/3;pos.push(A[0]+(i+x/c)*lep,A[1]+(j+y/c)*lep,A[2]+(k+z/c)*lep);}
  for(let k=1;k<Z-1;k++)for(let j=1;j<Y-1;j++)for(let i=1;i<X-1;i++){const a=f[I(i,j,k)]<0;
    const q=(b,p0,p1,p2,p3)=>{if(a===b)return;const v=[id[p0],id[p1],id[p2],id[p3]];if(v.some(w=>w<0))return;a?idx.push(v[0],v[1],v[2],v[0],v[2],v[3]):idx.push(v[0],v[2],v[1],v[0],v[3],v[2]);};
    q(f[I(i+1,j,k)]<0,I(i,j-1,k-1),I(i,j,k-1),I(i,j,k),I(i,j-1,k));q(f[I(i,j+1,k)]<0,I(i-1,j,k-1),I(i-1,j,k),I(i,j,k),I(i,j,k-1));q(f[I(i,j,k+1)]<0,I(i-1,j-1,k),I(i,j-1,k),I(i,j,k),I(i-1,j,k));}
  return{pos,idx};}

const cache={};
/* A kesztyű rajza a pilóta felőli vetületben: kiterjedés x G-.05..G+.106, y -.165...074 */
const W=.156,H=.239,kx=(x,w)=>(x-G+.05)/W*w,ky=(y,h)=>(.074-y)/H*h;
function kesztyuRajz(hex,kicsi){return canvas(kicsi?512:1024,kicsi?784:1568,(x,w,h)=>{const s=w/1024,X=a=>kx(G+a,w),Y=b=>ky(b,h);
  x.fillStyle="#2a2c31";x.fillRect(0,0,w,h);
  const folt=(c,p)=>{x.fillStyle=c;x.beginPath();p.forEach((q,i)=>i?x.quadraticCurveTo(X(q[2]??q[0]),Y(q[3]??q[1]),X(q[0]),Y(q[1])):x.moveTo(X(q[0]),Y(q[1])));x.closePath();x.fill();};
  const vonal=(c,v,p,sz)=>{x.strokeStyle=c;x.lineWidth=v*s;x.setLineDash(sz?[9*s,6*s]:[]);x.lineCap=sz?"butt":"round";x.beginPath();p.forEach((q,i)=>i?x.quadraticCurveTo(X(q[2]??q[0]),Y(q[3]??q[1]),X(q[0]),Y(q[1])):x.moveTo(X(q[0]),Y(q[1])));x.stroke();x.setLineDash([]);};
  folt("#3a3d44",[[.02,-.06],[.004,-.004,.004,-.03],[-.02,.03,-.012,.016],[-.034,.05],[-.02,.055],[.006,.03,-.004,.044],[.034,-.03,.024,.0],[.045,-.075,.044,-.05]]); // hüvelykujj betétje
  folt(hex,[[.036,-.022],[.049,.008,.047,-.008],[.056,.032],[.064,.006,.064,.02],[.060,-.040,.066,-.02],[.052,-.062]]);
  folt(hex,[[.022,-.070],[.036,-.088,.026,-.084],[.052,-.092],[.040,-.075,.044,-.086],[.030,-.052,.032,-.064]]);
  vonal("#e8e8ea",6,[[.033,-.024],[.046,.008,.044,-.008],[.053,.034]]);vonal("#e8e8ea",6,[[.018,-.066],[.034,-.092,.022,-.086],[.056,-.097]]);
  vonal("#e8e8ea",5,[[-.028,.056],[-.004,.030,-.014,.046],[.026,-.026,.014,.002]]);
  vonal("#5a5d63",4,[[-.036,.044],[-.016,.012,-.026,.03],[.008,-.044,-.004,-.014]],1);vonal("#5a5d63",4,[[-.024,.054],[-.002,.028,-.01,.043],[.028,-.028,.017,0]],1);
  for(let i=0;i<4;i++)vonal("#0a0a0b",7,[[.028+i*.0085,-.014+i*.004],[.020+i*.010,.020+i*.004]]);
  for(let i=0;i<9;i++)for(let j=0;j<4;j++){x.fillStyle="#0b0b0c";x.beginPath();x.arc(X(.004-i*.0036+j*.0042),Y(-.002+i*.0058+j*.0022),4.6*s,0,7);x.fill();} // szellőzőlyukak
  x.fillStyle="#0c0d0f";x.fillRect(0,Y(-.098),w,Y(-.113)-Y(-.098));x.fillStyle=hex;x.fillRect(0,Y(-.113),w,Y(-.117)-Y(-.113));
  const r=rng(8);for(let i=0;i<9000;i++){x.fillStyle=r()<.5?"rgba(0,0,0,.10)":"rgba(255,255,255,.035)";x.fillRect(r()*w,r()*h,2*s,2*s);}});}
function ujjRajz(hex,kicsi){return canvas(kicsi?512:1024,kicsi?1024:2048,(x,w,h)=>{const s=w/1024;x.fillStyle="#24262b";x.fillRect(0,0,w,h);
  for(let k=0;k<2;k++)for(const o of[-w,0,w]){x.save();x.translate(o+k*w*.5,0);
    x.fillStyle=hex;x.beginPath();x.moveTo(w*.06,0);x.bezierCurveTo(w*.30,h*.20,w*-.02,h*.42,w*.20,h);x.lineTo(w*.31,h);x.bezierCurveTo(w*.10,h*.46,w*.40,h*.24,w*.15,0);x.fill();
    x.fillStyle="#d9dadc";x.beginPath();x.moveTo(w*.175,0);x.bezierCurveTo(w*.43,h*.24,w*.13,h*.46,w*.335,h);x.lineTo(w*.352,h);x.bezierCurveTo(w*.15,h*.46,w*.45,h*.24,w*.19,0);x.fill();
    x.save();x.translate(w*.42,h*.40);x.rotate(-Math.PI/2);x.fillStyle="#eeeef0";x.font=`italic 900 ${88*s}px Arial`;x.textAlign="center";x.fillText("HENRIS LABS",0,0);x.restore();x.restore();}
  x.strokeStyle="rgba(120,122,128,.8)";x.lineWidth=3*s;x.setLineDash([12*s,8*s]);for(const a of[.02,.48,.52,.98]){x.beginPath();x.moveTo(a*w,0);x.lineTo(a*w,h);x.stroke();}
  const r=rng(12);for(let i=0;i<9000;i++){x.fillStyle=r()<.5?"rgba(0,0,0,.12)":"rgba(255,255,255,.03)";x.fillRect(r()*w,r()*h,2*s,5*s);}});}

export function kezek(szulo,{accent,kicsi,zart}){
  const hex="#"+new THREE.Color(accent).getHexString(),t=texturak(kicsi),lep=kicsi?.0042:.0029;
  let c=cache[lep];
  if(!c){const{pos,idx}=haloz(lep),n=pos.length/3,nor=new Float32Array(n*3),col=new Float32Array(n*3),uv=new Float32Array(n*2),uv1=new Float32Array(n*2);
    for(let i=0;i<n;i++){let p=[pos[i*3],pos[i*3+1],pos[i*3+2]];const m=lejt(p),d=mezo(p);p=p.map((q,j)=>q-m[j]*d);
      const a=(q)=>mezo(p.map((w,j)=>w+m[j]*q)),o=Math.max(.16,Math.min(1,(a(.004)/.004*.45+a(.011)/.011*.55)*1.08-.06)),fogo=Math.max(.35,Math.min(1,(Math.hypot(p[0]-G,p[2])-.012)/.022)); // takarás a markolatnál
      for(let j=0;j<3;j++){pos[i*3+j]=p[j];nor[i*3+j]=m[j];col[i*3+j]=o*(m[2]<0?fogo:1);}
      uv[i*2]=(p[0]-G+.05)/W;uv[i*2+1]=(p[1]+.165)/H;const ax=Math.abs(m[0])>.75;uv1[i*2]=ax?p[2]:p[0];uv1[i*2+1]=p[1]+(Math.abs(m[1])>.75?p[2]:0);}
    c=cache[lep]={pos:new Float32Array(pos),idx,nor,col,uv,uv1};}
  const kot=t.kot.clone();kot.channel=1;
  const kM=fulke(new THREE.MeshStandardMaterial({map:kesztyuRajz(hex,kicsi),normalMap:kot,normalScale:new THREE.Vector2(.55,.55),vertexColors:true,roughness:.86,envMapIntensity:zart?.22:.4}),{ero:1.9}),
    uM=fulke(new THREE.MeshStandardMaterial({map:ujjRajz(hex,kicsi),normalMap:kot,normalScale:new THREE.Vector2(.45,.45),roughness:.9,envMapIntensity:zart?.2:.35}),{ero:1.9});
  for(const s of[1,-1]){
    const g=new THREE.BufferGeometry(),p=c.pos.slice(),n=c.nor.slice(),ix=c.idx.slice();
    if(s<0){for(let i=0;i<p.length;i+=3){p[i]=-p[i];n[i]=-n[i];}for(let i=0;i<ix.length;i+=3){const q=ix[i];ix[i]=ix[i+1];ix[i+1]=q;}}
    g.setAttribute("position",new THREE.BufferAttribute(p,3));g.setAttribute("normal",new THREE.BufferAttribute(n,3));g.setAttribute("color",new THREE.BufferAttribute(c.col,3));g.setAttribute("uv",new THREE.BufferAttribute(c.uv,2));g.setAttribute("uv1",new THREE.BufferAttribute(c.uv1,2));g.setIndex(ix);
    const o=new THREE.Mesh(g,kM);o.frustumCulled=false;szulo.add(o);
    /* alkar: ráncolt overallujj */
    const r=rng(s>0?21:57),ran=Array.from({length:9},()=>[r(),r()*6.28,.025+r()*.03,.5+r()]);
    const a=cso([[s*(G+.056),-.108,.083,.030],[s*(G+.064),-.131,.104,.038],[s*(G+.078),-.182,.165,.043],[s*(G+.092),-.245,.255,.049],[s*(G+.104),-.32,.38,.056],[s*(G+.112),-.40,.52,.060]],kicsi?48:96,kicsi?24:40,1,
      (q,b)=>{let k=1;for(const[c0,f,w,e]of ran){const d=(q-c0-.03*Math.sin(b+f))/w;k+=.045*e*Math.exp(-d*d)*(.55+.45*Math.cos(b-f))-.03*e*Math.exp(-Math.pow(d-1.3,2)*1.6);}return k*(q<.05?.86+2.8*q:1);});
    a.setAttribute("uv1",a.attributes.uv.clone());const u=a.attributes.uv,N=(kicsi?24:40)+1;for(let i=0;i<u.count;i++)u.setXY(i,(2-(i%N)/(N-1))%1.0001,1-Math.floor(i/N)/(u.count/N-1));
    const al=new THREE.Mesh(a,uM);al.frustumCulled=false;szulo.add(al);}
  return[kM,uM];}
