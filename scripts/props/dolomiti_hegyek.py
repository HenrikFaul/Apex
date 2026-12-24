"""Gran Premio delle Dolomiti — a névadó hegytömbök Blenderben: függőleges falak, tornyok, párkányok, törmelékkúpok.
Használat: python dolomiti_hegyek.py <munkamappa> [név ...]   (előtte: dolomiti_utvonal.py, dolomiti_terep.py)
Magasságrács (numpy) -> tömör test -> egyenletes voxelháló (Blender) -> rétegek és hasadékok kidomborítása -> ritkítás + eredeti normálisok -> sütött árnyék (Cycles) -> d_h_<név>.bin (közeli + _lod1)
Csúcsszín: R árnyék, G szikla (0 törmelék/gyep), B hó. A helyzet a játék világában, méterben; a hálózat origója a tömb közepe."""
import bpy, numpy as np, sys, os, math, time
ITT=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,ITT)
from dolomiti_terep import HEGY,zaj,fbm,ger,sm,mintavetel
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
KI=os.path.join(ITT,"..","..","assets","props","uj");M=sys.argv[1];TER=np.load(M+"/terep.npy");UT=cKDTree(np.load(M+"/ut.npy")[:,:2])
CEL=dict(sella=62000,tofane=52000,sassolungo=60000,marmolada=52000,gusela=46000,torri=30000,lagazuoi=34000,cir=46000,sassongher=42000,pelmo=40000,settsass=32000,varella=30000,pomagagnon=28000,cristallo=26000,croda=24000,civetta=20000,sorapiss=20000,catinaccio=18000,puez=18000)
SZEL=dict(torri=1.12,sassolungo=1.34,gusela=1.4,cir=1.3,pelmo=1.1,sella=1.05,lagazuoi=1.1)
MER=dict(torri=8,cir=5,sella=5.5,lagazuoi=5,sassolungo=4.2,gusela=2.9)
CSU=dict(sassolungo=1.5,sassongher=1.5,gusela=1.4,cir=.8,pomagagnon=1.5,cristallo=1.5,croda=1.4,marmolada=1.3,tofane=1.3,civetta=1.4,sorapiss=1.4,catinaccio=1.4) # csúcsosabb tetők
MER2=dict(sella=1.5,lagazuoi=1.4,pelmo=1.3,cir=1.4,gusela=1.0,marmolada=.55) # falmeredekség szorzója
CSM={} # .95 fölött a tömb pereme nem fal, hanem hegyoldal (havasi csúcs; a Dolomitokban nincs ilyen)
VAG=dict(cir=16);KEM=dict(sella=.6,lagazuoi=.6,pelmo=.7,puez=.6) # eróziós lépések, puhaság
def sejt(P,mag):
    """Voronoi-cellák (jitteres rács): cellánként két véletlen szám és a cellahatár távolsága — a dolomit pilléres, tömbös törése"""
    P=np.asarray(P,float);n=P.shape[-1];Q=P.reshape(-1,n);a=np.floor(Q.min(0)).astype(int)-1;b=np.ceil(Q.max(0)).astype(int)+1;g=np.stack(np.meshgrid(*[np.arange(a[i],b[i]+1) for i in range(n)],indexing="ij"),-1).reshape(-1,n)
    rn=np.random.default_rng(mag);t=g+rn.uniform(.05,.95,g.shape);v=rn.uniform(-1,1,(len(t),2));d,i=cKDTree(t).query(Q,k=2,workers=2);alak=P.shape[:-1];w=rn.normal(size=(len(t),n));w/=np.linalg.norm(w,axis=1)[:,None];lej=((Q-t[i[:,0]])*w[i[:,0]]).sum(1);return (v[i[:,0],0]*.75+lej*1.5).reshape(alak),v[i[:,0],1].reshape(alak),(d[:,1]-d[:,0]).reshape(alak)
