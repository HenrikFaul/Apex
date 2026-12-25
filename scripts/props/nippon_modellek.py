"""Grand Prix Nippon — épületek, szobrok, kellékek. Használat: python nippon_modellek.py <kimenet> [név ...]
A garda/dolomiti/helvetia_modellek.py eszközeire épül; a kész fájl n_<név>.glb és n_<név>_lod1.glb. Méter; az előlap -Y (a játékban +Z)."""
import sys, os, math, random, tempfile, shutil
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import garda_modellek as g, helvetia_modellek as h
from helvetia_modellek import *
import numpy as np
pi=math.pi;R=random.Random(41);RX=lambda a:Matrix.Rotation(a,4,"X");RY=lambda a:Matrix.Rotation(a,4,"Y");SC=lambda x,y=None,z=None:Matrix.Diagonal((x,y or x,z or x,1));V3=lambda *a:Vector(a)
CJK="../ipafont-gothic/ipag.ttf"
VERM=lambda:anyag("cinober",(.62,.075,.022),fe=.22,csorgas=.35,fa=5.);VERS=lambda:anyag("cinober_s",(.40,.05,.02),fe=.3)
FEHV=lambda:anyag("meszfal",(.84,.81,.74),fe=.16,csorgas=.3);TETO=lambda:anyag("kawara",(.17,.21,.20),cserep=1,fe=.35);TETZ=lambda:anyag("kawara_z",(.16,.27,.225),cserep=1,fe=.4)
SOTF=lambda:anyag("sotetfa",(.10,.062,.040),fa=3.2,fe=.4);SZUR=lambda:anyag("szurkefa",(.20,.17,.14),fa=3.6,fe=.45,csorgas=.5)
GRAN=lambda:anyag("granit",(1.0,.98,.94),kep="kofal",lept=.16,fe=.45,csorgas=.5);GRMO=lambda:anyag("mohasko",(.80,.86,.70),kep="kofal",lept=.14,fe=.5,csorgas=.6);LAPK=lambda:anyag("lapko",(.36,.37,.33),fe=.45,fs=1.2,csorgas=.4)
FEK=lambda:anyag("fekete",(.018,.017,.018),folt=0);SARF=lambda:anyag("sargar",(.62,.42,.13),fe=.25,fs=3)
ARA=lambda:anyag("aranyf",(.95,.62,.20),kulon="aranyf",ro=.30,me=1.,folt=0,er=.10)
MLED=lambda:anyag("led_meleg",(1.,.55,.20),kulon="led_meleg",er=2.6,folt=0);LAMP=lambda:anyag("led_lampion",(1.,.115,.02),kulon="led_lampion",er=1.5,folt=0)
def tr(k,m):
    for o in OB[k:]:o.data.transform(m)
# ---------- alakzatok ----------
def loft(G,mat,zar=True,sima=True,tile=None):
    n=len(G[0]);v=[p for r in G for p in r];f=[(j*n+a,j*n+(a+1)%n,(j+1)*n+(a+1)%n,(j+1)*n+a) for j in range(len(G)-1) for a in range(n)]
    if zar:f+=[tuple(range(n))[::-1],tuple((len(G)-1)*n+a for a in range(n))]
    return halo(v,f,mat,sima,tile)
def gy(c,ru,rv,n=14,u=(1,0,0),w=(0,1,0),p=1.):
    c,u,w=Vector(c),Vector(u),Vector(w);o=[]
    for i in range(n):a=2*pi*i/n;x,y=math.cos(a),math.sin(a);o.append(c+u*ru*math.copysign(abs(x)**p,x)+w*rv*math.copysign(abs(y)**p,y))
    return o
def tag(a,b,r,mat,n=12,lap_=1.):
    """végtag a és b között, r: [(arány, sugár)]"""
    a,b=Vector(a),Vector(b);d=(b-a).normalized();u=d.cross(Vector((0,1,.01))).normalized();w=u.cross(d);return loft([gy(a.lerp(b,t),q,q*lap_,n,u,w) for t,q in r],mat)
def lame(M,w0,w1,h,mat,iv_=.25,ki=0.,vast=.012,n=7,rim=None):
    """egy íves páncéllemez: felül w0, alul w1 széles, lefelé h; iv_: hajlás hátra, ki: alul kifelé dől (-Y)"""
    G=[]
    for z,w in((0,w0),(-h,w1)):
        for y in(0,vast):G.append([M@Vector((w*(t-.5),iv_*w*(2*t-1)**2-ki*(-z/h)+y,z)) for t in[i/(n-1) for i in range(n)]])
    a,b,c,d=G;v=a+b+c+d;f=[]
    for i in range(n-1):f+=[(i,i+1,2*n+i+1,2*n+i),(n+i+1,n+i,3*n+i,3*n+i+1),(2*n+i,2*n+i+1,3*n+i+1,3*n+i),(i+1,i,n+i,n+i+1)]
    f+=[(0,2*n,3*n,n),(n-1,2*n-1,4*n-1,3*n-1)];halo(v,f,mat)
    if rim:e=[p+(M.to_3x3()@Vector((0,-vast*.7,0))) for p in c];halo(e+[p+(M.to_3x3()@Vector((0,0,h*.16))) for p in e],[(i,i+1,n+i+1,n+i) for i in range(n-1)],rim)
def lamsor(M,w0,w1,h,n,mat,kot,iv_=.25,ki=.02,nyil=.0,lep=.034,rim=None):
    """átfedő lemezsor színes zsinórozással"""
    v=[];f=[]
    for i in range(n):
        t=i/n;w=w0+(w1-w0)*t;wb=w0+(w1-w0)*(t+1/n);N=M@T_((0,-ki*i-nyil*i*i,-h*i));lame(N,w,wb,h*1.22,mat,iv_,ki+.006,.012,7,rim if i==n-1 else None)
        k=max(3,int(w/lep))
        for j in range(k):
            x=(j+.5)/k*2-1
            for y0,hh,sz in((.10,.34,.40),(.56,.30,.40)):
                q=len(v);a=w*.5*x;bb=iv_*w*x*x;s=w/k*sz;zz=-h*1.22*y0;v+=[N@Vector((a-s,bb-(ki+.006)*y0-.007,zz)),N@Vector((a+s,bb-(ki+.006)*y0-.007,zz)),N@Vector((a+s,bb-(ki+.006)*(y0+hh)-.007,zz-h*1.22*hh)),N@Vector((a-s,bb-(ki+.006)*(y0+hh)-.007,zz-h*1.22*hh))];f.append((q,q+3,q+2,q+1))
    halo(v,f,kot)
def jteto(w,d,z,m,tul,mat,ger=.0,lift=.55,rib=.36,al=None,x=0,y=0,var=1.35,germ=None):
    """japán kontytető: homorú héj, felkunkorodó sarkok, cserépbordák, szarufák; w,d a fal mérete, ger a gerinc fél hossza"""
    W,D=w/2+tul,d/2+tul;nv=7;al=al or VERM();gm=germ or anyag("gerinccserep",(.115,.13,.13),fe=.3)
    pr=lambda v:m*(v*.52+.48*v**2.1)
    for s in range(4):
        L,B=(W,D) if s%2==0 else (D,W);g=(ger if s%2==0 else 0);gy_=(0 if s%2==0 else ger);nu=max(8,int(2*L/rib))*2;v=[];t=[];f=[]
        for i in range(nu+1):
            u=2*i/nu-1
            for j in range(nv+1):
                q=j/nv;hx=L+(g-L)*q;yy=B+(gy_-B)*q;l=lift*abs(u)**var**2.6*(1-q)**1.6;v.append((hx*u,-yy-l*.25,z+pr(q)+l+(.075 if i%2 else 0)));t.append(((u+1)*L,q*math.hypot(B-gy_,m)))
        for i in range(nu):
            for j in range(nv):a=i*(nv+1)+j;f.append((a,a+nv+1,a+nv+2,a+1))
        o=halo(v,f,mat,False,t);o.data.transform(T_((x,y,0))@RZ(s*pi/2))
        e=[];ef=[];n=16 # eresz: vastag perem és alulnézet
        for i in range(n+1):
            u=2*i/n-1;l=lift*abs(u)**var**2.6;p=(L*u,-B-l*.25,z+l);e+=[(p[0],p[1],p[2]+.03),(p[0]*.995,p[1]+.05,p[2]-.20),(p[0]*(1-tul*.92/L),p[1]+tul*.95,z+.02)]
        for i in range(n):a=i*3;ef+=[(a+1,a+4,a+3,a),(a+2,a+5,a+4,a+1)]
        o=halo(e,ef,al);o.data.transform(T_((x,y,0))@RZ(s*pi/2));k=len(OB)
        for i in range(int(2*L/.62)):
            u=(i+.5)/int(2*L/.62)*2-1;l=lift*abs(u)**var**2.6;a=Vector((L*u,-B-l*.25+.10,z+l-.22));b=Vector((L*u*(1-tul*.9/L),-B+tul,z-.06));q=b-a;r=doboz(0,0,-.05,.11,q.length,.11,al);r.data.transform(T_((a+b)/2)@RX(math.atan2(q.z,q.y)))
        tr(k,T_((x,y,0))@RZ(s*pi/2));k=len(OB)
        G=[gy((( L+(g-L)*q),-(B+(gy_-B)*q)-lift*.25*(1-q)**1.6,z+pr(q)+lift*(1-q)**1.6+.10),.13,.16,6) for q in[j/8 for j in range(9)]];loft(G,gm);gomb(L,-B-lift*.25,z+lift+.18,.17,gm,1.3,8);tr(k,T_((x,y,0))@RZ(s*pi/2))
    if ger:doboz(x,y,z+m-.05,2*ger+.5,.42,.46,gm,fas=.06);[doboz(x+s*(ger+.18),y,z+m+.05,.26,.52,.78,gm,fas=.05) for s in(-1,1)]
def oszlopok(w,d,z,hh,n,mat,r=.17,nd=None):
    nd=nd or n
    for i in range(n+1):
        for y in(-d/2,d/2):henger((-w/2+w*i/n,y,z),(-w/2+w*i/n,y,z+hh),r,r,mat,10)
    for i in range(1,nd):
        for x in(-w/2,w/2):henger((x,-d/2+d*i/nd,z),(x,-d/2+d*i/nd,z+hh),r,r,mat,10)
