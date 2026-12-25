"""Valódi versenypályák mért nyomvonala, magassága és környéke.
Források: nyomvonal — scripts/props/valos_vonal.json: pályánként a mért középvonal földrajzi koordinátákkal, a rajttól menetirányban
(bacinger/f1-circuits, MIT, © Tomislav Bacinger; illetve © OpenStreetMap contributors, ODbL — a "forras" mező mondja meg, melyik);
domborzat — Terrain Tiles (Mapzen/AWS: SRTM, NED, EU-DEM stb.); felszínborítás — ESA WorldCover 10 m 2021 v200 (CC BY 4.0).
Használat: python valos_palyak.py <gyorsítótár> [pálya ...]
 -> <gyorsítótár>/<id>.json (a lib/valos-adat.js része, l. valos_ossze.py), assets/tex/valos/<id>.bin (gzip: Int16 magasság dm, Uint8 borítás)
SZABÁLY: valódi pálya vonala csak innen jöhet, kézzel rajzolt vonal nem. Ellenőrzés: node scripts/palya-ellenorzes.mjs"""
import json,math,re,numpy as np,sys,os,gzip,urllib.request,base64,concurrent.futures as cf
from PIL import Image
from scipy.interpolate import CubicSpline
from scipy.ndimage import map_coordinates,gaussian_filter,gaussian_filter1d,distance_transform_edt,median_filter,label
ITT=os.path.dirname(os.path.abspath(__file__));Z=14
CEL={'monaco':10} # a rács lépésköze méterben, ahol nem 20
PART={'monaco':50,'singapore':50,'baku':50,'las-vegas':50,'abu-dhabi':60} # itt az OpenStreetMap vízfelületei adják a partvonalat (valos_viz.py); a szám a műhold tévesen víznek vagy partnak látott celláinak borítása
# id: (ismert szintkülönbség m, magasság simítása a pálya mentén m)
P={'spa':(102,30),'silverstone':(11,90),'monza':(13,90),'suzuka':(40,45),'interlagos':(43,32),'cota':(41,35),'zandvoort':(9,40),'red-bull-ring':(64,35),'bahrain':(17,70),'jeddah':(3,300),'melbourne':(3,250),'shanghai':(7,90),'miami':(3,60),'imola':(35,40),'barcelona':(30,45),'montreal':(5,120),'mexico-city':(3,300),'qatar':(5,120),'monaco':(42,18),'las-vegas':(None,60),'abu-dhabi':(4,200),'singapore':(4,200),'baku':(27,45),'hungaroring':(35,40),'le-mans':(None,60),'nurburgring-gt':(None,28),'daytona':(0.6,500)}
P['apex-alpen']=(None,60)
# A sűrű belvárosban a műholdas domborzat a háztetőket méri: Monacóban az út magassága az ismert magassági pontokból (rajttól mért m, tengerszint fölötti m)
MAG={'monaco':[(0,6.5),(150,7),(205,7.5),(300,13),(450,26.5),(600,38),(700,42.5),(800,44.5),(880,44),(1000,39),(1078,36),(1150,31),(1248,24.5),(1368,17),(1440,9.5),(1520,6.5),(1700,6),(1860,5.5),(1960,4),(2058,3),(2200,2.7),(2350,2.8),(2700,2.8),(2930,3.5),(2990,4.5),(3150,5.3)]}
SIK={'singapore','abu-dhabi'} # feltöltött, sík partvidék: a domborzati adat egyenetlensége itt csak ház és fa
# APEX Alpenring: kitalált vonal (m; x kelet, y észak), valódi alpesi terepre fektetve; a helyet az alpen_hely() keresi meg
ALPEN=[(0,0),(300,0),(620,10),(705,-60),(650,-150),(560,-215),(560,-320),(660,-400),(820,-400),(950,-320),(1080,-205),(1200,-220),(1255,-340),(1180,-470),(1030,-560),(880,-600),(765,-680),(720,-800),(600,-865),(440,-800),(330,-690),(200,-660),(90,-740),(-60,-785),(-200,-700),(-262,-560),(-200,-430),(-240,-300),(-330,-200),(-342,-80),(-230,-3)]
HELY=[(47.405,13.62),(47.42,13.65),(47.43,13.70),(47.415,13.68),(47.40,12.90),(47.385,13.46),(47.34,13.38),(47.38,13.40),(47.29,12.78),(47.45,12.42)]
def alpen_hely(T):
    q=np.array(ALPEN,float);q=np.r_[q,q[:1]];c=suru(q,1);L=np.hypot(*np.diff(np.r_[c,c[:1]],axis=0).T).sum();c=(c-c.mean(0))*4350/L;jo=None
    for la,lo in HELY:
        kx,ky=vetit(la)
        for dx in(-600,0,600):
            for dy in(-600,0,600):
                X,Y=np.meshgrid(np.arange(-1100,1101,25)+dx,np.arange(-1100,1101,25)+dy);G,px,py=dem(lo+X/kx,la+Y/ky,T);g=gaussian_filter(map_coordinates(G,[py,px],order=1),1)
                for f in range(0,360,20):
                    a=math.radians(f);r=c@np.array([[math.cos(a),math.sin(a)],[-math.sin(a),math.cos(a)]]);h=gaussian_filter1d(map_coordinates(g,[(r[:,1]+1100)/25,(r[:,0]+1100)/25],order=1),60,mode='wrap');s=np.abs(np.gradient(h));e=max(0,s.max()-.085)*900+abs(np.ptp(h)-52)*.6+s[:300].max()*200
                    if jo is None or e<jo[0]:jo=(e,la,lo,dx,dy,f,np.ptp(h),s.max(),r+[dx,dy])
    print('Alpenring helye',jo[:8]);_,la,lo,*_,r=jo;kx,ky=vetit(la);return [[lo+x/kx,la+y/ky] for x,y in r[::6]]
