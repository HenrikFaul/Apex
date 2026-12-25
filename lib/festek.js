/* A játékos autójának kinézete: saját festésminta két színnel, fényezés, felniszín, aláfény, lángszín, rajtszám.
   A minta rajzolt vászon, ugyanazzal a vetítéssel kerül a karosszériára, mint a csapatfestés (lib/livery.js). */
import * as THREE from "three";
import {applyTeamLivery,FESTVE,teamTextures} from "./livery.js";

let vaszon=null,kep=null,kulcs="";
const fenyes=h=>{const n=parseInt(h.slice(1),16);return((n>>16)*.3+(n>>8&255)*.59+(n&255)*.11)/255;};
const kever=(a,b,t)=>"#"+new THREE.Color(a).lerp(new THREE.Color(b),t).getHexString();
function rajz(k,S){
  if(!vaszon){vaszon=document.createElement("canvas");vaszon.width=vaszon.height=S;}
  const g=vaszon.getContext("2d"),{szam,minta}=k,ar=minta==="arany",a=ar?"#0b0b0d":k.a,b=ar?"#c9a24a":k.b,f=fenyes(a)>.5?"#111418":"#ffffff",bf=fenyes(b)>.5?"#111418":"#ffffff";
  g.setTransform(S/1024,0,0,S/1024,0,0);g.fillStyle=a;g.fillRect(0,0,1024,1024);g.textAlign="center";g.textBaseline="middle";g.lineJoin="round";
  let mag=77;const r=()=>(mag=(mag*16807)%2147483647)/2147483647;
  const poly=(c,...p)=>{g.fillStyle=c;g.beginPath();p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();g.fill();};
  const irat=(t,x,y,h,c,w)=>{g.fillStyle=c;g.font="italic 900 "+h+"px Arial,sans-serif";g.fillText(t,x,y,w);};
  /* a csapatnév mindig #FF0000; hogy minden alapszínen olvasható legyen, piros és középtónusú alapon fehér szegélyt kap */
  const nev=(x,y,h,w)=>{const q=g.getTransform(),p=g.getImageData(Math.round(q.a*x+q.c*y+q.e)-20,Math.round(q.b*x+q.d*y+q.f)-8,40,16).data;let r=0,z=0,b=0;for(let i=0;i<p.length;i+=4){r+=p[i];z+=p[i+1];b+=p[i+2];}const n=p.length/4;r/=n;z/=n;b/=n;
    g.font="italic 900 "+h+"px Arial,sans-serif";g.lineJoin="round";const v=.21*r+.72*z+.07*b;if((r>90&&z<90&&b<110)||(v>34&&v<115)){g.lineWidth=h*.2;g.strokeStyle="#ffffff";g.strokeText("HENRISLABS",x,y,w);}g.fillStyle="#ff0000";g.fillText("HENRISLABS",x,y,w);};
  const tabla=(x,y,m)=>{g.fillStyle="#fff";g.beginPath();g.roundRect(x-m*1.15,y-m,m*2.3,m*2,m*.3);g.fill();g.lineWidth=m*.09;g.strokeStyle="#111";g.stroke();g.fillStyle="#111";g.font="900 "+m*1.7+"px Arial,sans-serif";g.fillText(szam,x,y+m*.08,m*2);};
  const vag=(x,y,w,h,fn)=>{g.save();g.beginPath();g.rect(x,y,w,h);g.clip();fn();g.restore();};
  const sotet=kever(a,"#000000",.45),koztes=kever(a,b,.5);
  const kristaly=(x0,y0,w,h,irany)=>{const n=16,m=Math.max(3,Math.round(h/w*n)),P=[];for(let j=0;j<=m;j++)for(let i=0;i<=n;i++)P.push([x0+(i+(i&&i<n?(r()-.5)*.8:0))*w/n,y0+(j+(j&&j<m?(r()-.5)*.8:0))*h/m]);
    for(let j=0;j<m;j++)for(let i=0;i<n;i++){const q=j*(n+1)+i;for(const t of[[q,q+1,q+n+1],[q+1,q+n+2,q+n+1]]){const x=(P[t[0]][0]+P[t[1]][0]+P[t[2]][0])/3,u=(x-x0)/w,v=irany?1-u:u;poly(kever(kever(a,b,Math.max(0,Math.min(1,v*1.7-.35+(r()-.5)*.5))),r()>.5?"#ffffff":"#000000",r()*.16),...t.map(z=>P[z]));}}};
  const pixel=(x0,y0,w,h,irany)=>{const s=16;for(let y=0;y<h;y+=s)for(let x=0;x<w;x+=s){const u=irany?1-x/w:x/w,e=1.15-u*1.5; // hátul tömör, elöl szétesik
    if(r()<e){g.fillStyle=e>.8||r()<.7?b:koztes;g.fillRect(x0+x,y0+y,s-1,s-1);}}};
  const nyelv=(X,y0,y1,hossz,c)=>{const m=(y0+y1)/2;g.fillStyle=c;g.beginPath();g.moveTo(X(1024),y0);g.bezierCurveTo(X(1024-hossz*.45),y0-6,X(1024-hossz*.6),m-(y1-y0)*.1,X(1024-hossz),m+(y1-y0)*.25);g.bezierCurveTo(X(1024-hossz*.7),m+(y1-y0)*.2,X(1024-hossz*.4),y1+4,X(1024),y1);g.fill();};
  const arany=(x0,y0,x1,y1)=>{const q=g.createLinearGradient(x0,y0,x1,y1);[["#7d5f1c",0],["#f3d98b",.3],["#b98d35",.48],["#fff0b8",.62],["#a67c2a",.8],["#6f5418",1]].forEach(([c,t])=>q.addColorStop(t,c));return q;};
  for(const jobb of[1,0]){const y=jobb?0:256,X=x=>jobb?x:1024-x;vag(0,y,1024,256,()=>{ // a jobb oldalon az orr jobbra, a balon balra néz
    if(minta==="nyil"){poly(b,[X(0),y],[X(430),y],[X(250),y+256],[X(0),y+256]);poly(koztes,[X(455),y],[X(500),y],[X(320),y+256],[X(275),y+256]);poly(b,[X(520),y],[X(535),y],[X(355),y+256],[X(340),y+256]);}
    if(minta==="villam"){poly(b,[X(0),y+40],[X(330),y+92],[X(300),y+128],[X(640),y+150],[X(600),y+182],[X(1024),y+214],[X(1024),y+256],[X(0),y+256]);poly(f,[X(0),y+28],[X(334),y+82],[X(306),y+117],[X(652),y+140],[X(616),y+171],[X(1024),y+203],[X(1024),y+214],[X(600),y+182],[X(640),y+150],[X(300),y+128],[X(330),y+92],[X(0),y+40]);}
    if(minta==="savos"){poly(b,[X(0),y+196],[X(1024),y+206],[X(1024),y+230],[X(0),y+226]);poly(b,[X(0),y+176],[X(1024),y+192],[X(1024),y+199],[X(0),y+186]);}
    if(minta==="lang"){for(let i=0;i<9;i++){const q=y+96+i*20;nyelv(X,q-16,q+16,360+((i*173)%330),kever(b,"#ffd23a",.0));}for(let i=0;i<8;i++){const q=y+108+i*20;nyelv(X,q-9,q+9,230+((i*131)%240),kever(b,"#ffd23a",.7));}}
    if(minta==="digi")pixel(0,y,1024,256,!jobb);
    if(minta==="sokszog")kristaly(0,y,1024,256,jobb);
    if(ar){const m=arany(0,y,1024,y+256);poly(m,[X(0),y+20],[X(250),y+118],[X(700),y+196],[X(1024),y+214],[X(1024),y+232],[X(0),y+232]);for(const d of[0,14]){g.lineWidth=3;g.strokeStyle=m;g.beginPath();g.moveTo(X(60),y+18-d);g.lineTo(X(268),y+100-d);g.lineTo(X(706),y+180-d);g.lineTo(X(1024),y+198-d);g.stroke();}}
    poly(sotet,[X(0),y+238],[X(1024),y+238],[X(1024),y+256],[X(0),y+256]);});
    tabla(X(560),y+138,44);irat("OKTAN+",X(812),y+214,20,minta==="lang"?bf:f,110);nev(X(212),y+92,23,150);}
  const y=512,h=384,m=y+h/2;vag(0,y,1024,h,()=>{ // felülnézet, orr jobbra
    if(minta==="nyil"){poly(b,[0,y],[430,y],[300,m],[430,y+h],[0,y+h]);poly(koztes,[455,y],[500,y],[370,m],[500,y+h],[455,y+h],[325,m]);poly(b,[1024,m-56],[1024,m+56],[840,m]);}
    if(minta==="villam"){poly(b,[1024,m-30],[620,m-44],[650,m-8],[300,m-60],[330,m-14],[0,m-90],[0,m+90],[330,m+14],[300,m+60],[650,m+8],[620,m+44],[1024,m+30]);}
    if(minta==="savos"){g.fillStyle=b;g.fillRect(0,m-64,1024,48);g.fillRect(0,m+16,1024,48);g.fillRect(0,m-78,1024,7);g.fillRect(0,m+71,1024,7);}
    if(minta==="lang"){for(let i=0;i<9;i++){const q=y+30+i*41;nyelv(x=>x,q-30,q+30,300+((i*173)%260),b);}for(let i=0;i<8;i++){const q=y+50+i*41;nyelv(x=>x,q-16,q+16,190+((i*131)%170),kever(b,"#ffd23a",.7));}}
    if(minta==="digi")pixel(0,y,1024,h,false);if(minta==="sokszog")kristaly(0,y,1024,h,true);
    if(ar){g.fillStyle=arany(0,y,1024,y+h);g.fillRect(0,m-34,1024,68);g.fillRect(0,m-48,1024,5);g.fillRect(0,m+43,1024,5);poly(g.fillStyle,[1024,m-120],[1024,m-104],[700,m-48],[700,m-56]);poly(g.fillStyle,[1024,m+120],[1024,m+104],[700,m+48],[700,m+56]);}});
  g.save();g.translate(800,m);g.rotate(Math.PI/2);tabla(0,0,46);g.restore();g.save();g.translate(500,m);g.rotate(Math.PI/2);nev(0,0,42,270);g.restore();
  g.fillStyle=minta==="sima"||minta==="savos"?a:b;g.fillRect(0,896,512,128);g.fillStyle=sotet;g.fillRect(0,1000,1024,24);
  if(minta==="lang"){g.fillStyle=b;g.fillRect(512,896,512,100);}
  nev(256,967,20,200);irat(String(szam),768,944,56,minta==="lang"?bf:f,120);
}
function sajatKep(k,S){
  const q=[k.a,k.b,k.minta,k.szam,S].join();
  if(!kep){rajz(k,S);kep=new THREE.CanvasTexture(vaszon);kep.colorSpace=THREE.SRGBColorSpace;kep.anisotropy=8;kep.userData.shared=true;}
  else if(q!==kulcs){rajz(k,S);kep.needsUpdate=true;}
  kulcs=q;return kep;
}
export const festekKepek=()=>[kep,foltKep].filter(Boolean);

