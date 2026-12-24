"""Garda-pálya modelljei Blenderben (bpy). Használat: python garda_modellek.py <kimenet> [név ...]
Minden modell: alakzatok -> egy atlaszra sütött szín és környezeti árnyék (Cycles) -> GLB webp képpel. Méter; az előlap -Y (a játékban +Z)."""
import bpy, bmesh, math, os, sys, random
from mathutils import Vector, Matrix
ITT=os.path.dirname(os.path.abspath(__file__));TEX=os.path.join(ITT,"..","..","assets","tex")
R=random.Random(7)
def tiszta():
    bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;s.render.engine="CYCLES";s.cycles.device="CPU";s.cycles.samples=24;s.cycles.use_denoising=False
    w=bpy.data.worlds.new("w");s.world=w;w.use_nodes=True;w.node_tree.nodes["Background"].inputs[0].default_value=(1,1,1,1);w.node_tree.nodes["Background"].inputs[1].default_value=.92
    l=bpy.data.lights.new("n","SUN");l.energy=.35;l.angle=.6;o=bpy.data.objects.new("n",l);s.collection.objects.link(o);o.rotation_euler=(.5,.35,0)
    s.view_settings.view_transform="Standard";MATS.clear();OB.clear()
MATS={};OB=[]
# ---------- anyagok ----------
def anyag(n,szin,**k):
    if n in MATS:return MATS[n]
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;N,L=t.nodes,t.links;b=N["Principled BSDF"];b.inputs["Roughness"].default_value=1;b.inputs["Specular IOR Level"].default_value=0;b.inputs["Metallic"].default_value=0
    c=N.new("ShaderNodeTexCoord");prev=None
    rgb=N.new("ShaderNodeRGB");rgb.outputs[0].default_value=(*szin,1);prev=rgb.outputs[0]
    def mul(a,bb,f=1.):
        x=N.new("ShaderNodeMix");x.data_type="RGBA";x.blend_type="MULTIPLY";x.inputs[0].default_value=f;L.new(a,x.inputs[6]);L.new(bb,x.inputs[7]);return x.outputs[2]
    def zaj(sc,lo,hi,det=6,vec=None,p0=.3,p1=.7):
        z=N.new("ShaderNodeTexNoise");z.inputs["Scale"].default_value=sc;z.inputs["Detail"].default_value=det;L.new(vec or c.outputs["Object"],z.inputs["Vector"]);r=N.new("ShaderNodeValToRGB");r.color_ramp.elements[0].position=p0;r.color_ramp.elements[1].position=p1
        r.color_ramp.elements[0].color=(*lo,1);r.color_ramp.elements[1].color=(*hi,1);L.new(z.outputs["Fac"],r.inputs[0]);return r.outputs[0]
    if "kep" in k:
        i=N.new("ShaderNodeTexImage");i.image=bpy.data.images.load(os.path.join(TEX,k["kep"]+".webp"),check_existing=True);i.projection="BOX";i.projection_blend=.15;mp=N.new("ShaderNodeMapping");s=k.get("lept",.25);mp.inputs["Scale"].default_value=(s,s,s);L.new(c.outputs["Object"],mp.inputs[0]);L.new(mp.outputs[0],i.inputs[0]);prev=mul(prev,i.outputs[0])
    if k.get("folt",1):prev=mul(prev,zaj(k.get("fs",.55),(1-k.get("fe",.28),)*3,(1.05,1.05,1.03)));prev=mul(prev,zaj(7,(.86,.86,.85),(1.06,1.06,1.06)))
    if k.get("csorgas"):
        mp=N.new("ShaderNodeMapping");mp.inputs["Scale"].default_value=(1.8,1.8,.12);L.new(c.outputs["Object"],mp.inputs[0]);prev=mul(prev,zaj(1.6,(.62,.58,.52),(1,1,1),4,mp.outputs[0],.36,.56),k["csorgas"])
    if k.get("moha"): # lefelé és foltokban zöldül
        sp=N.new("ShaderNodeSeparateXYZ");L.new(c.outputs["Object"],sp.inputs[0]);mr=N.new("ShaderNodeMapRange");mr.inputs[1].default_value=-1.2;mr.inputs[2].default_value=-7.5;L.new(sp.outputs[2],mr.inputs[0]);z=N.new("ShaderNodeTexNoise");z.inputs["Scale"].default_value=1.1;z.inputs["Detail"].default_value=7;L.new(c.outputs["Object"],z.inputs["Vector"])
        ad=N.new("ShaderNodeMath");ad.operation="MULTIPLY_ADD";L.new(mr.outputs[0],ad.inputs[0]);ad.inputs[1].default_value=.42;L.new(z.outputs["Fac"],ad.inputs[2]);r=N.new("ShaderNodeValToRGB");r.color_ramp.elements[0].position=.56;r.color_ramp.elements[1].position=.78;r.color_ramp.elements[0].color=(0,0,0,1);r.color_ramp.elements[1].color=(k["moha"]*.8,)*3+(1,);L.new(ad.outputs[0],r.inputs[0])
        x=N.new("ShaderNodeMix");x.data_type="RGBA";x.blend_type="MULTIPLY";L.new(r.outputs[0],x.inputs[0]);L.new(prev,x.inputs[6]);x.inputs[7].default_value=(.36,.46,.17,1);prev=x.outputs[2]
    if k.get("cserep"):
        u=N.new("ShaderNodeUVMap");u.uv_map="tile";br=N.new("ShaderNodeTexBrick");br.inputs["Scale"].default_value=1;br.inputs["Brick Width"].default_value=.28;br.inputs["Row Height"].default_value=.42;br.inputs["Mortar Size"].default_value=.022;br.offset=0
        br.inputs["Color1"].default_value=(1.25,1.12,1.0,1);br.inputs["Color2"].default_value=(.62,.52,.48,1);br.inputs["Mortar"].default_value=(.3,.26,.24,1);L.new(u.outputs[0],br.inputs[0]);prev=mul(prev,br.outputs[0])
    if k.get("fa"):
        w=N.new("ShaderNodeTexWave");w.inputs["Scale"].default_value=k["fa"];w.inputs["Distortion"].default_value=5;w.inputs["Detail"].default_value=3;w.bands_direction=k.get("irany","Z");L.new(c.outputs["Object"],w.inputs["Vector"]);r=N.new("ShaderNodeValToRGB");r.color_ramp.elements[0].color=(.55,.5,.45,1);r.color_ramp.elements[1].color=(1.1,1.08,1.05,1);L.new(w.outputs["Color"],r.inputs[0]);prev=mul(prev,r.outputs[0])
    if k.get("marvany"):
        z=N.new("ShaderNodeTexNoise");z.inputs["Scale"].default_value=.9;z.inputs["Detail"].default_value=9;z.inputs["Distortion"].default_value=2.2;L.new(c.outputs["Object"],z.inputs["Vector"]);r=N.new("ShaderNodeValToRGB");e=r.color_ramp.elements;e[0].position=.46;e[0].color=(1,1,1,1);e[1].position=.54;e[1].color=(1,1,1,1);q=e.new(.5);q.color=(.45,.44,.45,1);L.new(z.outputs["Fac"],r.inputs[0]);prev=mul(prev,r.outputs[0],.8)
    if k.get("karbon"):
        ch=N.new("ShaderNodeTexChecker");ch.inputs["Scale"].default_value=9;ch.inputs[1].default_value=(1.5,1.5,1.5,1);ch.inputs[2].default_value=(.7,.7,.7,1);L.new(c.outputs["Object"],ch.inputs[0]);prev=mul(prev,ch.outputs[0])
    L.new(prev,b.inputs["Base Color"])
    if k.get("fény"):b.inputs["Emission Color"].default_value=(*szin,1);b.inputs["Emission Strength"].default_value=k["fény"]
    m["kulon"]=k.get("kulon","");m["ro"]=k.get("ro",.85);m["me"]=k.get("me",0.);m["er"]=k.get("er",0.);m["szin"]=szin;MATS[n]=m;return m
K=lambda:anyag("ko",(1.35,1.25,1.08),kep="stone-wall",lept=.27)
VK=lambda:anyag("vko",(1.9,1.85,1.75),kep="stone-wall",lept=.3)
FEHER=lambda:anyag("feher",(.80,.77,.69),fe=.2,csorgas=.5)
CS=lambda:anyag("cserep",(.52,.21,.105),cserep=1,fe=.4)
FA=lambda:anyag("fa",(.30,.18,.10),fa=3.)
VAS=lambda:anyag("vas",(.05,.055,.06),folt=0)
UV=lambda:anyag("uveg",(.05,.075,.095),kulon="uveg",ro=.08,me=.3,folt=0)
ABL=lambda:anyag("ablak",(.055,.07,.085),fe=.5,fs=1.2)
MELEG=lambda:anyag("led_meleg",(1.,.62,.26),kulon="led_meleg",er=2.2,folt=0)
# ---------- alakzatok ----------
def uj(n,me,mat):
    o=bpy.data.objects.new(n,me);bpy.context.scene.collection.objects.link(o);me.materials.append(mat)
    if "tile" not in me.uv_layers:me.uv_layers.new(name="tile")
    OB.append(o);return o
def doboz(x,y,z,sx,sy,sz,mat,rz=0,fas=0,**k):
    """középpont x,y; alj z"""
    b=bmesh.new();bmesh.ops.create_cube(b,size=1);bmesh.ops.scale(b,vec=(sx,sy,sz),verts=b.verts)
    if fas:bmesh.ops.bevel(b,geom=b.edges[:],offset=fas,segments=1,affect="EDGES")
    m=Matrix.Translation((x,y,z+sz/2))@Matrix.Rotation(rz,4,"Z")@Matrix.Rotation(k.get("rx",0),4,"X")@Matrix.Rotation(k.get("ry",0),4,"Y");bmesh.ops.transform(b,matrix=m,verts=b.verts);me=bpy.data.meshes.new("d");b.to_mesh(me);b.free();return uj("d",me,mat)
def henger(p,q,r0,r1,mat,seg=10,zar=True):
    p,q=Vector(p),Vector(q);d=q-p;b=bmesh.new();bmesh.ops.create_cone(b,cap_ends=zar,segments=seg,radius1=r0,radius2=r1,depth=d.length);bmesh.ops.transform(b,matrix=Matrix.Translation((p+q)/2)@d.to_track_quat("Z","Y").to_matrix().to_4x4(),verts=b.verts)
    me=bpy.data.meshes.new("h");b.to_mesh(me);b.free();o=uj("h",me,mat)
    for f in me.polygons:f.use_smooth=len(f.vertices)==4
    return o
def halo(v,f,mat,sima=False,tile=None):
    me=bpy.data.meshes.new("m");me.from_pydata([tuple(p) for p in v],[],f);me.validate();me.update();o=uj("m",me,mat)
    if tile:
        u=me.uv_layers["tile"].data
        for l in me.loops:u[l.index].uv=tile[l.vertex_index]
    for q in me.polygons:q.use_smooth=sima
    return o
def lap(kulso,lyukak,mely,mat,m4=None,fas=0,res=6):
    """függőleges lap (x,z) körvonalból, lyukakkal; m4: elhelyezés; vastagság a +Y felé"""
    c=bpy.data.curves.new("l","CURVE");c.dimensions="2D";c.fill_mode="BOTH";c.extrude=mely/2;c.bevel_depth=fas;c.bevel_resolution=0;c.offset=-fas
    for k in[kulso]+lyukak:
        s=c.splines.new("POLY");s.points.add(len(k)-1);s.use_cyclic_u=True
        for i,(x,z) in enumerate(k):s.points[i].co=(x,z,0,1)
    o=bpy.data.objects.new("l",c);bpy.context.scene.collection.objects.link(o);dg=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(o.evaluated_get(dg));bpy.data.objects.remove(o)
    me.transform(Matrix.Translation((0,mely/2,0))@Matrix.Rotation(math.pi/2,4,"X"))
    if m4:me.transform(m4)
    me.materials.clear();return uj("l",me,mat)
