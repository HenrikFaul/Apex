/* CIRCUITO DEL GARDA — környezet: hegyoldal és szurdok, partvonal, sziklafalak, galériák, alagutak, falvak, kikötő.
   A terep egyetlen magasságfüggvényből (H) készül, amely az úthoz igazodik; az út menti falak külön, finom szalagok. */
import * as THREE from "three";
import {SZ} from "./garda-palya.js";
import {sm,sav,zaj,fbm,tajAnyag,tart,U,LEG,LEGF,LEGU,legAnyag} from "./garda-kozos.js";
import {berendez,GARDA_MODELLEK} from "./garda-disz.js";
import {epitAlagutak,ALAGUTAK,forraAlagutak,bent,alagutEg,galeriaEg} from "./garda-galeria.js";
import {epitSziklak} from "./garda-szikla.js";
import {patakTerv,epitPatak,vanPatak,hidon,nyilt} from "./garda-patak.js";
export {GARDA_MODELLEK};
export {keepGarda} from "./garda-kozos.js";

/* ---------- Magasság ---------- */
export function tervezo(C){
  const {samples:P,N,segLen,trackLen:L,W}=C,E=W/2,T={};
  T.prom=s=>Math.max(sm(SZ.cel-60,SZ.cel+60,s),1-sm(430,560,s));                // sétány a célegyenes tóparti oldalán
  const s2=s=>((s%L)+L)%L;
  /* partvonal: x a z függvényében (az északi és déli folytatással) */
  const part=[];for(let i=0;i<N;i+=3){const s=i*segLen;if(s>SZ.porto-20&&s<SZ.cel)continue;const pr=T.prom(s),al=ALAGUTAK.some(a=>a.tip==="alagut"&&s>a.s0-25&&s<a.s1+25);part.push([P[i].z,P[i].x+(al?25:15.5+15.5*pr)*1.09]);}
  part.sort((a,b)=>a[0]-b[0]);
  const Z0=-9000,ZL=20,px=new Float32Array(900);{let j=0;for(let k=0;k<900;k++){const z=Z0+k*ZL,a=part[0],b=part[part.length-1];
    if(z<=a[0])px[k]=a[1]+(a[0]-z)*.42+Math.sin(z*.0021)*160*sm(0,700,a[0]-z);else if(z>=b[0])px[k]=b[1]-(z-b[0])*.5+Math.sin(z*.0019)*150*sm(0,700,z-b[0]);
    else{while(part[j+1][0]<z)j++;const p=part[j],q=part[j+1];px[k]=p[1]+(q[1]-p[1])*(z-p[0])/((q[0]-p[0])||1);}}
    for(let r=0;r<2;r++){const o=px.slice();for(let k=1;k<899;k++)px[k]=(o[k-1]+2*o[k]+o[k+1])/4;}}
  T.partX=z=>{const f=Math.min(898,Math.max(0,(z-Z0)/ZL)),i=f|0;return px[i]+(px[i+1]-px[i])*(f-i);};
  T.szaraz=(x,z)=>(T.partX(z)-x)*.91;                                         // távolság a parttól befelé
  /* kilátópontok: a teraszt és Vesiót a tó felé lejtő hegyoldal nyitja meg (fennsík helyett) */
  T.kinyit=s=>Math.max(sav(s,SZ.pieve-200,SZ.pieve+760,70),sav(s,SZ.vesio-480,SZ.vesio+760,90),.8*sav(s,13250,13900,80));
  /* a felső út: távolsága és magassága z szerint */
  const bd=new Float32Array(900),by=new Float32Array(900),bk=new Float32Array(900);{const l=[];for(let i=0;i<N;i+=4){const s=i*segLen;if(s>SZ.pieve&&s<SZ.part-150)l.push([P[i].z,T.szaraz(P[i].x,P[i].z),P[i].y,T.kinyit(s)]);}
    l.sort((a,b)=>a[0]-b[0]);for(let k=0;k<900;k++){const z=Z0+k*ZL;let w=0,d=0,y=0;for(const q of l){const t=Math.exp(-(((q[0]-z)/170)**2));w+=t;d+=t*q[1];y+=t*q[2];if(Math.abs(q[0]-z)<60)bk[k]=Math.max(bk[k],q[3]);}if(w<1e-6){const q=z<l[0][0]?l[0]:l[l.length-1];bd[k]=q===l[0]?420:260;by[k]=q===l[0]?150:350;}else{bd[k]=d/w;by[k]=y/w;}}
    for(let r=0;r<30;r++){for(const a of[bd,by,bk]){const o=a.slice();for(let k=1;k<899;k++)a[k]=(o[k-1]+2*o[k]+o[k+1])/4;}}}
  const ta=(a,z)=>{const f=Math.min(898,Math.max(0,(z-Z0)/ZL)),i=f|0;return a[i]+(a[i+1]-a[i])*(f-i);};
  /* patak a szurdokban */
  const KM=1.062,patak=[[[-2640,2640,175],[-2380,2668,140],[-2150,2672,112],[-1950,2690,92],[-1760,2720,66],[-1690,2725,60]],[[-1930,3062,34],[-1700,3085,16],[-1480,3078,5],[-1230,3090,-6]]].map(l=>l.map(([x,z,y])=>[x*KM,z*KM,y]));
  const patakT=(x,z)=>{let b=1e9,y=0;for(const l of patak)for(let i=1;i<l.length;i++){const a=l[i-1],c=l[i],dx=c[0]-a[0],dz=c[1]-a[1],t=Math.min(1,Math.max(0,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz))),d=Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);if(d<b){b=d;y=a[2]+(c[2]-a[2])*t;}}return[b,y];};
  T.patakT=patakT;const pat=T.pat=vanPatak()?patakTerv(C):null;if(pat)T.patakT=(x,z)=>{const r=pat.kozel(x,z);return r?[r.b,0]:patakT(x,z);};
  T.vizben=(x,z,R)=>!!pat&&pat.vizben(x,z,R);T.kilat=(x,z)=>!!pat&&pat.kilat(x,z);
  /* út menti meredekség szektoronként */
  const kU=new Float32Array(N),kD=new Float32Array(N),pD=new Float32Array(N);for(let i=0;i<N;i++){const s=i*segLen,f=sav(s,SZ.porto+60,SZ.pieve-160,60),g=sav(s,SZ.reamol,SZ.porto,60),t=sav(s,SZ.pieve,SZ.vesio-100,80);
    const pr=T.prom(s);pD[i]=7.2+18.3*pr;kU[i]=(.42+g*5+f*4.6)*(1-.8*pr);kD[i]=.6+g*3+f*3.2+t*2.6+(s<SZ.reamol?1.2:0)+pr*1.5;}
  T.kU=kU;T.kD=kD;
  /* a hegyfal tagolása: három, helyenként kiszélesedő párkány, köztük kiugró pillérek. A Gardesanán az út mellől indul,
     a falvak és kertek fölött hátrébb (LB m-re): így nem egyetlen sima lap, és az út hatósugarának határán sem marad lépcső */
  const PH=[0,1,2].map(()=>new Float32Array(N)),PW=[0,1,2].map(()=>new Float32Array(N)),kV=new Float32Array(N),LB=new Float32Array(N);for(let i=0;i<N;i++){const s=i*segLen,g=sav(s,SZ.reamol+20,SZ.porto-20,60),f=sav(s,SZ.porto-20,SZ.pieve-160,60);let h=0;
    kV[i]=1+(1-f)*(fbm(s*.013,5.1)-.5)*(.5+.4*g);LB[i]=g+f>.5?0:60+34*fbm(s*.0105,2.2);for(let j=0;j<3;j++){h+=(j?26:17)+(j?52:26)*fbm(s*.0075+j*9,j*3.3);PH[j][i]=h;PW[j][i]=(1-f)*(.26+.74*g)*(j<2?30:44)*sm(.43,.66,fbm(s*.0125+j*17,7.7+j));}}
  const fal=(q,t,k)=>{const b=LB[q];let h=0;if(b){if(t<b)return t*k;h=b*k;t-=b;k=4.7;}k*=kV[q];const h0=h;for(let j=0;j<3;j++){const w=PW[j][q];if(w<1)continue;const d=(PH[j][q]+h0-h)/k;if(t<=d)break;if(d>0){t-=d;h=PH[j][q]+h0;}if(t<=w)return h+t*.62;t-=w;h+=w*.62;}return h+t*k;};
  /* a híd utáni alagútnál a patak felőli oldal nem 80 fokos fal, hanem lankásabb sziklaváll */
  const kJ=new Float32Array(N);if(pat)for(let i=0;i<N;i++)kJ[i]=sav(i*segLen,8560,9080,45);
  /* rács a közeli mintákhoz */
  const UR=C.low?21:15.5,CE=48,R=170,racs=new Map(),kulcs=(i,j)=>i*100003+j;
  const kozeli=(x,z)=>{const i=Math.floor(x/CE),j=Math.floor(z/CE),k=kulcs(i,j);let l=racs.get(k);if(l===undefined){l=[];const cx=(i+.5)*CE,cz=(j+.5)*CE,r=(R+CE*.71)**2;for(let q=0;q<N;q+=2){if(pat&&hidon(q*segLen))continue;const d=(P[q].x-cx)**2+(P[q].z-cz)**2;if(d<r)l.push(q);}l=l.length?Int32Array.from(l):null;racs.set(k,l);}return l;};
  const hq=[];if(pat)for(let q=0;q<N;q+=2)if(hidon(q*segLen))hq.push(q);
  T.ut=(x,z)=>{const l=kozeli(x,z);if(!l)return[R,-1];let b=1e12,bi=-1;for(const q of hq){const d=(P[q].x-x)**2+(P[q].z-z)**2;if(d<b){b=d;bi=q;}}for(const q of l){const d=(P[q].x-x)**2+(P[q].z-z)**2;if(d<b){b=d;bi=q;}}return[Math.min(R,Math.sqrt(b)),bi];};
  T.makro=(x,z)=>{
    const d=T.szaraz(x,z);if(d<0)return Math.max(-30,-2.5+d*.35);
    const D=Math.max(60,ta(bd,z)*(1+(fbm(z*.0065+x*.0012,4.4)-.5)*.5*sm(-300,-900,z))),Y=ta(by,z),cf=sm(-2020,-530,z),n=fbm(x*.0042,z*.0042)-.5,n2=fbm(x*.016+9,z*.016)-.5;
    const u=Math.min(1,d/D),mer=(1-Math.exp(-d/(62+70*(n+.5))))/(1-Math.exp(-D/(62+70*(n+.5)))),tz=sm(595,807,z)*(1-sm(2390,2570,z)),ny=Math.min(1,d/Math.max(40,D-16)),y0=Y*((cf*Math.min(1,mer)+(1-cf)*Math.pow(u,1.22))*(1-tz)+Math.pow(ny,1.12)*tz);
    const kn=ta(bk,z)*(1-sm(D-6,D+30,d));
    /* egyenletes lejtő az úttól a tóparti sziklák pereméig, amely legalább az út magasságának 38%-a marad */
    const lej=Math.min(.45,Math.max(.12,.62*Y/Math.max(60,D-170)))*(1+.3*n2);let y=y0-Math.max(0,y0-Math.max(.38*Y,Y-Math.max(0,D-10-d)*lej))*kn+(n*46+n2*17)*(1-.8*kn)*sm(15,220,d)*(cf>.99?1:.45+.55*sm(0,200,d-D))*(1-.75*tz*(1-sm(0,120,d-D)));const t=d-D;if(t>0){const g=1-Math.abs(fbm(x*.0011+3,z*.0011)*2-1);y+=(1050*Math.pow(sm(0,3400,t),1.25)*(.45+.75*g))+n*140*sm(100,900,t);}
    if(x<-1060&&z>2120){if(pat)y=pat.vag(x,z,y,n2);else{const[b,py]=patakT(x,z);if(b<260)y=Math.min(y,py+Math.max(0,b-5)*(2.6+n2*1.8));}}
    return Math.max(y,.6*sm(0,6,d)-.6);
  };
  /* földnyelv a várnak: a célegyenes végén, a tó felől */
  {const i=Math.round(345/segLen),p=P[i],t=C.sides[i];T.var={x:p.x-t.x*92,z:p.z-t.z*92,y:3.4,rot:Math.atan2(P[0].x-(p.x-t.x*92),P[0].z-(p.z-t.z*92))};}
  T.H=(x,z)=>{
    let y=T.makro(x,z);const mely=pat&&x<-1060&&z>2120?pat.mely:0;{const q=T.var,d=Math.hypot(x-q.x,z-q.z);if(d<95)y=Math.max(y,q.y-Math.max(0,d-36)*.62+(fbm(x*.09,z*.09)-.5)*3*sm(30,44,d));}const l=kozeli(x,z);if(!l)return y;
    let hi=1e9,lo=-1e9,dh=1e9,dl=1e9,ph=0;for(const q of l){const p=P[q],d=Math.sqrt((p.x-x)**2+(p.z-z)**2);if(d>R)continue;
      let k=kU[q];if(kJ[q]>0){const o=C.sides[q];k+=(1.35-k)*kJ[q]*sm(.4,.8,((x-p.x)*o.x+(z-p.z)*o.z)/(d||1));}
      const h=p.y-.75+(d>UR?fal(q,d-UR,k):0),e=p.y-.75-kD[q]*Math.max(0,d-pD[q]);if(h<hi){hi=h;dh=d;ph=p.y;}if(e>lo){lo=e;dl=d;}}
    if(hi>1e8)return y;
    if(lo>hi){if(dh<UR)return hi;if(dl<9)return lo;const w=dh/(dh+dl);return lo*w+hi*(1-w);}
    const v=Math.max(lo,y),mi=Math.min(hi,v);
    /* az út és a patakvölgy bevágása között maradó gerinc teteje lekerekítve (különben késéles, tüskés) */
    if(mely>0){const k=Math.min(90,1.5*Math.max(0,mi-ph-7))*sm(0,25,mely);if(k>1){const e=Math.max(0,k-Math.abs(hi-v))/k;return mi-e*e*k*.25;}}
    return mi;
  };
  /* kilátás a felső úton: hol engedi a terep, hogy jobbra előre a tó látsszék; ott nyitott korlát áll, és semmi nem takarja a vizet */
  T.ablakok=()=>{const K=Math.max(1,Math.round(24/segLen)),l=[];for(let i=0;i<N;i+=K){const s=i*segLen,p=P[i],t=C.tangents[i],o=C.sides[i];let jo=0;if(s>SZ.pieve&&s<SZ.part-20)for(const f of[.42,.70]){
      const c=Math.cos(f),q=Math.sin(f),dx=t.x*c+o.x*q,dz=t.z*c+o.z*q,h=Math.hypot(dx,dz);let mx=-9,to=0,n=0;for(let d=14;d<3600;d*=1.1){const x=p.x+dx/h*d,z=p.z+dz/h*d,v=T.szaraz(x,z)<0,e=((v?0:T.H(x,z))-p.y-1.9)/d;if(v){n++;if(e>mx)to++;}if(e>mx)mx=e;}if(n)jo=Math.max(jo,to/n);}
      l.push(jo>.38?1:0);}
    for(let i=1;i<l.length-2;i++)if(!l[i]&&l[i-1]&&(l[i+1]||l[i+2]))l[i]=1;for(let i=1;i<l.length-1;i++)if(l[i]&&!l[i-1]&&!l[i+1])l[i]=0;                    // rövid megszakítások és magányos ablakok nélkül
    const a=T.ablak=new Uint8Array(N);for(let i=0;i<N;i++)a[i]=l[Math.min(l.length-1,Math.floor(i/K))];};
  T.takar=(x,z,top)=>{const[d,q]=T.ut(x,z);if(q<0||d>150||!T.ablak[q])return false;const p=P[q],o=C.sides[q];return(x-p.x)*o.x+(z-p.z)*o.z>0&&top>p.y+1.1-d*.02;};
  T.s2=s2;return T;
}

