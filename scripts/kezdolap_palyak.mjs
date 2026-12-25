/* A kezdőoldal körvonalait (kezdolap/palyak.js) a mért pályavonalakból (lib/valos-adat.js) frissíti; a többi pálya sora változatlan marad.
   Használat: node scripts/kezdolap_palyak.mjs [--ellenor]   (--ellenor: nem ír, csak jelzi, ha valamelyik elavult) */
import {readFileSync,writeFileSync} from "node:fs";
import {VALOS} from "../lib/valos-adat.js";
import {PALYAK} from "../kezdolap/palyak.js";
export function korvonal(V){const f=new Float32Array(Uint8Array.from(atob(V.p),c=>c.charCodeAt(0)).buffer),P=[];for(let i=0;i<f.length;i+=3)P.push([f[i],f[i+2]]);
  const n=P.length,[x0,x1,z0,z1]=[Math.min(...P.map(p=>p[0])),Math.max(...P.map(p=>p[0])),Math.min(...P.map(p=>p[1])),Math.max(...P.map(p=>p[1]))],k=360/Math.max(x1-x0,z1-z0),ox=200-(x0+x1)/2*k,oz=200-(z0+z1)/2*k;
  /* a rajzon 6 egységenként egy pont: a legszűkebb kanyar íve is megmarad */
  const m=Math.min(n,Math.round(V.L*k/6)),t=v=>+v.toFixed(1);
  return Array.from({length:m},(_,i)=>P[Math.round(i*n/m)%n]).map(p=>t(p[0]*k+ox)+" "+t(p[1]*k+oz)).join(" ");}
const U=new URL("../kezdolap/palyak.js",import.meta.url);let s=readFileSync(U,"utf8");const uj=[];
for(const p of PALYAK){const V=VALOS[p[0]];if(!V)continue;const k=korvonal(V);if(k===p[5])continue;uj.push(p[0]);s=s.replace(JSON.stringify(p[5]),JSON.stringify(k));}
if(process.argv.includes("--ellenor")){console.log(uj.length?"HIBA elavult körvonal: "+uj.join(", "):"jó   a kezdőoldal körvonalai a mért vonalakból valók");process.exit(uj.length?1:0);}
writeFileSync(U,s);console.log("frissítve:",uj.length?uj.join(", "):"semmi");
