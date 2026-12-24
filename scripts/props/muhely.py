"""A csapat műhelye és az alkatrészek képei Blenderben (bpy).
python muhely.py szoba <kimenet.glb>        – a helyiség egyetlen, fényekkel együtt sütött képpel
python muhely.py kep <mappa> [név ...]      – alkatrészképek átlátszó háttérrel (webp)"""
import bpy, bmesh, math, os, sys
from mathutils import Vector, Matrix
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import garda_modellek as G
from garda_modellek import doboz,henger,halo,lap,irat,cso
TEAM=os.path.join(G.ITT,"..","..","assets","team")
M={}
def pbr(n,szin,ro=.4,me=0.,coat=0.,er=0.,zaj=.0,karbon=0,kep=None):
    if n in M:return M[n]
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;N,L=t.nodes,t.links;b=N["Principled BSDF"]
    b.inputs["Base Color"].default_value=(*szin,1);b.inputs["Roughness"].default_value=ro;b.inputs["Metallic"].default_value=me;b.inputs["Coat Weight"].default_value=coat;b.inputs["Coat Roughness"].default_value=.06
    if er:b.inputs["Emission Color"].default_value=(*szin,1);b.inputs["Emission Strength"].default_value=er
    c=N.new("ShaderNodeTexCoord")
    if zaj:
        z=N.new("ShaderNodeTexNoise");z.inputs["Scale"].default_value=zaj;z.inputs["Detail"].default_value=8;L.new(c.outputs["Object"],z.inputs["Vector"])
        r=N.new("ShaderNodeMapRange");r.inputs[3].default_value=ro*.65;r.inputs[4].default_value=min(1,ro*1.4);L.new(z.outputs["Fac"],r.inputs[0]);L.new(r.outputs[0],b.inputs["Roughness"])
        bu=N.new("ShaderNodeBump");bu.inputs["Strength"].default_value=.12;bu.inputs["Distance"].default_value=.004;L.new(z.outputs["Fac"],bu.inputs["Height"]);L.new(bu.outputs[0],b.inputs["Normal"])
    if karbon: # 2x2-es szövés: az átlós lépcsők váltakozva csillannak
        mp=N.new("ShaderNodeMapping");mp.inputs["Scale"].default_value=(karbon,)*3;mp.inputs["Rotation"].default_value=(.6,.5,.78);L.new(c.outputs["Object"],mp.inputs[0])
        ch=N.new("ShaderNodeTexChecker");ch.inputs["Scale"].default_value=1;L.new(mp.outputs[0],ch.inputs[0])
        for out,a,bb,cel in((0,.008,.055,"Base Color"),(1,.30,.52,"Roughness")):
            x=N.new("ShaderNodeMapRange");x.inputs[3].default_value=a;x.inputs[4].default_value=bb;L.new(ch.outputs[1],x.inputs[0]);L.new(x.outputs[0],b.inputs[cel])
    if kep:
        i=N.new("ShaderNodeTexImage");i.image=bpy.data.images.load(kep,check_existing=True);L.new(i.outputs[0],b.inputs["Base Color"])
        if er:L.new(i.outputs[0],b.inputs["Emission Color"])
    m["kulon"]="";m["ro"]=ro;m["me"]=me;m["er"]=er;m["szin"]=szin;M[n]=m;return m
ALU=lambda:pbr("alu",(.72,.73,.75),.28,1,zaj=30)
ACEL=lambda:pbr("acel",(.42,.43,.45),.22,1,zaj=18)
ONT=lambda:pbr("ontott",(.10,.10,.105),.55,.8,zaj=60)
FEK=lambda:pbr("fekete",(.012,.012,.014),.42)
MATT=lambda:pbr("mattfekete",(.02,.021,.024),.75,zaj=40)
PIR=lambda:pbr("piros",(.62,.012,.012),.32,.15,1)
KARB=lambda:pbr("karbonsz",(.03,.03,.03),.35,0,1,karbon=70)
ARANY=lambda:pbr("arany",(.83,.52,.13),.25,1,zaj=30)
KEK=lambda:pbr("kekacel",(.12,.17,.42),.2,1)
def forg(pr,mat,M4=None,seg=72):
    """forgástest a Z tengely körül: (sugár, magasság) pontok"""
    v=[];f=[];K=len(pr);M4=M4 or Matrix.Identity(4)
    for j in range(seg):
        a=2*math.pi*j/seg
        for r,z in pr:v.append(M4@Vector((math.cos(a)*r,math.sin(a)*r,z)))
    for j in range(seg):
        q=(j+1)%seg
        for i in range(K-1):f.append((j*K+i,q*K+i,q*K+i+1,j*K+i+1))
    o=halo(v,f,mat,True);o.modifiers.new("e","EDGE_SPLIT").split_angle=.6;return o
def gorbe(pts,r,mat,fn=None,zart=False,seg=10):
    """sima cső; fn(t): sugárszorzó"""
    c=bpy.data.curves.new("c","CURVE");c.dimensions="3D";c.bevel_depth=r;c.bevel_resolution=seg;c.resolution_u=6;c.use_fill_caps=True
    s=c.splines.new("NURBS");s.points.add(len(pts)-1);s.order_u=4;s.use_endpoint_u=True;s.use_cyclic_u=zart
    for i,p in enumerate(pts):s.points[i].co=(*p,1);s.points[i].radius=fn(i/(len(pts)-1)) if fn else 1
    o=bpy.data.objects.new("c",c);bpy.context.scene.collection.objects.link(o);me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()));bpy.data.objects.remove(o);me.materials.clear()
    for p in me.polygons:p.use_smooth=True
    return G.uj("c",me,mat)
