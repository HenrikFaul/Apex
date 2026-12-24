"""Szerelő és pályabíró alakok Blenderben (bpy). Használat: python garda_emberek.py <emberi adatok> <kimenet> [szerelo|biro ...]
Emberi alaptest és csontsúlyok: MakeHuman / MPFB2 base mesh, CC0 1.0 (3dobjs/base.obj, targets/macrodetails, rigs/standard; a PyPI "anny" csomagban is benne van).
Menet: férfi alaptest -> ruhaszimulációval gyűrődő overall -> ritkított háló közös képpel (szín, domborzat, érdesség) és 22 csonttal -> GLB."""
import bpy,bmesh,math,os,sys,json,gzip
import numpy as np
from mathutils import Vector,Matrix,kdtree
from PIL import Image,ImageDraw,ImageFont
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
ADAT,KI=sys.argv[1:3];GYOK=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","..");S=1024;rg=np.random.default_rng(5)
CS=["pelvis","spine_01","spine_02","spine_03","neck_01","head"]+[n+o for o in("_l","_r") for n in("clavicle","upperarm","lowerarm","hand","thigh","calf","foot","ball")]
# ---------- alaptest ----------
V=[];F={};g=""
for l in open(ADAT+"/3dobjs/base.obj"):
    if l.startswith("v "):V.append([float(x) for x in l.split()[1:4]])
    elif l.startswith("g "):g=l.split()[1]
    elif l.startswith("f "):F.setdefault(g,[]).append([int(p.split("/")[0])-1 for p in l.split()[1:]])
V=np.array(V)
def cel(n,w):
    for l in gzip.open(ADAT+"/targets/macrodetails/"+n+".target.gz","rt"):
        if l[:1].isdigit():i,x,y,z=l.split();V[int(i)]+=w*np.array([float(x),float(y),float(z)])
cel("caucasian-male-young",1);cel("universal-male-young-averagemuscle-averageweight",1);cel("proportions/male-young-averagemuscle-averageweight-idealproportions",.7);cel("height/male-young-averagemuscle-averageweight-maxheight",.22)
V=np.stack([V[:,0],-V[:,2],V[:,1]],1)*.1;test=np.unique([i for f in F["body"] for i in f]);V[:,2]-=V[test,2].min();V*=1.80/V[test,2].max()
rig=json.load(open(ADAT+"/rigs/standard/rig.game_engine.json"));sul=json.load(open(ADAT+"/rigs/standard/weights.game_engine.json"))["weights"]
def pont(d):
    if d["strategy"]=="CUBE":return V[np.unique([i for f in F[d["cube_name"]] for i in f])].mean(0)
    if d["strategy"]=="MEAN":return V[d["vertex_indices"]].mean(0)
    return V[d.get("vertex_index",0)]
J={n:(pont(b["head"]),pont(b["tail"])) for n,b in rig.items()}
def suly(n):
    w=np.zeros(len(V))
    for i,x in sul[n]:w[i]=x
    return w
def forg(ax,a):ax=ax/np.linalg.norm(ax);K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);return np.eye(3)+math.sin(a)*K+(1-math.cos(a))*K@K
# ujjak laza markolásba
for o in("l","r"):
    ax=J["pinky_01_"+o][0]-J["index_01_"+o][0]
    for u in("index","middle","ring","pinky","thumb"):
        a=ax if u!="thumb" else np.cross(ax,J["thumb_01_"+o][1]-J["thumb_01_"+o][0]);sz=(.62,.95,.60) if u!="thumb" else (.10,.35,.35);h=[J[f"{u}_0{k}_{o}"][0] for k in(1,2,3)];v=J[f"{u}_03_{o}"][1]
        el=1 if abs((forg(ax,.8)@(v-h[0])+h[0])[0])<abs(v[0]) else -1
        if u=="thumb":a=ax;el=el*.6
        M=np.eye(4);W=[suly(f"{u}_0{k}_{o}") for k in(1,2,3)];uj=V.copy()
        for k in range(3):
            T=np.eye(4);T[:3,:3]=forg(a,sz[k]*el);T[:3,3]=h[k]-T[:3,:3]@h[k];M=M@T;uj+=W[k][:,None]*((V@M[:3,:3].T+M[:3,3])-V)
        V=uj
W=np.zeros((len(V),len(CS)))
for n in sul:
    b=n if n in CS else("pelvis" if n=="Root" else "hand_"+n[-1]);W[:,CS.index(b)]+=suly(n)
