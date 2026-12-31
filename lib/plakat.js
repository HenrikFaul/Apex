/* Pálya menti óriásplakátok, alacsony reklámpalánkok és féktávjelzők: minden kitalált márkának saját arculata van,
   a táblák vasszerkezeten, beton lábakon állnak. Az összes állvány egyetlen rácsháló, az összes féktávjelző is egy. */
import * as THREE from "three";
import {MARKA} from "./marka.js";
import {markaJel} from "./marka-rajz.js";
const SANS="Arial,'Helvetica Neue',sans-serif",SERIF="Georgia,'Times New Roman',serif";
const vil=(c,k)=>"#"+[1,3,5].map(i=>{const v=parseInt(c.slice(i,i+2),16);return Math.round(k>0?v+(255-v)*k:v*(1+k)).toString(16).padStart(2,"0");}).join("");
/* felirat a (x,y) ponttól: h a nagybetű magassága, ny a szélesség nyújtása, t a betűköz (h arányában), d a dőlés */
function ir(g,s,x,y,h,o={}){const{ny=1,t=0,d=0,font=SANS,suly=900,max=1e9,kozep=0}=o,H=h/.72;g.save();g.font=suly+" "+H+"px "+font;g.textAlign="left";g.textBaseline="alphabetic";
  const b=[...s],szel=b.map(c=>g.measureText(c).width*ny+t*h),W=szel.reduce((a,v)=>a+v,0)-t*h,k=Math.min(1,max/W);g.transform(k,0,-d,1,x-(kozep?W*k/2:0),y+h/2);
  let q=0;b.forEach((c,i)=>{g.save();g.translate(q,0);g.scale(ny,1);g.fillText(c,0,0);g.restore();q+=szel[i];});g.restore();return W*k;}
