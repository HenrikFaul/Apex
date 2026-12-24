/* APEX telepíthető változat. Mindig a hálózat az első, ezért új kiadásnál magától az új játék indul;
   a gyorstár csak net nélkül szolgál ki. A nagy fájlokból (autók, pályaképek, zene) legfeljebb KERET bájt
   marad a készüléken, a legutóbb használtak; az induláshoz kellő kis fájlok esnek ki utoljára. */
const VAZ="apex-vaz",NAGY="apex-nagy",KERET=90e6;
const VAZLISTA=["./","manifest.webmanifest","assets/team/ikon-192.png"];
const vaz=p=>/^\/(index\.html|manifest\.webmanifest)?$|^\/lib\/|^\/assets\/team\/ikon/.test(p);
let sor=Promise.resolve();const friss=new Set();
self.addEventListener("install",e=>{e.waitUntil(caches.open(VAZ).then(c=>c.addAll(VAZLISTA)).then(()=>self.skipWaiting()));});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==VAZ&&n!==NAGY&&n.startsWith("apex-")).map(n=>caches.delete(n)))).then(()=>self.clients.claim()));});
const meret=r=>+(r.headers.get("x-apex-meret")||0);
async function ritkit(c){const l=[];let o=0;for(const k of await c.keys()){const m=meret(await c.match(k));o+=m;l.push([k,m]);}
  l.sort((a,b)=>(a[1]<2e6)-(b[1]<2e6)||friss.has(a[0].url)-friss.has(b[0].url));for(const[k,m]of l){if(o<=KERET)break;await c.delete(k);o-=m;}}
async function eltesz(kulcs,r,kis){const c=await caches.open(kis?VAZ:NAGY),regi=await c.match(kulcs),et=r.headers.get("etag");friss.add(kulcs);
  m=+r.headers.get("content-length")||2e6;
  if((regi&&et&&regi.headers.get("etag")===et)||(!kis&&m>KERET/3)){await r.body?.cancel();return;}
  const h=new Headers(r.headers);h.set("x-apex-meret",m);h.delete("content-encoding");h.delete("content-length");await c.put(kulcs,new Response(r.body,{status:200,headers:h}));if(!kis)await(sor=sor.then(()=>ritkit(c)));}
self.addEventListener("fetch",e=>{const q=e.request,u=new URL(q.url);
  if(q.method!=="GET"||u.origin!==location.origin||q.headers.has("range"))return;
  const kulcs=u.origin+(u.pathname==="/index.html"?"/":u.pathname),kis=vaz(u.pathname);
  e.respondWith((async()=>{
    try{const r=await fetch(q);if(r.status===200){const m=r.clone();e.waitUntil(eltesz(kulcs,m,kis).catch(h=>console.warn("APEX gyorstár:",h.message)));}return r;}
    catch(hiba){const r=await(await caches.open(kis?VAZ:NAGY)).match(kulcs);if(r)return r;throw hiba;}
  })());});