def vetit(la):
    e2=.00669438;s=math.sin(math.radians(la));return math.radians(6378137/math.sqrt(1-e2*s*s)*math.cos(math.radians(la))),math.radians(6378137*(1-e2)/(1-e2*s*s)**1.5)
def nyers(k,T=None): # a mért vonal méterben (x kelet, y észak), és a középpont
    if k=='apex-alpen':c=np.array(alpen_hely(T))[:,:2];la,lo=c[:,1].mean(),c[:,0].mean()
    else:V=json.load(open(f'{ITT}/valos_vonal.json'))[k];c=np.array(V['p']);la,lo=V['kozep']
    kx,ky=vetit(la);return np.c_[(c[:,0]-lo)*kx,(c[:,1]-la)*ky],la,lo
def suru(p,step):
    if np.allclose(p[0],p[-1]):p=p[:-1]
    q=np.r_[p,p[:1]];t=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T)**.5)];cs=CubicSpline(t,q,bc_type='periodic');u=np.linspace(0,t[-1],60001);x=cs(u);L=np.r_[0,np.cumsum(np.hypot(*np.diff(x,axis=0).T))];return cs(np.interp(np.linspace(0,L[-1],round(L[-1]/step),endpoint=False),L,u))
def gorb(a):
    d1=(np.roll(a,-1,0)-np.roll(a,1,0))/2;d2=np.roll(a,-1,0)-2*a+np.roll(a,1,0);return (d1[:,0]*d2[:,1]-d1[:,1]*d2[:,0])/np.maximum(np.hypot(*d1.T),1e-9)**3
g2=lambda a,s:np.c_[gaussian_filter1d(a[:,0],s,mode='wrap'),gaussian_filter1d(a[:,1],s,mode='wrap')]
def egyenes(p,step): # az OSM töréspontjai között egyenes szakaszok
    q=np.r_[p,p[:1]];L=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))];u=np.linspace(0,L[-1],round(L[-1]/step),endpoint=False);return np.c_[np.interp(u,L,q[:,0]),np.interp(u,L,q[:,1])]
def simit(p,Rmin=9): # a töréspontok lekerekítése a helyük megtartásával (a kétszeres simítás nem húzza befelé az íveket)
    x=egyenes(p,1);b0=None
    for s in(4,6,8,11,15): # csak ott simít erősebben, ahol a sugár kisebb lenne, mint amin az út elfér
        y=g2(x,s);y=y+g2(x-y,s)
        if b0 is None:b0=y
        else:
            m=np.abs(gorb(b0))>1/Rmin
            if not m.any():break
            w=gaussian_filter1d(np.convolve(np.r_[m[-20:],m,m[:20]].astype(float),np.ones(31),'same')[20:-20].clip(0,1),6,mode='wrap')[:,None];b0=b0*(1-w)+y*w
    return b0
