"""Grand Prix Nippon — virágzó japán cseresznyefák (szomei-josino és sötétebb rózsaszín), valamint japán erdeifenyő.
Használat: python nippon_fak.py <munkamappa> [ag|fa]  ->  assets/tex/n-szakura-ag.webp, n-szakura-fa.webp, assets/props/uj/n_szakura.bin
A helvetia_fak.py eljárása: gally-kártyák valódi virág- és tűgeometriából fényképezve, rájuk épülő fahálók, végül a távoli kép ugyanezekről."""
import sys, os, math
ITT=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,ITT)
_r=sys.argv[2:] or ["ag","fa"];sys.argv=[sys.argv[0],sys.argv[1],"semmi"]
import dolomiti_fak as f
import numpy as np, bpy, json, gzip
M,KI=f.M,f.KI
def ag(rn,faj): # 0,1: világos szakura, 2: élénk rózsaszín, 3: fenyő; a tő balról
    V,F,C=[],[],[]
    def lap(p,c):
        i=len(V);V.extend(p);F.append(list(range(i,i+len(p))));C.extend([c]*len(p))
    def szar(a,b,w):
        d=b-a;n=np.array([-d[1],d[0],0]);n/=np.linalg.norm(n)+1e-9;lap([a-n*w,a+n*w,b+n*w*.7,b-n*w*.7],np.array([.115,.075,.065]))
    def virag(o,h,ar=1.):
        a0=rn.uniform(0,6.28);bi=rn.random();alap=(np.array([1.0,.70,.79]) if faj<2 else np.array([1.0,.43,.62]))*rn.uniform(.86,1.08)*ar*np.array([1,rn.uniform(.88,1.06),rn.uniform(.92,1.05)]);dl=rn.uniform(.55,1.);z=o[2]+rn.uniform(.02,.05)+.05*ar
        for k in range(5):
            a=a0+k*1.2566;d=np.array([math.cos(a),math.sin(a)*dl,0]);n=np.array([-d[1],d[0],0]);q=lambda t,s,e=0:np.array([o[0],o[1],z+e])+d*h*t+n*h*s
            lap([q(.05,0),q(.45,.30,.004),q(.88,.24,.008),q(.82,0,.006),q(.88,-.24,.008),q(.45,-.30,.004)],alap*(.86+.2*rn.random()));lap([q(.03,0,.011),q(.30,.07,.011),q(.36,0,.011),q(.30,-.07,.011)],alap*np.array([.92,.42,.58]))
    def tu(o,a,h):
        for k in range(34):
            b=a+rn.normal(0,.95);d=np.array([math.cos(b),math.sin(b),0]);n=np.array([-d[1],d[0],0]);l=h*rn.uniform(.7,1.1);z=np.array([0,0,rn.uniform(0,.05)]);c=np.array([.135,.255,.105])*rn.uniform(.6,1.35);lap([o+z-n*.0022,o+z+d*l,o+z+n*.0022],c)
    def hajt(p,ir,L,sz):
        n=max(3,int(L/.06));q=p.copy()
        for i in range(n):
            ir2=ir+rn.normal(0,.20);b=q+np.array([math.cos(ir2),math.sin(ir2),0])*L/n;szar(q,b,(.0085 if sz==0 else .0042)*(1-.6*i/n))
            if faj<3:
                if rn.random()<(.62 if sz else .5): # gömbölyű virágcsomó: a széle és az alja sötétebb, közepe világos
                    g=q+(b-q)*rn.random()+np.r_[rn.normal(0,.012,2),0]
                    for k in range(8):o=rn.normal(0,.020,2);e=min(1.,math.hypot(*o)/.040);virag(g+np.r_[o,0],rn.uniform(.024,.034),(1.04-.50*e)*(1+.10*(o[1]-o[0])/.03))
            elif sz or i>n*.4:tu(b,ir2,.085)
            if sz<2 and i>0-sz:
                for sg in(-1,1):
                    if rn.random()<(.74 if faj<3 else .62):hajt(b,ir2+sg*rn.uniform(.5,1.1),L*(.62 if sz==0 else .50)*(1-.55*i/n)*rn.uniform(.75,1.15),sz+1)
            q=b
    hajt(np.array([0.,.5,0]),0,.80,0);return V,F,C