JB={n:J[n] for n in CS};lab={o:J["foot_"+o][0] for o in "lr"};csuklo={o:J["hand_"+o][0] for o in "lr"};kony={o:J["lowerarm_"+o][0] for o in "lr"}
az=(lab["l"][2]+lab["r"][2])/2;print("csontok ok, boka",round(az,3),"csukló",csuklo["l"].round(3),flush=True)
tk=kdtree.KDTree(len(V))
for i in np.unique([i for k in("body","helper-tights") for f in F[k] for i in f]):tk.insert(V[i],int(i))
tk.balance()
def sulyok(P,fej=None):
    o=np.zeros((len(P),len(CS)))
    for q,p in enumerate(P):
        l=tk.find_n(p,5);d=np.array([1/(x[2]+.004)**2 for x in l]);o[q]=(W[[x[1] for x in l]]*d[:,None]).sum(0)
    if fej is not None:o[fej]=0;o[fej,CS.index("head")]=1
    k=np.argsort(-o,1)[:,4:];np.put_along_axis(o,k,0,1);return o/np.maximum(o.sum(1,keepdims=True),1e-9)
# ---------- segédek ----------
def tiszta():
    bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;s.render.engine="CYCLES";s.cycles.device="CPU";s.cycles.samples=20;s.cycles.use_denoising=False
    w=bpy.data.worlds.new("w");s.world=w;w.use_nodes=True;b=w.node_tree.nodes["Background"];b.inputs[0].default_value=(1,1,1,1);b.inputs[1].default_value=.95
    l=bpy.data.lights.new("n","SUN");l.energy=.55;l.angle=.7;o=bpy.data.objects.new("n",l);s.collection.objects.link(o);o.rotation_euler=(.35,.15,0);s.view_settings.view_transform="Standard"
def halo(n,v,f,sima=True):
    ix=np.unique([i for q in f for i in q]);m={int(i):k for k,i in enumerate(ix)};me=bpy.data.meshes.new(n);me.from_pydata([tuple(p) for p in v[ix]],[],[[m[i] for i in q] for q in f]);me.update()
    for p in me.polygons:p.use_smooth=sima
    o=bpy.data.objects.new(n,me);bpy.context.scene.collection.objects.link(o);return o
def P(o):a=np.zeros(len(o.data.vertices)*3);o.data.vertices.foreach_get("co",a);return a.reshape(-1,3)
def N(o):a=np.zeros(len(o.data.vertices)*3);o.data.vertices.foreach_get("normal",a);return a.reshape(-1,3)
def be(o,v):o.data.vertices.foreach_set("co",np.asarray(v,float).ravel());o.data.update()
def akt(o):bpy.ops.object.select_all(action="DESELECT");o.select_set(True);bpy.context.view_layer.objects.active=o
def alk(o):
    akt(o)
    for m in list(o.modifiers):bpy.ops.object.modifier_apply(modifier=m.name)
def finom(o,k):m=o.modifiers.new("s","SUBSURF");m.levels=m.render_levels=k;alk(o);return o
def kifele(o):bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bm.to_mesh(o.data);bm.free();o.data.update();return o
def masol(o,n):q=o.copy();q.data=o.data.copy();q.name=n;bpy.context.scene.collection.objects.link(q);return q
def ritkit(o,t):
    bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.triangulate(bm,faces=bm.faces[:]);bm.to_mesh(o.data);bm.free();m=o.modifiers.new("d","DECIMATE");m.ratio=min(1,t/len(o.data.polygons));m.use_symmetry=False;alk(o);return o
def smo(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def teng(P_,a,b):d=b-a;L=np.linalg.norm(d);d=d/L;t=(P_-a)@d;return t/L,P_-a-t[:,None]*d       # hely a csont mentén, és a rá merőleges vektor
def lathe(n,pr,seg,c,forma=None):
    v=[];f=[];K=len(pr)
    for j in range(seg):
        a=2*math.pi*j/seg
        for r,z in pr:v.append([math.cos(a)*r,math.sin(a)*r,z])
    for j in range(seg):
        for i in range(K-1):q=(j+1)%seg;f.append([j*K+i,q*K+i,q*K+i+1,j*K+i+1])
    v=np.array(v);v=forma(v) if forma else v;return kifele(halo(n,v+np.array(c),f))
def doboz(n,c,m,rot=None):
    x,y,z=[q/2 for q in m];v=np.array([[a*x,b*y,d*z] for a in(-1,1) for b in(-1,1) for d in(-1,1)]);v=v@rot.T if rot is not None else v
    return kifele(halo(n,v+np.array(c),[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]],False))
