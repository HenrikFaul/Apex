"""Grande Prêmio do Rio — nevezetes épületek, karneváli kocsik, kellékek. Használat: python rio_modellek.py <kimenet> [név ...]
A garda/helvetia/nippon_modellek.py eszközeire épül; a kész fájl r_<név>.glb és r_<név>_lod1.glb. Méter; az előlap -Y (a játékban +Z)."""
import sys, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import nippon_modellek as nm, bmesh
from nippon_modellek import *
R=random.Random(67)
MESZ=lambda:anyag("meszelt_r",(.90,.88,.81),fe=.16,csorgas=.55);ZSK=lambda:anyag("zsirko",(.70,.72,.66),fe=.14,fs=.3,csorgas=.25);FHB=lambda:anyag("feherbeton",(.90,.90,.88),fe=.08,csorgas=.18)
ZOLDF=lambda:anyag("zoldf",(.0,.17,.055),kulon="zoldf",ro=.35,folt=0,er=.25);KEKF=lambda:anyag("kekf",(.012,.045,.24),kulon="kekf",ro=.3,folt=0,er=.5);FEHF=lambda:anyag("feherf",(.95,.95,.92),kulon="feherf",ro=.45,folt=0,er=.55);SARGF=lambda:anyag("sargf",(1.,.62,.02),kulon="sargf",ro=.4,folt=0,er=.45);FKF=lambda:anyag("feketef",(.012,.013,.015),kulon="feketef",ro=.4,folt=0)
LED=lambda n,c,e=2.8:anyag("led_"+n,c,kulon="led_"+n,er=e,folt=0)
def kifele(o):
    b=bmesh.new();b.from_mesh(o.data);bmesh.ops.recalc_face_normals(b,faces=b.faces[:]);b.to_mesh(o.data);b.free();return o
def loft(G,mat,zar=True,sima=True,tile=None):return kifele(nm.loft(G,mat,zar,sima,tile)) if zar else nm.loft(G,mat,zar,sima,tile)
def olvaszt(k,vox,mat,sim=3,ar=.35):
    """a k-tól létrehozott testek összeolvasztása egyetlen szoborrá"""
    l=OB[k:];del OB[k:];bpy.ops.object.select_all(action="DESELECT")
    for o in l:o.select_set(True)
    o=l[0];bpy.context.view_layer.objects.active=o
    if len(l)>1:bpy.ops.object.join()
    for t,a in(("REMESH",dict(mode="VOXEL",voxel_size=vox)),("SMOOTH",dict(factor=.6,iterations=sim)),("DECIMATE",dict(ratio=ar))):
        m=o.modifiers.new(t,t)
        for q,w in a.items():setattr(m,q,w)
        bpy.ops.object.modifier_apply(modifier=m.name)
    me=o.data.copy();bpy.data.objects.remove(o);me.materials.clear()
    for p in me.polygons:p.use_smooth=True
    return uj("o",me,mat)
def ell(c,r,mat,m=None):
    o=gomb(0,0,0,1,mat,1,18);o.data.transform((T_(c)@(m or Matrix()))@SC(*r));return o
def krisztus():
    """a hegytetői szobor: 30 m + 8 m talapzat"""
    k=len(OB);z=ZSK();N=44
    def kont(zz,a,b,red,fi=0.,y0=0.):return[(a*math.cos(2*pi*i/N)*(1+red*math.cos(11*2*pi*i/N+zz*.35)+red*.6*math.cos(6*2*pi*i/N+zz*.2+1)),y0+b*math.sin(2*pi*i/N)*(1+red*math.cos(11*2*pi*i/N+zz*.35)+red*.6*math.cos(6*2*pi*i/N+1)),zz) for i in range(N)]
    loft([kont(*q) for q in((8,3.05,2.75,.055),(9,2.95,2.6,.06),(13,2.65,2.25,.06),(18,2.55,2.05,.055),(22,2.6,1.95,.045),(25.5,2.75,1.95,.04),(28.5,3.0,1.95,.03),(30.6,3.1,1.8,.02),(31.8,2.4,1.5,.01),(32.4,1.2,1.1,0))],z)
    for s in(-1,1):
        G=[]
        for x,zc,hh,b in((1.2,29.8,2.0,1.75),(3.,30.0,1.75,1.6),(5.5,29.9,1.6,1.35),(8.2,29.65,1.62,1.15),(10.6,29.35,1.75,1.0),(11.5,29.2,1.85,.92),(11.7,29.35,1.2,.65)):G.append([(s*x,b*math.sin(2*pi*i/24)*(1+.05*math.cos(5*2*pi*i/24)),zc-(hh-1.25)+hh*math.cos(2*pi*i/24)*(1. if math.cos(2*pi*i/24)>0 else 1.25)) for i in range(24)])
        loft(G,z)
        for j in range(9):x=3.2+j*.95;tag((s*x,-1.35+.05*j,30.6),(s*(x+.35),-1.0+.03*j,27.6-.1*(j%3)),[(0,.10),(.5,.17),(1,.06)],z,6)
        loft([gy((s*x,-.05,29.75+dz),ru,rv,12,(0,1,0),(0,0,1)) for x,dz,ru,rv in((11.4,0,.62,.55),(12.4,.05,.70,.36),(13.2,.06,.66,.28),(13.95,.05,.42,.18),(14.3,.05,.12,.08))],z);tag((s*12.2,-.5,29.9),(s*13.1,-1.0,30.2),[(0,.22),(1,.13)],z,8)
    for j in range(7):tag((-1.9+j*.5,-1.9,30.6-.2*j),(1.7-j*.12,-2.1,23.0-1.6*j),[(0,.10),(.5,.20),(1,.10)],z,6) # átvetett palást redői
    tag((0,0,31.8),(0,-.12,33.4),[(0,1.05),(1,.95)],z,14);ell((0,-.28,34.9),(1.22,1.42,1.72),z);ell((0,.32,35.0),(1.5,1.35,1.75),z)
    for s in(-1,1):tag((s*.98,.05,35.6),(s*1.35,.0,32.0),[(0,.42),(.5,.62),(1,.42)],z,10);ell((s*.52,-1.42,35.1),(.32,.16,.13),z);ell((s*.52,-1.40,35.45),(.42,.18,.09),z)
    tag((0,-1.52,35.4),(0,-1.86,34.55),[(0,.14),(1,.24)],z,8);ell((0,-1.52,33.95),(.42,.16,.09),z);tag((0,-1.10,34.1),(0,-1.45,32.75),[(0,.72),(.6,.62),(1,.22)],z,12)
    olvaszt(k,.16,z,3,.30)
    p=anyag("talapzat",(.40,.40,.37),fe=.3,csorgas=.5);doboz(0,0,1.2,6.6,6.6,6.9,p,fas=.12);doboz(0,0,7.6,7.4,7.2,.55,p,fas=.1);doboz(0,0,0,9.4,9.4,1.3,p,fas=.1);doboz(0,0,-9,26,20,9.1,GRMO());lap(iv(0,1.3,2.0,3.6,8),[],.12,FEK(),T_((0,-3.38,0)));korl(25,19,.1,p,1.0)
