"""Grand Prix Nippon — domborzat: a Fudzsi kúpja, a hakonei hegyek, tómeder, a Kantó-síkság és az öböl; erdőtérkép.
Használat: python nippon_terep.py <munkamappa> [kép.png]  -> assets/tex/nippon.bin (gzip); rács: X0=-9000, Z0=-5120, 20 m, 761x513"""
import numpy as np, sys, os, gzip, json
from scipy.ndimage import gaussian_filter, distance_transform_edt
ITT=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,ITT)
from dolomiti_terep import fbm,zaj,sm,reszlet,erozio,ut_tav
from helvetia_terep import benne
X0,Z0,C,W,H=-9000,-5120,20,761,513;F=.8;FU=(-7700*F,300*F)
def fudzsi(x,z):
    """valódi arányú, felfelé meredekedő kúp; sugárirányú vízmosások, a jobb vállon a Hóei-kráter"""
    dx,dz=x-FU[0],z-FU[1];r=np.hypot(dx,dz);a=np.arctan2(dz,dx);R=1750.;g=lambda r:np.maximum(0,np.exp(-r/R)-np.exp(-3360/R))
    h=1800*g(np.hypot(r,60));ta=.9*fbm(np.cos(a)*2.2+3,np.sin(a)*2.2,r*.0011,o=3);v=0
    for n,k in((9,.5),(19,.32),(37,.2)):v=v+k*np.abs(zaj(np.cos(a+ta*.10)*n*.75+5,np.sin(a+ta*.10)*n*.75,r*.0006+n))
    h=h-(v-.22)*150*sm(90,520,r)*sm(3000,900,r);h=h-95*np.exp(-((r-150)/70.)**2)*0-70*sm(150,70,r)+14*fbm(np.cos(a)*6,np.sin(a)*6)*np.exp(-((r-150)/90.)**2)
    ho=(dx-760)**2+(dz+520)**2;h=h-75*np.exp(-ho/(150.**2))+42*np.exp(-((np.sqrt(ho)-235)/80.)**2)
    return h+10*fbm(x*.004,z*.004)*sm(200,900,r)*sm(3300,2000,r)
def talp():
    m=sys.argv[1];ut=np.load(m+"/ut.npy");hely=json.load(open(m+"/ut.json"))["hely"];x,z=np.meshgrid(X0+C*np.arange(W),Z0+C*np.arange(H));d,i=ut_tav(ut,x,z);s=ut[i,3];fix=np.full(x.shape,np.nan)
    # (x, z, y, sugár) az alaprajz mértékében
    PT=[(-3300,-3500,306,330),(-3900,-3050,302,230),(-2700,-3500,325,250),(-3850,-4350,372,130),(-4300,-4700,470,200),(-3400,-4750,400,170),(-4800,-3900,350,200),(-5000,-2700,300,300),(-4600,-1500,300,300),(-5200,-4800,430,300),
        (-2000,-4700,430,250),(-1700,-3500,470,300),(-2300,-2700,390,200),(-1300,-2400,440,300),(-900,-1300,400,300),(-3300,-1700,350,280),(-2600,-1250,392,200),(-3500,-950,335,250),(-4400,-500,290,300),
        (-2900,200,372,220),(-2200,-50,410,260),(-3150,480,300,120),(-1350,-300,440,300),(-1600,500,430,170),(-900,600,470,250),(-4400,700,290,250),(-4300,1600,300,280),(-4000,2500,350,300),(-3100,2700,400,260),(-2300,2650,420,230),(-1900,2150,400,200),(-1800,1550,360,140),
        (-1500,1900,440,200),(-1050,1150,400,80),(-700,1250,430,200),(-950,2250,450,230),(-300,1450,400,220),(-300,2600,380,250),(300,1500,330,250),(300,2700,240,220),(750,1900,230,200),(700,2850,150,170),(1250,2100,130,200),(1150,3000,40,130),(-500,3500,260,350),(-1600,3500,340,350),(-3000,3700,300,400),
        (1500,2550,60,60),(1500,1700,45,200),(900,1100,150,280),(1500,900,22,230),(1200,200,50,250),(200,400,260,300),(100,-900,200,350),(1300,-900,45,300),(300,-2300,230,350),(1300,-2300,50,300),(-600,-3600,380,350),(600,-3900,190,350),(1700,-4000,45,300),(-400,-4900,400,300),
        (2300,-400,9,260),(2200,-1900,10,400),(2300,-3400,12,350),(3300,-4200,9,450),(4600,-4300,8,450),(5700,-3000,6,500),(3850,-2000,6,520),(5500,-1700,5,400),(4300,-1100,5,170),(2600,-900,9,150),(6900,-2500,6,500),(6900,-4500,8,500)]
    for px,pz,py,r in PT:fix[(x-px*F)**2+(z-pz*F)**2<(r*F)**2]=py*F
    rf=np.hypot(x-FU[0],z-FU[1]);fix[(rf<3300)&(d>120)&(x<-3700*F-500)]=232
    TO=json.load(open(m+"/tavak.json"));be=np.full(x.shape,-1e9);szint=np.zeros(x.shape)
    for q in TO.values():e=benne(q["p"],x,z);k=e>be;be=np.where(k,e,be);szint=np.where(k,q["y"],szint)
    hid=((s>hely["baybridge"]-40)&(s<hely["baybridgevege"]+10))|((s>hely["rainbow"]-60)&(s<hely["rainbowvege"]+30))
    ma=np.minimum(ut[i,2],np.where(s>hely["part"]+250,4.2+3.4*sm(hely["rainbowvege"]+150,hely["rainbowvege"]+650,s)+90*sm(hely["neon"]-700,hely["neon"]-640,s),1e9)) # a tengerparti szakasz töltés és pillérek fölött fut: alatta a városszint
    ut_=(d<34)&~hid;fix[ut_]=ma[ut_];k=be>-1;fix[k]=(szint-3-np.minimum(20,be*.14))[k]
    per=np.zeros(x.shape,bool);per[[0,-1]]=1;per[:,[0,-1]]=1;fix[per&np.isnan(fix)]=(np.where(x>1200*F,6,250))[per&np.isnan(fix)]
    k=~np.isnan(fix);h=fix.copy();_,ix=distance_transform_edt(~k,return_indices=True);h=h[ix[0],ix[1]]
    for sg in(40,24,14,8,5,3,2,1.2):
        for _ in range(60 if sg<9 else 25):h=gaussian_filter(h,sg,mode="nearest");h[k]=fix[k]
    return ut,x,z,d,i,gaussian_filter(h,.9),be,szint,hid,hely,rf,ma
