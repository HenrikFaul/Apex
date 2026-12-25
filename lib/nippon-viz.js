/* Nippon: az Asi-tó smaragd vize a Fudzsi tükörképével, a Tokiói-öböl napnyugtakor és éjjel, a város és a tűzijáték fényeivel */
import * as THREE from "three";
import {NTAVAK,FUDZSI} from "./nippon-palya.js";
import {LEG,LEGF,LEGU,tart} from "./garda-kozos.js";
import {DU} from "./dolomiti-kozos.js";
const benne=(P,x,z)=>{let b=false,d=1e18;for(let i=0,j=P.length-1;i<P.length;j=i++){const[ax,az]=P[j],[bx,bz]=P[i],ex=bx-ax,ez=bz-az,t=Math.max(0,Math.min(1,((x-ax)*ex+(z-az)*ez)/(ex*ex+ez*ez||1))),q=(x-ax-ex*t)**2+(z-az-ez*t)**2;if(q<d)d=q;if((az>z)!==(bz>z)&&x<ex*(z-az)/ez+ax)b=!b;}return(b?1:-1)*Math.sqrt(d);};
const TO=Object.entries(NTAVAK).map(([n,t])=>{const xs=t.p.map(q=>q[0]),zs=t.p.map(q=>q[1]);return{n,y:t.y,p:t.p,x0:Math.min(...xs)-80,x1:Math.max(...xs)+80,z0:Math.min(...zs)-80,z1:Math.max(...zs)+80};});
/* a legközelebbi víz: [távolság a parttól befelé, vízszint]; messze: [-999,0] */
export const tav=(x,z)=>{let b=-999,y=0;for(const t of TO)if(x>t.x0&&x<t.x1&&z>t.z0&&z<t.z1){const d=benne(t.p,x,z);if(d>b){b=d;y=t.y;}}return[b,y];};
/* a tűzijáték pillanatnyi fénye: hely és szín — a vízen és a nedves úton csillan */
export const HANA={uHp:{value:new THREE.Vector3(3000,200,0)},uHc:{value:new THREE.Color(0,0,0)},uPl:{value:[new THREE.Vector3(0,0,0),new THREE.Vector3(0,0,0)]}};
let _v=null;
const vizAnyag=hu=>{if(_v){_v.userData.tHu.value=hu;return _v;}const m=_v=tart(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.1,metalness:0,envMapIntensity:.5}));m.userData.tHu={value:hu};
  m.onBeforeCompile=s=>{s.uniforms.tHu=m.userData.tHu;s.uniforms.uFk={value:new THREE.Vector2(...FUDZSI)};Object.assign(s.uniforms,LEGU,DU,HANA);
    s.vertexShader="attribute vec2 aT;varying vec2 vT;varying vec3 vWP;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vT=aT;vWP=(modelMatrix*vec4(position,1.)).xyz;");
    s.fragmentShader="uniform sampler2D tHu;uniform float uEj,uAlk;uniform vec2 uFk;uniform vec3 uHp,uHc,uPl[2];varying vec2 vT;vec2 gN;\n"+LEGF+s.fragmentShader
      .replace("#include <color_fragment>",`{float k=1.-exp(-max(vT.x,0.)/46.),fo=zz(vWP.xz*.006+uT*.004)*.6+zz(vWP.xz*.021)*.4;
 vec3 to=mix(vec3(.040,.200,.180),vec3(.006,.060,.078),k),te=mix(vec3(.050,.150,.165),vec3(.010,.050,.078),k),c=mix(to,te,vT.y);c*=.86+.28*fo;
 c=mix(c,vec3(.030,.034,.056),uAlk*.8);c=mix(c,vec3(.004,.007,.016),uEj);diffuseColor.rgb=mix(c,vec3(.038,.075,.082),uEgK*.9);}`)
      .replace("#include <roughnessmap_fragment>","float vd=length(vViewPosition);float roughnessFactor=mix(.08,.30,smoothstep(60.,1600.,vd));")
      .replace("#include <normal_fragment_maps>",`{vec2 q=vWP.xz;vec3 a=texture2D(tHu,q*.055+uT*vec2(.010,.016)).xyz*2.-1.,b=texture2D(tHu,q.yx*.017-uT*vec2(.006,.004)).xyz*2.-1.,c=texture2D(tHu,q*.0031+uT*.0012).xyz*2.-1.;float e=1./(1.+vd*.012),h=mix(.62,1.25,vT.y);gN=(a.xy*.12*e+b.xy*.09*(.25+.75*e)+c.xy*.045)*h;normal=normalize(mat3(viewMatrix)*normalize(vec3(gN.x,1.,gN.y)));}`)
      .replace("#include <emissivemap_fragment>","totalEmissiveRadiance+=diffuseColor.rgb*mix(.26,.05,max(uEj,uAlk));")
      .replace("#include <lights_fragment_end>","#include <lights_fragment_end>\n reflectedLight.indirectSpecular*=mix(1.,.22,uEj*vT.y);")
      .replace("#include <fog_fragment>",`{vec3 vi=normalize(vWP-cameraPosition),nn=normalize(vec3(gN.x*.55,1.,gN.y*.55)),rd=reflect(vi,nn);float fr=.03+.97*pow(1.-clamp(-dot(vi,nn),0.,1.),4.);
 /* a Fudzsi tükörképe: a visszavert sugár magassága a kúp fölött */
 float nap=(1.-uEj)*(1.-uKod),part=1.;
 /* tó: sötét mélység, fölötte a túlparti erdő és az ég tükre; a hullámok felbontják a kettő határát */
 if(vT.y<.5&&nap>.01){float be=exp(-max(vT.x,0.)/16.),hu=zz(vWP.xz*vec2(.21,.17)+uT*.25)-.5,ma=smoothstep(.045,.17,rd.y+hu*.045);part=mix(1.,ma,nap);vec3 eg=mix(vec3(1.02,.76,.52),vec3(.30,.44,.62),smoothstep(.05,.42,rd.y)),tk=mix(vec3(.060,.078,.046),eg,ma);vec3 w=mix(vec3(.007,.033,.037),vec3(.045,.085,.060),be)*(.8+.4*hu)+tk*(.05+.95*fr);gl_FragColor.rgb=mix(gl_FragColor.rgb,w,nap);}
 vec2 fd=uFk-vWP.xz;float D=length(fd);vec2 u=fd/D,h=normalize(rd.xz);float ca=dot(h,u);
 if(vT.y<.5&&ca>.2){float off=abs(h.x*u.y-h.y*u.x)*D,y=vWP.y+max(rd.y,.0)/length(rd.xz)*D*ca,pr=232.+1730.*(exp(-(max(off,170.)-170.)/2200.)-.22),hit=smoothstep(22.,-22.,y-pr);
  float ho=smoothstep(860.,1130.,y+170.*(zz(vec2(off*.012,y*.004))-.5)),za=smoothstep(330.,560.,y);vec3 mc=mix(mix(vec3(.055,.085,.050),vec3(.120,.110,.125),za),vec3(.66,.70,.78),ho)*mix(1.,.12,uEj);mc=mix(mc,fogColor,.30);gl_FragColor.rgb=mix(gl_FragColor.rgb,mc,hit*part*min(.80,fr*1.5)*(1.-uKod*.8));}
 /* arany csillogás a nap alatt, a hullámhátakon szikrázva; a tóban mélyebb smaragd tükrözés */
 if(vT.y<.5){
 #if NUM_DIR_LIGHTS>0
  vec3 sd=inverseTransformDirection(directionalLights[0].direction,viewMatrix);float cs=max(dot(normalize(vi.xz),normalize(sd.xz)),0.),sv=pow(cs,7.);vec3 r2=reflect(vi,normalize(vec3(gN.x*2.6,1.,gN.y*2.6)));float sk=pow(max(dot(normalize(vec3(r2.x,r2.y*.55,r2.z)),normalize(vec3(sd.x,sd.y*.55,sd.z))),0.),70.);
  gl_FragColor.rgb+=vec3(1.,.70,.34)*(sk*mix(.10+2.6*smoothstep(.50,.74,zz(vWP.xz*vec2(2.1,1.7)+uT*vec2(1.1,.8))*.6+zz(vWP.zx*vec2(.63,.71)-uT*.5)*.4),.30,smoothstep(160.,700.,vd))+.03*sv)*(.18+.6*fr)*nap;
 #endif
 }
 /* éjszakai part: a fények függőleges csíkokban nyúlnak el a hullámokon */
 float ef=max(uEj,smoothstep(.5,1.,uAlk)*.55)*vT.y;
 if(ef>.01){float r1=zz(vWP.xz*vec2(.31,.23)+uT*vec2(.5,.3)),r2=zz(vWP.zx*vec2(.09,.12)-uT*.2),az=atan(rd.z,rd.x)+(r1-.5)*.050+(r2-.5)*.030,el=max(rd.y,0.)/length(rd.xz),q1=zz(vec2(az*62.,3.)),q2=zz(vec2(az*171.,9.)),fe=smoothstep(.50,.80,q1*.55+q2*.45);vec3 sz=mix(vec3(1.,.66,.32),mix(vec3(.35,.78,1.),vec3(1.,.22,.50),step(.60,q2)),smoothstep(.56,.66,zz(vec2(az*57.,21.))));
  gl_FragColor.rgb+=sz*fe*exp(-el*9.)*fr*ef*1.7*(.25+1.1*smoothstep(.25,.75,zz(vWP.xz*vec2(.5,.42)+uT*.9)));
  /* a híd fehér pilonjai és a kábelek füzére is a vízen úszik */
  for(int i=0;i<2;i++){vec2 pd=uPl[i].xz-vWP.xz;float pl=length(pd),da=dot(normalize(rd.xz),pd/pl);if(da>0.){float of=length(rd.xz/length(rd.xz)*dot(rd.xz/length(rd.xz),pd)-pd)+(r1-.5)*9.;gl_FragColor.rgb+=vec3(.78,1.,.90)*uEj*exp(-of*of/150.)*smoothstep(1.3,.0,el*pl/uPl[i].y)*(.35+.9*r1)*(.10+fr)*.9;}}
  gl_FragColor.rgb+=(vec3(.050,.034,.052)*exp(-el*5.)+vec3(.006,.010,.020))*ef*(.55+.9*r2)*(.35+fr);vec3 hd=normalize(uHp-vWP);float hs=pow(max(dot(normalize(vec3(rd.x,rd.y*.45,rd.z)),normalize(vec3(hd.x,hd.y*.45,hd.z))),0.),20.);gl_FragColor.rgb+=uHc*(hs*1.15*(.35+1.2*zz(vWP.xz*vec2(.45,.38)+uT*.8))+.07)*(.3+fr);}}
`+LEG);};
  m.customProgramCacheKey=()=>"nipviz";return m;};