const ut=(g,p)=>{g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();};
const at=(g,w,h,c)=>{const q=g.createLinearGradient(0,0,w,0);c.forEach((v,i)=>q.addColorStop(i/(c.length-1),v));g.fillStyle=q;g.fillRect(0,0,w,h);};
/* minden rajz: g, w, h, háttérszín, betűszín; az elrendezés a magassághoz igazodik */
const RAJZ={
  VELTRA(g,w,h,b,f){at(g,w,h,[b,vil(b,-.25)]);const r=b==="#10141a"?"#d3121f":f;
    g.fillStyle=r;for(let i=0;i<3;i++)ut(g,[[h*(.1+i*.3),h],[h*(.6+i*.3),0],[h*(.75+i*.3),0],[h*(.25+i*.3),h]]);
    g.fillStyle=f;const W=ir(g,"VELTRA",w*.5,h*.5,h*.46,{ny:1.42,t:.13,d:.22,max:w*.62,kozep:1});g.fillStyle=b;g.fillRect(w*.5-W*.56,h*.5,W*1.14,h*.028);
    g.fillStyle=r;ut(g,[[w-h*.9,h],[w-h*.4,0],[w,0],[w,h]]);},
  NORDWALD(g,w,h,b,f){at(g,w,h,[vil(b,-.2),b,vil(b,.12)]);for(let l=0;l<3;l++){g.fillStyle=vil(b,.08+l*.07);for(let i=-1;i<40;i++){const x=(i+l*.37)*h*.42,H=h*(.5-l*.12)*(.7+.3*Math.sin(i*2.3+l*4)),s=h*.17;ut(g,[[x-s,h],[x,h-H],[x+s,h]]);}}
    g.fillStyle=f;ut(g,[[h*.42,h*.72],[h*.74,h*.2],[h*1.06,h*.72]]);g.fillStyle=b;ut(g,[[h*.66,h*.72],[h*.88,h*.44],[h*1.0,h*.72]]);
    g.fillStyle=f;ir(g,"NORDWALD",h*1.34,h*.44,h*.4,{suly:700,ny:1.12,t:.3,max:w-h*1.9});},
  "OKTAN+"(g,w,h,b,f){g.fillStyle=b;g.fillRect(0,0,w,h);g.fillStyle=f;ut(g,[[w*.70,h],[w*.70+h*.62,0],[w,0],[w,h]]);g.fillStyle=vil(b,.35);ut(g,[[w*.67,h],[w*.67+h*.62,0],[w*.685+h*.62,0],[w*.685,h]]);
    g.fillStyle=f;const W=ir(g,"OKTAN",h*.36,h*.5,h*.5,{ny:1.16,t:.03,d:.16,max:w*.55});g.fillStyle=b==="#f5a400"?"#c41220":f;g.fillRect(h*.44+W,h*.42,h*.36,h*.13);g.fillRect(h*.555+W,h*.3,h*.13,h*.37);
    g.fillStyle=b;ir(g,"98",w*.86,h*.42,h*.34,{ny:1.2,kozep:1});ir(g,"TÖBB ERŐ",w*.86,h*.78,h*.12,{suly:700,t:.2,kozep:1,max:w*.2});},
  VOLTRIC(g,w,h,b,f){at(g,w,h,[vil(b,-.45),b,vil(b,-.45)]);g.strokeStyle=f;g.lineWidth=h*.008;g.globalAlpha=.2;g.beginPath();for(let i=0;i<60;i++){const x=i*h*.21;g.moveTo(x,0);g.lineTo(x+h*.3,h);}for(let j=1;j<5;j++){g.moveTo(0,h*j/5);g.lineTo(w,h*j/5);}g.stroke();g.globalAlpha=1;
    g.fillStyle=f;ut(g,[[h*.86,h*.1],[h*.44,h*.56],[h*.7,h*.56],[h*.54,h*.92],[h*1.02,h*.42],[h*.74,h*.42]]);ir(g,"voltric",h*1.3,h*.5,h*.44,{ny:1.2,t:.1,max:w*.6});g.globalAlpha=.9;ir(g,"800 V",w-h*.95,h*.52,h*.24,{suly:700,ny:1.1,kozep:1});g.globalAlpha=1;},
  STRADA(g,w,h,b,f){g.fillStyle=b;g.fillRect(0,0,w,h);g.fillStyle=f;ut(g,[[w-h*2.9,h],[w-h*1.55,h*.12],[w-h*1.25,h*.12],[w,h]]);g.fillStyle="#f2c011";for(let i=0;i<4;i++){const a=(i/4)**.6,c=((i+.55)/4)**.6,y=v=>h*(.12+.88*v),X=v=>w-h*(1.4+.05*v),s=v=>h*(.012+.075*v);ut(g,[[X(a)-s(a),y(a)],[X(a)+s(a),y(a)],[X(c)+s(c),y(c)],[X(c)-s(c),y(c)]]);}
    g.fillStyle=f;const W=ir(g,"STRADA",h*.34,h*.42,h*.46,{ny:1.3,t:.05,max:w-h*3.3});g.fillStyle="#f2c011";g.fillRect(h*.34,h*.77,W,h*.07);},
  MIRAGE(g,w,h,b,f){at(g,w,h,[vil(b,-.35),b,vil(b,.18)]);g.strokeStyle=f;for(let l=0;l<13;l++){g.globalAlpha=.10+.05*(l%4);g.lineWidth=h*(.012+.004*l);g.beginPath();for(let i=0;i<=60;i++){const u=i/60,y=h*(.05+l*.08)+Math.sin(u*7+l*.42)*h*.13*u;i?g.lineTo(u*w,y):g.moveTo(0,y);}g.stroke();}g.globalAlpha=1;
    g.fillStyle=f;ir(g,"MIRAGE",w*.5,h*.5,h*.4,{suly:400,ny:1.35,t:.55,max:w*.72,kozep:1});},
  KAVOS(g,w,h,b,f){at(g,w,h,[b,vil(b,-.4)]);const q=g.createRadialGradient(w-h*1.2,h*.5,0,w-h*1.2,h*.5,h*1.5);q.addColorStop(0,"rgba(255,176,84,.55)");q.addColorStop(1,"rgba(255,176,84,0)");g.fillStyle=q;g.fillRect(0,0,w,h);
    g.fillStyle="#f6ead6";const cx=w-h*1.2;g.beginPath();g.moveTo(cx-h*.42,h*.36);g.lineTo(cx+h*.42,h*.36);g.quadraticCurveTo(cx+h*.38,h*.86,cx,h*.86);g.quadraticCurveTo(cx-h*.38,h*.86,cx-h*.42,h*.36);g.fill();g.strokeStyle="#f6ead6";g.lineWidth=h*.07;g.beginPath();g.arc(cx+h*.46,h*.54,h*.14,-1.5,1.6);g.stroke();
    g.lineWidth=h*.035;g.globalAlpha=.75;for(const s of[-.2,0,.2]){g.beginPath();g.moveTo(cx+s*h,h*.3);g.bezierCurveTo(cx+(s+.09)*h,h*.2,cx+(s-.09)*h,h*.16,cx+(s+.02)*h,h*.05);g.stroke();}g.globalAlpha=1;
    g.fillStyle=f;ir(g,"Kavos",h*.5,h*.46,h*.5,{font:SERIF,suly:"italic 700",ny:1.12,max:w*.5});g.globalAlpha=.85;ir(g,"KÁVÉ, AMI GYORSÍT",h*.54,h*.85,h*.1,{suly:700,t:.5,max:w*.5});g.globalAlpha=1;},
  HELIX(g,w,h,b,f){at(g,w,h,[vil(b,-.3),b]);for(let i=9;i;i--){g.strokeStyle=i%2?f:vil(b,.25);g.globalAlpha=.16+.08*(9-i);g.lineWidth=h*.07;g.beginPath();g.arc(w-h*.7,h*.95,h*.16*i,Math.PI,Math.PI*1.75);g.stroke();}g.globalAlpha=1;
    g.fillStyle=f;ir(g,"HELIX",h*.42,h*.45,h*.48,{ny:1.5,t:.2,suly:700,max:w*.56});g.globalAlpha=.9;ir(g,"KENÉS MESTERFOKON",h*.46,h*.85,h*.1,{suly:700,t:.5,max:w*.5});g.globalAlpha=1;},
  TURAN(g,w,h,b,f){at(g,w,h,[vil(b,-.55),b,vil(b,.1)]);for(let l=0;l<3;l++){g.fillStyle=["#b3230a","#ea5a12","#ffb02e"][l];g.globalAlpha=.9;g.beginPath();g.moveTo(w,h);for(let i=0;i<=26;i++){const u=i/26,x=w-u*w*(.52-l*.13),m=(1-u)**1.2*(i%2?1:.55)*(.96-l*.24)*(1+.12*Math.sin(i*3.1+l));g.lineTo(x,h-h*m);}g.lineTo(w*(.48+l*.13),h);g.fill();}g.globalAlpha=1;
    g.fillStyle="#fff4e6";ir(g,"TURAN",h*.42,h*.5,h*.5,{ny:1.28,t:.06,d:.1,max:w*.56});},
};
RAJZ[MARKA.nev]=(g,w,h,b,f)=>{at(g,w,h,[b,vil(b,-.3)]);g.fillStyle=vil(b,-.35);ut(g,[[w*.72,h],[w*.72+h*.6,0],[w,0],[w,h]]);let x=h*.4;if(markaJel.naturalWidth){const H=h*.74;g.drawImage(markaJel,h*.3,h*.13,H*markaJel.naturalWidth/markaJel.naturalHeight,H);x=h*.55+H*markaJel.naturalWidth/markaJel.naturalHeight;}
  g.fillStyle=f;ir(g,MARKA.nev,x,h*.42,h*.42,{ny:1.35,t:.12,d:.16,max:w*.72-x});g.globalAlpha=.9;ir(g,MARKA.alcim.toUpperCase(),x,h*.83,h*.1,{suly:700,t:.35,max:w*.68-x});g.globalAlpha=1;};
