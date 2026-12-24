"""Öreg olajfa: csavarodó, bordás törzs, ágvégi lombfelhők rajzolt, keskeny ezüstös levelekből. Közeli modell + távoli kép három nézetből.
1) python3 olajfa.py <mappa>              -> g_olajfa.glb és a képei (numpy, PIL)
2) <bpy python> olajfa.py <mappa> fotoz   -> nezet0..2.png (Cycles, áttetsző háttér)
3) python3 olajfa.py <mappa> tavoli       -> g_olajfa_lod1.glb"""
import sys,os,math,json,struct,io
import numpy as np
KI=sys.argv[1];MOD=sys.argv[2] if len(sys.argv)>2 else "";NEZ=3;KW,KH=6.6,6.0
def glb(f,reszek):
    """reszek: (anyagnév, vágott-e, pos, nor, uv, index, PIL kép)"""
    j=dict(asset=dict(version="2.0"),extensionsUsed=["EXT_texture_webp"],extensionsRequired=["EXT_texture_webp"],scene=0,scenes=[dict(nodes=[0])],nodes=[dict(mesh=0)],meshes=[dict(primitives=[])],materials=[],textures=[],images=[],samplers=[dict(magFilter=9729,minFilter=9987)],accessors=[],bufferViews=[],buffers=[{}]);b=b""
    def bv(d,**k):
        nonlocal b
        b+=b"\0"*(-len(b)%4);j["bufferViews"].append(dict(buffer=0,byteOffset=len(b),byteLength=len(d),**k));b+=d;return len(j["bufferViews"])-1
    def ac(a,t,ct,**k):j["accessors"].append(dict(bufferView=bv(a.tobytes()),componentType=ct,count=len(a) if t!="SCALAR" else a.size,type=t,**k));return len(j["accessors"])-1
    for n,vag,p,no,uv,ix,im in reszek:
        q=io.BytesIO();im.save(q,"WEBP",quality=84,method=6);i=len(j["images"]);j["images"].append(dict(mimeType="image/webp",bufferView=bv(q.getvalue())));j["textures"].append(dict(sampler=0,extensions=dict(EXT_texture_webp=dict(source=i))))
        m=dict(name=n,doubleSided=vag,pbrMetallicRoughness=dict(baseColorTexture=dict(index=i),metallicFactor=0,roughnessFactor=.85))
        if vag:m.update(alphaMode="MASK",alphaCutoff=.45)
        j["materials"].append(m);p=np.asarray(p,"<f4");no=np.asarray(no,"<f4");no/=np.linalg.norm(no,axis=1,keepdims=True)+1e-9
        j["meshes"][0]["primitives"].append(dict(material=i,attributes=dict(POSITION=ac(p,"VEC3",5126,min=p.min(0).tolist(),max=p.max(0).tolist()),NORMAL=ac(no,"VEC3",5126),TEXCOORD_0=ac(np.asarray(uv,"<f4"),"VEC2",5126)),indices=ac(np.asarray(ix,"<u2").ravel(),"SCALAR",5123)))
    b+=b"\0"*(-len(b)%4);j["buffers"][0]["byteLength"]=len(b);t=json.dumps(j,separators=(",",":")).encode();t+=b" "*(-len(t)%4)
    open(f,"wb").write(struct.pack("<III",0x46546C67,2,28+len(t)+len(b))+struct.pack("<II",len(t),0x4E4F534A)+t+struct.pack("<II",len(b),0x004E4942)+b)
    print(f,sum(len(r[5]) for r in reszek),"háromszög",os.path.getsize(f)//1024,"KB")
def szetfolyat(im):
    """a levelek színe a vágott részre is kifolyik, hogy a széleken ne legyen sötét szegély"""
    from PIL import Image
    a=np.asarray(im).astype(float);c=a[...,:3]*(a[...,3:]/255);w=a[...,3]/255
    for r in(2,6,18,50):
        fy,fx=np.fft.fftfreq(w.shape[0])[:,None],np.fft.rfftfreq(w.shape[1])[None];G=np.exp(-2*(np.pi*r)**2*(fy**2+fx**2));B=lambda x:np.fft.irfft2(np.fft.rfft2(x)*G,s=w.shape)
        W=B(w);C=np.stack([B(c[...,i]) for i in range(3)],-1);m=(w<.02)&(W>.004);c[m]=(C[m]/W[m][:,None]);w[m]=1.
    a[...,:3]=np.where(a[...,3:]>128,a[...,:3],c);return Image.fromarray(np.clip(a,0,255).astype("uint8"),"RGBA")
def levelkep():
    from PIL import Image,ImageDraw
    r=np.random.default_rng(5);S=2048;im=Image.new("RGBA",(S,S),(0,0,0,0));d=ImageDraw.Draw(im)
    def level(x,y,a,h,w,c):
        t=np.linspace(0,1,9);b=np.sin(t*np.pi)**.75*w;g=r.uniform(-.25,.25);cx=x+np.cos(a+g*t)*t*h;cy=y+np.sin(a+g*t)*t*h;nx,ny=-np.sin(a),np.cos(a)
        f=[(cx[i]+nx*b[i],cy[i]+ny*b[i]) for i in range(9)];al=[(cx[i]-nx*b[i],cy[i]-ny*b[i]) for i in range(8,-1,-1)];k=[(cx[i],cy[i]) for i in range(9)]
        d.polygon(f+k[::-1],fill=tuple(int(v) for v in c)+(255,));d.polygon(al+k,fill=tuple(int(min(255,v*1.16)) for v in c)+(255,))
    for q in range(4):
        ox,oy=(q%2)*S//2,(q//2)*S//2;agak=[]
        for k in range(15):
            a=-math.pi/2+(k/14-.5)*2.7+r.normal()*.12;agak.append((ox+512+r.normal()*30,oy+940-r.random()*330,a,r.uniform(330,560)*(1-.32*abs(k/14-.5)*2)))
        for reteg,(x,y,a,h) in enumerate(sorted(agak,key=lambda v:r.random())):
            fe=.55+.5*reteg/14;n=int(h/21);g=r.uniform(-.5,.5);px,py=x,y
            for i in range(n):
                t=i/n;b=a+g*t+.35*t*t*(1 if math.cos(a)>0 else -1);qx,qy=px+math.cos(b)*21,py+math.sin(b)*21
                if not(ox+70<qx<ox+954 and oy+70<qy<oy+1000):break
                d.line([(px,py),(qx,qy)],fill=(96,88,66,255),width=max(3,int(8*(1-t))));px,py=qx,qy
                for o in(-1,1):
                    c=np.array([[124,140,98],[146,158,120],[176,184,154],[104,122,80]][r.integers(4)])*fe*r.uniform(.88,1.12);level(px,py,b+o*r.uniform(.45,1.0),r.uniform(66,100),r.uniform(8,12),c)
    return szetfolyat(im.resize((1024,1024),Image.LANCZOS))
def kereg():
    from PIL import Image,ImageFilter
    r=np.random.default_rng(3);z=lambda w,h:np.asarray(Image.fromarray((r.random((h,w))*255).astype("uint8")).resize((256,512),Image.BICUBIC)).astype(float)/255
    v=z(40,14)*.45+z(80,40)*.3+z(160,160)*.25;v=np.clip((v-.28)*2.1,0,1);b=np.stack([v*150+42,v*138+36,v*120+30],-1);return Image.fromarray(np.clip(b,0,255).astype("uint8"),"RGB")
def fa():
    r=np.random.default_rng(11);P,N,T,I=[],[],[],[];vegek=[]
    def cso(pts,ra,seg,borda):
        pts=np.array(pts,float);n=len(pts);b0=len(P);L=0
        for i in range(n):
            t=pts[min(n-1,i+1)]-pts[max(0,i-1)];t/=np.linalg.norm(t);u=np.cross(t,[.13,0,1.]);u/=np.linalg.norm(u);w=np.cross(t,u);L+=np.linalg.norm(pts[i]-pts[i-1]) if i else 0
            for k in range(seg+1):
                a=k/seg*2*np.pi;q=1+borda*(.6*np.sin(3*a+L*2.1)+.4*np.sin(5*a-L*3.+1));e=u*np.cos(a)+w*np.sin(a);P.append(pts[i]+e*ra[i]*q);N.append(e);T.append([k/seg*max(1,round(ra[0]*5)),L*.45])
        for i in range(n-1):
            for k in range(seg):q=b0+i*(seg+1)+k;I.extend([[q,q+1,q+seg+1],[q+1,q+seg+2,q+seg+1]])
    tr=[[0,-.35,0],[.03,.05,.02],[.1,.45,.04],[.05,.85,-.04],[-.04,1.2,.03],[.05,1.55,.08]];cso(tr,[.50,.36,.27,.25,.25,.20],12,.30)
    for k in range(5):
        a=k*1.257+.4+r.normal()*.25;p=np.array([.05+.06*math.cos(a),1.3,.08+.06*math.sin(a)]);l=[p];d=np.array([math.cos(a)*.62,.95,math.sin(a)*.62])*(1 if k else [.3,1.25,.3])
        for i in range(5):d=d+r.normal(size=3)*.20;d[1]=max(.15,d[1]*.9);l.append(l[-1]+d*.40)
        cso(l,[.16,.13,.105,.08,.06,.04],7,.16)
        for i in(2,3,4,5):
            for m in range(2):
                b=a+r.uniform(-1.3,1.3);e=np.array([math.cos(b)*.9,r.uniform(.05,.75),math.sin(b)*.9]);q=[l[i],l[i]+e*.45,l[i]+e*.9+[0,.05,0]];cso(q,[.055,.04,.02],4,0);vegek.append(q[2])
    P,N,T,I=map(np.array,(P,N,T,I));t0=(P,N,T,I)
    P,N,T,I=[],[],[],[];K=np.array([.05,2.75,.08]);v=np.array(vegek+[[.05+1.75*math.cos(q*1.05)*(1-.35*(q%2)),2.55+.95*(q%2)+r.normal()*.12,.08+1.75*math.sin(q*1.05)*(1-.35*(q%2))] for q in range(6)])
    for c in v:
        for m in range(16):
            o=r.normal(size=3);o/=np.linalg.norm(o);p=c+o*np.array([.62,.46,.62])*r.random()**.45;ki=(p-K)/[1.9,1.5,1.9];ki=ki/(np.linalg.norm(ki)+1e-6)
            y=o*.8+ki*.5+[0,.35,0]+r.normal(size=3)*.3;y/=np.linalg.norm(y);x=np.cross(y,r.normal(size=3));x/=np.linalg.norm(x);s=r.uniform(.40,.62);q=r.integers(4);n0=ki*.8+o*.35+[0,.25,0];b=len(P)
            for a,h in((-1,0),(1,0),(1,2),(-1,2)):P.append(p+x*a*s*.62+y*(h-.7)*s*.62);N.append(n0);T.append([(q%2)*.5+.25+a*.24,(q//2)*.5+.49-h*.24])
            I.extend([[b,b+1,b+2],[b,b+2,b+3]])
    return t0,tuple(map(np.array,(P,N,T,I)))
if MOD=="fotoz":
    import bpy
    from mathutils import Vector
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=os.path.join(KI,"g_olajfa.glb"));s=bpy.context.scene;s.render.engine="CYCLES";s.cycles.samples=40;s.cycles.use_denoising=False;s.cycles.transparent_max_bounces=40;s.render.film_transparent=True;s.view_settings.view_transform="Standard"
    w=bpy.data.worlds.new("w");s.world=w;w.use_nodes=True;w.node_tree.nodes["Background"].inputs[0].default_value=(1,1,1,1);w.node_tree.nodes["Background"].inputs[1].default_value=1.5
    # a lomb a képre belül sötétebb, kívül-felül világos; a fényt a játék adja
    m=bpy.data.materials["level_olaj"];t=m.node_tree;N,L=t.nodes,t.links;im=next(n for n in N if n.type=="TEX_IMAGE");g=N.new("ShaderNodeNewGeometry");vm=N.new("ShaderNodeVectorMath");vm.operation="DISTANCE";vm.inputs[1].default_value=(.05,-.08,2.2);L.new(g.outputs["Position"],vm.inputs[0])
    mr=N.new("ShaderNodeMapRange");mr.inputs[1].default_value=.5;mr.inputs[2].default_value=2.3;mr.inputs[3].default_value=.30;mr.inputs[4].default_value=1.08;L.new(vm.outputs["Value"],mr.inputs[0]);e=N.new("ShaderNodeEmission");L.new(im.outputs["Color"],e.inputs[0]);L.new(mr.outputs[0],e.inputs[1])
    tr=N.new("ShaderNodeBsdfTransparent");mt=N.new("ShaderNodeMath");mt.operation="GREATER_THAN";mt.inputs[1].default_value=.45;L.new(im.outputs["Alpha"],mt.inputs[0]);mx=N.new("ShaderNodeMixShader");L.new(mt.outputs[0],mx.inputs[0]);L.new(tr.outputs[0],mx.inputs[1]);L.new(e.outputs[0],mx.inputs[2]);L.new(mx.outputs[0],next(n for n in N if n.type=="OUTPUT_MATERIAL").inputs[0])
    c=bpy.data.cameras.new("k");o=bpy.data.objects.new("k",c);s.collection.objects.link(o);s.camera=o;c.type="ORTHO";c.ortho_scale=KW;s.render.resolution_x,s.render.resolution_y=440,400;s.render.image_settings.color_mode="RGBA"
    for i in range(NEZ):
        a=i*math.pi/NEZ;d=Vector((math.sin(a),-math.cos(a),0));o.location=d*12+Vector((0,0,KH/2-.4));o.rotation_euler=(-d).to_track_quat("-Z","Y").to_euler();s.render.filepath=os.path.join(KI,"nezet%d.png"%i);bpy.ops.render.render(write_still=True)
elif MOD=="tavoli":
    from PIL import Image
    im=Image.new("RGBA",(440*NEZ,400));P,N,T,I=[],[],[],[]
    for i in range(NEZ):
        im.paste(Image.open(os.path.join(KI,"nezet%d.png"%i)).convert("RGBA"),(i*440,0));a=i*math.pi/NEZ;x=np.array([math.cos(a),0,-math.sin(a)])
        for k in range(3): # a lapot három sávra osztjuk, a normálisok gömbszerűen kifelé állnak
            for m in range(4):
                b=len(P)
                for u,h in((k/3,m/4),((k+1)/3,m/4),((k+1)/3,(m+1)/4),(k/3,(m+1)/4)):P.append(x*(u-.5)*KW+[0,h*KH-.4,0]);N.append(x*(u-.5)*.7+[0,(h-.35)*.5+.8,0]);T.append([(i+u)/NEZ,1-h])
                I.extend([[b,b+1,b+2],[b,b+2,b+3]])
    im=szetfolyat(im.resize((1536,464),Image.LANCZOS));q=np.asarray(im).astype(float);q[...,:3]*=[1.04,1.0,1.0];im=Image.fromarray(q.clip(0,255).astype("uint8"),"RGBA");   # a játékban a közeli fa árnyékos lombjához illeszkedik
    im.save(os.path.join(KI,"tavoli.png"));glb(os.path.join(KI,"g_olajfa_lod1.glb"),[("level_olaj",True,P,N,T,I,im)])
else:
    t,l=fa();glb(os.path.join(KI,"g_olajfa.glb"),[("level_olaj",True,*l,levelkep()),("olajfa",False,*t,kereg())])
