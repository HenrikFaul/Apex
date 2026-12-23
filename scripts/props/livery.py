"""Csapatfestés: 2048x2048 atlasz: jobb oldal (0-512), bal oldal (512-1024), felülnézet (1024-1792), hátulja és eleje (1792-2048).
Használat: livery.py kos.png inter-black-italic.otf ki.webp (a kos a tulajdonos saját csapatlogója, a betű Inter, OFL)"""
import sys;KOS,TTF,KI=sys.argv[1:4]
from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageChops;import numpy as np,random
random.seed(7);K=2
R=Image.open(KOS);F=lambda s:ImageFont.truetype(TTF,int(s*K))
RED=(214,16,24,255);WH=(236,238,240,255);BL=(9,9,11,255);GR=(34,35,40,255)
def base(w,h):
    a=np.zeros((h*K,w*K,3),np.float32);yy,xx=np.mgrid[0:h*K,0:w*K];a[:]=(8,8,10);t=np.sin((xx*.6+yy)*.012)*.5+.5;a+=t[...,None]*np.array([5,5,7]);return Image.fromarray(a.clip(0,255).astype('uint8')).convert('RGBA')
def poly(d,p,c):d.polygon([(x*K,y*K) for x,y in p],fill=c)
def net(im,box,n,mir=False): # izzó hálózat
    g=Image.new('RGBA',im.size,(0,0,0,0));d=ImageDraw.Draw(g);x0,y0,x1,y1=box;P=[(random.uniform(x0,x1),random.uniform(y0,y1)) for _ in range(n)]
    for i,p in enumerate(P):
        for q in sorted(P,key=lambda q:(q[0]-p[0])**2+(q[1]-p[1])**2)[1:3]:d.line([p[0]*K,p[1]*K,q[0]*K,q[1]*K],fill=(200,12,18,200),width=2)
    for x,y in P:r=random.choice((3,4,6))*K*.7;d.ellipse([x*K-r,y*K-r,x*K+r,y*K+r],fill=(255,60,50,255))
    im.alpha_composite(g.filter(ImageFilter.GaussianBlur(6*K)));im.alpha_composite(g)
def ram(im,x,y,w,ang=0,flip=False):
    r=R.resize((int(w*K),int(w*K*R.height/R.width)),Image.LANCZOS)
    if ang:r=r.rotate(ang,expand=True,resample=Image.BICUBIC)
    if flip:r=r.transpose(Image.FLIP_LEFT_RIGHT)
    # vörös aura, hogy a feketén is kiváljon
    m=r.split()[3].filter(ImageFilter.GaussianBlur(9*K));gl=Image.new('RGBA',r.size,(170,8,14,0));gl.putalpha(m.point(lambda v:int(v*.42)))
    b=np.asarray(r).astype(float);b[...,:3]=np.clip(b[...,:3]*1.28+6,0,255);r=Image.fromarray(b.astype('uint8'))
    im.alpha_composite(gl,(int(x*K),int(y*K)));im.alpha_composite(r,(int(x*K),int(y*K)))
def text(im,x,y,t,s,c=WH,anchor='lm'):ImageDraw.Draw(im).text((x*K,y*K),t,font=F(s),fill=c,anchor=anchor)
def side(flip):
    # az orr jobbra van; tükrözött oldalon a szöveg külön készül
    im=base(2048,512);d=ImageDraw.Draw(im)
    poly(d,[(0,430),(760,452),(1500,470),(2048,430),(2048,512),(0,512)],RED);poly(d,[(0,418),(760,440),(1500,458),(2048,418),(2048,428),(1500,468),(760,450),(0,428)],WH)
    poly(d,[(120,90),(250,90),(60,430),(-70,430)],RED);poly(d,[(275,90),(300,90),(110,430),(85,430)],WH)
    poly(d,[(1560,200),(1980,300),(2048,330),(2048,300),(1640,180)],RED)
    net(im,(150,140,1900,400),46);ram(im,560,70,560)
    if flip:im=im.transpose(Image.FLIP_LEFT_RIGHT)
    X=(lambda x:2048-x) if flip else (lambda x:x)
    text(im,X(1235),330,'27',150,WH,'mm');text(im,X(900),484,'HENRIS LABS',44,WH,'mm');text(im,X(400),250,'APEX',56,WH,'mm')
    return im
def top(): # x: hátulról előre, y: bal -> jobb
    im=base(2048,768);d=ImageDraw.Draw(im)
    for s in(1,-1):
        Y=lambda y:384+s*y
        poly(d,[(0,Y(200)),(900,Y(150)),(2048,Y(250)),(2048,Y(290)),(900,Y(190)),(0,Y(250))],RED);poly(d,[(0,Y(262)),(900,Y(202)),(2048,Y(302)),(2048,Y(312)),(900,Y(212)),(0,Y(272))],WH)
    net(im,(60,130,1980,640),40)
    r=R.resize((int(400*K),int(400*K*R.height/R.width)),Image.LANCZOS)
    t=Image.new('RGBA',(768*K,2048*K),(0,0,0,0)) # menetirány felfelé
    ram(t,384-215,250,430);ram(t,384-150,1010,300);text(t,384,1290,'27',120,WH,'mm');text(t,384,1960,'HENRIS LABS',62,WH,'mm')
    im.alpha_composite(t.rotate(-90,expand=True));return im
def end(fn): # 2 m x 1,3 m, valós arányban rajzolva, utána 1024x256-ra nyomva
    im=base(1024,666);fn(im,ImageDraw.Draw(im));return im.resize((1024*K,256*K),Image.LANCZOS)
def back(im,d):
    poly(d,[(0,560),(1024,560),(1024,666),(0,666)],RED);poly(d,[(0,546),(1024,546),(1024,554),(0,554)],WH);net(im,(20,200,330,520),12);net(im,(700,200,1000,520),12);ram(im,512-150,236,300);text(im,250,400,'HENRIS',44,WH,'mm');text(im,774,400,'LABS',44,WH,'mm')
def front(im,d):
    poly(d,[(0,600),(1024,600),(1024,666),(0,666)],RED);net(im,(20,200,1000,560),20);ram(im,512-150,250,300)
A=Image.new('RGBA',(2048*K,2048*K));A.paste(side(False),(0,0));A.paste(side(True),(0,512*K));A.paste(top(),(0,1024*K));A.paste(end(back),(0,1792*K));A.paste(end(front),(1024*K,1792*K))
A.convert('RGB').resize((2048,2048),Image.LANCZOS).save(KI,quality=84)
