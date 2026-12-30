/* GRAN PREMIO DELLE DOLOMITI — környezet: völgyek és hágók domborzata, út menti rézsűk, hegytömbök, falvak.
   A domborzat a Blender-szkriptek mellett készült magasságrácsból jön (assets/tex/dolomiti.bin), és az úthoz simul. */
import * as THREE from "three";
import {tukorkep} from "./tukorkep.js";
import {DS,DSZEKTOR,tengerszint} from "./dolomiti-palya.js";
import {sm,sav,zaj,fbm,U} from "./garda-kozos.js";
import {hegyAnyag,arany,DU} from "./dolomiti-kozos.js";
import {propU} from "./props.js";
import {hegyek} from "./dolomiti-hegyek.js";
import {novenyzet} from "./dolomiti-fak.js";
import {celNedv} from "./dolomiti-cel.js";
import {tervez,berendez,dolomitiJel,DOLOMITI_MODELLEK} from "./dolomiti-falu.js";
export {DOLOMITI_MODELLEK,dolomitiJel};
export {DS,DSZEKTOR,tengerszint};
/* ---------- Magasságrács: 20 m-es osztás, dm/2 pontosság; mellette az erdő sűrűsége ---------- */
const RACS={X0:-6400,Z0:-5120,CE:20,W:641,H:513};const racsJob={};
export const racsKi=nev=>{delete racsJob[nev];}; /* a rács memóriája felszabadul */
export const racs=(nev="dolomiti",G=RACS,szunet)=>racsJob[nev]||(racsJob[nev]=(async()=>{const r=await fetch("./assets/tex/"+nev+".bin");if(!r.ok)throw new Error(nev+".bin: "+r.status);
  const b=new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()),{W,H}=G,n=W*H,h=new Float32Array(n),e=new Uint8Array(b.buffer,2*n,n);let el=0;
  for(let j=0;j<H;j++){if(szunet&&!(j&15))await szunet();let v=0;for(let i=0;i<W;i++){const q=j*W+i,d=(b[q]|b[n+q]<<8)<<16>>16;if(!i){v=j?el+d:d;el=v;}else v+=d;h[q]=v/20-200;}}
  return{h,e,...G};})().catch(x=>{delete racsJob[nev];throw x;}));
/* helyek rácsa: a lista közben nőhet, a sorrend megmarad. rf: a hely sugara */
const helyRacs=(lista,xz,rf,CG=48)=>{const m=new Map();let n=0,forr=null;return(x,z,r=0)=>{const l=lista();if(l!==forr||l.length<n){m.clear();n=0;forr=l;}
  for(;n<l.length;n++){const f=l[n],[a,b]=xz(f),q=rf(f);for(let i=Math.floor((a-q)/CG);i<=Math.floor((a+q)/CG);i++)for(let j=Math.floor((b-q)/CG);j<=Math.floor((b+q)/CG);j++){const k=i*100003+j,c=m.get(k);c?c.push(f):m.set(k,[f]);}}
  if(!r)return m.get(Math.floor(x/CG)*100003+Math.floor(z/CG))||URES;const o=[];for(let i=Math.floor((x-r)/CG);i<=Math.floor((x+r)/CG);i++)for(let j=Math.floor((z-r)/CG);j<=Math.floor((z+r)/CG);j++){const c=m.get(i*100003+j);if(c)o.push(...c);}return o;};},URES=[];
