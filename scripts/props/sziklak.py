"""Mészkő sziklaelemek Blenderben (bpy). Használat: python sziklak.py <kimenet mappa> [név ...]   (név nélkül mind, a végén: egybe)
Réteges, függőlegesen hasadozott kőtömbök egyesítve (voxel remesh), zajjal koptatva, majd ritkítva; a részletes felület normáljai
és a sarkok árnyéka (Cycles AO, csúcsszínben) rákerül a ritka hálóra. Az anyagot a játék adja. Méter; előlap -Y (a játékban +Z)."""
import bpy,sys,os,math,random
from mathutils import Vector,Matrix,noise
KI=sys.argv[1];NEV=sys.argv[2:]
def tiszta():
    bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;s.render.engine="CYCLES";s.cycles.device="CPU";s.cycles.samples=32
    w=bpy.data.worlds.new("w");s.world=w;w.light_settings.distance=2.6
def tomb(r,c,m,rot,v,f):
    """egy szabálytalan kőtömb: ferdére vágott, letört sarkú hasáb"""
    q=Matrix.Rotation(rot[2],3,"Z")@Matrix.Rotation(rot[0],3,"X")@Matrix.Rotation(rot[1],3,"Y");o=len(v)
    for x in(-1,1):
        for y in(-1,1):
            for z in(-1,1):v.append(Vector(c)+q@Vector((x*m[0]*r.uniform(.78,1.05),y*m[1]*r.uniform(.8,1.05),z*m[2]*r.uniform(.84,1.04))))
    for a in((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)):f.append([o+i for i in a])
def retegek(r,W,H,prof,vast=(.7,2.6),szel=(1.2,4.2),dol=.05,ki=.75):
    """kőrétegek alulról fölfelé; prof(x,z) az előlap mélysége (kifelé pozitív)"""
    v=[];f=[];z=-.6;h0=0
    for i in range(5): # tömör mag a tömbök mögött, hogy sehol ne lehessen átlátni
        a=H*.92/5;b=W*(.40-.035*i);e=.25*sum(prof(x,(i+.5)*a) for x in(-b*.7,-b*.25,b*.25,b*.7))*.55-.25;tomb(r,(0,(1.6-e)/2,(i+.5)*a-.3),(b,(1.6+e)/2,a*.62),(0,0,r.gauss(0,.05)),v,f)
    while z<H:
        t=r.uniform(*vast)*(1.25 if r.random()<.2 else 1);x=-W/2-r.random();rk=r.uniform(-.35,.45)
        while x<W/2:
            b=r.uniform(*szel)*(.6 if t<.8 else 1);cx=x+b/2;szeli=1-min(1,max(0,(abs(cx)-W*.30)/(W*.22)));te=1-min(1,max(0,(z-H*.72)/(H*.34)))
            e=prof(cx,z)*(.25+.75*szeli)*(.35+.65*te)+(rk+r.uniform(-ki,ki)*.8)*(.4+.6*szeli)
            if r.random()>.02+.45*(1-szeli)*(z>H*.45):tomb(r,(cx,-e/2+.6,z+t/2+(cx*dol)),(b/2*.985,max(.5,e/2+1.1),t/2*1.02),(r.gauss(0,.05),dol+r.gauss(0,.035),r.gauss(0,.10)),v,f)
            x+=b
        z+=t*.97
    return v,f
def kozet(nev,v,f,vox,haromszog,durva=1.,hat=None,seed=0):
    me=bpy.data.meshes.new(nev);me.from_pydata([tuple(p) for p in v],[],f);me.update();o=bpy.data.objects.new(nev,me);bpy.context.scene.collection.objects.link(o);bpy.context.view_layer.objects.active=o;o.select_set(True)
    md=o.modifiers.new("r","REMESH");md.mode="VOXEL";md.voxel_size=vox;bpy.ops.object.modifier_apply(modifier="r")
    md=o.modifiers.new("s","SMOOTH");md.iterations=2;md.factor=.42;bpy.ops.object.modifier_apply(modifier="s")
    me=o.data;n=[x.normal.copy() for x in me.vertices];E=Vector((seed*7.3,seed*3.1,seed*1.7))
    for i,x in enumerate(me.vertices): # vízszintes rétegzettség + repedések + szemcse
        p=x.co+E;q=Vector((p.x*.55,p.y*.55,p.z*2.4));d=.11*noise.fractal(q,1.,2.,4)+.085*noise.fractal(p*2.3,.8,2.1,3);k=abs(noise.noise(Vector((p.x*.9+.35*noise.noise(p*.8),p.y*.9,p.z*.16))));d-=.20*max(0,1-k/.055)
        k=abs(noise.noise(Vector((p.x*.21,p.y*.21,p.z*1.15+.3*noise.noise(p*.6)))));d-=.13*max(0,1-k/.05);x.co+=n[i]*d*durva
    me.update()
    if hat is not None: # a falba süllyedő hátoldal nem kell
        import bmesh;b=bmesh.new();b.from_mesh(me);bmesh.ops.delete(b,geom=[q for q in b.faces if q.calc_center_median().y>hat],context="FACES");b.to_mesh(me);b.free()
    for p in me.polygons:p.use_smooth=True
    fin=o;ki=[]
    for lod,n3 in enumerate(haromszog):
        q=fin.copy();q.data=fin.data.copy();q.hide_render=False;q.name=q.data.name=nev+("_lod1" if lod else "");bpy.context.scene.collection.objects.link(q);bpy.ops.object.select_all(action="DESELECT");q.select_set(True);bpy.context.view_layer.objects.active=q
        t=sum(len(p.vertices)-2 for p in q.data.polygons);md=q.modifiers.new("d","DECIMATE");md.ratio=min(1,n3/t);bpy.ops.object.modifier_apply(modifier="d")
        md=q.modifiers.new("n","DATA_TRANSFER");md.object=fin;md.use_loop_data=True;md.data_types_loops={"CUSTOM_NORMAL"};md.loop_mapping="POLYINTERP_NEAREST";bpy.ops.object.modifier_apply(modifier="n")
        q.data.color_attributes.new("ao","BYTE_COLOR","POINT");q.data.color_attributes.active_color_index=0;q.data.color_attributes.render_color_index=0
        fin.hide_render=True;m=bpy.data.materials.new("ko");q.data.materials.append(m);bpy.context.scene.render.bake.target="VERTEX_COLORS";bpy.ops.object.bake(type="AO");q.hide_render=True;ki.append(q)
    bpy.data.objects.remove(fin);return ki
