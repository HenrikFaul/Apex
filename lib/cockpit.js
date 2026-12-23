/* Belső nézet: teljes, saját készítésű pilótafülke két változatban (formaautó, zárt autó).
   Az origó a pilóta szeme, előre a -z irány. Anyagonként egyetlen összevont háló készül. */
import * as THREE from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";

const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const rng=s=>()=>((s=(s*16807)%2147483647)-1)/2147483646;
function canvas(w,h,draw,repeat){
  const c=document.createElement("canvas");c.width=w;c.height=h;draw(c.getContext("2d"),w,h);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
  if(repeat)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;}

function textures(accent,sotet){
  const hex="#"+new THREE.Color(accent).getHexString();
  const carbon=canvas(128,128,(x,w)=>{const n=8,s=w/n; // 2x2 sávolykötés
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){const o=((i+j)%4)<2,g=o?x.createLinearGradient(i*s,0,(i+1)*s,0):x.createLinearGradient(0,j*s,0,(j+1)*s);
      g.addColorStop(0,o?"#17191c":"#0b0c0e");g.addColorStop(.5,o?"#3b3f45":"#1a1c1f");g.addColorStop(1,o?"#141619":"#090a0b");x.fillStyle=g;x.fillRect(i*s,j*s,s,s);}},true);
  const suede=canvas(256,256,(x,w,h)=>{const r=rng(77);x.fillStyle="#2b2c2f";x.fillRect(0,0,w,h);
    for(let i=0;i<26000;i++){const v=r();x.fillStyle=v<.5?"rgba(0,0,0,.22)":"rgba(255,255,255,.07)";x.fillRect(r()*w,r()*h,1+r()*2,1);}},true);
  const cloth=canvas(256,256,(x,w,h)=>{const r=rng(99);x.fillStyle="#e2dfd8";x.fillRect(0,0,w,h);
    for(let i=0;i<w;i+=3){x.fillStyle="rgba(0,0,0,.07)";x.fillRect(i,0,1,h);x.fillRect(0,i,w,1);}
    for(let i=0;i<9000;i++){x.fillStyle=r()<.5?"rgba(0,0,0,.09)":"rgba(255,255,255,.2)";x.fillRect(r()*w,r()*h,2,2);}},true);
  const tyre=canvas(1024,256,(x,w,h)=>{const r=rng(5);x.fillStyle="#1b1b1c";x.fillRect(0,0,w,h);
    for(let i=0;i<900;i++){x.fillStyle=`rgba(${r()<.5?"0,0,0":"150,146,140"},${r()*.1})`;x.fillRect(0,r()*h,w,1+r()*2);} // forgástól elmosott csíkok
    for(let i=0;i<5000;i++){x.fillStyle="rgba(170,165,155,.10)";x.fillRect(r()*w,r()*h,8+r()*30,1);}},true);
  // orr-borítás: fehér alap, éles színes ékek, rajtszám
  const paint=canvas(1024,2048,(x,w,h)=>{x.fillStyle=sotet?"#0b0c0f":"#eceae6";x.fillRect(0,0,w,h);
    const poly=(c,...p)=>{x.fillStyle=c;for(const m of[0,1]){x.beginPath();p.forEach(([a,b],i)=>x[i?"lineTo":"moveTo"](m?w-a*w:a*w,b*h));x.closePath();x.fill();}};
    poly(hex,[0,0],[.16,0],[.36,.5],[.2,.42],[0,.2]);poly(hex,[0,.42],[.3,.72],[.22,1],[0,1]);poly(sotet?"#eceae6":"#17191d",[.0,.24],[.23,.5],[.3,.7],[.0,.38]);
    poly(hex,[.44,0],[.5,0],[.5,.34]);
    x.fillStyle=sotet?"#f2f0ec":"#17191d";x.font="italic 900 210px Arial";x.textAlign="center";x.save();x.translate(w*.62,h*.74);x.fillText("27",0,0);x.restore();
    x.save();x.translate(w*.5,h*.90);x.font="italic 900 96px Arial";x.fillText("HENRIS LABS",0,0);x.restore();
    x.strokeStyle="rgba(0,0,0,.3)";x.lineWidth=3;for(const y of[.36,.81]){x.beginPath();x.moveTo(0,y*h);x.lineTo(w,y*h);x.stroke();}
    x.fillStyle="rgba(30,30,32,.75)";for(const y of[.38,.6,.79,.83])for(const a of[.34,.66]){x.beginPath();x.arc(a*w,y*h,7,0,7);x.fill();}
    const r=rng(31);for(let i=0;i<1500;i++){x.fillStyle="rgba(50,45,40,.16)";x.fillRect(r()*w,r()*h,2,2+r()*7);}});
  return{carbon,suede,cloth,tyre,paint,hex};
}