# ---------- ruha ----------
def ruha(shrink,off):
    t=F["helper-tights"];zok=lambda f:all(V[i][2]>az+.045 for i in f)
    def kez(f):
        c=V[f].mean(0);o="l" if c[0]>0 else "r";return abs(c[0])>abs(kony[o][0]) and teng(V[f],kony[o],csuklo[o])[0].mean()>1.0
    r=halo("ruha",V,[f for f in t if zok(f) and not kez(f)]);b=halo("alap",V,t);be(r,P(r)+N(r)*off);finom(r,1)
    p=P(r);h=np.zeros(len(p));bm=bmesh.new();bm.from_mesh(r.data);bm.verts.ensure_lookup_table()
    for v in bm.verts:
        if v.is_boundary:h[v.index]=1
    bm.free();dz=np.abs(p[:,2]-J["spine_01"][0][2]-.01);h=np.maximum(h,.9*(1-smo(.012,.03,dz))*(np.abs(p[:,0])<.25));g=r.vertex_groups.new(name="pin")
    for i in np.nonzero(h>0)[0]:g.add([int(i)],float(h[i]),"REPLACE")
    b.modifiers.new("c","COLLISION");b.collision.thickness_outer=.004;b.collision.cloth_friction=12
    m=r.modifiers.new("c","CLOTH");s=m.settings;s.quality=6;s.mass=.20;s.air_damping=4;s.tension_stiffness=s.compression_stiffness=20;s.shear_stiffness=7;s.bending_stiffness=.12;s.vertex_group_mass="pin";s.pin_stiffness=1;s.shrink_min=shrink;m.collision_settings.collision_quality=3;m.collision_settings.distance_min=.004
    for f in range(1,34):bpy.context.scene.frame_set(f)
    alk(r);bpy.data.objects.remove(b);bpy.context.scene.frame_set(1);m=r.modifiers.new("l","SMOOTH");m.factor=.25;m.iterations=1;alk(r);print("ruha kész",len(r.data.polygons),flush=True);return r
def cipo():
    o=halo("cipo",V,[f for f in F["helper-tights"] if all(V[i][2]<az+.105 for i in f)]);p=P(o)+N(o)*(.007+.004*(P(o)[:,2:]>az));z=p[:,2];al=z<.030;p[al,2]=-.022+np.clip(z[al],0,1)*.35;ki=N(o)*np.array([1,1,0]);p+=ki*(1-smo(.02,.05,z))[:,None]*.006;be(o,p);finom(o,2);return o
def kesztyu():
    l=[]
    for f in F["body"]:
        c=V[f].mean(0);o="l" if c[0]>0 else "r"
        if abs(c[0])>abs(kony[o][0]) and teng(V[f],kony[o],csuklo[o])[0].mean()>.90:l.append(f)
    o=halo("kesztyu",V,l);p=P(o);n=N(o);t=np.where(p[:,0]>0,teng(p,kony["l"],csuklo["l"])[0],teng(p,kony["r"],csuklo["r"])[0]);be(o,p+n*(.0035+.013*(1-smo(.95,1.08,t)))[:,None]);finom(o,1);return o
def fejres(nyak):
    k=[CS.index("head"),CS.index("neck_01")];w=W[:,k].sum(1);o=halo("fej",V,[f for f in F["body"] if w[f].mean()>(.5 if not nyak else .35) and (not nyak or V[f].mean(0)[2]<J["head"][0][2]+.03)]);return o
# ---------- kép ----------
def raszter(o,A):
    me=o.data;me.calc_loop_triangles();uv=me.uv_layers["bake"].data;ki={k:np.zeros((S,S,a.shape[1])) for k,a in A.items()};M=np.zeros((S,S),bool)
    for t in me.loop_triangles:
        q=np.array([uv[l].uv for l in t.loops])*S;a,b,c=q;d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
        if abs(d)<1e-9:continue
        x0,y0=np.maximum(np.floor(q.min(0)-1).astype(int),0);x1,y1=np.minimum(np.ceil(q.max(0)+1).astype(int),S);X,Y=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5)
        u=((X-a[0])*(c[1]-a[1])-(c[0]-a[0])*(Y-a[1]))/d;v=((b[0]-a[0])*(Y-a[1])-(X-a[0])*(b[1]-a[1]))/d;be_=(u>-.02)&(v>-.02)&(u+v<1.02)
        if not be_.any():continue
        yy,xx=np.nonzero(be_);u,v=u[be_],v[be_];M[yy+y0,xx+x0]=1
        for k,at in A.items():f=at[list(t.vertices)];ki[k][yy+y0,xx+x0]=f[0]*(1-u-v)[:,None]+f[1]*u[:,None]+f[2]*v[:,None]
    return ki,M
def szeles(k,M,n=10):
    k=k.copy();M=M.copy()
    for _ in range(n):
        for d,a in((1,0),(-1,0),(1,1),(-1,1)):
            m=np.roll(M,d,a)&~M;k[m]=np.roll(k,d,a)[m];M|=m
    return k
