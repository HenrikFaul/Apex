/* Rio tengere és lagúnája: türkiz sekély, partra futó tajték, naplementében arany híd, éjjel a város fényei a vízen */
import * as THREE from "three";
import {LEG,LEGF,LEGU,tart} from "./garda-kozos.js";
import {DU} from "./dolomiti-kozos.js";
export const VU={uHaj:{value:0}}; /* rózsás hajnal ereje a vízen */
let _v=null;
const vizAnyag=hu=>{if(_v){_v.userData.tHu.value=hu;return _v;}const m=_v=tart(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.1,metalness:0,envMapIntensity:.6}));m.userData.tHu={value:hu};
  m.onBeforeCompile=s=>{s.uniforms.tHu=m.userData.tHu;Object.assign(s.uniforms,LEGU,DU,VU);
    s.vertexShader="attribute vec2 aT;varying vec2 vT;varying vec3 vWP;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vT=aT;vWP=(modelMatrix*vec4(position,1.)).xyz;");
    s.fragmentShader="uniform sampler2D tHu;uniform float uEj,uAlk,uHaj;varying vec2 vT;vec2 gN;float gFo;\n"+LEGF+s.fragmentShader
      .replace("#include <color_fragment>",`{float d=max(vT.x,0.),ny=vT.y,n1=zz(vWP.xz*.013+uT*.006),n2=zz(vWP.xz*.055),n3=zz(vWP.xz*.42+uT*.13),n4=zz(vWP.xz*1.7-uT*.21),k=1.-exp(-d/55.),k2=1.-exp(-d/210.);
 vec3 c=mix(mix(vec3(.115,.400,.350),vec3(.022,.200,.215),k),vec3(.006,.068,.112),k2);c=mix(vec3(.055,.105,.085),c,ny);c*=.80+.40*(n1*.6+n2*.4);
 /* partra futó hullámtarajok: a parttól mért távolság szerint, zajjal megtörve */
 float dd=d+13.*(n1-.5)+5.*(n2-.5),ph=dd/19.+uT*.085,w=fract(ph),so=zz(vec2(floor(ph)*7.3,dot(vWP.xz,vec2(.011,.017)))),er=smoothstep(64.,26.,dd)*smoothstep(.22,.52,so);
 float ta=smoothstep(0.,.10,w)*smoothstep(.62,.12,w)*er,hab=n3*.55+n4*.45;gFo=ny*clamp(ta*smoothstep(.25,.70,hab+.42*smoothstep(.45,.05,w))+smoothstep(7.,0.,dd)*smoothstep(.30,.62,hab+.15)*.95,0.,1.);
 gFo=max(gFo,ny*smoothstep(.80,.93,zz(vWP.xz*vec2(.031,.047)+uT*.03)*.55+n3*.45)*.30*k2);
 c=mix(c,vec3(.80,.86,.86),gFo);c=mix(c,c*vec3(.34,.30,.40),uAlk*.8);c=mix(c,vec3(.006,.010,.020)+gFo*vec3(.05,.05,.06),uEj);diffuseColor.rgb=c;}`)
      .replace("#include <roughnessmap_fragment>","float vd=length(vViewPosition);float roughnessFactor=mix(mix(.09,.30,smoothstep(60.,1600.,vd)),.85,gFo);")
      .replace("#include <normal_fragment_maps>",`{vec2 q=vWP.xz;vec3 a=texture2D(tHu,q*.055+uT*vec2(.010,.016)).xyz*2.-1.,b=texture2D(tHu,q.yx*.017-uT*vec2(.006,.004)).xyz*2.-1.,c=texture2D(tHu,q*.0031+uT*.0012).xyz*2.-1.;float e=1./(1.+vd*.012),h=mix(.55,1.35,vT.y);gN=(a.xy*.12*e+b.xy*.09*(.25+.75*e)+c.xy*.045)*h;normal=normalize(mat3(viewMatrix)*normalize(vec3(gN.x,1.,gN.y)));}`)
      .replace("#include <emissivemap_fragment>","totalEmissiveRadiance+=diffuseColor.rgb*mix(.24,.04,max(uEj,uAlk));")
      .replace("#include <fog_fragment>",`{vec3 vi=normalize(vWP-cameraPosition),nn=normalize(vec3(gN.x*.55,1.,gN.y*.55)),rd=reflect(vi,nn);float fr=.03+.97*pow(1.-clamp(-dot(vi,nn),0.,1.),4.);
 #if NUM_DIR_LIGHTS>0
  {vec3 sd=inverseTransformDirection(directionalLights[0].direction,viewMatrix);float cs=max(dot(normalize(vi.xz),normalize(sd.xz)),0.),sv=pow(cs,9.),kp=zz(vWP.xz*vec2(.9,.7)+uT*vec2(.9,.6))*zz(vWP.zx*vec2(.33,.41)-uT*vec2(.35,.5)),sk=smoothstep(.30,.52,kp);
  gl_FragColor.rgb+=mix(vec3(1.,.93,.80),vec3(1.,.58,.26),max(uAlk,uHaj))*(sk*1.05+.12)*(sv+.05)*(.22+fr)*(1.-uEj)*(1.-uKod);}
 #endif
 /* hajnal: az ég rózsaszíne és narancsa a hullámok hátán */
 gl_FragColor.rgb+=uHaj*fr*mix(vec3(.95,.38,.16),vec3(.42,.18,.46),smoothstep(.02,.32,rd.y))*.55*(1.-gFo);
 float ef=max(uEj,smoothstep(.35,1.,uAlk)*.6);
 if(ef>.01){float az=atan(rd.z,rd.x),el=max(rd.y,0.)/length(rd.xz),q1=zz(vec2(az*62.,3.)),q2=zz(vec2(az*171.,9.)),fe=smoothstep(.50,.80,q1*.55+q2*.45);vec3 sz=mix(vec3(1.,.68,.34),mix(vec3(.35,.75,1.),vec3(1.,.35,.18),step(.62,q2)),step(.62,zz(vec2(az*33.,21.))));
  gl_FragColor.rgb+=sz*fe*exp(-el*9.)*fr*ef*.95*(.55+.45*zz(vWP.xz*.35+uT*.6))*(1.-gFo);}}
`+LEG);};
  m.customProgramCacheKey=()=>"rioviz";return m;};
