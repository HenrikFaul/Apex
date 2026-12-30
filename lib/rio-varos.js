/* Rio házai: 21 ezer valódi alaprajz (assets/tex/rio-haz.bin) hét stílusban — gyarmati utcák, ötvenes évekbeli erkélyes tömbök, üvegtornyok,
   irodaházak óriás falfestményekkel, domboldali favela, villák —, utcalámpák, éjszakai fénypontok, tűzijáték. */
import * as THREE from "three";
import {kep,LEG,LEGF,LEGU,U,sm} from "./garda-kozos.js";
import {propU,facade} from "./props.js";
import {RS,RALAG} from "./rio-palya.js";
import {any,E,L,alag,hid,felul,sok,kozel,EST} from "./rio-kozos.js";
const NI={uNi:propU.night,uEst:EST};
const hazAnyag=()=>any("haz",()=>{const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.8,metalness:0,envMapIntensity:.8});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,LEGU,NI,{tFa:{value:facade.tex},tFm:{value:facade.mask}});
    s.vertexShader="attribute vec4 aB;flat varying vec4 vB;flat varying vec3 vN0,vS;varying vec3 vL,vWP;\n"+s.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
 vS=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vL=position*vS;vN0=normal;vB=aB;vWP=(instanceMatrix*vec4(position,1.)).xyz;`);
    s.fragmentShader="flat varying vec4 vB;flat varying vec3 vN0,vS;varying vec3 vL;uniform sampler2D tFa,tFm;uniform float uNi,uEst;vec3 gE;float gRo,gMe;float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n"+LEGF+`