def iv(x,z,w,h,n=8):
    r=w/2;return[(x-r,z)]+[(x-r*math.cos(a*math.pi/n),z+h-r+r*math.sin(a*math.pi/n)) for a in range(n+1)]+[(x+r,z)]
def tegla(x,z,w,h):return[(x-w/2,z),(x-w/2,z+h),(x+w/2,z+h),(x+w/2,z)]
def cserep(a,b,c,d,rib=.42):
    """tetősík: a,b eresz (bal, jobb), c,d gerinc (jobb, bal); hullámos cserépsor"""
    a,b,c,d=map(Vector,(a,b,c,d));n=(b-a).cross(d-a).normalized();w=(b-a).length;m=max(2,int(w/rib));v=[];t=[];f=[];h=((d+c)/2-(a+b)/2).length
    for i in range(m+1):
        for q,(o,e) in enumerate([(0,0),(.32,.11),(.68,.11)]):
            if i==m and q:break
            u=(i+o)/m
            for g,(p,r) in enumerate([(a.lerp(b,u),0),(d.lerp(c,u),h)]):v.append(p+n*e);t.append((u*w,r))
    k=len(v)//2
    for i in range(k-1):f.append((2*i,2*i+2,2*i+3,2*i+1))
    halo(v,f,CS(),False,t)
def kontyteto(x,y,z,w,d,m,tul=.55,ger=.45):
    W,D=w/2+tul,d/2+tul;g=max(0,W-D*1.0) if w>=d else 0;h=m
    p=[(x-W,y-D,z),(x+W,y-D,z),(x+W,y+D,z),(x-W,y+D,z)];G=[(x-g,y,z+h),(x+g,y,z+h)]
    cserep(p[0],p[1],G[1],G[0]);cserep(p[2],p[3],G[0],G[1]);cserep(p[1],p[2],G[1],G[1]);cserep(p[3],p[0],G[0],G[0])
    doboz(x,y,z-.16,2*W-.1,2*D-.1,.16,FA())
    if g:henger(G[0],G[1],.14,.14,CS(),6)
def nyeregteto(x,y,z,w,d,m,mat,tul=.45):
    W,D=w/2+tul,d/2+tul;cserep((x-W,y-D,z),(x+W,y-D,z),(x+W,y,z+m),(x-W,y,z+m));cserep((x+W,y+D,z),(x-W,y+D,z),(x-W,y,z+m),(x+W,y,z+m));henger((x-W,y,z+m+.03),(x+W,y,z+m+.03),.13,.13,CS(),6)
    k=m/D
    for s in(-1,1):halo([(x+s*w/2,y-d/2,z-.02),(x+s*w/2,y+d/2,z-.02),(x+s*w/2,y,z+k*d/2-.02)],[(0,1,2) if s>0 else(1,0,2)],mat)
def ablakok(fal,x,z,w,h,zsalu,y,forg=None,keret=True,iv_=False,nyit=1):
    m=forg or Matrix();P=lambda a,b,c:m@Vector((a,b,c))
    lap(iv(x,z,w,h,6) if iv_ else tegla(x,z,w,h),[],.05,ABL(),m@Matrix.Translation((0,y-.03,0)))
    if keret:
        lap(tegla(x,z-.1,w+.34,h+.3),[iv(x,z,w,h,6) if iv_ else tegla(x,z,w,h)],.10,FEHER(),m@Matrix.Translation((0,y-.07,0)));lap(tegla(x,z-.24,w+.5,.14),[],.24,FEHER(),m@Matrix.Translation((0,y-.2,0)))
    lap(tegla(x,z,.06,h-.02),[],.05,FEHER(),m@Matrix.Translation((0,y-.07,0)));lap(tegla(x,z+h*.55,w,.06),[],.05,FEHER(),m@Matrix.Translation((0,y-.07,0)))
    if zsalu:
        for s in(-1,1):lap(tegla(x+s*(w*.75+.2),z,w*.5,h),[],.07,zsalu,m@Matrix.Translation((0,y-.14,0)))
def korlat(x0,x1,y,z,h=1.0,lep=.16,oldal=0):
    doboz((x0+x1)/2,y,z+h,x1-x0,.06,.05,VAS());doboz((x0+x1)/2,y,z+.08,x1-x0,.04,.04,VAS());n=int((x1-x0)/lep)
    for i in range(n+1):doboz(x0+(x1-x0)*i/n,y,z,.028,.028,h,VAS())
    if oldal:
        for x in(x0,x1):
            doboz(x,y+oldal/2,z+h,.05,oldal,.05,VAS())
            for i in range(1,int(oldal/lep)):doboz(x,y+i*lep,z,.028,.028,h,VAS())
def kemeny(x,y,z,h=1.3):doboz(x,y,z,.7,.6,h,K());doboz(x,y,z+h,.9,.8,.12,CS())
OLD=lambda s,w,d:Matrix.Translation((s*w/2,0,0))@Matrix.Rotation(s*math.pi/2,4,"Z") # oldalfal: helyi -Y kifelé
def haz(w,d,h,fal,zsalu,szint,oszl,arkad=0,teto="konty",tm=1.9,lab=None):
    n=oszl;kw=w/n;ly=[]
    a=3.4 if arkad else 0
    if arkad:
        lap([(-w/2,0),(-w/2,h),(w/2,h),(w/2,0)],[iv(-w/2+kw*(i+.5),.02,kw*.66,2.9,8) for i in range(n)],.5,fal,Matrix.Translation((0,-d/2,0)))
        doboz(0,.25,0,w-.1,d-.5-2.2+0,h,fal).location.y+=.85;doboz(0,-d/2+1.5,3.35,w-.1,2.4,.2,fal);doboz(0,-d/2+1.4,-.05,w,2.6,.12,K())
        for i in range(n):x=-w/2+kw*(i+.5);lap(iv(x,.05,1.3,2.3,6),[],.06,FA(),Matrix.Translation((0,-d/2+2.68,0)))
        doboz(-w/2+.25,0,0,.5,d,h,fal);doboz(w/2-.25,0,0,.5,d,h,fal)
    else:doboz(0,0,0,w,d,h,fal)
    if lab:doboz(0,0,-1.5,w+.14,d+.14,2.4 if not arkad else 1.5,lab)
    for s in range(1 if arkad else 0,szint):
        z=.95+s*3.15+(.35 if arkad else 0)
        for i in range(n):
            x=-w/2+kw*(i+.5)
            if not arkad and s==0 and i==n//2:lap(iv(x,0,1.35,2.5,6),[],.1,FA(),Matrix.Translation((0,-d/2-.05,0)));lap(iv(x,0,1.8,2.75,6),[iv(x,0,1.35,2.5,6)],.16,FEHER(),Matrix.Translation((0,-d/2-.1,0)));continue
            ablakok(fal,x,z,1.0,1.6,zsalu,-d/2)
        for o in(-1,1):
            for q in range(max(1,int(d/3.6))):ablakok(fal,-d/2+d/max(1,int(d/3.6))*(q+.5),z,.95,1.5,zsalu,0,OLD(o,w,d))
        doboz(0,0,3.12*(s+1)+(.35 if arkad else 0)+.1,w+.12,d+.12,.14,FEHER())
    if teto=="konty":kontyteto(0,0,h,w,d,tm)
    else:nyeregteto(0,0,h,w,d,tm,fal)
    kemeny(w*.27,d*.12,h+tm*.35)
def novenyfal(x,y,z,w,h,mat,n=60): # futónövény: levélkártyák
    v=[];f=[]
    for i in range(n*4):
        a=R.random()*w-w/2;b=R.random()**1.4*h*(.55+.45*math.sin(a*2.7+h));s=.06+R.random()*.10;r=R.random()*6.28;q=len(v);t=(R.random()-.5)*.25
        for k in range(4):an=r+k*math.pi/2;v.append((x+a+math.cos(an)*s,y-.08-R.random()*.14+math.sin(an)*t*s*3,z+h-b+math.sin(an)*s))
        f.append((q,q+1,q+2,q+3))
    halo(v,f,mat)
# ---------- modellek ----------
def villa_a():
    f=anyag("fal",(.80,.52,.22),fe=.3,csorgas=.55);z=anyag("zsalu",(.075,.20,.13),fe=.3,fa=9)
    haz(15,10,7.2,f,z,2,5,1,"konty",2.3,K());doboz(0,-5.75,3.45,6.2,1.5,.18,FEHER());korlat(-3.05,3.05,-6.4,3.62,1.0,.18,1.4)
    for x in(-2.6,0,2.6):doboz(x,-5.6,3.05,.22,1.1,.4,FEHER())
    novenyfal(-6.6,-5.0,.3,2.2,6.2,anyag("levelk",(.16,.30,.07),fe=.5,fs=3),90);novenyfal(-5.6,-5.05,4.6,2.6,1.7,anyag("virag",(.72,.08,.34),fe=.4,fs=3),46)
def villa_b():
    f=anyag("fal",(.72,.30,.19),fe=.3,csorgas=.6);z=anyag("zsalu",(.16,.24,.28),fe=.3,fa=9)
    haz(9.5,9,10.4,f,z,3,3,0,"konty",1.9,K())
    for s in(1,2):doboz(0,-5.0,.72+s*3.15,3.2,1.1,.16,FEHER());korlat(-1.55,1.55,-5.45,.88+s*3.15,1.0,.17,.95)
    novenyfal(3.5,-4.5,7.0,1.8,2.2,anyag("virag",(.80,.15,.10),fe=.4,fs=3),40)
def villa_c():
    haz(12,8.5,6.6,K(),anyag("zsalu",(.33,.18,.09),fe=.3,fa=9),2,4,0,"nyereg",2.2,None)
    doboz(7.6,.6,0,3.6,6.4,3.4,K());cserep((5.9,-3.1,3.1),(9.8,-3.1,3.1),(9.8,4.2,4.6),(5.9,4.2,4.6));lap(iv(7.6,0,1.9,2.6,6),[],.1,FA(),Matrix.Translation((0,-2.66,0)))
    for x in(-5.4,-2.2,1.0):doboz(x,-6.9,0,.38,.38,2.7,K())
    for y in(-6.9,-5.8,-4.8):doboz(-2.2,y,2.7,7.4,.14,.16,FA())
    for i in range(12):doboz(-5.6+i*.62,-5.7,2.86,.09,3.0,.1,FA())
    novenyfal(-2.2,-6.7,2.1,7,1.0,anyag("levelk",(.17,.30,.07),fe=.5,fs=3),110)
def napellenzo(x,y,z,w,sz):
    n=max(4,int(w/.32))
    for i in range(n):
        a=x-w/2+w*i/n;b=a+w/n;m=anyag("csik"+sz[0],sz[1],fe=.15) if i%2 else FEHER()
        halo([(a,y,z),(b,y,z),(b,y-1.25,z-.55),(a,y-1.25,z-.55),(a,y-1.25,z-.80),(b,y-1.25,z-.80)],[(3,2,1,0),(4,5,2,3),(0,1,2,3),(3,2,5,4)],m)
def cserepes(x,y,z,n):
    for i in range(n):
        p=x+(i-(n-1)/2)*.62;henger((p,y,z),(p,y,z+.36),.13,.19,CS(),8);novenyfal(p,y+.05,z+.25,.5,.62,anyag("levelk",(.16,.30,.07),fe=.5,fs=3),12);novenyfal(p,y,z+.45,.42,.42,anyag("virag",(.74,.12,.22),fe=.4,fs=3),7)
