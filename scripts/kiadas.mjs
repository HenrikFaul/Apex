/* Kiadás összeállítása a public/ könyvtárba. A címtár: "/" = kezdőlap (kezdolap/index.html), "/jatek" = a játék (index.html).
   A kiszolgálón:  KIADAS_COMMIT=<sha> KIADAS_DARABOK=<…/assets/chunks/> node kiadas.mjs   – a fájlokat a GitHubról veszi, minden ellenőrző összeget megnéz
   Helyben:        node scripts/kiadas.mjs --helyi <kimeneti könyvtár>                      – a munkapéldányból, a torony darabjai nélkül
   A hozzá tartozó vercel.json: {"framework":null,"installCommand":"","buildCommand":"…","outputDirectory":"public","cleanUrls":true,"headers":[…]}
   A k/ könyvtár fájljainak neve az ellenőrző összegük, ezért ezekhez a vercel.json ezt adja: {"source":"/k/(.*)","headers":[{"key":"Cache-Control","value":"public, max-age=31536000, immutable"}]} */
import {createHash as H} from "node:crypto";import {mkdirSync,writeFileSync,readFileSync,rmSync,readdirSync,statSync} from "node:fs";import {tmpdir} from "node:os";import {dirname,join} from "node:path";import {execFileSync} from "node:child_process";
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
/* A játék kódja (index.html modulja és a lib/ 60-nál több fájlja) egyetlen, tömörebb fájlba kerül, a nevében az ellenőrző összegével: k/jatek-<összeg>.js.
   Így nem fájlonként kérdezget a böngésző, és második induláskor a gyorstárból, újrafordítás nélkül indul. A változónevek maradnak (a három.js a függvények szövegéből képez kulcsot).
   Az összefűző (esbuild) rögzített változat, ellenőrzött összeggel. A forrás változatlan: helyben a játék továbbra is az index.html-ből fut. */
async function egybe(){
  const V="0.25.12",SRI="uqZMTLr/zR/ed4jIGnwSLkaHmPjOjJvnm6TVVitAa08SLS9Z0VM8wIRx7gWbJB5/J54YuIMInDquWyYvQLZkgw==",ide=join(tmpdir(),"esbuild-"+V),exe=join(ide,"package/bin/esbuild");
  if(process.platform!=="linux"||process.arch!=="x64")throw Error("Az összefűző linux-x64 gépre van rögzítve");
  mkdirSync(ide,{recursive:true});const cs=join(ide,"e.tgz");let b;try{b=readFileSync(cs);}catch(e){if(e.code!=="ENOENT")throw e;b=await get("https://registry.npmjs.org/@esbuild/linux-x64/-/linux-x64-"+V+".tgz");}
  egyezik("esbuild",H("sha512").update(b).digest("base64"),SRI);writeFileSync(cs,b);execFileSync("tar",["-xzf",cs,"-C",ide]);
  const lap=join(CEL,"jatek.html"),t=readFileSync(lap,"utf8"),kezd='<script type="module">\n',i=t.indexOf(kezd),v=t.indexOf("</script>",i);if(i<0||v<0||t.indexOf(kezd,v)>0)throw Error("A játék modulja nem található");
  const be=join(CEL,"_jatek.js"),ki0=join(CEL,"_ki.js");writeFileSync(be,t.slice(i+kezd.length,v)+"\nexport{};"); // az export jelzi, hogy modul: a benne lévő "module.exports" vizsgálatok miatt különben régi, függvénybe zárt alakot kapna
  execFileSync(exe,["_jatek.js","--bundle","--format=esm","--target=es2022","--charset=utf8","--minify-whitespace","--minify-syntax","--legal-comments=eof","--log-level=warning","--log-override:commonjs-variable-in-esm=silent","--alias:three=./lib/three.module.min.js","--alias:three/addons=./lib/addons","--outfile=_ki.js"],{cwd:CEL,stdio:["ignore","inherit","inherit"]});
  const k=readFileSync(ki0);if(k.includes("_jatek.js\"(exports"))throw Error("Az összefűző nem modulként kezelte a játékot");const n="k/jatek-"+h("sha256",k).slice(0,16)+".js";ki(n,k);rmSync(be);rmSync(ki0);
  let u=t.slice(0,i)+'<script type="module" src="'+n+'"></script>'+t.slice(v+9);u=u.replace(/<script type="importmap">.*?<\/script>\n?/,"").replace('<link rel="manifest"','<link rel="modulepreload" href="'+n+'">\n<link rel="manifest"');
  if(u.length>t.length-2e6||!u.includes('modulepreload" href="'+n))throw Error("Az összefűzött lap hibás");writeFileSync(lap,u);
  console.log("Egyben:",n,(k.length/1e6).toFixed(2)+" MB, a lap",(u.length/1e3).toFixed(0)+" kB");
}
/* A kiadás fájllistája az ellenőrző összegekkel: a sw.js ebből tudja, mi maradt változatlan a készüléken. A két lap megnevezi. */
function listaz(){
  const L={},be=d=>{for(const n of readdirSync(join(CEL,d)).sort()){const p=d?d+"/"+n:n;if(statSync(join(CEL,p)).isDirectory())be(p);else if(!/^(index|jatek)\.html$|^sw\.js$|^k\/lista-/.test(p))L[p]=h("sha1",readFileSync(join(CEL,p))).slice(0,12);}};be("");
  const j=JSON.stringify(L),n="k/lista-"+h("sha256",j).slice(0,16)+".json";ki(n,j);
  for(const lap of["jatek.html","index.html"]){const t=readFileSync(join(CEL,lap),"utf8"),u=t.replace("</title>",'</title>\n<meta name="kiadas" content="'+n+'">');if(u===t)throw Error("Nincs cím a lapon: "+lap);writeFileSync(join(CEL,lap),u);}
  console.log("Fájllista:",n,Object.keys(L).length);
}
await egybe();
if(helyi){listaz();console.log("KÉSZ",l.length,"fájl ->",CEL);}
else{ /* az autók jegyzéke és a HENRISLABS-torony darabjai nincsenek a tárolóban: az előző kiadásból jönnek, ellenőrzött összeggel */
  const M={"manifest.json":"fe33012e3f7051eb9335e9b8c374d71bab022dba","manifest-0.json":"0539d2123ef761ea8d5ee754cbead43bd1c498c6","manifest-1.json":"144810e2b6de95c61ece74e1717feadc208a6128","manifest-2.json":"f8e620994996a818b81d42214ac286c6eb7485fe","manifest-3.json":"2281e5f842365485b6082241c058b665ae3bd6c8"},m={};
  for(const n in M){const b=await get(DARAB+n);egyezik(n,h("sha1",b),M[n]);ki("assets/chunks/"+n,b);Object.assign(m,JSON.parse(b).models);}
  let k=0;for(const n in m){const q=m[n];if(!q.chunks[0].startsWith("zzhenris/"))continue;const r=[];for(const c of q.chunks){const b=await get(DARAB+c);ki("assets/chunks/"+c,b);r.push(b);k++;}
    const o=Buffer.concat(r);if(o.length!==q.size)throw Error("Méret: "+n);if(q.sha256)egyezik(n,h("sha256",o),q.sha256);}
  if(k!==69)throw Error("Toronydarabok: "+k);listaz();console.log("KÉSZ",l.length,"fájl",Object.keys(m).length,"modell",k,"darab");}