const FENYEZES={gyongy:{metalness:.1,roughness:.3,clearcoat:.45,envMapIntensity:.5},metal:{metalness:.55,roughness:.26,clearcoat:.7,envMapIntensity:.9},matt:{metalness:.05,roughness:.78,clearcoat:0,envMapIntensity:.35},szaten:{metalness:.35,roughness:.46,clearcoat:.12,envMapIntensity:.6},krom:{metalness:.92,roughness:.09,clearcoat:.6,envMapIntensity:1.5}};
const FENY={gyongy:1,metal:.9,matt:.12,szaten:.4,krom:1.3};
let foltKep=null;
function folt(){if(foltKep)return foltKep;const c=document.createElement("canvas");c.width=128;c.height=256;const x=c.getContext("2d"),i=x.createImageData(128,256);
  for(let k=0;k<256;k++)for(let j=0;j<128;j++){const u=Math.max(0,Math.abs(j/127*2-1)-.42)/.58,v=Math.max(0,Math.abs(k/255*2-1)-.62)/.38,d=Math.min(1,Math.hypot(u,v)),e=(1-d)*(1-d)*255;i.data.set([e,e,e,255],(k*128+j)*4);}
  x.putImageData(i,0,0);foltKep=new THREE.CanvasTexture(c);foltKep.userData.shared=true;return foltKep;}

