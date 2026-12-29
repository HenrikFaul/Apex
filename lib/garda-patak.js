/* Garda: patak a Forra-szurdokban — meder, habzó víz, sziklatömbök, vízesés medencével, boltíves kőhidak az út alatt, régi gyaloghíd malommal.
   A meder vonala a valódi patak (Valle del Bondo, Valle di Larino) térképi vonala; ahol az út mellé simul, ott legfeljebb az útpadka mellé húzódik.
   A vízszint és a hidak helye az út mért magasságából és a két vonal metszéspontjaiból számolódik. */
import * as THREE from "three";
import {SZ,ALAG} from "./garda-palya.js";
import {PATAK} from "./garda-adat.js";
import {sm,zaj,fbm,tajAnyag,tart,U} from "./garda-kozos.js";
import {jelol} from "./garda-galeria.js";
import {huzott} from "./garda.js";
import {vizM,paraM} from "./garda-disz.js";

const BM=20;                                                              // a finom mederszalag félszélessége
export const vanPatak=()=>SZ.fv-SZ.porto>500;
/* az út hídjai a patak fölött: s0..s1 a híd teljes szakasza, sc a boltív közepe, R a sugara */
export const HIDLISTA=[];
export const hidon=s=>{for(const h of HIDLISTA)if(s>h.s0&&s<h.s1)return true;return false;};
/* oldalanként a patak távolsága az út tengelyétől (99: nincs a közelben) */
const PART={seg:1,1:null,"-1":null};
export const patakTav=(s,sg)=>{const l=PART[sg];return l?l[Math.min(l.length-1,Math.max(0,Math.round(s/PART.seg)))]:99;};
export const parton=(s,sg)=>patakTav(s,sg)<21;                            // itt az út széle a patakra néz
export const nyilt=s=>parton(s,1)||parton(s,-1);                          // kilátás kedvéért itt nincs védőháló és pályabíró

