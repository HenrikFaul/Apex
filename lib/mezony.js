/* A versenymezőny: a tulaj három saját autómodellje tizenegy kitalált csapat festésében.
   A festés rajzolt vászon, és ugyanazzal a vetítéssel kerül az autóra, mint a mi csapatunk képe (lib/livery.js). */
import {MARKA} from "./marka.js";
import * as THREE from "three";
import {teamPaint} from "./livery.js";

export const SAJAT={veltra:"VELTRA R",kupe:"ALPENRING GT",apexgt:`${MARKA.nev} GT`};
/* név, alapszín, második szín, betűszín, rajtszám, minta */
const CSAPAT=[["NORDWALD","#eef1f4","#1546b8","#0b1c46",27,0],["OKTAN+","#ff6a13","#10182c","#ffffff",8,1],["STRADA","#ffcf0a","#141414","#141414",51,2],
["KAVOS","#0b8f86","#f4f4ee","#ffffff",14,0],["LAGUNA","#19b5e6","#ff3f8e","#ffffff",33,1],["ALPENRING","#0d6b34","#f2f2ec","#ffffff",96,2],
["TURAN","#7a0f1c","#e0b040","#ffe9b0",72,0],["VELTRA","#23262b","#a9f01c","#a9f01c",5,1],["SOLYOM","#5a24a8","#ff9a1f","#ffffff",63,2],
["KOMETA","#dfe3e8","#d81e2c","#a3101c",44,1],["VIHAR","#1d3f8f","#8fe3ff","#ffffff",19,0]];
const S=768,kesz=[];
function vaszon(i){
  if(kesz[i])return kesz[i];
  const [nev,a,b,f,szam,minta]=CSAPAT[i],c=document.createElement("canvas"),g=c.getContext("2d");c.width=c.height=S;g.scale(S/1024,S/1024);
  g.fillStyle=a;g.fillRect(0,0,1024,1024);g.textAlign="center";g.textBaseline="middle";
  const poly=(col,...p)=>{g.fillStyle=col;g.beginPath();p.forEach((q,k)=>k?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.fill();};
  const irat=(t,x,y,h,col,w)=>{g.fillStyle=col;g.font="italic 900 "+h+"px Arial,sans-serif";g.fillText(t,x,y,w);};
  const tabla=(x,y,r)=>{g.fillStyle="#fff";g.beginPath();g.roundRect(x-r*1.15,y-r,r*2.3,r*2,r*.3);g.fill();g.lineWidth=r*.09;g.strokeStyle="#111";g.stroke();g.fillStyle="#111";g.font="900 "+r*1.75+"px Arial,sans-serif";g.fillText(szam,x,y+r*.08,r*2);};
  for(const jobb of[1,0]){const y=jobb?0:256,X=x=>jobb?x:1024-x;                       // jobb oldalon az orr jobbra, bal oldalon balra néz
    if(minta===0){poly(b,[X(0),y+256],[X(0),y+92],[X(300),y+150],[X(620),y+214],[X(1024),y+232],[X(1024),y+256]);poly(f,[X(0),y+80],[X(0),y+92],[X(300),y+150],[X(620),y+214],[X(620),y+206],[X(300),y+138]);}
    if(minta===1){poly(b,[X(0),y],[X(330),y],[X(180),y+256],[X(0),y+256]);poly(b,[X(360),y],[X(392),y],[X(242),y+256],[X(210),y+256]);poly(b,[X(1024),y+190],[X(760),y+226],[X(240),y+226],[X(222),y+256],[X(1024),y+256]);}
    if(minta===2){poly(b,[X(0),y+130],[X(1024),y+168],[X(1024),y+190],[X(0),y+170]);poly(b,[X(0),y+182],[X(1024),y+198],[X(1024),y+206],[X(0),y+198]);poly(b,[X(0),y+226],[X(1024),y+226],[X(1024),y+256],[X(0),y+256]);}
    tabla(X(560),y+138,44);irat(nev,X(340),y+150,62,f,250);irat(`${MARKA.nev} CUP`,X(790),y+216,20,minta===0?"#fff":f,170);}
  const y=512,h=384,m=y+h/2;                                                              // felülnézet, orr jobbra
  if(minta===0){poly(b,[1024,m-34],[1024,m+34],[0,m+120],[0,m-120]);}
  if(minta===1){poly(b,[0,y],[300,y],[220,m],[300,y+h],[0,y+h]);poly(b,[1024,m-70],[1024,m+70],[860,m]);}
  if(minta===2){g.fillStyle=b;g.fillRect(0,m-62,1024,46);g.fillRect(0,m+16,1024,46);}
  g.save();g.translate(800,m);g.rotate(Math.PI/2);tabla(0,0,46);g.restore();g.save();g.translate(500,m);g.rotate(Math.PI/2);irat(nev,0,0,50,minta===2?f:f,250);g.restore();
  g.fillStyle=b;g.fillRect(0,984,1024,40);irat(nev,768,936,34,f,240);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.userData.shared=true;t.userData.alap=a;return kesz[i]=t;
}
/* Betöltéskor: a lámpák és a műanyag olyan nevet kapnak, amelyet a játék anyagbesorolása ismer */
const NEV={light_rear:"taillight",light_front:"headlight",light_indicator:"indicator",plastic_body:"muanyag"};
export function sajatElo(root){root.traverse(o=>{if(!o.isMesh)return;const m=o.material;if(/^paint$|^muanyag$|^plastic_body$/.test(m.name))o.name="merged_"+m.name;if(NEV[m.name])m.name=NEV[m.name];if(m.name==="muanyag")m.metalness=.3; /* a műanyag idom ne legyen króm */});}
export function mezonyFestes(group,i){
  const t=vaszon(i%CSAPAT.length),cs=new Map();
  teamPaint(group,m=>/^paint/.test(m.name||""),t,m=>{if(!cs.has(m))cs.set(m,m.clone());return cs.get(m);});
}
export const mezonyKepek=()=>kesz.filter(Boolean);
export const csapatSzin=i=>new THREE.Color(CSAPAT[i%CSAPAT.length][CSAPAT[i%CSAPAT.length][0]==="VELTRA"?2:1]).getHex();
