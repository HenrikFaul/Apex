/* Interlagos, Miami, Dzsidda, Mexikóváros, Sanghaj, Melbourne, Montréal, Bahrein, Katar, Barcelona, Austin saját látványosságai (lib/valos-disz.js).
   A modelleket a scripts/props/vilag_modellek.py készíti (assets/props/uj/w_*). A tárgyak a valódi alaprajzuk helyén állnak (x kelet, z dél, méter a pálya közepétől);
   ami a térképen kívül, messze van, a valódi irányában áll, közelebb hozva és arányosan kicsinyítve. */
import {borit,vizSzint,vizTav} from "./valos.js";
/* a saját modellek alatti épületdobozok kimaradnak: pálya -> {x,z,r} */
export const KIHAGY={cota:[{x:-297,z:106,r:14},{x:-336,z:57,r:24}],miami:[{x:-108,z:-41,r:110}],"mexico-city":[{x:-1063,z:-282,r:70}],montreal:[{x:-391,z:-1077,r:40},{x:46,z:-87,r:60}],bahrain:[{x:-257,z:-359,r:26}],jeddah:[{x:-196,z:-1087,r:30}],qatar:[{x:922,z:1189,r:120}]};
const FOK=Math.PI/180,L=(k,...n)=>n.flatMap(q=>k?["w_"+q+"_lod1"]:["w_"+q,"w_"+q+"_lod1"]),T=(...n)=>n.map(q=>"w_villa_"+q);
const alja=(C,x,z)=>{const m=1900,d=Math.hypot(x,z),k=d>m?m/d:1;return C.talaj(x*k,z*k);};
/* egy nagy tárgy; a játékos közelében a részletes változat */
function tesz(C,n,x,z,rot,s=1,o={}){const y=o.y??alja(C,x,z)-(o.sull||0);C.G.add(C.modelMesh("w_"+n,[{x,y,z,rot,s}],{shadow:o.shadow!==false,kozel:C.low?0:1,tav:o.tav||420}));if(o.r)C.zonak.push({x,z,r:o.r});}
function sor(C,n,l,o={}){if(l.length)C.G.add(C.modelMesh(n,l,{shadow:false,...o}));}
/* toronyházak egy valódi városrész irányában: kp középpont, R szórás; suly: [típus, db, legkisebb, legnagyobb méretarány] */
function varos(C,kp,R,suly,arany=1){
  const r=C.rng(9176+Math.round(kp[0])),hely=[];
  for(const[t,db,a,b]of suly){const l=[];
    for(let i=0,p=0;i<db&&p<db*30;p++){const f=r()*6.283,q=Math.sqrt(r()),x=kp[0]+Math.cos(f)*q*R[0],z=kp[1]+Math.sin(f)*q*R[1];if(hely.some(h=>Math.hypot(h[0]-x,h[1]-z)<58*arany)||Math.hypot(x,z)<1500&&C.tav(x,z)[0]<260)continue;
      hely.push([x,z]);l.push({x,z,y:alja(C,x,z)-3,rot:Math.round(r()*4)*Math.PI/2+.3,s:(a+r()*(b-a))*(1.12-.35*q)*arany});i++;}
    sor(C,"w_villa_"+t,l);}
}
/* hajók a valódi vízfelületen */
function hajok(C,n,db,mag,kp,R,tavMin,s=[1,1]){const r=C.rng(mag),l=[];
  for(let p=0;l.length<db&&p<db*40;p++){const x=kp[0]+(r()*2-1)*R[0],z=kp[1]+(r()*2-1)*R[1];if(borit(x,z)!==80||vizTav(x,z)<11||C.tav(x,z)[0]<tavMin||l.some(q=>Math.hypot(q.x-x,q.z-z)<26))continue;l.push({x,z,y:vizSzint(x,z),rot:r()*6.283,s:s[0]+r()*(s[1]-s[0])});}
  sor(C,n,l,{kozel:C.low?0:2,tav:110});return l;}
/* ahol a pálya mellett víz van, ott nem áll házfal: szabad körök az utcaépítőnek (index.html, landmarkAnchors) */
export function nyitottKep(id,C){const l=(KIHAGY[id]||[]).map(k=>({x:k.x,z:k.z,userDataRad:k.r*1.35}));if(id!=="jeddah")return l;l.push({x:-128,z:-1092,userDataRad:98},{x:-120,z:-1185,userDataRad:62});
  for(let s=0;s<C.trackLen;s+=36){const m=C.sampleAt(s);for(const g of[-1,1]){const p=o=>[m.pos.x+m.side.x*g*o,m.pos.z+m.side.z*g*o];if([34,52,70,88].filter(o=>vizTav(...p(o))>-6).length<2)continue;const q=p(48);l.push({x:q[0],z:q[1],userDataRad:68});}}
  return l;}
