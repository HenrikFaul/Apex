"""Tour de Tatras — egy szakasz pályája és domborzata a tátrai átadócsomag valódi adataiból.
Használat: python tatra_terep.py <csomag/tatra> <kibontott hegyhálók mappája> <szakasz: 1, 2, 3 vagy 4> [kép.png]
-> lib/tatra-adat*.js (útvonal, hidak; ODbL), assets/tex/tatra*.bin (domborzat + erdő, gzip)
Útvonal: © OpenStreetMap contributors, Overture Maps Foundation (ODbL 1.0). Domborzat: Copernicus DEM GLO-30, © DLR e.V. 2010-2014, © Airbus Defence and Space GmbH 2014-2018."""
import numpy as np, sys, os, gzip, json
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.interpolate import LinearNDInterpolator
from scipy.spatial import cKDTree
ITT=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,ITT)
import dolomiti_terep as D
# S0, S1: a szakasz eleje és a kifutó vége a teljes útvonalon; RAJT, CEL: a hivatalos rajt és cél; OX, OZ: a pálya kezdőpontja; hid: ahol az út alatt a valódi meder marad
SZAK={"1":dict(S0=0.,S1=26600.,RAJT=125.,CEL=26260.,OX=1500.,OZ=-7600.,W=1281,H=1401,hid=[(6820,6940),(9698,9770),(19280,19398)],veg="1"),
      "2":dict(S0=26040.,S1=54800.,RAJT=26260.,CEL=54471.,OX=14200.,OZ=-3400.,W=1153,hid=[(26948,26992),(43290,43424)],veg=""),
      "3":dict(S0=54250.,S1=75930.,RAJT=54471.,CEL=75596.,OX=6600.,OZ=7800.,W=1281,hid=[(64506,64636),(68334,68458)],veg="3"),
      "4":dict(S0=75380.,S1=117792.,RAJT=75596.,CEL=116936.,OX=-7560.,OZ=6200.,W=1665,H=1281,X0=-16640.,hid=[(78672,78944)],veg="4")}  # a 24 m-nél hosszabb hidak lent kerülnek hozzá; az első sor az alagút
SZ=sys.argv[3] if len(sys.argv)>3 else "2";Q=SZAK[SZ];VEG=("-" if Q["veg"] else "")+Q["veg"]
S0,S1,RAJT,CEL,OX,OZ,W=(Q[k] for k in("S0","S1","RAJT","CEL","OX","OZ","W"))
X0,Z0,C,H=Q.get("X0",-12800.),-12800.,20.,Q.get("H",1281)
sm=D.sm
def ut_():
    cs=sys.argv[1];P=json.load(open(cs+"/palya/palya.json"));U=np.fromfile(cs+"/palya/ut.f32","<f4").reshape(-1,8);SJ=json.load(open(cs+"/palya/savdomborzat.json"));S=np.fromfile(cs+"/palya/savdomborzat.i16","<i2").reshape(-1,20)
    return cs,P,U,SJ,S
