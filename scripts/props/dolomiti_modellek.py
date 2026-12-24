"""Gran Premio delle Dolomiti — épületek és kellékek. Használat: python dolomiti_modellek.py <kimenet> [név ...]
A garda_modellek.py eszközeire épül (falak, ablakok, sütés); a kész fájl d_<név>.glb. Méter; az előlap -Y (a játékban +Z), a gerinc alapból Y irányú."""
import sys, os, math, random, tempfile, shutil
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import garda_modellek as g
from garda_modellek import *
R=random.Random(11);T_=Matrix.Translation;RZ=lambda a:Matrix.Rotation(a,4,"Z")
VAK=lambda:anyag("vakolat",(.86,.83,.76),fe=.16,csorgas=.35)
KREM=lambda:anyag("krem",(.84,.75,.58),fe=.18,csorgas=.35)
BARNA=lambda:anyag("deszka",(.225,.125,.066),fa=3.2,fe=.35)
SOTET=lambda:anyag("gerenda",(.135,.078,.045),fa=2.6,fe=.35)
OREG=lambda:anyag("oregfa",(.20,.155,.12),fa=3.6,fe=.45,csorgas=.5)
ZSI=lambda:anyag("zsindely",(.215,.165,.13),cserep=1,fe=.45)
PALA=lambda:anyag("pala",(.23,.225,.225),cserep=1,fe=.35)
REZ=lambda:anyag("patina",(.17,.39,.30),cserep=1,fe=.3)
TERM=lambda:anyag("termesko",(.98,1.0,1.06),kep="kofal",lept=.3125,fe=.3)
DOLO=lambda:anyag("dolomitko",(1.42,1.42,1.44),kep="kofal",lept=.22,fe=.4)
ZOLD=lambda:anyag("zsalu_z",(.05,.17,.085),fa=9);PIROS=lambda:anyag("zsalu_p",(.46,.045,.035),fa=9)
# ---------- alakzatok ----------
def sik(a,b,c,d,mat,v=.18,al=None):
    """tetősík vastagsággal: a,b eresz, c,d gerinc; a zsindelysorok az eresszel párhuzamosak"""
    a,b,c,d=map(Vector,(a,b,c,d));n=(b-a).cross(d-a).normalized();w=(b-a).length;h=((d+c)/2-(a+b)/2).length;halo([a+n*v,b+n*v,c+n*v,d+n*v],[(0,1,2,3)],mat,False,[(0,0),(w,0),(w,h),(0,h)])
    halo([a,b,c,d]+[p+n*v for p in(a,b,c,d)],[(3,2,1,0),(0,1,5,4),(1,2,6,5),(3,0,4,7)],al or SOTET())
def tetoY(w,y0,y1,z,m,mat,tul=1.5,fal=None,ereszal=None):
    """nyeregtető Y irányú gerinccel; w a ház szélessége, y0..y1 a tető hossza"""
    W=w/2+tul;l=m/(w/2);e=z-l*tul;sik((-W,y1,e),(-W,y0,e),(0,y0,z+m),(0,y1,z+m),mat,al=ereszal);sik((W,y0,e),(W,y1,e),(0,y1,z+m),(0,y0,z+m),mat,al=ereszal);doboz(0,(y0+y1)/2,z+m+.12,.34,y1-y0,.12,mat)
    for s in(-1,1): # szélső szarufák, szelemenek
        for y in(y0+.06,y1-.06):
            p=Vector((s*W,y,e-.12));q=Vector((0,y,z+m-.12));d=q-p;o=doboz(0,0,-.13,d.length,.10,.30,SOTET());o.data.transform(T_((p+q)/2)@Matrix.Rotation(-math.atan2(d.z,d.x) if d.x>0 else math.pi-math.atan2(d.z,d.x),4,"Y"))
    if fal:
        for y in(-1,1):lap([(-w/2,z-.02),(0,z+m-.02),(w/2,z-.02)],[],.3,fal,T_((0,(y0+tul*.75) if y<0 else (y1-tul*.75-.3),0)))
def erkely(x0,x1,y,z,mely=1.25,virag=1,m4=None,mat=None):
    """fa erkély: palló, deszkakorlát, muskátli; a fal síkja y, kifelé -Y"""
    k=len(OB);mt=mat or BARNA();doboz((x0+x1)/2,y-mely/2,z-.16,x1-x0,mely,.16,SOTET());doboz((x0+x1)/2,y-mely,z+.98,x1-x0+.1,.14,.10,SOTET());doboz((x0+x1)/2,y-mely,z+.10,x1-x0,.08,.09,SOTET());n=int((x1-x0)/.235)
    for i in range(n):doboz(x0+(x1-x0)*(i+.5)/n,y-mely,z+.14,.165,.035,.85,mt)
    for x in(x0+.05,x1-.05):doboz(x,y-mely/2,z+.98,.10,mely,.10,SOTET());[doboz(x,y-.18-j*.24,z+.1,.035,.165,.9,mt) for j in range(int(mely/.24))]
    for i in range(max(2,int((x1-x0)/3)+1)):x=x0+.2+(x1-x0-.4)*i/max(1,int((x1-x0)/3));doboz(x,y-mely/2,z-.36,.13,mely,.2,SOTET())
    if virag:muskatli(x0+.2,x1-.2,y-mely-.14,z+.92)
    if m4:
        for o in OB[k:]:o.data.transform(m4)
def muskatli(x0,x1,y,z):
    n=int((x1-x0)*13);doboz((x0+x1)/2,y,z-.16,x1-x0,.18,.16,SOTET())
    for mat,sz,db,mg in((anyag("level_v",(.10,.24,.055),fe=.3),.085,n,.0),(anyag("virag_p",(.80,.035,.045),folt=0),.062,int(n*1.25),.07)):
        v=[];f=[]
        for i in range(db):
            a=x0+R.random()*(x1-x0);q=Vector((a,y+R.uniform(-.17,.06),z+mg+R.uniform(-.17,.16)));u=Vector((R.uniform(-1,1),R.uniform(-1,1),R.uniform(-1,1))).normalized();w=u.cross(Vector((R.random(),-1,R.random()))).normalized();s=sz*R.uniform(.7,1.4);k=len(v);v+=[q+u*s,q+w*s,q-u*s,q-w*s];f.append((k,k+1,k+2,k+3))
        halo(v,f,mat)
def ajto(x,y,w=1.3,h=2.5,m4=None):m=(m4 or Matrix());lap(iv(x,0,w,h,6),[],.1,BARNA(),m@T_((0,y-.05,0)));lap(iv(x,0,w+.45,h+.25,6),[iv(x,0,w,h,6)],.16,FEHER(),m@T_((0,y-.1,0)))
def ablaksor(w,y,z,n,zs,m4=None,aw=1.0,ah=1.45,ki=(),fal=None):
    for i in range(n):
        if i not in ki:ablakok(fal,-w/2+w/n*(i+.5),z,aw,ah,zs,y,m4)