def villa_d(): # keskeny városi ház: üzlet, napellenző, erkély, tetőablak
    f=anyag("fal",(.76,.66,.50),fe=.3,csorgas=.6);z=anyag("zsalu",(.13,.25,.33),fe=.3,fa=9);w,d,h=8.4,9.6,10.2
    doboz(0,0,0,w,d,h,f);doboz(0,0,-1.5,w+.14,d+.14,2.0,K())
    for x in(-2.3,2.3):lap(tegla(x,.75,2.6,1.95),[],.06,ABL(),Matrix.Translation((0,-d/2-.07,0)));lap(tegla(x,.6,2.95,2.25),[tegla(x,.75,2.6,1.95)],.14,FA(),Matrix.Translation((0,-d/2-.12,0)));lap(tegla(x,.75,.07,1.95),[],.06,FA(),Matrix.Translation((0,-d/2-.12,0)));cserepes(x,-d/2-.45,0,3)
    lap(iv(0,0,1.25,2.6,6),[],.08,FA(),Matrix.Translation((0,-d/2-.06,0)));napellenzo(-2.3,-d/2-.02,3.35,3.3,("k",(.10,.30,.24)));napellenzo(2.3,-d/2-.02,3.35,3.3,("k",(.10,.30,.24)))
    doboz(0,0,3.6,w+.16,d+.16,.18,FEHER());doboz(0,0,6.85,w+.1,d+.1,.12,FEHER())
    for s,q in((0,4.3),(1,7.45)):
        for x in(-2.75,0,2.75):ablakok(f,x,q-(.25 if x==0 else 0),1.05,1.75+(.25 if x==0 else 0),z,-d/2,None,True,s==0)
        for o in(-1,1):
            for k in(-2.6,.4,3.2):ablakok(f,k,q,.9,1.5,z,0,OLD(o,w,d))
    doboz(0,-d/2-.5,3.82,3.6,1.1,.16,FEHER());korlat(-1.75,1.75,-d/2-1.0,3.98,1.0,.17,.95);cserepes(0,-d/2-1.12,4.15,4)
    nyeregteto(0,0,h,w,d,2.0,f);kemeny(2.4,1.8,h+.9);kemeny(-2.7,1.2,h+1.0,1.0)
def villa_e(): # tornyos villa, emeleti loggiával
    f=anyag("fal",(.78,.62,.42),fe=.3,csorgas=.55);z=anyag("zsalu",(.20,.27,.15),fe=.3,fa=9)
    doboz(0,0,0,13,9,3.45,f);doboz(0,0,-1.5,13.14,9.14,2.3,K());doboz(0,1.3,3.45,13,6.4,3.45,f)
    lap([(-6.5,3.45),(-6.5,6.9),(6.5,6.9),(6.5,3.45)],[iv(-6.5+13/7*(i+.5),4.35,1.38,2.1,8) for i in range(7)],.4,f,Matrix.Translation((0,-4.5,0)));doboz(-6.3,-3,3.45,.4,2.2,3.45,f);doboz(6.3,-3,3.45,.4,2.2,3.45,f)
    for i in range(7):x=-6.5+13/7*(i+.5);korlat(x-.69,x+.69,-4.35,4.33,.02,.2);lap(tegla(x,3.6,.95,2.3),[],.06,ABL(),Matrix.Translation((0,-1.98,0)))
    for x in(-5.1,-2.7,2.7,5.1):ablakok(f,x,.95,1.05,1.65,z,-4.5)
    lap(iv(0,0,1.5,2.65,6),[],.1,FA(),Matrix.Translation((0,-4.56,0)));lap(iv(0,0,2.0,2.95,6),[iv(0,0,1.5,2.65,6)],.2,FEHER(),Matrix.Translation((0,-4.64,0)))
    for o in(-1,1):
        for q in(.95,4.3):
            for k in(-1.4,1.6):ablakok(f,k,q,.95,1.5,z,0,OLD(o,13,9))
    doboz(0,0,3.4,13.16,9.16,.16,FEHER());kontyteto(0,0,6.9,13,9,2.0)
    doboz(3.6,1.2,6.5,4.0,4.0,5.2,f);doboz(3.6,1.2,11.6,4.2,4.2,.16,FEHER());kontyteto(3.6,1.2,11.7,4.0,4.0,1.35,.45)
    T=Matrix.Translation((3.6,1.2,0))
    for r in range(4):
        m=T@Matrix.Rotation(r*math.pi/2,4,"Z")
        for x in(-.95,.95):ablakok(f,x,9.35,.85,1.75,None,-2.0,m,True,True)
    novenyfal(-5.9,-4.55,.2,1.7,6.4,anyag("levelk",(.16,.30,.07),fe=.5,fs=3),100);novenyfal(5.2,-4.6,2.7,2.4,1.6,anyag("virag",(.62,.12,.46),fe=.4,fs=3),50)
KF=lambda:anyag("kofal",(1.02,.94,.82),kep="kofal",lept=.31,fe=.22)
SK=lambda:anyag("sarokko",(.47,.43,.36),fe=.35,fs=2.2)
GER=lambda:anyag("gerenda",(.27,.18,.11),fa=4.)
def sarkok(w,d,h,x=0,y=0): # váltott sarokkövek
    for sx in(-1,1):
        for sy in(-1,1):
            for i in range(int(h/.46)):a,b=(.62,.36) if i%2 else(.36,.62);doboz(x+sx*(w/2-a/2+.045),y+sy*(d/2-b/2+.045),i*.46,a,b,.42,SK())
def lugas(x0,x1,y0,y1,z,n=170): # szőlő a gerendákon: vízszintes és lecsüngő levelek
    v=[];f=[]
    for i in range(n):
        x=R.uniform(x0,x1);y=R.uniform(y0,y1);q=z+R.uniform(-.05,.28)-(R.random()*.55 if R.random()<.28 else 0);s=R.uniform(.10,.22);a=R.random()*6.28;t=R.uniform(-.7,.7);k=len(v)
        for j in range(4):b=a+j*math.pi/2;v.append((x+math.cos(b)*s,y+math.sin(b)*s,q+math.cos(b)*t*s))
        f.append((k,k+1,k+2,k+3))
    halo(v,f,anyag("levelk",(.16,.30,.07),fe=.5,fs=3))
def koajto(x,y,w,h,m4=None): # boltíves ajtó világos kőkerettel
    m=(m4 or Matrix())@Matrix.Translation((0,y,0));lap(iv(x,0,w,h,8),[],.1,FA(),m@Matrix.Translation((0,-.05,0)));lap(iv(x,0,w+.56,h+.32,8),[iv(x,0,w,h,8)],.18,SK(),m@Matrix.Translation((0,-.11,0)))
def villa_f(): # kétszintes tanyaház terméskőből: oldalszárny, külső lépcső, szőlőlugas
    f=KF();z=anyag("zsalu",(.23,.145,.085),fe=.3,fa=9);w,d,h=9.6,7.6,6.3;doboz(0,0,-1.4,w,d,h+1.4,f);sarkok(w,d,h)
    for x in(-3.1,0,3.1):ablakok(f,x,3.95,.95,1.35,z,-d/2);doboz(x,-d/2-.1,3.80,1.35,.3,.14,SK())
    ablakok(f,-3.1,.95,.95,1.35,z,-d/2);ablakok(f,3.1,.95,.95,1.35,z,-d/2);koajto(0,-d/2,1.45,2.45)
    for k in(-1.9,1.9):ablakok(f,k,3.95,.9,1.3,z,0,OLD(1,w,d))
    ablakok(f,1.9,3.95,.9,1.3,z,0,OLD(-1,w,d));ablakok(f,1.9,1.0,.9,1.3,z,0,OLD(-1,w,d))
    for i in range(14):doboz(-w/2-.6,-d/2+.5+i*.3,-.4,1.2,.31,.4+(i+1)*.236,K())
    doboz(-w/2-.6,-d/2+5.35,-.4,1.2,1.3,3.7,K());lap(tegla(-1.55,3.3,1.0,2.05),[],.1,FA(),OLD(-1,w,d)@Matrix.Translation((0,-.05,0)));doboz(-w/2-1.15,-d/2+5.35,4.22,.05,1.3,.05,VAS())
    for i in range(8):doboz(-w/2-1.15,-d/2+4.73+i*.177,3.3,.028,.028,.92,VAS())
    X=w/2;doboz(X+2.6,.8,-1.4,5.2,5.6,4.6,f);cserep((X+5.65,-2.35,3.2),(X+5.65,3.95,3.2),(X-.05,3.95,4.75),(X-.05,-2.35,4.75));halo([(X,-1.99,3.15),(X+5.2,-1.99,3.15),(X,-1.99,4.6),(X,3.59,3.15),(X+5.2,3.59,3.15),(X,3.59,4.6)],[(0,1,2),(4,3,5)],f)
    koajto(X+1.6,-2.0,1.7,2.35);ablakok(f,X+4.0,1.0,.85,1.1,z,-2.0)
    for x in(X+.35,X+2.8,X+5.2):doboz(x,-5.1,-1.2,.46,.46,3.75,f);doboz(x,-5.1,2.55,.6,.6,.12,SK())
    doboz(X+2.75,-5.1,2.67,5.9,.18,.2,GER());doboz(X+2.75,-2.12,2.67,5.9,.12,.2,GER())
    for i in range(10):doboz(X+.15+i*.58,-3.65,2.87,.1,3.7,.13,GER())
    lugas(X-.1,X+5.6,-5.5,-2.1,2.98);novenyfal(-4.0,-d/2-.02,.2,1.7,5.2,anyag("levelk",(.16,.30,.07),fe=.5,fs=3),80);cserepes(-1.35,-d/2-.4,0,2);cserepes(1.4,-d/2-.4,0,2)
    nyeregteto(0,0,h,w,d,1.75,f);kemeny(2.7,1.1,h+.95,1.1);doboz(0,-d/2-.34,h-.16,w+.6,.5,.12,GER())
def villa_g(): # keskeny, háromszintes faluház: boltíves kapu, végigfutó faerkély, a tető alatt nyitott padlás
    f=KF();z=anyag("zsaluz",(.13,.21,.14),fe=.3,fa=9);w,d,h=7.4,8.4,9.1;doboz(0,0,-1.4,w,d,8.35,f);sarkok(w,d,6.8);doboz(0,.55,6.95,w-.9,d-2.0,h-6.95,anyag("sotet",(.10,.075,.052),folt=0))
    lap([(-w/2,6.95),(-w/2,h),(w/2,h),(w/2,6.95)],[tegla(-1.72,7.35,2.75,1.5),tegla(1.72,7.35,2.75,1.5)],.45,f,Matrix.Translation((0,-d/2,0)))
    for o in(-1,1):lap([(-d/2,6.95),(-d/2,h),(d/2,h),(d/2,6.95)],[tegla(-1.9,7.35,2.9,1.4),tegla(1.9,7.35,2.9,1.4)],.45,f,OLD(o,w,d))
    doboz(0,d/2-.22,6.95,w,.44,h-6.95,f)
    for x in(-1.72,1.72):
        for i in range(6):doboz(x-1.2+i*.48,-d/2+.2,7.35,.09,.07,1.5,GER())
    koajto(-1.45,-d/2,2.2,2.75);ablakok(f,1.9,1.05,.85,1.15,z,-d/2)
    for x in(-2.2,2.2):ablakok(f,x,4.35,.9,1.5,z,-d/2);
    lap(tegla(0,3.95,1.0,2.15),[],.1,FA(),Matrix.Translation((0,-d/2-.05,0)))
    for o in(-1,1):
        for k in(-2.3,1.6):ablakok(f,k,4.35,.85,1.35,z,0,OLD(o,w,d));ablakok(f,k,1.1,.8,1.1,z,0,OLD(o,w,d))
    doboz(0,-d/2-.62,3.78,w+.1,1.25,.12,GER())
    for i in range(5):doboz(-w/2+.35+i*(w-.7)/4,-d/2-.55,3.56,.16,1.3,.22,GER())
    for i in range(3):doboz(-w/2+.1+i*(w-.2)/2,-d/2-1.18,3.9,.13,.13,3.15,GER())
    doboz(0,-d/2-1.18,4.84,w,.09,.1,GER())
    for i in range(27):doboz(-w/2+.15+i*(w-.3)/26,-d/2-1.18,3.9,.05,.05,.95,GER())
    cserep((-w/2-.2,-d/2-1.55,6.75),(w/2+.2,-d/2-1.55,6.75),(w/2+.2,-d/2-.02,7.2),(-w/2-.2,-d/2-.02,7.2));cserepes(2.5,-d/2-.95,3.9,3);cserepes(-2.6,-d/2-.95,3.9,2)
    novenyfal(3.0,-d/2-.02,.1,1.3,3.5,anyag("levelk",(.16,.30,.07),fe=.5,fs=3),60);nyeregteto(0,0,h,w,d,1.9,f);kemeny(-1.9,1.4,h+.85,1.1)