def T(x=0,y=0,z=0,rx=0,ry=0,rz=0):return Matrix.Translation((x,y,z))@Matrix.Rotation(rz,4,"Z")@Matrix.Rotation(ry,4,"Y")@Matrix.Rotation(rx,4,"X")
def mozgat(tol,M4):
    for o in G.OB[tol:]:o.data.transform(M4)
def csavar(x,y,z,r=.012,h=.012,n="Z"):
    d={"Z":(0,0,h),"Y":(0,-h,0),"X":(h,0,0)}[n];henger((x,y,z),(x+d[0],y+d[1],z+d[2]),r,r,ACEL(),6)
# ---------- alkatrészek ----------
def motor():
    doboz(0,0,0,.42,.62,.20,ALU(),fas=.02);doboz(0,0,-.09,.34,.56,.10,ONT(),fas=.02)
    for i in range(7):doboz(0,-.27+i*.09,.02,.46,.012,.16,ALU())
    for s in(-1,1):
        t=len(G.OB);doboz(0,0,.0,.20,.62,.20,ALU(),fas=.015);doboz(0,0,.20,.21,.64,.035,ONT(),fas=.004);doboz(0,0,.235,.18,.60,.075,PIR(),fas=.03)
        for i in range(5):doboz(0,-.20+i*.10,.305,.13,.018,.012,PIR(),fas=.004)
        for i in range(4):
            y=-.225+i*.15;csavar(.085,y+.07,.27,.010);csavar(-.085,y+.07,.27,.010);henger((s*.10,y,.09),(s*.145,y,.09),.034,.030,ACEL(),20)
        mozgat(t,T(s*.13,0,.13,ry=s*.78))
        for i in range(4):
            y=-.225+i*.15;gorbe([(s*.33,y,.10),(s*.42,y,.05),(s*.45,y+.02,-.05),(s*.43,.12+(i-1.5)*.03,-.16),(s*.40,.26+(i-1.5)*.05,-.20)],.024,pbr("kipuf",(.55,.36,.22),.25,1,zaj=14))
    doboz(0,0,.36,.20,.52,.09,KARB(),fas=.035)
    for i in range(4):
        for s in(-1,1):forg([(.022,0),(.022,.07),(.036,.11),(.040,.112),(.034,.105),(.02,.07)],ALU(),T(s*.055,-.18+i*.12,.42,ry=s*.30),32)
    for x,z,r in((0,.0,.09),(-.12,.16,.055),(.13,.15,.05),(0,.24,.045)):forg([(0,0),(r*.5,0),(r*.55,.015),(r*.9,.015),(r,.02),(r*.92,.03),(r,.04),(r*.9,.045),(0,.045)],ACEL(),T(x,-.315,z,rx=math.pi/2),40)
    gorbe([(.0,-.34,-.09),(-.10,-.34,-.03),(-.18,-.34,.16),(-.12,-.34,.22),(0,-.34,.29),(.13,-.34,.205),(.185,-.34,.14),(.09,-.34,-.02)],.009,FEK(),zart=True,seg=4)
def turbo():
    def csiga(mat,M4,s=1,seg=40):
        t=len(G.OB);p=[]
        for i in range(seg):a=i/(seg-1)*2*math.pi*.97;p.append((math.cos(a)*.17,math.sin(a)*.17,0))
        p+=[(.185,-.08,0),(.19,-.16,0),(.19,-.26,0)][::1];gorbe(p,.075,mat,lambda u:.42+.62*min(1,u*1.12),seg=16);forg([(.0,-.05),(.15,-.05),(.16,0),(.12,.07),(.105,.12),(.112,.128),(.092,.128),(.085,.06),(.03,.02)],mat,None,72)
        forg([(.062,-.012),(.098,-.012),(.098,.012),(.062,.012)],ACEL(),T(.19,-.27,0,rx=math.pi/2),48);mozgat(t,M4)
    csiga(ALU(),T(0,-.13,0,rx=math.pi/2));csiga(ONT(),T(0,.17,0,rx=-math.pi/2,rz=0)@Matrix.Rotation(1.2,4,"Z"))
    forg([(.10,-.14),(.075,-.12),(.075,.12),(.10,.14)],ONT(),T(0,.02,0,rx=math.pi/2));forg([(0,.0),(.02,0),(.022,-.05),(0,-.07)],ACEL(),T(0,-.21,0,rx=math.pi/2)@Matrix.Rotation(math.pi,4,"X"),24)
    for i in range(12): # lapátkerék
        a=i*math.pi/6;v=[]
        for k in range(6):
            u=k/5;r=.020+.062*u;b=a+.55*u*u
            for z in(.0,.055*(1-u*.35)):v.append(Vector((math.cos(b)*r,-.205-z*.8,math.sin(b)*r)))
        halo(v,[(k*2,k*2+1,k*2+3,k*2+2) for k in range(5)],ALU(),True).modifiers.new("s","SOLIDIFY").thickness=.004
    for i in range(8):a=i*math.pi/4;henger((math.cos(a)*.125,-.055,math.sin(a)*.125),(math.cos(a)*.125,-.085,math.sin(a)*.125),.010,.010,ACEL(),6)
    gorbe([(-.05,.02,.09),(-.06,.02,.20),(-.14,.04,.26),(-.24,.06,.24)],.018,PIR());forg([(.018,0),(.03,0),(.03,.03),(.018,.03)],KEK(),T(-.05,.02,.10),24);henger((-.05,.02,-.07),(-.05,.02,-.13),.025,.025,KEK(),6)