export function tervezo(C,R){
  const {samples:P,N,segLen,trackLen:L}=C,W2=C.W/2,T={},{X0,Z0,CE,W,H,dy=0}=R;T.R=R;
  T.s2=C.nyilt?s=>Math.min(L-.01,Math.max(0,s)):s=>((s%L)+L)%L; /* nyílt pályán a vége nem kötődik az elejéhez */
  const bs=t=>{const u=1-t;return[u*u*u/6,(3*t*t*t-6*t*t+4)/6,(-3*t*t*t+3*t*t+3*t+1)/6,t*t*t/6];};
  T.racs=(x,z)=>{const f=Math.min(W-2.001,Math.max(1,(x-X0)/CE)),g=Math.min(H-2.001,Math.max(1,(z-Z0)/CE)),i=Math.floor(f),j=Math.floor(g),a=bs(f-i),b=bs(g-j);let y=0;for(let m=0;m<4;m++){const q=Math.min(H-1,j-1+m)*W+i-1;y+=b[m]*(a[0]*R.h[q]+a[1]*R.h[q+1]+a[2]*R.h[q+2]+a[3]*R.h[Math.min(q+3,W*H-1)]);}return y+dy;};
  T.erdo=(x,z)=>{const f=Math.min(W-1.001,Math.max(0,(x-X0)/CE)),g=Math.min(H-1.001,Math.max(0,(z-Z0)/CE)),i=Math.floor(f),j=Math.floor(g),u=f-i,v=g-j,q=j*W+i,e=R.e;return((e[q]*(1-u)+e[q+1]*u)*(1-v)+(e[q+W]*(1-u)+e[q+W+1]*u)*v)/255;};
  /* közeli útminták rácsa */
  const CG=48,RK=150,ko=new Map();
  const kozeli=(x,z)=>{const i=Math.floor(x/CG),j=Math.floor(z/CG),k=i*100003+j;let l=ko.get(k);if(l===undefined){l=[];const cx=(i+.5)*CG,cz=(j+.5)*CG,r=(RK+CG*.71)**2;for(let q=0;q<N;q+=2)if((P[q].x-cx)**2+(P[q].z-cz)**2<r&&!(T.alagq&&T.alagq(q)))l.push(q);l=l.length?Int32Array.from(l):null;ko.set(k,l);}return l;};
  T.ut=(x,z)=>{const l=kozeli(x,z);if(!l)return[RK,-1];let b=1e12,bi=-1;for(const q of l){const d=(P[q].x-x)**2+(P[q].z-z)**2;if(d<b){b=d;bi=q;}}return[Math.min(RK,Math.sqrt(b)),bi];};
  /* sík helyek a falvaknak, tónak: [x,z,sugár,magasság,átmenet] */
  T.sik=[];const sikek=helyRacs(()=>T.sik,q=>q,q=>q[2]+q[4]);
  const UR=C.low?20:15.5;
  T.H=(x,z)=>{let y=T.racs(x,z);const l=kozeli(x,z);let dm=RK;
    if(l){let hi=1e9,lo=-1e9,dh=1e9,dl=1e9,hu=1e9;for(const q of l){const p=P[q],d=Math.sqrt((p.x-x)**2+(p.z-z)**2);if(d>RK)continue;dm=Math.min(dm,d);const h=p.y-.75+(d>UR?(d-UR)*.78:0),e=T.leer&&T.leer(q)?-1e9:p.y-.75-(T.mer?T.mer(q):.70)*Math.max(0,d-8.5);if(h<hi){hi=h;dh=d;}if(d<UR&&h<hu)hu=h;if(e>lo){lo=e;dl=d;}}
      y+=sm(16,46,dm)*(1.5*(fbm(x*.021,z*.021)-.5)*2+.5*(zaj(x*.11,z*.11)-.5));
      if(hi<1e8){if(lo>hi){if(dh<UR||hu<hi+1.2)y=hi;/* hu: az alsó út a hatósávon belül — hajtűnél a felső szár töltése nem emelkedhet kúpként az alsó útra */else if(dl<9)y=lo;else{const w=dh/(dh+dl);y=lo*w+hi*(1-w);}}else y=Math.min(hi,Math.max(lo,y));}}
    else y+=3*(fbm(x*.021,z*.021)-.5)+.5*(zaj(x*.11,z*.11)-.5);
    if(dm>UR)for(const q of sikek(x,z)){const R=q[2]+q[4];if(Math.abs(x-q[0])>R||Math.abs(z-q[1])>R)continue;const d=Math.hypot(x-q[0],z-q[1]);if(d<q[2]+q[4])y+=(q[3]-y)*(1-sm(q[2],q[2]+q[4],d))*sm(UR,UR+7,dm);}
    return T.arok?T.arok(x,z,y):y;};
  /* az út két oldalának jellege: szikla = kiálló, köves rézsű */
  T.szikla=(s,sg)=>sav(s,DS.torri-300,DS.valparola+350,80)*.55+sav(s,DS.gardena-900,DS.sella+300,120)*.35+sav(s,7420,8420,60)*.30+sav(s,DS.pordoi-300,DS.pordoi+900,100)*.4+sav(s,DS.colle-500,DS.colle+500,60)*(sg>0?.9:.35)+sav(s,DS.giau-1200,DS.giau+100,120)*.45;
  /* talaj bárhol: az út mentén a rézsű, távolabb a domborzat hálója */
  T.fold=(x,z)=>{const[d,q]=T.ut(x,z);if(q>=0&&d<W2+18.6){const p=P[q],e=C.sides[q];return T.talaj(q*segLen,(x-p.x)*e.x+(z-p.z)*e.z>0?1:-1,d);}return T.Hr(x,z);};
  /* foglalt helyek: épületek, tó, lelátók {x,z,r} */
  T.foglalt=[];const helyek=helyRacs(()=>T.foglalt,f=>[f.x,f.z],f=>f.r);T.szabadO=(x,z,r)=>{for(const f of helyek(x,z,r))if((f.x-x)**2+(f.z-z)**2<(f.r+r)**2)return false;return true;};
  T.szabad=T.szabadO;
  /* más pálya kiegészítései: T.alagq(q) alagútban futó minta (a hegy ép marad fölötte), T.lyuk(x,z,c) kihagyott háromszögek a kapuknál,
     T.felszin(x,z) 1 = természetes, 2 = városi burkolat; T.homok(x,z) 0..1 tengerparti homok, T.kopar(x,z) 0..1 csupasz sziklatömb */
  return T;
}
export async function terep(C,T){
  const mat=hegyAnyag(C.low),SEG=C.low?14:16,min=160,cs=new Map(),ter=new Map(),kul=(x,z)=>Math.floor((x-T.R.X0)/min)*4096+Math.floor((z-T.R.Z0)/min);let db=0;const hh=T.hoh||[120,200,300,420];
  T.Hr=(x,z)=>{const t=ter.get(kul(x,z));if(!t)return T.H(x,z);const u=(x-t.x0)/t.c+1,v=(z-t.z0)/t.c+1,i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j,q=j*t.w+i,h=t.h;return f+g<1?h[q]+(h[q+1]-h[q])*f+(h[q+t.w]-h[q])*g:h[q+t.w+1]+(h[q+t.w]-h[q+t.w+1])*(1-f)+(h[q+1]-h[q+t.w+1])*(1-g);};
  const tabla=(x0,z0,S)=>{const n=SEG,c=S/n,w=n+3,h=new Float32Array(w*w);for(let j=0;j<w;j++)for(let i=0;i<w;i++)h[j*w+i]=T.H(x0+(i-1)*c,z0+(j-1)*c);
    for(let a=0;a<S;a+=min)for(let b=0;b<S;b+=min)ter.set(kul(x0+a+1,z0+b+1),{x0,z0,c,w,h});
    const m=n+1,v=m*m+4*m,p=new Float32Array(v*3),no=new Float32Array(v*3),a=new Float32Array(v*4),r=new Float32Array(v*2),ix=[];
    const ir=(o,i,j,le)=>{const q=(j+1)*w+i+1,x=x0+i*c,z=z0+j*c,nx=h[q-1]-h[q+1],nz=h[q-w]-h[q+w],l=Math.hypot(nx,2*c,nz);p.set([x,h[q]-le,z],o*3);no.set([nx/l,2*c/l,nz/l],o*3);
      const ny=2*c/l,to=T.torm?T.torm(x,z):0;a.set([T.arany(x,z),T.erdo(x,z),T.felszin?T.felszin(x,z):1,Math.max(to,sm(.80,.62,ny)*.7*sm(hh[0],hh[1],h[q]))],o*4);r.set([T.kopar?T.kopar(x,z):0,T.homok?-T.homok(x,z):sm(hh[2],hh[3],h[q])*.5],o*2);};
    for(let j=0;j<m;j++)for(let i=0;i<m;i++)ir(j*m+i,i,j,0);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){if(T.lyuk&&T.lyuk(x0+(i+.5)*c,z0+(j+.5)*c,c))continue;const q=j*m+i;ix.push(q,q+m,q+1,q+1,q+m,q+m+1);}
    /* a tábla széléről lelógó szoknya a hézagot takarja; alagút fölött csak a boltozatig érhet (T.szoknya), a kapuk nyílásában pedig nincs: különben függönyként lógna az útra */
    const le=S*.06+1.5;let o=m*m;for(const[f,rv]of[[i=>[i,0],0],[i=>[i,n],1],[i=>[0,i],1],[i=>[n,i],0]]){for(let i=0;i<m;i++){const[a1,b1]=f(i);ir(o+i,a1,b1,T.szoknya?T.szoknya(x0+a1*c,z0+b1*c,h[(b1+1)*w+a1+1],le):le);}for(let i=0;i<n;i++){const[a1,b1]=f(i),[a2,b2]=f(i+1),q=b1*m+a1,s=b2*m+a2;if(T.lyuk&&T.lyuk(x0+(a1+a2)*.5*c,z0+(b1+b2)*.5*c,c))continue;rv?ix.push(q,o+i,s,s,o+i,o+i+1):ix.push(q,s,o+i,s,o+i+1,o+i);}o+=m;}
    const ck=S<=min?Math.floor((x0+S/2)/960)+","+Math.floor((z0+S/2)/960)+"k":Math.floor((x0+S/2)/2560)+","+Math.floor((z0+S/2)/2560);if(!cs.has(ck))cs.set(ck,[]);cs.get(ck).push([p,no,a,r,ix]);db+=ix.length/3;};
  /* magas hegy: a gerincek távolról is éles vonalat adjanak */
  const csucsos=(x,z,S)=>{let m=-1e9;for(let i=0;i<=4;i++)for(let j=0;j<=4;j++)m=Math.max(m,T.racs(x+i*S/4,z+j*S/4));return m>T.csucs;};
  const oszt=(x,z,S)=>{const cx=x+S/2,cz=z+S/2;let d=1e9;for(let i=0;i<C.N;i+=8){const p=C.samples[i];d=Math.min(d,Math.hypot(Math.max(0,Math.abs(p.x-cx)-S/2),Math.max(0,Math.abs(p.z-cz)-S/2)));}
    if(S>min&&(d<S*(C.low?.62:.95)||T.csucs&&S>(C.low?640:320)&&csucsos(x,z,S))){const h=S/2;return[...oszt(x,z,h),...oszt(x+h,z,h),...oszt(x,z+h,h),...oszt(x+h,z+h,h)];}return[[x,z,S]];};
  const l=[],G=T.R,xv=G.X0+(G.W-1)*G.CE,zv=G.Z0+(G.H-1)*G.CE;for(let x=G.X0;x<xv;x+=1280)for(let z=G.Z0;z<zv;z+=1280){l.push(...oszt(x,z,1280));await C.szunet();if(!C.el())return;}
  if(T.csucs)for(let x=G.X0-5120;x<xv+5120;x+=2560)for(let z=G.Z0-5120;z<zv+5120;z+=2560)if(x<G.X0||z<G.Z0||x>=xv||z>=zv)l.push([x,z,2560]);
  for(const t of l){tabla(...t);await C.szunet();if(!C.el())return;}
  for(const[ck,l]of cs){epit(C,mat,l,"terrain",!C.low&&ck.endsWith("k"));await C.szunet();if(!C.el())return;}
  C.stats.dolomiti.terep=[l.length,db];
}
/* több darab összefűzése egyetlen hálóvá: [helyzet, normális, aM, aR, indexek] */
export function epit(C,mat,l,nev,arny,tav){const n=l.reduce((q,t)=>q+t[0].length/3,0),p=new Float32Array(n*3),no=new Float32Array(n*3),a=new Float32Array(n*4),r=new Float32Array(n*2),ix=[];let o=0;
  for(const t of l){p.set(t[0],o*3);if(t[1])no.set(t[1],o*3);a.set(t[2],o*4);r.set(t[3],o*2);for(const i of t[4])ix.push(i+o);o+=t[0].length/3;}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(p,3));g.setAttribute("normal",new THREE.BufferAttribute(no,3));g.setAttribute("aM",new THREE.BufferAttribute(a,4));g.setAttribute("aR",new THREE.BufferAttribute(r,2));g.setIndex(ix);if(!l[0][1])g.computeVertexNormals();
  const q=new THREE.Mesh(g,mat);q.name=nev;q.receiveShadow=true;q.castShadow=!!arny;q.userData.noMerge=true;tav?C.rangedAdd(q,tav):C.G.add(q);return q;}