def templom():
    f=K();doboz(0,2,0,11,22,9.5,f);nyeregteto(0,2,9.5,22,11,3.4,f) if 0 else None
    # nyeregtető hosszában (gerinc az Y mentén)
    W=6;cserep((-W,13.6,9.4),(-W,-9.6,9.4),(0,-9.6,13),(0,13.6,13));cserep((W,-9.6,9.4),(W,13.6,9.4),(0,13.6,13),(0,-9.6,13));henger((0,-9.6,13.05),(0,13.6,13.05),.16,.16,CS(),6)
    lap([(-5.5,9.3),(0,12.9),(5.5,9.3)],[],.4,f,Matrix.Translation((0,-9.0,0)));lap([(-5.5,9.3),(0,12.9),(5.5,9.3)],[],.4,f,Matrix.Translation((0,12.6,0)))
    lap(iv(0,0,2.2,3.7,8),[],.1,FA(),Matrix.Translation((0,-9.08,0)));lap(iv(0,0,3.3,4.35,8),[iv(0,0,2.2,3.7,8)],.45,FEHER(),Matrix.Translation((0,-9.35,0)))
    k=[(1.15*math.cos(a*math.pi/8),7.6+1.15*math.sin(a*math.pi/8)) for a in range(16)];lap(k,[],.06,ABL(),Matrix.Translation((0,-9.05,0)));lap([(p*1.35,7.6+(q-7.6)*1.35) for p,q in k],[k],.3,FEHER(),Matrix.Translation((0,-9.25,0)))
    for s in(-1,1):
        for y in(-5.5,-1,3.5,8):ablakok(f,y,4.6,1.1,3.0,None,0,OLD(s,11,0),True,True)
        doboz(s*5.1,-9.1,0,1.1,.5,9.6,FEHER())
    # harangtorony
    tx,ty=8.2,5.5;doboz(tx,ty,0,5,5,20,f)
    for z in(6.6,13.2,19.9):doboz(tx,ty,z,5.4,5.4,.35,FEHER())
    for r in range(4):
        m=Matrix.Translation((tx,ty,0))@Matrix.Rotation(r*math.pi/2,4,"Z")@Matrix.Translation((0,-2.5,0))
        lap(tegla(0,20.2,5,5.4),[iv(-1.05,20.9,1.35,3.7,8),iv(1.05,20.9,1.35,3.7,8)],.55,f,m);lap(iv(0,14.4,1.0,2.6,6),[],.06,ABL(),m@Matrix.Translation((0,-.06,0)));lap(iv(0,8,.8,2.2,6),[],.06,ABL(),m@Matrix.Translation((0,-.04,0)))
        k=[(.95*math.cos(a*math.pi/8),18.2+.95*math.sin(a*math.pi/8)) for a in range(16)];lap(k,[],.12,FEHER(),m@Matrix.Translation((0,-.1,0)))
        lap(tegla(.0,18.2,.08,.75),[],.1,VAS(),m@Matrix.Translation((0,-.16,0)));lap(tegla(.27,18.16,.55,.08),[],.1,VAS(),m@Matrix.Translation((0,-.16,0)))
    doboz(tx,ty,25.6,5.5,5.5,.4,FEHER());doboz(tx,ty,20.2,.5,.5,1.0,FA())
    P=[(tx-2.9,ty-2.9,26),(tx+2.9,ty-2.9,26),(tx+2.9,ty+2.9,26),(tx-2.9,ty+2.9,26)];t=(tx,ty,31)
    for i in range(4):cserep(P[i],P[(i+1)%4],t,t)
    henger((tx,ty,31),(tx,ty,32.6),.06,.05,VAS(),6);doboz(tx,ty,32,.8,.06,.08,VAS());henger((tx,ty,22.6),(tx,ty,23.9),.85,.4,anyag("bronz",(.23,.17,.08)),12)
def oromzat(x0,y0,x1,y1,z,fal,lep=1.7): # fecskefarkú pártázat
    d=Vector((x1-x0,y1-y0));l=d.length;n=max(2,int(l/lep));a=math.atan2(d.y,d.x)
    for i in range(n):
        t=(i+.5)/n;m=Matrix.Translation((x0+d.x*t,y0+d.y*t,0))@Matrix.Rotation(a,4,"Z")@Matrix.Translation((0,-.28,0));lap([(-.5,z),(-.5,z+1.75),(0,z+1.05),(.5,z+1.75),(.5,z)],[],.56,fal,m)
def var():
    f=VK();S=[(-19,-11),(17,-13),(20,12),(-16,14)]
    for i in range(4):
        a,b=Vector(S[i]),Vector(S[(i+1)%4]);d=b-a;an=math.atan2(d.y,d.x);m=Matrix.Translation((a.x,a.y,0))@Matrix.Rotation(an,4,"Z");ly=[iv(d.length*.42,0,4,5,8)] if i==0 else []
        lap([(0,-3),(0,9),(d.length,9),(d.length,-3)] if i else [(0,0),(0,9),(d.length,9),(d.length,0)],ly,1.5,f,m@Matrix.Translation((0,-.75,0)));oromzat(a.x,a.y,b.x,b.y,9,f)
        if i==0:doboz(-.5,-11.9,-3,38,2,3,f)
        for q in range(1,int(d.length/7)):lap(iv(q*7,4,.9,1.7,6),[],.1,MELEG(),m@Matrix.Translation((0,-.82,0)))
    for i,(x,y) in enumerate(S):
        if i==2:continue
        doboz(x,y,-3,6,6,17,f);doboz(x,y,13.2,6.8,6.8,.9,f)
        for k in range(4):
            c=[(x-3.2,y-3.2),(x+3.2,y-3.2),(x+3.2,y+3.2),(x-3.2,y+3.2)];oromzat(*c[k],*c[(k+1)%4],14.1,f)
            m=Matrix.Translation((x,y,0))@Matrix.Rotation(k*math.pi/2,4,"Z")@Matrix.Translation((0,-3.05,0));lap(iv(0,8.4,1.0,2,6),[],.1,MELEG(),m)
    x,y=9,3;doboz(x,y,-3,8.4,8.4,34,f);doboz(x,y,30.4,9.8,9.8,1.3,f)                                   # öregtorony
    for k in range(4):
        c=[(x-4.7,y-4.7),(x+4.7,y-4.7),(x+4.7,y+4.7),(x-4.7,y+4.7)];oromzat(*c[k],*c[(k+1)%4],31.7,f)
        m=Matrix.Translation((x,y,0))@Matrix.Rotation(k*math.pi/2,4,"Z")@Matrix.Translation((0,-4.25,0))
        for q in range(6):lap([(-4.1+q*1.55,29.3),(-4.1+q*1.55,30.4),(-3.3+q*1.55,30.4)],[],.6,f,m@Matrix.Translation((0,-.5,0)))
        lap(iv(0,24.6,1.4,2.8,8),[],.1,MELEG(),m);lap(iv(-1.6,17,.8,1.8,6),[],.1,MELEG(),m);lap(iv(1.3,10.5,.8,1.8,6),[],.1,ABL(),m)
    doboz(x,y,31.7,4.4,4.4,3,f);P=[(x-2.8,y-2.8,34.7),(x+2.8,y-2.8,34.7),(x+2.8,y+2.8,34.7),(x-2.8,y+2.8,34.7)]
    for i in range(4):cserep(P[i],P[(i+1)%4],(x,y,37),(x,y,37))
    henger((x,y,37),(x,y,43),.08,.05,VAS(),6);halo([(x,y,42.8),(x+3.2,y+.3,42.6),(x+3.0,y-.1,40.9),(x,y,41)],[(0,1,2,3),(3,2,1,0)],anyag("zaszlo",(.62,.05,.06),fs=2))
    doboz(-7,4,0,14,9,8,f);kontyteto(-7,4,8,14,9,2.2)
def levelkep(nev,fn,S=512):
    im=bpy.data.images.new(nev,S,S,alpha=True);import numpy as np
    a=np.zeros((S,S,4),np.float32);fn(a,S);im.pixels.foreach_set(a[::-1].ravel());im.pack();return im
def ellipszis(a,S,cx,cy,rx,ry,ang,szin):
    import numpy as np
    r=int(max(rx,ry)+2);x0,x1,y0,y1=max(0,int(cx-r)),min(S,int(cx+r)),max(0,int(cy-r)),min(S,int(cy+r))
    if x1<=x0 or y1<=y0:return
    yy,xx=np.mgrid[y0:y1,x0:x1];dx,dy=xx-cx,yy-cy;c,s=math.cos(ang),math.sin(ang);u,v=(dx*c+dy*s)/rx,(-dx*s+dy*c)/ry;q=np.abs(v)-(1-u*u)*.9;m=(np.abs(u)<1)&(q<0)
    sh=.8+.35*(v>0)+.12*(np.abs(v)<.12);k=a[y0:y1,x0:x1]
    for i in range(3):k[...,i][m]=(szin[i]*sh)[m]
    k[...,3][m]=1
def lombkep(nev,alap,db,rx,ry,gyum=None,S=512):
    def fn(a,S):
        r=random.Random(5)
        for q in range(5): # ágak
            an=r.random()*6.28
            for t in range(60):ellipszis(a,S,S/2+math.cos(an)*t*3.4,S/2+math.sin(an)*t*3.4,3.2-t*.03,3.2-t*.03,0,(.16,.12,.08))
        for i in range(db):
            an=r.random()*6.28;d=math.sqrt(r.random())*S*.44;k=.55+.75*r.random();t=r.random();c=[alap[0][j]*(1-t)+alap[1][j]*t for j in range(3)];ellipszis(a,S,S/2+math.cos(an)*d,S/2+math.sin(an)*d,rx*(.7+.6*r.random()),ry*(.7+.6*r.random()),an+(r.random()-.5)*1.8,[x*k for x in c])
            if gyum and i>db*.55 and i%gyum[1]==0:g=S/2+math.cos(an)*d*.8,S/2+math.sin(an)*d*.8;ellipszis(a,S,*g,17,13,1.2,gyum[0]);
    return levelkep(nev,fn,S)
def lombanyag(nev,im):
    m=bpy.data.materials.new(nev);m.use_nodes=True;t=m.node_tree;b=t.nodes["Principled BSDF"];i=t.nodes.new("ShaderNodeTexImage");i.image=im;t.links.new(i.outputs[0],b.inputs["Base Color"]);t.links.new(i.outputs[1],b.inputs["Alpha"]);b.inputs["Roughness"].default_value=.85;m.surface_render_method="DITHERED";m["kulon"]="KESZ";return m
def lomb(pontok,meret,mat,n,seed=3):
    """levélcsomó-kártyák; a normálok a korona közepétől kifelé állnak"""
    r=random.Random(seed);v=[];f=[];uv=[];no=[];C=sum((Vector(p[:3]) for p in pontok),Vector())/len(pontok)
    for px,py,pz,pr in pontok:
        for i in range(n):
            d=Vector((r.gauss(0,1),r.gauss(0,1),r.gauss(0,.8))).normalized();p=Vector((px,py,pz))+d*pr*(.55+.45*r.random());a=Vector((r.gauss(0,1),r.gauss(0,1),r.gauss(0,1))).normalized();b=a.cross(d).normalized();c=(d*.45+a*.55).cross(b).normalized();s=meret*(.75+.5*r.random());q=len(v)
            for x,y in((-1,-1),(1,-1),(1,1),(-1,1)):v.append(p+b*x*s+c*y*s);uv.append(((x+1)/2,(y+1)/2));no.append(((p-C).normalized()+Vector((0,0,.55))).normalized())
            f.append((q,q+1,q+2,q+3))
    o=halo(v,f,mat,True);me=o.data;u=me.uv_layers.new(name="bake")
    for l in me.loops:u.data[l.index].uv=uv[l.vertex_index]
    me.normals_split_custom_set_from_vertices(no);o["lomb"]=1;return o