if __name__=="__main__":
    ut,x,z,d,i,h,be,szint,hid,hely,rf,ma=talp();s=ut[i,3];kv=sm(40*F,110*F,h) # a síkság sima marad
    d2=np.minimum(np.where(hid,900,d),np.maximum(0,-be)*1.3);d2=np.where(be>0,0,d2)*kv
    a=reszlet(x,z,h,d2);b=np.minimum(erozio(a,(d<60)|(be>-25)|(kv<.05)),a+10);h=a+(b-a)*sm(30,140,d2);h=h+fudzsi(x,z)*sm(30,260,np.minimum(d,np.maximum(0,-be)))
    h=np.where((d<30)&~hid&(be<0),ma-.8,h);h=np.where((be<0)&(be>-400),np.maximum(h,szint+.9+np.minimum(3,-be*.05)),h);h=np.where(be>0,np.minimum(h,szint-2.5),h)
    gx,gz=np.gradient(h,C);lej=np.hypot(gx,gz);n=fbm(x*.0042,z*.0042,o=4)
    e=sm(-.30,.06,n+.55*sm(.12,.42,lej))*sm(45*F,95*F,h)*sm(690,560,h+60*n)
    for px,pz,r in((-3300,-3500,620),(-3900,-3050,430),(-3300,-4100,300),(-2750,-4480,260),(-3950,-3650,260),(-5000,-3300,420),(-3600,-2600,200),(-2600,1210,150),(-2250,1450,200),(-3750,700,200),(1100,2950,320),(-1100,1480,110),(-3000,-400,120)):e*=.05+.95*sm(r*F*.7,r*F*1.3,np.hypot(x-px*F,z-pz*F))
    e=np.clip(e*sm(-4,-14,be),0,1);np.save(sys.argv[1]+"/terep.npy",h)
    q=np.round((h+200)*20).astype(np.int32);dq=np.diff(np.c_[np.zeros((H,1),int),q],axis=1);dq[1:,0]=np.diff(q[:,0]);dq=dq.astype(np.int16)
    b=(dq.view(np.uint8).reshape(H,W,2));o=b[...,0].tobytes()+b[...,1].tobytes()+np.round(e*255).astype(np.uint8).tobytes();p=os.path.join(ITT,"..","..","assets","tex","nippon.bin");open(p,"wb").write(gzip.compress(o,9,mtime=0));print("nippon.bin",os.path.getsize(p),"magasság",h.min(),h.max(),"út alatti eltérés",np.abs(h-ma)[(d<20)&~hid].max())
    if len(sys.argv)>2:
        from PIL import Image
        sh=np.clip((gz*.6+gx*.5+.62)/np.sqrt(gx**2+gz**2+1),0,1);g=np.stack([(80+h*.25)*sh*1.3,(105+h*.22)*sh*1.3,(65+h*.25)*sh*1.3],-1);g=g*(1-.55*e[...,None]);g[(h>700)]=(np.array((235,238,245))*sh[...,None])[h>700];g[h<szint*(be>0)-.1]=(40,110,150);g[(be>0)]=(40,120,150);g[d<14]=(255,80,60)
        Image.fromarray(np.clip(g,0,255).astype(np.uint8)).resize((1522,1026)).save(sys.argv[2])
