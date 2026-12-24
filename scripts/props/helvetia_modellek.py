"""Grand Prix Helvetia — épületek és kellékek. Használat: python helvetia_modellek.py <kimenet> [név ...]
A dolomiti_modellek.py és a garda_modellek.py eszközeire épül; a kész fájl h_<név>.glb. Méter; az előlap -Y (a játékban +Z)."""
import sys, os, math, random, tempfile, shutil
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import garda_modellek as g, dolomiti_modellek as d
from dolomiti_modellek import *
pi=math.pi;R=random.Random(23)
d.BARNA=BARNA=lambda:anyag("vorosfenyo",(.205,.100,.047),fa=3.0,fe=.42)        # napégette vörösfenyő
d.SOTET=SOTET=lambda:anyag("sotetfenyo",(.115,.060,.032),fa=2.4,fe=.35)
d.ZSI=ZSI=lambda:anyag("zsindely_h",(.185,.130,.105),cserep=1,fe=.45)
FEH=lambda:anyag("meszelt",(.88,.86,.80),fe=.14,csorgas=.3)
SARGA_=lambda:anyag("okker",(.80,.62,.36),fe=.18,csorgas=.35)
ROZSA=lambda:anyag("rozsa",(.78,.55,.44),fe=.18,csorgas=.35)
VOROSC=lambda:anyag("vcserep",(.40,.150,.085),cserep=1,fe=.45)
SZ_KO=lambda:anyag("homokko",(1.18,1.10,.96),kep="kofal",lept=.24,fe=.4,csorgas=.5)
PATI=lambda:anyag("patina_h",(.19,.42,.33),fe=.35,csorgas=.4)
PIR=lambda:anyag("svajcipiros",(.70,.018,.022),folt=0);FH=lambda:anyag("svajcifeher",(.92,.91,.87),folt=0);ARANY=lambda:anyag("aranyh",(.80,.57,.22),folt=0)
def gomb(x,y,z,r,mat,sz=1.,seg=20):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=12,radius=r,location=(0,0,0));o=bpy.context.object;me=o.data.copy();bpy.data.objects.remove(o);me.materials.clear();me.transform(T_((x,y,z))@Matrix.Diagonal((1,1,sz,1)));q=uj("g",me,mat)
    for p in me.polygons:p.use_smooth=True
    return q
def forgas(x,y,pr,mat,n=24): # forgástest: [(sugár, z)]
    v=[(x+r*math.cos(2*pi*a/n),y+r*math.sin(2*pi*a/n),z) for r,z in pr for a in range(n)];f=[(j*n+a,j*n+(a+1)%n,(j+1)*n+(a+1)%n,(j+1)*n+a) for j in range(len(pr)-1) for a in range(n)];return halo(v,f,mat,True)
def kereszt(x,y,z,s,m=None,vast=.06): # fehér svájci kereszt piros lapon
    m=m or Matrix();lap(tegla(0,-s/2,s,s),[],vast,PIR(),m@T_((x,y,z)));a,b=s*.31,s*.095;lap([(-a,-b),(-a,b),(-b,b),(-b,a),(b,a),(b,b),(a,b),(a,-b),(b,-b),(b,-a),(-b,-a),(-b,-b)],[],vast,FH(),m@T_((x,y-.03,z)))
def zaszlorud(x,y,z,h=5.,s=1.9,fi=.35):
    henger((x,y,z),(x,y,z+h),.05,.03,VAS(),6);gomb(x,y,z+h+.06,.09,ARANY(),1,8);m=T_((x,y,z+h-s*.62))@RZ(fi);kereszt(s*.55,0,0,s,m,.03);kereszt(-s*.55,-.02,0,s,m@RZ(pi),.03)
def gerendazat(w,y,z,h,n,mat,m4=None,atl=1): # favázas emelet
    m4=m4 or Matrix();b=lambda x,zz,sx,sz:doboz(x,0,zz,sx,.12,sz,mat).data.transform(m4@T_((0,y-.03,0)))
    for zz in(z,z+h*.42,z+h-.2):b(0,zz,w,.20)
    for i in range(n+1):b(-w/2+.1+(w-.2)*i/n,z,.20,h)
    if atl:
        for i in range(n):
            if i%2 and n>3:continue
            x0=-w/2+.1+(w-.2)*i/n;l=(w-.2)/n;q=h*.42;p=1 if i%4<2 else -1;o=doboz(0,0,-.08,math.hypot(l,q),.10,.15,mat);o.data.transform(m4@T_((x0+l/2,y-.03,z+q/2))@Matrix.Rotation(-p*math.atan2(q,l),4,"Y"))
# ---------- berni házak ----------
def disz(w,dd,ko,fa): # faragott párkányok a homlokzaton
    for k in range(ko,ko+fa+1):
        z=k*SOR+.24;y=-dd/2-.16;doboz(0,y,z,w+.2,.14,.16,SOTET())
        for i in range(int(w/.42)):doboz(-w/2+.21+i*.42,y-.05,z-.13,.2,.10,.13,SOTET())
def villa_chalet_a():
    w,dd=14,12;chalet(w,dd,1,2,ZOLD(),FEH(),erk=((1,-.97,.97),(2,-.84,.84)),n=5,tul=2.2,tm=3.3);disz(w,dd,1,2);y=-dd/2
    for k,e in((1,.97),(2,.84)):futo(-e*w/2+.2,e*w/2-.2,y-1.45,k*SOR+1.32,.5)
    for x in(-5.4,-2.7,2.7,5.4):muskatli(x-.6,x+.6,y-.24,.86);lada(x,y-.7,1.3)
    for x in(-1.2,1.2):lampas(x,y,2.1)
    irat("ANNO 1784",.42,0,6.62,ARANY(),Matrix(),y-.24,.04)
def villa_chalet_b():
    w,dd=10.5,10;chalet(w,dd,1,1,PIROS(),FEH(),erk=((1,-.97,.97),),n=4,tul=2.0,tm=2.7);disz(w,dd,1,1);futo(-4.8,4.8,-dd/2-1.45,4.32,.5);[lada(x,-dd/2-.6,1.2) for x in(-3.6,3.6)]
    for i in range(8):[henger((w/2+.35+.0*j,-3+i*.36,.2+j*.3),(w/2+1.2,-3+i*.36,.2+j*.3),.14,.14,anyag("tuzifa",(.42,.29,.17),fe=.4),6) for j in range(4)]