/* ---------- Terv: vonal, vízszint, völgyprofil ---------- */
/* pont: x,z,y, bw = mederfél-szélesség, k1/b1/k2 = part: lejtés, szélesség, sziklafal lejtése */
export function patakTerv(C,A,mely){
  const {samples:P,sides,segLen,N,W}=C,E=W/2,LEP=6;HIDLISTA.length=0;
  let l=[];{const h=[0];for(let i=1;i<PATAK.length;i++)h.push(h[i-1]+Math.hypot(PATAK[i][0]-PATAK[i-1][0],PATAK[i][1]-PATAK[i-1][1]));const H=h[h.length-1],n=Math.round(H/LEP);for(let i=0,j=0;i<=n;i++){const u=H*i/n;while(j<h.length-2&&h[j+1]<u)j++;const t=(u-h[j])/(h[j+1]-h[j]);l.push({x:PATAK[j][0]+(PATAK[j+1][0]-PATAK[j][0])*t,z:PATAK[j][1]+(PATAK[j+1][1]-PATAK[j][1])*t});}}
  const X0=Math.min(...l.map(a=>a.x))-60,X1=Math.max(...l.map(a=>a.x))+60,Z0=Math.min(...l.map(a=>a.z))-60,Z1=Math.max(...l.map(a=>a.z))+60,kz=[];
  for(let i=0;i<N;i++)if(!mely[i]&&P[i].x>X0&&P[i].x<X1&&P[i].z>Z0&&P[i].z<Z1)kz.push(i);
  /* metszéspontok az úttal */
  const metsz=()=>{const o=[];for(const i of kz){const a=P[i],b=P[i+1];if(!b||Math.abs(b.x-a.x)>30)continue;for(let j=0;j<l.length-1;j++){const c=l[j],d=l[j+1];if(Math.abs(c.x-a.x)>16||Math.abs(c.z-a.z)>16)continue;const rx=b.x-a.x,rz=b.z-a.z,sx=d.x-c.x,sz=d.z-c.z,q=rx*sz-rz*sx;if(!q)continue;const t=((c.x-a.x)*sz-(c.z-a.z)*sx)/q,u=((c.x-a.x)*rz-(c.z-a.z)*rx)/q;if(t>=0&&t<1&&u>=0&&u<1)o.push({s:(i+t)*segLen,j:j+u,y:a.y});}}return o;};
  /* az út menti szakaszokon a meder az út széle mellé húzódik; a hidaknál marad a helyén */
  const TAV=E+7,kapcs=(a,j,ker)=>{let e=null;const o=[];for(const i of kz){const p=P[i],d=Math.hypot(p.x-a.x,p.z-a.z);if(d>44)continue;const s=i*segLen;if(!e||s-e.v>60){e={d,s,y:p.y,x:p.x,z:p.z,v:s};o.push(e);}e.v=s;if(d<e.d){e.d=d;e.s=s;e.y=p.y;e.x=p.x;e.z=p.z;}}return ker?o.filter(e=>!ker.some(k=>Math.abs(k.s-e.s)<34&&Math.abs(k.j-j)<4)):o;};
  let ker=metsz();
  for(let n=0;n<14;n++){const t=l.map((a,j)=>{let x=0,z=0;for(const e of kapcs(a,j,ker))if(e.d<TAV){const f=(TAV-e.d)/(e.d||1);x+=(a.x-e.x)*f;z+=(a.z-e.z)*f;}return[x,z];});for(let j=1;j<l.length-1;j++){l[j].x+=.6*(t[j][0]*.5+(t[j-1][0]+t[j+1][0])*.25);l[j].z+=.6*(t[j][1]*.5+(t[j-1][1]+t[j+1][1])*.25);}}
  ker=metsz();
  /* vízszint: minden közeli útszár alatt marad, és lefelé folyik */
  l.forEach((a,j)=>{let y=A.h(a.x,a.z)-6;for(const e of kapcs(a,j)){const at=ker.some(k=>Math.abs(k.s-e.s)<20&&Math.abs(k.j-j)<2.5);y=Math.min(y,e.y-(at?7.6:4.6+e.d*.11));}a.y=y;});
  for(let j=1;j<l.length;j++)l[j].y=Math.min(l[j].y,l[j-1].y-.1);
  const jv=ker.length?Math.max(...ker.map(k=>k.j))+2.6:l.length-1;for(let j=Math.floor(jv)-1;j>=0;j--)l[j].y=Math.min(l[j].y,l[j+1].y+LEP*.46);
  /* a völgyfő: vízesés az első híd fölött */
  const j0=Math.max(4,Math.round(Math.min(...ker.map(k=>k.j)))-9),yb=l[j0+1].y+1.1;l=l.slice(j0-2);jvFrissit(l,ker,j0-2);
  l[0].y=yb+17.5;l[1].y=yb+16.5;l[2].y=yb;l[3].y=yb-.15;l[4].y=yb-.4;
  l.forEach((a,j)=>{const ny=sm(8,14,j)*(1-sm(38,46,j));a.bw=j<2?2.4:j===2?5.5:j===3?7.5:j===4?5.5:2.3+.7*ny+.4*Math.sin(j*.9);a.k1=j<2?3:1.1-.35*ny;a.b1=2.5+ny*5;a.k2=4.6-3.2*ny;});
  let uh=0;l.forEach((a,i)=>{const c=l[i+1];a.u=uh;if(c){a.dx=c.x-a.x;a.dz=c.z-a.z;a.l2=a.dx**2+a.dz**2;a.l=Math.sqrt(a.l2);uh+=a.l;}});
  /* hidak: a térképi híd közepén (vagy a metszéspontban, ahol a térkép csak átereszt jelöl); a csavarhíd nagy boltívén az alsó út is átfér */
  for(const k of ker){let alatt=null;for(const i of kz){const p=P[i],q=C.sampleAt(k.s).pos;if(Math.hypot(p.x-q.x,p.z-q.z)<14&&q.y-p.y>9)if(!alatt||Math.hypot(p.x-q.x,p.z-q.z)<alatt.d)alatt={d:Math.hypot(p.x-q.x,p.z-q.z),p};}
    let sc=k.s,R=6;if(alatt){R=13;let b=1e9;for(let s=k.s-22;s<k.s+22;s+=.5){const m=C.sampleAt(s).pos,d=Math.hypot(m.x-alatt.p.x,m.z-alatt.p.z);if(d<b){b=d;sc=s;}}sc=(sc*2+k.s)/3;}
    let s0=sc-R-5.5,s1=sc+R+5.5;for(const[a,b]of ALAG){if(b>s0-3&&b<sc)s0=b+3;if(a<s1+3&&a>sc)s1=a-3;}HIDLISTA.push({s0,s1,sc,R});}
  HIDLISTA.sort((a,b)=>a.sc-b.sc);
  /* az út két oldalán a patak távolsága */
  PART.seg=segLen;for(const sg of[1,-1])PART[sg]=new Float32Array(N).fill(99);const vl=l.findIndex(a=>a.u>=l[Math.min(l.length-1,Math.round(jv-j0+2))].u);
  for(const i of kz){if(hidon(i*segLen))continue;const p=P[i],o=sides[i];for(let j=2;j<=vl;j++){const a=l[j],dx=a.x-p.x,dz=a.z-p.z,d=Math.hypot(dx,dz);if(d>44||a.y>p.y-2.4)continue;const e=(dx*o.x+dz*o.z)/d;if(Math.abs(e)<.75)continue;const sg=e>0?1:-1;PART[sg][i]=Math.min(PART[sg][i],d-a.bw+2.3);}}
  const c={l,u0:l[2].u,uk:l[4].u,ue:l[vl].u,x0:X0-70,x1:X1+70,z0:Z0-70,z1:Z1+70};
  c.hol=q=>{let a=0,b=l.length-2;while(a<b){const m=(a+b+1)>>1;if(l[m].u<=q)a=m;else b=m-1;}return[a,Math.min(1,Math.max(0,(q-l[a].u)/l[a].l))];};
  const alap=q=>{const[i,t]=c.hol(q);return l[i].y+(l[i+1].y-l[i].y)*t;},LK=15.5;
  /* lépcsőzetes vízszint: csendes tálak között rövid zúgók */
  c.viz=q=>{if(q<=c.uk||q>c.ue)return alap(q);const f=(q-c.uk)/LK,k=Math.floor(f),t=sm(.62,1,f-k);return alap(c.uk+k*LK)*(1-t)+alap(Math.min(c.ue,c.uk+(k+1)*LK))*t;};
  c.zugo=q=>{if(q<=c.uk+1)return 0;const e=.7;return Math.max(0,(c.viz(q-e)-c.viz(q+e))/(2*e));};
  c.pont=q=>{const[i,t]=c.hol(q),a=l[i],b=l[i+1];return{x:a.x+a.dx*t,z:a.z+a.dz*t,bw:a.bw+(b.bw-a.bw)*t};};
  /* közeli mederszakaszok rácsban: a terep sok pontban kérdezi */
  const CE=40,racs=new Map(),kozeli=(x,z)=>{const i=Math.floor(x/CE),j=Math.floor(z/CE),k=i*100003+j;let r=racs.get(k);if(r===undefined){const cx=(i+.5)*CE,cz=(j+.5)*CE;r=[];for(let n=0;n<l.length-1;n++)if(Math.hypot(l[n].x-cx,l[n].z-cz)<165)r.push(n);r=r.length?r:null;racs.set(k,r);}return r;};
  c.kozel=(x,z)=>{const r=kozeli(x,z);if(!r)return null;let b=1e12,bi=0,bt=0;for(const i of r){const a=l[i];let t=((x-a.x)*a.dx+(z-a.z)*a.dz)/a.l2;t=t<0?0:t>1?1:t;const ex=x-a.x-a.dx*t,ez=z-a.z-a.dz*t,d=ex*ex+ez*ez;if(d<b){b=d;bi=i;bt=t;}}const a=l[bi];return[Math.sqrt(b),bi,bt,a.dx*(z-a.z)-a.dz*(x-a.x)>0?1:-1];};
  /* malomudvar a rét felőli parton: vízszintes pad a patak fölött, azon az oldalon, ahol az út messzebb van */
  {const j=l.findIndex(a=>a.u>c.uk+95),a=l[j],m=sg=>{let b=1e9;for(const i of kz)b=Math.min(b,Math.hypot(P[i].x-a.x+a.dz/a.l*12*sg,P[i].z-a.z-a.dx/a.l*12*sg));return b;};c.pad={u:a.u,h:2.6,f:12,o:m(1)>m(-1)?1:-1};}
  const profil=(b,i,t,old,n2)=>{const a=l[i],e=l[i+1],bw=a.bw+(e.bw-a.bw)*t,k1=a.k1+(e.k1-a.k1)*t,b1=a.b1+(e.b1-a.b1)*t,k2=a.k2+(e.k2-a.k2)*t;
    if(b<bw)return -.55*(1-(b/bw)**2);const q=b-bw;let f=k1*Math.min(q,b1)*(1+n2*.35)+k2*(1+n2*.7)*Math.max(0,q-b1)+n2*1.1*sm(0,7,q);
    if(old===c.pad.o){const s=a.u+a.l*t,w=1-sm(c.pad.f-5,c.pad.f+3,Math.abs(s-c.pad.u));if(w>0)f+=(c.pad.h*sm(2.2,3.6,q)+2.2*Math.max(0,q-15)-f)*w;}
    return f;};
  const kint=(x,z)=>x<c.x0||x>c.x1||z<c.z0||z>c.z1;
  return{L:[c],mely:0,
    /* a völgy bevágása a hegyoldalba */
    vag(x,z,y,n2){this.mely=0;if(kint(x,z))return y;const k=c.kozel(x,z);if(!k||k[0]>130)return y;const[b,i,t,o]=k,a=l[i],v=Math.min(y,c.viz(a.u+a.l*t)+profil(b,i,t,o,n2));this.mely=y-v;return v;},
    kozel(x,z){if(kint(x,z))return null;const k=c.kozel(x,z);if(!k)return null;const[b,i,t,o]=k,a=l[i];return{c,b,u:a.u+a.l*t,o,bw:a.bw+(l[i+1].bw-a.bw)*t};},
    tav(x,z){const cx=Math.max(c.x0,Math.min(c.x1,x)),cz=Math.max(c.z0,Math.min(c.z1,z)),k=c.kozel(cx,cz);return Math.hypot(x-cx,z-cz)+(k?k[0]:150);},
    /* a durva terep a finom mederszalag alá süllyed */
    sull(x,z){const r=this.kozel(x,z);return!r||r.b>BM-2||r.u>c.ue-8?0:12*sm(BM-2,BM-8,r.b);},
    vizben(x,z,R=0){const r=this.kozel(x,z);return!!r&&r.b<r.bw+1.4+R&&r.u<c.ue+6;},
    /* növényzet ritkítása ott, ahol a kocsiból a vízre látni */
    kilat(x,z){const r=this.kozel(x,z);return!!r&&(r.b<r.bw+7||r.u<c.uk+30&&r.b<26||r.o===c.pad.o&&r.b<r.bw+18&&Math.abs(r.u-c.pad.u)<20);}};
}
const jvFrissit=(l,ker,d)=>{for(const k of ker)k.j-=d;};