export const MARKAK=[["VELTRA","#10141a","#ffffff"],[MARKA.nev,"#c8102e","#ffffff"],["NORDWALD","#0c2a4a","#bfe3ff"],["OKTAN+","#f5a400","#181008"],["VOLTRIC","#0a2e1e","#7dffc4"],["STRADA","#f2f4f6","#14202e"],["MIRAGE","#083b3b","#a8fff2"],["KAVOS","#2a1245","#d8b4ff"],["HELIX","#123a5c","#ffd98a"],["TURAN","#4a1408","#ffc4a8"]];
/* a pálya saját mezője a palánkon: név a pálya színeiben */
function palyaRajz(g,w,h,t,bg,ink,sotet){at(g,w,h,[bg[0],bg[1]]);ink.forEach((c,i)=>{g.fillStyle=c;const x=w-h*(1.9-i*.42);ut(g,[[x,h],[x+h*.6,0],[x+h*.88,0],[x+h*.28,h]]);});
  g.fillStyle=sotet?"#1b2230":"#ffffff";const W=ir(g,t,h*.3,h*.42,h*.47,{ny:1.22,t:.05,d:.2,max:w-h*2.5});g.globalAlpha=.85;ir(g,MARKA.alcim.toUpperCase(),h*.3,h*.85,h*.1,{suly:700,t:.35,max:Math.max(W,h*2.4)});g.globalAlpha=1;return W;}