def villa_bern(): # berni parasztház: kontyolt óriástető, ívelt, festett homlokdeszkázat (Ründi)
    w,dd=15,16;chalet(w,dd,1,2,ZOLD(),FEH(),erk=((1,-.97,.97),(2,-.80,.80)),n=6,tul=2.7,tm=5.2);disz(w,dd,1,2);y=-dd/2;H=3*SOR+.35;l=5.2/(w/2);kr=lambda:anyag("rundi",(.80,.70,.50),fa=7,fe=.2)
    for k,e in((1,.97),(2,.80)):futo(-e*w/2+.2,e*w/2-.2,y-1.45,k*SOR+1.32,.5)
    a=w/2+2.3;z0=H-l*2.3-.05;pa,qa=a*.80,(5.2+l*2.3)*.55;iv_=[(math.cos(pi*i/28)*pa,z0+math.sin(pi*i/28)*qa) for i in range(29)];lap([(-a,z0),(0,H+5.2-.12),(a,z0)]+iv_,[],.10,kr(),T_((0,y-2.75,0)))
    for r_,mt in((.0,SOTET()),(.32,PIROS())): # az ív szegélye
        for i in range(28):
            p,q=[Vector((math.cos(pi*j/28)*(pa+r_*.5),y-2.90,z0+math.sin(pi*j/28)*(qa+r_*.7))) for j in(i,i+1)];henger(p,q,.07 if r_<.1 else .035,.07 if r_<.1 else .035,mt,5)
    for x in(-5.9,-3.4,3.4,5.9):lada(x,y-.7,1.3)
    kereszt(0,y-2.98,H+3.75,.62);irat("1768",.34,0,H+2.98,SOTET(),Matrix(),y-2.88,.04);[lampas(x,y,2.1) for x in(-1.3,1.3)]
def villa_chalet_c():
    w,dd=19,14;chalet(w,dd,1,3,ZOLD(),FEH(),erk=((1,-.97,.97),(2,-.97,.97),(3,-.7,.7)),n=6,tul=2.4,tm=4.4,bolt=1);disz(w,dd,1,3);y=-dd/2
    for k,e in((1,.97),(2,.97),(3,.7)):futo(-e*w/2+.2,e*w/2-.2,y-1.45,k*SOR+1.32,.5)
    cimtabla("HOTEL ALPENROSE",0,y-1.40,3.50,7.4);[lada(x,y-.7,1.4) for x in(-7.9,-4.7,4.7,7.9)];[lampas(x,y-.1,2.35) for x in(-1.6,1.6)];zaszlorud(-w/2-1.2,y-.6,0,9,2.2);zaszlorud(w/2+1.2,y-.6,0,9,2.2)
# ---------- Luzern ----------
def villa_belle(): # fehér Belle Époque szálló manzárdtetővel
    w,dd,n=32,17,9;f=FEH();ke=anyag("stukko",(.80,.76,.68),fe=.15,csorgas=.3);H=17.2;doboz(0,0,-1.5,w,dd,H+1.5,f);doboz(0,-1.0,0,9.4,dd,H+.6,f);doboz(0,0,-.6,w+.4,dd+.4,1.4,SZ_KO())
    for z in(4.1,7.4,10.7,14.0,H):doboz(0,0,z,w+.7,dd+.7,.32,ke);doboz(0,-1.0,z,10.1,dd+.7,.32,ke)
    for k in range(5):
        z=.7+k*3.3+(.3 if k else 0);ah=2.4 if k==0 else 1.95
        for m4,ww,yy,nn in((None,w,-dd/2,n),(RZ(pi),w,-dd/2,n),(RZ(pi/2),dd,-w/2,4),(RZ(-pi/2),dd,-w/2,4)):
            for i in range(nn):
                x=-ww/2+ww/nn*(i+.5);y=yy-(1.0 if m4 is None and abs(x)<4.7 else 0);M=m4 or Matrix();a=1.5 if k==0 else 1.15;fn=(lambda x,z,a,b:iv(x,z,a,b,7)) if k in(0,2) else tegla
                lap(fn(x,z,a,ah),[],.05,ABL(),M@T_((0,y-.03,0)));lap(fn(x,z-.12,a+.42,ah+.34),[fn(x,z,a,ah)],.16,ke,M@T_((0,y-.10,0)));doboz(0,0,0,.05,.05,ah,FEHER()).data.transform(M@T_((x,y-.05,z)))
                if k in(1,2,3) and m4 is None and (abs(x)<4.7 or k==1):
                    doboz(x,y-.55,z-.32,2.5,1.1,.18,ke);[doboz(x-1.15+q*.23,y-1.05,z-.14,.05,.05,.9,VAS()) for q in range(11)];doboz(x,y-1.05,z+.72,2.5,.07,.07,VAS());[doboz(x+s*1.22,y-.55,z+.72,.05,1.0,.06,VAS()) for s in(-1,1)]
    p=PALA();W,D=w/2+.3,dd/2+.3;h1=3.3
    for a,b,c,e in(((-W,-D),(W,-D),(W-1.3,-D+1.3),(-W+1.3,-D+1.3)),((W,D),(-W,D),(-W+1.3,D-1.3),(W-1.3,D-1.3)),((W,-D),(W,D),(W-1.3,D-1.3),(W-1.3,-D+1.3)),((-W,D),(-W,-D),(-W+1.3,-D+1.3),(-W+1.3,D-1.3))):sik((*a,H+.3),(*b,H+.3),(*c,H+.3+h1),(*e,H+.3+h1),p,.1)
    konty(0,0,H+.3+h1,w-2.6,dd-2.6,1.5,p,.2)
    for x in[-13,-9.4,-5.9,5.9,9.4,13]:doboz(x,-D+1.1,H+.9,1.7,1.7,2.0,f);lap(iv(x,H+1.15,.95,1.45,7),[],.05,ABL(),T_((0,-D+.22,0)));lap([(x-1.1,H+2.85),(x,H+3.7),(x+1.1,H+2.85)],[],1.6,p,T_((0,-D+.15,0)))
    lap([(-4.9,H+.9),(-4.9,H+2.6),(-3.0,H+3.0),(-1.6,H+4.6),(0,H+5.1),(1.6,H+4.6),(3.0,H+3.0),(4.9,H+2.6),(4.9,H+.9)],[],.9,f,T_((0,-dd/2-.9,0)));irat("GRAND HOTEL",.95,0,H+1.5,ARANY(),Matrix(),-dd/2-.96,.08)
    for s in(-1,1): # saroktornyok
        x,y=s*(w/2-1.6),-dd/2+1.6;nyolcszog(H,H+4.6,2.7,2.7,f,x,y);nyolcszog(H+4.6,H+5.0,3.0,3.0,ke,x,y);forgas(x,y,[(3.0,H+5),(2.9,H+6),(2.3,H+7.2),(1.2,H+8.2),(.45,H+8.9),(.15,H+10.4)],PATI(),16)
        for a in range(8):lap(iv(0,H+1.2,1.0,2.3,7),[],.06,ABL(),T_((x,y,0))@RZ(a*pi/4)@T_((0,-2.53,0)))
        zaszlorud(s*6.2,-dd/2+1,H+h1,6.5,2.6)
    doboz(0,-dd/2-3.2,4.0,8.4,4.4,.22,PATI());[henger((x,-dd/2-5.1,0),(x,-dd/2-5.1,4),.10,.08,VAS(),8) for x in(-3.8,3.8)];[lada(x,-dd/2-.8,2.0) for x in(-13.6,-10.2,-6.6,6.6,10.2,13.6)]
