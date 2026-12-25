"""Grand Prix Nippon — neonfeliratok, LED-falak, autópálya- és helységtáblák. Minden cégnév kitalált, a többi általános felirat vagy helynév.
Használat: python nippon_feliratok.py  ->  assets/tex/n-neon.webp (2048x2048), assets/tex/n-tabla.webp (2048x1024)"""
import os, math, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
KI=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","..","assets","tex");JP="/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf";R=random.Random(7)
F={};f=lambda m:F.setdefault(m,ImageFont.truetype(JP,m))
def irt(d,xy,t,m,c,v=0,a="mm"):d.text(xy,t,font=f(m),fill=c,anchor=a,stroke_width=v,stroke_fill=c)
def illik(d,t,m,b,v):
    while d.textlength(t,font=f(m))+2*v>b:m-=2
    return m
def neon(kep,hova,rajzol,szin,alap,cso=True):
    """fénycső: széles, színes derengés és fehéres mag"""
    b,h=hova[2:];r=Image.new("RGB",(b,h));rajzol(ImageDraw.Draw(r),szin);g=ImageChops.add(r.filter(ImageFilter.GaussianBlur(11)),r.filter(ImageFilter.GaussianBlur(4)));m=Image.new("RGB",(b,h));rajzol(ImageDraw.Draw(m),tuple(int(c+(255-c)*.72) for c in szin));m=m.filter(ImageFilter.MinFilter(3)) if cso else m
    kep.paste(ImageChops.lighter(ImageChops.add(alap.resize((b,h)),g),m),hova[:2])
P=dict(m=(255,30,140),c=(20,210,255),s=(255,190,40),p=(255,40,36),z=(60,255,130),l=(170,80,255),f=(255,240,225),n=(255,110,20))
A=Image.new("RGB",(2048,2048))
def tabla(b,h,c,k):
    q=Image.new("RGB",(b,h),c);d=ImageDraw.Draw(q);d.rectangle((3,3,b-4,h-4),outline=k,width=4);return q