def magas(n):
    q=HEGY[n];t=np.array([a[:6] for a in q["t"]],float);kx,kz=q["k"];mg=max(120,q["torm"]*1.75);x0,x1=(t[:,0]-t[:,2]).min()-mg,(t[:,0]+t[:,2]).max()+mg;z0,z1=(t[:,1]-t[:,3]).min()-mg,(t[:,1]+t[:,3]).max()+mg
    kis=max(x1-x0,z1-z0);c=1.6 if n=="torri" else 2.4 if kis<900 else 3.2 if kis<1300 else 4.2;xs,zs=np.arange(x0,x1,c),np.arange(z0,z1,c);x,z=np.meshgrid(xs,zs);X,Z=x+kx,z+kz;sd=(sum(map(ord,n))%97)*3.7;ground=mintavetel(gaussian_filter(TER,.6),X,Z);kf=float(np.clip(np.median(t[:,5])/330,.33,1.25))
    ny=np.full(x.shape,-1e9);be=np.full(x.shape,-1e9)
    # bordák: függőleges hasadékok, több méretben; a kontúrt mozgatják
    f1,f2,f3=[(1-np.abs(zaj((X+sd)/(l*kf),(Z-sd)/(l*kf)))*2.2) for l in(74,33,15)];P2=np.stack([X+9*zaj(X/40,Z/40),Z+9*zaj(X/40+7,Z/40)],-1);c1,m1,e1=sejt(P2/(58*kf),1);c2,m2,e2=sejt(P2/(25*kf),2);c3,m3,e3=sejt(P2/(11.5*kf),3);EM=[]
    for g in range(5):
        o=np.array([g*371.3,g*217.7]);q2,_,k2=sejt((P2+o)/(33*kf),10+g);q3,_,k3=sejt((P2+o)/(13*kf),20+g);EM.append(kf*(8*q2+3.2*q3-3.5*(k2<.09)))
    bo=kf*(15*c1+8*f1-7-6*(e1<.08));b0=np.full(x.shape,-1e9);lep=fbm(X/210+sd,Z/210,o=3)
    for i,(tx,tz,a,b,ro,h,p,cs) in enumerate(q["t"]):
        a*=SZEL.get(n,1.18);b*=SZEL.get(n,1.18);w=math.radians(ro);u=(x-tx)*math.cos(w)+(z-tz)*math.sin(w);v=-(x-tx)*math.sin(w)+(z-tz)*math.cos(w);r=((np.abs(u)/a)**p+(np.abs(v)/b)**p)**(1/p);m=min(a,b);fak=min(1,m/(62*kf));d=(1-r)*m*np.clip(np.hypot(u,v)/np.maximum(r*m,1e-6),1,2.2)**.5+bo*fak;be=np.maximum(be,d);b0=np.maximum(b0,(1-r)*m*np.clip(np.hypot(u,v)/np.maximum(r*m,1e-6),1,2.2)**.5)
        # lépcsős fal: szakadékok és keskeny párkányok váltakozva
        H=h*(1+.10*m1+.04*m2);dd=np.maximum(0,d);nl=3 if h<150 else 4 if h<330 else 5;y=0;s=0;rn=np.random.default_rng(int(abs(tx*7+tz*13+h)))
        sul=rn.uniform(.7,1.3,nl);sul/=sul.sum();wq=[h*(1-.30*cs)*sul[g]/(MER.get(n,3.7) if g<nl-1 else 3.4) for g in range(nl)];pq=[kf*rn.uniform(4,13)*(1+.8*g/nl) for g in range(nl)];szo=min(1,.62*m/(sum(wq)+sum(pq)))
        for g in range(nl):
            hh=H*(1-.30*cs)*sul[g];wd=wq[g]*szo;pk=pq[g]*szo*(1+.5*lep);de=np.maximum(0,d+EM[g]*fak*(1 if g else .6));t0=np.clip((de-s)/wd,0,1);y=y+hh*t0**.92;s=s+wd;t1=np.clip((de-s)/np.maximum(pk,1),0,1);y=y+t1*pk*.45;s=s+pk
        cu=np.clip(1-r,0,1);y=y+H*cs*.42*cu**.8*(dd>0)*(.75+.5*f2)+np.clip(dd/20,0,1)*kf*(4*c2+2*c3+2*f3)*(.35+cs)
        ny=np.maximum(ny,np.where(d>0,y,-1e9))
    # törmelékkúpok a falak tövében, a hasadékok alatt magasabbra futnak
    kup=.62+.55*fbm(X/170+sd,Z/170,o=2);T=q["torm"]*kf**.35;ta=gaussian_filter(np.minimum(T*np.clip(kup,.3,1.2)+np.minimum(b0,14)*.66,T*1.4),7/c)
    szeg=np.minimum.reduce([x-x0,x1-x,z-z0,z1-z]);ta=ta+1.6*zaj(X/23,Z/23)+.8*zaj(X/7,Z/7);sc=np.log1p(np.exp(np.clip(ta/9,-30,30)))*9
    y=ground-7+sc-9*(1-sm(0,70,szeg));fal=ground+T*.18+ny;h=np.maximum(y,np.where(be>0,fal,-1e9));h=h-60*(1-sm(0,26,szeg));du=UT.query(np.stack([X,Z],-1).reshape(-1,2),workers=2)[0].reshape(X.shape);h=np.where(h>y+.5,np.minimum(h,ground-7+np.maximum(0,du-34)*3.2),np.minimum(h,ground-7+np.maximum(0,du-24)*.75))
    return x,z,h,y,(kx,kz),c,kf,sd,ground