def varoshaz(w,dd,sz,fal,ger,zs,tet,tm,fav=2,n=3,lepcs=0,cim=None,erker=0):
    H=sz*3.05+.4;y=-dd/2;doboz(0,0,-2,w,dd,H+2,fal);k0=sz-fav;doboz(0,0,-2,w+.12,dd+.12,2.7,SZ_KO())
    for k in range(sz):
        z=k*3.05+(1.15 if k else .35)
        for m4 in(None,RZ(pi)):
            for i in range(n):
                x=-w/2+w/n*(i+.5);M=m4 or Matrix()
                if k==0 and m4 is None:
                    if i==n//2:ajto(x,y,1.35,2.5)
                    else:lap(iv(x,.35,w/n*.74,2.3,7),[],.05,MELEG(),M@T_((0,y-.03,0)));lap(iv(x,.2,w/n*.74+.4,2.62,7),[iv(x,.35,w/n*.74,2.3,7)],.18,SZ_KO(),M@T_((0,y-.12,0)));doboz(x,y-.06,.35,.07,.08,2.2,SOTET())
                else:ablakok(fal,x,z,.95,1.45,zs,y-(.14 if k>=k0 else 0),m4)
                if k and m4 is None and k<k0+1:muskatli(x-.55,x+.55,y-.32,z-.02)
        if k>=k0:[gerendazat(w,y-.05,k*3.05+.35,3.05,n*2,ger,m4) for m4 in(None,RZ(pi))];[gerendazat(dd,-w/2-.05,k*3.05+.35,3.05,5,ger,m4) for m4 in(RZ(pi/2),RZ(-pi/2))]
        elif k:doboz(0,y-.02,k*3.05+.25,w+.16,.16,.16,SZ_KO())
    if lepcs: # lépcsős orom
        N=6
        for q in range(N):doboz(0,y+.25,H+q*tm/N,w*(1-q/N)+.1,.55,tm/N+.02,fal);[doboz(s*(w*(1-q/N)/2-.35),y+.25,H+(q+1)*tm/N,.85,.75,.14,SZ_KO()) for s in(-1,1)]
        tetoY(w,y+.5,dd/2+.4,H,tm,tet,.35,fal);ablakok(fal,0,H+tm*.18,.8,1.2,zs,y-.03)
    else:
        tetoY(w,y-.95,dd/2+.8,H,tm,tet,.75,fal);lap([(-w/2,H-.02),(0,H+tm-.02),(w/2,H-.02)],[],.2,fal,T_((0,y-.08,0)));ablakok(fal,0,H+tm*.16,.8,1.2,zs,y-.1);doboz(0,y-.12,H-.1,w,.14,.2,ger)
        for s in(-1,1):p,q=Vector((s*w/2,0,H)),Vector((0,0,H+tm));e=q-p;o=doboz(0,0,-.1,e.length,.12,.2,ger);o.data.transform(T_((p+q)/2+Vector((0,y-.14,0)))@Matrix.Rotation(-math.atan2(e.z,e.x) if e.x>0 else pi-math.atan2(e.z,e.x),4,"Y"))
    if erker: # zárt sarokerkély
        x=w*.26;doboz(x,y-.55,3.3,2.2,1.1,6.0,fal);konty(x,y-.55,9.3,2.2,1.1,1.5,PATI(),.12);[ablakok(fal,x,z,1.1,1.5,None,y-1.1) for z in(4.2,7.2)];lap([(x-1.1,2.5),(x-1.1,3.32),(x+1.1,3.32),(x+1.1,2.5),(x,1.9)],[],.6,SZ_KO(),T_((0,y-.6,0)))
    if cim:cimtabla(cim,0,y-.42,3.0,min(w*.8,5.6),.55,.36)
    doboz(w*.22,dd*.2,H+tm*.35,.8,.8,tm*.7+1.0,fal);kereszt(-w/2-.02-.75,y-.2,5.2,1.1,None,.05);henger((-w/2,y-.2,5.85),(-w/2-1.45,y-.2,5.85),.03,.03,VAS(),6);[lampas(x,y,2.6) for x in(-w*.18,w*.18)]
def villa_ovaros_a():varoshaz(9,12,5,FEH(),anyag("favaz_v",(.36,.060,.035),fa=5,fe=.3),PIROS(),VOROSC(),4.4,3)
def villa_ovaros_b():varoshaz(8,12,5,SARGA_(),anyag("favaz_b",(.16,.085,.045),fa=5,fe=.3),ZOLD(),VOROSC(),4.8,0,lepcs=1,erker=1)
def villa_ovaros_c():varoshaz(10.5,12,4,ROZSA(),anyag("favaz_b",(.16,.085,.045),fa=5,fe=.3),ZOLD(),VOROSC(),4.6,2,n=4,cim="ZUNFTHAUS")
def ko_torony(w,h,ko,ter=0): # Musegg-torony alapja
    doboz(0,0,-4,w,w,h+4,ko);doboz(0,0,h,w+.8,w+.8,.4,ko)
    for a in range(4):
        m=RZ(a*pi/2)@T_((0,-w/2,0))
        for z in(6,12,18):
            if z<h-4:lap(tegla(0,z,.45,1.5),[],.06,ABL(),m@T_((0,-.05,0)))
        for x in(-w*.28,0,w*.28):lap(iv(x,h-2.4,.9,1.6,6),[],.06,ABL(),m@T_((0,-.05,0)))
        for q in range(int(w/1.1)):doboz(0,0,0,.35,.5,.7,ko).data.transform(m@T_((-w/2+.55+q*1.1,-.2,h-.68)))
def mtorony():ko_torony(7.5,21,SZ_KO());konty(0,0,21.3,7.5,7.5,10.5,VOROSC(),.75);henger((0,0,31.6),(0,0,34),.05,.03,VAS(),6);gomb(0,0,32,.35,ARANY(),1,10)
def zyt(): # Zytturm: nagy óralap, festett homlokzat
    k=SZ_KO();ko_torony(8.4,24,k)
    for m in(Matrix(),RZ(pi)):lap(tegla(0,9.5,7.0,9.4),[],.10,anyag("fresko",(.80,.68,.47),fe=.35,fs=.9,csorgas=.5),m@T_((0,-4.27,0)));lap(tegla(0,9.3,7.4,9.8),[tegla(0,9.6,6.9,9.2)],.16,anyag("freskok",(.38,.10,.06),fe=.4),m@T_((0,-4.32,0)));oraelap(m@T_((0,-4.34,0)),14.2,2.9)
    konty(0,0,24.3,8.4,8.4,8.5,VOROSC(),.8);nyolcszog(31.2,33.6,1.1,1.1,FEH());nyolcszog(33.6,38,1.5,.05,VOROSC());henger((0,0,37.8),(0,0,40),.05,.03,VAS(),6);zaszlorud(3.4,-3.4,24.4,8,2.4)
