"""Garda: a távoli hegyek a mért domborzatból, készre sütve: alkalmazkodó háromszögháló, domborzati normálkép és felszínkép.
Használat: python -I garda_hegy.py <a garda_terep.py munkamappája>     (kell: numpy, scipy, shapely, pyarrow, Pillow)
-> assets/tex/garda-hegy.bin (gzip), garda-hegy-n.webp, garda-hegy.webp
Domborzat: Terrain Tiles (Copernicus DEM / EU-DEM). Felszínborítás: ESA WorldCover 2021 v200, CC BY 4.0. Partvonal: © OpenStreetMap contributors, Overture Maps Foundation (ODbL 1.0).
Rendszer, mint a garda_terep.py-ban: x kelet, z dél, y a tó szintje (65 m) fölött."""
import numpy as np,sys,os,math,gzip,re,concurrent.futures as cf,urllib.request
from scipy.ndimage import gaussian_filter,map_coordinates,zoom
from scipy.spatial import Delaunay,cKDTree
import shapely,pyarrow.parquet as pq
from PIL import Image
MM=sys.argv[1];GY=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","..")
L0,A0,TO=10.79,45.79,65.;R_=math.pi/180;E_=1-.00669438*math.sin(A0*R_)**2;KX,KY=R_*6378137/math.sqrt(E_)*math.cos(A0*R_),R_*6378137*(1-.00669438)/E_**1.5
m=lambda p:np.c_[(p[:,0]-L0)*KX,-(p[:,1]-A0)*KY]
X0,Z0,SZ,NN,NC=-12160.,-13000.,27200.,2048,1024
def csempe(Z,x,y):
    f=f"{MM}/t/{Z}_{x}_{y}.png"
    if not os.path.exists(f):
        for i in range(4):
            try:open(f,"wb").write(urllib.request.urlopen(f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png",timeout=20).read());break
            except Exception:
                os.path.exists(f) and os.remove(f)
                if i==3:raise
    q=np.asarray(Image.open(f).convert("RGB")).astype(float);return q[...,0]*256+q[...,1]+q[...,2]/256-32768
def dem(X,Z,z):
    n=2**z*256;la=A0-Z/KY;x=(L0+X/KX+180)/360*n;y=(1-np.arcsinh(np.tan(np.radians(la)))/math.pi)/2*n
    tx=range(int(x.min()//256),int(x.max()//256)+1);ty=range(int(y.min()//256),int(y.max()//256)+1);G=np.zeros((len(ty)*256,len(tx)*256));l=[(a,b) for a in tx for b in ty]
    with cf.ThreadPoolExecutor(16) as e:
        for (a,b),t in zip(l,e.map(lambda q:csempe(z,*q),l)):G[(b-ty[0])*256:(b-ty[0]+1)*256,(a-tx[0])*256:(a-tx[0]+1)*256]=t
    return map_coordinates(G,[y-ty[0]*256-.5,x-tx[0]*256-.5],order=1,mode="nearest")
c=X0+(np.arange(NN)+.5)*SZ/NN;d=Z0+(np.arange(NN)+.5)*SZ/NN;X,Z=np.meshgrid(c,d);H=gaussian_filter(dem(X,Z,13),.7)-TO
to=max((shapely.from_wkb(r["geometry"]) for r in pq.read_table(MM+"/viz.parquet",columns=["geometry"]).to_pylist()),key=lambda g:g.area if g.geom_type=="Polygon" else 0)
top=shapely.Polygon(m(np.array(to.exterior.coords)));shapely.prepare(top);VIZ=shapely.contains_xy(top,X,Z);H=np.where(VIZ,-30,np.maximum(H,1))
px=SZ/NN;Hs=np.where(VIZ,0,H)
# ---------------- normálkép: a domborzat, a meredek részeken apró sziklaredőkkel
rng=np.random.default_rng(3)
def zaj(n,okt=4):
    s=np.zeros((NN,NN));a=1.
    for i in range(okt):
        k=max(2,int(n*2**i));q=rng.random((k+3,k+3));s+=a*zoom(q,(NN+2*NN/k)/(k+3)*1.02,order=3)[:NN,:NN] if k<NN//2 else a*zoom(q,2.1,order=1)[:NN,:NN];a*=.55
    return (s-s.mean())/s.std()
gz,gx=np.gradient(Hs,px);mer=np.hypot(gx,gz);redo=(np.abs(zaj(90))*-9*np.clip((mer-.45)/.6,0,1));gz,gx=np.gradient(Hs+redo,px)
gx*=1.12;gz*=1.12;l=np.sqrt(gx*gx+gz*gz+1);n=np.stack([-gx/l,1/l,-gz/l],-1);im=np.stack([n[...,0]*.5+.5,n[...,2]*.5+.5,np.full_like(l,.5)],-1)
Image.fromarray((im*255+.5).astype(np.uint8)).save(GY+"/assets/tex/garda-hegy-n.webp",quality=90,method=6)
# ---------------- felszínkép: famező, rét, szikla, falu a valódi helyén; a völgyek alján kevesebb ég látszik
q=np.load(MM+"/erdo.npz");EO,(er,ec)=q["e"],q["o"]
def oszt(o,s=1.):return map_coordinates(gaussian_filter((EO==o).astype("f4"),s),[(48-(A0-Z/KY))*12000-er-.5,(L0+X/KX-9)*12000-ec-.5],order=1,mode="nearest")
fa,bok,ret,szan,haz,kop=(oszt(o) for o in(10,20,30,40,50,60));sz=np.maximum(1e-3,fa+bok+ret+szan+haz+kop)
A,B,C=zaj(24),zaj(160,3),zaj(60);ma=np.clip(H/1700,0,1)[...,None]
s=lambda *v:np.array(v,"f4")
erdo=s(.036,.055,.020)*(1-ma)+s(.046,.056,.030)*ma;erdo=erdo*(1+.30*np.clip(B,-1.5,1.5)[...,None])+s(.030,.016,.002)*np.clip(A,0,1.6)[...,None]   # helyenként rozsdás lomberdő
reti=(s(.150,.150,.058)*(1-ma)+s(.200,.172,.085)*ma)*(1+.16*np.clip(C,-1.5,1.5)[...,None])
k=lambda a:(a/sz)[...,None]
szin=erdo*k(fa)+(erdo*.55+reti*.45)*k(bok)+reti*k(ret)+s(.125,.128,.052)*k(szan)*(1+.2*C[...,None])+s(.200,.160,.120)*k(haz)*(1+.35*np.clip(B,-1,1.5)[...,None])+s(.300,.280,.245)*k(kop)
szk=np.clip((mer+.10*C-.80)/.55,0,1)[...,None]*(1-.55*k(fa)*np.clip(1.5-mer,0,1)[...,None]);reteg=1+.22*np.sin(H/17+2.2*A)[...,None]
szin=szin*(1-szk)+s(.290,.268,.232)*reteg*(1+.16*np.clip(B,-1.5,1.5)[...,None])*szk
ao=np.ones_like(H)
for r,e in((4,.30),(14,.42),(45,.40)):b=gaussian_filter(Hs,r);ao*=1-e*np.clip((b-Hs)/(r*px*.30),-.35,1)
szin=np.clip(szin*np.clip(ao,.42,1.25)[...,None],0,1);szin=np.where(VIZ[...,None],s(.05,.07,.06),szin)
Image.fromarray((szin**(1/2.2)*255+.5).astype(np.uint8)).resize((NC,NC),Image.LANCZOS).save(GY+"/assets/tex/garda-hegy.webp",quality=88,method=6)
# ---------------- háló: 1280 m-es táblák, csak annyi ponttal, amennyi a formához kell
S=1280;G=64;cel=S/G;ut=cKDTree(np.load(MM+"/vonal.npz")["b"]);ki=[];osszes=0
mint=lambda x,z:map_coordinates(H,[(z-Z0)/px-.5,(x-X0)/px-.5],order=1,mode="nearest")
g=np.arange(G+1);GX,GZ=np.meshgrid(g,g);el=np.zeros((G+1,G+1),bool);el[[0,-1]]=1;el[:,[0,-1]]=1
def turo(d):return min(13.,max(3.5,d*.0026))
def szel(h,t): # a szomszéd tábla ugyanezt kapja: a közös él pontjai egyeznek
    j=[0,G];v=[(0,G)]
    while v:
        a,b=v.pop();u=np.arange(a,b+1);e=np.abs(h[a:b+1]-(h[a]+(h[b]-h[a])*(u-a)/(b-a)));i=int(e.argmax())
        if e[i]>t or b-a>32:
            i=i if e[i]>t else (b-a)//2;j.append(a+i);v+=[(a,a+i),(a+i,b)]
    return sorted({*j})
for i in range(20):
    for j in range(21):
        x0,z0=-11520+i*S,-12800+j*S;h=mint(x0+GX*cel,z0+GZ*cel)
        if h.max()<0:continue
        t=turo(max(0,ut.query([x0+S/2,z0+S/2])[0]-S*.7));P=set()
        te=lambda x,z:turo(max(0,ut.query([x,z])[0]-S*.5))
        for a in szel(h[0],te(x0+S/2,z0)):P.add((a,0))
        for a in szel(h[-1],te(x0+S/2,z0+S)):P.add((a,G))
        for a in szel(h[:,0],te(x0,z0+S/2)):P.add((0,a))
        for a in szel(h[:,-1],te(x0+S,z0+S/2)):P.add((G,a))
        for a in(16,32,48):
            for b in(16,32,48):P.add((a,b))
        for kor in range(14):
            p=np.array(sorted(P));D=Delaunay(p);f=D.find_simplex(np.c_[GX.ravel(),GZ.ravel()]);T=D.transform[f];q=np.c_[GX.ravel(),GZ.ravel()]-T[:,2];w=np.einsum("ijk,ik->ij",T[:,:2],q);w=np.c_[w,1-w.sum(1)]
            v=h[p[:,1],p[:,0]];e=np.abs((v[D.simplices[f]]*w).sum(1)-h.ravel());e[el.ravel()]=0;e[f<0]=0
            if e.max()<t:break
            o=np.lexsort((-e,f));elso=np.r_[True,np.diff(f[o])>0];uj=o[elso];uj=uj[e[uj]>t]
            for u in uj:P.add((int(GX.ravel()[u]),int(GZ.ravel()[u])))
        tri=D.simplices.copy();a,b,cc=(p[tri[:,k_]] for k_ in range(3));fo=(b[:,0]-a[:,0])*(cc[:,1]-a[:,1])-(b[:,1]-a[:,1])*(cc[:,0]-a[:,0]);tri[fo>0]=tri[fo>0][:,[0,2,1]] # fölfelé néző körüljárás (x kelet, z dél)
        tri=tri[(fo!=0)&(v[tri].max(1)>-20)]
        # szoknya: a tábla pereme lefelé, a szomszédos (közeli) terep és a háló közti rések ellen
        pt=[[*q] for q in p.tolist()];y=v.tolist();ix=tri.tolist()
        for felt,rend,ford in((p[:,1]==0,0,0),(p[:,1]==G,0,1),(p[:,0]==0,1,1),(p[:,0]==G,1,0)):
            l=np.where(felt)[0];l=l[np.argsort(p[l,rend])];o=len(pt)
            for q in l:pt.append([*p[q]]);y.append(y[q]-45)
            for k_ in range(len(l)-1):
                a,b,c0,c1=int(l[k_]),int(l[k_+1]),o+k_,o+k_+1
                if max(y[a],y[b])<0:continue
                ix+=[[a,b,c0],[b,c1,c0]] if not ford else [[a,c0,b],[b,c0,c1]]
        osszes+=len(ix);ki.append((i,j,np.array(pt),np.array(y),np.array(ix)))
b=open(GY+"/assets/tex/garda.bin","rb").read();R=re.search(r"RACS=\{k:\{[^}]*w:(\d+),h:(\d+)\},t:\{[^}]*w:(\d+),h:(\d+)\},haz:(\d+),falu:(\d+)",open(GY+"/lib/garda-adat.js").read());kw,kh,tw,th,nh,nf=map(int,R.groups())
f=np.frombuffer(gzip.decompress(b),"<i2",nf*2,(kw*kh+tw*th)*4+nh*12)*.5;fy=mint(f[:nf],f[nf:])
be=[np.array([len(ki)],"<i2")]+[np.array([i,j,len(p),len(ix)],"<i2") for i,j,p,y,ix in ki]
for k_ in range(3):be+=[np.diff(np.round(p[:,0]if k_==0 else p[:,1]if k_==2 else y*10).astype(int),prepend=0).astype("<i2") for i,j,p,y,ix in ki]
be+=[np.diff(ix.ravel(),prepend=0).astype("<i2") for *_,ix in ki]+[np.round(fy*10).astype("<i2")]
open(GY+"/assets/tex/garda-hegy.bin","wb").write(gzip.compress(b"".join(q.tobytes() for q in be),9,mtime=0))
print("tábla",len(ki),"háromszög",osszes,"pont",sum(len(q[2]) for q in ki),"| KB",[os.path.getsize(GY+"/assets/tex/garda-hegy"+q)//1024 for q in(".bin","-n.webp",".webp")])
if len(sys.argv)>2: # próbakép: a felszín a délutáni nappal
    s_=np.array([-.75,.42,.35]);s_/=np.linalg.norm(s_);v=np.clip(n@s_,0,1)[...,None]*3.2*np.array([1.15,.92,.70])+.55*np.array([.7,.9,1.2])
    Image.fromarray((np.clip(szin*v,0,1)**(1/2.2)*255).astype(np.uint8)).resize((1024,1024)).save(sys.argv[2])
