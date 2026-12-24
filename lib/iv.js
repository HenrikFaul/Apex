/* Ideális ív: az aszfaltra vetített, izzó nyilak. A soruk a jó vonalat adja (kint–bent–kint), a színük a teendőt:
   zöld = mehet a gáz, sárga = engedd el vagy tartsd a tempót, piros = fékezz. Ahol a piros kezdődik, onnan elég a féktáv.
   Minden a pálya saját pontjaiból és az autó pillanatnyi tapadásából, fékjéből számolódik, ezért bármelyik pályán működik. */
import * as THREE from "three";
const kor=(i,n)=>((i%n)+n)%n,szorit=(v,a,b)=>v<a?a:v>b?b:v;
let P=null,lat=null,gIv=null,gUt=null,irany=null,KOZ=4.6,CELLA=4.6;

/* Az ív: az útszélek között a görbület négyzetösszegét csökkenti (kis súllyal a megtett utat is), durva felosztástól a finomig. */
export function ivSzamol(p){
  const {samples:C,sides:O,N,szel,nyilt:ny}=p,W=Math.max(1.4,szel/2-1.5);P=p;KOZ=N*p.segLen/Math.round(N*p.segLen/4.6);
  let x=null,M0=0;
  for(const l of[40,20,10,5,2,1]){
    const M=Math.max(24,Math.round(N/l)),id=new Int32Array(M),y=new Float64Array(M),X=new Float64Array(M),Z=new Float64Array(M),lam=(N*p.segLen/M/90)**2;
    const tesz=(j,v)=>{const i=id[j];y[j]=v;X[j]=C[i].x+O[i].x*v;Z[j]=C[i].z+O[i].z*v;};
    for(let j=0;j<M;j++){id[j]=Math.round(j*N/M)%N;let v=0;if(x){const f=j*M0/M,a=Math.floor(f),t=f-a;v=x[a%M0]*(1-t)+x[(a+1)%M0]*t;}tesz(j,v);}
    for(let it=l>5?240:l>1?130:80;it--;)for(let j=ny?2:0,V=ny?M-2:M;j<V;j++){
      const a=kor(j-2,M),b=kor(j-1,M),c=(j+1)%M,d=(j+2)%M,o=O[id[j]];
      const gx=X[a]+X[d]-4*(X[b]+X[c])+6*X[j]-lam*(X[b]+X[c]-2*X[j]),gz=Z[a]+Z[d]-4*(Z[b]+Z[c])+6*Z[j]-lam*(Z[b]+Z[c]-2*Z[j]);
      tesz(j,szorit(y[j]-1.5*(gx*o.x+gz*o.z)/(6+2*lam),-W,W));}
    x=y;M0=M;}
  lat=x;gIv=gorbulet(lat);gUt=gorbulet(null);nyilak.count=0;szam.fill(-1);
  irany=new Float64Array(N);const q=Math.max(1,Math.round(2.5/p.segLen)),X=i=>C[i].x+O[i].x*lat[i],Z=i=>C[i].z+O[i].z*lat[i];for(let i=0;i<N;i++){const a=ny?Math.max(0,i-q):kor(i-q,N),b=ny?Math.min(N-1,i+q):(i+q)%N;irany[i]=Math.atan2(X(a)-X(b),Z(a)-Z(b));}
}
/* Görbület (1/m) a vonal mentén: három, egymástól kb. 6 méterre lévő pont köré írt kör, enyhén simítva */
function gorbulet(l){
  const {samples:C,sides:O,N,nyilt:ny}=P,q=Math.max(1,Math.round(6/P.segLen)),X=new Float64Array(N),Z=new Float64Array(N),g=new Float64Array(N),k=new Float64Array(N);
  for(let i=0;i<N;i++){const v=l?l[i]:0;X[i]=C[i].x+O[i].x*v;Z[i]=C[i].z+O[i].z*v;}
  for(let i=ny?q:0;i<(ny?N-q:N);i++){const a=kor(i-q,N),b=(i+q)%N,ux=X[i]-X[a],uz=Z[i]-Z[a],vx=X[b]-X[i],vz=Z[b]-Z[i];
    k[i]=2*(ux*vz-uz*vx)/Math.max(Math.hypot(ux,uz)*Math.hypot(vx,vz)*Math.hypot(X[b]-X[a],Z[b]-Z[a]),1e-6);}
  for(let i=0;i<N;i++){let o=0,su=0;for(let n=-q;n<=q;n++){const t=q+1-Math.abs(n);o+=t*k[kor(i+n,N)];su+=t;}g[i]=o/su;}
  /* S-kanyar: ahol 35 méteren belül ellentétes ívbe kell átkormányozni, ott kisebb tempó tartható */
  const t=Math.max(1,Math.round(35/P.segLen)),e=new Float64Array(N);
  for(let i=0;i<N;i++){let a=0,b=0;for(let n=-t;n<=t;n++){const v=g[kor(i+n,N)];if(v>a)a=v;else if(v<b)b=v;}e[i]=Math.abs(g[i])+.4*Math.min(a,-b);}
  return e;
}
export const ivAdat=()=>({lat,gIv,gUt,koz:KOZ});
/* Teendő d méterrel előrébb: 1 gáz … 0 tempó tartása … −1 fék */
export const ivTeendo=d=>tn[szorit(Math.round(d/CELLA),0,H)];

