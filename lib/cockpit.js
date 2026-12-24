/* Belső nézet: teljes, saját készítésű pilótafülke két változatban (formaautó, zárt autó).
   Az origó a pilóta szeme, előre a -z irány, minden méret méter. Anyagonként egyetlen összevont háló készül.
   Anyagok: anyag.js, kormány és kijelzők: kormany.js, kezek: kez.js. */
import * as THREE from "three";
import {V,rng,canvas,texturak,anyagok,fulke,builder,cso,felulet,simit,doboz,lemez,FU} from "./anyag.js";
import {kormany,ledRajz,kijelzoFormula,kijelzoGT} from "./kormany.js";
import {kezek} from "./kez.js";

const sor=(n,a,b,f)=>Array.from({length:n+1},(_,i)=>f(a+(b-a)*i/n));

export function createCockpit({kind,accent,livery,mirrorTexture,kicsi,sajat}){
  const body=new THREE.Color(livery??accent),hsl=body.getHSL({});if(!sajat&&(hsl.s<.35||hsl.l<.12))accent=0xd5281e; // színtelen autónál is legyen élénk díszítés; a saját festés második színe marad
  const formula=kind==="formula",hex="#"+new THREE.Color(accent).getHexString(),sotet=!!livery&&hsl.l<.3;
  const M=anyagok({accent,body,livery,zart:!formula,kicsi}),TX=texturak(kicsi),dim=formula?1:.85;
  const S=(p,o)=>fulke(new THREE.MeshStandardMaterial(p),o),P=(p,o)=>fulke(new THREE.MeshPhysicalMaterial(p),o),D=THREE.DoubleSide;
  const rig=new THREE.Group();rig.name="cockpitRig";
  const B=builder(),ho=(geo,mat,szulo=rig)=>{const o=new THREE.Mesh(geo,mat);o.frustumCulled=false;szulo.add(o);return o;};

  const K=kormany({M,formula,kicsi,accent}),steer=K.steer;
  steer.position.set(0,formula?-.300:-.272,-.50);steer.rotation.order="XYZ";steer.rotation.x=-.30;rig.add(steer);
  kezek(steer,{accent,kicsi,zart:!formula});
  let kep=K.kijelzok[1];

  const mirrors=[];
  const mirror=(w,h,x,y,z,ry,u0,u1,shell,rx)=>{ // tükörház és élő tükörlap
    const lapG=new THREE.ShapeGeometry(kerek(w,h,Math.min(w,h)*.3),8),p=lapG.attributes.position,u=lapG.attributes.uv;for(let i=0;i<u.count;i++){const q=p.getX(i)/w+.5;u.setXY(i,u1+(u0-u1)*q,p.getY(i)/h+.5);}
    const o=new THREE.Mesh(lapG,new THREE.MeshBasicMaterial({map:mirrorTexture||null,color:mirrorTexture?0xffffff:0x1c232b}));
    const G=new THREE.Group();G.position.set(x,y,z);G.rotation.set(rx||0,ry,0);const b=builder();
    b.add(doboz(w+.020,h+.020,.040,.03),shell,V(0,0,-.0235));b.add(doboz(w+.006,h+.006,.004,.026),M.fekete,V(0,0,-.003));b.into(G);o.position.z=.0008;o.frustumCulled=false;G.add(o);rig.add(G);mirrors.push(o);return G;};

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
    /* glória: lapított karboncső, piros éllel és felirattal */
    const hp=[[-.44,-.42,.18],[-.40,-.305,-.12],[-.315,-.215,-.40],[-.18,-.166,-.60],[0,-.150,-.68],[.18,-.166,-.60],[.315,-.215,-.40],[.40,-.305,-.12],[.44,-.42,.18]];
    B.add(cso(hp.map((p,i)=>[...p,[.036,.034,.031,.029,.0285,.029,.031,.034,.036][i]]),kicsi?64:128,kicsi?16:28,1),M.karbonM);
    B.tube(hp.map(([x,y,z])=>[x,y+.0285,z+.010]),.0016,M.trim,110,6);
    B.add(cso([[0,-.168,-.672,.020],[0,-.20,-.682,.0125],[0,-.29,-.708,.0110],[0,-.37,-.745,.0135],[0,-.43,-.785,.024]],24,20,1.9),M.karbonM);
    for(const s of[-1,1])for(const t of[.13,.27])B.add(new THREE.CylinderGeometry(.0045,.0045,.004,14),M.fem,V(s*(.30-t*.16),-.176-.05*(1-t*2),-.415-t*.35),[.5,0,s*.4]);
    {const t=canvas(2048,128,(x,w,h)=>{x.clearRect(0,0,w,h);x.fillStyle="#ff0000";x.textAlign="center";x.font="italic 900 62px Arial";for(const a of[.17,.83])x.fillText("HENRISLABS",w*a,88);}),
      n=41,cp=new THREE.CatmullRomCurve3(hp.map(p=>V(...p))),row=a=>Array.from({length:n},(_,i)=>{const q=.27+.46*i/(n-1),p=cp.getPoint(q),e=cp.getTangent(q),l=Math.hypot(e.x,e.z)||1,r=.0312,c=r*Math.cos(a);return[p.x-e.z/l*c,p.y+r*Math.sin(a),p.z+e.x/l*c];}),
      o=ho(felulet([0,.2,.4,.6,.8,1].map(k=>row(-.15+.95*k)),true),fulke(new THREE.MeshStandardMaterial({map:t,transparent:true,depthWrite:false,roughness:.6,envMapIntensity:.3,side:D})));o.renderOrder=2;}
    /* alacsony szélterelő csavarokkal, Pitot-cső, kamera, antennák */
    {const xs=sor(20,-1,1,k=>k),f=(k,t)=>[k*(.265+.02*t),-.396-.055*t-.06*k*k,-.625-.045*t+.17*k*k],g=felulet([0,.33,.66,1].map(t=>xs.map(k=>f(k,t))));
      const o=ho(g,P({color:0x9fb4c4,transparent:true,opacity:.20,roughness:.05,depthWrite:false,side:D,envMapIntensity:1.2},{eso:1,ero:.5}));o.renderOrder=3;
      B.tube(xs.map(k=>f(k,0)),.0022,M.karbonM,48,8);for(const k of[-.85,-.45,.45,.85]){const p=f(k,.86);B.add(new THREE.SphereGeometry(.0042,12,8),M.fem,V(p[0],p[1]+.002,p[2]+.004),[0,0,0],V(1,.55,1));}}
    B.bar([0,-.455,-1.28],[0,-.335,-1.28],.0032,M.fem,.0018);B.bar([0,-.337,-1.28],[0,-.335,-1.33],.0018,M.fem);
    for(const s of[-1,1]){B.bar([s*.055,-.44,-1.05],[s*.055,-.385,-1.06],.0016,M.fekete);B.add(doboz(.020,.008,.030,.003),M.fekete,V(s*.055,-.443,-1.05));}
    /* orr: ívelt keresztmetszetek, festett felület */
    const paint=canvas(kicsi?1024:2048,kicsi?1024:2048,(x,w,h)=>{x.fillStyle=sotet?"#0a0b0e":"#eceae6";x.fillRect(0,0,w,h);const e=w/2048;
      const poly=(c,...p)=>{x.fillStyle=c;for(const m of[0,1]){x.beginPath();p.forEach(([a,b],i)=>x[i?"lineTo":"moveTo"](m?w-a*w:a*w,b*h));x.closePath();x.fill();}},vil=sotet?"#eceae6":"#17191d";
      poly(hex,[.10,0],[.30,0],[.40,.42],[.33,.60],[.20,.44]);poly(vil,[.31,0],[.325,0],[.42,.42],[.35,.62],[.335,.60],[.405,.42]);
      poly(hex,[0,.55],[.20,.70],[.27,1],[.10,1],[0,.86]);poly(vil,[0,.53],[.21,.69],[.285,1],[.272,1],[.20,.70],[0,.55]);
      x.fillStyle=vil;x.textAlign="center";x.save();x.translate(w*.5,h*.70);x.scale(1,.62);x.font=`italic 900 ${300*e}px Arial`;x.fillText("27",0,0);x.restore();
      x.save();x.translate(w*.5,h*.865);x.scale(1,.55);x.font=`italic 900 ${150*e}px Arial`;x.fillStyle="#ff0000";x.fillText("HENRISLABS",0,0);x.restore();
      x.lineWidth=4*e;for(const y of[.36,.775,.93]){x.strokeStyle="rgba(0,0,0,.75)";x.beginPath();x.moveTo(0,y*h);x.lineTo(w,y*h);x.stroke();x.strokeStyle="rgba(255,255,255,.12)";x.beginPath();x.moveTo(0,y*h+4*e);x.lineTo(w,y*h+4*e);x.stroke();}
      for(const y of[.345,.375,.76,.79,.915,.945])for(const a of[.12,.22,.32,.42,.58,.68,.78,.88]){x.fillStyle="#7d838b";x.beginPath();x.ellipse(a*w,y*h,8*e,5*e,0,0,7);x.fill();x.fillStyle="#111";x.beginPath();x.ellipse(a*w,y*h,3.5*e,2.2*e,0,0,7);x.fill();}
      const r=rng(31);for(let i=0;i<1300;i++){x.fillStyle=sotet?"rgba(190,185,175,.10)":"rgba(50,45,40,.16)";x.fillRect(r()*w,r()*h,2,2+r()*7);}});
    const sec=(z,w,top,drop)=>sor(24,-1,1,k=>[k*w,top-drop*Math.pow(Math.abs(k),2.7),z]);
    ho(felulet(simitS([sec(-2.75,.10,-.66,.18),sec(-2.35,.165,-.575,.2),sec(-1.95,.215,-.515,.2),sec(-1.5,.268,-.468,.21),sec(-1.1,.312,-.43,.22),sec(-.80,.345,-.418,.22),sec(-.60,.355,-.412,.22)],3),true),P({map:paint,roughness:livery?.34:.30,clearcoat:.9,clearcoatRoughness:.07,envMapIntensity:livery?.6:.9,side:D},{eso:1}));
    /* fülkeperem, belső fal, oldaltest */
    for(const s of[-1,1]){
      const pr=[[s*.335,-.56,-.62,.022],[s*.322,-.475,-.575,.026],[s*.336,-.425,-.36,.027],[s*.365,-.405,0,.030],[s*.39,-.40,.34,.032]];
      B.add(cso(pr,48,20,1.15),M.bor);
      {const c=new THREE.CatmullRomCurve3(pr.map(p=>V(p[0],p[1],p[2])));for(const d of[-1,1])for(let i=0;i<46;i++){const p=c.getPoint(.14+i*.0175),q=c.getPoint(.147+i*.0175);if(i%1===0)B.bar([p.x+d*.012,p.y+.0245,p.z],[q.x+d*.012,q.y+.0245,q.z+.003],.0008,M.trim);}}
      B.add(felulet([[-.62,.33,.31,.22],[-.3,.345,.33,.25],[.2,.37,.35,.28]].map(([z,a,b,c])=>[[s*a,-.43,z],[s*b,-.60,z],[s*c,-.88,z]])),M.karbon);
      for(const z of[-.44,-.30])B.add(new THREE.CylinderGeometry(.006,.006,.006,16),M.fem,V(s*.333,-.52,z),[0,0,Math.PI/2]);
      ho(felulet(simitS([[-.98,.335,.44,.52,-.445,-.52,-.80],[-.60,.350,.50,.63,-.432,-.485,-.74],[-.2,.372,.58,.76,-.420,-.462,-.68],[.35,.405,.66,.86,-.410,-.445,-.63]].map(([z,a,b,c,y0,y1,y2])=>simit([[s*a,y0,z],[s*(a*.45+b*.55),y0*.62+y1*.38,z],[s*b,y1,z],[s*c,y2,z]],4)),4)),M.test);
      /* első kerék: gumi, peremfelirat, féktárcsa-légterelő, karbon sárvédőív */
      const w=new THREE.Group();w.position.set(s*.90,-.715,-1.62);
      const prof=[[.0,-.16],[.20,-.165],[.30,-.172],[.342,-.160],[.359,-.125],[.366,-.06],[.367,0],[.366,.06],[.359,.125],[.342,.160],[.30,.172],[.20,.165],[0,.16]].map(([r,y])=>new THREE.Vector2(r,y));
      const tg=new THREE.LatheGeometry(prof,kicsi?48:88);tg.rotateZ(Math.PI/2);{const u=tg.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*2,u.getY(i));}
      const ty=new THREE.Mesh(tg,M.gumi);ty.frustumCulled=false;w.add(ty);
      const gf=ho(new THREE.RingGeometry(.236,.332,64),S({map:gumiFelirat(hex),transparent:true,depthWrite:false,roughness:.8,envMapIntensity:.3},{ero:1.2}),ty);gf.rotation.y=-s*Math.PI/2;gf.position.x=-s*.1735;gf.renderOrder=1;
      const rb=builder();rb.add(new THREE.CylinderGeometry(.216,.216,.345,48,1,true),M.fekete,V(0,0,0),[0,0,Math.PI/2]);rb.add(new THREE.CylinderGeometry(.205,.212,.02,48),M.karbon,V(-s*.170,0,0),[0,0,Math.PI/2]);
      rb.add(new THREE.TorusGeometry(.220,.0055,10,56),M.femS,V(-s*.174,0,0),[0,Math.PI/2,0]);
      for(let i=0;i<9;i++){const t=i*.698;rb.add(doboz(.010,.10,.024,.004),M.fekete,V(-s*.183,Math.cos(t)*.125,Math.sin(t)*.125),[t,0,0]);}
      rb.add(new THREE.CylinderGeometry(.055,.065,.05,28),M.femS,V(-s*.185,0,0),[0,0,Math.PI/2]);
      const iv=sor(18,.25,1.75,t=>t),av=(t,x,r)=>[x,Math.sin(t)*r,-Math.cos(t)*r+.02];
      rb.add(felulet([[-s*.150,.386],[-s*.120,.394],[-s*.060,.392],[-s*.020,.388]].map(([x,r])=>iv.map(t=>av(t,x,r)))),M.karbon);rb.add(felulet([[-s*.150,.386],[-s*.156,.36],[-s*.158,.30]].map(([x,r])=>iv.map(t=>av(t,x,r-.02*Math.abs(t-1))))),M.karbon);
      rb.tube(iv.map(t=>av(t,-s*.020,.389)),.0016,M.trim,24,6);rb.bar([-s*.18,.03,0],[-s*.157,.31,0],.007,M.karbonM);
      rb.into(w);rig.add(w);spin.push(ty);ty.userData.hub=w;
      for(const[a,b,r]of[[[s*.24,-.53,-1.35],[s*.74,-.56,-1.56],.017],[[s*.19,-.54,-1.88],[s*.74,-.56,-1.66],.017],[[s*.26,-.72,-1.32],[s*.74,-.86,-1.56],.017],[[s*.2,-.74,-1.9],[s*.74,-.86,-1.68],.017],[[s*.24,-.57,-1.6],[s*.74,-.84,-1.62],.013]]){ // áramvonalas lengőkarok
        B.add(cso([[...a,r*.62],[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r*.62],[...b,r*.62]],8,16,2.1),M.karbon);B.add(new THREE.SphereGeometry(r*.9,14,10),M.femS,V(a[0]+(b[0]-a[0])*.94,a[1]+(b[1]-a[1])*.94,a[2]+(b[2]-a[2])*.94));}
      B.add(doboz(.07,.34,.26,.03),M.karbon,V(s*.72,-.71,-1.62));
      /* tükör: áramvonalas karbonház, két tartószárny */
      const G=mirror(.178,.066,s*.590,-.262,-.74,-s*.22,s<0?0:.62,s<0?.38:1,M.karbon,.10),b=builder();
      b.add(felulet([[-.105,.045],[-.105,.049],[-.02,.052],[.06,.05],[.105,.030]].map(([z,y])=>[[-.11,y-.006,-z*.4-.045],[0,y+.002,-z*.4-.05],[.11,y-.006,-z*.4-.045]])),M.karbon);b.add(doboz(.206,.0025,.030,.001),M.trim,V(0,-.044,-.020));b.into(G);
      B.add(cso([[s*.655,-.300,-.765,.009],[s*.67,-.365,-.75,.010],[s*.60,-.455,-.70,.012],[s*.50,-.500,-.66,.014]],20,14,2.4),M.karbon);
      B.add(cso([[s*.530,-.300,-.765,.008],[s*.51,-.38,-.76,.009],[s*.455,-.475,-.74,.011]],16,14,2.4),M.karbon);}
    for(const i of[1,-1])B.add(felulet([sor(12,-i,i,k=>[k*.34,-.40-.09*k*k,-.605]),sor(12,-i,i,k=>[k*.33,-.60-.08*k*k,-.64]),sor(12,-i,i,k=>[k*.30,-.95,-.66])]),M.fekete);
    /* kaszni belseje, ülés és a pilóta lábai: a kormány alatt sem látszik ki a pálya */
    for(const i of[1,-1])B.add(felulet([[.35,-.42],[.35,-.60],[.27,-.76],[0,-.80],[-.27,-.76],[-.35,-.60],[-.35,-.42]].map(([x,y])=>sor(10,0,1,t=>[x*(1-.12*t),y,i>0?.45-1.12*t:-.67+1.12*t]))),M.karbonM);
    for(const s of[1,-1]){B.add(cso([[s*.125,-.640,.42,.095],[s*.140,-.600,.10,.088],[s*.135,-.555,-.22,.076],[s*.120,-.545,-.42,.066],[s*.110,-.585,-.58,.058],[s*.105,-.640,-.66,.052]],40,22),M.velur);
      B.add(cso([[s*.205,-.560,.36,.0035],[s*.212,-.535,.08,.0035],[s*.196,-.505,-.22,.0035],[s*.175,-.500,-.42,.0035]],30,8),M.trim);B.add(cso([[s*.130,-.556,.30,.026],[s*.055,-.560,.12,.026],[s*.020,-.600,-.02,.024]],16,14,.16),M.parna);}
  }else{
    /* műszerfal: lágy, domborzott felület szemellenzővel */
    const hump=x=>.030*Math.exp(-Math.pow(x/.215,6)),y0=x=>-.292-.030*(x/.8)**2+hump(x),zf=x=>.12*(x/.8)**2,xs=sor(48,-.82,.82,x=>x),
      row=(z,dy,hk)=>xs.map(x=>[x,y0(x)+dy-hump(x)*(1-hk),z+zf(x)]);
    B.add(felulet(simitS([row(-1.36,-.020,0),row(-1.18,.004,.1),row(-1.0,.008,.5),row(-.87,.004,.95),row(-.805,-.004,1),row(-.772,-.020,.95),row(-.762,-.042,.8)],3)),M.puha);
    B.add(felulet([row(-.762,-.042,.8),row(-.785,-.056,.5)]),M.fekete);
    /* kettős öltéssor a bőrborítás élén */
    const fel=(x,z,k)=>[x,y0(x)+k,z+zf(x)];
    for(const z of[-.832,-.818])for(let i=0;i<(kicsi?70:132);i++){const n=kicsi?70:132,x=-.76+i*1.52/(n-1);if(Math.abs(x)<.16&&z>-.82)continue;const p=fel(x,z,.0022);B.add(new THREE.BoxGeometry(.0068,.0012,.0014),M.trim,V(...p),[0,-.3*x,-.09*x]);}
    B.tube(sor(60,-.77,.77,x=>[x,y0(x)-.0415-.2*hump(x),-.761+zf(x)]),.0016,M.trim,100,6);
    /* hangszóró-rács és ferde légbeömlő a műszerfal tetején */
    const folt=(cx,cz,rx,rz,f)=>{const g=new THREE.CircleGeometry(1,48),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++){const x=cx+p.getX(i)*rx+p.getY(i)*rz*f,z=cz-p.getY(i)*rz;u.setXY(i,x,z);p.setXYZ(i,x,y0(x)+.0085-.02*Math.max(0,(z+.86))*4,z+zf(x));}g.computeVertexNormals();return g;};
    B.add(folt(.46,-.965,.155,.058,.25),M.racs);
    {const pts=sor(48,0,Math.PI*2,t=>{const x=.46+Math.cos(t)*.155+Math.sin(t)*.058*.25,z=-.965-Math.sin(t)*.058;return[x,y0(x)+.009,z+zf(x)];});B.tube(pts,.0022,M.muanyag,90,8);}
    for(let i=0;i<9;i++){const z=-.905-i*.0135,a=-.545+i*.007;B.add(doboz(.215-.006*i,.010,.0035,.002),i%8?M.fekete:M.muanyag,V(a+.11,y0(a+.11)+.0095,z+zf(a+.11)),[-.75,-.16,.03]);}
    /* műszeregység a kormány mögött */
    {const dc=document.createElement("canvas");dc.width=1280;dc.height=600;const t=new THREE.CanvasTexture(dc);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;kep={c:dc,t,x:dc.getContext("2d")};K.kijelzok.push(kep);
      const G=new THREE.Group();G.position.set(0,-.2475,-.665);G.rotation.x=-.24;const b=builder();
      const c=canvas(1024,512,(x,w,h)=>{x.fillStyle="#0b0c0e";x.fillRect(0,0,w,h);const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,"rgba(255,255,255,.08)");g.addColorStop(.4,"rgba(255,255,255,0)");x.fillStyle=g;x.fillRect(0,0,w,h);});
      b.add(doboz(.300,.150,.050,.020),M.muanyag,V(0,0,-.0265));b.add(doboz(.274,.129,.004,.010),M.fekete,V(0,0,-.0008));
      for(const s of[-1,1])for(const q of[-1,1]){b.add(new THREE.CylinderGeometry(.0040,.0040,.003,18),M.fem,V(s*.1435,q*.066,-.0005),[Math.PI/2,0,0]);b.add(new THREE.CylinderGeometry(.0018,.0018,.0005,6),M.fekete,V(s*.1435,q*.066,.0012),[Math.PI/2,0,0]);}
      for(const s of[-1,1])for(let i=0;i<4;i++)b.add(doboz(.005,.012,.003,.0015),i===3&&s>0?M.trim:M.femS,V(s*.1435,.036-i*.021,.0005));
      b.into(G);ho(new THREE.PlaneGeometry(.262,.1175),new THREE.MeshBasicMaterial({map:t,toneMapped:false}),G).position.z=.0018;c.dispose();rig.add(G);
      /* bőrözött szemellenző */
      B.add(felulet([[-.775,.030],[-.71,.036],[-.655,.030],[-.638,.018],[-.645,.006]].map(([z,d])=>sor(28,-1,1,k=>[k*.176,-.212+d-.055*Math.pow(Math.abs(k),5)-.03*Math.pow(Math.abs(k),14),z-.02*k*k]))),M.bor);
      for(let i=0;i<34;i++){const k=-.86+i*1.72/33;B.add(new THREE.BoxGeometry(.0062,.0012,.0014),M.trim,V(k*.176,-.1788-.055*Math.pow(Math.abs(k),5),-.668-.02*k*k),[0,0,-.9*Math.sign(k)*Math.pow(Math.abs(k),4)]);}}
    /* karbon homloklap, élekkel */
    const szel=(y,z)=>sor(40,-.80,.80,x=>[x,y-.030*(x/.8)**2,z+zf(x)]);
    B.add(felulet([szel(-.348,-.772),szel(-.352,-.748),szel(-.42,-.744),szel(-.492,-.750)]),M.karbon);
    B.tube(szel(-.350,-.747),.0017,M.trim,100,6);B.tube(szel(-.493,-.749),.0024,M.femS,100,6);
    B.add(felulet([szel(-.493,-.752),szel(-.52,-.715),szel(-.60,-.70),szel(-.90,-.62)]),M.puha);
    /* kapcsolósor jobbra, indítópult balra */
    const lap=(x,y,w,h,draw)=>{const t=canvas(1024,Math.round(1024*h/w),draw),m=S({map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:.35,roughness:.5,envMapIntensity:.4}),o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m),q=x/.8,ry=-Math.atan(2*.12*q/.8);
      const g=new THREE.Group();g.position.set(x,y,-.728+q*q*.12);g.rotation.y=ry;o.position.z=.0105;o.frustumCulled=false;g.add(o);const b=builder();b.add(doboz(w+.012,h+.012,.018,.012),M.fekete);g.userData.b=b;rig.add(g);return g;};
    const alap=(x,w,h)=>{x.fillStyle="#0d0f12";x.fillRect(0,0,w,h);x.fillStyle=x.createPattern(TX.karbon.image,"repeat");x.globalAlpha=.55;x.fillRect(0,0,w,h);x.globalAlpha=1;};
    {const nev=["GYÚJTÁS","SZIV.","FÉNY","ESŐ","RÁDIÓ"],g=lap(.585,-.432,.205,.088,(x,w,h)=>{alap(x,w,h);x.textAlign="center";nev.forEach((n,i)=>{const a=w*(i+.5)/5;x.fillStyle="#eef2f6";x.font="800 38px Arial";x.fillText(n,a,h-34);x.fillStyle=["#ff4a32","#ffb52e","#4fd6ff","#4fd6ff","#58e07a"][i];x.shadowColor=x.fillStyle;x.shadowBlur=22;x.beginPath();x.arc(a,46,15,0,7);x.fill();x.shadowBlur=0;x.strokeStyle="#5a626c";x.lineWidth=4;x.strokeRect(a-86,88,172,h-170);});}),b=g.userData.b;
      for(let i=0;i<5;i++){const a=-.1025+.041*(i+.5);b.add(new THREE.CylinderGeometry(.0075,.0085,.007,18),M.fem,V(a,.0,.013),[Math.PI/2,0,0]);b.bar([a,0,.014],[a,i%2?-.013:.013,.034],.0026,M.fem,.0042);}b.into(g);}
    {const g=lap(-.60,-.432,.175,.088,(x,w,h)=>{alap(x,w,h);x.textAlign="center";x.fillStyle="#ff0000";x.font="italic 900 92px Arial";x.fillText("HENRISLABS",w/2,120);x.fillStyle=hex;x.fillRect(90,150,w-180,12);
        x.fillStyle="#e8ecf0";x.font="800 44px Arial";x.fillText("INDÍTÁS",w*.24,h-26);x.fillText("ÁRAMTALANÍTÁS",w*.70,h-26);}),b=g.userData.b,piros=S({color:0xd0201a,emissive:0xd0201a,emissiveIntensity:.35,roughness:.35});
      b.add(new THREE.CylinderGeometry(.0135,.0145,.012,28),piros,V(-.0455,-.012,.016),[Math.PI/2,0,0]);b.add(new THREE.TorusGeometry(.0165,.0024,10,32),M.fem,V(-.0455,-.012,.013));
      b.add(new THREE.CylinderGeometry(.013,.013,.010,24),M.fekete,V(.035,-.012,.015),[Math.PI/2,0,0]);b.add(doboz(.036,.009,.012,.004),piros,V(.035,-.012,.026),[0,0,.5]);b.into(g);}
    /* kerek szellőzők fém gyűrűvel és lamellákkal */
    for(const[x,y]of[[.355,-.418],[-.375,-.418]]){const z=-.728+zf(x),q=-Math.atan(.3*x/.64);
      const G=new THREE.Group();G.position.set(x,y,z);G.rotation.y=q;const b=builder();b.add(new THREE.LatheGeometry([[.058,-.012],[.058,.006],[.054,.011],[.049,.010],[.046,.002],[.045,-.02]].map(k=>new THREE.Vector2(...k)),48),M.femS,V(0,0,0),[Math.PI/2,0,0]);b.add(new THREE.CylinderGeometry(.046,.046,.002,40),M.fekete,V(0,0,-.018),[Math.PI/2,0,0]);
      for(let i=-3;i<=3;i++){const h=Math.sqrt(Math.max(0,.0445**2-(i*.0118)**2))*2;b.add(doboz(h,.0085,.002,.0008),M.muanyag,V(0,i*.0118,-.004),[-.7,0,0]);}b.add(doboz(.003,.086,.004,.001),M.muanyag,V(0,0,-.010));b.add(doboz(.012,.016,.008,.002),M.fem,V(0,0,.001));b.into(G);rig.add(G);}
    /* napellenző csík a szélvédő tetején */
    {const t=canvas(2048,128,(x,w,h)=>{x.fillStyle="#08090b";x.fillRect(0,0,w,h);x.fillStyle=hex;x.beginPath();x.moveTo(0,0);x.lineTo(300,0);x.lineTo(230,h);x.lineTo(0,h);x.moveTo(w,0);x.lineTo(w-300,0);x.lineTo(w-230,h);x.lineTo(w,h);x.fill();x.fillStyle="#ff0000";x.textAlign="center";x.font="italic 900 88px Arial";x.fillText("HENRISLABS",w*.40,96);}),
      cx=sor(16,-.66,.66,x=>x),g=felulet([cx.map(x=>[x*1.03,.262-.06*x*x,-.755+.25*x*x]),cx.map(x=>[x,.300-.06*x*x,-.715+.25*x*x])],true);
      ho(g,S({map:t,roughness:.75,side:D,envMapIntensity:.25},{ero:.8}));}
    /* oszlopok, tetőkeret, bukócső csomólemezekkel */
    for(const s of[-1,1]){
      B.add(felulet(simitS([[[s*.82,-.36,-1.20],[s*.862,-.345,-1.13],[s*.885,-.35,-1.06],[s*.90,-.37,-.98]],[[s*.745,.02,-.95],[s*.785,.035,-.90],[s*.808,.03,-.84],[s*.82,.01,-.76]],[[s*.65,.31,-.64],[s*.69,.325,-.60],[s*.715,.325,-.55],[s*.74,.31,-.46]]],6)),M.puha);
      const bc=[[s*.735,-.80,-.74,.020],[s*.712,-.36,-.87,.020],[s*.668,-.02,-.74,.020],[s*.60,.25,-.48,.020],[s*.58,.31,.12,.020]];
      B.add(cso(bc,64,22),M.muanyag);B.add(cso([[s*.7135,-.40,-.862,.029],[s*.704,-.29,-.846,.0305],[s*.688,-.15,-.800,.030],[s*.672,-.06,-.758,.028]],20,22),M.parna);
      for(const t of[-.385,-.225,-.075])B.add(new THREE.TorusGeometry(.0305,.0022,8,26),M.fekete,V(s*(.7125-(t+.385)*.115),t,-.862+Math.max(0,t+.36)*.33),[Math.PI/2+.25,0,0]); // rögzítőpántok
      B.add(cso([[s*.712,-.42,-.872,.017],[s*.735,-.60,-.35,.017],[s*.74,-.80,.15,.017]],14,18),M.muanyag);B.add(cso([[s*.716,-.44,-.86,.024],[s*.7135,-.40,-.866,.024]],2,22),M.femS);
      const cl=lemez(simit([[0,0],[.10,-.02],[.115,-.04],[.02,-.115],[0,-.10]],3,true),.004,.001);B.add(cl,M.femS,V(s*.712,-.42,-.84),[0,Math.PI/2+(s>0?0:0),0]);
      for(const[u,v]of[[.030,-.030],[.030,-.062],[.066,-.034]])B.add(new THREE.CylinderGeometry(.010,.010,.006,20),M.fekete,V(s*.712,-.42+v,-.84-u),[0,0,Math.PI/2]);
      /* ajtó: karbonlap, bőr könyöklő, hevederes kilincs */
      B.add(felulet([[-1.05,0],[-.3,.02],[.5,.04]].map(([z,q])=>simit([[s*.862,-.40+q,z],[s*.80,-.50+q*.5,z],[s*.785,-.70,z],[s*.78,-.98,z]],4))),M.karbon);
      B.add(cso([[s*.865,-.395,-1.05,.024],[s*.858,-.375,-.3,.026],[s*.858,-.355,.5,.026]],24,18),M.bor);
      B.add(doboz(.016,.020,.17,.004),M.trim,V(s*.792,-.545,-.52));for(const z of[-.60,-.44])B.add(new THREE.CylinderGeometry(.008,.008,.012,18),M.fem,V(s*.787,-.545,z),[0,0,Math.PI/2]);
      mirror(.18,.105,s*.95,-.262,-1.0,-s*.42,s<0?0:.55,s<0?.45:1,M.test,.06);
      B.add(cso([[s*.955,-.318,-1.03,.013],[s*.91,-.35,-1.02,.014],[s*.87,-.37,-.99,.016]],10,14,1.7),M.karbon);}
    B.add(felulet(simitS([sor(20,-.74,.74,x=>[x,.312-.05*x*x,-.735+.32*x*x]),sor(20,-.75,.75,x=>[x,.335-.05*x*x,-.62+.22*x*x]),sor(20,-.76,.76,x=>[x,.385-.06*x*x,-.2]),sor(20,-.76,.76,x=>[x,.40-.06*x*x,.25])],4)),M.velur);
    B.add(cso([[-.61,.268,-.60,.019],[-.3,.294,-.665,.019],[0,.300,-.675,.019],[.3,.294,-.665,.019],[.61,.268,-.60,.019]],40,18),M.muanyag);
    mirror(.31,.082,.30,.178,-.70,-.22,0,1,M.muanyag,.12);B.add(cso([[.30,.225,-.735,.012],[.292,.262,-.735,.007],[.285,.305,-.72,.009]],10,14),M.muanyag);
    /* motorháztető: csíkok, levegőkivezetők, gyorszárak */
    {const t=canvas(kicsi?1024:2048,kicsi?512:1024,(x,w,h)=>{const e=w/2048;x.fillStyle="#"+body.getHexString();x.fillRect(0,0,w,h);
        const sav=(a,b,c)=>{x.fillStyle=c;for(const m of[0,1]){x.beginPath();x.moveTo(m?w-a*w:a*w,h);x.lineTo(m?w-b*w:b*w,h);x.lineTo(m?w-(b+.03)*w:(b+.03)*w,0);x.lineTo(m?w-(a+.03)*w:(a+.03)*w,0);x.fill();}};
        sav(.325,.405,hex);sav(.41,.425,"#eef0f2");sav(.302,.317,"#eef0f2");
        for(const m of[.20,.80])for(let i=0;i<7;i++){const y=h*(.34+i*.075),g=x.createLinearGradient(0,y,0,y+34*e);g.addColorStop(0,"#000");g.addColorStop(.7,"#060607");g.addColorStop(1,"rgba(200,205,212,.55)");x.fillStyle=g;x.beginPath();x.roundRect(w*m-130*e,y,260*e,34*e,12*e);x.fill();}
        for(const m of[.06,.94]){x.strokeStyle="#9aa0a8";x.lineWidth=7*e;x.beginPath();x.arc(w*m,h*.45,26*e,0,7);x.stroke();x.fillStyle="#d5d8dc";x.beginPath();x.arc(w*m,h*.45,9*e,0,7);x.fill();}});
      const hz=(z,w,y,k)=>sor(28,-1,1,q=>[q*w,y+k*Math.exp(-Math.pow((Math.abs(q)-.68)/.2,2))-.10*Math.pow(Math.abs(q),7),z]);
      ho(felulet(simitS([hz(-2.7,.80,-.60,.075),hz(-2.2,.86,-.475,.085),hz(-1.75,.89,-.390,.065),hz(-1.36,.90,-.345,.03)],5),true),P({map:t,roughness:livery?.30:.32,clearcoat:.9,clearcoatRoughness:.07,envMapIntensity:livery?.6:.85,side:D},{eso:1}));
      B.add(felulet([sor(20,-.86,.86,x=>[x,-.350-.04*x*x,-1.375+.16*x*x]),sor(20,-.86,.86,x=>[x,-.318-.05*x*x,-1.33+.17*x*x])]),M.fekete);}
    /* szélvédő: vízcseppek; ablaktörlő */
    glassMat=new THREE.MeshBasicMaterial({map:drops,transparent:true,opacity:0,depthWrite:false,side:D});
    const gl=ho(felulet([[[-.80,-.36,-1.17],[-.4,-.345,-1.30],[0,-.34,-1.33],[.4,-.345,-1.30],[.80,-.36,-1.17]],[[-.64,.29,-.62],[-.3,.30,-.72],[0,.305,-.74],[.3,.30,-.72],[.64,.29,-.62]]],true),glassMat);gl.renderOrder=20;
    wiper=new THREE.Group();wiper.position.set(.42,-.335,-1.27);wiper.rotation.x=.72;const wb=builder();wb.bar([0,0,0],[0,.52,0],.007,M.muanyag,.004);wb.bar([.012,.14,.006],[.012,.60,.006],.005,M.fekete);wb.into(wiper);rig.add(wiper);
  }
  B.into(rig);

  let last=-1,key="",csepp=0;const w3=V(0,0,0),sz=new THREE.Color();
  return{rig,mirrors,
    setMirror(t){mirrors.forEach(m=>{m.material.map=t;m.material.color.set(0xffffff);m.material.needsUpdate=true;});},
    update({now,dt,steerAngle,rpm,gear,kmh,position,rain,night,lap=1,laps=1,ers=0,drs=false,uzem=0,gumi=[80,80,80,80],fek=300,ido=0,delta=0}){
      steer.rotation.z=steerAngle*1.5; // balra kormányozva (pozitív) a kormány teteje balra fordul
      for(const t of spin){t.rotation.x-=Math.min(kmh/3.6/.366*dt,1.1);t.userData.hub.rotation.y=steerAngle*.28;}
      rig.updateWorldMatrix(true,false);rig.getWorldPosition(FU.uSzem.value);rig.getWorldDirection(w3);FU.uElore.value.copy(w3).negate();
      FU.uZart.value=formula?0:1;FU.uKi.value=night?(formula?2.6:6.5):rain?(formula?1.1:3.2):formula?.8:3;FU.uNap.value=night?0:rain?.10:formula?.55:.42;FU.uMely.value=formula?.8:.9;
      FU.uMusz.value.copy(sz.setRGB(.30,.42,.62)).multiplyScalar(night?.75:rain?.25:.12);
      csepp+=((rain&&formula?1:0)-csepp)*Math.min(1,dt*2);FU.uEso.value=csepp;
      if(glassMat){const k=rain?(formula?.45:.9):0;glassMat.opacity+=(k-glassMat.opacity)*Math.min(1,dt*3);glassMat.color.setScalar(night?.55:.9);
        if(wiper)wiper.rotation.z=rain?1.25-1.15*(.5-.5*Math.cos(Math.min(1,(now/1000*.62)%1.5)*6.283)):1.42;}
      if(now-last<(kicsi?120:66))return;last=now;
      const d={fr:Math.max(0,Math.min(1,rpm)),gear,kmh:Math.abs(kmh),pos:position||"-",lap,laps,ers,drs,uzem,gumi,fek,ido,delta:Math.max(-99,Math.min(99,delta||0))},k=[Math.round(d.fr*40),gear,Math.round(d.kmh),d.pos,lap,Math.round(ers*20),drs,Math.floor(ido*8),d.delta.toFixed(1)].join();if(k===key)return;key=k;
      ledRajz(K.led,d.fr,formula);(formula?kijelzoFormula:kijelzoGT)(kep,d);
    },
    dispose(){const kozos=new Set(Object.values(TX));rig.traverse(o=>{if(o.geometry)o.geometry.dispose();for(const m of[].concat(o.material||[])){if(m.map&&m.map!==mirrorTexture&&!kozos.has(m.map))m.map.dispose();m.dispose();}});}};
}
/* Keresztmetszetek közé simított további sorok */
function simitS(rows,k){const n=rows[0].length,c=Array.from({length:n},(_,i)=>new THREE.CatmullRomCurve3(rows.map(r=>V(...r[i])),false,"centripetal")),N=(rows.length-1)*k;
  return Array.from({length:N+1},(_,j)=>c.map(q=>{const p=q.getPoint(j/N);return[p.x,p.y,p.z];}));}
function kerek(w,h,r){const s=new THREE.Shape(),a=w/2,b=h/2;s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);return s;}
let gf=null;
function gumiFelirat(){return gf||(gf=canvas(512,512,(x,w)=>{const k=w/2/.332;x.translate(w/2,w/2);x.strokeStyle="#ffc400";x.lineWidth=.006*k;for(const[a,b]of[[.35,1.25],[1.9,2.8],[3.5,4.4],[5.05,5.95]]){x.beginPath();x.arc(0,0,.322*k,a,b);x.stroke();}
  x.fillStyle="#ffc400";x.font=`900 ${.052*k}px Arial`;x.textAlign="center";for(let f=0;f<4;f++)[..."OKTAN+"].forEach((c,i)=>{x.save();x.rotate(f*Math.PI/2+(i-2.5)*.145);x.fillText(c,0,-.262*k);x.restore();});}));}