def konzol(w,d,z,mat,n):
    """tokjó: lépcsős konzolok az eresz alatt"""
    for s in range(4):
        L=w if s%2==0 else d;B=d if s%2==0 else w;k=len(OB)
        for i in range(n+1):
            x=-L/2+L*i/n
            for j in range(3):doboz(x,-B/2-.16-j*.20,z+j*.17,.16+.30*(j%2==0),.36+j*.12,.14,mat);doboz(x,-B/2-.16-j*.20,z+j*.17+.11,.72-.12*j,.12,.10,mat)
        doboz(0,-B/2-.60,z+.50,L+1.1,.14,.13,mat);tr(k,RZ(s*pi/2))
def racs(w,hh,x,z,y,m4=None,n=8,sz=None,led=1):
    """sódzsi: papírablak fa ráccsal; este meleg fénnyel világít"""
    m4=m4 or Matrix();sz=sz or SOTF()
    if led:lap(tegla(x,z,w,hh),[],.04,MLED(),m4@T_((0,y-.02,0)))
    for i in range(n+1):lap(tegla(x-w/2+w*i/n,z,.05,hh),[],.06,sz,m4@T_((0,y-.07,0)))
    for i in range(4):lap(tegla(x,z+hh*i/3-.025,w+.05,.06),[],.06,sz,m4@T_((0,y-.075,0)))
def korl(w,d,z,mat,hh=.85):
    for s in range(4):
        L=w if s%2==0 else d;B=d if s%2==0 else w;k=len(OB);n=int(L/1.1)
        for q in(.12,hh*.55,hh):doboz(0,-B/2,z+q,L+.5,.09,.09,mat)
        for i in range(n+1):doboz(-L/2+L*i/n,-B/2,z,.10,.10,hh+.06,mat)
        tr(k,RZ(s*pi/2))
def pagoda():
    """ötemeletes cinóbervörös pagoda (Chureito jellegű), 21 m + csúcsdísz"""
    v=VERM();f=FEHV();doboz(0,0,-3,12.5,12.5,3.6,GRAN(),fas=.1);doboz(0,0,.6,11.6,11.6,.35,LAPK(),fas=.06);doboz(0,-6.6,-.9,3.6,2.2,.9,LAPK());doboz(0,-6.2,0,3.6,1.6,.5,LAPK());z=.95
    for i in range(5):
        w=6.6-.55*i;hh=3.0-.14*i if i else 3.5;doboz(0,0,z,w-.3,w-.3,hh+.6,f);oszlopok(w,w,z,hh,3,v,.16)
        for s in range(4):
            M=RZ(s*pi/2);racs(w/3-.5,hh*.55,0,z+hh*.18,-w/2+.10,M,6,v)
            for x in(-w/3,w/3):lap(tegla(x,z+hh*.22,w/3-.6,hh*.45),[],.05,anyag("zoldracs",(.10,.21,.13),fa=16.,irany="X"),M@T_((0,-w/2+.08,0)))
            for zz in(.05,hh*.80,hh*.12):lap(tegla(0,z+zz,w+.2,.17),[],.10,v,M@T_((0,-w/2-.05,0)))
        if i:korl(w+1.3,w+1.3,z-.02,v,.72);doboz(0,0,z-.14,w+1.7,w+1.7,.14,v)
        konzol(w,w,z+hh-.05,v,3);z+=hh+.62;jteto(w,w,z,1.5 if i<4 else 2.6,1.95,TETZ(),0,.60,al=v);z+=1.06
    z+=1.45;c=anyag("csucs",(.10,.085,.06),fe=.3);a=ARA();doboz(0,0,z-.1,1.1,1.1,.5,c,fas=.06);henger((0,0,z),(0,0,z+6.4),.11,.05,c,10);forgas(0,0,[(.0,z+.4),(.52,z+.45),(.40,z+.8),(.1,z+.9)],c,14)
    for i in range(9):forgas(0,0,[(.12,z+1.2+i*.40),(.56-.035*i,z+1.2+i*.40),(.56-.035*i,z+1.34+i*.40),(.12,z+1.34+i*.40)],a if i%2==0 else c,18)
    for q in range(4):lap([(.1,z+4.9),(.55,z+5.2),(.34,z+5.5),(.62,z+5.9),(.1,z+6.0)],[],.05,a,RZ(q*pi/2))
    gomb(0,0,z+6.3,.20,a,1.2,12)
# ---------- szamuráj ----------
def fej(M,B,K,ara,maszk):
    """kabuto álarccal; M: a fej közepe, előre -Y"""
    k=len(OB);G=[]
    for q,r in((-.135,.052),(-.10,.082),(-.04,.092),(.03,.096),(.10,.090)):G.append(gy((0,.004,q),r*.86,r*1.02,16))
    loft(G,maszk) # arc
    for s in(-1,1): # szemüreg, szemöldök, bajusz, állkapocs
        lap([(s*.014,.018),(s*.062,.030),(s*.060,.012),(s*.018,.004)],[],.012,FEK(),T_((0,-.099,0))@RZ(-s*.35));o=lap([(s*.008,.022),(s*.074,.050),(s*.076,.036),(s*.012,.008)],[],.022,maszk,T_((0,-.112,0))@RZ(-s*.35))
        lap([(s*.006,-.040),(s*.060,-.060),(s*.092,-.040),(s*.062,-.048),(s*.010,-.028)],[],.016,K,T_((0,-.112,0))@RZ(-s*.25));tag((s*.03,-.085,-.075),(s*.084,-.02,-.07),[(0,.02),(.5,.026),(1,.015)],maszk,8)
    loft([gy((0,-.094,.03),.010,.010,8),gy((0,-.116,-.006),.017,.016,8),gy((0,-.112,-.030),.022,.016,8),gy((0,-.095,-.034),.012,.008,8)],maszk);lap([(-.034,-.066),(.034,-.066),(.022,-.082),(-.022,-.082)],[],.012,FEK(),T_((0,-.098,0)))
    for i in range(6):lap([(-.026+i*.0095,-.066),(-.019+i*.0095,-.066),(-.0225+i*.0095,-.075)],[],.01,ara,T_((0,-.101,0)))
    # sisakharang bordákkal
    n=48;G=[]
    for j in range(9):
        a=j/8*pi/2;G.append([(math.cos(2*pi*i/n)*.122*math.cos(a)*(1.035 if i%3==0 else 1),math.sin(2*pi*i/n)*.140*math.cos(a)*(1.035 if i%3==0 else 1)+.008,.070+.128*math.sin(a)) for i in range(n)] if j<8 else [(.012*math.cos(2*pi*i/n),.012*math.sin(2*pi*i/n)+.008,.199) for i in range(n)])
    loft(G,B);forgas(0,.008,[(.0,.198),(.026,.200),(.022,.212),(.012,.222),(0,.224)],ara,12);loft([gy((0,.008,.060),.127,.146,24),gy((0,.008,.078),.128,.147,24)],ara,False)
    lame(T_((0,-.126,.078))@RX(-1.05),.20,.235,.062,B,.42,0,.008,11,ara)
    for i in range(5): # sikoro: nyakvédő lemezsorok
        a0,a1=-.42,pi+.42;m=22;r0=.128+.020*i;r1=r0+.026;z0=.058-.036*i;G=[]
        v=[];ff=[]
        for q in range(m+1):
            a=a0+(a1-a0)*q/m;c,s=math.cos(a),math.sin(a)
            v+=[(c*r0,s*r0*1.12+.008,z0),(c*r1,s*r1*1.12+.008,z0-.044),(c*(r1-.008),s*(r1-.008)*1.12+.008,z0-.044)]
        for q in range(m):b=q*3;ff+=[(b,b+3,b+4,b+1),(b+1,b+4,b+5,b+2),(b+2,b+5,b+3,b)]
        halo(v,ff,B);v=[];ff=[]
        for q in range(m*2):
            a=a0+(a1-a0)*(q+.5)/m/2;e=len(v)
            for da,t in((-.022,.2),(.022,.2),(.022,.62),(-.022,.62)):rr=(r0+(r1-r0)*t)+.004;v.append((math.cos(a+da)*rr,math.sin(a+da)*rr*1.12+.008,z0-.044*t))
            ff.append((e,e+1,e+2,e+3))
        halo(v,ff,K)
    for s in(-1,1): # fukigaeshi és szarvak
        lap([(0,0),(.055,.012),(.075,-.045),(.050,-.095),(0,-.080)] if s>0 else [(0,0),(-.055,.012),(-.075,-.045),(-.050,-.095),(0,-.080)],[],.010,B,T_((s*.118,-.070,.066))@RZ(-s*.75));forgas(0,0,[(0,0),(.017,.0),(.013,.006),(0,.008)],ara,10).data.transform(T_((s*.150,-.098,.030))@RZ(-s*.75)@RX(pi/2))
        P=[]
        for q in range(15):t=q/14;P.append((s*(.018+.165*math.sin(t*1.75)),-.155-.03*t,.100+.045*t+.300*t**1.35))
        v=[];ff=[]
        for q,p in enumerate(P):
            t=q/14;w=(.018+.020*math.sin(t*pi*.8))*(1 if t<.86 else (1-t)/.14+.05);d=Vector(P[min(14,q+1)])-Vector(P[max(0,q-1)]);nn=Vector((d.z,0,-d.x)).normalized();p=Vector(p);v+=[p+nn*w,p-nn*w,p+nn*w+Vector((0,.008,0)),p-nn*w+Vector((0,.008,0))]
        for q in range(14):b=q*4;ff+=[(b,b+4,b+5,b+1),(b+2,b+3,b+7,b+6),(b,b+2,b+6,b+4),(b+1,b+5,b+7,b+3)]
        halo(v,ff,ara)
    forgas(0,0,[(0,0),(.036,0),(.034,.008),(.022,.010),(.018,.004),(0,.006)],ara,18).data.transform(T_((0,-.152,.112))@RX(pi/2-.25))
    for i in range(5):a=i*2*pi/5+pi/2;lap([(math.cos(a+d)*r,math.sin(a+d)*r) for d,r in((0,.012),(-.45,.030),(-.12,.045),(0,.038),(.12,.045),(.45,.030))],[],.008,ara,T_((0,-.166,.114))@RX(-.25))
    tr(k,M)
def kez(M,s,mat): # ökölbe zárt páncélkesztyű a markolat körül: a markolat a helyi Z tengely
    k=len(OB);loft([gy((s*.012,.052,-.030),.030,.022,10,(0,1,0),(0,0,1)),gy((s*.030,.030,-.004),.042,.036,10,(0,1,0),(0,0,1)),gy((s*.036,-.004,0),.040,.040,10,(0,1,0),(0,0,1)),gy((s*.028,-.030,0),.026,.036,10,(0,1,0),(0,0,1))],mat)
    for i in range(4):
        z=.030-i*.0205;P=[(s*.034,-.020,z),(s*.018,-.040,z),(-s*.012,-.040,z-.002),(-s*.030,-.022,z-.003),(-s*.026,.000,z-.003)]
        for a,b in zip(P,P[1:]):henger(a,b,.0115,.0108,mat,7);gomb(*b,.0112,mat,1,7)
    henger((s*.030,.026,.030),(-s*.010,.030,.040),.013,.011,mat,7);henger((-s*.010,.030,.040),(-s*.024,.012,.034),.011,.009,mat,7);tr(k,M)
