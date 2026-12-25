"""Grande Prêmio do Rio — esőerdei fák, virágzó ipê, pálma, valamint aljnövényzet: monstera, banán, páfrány, hibiszkusz.
Használat: python rio_fak.py <munkamappa> [ag|fa]  ->  assets/tex/r-ag.webp (8 mező), r-fa.webp (4 távoli kép), assets/props/uj/r_fak.bin (8 háló)
A helvetia_fak.py eljárása: valódi levélgeometria felülnézetből fényképezve, erre épülő kártyás hálók, végül távoli kép ugyanarról."""
import sys, os, math
ITT=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,ITT)
_r=sys.argv[2:] or ["ag","fa"];sys.argv=[sys.argv[0],sys.argv[1],"semmi"]
import dolomiti_fak as f
import numpy as np, bpy, json, gzip
M,KI=f.M,f.KI;A=np.array;pi=math.pi
class Rajz:
    def __init__(s,rn):s.V,s.F,s.C,s.rn=[],[],[],rn
    def lap(s,p,c,ce=None):
        i=len(s.V);s.V.extend(p);s.C.extend([c]*len(p) if ce is None else ce)
        for j in range(1,len(p)-1):s.F.append([i,i+j,i+j+1])
    def szar(s,a,b,w,c=(.13,.16,.07)):
        d=b-a;n=A([-d[1],d[0],0]);n/=np.linalg.norm(n)+1e-9;s.lap([a-n*w,a+n*w,b+n*w*.7,b-n*w*.7],A(c))
    def level(s,o,a,h,w,c,z=None,al=.45,ere=1.35,hajl=0.):
        """hegyes levél főérrel, két félfényű oldallal"""
        rn=s.rn;z=rn.uniform(0,.06) if z is None else z;n=7;K=[];q=A(o,float).copy();q[2]+=z;ir=a
        for i in range(n+1):
            t=i/n;K.append((q.copy(),w*math.sin(pi*min(1,t**al*.97+.03))**.8*(1-t**6)));ir+=hajl/n;q=q+A([math.cos(ir),math.sin(ir),0])*h/n
        for i in range(n):
            (p0,w0),(p1,w1)=K[i],K[i+1];d=p1-p0;m=A([-d[1],d[0],0]);m/=np.linalg.norm(m)+1e-9
            for sg,k in((1,1.),(-1,.80)):s.lap([p0,p0+m*sg*w0,p1+m*sg*w1,p1],c*k,[c*k*.85,c*k*1.05,c*k*1.05,c*k*.85])
            s.lap([p0-m*w*.045+[0,0,.004],p0+m*w*.045+[0,0,.004],p1+m*w*.03+[0,0,.004],p1-m*w*.03+[0,0,.004]],c*ere)