vec3 vid(float k){k=fract(k)*8.;return k<1.?vec3(.93,.72,.18):k<2.?vec3(.86,.36,.24):k<3.?vec3(.30,.60,.72):k<4.?vec3(.90,.52,.58):k<5.?vec3(.36,.62,.36):k<6.?vec3(.96,.86,.62):k<7.?vec3(.58,.42,.70):vec3(.94,.92,.86);}
/* óriásfestmény: élénk háromszögekből és körökből szőtt arc- és madárforma nélküli geometria */
vec3 falkep(vec2 p,float se){vec2 q=p*3.2+se*7.,i=floor(q),f=fract(q);float fo=h1(i+se),t=fo<.5?step(f.x,f.y):step(f.x+f.y,1.);vec3 c=.52+.48*cos(6.283*(h1(i+t*3.7+se*2.)+vec3(0.,.33,.67)));float r=length(p-vec2(.5,.52));float gy=smoothstep(.02,.0,abs(fract(r*5.+se)-.5)-.18);vec3 k=.5+.5*cos(6.283*(floor(r*5.+se)*.23+se+vec3(.0,.2,.55)));c=mix(c,k,gy*step(r,.46)*.85);float su=step(.86,h1(floor(vec2(atan(p.y-.52,p.x-.5)*3.82,1.))+se));c=mix(c,vec3(1.,.82,.10),su*step(.46,r)*.8);vec2 e=min(f,1.-f);c=mix(vec3(dot(c,vec3(.35,.5,.15))),c,.66)*.80+vec3(.045,.03,.01);return c*c*(.55+.45*smoothstep(.0,.035,min(e.x,e.y)));}
`+s.fragmentShader.replace("#include <color_fragment>",`{float ox=step(.5,abs(vN0.x)),te=step(.5,vN0.y),st=floor(vB.y),se=vB.x*91.;float sz=mix(vS.x,vS.z,ox),u=(ox>.5?vL.z:vL.x)+sz*.5,y=vL.y,H=vS.y;gMe=0.;gE=vec3(0.);
 float dv=length(vViewPosition),r1=h1(vec2(se,2.)),r2=h1(vec2(se,7.)),r3=h1(vec2(se,11.));
 /* ablakosztás stílusonként */
 /* Blenderben sütött homlokzat-csempe (2 x 2 ablak): melyik jut a háznak, -1 = rajzolt */
 float rf=h1(vec2(se,23.)),na=step(fract(vB.y),.5),fs=st<1.?(rf<.42?3.:rf<.62?2.:-1.):st<2.?(na>.5?(rf<.40?10.:rf<.75?6.:3.):(rf<.34?5.:rf<.60?7.:rf<.82?10.:6.)):st<3.?(na>.5?-1.:rf<.45?7.:rf<.62?5.:-1.):st<4.?(rf<.28?1.:rf<.50?9.:-1.):st<5.?(rf<.24?0.:rf<.44?9.:rf<.58?11.:rf<.76?6.:rf<.88?4.:10.):st<6.?-1.:(rf<.40?3.:rf<.78?10.:2.),cs2=step(0.,fs);
 float ww=cs2>.5?3.6:st<1.?2.3:st<2.?3.1:st<3.?3.6:st<4.?1.5:st<5.?2.1:st<6.?2.6:3.0,fh=cs2>.5?(st<1.?3.7:3.1):st<1.?4.0:st<6.&&st>4.?2.8:st<4.&&st>2.?3.7:3.1;ww=sz/max(1.,floor(sz/ww+.5));float ab0=st<1.?.6:st<5.?4.4:.0;
 vec2 g=vec2(u/ww,(y-ab0-1.)/fh),c=floor(g),f=fract(g);vec2 fw=fwidth(g);float fa=smoothstep(.10,.45,max(fw.x,fw.y)),a1=h1(c+se),a2=h1(c*1.7+se+3.);
 vec3 fal,uv=mix(vec3(.030,.045,.055),vec3(.075,.105,.125),a1);float ab,ar=1.,er=0.;
 if(st<1.){/* gyarmati: élénk fal, fehér keret, zsalu */ fal=vid(vB.x*13.7)*.78;vec2 q=abs(f-vec2(.5,.47));ab=step(q.x,.21)*step(q.y,.31);float ke=step(q.x,.29)*step(q.y,.38)-ab,zs=step(.21,q.x)*step(q.x,.40)*step(q.y,.31)*step(.45,a2);fal=mix(fal,vec3(.86,.84,.78),ke*(1.-fa*.6));fal=mix(fal,vid(vB.x*13.7+.37)*.42*(.8+.2*step(.5,fract(f.y*14.))),zs*(1.-fa));ar=1.-.35*smoothstep(.74,.80,f.y)*step(f.y,.84)*step(q.x,.32);fal=mix(fal,vec3(.86,.84,.78),max(step(H-.75,y),step(abs(fract(g.y)-.985),.02)));}
 else if(st<2.){/* ötvenes évek: végigfutó erkélyek, mögöttük árnyékos loggia */ fal=mix(vec3(.80,.77,.70),r1<.33?vec3(.80,.70,.60):r1<.6?vec3(.70,.74,.74):vec3(.86,.82,.72),r2)*.86;fal=mix(fal,vid(vB.x*19.3)*.80,.50*step(.60,r3));float me=step(.30,r3),b=f.y;ab=step(.36,b)*step(b,.93)*step(abs(f.x-.5),.44);er=me;ar=mix(1.,mix(.42,.80,smoothstep(.93,.40,b)),step(.36,b)*step(b,.95));float le=step(b,.34);fal=mix(fal,mix(fal*1.08,mix(vec3(.10,.22,.24),vec3(.62,.60,.55),step(.5,r2)),step(.5,h1(vec2(se,4.)))*.65),le*me);fal*=1.-.30*step(.965,b);uv=mix(uv,vec3(.42,.38,.31),step(.72,a2)*.6);}
 else if(st<3.){/* mai torony: fehér lemezek, zöldes üvegkorlát */ fal=mix(vec3(.84,.84,.82),vec3(.62,.60,.57),step(.6,r1));float b=f.y;ab=step(.10,b)*step(b,.90)*step(abs(f.x-.5),.485);float ko=step(b,.36)*ab;ar=mix(1.,mix(.55,1.,smoothstep(.90,.45,b)),ab);uv=mix(uv*1.2,vec3(.16,.27,.26),ko*.8);float ol=step(.80,abs(u/sz-.5)*2.)*step(.4,r3);ab*=1.-ol;fal=mix(fal,mix(vec3(.45,.36,.28),vec3(.30,.32,.34),r2),ol);gMe=ab*.25;}
 else if(st<4.){/* üveg irodaház: tükröző függönyfal */ fal=vec3(.22,.25,.27);ab=step(.03,f.x)*step(f.x,.97)*step(.05,f.y);uv=mix(vec3(.040,.105,.150),mix(vec3(.05,.13,.12),vec3(.12,.11,.09),step(.66,r1)),step(.33,r1))*(.75+.5*a1);uv*=1.-.30*step(f.y,.26);gMe=ab*.55;}
 else if(st<5.){/* beton irodaház: rácsos napvédő */ fal=mix(mix(vec3(.66,.62,.54),vec3(.50,.48,.45),r1),vid(vB.x*23.1)*.62,.62*step(.42,r2));vec2 q=abs(f-.5);ab=step(q.x,.36)*step(q.y,.34);ar=mix(1.,.45+.55*smoothstep(.84,.35,f.y),ab);}
 else if(st<6.){/* favela: nyers tégla és kifestett vakolat */ float te1=step(.52,r1);vec3 tg=mix(vec3(.50,.215,.115),vec3(.60,.30,.18),h1(floor(vec2(u/.39+.5*mod(floor(y/.19),2.),y/.19))))*(1.-.35*max(step(.90,fract(y/.19)),step(.93,fract(u/.39+.5*mod(floor(y/.19),2.)))));fal=mix(vid(vB.x*17.3)*.70,tg,te1);fal=mix(fal,vec3(.44,.42,.39),step(.90,f.y)*te1);vec2 q=abs(f-vec2(.5,.52));ab=step(q.x,.20)*step(q.y,.22)*step(.28,a2);fal=mix(fal,vec3(.80,.78,.72),(step(q.x,.24)*step(q.y,.27)-step(q.x,.20)*step(q.y,.22))*step(.28,a2)*(1.-fa));}
 else{/* villa, kis társasház */ fal=mix(vec3(.88,.86,.80),r1<.3?vec3(.90,.80,.62):r1<.5?vec3(.80,.60,.48):vec3(.78,.80,.78),r2)*.84;fal=mix(fal,vid(vB.x*29.7)*.82,.60*step(.50,r3));vec2 q=abs(f-vec2(.5,.52));ab=step(q.x,.28)*step(q.y,.26);ar=1.-.3*step(.78,f.y)*step(f.y,.86)*step(q.x,.32);}
 if(cs2>.5){vec2 ce=clamp(mod(c,2.)*.5+f*.5,vec2(.004),vec2(.996)),tq=(vec2(mod(fs,4.),3.-floor(fs*.25))+ce)*.25,dx=dFdx(g)*.125,dy=dFdy(g)*.125;vec3 tx=textureGrad(tFa,tq,dx,dy).rgb,mk=textureGrad(tFm,tq,dx,dy).rgb;ab=smoothstep(.25,.6,mk.r);
  vec3 fe=vid(vB.x*(st<1.?13.7:19.3)),vi1=mix(vec3(1.),fe*1.5,(st<1.||st>5.5?.80:.55)*step(st<1.?0.:.25,r2));if(fs==4.||fs==11.||fs==9.||fs==1.)vi1=mix(vec3(1.),vi1,.3);if(fs==2.)vi1=mix(vec3(1.),vi1,.42);fal=tx*vi1*mix(1.18,.92,r1);ar=1.;er=0.;gMe=ab*(st>2.5&&st<4.?.5:.2);}
 /* ablakkeret, osztólécek, függöny, égbolt a tükörben */
 {float ko=smoothstep(75.,28.,dv),nb=st<1.?2.:st<2.?3.:st<3.?4.:st<4.?1.:st<5.?2.:2.;vec2 q=fract(vec2(f.x*nb*(st<1.?2.4:st<5.&&st>3.5?1.39:1.),f.y*(st<4.&&st>2.5?1.:1.5)+.12));float lc=max(step(.465,abs(q.x-.5)),step(.47,abs(q.y-.5))*step(st,5.5)*(1.-step(1.,st)*step(st,3.)));uv=mix(uv,st<1.||st>5.5?vec3(.70,.68,.62):vec3(.16,.165,.17),lc*(1.-cs2)*ko*.85*(1.-fa)*step(.5,ab)*step(st,3.4+3.*step(3.6,st)));
 float fu=step(.45,a2)*step(.3+.4*h1(c+se*.3),abs(f.x-.5)*2.2);uv=mix(uv,mix(vec3(.55,.52,.46),vec3(.34,.30,.27),a1)*(.8+.2*sin(f.x*90.)),fu*.65*step(st,2.4+4.*step(4.5,st)));
 vec3 vi=normalize(vViewPosition);float fr=pow(1.-abs(dot(normalize(vNormal),vi)),2.);uv+=vec3(.30,.40,.52)*(.06+.55*fr)*(.55+.45*smoothstep(.2,.9,f.y+.35*(a1-.5)))*(1.-.6*smoothstep(.3,.9,uNi));
 float pk=(1.-ab)*smoothstep(.10,.0,abs(f.y-.985))*step(.9,st)*step(st,5.);pk*=1.-cs2;fal*=1.-.22*pk;fal*=.93+.07*step(.03,abs(fract(u/(ww*2.))-.5));}
/* a kávák árnyéka az üveg tetején és oldalán */
 if(cs2<.5&&(st<1.||st>4.))uv*=mix(1.,.45,(1.-fa)*max(smoothstep(.10,.0,abs(f.y-(st<1.?.78:st<5.?.84:.76))),smoothstep(.05,.0,abs(f.x-(st<1.?.29:st<5.?.14:st<6.?.30:.22)))));
 float kf=clamp(H/12.,0.,1.);ab*=step(1.-step(4.5,st)*.0,1.)*step(0.,g.y)*step(y,H-.55);
 /* kosz, vízfolyás a párkányok alatt */
 fal*=.80+.30*zz(vec2(u,y)*.13+se);fal*=1.-.32*smoothstep(.55,.85,zz(vec2(u*1.1+se,y*.06)))*smoothstep(.2,1.,zz(vec2(u*.2,y*.2)+se));
 vec3 c0=mix(fal*ar,uv*mix(1.,ar,.6),mix(ab,ab*.72,fa));gRo=mix(.86,st>2.5&&st<3.5?.08:.16,ab*(1.-fa*.4));
 /* légkondi-dobozok */
 if(cs2<.5&&st>.5&&st<2.&&dv<220.){vec2 q=abs(f-vec2(.22+.5*step(.5,a1),.20));c0=mix(c0,vec3(.62,.61,.58)*(.7+.3*step(.5,fract(f.y*40.))),step(q.x,.11)*step(q.y,.085)*step(.62,a2)*(1.-fa));}
 /* földszint: üzletek, kapuk, ponyvák */
 float fo=step(y,5.2)*step(.5,st)*step(st,4.5)*step(1.,y);if(fo>.5){float bw=sz/max(1.,floor(sz/6.+.5)),kc=floor(u/bw),bf=fract(u/bw),yy=(y-1.)/4.2,q=h1(vec2(kc,se+.7));float ny=step(.06,bf)*step(bf,.94)*step(yy,.66),po=step(.66,yy)*step(yy,.84)*step(.35,q);vec3 b=mix(mix(vec3(.05,.055,.06),vid(q*3.+.1)*.35,step(.55,fract(bf*3.+q))*step(yy,.5)),vec3(.42,.42,.40)*(.7+.3*step(.5,fract(yy*22.))),step(.8,q));/* kirakat: meleg fényű polcok, áruk */ {float bent=ny*step(q,.55);vec2 pc=vec2(u*4.6,yy*8.);float aru=h1(floor(pc)+kc);vec2 pf=fract(pc);b=mix(b,mix(vec3(.16,.115,.07),vid(aru*7.+q)*.55,step(.18,pf.x)*step(pf.y,.35+.5*aru))*(.6+.5*yy),bent*(1.-smoothstep(60.,140.,dv)));}
 c0=mix(mix(fal*.75,b,ny),mix(vid(q*5.),vec3(.85),step(.5,fract(u*1.1))*step(.6,q))*.62,po);/* cégtábla betűi */ {float be=step(.70,yy)*step(yy,.80)*step(.16,bf)*step(bf,.84)*step(q,.6)*step(.35,q)*step(.30,h1(floor(vec2(u*5.,yy*34.))+kc))*step(.12,fract(u*1.7));be*=1.-smoothstep(40.,90.,dv);c0=mix(c0,vec3(.92,.90,.84),be);gE+=vid(q*5.)*po*step(q,.6)*.30+vec3(.9,.85,.7)*be*.5;}gE+=ny*step(q,.7)*(vec3(.10,.06,.03)+b*vec3(3.4,2.5,1.6))*(.45+.75*yy)*(.35+.65*h1(vec2(kc,se+5.)));gRo=.5;ab=0.;}
 /* lakófény éjjel */
 float be=step(a1,vB.z)*.9+step(h1(c.yy*1.3+se),vB.z*.12);vec3 mel=mix(vec3(1.,.74,.44),vec3(.80,.90,1.),step(.78,a2));gE+=mel*min(be,1.)*ab*(.18+.42*a2)*mix(mix(.6,1.2,f.y),.55,fa);
 /* óriásfestmény a tűzfalon */
 if(vB.w>.5&&ox>.5==vB.w>1.5){vec2 p=vec2(u/sz,(y-6.)/max(8.,H-8.));float ke=step(.03,p.x)*step(p.x,.97)*step(0.,p.y)*step(p.y,1.);float as=(H-8.)/sz;vec3 fk=falkep(vec2(p.x,p.y*as)*1.25,se)*(.80+.25*zz(vec2(u,y)*.5));c0=mix(c0,fk*.95,ke);gRo=mix(gRo,.8,ke);gMe*=1.-ke;gE=mix(gE,fk*.16,ke);}
 if(te>.5){vec2 q=abs(vL.xz)/vS.xz;float pe=step(.5-.35/min(vS.x,vS.z),max(q.x,q.y));c0=st>4.5&&st<5.5?mix(vec3(.40,.38,.35),vec3(.46,.25,.17),step(.6,r3)):mix(vec3(.36,.34,.31),vec3(.50,.47,.42),r1);c0*=.62+.55*zz(vL.xz*.5+se);c0=mix(c0,vec3(.55,.53,.49),pe);gE=vec3(0.);gRo=.95;gMe=0.;}
 c0*=mix(.55,1.,smoothstep(0.,7.,y));diffuseColor.rgb=c0*mix(1.,.60,smoothstep(.35,1.,uNi));
 /* az utca fénye felkúszik a falra */ gE+=fal*(1.-ab*.5)*(1.-te)*vec3(1.,.62,.32)*exp(-max(y-3.,0.)/9.)*.13;
 {float tv=smoothstep(260.,900.,dv)*max(smoothstep(.35,1.,uNi),uEst)*(1.-te);vec2 tg=vec2(u/4.4,y/4.6),tc=floor(tg),tf=abs(fract(tg)-.5);gE=mix(gE,mel*step(h1(tc+se*1.7),.10+.45*vB.z)*step(tf.x,.34)*step(tf.y,.28)*(.5+.9*h1(tc.yx+se)),tv);}}`)
      .replace("#include <roughnessmap_fragment>","float roughnessFactor=gRo;").replace("#include <metalnessmap_fragment>","float metalnessFactor=gMe;").replace("#include <emissivemap_fragment>","totalEmissiveRadiance+=gE*max(mix(.42*smoothstep(.30,.8,uNi),1.25,smoothstep(.86,1.,uNi)),1.05*uEst);").replace("#include <lights_fragment_end>","#include <lights_fragment_end>\n reflectedLight.indirectSpecular*=mix(1.,.30,uNi);").replace("#include <fog_fragment>",LEG);};
  m.customProgramCacheKey=()=>"riohaz";return m;});
/* cseréptető: sorok, mohás foltok */
const tetoAnyag=()=>any("teto",()=>{const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.9,side:THREE.DoubleSide});m.onBeforeCompile=s=>{Object.assign(s.uniforms,LEGU);
  s.vertexShader="varying vec3 vWP;varying vec2 vQ;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vWP=(instanceMatrix*vec4(position,1.)).xyz;{vec3 sz=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)),q=position*sz;vQ=abs(normal.x)>abs(normal.z)?q.zy:q.xy;}");
  s.fragmentShader=LEGF+"varying vec2 vQ;\n"+s.fragmentShader.replace("#include <color_fragment>",`{float k=smoothstep(140.,30.,length(vViewPosition)),h=zh(floor(vWP.xz*.04)),c1=abs(fract(vQ.x*4.)-.5)*2.,r=fract(vQ.y*5.);vec3 c=mix(vec3(.40,.155,.085),vec3(.52,.27,.16),h)*(.7+.5*zz(vWP.xz*.9))*(1.-.42*k*smoothstep(.62,.98,c1))*(1.-.30*k*smoothstep(.75,1.,r));c=mix(c,vec3(.12,.115,.09),smoothstep(.52,.8,zz(vWP.xz*.35+4.))*.55);diffuseColor.rgb=c;}`).replace("#include <fog_fragment>",LEG);};m.customProgramCacheKey=()=>"rioteto";return m;});
const teto=()=>{const g=new THREE.BufferGeometry(),a=.5,b=.26,q=[[-a,0,a],[a,0,a],[a,0,-a],[-a,0,-a],[-b,1,0],[b,1,0]],P=[];for(const t of[[0,1,5],[0,5,4],[1,2,5],[2,3,4],[2,4,5],[3,0,4]])for(const i of t)P.push(...q[i]);g.setAttribute("position",new THREE.Float32BufferAttribute(P,3));g.computeVertexNormals();return g;};
const r1=i=>{const v=Math.sin(i*12.9898)*43758.5453;return v-Math.floor(v);};
let JOB=null;
const hazBe=()=>JOB||(JOB=(async()=>{const r=await fetch("./assets/tex/rio-haz.bin");if(!r.ok)throw new Error("rio-haz.bin: "+r.status);const b=new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()),n=b.length/9,i16=o=>{const a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=((b[o+2*i]|b[o+2*i+1]<<8)<<16>>16)*.5;return a;},by=k=>b.subarray(4*n+k*n,4*n+(k+1)*n);
  return{n,x:i16(0),z:i16(2*n),w:by(0),d:by(1),h:by(2),rot:by(3),st:by(4)};})().catch(e=>{JOB=null;throw e;}));
/* a házak helye a foglaltak közé kerül: fák, nézők, díszletek kerülik őket. A tervezéskor fut, a domborzat előtt */
export async function hazak(C,T,kihagy){const h=await hazBe();T.hz=h;T.hzKi=new Uint8Array(h.n);for(let i=0;i<h.n;i++){const w=h.w[i]*.5,d=h.d[i]*.5;if(Math.hypot(h.x[i]-2440,h.z[i]-215)<170/* a Corcovado csúcsa: csak a szobor és a szikla */||kihagy&&kihagy(h.x[i],h.z[i],Math.max(w,d)*.5,h.h[i])){T.hzKi[i]=1;continue;}if(T.ut(h.x[i],h.z[i])[0]<150)T.foglalt.push({x:h.x[i],z:h.z[i],r:Math.min(w,d)*.5+Math.abs(w-d)*.22});}}
export async function epitHazak(C,T){
  const h=T.hz,{low}=C,r=C.rng(0x510),cs=new Map(),D=new THREE.Object3D(),te=[],tart=[],erk=[],lem=[],elo=[];let db=0;
  /* a hegy oldalában álló ház alja nem lóghat bele az alagútba (a boltozat 6,85 m magas, a falak 8 m-re a tengelytől) */
  const mag=RALAG.flatMap(([a,b])=>{const l=[];for(let s=a-6;s<=b+6;s+=4)l.push(C.sampleAt(s).pos.clone());return l;});
  const belog=i=>{const x=h.x[i],z=h.z[i],w=Math.max(4,h.w[i]*.5)/2,d=Math.max(4,h.d[i]*.5)/2,rot=-h.rot[i]/255*Math.PI,co=Math.cos(rot),si=Math.sin(rot),k=mag.filter(p=>Math.hypot(p.x-x,p.z-z)<w+d+10);if(!k.length)return false;
    let y=1e9;for(const[a,e]of[[0,0],[1,1],[1,-1],[-1,1],[-1,-1]])y=Math.min(y,T.Hr(x+a*w*co+e*d*si,z-a*w*si+e*d*co));
    return k.some(p=>{const dx=p.x-x,dz=p.z-z;return y-1<p.y+7.4&&Math.hypot(Math.max(0,Math.abs(dx*co-dz*si)-w),Math.max(0,Math.abs(dx*si+dz*co)-d))<9;});};
  for(let i=0;i<h.n;i++){if(T.hzKi[i]||belog(i))continue;const k=Math.floor(h.x[i]/700)+","+Math.floor(h.z[i]/700);if(!cs.has(k))cs.set(k,[]);cs.get(k).push(i);}
  const g0=new THREE.BoxGeometry(1,1,1);{g0.translate(0,.5,0);const ix=[];for(let i=0;i<36;i+=6){const n=g0.attributes.normal.getY(g0.index.getX(i));if(n>-.5)for(let k=0;k<6;k++)ix.push(g0.index.getX(i+k));}g0.setIndex(ix);}
  for(const c of cs.values()){const g=g0.clone(),b=new Float32Array(c.length*4),m=new THREE.InstancedMesh(g,hazAnyag(),c.length);
    c.forEach((i,j)=>{const x=h.x[i],z=h.z[i],w=Math.max(4,h.w[i]*.5),d=Math.max(4,h.d[i]*.5),rot=-h.rot[i]/255*Math.PI,st=h.st[i],co=Math.cos(rot),si=Math.sin(rot);let y0=1e9,y1=-1e9;for(const[a,e]of[[0,0],[.5,.5],[.5,-.5],[-.5,.5],[-.5,-.5]]){const y=T.Hr(x+a*w*co+e*d*si,z-a*w*si+e*d*co);y0=Math.min(y0,y);y1=Math.max(y1,y);}
      y0=Math.max(y0,.2)-1;const te1=(y0+y1)*.5,H=Math.max(h.h[i],3)+1+(te1-y0)*.8,[ud,q]=T.ut(x,z),s=q<0?-1:q*C.segLen,koz=ud<75;
      D.position.set(x,y0,z);D.rotation.set(0,rot,0);D.scale.set(w,H,d);D.updateMatrix();m.setMatrixAt(j,D.matrix);
      const fk=koz&&H>17&&st>0&&st<5&&s>55500&&s<61800&&r()<.42?1+(d>w?1:0):0;b.set([r(),st+(ud<(low?45:80)?.25:.75),.18+r()*.34,fk?fk-.0+.01:0],j*4);db++;
      /* az út menti házakon valódi mélység: körbefutó erkélyek, vasbeton födémlemezek, párkány, a járda fölé nyúló előtető */
      if(ud<(low?45:80)){const e=(l,ya,h,ki,c)=>l.push({x,y:y0+ya,z,rot,sx:w+ki*2,sy:h,sz:d+ki*2,c}),q=.84+.16*r(),f=[q,q*.97,q*.92];
        if(st===1||st===2){for(let y=5.4;y+3.1<H-.5;y+=3.1)st===1?e(erk,y-.1,1.12,.85,r1(i)<.5?f:f.map((v,k)=>v*[.72,.80,.80][k])):e(lem,y-.12,.24,.95,f);e(lem,H-.35,.55,.5,f);}
        else if(st!==5&&!(H<16&&(st===0||st===6)&&Math.min(w,d)<26))e(lem,H-.5,.6,.45,f);
        if(st>0&&st<5&&H>9)e(elo,4.72,.28,st===3?.9:1.7,[.62,.61,.58]);}
      if((st===0||st===6)&&H<16&&ud<900&&w<56&&d<56&&Math.min(w,d)<26)te.push({x,y:y0+H-.05,z,rot:d>w?rot+Math.PI/2:rot,sx:Math.max(w,d)+.9,sy:1.1+Math.min(w,d)*.19,sz:Math.min(w,d)+.9});
      if(st===5&&ud<520&&r()<.5)tart.push({x:x+(r()-.5)*w*.5,y:y0+H,z:z+(r()-.5)*d*.5,s:.8+r()*.4});});
    g.setAttribute("aB",new THREE.InstancedBufferAttribute(b,4));m.name="rio-haz";m.castShadow=!low;m.receiveShadow=!low;m.userData.noMerge=true;m.computeBoundingSphere();C.rangedAdd(m,low?3200:6500);await C.szunet();if(!C.el())return;}
  {const m=any("erk",()=>new THREE.MeshStandardMaterial({color:0xd6d1c4,roughness:.82})),SC=new THREE.Color(),sz=p=>SC.setRGB(...p.c),g=new THREE.BoxGeometry(1,1,1);g.translate(0,.5,0);sok(C,g,m,[...erk,...lem,...elo],low?450:1000,"rio-erkely",1,sz);C.stats.dolomiti.erkely=[erk.length,lem.length,elo.length];}
  sok(C,teto(),tetoAnyag(),te,low?600:1500,"rio-teto",1);{const g=new THREE.CylinderGeometry(.62,.52,1.05,10);g.translate(0,.52,0);sok(C,g,any("viztart",()=>new THREE.MeshStandardMaterial({color:0x1f62b8,roughness:.5})),tart,low?160:420,"rio-viztartaly");}
  C.stats.dolomiti.varoshaz=db;
}
/* ---------- fénypontok és fényfoltok ---------- */
const pontAnyag=()=>any("pont",()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uNi:EST,uT:U.uIdo,uH:{value:720}},
  vertexShader:"attribute vec3 aC;attribute vec2 aS;uniform float uNi,uT,uH;varying vec3 vC;void main(){float v=aS.y>1.5?step(.5,fract(uT*.7+position.x*.013)):1.-aS.y*(.22+.22*sin(uT*21.+position.x*7.)*sin(uT*13.+position.z*3.));vec4 q=modelViewMatrix*vec4(position,1.);float d=-q.z,n=smoothstep(.35,.85,uNi);vC=aC*v*n*exp(-max(d,0.)*(aS.y>1.5?.0003:.0009));gl_Position=n>.02?projectionMatrix*q:vec4(2.,2.,2.,1.);gl_PointSize=clamp(aS.x*uH*projectionMatrix[1][1]*.5/max(1.,d),1.6,260.);}",
  fragmentShader:"varying vec3 vC;void main(){float r=length(gl_PointCoord*2.-1.);if(r>1.)discard;float a=1.-r;gl_FragColor=vec4(vC*(a*a*a*.42+smoothstep(.20,.02,r)*1.35),1.);}"}));
const foltAnyag=()=>any("folt",()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,uniforms:{uNi:EST},
  vertexShader:"attribute vec3 aC;varying vec3 vC;varying vec2 q;uniform float uNi;void main(){q=uv*2.-1.;vC=aC*smoothstep(.4,.95,uNi);vec4 v=viewMatrix*instanceMatrix*vec4(position,1.);vC*=exp(v.z*.0035);gl_Position=projectionMatrix*v;}",
  fragmentShader:"varying vec3 vC;varying vec2 q;void main(){float a=max(0.,1.-dot(q,q));gl_FragColor=vec4(vC*a*a,1.);}"}));
export function fenyek(C,T){
  const{sampleAt,sideSpot,low,W}=C,F=T.feny,folt=T.folt,lF=(s,c,sz=W+5,h=22,o=0)=>{const m=sampleAt(T.s2(s));folt.push({x:m.pos.x+m.side.x*o,y:m.pos.y+C.bankY(m.idx,o)+.05,z:m.pos.z+m.side.z*o,rot:Math.atan2(m.tan.x,m.tan.z),p:-Math.asin(m.tan.y),sx:sz,sz:h,c});};T.lampaFolt=lF;
  /* utcalámpák: a városban végig; a parti sétányon kettős karral */
  const o=[],k=[],go=new THREE.CylinderGeometry(.07,.12,1,6);go.translate(0,.5,0);
  for(let s=20,i=0;s<L-10;s+=36,i++){if(alag(s))continue;const sg=i%2?1:-1,j=T.oldalj(s,sg),vh=j==="j"||j==="h"||hid(s)||felul(s);if(!vh)continue;const p=sideSpot(s,sg,j==="h"?E+3.2:E+2.55),h=9.2,c=[1.,.74,.42],kx=Math.sin(p.rot),kz=Math.cos(p.rot);if(T.lampaKi&&T.lampaKi(s))continue;o.push({x:p.x,y:p.y,z:p.z,sx:1,sy:h,sz:1});k.push({x:p.x+kx*1.1,y:p.y+h,z:p.z+kz*1.1,rot:p.rot,sx:.30,sy:.14,sz:2.4});
    if(s>RS.teresa-3000||s<600)(F.push([p.x+kx*2.0,p.y+h-.1,p.z+kz*2.0,...c,4.2,0]),lF(s,c.map((q,i)=>q*[.095,.092,.085][i]),W+6,27,sg*2));else F.push([p.x+kx*2.0,p.y+h-.1,p.z+kz*2.0,...c,3.4,0]);}
  const m=any("lo",()=>new THREE.MeshStandardMaterial({color:0x7d8488,roughness:.45,metalness:.5}));sok(C,go,m,o,low?500:800,"rio-lampa",1);sok(C,new THREE.BoxGeometry(1,1,1),m,k,low?500:800,"rio-lampa");
  /* a domboldalak fényei: a favelák és a távoli negyedek éjszakai csillagmezeje */
  {const h=T.hz,r=C.rng(77);for(let i=0;i<h.n;i+=low?5:2)if(h.st[i]===5||h.h[i]>45){const y=T.racs(h.x[i],h.z[i])+Math.min(h.h[i],8)+1;F.push([h.x[i],y,h.z[i],1.,.66+.2*r(),.34+.3*r(),2.6+r()*1.6,0]);if(h.h[i]>70)F.push([h.x[i],y+h.h[i]-6,h.z[i],1.,.05,.03,8,2]);}}
}
export function fenyKesz(C,T){
  const F=T.feny,folt=T.folt;
  /* minden fénypont kilométeres darabokban */
  const cs=new Map();for(const f of F){const k=Math.floor(f[0]/2000)+","+Math.floor(f[2]/2000);if(!cs.has(k))cs.set(k,[]);cs.get(k).push(f);}const M=pontAnyag(),l=[];
  for(const F of cs.values()){const n=F.length,p=new Float32Array(n*3),c=new Float32Array(n*3),s=new Float32Array(n*2);F.forEach((f,i)=>{p.set(f.slice(0,3),i*3);c.set(f.slice(3,6),i*3);s.set(f.slice(6,8),i*2);});const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(p,3));g.setAttribute("aC",new THREE.BufferAttribute(c,3));g.setAttribute("aS",new THREE.BufferAttribute(s,2));const o=new THREE.Points(g,M);o.name="rio-fenyek-uj-";o.renderOrder=7;o.userData.noMerge=true;C.G.add(o);l.push(o);}
  C.anims.push(()=>{const v=EST.value>.36;for(const o of l)o.visible=v;M.uniforms.uH.value=C.renderer?C.renderer.domElement.height:innerHeight*(devicePixelRatio||1);});
  const g0=new THREE.PlaneGeometry(1,1);g0.rotateX(-Math.PI/2);const D=new THREE.Object3D();C.putCells(folt,l=>{const g=g0.clone(),m=new THREE.InstancedMesh(g,foltAnyag(),l.length),c=new Float32Array(l.length*3);l.forEach((f,i)=>{D.position.set(f.x,f.y,f.z);D.rotation.set(f.p,f.rot,0,"YXZ");D.scale.set(f.sx,1,f.sz);D.updateMatrix();m.setMatrixAt(i,D.matrix);c.set(f.c,i*3);});g.setAttribute("aC",new THREE.InstancedBufferAttribute(c,3));m.name="rio-fenyfolt";m.renderOrder=4;m.userData.noMerge=true;m.computeBoundingSphere();return m;},700);
  C.stats.dolomiti.fenypont=[F.length,folt.length];
}
/* ---------- tűzijáték: a szambastadion és a parti befutó fölött ---------- */
let _hn=null;
export function tuzijatek(C,T){
  const DB=C.mobil?6:C.low?8:26,R=C.low?90:220,CS=C.low?3:5,r=C.rng(0x4a4a),D=[],A2=[],P=[];
  for(let i=0;i<DB;i++)for(let k=0;k<R;k++){const u=r()*2-1,a=r()*6.283,q=Math.sqrt(1-u*u),m=k%7===0?.45:.90+r()*.12,z=r();for(let c=0;c<CS;c++){D.push(q*Math.cos(a)*m,u*m,q*Math.sin(a)*m);A2.push(i,c/CS,z,k%7===0?1:0);P.push(0,0,0);}}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(P,3));g.setAttribute("aD",new THREE.Float32BufferAttribute(D,3));g.setAttribute("aI",new THREE.Float32BufferAttribute(A2,4));
  const uP=Array.from({length:DB},()=>new THREE.Vector4(0,0,0,-9)),uC=Array.from({length:DB},()=>new THREE.Vector4(1,1,1,120)),uK=Array.from({length:DB},()=>new THREE.Vector3(1,1,1));
  const M=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uP:{value:uP},uC:{value:uC},uK:{value:uK},uH:{value:720},uF:{value:1}},
   vertexShader:`attribute vec3 aD;attribute vec4 aI;uniform vec4 uP[${DB}],uC[${DB}];uniform vec3 uK[${DB}];uniform float uH,uF;varying vec3 vC;void main(){int i=int(aI.x+.5);vec4 p=uP[i],c=uC[i];float t=p.w-aI.y*.34;vec3 q;float f;
 if(p.w<0.){float e=1.+p.w/1.5-aI.y*.09;q=vec3(p.x+sin(e*9.)*1.5,p.y*max(0.,e*(2.-e)),p.z);f=step(0.,e)*step(aI.z,.05)*(1.-aI.y)*.8;vC=vec3(1.,.72,.38)*f;}
 else{float s=max(t,0.),k=1.-exp(-s*1.75);q=p.xyz+aD*c.w*k-vec3(0.,5.2*s*s*(.55+.45*aI.z),0.);f=step(0.,t)*exp(-s*(.72+.5*aI.z))*smoothstep(3.9,2.2,s)*(1.-aI.y*.85);f*=mix(1.,.35+.9*step(.5,fract(s*9.+aI.z*13.)),smoothstep(1.4,2.2,s));vC=mix(c.rgb,uK[i],aI.w>.5?1.:smoothstep(.9,1.9,s))*f*2.6+vec3(1.)*exp(-s*7.)*f;}
 vC*=uF;vec4 v=viewMatrix*vec4(q,1.);gl_Position=f>.004?projectionMatrix*v:vec4(2.,2.,2.,1.);gl_PointSize=clamp((1.-aI.y*.5)*4.0*uH*projectionMatrix[1][1]*.5/max(1.,-v.z),1.6,18.);}`,
   fragmentShader:"varying vec3 vC;void main(){float r=length(gl_PointCoord*2.-1.);if(r>1.)discard;gl_FragColor=vec4(vC*(1.-r)*(1.1+1.6*smoothstep(.5,0.,r)),1.);}"});
  const o=new THREE.Points(g,M);o.name="rio-tuzijatek-uj-";o.frustumCulled=false;o.renderOrder=8;o.userData.noMerge=true;C.G.add(o);
  const SZ=[[1,.70,.12],[.15,1,.35],[1,.86,.30],[.22,.55,1],[.75,.20,1],[1,.30,.12],[.95,.95,1],[.10,.95,.75]],v=Math.random,ir=new THREE.Vector3(),hy=[];for(const[s0,ho]of[[RS.sapucai+200,[[250,-190],[420,170],[600,-60],[900,220],[760,-240],[1100,30],[-100,260]]],[L-250,[[300,230],[520,330],[700,160],[950,300],[150,380]]],[RS.vargas+300,[[500,-260],[700,240]]]]){const m=C.sampleAt(s0);for(const[q,l]of ho)hy.push([m.pos.x+m.tan.x*q+m.side.x*l,m.pos.z+m.tan.z*q+m.side.z*l]);}
  let el=-1;for(const p of uP)p.w=-1.5-v()*3;_hn={ki:0,f:{r:0,g:0,b:0}};
  C.anims.push(t=>{const n=_hn.ki;o.visible=n>.05;const dt=el<0||t<el?0:Math.min(.1,t-el);el=t;_hn.f.r=_hn.f.g=_hn.f.b=0;if(!o.visible)return;M.uniforms.uF.value=n;M.uniforms.uH.value=C.renderer?C.renderer.domElement.height:innerHeight*(devicePixelRatio||1);const cam=C.camera.position;C.camera.getWorldDirection(ir);
    for(let i=0;i<DB;i++){const p=uP[i],e=p.w;p.w+=dt;if(e<=-1.5&&p.w>-1.5||p.w>3.9){const l=hy.map(h=>{const x=h[0]-cam.x,z=h[1]-cam.z,d=Math.hypot(x,z);return[(x*ir.x+z*ir.z)/d+(d<200?-1:0)-d/1500+v()*.5,h];}).sort((a,b)=>b[0]-a[0])[0][1],a=SZ[Math.floor(v()*8)],b=SZ[Math.floor(v()*8)];if(p.w>3.9)p.w=-1.5-v()*.4;p.x=l[0]+(v()-.5)*140;p.z=l[1]+(v()-.5)*140;p.y=130+v()*120;uC[i].set(...a,95+v()*90);uK[i].set(...b);}
      if(p.w>0&&p.w<2){const d=Math.hypot(p.x-cam.x,p.z-cam.z),k=Math.exp(-p.w*2.6)*Math.min(1,p.w*14)*Math.exp(-d/1500);_hn.f.r+=uC[i].x*k;_hn.f.g+=uC[i].y*k;_hn.f.b+=uC[i].z*k;}}
    for(const q of["r","g","b"])_hn.f[q]=Math.min(.30,_hn.f[q]*.15);});
}
export const villanas=()=>_hn?_hn.f:null,tuzijatekEro=k=>{if(_hn)_hn.ki=k;},varosVege=()=>{_hn=null;};
