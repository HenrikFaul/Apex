"""A mért versenypályák körüli valódi épületek, lelátók és utak: alaprajzok a helyükön.
Források: Overture Maps (buildings, transportation; © OpenStreetMap contributors, ODbL; Microsoft, Esri Community Maps) és a Protomaps OSM-csempéi (raceway vonalak, ODbL).
Használat: python valos_hazak.py <letöltött adatok mappája> [pálya ...]
 a mappában: hely.json {pálya:[szélesség, hosszúság, ...]}, gy/<id>.json (valos_palyak.py), hz/<id>-building.json, hz/<id>-segment.json, hz/raceway.json
 -> assets/tex/valos/<id>-h.bin (gzip JSON): box: a boxutca oldala; h: [típus, magasság*2, seed, x,z, dx,dz ...]; u: [típus, szélesség*2, x,z, dx,dz ...]; egység 0,2 m, x kelet, z dél
 típus: 1 ház, 2 társasház, 3 csarnok, 4 lelátó (téglalap: elöl bal, elöl jobb, hátul jobb, hátul bal), 5 boxépület, 6 toronyház, 7 tető oszlopokon, 8 templom
 út: 0 versenypálya más vonala, 1 boxutca, 2 döntött régi ovális, 3 közút, 4 szervizút, 5 földút"""
import sys,os,json,gzip,base64,math,re,numpy as np,shapely,shapely.affinity as af
from shapely.geometry import Polygon,LineString,Point,MultiPolygon
from shapely.ops import unary_union,linemerge
from shapely.strtree import STRtree
ITT=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,ITT);import valos_palyak as V
def ident():
    s=open(f'{ITT}/../../index.html').read();o={}
    for m in re.finditer(r'"([a-z0-9-]+)":(\{"label":[^\n]*\})',s):
        try:o[m[1]]=json.loads(m[2])
        except ValueError:pass
    return o
LEL=re.compile(r'tribun|tribüne|grandstand|\bstand\b|スタンド|grader|arquibancada',re.I);BOX=re.compile(r'\bbox|pit building|silverstone wing|paddock club|ピット',re.I)
geo=lambda g:[q for q in getattr(g,'geoms',[g]) if q.geom_type=='Polygon' and q.area>1]
def teglalap(g):
    r=g.minimum_rotated_rectangle;c=np.array(r.exterior.coords)[:4];a,b=np.hypot(*(c[1]-c[0])),np.hypot(*(c[2]-c[1]));return (c,a,b) if a>=b else (np.roll(c,-1,0),b,a)
def lelatok(g,ut,MB=24):
    """ívelt lelátó -> egyenes darabok; minden darab eleje a pálya felé néz"""
    c,a,b=teglalap(g);ki=[]
    if a*b*.8>g.area and a>34:
        n=max(2,round(a/26));t=(c[1]-c[0])/a;o=(c[2]-c[1])/max(b,1e-6)
        for i in range(n):
            s0,s1=c[0]+t*a*i/n,c[0]+t*a*(i+1)/n;k=g.intersection(Polygon([s0-o*2,s1-o*2,s1+o*(b+2),s0+o*(b+2)]))
            for q in geo(k):
                if q.area>60:ki+=[teglalap(q)]
    else:ki=[(c,a,b)]
    O=[]
    for c,a,b in ki:
        if a<9 or b<4:continue
        m=c.mean(0);h=ut.project(Point(m));p=np.array(ut.interpolate(h).coords[0]);t=(c[1]-c[0])/a;e=np.array(ut.interpolate(min(h+4,ut.length)).coords[0])-np.array(ut.interpolate(max(h-4,0)).coords[0]);e/=max(np.hypot(*e),1e-6)
        if abs(e@t)<.6 and b>=9 and len(ki)>1:a,b=b,a;t=np.array([-t[1],t[0]]) # mély lelátó szelete: a széles oldala mutat a pálya felé
        n=np.array([-t[1],t[0]]);n=n if n@(p-m)>0 else -n;b0=b;b=min(b,MB);f=m+n*b0/2
        O.append([f-t*a/2,f+t*a/2,f+t*a/2-n*b,f-t*a/2-n*b])
    return O
