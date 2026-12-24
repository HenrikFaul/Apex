/* Versenykormányok: szénszálas előlap gombokkal, bütykös tekerőkkel, billenőkapcsolókkal, bőr markolattal
   és fém váltófülekkel; valamint az élő kijelzők rajza. */
import * as THREE from "three";
import {V,rng,canvas,texturak,fulke,builder,cso,simit,doboz,lemez} from "./anyag.js";

const SZIN={p:"#e2231a",s:"#f4b81c",k:"#1f6fe0",z:"#25a84a",f:"#e9e9ec",n:"#f0701c",l:"#8b3fd6"};
/* Előlap rajza: karbon, csavarok, feliratok, skálák és a kezelőszervek alatti lágy árnyék */
function lapRajz(B,e,kicsi){const[x0,y0,x1,y1]=B,w=kicsi?1024:2048,k=w/(x1-x0),h=Math.round((y1-y0)*k),X=a=>(a-x0)*k,Y=b=>(y1-b)*k,mm=k/1000;
  return canvas(w,h,x=>{
    const kc=texturak(kicsi).karbon.image,p=x.createPattern(kc,"repeat");p.setTransform(new DOMMatrix().scale(.014*k/128));x.fillStyle=p;x.fillRect(0,0,w,h);
    const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,"rgba(255,255,255,.07)");g.addColorStop(.5,"rgba(0,0,0,0)");g.addColorStop(1,"rgba(0,0,0,.35)");x.fillStyle=g;x.fillRect(0,0,w,h);
    const arny=(a,b,r,s=.8)=>{const q=x.createRadialGradient(X(a),Y(b)+r*k*.18,r*k*.7,X(a),Y(b)+r*k*.18,r*k*1.75);q.addColorStop(0,`rgba(0,0,0,${s})`);q.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=q;x.fillRect(X(a)-2*r*k,Y(b)-2*r*k,4*r*k,4*r*k);};
    const ir=(s,a,b,m,c="#d9dce0",f="700")=>{x.fillStyle=c;x.font=`${f} ${m*mm}px Arial`;x.textAlign="center";x.textBaseline="middle";x.fillText(s,X(a),Y(b));};
    for(const q of e){const{t,x:a,y:b,r=.007}=q;
      if(t==="ablak"){x.fillStyle="rgba(0,0,0,.6)";x.filter=`blur(${4*mm}px)`;x.fillRect(X(a-q.w/2-.004),Y(b+q.h/2+.003),(q.w+.008)*k,(q.h+.010)*k);x.filter="none";continue;}
      if(t==="ir"){ir(q.s,a,b,q.m||3,q.c,q.v);continue;}
      arny(a,b,r*1.25);
      if(t==="tek"){const n=q.n||11;for(let i=0;i<n*2-1;i++){const th=2.36+i*4.71/(n*2-2),R=r*1.42*k,nagy=i%2===0;x.strokeStyle=q.sk||"#e9ebee";x.lineWidth=(nagy?.55:.3)*mm;x.beginPath();x.moveTo(X(a)+R*Math.cos(th),Y(b)+R*Math.sin(th));x.lineTo(X(a)+(R+(nagy?2.1:1.3)*mm)*Math.cos(th),Y(b)+(R+(nagy?2.1:1.3)*mm)*Math.sin(th));x.stroke();}
        if(q.gy){x.strokeStyle=q.gy;x.lineWidth=.9*mm;x.beginPath();x.arc(X(a),Y(b),r*1.22*k,0,7);x.stroke();}}
      if(q.f)ir(q.f,a+(q.fx||0),b+(q.fy??-(r*1.35+.0032)),q.m||2.7);}
    const r=rng(3);x.strokeStyle="rgba(255,255,255,.05)";x.lineWidth=1;for(let i=0;i<60;i++){const a=r()*w,b=r()*h;x.beginPath();x.moveTo(a,b);x.lineTo(a+(r()-.5)*90,b+(r()-.5)*30);x.stroke();}
  });}

