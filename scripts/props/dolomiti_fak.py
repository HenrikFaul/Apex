"""Gran Premio delle Dolomiti — lucfenyő és őszi vörösfenyő: tűleveles ágkártyák, közeli modell, távoli kép.
Használat: python dolomiti_fak.py <munkamappa> [ag|fa]   ->  assets/tex/d-ag.webp, d-fa.webp, assets/props/uj/d_fak.bin
1. ág: a tűk valódi geometriák, felülnézetből fényképezve (4 mező: luc a/b, vörösfenyő a/b)
2. fa: törzs + örvökben álló, lehajló ágkártyák (magasság = 1); 3. távoli kép: ugyanez a modell oldalról, 2 nézet fajtánként"""
import bpy, numpy as np, sys, os, math, json, gzip
from PIL import Image
ITT=os.path.dirname(os.path.abspath(__file__));KI=os.path.join(ITT,"..","..","assets");M=sys.argv[1];S=None
def uj(w,h,mp,vt="Raw"):
    global S
    bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.render.engine="CYCLES";S.cycles.device="CPU";S.cycles.samples=mp;S.cycles.use_denoising=False;S.cycles.transparent_max_bounces=48;S.render.film_transparent=True;S.render.resolution_x,S.render.resolution_y=w,h;S.view_settings.view_transform="Standard";S.render.image_settings.color_mode="RGBA";w=bpy.data.worlds.new("w");S.world=w
def halo(n,v,f,uv=None,sz=None,m=None):
    me=bpy.data.meshes.new(n);v=np.asarray(v,np.float32);f=np.asarray(f,np.int32);k=f.shape[1];me.vertices.add(len(v));me.vertices.foreach_set("co",v.ravel());me.loops.add(f.size);me.loops.foreach_set("vertex_index",f.ravel());me.polygons.add(len(f));me.polygons.foreach_set("loop_start",np.arange(0,f.size,k,dtype=np.int32));me.update(calc_edges=True)
    if uv is not None:l=me.uv_layers.new(name="uv");l.data.foreach_set("uv",np.asarray(uv,np.float32)[f.ravel()].ravel())
    if sz is not None:a=me.color_attributes.new("c","FLOAT_COLOR","POINT");a.data.foreach_set("color",np.c_[sz,np.ones(len(v))].astype(np.float32).ravel())
    o=bpy.data.objects.new(n,me);S.collection.objects.link(o)
    if m:me.materials.append(m)
    return o
def kam(cx,cy,cz,rot,sk):
    c=bpy.data.cameras.new("c");c.type="ORTHO";c.ortho_scale=sk;c.clip_end=50;o=bpy.data.objects.new("c",c);S.collection.objects.link(o);S.camera=o;o.location=(cx,cy,cz);o.rotation_euler=rot;return o
def anyag(kep=None,ao=.0):
    m=bpy.data.materials.new("m");m.use_nodes=True;t=m.node_tree;t.nodes.clear();o=t.nodes.new("ShaderNodeOutputMaterial");e=t.nodes.new("ShaderNodeEmission");A=t.nodes.new("ShaderNodeAmbientOcclusion");A.inputs["Distance"].default_value=ao;A.samples=6;mx=t.nodes.new("ShaderNodeVectorMath");mx.operation="SCALE"
    r=t.nodes.new("ShaderNodeMapRange");r.inputs["To Min"].default_value=.22;t.links.new(A.outputs["AO"],r.inputs[0]);t.links.new(r.outputs[0],mx.inputs["Scale"])
    if kep:
        q=t.nodes.new("ShaderNodeTexImage");q.image=kep;t.links.new(q.outputs[0],mx.inputs[0]);tr=t.nodes.new("ShaderNodeBsdfTransparent");x=t.nodes.new("ShaderNodeMixShader");g=t.nodes.new("ShaderNodeMath");g.operation="GREATER_THAN";g.inputs[1].default_value=.42;t.links.new(q.outputs[1],g.inputs[0]);t.links.new(g.outputs[0],x.inputs[0]);t.links.new(tr.outputs[0],x.inputs[1]);t.links.new(e.outputs[0],x.inputs[2]);t.links.new(x.outputs[0],o.inputs[0])
    else:
        v=t.nodes.new("ShaderNodeVertexColor");v.layer_name="c";t.links.new(v.outputs[0],mx.inputs[0]);t.links.new(e.outputs[0],o.inputs[0])
    t.links.new(mx.outputs[0],e.inputs[0]);return m