BOXOLDAL={'monaco':1,'baku':-1} # ahol a térképen nincs boxutca-vonal
VAROS={'monaco','las-vegas','abu-dhabi','singapore','baku'} # valódi toronyházak a pálya mellett
# lelátók, amelyek a térképi adatból hiányoznak: kezdet és vég a pálya mentén (m), oldal (1 jobb, -1 bal), az első sor távolsága az út közepétől, mélység
KEZI={'suzuka':[(-330,62,-1,24,17),(440,690,-1,50,13),(752,838,-1,26,10),(1112,1196,1,30,10),(2632,2752,1,42,10),(3570,3790,1,48,10),(5085,5180,-1,30,10),(5292,5455,-1,30,13)],
 'zandvoort':[(-265,170,-1,24,13),(372,530,-1,52,13),(868,975,1,20,10),(3190,3312,1,46,10),(3745,3955,-1,30,13)]}
def kezi(k,ut,H,mas):
    O=[]
    for s0,s1,o,off,m in KEZI.get(k,[]):
        n=max(1,round((s1-s0)/25))
        for i in range(n):
            pt=lambda s,d:(lambda a,t:a+np.array([-t[1],t[0]])/np.hypot(*t)*o*d)(np.array(ut.interpolate(s%H).coords[0]),np.array(ut.interpolate((s+2)%H).coords[0])-np.array(ut.interpolate((s-2)%H).coords[0]))
            a,b=pt(s0+(s1-s0)*i/n,off),pt(s0+(s1-s0)*(i+1)/n,off);L=np.hypot(*(b-a));t=(b-a)/L;c=np.array(ut.interpolate((s0+(s1-s0)*(i+.5)/n)%H).coords[0]);q=np.array([-t[1],t[0]]);q=q if q@(c-a)>0 else -q;w=min(L,26)-.6;f=(a+b)/2
            r=[f-t*w/2,f+t*w/2,f+t*w/2-q*m,f-t*w/2-q*m]
            if w>9 and not any(Polygon(r).buffer(1).intersects(z) for z in mas):O.append(r)
    return O
