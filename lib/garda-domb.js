/* Garda: a valódi domborzat, a parttól mért távolság, az erdők, a valódi házak és a távoli falvak (assets/tex/garda.bin, készíti: scripts/props/garda_terep.py) */
import {RACS} from "./garda-adat.js";
let job=null;
const racs=(b,o,R)=>{const n=R.w*R.h,ki=[0,1].map(k=>{const d=new Int16Array(b,o+k*n*2,n),a=new Float32Array(n),m=k?.5:.1;for(let j=0;j<R.h;j++){let v=0;for(let i=0;i<R.w;i++){v+=d[j*R.w+i];a[j*R.w+i]=v*m;}}return a;});return{...R,mag:ki[0],sd:ki[1],vege:o+n*4};};
export const domborzat=()=>job||(job=(async()=>{
  const r=await fetch("./assets/tex/garda.bin");if(!r.ok)throw new Error("garda.bin: "+r.status);const b=await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const K=racs(b,0,RACS.k),F=racs(b,K.vege,RACS.t),n=RACS.haz,h=new Int16Array(b,F.vege,n*6),m=RACS.falu,f=new Int16Array(b,F.vege+n*12,m*2);
  const haz=Array.from({length:n},(_,i)=>({x:h[i]*.5,z:h[n+i]*.5,rot:h[2*n+i]*.001,l:h[3*n+i]*.1,w:h[4*n+i]*.1,templom:h[5*n+i]})),falu=Array.from({length:m},(_,i)=>[f[i]*.5,f[m+i]*.5]);
  {let o=F.vege+n*12+m*4;for(const R of[K,F]){const d=new Int8Array(b,o,R.w*R.h),a=R.erdo=new Float32Array(R.w*R.h);for(let j=0;j<R.h;j++){let v=0;for(let i=0;i<R.w;i++){v+=d[j*R.w+i];a[j*R.w+i]=v/31;}}o+=R.w*R.h;}}
  const be=(R,a,x,z)=>{const u=Math.min(R.w-1.001,Math.max(0,(x-R.x)/R.c)),v=Math.min(R.h-1.001,Math.max(0,(z-R.z)/R.c)),i=u|0,j=v|0,q=j*R.w+i,p=u-i,t=v-j;return(a[q]*(1-p)+a[q+1]*p)*(1-t)+(a[q+R.w]*(1-p)+a[q+R.w+1]*p)*t;};
  /* a közeli rács szélén 400 méteren át a távoliba megy át */
  const suly=(x,z)=>Math.min(1,Math.max(0,Math.min(x-K.x,z-K.z,K.x+(K.w-1)*K.c-x,K.z+(K.h-1)*K.c-z)/400)),ket=n=>(x,z)=>{const w=suly(x,z);return w>=1?be(K,K[n],x,z):w<=0?be(F,F[n],x,z):be(K,K[n],x,z)*w+be(F,F[n],x,z)*(1-w);};
  /* a lejtés a rács szomszédos pontjaiból */
  const lej=(x,z)=>{const R=suly(x,z)>.5?K:F,i=Math.min(R.w-2,Math.max(0,(x-R.x)/R.c|0)),j=Math.min(R.h-2,Math.max(0,(z-R.z)/R.c|0)),q=j*R.w+i,a=R.mag;return Math.hypot(a[q+1]-a[q]+a[q+R.w+1]-a[q+R.w],a[q+R.w]-a[q]+a[q+R.w+1]-a[q+1])/(2*R.c);};
  return{h:ket("mag"),sd:ket("sd"),erdo:ket("erdo"),lej,haz,falu};
})().catch(e=>{job=null;throw e;}));