R=random.Random
def fal(): # széles, nagyjából függőleges falrész, középen kihasasodik
    r=R(11);v,f=retegek(r,11,12,lambda x,z:1.5+.8*math.sin(z*.55+x*.3)+.5*math.sin(x*.9));return kozet("fal",v,f,.12,(5200,1100),1,1.2,1)
def orr(): # magas, kiugró pillér
    r=R(23);v,f=retegek(r,7,15,lambda x,z:3.4*math.exp(-(x/2.1)**2)*(1-.028*z)+.5*math.sin(z*.8),(.9,3.0),(1.1,3.0),-.04);return kozet("orr",v,f,.12,(4800,1000),1,1.2,2)
def eresz(): # áthajló kőpad: alul beugrik, fölül kilóg
    r=R(37);v,f=retegek(r,10,7.5,lambda x,z:(.35 if z<2.6 else 2.9)+.35*math.sin(x*.8+z),(.6,1.9),(1.4,4.4),.06,.5);return kozet("eresz",v,f,.11,(4200,900),1,1.2,3)
def bordas(): # függőleges hasadékokkal tagolt fal
    r=R(41);v,f=retegek(r,9,13,lambda x,z:1.6+1.0*abs(math.sin(x*1.25+.6))*(1+.02*z),(1.8,4.6),(.9,2.3),.02,.55);return kozet("bordas",v,f,.12,(5000,1050),1,1.2,4)
def halom(): # leomlott tömbök a fal tövében
    r=R(53);v=[];f=[]
    for i in range(17):
        a=r.uniform(.35,1.25)*(1 if i>5 else 1.35);x=r.gauss(0,1.9);y=r.gauss(0,.75);tomb(r,(x,y,a*.35+max(0,1.1-abs(x)*.45-abs(y)*.5)*r.random()),(a*r.uniform(.6,1),a*r.uniform(.5,.9),a*r.uniform(.4,.7)),(r.uniform(-.6,.6),r.uniform(-.6,.6),r.uniform(0,6.28)),v,f)
    return kozet("halom",v,f,.075,(2600,520),.45,None,5)
def ko(): # egyetlen kopott szikladarab
    r=R(61);v=[];f=[];tomb(r,(0,0,.35),(.95,.75,.6),(.2,.12,.4),v,f);tomb(r,(.35,-.2,.5),(.6,.55,.55),(-.3,.3,1.1),v,f);return kozet("ko",v,f,.05,(700,160),.4,None,6)
FN=dict(fal=fal,orr=orr,eresz=eresz,bordas=bordas,halom=halom,ko=ko)
def ment(l,p):
    bpy.ops.object.select_all(action="DESELECT")
    for q in l:q.select_set(True)
    bpy.ops.export_scene.gltf(filepath=p,export_format="GLB",use_selection=True,export_yup=True,export_materials="NONE",export_texcoords=False,export_vertex_color="ACTIVE",export_all_vertex_colors=False);print("KÉSZ",os.path.basename(p),os.path.getsize(p)//1024,"KB",[(q.name,sum(len(x.vertices)-2 for x in q.data.polygons)) for q in l],flush=True)
if NEV==["egybe"]: # a részek egyetlen fájlba
    tiszta()
    for n in FN:bpy.ops.import_scene.gltf(filepath=os.path.join(KI,"_"+n+".glb"))
    ment([o for o in bpy.context.scene.objects if o.type=="MESH"],os.path.join(KI,"g_sziklak.glb"))
else:
    for n in NEV or FN:tiszta();ment(FN[n](),os.path.join(KI,"_"+n+".glb"))
