"""Grand Prix Nippon — nyomvonal. A valódi Fuji–Hakone–Yokohama–Tokió út (224 km) sorrendje kb. 28 km-re sűrítve, nyílt pálya rajttól célig:
Fujiyoshida (Chureito-pagoda) – Hakone Turnpike – Asi-tó – Hakone-szentély hágója – Yokohama Bay Bridge – Wangan – Rainbow Bridge – Sindzsuku/Sibuja – Aszakusza – tokiói célkapu.
Használat: python nippon_utvonal.py <munkamappa> [kép]  -> ut.npy (x,z,y,s), ut.json. x kelet, z dél, y a Tokiói-öböl fölött (a valódi magasság 0,288-szorosa)."""
import numpy as np, json, sys, math
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter1d
vr=np.random.default_rng(17)
def szerp(A,B,n,a,R=25,elso=1,kesz=None):
    """n hajtű A és B között; a: a szár fele; a szárak nagyjából merőlegesek az AB irányra, de hosszuk, dőlésük, ívük eltér; elso: +1 jobbra indul; kesz: megadott (fél szárak, sugarak, száröszök, S-hajlások) a véletlenek helyett"""
    A,B=np.array(A,float),np.array(B,float);u=(B-A)/np.linalg.norm(B-A);w=np.array([-u[1],u[0]])*elso;h=np.linalg.norm(B-A)
    Rs=[R*vr.uniform(.94,1.2) for _ in range(n)];d=[vr.uniform(6,20) for _ in range(n+1)];ossz=2*sum(Rs)+sum(d[1:n]);t=(h-ossz)/2;t0=t;am=[a*vr.uniform(.78,1.18) for _ in range(n)]
    if kesz:am,Rs,kd,gk=kesz;d=[0,*kd,0];n=len(am);ossz=2*sum(Rs)+sum(kd);t=t0=(h-ossz)/2
    P=[(t0*.2,0)];s=1
    for i in range(n+1):
        b0=-s*am[i-1] if i else -s*a*.1;b1=s*am[i] if i<n else s*a*.1;dt=d[i] if 0<i<n else 0;m=max(3,int(abs(b1-b0)/16));gb=(gk[i-1] if kesz else vr.uniform(-7,7)) if 0<i<n else 0
        for k in np.linspace(0,1,m):P.append((t+dt*k+gb*math.sin(k*math.pi*2),b0+(b1-b0)*k))
        t+=dt
        if i<n:
            r=Rs[i]
            for k in np.linspace(0,math.pi,12)[1:-1]:P.append((t+r-r*math.cos(k),s*(am[i]+r*math.sin(k))))
            t+=2*r
        s=-s
    P.append((h-t0*.2,0));return[tuple(A+u*x+w*y) for x,y in P]