/* ---- a nyilak ---- */
const DB=46,ELORE=DB*4.6,H=112,vk=new Float64Array(H+1),tn=new Float64Array(H+1),szam=new Int32Array(DB).fill(-1),ter=new Float32Array(DB);
const anyag=new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-40,
  blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{uFeny:{value:1}},
  vertexShader:"attribute vec4 aC;varying vec2 vP;varying vec4 vC;void main(){vP=vec2(position.x,-position.z);vC=aC;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}",
  fragmentShader:`uniform float uFeny;varying vec2 vP;varying vec4 vC;
 void main(){float x=abs(vP.x),a=(abs(vP.y-.66+x*1.22)-.45)*.634,b=x-.98,d=max(a,b),k=length(max(vec2(a,b),0.)),w=max(fwidth(d)*.75,.005);
 float mag=1.-smoothstep(-w,w,d),izz=(.72*exp(-k*k*15.)+.36*exp(-k*3.2))*smoothstep(1.62,1.25,x)*smoothstep(1.98,1.6,abs(vP.y)),bel=smoothstep(.0,-.24,d);
 float al=vC.a*mix(izz,.96,mag);if(al<.004)discard;
 gl_FragColor=vec4(mix(vC.rgb*1.25,vC.rgb*1.6+vec3(1.5)*(.10+.42*bel)*(.45+.75*vC.g),mag)*uFeny,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor=vec4(gl_FragColor.rgb*al,al*.96);}`});
const lap=new THREE.PlaneGeometry(3.3,4);lap.rotateX(-Math.PI/2);
const szin=new THREE.InstancedBufferAttribute(new Float32Array(DB*4),4);szin.setUsage(THREE.DynamicDrawUsage);lap.setAttribute("aC",szin);
export const nyilak=new THREE.InstancedMesh(lap,anyag,DB);
nyilak.name="idealisIv";nyilak.frustumCulled=false;nyilak.renderOrder=3;nyilak.visible=false;nyilak.userData.noMerge=true;
const ZOLD=[.03,1,.20],SARGA=[1,.66,.02],PIROS=[1,.025,.02],A=new THREE.Vector3(),B=new THREE.Vector3(),F=new THREE.Vector3(),J=new THREE.Vector3(),E=new THREE.Vector3(),Mt=new THREE.Matrix4();

/* A vonal s. méterénél lévő pont az út felületén. magas(i,a,lat): az út magassága */
function pont(s,ki,magas){
  const {samples:C,sides:O,N,segLen:h}=P,f=kor(s/h,N),i=Math.floor(f)%N,j=(i+1)%N,a=f-Math.floor(f),l=lat[i]*(1-a)+lat[j]*a;
  return ki.set((C[i].x+O[i].x*l)*(1-a)+(C[j].x+O[j].x*l)*a,magas(i,a,l),(C[i].z+O[i].z*l)*(1-a)+(C[j].z+O[j].z*l)*a);
}
/* o: be 0 ki · 1 csak a kanyaroknál · 2 végig; s, v, orr az autó helye, sebessége és iránya; tapad(v) oldalgyorsulás-határ, gyors(v) gyorsulás,
   fek lassulás, kozep: mennyire számítson az út közepének íve (aki nem kormányoz rá a vonalra, annak ez a mérvadó) */