/* ---------- Út menti rézsű: a padkától 18 m-ig finomabb háló, hogy az út széle és a gyep hézag nélkül találkozzon ---------- */
const OF=[1.75,2.3,2.9,3.6,4.6,6,7.8,10.2,13.6,18.6],EM=[0,0,.03,.09,.19,.32,.48,.66,.84,1],FAL=[0,1,1,1,1,1,1,1,1,1]; /* FAL: híd és viadukt oldala, T.fal(s, oldal) */
export function szelvenyezo(C,T){
  const{sampleAt,W,curv,signedCurv}=C,E=W/2;
  T.szelv=(s,sg)=>{s=T.s2(s);const m=sampleAt(s),q=m.idx,y0=m.pos.y+C.bankY(q,sg*(E+2)),bel=(signedCurv[q]>0?-1:1)===sg,Rk=1/Math.max(1e-4,curv[q]),k=bel?Math.min(1,Math.max(.12,(Rk*.9-E-1.75)/17)):1,at=l=>[m.pos.x+m.side.x*sg*l,m.pos.z+m.side.z*sg*l],[ex,ez]=at(E+1.75+16.85*k);return{s,m,y0,k,at,up:T.H(ex,ez)-y0-.35};};
  /* a rézsű egyenetlensége a j-edik hosszvonalon: [kiemelkedés, zaj] */
  T.elt=(s,sg,j,v)=>{if(T.falas&&T.falas(v.s,sg))return[0,0,0];const be=sm(1,4,j)*(1-sm(7.5,9,j)),n1=fbm(s*.05+sg*40,v.up*EM[j]*.12+j*.5)-.5;return[j>2&&j<9?(zaj(s*.16+9*sg,j*1.3)-.5)*.55*be+n1*1.5*be*Math.min(1,T.szikla(v.s,sg)+Math.abs(v.up)/(16.85*v.k)):0,n1,be];};
  /* talajmagasság az út mellett l méterre a középvonaltól */
  T.talaj=(s,sg,l)=>{const v=T.szelv(s,sg),b=E+1.75,o=(l-b)/v.k+1.75;if(o>=18.6){const[x,z]=v.at(l);return T.H(x,z);}let j=0;while(j<8&&OF[j+1]<o)j++;const t=Math.min(1,Math.max(0,(o-OF[j])/(OF[j+1]-OF[j]))),M=T.falas&&T.falas(v.s,sg)?FAL:EM;return v.y0-.04+v.up*(M[j]*(1-t)+M[j+1]*t)+T.elt(v.s,sg,j,v)[0]*(1-t)+T.elt(v.s,sg,j+1,v)[0]*t;};
}
export async function rezsu(C,T){
  const{W,trackLen:L}=C,E=W/2,mat=hegyAnyag(C.low),n=Math.round(L/156),H1=L/n,m=C.low?32:64,K=OF.length;
  for(let a=0;a<n;a++){const p=[],am=[],ar=[],ix=[];
    for(const sg of[-1,1]){const v0=p.length/3;for(let i=0;i<=m;i++){const s=a*H1+i*H1/m,v=T.szelv(s,sg),so=T.szikla(v.s,sg),mer=Math.abs(v.up)/(16.85*v.k);
        for(let j=0;j<K;j++){let l=E+1.75+(OF[j]-1.75)*(j>2?v.k:1);const h0=v.up*(T.falas&&T.falas(v.s,sg)?FAL:EM)[j];let h=h0-(j<2?.04:0);const[el,n1,be]=T.elt(v.s,sg,j,v);h+=el;
          if(j===9)h-=.45;const[x,z]=v.at(l);p.push(x,v.y0+h,z);
          const sz=Math.min(1,Math.max(0,(so*.55+mer*1.15-.42+n1*1.6)*1.7))*be;am.push(T.arany(x,z),0,T.felszin?T.felszin(x,z):1,j<3?.55*(1-j*.2):Math.max(0,.30+n1*1.4)*so);ar.push(sz,T.homok?-T.homok(x,z):0);}}
      for(let i=0;i<m;i++)for(let j=0;j<K-1;j++){if(T.nyitott&&T.nyitott(a*H1+(i+.5)*H1/m))continue;const q=v0+i*K+j;sg>0?ix.push(q,q+1,q+K,q+1,q+K+1,q+K):ix.push(q,q+K,q+1,q+1,q+K,q+K+1);}}
    epit(C,mat,[[p,null,am,ar,ix]],"dolomiti-rezsu",!C.low,C.low?900:1500);await C.szunet();if(!C.el())return;}
}
export async function buildDolomiti(C){
  const R=await racs();if(!C.el())return;C.stats.dolomiti={};const T=tervezo(C,R);C.T=T;T.arany=arany;szelvenyezo(C,T);
  if(C.nap)U.uNap.value.set(C.nap.x,C.nap.y,C.nap.z);C.anims.push(t=>{U.uIdo.value=t;});
  tervez(C,T);await terep(C,T);if(!C.el())return;await rezsu(C,T);if(!C.el())return;await hegyek(C,T);if(!C.el())return;
  await berendez(C,T);if(!C.el())return;await novenyzet(C,T);
}
/* ---------- Kockánkénti állapot ---------- */
/* olvadékvíz-foltok az úton: [méter, félhossz, erő] */
export const OLVADEK=[[DS.valparola+130,46,.95],[DS.valparola+470,26,.7],[DS.gardena+300,30,.6],[DS.sella-260,34,.75],[DS.sella+420,24,.6],[DS.giau-620,26,.6],[DS.giau+380,34,.7]];
export const dolomitiNed=s=>{let k=0;for(const[a,f,e]of OLVADEK)k=Math.max(k,e*(1-sm(f*.55,f,Math.abs(s-a))));return k;};
export const dolomitiTapadas=s=>1-.26*dolomitiNed(s);
/* levegősűrűség a tengerszinthez képest: rho(h)=(1-2,25577e-5*h)^4,25588 */
export const levego=y=>Math.pow(1-2.25577e-5*tengerszint(y),4.25588);
const all={s:0,b:0,szem:0,ned:0,hom:26,vissz:0,viz:0,suru:1,feny:1};
/* ---------- A nap útja a körön: reggeli fény Cortinában, délben fehér a hágókon, Giautól alkonyi hegyizzás ---------- */
const BORU=new THREE.Color();
const PAR=new THREE.Color(),F={alk:0,s:-1e9,alap:null,irt:null,kep:null,eg:null,bent:null,saj:null,kint:null,jobb:null},ESTE={nap:new THREE.Color(1,.50,.30),eg:new THREE.Color(.50,.47,.62),fold:new THREE.Color(.27,.22,.19),para:new THREE.Color(.84,.50,.38),del:new THREE.Color(1,.95,.86),lila:new THREE.Color(.50,.27,.47),lilaeg:new THREE.Color(.46,.34,.68),arany:new THREE.Color(.98,.70,.42),lilanap:new THREE.Color(1,.36,.40)},EJJ={nap:new THREE.Color(.55,.62,.85),eg:new THREE.Color(.36,.40,.54),fold:new THREE.Color(.17,.15,.15),para:new THREE.Color(.026,.032,.052)};
const allapot=j=>({n:j.sun.color.clone(),ni:j.sun.intensity,h:j.hemi.color.clone(),g:j.hemi.groundColor.clone(),hi:j.hemi.intensity,k:j.scene.fog?j.scene.fog.color.clone():null,e:j.eg.uFogCol.value.clone?j.eg.uFogCol.value.clone():null,ej:propU.night.value});
const vissza=(j,a)=>{j.sun.color.copy(a.n);j.sun.intensity=a.ni;j.hemi.color.copy(a.h);j.hemi.groundColor.copy(a.g);j.hemi.intensity=a.hi;if(a.k&&j.scene.fog)j.scene.fog.color.copy(a.k);if(a.e)j.eg.uFogCol.value.copy(a.e);propU.night.value=a.ej;};
const azonos=(a,b)=>a.ni===b.ni&&a.hi===b.hi&&a.n.equals(b.n)&&a.h.equals(b.h);
function esteEg(renderer,tex,ej){const s=new THREE.Scene(),g=new THREE.SphereGeometry(10,48,24,0,Math.PI*2,0,Math.PI/2),f=new THREE.CircleGeometry(12,24);f.rotateX(-Math.PI/2);const t=tex.clone();t.needsUpdate=true;const a=new THREE.MeshBasicMaterial({map:t,side:THREE.BackSide,color:ej?new THREE.Color(.11,.15,.20):new THREE.Color(1.15,1.02,1.0)}),b=new THREE.MeshBasicMaterial({color:ej?0x0b0a10:0x241d1e});s.add(new THREE.Mesh(g,a),new THREE.Mesh(f,b));
  /* városi éjszaka: neonfalak körben, hogy a fényezésen fény játsszon */const nf=[];if(ej)for(let i=0;i<18;i++){const m=new THREE.MeshBasicMaterial({color:new THREE.Color([0xff4f9a,0x22b8ff,0xffb060,0xffd9a8,0x3f7dff,0xff7a38][i*5%6]).multiplyScalar(1.1+i%3*.6),side:THREE.DoubleSide}),h=1.2+i*7%5*.7,q=new THREE.Mesh(new THREE.PlaneGeometry(1.1+i%4*.35,h),m),w=i/18*6.283;q.position.set(Math.cos(w)*8,.4+h/2,Math.sin(w)*8);q.lookAt(0,1,0);s.add(q);nf.push(q);}
  const e=tukorkep(renderer,s,.03);g.dispose();f.dispose();a.dispose();b.dispose();t.dispose();for(const q of nf){q.geometry.dispose();q.material.dispose();}return e;}