def mfal(): # 12 m várfal, lőrésekkel, fedett gyilokjáróval
    k=SZ_KO();doboz(0,0,-4,12.05,1.7,11.2,k);doboz(0,-.62,7.2,12.05,.46,1.5,k)
    for i in range(5):lap(tegla(-4.8+i*2.4,7.5,.35,.9),[],.06,ABL(),T_((0,-.90,0)));lap(iv(-4.8+i*2.4,1.6,1.7,4.2,8),[],.05,anyag("vakarkad",(.46,.42,.35),kep="kofal",lept=.24,fe=.4),T_((0,-.88,0)))
    sik((-6.02,-1.3,8.6),(6.02,-1.3,8.6),(6.02,.2,9.9),(-6.02,.2,9.9),VOROSC(),.14);sik((6.02,1.7,8.6),(-6.02,1.7,8.6),(-6.02,.2,9.9),(6.02,.2,9.9),VOROSC(),.14);[doboz(-5+i*2.5,1.35,7.2,.18,.18,1.5,SOTET()) for i in range(5)]
KKF=lambda:anyag("led_terem",(1.,.50,.20),kulon="led_terem",er=.32,ro=.2,folt=0)
def kkl(): # hatalmas, vékony konzoltető a tó fölött, alatta üvegtestek
    al=anyag("aluteto",(.42,.45,.47),fe=.1,kulon="aluteto",ro=.32,me=.65);fe=anyag("feketeac",(.028,.03,.034),fe=.2);v=[(-52,-34,21.2),(52,-34,21.2),(46,30,21.2),(-46,30,21.2),(-52,-34,22.0),(52,-34,22.0),(46,30,23.6),(-46,30,23.6)];halo(v,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],al)
    for i in range(20):doboz(-49.5+i*5.2,-2,21.1,.18,62,.12,fe)
    for x,w,dd,h,mat in((-27,34,38,18.5,anyag("vorosf",(.30,.045,.04),fe=.2)),(8,22,38,17.5,anyag("kekf",(.05,.10,.20),fe=.2)),(33,18,36,18,anyag("szurkef",(.30,.32,.33),fe=.2))):
        doboz(x,6,-2,w,dd,h+2,mat)
        for z in(1.0,5.4,9.8,14.2):
            for i in range(int(w/2.6)):lap(tegla(x-w/2+1.5+i*2.6,z,2.42,3.9),[],.06,(KKF() if (i*7+int(z*3)+i*i)%5<3 else UV()),T_((0,6-dd/2-.12,0)));doboz(x-w/2+.2+i*2.6,6-dd/2-.2,z-.3,.14,.3,4.4,fe)
        for s in(-1,1):[lap(tegla(-14+q*4,z,3.4,3.5),[],.05,UV(),T_((x,6,0))@RZ(s*pi/2)@T_((0,-w/2-.05,0))) for q in range(8) for z in(1,5.4,9.8,14.2)]
    for x in(-44,-9.5,20.5,44):henger((x,-16,0),(x,-16,21.2),.32,.32,fe,10)
    irat("KULTUR UND KONGRESS",1.5,0,18.7,FH(),Matrix(),-14,.10);doboz(0,-20,-.4,100,26,.5,anyag("terko",(.46,.45,.42),fe=.2))
def kapell(): # a Kapellbrücke egy 12 m-es tagja: fedett fahíd muskátlival; a járószint z=0
    L=12.05;b,s=BARNA(),SOTET();doboz(0,0,-.3,L,3.6,.3,s)
    for x in(-6,-2,2,6):
        for y in(-1,1):doboz(x,y*1.62,0,.24,.24,3.2,s);[doboz(x,y*1.25,-4.2,.42,.42,4.1,OREG())]
        o=doboz(x,0,2.95,.2,3.6,.22,s);lap([(-1.7,3.1),(0,4.55),(1.7,3.1)],[],.10,anyag("kep_tabla",(.42,.28,.17),fe=.6,fs=2.5),T_((x,0,0))@RZ(pi/2)@T_((0,-.05,0)))
    for y in(-1,1):
        doboz(0,y*1.70,0,L,.12,1.05,b);doboz(0,y*1.72,1.02,L,.26,.10,s);doboz(0,y*1.62,3.1,L,.24,.24,s)
        k=len(OB);muskatli(-5.9,5.9,-1.98,.92);futo(-5.95,5.95,-2.05,.98,.75)
        if y>0:
            for o in OB[k:]:o.data.transform(RZ(pi))
        for x in(-4,0,4):doboz(x,y*1.45,2.55,.2,.2,.3,MELEG())
    sik((-L/2,-2.55,2.85),(L/2,-2.55,2.85),(L/2,0,4.85),(-L/2,0,4.85),ZSI(),.14);sik((L/2,2.55,2.85),(-L/2,2.55,2.85),(-L/2,0,4.85),(L/2,0,4.85),ZSI(),.14)
def wasserturm(): # nyolcszögű víztorony a hídnál; z=0 a járószint
    k=SZ_KO();nyolcszog(-6,24,6.4,6.1,k);nyolcszog(22.6,24.2,6.2,6.7,k);nyolcszog(24.2,25.6,6.7,6.7,SOTET());nyolcszog(25.6,38,7.5,.12,VOROSC());henger((0,0,37.8),(0,0,40.4),.06,.03,VAS(),6);gomb(0,0,38.3,.35,ARANY(),1,10)
    for a in range(8):
        m=RZ(a*pi/4)@T_((0,-5.92,0))
        for z in(3,8.5,14):lap(tegla(0,z,.55,1.5),[],.06,ABL(),m@T_((0,.02 if z>5 else -.02,0)))
        for x in(-1.2,1.2):lap(iv(x,19.4,.95,1.9,6),[],.06,MELEG(),m@T_((0,.12,0)))
        lap([(-1.0,28.0),(0,29.6),(1.0,28.0)],[],1.4,SOTET(),m@T_((0,-.05,0)));lap(tegla(0,27.0,1.4,1.2),[],1.4,FEH(),m@T_((0,-.05,0)))