/* ---------- Tereptáblák: az út közelében sűrűbb, távolabb ritkább rács ---------- */
async function terep(C,T){
  const mat=tajAnyag(C.low),SEG=C.low?14:22,min=160,db={t:0,h:0};let k=0;
  const ter=new Map(),kul=(x,z)=>Math.floor(x/min)*4096+Math.floor(z/min);
  /* a kirajzolt terepháló magassága (éles gerincen eltér a képlettől) */
  T.Hr=(x,z)=>{const t=ter.get(kul(x,z));if(!t||T.pat&&T.pat.sull(x,z)>0)return T.H(x,z);const u=(x-t.x0)/t.c+1,v=(z-t.z0)/t.c+1,i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j,q=j*t.w+i,h=t.hs;return f+g<1?h[q]+(h[q+1]-h[q])*f+(h[q+t.w]-h[q])*g:h[q+t.w+1]+(h[q+t.w]-h[q+t.w+1])*(1-f)+(h[q+1]-h[q+t.w+1])*(1-g);};
  const tabla=(x0,z0,S)=>{
    const n=SEG,c=S/n,w=n+3,h=new Float32Array(w*w),hs=new Float32Array(w*w);for(let j=0;j<w;j++)for(let i=0;i<w;i++){const q=j*w+i,x=x0+(i-1)*c,z=z0+(j-1)*c;h[q]=T.H(x,z);hs[q]=h[q]-(T.pat?T.pat.sull(x,z):0);}
    let mx=-1e9;for(const v of h)mx=Math.max(mx,v);if(mx<-1.4)return;
    for(let a=0;a<S;a+=min)for(let b=0;b<S;b+=min)ter.set(kul(x0+a+1,z0+b+1),{x0,z0,c,w,hs});
    const m=n+1,v=m*m+4*m,p=new Float32Array(v*3),no=new Float32Array(v*3),a=new Float32Array(v*4),s=new Float32Array(v),ix=[];
    const ir=(o,i,j,le)=>{const q=(j+1)*w+i+1,nx=h[q-1]-h[q+1],nz=h[q-w]-h[q+w],l=Math.hypot(nx,2*c,nz);p.set([x0+i*c,hs[q]-le,z0+j*c],o*3);no.set([nx/l,2*c/l,nz/l],o*3);
      const s=T.nedv(x0+i*c,z0+j*c);a.set([0,s,1,0],o*4);};
    for(let j=0;j<m;j++)for(let i=0;i<m;i++)ir(j*m+i,i,j,0);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){const q=j*m+i;if(h[(j+1)*w+i+1]+h[(j+2)*w+i+2]<-12)continue;ix.push(q,q+m,q+1,q+1,q+m,q+m+1);}
    const le=S*.06+1.5;let o=m*m;for(const[f,rv]of[[i=>[i,0],0],[i=>[i,n],1],[i=>[0,i],1],[i=>[n,i],0]]){for(let i=0;i<m;i++){const[a1,b1]=f(i);ir(o+i,a1,b1,le);}for(let i=0;i<n;i++){const[a1,b1]=f(i),[a2,b2]=f(i+1),q=b1*m+a1,r=b2*m+a2;rv?ix.push(q,o+i,r,r,o+i,o+i+1):ix.push(q,r,o+i,r,o+i+1,o+i);}o+=m;}
    const ck=Math.floor((x0+S/2)/960)+","+Math.floor((z0+S/2)/960)+(S<=min);if(!cs.has(ck))cs.set(ck,[]);cs.get(ck).push([p,no,a,s,ix]);db.t+=ix.length/3;};
  const cs=new Map();
  /* a táblák nagyobb tömbökben mennek a kártyára: kevesebb rajzolási hívás */
  const osszerak=()=>{for(const[ck,l]of cs){const n=l.reduce((q,t)=>q+t[3].length,0),p=new Float32Array(n*3),no=new Float32Array(n*3),a=new Float32Array(n*4),s=new Float32Array(n),ix=[];let o=0;
      for(const t of l){p.set(t[0],o*3);no.set(t[1],o*3);a.set(t[2],o*4);s.set(t[3],o);for(const i of t[4])ix.push(i+o);o+=t[3].length;}
      const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(p,3));g.setAttribute("normal",new THREE.BufferAttribute(no,3));g.setAttribute("aM",new THREE.BufferAttribute(a,4));g.setAttribute("aS",new THREE.BufferAttribute(s,1));g.setIndex(ix);
      const q=new THREE.Mesh(g,mat);q.name="terrain";q.receiveShadow=true;q.castShadow=!C.low&&ck.endsWith("true");q.userData.noMerge=true;C.G.add(q);db.h++;}};
  const oszt=(x,z,S)=>{const cx=x+S/2,cz=z+S/2;if(T.szaraz(cx,cz)<-S*.75-40)return[];let d=1e9;for(let i=0;i<C.N;i+=6){const p=C.samples[i];const a=Math.max(0,Math.abs(p.x-cx)-S/2),b=Math.max(0,Math.abs(p.z-cz)-S/2);d=Math.min(d,Math.hypot(a,b));}
    if(S>min&&d<S*(C.low?.75:1.1)){const h=S/2;return[...oszt(x,z,h),...oszt(x+h,z,h),...oszt(x,z+h,h),...oszt(x+h,z+h,h)];}return[[x,z,S]];};
  const l=[];for(let x=-6400;x<3840;x+=1280)for(let z=-7680;z<7680;z+=1280)l.push(...oszt(x,z,1280));
  for(const t of l){tabla(...t);if(++k%40===0){await C.szunet();if(!C.el())return;}}
  osszerak();C.stats.gardaTerep=db;
}
/* Túlpart: a Monte Baldo a keleti parton, a tó déli végét pedig hegykoszorú zárja le; a túlparton apró falvak */
function tulpart(C){
  const mat=tajAnyag(C.low),lo=C.low,haz=[],r=C.rng(0x7a1b);
  const racs=(nu,nv,F)=>{const p=[],a=[],s=[],ix=[],m=nu+1;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){p.push(...F(i/nu,j/nv));a.push(0,0,1,0);s.push(0);}
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const q=j*m+i;ix.push(q,q+m,q+1,q+1,q+m,q+m+1);}
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("aM",new THREE.Float32BufferAttribute(a,4));g.setAttribute("aS",new THREE.Float32BufferAttribute(s,1));g.setIndex(ix);g.computeVertexNormals();
    const q=new THREE.Mesh(g,mat);q.name="ridge";q.userData.noMerge=true;C.G.add(q);};
  /* csúcsok és nyergek a gerinc mentén; völgyek a hegyoldalban */
  const cs=t=>.60+.24*Math.sin(t*.00061+.6)+.15*Math.sin(t*.00153+2.1)+.20*(fbm(t*.0016,2.7)-.5),volgy=(t,u)=>{const k=Math.abs(fbm(t*.0016+u*.0006,t*.0030)*2-1);return k<.5?1-2*k:0;};
  const he=(t,u,M)=>{if(u<0)return -6;const g=1-Math.abs(fbm(u*.0009+5,t*.0009+2)*2-1),n=fbm(u*.004,t*.004)-.5,e=sm(0,2500,u);return -2+M*(.30*sm(0,700,u)*(.6+.8*g)+Math.pow(e,1.25)*1.18*cs(t)*(.58+.6*g))+n*270*sm(60,900,u)-e*250*volgy(t,u)+22*sm(0,60,u);};
  const px=z=>3700+Math.sin(z*.0007)*260+(z<-3500?-(z+3500)*.36:0);
  racs(lo?46:70,lo?170:270,(u,v)=>{const z=-9000+15800*v,x=3300+(z<-3500?(z+3500)*.36:0)+5200*Math.pow(u,1.15);return[x,he(z,x-px(z),2050)*(1-sm(4700,6700,z))-40*sm(5600,6800,z),z];});
  const KX=-400,KZ=1500,ra=a=>5140+300*Math.sin((a-.66)*2.1)+520*sm(1.5,2.2,a);
  racs(lo?34:52,lo?78:130,(u,v)=>{const a=.34+1.98*v,d=-300+4300*Math.pow(u,1.15),q=ra(a)+d,k=sm(.36,.74,a)*(1-sm(1.86,2.3,a+.1*Math.sin(d*.004)));return[KX+Math.cos(a)*q,he(a*5400+9000,d,1750*(1-.25*sm(1.75,2.2,a)))*k-60*(1-k),KZ+Math.sin(a)*q];});
  /* falvak a túlparton: apró, meleg színű házfoltok */
  for(const[x,z,n,sz]of[[0,-3000,90,300],[0,-900,150,430],[0,1300,110,330],[0,3300,160,480],[1,1.05,130,.075],[1,1.55,170,.095],[1,1.95,90,.06]])for(let i=0;i<n;i++){const e=(r()+r()+r()-1.5)*.9,b=14+Math.pow(r(),2.4)*105;
    if(x){const a=z+e*sz,q=ra(a)+b;haz.push([KX+Math.cos(a)*q,he(a*5400+9000,b,1750),KZ+Math.sin(a)*q]);}else{const w=z+e*sz;haz.push([px(w)+b,he(w,b,2050),w]);}}
  const g=new THREE.BoxGeometry(1,1,1);g.translate(0,.5,0);const q=new THREE.InstancedMesh(g,tart(legAnyag(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.9,envMapIntensity:.5}),"falu")),haz.length),D=new THREE.Object3D(),c=new THREE.Color();
  haz.forEach((p,i)=>{D.position.set(p[0],p[1]-3,p[2]);D.rotation.y=r()*3;D.scale.set(8+r()*7,7+r()*6+3,8+r()*9);D.updateMatrix();q.setMatrixAt(i,D.matrix);q.setColorAt(i,c.setHex([0xc9ad88,0xd2bd9c,0xb98f6c,0xcdbca4,0xa8705a,0xd8c9b0][r()*6|0]));});q.name="ridge";q.userData.noMerge=true;C.G.add(q);
}

