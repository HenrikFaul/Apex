/* Garda: közös segédek — zaj, sávok, képek, és a hegyoldal anyaga */
import * as THREE from "three";
const TL=new THREE.TextureLoader(),kepT={};
export const kep=(n,sz=true)=>kepT[n]||(kepT[n]=(()=>{const t=TL.load("./assets/tex/"+n+".webp",undefined,undefined,()=>console.error("Hiányzó kép: "+n));t.wrapS=t.wrapT=THREE.RepeatWrapping;if(sz)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;})());
export const sm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
export const sav=(s,a,b,r=20)=>sm(a-r,a+r,s)*(1-sm(b-r,b+r,s));
const hs=(i,j)=>{let h=Math.imul(i,374761393)+Math.imul(j,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296;};
export const zaj=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return(hs(i,j)*(1-a)+hs(i+1,j)*a)*(1-b)+(hs(i,j+1)*(1-a)+hs(i+1,j+1)*a)*b;};
export const fbm=(x,y)=>zaj(x,y)*.5+zaj(x*2.1+7,y*2.1)*.27+zaj(x*4.3,y*4.3+3)*.15+zaj(x*8.7+1,y*8.7)*.08;

/* ---------- Anyag: szikla, fű-bozót, rakott kőfal, nedves moha egyetlen árnyalóban ---------- */
export const U={uIdo:{value:0}};
const keep={M:new Set(),G:new Set()};
export const tart=m=>{keep.M.add(m);return m;};
export function keepGarda(G,M,T){keep.M.forEach(m=>M.add(m));keep.G.forEach(g=>G.add(g));for(const k in kepT)T.add(kepT[k]);}
let _taj=null;
export function tajAnyag(low){
  if(_taj)return _taj;
  const m=_taj=tart(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.95,metalness:0,envMapIntensity:.55}));
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{tSz:{value:kep("rock")},tFu:{value:kep("gnd-dry")},tPa:{value:kep("gnd-park")},tKo:{value:kep("stone-wall")}});
    s.vertexShader="attribute vec4 aM;attribute float aS;varying vec4 vM;varying float vS;varying vec3 vWP,vWN;\n"+s.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>

 vM=aM;vS=aS;
 #ifdef USE_INSTANCING
 vWP=(instanceMatrix*vec4(position,1.)).xyz;vWN=mat3(instanceMatrix)*normal;vS=aS+instanceMatrix[3].x+instanceMatrix[3].z;
 #else
 vWP=(modelMatrix*vec4(position,1.)).xyz;vWN=mat3(modelMatrix)*normal;
 #endif
`);
    s.fragmentShader=`varying vec4 vM;varying float vS;varying vec3 vWP,vWN;uniform sampler2D tSz,tFu,tPa,tKo;float gRo;vec3 gBu;
