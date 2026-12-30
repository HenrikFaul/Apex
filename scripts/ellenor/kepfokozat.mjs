// A képfokozatok ellenőrzése: node scripts/ellenor/kepfokozat.mjs
import {REGI,keret,Kepor} from "../../lib/kepor.js";
let hiba=0;const jo=(n,f)=>{if(!f){hiba++;console.log("HIBÁS:",n);}};
const regiGep=(dpr,w,h)=>Math.min(1.25,Math.max(dpr,1),Math.sqrt(2073600/(w*h))),regiTel=(dpr,w,h)=>Math.min(dpr,1.25,Math.sqrt(1200000/(w*h)));
for(const [mobil,meretek]of[[false,[[1920,1080,1],[1536,864,1.25],[1440,900,2],[2560,1440,1],[3840,2160,1],[1280,720,1],[1366,768,1]]],[true,[[844,390,3],[390,844,3],[915,412,2.6],[1180,820,2],[640,360,2],[568,320,1],[1366,1024,2]]]])
  for(const[w,h,dpr]of meretek){const regi=(mobil?regiTel:regiGep)(dpr,w,h),K=[0,1,2,3].map(szint=>keret({mobil,dpr,w,h,regi,szint,minta:8})),n=`${mobil?"telefon":"gép"} ${w}x${h}@${dpr}`;
    jo(n+" a legalsó fokozat a régi",K[REGI].pr===regi&&K[REGI].minta===0&&K[REGI].arnyek===0&&!K[REGI].ragyogas);
    for(let i=0;i<3;i++)jo(n+` ${i}. fokozat nem gyengébb a következőnél`,K[i].pr>=K[i+1].pr-1e-9);
    jo(n+" képpontplafon",K[0].pr===regi||K[0].pr*K[0].pr*w*h<=(mobil?1.5e6:3.7e6)*1.001);
    jo(n+" nem rajzol a kijelzőnél finomabban fölöslegesen",K[0].pr<=Math.max(regi,dpr,mobil?1:1.25)+1e-9);
    console.log(n,K.map(k=>k.pr.toFixed(2)+(k.minta?"×"+k.minta:"")).join("  "));}
const tar=()=>{const m={};return{getItem:k=>k in m?m[k]:null,setItem:(k,v)=>{m[k]=v;}}};
const mer=t=>s=>t[s];
{const k=new Kepor({mobil:false,tar:tar()});jo("mérés előtt a régi kép",k.szint===REGI);
  jo("erős gép: legszebb",k.proba(mer([5,4,3,2]))===0);jo("közepes gép: középső",k.proba(mer([16,9,7,5]))===1);
  jo("gyenge gép: marad a régi",k.proba(mer([60,45,38,30]))===REGI);jo("nagyon gyenge gépen nem kísérletezünk",k.proba(s=>{if(s!==REGI)throw Error("mért");return 200;})===REGI);
  jo("processzorhatár: a szebb kép ingyen van",k.proba(mer([16.5,16.2,16,16]))===0);jo("fekete kép kiesik",k.proba(mer([1e9,1e9,1e9,3]))===REGI);}
{const t=tar(),k=new Kepor({mobil:false,tar:t});k.proba(mer([5,4,3,2]));jo("jó tempónál nem nyúl hozzá",!k.figyel(60,50)&&k.szint===0);
  jo("lassulásnál egy lépés",k.figyel(45,50)&&k.szint===1);jo("nagy lassulásnál kettő",k.figyel(28,50)&&k.szint===3);jo("segített: marad lent",!k.figyel(58,50)&&k.szint===3);
  jo("a következő indulás emlékszik",new Kepor({mobil:false,tar:t}).szint===3);jo("ami egyszer nem bírta, azt nem próbálja újra",k.proba(mer([5,4,3,2]))===1);}
{const k=new Kepor({mobil:false,tar:tar()});k.proba(mer([5,4,3,2]));k.figyel(30,50);k.figyel(30,50);jo("30-ra zárt kijelző: visszaadja a szép képet és nem ugrál",k.figyel(30,50)&&k.szint===0&&!k.figyel(30,50)&&k.szint===0);}
{const k=new Kepor({mobil:true,tar:tar()});k.huvos(true);jo("hűvösebb telefon: a kisebb felbontás",k.proba(mer([5,4,3,2]))===REGI&&!k.figyel(20,26)&&k.szint===REGI);k.huvos(false);jo("kikapcsolva visszajön a szép kép",k.proba(mer([5,4,3,2]))===0);}
console.log(hiba?hiba+" hiba":"képfokozatok: jó");process.exit(hiba?1:0);