def torzs(pts,rs,mat,seg=7):
    for i in range(len(pts)-1):henger(pts[i],pts[i+1],rs[i],rs[i+1],mat,seg,False)
KEREG=lambda:anyag("kereg",(.25,.21,.165),fe=.5,fa=2.2,irany="X")
def olajfa(lod=0):
    k=KEREG();torzs([(0,0,-.3),(.12,.05,.7),(-.12,.1,1.4),(.1,0,1.9)],[.5,.36,.33,.25],k,6 if lod else 9);torzs([(.05,0,1.7),(.9,.3,2.6),(1.5,.4,3.2)],[.2,.13,.06],k,5);torzs([(0,.05,1.6),(-.9,-.3,2.5),(-1.4,-.5,3.3)],[.2,.13,.06],k,5);torzs([(0,0,1.8),(.1,.7,2.9),(0,.9,3.7)],[.18,.12,.05],k,5)
    m=lombanyag("level_olaj",lombkep("olaj",((.30,.36,.22),(.60,.66,.50)),1050,15,3.6));lomb([(1.3,.3,3.4,1.15),(-1.3,-.4,3.4,1.2),(0,.9,3.9,1.1),(0,-.3,4.2,1.25),(.5,-.9,3.2,.95),(-.6,.8,3.0,.9)],.62 if lod else .5,m,9 if lod else 26)
def olajfa_lod1():olajfa(1)
def citromfa(lod=0):
    torzs([(0,0,-.2),(.05,0,1.0),(0,.03,1.6)],[.11,.085,.06],KEREG(),6);m=lombanyag("level_citrom",lombkep("citrom",((.10,.22,.05),(.26,.42,.11)),420,24,10,((.98,.74,.06),7)));lomb([(0,0,2.1,.75),(.45,.1,1.8,.55),(-.45,-.1,1.85,.55),(0,-.4,1.7,.5),(.05,.2,2.6,.5)],.44 if lod else .36,m,8 if lod else 20)
def citromfa_lod1():citromfa(1)
def riva():
    """mahagóni sportcsónak, 8,2 m; orr +X"""
    m=anyag("mahagoni",(.36,.10,.03),fa=5.,irany="Y",fe=.15,kulon="mahagoni",ro=.12,er=0);kr=anyag("krom",(.75,.76,.78),kulon="krom",ro=.12,me=1.,folt=0);b=anyag("bor",(.86,.80,.68),fe=.12);fh=FEHER()
    n=15;H=[];
    for i in range(n):
        t=i/(n-1);x=-4.1+8.2*t;w=1.22*(1-max(0,(t-.45)/.55)**2.3)*(.9+.1*min(1,t*4));w=max(w,.02);z=.92+.32*t*t;k=-.32+.5*max(0,(t-.6)/.4)**2;H.append([(x,-w,z),(x,-w*.88,z*.45+k*.3),(x,-w*.5,k*.7),(x,0,k),(x,w*.5,k*.7),(x,w*.88,z*.45+k*.3),(x,w,z)])
    v=[p for s in H for p in s];f=[(i*7+j,i*7+j+1,(i+1)*7+j+1,(i+1)*7+j) for i in range(n-1) for j in range(6)];halo(v,f,m,True);halo(H[0],[tuple(range(7))[::-1]],m)
    # fedélzet két nyílással
    def fed(i0,i1,b0=0.):
        v=[];g=[]
        for i in range(i0,i1+1):x,w,z=H[i][6];v+=[(x,-w,z),(x,-w*.5,z+.07),(x,0,z+.1),(x,w*.5,z+.07),(x,w,z)]
        for i in range(i1-i0):
            for j in range(4):g.append((i*5+j,i*5+j+1,i*5+j+6,i*5+j+5))
        halo(v,[q[::-1] for q in g],m,True)
    fed(0,4);fed(8,n-1)
    for i in range(4,8):
        for s in(0,6):x,w,z=H[i][s];x1,w1,z1=H[i+1][s];q=.24*(1 if s==0 else -1);halo([(x,w,z),(x1,w1,z1),(x1,w1+q,z1+.03),(x,w+q,z+.03)],[(0,1,2,3) if s==0 else(3,2,1,0)],m)
    x0,x1=H[4][0][0],H[8][0][0];doboz((x0+x1)/2,0,.1,x1-x0,2.0,.08,fh);doboz(x0+.35,0,.2,.6,1.9,.55,b,fas=.08);doboz(x0+.1,0,.4,.2,1.9,.75,b,fas=.07);doboz(x1-.95,0,.2,.6,1.9,.5,b,fas=.08);doboz(x1-1.25,0,.4,.18,1.9,.68,b,fas=.07);doboz(x1-.12,0,.5,.2,1.9,.6,m)
    lap([(-1,1.12),(-.72,1.6),(.72,1.6),(1,1.12)],[],.03,UV(),Matrix.Translation((x1+.1,0,0))@Matrix.Rotation(math.pi/2,4,"Z")@Matrix.Rotation(-.45,4,"X") if 0 else Matrix.Translation((x1+.05,0,0))@Matrix.Rotation(math.pi/2,4,"Z"))
    for y in(-.42,-.21,0,.21,.42):doboz(2.2,y,H[10][0][2]+.075,3.0,.025,.02,fh)
    for s in(-1,1):
        for i in range(n-1):p,q=H[i][0 if s<0 else 6],H[i+1][0 if s<0 else 6];henger((p[0],p[1]*1.01,p[2]),(q[0],q[1]*1.01,q[2]),.03,.03,kr,5,False)
    henger((3.7,0,1.3),(3.7,0,1.45),.05,.05,kr,6);henger((-3.9,0,.95),(-3.9,0,1.9),.02,.02,kr,5)
def jacht():
    """32 m-es motoros jacht; orr +X"""
    f=anyag("gel",(.86,.87,.88),fe=.05,kulon="gel",ro=.15);t=anyag("teak",(.46,.29,.16),fa=8,irany="Y");u=UV();n=17;H=[]
    for i in range(n):
        q=i/(n-1);x=-16+32*q;w=3.5*(1-max(0,(q-.42)/.58)**2.2)*(.93+.07*min(1,q*5));w=max(w,.05);z=2.5+1.5*q*q;H.append([(x,-w,z),(x,-w*.97,z*.5),(x,-w*.75,-.2),(x,0,-1.0),(x,w*.75,-.2),(x,w*.97,z*.5),(x,w,z)])
    v=[p for s in H for p in s];halo(v,[(i*7+j,i*7+j+1,(i+1)*7+j+1,(i+1)*7+j) for i in range(n-1) for j in range(6)],f,True);halo(H[0],[tuple(range(7))[::-1]],f)
    halo([H[i][0] for i in range(n)]+[H[i][6] for i in range(n)],[(i,i+1,n+i+1,n+i) for i in range(n-1)],t)
    def szint(x0,x1,w,z,h,dl,ab=1):
        P=lambda k,zz,e:[(x0+k*.3,-w+e,zz),(x1-dl*k,-w*.8+e,zz),(x1-dl*k+1.2,0,zz),(x1-dl*k,w*.8-e,zz),(x0+k*.3,w-e,zz)];a,b=P(0,z,0),P(1,z+h,.15);halo(a+b,[(i,(i+1)%5,5+(i+1)%5,5+i) for i in range(5)]+[(5,6,7,8,9)],f)
        if ab:a,b=P(.28,z+h*.3,-.03),P(.8,z+h*.8,.1);halo(a+b,[(i,(i+1)%5,5+(i+1)%5,5+i) for i in range(5)],u)
        doboz((x0+x1-dl)/2-.8,0,z+h,x1-dl-x0+2.2,w*1.92,.14,f,fas=.05)
    szint(-11,9,3.0,2.75,2.4,3.4);szint(-9,4.5,2.6,5.25,2.2,2.8);szint(-6.5,1.5,2.1,7.55,1.1,1.6)
    doboz(-4,0,8.7,.5,3.6,1.7,f,ry=-.3);henger((-4.2,0,10),(-4.6,0,12.6),.07,.03,f,6);henger((-4.2,1.1,10.2),(-4.2,1.1,10.8),.45,.3,f,10);henger((-4.2,-1.1,10.2),(-4.2,-1.1,10.8),.45,.3,f,10)
    k=anyag("krom",(.75,.76,.78),kulon="krom",ro=.15,me=1.,folt=0)
    for s in(0,6):
        for i in range(9,n-1):p,q=Vector(H[i][s]),Vector(H[i+1][s]);henger(p+Vector((0,0,.9)),q+Vector((0,0,.9)),.03,.03,k,5,False);henger(p,p+Vector((0,0,.9)),.02,.02,k,5,False)
    for x in(-13.6,-12.4):doboz(x,0,2.6,.9,4.6,.5,anyag("parna",(.82,.80,.74)),fas=.1)
def terrazza():
    """a hegyperemről kinyúló acél-üveg kilátó; a perem az y=0 síkban, kifelé -Y"""
    a=anyag("acel",(.17,.18,.19),fe=.25,kulon="acel",ro=.42,me=.7);d=anyag("deszka",(.40,.30,.21),fa=6,irany="X");u=UV();W=26;M=11
    doboz(0,-M/2+1.5,-.12,W,M+3,.14,d);doboz(0,-M/2+1.5,-.5,W+.3,M+3.3,.36,a)
    for i in range(6):x=-W/2+.8+i*(W-1.6)/5;doboz(x,-M/2+1,-1.15,.32,M+2,.7,a);henger((x,-M+1.2,-1.0),(x,.4,-9.5),.2,.24,a,8);henger((x,-M*.45,-1.0),(x,.4,-5.2),.13,.13,a,8)
    doboz(0,-M+1.2,-1.45,W,.35,.35,a);doboz(0,-M*.45,-1.45,W,.3,.3,a)
    for i in range(6):
        x0=-W/2+.8+i*(W-1.6)/5
        if i<5:x1=x0+(W-1.6)/5;henger((x0,-M*.62,-4.4),(x1,-M*.62,-1.2),.07,.07,a,6);henger((x1,-M*.62,-4.4),(x0,-M*.62,-1.2),.07,.07,a,6)
    for i in range(14):x=-W/2+i*W/13;doboz(x,-M+.06,0,.07,.07,1.2,a)
    doboz(0,-M+.06,1.2,W,.1,.07,a);doboz(0,-M+.05,.12,W,.03,1.0,u)
    for s in(-1,1):
        doboz(s*W/2,-M/2+.5,1.2,.1,M+1,.07,a);doboz(s*W/2,-M/2+.5,.12,.03,M+1,1.0,u)
        for i in range(6):doboz(s*W/2,-M+i*2.1,0,.07,.07,1.2,a)
    for x in(-9,9): # napvitorlák
        henger((x,-3,0),(x,-3,4.4),.09,.07,a,8)
        for q in(-1,1):halo([(x,-3,4.5),(x+q*4,-6.2,3.5),(x+q*4,.4,3.5)],[(0,1,2),(2,1,0)],anyag("vitorla",(.88,.84,.74),fs=1.5))
