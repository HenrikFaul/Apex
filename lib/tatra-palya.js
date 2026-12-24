/* TOUR DE TATRAS — 2. szakasz: Jurgów határhíd – Ždiar – Tatranská Kotlina – Tatranská Lomnica, a valódi, 28,2 km-es úton.
   Az útvonal és a tárgyak helye külön adatfájlban van (lib/tatra-adat.js, lib/tatra-targyak.js, ODbL). x kelet, z dél, y a rajt fölött, méterben. */
import {UT,KEZD,TERKEP,ALAP} from "./tatra-adat.js";
import {HELY} from "./tatra-targyak.js";
const K="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_";
const pontok=(()=>{let[x,z,y]=KEZD;const o=[[x/10,y/10,z/10]],j=i=>K.indexOf(UT[i]);for(let i=0;i<UT.length;i+=5){x+=j(i)*64+j(i+1)-2048;z+=j(i+2)*64+j(i+3)-2048;y+=j(i+4)-32;o.push([x/10,y/10,z/10]);}return o;})();
export const TS=HELY;
export const TSZEKTOR=[["Jurgów – határhíd",0],["Podspády",1500],["Ždiar",5455],["Bélai-Tátra",12200],["Tatranská Kotlina – vízesés",16300],["Kežmarské Žľaby – bölénylegelő",21600],["Tatranská Lomnica",26300]];
export const tengerszint=y=>ALAP+y;
export const TATRA={id:"tatra",name:"Tour de Tatras — Jurgów – Ždiar – Tatranská Lomnica",country:"Lengyelország / Szlovákia",city:"Tatranská Lomnica",length_km:28.2,corners:96,type:"országút",
  environment:"hegyi út, fenyves, falvak",time_of_day:"déltől naplementéig",priority:1,series:"APEX Tour de Tatras",landmarks:["Határhíd","Ždiar","Kotlinai vízesés","Lomnici-csúcs"],track_width_m:9,elevation:"hegyi",
  dolomiti:true,tatra:true,nyilt:true,rajt:TS.rajt,cel:TS.cel,mintak:5600,pontok,control_points:TERKEP};