function builder(){ // anyagonként gyűjtött geometriák
  const m=new Map();
  return{add(geo,mat,pos,rot,scl){
      let g=geo.index?geo.toNonIndexed():geo;const M=new THREE.Matrix4().compose(pos||V(0,0,0),new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rot||[0,0,0]))),scl||V(1,1,1));
      g=g.clone().applyMatrix4(M);for(const k of Object.keys(g.attributes))if(!/^(position|normal|uv)$/.test(k))g.deleteAttribute(k);
      if(!m.has(mat))m.set(mat,[]);m.get(mat).push(g);return this;},
    tube(pts,r,mat,seg,rad,sx){const c=new THREE.CatmullRomCurve3(pts.map(p=>V(...p)));const g=new THREE.TubeGeometry(c,seg||40,r,rad||14,false);
      const u=g.attributes.uv,L=c.getLength();for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*L/.045,u.getY(i)*Math.max(2,Math.round(r*6.28/.045)));return this.add(g,mat);},
    bar(a,b,r,mat,r2){const A=V(...a),B=V(...b),d=B.clone().sub(A),g=new THREE.CylinderGeometry(r2??r,r,d.length(),16);
      const q=new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize()),e=new THREE.Euler().setFromQuaternion(q);
      return this.add(g,mat,A.add(B).multiplyScalar(.5),[e.x,e.y,e.z]);},
    into(parent){for(const[mat,gs]of m){const o=new THREE.Mesh(mergeGeometries(gs),mat);o.frustumCulled=false;o.castShadow=false;parent.add(o);}}};
}
/* Keresztmetszetek összekötése: rows=[z,[ [x,y],... ]] */
function loft(rows,uvScale){
  const n=rows[0][1].length,pos=[],uv=[],idx=[];
  rows.forEach(([z,p],j)=>p.forEach(([x,y,dz],i)=>{pos.push(x,y,z+(dz||0));uv.push(i/(n-1)*(uvScale?uvScale[0]:1),j/(rows.length-1)*(uvScale?uvScale[1]:1));
    if(j&&i){const a=(j-1)*n+i-1,b=a+1,c=j*n+i-1,d=c+1;idx.push(a,b,c,b,d,c);}}));
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;}
function roundBox(w,h,d,r){const s=new THREE.Shape(),a=w/2,b=h/2;r=Math.min(r,a*.98,b*.98);
  s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);
  const e=Math.min(r,d)*.28,g=new THREE.ExtrudeGeometry(s,{depth:d-2*e,bevelSize:e,bevelThickness:e,bevelSegments:3,curveSegments:8});g.translate(0,0,-d/2+e);return g;}