function szervek(W,M,e,z){ // valódi, kiemelkedő kezelőszervek
  const mt={},fest=c=>mt[c]||(mt[c]=fulke(new THREE.MeshPhysicalMaterial({color:c,roughness:.30,clearcoat:.6,clearcoatRoughness:.2,emissive:c,emissiveIntensity:.05,envMapIntensity:.8}),{eso:1,ero:1.1})),R=[Math.PI/2,0,0];
  for(const q of e){const{t,x:a,y:b,r=.007}=q,p=d=>V(a,b,z+d);
    if(t==="gomb"){
      W.add(new THREE.LatheGeometry([[r*1.42,0],[r*1.42,.0016],[r*1.32,.0026],[r*1.12,.0028],[r*1.08,.0012]].map(k=>new THREE.Vector2(...k)),30),M.muanyag,p(0),R); // fészek
      W.add(new THREE.LatheGeometry([[r,0],[r,.0036],[r*.93,.0046],[r*.80,.0049],[r*.5,.0044],[.0001,.0041]].map(k=>new THREE.Vector2(...k)),30),fest(SZIN[q.c]),p(0),R);}
    else if(t==="tek"){const m=q.fem?M.fem:M.femS,n=26,pr=[];for(let i=0;i<n*2;i++){const th=i*Math.PI/n,k=r*(i%2?1:.945);pr.push([Math.cos(th)*k,Math.sin(th)*k]);}
      W.add(new THREE.CylinderGeometry(r*1.14,r*1.2,.0022,34),M.muanyag,p(.001),R);
      if(q.gy)W.add(new THREE.TorusGeometry(r*1.13,.0007,8,40),fest(q.gy),p(.0024));
      W.add(lemez(pr,.0095,.0006),m,p(.0068));W.add(new THREE.CylinderGeometry(r*.78,r*.86,.0016,30),m,p(.0122),R);
      const fi=q.a??.5;W.add(doboz(r*.13,r*.62,.0012,.0003),M.feher,V(a-Math.sin(fi)*r*.45,b+Math.cos(fi)*r*.45,z+.0131),[0,0,fi]);
      if(q.kar)W.add(doboz(r*.42,r*1.72,.007,.0015),fest(q.kar),p(.0145),[0,0,fi]);}
    else if(t==="bill"){W.add(new THREE.CylinderGeometry(r*.95,r*1.05,.0026,6),M.fem,p(.0013),R);W.add(new THREE.CylinderGeometry(r*.62,r*.72,.0034,20),M.fem,p(.0034),R);
      const d=q.a||0,v=[Math.sin(d)*.011,Math.cos(d)*.011];W.bar([a,b,z+.004],[a+v[0]*.75,b+v[1]*.75,z+.0125],.0012,q.c?fest(SZIN[q.c]):M.fem,.0017);W.add(new THREE.SphereGeometry(.0019,12,10),q.c?fest(SZIN[q.c]):M.fem,V(a+v[0]*.78,b+v[1]*.78,z+.013));}
    else if(t==="csav"){W.add(new THREE.CylinderGeometry(r*.92,r,.0014,20),M.fem,p(.0007),R);W.add(new THREE.CylinderGeometry(r*.46,r*.46,.0004,6),M.fekete,p(.0015),R);}
    else if(t==="henger"){W.add(doboz(r*1.5,r*2.7,.004,.001),M.muanyag,p(.001));const hg=new THREE.CylinderGeometry(r*1.05,r*1.05,r*.95,22);W.add(hg,M.femS,p(0),[0,0,Math.PI/2]);for(let i=0;i<9;i++){const th=-1.2+i*.3;W.add(new THREE.BoxGeometry(r*.9,.0004,.0006),M.fekete,V(a,b+Math.sin(th)*r*1.05,z+Math.cos(th)*r*1.05));}}
  }}