def fogas(r,w,n,mat,M4,lyuk=.02):
    k=[]
    for i in range(n):
        a=2*math.pi*i/n;d=2*math.pi/n
        for q,rr in((-.30,r*.90),(-.17,r),(.17,r),(.30,r*.90)):k.append((math.cos(a+q*d)*rr,math.sin(a+q*d)*rr))
    ly=[[(math.cos(2*math.pi*j/24)*lyuk,math.sin(2*math.pi*j/24)*lyuk) for j in range(24)]]
    if r>.09:ly+=[[(math.cos(i*math.pi/3)*r*.58+math.cos(2*math.pi*j/16)*r*.15,math.sin(i*math.pi/3)*r*.58+math.sin(2*math.pi*j/16)*r*.15) for j in range(16)] for i in range(6)]
    lap(k,ly,w,mat,M4,fas=.002)
def valto():
    n=[(.075,.150),(.092,.133),(.108,.117),(.120,.105),(.131,.094),(.140,.085)]
    for sor,x,z in((0,0,0),(1,0,.226)):
        henger((x,-.40,z),(x,.42,z),.021,.021,ACEL(),24);henger((x,-.44,z),(x,-.40,z),.030,.030,ACEL(),8)
        for i,(a,b) in enumerate(n):
            r=(a,b)[sor];y=-.33+i*.115;fogas(r,.045,max(14,int(r*190)),[ACEL(),ARANY()][(i+sor)%5==2],T(x,y,z,ry=.07*i))
            forg([(.022,0),(.045,0),(.048,.008),(.048,.05),(.04,.058),(.022,.058)],ALU(),T(x,y+.108,z,rx=math.pi/2),40)
    doboz(0,.40,-.20,.36,.05,.62,ONT(),fas=.02);doboz(0,.40,-.235,.44,.07,.05,ALU(),fas=.01)
    for i in range(3): # kapcsolóvillák piros rúdon
        y=-.22+i*.23;doboz(-.16,y,.09,.03,.03,.20,PIR(),fas=.006);doboz(-.10,y,.09,.12,.014,.03,PIR(),fas=.004)
    henger((-.16,-.36,.27),(-.16,.42,.27),.012,.012,ACEL(),16)
def fek():
    B=T(rz=0);kor=lambda r,n=96:[(math.cos(2*math.pi*i/n)*r,math.sin(2*math.pi*i/n)*r) for i in range(n)]
    ly=[]
    for i in range(48):
        r=.145+.018*(i%4);a=i*2*math.pi/48;ly.append([(math.cos(a)*r+math.cos(j*math.pi/5)*.0045,math.sin(a)*r+math.sin(j*math.pi/5)*.0045) for j in range(10)])
    T1=pbr("tarcsa",(.36,.36,.37),.24,1,zaj=9)
    lap(kor(.215),[kor(.125)]+ly,.009,T1,T(0,-.018,0),fas=.001);lap(kor(.215),[kor(.125)]+ly,.009,T1,T(0,.009,0),fas=.001)
    for i in range(48):a=i*2*math.pi/48;henger((math.cos(a)*.13,0,math.sin(a)*.13),(math.cos(a+.10)*.212,0,math.sin(a+.10)*.212),.004,.004,ONT(),4)
    forg([(.034,.0),(.052,.0),(.085,.006),(.100,.02),(.104,.045),(.128,.047),(.128,.052),(.098,.052)],PIR(),T(0,.03,0,rx=math.pi/2))
    for i in range(10):a=i*math.pi/5;henger((math.cos(a)*.115,-.026,math.sin(a)*.115),(math.cos(a)*.115,-.018-.018,math.sin(a)*.115),.007,.007,ARANY(),6)
    for i in range(5):a=i*math.pi*2/5+.3;henger((math.cos(a)*.066,.03,math.sin(a)*.066),(math.cos(a)*.066,.012,math.sin(a)*.066),.009,.009,FEK(),12)
    def ivelt(r0,r1,a0,a1,y0,y1,mat,n=20,f=.006): # íves tömb: a féknyereg
        b=bmesh.new();s=[]
        for i in range(n+1):
            a=a0+(a1-a0)*i/n;k=min(1,min(i,n-i)/3*.35+.65);m=(r0+r1)/2;h=(r1-r0)/2*k;s.append([b.verts.new((math.cos(a)*(m+dr*h),y,math.sin(a)*(m+dr*h))) for dr,y in((-1,y0),(1,y0),(1,y1),(-1,y1))])
        for p,q in zip(s,s[1:]):
            for j in range(4):b.faces.new((p[j],p[(j+1)%4],q[(j+1)%4],q[j]))
        b.faces.new(s[0][::-1]);b.faces.new(s[-1]);bmesh.ops.recalc_face_normals(b,faces=b.faces);me=bpy.data.meshes.new("i");b.to_mesh(me);b.free();o=G.uj("i",me,mat);w=o.modifiers.new("b","BEVEL");w.width=f;w.segments=3;w.limit_method="ANGLE";return o
    SAR=pbr("nyereg",(.80,.50,.0),.30,.1,1)
    a0,a1=-.62,.62;ivelt(.135,.245,a0,a1,-.075,-.026,SAR);ivelt(.135,.245,a0,a1,.026,.075,SAR);ivelt(.222,.250,a0+.05,a1-.05,-.05,.05,SAR)
    for i in range(3):a=-.38+i*.38;forg([(0,0),(.022,0),(.025,-.004),(.025,-.012)],SAR,T(math.cos(a)*.187,-.080,math.sin(a)*.187,rx=math.pi/2),32)
