"""Gran Premio delle Dolomiti — nyomvonal. A valódi hathágós kör (129 km) alakja és sorrendje kb. 22 km-re sűrítve.
Használat: python dolomiti_utvonal.py <munkamappa>  -> ut.npy (x,z,y,s), ut.json (nevezetes helyek méterben)
x kelet, z dél, y a cortinai rajt fölött méterben. A szerpentinek párhuzamos szárakból és félkörökből állnak."""
import numpy as np, json, sys, math
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter1d
F=.9 # az alaprajz és a magasság közös kicsinyítése (a hajtűk sugara nem változik)
vr=np.random.default_rng(11)
def szerp(A,B,n,a,R=25,elso=1):
    """n hajtű A és B között; a: a szár fele; a szárak nagyjából merőlegesek az AB irányra, de hosszuk, dőlésük, ívük eltér; elso: +1 jobbra indul"""
    A,B=np.array(A,float),np.array(B,float);u=(B-A)/np.linalg.norm(B-A);w=np.array([-u[1],u[0]])*elso;h=np.linalg.norm(B-A)
    Rs=[R*vr.uniform(.94,1.2) for _ in range(n)];d=[vr.uniform(6,20) for _ in range(n+1)];ossz=2*sum(Rs)+sum(d[1:n]);t=(h-ossz)/2;t0=t;P=[(t0*.2,0)];s=1;am=[a*vr.uniform(.78,1.18) for _ in range(n)]
    for i in range(n+1):
        b0=-s*am[i-1] if i else -s*a*.1;b1=s*am[i] if i<n else s*a*.1;dt=d[i] if 0<i<n else 0;m=max(3,int(abs(b1-b0)/16));gb=vr.uniform(-7,7) if 0<i<n else 0
        for k in np.linspace(0,1,m):P.append((t+dt*k+gb*math.sin(k*math.pi*2),b0+(b1-b0)*k))
        t+=dt
        if i<n:
            r=Rs[i]
            for k in np.linspace(0,math.pi,12)[1:-1]:P.append((t+r-r*math.cos(k),s*(am[i]+r*math.sin(k))))
            t+=2*r
        s=-s
    P.append((h-t0*.2,0));return[tuple(A+u*x+w*y) for x,y in P]
# (név, x, z, y) és a szakaszok
PT=[]
def pt(x,z,y=None,nev=None):PT.append((x*F,z*F,None if y is None else y*F,nev))
def sz(n,a,R=25,elso=1,vege=None):PT.append(("SZ",n,a,R,elso))
pt(3380,-616,0,"rajt");pt(3040,-525);pt(2700,-434,6,"varosveg");pt(2440,-300);pt(2230,-60);sz(2,62,26,1);pt(1900,190);pt(1640,215,None,"torri");pt(1420,110);sz(1,60,28,-1);pt(1130,30);pt(930,-90,214,"falzarego");pt(770,-150);pt(640,-330,238,"valparola");pt(560,-470);pt(330,-640)
sz(2,80,27,1);pt(60,-960);pt(-190,-1290);pt(-470,-1630);pt(-760,-1840,62);pt(-1000,-1800,56,"badia");pt(-1160,-1560,58);pt(-1150,-1260);pt(-1290,-980,86,"corvara");pt(-1520,-860)
sz(5,92,26,1);pt(-2130,-900);pt(-2420,-900);pt(-2560,-800,222,"gardena");pt(-2800,-620);pt(-3090,-420,190);pt(-3230,-220);pt(-3400,60);pt(-3440,260,246,"sella");pt(-3370,480);sz(2,80,26,-1);pt(-3160,860);pt(-2960,960,184)
sz(1,70,30,-1);pt(-2560,830);pt(-2400,740,246,"pordoi");pt(-2230,700);sz(5,92,26,1);pt(-1720,660);pt(-1500,560);pt(-1300,560,104,"arabba");pt(-1050,650);pt(-700,700);pt(-330,850);pt(60,960);pt(360,1140);pt(560,1440,54);pt(860,1690);pt(1130,1880,64,"colle");pt(1380,1960);pt(1610,1850,50);pt(1730,1650)
sz(6,84,25,-1);pt(1860,1130);pt(1900,960);pt(2010,830,244,"giau");pt(2180,690);sz(3,84,26,1);pt(2480,330);pt(2700,220);pt(2860,90,None,"pocol");pt(2990,-60);pt(3230,-120);pt(3500,-110);pt(3760,-190,8);pt(3890,-380,1.5);pt(3850,-590,0);pt(3680,-680,0)
P=[];mag=[];nev={}
for i,p in enumerate(PT):
    if p[0]=="SZ":
        a=PT[i-1];b=PT[i+1];P+=[(*q,None) for q in szerp(a[:2],b[:2],*p[1:])]
    else:
        P.append((p[0],p[1],p[2] if p[2] is not None else -1e6 if p[3] else None))
        if p[3]:nev[p[3]]=len(P)-1