def kepbe(n,a,szin=True):
    im=bpy.data.images.new(n,S,S,alpha=False);im.colorspace_settings.name="sRGB" if szin else "Non-Color";b=np.ones((S,S,4),np.float32);b[...,:3]=np.clip(a,0,1) if a.ndim==3 else np.clip(a,0,1)[...,None];im.pixels.foreach_set(b.ravel());im.pack();return im
def felirat(t,w,h,bt="Inter-ExtraBoldItalic.otf"):
    im=Image.new("L",(w,h));d=ImageDraw.Draw(im);m=h
    while m>8:
        f=ImageFont.truetype("/usr/share/fonts/opentype/inter/"+bt,m);b=d.textbbox((0,0),t,font=f)
        if b[2]-b[0]<w*.97 and b[3]-b[1]<h*.94:break
        m-=2
    d.text(((w-b[2]-b[0])/2,(h-b[3]-b[1])/2),t,fill=255,font=f);return np.asarray(im)/255.
def belyeg(kep,p,x0,z0,w,h,tuk):        # síkvetítés: az x0,z0 középre w*h méteres kép; tuk = -1: hátulról olvasható
    u=(p[...,0]-x0)*tuk/w+.5;v=.5-(p[...,2]-z0)/h;be_=(u>0)&(u<1)&(v>0)&(v<1);H,B=kep.shape[:2];o=np.zeros(p.shape[:2]+kep.shape[2:]);o[be_]=kep[np.clip((v[be_]*H).astype(int),0,H-1),np.clip((u[be_]*B).astype(int),0,B-1)];return o
def zajkep(k):
    a=rg.random((k,k));im=Image.fromarray((a*255).astype(np.uint8)).resize((S,S),Image.BICUBIC);return np.asarray(im)/255.