def megy(k,S,P0):
    la,lo,*_=json.load(open(f'{S}/hely.json'))[k];kx,ky=V.vetit(la);L=lambda g:af.affine_transform(g,[kx,0,0,-ky,-lo*kx,la*ky])
    p=np.frombuffer(base64.b64decode(json.load(open(f'{S}/gy/{k}.json'))['p']),'<f4').reshape(-1,3)[:,[0,2]].astype(float);ut=LineString(np.r_[p,p[:1]]);H=ut.length;W=P0[k]['w']/2;F=P0[k]['wall'];sav=ut.buffer(W+F+.9);kozel=ut.buffer(460 if H<9000 else 260);tav=ut.buffer(1500 if H<9000 else 900)
    oldal=lambda s,d:np.array(ut.interpolate((s+3)%H).coords[0])-np.array(ut.interpolate((s-3)%H).coords[0])
    def hol(q): # hol van a ponthoz legközelebbi út: s, előjeles oldaltáv (+: a menetirány szerint jobbra)
        s=ut.project(q);a=np.array(ut.interpolate(s).coords[0]);t=oldal(s,0);d=np.array(q.coords[0])-a;return s,(d[1]*t[0]-d[0]*t[1])/max(1e-6,np.hypot(*t))
    # versenypálya-vonalak, boxutca
    R=json.load(open(f'{S}/hz/raceway.json')).get(k,[]);U=[];pit=[]
    for nev,lay,c in R:
        if len(c)<2:continue
        g=L(LineString(c));nev=nev or '';ty=2 if re.search('sopraelevata|anello alta',nev,re.I) else 1 if re.search(r'pit|box',nev,re.I) else 0
        if ty==1 and not re.search('support|stowe|international|long lap',nev,re.I):pit.append(g)
        if re.search('coaster|コースター|long lap|flat track',nev,re.I):continue
        U.append((ty,12 if ty==2 else 9 if ty==1 else 7 if re.search('kart|カート',nev,re.I) else 10.5,g))
    bs=0
    for g in pit:
        for f in(.3,.5,.7):
            s,d=hol(g.interpolate(f,normalized=True))
            if min(s,H-s)<350 and 8<abs(d)<70:bs+=math.copysign(g.length,d)
    B=[]
    for x in json.load(open(f'{S}/hz/{k}-building.json')):
        if x.get('is_underground'):continue
        g=L(shapely.from_wkt(x['wkt']))
        if not g.intersects(tav):continue
        for q in geo(g.buffer(0)):
            nev=x.get('nev') or '';cl=x.get('class') or '';A=q.area;d=q.distance(ut)
            if A<(16 if d<460 else 70 if d<900 else 150):continue
            hm=x.get('height') or (x['num_floors']*3.1+1 if x.get('num_floors') else 0);c,a,b=teglalap(q);e=a/max(b,.1);s,o=hol(q.centroid)
            pal=False
            if d<70 and a>38 and e>2.6 and 6<b<42:
                u=oldal(s,0);u=u/np.hypot(*u);v=(c[1]-c[0])/a;pal=abs(u@v)>.86
            if cl=='grandstand' or LEL.search(nev):t=4
            elif (BOX.search(nev) or nev=='Baku City Circuit') and a>30:t=5
            elif min(s,H-s)<420 and pal and bs and o*bs>0 and a>70:t=5
            elif cl in('','stadium') and pal and A>260 and (not bs or o*bs<0 or min(s,H-s)>420):t=4
            elif cl in('roof','carport'):t=7
            elif cl in('church','chapel','cathedral','mosque','temple'):t=8
            elif hm>=19:t=6
            elif cl in('industrial','warehouse','hangar','manufacture') or A>850 and cl not in('apartments','residential','house','terrace','hotel','school'):t=3
            elif cl in('apartments','hotel','residential','office','school','public','dormitory','terrace') and A>230 or A>330 or hm>9.5:t=2
            else:t=1
            B.append([t,hm,q,d,A,nev])
    # az egymásba rajzolt épületrészekből a nagyobbik marad
    B.sort(key=lambda b:-b[4]*(3 if b[0] in(4,5) else 1));fa=STRtree([b[2] for b in B]);ki=set()
    for i,b in enumerate(B):
        for j in fa.query(b[2]):
            if j<i and j not in ki and b[2].intersection(B[j][2]).area>.3*b[4]:ki.add(i);break
    B=[b for i,b in enumerate(B) if i not in ki]
    if not bs: # nincs boxutca-vonal: a boxépület vagy a főlelátó oldala dönt
        for t,hm,q,d,A,nev in B:
            s,o=hol(q.centroid)
            if min(s,H-s)<250 and d<70 and t in(4,5):bs+=A*math.copysign(1,o)*(1 if t==5 else -1)
    box=BOXOLDAL.get(k,1 if bs>=0 else -1);h=[];db=[0]*9;st=0
    # a pályára lógó részek nélkül; a közeliek és a nagyok elsőbbséget kapnak
    B.sort(key=lambda b:b[3]/math.sqrt(b[4]));MAX=2600
    if k=='suzuka':KZ=[Polygon(r) for r in kezi(k,ut,H,[])];B=[b for b in B if b[3]>70 or b[0]==5 or not any(q.intersection(b[2]).area>12 for q in KZ)] # itt a térkép épületként adja a lelátókat
    for r in kezi(k,ut,H,[b[2] for b in B if b[3]<120]):
        P=Polygon(r)
        if P.intersects(sav):continue
        h.append([4,0,0]+[v for w in r for v in w]);db[4]+=1;st+=np.hypot(*(r[1]-r[0]))
    for t,hm,q,d,A,nev in B:
        if len(h)>=MAX:break
        if t==4:
            for r in lelatok(q,ut,72 if k=='daytona' else 24):
                P=Polygon(r)
                if P.intersects(sav):
                    m=np.array(r);n=m[0]-m[3];n/=np.hypot(*n);kell=0
                    while kell<40 and Polygon(m-n*kell).intersects(sav):kell+=1
                    if kell>=40:continue
                    m=m-n*kell;r=list(m)
                L0=np.hypot(*(np.array(r[1])-r[0]));st+=L0;h.append([4,round((hm or 0)*2),0]+[v for w in r for v in w]);db[4]+=1
            continue
        if q.intersects(sav):
            g=geo(q.difference(sav))
            if not g:continue
            q=max(g,key=lambda z:z.area)
            if q.area<30:continue
        q=q.simplify(.7 if d<460 else 1.6);c=np.array(q.exterior.coords)[:-1]
        if len(c)<3:continue
        if len(c)>40:c=np.array(q.simplify(3).exterior.coords)[:-1]
        if Polygon(c).exterior.is_ccw:c=c[::-1]
        c=np.roll(c,-int(np.argmax(np.hypot(*(np.roll(c,-1,0)-c).T))),0) # az első él a leghosszabb
        al={1:5.6 if A<140 else 6.6,2:9.6,3:8.5 if A<2500 else 10.5,5:12,6:24,7:4.6,8:11}[t];h.append([t,round(min(hm or al,300 if k in VAROS else 125)*2),int(abs(c[0,0]*7+c[0,1]*13))%97]+list(c.ravel()));db[t]+=1
    # utak
    for x in json.load(open(f'{S}/hz/{k}-segment.json')):
        if x.get('subtype')!='road':continue
        c=x.get('class');w={'motorway':(3,11),'trunk':(3,10),'primary':(3,8.5),'secondary':(3,7.5),'tertiary':(3,6.8),'unclassified':(3,5.6),'residential':(3,5.6),'living_street':(3,5),'service':(4,4.4),'unknown':(4,4.4),'track':(5,3)}.get(c)
        if w:U.append((w[0],w[1],L(shapely.from_wkt(x['wkt']))))
    u=[];kmu=0
    for ty,w,g in U:
        g=g.intersection(kozel);g=g.difference(ut.buffer(W-.6 if ty<3 else W+F+1.2)) # a versenyvonalak a pálya széléig, a közutak a korlátig érnek
        for q in getattr(g,'geoms',[g]):
            if q.geom_type!='LineString' or q.length<(14 if ty<3 else 9):continue
            if ty<2 and q.hausdorff_distance(ut)<W+3 and False:continue
            m=np.array([q.interpolate(f,normalized=True).distance(ut) for f in np.linspace(.1,.9,7)])
            if ty<3 and np.median(m)<W+2.5:continue
            q=q.simplify(.5 if ty<3 else .9);c=np.array(q.coords)[:,:2];u.append([ty,round(w*2)]+list(c.ravel()));kmu+=q.length
    def tomor(r,n):
        o=[int(v) for v in r[:n]];v=np.round(np.array(r[n:],float).reshape(-1,2)*5).astype(int);return o+[int(x) for x in v[0]]+[int(x) for x in np.diff(v,axis=0).ravel()]
    f=f'{ITT}/../../assets/tex/valos/{k}-h.bin';open(f,'wb').write(gzip.compress(json.dumps(dict(box=box,h=[tomor(r,3) for r in h],u=[tomor(r,2) for r in u]),separators=(',',':')).encode(),9,mtime=0))
    print(f'{k:14s} box {box:+d} ({bs:.0f}) épület {len(h)} {db[1:]} lelátó {st:.0f} m, út {len(u)} / {kmu/1000:.1f} km, {os.path.getsize(f)//1024} KB',flush=True)
if __name__=='__main__':
    S=sys.argv[1];P0=ident()
    for k in sys.argv[2:] or json.load(open(f'{S}/hely.json')):megy(k,S,P0)
