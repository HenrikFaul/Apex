/* Zajkép: a domboldal, a szikla, a fű foltjai egy 256×256-os táblából jönnek.
   Korábban minden képpont maga számolta ki a négy sarokpont véletlen értékét (egy sziklafalon 25-30-szor), ez fűtötte a telefont.
   A rajzolat ugyanaz a fajta sima zaj, csak egyetlen képolvasás; 256 rácsonként ismétlődik. */
import * as THREE from "three";
const N=256,tabla=(a,b,c)=>{const d=new Uint8Array(N*N);for(let j=0;j<N;j++)for(let i=0;i<N;i++){const h=Math.sin(i*a+j*b)*c;d[j*N+i]=Math.floor((h-Math.floor(h))*256);}
  const t=new THREE.DataTexture(d,N,N,THREE.RedFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t;};
export const zajU={tZaj:{value:tabla(12.98,78.23,43758.5)}};
/* nev(p): 0 és 1 közötti sima zaj, a rácspontok az egész koordináták */
export const zajF=nev=>`uniform sampler2D tZaj;
float ${nev}(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(tZaj,(mod(i,256.)+f+.5)/256.,0.).r;}
`;
