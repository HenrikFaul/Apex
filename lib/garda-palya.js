/* CIRCUITO DEL GARDA — Gran Premio della Forra. A valódi út, méterről méterre (lib/garda-adat.js, térképi mérésből): Limone, Gardesana (SS45bis) az alagutakkal, Strada della Forra, Pieve, Vesio, Voltino, Limone.
   x kelet, z dél, y a tó szintje fölött, méterben. A vonal nem igazítható a díszlethez: a díszlet igazodik hozzá (AGENTS.md).
   A rövid változat (Lakeside Sprint) ugyanennek az útnak az eleje, célba érkezéssel Pievében: szakaszverseny, mert a valóságban nincs rövidebb kör a tóparton. */
import {MARKA} from "./marka.js";
import {UT,KEZD,ALAGUT,HID,HOSSZ} from "./garda-adat.js";
const K="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_";
export const PONTOK=(()=>{const J={};for(let i=0;i<64;i++)J[K[i]]=i;const v=KEZD.slice(),o=[[v[0]/100,v[2]/100,v[1]/100]];for(let i=0;i<UT.length;i+=6){for(let k=0;k<3;k++)v[k]+=J[UT[i+2*k]]*64+J[UT[i+2*k+1]]-2048;o.push([v[0]/100,v[2]/100,v[1]/100]);}return o;})();
/* Szektorhatárok a rajttól mért méterben a körön. reamol: a tóparti sziklafal eleje; forra: a Strada della Forra elágazása; porto: a szurdok szája Porto di Tremosine fölött; fv: a szurdok vége; part: Limone széle; cel: a záróegyenes */
const LEP=HOSSZ/PONTOK.length,UTH=(()=>{const o=[0],p=PONTOK;for(let i=1;i<=p.length;i++){const a=p[i-1],b=p[i%p.length];o.push(o[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]));}return o;})();
/* az adatfájl vízszintesen mért métere → az úton mért méter (az emelkedők miatt valamivel hosszabb) */
const uton=s=>{const f=Math.max(0,Math.min(s/LEP,PONTOK.length-.001)),i=f|0;return UTH[i]+(UTH[i+1]-UTH[i])*(f-i);};
const KOR={reamol:520,forra:4655,porto:6830,fv:8720,pieve:9700,vesio:13750,voltino:15850,part:19420,cel:20380};for(const k in KOR)KOR[k]=Math.round(uton(KOR[k]));Object.assign(KOR,{hossz:UTH[PONTOK.length],rajt:0,tol:0,nyilt:0});
/* a kiválasztott változat mért helyei: a listák helyben cserélődnek (gardaValaszt) */
export const SZ={},SZEKTOR=[],ALAG=[],HIDAK=[];
export function gardaValaszt(def){const t=def.sz.tol,ide=(l,c)=>{l.length=0;for(const q of c){const a=uton(q[0])+t,b=uton(q[1])+t;if(a>40&&b<def.sz.hossz-20)l.push([a,b]);}};Object.assign(SZ,def.sz);for(const k of["vesio","voltino","part"])SZ[k]=Math.min(SZ[k],SZ.hossz);ide(ALAG,ALAGUT);ide(HIDAK,HID);SZEKTOR.length=0;SZEKTOR.push(...def.szektorok);}
/* előjeles távolság a rajtvonaltól: a rajt előtt negatív */
export const rajtTav=s=>SZ.nyilt?s-SZ.rajt:s>SZ.hossz/2?s-SZ.hossz:s;
const terkep=p=>{const n=120,l=Array.from({length:n},(_,i)=>p[Math.round(i*(p.length-1)/(n-1))]),x=l.map(q=>q[0]),z=l.map(q=>q[2]),a=(Math.min(...x)+Math.max(...x))/2,b=(Math.min(...z)+Math.max(...z))/2,m=Math.max(Math.max(...x)-Math.min(...x),Math.max(...z)-Math.min(...z))*1.08;return l.map(q=>({x:+((q[0]-a)/m+.5).toFixed(3),y:+((q[2]-b)/m+.5).toFixed(3)}));};
const NEV=[["Limone — rajt a tó fölött",0],["Gardesana — sziklafal és alagutak","reamol"],["Strada della Forra","forra"],["Porto di Tremosine — a szurdok","porto"],["Pieve — Terrazza del Brivido","pieve"],["Vesio — a fennsík","vesio"],["Voltino — le Limonéba","voltino"]],szek=sz=>NEV.map(([n,s])=>[n,s?sz[s]:0]).filter(q=>q[1]<(sz.nyilt?sz.cel:sz.hossz));
export const GARDA={id:"garda",name:"Circuito del Garda — Gran Premio della Forra",country:"Olaszország",city:"Limone sul Garda",length_km:20.8,corners:118,type:"országút",
  environment:"tópart, szurdok, hegyi út",time_of_day:"aranyóra",priority:1,series:`${MARKA.nev} Garda`,landmarks:["Strada della Forra","Terrazza del Brivido","citromkertek","Monte Baldo"],track_width_m:9,elevation:"meredek",
  garda:true,mintak:5600,pontok:PONTOK,sz:KOR,szektorok:szek(KOR),control_points:terkep([...PONTOK,PONTOK[0]])};
/* szakaszverseny: 300 m felvezetés a rajt előtt, cél Pieve főutcáján, 330 m kifutó */
const E0=60,CEL=10190,SPR=[...PONTOK.slice(-E0),...PONTOK.slice(0,Math.round((CEL+330)/LEP))],T=UTH[PONTOK.length]-UTH[PONTOK.length-E0],SK={};for(const k in KOR)SK[k]=Math.round(KOR[k]+T);
Object.assign(SK,{rajt:T,tol:T,nyilt:1,cel:Math.round(uton(CEL)+T),hossz:T+UTH[SPR.length-E0-1]});
export const GARDA_ROVID={...GARDA,id:"garda-rovid",name:"Circuito del Garda — Lakeside Sprint",length_km:10.2,corners:46,priority:2,environment:"tópart, alagutak, szurdok",landmarks:["Limone","Gardesana","Strada della Forra","Pieve"],
  nyilt:true,rajt:T,cel:SK.cel,mintak:2918,pontok:SPR,sz:SK,szektorok:szek(SK),control_points:terkep(SPR)};
gardaValaszt(GARDA);