const tukor=l=>{const o=[];for(const q of l){o.push(q);if(q.x&&!q.egy)o.push({...q,x:-q.x,c:q.c2||q.c,f:q.f2??q.f,fx:-(q.fx||0),a:-(q.a||0),gy:q.gy2||q.gy,kar:q.kar2||q.kar});}return o;};
function varrat(W,M,pts,db){ // öltések a markolat belső élén
  const c=new THREE.CatmullRomCurve3(pts.map(p=>V(p[0],p[1],p[2])));for(let i=0;i<db;i++){const t=.06+.88*i/(db-1),p=c.getPoint(t),g=c.getTangent(t),b=V(-p.x*.55,-p.y,0).addScaledVector(g,(p.x*.55*g.x+p.y*g.y)).setZ(0).normalize(),n=pts.length-1,k=Math.min(n-1,Math.floor(t*n)),u=t*n-k,sm=u*u*(3-2*u),R=pts[k][3]*(1-sm)+pts[k+1][3]*sm;
    const f=V(b.x,b.y,.55).normalize(),q=p.clone().addScaledVector(f,R*1.012),irany=g.clone().multiplyScalar(i%2?1:.35).addScaledVector(b,i%2?.75:-.75).normalize();
    W.bar([q.x-irany.x*.0026,q.y-irany.y*.0026,q.z-.0002],[q.x+irany.x*.0026,q.y+irany.y*.0026,q.z+.0002],.00062,M.trim);}}