/* ---------- Meder és völgyoldal: finom szalag a patak két partján, a fejnél körbefordul ---------- */
function meder(C,T,c,mat){
  const low=C.low,K=low?18:26,LE=low?2.5:1.8,sorok=[],irany=q=>{const a=c.pont(q-5),b=c.pont(q+5),dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1;return[dx/l,dz/l];};
  for(let q=c.ue;q>c.u0;q-=LE){const p=c.pont(q),[dx,dz]=irany(q);sorok.push([p,-dz,dx,q]);}
  {const p=c.pont(c.u0+.5),[dx,dz]=irany(c.u0+6);for(let i=0;i<=14;i++){const f=Math.PI*i/14;sorok.push([p,-dz*Math.cos(f)-dx*Math.sin(f),dx*Math.cos(f)-dz*Math.sin(f),c.u0]);}}
  for(let q=c.u0+LE;q<=c.ue;q+=LE){const p=c.pont(q),[dx,dz]=irany(q);sorok.push([p,dz,-dx,q]);}
  const pos=[],am=[],as=[],ix=[],DB=.5,n=Math.round(BM/DB);
  sorok.forEach(([p,nx,nz,q],i)=>{const y=[],s=[0];for(let k=0;k<=n;k++){y.push(T.H(p.x+nx*k*DB,p.z+nz*k*DB));if(k)s.push(s[k-1]+Math.hypot(DB,y[k]-y[k-1])*(k*DB<13?1.9:1));}
    let k=0;const viz=c.viz(q);for(let j=0;j<K;j++){const w=s[n]*j/(K-1);while(k<n-1&&s[k+1]<w)k++;const t=Math.min(1,(w-s[k])/((s[k+1]-s[k])||1)),b=(k+t)*DB,h=y[k]+(y[k+1]-y[k])*t,mer=Math.abs(y[Math.min(n,k+2)]-y[Math.max(0,k-1)])/(DB*(Math.min(n,k+2)-Math.max(0,k-1))),cn=sm(1.1,2.6,mer),m=h-viz;
      let l=b,hh=h;if(cn>0&&j<K-1){const x=p.x+nx*b,z=p.z+nz*b,o=x*.6+z*.8;l-=((fbm(o*.055,h*.075)-.5)*3.2+(1-Math.abs(zaj(o*.09,h*.02)*2-1))**2*2.2-.9+(zaj(h*.23+zaj(o*.03,1)*5,o*.02)-.5)*2.2)*cn*sm(1,6,m);hh+=(zaj(o*.21+9,j*2.3)-.5)*1.6*cn;}
      else if(j>1&&m<6&&m>-.3)hh+=(zaj((p.x+nx*b)*.55,(p.z+nz*b)*.55)-.5)*.55*sm(0,1,m+.3);
      if(j===K-1)hh-=2;pos.push(p.x+nx*l,hh,p.z+nz*l);am.push(0,Math.min(.95,T.nedv(p.x,p.z)+.1),(.66+.34*sm(-.4,5,m))*(1-.18*cn),Math.max(.34*cn,.9*(1-sm(1.0,2.6,m))));as.push(0);}
    if(i)for(let j=0;j<K-1;j++){const a=(i-1)*K+j;ix.push(a,a+K,a+1,a+1,a+K,a+K+1);}});
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setAttribute("aM",new THREE.Float32BufferAttribute(am,4));g.setAttribute("aS",new THREE.Float32BufferAttribute(as,1));g.setIndex(ix);g.computeVertexNormals();
  /* darabokban, hogy a távoliak kimaradjanak */
  const db=Math.ceil(sorok.length/64);for(let d=0;d<db;d++){const a=Math.floor((sorok.length-1)*d/db),b=Math.floor((sorok.length-1)*(d+1)/db),r=new THREE.BufferGeometry(),v0=a*K,v1=(b+1)*K;for(const nev of["position","normal","aM","aS"]){const q=g.attributes[nev];r.setAttribute(nev,new THREE.BufferAttribute(q.array.slice(v0*q.itemSize,v1*q.itemSize),q.itemSize));}
    r.setIndex(ix.slice(a*(K-1)*6,b*(K-1)*6).map(i=>i-v0));const m=new THREE.Mesh(r,mat);m.name="garda-meder";m.receiveShadow=true;m.castShadow=!low;m.userData.noMerge=true;C.rangedAdd(m,low?760:1200);}
  C.stats.garda.meder=(C.stats.garda.meder||0)+ix.length/3;
}