def gumi():
    G.GUM=lambda:pbr("gumi",(.016,.016,.017),.62,zaj=90);G.FELNI=lambda:pbr("felni",(.05,.05,.055),.28,.9,.6);G.SARGA=lambda:pbr("sarga",(.95,.62,.0),.5);G.PIROS=PIR
    G.kerek((0,0,.35),"X",96)
def futomu():
    n=7.5;p=[(math.cos(i*.35)*.066,math.sin(i*.35)*.066,.02+.36*i/(n*18)) for i in range(int(n*18))];gorbe(p,.0085,PIR(),seg=6)
    forg([(.0,-.30),(.030,-.30),(.032,-.27),(.032,.06),(.036,.062),(.036,.075),(.0,.075)],ALU(),None,48);henger((0,0,.05),(0,0,.46),.0125,.0125,pbr("krom",(.9,.9,.9),.06,1),32)
    for z in(-.02,.005):forg([(.033,z),(.082,z),(.085,z+.004),(.085,z+.010),(.082,z+.014),(.033,z+.014)],[ARANY(),KEK()][z>0],None,18 if z<0 else 60)
    forg([(.0,.385),(.078,.385),(.082,.392),(.080,.402),(.05,.415),(.03,.44),(.0,.44)],ARANY(),None,60);forg([(.0,.452),(.09,.452),(.095,.458),(.095,.470),(.04,.486),(.0,.486)],ALU(),None,60)
    for i in range(3):a=i*2.094;csavar(math.cos(a)*.073,math.sin(a)*.073,.468,.009,.028)
    for i in range(22):z=-.26+i*.011;forg([(.031,z),(.0335,z+.003),(.031,z+.006)],ACEL(),None,40)
    forg([(.019,-.024),(.036,-.024),(.038,-.018),(.038,.018),(.036,.024),(.019,.024)],ACEL(),T(0,0,-.33,rx=math.pi/2),40);henger((0,-.03,-.33),(0,.03,-.33),.019,.019,FEK(),24)
    henger((.13,.0,-.24),(.13,.0,-.02),.026,.026,PIR(),36);forg([(0,0),(.028,0),(.028,.03),(.018,.036),(0,.036)],ALU(),T(.13,0,-.02),36);gorbe([(.0,0,-.29),(.06,0,-.31),(.12,0,-.30),(.13,0,-.24)],.008,ACEL());doboz(.075,0,-.10,.10,.012,.02,ALU());henger((.13,-.026,.0),(.13,-.036,.0),.010,.010,KEK(),12)
def aero():
    def szarny(c,x0,x1,vas,sz,M4,mat):
        pr=[]
        for i in range(25):u=1-i/24;pr.append((u*c,(5*vas*c*(.2969*u**.5-.126*u-.3516*u*u+.2843*u**3-.1015*u**4))*.55-.10*c*math.sin(math.pi*u)))
        for i in range(1,25):u=i/24;pr.append((u*c,-(5*vas*c*(.2969*u**.5-.126*u-.3516*u*u+.2843*u**3-.1015*u**4))-.10*c*math.sin(math.pi*u)))
        K=len(pr);N=24;v=[M4@Vector((x0+(x1-x0)*j/N,a,b-sz*(1-((j/N)*2-1)**2))) for j in range(N+1) for a,b in pr];f=[(j*K+i,j*K+(i+1)%K,(j+1)*K+(i+1)%K,(j+1)*K+i) for j in range(N) for i in range(K)]
        halo(v,f,mat,True)
    szarny(.34,-.82,.82,.10,.03,T(0,-.17,.36,rx=.10),KARB());szarny(.13,-.82,.82,.09,.03,T(0,.155,.445,rx=.55),PIR())
    for s in(-1,1):
        lap([(-.25,.24),(-.26,.47),(-.20,.52),(.24,.60),(.31,.58),(.30,.26),(.20,.20)],[],.012,KARB(),T(s*.826+.006,0,0,rz=math.pi/2),fas=.002)
        doboz(s*.834,.03,.44,.004,.34,.02,FEK())
        lap([(-.10,.02),(-.17,.30),(-.16,.44),(-.10,.50),(.02,.47),(.0,.44),(-.09,.45),(-.10,.33),(.05,.02)],[],.014,ALU(),T(s*.36+.007,.02,-.02,rz=math.pi/2),fas=.002);doboz(s*.36,.0,-.02,.10,.24,.02,ONT(),fas=.004)
        for y in(-.08,0,.08):csavar(s*.36+.03,y,.0,.010);csavar(s*.36-.03,y,.0,.010)
