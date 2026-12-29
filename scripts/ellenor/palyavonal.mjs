/* A versenypályák vonalának mérőkapuja. Minden pályának, ami valódi versenypálya nevét viseli (tracks/tracks.json), mért vonala kell legyen; a mért, nyers vonal
   mind a 27 pályához a scripts/props/valos_vonal.json fájlban van. A játék vonala (lib/valos-adat.js) oda-vissza mérve legfeljebb 4 m-re, átlagban fél méteren belül
   lehet tőle, a hossza 0,6%-on belül egyezik a hivatalossal, a menetiránya és a rajtja is ugyanaz. Hiba esetén a kilépési kód 1.
   Használat: node scripts/ellenor/palyavonal.mjs [pálya ...]   A kezdőoldal rajzait a node scripts/kezdolap_palyak.mjs --ellenor nézi. */
import {readFileSync} from "node:fs";
import {VALOS} from "../../lib/valos-adat.js";
const G=new URL("../../",import.meta.url),olv=f=>JSON.parse(readFileSync(new URL(f,G),"utf8")),a=process.argv.slice(2),M=olv("scripts/props/valos_vonal.json");
const HATAR={max:4,atlag:.5,hossz:.6,rajt:12}; /* méter, méter, százalék, méter */
const fok=la=>{const r=Math.PI/180,s=Math.sin(la*r),k=1-.00669438*s*s;return[r*6378137/Math.sqrt(k)*Math.cos(la*r),r*6378137*(1-.00669438)/k**1.5];};
/* a P pontjainak távolsága a zárt Q töröttvonaltól, és a legközelebbi hely sorszáma */
function tav(P,Q){const n=Q.length,H=new Map(),k=(x,z)=>x*1e5+z,C=60;for(let i=0;i<n;i++){const p=Q[i],q=Q[(i+1)%n],m=Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/25)||1,l=new Set();for(let j=0;j<=m;j++)l.add(k(Math.floor((p[0]+(q[0]-p[0])*j/m)/C),Math.floor((p[1]+(q[1]-p[1])*j/m)/C)));for(const c of l)(H.get(c)||H.set(c,[]).get(c)).push(i);}
  return P.map(([x,z])=>{let b=1e18,s=0;const u=Math.floor(x/C),v=Math.floor(z/C);for(let r=1;r<60&&b===1e18;r+=r<4?1:8)for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)for(const e of H.get(k(u+i,v+j))||[]){const p=Q[e],q=Q[(e+1)%n],dx=q[0]-p[0],dz=q[1]-p[1],t=Math.max(0,Math.min(1,((x-p[0])*dx+(z-p[1])*dz)/(dx*dx+dz*dz||1e-9))),d=(p[0]+dx*t-x)**2+(p[1]+dz*t-z)**2;if(d<b){b=d;s=e+t;}}return[Math.sqrt(b),s];});}
const T=olv("tracks/tracks.json").tracks.filter(t=>!a.length||a.includes(t.id));let hibas=0;
for(const t of T){const V=VALOS[t.id],F=M[t.id],b=[];let s="";
  if(!V||!F)b.push("nincs mért vonala, a játékbeli vonal közelítés");
  else{const f=new Float32Array(Uint8Array.from(atob(V.p),c=>c.charCodeAt(0)).buffer),P=[];for(let i=0;i<f.length;i+=3)P.push([f[i],f[i+2]]);
    const[la,lo]=F.kozep,[mx,my]=fok(la),Q=F.p.map(p=>[(p[0]-lo)*mx,-(p[1]-la)*my]),e=tav(P,Q),v=tav(Q,P),n=Q.length,atlag=e.reduce((q,x)=>q+x[0],0)/e.length,ki=Math.max(...e.map(x=>x[0]),...v.map(x=>x[0]));
    let elore=0;e.forEach((x,i)=>{const d=((e[(i+1)%e.length][1]-x[1])%n+n*1.5)%n-n/2;elore+=Math.sign(d);});const dl=(V.L/F.hossz-1)*100,rajt=Math.hypot(P[0][0]-Q[0][0],P[0][1]-Q[0][1]);
    s=`${(V.L/1000).toFixed(3)} km (${dl>=0?"+":""}${dl.toFixed(2)}%), eltérés átlag ${(atlag*100).toFixed(0)} cm, legfeljebb ${ki.toFixed(1)} m, rajt ${rajt.toFixed(1)} m`;
    if(ki>HATAR.max||atlag>HATAR.atlag)b.push("letér a valódi vonalról");if(Math.abs(dl)>HATAR.hossz)b.push("a hossza eltér");if(elore<e.length*.8)b.push("fordított menetirány");if(rajt>HATAR.rajt)b.push("máshol van a rajt");}
  if(b.length)hibas++;console.log((b.length?"HIBA ":"jó   ")+t.id.padEnd(16)+s+(b.length?(s?" — ":"")+b.join(", "):""));}
/* Garda-tó: a valódi út (Limone, Gardesana, Strada della Forra, Pieve, Vesio, Voltino) körben, és ugyanannak az eleje szakaszversenyként. Mért vonal: scripts/props/garda_vonal.json */
const GP=await import("../../lib/garda-palya.js"),GV=olv("scripts/props/garda_vonal.json"),GT=[GP.GARDA,GP.GARDA_ROVID].filter(t=>!a.length||a.includes(t.id));
for(const t of GT){const[lo,la]=GV.kezdo,[mx,my]=fok(la),Q=GV.p.map(p=>[(p[0]-lo)*mx,-(p[1]-la)*my]),P=t.pontok.map(p=>[p[0],p[2]]),e=tav(P,Q),n=Q.length,b=[];
  /* a szakasz csak a kör egy része: ott a mért vonalnak csak a két vége közé eső pontjait nézzük */
  const tol=t.nyilt?e[0][1]:0,ig=t.nyilt?e[e.length-1][1]:n,R=t.nyilt?(tol<ig?Q.slice(tol+1,ig):[...Q.slice(tol+1),...Q.slice(0,ig)]):Q,v=tav(R,P),h=(L,z)=>{let s=0;for(let i=z?0:1;i<L.length;i++){const p=L[(i||L.length)-1];s+=Math.hypot(L[i][0]-p[0],L[i][1]-p[1]);}return s;};
  const atlag=e.reduce((q,x)=>q+x[0],0)/e.length,ki=Math.max(...e.map(x=>x[0]),...v.map(x=>x[0]));let elore=0;e.forEach((x,i)=>{if(i+1<e.length)elore+=Math.sign(((e[i+1][1]-x[1])%n+n*1.5)%n-n/2);});const Lj=h(P,!t.nyilt),dl=(Lj/h(R,!t.nyilt)-1)*100;
  const s=`${(Lj/1000).toFixed(3)} km (${dl>=0?"+":""}${dl.toFixed(2)}%), eltérés átlag ${(atlag*100).toFixed(0)} cm, legfeljebb ${ki.toFixed(1)} m`;
  if(ki>HATAR.max||atlag>HATAR.atlag)b.push("letér a valódi vonalról");if(Math.abs(dl)>HATAR.hossz)b.push("a hossza eltér");if(elore<e.length*.6)b.push("fordított menetirány");
  if(b.length)hibas++;T.push(t);console.log((b.length?"HIBA ":"jó   ")+t.id.padEnd(16)+s+(b.length?" — "+b.join(", "):""));}
console.log(`\n${T.length} pálya: ${T.length-hibas} jó, ${hibas} hibás`);process.exit(hibas?1:0);
