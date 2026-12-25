"""Mért világpályák jellegzetes tárgyai (Austin, Sanghaj, Miami, Dzsidda, Mexikóváros, Montréal, Bahrein, Katar, Barcelona, Interlagos, Melbourne).
Használat: python vilag_modellek.py <kimenet> [név ...]  ->  w_<név>.glb és w_<név>_lod1.glb. Méter; az előlap -Y (a játékban +Z).
A formák saját, egyszerűsített értelmezések; feliratot, logót nem hordoznak."""
import sys, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import nippon_modellek as nm
from rio_modellek import *
from mathutils import noise
g=nm.g;g.tavoli=lambda *a:None;R=random.Random(11)
FBET=lambda:anyag("vil_beton",(.62,.60,.56),fe=.16,csorgas=.3);SAC=lambda:anyag("sotetacel",(.10,.105,.115),fe=.2,fs=.4);EZU=lambda:anyag("ezustlemez",(.74,.76,.78),fe=.08,fs=.15);FMEM=lambda:anyag("ponyva_f",(.93,.93,.90),fe=.07,csorgas=.12)
UVS=lambda:anyag("kekuveg",(.030,.042,.054),fe=.35,fs=.3);TERM=lambda:anyag("burkolat",(.46,.44,.41),fe=.3,fs=.4)
FEL=lambda n=0:LED("fehervil",(1.,.90,.74),1.7)
def csov(Q,r,mat,n=6):return kifele(nm.cso_([Vector(q) for q in Q],[r]*len(Q),mat,n))
def homlok(n,fal,uv=(.030,.041,.053),w=3.2,h=3.6,osz=.34,**k):
    """ablakrácsos homlokzat a hasab() kerületi leképezésével"""
    uj_=n not in g.MATS;m=anyag(n,fal,fe=k.get("fe",.12),csorgas=k.get("cs",.15))
    if uj_:
        t=m.node_tree;N,L=t.nodes,t.links;b=N["Principled BSDF"].inputs["Base Color"];ki=b.links[0].from_socket;u=N.new("ShaderNodeUVMap");u.uv_map="tile";r=N.new("ShaderNodeTexBrick");r.offset=0
        for q,v in(("Scale",1),("Brick Width",w),("Row Height",h),("Mortar Size",osz),("Mortar Smooth",0)):r.inputs[q].default_value=v
        r.inputs["Color1"].default_value=(*[c*.75 for c in uv],1);r.inputs["Color2"].default_value=(*[c*1.5 for c in uv],1);L.new(ki,r.inputs["Mortar"]);L.new(u.outputs[0],r.inputs[0]);L.new(r.outputs[0],b)
    return m
def hasab(G,mat,fedel=None,sima=False):
    """gyűrűkből épített test: a kerület és a magasság méterben kerül a tile leképezésbe"""
    G=[[Vector(p) for p in r]+[Vector(r[0])] for r in G];n=len(G[0]);v=[];t=[]
    for r in G:
        s=0
        for i,p in enumerate(r):s+=(p-r[i-1]).length if i else 0;v.append(p);t.append((s,p.z))
    o=halo(v,[(j*n+a,j*n+a+1,(j+1)*n+a+1,(j+1)*n+a) for j in range(len(G)-1) for a in range(n-1)],mat,sima,t)
    if fedel:halo(G[-1][:-1],[tuple(range(n-1))],fedel)
    return o
def tgl(w,d,z,c=0,x=0,y=0): # (levágott sarkú) téglalap gyűrű
    a,b=w/2,d/2;P=[(-a,-b),(a,-b),(a,b),(-a,b)] if not c else [(-a+c,-b),(a-c,-b),(a,-b+c),(a,b-c),(a-c,b),(-a+c,b),(-a,b-c),(-a,-b+c)];return [(x+p,y+q,z) for p,q in P]
def hal(P,z0,z1,mat,lepes):# vízszintes párkányok
    z=z0
    while z<z1:P(z);z+=lepes