def ivsor(xs,w,h,z0,wf):return[iv(x,z0,w,h,12) for x in xs]
def fal_arcos(L,also,felso,z1=9.2,z2=17.4,vast=3.6):
    m=MESZ();lap([(-L/2,-5.4),(-L/2,z2),(L/2,z2),(L/2,-5.4)],also+felso,vast,m,T_((0,-vast/2,0)),res=8);r=anyag("arcos_rom",(.70,.66,.57),fe=.35,csorgas=.9)
    for z,h,t in((z1,.42,.34),(z2,.55,.45),(z2-.75,.22,.22)):doboz(0,0,z,L,vast+2*t,h,m,fas=.05)
    for y in(-1,1):doboz(0,y*(vast/2-.12),z2+.5,L,.30,.85,m)
    for y in(-.55,.55):doboz(0,y,z2+.52,L,.09,.12,VAS())
    doboz(0,0,z2+.42,L,2.6,.12,r)
def arcos():
    """a lapai vízvezeték két ívpárja, 12,8 m"""
    X=(-3.2,3.2);fal_arcos(12.8,[iv(x,-5.01,4.6,13.2,12) for x in X],[iv(x,10.2,4.7,5.9,12) for x in X])
    for x in(-6.4,0,6.4):
        for y in(-1.95,1.95):doboz(x,y,-5,.95 if x==0 else .48,.32,14.2,MESZ()).data.transform(T_((.24 if x<0 else -.24 if x>0 else 0,0,0)))
def arcos_k():
    """az út fölötti széles nyílás, fölötte négy ív; 25,6 m"""
    n=20;W=20.4;H=8.4;big=[(-W/2,-5.01),(-W/2,3.6)]+[(-W/2*math.cos(pi*i/n),3.6+(H-3.6)*math.sin(pi*i/n)) for i in range(1,n)]+[(W/2,3.6),(W/2,-5.01)];X=(-9.6,-3.2,3.2,9.6);fal_arcos(25.6,[big],[iv(x,10.2,4.7,5.9,12) for x in X])
    kk=[(-(W/2+.0)*math.cos(pi*i/n),3.6+(H-3.6)*math.sin(pi*i/n)) for i in range(n+1)];kk2=[(-(W/2+.75)*math.cos(pi*i/n),3.6+(H+.72-3.6)*math.sin(pi*i/n)) for i in range(n+1)]
    for y in(-2.02,1.8):lap(kk+kk2[::-1],[],.22,anyag("arcos_ko",(.80,.76,.66),fe=.25,csorgas=.4),T_((0,y,0)))
def bonde():
    """sárga hegyi villamos; hossz X, a sínkorona z=0"""
    s=anyag("bondesarga",(.95,.60,.03),fe=.14);k=anyag("bondekek",(.03,.08,.26),fe=.1);f=anyag("lakkfa",(.34,.15,.06),fa=5.);v=VAS();L=8.6;doboz(0,0,.55,L,2.1,.28,k,fas=.04);doboz(0,0,.83,L-.2,2.05,.10,f)
    for x in(-L/2+.10,L/2-.10):
        e=1 if x>0 else -1;doboz(x,0,.83,.14,2.1,1.05,s,fas=.04);doboz(x,0,2.45,.12,2.1,.40,s,fas=.03);[doboz(x,y,1.85,.12,.12,.65,s) for y in(-1,0,1)];lap(tegla(0,1.88,1.9,.56),[],.03,UV(),T_((x-e*.02,0,0))@RZ(pi/2));gomb(x+e*.12,0,1.45,.17,LED("lampa_b",(1.,.80,.45)),1,10);doboz(x+e*.09,0,1.02,.05,1.5,.10,k)
        lap(tegla(0,2.50,.95,.30),[],.04,FEHF(),T_((x+e*(.06 if e>0 else .10),0,0))@RZ(pi/2))
    for i in range(8):
        x=-L/2+.75+i*(L-1.5)/7
        for y in(-1,1):doboz(x,y*.99,.9,.09,.09,2.0,s)
        if i<7:x+=.5;doboz(x,0,1.12,.42,1.85,.08,f);doboz(x-.2,0,1.2,.06,1.85,.55,f)
    for y in(-1,1):doboz(0,y*1.22,.42,L-1.,.32,.07,v);doboz(0,y*1.0,2.62,L,.07,.26,s);doboz(0,y*1.04,2.70,L-.6,.03,.10,k)
    G=[]
    for x,q in((-L/2-.35,.82),(-L/2+.2,1.),(L/2-.2,1.),(L/2+.35,.82)):G.append([(x,1.28*q*math.cos(pi*i/10),2.86+.34*q*math.sin(pi*i/10)) for i in range(11)]+[(x,-1.2*q,2.80),(x,1.2*q,2.80)])
    loft(G,anyag("bondeteto",(.80,.78,.70),fe=.2),True,False);henger((0,0,3.2),(-1.2,0,4.3),.04,.03,v,6);[henger((x,y,.36),(x,y+.10*(1 if y>0 else -1),.36),.36,.36,v,14) for x in(-1.4,1.4) for y in(-.62,.62)];doboz(0,0,.2,4.2,1.3,.38,v)
def museu():
    """fehér, lebegő tetejű jövőmúzeum a mólón; a hosszanti tengely Y, a konzolos orr -Y; 230 m"""
    f=FHB();n=46;L=230.;P=lambda t:(-L/2+L*t)
    def ptm(t):q=2*t-1;return 11.5+9.5*abs(q)**2.1+(2.5 if q<0 else 0)*abs(q)**2
    w=lambda t:17.5*math.sin(pi*(.14+.72*t))**.7*(1 if t>.02 else .8);G=[]
    for i in range(n+1):t=i/n;z=ptm(t);W=w(t)*(1.-.55*max(0,1-t/.10)**2-.5*max(0,(t-.9)/.1)**2);G.append([(-W,P(t),z-1.2),(-W*.55,P(t),z+1.1),(-1.2,P(t),z+3.6),(1.2,P(t),z+3.6),(W*.55,P(t),z+1.1),(W,P(t),z-1.2),(W*.5,P(t),z-2.9),(-W*.5,P(t),z-2.9)])
    loft(G,f,True,False)
    for i in range(3,n*1-2): # egymás mögött álló, felnyíló fehér bordák
        t=(i+.5)/n;z=ptm(t);W=w(t);q=.35+.65*math.sin(pi*t)
        for s in(-1,1):a=(s*W*.30,P(t)-1.2,z+2.3);b=(s*(W+5.5*q),P(t)-1.6,z+.6+4.2*q);c=(s*(W+5.0*q),P(t)+1.7,z+.2+4.2*q);d=(s*W*.30,P(t)+1.4,z+2.1);kifele(halo([a,b,c,d]+[(p[0],p[1],p[2]-.35) for p in(a,b,c,d)],[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],f))
    fe=anyag("uveg",(.05,.10,.14),kulon="uveg",ro=.06,me=.4,folt=0);G=[]
    for i in range(13):t=.27+.52*i/12;z=ptm(t)-2.5;W=w(t)*.80;G.append([(-W,P(t),1.5),(-W*.86,P(t),z),(W*.86,P(t),z),(W,P(t),1.5)])
    loft(G,fe,True,False)
    for i in range(27): # ferde bordás oldalfal
        t=.27+.52*i/26;z=ptm(t)-2.2;W=w(t)*.82
        for s in(-1,1):x0,x1=s*W,s*W*.88;p,q=V3(x0,P(t)-1.2,1.2),V3(x1,P(t)+1.2,z);d=q-p;o=doboz(0,0,-.0,.45,.34,d.length,f);o.data.transform(T_(p)@d.to_track_quat("Z","Y").to_matrix().to_4x4())
    for y in(P(.27),P(.79)):lap(tegla(0,2.2,20,7),[],.2,LED("museu",(1.,.80,.52),1.3),T_((0,y+(-.35 if y<0 else .2),0)))
    doboz(0,0,-3.6,54,L+30,4.4,anyag("mololap",(.74,.73,.70),fe=.2),fas=.2);doboz(0,8,.8,37,L*.62,.9,f);viz=anyag("medence",(.03,.13,.17),kulon="uveg",ro=.05,folt=0)
    for s in(-1,1):doboz(s*22.5,0,.72,6.5,L*.92,.16,UV())