P=[(p[0],p[1],p[2] if len(p)>2 else None) for p in P];n=len(P);X=np.array([p[:2] for p in P],float);C=np.vstack([X,X[:1]])
def cr(C,m): # centripetális Catmull-Rom, zárt
    o=[];ix=[];K=len(C)-1
    for i in range(K):
        a,b,c,d=C[(i-1)%K],C[i],C[(i+1)%K],C[(i+2)%K];t=[0]
        for u,v in((a,b),(b,c),(c,d)):t.append(t[-1]+max(1e-3,np.linalg.norm(v-u))**.5)
        ix.append(len(o));k=max(2,int(np.linalg.norm(c-b)/m))
        for q in np.linspace(t[1],t[2],k,endpoint=False):
            A1=(t[1]-q)/(t[1]-t[0])*a+(q-t[0])/(t[1]-t[0])*b;A2=(t[2]-q)/(t[2]-t[1])*b+(q-t[1])/(t[2]-t[1])*c;A3=(t[3]-q)/(t[3]-t[2])*c+(q-t[2])/(t[3]-t[2])*d
            B1=(t[2]-q)/(t[2]-t[0])*A1+(q-t[0])/(t[2]-t[0])*A2;B2=(t[3]-q)/(t[3]-t[1])*A2+(q-t[1])/(t[3]-t[1])*A3;o.append((t[2]-q)/(t[2]-t[1])*B1+(q-t[1])/(t[2]-t[1])*B2)
    return np.array(o),ix
D,ix=cr(C,3.)
def ujra(D,ls,L=None):
    E=np.vstack([D,D[:1]]);s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(E,axis=0),axis=1))];n=int(round(s[-1]/ls));q=np.arange(n)*s[-1]/n;return np.c_[np.interp(q,s,E[:,0]),np.interp(q,s,E[:,1])],s
D,s=ujra(D,2.);D0=D.copy()
def gorb(D,k=4):
    a=D-np.roll(D,k,0);b=np.roll(D,-k,0)-D;t=np.arctan2(a[:,0]*b[:,1]-a[:,1]*b[:,0],(a*b).sum(1));return t/((np.linalg.norm(a,axis=1)+np.linalg.norm(b,axis=1))/2)
# finom hullámzás a hosszú szakaszokon, aztán a túl szoros ívek simítása
r=np.random.default_rng(4);k0=np.abs(gorb(D));N=len(D);S=np.arange(N)*2.;L=N*2.
szel=gaussian_filter1d((k0<.006).astype(float),60,mode="wrap");w=np.clip((szel-.72)/.25,0,1);w[(S<760)|(S>L-420)]=0;w=gaussian_filter1d(w,30,mode="wrap")
hul=sum(a*np.sin(2*np.pi*S/L*round(L/l)+r.uniform(0,6.28)) for a,l in((15,520),(11,310),(5,190)));T=np.roll(D,-3,0)-np.roll(D,3,0);T/=np.linalg.norm(T,axis=1)[:,None];D=D+np.c_[-T[:,1],T[:,0]]*(hul*w)[:,None]
g=np.c_[gaussian_filter1d(D[:,0],5,mode="wrap"),gaussian_filter1d(D[:,1],5,mode="wrap")];D=g
for _ in range(400):
    k=np.abs(gorb(D));f=gaussian_filter1d(np.clip((k-1/23.)*160,0,1),6,mode="wrap")
    if k.max()<1/22.4:break
    D=D+f[:,None]*.5*(np.roll(D,6,0)+np.roll(D,-6,0)-2*D)*.5
D,_=ujra(D,2.);N=len(D);E=np.vstack([D,D[:1]]);s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(E,axis=0),axis=1))];L=s[-1]
# magasság: a megadott pontokhoz legközelebbi úthely, monoton görbe
ks=[];ky=[];j=0
for p in P:
    if p[2] is None:continue
    d=np.linalg.norm(D-np.array(p[:2]),axis=1);d[:max(0,j-5)]=1e9;q=int(np.argmin(d)) if p is not P[0] else 0;j=q;ks.append(s[q]);ky.append(p[2])
maszk=[y>-1e5 for y in ky]
hely={k:round(float(ks[[P[v]is p for p in[x for x in P if x[2] is not None]].index(True)])) for k,v in nev.items()}
ks,ky=np.array(ks)[maszk],np.array(ky,float)[maszk];f=PchipInterpolator(np.r_[ks[-3:]-L,ks,ks[:3]+L],np.r_[ky[-3:],ky,ky[:3]]);y=f(s[:-1]);y=gaussian_filter1d(y,14,mode="wrap")
lej=np.gradient(y,2.);k=np.abs(gorb(D))
# önmagához túl közeli részek
from scipy.spatial import cKDTree
t=cKDTree(D);mn=(1e9,0,0)
for i,j in t.query_pairs(43.):
    q=abs(i-j)*2.;q=min(q,L-q)
    if q>120:
        d=float(np.linalg.norm(D[i]-D[j]))
        if d<mn[0]:mn=(d,i*2,j*2)
print("hossz",round(L),"max lejtő",round(abs(lej).max(),3),"@",int(np.argmax(abs(lej)))*2,"min sugár",round(1/k.max(),1),"hajtűk",int((np.diff((k>1/34).astype(int))>0).sum()),"legközelebb",mn);print(hely)
m=sys.argv[1];np.save(m+"/ut.npy",np.c_[D,y,s[:-1]]);json.dump({"L":L,"hely":hely},open(m+"/ut.json","w"))
if len(sys.argv)>2:
    from PIL import Image,ImageDraw
    W=1700;im=Image.new("RGB",(W,1150),(20,24,30));d=ImageDraw.Draw(im);f=lambda p:((p[0]+3800)*.21,(p[1]+2150)*.21)
    for i in range(0,N,3):
        a,b=f(D[i]),f(D[(i+3)%N]);g=max(0,min(1,abs(lej[i])/.12));d.line([a,b],fill=(int(80+175*g),int(230-160*g),90),width=4)
    for nn,v in hely.items():
        q=f(D[int(v/2)%N]);d.text((q[0]+8,q[1]-6),nn+" %d m/%d"%(v,y[int(v/2)%N]),fill=(255,255,160))
    for i in range(N-1):d.point((40+s[i]/L*1600,1130-y[i]*.8),fill=(120,200,255))
    im.save(sys.argv[2])
