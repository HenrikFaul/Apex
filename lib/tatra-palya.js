/* TOUR DE TATRAS — a valódi út szakaszai, kicsinyítés nélkül, rajttól célig.
   1. szakasz (Podhale): Zakopane – Poronin – Bukowina Tatrzańska – Jurgów, 26,1 km; 2. szakasz: Jurgów határhíd – Ždiar – Tatranská Kotlina – Tatranská Lomnica, 28,2 km; 3. szakasz (Szabadság útja): Tatranská Lomnica – Starý Smokovec – Mengusovce, 21,1 km; 4. szakasz (Liptó és a finálé): Mengusovce – Važec – Liptovský Peter – Pribylina, 41,3 km.
   Az útvonal és a tárgyak helye külön adatfájlban van (lib/tatra-adat*.js, lib/tatra-targyak*.js, ODbL). x kelet, z dél, y a rajt fölött, méterben. */
import {MARKA} from "./marka.js";
import * as A1 from "./tatra-adat-1.js";
import * as A2 from "./tatra-adat.js";
import * as A3 from "./tatra-adat-3.js";
import * as A4 from "./tatra-adat-4.js";
import * as B1 from "./tatra-targyak-1.js";
import * as B2 from "./tatra-targyak.js";
import * as B3 from "./tatra-targyak-3.js";
import * as B4 from "./tatra-targyak-4.js";
const K="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_";
const pontok=({UT,KEZD})=>{let[x,z,y]=KEZD;const o=[[x/10,y/10,z/10]],j=i=>K.indexOf(UT[i]);for(let i=0;i<UT.length;i+=5){x+=j(i)*64+j(i+1)-2048;z+=j(i+2)*64+j(i+3)-2048;y+=j(i+4)-32;o.push([x/10,y/10,z/10]);}return o;};
const H1=B1.HELY,H3=B3.HELY,H4=B4.HELY,ADAT={1:[A1,B1],2:[A2,B2],3:[A3,B3],4:[A4,B4]},SZEKTOR={1:[["Zakopane – reggeli rajt",0],["Olcza – völgyi köd",H1.olcza-700],["Poronin – fel- és aluljáró",H1.hidA-250],["Hódos tábla",H1.poronin-180],["Bukowina Tatrzańska – bölények",H1.bukowina-250],["Białka-völgy",16900],["Medvepár",H1.medve-250],["Jurgów – a Tátra előtt",H1.jurgow-200],["Szénaboglyás rét",H1.ret-300]],2:[["Jurgów – határhíd",0],["Podspády",1500],["Ždiar",5455],["Bélai-Tátra",12200],["Tatranská Kotlina – vízesés",16300],["Kežmarské Žľaby – bölénylegelő",21600],["Tatranská Lomnica",26300]],
  3:[["Tatranská Lomnica",0],["Szabadság útja",1500],["Starý Smokovec – felvonuló zápor",H3.smokovec-300],["Vyšné Hágy",H3.hagy-150],["Völgyhidak a Gerlach alatt",H3.hidA-350],["Zápor után",H3.szivarvany],["Mengusovce – arany völgy",H3.mengusovce-300],["Bölénylegelő",H3.boleny-500]],
  4:[["Mengusovce – a Kriváň felé",0],["Lučivnái alagút",H4.alagutA-250],["Liptói völgyhidak",H4.alagutB+300],["Bölények a völgyben",H4.boleny-500],["Važec – arany mező",H4.vazec-250],["Východná",H4.vychodna-150],["Hybe – magas völgyhíd",H4.hybe-250],["Liptovský Hrádok",H4.hradok-300],["Liptovský Peter",H4.peter-250],["Pribylina – a Kriváň izzik",H4.pribylina-250],["Vérvörös alkony",H4.utolso-300],["Finálé a gőzösnél",H4.cel-900]]};
/* az éppen épülő szakasz: 1–4; az importáló modulok mindig a kiválasztott értékét látják */
export let SZ=2,TS=B2.HELY,TG=B2,TSZEKTOR=SZEKTOR[2],ALAP=A2.ALAP;
/* EL: a szakasz saját nullpontja a teljes túra közös rendszerében [x,y,z]; EGY: a szakasz most a 118 km-es pálya része. Önálló szakasznál nulla és hamis. */
export let EL=[0,0,0],EGY=false;const NULLA=[0,0,0];
export function tatraSzakasz(n,el){SZ=n;const[a,b]=ADAT[n];TG=b;TS=b.HELY;TSZEKTOR=SZEKTOR[n];ALAP=a.ALAP;EL=el||NULLA;EGY=!!el;}
export const tengerszint=y=>ALAP+y-EL[1];
const kozos={type:"országút",priority:1,series:`${MARKA.nev} Tour de Tatras`,track_width_m:9,elevation:"hegyi",dolomiti:true,nyilt:true};
export const TATRA1={...kozos,id:"tatra1",name:"Tour de Tatras — Podhale: Zakopane – Bukowina – Jurgów",country:"Lengyelország",city:"Zakopane",length_km:26.1,corners:55,
  environment:"gorál falvak, völgyi köd, legelők, a Tátra panorámája",time_of_day:"reggeltől délig",landmarks:["Zakopane","Poronini felüljáró","Hódos tábla","Bukowinai bölények","Jurgów"],
  tatra:1,rajt:H1.rajt,cel:H1.cel,mintak:5320,pontok:pontok(A1),control_points:A1.TERKEP};