def rozetta():
    if "jaguar_b" in g.MATS:return g.MATS["jaguar_b"]
    m=anyag("jaguar_b",(1.,.56,.07),fs=.8,fe=.3,**{"fény":.10});t=m.node_tree;N,L=t.nodes,t.links;b=N["Principled BSDF"];pr=b.inputs["Base Color"].links[0].from_socket;c=N.new("ShaderNodeTexCoord");v=N.new("ShaderNodeTexVoronoi");v.inputs["Scale"].default_value=1.25;z=N.new("ShaderNodeTexNoise");z.inputs["Scale"].default_value=1.7;ad=N.new("ShaderNodeVectorMath");ad.operation="MULTIPLY_ADD";ad.inputs[1].default_value=(.35,)*3;L.new(z.outputs["Color"],ad.inputs[0]);L.new(c.outputs["Object"],ad.inputs[2]);L.new(ad.outputs[0],v.inputs["Vector"]);L.new(c.outputs["Object"],z.inputs["Vector"])
    r=N.new("ShaderNodeValToRGB");e=r.color_ramp.elements;e[0].position=.0;e[0].color=(.10,.03,.01,1);e[1].position=.60;e[1].color=(1.1,1.05,.95,1)
    for p,k in((.09,(.10,.03,.01,1)),(.12,(.95,.70,.55,1)),(.25,(.85,.58,.42,1)),(.29,(.06,.02,.01,1)),(.43,(.06,.02,.01,1)),(.47,(1.1,1.05,.95,1))):q=e.new(p);q.color=k
    L.new(v.outputs["Distance"],r.inputs[0]);x=N.new("ShaderNodeMix");x.data_type="RGBA";x.blend_type="MULTIPLY";x.inputs[0].default_value=1;L.new(pr,x.inputs[6]);L.new(r.outputs[0],x.inputs[7]);L.new(x.outputs[2],b.inputs["Base Color"]);return m
def toll(o,ir,L,w,mat,haj=.35,nor=(0,-1,0),szem=None,n=9):
    """hosszú, ívelt dísztoll"""
    o,ir,nn=Vector(o),Vector(ir).normalized(),Vector(nor);s=ir.cross(nn).normalized();nn=s.cross(ir);v=[];f=[]
    for i in range(n+1):
        t=i/n;p=o+ir*L*t+nn*(haj*L*t*t);b=w*math.sin(pi*min(1,.06+t*.93))**.7*(.55+.75*t);v+=[p-s*b-nn*b*.25,p,p+s*b-nn*b*.25]
    for i in range(n):a=3*i;f+=[(a,a+1,a+4,a+3),(a+1,a+2,a+5,a+4)]
    halo(v,f,mat,True)
    if szem:p=o+ir*L*.86+nn*(haj*L*.74+.06);ell(p,(w*.62,.07,w*.80),szem)
def kocsi(sz1,sz2,led,L=15.,W=6.2):
    """karneváli kocsi alja: lépcsős dobogó, aranydísz, fényfüzérek"""
    ar=ARA();a=fenyes("kocsi1",sz1,.10);b=fenyes("kocsi2",sz2,.10)
    for z,q,h,m in((.35,1.,1.05,a),(1.4,.86,.75,b),(2.15,.70,.55,a)):doboz(0,0,z,W*q,L*q,h,m,fas=.08);[doboz(s*(W*q/2+.02),0,z+h-.16,.10,L*q+.1,.14,ar) for s in(-1,1)];[doboz(0,s*(L*q/2+.02),z+h-.16,W*q+.1,.10,.14,ar) for s in(-1,1)]
    for s in(-1,1):
        doboz(s*(W/2+.05),0,.42,.06,L,.13,led);doboz(s*(W*.43+.05),0,1.46,.06,L*.86,.10,led)
        for i in range(12):y=-L/2+.6+i*(L-1.2)/11;forgas(0,0,[(.0,-.05),(.34,-.04),(.40,.06),(.22,.12),(.0,.20)],ar,10).data.transform(T_((s*(W/2+.03),y,.98))@RY(s*pi/2));gomb(s*(W/2+.22),y,.98,.10,led,1,6)
        for y in(-4.6,4.4):henger((s*(W/2-.5),y,.42),(s*(W/2-.1),y,.42),.44,.44,FEK(),14)
    doboz(0,-L/2-.05,.42,W,.06,.13,led)
    for i in range(6):x=-W/2+.55+i*(W-1.1)/5;forgas(0,0,[(.0,-.05),(.34,-.04),(.40,.06),(.22,.12),(.0,.20)],ar,10).data.transform(T_((x,-L/2-.03,.98))@RX(pi/2))
