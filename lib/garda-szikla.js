/* Sziklaelemek a szurdok és a Gardesana falán: Blenderben formált, réteges mészkőtömbök (scripts/props/sziklak.py).
   A hosszú falszalag mögöttük hátrébb húzódik (T.oldal: hat); a legközelebbiek részletesek, a távoliak egyszerűbbek. */
import * as THREE from "three";
import {tajAnyag,megtart} from "./garda-kozos.js";
import {loadResz} from "./modell.js";
const G={};
/* csúcsadatok a hegyoldal anyagához: nincs falazat, nedvesség, a Blenderben sütött árnyék, szikla (a párkányokon kis növényzet) */
function alak(resz,n,ned){const k=n+ned;if(G[k])return G[k];const f=resz[n]||resz[n+"001"]||resz[n+".001"];if(!f)return null;const g=f.clone(),c=g.attributes.color,m=g.attributes.position.count,a=new Float32Array(m*4);
  for(let i=0;i<m;i++)a.set([0,ned,.30+.72*(c?c.getX(i):1),.5],i*4);g.setAttribute("aM",new THREE.BufferAttribute(a,4));g.setAttribute("aS",new THREE.BufferAttribute(new Float32Array(m),1));g.deleteAttribute("color");g.deleteAttribute("uv");g.computeBoundingBox();megtart(g);return G[k]=g;}