def agak():
    f.uj(1024,1024,40);m=f.anyag(None,.05)
    for i in range(4):
        v,t,c=ag(np.random.default_rng(60+i),i);v=np.array(v);v[:,1]=np.clip(v[:,1],.012,.988);v[:,0]=np.clip(v[:,0],0,.988);T=[[q[0],q[j],q[j+1]] for q in t for j in range(1,len(q)-1)];f.halo("a",v+[i%2,1-i//2,0],np.array(T),None,np.array(c),m)
    f.kam(1,1,5,(0,0,0),2);f.ment(M+"/sag.png");f.telit(M+"/sag.png",KI+"/tex/n-szakura-ag.webp",88)
def fa(fj,rn):
    """fj 0,1: szétterülő világos szakura; 2: élénk, magasabb; 3: japán fenyő felhő alakú lombpárnákkal"""
    P,N,U,T=[],[],[],[];fe=fj==3
    def negy(p,n,u,t):
        i=len(P);P.extend(p);N.extend(n);U.extend(u);T.extend([[a+i for a in q] for q in t])
    def rud(a,b,r0,r1,g=6):
        a,b=np.array(a,float),np.array(b,float);d=(b-a)/np.linalg.norm(b-a);x=np.cross(d,[0,0,1.]) if abs(d[2])<.9 else np.cross(d,[1.,0,0]);x/=np.linalg.norm(x);y=np.cross(d,x);p=[];n=[];u=[]
        for o,r in((a,r0),(b,r1)):
            for k in range(g+1):q=2*math.pi*k/g;w=x*math.cos(q)+y*math.sin(q);p.append(o+w*r);n.append(w);u.append([-1,k/g*.12])
        negy(p,n,u,[[k,g+1+k,k+1] for k in range(g)]+[[k+1,g+1+k,g+2+k] for k in range(g)])
    cso=[];cs=np.array([0,.60,0]);RR=np.array([.60,.36,.60]) if not fe else np.array([.42,.40,.42])
    if not fe: # göcsörtös törzs, 5-6 szétterülő vázág, ívben hajló végek
        def csov(K,g): # összefüggő, kétszer görbült cső: K = [(pont, sugár)]
            p=[];n=[];u=[];x=np.array([1.,0,0])
            for i,(o,r) in enumerate(K):
                d=K[min(i+1,len(K)-1)][0]-K[max(i-1,0)][0];d/=np.linalg.norm(d)+1e-9;x=x-d*np.dot(x,d);x/=np.linalg.norm(x)+1e-9;y=np.cross(d,x)
                for k in range(g+1):
                    q=2*math.pi*k/g;w=x*math.cos(q)+y*math.sin(q);bu=1+.13*math.sin(k%g*2.4+i*1.1)*(1 if r>.014 else .3);p.append(o+w*r*bu);n.append(w);u.append([-1,k/g*.12])
            negy(p,n,u,[t for i in range(len(K)-1) for k in range(g) for t in([i*(g+1)+k,(i+1)*(g+1)+k,i*(g+1)+k+1],[i*(g+1)+k+1,(i+1)*(g+1)+k,(i+1)*(g+1)+k+1])])
        tz=.17+.03*fj;do=np.array([rn.normal(0,.02),0,rn.normal(0,.02)]);Q=lambda y:np.array([do[0]*(y/tz)**1.5+.010*math.sin(y*23+fj),y,do[2]*(y/tz)**1.5+.010*math.cos(y*19)])
        csov([(Q(-.03),.066),(Q(0.),.052),(Q(.03),.040),(Q(tz*.5),.034),(Q(tz*.85),.035),(Q(tz*1.12),.024),(Q(tz*1.3),.004)],9);na=5+fj%2
        for i in range(na):
            a=i*2*math.pi/na+rn.normal(0,.22);hossz=rn.uniform(.46,.60)*(.9 if fj==2 else 1);em=rn.uniform(.36,.52)*(1.15 if fj==2 else 1);d=np.array([math.cos(a),0,math.sin(a)]);o=np.array([-d[2],0,d[0]]);kez=tz*rn.uniform(.62,1.02);fr=rn.uniform(0,6);r0=rn.uniform(.020,.026)
            H=lambda t:Q(kez)+d*hossz*(t**1.15)+[0,(em+tz-kez)*math.sin(t*1.9)*1.02,0]+o*.030*math.sin(t*5+fr)*t+np.array([0,.012*math.sin(t*9+fr),0])*t
            csov([(H(t),r0*(1-t)**.75*(1.25-.25*min(1,t*5))+.0022) for t in(0,.09,.2,.32,.46,.62,.80,1.)],7)
            for q in(2,3,4):
                t=q/4;b=H(t);r=r0*(1-t)**.75+.003;cso.append((b+[0,.03,0],rn.uniform(.115,.165)))
                for sg in(-1,1):e=b+o*sg*rn.uniform(.12,.20)+[0,rn.uniform(-.05,.09),0];g0=H(t-.14);csov([(g0,r*.75),((g0+e)/2+[0,.018,0],r*.5),(e,.002)],4);cso.append((e,rn.uniform(.10,.145)))
        for i in range(7):a=i*.9;q=rn.uniform(.05,.30);cso.append((np.array([math.cos(a)*q,rn.uniform(.70,.86),math.sin(a)*q]),rn.uniform(.11,.16)))
    else:
        p=np.array([0,-.03,0.]);r=.040;K=[p]
        for q in range(1,7):b=np.array([.09*math.sin(q*1.4)*(1 if q<6 else .6),q*.150,.07*math.cos(q*1.9)-.07]);rud(p,b,r,r*.80,7);r*=.80;p=b;K.append(b)
        for q in range(2,7):
            for i in range(3 if q<6 else 1):
                a=q*2.2+i*2.1+rn.normal(0,.2);l=(.40-.050*q)*rn.uniform(.8,1.2)+.05 if q<6 else 0;e=K[q]+np.array([math.cos(a)*l,.03,math.sin(a)*l]);l and rud(K[q],e,.014,.007,5);cso.append((e+[0,.02,0],rn.uniform(.105,.150)))
    for p,r in cso:
        db=34 if not fe else 26
        for j in range(db):
            y=1-2*(j+.5)/db;a=j*2.39996+rn.uniform(0,6);q=math.sqrt(max(0,1-y*y));lap_=.85 if not fe else .42;d=np.array([math.cos(a)*q,y*lap_,math.sin(a)*q])
            if fe and y<-.35:continue
            e=np.cross(d,[0,1,0]);e/=np.linalg.norm(e)+1e-6;fel=np.cross(e,d);w=rn.uniform(-1.,1.);h=fel*rn.uniform(-.6,.6)+d*rn.uniform(.05,.6)+e*w
            if fe:h=np.array([math.cos(a),.25,math.sin(a)])
            h/=np.linalg.norm(h);o=np.cross(h,d+[1e-3,.02 if not fe else 1.,0]);o/=np.linalg.norm(o)+1e-6;L=r*(rn.uniform(.85,1.20) if not fe else rn.uniform(1.10,1.55));W=L*1.05;b=p+d*r*rn.uniform(.40,.95)-h*L*.45;c=(rn.integers(0,2) if fj<2 else fj);cx,cy=c%2*.5,(1-c//2)*.5;pp=[];nn=[];uu=[]
            for s in(0,.5,1):
                for t in(-1,1):
                    q3=b+h*L*s+o*t*W*.5+d*(.10*L*s*(1-s)*2-.10*L*s*s);pp.append(q3);v=(q3-cs)/RR;v=v/(np.linalg.norm(v)+1e-6)*.55+d*.70+np.array([0,.25,0]);nn.append(v/np.linalg.norm(v));uu.append([cx+.006+.488*s,cy+.006+.488*(.5+t*.5)])
            negy(pp,nn,uu,[a for i in(0,2) for a in([i,i+1,i+2],[i+1,i+3,i+2])])
    P=np.array(P,float);P[:,1]=np.where(P[:,1]>0,P[:,1]/P[:,1].max(),P[:,1]);return P,np.array(N,float),np.array(U,float),np.array(T,int)
def fak():
    L=[fa(i,np.random.default_rng(71+i)) for i in range(4)];fej=[];b=b"";g=lambda p:np.clip(p,-1.09,1.09)
    for p,n,u,t in L:
        n=n/np.linalg.norm(n,axis=1)[:,None];fej.append([len(p),t.size]);b+=np.round(g(p)*30000).astype("<i2").tobytes()+np.round(n*127).astype(np.int8).tobytes()+np.round(u*30000).astype("<i2").tobytes()+t.astype("<u2").tobytes()
    j=json.dumps(fej).encode();j+=b" "*(-len(j)%4);open(KI+"/props/uj/n_szakura.bin","wb").write(gzip.compress(len(j).to_bytes(4,"little")+j+b,9,mtime=0));print([(len(p),len(t),np.abs(p[:,[0,2]]).max().round(2)) for p,_,_,t in L])
    f.uj(2048,512,40);k=bpy.data.images.load(M+"/sag.png");m=f.anyag(k,.16);tm=f.anyag(None,.06)
    for i,(p,n,u,t) in enumerate(L): # a széles koronák a mezőbe szorítva: x fele akkora (a játék szélessége ezt visszaadja)
        q=.70 if i<3 else 1.;v=np.c_[p[:,0]*q+i+.5,p[:,2]*q,p[:,1]];tz=u[t[:,0],0]<0;f.halo("k",v,t[~tz],u,None,m);f.halo("t",v,t[tz],None,np.tile([.115,.080,.070],(len(v),1)),tm)
    f.kam(2,-6,.5,(math.pi/2,0,0),4);f.ment(M+"/sfa.png");f.telit(M+"/sfa.png",KI+"/tex/n-szakura-fa.webp",88)
if "ag" in _r:agak()
if "fa" in _r:fak()
