"""A vízparti pályák pontos partvonala: OpenStreetMap vízfelületek (Protomaps-kivonat, ODbL 1.0) → előjeles távolság a partig a pálya rácspontjain.
Használat: a valos_palyak.py hívja; viz(LO,LA,kx,ky,T,k) -> méter, vízben pozitív, +-120-nál levágva. A letöltött csempék a gyorsítótárba kerülnek."""
import os,math,gzip,json,threading,urllib.request,concurrent.futures as cf,numpy as np
U='https://s3.us-west-2.amazonaws.com/us-west-2.opendata.source.coop/protomaps/openstreetmap/tiles/v3.pmtiles';Z=15;MM=2.
def _le(o,n,_c={},_l=threading.Lock()):
    with _l:
        if (o,n) in _c:return _c[(o,n)]
    for i in range(4):
        try:b=urllib.request.urlopen(urllib.request.Request(U,headers={'Range':f'bytes={o}-{o+n-1}'}),timeout=40).read();break
        except Exception:
            if i==3:raise
    if n<3e6:
        with _l:_c[(o,n)]=b
    return b
def poligonok(a,b,c,d,f):
    """a víz sokszögei (külső gyűrű + lyukak) fokban, az (a,b)-(c,d) keretre"""
    if os.path.exists(f):return json.load(open(f))
    from pmtiles.reader import Reader
    import mapbox_vector_tile as mvt
    R=Reader(_le);q=lambda lo,la:((lo+180)/360*2**Z,(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*2**Z);x0,y1=q(a,b);x1,y0=q(c,d);T=[(x,y) for x in range(int(x0),int(x1)+1) for y in range(int(y0),int(y1)+1)]
    def egy(t):
        r=R.get(Z,*t);o=[]
        if not r:return o
        D=mvt.decode(gzip.decompress(r) if r[:2]==b'\x1f\x8b' else r).get('water')
        for w in (D or {}).get('features',[]):
            g=w['geometry'];P=[g['coordinates']] if g['type']=='Polygon' else g['coordinates'] if g['type']=='MultiPolygon' else []
            for p in P:o.append([[((t[0]+u/D['extent'])/2**Z*360-180,math.degrees(math.atan(math.sinh(math.pi*(1-2*(t[1]+1-v/D['extent'])/2**Z))))) for u,v in gy] for gy in p])
        return o
    egy(T[0])
    with cf.ThreadPoolExecutor(16) as e:F=[p for o in e.map(egy,T) for p in o]
    json.dump(F,open(f,'w'));return F
def viz(LO,LA,kx,ky,T,k):
    from PIL import Image,ImageDraw
    from scipy.ndimage import distance_transform_edt as edt,map_coordinates,label
    a,b,c,d=LO.min(),LA.min(),LO.max(),LA.max();F=poligonok(a-.002,b-.002,c+.002,d+.002,f'{T}/{k}-viz.geo');W,H=int((c-a)*kx/MM)+1,int((d-b)*ky/MM)+1
    M=np.zeros((H,W),bool)
    for p in F:
        m=Image.new('1',(W,H));g=ImageDraw.Draw(m)
        for i,r in enumerate(p):g.polygon([((x-a)*kx/MM,(d-y)*ky/MM) for x,y in r],fill=int(i==0),outline=int(i==0))
        M|=np.asarray(m)
    l,_=label(M);nagy=np.bincount(l.ravel())*MM*MM>=4000;nagy[0]=False;M=nagy[l] # medencék, díszkutak nem számítanak
    s=(edt(M)-edt(~M))*MM;return np.clip(map_coordinates(s,[(d-LA)*ky/MM,(LO-a)*kx/MM],order=1,mode='nearest'),-120,120)
