"""Circuito del Garda — a valódi út vonala, domborzat, partvonal, patak és épületek nyílt térképi adatból.
Használat: python -I garda_terep.py <munkamappa> [kép.png]     (kell: numpy, scipy, shapely, pyarrow, Pillow)
-> lib/garda-adat.js, assets/tex/garda.bin (ODbL), scripts/props/garda_vonal.json (a nyers, mért vonal az ellenőrzéshez)
Út, alagutak, hidak, patak, partvonal, épületek: © OpenStreetMap contributors, Overture Maps Foundation (ODbL 1.0). Domborzat: Terrain Tiles (Copernicus DEM / EU-DEM).
A kör: Limone (SS45bis, Gardesana) – alagutak – Strada della Forra – Pieve – Vesio – Voltino – Limone; zárt, végig valódi út.
Rendszer: x kelet, z dél, y a tó szintje (65 m) fölött, méterben; kezdőpont: É 45,79°, K 10,79°."""
import numpy as np, sys, os, json, heapq, collections, gzip, math, urllib.request, concurrent.futures as cf
from scipy.ndimage import gaussian_filter1d, gaussian_filter, map_coordinates, distance_transform_edt
from scipy.spatial import cKDTree
import shapely
from PIL import Image
MM=sys.argv[1];ITT=os.path.dirname(os.path.abspath(__file__));GY=os.path.join(ITT,"..","..");KIAD="2026-12-16.0"
L0,A0,TO=10.79,45.79,65.;R_=math.pi/180;E_=1-.00669438*math.sin(A0*R_)**2;KX,KY=R_*6378137/math.sqrt(E_)*math.cos(A0*R_),R_*6378137*(1-.00669438)/E_**1.5 # a Föld valódi (WGS84) alakjával, mint a mérőkapuban
KERET=(10.70,45.72,10.86,45.86);RAJT=430.;W=9.;SPRING=13.7;RMIN=8.
m=lambda p:np.c_[(p[:,0]-L0)*KX,-(p[:,1]-A0)*KY]
# ---------------------------------------------------------------- letöltés
def overture(tema,oszl,nev):
    f=f"{MM}/{nev}.parquet"
    import pyarrow.parquet as pq
    if not os.path.exists(f):
        import pyarrow.dataset as ds, pyarrow.fs as fs, pyarrow.compute as pc
        kw={};p=os.environ.get("HTTPS_PROXY")
        if p:kw["proxy_options"]=p
        d=ds.dataset(f"overturemaps-us-west-2/release/{KIAD}/{tema}",filesystem=fs.S3FileSystem(anonymous=True,region="us-west-2",**kw),format="parquet");b=lambda n:pc.field("bbox",n);x0,z0,x1,z1=KERET
        pq.write_table(d.to_table(columns=oszl,filter=(b("xmin")<x1)&(b("xmax")>x0)&(b("ymin")<z1)&(b("ymax")>z0)),f)
    return pq.read_table(f).to_pylist()
def csempe(Z,x,y):
    os.makedirs(MM+"/t",exist_ok=True);f=f"{MM}/t/{Z}_{x}_{y}.png"
    if not os.path.exists(f):
        for i in range(4):
            try:b=urllib.request.urlopen(f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png",timeout=20).read();open(f,"wb").write(b);break
            except Exception:
                if i==3:raise
    q=np.asarray(Image.open(f).convert("RGB")).astype(float);return q[...,0]*256+q[...,1]+q[...,2]/256-32768
def dem(X,Z,z):
    n=2**z*256;la=A0-Z/KY;x=(L0+X/KX+180)/360*n;y=(1-np.arcsinh(np.tan(np.radians(la)))/math.pi)/2*n
    tx=range(int(x.min()//256),int(x.max()//256)+1);ty=range(int(y.min()//256),int(y.max()//256)+1);G=np.zeros((len(ty)*256,len(tx)*256));l=[(a,b) for a in tx for b in ty]
    with cf.ThreadPoolExecutor(12) as e:
        for (a,b),t in zip(l,e.map(lambda q:csempe(z,*q),l)):G[(b-ty[0])*256:(b-ty[0]+1)*256,(a-tx[0])*256:(a-tx[0]+1)*256]=t
    return map_coordinates(G,[y-ty[0]*256-.5,x-tx[0]*256-.5],order=1,mode="nearest")
# ---------------------------------------------------------------- útvonal az úthálózatból
SZ=[r for r in overture("theme=transportation/type=segment",["id","geometry","class","subclass","subtype","names","road_flags","road_surface","routes","connectors","access_restrictions"],"ut") if r["subtype"]=="road" and r["class"] in("primary","secondary","tertiary","unclassified")]
G=collections.defaultdict(list);C={}
for r in SZ:
    p=m(np.array(shapely.from_wkb(r["geometry"]).coords));s=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))];cs=sorted((c["at"],c["connector_id"]) for c in r["connectors"])
    for (a,i),(b,j) in zip(cs,cs[1:]):
        if b<=a:continue
        u=np.r_[a*s[-1],s[(s>a*s[-1]+1e-6)&(s<b*s[-1]-1e-6)],b*s[-1]];e=dict(q=np.c_[np.interp(u,s,p[:,0]),np.interp(u,s,p[:,1])],l=(b-a)*s[-1],r=r,a=a,b=b);G[i].append((j,e,1));G[j].append((i,e,-1));C[i]=e["q"][0];C[j]=e["q"][-1]