def kard(y0,y1,tip,mat,ara): # markolat fel, hegy le: (0,y,z)
    """katana: y0 felső vége, y1 a hegye"""
    a,b=Vector(y0),Vector(y1);d=(b-a);L=d.length;M=T_(a)@d.to_track_quat("Z","Y").to_matrix().to_4x4();k=len(OB);H=.30
    loft([gy((0,0,-.004),.013,.017,12),gy((0,0,.0),.019,.023,12),gy((0,0,.022),.0195,.0235,12),gy((0,0,.026),.017,.021,12)],ara);loft([gy((0,0,z),.0165,.0205,12) for z in(.02,.15,H)],K_())
    for i in range(9):
        z=.035+i*.029
        for s in(-1,1):
            for q in(-1,1):o=doboz(0,s*.0205,z+.004,.006,.004,.030,mat);o.data.transform(T_((0,0,z+.018))@RY(q*.62)@T_((0,0,-z-.018)))
    forgas(0,0,[(.0,H),(.052,H),(.056,H+.006),(.052,H+.012),(0,H+.012)],ara,20);loft([gy((0,0,H+.01),.012,.021,12),gy((0,0,H+.045),.011,.020,12)],ara)
    v=[];ff=[];n=16
    for i in range(n+1):t=i/n;z=H+.04+(L-H-.04)*t;c=.020*math.sin(t*pi)*0;w=.0195*(1 if t<.93 else max(.03,(1-t)/.07));v+=[(0,w+c,z),(.0062,.004+c,z),(0,-w+c,z),(-.0062,.004+c,z)]
    for i in range(n):
        for q in range(4):a_=i*4;ff.append((a_+q,a_+(q+1)%4,a_+4+(q+1)%4,a_+4+q))
    halo(v,ff,tip);tr(k,M)
K_=lambda:anyag("zsinor_s",(.050,.052,.060),fa=22.,fe=.3)
def szamuraj(J,B,K,szov,ara,maszk,tip):
    """J: ízületek (méter, ember méretben). B lemez, K zsinór, szov ruha"""
    Mt=J["torzs"];k=len(OB)
    # mellvért: vízszintes lemezsorok lépcsős gyűrűkkel
    G=[];pr=[(.00,.185,.130),(.07,.190,.134),(.14,.198,.140),(.21,.206,.146),(.28,.212,.150),(.35,.208,.146),(.42,.186,.128),(.47,.150,.102)]
    for (z,a,b),(z2,a2,b2) in zip(pr,pr[1:]):G+=[gy((0,0,z),a*1.045,b*1.045,24,p=.82),gy((0,0,z2-.006),a2,b2,24,p=.82)]
    loft(G,B)
    for z,a,b in pr[1:6]: # zsinórsor
        v=[];ff=[]
        for i in range(46):
            t=2*pi*i/46;x,y=math.cos(t),math.sin(t);q=lambda c:math.copysign(abs(c)**.82,c);px,py=q(x)*a*1.03,q(y)*b*1.03;tx,ty=-y*.0075,x*.0075;e=len(v);v+=[(px-tx,py-ty,z-.034),(px+tx,py+ty,z-.034),(px*1.03+tx,py*1.03+ty,z+.006),(px*1.03-tx,py*1.03-ty,z+.006)];ff.append((e,e+1,e+2,e+3))
        halo(v,ff,K)
    loft([gy((0,0,-.045),.196,.142,24),gy((0,0,-.01),.206,.152,24),gy((0,0,.02),.200,.146,24)],szov);gomb(0,-.152,-.012,.034,szov,.8,10)
    for s in(-1,1):tag((s*.02,-.158,-.02),(s*.055,-.175,-.20),[(0,.018),(.5,.024),(1,.030)],szov,8,.35);tag((s*.10,-.10,.44),(s*.125,.02,.50),[(0,.03),(.5,.036),(1,.03)],B,8)
    loft([gy((0,.006,.44),.150,.105,18),gy((0,.0,.50),.105,.085,18),gy((0,-.004,.53),.075,.07,18)],szov)
    for i in range(8): # kusazuri: szoknyalemezek
        a=-pi/2+(i-3.5)*2*pi/8;M=T_((math.cos(a)*.186,math.sin(a)*.134,-.035))@RZ(a+pi/2)@RX(-J.get("szoknya",.22));lamsor(M,.150,.185,.062,J.get("ksor",5),B,K,.16,.006,.0012,.026,ara)
    for s in(-1,1): # vállvért: a felkar irányába dől
        w=J["konyok"][s>0];u=Vector(J["vall"][s>0]);d=(Mt.inverted()@Vector(w)-u).normalized();fi=math.atan2(abs(d.x),-d.z);M=T_((s*(.235),0.0,.475))@RZ(s*pi/2)@RX(-min(1.1,fi*.55+.10));lamsor(M,.235,.275,.054,7,B,K,.20,.007,.0010,.026,ara);lame(T_((s*.215,.0,.50))@RZ(s*pi/2)@RX(-1.25),.18,.225,.07,B,.18,0,.012,7,ara)
    tr(k,Mt)
    for i,s in((0,-1),(1,1)):
        va=Mt@Vector(J["vall"][i]);ko=Vector(J["konyok"][i]);cs=Vector(J["csuklo"][i]);tag(va,ko,[(0,.070),(.35,.078),(.8,.072),(1.02,.060)],szov,12);d=(cs-ko).normalized();tag(ko-d*.02,cs,[(0,.058),(.12,.066),(.45,.058),(.9,.043),(1,.047)],B,12)
        u=d.cross(Vector((0,1,.2))).normalized();w=u.cross(d)
        for q in range(7): # kote: hosszanti pántok
            a=q*2*pi/7;e=u*math.cos(a)+w*math.sin(a);henger(ko+d*.05+e*.063,cs-d*.02+e*.047,.0065,.005,ara if q%2 else K,5)
        gomb(*(ko-d*.005),.056,B,1,12);kez(J["kez"][i],s,B)
        cp=Mt@Vector((s*.095,0,-.03));te=Vector(J["terd"][i]);bo=Vector(J["boka"][i]);d=(te-cp).normalized();tag(cp,te,[(0,.120),(.3,.135),(.75,.122),(1,.090)],szov,14);el=J["eloc"][i];ol=el.cross(d);ol=ol.normalized()
        M=Matrix((( *ol,0),( *(-(el-d*el.dot(d)).normalized()),0),( *(-d),0),(0,0,0,1))).transposed();M=T_(cp+d*(te-cp).length*.30+(el-d*el.dot(d)).normalized()*.128)@M;lamsor(M,.20,.17,(te-cp).length*.17,4,B,K,.42,-.004,0,.026,ara)
        d2=(bo-te).normalized();e2=J.get("elos",J["eloc"])[i];e2=(e2-d2*e2.dot(d2)).normalized();tag(te,bo,[(0,.086),(.15,.080),(.5,.074),(.85,.056),(1,.054)],szov,12);tag(te+e2*.018,bo+e2*.014,[(.02,.070),(.12,.078),(.45,.068),(.92,.050),(.97,.054)],B,12);gomb(*(te+e2*.022),.075,B,1,14);o2=d2.cross(e2)
        for q in(-.8,-.4,0,.4,.8):p=(e2*math.cos(q)+o2*math.sin(q));henger(te+d2*.07+p*.080+e2*.012,bo-d2*.03+p*.052+e2*.012,.0065,.0055,ara,5)
        fr=J["laba"][i];n=fr.to_3x3();P=lambda x,y,z:bo+n@Vector((x,y,z));loft([[P(x*q,y,z0+zz*hh) for x,zz in((-.036,0),(.036,0),(.042,.35),(.026,1),(-.026,1),(-.042,.35))] for y,q,z0,hh in((.060,.8,-.075,.075),(.030,1.05,-.075,.115),(-.04,1.1,-.075,.105),(-.11,1.15,-.075,.070),(-.16,1.05,-.075,.050),(-.185,.7,-.072,.030))],B)
    fej(J["fej"],B,K,ara,maszk);kard(*J["kard"],tip,szov,ara)
    a,b=J["huvely"];a,b=Vector(a),Vector(b);G=[]
    for i in range(13):t=i/12;p=a.lerp(b,t)+Vector((0,0,-.05*math.sin(t*pi)));G.append(gy(p,.016,.026,10,(1,0,0),(b-a).cross(Vector((1,0,0))).normalized()))
    loft(G,anyag("huvely",(.045,.018,.016),fe=.3));loft([gy(a-(b-a)*.09*0,.030,.034,12,(1,0,0),(0,0,1)),gy(a+(b-a).normalized()*.008,.030,.034,12,(1,0,0),(0,0,1))],ara);henger(a,a-(b-a).normalized()*.21,.018,.016,K_(),10)
def talapzat(szint,ko,lep=1,fed=None):
    """tömbökből rakott lépcsős kőtalapzat: [(fél szélesség, fél mélység, alj, magasság)]"""
    for w,d_,z,hh in szint:
        doboz(0,0,z,2*w-.5,2*d_-.5,hh,ko);n=max(1,round(hh/1.15));q=hh/n
        for r in range(n):
            for s in range(4):
                L=w if s%2==0 else d_;B=d_ if s%2==0 else w;k=len(OB);x=-L
                while x<L-.3:
                    b=min(R.uniform(1.3,2.7),L-x)
                    if L-x-b<.7:b=L-x
                    doboz(x+b/2,-B+.38+R.uniform(-.06,.06),z+r*q+.02,b-.05,.9,q-.04,ko,fas=.07);x+=b
                tr(k,RZ(s*pi/2))
        doboz(0,0,z+hh-.02,2*w+.3,2*d_+.3,.34,fed or LAPK(),fas=.08)
    if lep:
        w,d_,z,hh=szint[0];n=int(hh/.32)+1
        for i in range(n):doboz(0,-d_-.2-(n-i)*.42,z,7.0,.9,(i+1)*.30,LAPK(),fas=.03)
        for s in(-1,1):doboz(s*4.0,-d_-1.0-n*.21,z,.9,n*.42+1.2,hh+.4,ko,fas=.08)
