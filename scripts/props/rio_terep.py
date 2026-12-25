"""Grande Prêmio do Rio — a nyomvonal magassága és a domborzat, valódi adatokból.
Bemenet (munkamappa): u1.npy (az Overture úthálózatán számolt, simított nyomvonal, 2 m-es pontok, x kelet / z dél), jel.json (alagutak, hidak végpontjai),
S23/S24_00_W044.tif (Copernicus GLO-30), haz/viz/fold/hasz.parquet (Overture épületek, vizek, földfelszín, földhasználat).
Használat: python rio_terep.py <munkamappa> [kép.png] -> <munkamappa>/ut.npy, ut.json és assets/tex/rio.bin
rio.bin (gzip): magasság (sorkülönbség, két bájtsík), erdő, felszín (0 természetes, 1..127 város, 128..255 strandhomok); rács: X0=-7800, Z0=-7000, 20 m, 861x781"""
import numpy as np, sys, os, gzip, json, pyarrow.parquet as pq, shapely, tifffile
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, gaussian_filter1d, minimum_filter, maximum_filter, map_coordinates, distance_transform_edt, label
from scipy.spatial import cKDTree
ITT=os.path.dirname(os.path.abspath(__file__));m=sys.argv[1]
LA,LO=-22.95,-43.235;KX=111320*np.cos(np.radians(LA));KZ=110750
X0,Z0,C,W,H=-7800,-7000,20,861,781
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
xz=lambda la,lo:((lo-LO)*KX,(LA-la)*KZ)
x,z=np.meshgrid(X0+C*np.arange(W),Z0+C*np.arange(H))
D=np.vstack([tifffile.imread(m+"/S23_00_W044.tif"),tifffile.imread(m+"/S24_00_W044.tif")]).astype(float)
dsm=map_coordinates(D,[(-22-(LA-z/KZ))*3600-.5,(LO+x/KX+44)*3600-.5],order=1,mode="nearest")
def rasz(f,szuro=None,k=2):
    im=Image.new("L",(W*k,H*k));d=ImageDraw.Draw(im);t=pq.read_table(m+"/"+f);g=shapely.from_wkb(t["geometry"].to_pylist())
    if szuro:g=g[[bool(szuro(a,b)) for a,b in zip(t["subtype"].to_pylist(),t["class"].to_pylist())]]
    g=shapely.transform(g,lambda q:np.c_[((q[:,0]-LO)*KX-X0+C/2)/C*k,((LA-q[:,1])*KZ-Z0+C/2)/C*k])
    for q in shapely.get_parts(g):
        if q.geom_type!="Polygon":continue
        d.polygon([tuple(p) for p in q.exterior.coords],fill=255)
        for r in q.interiors:d.polygon([tuple(p) for p in r.coords],fill=0)
    return np.asarray(im).reshape(H,k,W,k).mean((1,3))/255
hz=rasz("haz.parquet");vz=rasz("viz.parquet");strand=rasz("fold.parquet",lambda a,b:a=="sand" or b=="shingle");szikla=rasz("fold.parquet",lambda a,b:a=="rock");erdo=rasz("fold.parquet",lambda a,b:a in("forest","shrub"))
fu=rasz("hasz.parquet",lambda a,b:a in("managed","park","recreation","golf","horticulture","agriculture"))
# víz: csak a tengerszinti nagy tavak és a tenger
l,n=label(vz>.45);nagy=np.bincount(l.ravel());k=(l>0)&(nagy[l]>60)&(dsm<8);viz=k;ki=distance_transform_edt(~viz)*C;be=distance_transform_edt(viz)*C
# talaj: a házak és a fák magassága nélkül
su=gaussian_filter(hz,4);varos=sm(.05,.16,su)
ny=dsm.copy();lap=sm(130,60,dsm)*varos
o1=gaussian_filter(maximum_filter(minimum_filter(ny,9),7),2.2);o2=gaussian_filter(maximum_filter(minimum_filter(ny,3),3),1.3)
t=o2*(1-lap)+o1*lap;t=t*(1-.0)-6*sm(.3,.8,gaussian_filter(erdo,1))*sm(20,60,t)
t=np.where(viz,0,np.maximum(t,1.6+np.minimum(1.6,ki*.02)))
ta=lambda p,a=None:map_coordinates(t if a is None else a,[(p[:,1]-Z0)/C,(p[:,0]-X0)/C],order=1,mode="nearest")
# ---------- az út magassága ----------
u=np.load(m+"/u1.npy");LP=2.;n=len(u);tr=cKDTree(u);s_=np.arange(n)*LP
def hely(la,lo,s0=0,s1=1e9):
    p=np.array(xz(la,lo));d=np.hypot(*(u-p).T);d=np.where((s_>=s0)&(s_<=s1),d,1e9);return float(s_[d.argmin()]),float(d.min())