ids=list(C);P=np.array([C[i] for i in ids]);kozel=lambda x,z:ids[int(np.hypot(P[:,0]-x,P[:,1]-z).argmin())]
def ut(a,b):
    D={a:0};V={};H=[(0,a)]
    while H:
        d,x=heapq.heappop(H)
        if x==b:break
        if d>D[x]:continue
        for y,e,o in G[x]:
            if d+e["l"]<D.get(y,1e18):D[y]=d+e["l"];V[y]=(x,e,o);heapq.heappush(H,(D[y],y))
    r=[];x=b
    while x!=a:y,e,o=V[x];r.append((e,o));x=y
    return r[::-1]
VIA=[kozel(*q) for q in[(-182,-1965),(-978,722),(-2570,2888),(-2379,1168),(-2315,1996),(-3653,499),(-2251,658),(-182,-1965)]]  # Limone, Gardesana, alsó forduló, szurdok, Pieve, De Giacomi út, Via Fucine, Limone
R=[q for a,b in zip(VIA,VIA[1:]) for q in ut(a,b)];s=0;AL=[];HI=[]
for e,o in R:
    for x in e["r"]["road_flags"] or []:
        a,b=max(x["between"][0],e["a"]),min(x["between"][1],e["b"])
        if b>a:
            u=[(q-e["a"])/(e["b"]-e["a"])*e["l"] for q in(a,b)];u=u if o>0 else [e["l"]-u[1],e["l"]-u[0]]
            for n,l in(("is_tunnel",AL),("is_bridge",HI)):
                if n in x["values"]:l.append([s+u[0],s+u[1]])
    s+=e["l"]
def ossz(l):
    r=[]
    for a,b in sorted(l):
        if r and a-r[-1][1]<1:r[-1][1]=max(b,r[-1][1])
        else:r.append([a,b])
    return r
AL,HI=ossz(AL),ossz(HI)
raw=np.concatenate([(e["q"] if o>0 else e["q"][::-1])[(1 if i else 0):] for i,(e,o) in enumerate(R)])[:-1];HOSSZ=s
json.dump({"kezdo":[L0,A0],"hossz":round(s,1),"forras":"© OpenStreetMap contributors, Overture Maps Foundation "+KIAD+", ODbL 1.0","p":[[round(L0+x/KX,6),round(A0-z/KY,6)] for x,z in raw]},open(ITT+"/garda_vonal.json","w"),ensure_ascii=False,separators=(",",":"))
# ---------------------------------------------------------------- vezethető vonal: a töréspontok lekerekítve, a mért vonal mellett maradva
g2=lambda a,s:np.c_[gaussian_filter1d(a[:,0],s,mode="wrap"),gaussian_filter1d(a[:,1],s,mode="wrap")]
hsz=lambda q:np.r_[0,np.cumsum(np.hypot(*np.diff(np.r_[q,q[:1]],axis=0).T))]
def egy(p,lep):
    q=np.r_[p,p[:1]];L=hsz(p);u=np.linspace(0,L[-1],round(L[-1]/lep),endpoint=False);return np.c_[np.interp(u,L,q[:,0]),np.interp(u,L,q[:,1])]
