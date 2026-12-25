/* Dolomitok: a hegytömbök betöltése (scripts/props/dolomiti_hegyek.py saját, tömör formátuma) és távolságfüggő váltása */
import * as THREE from "three";
import {sm,tart,LEGF,LEGU} from "./garda-kozos.js";
import {hegyAnyag,arany,DU} from "./dolomiti-kozos.js";
/* név: a tömb közepe a térképen [x, z] — egyezik a dolomiti_terep.py HEGY táblájával */
const HEGYEK={tofane:[1480,-840],lagazuoi:[760,-560],torri:[985,385],gusela:[1660,455],settsass:[-430,-430],varella:[330,-1560],sassongher:[-1650,-1420],cir:[-2230,-1200],sella:[-1960,-60],sassolungo:[-3560,980],marmolada:[-1150,2330],pelmo:[3120,2330],civetta:[900,3650],pomagagnon:[3250,-1640],cristallo:[4700,-900],croda:[2830,1300],sorapiss:[4750,1250],catinaccio:[-5150,-250],puez:[-1250,-2900]};
const tar=new Map();
const nyers=n=>{let p=tar.get(n);if(!p){p=(async()=>{const r=await fetch("./assets/props/uj/d_h_"+n+".bin");if(!r.ok)throw new Error("d_h_"+n+": "+r.status);return new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());})().catch(e=>{tar.delete(n);throw e;});tar.set(n,p);}return p;};
function bont(b,T,[kx,kz]){let o=4+(b[0]|b[1]<<8|b[2]<<16|b[3]<<24);const fej=JSON.parse(new TextDecoder().decode(b.subarray(4,o)));
  return fej.map(f=>{const n=f.v,p=new Float32Array(n*3),no=new Int8Array(n*4),m=new Uint8Array(n*4),r=new Uint8Array(n*2);
    for(let k=0;k<3;k++){let v=0;for(let i=0;i<n;i++){v=(v+(b[o+k*n+i]|b[o+(k+3)*n+i]<<8))&65535;p[i*3+k]=v*f.sk[k]+f.mi[k];}}o+=6*n;
    for(let k=0;k<3;k++)for(let i=0;i<n;i++)no[i*4+k]=b[o+k*n+i];o+=3*n;
    for(let i=0;i<n;i++){const x=p[i*3]+kx,z=p[i*3+2]+kz,y=p[i*3+1],sz=b[o+n+i],h=y-T.racs(x,z);m[i*4]=(T.arany||arany)(x,z)*255;m[i*4+1]=T.erdo(x,z)*255*(1-sm(10,45,h));m[i*4+2]=b[o+i];m[i*4+3]=255*Math.max(sz/255,sm(24,105,h)*.95);r[i*2]=sz;r[i*2+1]=b[o+2*n+i];}o+=3*n;
    const ix=new Uint32Array(f.t);let hw=0;for(let i=0;i<f.t;i++){const v=hw-(b[o+i]|b[o+f.t+i]<<8|b[o+2*f.t+i]<<16);ix[i]=v;if(v>=hw)hw=v+1;}o+=3*f.t;
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(p,3));g.setAttribute("normal",new THREE.BufferAttribute(no,4,true));g.setAttribute("aM",new THREE.BufferAttribute(m,4,true));g.setAttribute("aR",new THREE.BufferAttribute(r,2,true));g.setIndex(new THREE.BufferAttribute(ix,1));return g;});}
/* reggeli felhőpárák a falak előtt: a kamera és a tömb közé kerülnek, közelről eltűnnek
   [tömb, sugár, magasság, darab, szélesség, erő] */