jel=[]
for nm,a,b in json.load(open(m+"/jel.json")):
    ia,ib=[int(tr.query(q)[1])*2. for q in(a,b)]
    if ib-ia>4000 or ib<=ia:continue
    jel.append([nm,ia,ib])
al=[];hi=[]
for nm,a,b in sorted(jel,key=lambda q:q[1]):
    if nm=="A":
        if al and a-al[-1][1]<60 or al and a<al[-1][1]:al[-1][1]=max(al[-1][1],b)
        else:al.append([a,b])
    elif b-a>45:hi.append([a,b])
print("alagutak",al,"hidak",hi)
y=ta(u);per=lambda a,sg:gaussian_filter1d(a,sg,mode="wrap");y=per(np.minimum(y,per(y,12)+1),14)
fix=np.zeros(n,bool);bel=lambda a,b:(s_>=a)&(s_<=b)
def egyen(a,b,ya=None,yb=None):
    i,j=int(a/2),int(b/2);ya=y[i] if ya is None else ya;yb=y[j] if yb is None else yb;y[i:j+1]=np.linspace(ya,yb,j-i+1);fix[i:j+1]=True
JOA=[q for q in al if 15000<q[0]<19000]
for a,b in al:
    i,j=int(a/2),int(b/2);p,q=y[max(0,i-20):i+3].min(),y[j-3:j+20].min();
    if [a,b] in JOA:p,q=max(p,24),max(q,24)
    egyen(a,b,p,q)
if len(JOA)==2:egyen(JOA[0][1],JOA[1][0])
# a Siqueira Campos felüljárója a Barata Ribeiro fölött
pr=tr.query_pairs(9,output_type="ndarray");pr=pr[(np.abs(pr[:,0]-pr[:,1])>500)&(np.abs(pr[:,0]-pr[:,1])<n-500)];ker=[]
for a,b in pr:
    if not any(abs(a-c[0])<60 for c in ker):ker.append((a,b))
print("keresztezések",[(int(a*2),int(b*2)) for a,b in ker])
kr=[c for c in ker if c[0]*2<6000][0];FA,FB=kr[1]*2.-150,kr[1]*2.+150;fl=6.9*np.where(bel(FA,FB),.5+.5*np.cos(np.pi*np.clip((s_-kr[1]*2.)/150,-1,1)),0)
def lejto(y,g): # a legközelebbi, legfeljebb g meredekségű vonal: az alsó és a felső burkoló közepe
    f,l=np.r_[y,y,y],np.r_[y,y,y].copy()
    for i in range(1,len(f)):f[i]=min(f[i],f[i-1]+g*LP);l[i]=max(l[i],l[i-1]-g*LP)
    for i in range(len(f)-2,-1,-1):f[i]=min(f[i],f[i+1]+g*LP);l[i]=max(l[i],l[i+1]-g*LP)
    return ((f+l)/2)[n:2*n]
