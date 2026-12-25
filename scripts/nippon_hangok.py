"""Grand Prix Nippon — szintetizált helyi hangok: taiko-dobkar (matsuri ritmus) és távoli tűzijáték. Használat: python nippon_hangok.py <munkamappa>  ->  assets/audio/t-taiko.mp3, t-hanabi.mp3"""
import sys, os, subprocess, numpy as np
M=sys.argv[1];KI=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","assets","audio");SR=44100;R=np.random.default_rng(5)
def szur(x,a,b): # sávszűrés a körbeforduló hurokhoz spektrumban
    f=np.fft.rfft(x);h=np.fft.rfftfreq(len(x),1/SR);f*=1/(1+(a/np.maximum(h,1))**4)/(1+(h/b)**4);return np.fft.irfft(f,len(x))
def be(ki,x,t,e=1.,pan=0.):
    i=(int(t*SR)+np.arange(len(x)))%ki.shape[1];ki[0,i]+=x*e*np.cos((pan+1)*np.pi/4);ki[1,i]+=x*e*np.sin((pan+1)*np.pi/4)
def dob(f0,h,zaj,le):
    t=np.arange(int(h*SR))/SR;f=f0*(1+.55*np.exp(-t*28));ph=2*np.pi*np.cumsum(f)/SR;x=np.sin(ph)*np.exp(-t*le)+.45*np.sin(ph*1.593+1)*np.exp(-t*le*1.9)+.25*np.sin(ph*2.136)*np.exp(-t*le*2.6);n=R.normal(size=len(t));return np.tanh((x+szur(n,200,2600)*zaj*np.exp(-t*70)*3)*1.3)
def harang():
    t=np.arange(int(.35*SR))/SR;return sum(np.sin(2*np.pi*f*t+i)*np.exp(-t*(16+4*i)) for i,f in enumerate((2130,3270,4410,5890)))*.25
def ment(ki,nev):
    ki=np.tanh(ki/np.abs(ki).max()*1.25);ki=ki/np.abs(ki).max()*.86;w=os.path.join(M,nev+".wav");(ki.T*32767).astype("<i2").tofile(w+".raw");subprocess.run(["ffmpeg","-v","error","-y","-f","s16le","-ar",str(SR),"-ac","2","-i",w+".raw","-b:a","96k",os.path.join(KI,nev+".mp3")],check=True)
U=60/132/2;n=64;ki=np.zeros((2,int(n*U*SR))) # 8 ütem, nyolcadok
nagy="x..x..x.x..x..x.x..x..x.x.x.x.xxx..x..x.x..x..x.x..x..x.xxxxxxxx";kicsi="x.xxx.xxx.xxx.xxx.xxx.xxx.xxxxxxx.xxx.xxx.xxx.xxx.xxx.xxxxxxxxxx"
for i in range(n):
    j=lambda:R.normal(0,.004)
    if nagy[i]=="x":
        for q in range(3):be(ki,dob(58+q*5,1.5,.5,4.2),i*U+j(),.62*(1.25 if i%8==0 else 1),(-.5,0,.5)[q])
    if kicsi[i]=="x":[be(ki,dob(196+q*21,.4,1.0,15),i*U+j(),.20*(1.3 if i%4==0 else .85),(-.7,.7)[q]) for q in range(2)]
    if i%4==0 or i%8 in(3,6):be(ki,harang(),i*U+j(),.10,.3)
    if i%16==14:be(ki,dob(58,1.2,.5,5),i*U+U/2,.45)
z=szur(R.normal(size=ki.shape[1]),260,1900);ki+=np.stack([z,np.roll(z,9000)])*.030*(1+.4*np.sin(np.arange(ki.shape[1])/ki.shape[1]*2*np.pi*3));ment(ki,"t-taiko")
ki=np.zeros((2,24*SR))
for t0,e,p in((.6,1.,-.4),(2.7,.6,.5),(4.3,.85,.1),(6.9,.5,-.7),(8.1,1.,.3),(8.6,.7,-.2),(11.4,.9,.6),(13.2,.55,-.5),(15.0,1.,0.),(15.4,.8,.4),(15.9,.7,-.4),(18.8,.6,.2),(21.0,.95,-.1)):
    t=np.arange(int(3.2*SR))/SR;b=szur(R.normal(size=len(t)),30,170)*np.exp(-t*2.6)*9+szur(R.normal(size=len(t)),90,900)*np.exp(-t*9)*3;be(ki,b,t0,e*.5,p)
    c=np.zeros(len(t));[c.__setitem__(slice(k,k+260),c[k:k+260]+R.normal(size=260)*np.exp(-np.arange(260)/60)*np.exp(-(k/SR-.9)*1.2)) for k in (R.uniform(.7,2.9,150)*SR).astype(int)];be(ki,szur(c,900,5200),t0,e*.09,p)
ment(ki,"t-hanabi");print("KÉSZ")