def sugar(a,h=4):
    A,B=np.roll(a,h,0),np.roll(a,-h,0);c=np.hypot(*(A-B).T);k=np.abs((a-A)[:,0]*(B-a)[:,1]-(a-A)[:,1]*(B-a)[:,0]);return np.hypot(*(a-A).T)*np.hypot(*(B-a).T)*c/np.maximum(2*k,1e-9)
GYT=MM+'/vonal_b.npy'
x=egy(raw,1.);q=g2(x,4);b=q+g2(x-q,4);n=len(b);ref=b.copy();fa=cKDTree(egy(raw,.25))
# szűk hajtűk: a két szár közt elfér a két út, az ív sugara legalább RMIN; ahol nem kell, ott a pontok a helyükön maradnak
for it in range(0 if os.path.exists(GYT) else 2600):
    b+=(ref-b)*.03;r=sugar(b);i=np.where(r<RMIN+.4)[0]
    if len(i):
        A,B=(i-4)%n,(i+4)%n;h=(b[A]+b[B])/2-b[i];l=np.hypot(*h.T);c=np.hypot(*(b[A]-b[B]).T)/2;cel=RMIN+.5-np.sqrt(np.maximum((RMIN+.5)**2-c**2,0));cel=np.where(c>=RMIN+.5,l,cel);k=(h*(np.maximum(l-cel,0)/np.maximum(l,1e-6)*.35)[:,None]);np.add.at(b,i,k);np.add.at(b,A,-k/2);np.add.at(b,B,-k/2)
    if it%10==0:
        par=np.array(sorted(cKDTree(b).query_pairs(SPRING)));d=(par[:,1]-par[:,0]);d=np.minimum(d,n-d);par=par[(d>26)&(d<215)]
    if len(par):
        v=b[par[:,0]]-b[par[:,1]];l=np.hypot(*v.T);k=v*(np.maximum(SPRING-l,0)/np.maximum(l,1e-6)*.12)[:,None];np.add.at(b,par[:,0],k);np.add.at(b,par[:,1],-k)
    if it%3==0:b=b*.7+(np.roll(b,1,0)+np.roll(b,-1,0))*.15 if it<2500 else b*.9+(np.roll(b,1,0)+np.roll(b,-1,0))*.05
    e=ref-b;l=np.hypot(*e.T);tl=l>3.4;b[tl]+=e[tl]*(1-3.4/l[tl])[:,None]
if os.path.exists(GYT):b=np.load(GYT)
else:np.save(GYT,b)
b=egy(b,1.);n=len(b);e=fa.query(b)[0];v=cKDTree(b).query(egy(raw,1.))[0];r=sugar(b)
print(f"mért hossz {HOSSZ:.1f} m, a játékban {hsz(b)[-1]:.1f} m; eltérés átlag {e.mean():.3f} m, legfeljebb {max(e.max(),v.max()):.2f} m; legkisebb sugár {r.min():.1f} m")
# a rajt a nulla
Lb=hsz(b);i0=int(np.searchsorted(Lb,RAJT));b=np.roll(b,-i0,0);b=egy(b,1.);n=len(b);HB=hsz(b)[-1];rl=hsz(raw)
def at(sr): # a nyers vonal mentén mért hely → a játékbeli méter
    q=np.r_[raw,raw[:1]];pt=np.array([np.interp(sr%HOSSZ,rl,q[:,0]),np.interp(sr%HOSSZ,rl,q[:,1])]);ki=(sr-RAJT)%HOSSZ/HOSSZ*n;o=np.arange(-45,46);c=(o+int(ki))%n;return int(c[(np.hypot(*(b[c]-pt).T)+np.abs(o)*.06).argmin()])