export function kormany({M,formula,kicsi,accent}){
  const steer=new THREE.Group(),W=builder(),hex="#"+new THREE.Color(accent).getHexString(),kijelzok=[];
  const lap=(kontur,B,e,vast,z)=>{const fr=fulke(new THREE.MeshPhysicalMaterial({map:lapRajz(B,e,kicsi),normalMap:Object.assign(M.karbon.normalMap.clone(),{channel:0}),normalScale:new THREE.Vector2(.28,.28),roughness:.40,clearcoat:.55,clearcoatRoughness:.16,envMapIntensity:formula?.75:.5}),{eso:1,ero:1.7});
    fr.normalMap.repeat.set((B[2]-B[0])/.014,(B[3]-B[1])/.014);
    const g=lemez(kontur,vast,.0028),u=g.attributes.uv,p=g.attributes.position;for(let i=0;i<u.count;i++)u.setXY(i,(p.getX(i)-B[0])/(B[2]-B[0]),(p.getY(i)-B[1])/(B[3]-B[1]));
    const o=new THREE.Mesh(g,fr);o.position.z=z;o.frustumCulled=false;steer.add(o);return z+vast/2;};
  const kep=(tex,w,h,x,y,z)=>{const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));o.position.set(x,y,z);o.frustumCulled=false;steer.add(o);return o;};
  const fel=(pts,m,seg,f)=>{for(const s of[-1,1])W.add(cso(pts.map(([x,y,z,r])=>[s*x,y,z,r]),seg,kicsi?14:22,1.08,f),m);};
  const led=document.createElement("canvas");led.width=768;led.height=48;const lt=new THREE.CanvasTexture(led);lt.colorSpace=THREE.SRGBColorSpace;kijelzok.push({c:led,t:lt,x:led.getContext("2d")});

  if(formula){
    const f=[[0,.0745],[.050,.0745],[.074,.079],[.092,.0925],[.112,.096],[.130,.086],[.1345,.068],[.126,.050],[.1115,.034],[.107,.010],[.108,-.022],[.115,-.042],[.126,-.056],[.128,-.074],[.116,-.089],[.094,-.093],[.072,-.0855],[.050,-.079],[0,-.079]],k=simit([...f,...f.slice(1,-1).reverse().map(([x,y])=>[-x,y])],kicsi?3:5,true);
    const e=[{t:"ablak",x:0,y:.026,w:.124,h:.082},...tukor([
      {t:"gomb",x:.1125,y:.0755,r:.0078,c:"p",c2:"k",f:"RÁDIÓ",f2:"BOX",fy:.0125,m:2.4},{t:"gomb",x:.0885,y:.0665,r:.0066,c:"s",c2:"z",f:"DRS",f2:"ISZIK",m:2.4},
      {t:"gomb",x:.0835,y:.0395,r:.0066,c:"k",c2:"s",f:"+10",f2:"-10"},{t:"gomb",x:.0855,y:.0135,r:.0066,c:"z",c2:"p",f:"ERS+",f2:"ERS-"},
      {t:"henger",x:.1005,y:.0275,r:.0050},{t:"gomb",x:.0915,y:-.0165,r:.0062,c:"n",c2:"k",f:"MOTOR",f2:"NÉMA",m:2.3},
      {t:"tek",x:.1035,y:-.0665,r:.0112,gy:hex,f:"FÉK",f2:"DIFF",fy:.0185,a:.5},
      {t:"tek",x:.0405,y:-.0465,r:.0128,fem:1,gy:SZIN.k,gy2:SZIN.s,f:"TÖLT",f2:"KEVER.",fy:-.0215,a:.9},
      {t:"bill",x:.0735,y:-.0215,r:.0040,a:.5,c:"k"},{t:"bill",x:.0715,y:-.0745,r:.0040,a:-.6},
      {t:"csav",x:.068,y:.0675,r:.0033,},{t:"csav",x:.1235,y:-.0465,r:.0028},{t:"csav",x:.0585,y:-.0250,r:.0028}]),
      {t:"tek",x:0,y:-.0475,r:.0140,fem:1,gy:SZIN.p,kar:0xc9201a,f:"PROGRAM",fy:-.0235,a:-.35},{t:"ir",x:0,y:-.0215,s:"HENRIS LABS",m:4.6,c:"#f3f4f6",v:"italic 900"}];
    const z=lap(k,[-.136,-.095,.136,.098],e,.018,0);szervek(W,M,e,z);
    W.add(doboz(.130,.090,.009,.007),M.muanyag,V(0,.0265,z-.0005));W.add(doboz(.1225,.0735,.0012,.003),M.fekete,V(0,.0215,z+.0042));
    const dc=document.createElement("canvas");dc.width=1024;dc.height=614;const t=new THREE.CanvasTexture(dc);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;kijelzok.push({c:dc,t,x:dc.getContext("2d")});
    kep(t,.1185,.0705,0,.0215,z+.0052);kep(lt,.112,.0072,0,.0655,z+.0046);
    const gr=[[.119,.084,-.002,.0125],[.140,.084,.001,.0155],[.163,.068,.005,.0178],[.1745,.036,.008,.0182],[.176,.002,.009,.0178],[.172,-.034,.008,.0186],[.160,-.066,.005,.0182],[.140,-.082,.001,.0155],[.117,-.080,-.002,.0125]];
    fel(gr,M.bor,64,(t,a)=>1+.05*Math.exp(-Math.pow((t-.44)/.03,2))+.05*Math.exp(-Math.pow((t-.60)/.03,2)));
    for(const s of[-1,1])varrat(W,M,gr.map(([x,y,z,r])=>[s*x,y,z,r]),kicsi?26:52);
    for(const s of[-1,1]){const p=[[.092,.050],[.150,.058],[.166,.040],[.168,.004],[.156,-.020],[.118,-.022],[.092,-.012]].map(([x,y])=>[s*x,y]);if(s<0)p.reverse();
      const sh=new THREE.Shape(p.map(q=>new THREE.Vector2(...q))),ly=new THREE.Path();ly.absellipse(s*.134,.018,.0036,.021,0,Math.PI*2);sh.holes.push(ly);const g=new THREE.ExtrudeGeometry(sh,{depth:.0016,bevelSize:.0008,bevelThickness:.0008,bevelSegments:2});W.add(g,M.fem,V(0,0,-.034));} // váltófülek hasítékkal
    W.add(new THREE.CylinderGeometry(.030,.036,.06,30),M.femS,V(0,0,-.040),[Math.PI/2,0,0]);W.add(new THREE.TorusGeometry(.033,.004,10,36),M.trim,V(0,0,-.030));
  }else{
    const f=[[0,.012],[.052,.012],[.066,.022],[.086,.034],[.106,.034],[.118,.022],[.124,.002],[.122,-.022],[.112,-.040],[.104,-.058],[.108,-.082],[.100,-.104],[.078,-.114],[.050,-.112],[0,-.112]],k=simit([...f,...f.slice(1,-1).reverse().map(([x,y])=>[-x,y])],kicsi?3:5,true);
    const e=[...tukor([
      {t:"gomb",x:.0960,y:.0215,r:.0070,c:"k",c2:"s",f:"TC-",f2:"TC+",fx:-.0165,fy:.003,m:3.2},{t:"gomb",x:.0725,y:.0045,r:.0066,c:"s",c2:"p",f:"ABS-",f2:"ABS+",fx:-.0165,fy:0,m:3.2},
      {t:"gomb",x:.1020,y:-.0080,r:.0070,c:"p",c2:"s",f:"BOX",f2:"FÉNY"},{t:"tek",x:.0770,y:-.0235,r:.0088,f:"MFD",f2:"LAP",fx:-.0195,fy:0,m:3.2,a:.6,gy:hex},
      {t:"gomb",x:.0965,y:-.0445,r:.0070,c:"z",c2:"k",f:"RÁDIÓ",f2:"ISZIK",m:2.6},{t:"tek",x:.0790,y:-.0790,r:.0118,fem:1,f:"MOTOR",f2:"TC",fy:.0200,m:3.2,a:-.5,kar:0xd9a21b,kar2:0x1f5fc4},
      {t:"tek",x:.0300,y:-.0850,r:.0118,fem:1,f:"TÖLT",f2:"ABS",fy:.0200,m:3.2,a:.4,gy:SZIN.p},
      {t:"csav",x:.0535,y:.0035,r:.0032},{t:"csav",x:.0500,y:-.1045,r:.0032},{t:"csav",x:.1130,y:-.0255,r:.0028},{t:"bill",x:.0545,y:-.0480,r:.0042,a:.4}]),
      {t:"ir",x:0,y:-.030,s:"HENRIS LABS",m:8.4,c:"#eef0f3",v:"italic 900"},{t:"ir",x:0,y:-.0415,s:"GT RACING",m:3.6,c:hex},{t:"ir",x:-.030,y:-.0565,s:"ABS 2  |  TC 4",m:3.6},{t:"ir",x:.031,y:-.0565,s:"MAP 3",m:3.6}];
    const z=lap(k,[-.126,-.116,.126,.037],e,.020,.002);szervek(W,M,e,z);
    /* felső karbonív LED-sorral, bőr oldalmarkolat, lapos alj */
    const iv=[[-.168,.052,.004,.0158],[-.150,.100,.003,.0152],[-.112,.138,.001,.0150],[-.058,.158,0,.0152],[0,.163,0,.0155],[.058,.158,0,.0152],[.112,.138,.001,.0150],[.150,.100,.003,.0152],[.168,.052,.004,.0158]];
    W.add(cso(iv,kicsi?48:96,kicsi?14:22,1.1),M.karbon);W.add(cso([[-.006,.1786,.001,.0014],[0,.1788,.001,.0014],[.006,.1786,.001,.0014]],6,8),M.trim);
    const gr=[[.166,.058,.004,.0162],[.174,.034,.007,.0186],[.177,.002,.008,.0182],[.175,-.034,.008,.0190],[.165,-.074,.006,.0180],[.148,-.108,.003,.0168],[.118,-.130,.001,.0160],[.070,-.137,0,.0158],[.030,-.138,0,.0156]];
    fel(gr,M.bor,72,(t,a)=>1+.04*Math.exp(-Math.pow((t-.30)/.025,2))+.05*Math.exp(-Math.pow((t-.44)/.03,2)));W.add(cso([[-.034,-.138,0,.0157],[0,-.138,0,.0157],[.034,-.138,0,.0157]],8,18,1.08),M.karbon);
    for(const s of[-1,1]){varrat(W,M,gr.map(([x,y,z,r])=>[s*x,y,z,r]),kicsi?30:62);
      W.add(cso([[s*.164,.062,.004,.0170],[s*.168,.055,.004,.0170]],2,20,1.08),M.femS);
      W.add(lemez([[.100,.014],[.112,-.020],[.170,-.010],[.166,.018]].map(([x,y])=>[s*x,y]),.010,.002),M.femS,V(0,0,-.002)); // küllők
      W.add(lemez([[.060,-.110],[.078,-.140],[.096,-.138],[.090,-.104]].map(([x,y])=>[s*x,y]),.009,.002),M.femS,V(0,0,-.002));
      const p=[[.108,.028],[.122,.062],[.150,.088],[.160,.080],[.152,.040],[.156,.004],[.150,-.046],[.132,-.060],[.118,-.040],[.120,-.004]].map(([x,y])=>[s*x,y]);if(s<0)p.reverse();W.add(lemez(simit(p,3,true),.0028,.0008),M.fem,V(0,0,-.030));}
    kep(lt,.118,.0076,0,.163,.0182);W.add(doboz(.126,.0118,.006,.004),M.fekete,V(0,.163,.0148));
    W.add(new THREE.CylinderGeometry(.040,.050,.10,30),M.femS,V(0,-.040,-.060),[Math.PI/2,0,0]);
  }
  W.into(steer);return{steer,kijelzok,led:kijelzok[0]};}