/* egy palánkmező: ismert márka a saját rajzával, minden más a pálya mezőjeként */
export function mezoRajz(g,w,h,t,bg,ink,sotet){const m=MARKAK.find(q=>q[0]===t);if(m){RAJZ[t](g,w,h,m[1],m[2]);return 0;}return palyaRajz(g,w,h,t,bg,ink,sotet);}
/* ponyva: varratok, fényes-árnyékos sáv, lecsorgott por; r: véletlen */
function ponyva(g,w,h,r){const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,"rgba(255,255,255,.10)");q.addColorStop(.45,"rgba(255,255,255,0)");q.addColorStop(1,"rgba(0,0,0,.20)");g.fillStyle=q;g.fillRect(0,0,w,h);
  for(let i=1;i<6;i++){g.fillStyle="rgba(0,0,0,.16)";g.fillRect(w*i/6,0,2,h);g.fillStyle="rgba(255,255,255,.10)";g.fillRect(w*i/6+2,0,2,h);}
  for(let i=0;i<46;i++){const x=r()*w,l=h*(.15+r()*.6),c=g.createLinearGradient(0,0,0,l);c.addColorStop(0,"rgba(52,44,34,"+(.05+r()*.10).toFixed(3)+")");c.addColorStop(1,"rgba(52,44,34,0)");g.fillStyle=c;g.fillRect(x,0,2+r()*9,l);}}
/* márkák: [[név, háttér, betű], ...]; soronként egy tábla */
export function plakatRajz(g,w,h,markak,r){const H=h/markak.length;markak.forEach(([n,b,f],i)=>{g.save();g.beginPath();g.rect(0,i*H,w,H);g.clip();g.translate(0,i*H);(RAJZ[n]||RAJZ.VELTRA)(g,w,H,b,f);ponyva(g,w,H,r);g.restore();});}
/* alacsony palánk: négy mező soronként, felváltva a márka saját rajza és tömör szín a névvel */
export function palankRajz(g,w,h,markak,r){const H=h/markak.length,W=w/4;markak.forEach(([n,b,f],i)=>{for(let j=0;j<4;j++){g.save();g.beginPath();g.rect(j*W,i*H,W,H);g.clip();g.translate(j*W,i*H);
    if(j%2){g.fillStyle=f;g.fillRect(0,0,W,H);g.fillStyle=b;ut(g,[[0,H],[0,0],[H*.5,0],[H*.2,H]]);ut(g,[[W-H*.5,H],[W-H*.2,0],[W,0],[W,H]]);ir(g,n,W/2,H*.52,H*.5,{ny:1.2,t:.08,d:.14,max:W-H*1.7,kozep:1});}else (RAJZ[n]||RAJZ.VELTRA)(g,W,H,b,f);
    const q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,"rgba(255,255,255,.12)");q.addColorStop(1,"rgba(0,0,0,.22)");g.fillStyle=q;g.fillRect(0,0,W,H);g.restore();}
  g.fillStyle="rgba(40,34,26,.25)";for(let k=0;k<60;k++)g.fillRect(r()*w,i*H+H*(.72+r()*.28),20+r()*90,2);});}
/* ---- rácshálók ---- */
function epito(){const P=[],N=[],C=[],I=[],U=[];const q=new THREE.Vector3(),n=new THREE.Vector3();
  const lap=(m,p,no,c,uv)=>{const b=P.length/3;for(let i=0;i<4;i++){q.set(...p[i]).applyMatrix4(m);P.push(q.x,q.y,q.z);n.set(...no).transformDirection(m);N.push(n.x,n.y,n.z);C.push(c[0],c[1],c[2]);U.push(...(uv?uv[i]:[0,0]));}I.push(b,b+1,b+2,b,b+2,b+3);};
  /* két pont közti rúd, a×b keresztmetszet; tetők nélkül */
  const A=new THREE.Vector3(),B=new THREE.Vector3(),X=new THREE.Vector3(),Y=new THREE.Vector3(),Z=new THREE.Vector3();
  const rud=(m,a,b,s,t,c)=>{A.set(...a);B.set(...b);Z.subVectors(B,A).normalize();X.set(Math.abs(Z.x)>.9?0:1,0,0);if(Math.abs(Z.x)>.9)X.set(0,1,0);Y.crossVectors(Z,X).normalize();X.crossVectors(Y,Z);const e=(p,i,j)=>[p.x+X.x*s*i+Y.x*t*j,p.y+X.y*s*i+Y.y*t*j,p.z+X.z*s*i+Y.z*t*j];
    for(const[i0,j0,i1,j1]of[[-.5,-.5,.5,-.5],[.5,-.5,.5,.5],[.5,.5,-.5,.5],[-.5,.5,-.5,-.5]]){const nx=(i0+i1),ny=(j0+j1);lap(m,[e(A,i0,j0),e(A,i1,j1),e(B,i1,j1),e(B,i0,j0)],[X.x*nx+Y.x*ny,X.y*nx+Y.y*ny,X.z*nx+Y.z*ny],c);}};
  const doboz=(m,x,y,z,a,b,d,c)=>{const p=(i,j,k)=>[x+a*i/2,y+b*j/2,z+d*k/2];for(const[no,l]of[[[0,0,1],[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]],[[0,0,-1],[[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]]],[[1,0,0],[[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]]],[[-1,0,0],[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]]],[[0,1,0],[[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]]]])lap(m,l.map(v=>p(...v)),no,c);};
  return{lap,rud,doboz,kesz(){const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(P,3));g.setAttribute("normal",new THREE.Float32BufferAttribute(N,3));g.setAttribute("color",new THREE.Float32BufferAttribute(C,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeBoundingSphere();return g;}};}