def molo():
    d=anyag("deszka",(.42,.33,.24),fa=6,irany="X");c=FA();doboz(0,-9,.55,2.6,20,.14,d)
    for i in range(6):
        for s in(-1,1):henger((s*1.15,-i*3.7+.3,-3),(s*1.15,-i*3.7+.3,1.1 if i<5 else 1.3),.13,.13,c,7)
    p,v=anyag("piros",(.55,.05,.05),folt=0),FEHER()
    for x,y in((-3.4,-14),(3.4,-14),(-3.4,-6.5),(3.4,-6.5)): # csíkos kikötőcölöp
        for k in range(7):henger((x,y,-2+k*.75),(x,y,-1.25+k*.75),.15,.15,p if k%2 else v,8,k==6)
        henger((x,y,3.25),(x,y,3.6),.2,.05,anyag("arany",(.75,.5,.14),folt=0),8)
def vag(p,k): # p sokszög levágása a k konvex sokszögre (Sutherland-Hodgman)
    s=sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(k,k[1:]+k[:1]));k=k if s>0 else k[::-1]
    for a,b in zip(k,k[1:]+k[:1]):
        d=lambda q:(b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0]);o=[]
        for u,v in zip(p,p[1:]+p[:1]):
            e,f=d(u),d(v)
            if e>=0:o.append(u)
            if (e>=0)!=(f>=0):w=e/(e-f);o.append((u[0]+(v[0]-u[0])*w,u[1]+(v[1]-u[1])*w))
        p=o
        if len(p)<3:return[]
    return p
def irat(tx,sz,x,z,mat,M,y=0,vast=.05,bt="Inter-ExtraBold.otf",koz=1.):
    c=bpy.data.curves.new("t","FONT");f="/usr/share/fonts/opentype/inter/"+bt
    if os.path.exists(f):c.font=bpy.data.fonts.load(f,check_existing=True)
    c.body=tx;c.size=sz;c.align_x="CENTER";c.extrude=vast/2;c.bevel_depth=.008;c.bevel_resolution=0;c.space_character=koz;c.resolution_u=3;o=bpy.data.objects.new("t",c);bpy.context.scene.collection.objects.link(o);me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()));bpy.data.objects.remove(o)
    me.transform(M@Matrix.Translation((x,y,z))@Matrix.Rotation(math.pi/2,4,"X"));me.materials.clear();uj("t",me,mat)
def kapu():
    """rajt-cél kapu: márványoszlopok fénycsíkkal, acél rácstartó, címerpajzs, ötös rajtlámpa, két kijelző (a lámpa és a felirat a játékban él)"""
    mv=anyag("marvany",(.86,.85,.83),marvany=1,fe=.10,kulon="marvany",ro=.24);ac=anyag("acel",(.33,.345,.37),kulon="acel",ro=.42,me=.5,fe=.28,fs=2);ar=anyag("aranyf",(.95,.66,.24),kulon="aranyf",ro=.25,me=1.,folt=0,er=.25)
    kk=anyag("kekf",(.010,.026,.085),kulon="kekf",ro=.30,folt=0,er=1.2);fh=anyag("feherf",(.93,.93,.90),kulon="feherf",ro=.5,folt=0,er=.55);fk=anyag("feketef",(.012,.013,.015),kulon="feketef",ro=.4,folt=0);led=anyag("led_feher",(1.,.90,.74),kulon="led_feher",er=2.6,folt=0);W=9.6
    for s in(-1,1):
        x=s*W;doboz(x,0,-.8,2.2,2.2,1.5,mv,fas=.06);doboz(x,0,.7,1.9,1.9,.20,mv,fas=.05);doboz(x,0,.9,1.30,1.30,9.6,mv)
        for i in range(6):
            for q in(-1,1):doboz(x+q*.47,0,.92+i*1.6,.60,1.54,1.57,mv,fas=.018)
        for y in(-1,1):doboz(x,y*.665,1.05,.11,.05,9.3,led);[doboz(x+q*.115,y*.67,1.0,.03,.10,9.4,ar) for q in(-1,1)]
        doboz(x,0,10.5,1.72,1.72,.14,mv,fas=.04);doboz(x,0,10.64,1.98,1.98,.26,mv,fas=.07);doboz(x,0,10.90,1.6,1.6,.16,mv,fas=.04);doboz(x-s*.80,0,7.65,.12,1.9,2.4,ac,fas=.02)
        for y in(-.75,.75):
            for z in(7.95,9.75):henger((x-s*.72,y,z),(x-s*.93,y,z),.17,.17,ac,10)
    # rácstartó: négy öv, oszlopok, átlók
    X=8.85;n=12;d=2*X/n
    for y in(-.75,.75):
        for z in(7.95,9.75):henger((-X,y,z),(X,y,z),.095,.095,ac,10)
        for i in range(n+1):
            x=-X+i*d
            if 0<i<n:henger((x,y,7.95),(x,y,9.75),.05,.05,ac,7)
            if i<n:henger((x,y,7.95 if i%2 else 9.75),(x+d,y,9.75 if i%2 else 7.95),.055,.055,ac,7);henger((x,y,9.75 if i%2 else 7.95),(x+d,y,7.95 if i%2 else 9.75),.04,.04,ac,6)
    for z in(7.95,9.75):
        for i in range(n+1):x=-X+i*d;henger((x,-.75,z),(x,.75,z),.045,.045,ac,6);i<n and henger((x,-.75 if i%2 else .75,z),(x+d,.75 if i%2 else -.75,z),.035,.035,ac,6)
    # ötös rajtlámpa ellenzőkkel
    doboz(0,-.35,7.20,4.7,.16,.14,ac,fas=.02)
    for x in(-2.1,2.1):henger((x,-.35,7.3),(x,-.35,7.95),.04,.04,ac,7)
    for i in range(5):
        x=-1.72+i*.86;doboz(x,-.35,5.74,.70,.34,1.44,fk,fas=.04);henger((x,-.35,7.16),(x,-.35,7.24),.05,.05,ac,7)
        for z in(6.77,6.15):
            iv0=[math.radians(-8+196*k/12) for k in range(13)];lap([(.275*math.cos(a),.275*math.sin(a)) for a in iv0]+[(.252*math.cos(a),.252*math.sin(a)) for a in iv0[::-1]],[],.26,fk,Matrix.Translation((x,-.78,z)));henger((x,-.50,z),(x,-.535,z),.262,.262,ac,18)
    # kijelzők háza
    for s in(-1,1):
        doboz(s*5.35,-.35,6.06,3.44,.28,1.10,fk,fas=.03)
        for q in(-1.3,1.3):henger((s*5.35+q,-.35,7.1),(s*5.35+q,-.35,7.95),.035,.035,ac,7);henger((s*5.35+q,-.35,7.9),(s*5.35+q,-.75,7.95),.035,.035,ac,7)
    # címerpajzs mindkét oldalon
    def ki(e):
        p=[(2.2*u,1.72+.34*(1-abs(u)**1.7)) for u in[-1+i/8 for i in range(17)]]+[(2.2*math.cos(a)**.82,-.20-1.98*math.sin(a)) for a in[i/16*math.pi/2 for i in range(16)]]+[(0,-2.18)];p+=[(-x,z) for x,z in p[17:-1][::-1]];return[(x*e,z*e+.02*(1-e)) for x,z in p]
    for S,yy in((1,-1.12),(-1,1.12)):
        M=Matrix.Translation((0,yy,9.42))@(Matrix() if S>0 else Matrix.Rotation(math.pi,4,"Z"));T=lambda y:M@Matrix.Translation((0,y,0))
        lap(ki(1),[ki(.915)],.34,ar,T(-.08),.05);b=ki(.93);lap(vag([(-3,3),(3,3),(3,-.70),(-3,-.70)],b),[],.12,kk,T(-.07));lap(ki(.885),[ki(.862)],.09,ar,T(-.15));lap(vag([(-3,-.66),(3,-.66),(3,-.74),(-3,-.74)],ki(.862)),[],.10,ar,T(-.155))
        for i in range(-7,7):                                                                                    # a rétegek nem fednek át: messziről sem villognak
            for j in range(5):
                q=vag([(i*.33,-.70-j*.33),(i*.33+.33,-.70-j*.33),(i*.33+.33,-1.03-j*.33),(i*.33,-1.03-j*.33)],b)
                if q:lap(q,[],.12,fh if (i+j)%2 else fk,T(-.07))
        irat("CIRCUITO",.60,0,1.02,fh,M,-.125,.07,koz=1.04);irat("DEL",.34,0,.60,ar,M,-.125,.07);irat("GARDA",1.02,0,-.44,fh,M,-.13,.08)
        for s in(-1,1):doboz(0,0,0,1.0,.05,.035,ar).data.transform(T(-.13)@Matrix.Translation((s*1.02,0,.70)))
def kohid(): # púpos, egynyílású régi kőhíd a patak fölött; hossz X, a pályaszint z=0
    H=lambda x:3.3*(1-min(1,abs(x)/17)**1.7);k1=anyag("ko1",(1.18,1.14,1.05),kep="stone-wall",lept=.27,csorgas=.7,fe=.45,moha=1);kv=[anyag("iv%d"%i,c,kep="stone-wall",lept=.55+.1*i,fe=.35,csorgas=.35,moha=.7) for i,c in enumerate(((1.45,1.41,1.32),(1.18,1.13,1.04),(1.58,1.55,1.48)))];ut=anyag("macska",(1.05,.98,.86),kep="stone-wall",lept=.62,fe=.4)
    Z=-6.85;Rr=9.0;a=8.54;n=26;R.seed(5);fi0=math.asin(2.85/Rr);iv_=[(-Rr*math.cos(fi0+(math.pi-2*fi0)*i/n),Z+Rr*math.sin(fi0+(math.pi-2*fi0)*i/n)) for i in range(n+1)]
    X=[-17+34*i/28 for i in range(29)];kul=[(-17,-9)]+[(x,H(x)-.05) for x in X]+[(17,-9),(a,-9)]+iv_[::-1]+[(-a,-9)]
    for y in(-1.75,1.25):lap(kul,[],.5,k1,Matrix.Translation((0,y,0)))
    # boltozat, út, közfal
    v=[(x,y,z) for x,z in[(-a,-9)]+iv_+[(a,-9)] for y in(-1.7,1.7)];halo(v,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(n+2)],k1,True)
    v=[(x,y,H(x)+.02) for x in X for y in(-1.35,-.45,.45,1.35)];halo(v,[(4*i+j,4*i+4+j,4*i+5+j,4*i+1+j) for i in range(28) for j in range(3)],ut)
    # ívkövek egyenként, kétrétegű gyűrű
    m=25
    for s,y in((-1,-1.75),(1,1.75)):
        for r0,r1,ki,db in((Rr,Rr+.66,.11,m),(Rr+.68,Rr+.86,.17,m*2)):
            for i in range(db):
                g=.006;p=fi0*.55+(math.pi-1.1*fi0)*(i+g*3)/db;q=fi0*.55+(math.pi-1.1*fi0)*(i+1-g*3)/db;e=ki+R.uniform(-.03,.05);rr=r1+(R.uniform(-.03,.07) if db==m else 0)
                c=[(-r0*math.cos(p),Z+r0*math.sin(p)),(-rr*math.cos(p),Z+rr*math.sin(p)),(-rr*math.cos(q),Z+rr*math.sin(q)),(-r0*math.cos(q),Z+r0*math.sin(q))];lap(c,[],.4,kv[R.randrange(3)],Matrix.Translation((0,y-e if s<0 else y+e-.4,0)),.02)
    # mellvéd fedkövekkel, pihenőfülke szentképpel
    for s in(-1,1):
        o=[(x,H(x)-.3) for x in X];f=[(x,H(x)+.72) for x in X];lap(o[:1]+f+o[:0:-1],[],.42,k1,Matrix.Translation((0,s*1.62-.21,0)));x=-17
        while x<16.9:
            w=min(R.uniform(.7,1.25),17-x);c=x+w/2;d=math.atan2(H(x+w)-H(x),w);doboz(c,s*1.62+R.uniform(-.03,.03),H(c)+.70+R.uniform(-.01,.02),w-.025,R.uniform(.52,.62),R.uniform(.12,.17),kv[R.randrange(3)],fas=.02,ry=-d);x+=w
        for x in(-9.6,9.6):                                                                                   # támpillér lépcsős vállal
            doboz(x,s*2.05,-9,1.9,1.1,5.6,k1);lap([(-.95,-3.4),(-.95,-2.9),(.95,-2.9),(.95,-3.4)],[],1.0,kv[0],Matrix.Translation((x,s*2.0-.5,0)),.04);doboz(x,s*1.95,-2.9,1.5,.7,2.2,k1);doboz(x,s*1.95,-.75,1.7,.9,.16,kv[2],fas=.03)
    f=K();lap([(-.55,3.9),(-.55,5.2),(0,5.75),(.55,5.2),(.55,3.9)],[iv(0,4.25,.62,.95,8)],.55,f,Matrix.Translation((0,1.45,0)));doboz(0,1.85,4.2,.7,.08,1.1,anyag("kek",(.10,.20,.42),fs=2));cserep((-.75,1.3,5.12),(-.75,2.1,5.12),(0,2.1,5.9),(0,1.3,5.9),.3);cserep((.75,2.1,5.12),(.75,1.3,5.12),(0,1.3,5.9),(0,2.1,5.9),.3)