/* ---------- Víz: türkiz tálak, fehér zúgók, hab a kövek körül ---------- */
let _viz=null;
const vizAnyag=()=>{if(_viz)return _viz;
  const m=_viz=tart(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.12,metalness:0,envMapIntensity:.42}));
  m.onBeforeCompile=s=>{s.uniforms.uT=U.uIdo;s.uniforms.uEj=U.uEj;
    s.vertexShader="attribute vec4 aV;attribute float aE;varying vec4 vV;varying float vE;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vV=aV;vE=aE;");
    s.fragmentShader=`uniform float uT,uEj;varying vec4 vV;varying float vE;float gHab,gBuv;
float vh(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(vh(i),vh(i+vec2(1,0)),f.x),mix(vh(i+vec2(0,1)),vh(i+vec2(1,1)),f.x),f.y);}
`+s.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
{float d=length(vViewPosition),E=clamp(vV.z,0.,1.),H=clamp(vV.w,0.,1.);vec2 p=vec2(vV.x,vV.y-uT*(2.1+0.)),k=vec2(vV.x+vn(vec2(vV.y*.12,3.))*1.4,p.y);
 float kz=smoothstep(95.,25.,d),a=vn(k*vec2(.70,.13)),b=vn(k*vec2(1.9,.30)+17.),c=mix(.5,vn(vec2(vV.x*4.4+b*1.8,p.y*.85-uT*.7)+41.),kz),e=mix(.5,vn(vec2(vV.x*9.+a*4.,p.y*2.3-uT*.9)+9.),kz);
 float n=a*.38+b*.30+c*.20+e*.12,szel=1.-abs(vE);
 float fe=smoothstep(.74-.44*E-.42*H,.98-.36*E-.34*H,n+.16*(1.-smoothstep(0.,.20,szel))*b);gHab=fe*(.55+.45*smoothstep(.3,.7,c*.5+e*.5));gHab=max(gHab,smoothstep(.70,1.,E)*.8*(.45+.75*c));
 vec3 mely=vec3(.010,.075,.070),sek=vec3(.045,.165,.138),v=mix(mely,sek,smoothstep(.25,.8,a*.6+b*.4)*.7+.3*(1.-smoothstep(.05,.45,szel)));v=mix(v,vec3(.17,.345,.31),.6*smoothstep(.20,.75,E+H*.6)*(.5+.5*b));   // tejes türkiz az örvényekben
 v=mix(v,v*vec3(.25,.3,.4),uEj);diffuseColor.rgb=mix(v,vec3(.76,.82,.82)*(.74+.34*c),gHab);
 gBuv=(a*.34+b*.17+c*.07+gHab*.10)*smoothstep(220.,20.,d);}`)
    .replace("#include <roughnessmap_fragment>","float roughnessFactor=mix(.10,.72,gHab);")
    .replace("#include <normal_fragment_maps>","{vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),R1=cross(dy,normal),R2=cross(normal,dx);float D=dot(dx,R1);vec3 g=sign(D)*(dFdx(gBuv)*R1+dFdy(gBuv)*R2);normal=normalize(abs(D)*normal-g);}")
    .replace("#include <emissivemap_fragment>","totalEmissiveRadiance+=diffuseColor.rgb*mix(.07,.03,uEj);");};
  m.customProgramCacheKey=()=>"gardapatak";return m;};
function viztukor(C,T,c,kovek){
  const low=C.low,M=low?9:13,LE=low?1.25:.9,pos=[],av=[],ae=[],ix=[];let n=0,q0=c.u0-1.2;const ue=c.ue;
  for(let q=q0;q<ue;q+=LE,n++){const p=c.pont(q),a=c.pont(q-4),b=c.pont(q+4),dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1,w=p.bw+2.3,y=c.viz(Math.max(q,c.u0+.1))+.34,E=Math.min(1,c.zugo(q)*2.3);
    const kk=kovek.filter(k=>k.u<q+5&&k.u>q-14);for(let j=0;j<M;j++){const x=-1+2*j/(M-1),t=x*w;let H=q<c.uk?Math.exp(-(((q-c.u0)/7)**2)-(t/6)**2)*1.1:0;for(const k of kk){const du=q-k.u,dt=t-k.t,d=Math.hypot(dt,du>0?du*.30:du*1.1)-k.r*.85;H=Math.max(H,Math.exp(-((Math.max(0,d)/.75)**2))*(du>0?1-du/14:1));}
      pos.push(p.x-dz/l*t,y+(E*.12+.05)*(zaj(q*1.7,t*1.3)-.5)*2,p.z+dx/l*t);av.push(t+40,q,E,H);ae.push(x);if(n&&j){const a=(n-1)*M+j-1;ix.push(a,a+1,a+M,a+1,a+M+1,a+M);}}}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setAttribute("aV",new THREE.Float32BufferAttribute(av,4));g.setAttribute("aE",new THREE.Float32BufferAttribute(ae,1));g.setIndex(ix);g.computeVertexNormals();
  if(g.attributes.normal.getY(M*4+4)<0){for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t;}g.setIndex(ix);g.computeVertexNormals();}
  const m=new THREE.Mesh(g,vizAnyag());m.name="garda-patak";m.receiveShadow=true;m.userData.noMerge=true;C.rangedAdd(m,low?800:1300);C.stats.garda.patak=(C.stats.garda.patak||0)+ix.length/3;
}
/* sziklatömbök a mederben és a parton; k: u, t (oldalra), r */
function tombok(C,T,c,mat){
  const {low}=C,r=T.pr,vizi=[],l=[[],[],[]],tesz=(u,t,z,m=0)=>{const p=c.pont(u),a=c.pont(u-4),b=c.pont(u+4),dx=b.x-a.x,dz=b.z-a.z,h=Math.hypot(dx,dz)||1,x=p.x-dz/h*t,k=p.z+dx/h*t,vt=Math.abs(t)<p.bw+1;if(T.ut(x,k)[0]<C.W/2+3.4+z&&!hidon(T.ut(x,k)[1]*C.segLen))return;const y=vt?c.viz(u)-.1:T.H(x,k);l[Math.floor(r()*3)].push({x,y:y+z*(.12+m),z:k,rot:r()*6.28,rx:(r()-.5)*.5,sx:z*(.9+r()*.55),sy:z*(.62+r()*.3),sz:z*(.85+r()*.35)});if(vt)vizi.push({u,t,r:z});};
  for(let u=c.uk-4;u<c.ue-6;u+=low?2.5:1.9){const bw=c.pont(u).bw,f=((u-c.uk)/15.5)%1,zu=f>.6,db=zu?2+(r()<.6):r()<.55?1:0;
    for(let i=0;i<db;i++)tesz(u+r()*2,(r()*2-1)*(bw+.3),.4+Math.pow(r(),1.8)*(zu?1.35:.9));
    for(const e of[-1,1])if(r()<.62)tesz(u+r()*2,e*(bw+.4+r()*2.2),.5+Math.pow(r(),1.7)*1.9,.06);
    if(r()<.24)tesz(u,(r()<.5?-1:1)*(bw+3+r()*7),.5+Math.pow(r(),2)*1.3,.04);}
  for(let i=0;i<15;i++){const f=r()*6.28,w=c.l[3].bw;tesz(c.l[3].u+Math.cos(f)*w*.98,Math.sin(f)*w*1.02,.7+Math.pow(r(),1.6)*2.1,.08);}
  const kg=n=>{const g=new THREE.IcosahedronGeometry(1,low?2:3),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),e=Math.abs(zaj(x*1.7+n*9+20,z*1.9+y*1.3+20)-.5),f=.62+.62*fbm(x*.95+n*7+20,y*1.05+z*1.2+20)+.26*e+.10*zaj(x*4.1+n*3+30,z*4.3+y*3.1+30),lap=(v,k)=>v/Math.pow(1+Math.pow(Math.abs(v/k),2.6),1/2.6);p.setXYZ(i,1.12*lap(x*f,1.5),1.1*lap(y*f,1.15),1.12*lap(z*f,1.45));}g.computeVertexNormals();return jelol(g,0,.62,.92,1);};
  l.forEach((q,i)=>{if(!q.length)return;const g=kg(i+3),D=new THREE.Object3D();C.putCells(q,w=>{const m=new THREE.InstancedMesh(g,mat,w.length);w.forEach((p,j)=>{D.position.set(p.x,p.y,p.z);D.rotation.set(p.rx,p.rot,0,"YXZ");D.scale.set(p.sx,p.sy,p.sz);D.updateMatrix();m.setMatrixAt(j,D.matrix);});m.name="garda-tomb";m.receiveShadow=true;m.castShadow=!low;m.userData.noMerge=true;m.computeBoundingSphere();return m;},low?240:620);});
  C.stats.garda.tomb=(C.stats.garda.tomb||0)+l.reduce((a,b)=>a+b.length,0);return vizi;
}

/* ---------- Nagy vízesés a völgyfőben ---------- */
function eses(C,T,c){
  const a=c.l[1],b=c.l[2],h1=c.viz(a.u)+.3,h0=c.viz(b.u)+.25,l=Math.hypot(b.x-a.x,b.z-a.z),dx=(b.x-a.x)/l,dz=(b.z-a.z)/l,K=C.low?20:30;
  const reteg=(sz0,sz1,ki,to,mag=1)=>{const p=[],u=[],ix=[];for(let i=0;i<=K;i++){const t=i/K,y=h0+(h1*mag+h0*(1-mag)-h0)*(1-t),k=l*.35+Math.sqrt(t)*(l*.55+2.0)+ki,w=(sz0+(sz1-sz0)*t)*(1+.10*Math.sin(t*9+to))*(mag<1?Math.min(1,.25+t*2.2):1);for(const e of[-1,1]){const o=to+e*w/2+Math.sin(t*6+to)*(mag<1?.8:.35);p.push(a.x+dx*k-dz*o,y,a.z+dz*k+dx*o);u.push(e>0?1:0,1-t);}if(i<K){const q=i*2;ix.push(q,q+1,q+2,q+1,q+3,q+2);}}
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);const m=new THREE.Mesh(g,vizM);m.name="garda-nagyeses";m.renderOrder=4;m.userData.noMerge=true;C.rangedAdd(m,900);};
  reteg(5.4,9.6,0,0);reteg(3.6,6.4,.8,.7);reteg(1.6,3.4,1.3,-1.6);reteg(.5,1.5,.1,-5.6,.62);reteg(.4,1.2,.0,5.9,.48);
  const pp=[],pf=[];for(let i=0;i<70;i++){const f=T.pr()*6.28,q=Math.pow(T.pr(),.6)*8.5;pp.push(b.x+dx*3+Math.cos(f)*q,h0-.4+T.pr()*1.5,b.z+dz*3+Math.sin(f)*q);pf.push(T.pr()*40);}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pp,3));g.setAttribute("aF",new THREE.Float32BufferAttribute(pf,1));const o=new THREE.Points(g,paraM);o.name="garda-para";o.renderOrder=6;o.userData.noMerge=true;g.computeBoundingSphere();g.boundingSphere.radius+=8;C.rangedAdd(o,420);
}

/* ---------- Az út boltíves kőhídja ---------- */
function utiHid(C,T,mat,h){
  const E=C.W/2,O=E+2.98,{s0,s1,sc,R}=h,nagy=R>9,KI=nagy?15:7,Y=s=>C.sampleAt(s).pos.y,yk=Math.min(Y(sc-R*.4),Y(sc+R*.4))-(nagy?2.6:1.9),zk=yk-R,pos=[],am=[],as=[],ix=[];
  const pt=(s,lat,y)=>{const m=C.sampleAt(s);return[m.pos.x+m.side.x*lat,y,m.pos.z+m.side.z*lat];},fel=(s,lat)=>{const m=C.sampleAt(s);return m.pos.y+C.bankY(m.idx,Math.sign(lat)*Math.min(Math.abs(lat),7));};
  const v=(p,ko,ned,ao,s)=>{pos.push(...p);am.push(ko,ned,ao,0);as.push(s);return pos.length/3-1;},negy=(a,b,c,d)=>ix.push(a,b,c,a,c,d);
  const osz=[];for(let s=s0-KI;s<sc-R-.3;s+=1.9)osz.push([s,null]);const n=C.low?24:36;for(let i=0;i<=n;i++){const f=Math.PI*(1-i/n);osz.push([sc+R*Math.cos(f),zk+R*Math.sin(f)]);}for(let s=sc+R+1.6;s<s1+KI;s+=1.9)osz.push([s,null]);
  for(const sg of[-1,1]){let e=null;for(const[s,al]of osz){const t=fel(s,sg*O)-.2,q=pt(s,sg*O,0),lent=al??t-(t-Math.min(t-1.5,T.H(q[0],q[2])-4))*sm(KI,KI*.35,Math.max(s0-s,s-s1))-.05,k=[t,t-Math.min(1.4,(t-lent)*.4),t-(t-lent)*.6,lent].map((y,i)=>v(pt(s,sg*O,y),1,.30+.6*i/3,[.62,.98,.94,.74][i],s));
      if(e)for(let i=0;i<3;i++)sg<0?negy(e[i],k[i],k[i+1],e[i+1]):negy(e[i],e[i+1],k[i+1],k[i]);e=k;}
    /* ívkövek egyenként, köztük fuga, a zárókő nagyobb */
    const m=nagy?33:17;for(let i=0;i<m;i++){const g=.0022,f0=Math.PI*(1-i/m)-g,f1=Math.PI*(1-(i+1)/m)+g,zaro=i===(m-1)/2,r0=R-.06,r1=R+(nagy?1:.62)*(zaro?1.75:1.15+(zaj(i*3.3,sg*7)-.5)*.22),ki=O+(zaro?.34:.17+(zaj(i*5.1,sg*3)-.5)*.10),a=[[f0,r0],[f0,r1],[f1,r1],[f1,r0]].map(([f,r])=>[sc+r*Math.cos(f),zk+r*Math.sin(f)]),ao=.86+.62*(zaj(i*7.7,sg*11)-.4),so=s0+zaj(i*2.9,sg)*60;
      const kul=a.map(([s,y],j)=>v(pt(s,sg*ki,y),1,.22,ao,so+j*.3));sg<0?negy(kul[0],kul[1],kul[2],kul[3]):negy(kul[3],kul[2],kul[1],kul[0]);
      for(let j=0;j<4;j++){const p=a[j],q=a[(j+1)%4],o=[v(pt(p[0],sg*ki,p[1]),1,.1,ao*.8,so),v(pt(q[0],sg*ki,q[1]),1,.1,ao*.8,so+1),v(pt(q[0],sg*(O-.2),q[1]),1,.1,ao*.6,so+1),v(pt(p[0],sg*(O-.2),p[1]),1,.1,ao*.6,so)];sg<0?negy(o[0],o[3],o[2],o[1]):negy(o[0],o[1],o[2],o[3]);}}}
  /* boltozat alulról */
  {const M=5;let e=null;for(let i=0;i<=n;i++){const f=Math.PI*(1-i/n),s=sc+R*Math.cos(f),y=zk+R*Math.sin(f),k=[];for(let j=0;j<M;j++){const l=-O+2*O*j/(M-1);k.push(v(pt(s,l,y),1,.45,.60,40+l));}if(e)for(let j=0;j<M-1;j++)negy(e[j],k[j],k[j+1],e[j+1]);e=k;}}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setAttribute("aM",new THREE.Float32BufferAttribute(am,4));g.setAttribute("aS",new THREE.Float32BufferAttribute(as,1));g.setIndex(ix);g.computeVertexNormals();
  const m=new THREE.Mesh(g,mat);m.name="garda-kohid";m.castShadow=m.receiveShadow=true;m.userData.noMerge=true;C.rangedAdd(m,1100);
  for(const sg of[-1,1]){huzott(C,s0-4,s1+4,sg,[[O-.12,-.42],[O+.20,-.34],[O+.27,-.10],[O-.12,-.04]],mat,{name:"garda-parkany",tav:700,lep:2.4,ao:1.12});
    /* pilaszterek a mellvéd fölé érő kőgúlával */
    for(const s of nagy?[sc-R-2.2,sc+R+2.2,s0-3.2,s1+3.2]:[s0+.8,s1-.8]){const q=pt(s,sg*(O+.12),0),y=fel(s,sg*O),al=T.H(q[0],q[2])-3,h=y+1.0-al,rot=C.sideSpot(s,sg,O).rot,G=[[2.6,h,1.15,al+h/2],[2.9,.24,1.4,y+1.1],[1.7,.5,.95,y+1.45]].map(([w,hh,d,yy])=>{const b=new THREE.BoxGeometry(w,hh,d);b.translate(0,yy,0);return b;}),k=new THREE.ConeGeometry(1.32,.42,4,1);k.rotateY(Math.PI/4);k.scale(1,1,.58);k.translate(0,y+1.9,0);G.push(k);
      for(const b of G){jelol(b.index?b.toNonIndexed():b,1,.12,1.05,0);const c=b.index?b.toNonIndexed():b;jelol(c,1,.32,.96,0);const o=new THREE.Mesh(c,mat);o.position.set(q[0],0,q[2]);o.rotation.y=rot;o.name="garda-hidoszlop";o.castShadow=o.receiveShadow=true;o.userData.noMerge=true;C.rangedAdd(o,600);}}}
}

/* ---------- Összeállítás ---------- */
export async function epitPatak(C,T){
  if(!vanPatak())return;const mat=tajAnyag(C.low);T.pr=C.rng(0x9a7a);
  for(const c of T.pat.L){meder(C,T,c,mat);const k=tombok(C,T,c,mat);viztukor(C,T,c,k);eses(C,T,c);await C.szunet();if(!C.el())return;}
  for(const h of HIDLISTA)utiHid(C,T,mat,h);C.stats.garda.hidak=HIDLISTA.map(h=>[Math.round(h.sc),h.R]);
}
/* régi gyaloghíd és malom; a berendezés hívja, mert modellekből áll */
export function patakHazak(C,T){
  if(!vanPatak())return;const c=T.pat.L[0],hely=(u,t)=>{const p=c.pont(u),a=c.pont(u-6),b=c.pont(u+6),dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);return{x:p.x-dz/l*t,z:p.z+dx/l*t,nx:-dz/l,nz:dx/l,bw:p.bw};};
  {const q=hely(c.pad.u+34,0);C.tegy("kohid",[{x:q.x,y:c.viz(c.pad.u+34)+3.4,z:q.z,rot:Math.atan2(-q.nz,q.nx),s:.55}],0,{shadow:!C.low});C.foglalt.push({x:q.x,z:q.z,r:7});}
  const o=c.pad.o,q=hely(c.pad.u,(c.pont(c.pad.u).bw+7.6)*o);
  C.tegy("malom",[{x:q.x,y:c.viz(c.pad.u)+c.pad.h-.05,z:q.z,rot:Math.atan2(-q.nx*o,-q.nz*o)}],0,{shadow:!C.low});C.foglalt.push({x:q.x,z:q.z,r:9});
}
/* parti növényzet: ahol az út közel van, alacsony páfrányos csomók, máshol lombos bozót és fák */
export function patakNoveny(C,T,fa,boz,csom){
  if(!vanPatak())return;const r=C.r,E=C.W/2;
  for(const c of T.pat.L)for(let u=c.uk-6;u<c.ue-10;u+=C.low?1.5:1.1){const p=c.pont(u),a=c.pont(u-4),b=c.pont(u+4),dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1;
    for(const o of[-1,1]){const q=p.bw+1.4+Math.pow(r(),1.5)*9,x=p.x-dz/l*q*o,z=p.z+dx/l*q*o,ut=T.ut(x,z)[0];if(ut<E+4.1||C.foglalt.some(f=>(f.x-x)**2+(f.z-z)**2<f.r*f.r))continue;const y=T.H(x,z),k=r();if(Math.abs(T.H(x+1.5,z)-y)+Math.abs(T.H(x,z+1.5)-y)>6&&k>.3)continue;
      if(ut<24){if(k<.35)boz.push({x,y:y-.1,z,v:k<.2?7:19,h:.7+r()*.9,w:1.1+r()*1.3,c:[.7,.95,.5]});else csom.push({x,y:y-.05,z,w:.7+r()*.7,h:.3+r()*.4,rot:r()*6.28,c:[.75,.95,.5]});}
      else if(k<.62)boz.push({x,y:y-.2,z,v:k<.34?7:19,h:1.1+r()*1.9,w:1.6+r()*2.2,c:[.78+r()*.3,.98+r()*.25,.58]});else if(k<.80)fa(x,z,k<.70?5:13,.36+r()*.22,[.95,1.05,.72],y);}}
}