def jezsuita(): # fehér barokk homlokzat két hagymakupolás toronnyal
    f=FEH();ke=anyag("stukko",(.74,.70,.62),fe=.15,csorgas=.3);w,dd=25,42;doboz(0,3,-2,w,dd-4,19,f);tetoY(w,-15,dd/2+2,17,8,VOROSC(),.8,f);y=-dd/2
    doboz(0,y+3,-2,14,8,24,f);lap([(-7.2,21.8),(-6.2,23.6),(-3.6,24.6),(0,28.2),(3.6,24.6),(6.2,23.6),(7.2,21.8)],[],1.2,f,T_((0,y-1.1,0)));doboz(0,y+3,21.6,14.8,8.6,.45,ke);doboz(0,y+3,11.2,14.8,8.7,.5,ke)
    for x in(-6.4,-3.2,3.2,6.4):
        for z,h in((0,11.2),(11.7,9.9)):doboz(x,y-1.1,z,.9,.35,h,ke)
    lap(iv(0,0,2.8,5.2,9),[],.1,SOTET(),T_((0,y-1.1,0)));lap(iv(0,0,4.0,6.2,9),[iv(0,0,2.8,5.2,9)],.4,ke,T_((0,y-1.3,0)));lap(iv(0,13.2,2.4,5.6,9),[],.06,MELEG(),T_((0,y-1.05,0)));lap(iv(0,13,3.2,6.2,9),[iv(0,13.2,2.4,5.6,9)],.25,ke,T_((0,y-1.2,0)))
    for s in(-1,1):
        lap(iv(s*4.8,2.5,1.3,3.6,8),[],.06,ABL(),T_((0,y-1.05,0)));lap(iv(s*4.8,14,1.3,3.6,8),[],.06,ABL(),T_((0,y-1.05,0)));x,yy,b=s*10.2,y+4,6.6;doboz(x,yy,-2,b,b,31,f)
        for z in(11.2,21.6,29):doboz(x,yy,z,b+.8,b+.8,.5,ke)
        for a in range(4):
            m=T_((x,yy,0))@RZ(a*pi/2)@T_((0,-b/2,0));lap(iv(0,23.2,1.9,4.4,8),[],.06,ABL(),m@T_((0,-.05,0)));lap(iv(0,23,2.6,5.0,8),[iv(0,23.2,1.9,4.4,8)],.2,ke,m@T_((0,-.15,0)));lap(iv(0,14,1.2,3.4,8),[],.06,ABL(),m@T_((0,-.05,0)));lap(iv(0,3.5,1.2,3.4,8),[],.06,ABL(),m@T_((0,-.05,0)))
            [doboz(0,0,0,.6,.25,30,ke).data.transform(m@T_((q*(b/2-.3),-.08,-1))) for q in(-1,1)]
        nyolcszog(29.5,31.2,3.6,3.2,f,x,yy);forgas(x,yy,[(3.5,31.2),(4.0,32.4),(4.05,33.5),(3.5,34.9),(2.2,36.2),(1.35,37.0),(1.25,38.6),(1.7,39.2),(1.75,39.9),(1.2,40.8),(.45,41.7),(.16,44.5)],PATI(),24);gomb(x,yy,44.6,.4,ARANY(),1,10);henger((x,yy,44.8),(x,yy,47),.06,.05,VAS(),6);doboz(x,yy,46,.9,.08,.10,VAS())
        for i in range(5):lap(iv(-11+i*6,5,2.0,8,8),[],.06,ABL(),RZ(s*pi/2)@T_((0,-w/2-.05,0)))
# ---------- út menti nevezetességek ----------
def templom_l(): # Lauterbrunnen fehér temploma hegyes toronnyal
    f=FEH();doboz(0,3,-3,10,19,9.6,f);doboz(0,3,-3,10.2,19.2,3.8,SZ_KO());tetoY(10,-7.4,13.6,6.6,6.0,ZSI(),.9,f)
    for s in(-1,1):
        for y in(-3,2.2,7.4):lap(iv(0,1.9,1.15,3.4,8),[],.06,ABL(),RZ(s*pi/2)@T_((y*s,-5.05,0)));lap(iv(0,1.75,1.65,3.85,8),[iv(0,1.9,1.15,3.4,8)],.16,SZ_KO(),RZ(s*pi/2)@T_((y*s,-5.14,0)))
    w=5.4;X,Y=0,-8.6;doboz(X,Y,-3,w,w,19.6,f);lap(iv(0,0,1.7,3.0,8),[],.1,FA(),T_((0,Y-w/2-.06,0)));lap(iv(0,0,2.5,3.7,8),[iv(0,0,1.7,3.0,8)],.3,SZ_KO(),T_((0,Y-w/2-.22,0)))
    for q in range(28):
        for s in(-1,1):doboz(X+s*(w/2-.02),Y-w/2+.02,q*.58,.62 if q%2 else .42,.45,.5,SZ_KO(),fas=.03)
    for a in range(4):
        m=T_((X,Y,0))@RZ(a*pi/2)@T_((0,-w/2,0));oraelap(m,14.3,1.25);[lap(iv(x,9.4,.95,2.6,8),[],.06,ABL(),m@T_((0,-.05,0))) for x in(-1.0,1.0)];lap([(-w/2-.1,16.6),(0,21.2),(w/2+.1,16.6)],[],.35,f,m);lap(iv(0,17.2,.7,1.5,7),[],.06,ABL(),m@T_((0,-.06,0)))
    nyolcszog(16.6,36,3.1,.07,ZSI(),X,Y);henger((X,Y,35.7),(X,Y,38.2),.06,.04,VAS(),6);doboz(X,Y,37.2,1.0,.07,.08,ARANY());gomb(X,Y,36.2,.24,ARANY(),1,10)
def seeburg(): # tóparti kastély: lakótorony, favázas szárny, kerek saroktorony
    f=anyag("varfal_h",(.84,.78,.66),fe=.3,csorgas=.7);k=SZ_KO();fv=anyag("favaz_b",(.16,.085,.045),fa=5,fe=.3);t=VOROSC();doboz(0,0,-5,15,11,13,f);doboz(0,0,-5,15.3,11.3,6,k);k0=len(OB)
    doboz(0,0,8,15.4,11.4,3.0,FEH());[gerendazat(15.4,-5.72,8,3,9,fv,m4) for m4 in(None,RZ(pi))];[gerendazat(11.4,-7.72,8,3,7,fv,m4) for m4 in(RZ(pi/2),RZ(-pi/2))];konty(0,0,11,15.4,11.4,7.2,t,.8)
    for z,y in((1.6,-5.5),(4.9,-5.5),(8.9,-5.75)):
        for x in(-5.6,-2.8,0,2.8,5.6):ablakok(f,x,z,.95,1.45,PIROS(),y);ablakok(f,x,z,.95,1.45,PIROS(),y,RZ(pi))
    x,y=10,2;doboz(x,y,-5,7.4,7.4,25,f);[doboz(x,y,z,7.9,7.9,.35,k) for z in(9.5,19.6)];konty(x,y,20,7.4,7.4,11.5,t,.7);zaszlorud(x,y,31,4.6,1.8)
    for a in range(4):m=T_((x,y,0))@RZ(a*pi/2)@T_((0,-3.7,0));[ablakok(f,0,z,.9,1.5,PIROS(),0,m) for z in(3,7,12)];[lap(iv(q,16,.95,2.2,7),[],.06,ABL(),m@T_((0,-.05,0))) for q in(-1.8,0,1.8)]
    x,y=-7.6,-5.2;henger((x,y,-5),(x,y,11.5),2.7,2.5,f,20);forgas(x,y,[(3.2,11.4),(2.4,13.4),(1.1,17),(.05,20.5)],t,20);henger((x,y,20.2),(x,y,22),.04,.02,VAS(),6);[lap(iv(0,z,.7,1.4,7),[],.06,ABL(),T_((x,y,0))@RZ(a)@T_((0,-2.62,0))) for a in(-.9,0,.9) for z in(2.5,6.5,9.2)]
    P=[(-17,-12),(17,-12),(19,9),(8,15),(-15,12)]
    for i in range(5):
        a,b=Vector((*P[i],0)),Vector((*P[(i+1)%5],0));e=b-a;o=doboz(0,0,-6,e.length,.8,7.1,k,math.atan2(e.y,e.x));o.data.transform(T_((a+b)/2))
