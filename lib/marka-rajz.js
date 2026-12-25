/* A név rárajzolása a képekre és modellekre: a kép üres táblát tartalmaz, a felirat betöltéskor kerül rá a lib/marka.js nevéből.
   Betű: assets/team/zen-dots.woff2 (Zen Dots, SIL OFL 1.1). */
import {MARKA} from "./marka.js";
const BETU="Marka,Arial,sans-serif",SANS="Arial,'Helvetica Neue',sans-serif";
export const betuKesz=(async()=>{try{const f=new FontFace("Marka","url(./assets/team/zen-dots.woff2)");await f.load();document.fonts.add(f);}catch(e){console.warn("A márkabetű nem tölthető be, alapbetű lesz helyette:",e.message);}})();
/* a sebességórás R jel a reklámtáblákhoz */
export const markaJel=new Image();markaJel.src="./assets/team/rossa-jel.webp";
/* egy sor a (x,y) közép köré, legfeljebb w széles és h magas */
function sor(g,t,x,y,w,h,font,suly=400){g.font=suly+" "+h+"px "+font;const q=g.measureText(t),k=Math.min(1,w/q.width);g.save();g.translate(x,y);g.scale(k,1);g.fillText(t,0,(q.actualBoundingBoxAscent-q.actualBoundingBoxDescent)/2);g.restore();return q.width*k;}
const neon=(g,rajz)=>{g.fillStyle=g.shadowColor="#fffaf0";for(const b of[30,14,5]){g.shadowBlur=b;rajz();}g.shadowBlur=0;};
const neonAllo=(g,w,h)=>{const b=[...MARKA.nev],n=b.length;neon(g,()=>b.forEach((c,i)=>sor(g,c,w/2,h*(.03+.94*(i+.5)/n),w*.98,Math.min(w*1.05,h*.72/n),BETU)));};
const neonFekvo=(g,w,h)=>{const s=MARKA.csapat.split(" "),n=s.length;neon(g,()=>s.forEach((t,i)=>sor(g,t,w/2,h*(i+.5)/n,w*.96,h*.84/n,BETU)));};
/* fehér molinó: fekete név piros utolsó betűvel, alatta az alcím */
const molino=(g,w,h)=>{const n=MARKA.nev,H=h*.72;g.font="900 "+H+"px "+SANS;const a=g.measureText(n.slice(0,-1)).width,b=g.measureText(n.slice(-1)).width,k=Math.min(1.25,w*.8/(a+b)),y=h*.36,x=w*.56-(a+b)*k/2;
  g.fillStyle="#c8141e";g.beginPath();g.moveTo(x-h*.42,h*.62);g.lineTo(x-h*.16,h*.1);g.lineTo(x-h*.02,h*.1);g.lineTo(x-h*.28,h*.62);g.fill();
  g.save();g.translate(x,y+H*.36);g.scale(k,1);g.textAlign="left";g.fillStyle="#16181b";g.fillText(n.slice(0,-1),0,0);g.fillStyle="#c8141e";g.fillText(n.slice(-1),a,0);g.restore();
  g.fillStyle="#16181b";sor(g,MARKA.alcim.toUpperCase(),w*.335,h*.84,w*.53,h*.15,SANS,700);};
const tabla=(g,w,h)=>{g.fillStyle="#a3161c";sor(g,MARKA.nev,w/2,h/2,w*.96,h*.86,SANS,700);};
/* név -> [forráskép szélessége, [[állás (canvas-mátrix), szélesség, magasság, rajz], ...]] */
const MEZO={
  neon:[2048,[[[1,0,0,1,1688,24],80,718,neonAllo],[[1,0,0,1,552,1058],432,186,neonFekvo]]],
  t_molino_b:[512,[[[0,-1,-1,0,342,472],434,142,molino]]],
  t_molino_b_lod1:[256,[[[-1,0,0,-1,210,159],198,64,molino]]],
  viztorony_lod1:[512,[[[-1,0,0,-1,186,112],36,14,tabla],[[0,-1,-1,0,390,282],36,14,tabla]]]
};
export const vanMarka=n=>n in MEZO;
/* a textúra képét feliratos vászonra cseréli */
export async function markaKep(t,nev){
  await betuKesz;const [W,mezok]=MEZO[nev],k=t.image,c=document.createElement("canvas");c.width=k.width;c.height=k.height;const g=c.getContext("2d"),s=k.width/W;g.drawImage(k,0,0);g.textAlign="center";
  for(const [m,w,h,rajz] of mezok){g.setTransform(...m.map(v=>v*s));g.save();rajz(g,w,h);g.restore();}
  t.image=c;t.needsUpdate=true;return t;
}
/* a rajttábla neve külön kis lapra kerül (a kártya átlátszó szélű, azt nem rajzoljuk újra) */
export function markaVaszon(w,h,szin="#ffffff"){const c=document.createElement("canvas");c.width=w;c.height=h;return{c,kesz:betuKesz.then(()=>{const g=c.getContext("2d");g.fillStyle="#060609";g.fillRect(0,0,w,h);g.textAlign="center";g.fillStyle=szin;sor(g,MARKA.nev,w/2,h/2,w*.94,h*.74,BETU);})};}