# ---------- Austin ----------
def kilato():
    """77 m-es kilátó: acélrács, üveglift, és a színpadtól a tető fölé hajló vörös csőfátyol"""
    p=anyag("vorosacel",(.60,.016,.014),fe=.10,fs=.2);s=SAC();n=19
    racsostorony(lambda z:3.6,.75,.30,s,s,69);doboz(0,.4,0,2.6,2.6,71,UVS());[doboz(0,.4,z,2.9,2.9,.25,s) for z in range(4,70,6)]
    for i in range(23):doboz((1 if i%2 else -1)*0,2.35,1.5+i*3,5.6,1.1,.16,EZU(),ry=(.48 if i%2 else -.48))
    doboz(0,-1,69,13.5,12,.7,s,fas=.1);doboz(0,-1,69.75,13.7,12.2,.25,EZU());[doboz(x,-1,70,.08,11.6,1.3,UVS()) for x in(-6.6,6.6)];[doboz(0,y,70,13.2,.08,1.3,UVS()) for y in(-6.8,4.8)];doboz(0,-1,74.6,11,9,.35,FMEM(),fas=.08);[henger((x,y,69.7),(x,y,74.7),.14,.14,s,6) for x in(-5,5) for y in(-5,3)]
    doboz(0,-1,68.75,12.6,.25,.2,FEL());[doboz(x,-1,68.75,.25,11.2,.2,FEL()) for x in(-6.2,6.2)]
    Q=[]
    for i in range(n):
        u=(i-n//2)/(n//2);e=1-u*u;K=[(u*31,-50+9*u*u,7.5+4.5*e),(u*29,-36+4*u*u,12+4*e),(u*21,-20,17.5+2*e),(u*11.5,-9.8,28),(u*7.6,-8.2,42),(u*7.0,-8.2,58),(u*7.0,-8.2,72),(u*6.8,-5.0,78.6),(u*6.6,1.5,79.8),(u*6.4,6.6,77.0)];q=spl(K,5);Q.append(q);csov(q,.17+.05*(i in(0,n-1)),p,6)
    for j in range(2,len(Q[0])-1,3):
        for a,b in zip(Q,Q[1:]):henger(a[j],b[j],.085,.085,p,4,False)
    for i in(0,4,9,14,18):q=Q[i];henger((q[3][0]*.97,q[3][1]+2,0),q[3],.30,.22,s,8)
    b=FBET();doboz(0,-31,0,50,17,1.6,b,fas=.1);doboz(0,-21.5,1.6,44,1.0,10,s);doboz(0,-22.1,3.2,20,.2,7.2,anyag("led_vaszon",(.10,.22,.55),kulon="led_vaszon",er=.9,folt=0));[doboz(x,-22.6,2.5,1.5,1.2,8,anyag("fekete_v",(.02,.02,.022),folt=0)) for x in(-13,13)]
    for k in range(7):# lépcsős nézőtér íve
        r0=46+k*4.4;pts=[(r0*math.sin(a),-31-r0*math.cos(a)) for a in [(-.95+1.9*i/14) for i in range(15)]];pt2=[((r0+4.4)*math.sin(a),-31-(r0+4.4)*math.cos(a)) for a in [(-.95+1.9*i/14) for i in range(15)]];z=.3+k*.85
        halo([(x,y,z) for x,y in pts]+[(x,y,z) for x,y in pt2]+[(x,y,z-.85) for x,y in pts],[(i,i+1,16+i,15+i) for i in range(14)]+[(i,30+i,31+i,i+1) for i in range(14)],b if k%2 else anyag("gyepszek",(.17,.27,.07),fe=.3))
# ---------- Sanghaj ----------
def szarny():
    """a célegyenes fölött átívelő, ezüst szárnytest két kerek tornyon"""
    e=EZU();n=26;L=84.
    def G(k,dz,m,yy=1.):
        o=[]
        for i in range(m+1):
            t=-1+2*i/m;f=max(.02,(1-abs(t)**2.6))**.62;o.append(gy((t*L,0,36+3.2*(1-t*t)+dz),20*f*k*yy,5.4*f*k,24,(0,1,0),(0,0,1),.86))
        return o
    loft(G(1,0,n),e);[loft([[Vector((p.x+dx,p.y*1.006,(p.z-36)*1.012+36)) for p in gy((x,0,36+3.2*(1-(x/L)**2)),20*max(.02,1-abs(x/L)**2.6)**.62,5.4*max(.02,1-abs(x/L)**2.6)**.62,24,(0,1,0),(0,0,1),.86)] for dx in(-.18,.18)],SAC(),False) for x in range(-77,78,11)]
    for s in(-1,1): # üvegsáv az oldalon
        P=[(t*L*.86,s*(20*max(.02,1-abs(t*.86)**2.6)**.62+.12),36.4+3.2*(1-(t*.86)**2)) for t in [(-1+2*i/20) for i in range(21)]];halo([(x,y,z-1.15) for x,y,z in P]+[(x,y,z+1.0) for x,y,z in P],[(i,i+1,22+i,21+i) for i in range(20)],UVS())
        P=[(x,y+s*.15,z) for x,y,z in P];halo([(x,y,z-1.55) for x,y,z in P]+[(x,y,z-1.25) for x,y,z in P],[(i,i+1,22+i,21+i) for i in range(20)],FEL())
        x=s*52;forgas(x,0,[(7.2,0),(7.2,30.5),(9.5,33.5)],FMEM(),24);[forgas(x,0,[(7.32,z),(7.32,z+2.1)],UVS(),24) for z in range(4,29,5)];[forgas(x,0,[(7.2,z),(7.7,z),(7.7,z+.4),(7.2,z+.4)],e,24) for z in range(3,30,5)]
def lotusz():
    """lótuszlevél formájú, ernyős lelátótető"""
    m=FMEM();v=SAC();n=20;pr=[(.4,17.2),(3,17.5),(7,18.4),(10.5,19.8),(12.6,21.3)]
    V=[(r*(1+.035*(a%2)*(r/12))*math.cos(2*pi*a/n),r*(1+.035*(a%2)*(r/12))*math.sin(2*pi*a/n),z+.28*(a%2)*(r/12)) for r,z in pr for a in range(n)];F=[(j*n+a,j*n+(a+1)%n,(j+1)*n+(a+1)%n,(j+1)*n+a) for j in range(4) for a in range(n)];halo(V,[f[::-1] for f in F],m);halo([(x,y,z-.14) for x,y,z in V],F,m)
    henger((0,0,-2),(0,0,17.6),.62,.40,EZU(),12);[henger((0,0,13.2),(8.8*math.cos(2*pi*a/10),8.8*math.sin(2*pi*a/10),18.7),.13,.09,v,5) for a in range(10)];forgas(0,0,[(.7,13),(1.1,13.3),(.7,13.6)],FEL(),12)
# ---------- Miami ----------
def stadion():
    """nagy stadion négy árboccal és keret formájú ponyvatetővel"""
    b=FBET();f=FMEM();a=anyag("ulesturkiz",(.02,.36,.40),fe=.14,fs=.9);na=anyag("ulesnarancs",(.78,.24,.04),fe=.14,fs=.9);n=56;E=lambda ru,rv,z,p=.55:gy((0,0,z),ru,rv,n,p=p)
    hasab([E(112,96,0),E(114,98,12)],homlok("stad_also",(.70,.69,.65),w=7,h=6,osz=.9));hasab([E(116,100,12.5),E(121,105,30)],homlok("stad_felso",(.80,.80,.77),w=5,h=4.4,osz=.8));loft([E(114,98,12),E(118,102,12.2),E(118,102,13)],b,False,False)
    for q,m in(((121,105,30),(121,105,33),(117,101,33)),FBET()),:loft([E(*r) for r in q],m,False,False)
    loft([E(66,46,1.5),E(88,70,13)],a,False,False);loft([E(88,70,13),E(88,70,17),E(92,74,17)],b,False,False);loft([E(92,74,17),E(117,101,33)],a,False,False);[loft([E(*[q[0]*(1-t)+q[1]*t+(.15 if k==2 else 0) for k,q in enumerate(((92,117),(74,101),(17,33)))]) for t in(t0,t0+.05)],na,False,False) for t0 in(.30,.64)]
    halo(E(66,46,1.45),[tuple(range(n))],anyag("gyep_st",(.12,.30,.06),fe=.2))
    for z0,z1,o in((46,48.2,1),):# keret alakú tető
        A=E(123,107,z0,.42);B=E(123,107,z1,.42);C=E(64,46,z1+4.6,.36);D_=E(64,46,z0+3.6,.36);loft([D_,A,B,C],f,False,False);loft([C,D_],f,False,False);P=[(p.x*1.002,p.y*1.002,p.z) for p in A];halo([(x,y,z+.5) for x,y,z in P]+[(x,y,z+1.1) for x,y,z in P],[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],LED("turkiz_st",(.05,.85,.90),1.6))
    for i in range(0,n,4):p=E(119,103,32)[i];q=E(110,94,47)[i];henger(p,q,.45,.45,f,6)
    for sx in(-1,1):
        for sy in(-1,1):
            T=V3(sx*104,sy*88,112);henger((sx*104,sy*88,0),(sx*104,sy*88,62),2.3,1.9,f,12);henger((sx*104,sy*88,62),T,1.9,.35,f,12);gomb(*T,.8,LED("piros_st",(1.,.06,.03),2.),1,8)
            for q in((sx*64,sy*40,51),(sx*40,sy*46,51),(sx*120,sy*60,48),(sx*70,sy*105,48)):henger(T-Vector((0,0,8)),q,.16,.16,EZU(),4,False)
            forgas(sx*128,sy*92,[(9,0),(9,26)],b,16);[forgas(sx*128,sy*92,[(11.5,z),(11.5,z+1.5),(9,z+1.5)],f,16) for z in range(2,27,5)];o=doboz(0,0,0,24,1.2,11,anyag("led_vaszon2",(.05,.30,.42),kulon="led_vaszon2",er=.9,folt=0));o.data.transform(T_((sx*88,sy*76,32.5))@RZ(-sx*sy*.75))
# ---------- Dzsidda ----------
def mecset():
    """cölöpökön álló fehér tengerparti mecset türkiz kupolával"""
    f=anyag("mecsetfeher",(.90,.89,.85),fe=.08,csorgas=.2);t=anyag("turkizkup",(.05,.34,.36),fe=.18,fs=.5);ar=ARA();k=FBET();ive=lambda x,z,w,h:iv(x,z,w,h,10)
    doboz(0,0,2.2,62,54,1.1,k,fas=.1);[henger((x,y,-6),(x,y,2.3),.55,.55,k,8) for x in range(-28,29,8) for y in range(-24,25,8)];[doboz(0,y,3.3,62,.25,1.,f) for y in(-26.8,26.8)];[doboz(x,0,3.3,.25,54,1.,f) for x in(-30.8,30.8)]
    W,D,H=40,34,13.5
    for s,w,d in((0,W,D),(1,D,W),(2,W,D),(3,D,W)):
        m=T_((0,0,3.3))@RZ(s*pi/2)@T_((0,-d/2,0));k_=int(w//5.2);X=[(i-(k_-1)/2)*5.2 for i in range(k_)];lap([(-w/2,0),(-w/2,H),(w/2,H),(w/2,0)],[ive(x,1.0,2.9,8.6) for x in X],.7,f,m);o=halo([(-w/2,.75,0),(w/2,.75,0),(w/2,.75,H),(-w/2,.75,H)],[(0,1,2,3)],anyag("kekuveg",(.030,.042,.054),fe=.35,fs=.3));o.data.transform(m)
        for x in X:lap([(x-1.85,.2),(x-1.85,10.4),(x+1.85,10.4),(x+1.85,.2)],[ive(x,.6,3.3,9.2)],.18,f,m@T_((0,-.16,0)));o=doboz(x,.55,1.4,2.2,.1,5.6,LED("mecset",(1.,.66,.28),1.0));o.data.transform(m)
        o=doboz(0,-.35,H-1.1,w+1.2,.9,.5,f);o.data.transform(m);o=doboz(0,-.2,H-.55,w+.6,.6,1.6,f);o.data.transform(m)
        for i in range(int(w//1.6)):o=doboz(-w/2+.8+i*1.6,-.2,H+1.05,.8,.5,.75,f);o.data.transform(m)
    doboz(0,0,3.3+H,W-1,D-1,.3,f)
    def kup(x,y,z,r,sg=28,m=t):
        forgas(x,y,[(r*1.05,z),(r*1.05,z+r*.28),(r*1.12,z+r*.30),(r*1.12,z+r*.38),(r,z+r*.40)],f,sg);forgas(x,y,[(r*q,z+r*w) for q,w in((1,.40),(1.045,.62),(1.0,.88),(.86,1.13),(.62,1.34),(.34,1.48),(.10,1.58),(.03,1.70))],m,sg);forgas(x,y,[(.02*r,z+r*1.6),(.07*r,z+r*1.76),(.02*r,z+r*1.86),(.05*r,z+r*1.95),(.0,z+r*2.12)],ar,10)
    forgas(0,0,[(12.6,16.8),(12.6,20.6),(13.2,21.0)],f,32)
    for a in range(20):q=(12.62*math.cos(2*pi*a/20),12.62*math.sin(2*pi*a/20));doboz(q[0],q[1],17.6,.3,1.3,2.3,LED("mecset",(1.,.66,.28),1.0),rz=2*pi*a/20)
    kup(0,0,20.2,11.4)
    for x in(-15.5,15.5):
        for y in(-12.5,12.5):kup(x,y,16.8,3.2,18)
    for x in(-7.5,7.5):[kup(x,y,16.8,2.0,14,f) for y in(-14.2,14.2)]
    x,y=-24,-19;doboz(x,y,3.3,6,6,17,f,fas=.1);[doboz(x,y,z,6.7,6.7,.5,f,fas=.05) for z in(12,20.3)];forgas(x,y,[(2.7,20.8),(2.5,34)],f,8);forgas(x,y,[(2.5,34),(3.9,35.2),(3.9,36.3),(3.7,36.3),(3.7,35.4),(1.7,35.4),(1.6,43),(2.5,43.8),(2.5,44.6),(1.3,44.6)],f,12);forgas(x,y,[(3.75,35.45),(3.75,35.7)],FEL(),12);kup(x,y,44.2,1.55,12)
# ---------- Mexikóváros ----------
def rezkupola():
    """rézlemezzel borított, tüskés rácskupola, 150 m"""
    c=[anyag("reztabla%d"%i,s,fe=.22,fs=.12,csorgas=.35) for i,s in enumerate(((.42,.165,.062),(.34,.125,.050),(.48,.21,.085)))];n=11;S=75.;RR=88.;P=lambda i,j:(lambda x,y:V3(x,y,math.sqrt(max(0,RR*RR-x*x-y*y))-46+10))((i/n*2-1)*S*math.sqrt(max(0,1-.42*((j/n*2-1)**2))),(j/n*2-1)*S*math.sqrt(max(0,1-.42*((i/n*2-1)**2))))
    for i in range(n):
        for j in range(n):
            a=[P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)];m=sum(a,Vector())/4;nn=(a[1]-a[0]).cross(a[3]-a[0]).normalized();cs=m+nn*4.2;e=[(a[k]+a[(k+1)%4])/2-nn*.9 for k in range(4)];halo(a+e+[cs],[(k,4+k,8) for k in range(4)]+[(4+k,(k+1)%4,8) for k in range(4)],c[(i*5+j*3+i*j)%3])
    K=[P(i,0) for i in range(n)]+[P(n,j) for j in range(n)]+[P(n-i,n) for i in range(n)]+[P(0,n-j) for j in range(n)];b=FBET();v=[]
    for i,p in enumerate(K):
        q=K[(i+1)%len(K)];t=V3(p.x*1.04,p.y*1.04,-1);henger(t,p,1.0,.6,b,6);w=(p+q)/2;henger(t,q,.7,.5,b,5)
    G0=[V3(p.x*.95,p.y*.95,0) for p in K];G1=[V3(p.x*.97,p.y*.97,p.z-.6) for p in K];hasab([G0,G1],homlok("rez_also",(.50,.48,.45),w=4,h=4,osz=.4));[halo([V3(p.x*1.02,p.y*1.02,p.z-1.0),V3(q.x*1.02,q.y*1.02,q.z-1.0),V3(q.x*1.02,q.y*1.02,q.z-.5),V3(p.x*1.02,p.y*1.02,p.z-.5)],[(0,1,2,3)],LED("rezfeny",(1.,.42,.10),1.6)) for p,q in zip(K,K[1:]+K[:1])]
def papel():
    """a pálya fölé kifeszített, színes papírzászló-füzér (44 m)"""
    C=[(.80,.03,.16),(.02,.45,.42),(.92,.42,.02),(.30,.05,.50),(.12,.48,.06),(.90,.12,.38)];z=lambda x:12.6+2.8*(x/22)**2
    for s in(-1,1):henger((s*22,0,-1),(s*22,0,16),.16,.10,VAS(),8)
    csov([(x,0,z(x)) for x in range(-22,23,2)],.022,VAS(),4)
    for i in range(28):
        x=-21+i*1.5+.1;w=1.28;a,b=z(x),z(x+w);m=anyag("papel%d"%(i%6),C[i%6],fe=.06,**{"fény":.10});y=.06*math.sin(i*2.1);v=[(x,0,a),(x+w,0,b),(x+w,y,b-1.15),(x+w*.8,y,b-1.4),(x+w*.6,y,b-1.15),(x+w*.4,y,b-1.4),(x+w*.2,y,b-1.15),(x,y,b-1.4)];halo(v,[(0,1,2,3,4,5,6,7)],m);halo([(p,q+.01,r) for p,q,r in v],[(7,6,5,4,3,2,1,0)],m)
# ---------- Montréal ----------
def gomb_racs():
    """rácsgömb, 76 m átmérő, benne lebegő szintek"""
    a=anyag("gombacel",(.60,.63,.66),fe=.08);k=anyag("gombacel_b",(.40,.43,.46),fe=.08)
    for sub,r,v,m in((4,38.,.20,a),(3,36.4,.17,k)):
        b=bmesh.new();bmesh.ops.create_icosphere(b,subdivisions=sub,radius=r)
        for e in b.edges:
            p,q=[x.co+Vector((0,0,24)) for x in e.verts]
            if min(p.z,q.z)>-1:henger(p,q,v,v,m,4,False)
        b.free()
    f=FBET();[doboz(x,y,z,w,d,1.0,f,fas=.1) for x,y,z,w,d in((0,0,8,38,24),(5,2,17,30,20),(-4,-1,26,24,18),(2,1,35,16,12))];[henger((x,y,0),(x,y,36),.7,.7,f,8) for x in(-9,9) for y in(-6,6)];doboz(0,0,0,30,22,8,UVS());doboz(3,1,18,16,12,7,UVS());doboz(0,0,27,12,10,6,UVS())
    [doboz(x,y,z-.25,w-1,d-1,.2,LED("gombkek",(.25,.55,1.),1.5)) for x,y,z,w,d in((0,0,8,38,24),(5,2,17,30,20),(-4,-1,26,24,18),(2,1,35,16,12))]
def bordas():
    """szigeti palota: ovális, fehér függőleges bordákkal"""
    f=anyag("bordafeher",(.88,.87,.83),fe=.08,csorgas=.15);n=64;E=lambda ru,rv,z:gy((0,0,z),ru,rv,n)
    [hasab([E(33-j*1.5,24-j*1.2,2+j*5.2),E(33-j*1.5,24-j*1.2,6.6+j*5.2)],homlok("bord_uv",(.42,.33,.18),(.040,.050,.062),2.1,4.6,.16)) for j in range(6)];[loft([E(36-j*1.4,27-j*1.1,1.4+j*5.2),E(36-j*1.4,27-j*1.1,2.1+j*5.2),E(32-j*1.5,23-j*1.2,2.1+j*5.2)],f,True,False) for j in range(7)]
    for i in range(n):
        a=2*pi*i/n;c,s=math.cos(a),math.sin(a);q=Vector((-s,c*.75,0)).normalized()*.22;loft([[V3(r*c,r*.75*s,z)+k*q for r,k in((r0,-1),(r0,1),(r0-2.0,1),(r0-2.0,-1))] for r0,z in((38.5,1.5),(39.5,14),(37,26),(31,37))],f,True,False)
    loft([E(23,16,33),E(20,13.5,38),E(6,4,40.5)],EZU());loft([E(36.4,27.3,1.0),E(36.4,27.3,1.5)],FEL(),False,False)
def acelhid():
    """konzolos rácsos acélhíd, 660 m; a pályaszint z=0"""
    m=anyag("hidzold",(.20,.30,.25),fe=.2,csorgas=.35);X=[-330+15*i for i in range(45)];top=lambda x:11+42*math.exp(-((abs(x)-165)/52)**2);bot=lambda x:-2.5-13*math.exp(-((abs(x)-165)/60)**2);H=lambda a,b,r=.55:henger(a,b,r,r,m,4,False)
    for y in(-10.5,10.5):
        for i,(a,b) in enumerate(zip(X,X[1:])):
            H((a,y,top(a)),(b,y,top(b)),.75);H((a,y,bot(a)),(b,y,bot(b)),.75);H((a,y,bot(a)),(a,y,top(a)),.5);H((a,y,bot(a)),(b,y,top(b)),.45) if (i%2==0) else H((a,y,top(a)),(b,y,bot(b)),.45)
        for x in(-165,165):[H((x+d,y,-15),(x,y,56),.9) for d in(-6,6)];gomb(x,y,57.5,1.0,ARA(),1,8)
    for i,a in enumerate(X):
        H((a,-10.5,top(a)),(a,10.5,top(a)),.4)
        if i%2==0 and i<44:H((a,-10.5,top(a)),(X[i+1],10.5,top(X[i+1])),.3)
    doboz(0,0,-1.6,660,22,1.4,anyag("hidlemez",(.23,.23,.23),fe=.2));[doboz(0,y,-.2,660,.3,1.2,m) for y in(-9.6,9.6)];ko=GRAN()
    for x in(-165,165,-329,329):doboz(x,0,-60,16 if abs(x)<200 else 9,32,46,ko,fas=.6);doboz(x,0,-15.2,18 if abs(x)<200 else 10,34,1.4,ko,fas=.2)
    [doboz(x,y,4,.5,.5,.5,FEL()) for x in X[::2] for y in(-9.8,9.8)]
# ---------- Bahrein ----------
def sakhir():
    """tízszintes, kerek homokszínű torony, eltolt erkélygyűrűkkel és sátortetővel"""
    h=anyag("homokko",(.78,.66,.47),fe=.12,csorgas=.25);v=anyag("homok_v",(.90,.82,.68),fe=.08);n=36;hasab([gy((0,0,z),10.5,10.5,n) for z in(0,41)],homlok("sak_uv",(.70,.60,.44),w=1.85,h=4.1,osz=.22))
    for j in range(9):
        z=4.1+j*4.1;a=j*.62;r=13.2+.9*math.sin(j*.7);o=len(OB);cx,cy=1.7*math.cos(a),1.7*math.sin(a);forgas(cx,cy,[(9,z-.35),(r,z-.35),(r+.25,z),(r+.25,z+1.15),(r,z+1.15),(r,z+.08),(9,z+.08)],h if j%2 else v,n);forgas(cx,cy,[(r-.6,z-.42),(r-.3,z-.42)],LED("sakfeny",(1.,.60,.22),1.5),n)
        for i in range(12):b=2*pi*i/12+a;henger((cx+(r-.5)*math.cos(b),cy+(r-.5)*math.sin(b),z),(cx+(r-.5)*math.cos(b),cy+(r-.5)*math.sin(b),z+3.8),.16,.16,v,6)
    s=FMEM();m=16;V=[];F=[] # sátor: hullámos kúp
    for j,(r,z) in enumerate(((17.5,41.0),(12,44.6),(7.2,49),(3.4,54.5),(1.0,60.5),(.15,63.5))):V+=[(r*(1+.07*(a%2)*(1 if j<3 else .3))*math.cos(pi*a/m),r*(1+.07*(a%2)*(1 if j<3 else .3))*math.sin(pi*a/m),z+(1.3*(a%2) if j==0 else .5*(a%2) if j==1 else 0)) for a in range(2*m)]
    q=2*m;F=[(j*q+a,j*q+(a+1)%q,(j+1)*q+(a+1)%q,(j+1)*q+a) for j in range(5) for a in range(q)];halo(V,F,s);halo([(x*.99,y*.99,z-.15) for x,y,z in V],[f[::-1] for f in F],s);henger((0,0,62),(0,0,69),.12,.05,VAS(),6)
    forgas(0,0,[(24,0),(24,5),(22.5,5.6),(12,5.6)],h,n);[lap([(-2.4,0),(-2.4,5),(2.4,5),(2.4,0)],[iv(0,-.01,2.9,4.1,8)],.8,v,RZ(2*pi*i/12)@T_((0,-24.3,0))) for i in range(12)];forgas(0,0,[(23.6,.3),(23.6,4.2)],UVS(),n)
# ---------- Katar ----------
def aranytal():
    """aranyfényű, tál alakú stadion háromszögmintás héjjal, 300 m"""
    n=60;pr=[(112,0),(121,10),(131,22),(140,36),(147,50),(151,63),(150,72)];c=[anyag("aranyh%d"%i,s,fe=.10,fs=.1,csorgas=.15) for i,s in enumerate(((.70,.44,.14),(.52,.31,.09),(.83,.58,.22)))];P=lambda j,a:(lambda r,z,t:V3(r*math.cos(t),r*math.sin(t)*.92,z))(*pr[j],2*pi*(a+.5*(j%2))/n);T=[[],[],[]]
    for j in range(len(pr)-1):
        for a in range(n):
            q=[P(j,a),P(j,a+1),P(j+1,a+1),P(j+1,a)] if j%2==0 else [P(j,a),P(j,a+1),P(j+1,a+1),P(j+1,a)]
            for k,t in enumerate(((q[0],q[1],q[3]),(q[1],q[2],q[3])) if j%2==0 else ((q[0],q[1],q[2]),(q[0],q[2],q[3]))):T[(a*7+j*3+k*2)%3].append(t)
    for l,m in zip(T,c):halo([p for t in l for p in t],[(3*i,3*i+1,3*i+2) for i in range(len(l))],m)
    [henger(P(j,a),P(j+1,a),.42,.42,c[2],4,False) for j in range(len(pr)-1) for a in range(0,n,1)];f=LED("arany",(1.,.56,.16),1.7)
    for j in(1,3,5):
        for a in range(0,n,2):p=P(j,a);gomb(p.x*1.004,p.y*1.004,p.z,1.3,f,1,6)
    for j in(2,4,6):csov([P(j,a+.5*(j%2)*0)*1.003 for a in range(n+1)],.55,f,5)
    E=lambda r,z:[V3(r*math.cos(2*pi*a/n),r*.92*math.sin(2*pi*a/n),z) for a in range(n)];loft([E(150,72),E(146,76),E(92,79),E(90,76.5),E(140,71)],FMEM(),False,False);loft([E(140,62),E(66,3)],anyag("ules_ar",(.62,.50,.30),fe=.2,fs=.8),False,False);halo(E(66,2.9),[tuple(range(n))],anyag("gyep_st",(.12,.30,.06),fe=.2))
def felhold():
    """félhold alakú ikertorony, 211 m"""
    u=homlok("felh_uv",(.72,.60,.40),(.032,.044,.056),4.,4.2,.42);G=[];m=30
    for i in range(m+1):
        t=-2.25+4.5*i/m;w=15.5*(1-abs(t/2.3)**1.7)**.7+2.2;x,z=96*math.sin(t),104-92*math.cos(t);d=Vector((math.sin(t),0,-math.cos(t)));c=V3(x,0,z);dy=17*(1-.45*abs(t/2.25));G.append([c-d*w+Vector((0,-dy,0)),c+d*w+Vector((0,-dy*.72,0)),c+d*w+Vector((0,dy*.72,0)),c-d*w+Vector((0,dy,0))])
    hasab(G,u);[halo(q,[(0,1,2,3)],EZU()) for q in(G[0],G[-1])];k=EZU()
    for a,b in((0,1),(3,2)):
        P=[q[b] for q in G];csov([(p.x,p.y+(-.2 if a==0 else .2),p.z) for p in P],1.3,LED("felhold",(1.,.70,.34),1.6),5)
    forgas(0,0,[(46,-2),(46,9),(40,12),(20,14)],anyag("homok_v",(.90,.82,.68),fe=.08),40);hasab([gy((0,0,z),46.2,46.2,40) for z in(1,8)],homlok("felh_also",(.80,.72,.55),w=4,h=7,osz=.6))
# ---------- Barcelona ----------
def furesz():
    """fűrészfogas, kerekded sziklatornyokból álló hegy a láthatáron (900 m széles)"""
    s=anyag("konglomerat",(.215,.170,.145),fe=.30,fs=.03,csorgas=.8);s2=anyag("konglomerat2",(.165,.135,.118),fe=.35,fs=.04,csorgas=.8);z=anyag("hegyzold",(.055,.075,.036),fe=.4,fs=.03);N=96;H=lambda t:(math.sin(pi*min(1,max(0,t)))**.55)*(.72+.28*math.sin(t*9+1))
    for i in range(N):
        t=(i+.5)/N;x=-430+860*t+R.uniform(-5,5);h=190*H(t)*(.74+.40*R.random());y=R.uniform(-26,26)-14*(i%3);r=R.uniform(13,23);forgas(x,y,[(r*1.35,-20),(r*1.12,h*.35),(r*1.0,h*.68),(r*.86,h*.86),(r*.58,h*.96),(r*.24,h*1.0),(0,h*1.012)],s if i%3 else s2,11);me=OB[-1].data
        for q in me.vertices:q.co+=Vector([noise.noise(q.co*.045+Vector((k*31,0,0)))*9+noise.noise(q.co*.13+Vector((k*17,5,0)))*4 for k in(0,1,2)])
        for q in me.polygons:q.use_smooth=False
    V=[];K=46;Q=((-190,-30),(-120,.10),(-60,.46),(-22,.72),(30,.72),(120,.1),(190,-30))
    for y,f in Q:V+=[(-560+1120*a/K,y+10*math.sin(a*1.7+y),(150*H((a/K*1120-130)/860)*f if f>0 else f)*(1+.16*math.sin(a*2.3+y*.1))) for a in range(K+1)]
    halo(V,[(j*(K+1)+a,j*(K+1)+a+1,(j+1)*(K+1)+a+1,(j+1)*(K+1)+a) for j in range(len(Q)-1) for a in range(K)],z,True)
# ---------- Interlagos ----------
def adotorony():
    """piros-fehér rácsos adótorony, 96 m"""
    p=anyag("adopiros",(.62,.045,.025),fe=.15);f=anyag("adofeher",(.85,.84,.80),fe=.12);racsostorony(lambda z:max(.55,6.2*(1-z/104)),1.05,.24,p,f,84);henger((0,0,84),(0,0,96),.30,.10,p,6);w=anyag("adotanyer",(.88,.88,.86),fe=.06)
    for i in range(9):a=i*2.1;z=38+i*5;r=max(.55,6.2*(1-z/104))+.6;c=V3(r*math.cos(a),r*math.sin(a),z);henger(c,c+Vector((math.cos(a),math.sin(a),0))*.7,.3,1.25,w,12)
    for z in(30,58):q=max(.55,6.2*(1-z/104))*2+2.2;doboz(0,0,z,q,q,.25,SAC());[doboz(x,0,z,.08,q,1.1,p) for x in(-q/2,q/2)]
    for z in(30,58,84,96):[gomb(x,0,z+1.3,.35,LED("ado",(1.,.05,.02),2.4),1,8) for x in((-3,3) if z<60 else(0,))]
    doboz(12,3,-1,9,6,4.6,FBET(),fas=.05);doboz(12,-.05,.0,1.2,.2,2.3,VAS());doboz(12,3,3.6,9.8,6.8,.25,TERM())
def kehely():
    """kehely alakú beton víztorony, 34 m"""
    f=anyag("kehelyfeher",(.84,.84,.80),fe=.14,csorgas=.8);k=anyag("kehelykek",(.05,.20,.48),fe=.12);forgas(0,0,[(2.6,-1),(2.2,3),(1.9,18),(2.1,20.5),(4.2,24),(7.4,28.2),(8.0,29.6)],f,28);forgas(0,0,[(8.02,29.6),(8.05,32.2)],k,28);forgas(0,0,[(8.0,32.2),(8.0,33.4),(7.6,33.4),(5,34.3),(.6,34.9),(.6,35.6),(0,35.7)],f,28);[henger((2.0+.35,y,1),(2.2+.35,y,20),.04,.04,VAS(),4) for y in(-.25,.25)];gomb(0,0,36,.25,LED("ado",(1.,.05,.02),2.4),1,8);doboz(0,-2.4,-.5,1.1,.5,2.6,VAS())
# ---------- városképek ----------
def villa_t1():
    """aranykoronás üvegtorony, 292 m"""
    k=homlok("t1",(.30,.33,.38),(.032,.045,.062),3.,3.4,.28);a=anyag("aranykorona",(.78,.50,.13),fe=.08);hasab([tgl(46,38,z,7) for z in(0,180)],k,TERM());hasab([tgl(38,32,z,6) for z in(180,252)],k,TERM());hasab([tgl(38.4,32.4,z,6) for z in(252,281)],homlok("t1a",(.78,.50,.13),(.60,.36,.08),4.,4.,.35),a);hasab([tgl(24,20,z,3) for z in(281,292)],a,a)
    [hasab([tgl(46.8,38.8,z,7) for z in(z0,z0+1.2)],EZU()) for z0 in range(28,181,38)];[doboz(sx*23.1,0,8,.7,3,238 if 0 else 172,EZU()) for sx in(-1,1)];doboz(0,0,0,60,52,16,homlok("t1p",(.55,.54,.50),w=5,h=5,osz=.6));[doboz(x,0,281,.4,33,.8,LED("korona",(1.,.72,.30),1.4)) for x in(-19.4,19.4)]
def villa_t2():
    """sötét üveghasáb ferde tetővel, 236 m"""
    k=homlok("t2",(.16,.18,.21),(.026,.038,.052),2.6,3.7,.16);r=tgl(44,30,0,0);t=[(x,y,206+(x+22)*.68) for x,y,_ in r];hasab([r,t],k,UVS());[doboz(x,-15.2,0,.8,.5,204+(x+22)*.68,EZU()) for x in(-21.6,-7.2,7.2,21.6)];doboz(0,0,0,58,44,12,homlok("t2p",(.62,.61,.58),w=6,h=5.5,osz=.5));henger((20,0,230),(20,0,262),.7,.12,EZU(),6);gomb(20,0,262,.7,LED("ado",(1.,.05,.02),2.4),1,8)
def villa_t3():
    """fehér lakótorony erkélyekkel, 128 m"""
    f=anyag("lakofeher",(.84,.82,.77),fe=.1,csorgas=.3);k=homlok("t3",(.80,.78,.72),(.034,.046,.058),3.4,3.2,.7);hasab([tgl(26,20,z) for z in(0,122)],k,TERM())
    for j in range(37):
        z=6+j*3.2
        for x in(-7.4,7.4):doboz(x,-10.9,z,8.6,2.4,.22,f);doboz(x,-12.0,z+.2,8.6,.1,1.0,UVS() if j%2 else f)
        [doboz(s*13.6,3,z,1.6,7,.22,f) for s in(-1,1)]
    [doboz(x,-10.4,0,.6,1.4,122,f) for x in(-12.4,0,12.4)];doboz(0,2,122,14,10,6,f);henger((-3,2,128),(-3,2,133),2.6,2.6,FBET(),12);doboz(0,0,0,38,30,6,homlok("t3p",(.70,.68,.62),w=5,h=5.5,osz=.6))
def villa_t4():
    """lépcsős, homokszínű kőtorony tűvel, 172 m"""
    k=homlok("t4",(.60,.50,.38),(.030,.040,.051),2.5,3.6,.62,cs=.4);[hasab([tgl(w,d,z) for z in(a,b)],k,TERM()) for w,d,a,b in((52,40,0,44),(40,32,44,88),(28,24,88,122),(17,15,122,140))];[doboz(0,0,z,w+1.2,d+1.2,1.6,anyag("kopark",(.68,.60,.48),fe=.15,csorgas=.4)) for w,d,z in((52,40,43.4),(40,32,87.4),(28,24,121.4),(17,15,139.4))];hasab([tgl(11,10,141),tgl(3,3,152)],anyag("rezold",(.20,.36,.29),fe=.2));henger((0,0,151),(0,0,172),.8,.1,VAS(),6);gomb(0,0,172,.6,LED("ado",(1.,.05,.02),2.4),1,8)
def villa_t5():
    """karcsúsodó, ovális kék üvegtorony, 268 m"""
    k=homlok("t5",(.42,.50,.56),(.030,.046,.060),3.,3.8,.20);n=28;E=lambda s,z,d=0:[V3(23*s*math.cos(2*pi*i/n+d),16*s*math.sin(2*pi*i/n+d),z) for i in range(n)];hasab([E(1+.10*math.sin(pi*t*1.05)-.42*t**2.4,252*t,t*.5) for t in[i/12 for i in range(13)]],k,EZU());P=E(.68,252,.5);loft([P,E(.62,268,.5),E(.60,268,.5),E(.66,252,.5)],EZU(),False,False);loft([E(.69,251,.5),E(.69,252,.5)],LED("t5",(.55,.80,1.),1.5),False,False);doboz(0,0,0,60,46,11,homlok("t5p",(.60,.62,.62),w=5,h=5,osz=.4))
def villa_t6():
    """téglás-betonos lakótömb, 64 m"""
    k=homlok("t6",(.52,.36,.27),(.032,.043,.054),3.2,3.1,.85,cs=.4);k2=homlok("t6b",(.72,.68,.60),(.032,.043,.054),3.,3.1,.8,cs=.5);hasab([tgl(34,17,z) for z in(0,58)],k,TERM());hasab([tgl(15,24,z,0,-21,2) for z in(0,64)],k2,TERM());[doboz(x,-8.9,3+j*3.1,6,1.3,.2,FBET()) for j in range(17) for x in(-4,7)];[henger((x,3,58),(x,3,61.5),1.5,1.5,anyag("tartalykek",(.10,.24,.48),fe=.1),10) for x in(4,9)];doboz(12,2,58,6,6,4,k2)
# ---------- élet a pályák körül: ballonok, lampionok, sátrak, fények ----------
def holeg_(szinek,minta):
    """hőlégballon, 26 m magas; a szeletek színe a mintából"""
    n=20;pr=[(1.5,4.2),(2.6,6.2),(4.6,9.2),(6.8,12.4),(8.4,15.6),(9.2,18.8),(9.0,21.6),(7.6,24.2),(5.2,26.0),(2.4,27.0),(.05,27.3)]
    P=spl([(r,0,z) for r,z in pr],3);m=[anyag("ballon%d_%s"%(i,minta),c,fe=.05,folt=0,**{"fény":.10}) for i,c in enumerate(szinek)];S=[[] for _ in m];V=[]
    for j,q in enumerate(P):
        for a in range(n*2):f=2*pi*a/(n*2);r=q[0]*(1+(.030 if a%2 else -.012));V.append((r*math.cos(f),r*math.sin(f),q[2]))
    k=n*2
    for j in range(len(P)-1):
        for a in range(k):
            sz={"csik":(a//2)%len(m),"cikk":(j+(a//2)%4 if (a//2)%4<3 else j+1)//3%len(m),"ov":[0,0,1,2,1,0,0,2,0,0][min(9,j*10//(len(P)-1))]%len(m)}[minta];S[sz].append((j*k+a,j*k+(a+1)%k,(j+1)*k+(a+1)%k,(j+1)*k+a))
    for f,mm in zip(S,m):
        idx=sorted({i for q in f for i in q});h={i:j for j,i in enumerate(idx)};halo([V[i] for i in idx],[tuple(h[i] for i in q) for q in f],mm,True)
    b=anyag("kosar",(.30,.17,.07),fe=.2);doboz(0,0,0,1.7,1.3,1.15,b,fas=.08);doboz(0,0,1.1,1.85,1.45,.12,anyag("borszegely",(.09,.045,.02)));[henger((x*.8,y*.6,1.2),(x*1.05,y*1.05,4.3),.03,.03,VAS(),4) for x in(-1,1) for y in(-1,1)]
    henger((0,0,2.7),(0,0,3.2),.28,.22,EZU(),8);henger((0,0,3.2),(0,0,4.3),.22,.03,LED("lang",(1.,.55,.16),2.2),6)
    for x in(-.42,.38):henger((x,0,1.15),(x,0,1.85),.18,.15,anyag("ember%d"%(x>0),(.10,.13,.22) if x>0 else (.42,.06,.05)),6);henger((x,0,1.85),(x,0,2.1),.11,.09,anyag("bor",(.45,.28,.19)),6)
def holeg_a():holeg_([(.80,.05,.03),(.93,.90,.82),(.95,.55,.04)],"csik")
def holeg_b():holeg_([(.03,.14,.42),(.93,.62,.06),(.90,.88,.82)],"cikk")
def holeg_c():holeg_([(.05,.38,.34),(.92,.90,.84),(.85,.20,.05)],"ov")
def lampion():
    """a pálya fölé kifeszített piros lampionsor (44 m)"""
    p=LED("lampion",(1.,.10,.035),.75);a=anyag("lampionarany",(.80,.48,.10),fe=.06);z=lambda x:12.4+3.0*(x/22)**2
    for s in(-1,1):henger((s*22,0,-1),(s*22,0,16.5),.18,.12,anyag("lakkoszlop",(.42,.02,.02),fe=.1),8);forgas(s*22,0,[(.30,16.4),(.30,16.7),(.02,17.3)],a,8)
    csov([(x,0,z(x)) for x in range(-22,23,2)],.024,VAS(),4)
    for i in range(15):
        x=-20.3+i*2.9;h=z(x);r=.62+.14*(i%2);forgas(x,0,[(.24,h-.35),(r*.80,h-.55),(r,h-.95),(r*.80,h-1.35),(.24,h-1.55)],p,10);[forgas(x,0,[(.27,h+d),(.27,h+d+.14)],a,8) for d in(-.42,-1.66)];henger((x,0,h),(x,0,h-.3),.02,.02,VAS(),3);henger((x,0,h-1.66),(x,0,h-2.5),.09,.03,anyag("rojt",(.72,.03,.02)),5)
def sator():
    """fehér sivatagi sátorsor három csúccsal, szőnyeggel, meleg belső fénnyel"""
    f=FMEM();b=anyag("bordo",(.24,.02,.045),fe=.1);a=anyag("rezdisz",(.62,.38,.12),fe=.1);n=12
    for c in(-13,0,13):
        V=[];R_=[(0,8.6),(.5,7.4),(1.5,5.9),(3.4,4.5),(5.6,3.6),(6.5,3.25)]
        for r,z in R_:
            for k in range(4*n):
                u=k/n;s=int(u);t=u-s;q=[(-1+2*t,-1),(1,-1+2*t),(1-2*t,1),(-1,1-2*t)][s];l=math.hypot(*q);w=r/6.5;q=(q[0]/l*(1-w)+q[0]*w,q[1]/l*(1-w)+q[1]*w);V.append((c+q[0]*r,q[1]*r,z-(.32*w*math.sin(pi*t)**2 if r>3 else 0)))
        m=4*n;halo(V,[(j*m+k,(j+1)*m+k,(j+1)*m+(k+1)%m,j*m+(k+1)%m) for j in range(len(R_)-1) for k in range(m)][::1],f,True);L=V[-m:]
        halo([(x,y,z+.02) for x,y,z in L]+[(x*1+(x-c)*.004,y*1.004,z-.55) for x,y,z in L],[(k,m+k,m+(k+1)%m,(k+1)%m) for k in range(m)],b)
        [henger((c+x*6.4,y*6.4,0),(c+x*6.4,y*6.4,3.3),.10,.08,a,6) for x in(-1,1) for y in(-1,1)];henger((c,0,0),(c,0,9.4),.12,.05,a,6);forgas(c,0,[(.0,9.9),(.16,9.7),(.0,9.4)],a,6)
        halo([(c-6.3,6.3,0),(c+6.3,6.3,0),(c+6.3,6.3,3.2),(c-6.3,6.3,3.2)],[(0,1,2,3)],anyag("satorfal",(.52,.30,.18),fe=.2,**{"fény":.10}));doboz(c,0,0,11.6,11.6,.12,b);[doboz(c+x,3.6,.12,3.4,1.3,.55,anyag("parna%d"%(x>0),(.50,.05,.06) if x>0 else (.62,.36,.08))) for x in(-2.6,2.6)];doboz(c,1.6,.12,1.6,1.6,.4,a)
        doboz(c,0,3.55,2.2,2.2,.25,LED("satorfeny",(1.,.68,.34),1.7));doboz(c,-6.45,3.0,12.4,.10,.12,LED("satorfeny",(1.,.68,.34),1.7))
def feniv():
    """csúcsíves kapu a pálya fölött (44 m), áttört ráccsal és fényvonalakkal"""
    f=anyag("ivfeher",(.86,.83,.76),fe=.08,csorgas=.1);l=LED("ivfeny",(1.,.10,.34),4.2);w=LED("ivfeny_b",(1.,.72,.40),3.4);H=lambda x:15.2-9.6*(abs(x)/21.)**2.3+(1.5*(1-abs(x)/5.)if abs(x)<5 else 0)
    X=[-21+i*1.5 for i in range(29)];K=[(-21.,0),(-21.,3)]+[(x,H(x)) for x in X]+[(21.,3),(21.,0)]
    for y in(-.9,.9):csov([(x*1.0,y,z) for x,z in K],.24,f,6);csov([(x*1.075,y,z*1.085+(.5 if z>1 else 0)) for x,z in K],.24,f,6)
    csov([(x,-1.24,z) for x,z in K],.24,l,4);csov([(x*1.075,-1.24,z*1.085+(.5 if z>1 else 0)) for x,z in K],.20,w,4);csov([(x,1.24,z) for x,z in K],.24,l,4)
    Q=[(Vector((a[0],0,a[1])),Vector((a[0]*1.075,0,a[1]*1.085+(.5 if a[1]>1 else 0)))) for a in K]
    for (a,b),(c,d) in zip(Q,Q[1:]):henger(a,d,.09,.09,f,4,False);henger(b,c,.09,.09,f,4,False)
    for s in(-1,1):doboz(s*21.8,0,-1,3.4,3.4,2.4,FBET(),fas=.1);doboz(s*21.8,-1.8,.3,2.2,.08,.7,w)
MERET=dict(kilato=1024,szarny=1024,lotusz=256,stadion=1024,mecset=1024,rezkupola=1024,papel=256,gomb_racs=512,bordas=1024,acelhid=512,sakhir=1024,aranytal=1024,felhold=1024,furesz=1024,adotorony=512,kehely=512,villa_t1=1024,villa_t2=1024,villa_t3=1024,villa_t4=1024,villa_t5=1024,villa_t6=1024)
MERET.update(holeg_a=512,holeg_b=512,holeg_c=512,lampion=256,sator=512,feniv=512);g.MERET.update(MERET);KRIT=dict(holeg_a=1,holeg_b=1,holeg_c=1,lampion=1,sator=.6,feniv=1,kilato=.35,szarny=.5,lotusz=.5,stadion=.5,mecset=.35,rezkupola=.7,papel=1,gomb_racs=.4,bordas=.5,acelhid=.6,sakhir=.4,aranytal=.5,felhold=.8,furesz=1,adotorony=.35,kehely=.6,villa_t3=.35)
# csak messziről látszó tárgyak: egyetlen, ritkított változat kell belőlük
EGY=("feniv","holeg_a","holeg_b","holeg_c","lampion","acelhid","aranytal","felhold","furesz","gomb_racs","papel","villa_t1","villa_t2","villa_t3","villa_t4","villa_t5","villa_t6")
if __name__=="__main__":
    ki=sys.argv[1];gy_=os.environ.get("GYORS")
    for n in sys.argv[2:] or list(MERET):
        t=tempfile.mkdtemp();tiszta();bpy.context.scene.cycles.samples=6 if gy_ else 20;globals()[n]();g.kesz(n,t);p=os.path.join(ki,"w_"+n+".glb");shutil.move(os.path.join(t,"g_"+n+".glb"),p);ritkit(p,p if n in EGY else p[:-4]+"_lod1.glb",KRIT.get(n,.8),1024 if n.startswith("villa") else 512 if n in EGY else 256)
