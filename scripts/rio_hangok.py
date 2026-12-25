"""Grande Prêmio do Rio — szintetizált batucada (szambadob-hurok): surdók, caixa, repinique, tamborim, agogô, ganzá, tömegzúgás. Használat: python rio_hangok.py <munkamappa>  ->  assets/audio/t-samba.mp3"""
import sys, os, subprocess, numpy as np
M=sys.argv[1];KI=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","assets","audio");SR=44100;R=np.random.default_rng(23)
def szur(x,a,b):
    f=np.fft.rfft(x);h=np.fft.rfftfreq(len(x),1/SR);f*=1/(1+(a/np.maximum(h,1))**4)/(1+(h/b)**4);return np.fft.irfft(f,len(x))
def be(ki,x,t,e=1.,pan=0.):
    i=(int(t*SR)+np.arange(len(x)))%ki.shape[1];ki[0,i]+=x*e*np.cos((pan+1)*np.pi/4);ki[1,i]+=x*e*np.sin((pan+1)*np.pi/4)
T=lambda h:np.arange(int(h*SR))/SR
def bor(f0,h,le,es=.5,zaj=.3,a=300,b=3000): # feszített bőr: lecsúszó alaphang, két felhang, ütőzaj
    t=T(h);ph=2*np.pi*np.cumsum(f0*(1+es*np.exp(-t*34)))/SR;return np.tanh(np.sin(ph)*np.exp(-t*le)+.4*np.sin(ph*1.594)*np.exp(-t*le*2)+.2*np.sin(ph*2.3)*np.exp(-t*le*3)+szur(R.normal(size=len(t)),a,b)*zaj*np.exp(-t*60)*2.4)
def sorny(h,le,a,b):t=T(h);return szur(R.normal(size=len(t)),a,b)*np.exp(-t*le)*np.minimum(1,t*900)
def agogo(f):t=T(.28);return sum(np.sin(2*np.pi*f*k*t)*np.exp(-t*(13+7*i)) for i,k in enumerate((1,2.76,5.4)))*.4
U=60/138/4;n=16*8;ki=np.zeros((2,int(n*U*SR))) # 8 ütem, tizenhatodok; a szamba húzása: a 2. és 4. tizenhatod kissé késik
hu=lambda i:(0,.10,.02,-.06)[i%4]*U+R.normal(0,.0022)
tam="x.x.xx.x.x.x.xx.";ago="H.L.HH.L.LH.H.LL"
for i in range(n):
    q=i%16;u=i//16;t=i*U+hu(i);veg=u in(3,7) and q>=8 # ütemvégi kiállás
    if q in(4,12):be(ki,bor(52,1.1,4.2,.45,.25,60,700),t,1.05 if q==12 else .85,-.15)     # marcação: a kettő a súlyos
    if q in(0,8):be(ki,bor(66,.8,6,.4,.25,60,800),t,.62,.2)
    if q in(6,7,10,14,15) and R.random()<.75:be(ki,bor(84,.45,9,.4,.3,80,1100),t,.42,.35) # terceira
    be(ki,sorny(.11,46 if q%4 else 26,900,7000)+bor(210,.11,40,.3,.0),t,.46 if q%4 in(0,3) else .20,-.45);be(ki,sorny(.10,50,1100,8000),t+R.normal(0,.004),.28 if q%4 in(0,3) else .14,.5) # caixa
    if tam[q]=="x":[be(ki,bor(620+k*37,.09,58,.12,.5,900,6000),t+R.normal(0,.004),.24,p) for k,p in enumerate((-.75,.1,.8))]
    if ago[q]!=".":be(ki,agogo(905 if ago[q]=="H" else 678),t,.15,.55)
    be(ki,sorny(.05,70,5200,15000),t,.20 if q%4==0 else .11,-.7)                           # ganzá
    if veg or(u%2 and q in(10,11,13,14)):be(ki,bor(300+(q%3)*28,.16,24,.35,.6,500,5000),t,.40,.05) # repinique
    if q==0 and u%4==0:                                                                    # apito
        for k in range(2):s=T(.16 if k else .30);be(ki,np.sin(2*np.pi*2350*s+5*np.sin(2*np.pi*38*s))*np.minimum(1,s*90)*np.minimum(1,(s[-1]-s)*60),t+k*.38,.055,-.3)
L=ki.shape[1];z=szur(R.normal(size=L),320,1700);ki+=np.stack([z,np.roll(z,11000)])*.045*(1+.35*np.sin(np.arange(L)/L*4*np.pi))
v=np.zeros_like(ki);[v.__iadd__(np.roll(ki[::-1] if k%2 else ki,int(d*SR),1)*e) for k,(d,e) in enumerate(((.047,.20),(.083,.15),(.131,.10),(.19,.07)))];ki=ki+v # a lelátók visszaverése
ki=np.tanh(ki/np.abs(ki).max()*1.7);ki=ki/np.abs(ki).max()*.86;w=os.path.join(M,"t-samba.wav");(ki.T*32767).astype("<i2").tofile(w+".raw")
subprocess.run(["ffmpeg","-v","error","-y","-f","s16le","-ar",str(SR),"-ac","2","-i",w+".raw","-b:a","96k",os.path.join(KI,"t-samba.mp3")],check=True);print("KÉSZ",round(L/SR,2),"mp",np.sqrt((ki**2).mean()).round(3))