export const TATRA={...kozos,id:"tatra",name:"Tour de Tatras — Jurgów – Ždiar – Tatranská Lomnica",country:"Lengyelország / Szlovákia",city:"Tatranská Lomnica",length_km:28.2,corners:96,
  environment:"hegyi út, fenyves, falvak",time_of_day:"déltől naplementéig",landmarks:["Határhíd","Ždiar","Kotlinai vízesés","Lomnici-csúcs"],
  tatra:2,rajt:B2.HELY.rajt,cel:B2.HELY.cel,mintak:5600,pontok:pontok(A2),control_points:A2.TERKEP};
export const TATRA3={...kozos,id:"tatra3",name:"Tour de Tatras — Szabadság útja: Lomnica – Smokovec – Mengusovce",country:"Szlovákia",city:"Starý Smokovec",length_km:21.1,corners:50,
  environment:"hegyi út a Magas-Tátra lábánál, villamos, fenyves, völgy",time_of_day:"arany délután, zápor, naplemente",landmarks:["Tátrai villamos","Starý Smokovec","Gerlach","Völgyhidak","Mengusovce"],
  tatra:3,rajt:H3.rajt,cel:H3.cel,mintak:4220,pontok:pontok(A3),control_points:A3.TERKEP};
export const TATRA4={...kozos,id:"tatra4",name:"Tour de Tatras — Liptó és a finálé: Mengusovce – Važec – Pribylina",country:"Szlovákia",city:"Pribylina",length_km:41.3,corners:42,
  environment:"liptói völgy, völgyhidak, alagút, legelők, a Kriváň, befutó a gőzmozdonynál",time_of_day:"késő délutántól bíbor alkonyig",landmarks:["Lučivnái alagút","Liptói völgyhidak","Važec","Kriváň","Pribylinai gőzös"],
  tatra:4,rajt:H4.rajt,cel:H4.cel,mintak:8400,pontok:pontok(A4),control_points:A4.TERKEP};

/* A teljes túra egyben: a négy szakasz ugyanannak az útnak egymásra érő darabja (560 m-en közös pontokkal), ezért a pontsoruk egyszerűen összefűzhető.
   NULL: a szakaszok nullpontja (x kelet, z dél, y a tengerszint fölött). A szakaszhatár a szakasz célkapuja. */
const NULL_=[[1500,913.39,-7600],[14200,850.11,-3400],[6600,866.54,7800],[-7560,795.76,6200]],DARAB=[TATRA1,TATRA,TATRA3,TATRA4],KOZOS=35;
const szakaszok=DARAB.map((d,i)=>{const el=[NULL_[i][0],NULL_[i][1]-850.11,NULL_[i][2]],p=d.pontok[0];return{sz:i+1,el,nev:d.name.split(" — ")[1],hossz:ADAT[i+1][1].HELY.hossz,cel:d.cel,elso:[p[0]+el[0],p[2]+el[2]],szektor:SZEKTOR[i+1]};});
const egyben=DARAB.flatMap((d,i)=>{const e=szakaszok[i].el,k=KOZOS>>1;return d.pontok.slice(i?k:0,i<3?d.pontok.length-KOZOS+k:undefined).map(p=>[p[0]+e[0],p[1]+e[1],p[2]+e[2]]);});
const terkep=(()=>{const l=egyben.filter((_,i)=>i%45===0||i===egyben.length-1),x=l.map(p=>p[0]),z=l.map(p=>p[2]),x0=Math.min(...x),z0=Math.min(...z),m=Math.max(Math.max(...x)-x0,Math.max(...z)-z0);return l.map(p=>({x:.05+.9*(p[0]-x0)/m,y:.05+.9*(p[2]-z0)/m}));})();
export const TATRAK={...kozos,id:"tatrak",name:"Tour de Tatras — A teljes túra: Zakopane – Pribylina",country:"Lengyelország / Szlovákia",city:"Zakopane – Pribylina",length_km:117.3,corners:243,
  environment:"a Tátra körül egyetlen menetben: négy táj, reggeltől bíbor alkonyig",time_of_day:"reggeltől alkonyig",landmarks:["Zakopane","Ždiar","Starý Smokovec","Kriváň","Pribylinai gőzös"],
  tatra:1,szakaszok,rajt:H1.rajt,mintak:23600,pontok:egyben,control_points:terkep};