def jaguar():
    """óriás aranyjaguár karneváli kocsin, orr -Y, 15 m hosszú, 10 m magas"""
    kocsi((.0,.26,.10),(.02,.10,.42),LED("zold",(.10,1.,.32)));k=len(OB);m=rozetta();B=2.7
    loft([gy((0,y,z),a,b,16,(1,0,0),(0,0,1)) for y,z,a,b in((5.6,4.6,.4,.4),(5.0,4.9,1.35,1.4),(3.6,5.0,1.75,1.8),(1.2,4.9,1.6,1.65),(-1.4,5.3,1.75,1.85),(-3.0,6.0,1.6,1.75),(-4.2,6.9,1.3,1.35),(-4.9,7.4,1.0,1.1))],m)
    for s in(-1,1): # hátsó láb guggol, mellső láb előretör
        loft([gy(c,a,b,12,(1,0,0),(0,-.4,1)) for c,a,b in(((s*1.5,4.3,4.6),.9,1.5),((s*1.9,3.0,3.8),.75,1.15),((s*1.95,1.9,3.2),.55,.6))],m);tag((s*1.95,2.0,3.2),(s*2.0,3.6,B+.35),[(0,.5),(1,.42)],m);tag((s*2.0,3.7,B+.3),(s*2.05,1.7,B+.28),[(0,.4),(.7,.45),(1,.36)],m)
        q=-1.2 if s<0 else 0;tag((s*1.4,-2.3,5.6),(s*1.75,-4.0+q*.2,4.3+(.6 if s<0 else 0)),[(0,.98),(.6,.68),(1,.55)],m);tag((s*1.75,-4.0+q*.2,4.3+(.6 if s<0 else 0)),(s*1.75,-5.4+q,B+.4+(1.3 if s<0 else 0)),[(0,.56),(.6,.42),(1,.46)],m);ell((s*1.75,-5.8+q,B+.35+(1.35 if s<0 else 0)),(.62,.78,.42),m)
    Z=8.1;Y=-5.6
    ell((0,Y+.2,Z+.25),(1.75,1.65,1.45),m);ell((0,Y-1.3,Z+.02),(1.05,1.15,.70),m);ell((0,Y-1.05,Z-1.05),(.86,1.15,.36),m,RX(-.30));[(ell((s*1.25,Y+.1,Z-.2),(.75,.95,.95),m),ell((s*.55,Y-1.85,Z-.05),(.55,.62,.45),m),ell((s*1.28,Y+.75,Z+1.55),(.50,.24,.55),m),ell((s*.75,Y-1.05,Z+.72),(.48,.40,.22),m)) for s in(-1,1)]
    olvaszt(k,.13,m,3,.28)
    pi_=fenyes("szaj",(.62,.03,.04),.2);fg=fenyes("agyar",(1.,.96,.85),.35);ell((0,Y-1.05,Z-.62),(.70,1.0,.34),pi_);ell((0,Y-2.35,Z+.22),(.34,.24,.22),FEK());ell((0,Y-1.65,Z-.78),(.42,.75,.12),fenyes("nyelv",(.95,.22,.26),.2),RX(-.25))
    for s in(-1,1):
        tag((s*.52,Y-2.05,Z-.30),(s*.50,Y-2.12,Z-1.05),[(0,.16),(.6,.10),(1,.01)],fg,8);tag((s*.48,Y-1.95,Z-.98),(s*.46,Y-2.02,Z-.45),[(0,.14),(.6,.08),(1,.01)],fg,8);[tag((s*(.12+.12*i),Y-2.25,Z-.32),(s*(.12+.12*i),Y-2.28,Z-.52),[(0,.06),(1,.01)],fg,5) for i in range(3)]
        ell((s*.78,Y-1.32,Z+.50),(.30,.16,.20),LED("szem_z",(.25,1.,.12),3.4),RZ(-s*.35));ell((s*.80,Y-1.47,Z+.50),(.07,.05,.18),FEK());ell((s*1.28,Y+.60,Z+1.52),(.28,.14,.34),fenyes("ful",(.10,.03,.02),0))
        for i in range(4):x=s*(1.42+.62*(i%4)*.35) if 0 else s*1.75-.36+.24*i;tag((x,-6.35+(-1.2 if s<0 else 0),B+.32+(1.35 if s<0 else 0)),(x,-6.75+(-1.2 if s<0 else 0),B+.02+(1.35 if s<0 else 0)),[(0,.09),(1,.01)],fg,5)
    csov([(0,5.4,4.8),(0,7.0,4.6),(.4,8.2,6.0),(.2,7.8,7.6),(-.5,7.0,8.6)],lambda t:.34*(1-.55*t),m)
    ar=ARA();sz=[fenyes("t_"+n,c,.30) for n,c in(("z",(.03,.62,.16)),("s",(1.,.70,.04)),("k",(.02,.22,.85)),("p",(.95,.06,.42)))]
    for i in range(23):u=(i/22-.5)*2;toll((u*2.2,1.6+.15*(i%2),6.2),(u*1.25,.55,1.1-.35*abs(u)),5.4 if i%2 else 4.3,.36,sz[i%4],.22,(0,1,0),ar)
    for i in range(17):u=(i/16-.5)*2;toll((u*1.3,-4.0,8.9-.7*abs(u)),(u*1.1,.75,1.),1.9,.20,sz[(i+1)%3],.2,(0,1,0))
    forgas(0,0,[(1.85,0),(2.05,.12),(1.95,.34),(1.7,.30)],ar,22).data.transform(T_((0,-3.6,6.4))@RX(-1.05));ell((0,-5.05,5.95),(.42,.22,.42),LED("ko_p",(1.,.08,.30)))
    for s in(-1,1):
        for i in range(9):toll((s*2.7,-5.6+i*1.4,1.9),(s*1.,-.1,.85),1.7,.24,sz[i%4],-.3,(0,0,1))
def fonix():
    """lángoló főnix karneváli kocsin, orr -Y; 15 m hosszú, 16 m szárnyfesztáv"""
    kocsi((.42,.02,.10),(.55,.16,.0),LED("narancs",(1.,.42,.05)));k=len(OB);m=fenyes("fonixt",(1.,.20,.02),.28);a=fenyes("f_arany",(1.,.62,.05),.42);v=fenyes("f_voros",(.86,.035,.02),.30);l=fenyes("f_lila",(.55,.02,.30),.25);n=fenyes("f_narancs",(1.,.32,.02),.42)
    loft([gy((0,y,z),q,b,14,(1,0,0),(0,.4,1)) for y,z,q,b in((3.6,3.6,.3,.3),(2.4,4.2,1.1,1.1),(.6,5.2,1.55,1.6),(-1.0,6.4,1.45,1.5),(-1.9,7.7,.95,1.0),(-2.2,8.9,.62,.66),(-2.6,9.9,.55,.58),(-3.2,10.5,.66,.62))],m);ell((0,-3.4,10.65),(.72,.95,.70),m);olvaszt(k,.12,m,3,.3)
    tag((0,-4.1,10.7),(0,-5.35,10.15),[(0,.40),(.5,.26),(1,.02)],a,10,1.1)
    for s in(-1,1):
        ell((s*.55,-3.95,10.85),(.12,.17,.14),LED("szem_s",(1.,.9,.3),4.));tag((s*.6,1.2,4.6),(s*.8,.2,2.8),[(0,.40),(1,.20)],a,8);[tag((s*.8,.2,2.8),(s*.8+d,-.7,2.72),[(0,.14),(1,.03)],a,6) for d in(-.35,0,.35)]
        W=[V3(s*1.1,-.2,7.2),V3(s*3.4,.1,9.6),V3(s*5.6,.4,11.2),V3(s*7.2,.6,11.6)];csov(W,lambda t:.50*(1-.75*t),m)
        for sor,(db,LL,ww,mm) in enumerate(((15,5.6,.42,v),(14,4.1,.40,n),(12,2.6,.36,a))):
            for i in range(db):
                t=i/(db-1);p=W[0].lerp(W[1],t*3) if t<1/3 else W[1].lerp(W[2],t*3-1) if t<2/3 else W[2].lerp(W[3],t*3-2);toll(p+V3(0,.12-.14*sor,0),(s*(.12+1.35*t**1.6),.10,-1.0+1.35*t**2.2),LL*(.62+.55*math.sin(pi*(.15+.7*t))),ww,(l if sor==0 and i%3==0 else mm),.12,(0,1,0))
    for i in range(15):u=(i/14-.5)*2;toll((u*.7,2.8,4.4),(u*1.1,.9,.95-.3*abs(u)),7.6-1.6*abs(u) if i%2 else 5.8,.42,(v,n,a,l)[i%4],.35,(0,.6,-1),LED("folt",(1.,.75,.15),2.2))
    for i in range(9):u=(i/8-.5)*2;toll((u*.35,-3.1,11.2),(u*.8,.55,1.),1.9-.4*abs(u),.14,(a,n)[i%2],.3,(0,1,0),LED("folt",(1.,.75,.15),2.2) if i%2 else None)
    for i in range(26): # lángnyelvek a dobogó körül
        q=i/26*2*pi;x,y=2.5*math.cos(q),6.2*math.sin(q);toll((x,y,2.6),(math.cos(q)*.45,math.sin(q)*.45,1),R.uniform(1.2,2.3),.32,(n,a,v)[i%3],.15,(math.cos(q),math.sin(q),0))
