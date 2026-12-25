/* A versenypályák vonalának mérőkapuja. Minden pályának, ami valódi versenypálya nevét viseli (tracks/tracks.json), mért vonala kell legyen:
   a forrástól legfeljebb 5 m-re, a hivatalos hossztól legfeljebb 0,5%-ra, jó menetiránnyal és jó rajthellyel. Hiba esetén a kilépési kód 1.
   Használat: node scripts/ellenor/palyavonal.mjs [--forras <f1-circuits mappa>] [pálya ...]
   Forrás nélkül az F1-pályáknak csak a hossza és a megléte ellenőrizhető; ezt a kiírás külön jelzi, és nem számít sikeres vonalmérésnek. */
import {readFileSync,existsSync} from "node:fs";
import {VALOS} from "../../lib/valos-adat.js";
const G=new URL("../../",import.meta.url),olv=f=>readFileSync(new URL(f,G),"utf8"),a=process.argv.slice(2),fi=a.indexOf("--forras"),FORRAS=fi<0?null:a.splice(fi,2)[1];
const TAV=5,HOSSZ=.005,RAJT=25,OSM=JSON.parse(olv("scripts/props/valos_osm.json")),PY=olv("scripts/props/valos_palyak.py");
/* a forrásfájlok neve és az áttett rajthelyek ugyanonnan jönnek, ahonnan a pályák készülnek */
const FAJL=Object.fromEntries([...PY.matchAll(/'([a-z0-9-]+)':\('([a-z]{2}-\d{4}|osm)'/g)].map(m=>[m[1],m[2]])),ATTETT=new Set([...(PY.match(/^RAJT=\{(.*)\}/m)||["",""])[1].matchAll(/'([a-z0-9-]+)':/g)].map(m=>m[1]));
const h=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
function vetit(c){const la=c.reduce((s,p)=>s+p[1],0)/c.length,lo=c[0][0],r=Math.PI/180,s=Math.sin(la*r),k=1-.00669438*s*s,kx=r*6378137/Math.sqrt(k)*Math.cos(la*r),ky=r*6378137*(1-.00669438)/k**1.5;return c.map(p=>[(p[0]-lo)*kx,-(p[1]-la)*ky]);}
/* méterenkénti pontok; ivesen: a ritka töréspontok között ív fut, ahogy a pálya készítésekor is */
function suru(p,ivesen){if(h(p[0],p.at(-1))<.5)p=p.slice(0,-1);const n=p.length,o=[];for(let i=0;i<n;i++){const[A,B,C,D]=[-1,0,1,2].map(k=>p[(i+k+n)%n]),m=Math.max(1,Math.round(h(B,C))),t=[0];for(const[u,v]of[[A,B],[B,C],[C,D]])t.push(t.at(-1)+Math.sqrt(Math.max(h(u,v),1e-6)));
  for(let j=0;j<m;j++){const f=j/m;if(!ivesen){o.push([0,1].map(k=>B[k]+(C[k]-B[k])*f));continue;}const x=t[1]+(t[2]-t[1])*f,l=(u,v,a,b)=>u.map((q,k)=>(q*(b-x)+v[k]*(x-a))/(b-a)),a1=l(A,B,t[0],t[1]),a2=l(B,C,t[1],t[2]),a3=l(C,D,t[2],t[3]);o.push(l(l(a1,a2,t[0],t[2]),l(a2,a3,t[1],t[3]),t[1],t[2]));}}return o;}
function racs(q){const m=new Map(),k=(x,z)=>x*1e5+z;q.forEach((p,i)=>{const c=k(Math.floor(p[0]/40),Math.floor(p[1]/40));(m.get(c)||m.set(c,[]).get(c)).push(i);});
  return p=>{const x=Math.floor(p[0]/40),z=Math.floor(p[1]/40);for(let r=1;r<40;r+=r<4?1:6){let jo=-1,d=1e9;for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)for(const v of m.get(k(x+i,z+j))||[]){const e=h(p,q[v]);if(e<d){d=e;jo=v;}}if(d<=r*40)return[d,jo];}return[1e4,0];};}