def srgb(c):c=np.clip(c,0,1);return np.where(c<.0031308,c*12.92,1.055*c**(1/2.4)-.055)
C=lambda *a:np.array(a,float)
def szinez(tip,p,n,r,W_,kar):          # p: nyugalmi hely, n: normál, r: rész, kar: kar/láb súlyok
    x,y,z=p[...,0],p[...,1],p[...,2];c=np.zeros(p.shape)+.03;ro=np.full(x.shape,.86);ax=np.abs(x);e=lambda a,b,q:smo(a,b,q);kk=lambda m,sz:None
    def fest(m,sz,rr=None):
        nonlocal c,ro
        c=c*(1-m[...,None])+np.asarray(sz)*m[...,None]
        if rr is not None:ro=ro*(1-m)+rr*m
    karok,labak=kar[...,0],kar[...,1];ov=(r==0);torzs=ov&(karok<.5);kr=ov&(karok>=.5);o=np.sign(x)
    # csík a végtagok külső oldalán: a csontra merőleges irány és a kifelé irány szöge
    def savv(a,b,ki_):
        q=p.reshape(-1,3).copy();q[:,0]=np.abs(q[:,0]);t,m=teng(q,a,b);m/=np.linalg.norm(m,axis=1,keepdims=True)+1e-9;return (m@ki_).reshape(x.shape),t.reshape(x.shape)
    bl=lambda n:JB[n+"_l"][0]*np.array([np.sign(JB[n+"_l"][0][0]),1,1]);v1,t1=savv(bl("thigh"),bl("foot"),C(1,0,0));kd=bl("hand")-bl("upperarm");kd/=np.linalg.norm(kd);fel=C(0,0,1)-kd*kd[2];fel/=np.linalg.norm(fel);v2,t2=savv(bl("upperarm"),bl("hand"),fel)
    zd=J["spine_01"][0][2]+.01;zv=J["upperarm_l"][0][2];lab_=ov&(z<zd-.14)
    if tip=="szerelo":
        fek,pir,feh,szu=C(.026,.027,.030),C(.52,.016,.022),C(.78,.78,.76),C(.12,.122,.13);fest(ov*1.,fek)
        s=np.where(lab_,v1,-1);fest(ov*lab_*e(.82,.835,s),feh);fest(ov*lab_*e(.86,.875,s),pir)
        s=np.where(kr,v2,-1);fest(kr*e(.60,.615,s),feh);fest(kr*e(.65,.665,s),pir)
        vv=zv-.045+.5*np.maximum(0,ax-.02)*(y<0)-.10*(y<0);fest(torzs*e(vv-.008,vv-.005,z),feh);fest(torzs*e(vv,vv+.003,z),pir)          # vállrész
        ol=torzs&(z>zd)&(z<zv-.12);fest(ol*e(.135,.139,ax)*e(.9,.75,np.abs(n[...,1]))*.0,pir)
        fest(torzs*(y<0)*e(.0045,.003,ax)*(z>zd-.10),szu,.4)                                                                              # cipzár
        nev=C(1.,0,0);t=felirat("HENRISLABS",900,150);fest(torzs*(n[...,1]<-.2)*belyeg(t,p,.0,zv-.155,.215,.036,1),nev);fest(torzs*(n[...,1]>.2)*belyeg(t,p,0,zv-.318,.27,.046,-1),nev)
        k=np.asarray(Image.open(GYOK+"/assets/team/kos.webp").convert("RGBA"))/255.;b=belyeg(k,p,0,zv-.190,.285,.19,-1);fest(torzs*(n[...,1]>.2)*b[...,3],(b[...,:3]**2.2)*1.25+.02)
        fest(kr*(t2>.30)*(t2<.37)*e(.75,.6,v2)*0.,feh)
        for q in "lr":kp=J["calf_"+q][0];d=np.hypot((x-kp[0])/.066,(z-kp[2]-.004)/.088);fest(ov*(n[...,1]<.1)*e(1,.95,d),szu*.62,.7)
        fest(ov*e(.024,.021,np.abs(z-zd)),C(.012,.012,.013),.5);fest(ov*e(.024,.021,np.abs(z-zd))*e(.026,.024,ax)*(y<0),C(.42,.42,.43),.35)      # öv, csat
        fest((r==1)*1.,C(.022,.022,.024),.55);fest((r==1)*e(.004,.0,z),C(.55,.54,.52),.8);fest((r==1)*e(.02,.018,np.abs(z-az-.03)),pir,.6)
        fest((r==2)*1.,C(.03,.03,.033),.8);kn=(r==2)&(n[...,2]>.15);fest(kn*1.,pir*.9);fest((r==3)*1.,C(.02,.02,.022))
        h=r==4;fest(h*1.,C(.018,.018,.021),.22);q=np.abs(x);fest(h*e(.050,.048,q)*(z>J["head"][0][2]+.12),pir,.22);fest(h*e(.050,.052,q)*e(.057,.055,q)*(z>J["head"][0][2]+.12),feh,.22);fest(h*e(.010,.008,np.abs(z-J["head"][0][2]-.012)),pir,.25);u=np.arctan2(np.abs(x),-(y-J["head"][0][1]+.022));dz=np.abs(z-J["head"][0][2]-.088-.012*np.cos(u));fest(h*(y<J["head"][0][1]+.03)*e(1.36,1.33,u)*e(.071,.069,dz),C(.20,.205,.21),.35);fest(h*(y<J["head"][0][1]+.03)*e(1.30,1.27,u)*e(.064,.062,dz),C(.045,.075,.115),.04)
        fest((r==5)*1.,C(.045,.075,.115),.04);fest((r==6)*1.,C(.03,.03,.032),.5)
    else:
        kek,nar,ezu=C(.016,.022,.045),C(1.,.205,.012),C(.70,.72,.72);bor=C(.50,.27,.175);fest(ov*1.,kek);fest(kr*1.,C(.020,.027,.055))
        fest(lab_*e(.026,.024,np.abs(z-az-.17)),ezu,.35)
        ny=np.maximum(0,.105-ax)*1.55+zv-.085;mel=torzs&(z>zd-.10)&~((y<0)&(z>ny)&(ax<.105));m=mel*1.;fest(m,nar);fest(m*e(.0055,.004,ax)*(y<0),C(.05,.05,.05),.5)
        for h in(zd+.02,zd+.155):fest(m*e(.027,.025,np.abs(z-h)),ezu*.55+nar*.3);fest(m*e(.021,.019,np.abs(z-h)),ezu,.30)
        fest(m*(z>zd+.17)*e(.021,.019,np.abs(ax-.108)),ezu,.30);t=felirat("MARSHAL",700,150);fest(torzs*(n[...,1]>.2)*belyeg(t,p,0,zd+.245,.27,.058,-1),C(.02,.02,.022));fest(torzs*(n[...,1]<-.2)*belyeg(t,p,.062,zv-.205,.085,.019,1),C(.02,.02,.022))
        fest(ov*(z<zd-.10)*e(.022,.020,np.abs(z-zd+.075))*0.,kek)
        fest((r==1)*1.,C(.035,.028,.022),.7);fest((r==1)*e(.002,-.002,z),C(.02,.02,.02),.9);fest((r==2)*1.,C(.022,.022,.024),.8)
        a=r==3;hz=J["head"][0][2];fest(a*1.,bor,.62);fest(a*e(.35,.6,zajkep(9))*.35,bor*C(1.12,.82,.78));fest(a*(y<-.05)*e(.05,.03,np.hypot(ax,(z-hz-.005)*1.1))*.42,bor*C(.45,.42,.42))                      # borosta
        fest(a*(y<-.08)*e(1,.7,np.hypot(x/.026,(z-hz-.022)/.0075)),C(.42,.15,.12),.5);fest(a*(y>-.045)*(z>hz+.0)*(ax>.0)*e(-.045,-.03,y)*(z>hz+.045),C(.045,.028,.018),.9)                                  # száj, haj
        fest((r==4)*1.,C(.02,.022,.03),.8);fest((r==4)*(y<-.06)*belyeg(felirat("GARDA",500,170),p,0,hz+.112,.078,.026,1),C(.95,.9,.8));fest((r==5)*1.,C(.008,.008,.010),.08);fest((r==6)*1.,C(.60,.05,.03),.4)
    return c,ro
