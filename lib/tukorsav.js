/* Nedves út tükörképe második kirajzolás nélkül. Telefonon (és ott, ahol a lassulásvédelem kikapcsolta a valódi tükröt) az út az utca két oldaláról
   előre elkészített fényszalagból tükröz: neontáblák, lampionok, sárkányok, lelátók a valódi helyükön, a nedvességgel függőleges csíkká nyúlva.
   A szalagot a scripts/props/tukorsav.cjs készíti a játék saját díszletéből; ha a díszlet fényei változnak, újra kell futtatni. */
import * as THREE from "three";
/* pálya: [kép, kezdet m, vég m, magasság m]; ha a vég 0, a szalag a teljes kört lefedi */
const SZALAG={nippon:["assets/tex/ts-nippon.webp",24120,28590,45],rio:["assets/tex/ts-rio.webp",60900,63480,45]};
for(const p of["singapore","las-vegas","monaco","abu-dhabi","neon-city","jeddah","miami","baku","budapest","qiddiya","bahrain","qatar"])SZALAG[p]=["assets/tex/ts-"+p+".webp",0,0,45];
const ures=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1);ures.needsUpdate=true;
export const savU={uTsKep:{value:ures},uTsA:{value:new THREE.Vector4(0,1,0,6.5)},uTsB:{value:new THREE.Vector4(45,14,0,0)}};
/* uTsA: kezdet, sorok száma, erő, az út félszélessége · uTsB: magasság, a falak távolsága, a kör hossza (nyílt pályán 0), – */
export const SAV_GLSL=`
uniform sampler2D uTsKep;uniform vec4 uTsA,uTsB;
vec3 tsMinta(float s,float h,float old,float lod){
  float q=s-uTsA.x;if(uTsB.z>0.)q=mod(q,uTsB.z);float x=q/1016.,n=uTsA.y*2.,p=exp2(lod)*.5/48.,v=sqrt(max(h,0.)/uTsB.x);if(x<0.||x>=uTsA.y||v>=1.)return vec3(0.);
  float r=floor(x);vec3 c=textureLod(uTsKep,vec2((fract(x)*2032.+8.)/2048.,(r*2.+old+clamp(v,p,1.-p))/n),lod).rgb;return c*c*4.;}
/* n: a nedves felület iránya, V: a kamera felé, u: hely az út szélességében (0..1), s: méter, w: x film, y tócsa */
vec3 tukorSav(vec3 P,vec3 n,vec3 fel,vec2 uv,vec3 w){
  vec3 V=normalize(P),px=-dFdx(P),py=-dFdy(P),a=cross(py,fel),b=cross(fel,px);float d=dot(px,a);if(abs(d)<1e-12)return vec3(0.);
  vec3 N=normalize((dFdx(uv.x)*a+dFdy(uv.x)*b)*sign(d)),T=cross(fel,N),R=reflect(-V,n);
  float x=(uv.x-.5)*2.*uTsA.w,rn=dot(R,N),old=step(0.,rn),tw=(uTsB.y-x*sign(rn))/max(abs(rn),.004),s=uv.y*11.+dot(R,T)*min(tw,300.),ry=max(dot(R,fel),.004),ce=max(dot(V,fel),0.);
  float lod=clamp(log2(1.+tw*.03),0.,2.6),el=exp(-tw/210.),pu=w.y;
  /* a vizes szemcse függőlegesen húzza szét a fényt, a tócsa élesen tükröz */
  vec3 c=tsMinta(s,tw*ry,old,lod*.6+(1.-pu)*.8)*mix(.42,1.,pu);
  if(pu<.98)c+=(tsMinta(s,tw*(ry*.40+.012),old,lod+1.2)*.34+tsMinta(s,tw*(ry*1.55+.05),old,lod+1.4)*.40)*(1.-pu);
  c*=.45+.70*smoothstep(.03,.42,max(c.r,max(c.g,c.b)));/* a fényforrás csillan, a félhomály alig; a fehér kirakat nem mossa el a színes neont */
  c/=1.+.95*min(c.r,min(c.g,c.b));float f=.05+.95*pow(1.-ce,4.);return c*el*f*(.25+.75*w.x)*(2.1+1.3*pu)*uTsA.z;}
`;
const kepek=new Map();let most=null;
function kep(id){const a=SZALAG[id];let k=kepek.get(id);if(!k){k={t:null};kepek.set(id,k);new THREE.TextureLoader().load(a[0],t=>{t.flipY=false;t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;k.t=t;});}return k.t;}
/* az aktuális pálya szalagja előre betöltődik; más pályára váltva felszabadul */
export function savPalya(id,kell){if(most&&most!==id){const k=kepek.get(most);if(k&&k.t)k.t.dispose();kepek.delete(most);savU.uTsKep.value=ures;}most=SZALAG[id]?id:null;if(most&&kell)kep(most);}
/* képkockánként: s a hely, ned: nedvesség, fel: 0..1 mennyire világít az utca, tukor: megy-e a valódi tükör, fel_sz: az út félszélessége, hossz: a pálya hossza */
export function savFrissit(id,s,ned,fel,tukor,fel_sz,hossz){
  const a=SZALAG[id];let e=0;if(a&&!tukor&&ned>.05&&fel>.02&&(!a[2]||s>a[1]-250&&s<a[2]+20)){const t=kep(id);if(t){savU.uTsKep.value=t;savU.uTsA.value.set(a[1],Math.ceil(((a[2]||hossz)-a[1])/1016),0,fel_sz);savU.uTsB.value.x=a[3];savU.uTsB.value.z=a[2]?0:hossz;e=fel*(a[2]?Math.min(1,(s-a[1]+250)/200):1);}}
  savU.uTsA.value.z=e;return e;
}