al=[(at(p),at(q)) for p,q in AL];hi=[(at(p),at(q)) for p,q in HI]
# ---------------------------------------------------------------- magasság: ahol a domborzatmodell látja az utat, onnan; a szirten és a szurdokban a két mért vég közt egyenletes emelkedő
d5=dem(b[:,0],b[:,1],14)-TO;gx=dem(b[:,0]+20,b[:,1],14)-dem(b[:,0]-20,b[:,1],14);gz=dem(b[:,0],b[:,1]+20,14)-dem(b[:,0],b[:,1]-20,14);lej=np.hypot(gx,gz)/40
S=np.arange(n);cl=d5.copy();w=np.clip(1.15-2.2*lej,.02,1);h=lambda sr:(sr-RAJT)%HOSSZ
for p,q in al:w[max(0,p-25):q+25]=0
A,B,F=int(h(980)),int(h(5085)),int(h(9560))
cl[A:B]=15+2.5*np.sin(np.arange(B-A)*.0031);w[A:B]=.6;yF=float(np.median(d5[F-20:F+60]));cl[B:F]=np.linspace(17,yF,F-B);w[B:F]=.8
y=gaussian_filter1d(np.interp(S,S[w>.3],cl[w>.3]),60,mode="wrap")
import scipy.sparse as sp, scipy.sparse.linalg as sl
D2=sp.diags([1.,-2.,1.,1.,1.],[-1,0,1,n-1,-(n-1)],shape=(n,n)).tocsc();ww=w.copy()
y=sl.spsolve((sp.diags(ww+1e-6)+4e5*(D2.T@D2)).tocsc(),ww*cl)
GM=.13
for f in(np.minimum,np.maximum): # az emelkedő korlátja: a felső és az alsó burkoló közepe
    q=np.tile(y,3);j=1 if f is np.minimum else -1
    for i in range(1,3*n):q[i]=f(q[i],q[i-1]+j*GM)
    for i in range(3*n-2,-1,-1):q[i]=f(q[i],q[i+1]+j*GM)
    if j>0:fel=q[n:2*n]
    else:y=(fel+q[n:2*n])/2
y=gaussian_filter1d(y,14,mode="wrap");dy=np.roll(y,-1)-y
print("magasság",y.min().round(1),"–",y.max().round(1),"legnagyobb emelkedő",(np.abs(dy).max()*100).round(1),"%")
if "--reszlet" in sys.argv:
    np.savez(MM+"/vonal.npz",b=b,y=y,d5=d5,al=al,hi=hi,raw=raw)
    print("alagút",[(p,q,q-p) for p,q in al]);print("híd",[(p,q,q-p) for p,q in hi])
    t=cKDTree(b);seen=[]
    for i,j in sorted(t.query_pairs(26),key=lambda q:np.hypot(*(b[q[0]]-b[q[1]]))):
        if min(j-i,n-j+i)<40 or any(abs(i-p)<90 and abs(j-q)<90 for p,q in seen):continue
        seen.append((i,j));print("közel",i,j,np.hypot(*(b[i]-b[j])).round(1),"Δy",(y[j]-y[i]).round(1))

# ---------------------------------------------------------------- tó, domborzat
VIZ=[(shapely.from_wkb(r["geometry"]),r["class"],(r["names"] or {}).get("primary")) for r in overture("theme=base/type=water",["geometry","class","subtype","names"],"viz")]
to=max((g for g,c,_ in VIZ if g.geom_type=="Polygon"),key=lambda g:g.area);pr=m(np.array(to.exterior.coords));pr=pr[np.r_[True,np.hypot(*np.diff(pr,axis=0).T)>.05]]
Lp=np.r_[0,np.cumsum(np.hypot(*np.diff(pr,axis=0).T))];u=np.arange(0,Lp[-1],3.);part=cKDTree(np.c_[np.interp(u,Lp,pr[:,0]),np.interp(u,Lp,pr[:,1])]);top=shapely.Polygon(pr);shapely.prepare(top)
def parttav(X,Z): # távolság a parttól: a szárazon pozitív
    d=part.query(np.c_[X.ravel(),Z.ravel()])[0].reshape(X.shape);return np.where(shapely.contains_xy(top,X,Z),-d,d)
KX0,KZ0,KC,KW,KH=-6912.,-5400.,24.,351,476;TX0,TZ0,TC,TW,TH=-12000.,-13200.,120.,221,231
X,Z=np.meshgrid(KX0+KC*np.arange(KW),KZ0+KC*np.arange(KH));kd=parttav(X,Z);kh=gaussian_filter(dem(X,Z,14),.5)-TO
XT,ZT=np.meshgrid(TX0+TC*np.arange(TW),TZ0+TC*np.arange(TH));td=parttav(XT,ZT);th=dem(XT,ZT,12)-TO
# a 30 m-es domborzatmodell a tóparti sziklafalat elkeni: az út és a part közt a valódi parttól a valódi útig emelkedik a talaj, nem áll fal a kilátás előtt
bs=parttav(b[:,0],b[:,1]);ny=np.zeros(n,bool);ny[450:6830]=1
for p,q in al:
    if q-p>300:ny[p+20:q-20]=0