def apoteose():
    """a diadalív: kettős parabola, középen lefutó csúccsal; az út alatta megy át"""
    f=FHB();G=[]
    def pt(u):
        a=abs(u);t=(a-.5)*2
        return(24*u*(1+.16*(a>.5)*(a-.5)),27.*(1-t*t)+(13.5*(1-a/.5)**1.5 if a<.5 else 0)-(1.5 if a>.96 else 0))
    n=72
    for i in range(n+1):
        u=2*i/n-1;x,z=pt(u);x1,z1=pt(min(1,u+.01));x0,z0=pt(max(-1,u-.01));d=V3(x1-x0,0,z1-z0).normalized();q=V3(-d.z,0,d.x);b=1.6+1.5*abs(u)**2;h_=.62;p=V3(x,0,z-1);G.append([tuple(p+q*e*h_+V3(0,y,0)) for e,y in((-1,-b),(1,-b*.55),(1,b*.55),(-1,b))])
    loft(G,f,True,False);henger((0,0,13.2),(0,0,30.),.35,.10,f,10)
    for s in(-1,1):doboz(s*27.5,0,-2,7,8,2.7,f,fas=.15);gomb(s*27.5,-4.2,.9,.35,LED("apot",(1.,.86,.6),3.),1,8)
    o=[];
    for i in range(25):
        u=(i/24-.5);x,z=pt(u*.98);o.append((x,-1.4,z-2.1))
    for a,b in zip(o,o[1:]):tag(a,b,[(0,.10),(1,.10)],LED("apot_v",(.35,1.,.45),2.6),5)
def csov(Q,rf,mat,n=10):
    P=spl(Q,5);return cso_(P,[rf(i/(len(P)-1)) for i in range(len(P))],mat,n)
def szalma(r0,z0,r1,z1,n,mat):
    for i in range(n):
        a=2*pi*i/n+R.uniform(-.04,.04);b=a+R.uniform(-.03,.03);w=pi*r0/n*1.5;c=V3(math.cos(a),math.sin(a),0);s=V3(-c.y,c.x,0);e=R.uniform(-.08,.34);p0=c*(r0+e*.3)+V3(0,0,z0-e);p1=c*r1+V3(0,0,z1+R.uniform(0,.05));m_=(p0+p1)/2+V3(0,0,.07)+c*.05;halo([p0-s*w*.75,p0+s*w*.75,m_+s*w*.8,m_-s*w*.8,p1+s*w*.3,p1-s*w*.3],[(0,1,2,3),(3,2,4,5)],mat)
def bar():
    """szalmatetős tengerparti bár; pult -Y felé"""
    f=anyag("bambusz",(.62,.42,.18),fa=6.,irany="Z",fe=.25);d=anyag("deckfa",(.40,.24,.12),fa=4.,fe=.35);n=[anyag("szalma"+str(i),c,fa=18.,fe=.4) for i,c in enumerate(((.62,.44,.20),(.50,.34,.15),(.72,.54,.27)))];doboz(0,0,-.6,6.4,6.4,.78,d,fas=.04)
    for i in range(8):a=2*pi*(i+.5)/8;henger((2.45*math.cos(a),2.45*math.sin(a),.1),(2.45*math.cos(a),2.45*math.sin(a),3.0),.085,.075,f,8)
    for i in range(8):a=2*pi*(i+.5)/8;b=a+pi/4;henger((2.45*math.cos(a),2.45*math.sin(a),2.86),(2.45*math.cos(b),2.45*math.sin(b),2.86),.07,.07,f,6);henger((3.3*math.cos(a),3.3*math.sin(a),2.62),(0,0,4.9),.06,.04,f,6)
    forgas(0,0,[(3.35,2.60),(2.3,3.45),(1.1,4.45),(.05,5.35)],n[1],20)
    for i,(r0,z0,r1,z1,k) in enumerate(((3.75,2.34,2.5,3.36,110),(3.05,2.94,1.8,3.98,90),(2.35,3.50,1.1,4.6,70),(1.6,4.15,.5,5.15,46),(.95,4.80,.06,5.6,26))):szalma(r0,z0,r1,z1,k,n[i%3]);szalma(r0*.98,z0+.05,r1,z1,k,n[(i+1)%3])
    for i in range(8):
        if i in(2,):continue
        a=2*pi*(i+.5)/8;b=a+pi/4;p,q=V3(2.3*math.cos(a),2.3*math.sin(a),0),V3(2.3*math.cos(b),2.3*math.sin(b),0);e=q-p;o=doboz(0,0,.18,e.length,.12,1.0,f);o.data.transform(T_((p+q)/2)@RZ(math.atan2(e.y,e.x)));o=doboz(0,0,1.18,e.length+.25,.55,.07,d,fas=.015);o.data.transform(T_((p+q)/2*1.03)@RZ(math.atan2(e.y,e.x)))
        for j in range(4):
            c=p.lerp(q,(j+.5)/4)*1.02
            if j%2:gomb(c.x,c.y,1.35,.10,anyag(*R.choice((("lime",(.25,.62,.04)),("narancs_",(.95,.34,.02)),("kokusz",(.26,.50,.10)),("mango",(.95,.50,.05))))),1,8)
            else:forgas(c.x,c.y,[(.0,1.25),(.055,1.25),(.045,1.42),(.075,1.58)],FEHF(),8)
    doboz(0,.9,1.45,1.9,.35,.06,d);doboz(0,.9,1.95,1.9,.35,.06,d);[forgas(-.8+i*.2,.9,[(.045,z),(.045,z+.2),(.018,z+.27),(.018,z+.36)],anyag("uv"+str(i%4),((.05,.30,.08),(.45,.18,.03),(.75,.70,.60),(.50,.03,.05))[i%4],folt=0),7) for z in(1.51,2.01) for i in range(9)]
    for i in range(-2,3):
        if abs(i)<3:x=i*.95;y=-3.0+.10*i*i;henger((x,y,.18),(x,y,.80),.035,.035,VAS(),6);henger((x,y,.80),(x,y,.88),.19,.19,d,12);henger((x,y,.18),(x,y,.22),.18,.18,VAS(),10)
    doboz(0,-3.98,2.52,4.7,.12,.74,anyag("tabla_z",(.015,.10,.05),folt=0),fas=.03);irat("CAIPIRINHA & AÇAÍ",.43,0,2.74,LED("felirat",(1.,.80,.12),3.4),T_((0,-4.08,0)),0,.05);[henger((x,-3.9,2.9),(x*.9,-3.0,3.0),.04,.04,f,6) for x in(-2,2)]
    for z in(2.56,3.20):doboz(0,-4.06,z,4.62,.04,.035,LED("neon_z",(.10,1.,.35),3.))
    for i in range(22):a=2*pi*i/22;gomb(3.62*math.cos(a),3.62*math.sin(a),2.34,.055,MLED(),1,6)