export function ivFrissit(dt,o){
  nyilak.visible=!!(o.be&&P);if(!nyilak.visible){szam.fill(-1);return;}
  const {N}=P,m=Math.max(1,Math.round(4.6/P.segLen)),h=CELLA=m*P.segLen,i0=Math.floor(o.s/h),e=o.s/h-i0,fek=o.fek; // a terv ~4,6 m-es lépésekben, fél kilométerre előre
  for(let k=0;k<=H;k++){let g=1e-4;for(let n=0;n<m;n++){const i=kor((i0+k)*m+n,N);g=Math.max(g,gIv[i],gUt[i]*o.kozep);}g*=1+1.6*g; /* hajtűben ráhagyás: ott a vonalat nehezebb eltalálni */ let v=45;for(let n=0;n<3;n++)v=Math.min(120,Math.sqrt(o.tapad(v)/g));vk[k]=v;}
  for(let k=1;k<9;k++){const d=irany[kor((i0+k)*m,N)]-o.orr,t=(Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))-.07)/((k-e)*h+3); // amíg az orr nem fordult rá az ívre, nincs korai zöld
    if(t>1e-3)for(let n=0;n<2;n++)vk[k]=Math.min(vk[k],Math.sqrt(o.tapad(vk[k])/t));}
  for(let k=H;k--;)vk[k]=Math.min(vk[k],Math.sqrt(vk[k+1]*vk[k+1]+2*fek*h));
  let v=Math.max(o.v,3); // a terv az autó mostani sebességéből indul: ettől pontos a féktáv
  for(let k=0;k<H;k++){const u=k?h:h*(1-e),gy=Math.max(o.gyors(v),.05),sz=Math.sqrt(v*v+2*gy*u),c=vk[k+1];
    if(sz<=c){tn[k]=1;v=sz;continue;}
    const l=(c*c-v*v)/(2*u);if(l>=0){tn[k]=Math.min(1,l/gy*1.5);v=c;}
    else{tn[k]=-Math.min(1,-l/(fek*.42));v=l<-fek*1.25?Math.sqrt(Math.max(9,v*v-2.5*fek*u)):c;}}
  tn[H]=tn[H-1];
  const w0=Math.ceil((o.s+3.5)/KOZ),sima=1-Math.exp(-dt*9);let ujMt=false;
  for(let n=0;n<DB;n++){const w=w0+n,q=kor(w,DB),s=w*KOZ,d=s-o.s,f=szorit(d/h+e,1,H-1.01),i=Math.floor(f),a=f-i;
    const t=(tn[i-1]+tn[i]*2+tn[i+1])*.25*(1-a)+(tn[i]+tn[i+1]*2+tn[i+2>H?H:i+2])*.25*a;
    if(szam[q]!==w){szam[q]=w;ter[q]=t;ujMt=true;
      pont(s-1.1,A,o.magas);pont(s+1.1,B,o.magas);F.subVectors(B,A).normalize();const g=kor(Math.round(s/P.segLen),N),O=P.sides[g];
      J.set(O.x,o.lejto(g),O.z);E.crossVectors(J,F).normalize();if(E.y<0)E.negate();J.crossVectors(F,E).normalize();F.negate();
      Mt.makeBasis(J,E,F).setPosition(pont(s,A,o.magas).addScaledVector(E,.055));nyilak.setMatrixAt(q,Mt);}
    const c=ter[q]+=(t-ter[q])*sima,z=szorit(c/.55,-1,1),X=z>0?ZOLD:PIROS,m=Math.abs(z);
    let al=szorit((d-3.5)/5,0,1)*szorit((ELORE-d)/60,0,1);
    if(o.be===1){let kell=0;for(let r=-8;r<=8;r+=2)kell=Math.max(kell,1-tn[szorit(i+r,0,H)]);al*=szorit(kell*1.6,0,1);}
    if(c<-.3)al*=.86+.14*Math.sin(o.t*9-w*.55); // a fékezős szakasz lüktetve fut előre
    szin.setXYZW(q,SARGA[0]+(X[0]-SARGA[0])*m,SARGA[1]+(X[1]-SARGA[1])*m,SARGA[2]+(X[2]-SARGA[2])*m,al);}
  nyilak.count=DB;szin.needsUpdate=true;if(ujMt)nyilak.instanceMatrix.needsUpdate=true;anyag.uniforms.uFeny.value=o.feny;
}