/* A saját autóknál a gumi és a felni egyetlen anyag: a szín csak a küllőkre és a peremre kerül, a kerék tengelyétől mért távolság szerint */
function felniArnyalo(m,g){
  g.computeBoundingBox();const b=g.boundingBox,s=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3()),u={uKer:{value:new THREE.Vector3(c.y,c.z,Math.max(s.y,s.z)*.51)},uFelni:{value:new THREE.Vector4()}},elo=m.onBeforeCompile,k=m.customProgramCacheKey();
  m.onBeforeCompile=(q,R)=>{if(elo)elo.call(m,q,R);Object.assign(q.uniforms,u);
    q.vertexShader="uniform vec3 uKer;varying vec2 vKer;\n"+q.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vKer=(position.yz-uKer.xy)/uKer.z;");
    q.fragmentShader="uniform vec4 uFelni;varying vec2 vKer;float kFel;\n"+q.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>\n kFel=(1.-smoothstep(.70,.72,length(vKer)))*uFelni.a;diffuseColor.rgb=mix(diffuseColor.rgb,uFelni.rgb*(.55+1.6*max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b))),kFel);")
      .replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.28,kFel);").replace("#include <metalnessmap_fragment>","#include <metalnessmap_fragment>\n metalnessFactor=mix(metalnessFactor,.55,kFel);");};
  m.customProgramCacheKey=()=>k+"|felni";m.needsUpdate=true;return u.uFelni;
}
/* g: az autó csoportja, id: modellnév, k: a karrier festésadatai, felni(anyag): felni anyaga-e. Visszaadja, hogy festhető-e a karosszéria (van) és a felni. */
export function festekFel(g,id,k,felni,mobil){
  const van=!!applyTeamLivery(g,id),csapat=k.minta==="csapat",t=van&&!csapat?sajatKep(k,mobil?768:1024):teamTextures[0],e=FENYEZES[k.felulet]||FENYEZES.gyongy,kesz=new Set();let felnik=0;
  /* van modell, amelyben minden anyag neve "rim": ott a név nem mond semmit */
  const nevek=new Set();g.traverse(o=>{for(const m of [].concat(o.material||[]))if(m&&m.name!=="wheel"&&felni(m))nevek.add(m.name);});if(nevek.size>8)felni=()=>false;
  g.traverse(o=>{if(!o.isMesh||o.userData.apexEphemeral)return;if(van&&o.material.name==="decal")o.visible=false; /* a modell gyári matricája a rajtszámra lógna */
    for(const m of [].concat(o.material||[])){if(!m||kesz.has(m))continue;kesz.add(m);const f=FESTVE.get(m);
    if(f){f.kep=t;f.uKep.value=t;f.uAlap.value.set(csapat?0x0b0b0e:k.a);f.uFeny.value=csapat?1:0;f.uLakk.value=FENY[k.felulet]||1;for(const q in e)if(q in m)m[q]=e[q];}
    else if(m.name==="wheel"){felnik++;const q=m.userData.uFelni||(m.userData.uFelni=felniArnyalo(m,o.geometry)),c=new THREE.Color(k.felni||"#000");q.value.set(c.r,c.g,c.b,k.felni?1:0);}
    else if(m.color&&felni(m)){felnik++;const u=m.userData;if(!u.gyari)u.gyari={c:m.color.clone(),me:m.metalness,ro:m.roughness,t:m.map};const sz=k.felni;m.color.copy(sz?new THREE.Color(sz):u.gyari.c);m.metalness=sz?.65:u.gyari.me;m.roughness=sz?.3:u.gyari.ro;if((sz?null:u.gyari.t)!==m.map){m.map=sz?null:u.gyari.t;m.needsUpdate=true;}}}});
  let n=g.children.find(o=>o.name==="uj-alafeny");
  if(k.neon&&!n){n=new THREE.Mesh(new THREE.PlaneGeometry(3.5,6.6),new THREE.MeshBasicMaterial({map:folt(),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-40}));
    n.name="uj-alafeny";n.rotation.x=-Math.PI/2;n.position.y=.035;n.renderOrder=2;n.userData.noMerge=true;g.add(n);}
  if(n){n.visible=!!k.neon;if(k.neon)n.material.color.set(k.neon).multiplyScalar(.85);}
  return{van,felni:felnik>0};
}
/* a nitró lángja: a láng árnyalójának uSzin értéke (a: mennyire térjen el a gyári kéktől) */
export function langSzin(nitro,szin){if(!nitro)return;const c=new THREE.Color(szin||"#000");nitro.group.traverse(o=>{const u=o.material&&o.material.uniforms;if(u&&u.uSzin)u.uSzin.value.set(c.r,c.g,c.b,szin?1:0);else if(szin&&o.isSprite)o.material.color.copy(c);});}
