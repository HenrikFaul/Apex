/* A fizetési jelzések és a pénztár próbája hálózat és valódi kulcs nélkül. Futtatás: node supabase/proba/fizetes.mjs */
import {createHmac} from "node:crypto";
import {stripeJelzes,paddleJelzes,stripeTetel,paddleTetel,penztar,jelzes} from "../functions/_kozos/fizetes.js";
let rossz=0;const jo=(f,n)=>{console.log((f?"jó:    ":"ROSSZ: ")+n);if(!f)rossz++;},dob=async(p,u,n)=>{try{await p;jo(false,n);}catch(e){jo(String(e.message).includes(u),n+" ("+e.message+")");}};
const V="11111111-2222-3333-4444-555555555555",most=1_800_000_000_000,t=most/1000,al=(s,k,x)=>createHmac("sha256",k).update(x).digest("hex");
const fizetve=JSON.stringify({id:"evt_1",type:"checkout.session.completed",data:{object:{id:"cs_1",client_reference_id:V,payment_status:"paid",payment_intent:"pi_1",amount_total:199000,currency:"huf"}}});
const sfej=(x,k="titok",i=t)=>`t=${i},v1=${al(0,k,i+"."+x)},v0=ab`,pfej=(x,k="titok",i=t)=>`ts=${i};h1=${al(0,k,i+":"+x)}`;
jo((await stripeJelzes(fizetve,sfej(fizetve),"titok",most)).id==="evt_1","Stripe: jó aláírás");
await dob(stripeJelzes(fizetve+" ",sfej(fizetve),"titok",most),"rossz_alairas","Stripe: módosított szöveg");
await dob(stripeJelzes(fizetve,sfej(fizetve,"masik"),"titok",most),"rossz_alairas","Stripe: idegen kulcs");
await dob(stripeJelzes(fizetve,sfej(fizetve,"titok",t-900),"titok",most),"lejart","Stripe: régi jelzés");
await dob(stripeJelzes(fizetve,"","titok",most),"hianyzo","Stripe: aláírás nélkül");
await dob(stripeJelzes(fizetve,sfej(fizetve,""),"",most),"nincs_jelzestitok","beállítatlan titokkal semmi sem fogadható el");
const pf=JSON.stringify({event_id:"ntf_1",event_type:"transaction.completed",data:{id:"txn_1",custom_data:{vasarlas:V},currency_code:"HUF",details:{totals:{grand_total:"1990"}}}});
jo((await paddleJelzes(pf,pfej(pf),"titok",most)).event_id==="ntf_1","Paddle: jó aláírás");await dob(paddleJelzes(pf,pfej(pf,"masik"),"titok",most),"rossz_alairas","Paddle: idegen kulcs");
jo(stripeTetel(JSON.parse(fizetve)).allapot==="fizetve"&&paddleTetel(JSON.parse(pf)).osszeg===1990,"sikeres fizetés könyvelhető");
const mas=o=>{const e=JSON.parse(fizetve);Object.assign(e.data.object,o);return stripeTetel(e);};jo(mas({payment_status:"unpaid"})===null,"függő átutalás még nem fizetés");jo(mas({client_reference_id:"valami"})===null,"idegen azonosító nem könyvelhető");
jo(stripeTetel({id:"e",type:"charge.refunded",data:{object:{refunded:false,payment_intent:"pi_1"}}})===null,"részleges visszatérítés nem veszi el a terméket");jo(stripeTetel({id:"e",type:"charge.refunded",data:{object:{refunded:true,payment_intent:"pi_1",currency:"huf"}}}).allapot==="visszateritve","teljes visszatérítés");
/* pénztár: utánzott adatbázissal és szolgáltatóval */
const hivasok=[],env=o=>n=>({FIZETES_SZOLGALTATO:"stripe",STRIPE_KULCS:"sk_test_x",STRIPE_AR_TAMOGATO:"price_1",STRIPE_KEZELT:"1",PADDLE_KULCS:"pdl",PADDLE_AR_TAMOGATO:"pri_1",PADDLE_OLDAL:"https://pay.paddle.io/checkout/hsc_1",STRIPE_JELZESTITOK:"titok",...o})[n];
const admin=(jog=[],nyitott=[])=>({from:t=>{const v=t==="jogosultsag"?jog:nyitott,q={select:()=>q,eq:()=>q,gt:()=>Promise.resolve({data:v}),insert:()=>q,single:()=>Promise.resolve({data:{id:V}}),then:(f)=>f({data:v})};return q;},rpc:async(n,p)=>{hivasok.push([n,p]);return{data:true};}});
const hiv=async(u,o)=>{hivasok.push([u,o]);return Response.json(u.includes("stripe")?{url:"https://checkout.stripe.com/c/1"}:{data:{id:"txn_9"}});},alap={fiok:{id:"u",email:"a@pelda.hu"},admin:admin(),env:env(),hiv,keres:{termek:"tamogato",azonnali:true}};
jo((await penztar(alap)).url==="https://checkout.stripe.com/c/1","Stripe fizetőoldal címe");const sb=hivasok[0][1].body;jo(sb.get("client_reference_id")===V&&sb.get("line_items[0][price]")==="price_1"&&sb.get("managed_payments[enabled]")==="true"&&hivasok[0][1].headers["Idempotency-Key"]===V,"Stripe kérés tartalma");
jo((await penztar({...alap,env:env({FIZETES_SZOLGALTATO:"paddle"})})).url==="https://pay.paddle.io/checkout/hsc_1?transaction_id=txn_9","Paddle fizetőoldal címe");
await dob(penztar({...alap,keres:{termek:"tamogato"}}),"beleegyezes","beleegyezés nélkül nincs vásárlás");await dob(penztar({...alap,keres:{termek:"toString",azonnali:true}}),"ismeretlen_termek","ismeretlen termék");
await dob(penztar({...alap,admin:admin([{termek:"tamogato"}])}),"mar_megvan","kétszer nem vehető meg");await dob(penztar({...alap,admin:admin([],Array(10))}),"tul_sok","túl sok próbálkozás");await dob(penztar({...alap,env:env({FIZETES_SZOLGALTATO:""})}),"nincs_bekapcsolva","szolgáltató nélkül zárva");
hivasok.length=0;const r=await jelzes({nyers:fizetve,fejlecek:new Headers({"stripe-signature":sfej(fizetve)}),admin:admin(),env:env(),most});jo(r.valtozott&&hivasok[0][1].p_vasarlas===V&&hivasok[0][1].p_osszeg===199000,"érvényes jelzés könyvelve");
console.log(rossz?"HIBÁS: "+rossz:"MIND JÓ");process.exit(rossz?1:0);