/* ---- kijelzők ---- */
const F=(x,s,a,b,m,c="#fff",al="center",v="800")=>{x.fillStyle=c;x.font=`${v} ${m}px "Arial Narrow",Arial`;x.textAlign=al;x.textBaseline="alphabetic";x.fillText(s,a,b);};
const ido=t=>t>0&&t<1e4?Math.floor(t/60)+":"+(t%60).toFixed(2).padStart(5,"0"):"-:--.--";
export function ledRajz(o,fr,formula){const x=o.x,w=768,n=formula?12:14;x.fillStyle="#020203";x.fillRect(0,0,w,48);
  for(let i=0;i<n;i++){const q=formula?i/n:Math.abs(i-(n-1)/2)/(n/2),on=formula?fr>.42+.55*i/n:fr>.98-.55*q,c=formula?(i<4?"#2bff6a":i<8?"#ff2a22":"#4a5dff"):(q>.62?"#2bff6a":q>.3?"#ffcf1e":"#ff2a22"),a=(i+.5)*w/n;
    if(on){const g=x.createRadialGradient(a,24,2,a,24,28);g.addColorStop(0,"#fff");g.addColorStop(.32,c);g.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=g;x.fillRect(a-30,0,60,48);}else{x.fillStyle="#1b1d21";x.beginPath();x.arc(a,24,11,0,7);x.fill();}}
  o.t.needsUpdate=true;}
