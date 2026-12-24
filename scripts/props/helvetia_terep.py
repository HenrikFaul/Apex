"""Grand Prix Helvetia — domborzat: völgyek, tómedrek, erdőtérkép és a hegytömbök magasságrácsa. A zaj és az erózió a dolomiti_terep.py-ból jön.
Használat: python helvetia_terep.py <munkamappa> [kép.png]  -> terep.npy, assets/tex/helvetia.bin (gzip)"""
import numpy as np, sys, os, gzip, json
from scipy.ndimage import gaussian_filter, distance_transform_edt
ITT=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,ITT)
from dolomiti_terep import X0,Z0,C,W,H,fbm,zaj,sm,reszlet,erozio,ut_tav
F=.9
def h_(k,y,t,torm,ho=0):return dict(k=(round(k[0]*F),round(k[1]*F)),y=y,t=t,torm=torm,ho=ho)
# torony: (x,z [a középponthoz], a,b [féltengelyek], elfordulás, magasság, alak p, tető 0 lapos .. 1 csúcsos)
HEGY={
 "hv_eiger":h_((-900,3640),150,[(0,0,500,330,-10,900,1.55,.9),(-430,70,330,250,8,620,1.6,.85),(420,50,340,250,-8,660,1.6,.85),(-60,-170,420,170,-4,420,1.9,.6)],190,.85),
 "hv_wetter":h_((1350,3900),165,[(-250,0,300,250,10,640,1.8,.9),(80,-20,330,270,-12,820,1.7,.9),(400,30,290,240,14,600,1.8,.9)],200,.95),
 "hv_jungfrau":h_((-4600,3450),110,[(-120,-60,340,300,10,720,2.2,.7),(170,260,300,250,-10,650,2.2,.7),(140,-330,260,220,14,520,2.2,.7)],230,1),
 "hv_falj":h_((-2230,2600),70,[(-360,0,270,170,4,330,1.9,.95),(85,10,345,185,-3,365,4.2,.06),(430,0,270,165,5,320,1.9,.95),(-150,-62,250,118,4,600,1.6,.9),(190,-58,210,112,-5,500,1.6,.9)],60,.6),
 "hv_falb":h_((-2200,3340),80,[(-420,0,290,215,-4,360,1.9,.95),(0,-10,290,225,4,410,3.6,.12),(420,10,290,210,-6,370,1.9,.95),(-210,70,280,150,-4,700,1.6,.9),(210,80,260,140,6,620,1.6,.9)],75,.8),
 "hv_faulhorn":h_((-4900,500),60,[(0,-700,230,330,4,330,2.2,.8),(-40,-150,260,340,-6,400,2.2,.8),(20,480,240,360,8,370,2.2,.8)],230,.45),
 "hv_rothorn":h_((-1560,250),70,[(0,-560,250,300,-8,400,2.2,.8),(40,0,280,330,6,480,2.2,.8),(-20,560,250,300,-6,420,2.2,.8)],240,.5),
 "hv_schwarz":h_((-4250,-2350),110,[(0,-260,240,260,10,400,2.2,.75),(40,240,230,250,-8,350,2.2,.8)],220,.4),
 "hv_wiler":h_((-1400,-4350),85,[(-430,0,280,190,6,390,2.2,.75),(0,-20,300,210,-6,480,2.2,.75),(430,10,260,180,10,410,2.2,.75)],230,.6),
 "hv_titlis":h_((900,-4350),70,[(-260,0,270,220,8,520,2.2,.7),(140,-30,300,230,-10,640,2.2,.65),(500,40,220,180,6,450,2.2,.75)],230,.95),
 "hv_stanser":h_((-560,-900),50,[(0,0,300,250,20,400,2.1,.9),(-280,180,240,200,0,270,2.1,.85),(250,-200,230,190,10,280,2.1,.85)],210,.12),
 "hv_burgen":h_((2330,-2720),100,[(-360,20,240,190,-4,165,2.2,.75),(0,0,270,200,4,250,2.1,.8),(360,-10,230,180,-3,185,2.2,.75)],45,0),
 "hv_uri":h_((3300,-4250),70,[(-380,0,260,210,0,470,2.2,.75),(0,-30,280,220,10,600,2.2,.7),(400,10,260,200,-8,500,2.2,.75)],230,.7),
 "hv_lopper":h_((4520,-650),30,[(0,-460,230,300,6,330,3.0,.25),(20,0,250,290,-4,420,3.0,.25),(-10,470,230,300,4,360,3.0,.3),(10,-150,170,330,4,560,1.7,.9),(0,300,160,260,-4,470,1.7,.9)],110,.3),
 "hv_pilatus":h_((2420,2080),60,[(-620,40,330,260,14,380,1.7,.9),(-300,0,330,270,-10,540,1.7,.9),(60,-10,360,290,8,680,1.6,.9),(390,30,320,260,-14,520,1.7,.9),(700,60,300,240,10,360,1.7,.9),(60,-190,420,230,0,330,1.9,.8)],190,.62),
 "hv_rigi":h_((4650,1350),60,[(-60,-250,250,280,8,300,2.1,.85),(20,280,260,280,-6,360,2.1,.85)],210,.1),
}
def benne(P,x,z): # sokszögben: előjeles távolság (bent pozitív)
    P=np.array(P,float);b=np.zeros(x.shape,bool);d=np.full(x.shape,1e9)
    for (ax,az),(bx,bz) in zip(P,np.roll(P,-1,0)):
        t=np.clip(((x-ax)*(bx-ax)+(z-az)*(bz-az))/max(1e-6,(bx-ax)**2+(bz-az)**2),0,1);d=np.minimum(d,np.hypot(x-ax-(bx-ax)*t,z-az-(bz-az)*t));k=(az>z)!=(bz>z);b^=k&(x<(bx-ax)*(z-az)/np.where(bz==az,1e-9,bz-az)+ax)
    return np.where(b,d,-d)