float zh(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
float zz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(zh(i),zh(i+vec2(1,0)),f.x),mix(zh(i+vec2(0,1)),zh(i+vec2(1,1)),f.x),f.y);}
vec3 tri(vec3 p,vec3 w,float k){return texture2D(tSz,p.zy*k).rgb*w.x+texture2D(tSz,p.xz*k).rgb*w.y+texture2D(tSz,p.xy*k).rgb*w.z;}
`+s.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
{vec3 n=normalize(vWN),w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;vec3 p=vWP;float d=length(vViewPosition);
 vec3 q=p+vec3(zz(p.xz*.11),zz(p.zy*.13),zz(p.xy*.1))*3.;
 float tav=smoothstep(90.,420.,d);vec3 r=mix(tri(q,w,.075),tri(q.zyx+17.,w.zyx,.021),.35+.5*tav)*mix(vec3(1.),tri(p,w,.0075)*1.9,.75);r=pow(r,vec3(.86))*vec3(1.72,1.68,1.6);r=mix(r,vec3(dot(r,vec3(.33))),.35);                     // világos dolomit
 float reteg=zz(vec2(p.y*.55+zz(p.xz*.03)*5.,zz(p.xz*.02)*3.));r*=.74+.46*reteg;r*=1.-.45*tav*smoothstep(.5,.8,zz(vec2((p.x+p.z)*.045,p.y*.006)));
 float oml=zz(vec2(vS*.0+p.x*.35+p.z*.35,p.y*.05));r=mix(r,r*vec3(.62,.6,.56),smoothstep(.55,.85,oml)*.6);           // víznyomok
 float lum=dot(r,vec3(.33)),nz=zz(p.xz*.045)*.6+zz(p.xz*.17)*.4;
 vec3 f=texture2D(tFu,p.xz*.11).rgb*mix(vec3(1.),texture2D(tFu,p.xz*.017).rgb*1.7,.6),g=texture2D(tPa,p.xz*.1).rgb;
 f=mix(f*vec3(.86,.88,.60),g*vec3(.70,.80,.46),.35+.4*smoothstep(.2,.75,nz));
 float boz=smoothstep(.42,.62,zz(p.xz*.31+p.y*.2)*.55+zz(p.xz*.09-p.y*.06)*.45);
 vec3 b=g*mix(vec3(.26,.31,.17),vec3(.50,.50,.29),zz(p.xz*1.7+p.y));f=mix(f,b,max(boz*.8,smoothstep(120.,900.,d)*.75));                              // macchia
 float lap=n.y+(lum-.32)*.35+(nz-.5)*.22,k=smoothstep(.66,.84,lap-vM.y*.14),bk=smoothstep(.24,.5,n.y+(nz-.5)*.5)*boz*(1.-min(vM.w,1.))*(1.-.75*vM.y);
 vec3 c=mix(mix(r,b*1.05,bk*.92),f,k*(1.-min(vM.w,1.)));
 {float tr=smoothstep(.45,.6,zz(p.xz*.006+3.))*smoothstep(.985,.965,n.y)*smoothstep(.74,.84,n.y)*(1.-min(vM.w,1.)),fr=fract((p.y+zz(p.xz*.03)*2.4)/3.4);tr*=smoothstep(0.,.05,fr)*(1.-smoothstep(.24,.32,fr))*smoothstep(1100.,350.,d);c=mix(c,texture2D(tKo,vec2((p.x+p.z)*.22,p.y*.24)).rgb*vec3(1.25,1.17,1.02)*(1.-.5*smoothstep(.12,0.,fr)),tr*.9);}
 c=mix(c,vec3(dot(c,vec3(.33)))*vec3(.36,.52,.70),smoothstep(1300.,4200.,d)*.8);
 #ifdef KO
 float al=smoothstep(.35,.65,vM.x+(lum-.3)*.25);vec3 ks=texture2D(tKo,abs(n.y)>.72?p.xz*.24:vec2(vS*.24,p.y*.24)).rgb;ks*=(.75+.5*zz(vec2(vS*.12,p.y*.4)))*vec3(1.42,1.3,1.1);
 if(n.y>.8){vec2 g=vec2(p.x*.829+p.z*.559,p.z*.829-p.x*.559)/vec2(.9,.6);g.x+=.5*mod(floor(g.y),2.);vec2 h=abs(fract(g)-.5);float fu=1.-smoothstep(.02,.02+.05*(1.+d*.08),.5-max(h.x,h.y));ks=vec3(.50,.46,.39)*(.72+.42*zh(floor(g)))*(.86+.28*zz(p.xz*2.7))*(1.-.45*fu*smoothstep(60.,10.,d));}
 c=mix(c,ks,al);
 #endif
 float ned=vM.y;if(ned>.01){float mo=smoothstep(.38,.62,zz(p.xz*.6+p.y*.35)*.6+zz(vec2(p.x+p.z,p.y)*1.9)*.4+n.y*.35);
  c*=mix(1.,.62,ned);c=mix(c,vec3(.075,.115,.03)*(1.+1.4*lum),mo*ned*.52);}
 gRo=mix(.95,mix(.32,.8,zz(p.xz*.9+p.y)),ned);c*=vM.z;
 diffuseColor.rgb=c;float hl=dot(c,vec3(.33))*smoothstep(160.,20.,d);hl*=vM.w>1.5?.35:1.;gBu=vec3(dFdx(hl),dFdy(hl),0.);}`)
     .replace("#include <roughnessmap_fragment>","float roughnessFactor=gRo;")
     .replace("#include <emissivemap_fragment>",`if(vM.w>1.5){float a=(fract(vS/15.)-.5)*15.;totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.68,.36)*exp(-a*a*.05)*.30;}`)
     .replace("#include <normal_fragment_maps>",`{vec3 dpx=dFdx(-vViewPosition),dpy=dFdy(-vViewPosition),R1=cross(dpy,normal),R2=cross(normal,dpx);float D=dot(dpx,R1)*faceDirection;vec3 gr=sign(D)*(gBu.x*R1+gBu.y*R2)*.55;normal=normalize(abs(D)*normal-gr);}`);
    if(low)s.fragmentShader="#define KO\n"+s.fragmentShader;else s.fragmentShader="#define KO\n"+s.fragmentShader;};
  m.customProgramCacheKey=()=>"gardataj";m.side=THREE.FrontSide;return m;
}

