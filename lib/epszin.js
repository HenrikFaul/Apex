/* Ép szín: egyetlen NaN vagy végtelen képpontot a fényragyogás (bloom) óriási fekete téglalappá terít.
   Bitre nézzük, mert az isnan()-t több videokártya-fordító kihagyja. */
import * as THREE from "three";

export const EPSZIN=`vec3 epSzin(vec3 c){uvec3 b=floatBitsToUint(c)&uvec3(0x7f800000u);
 return (b.x==0x7f800000u||b.y==0x7f800000u||b.z==0x7f800000u)?vec3(0.):clamp(c,0.,60000.);}
`;
/* Bármilyen árnyaló végére: a kiírt szín mindig véges */
const veg=f=>{const i=f.lastIndexOf("}");return EPSZIN+f.slice(0,i)+"\n gl_FragColor.rgb=epSzin(gl_FragColor.rgb);\n"+f.slice(i);};
export function epAnyag(m){m.fragmentShader=veg(m.fragmentShader);m.needsUpdate=true;return m;}
/* A ragyogás bemenete: innen már nem juthat tovább hibás képpont */
export function epBloom(pass){
  const m=pass.materialHighPassFilter,a="vec4 texel = texture2D( tDiffuse, vUv );";
  if(!m||!m.fragmentShader.includes(a))throw new Error("A ragyogás szűrője megváltozott, a képpontvédelem nem köthető be");
  m.fragmentShader=EPSZIN+m.fragmentShader.replace(a,a+"\n texel.rgb=epSzin(texel.rgb);texel.rgb*=min(1.,10./max(1e-4,max(texel.r,max(texel.g,texel.b))));/* egyetlen szikrázó képpontból ne legyen fehér négyzet */");m.needsUpdate=true;
}
/* A three.js összes beépített anyaga */
const C=THREE.ShaderChunk;
C.common+="\n"+EPSZIN;C.opaque_fragment+="\ngl_FragColor.rgb=epSzin(gl_FragColor.rgb);";
