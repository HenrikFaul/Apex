"""Gran Premio delle Dolomiti — domborzat. dolomiti_utvonal.py ut.npy-jából: simán kifeszített völgyek és nyergek, erózió, erdőtérkép, valamint a hegytömbök magasságrácsa.
Használat: python dolomiti_terep.py <munkamappa> [kép.png]  -> terep.npy, assets/tex/dolomiti.bin (gzip)"""
import numpy as np, sys, os, gzip, json
from scipy.ndimage import gaussian_filter, distance_transform_edt, zoom, map_coordinates
from scipy.spatial import cKDTree
ITT=os.path.dirname(os.path.abspath(__file__))
X0,Z0,C,W,H=-6400,-5120,20,641,513
_p=np.random.default_rng(3).permutation(256);_p=np.r_[_p,_p,_p[:2]];_g=np.random.default_rng(5).normal(size=(256,3));_g/=np.linalg.norm(_g,axis=1)[:,None]
def zaj(x,y,z=None):
    """gradienszaj -1..1"""
    x=np.asarray(x,float);y=np.asarray(y,float);z=np.zeros_like(x)+.37 if z is None else np.asarray(z,float)
    i,j,k=np.floor(x).astype(int),np.floor(y).astype(int),np.floor(z).astype(int);u,v,w=x-i,y-j,z-k;f=lambda t:t*t*t*(t*(t*6-15)+10);a,b,c=f(u),f(v),f(w);i&=255;j&=255;k&=255;r=0
    for di in(0,1):
        for dj in(0,1):
            for dk in(0,1):
                g=_g[_p[_p[_p[i+di]+j+dj]+k+dk]];r=r+(a if di else 1-a)*(b if dj else 1-b)*(c if dk else 1-c)*(g[...,0]*(u-di)+g[...,1]*(v-dj)+g[...,2]*(w-dk))
    return r*1.6
def fbm(x,y,z=None,o=5,g=.5):
    s=0;a=1;n=0
    for q in range(o):s=s+a*zaj(x*2**q+q*17.3,y*2**q-q*9.1,None if z is None else z*2**q+q*3.7);n+=a;a*=g
    return s/n
