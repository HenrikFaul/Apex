/* Nippon berendezése: Fudzsi lábánál a pagoda és a falu, cseresznyefa-alagút, szamuráj-kolosszusok, szentély, Aszakusza, kapuk, korlátok, nézők.
   A modelleket a scripts/props/nippon_modellek.py készíti. A tervez() a domborzat előtt fut: sík helyet kér az épületeknek. */
import * as THREE from "three";
import {NS,FUDZSI} from "./nippon-palya.js";
import {huzott} from "./garda.js";
import {epitHalo,markaAnyag} from "./garda-halo.js";
import {birok} from "./alakok.js";
import {tomb} from "./dolomiti-fak.js";
import {hegyAnyag} from "./dolomiti-kozos.js";
import {buildStand,propU} from "./props.js";
import {modellVag} from "./modell.js";
import {kep,zaj,tart} from "./garda-kozos.js";
import {tav} from "./nippon-viz.js";
import {szerp} from "./nippon-hakone.js";
import {szoborAnyag,nebutaAnyag} from "./nippon-legkor.js";
/* alapterület: szélesség, mélység */
const MER={n_pagoda:[14,14],n_szam_all:[22,28],n_szam_terd:[24,30],n_szentely:[23,20],n_templom_a:[30,24],n_kapu_r:[20,12],n_yagura:[11,9],n_sarkany:[29,10],n_haz_a:[14,11],n_haz_b:[16,11],n_haz_c:[11.5,10],n_ttorony:[72,72],n_skytree:[52,52],n_kerek_o:[56,24]};
const HAZ=["n_haz_a","n_haz_b","n_haz_c"];
export const NIPPON_MODELLEK=[...Object.keys(MER),...HAZ.map(n=>n+"_lod1"),"n_szam_all_lod1","n_szam_terd_lod1","n_pagoda_lod1","n_sarkany_lod1","n_yagura_lod1","n_yatai","n_yatai_lod1","n_lampas","n_lampas_lod1","n_torii","n_torii_lod1","n_kapu","n_kapu_lod1","n_pilon_y","n_pilon_r","d_auto"];
const L=NS.hossz,RA=NS.rajt,JEL=[];
/* az úttest nincs a földön: a Yokohamától a Rainbow Bridge túlsó lábáig futó autópálya-híd */
export const VIAD=[NS.part+250,NS.rainbowvege+560];
export const viad=s=>s>VIAD[0]&&s<VIAD[1];
export const alagut=s=>s>NS.turnpike-330&&s<NS.turnpikevege+430;
export const varos=s=>s>NS.neon-330;
/* festett gyalogátkelők Sibujánál és Aszakuszában: nedvesen csúsznak */
export const ATKELO=[NS.neon+130,NS.neon+430,NS.neon+455,NS.neon+760,NS.neon+1040,NS.asakusa+90,NS.asakusa+560];
export const nipponJel=T=>JEL.forEach((m,i)=>{m.emissiveIntensity=T<3&&T>=i*.52?1.6:0;});
export function tervez(C,T){
  let r=C.rng(0x4e50);const E=C.W/2,H=T.haz=[],pl=s=>C.sampleAt(T.s2(s)),SZ=T.szakura=[];T.lelato=[];T.nagyko=[];T.kerti=[];T.lampas=[];T.yatai=[];
  const szab=(x,z,R)=>T.ut(x,z)[0]>E+2.6+R&&T.foglalt.every(f=>(f.x-x)**2+(f.z-z)**2>(f.r+R)**2);
  const tesz=(n,x,z,rot,y,o={})=>{const[a0,d]=MER[n],a=Math.min(a0,d)/2,h=Math.max(a0,d)/2-a,ux=a0>d?Math.cos(rot):Math.sin(rot),uz=a0>d?-Math.sin(rot):Math.cos(rot),k=h>a?[-h,-h/2,0,h/2,h]:h>1?[-h,0,h]:[0];
    if(!o.eros&&!k.every(q=>szab(x+ux*q,z+uz*q,a*.92)&&tav(x+ux*q,z+uz*q)[0]<-a*.7))return false;for(const q of k){T.foglalt.push({x:x+ux*q,z:z+uz*q,r:a});if(!o.nosik)T.sik.push([x+ux*q,z+uz*q,a+(o.ter??1),y-.05,o.at??9]);}H.push({n,x,y,z,rot,s:o.s||1});return true;};
  const ut=(n,s,sg,koz,o={})=>{const p=C.sideSpot(T.s2(s),sg,E+koz+MER[n][1]/2);return tesz(n,p.x,p.z,p.rot+(o.f||0),(o.y??0)+pl(s).pos.y,o);};
  const sor=(a,b,sg,koz,hez)=>{let s=a,i=0,e=-1;while(s<b){let k=Math.floor(r()*3);if(k===e)k=(k+1)%3;const n=HAZ[k],b0=MER[n][0];if(ut(n,s+b0/2,sg,koz+r()*2.2,{f:sg*(r()-.4)*.2})){s+=b0+hez+r()*hez*.6;e=k;}else s+=8;if(++i>300)break;}};
  const szor=(s0,s1,db,tol,ig)=>{for(let k=0,j=0;k<db*14&&j<db;k++){const s=s0+r()*(s1-s0),sg=r()<.5?-1:1,p=C.sideSpot(T.s2(s),sg,E+tol+r()*(ig-tol)),n=HAZ[Math.floor(r()*3)];if(Math.abs(T.racs(p.x+9,p.z)-T.racs(p.x-9,p.z))>7||Math.abs(T.racs(p.x,p.z+9)-T.racs(p.x,p.z-9))>7)continue;if(tesz(n,p.x,p.z,p.rot+(r()-.5)*.7,T.racs(p.x,p.z)+.4,{ter:.5,at:7}))j++;}};
  /* cseresznyefa: a tő helye a domborzat elkészülte után kap magasságot */
  const fa=(s,sg,o,h,v,w=1,eros)=>{const p=C.sideSpot(T.s2(s),sg,E+o);if(T.ut(p.x,p.z)[0]<E+(eros?2.9:3.6)||!T.foglalt.every(f=>(f.x-p.x)**2+(f.z-p.z)**2>(f.r+1)**2)||tav(p.x,p.z)[0]>-2.5)return;const k=.86+r()*.24;SZ.push({x:p.x,z:p.z,h,v,w,c:v===3?[k*.62,k*.66,k*.56]:[k*1.09,k*.93,k*.91]});};
  const lelato=(l,sg)=>{for(const s of l){const p=C.sideSpot(T.s2(s),sg,E+7.4);for(const q of[-21,-7,7,21]){const c=Math.cos(p.rot),e=Math.sin(p.rot),x=p.x+q*c-6*e,z=p.z-q*e-6*c;T.foglalt.push({x,z,r:9});T.sik.push([x,z,10,pl(s).pos.y-.05,8]);}T.lelato.push([s,sg]);}};
  /* ---------- Fujiyoshida: rajt, szemben a Fudzsi, jobbra a domboldalon az ötszintes pagoda ---------- */
  lelato([RA-215,RA-155,RA-95,RA-35],1);
  {const p=C.sideSpot(RA+165,1,E+36);for(let s=RA+16;s<RA+330;s+=7){const q=C.sideSpot(s,1,E+9.2),w=C.sideSpot(s,1,E+21);T.sik.push([w.x,w.z,7,pl(s).pos.y+5.4,4.6],[q.x,q.z,4.6,pl(s).pos.y+2.35,1.0]);}T.pagoda=p;tesz("n_pagoda",p.x,p.z,p.rot-.35,pl(RA+165).pos.y+11,{eros:1,ter:4,at:22,s:1.35});for(let k=0;k<26;k++){const a=k*.62,R=15+k*.95,x=p.x+Math.cos(a)*R,z=p.z+Math.sin(a)*R;if(T.ut(x,z)[0]>E+13)SZ.push({x,z,h:7+r()*2.2,v:r()<.6?2:0,w:1,c:[1,.98,1]});}}
  sor(RA+330,2350,1,17,7);sor(60,2350,-1,18,7);sor(NS.fujiyoshida-260,NS.fujiyoshida+900,1,40,12);sor(RA+400,2300,-1,44,14);szor(500,3900,46,40,330);
  for(let s=40;s<2350;s+=8.6)for(const sg of[-1,1]){if(sg>0&&s<RA+335){if(s>RA+20)fa(s+r()*3,1,23+r()*8,6.6+r()*2,r()<.6?2:0);continue;}fa(s+r()*2,sg,8+r()*3,7.2+r()*2.0,r()<.55?2:r()<.5?0:1);if(r()<.45)fa(s+4+r()*4,sg,14+r()*16,8+r()*3,r()<.5?2:0);}
  for(let s=2350;s<5000;s+=17)for(const sg of[-1,1])if(zaj(s*.008,sg*7+3)>.42)fa(s+r()*8,sg,6+r()*12,8+r()*3.5,r()<.35?2:r()<.6?0:1);
  /* ---------- Hakone Turnpike: összeboruló cseresznyefák ---------- */
  /* az alagút saját véletlen sorozatból épül, így a pálya többi része nem rendezi át; ami fa az út felől a Fudzsi elé esne, hátrébb áll és alacsonyabb */
  const eloRng=r;r=C.rng(0x7a21);
  const latvany=(s,sg,o)=>{const p=C.sideSpot(T.s2(s),sg,E+o);for(let b=35;b<=170;b+=15){const q=pl(s-b).pos,x=FUDZSI[0]-q.x,z=FUDZSI[1]-q.z,l=Math.hypot(x,z),a=((p.x-q.x)*x+(p.z-q.z)*z)/l;if(a>20&&Math.abs((p.x-q.x)*z-(p.z-q.z)*x)/l<7)return 1;}return 0;};
  for(let s=NS.turnpike-330;s<NS.turnpikevege+430;s+=7.4)for(const sg of[-1,1]){const e=Math.min(1,Math.min(s-NS.turnpike+330,NS.turnpikevege+430-s)/120),f=latvany(s,sg,6);fa(s+(r()-.5)*1.6,sg,5.4+r()*1.5+(1-e)*2+f*2.6,(10.8+r()*2.4)*(.80+.20*e)*(1-.17*f),r()<.5?2:r()<.5?0:1,1.20+r()*.16,1);if(r()<.55)fa(s+r()*6,sg,11+r()*9,10+r()*3,r()<.6?2:0);if(r()<.8){const p=C.sideSpot(T.s2(s+r()*6),sg,E+4.4+r()*7);/* alacsony azálea- és cseresznyebokrok a korlát mögött */if(T.ut(p.x,p.z)[0]>E+3.4)SZ.push({x:p.x,z:p.z,h:2.3+r()*1.2,v:r()<.6?2:0,w:1.35,me:.9,c:r()<.5?[.95,.72,.74]:[1.02,.9,.9]});}if(r()<.18)fa(s+r()*6,sg,24+r()*26,9+r()*3,r()<.5?2:1);}
  r=eloRng;
  /* ---------- Asi-tó: 35 m-es álló szamuráj, torii az öbölben ---------- */
  {const s=NS.szamuraj+30,p=C.sideSpot(s,1,E+18);T.szam1=p;for(let q=-150;q<120;q+=6)for(let k=0;k<3;k++){const w=C.sideSpot(s+q+r()*6,1,E+5+r()*20);if(Math.hypot(w.x-p.x,w.z-p.z)<15)continue;const m=r();if(m<.34)T.nagyko.push([w.x,w.z,.7+r()*r()*2.4]);else SZ.push(m<.80?{x:w.x,z:w.z,h:1.5+r()*1.2,v:m<.62?3:2,w:1.8,me:.8,c:m<.62?[.50,.56,.42]:[1,.86,.88]}:{x:w.x,z:w.z,h:6+r()*5,v:m<.90?3:2,w:1,c:m<.90?[.62,.66,.56]:[1.05,.93,.92]});}tesz("n_szam_all",p.x,p.z,p.rot+.62,pl(s).pos.y+3.4,{eros:1,ter:4,at:8,s:1.38});T.lat=[[NS.szamuraj-330,s,1,E+18]];T.szirt=[];for(let k=0;k<64;k++){const a=k*2.39996,R=10.5+Math.sqrt(k)*1.35,x=p.x+Math.cos(a)*R,z=p.z+Math.sin(a)*R;if(T.ut(x,z)[0]>E+8.2)T.szirt.push({x,z,s:2.1+r()*2.7,rot:r()*6.28,rx:(r()-.5)*.5,k:k%3});}for(let q=-58;q<54;q+=2.7){const m=1.5+r()*2.1*(1-Math.abs(q)/70),w=C.sideSpot(s+q,1,E+5.6+m*1.05+r()*1.4);T.szirt.push({x:w.x,z:w.z,s:m,rot:r()*6.28,rx:(r()-.5)*.6,k:Math.floor(r()*3)});}
   let o=E+8,q;do{q=C.sideSpot(NS.szamuraj+34,-1,o);o+=2;}while(o<260&&tav(q.x,q.z)[0]<15);T.torii=[{x:q.x,y:tav(q.x,q.z)[1]-.25,z:q.z,rot:q.rot+1.25,s:1.25}];
   for(let k=0;k<74;k++){const a=k*2.4,R=14.5+r()*24,x=p.x+Math.cos(a)*R,z=p.z+Math.sin(a)*R;if(T.ut(x,z)[0]<E+4||tav(x,z)[0]>-3)continue;if(k%5===0)T.nagyko.push([x,z,1.6+r()*1.8]);else if(k%3===0)SZ.push({x,z,h:9+r()*7,v:3,w:.9,c:[.62,.66,.56]});else if(k%3===1)SZ.push({x,z,h:7+r()*2.5,v:k%2?2:0,w:1,c:[1,1,1]});else T.nagyko.push([x,z,1.2+r()*2]);}}
  for(let s=NS.ashi-330;s<NS.szamuraj+430;s+=13)for(const sg of[-1,1]){if(s>NS.szamuraj-360&&s<NS.szamuraj+70&&(sg<0&&r()<.86||sg>0&&s>NS.szamuraj-60))continue;const n=zaj(s*.012,sg*5);if(n>.46)fa(s+r()*6,sg,6+r()*10,7.5+r()*3,r()<.45?2:0);else if(n<.30&&(sg<0||Math.abs(s-NS.szamuraj+130)>230))fa(s+r()*6,sg,7+r()*14,6+r()*4,3,1.05);if(r()<.16){const p=C.sideSpot(s,sg,E+9+r()*14);T.nagyko.push([p.x,p.z,.9+r()*1.9]);}}
  sor(NS.ashi+180,NS.ashi+520,1,14,12);szor(NS.ashi+300,NS.szamuraj-600,14,34,190);
  /* ---------- Hakone-szentély: térdelő szamuráj emelt teraszon a hajtűkanyarnál, cédruserdőben, kőlámpások ---------- */
  {const s=NS.szentely+18,f=q=>{const p=C.sideSpot(s,q,E+34);return T.ut(p.x,p.z)[0]+T.racs(p.x,p.z)*.35;},sg=f(1)>f(-1)?1:-1,p=C.sideSpot(s,sg,E+20);T.szam2={...p,sg,s};
   tesz("n_szam_terd",p.x,p.z,p.rot-sg*.45,pl(s).pos.y+4.6,{eros:1,ter:5,at:7,s:1.30});
   {const w=C.sideSpot(s-62,sg,E+23);tesz("n_szentely",w.x,w.z,w.rot,pl(s-62).pos.y+2.2,{eros:1,ter:4,at:12});}
   {const w=C.sideSpot(s-96,sg,E+8.5);T.torii.push({...w,y:pl(s-96).pos.y+.6,s:.62});T.foglalt.push({x:w.x,z:w.z,r:6});T.sik.push([w.x,w.z,7,pl(s-96).pos.y+.55,8]);}
   for(let q=-430;q<430;q+=9.5)for(const g of[-1,1]){if(r()<.12)continue;const l=C.sideSpot(s+q,g,E+3.5);if(T.ut(l.x,l.z)[0]>E+3)T.lampas.push({s:s+q,sg:g,x:l.x,z:l.z,rot:l.rot,m:.62+.1*r()});}
   for(let q=-420;q<400;q+=15)for(const g of[-1,1]){if(g===sg&&q>-150&&q<30)continue;if(r()<.62)fa(s+q+r()*8,g,6+r()*7,8+r()*3,r()<.5?2:0);}
   for(let k=0;k<34;k++){const a=r()*6.28,R=18+r()*30,x=p.x+Math.cos(a)*R,z=p.z+Math.sin(a)*R;T.nagyko.push([x,z,.8+r()*2.2]);}
   for(let q=-96;q<60;q+=11){const w=C.sideSpot(s+q,sg,E+13);T.sik.push([w.x,w.z,8.6,pl(s+q).pos.y+4.5,1.2]);}
   /* sötét cédrusfal a szobor és a szentély mögött, köztük cseresznyefák */
   for(let k=0;k<96;k++){const q=-190+r()*310,l=C.sideSpot(T.s2(s+q),sg,E+41+r()*34);if(T.ut(l.x,l.z)[0]<E+34||!T.foglalt.every(f=>(f.x-l.x)**2+(f.z-l.z)**2>(f.r+1)**2))continue;const c=.5+r()*.2,b=k%4===0;SZ.push(b?{x:l.x,z:l.z,h:9+r()*3,v:r()<.6?2:0,w:1.1,c:[.98,.86,.88]}:{x:l.x,z:l.z,h:24+r()*12,v:3,w:.42+r()*.12,c:[c*.8,c*.9,c*.8]});}
   /* óriáscédrusok: magas, csupasz törzs, fent lapos lombemeletek */
   for(let k=0;k<150;k++){const q=(r()-.5)*760,g=r()<.5?-1:1;if(g===sg&&q>-175&&q<62)continue;const o=6+Math.pow(r(),1.5)*42,l=C.sideSpot(T.s2(s+q),g,E+o);if(T.ut(l.x,l.z)[0]<E+5.4||!T.foglalt.every(f=>(f.x-l.x)**2+(f.z-l.z)**2>(f.r+1.5)**2))continue;const c=.72+r()*.25;SZ.push({x:l.x,z:l.z,h:23+r()*11,v:3,w:.40+r()*.10,c:[c*.62,c*.68,c*.60]});}}
  szor(NS.part-1900,NS.part-150,40,30,260);for(let s=NS.part-900;s<NS.part-60;s+=15)for(const sg of[-1,1])if(zaj(s*.007,sg*3+9)>.52)fa(s+r()*8,sg,7+r()*10,7.5+r()*3,r()<.4?2:1);
  /* ---------- Sindzsuku: kivilágított cseresznyesor a járda szélén ---------- */
  for(let s=NS.neon-300;s<NS.neonvege+250;s+=15.5)for(const sg of[-1,1])if(!ATKELO.some(a=>Math.abs(a-s)<9))fa(s,sg,4.9,6.4+r()*1.2,r()<.6?2:0,.80,1);
  /* ---------- Aszakusza: sárkányok, dobemelvények, templomkapu, árusok ---------- */
  {const A=NS.asakusa,o={eros:1,ter:2,at:6};ut("n_sarkany",A+150,-1,6.6,{...o,f:Math.PI-.62,s:1.5});ut("n_sarkany",A+262,1,7,{...o,f:Math.PI+.35,s:1.4});ut("n_sarkany",A+335,-1,7,{...o,f:Math.PI-.3,s:1.4});ut("n_sarkany",A+500,1,7,{...o,f:Math.PI+.3,s:1.45});for(const[q,g]of[[150,-1],[262,1],[335,-1],[500,1]])for(const e of[-24,-14,14,24]){const w=C.sideSpot(T.s2(A+q+e),g,E+11);T.foglalt.push({x:w.x,z:w.z,r:7});};ut("n_yagura",A+205,1,5.4,{...o,s:1.2});ut("n_yagura",A+415,-1,7,o);ut("n_kapu_r",A+80,1,8,o);ut("n_templom_a",A+80,1,34,{...o,y:.4});ut("n_pagoda",A+240,1,24,{...o,y:.3,s:1.25});ut("n_templom_a",A+178,-1,25,{...o,y:.4,s:1.15});ut("n_templom_a",A+620,-1,14,{...o,y:.4});
   for(let s=A-120;s<NS.asakusavege+170;s+=5.4)for(const sg of[-1,1]){const p=C.sideSpot(s,sg,E+7.6);if(r()<.90&&szab(p.x,p.z,1.7)){T.foglalt.push({x:p.x,z:p.z,r:2});T.yatai.push({x:p.x,z:p.z,rot:p.rot,s});}}
   sor(A-190,NS.asakusavege+220,1,13,2.5);sor(A-190,NS.asakusavege+220,-1,13,2.5);for(let s=A-160;s<NS.asakusavege+200;s+=21)for(const sg of[-1,1])fa(s+r()*3,sg,10.6,7+r()*1.6,r()<.6?2:0,.85,1);}
  /* ---------- célegyenes ---------- */
  lelato([NS.cel-250,NS.cel-190,NS.cel-130,NS.cel-70,NS.cel+60],-1);lelato([NS.cel-160,NS.cel-100,NS.cel+60],1);
  for(let s=NS.celegyenes-260;s<L-40;s+=9.5)for(const sg of[-1,1])fa(s+r()*2,sg,T.lelato.some(([a,g])=>g===sg&&Math.abs(a-s)<44)?24:6.5+r()*2,7.6+r()*1.8,r()<.62?2:0,.95);
  /* nevezetes tornyok: Tokyo Tower a célegyenes tengelyében, Skytree Aszakusza mögött, óriáskerék Yokohamában */
  {const m=pl(NS.cel),x=m.pos.x+m.tan.x*620+m.side.x*30,z=m.pos.z+m.tan.z*620+m.side.z*30;T.ttorony={x,y:T.racs(x,z)-.5,z,rot:.4,s:1.25};T.foglalt.push({x,z,r:44});
   const n=pl(NS.asakusavege-60),X=n.pos.x+n.tan.x*760-n.side.x*330,Z=n.pos.z+n.tan.z*760-n.side.z*330;T.skytree={x:X,y:T.racs(X,Z)-.5,z:Z,rot:0,s:1};T.foglalt.push({x:X,z:Z,r:34});
   const b=pl(NS.baybridgevege+60),t=[b.pos.x+b.tan.x*330-b.side.x*150,b.pos.z+b.tan.z*330-b.side.z*150];T.kerek={x:t[0],y:Math.max(T.racs(...t),1)-.5,z:t[1],rot:Math.atan2(-b.tan.x,-b.tan.z)+.25,s:1.05};T.foglalt.push({x:t[0],z:t[1],r:30});}
  T.torm=()=>0;
}
const rajz=(b,h,fn)=>{const c=document.createElement("canvas");c.width=b;c.height=h;fn(c.getContext("2d"),b,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;};
/* a kapuk címere: aranykeretes sötét pajzs, fém betűkkel */
const cimer=(x,b,h,al)=>{const ut=k=>{const X=q=>b/2+(q-b/2)*k,Y=q=>h/2+(q-h/2)*k;x.beginPath();[[512,14],[610,92],[930,120],[1004,86],[960,214],[994,330],[918,470],[690,520],[512,626],[334,520],[106,470],[30,330],[64,214],[20,86],[94,120],[414,92]].forEach(([p,q],i)=>i?x.lineTo(X(p),Y(q)):x.moveTo(X(p),Y(q)));x.closePath();};
  const ar=(a,b)=>{const g=x.createLinearGradient(0,a,0,b);g.addColorStop(0,"#fff2c0");g.addColorStop(.35,"#e2a93c");g.addColorStop(.52,"#8a5312");g.addColorStop(.68,"#f0c25a");g.addColorStop(1,"#6e3f0c");return g;};
  ut(1);x.fillStyle=ar(0,h);x.fill();ut(.955);x.fillStyle="#1a0f0c";x.fill();ut(.93);x.fillStyle="#a8141c";x.fill();ut(.90);{const g=x.createRadialGradient(b/2,h*.45,40,b/2,h*.5,b*.5);g.addColorStop(0,"#3a3433");g.addColorStop(1,"#121113");x.fillStyle=g;x.fill();}
  x.textAlign="center";x.textBaseline="middle";const ir=(t,y,m,w,f)=>{x.font="italic 900 "+m+"px Arial, sans-serif";x.lineJoin="round";x.lineWidth=m*.13;x.strokeStyle="#0a0808";x.strokeText(t,b/2,y,w);x.fillStyle=f;x.fillText(t,b/2,y,w);};ir("GRAND PRIX",200,104,640,ar(150,250));ir("NIPPON",328,184,780,ar(240,410));ir("— "+al+" —",456,62,420,"#f6e9cc");};
const A={};const any=(k,f)=>A[k]||(A[k]=tart(f()));
const horgany=()=>any("h",()=>new THREE.MeshStandardMaterial({color:0xaab0b4,roughness:.40,metalness:.6,side:THREE.DoubleSide})),feher=()=>any("fk",()=>new THREE.MeshStandardMaterial({color:0xd9dcda,roughness:.55,side:THREE.DoubleSide})),
 falko=()=>any("tk",()=>new THREE.MeshStandardMaterial({map:kep("kofal"),normalMap:kep("kofal-n",false),color:0x9d9f8e,roughness:.95,side:THREE.DoubleSide})),kofal=()=>any("tf",()=>new THREE.MeshStandardMaterial({map:kep("kofal"),normalMap:kep("kofal-n",false),color:0xb9b9b4,roughness:.95,side:THREE.DoubleSide})),beton=()=>any("bt",()=>new THREE.MeshStandardMaterial({map:kep("concrete"),color:0xc4c4c0,roughness:.86,side:THREE.DoubleSide}));
const MARKA=[["GRAND PRIX NIPPON","#b5101c","#ffffff","#ffffff"],["VELTRA","#0d1014","#ffffff","#c8202c"],["OKTAN+","#f1efe9","#c8202c","#111111"],["STRADA","#16181b","#e8c020","#e8c020"],["TOKYO NEON GP","#1a0b33","#ff4fc0","#2fd6ff"],["HELIX","#062f22","#7dffb0","#7dffb0"],["VOLTRIC","#14123a","#b58cff","#b58cff"],["HENRISLABS","#101318","#ff0000","#ff0000"]];
export function sok(C,g,m,l,tv,nev,arny,szin){const D=new THREE.Object3D();C.putCells(l,q=>{const o=new THREE.InstancedMesh(g,m,q.length);q.forEach((p,i)=>{D.position.set(p.x,p.y,p.z);D.rotation.set(p.rx||0,p.rot||0,p.rz||0,"YXZ");D.scale.set(p.sx||p.s||1,p.sy||p.s||1,p.sz||p.s||1);D.updateMatrix();o.setMatrixAt(i,D.matrix);if(szin)o.setColorAt(i,szin(p));});o.name=nev;o.castShadow=!!arny&&!C.low;o.receiveShadow=true;o.userData.noMerge=true;o.computeBoundingSphere();return o;},tv);}
export async function berendez(C,T){
  const{sideSpot,sampleAt,W,low,curv,signedCurv,segLen,N}=C,E=W/2,r=C.rng(0x4e5122),nep=[],ern=[],St=C.stats.dolomiti;
  const hely=(s,sg,o)=>{const p=sideSpot(T.s2(s),sg,o);p.y=T.talaj(T.s2(s),sg,o);return p;};
  for(const f of T.szakura)f.y=T.fold(f.x,f.z)-.12-(f.me||0);
  /* ---------- épületek ---------- */
  const cs={};for(const h of T.haz)(cs[h.n]||(cs[h.n]=[])).push(h);
  /* a két nagy szobor kőlépcsője az út felé néz: csak a padkáig érhet, nem futhat át az aszfalton */
  for(const[n,z0]of[["n_szam_all",8.6],["n_szam_terd",11.8]])for(const h of cs[n]||[]){const c=Math.cos(h.rot),q=Math.sin(h.rot),jo=z=>[-4.6,0,4.6].every(x=>T.ut(h.x+(x*c+z*q)*h.s,h.z+(z*c-x*q)*h.s)[0]>E+2);
    let z=z0;while(z<27&&jo(z+.3))z+=.3;modellVag(n,z);modellVag(n+"_lod1",z);}
  for(const n in cs)if(C.hasModel(n)){const k=C.hasModel(n+"_lod1");C.putCells(cs[n],q=>C.modelMesh(n,q,k?{kozel:HAZ.includes(n)?(low?2:5):1,tav:HAZ.includes(n)?(low?45:130):low?130:340,shadow:!low}:{shadow:!low}),HAZ.includes(n)?(low?800:1700):3600);}
  for(const[n,l,t]of[["n_ttorony",[T.ttorony],9000],["n_skytree",[T.skytree],9000],["n_kerek_o",[T.kerek],5000],["n_torii",T.torii,1500]])if(C.hasModel(n))for(const p of l)C.rangedAdd(C.modelMesh(n,[p],{shadow:!low&&n==="n_torii",...(C.hasModel(n+"_lod1")?{kozel:1,tav:160}:{})}),t);
  /* a kivilágított tornyok és sárkányok saját festésük színében derengenek éjjel */
  const fenyes=new Set();C.G.traverse(o=>{if(o.isMesh&&/^uj-n_(ttorony|skytree|kerek_o|sarkany|kapu|szam_|pagoda|torii|szentely|templom|kapu_r|yagura)/.test(o.name)&&o.material.map&&!/led_/.test(o.material.name))fenyes.add([o.material,/ttorony/.test(o.name)?1.71:/skytree/.test(o.name)?1.6:/sarkany/.test(o.name)?.50:/kerek/.test(o.name)?.6:/szam_/.test(o.name)?.16:.30]);if(o.isMesh&&/^uj-n_szam/.test(o.name)&&!o.material.userData.szobor){o.material.userData.szobor=1;const te=/terd/.test(o.name);o.material.roughness=te?.86:.50;o.material.metalness=te?.05:.35;if(o.material.map)o.material.color.setRGB(...(te?[1.45,1.45,1.30]:[1.40,1.28,1.05]));if(!/aranyf/.test(o.material.name))szoborAnyag(o.material,te?1:0,te?5.85:6.65);}});
  const fl=[...fenyes].filter(([m],i,a)=>a.findIndex(q=>q[0]===m)===i);for(const[m,k]of fl){m.emissiveMap=m.map;m.emissive.setRGB(...(k>1.7?[1.5,.34,.055]:k===1.6?[.85,.62,1.35]:[1,1,1]));m.needsUpdate=true;}
  /* a sárkányok papírja belülről kap fényt */
  C.G.traverse(o=>{if(!o.isMesh||!o.material.map||o.material.userData.reszlet)return;if(/^uj-n_sarkany/.test(o.name))nebutaAnyag(o.material);});C.anims.push(()=>{const n=propU.night.value;for(const[m,k]of fl)m.emissiveIntensity=(k>1.7?.95:k)*Math.max(0,n-.25)/.75;});
  St.hazak=T.haz.length;await C.szunet();if(!C.el())return;
  /* ---------- rajt- és célkapu ---------- */
  for(const s of[RA,NS.cel]){const m=sampleAt(s),rot=Math.atan2(-m.tan.x,-m.tan.z);if(C.hasModel("n_kapu"))C.rangedAdd(C.modelMesh("n_kapu",[{x:m.pos.x,y:m.pos.y,z:m.pos.z,rot}],{shadow:!low,kozel:1,tav:260}),2200);
   const g=new THREE.Group();g.position.copy(m.pos);g.rotation.y=rot;g.name="uj-rajtkapu";g.userData.noMerge=true;C.G.add(g);
   if(s===RA){JEL.length=0;const k=new THREE.CircleGeometry(.27,20),h=new THREE.Mesh(new THREE.BoxGeometry(4.6,1.5,.3),any("jh",()=>new THREE.MeshStandardMaterial({color:0x101114,roughness:.5})));h.position.set(0,6.55,1.25);h.userData.noMerge=true;g.add(h);
    for(let i=0;i<5;i++){const lm=new THREE.MeshStandardMaterial({color:0x3a0303,roughness:.3,emissive:0xff0000,emissiveIntensity:0});JEL.push(lm);for(const y of[6.88,6.22]){const l=new THREE.Mesh(k,lm);l.position.set(-1.72+i*.86,y,1.42);l.userData.noMerge=true;g.add(l);C.floodHeads.push(l);}}nipponJel(0);}
   else{const cb=any("cb",()=>new THREE.MeshStandardMaterial({map:rajz(512,64,(x)=>{for(let i=0;i<32;i++)for(let j=0;j<4;j++){x.fillStyle=(i+j)%2?"#0c0d10":"#f4f2ec";x.fillRect(i*16,j*16,16,16);}}),roughness:.55,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3})),l=new THREE.Mesh(new THREE.PlaneGeometry(W,2.2),cb);l.rotation.x=-Math.PI/2;l.position.y=.055;l.userData.noMerge=true;l.receiveShadow=true;g.add(l);}}
  for(const[s,al]of[[RA,"FUJI"],[NS.cel,"TOKYO"]]){const m=sampleAt(s),rot=Math.atan2(-m.tan.x,-m.tan.z),mt=any("cim"+al,()=>{const t=rajz(1024,640,(x,b,h)=>cimer(x,b,h,al)),q=new THREE.MeshStandardMaterial({map:t,transparent:false,alphaTest:.5,roughness:.42,metalness:.15,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.12});C.anims.push(()=>{q.emissiveIntensity=.12+.62*propU.night.value;});return q;}),g=new THREE.Group();g.position.copy(m.pos);g.rotation.y=rot;for(const e of[0,1]){const o=new THREE.Mesh(new THREE.PlaneGeometry(10.4,6.5),mt);o.rotation.y=e*Math.PI;o.position.set(0,11.3,e?-1.95:1.95);o.userData.noMerge=true;g.add(o);}g.name="nippon-cimer";g.userData.noMerge=true;C.rangedAdd(g,1500);}
  T.lelato.forEach(([s,sg],i)=>{const p=sideSpot(T.s2(s),sg,E+7.4),q=buildStand({w:56,kind:"lelato_a",trim:i%2?0xb5101c:0xe8e6e0,fill:.95,banner:C.bannerTex(["GP NIPPON","VELTRA","HELIX","OKTAN+","VOLTRIC"][i%5],"#b5101c","#ffffff")},r);q.position.set(p.x,p.y-.1,p.z);q.rotation.y=p.rot;q.name="nippon-lelato";q.traverse(o=>{o.userData.noMerge=true;});C.rangedAdd(q,900);});
  /* sziklás domb a tóparti szobor lábánál */
  for(const k of[0,1,2])sok(C,tomb(k+3,low?2:4),hegyAnyag(low),T.szirt.filter(q=>q.k===k).map(q=>({...q,y:T.fold(q.x,q.z)+q.s*.12,sx:q.s*1.2,sy:q.s*.95,sz:q.s})),low?500:1100,"nippon-szirt",1);
  /* ---------- lámpások, árusok ---------- */
  T.feny=[];if(C.hasModel("n_lampas")){const l=T.lampas.map(p=>({x:p.x,y:T.talaj(p.s,p.sg,E+3.5)-.03,z:p.z,rot:p.rot,s:p.m}));C.putCells(l,q=>C.modelMesh("n_lampas",q,{kozel:low?3:12,tav:70,shadow:!low}),520);for(const p of l)T.feny.push([p.x,p.y+2.05*p.s,p.z,1.,.55,.20,2.6,1]);}
  if(C.hasModel("n_yatai")){const l=T.yatai.map(p=>({...p,s:1,y:sampleAt(p.s).pos.y+.12}));C.putCells(l,q=>C.modelMesh("n_yatai",q,{kozel:low?2:8,tav:60,shadow:!low}),520);for(const p of l)T.feny.push([p.x+Math.sin(p.rot)*1.2,p.y+2.2,p.z+Math.cos(p.rot)*1.2,1.,.60,.26,3.4,0]);}
  /* ---------- korlátok ---------- */
  const rajt=s=>s<RA+260,falu=s=>s<2300||Math.abs(s-NS.ashi-350)<220;
  const mi=(s,sg)=>{const i=Math.min(N-1,Math.round(s/segLen)),kul=curv[i]>.0065&&(signedCurv[i]>0?1:-1)===sg;if(viad(s)||s>VIAD[1]-1&&s<NS.neon-330)return"";if(varos(s))return s>NS.asakusa-200&&s<NS.asakusavege+230?"":"b";if(Math.abs(s-NS.szentely)<330)return kul?"k":T.szelv(s,sg).up<-1?"k":"";if(rajt(s)||alagut(s)||szerp(s))return"s";const v=T.szelv(s,sg);if(tav(...(p=>[p.x,p.z])(sideSpot(s,sg,E+30)))[0]>-6)return"s";if(kul||v.up<-1.2)return"s";return"";};
  const kar=[],szakasz=(k,f)=>{for(const sg of[-1,1]){const V=[];for(let q=0;q<L-2;q+=9.75)V.push(mi(q,sg));for(let i=1;i<V.length-1;i++)if(!V[i]&&V[i-1]&&V[i+1])V[i]=V[i-1];for(let i=0;i<V.length;){let j=i;while(j<V.length&&j-i<14&&V[j]===V[i])j++;if(V[i]===k)f(i*9.75,Math.min(L-1,j*9.75),sg);i=j;}}};
  szakasz("s",(a,e,sg)=>{huzott(C,a,e,sg,[[E+2.36,.38],[E+2.28,.46],[E+2.36,.54],[E+2.36,.58],[E+2.28,.66],[E+2.36,.74]],alagut(a)||szerp(a)?feher():horgany(),{name:"nippon-korlat",tav:low?420:760,lep:4.9});for(let q=a;q<e;q+=3.25)kar.push(sideSpot(q,sg,E+2.5));});
  szakasz("k",(a,e,sg)=>huzott(C,a,e,sg,[[E+2.45,-.5],[E+2.38,.70],[E+2.30,.72],[E+2.30,.88],[E+3.02,.88],[E+3.02,.72],[E+2.95,.70],[E+3.05,-1.6]],kofal(),{name:"nippon-mellved",tav:700,lep:4.9,uv:.32,zaj:.04}));
  szakasz("b",(a,e,sg)=>huzott(C,a,e,sg,[[E+2.10,-.1],[E+2.18,.30],[E+2.32,.98],[E+2.50,.98],[E+2.62,-.1]],beton(),{name:"nippon-betonfal",tav:900,lep:4.9,uv:.3}));
  {const g=new THREE.BoxGeometry(.11,1.05,.14);g.translate(0,.26,0);sok(C,g,horgany(),kar,300,"nippon-karo");}
  /* piros-fehér rázókő a kanyarok belső ívén és a kijáratnál, a neonkanyonig */
  {const l=[],g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute([-.42,0,-.5,.42,0,-.5,.30,.07,-.5,-.42,0,.5,.42,0,.5,.30,.07,.5],3));g.setIndex([0,3,2,2,3,5,2,5,1,1,5,4]);g.rotateY(Math.PI/2);g.computeVertexNormals();
   for(let i=2,k=0;i<N-2;i++){const s=i*segLen;if(viad(s)||szerp(s)||s<RA+260||s>NS.neon-340)continue;const c=curv[i];if(c<.0052)continue;const bel=signedCurv[i]>0?-1:1;for(let q=0;q<segLen-.4;q+=1.22,k++)for(const sg of c>.012?[bel,-bel]:[bel]){const p=sideSpot(s+q,sg,E+.40);l.push({x:p.x,y:p.y+.012,z:p.z,rot:p.rot,sx:1.24,sy:1,sz:1,k:Math.floor((s+q)/2.44)%2,sg});}}
   const pr=new THREE.Color(.62,.028,.022),fh=new THREE.Color(.80,.79,.76);St.razoko=l.length;sok(C,g,any("rk",()=>new THREE.MeshStandardMaterial({color:0xffffff,roughness:.62,side:THREE.DoubleSide})),l,low?180:420,"nippon-razoko",0,p=>p.k?pr:fh);}
  /* rajt: kő támfal a jobb oldalon a lelátók után, tetején kerítés és nézők; a szentély terasza alatt mohás kőfal */
  const s0k=a=>a<RA+20;for(const[a,b,sg,h]of[[RA+12,RA+335,1,2.3],[T.szam2.s-88,T.szam2.s+44,T.szam2.sg,4.6],[NS.szamuraj-24,NS.szamuraj+88,1,2.4]]){let e1=1;huzott(C,a,b,sg,q=>{const k=e1?1:Math.min(1,Math.min(q-a,b-q)/9),y=-.3+k*(h+.3);e1=0;return[[E+3.2,-.6],[E+3.42,y],[E+4.1,y+.03],[E+4.15,-1]];},falko(),{name:"nippon-tamfal",tav:800,lep:3.2,uv:.24});
   if(s0k(a))continue;/* kő mellvéd oszlopokkal a fal tetején */
   const os=[],f=q=>[E+3.75,-.3+Math.min(1,Math.min(q-a,b-q)/9)*(h+.3)];for(const[y0,y1]of[[.78,.92],[.36,.46]])huzott(C,a+9,b-9,sg,[[E+3.66,h+y0],[E+3.66,h+y1],[E+3.86,h+y1],[E+3.86,h+y0]],falko(),{name:"nippon-tamfal",tav:500,lep:4.9,uv:.24});for(let q=a+9;q<=b-9;q+=2.4){const p=sideSpot(q,sg,f(q)[0]);os.push({x:p.x,y:p.y+f(q)[1],z:p.z,rot:p.rot,s:1});}const g=new THREE.BoxGeometry(.24,1.1,.24);g.translate(0,.55,0);sok(C,g,falko(),os,320,"nippon-mellvedoszlop",1);}
  /* járda és burkolat a városban */
  for(const sg of[-1,1])for(let a=NS.neon-330;a<L-4;a+=130)huzott(C,a,Math.min(L-2,a+130),sg,[[E+2.0,.0],[E+2.66,.10],[E+2.72,.15],[E+19,.17]],any("jd",()=>new THREE.MeshStandardMaterial({map:kep("concrete"),color:0x55565a,roughness:.40,side:THREE.DoubleSide})),{name:"nippon-jarda",tav:900,lep:4.9,uv:.25});
  await C.szunet();if(!C.el())return;
  /* ---------- nézők ---------- */
  const kd=low?.42:1,allo=(s,sg,o,row=2)=>{s=T.s2(s);const p=hely(s,sg,o),y0=sampleAt(s).pos.y;if(varos(s))p.y=y0+.16;if(sg>0&&s>RA+14&&s<RA+332){if(o<E+5)return;p.y=T.fold(p.x,p.z);}if(Math.abs(p.y-y0)>9||tav(p.x,p.z)[0]>-3||!varos(s)&&p.y<y0-1.3&&tav(p.x,p.z)[0]>-40||!T.szabad(p.x,p.z,.3)||T.ut(p.x,p.z)[0]<E+3.1)return;nep.push({x:p.x,y:p.y,z:p.z,row});if(s>NS.neon-300&&s<NS.neonvege+260&&r()<.40)ern.push({x:p.x+(r()-.5)*.2,y:p.y+1.72+r()*.22,z:p.z,rot:r()*6.28,rx:(r()-.5)*.2,s:.85+r()*.25,c:Math.floor(r()*8)});};
  const tomeg=(a,b,n,k=.5,m=5)=>{for(let i=0;i<n*kd;i++)allo(a+(r()+r()-1)*b,r()<k?1:-1,E+(m>3?4.6:3.3)+Math.pow(r(),2)*m,r()<.75?2:4);};
  for(let i=0;i<520*kd;i++){const q=r();allo(RA+22+r()*300,1,E+5.3+q*q*17,r()<.75?2:4);}tomeg(RA+170,240,420,.2,6);tomeg(RA+500,500,380,.5);tomeg(NS.fujiyoshida,400,260);tomeg(NS.turnpike-330,170,170);tomeg(NS.turnpikevege+440,130,130);tomeg(NS.ashi+320,200,180);tomeg(NS.szamuraj-210,120,150,.8);tomeg(NS.szentely-260,90,110,.5);tomeg(NS.part-500,300,120);
  tomeg((NS.neon+NS.neonvege)/2,(NS.neonvege-NS.neon)*.62,1500,.5,2.6);tomeg((NS.asakusa+NS.asakusavege)/2,430,1500,.5,3);tomeg(NS.cel-150,400,900,.5,3);
  for(let i=0;i<N;i+=2){const s=i*segLen;if(viad(s)||curv[i]<.021||r()>.55)continue;const sg=signedCurv[i]>0?1:-1;for(let k=0;k<4*kd;k++)allo(s+r()*9,sg,E+4.2+Math.pow(r(),1.6)*7);}
  C.putCrowd(nep,37);St.nep=nep.length;
  /* esernyők a neonkanyonban */
  {const g=new THREE.ConeGeometry(.56,.26,10,1,true),K=[0x15161a,0x15161a,0x8f979c,0x7a1a22,0x1b2238,0xa59aa3,0x16181c,0x3a4046].map(h=>new THREE.Color(h));sok(C,g,any("er",()=>new THREE.MeshStandardMaterial({color:0xffffff,roughness:.28,side:THREE.DoubleSide})),ern,300,"nippon-esernyo",0,p=>K[p.c]);St.esernyo=ern.length;}
  /* papírzászlók a nézők kezében: fehér alapon piros korong */
  {const l=nep.filter((p,i)=>i%5===0&&T.ut(p.x,p.z)[1]*segLen<NS.neon-400||i%9===0),g=new THREE.PlaneGeometry(.62,.42,3,1);g.translate(.33,0,0);const m=any("zz",()=>{const q=new THREE.MeshStandardMaterial({map:rajz(96,64,(x,b,h)=>{x.fillStyle="#f7f5f0";x.fillRect(0,0,b,h);x.fillStyle="#c4061c";x.beginPath();x.arc(b/2,h/2,18,0,7);x.fill();}),roughness:.85,side:THREE.DoubleSide});q.onBeforeCompile=s=>{s.uniforms.uT=propU.time;s.vertexShader="uniform float uT;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n {float f=uT*7.+instanceMatrix[3].x*3.;transformed.z+=position.x*.35*sin(position.x*6.-f);transformed.y+=.16*sin(f*.7);}");};q.customProgramCacheKey=()=>"nipzaszlo";return q;});sok(C,g,m,l.map(p=>({x:p.x,y:p.y+2.05,z:p.z,rot:r()*6.28})),240,"nippon-zaszlo");}
  await C.szunet();if(!C.el())return;
  /* ---------- védőháló, hirdetősor, pályabírók ---------- */
  const shim={...C,stats:{garda:St}},Tsh={...T,szelv:(s,sg)=>({...T.szelv(s,sg),e:{cl:0}})};
  epitHalo(shim,Tsh,{kell:(s,sg,kul)=>viad(s)||alagut(s)||s>L-60?0:s<RA+330&&s>40&&sg>0?1:s>NS.cel-280&&s<NS.cel+90?1:s>NS.neon-280&&s<NS.neonvege+200?1:s>NS.asakusa-120&&s<NS.asakusavege+160?1:0,tabla:()=>true,anyag:any("tb",()=>markaAnyag(MARKA))});
  {const p=[],u=[],ix=[];for(const[a,b,sg,d]of[[RA-240,RA+4,1,1.95],[RA+40,RA+330,-1,1.95],[NS.neon-300,NS.asakusa-210,1,1.98],[NS.neon-300,NS.asakusa-210,-1,1.98],[NS.asakusavege+240,L-30,1,1.98],[NS.asakusavege+240,L-30,-1,1.98]])for(let s=a;s<b;s+=3.9){const v=p.length/3,n=Math.floor(s/3.9),k=varos(s)?[4,1,0,5,4,6,2,7][n%8]:(n*5+3)%8;for(const[q,h]of[[s+.05,.08],[s+3.85,.08],[s+.05,.96],[s+3.85,.96]]){const m=sampleAt(T.s2(q)),l=sg*(E+d+h*.13);p.push(m.pos.x+m.side.x*l,m.pos.y+C.bankY(m.idx,sg*(E+2))+h,m.pos.z+m.side.z*l);}u.push(sg>0?1:0,1-(k+1)/8,sg>0?0:1,1-(k+1)/8,sg>0?1:0,1-k/8,sg>0?0:1,1-k/8);sg<0?ix.push(v,v+1,v+2,v+1,v+3,v+2):ix.push(v,v+2,v+1,v+1,v+2,v+3);}
   const q=new THREE.BufferGeometry();q.setAttribute("position",new THREE.Float32BufferAttribute(p,3));q.setAttribute("uv",new THREE.Float32BufferAttribute(u,2));q.setIndex(ix);q.computeVertexNormals();const o=new THREE.Mesh(q,any("tb"));o.name="nippon-reklam";o.userData.noMerge=true;C.G.add(o);}
  C.foglalt=T.foglalt;C.alag=()=>false;C.tiltott=viad;birok({...C,stats:{garda:St}},Tsh);
  /* ---------- átkelők, nyíltáblák, gumifal, helységtáblák ---------- */
  {const p=[],ix=[];for(const a of ATKELO)for(let k=-5;k<=5;k++){const v=p.length/3;for(const[q,l]of[[a-2.4,k-.27],[a+2.4,k-.27],[a-2.4,k+.27],[a+2.4,k+.27]]){const m=sampleAt(T.s2(q));p.push(m.pos.x+m.side.x*l,m.pos.y+C.bankY(m.idx,l)+.045,m.pos.z+m.side.z*l);}ix.push(v,v+1,v+2,v+1,v+3,v+2);}
   const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();const o=new THREE.Mesh(g,any("zb",()=>new THREE.MeshStandardMaterial({color:0xe6e6e2,roughness:.5,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3})));o.name="nippon-atkelo";o.receiveShadow=true;o.userData.noMerge=true;C.G.add(o);}
  const nyil=[],gumi=[];for(let i=0;i<N;i++){if(curv[i]<.019)continue;const s=i*segLen,sg=signedCurv[i]>0?1:-1;if(!viad(s)&&!szerp(s))for(const d of[0,2.44])gumi.push({...sideSpot(T.s2(s+d),sg,E+1.75),c:Math.floor(s/9)%2?0xc8202c:0xf0ece2});if(i%2===0){const p=sideSpot(s,sg,E+2.8);nyil.push({...p,y:p.y+1.72,sx:sg>0?-1:1});}}
  for(let s=NS.turnpike-250;s<NS.turnpikevege+400;s+=46)for(const sg of[-1,1]){const p=sideSpot(s,sg,E+2.75);nyil.push({...p,y:p.y+1.5,sx:sg>0?-1:1});}
  C.putCells(gumi,l=>C.propMesh("gumifal",l),330);
  sok(C,new THREE.PlaneGeometry(2.4,1.15),any("ny",()=>new THREE.MeshStandardMaterial({map:rajz(256,128,(x,b,h)=>{x.fillStyle="#f2c412";x.fillRect(0,0,b,h);x.fillStyle="#121316";for(let k=0;k<3;k++){const a=18+k*78;x.beginPath();x.moveTo(a,10);x.lineTo(a+34,10);x.lineTo(a+72,h/2);x.lineTo(a+34,h-10);x.lineTo(a,h-10);x.lineTo(a+38,h/2);x.fill();}}),roughness:.6,side:THREE.DoubleSide})),nyil,420,"nippon-nyil");
  {const m=any("ht",()=>new THREE.MeshStandardMaterial({map:kep("n-tabla"),roughness:.5}));[RA+470,NS.turnpike-380,NS.ashi-200,NS.szentely-260,NS.part-900,NS.part+120,0,0,NS.neon-250,NS.neon+700,NS.asakusa-170,NS.celegyenes].forEach((s,i)=>{if(!s)return;const p=hely(s,1,E+3.7),q=sampleAt(s),g=new THREE.PlaneGeometry(3.4,.85),u=g.attributes.uv;for(let k=0;k<4;k++)u.setXY(k,(i%4+u.getX(k))/4,.375-(Math.floor(i/4)+1-u.getY(k))/8);const o=new THREE.Mesh(g,m);for(const x of[-1.35,1.35]){const v=new THREE.Mesh(new THREE.BoxGeometry(.10,4.2,.10),horgany());v.position.set(x,-1.7,-.09);v.userData.noMerge=true;o.add(v);}o.position.set(p.x,q.pos.y+2.9,p.z);o.rotation.y=Math.atan2(-q.tan.x,-q.tan.z);o.name="nippon-tabla";o.userData.noMerge=true;const G=new THREE.Group();G.add(o);G.userData.noMerge=true;C.rangedAdd(G,420);});}
  /* narancs felezővonal a hegyi úton: szaggatott, a Turnpike-on folytonos kettős */
  {const p=[],ix=[],sav=(a,b,l,w)=>{const n=Math.max(1,Math.round((b-a)/4.9)),v0=p.length/3;for(let i=0;i<=n;i++){const m=sampleAt(a+(b-a)*i/n);for(const q of[l-w,l+w])p.push(m.pos.x+m.side.x*q,m.pos.y+C.bankY(m.idx,q)+.048,m.pos.z+m.side.z*q);}for(let i=0;i<n;i++){const v=v0+i*2;ix.push(v,v+1,v+2,v+1,v+3,v+2);}};
   for(let s=RA+420;s<NS.part-40;s+=98){const e=Math.min(NS.part-40,s+98);if(szerp(s)||szerp(e))continue;if(alagut(s)||Math.abs(s-NS.szentely)<900){sav(s,e,-.17,.07);sav(s,e,.17,.07);}else for(let q=s;q<e-6;q+=12)sav(q,q+6,0,.075);}
   const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();const o=new THREE.Mesh(g,any("nv",()=>{const m=new THREE.MeshStandardMaterial({color:0xd88016,roughness:.7,side:THREE.DoubleSide,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});/* kopott festék: a szemcsékben és foltokban átüt az aszfalt */m.onBeforeCompile=s=>{s.uniforms.tKo={value:kep("concrete")};s.vertexShader="varying vec2 vK;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vK=position.xz;");s.fragmentShader="uniform sampler2D tKo;varying vec2 vK;\n"+s.fragmentShader.replace("#include <color_fragment>","{float a=dot(texture2D(tKo,vK*1.37).rgb,vec3(.33)),b=dot(texture2D(tKo,vK.yx*4.1).rgb,vec3(.33)),c=dot(texture2D(tKo,vK*.19).rgb,vec3(.33)),f=smoothstep(40.,8.,length(vViewPosition));diffuseColor.rgb*=mix(.92,.40+1.1*(a+b)*.9,f*.8);diffuseColor.a*=clamp(1.-f*(.55*smoothstep(.30,.19,a)+.45*smoothstep(.27,.17,b))-.35*smoothstep(.31,.24,c),0.,1.);}");};m.customProgramCacheKey=()=>"nipfelezo";return m;}));o.name="nippon-felezo";o.receiveShadow=true;o.userData.noMerge=true;C.G.add(o);}
}
