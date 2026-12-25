"""Valódi versenypályák jellegzetes építményei. Használat: python valos_modellek.py <kimenet> [név ...]
A garda/helvetia/nippon_modellek.py eszközeire épül; a kész fájl v_<név>.glb és v_<név>_lod1.glb. Méter; az előlap -Y (a játékban +Z)."""
import sys,os,math,random,tempfile,shutil
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import garda_modellek as g,nippon_modellek as n_
from nippon_modellek import *
pi=math.pi
RK=lambda:anyag("romko",(1.02,.97,.88),kep="kofal",lept=.17,fe=.45,csorgas=.55)
RS=lambda:anyag("romko_s",(.66,.63,.58),kep="kofal",lept=.15,fe=.45,csorgas=.5)
SOT=lambda:anyag("sotetbent",(.03,.028,.026));FENYL=lambda:anyag("agyagpala",(.13,.14,.16),fe=.35)
TEG=lambda:anyag("rtegla",(1.10,.62,.42),kep="stone-wall",lept=.55,fe=.35,csorgas=.5)
def romkor(x,y,r0,r1,z0,h,tor,k,v=1.3,n=40,sd=1,al=(0,2*pi)):
    """kör alaprajzú falazat: sugár alul r0, felül r1, vastagság v; a teteje tor méterig letöredezett"""
    q=random.Random(sd);fz=[q.random()*6 for _ in range(3)];a0,a1=al;telj=a1-a0>6.2;N=n if telj else n+1
    def t(a):return h-tor*max(0,min(1,.5+.38*math.sin(a+fz[0])+.25*math.sin(2.3*a+fz[1])+.16*math.sin(5.7*a+fz[2])+q.random()*.10))
    A=[a0+(a1-a0)*i/n for i in range(N)];T=[t(a) for a in A];zz=[z0,(z0+0)/2,0,h*.33];V=[];F=[]
    G=[]
    for z in zz:G.append([(x+(r0+(r1-r0)*max(0,z)/h)*math.cos(a),y+(r0+(r1-r0)*max(0,z)/h)*math.sin(a),z) for a in A])
    G.append([(x+(r0+(r1-r0)*t_/h)*math.cos(a),y+(r0+(r1-r0)*t_/h)*math.sin(a),t_) for a,t_ in zip(A,T)]);G.append([(x+(r1-v)*math.cos(a),y+(r1-v)*math.sin(a),t_-.15) for a,t_ in zip(A,T)]);G.append([(x+(r1-v)*math.cos(a),y+(r1-v)*math.sin(a),z0) for a in A])
    for r in G:V+=r
    m=N if telj else N-1
    for j in range(len(G)-1):
        for i in range(m):b=(i+1)%N;F.append((j*N+i,j*N+b,(j+1)*N+b,(j+1)*N+i))
    if not telj:
        for i in(0,N-1):F.append(tuple(j*N+i for j in range(len(G)))[::(1 if i else -1)])
    halo(V,F,k)
def romfal(p,q,h0,h1,v,k,sd=1,ly=(),z0=-3.,tor=.9):
    """egyenes falszakasz p és q között, letöredezett tetővel; ly: (hely 0-1, z, szélesség, magasság) nyílások"""
    r=random.Random(sd);L=math.hypot(q[0]-p[0],q[1]-p[1]);a=math.atan2(q[1]-p[1],q[0]-p[0]);n=max(3,int(L/1.3));f1,f2=r.random()*6,r.random()*6;K=[(-L/2,z0)]
    for i in range(n+1):t=i/n;K.append((-L/2+L*t,h0+(h1-h0)*t-tor*max(0,.5+.4*math.sin(L*t*.45+f1)+.3*math.sin(L*t*1.3+f2)+r.random()*.35)))
    K.append((L/2,z0));lap(K,[iv(-L/2+L*t,z,w,h,6) for t,z,w,h in ly],v,k,T_(((p[0]+q[0])/2,(p[1]+q[1])/2,0))@RZ(a)@T_((0,-v/2,0)))