def gozos(): # lapátkerekes gőzhajó; a vízvonal z=0, orr -Y
    fh=anyag("hajofeher",(.88,.87,.82),fe=.1);fk=anyag("hajofek",(.03,.032,.036),folt=0);pd=anyag("fedelzet",(.40,.27,.15),fa=4);L=56;n=26;pr=lambda t:4.0*(1-abs(t)**3.2)**.75 if t<0 else 4.0*(1-t**4)**.8
    for z0,z1,e0,e1,m in((-1.2,.55,.82,.93,fk),(.55,2.1,.93,1.0,fh)):
        v=[];f=[]
        for i in range(n+1):t=-1+2*i/n;w=max(.06,pr(t));v+=[(-w*e0,t*L/2,z0),(-w*e1,t*L/2*1.01,z1),(w*e1,t*L/2*1.01,z1),(w*e0,t*L/2,z0)]
        for i in range(n):a=i*4;f+=[(a,a+4,a+5,a+1),(a+2,a+6,a+7,a+3)]
        halo(v,f,m,True)
    v=[];[v.extend([(-max(.06,pr(-1+2*i/n)),(-1+2*i/n)*L/2*1.01,2.08),(max(.06,pr(-1+2*i/n)),(-1+2*i/n)*L/2*1.01,2.08)]) for i in range(n+1)];halo(v,[(i*2,i*2+1,i*2+3,i*2+2) for i in range(n)],pd);henger((0,0,2.0),(0,0,2.1),.1,.1,ARANY(),6)
    doboz(0,2,2.1,6.6,36,2.5,fh);doboz(0,2,4.6,8.0,42,.18,pd);doboz(0,3,4.78,5.6,22,2.3,fh);doboz(0,2,7.08,7.4,34,.14,fh);doboz(0,-6,7.2,3.4,3.2,2.2,anyag("mahagonih",(.26,.09,.035),fa=6));doboz(0,-6,9.4,4,3.8,.12,fh)
    for s in(-1,1):
        for i in range(20):doboz(s*3.33,-15+i*1.8,2.95,.05,1.25,1.05,MELEG() if i%3 else ABL())
        for i in range(12):doboz(s*2.83,-7+i*1.8,5.6,.05,1.25,1.0,MELEG() if i%3 else ABL())
        for i in range(24):doboz(s*3.95,-18.6+i*1.8,4.78,.05,.05,1.0,fh);doboz(s*3.55,-14.5+i*1.45,4.78,.07,.07,2.3,fh)
        doboz(s*3.95,2,5.76,.07,42,.06,fh);doboz(s*3.95,2,5.3,.03,42,.04,fh);q=lambda r:[(r*math.cos(a*pi/14),2.1+r*math.sin(a*pi/14)) for a in range(15)];m=RZ(s*pi/2)@T_((s*2,-5.5,0));lap(q(3.4),[],1.7,fh,m);lap(q(3.0),[q(2.6)],.12,ARANY(),m@T_((0,-.10,0)));[lap([(1.0*math.cos(a),2.1+1.0*math.sin(a)),(2.5*math.cos(a-.05),2.1+2.5*math.sin(a-.05)),(2.5*math.cos(a+.05),2.1+2.5*math.sin(a+.05))],[],.1,ARANY(),m@T_((0,-.08,0))) for a in[pi*(j+.5)/9 for j in range(9)]]
    henger((0,3.2,7.1),(0,4.2,13.6),.85,.78,anyag("kemeny_s",(.80,.52,.06),folt=0),18);henger((0,4.2,13.6),(0,4.4,14.8),.80,.80,fk,18);henger((0,-20,2),(0,-20.4,11.5),.10,.05,fh,6);henger((0,22,2),(0,23.6,6.4),.06,.04,fh,6);kereszt(0,0,5.4,2.1,T_((0,23.4,0))@RZ(pi/2),.04);kereszt(0,0,5.4,2.1,T_((-.0,23.4,0))@RZ(-pi/2),.04)