const ACEL=[.42,.45,.47],SOTET=[.13,.14,.16],LEMEZ=[.30,.32,.34],BETON=[.50,.49,.46],LAMPA=[.75,.76,.74];
/* Az összes tábla állványa. lista: {x,y,z,yaw,w,h,gy}: y a tábla közepe, gy az út magassága */
export function plakatAllvany(lista){const E=epito(),m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();
  for(const p of lista){m.compose(new THREE.Vector3(p.x,p.y,p.z),q.setFromEuler(e.set(0,p.yaw,0)),new THREE.Vector3(1,1,1));const W=p.w/2,H=p.h/2,f=p.gy-p.y,n=Math.max(4,Math.round(p.w/3.1));
    E.doboz(m,0,0,-.05,p.w,p.h,.05,LEMEZ);for(const s of[-1,1]){E.doboz(m,0,s*(H+.045),-.01,p.w+.18,.09,.13,ACEL);E.doboz(m,s*(W+.045),0,-.01,.09,p.h,.13,ACEL);}
    for(const y of[-H*.62,0,H*.62])E.rud(m,[-W,y,-.13],[W,y,-.13],.09,.09,ACEL);
    for(let i=0;i<n;i++){const x=-W+p.w*(i+.5)/n;E.rud(m,[x,f-1.4,-.27],[x,H+.1,-.27],.12,.18,ACEL);E.rud(m,[x,f-.5,-2.0],[x,H*.45,-.36],.09,.09,ACEL);E.rud(m,[x,f+.2,-1.72],[x,f+.2,-.36],.07,.07,ACEL);E.doboz(m,x,f-.35,-1.95,.62,.9,.62,BETON);E.doboz(m,x,f-.35,-.27,.5,.8,.5,BETON);}
    const l=Math.round(p.w/4.2);for(let i=0;i<l;i++){const x=-W+p.w*(i+.5)/l;E.rud(m,[x,H+.05,-.1],[x,H+.42,.95],.05,.05,SOTET);E.doboz(m,x,H+.40,1.02,.52,.12,.24,LAMPA);}}
  return E.kesz();}
/* Féktávjelzők: 150, 100, 50 egyetlen hálóban. lista: {m: hely és irány (Matrix4), k: 0..2} */
export function fektavRajz(g,w,h){["150","100","50"].forEach((t,i)=>{const W=w/3,x=i*W;g.fillStyle="#f3f4f2";g.fillRect(x,0,W,h);g.fillStyle="#d0141e";g.fillRect(x,h*.80,W,h*.20);g.fillStyle="#f3f4f2";for(let k=0;k<3-i;k++)ut(g,[[x+W*(.16+k*.25),h],[x+W*(.28+k*.25),h*.8],[x+W*(.42+k*.25),h*.8],[x+W*(.30+k*.25),h]]);
    g.fillStyle="#101215";ir(g,t,x+W/2,h*.42,h*.40,{ny:t.length>2?.86:1.05,t:.02,max:W*.84,kozep:1});g.strokeStyle="#15171a";g.lineWidth=h*.02;g.strokeRect(x+h*.02,h*.02,W-h*.04,h*.96);const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,"rgba(255,255,255,0)");q.addColorStop(1,"rgba(40,34,26,.22)");g.fillStyle=q;g.fillRect(x,0,W,h);});}
export function fektavForma(lista){const E=epito(),T=epito();for(const{m,k}of lista){T.lap(m,[[-.62,-.72,.03],[.62,-.72,.03],[.62,.72,.03],[-.62,.72,.03]],[0,0,1],[1,1,1],[[k/3,0],[(k+1)/3,0],[(k+1)/3,1],[k/3,1]]);
    E.doboz(m,0,0,0,1.28,1.48,.05,SOTET);for(const s of[-.42,.42])E.rud(m,[s,-2.4,-.06],[s,.6,-.06],.07,.07,ACEL);}
  return[T.kesz(),E.kesz()];}