y=lejto(y,.105)
y=per(y,9);y=np.maximum(y,3.0)+fl;hi.append([FA+40,FB-40])
print("magasság",y.min(),y.max(),"lejtő %",(np.abs(np.roll(y,-5)-y)/10).max()*100)
ut=np.c_[u,y,s_];np.save(m+"/ut.npy",ut)
# ---------- domborzat ----------
inal=np.zeros(n,bool);inhi=np.zeros(n,bool)
for a,b in al:inal|=bel(a,b)
for a,b in hi:inhi|=bel(a,b)
nyi=np.where(~inal&~inhi)[0];d,i=cKDTree(u[nyi]).query(np.c_[x.ravel(),z.ravel()],k=1);d=d.reshape(x.shape);yy=y[nyi[i]].reshape(x.shape)
suly=np.where(viz,0,1);h=t.copy()
kk=sm(95,24,d)*suly;h=h*(1-kk)+(yy-.8)*kk
# hegycsúcsok visszaélesítve ott, ahol a fák és a simítás ellaposította (Cukorsüveg, Dois Irmãos, Pedra da Gávea)
el=sm(60,160,dsm)*(1-varos)*sm(60,150,d);h=h+(np.maximum(dsm,h)-h)*el
zaj=np.random.default_rng(5).normal(size=h.shape);zj=sum(gaussian_filter(zaj,q)*q*w for q,w in((1.2,1.1),(3,1.6),(7,2.2)));h=h+zj*sm(60,140,d)*sm(30,90,h)*(1-varos)*1.6
part=np.where(strand>.2,1,0);h=np.where((ki>0)&(strand>.15),np.minimum(h,.35+ki*.035),h)
h=np.where(viz,-1.2-np.minimum(20,be*.06),np.maximum(h,np.where(strand>.15,.25,.9)))
gx,gz=np.gradient(h,C);lej=np.hypot(gx,gz)
e=np.maximum(sm(.15,.7,gaussian_filter(erdo,.7)),sm(35,80,h)*(1-varos))*(1-sm(.95,1.45,lej))*(1-sm(.3,.7,szikla)*.9)*(1-.92*varos*sm(120,50,h))
e=np.maximum(e,.22*sm(.3,.8,fu)*sm(40,20,h));e*=(~viz)&(strand<.1);e=np.clip(e,0,1)
f=np.where(strand>.12,128+127*np.clip(gaussian_filter(strand,.5)*1.4,0,1),np.round(127*np.clip(np.maximum(varos,sm(60,25,d)*sm(60,25,h)*(1-sm(.4,.9,gaussian_filter(erdo,1.5))))*(1-.85*sm(.25,.75,fu))*(1-e),0,1)));f=np.where(viz,0,f)
np.savez_compressed(m+"/terep.npz",h=h,e=e,f=f,hz=hz,dsm=dsm,t=t,viz=viz,ki=ki)
q=np.round((h+200)*20).astype(np.int32);dq=np.diff(np.c_[np.zeros((H,1),int),q],axis=1);dq[1:,0]=np.diff(q[:,0]);dq=dq.astype(np.int16);b=dq.view(np.uint8).reshape(H,W,2)
o=b[...,0].tobytes()+b[...,1].tobytes()+np.round(e*255).astype(np.uint8).tobytes()+f.astype(np.uint8).tobytes();p=os.path.join(ITT,"..","..","assets","tex","rio.bin");open(p,"wb").write(gzip.compress(o,9,mtime=0));print("rio.bin",os.path.getsize(p),h.min(),h.max())
# ---------- nevezetes helyek ----------
HE=dict(rajt=(-22.9715,-43.1836,0,1200),leme=(-22.9649,-43.1734,0,3000),ipanema=(-22.9871,-43.2000,5000,9000),leblon=(-22.9875,-43.2215,5000,9500),niemeyer=(-22.9925,-43.2330,8000,11000),vidigal=(-22.9945,-43.2410,8000,13000),conrado=(-23.0,-43.2660,12000,15500),joafel=(-23.0105,-43.2970,18000,21000),gavea=(-22.9790,-43.2310,26000,30000),botanico=(-22.9680,-43.2215,28000,31000),
 castorina=(-22.9664,-43.2370,31000,34000),vista=(-22.9733,-43.2495,33000,38000),boavista=(-22.9657,-43.2773,37000,41500),cascatinha=(-22.9600,-43.2700,40500,43000),paineiras=(-22.9490,-43.2170,48000,52000),teresa=(-22.9290,-43.1890,53000,58000),lapa=(-22.9131,-43.1797,56500,60000),centro=(-22.9080,-43.1765,57500,61000),maua=(-22.8968,-43.1806,59000,62000),vargas=(-22.9045,-43.1900,61000,64000),sapucai=(-22.9080,-43.1978,62000,65000),apoteose=(-22.9135,-43.1962,63000,65500),flamengo=(-22.9331,-43.1745,66000,69500),botafogo=(-22.9440,-43.1812,68000,70500),realgrandeza=(-22.955,-43.1925,69500,72500),siqueira=(-22.966,-43.1868,71000,74000))
hl={};
for k_,v in HE.items():
    q,dd=hely(*v);hl[k_]=round(q);print(k_,round(q),"y",round(float(y[int(q/2)%n]),1),"táv",round(dd))
json.dump(dict(L=n*LP,hely=hl,alag=al,hid=hi,fel=[FA,FB],ker=[[int(a*2),int(b*2)] for a,b in ker]),open(m+"/ut.json","w"))
if len(sys.argv)>2:
    sh=np.clip((gz*.6+gx*.5+.62)/np.sqrt(gx**2+gz**2+1),0,1);g=np.stack([(80+h*.2)*sh*1.3,(105+h*.2)*sh*1.3,(65+h*.2)*sh*1.3],-1);g=g*(1-.5*e[...,None]);v=(f>0)&(f<128);g[v]=(g*.5+90*sh[...,None])[v];g[f>=128]=(235,215,160);g[viz]=(40,110,150)
    im=Image.fromarray(np.clip(g,0,255).astype(np.uint8)).resize((W*2,H*2));dr=ImageDraw.Draw(im);pt=[((p[0]-X0)/C*2,(p[1]-Z0)/C*2) for p in u]
    for a in range(0,n-6,5):dr.line(pt[a:a+6],fill=(255,0,255) if inal[a] else (255,230,0) if inhi[a] else (255,60,40),width=3)
    im.save(sys.argv[2])
