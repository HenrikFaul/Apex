/* A két fizetési szolgáltató (Stripe, Paddle) kezelése egy helyen. Csak szabványos webes hívások vannak benne, ezért a Deno és a Node is futtatja.
   A bankkártya adatait sem a játék, sem ez a szerver nem látja: a fizetés a szolgáltató saját oldalán történik. */
export const TERMEKEK={tamogato:"Támogatói csomag"};
const kod=new TextEncoder();
async function hmac(titok,szoveg){const k=await crypto.subtle.importKey("raw",kod.encode(titok),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  return[...new Uint8Array(await crypto.subtle.sign("HMAC",k,kod.encode(szoveg)))].map(b=>b.toString(16).padStart(2,"0")).join("");}
function egyezik(a,b){if(a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0;}
export class Hiba extends Error{constructor(allapot,uzenet){super(uzenet);this.allapot=allapot;}}

/* Az aláírást a nyers, változatlan szövegen kell ellenőrizni. A régi (ismételt) jelzést is elutasítjuk. */
async function ellenoriz(nyers,fejlec,titok,{valaszto,ido,alairas,kapocs,turelem,most}){
  const reszek=String(fejlec||"").split(valaszto).map(p=>p.trim().split("=")),t=(reszek.find(p=>p[0]===ido)||[])[1],l=reszek.filter(p=>p[0]===alairas&&p[1]).map(p=>p[1]);
  if(!titok)throw new Hiba(500,"nincs_jelzestitok");
  if(!/^\d+$/.test(t||"")||!l.length)throw new Hiba(400,"hianyzo_alairas");
  if(Math.abs(most/1000-+t)>turelem)throw new Hiba(400,"lejart_alairas");
  const varhato=await hmac(titok,t+kapocs+nyers);if(!l.some(a=>egyezik(a,varhato)))throw new Hiba(400,"rossz_alairas");
  return JSON.parse(nyers);}
export const stripeJelzes=(nyers,fejlec,titok,most=Date.now())=>ellenoriz(nyers,fejlec,titok,{valaszto:",",ido:"t",alairas:"v1",kapocs:".",turelem:300,most});
export const paddleJelzes=(nyers,fejlec,titok,most=Date.now())=>ellenoriz(nyers,fejlec,titok,{valaszto:";",ido:"ts",alairas:"h1",kapocs:":",turelem:300,most});

/* Mit kell könyvelni egy jelzésből; null, ha nem ránk tartozik (például részleges visszatérítés vagy függő átutalás). */
const UUID=/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i,uuid=v=>UUID.test(v||"")?v:null;
export function stripeTetel(e){const o=e.data.object;
  if((e.type==="checkout.session.completed"||e.type==="checkout.session.async_payment_succeeded")&&o.payment_status==="paid"&&uuid(o.client_reference_id))
    return{esemeny:e.id,vasarlas:o.client_reference_id,kulso:o.payment_intent||o.id,allapot:"fizetve",osszeg:o.amount_total,penznem:o.currency};
  if(e.type==="charge.refunded"&&o.refunded===true&&o.payment_intent)return{esemeny:e.id,vasarlas:null,kulso:o.payment_intent,allapot:"visszateritve",osszeg:o.amount_refunded,penznem:o.currency};
  return null;}
export function paddleTetel(e){const o=e.data;
  if(e.event_type==="transaction.completed"&&uuid(o.custom_data&&o.custom_data.vasarlas))return{esemeny:e.event_id,vasarlas:o.custom_data.vasarlas,kulso:o.id,allapot:"fizetve",osszeg:Number(o.details.totals.grand_total),penznem:o.currency_code.toLowerCase()};
  if(/^adjustment\.(created|updated)$/.test(e.event_type)&&o.action==="refund"&&o.status==="approved"&&o.type==="full")return{esemeny:e.event_id,vasarlas:null,kulso:o.transaction_id,allapot:"visszateritve",osszeg:null,penznem:null};
  return null;}

/* Új fizetés: a szolgáltató oldalának címét adja vissza. Az ár a szolgáltatónál van beállítva, a játék nem küldhet mást. */
export async function stripePenztar({kulcs,ar,vasarlas,email,cim,kezelt,verzio},hiv=fetch){
  const q=new URLSearchParams({mode:"payment","line_items[0][price]":ar,"line_items[0][quantity]":"1",client_reference_id:vasarlas,"metadata[vasarlas]":vasarlas,locale:"hu",success_url:cim,cancel_url:cim});
  if(email)q.set("customer_email",email);if(kezelt)q.set("managed_payments[enabled]","true"); // a Stripe a hivatalos eladó: ő intézi az áfát és a számlát
  const r=await hiv("https://api.stripe.com/v1/checkout/sessions",{method:"POST",headers:{Authorization:"Bearer "+kulcs,"Content-Type":"application/x-www-form-urlencoded","Idempotency-Key":vasarlas,...(verzio?{"Stripe-Version":verzio}:{})},body:q}),v=await r.json();
  if(!r.ok||!v.url)throw new Hiba(502,"stripe: "+((v.error||{}).message||r.status));return v.url;}
export async function paddlePenztar({kulcs,ar,vasarlas,oldal,api="https://api.paddle.com"},hiv=fetch){
  const r=await hiv(api+"/transactions",{method:"POST",headers:{Authorization:"Bearer "+kulcs,"Content-Type":"application/json"},body:JSON.stringify({items:[{price_id:ar,quantity:1}],custom_data:{vasarlas}})}),v=await r.json();
  if(!r.ok||!v.data)throw new Hiba(502,"paddle: "+((v.error||{}).detail||r.status));const u=new URL(oldal);u.searchParams.set("transaction_id",v.data.id);return u.href;}

/* ---------- a két szerverfüggvény törzse ---------- */
const kell=r=>{if(r.error)throw new Hiba(500,r.error.message);return r.data;};
/* A játékos kéri, bejelentkezve: {termek, azonnali:true} -> {url} */
export async function penztar({keres,fiok,admin,env,hiv}){
  const sz=env("FIZETES_SZOLGALTATO"),{termek,azonnali}=keres||{};
  if(sz!=="stripe"&&sz!=="paddle")throw new Hiba(503,"nincs_bekapcsolva");
  if(!Object.hasOwn(TERMEKEK,termek))throw new Hiba(400,"ismeretlen_termek");
  if(azonnali!==true)throw new Hiba(400,"hianyzo_beleegyezes"); // digitális tartalom: a vevő kéri az azonnali teljesítést, és tudja, hogy ezzel elveszti az elállási jogát
  if(kell(await admin.from("jogosultsag").select("termek").eq("felhasznalo",fiok.id).eq("termek",termek)).length)throw new Hiba(409,"mar_megvan");
  const ora=new Date(Date.now()-36e5).toISOString();if(kell(await admin.from("vasarlas").select("id").eq("felhasznalo",fiok.id).eq("allapot","nyitott").gt("letrehozva",ora)).length>=10)throw new Hiba(429,"tul_sok_probalkozas");
  const v=kell(await admin.from("vasarlas").insert({felhasznalo:fiok.id,termek,szolgaltato:sz}).select("id").single()),nagy=termek.toUpperCase();
  return{url:sz==="stripe"?await stripePenztar({kulcs:env("STRIPE_KULCS"),ar:env("STRIPE_AR_"+nagy),vasarlas:v.id,email:fiok.email,cim:env("JATEK_CIM")||"https://www.rossaracing.com/jatek",kezelt:env("STRIPE_KEZELT")==="1",verzio:env("STRIPE_VERZIO")},hiv)
    :await paddlePenztar({kulcs:env("PADDLE_KULCS"),ar:env("PADDLE_AR_"+nagy),vasarlas:v.id,oldal:env("PADDLE_OLDAL"),api:env("PADDLE_API")||undefined},hiv)};}
/* A szolgáltató hívja. Hibás aláírásra 400, átmeneti hibára 500: ilyenkor később újra küldi. */
export async function jelzes({nyers,fejlecek,admin,env,most}){
  const stripe=fejlecek.get("stripe-signature"),paddle=fejlecek.get("paddle-signature"),sz=stripe?"stripe":"paddle";
  const t=stripe?stripeTetel(await stripeJelzes(nyers,stripe,env("STRIPE_JELZESTITOK"),most)):paddleTetel(await paddleJelzes(nyers,paddle,env("PADDLE_JELZESTITOK"),most));
  if(!t)return{ok:true,valtozott:false};
  const r=await admin.rpc("fizetes_rogzit",{p_szolgaltato:sz,p_esemeny:t.esemeny,p_vasarlas:t.vasarlas,p_kulso_id:t.kulso,p_allapot:t.allapot,p_osszeg:t.osszeg,p_penznem:t.penznem});
  if(r.error&&!t.vasarlas&&/ismeretlen_vasarlas/.test(r.error.message))return{ok:true,valtozott:false}; // ugyanabban a fiókban más termék visszatérítése
  return{ok:true,valtozott:kell(r)};}
export const valasz=async fn=>{try{return Response.json(await fn());}catch(e){if(!(e instanceof Hiba)||e.allapot>=500)console.error(e.message);return Response.json({hiba:e instanceof Hiba&&e.allapot<500||e.message==="nincs_bekapcsolva"?e.message:"szerverhiba"},{status:e instanceof Hiba?e.allapot:500});}};
