"""Grand Prix Helvetia — nyomvonal. A valódi Grindelwald–Luzern út (120 km) sorrendje és jellege kb. 24 km-re sűrítve, zárt körben:
a luzerni célkapu (0 m) után alagút és erdei emelkedő vezet vissza a grindelwaldi rajthoz.
Használat: python helvetia_utvonal.py <munkamappa> [kép]  -> ut.npy (x,z,y,s), ut.json. x kelet, z dél, y a Vierwaldstätti-tó partja fölött (a valódi szintkülönbség negyede)."""
import numpy as np, json, sys, math
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter1d
F=.9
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
# (x, z, y, név) és a szerpentinek: sz(hajtűk, fél szárhossz, sugár, első irány)
PT=[]
def pt(x,z,y=None,nev=None):PT.append((x*F,z*F,None if y is None else y*F,nev))
def sz(n,a,R=25,elso=1,vege=None):PT.append(("SZ",n,a,R,elso))
# Luzern: célkapu a rakparton, aztán alagút a Pilatus alatt és erdei emelkedő
pt(1500,872,0,"cel0");pt(1300,884,0);pt(1080,930,1.5);pt(900,1060,7);pt(820,1240,17,"alagut");pt(800,1500,36);pt(815,1760,55,"alagutki");pt(850,1900,64);sz(2,84,27,1);pt(960,2330,118);pt(1130,2440);pt(1290,2580,136);pt(1270,2730,144);pt(1120,2790,148)
# Grindelwald: rajt nyugat felé, bal kéz felől az Eiger fala
pt(900,2780,150,"grindelwald");pt(600,2745,150);pt(250,2730,147);pt(-120,2670,138);pt(-420,2520,126);pt(-640,2440,112);sz(1,46,30,1);pt(-900,2650,92);pt(-1200,2790,84)
# Lauterbrunnen: teknővölgy, jobbra a Staubbach
pt(-1600,2900,82);pt(-2050,2925,86,"staubbach");pt(-2500,2950,90,"lauter");pt(-2900,2960,86);pt(-3230,2870,78);pt(-3420,2620,64);pt(-3500,2300,50);pt(-3640,1990,38)
# Brienzi-tó: jobbra a víz, kastély a félszigeten
pt(-3780,1660,33,"interlaken");pt(-3800,1300,32);pt(-3690,980,32);pt(-3730,640,32);pt(-3600,330,33,"iseltwald");pt(-3690,20,33);pt(-3640,-300,32);pt(-3520,-620,32.5,"brienz");pt(-3480,-880,36)
# Brünig
sz(4,88,26,1);pt(-3330,-1560,112);pt(-3260,-1800);pt(-3100,-2040,138);pt(-2860,-2230,143,"brunig");pt(-2600,-2300,136);sz(2,72,27,1);pt(-2180,-2470,92)
# Lungern: balra a tó; Sarnen: jobbra
pt(-1950,-2640,78);pt(-1650,-2720,68);pt(-1300,-2700,66,"lungern");pt(-980,-2630,62);pt(-720,-2520,44);pt(-480,-2450,26);pt(-150,-2420,13,"sarnen");pt(230,-2440,11);pt(560,-2530,10);pt(860,-2560,9,"stansstad")
# Bürgenstock: szerpentin, gerincút a tó fölött, zuhanó lejtő
pt(1060,-2500,14);sz(5,92,25,1);pt(1770,-2330,92);pt(2000,-2210,104);pt(2300,-2120,110,"burgenstock");pt(2620,-2150,109);pt(2860,-2230,104);sz(3,92,26,-1);pt(3420,-2200,46);pt(3680,-2050,26);pt(3850,-1780,9)
# Hergiswil: balra a Pilatus lábának fala, jobbra a tó
pt(3900,-1450,3.5,"hergiswil");pt(3820,-1130,3);pt(3890,-800,3,"galeria");pt(3850,-450,3);pt(3900,-120,4);pt(3860,130,7)
# Luzern: Museggmauer, Seebrücke, Reuss-part, rakpart
pt(3700,300,10,"musegg");pt(3420,360,10);pt(3130,350,6);pt(2960,400,2.5);pt(2900,520,1.2,"seebrucke");pt(2890,660,1.2);pt(2870,790,.6);pt(2760,880,0);pt(2560,900,0,"kapell");pt(2300,890,0);pt(2050,868,0);pt(1780,866,0)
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
szel=gaussian_filter1d((k0<.006).astype(float),60,mode="wrap");w=np.clip((szel-.72)/.25,0,1);XX=D[:,0];ZZ=D[:,1];w[(ZZ>150)&(XX>700)|(XX<-3300)&(ZZ<1800)&(ZZ>-900)|(XX>3500)]=0;w=gaussian_filter1d(w,30,mode="wrap")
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
    W=1700;im=Image.new("RGB",(W,1150),(20,24,30));d=ImageDraw.Draw(im);f=lambda p:((p[0]+4300)*.19,(p[1]+3100)*.17)
    for i in range(0,N,3):
        a,b=f(D[i]),f(D[(i+3)%N]);g=max(0,min(1,abs(lej[i])/.12));d.line([a,b],fill=(int(80+175*g),int(230-160*g),90),width=4)
    for nn,v in hely.items():
        q=f(D[int(v/2)%N]);d.text((q[0]+8,q[1]-6),nn+" %d m/%d"%(v,y[int(v/2)%N]),fill=(255,255,160))
    for i in range(N-1):d.point((40+s[i]/L*1600,1130-y[i]*.8),fill=(120,200,255))
    im.save(sys.argv[2])