SOR=3.0
def chalet(w,d,ko,fa,zs,fal=None,tm=None,bolt=0,erk=(),n=None,tul=1.7,teto=None,labaz=1,oldn=None,kem=1):
    """alpesi ház: ko vakolt és fa faburkolatú szint, nyeregtető, erkélyek"""
    fal=fal or VAK();H=(ko+fa)*SOR+.35;tm=tm or w*.235;n=n or max(3,int(w/3.1));oldn=oldn or max(2,int(d/3.4));bz=ko*SOR+.35;doboz(0,0,0,w,d,bz,fal)
    if fa:doboz(0,0,bz,w+.10,d+.10,fa*SOR,BARNA());doboz(0,0,bz-.10,w+.24,d+.24,.2,SOTET())
    if labaz:doboz(0,0,-2.5,w+.16,d+.16,3.35 if not bolt else 2.62,TERM())
    tetoY(w,-d/2-tul*1.25,d/2+tul,H,tm,teto or ZSI(),tul,BARNA() if fa else fal);lap([(-w/2,H-.02),(0,H+tm-.02),(w/2,H-.02)],[],.12,BARNA(),T_((0,-d/2-.07,0)))
    lap([(-w/2,H-.02),(0,H+tm-.02),(w/2,H-.02)],[],.12,BARNA(),T_((0,d/2-.05,0)))
    for k in range(ko+fa):
        z=k*SOR+1.15 if k else .95;y=-d/2-(.05 if k>=ko else 0);aj=n//2
        for m4,ww,yy,nn in((None,w,y,n),(RZ(math.pi),w,y,n),(RZ(math.pi/2),d,-w/2-(.05 if k>=ko else 0),oldn),(RZ(-math.pi/2),d,-w/2-(.05 if k>=ko else 0),oldn)):
            if k==0 and bolt and m4 is None:
                for i in range(n):
                    x=-w/2+w/n*(i+.5)
                    if i==aj:ajto(x,y,1.5,2.6)
                    else:lap(iv(x,.35,w/n*.72,2.35,6),[],.05,ABL(),T_((0,y-.03,0)));lap(iv(x,.2,w/n*.72+.36,2.65,6),[iv(x,.35,w/n*.72,2.35,6)],.14,FEHER(),T_((0,y-.09,0)));doboz(x,y-.05,.35,.07,.08,2.2,FEHER())
                continue
            ablaksor(ww,yy,z,nn,zs,m4,.95 if nn*2.3<ww else .8,1.4,(aj,) if k==0 and m4 is None else (),fal)
            if k==0 and m4 is None:ajto(-w/2+w/n*(aj+.5),y)
    if H+tm>0:ablakok(fal,0,H+tm*.18,1.0,1.25,zs,-d/2-.12)
    for k,x0,x1 in erk:erkely(x0*w/2,x1*w/2,-d/2-.05,k*SOR+.42)
    if kem:doboz(w*.2,d*.18,H+tm*.35,.9,.8,tm*.75+1.1,VAK());doboz(w*.2,d*.18,H+tm*1.1+1.1,1.15,1.05,.14,PALA())
    return H,tm