function meres(id,V){
  const f=new Float32Array(Uint8Array.from(atob(V.p),c=>c.charCodeAt(0)).buffer),P=[];for(let i=0;i<f.length;i+=3)P.push([f[i],f[i+2]]);
  const fn=FAJL[id];let F=null;if(fn==="osm")F=suru(vetit(OSM[id]),false);else if(fn&&FORRAS){const u=FORRAS+"/circuits/"+fn+".geojson";if(existsSync(u))F=suru(vetit(JSON.parse(readFileSync(u,"utf8")).features[0].geometry.coordinates),true);}
  const J=suru(P,true),L=J.reduce((s,p,i)=>s+h(p,J[(i+1)%J.length]),0);if(!F)return{L};
  /* csak eltolás: elforgatás és nyújtás nem rejtheti el a hibát */
  const koz=q=>[0,1].map(k=>q.reduce((s,p)=>s+p[k],0)/q.length),cj=koz(J),cf=koz(F);let d=[cf[0]-cj[0],cf[1]-cj[1]];const kf=racs(F);
  for(let n=0;n<25;n++){const s=[0,0];let c=0;for(let i=0;i<J.length;i+=7){const p=[J[i][0]+d[0],J[i][1]+d[1]],[,v]=kf(p);s[0]+=F[v][0]-p[0];s[1]+=F[v][1]-p[1];c++;}d=[d[0]+s[0]/c,d[1]+s[1]/c];if(Math.hypot(...s)/c<.01)break;}
  const T=J.map(p=>[p[0]+d[0],p[1]+d[1]]),kt=racs(T),e=T.map(kf),n=F.length;let elore=0;for(let i=0;i<e.length;i+=10){const q=(e[(i+10)%e.length][1]-e[i][1]+n*1.5)%n-n/2;elore+=Math.sign(q);}
  const r=e[0][1];return{L,max:Math.max(...e.map(q=>q[0]),...F.map(p=>kt(p)[0])),atlag:e.reduce((s,q)=>s+q[0],0)/e.length,irany:elore>0,rajt:Math.min(r,n-r)};}
const T=JSON.parse(olv("tracks/tracks.json")).tracks.filter(t=>!a.length||a.includes(t.id));let hibas=0,vakon=0;
for(const t of T){const V=VALOS[t.id],b=[];let s="",vak=false;
  if(!V)b.push("nincs mért vonala, a játékbeli vonal közelítés");
  else{const m=meres(t.id,V),dl=m.L/(t.length_km*1000)-1;s=`${(m.L/1000).toFixed(3)} km (${dl>=0?"+":""}${(dl*100).toFixed(2)}%)`;if(Math.abs(dl)>HOSSZ)b.push("a hossza eltér");
    if(m.max===undefined){vak=true;s+=", a vonal nincs mérve (nincs forrás)";}
    else{s+=`, eltérés átlag ${m.atlag.toFixed(1)} m, legfeljebb ${m.max.toFixed(1)} m, rajt ${m.rajt} m`;if(m.max>TAV)b.push("letér a valódi vonalról");if(!m.irany)b.push("fordított menetirány");if(m.rajt>RAJT&&!ATTETT.has(t.id))b.push("máshol van a rajt");}}
  if(b.length)hibas++;else if(vak)vakon++;console.log((b.length?"HIBA ":vak?"?    ":"jó   ")+t.id.padEnd(16)+s+(b.length?(s?" — ":"")+b.join(", "):""));}
console.log(`\n${T.length} pálya: ${T.length-hibas-vakon} igazoltan jó, ${hibas} hibás`+(vakon?`, ${vakon} pályának csak a hossza jó, a vonala forrás híján nincs mérve (--forras)`:""));process.exit(hibas?1:0);