def cimer(M,fel=1.,szov=1):
    """koronás címerpajzs brazil zászlóval"""
    ar=ARA()
    def ki(e):
        p=[(2.2*u,1.45+.30*(1-abs(u)**1.7)) for u in[-1+i/8 for i in range(17)]]+[(2.2*math.cos(a)**.82,-.45-2.0*math.sin(a)) for a in[i/16*pi/2 for i in range(16)]]+[(0,-2.45)];p+=[(-x,z) for x,z in p[17:-1][::-1]];return[(x*e,z*e+.02*(1-e)) for x,z in p]
    T=lambda y:M@T_((0,y,0));b=ki(.93);lap(ki(1),[ki(.915)],.34,ar,T(-.08),.05);lap(vag([(-3,3),(3,3),(3,-.10),(-3,-.10)],b),[],.12,KEKF(),T(-.07));lap(vag([(-3,-.10),(3,-.10),(3,-3),(-3,-3)],b),[],.12,ZOLDF(),T(-.07));lap(ki(.885),[ki(.862)],.09,ar,T(-.15));lap(vag([(-3,-.06),(3,-.06),(3,-.15),(-3,-.15)],ki(.862)),[],.10,ar,T(-.155))
    rz=.98;lap([(-1.42*rz,-1.10),(0,-.30),(1.42*rz,-1.10),(0,-1.98)],[],.06,SARGF(),T(-.12));kor=[(.46*math.cos(2*pi*i/24),-1.12+.46*math.sin(2*pi*i/24)) for i in range(24)];lap(kor,[],.06,KEKF(),T(-.165))
    sv=[(-.46+.92*i/8,-1.16+.20*math.sin(pi*i/8*.8+.35)) for i in range(9)];lap(vag(sv+[(x,z+.10) for x,z in sv[::-1]],kor),[],.04,FEHF(),T(-.19));[lap([(x+.03*math.cos(q*1.256+pi/2),z+.03*math.sin(q*1.256+pi/2)) for q in range(5)],[],.03,FEHF(),T(-.19)) for x,z in((-.2,-1.32),(.05,-1.38),(.22,-1.28),(-.05,-1.25),(.1,-1.47),(-.12,-1.46))]
    if szov:irat("GRANDE PRÊMIO",.40,0,1.05,FEHF(),M,-.125,.07,koz=1.0);irat("DO",.28,0,.72,ar,M,-.125,.07);irat("RIO",1.0,0,-.0+.02,SARGF(),M,-.13,.08).data if 0 else irat("RIO",.86,0,.03,SARGF(),M,-.13,.08)
    kz=[(-1.25,1.80),(-1.55,2.75),(-.95,2.30),(-.62,3.0),(-.30,2.36),(0,3.25),(.30,2.36),(.62,3.0),(.95,2.30),(1.55,2.75),(1.25,1.80)];lap(kz,[],.22,ar,T(-.06),.03)
    for (x,z),m in zip(((-1.55,2.82),(-.62,3.08),(0,3.35),(.62,3.08),(1.55,2.82)),(LED("ko_z",(.1,1.,.3)),LED("ko_k",(.1,.4,1.)),LED("ko_s",(1.,.8,.1)),LED("ko_k",(.1,.4,1.)),LED("ko_z",(.1,1.,.3)))):ell(M@V3(x,-.03,z),(.13,.13,.13),m)
def kapu():
    """rajt- és célkapu: karbon rácstartó, zöld-arany oszlopok, kockás táblák, koronás címer (a lámpák fénye és a kijelző a játékban él)"""
    kf=anyag("karbonf",(.030,.030,.033),kulon="karbon",ro=.35,me=.3,folt=0,karbon=1);ar=ARA();z=ZOLDF();W=10.;ac=anyag("acel",(.33,.345,.37),kulon="acel",ro=.42,me=.5,fe=.28,fs=2)
    for s in(-1,1):
        x=s*W;doboz(x,0,-.8,2.9,2.9,1.5,kf,fas=.08);doboz(x,0,.7,2.4,2.4,.25,ar,fas=.05)
        loft([[(x+a*q,b*q,zz) for a,b in((-.85,-.95),(.85,-.95),(.95,-.85),(.95,.85),(.85,.95),(-.85,.95),(-.95,.85),(-.95,-.85))] for zz,q in((.95,1.),(6.8,.88),(11.4,.95))],z,True,False);doboz(x,0,11.4,2.3,2.3,.35,ar,fas=.05);doboz(x,0,11.75,1.7,1.7,.5,kf,fas=.05)
        for y in(-1,1):
            for q in(-1,1):o=doboz(0,0,0,.10,.10,10.2,ar);o.data.transform(T_((x+q*.80,y*.93,1.0)))
            doboz(x,y*.95,1.3,.16,.06,9.6,LED("zold",(.10,1.,.32)));[lap([(-.62,q2),(0,q2+.55),(.62,q2),(.62,q2+.26),(0,q2+.81),(-.62,q2+.26)],[],.05,ar,T_((x,y*.95+(-.06 if y<0 else .01),0))) for q2 in(2.2,3.4,4.6)]
    X=9.1;n=13;d=2*X/n
    for y in(-.8,.8):
        for zz in(7.95,9.9):doboz(0,y,zz-.11,2*X,.22,.22,kf);doboz(0,y*1.16,zz-.03,2*X,.03,.06,ar)
        for i in range(n):x=-X+i*d;henger((x,y,7.95 if i%2 else 9.9),(x+d,y,9.9 if i%2 else 7.95),.065,.065,kf,7);henger((x,y,7.95),(x,y,9.9),.05,.05,kf,7)
    for i in range(n+1):x=-X+i*d;[henger((x,-.8,q),(x,.8,q),.05,.05,kf,6) for q in(7.95,9.9)]
    for s in(-1,1): # kockás táblák a rácson
        for S in(-1,1):
            M=Matrix() if S<0 else RZ(pi);x=s*5.9;lap(tegla(x,8.12,4.6,1.6),[],.08,FKF(),M@T_((0,-.98,0)))
            for i in range(14):
                for j in range(5):
                    if (i+j)%2:lap(tegla(x-2.3+(i+.5)*4.6/14,8.12+j*.32,4.6/14,.32),[],.04,FEHF(),M@T_((0,-1.01,0)))
            for q in(8.06,9.72):lap(tegla(x,q,4.7,.07),[],.10,ar,M@T_((0,-1.02,0)))
    for x in(-8.3,-3.1,3.1,8.3):
        for y in(-1,1):doboz(x,y*1.0,10.1,.6,.34,.42,FEK(),fas=.04);doboz(x,y*1.19,10.15,.48,.05,.32,LED("reflektor",(1.,.90,.74),3.6))
    doboz(0,-.35,7.20,4.7,.16,.14,ac,fas=.02);[henger((x,-.35,7.3),(x,-.35,7.95),.04,.04,ac,7) for x in(-2.1,2.1)]
    for i in range(5):
        x=-1.72+i*.86;doboz(x,-.35,5.74,.70,.34,1.44,FKF(),fas=.04)
        for zz in(6.77,6.15):
            iv0=[math.radians(-8+196*k/12) for k in range(13)];lap([(.275*math.cos(a),.275*math.sin(a)) for a in iv0]+[(.252*math.cos(a),.252*math.sin(a)) for a in iv0[::-1]],[],.26,FKF(),T_((x,-.78,zz)));henger((x,-.50,zz),(x,-.535,zz),.262,.262,ac,18)
    for s in(-1,1):
        doboz(s*5.35,-.35,6.06,3.44,.28,1.10,FKF(),fas=.03)
        for q in(-1.3,1.3):henger((s*5.35+q,-.35,7.1),(s*5.35+q,-.35,7.95),.035,.035,ac,7)
    for S,yy in((1,-1.25),(-1,1.25)):cimer(T_((0,yy,10.0))@(Matrix() if S>0 else RZ(pi))@SC(1.12))
