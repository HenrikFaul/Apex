"""ut.npy, ut.json, terep.npz, haz.parquet -> lib/rio-palya.js (tömörített nyomvonal, helyek, alagutak, hidak) és assets/tex/rio-haz.bin (épületek).
Használat: python rio_palya_ki.py <munkamappa>. Az épületek és az utcák forrása: Overture Maps / OpenStreetMap közreműködők (ODbL)."""
import numpy as np, json, sys, os, gzip, pyarrow.parquet as pq, shapely
from scipy.ndimage import map_coordinates, maximum_filter
from scipy.spatial import cKDTree
ITT=os.path.dirname(os.path.abspath(__file__));m=sys.argv[1];u=np.load(m+"/ut.npy");J=json.load(open(m+"/ut.json"));S=J["hely"];L=J["L"];Q=np.load(m+"/terep.npz")
LA,LO=-22.95,-43.235;KX=111320*np.cos(np.radians(LA));KZ=110750;X0,Z0,C=-7800,-7000,20
K="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_";p=np.round(u[::5,:3]*10).astype(int);s=""
if np.hypot(*(p[-1]-p[0])[:2])<60:p=p[:-1]
for a,b in zip(p,p[1:]):
    d=b-a
    for v in d[:2]:q=int(v)+2048;s+=K[q//64]+K[q%64]
    q=int(d[2])+32;assert 0<=q<64;s+=K[q]
cp=u[np.linspace(0,len(u)-1,170).astype(int),:2];c=(cp.min(0)+cp.max(0))/2;r=(cp.max(0)-cp.min(0)).max()*1.08;cp=(cp-c)/r+.5
# ---------- épületek ----------
t=pq.read_table(m+"/haz.parquet");g=shapely.from_wkb(t["geometry"].to_pylist());g=shapely.transform(g,lambda q:np.c_[(q[:,0]-LO)*KX,(LA-q[:,1])*KZ])
cx=shapely.get_x(shapely.centroid(g));cz=shapely.get_y(shapely.centroid(g));ar=shapely.area(g);n=len(g)
bent=np.zeros(len(u),bool)
for a,b in J["alag"]:bent|=(u[:,3]>a+25)&(u[:,3]<b-25)
ny=u[~bent];tr=cKDTree(ny[:,:2]);d0,_=tr.query(np.c_[cx,cz]);ok=(d0<2600)&(ar>38)&(cx>X0+100)&(cx<X0+17000)&(cz>Z0+100)&(cz<Z0+15400)
I=np.where(ok)[0];mt=lambda a,x,z:map_coordinates(a,[(z-Z0)/C,(x-X0)/C],order=1,mode="nearest")
ma=np.array([float(h) if h else (f*3.15+1 if f else 0) for h,f in zip(t["height"].to_pylist(),t["num_floors"].to_pylist())])[I]
kul=np.maximum(0,maximum_filter(Q["dsm"],3)-Q["t"]);dm=mt(kul,cx[I],cz[I]);al=mt(Q["h"],cx[I],cz[I]);gx,gz=np.gradient(Q["t"],C);lej=mt(np.hypot(gx,gz),cx[I],cz[I])
rnd=np.random.default_rng(3);R=rnd.random(len(I));h=np.where(ma>2,ma,np.clip(dm*(1.05+.35*R),3.6,170));A=ar[I];h=np.where((A<110)&(ma<=2),np.minimum(h,8+5*R),h);d=d0[I]
centro=(cz[I]<-3300)&(cx[I]>3600)
hegyi=(lej>.13)&(A<190)&(h<16)
val=(d<62)|(d<150)&((h>8)|(R<.55))|(d<330)&((h>16)&(R<.8)|(R<.16))|(d<900)&((h>26)&(R<.5)|hegyi&(R<.26))|((h>38)&(R<.30))|hegyi&(d<2000)&(R<.045)
I=I[val];h,A,R,centro,hegyi,al,d=[q[val] for q in(h,A,R,centro,hegyi,al,d)]
bo=shapely.oriented_envelope(g[I]);E=[shapely.get_coordinates(q)[:4] for q in bo];ki=[];tyny=ny[:,:2]
def tav(c,ux,w,dd,sug=140):
    """a téglalap és az út közti legkisebb távolság és iránya"""
    q=tr.query_ball_point(c,sug)
    if not q:return 1e9,None
    P=tyny[q]-c;vz=np.array([-ux[1],ux[0]]);a,b=P@ux,P@vz;ea=np.maximum(0,np.abs(a)-w/2);eb=np.maximum(0,np.abs(b)-dd/2);e=np.hypot(ea,eb);i=e.argmin();return e[i],P[i]
MIN=10.6;eld=0
for i,e in enumerate(E):
    if len(e)<4:continue
    a,b=e[1]-e[0],e[2]-e[1];w,dd=np.hypot(*a),np.hypot(*b)
    if min(w,dd)<4:continue
    kit=A[i]/(w*dd)
    if w<dd:a,w,dd=b,dd,w
    w,dd=min(w,120),min(dd,120);ux=a/np.hypot(*a);c=e.mean(0)
    if kit<.6:w*=.86;dd*=.86
    for _ in range(4):
        q,P=tav(c,ux,w,dd)
        if q>=MIN:break
        c=c-P/max(1e-6,np.hypot(*P))*(MIN-q+.4)
    else:
        w*=.6;dd*=.6;q,_=tav(c,ux,w,dd)
        if q<MIN:eld+=1;continue
    H=h[i];x,z=c
    if hegyi[i]:st=5
    elif centro[i]:st=0 if H<13 else 3 if H>42 and R[i]<.62 else 4 if H>20 else (0 if R[i]<.5 else 4)
    elif H<10.5:st=6
    elif cx[I[i]]<-900:st=2 if H>16 else 6                       # São Conrado, Barra
    elif cz[I[i]]>3400 and H>14:st=2 if R[i]<.68 else 1          # Ipanema, Leblon
    else:st=1 if R[i]<.80 or H<18 else 2
    ki.append((x,z,w,dd,H,np.arctan2(ux[1],ux[0])%np.pi,st,d[i]))
ki=np.array(ki);o=np.lexsort((np.floor(ki[:,1]/400),np.floor(ki[:,0]/400)));ki=ki[o];N=len(ki)
b=b"".join([np.round(ki[:,0]*2).astype("<i2").tobytes(),np.round(ki[:,1]*2).astype("<i2").tobytes(),*[np.clip(np.round(v),1,255).astype(np.uint8).tobytes() for v in(ki[:,2]*2,ki[:,3]*2,ki[:,4])],np.round(ki[:,5]/np.pi*255).astype(np.uint8).tobytes(),ki[:,6].astype(np.uint8).tobytes()])
f=os.path.join(ITT,"..","..","assets","tex","rio-haz.bin");open(f,"wb").write(gzip.compress(b,9,mtime=0));print("épület",N,"elmaradt",eld,os.path.getsize(f),"stílus",np.bincount(ki[:,6].astype(int)),"<62 m",(ki[:,7]<62).sum(),"<330",(ki[:,7]<330).sum());np.save(m+"/hazak.npy",ki)
# ---------- helyek ----------
al,hi=J["alag"],J["hid"];sz=dict(S);sz.update(hossz=round(L))
szek=[["Copacabana",0],["Ipanema – Leblon",5200],["Avenida Niemeyer",S["niemeyer"]-900],["São Conrado",12300],["Elevado do Joá",al[1][0]-150],["Estrada do Joá",S["joafel"]],["Túnel Zuzu Angel",23000],["Jardim Botânico",al[4][1]+120],["Vista Chinesa",S["castorina"]-700],["Floresta da Tijuca",S["vista"]+900],["Paineiras – Corcovado",44200],["Santa Teresa",50900],["Arcos da Lapa",S["lapa"]-500],["Centro – Rio Branco",S["lapa"]+500],["Porto Maravilha",S["maua"]-500],["Sambódromo",S["sapucai"]-150],["Túnel Santa Bárbara",S["apoteose"]+300],["Praia de Botafogo",S["flamengo"]-150],["Túnel Velho",S["botafogo"]+900],["Copacabana – Carnaval",S["siqueira"]]]
fr=lambda q:json.dumps([[round(a),round(b)] for a,b in q],separators=(",",":"))
o='''/* GRANDE PRÊMIO DO RIO — Circuito Carioca: Copacabana – Ipanema – Niemeyer – Joá – Vista Chinesa – Tijuca – Paineiras – Santa Teresa – Lapa – Centro –
   Sambódromo – Botafogo – Copacabana. Valódi utcákon, 1:1 méretben, %.1f km-es zárt kör. x kelet, z dél, y a tenger fölött, méterben.
   Készíti: scripts/props/rio_terep.py, rio_palya_ki.py. Úthálózat és épületek: Overture Maps / © OpenStreetMap közreműködők (ODbL); domborzat: Copernicus GLO-30. */
const K="%s",P="%s";
const fejt=(P,x,z,y)=>{const o=[[x/10,y/10,z/10]],j=i=>K.indexOf(P[i]);for(let i=0;i<P.length;i+=5){x+=j(i)*64+j(i+1)-2048;z+=j(i+2)*64+j(i+3)-2048;y+=j(i+4)-32;o.push([x/10,y/10,z/10]);}return o;};
export const RPONTOK=fejt(P,%d,%d,%d);
/* nevezetes helyek a rajtvonaltól mért méterben */
export const RS=%s;
/* alagutak: Sá Freire Alvim, Joá 1–2, Zuzu Angel 1–2, Santa Bárbara, Velho; hidak és viaduktok; a felüljáró a Barata Ribeiro fölött */
export const RALAG=%s,RHID=%s,RFEL=%s,RKER=%s;
export const RSZEKTOR=%s;
/* földrajzi hely a pálya térképén */
export const geo=(la,lo)=>[(lo+43.235)*%.1f,(-22.95-la)*110750];
export const RIO={id:"rio",name:"Grande Prêmio do Rio — Circuito Carioca",country:"Brazília",city:"Rio de Janeiro",length_km:%.1f,corners:%d,type:"országút",
  environment:"tengerpart, viaduktok az óceán fölött, esőerdő, felhőkarcolók, karnevál",time_of_day:"reggeltől hajnalig",priority:1,series:`${MARKA.nev} Brasil`,landmarks:["Copacabana","Megváltó Krisztus","Arcos da Lapa","Sambódromo"],track_width_m:12,elevation:"meredek",
  dolomiti:true,rio:true,vizszintes:true,mintak:14600,pontok:RPONTOK,control_points:%s};
'''%(L/1000,K,s,p[0,0],p[0,1],p[0,2],json.dumps(sz,separators=(",",":")).replace('"',''),fr(al),fr(hi),json.dumps([round(q) for q in J["fel"]]),json.dumps(J["ker"]),json.dumps([[a,round(b)] for a,b in szek],ensure_ascii=False,separators=(",",":")),KX,L/1000,212,"["+",".join("{x:%.3f,y:%.3f}"%tuple(q) for q in cp)+"]")
open(os.path.join(ITT,"..","..","lib","rio-palya.js"),"w").write(o);print(len(o),[q for q in szek])
