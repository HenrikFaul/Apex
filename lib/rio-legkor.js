/* Rio légköre: napsugarak az esőerdőben, gomolygó pára, zöld–sárga–kék karneváli füst, konfetti, fénykévék a szambastadion fölött,
   skarlát arák és tukánok az erdőben, fregattmadarak a part fölött. */
import * as THREE from "three";
import {RS} from "./rio-palya.js";
import {tart,U,sm,sav} from "./garda-kozos.js";
import {E,L,any,alag,hid,kozel,ejIdo} from "./rio-kozos.js";
import {HE} from "./rio-falu.js";
const LU={uFeny:{value:0},uPar:{value:0},uKs:{value:new THREE.Color(1,1,1)},uT:U.uIdo,uNap:U.uNap,uFs:{value:0},uNi:{value:0},uKf:{value:0},uKev:{value:0}},K0=new THREE.Vector3();
/* karnevál ereje: a szambastadion és a hajnali befutó; az első rajtnál csak néhány szurkolói füstjelző */
export const karneval=(s,elso)=>Math.max(sav(s,RS.sapucai-160,RS.apoteose+120,120),elso?.42*(1-sm(300,700,s)):Math.max(sm(L-900,L-420,s),1-sm(120,700,s)));
export function legkorAll(s,nap,ni,kod,fg,elso){LU.uFeny.value=nap*(1-ni)*Math.max(.9*sav(s,RS.castorina-1500,RS.boavista,900),1.05*sav(s,RS.boavista,RS.cascatinha+1500,900),.95*sav(s,RS.cascatinha+1500,50400,700));LU.uPar.value=nap*(1-ni)*Math.max(.9*kod,.35*sav(s,RS.vista-900,RS.vista+900,500));if(fg)LU.uKs.value.copy(fg);
  const k=karneval(s,elso);LU.uFs.value=k;LU.uNi.value=ni;LU.uKf.value=elso&&s<1500?0:sav(s,RS.sapucai-60,RS.apoteose+110,60)+(s>L/2?sm(L-420,L-120,s):1-sm(60,380,s));LU.uKev.value=ni*sav(s,RS.vargas-500,RS.apoteose+900,500);}
