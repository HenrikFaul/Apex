"""A rajttáblák rajza a kész képkártyákon: a kos háttér nélkül, kivágva áll a tábla keretén, mellette a szöveges tábla; a csapatnév #FF0000.
Használat: rajttabla.py <rajt.webp> <kos.webp> <zen-dots.ttf> <ki.webp>  (a grid.py képére; többször is futtatható)"""
import sys
import numpy as np
from PIL import Image,ImageDraw,ImageFont
BE,KOS,TTF,KI=sys.argv[1:5];K=4
A=Image.open(BE).convert("RGBA");kos=Image.open(KOS).convert("RGBA");kos=kos.crop(kos.getbbox())
for i,szo in enumerate(("RAJT","27","APEX")):
    a=np.asarray(A.crop((i*512,0,i*512+512,1024))).astype(int);p=(a[...,0]>150)&(a[...,1]<70)&(a[...,2]<70)&(a[...,3]>200);p[420:]=False   # a tábla piros kerete
    s=np.where(p.sum(1)>40)[0];o=np.where(p.sum(0)>20)[0];x0,x1,y0,y1=o.min(),o.max()+1,s.min(),s.max()+1
    if x1-x0<300:x0=x1-410   # már átrajzolt tábla
    w,h=(x1-x0)*K,(y1-y0)*K;t=Image.new("RGBA",(w,h));d=ImageDraw.Draw(t);v=5*K;bal=int(w*.47)
    d.rectangle([bal,0,w-1,h-1],fill=(6,6,9,255),outline=(225,24,20,255),width=v);d.rectangle([0,h-v,w-1,h-1],fill=(225,24,20,255))
    m=lambda szoveg,meret:ImageFont.truetype(TTF,meret*K);d.text(((bal+w)/2,h*.40),szo,(255,255,255,255),m(szo,62 if len(szo)<3 else 46),anchor="mm");d.text(((bal+w)/2,h*.76),"HENRISLABS",(255,0,0,255),m("",21),anchor="mm")
    t=t.resize((x1-x0,y1-y0),Image.LANCZOS);A.paste(Image.new("RGBA",(x1-x0+44,y1-y0+4)),(i*512+x0-40,y0-4));A.paste(t,(i*512+x0,y0))
    kw=bal//K+34;k=kos.resize((kw,round(kw*kos.height/kos.width)),Image.LANCZOS);A.alpha_composite(k,(i*512+x0-36,y1-2-k.height))
    print(szo,x0,x1,y0,y1)
A.save(KI,quality=88,method=6)