def ger(x,y,o=5): # éles gerincek
    s=0;a=1;n=0
    for q in range(o):s=s+a*(1-np.abs(zaj(x*2**q+q*7.7,y*2**q+q*3.1))*2);n+=a;a*=.5
    return s/n
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# ---------- Hegytömbök: név -> középpont, talp, tornyok ----------
# torony: (x,z [a középponthoz], a,b [féltengelyek], elfordulás fok, magasság a talp fölött, alak p, tető: 0 lapos .. 1 csúcsos)
HEGY={
 "tofane":dict(k=(1480,-840),y=235,t=[(-330,30,170,130,10,370,2.6,.35),(-80,-30,190,150,-8,455,2.6,.3),(190,10,170,130,12,500,2.4,.45),(400,60,130,95,-15,360,2.4,.5),(-30,90,430,80,0,210,3,.2),(-480,70,90,80,0,230,2.3,.6)],torm=170),
 "lagazuoi":dict(k=(760,-560),y=238,t=[(20,40,190,95,-14,265,3.4,.08),(-150,-10,100,90,12,225,3,.15),(170,-20,110,95,20,300,2.6,.35)],torm=90),
 "torri":dict(k=(985,385),y=176,t=[(-72,8,25,21,20,104,3,.15),(-34,-6,31,27,-12,138,3.2,.18),(-30,30,18,15,5,92,2.6,.35),(16,6,27,24,30,120,3,.2),(62,14,30,22,-20,74,2.6,.3),(88,-4,14,13,0,52,2.4,.4)],torm=62),
 "gusela":dict(k=(1660,455),y=232,t=[(20,0,50,36,22,232,2.6,.5),(26,2,26,21,22,262,3,.3),(-52,10,58,34,-15,160,2.2,.7),(90,16,52,34,30,128,2.2,.8),(-130,12,48,28,8,112,2.2,.8),(-200,2,40,26,10,136,2.2,.7),(150,34,46,28,25,72,2.2,.7)],torm=110),
 "settsass":dict(k=(-430,-430),y=205,t=[(-190,0,150,95,-12,250,2.6,.3),(40,-20,170,110,6,320,3,.12),(230,30,110,85,20,235,2.6,.4)],torm=120),
 "varella":dict(k=(330,-1560),y=215,t=[(-260,20,190,130,10,330,2.6,.4),(20,-30,210,150,-10,440,2.8,.3),(300,10,170,120,15,360,2.6,.4)],torm=170),
 "sassongher":dict(k=(-1650,-1420),y=150,t=[(10,0,64,54,15,415,2.6,.35),(60,10,120,85,8,330,2.4,.6),(-90,20,110,80,-15,285,2.4,.6),(200,30,120,75,18,255,2.4,.7),(-230,30,120,75,-8,215,2.4,.6),(330,50,80,60,20,170,2.2,.7)],torm=180),
 "cir":dict(k=(-2230,-1200),y=252,t=[(-330,20,38,30,15,205,2.4,.65),(-262,0,46,38,-10,255,2.6,.55),(-190,16,34,28,30,215,2.3,.75),(-118,-6,58,44,5,320,2.6,.5),(-40,14,40,32,-20,270,2.4,.7),(34,-4,62,50,12,350,2.7,.45),(118,16,44,34,-8,290,2.4,.7),(196,0,60,46,20,335,2.6,.5),(280,18,44,36,0,245,2.4,.65),(356,10,60,42,12,205,2.4,.6)],torm=130),
 "sella":dict(k=(-1960,-60),y=268,t=[(-280,-150,210,150,8,300,3.4,.1),(60,-190,230,140,-6,335,3.4,.1),(300,-60,170,170,10,275,3,.15),(-60,40,330,210,0,360,3.6,.08),(10,350,150,92,-6,322,3.8,.05),(-230,260,130,100,14,268,3.2,.15),(230,240,130,100,-10,240,3,.2),(40,0,110,90,0,430,2.8,.35)],torm=150),
 "sassolungo":dict(k=(-3560,980),y=236,t=[(-215,-30,140,105,20,400,2.5,.4),(-60,-10,60,46,-15,335,2.3,.6),(10,8,52,42,20,300,2.2,.75),(190,-10,150,120,-18,475,2.7,.3),(330,20,110,90,-10,350,2.5,.45),(-330,20,90,75,15,235,2.3,.6)],torm=190),
 "marmolada":dict(k=(-1150,2330),y=230,t=[(-520,0,260,170,10,520,2.4,.5),(-150,-40,280,190,-8,690,2.4,.5),(230,-10,290,190,6,740,2.4,.5),(620,40,240,170,-12,560,2.4,.55),(0,-150,560,120,0,330,2.6,.5)],torm=260,ho=1),
 "pelmo":dict(k=(3120,2330),y=150,t=[(-150,0,230,170,-12,610,3.2,.12),(170,20,200,150,15,560,3,.2),(-420,60,140,110,10,330,2.4,.6),(420,70,130,100,-8,300,2.4,.6)],torm=240,ho=.35),
 "civetta":dict(k=(900,3650),y=160,t=[(-420,0,240,140,8,520,2.6,.5),(0,-20,260,150,-5,680,2.8,.4),(400,20,240,140,6,560,2.6,.5)],torm=230,ho=.3),
 "pomagagnon":dict(k=(3250,-1640),y=180,t=[(-420,20,190,90,-6,330,2.6,.5),(-120,0,190,100,5,420,2.6,.5),(200,-10,200,100,-4,460,2.6,.5),(500,20,170,90,8,360,2.6,.5)],torm=170),
 "cristallo":dict(k=(4700,-900),y=220,t=[(-250,0,200,170,20,560,2.6,.4),(120,-30,220,180,-10,690,2.6,.4),(430,20,170,150,12,520,2.4,.5)],torm=230,ho=.4),
 "croda":dict(k=(2830,1300),y=205,t=[(-260,10,130,70,8,240,2.5,.5),(-40,0,150,80,-6,320,2.6,.45),(200,10,140,75,10,285,2.5,.5),(360,30,60,50,0,330,2.6,.4)],torm=140),
 "sorapiss":dict(k=(4750,1250),y=230,t=[(-220,0,220,170,10,560,2.6,.4),(190,20,230,170,-10,620,2.6,.4)],torm=230,ho=.3),
 "catinaccio":dict(k=(-5150,-250),y=230,t=[(0,-380,170,200,0,430,2.5,.5),(30,0,180,210,5,520,2.6,.45),(-10,390,170,190,-5,450,2.5,.5)],torm=230),
 "puez":dict(k=(-1250,-2900),y=230,t=[(-480,0,300,170,5,330,3.4,.1),(80,-20,330,180,-6,390,3.4,.1),(600,20,260,160,8,350,3.2,.2)],torm=200),
}
def ut_tav(ut,x,z,n=1):
    t=cKDTree(ut[:,:2]);d,i=t.query(np.c_[x.ravel(),z.ravel()],k=n);return d.reshape(x.shape),i.reshape(x.shape)