/* a lagúna csendes, a tenger hullámzik: a zárt lagúna téglalapja Rio térképén */
const nyugodt=(x,z)=>x>1300&&x<3400&&z>1500&&z<3300?0:1;
export function vizek(C,T){
  const m=vizAnyag(C.hullam),{X0,Z0,CE,W,H,h}=T.R;let db=0;
  /* közel az úthoz 20 m-es, távolabb 80 m-es rács; 1600 m-es darabokban */
  const ke=new Uint8Array(Math.ceil(W/8)*Math.ceil(H/8)),KW=Math.ceil(W/8);for(let i=0;i<C.N;i+=6){const p=C.samples[i],a=Math.floor((p.x-X0)/160),b=Math.floor((p.z-Z0)/160);for(let u=-3;u<=3;u++)for(let v=-3;v<=3;v++){const q=(b+v)*KW+a+u;if(q>=0&&q<ke.length)ke[q]=1;}}
  const D=80;for(let J=0;J<H-1;J+=D)for(let I=0;I<W-1;I+=D){const p=[],a=[],ix=[],id=new Map(),v=(i,j)=>{const q=j*W+i;let k=id.get(q);if(k===undefined){k=p.length/3;id.set(q,k);const x=X0+i*CE,z=Z0+j*CE,y=h[q];p.push(x,0,z);a.push(y<-1.1?(-y-1.2)/.06:-8,nyugodt(x,z));}return k;};
    const be=(i,j,s)=>{const i2=Math.min(W-1,i+s),j2=Math.min(H-1,j+s);let van=0;for(let b=j;b<=j2&&!van;b++)for(let c=i;c<=i2;c++)if(h[b*W+c]<-.3){van=1;break;}if(!van)return;const A=v(i,j),B=v(i2,j),E=v(i,j2),F=v(i2,j2);ix.push(A,E,B,B,E,F);};
    for(let j=J;j<Math.min(J+D,H-1);j+=4)for(let i=I;i<Math.min(I+D,W-1);i+=4){if(ke[Math.floor(j/8)*KW+Math.floor(i/8)])for(let b=0;b<4;b++)for(let c=0;c<4;c++){if(i+c<W-1&&j+b<H-1)be(i+c,j+b,1);}else be(i,j,4);}
    if(!ix.length)continue;const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("aT",new THREE.Float32BufferAttribute(a,2));g.setAttribute("normal",new THREE.Float32BufferAttribute(p.map((_,i)=>i%3===1?1:0),3));g.setIndex(ix);const o=new THREE.Mesh(g,m);o.name="water";o.receiveShadow=!C.low;o.userData.noMerge=true;C.G.add(o);db+=ix.length/3;}
  /* nyílt óceán a rácson túl */
  const x0=X0,x1=X0+(W-1)*CE,z0=Z0,z1=Z0+(H-1)*CE,M=15000,p=[],a=[],ix=[];for(const[q,w,e,r]of[[x0-M,z1,x1+M,z1+M],[x1,z0-M,x1+M,z1],[x0-M,z0-M,x0,z1]]){const k=p.length/3;for(const[x,z]of[[q,w],[e,w],[q,r],[e,r]]){p.push(x,-.15,z);a.push(2000,1);}ix.push(k,k+2,k+1,k+1,k+2,k+3);}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("aT",new THREE.Float32BufferAttribute(a,2));g.setAttribute("normal",new THREE.Float32BufferAttribute(p.map((_,i)=>i%3===1?1:0),3));g.setIndex(ix);const o=new THREE.Mesh(g,m);o.name="water";o.frustumCulled=false;o.userData.noMerge=true;C.G.add(o);
  C.stats.dolomiti.vizek=db;
}