def kabin():
    """a Cukorsüveg üvegbuborék-kabinja; a kötél y=0, z=0"""
    u=UV();f=FHB();v=VAS();G=lambda q,b:[gy((0,0,z),6.2/2*a*q,3.0/2*a*b,22,p=.62) for z,a in((-6.55,.72),(-6.3,.90),(-5.2,1.),(-4.3,.99),(-3.75,.90),(-3.5,.70))];loft(G(1,1),u)
    for z,a,h in((-6.75,.80,.42),(-5.30,1.015,.16),(-3.62,.86,.26)):loft([gy((0,0,z+q),6.2/2*a,3.0/2*a,22,p=.62) for q in(0,h)],f)
    for i in range(12):a=2*pi*(i+.5)/12;c=lambda r:(3.1*r*math.copysign(abs(math.cos(a))**.62,math.cos(a)),1.5*r*math.copysign(abs(math.sin(a))**.62,math.sin(a)));p=[(*c(r),z) for z,r in((-6.3,.92),(-5.2,1.01),(-4.3,1.),(-3.6,.90))];[henger(a_,b_,.045,.045,f,5) for a_,b_ in zip(p,p[1:])]
    doboz(0,0,-3.72,4.4,1.7,.06,LED("kabin",(1.,.82,.50),3.2));tag((0,0,-3.4),(0,0,-.2),[(0,.16),(1,.10)],v,8);doboz(0,0,-.32,3.4,.22,.30,v);[henger((x,-.12,-.02),(x,.12,-.02),.17,.17,v,10) for x in(-1.4,-.7,.7,1.4)];doboz(0,0,-3.42,1.8,.9,.16,f)
def vitorlas():
    """tengeri vitorlás; a vízvonal z=0, orr -Y"""
    h=anyag("hajofeher",(.92,.92,.90),fe=.06);k=anyag("hajokek",(.02,.08,.26),folt=0);G=[]
    for y,w,z1,z0 in((-6.,.05,1.25,.7),(-4.4,.85,1.12,-.1),(-2.,1.45,1.0,-.35),(1.,1.62,.95,-.38),(3.6,1.40,.98,-.2),(4.8,1.12,1.02,.15)):G.append([(-w,y,z1),(-w*.92,y,z1*.4),(-w*.45,y,z0),(w*.45,y,z0),(w*.92,y,z1*.4),(w,y,z1)])
    loft(G,h,True,True);loft([[(-w,y,z),(w,y,z),(w*.8,y,z+q),(-w*.8,y,z+q)] for y,w,z,q in((-3.2,.55,1.05,.12),(-2.2,.80,1.,.48),(.6,.90,.95,.52),(1.4,.88,.95,.40))],h,True,False);doboz(0,2.9,.9,1.9,2.6,.14,anyag("teak",(.42,.26,.14),fa=8.));[doboz(s*.80,-.8,1.16,.04,2.0,.20,UV()) for s in(-1,1)]
    henger((0,-1.2,.8),(0,-1.2,14.2),.09,.05,h,8);henger((0,-1.1,2.3),(0,4.2,2.2),.07,.06,h,6);sv=fenyes("vitorla",(.95,.94,.90),.10)
    def vit(P,has):
        n=8;v=[];f=[]
        for i in range(n+1):
            t=i/n;a=V3(*P[0]).lerp(V3(*P[2]),t);b=V3(*P[1]).lerp(V3(*P[2]),t)
            for j in range(n+1):s=j/n;p=a.lerp(b,s);p.x+=has*math.sin(pi*s)*(1-t)**.6*(.6+t*.6);v.append(p)
        f=[(i*(n+1)+j,i*(n+1)+j+1,(i+1)*(n+1)+j+1,(i+1)*(n+1)+j) for i in range(n) for j in range(n)];halo(v,f,sv,True)
    vit(((0,-1.05,2.5),(.5,4.1,2.45),(0,-1.1,13.9)),.75);vit(((0,-5.9,1.5),(.9,-.6,1.9),(0,-1.25,12.2)),.8);gomb(0,-1.2,14.3,.12,MLED(),1,6)
def strand():
    """napernyő két nyugággyal és hűtőládával; az ernyő fehér cikkelyeit a játék színezi"""
    f=anyag("ernyo",(1.,1.,1.),kulon="ernyo",ro=.9,folt=0);n=10;henger((0,0,-.4),(0,0,2.3),.028,.024,anyag("alu",(.7,.7,.72),folt=0),6);p=[(math.cos(2*pi*i/n)*1.28,math.sin(2*pi*i/n)*1.28,1.92) for i in range(n)];q=[(x*.55,y*.55,2.28) for x,y,_ in p]
    fh=fenyes("ernyofeher",(.95,.95,.92),.05)
    for i in range(n):j=(i+1)%n;halo([p[i],p[j],q[j],q[i],(0,0,2.42),(p[i][0],p[i][1],1.78),(p[j][0],p[j][1],1.78)],[(0,1,2,3),(3,2,4),(5,6,1,0)],f if i%2 else fh)
    for s in(-1,1):
        k=len(OB);v=anyag("agyvaz",(.92,.92,.90),folt=0);doboz(0,.25,.28,.62,1.25,.05,f);o=doboz(0,0,0,.62,.72,.05,f);o.data.transform(T_((0,-.62,.46))@RX(-.75));[doboz(x,y,0,.05,.05,.30,v) for x in(-.27,.27) for y in(-.3,.8)];tr(k,T_((s*1.0,.15,0))@RZ(-s*.12))
    doboz(.15,.55,0,.50,.34,.34,anyag("lada_",(.85,.10,.06),folt=0),fas=.03);doboz(.15,.55,.34,.52,.36,.07,fh,fas=.02)