def magas2(n):
    """Eróziós változat: a tornyok burkolófelületéből víz és omlás faragja ki a gerinceket, vízmosásokat, falakat; a törmelék a torkolatok alatt gyűlik."""
    from dolomiti_erozio import folyas,bevag,omlas,kupok
    q=HEGY[n];t=np.array([a[:6] for a in q["t"]],float);kx,kz=q["k"];mg=max(130,q["torm"]*1.9);x0,x1=(t[:,0]-t[:,2]).min()-mg,(t[:,0]+t[:,2]).max()+mg;z0,z1=(t[:,1]-t[:,3]).min()-mg,(t[:,1]+t[:,3]).max()+mg
    kis=max(x1-x0,z1-z0);c=2.4 if kis<760 else 2.9 if kis<1150 else 3.6;xs,zs=np.arange(x0,x1,c),np.arange(z0,z1,c);x,z=np.meshgrid(xs,zs);X,Z=x+kx,z+kz;sd=(sum(map(ord,n))%97)*3.7;ground=mintavetel(gaussian_filter(TER,.6),X,Z);kf=float(np.clip(np.median(t[:,5])/330,.33,1.25));al=ground+q["torm"]*.16
    wx=X+16*kf*zaj(X/70,Z/70)+9*kf*zaj(X/28+5,Z/28);wz=Z+16*kf*zaj(X/70+9,Z/70)+9*kf*zaj(X/28,Z/28+4);env=np.zeros(x.shape);sz=SZEL.get(n,1.18)
    for i,(tx,tz,a,b,ro,h,p,cs) in enumerate(q["t"]):
        a*=sz;b*=sz;w=math.radians(ro);ux,uz=wx-kx-tx,wz-kz-tz;u=ux*math.cos(w)+uz*math.sin(w);v=-ux*math.sin(w)+uz*math.cos(w);r=((np.abs(u)/a)**p+(np.abs(v)/b)**p)**(1/p);cs=min(CSM.get(n,.95),cs*CSU.get(n,1))
        y=h*np.where(r<1,(1-cs*.62*np.clip(r,0,1)**1.25),0);env=np.maximum(env,y)
    tes=env>0;fog=1-np.abs(zaj(X/(46*kf)+sd,Z/(46*kf)))*2;env=env*(1+.10*fog+.07*zaj(X/(19*kf),Z/(19*kf)+sd)+.08*fbm(X/(120*kf),Z/(120*kf),o=3))
    hh=np.where(tes,al+np.maximum(env,3),ground);fix=~tes;h0=hh.copy();top=float((hh-ground).max())
    # rétegek: kemény padok (közel függőleges) és lágyabb párkányok
    rn=np.random.default_rng(int(sd*10));dy=1.;tab=[];MR=MER2.get(n,1)
    while len(tab)<top+400:
        v=int(rn.uniform(34,88)*kf**.6);k=int(rn.uniform(4,10)*kf**.6)+1;tab+=[rn.uniform(3.4,7.5)*MR]*v+[rn.uniform(.8,1.3)]*k
    tab=np.array(tab,float);y0=float(ground.min())-60;elt=9*fbm(X/260,Z/260,o=2)+.05*X
    J=np.stack([X,Z],-1);_,m1,e1=sejt(J/(30*kf),1);_,m2,e2=sejt(J/(13*kf),2);K0=np.exp(.75*m1+.45*m2+1.3*(e1<.10)+.8*(e2<.10))*(.75+.5*fog.clip(0,1))*np.exp(1.5*fbm(X/(150*kf)+sd,Z/(150*kf),o=2))
    N=VAG.get(n,26)
    for it in range(N):
        rec,sor=folyas(hh,fix,c);bevag(hh,fix,K0*KEM.get(n,1),c,.009,.46,rec,sor);omlas(hh,fix,tab,y0,dy,elt,c,3 if it<N-1 else 14)
    rec,sor=folyas(hh,fix,c);A=bevag(hh.copy(),fix,K0*0,c,0.,.46,rec,sor).reshape(x.shape)
    # magasság vissza: tornyonként a kívánt csúcsig nyújtva, simán átmenve
    sul=np.full(x.shape,1e-6);ny0=sul*1.0
    for tx,tz,a,b,ro,hm in t:
        w=np.exp(-(((x-tx)/(a*1.1))**2+((z-tz)/(b*1.1))**2));be=((x-tx)**2+(z-tz)**2)<(.8*min(a,b)*sz)**2;f=np.clip(hm*.97/max(8,np.percentile((hh-al)[be],97)),1,2.6);sul+=w;ny0+=w*f
    hh=np.where(tes,al+(hh-al)*ny0/sul,hh);ny=hh-ground
    # törmelék: a magvak a falak lábánál, a vízgyűjtő méretével nőnek
    lab=tes&(gaussian_filter((~tes).astype(float),2.2)>.03);T=q["torm"];mag=np.where(lab,ground+T*(.16+.86*np.clip(np.log10(A/(c*c)+1)/3.4,0,1)**1.7)*(.8+.4*fbm(X/90,Z/90,o=2)),-1e6)
    S=mag.copy();kupok(S,np.full(x.shape,.60),c,10);fel=np.maximum(0,S-ground);kv=T*.34;fel=np.where(fel<kv,fel**2/(2*kv),fel-kv/2) # homorúan simul a völgybe
    fel=gaussian_filter(fel,1.6);ar=np.clip(1-np.abs(zaj(X/34+3,Z/34))*2.6,0,1)**2;fel=np.maximum(0,fel+sm(5,40,fel)*(-4.5*ar+3.5*fbm(X/50,Z/50,o=3)))
    szeg=np.minimum.reduce([x-x0,x1-x,z-z0,z1-z]);y=ground-7+np.log1p(np.exp(np.clip((fel+6+1.4*zaj(X/23,Z/23)+.9*zaj(X/8,Z/8))/4,-30,60)))*4-9*(1-sm(0,70,szeg))
    fin=kf**.5*(2.6*zaj(X/9,Z/9)+3.4*m2*sm(6,26,ny)+2.2*m1);h=np.maximum(y,np.where(tes,hh+fin*sm(2,16,ny),-1e9));h=h-60*(1-sm(0,26,szeg))
    du=UT.query(np.stack([X,Z],-1).reshape(-1,2),workers=2)[0].reshape(X.shape);h=np.where(h>y+.5,np.minimum(h,ground-7+np.maximum(0,du-34)*3.2),np.minimum(h,ground-7+np.maximum(0,du-24)*.62))
    return x,z,h,y,(kx,kz),c,kf,sd,ground