# ---------- épületek ----------
LAMPA=lambda:anyag("led_lampa",(1.,.68,.32),kulon="led_lampa",er=2.6,folt=0)
def futo(x0,x1,y,z,lo=.55): # lelógó muskátli és zöld az erkélykorláton
    n=int((x1-x0)*16)
    for mat,sz,db,mg in((anyag("level_v",(.10,.24,.055),fe=.3),.10,n,.05),(anyag("virag_p",(.80,.035,.045),folt=0),.075,int(n*1.2),.0),(anyag("virag_r",(.86,.20,.34),folt=0),.065,n//3,.04)):
        v=[];f=[]
        for i in range(db):
            a=x0+R.random()*(x1-x0);h=lo*(.45+.55*abs(math.sin(a*2.3+z)));q=Vector((a,y+R.uniform(-.10,.05),z+mg-R.random()**1.5*h));u=Vector((R.uniform(-1,1),R.uniform(-.5,.5),R.uniform(-1,1))).normalized();w=u.cross(Vector((R.random()*.4,-1,R.random()*.4))).normalized();e=sz*R.uniform(.7,1.4);k=len(v);v+=[q+u*e,q+w*e,q-u*e,q-w*e];f.append((k,k+1,k+2,k+3))
        halo(v,f,mat)
def lampas(x,y,z): # fali kovácsoltvas lámpa
    doboz(x,y-.05,z,.10,.10,.34,VAS());henger((x,y-.05,z+.3),(x,y-.42,z+.36),.022,.022,VAS(),5);doboz(x,y-.42,z-.04,.20,.20,.30,LAMPA());konty(x,y-.42,z+.26,.18,.18,.16,VAS(),.06);doboz(x,y-.42,z-.08,.24,.24,.04,VAS())
def cimtabla(tx,x,y,z,w,h=.62,sz=.44):
    ar=anyag("aranyb",(.80,.58,.24),folt=0);doboz(x,y,z,w,.08,h,anyag("tablab",(.16,.02,.022),folt=0));[doboz(x,y-.05,z+q,w,.04,.045,ar) for q in(0,h-.045)];irat(tx,sz,x,z+h/2-sz*.36,ar,Matrix(),y-.06,.05,koz=1.08)
def homlok(w,y,H,ko,fal): # sarokkövek, párkány, ereszcsatorna-lefolyó a homlokzaton
    ke=anyag("keretk",(.70,.66,.57),fe=.25,csorgas=.3)
    for s_ in(-1,1):
        for q in range(int((ko*SOR-.3)/.42)):doboz(s_*(w/2-.02),y+.10,.62+q*.42,.52 if q%2 else .34,.34,.38,ke,fas=.025)
        henger((s_*(w/2+.12),y-.02,.3),(s_*(w/2+.12),y-.02,H-.2),.055,.055,anyag("rezcso",(.27,.15,.09),fe=.4),8)
    for k in range(1,ko):doboz(0,y-.03,k*SOR+.18,w+.12,.16,.13,ke)
def lada(x,y,w=1.5): # virágláda a járdán
    doboz(x,y,0,w,.46,.46,SOTET());muskatli(x-w/2+.08,x+w/2-.08,y+.05,.52);futo(x-w/2+.08,x+w/2-.08,y-.22,.50,.22)
def pad(x,y): # pad a fal mellett
    [doboz(x,y+q,.42,1.7,.12,.05,BARNA()) for q in(-.16,0,.16)];[doboz(x,y+.27,z,1.7,.05,.13,BARNA()) for z in(.62,.82)];[doboz(x+q,y+.05,0,.07,.46,.94 if 0 else .42,VAS()) for q in(-.7,.7)]
def villa_hotel_a(): # négyszintes szálló a főutcán: üzletek, három erkélysor, világos vakolat, fa csak a tető alatt
    w,d=17,14;H,tm=chalet(w,d,3,1,ZOLD(),KREM(),bolt=1,erk=((1,-.96,.96),(2,-.99,.99),(3,-.80,.80)),n=5,tul=2.0);y=-d/2;homlok(w,y,H,3,KREM())
    for k,e in((1,.96),(2,.99),(3,.80)):futo(-e*w/2+.2,e*w/2-.2,y-1.52,k*SOR+1.32)
    cimtabla("HOTEL CORONA",0,y-1.43,3.52,6.4);futo(-1.0,1.0,y-.42,H+tm*.18-.05,.3);muskatli(-.7,.7,y-.35,H+tm*.18-.02)
    for x in(-1.25,1.25):lampas(x,y-.1,2.35);lada(x*1.0,y-.75,.9)
    for x in(-7.4,-2.75,2.75,7.4):lada(x,y-.6,1.2)
    for x in(-5.1,5.1):pad(x,y-.62)
    doboz(-w/2-.05-.55,y+.3,5.1,1.1,.07,1.1,anyag("tablab",(.16,.02,.022),folt=0));henger((-w/2,y+.3,6.35),(-w/2-1.3,y+.3,6.35),.03,.03,VAS(),6)
    [napellenzo(x,-d/2-.1,3.02,5.2,("p",(.42,.05,.045))) for x in(-5.1,5.1)]
def villa_hotel_b(): # hosszú szálló, a hosszanti oldala néz az útra
    w,d=13,26;k=len(OB);chalet(w,d,2,2,PIROS(),VAK(),n=4,tul=1.7,oldn=8)
    for o in OB[k:]:o.data.transform(RZ(math.pi/2))
    for z in(1,2,3):
        for a,b in((-.92,-.14),(.14,.92)):erkely(a*d/2,b*d/2,-w/2-.05,z*SOR+.42,1.15)
        for a,b in((-.92,-.14),(.14,.92)):futo(a*d/2+.2,b*d/2-.2,-w/2-1.42,z*SOR+1.32)
    y=-w/2;homlok(d,y,12.0,2,VAK());cimtabla("ALBERGO TRE CIME",0,y-2.72,2.93,4.9,.5,.36)
    for x in(-11.4,-8.2,-5.0,5.0,8.2,11.4):lada(x,y-.45,1.5)
    for x in(-6.6,6.6):pad(x,y-.5)
    for x in(-1.6,1.6,-9.8,9.8):lampas(x,y,2.1)
    ajto(0,-w/2,1.9,2.6);doboz(0,-w/2-1.3,2.85,5,2.6,.18,SOTET());[doboz(x,-w/2-2.4,0,.2,.2,2.85,SOTET()) for x in(-2.3,2.3)]
def villa_haz_a():chalet(11,10,1,1,ZOLD(),VAK(),erk=((1,-.97,.97),),n=3,tul=1.6)
def villa_haz_b(): # fehér ház, faburkolat csak a tető alatt
    chalet(11.5,12,2,1,PIROS(),VAK(),erk=((1,-.55,.55),(2,-.97,.97)),n=4,tul=1.7)
def villa_haz_c(): # terméskő alj, két faszint
    chalet(12.5,11,1,2,ZOLD(),TERM(),erk=((1,-.98,.98),(2,-.98,.98)),n=4,tul=1.9)
def villa_menedek(): # hágói menedékház: kő és fa, terasz zászlórúddal
    chalet(15,11,1,1,PIROS(),TERM(),erk=((1,-.98,.98),),n=5,tul=1.8,tm=3.8);doboz(0,-10.4,-2.5,17,9.6,2.62,TERM())
    for x in range(-8,9,2):doboz(x,-15,.1,.12,.12,1.0,SOTET())
    for z in(.55,1.02):doboz(0,-15,z,16.3,.07,.12,SOTET())
    for x in(-5.4,-1.8,1.8,5.4):
        for q in(-12.6,-9.6):
            doboz(x,q,.78,1.9,.8,.07,BARNA());[doboz(x,q+s*.75,.45,1.9,.3,.06,BARNA()) for s in(-1,1)];[doboz(x+s*.7,q,.1,.08,1.5,.36,SOTET()) for s in(-1,1)]
            henger((x,q,.8),(x,q,2.5),.03,.03,VAS(),6);henger((x,q,2.25),(x,q,2.75),1.35,.05,anyag("ernyo",(.62,.05,.045) if (x+q)%2>1 else (.62,.05,.045),folt=0),8,False)
def villa_albergo(): # nagy, világos hágói szálló piros zsalukkal, barna kontytetővel
    w,d,h=26,12,9.6;f=VAK();doboz(0,0,0,w,d,h,f);doboz(0,0,-2.5,w+.2,d+.2,3.4,TERM());doboz(0,-.5,0,9,d+1.6,h+.4,f)
    for k in range(3):
        for m4,ww,yy,nn in((None,w,-d/2,9),(RZ(math.pi),w,-d/2,9),(RZ(math.pi/2),d,-w/2,3),(RZ(-math.pi/2),d,-w/2,3)):ablaksor(ww,yy,1.0+k*3.1,nn,PIROS(),m4,1.0,1.55,(3,4,5) if m4 is None else(),f)
        for x in(-2.8,0,2.8):
            if k or x:ablakok(f,x,1.0+k*3.1,1.0,1.55,PIROS(),-d/2-1.3)
    ajto(0,-d/2-1.3,1.7,2.6);konty(0,0,h,w,d,3.6,ZSI(),1.3);tetoY(9,-d/2-2.4,0,h+.4,3.4,ZSI(),1.0,f)
    lap([(-4.5,h+.38),(0,h+3.78),(4.5,h+.38)],[],.3,f,T_((0,-d/2-1.3,0)));ablakok(f,0,h+.9,1.0,1.4,PIROS(),-d/2-1.3);erkely(-3.6,3.6,-d/2-1.3,3.4+.1,1.1);y=-d/2;futo(-3.4,3.4,y-2.66,4.4);cimtabla("ALBERGO SELLA",0,y-2.6,3.55,4.8,.55,.40)
    for s_ in(-1,1):
        for k in(1,2):erkely(s_*8.9-3.5,s_*8.9+3.5,y-.02,k*3.1+.42,1.1);futo(s_*8.9-3.3,s_*8.9+3.3,y-1.38,k*3.1+1.32)
        lampas(s_*1.4,y-1.3,2.2);lada(s_*2.9,y-1.75,1.6);[lada(s_*q,y-.5,1.4) for q in(6.2,9.0,11.6)];pad(s_*7.6,y-.55)
    for x in(-9,9):doboz(x,1.5,h+1.8,.9,.8,2.6,f);doboz(x,1.5,h+4.4,1.1,1.0,.14,PALA())
def konty(x,y,z,w,d,m,mat,tul=1.):
    W,D=w/2+tul,d/2+tul;q=max(0,W-D);p=[(x-W,y-D,z),(x+W,y-D,z),(x+W,y+D,z),(x-W,y+D,z)];G=[(x-q,y,z+m),(x+q,y,z+m)];sik(p[0],p[1],G[1],G[0],mat);sik(p[2],p[3],G[0],G[1],mat);sik(p[1],p[2],G[1],G[1],mat);sik(p[3],p[0],G[0],G[0],mat)
def villa_pajta(): # szénapajta: sötét gerendafal, kőlábazat, létra
    w,d=8.5,9.5;doboz(0,0,-2,w,d,3.1,TERM());doboz(0,0,1.1,w-.5,d-.5,3.3,OREG())
    for i in range(11):
        for s in(-1,1):doboz(0,s*(d/2-.12),1.1+i*.30,w+.5,.16,.255,OREG());doboz(s*(w/2-.12),0,1.1+i*.30,.16,d+.5,.255,OREG())
    tetoY(w,-d/2-1.6,d/2+1.3,4.4,2.4,ZSI(),1.3,OREG());lap([(-w/2,4.4),(0,6.8),(w/2,4.4)],[],.1,OREG(),T_((0,-d/2-.1,0)));doboz(0,-d/2-.1,1.4,1.7,.14,2.2,SOTET());doboz(0,-d/2-.16,4.7,1.1,.12,1.1,SOTET())
    erkely(-w/2,w/2,-d/2-.1,4.05,1.1,0,None,OREG())
def oraelap(m,z,r):
    k=lambda q,n=28:[(q*math.cos(a*2*math.pi/n),z+q*math.sin(a*2*math.pi/n)) for a in range(n)];lap(k(r),[],.10,FEHER(),m@T_((0,-.08,0)));lap(k(r*1.12),[k(r*.97)],.16,VAS(),m@T_((0,-.12,0)))
    for i in range(12):a=i*math.pi/6;lap([(p+math.sin(a)*r*.8,q+z+math.cos(a)*r*.8) for p,q in((-.05,-.09),(-.05,.09),(.05,.09),(.05,-.09))],[],.05,VAS(),m@T_((0,-.12,0)))
    lap(tegla(0,z,.09,r*.76),[],.05,VAS(),m@T_((0,-.13,0)));lap([(0,z-.05),(r*.5,z+r*.18),(r*.52,z+r*.10),(.04,z-.11)],[],.05,VAS(),m@T_((0,-.13,0)))
def nyolcszog(z0,z1,r0,r1,mat,x=0,y=0,tile=True):
    p=[[(x+r*math.cos(math.pi/8+a*math.pi/4),y+r*math.sin(math.pi/8+a*math.pi/4),z) for a in range(8)] for r,z in((r0,z0),(r1,z1))]
    for a in range(8):b=(a+1)%8;h=math.hypot(z1-z0,r0-r1);s=r0*.765;halo([p[0][a],p[0][b],p[1][b],p[1][a]],[(0,1,2,3)],mat,False,[(0,0),(s,0),(s,h),(0,h)])
def campanile(): # Cortina harangtornya: világos kőfal, óra, harangszint, patinás zöld sisak
    f=anyag("toronyfal",(.86,.83,.77),fe=.16,csorgas=.6);kk=DOLO();w=7.0;doboz(0,0,-3,w+.9,w+.9,6.2,kk);doboz(0,0,0,w,w,33,f)
    for z in(3.1,12,21,29.2):doboz(0,0,z,w+.55,w+.55,.42,FEHER())
    for a in range(4):
        m=RZ(a*math.pi/2)@T_((0,-w/2,0))
        for s in(-1,1):doboz(0,0,0,1.0,.22,29.2,kk).data.transform(m@T_((s*(w/2-.5),-.08,0)))
        for z in(6,14,23):lap(iv(0,z,.8,2.6,6),[],.06,ABL(),m@T_((0,-.05,0)));lap(iv(0,z-.15,1.3,3.0,6),[iv(0,z,.8,2.6,6)],.14,FEHER(),m@T_((0,-.10,0)))
        oraelap(m,26.4,1.55);lap(tegla(0,29.6,w,6.2),[iv(-1.55,30.2,1.9,4.5,8),iv(1.55,30.2,1.9,4.5,8)],.7,f,m)
        for x in(-3.05,0,3.05):doboz(0,0,0,.42,.3,4.9,FEHER()).data.transform(m@T_((x,-.12,29.7)))
        for x in range(-4,5):doboz(0,0,0,.14,.14,.95,FEHER()).data.transform(m@T_((x*.95,-.62,36.6)))
        doboz(0,0,0,w+1.5,.2,.18,FEHER()).data.transform(m@T_((0,-.62,37.5)))
    doboz(0,0,29.6,w-1.6,w-1.6,.2,FA());doboz(0,0,35.8,w+.9,w+.9,.35,FEHER());doboz(0,0,36.15,w+1.6,w+1.6,.42,FEHER());henger((0,0,31.4),(0,0,33.4),1.25,.6,anyag("bronz",(.23,.17,.08)),14)
    nyolcszog(36.5,41.2,2.9,2.9,f);nyolcszog(41.0,41.5,3.35,3.35,FEHER())
    for a in range(8):m=RZ(a*math.pi/4)@T_((0,-2.68,0));lap(iv(0,37.7,.95,2.7,6),[],.06,ABL(),m@T_((0,-.06,0)))
    nyolcszog(41.5,42.3,3.4,2.5,REZ());nyolcszog(42.3,55.5,2.5,.12,REZ());henger((0,0,55.3),(0,0,58),.07,.05,VAS(),6);doboz(0,0,57.1,1.0,.08,.10,VAS());bpy.ops.mesh.primitive_uv_sphere_add(segments=10,ring_count=6,radius=.42,location=(0,0,55.9));o=bpy.context.object;o.data.materials.clear();me=o.data.copy();me.transform(o.matrix_world);bpy.data.objects.remove(o);uj("g",me,anyag("aranyg",(.85,.6,.2),folt=0))
def templom_c(): # Cortina temploma: hosszú hajó zöld tetővel, íves ablakokkal
    f=VAK();doboz(0,0,-3,15,34,14.5,f);doboz(0,0,-3,15.3,34.3,4,TERM());tetoY(15,-17.8,17.8,11.5,7.2,REZ(),1.0,f);lap([(-7.5,11.4),(0,18.6),(7.5,11.4)],[],.4,f,T_((0,-17.2,0)))
    lap(iv(0,0,2.8,4.6,8),[],.1,FA(),T_((0,-17.28,0)));lap(iv(0,0,4.0,5.4,8),[iv(0,0,2.8,4.6,8)],.5,FEHER(),T_((0,-17.5,0)));k=lambda r:[(r*math.cos(a*math.pi/10),9.4+r*math.sin(a*math.pi/10)) for a in range(20)];lap(k(1.6),[],.06,ABL(),T_((0,-17.24,0)));lap(k(2.0),[k(1.6)],.3,FEHER(),T_((0,-17.45,0)))
    for s in(-1,1):
        for i in range(6):lap(iv(0,3.4,1.6,5.2,8),[],.06,ABL(),RZ(s*math.pi/2)@T_((-13.5+i*5.4,-7.55,0)));lap(iv(0,3.2,2.3,5.7,8),[iv(0,3.4,1.6,5.2,8)],.2,FEHER(),RZ(s*math.pi/2)@T_((-13.5+i*5.4,-7.65,0)));doboz(s*7.8,-16.2+i*5.4,-1,.9,.9,10.5,FEHER())
    nyolcszog(-3,10,5.2,5.2,f,0,17);nyolcszog(10,14.5,5.8,.2,REZ(),0,17)
def templom_colle(): # Colle Santa Lucia: fehér templom hegyes toronnyal, temetőfallal
    f=VAK();doboz(0,3,-3,9,18,10,f);tetoY(9,-6.8,12.9,7,5.4,ZSI(),.8,f);lap([(-4.5,6.95),(0,12.35),(4.5,6.95)],[],.35,f,T_((0,-6.2,0)));lap(iv(0,0,1.7,3.0,8),[],.1,FA(),T_((0,-6.28,0)));lap(iv(0,0,2.5,3.6,8),[iv(0,0,1.7,3.0,8)],.3,FEHER(),T_((0,-6.45,0)))
    k=lambda r:[(r*math.cos(a*math.pi/8),7.6+r*math.sin(a*math.pi/8)) for a in range(16)];lap(k(.9),[],.06,ABL(),T_((0,-6.25,0)))
    for s in(-1,1):
        for y in(-3,2,7):lap(iv(0,2.2,1.0,3.2,8),[],.06,ABL(),RZ(s*math.pi/2)@T_((y*s,-4.55,0)));lap(iv(0,2.05,1.5,3.6,8),[iv(0,2.2,1.0,3.2,8)],.14,FEHER(),RZ(s*math.pi/2)@T_((y*s,-4.62,0)))
    tx,ty,w=-7,-1.5,4.6;doboz(tx,ty,-3,w,w,21,f)
    for z in(10.4,17.6):doboz(tx,ty,z,w+.4,w+.4,.3,FEHER())
    for a in range(4):
        m=T_((tx,ty,0))@RZ(a*math.pi/2)@T_((0,-w/2,0));oraelap(m,12.4,1.0);lap(iv(0,5,.6,1.7,6),[],.06,ABL(),m@T_((0,-.05,0)))
        for x in(-.8,.8):lap(iv(x,14.4,1.0,2.5,8),[],.08,ABL(),m@T_((0,-.05,0)));lap(iv(x,14.3,1.35,2.8,8),[iv(x,14.4,1.0,2.5,8)],.14,FEHER(),m@T_((0,-.1,0)))
        lap([(-w/2,17.9),(0,20.6),(w/2,17.9)],[],.3,f,m)
    nyolcszog(18.0,29.5,2.75,.08,ZSI(),tx,ty);henger((tx,ty,29.2),(tx,ty,31.4),.06,.04,VAS(),6);doboz(tx,ty,30.5,.9,.07,.08,VAS())
    for q in((-14,-9,9,-9),(9,-9,11,15),(-14,-9,-14,15)):a,b=Vector((q[0],q[1],0)),Vector((q[2],q[3],0));d=b-a;o=doboz(0,0,-3,d.length,.5,4.1,TERM(),math.atan2(d.y,d.x));o.data.transform(T_((a+b)/2))
def romfal(l,h,m4,ab,mat,v=1.2,sd=1,szint=((1.0,1.3),(4.6,1.3))):
    """tört tetejű, vastag kőfal ablaknyílásokkal"""
    r=random.Random(sd);k=[(-l/2,-3)];n=int(l/1.1);H=h
    for i in range(n+1):
        if r.random()<.45:H=h-r.random()*(1.7 if r.random()<.75 else 3.4)
        x=-l/2+l*i/n;k+=[(x,H),(x+l/n*.98 if i<n else l/2,H)]
    k.append((l/2,-3));ly=[];
    for z,a in szint:
        for i in range(ab):x=-l/2+l/ab*(i+.5);ly.append(iv(x,z,a,1.9,5))
    lap(k,ly,v,mat,m4)
    for z,a in szint:
        for i in range(ab):x=-l/2+l/ab*(i+.5);lap(iv(x,z-.2,a+.7,2.45,5),[iv(x,z,a,1.9,5)],.16,anyag("faragott",(.66,.63,.57),fe=.3),m4@T_((0,-.12,0)))
def erom(): # a Valparola-erőd: kétszintes, szürke tömbkő rom ferde fémtetővel, kőfallal és zászlókkal
    k=anyag("eromko",(1.55,1.72,2.15),kep="kofal",lept=.20,fe=.5,csorgas=.5);b=anyag("beton",(.52,.51,.49),fe=.35,csorgas=.6);fe=anyag("femteto",(.40,.42,.44),fe=.2);so=anyag("erobent",(.030,.029,.028));L,D=25,13;r=random.Random(5)
    def fal(l,el,m4,ab,h0=7.4,h1=9.6,v=1.1,sd=3): # nyeregtetős vonalú fal páros, betonkeretes ablakokkal
        q=random.Random(sd);n=int(l/1.6);K=[(-l/2,-3)]
        for i in range(n+1):x=-l/2+l*i/n;K.append((x,h0+(h1-h0)*(1-abs(2*x/l))**el-q.random()*.22))
        K.append((l/2,-3));ly=[];ker=[]
        for z in(1.0,4.5):
            for i in range(ab):
                x=-l/2+l/ab*(i+.5)
                if z<2 and ab>4 and i==ab//2:ly.append(iv(x,-.1,1.7,2.9,5));ker.append((x,-.1,1.7,2.9));continue
                for e in(-.62,.62):ly.append(tegla(x+e,z,.92,1.45))
                ker.append((x,z,2.16,1.45))
        lap(K,ly,v,k,m4)
        for x,z,w,h in ker:lap(tegla(x,z-.18,w+.5,h+.42),[tegla(x+e,z,.92,1.45) for e in(-.62,.62)] if w>2 else [iv(x,z,w,h,5)],.2,b,m4@T_((0,-v/2-.02,0)))
    fal(L,.8,T_((0,-D/2,0)),6,sd=3);fal(L,.8,RZ(math.pi)@T_((0,-D/2,0)),6,sd=5);fal(D,.9,RZ(math.pi/2)@T_((0,-L/2,0)),3,7.4,7.5,sd=7);fal(D,.9,RZ(-math.pi/2)@T_((0,-L/2,0)),3,7.4,7.5,sd=9)
    for x in(-1,1):
        for y in(-1,1):
            for q in range(17):doboz(x*(L/2+.02),y*(D/2+.02),-1+q*.5,1.25+.35*(q%2),1.25+.35*((q+1)%2),.5,k,fas=.04)
    doboz(0,0,3.7,L-1.2,D-1.2,.3,so);doboz(0,0,-.6,L-1.2,D-1.2,.5,so);doboz(0,1.5,0,L-2,.4,7,so)
    # a tető: két törtsík, a szélén kilógó lemez; a jobb vége beszakadt
    for y0,y1 in((-D/2-.5,0),(0,D/2+.5)):
        for a,c,h0,h1 in((-L/2-.4,-L/4,7.45,8.6),(-L/4,L/12,8.6,9.72),(L/12,L/3.2,9.55,8.35)):halo([(a,y0,h0),(c,y0,h1),(c,y1,h1+.25*(y1>0)),(a,y1,h0+.25*(y1>0))],[(0,1,2,3)],fe);halo([(a,y0,h0-.10),(c,y0,h1-.10),(c,y1,h1-.1),(a,y1,h0-.1)],[(3,2,1,0)],so)
    for t in range(9):x=-L/2+t*2.05;zz=lambda x:7.45+(x+L/2+.4)/(L/4-.4+.8)*1.15 if x<-L/4 else 8.6+(x+L/4)/(L/3)*1.12 if x<L/12 else 9.55-(x-L/12)*.226;henger((x,-D/2-.5,zz(x)+.04),(x,D/2+.5,zz(x)+.04),.05,.05,fe,6)
    # támfal, lépcső, zászlórudak
    for x,w,h in((-13.5,9,1.5),(-2.6,8.6,1.75),(9.2,8.2,1.5),(18.5,6,1.3)):doboz(x,-D/2-7.2,-3,w,.9,3+h,k,fas=.12);[doboz(x-w/2+(i+.5)*w/int(w/1.1),-D/2-7.2,h,1.0,1.05,.24,b,r.uniform(-.05,.05),.05) for i in range(int(w/1.1))]
    for i in range(9):doboz(-6.3+i*.02,-D/2-3.6+i*.32,-.2,2.2,.34,.3+i*.24,b)
    for i,x in enumerate((-5.6,-3.6,-1.6,.4)):
        henger((x,-D/2-6.4,-.2),(x,-D/2-6.4,5.2),.05,.035,anyag("rud",(.75,.75,.74),kulon="rud",ro=.4,me=.6,folt=0),8)
        sz=[[(.05,.25,.09),(.9,.9,.88),(.65,.03,.04)],[(.03,.09,.36)]*3,[(.80,.80,.78),(.65,.03,.04),(.80,.80,.78)],[(.88,.62,.05),(.65,.03,.04),(.88,.62,.05)]][i];nev=["ol","eu","at","ve"][i]
        for q in range(3):
            v=[];f=[]
            for a in range(5):
                u=(q+a/4)/3;v+=[(x+.05+u*1.7,-D/2-6.4+.16*math.sin(u*7+i)*u,z-u*.35) for z in(5.05,3.95)]
            for a in range(4):o=a*2;f+=[(o,o+1,o+3,o+2)]
            m=anyag("zaszlo_"+nev+str(q),sz[q],folt=0);halo(v,f,m);halo([(a,b_+.012,c) for a,b_,c in v],[t[::-1] for t in f],m)
    for i in range(52):
        x=r.uniform(-19,20);y=r.choice([-1,1])*r.uniform(D/2+1,D/2+5.5);q=r.uniform(.25,.95);doboz(x,y,-.3,q*1.3,q,q*.9,k,r.uniform(0,3),.12*q,rx=r.uniform(-.3,.3))
def kastely(): # Val Badia kastélya: magas, fehér lakótorony palatetővel, őrtornyocskákkal, kerek bástyával, pártázatos várfallal
    f=anyag("varfal_f",(.86,.82,.73),fe=.35,csorgas=.9);kv=anyag("kvarc",(.60,.57,.51),fe=.3);z=anyag("zsalu_b",(.20,.10,.055),fa=9);w,d,h=19,16,18.5;doboz(0,0,-8,w,d,h+8,f);p=anyag("palateto",(.150,.150,.158),cserep=1,fe=.35);konty(0,0,h,w,d,8.4,p,.9);doboz(0,0,h-.05,w+.7,d+.7,.35,f)
    for m4,ww,yy,nn in((None,w,-d/2,4),(RZ(math.pi),w,-d/2,4),(RZ(math.pi/2),d,-w/2,3),(RZ(-math.pi/2),d,-w/2,3)):
        for k,(zz,aw,ah) in enumerate(((2.4,.55,.8),(6.1,.75,1.1),(9.7,.8,1.25),(13.0,.8,1.25),(16.0,.62,.8))):
            for i in range(nn):
                if (i*7+k*3+nn)%5==0:continue
                x=-ww/2+ww/nn*(i+.5)+((i*5+k*3)%3-1)*.35;M_=(m4 or Matrix())@T_((0,yy,0));lap(tegla(x,zz-.16,aw+.44,ah+.34),[tegla(x,zz,aw,ah)],.14,kv,M_@T_((0,-.06,0)));lap(tegla(x,zz,aw,ah),[],.05,ABL(),M_@T_((0,-.03,0)))
    for x,y in((-1,-1),(1,-1),(1,1),(-1,1)):
        x*=w/2;y*=d/2
        for q in range(10):doboz(x-.0*x,y,-1+q*1.55,.9+.25*(q%2),.9+.25*((q+1)%2),.72,kv,fas=.05)
        henger((x,y,h-5.2),(x,y,h-3.8),.12,1.15,f,14);henger((x,y,h-3.8),(x,y,h+.7),1.15,1.15,f,14);nyolcszog(h+.7,h+4.6,1.62,.03,p,x,y);henger((x,y,h+4.4),(x,y,h+5.5),.05,.02,VAS(),6)
        for a in(0,.5,1,1.5):lap(iv(0,h-1.6,.32,.9,5),[],.05,ABL(),T_((x,y,0))@RZ(a*math.pi+.785)@T_((0,-1.16,0)))
    for x,y in((-3.6,2.2),(4.4,-1.4)):doboz(x,y,h+3,1.3,1.0,5.4,f);doboz(x,y,h+8.4,1.7,1.4,.22,kv);konty(x,y,h+8.6,1.3,1.0,.5,p,.2)
    henger((-3.4,0,h+8.2),(-3.4,0,h+10.2),.05,.02,VAS(),6)
    k=anyag("varfalko",(1.50,1.52,1.65),kep="kofal",lept=.22,fe=.45,csorgas=.5);P=[(-21,-14),(13,-16.5),(24,-10),(23,12),(-3,17),(-21,10)];n=len(P)
    for i in range(n):
        a,b=Vector((*P[i],0)),Vector((*P[(i+1)%n],0));e=b-a;o=doboz(0,0,-11,e.length,1.3,14.4,k,math.atan2(e.y,e.x));o.data.transform(T_((a+b)/2));m=int(e.length/2.0)
        for q in range(m):v=a.lerp(b,(q+.5)/m);doboz(v.x,v.y,3.4,1.15,1.3,1.05,k,math.atan2(e.y,e.x));doboz(v.x,v.y,4.45,1.35,1.5,.16,kv,math.atan2(e.y,e.x))
    X,Y=13,-16.5;henger((X,Y,-11),(X,Y,8.6),5.2,4.7,f,24);nyolcszog(8.6,12.6,5.75,.05,p,X,Y);henger((X,Y,8.3),(X,Y,8.65),4.95,4.95,kv,24)
    for a in(-1.1,-.3,.5,1.3):
        for zz in(1.2,5.4):lap(iv(0,zz,.62,1.2,5),[],.05,ABL(),T_((X,Y,0))@RZ(a+(.35 if zz>3 else 0))@T_((0,-(4.98 if zz<3 else 4.80),0)))
def kapu(): # rajt-cél: terméskő pillérek, ácsolt gerendahíd, címertábla, világító felirat
    k=TERM();s_=SOTET();b_=BARNA();led=anyag("led_felirat",(1.,.66,.26),kulon="led_felirat",er=3.0,folt=0);ar=anyag("aranyf",(.95,.66,.24),kulon="aranyf",ro=.28,me=1.,folt=0,er=.3);bd=anyag("bordof",(.17,.012,.016),kulon="bordof",ro=.4,folt=0,er=.5);fk=anyag("feketef",(.014,.014,.015),kulon="feketef",ro=.5,folt=0);fh=anyag("feherf",(.93,.93,.90),kulon="feherf",ro=.5,folt=0,er=.6);W=9.7
    for s in(-1,1):
        x=s*W;doboz(x,0,-1.5,2.9,2.9,2.3,k,fas=.08);doboz(x,0,.8,2.35,2.35,9.1,k);doboz(x,0,9.9,3.0,3.0,.34,DOLO(),fas=.06);konty(x,0,10.24,2.6,2.6,1.1,ZSI(),.35)
        for q in range(26):z=.9+q*.35;a=q*2.4;doboz(x+(.90 if q%2 else -.90),(-.90 if q%4<2 else .90),z,.62+.04*(q%3),.66,.34,DOLO(),fas=.04)
        for y in(-.85,.85): # könyökfák
            p,q=Vector((x-s*1.1,y,5.2)),Vector((x-s*3.6,y,7.5));d=q-p;o=doboz(0,0,-.17,d.length,.30,.34,s_);o.data.transform(T_((p+q)/2)@Matrix.Rotation(-math.atan2(d.z,d.x),4,"Y"))
        for y in(-1,1):
            lap([(-1.35,-.36),(-1.35,.36),(1.35,.36),(1.35,-.36)],[],.16,fk,T_((s*5.3,y*.98-.08,6.95)));M=T_((s*5.3,y*.98,6.95))@(Matrix() if y<0 else RZ(math.pi));irat("FINISH",.50,0,-.17,led,M,-.10,.03)
            for q in(-1.1,1.1):doboz(s*5.3+q,y*.98,7.3,.05,.05,.3,VAS())
    for y in(-.85,.85):
        for z in(7.6,9.35):doboz(0,y,z,2*W-2.2,.30,.36,s_)
        n=10;L=2*W-2.4
        for i in range(n+1):doboz(-L/2+i*L/n,y,7.9,.24,.24,1.5,b_)
        for i in range(n):
            for v in(0,1):
                p,q=Vector((-L/2+i*L/n,y+(v-.5)*.12,7.96 if v else 9.35)),Vector((-L/2+(i+1)*L/n,y+(v-.5)*.12,9.35 if v else 7.96));d=q-p;o=doboz(0,0,-.09,d.length,.11,.18,b_);o.data.transform(T_((p+q)/2)@Matrix.Rotation(-math.atan2(d.z,d.x),4,"Y"))
    for i in range(24):doboz(-8.3+i*.72,0,7.5,.66,1.9,.09,b_)
    for i in range(6):doboz(-7+i*2.8,0,9.71,.22,2.1,.2,s_)
    rf=anyag("led_reflektor",(1.,.86,.62),kulon="led_reflektor",er=3.4,folt=0)
    for x in(-7.6,-4.3,4.3,7.6): # reflektorok a híd tetején
        for y in(-1,1):doboz(x,y*1.12,9.95,.62,.34,.42,fk,fas=.04);doboz(x,y*1.31,10.0,.50,.05,.32,rf);henger((x,y*.9,9.6),(x,y*1.05,10.),.04,.04,VAS(),5)
    # rajtlámpák háza (a fény a játékban él): ugyanott, ahol a játék keresi
    doboz(0,-.75,7.18,4.7,.16,.14,s_)
    for i in range(5):
        x=-1.72+i*.86;doboz(x,-.35,5.74,.70,.34,1.44,fk,fas=.04);doboz(x,-.35,7.1,.06,.06,.5,VAS())
        for z in(6.77,6.15):iv0=[math.radians(-8+196*j/12) for j in range(13)];lap([(.275*math.cos(a),.275*math.sin(a)) for a in iv0]+[(.252*math.cos(a),.252*math.sin(a)) for a in iv0[::-1]],[],.26,fk,T_((x,-.78,z)));henger((x,-.50,z),(x,-.535,z),.262,.262,fk,16)
    # címertábla
    K=lambda e,h=0:[(x*e,z*e) for x,z in([(-3.1,-.95),(-3.1,1.0),(-2.75,1.28),(-1.5,1.55),(-.9,2.05),(-.45,2.0),(0,2.55),(.5,2.05),(.95,2.15),(1.5,1.55),(2.75,1.28),(3.1,1.0),(3.1,-.95),(2.5,-1.5),(1.2,-1.75),(0,-2.2),(-1.2,-1.75),(-2.5,-1.5)])]
    for S in(1,-1):
        M=T_((0,-S*1.25,9.0))@(Matrix() if S>0 else RZ(math.pi));lap(K(1),[],.30,ar,M@T_((0,-.05,0)),.03);lap(K(.955),[],.10,bd,M@T_((0,-.13,0)));lap(K(.90),[K(.885)],.05,ar,M@T_((0,-.17,0)))
        for x,h,w in((-1.05,.62,.95),(0,.95,1.1),(1.1,.68,.95)):lap([(x-w,1.12),(x-w*.35,1.12+h*.62),(x-w*.2,1.12+h*.55),(x,1.12+h),(x+w*.3,1.12+h*.5),(x+w*.42,1.12+h*.55),(x+w,1.12)],[],.05,ar,M@T_((0,-.165-.012*abs(x),0)))
        irat("GRAN PREMIO",.70,0,.38,fh,M,-.17,.06,koz=1.03);irat("DELLE",.34,0,-.10,ar,M,-.17,.06);irat("DOLOMITI",1.0,0,-.98,fh,M,-.17,.06,koz=1.03)
def allomas(): # felvonó-állomás: kőalj, faburkolat, nyitott kijárat
    doboz(0,0,-3,13,17,4.2,TERM());doboz(0,2.5,1.2,12.4,11.4,6.6,BARNA());tetoY(12.4,-10.5,9.6,7.8,2.6,PALA(),1.4,BARNA())
    for s in(-1,1):doboz(s*5.7,-7.6,1.2,.6,.6,6.6,SOTET());ablaksor(11,0,3.2,3,None,T_((0,2.5,0))@RZ(s*math.pi/2)@T_((0,-6.25,0)),2.2,1.7)
    doboz(0,-3.1,1.2,7.6,.3,5.4,ABL());henger((-3.2,-6,6.4),(-3.2,2,6.4),.3,.3,VAS(),10);henger((3.2,-6,6.4),(3.2,2,6.4),.3,.3,VAS(),10);irat("FUNIVIA",1.3,0,8.2,FEHER(),T_((0,-9.3,0)),0,.12)
def pilon(): # rácsos felvonóoszlop, 20 m
    v=anyag("horgany",(.42,.44,.45),fe=.25);H=20
    for x in(-1,1):
        for y in(-1,1):henger((x*1.5,y*1.5,-3),(x*.55,y*.55,H),.13,.09,v,6)
    for i in range(9):
        a,b=i/9,(i+1)/9;r=lambda t:1.5-.95*t
        for k in range(4):
            c=[(-1,-1),(1,-1),(1,1),(-1,1)];p,q=c[k],c[(k+1)%4];henger((p[0]*r(a),p[1]*r(a),a*H),(q[0]*r(b),q[1]*r(b),b*H),.05,.05,v,5);henger((q[0]*r(a),q[1]*r(a),a*H),(p[0]*r(b),p[1]*r(b),b*H),.05,.05,v,5)
    doboz(0,0,H,7.6,.5,.5,v)
    for s in(-1,1):doboz(s*3.4,0,H-.35,.3,2.6,.35,v);[henger((s*3.4-.12,y,H-.45),(s*3.4+.12,y,H-.45),.26,.26,VAS(),10) for y in(-1,-.35,.35,1)]
def kabin(): # sárga-fekete kabin; a kötél y=0, z=0
    s=anyag("kabinf",(.86,.56,.03),folt=0);fk=anyag("feketek",(.02,.02,.022),folt=0);henger((0,0,0),(0,0,-2.3),.06,.06,VAS(),6);doboz(0,0,-.25,.24,1.5,.3,VAS());doboz(0,0,-2.45,1.9,2.6,.2,fk,fas=.06);doboz(0,0,-3.75,2.1,2.8,1.3,UV(),fas=.12);doboz(0,0,-4.75,2.16,2.86,1.06,s,fas=.14)
    for x in(-1,1):
        for y in(-1,1):doboz(x*.99,y*1.33,-3.8,.12,.12,1.4,fk)
    doboz(0,-1.42,-4.6,.05,.03,2.1,fk);doboz(0,0,-4.86,1.8,2.4,.14,fk)
def kabinp(): # a Falzarego nagy, piros függőkabinja; a kötél y=0, z=0
    s=anyag("kabinpir",(.72,.018,.014),folt=0);fk=anyag("feketek",(.02,.02,.022),folt=0);fh=anyag("feherk",(.86,.85,.80),folt=0);v=VAS();doboz(0,0,-.30,.34,3.4,.34,v,fas=.05);[henger((-.16,y,-.02),(.16,y,-.02),.20,.20,v,10) for y in(-1.45,-.9,.9,1.45)]
    for y in(-.22,.22):henger((0,y,-.2),(0,y*3.4,-3.3),.07,.07,v,6)
    doboz(0,0,-3.42,1.2,2.6,.16,v);doboz(0,0,-3.66,3.1,4.9,.26,fh,fas=.10);doboz(0,0,-5.02,3.06,4.86,1.38,UV(),fas=.10);doboz(0,0,-6.36,3.16,4.96,1.36,s,fas=.14);doboz(0,0,-5.50,3.20,5.0,.14,fh);doboz(0,0,-3.78,3.16,4.96,.14,s);doboz(0,0,-6.52,2.7,4.4,.2,fk)
    for x in(-1,1):
        for y in(-1,1):doboz(x*1.50,y*2.40,-5.04,.18,.18,1.4,s)
        for y in(-.82,.82):doboz(x*1.53,y,-5.04,.09,.12,1.4,s)
        irat("FALZAREGO",.55,0,-6.05,fh,RZ(x*math.pi/2)@T_((0,-1.585,0)),0,.03)
    for y in(-1,1):doboz(0,y*2.43,-5.04,.12,.09,1.4,s);irat("6",.75,0,-6.12,fh,(Matrix() if y<0 else RZ(math.pi))@T_((0,-2.49,0)),0,.03)
def emlekmu(): # hágói kerékpáros emlékmű: kőtömb bronz kerékkel
    k=DOLO();doboz(0,0,-1.5,5,3.4,2.0,k,fas=.1);doboz(0,0,.5,3.6,1.2,3.6,k,fas=.18);b=anyag("bronz2",(.26,.17,.075));
    for r0 in(1.15,):
        P=[(r0*math.cos(a*math.pi/12),2.35+r0*math.sin(a*math.pi/12)) for a in range(24)]
        for i in range(24):henger((P[i][0],-.75,P[i][1]),(P[(i+1)%24][0],-.75,P[(i+1)%24][1]),.07,.07,b,6)
        for i in range(12):henger((0,-.75,2.35),(P[i*2][0],-.75,P[i*2][1]),.018,.018,b,4)
    henger((0,-.55,2.35),(0,-.9,2.35),.16,.16,b,10);irat("PASSO PORDOI",.36,0,.62,b,T_((0,-.62,0)),0,.06)
def tomlo(gy,mat,n=14,var=None): # test gyűrűkből: (közép, fél szélesség, fél magasság, dőlés az X körül); a felső rész laposabb
    v=[];f=[]
    for k,(c,a,b,d) in enumerate(gy):
        for i in range(n):q=2*math.pi*i/n;x=math.copysign(abs(math.cos(q))**.86,math.cos(q))*a;z=math.sin(q)*b;v.append((c[0]+x,c[1]-z*math.sin(d),c[2]+z*math.cos(d)))
    for k in range(len(gy)-1):
        for i in range(n):j=(i+1)%n;f.append((k*n+i,k*n+j,(k+1)*n+j,(k+1)*n+i))
    f+=[tuple(range(n))[::-1],tuple(range((len(gy)-1)*n,len(gy)*n))];o=halo(v,f,mat);bpy.context.view_layer.objects.active=o;bpy.ops.object.select_all(action="DESELECT");o.select_set(True);bpy.ops.object.mode_set(mode="EDIT");bpy.ops.mesh.select_all(action="SELECT");bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode="OBJECT")
    for p in o.data.polygons:p.use_smooth=True
    return o
def tehen(): # legelő tehén (barna, világos has és orr)
    B=anyag("szor",(.27,.16,.085),fe=.35,fs=1.2);V=anyag("szor_v",(.62,.52,.40),fe=.3)
    tomlo([((0,1.10,1.13),.10,.12,0),((0,1.05,1.12),.24,.27,0),((0,.86,1.09),.33,.36,0),((0,.55,1.04),.37,.39,0),((0,.15,1.00),.42,.43,0),((0,-.25,1.01),.39,.42,0),((0,-.58,1.05),.33,.40,0),((0,-.84,1.05),.25,.36,.25),((0,-1.08,.93),.17,.27,.7),((0,-1.30,.74),.13,.20,.9),((0,-1.42,.62),.11,.15,1.0)],B)
    tomlo([((0,-1.34,.74),.10,.10,1.1),((0,-1.42,.66),.145,.15,1.15),((0,-1.50,.50),.135,.145,1.25),((0,-1.56,.34),.095,.11,1.3)],B,12);tomlo([((0,-1.55,.36),.10,.115,1.3),((0,-1.59,.24),.105,.105,1.35),((0,-1.61,.17),.08,.08,1.4)],V,12)
    for s in(-1,1):
        L=lambda P,m:tomlo([((s*x,y,z),a,b,math.pi/2) for x,y,z,a,b in P],m,10)
        L([(.20,.82,1.02,.15,.25),(.23,.86,.74,.115,.17),(.22,.92,.52,.065,.085),(.22,.90,.28,.05,.058),(.22,.88,.09,.062,.07)],B);L([(.20,-.62,.98,.13,.19),(.21,-.62,.72,.095,.12),(.21,-.63,.46,.06,.068),(.21,-.62,.25,.048,.053),(.21,-.62,.09,.06,.068)],B)
        for y in(.87,-.63):henger((s*.215,y,0),(s*.215,y,.10),.075,.062,SOTET(),8)
        tomlo([((s*.13,-1.36,.72),.03,.03,0),((s*.22,-1.355,.71),.05,.065,0),((s*.31,-1.35,.67),.015,.02,0)],B,6);henger((s*.09,-1.33,.79),(s*.21,-1.36,.90),.030,.022,anyag("szarv",(.75,.70,.58)),6);henger((s*.21,-1.36,.90),(s*.22,-1.42,1.02),.022,.006,anyag("szarv",(1,1,1)),6)
    tomlo([((0,.42,.62),.15,.10,0),((0,.62,.60),.17,.13,0),((0,.78,.64),.10,.09,0)],V,10);henger((0,1.12,1.22),(0,1.17,.62),.035,.022,B,6);henger((0,1.17,.64),(0,1.18,.42),.04,.055,SOTET(),6);henger((0,-1.20,.58),(0,-1.20,.42),.05,.085,anyag("kolomp",(.42,.30,.12)),8)
# ---------- távoli változat: tömeg + rásütött kép ----------
def auto(): # parkoló kombi: fehérre sütve, a játékban példányonként színezve (az üveg, gumi sötét marad)
    fe=anyag("autofeny",(.80,.80,.80),folt=0);uv=anyag("autouveg",(.018,.022,.028),folt=0);mu=anyag("automu",(.035,.036,.038),folt=.1);gu=anyag("autogumi",(.022,.022,.022),folt=.1);kr=anyag("autofelni",(.42,.43,.45),folt=0);pi=anyag("autopiros",(.42,.012,.012),folt=0);la=anyag("autolampa",(.72,.76,.80),folt=0)
    # hosszmetszet: (y, övvonal, tető, tetőszél félszélesség, fél szélesség); az orr a -Y felé
    P=[(-2.22,.62,.64,.58,.66),(-2.12,.74,.78,.70,.80),(-1.75,.84,.90,.74,.87),(-1.1,.92,.99,.74,.90),(-.92,.95,1.03,.74,.90),(-.22,.97,1.43,.60,.90),(.15,.98,1.49,.59,.90),(1.05,1.0,1.49,.58,.90),(1.55,1.01,1.44,.57,.89),(2.0,1.01,1.05,.70,.87),(2.13,.86,.90,.74,.84),(2.2,.60,.62,.70,.78)]
    def gyuru(y,b,t,wr,w):
        L=[(w*.90,.24),(w*.985,.36),(w,.58),(w*.985,b-.08),(w*.95,b),(wr+.03,max(b+.01,t-.07)),(wr-.10,t),(wr*.45,t+.025)];return [(x,y,z) for x,z in L]+[(-x,y,z) for x,z in L[::-1]]
    n=len(P);G=[gyuru(*q) for q in P];m=16;cs=[tuple(c) for g_ in G for c in g_];F={0:[],1:[],2:[]}
    for i in range(n-1):
        for j in range(m-1):
            q=(i*m+j,i*m+j+1,(i+1)*m+j+1,(i+1)*m+j);k=0
            if j in(4,10) and 4<=i<=8:k=1
            if j in(5,6,7,8,9) and i in(4,8):k=1
            if j in(0,14):k=2
            F[k].append(q[::-1])
    F[0]+=[tuple(range(m)),tuple((n-1)*m+j for j in range(m-1,-1,-1))]
    for k,mt in((0,fe),(1,uv),(2,mu)):
        b=bmesh.new();vv=[b.verts.new(c) for c in cs]
        for f in F[k]:b.faces.new([vv[a] for a in f])
        bmesh.ops.delete(b,geom=[v for v in b.verts if not v.link_faces],context="VERTS");bmesh.ops.recalc_face_normals(b,faces=b.faces) if False else None;me=bpy.data.meshes.new("a");b.to_mesh(me);b.free()
        for f in me.polygons:f.use_smooth=k==0
        o=uj("a",me,mt)
    for s in(-1,1):
        for y in(-1.38,1.30):henger((s*.70,y,.33),(s*.905,y,.33),.40,.40,mu,18);henger((s*.72,y,.32),(s*.925,y,.32),.32,.32,gu,18);henger((s*.80,y,.32),(s*.935,y,.32),.205,.205,kr,12);henger((s*.80,y,.32),(s*.942,y,.32),.06,.06,mu,8)
        doboz(s*.62,-2.09,.60,.32,.16,.15,la,s*.28,.03);doboz(s*.70,2.10,.70,.24,.12,.26,pi,-s*.18,.03);doboz(s*.98,-.62,.96,.18,.12,.13,mu,0,.03)
        for y in(-.18,.55):doboz(s*.735,y,.99,.05,.06,.44,fe if False else mu,ry=-s*.62)
        doboz(s*.885,.12,.80,.05,.17,.03,mu);doboz(s*.885,1.0,.80,.05,.17,.03,mu);doboz(s*.50,.62,1.50,.035,1.5,.035,mu)
    doboz(0,-2.19,.26,1.36,.10,.20,mu,0,.03);doboz(0,-2.185,.50,.62,.08,.10,mu);doboz(0,2.17,.28,1.40,.10,.20,mu,0,.03);doboz(0,-2.25,.36,.46,.02,.10,la);doboz(0,2.19,.70,.46,.05,.10,la);doboz(0,0,.2,1.5,3.9,.1,gu)
def nagyol(meretek):
    def f(nev):
        w,d,h,m,tul,*kont=meretek;kont=kont[0] if kont else 0;W,D=w/2+tul,d/2+tul;e=h-m/(w/2)*tul;v=[(-w/2,-d/2,-2.5),(w/2,-d/2,-2.5),(w/2,d/2,-2.5),(-w/2,d/2,-2.5),(-w/2,-d/2,h),(w/2,-d/2,h),(w/2,d/2,h),(-w/2,d/2,h),(0,-d/2,h+m),(0,d/2,h+m),(-W,-D,e),(W,-D,e),(W,D,e),(-W,D,e),(0,-D,h+m+.2),(0,D,h+m+.2)]
        k=[(0,1,5,8,4),(1,2,6,5),(2,3,7,9,6),(3,0,4,7),(13,10,14,15),(11,12,15,14)];
        if kont:v[14]=(0,-D+kont,h+m+.2);v[15]=(0,D-kont,h+m+.2);v[8]=(0,-d/2,h+.05);v[9]=(0,d/2,h+.05);k+=[(10,11,14),(12,13,15)]
        me=bpy.data.meshes.new(nev);me.from_pydata(v,[],k);me.update();o=bpy.data.objects.new(nev,me);bpy.context.scene.collection.objects.link(o);return o
    return f
TAV=dict(villa_hotel_a=(17,14,12.35,4,2.0),villa_haz_a=(11,10,6.35,2.6,1.6),villa_haz_b=(11.5,12,9.35,2.7,1.7),villa_haz_c=(12.5,11,9.35,2.9,1.9),villa_menedek=(15,11,6.35,3.8,1.8),villa_pajta=(8.5,9.5,4.4,2.4,1.3))
def tavtest(n):
    if n in TAV:return nagyol(TAV[n])(n)
    o=nagyol((13,26,12.35,3.05,1.7) if n=="villa_hotel_b" else (12,26,9.6,3.6,1.3,7.0))(n);o.data.transform(RZ(math.pi/2));return o
g.tavtest=tavtest;g.KETREC["villa_albergo"]=2.6
MERET=dict(villa_hotel_a=2048,villa_hotel_b=2048,villa_haz_a=1536,villa_haz_b=1536,villa_haz_c=1536,villa_menedek=2048,villa_albergo=2048,villa_pajta=1024,campanile=2048,templom_c=1536,templom_colle=1536,erom=2048,kastely=2048,kapu=2048,allomas=1024,pilon=512,kabin=512,kabinp=512,emlekmu=512,tehen=256,auto=512)
g.MERET.update(MERET)
if __name__=="__main__":
    ki=sys.argv[1]
    for n in sys.argv[2:] or list(MERET):
        if os.environ.get("TAVOL"): # csak a távoli változat, a kész modellről
            t=tempfile.mkdtemp();tiszta();bpy.ops.import_scene.gltf(filepath=os.path.join(ki,n.replace("villa_","d_")+".glb"));q=[o for o in bpy.context.scene.objects if o.type=="MESH"];bpy.ops.object.select_all(action="DESELECT")
            for o in q:o.select_set(True)
            bpy.context.view_layer.objects.active=q[0]
            if len(q)>1:bpy.ops.object.join()
            q=bpy.context.view_layer.objects.active;bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM");bpy.ops.object.transform_apply();bpy.context.scene.cycles.samples=12;g.tavoli(n,q,t);[shutil.move(os.path.join(t,f),os.path.join(ki,f.replace("g_villa_","d_"))) for f in os.listdir(t)];continue
        if os.environ.get("GYORS"):g.MERET[n]=MERET[n]//2
        t=tempfile.mkdtemp();tiszta();bpy.context.scene.cycles.samples=6 if os.environ.get("GYORS") else 20;globals()[n]();kesz(n,t)
        for f in os.listdir(t):shutil.move(os.path.join(t,f),os.path.join(ki,f.replace("g_villa_","d_").replace("g_","d_")))
