/* A telepíthető változat és a gyors újraindulás.
   A lap (/, /jatek) mindig a hálózatról jön, ezért új kiadásnál magától az új játék indul. A lap megnevezi a kiadás fájllistáját
   (k/lista-<összeg>.json: útvonal -> ellenőrző összeg). Ami a készüléken már megvan, és az összege egyezik a listával, az hálózat nélkül,
   azonnal onnan jön; ami változott vagy hiányzik, azt letöltjük. Így régi és új fájl sosem keveredik.
   A nagy fájlokból (autók, pályaképek, zene) legfeljebb KERET bájt marad a készüléken, a legutóbb használtak; az induláshoz kellő kis fájlok esnek ki utoljára. */
const VAZ="jatek-vaz",NAGY="jatek-nagy",KERET=90e6;
const VAZLISTA=["manifest.webmanifest","assets/team/ikon-192.png"],JATEK="jatek"; // "/" a kezdőlap, "/jatek" a játék
const vaz=p=>/^\/(index\.html|jatek|manifest\.webmanifest)?$|^\/(lib|k)\/|^\/assets\/team\/(ikon|nyito|rossa-logo)/.test(p);
let sor=Promise.resolve();const friss=new Set();
let lista=null,listaNev="",listaVar=null; // listaVar: amíg a most megnyitott lap listája megérkezik
const listaja=t=>(/k\/lista-[0-9a-f]+\.json/.exec(t)||[""])[0];
async function listaBe(nev,lap){
  if(!nev){lista=null;listaNev="";return;}
  if(nev===listaNev&&lista)return;
  const c=await caches.open(VAZ);let r=await c.match("/"+nev);
  if(!r){r=await fetch(nev);if(!r.ok)throw new Error(nev+" "+r.status);await c.put("/"+nev,r.clone());}
  lista=await r.json();listaNev=nev;await c.put("/kiadas",new Response(nev));
  for(const k of await c.keys()){const p=new URL(k.url).pathname.slice(1);if(/^k\//.test(p)&&p!==nev&&!lista[p])await c.delete(k);} // az előző kiadás kódja és listája
}
/* újraindított háttérfolyamatnál a legutóbb megnyitott lap listája él tovább */
const visszatolt=async()=>{const r=await(await caches.open(VAZ)).match("/kiadas");if(r)await listaBe(await r.text());};
const gond=h=>{console.warn("Gyorstár:",h.message);};
self.addEventListener("install",e=>{e.waitUntil(caches.open(VAZ).then(c=>Promise.all([c.addAll(VAZLISTA),c.add(JATEK).then(async()=>listaBe(listaja(await(await c.match(JATEK)).text()))).catch(gond)])).then(()=>self.skipWaiting()));});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==VAZ&&n!==NAGY&&/^(apex|jatek)-/.test(n)).map(n=>caches.delete(n)))).then(()=>self.clients.claim()));});
const meret=r=>+(r.headers.get("x-meret")||0);
async function ritkit(c){const l=[];let o=0;for(const k of await c.keys()){const m=meret(await c.match(k));o+=m;l.push([k,m]);}
  l.sort((a,b)=>(a[1]<2e6)-(b[1]<2e6)||friss.has(a[0].url)-friss.has(b[0].url));for(const[k,m]of l){if(o<=KERET)break;await c.delete(k);o-=m;}}
async function eltesz(kulcs,r,kis,ossz){const c=await caches.open(kis?VAZ:NAGY),et=r.headers.get("etag");friss.add(kulcs);
  if(!ossz){const regi=await c.match(kulcs);if(regi&&et&&regi.headers.get("etag")===et){await r.body?.cancel();return;}}
  const b=await r.arrayBuffer(),h=new Headers(r.headers);if(!kis&&b.byteLength>KERET/3)return;
  if(ossz){const s=[...new Uint8Array(await crypto.subtle.digest("SHA-1",b))].map(v=>v.toString(16).padStart(2,"0")).join("");if(!s.startsWith(ossz))return;h.set("x-ossz",ossz);} // közben új kiadás ment ki: ez már nem a listánk fájlja
  h.set("x-meret",b.byteLength);h.delete("content-encoding");h.delete("content-length");await c.put(kulcs,new Response(b,{status:200,headers:h}));if(!kis)await(sor=sor.then(()=>ritkit(c)));}
self.addEventListener("fetch",e=>{const q=e.request,u=new URL(q.url);
  if(q.method!=="GET"||u.origin!==location.origin||q.headers.has("range"))return;
  const kulcs=u.origin+(u.pathname==="/index.html"?"/":u.pathname),kis=vaz(u.pathname),lap=q.mode==="navigate";
  if(lap){let kesz;listaVar=new Promise(r=>{kesz=r;});
    e.respondWith((async()=>{
      try{const r=await fetch(q);if(r.status===200&&kis){const m=r.clone(),t=r.clone();e.waitUntil(eltesz(kulcs,m,true).catch(gond));e.waitUntil(t.text().then(s=>listaBe(listaja(s))).catch(h=>{lista=null;listaNev="";gond(h);}).finally(kesz));}else kesz();return r;}
      catch(hiba){const t=await caches.open(VAZ),r=await t.match(kulcs)||await t.match(u.origin+"/jatek");await visszatolt().catch(gond);kesz();if(r)return r;throw hiba;} // net nélkül a kezdőlap helyett a játék jön
    })());return;}
  e.respondWith((async()=>{
    if(listaVar)await listaVar;else if(!lista){listaVar=visszatolt().catch(gond);await listaVar;}
    const c=await caches.open(kis?VAZ:NAGY),ossz=lista&&lista[u.pathname.slice(1)],megvan=ossz?await c.match(kulcs):null;
    if(megvan&&megvan.headers.get("x-ossz")===ossz){friss.add(kulcs);return megvan;}
    try{const r=await fetch(q);if(r.status===200){const m=r.clone();e.waitUntil(eltesz(kulcs,m,kis,ossz).catch(gond));}return r;}
    catch(hiba){const r=megvan||await c.match(kulcs);if(r)return r;throw hiba;}
  })());});