export function vizek(C){
  const m=vizAnyag(C.hullam);let db=0;
  for(const t of TO){const c=t.n==="tenger"?(C.low?96:64):C.low?48:32,w=Math.ceil((t.x1-t.x0)/c),h=Math.ceil((t.z1-t.z0)/c),p=[],a=[],ix=[],id=new Int32Array((w+1)*(h+1)).fill(-1),D=new Float32Array((w+1)*(h+1));
    for(let j=0;j<=h;j++)for(let i=0;i<=w;i++)D[j*(w+1)+i]=benne(t.p,t.x0+i*c,t.z0+j*c);
    const v=(i,j)=>{const q=j*(w+1)+i;if(id[q]<0){id[q]=p.length/3;p.push(t.x0+i*c,t.y,t.z0+j*c);a.push(D[q],t.n==="tenger"?1:0);}return id[q];};
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){const q=j*(w+1)+i;if(Math.max(D[q],D[q+1],D[q+w+1],D[q+w+2])<-c*.9)continue;const A=v(i,j),B=v(i+1,j),E=v(i,j+1),F=v(i+1,j+1);ix.push(A,E,B,B,E,F);}
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("aT",new THREE.Float32BufferAttribute(a,2));g.setAttribute("normal",new THREE.Float32BufferAttribute(p.map((_,i)=>i%3===1?1:0),3));g.setIndex(ix);
    const o=new THREE.Mesh(g,m);o.name="water";o.receiveShadow=!C.low;o.userData.noMerge=true;C.G.add(o);db+=ix.length/3;}
  C.stats.dolomiti.vizek=db;
}