def szam_all():
    """35 m-es álló szamuráj-kolosszus: patinás bronz, két keze a függőlegesen tartott katanán"""
    B=anyag("bronz",(.185,.148,.108),fe=.55,fs=.16,csorgas=.65);K=anyag("zsinor",(.300,.200,.110),fe=.4,fs=.4);sz=anyag("bronzruha",(.125,.106,.084),fe=.5,fs=.25,csorgas=.5);ara=anyag("aranyf",(.74,.47,.16),kulon="aranyf",ro=.34,me=1.,folt=0);ma=anyag("alarc",(.105,.082,.062),fe=.4,fs=.4);tip=anyag("penge",(.42,.41,.38),fe=.3,fs=.3,csorgas=.4)
    Mt=T_((0,0,.97));M0=lambda x,y,z,a,b:T_((x,y,z))@RZ(a)@RX(b)
    J=dict(torzs=Mt,vall=((-.215,.0,.425),(.215,.0,.425)),konyok=((-.372,-.075,1.150),(.372,-.075,1.150)),csuklo=((-.088,-.262,1.185),(.088,-.262,1.105)),kez=(M0(0,-.335,1.215,-.45,0),M0(0,-.335,1.130,.45,0)),terd=((-.150,-.045,.500),(.150,-.045,.500)),boka=((-.190,.010,.085),(.190,.010,.085)),eloc=(V3(-.18,-1,0),V3(.18,-1,0)),laba=(RZ(-.32),RZ(.32)),fej=T_((0,-.014,1.600))@SC(1.08),kard=((0,-.335,1.300),(0,-.335,.03)),huvely=((-.17,-.13,1.01),(-.30,.50,.72)))
    szamuraj(J,B,K,sz,ara,ma,tip)
    # leomló köpeny a háton
    G=[];n=22
    for j in range(9):t=j/8;z=1.38-1.02*t;w=.20+.16*t;G.append([(w*(2*i/n-1),.150+.10*t+.030*math.sin(i*1.55+t)*t-.10*(2*i/n-1)**2*(1-.4*t),z) for i in range(n+1)])
    v=[p for r in G for p in r];halo(v+[(x,y+.012,z) for x,y,z in v],[(j*(n+1)+i,j*(n+1)+i+1,(j+1)*(n+1)+i+1,(j+1)*(n+1)+i) for j in range(8) for i in range(n)]+[(207+j*(n+1)+i+1,207+j*(n+1)+i,207+(j+1)*(n+1)+i,207+(j+1)*(n+1)+i+1) for j in range(8) for i in range(n)],sz,True)
    tr(0,T_((0,0,6.55))@SC(17.8,17.2,15.2));talapzat([(9.6,8.4,-5,7.2),(7.4,6.4,2.2,2.6),(5.9,5.2,4.8,1.6)],GRMO());doboz(0,-5.0,5.0,4.4,.35,1.2,anyag("aranytabla",(.45,.30,.12),fe=.3));irat("武士",.95,0,5.22,FEK(),Matrix(),-5.2,.08,CJK)
def szam_terd():
    """30 m-es térdelő szamuráj-kolosszus: mállott kő és sötét vas, mohával; fejet hajt a leszúrt katana fölött"""
    B=anyag("vasko",(.215,.222,.200),fe=.55,fs=.15,csorgas=.7);K=anyag("zsinor",(.165,.185,.135),fe=.5,fs=.4);sz=anyag("koruha",(.170,.182,.150),fe=.6,fs=.2,csorgas=.6);ara=anyag("aranyf",(.46,.36,.20),kulon="aranyf",ro=.5,me=.8,folt=0);ma=anyag("alarc",(.150,.155,.135),fe=.45,fs=.4);tip=anyag("penge",(.38,.40,.38),fe=.35,fs=.3,csorgas=.6)
    Mt=T_((0,.04,.60))@RX(.30);M0=lambda x,y,z,a,b:T_((x,y,z))@RZ(a)@RX(b)
    J=dict(torzs=Mt,szoknya=.30,ksor=4,vall=((-.215,.0,.425),(.215,.0,.425)),konyok=((-.345,-.250,.800),(.345,-.250,.800)),csuklo=((-.080,-.455,.905),(.080,-.455,.865)),kez=(M0(0,-.520,.945,-.5,0),M0(0,-.520,.880,.5,0)),
      terd=((-.165,-.330,.560),(.185,-.150,.105)),boka=((-.170,-.340,.085),(.200,.330,.115)),eloc=(V3(-.1,-.35,1),V3(.1,-1,.35)),elos=(V3(-.1,-1,.1),V3(0,-.1,-1)),laba=(RZ(-.12),RZ(.05)@RX(-1.15)),fej=T_((0,-.215,1.140))@RX(.55)@SC(1.08),kard=((0,-.520,1.020),(0,-.520,.0)),huvely=((-.19,-.10,.66),(-.34,.52,.42)))
    szamuraj(J,B,K,sz,ara,ma,tip);tr(0,T_((0,1.5,5.6))@SC(19.2,18.4,17.4));talapzat([(11.0,11.6,-6,9.6),(9.0,9.4,3.6,2.0)],GRMO(),1)
# ---------- kapuk, szentély ----------
def torii_(W,H,r,mat,fek,labak=1,tabla=1):
    for s in(-1,1):
        henger((s*W/2,0,-3),(s*(W/2-H*.035),0,H*.90),r*1.06,r*.94,mat,20);henger((s*W/2,0,-.2),(s*W/2,0,r*1.6),r*1.35,r*1.3,fek,20)
        if labak: # ryobu: támasztólábak
            for y in(-1,1):yy=y*H*.23;henger((s*W/2,yy,-3),(s*W/2,yy*.96,H*.46),r*.60,r*.55,mat,14);henger((s*W/2,yy,-.2),(s*W/2,yy,r*1.2),r*.8,r*.78,fek,14);jt=doboz(s*W/2,yy*.96,H*.46,r*1.7,r*2.0,r*.35,fek,fas=.03)
            for zz in(.20,.37):doboz(s*W/2,0,H*zz,r*.55,H*.56,r*.75,mat)
    doboz(0,0,H*.70,W*1.17,r*.9,r*1.25,mat);n=28 # nuki
    for z0,hh,b,L,m in((H*.90,r*1.05,r*1.25,W*1.36,mat),(H*.90+r*1.0,r*.85,r*1.6,W*1.46,mat),(H*.90+r*1.8,r*.55,r*2.1,W*1.52,fek)): # simaki és kasagi: ívelt gerenda
        G=[];
        for i in range(n+1):u=2*i/n-1;x=u*L/2;c=H*.060*abs(u)**2.4;G.append([(x,-b/2,z0+c),(x,b/2,z0+c),(x,b/2*1.1,z0+hh+c),(x,-b/2*1.1,z0+hh+c)])
        loft(G,m,True,False)
    if tabla:doboz(0,-r*.7,H*.715+r*1.0,H*.115,r*.35,H*.155,fek,fas=.03);doboz(0,-r*.95,H*.73+r*1.0,H*.09,r*.2,H*.125,SARF());irat("箱根",H*.052,0,H*.765+r*1.0,FEK(),Matrix(),-r*1.12,.05,CJK)