def kapu_s():kapu("START")
def kapu(felirat="ZIEL"): # rajt-cél: gránitpillérek, sötét fa rácstartó, svájci címer
    k=SZ_KO();s_=SOTET();b_=BARNA();led=anyag("led_felirat",(1.,.70,.32),kulon="led_felirat",er=3.0,folt=0);ar=anyag("aranyf",(.95,.66,.24),kulon="aranyf",ro=.28,me=1.,folt=0,er=.3);pr=anyag("bordof",(.40,.010,.014),kulon="bordof",ro=.4,folt=0,er=.5);fk=anyag("feketef",(.014,.014,.015),kulon="feketef",ro=.5,folt=0);fh=anyag("feherf",(.95,.94,.90),kulon="feherf",ro=.5,folt=0,er=.7);W=9.7;L=2*W-2.4
    for s in(-1,1):
        x=s*W;doboz(x,0,-1.5,3.0,3.0,2.5,k,fas=.10);doboz(x,0,1.0,2.4,2.4,9.6,k);doboz(x,0,10.6,3.1,3.1,.4,k,fas=.07);konty(x,0,11.0,2.7,2.7,1.9,PATI(),.35);gomb(x,0,13.1,.22,ar,1,10)
        for q in range(26):a=1 if q%2 else -1;doboz(x+a*.92,(-.92 if q%4<2 else .92),1.05+q*.366,.66,.68,.35,anyag("granit",(.62,.62,.63),fe=.35,fs=3),fas=.04)
        for y in(-1,1):M=T_((x,y*1.24,0))@(Matrix() if y<0 else RZ(pi));lap(tegla(0,3.6,1.5,4.0),[],.08,pr,M);kereszt(0,-.08,6.5,1.05,M,.05);irat("LU" if s<0 else "GW",.62,0,4.2,fh,M,-.12,.04);lampas(x+0*y,-1.35 if y<0 else -1.35,2.7)
        for y in(-.85,.85):p,q=Vector((x-s*1.1,y,5.2)),Vector((x-s*3.6,y,7.5));e=q-p;o=doboz(0,0,-.17,e.length,.30,.34,s_);o.data.transform(T_((p+q)/2)@Matrix.Rotation(-math.atan2(e.z,e.x),4,"Y"))
        for y in(-1,1):lap(tegla(0,-.36,2.7,.72),[],.16,fk,T_((s*5.3,y*.98-.08,6.95)));irat(felirat,.52,0,-.18,led,T_((s*5.3,y*.98,6.95))@(Matrix() if y<0 else RZ(pi)),-.10,.03)
    for y in(-.85,.85):
        for z in(7.6,9.75):doboz(0,y,z,L+.2,.32,.40,s_)
        for i in range(9):doboz(-L/2+i*L/8,y,7.9,.26,.26,1.9,b_)
        for i in range(8):p,q=Vector((-L/2+i*L/8,y,7.96 if i<4 else 9.8)),Vector((-L/2+(i+1)*L/8,y,9.8 if i<4 else 7.96));e=q-p;o=doboz(0,0,-.1,e.length,.14,.2,b_);o.data.transform(T_((p+q)/2)@Matrix.Rotation(-math.atan2(e.z,e.x),4,"Y"))
    n0=len(OB);tetoY(3.4,-L/2-.1,L/2+.1,10.3,1.2,ZSI(),.35);[o.data.transform(RZ(pi/2)) for o in OB[n0:]]
    for i in range(24):doboz(-8.3+i*.72,0,7.5,.66,1.9,.09,b_)
    rf=anyag("led_reflektor",(1.,.86,.62),kulon="led_reflektor",er=3.4,folt=0)
    for x in(-7.6,-4.3,4.3,7.6):
        for y in(-1,1):doboz(x,y*1.12,9.95,.62,.34,.42,fk,fas=.04);doboz(x,y*1.31,10.0,.50,.05,.32,rf)
    doboz(0,-.75,7.18,4.7,.16,.14,s_)
    for i in range(5):
        x=-1.72+i*.86;doboz(x,-.35,5.74,.70,.34,1.44,fk,fas=.04);doboz(x,-.35,7.1,.06,.06,.5,VAS())
        for z in(6.77,6.15):iv0=[math.radians(-8+196*j/12) for j in range(13)];lap([(.275*math.cos(a),.275*math.sin(a)) for a in iv0]+[(.252*math.cos(a),.252*math.sin(a)) for a in iv0[::-1]],[],.26,fk,T_((x,-.78,z)));henger((x,-.50,z),(x,-.535,z),.262,.262,fk,16)
    for S in(1,-1): # névtábla és pajzs
        M=T_((0,-S*1.25,8.75))@(Matrix() if S>0 else RZ(pi));lap(tegla(0,-1.05,12.2,2.1),[],.24,ar,M,.03);lap(tegla(0,-.97,12.0,1.94),[],.08,fk,M@T_((0,-.06,0)));irat("GRAND PRIX HELVETIA",.98,0,-.06,fh,M,-.09,.06,koz=1.03);irat("GRINDELWALD  -  LUZERN",.50,0,-.76,ar,M,-.09,.05,koz=1.1)
        p=lambda e:[(x*e,z*e) for x,z in((-1.05,1.15),(1.05,1.15),(1.05,-.1),(.8,-.75),(0,-1.35),(-.8,-.75),(-1.05,-.1))];N=M@T_((0,-1.15,2.55));lap(p(1.12),[],.26,ar,N);lap(p(1),[],.08,pr,N@T_((0,-.07,0)));a,b=.62,.19;lap([(-a,-b),(-a,b),(-b,b),(-b,a),(b,a),(b,b),(a,b),(a,-b),(b,-b),(b,-a),(-b,-a),(-b,-b)],[],.08,fh,N@T_((0,-.13,.08)))
# ---------- hegyi vasút: piros, krémcsíkos motorvonat (saját festés, felirat nélkül) ----------
VP=lambda:anyag("vonatpiros",(.56,.020,.022),folt=0,fe=.12);VK=lambda:anyag("vonatkrem",(.84,.80,.68),folt=0,fe=.08);VS=lambda:anyag("vonatszurke",(.30,.31,.32),fe=.3);VT=lambda:anyag("vonatteto",(.52,.53,.54),fe=.35,csorgas=.3);VU=lambda:anyag("vonatuveg",(.018,.026,.034),folt=0)
def kocsi(orr):
    w,dd=2.65,17.;y0,y1=-dd/2+(1.3 if orr else 0),dd/2;c,L=(y0+y1)/2,y1-y0
    pr=[(-w/2,.72),(w/2,.72),(w/2+.03,1.5),(w/2,2.95),(w/2-.22,3.42),(w/2-.75,3.66),(-w/2+.75,3.66),(-w/2+.22,3.42),(-w/2,2.95),(-w/2-.03,1.5)];n=len(pr)
    v=[(x,y,z) for y in(y0,y1) for x,z in pr];halo(v,[(1,n+1,n+2,2),(2,n+2,n+3,3),(8,n+8,n+9,9),(9,n+9,n,0)],VP(),False);halo(v,[(3,n+3,n+4,4),(4,n+4,n+5,5),(5,n+5,n+6,6),(6,n+6,n+7,7),(7,n+7,n+8,8)],VT(),False);halo(v,[tuple(range(n,2*n))[::-1],(0,n,n+1,1)],VS(),False)
    if orr: # döntött homlokfal
        o=[(x*.86,-dd/2+(.0 if z<1.6 else (z-1.6)*.62),z if z<3.4 else 3.38) for x,z in pr];halo(v[:n]+o,[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],VP(),False);halo(o,[tuple(range(n))],VP(),False)
        m=T_((0,-dd/2+.40,2.30))@Matrix.Rotation(-.555,4,"X");lap(tegla(0,-.62,1.98,1.22),[],.05,VU(),m);doboz(0,-dd/2-.02,1.18,2.3,.06,.20,VK());kereszt(0,-dd/2-.05,1.02+.0,.34)
        for x in(-.86,.86):henger((x,-dd/2-.07,.98),(x,-dd/2+.02,.98),.12,.12,FH(),12)
        doboz(0,-dd/2+.25,.30,2.2,.5,.45,VS())
    else:halo(v[:n],[tuple(range(n))],VS(),False);doboz(0,y0-.35,.9,1.5,.7,2.4,VS())
    doboz(0,y1+.35,.9,1.5,.7,2.4,VS())
    for sg in(-1,1):
        x=sg*(w/2+.035);doboz(x,c,1.36,.05,L-.1,.16,VK());doboz(x,c,2.90,.05,L-.1,.09,VK());N=8
        for i in range(N):
            yy=y0+.9+(L-1.8)*(i+.5)/N
            if i in(2,5):doboz(x,yy,.82,.05,1.36,2.0,VK());doboz(x+sg*.02,yy,1.62,.05,1.02,1.05,VU())
            else:doboz(x+sg*.01,yy,1.68,.05,(L-1.8)/N-.18,1.08,VU())
    for yy in(-5.4,5.4): # forgóvázak
        doboz(0,yy,.28,2.1,3.0,.42,VS())
        for d_ in(-.95,.95):
            for sg in(-1,1):henger((sg*.62,yy+d_,.42),(sg*.78,yy+d_,.42),.42,.42,VAS(),14)
    doboz(0,0,.42,2.2,5.5,.35,VS())
    for yy in(-3.6,0,3.8):doboz(0,yy,3.62,1.5,2.0,.24,VT())
    if orr: # áramszedő
        for sg in(-1,1):henger((sg*.5,2.0,3.8),(sg*.4,3.1,4.5),.03,.03,VS(),5);henger((sg*.4,3.1,4.5),(sg*.5,2.3,5.15),.025,.025,VS(),5)
        henger((-.8,2.3,5.17),(.8,2.3,5.17),.035,.035,VS(),6)