def simit_alpen(p,Rmin=13.5):
    b=g2(suru(p,1),7)
    for _ in range(90):
        m=np.abs(gorb(b))>1/Rmin
        if not m.any():break
        w=gaussian_filter1d(np.convolve(np.r_[m[-12:],m,m[:12]].astype(float),np.ones(25),'same')[12:-12].clip(0,1),6,mode='wrap')[:,None];b=b*(1-w)+g2(b,5)*w
    return b
def mx(lo,la):n=2**Z*256;return (lo+180)/360*n,(1-np.arcsinh(np.tan(np.radians(la)))/math.pi)/2*n
def csempe(a,T):
    x,y=a;f=f'{T}/{Z}_{x}_{y}.png'
    if not os.path.exists(f):
        for i in range(4):
            try:b=urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png',timeout=20).read();open(f,'wb').write(b);break
            except Exception:
                if i==3:raise
    im=np.asarray(Image.open(f).convert('RGB')).astype(float);return a,im[...,0]*256+im[...,1]+im[...,2]/256-32768
def dem(LO,LA,T):
    x,y=mx(LO,LA);tx=range(int(x.min()//256),int(x.max()//256)+1);ty=range(int(y.min()//256),int(y.max()//256)+1);G=np.zeros((len(ty)*256,len(tx)*256))
    with cf.ThreadPoolExecutor(12) as e:
        for (a,b),t in e.map(lambda q:csempe(q,T),[(a,b) for a in tx for b in ty]):G[(b-ty[0])*256:(b-ty[0]+1)*256,(a-tx[0])*256:(a-tx[0]+1)*256]=t
    return G,x-tx[0]*256-.5,y-ty[0]*256-.5
def boritas(LO,LA):
    import rasterio
    from rasterio.windows import from_bounds
    out=np.zeros(LO.shape,np.uint8);A=np.floor(LA/3).astype(int)*3;O=np.floor(LO/3).astype(int)*3
    for a,o in {*zip(A.ravel().tolist(),O.ravel().tolist())}:
        n=f"{'N' if a>=0 else 'S'}{abs(a):02d}{'E' if o>=0 else 'W'}{abs(o):03d}";m=(A==a)&(O==o)
        with rasterio.open(f'https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_{n}_Map.tif') as d:
            w=from_bounds(LO[m].min()-.001,LA[m].min()-.001,LO[m].max()+.001,LA[m].max()+.001,d.transform).round_offsets().round_lengths();q=d.read(1,window=w);t=d.window_transform(w);c,r=~t*(LO[m],LA[m]);out[m]=q[np.clip(r.astype(int),0,q.shape[0]-1),np.clip(c.astype(int),0,q.shape[1]-1)]
    return out
def szelesseg(k):
    return float(re.search(r'"%s":\{"label":[^\n]*?"w":([\d.]+)'%k,open(f'{ITT}/../../index.html').read())[1])
def megy(k,T,M=1500):
    CELL=CEL.get(k,20)
    ism,sim=P[k];p,la,lo=nyers(k,T);b=simit(p,szelesseg(k)/2+2.6) if k!='apex-alpen' else simit_alpen(p);kx,ky=vetit(la);n=len(b)
    x0,x1=b[:,0].min()-M,b[:,0].max()+M;y0,y1=b[:,1].min()-M,b[:,1].max()+M;W,H=int((x1-x0)/CELL)+1,int((y1-y0)/CELL)+1
    X,Y=np.meshgrid(x0+np.arange(W)*CELL,y1-np.arange(H)*CELL);G,px,py=dem(lo+X/kx,la+Y/ky,T);res=156543.03*math.cos(math.radians(la))/2**Z
    S=gaussian_filter(G,9/res);tx,ty=mx(lo+b[:,0]/kx,la+b[:,1]/ky);gx,gy=mx(lo+X[0,0]/kx,la+Y[0,0]/ky);h=map_coordinates(S,[ty-gy+py[0,0],tx-gx+px[0,0]],order=1);h=gaussian_filter1d(h,sim,mode='wrap')
    if k in MAG:m=np.array(MAG[k],float);h=gaussian_filter1d(np.interp(np.arange(n),m[:,0],m[:,1],period=n),22,mode='wrap')
    c=np.ptp(h);ism=ism or c;sk=ism/c;sk=1. if .93<sk<1.08 else min(sk,1.6);kozep=np.median(h);h=(h-kozep)*sk
    if k=='suzuka': # a nyolcas kereszteződése: a visszatérő ág hídon megy át a Degner utáni szakasz fölött
        D=np.hypot(b[:,None,0][::4]-b[None,::4,0],b[:,None,1][::4]-b[None,::4,1]);i,j=np.indices(D.shape);D[np.abs(i-j)<60]=9e9;D[np.abs(i-j)>len(D)-60]=9e9;a,c2=np.unravel_index(D.argmin(),D.shape);a,c2=sorted((a*4,c2*4));kell=6.9-(h[c2]-h[a]);u=np.arange(n)
        h+=np.exp(-((u-c2)/85.)**2)*kell*.6-np.exp(-((u-a)/85.)**2)*kell*.4;print('kereszt',a,c2,'szintkülönbség',h[c2]-h[a])
    A=gaussian_filter(G,(18 if ism>12 else 55)/res);g=map_coordinates(A,[py,px],order=1)-kozep
    if ism<=12:g=np.where(np.abs(g)<25,g*min(1,max(sk,.35)),np.sign(g)*(np.abs(g)-25+25*min(1,max(sk,.35)))) # sík vidéken a házak és fák zaja nem domb
    if k in SIK:g=np.clip(g*.3,-1.5,1.5)
    o=h.min()-2;h-=o;g-=o;C=boritas(lo+X/kx,la+Y/ky);sf=b''
    if k in PART:
        import valos_viz;q=np.round(valos_viz.viz(lo+X/kx,la+Y/ky,kx,ky,T,k)*2).clip(-127,127).astype(np.int8);l,m=label(q>0);nagy=np.bincount(l.ravel());viz=(q>0)&(nagy[l]*CELL*CELL>=4000);q[(q>0)&~viz]=-1;C[C==80]=PART[k];C[viz]=80;sf=q.tobytes()
    f=f'{ITT}/../../assets/tex/valos/{k}.bin';open(f,'wb').write(gzip.compress(np.clip(np.round(g*10),-32000,32000).astype('<i2').tobytes()+C.tobytes()+sf,9,mtime=0))
    q=round(n/8);i=np.arange(q)*n//q;pt=np.c_[b[i,0],h[i],-b[i,1]].astype('<f4');L=np.hypot(*(np.roll(b,-1,0)-b).T).sum()
    e=max(np.ptp(b[:,0]),np.ptp(b[:,1]));m=n//70;t=[[round(.5+(u-(b[:,0].max()+b[:,0].min())/2)/e*.9,3),round(.5-(v-(b[:,1].max()+b[:,1].min())/2)/e*.9,3)] for u,v in b[::m]]
    json.dump(dict(p=base64.b64encode(pt.tobytes()).decode(),t=t,x0=round(x0,1),z0=round(-y1,1),W=W,H=H,L=round(float(L)),**({'ce':CELL} if CELL!=20 else {}),**({'sf':1} if sf else {})),open(f'{T}/{k}.json','w'))
    gr=np.gradient(h);u,cn=np.unique(C,return_counts=True);print(f'{k:14s} {L:.0f} m, szint {np.ptp(h):.1f} m (nyers {c:.1f}), lejtés {gr.min()*100:.1f}..{gr.max()*100:.1f}%, rács {W}x{H}, {os.path.getsize(f)//1024} KB, borítás',{int(a):round(b/C.size*100) for a,b in zip(u,cn)},flush=True)
if __name__=='__main__':
    os.makedirs(sys.argv[1],exist_ok=True)
    for k in sys.argv[2:] or P:megy(k,sys.argv[1])