const MAG={fal:12,orr:15,eresz:7.5,bordas:13};
export async function epitSziklak(C,T,foglalt){
  const resz=await loadResz("g_sziklak");if(!resz||!C.el())return;
  const {W,trackLen:L,low}=C,E=W/2,r=C.rng(0x51c1a),lista={},D=new THREE.Object3D(),mat=tajAnyag(low),veg=new THREE.Vector3();let db=0;
  const tesz=(n,ned,s,sg,l,y,sc,sy,dr=0)=>{const g=alak(resz,n,ned);if(!g)return;const m=C.sampleAt(T.s2(s));D.position.set(m.pos.x+m.side.x*sg*l,y,m.pos.z+m.side.z*sg*l);D.rotation.set(0,Math.atan2(-m.side.x*sg,-m.side.z*sg)+dr,0);D.scale.set(sc,sy,sc);D.updateMatrix();
    const k=n+"|"+ned;(lista[k]=lista[k]||[]).push({x:D.position.x,z:D.position.z,m:D.matrix.clone()});db++;};
  for(const sg of[-1,1]){let elozo="";for(let s=0;s<L;){const v=T.szelv(s,sg),e=v.e;if(!(e.hat>1.5)||v.up<8||v.k<.8){s+=5;continue;}
      const ned=e.ned>.4?.85:0,jo=["fal","orr","eresz","bordas"].filter(n=>n!==elozo&&MAG[n]*.86<v.up&&(n!=="eresz"||v.up<16||r()<.5));if(!jo.length){s+=6;continue;}
      const n=elozo=jo[Math.floor(r()*jo.length)],g=alak(resz,n,ned);if(!g){s+=10;continue;}const sc=.86+r()*.34,sy=Math.min(sc*(.9+r()*.35),v.up*.94/MAG[n]),w=(g.boundingBox.max.x-g.boundingBox.min.x)*sc,zm=g.boundingBox.max.z*sc,m=s+w*.42;
      tesz(n,ned,m,sg,E+3.05+r()*.8+zm,v.y0-.5,sc,sy,(r()-.5)*.16);
      if(v.up>30&&r()<.6){const n2=r()<.5?"eresz":"bordas";tesz(n2,ned,m+(r()-.5)*5,sg,E+4.3+r()*1.2+alak(resz,n2,ned).boundingBox.max.z,v.y0+MAG[n]*sy-1.6,1,.95+r()*.3,(r()-.5)*.2);}
      if(r()<.5)tesz(r()<.4?"halom":"ko",ned,s-1,sg,E+3.5+r()*.6,v.y0-.12,.26+r()*.2,.26+r()*.2,r()*6.28);
      s+=w*(.80+r()*.12)+(r()<.16?5+r()*7:0);}}
  /* sziklabordák a hegyoldalak magasabb, meredek lapjain: ugyanazok a tömbök nagyban, a lejtő dőléséhez igazítva; ettől nem sima púp a távolabbi hegy */
  const volt=new Set(),NAGY=["fal","orr","bordas","eresz"];let nagy=0;T.ablakok();D.rotation.order="YXZ";
  for(let s=0;s<L;s+=34){const m=C.sampleAt(T.s2(s)),jon=C.sampleAt((s-240+L)%L).pos;for(const sg of[-1,1])for(let l=50+r()*14;l<430;l+=30+l*.07){
    const x=m.pos.x+m.side.x*sg*l,z=m.pos.z+m.side.z*sg*l,ci=Math.floor(x/40)+","+Math.floor(z/40);if(volt.has(ci)||r()<.22)continue;
    const y=T.H(x,z);if(y<2||y<m.pos.y-45||y>m.pos.y+300)continue;const gx=(T.H(x+9,z)-T.H(x-9,z))/18,gz=(T.H(x,z+9)-T.H(x,z-9))/18,g=Math.hypot(gx,gz);
    const jx=x-jon.x,jz=z-jon.z,jt=Math.hypot(jx,jz);if(g<1.35||g>9||Math.max((m.side.x*gx+m.side.z*gz)*sg/g,(jx*gx+jz*gz)/g/jt-.1)<.15)continue; // az út vagy a közeledő autó felé néző lapok
    const d=T.ut(x,z)[0];if(d<46)continue;
    const sc=Math.min(4.6,Math.max(2.5,d/19))*(.85+r()*.35),n=NAGY[Math.floor(r()*4)],ned=T.szelv(s,sg).e.ned>.4?.85:0,q=alak(resz,n+"_lod1",ned);const top=q?MAG[n]*sc:0,fx=x+gx/g*(top/g+4),fz=z+gz/g*(top/g+4);if(!q||T.H(fx,fz)<y+top*.8||T.szaraz(x,z)<3||T.takar(x,z,y+12*sc))continue;volt.add(ci);
    D.position.set(x-gx/g*1.2,y-1.2*sc,z-gz/g*1.2);D.rotation.set(-Math.atan(1/g)*.85,Math.atan2(-gx,-gz)+(r()-.5)*.5,(r()-.5)*.16);D.scale.set(sc*(.9+r()*.4),sc*(.75+r()*.3),sc*.9);D.updateMatrix();
    const k=n+"|"+ned;(lista[k]=lista[k]||[]).push({x,z,m:D.matrix.clone(),nagy:1});nagy++;}}
  C.stats.garda.borda=nagy;
  /* példányok: típusonként egy közeli és egy távoli háló, negyed másodpercenként újraosztva a kamera körül */
  const KT=low?56:95,VT=C.mobil?210:low?320:480,KDB=C.mobil?2:low?5:12,tip=Object.entries(lista).map(([k,l])=>{const[n,ned]=k.split("|"),mk=(q,c)=>{const g=alak(resz,q,+ned),m=new THREE.InstancedMesh(g,mat,c);m.name="garda-szikla";m.count=0;m.frustumCulled=false;m.receiveShadow=true;m.castShadow=!low;m.userData.noMerge=true;m.userData.live=true;C.G.add(m);return m;};return{l,a:mk(n,Math.min(KDB,l.length)),b:mk(n+"_lod1",l.length)};});
  let kov=0;C.anims.push(t=>{if(t<kov&&kov-t<1)return;kov=t+.25;const p=C.camera.position;C.camera.getWorldDirection(veg);
    for(const q of tip){const k=[];for(const o of q.l){const dx=o.x-p.x,dz=o.z-p.z,d=Math.hypot(dx,dz);if(d<(o.nagy?VT*2.6:VT)&&(d<45||(dx*veg.x+dz*veg.z)/d>-.1))k.push([d,o]);}
      k.sort((a,b)=>a[0]-b[0]);let i=0,j=0;for(const[d,o]of k)if(d<KT&&!o.nagy&&i<q.a.instanceMatrix.count)q.a.setMatrixAt(i++,o.m);else q.b.setMatrixAt(j++,o.m);
      q.a.count=i;q.b.count=j;q.a.visible=i>0;q.b.visible=j>0;q.a.instanceMatrix.needsUpdate=q.b.instanceMatrix.needsUpdate=true;}});
  C.stats.garda.szikla=db;
}