def tomor(x,z,h):
    H,W=x.shape;al=h.min()-45;v=np.c_[x.ravel(),z.ravel(),h.ravel()];n=H*W;i=np.arange(n).reshape(H,W);a,b,c,d=i[:-1,:-1].ravel(),i[:-1,1:].ravel(),i[1:,1:].ravel(),i[1:,:-1].ravel();f=[np.c_[a,b,c,d]]
    vb=v.copy();vb[:,2]=al;f.append(np.c_[d,c,b,a]+n)
    for e in(i[0,::-1],i[-1,:],i[:,0],i[::-1,-1]):f.append(np.c_[e[:-1],e[1:],e[1:]+n,e[:-1]+n][:,::-1])
    return np.r_[v,vb],np.concatenate(f)
def halo(n,v,f):
    me=bpy.data.meshes.new(n);me.vertices.add(len(v));me.vertices.foreach_set("co",v.astype(np.float32).ravel());k=f.shape[1];me.loops.add(f.size);me.loops.foreach_set("vertex_index",f.astype(np.int32).ravel());me.polygons.add(len(f));me.polygons.foreach_set("loop_start",np.arange(0,f.size,k,dtype=np.int32));me.update(calc_edges=True);me.validate();o=bpy.data.objects.new(n,me);bpy.context.scene.collection.objects.link(o);return o