def malom(): # vízimalom: kőház, fakerék, vályú; az előlap (-Y) a patak felé
    ko=anyag("ko1",(1.18,1.14,1.05),kep="stone-wall",lept=.27,csorgas=.6,fe=.4,moha=.6);fa=anyag("nedvesfa",(.17,.115,.075),fa=5,fe=.5);zs=anyag("zsalu",(.10,.20,.15),fe=.3,fa=9);R.seed(3)
    haz(8.6,6.8,5.9,ko,zs,2,3,0,"nyereg",2.3,None);doboz(0,0,-6,8.8,7.0,6.1,ko);kemeny(2.6,1.2,7.2,1.9)
    doboz(-6.0,.6,-6,3.6,5.2,8.6,ko);cserep((-8.1,-2.3,2.55),(-4.2,-2.3,2.55),(-4.2,3.5,4.3),(-8.1,3.5,4.3));ablakok(ko,-6,.7,.8,1.1,None,-2.0)
    # kerék: két abroncs, küllők, lapátok
    cx,cy,cz,r=2.0,-4.75,-1.55,2.55;N=24
    for y in(cy-.55,cy+.55):
        for q0,q1 in((r-.24,r),(r-1.35,r-1.22)):
            for i in range(N):
                a,b=2*math.pi*i/N,2*math.pi*(i+1)/N;lap([(cx+q0*math.cos(a),cz+q0*math.sin(a)),(cx+q1*math.cos(a),cz+q1*math.sin(a)),(cx+q1*math.cos(b),cz+q1*math.sin(b)),(cx+q0*math.cos(b),cz+q0*math.sin(b))],[],.09,fa,Matrix.Translation((0,y-.045,0)))
        for i in range(8):a=math.pi*i/4;henger((cx,y,cz),(cx+(r-.05)*math.cos(a),y,cz+(r-.05)*math.sin(a)),.075,.06,fa,5)
    for i in range(N):
        a=2*math.pi*(i+.5)/N;doboz(0,0,-.25,.05,1.12,.52,fa).data.transform(Matrix.Translation((cx+(r-.2)*math.cos(a),cy,cz+(r-.2)*math.sin(a)))@Matrix.Rotation(-a+math.pi/2+.35,4,"Y"))
    henger((cx,cy-1.0,cz),(cx,-3.2,cz),.16,.16,fa,8);doboz(cx,cy-1.05,-6,.7,.5,4.3,ko)
    # favályú oszlopokon a kerék fölé
    for d,w,h in((-.42,.06,.42),(.42,.06,.42),(0,.84,.06)):doboz(6.2,cy+d,1.16,8.0,w,h,fa)
    for x in(4.6,7.2,9.8):
        for d in(-.5,.5):doboz(x,cy+d,-6,.16,.16,7.15,fa)
        doboz(x,cy,.98,.18,1.3,.16,fa)
    # erkély és lépcső
    for x in(-2.9,.1):doboz(x,-3.9,0,.16,.16,2.9,fa)
    doboz(-1.4,-3.75,2.85,3.6,1.0,.1,fa);korlat(-3.15,.35,-4.2,2.95,.95,.2,.7);cserepes(-1.4,-4.32,3.9,4)
    for i in range(4):doboz(0,-3.6-i*.3,-.18*i-.18,1.7,.34,.18,ko)
# ---------- rajtrács: kerekek, kerékkocsi, áramfejlesztő ----------
GUM=lambda:anyag("gumi",(.030,.030,.032),fe=.35,fs=5)
FELNI=lambda:anyag("felni",(.10,.105,.115),fe=.2,fs=4)
ACELF=lambda:anyag("acelf",(.36,.37,.39),fe=.3,fs=3)
PIROS=lambda:anyag("piros",(.50,.025,.022),fe=.3,fs=3)
SARGA=lambda:anyag("sarga",(.85,.55,.02),folt=0)
def kerek(c,ax="X",seg=26):
    """versenygumi felnivel; ax: a tengely iránya"""
    c=Vector(c);M=Matrix.Identity(3) if ax=="X" else Matrix.Rotation(math.pi/2,3,"Y")
    def forg(pr,mat,sima=True):
        v=[];f=[];K=len(pr)
        for j in range(seg):
            a=2*math.pi*j/seg
            for r,w in pr:v.append(c+M@Vector((w,math.cos(a)*r,math.sin(a)*r)))
        for j in range(seg):
            for i in range(K-1):q=(j+1)%seg;f.append((j*K+i,j*K+i+1,q*K+i+1,q*K+i))
        return halo(v,f,mat,sima)
    forg([(.212,-.148),(.262,-.168),(.318,-.163),(.342,-.140),(.350,-.10),(.351,0),(.350,.10),(.342,.140),(.318,.163),(.262,.168),(.212,.148)],GUM())
    for s in(-1,1):
        forg([(.292,s*.1672),(.301,s*.1668)] if s>0 else[(.301,s*.1668),(.292,s*.1672)],SARGA());forg([(.214,s*.150),(.200,s*.128),(.192,s*.06)] if s<0 else[(.192,s*.06),(.200,s*.128),(.214,s*.150)],FELNI())
        for k in range(10):
            a=2*math.pi*k/10;d=Vector((0,math.cos(a),math.sin(a)));henger(c+M@(d*.045+Vector((s*.112,0,0))),c+M@(d*.203+Vector((s*.088,0,0))),.017,.012,FELNI(),4,False)
        henger(c+M@Vector((s*.06,0,0)),c+M@Vector((s*.122,0,0)),.052,.044,FELNI(),12);henger(c+M@Vector((s*.12,0,0)),c+M@Vector((s*.142,0,0)),.026,.022,PIROS(),6)
    henger(c+M@Vector((-.05,0,0)),c+M@Vector((.05,0,0)),.19,.19,GUM(),16)
def cso(pts,r,mat,seg=6):
    for a,b in zip(pts,pts[1:]):henger(a,b,r,r,mat,seg)
def kerekkocsi(): # két álló kerék alacsony csővázas kocsin; a tolókar hátul (+Y)
    for y in(-.37,.37):kerek((0,y,.475))
    for x in(-.235,.235):cso([(x,-.78,.17),(x,.78,.17),(x,.93,.62),(x*.86,.99,1.00)],.017,PIROS(),7)
    for y in(-.78,-.02,.04,.74):cso([(-.235,y,.17),(.235,y,.17)],.015,PIROS(),6)
    cso([(-.202,.99,1.0),(.202,.99,1.0)],.019,GUM(),8);cso([(-.235,.93,.62),(.235,.93,.62)],.014,PIROS(),6)
    for x in(-.235,.235):
        for y in(-.62,.62):henger((x-.02,y,.065),(x+.02,y,.065),.065,.065,GUM(),12);doboz(x,y,.09,.05,.05,.07,ACELF())
def gumioszlop(): # négy fekvő kerék egymáson, raklapon
    for i in range(4):doboz(0,-.33+i*.22,.05,.78,.12,.03,FA())
    for x in(-.33,0,.33):doboz(x,0,0,.09,.78,.05,FA())
    for i in range(4):kerek((R.uniform(-.018,.018),R.uniform(-.018,.018),.255+i*.336),"Z",22)
def generator(): # csővázas áramfejlesztő két kerékkel, kábeldobbal
    X,Y,Z=.38,.27,.66
    for x in(-X,X):cso([(x,-Y,.14),(x,Y,.14),(x,Y,Z),(x,-Y,Z),(x,-Y,.14)],.017,PIROS(),7)
    for y in(-Y,Y):
        for z in(.14,Z):cso([(-X,y,z),(X,y,z)],.017,PIROS(),7)
    doboz(-.06,0,.16,.44,.36,.24,anyag("motor",(.15,.155,.16),fe=.4,fs=5),fas=.02)
    for i in range(7):doboz(-.24+i*.055,0,.40,.018,.30,.08,ACELF())
    doboz(0,0,.50,.62,.44,.13,PIROS(),fas=.035);henger((-.12,0,.63),(-.12,0,.665),.045,.045,GUM(),12);doboz(.27,-.05,.17,.18,.32,.28,GUM(),fas=.012)
    doboz(.10,-.235,.22,.34,.03,.20,anyag("panel",(.05,.055,.06),folt=0));
    for i in range(3):henger((.0+i*.10,-.25,.29),(.0+i*.10,-.262,.29),.026,.026,anyag("dugalj",(.02,.09,.30),folt=0),10)
    doboz(.04,-.252,.365,.10,.006,.035,SARGA());henger((.36,.1,.33),(.46,.1,.33),.05,.045,ACELF(),10)
    for x in(-X-.03,X+.03):henger((x-.025,.20,.13),(x+.025,.20,.13),.13,.13,GUM(),16);henger((x-.03,.20,.13),(x+.03,.20,.13),.07,.07,ACELF(),10)
    for x in(-X,X):cso([(x,-Y,.14),(x,-Y,.0)],.02,GUM(),6)
    a0=[]                                                                       # sárga kábel tekercsben a földön és egy szabad vége
    for i in range(64):a=i*.42;r=.20+.055*math.sin(i*.9)*.5+.03*(i%7)/7;a0.append((.72+math.cos(a)*r,-.12+math.sin(a)*r,.016+.0012*i))
    cso([(.27,-.22,.25),(.42,-.34,.05)]+a0,.0125,SARGA(),4)
def tabla_nyil(): # visszapillantó tükör és kis útmenti oltár a hajtűkhöz
    f=K();doboz(0,0,0,1.5,1.0,1.6,f);lap([(-.8,1.6),(-.8,2.9),(0,3.6),(.8,2.9),(.8,1.6)],[iv(0,1.75,.9,1.3,8)],.9,FEHER(),Matrix.Translation((0,-.45,0)));doboz(0,.3,1.7,1.1,.1,1.6,anyag("kek",(.10,.20,.42),fs=2));cserep((-1.05,-.6,2.85),(-1.05,.6,2.85),(0,.6,3.75),(0,-.6,3.75));cserep((1.05,.6,2.85),(1.05,-.6,2.85),(0,-.6,3.75),(0,.6,3.75))
