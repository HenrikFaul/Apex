/* A lib/marka.js nevét átvezeti a böngésző által a program előtt olvasott fájlokba. Használat: node scripts/marka.mjs [--csak-ellenorzes] */
import {readFileSync as be,writeFileSync as ki} from "node:fs";
const gy=new URL("../",import.meta.url),{MARKA,markaCim,markaLogo}=await import("data:text/javascript;base64,"+be(new URL("lib/marka.js",gy)).toString("base64"));
const h=s=>s.replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;"),url="https://"+MARKA.web+"/",csak=process.argv.includes("--csak-ellenorzes");let elter=0;
function csere(f,l){const u=new URL(f,gy),regi=be(u,"utf8");let s=regi;for(const [mi,uj] of l){if(!mi.test(s))throw new Error(f+": nincs meg "+mi);mi.lastIndex=0;s=s.replace(mi,(_,a,b="")=>a+uj+b);}
  if(s===regi)return console.log("rendben: "+f);elter++;if(csak)console.log("ELTÉR: "+f);else{ki(u,s);console.log("frissítve: "+f);}}
const meta=n=>new RegExp(`(<meta (?:name|property)="${n}" content=")[^"]*(")`);
csere("index.html",[[/(<title>)[^<]*(<\/title>)/,h(markaCim())],[meta("description"),h(MARKA.leiras)],[/(<link rel="canonical" href=")[^"]*(")/,url],[meta("og:site_name"),h(MARKA.ceg)],[meta("og:title"),h(markaCim())],
  [meta("og:description"),h(MARKA.leiras)],[meta("og:url"),url],[meta("og:image"),url+"assets/team/ikon-512.png"],[meta("apple-mobile-web-app-title"),h(MARKA.nev)],[/(<span data-marka="logo">).*?(<\/span>)/g,markaLogo()],[/(<span data-marka="alcim">).*?(<\/span>)/g,h(MARKA.alcim)]]);
csere("manifest.webmanifest",[[/("name": ")[^"]*(")/,markaCim()],[/("short_name": ")[^"]*(")/,MARKA.nev],[/("description": ")[^"]*(")/,MARKA.leiras]]);
csere("README.md",[[/^(# ).*()$/m,markaCim()],[/(\*\*Élő játék:\*\* ).*()/,url]]);
if(csak&&elter)process.exit(1);