def talp():
    m=sys.argv[1];ut=np.load(m+"/ut.npy");x,z=np.meshgrid(X0+C*np.arange(W),Z0+C*np.arange(H));d,i=ut_tav(ut,x,z)
    # rögzített magasságok: az út sávja, völgytalpak és hegylábak
    fix=np.full(x.shape,np.nan);
    PT=[(3000,-250,-6,150),(2650,-30,16,120),(2300,-520,40,90),(4100,-300,30,120),(3900,-1200,120,150),(2900,-1150,95,150),(3500,600,60,200),(2300,-900,150,150),
        (1750,-280,120,100),(1150,820,120,140),(560,120,165,110),(1450,900,112,90),(400,600,130,160),(-250,250,150,150),(-650,-1150,40,140),(-700,-700,90,110),(-300,-1900,130,140),(-900,-2150,120,160),(-1450,-1900,140,160),
        (-1950,-1000-30,196,60),(-900,-250,120,160),(-1050,250,105,130),(-2700,-1150,215,170),(-3450,-500,190,200),(-4100,300,170,250),(-2850,350,232,80),(-2600,1350,110,200),(-1750,1150,60,190),(-2500,2100,120,300),(-600,1250,36,190),(-100,1450,28,190),
        (500,2050,10,190),(1300,2250,-8,170),(2000,1950,-26,210),(2100,1550,20,130),(2500,2700,0,250),(1050,1250,95,140),(700,950,80,110),(200,350,235,120),(100,600,190,100),(3400,1900,40,200),(3700,900,-30,140)]
    # kifutó völgyek: ezeken folyik el a víz a térképről
    for l in([(3500,-200,-4),(3950,250,-22),(3750,950,-42),(3950,2100,-66),(4200,3500,-90),(4300,5120,-115)],[(-950,-1950,34),(-350,-2250,18),(250,-2700,0),(480,-3900,-28),(700,-5120,-50)],[(420,1560,34),(620,2150,6),(1500,2750,-20),(2150,3500,-45),(2300,5120,-80)],
             [(-3150,-900,176),(-4200,-1450,96),(-5200,-1500,50),(-6400,-1700,10)],[(-2700,1250,140),(-2650,2400,70),(-3100,3700,10),(-3300,5120,-30)]):
        for(ax,az,ay),(bx,bz,by) in zip(l,l[1:]):
            q=np.clip(((x-ax)*(bx-ax)+(z-az)*(bz-az))/((bx-ax)**2+(bz-az)**2),0,1);fix[np.hypot(x-ax-(bx-ax)*q,z-az-(bz-az)*q)<70]=0;m_=np.hypot(x-ax-(bx-ax)*q,z-az-(bz-az)*q)<70;fix[m_]=(ay+(by-ay)*q)[m_]
    for px,pz,py,r in PT:fix[(x-px)**2+(z-pz)**2<r*r]=py
    for n,q in HEGY.items():
        for t in q["t"]:
            a=np.radians(t[4]);u=(x-q["k"][0]-t[0])*np.cos(a)+(z-q["k"][1]-t[1])*np.sin(a);v=-(x-q["k"][0]-t[0])*np.sin(a)+(z-q["k"][1]-t[1])*np.cos(a);b=(u/(t[2]*.9))**2+(v/(t[3]*.9))**2<1;fix[b&(d>70)]=q["y"]
    fix[d<34]=ut[i,2][d<34];per=np.zeros(x.shape,bool);per[[0,-1]]=1;per[:,[0,-1]]=1;fix[per&np.isnan(fix)]=210
    # többrácsos kifeszítés (vékony lemezhez közelítő simítás)
    k=~np.isnan(fix);h=fix.copy();_,ix=distance_transform_edt(~k,return_indices=True);h=h[ix[0],ix[1]]
    for sg in(40,24,14,8,5,3,2,1.2):
        for _ in range(60 if sg<9 else 25):h=gaussian_filter(h,sg,mode="nearest");h[k]=fix[k]
    h=gaussian_filter(h,1.1);return ut,x,z,d,i,h
def reszlet(x,z,h,d):
    k=sm(40,420,d);wx,wz=x+90*fbm(x*.0016,z*.0016,o=3),z+90*fbm(x*.0016+9,z*.0016,o=3);r=ger(wx*.0021,wz*.0021,5)
    return h+k*((62+150*sm(900,3200,d))*(r-.28)+34*fbm(x*.0009+3,z*.0009,o=3))+sm(18,120,d)*(9*fbm(x*.0085,z*.0085,o=4)+3.2*zaj(x*.03,z*.03))