export function createCockpit({kind,accent,livery,mirrorTexture}){
  const body=new THREE.Color(livery??accent),hsl=body.getHSL({});if(hsl.s<.35||hsl.l<.12)accent=0xd5281e; // színtelen autónál is legyen élénk díszítés
  const formula=kind==="formula",T=textures(accent,formula&&!!livery),S=(o)=>new THREE.MeshStandardMaterial(o);
  T.carbon.repeat.set(1,1);
  const dim=formula?1:.85; // zárt autóban kevesebb fény éri a belsőt
  const M={
    carbon:new THREE.MeshPhysicalMaterial({map:T.carbon,color:new THREE.Color(1.5*dim,1.5*dim,1.5*dim),roughness:.36,metalness:.1,clearcoat:formula?.9:.35,clearcoatRoughness:.14,envMapIntensity:formula?1:.45}),
    suede:S({map:T.suede,color:formula?new THREE.Color(1.15,1.15,1.18):new THREE.Color(1.5,1.5,1.56),roughness:.95,envMapIntensity:(formula?.4:.62)*dim}),
    glove:S({map:formula?T.cloth:T.suede,color:formula?0xffffff:0x8b8c92,roughness:.95,envMapIntensity:.45*dim}),
    trim:S({color:accent,roughness:.75,envMapIntensity:.4*dim}),
    sarga:S({color:0xffc400,roughness:.8,envMapIntensity:.3}),
    parna:S({map:T.cloth,color:new THREE.Color(accent).multiplyScalar(.62),roughness:.98,envMapIntensity:.25}),
    black:S({color:0x0c0d0f,roughness:.6,envMapIntensity:.5*dim}),
    metal:S({color:formula?0x9a9fa6:0x4a4e54,roughness:.38,metalness:.9,envMapIntensity:dim}),
    paint:new THREE.MeshPhysicalMaterial({map:T.paint,roughness:livery?.5:.34,clearcoat:livery?.35:1,clearcoatRoughness:.06,envMapIntensity:livery?.4:.9,side:THREE.DoubleSide}),
    body:new THREE.MeshPhysicalMaterial({color:body,roughness:livery?.6:.35,clearcoat:livery?.15:1,clearcoatRoughness:.06,specularIntensity:livery?.35:1,envMapIntensity:livery?.35:.9,side:THREE.DoubleSide}),
    tyre:S({map:T.tyre,roughness:.9,envMapIntensity:.5})};
  /* belső szórt fény: borús időben és éjjel se legyen fekete lyuk a fülke */
  const cabin=[M.carbon,M.suede,M.glove,M.trim];cabin.forEach(m=>{m.emissive.copy(m.color);m.emissiveMap=m.map;});
  const rig=new THREE.Group();rig.name="cockpitRig";
  const B=builder();

  /* ---- kormány ---- */
  const steer=new THREE.Group();steer.position.set(0,formula?-.325:-.30,-.50);steer.rotation.x=-.30;rig.add(steer);
  const W=builder();
  const plateW=formula?.235:.225,plateH=formula?.165:.19;
  W.add(roundBox(plateW,plateH,.026,.03),M.carbon,V(0,formula?.005:-.012,0));
  for(const s of[-1,1]){
    W.tube(formula?[[s*.10,.062,0],[s*.145,.075,.004],[s*.17,.035,.012],[s*.168,-.03,.014],[s*.15,-.082,.008],[s*.10,-.075,0]]
                  :[[s*.095,.075,0],[s*.15,.085,.004],[s*.178,.035,.012],[s*.175,-.045,.012],[s*.145,-.105,.006],[s*.095,-.10,0]],.0185,M.suede,36,16);
    W.add(roundBox(.05,.028,.012,.012),M.metal,V(s*.135,.03,-.028),[0,s*.25,0]);} // váltófül
  const pc=canvas(1024,860,(x,w,h)=>{ // előlap: csavarok, skálák, feliratok
    x.fillStyle="#141517";x.fillRect(0,0,w,h);const p=x.createPattern(T.carbon.image,"repeat");x.fillStyle=p;x.globalAlpha=.8;x.fillRect(0,0,w,h);x.globalAlpha=1;
    const g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,"rgba(255,255,255,.10)");g.addColorStop(.5,"rgba(255,255,255,0)");x.fillStyle=g;x.fillRect(0,0,w,h);
    const scr=(a,b)=>{x.fillStyle="#3a3e44";x.beginPath();x.arc(a,b,15,0,7);x.fill();x.fillStyle="#0c0d0f";x.beginPath();for(let i=0;i<6;i++){const t=i*1.047;x.lineTo(a+8*Math.cos(t),b+8*Math.sin(t));}x.fill();};
    for(const a of[60,w-60])for(const b of[60,h-60,h*.52])scr(a,b);
    const dial=(a,b,c,R)=>{for(let i=0;i<=12;i++){const t=2.36+i*.393;x.strokeStyle=c;x.lineWidth=5;x.beginPath();x.moveTo(a+R*Math.cos(t),b+R*Math.sin(t));x.lineTo(a+(R+15)*Math.cos(t),b+(R+15)*Math.sin(t));x.stroke();}};
    (formula?[[180,700,"#f1c62b"],[400,715,"#e8432e"],[624,715,"#3a83e8"],[844,700,"#46c25a"]]:[[250,690,"#e6e6e6"],[774,690,"#e6e6e6"]]).forEach(([a,b,c])=>dial(a,b,c,formula?64:86));});
  const plate=new THREE.Mesh(new THREE.PlaneGeometry(plateW*.93,plateH*.94),S({map:pc,roughness:.5,envMapIntensity:.6*dim}));plate.position.set(0,formula?.005:-.012,.0145);plate.frustumCulled=false;steer.add(plate);
  const btn=(c,x,y,r,sq)=>{const m=S({color:c,roughness:.38,envMapIntensity:.7*dim,emissive:c,emissiveIntensity:.12});
    W.add(sq?roundBox(r*2,r*1.8,.012,.003):new THREE.CylinderGeometry(r,r*1.05,.012,24),m,V(x,y,.021),sq?[0,0,0]:[Math.PI/2,0,0]);
    if(!sq)W.add(new THREE.TorusGeometry(r*1.18,r*.17,8,24),M.black,V(x,y,.017));};
  const knob=(c,x,y,r)=>{const m=S({color:c,roughness:.4,metalness:.4,envMapIntensity:.8*dim});W.add(new THREE.CylinderGeometry(r*.86,r,.016,20),m,V(x,y,.023),[Math.PI/2,0,0]);
    W.add(roundBox(r*.5,r*1.7,.012,.002),m,V(x,y,.034),[0,0,.4]);W.add(new THREE.BoxGeometry(.0018,r*.8,.001),M.metal,V(x-r*.17,y+r*.4,.0405),[0,0,.4]);};
  if(formula){const L=[[0xe8e6e0,.066],[0xd8402c,.036],[0x2b9e4c,.008]],R=[[0xd8402c,.066],[0xf0b429,.036],[0xf0d229,.008]];
    L.forEach(([c,y])=>btn(c,-.096,y,.0085,1));R.forEach(([c,y])=>btn(c,.096,y,.0085,1));
    knob(0xf1c62b,-.0705,-.0525,.0115);knob(0xd8402c,-.0235,-.0555,.0115);knob(0x3a83e8,.0238,-.0555,.0115);knob(0x46c25a,.0705,-.0525,.0115);
  }else{[[0xf0a81e,.055],[0x2f62d8,.018],[0x2b9e4c,-.018]].forEach(([c,y])=>btn(c,-.0885,y,.0085));[[0xd8302c,.055],[0x2f62d8,.018],[0x2b9e4c,-.018]].forEach(([c,y])=>btn(c,.0885,y,.0085));
    knob(0xb5262a,-.055,-.0655,.0165);knob(0x2458b8,.055,-.0655,.0165);}
  /* kijelző és fordulatszám-LED */
  const dc=document.createElement("canvas");dc.width=512;dc.height=400;const dx=dc.getContext("2d"),dt=new THREE.CanvasTexture(dc);dt.colorSpace=THREE.SRGBColorSpace;dt.anisotropy=8;
  const sw=formula?.113:.116,sh=sw*.78,sy=formula?.042:.03;
  W.add(roundBox(sw+.012,sh+.012,.014,.006),M.black,V(0,sy,.012));
  const scr=new THREE.Mesh(new THREE.PlaneGeometry(sw,sh),new THREE.MeshBasicMaterial({map:dt,toneMapped:false}));scr.position.set(0,sy,.0205);scr.frustumCulled=false;steer.add(scr);
  /* kesztyűs kezek és alkarok */
  for(const s of[-1,1]){const hx=s*.17,hy=-.012;
    W.add(new THREE.SphereGeometry(1,24,18),M.glove,V(hx+s*.018,hy-.012,-.004),[.1,s*.35,s*.12],V(.032,.05,.036)); // kézfej
    for(let f=0;f<4;f++){const y=hy+.034-f*.0215; // négy ujj a markolat körül
      W.tube([[hx+s*.032,y-.006,-.012],[hx+s*.024,y,.024],[hx-s*.002,y+.001,.034],[hx-s*.022,y-.001,.022]],.0108-(f===3?.0015:0),M.glove,14,12);
      W.add(new THREE.SphereGeometry(.0112,12,10),M.glove,V(hx-s*.022,y-.001,.022));
      W.add(new THREE.TorusGeometry(.0112,.0013,6,16),M.trim,V(hx+s*.010,y,.0305),[0,Math.PI/2+s*.3,0]);}
    W.tube([[hx+s*.024,hy-.03,.012],[hx+s*.006,hy+.012,.036],[hx-s*.02,hy+.045,.030],[hx-s*.038,hy+.058,.022]],.0135,M.glove,16,12);W.add(new THREE.SphereGeometry(.0138,12,10),M.glove,V(hx-s*.038,hy+.058,.022)); // hüvelykujj
    W.tube([[hx+s*.024,hy-.04,.004],[hx+s*.040,hy-.09,.035],[hx+s*.052,hy-.13,.075]],.036,M.glove,14,20);
    W.tube([[hx+s*.053,hy-.128,.072],[hx+s*.058,hy-.142,.088]],.0425,M.trim,4,20);
    W.tube([[hx+s*.055,hy-.135,.08],[hx+s*.085,hy-.23,.19],[hx+s*.10,hy-.33,.33]],.047,formula?M.trim:M.suede,16,20);
    W.tube([[hx+s*.022,hy+.03,.027],[hx+s*.040,hy-.03,.034],[hx+s*.045,hy-.09,.066]],.0022,M.trim,14,6);} // varrás
  W.into(steer);

  const mirrors=[];
  const mirror=(w,h,x,y,z,ry,u0,u1,shell,rx)=>{ // tükörház és élő tükörlap
    const g=new THREE.PlaneGeometry(w,h),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setX(i,u.getX(i)<.5?u1:u0);
    const o=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:mirrorTexture||null,color:mirrorTexture?0xffffff:0x9fb8c8}));
    const G=new THREE.Group();G.position.set(x,y,z);G.rotation.set(rx||0,ry,0);const b=builder();
    b.add(roundBox(w+.022,h+.022,.05,.03),shell,V(0,0,-.028));b.into(G);o.position.z=.0005;o.frustumCulled=false;G.add(o);rig.add(G);mirrors.push(o);};

  const spin=[];let glassMat=null,wiper=null;
  const drops=canvas(1024,512,(x,w,h)=>{const r=rng(4242);x.clearRect(0,0,w,h);
    const drop=(px,py,a)=>{const g=x.createRadialGradient(px,py-a*.3,a*.1,px,py,a);g.addColorStop(0,"rgba(20,28,40,.10)");g.addColorStop(.72,"rgba(15,22,32,.38)");g.addColorStop(1,"rgba(200,220,240,0)");x.fillStyle=g;x.beginPath();x.ellipse(px,py,a*.86,a,0,0,7);x.fill();
      x.fillStyle="rgba(235,244,255,.75)";x.beginPath();x.arc(px-a*.28,py+a*.42,a*.17,0,7);x.fill();x.strokeStyle="rgba(210,228,245,.45)";x.lineWidth=Math.max(.6,a*.12);x.beginPath();x.arc(px,py,a*.78,.3,2.6);x.stroke();};
    const clean=(u,v)=>{const d=Math.hypot((u-.42)*2,(v-1.05)*1.05);return !formula&&d<.86&&d>.12;}; // törölt ív
    for(let i=0;i<(formula?620:2600);i++){const u=r(),v=r(),c=clean(u,v);if(c&&r()>.10)continue;drop(u*w,v*h,c?1+r()*1.6:1.2+Math.pow(r(),3)*7.5);}
    for(let i=0;i<(formula?12:46);i++){let u=r(),v=r()*.6;if(clean(u,v))continue;let px=u*w,py=v*h;for(let k=0;k<22;k++){drop(px,py,2.6-k*.05+r());px+=(r()-.5)*3-1;py+=4;}drop(px,py,5+r()*2);}});
  if(formula){
    const visor=new THREE.Mesh(new THREE.PlaneGeometry(1.5,.62),glassMat=new THREE.MeshBasicMaterial({map:drops,transparent:true,opacity:0,depthWrite:false,depthTest:false}));
    visor.position.set(0,-.02,-.45);visor.renderOrder=20;visor.frustumCulled=false;rig.add(visor);
    /* glória */
    const hp=[[-.42,-.40,.16],[-.385,-.30,-.12],[-.30,-.215,-.40],[-.17,-.172,-.60],[0,-.158,-.68],[.17,-.172,-.60],[.30,-.215,-.40],[.385,-.30,-.12],[.42,-.40,.16]];
    B.tube(hp,.030,M.carbon,96,20);
    B.add(loft([[0,[[-.018,-.17,-.66],[0,-.165,-.672],[.018,-.17,-.66]]],[0,[[-.016,-.28,-.70],[0,-.28,-.725],[.016,-.28,-.70]]],[0,[[-.028,-.43,-.76],[0,-.43,-.80],[.028,-.43,-.76]]]],[1,3]),M.carbon);
    B.add(loft([[0,[[-.028,-.43,-.76],[0,-.43,-.72],[.028,-.43,-.76]]],[0,[[-.016,-.28,-.70],[0,-.28,-.68],[.016,-.28,-.70]]],[0,[[-.018,-.17,-.66],[0,-.17,-.64],[.018,-.17,-.66]]]],[1,3]),M.carbon);
    /* glória: csapatfelirat a homloklapon, piros él a peremén */
    B.tube(hp.map(([x,y,z])=>[x*1.0,y+.0285,z+.012]),.0022,M.trim,96,6);
    {const t=canvas(1024,96,(x,w,h)=>{x.clearRect(0,0,w,h);x.fillStyle="#f2f4f6";x.textAlign="center";x.font="italic 900 78px Arial";for(const a of[.2,.8])x.fillText("HENRIS LABS",w*a,74,w*.34);}),
      n=33,cp=new THREE.CatmullRomCurve3(hp.map(p=>V(...p))),row=a=>Array.from({length:n},(_,i)=>{const q=.27+.46*i/(n-1),p=cp.getPoint(q),e=cp.getTangent(q),l=Math.hypot(e.x,e.z)||1,c=.0325*Math.cos(a);return[p.x-e.z/l*c,p.y+.0325*Math.sin(a),p.z+e.x/l*c];}),
      g=loft([0,.2,.4,.6,.8,1].map(k=>[0,row(-.05+.95*k)])),o=new THREE.Mesh(g,S({map:t,transparent:true,depthWrite:false,roughness:.6,envMapIntensity:.3,side:THREE.DoubleSide,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.18}));o.frustumCulled=false;o.renderOrder=2;rig.add(o);}
    /* alacsony szélterelő a fülke előtt, sebességmérő cső az orron */
    {const xs=Array.from({length:17},(_,i)=>-1+i/8),g=loft([[0,xs.map(k=>[k*.30,-.402-.05*k*k,-.66+.16*k*k])],[0,xs.map(k=>[k*.285,-.352-.05*k*k,-.625+.17*k*k])]]),
      o=new THREE.Mesh(g,new THREE.MeshPhysicalMaterial({color:0x9fb4c4,transparent:true,opacity:.22,roughness:.05,depthWrite:false,side:THREE.DoubleSide,envMapIntensity:1.2}));o.frustumCulled=false;o.renderOrder=3;rig.add(o);
      B.tube(xs.map(k=>[k*.285,-.352-.05*k*k,-.625+.17*k*k]),.0032,M.trim,40,6);}
    for(const s of[-1,1])for(let i=0;i<34;i++){const z=-.55+i*.024;B.add(new THREE.BoxGeometry(.0016,.0016,.012),M.trim,V(s*(.322+.05*Math.pow((z+.6)/.9,1)),-.398-.03*Math.max(0,-z-.3),z));} // varrás a fülkeperemen
    /* orr: ívelt keresztmetszetek */
    const sec=(z,w,top,drop)=>[z,[-1,-.86,-.62,-.34,0,.34,.62,.86,1].map(k=>[k*w,top-drop*Math.pow(Math.abs(k),2.6)])];
    B.add(loft([sec(-.60,.36,-.375,.22),sec(-.85,.345,-.385,.22),sec(-1.15,.31,-.41,.22),sec(-1.6,.255,-.455,.2),sec(-2.1,.195,-.52,.2),sec(-2.55,.14,-.60,.2)].reverse()),M.paint);
    B.bar([0,-.45,-1.15],[0,-.28,-1.15],.0022,M.black);
    /* fülkeperem és belső fal */
    for(const s of[-1,1]){
      B.tube([[s*.335,-.55,-.62],[s*.325,-.47,-.58],[s*.335,-.425,-.35],[s*.36,-.41,0],[s*.38,-.41,.3]],.024,M.suede,30,14);
      B.add(loft([[-.62,[[s*.33,-.42],[s*.31,-.6],[s*.22,-.85]]],[-.3,[[s*.345,-.42],[s*.33,-.6],[s*.25,-.9]]],[.2,[[s*.37,-.42],[s*.35,-.6],[s*.28,-.9]]]],[5,8]),Object.assign(M.carbon,{side:THREE.DoubleSide}));
      B.add(loft([[-.9,[[s*.30,-.50],[s*.42,-.58],[s*.55,-.78]]],[-.45,[[s*.345,-.435],[s*.50,-.50],[s*.68,-.70]]],[.3,[[s*.38,-.42],[s*.60,-.47],[s*.80,-.66]]]].map(([z,p])=>[z,p])),M.body);
      /* első kerék + felfüggesztés */
      const w=new THREE.Group();w.position.set(s*.90,-.715,-1.62);
      const prof=[[.0,-.16],[.20,-.165],[.30,-.17],[.345,-.155],[.362,-.115],[.366,0],[.362,.115],[.345,.155],[.30,.17],[.20,.165],[0,.16]].map(([r,y])=>new THREE.Vector2(r,y));
      const tg=new THREE.LatheGeometry(prof,64);tg.rotateZ(Math.PI/2);{const u=tg.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*2,u.getY(i));}
      const ty=new THREE.Mesh(tg,M.tyre);ty.frustumCulled=false;w.add(ty);
      const rb=builder();rb.add(new THREE.CylinderGeometry(.215,.215,.345,40,1,true),M.black,V(0,0,0),[0,0,Math.PI/2]);rb.add(new THREE.CylinderGeometry(.21,.21,.012,40),M.carbon,V(-s*.172,0,0),[0,0,Math.PI/2]);
      rb.add(new THREE.TorusGeometry(.222,.006,8,48),M.trim,V(-s*.173,0,0),[0,Math.PI/2,0]);rb.add(new THREE.TorusGeometry(.335,.0045,6,64),M.sarga,V(-s*.158,0,0),[0,Math.PI/2,0]);rb.into(w);rig.add(w);spin.push(ty);w.userData.side=s;spin[spin.length-1].userData.hub=w;
      for(const[a,b,r]of[[[s*.24,-.52,-1.35],[s*.74,-.56,-1.56],.013],[[s*.19,-.53,-1.85],[s*.74,-.56,-1.66],.013],[[s*.26,-.70,-1.32],[s*.74,-.86,-1.56],.013],[[s*.2,-.72,-1.9],[s*.74,-.86,-1.68],.013],[[s*.24,-.56,-1.6],[s*.74,-.84,-1.62],.011]])B.bar(a,b,r,M.carbon);
      B.add(roundBox(.06,.34,.24,.03),M.black,V(s*.72,-.71,-1.62));
      /* tükör */
      mirror(.165,.062,s*.585,-.262,-.76,-s*.20,s<0?0:.62,s<0?.38:1,M.carbon,.10);
      B.tube([[s*.60,-.285,-.79],[s*.585,-.36,-.80],[s*.50,-.50,-.80]],.0095,M.carbon,12,10);}
  }else{
    /* műszerfal: ívelt felület */
    const xs=[-1.0,-.85,-.6,-.34,-.2,0,.2,.34,.6,.85,1.0];
    const hump=x=>.055*Math.exp(-Math.pow(x/.2,4));
    const row=(z,y,hk)=>[z,xs.map(x=>[x*.8,y+hump(x*.8)*hk-.03*x*x,Math.abs(x)*Math.abs(x)*.12])];
    B.add(loft([row(-1.32,-.345,.0),row(-1.15,-.325,.1),row(-.95,-.315,.5),row(-.80,-.315,1),row(-.74,-.33,1),row(-.725,-.37,.7),row(-.74,-.50,.0),row(-.70,-.62,0),row(-.60,-.85,0)],[9,8]),Object.assign(M.suede,{side:THREE.DoubleSide}));
    /* a felület képlete: ezen ülnek a varrások, betétek, kapcsolók */
    const fel=(x,k=0)=>[x,-.315+hump(x)-.03*(x/.8)**2+k,(x/.8)**2*.12],sor=(z,k,n=36,w=.74)=>Array.from({length:n+1},(_,i)=>{const[x,y,d]=fel(-w+i*2*w/n,k);return[x,y,z+d];});
    B.tube(sor(-.797,.0015),.0017,M.trim,90,6);
    for(let i=0;i<92;i++){const x=-.73+i*1.46/91,[,y,d]=fel(x,.0012);B.add(new THREE.BoxGeometry(.0085,.0016,.0018),M.trim,V(x,y,-.812+d));} // dupla varrás
    const cs=[-.2,-.15,-.1,-.05,0,.05,.1,.15,.2].map(x=>x);
    B.add(loft([-.80,-.86,-.93,-1.0].map((z,k)=>[z,cs.map(x=>[x,-.315+hump(x)*[1,.86,.6,.42][k]+.0045-.03*(x/.8)**2,(x/.8)**2*.12])]),[7,4]),M.carbon); // műszerbúra
    /* szénszálas betét végig a műszerfal homlokán, két fényes éllel */
    const bx=Array.from({length:25},(_,i)=>-.74+i*1.48/24),szel=(y,z)=>bx.map(x=>[x,y-.03*(x/.8)**2,z+(x/.8)**2*.12]);
    B.add(loft([[0,szel(-.485,-.7265)],[0,szel(-.352,-.7175)]],[30,2.8]),M.carbon);
    B.tube(szel(-.351,-.7165),.0022,M.trim,90,6);B.tube(szel(-.486,-.7255),.0022,M.trim,90,6);
    /* kapcsolósor jobbra, indítópult balra */
    const lap=(x,y,w,h,draw)=>{const t=canvas(1024,Math.round(1024*h/w),draw),m=S({map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:.35,roughness:.5,envMapIntensity:.4}),o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m),q=x/.8,ry=-Math.atan(2*.12*q/.8);
      const g=new THREE.Group();g.position.set(x,y,-.700+q*q*.12);g.rotation.y=ry;o.position.z=.0105;o.frustumCulled=false;g.add(o);const b=builder();b.add(roundBox(w+.012,h+.012,.018,.012),M.black);g.userData.b=b;rig.add(g);return g;};
    const alap=(x,w,h)=>{x.fillStyle="#0d0f12";x.fillRect(0,0,w,h);x.fillStyle=x.createPattern(T.carbon.image,"repeat");x.globalAlpha=.55;x.fillRect(0,0,w,h);x.globalAlpha=1;};
    {const nev=["GYÚJTÁS","SZIV.","FÉNY","ESŐ","RÁDIÓ"],g=lap(.585,-.432,.205,.088,(x,w,h)=>{alap(x,w,h);x.textAlign="center";nev.forEach((n,i)=>{const a=w*(i+.5)/5;x.fillStyle="#eef2f6";x.font="800 38px Arial";x.fillText(n,a,h-34);x.fillStyle=["#ff4a32","#ffb52e","#4fd6ff","#4fd6ff","#58e07a"][i];x.shadowColor=x.fillStyle;x.shadowBlur=22;x.beginPath();x.arc(a,46,15,0,7);x.fill();x.shadowBlur=0;x.strokeStyle="#5a626c";x.lineWidth=4;x.strokeRect(a-86,88,172,h-170);});}),b=g.userData.b;
      for(let i=0;i<5;i++){const a=-.1025+.041*(i+.5);b.add(new THREE.CylinderGeometry(.0075,.0085,.007,18),M.metal,V(a,.0,.013),[Math.PI/2,0,0]);b.bar([a,0,.014],[a,i%2?-.013:.013,.034],.0026,M.metal,.0042);}b.into(g);}
    {const g=lap(-.60,-.432,.175,.088,(x,w,h)=>{alap(x,w,h);x.textAlign="center";x.fillStyle="#f4f6f8";x.font="italic 900 92px Arial";x.fillText("HENRIS LABS",w/2,120);x.fillStyle=T.hex;x.fillRect(90,150,w-180,12);
        x.fillStyle="#e8ecf0";x.font="800 44px Arial";x.fillText("INDÍTÁS",w*.24,h-26);x.fillText("ÁRAMTALANÍTÁS",w*.70,h-26);}),b=g.userData.b,piros=S({color:0xd0201a,emissive:0xd0201a,emissiveIntensity:.35,roughness:.35});
      b.add(new THREE.CylinderGeometry(.0135,.0145,.012,28),piros,V(-.0455,-.012,.016),[Math.PI/2,0,0]);b.add(new THREE.TorusGeometry(.0165,.0024,10,32),M.metal,V(-.0455,-.012,.013));
      b.add(new THREE.CylinderGeometry(.013,.013,.010,24),M.black,V(.035,-.012,.015),[Math.PI/2,0,0]);b.add(roundBox(.036,.009,.012,.004),piros,V(.035,-.012,.026),[0,0,.5]);b.into(g);}
    /* napellenző csík a szélvédő tetején */
    {const t=canvas(2048,128,(x,w,h)=>{x.fillStyle="#0a0b0d";x.fillRect(0,0,w,h);x.fillStyle=T.hex;x.beginPath();x.moveTo(0,0);x.lineTo(330,0);x.lineTo(250,h);x.lineTo(0,h);x.moveTo(w,0);x.lineTo(w-330,0);x.lineTo(w-250,h);x.lineTo(w,h);x.fill();x.fillStyle="#f2f4f6";x.textAlign="center";x.font="italic 900 96px Arial";x.fillText("HENRIS LABS",w*.40,99);}),
      cx=[-.64,-.48,-.32,-.16,0,.16,.32,.48,.64],g=loft([[0,cx.map(x=>[x,.285-.06*x*x,-.72+.25*x*x])],[0,cx.map(x=>[x*1.03,.232-.06*x*x,-.77+.25*x*x])]]),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setY(i,1-u.getY(i));
      const o=new THREE.Mesh(g,S({map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:.22,roughness:.7,side:THREE.DoubleSide,envMapIntensity:.3}));o.frustumCulled=false;rig.add(o);}
    B.add(loft([[0,[[-.17,-.325,-.735],[0,-.285,-.735],[.17,-.325,-.735]]],[0,[[-.15,-.42,-.70],[0,-.42,-.70],[.15,-.42,-.70]]]]),M.black);
    /* szellőzők */
    for(const[x,y]of[[.37,-.415],[-.41,-.415]]){B.add(new THREE.TorusGeometry(.052,.0075,12,40),M.metal,V(x,y,-.690));B.add(new THREE.CylinderGeometry(.05,.05,.02,32),M.black,V(x,y,-.712),[Math.PI/2,0,0]);
      for(let i=0;i<7;i++)B.add(new THREE.BoxGeometry(.044,.0035,.016),M.black,V(x+Math.cos(i*.898)*.026,y+Math.sin(i*.898)*.026,-.694),[.5,0,i*.898]);B.add(new THREE.SphereGeometry(.0095,14,10),M.metal,V(x,y,-.688));}
    /* oszlopok, tetőkeret, bukócső */
    for(const s of[-1,1]){
      B.add(loft([[0,[[s*.80,-.36,-1.18],[s*.86,-.35,-1.08],[s*.90,-.36,-.98]]],[0,[[s*.73,.02,-.93],[s*.785,.03,-.85],[s*.82,.02,-.76]]],[0,[[s*.64,.30,-.62],[s*.70,.32,-.55],[s*.74,.31,-.46]]]],[2,6]),M.suede);
      B.tube([[s*.72,-.75,-.72],[s*.70,-.36,-.86],[s*.655,-.02,-.72],[s*.58,.25,-.46],[s*.56,.30,.1]],.021,M.metal,50,18);
      B.tube([[s*.703,-.40,-.852],[s*.690,-.27,-.832],[s*.672,-.14,-.785]],.031,M.parna,14,18); // bukócső párnázása
      B.bar([s*.70,-.42,-.86],[s*.72,-.78,.1],.018,M.metal);
      B.add(loft([[-1.05,[[s*.86,-.40],[s*.80,-.52],[s*.78,-.95]]],[-.3,[[s*.86,-.38],[s*.79,-.50],[s*.77,-.95]]],[.5,[[s*.86,-.36],[s*.79,-.50],[s*.77,-.95]]]],[6,10]),M.carbon);
      B.tube([[s*.86,-.385,-1.05],[s*.855,-.37,-.3],[s*.855,-.35,.5]],.022,M.suede,20,12);
      mirror(.17,.10,s*.93,-.275,-1.0,-s*.42,s<0?0:.55,s<0?.45:1,M.body,.06);
      B.bar([s*.92,-.33,-1.03],[s*.86,-.37,-.98],.014,M.carbon);}
    B.add(loft([[0,[[-.66,.275,-.66],[-.3,.30,-.74],[0,.305,-.76],[.3,.30,-.74],[.66,.275,-.66]]],[0,[[-.68,.31,-.55],[-.3,.335,-.58],[0,.34,-.59],[.3,.335,-.58],[.68,.31,-.55]]],[0,[[-.7,.36,.2],[-.3,.40,.2],[0,.40,.2],[.3,.40,.2],[.7,.36,.2]]]],[8,6]),M.suede);
    B.tube([[-.62,.262,-.60],[-.3,.285,-.66],[0,.29,-.67],[.3,.285,-.66],[.62,.262,-.60]],.02,M.metal,40,16);
    mirror(.30,.078,.30,.175,-.70,-.22,0,1,M.black,.12);B.bar([.30,.22,-.72],[.28,.31,-.70],.008,M.black);
    /* motorháztető pereme */
    B.add(loft([[-2.35,[[-.80,-.66],[-.55,-.555],[0,-.56],[.55,-.555],[.80,-.66]]],[-1.75,[[-.86,-.56],[-.6,-.455],[0,-.485],[.6,-.455],[.86,-.56]]],[-1.32,[[-.88,-.48],[-.6,-.40],[0,-.42],[.6,-.40],[.88,-.48]]]]),M.body);
    /* szélvédő: vízcseppek; ablaktörlő */
    glassMat=new THREE.MeshBasicMaterial({map:drops,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide});
    const gl=new THREE.Mesh(loft([[0,[[-.80,-.36,-1.17],[-.4,-.345,-1.30],[0,-.34,-1.33],[.4,-.345,-1.30],[.80,-.36,-1.17]]],[0,[[-.64,.29,-.62],[-.3,.30,-.72],[0,.305,-.74],[.3,.30,-.72],[.64,.29,-.62]]]]),glassMat);gl.renderOrder=20;gl.frustumCulled=false;rig.add(gl);
    wiper=new THREE.Group();wiper.position.set(.42,-.375,-1.26);wiper.rotation.x=.72;const wb=builder();wb.bar([0,0,0],[0,.52,0],.007,M.black,.004);wb.bar([.012,.14,.006],[.012,.60,.006],.005,M.black);wb.into(wiper);rig.add(wiper);
  }
  B.into(rig);
  rig.traverse(o=>{if(o.isMesh&&!o.renderOrder)o.renderOrder=0;});

  let last=-1,key="";
  return{rig,mirrors,
    setMirror(t){mirrors.forEach(m=>{m.material.map=t;m.material.color.set(0xffffff);m.material.needsUpdate=true;});},
    update({now,dt,steerAngle,rpm,gear,kmh,position,rain,night}){
      steer.rotation.z=-steerAngle*1.5;
      for(const t of spin){t.rotation.x-=Math.min(kmh/3.6/.366*dt,1.1);t.userData.hub.rotation.y=-steerAngle*.28;}
      const amb=night?(formula?.14:.50):rain?(formula?.22:.62):(formula?0:.10);for(const m of cabin)m.emissiveIntensity=amb*(m===M.trim?1.4:1);
      if(glassMat){const k=rain?(formula?.55:.9):0;glassMat.opacity+=(k-glassMat.opacity)*Math.min(1,dt*3);glassMat.color.setScalar(night?.55:.9);
        if(wiper)wiper.rotation.z=rain?1.25-1.15*(.5-.5*Math.cos(Math.min(1,(now/1000*.62)%1.5)*6.283)):1.42;}
      if(now-last<66)return;last=now;
      const fr=Math.max(0,Math.min(1,rpm)),n=Math.round(fr*12),k=Math.round(fr*40)+"|"+gear+"|"+Math.round(kmh)+"|"+position;if(k===key)return;key=k;
      const x=dx,w=512;x.fillStyle="#0b0e13";x.fillRect(0,0,w,400);
      x.fillStyle="#141a22";x.fillRect(14,64,118,150);x.fillRect(380,64,118,150);x.fillRect(14,352,484,34);const gr=x.createLinearGradient(14,0,498,0);gr.addColorStop(0,"#2fd66a");gr.addColorStop(.62,"#ffd23a");gr.addColorStop(1,"#ff3a2a");x.fillStyle=gr;x.fillRect(14,352,484*fr,34);
      x.textAlign="center";x.fillStyle="#7f8b98";x.font="700 26px Arial";x.fillText("HELY",73,96);x.fillText("RPM",439,96);x.fillStyle="#fff";x.font="italic 800 40px Arial";x.fillText(((3+fr*(formula?9:5.6)).toFixed(1)),439,158);x.font="700 24px Arial";x.fillStyle="#7f8b98";x.fillText("x1000",439,196);
      for(let i=0;i<12;i++){const c=i<4?"#35e06a":i<8?"#ffd23a":"#ff4a3a",on=i<n;x.fillStyle=on?c:"#22262c";x.shadowColor=c;x.shadowBlur=on?16:0;x.beginPath();x.arc(46+i*38.2,34,on?12:9,0,7);x.fill();}x.shadowBlur=0;
      x.textAlign="center";x.fillStyle="#fff";x.font="900 190px Arial";x.fillText(gear===-1?"R":String(gear||1),w/2,236);
      x.font="italic 800 78px Arial";x.fillText(String(Math.round(Math.abs(kmh))),w/2-34,322);x.font="italic 600 32px Arial";x.fillStyle="#aeb8c4";x.textAlign="left";x.fillText("km/h",w/2+48,322);
      x.fillStyle="#ff5a2a";x.font="800 40px Arial";x.textAlign="center";x.font="800 54px Arial";x.fillText("P"+(position||"-"),73,168);dt_();
    },
    dispose(){rig.traverse(o=>{if(o.geometry)o.geometry.dispose();for(const m of[].concat(o.material||[])){if(m.map&&m.map!==mirrorTexture)m.map.dispose();m.dispose();}});}};
  function dt_(){dt.needsUpdate=true;}
}