def vonat_m():kocsi(1)
def vonat_k():kocsi(0)
def kurtos(): # havasi kürtös: berni viseletes zenész ülő kürttel; a kürt előre, -Y felé fut
    fk=lambda:anyag("kurtfa",(.62,.42,.20),fa=9,fe=.2);p=[(0,-.22,1.48),(0,-.9,1.05),(0,-1.8,.58),(0,-2.7,.22),(0,-3.1,.15),(0,-3.38,.30),(0,-3.52,.58)];r=[.018,.026,.036,.050,.062,.090,.155]
    for i in range(6):henger(p[i],p[i+1],r[i],r[i+1],fk(),10)
    doboz(0,-3.0,0,.30,.16,.12,fk());nd=lambda:anyag("nadrag",(.020,.022,.030),folt=0);ing=lambda:anyag("ing",(.86,.85,.82),folt=0);me=lambda:anyag("melleny",(.34,.018,.022),folt=0);bo=lambda:anyag("bor",(.62,.37,.25),folt=0)
    for x in(-.10,.10):henger((x,0,.05),(x*.9,0,.86),.075,.10,nd(),10);doboz(x,-.07,0,.10,.27,.09,nd())
    forgas(0,0,[(.155,.84),(.185,1.02),(.20,1.28),(.175,1.42),(.07,1.49)],me(),14);henger((0,0,1.44),(0,-.01,1.56),.055,.055,bo(),10);gomb(0,-.015,1.66,.108,bo(),1.18,14);forgas(0,0,[(.19,1.735),(.185,1.75),(.115,1.755),(.108,1.83),(.06,1.86),(.0,1.862)],nd(),16)
    for sg in(-1,1):henger((sg*.20,0,1.38),(sg*.25,-.12,1.12),.055,.05,ing(),8);henger((sg*.25,-.12,1.12),(sg*.05,-.38,1.36),.048,.036,ing(),8);gomb(sg*.05,-.40,1.37,.045,bo(),1,8)
def allomas(): # libegőállomás Grindelwaldban
    q=d.irat;d.irat=lambda tx,*a,**k:q("EIGERBAHN",*a,**k);d.allomas();d.irat=q
TAV=dict(villa_bern=(15,16,9.35,5.2,2.7),villa_chalet_a=(14,12,9.35,3.3,2.2),villa_chalet_b=(10.5,10,6.35,2.7,2.0),villa_chalet_c=(19,14,12.35,4.4,2.4),villa_belle=(32,17,17.5,4.9,.5,8.5),villa_ovaros_a=(9,12,15.65,4.4,.75),villa_ovaros_b=(8,12,15.65,4.8,.4),villa_ovaros_c=(10.5,12,12.6,4.6,.75))
ERK=dict(villa_bern=((1,.97),(2,.80)),villa_chalet_a=((1,.97),(2,.84)),villa_chalet_b=((1,.97),),villa_chalet_c=((1,.97),(2,.97),(3,.70)))
def tavtest(n): # a távoli változaton is kiállnak az erkélyek és vastag az eresz
    o=d.nagyol(TAV[n])(n)
    if n not in ERK:return o
    w,dd,h,m,tul=TAV[n][:5];me=o.data;v=[tuple(q.co) for q in me.vertices];k=[tuple(p.vertices) for p in me.polygons]
    def dob(x0,x1,y0,y1,z0,z1):i=len(v);v.extend([(x,y,z) for z in(z0,z1) for x,y in((x0,y0),(x1,y0),(x1,y1),(x0,y1))]);k.extend([tuple(i+a for a in q) for q in((0,1,5,4),(1,2,6,5),(3,0,4,7),(4,5,6,7),(3,2,1,0))])
    for j,e in ERK[n]:dob(-e*w/2,e*w/2,-dd/2-1.5,-dd/2,j*SOR-.2,j*SOR+1.12)
    if n=="villa_bern":a=w/2+2.3;l=m/(w/2);z0=h-l*2.3;Y=-dd/2-2.75;i=len(v);v.extend([(-a,Y,z0),(0,Y,h+m-.1),(a,Y,z0)]+[(math.cos(pi*j/8)*a*.8,Y,z0+math.sin(pi*j/8)*(m+l*2.3)*.55) for j in range(9)]);k.extend([(i+2,i+1,i+3)]+[(i+3+j,i+1,i+4+j) for j in range(8)]+[(i+11,i+1,i)])
    q=bpy.data.meshes.new(n);q.from_pydata(v,[],k);q.update();o.data=q;return o
g.tavtest=tavtest
g.KETREC.update(villa_belle=2.4,villa_bern=1.4,villa_ovaros_b=2.2,villa_chalet_a=1.0,villa_chalet_b=1.0,villa_chalet_c=1.0)
MERET=dict(villa_bern=1536,vonat_m=1024,vonat_k=1024,kurtos=512,allomas=1024,villa_chalet_a=1536,villa_chalet_b=1536,villa_chalet_c=2048,villa_belle=2048,villa_ovaros_a=1536,villa_ovaros_b=1536,villa_ovaros_c=1536,mtorony=1024,zyt=1536,mfal=1024,kkl=1536,kapell=1536,wasserturm=1536,jezsuita=2048,templom_l=1536,seeburg=2048,gozos=1536,kapu=2048,kapu_s=2048)
g.MERET.update(MERET)
if __name__=="__main__":
    ki=sys.argv[1]
    alap=g.tavoli
    def tavoli(nev,forras,ki,S=512): # a kivilágított kirakat külön test: a távoli változat sütéséhez másolatban hozzáfűzzük
        l=[forras]+[o for o in bpy.context.scene.objects if o.type=="MESH" and o.data.materials and o.data.materials[0].name.startswith("led_meleg")];u=[]
        for o in l:q=o.copy();q.data=o.data.copy();bpy.context.scene.collection.objects.link(q);o.hide_render=True;u.append(q)
        for m in u[1:]:
            b=next(q for q in m.data.materials[0].node_tree.nodes if q.type=="BSDF_PRINCIPLED");b.inputs["Emission Color"].default_value=(1.,.60,.24,1);b.inputs["Emission Strength"].default_value=.75
        bpy.ops.object.select_all(action="DESELECT")
        for q in u:q.select_set(True)
        bpy.context.view_layer.objects.active=u[0]
        if len(u)>1:bpy.ops.object.join()
        alap(nev,u[0],ki,S);bpy.data.objects.remove(u[0])
        for o in l:o.hide_render=False
    g.tavoli=tavoli
    for n in sys.argv[2:] or list(MERET):
        if os.environ.get("GYORS"):g.MERET[n]=MERET[n]//2
        t=tempfile.mkdtemp();tiszta();bpy.context.scene.cycles.samples=6 if os.environ.get("GYORS") else 20;globals()[n]();kesz(n,t)
        for f in os.listdir(t):shutil.move(os.path.join(t,f),os.path.join(ki,f.replace("g_villa_","h_").replace("g_","h_")))