# távoli változat: néhány doboz és tetősík, amelyre a részletes modell képe sül (kijelölt -> aktív)
def tavtest(n):
    v=[];f=[]
    def q(*p):k=len(v);v.extend(p);f.append(tuple(range(k,k+len(p))))
    def test(x,y,w,d,z0,h):
        a,b,c,e=x-w/2,x+w/2,y-d/2,y+d/2;q((a,c,z0),(b,c,z0),(b,c,h),(a,c,h));q((b,e,z0),(a,e,z0),(a,e,h),(b,e,h));q((b,c,z0),(b,e,z0),(b,e,h),(b,c,h));q((a,e,z0),(a,c,z0),(a,c,h),(a,e,h))
    def konty(w,d,h,m):
        W,D=w/2+.55,d/2+.55;g=max(0,W-D);a,b,c,e=(-W,-D,h),(W,-D,h),(W,D,h),(-W,D,h);l,r=(-g,0,h+m),(g,0,h+m)
        if g:q(a,b,r,l);q(c,e,l,r)
        else:q(a,b,r);q(c,e,r)
        q(b,c,r);q(e,a,l)
    if n=="villa_a":test(0,0,15,10,-1.5,7.2);konty(15,10,7.2,2.35)
    if n=="villa_b":test(0,0,9.5,9,-1.5,10.4);konty(9.5,9,10.4,1.95)
    if n=="villa_c":
        test(0,0,12,8.5,-.6,6.6);W,D=6.45,4.7;q((-W,-D,6.65),(W,-D,6.65),(W,0,8.85),(-W,0,8.85));q((W,D,6.65),(-W,D,6.65),(-W,0,8.85),(W,0,8.85))
        for s in(-1,1):p=[(s*6,-4.25*s,6.6),(s*6,4.25*s,6.6),(s*6,0,8.7)];q(*p)
        test(7.6,.6,3.6,6.4,-.6,3.3);q((5.9,-3.1,3.15),(9.8,-3.1,3.15),(9.8,4.2,4.65),(5.9,4.2,4.65))
    if n=="villa_d":
        test(0,0,8.4,9.6,-1.5,10.2);W,D=4.65,5.25;q((-W,-D,10.2),(W,-D,10.2),(W,0,12.2),(-W,0,12.2));q((W,D,10.2),(-W,D,10.2),(-W,0,12.2),(W,0,12.2))
        for s in(-1,1):p=[(s*4.2,-4.8*s,10.2),(s*4.2,4.8*s,10.2),(s*4.2,0,12.0)];q(*p)
    if n=="villa_e":
        test(0,0,13,9,-1.5,6.9);konty(13,9,6.9,2.0);test(3.6,1.2,4,4,7,11.7);W=2.45
        for a in range(4):
            c1=[(-W,-W),(W,-W),(W,W),(-W,W)];p,r=c1[a],c1[(a+1)%4];q((3.6+p[0],1.2+p[1],11.7),(3.6+r[0],1.2+r[1],11.7),(3.6,1.2,13.05))
    def nyereg(w,d,h,m,x=0):
        W,D=w/2+.45,d/2+.45;q((x-W,-D,h),(x+W,-D,h),(x+W,0,h+m),(x-W,0,h+m));q((x+W,D,h),(x-W,D,h),(x-W,0,h+m),(x+W,0,h+m))
        for s in(-1,1):p=[(x+s*w/2,-d/2*s,h),(x+s*w/2,d/2*s,h),(x+s*w/2,0,h+m-.15)];q(*p)
    if n=="villa_f":
        test(0,0,9.6,7.6,-1.4,6.3);nyereg(9.6,7.6,6.3,1.75);test(7.4,.8,5.2,5.6,-1.4,3.2);X=4.8;q((X+5.65,-2.35,3.2),(X+5.65,3.95,3.2),(X-.05,3.95,4.75),(X-.05,-2.35,4.75));q((X,-2,3.15),(X+5.2,-2,3.15),(X,-2,4.6));q((X+5.2,3.6,3.15),(X,3.6,3.15),(X,3.6,4.6));q((X-.1,-5.4,3.0),(X+5.6,-5.4,3.0),(X+5.6,-2.1,3.0),(X-.1,-2.1,3.0));test(-5.4,-.6,1.2,5.8,-1.,2.0)
    if n=="villa_g":test(0,0,7.4,8.4,-1.4,9.1);nyereg(7.4,8.4,9.1,1.9);q((-3.8,-5.4,3.85),(3.8,-5.4,3.85),(3.8,-4.2,3.85),(-3.8,-4.2,3.85));q((-3.8,-5.4,3.85),(3.8,-5.4,3.85),(3.8,-5.4,4.9),(-3.8,-5.4,4.9));q((-3.9,-5.75,6.75),(3.9,-5.75,6.75),(3.9,-4.2,7.2),(-3.9,-4.2,7.2))
    me=bpy.data.meshes.new("tav");me.from_pydata(v,[],f);me.update();o=bpy.data.objects.new("tav",me);bpy.context.scene.collection.objects.link(o);return o
KETREC={} # modellenként eltérő sütési távolság (alap: 1 m)
def tavoli(nev,forras,ki,S=512):
    sc=bpy.context.scene;o=tavtest(nev);bpy.ops.object.select_all(action="DESELECT");o.select_set(True);bpy.context.view_layer.objects.active=o;o.data.uv_layers.new(name="bake")
    bpy.ops.object.mode_set(mode="EDIT");bpy.ops.mesh.select_all(action="SELECT");bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.01);bpy.ops.object.mode_set(mode="OBJECT")
    im=bpy.data.images.new(nev+"_tav",S,S,alpha=False);q=bpy.data.materials.new(nev+"_tav");q.use_nodes=True;b=q.node_tree.nodes["Principled BSDF"];b.inputs["Roughness"].default_value=.9;t=q.node_tree.nodes.new("ShaderNodeTexImage");t.image=im;q.node_tree.nodes.active=t;o.data.materials.append(q)
    forras.select_set(True);bk=sc.render.bake;bk.use_selected_to_active=True;bk.cage_extrusion=KETREC.get(nev,1.0);bk.max_ray_distance=4.5+KETREC.get(nev,1.0)-1.0;bpy.ops.object.bake(type="COMBINED",use_clear=True,margin=6);bk.use_selected_to_active=False;im.pack();q.node_tree.links.new(t.outputs[0],b.inputs["Base Color"])
    bpy.ops.object.select_all(action="DESELECT");o.select_set(True);p=os.path.join(ki,"g_"+nev+"_lod1.glb");bpy.ops.export_scene.gltf(filepath=p,export_format="GLB",use_selection=True,export_image_format="WEBP",export_image_quality=80,export_yup=True);print("KÉSZ",nev+"_lod1",os.path.getsize(p)//1024,"KB",flush=True);bpy.data.objects.remove(o)
MERET=dict(villa_a=2048,villa_b=1024,villa_c=2048,villa_d=2048,villa_e=2048,villa_f=1536,villa_g=1536,templom=2048,var=2048,riva=1024,jacht=1024,terrazza=1024,molo=1024,kapu=1024,tabla_nyil=512,kohid=1024,malom=1024,kerekkocsi=1024,gumioszlop=512,generator=512,olajfa=256,olajfa_lod1=128,citromfa=128,citromfa_lod1=64)
def csakbake(o):
    for n in[l.name for l in o.data.uv_layers if l.name!="bake"]:o.data.uv_layers.remove(o.data.uv_layers[n])
def kesz(nev,ki):
    import numpy as np
    sc=bpy.context.scene;sut=[];kul={}
    for o in OB:
        m=o.data.materials[0];k=m.get("kulon","")
        if not k:sut.append(o)
        else:kul.setdefault(m.name,[]).append(o)
    vegso=[]
    def egy(l,n):
        bpy.ops.object.select_all(action="DESELECT")
        for o in l:o.select_set(True)
        bpy.context.view_layer.objects.active=l[0]
        if len(l)>1:bpy.ops.object.join()
        o=bpy.context.view_layer.objects.active;o.name=o.data.name=n;return o
    # a színezett külön anyagok (márvány, mahagóni, karbon) is az atlaszra sülnek, de saját fényük marad
    sutkul=[n for n in kul if n in("marvany","mahagoni","gel","karbon","acel")]
    if sut or sutkul:
        a=egy(sut+[o for n in sutkul for o in kul[n]],nev);S=MERET.get(nev,1024);u=a.data.uv_layers.new(name="bake");a.data.uv_layers.active=u;u.active_render=True
        bpy.ops.object.mode_set(mode="EDIT");bpy.ops.mesh.select_all(action="SELECT");bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.0015,area_weight=0,correct_aspect=True,scale_to_bounds=False);bpy.ops.uv.pack_islands(margin=.0012);bpy.ops.object.mode_set(mode="OBJECT")
        im=bpy.data.images.new(nev+"_szin",S,S,alpha=False);im.colorspace_settings.name="sRGB"
        for m in a.data.materials:n=m.node_tree.nodes.new("ShaderNodeTexImage");n.image=im;m.node_tree.nodes.active=n;n.select=True
        sc.render.bake.margin=6;bpy.ops.object.bake(type="COMBINED",use_clear=True);im.pack()
        if nev.startswith("villa"):tavoli(nev,a,ki)
        nm=[]
        for i,m in enumerate(a.data.materials):
            q=bpy.data.materials.new(m.name if m.get("kulon","") else nev);q.use_nodes=True;b=q.node_tree.nodes["Principled BSDF"];t=q.node_tree.nodes.new("ShaderNodeTexImage");t.image=im;q.node_tree.links.new(t.outputs[0],b.inputs["Base Color"]);b.inputs["Roughness"].default_value=m["ro"] if m.get("kulon","") else .86;b.inputs["Metallic"].default_value=m["me"] if m.get("kulon","") else 0;nm.append((m,q))
        kozos=next((q for m,q in nm if not m.get("kulon","")),None)
        for i,(m,q) in enumerate(nm):a.data.materials[i]=q if m.get("kulon","") else kozos
        csakbake(a);vegso.append(a)
    for n,l in kul.items():
        if n in sutkul:continue
        o=egy(l,n);m=l[0].data.materials[0] if 0 else o.data.materials[0]
        if m["kulon"]!="KESZ":
            q=bpy.data.materials.new(n);q.use_nodes=True;b=q.node_tree.nodes["Principled BSDF"];b.inputs["Base Color"].default_value=(*m["szin"],1);b.inputs["Roughness"].default_value=m["ro"];b.inputs["Metallic"].default_value=m["me"]
            if m["er"]:b.inputs["Emission Color"].default_value=(*m["szin"],1);b.inputs["Emission Strength"].default_value=m["er"]
            o.data.materials[0]=q
        csakbake(o)
        vegso.append(o)
    bpy.ops.object.select_all(action="DESELECT")
    for o in vegso:o.select_set(True)
    f=os.path.join(ki,"g_"+nev+".glb");bpy.ops.export_scene.gltf(filepath=f,export_format="GLB",use_selection=True,export_image_format="WEBP",export_image_quality=66 if nev in("villa_f","villa_g") else 80,export_animations=False,export_tangents=False,export_yup=True)
    tri=sum(len(p.vertices)-2 for o in vegso for p in o.data.polygons);print("KÉSZ",nev,tri,"háromszög",os.path.getsize(f)//1024,"KB",flush=True)
    if os.environ.get("KEP"): # próbakép
        import mathutils
        mn=Vector((1e9,)*3);mx=-mn
        for o in vegso:
            for c in o.bound_box:mn=Vector(map(min,mn,c));mx=Vector(map(max,mx,c))
        c=(mn+mx)/2;r=(mx-mn).length/2;cam=bpy.data.cameras.new("k");co=bpy.data.objects.new("k",cam);sc.collection.objects.link(co);cam.lens=45;d=Vector((.55,-1,.38)).normalized();co.location=c+d*r*2.7;co.rotation_euler=(-d).to_track_quat("-Z","Y").to_euler();sc.camera=co
        for o in list(sc.collection.objects):
            if o not in vegso and o.type=="MESH":o.hide_render=True
        for l in bpy.data.lights:l.energy=2.6;l.angle=.02
        sc.objects["n"].rotation_euler=(.75,.0,.7);sc.world.node_tree.nodes["Background"].inputs[0].default_value=(.55,.68,.85,1);sc.world.node_tree.nodes["Background"].inputs[1].default_value=.6
        sc.render.resolution_x,sc.render.resolution_y=640,480;sc.cycles.samples=20;sc.render.filepath=os.path.join(os.environ["KEP"],nev+".png");bpy.ops.render.render(write_still=True)
if __name__=="__main__":
    ki=sys.argv[1]
    for n in sys.argv[2:] or list(MERET):
        tiszta();globals()[n]();kesz(n,ki)