/* ---------- Út menti szalagok: sziklafal, támfal, mellvéd, lejtő ---------- */
const OF=[1.75,2.5,3.0,3.35,3.9,4.7,5.9,8,11.5,18.6],SZIK=[0,0,.02,.3,.52,.72,.83,.9,.96,1],LAG=[0,0,.0,.05,.09,.15,.24,.42,.66,1],LE=[0,0,.0,.05,.22,.46,.66,.8,.91,1];
/* az út melletti keresztmetszet alapadatai */
function szelvenyezo(C,T){
  const {sampleAt,W,curv,signedCurv}=C,E=W/2;
  T.szelv=(s,sg)=>{s=T.s2(s);const m=sampleAt(s),q=m.idx,y0=m.pos.y+C.bankY(q,sg*(E+2)),bel=(signedCurv[q]>0?-1:1)===sg,Rk=1/Math.max(1e-4,curv[q]),k=bel?Math.min(1,Math.max(.12,(Rk*.9-E-1.75)/17)):1;
    const at=l=>[m.pos.x+m.side.x*sg*l,m.pos.z+m.side.z*sg*l],e=T.oldal(s,sg),[ex,ez]=at(E+1.75+(18.6-1.75)*k);
    return{s,m,y0,k,at,e,up:Math.min(T.H(ex,ez)-y0-(e.burk?.2:1.1),e.max||60)};};
  T.magas=(v,j,l0)=>{const{up,e}=v;let h=up*(up>0?(LAG[j]*(1-e.cl)+SZIK[j]*e.cl):LE[j]),ko=0;if(e.burk&&up<0){h=j<9?-.08*(j>2):up;ko=j>2?1:0;}
    if(up>0&&e.fal>0&&j>2){const f=Math.min(up,e.fal);h=Math.max(h,j===3?f*.97:f*.985);if(j<=4)ko=1;}
    if(j<3)h=-.04-(j===1?.03:0);return[h,ko];};
  /* talajmagasság az út mellett l méterre a középvonaltól: a szalag tetején, kijjebb a terepen */
  T.talaj=(s,sg,l)=>{const v=T.szelv(s,sg),b=E+1.75,o=(l-b)/v.k+1.75;if(o>=18.6){const[x,z]=v.at(l);return T.H(x,z);}if(T.pat&&l>E+3.6&&nyilt(s)){const[x,z]=v.at(l);return T.H(x,z);}let j=0;while(j<8&&OF[j+1]<o)j++;const t=Math.min(1,Math.max(0,(o-OF[j])/(OF[j+1]-OF[j])));return v.y0+T.magas(v,j)[0]*(1-t)+T.magas(v,j+1)[0]*t;};
}
async function szalagok(C,T){
  const {W,trackLen:L}=C,E=W/2,mat=tajAnyag(C.low),HO=156,n=Math.round(L/HO),KA=OF.length;
  /* padok: eltérő vastagságú kőrétegek, a pad teteje kiugrik, a tövénél beugró; a tömböket függőleges hasadékok tagolják */
  const pad=(s,h,sg,V)=>{const y=h+(fbm(s*.013,sg*9+2)-.5)*16,q=y/V+zaj(y*.09,sg*3+s*.004)*1.1,b=Math.floor(q),f=q-b,o=s/11+zaj(b*5.3,sg)*6,t=zaj(o,b*7.1+sg),e=zaj(s*.05+b*3,sg+11);return(t-.42)*3.4+(.75*sm(0,.7,f)-.9*sm(.75,1,f))*e*1.5;};
  const piller=(s,h,sg)=>{const a=1-Math.abs(zaj(s*.036+h*.004,sg*17+5)*2-1);return a*a*3.6-1.1-1.5*sm(.55,.75,zaj(s*.13+3,sg*5));};
  const sor=(so,sg,FI)=>{const v=T.szelv(so,sg),{s,y0,k,at,e,up}=v,hd=hidon(s),r=[],K=3+(KA-3)*FI-(FI-1);
    for(let q=0;q<K;q++){const j=q<3?q:3+Math.floor((q-3)/FI),fr=q<3?0:((q-3)%FI)/FI;let l=E+1.75+(OF[j]-1.75)*(j>2?k:1),[h,ko]=T.magas(v,j);if(ko&&j===3&&!e.burk)l-=.18*k;
      if(fr){const[h2,k2]=T.magas(v,j+1);h+=(h2-h)*fr;l+=(E+1.75+(OF[j+1]-1.75)*k-l)*fr;if(ko!==k2)ko=fr<.5?ko:k2;}
      const n1=(fbm(s*.055+sg*40,h*.075+j*.31)-.5),cn=up>0?e.cl*(1-ko):e.burk?0:Math.min(1,-up/6)*.7;
      if(j>2){const er=cn*Math.min(1,k*1.6)*(q===3?.35:1);l+=(n1*3.0+(zaj(s*.31,j*1.7+h*.2)-.5)*.9)*er;if(up>4&&e.cl>.3)l-=(pad(s,h,sg,Math.max(5.5,up*.17))+piller(s,h,sg))*er*sm(1,5,h)*sm(4,12,up);if(j<9&&(!fr||FI>1))h+=(zaj(s*.21+9,(j+fr)*2.3)-.5)*Math.min(3.4,Math.abs(up)*.16)*cn/(FI>1?1.8:1);
        if(e.at>0&&h>5.2)l-=e.at*sm(5.2,10,h)*(1-sm(20,30,h))*(1.15+n1);
        l=Math.max(l,e.bent?E+4.8:h<5?E+3.15:h<6?E+2.55:h<7.2?E+1.2:-3)+e.obol*7;}
      if(e.hat&&j>1&&up>5)l+=e.hat*k*sm(5,9,up)*(j===2?.9:1-sm(6,16,OF[j]));
      if(up<0&&j===KA-1&&!e.burk)h-=.6;
      if(hd&&j>2){l=E+2.9;h=-.12-.4*Math.min(1,j-2);ko=1;}
      const[x,z]=at(l);r.push([x,y0+h,z,ko,e.ned,(j>2&&up>2?.62+.38*sm(0,5,h):j===2&&up>2?.72:1)*(e.at>0?1-.35*sm(4,8,h)*(1-sm(16,24,h)):1),up>3&&e.cl>.5&&h>.3&&!ko?.35:0,s]);}
    return r;};
  T.sziklapont=(s,sg,q)=>{const p=sor(s,sg,3)[q];return p;};
  let c=0;const H1=L/n;for(let a=0;a<n;a++){const p=[],am=[],as=[],ix=[];
    for(const sg of[-1,1]){let cl=0;for(let s=a*H1-30;s<(a+1)*H1+30;s+=12)cl=Math.max(cl,T.oldal(T.s2(s),sg).cl);
      const fi=cl>.02,FI=fi?(C.low?3:4):1,m=C.low?(fi?64:32):(fi?96:64),ST=H1/m,K=3+(KA-3)*FI-(FI-1),v0=p.length/3;for(let i=0;i<=m;i++)for(const v of sor(a*H1+i*ST,sg,FI)){p.push(v[0],v[1],v[2]);am.push(v[3],v[4],v[5],v[6]);as.push(a*H1+i*ST);}
      for(let i=0;i<m;i++)for(let j=0;j<K-1;j++){if(j>1&&hidon(a*H1+i*ST)!==hidon(a*H1+(i+1)*ST))continue;const q=v0+i*K+j;sg>0?ix.push(q,q+1,q+K,q+1,q+K+1,q+K):ix.push(q,q+K,q+1,q+1,q+K,q+K+1);}}
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("aM",new THREE.Float32BufferAttribute(am,4));g.setAttribute("aS",new THREE.Float32BufferAttribute(as,1));g.setIndex(ix);g.computeVertexNormals();
    const q=new THREE.Mesh(g,mat);q.name="garda-szalag";q.receiveShadow=true;q.castShadow=!C.low;q.userData.noMerge=true;C.rangedAdd(q,C.low?900:1500);if(++c%12===0){await C.szunet();if(!C.el())return;}}
}
/* Profil végighúzása az út mentén: pr = [[oldalirány, magasság],...] a pályaszéltől kifelé, vagy ugyanez s függvényében; o.veg: a két végén elhal a zaj */
export const suru=(p,d=1)=>{const q=[];p.forEach((a,i)=>{if(i){const b=p[i-1],n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/d);for(let k=1;k<n;k++){const t=k/n;q.push([b[0]+(a[0]-b[0])*t,b[1]+(a[1]-b[1])*t,(b[2]??1)*(1-t)+(a[2]??1)*t]);}}q.push(a);});return q;};
export const szikl=(s,h)=>(zaj(s*.17+3,h*.26+11)-.5)*1.25+(zaj(s*.46+17,h*.62)-.5)*.62+(Math.abs(zaj(s*.95,h*1.3+31)-.5)-.25)*.42;
export const hossz=p=>{const h=[0];for(let j=1;j<p.length;j++)h.push(h[j-1]+Math.hypot(p[j][0]-p[j-1][0],p[j][1]-p[j-1][1]));return h;};
/* sziklába vájt keresztmetszet s-nél: a pontok a felületre merőlegesen elmozdulnak (o.durva: egyenetlenség, o.ki: alaptávolság kifelé); be: ennyivel a járat belseje felé */
export const vajat=(sz,hh,s,o,be=0)=>sz.map(([l,h,ao=1],j)=>{const a=sz[Math.max(0,j-1)],b=sz[Math.min(sz.length-1,j+1)],tx=b[0]-a[0],ty=b[1]-a[1],t=Math.hypot(tx,ty)||1,k=(o.durva*szikl(s,hh[j])+(o.ki||0))*Math.min(1,Math.max(.25,(h+.4)/1.4));return[l+ty/t*(k-be),h-tx/t*(k-be),ao*(1-Math.max(-.12,Math.min(.4,k/o.durva*.55)))];});
export function huzott(C,s0,s1,sg,pr,mat,o={}){
  const ST=o.lep||2.4375,n=Math.max(1,Math.round((s1-s0)/ST)),p=[],u=[],am=[],as=[],ix=[],pf=typeof pr==="function"?pr:null,p0=pf?pf(s0):pr,K=p0.length;const hh=hossz(p0);
  for(let i=0;i<=n;i++){const s=s0+(s1-s0)*i/n,m=C.sampleAt(s);const sz=pf?pf(s):pr;(o.durva?vajat(sz,hh,s,o):sz).forEach(([l,h,ao=1],j)=>{const q=sg*l,dn=o.zaj?(zaj(s*.3+j*3.1,j*7.7)-.5)*o.zaj*(o.veg?Math.min(1,i/3,(n-i)/3):1):0;p.push(m.pos.x+m.side.x*(q+sg*dn),m.pos.y+C.bankY(m.idx,sg*Math.min(Math.abs(q),7))+h+dn*.4,m.pos.z+m.side.z*(q+sg*dn));u.push(s*(o.uv||.25),hh[j]*(o.uv||.25));am.push(o.ko??1,o.ned||0,ao*(o.ao||1),typeof o.szik==="function"?o.szik(s):o.szik||0);as.push(s);});}
  for(let i=0;i<n;i++)for(let j=0;j<K-1;j++){const q=i*K+j;(sg>0)!==!!o.ford?ix.push(q,q+1,q+K,q+1,q+K+1,q+K):ix.push(q,q+K,q+1,q+1,q+K,q+K+1);}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(u,2));g.setAttribute("aM",new THREE.Float32BufferAttribute(am,4));g.setAttribute("aS",new THREE.Float32BufferAttribute(as,1));g.setIndex(ix);g.computeVertexNormals();
  const m=new THREE.Mesh(g,mat);m.receiveShadow=true;m.castShadow=!C.low||!!o.arny;m.userData.noMerge=true;m.name=o.name||"garda-huzott";if(o.csak)return m;C.rangedAdd(m,o.tav||600);return m;
}
export async function buildGarda(C){
  forraAlagutak(C);const T=tervezo(C);C.T=T;C.tart=tart;
  /* oldalfal jellege: cl = szikla (1) vagy lejtő (0), fal = rakott támfal magassága, at = áthajlás, ned = nedvesség */
  T.nedv=(x,z)=>{if(x>-1220||z<2020)return 0;return sm(420,140,T.patakT(x,z)[0])*.9;};
  T.oldal=(s,sg)=>{
    const g=sav(s,SZ.reamol-40,SZ.porto+40,30),f=sav(s,SZ.porto+40,SZ.pieve-120,60),t=sav(s,SZ.pieve,SZ.vesio,60),o=s>=SZ.vesio?1:0,al=ALAGUTAK.find(a=>s>=a.s0-3&&s<=a.s1+3);
    const r={cl:Math.max(g,f,sg<0?0:0),fal:0,at:0,ned:f*.85,max:g?70:60,bent:!!al,obol:0,hat:0,burk:sg<0&&T.prom(s)>.5};
    if(s<SZ.reamol&&sg>0)r.fal=2.6*(1-T.prom(s));for(const v of T.vizesesek)if(v.sg===sg)r.obol=Math.max(r.obol,Math.exp(-(((s-v.s)/9)**2)));if(t>.5)r.fal=2.2;if(o&&s<SZ.part+100)r.fal=3.4;
    if(f>.5&&!al)r.at=4.6*sm(.52,.66,zaj(s*.011,sg*3+7));
    /* ennyivel húzódik hátrébb a falszalag a Blenderes sziklatömbök mögé; alagútnál, hídnál, vízesésnél nem */
    if(!al&&r.cl>.6&&!hidon(s)){let k=1-r.obol;for(const a of ALAGUTAK)k=Math.min(k,s<a.s0?sm(8,24,a.s0-s):sm(8,24,s-a.s1));for(const w of T.vizesesek)if(w.sg===sg)k=Math.min(k,sm(14,26,Math.abs(s-w.s)));r.hat=2.5*k;}
    return r;};
  if(C.nap)U.uNap.value.set(C.nap.x,C.nap.y,C.nap.z);T.vizesesek=[];szelvenyezo(C,T);
  /* vízesések: a szurdok magas falú, egyenesebb pontjain */
  for(let s=SZ.porto+420;s<SZ.pieve-500&&T.vizesesek.length<5;s+=12){if(ALAGUTAK.some(a=>s>a.s0-26&&s<a.s1+26)||nyilt(s)||C.curv[Math.round(s/C.segLen)]>.012)continue;for(const sg of[1,-1]){if(T.szelv(s,sg).up>15){T.vizesesek.push({s,sg});s+=560;break;}}}
  C.anims.push(t=>{U.uIdo.value=t;});
  await terep(C,T);if(!C.el())return;tulpart(C);
  tofelulet(C,T);
  await szalagok(C,T);if(!C.el())return;
  epitAlagutak(C,T);await epitSziklak(C,T);await C.szunet();if(!C.el())return;
  await epitPatak(C,T);if(!C.el())return;
  await berendez(C,T);
}
/* A tó: két, egymáson elcsúszó hullámtérkép, a távolban elsimul; a part mellett türkiz, kijjebb mélykék */
function tofelulet(C,T){
  const g=new THREE.PlaneGeometry(11000,18000,60,100),p=g.attributes.position,a=new Float32Array(p.count);for(let i=0;i<p.count;i++)a[i]=Math.max(0,-T.szaraz(p.getX(i)+3200,-p.getY(i)));g.setAttribute("aT",new THREE.BufferAttribute(a,1));
  const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.1,metalness:0,envMapIntensity:.50});
  m.onBeforeCompile=s=>{s.uniforms.tHu={value:C.hullam};Object.assign(s.uniforms,LEGU,{uEj:U.uEj});
    s.vertexShader="attribute float aT;varying float vT;varying vec3 vWP;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vT=aT;vWP=(modelMatrix*vec4(position,1.)).xyz;");
    s.fragmentShader="uniform sampler2D tHu;uniform float uEj;varying float vT;\n"+LEGF+s.fragmentShader
      .replace("#include <fog_fragment>",LEG).replace("#include <color_fragment>","{float k=1.-exp(-vT/150.),f=smoothstep(60.,280.,cameraPosition.y)*(1.-uEj);diffuseColor.rgb=mix(mix(mix(vec3(.03,.27,.29),vec3(.006,.105,.165),k),mix(vec3(.02,.33,.36),vec3(.006,.17,.235),k),f),vec3(.006,.02,.04),uEj);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.050,.092,.098),vec3(.026,.052,.062),k),uEgK*.92);}")
      .replace("#include <roughnessmap_fragment>","float vd=length(vViewPosition);float roughnessFactor=mix(.10,.34,smoothstep(60.,1500.,vd));")
      .replace("#include <normal_fragment_maps>","{vec2 q=vWP.xz;vec3 a=texture2D(tHu,q*.055+uT*vec2(.010,.016)).xyz*2.-1.,b=texture2D(tHu,q.yx*.017-uT*vec2(.006,.004)).xyz*2.-1.,c=texture2D(tHu,q*.0031+uT*.0012).xyz*2.-1.;float e=1./(1.+vd*.012);vec2 n=(a.xy*.13*e+b.xy*.10*(.25+.75*e)+c.xy*.05);normal=normalize(mat3(viewMatrix)*normalize(vec3(n.x,1.,n.y)));}")
      .replace("#include <emissivemap_fragment>","totalEmissiveRadiance+=diffuseColor.rgb*(.14+.55*smoothstep(60.,280.,cameraPosition.y)*(1.-uEj));");};
  m.customProgramCacheKey=()=>"gardato";const v=new THREE.Mesh(g,m);v.rotation.x=-Math.PI/2;v.position.set(3200,0,0);v.name="water";v.onBeforeRender=(r,q,k)=>{m.envMapIntensity=U.uEj.value?1.5:.50-.27*sm(60,280,k.position.y);}; // fentről kevesebb a tükröződő ég, erősebb a víz saját színe
  v.userData.noMerge=true;C.G.add(v);
}
/* Kockánkénti állapot: benti sötétség, a szem lassú alkalmazkodása, nedves aszfalt, hőfok, visszhang */
const all={s:0,b:0,szem:0,ned:0,hom:26,vissz:0};let eg=null,kint=null,egU=null;const galE={};
/* nedvesség és tapadás a hely szerint: a szurdokban foltokban csúszik */
export const gardaNed=s=>sav(s,SZ.porto+30,SZ.pieve-120,120)*(.35+.65*sm(.42,.6,fbm(s*.006,3.3)));
export const gardaTapadas=s=>1-.16*gardaNed(s);
export function gardaHely(s,dt,{scene,renderer,hemi,ej,nap,eso,eg:ku}){
  U.uEj.value=ej?1:0;U.uSut.value=nap?1:0;U.uPara.value=nap?1:0;U.uKod.value=eso?1:nap?.16:0;egU=ku;ku.uPara.value=U.uPara.value;
  const ek=eso&&ku.uPhotoK.value>.5?1:0;U.uEgK.value=ku.uKodEg.value=ek;if(ek){U.uEg.value=ku.uPhoto.value;U.uEgO.value=ku.uPhotoOff.value;U.uEgT.value.copy(ku.uPhotoTint.value);U.uEgF.value.copy(ku.uFogCol.value);}
  const b=bent(s),g=!ej&&bent(s,1)>.3,f=sav(s,SZ.porto+30,SZ.pieve-120,120),cel=g?b*.12:b;all.b=b;all.s=s;
  all.szem+=(cel-all.szem)*(1-Math.exp(-dt*(cel>all.szem?2.6:1.5)));                  // kihajtáskor vakít, aztán megszokja
  all.ned=gardaNed(s);all.hom=26-12*f-9*b*(1-f)-5*sav(s,SZ.pieve,SZ.vesio,200)*.4;all.vissz=Math.max(b,f*.5);
  if(!eg)eg=alagutEg(renderer);const k=eso?"e":"n";if(g&&!galE[k])galE[k]=galeriaEg(renderer,eso?.5:1);
  const van=scene.environment;if(van!==eg&&van!==galE.e&&van!==galE.n)kint=van;const kell=b>.45?g?galE[k]:eg:kint;if(kint&&van!==kell)scene.environment=kell;
  if(hemi.userData.alap===undefined||hemi.intensity!==hemi.userData.volt)hemi.userData.alap=hemi.intensity;
  hemi.intensity=hemi.userData.volt=hemi.userData.alap*(1-.78*b);
  return all;
}
export function gardaVege(scene){const v=scene.environment;if(kint&&v&&(v===eg||v===galE.e||v===galE.n))scene.environment=kint;if(egU)egU.uPara.value=egU.uKodEg.value=0;all.b=all.szem=0;}