def talp():
    m=sys.argv[1];ut=np.load(m+"/ut.npy");hely=json.load(open(m+"/ut.json"))["hely"];x,z=np.meshgrid(X0+C*np.arange(W),Z0+C*np.arange(H));d,i=ut_tav(ut,x,z);s=ut[i,3];fix=np.full(x.shape,np.nan)
    # (x, z, y, sugár) az alaprajz mértékében
    PT=[(300,3100,150,170),(1000,3150,160,170),(1650,2950,175,160),(-900,3050,105,140),(400,2350,140,190),(-300,2150,100,170),(-1300,2450,60,150),(-1650,3000,80,90),(-2800,2920,82,90),(-3700,3000,95,170),(-4100,2100,75,200),(-3000,2250,45,120),
        (-4250,1300,70,190),(-4200,300,75,180),(-4150,-500,80,190),(-3000,2000,40,110),(-2300,900,50,150),(-2200,-200,60,170),(-2700,-1100,65,200),(-3900,-1300,95,190),(-2900,-1650,110,190),(-3500,-2500,150,200),(-2700,-2750,150,170),(-2200,-2050,110,200),
        (-1800,-3700,85,170),(-900,-3650,80,170),(-600,-3000,60,150),(-1300,-2350,85,170),(-600,-2050,50,150),(700,-3050,40,220),(-100,-3000,45,190),(900,-1900,8,80),(0,-1500,60,150),(1600,-2900,75,170),(3000,-2700,85,190),(3700,-2650,60,200),(4150,-2000,45,150),(4250,250,30,130),
        (4100,700,26,190),(3500,1150,12,190),(2800,1200,6,190),(2100,1200,6,150),(1500,1250,14,150),(1150,1250,34,110),(800,1500,105,95),(500,1250,60,140),(350,1700,100,200),(1250,1800,110,170),(0,1200,70,200),(-600,900,70,180),(-700,1600,85,200),(500,2050,120,170),(1450,2250,150,150),(1900,2850,190,200),
        (3200,430,5,150),(2650,420,2.5,150),(3100,1000,4,110)]
    for px,pz,py,r in PT:fix[(x-px*F)**2+(z-pz*F)**2<(r*F)**2]=py
    for n,q in HEGY.items():
        for t in q["t"]:
            a=np.radians(t[4]);u=(x-q["k"][0]-t[0])*np.cos(a)+(z-q["k"][1]-t[1])*np.sin(a);v=-(x-q["k"][0]-t[0])*np.sin(a)+(z-q["k"][1]-t[1])*np.cos(a);b=(u/(t[2]*.9))**2+(v/(t[3]*.9))**2<1;fix[b&(d>70)]=q["y"]
    al=(s>hely["alagut"]+12)&(s<hely["alagutki"]-12);ut_=(d<34)&~al;fix[al&(d<60)]=np.nan
    TO=json.load(open(m+"/tavak.json"));be=np.full(x.shape,-1e9);szint=np.zeros(x.shape)
    for q in TO.values():e=benne(q["p"],x,z);k=e>be;be=np.where(k,e,be);szint=np.where(k,q["y"],szint)
    fix[ut_]=ut[i,2][ut_]
    k=(be>-1)|((be>-90)&np.isnan(fix)&False);fix[k]=(szint-3-np.minimum(22,be*.16))[k]
    per=np.zeros(x.shape,bool);per[[0,-1]]=1;per[:,[0,-1]]=1;fix[per&np.isnan(fix)]=190
    k=~np.isnan(fix);h=fix.copy();_,ix=distance_transform_edt(~k,return_indices=True);h=h[ix[0],ix[1]]
    for sg in(40,24,14,8,5,3,2,1.2):
        for _ in range(60 if sg<9 else 25):h=gaussian_filter(h,sg,mode="nearest");h[k]=fix[k]
    return ut,x,z,d,i,gaussian_filter(h,.9),be,szint,al,hely