fuggo=[("寿司","p",0),("ラーメン","s",1),("居酒屋","n",0),("カラオケ","m",0),("喫茶","c",0),("焼肉","p",1),("天ぷら","s",0),("酒場","l",0),("桜通り","m",1),("電気街","c",1),("薬局","z",0),("書店","f",0),("夜市","n",1),("温泉","c",0),("東京","p",0),("新宿","m",0)]
for i,(t,k,w) in enumerate(fuggo):
    c=P[k];n=len(t);m=min(100,520//n)
    if w: # belülről világító doboz, sötét vagy fehér betűvel
        q=tabla(128,640,tuple(int(v*.92) for v in c),(255,255,255));d=ImageDraw.Draw(q)
        for j,b in enumerate(t):irt(d,(64,320+(j-(n-1)/2)*m*1.12),b if b!="ー" else "｜",m,(255,255,250),3)
        A.paste(q,(i*128,0))
    else:
        def rz(d,s,t=t,n=n,m=m):
            d.rounded_rectangle((9,9,118,630),14,outline=s,width=5)
            for j,b in enumerate(t):irt(d,(64,320+(j-(n-1)/2)*m*1.12),b,m,s,2)
        neon(A,(i*128,0,128,640),rz,c,tabla(128,640,(12,9,16),(26,22,30)))
fekvo=[("新宿 SHINJUKU","m",0),("渋谷 SHIBUYA","c",0),("ラーメン横丁","s",1),("居酒屋 さくら","p",1),("VELTRA","c",0),("HELIX 電機","z",0),("カラオケ館","m",1),("寿司処 富士","f",1),("VOLTRIC","l",0),("東京夜市","n",0),("喫茶 月","s",0),("OKTAN+","p",0),("大売出し","p",1),("MIRAGE","m",0),("NIPPON GP","p",0),("焼鳥 炭火","n",1)]
for i,(t,k,w) in enumerate(fekvo):
    x,y=i%4*512,640+i//4*160;c=P[k];d=ImageDraw.Draw(A);m=illik(d,t,96,440,4)
    if w:
        q=tabla(512,160,c if k!="f" else (246,240,224),(255,255,255));d=ImageDraw.Draw(q);irt(d,(256,82),t,m,(255,255,250) if k!="f" else (170,20,24),4);A.paste(q,(x,y))
    else:
        def rz(d,s,t=t,m=m):d.rounded_rectangle((8,8,503,151),20,outline=s,width=5);irt(d,(256,82),t,m,s,3)
        neon(A,(x,y,512,160),rz,c,tabla(512,160,(10,8,15),(24,20,30)))
def szinat(b,h,a,z):
    q=Image.new("RGB",(1,h));[q.putpixel((0,j),tuple(int(a[k]+(z[k]-a[k])*j/h) for k in range(3))) for j in range(h)];return q.resize((b,h))
def led(i,q):
    d=ImageDraw.Draw(q,"RGBA")
    for x in range(0,512,4):d.line((x,0,x,384),fill=(0,0,0,38))
    for y in range(0,384,4):d.line((0,y,512,y),fill=(0,0,0,38))
    A.paste(q,(i%4*512,1280+i//4*384))
def virag(d,x,y,r,c):
    for k in range(5):a=k*1.2566+.3;X,Y=x+math.cos(a)*r*.55,y+math.sin(a)*r*.55;d.ellipse((X-r*.42,Y-r*.42,X+r*.42,Y+r*.42),fill=c)
    d.ellipse((x-r*.14,y-r*.14,x+r*.14,y+r*.14),fill=(220,40,90))
def auto(d,x,y,m,c): # képzeletbeli prototípus oldalról
    q=lambda *l:[(x+a*m,y+b*m) for a,b in l]
    d.polygon(q((-1,.10),(-.92,-.06),(-.5,-.12),(-.22,-.30),(.16,-.32),(.42,-.14),(.86,-.10),(1,.04),(1,.14),(-1,.14)),fill=c);d.polygon(q((-.16,-.27),(.12,-.28),(.32,-.14),(-.34,-.13)),fill=(20,26,40));d.rectangle(q((-1.02,-.30),(-.78,-.25))[0]+q((-1.02,-.30),(-.78,-.25))[1],fill=c)
    for u in(-.62,.62):d.ellipse((x+u*m-.17*m,y-.02*m,x+u*m+.17*m,y+.32*m),fill=(16,16,20));d.ellipse((x+u*m-.09*m,y+.06*m,x+u*m+.09*m,y+.24*m),fill=(150,160,175))
q=szinat(512,384,(255,120,60),(255,60,120));d=ImageDraw.Draw(q);d.ellipse((176,50,336,210),fill=(255,236,190));d.polygon([(40,384),(214,130),(298,130),(472,384)],fill=(44,40,96));d.polygon([(214,130),(298,130),(338,190),(312,178),(290,200),(256,176),(228,202),(200,178),(174,190)],fill=(255,250,250));[virag(d,R.randint(0,512),R.randint(0,384),R.randint(14,34),(255,190,215)) for _ in range(16)];led(0,q)
q=szinat(512,384,(8,14,50),(0,120,190));d=ImageDraw.Draw(q);[d.line((0,60+k*22,512,40+k*26),fill=(40,200,255),width=3) for k in range(12)];auto(d,256,235,205,(235,40,60));irt(d,(256,70),"VELTRA",84,(255,255,255),4);led(1,q)
q=szinat(512,384,(190,10,24),(90,0,20));d=ImageDraw.Draw(q);d.ellipse((136,40,376,280),fill=(255,250,244));irt(d,(256,158),"日本",96,(190,10,24),4);irt(d,(256,330),"GRAND PRIX NIPPON",50,(255,240,210),2);led(2,q)
q=szinat(512,384,(4,30,60),(0,90,110));d=ImageDraw.Draw(q) # hullám
for k in range(9):
    for j in range(-1,9):
        x,y=j*72+(k%2)*36,150+k*34
        for r,c in((36,(20,120,190)),(28,(230,245,250)),(20,(20,120,190)),(12,(230,245,250))):d.ellipse((x-r,y-r,x+r,y+r),fill=c)
irt(d,(256,66),"LAGUNA",92,(180,255,245),4);led(3,q)
q=szinat(512,384,(60,0,90),(255,0,130));d=ImageDraw.Draw(q);[d.ellipse((256-r,192-r,256+r,192+r),outline=(255,120+r//2,240),width=6) for r in range(30,330,34)];irt(d,(256,192),"MIRAGE",100,(255,255,255),5);led(4,q)
q=szinat(512,384,(8,8,14),(30,20,70));d=ImageDraw.Draw(q)
for k in range(5):
    x,y=R.randint(60,450),R.randint(50,190);c=[P["s"],P["m"],P["c"],P["z"],P["p"]][k]
    for a in range(28):
        w=a*6.283/28;l=R.randint(46,84);d.line((x+math.cos(w)*12,y+math.sin(w)*12,x+math.cos(w)*l,y+math.sin(w)*l),fill=c,width=3)
irt(d,(256,312),"隅田川 花火",74,(255,240,200),3);led(5,q)
q=szinat(512,384,(250,250,246),(210,226,240));d=ImageDraw.Draw(q);irt(d,(256,120),"HENRISLABS",80,(255,0,0),5);d.rectangle((60,196,452,204),fill=(20,20,24));irt(d,(256,280),"電気自動車",72,(20,20,24),3);led(6,q)
q=szinat(512,384,(0,40,30),(0,160,90));d=ImageDraw.Draw(q);[d.polygon([(k*90-60,384),(k*90+20,200),(k*90+60,200),(k*90-20,384)],fill=(120,255,170)) for k in range(8)];irt(d,(256,110),"HELIX",120,(255,255,255),6);led(7,q)
A.save(KI+"/n-neon.webp",quality=88,method=6)
B=Image.new("RGB",(2048,1024));ZO=(0,92,58);KE=(8,66,150)
for i,(a,b,c) in enumerate([("横浜 ベイブリッジ","Yokohama Bay Bridge","湾岸線"),("東京 湾岸線","Tokyo  Wangan Route","B"),("レインボーブリッジ","Rainbow Bridge","台場"),("銀座  新宿  浅草","Ginza  Shinjuku  Asakusa","都心")]):
    q=Image.new("RGB",(1024,320),ZO);d=ImageDraw.Draw(q);d.rounded_rectangle((10,10,1013,309),18,outline=(245,248,245),width=7);m=illik(d,a,112,720,3);irt(d,(40,112),a,m,(250,252,250),2,"lm");irt(d,(42,236),b,54,(250,252,250),1,"lm")
    d.rounded_rectangle((800,46,980,160),16,fill=(250,252,250));irt(d,(890,104),c,illik(d,c,72,150,2),ZO,2);d.polygon([(890,284),(842,226),(872,226),(872,186),(908,186),(908,226),(938,226)],fill=(250,252,250));B.paste(q,(i%2*1024,i//2*320))
for i,(a,b) in enumerate([("富士吉田","FUJIYOSHIDA  865 m"),("箱根ターンパイク","HAKONE TURNPIKE  820 m"),("芦ノ湖","LAKE ASHI  725 m"),("箱根神社","HAKONE SHRINE  995 m"),("小田原","ODAWARA  60 m"),("横浜","YOKOHAMA  15 m"),("湾岸線","WANGAN ROUTE  12 m"),("台場","ODAIBA  52 m"),("新宿","SHINJUKU  28 m"),("渋谷","SHIBUYA  22 m"),("浅草","ASAKUSA  8 m"),("東京","TOKYO  12 m")]):
    q=Image.new("RGB",(512,128),KE);d=ImageDraw.Draw(q);d.rounded_rectangle((5,5,506,122),10,outline=(250,250,250),width=5);irt(d,(256,48),a,illik(d,a,62,470,2),(255,255,255),2);irt(d,(256,100),b,30,(255,255,255),1);B.paste(q,(i%4*512,640+i//4*128))
B.save(KI+"/n-tabla.webp",quality=88,method=6);print("KÉSZ")
# ---------- üzletportálok: 8 kirakat, 512x384 (7,2 x 5,4 m) -> n-bolt.webp ----------
C=Image.new("RGB",(2048,768));VAL=["ラーメン","寿司","薬局","喫茶 月","電気街","居酒屋","書店","さくら屋"]
SZ=[((255,196,110),(180,30,22)),((255,226,176),(24,36,70)),((226,255,240),(10,130,90)),((255,190,120),(70,44,30)),((210,232,255),(16,24,40)),((255,160,80),(120,20,16)),((255,236,200),(40,60,44)),((255,214,226),(200,50,110))]
for i in range(8):
    fe,ke=SZ[i];q=Image.new("RGB",(512,384),(22,22,26));d=ImageDraw.Draw(q)
    be=(20,112,492,372);[d.line((be[0],y,be[2],y),fill=tuple(int(v*(.95-.62*((y-be[1])/(be[3]-be[1]))**.8)) for v in fe)) for y in range(be[1],be[3])]
    for x in range(40,480,58):d.ellipse((x-7,118,x+7,126),fill=(255,250,236))
    if i in(2,4,6): # polcok áruval
        for y in(176,226,276,326):
            x=26
            while x<486:
                w=R.randint(7,20);h=R.randint(18,38);c=tuple(R.randint(40,250) for _ in range(3));d.rectangle((x,y-h,x+w,y),fill=tuple(int(v*.8) for v in c));d.rectangle((x+2,y-h+4,x+w-2,y-h+9),fill=(245,240,230));x+=w+R.randint(1,5)
            d.rectangle((20,y,492,y+5),fill=tuple(int(v*.34) for v in fe))
    else: # pult, székek, vendégek
        d.rectangle((20,262,492,276),fill=(96,58,30));d.rectangle((20,276,492,330),fill=(54,32,20))
        for x in range(44,480,R.randint(44,60)):
            c=tuple(R.randint(20,110) for _ in range(3));d.ellipse((x-12,196,x+12,222),fill=(34,24,22));d.rounded_rectangle((x-21,220,x+21,276),10,fill=c)
            if R.random()<.6:d.ellipse((x+14,250,x+34,262),fill=(236,230,220))
        for x in range(50,480,74):d.line((x,112,x,150),fill=(20,16,14),width=2);d.ellipse((x-13,148,x+13,176),fill=(255,88,48) if i in(0,5) else (255,236,190))
    aj=R.choice((40,200,360));d.rectangle((aj,150,aj+104,372),outline=(38,38,42),width=7);d.line((aj+52,150,aj+52,372),fill=(38,38,42),width=5)
    if i in(0,1,5): # noren függöny
        for k in range(4):d.polygon([(aj+4+k*25,152),(aj+27+k*25,152),(aj+26+k*25,214+R.randint(-3,3)),(aj+5+k*25,214)],fill=ke);irt(d,(aj+16+k*25,182),"いらっしゃい"[k],20,(250,244,230),1)
    for x in(20,176,334,492):d.rectangle((x-4,112,x+4,372),fill=(30,30,34))
    d.rectangle((0,368,512,384),fill=(46,46,50));d.rectangle((0,18,512,104),fill=ke);d.rectangle((0,18,512,22),fill=tuple(min(255,v+90) for v in ke));irt(d,(256,62),VAL[i],62,(255,252,240),3)
    for k in range(17):d.polygon([(k*30,104),(k*30+30,104),(k*30+28,122),(k*30+2,122)],fill=ke if k%2 else (240,236,226))
    if i in(3,4,7): # italautomata
        x=R.choice((8,430));d.rounded_rectangle((x,190,x+74,374),6,fill=(232,236,240));d.rectangle((x+7,200,x+67,306),fill=(200,235,255))
        for a in range(4):
            for b in range(6):d.rectangle((x+10+b*9,204+a*26,x+16+b*9,222+a*26),fill=tuple(R.randint(30,255) for _ in range(3)))
        d.rectangle((x+14,336,x+60,356),fill=(30,30,34))
    C.paste(q.filter(ImageFilter.GaussianBlur(.6)),(i%4*512,i//4*384))
C.save(KI+"/n-bolt.webp",quality=86,method=6);print("bolt")
# az úttestre festett „lassíts” felirat: átlátszó alapon fehér, a vezetőnek megnyújtva
U=Image.new("L",(1024,4096));d=ImageDraw.Draw(U);u=ImageFont.truetype(JP,880)
for i,b in enumerate("速度落せ"):d.text((512,512+i*1024),b,font=u,fill=255,anchor="mm",stroke_width=16,stroke_fill=255)
U=U.resize((256,1024),Image.LANCZOS);Z=Image.new("RGBA",U.size,(236,238,234,0));Z.putalpha(U);Z.save(KI+"/n-utirat.webp",quality=88,method=6);print("útfelirat")
