/* A mért pályák talaja a pályán kívül: városi kőburkolat és sivatagi homok.
   Mindkettő a világkoordinátákból rajzol, így nem ismétlődik; a finom részletek csak közelről látszanak, távolabb a nagy foltok maradnak. */
import {zajU} from "./zajkep.js";
import {ZAJ} from "./nappal.js";
import {propU} from "./props.js";
const talaj=(m,nev,kod)=>{const prev=m.onBeforeCompile,key=m.customProgramCacheKey.call(m);
  m.onBeforeCompile=(sh,r)=>{prev.call(m,sh,r);sh.uniforms.tZaj=zajU.tZaj;sh.uniforms.uEjT=propU.night;
    sh.vertexShader="varying vec3 vTa,vTn;\n"+sh.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vTa=(modelMatrix*vec4(position,1.)).xyz;vTn=normal;");
    sh.fragmentShader="varying vec3 vTa,vTn;uniform float uEjT;\n"+ZAJ+"\n"+sh.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>\n {vec2 p=vTa.xz;float D=length(vViewPosition);"+kod+"}");};
  m.customProgramCacheKey=()=>key+"|"+nev;return m;};
/* járda és tér: 90×60 cm-es lapok kötésben, 9 méterenként sötétebb futósor, vízfoltok; a lejtőkön és nagyobb foltokban gyep */
export const varosTalaj=m=>talaj(m,"varostalaj",`
 float nagy=nN(p*.021),kozep=nN(p*.13+7.),k=clamp(1.25-D*.016,0.,1.);
 vec3 c=diffuseColor.rgb*mix(vec3(1.22,1.24,1.28),vec3(1.50,1.42,1.28),smoothstep(.3,.7,nagy));
 vec2 s=abs(fract(p/9.)-.5);float sav=1.-smoothstep(.030,.036,min(s.x,s.y));c*=1.-.26*sav*clamp(1.4-D*.006,0.,1.);
 if(k>0.){vec2 q=p/vec2(.9,.6);q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q),w=max(fwidth(q),vec2(.001)),e=smoothstep(vec2(.010),vec2(.014)+w*1.4,f)*smoothstep(vec2(.010),vec2(.014)+w*1.4,1.-f);
  float t=clamp(1.-max(w.x,w.y)*1.5,0.,1.)*k,h=nN(floor(q)*7.31+.5);c*=mix(1.,(.66+.34*min(e.x,e.y))*(.84+.32*h),t);c*=1.+(nN(p*23.)-.5)*.22*k;}
 c*=.80+.40*kozep;c*=1.-.30*smoothstep(.62,.84,nN(p*.31+41.));
 float zo=max(smoothstep(.992,.970,normalize(vTn).y),smoothstep(.56,.60,nN(p*.016+63.)+.10*(nN(p*.9)-.5)));if(zo>0.){float a=nN(p*.07),b=nN(p*.6+9.),g=nN(p*13.)-.5;
  vec3 fu=mix(vec3(.088,.118,.036),vec3(.205,.180,.082),smoothstep(.35,.85,a*.6+b*.4))*(.66+.55*b+g*.55*k);c=mix(c,fu,zo);}
 diffuseColor.rgb=c;`);
/* sivatag: világos homok, kavicsos foltok, szélfodrok, távolban dűnesávok; sz: a homok árnyalata (vörös homokkő vidékén vörösebb) */
export const homokTalaj=(m,sz="1.,1.,1.")=>talaj(m,"homoktalaj"+sz,`
 float nagy=nN(p*.011+3.),folt=nN(p*.052+19.),apro=nN(p*.42),k=1./(1.+D*.035);
 vec3 c=diffuseColor.rgb;c=mix(c,dot(c,vec3(.3,.6,.1))*vec3(1.12,.99,.80),.45)*(.74+.34*nagy);
 c*=.90+.20*nN(p*vec2(.017,.006)+51.);
 float kav=smoothstep(.50,.74,folt*.75+apro*.25);c=mix(c,vec3(.235,.180,.125)*(.70+.60*nN(p*3.7)),kav*.62);
 float fod=sin(dot(p,vec2(.88,.47))*10.5+nN(p*.33)*7.+nN(p*1.4)*1.6)*smoothstep(.62,.40,folt);c*=1.+.20*fod*clamp(1.2-D*.022,0.,1.);
 c*=1.+k*((nN(p*7.)-.5)*.42+(nN(p*29.)-.5)*.46);c*=1.-.55*k*smoothstep(.86,.92,nN(p*4.3+71.));
 diffuseColor.rgb=c*vec3(${sz})*mix(1.,.46,uEjT);`); /* éjjel csak a pálya van kivilágítva, a sivatag nem */
