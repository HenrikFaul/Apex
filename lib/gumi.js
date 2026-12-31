/* Felgumizott ideális ív: a sáv a jó vonalat követi (lib/iv.js), a féktávokon és a kanyarokban sötét, az egyenesekben halvány.
   Egy átlátszó szalag az úton; a rajz 7,5 m széles és 96 m hosszú darabot ábrázol. */
import * as THREE from "three";
import {ivAdat} from "./iv.js";
export const GUMI_SZ=7.5,GUMI_H=96;
export function gumiRajz(x,w,h,r){
  const pm=w/GUMI_SZ,ph=h/GUMI_H;x.clearRect(0,0,w,h);
  /* lágy alap: két széles, egymásba mosódó keréksáv, hosszában lassan változó erővel */
  const zaj=Array.from({length:12},()=>r());const z=v=>{const f=v*12,i=Math.floor(f),t=f-i,s=t*t*(3-2*t);return zaj[i%12]*(1-s)+zaj[(i+1)%12]*s;};
  for(let y=0;y<h;y+=4){const e=.75+.5*z(y/h),c=(z((y/h+.37)%1)-.5)*.35,g=x.createLinearGradient(0,0,w,0);
    for(let i=0;i<=24;i++){const m=(i/24-.5)*GUMI_SZ-c,a=(.27*Math.exp(-((m-.82)**2)/.42)+.27*Math.exp(-((m+.82)**2)/.42)+.10*Math.exp(-(m*m)/3.2))*e*Math.min(1,Math.min(i,24-i)/3);g.addColorStop(i/24,"rgba(9,9,11,"+a.toFixed(3)+")");}
    x.fillStyle=g;x.fillRect(0,y,w,4);}
  /* egyes nyomok: abroncsszéles, bordás, elvékonyodó végű sávok */
  for(let n=0;n<58;n++){const eros=n<9,ny=(r()+r()-1)*1.5,l=ph*(eros?7+r()*13:12+r()*34),y0=r()*h,ive=(r()-.5)*.9*pm,a=eros?.20+r()*.16:.05+r()*.06;
    for(const kere of eros&&r()<.35?[-.82]:[-.82,.82])for(let b=0;b<4;b++){const cx=w/2+(ny+kere+(b-1.5)*.062)*pm,lw=(.035+r()*.03)*pm;
      for(const d of[0,-h]){const g=x.createLinearGradient(0,y0+d,0,y0+d+l),s="rgba(7,7,9,";g.addColorStop(0,s+"0)");g.addColorStop(eros?.12:.3,s+a+")");g.addColorStop(.7,s+a*.9+")");g.addColorStop(1,s+"0)");
        x.strokeStyle=g;x.lineWidth=lw;x.beginPath();x.moveTo(cx,y0+d);x.quadraticCurveTo(cx+ive*.2,y0+d+l*.5,cx+ive,y0+d+l);x.stroke();}}}
}
/* hol dolgozik a gumi: féktáv (a kanyar előtt), kanyar, kigyorsítás. 0..1 mintánként */
function terheles(N,segLen,nyilt){
  const{gIv}=ivAdat(),v=new Float32Array(N),q=new Float32Array(N),kor=i=>nyilt?Math.max(0,Math.min(N-1,i)):((i%N)+N)%N;
  for(let i=0;i<N;i++)v[i]=Math.min(84,Math.sqrt(17/Math.max(gIv[i],1e-4)));
  for(let m=2;m--;)for(let i=N;i--;)v[i]=Math.min(v[i],Math.sqrt(v[kor(i+1)]**2+2*15*segLen));
  let u=v[0];for(let m=0;m<2;m++)for(let i=0;i<N;i++){u=Math.min(v[i],Math.sqrt(u*u+2*6*segLen));if(m)q[i]=u;}
  const e=new Float32Array(N);for(let i=0;i<N;i++){const a=(q[kor(i+1)]**2-q[i]**2)/(2*segLen);e[i]=Math.min(1,Math.max(a<-3?-a/15:a>2.5&&q[i]<45?.5:0,gIv[i]>.004?.62:0));}
  const n=Math.max(1,Math.round(14/segLen)),k=new Float32Array(N);let o=0;for(let i=-n;i<=n;i++)o+=e[kor(i)];for(let i=0;i<N;i++){k[i]=o/(2*n+1);o+=e[kor(i+n+1)]-e[kor(i-n)];}
  return k;
}
/* a szalag csúcsainak helye és ereje. o: {N, segLen, nyilt, szel: a szalag szélessége, i0, sub, cols} */
export function gumiSav(g,o){
  const{lat}=ivAdat(),k=terheles(o.N,o.segLen,o.nyilt),uv=g.attributes.uv,n=uv.count,c=new Float32Array(n*4),sorok=n/o.cols;
  for(let i=0;i<sorok;i++){const f=i/o.sub,a=(o.i0+Math.floor(f))%o.N,b=(a+1)%o.N,t=f-Math.floor(f),l=lat[a]*(1-t)+lat[b]*t,e=.34+.66*(k[a]*(1-t)+k[b]*t);
    for(let j=0;j<o.cols;j++){const q=i*o.cols+j;uv.setX(q,.5+((j/(o.cols-1)-.5)*o.szel-l)/GUMI_SZ);c.set([1,1,1,e],q*4);}}
  g.setAttribute("color",new THREE.BufferAttribute(c,4));
}