if __name__=="__main__":
    ut,x,z,d,i,h,be,szint,al,hely=talp();s=ut[i,3];varos=(z>150*F)&(z<1250*F)&(x>1150*F)&(x<3750*F);kv=1-gaussian_filter(varos.astype(float),4)
    d2=np.minimum(np.where(al,900,d),np.maximum(0,-be)*1.3);d2=np.where(be>0,0,d2)*kv
    a=reszlet(x,z,h,d2);b=np.minimum(erozio(a,(d<60)&~al|(be>-25)|varos),a+10);h=a+(b-a)*sm(30,140,d2)
    h=np.where((d<30)&~al&(be<0),ut[i,2]-.8,h);h=np.where((be<0)&(be>-400),np.maximum(h,szint+.6+np.minimum(4,-be*.05)),h);h=np.where(al&(d<60),np.maximum(h,ut[i,2]+15*sm(0,60,np.minimum(s-hely["alagut"],hely["alagutki"]-s))+4),h)
    np.save(sys.argv[1]+"/terep.npy",h);gx,gz=np.gradient(h,C);lej=np.hypot(gx,gz)
    n=fbm(x*.0042,z*.0042,o=4);fh=265+50*fbm(x*.001+7,z*.001,o=3);e=sm(fh+28,fh-34,h)*sm(-.22,.10,n+.55*sm(.12,.42,lej))
    for px,pz,r in((500,2780,560),(-100,2750,330),(-900,2700,200),(-2100,2930,330),(-2700,2940,330),(-3500,2300,200),(-3850,1500,260),(-3750,330,260),(-3500,-750,280),(-2860,-2230,240),(-1500,-2650,480),(-1100,-2600,260),(0,-2450,380),(800,-2500,260),(2400,-2300,170),(3950,-1200,190),(1500,1050,420),(2300,1050,420),(3000,900,420),(3400,350,420),(2600,420,420)):e*=.06+.94*sm(r*F*.7,r*F*1.35,np.hypot(x-px*F,z-pz*F))
    for q in HEGY.values():
        for t in q["t"]:
            a=np.radians(t[4]);u=(x-q["k"][0]-t[0])*np.cos(a)+(z-q["k"][1]-t[1])*np.sin(a);v=-(x-q["k"][0]-t[0])*np.sin(a)+(z-q["k"][1]-t[1])*np.cos(a);e*=sm(1.0,1.45,np.hypot(u/t[2],v/t[3]))
    e=np.clip(e*sm(-4,-14,be),0,1);np.save(sys.argv[1]+"/erdo.npy",e)
    q=np.round((h+200)*20).astype(np.int32);dq=np.diff(np.c_[np.zeros((H,1),int),q],axis=1);dq[1:,0]=np.diff(q[:,0]);dq=dq.astype(np.int16)
    b=(dq.view(np.uint8).reshape(H,W,2));o=b[...,0].tobytes()+b[...,1].tobytes()+np.round(e*255).astype(np.uint8).tobytes();p=os.path.join(ITT,"..","..","assets","tex","helvetia.bin");open(p,"wb").write(gzip.compress(o,9,mtime=0));print("helvetia.bin",os.path.getsize(p),"magasság",h.min(),h.max())
    if len(sys.argv)>2:
        from PIL import Image
        sh=np.clip((gz*.6+gx*.5+.62)/np.sqrt(gx**2+gz**2+1),0,1);g=np.stack([(70+h*.45)*sh*1.3,(95+h*.4)*sh*1.3,(60+h*.4)*sh*1.3],-1);g=g*(1-.55*e[...,None]);g[(be>0)&(h<szint)]=(40,130,150);g[d<14]=(255,80,60)
        for n,q in HEGY.items():
            for t in q["t"]:
                aa=np.radians(t[4]);u=(x-q["k"][0]-t[0])*np.cos(aa)+(z-q["k"][1]-t[1])*np.sin(aa);v=-(x-q["k"][0]-t[0])*np.sin(aa)+(z-q["k"][1]-t[1])*np.cos(aa);r=(u/t[2])**2+(v/t[3])**2;g[(r<1)]=g[r<1]*.3+np.array((225,215,200))*.7*(.6+t[5]/1500)
        Image.fromarray(np.clip(g,0,255).astype(np.uint8)).resize((1600,1280)).save(sys.argv[2])
