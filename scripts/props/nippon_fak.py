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
        a0=rn.uniform(0,6.28);bi=rn.random();alap=(np.array([1.0,.60,.73]) if faj<2 else np.array([1.0,.41,.60]))*rn.uniform(.86,1.08)*ar*np.array([1,rn.uniform(.88,1.06),rn.uniform(.92,1.05)]);dl=rn.uniform(.55,1.);z=o[2]+rn.uniform(.02,.05)+.05*ar
        for k in range(5):
            a=a0+k*1.2566;d=np.array([math.cos(a),math.sin(a)*dl,0]);n=np.array([-d[1],d[0],0]);q=lambda t,s,e=0:np.array([o[0],o[1],z+e])+d*h*t+n*h*s
            lap([q(.05,0),q(.45,.30,.004),q(.88,.24,.008),q(.82,0,.006),q(.88,-.24,.008),q(.45,-.30,.004)],alap*(.86+.2*rn.random()));lap([q(.03,0,.011),q(.30,.07,.011),q(.36,0,.011),q(.30,-.07,.011)],alap*np.array([.92,.42,.58]))
    def tu(o,a,h):
        for k in range(34):
            b=a+rn.normal(0,.95);d=np.array([math.cos(b),math.sin(b),0]);n=np.array([-d[1],d[0],0]);l=h*rn.uniform(.7,1.1);z=np.array([0,0,rn.uniform(0,.05)]);c=np.array([.135,.255,.105])*rn.uniform(.6,1.35);lap([o+z-n*.0022,o+z+d*l,o+z+n*.0022],c)
    def hajt(p,ir,L,sz):
        n=max(3,int(L/.055));q=p.copy()
        for i in range(n):
            ir2=ir+rn.normal(0,.17)+(.10*math.sin(i*.9) if faj<3 else 0);b=q+np.array([math.cos(ir2),math.sin(ir2),0])*L/n;szar(q,b,(.0095 if sz==0 else .0050)*(1-.6*i/n))
            if faj<3:
                if sz or i>1: # külön ülő virágcsomók, köztük látszik a vessző és az ég
                    if rn.random()<(.62 if sz else .40):
                        sg=rn.choice([-1,1]);g=b+np.array([-math.sin(ir2),math.cos(ir2),0])*sg*rn.uniform(.008,.030);ar=rn.uniform(.62,1.12)
                        for k in range(rn.integers(5,9)):o=rn.normal(0,.019,2);e=min(1.,math.hypot(*o)/.040);virag(g+np.r_[o,0],rn.uniform(.021,.032),ar*(1.06-.42*e)*(1+.16*o[1]/.03))
                    if rn.random()<.22:lap([b+[-.004,0,.02],b+[.012,.010,.02],b+[.030,.004,.02],b+[.012,-.006,.02]],np.array([.36,.17,.09])*rn.uniform(.7,1.2)) # bronzos fiatal levél
            elif sz or i>n*.4:tu(b,ir2,.085)
            if sz<2 and i>0-sz:
                for sg in(-1,1):
                    if rn.random()<(.40 if faj<3 else .62):hajt(b,ir2+sg*rn.uniform(.45,1.0),L*(.60 if sz==0 else .46)*(1-.60*i/n)*rn.uniform(.7,1.15),sz+1)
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
    def csov(K,g): # összefüggő, kétszer görbült cső: K = [(pont, sugár)]
        p=[];n=[];u=[];x=np.array([1.,0,0])
        for i,(o,r) in enumerate(K):
            d=K[min(i+1,len(K)-1)][0]-K[max(i-1,0)][0];d/=np.linalg.norm(d)+1e-9;x=x-d*np.dot(x,d);x/=np.linalg.norm(x)+1e-9;y=np.cross(d,x)
            for k in range(g+1):
                q=2*math.pi*k/g;w=x*math.cos(q)+y*math.sin(q);bu=1+.13*math.sin(k%g*2.4+i*1.1)*(1 if r>.014 else .3);p.append(o+w*r*bu);n.append(w);u.append([-1,k/g*.12])
        negy(p,n,u,[t for i in range(len(K)-1) for k in range(g) for t in([i*(g+1)+k,(i+1)*(g+1)+k,i*(g+1)+k+1],[i*(g+1)+k+1,(i+1)*(g+1)+k,(i+1)*(g+1)+k+1])])
    if not fe: # göcsörtös törzs, 5-6 szétterülő vázág, ívben hajló végek
        R0=.62 if fj<2 else .54;kp=[];nk=27 # lombpamacsok: lapos felhők a kupola héján, köztük átlátni
        for i in range(nk):
            q=math.sqrt((i+.6)/nk);a=i*2.39996+rn.normal(0,.25);fs=.44+.50*math.sqrt(max(0,1-(q*.98)**2));y=fs*rn.uniform(.93,1.02) if i%3 else fs*.72+.06;kp.append((np.array([math.cos(a)*q*R0*.93,y-.05*q,math.sin(a)*q*R0*.93]),rn.uniform(.085,.125)))
        V=[];
        for k,(c0,r) in enumerate(kp):
            d=rn.normal(0,1,(46,3));d/=np.linalg.norm(d,axis=1)[:,None];d*=rn.random((46,1))**.4*r*np.array([1.15,.60,1.15]);V.append(c0+d)
        V=np.concatenate(V);D=.022;tz=(.20,.17,.23)[fj];X=[np.array([0,-.03,0.])];sz_=[-1]
        for y in np.arange(0,tz+.001,D):X.append(np.array([.022*math.sin(y*17+fj*2),y,.020*math.sin(y*13+fj)]));sz_.append(len(X)-2)
        ind=len(X)-1;na=4+fj%2+(fj==0) # néhány vastag vázág különböző magasságból, íves kiindulással
        for i in range(na):
            a=i*2*math.pi/na+rn.normal(0,.25);e=ind-rn.integers(0,4);el=X[e];di=np.array([math.cos(a)*.75,.72,math.sin(a)*.75])
            for j in range(7+i%3):di=di+rn.normal(0,.10,3)+np.array([math.cos(a)*.07,-.03,math.sin(a)*.07]);di/=np.linalg.norm(di);el=el+di*D*1.15;X.append(el);sz_.append(e if j==0 else len(X)-2)
        el_=np.ones(len(V),bool)
        for it in range(90):
            XA=np.array(X);W=V[el_]
            if len(W)<12:break
            dd=np.linalg.norm(W[:,None]-XA[None,4:],axis=2);kz=dd.argmin(1)+4;uj_={}
            for i,k in enumerate(kz):v=W[i]-XA[k];uj_.setdefault(k,[]).append(v/np.linalg.norm(v))
            for k,vs in uj_.items():
                m=np.sum(vs,0)+rn.normal(0,.22,3);m/=np.linalg.norm(m)+1e-9;el2=XA[sz_[k]] if sz_[k]>=0 else XA[k]-[0,1,0];reg=XA[k]-el2;reg/=np.linalg.norm(reg)+1e-9;m=m*.62+reg*.42;m/=np.linalg.norm(m);X.append(XA[k]+m*D);sz_.append(k)
            XA=np.array(X);iv=np.where(el_)[0];md=np.linalg.norm(V[iv][:,None]-XA[None],axis=2).min(1);el_[iv[md<D*1.25]]=False
        X=np.array(X);n_=len(X);gy=[[] for _ in range(n_)];rs=np.zeros(n_)
        for i in range(1,n_):gy[sz_[i]].append(i)
        for i in range(n_-1,-1,-1):rs[i]=max(.00175,sum(rs[j]**2.35 for j in gy[i])**(1/2.35)) if gy[i] else .00175
        rs*=.040/rs[2];rs=np.maximum(rs,.0014)
        def lanc(i0): # láncok: a legvastagabb gyerek folytatja, a többi új cső
            K=[];
            if sz_[i0]>=0:K.append((X[sz_[i0]],min(rs[sz_[i0]]*.8,rs[i0]*1.35)))
            i=i0;tov=[]
            while True:
                K.append((X[i],rs[i]))
                if not gy[i]:break
                g=sorted(gy[i],key=lambda j:-rs[j]);tov+=g[1:];i=g[0]
            r=K[1][1] if len(K)>1 else 0
            if r>.0024:
                lep=1 if r>.012 else 2;K2=K[::lep];K2=K2 if K2[-1][0] is K[-1][0] else K2+[K[-1]]
                if len(K2)>1:csov([(p,q*(1.75 if y<.004 else 1.25 if y<.03 else 1) if i0==0 else q) for p,q in K2 for y in[p[1]]],9 if r>.02 else 5 if r>.007 else 3)
            for j in tov:lanc(j)
        lanc(0)
        veg=[i for i in range(5,n_) if rs[i]<.0052 and (not gy[i] or rn.random()<.46)] # virágos hajtások a vékony ágakon
        rn.shuffle(veg);print("vaz",n_,"hajtas",len(veg))
        for i in veg[:1250]:
            d=X[i]-X[sz_[i]];d/=np.linalg.norm(d)+1e-9;v=(X[i]-cs)/RR;v/=np.linalg.norm(v)+1e-6;h=d*.75+v*.35+rn.normal(0,.48,3)+[0,.05,0];h/=np.linalg.norm(h);w=v*.8+rn.normal(0,.50,3)+[0,.75,0];o=np.cross(h,w);o/=np.linalg.norm(o)+1e-6;fel=np.cross(o,h);L=rn.uniform(.105,.165);W=L*.92;b=X[i]-h*L*.12;c=rn.integers(0,2) if fj<2 else 2;cx,cy=c%2*.5,(1-c//2)*.5;pp=[];nn=[];uu=[];sg=rn.choice([-1,1])
            for s in(0,.5,1):
                for t in(-1,1):
                    q3=b+h*L*s+o*t*W*.5+fel*L*(.16*4*s*(1-s)*.5-.12*s*s);pp.append(q3);nv=v*.60+fel*.45+np.array([0,.22,0])+o*t*.18;nn.append(nv/np.linalg.norm(nv));uu.append([cx+.006+.488*s,cy+.006+.488*(.5+sg*t*.5)])
            negy(pp,nn,uu,[a for i2 in(0,2) for a in([i2,i2+1,i2+2],[i2+1,i2+3,i2+2])])
    else:
        PT=lambda y:np.array([.13*math.sin(y*5.2)*(1-.35*y)+.02*math.sin(y*17),y,.10*math.sin(y*4.1+1.)*(1-.4*y)-.084]);csov([(PT(y),(.050 if y<0 else .036*(1-y)**.8+.004)) for y in(-.03,.03,.12,.22,.33,.44,.55,.66,.77,.88,.94)],9)
        for q in range(15): # szélnyírta fenyő: ívelt ágak, a végükön lapos tűpárnák
            y=.30+.62*(q/14)**.9;a=q*2.39996+rn.normal(0,.2);l=(.44*(1-y)**.6+.05)*rn.uniform(.75,1.15);o=PT(y);d=np.array([math.cos(a),0,math.sin(a)]);H=lambda t:o+d*l*t+[0,.05*math.sin(t*3.1)+.03*t,0];csov([(H(t),.013*(1-t*.75)*(1.25-y)) for t in(0,.25,.5,.75,1.)],5)
            for t,rr in((.98,.115),(.58,.090)):e=H(t);cso.append((e+[rn.normal(0,.02),.018,rn.normal(0,.02)],rr*rn.uniform(.85,1.15)))
        cso.append((PT(.95)+[0,.015,0],.12))
    for p,r in cso:
        db=30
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
    f.uj(2048,512,40);k=bpy.data.images.load(M+"/sag.png");m=f.anyag(k,.07);tm=f.anyag(None,.06)
    for i,(p,n,u,t) in enumerate(L): # a széles koronák a mezőbe szorítva: x fele akkora (a játék szélessége ezt visszaadja)
        q=.70 if i<3 else 1.;v=np.c_[p[:,0]*q+i+.5,p[:,2]*q,p[:,1]];tz=u[t[:,0],0]<0;f.halo("k",v,t[~tz],u,None,m);f.halo("t",v,t[tz],None,np.tile([.115,.080,.070],(len(v),1)),tm)
    f.kam(2,-6,.5,(math.pi/2,0,0),4);f.ment(M+"/sfa.png");f.telit(M+"/sfa.png",KI+"/tex/n-szakura-fa.webp",88)
if "ag" in _r:agak()
if "fa" in _r:fak()