def torii():torii_(9.6,12.6,.62,VERM(),FEK())
def csarnok(w,d,fal,osz,teto,al,szint,lepcso=1,nagy=0):
    """szentélycsarnok: kőalap, tornác, oszlopok, sódzsi, kettős homorú tető"""
    z=szint;doboz(0,0,-3,w+6.4,d+6.4,3+z-.35,GRMO() if not nagy else GRAN(),fas=.08);doboz(0,0,z-.35,w+6.9,d+6.9,.35,LAPK(),fas=.05);hh=4.4 if nagy else 3.5;doboz(0,0,z,w-.3,d-.3,hh+1.2,fal);n=5 if nagy else 5
    oszlopok(w,d,z,hh,n,osz,.24 if nagy else .19,4);W2,D2=w+3.4,d+3.4;doboz(0,0,z,W2+.3,D2+.3,.42,al)
    if not nagy:korl(W2,D2,z+.42,osz,.72)
    for i in range(n):
        for s in(0,1):racs(w/n-.55,hh*.62,-w/2+w*(i+.5)/n,z+.75,-d/2+.10,RZ(s*pi),7,osz,led=1 if i!=n//2 or s else 0)
    for s in(-1,1):
        for i in range(4):racs(d/4-.55,hh*.55,-d/2+d*(i+.5)/4,z+.9,-w/2+.10,RZ(s*pi/2),6,osz,led=i%2)
    for s in range(4):
        L=w if s%2==0 else d;B=d if s%2==0 else w;k=len(OB)
        for zz in(hh*.86,hh*.98):doboz(0,-B/2-.05,z+zz,L+.6,.24,.26,osz)
        tr(k,RZ(s*pi/2))
    konzol(w,d,z+hh+.05,osz,n);z+=hh+.72;m=d*.40+(1.5 if nagy else .8);tul=3.0 if nagy else 2.5
    if nagy:jteto(w,d,z,1.7,tul,teto,w/2-1.4,.7,al=al);doboz(0,0,z+.8,w-2.2,d-2.2,2.6,fal);oszlopok(w-2.1,d-2.1,z+.9,2.3,n,osz,.16,3);z+=3.1
    jteto(w-(1.8 if nagy else 0),d-(1.8 if nagy else 0),z,m,tul,teto,w*.30,.85,al=al)
    for s in(-1,1):o=lap([(-.13,0),(.13,0),(.9*s+.1,2.1),(.9*s-.16,2.1)],[],.16,al,T_((s*w*.30,-.5,z+m+.1)))
    for i in range(5):henger((-w*.24+i*w*.12,-.9,z+m+.62),(-w*.24+i*w*.12,.9,z+m+.62),.17,.17,al,10)
    if lepcso:
        n=int((szint+.35)/.30)
        for i in range(n):doboz(0,-d/2-3.3-(n-i)*.40,-1,5.2,.85,1+(i+1)*.30,LAPK(),fas=.03)
    # elő-tető a bejárat fölött, csengőkötéllel
    for s in(-1,1):henger((s*2.6,-d/2-3.0,szint),(s*2.6,-d/2-3.0,szint+hh+.2),.17,.17,osz,10)
    k=len(OB);jteto(5.6,2.6,0,1.5,1.0,teto,2.2,.45,al=al);tr(k,T_((0,-d/2-2.6,szint+hh+.35)))
    G=[]
    for i in range(17):u=i/8-1;r=.13+.20*(1-u*u);G.append(gy((u*2.5,-d/2-3.25,szint+hh-.35-.45*(1-u*u)),r*.9,r,10,(0,1,0),(0,0,1)))
    loft(G,anyag("szalmakotel",(.62,.52,.30),fa=9.,irany="X",fe=.3))
def szentely():csarnok(15,9.5,anyag("oregfal",(.17,.135,.10),fa=3.4,fe=.4),SZUR(),anyag("kereghej",(.145,.150,.125),cserep=1,fe=.5),SZUR(),2.3)
def templom_a():csarnok(22,13,FEHV(),VERM(),TETO(),VERM(),1.9,1,1)
def lampas():
    """tóró: kőlámpás meleg fénnyel"""
    k=anyag("lampasko",(.42,.42,.38),fe=.5,fs=2.2,csorgas=.6);a=6;M=math.pi/6;f=lambda pr,m:halo([(r*math.cos(2*pi*i/a+M),r*math.sin(2*pi*i/a+M),z) for r,z in pr for i in range(a)],[(j*a+i,j*a+(i+1)%a,(j+1)*a+(i+1)%a,(j+1)*a+i) for j in range(len(pr)-1) for i in range(a)],m)
    f([(0,-.3),(.62,-.3),(.62,.14),(.48,.24),(.30,.34),(.24,.42),(.22,1.30),(.30,1.42),(.55,1.58),(.55,1.72),(0,1.72)],k);f([(0,1.76),(.235,1.76),(.235,2.22),(0,2.22)],MLED())
    for i in range(6):q=2*pi*i/6+M;henger((.33*math.cos(q),.33*math.sin(q),1.70),(.33*math.cos(q),.33*math.sin(q),2.26),.055,.055,k,6)
    for i in range(6):q=2*pi*(i+.5)/6+M;doboz(.29,0,1.72,.05,.33,.10,k).data.transform(RZ(q));doboz(.29,0,2.12,.05,.33,.12,k).data.transform(RZ(q))
    f([(0,2.22),(.74,2.22),(.80,2.34),(.40,2.58),(.16,2.74),(0,2.76)],k);forgas(0,0,[(.10,2.72),(.17,2.80),(.13,2.92),(.05,3.02),(0,3.06)],k,10)
def kapu_r():
    """Kaminari-mon jellegű templomkapu óriás vörös lampionnal"""
    v=VERM();w,d=13.5,5.4;hh=6.2;doboz(0,0,-1.5,w+2.2,d+2.6,1.75,GRAN(),fas=.06)
    for x in(-w/2,-w/4-.3,w/4+.3,w/2):
        for y in(-d/2,0,d/2):henger((x,y,.2),(x,y,hh),.36,.33,v,14);henger((x,y,.2),(x,y,.5),.50,.46,LAPK(),14)
    for s in(-1,1):
        x=s*(w/2+w/4+.3)/2;doboz(x,.6,.25,w/4-.6,.3,hh-.6,FEHV())
        for y in(-d/2,):
            for i in range(9):doboz(x-1.35+i*.34,y,.5,.09,.12,3.4,v)
        for y in(-d/2,d/2):doboz(x,y,3.9,w/4-.4,.22,.35,v)
    for y in(-d/2,0,d/2):doboz(0,y,hh-1.1,w+1.2,.34,.5,v);doboz(0,y,hh-.25,w+2.0,.40,.42,v)
    doboz(0,0,hh+.1,w,d,1.0,FEHV());konzol(w,d,hh+.15,v,8);jteto(w,d,hh+.95,3.1,2.3,TETO(),w*.34,.85,al=v)
    l=anyag("lampionpapir",(.72,.055,.022),fe=.16,**{"fény":.35});G=[]
    for i in range(27):t=i/26;r=1.62*math.sin(pi*(.14+.72*t))**.5*(1.0+(.018 if i%2 else 0));G.append((r,.95+t*4.0))
    forgas(0,-.2,G,l,30);forgas(0,-.2,[(0,.62),(1.12,.62),(1.12,1.0),(0,1.0)],FEK(),26);forgas(0,-.2,[(0,4.9),(1.12,4.9),(1.12,5.25),(0,5.25)],FEK(),26)
    irat("雷門",1.45,0,2.35,FEK(),Matrix(),-1.88,.05,CJK)
    for x in(-w/4-.3,w/4+.3):forgas(x,-d/2-.9,[(0,3.2),(.34,3.2),(.52,3.5),(.55,4.1),(.50,4.7),(.32,5.0),(0,5.0)],LAMP(),16)
# ---------- sárkány ----------
def pikkely(nev,a,b,c,fen):
    if nev in MATS:return MATS[nev]
    S=256;y,x=np.mgrid[0:S,0:S]/S;im=np.zeros((S,S,3))
    def sor(u,v):
        q=np.full((S,S),9.);
        for dv in(0,1):
            r=np.floor(v)+dv;du=u-np.floor(u+(r%2)*.5)-.5+(r%2)*.5;q=np.where((np.hypot(du*1.02,(r-v)*.88+.02)<.60)&(q>8),np.hypot(du*1.02,(r-v)*.88+.02),q)
        return q
    q=np.clip(sor(x*8,y*12)/.60,0,1);k=np.clip((q-.80)/.12,0,1)[...,None];im=np.array(a)*(1-q[...,None]**1.6)+np.array(b)*q[...,None]**1.6;im=im*(1-k)+np.array(c)*k
    i=bpy.data.images.new(nev,S,S);i.pixels=np.dstack([np.clip(im,0,1)**(1/2.2),np.ones((S,S))])[::-1].ravel().tolist();i.pack();m=anyag(nev,a,folt=0);t=m.node_tree;b_=t.nodes["Principled BSDF"];n=t.nodes.new("ShaderNodeTexImage");n.image=i;u=t.nodes.new("ShaderNodeUVMap");u.uv_map="tile";t.links.new(u.outputs[0],n.inputs[0]);t.links.new(n.outputs[0],b_.inputs["Base Color"]);t.links.new(n.outputs[0],b_.inputs["Emission Color"]);b_.inputs["Emission Strength"].default_value=fen;return m
def sark(P,rf,sz,has,tar,feh,szem,lab=(),fejm=1.,nf=18):
    """P: a gerincvonal pontjai a faroktól a fejig; rf(t): sugár. sz pikkely, has hasi gyűrűk, tar taraj/szarv"""
    P=[Vector(p) for p in P];n=len(P);T=[(P[min(n-1,i+1)]-P[max(0,i-1)]).normalized() for i in range(n)];up=Vector((0,0,1));fel=None;v=[];uv=[];f=[];hv=[];hf=[];s=0;K=[]
    for i in range(n):
        w=up if fel is None else fel;w=(w-T[i]*w.dot(T[i]));w=w if w.length>1e-3 else Vector((1,0,0));w=(w.normalized()+.35*(up-T[i]*up.dot(T[i]))).normalized();fel=w;o=T[i].cross(w);r=rf(i/(n-1));K.append((P[i],T[i],w,o,r))
        if i:s+=(P[i]-P[i-1]).length
        for j in range(nf+1):a=-pi*.72+j/nf*pi*1.44;v.append(P[i]+(w*math.cos(a)+o*math.sin(a))*r);uv.append((j/nf*4.2*r/ .55*.24,s*.30))
        for j in range(7):a=pi*.70+j/6*pi*.60;hv.append(P[i]+(w*math.cos(a)+o*math.sin(a))*r*(1.02+(.07 if i%2 else 0)))
    for i in range(n-1):
        for j in range(nf):a=i*(nf+1)+j;f.append((a,a+1,a+nf+2,a+nf+1))
        for j in range(6):a=i*7+j;hf.append((a,a+1,a+8,a+7))
    halo(v,f,sz,True,uv);halo(hv,hf,has,False)
    for i in range(1,n-2,2): # taraj
        p,t,w,o,r=K[i];hh=r*(.75+.35*math.sin(i*1.7));q=[p+w*r*.92-t*r*.45,p+w*r*.92+t*r*.45,p+w*(r+hh)-t*r*.75];halo([a+o*.06*r for a in q]+[a-o*.06*r for a in q],[(0,1,2),(5,4,3),(0,3,4,1),(1,4,5,2),(2,5,3,0)],tar)
    for i,ol in lab: # láb karmokkal
        p,t,w,o,r=K[int(i*(n-1))];a=p+o*ol*r*.7;b=a+o*ol*r*1.1-w*r*.6-t*r*.7;c=b+o*ol*r*.35-w*r*1.15+t*r*.6;tag(a,b,[(0,r*.62),(.5,r*.52),(1,r*.36)],sz,10);tag(b,c,[(0,r*.36),(.6,r*.26),(1,r*.24)],sz,10);gomb(*c,r*.30,sz,1,10)
        for q in(-.9,-.3,.3,.9):d=(t*math.cos(q)+o*ol*math.sin(q)*.9).normalized();e=c+d*r*.62-w*r*.10;henger(c,e,r*.13,r*.10,sz,7);henger(e,e+d*r*.30-w*r*.32,r*.10,.01,feh,7)
        for q in range(4):d=(-t+w*(.5-q*.4)+o*ol*.3).normalized();halo([b+w*r*.2,b-w*r*.2,b+d*r*1.25],[(0,1,2),(2,1,0)],tar)
    p,t,w,o,r=K[-1];d=(t*1.0).normalized();k0=len(OB);M=Matrix((( *o,0),( *(-d),0),( *w,0),(0,0,0,1))).transposed();q=r*1.02*fejm # fej: -Y előre, +Z fel
    loft([gy((0,.30,.05),.95,.95,16),gy((0,-.25,.22),1.02,.92,16),gy((0,-.85,.30),.95,.74,16),gy((0,-1.35,.22),.72,.50,16),gy((0,-1.95,.12),.62,.36,16),gy((0,-2.45,.14),.60,.38,16),gy((0,-2.72,.12),.40,.24,16)],sz,True,True,[(a/16*2.,b*.35) for b in range(7) for a in range(16)])
    loft([gy((0,.10,-.62),.66,.34,14),gy((0,-.7,-.82),.60,.24,14),gy((0,-1.5,-.98),.50,.18,14),gy((0,-2.2,-.98),.42,.20,14),gy((0,-2.42,-.92),.24,.12,14)],has);loft([gy((0,-.2,-.42),.44,.10,10),gy((0,-1.3,-.62),.34,.07,10),gy((0,-2.1,-.56),.22,.06,10),gy((0,-2.75,-.72),.08,.03,10)],LAMP())
    for s in(-1,1):
        gomb(s*.62,-.98,.62,.27,szem,1,14);gomb(s*.72,-1.14,.62,.12,FEK(),1.3,8);tag((s*.30,-1.42,.80),(s*.98,-.55,1.02),[(0,.10),(.5,.24),(1,.12)],tar,8);gomb(s*.34,-2.50,.42,.17,sz,1,10);gomb(s*.36,-2.64,.40,.09,FEK(),1,8)
        for a,b,c in((-2.45,.44,.42),(-2.1,.50,.24),(-1.75,.52,.20),(-1.4,.52,.18)):henger((s*b,a,-.10),(s*b*.98,a-.03,-.10-c),.085,.01,feh,7);henger((s*b*.84,a+.12,-.86),(s*b*.88,a+.10,-.86+c*.9),.08,.01,feh,7)
        Q=[V3(s*(.42+.75*u+.15*math.sin(u*5)),.15+1.55*u,.95+1.25*u-.35*u*u) for u in[i/9 for i in range(10)]];cso_(Q,[.20*(1-u*.9)+.02 for u in[i/9 for i in range(10)]],tar);cso_([Q[4],Q[4]+V3(s*.45,-.05,.35),Q[4]+V3(s*.62,-.15,.75)],[.10,.07,.02],tar)
        Q=[V3(s*(.55+1.5*u),-2.45-.75*math.sin(u*2.6),.18+.55*math.sin(u*5.)-.4*u) for u in[i/14 for i in range(15)]];cso_(Q,[.09*(1-u)+.015 for u in[i/14 for i in range(15)]],tar)
        for i in range(9): # sörény
            a=-.95+i*.30;b=V3(s*(.86-.02*i),.10+.02*i,.75*math.cos(a*.9)-.25);e=V3(s*(1.5+.55*math.sin(i*2.1)),1.15+.35*math.cos(i*1.7),b.z*1.9-.1+.2*math.sin(i));halo([b+V3(0,-.12,.20),b+V3(0,-.12,-.20),e,b+V3(s*.12,.1,0)],[(0,1,2),(2,1,3),(0,2,3),(1,0,3)],tar)
    for i in range(7):x=(i-3)*.11;henger((x,-2.05+abs(x),-1.10),(x*1.7,-1.75,-1.85-.25*math.cos(i)),.09,.01,tar,6)
    tr(k0,T_(p)@M@SC(q))
def cso_(Q,r,mat,n=8):
    G=[]
    for i,p in enumerate(Q):d=(Q[min(len(Q)-1,i+1)]-Q[max(0,i-1)]).normalized();u=d.cross(Vector((.1,.2,1))).normalized();w=u.cross(d);G.append(gy(p,r[i],r[i],n,u,w))
    return loft(G,mat)
def spl(K,m): # Catmull-Rom
    K=[Vector(k) for k in K];K=[2*K[0]-K[1]]+K+[2*K[-1]-K[-2]];o=[]
    for i in range(1,len(K)-2):
        a,b,c,d=K[i-1:i+3]
        for q in range(m):t=q/m;o.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return o+[K[-2]]
def fenyes(n,c,e):return anyag(n,c,folt=0,**{"fény":e})
def sarkany():
    """nebuta: belülről világító, smaragd-arany óriássárkány hullámos talapzaton, 24 m hosszú"""
    sz=pikkely("pk_smaragd",(.10,.44,.10),(.008,.13,.045),(.98,.66,.12),.30);has=fenyes("has",(.92,.66,.20),.35);tar=fenyes("taraj",(.95,.30,.03),.40);feh=fenyes("fog",(1.,.97,.85),.6);szem=anyag("led_szem",(1.,.62,.10),kulon="led_szem",er=3.2,folt=0)
    P=spl([(11.2,.6,1.6),(9.6,.9,3.6),(7.4,.2,5.6),(5.2,-.8,4.4),(3.6,-.9,2.0),(1.4,-.2,1.9),(-.6,.9,3.9),(-2.4,1.0,6.4),(-4.6,.3,7.6),(-6.6,-.5,6.9),(-7.8,-.9,5.6),(-9.2,-1.2,5.7)],8);sark(P,lambda t:.20+1.22*math.sin(min(1,t*1.25)*pi/2)**.8*(1 if t<.80 else 1-.22*(t-.80)/.2),sz,has,tar,feh,szem,((.36,1),(.40,-1),(.72,1),(.75,-1)),1.42)
    kek=fenyes("hullam",(.06,.30,.62),.35);hab=fenyes("hab",(.85,.95,1.),.45);doboz(0,0,-.2,23,4.6,1.0,VERS());doboz(0,0,.8,23.4,5.0,.16,ARA())
    kek2=fenyes("hullam2",(.03,.14,.42),.3)
    for sor,(yy,z0) in enumerate(((1.9,1.35),(-1.5,1.15),(-2.3,.85))): # hokuszaias hullámsorok: egymásba csúszó, félig elmerült ívek
        for i in range(13):
            x=-11.2+(i+.5*(sor%2))*1.85;r=1.15+.18*math.sin(i*2.3+sor)
            for q,(m,t) in enumerate(((kek if (i+sor)%2 else kek2,1.),(hab,.80),(kek2 if (i+sor)%2 else kek,.68),(hab,.44),(kek,.32))):lap([(r*t*math.cos(a),r*t*math.sin(a)) for a in[pi*k/14 for k in range(15)]],[],.10,m,T_((x,yy-.04*q-.05,z0-.45)))
    gomb(-13.9,-2.2,6.3,.70,anyag("led_gyongy",(1.,.80,.45),kulon="led_gyongy",er=3.4,folt=0),1,18)
def kapu():
    """rajt- és célkapu: cinóber torii, karbon rácstartó, oszlopokra tekeredő arany sárkányok, címer"""
    v=VERM();fk=anyag("karbonf",(.030,.030,.033),kulon="karbon",ro=.35,me=.3,folt=0,karbon=1);ar=ARA();W=20.4;H=13.4
    for s in(-1,1):
        x=s*W/2;doboz(x,0,-1.5,4.2,4.2,2.3,GRAN(),fas=.12);doboz(x,0,.8,3.3,3.3,.5,LAPK(),fas=.08);henger((x,0,1.2),(x*.985,0,H),.98,.88,v,24);forgas(x,0,[(1.25,1.25),(1.25,2.0),(1.05,2.1)],FEK(),24)
        for y in(-1,1):henger((s*(W/2+.0),y*2.7,-1),(x,y*2.5,6.8),.34,.30,v,12);doboz(x,y*2.6,5.2,.36,.9,.42,v);doboz(x,y*1.6,2.6,.36,2.0,.42,v)
        P=[]
        for i in range(84):t=i/83;a=(t*3.1*2*pi)*s+pi*.5*0-pi/2*s*0;r=1.42-.14*t+(.55*max(0,(t-.90)/.1)**1.5);P.append((x*(1-.015*t)+r*math.cos(a+2.4),r*math.sin(a+2.4),1.7+t*8.6))
        sz=pikkely("pk_arany",(.98,.70,.20),(.72,.36,.06),(.38,.16,.03),.22);sark(P,lambda t:.10+.42*math.sin(min(1,t*1.5)*pi/2),sz,fenyes("hasa",(.98,.78,.36),.18),fenyes("taraja",(.92,.40,.07),.2),fenyes("fog",(1.,.97,.85),.3),anyag("led_szem",(1.,.30,.06),kulon="led_szem",er=3.,folt=0),((.45,1),(.47,-1),(.78,1),(.80,-1)),1.25,12)
    n=36
    for z0,hh,b,L,m in((H-.2,.95,1.35,W*1.24,v),(H+.72,.85,1.75,W*1.33,v),(H+1.5,.50,2.4,W*1.38,FEK())):
        G=[]
        for i in range(n+1):u=2*i/n-1;c=1.25*abs(u)**2.6;b2=b*(1+.05*abs(u));G.append([(u*L/2,-b2/2,z0+c),(u*L/2,b2/2,z0+c),(u*L/2,b2/2*1.08,z0+hh+c),(u*L/2,-b2/2*1.08,z0+hh+c)])
        loft(G,m,True,False)
    for y in(-.75,.75): # karbon rácstartó
        for z in(9.4,11.6):doboz(0,y,z,W-1.6,.26,.30,fk)
        for i in range(17):x0=-9.2+i*1.15;doboz(x0,y,9.5,.16,.16,2.2,fk);p,q=V3(x0,y,9.6 if i%2 else 11.7),V3(x0+1.15,y,11.7 if i%2 else 9.6);e=q-p;(doboz(0,0,-.07,e.length,.12,.14,fk).data.transform(T_((p+q)/2)@Matrix.Rotation(-math.atan2(e.z,e.x),4,"Y")) if i<16 else None)
    doboz(0,0,9.3,W-1.6,1.6,.08,fk);rf=anyag("led_reflektor",(1.,.88,.70),kulon="led_reflektor",er=3.6,folt=0);fh=anyag("feherf",(.95,.94,.90),kulon="feherf",ro=.5,folt=0,er=.5);led=anyag("led_felirat",(1.,.76,.36),kulon="led_felirat",er=3.0,folt=0);pr=anyag("bordof",(.46,.012,.014),kulon="bordof",ro=.4,folt=0,er=.4)
    for x in(-7.9,-6.6,6.6,7.9):
        for y in(-1,1):doboz(x,y*1.12,11.95,.62,.34,.42,FEK(),fas=.04);doboz(x,y*1.31,12.0,.50,.05,.32,rf)
    for S in(1,-1):
        M=Matrix() if S>0 else RZ(pi)
        for s in(-1,1):
            x=s*5.55;lap(tegla(x,7.55,3.3,1.75),[],.18,FEK(),M@T_((0,-.90,0))) # kockás táblák
            for i in range(8):
                for j in range(4):
                    if (i+j)%2:lap(tegla(x-1.4+i*.40,7.63+j*.40,.40,.40),[],.02,fh,M@T_((0,-.93,0)))
            doboz(x*1.0-1.2,0,9.2,.1,.1,.3,FEK());doboz(x+1.2,0,9.2,.1,.1,.3,FEK())
        # címer: arany szárnyak, pajzs, felirat
        N=M@T_((0,-1.35,10.6));lap([(-6.0,-1.15),(-6.5,0),(-6.0,1.35),(6.0,1.35),(6.5,0),(6.0,-1.15)],[],.30,ar,N,.04);lap([(-5.8,-1.0),(-6.25,0),(-5.8,1.2),(5.8,1.2),(6.25,0),(5.8,-1.0)],[],.08,pr,N@T_((0,-.07,0)))
        for s in(-1,1):
            for i in range(6):a=.12+i*.17;L=3.1-.28*i;lap([(s*5.9,.1+i*.16),(s*(5.9+L*math.cos(a)),.25+i*.20+L*math.sin(a)),(s*(5.9+L*.86*math.cos(a)),-.12+i*.20+L*.86*math.sin(a)),(s*5.9,-.25+i*.16)][::s],[],.10,ar,N@T_((0,-.02*i,0)))
        irat("GRAND PRIX",.72,0,.52,fh,N,-.13,.05,koz=1.12);irat("NIPPON",1.42,0,-.66,led,N,-.13,.07,koz=1.14);lap(tegla(0,-1.85,4.6,.66),[],.16,FEK(),N);irat("FUJI  -  TOKYO",.42,0,-1.68,ar,N,-.05,.04,koz=1.1)
        for i in range(5):a=pi/2+(i-2)*.42;lap([(0,1.25),(.42*math.cos(a)*2.2-.22,1.35+math.sin(a)*1.0),(.42*math.cos(a)*2.6,1.35+math.sin(a)*1.5),(.42*math.cos(a)*2.2+.22,1.35+math.sin(a)*1.0)],[],.10,ar,N@T_((0,.02,0)))
        forgas(0,0,[(0,0),(.62,0),(.58,.12),(0,.16)],pr,24).data.transform(N@T_((0,-.02,1.62))@RX(pi/2))
    for i in range(5): # rajtlámpák a haladási irány felé
        for S in(1,-1):
            M=Matrix() if S>0 else RZ(pi);x=-1.72+i*.86;doboz(x,0,6.30,.70,.34,1.44,FEK(),fas=.04).data.transform(M@T_((0,-.35,0)))
            for z in(7.33,6.71):henger((x,-.50,z),(x,-.545,z),.27,.27,FEK(),18).data.transform(M)
        doboz(-1.72+i*.86,0,7.7,.07,.07,1.7,FEK())
def yagura():
    """matsuri-színpad taiko dobokkal; a dobosokat a játék alakjai adják"""
    v=VERM();w=7.0;feh=anyag("feherk",(.86,.84,.80),folt=0);pir=anyag("pirosk",(.62,.02,.03),folt=0)
    for x in(-w/2,0,w/2):
        for y in(-2.6,2.6):henger((x,y,-.5),(x,y,6.6 if x else 3.0),.16,.15,v,10)
    doboz(0,0,2.6,w+.8,6.0,.28,SOTF());korl(w+.5,5.7,2.88,v,.62)
    for s in range(4): # piros-fehér drapéria
        L=w+.7 if s%2==0 else 5.9;B=5.9 if s%2==0 else w+.7;n=int(L/.45);k=len(OB)
        for i in range(n):doboz(-L/2+L*(i+.5)/n,-B/2-.03,1.25,L/n+.01,.05,1.35,pir if i%2 else feh)
        for i in range(n):doboz(-L/2+L*(i+.5)/n,-B/2-.06,6.05,L/n+.01,.05,.55,pir if i%2 else feh)
        for i in range(int(L/1.05)):x=-L/2+.6+i*1.05;forgas(x,-B/2-.30,[(0,5.35),(.17,5.35),(.27,5.5),(.28,5.7),(.24,5.95),(.15,6.02),(0,6.02)],LAMP(),12)
        tr(k,RZ(s*pi/2))
    doboz(0,0,6.5,w+.6,5.8,.22,v);jteto(w-.6,4.6,6.72,2.2,1.3,TETO(),1.8,.55,al=v)
    dob=anyag("dobfa",(.34,.075,.03),fa=3.);bor=anyag("dobbor",(.86,.78,.62),fe=.12);szg=ARA()
    for x,y,r,dl in((0,.5,1.05,1.5),(-2.3,-.8,.55,.9),(2.3,-.8,.55,.9),(-1.15,-1.5,.38,.6),(1.15,-1.5,.38,.6)):
        k=len(OB);forgas(0,0,[(r*.86,-dl/2),(r,-dl/4),(r*1.05,0),(r,dl/4),(r*.86,dl/2)],dob,22);forgas(0,0,[(0,-dl/2-.02),(r*.84,-dl/2-.02),(r*.90,-dl/2+.06)],bor,22);forgas(0,0,[(r*.90,dl/2-.06),(r*.84,dl/2+.02),(0,dl/2+.02)],bor,22)
        for q in range(16):a=q*pi/8;[gomb(math.cos(a)*r*.91,math.sin(a)*r*.91,z,.035,szg,1,6) for z in(-dl/2+.06,dl/2-.06)]
        zc=2.9+r+.55;tr(k,T_((x,y,zc))@RX(pi/2));[doboz(x+s*r*.7,y,2.88,.12,dl*.7,zc-2.88-r*.2,SOTF()) for s in(-1,1)]
def yatai():
    """vásári bódé"""
    a=anyag("ponyva_p",(.66,.025,.03),folt=0);b=anyag("ponyva_f",(.88,.86,.80),folt=0);w=3.2;f=SOTF()
    for x in(-w/2,w/2):
        for y in(-1.1,1.1):doboz(x,y,0,.08,.08,2.5,f)
    doboz(0,-.9,0,w,.7,.95,anyag("pult",(.42,.27,.15),fa=4.));doboz(0,-.9,.95,w+.2,.85,.05,f);doboz(0,1.0,0,w,.06,2.2,anyag("hatlap",(.30,.20,.13),fa=4.));n=8
    for i in range(n):x0=-w/2-.2+(w+.4)*i/n;x1=x0+(w+.4)/n;m=a if i%2 else b;halo([(x0,-1.75,2.42),(x1,-1.75,2.42),(x1,.1,3.05),(x0,.1,3.05),(x0,1.3,2.55),(x1,1.3,2.55)],[(0,1,2,3),(3,2,5,4),(3,2,1,0),(4,5,2,3)],m);halo([(x0,-1.76,2.42),(x1,-1.76,2.42),(x1,-1.78,2.08),((x0+x1)/2,-1.78,2.0),(x0,-1.78,2.08)],[(4,3,2,1,0),(0,1,2,3,4)],m)
    for i in range(4):forgas(-1.2+i*.8,-1.55,[(0,1.55),(.10,1.55),(.16,1.66),(.16,1.82),(.10,1.94),(0,1.94)],LAMP(),10)
    lap(tegla(0,1.95,2.6,.42),[],.04,MLED(),T_((0,-1.60,.10)));irat("たこ焼き",.34,0,2.13,FEK(),Matrix(),-1.68,.03,CJK)
    for i in range(9):doboz(-1.3+i*.33,-1.0,1.0,.22,.22,R.uniform(.05,.22),anyag("aru%d"%(i%3),((.72,.40,.10),(.75,.12,.08),(.35,.55,.18))[i%3],folt=0))
# ---------- házak ----------
def jhaz(w,d_,sz,teto,fal,fa,ger,racsos=1):
    z=.45;doboz(0,0,-2,w+.5,d_+.5,2.45,GRAN());doboz(0,0,z,w,d_,sz*2.8,fal)
    for i in range(sz):
        for s in range(4):
            L=w if s%2==0 else d_;B=d_ if s%2==0 else w;M=RZ(s*pi/2);n=max(2,int(L/1.9));k=len(OB)
            for q in range(n+1):doboz(-L/2+L*q/n,-B/2-.03,z+i*2.8,.15,.12,2.8,fa)
            for zz in(.0,1.95,2.68):doboz(0,-B/2-.03,z+i*2.8+zz,L+.1,.13,.14,fa)
            tr(k,M)
            for q in range(n):
                if (q+i+s)%3!=2:racs(L/n-.24,1.75 if i==0 and s%2==0 else 1.15,-L/2+L*(q+.5)/n,z+i*2.8+(.16 if i==0 and s%2==0 else .78),-B/2,M,5,fa,led=(q*3+i+s)%4<2)
        if i<sz-1:
            jteto(w,d_,z+(i+1)*2.8-.25,.75,1.0,teto,w/2-.2,.10,al=fa) if 0 else None
            for s in range(4):L=w if s%2==0 else d_;B=d_ if s%2==0 else w;sik_=halo([(-L/2-1.0,-B/2-1.0,z+2.42),(L/2+1.0,-B/2-1.0,z+2.42),(L/2,-B/2,z+2.95),(-L/2,-B/2,z+2.95)],[(0,1,2,3),(3,2,1,0)],teto,False,[(0,0),(L+2,0),(L+1,1.1),(1,1.1)]);sik_.data.transform(RZ(s*pi/2))
    jteto(w,d_,z+sz*2.8,d_*.30,1.05,teto,ger,.16,al=fa,rib=.42)
    doboz(0,-d_/2-.8,0,2.0,1.1,.3,LAPK())
def haz_a():jhaz(11,7.5,2,TETO(),FEHV(),SOTF(),3.4)
def haz_b():jhaz(13,8,1,anyag("kawara_k",(.105,.125,.16),cserep=1,fe=.35),anyag("agyagfal",(.62,.50,.34),fe=.25,csorgas=.4),SOTF(),4.4)
def haz_c():jhaz(8.5,7,2,anyag("kawara_b",(.17,.115,.095),cserep=1,fe=.4),anyag("cedrusfal",(.17,.10,.062),fa=2.6,fe=.4),SOTF(),2.4)
# ---------- tornyok, hidak ----------
def racsostorony(pr,n,vast,m1,m2,H,osz=4,kor=0):
    """négylábú rácsos torony; pr(z)-> fél szélesség"""
    zs=[0]
    while zs[-1]<H:zs.append(min(H,zs[-1]+max(4.,pr(zs[-1])*n)))
    pt=lambda z,i:V3(pr(z)*(1 if i in(0,3) else -1),pr(z)*(1 if i<2 else -1),z)
    for z,z1 in zip(zs,zs[1:]):
        m=m1 if int(z/H*7)%2==0 else m2;r=vast*(.35+.65*(1-z/H))
        for i in range(4):
            j=(i+1)%4;henger(pt(z,i),pt(z1,i),r*1.5,r*1.5,m,5,False);henger(pt(z1,i),pt(z1,j),r*.7,r*.7,m,4,False);a,b=pt(z,i),pt(z,j);c,e=pt(z1,i),pt(z1,j);henger(a,e,r*.6,r*.6,m,4,False);henger(b,c,r*.6,r*.6,m,4,False);q=(a+b)/2;henger(q,(a+c)/2,r*.4,r*.4,m,4,False);henger(q,(b+e)/2,r*.4,r*.4,m,4,False)
def ttorony():
    """a tokiói rácsos torony narancs-fehérben, 250 m"""
    o=fenyes("ttnarancs",(.90,.20,.03),.35);f=fenyes("ttfeher",(.92,.80,.62),.35);H=190.;pr=lambda z:2.2+30.*max(0,1-z/178.)**1.75;racsostorony(pr,1.05,.95,o,o,H)
    for z,w,hh in((95,14.5,8.5),(170,6.4,4.5)):doboz(0,0,z,w,w,hh,f,fas=.6);[doboz(0,0,z+q*hh,w+.25,w+.25,hh*.16,anyag("led_kilato",(1.,.74,.36),kulon="led_kilato",er=2.2,folt=0)) for q in(.25,.6)];doboz(0,0,z-1.2,w*.86,w*.86,1.4,o)
    racsostorony(lambda z:2.0-.012*z,2.6,.42,f,o,34.);tr(len(OB)-0,Matrix());k=len(OB);racsostorony(lambda z:1.7-.030*z,2.8,.38,f,o,40.);tr(k,T_((0,0,H)));henger((0,0,H+40),(0,0,H+60),.45,.14,o,6);doboz(0,0,-2,34,34,8,anyag("ttalap",(.35,.33,.31),fe=.3))
def skytree():
    """rácsos hengertorony két kilátóval, 460 m, lilás-kék díszfénnyel"""
    a=fenyes("skyracs",(.42,.40,.66),.30);b=fenyes("skymag",(.30,.20,.62),.45);H=355.;n=12
    def P(z,i):
        t=z/H;r=4.6+17.*(1-t)**1.3;q=2*pi*i/n;tri=1/(max(math.cos((q%(2*pi/3))-pi/3),.2));k=max(0,1-t*1.5);rr=r*((1-k)+k*min(1.6,tri*.62+.2));return V3(math.cos(q)*rr,math.sin(q)*rr,z)
    m=26
    for j in range(m):
        z,z1=H*j/m,H*(j+1)/m;r=.72*(1-.5*j/m)
        for i in range(n):henger(P(z,i),P(z1,i),r,r,a,4,False);henger(P(z,i),P(z1,(i+1)%n),r*.55,r*.55,a,4,False);henger(P(z,(i+1)%n),P(z1,i),r*.55,r*.55,a,4,False);henger(P(z1,i),P(z1,(i+1)%n),r*.5,r*.5,a,4,False)
    henger((0,0,0),(0,0,H),4.2,3.4,b,12);lk=anyag("led_skykilato",(.72,.52,1.),kulon="led_skykilato",er=2.4,folt=0)
    for z,r,hh in((258,14,17),(330,10,10)):forgas(0,0,[(4,z-10),(r*.8,z-4),(r,z),(r*1.02,z+hh*.5),(r,z+hh),(r*.7,z+hh+2.5),(3,z+hh+3)],a,28);forgas(0,0,[(r*1.035,z+hh*.30),(r*1.05,z+hh*.45),(r*1.035,z+hh*.62)],lk,28)
    henger((0,0,H),(0,0,H+60),2.6,2.0,a,10);henger((0,0,H+60),(0,0,H+105),1.3,.5,a,8);[forgas(0,0,[(2.0,H+q),(3.0,H+q+.4),(3.0,H+q+2),(2,H+q+2.4)],lk,12) for q in(14,30,46,60)]
def kerek_o():
    """óriáskerék, 100 m: rácsos abroncs, küllők, kabinok; a fények színe a játékban fut körbe"""
    f=fenyes("kerekfeher",(.72,.74,.80),.12);Rk=44.;Z=52.;n=48;P=lambda r,i,y:V3(r*math.cos(2*pi*i/n),y,Z+r*math.sin(2*pi*i/n))
    for y in(-1.6,1.6):
        for i in range(n):
            henger(P(Rk,i,y),P(Rk,i+1,y),.32,.32,f,5,False);henger(P(Rk-3.4,i,y),P(Rk-3.4,i+1,y),.22,.22,f,4,False);henger(P(Rk,i,y),P(Rk-3.4,i+1,y),.14,.14,f,4,False)
            if i%2==0:henger(V3(0,y*1.6,Z),P(Rk-3.4,i,y),.10,.10,f,4,False)
    for i in range(0,n):henger(P(Rk,i,-1.6),P(Rk,i,1.6),.16,.16,f,4,False)
    sz=[("led_kab_p",(1.,.12,.25)),("led_kab_k",(.12,.45,1.)),("led_kab_z",(.12,1.,.45)),("led_kab_l",(.75,.2,1.)),("led_kab_s",(1.,.7,.15))]
    for i in range(0,n,2):q=P(Rk+2.6,i,0);nn,c=sz[(i//2)%5];gomb(*q,1.35,anyag(nn,c,kulon=nn,er=1.6,folt=0),1.15,10)
    henger((0,-4.5,Z),(0,4.5,Z),2.6,2.6,f,18)
    for y in(-6.5,6.5):
        for s in(-1,1):henger((s*20,y*1.4,0),(0,y*.6,Z),.95,.75,f,8)
    doboz(0,0,-2,52,20,6,anyag("kerekalap",(.40,.40,.43),fe=.2))
def pilon_y():
    """a jokohamai ferdekábeles híd H-pilonja; a pályaszint z=0"""
    f=anyag("hidfeher",(.80,.83,.86),fe=.14,csorgas=.3);W=12.6
    for s in(-1,1):loft([[(s*(W+dx)+a,b,z) for a,b in((-w,-dd),(w,-dd),(w,dd),(-w,dd))] for z,dx,w,dd in((-38,2.6,2.3,3.2),(-6,1.6,1.9,2.7),(20,.4,1.6,2.3),(60,-1.8,1.35,2.0),(92,-3.4,1.15,1.7))],f,True,False);doboz(s*(W+2.6),0,-46,9,12,9,anyag("hidlab",(.44,.45,.44),fe=.35,csorgas=.6))
    for z,hh in((-7,3.4),(26,3.0),(84,3.6)):doboz(0,0,z,2*W+1,3.0,hh,f,fas=.2)
    rf=anyag("led_hidfeny",(.80,.90,1.),kulon="led_hidfeny",er=2.2,folt=0)
    for s in(-1,1):doboz(s*(W-3.3),0,92,.5,.5,3,f);gomb(s*(W-3.3),0,95.2,.45,anyag("led_piros",(1.,.05,.03),kulon="led_piros",er=3.,folt=0),1,10)
    for z in(0,29,87.6):doboz(0,-1.7,z+.1,2*W-4,.12,.22,rf);doboz(0,1.7,z+.1,2*W-4,.12,.22,rf)
def pilon_r():
    """Rainbow Bridge torony: fehér portálkeret; a pályaszint z=0"""
    f=anyag("hidfeher",(.86,.87,.86),fe=.12,csorgas=.25);W=13.0
    for s in(-1,1):
        x=s*W;loft([[(x+a,b,z) for a,b in((-w,-dd),(w,-dd),(w,dd),(-w,dd))] for z,w,dd in((-34,2.6,4.2),(-8,2.3,3.4),(30,1.9,2.9),(64,1.7,2.6))],f,True,False);doboz(x,0,64,4.4,6.2,1.6,f,fas=.2);doboz(x,0,65.6,2.6,3.6,1.8,f,fas=.2)
        for z in range(-6,60,9):doboz(x,0,z,4.2,6.0,.5,f)
    for z,hh in((-9,4.6),(24,3.4),(56,5.2)):doboz(0,0,z,2*W,3.6,hh,f,fas=.25)
    for s in(-1,1):o=halo([(s*(W-1.5),-1.2,56),(s*(W-8),-1.2,56),(s*(W-1.5),-1.2,48),(s*(W-1.5),1.2,56),(s*(W-8),1.2,56),(s*(W-1.5),1.2,48)],[(0,1,2),(5,4,3),(1,4,5,2)],f)
    doboz(0,0,-42,2*W+14,17,10,anyag("hidlab",(.42,.43,.42),fe=.35,csorgas=.6));rf=anyag("led_hidfeny",(1.,.97,.88),kulon="led_hidfeny",er=2.4,folt=0)
    for x in(-W,W):
        for y in(-4.4,4.4):doboz(x,y,-6.5,1.2,.5,.5,rf);doboz(x,y*.8,66.8,.8,.5,.4,rf)
MERET=dict(pagoda=2048,szam_all=2048,szam_terd=2048,torii=1024,szentely=2048,templom_a=2048,lampas=512,kapu_r=1024,sarkany=2048,kapu=2048,yagura=1024,yatai=512,haz_a=1024,haz_b=1024,haz_c=1024,ttorony=512,skytree=512,kerek_o=256,pilon_y=512,pilon_r=512)
g.MERET.update(MERET)
KRIT=dict(pagoda=.16,szam_all=.14,szam_terd=.14,torii=.30,szentely=.14,templom_a=.14,lampas=.25,kapu_r=.18,sarkany=.12,kapu=.14,yagura=.16,yatai=.3,haz_a=.22,haz_b=.22,haz_c=.22,ttorony=.45,skytree=.45,kerek_o=.4,pilon_y=.6,pilon_r=.6)
def ritkit(f,ki,ar,S):
    """távoli változat: a kész modell ritkított hálóval, kisebb képpel"""
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=f)
    for o in[o for o in bpy.context.scene.objects if o.type=="MESH"]:
        bpy.context.view_layer.objects.active=o;w=o.modifiers.new("w","WELD");w.merge_threshold=.002;m=o.modifiers.new("d","DECIMATE");m.ratio=ar;bpy.ops.object.modifier_apply(modifier="w");bpy.ops.object.modifier_apply(modifier="d")
    for i in bpy.data.images:
        if i.size[0]>S:i.scale(S,S);i.pack()
    bpy.ops.export_scene.gltf(filepath=ki,export_format="GLB",use_selection=False,export_image_format="WEBP",export_image_quality=78,export_animations=False,export_yup=True);print("KÉSZ lod1",os.path.getsize(ki)//1024,"KB",sum(len(p.vertices)-2 for o in bpy.context.scene.objects if o.type=="MESH" for p in o.data.polygons),flush=True)
if __name__=="__main__":
    ki=sys.argv[1]
    for n in sys.argv[2:] or list(MERET):
        if os.environ.get("GYORS"):g.MERET[n]=MERET[n]//2
        t=tempfile.mkdtemp();tiszta();bpy.context.scene.cycles.samples=6 if os.environ.get("GYORS") else 20;globals()[n]();g.kesz(n,t);p=os.path.join(ki,"n_"+n+".glb");shutil.move(os.path.join(t,"g_"+n+".glb"),p);ritkit(p,p[:-4]+"_lod1.glb",KRIT[n],512 if MERET[n]>=1024 else 256)