F=.8;PT=[] # F: az alaprajz mértéke
def pt(x,z,y=None,nev=None):PT.append((x*F,z*F,None if y is None else y*F,nev))
def sz(n,a,R=25,elso=1,kesz=None):PT.append(("SZ",n,a,R,elso,kesz))
# Fujiyoshida: széles rajtegyenes a Fudzsi felé, jobb kéz felől a pagoda dombja
pt(-2640,-4590,312,"eleje");pt(-2900,-4408,312);pt(-3300,-4128,311.5);pt(-3700,-3848,310);pt(-4080,-3580,308,"fujiyoshida")
pt(-4330,-3270,304);pt(-4330,-2900,300);pt(-4030,-2650,298);pt(-3600,-2600,302);pt(-3180,-2480,306);pt(-2880,-2180,306);pt(-2560,-1960,303);pt(-2160,-1820,300);pt(-1800,-1540,303);pt(-1640,-1130,302);pt(-1780,-790,300)
# Hakone Turnpike: cseresznyefa-alagút nyugat felé, szemben a Fudzsi
pt(-2080,-600,298,"turnpike");pt(-2430,-540,297);pt(-2760,-420,296);pt(-3100,-350,292,"turnpikevege");pt(-3440,-140,284);pt(-3640,220,275);pt(-3740,640,268)
# Asi-tó: a víz végig bal kéz felől
pt(-3700,1080,265,"ashi");pt(-3520,1540,264.6);pt(-3220,1930,264.6);pt(-2850,2150,264.8);pt(-2480,2130,265);pt(-2330,1900,265);pt(-2480,1620,265.4);pt(-2700,1340,266,"szamuraj");pt(-2740,1060,268);pt(-2520,860,274);pt(-2220,880,282)
# Hakone-szentély hágója
sz(4,86,26,1);pt(-1560,1130,348);pt(-1300,1290,356);pt(-1080,1500,358,"szentely");pt(-900,1720,354);pt(-640,1800,344)
# ereszkedés a tengerhez
# Hakone Turnpike: hét egymás alatti hajtű az őszi erdőben, szárai rövidek és közel vannak egymáshoz
pt(-560,1828,341,"szerpentin");sz(4,96,27,1,([70,64,54,62,52,50,60],[27,25.5,25,26,25,25,28],[7,3,9,4,6,3],[5,-6,4,-5,6,-4]));pt(20,2020,238,"szerpentinvege");pt(300,2120,226);sz(4,100,28,-1);pt(960,2380,140);pt(1180,2520);sz(2,90,30,1);pt(1660,2780,68);pt(1980,2930,40,"part")
# Yokohama Bay Bridge
pt(2360,3010,24);pt(2760,2950,23);pt(3020,2700,31);pt(2980,2400,38,"baybridge");pt(2620,2000,41);pt(2270,1610,36,"baybridgevege");pt(2100,1290,25);pt(2230,970,17,"wangan")
# Wangan-autópálya, Daiba
pt(2560,800,14);pt(2980,780,13);pt(3450,900,13);pt(3920,1010,14);pt(4380,1040,18);pt(4760,900,26);pt(4880,600,33);pt(4760,270,37,"rainbow");pt(4560,-120,38);pt(4380,-510,33,"rainbowvege");pt(4210,-800,22);pt(3900,-940,14);pt(3500,-900,11.5)
# Sindzsuku–Sibuja neonkanyon
pt(3130,-960,11);pt(2930,-1230,11,"neon");pt(2990,-1580,11);pt(3070,-1960,10.6);pt(3140,-2330,10);pt(3190,-2640,9,"neonvege");pt(3270,-2940,7)
# Aszakusza: matsuri
pt(3520,-3140,5.5,"asakusa");pt(3920,-3250,5);pt(4320,-3360,5,"asakusavege");pt(4670,-3330,5);pt(4850,-3060,5)
# célegyenes a Tokiói-torony és az öböl felé
pt(4790,-2740,5,"celegyenes");pt(4700,-2350,5);pt(4600,-1930,5,"cel");pt(4520,-1590,5,"vege")
P=[];nev={}
for i,p in enumerate(PT):
    if p[0]=="SZ":
        a=PT[i-1];b=PT[i+1];P+=[(*q,None) for q in szerp(a[:2],b[:2],*p[1:])]
    else:
        P.append((p[0],p[1],p[2] if p[2] is not None else -1e6 if p[3] else None))
        if p[3]:nev[p[3]]=len(P)-1
X=np.array([p[:2] for p in P],float);C=np.vstack([2*X[0]-X[1],X,2*X[-1]-X[-2]])
def cr(C,m): # centripetális Catmull-Rom, nyílt
    o=[]
    for i in range(1,len(C)-2):
        a,b,c,d=C[i-1],C[i],C[i+1],C[i+2];t=[0]
        for u,v in((a,b),(b,c),(c,d)):t.append(t[-1]+max(1e-3,np.linalg.norm(v-u))**.5)
        k=max(2,int(np.linalg.norm(c-b)/m))
        for q in np.linspace(t[1],t[2],k,endpoint=False):
            A1=(t[1]-q)/(t[1]-t[0])*a+(q-t[0])/(t[1]-t[0])*b;A2=(t[2]-q)/(t[2]-t[1])*b+(q-t[1])/(t[2]-t[1])*c;A3=(t[3]-q)/(t[3]-t[2])*c+(q-t[2])/(t[3]-t[2])*d
            B1=(t[2]-q)/(t[2]-t[0])*A1+(q-t[0])/(t[2]-t[0])*A2;B2=(t[3]-q)/(t[3]-t[1])*A2+(q-t[1])/(t[3]-t[1])*A3;o.append((t[2]-q)/(t[2]-t[1])*B1+(q-t[1])/(t[2]-t[1])*B2)
    o.append(C[-2]);return np.array(o)