def ment(u):S.render.filepath=u;bpy.ops.render.render(write_still=True)
# ---------- ágak: 1 x 1-es mező, a tő balról (x=0), a hegy jobbra ----------
def ag(rn,larix):
    V,F,Cc=[],[],[]
    def csik(a,b,w0,w1,c):
        a,b=np.array(a),np.array(b);d=b-a;n=np.array([-d[1],d[0],0]);n/=np.linalg.norm(n)+1e-9;i=len(V);V.extend([a-n*w0,a+n*w0,b+n*w1,b-n*w1]);F.append([i,i+1,i+2,i+3]);Cc.extend([c]*4)
    fa=np.array([.21,.145,.10]) if larix else np.array([.15,.10,.065])
    def tuk(p,q,suru,h,al):
        d=q-p;L=np.linalg.norm(d);d=d/L;s=np.array([-d[1],d[0],0])
        if larix: # rövidhajtások: pamacsok
            for t in np.arange(.04,1.02,.027/L*.62):
                o=p+d*L*t;cc=rn.uniform(.72,1.2)*np.array([.93,.80,.55])*np.array([1,rn.uniform(.9,1.08),rn.uniform(.75,1.1)])
                for k in range(15):
                    a=rn.uniform(0,2*math.pi);l=h*rn.uniform(.55,1.05);csik(o,o+np.array([math.cos(a)*l,math.sin(a)*l,rn.uniform(-.004,.016)]),.00125,.0006,cc*rn.uniform(.82,1.15))
        else:
            for t in np.arange(0,1.0,.0030/L):
                for sg in(-1,1):
                    a=al*rn.uniform(.75,1.2);l=h*rn.uniform(.75,1.1)*(1-.35*t);v=d*math.cos(a)+s*sg*math.sin(a);o=p+d*L*t;cc=np.array([.62,.78,.52])*rn.uniform(.62,1.12)*(1+.35*max(0,t-.72));csik(o,o+v*l+np.array([0,0,rn.uniform(-.004,.012)]),.0017,.0008,cc)
    def hajt(p,ir,L,szint):
        q=p.copy();n=max(3,int(L/.05));pts=[p.copy()]
        for i in range(n):ir=ir+rn.normal(0,.10 if larix else .05);q=q+np.array([math.cos(ir),math.sin(ir),0])*L/n;pts.append(q.copy())
        for i in range(n):
            w=(.0062 if szint==0 else .0028)*(1-.8*i/n);csik(pts[i],pts[i+1],w,w*.85,fa*rn.uniform(.8,1.1));tuk(pts[i],pts[i+1],1,(.030 if larix else .030),.85)
        if szint<2:
            k=int(L*(24 if szint==0 else 15)*(.72 if larix else 1))
            for j in range(k):
                t=(j+.6)/k*.97;a=pts[min(n-1,int(t*n))]*(1-(t*n)%1)+pts[min(n,int(t*n)+1)]*((t*n)%1);sg=1 if j%2 else -1;l=L*(.52 if szint==0 else .42)*(1-t)**.75*rn.uniform(.65,1.15)*min(1,.45+2.4*t)+.02;hajt(a,ir*.3+sg*rn.uniform(.62,1.0),l,szint+1)
    hajt(np.array([.0,.5,0]),0,.93,0);return np.array(V),np.array(F),np.array(Cc)
def agak():
    uj(1024,1024,40);m=anyag(None,.03)
    for i in range(4):
        v,f,c=ag(np.random.default_rng(40+i),i>1);ox,oy=i%2,1-i//2;v=v.copy();v[:,1]=np.clip(v[:,1],.01,.99);v[:,0]=np.clip(v[:,0],0,.99);halo("a",v+[ox,oy,0],f,None,c,m)
    kam(1,1,5,(0,0,0),2);ment(M+"/ag.png");telit(M+"/ag.png",KI+"/tex/d-ag.webp",90)
def telit(be,ki,q,kis=None):
    """a kivágás szélén a színt kifelé terjeszti, hogy a mip-szinteken ne legyen sötét perem"""
    from scipy.ndimage import distance_transform_edt as D
    a=np.asarray(Image.open(be).convert("RGBA")).astype(np.uint8);i=D(a[...,3]<110,return_distances=False,return_indices=True);r=a[i[0],i[1]].copy();r[...,3]=a[...,3];Image.fromarray(r).save(ki,quality=q,method=6,exact=True)