# ---------- összeállítás ----------
def kesz(tip):
    tiszta();szer=tip=="szerelo";hz=J["head"][0][2];hy=J["head"][0][1];R=ruha(-.125 if szer else -.10,.010 if szer else .012);p=P(R);n=N(R);w=sulyok(p);kar=w[:,[CS.index(q+o) for q in("upperarm","lowerarm","hand") for o in("_l","_r")]].sum(1);zd=J["spine_01"][0][2]+.01;zv=J["upperarm_l"][0][2]
    d=np.zeros(len(p))
    if szer:
        d+=.004*smo(.026,.020,np.abs(p[:,2]-zd))
        for q in "lr":k=J["calf_"+q][0];e=np.hypot((p[:,0]-k[0])/.066,(p[:,2]-k[2]-.004)/.088);d+=.011*smo(1.05,.80,e)*(n[:,1]<.1)
    else:
        ny=np.maximum(0,.105-np.abs(p[:,0]))*1.55+zv-.085;d+=.011*((kar<.5)&(p[:,2]>zd-.10)&~((p[:,1]<0)&(p[:,2]>ny)&(np.abs(p[:,0])<.105)))
    be(R,p+n*d[:,None]);finom(R,1);resz=[(R,0,1750 if szer else 1650)];resz.append((cipo(),1,420));resz.append((kesztyu(),2,620))
    if szer:
        ny=fejres(True);be(ny,P(ny)+N(ny)*.004);finom(ny,1);resz.append((ny,3,110))
        def f(v):                                                                            # zárt sisak: állrész előre, tarkó lejjebb
            a=v.copy();el=smo(.02,-.10,a[:,1]);le=smo(.03,-.10,a[:,2]);a[:,1]-=.032*el*le;a[:,2]-=.018*el*le;a[:,0]*=1-.08*el*le;return a
        kc=[0,hy-.022,hz+.082];pr=[(.132*math.sin(t)**.92 if 0<t<math.pi else 0,0) for t in[0]];pr=[(max(1e-4,.133*math.sin(t)),.150*math.cos(t)) for t in np.linspace(.0,2.62,22)]
        s=lathe("sisak",[(r,z) for r,z in pr],44,kc,lambda v:f(v*np.array([1,1.17,1])));q=P(s);u=q-np.array(kc);sz=np.abs(np.arctan2(u[:,0],-u[:,1]));nyil=smo(1.28,1.16,sz)*smo(.062,.054,np.abs(u[:,2]-.006-.012*np.cos(sz)));be(s,q-N(s)*(.006*nyil)[:,None]);resz.append((s,4,520))
        ix=[];me=s.data;v_=q-N(s)*(.0015)
        for po in me.polygons:
            if nyil[list(po.vertices)].min()>.2:ix.append(list(po.vertices))
        resz.append((halo("rostely",v_+N(s)*.004,ix),5,150));resz.append((doboz("radio",[.125,J["pelvis"][0][1]+.105,zd-.005],[.055,.035,.105]),6,12))
    else:
        fj=fejres(False);finom(fj,1);resz.append((fj,3,1000));ky=hy-.010;kz=hz+.066                       # sapka a koponyához mérve, ívelt ellenzővel
        s=lathe("sapka",[(max(1e-4,(1-u**2.4)**(1/2.4)),u) for u in 1-np.linspace(0,1,13)**1.6],36,[0,ky,kz],lambda v:np.stack([v[:,0]*.083,v[:,1]*.110,v[:,2]*.095-.012*v[:,1]*(1-v[:,2])],1));finom(s,1);resz.append((s,4,240))
        v=[];f=[]
        for j in range(4):
            for i in range(15):a=(i/14-.5)*2.1;l=(j/3)*.074*max(0,math.cos(a*1.42))**.75;v.append([math.sin(a)*(.082+.10*l),ky-math.cos(a)*.108-l,kz+.014-.012*(j/3)-.30*l*math.sin(a)**2])
        for j in range(3):
            for i in range(14):f.append([j*15+i,j*15+i+1,j*15+i+16,j*15+i+15])
        el=halo("ellenzo",np.array(v),f);m=el.modifiers.new("v","SOLIDIFY");m.thickness=.004;alk(el);kifele(el);resz.append((el,4,130))
        v=[];f=[]
        for i in range(17):a=(i/16-.5)*2.6;b=math.cos(a);sz_=.018-.006*abs(a)/1.3+.004*min(1,abs(i-8)/2);v+=[[math.sin(a)*.082,hy-.024-b*.094,hz+.040+sz_*.75],[math.sin(a)*.081,hy-.024-b*.092,hz+.040-sz_*.95]]
        for i in range(16):f.append([i*2,i*2+1,i*2+3,i*2+2])
        sg=halo("szemuveg",np.array(v),f);m=sg.modifiers.new("v","SOLIDIFY");m.thickness=.004;m.offset=1;alk(sg);kifele(sg);resz.append((sg,5,70))
        v=[];f=[]
        for i in range(19):a=math.pi*i/18;v+=[[math.cos(a)*.092,hy+.006+d,hz+.045+math.sin(a)*.128] for d in(-.009,.009)]
        for i in range(18):f.append([i*2,i*2+1,i*2+3,i*2+2])
        pt=halo("pant",np.array(v),f);m=pt.modifiers.new("v","SOLIDIFY");m.thickness=.005;alk(pt);kifele(pt);resz.append((pt,5,72))
        for o in(1,-1):
            k=lathe("ful",[(.0001,.016),(.030,.016),(.034,.008),(.034,-.014),(.0001,-.014)],16,[0,0,0],lambda v:np.stack([v[:,2]*o,v[:,0],v[:,1]*1.18],1)+np.array([o*.092,hy+.010,hz+.038]));resz.append((k,6,76))
    magas=[];kis=[]
    for o,r,t in resz:
        a=masol(o,"kis"+str(r));ritkit(a,t);at=a.data.attributes.new("resz","FLOAT","POINT");at.data.foreach_set("value",[float(r)]*len(a.data.vertices));kis.append(a);magas.append(o)
    bpy.ops.object.select_all(action="DESELECT");[o.select_set(True) for o in kis];bpy.context.view_layer.objects.active=kis[0];bpy.ops.object.join();K=bpy.context.view_layer.objects.active;K.name=K.data.name="alak_"+tip
    for q in K.data.polygons:q.use_smooth=True
    while K.data.uv_layers:K.data.uv_layers.remove(K.data.uv_layers[0])
    K.data.uv_layers.new(name="bake");bpy.ops.object.mode_set(mode="EDIT");bpy.ops.mesh.select_all(action="SELECT");bpy.ops.uv.smart_project(angle_limit=1.25,island_margin=.004);bpy.ops.uv.pack_islands(margin=.004);bpy.ops.object.mode_set(mode="OBJECT")
    # sütés: fény a gyűrődésekben és domborzat
    fm=bpy.data.materials.new("feher");fm.use_nodes=True;fb=fm.node_tree.nodes["Principled BSDF"];fb.inputs["Base Color"].default_value=(.8,.8,.8,1);fb.inputs["Roughness"].default_value=1;fb.inputs["Specular IOR Level"].default_value=0
    for o in magas:o.data.materials.clear();o.data.materials.append(fm)
    q=bpy.data.materials.new(tip);q.use_nodes=True;b=q.node_tree.nodes["Principled BSDF"];nt=q.node_tree;t=nt.nodes.new("ShaderNodeTexImage");nt.nodes.active=t;K.data.materials.clear();K.data.materials.append(q);sc=bpy.context.scene;bk=sc.render.bake;bk.use_selected_to_active=True;bk.cage_extrusion=.012;bk.max_ray_distance=.035;bk.margin=8;K.hide_render=False
    def sut(tp,nev,szin):
        im=bpy.data.images.new(nev,S,S,alpha=False,float_buffer=not szin);im.colorspace_settings.name="Non-Color";t.image=im;bpy.ops.object.select_all(action="DESELECT");[o.select_set(True) for o in magas];K.select_set(True);bpy.context.view_layer.objects.active=K;bpy.ops.object.bake(type=tp,use_clear=True);a=np.zeros(S*S*4,np.float32);im.pixels.foreach_get(a);return a.reshape(S,S,4)[...,:3]
    feny=sut("COMBINED","f",True);sc.cycles.samples=4;dom=sut("NORMAL","n",False);print("sütés kész",flush=True)
    vp=P(K);vn=N(K);re=np.zeros(len(vp));K.data.attributes["resz"].data.foreach_get("value",re);w=sulyok(vp,np.isin(re,[4,5]) | ((re==6)&(not szer)) );kr=np.stack([w[:,[CS.index(q+o) for q in("upperarm","lowerarm","hand") for o in("_l","_r")]].sum(1),w[:,[CS.index(q+o) for q in("thigh","calf","foot") for o in("_l","_r")]].sum(1)],1)
    A,M=raszter(K,dict(p=vp,n=vn,r=re[:,None],k=kr));nn=A["n"]/np.maximum(np.linalg.norm(A["n"],axis=-1,keepdims=True),1e-6);c,ro=szinez(tip,A["p"],nn,np.round(A["r"][...,0]),None,A["k"])
    fl=feny.mean(-1);fl=np.where(fl>0,fl,.6);md=np.median(fl[M]);fl=np.clip(fl/md,.18,1.45);sv=1+.10*(zajkep(512)-.5)+.12*(zajkep(60)-.5);c=c*(.25+.75*fl[...,None])*sv[...,None]
    c=szeles(srgb(c),M);ro=szeles(ro,M);dom=szeles(np.where(dom.sum(-1,keepdims=True)>.2,dom,np.array([.5,.5,1.])),M);orm=np.stack([np.ones_like(ro),ro,np.zeros_like(ro)],-1)
    ic,id_,io=kepbe(tip+"_szin",c),kepbe(tip+"_dom",dom,False),kepbe(tip+"_erd",orm,False);io.scale(256,256);id_.scale(int(os.environ.get("DOM","1024")),)*1 if 0 else None
    t.image=ic;nt.links.new(t.outputs[0],b.inputs["Base Color"]);t2=nt.nodes.new("ShaderNodeTexImage");t2.image=id_;nm=nt.nodes.new("ShaderNodeNormalMap");nt.links.new(t2.outputs[0],nm.inputs["Color"]);nt.links.new(nm.outputs[0],b.inputs["Normal"]);t3=nt.nodes.new("ShaderNodeTexImage");t3.image=io;sp=nt.nodes.new("ShaderNodeSeparateColor");nt.links.new(t3.outputs[0],sp.inputs[0]);nt.links.new(sp.outputs[1],b.inputs["Roughness"]);nt.links.new(sp.outputs[2],b.inputs["Metallic"])
    # csontváz
    ad=bpy.data.armatures.new("vaz");ao=bpy.data.objects.new("vaz",ad);sc.collection.objects.link(ao);akt(ao);bpy.ops.object.mode_set(mode="EDIT")
    for n in CS:e=ad.edit_bones.new(n);e.head,e.tail=[Vector(v) for v in JB[n]]
    for n in CS:
        q=rig[n]["parent"]
        if q in CS:ad.edit_bones[n].parent=ad.edit_bones[q]
    bpy.ops.object.mode_set(mode="OBJECT")
    for i,n in enumerate(CS):
        g=K.vertex_groups.get(n) or K.vertex_groups.new(name=n)
        for v in np.nonzero(w[:,i]>.004)[0]:g.add([int(v)],float(w[v,i]),"REPLACE")
    for g in list(K.vertex_groups):
        if g.name not in CS:K.vertex_groups.remove(g)
    K.data.attributes.remove(K.data.attributes["resz"]);K.parent=ao;m=K.modifiers.new("a","ARMATURE");m.object=ao
    bpy.ops.object.select_all(action="DESELECT");K.select_set(True);ao.select_set(True);fn=os.path.join(KI,"alak_"+tip+".glb")
    bpy.ops.export_scene.gltf(filepath=fn,export_format="GLB",use_selection=True,export_image_format="WEBP",export_image_quality=82,export_animations=False,export_yup=True,export_skins=True,export_def_bones=False);print("KÉSZ",tip,sum(len(p.vertices)-2 for p in K.data.polygons),"háromszög",os.path.getsize(fn)//1024,"KB",flush=True)
    if os.environ.get("KEP"):
        for o in magas:o.hide_render=True
        cam=bpy.data.cameras.new("k");co=bpy.data.objects.new("k",cam);sc.collection.objects.link(co);cam.lens=70;sc.camera=co;bpy.data.lights["n"].energy=3;bpy.data.lights["n"].angle=.03;b=sc.world.node_tree.nodes["Background"];b.inputs[0].default_value=(.55,.68,.85,1);b.inputs[1].default_value=.55;sc.cycles.samples=24;sc.render.resolution_x,sc.render.resolution_y=420,640;sc.objects["n"].rotation_euler=(.8,0,-.6)
        for i,d in enumerate([(.45,-1,.12),(-.5,1,.15)]):d=Vector(d).normalized();co.location=Vector((0,0,.93))+d*4.6;co.rotation_euler=(-d).to_track_quat("-Z","Y").to_euler();sc.objects["n"].rotation_euler=(.8,0,-.6 if i==0 else 2.5);sc.render.filepath=os.path.join(os.environ["KEP"],f"{tip}{i}.png");bpy.ops.render.render(write_still=True)
for t in sys.argv[3:] or["szerelo","biro"]:kesz(t)
