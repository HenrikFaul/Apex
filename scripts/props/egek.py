"""Aranyórás égképek a mért versenypályákhoz: a Poly Haven CC0-s „puresky” felvételeinek felső fele, saját színezéssel.
Használat: python egek.py <mappa a <név>_puresky.jpg képekkel (vagy <név>.jpg)> <kimenet>  ->  sky-<jel>.webp + a nap helye (sunU, magasság)"""
import sys,os
import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
# jel: (kép, meleg fény ereje, telítettség, kontraszt, a felső ég sötétítése)
L={"arany":("evening_road_01",.62,1.30,1.22,.80),"sugar":("scythian_tombs",.55,1.55,1.25,.78),"tort":("citrus_orchard",.55,1.28,1.20,.82),"homok":("wasteland_clouds",.70,1.18,1.18,.84),
   "attor":("drackenstein_quarry",.60,1.34,1.30,.74),"to":("quarry_04",.50,1.22,1.16,.86)}  # a „to” lágy ég, kisebb kép is elég
W,H=4096,1024
def sima(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
for jel,(nev,mel,tel,kon,sot) in L.items():
    p=next(q for q in(os.path.join(sys.argv[1],nev+v) for v in("_puresky.jpg",".jpg")) if os.path.exists(q))
    a=Image.open(p);a.draft("RGB",(W,W//2));a=a.convert("RGB");a=a.crop((0,0,a.width,a.height//2)).resize((W,H),Image.LANCZOS);k=(np.asarray(a,np.float32)/255)**2.2
    f=k@np.array([.3,.6,.1],np.float32);s=np.asarray(Image.fromarray((np.clip(f,0,1)*255).astype(np.uint8)).resize((256,64),Image.BOX),np.float32);j=int(np.argmax(s));u=(j%256+.5)/256;v=(j//256+.5)/64
    x=(np.arange(W)+.5)/W;y=(np.arange(H)+.5)/H;az=np.abs((x-u+.5)%1-.5)*360;el=(1-y)*90
    lat=np.exp(-(el/17)**2)[:,None]*(.34+.66*np.exp(-(az/62)**2))[None,:]+.5*np.exp(-((el-(1-v)*90)**2)[:,None]/900-(az**2)[None,:]/1600)  # meleg sáv a látóhatáron és a nap körül
    w=np.clip(lat*mel,0,1)[...,None];sz=f[...,None];k=sz+(k-sz)*tel
    k=k*(1-w)+(k*.45+sz*np.array([.82,.50,.24],np.float32))*np.array([1.30,1.05,.86],np.float32)*w
    if jel in('attor','homok'):z=w[...,0];k[...,1]*=1-(.34 if jel=='attor' else .32)*z;k[...,2]*=1+.35*z  # narancs, nem citromsárga
    k*=(1-(1-sot)*sima(18,75,el))[:,None,None];m=.32;k=np.clip(m*(np.maximum(k,0)/m)**kon,0,1)
    im=Image.fromarray((k**(1/2.2)*255+.5).astype(np.uint8));q=os.path.join(sys.argv[2],"sky-"+jel+".webp");im=im.resize((3072,768),Image.LANCZOS) if jel=='to' else im;im.save(q,quality=92,method=6);print(jel,nev,"sunU=%.3f"%u,"mag=%.1f°"%((1-v)*90),os.path.getsize(q)//1024,"KB")