export function kijelzoFormula(o,d){const x=o.x,w=1024,h=614;x.fillStyle="#05070a";x.fillRect(0,0,w,h);
  const doboz=(a,b,c,e,k="#2a323c")=>{x.fillStyle="#0c1117";x.fillRect(a,b,c,e);x.strokeStyle=k;x.lineWidth=3;x.strokeRect(a,b,c,e);};
  const n=26;for(let i=0;i<n;i++){const q=i/n,on=d.fr>q,m=30+58*Math.pow(q,1.4);x.fillStyle=on?(q<.6?"#2ee56b":q<.84?"#ffd12b":"#ff3426"):"#1a2028";x.fillRect(16+i*38.3,96-m,31,m);}
  F(x,d.gear===-1?"R":d.gear||"N",w/2,352,330,"#fff","center","900");
  doboz(16,118,300,112);F(x,"KM/H",32,150,26,"#8d99a6","left");F(x,Math.round(d.kmh),300,214,86,"#fff","right","italic 900");
  doboz(708,118,300,112);F(x,"KÖR",724,150,26,"#8d99a6","left");F(x,`${d.lap}/${d.laps}`,992,212,78,"#fff","right","italic 900");
  doboz(16,246,300,112,d.pos===1?"#8b3fd6":"#2a323c");F(x,"HELY",32,278,26,"#8d99a6","left");F(x,"P"+d.pos,300,342,86,"#ffd12b","right","italic 900");
  doboz(708,246,300,112);F(x,"KÜLÖNBSÉG",724,278,26,"#8d99a6","left");F(x,(d.delta>0?"+":"")+d.delta.toFixed(2),992,338,74,d.delta>0?"#ff5a3a":"#2ee56b","right","italic 900");
  F(x,"KÖRIDŐ",w/2,392,24,"#8d99a6");F(x,ido(d.ido),w/2,452,66,"#fff","center","italic 900");
  const sav=(a,b,c,nev,q,sz)=>{doboz(a,b,c,56);F(x,nev,a+14,b+40,32,"#cfd6dd","left");x.fillStyle="#1a2028";x.fillRect(a+118,b+12,c-132,32);x.fillStyle=sz;for(let i=0;i<14;i++)if(i/14<q)x.fillRect(a+120+i*(c-136)/14,b+14,(c-136)/14-4,28);};
  sav(16,378,350-20,"ERS",d.ers,"#25c8ff");sav(678,378,330,"DRS",d.drs?1:0,"#2ee56b");
  doboz(16,452,w-32,146);const g=["BE","JE","BH","JH"];for(let i=0;i<4;i++){const a=34+i*122,t=d.gumi[i];F(x,g[i],a+48,484,26,"#8d99a6");x.fillStyle=t<70?"#2f8dff":t<104?"#22b455":t<118?"#ffb21e":"#ff3426";x.fillRect(a,494,96,88);F(x,Math.round(t)+"°",a+48,556,44,"#fff");}
  F(x,"FÉK °C",620,488,26,"#8d99a6");F(x,Math.round(d.fek),620,562,68,"#fff");F(x,"ÜZEMANYAG",870,488,26,"#8d99a6");F(x,d.uzem.toFixed(1)+" L",870,562,68,"#fff");
  if(d.drs){x.strokeStyle="#2ee56b";x.lineWidth=8;x.strokeRect(4,4,w-8,h-8);}
  o.t.needsUpdate=true;}