def ujra(D,ls):
    s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(D,axis=0),axis=1))];n=int(round(s[-1]/ls));q=np.linspace(0,s[-1],n+1);return np.c_[np.interp(q,s,D[:,0]),np.interp(q,s,D[:,1])]
def tol(D,k):e=2*D[:1]-D[k:0:-1];v=2*D[-1:]-D[-2:-k-2:-1];return np.vstack([e,D,v]) # tükrözött vég
def gorb(D,k=4):
    E=tol(D,k);a=E[k:-k]-E[:-2*k];b=E[2*k:]-E[k:-k];t=np.arctan2(a[:,0]*b[:,1]-a[:,1]*b[:,0],(a*b).sum(1));return t/((np.linalg.norm(a,axis=1)+np.linalg.norm(b,axis=1))/2)
D=ujra(cr(C,3.),2.);G=tol(D,40);D=np.c_[gaussian_filter1d(G[:,0],7),gaussian_filter1d(G[:,1],7)][40:-40]
for _ in range(500):
    k=np.abs(gorb(D));f=gaussian_filter1d(np.clip((k-1/24.)*160,0,1),6)
    if k.max()<1/23.4:break
    E=tol(D,6);D=D+f[:,None]*.25*(E[:-12]+E[12:]-2*D)
D=ujra(D,2.);N=len(D);s=np.arange(N)*(np.linalg.norm(np.diff(D,axis=0),axis=1).mean());L=s[-1]
ks=[];ky=[];j=0;hely={}
for i,p in enumerate(P):
    if p[2] is None:continue
    d=np.linalg.norm(D-np.array(p[:2]),axis=1);d[:max(0,j-5)]=1e9;q=int(np.argmin(d));j=q
    for n,v in nev.items():
        if v==i:hely[n]=round(float(s[q]))
    if p[2]>-1e5:ks.append(s[q]);ky.append(p[2])
y=gaussian_filter1d(PchipInterpolator(ks,ky,extrapolate=True)(s),14,mode="nearest")
lej=np.gradient(y,s);k=np.abs(gorb(D))
from scipy.spatial import cKDTree
t=cKDTree(D);mn=(1e9,0,0)
for i,j in t.query_pairs(43.):
    if abs(i-j)*2.>120:
        d=float(np.linalg.norm(D[i]-D[j]))
        if d<mn[0]:mn=(d,i*2,j*2)
print("hossz",round(L),"max lejtő",round(abs(lej).max(),3),"@",int(np.argmax(abs(lej)))*2,"min sugár",round(1/k.max(),1),"hajtűk",int((np.diff((k>1/34).astype(int))>0).sum()),"legközelebb",mn);print(hely)
m=sys.argv[1];np.save(m+"/ut.npy",np.c_[D,y,s]);json.dump({"L":float(L),"hely":hely},open(m+"/ut.json","w"))
if len(sys.argv)>2:
    from PIL import Image,ImageDraw
    im=Image.new("RGB",(1700,1250),(20,24,30));d=ImageDraw.Draw(im);f=lambda p:((p[0]+4800)*.165,(p[1]+4900)*.13)
    for i in range(0,N-3,3):
        g=max(0,min(1,abs(lej[i])/.10));d.line([f(D[i]),f(D[i+3])],fill=(int(80+175*g),int(230-160*g),90),width=4)
    for nn,v in hely.items():
        i=min(N-1,int(v/2));q=f(D[i]);d.text((q[0]+8,q[1]-6),nn+" %d m/%d"%(v,y[i]),fill=(255,255,160))
    for i in range(N-1):d.point((40+s[i]/L*1600,1240-y[i]*.4),fill=(120,200,255))
    im.save(sys.argv[2])