ii=np.where(ny)[0][::3];fu=cKDTree(b[ii]);D,I=fu.query(np.c_[X.ravel(),Z.ravel()],k=24,distance_upper_bound=330);sz=kd.ravel();felso=np.full(sz.shape,1e9)
for j in range(24): # a legközelebbi olyan útpont, amely a parttól távolabb van, mint a rácspont
    jo=np.isfinite(D[:,j])&(felso>1e8);k=np.where(jo)[0];q=ii[I[k,j]];r_=bs[q]>sz[k]+1;k,q=k[r_],q[r_];felso[k]=y[q]*np.clip(sz[k]/bs[q],0,1)**.85
kh=np.minimum(kh,felso.reshape(kh.shape));kh=np.where(kd>0,np.clip(kh,.5,4+kd*5.5),np.maximum(-30,-2.5+.35*kd));th=np.where(td>0,np.maximum(th,1),-30)
# ---------------------------------------------------------------- a szurdok patakja: Bondo – Larino – tó
V=lambda nv:[m(np.array(g.coords)) for g,c,k in VIZ if g.geom_type=="LineString" and k==nv]
bo,la=V("Torrente Valle del Bondo"),V("Torrente Valle di Larino");l=lambda q:np.hypot(*np.diff(q,axis=0).T).sum()
veg=lambda q,p:np.hypot(*(q[-1]-p))<30;also=[q for q in la if q[-1][0]>-1800][0];kozep=[q for q in la if veg(q,also[0])][0];felso_=[q for q in bo if l(q)>1000][0];osszek=[q for q in bo if l(q)<400][0]
j=np.hypot(*(kozep-osszek[-1]).T).argmin();pa=np.concatenate([felso_,osszek[1:],kozep[j+1:],also[1:]]);Lq=np.r_[0,np.cumsum(np.hypot(*np.diff(pa,axis=0).T))]
k0=at(9037);q=np.c_[np.interp(np.arange(0,Lq[-1],2.),Lq,pa[:,0]),np.interp(np.arange(0,Lq[-1],2.),Lq,pa[:,1])];d,ij=cKDTree(b[k0-60:k0+60]).query(q);k=int(d.argmin());pa=q[max(0,k-75):]
u=np.r_[0,np.cumsum(np.hypot(*np.diff(pa,axis=0).T))];v=np.linspace(0,u[-1],int(u[-1]/12)+1);pa=gaussian_filter1d(np.c_[np.interp(v,u,pa[:,0]),np.interp(v,u,pa[:,1])],.8,axis=0,mode="nearest")
# ---------------------------------------------------------------- épületek: hely, irány, méret
fb=cKDTree(b);H=[];FA=[]
for r in overture("theme=buildings/type=building",["geometry","height","num_floors","class","names"],"haz"):
    g=shapely.from_wkb(r["geometry"]);g=shapely.Polygon(m(np.array(g.exterior.coords))) if g.geom_type=="Polygon" else None
    if g is None or g.area<34:continue
    c=np.array([g.centroid.x,g.centroid.y]);d=fb.query(c)[0]
    if d<330:
        e=np.array(shapely.minimum_rotated_rectangle(g).exterior.coords);a,c2=e[1]-e[0],e[2]-e[1]
        if np.hypot(*a)<np.hypot(*c2):a,c2=c2,a
        H.append((c[0],c[1],math.atan2(a[1],a[0])%math.pi,np.hypot(*a),np.hypot(*c2),(r["class"] in("church","chapel","cathedral"))*1))
    elif parttav(np.array([c[0]]),np.array([c[1]]))[0]<900:FA.append((c[0],c[1]))