def pont(me):a=np.empty(len(me.vertices)*3,np.float32);me.vertices.foreach_get("co",a);return a.reshape(-1,3)
def norm(me):a=np.empty(len(me.vertices)*3,np.float32);me.vertices.foreach_get("normal",a);return a.reshape(-1,3)
def alkalmaz(o,**k):
    bpy.context.view_layer.objects.active=o
    for q in bpy.context.selected_objects:q.select_set(False)
    o.select_set(True)
    for m in list(o.modifiers):bpy.ops.object.modifier_apply(modifier=m.name)
def gen(n):
    t0=time.time();bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.render.engine="CYCLES";S.cycles.device="CPU";S.cycles.samples=40;S.cycles.use_denoising=False
    w=bpy.data.worlds.new("w");S.world=w;w.use_nodes=True;w.node_tree.nodes["Background"].inputs[0].default_value=(1,1,1,1)
    x,z,h,sc,k,c,kf,sd,gr=(magas if n=="torri" else magas2)(n);v,f=tomor(x,z,h) # Blenderben: X kelet, Y dél (z), Z fel -> kiíráskor tükrözve
    v[:,1]*=-1;f=f[:,::-1] # Y = észak: jobbsodrású
    o=halo(n,v,f);ter=(x.max()-x.min())*(z.max()-z.min());vx=max(c,1.5);m=o.modifiers.new("r","REMESH");m.mode="VOXEL";m.voxel_size=vx;m.use_smooth_shade=True;alkalmaz(o);me=o.data
    # rétegek, tömbök, hasadékok a falakon: a normális vízszintes része mentén
    p=pont(me).astype(float);nn=norm(me).astype(float);X,Y,Z=p[:,0]+k[0],p[:,1]-k[1],p[:,2];from scipy.interpolate import RegularGridInterpolator as RG
    scr=RG((z[:,0],x[0]),sc,bounds_error=False,fill_value=None)(np.c_[-p[:,1],p[:,0]]);sz=sm(1.5,7,Z-scr);fa=1-sm(.45,.8,np.abs(nn[:,2]));q=kf
    ys=Z+7*zaj(X/120,Y/120)+.05*X;pd=lambda V,g:(lambda b,f:(np.sin(b*91.7+g)*43758.5%1-.5)*1.0+.8*sm(0,.18,f)-1.0*sm(.72,1,f))(np.floor(ys/V+g),(ys/V+g)%1)
    P3=np.stack([X+6*zaj(X/25,Y/25,Z/40),Y+6*zaj(X/25+5,Y/25,Z/40),Z],-1);a1,_,g1=sejt(P3/np.array([21*q,21*q,64*q]),5);a2,_,g2=sejt(P3/np.array([10*q,10*q,26*q]),6)
    er=(2.4*pd(31*q,sd)*np.clip(.6+.9*zaj(X/85,Y/85,Z/110),0,1.4)+.9*pd(9.5*q,sd+3)*np.clip(.3+1.2*zaj(X/50,Y/50,Z/45),0,1.3))+2.6*a1+1.1*a2-1.6*(g1<.07)
    nh=nn.copy();nh[:,2]*=.25;p+=nh*(er*q*sz*(.25+.75*fa))[:,None]+nn*((1-sz)*.8*zaj(X/7,Y/7,Z/7))[:,None];me.vertices.foreach_set("co",p.astype(np.float32).ravel());me.update()
    # alj és szegély levágása (a talaj alatt van)
    p=pont(me);tal=RG((z[:,0],x[0]),gr,bounds_error=False,fill_value=None)(np.c_[-p[:,1],p[:,0]]);rossz=p[:,2]<tal-9
    import bmesh;b=bmesh.new();b.from_mesh(me);b.verts.ensure_lookup_table();bmesh.ops.delete(b,geom=[b.verts[i] for i in np.nonzero(rossz)[0]],context="VERTS");b.to_mesh(me);b.free();suru=sum(len(q.vertices)-2 for q in me.polygons)
    ref=o;kesz=[]
    for nev,cel in((n,CEL[n]),(n+"_lod1",CEL[n]//6)):
        o=ref.copy();o.data=ref.data.copy();o.name=nev;S.collection.objects.link(o);m=o.modifiers.new("d","DECIMATE");m.ratio=min(1,cel/suru);m.use_collapse_triangulate=True
        m=o.modifiers.new("n","DATA_TRANSFER");m.object=ref;m.use_loop_data=True;m.data_types_loops={"CUSTOM_NORMAL"};m.loop_mapping="POLYINTERP_NEAREST";alkalmaz(o);kesz.append(o)
    bpy.data.objects.remove(ref)
    for o in kesz:
        for u in kesz:u.hide_render=u is not o
        me=o.data;ca=me.color_attributes.new("ao","FLOAT_COLOR","POINT");me.color_attributes.active_color=ca;mt=bpy.data.materials.new("m");mt.use_nodes=True;me.materials.clear();me.materials.append(mt)
        for u in bpy.context.selected_objects:u.select_set(False)
        o.select_set(True);bpy.context.view_layer.objects.active=o;S.world.light_settings.distance=140*kf;bpy.ops.object.bake(type="AO",target="VERTEX_COLORS")
        a=np.empty(len(me.vertices)*4,np.float32);ca.data.foreach_get("color",a);a=a.reshape(-1,4);p=pont(me).astype(float);nn=norm(me);s=RG((z[:,0],x[0]),sc,bounds_error=False,fill_value=None)(np.c_[-p[:,1],p[:,0]]);szk=sm(1.5,8,p[:,2]-s)
        ho=HEGY[n].get("ho",0);Hm=h.max();hv=np.zeros(len(p))
        if ho==1:hv=sm(-.30,.12,(p[:,2]-(gr.mean()+300))/330+.35*zaj(p[:,0]/160,p[:,1]/160)-.0)*sm(.30,.62,nn[:,2]) # gleccser
        else:hv=(ho or .16)*1.3*sm(.45,.95,(p[:,2]-gr.mean())/(Hm-gr.mean())+.25*zaj(p[:,0]/60,p[:,1]/60))*sm(.35,.7,nn[:,2])
        a[:,0]=np.clip(a[:,0],0,1);a[:,1]=szk;a[:,2]=np.clip(hv,0,1);a[:,3]=1;ca.data.foreach_set("color",a.ravel());me.materials.clear()
    for u in bpy.context.selected_objects:u.select_set(False)
    for o in kesz:o.hide_render=False;o.select_set(True)
    if os.environ.get("KEP"):
        kep(kesz[0],n,h.max()-gr.mean(),x,z)
    os.makedirs(M+"/h",exist_ok=True);u=os.path.join(KI,"d_h_"+n+".bin");ki(kesz,u);print(n,"rács",x.shape,"sűrű",suru,"->",[len(o.data.polygons) for o in kesz],os.path.getsize(u)//1024,"kB",round(time.time()-t0,1),"mp",flush=True)
def ki(l,u):
    """saját tömör formátum: névenként 16 bites helyzet, 8 bites normális és szín, 32 bites indexek"""
    import json,gzip
    fej=[];b=b""
    for o in l:
        me=o.data;me.calc_loop_triangles();n=len(me.loops);li=np.empty(n,np.int32);me.loops.foreach_get("vertex_index",li);cn=np.empty(n*3,np.float32);me.corner_normals.foreach_get("vector",cn);nv=np.zeros((len(me.vertices),3));np.add.at(nv,li,cn.reshape(-1,3));nv/=np.maximum(np.linalg.norm(nv,axis=1),1e-6)[:,None]
        p=pont(me);p=np.c_[p[:,0],p[:,2],-p[:,1]];nv=np.c_[nv[:,0],nv[:,2],-nv[:,1]];a=np.empty(len(p)*4,np.float32);me.color_attributes["ao"].data.foreach_get("color",a);a=a.reshape(-1,4)[:,:3]
        t=np.empty(len(me.loop_triangles)*3,np.int32);me.loop_triangles.foreach_get("vertices",t);mi=p.min(0);sk=(p.max(0)-mi)/65535
        # csúcsok az első használat sorrendjében: a különbségek jól tömöríthetők
        _,e=np.unique(t,return_index=True);sor=t[np.sort(e)];uj=np.zeros(len(p),np.int32);uj[sor]=np.arange(len(sor));t=uj[t];p,nv,a=p[sor],nv[sor],a[sor]
        q=np.round((p-mi)/sk).astype(np.int32);dq=np.diff(q,axis=0,prepend=0).astype(np.int16).view(np.uint8).reshape(-1,3,2);nb=np.round(nv*127).astype(np.int8).view(np.uint8);cb=np.round(a*255).astype(np.uint8);hw=np.maximum.accumulate(np.r_[0,t[:-1]+1]);ti=(hw-t).astype(np.uint32).view(np.uint8).reshape(-1,4)
        fej.append(dict(n=o.name,v=len(p),t=len(t),mi=[float(v) for v in mi],sk=[float(v) for v in sk]))
        b+=dq[:,:,0].T.tobytes()+dq[:,:,1].T.tobytes()+nb.T.tobytes()+cb.T.tobytes()+ti[:,0].tobytes()+ti[:,1].tobytes()+ti[:,2].tobytes()
    j=json.dumps(fej).encode();open(u,"wb").write(gzip.compress(len(j).to_bytes(4,"little")+j+b,9,mtime=0))
def kep(o,n,mag,x,z):
    S=bpy.context.scene;m=bpy.data.materials.new("k");m.use_nodes=True;b=m.node_tree.nodes["Principled BSDF"];b.inputs["Base Color"].default_value=(.3,.29,.27,1);b.inputs["Roughness"].default_value=1;a=m.node_tree.nodes.new("ShaderNodeVertexColor");a.layer_name="ao";sp=m.node_tree.nodes.new("ShaderNodeSeparateColor");m.node_tree.links.new(a.outputs[0],sp.inputs[0]);mx=m.node_tree.nodes.new("ShaderNodeMix");mx.data_type="RGBA";mx.inputs[6].default_value=(.16,.18,.08,1);mx.inputs[7].default_value=(.33,.31,.28,1);m.node_tree.links.new(sp.outputs[1],mx.inputs[0]);m.node_tree.links.new(mx.outputs[2],b.inputs["Base Color"]);o.data.materials.append(m)
    for u in S.objects:u.hide_render=u is not o
    l=bpy.data.lights.new("n","SUN");l.energy=3.4;q=bpy.data.objects.new("n",l);S.collection.objects.link(q);S.world.node_tree.nodes["Background"].inputs[0].default_value=(.45,.6,.85,1);S.world.node_tree.nodes["Background"].inputs[1].default_value=.7
    ca=bpy.data.cameras.new("c");ca.clip_end=9000;ca.lens=34;c=bpy.data.objects.new("c",ca);S.collection.objects.link(c);S.camera=c;W=x.max()-x.min();cz=pont(o.data)[:,2];D=W*.95;gy={"gusela":(0,1),"sassolungo":(.3,-1),"cir":(.1,1),"tofane":(.5,.9),"lagazuoi":(.4,1),"torri":(1,-.35),"sassongher":(1,-.3),"settsass":(1,.2),"sella":(-.2,1),"varella":(-.6,1),"marmolada":(-.35,-1),"pelmo":(-1,-.3),"pomagagnon":(0,1),"croda":(0,-1)}.get(n,(0,-1 if HEGY[n]["k"][1]>0 else 1));g=math.hypot(*gy);q.rotation_euler=(.95,0,math.atan2(gy[0],gy[1])+.75);al=float(np.percentile(cz,4))
    c.location=(gy[0]/g*D,-gy[1]/g*D,al+25);from mathutils import Vector;c.rotation_euler=(Vector((0,0,al+mag*.42))-c.location).to_track_quat("-Z","Y").to_euler();S.view_settings.view_transform="Standard";S.render.resolution_x=800;S.render.resolution_y=450;S.cycles.samples=24;S.render.filepath=M+"/h/"+n+".png";bpy.ops.render.render(write_still=True)
if __name__=="__main__":
    for n in sys.argv[2:] or HEGY:gen(n)