def ag(i,rn):
    R=Rajz(rn);u=rn.uniform
    if i in(0,1,7): # lombos gally: nagy fényes levelek / sűrű, keskeny levelek / hibiszkusz
        def hajt(p,ir,L,sz):
            n=max(3,int(L/.07));q=p.copy()
            for k in range(n):
                ir2=ir+rn.normal(0,.15);b=q+A([math.cos(ir2),math.sin(ir2),0])*L/n;R.szar(q,b,(.008 if sz==0 else .0038)*(1-.6*k/n),(.15,.13,.07))
                for _ in range(3 if sz else 1):
                    c=(A([.20,.44,.11]) if i==0 else A([.27,.50,.13]) if i==1 else A([.17,.40,.10]))*u(.55,1.35)*A([u(.8,1.25),1,u(.7,1.2)]);h=(u(.085,.135) if i==0 else u(.060,.095) if i==1 else u(.07,.105))
                    R.level(q+(b-q)*rn.random(),ir2+rn.choice([-1,1])*u(.3,1.3),h,h*(.24 if i==0 else .15 if i==1 else .33),c)
                if sz<2 and k>0-sz:
                    for sg in(-1,1):
                        if rn.random()<.72:hajt(b,ir2+sg*u(.5,1.05),L*(.62 if sz==0 else .5)*(1-.55*k/n)*u(.75,1.15),sz+1)
                q=b
            if i==7 and sz and rn.random()<.15: # piros hibiszkuszvirág sárga bibével
                a0=u(0,6.28);c=A([1.,.03,.05])*u(.9,1.15);h=u(.078,.10)
                for k in range(5):R.level(q,a0+k*1.2566,h,h*.46,c*u(.85,1.1),.07,.75,.7)
                R.szar(q+[0,0,.09],q+A([math.cos(a0),math.sin(a0),0])*h*1.05+[0,0,.09],.006,(.95,.72,.15))
        hajt(A([0.,.5,0]),0,.80,0)
    elif i==2: # ipê: gömbölyű virágcsokrok a csupasz ágon (semleges világos: a példány színe festi)
        def hajt(p,ir,L,sz):
            n=max(3,int(L/.06));q=p.copy()
            for k in range(n):
                ir2=ir+rn.normal(0,.2);b=q+A([math.cos(ir2),math.sin(ir2),0])*L/n;R.szar(q,b,(.009 if sz==0 else .005)*(1-.6*k/n),(.16,.12,.09))
                if sz and rn.random()<.8 or k>1:
                    g=b+A([rn.normal(0,.012),rn.normal(0,.012),0])
                    for _ in range(9):
                        o=g+A([*rn.normal(0,.022,2),u(.03,.07)]);c=A([.95,.95,.95])*u(.62,1.08);a0=u(0,6.28);h=u(.016,.026)
                        for j in range(5):R.level(o,a0+j*1.2566,h,h*.5,c*u(.85,1.1),0,.8,.8)
                if sz<2 and k>0-sz:
                    for sg in(-1,1):
                        if rn.random()<.6:hajt(b,ir2+sg*u(.5,1.),L*(.6 if sz==0 else .46)*(1-.6*k/n)*u(.7,1.15),sz+1)
                q=b
        hajt(A([0.,.5,0]),0,.80,0)
    elif i in(3,6): # pálmalevél / páfrány: szárnyas levél
        pf=i==6;L=.97;n=62 if not pf else 34
        for k in range(n):
            t=(k+.5)/n;x=t*L;y=.5+.0*t;R.szar(A([x-L/n*.6,y,0.]),A([x+L/n*.6,y,0.]),.011*(1-t*.85),(.34,.40,.14) if not pf else (.22,.30,.09))
            h=(.44*math.sin(pi*min(1,t*.86+.14))**.75+.03) if not pf else .40*math.sin(pi*min(1,t*.90+.08))**.9+.02
            for sg in(-1,1):
                a=sg*(1.02-.55*t+rn.normal(0,.035));c=(A([.25,.46,.12]) if not pf else A([.24,.50,.10]))*u(.65,1.25)*A([u(.85,1.2),1,u(.8,1.1)])
                if pf:
                    d=A([math.cos(a),math.sin(a),0]);
                    for j in range(9):
                        o=A([x,y,.01])+d*h*(j+.5)/9;w=h*.13*(1-j/10)
                        for g in(-1,1):R.level(o,a+g*1.15,w*1.25,w*.34,c*u(.85,1.15),.0,.6,1.1)
                else:R.level([x,y,.0],a,h*u(.88,1.05),.0085,c,u(0,.03),.35,1.2,-sg*u(0,.25))
    elif i==4: # monstera: szabdalt óriáslevelek
        for k,(x,y,a,h) in enumerate(((.10,.50,.95,.44),(.10,.50,-.95,.44),(.05,.5,.05,.52),(.46,.52,.62,.42),(.46,.48,-.62,.42),(.52,.5,0.,.46))):
            o=A([x,y,.02*k]);d=A([math.cos(a),math.sin(a),0]);m=A([-d[1],d[0],0]);c=A([.15,.41,.12])*u(.75,1.25);R.szar(A([0,.5,0.]),o,.007,(.20,.36,.12));bv=11
            for j in range(bv):
                t0,t1=j/bv,(j+.72)/bv;w=lambda t:h*.52*math.sin(pi*min(1,.18+t*.80))**.62;cc=c*u(.88,1.12)
                for sg,q in((1,1.),(-1,.80)):
                    e=.10*h;p=[o+d*h*t0,o+d*(h*t0+e*.2)+m*sg*w(t0)*.55,o+d*(h*t0+e)+m*sg*w(t0),o+d*(h*t1+e*1.15)+m*sg*w(t1)*.97,o+d*(h*t1+e*.25)+m*sg*w(t1)*.5,o+d*h*((j+1)/bv)];R.lap(p,None,[cc*q*.8,cc*q*.95,cc*q*1.12,cc*q*1.12,cc*q*.95,cc*q*.8])
                    R.szar(o+d*h*t0+[0,0,.004],o+d*(h*(t0+t1)/2+e*.8)+m*sg*w(t0)*.85+[0,0,.004],.0016,c*1.7)
            R.szar(o+[0,0,.006],o+d*h*1.02+[0,0,.006],.0045,c*1.8)
    elif i==5: # banánlevél, itt-ott beszakadva
        for y0,k0,h in((.5,1.,.97),):
            c=A([.30,.52,.13]);n=58
            for k in range(n):
                t=k/n;x=.06+t*.90;w=.215*math.sin(pi*min(1,.10+t*.88))**.62
                for sg,q in((1,1.),(-1,.82)):
                    if rn.random()<.07:continue
                    cc=c*q*u(.86,1.14);dx=.90/n;R.lap([[x,.5,0],[x+.035,.5+sg*w,.01],[x+.035+dx*.96,.5+sg*w*u(.96,1.02),.01],[x+dx,.5,0]],None,[cc*.8,cc*1.15,cc*1.15,cc*.8])
            R.szar(A([0,.5,.02]),A([.97,.5,.02]),.009,(.52,.62,.24))
    V=A(R.V,float);V[:,1]=np.clip(V[:,1],.012,.988);V[:,0]=np.clip(V[:,0],0,.988);return V,A(R.F),A(R.C,float)