# ---------- fák: magasság 1, törzs az origóban ----------
def fa(fj,rn):
    larix=fj>1;P,N,U,T=[],[],[],[]
    def negy(p,n,u,t):i=len(P);P.extend(p);N.extend(n);U.extend(u);T.extend([[a+i for a in q] for q in t])
    # törzs: 6 oldalú kúp; textúra: az ág tövének sötét sávja (külön jel: u<0)
    g=6;r0=.0125 if larix else .0135;ys=[-.02,.12,.45,.97];p=[];n=[];u=[]
    for y in ys:
        for k in range(g+1):a=2*math.pi*k/g;r=r0*(1-y*.95);p.append([math.cos(a)*r,y,math.sin(a)*r]);n.append([math.cos(a),.1,math.sin(a)]);u.append([-1,k/g*.12+y*.0])
    negy(p,n,u,[[j*(g+1)+k,(j+1)*(g+1)+k,j*(g+1)+k+1] for j in range(3) for k in range(g)]+[[j*(g+1)+k+1,(j+1)*(g+1)+k,(j+1)*(g+1)+k+1] for j in range(3) for k in range(g)])
    y=.045 if not larix else .10;az=rn.uniform(0,6)
    while y<.985:
        t=(y-.03)/.96;Rm=(.215 if not larix else .205)*(1-t)**(.70 if not larix else .62)*(min(1,.55+t*4) if larix else min(1,.8+2*t))+.012;db=(7 if t<.45 else 6 if t<.8 else 5) if not larix else (7 if t<.5 else 6 if t<.8 else 4)
        for k in range(db):
            az+=2*math.pi/db+rn.normal(0,.16);R=Rm*rn.uniform(.72,1.16);w=R*(.86 if not larix else .92)*(1.05 if t<.8 else .8);e=(.10-.62*(1-t)**1.2+rn.normal(0,.08)) if not larix else (.30-.42*(1-t)+rn.normal(0,.12));c=(2 if larix else 0)+rn.integers(0,2);cx,cy=c%2*.5,(1-c//2)*.5
            ca,sa=math.cos(az),math.sin(az);y0=y+rn.uniform(-.008,.008);fel=.35 if larix else .30;pp=[];nn=[];uu=[];sg=1 if rn.random()<.5 else -1;dl=rn.normal(0,.22)
            for i,s in enumerate((0,.5,1)):
                rr=R*s;h=y0+math.sin(e)*rr*1.0-(R*.30*s*s if not larix else R*(.26*s-.42*s*s)*.9)
                for q in(-1,0,1):
                    o=q*w*.5;hh=h-abs(q)*w*fel*(.4+.6*s)*.55+q*dl*w*.4;x,z=ca*rr-sa*o,sa*rr+ca*o;pp.append([x,hh,z]);nv=np.array([x,.085+.10*(1-t)+(hh-y)*.6,z]);nv=nv/np.linalg.norm(nv)+np.array([-sa*q*.35,.25,ca*q*.35]);nn.append(nv/np.linalg.norm(nv));uu.append([cx+.004+.492*s*.99,cy+.004+.492*(.5+q*sg*.5)])
            negy(pp,nn,uu,[a for i in(0,3) for j in(0,1) for a in([i+j,i+j+1,i+j+3],[i+j+1,i+j+4,i+j+3])])
        y+=(.0240 if not larix else .0275)*(1.25-.62*t)*rn.uniform(.85,1.15)
    # csúcshajtás: két keresztbe tett ág
    c=2 if larix else 0;cx,cy=0,(1-c//2)*.5
    for a in(0,math.pi/2):
        ca,sa=math.cos(a),math.sin(a);w=.035;pp=[[ca*q*w,y1,sa*q*w] for y1 in(.93,1.0) for q in(-1,1)];negy(pp,[[ca*q*.5,.8,sa*q*.5] for y1 in(0,1) for q in(-1,1)],[[cx+.5*s,cy+.25+q*.2] for s in(.15,.98) for q in(-1,1)],[[0,1,2],[1,3,2]])
    return np.array(P,float),np.array(N,float),np.array(U,float),np.array(T,int)
def fak():
    L=[fa(i,np.random.default_rng(7+i)) for i in range(4)];fej=[];b=b""
    for p,n,u,t in L:
        n=n/np.linalg.norm(n,axis=1)[:,None];fej.append([len(p),t.size]);b+=np.round(p*30000).astype("<i2").tobytes()+np.round(n*127).astype(np.int8).tobytes()+np.round(u*30000).astype("<i2").tobytes()+t.astype("<u2").tobytes()
    j=json.dumps(fej).encode();j+=b" "*(-len(j)%4);open(KI+"/props/uj/d_fak.bin","wb").write(gzip.compress(len(j).to_bytes(4,"little")+j+b,9,mtime=0));print([(len(p),len(t)) for p,_,_,t in L])
    uj(2048,512,48);k=bpy.data.images.load(M+"/ag.png");m=anyag(k,.10);tm=anyag(None,.06)
    for i,(p,n,u,t) in enumerate(L):
        for nz in range(2):
            a=nz*1.3;v=np.c_[p[:,0]*math.cos(a)-p[:,2]*math.sin(a)+(i*2+nz+.5)*.5,p[:,0]*math.sin(a)+p[:,2]*math.cos(a),p[:,1]];tz=u[t[:,0],0]<0
            halo("k",v,t[~tz],u,None,m);halo("t",v,t[tz],None,np.tile([.17,.12,.085] if i<2 else [.24,.165,.12],(len(v),1))*(.8+.4*np.random.default_rng(1).random((len(v),1))),tm)
    kam(2,-6,.5,(math.pi/2,0,0),4);ment(M+"/fa.png");telit(M+"/fa.png",KI+"/tex/d-fa.webp",90)
r=sys.argv[2:]or["ag","fa"]
if "ag" in r:agak()
if "fa" in r:fak()