def suly(): # karbon versenyülés övvel
    U,V=28,40
    def pont(u,v): # u: szélesség -1..1, v: 0 az ülőlap eleje .. 1 a fejtámla teteje
        if v<.42:t=v/.42;y=-.24+.44*t;z=.10-.05*math.sin(t*math.pi)
        else:t=(v-.42)/.58;y=.20+.20*t+.03*math.sin(t*3);z=.10+.80*t
        w=.225-.03*math.sin(v*math.pi*1.1)
        if v>.78:w*=1-.42*((v-.78)/.22)**1.4
        if .60<v<.76:w*=1.10
        o=abs(u)**3.2;szel=.13*(1-.5*abs(v-.5)*2)*o+(.05*o if .58<v<.76 else 0)+(.07*o if v>.84 else 0)
        n=(0,.0,1) if v<.38 else(0,-1,.0) if v>.48 else(0,-(v-.38)/.1,1-(v-.38)/.1);return Vector((u*w,y+n[1]*szel*1.25,z+n[2]*szel*1.25))
    v=[pont(i/U*2-1,j/V) for j in range(V+1) for i in range(U+1)];f=[(j*(U+1)+i,j*(U+1)+i+1,(j+1)*(U+1)+i+1,(j+1)*(U+1)+i) for j in range(V) for i in range(U)]
    o=halo(v,f,KARB(),True);q=o.modifiers.new("s","SOLIDIFY");q.thickness=.014;q.offset=-1
    P=pbr("karpit",(.025,.025,.028),.9,zaj=140)
    def parna(u0,u1,v0,v1,vast,mat):
        n=14;w=[]
        for j in range(n+1):
            for i in range(n+1):
                a,b=i/n,j/n;p=pont(u0+(u1-u0)*a,v0+(v1-v0)*b);h=vast*(max(0,1-(2*a-1)**6)*max(0,1-(2*b-1)**6))**.5;vv=v0+(v1-v0)*b;w.append(p+Vector((0,0,h)) if vv<.40 else p+Vector((0,-h,0)))
        halo(w,[(j*(n+1)+i,j*(n+1)+i+1,(j+1)*(n+1)+i+1,(j+1)*(n+1)+i) for j in range(n) for i in range(n)],mat,True)
    parna(-.72,.72,.03,.36,.035,P);parna(-.62,.62,.47,.68,.03,P);parna(-.55,.55,.85,.96,.03,P)
    for s in(-1,1):
        def szalag(pts,sz=.026):
            w=[]
            for p in pts:w+=[Vector(p)+Vector((-sz,0,0)),Vector(p)+Vector((sz,0,0))]
            x=halo(w,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(pts)-1)],pbr("ov",(.55,.01,.01),.7,zaj=200),True);x.modifiers.new("b","SUBSURF").render_levels=2;m=x.modifiers.new("s","SOLIDIFY");m.thickness=.004
        szalag([(s*.075,.415,.76),(s*.075,.355,.74),(s*.072,.30,.60),(s*.06,.215,.40),(s*.035,.12,.22),(s*.02,.06,.185)])
    henger((0,.05,.17),(0,.035,.205),.036,.036,ALU(),32);henger((0,.034,.206),(0,.030,.213),.024,.024,PIR(),24)
    for s in(-1,1):doboz(s*.17,0,-.03,.03,.42,.05,ALU(),fas=.005)