def partazat(x,y,r,z,k,n=14,h=1.5,v=.55):
    for i in range(n):a=2*pi*(i+.5)/n;doboz(x+r*math.cos(a),y+r*math.sin(a),z,v,2*pi*r/n*.56,h,k,rz=a,fas=.03)
# ---------- Nürburg vára: kerek öregtorony kettős falgyűrűvel a bazaltkúpon ----------
def varrom():
    k,s=RK(),RS();romkor(0,0,5.6,5.1,-4,23,.0,k,1.6,48,3)
    for z in(17.6,):
        for i in range(26):a=2*pi*i/26;doboz(5.35*math.cos(a),5.35*math.sin(a),z,.7,.34,.8,s,rz=a)
        forgas(0,0,[(5.1,18.35),(5.85,18.4),(5.85,18.8),(5.75,19.4),(5.75,20.3),(5.2,20.3),(5.2,19.)],k,48)
    halo([(5.3*math.cos(2*pi*i/32),5.3*math.sin(2*pi*i/32),19.1) for i in range(32)],[tuple(range(32))],s)
    partazat(0,0,5.48,20.25,k,14,1.6)
    for z,a in((5,-1.3),(9.5,-1.75),(13.8,-1.2),(9,.6),(14,2.4)):doboz(5.32*math.cos(a),5.32*math.sin(a),z,.5,.55,1.5,SOT(),rz=a)
    henger((0,0,19),(0,0,28.5),.07,.04,VAS(),6)
    # belső vár: tízszögű gyűrűfal félkör tornyokkal
    B=[(19*math.cos(2*pi*i/10+.2)*1.18+3,19*math.sin(2*pi*i/10+.2)) for i in range(10)];H=[6.5,8.2,7,4.2,5.5,8.8,9.4,7.2,3.8,5.4]
    for i in range(10):
        p,q=B[i],B[(i+1)%10];ly=[(.3,2.8,.8,1.7),(.7,2.6,.8,1.7)] if i%3==1 else [(.5,-.2,2.8,3.9)] if i==7 else []
        romfal(p,q,H[i],H[(i+1)%10],1.5,k,40+i,ly)
    for i in(0,2,4,6,8):romkor(*B[i],3.4,3.1,-5,H[i]+2.6,2.6 if i!=6 else .8,k,1.,26,70+i)
    # palota maradványa ablakokkal
    romfal((-15,6),(-4,12.5),9.5,7,1.1,k,91,[(.2,1,1.2,2.2),(.5,1,1.2,2.2),(.8,1,1.2,2.2),(.35,5,1,1.6),(.68,5,1,1.6)],tor=2.2);romfal((-15,6),(-17,-2),9.,4.5,1.1,k,92,[(.5,1.2,1.1,2.)],tor=2.)
    # külső gyűrű alacsony fallal, kaputorony
    C=[(33*math.cos(2*pi*i/14)*1.1,33*math.sin(2*pi*i/14)) for i in range(14)]
    for i in range(14):
        if i!=10:romfal(C[i],C[(i+1)%14],2.6+1.6*math.sin(i*1.9),2.6+1.6*math.sin(i*1.9+1.9),1.2,s,110+i,z0=-7.,tor=1.6)
    for i in(1,5,8,12):romkor(*C[i],3.6,3.3,-8,4.2,2.2,s,1.,24,130+i)
    a=((C[10][0]+C[11][0])/2,(C[10][1]+C[11][1])/2);lap([(-4,-6),(-4,8.6),(4,8.6),(4,-6)],[iv(0,-1.6,3.2,4.8,10),iv(-2.3,5.4,.6,1.2,4),iv(2.3,5.4,.6,1.2,4)],5.,k,T_((a[0],a[1]-2.5,0)));kontyteto_(a[0],a[1],8.6,8.,5.,4.2)