export function kijelzoGT(o,d){const x=o.x,w=1280,h=600;x.fillStyle="#04060a";x.fillRect(0,0,w,h);
  const bg=x.createRadialGradient(w/2,330,40,w/2,330,420);bg.addColorStop(0,d.fr>.93?"#7c1410":"#123a78");bg.addColorStop(1,"rgba(4,6,10,0)");x.fillStyle=bg;x.fillRect(250,60,780,540);
  /* íves fordulatszámsor */
  const N=52,cx=w/2,cy=1010,R=930,a0=-1.571-.325,a1=-1.571+.325;for(let i=0;i<N;i++){const q=i/N,t=a0+(a1-a0)*q,t2=a0+(a1-a0)*(i+.78)/N,on=d.fr>q;x.fillStyle=on?`hsl(${q<.55?140-q*70:Math.max(0,102-(q-.55)*240)},95%,${on?52:20}%)`:"#161c24";x.beginPath();x.arc(cx,cy,R,t,t2);x.arc(cx,cy,R-62,t2,t,true);x.fill();}
  for(let i=0;i<=8;i++){const t=a0+(a1-a0)*i/8;F(x,String(i+1),cx+Math.cos(t)*(R-90),cy+Math.sin(t)*(R-90)+10,30,i>6?"#ff5a4a":"#cfd6dd");}
  x.strokeStyle="#3b8cff";x.lineWidth=5;for(const s of[-1,1]){x.beginPath();x.moveTo(cx+s*300,150);x.quadraticCurveTo(cx+s*215,340,cx+s*300,560);x.stroke();}
  F(x,d.gear===-1?"R":d.gear||"N",cx,425,310,"#fff","center","italic 900");F(x,Math.round(d.kmh),cx-6,528,104,"#fff","center","italic 900");F(x,"km/h",cx,574,32,"#b9c2cc");
  const sor=(a,b,n,v,c)=>{F(x,n,a,b,46,"#c3ccd6","left","900");F(x,v,a+284,b+4,66,c||"#fff","right","italic 900");x.fillStyle="#2a3440";x.fillRect(a,b+22,284,3);};
  sor(36,232,"HELY","P"+d.pos,"#ffd12b");sor(36,316,"KÖR",`${d.lap}/${d.laps}`);sor(36,400,"TC",4);sor(36,484,"ABS",2);
  sor(960,232,"ÜZ.",d.uzem.toFixed(1)+" L");sor(960,316,"FÉK",Math.round(d.fek)+"°");sor(960,400,"GUMI",Math.round((d.gumi[0]+d.gumi[1]+d.gumi[2]+d.gumi[3])/4)+"°");sor(960,484,"NITRO",Math.round(d.ers*100)+"%","#25c8ff");
  F(x,ido(d.ido),178,568,50,"#fff","center","italic 900");F(x,(d.delta>0?"+":"")+d.delta.toFixed(2),1102,568,50,d.delta>0?"#ff5a3a":"#2ee56b","center","italic 900");
  for(let i=0;i<4;i++){x.fillStyle=["#2f8dff","#2f8dff","#ff3426","#ffb21e"][i];x.fillRect(i<2?36+i*62:1130+(i-2)*62,34,52,14);}
  o.t.needsUpdate=true;}