KEPEK=dict(motor=((1.55,-2.0,1.35),(0,0,.10),52),turbo=((1.2,-2.0,.75),(0,.0,.0),62),valto=((-1.9,-1.75,1.0),(0,0,.08),56),fek=((.62,-2.1,.42),(.015,0,0),92),gumi=((-2.3,-1.35,.75),(0,0,.35),72),futomu=((.9,-2.2,.55),(.035,0,.09),62),aero=((-1.65,-2.5,1.25),(0,.02,.30),50),suly=((-1.25,-2.1,1.15),(0,.10,.42),56))
def kepek(mappa,nevek):
    os.makedirs(mappa,exist_ok=True)
    for n in nevek:
        G.tiszta();M.clear();s=bpy.context.scene;globals()[n]()
        w=s.world.node_tree.nodes["Background"];w.inputs[0].default_value=(.10,.11,.14,1);w.inputs[1].default_value=.8
        for o in list(s.collection.objects):
            if o.type=="LIGHT":bpy.data.objects.remove(o)
        hely,cel,fok=KEPEK[n];cel=Vector(cel)
        for p,sz,e,c in(((-1.4,-1.6,2.4),(1.8,.5),70,(1,1,1)),((2.2,-.4,1.2),(.4,2.),55,(1,.93,.86)),((-2.2,.9,.9),(.35,2.),75,(1,.10,.06)),((.3,1.9,2.0),(2.,.4),70,(.75,.86,1)),((0,-2.6,-.6),(2.,.3),10,(1,1,1))):
            l=bpy.data.lights.new("a","AREA");l.shape="RECTANGLE";l.size,l.size_y=sz;l.energy=e;l.color=c;o=bpy.data.objects.new("a",l);s.collection.objects.link(o);o.location=cel+Vector(p);o.rotation_euler=(-Vector(p)).to_track_quat("-Z","Y").to_euler()
        c=bpy.data.cameras.new("k");c.lens=fok*1.35;k=bpy.data.objects.new("k",c);s.collection.objects.link(k);s.camera=k;k.location=cel+(Vector(hely)-cel);k.rotation_euler=(cel-k.location).to_track_quat("-Z","Y").to_euler()
        # a képkivágás a tárgy tényleges méretéhez igazodik
        r=s.render;r.resolution_x,r.resolution_y=480,320;r.film_transparent=True;r.image_settings.file_format="WEBP";r.image_settings.color_mode="RGBA";r.image_settings.quality=88;s.cycles.samples=int(os.environ.get("MINTA","96"))
        bpy.ops.object.select_all(action="DESELECT")
        for o in G.OB:o.select_set(True)
        bpy.context.view_layer.update();keret(k,c)
        s.cycles.use_denoising=True;s.view_settings.view_transform="AgX";s.view_settings.look="AgX - Medium High Contrast";r.filepath=os.path.join(mappa,n+".webp");bpy.ops.render.render(write_still=True);print("KÉP",n,os.path.getsize(r.filepath)//1024,"KB",flush=True)
def keret(k,c): # a kamera középre és a megfelelő távolságra áll
    dg=bpy.context.evaluated_depsgraph_get();inv=k.matrix_world.inverted();P=[]
    for o in G.OB:e=o.evaluated_get(dg);P+=[inv@(o.matrix_world@Vector(b)) for b in e.bound_box]
    tx=c.sensor_width/2/c.lens;ty=tx*320/480
    x0=min(p.x/-p.z for p in P);x1=max(p.x/-p.z for p in P);y0=min(p.y/-p.z for p in P);y1=max(p.y/-p.z for p in P)
    c.shift_x=(x0+x1)/2/(2*tx);c.shift_y=(y0+y1)/2/(2*tx);c.lens*=min(2*tx/(x1-x0),2*ty/(y1-y0))*.97
    f=c.lens/(c.sensor_width/2/tx);c.shift_x*=f;c.shift_y*=f
# ---------- a helyiség ----------
def szoba(ki):
    G.tiszta();M.clear();s=bpy.context.scene;w=s.world.node_tree.nodes["Background"];w.inputs[0].default_value=(.05,.06,.09,1);w.inputs[1].default_value=.35
    for o in list(s.collection.objects):
        if o.type=="LIGHT":bpy.data.objects.remove(o)
    PAD=pbr("padlo",(.055,.058,.064),.5,zaj=3);FAL=pbr("fal",(.045,.048,.055),.7,zaj=6);PAN=pbr("panel",(.022,.024,.028),.45);FEH=pbr("ledfeher",(1,.97,.92),1,er=9);NEO=pbr("neon",(1,.03,.02),1,er=10);VON=pbr("vonal",(.55,.02,.015),.5);SZU=pbr("szurkevonal",(.30,.31,.33),.5);INOX=pbr("inox",(.5,.5,.52),.3)
    X,Y,Z=8.,5.2,5.
    doboz(0,-.6,-.05,2*X,2*Y+1.2,.05,PAD).name="padlo"
    kor=lambda r,n=80:[(math.cos(2*math.pi*i/n)*r,math.sin(2*math.pi*i/n)*r) for i in range(n)]
    L=Matrix.Rotation(-math.pi/2,4,"X")
    lap(kor(3.25),[kor(3.17)],.004,VON,T(0,0,.001)@L);lap(kor(3.05),[kor(3.03)],.004,SZU,T(0,0,.001)@L)
    for x in(-5.0,5.0):doboz(x,-.6,0,.07,2*Y+1.2,.004,SZU)
    for i in range(36):a=i*math.pi/18;doboz(math.cos(a)*3.40,math.sin(a)*3.40,0,.14 if i%3 else .26,.022,.004,SZU,rz=a)
    doboz(0,Y+.1,0,2*X,.2,Z,FAL)
    for sx in(-1,1):doboz(sx*(X+.1),-.6,0,.2,2*Y+1.2,Z,FAL)
    for i in range(8): # hátfal: táblás burkolat résekkel, közte vörös fénycsík
        x=-X+1+i*2.0;doboz(x,Y-.05,.95,1.94,.10,2.75,PAN,fas=.02)
        doboz(x,Y-.03,3.80,1.94,.10,1.10,PAN,fas=.02)
    doboz(0,Y-.09,3.735,2*X,.05,.035,NEO);doboz(0,Y-.09,.90,2*X,.05,.03,NEO)
    for sx in(-1,1):
        for i in range(5):y=-5.0+i*2.2;doboz(sx*(X-.05),y+.5,.6,.10,2.1,3.1,PAN,fas=.02)
        doboz(sx*(X-.09),-.6,3.80,.05,2*Y+1.2,.035,NEO)
    # felirat a hátfalon; a betűk külön, tiszta #FF0000 anyaggal kerülnek a játékba (a falba csak a fényük sül). A kos háttér nélküli képét a lib/studio.js teszi a falra.
    irat("HENRISLABS",.86,.95,2.38,pbr("betuk",(1,0,0),1,er=5),T(0,Y-.16,0),vast=.06,koz=1.04);irat("RACING TEAM  //  GARAGE 27",.20,.98,2.02,pbr("betu2",(.92,.93,.95),1,er=1.6),T(0,Y-.16,0),vast=.03,bt="Inter-Bold.otf",koz=1.25)
    # szerszámos szekrénysor pulttal, monitorral, lyukacsos fallal
    for i in range(6):
        x=1.75+i*.98;doboz(x,Y-.48,.08,.95,.72,.82,PIR(),fas=.012);doboz(x,Y-.48,0,.90,.62,.08,FEK())
        for j in range(5):doboz(x,Y-.845,.12+j*.152,.87,.018,.135,PIR(),fas=.006);doboz(x,Y-.862,.215+j*.152,.62,.02,.018,INOX)
    doboz(4.2,Y-.48,.90,5.95,.80,.045,INOX,fas=.008)
    for x,b in((2.3,.95),(3.45,.95)):
        doboz(x,Y-.33,1.12,b,.05,.58,FEK(),fas=.01);doboz(x,Y-.36,1.15,b-.05,.01,.52,pbr("kepernyo",(.02,.10,.16),1,er=1.2));doboz(x,Y-.33,.945,.06,.06,.18,FEK())
        for i in range(14):h=.05+.30*abs(math.sin(i*1.7+x));doboz(x-.40+i*.061,Y-.368,1.18,.035,.006,h,pbr("graf",(1,.16,.05) if i%4 else (.1,.8,1),1,er=2.5))
    for i in range(9):x=4.5+i*.29;henger((x,Y-.17,1.35+.12*(i%3)),(x,Y-.17,1.95),.022,.022,[INOX,PIR(),ACEL()][i%3],8);doboz(x,Y-.17,1.93,.07,.03,.10,INOX)
    for i in range(4):doboz(5.0+i*.45,Y-.48,.945,.30,.30,.12+.05*(i%2),[FEK(),PIR()][i%2],fas=.02)
    # gumiállvány a hátfal bal oldalán
    G.GUM=lambda:pbr("gumi",(.022,.022,.024),.7);G.FELNI=lambda:pbr("felni",(.22,.22,.24),.35);G.SARGA=lambda:pbr("sarga",(.85,.55,0),.6);G.PIROS=PIR
    for z in(.18,1.02,1.86):
        for y in(Y-.95,Y-.35):cso([(-7.7,y,z),(-5.95,y,z)],.022,INOX,8)
        if z<1.8:
            for i in range(5):G.kerek((-7.45+i*.35,Y-.65,z+.37),"X",28)
    for x in(-7.75,-5.9):
        for y in(Y-.95,Y-.35):cso([(x,y,0),(x,y,1.95)],.022,INOX,8)
    for x,y in((-7.2,1.7),(-7.2,.85)):
        for i in range(4):G.kerek((x,y,.175+i*.34),"Z",28)
    t=len(G.OB);motor();mozgat(t,T(6.6,2.1,.92,rz=1.1)) # motor állványon
    for a,b in(((6.3,1.8),(6.3,2.4)),((6.9,1.8),(6.9,2.4))):cso([(*a,.0),(*a,.75),(*b,.75),(*b,0)],.025,PIR(),8)
    t=len(G.OB);G.kerekkocsi();mozgat(t,T(7.0,-.6,0,rz=.35))
    # mennyezet: rácsos tartó és hatszöges ledek
    doboz(0,-.6,Z,2*X,2*Y+1.2,.1,pbr("menny",(.012,.013,.016),.9))
    for y in(-4.,-.2,3.6):
        for d in(-.18,.18):cso([(-X,y+d,Z-.35),(X,y+d,Z-.35)],.03,MATT(),6)
        cso([(-X,y,Z-.08),(X,y,Z-.08)],.03,MATT(),6)
        for i in range(20):x=-X+.4+i*.8;cso([(x,y-.18,Z-.35),(x+.4,y,Z-.08),(x+.8,y+.18,Z-.35)],.014,MATT(),5)
    R=1.02
    for q in range(-3,4):
        for r in range(-1,2):
            cx=q*R*1.5;cy=(r+(q%2)*.5)*R*math.sqrt(3)
            for j in range(3):a=j*math.pi/3;b=a+math.pi/3;p1=(cx+math.cos(a)*R,cy+math.sin(a)*R);p2=(cx+math.cos(b)*R,cy+math.sin(b)*R);m=((p1[0]+p2[0])/2,(p1[1]+p2[1])/2);doboz(m[0],m[1],Z-.52,R*.94,.055,.03,FEH,rz=math.atan2(p2[1]-p1[1],p2[0]-p1[0]))
    for x,z,e,c in((0,3.6,60,(1,.9,.8)),(-4.4,4.2,40,(1,.85,.75)),(4.2,3.2,45,(1,.95,.9))): # falmosó fények
        l=bpy.data.lights.new("a","AREA");l.shape="RECTANGLE";l.size=2.6;l.size_y=.2;l.energy=e;l.color=c;o=bpy.data.objects.new("a",l);s.collection.objects.link(o);o.location=(x,Y-1.1,4.5);o.rotation_euler=(.35,0,0)
    if os.environ.get("NEZO"): # gyors ellenőrző kép
        c=bpy.data.cameras.new("k");c.lens=24;k=bpy.data.objects.new("k",c);s.collection.objects.link(k);s.camera=k;k.location=(-3.2,-6.,1.7);k.rotation_euler=(Vector((0,1.5,1.5))-k.location).to_track_quat("-Z","Y").to_euler();s.render.resolution_x,s.render.resolution_y=960,540;s.cycles.samples=48;s.cycles.use_denoising=True;s.render.filepath=os.environ["NEZO"];bpy.ops.render.render(write_still=True);return
    bpy.ops.object.select_all(action="DESELECT");pad=G.OB[0]
    egyeb=[o for o in G.OB if o!=pad and o.data.materials[0].name not in("vonal","szurkevonal","betuk")];jel=[o for o in G.OB if o.data.materials[0].name in("vonal","szurkevonal")];betuk=[o for o in G.OB if o.data.materials[0].name=="betuk"]
    def egy(l,n):
        bpy.ops.object.select_all(action="DESELECT")
        for o in l:o.select_set(True)
        bpy.context.view_layer.objects.active=l[0]
        bpy.ops.object.convert(target="MESH")
        if len(l)>1:bpy.ops.object.join()
        o=bpy.context.view_layer.objects.active;o.name=o.data.name=n;return o
    b=bmesh.new();b.from_mesh(pad.data);bmesh.ops.delete(b,geom=[f for f in b.faces if f.normal.z<.5],context="FACES");b.to_mesh(pad.data);b.free()
    def sut(a,S,minta=110,kepnev="muhely"):
        bpy.ops.object.select_all(action="DESELECT");a.select_set(True);bpy.context.view_layer.objects.active=a
        u=a.data.uv_layers.new(name="bake");a.data.uv_layers.active=u
        bpy.ops.object.mode_set(mode="EDIT");bpy.ops.mesh.select_all(action="SELECT");bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.0012,area_weight=0);bpy.ops.object.mode_set(mode="OBJECT")
        im=bpy.data.images.new(kepnev,S,S,alpha=False,float_buffer=False);im.colorspace_settings.name="sRGB"
        for m in a.data.materials:n=m.node_tree.nodes.new("ShaderNodeTexImage");n.image=im;m.node_tree.nodes.active=n
        s.cycles.samples=minta;s.cycles.use_denoising=True;s.render.bake.margin=5;bpy.ops.object.bake(type="COMBINED",use_clear=True);im.pack();return im
    def vegleg(a,im,n):
        q=bpy.data.materials.new(n);q.use_nodes=True;b=q.node_tree.nodes["Principled BSDF"];t=q.node_tree.nodes.new("ShaderNodeTexImage");t.image=im;q.node_tree.links.new(t.outputs[0],b.inputs["Base Color"]);a.data.materials.clear();a.data.materials.append(q)
        for l in[l.name for l in a.data.uv_layers if l.name!="bake"]:a.data.uv_layers.remove(a.data.uv_layers[l])
    fal=egy(egyeb,"muhely");sik=pad
    # a padlóra festett jelek a padló képébe sülnek: felülről, a jelekkel együtt
    I1=sut(fal,int(os.environ.get("S","2048")))
    j=egy(jel,"jelek");bpy.ops.object.select_all(action="DESELECT");j.select_set(True);sik.select_set(True);bpy.context.view_layer.objects.active=sik
    u=sik.data.uv_layers.new(name="bake");sik.data.uv_layers.active=u
    for l in sik.data.loops:c=sik.data.vertices[l.vertex_index].co;u.data[l.index].uv=((c.x+X)/(2*X),(c.y+Y+1.2)/(2*Y+1.2))
    ala=sik.copy();ala.data=sik.data.copy();s.collection.objects.link(ala);ala.select_set(True);sik.data.transform(Matrix.Translation((0,0,.02)))
    im=bpy.data.images.new("padlo",1024,1024,alpha=False);q=bpy.data.materials.new("padlocel");q.use_nodes=True;n=q.node_tree.nodes.new("ShaderNodeTexImage");n.image=im;q.node_tree.nodes.active=n;sik.data.materials.clear();sik.data.materials.append(q)
    sik.visible_diffuse=sik.visible_shadow=sik.visible_glossy=False;bk=s.render.bake;bk.use_selected_to_active=True;bk.max_ray_distance=.1;bk.cage_extrusion=.01;s.cycles.samples=110;bpy.ops.object.bake(type="COMBINED",use_clear=True);im.pack()
    vegleg(fal,I1,"muhely");vegleg(sik,im,"padlo");sik.data.transform(Matrix.Translation((0,0,-.02)));sik.name="padlo";bt=egy(betuk,"betuk")
    bpy.ops.object.select_all(action="DESELECT");fal.select_set(True);sik.select_set(True);bt.select_set(True)
    bpy.ops.export_scene.gltf(filepath=ki,export_format="GLB",use_selection=True,export_image_format="WEBP",export_image_quality=82,export_yup=True,export_normals=False,export_apply=True);print("SZOBA",os.path.getsize(ki)//1024,"KB",len(fal.data.polygons),"lap",flush=True)
if __name__=="__main__":
    if sys.argv[1]=="szoba":szoba(sys.argv[2])
    else:kepek(sys.argv[2],sys.argv[3:] or list(KEPEK))