def kontyteto_(x,y,z,w,d,m):
    v=[(x-w/2-.4,y-d/2-.4,z),(x+w/2+.4,y-d/2-.4,z),(x+w/2+.4,y+d/2+.4,z),(x-w/2-.4,y+d/2+.4,z),(x-w*.2,y,z+m),(x+w*.2,y,z+m)];halo(v,[(0,1,5,4),(1,2,5),(2,3,4,5),(3,0,4),(3,2,1,0)],FENYL())
# ---------- víztorony: nyolcszögű téglatorony, felül kiugró, ablakos fej ----------
def viztorony():
    t,f=TEG(),anyag("vfeher",(.80,.78,.72),fe=.2,csorgas=.5);A=[2*pi*i/8+pi/8 for i in range(8)]
    def gy8(r,z):return[(r*math.cos(a),r*math.sin(a),z) for a in A]
    loft([gy8(6.2,-3),gy8(6.2,3.2)],f,sima=False);loft([gy8(5.6,3.2),gy8(5.2,34)],t,sima=False);loft([gy8(5.7,34),gy8(6.9,36.2),gy8(6.9,37)],f,sima=False);loft([gy8(6.6,37),gy8(6.6,46)],t,sima=False);loft([gy8(7.1,46),gy8(7.1,46.8),gy8(6.8,46.9)],f,sima=False);loft([gy8(6.9,46.8),gy8(1.2,50.4),gy8(.9,53)],anyag("patina_v",(.22,.40,.34),fe=.35,csorgas=.4),sima=False)
    for i in range(8):
        a=2*pi*i/8+pi/4*0;c,s=math.cos(a+pi/4),math.sin(a+pi/4);M=lambda r,z:T_((r*c,r*s,z))@RZ(a+pi/4+pi/2)
        for z in(8,14,20,26):
            if i%2==0:lap(tegla(0,0,1.5,2.6),[tegla(0,.2,1.1,2.2)],.25,f,M(5.30-(z-3)*.012,z));doboz((4.98-(z-3)*.012)*c,(4.98-(z-3)*.012)*s,z+.2,.4,1.1,2.2,ABL(),rz=a+pi/4)
        for e in(-1.4,0,1.4):lap(tegla(e,38.4,1.15,5.6),[tegla(e,38.6,.85,5.2)],.3,f,M(6.28,0))
        doboz(6.02*c,6.02*s,38.4,.3,4.2,5.4,ABL(),rz=a+pi/4)
    doboz(0,-6.1,-.5,3,1.4,3.6,f);doboz(0,-6.7,0,1.6,.4,2.5,SOT());henger((0,0,53),(0,0,60),.09,.04,VAS(),6)
# ---------- Rocca: négyszögű téglavár köpcös saroktornyokkal és öregtoronnyal ----------
def rocca():
    t=TEG();f=anyag("vfeher",(.80,.78,.72),fe=.2,csorgas=.5);W=21
    for i,(x,y) in enumerate(((-W,-W),(W,-W),(W,W),(-W,W))):
        forgas(x,y,[(8.6,-4),(7.6,3.5),(7.35,3.6),(7.6,3.9),(7.35,4.2),(7.35,10.6),(8.1,12.2),(8.1,14.4),(7.4,14.4),(7.4,13.)],t,40);halo([(x+7.5*math.cos(2*pi*j/32),y+7.5*math.sin(2*pi*j/32),13.) for j in range(32)],[tuple(range(32))],RS());partazat(x,y,7.75,14.35,t,16,1.5,.6)
        for j in range(32):a=2*pi*j/32;doboz(x+7.65*math.cos(a),y+7.65*math.sin(a),10.9,.75,.4,1.3,t,rz=a)
    for k in range(4):
        M=RZ(pi/2*k)@T_((0,-W-1.5,0));lap([(-W,-4),(-W,11.4),(W,11.4),(W,-4)],[iv(0,-.5,4.2,6.4,10)] if k==0 else [],3.,t,M)
        for i in range(15):e=-W+8.6+i*(2*W-17.2)/14;o=doboz(0,0,0,1.35,.6,1.5,t);o.data.transform(M@T_((e,.3,11.35)))
        o=doboz(0,0,0,2*W-14,.5,.35,f);o.data.transform(M@T_((0,-.1,3.6)))
    doboz(0,0,10.6,2*W,2*W,.4,RS());doboz(7,8,-1,11,11,25,t)
    for i in range(6):
        for a,b in((-1,0),(1,0),(0,-1),(0,1)):doboz(7+a*5.4+b*(i-2.5)*1.9,8+b*5.4+a*(i-2.5)*1.9,24,.6 if a else 1.2,1.2 if a else .6,1.5,t)
    for z in(14,19):
        for e in(-2.4,2.4):doboz(7+e,2.45,z,1.,.2,1.9,SOT())