H=np.array(sorted(H));FA=np.array(FA)[np.random.default_rng(5).permutation(len(FA))[:1000]]
# ---------------------------------------------------------------- erdő: ESA WorldCover 10 m, a famező aránya a rácscellában
def erdo():
    ut=MM+"/erdo.npz"
    if os.path.exists(ut):q=np.load(ut);return q["e"],q["o"]
    import tifffile,io
    class Tav(io.RawIOBase): # távoli fájl olvasása darabonként
        def __init__(s,u):s.u,s.p,s.b=u,0,{};s.n=int(urllib.request.urlopen(urllib.request.Request(u,method="HEAD"),timeout=30).headers["Content-Length"])
        def seekable(s):return True
        def readable(s):return True
        def tell(s):return s.p
        def seek(s,o,w=0):s.p=o if w==0 else s.p+o if w==1 else s.n+o;return s.p
        def readinto(s,m):
            B=1<<18;k=s.p//B
            if k not in s.b:s.b[k]=urllib.request.urlopen(urllib.request.Request(s.u,headers={"Range":"bytes=%d-%d"%(k*B,min(s.n,k*B+B)-1)}),timeout=60).read()
            d=s.b[k][s.p-k*B:][:len(m)];m[:len(d)]=d;s.p+=len(d);return len(d)
    t=tifffile.TiffFile(io.BufferedReader(Tav("https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N45E009_Map.tif"),1<<18)).pages[0]
    R=12000;c0,c1=[int((L0+x/KX-9)*R) for x in(TX0-200,TX0+TC*TW+200)];r0,r1=[int((48-(A0-z/KY))*R) for z in(TZ0-200,TZ0+TC*TH+200)];S=t.tilewidth;O=np.zeros((r1-r0,c1-c0),np.uint8);n=math.ceil(t.imagewidth/S)
    for j in range(r0//S,r1//S+1):
        for i in range(c0//S,c1//S+1):
            k=j*n+i;fh=t.parent.filehandle;fh.seek(t.dataoffsets[k]);q=t.decode(fh.read(t.databytecounts[k]),k)[0].squeeze();y0,x0=j*S,i*S;a0,a1,b0,b1=max(r0,y0),min(r1,y0+S),max(c0,x0),min(c1,x0+S)
            if a1>a0 and b1>b0:O[a0-r0:a1-r0,b0-c0:b1-c0]=q[a0-y0:a1-y0,b0-x0:b1-x0]
    np.savez_compressed(ut,e=O,o=[r0,c0]);return O,[r0,c0]
EO,(er,ec)=erdo();EF=((EO==10)*1.+(EO==20)*.5).astype("f4")
def erdor(X,Z,m): # simított arány m méteres ablakban
    q=gaussian_filter(EF,[m/9.3/2.4,m/6.5/2.4]);c=((L0+X/KX-9)*12000-ec);r=((48-(A0-Z/KY))*12000-er);return map_coordinates(q,[r-.5,c-.5],order=1,mode="nearest")
ke,te=erdor(X,Z,20),erdor(XT,ZT,110);print("erdő aránya: közel %.2f, távol %.2f"%(ke[kd>0].mean(),te[td>0].mean()))
# ---------------------------------------------------------------- kiírás
K="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_";N5=round(HB/5);S5=np.linspace(0,n,N5,endpoint=False);w3=np.r_[b,b[:1]];y3=np.r_[y,y[:1]]
pt=np.round(np.c_[np.interp(S5,np.arange(n+1),w3[:,0]),np.interp(S5,np.arange(n+1),w3[:,1]),np.interp(S5,np.arange(n+1),y3)]*100).astype(int);ts=""
for a,c in zip(pt,pt[1:]):
    for v_ in(c-a)[:2]:ts+=K[(int(v_)+2048)//64]+K[(int(v_)+2048)%64]
    dy=int(c[2]-a[2]);assert abs(dy)<2048;ts+=K[(dy+2048)//64]+K[(dy+2048)%64]
json.dump({"leiras":"A Garda-tavi pálya középvonala a valódi úton, méterben, 5 méterenként, zárt kör, menetirányban, az első pont a rajtvonal. pontok: [x kelet, y dél, z fel a tó szintje fölött]; Unrealben 100-zal szorozva, tengelycsere nélkül helyes. alagutak, hidak: [kezdet, vég] méterben a rajttól. Szakaszverseny (garda-rovid): ugyanez az út, a rajttól 10190 méterig.",
 "kozep":[A0,L0],"to_tengerszint_m":TO,"hossz_m":round(HB,1),"forras":"© OpenStreetMap contributors, Overture Maps Foundation "+KIAD+", ODbL 1.0; magasság: Terrain Tiles","alagutak":[[int(q[0]),int(q[1])] for q in al],"hidak":[[int(q[0]),int(q[1])] for q in hi],
 "pontok":[[a/100,b/100,c/100] for a,b,c in pt.tolist()]},open(GY+"/tracks/valodi-garda.json","w"),ensure_ascii=False,separators=(",",":"))
par=lambda l:"["+",".join("[%d,%d]"%q for q in l)+"]"
open(GY+"/lib/garda-adat.js","w").write(f'''/* Circuito del Garda: a valódi út pontjai 5 méterenként, az alagutak és hidak helye, a szurdok patakja. Ez a fájl adatbázis, a játék kódjától külön áll.
   © OpenStreetMap contributors, Overture Maps Foundation — Open Database License 1.0 (https://opendatacommons.org/licenses/odbl/1-0/). Magasság: Terrain Tiles (Copernicus DEM, EU-DEM).
   Készíti: scripts/props/garda_terep.py. x kelet, z dél, y a tó szintje fölött; kezdőpont: É {A0}°, K {L0}°; s = 0 a rajtvonal. */
export const HOSSZ={HB:.1f},KEZD={json.dumps([int(q) for q in pt[0]])},UT="{ts}";
export const ALAGUT={par(al)},HID={par(hi)};
export const PATAK={json.dumps([[round(float(p),1),round(float(q),1)] for p,q in pa],separators=(",",":"))};
/* assets/tex/garda.bin: közeli és távoli rács (magasság dm, parttávolság fél m; soronként különbség), majd házak [x,z fél m, irány, hossz, szélesség dm, templom] és a távoli falvak pontjai, végül az erdő aránya a két rácson (31-ed) */
export const RACS={{k:{{x:{KX0:.0f},z:{KZ0:.0f},c:{KC:.0f},w:{KW},h:{KH}}},t:{{x:{TX0:.0f},z:{TZ0:.0f},c:{TC:.0f},w:{TW},h:{TH}}},haz:{len(H)},falu:{len(FA)}}};
''')
dl=lambda a,k:np.diff(np.clip(np.round(a*k),-32000,32000).astype(np.int32),axis=1,prepend=0).astype("<i2").tobytes()
B=dl(kh,10)+dl(kd,2)+dl(th,10)+dl(td,2)+np.round(np.c_[H[:,0]*2,H[:,1]*2,H[:,2]*1000,H[:,3]*10,H[:,4]*10,H[:,5]]).astype("<i2").T.tobytes()+np.round(FA*2).astype("<i2").T.tobytes()+b"".join(np.diff(np.round(np.clip(q,0,1)*31).astype(np.int16),axis=1,prepend=0).astype("i1").tobytes() for q in(ke,te))
open(GY+"/assets/tex/garda.bin","wb").write(gzip.compress(B,9,mtime=0))
print("pontok",N5,"adat",os.path.getsize(GY+"/lib/garda-adat.js"),"bin",os.path.getsize(GY+"/assets/tex/garda.bin"),"házak",len(H),"falu",len(FA),"patak",len(pa))
if len(sys.argv)>2 and sys.argv[2].endswith("png"):
    from PIL import ImageDraw
    gz_,gx_=np.gradient(kh,KC);sh=np.clip(.55+(-gx_*.7-gz_*.7)*.45,0,1);im=np.stack([sh*200,sh*210,sh*190],-1);im[kd<0]=[20,50,90];f=5;im=Image.fromarray(im.astype("u1")).resize((KW*f,KH*f));d=ImageDraw.Draw(im);tr=lambda p:[tuple(q) for q in (np.asarray(p)-[KX0,KZ0])/KC*f]
    for q in H:x_,z_=tr([q[:2]])[0];d.rectangle([x_-1,z_-1,x_+1,z_+1],fill=(230,200,150))
    d.line(tr(np.r_[b,b[:1]]),fill=(255,80,40),width=2);d.line(tr(pa),fill=(60,220,255),width=2)
    for p,q in al:d.line(tr(b[p:q+1]),fill=(60,120,255),width=4)
    im.crop((500,600,1700,2000)).save(sys.argv[2])