const ZH="float zh(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float zz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(zh(i),zh(i+vec2(1,0)),f.x),mix(zh(i+vec2(0,1)),zh(i+vec2(1,1)),f.x),f.y);}";
const lapok=()=>{const P=[],R=[],Q=[],K=[],I=[];let n=0;return{egy(x,y,z,q,k=0){for(let j=0;j<4;j++){P.push(x,y,z);R.push(j&1?1:-1,j>>1);Q.push(...q);K.push(k);}I.push(n,n+1,n+2,n+1,n+3,n+2);n+=4;},db:()=>n/4,kesz(){const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(P,3));g.setAttribute("aR",new THREE.Float32BufferAttribute(R,2));g.setAttribute("aQ",new THREE.Float32BufferAttribute(Q,4));g.setAttribute("aK",new THREE.Float32BufferAttribute(K,1));g.setIndex(I);return g;}};};
const ki=(C,g,m,nev,ro)=>{const o=new THREE.Mesh(g,m);o.name=nev;o.frustumCulled=false;o.renderOrder=ro;o.userData.noMerge=true;C.G.add(o);return o;};
export function legkor(C,T){
  const r=C.rng(0xfe21),{low}=C,s2=low?.35:1,St=C.stats.dolomiti;
  /* ---------- napsugarak a lombok közt ---------- */
  {const l=lapok();for(let s=RS.castorina-1800;s<50600;s+=13/s2){if(T.er(s,1)+T.er(s,-1)<110||r()<.25)continue;const sg=r()<.5?-1:1,o=r()<.4?r()*(E+2):E+1+Math.pow(r(),1.3)*22,p=C.sideSpot(s,sg,o);l.egy(p.x,T.fold(p.x,p.z)-1,p.z,[20+r()*14,1.1+r()*2.6,.42+r()*.5,r()]);}
   ki(C,l.kesz(),any("rpa",()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:LU,vertexShader:`attribute vec2 aR;attribute vec4 aQ;uniform vec3 uNap;uniform float uT,uFeny;varying vec3 vQ;
 void main(){vec3 t=normalize(vec3(uNap.x,max(uNap.y,.55)*1.5,uNap.z)),b=position+t*aQ.x*aR.y,c=normalize(cross(t,cameraPosition-b));vec3 p=b+c*aR.x*aQ.y*(.75+.5*aR.y);float d=distance(p,cameraPosition);
 vQ=vec3(aR,aQ.z*(.55+.45*sin(uT*.23+aQ.w*40.))*smoothstep(12.,40.,d)*smoothstep(260.,110.,d)*uFeny);gl_Position=vQ.z>.004?projectionMatrix*viewMatrix*vec4(p,1.):vec4(2.,2.,2.,1.);}`,
     fragmentShader:"varying vec3 vQ;void main(){float a=1.-vQ.x*vQ.x;a*=a*smoothstep(0.,.22,vQ.y)*smoothstep(1.,.45,vQ.y);gl_FragColor=vec4(vec3(1.,.90,.60)*a*vQ.z*.17,1.);}"})),"rio-napsugar-uj-",6);St.paszta=l.db();}
  /* ---------- pára és színes füst ---------- */
  {const l=lapok(),pad=(a,b,db,o0,o1,e)=>{for(let i=0;i<db*s2;i++){const s=a+r()*(b-a),sg=r()<.5?-1:1,o=E+o0+r()*(o1-o0),p=C.sideSpot(s,sg,o),h=2.2+r()*3.6;l.egy(p.x,T.fold(p.x,p.z)+h*.6,p.z,[11+r()*15,h,e*(.6+.5*r()),r()]);}};
   pad(RS.boavista-800,RS.cascatinha+1500,150,3,40,.6);pad(HE.viz-20,HE.viz+60,8,14,30,.6);pad(RS.vista-700,RS.vista+700,40,6,60,.5);pad(47500,49500,50,6,50,.45);
   const fu=(a,b,lep,o0,o1)=>{let i=0;for(let s=a;s<b;s+=lep*(low?2:1),i++)for(const sg of[-1,1]){const p=C.sideSpot(T.s2(s+r()*4),sg,E+o0+r()*(o1-o0)),c=1+(i+(sg>0?1:0))%3;for(let k=0;k<(low?3:8);k++)l.egy(p.x,p.y+2.2,p.z,[1,1,.85,r()],c);}};
   fu(L-330,L+60,24,3.4,6.5);fu(62500,63110,46,3.6,7);
   ki(C,l.kesz(),any("rgo",()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:LU,vertexShader:`attribute vec2 aR;attribute vec4 aQ;attribute float aK;uniform float uT,uPar,uFs;varying vec4 vQ;varying vec3 vK;
 void main(){vec3 p=position;vec2 m=aQ.xy,R=vec2(aR.x,aR.y*2.-1.);float a=aQ.z*uPar,f=0.;if(aK>.5){float t=fract(uT*.075+aQ.w*7.31);m=vec2(.7+t*7.5);p+=vec3(t*t*7.*sin(aQ.w*40.)+t*3.,t*12.,t*t*7.*cos(aQ.w*31.));a=1.6*aQ.z*uFs*smoothstep(0.,.05,t)*(1.-t)*sqrt(1.-t);f=1.-t;}else p.xz+=3.*vec2(sin(uT*.05+aQ.w*50.),cos(uT*.043+aQ.w*37.));
 float d=distance(p,cameraPosition);a*=smoothstep(4.,aK>.5?10.:24.,d)*smoothstep(620.,300.,d);vK=vec3(aK,f,aQ.w);vQ=vec4(R,a,aQ.w);vec4 v=viewMatrix*vec4(p,1.);v.xy+=R*m;gl_Position=a>.006?projectionMatrix*v:vec4(2.,2.,2.,1.);}`,
     fragmentShader:`uniform float uT,uNi;uniform vec3 uKs;varying vec4 vQ;varying vec3 vK;${ZH}
 void main(){vec2 q=vQ.xy*(vK.x>.5?vec2(1.6):vec2(3.,1.1))+vQ.w*60.+vec2(uT*.05,-uT*.02);float n=zz(q*1.3)*.55+zz(q*2.9+7.)*.30+zz(q*6.1)*.15,k=max(0.,1.-dot(vQ.xy,vQ.xy)),a=k*k*smoothstep(.22,.78,n+k*.25)*vQ.z;
 vec3 c=uKs*1.10;if(vK.x>.5){vec3 f=vK.x<1.5?vec3(.03,.62,.16):vK.x<2.5?vec3(1.,.66,.03):vec3(.05,.20,.85);c=f*mix(.75+.45*n+.25*vQ.y,.26+1.5*vK.y*vK.y*vK.y,uNi)+uKs*.10*(1.-uNi);}if(a<.004)discard;gl_FragColor=vec4(c,a*.78);}`})),"rio-gomoly-uj-",5);St.gomoly=l.db();}
  /* ---------- konfetti: a kamerával mozgó, önmagába forduló mező ---------- */
  {const n=low?260:1500,p=new Float32Array(n*3),f=new Float32Array(n);for(let i=0;i<n;i++){p.set([r(),r(),r()],i*3);f[i]=r();}const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(p,3));g.setAttribute("aF",new THREE.BufferAttribute(f,1));
   const M=any("rko",()=>new THREE.ShaderMaterial({transparent:false,uniforms:{...LU,uH:{value:720}},vertexShader:`attribute float aF;uniform float uT,uKf,uH;varying vec3 vC;varying float vF;void main(){vec3 B=vec3(70.,17.,70.),v=vec3(sin(uT*.9+aF*50.)*.6,-uT*(1.1+aF*.9),cos(uT*.8+aF*70.)*.6),q=position*B+v,p=cameraPosition+mod(q-cameraPosition,B)-B*.5+vec3(0.,4.,0.);
 float k=fract(aF*31.7);vC=k<.34?vec3(.03,.60,.16):k<.70?vec3(1.,.72,.05):k<.86?vec3(.06,.24,.90):vec3(.95);vF=uT*(5.+aF*6.)+aF*90.;vC*=.55+.6*abs(sin(vF*.7));vec4 m=viewMatrix*vec4(p,1.);float d=-m.z;gl_Position=aF<uKf&&d>1.5?projectionMatrix*m:vec4(2.,2.,2.,1.);gl_PointSize=clamp(.085*uH*projectionMatrix[1][1]*.5/max(d,.5),1.4,15.);}`,
     fragmentShader:"uniform float uNi;varying vec3 vC;varying float vF;void main(){vec2 p=gl_PointCoord*2.-1.;float c=cos(vF*.4),s=sin(vF*.4);p=mat2(c,-s,s,c)*p;if(abs(p.x)>.62||abs(p.y)>.18+.55*abs(sin(vF)))discard;gl_FragColor=vec4(vC*mix(1.,.62,uNi),1.);}"}));
   const o=new THREE.Points(g,M);o.name="rio-konfetti-uj-";o.frustumCulled=false;o.userData.noMerge=true;C.G.add(o);C.anims.push(()=>{o.visible=LU.uKf.value>.01;M.uniforms.uH.value=C.renderer?C.renderer.domElement.height:innerHeight*(devicePixelRatio||1);});}
  /* ---------- fénykévék: söprő reflektorok a lelátók mögül ---------- */
  {const l=lapok();let i=0;for(let s=62500;s<63120;s+=low?92:46)for(const sg of[-1,1]){const p=C.sideSpot(s,sg,E+24);l.egy(p.x,p.y+13,p.z,[150,9,.9,r()],i++%3);}
   const o=ki(C,l.kesz(),any("rke",()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:LU,vertexShader:`attribute vec2 aR;attribute vec4 aQ;attribute float aK;uniform float uT,uKev;varying vec3 vQ;varying float vK;
 void main(){float w=uT*(.22+.2*aQ.w)+aQ.w*40.;vec3 t=normalize(vec3(sin(w)*.55,1.,cos(w*.83)*.55)),b=position+t*aQ.x*aR.y,c=normalize(cross(t,cameraPosition-b));vec3 p=b+c*aR.x*mix(.35,aQ.y,aR.y);vK=aK;vQ=vec3(aR,aQ.z*uKev*smoothstep(1500.,600.,distance(p,cameraPosition)));gl_Position=vQ.z>.004?projectionMatrix*viewMatrix*vec4(p,1.):vec4(2.,2.,2.,1.);}`,
     fragmentShader:"varying vec3 vQ;varying float vK;void main(){float a=1.-vQ.x*vQ.x;a*=a*pow(1.-vQ.y,1.4);vec3 c=vK<.5?vec3(.10,1.,.32):vK<1.5?vec3(1.,.74,.16):vec3(.62,.22,1.);gl_FragColor=vec4(c*a*vQ.z*.30,1.);}"})),"rio-fenykeve-uj-",6);C.anims.push(()=>{o.visible=LU.uKev.value>.01;});}
  madarak(C,T,r);
}
/* ---------- madarak: test, hosszú farok, csapkodó szárny; fajta: 0 ara, 1 tukán, 2 fregattmadár ---------- */
function madarak(C,T,r){
  const P=[],S=[],F=[],be=(a,b,c,sz,f)=>{P.push(...a,...b,...c);for(let i=0;i<3;i++){S.push(...sz);F.push(f);}};
  /* +z előre; F: a szárnyfesztávon mért hely, előjeles; S: szín a rétegekből: x=test, y=szárny közepe, z=szárnyvég és farok */
  const T0=[1,0,0],KZ=[0,1,0],VG=[0,0,1],CS=[0,0,0],n=[0,.05,.46],h=[0,.0,-.32];for(const e of[-1,1]){be(n,[e*.10,0,.12],h,T0,0);be(n,[0,-.11,.1],[e*.10,0,.12],T0,0);be([e*.10,0,.12],[0,-.11,.1],h,T0,0);be([0,.05,.46],[e*.05,.0,.42],[0,-.03,.62],CS,0);
    const a=[e*.08,.02,.24],b=[e*.08,.02,-.16],c=[e*.34,.03,.30],d=[e*.34,.03,-.20],g=[e*.62,.03,.20],k=[e*.60,.03,-.18],v=[e*.88,.03,-.10];be(a,c,b,T0,e*.2);be(c,d,b,KZ,e*.34);be(c,g,d,KZ,e*.5);be(g,k,d,VG,e*.62);be(g,v,k,VG,e*.8);be(h,[e*.07,.0,-.36],[0,.02,-1.05],VG,0);}
  const g=new THREE.InstancedBufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(P,3));g.setAttribute("aS",new THREE.Float32BufferAttribute(S,3));g.setAttribute("aW",new THREE.Float32BufferAttribute(F,1));
  const H=[],V=[],raj=(s,sg,o,m,R,db,f)=>{const p=C.sideSpot(T.s2(s),sg,o),y=Math.max(p.y,T.racs(p.x,p.z))+m;for(let i=0;i<db*(C.low?.5:1);i++){H.push(p.x+(r()-.5)*12,y+(r()-.5)*5,p.z+(r()-.5)*12,R*(.8+r()*.4));V.push(r()*.35+Math.floor(r()*2)*.5,.8+r()*.4,f,r());}};
  for(const[s,db]of[[32600,4],[36100,5],[39300,5],[40250,6],[HE.viz-60,7],[41600,4],[45800,4],[47900,5]])raj(s,r()<.5?-1:1,8,9,26+r()*14,db,0);for(const s of[37600,40500,40900,46800])raj(s,1,6,7,18,2,1);
  for(const s of[120,900,5700,6700,7900,9300,11200,15300,16900,59950,68700])raj(s,T.ten(s,1)<T.ten(s,-1)?1:-1,60,26,45,5,2);
  g.setAttribute("aH",new THREE.InstancedBufferAttribute(new Float32Array(H),4));g.setAttribute("aV",new THREE.InstancedBufferAttribute(new Float32Array(V),4));g.instanceCount=H.length/4;
  const o=ki(C,g,any("rma",()=>new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:LU,vertexShader:`attribute vec3 aS;attribute float aW;attribute vec4 aH,aV;uniform float uT,uNi;varying vec3 vC;varying float vD;
 void main(){float f=aV.z,w=uT*(f>1.5?.10:.26)*aV.y+aV.x*6.283,cs=sin(uT*(f>1.5?2.2:10.)*aV.y+aV.w*40.)*(f>1.5?.18:.62);vec3 q=position;q.y+=abs(aW)*cs*.9;if(f>1.5){q.x*=1.55;q.z*=.8;}else if(f>.5){q.z=q.z<-.4?q.z*.6:q.z;if(aS.x+aS.y+aS.z<.5)q.z+=.16;}q*=f>1.5?1.15:1.0;
 float kb=.35*cos(w);float c=cos(kb),s=sin(kb);q.xy=mat2(c,-s,s,c)*q.xy;vec2 e=vec2(-sin(w),1.35*cos(w));e/=length(e);vec3 el=vec3(e.x,0.,e.y),jo=vec3(e.y,0.,-e.x),p=aH.xyz+vec3(cos(w)*aH.w,sin(w*2.3+aV.w*6.)*2.,sin(w)*aH.w*1.35)+jo*q.x+el*q.z+vec3(0.,q.y,0.);
 vec3 a=vec3(.90,.045,.025),b=vec3(1.,.62,.04),d=vec3(.03,.16,.72),cr=vec3(.92,.88,.80);if(f>1.5){a=vec3(.045);b=vec3(.06);d=vec3(.05);cr=vec3(.6,.55,.5);}else if(f>.5){a=vec3(.02);b=vec3(.03);d=vec3(.025);cr=vec3(1.,.42,.03);}
 vC=(aS.x*a+aS.y*b+aS.z*d+(1.-aS.x-aS.y-aS.z)*cr)*(.75+.35*step(0.,cs)+.2*q.y)*mix(1.,.15,uNi);vec4 v=viewMatrix*vec4(p,1.);vD=-v.z;gl_Position=projectionMatrix*v;}`,
   fragmentShader:"uniform vec3 uKs;uniform float uPar;varying vec3 vC;varying float vD;void main(){gl_FragColor=vec4(mix(vC,uKs,1.-exp(-vD*(.0006+.0022*uPar))),1.);}"})),"rio-madar-uj-",0);C.stats.dolomiti.madar=H.length/4;
}
/* ---------- szakaszok saját visszfénye: zöld erdei félhomály; meleg városi éjszaka ---------- */
export function hangulatEg(renderer,f){
  const s=new THREE.Scene(),g=new THREE.SphereGeometry(10,40,28),c=[],p=g.attributes.position,k=new THREE.Color(),q=f==="erdo"?[[-1,.045,.055,.025],[-.02,.06,.075,.03],[.12,.10,.15,.055],[.42,.20,.27,.12],[.66,.70,.76,.62],[1,.95,1.0,.92]]:[[-1,.10,.08,.05],[-.02,.16,.12,.08],[.03,.9,.52,.28],[.22,.30,.20,.26],[.5,.10,.10,.19],[1,.05,.06,.12]];
  for(let i=0;i<p.count;i++){const a0=Math.atan2(p.getZ(i),p.getX(i)),y=p.getY(i)/10+(Math.abs(p.getY(i))<6?.07*Math.sin(a0*11):0);let j=0;while(j<q.length-2&&y>q[j+1][0])j++;const a=q[j],b=q[j+1],t=Math.min(1,Math.max(0,(y-a[0])/(b[0]-a[0])));k.setRGB(a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t,a[3]+(b[3]-a[3])*t);if(f!=="erdo"&&y>0&&y<.3){const z=Math.max(0,Math.sin(a0*7))**6;k.r+=z*1.8;k.g+=z*(1.2+.6*Math.sin(a0*3));k.b+=z*.6*(1+Math.sin(a0*5));}c.push(k.r,k.g,k.b);}
  g.setAttribute("color",new THREE.Float32BufferAttribute(c,3));const m=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide});s.add(new THREE.Mesh(g,m));const e=new THREE.PMREMGenerator(renderer),t=e.fromScene(s,.02).texture;e.dispose();g.dispose();m.dispose();return t;}