if __name__=="__main__":
    cs,P,U,SJ,S=ut_();i0,i1=int(S0/8),int(S1/8);u=U[i0:i1+1].astype(float);OY=float(U[int(RAJT/8),1])
    q=u[:,:3]-[OX,OY,OZ]
    if SZ=="4":Q["hid"]+=[(h["sStartM"],h["sEndM"]) for h in P["hidak"] if S0<h["sStartM"]<S1 and h["sEndM"]-h["sStartM"]>24]
    # ---- útvonal: 16 méterenként egy pont, deciméterben
    K="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_";p=np.round(q[::2]*10).astype(int);t=""
    for a,b in zip(p,p[1:]):
        for v in(b-a)[[0,2]]:t+=K[(int(v)+2048)//64]+K[(int(v)+2048)%64]
        dy=int(b[1]-a[1]);assert abs(dy)<32,dy;t+=K[dy+32]
    hid=[[round(h["sStartM"]-S0),round(h["sEndM"]-S0)] for h in P["hidak"] if S0<h["sStartM"]<S1]
    c=q[np.linspace(0,len(q)-1,120).astype(int)][:,[0,2]];m=(c.min(0)+c.max(0))/2;r=(c.max(0)-c.min(0)).max()*1.08;c=(c-m)/r+.5
    open(os.path.join(ITT,"..","..","lib","tatra-adat"+VEG+".js"),"w").write('''/* Tour de Tatras, %s. szakasz: a valódi útvonal pontjai 16 méterenként, hidak. Ez a fájl adatbázis, a játék kódjától külön áll.
   © OpenStreetMap contributors, Overture Maps Foundation — Open Database License 1.0 (https://opendatacommons.org/licenses/odbl/1-0/).
   Magasság: Copernicus DEM GLO-30, © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA; all rights reserved.
   Készíti: scripts/props/tatra_terep.py. Kezdőpont (m): x %d kelet, y %.2f fel, z %d dél a csomag vetületében; s = 0 a teljes útvonal %d. méterénél. */
export const UT="%s",KEZD=[%d,%d,%d],HIDAK=%s,ALAP=%.2f;
export const TERKEP=%s;
'''%(SZ,OX,OY,OZ,S0,t,p[0,0],p[0,2],p[0,1],json.dumps(hid,separators=(",",":")),OY,"["+",".join("{x:%.3f,y:%.3f}"%tuple(v) for v in c)+"]"))
    L=np.r_[0,np.cumsum(np.hypot(*(np.diff(q[:,[0,2]],axis=0).T)))];print("hossz",L[-1],"eltolás",OX,OY,OZ)
    # ---- domborzat: útsáv + valódi hegyháló
    x,z=np.meshgrid(X0+C*np.arange(W),Z0+C*np.arange(H));fa=cKDTree(q[:,[0,2]]);d,ix=fa.query(np.c_[x.ravel(),z.ravel()]);d=d.reshape(x.shape);ix=ix.reshape(x.shape)
    si=S0+8*np.arange(len(q));hd=np.any([(si>a)&(si<b) for a,b in Q["hid"]],0);pt=[q[~hd][:,[0,2,1]]];nq=(~hd).sum() # híd és viadukt alatt a valódi meder marad
    for i in range(i0+(i0%2),i1,2):
        a,b=U[min(i+1,len(U)-1)],U[max(i-1,0)];v=np.array([a[0]-b[0],a[2]-b[2]]);v/=np.linalg.norm(v);jx,jz=-v[1],v[0];o=U[i]
        for bal in(0,1):
            e=0.
            for j,dd in enumerate(SJ["tavolsagok_m"]):
                y=S[i//2,9-j if bal else 10+j]
                if y==-32768:continue
                l=-(o[5]+dd) if bal else o[6]+dd;pt.append(np.array([[o[0]+jx*l-OX,o[2]+jz*l-OZ,o[1]+y/100-OY]]))
    pt=np.concatenate(pt);dt,_=fa.query(pt[:,:2])
    pt=pt[np.r_[np.ones(nq,bool),dt[nq:]>5]]
    V=[];KEP=[]
    for n in("tatra_tomb","tatra_hegy_kelet")+(("tatra_hegy_nyugat",) if SZ!="2" else ()):
        v=np.fromfile(sys.argv[2]+"/"+n+".v","<f4").reshape(-1,3)-[OX,OY,OZ];uv=np.fromfile(sys.argv[2]+"/"+n+".uv","<f4").reshape(-1,2);k=(v[:,0]>X0-3000)&(v[:,0]<X0+C*W+3000)&(v[:,2]>Z0-3000)&(v[:,2]<Z0+C*H+3000)
        from PIL import Image
        im=np.asarray(Image.open(cs+"/hegyek/"+n+".webp").convert("RGB")).astype(float)/255;A=np.linalg.lstsq(np.c_[v[:,[0,2]],np.ones(len(v))],uv,rcond=None)[0];w=np.c_[x.ravel(),z.ravel(),np.ones(x.size)]@A;print(n,"uv-hiba",np.abs(np.c_[v[:,[0,2]],np.ones(len(v))]@A-uv).max())
        c=np.stack([map_coordinates(im[...,j],[w[:,1]*im.shape[0]-.5,w[:,0]*im.shape[1]-.5],order=1,mode="nearest") for j in range(3)],-1).reshape(*x.shape,3);bent=((w>0)&(w<1)).all(1).reshape(x.shape)
        KEP.append((c,bent));V.append(v[k])
    V=np.concatenate(V);dv,_=fa.query(V[:,[0,2]]);M=V[dv>292]
    g=np.c_[x.ravel(),z.ravel()];h=LinearNDInterpolator(np.r_[pt[:,:2],M[:,[0,2]]],np.r_[pt[:,2],M[:,1]])(g).reshape(x.shape);print("üres",np.isnan(h).sum())
    rgb=KEP[0][0]
    for c,bent in KEP[1:]:rgb=np.where(bent[...,None],c,rgb)
    h=np.where(np.isnan(h),np.nanmean(h),h)
    # ahol ritkák a mért pontok, ott a háromszögek élei elsimulnak, és lágy hullámzás kerül rájuk
    rt=cKDTree(np.r_[pt[:,:2],M[:,[0,2]]]).query(g,k=4)[0][:,3].reshape(x.shape);rt=gaussian_filter(rt,5)
    h0=h;h=gaussian_filter(h0,.8)
    for sg,a,b in((3,45,90),(7,90,190),(14,190,380)):w=sm(a,b,rt)*sm(40,260,d);h=h+(gaussian_filter(h0,sg)-h)*w
    h=h+sm(60,200,rt)*sm(200,600,d)*(26*(D.fbm(x*.0016+3,z*.0016,o=4)-.5)+9*(D.fbm(x*.006,z*.006,o=3)-.5))
    # a rács peremén a hegyek lágyan elsimulnak: azon túl a játék a szélső értéket viszi tovább
    pe=np.minimum.reduce([x-X0,X0+C*(W-1)-x,z-Z0,Z0+C*(H-1)-z]);h=h+(gaussian_filter(h,45)-h)*sm(2200,200,pe)
    # ---- a hegyek finom részletei: vízmosások, bordák (csak a nagy hegyeken, az úttól távol)
    D.X0,D.Z0,D.C,D.W,D.H=X0,Z0,C,W,H
    gx,gz=np.gradient(gaussian_filter(h,2),C);lej=np.hypot(gx,gz);mg=sm(.32,.75,lej)*sm(330,620,d)
    n=1-np.abs(2*D.fbm(x*.0045,z*.0045,o=5)-1);n2=1-np.abs(2*D.fbm(x*.013+7,z*.013,o=3)-1)
    a=h+mg*((n-.62)*95+(n2-.6)*30);b=D.erozio(a,(d<300)|(mg<.02));h=h+(np.clip(b,a-60,a+12)-h)*mg
    # ---- erdő: a valódi fák sűrűsége az út mentén, távolabb a műholdkép sötétzöldje
    F=np.fromfile(cs+"/palya/fak.bin",np.dtype([("p","<f4",3),("f","u1"),("y","u1"),("m","u1"),("k","u1")]));fx,fz=F["p"][:,0]-OX,F["p"][:,2]-OZ
    f=np.histogram2d(fz,fx,bins=[np.r_[z[:,0]-C/2,z[-1,0]+C/2],np.r_[x[0]-C/2,x[0,-1]+C/2]])[0];f=gaussian_filter(f,1.0);ten=h+OY
    vil=rgb.mean(-1);zold=rgb[...,1]-np.maximum(rgb[...,0],rgb[...,2]);kz=(d<250)
    print("fák",len(F),"cella csúcs",np.percentile(f[kz],[50,75,90,99]),"világosság erdő/rét",np.median(vil[kz&(f>.8)]),np.median(vil[kz&(f<.02)]))
    vh=(np.median(vil[kz&(f>.8)])+np.median(vil[kz&(f<.02)]))/2;tav=sm(vh*1.10,vh*.82,vil)*sm(1620,1500,ten)*sm(.95,.6,lej)
    koz=np.clip(f/np.percentile(f[kz&(f>.02)],80),0,1);e=koz+(tav-koz)*sm(230,330,d);e=np.clip(np.where(d<16,0,e),0,1)
    print("magasság",h.min(),h.max());kod=np.round((h+200)*20).astype(np.int32)
    dq=np.diff(np.c_[np.zeros((H,1),int),kod],axis=1);dq[1:,0]=np.diff(kod[:,0]);dq=dq.astype(np.int16)
    by=dq.view(np.uint8).reshape(H,W,2);o=by[...,0].tobytes()+by[...,1].tobytes()+(np.round(e*31)*8.2).astype(np.uint8).tobytes();pp=os.path.join(ITT,"..","..","assets","tex","tatra"+Q["veg"]+".bin");open(pp,"wb").write(gzip.compress(o,9));print(pp,os.path.getsize(pp)//1024,"kB")
    np.savez_compressed(sys.argv[2]+"/terep"+Q["veg"]+".npz",h=h.astype("f4"),e=e.astype("f4"),d=d.astype("f4"))
    if len(sys.argv)>4:
        gx,gz=np.gradient(h,C);sh=np.clip((gz*.6+gx*.5+.62)/np.sqrt(gx**2+gz**2+1),0,1);kk=np.stack([(70+ten*.06)*sh*1.3,(95+ten*.05)*sh*1.3,(60+ten*.06)*sh*1.3],-1);kk*=(1-.55*e[...,None]);kk[d<16]=(255,80,60);Image.fromarray(np.clip(kk,0,255).astype(np.uint8)).save(sys.argv[4])