const nezzen=(x,z)=>Math.atan2(x,z); /* a modell eleje (+Z) ebbe az irányba néz */
export const VILAG={
  cota:{modellek:k=>L(k,"kilato"),epit:async C=>{tesz(C,"kilato",-298,105,nezzen(-38,-48),1,{r:30,sull:.4,tav:380});C.zonak.push({x:-340,z:52,r:46});}},
  miami:{modellek:k=>[...L(k,"stadion"),...T("t3","t5")],epit:async C=>{
    tesz(C,"stadion",-109,-32,-32*FOK,1.02,{r:140,sull:.6});varos(C,[3300,150],[330,1500],[["t3",18,.7,1.2],["t5",7,.45,.75]],.62);}},
  jeddah:{modellek:k=>[...L(k,"mecset"),"g_jacht",...T("t2","t3","t5","t6")],epit:async C=>{
    const y=vizSzint(-240,-1087);tesz(C,"mecset",-205,-1087,nezzen(1,0),.9,{y:y+.2,r:34,tav:300});hajok(C,"g_jacht",9,71,[-330,-300],[190,1100],60,[1,1.5]);hajok(C,"g_jacht",5,72,[180,1200],[170,300],26,[.8,1.1]);
    tesz0(C,"w_villa_t5",[[150,-874,.5]]);tesz0(C,"w_villa_t2",[[557,1767,.55]]);varos(C,[720,-200],[380,1750],[["t2",4,.4,.6],["t5",3,.4,.55],["t3",16,.6,1.1],["t6",40,.45,.95]]);}},
  "mexico-city":{modellek:k=>[...L(k,"rezkupola"),"w_papel",...T("t2","t4","t5","t6")],epit:async C=>{
    tesz(C,"rezkupola",-1055,-280,-51*FOK,1.2,{sull:.5,tav:300});
    const l=[];for(let s=3520;s<3990;s+=52){const a=C.sideSpot(s,1,C.W/2+C.wall+2.5),b=C.sideSpot(s,-1,C.W/2+C.wall+2.5),w=Math.hypot(a.x-b.x,a.z-b.z);if(w>58)continue;l.push({x:(a.x+b.x)/2,z:(a.z+b.z)/2,y:Math.max(a.y,b.y)-.3,rot:Math.atan2(-(b.z-a.z),b.x-a.x),s:w/44});}
    sor(C,"w_papel",l);varos(C,[-2250,-2050],[900,420],[["t4",5,.7,1.1],["t2",6,.6,.9],["t5",4,.6,.85],["t6",22,.8,1.2]],.75);varos(C,[1500,600],[500,1300],[["t6",16,.6,.9]],.8);}},
  shanghai:{modellek:k=>[...L(k,"szarny","lotusz"),...T("t2","t3","t5","t6")],epit:async C=>{
    const q=[5194-138,5194+138].map(s=>{const m=C.sampleAt(s);return{x:m.pos.x,z:m.pos.z,y:m.pos.y-.4,rot:Math.atan2(-m.side.z,m.side.x),s:.86};});C.G.add(C.modelMesh("w_szarny",q,{kozel:C.low?0:2,tav:420}));
    const l=[];for(const[x,z,f,n]of[[662,410,0,12],[-202,434,0,6]]){let j=0,b=1e9;for(let s=0;s<C.trackLen;s+=12){const m=C.sampleAt(s),d=Math.hypot(m.pos.x-x,m.pos.z-z);if(d<b){b=d;j=s;}}const m=C.sampleAt(j),t=[m.tan.x,m.tan.z];for(let i=0;i<n;i++){const e=(i-(n-1)/2)*24,u=x+t[0]*e,v=z+t[1]*e;if(C.tav(u,v)[0]<27)continue;l.push({x:u,z:v,y:C.talaj(u,v)+2,rot:i*.7,s:1});}}
    C.G.add(C.modelMesh("w_lotusz",l,{kozel:C.low?0:8,tav:200}));varos(C,[2500,1500],[900,900],[["t5",7,.5,.9],["t2",8,.5,.85],["t6",26,.9,1.4],["t3",12,.7,1]],.7);varos(C,[-2100,-900],[420,900],[["t6",18,.8,1.3],["t3",8,.6,.9]],.7);}},
  melbourne:{modellek:k=>[...T("t1","t2","t3","t4","t5"),"r_vitorlas_lod1",...(k?[]:["r_vitorlas"])],epit:async C=>{
    tesz0(C,"w_villa_t1",[[-470,-2380,1.1]]);varos(C,[-490,-2420],[620,240],[["t2",7,.6,.95],["t5",6,.55,.95],["t3",9,.8,1.2]]);varos(C,[-590,-2980],[860,380],[["t1",4,.6,.85],["t2",16,.6,1.1],["t5",8,.6,1],["t4",12,.6,1],["t3",10,.9,1.3]]);
    hajok(C,"r_vitorlas",12,33,[100,0],[600,900],30,[.55,.75]);}},
  montreal:{modellek:k=>["w_gomb_racs",...L(k,"bordas"),"w_acelhid",...T("t1","t2","t4","t5","t3"),"r_vitorlas_lod1",...(k?[]:["r_vitorlas"])],epit:async C=>{
    sor(C,"w_gomb_racs",[{x:-391,z:-1079,y:alja(C,-391,-1079)-.5,rot:0,s:1}],{shadow:true});C.zonak.push({x:-391,z:-1079,r:46},{x:42,z:-76,r:56},{x:-205,z:-820,r:42},{x:-262,z:-905,r:48},{x:-318,z:-990,r:48});tesz(C,"bordas",42,-76,-42*FOK,1.2,{sull:1});
    sor(C,"w_acelhid",[{x:-1190,z:-1925,y:vizSzint(-1100,-1700)+47,rot:-4*FOK,s:1}]);varos(C,[-3250,300],[420,950],[["t2",12,.55,.85],["t5",4,.5,.75],["t1",3,.5,.7],["t4",10,.6,.95],["t3",14,.7,1.1]]);
    hajok(C,"r_vitorlas",14,35,[-500,300],[420,1500],45,[.7,1]);}},
  bahrain:{modellek:k=>L(k,"sakhir"),epit:async C=>tesz(C,"sakhir",-257,-359,nezzen(-1,.3),.86,{r:26,sull:.4,tav:320})},
  qatar:{modellek:k=>["w_aranytal","w_felhold",...T("t1","t2","t5")],epit:async C=>{
    sor(C,"w_aranytal",[{x:922,z:1189,y:C.talaj(922,1189)-1,rot:.4,s:.8}]);sor(C,"w_felhold",[{x:1500,z:1620,y:alja(C,1500,1620)-1,rot:nezzen(-1500,-1620),s:1}]);varos(C,[1500,2700],[1000,330],[["t1",4,.5,.75],["t2",7,.5,.85],["t5",8,.5,.85]],.75);}},
  barcelona:{modellek:k=>["w_furesz"],epit:async C=>{sor(C,"w_furesz",[{x:-2850,z:-420,y:alja(C,-2850,-420)-30,rot:nezzen(1,.1),s:2}]);
    C.G.children[C.G.children.length-1].traverse(o=>{if(o.isMesh)o.material.fog=false;});}} /* a háttér dombjai sem kapnak párát */,
  interlagos:{modellek:k=>[...L(k,"adotorony","kehely"),...T("t2","t3","t4","t6")],epit:async C=>{
    const l=[[560,-640],[-700,-560],[880,560]].map(([x,z],i)=>({x,z,y:C.talaj(x,z)-.5,rot:i*1.3,s:1}));C.G.add(C.modelMesh("w_adotorony",l,{shadow:false,kozel:C.low?0:1,tav:300}));tesz(C,"kehely",430,-90,1.2,1,{r:10,sull:.3,tav:200});
    varos(C,[-300,-1750],[1350,480],[["t2",9,.5,.8],["t4",10,.6,1],["t3",30,.8,1.3],["t6",24,.9,1.4]],.8);varos(C,[1350,850],[330,850],[["t6",16,.9,1.3],["t3",10,.7,1]],.8);varos(C,[-1300,450],[300,900],[["t6",14,.9,1.3],["t3",9,.7,1]],.8);}}
};
function tesz0(C,n,l){sor(C,n,l.map(([x,z,s])=>({x,z,y:alja(C,x,z)-2,rot:.4,s})));}