/* j.alk, j.del: más pálya saját alkonya és déli fehéredése (0..1); j.bo: helyi borultság; j.hat: e magasság fölött süt az esti nap; j.hoh: hófoltok határa; j.ejj: az alkonyból teljes éjszaka (0..1), j.villan: tűzijáték fénye {r,g,b}; j.sajatEg: a szakasz saját visszfényének neve, j.sajatEgK(renderer,név) készíti el */
export function fenyvaltas(j,s,dt){
  const ut=j.ut,L=j.L||DS.hossz,cel=j.alk!==undefined?(j.nap?j.alk:0):!j.nap||ut<0?0:Math.max(sm(DS.colle+500,DS.giau-600,s),ut>L?1-sm(150,1100,s):0);
  if(Math.abs(s-F.s)>400&&Math.abs(s-F.s)<L-400)F.alk=cel;else F.alk+=(cel-F.alk)*(1-Math.exp(-dt*.7));F.s=s;const k=F.alk<.002?0:F.alk;
  const kn=j.kep||"sky-red",KP=F.kepek||(F.kepek={});if(j.nap)for(const kf of["sky-red",kn])if(!KP[kf]){const kp=KP[kf]={};j.photoLoad(kf,im=>{const t=new THREE.Texture(im);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;t.needsUpdate=true;kp.t=t;});}if(KP[kn])F.kep=KP[kn];
  const most=allapot(j);if(!F.irt||!azonos(most,F.irt)){F.alap=most;}const a=F.alap;
  if(j.nap){const d=(j.del!==undefined?j.del:sm(2600,5600,s)*(1-sm(DS.arabba,DS.colle,s))*.7)*(1-k);
    j.sun.color.copy(a.n).lerp(ESTE.del,d).lerp(ESTE.nap,k);j.sun.intensity=a.ni*(1-.62*k)*(1-.72*(j.bo||0));j.hemi.color.copy(a.h).lerp(ESTE.eg,k);j.hemi.groundColor.copy(a.g).lerp(ESTE.fold,k);j.hemi.intensity=a.hi*(1+.75*k);if(a.k&&j.scene.fog)j.scene.fog.color.copy(a.k).lerp(ESTE.para,k);if(a.e)j.eg.uFogCol.value.copy(a.e).lerp(ESTE.para,k);propU.night.value=Math.max(a.ej,k*.85);if(j.par&&j.par[3]>0){PAR.setRGB(j.par[0],j.par[1],j.par[2]);if(a.k&&j.scene.fog)j.scene.fog.color.lerp(PAR,j.par[3]);if(a.e)j.eg.uFogCol.value.lerp(PAR,j.par[3]);}
    if(j.bo){const v=j.vihar||0;BORU.setRGB(.56-.24*v,.60-.24*v,.65-.24*v);if(a.k&&j.scene.fog)j.scene.fog.color.lerp(BORU,j.bo*.85);if(a.e)j.eg.uFogCol.value.lerp(BORU,j.bo*.85);j.hemi.color.lerp(BORU,j.bo*.5);j.hemi.intensity*=1-.28*v;}
    if(j.ejj){const e=j.ejj,v=j.villan;j.sun.color.lerp(EJJ.nap,e);j.sun.intensity+=(a.ni*.085-j.sun.intensity)*e;j.hemi.color.lerp(EJJ.eg,e);j.hemi.groundColor.lerp(EJJ.fold,e);j.hemi.intensity+=(a.hi*.80-j.hemi.intensity)*e;if(a.k&&j.scene.fog)j.scene.fog.color.lerp(EJJ.para,e);if(a.e)j.eg.uFogCol.value.lerp(EJJ.para,e);propU.night.value=Math.max(propU.night.value,.72+.28*e);
      if(v){j.hemi.color.r+=v.r*e;j.hemi.color.g+=v.g*e;j.hemi.color.b+=v.b*e;}}}
  /* j.arany: mély arany késő délután */
  if(j.nap&&j.arany){const v=j.arany*.55;if(j.scene.fog)j.scene.fog.color.lerp(ESTE.arany,v);j.eg.uFogCol.value.lerp(ESTE.arany,v);j.sun.color.lerp(ESTE.nap,.35*j.arany);j.hemi.color.lerp(ESTE.arany,.22*j.arany);}
  /* j.lila: bíbor utóalkony; j.bent: alagútban ennyire sötét (0..1) */
  if(j.nap&&j.lila){const v=j.lila*k;if(j.scene.fog)j.scene.fog.color.lerp(ESTE.lila,.72*v);j.eg.uFogCol.value.lerp(ESTE.lila,.72*v);j.hemi.color.lerp(ESTE.lilaeg,.6*v);j.sun.color.lerp(ESTE.lilanap,.55*v);}
  if(j.bent!==undefined){if(!j.nap){j.sun.intensity=a.ni;j.hemi.intensity=a.hi;}j.sun.intensity*=1-.96*j.bent;j.hemi.intensity*=1-.72*j.bent;}
  F.irt=allapot(j);F.jobb=j;DU.uAlk.value=k;{const y=j.dy||0,h=j.hoh||[330,820];DU.uHat.value=(j.hat||315)+y;DU.uHoh.value.set(h[0]+y,h[1]+y);}j.ton?DU.uTon.value.setRGB(...j.ton):DU.uTon.value.setRGB(1,1,1);j.faTon?DU.uFaT.value.set(...j.faTon):DU.uFaT.value.set(1,1,1);DU.uHo.value=j.ho||0;DU.uSv.value=j.sv||0;
  const q=j.eg,d=q.sunDir.value;if(F.kep&&F.kep.t){q.uPhoto2.value=F.kep.t;q.uPhoto2Off.value=(j.kepU??.80)-(Math.atan2(d.z,d.x)*.15915494+.5);const e=j.nap&&j.ejj||0,v=(j.lila||0)*k,a=j.arany||0;j.kepT?q.uPhoto2Tint.value.setRGB(...j.kepT):q.uPhoto2Tint.value.setRGB(1.22-1.172*e-.24*v+.10*a,.98-.90*e-.30*v-.12*a,.98-.70*e+.36*v-.56*a);}q.uPhoto2K.value=F.kep&&F.kep.t?(j.kepK??k):0;q.uPhoto2Sz.value=j.kepSz??1;
  const van=j.scene.environment,sj=j.sajatEg;if(van!==F.eg&&van!==F.egE&&van!==F.bent&&!(F.saj&&Object.values(F.saj).includes(van))||!van)F.kint=van;if(sj&&!(F.saj||(F.saj={}))[sj])F.saj[sj]=j.sajatEgK(j.renderer,sj);if(j.bent>.45&&!F.bent)F.bent=j.bentEg(j.renderer);if(k>.5&&F.kep.t&&!F.eg)F.eg=esteEg(j.renderer,F.kep.t);if(j.ejj>.5&&F.kep.t&&!F.egE)F.egE=esteEg(j.renderer,F.kep.t,1);const kell=j.nap&&sj?F.saj[sj]:j.bent>.45?F.bent:j.nap&&j.ejj>.5&&F.egE?F.egE:k>.5&&F.eg?F.eg:F.kint;if(van!==kell)j.scene.environment=kell;
  all.feny=1-.10*k;return k;
}
/* pályaváltáskor minden visszaáll */
export function dolomitiVege(){const j=F.jobb;if(!j)return;if(azonos(allapot(j),F.irt))vissza(j,F.alap);if(F.kint&&[F.eg,F.egE,F.bent,...Object.values(F.saj||{})].some(q=>q&&j.scene.environment===q))j.scene.environment=F.kint;j.eg.uPhoto2K.value=0;j.eg.uPhoto2Sz.value=1;j.eg.uPara.value=j.eg.uKodEg.value=j.eg.uBor.value=0;DU.uAlk.value=0;DU.uGr.value=0;DU.uFaT.value.set(1,1,1);F.jobb=F.irt=F.alap=null;F.alk=0;F.s=-1e9;}
export function dolomitiHely(s,y,dt,j){
  const{ej,nap,eso,eg}=j,k=fenyvaltas(j,s,dt);
  U.uEj.value=ej?1:0;U.uSut.value=nap?1:0;U.uPara.value=nap?.8*(1-.45*k):0;U.uKod.value=eso?1:nap?.20:0;eg.uPara.value=U.uPara.value;const ek=eso&&eg.uPhotoK.value>.5?1:0;U.uEgK.value=eg.uKodEg.value=ek;if(ek){U.uEg.value=eg.uPhoto.value;U.uEgO.value=eg.uPhotoOff.value;U.uEgT.value.copy(eg.uPhotoTint.value);U.uEgF.value.copy(eg.uFogCol.value);}
  all.s=s;all.ned=dolomitiNed(s);all.viz=nap?Math.max(all.ned,.92*celNedv(s,DS.hossz,DS.cel,k)):all.ned;all.suru=levego(y);all.hom=26-15*sm(40,240,y)-3*all.ned;return all;
}