const PARA=[["tofane",560,395,5,430,.9],["cristallo",560,470,5,470,1],["pomagagnon",560,350,4,420,.8],["lagazuoi",330,395,3,260,.55],["settsass",380,360,3,300,.6],["varella",480,410,4,380,.85],["sassongher",380,370,4,300,.9],["cir",330,370,3,240,.6],["sella",560,440,4,420,.7],["sassolungo",520,430,5,400,.95],["marmolada",820,520,5,560,.8],["pelmo",560,430,4,460,.8],["croda",420,370,3,330,.6],["civetta",640,470,4,480,.8],["sorapiss",520,460,4,450,.8],["catinaccio",480,430,4,430,.7],["puez",700,430,4,480,.6]];
let _f=null;
export function felhok(C,HEGY,para){
  const l=[];for(const[n,R,y,db,sz,e]of para)for(let i=0;i<db;i++){const k=l.length,v=q=>{const h=Math.sin(k*12.9898+q*78.233)*43758.5453;return h-Math.floor(h);};l.push([HEGY[n][0],y+(v(1)-.5)*95,HEGY[n][1],R,((i+.5)/db*2-1)*.95+(v(2)-.5)*.25,sz*(.75+.6*v(3)),v(4)*50,e*(.65+.5*v(5))]);}
  const g=new THREE.InstancedBufferGeometry(),q=new THREE.PlaneGeometry(1,1),a=new Float32Array(l.length*4),b=new Float32Array(l.length*4);l.forEach((t,i)=>{a.set(t.slice(0,4),i*4);b.set(t.slice(4),i*4);});g.index=q.index;g.setAttribute("position",q.attributes.position);g.setAttribute("uv",q.attributes.uv);g.setAttribute("aA",new THREE.InstancedBufferAttribute(a,4));g.setAttribute("aB",new THREE.InstancedBufferAttribute(b,4));g.instanceCount=l.length;
  if(!_f){_f=tart(new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide}));_f.onBeforeCompile=s=>{Object.assign(s.uniforms,LEGU,DU);
    s.vertexShader="attribute vec4 aA,aB;varying vec3 vWP;varying vec2 vQ;varying vec3 vF;\n"+s.vertexShader.replace("#include <begin_vertex>",`
 vec2 kv=cameraPosition.xz-aA.xz;float kd=length(kv);kv/=max(kd,1.);vec2 jo=vec2(kv.y,-kv.x);vQ=uv;vF=vec3(aB.z,aB.w*smoothstep(aA.w*1.22,aA.w*1.75,kd),aB.y);
 vec3 transformed=vec3(aA.x,aA.y,aA.z);transformed.xz+=kv*aA.w*sqrt(max(.05,1.-aB.x*aB.x*.8))+jo*(aB.x*aA.w+position.x*aB.y);transformed.y+=position.y*aB.y*.36;vWP=transformed;`);
    s.fragmentShader="uniform float uAlk,uEj;\n"+LEGF+"varying vec2 vQ;varying vec3 vF;\n"+s.fragmentShader.replace("#include <color_fragment>",`
 {vec2 p=vQ-.5,k=vec2(p.x*vF.z,p.y*vF.z*.36);float t=uT*.6,n=zz(k*vec2(.011,.021)+vF.x+t*.010)*.50+zz(k*vec2(.027,.046)+vF.x*2.-t*.016)*.28+zz(k*vec2(.063,.095)+vF.x*3.+t*.02)*.15+zz(k*.17+vF.x)*.07;
 float r=length(p*vec2(1.9,2.05)),a=smoothstep(1.,.15,r)*smoothstep(.30,.74,n+.26*(1.-r));a*=smoothstep(.5,.30,abs(p.x))*smoothstep(.5,.32,abs(p.y));
 vec3 vi=normalize(vWP-cameraPosition);float su=pow(max(dot(vi,uNap),0.),3.),fe=clamp(.5+p.y*1.6+(n-.5)*1.3,0.,1.);
 vec3 c=mix(vec3(.60,.67,.77),vec3(1.02,1.01,.99),fe)+su*vec3(.25,.20,.12);c=mix(c,mix(vec3(.24,.19,.28),vec3(.62,.34,.30),fe),uAlk);c*=mix(1.,.06,uEj);c=mix(c,vec3(.17,.195,.215)*(.75+.5*fe),uKod);
 diffuseColor=vec4(c,a*vF.y*.80);
#if defined(USE_FOG)&&defined(FOG_EXP2)
 diffuseColor.a*=1.-smoothstep(.002,.006,fogDensity); // sűrű völgyi ködben a felhő is eltűnik
#endif
 if(diffuseColor.a<.004)discard;}`).replace("#include <fog_fragment>","");};_f.customProgramCacheKey=()=>"dolofelho";}
  g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),2e4);const m=new THREE.Mesh(g,_f);m.name="dolomiti-cloud";m.frustumCulled=false;m.renderOrder=3;m.userData.noMerge=true;C.G.add(m);
}
/* o: más pálya saját hegytáblája és felhőpárái */
export async function hegyek(C,T,o={}){
  const HEGY=o.HEGY||HEGYEK;  const mat=hegyAnyag(C.low),nev=Object.keys(HEGY),l=[];let db=0;
  /* mennyivel áll a tömb (fal, törmelék) a terep fölött: ide nem kerül fa */
  const CR=20,rac=new Map();T.tomeg=(x,z)=>rac.get(Math.floor(x/CR)*4096+Math.floor(z/CR))||0;
  await Promise.all(nev.map(nyers));if(!C.el())return;
  for(const n of nev){const k=HEGY[n],ge=bont(await nyers(n),T,k),q=ge.map((g,i)=>{const m=new THREE.Mesh(g,mat);m.name="hegy-"+n+(i?"-tavol":"");m.position.set(k[0],0,k[1]);m.updateMatrixWorld();m.matrixAutoUpdate=false;m.userData.noMerge=true;m.visible=!!i;C.G.add(m);g.computeBoundingSphere();return m;});
    {const p=ge[0].attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)+k[0],z=p.getZ(i)+k[1],q=Math.floor(x/CR)*4096+Math.floor(z/CR),h=p.getY(i)-T.racs(x,z);if(h>(rac.get(q)||0))rac.set(q,h);}}
    db+=ge[0].index.count/3;l.push([k,q,Math.max(900,ge[0].boundingSphere.radius*(C.low?1.1:2.3))]);await C.szunet();if(!C.el())return;}
  C.anims.push(()=>{const c=C.camera.position;for(const[k,q,r]of l){const e=Math.hypot(c.x-k[0],c.z-k[1])<r*(q[0].visible?1.06:1);q[0].visible=e;q[1].visible=!e;}});
  felhok(C,HEGY,o.PARA||PARA);C.stats.dolomiti.hegyek=db;
}
