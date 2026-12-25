/* Kiadás összeállítása a public/ könyvtárba. A címtár: "/" = kezdőlap (kezdolap/index.html), "/jatek" = a játék (index.html).
   A kiszolgálón:  KIADAS_COMMIT=<sha> KIADAS_DARABOK=<…/assets/chunks/> node kiadas.mjs   – a fájlokat a GitHubról veszi, minden ellenőrző összeget megnéz
   Helyben:        node scripts/kiadas.mjs --helyi <kimeneti könyvtár>                      – a munkapéldányból, a torony darabjai nélkül
   A hozzá tartozó vercel.json: {"framework":null,"installCommand":"","buildCommand":"…","outputDirectory":"public","cleanUrls":true,"headers":[…]} */
import {createHash as H} from "node:crypto";import {mkdirSync,writeFileSync,readFileSync} from "node:fs";import {dirname,join} from "node:path";import {execFileSync} from "node:child_process";
const hi=process.argv.indexOf("--helyi"),helyi=hi>0,CEL=helyi?process.argv[hi+1]:"public",C=process.env.KIADAS_COMMIT,DARAB=process.env.KIADAS_DARABOK;
const kell=p=>/^(index\.html|sw\.js|manifest\.webmanifest)$/.test(p)||/^(lib|kezdolap|assets\/audio|assets\/tex|assets\/props|assets\/team)\//.test(p);
const h=(a,b)=>H(a).update(b).digest("hex"),egyezik=(n,a,b)=>{if(a!==b)throw Error("Hibás ellenőrző összeg: "+n);};
async function get(u){for(let i=0;;i++){const r=await fetch(u);if(r.ok)return Buffer.from(await r.arrayBuffer());if(i>3)throw Error(u+" "+r.status);await new Promise(z=>setTimeout(z,1500));}}
function ki(p,b){p=join(CEL,p);mkdirSync(dirname(p),{recursive:true});writeFileSync(p,b);}
/* a tárolóbeli hely és a webcím csak ennél a háromnál tér el */
const hova=p=>p==="index.html"?["jatek.html"]:p==="kezdolap/index.html"?["index.html"]:p==="assets/team/rossa.ico"?[p,"favicon.ico"]:[p];
let l;
if(helyi)l=execFileSync("git",["ls-files","-co","--exclude-standard"],{encoding:"utf8",maxBuffer:1<<26}).split("\n").filter(kell).map(path=>({path}));
else{if(!/^[0-9a-f]{40}$/.test(C||"")||!DARAB)throw Error("KIADAS_COMMIT és KIADAS_DARABOK kell");
  const t=JSON.parse(await get("https://api.github.com/repos/HenrikFaul/Apex/git/trees/"+C+"?recursive=1"));if(t.truncated)throw Error("Csonka fájllista");l=t.tree.filter(f=>f.type==="blob"&&kell(f.path));}
for(const n of["index.html","kezdolap/index.html","sw.js"])if(!l.some(f=>f.path===n))throw Error("Hiányzik: "+n);
for(const f of l){const b=helyi?readFileSync(f.path):await get("https://raw.githubusercontent.com/HenrikFaul/Apex/"+C+"/"+f.path);if(!helyi)egyezik(f.path,h("sha1",Buffer.concat([Buffer.from("blob "+b.length+"\0"),b])),f.sha);for(const p of hova(f.path))ki(p,b);}
if(helyi)console.log("KÉSZ",l.length,"fájl ->",CEL);
else{ /* az autók jegyzéke és a HENRISLABS-torony darabjai nincsenek a tárolóban: az előző kiadásból jönnek, ellenőrzött összeggel */
  const M={"manifest.json":"fe33012e3f7051eb9335e9b8c374d71bab022dba","manifest-0.json":"0539d2123ef761ea8d5ee754cbead43bd1c498c6","manifest-1.json":"144810e2b6de95c61ece74e1717feadc208a6128","manifest-2.json":"f8e620994996a818b81d42214ac286c6eb7485fe","manifest-3.json":"2281e5f842365485b6082241c058b665ae3bd6c8"},m={};
  for(const n in M){const b=await get(DARAB+n);egyezik(n,h("sha1",b),M[n]);ki("assets/chunks/"+n,b);Object.assign(m,JSON.parse(b).models);}
  let k=0;for(const n in m){const q=m[n];if(!q.chunks[0].startsWith("zzhenris/"))continue;const r=[];for(const c of q.chunks){const b=await get(DARAB+c);ki("assets/chunks/"+c,b);r.push(b);k++;}
    const o=Buffer.concat(r);if(o.length!==q.size)throw Error("Méret: "+n);if(q.sha256)egyezik(n,h("sha256",o),q.sha256);}
  if(k!==69)throw Error("Toronydarabok: "+k);console.log("KÉSZ",l.length,"fájl",Object.keys(m).length,"modell",k,"darab");}