def erozio(h,z,n=7,K=.055):
    """folyóvölgyek: lefolyástalan mélyedések nélküli vízgyűjtő, mederbevágás a vízgyűjtő gyökével (40 m-es rácson); z: az út sávja, amely nem mozdul"""
    import heapq
    g=h[::2,::2].copy();zz=z[::2,::2].ravel();A,B=g.shape;h0=g.copy();SZ=[(a,b) for a in(-1,0,1) for b in(-1,0,1) if a or b]
    for _ in range(n):
        q=g.ravel().tolist();rec=list(range(A*B));kesz=bytearray(A*B);hp=[];sor=[]
        for i in range(A*B):
            y,x=divmod(i,B)
            if y in(0,A-1) or x in(0,B-1):heapq.heappush(hp,(q[i],i));kesz[i]=1
        while hp:
            v,i=heapq.heappop(hp);sor.append(i);y,x=divmod(i,B)
            for a,b in SZ:
                c,d=y+a,x+b
                if 0<=c<A and 0<=d<B:
                    j=c*B+d
                    if not kesz[j]:kesz[j]=1;rec[j]=i;q[j]=max(q[j],v+.01);heapq.heappush(hp,(q[j],j))
        ar=[1.]*(A*B)
        for i in reversed(sor):
            if rec[i]!=i:ar[rec[i]]+=ar[i]
        for i in sor:
            r=rec[i]
            if r!=i and not zz[i]:f=K*ar[i]**.5;q[i]=max((q[i]+f*q[r])/(1+f),q[r]+.05)
        g=np.array(q).reshape(A,B);g=g*.82+gaussian_filter(g,1.)*.18
    k=zoom(g-h0,(h.shape[0]/A,h.shape[1]/B),order=1);return h+gaussian_filter(k,1.2)
def mintavetel(h,x,z):return map_coordinates(h,[(z-Z0)/C,(x-X0)/C],order=1,mode="nearest")
if __name__=="__main__":
    ut,x,z,d,i,h=talp();a=reszlet(x,z,h,d);b=np.minimum(erozio(a,d<60),a+10);h=a+(b-a)*sm(30,140,d)
    uy=ut[i,2];h=np.where(d<30,uy-.8,h) # az út sávja
    np.save(sys.argv[1]+"/terep.npy",h)
    gx,gz=np.gradient(h,C);lej=np.hypot(gx,gz);L=ut[-1,3]
    # erdő: a fahatár alatt, meredek részeken is; a rétek a falvak és a hágók körül
    n=fbm(x*.0042,z*.0042,o=4);fh=205+45*fbm(x*.001+7,z*.001,o=3);e=sm(fh+28,fh-34,h)*sm(-.26,.10,n+.32*sm(.1,.42,lej))
    for px,pz,r in((2850,-450,420),(-950,-1560,360),(-1150,-950,240),(-1950,-780,260),(-2300,-760,260),(-3000,300,420),(-2100,650,320),(-1150,510,220),(1180,1780,170),(1750,800,330),(1650,1250,170),(2000,1950,240),(700,-250,220)):e*=.10+.90*sm(r*.72,r*1.35,np.hypot(x-px,z-pz))
    for q in HEGY.values():
        for t in q["t"]:
            a=np.radians(t[4]);u=(x-q["k"][0]-t[0])*np.cos(a)+(z-q["k"][1]-t[1])*np.sin(a);v=-(x-q["k"][0]-t[0])*np.sin(a)+(z-q["k"][1]-t[1])*np.cos(a);e*=sm(1.15,1.75,np.hypot(u/t[2],v/t[3]))
    e=np.clip(e,0,1);np.save(sys.argv[1]+"/erdo.npy",e)
    q=np.round((h+200)*20).astype(np.int32);dq=np.diff(np.c_[np.zeros((H,1),int),q],axis=1);dq[1:,0]=np.diff(q[:,0]);dq=dq.astype(np.int16)
    b=(dq.view(np.uint8).reshape(H,W,2));o=b[...,0].tobytes()+b[...,1].tobytes()+np.round(e*255).astype(np.uint8).tobytes();p=os.path.join(ITT,"..","..","assets","tex","dolomiti.bin");open(p,"wb").write(gzip.compress(o,9,mtime=0));print("dolomiti.bin",os.path.getsize(p),"magasság",h.min(),h.max())
    if len(sys.argv)>2:
        from PIL import Image
        nx,nz=-gz,-gx;s=np.clip((nx*-.6+nz*-.5+.62)/np.sqrt(nx**2+nz**2+1),0,1);g=np.stack([(70+h*.45)*s*1.3,(95+h*.4)*s*1.3,(60+h*.4)*s*1.3],-1);g=g*(1-.55*e[...,None]);g[d<14]=(255,80,60)
        for n,q in HEGY.items():
            for t in q["t"]:
                aa=np.radians(t[4]);u=(x-q["k"][0]-t[0])*np.cos(aa)+(z-q["k"][1]-t[1])*np.sin(aa);v=-(x-q["k"][0]-t[0])*np.sin(aa)+(z-q["k"][1]-t[1])*np.cos(aa);r=(u/t[2])**2+(v/t[3])**2;g[(r<1)]=g[r<1]*.3+np.array((225,215,200))*.7*(.6+t[5]/1500)
        Image.fromarray(np.clip(g,0,255).astype(np.uint8)).resize((1600,1280)).save(sys.argv[2])