def terasz():
    """kávézóterasz: négyszögletes, rojtos napernyő alatt két kerek asztal hat fonott székkel; az ernyőt a játék színezi"""
    e=anyag("ernyo",(1.,1.,1.),kulon="ernyo",ro=.9,folt=0);al=anyag("alu",(.7,.7,.72),folt=0);fo=anyag("fonott",(.50,.30,.14),fa=9.,irany="X",fe=.35);fh=fenyes("ernyofeher",(.95,.95,.92),.05);a=1.75
    henger((0,0,0),(0,0,2.75),.035,.03,al,8);doboz(0,0,0,.55,.55,.10,anyag("ernyotalp",(.25,.25,.25),folt=0),fas=.02);p=[(-a,-a,2.12),(a,-a,2.12),(a,a,2.12),(-a,a,2.12)]
    for i in range(4):
        q,w=p[i],p[(i+1)%4];halo([q,w,(0,0,2.80)],[(0,1,2)],e if i%2 else fh);n=9
        for k in range(n):
            u,v=[tuple(q[j]+(w[j]-q[j])*t for j in range(3)) for t in(k/n,(k+1)/n)];m=tuple((u[j]+v[j])/2 for j in range(3));halo([u,v,(v[0],v[1],1.98),(m[0],m[1],1.88),(u[0],u[1],1.98)],[(0,1,2,3,4)],fh if (k+i)%2 else e)
    for x,y in((-.95,-.35),(.95,.40)):
        henger((x,y,0),(x,y,.72),.035,.035,al,8);henger((x,y,0),(x,y,.03),.24,.22,al,14);henger((x,y,.72),(x,y,.755),.38,.38,fh,20);henger((x+.12,y,.755),(x+.12,y,.90),.032,.036,anyag("pohar",(.95,.42,.05),folt=0,ro=.2),8);henger((x-.10,y+.12,.755),(x-.10,y+.12,.88),.030,.034,anyag("pohar2",(.55,.80,.12),folt=0,ro=.2),8)
        for t in(.5,2.7,4.7):
            k=len(OB);doboz(0,0,.42,.44,.44,.05,fo,fas=.015);o=doboz(0,0,0,.44,.05,.50,fo,fas=.015);o.data.transform(T_((0,.21,.45))@RX(-.14));[henger((i*.18,j*.18,0),(i*.18,j*.18,.43),.016,.016,al,5) for i in(-1,1) for j in(-1,1)];tr(k,T_((x+math.cos(t)*.72,y+math.sin(t)*.72,0))@RZ(t-pi/2))
def pagoda():
    """a kilátó kétszintes, aranytetős kínai pavilonja kőteraszon"""
    ko=GRMO();ar=anyag("aranycserep",(.98,.58,.09),cserep=1,fe=.25,**{"fény":.05});b=anyag("bambuszko",(.62,.34,.10),fa=5.,irany="Z",fe=.25);v=anyag("lakkpiros",(.50,.045,.02),fe=.2)
    doboz(0,0,-9,19,15,9.2,ko,fas=.15);doboz(0,0,.2,18.4,14.4,.22,LAPK());doboz(0,0,.42,11.4,9.4,.45,LAPK(),fas=.05);[doboz(0,-5.05-.4*i,.42-.15*i,4.4,.5,.36,LAPK()) for i in range(3)]
    for s in(-1,1): # terméskő korlát
        for x0,x1,y0,y1 in((s*9.2,s*9.2,-7.2,7.2),(s*2.6,s*9.2,-7.2,-7.2)):
            L=math.hypot(x1-x0,y1-y0);o=doboz((x0+x1)/2,(y0+y1)/2,.4,max(.4,abs(x1-x0)),max(.4,abs(y1-y0)),.25,ko);o=doboz((x0+x1)/2,(y0+y1)/2,1.2,max(.5,abs(x1-x0)),max(.5,abs(y1-y0)),.18,LAPK());n=int(L/.6)
            for i in range(n+1):forgas(x0+(x1-x0)*i/n,y0+(y1-y0)*i/n,[(.11,.6),(.16,.8),(.08,1.0),(.12,1.22)],LAPK(),7)
        for x,y in((s*9.2,-7.2),(s*2.6,-7.2)):doboz(x,y,.2,.8,.8,1.7,ko,fas=.05);gomb(x,y,2.1,.32,LAPK(),1,10)
    z=.87;oszlopok(9.6,7.6,z,3.6,4,b,.16,3);[doboz(0,y,z+3.2,9.9,.22,.34,v) for y in(-3.8,3.8)];[doboz(x,0,z+3.2,.22,7.9,.34,v) for x in(-4.8,4.8)]
    for i in range(4):
        for y in(-3.85,3.85):lap(tegla(-3.6+2.4*i,z+2.55,2.1,.62),[iv(-3.6+2.4*i,z+2.45,1.7,.45,6)],.08,v,T_((0,y-.04,0)))
    konzol(9.6,7.6,z+3.5,v,4);jteto(9.6,7.6,z+4.1,1.7,1.8,ar,1.0,1.15,al=v,germ=ar);z2=z+5.3;doboz(0,0,z2-.3,5.0,4.2,.5,v);oszlopok(4.7,3.9,z2,2.1,3,b,.12,2);korl(4.9,4.1,z2+.1,v,.7);konzol(4.7,3.9,z2+1.9,v,2);jteto(4.7,3.9,z2+2.5,2.1,1.5,ar,.9,1.1,al=v,germ=ar)
    forgas(0,0,[(.30,z2+4.5),(.36,z2+4.8),(.14,z2+5.0),(.22,z2+5.3),(.02,z2+6.1)],ARA(),12);[gomb(x,y,z+2.2,.22,LAMP(),1.3,10) for x in(-3.6,-1.2,1.2,3.6) for y in(-3.8,3.8)];doboz(0,.4,z,2.4,1.2,.8,LAPK(),fas=.05)
MERET=dict(krisztus=1024,arcos=1024,arcos_k=1024,bonde=1024,museu=1024,jaguar=2048,fonix=1024,apoteose=512,bar=1024,kapu=1024,kabin=512,vitorlas=512,strand=256,terasz=512,pagoda=2048)
nm.g.MERET.update(MERET);KRIT=dict(krisztus=.25,arcos=.5,arcos_k=.5,bonde=.4,museu=.5,jaguar=.16,fonix=.22,apoteose=.4,bar=.22,kapu=.16,kabin=.35,vitorlas=.4,strand=.5,terasz=.42,pagoda=.14)
if __name__=="__main__":
    ki=sys.argv[1]
    for n in sys.argv[2:] or list(MERET):
        if os.environ.get("GYORS"):g.MERET[n]=MERET[n]//2
        t=tempfile.mkdtemp();tiszta();bpy.context.scene.cycles.samples=6 if os.environ.get("GYORS") else 20;globals()[n]();g.kesz(n,t);p=os.path.join(ki,"r_"+n+".glb");shutil.move(os.path.join(t,"g_"+n+".glb"),p);ritkit(p,p[:-4]+"_lod1.glb",KRIT[n],512 if MERET[n]>=1024 else 256)