def agak():
    f.uj(2048,1024,36);m=f.anyag(None,.05)
    for i in range(8):v,t,c=ag(i,np.random.default_rng(210+i));f.halo("a",v+[i%4,1-i//4,0],t,None,c,m)
    f.kam(2,1,5,(0,0,0),4);f.ment(M+"/rag.png");f.telit(M+"/rag.png",KI+"/tex/r-ag.webp",88)
class Halo:
    def __init__(s,rn):s.P,s.N,s.U,s.T,s.rn=[],[],[],[],rn
    def negy(s,p,n,u,t):i=len(s.P);s.P.extend(p);s.N.extend(n);s.U.extend(u);s.T.extend([[a+i for a in q] for q in t])
    def cso(s,K,g,gy=0.):
        p=[];n=[];u=[];x=A([1.,0,0])
        for i,(o,r) in enumerate(K):
            d=A(K[min(i+1,len(K)-1)][0],float)-A(K[max(i-1,0)][0],float);d/=np.linalg.norm(d)+1e-9;x=x-d*np.dot(x,d);x/=np.linalg.norm(x)+1e-9;y=np.cross(d,x)
            for k in range(g+1):q=2*pi*k/g;w=x*math.cos(q)+y*math.sin(q);p.append(A(o,float)+w*r*(1+gy*math.sin(k%g*2.4+i)));n.append(w);u.append([-1,k/g*.12])
        s.negy(p,n,u,[t for i in range(len(K)-1) for k in range(g) for t in([i*(g+1)+k,(i+1)*(g+1)+k,i*(g+1)+k+1],[i*(g+1)+k+1,(i+1)*(g+1)+k,(i+1)*(g+1)+k+1])])
    def kartya(s,b,h,o,L,W,c,cs=None,RR=None,lo=.10,ns=3,fe=.22,v0=0.,v1=1.):
        """c mező; b tő, h irány, o oldal; lo: lehajlás; ns szelet hosszában"""
        b,h,o=A(b,float),A(h,float),A(o,float);h/=np.linalg.norm(h);o-=h*np.dot(o,h);o/=np.linalg.norm(o)+1e-9;fel=np.cross(o,h);fel=fel if fel[1]>0 else -fel;cx,cy=c%4*.25,(1-c//4)*.5;pp=[];nn=[];uu=[]
        for i in range(ns):
            t=i/(ns-1)
            for k in(-1,1):
                q=b+h*L*t+o*k*W*.5-A([0,1,0])*lo*L*t*t;pp.append(q);n=fel*.6+A([0,fe,0])
                if cs is not None:v=(q-cs)/RR;n=v/(np.linalg.norm(v)+1e-6)*.75+fel*.45+A([0,fe,0])
                n=n+o*k*.2;nn.append(n/np.linalg.norm(n));uu.append([cx+.003+.244*t,cy+.006+.488*(v0+(v1-v0)*(.5+k*.5))])
        s.negy(pp,nn,uu,[a for i in range(ns-1) for a in([2*i,2*i+1,2*i+2],[2*i+1,2*i+3,2*i+2])])
    def pamacs(s,p,r,db,c,cs,RR,la=.8,mag=.16):
        rn=s.rn
        for j in range(db):
            y=1-2*(j+.5)/db;a=j*2.39996+rn.uniform(0,6);q=math.sqrt(max(0,1-y*y));d=A([math.cos(a)*q,y*la,math.sin(a)*q]);ki=(p+d*r-cs)/RR
            if np.dot(ki,ki)<mag:continue
            e=np.cross(d,[0,1,0]);e/=np.linalg.norm(e)+1e-6;fel=np.cross(e,d);h=fel*rn.uniform(-.9,.4)+d*rn.uniform(.05,.5)+e*rn.uniform(-1,1);h/=np.linalg.norm(h);L=r*rn.uniform(1.1,1.6);s.kartya(p+d*r*rn.uniform(.4,.95)-h*L*.45,h,np.cross(h,d),L,L*1.05,c() if callable(c) else c,cs,RR,.12)
    def ki(s):
        P=A(s.P,float);P[:,1]=np.where(P[:,1]>0,P[:,1]/P[:,1].max(),P[:,1]);return P,A(s.N,float),A(s.U,float),A(s.T,int)
def fa(i,rn):
    H=Halo(rn);u=rn.uniform
    if i==0: # magas, csupasz törzsű óriás ernyős koronával
        cs=A([0,.74,0]);RR=A([.40,.26,.40]);t=lambda y:A([.018*math.sin(y*7),y,.015*math.sin(y*5+1)]);H.cso([(t(y),r) for y,r in((-.03,.040),(.02,.028),(.12,.020),(.35,.017),(.60,.014))],8,.10)
        for k in range(26):
            q=math.sqrt((k+.5)/26);a=k*2.39996;p=cs+RR*A([math.cos(a)*q*.92,math.sqrt(1-q*q*.95)*u(.55,.95)-.35*q,math.sin(a)*q*.92]);H.pamacs(p,u(.10,.145),20,lambda:0 if rn.random()<.7 else 1,cs-[0,.1,0],RR,.6,.12)
            if k%3==0:H.cso([(t(.50+.08*rn.random()),.010),((t(.62)+p)/2-[0,.02,0],.007),(p,.003)],4)
    elif i==1: # tömött, több emeletes lomb, lelógó liánokkal
        cs=A([0,.58,0]);RR=A([.34,.43,.34]);t=lambda y:A([.02*math.sin(y*6+2),y,.02*math.sin(y*8)]);H.cso([(t(y),r) for y,r in((-.03,.046),(.03,.030),(.2,.022),(.5,.016),(.75,.008))],8,.12)
        for k in range(30):y=1-2*(k+.5)/30;a=k*2.39996+rn.normal(0,.3);q=math.sqrt(1-y*y);p=cs+RR*A([math.cos(a)*q,y*.92,math.sin(a)*q])*(u(.50,.80) if k%3 else u(.90,1.12));H.pamacs(p,u(.10,.17),17,lambda:1 if rn.random()<.6 else 0,cs,RR,.85,.16)
        for k in range(12):a=u(0,6.28);r=u(.12,.30);y=u(.34,.60);l=u(.18,.40);b=A([math.cos(a)*r,y,math.sin(a)*r]);H.cso([(b,.0022),(b-[.01,l*.5,.01],.0022),(b-[0,min(l,y-.02),0],.0018)],3)
    elif i==2: # ipê: elágazó törzs, virágfelhő
        cs=A([0,.64,0]);RR=A([.40,.33,.40]);H.cso([(A([0,-.03,0]),.032),(A([0,.05,0]),.022),(A([.01,.30,0]),.017)],7,.08)
        for k in range(24):
            q=math.sqrt((k+.5)/24);a=k*2.39996;p=cs+RR*A([math.cos(a)*q*.9,math.sqrt(1-q*q*.93)*u(.4,.95)-.3*q,math.sin(a)*q*.9]);H.pamacs(p,u(.085,.125),21,2,cs,RR,.8,.10)
            if k%2==0:H.cso([(A([.01,.28+.02*(k%5),0]),.010),((A([.01,.34,0])+p)/2,.007),(p,.003)],4)
    elif i==3: # kókuszpálma: karcsú, enyhén hajló törzs, 22 ívelt levél, kókuszok
        t=lambda y:A([.055*y*y,y,.02*math.sin(y*3)]);H.cso([(t(y),r) for y,r in((-.03,.026),(.02,.021),(.10,.0155),(.35,.0135),(.60,.012),(.80,.0115),(.835,.017))],8);te=t(.835)
        for k in range(23):
            e=(k+.5)/23;a=k*2.39996+rn.normal(0,.12);el=1.15-1.75*e**.9;h=A([math.cos(a)*math.cos(el),math.sin(el),math.sin(a)*math.cos(el)]);L=.285*u(.88,1.1);o=A([-math.sin(a),.0,math.cos(a)])
            for sg in(-1,1): # a levél két fele V alakban lóg
                q=o*sg*.9-A([0,.42,0]);b=te;hh=h;n=5;pp=[];nn=[];uu=[];lo=.34+.25*(1-abs(el))
                for j in range(n):
                    s=j/(n-1);c=b+hh*L*s-A([0,1,0])*lo*L*s*s
                    for m_ in(0,1):pp.append(c+q*m_*L*.185);v=A([hh[0],.9,hh[2]])*.6+o*sg*.4;nn.append(v/np.linalg.norm(v));uu.append([.75+.003+.244*s,.5+.006+.488*(.5+sg*.5*m_)])
                H.negy(pp,nn,uu,[x for j in range(n-1) for x in([2*j,2*j+1,2*j+2],[2*j+1,2*j+3,2*j+2])])
        for k in range(7):a=k*.9;p=te+A([math.cos(a)*.022,-.018-.008*(k%2),math.sin(a)*.022]);H.cso([(p+[0,.011,0],.002),(p+[0,.004,0],.0105),(p-[0,.006,0],.010),(p-[0,.012,0],.002)],5)
    elif i==4: # monstera-bokor
        for k in range(13):a=k*2.39996;e=k/13;el=1.15-.85*e;H.kartya([math.cos(a)*.03,.0,math.sin(a)*.03],[math.cos(a)*math.cos(el),math.sin(el),math.sin(a)*math.cos(el)],[-math.sin(a),0,math.cos(a)],u(.75,1.0),u(.62,.80),4,None,None,.30,4,.5)
    elif i==5: # banáncsokor
        for q in range(3):
            x,z=(.0,.0) if q==0 else (.16*math.cos(q*2.4),.16*math.sin(q*2.4));hh=1. if q==0 else .72;H.cso([(A([x,-.03,z]),.036),(A([x,.42*hh,z]),.022)],6)
            for k in range(8 if q==0 else 6):a=k*2.39996+q;e=k/8;el=1.35-1.0*e;H.kartya([x,.40*hh,z],[math.cos(a)*math.cos(el),math.sin(el),math.sin(a)*math.cos(el)],[-math.sin(a),0,math.cos(a)],u(.52,.66)*hh,.30*hh,5,None,None,.45,5,.5,.22,.78)
    elif i==6: # páfrány
        for k in range(15):a=k*2.39996;e=k/15;el=1.05-.75*e;H.kartya([0,0,0],[math.cos(a)*math.cos(el),math.sin(el),math.sin(a)*math.cos(el)],[-math.sin(a),0,math.cos(a)],u(.85,1.05),.52,6,None,None,.42,5,.5)
    else: # hibiszkuszbokor
        cs=A([0,.45,0]);RR=A([.52,.50,.52])
        for k in range(16):y=1-1.6*(k+.5)/16;a=k*2.39996;q=math.sqrt(max(0,1-y*y));H.pamacs(cs+RR*A([math.cos(a)*q,y*.85,math.sin(a)*q])*.62,u(.20,.27),13,7,cs,RR,.9,.18)
    P,N,U,T=H.ki();m=np.abs(P).max()
    if m>1.08:P=P*1.08/m
    return P,N,U,T
def fak():
    L=[fa(i,np.random.default_rng(331+i)) for i in range(8)];fej=[];b=b""
    for p,n,u,t in L:
        n=n/np.linalg.norm(n,axis=1)[:,None];fej.append([len(p),t.size]);b+=np.round(p*30000).astype("<i2").tobytes()+np.round(n*127).astype(np.int8).tobytes()+np.round(u*30000).astype("<i2").tobytes()+t.astype("<u2").tobytes()
    j=json.dumps(fej).encode();j+=b" "*(-len(j)%4);open(KI+"/props/uj/r_fak.bin","wb").write(gzip.compress(len(j).to_bytes(4,"little")+j+b,9,mtime=0));print([(len(p),len(t),np.abs(p[:,[0,2]]).max().round(2)) for p,_,_,t in L])
    def kepez(K,nev,telit=None):
        n=len(K);f.uj(512*n,512,40);k=bpy.data.images.load(M+"/rag.png");m=f.anyag(k,.14);tm=f.anyag(None,.06)
        for i,(p,_,u,t) in enumerate(K):
            v=np.c_[p[:,0]+i+.5,p[:,2],p[:,1]];tz=u[t[:,0],0]<0;f.halo("k",v,t[~tz],u,None,m)
            if tz.any():f.halo("t",v,t[tz],None,np.tile([.26,.22,.17],(len(v),1)),tm)
        f.kam(n/2,-6,.5,(pi/2,0,0),n);f.ment(M+"/"+nev+".png")
        if telit:f.telit(M+"/"+nev+".png",KI+"/tex/"+telit,88)
    kepez(L[:4],"rfa","r-fa.webp");kepez([(p*[.5,.9,.5],n,u,t) for p,n,u,t in L[4:]],"rbokor")
if "ag" in _r:agak()
if "fa" in _r:fak()