# ---------- óriás acélív és talapzat a kos szobrához (rozsdás szegecselt lemez) ----------
def kosiv():
    r=anyag("korten",(.40,.150,.062),fe=.45,fs=.9,csorgas=.6);rs=anyag("korten_s",(.26,.095,.045),fe=.4);b=anyag("beton",(.52,.51,.49),fe=.35,csorgas=.6);RR=11.5;n=26;V=[];F=[]
    G=[]
    for i in range(n+1):
        a=pi*i/n;w=1.25+.75*abs(math.cos(a))**1.5;d=1.5+.8*abs(math.cos(a));c,s=math.cos(a),math.sin(a);yy=s*(RR+1.5)+.0;G.append([((RR-w/2)*c,-d/2,yy-w/2*s),((RR+w/2)*c,-d/2,yy+w/2*s),((RR+w/2)*c,d/2,yy+w/2*s),((RR-w/2)*c,d/2,yy-w/2*s)])
    for i in range(n):
        A,B=[Vector(p) for p in G[i]],[Vector(p) for p in G[i+1]];loft([[p.lerp(q,.012) for p,q in zip(A,B)],[p.lerp(q,.988) for p,q in zip(A,B)]],r,sima=False)
        if i:
            m=sum(A,Vector())/4;loft([[m+(p-m)*1.05-(A[0]-B[0])*.03 for p in A],[m+(p-m)*1.05+(A[0]-B[0])*.03 for p in A]],rs,sima=False)
            for j in(0,1):
                for e in(.2,.5,.8):p=A[j*2].lerp(A[(j*2+1)%4],e);henger(p,p+Vector((0,-.13 if j==0 else .13,0)),.085,.07,rs,7)
    for s in(-1,1):doboz(s*RR,0,-2.5,4.4,4.6,2.9,b,fas=.12)
    doboz(0,0,-2.5,15,7.5,3.1,b,fas=.15);doboz(0,0,.6,13.4,6.,.35,b,fas=.08)
g.MERET.update(MERET:=dict(varrom=2048,viztorony=1024,rocca=2048,kosiv=1024));KRIT=dict(varrom=.22,viztorony=.3,rocca=.2,kosiv=.3)
if __name__=="__main__":
    ki=sys.argv[1]
    for n in sys.argv[2:] or list(MERET):
        if os.environ.get("GYORS"):g.MERET[n]=MERET[n]//2
        t=tempfile.mkdtemp();tiszta();bpy.context.scene.cycles.samples=6 if os.environ.get("GYORS") else 20;globals()[n]();g.kesz(n,t);p=os.path.join(ki,"v_"+n+".glb");shutil.move(os.path.join(t,"g_"+n+".glb"),p);ritkit(p,p[:-4]+"_lod1.glb",KRIT[n],512 if MERET[n]>=1024 else 256)
