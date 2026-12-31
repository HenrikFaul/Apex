"""Grande Prêmio do Rio — esőerdei fák, virágzó ipê, pálma, valamint aljnövényzet: monstera, banán, páfrány, hibiszkusz.
Használat: python rio_fak.py <munkamappa> [ag|fa|tv]  ->  assets/tex/r-ag.webp (8 mező), r-fa.webp (4 távoli kép), assets/props/uj/r_fak.bin (8 háló)
A helvetia_fak.py eljárása: valódi levélgeometria felülnézetből fényképezve, erre épülő kártyás hálók, végül távoli kép ugyanarról."""
import sys, os, math
ITT=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,ITT)
_r=sys.argv[2:] or ["ag","fa","tv"];sys.argv=[sys.argv[0],sys.argv[1],"semmi"]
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
    if i in(0,1,2,7): # kerek levélcsomó szemből: a levelek a közepéből kifelé állnak, fölül világosabbak / ipê virágcsomó / hibiszkusz
        f1,f2,f3=u(0,6.28,3);hat=lambda a:.350+.024*np.sin(3*a+f1)+.024*np.sin(5*a+f2)+.030*np.sin(11*a+f3)+.028*np.sin(17*a+f1*2) # szabálytalan, de kerek körvonal: messziről nem olvad óriáslevéllé
        for k in range(18):a=u(0,6.28);R.szar(A([.5,.5,0]),A([.5+hat(a)*.7*math.cos(a),.5+hat(a)*.7*math.sin(a),0]),.0035,(.10,.09,.055))
        for k in range((1350,1900,1500,620)[(0,1,2,7).index(i)]):
            a=u(0,6.28);qm=hat(a);q=qm*rn.random()**.60*u(.86,1.14);z=.55*(1-(q/qm)**2)*u(.2,1)+u(0,.22)
            if np.sin(q*21+a*3+f1)*np.sin(q*17-a*4+f2)<-.48 and q>qm*.30:continue # rések a hajtások között
            o=A([.5+q*math.cos(a),.5+q*math.sin(a),z]);f0=.74+.42*z/.71+.10*q/qm*math.sin(a)
            if i==2:
                a0=u(0,6.28);h=u(.013,.020)
                for j in range(5):R.level(o,a0+j*1.2566,h,h*.52,A([.95,.93,.95])*min(1.,.30+.60*f0)*u(.70,1.10),0,.8,.85)
                continue
            h=u(.034,.054) if i==0 else u(.026,.042) if i==1 else u(.052,.076);c=(A([.150,.225,.062]) if i==0 else A([.180,.245,.070]) if i==1 else A([.120,.205,.060]))*f0*u(.62,1.28)*A([u(.84,1.24),1,u(.7,1.2)])
            if rn.random()<.012:c=A([.34,.27,.07])*u(.7,1.1)
            ir=A([math.cos(a)*(.35+q/qm),math.sin(a)*(.35+q/qm)-.55]);R.level(o,math.atan2(ir[1],ir[0])+rn.normal(0,.80),h,h*(.23 if i==0 else .17 if i==1 else .29),c)
        if i==7:
            for k in range(9):
                q=.33*math.sqrt(rn.random());a=u(0,6.28);a0=u(0,6.28);c=A([.80,.02,.03])*u(.9,1.15);h=u(.060,.078);q2=A([.5+q*math.cos(a),.5+q*math.sin(a),.95])
                for j in range(5):R.level(q2,a0+j*1.2566,h,h*.46,c*u(.85,1.1),.07,.75,.7)
                R.szar(q2+[0,0,.09],q2+A([math.cos(a0),math.sin(a0),0])*h*1.05+[0,0,.09],.004,(.95,.72,.15))
    elif i in(3,6): # pálmalevél / páfrány: szárnyas levél
        pf=i==6;L=.97;n=62 if not pf else 34
        for k in range(n):
            t=(k+.5)/n;x=t*L;y=.5+.0*t;R.szar(A([x-L/n*.6,y,0.]),A([x+L/n*.6,y,0.]),.011*(1-t*.85),(.34,.40,.14) if not pf else (.22,.30,.09))
            h=(.44*math.sin(pi*min(1,t*.86+.14))**.75+.03) if not pf else .40*math.sin(pi*min(1,t*.90+.08))**.9+.02
            for sg in(-1,1):
                a=sg*(1.02-.55*t+rn.normal(0,.035));c=(A([.20,.30,.085]) if not pf else A([.17,.30,.075]))*u(.65,1.25)*A([u(.85,1.2),1,u(.8,1.1)])
                if pf:
                    d=A([math.cos(a),math.sin(a),0]);
                    for j in range(9):
                        o=A([x,y,.01])+d*h*(j+.5)/9;w=h*.13*(1-j/10)
                        for g in(-1,1):R.level(o,a+g*1.15,w*1.25,w*.34,c*u(.85,1.15),.0,.6,1.1)
                else:R.level([x,y,.0],a,h*u(.88,1.05),.0085,c,u(0,.03),.35,1.2,-sg*u(0,.25))
    elif i==4: # monstera: szabdalt óriáslevelek
        for k,(x,y,a,h) in enumerate(((.10,.50,.95,.44),(.10,.50,-.95,.44),(.05,.5,.05,.52),(.46,.52,.62,.42),(.46,.48,-.62,.42),(.52,.5,0.,.46))):
            o=A([x,y,.02*k]);d=A([math.cos(a),math.sin(a),0]);m=A([-d[1],d[0],0]);c=A([.085,.235,.065])*u(.70,1.30);R.szar(A([0,.5,0.]),o,.007,(.20,.36,.12));bv=11
            for j in range(bv):
                t0,t1=j/bv,(j+.72)/bv;w=lambda t:h*.52*math.sin(pi*min(1,.18+t*.80))**.62;cc=c*u(.88,1.12)
                for sg,q in((1,1.),(-1,.80)):
                    e=.10*h;p=[o+d*h*t0,o+d*(h*t0+e*.2)+m*sg*w(t0)*.55,o+d*(h*t0+e)+m*sg*w(t0),o+d*(h*t1+e*1.15)+m*sg*w(t1)*.97,o+d*(h*t1+e*.25)+m*sg*w(t1)*.5,o+d*h*((j+1)/bv)];R.lap(p,None,[cc*q*.8,cc*q*.95,cc*q*1.12,cc*q*1.12,cc*q*.95,cc*q*.8])
                    R.szar(o+d*h*t0+[0,0,.004],o+d*(h*(t0+t1)/2+e*.8)+m*sg*w(t0)*.85+[0,0,.004],.0016,c*1.7)
            R.szar(o+[0,0,.006],o+d*h*1.02+[0,0,.006],.0045,c*1.8)
    elif i==5: # banánlevél, itt-ott beszakadva
        for y0,k0,h in((.5,1.,.97),):
            c=A([.215,.345,.085]);n=58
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
def terv(H,W,faj,rn):
    """koronaterv: gomolyok (hely, sugarak) és ágak (a, b, sugár a, sugár b); tő az origóban"""
    u=rn.uniform;ern=faj!="tomott";ly=.735 if faj=="oriás" else .63 if faj=="ipe" else .585;kr=A([W*.5,H*(.215 if faj=="oriás" else .30 if faj=="ipe" else .385),W*.5]);ko=A([0,H*ly,0]);n=24 if ern else 28;G=[];B=[];t=lambda y:A([.022*H*math.sin(y*6+W*9),y*H,.018*H*math.sin(y*5+1)]);vs=.021*H
    ys=[-.03,.02,.10,.25,.42,ly,min(.93,ly+.12)];rs=[1.9,1.25,1.,.88,.74,.50,.20]
    for k in range(len(ys)-1):B.append((t(ys[k]),t(ys[k+1]),vs*rs[k],vs*rs[k+1]))
    for k in range(n):
        y=1-1.45*(k+.5)/n if ern else 1-1.85*(k+.5)/n;a=k*2.39996+rn.normal(0,.55);q=math.sqrt(max(0,1-y*y));p=ko+kr*A([math.cos(a)*q,y,math.sin(a)*q])*u(.42,1.02);g=W*u(.095,.215)*(1. if ern else 1.10);G.append((p,A([g,g*u(.66,.88),g])))
        if k%3==0:h=max(.36 if ern else .22,min(ly,p[1]/H-u(.10,.20)));s=t(h);m=s*.45+p*.55+[0,-.012*H,0];B.append((s,m,vs*.46,vs*.28));B.append((m,p,vs*.28,vs*.10))
    return G,B,ko,kr
def fa(i,rn):
    H=Halo(rn);u=rn.uniform
    if i in(0,1,2,7): # levélcsomók: minden lap a csomó közepén áll, a játékban fordul a kamera felé; a normál hossza a takartság
        if i<3:G,B,ko,kr=terv(1,(.90,.80,.92)[i],("oriás","tomott","ipe")[i],np.random.default_rng(900+i))
        else:ko=A([0,.42,0]);kr=A([.46,.44,.46]);B=[];G=[(ko+kr*A([math.cos(k*2.4)*q,y,math.sin(k*2.4)*q])*.62,A([.21,.19,.21])) for k in range(7) for y in[1-1.5*(k+.5)/7] for q in[math.sqrt(1-y*y)]]
        for a,b,r0,r1 in B:H.cso([(a,r0),(b,r1)],7 if r0>.012 else 4,.08)
        for j,(p,RR) in enumerate(G):
            m=(15,14,14,7)[min(i,3)]
            for k in range(m):
                y=1-1.75*(k+.5)/m;a=k*2.39996+j;q=math.sqrt(1-y*y);d=A([math.cos(a)*q,y,math.sin(a)*q]);c=p+d*RR*u(.45,.98)+rn.normal(0,.012,3);be=min((np.linalg.norm((c-p2)/R2) for l,(p2,R2) in enumerate(G) if l!=j),default=2.);ki=(c-ko)/kr
                if be<.52:continue
                n=d/RR;n/=np.linalg.norm(n);l=ki/(np.linalg.norm(ki)+1e-6);n=n*.42+l*.62+[0,.16,0];n/=np.linalg.norm(n);ao=min(1,max(.42,.42+.30*min(1.2,np.linalg.norm(ki))+.17*d[1]+.16*min(1,be-.5)));cx,cy=(i%4*.25,(1-i//4)*.5)
                H.negy([c]*4,[n*ao]*4,[[cx+.003+.244*a_,cy+.006+.488*b_] for a_,b_ in((0,0),(1,0),(1,1),(0,1))],[[0,1,2],[0,2,3]])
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
    P,N,U,T=H.ki();m=np.abs(P).max()
    if i in(0,1,2,7):P=P*.935 # a csomók fele túlnyúlik a középpontokon
    if m>1.08:P=P*1.08/m
    return P,N,U,T
def fak():
    L=[fa(i,np.random.default_rng(331+i)) for i in range(8)];fej=[];b=b""
    for p,n,u,t in L:
        n=n/np.maximum(1,np.linalg.norm(n,axis=1))[:,None];fej.append([len(p),t.size]);b+=np.round(p*30000).astype("<i2").tobytes()+np.round(n*127).astype(np.int8).tobytes()+np.round(u*30000).astype("<i2").tobytes()+t.astype("<u2").tobytes()
    j=json.dumps(fej).encode();j+=b" "*(-len(j)%4);open(KI+"/props/uj/r_fak.bin","wb").write(gzip.compress(len(j).to_bytes(4,"little")+j+b,9,mtime=0));print([(len(p),len(t),np.abs(p[:,[0,2]]).max().round(2)) for p,_,_,t in L])
if "ag" in _r:agak()
def tavoli():
    """távoli képek valódi levelekből: 0 óriás, 1 tömött, 2 ipê, 3 pálma, 4 óriás b, 5 tömött b, 6-7 egybefüggő erdőfolt; r-fa.webp szín, r-fn.webp felületirány (x jobbra, y fel, z a néző felé)"""
    BV,BN,BC=[],[],[]
    def lap(p,n,h,w,c,rn): # levelek: p hely, n felületirány, h hossz
        m=len(p);d=rn.normal(size=(m,3));d-=n*(d*n).sum(1)[:,None]*.75;d/=np.linalg.norm(d,axis=1)[:,None];o=np.cross(n,d);o/=np.linalg.norm(o,axis=1)[:,None]+1e-6;h=h[:,None];q=np.stack([p-d*h*.5,p+o*h*w,p+d*h*.5,p-o*h*w],1);return q.reshape(-1,3),np.repeat(n,4,0),np.repeat(c,4,0)
    def gomb(c,R,db,h,sz,rn,ko,kr): # egy lombgomoly: a héjon sűrűbb levelek
        d=rn.normal(size=(db,3));d/=np.linalg.norm(d,axis=1)[:,None];d=d[d[:,1]>-.55];m=len(d);bu=1+.16*np.sin(d[:,0]*7+c[0]*40)*np.sin(d[:,1]*6+c[2]*30)+.10*np.sin(d[:,2]*13+c[1]*50);p=c+d*R*(bu*rn.uniform(.72,1.06,m))[:,None];n=d/R;n/=np.linalg.norm(n,axis=1)[:,None];k=(p-ko)/kr;k/=np.linalg.norm(k,axis=1)[:,None]+1e-6;n=n*.50+k*.55+rn.normal(0,.24,(m,3))+[0,.12,0];n/=np.linalg.norm(n,axis=1)[:,None]
        s=A(sz)*(rn.uniform(.62,1.32,m)*(.80+.34*np.clip(d[:,1],-1,1)))[:,None]*np.c_[rn.uniform(.84,1.22,m),np.ones(m),rn.uniform(.7,1.2,m)];return lap(p,n,h*rn.uniform(.7,1.3,m),.30,s,rn)
    def cso(a,b,r0,r1,c=(.34,.29,.23)):
        a,b=A(a,float),A(b,float);d=b-a;x=np.cross(d,[0,0,1.]);x/=np.linalg.norm(x)+1e-9;y=np.cross(d,x);y/=np.linalg.norm(y)+1e-9;v=[];n=[]
        for k in range(6):
            q0,q1=k*pi/3,(k+1)*pi/3
            for o,r,q in((a,r0,q0),(a,r0,q1),(b,r1,q1),(b,r1,q0)):w=x*math.cos(q)+y*math.sin(q);v.append(o+w*r);n.append(w)
        return A(v),A(n),np.tile(A(c)*(.8+.3*np.random.default_rng(int(abs(a[1])*999)).random()),(24,1))
    def fa_(o,H,W,faj,rn,suru=1.,sz=None,le=.016): # egy fa: o tő, H magasság, W koronaszélesség
        R=[];u=rn.uniform;o=A(o,float);sz=sz or {"oriás":(.150,.215,.062),"tomott":(.135,.215,.058),"ipe":(.90,.88,.90)}[faj];G,B,ko,kr=terv(H,W,faj,rn)
        for a,b,r0,r1 in B:R.append(cso(o+a,o+b,r0,r1,(.135,.108,.080)))
        for p,RR in G:R.append(gomb(o+p,RR,int(2900*suru*(RR[0]/(W*.15))**2),le*H,A(sz)*u(.80,1.22)*A([u(.88,1.16),1,u(.85,1.1)]) if faj!="ipe" else A(sz)*u(.86,1.08),rn,o+ko-[0,kr[1]*.4,0],kr))
        return R
    def be(i,R,sx=1.): # a sávba illeszt: x -.5..+.5, y 0..1
        v,n,c=[np.concatenate(q) for q in zip(*R)];v=v*[sx,1,1];v[:,1]*=.985/v[:,1].max();mx=np.abs(v[:,0]).max();v[:,0]*=min(1,.487/mx);print(i,len(v)//4,round(mx,2));m=(v[:,1]>-.01).reshape(-1,4).any(1).repeat(4);v[:,1]=np.maximum(v[:,1],.002);BV.append(v[m]+[i%4+.5,1-i//4,0]);BN.append(n[m]);BC.append(c[m])
    g=lambda k:np.random.default_rng(900+k)
    be(0,fa_([0,0,0],1,.90,"oriás",g(0)));be(1,fa_([0,0,0],1,.80,"tomott",g(1)));be(2,fa_([0,0,0],1,.92,"ipe",g(2),le=.013))
    P,N,U,T=fa(3,np.random.default_rng(334));N=N/np.linalg.norm(N,axis=1)[:,None]
    be(4,fa_([-.16,0,0],.98,.60,"oriás",g(4))+fa_([.20,0,-.1],.74,.52,"oriás",g(5),sz=(.185,.235,.075)));be(5,fa_([.10,0,0],1,.62,"tomott",g(6),sz=(.165,.225,.060))+fa_([-.22,0,.05],.66,.50,"tomott",g(7),sz=(.115,.205,.066)))
    for i in(6,7): # erdőfolt: 2 széles, 1 magas; hátul magasabb, a szélén elfogy
        rn=g(20+i);R=[];u=rn.uniform
        for k in range(24):
            z=-.55+1.1*(k//6)/3;x=((k%6)+.5)/6*1.9-.95+u(-.10,.10);H=(.60-.34*z)*u(.72,1.18)*(1-.62*abs(x)**3);f_=rn.random();s=(.150,.215,.062) if f_<.35 else (.195,.235,.070) if f_<.55 else (.112,.195,.060) if f_<.80 else (.225,.235,.115) if f_<.93 else ((.42,.30,.05) if i==6 else (.30,.19,.31));R+=fa_([x,0,z],H,u(.38,.56),"oriás" if rn.random()<.45 else "tomott",rn,.42,s,.019/max(.45,H)*.62)
        for k in range(26):x=u(-.93,.93);R.append(gomb(A([x,.10*(1-abs(x)**4),.62+u(-.1,.1)]),A([.16,.13,.12]),1500,.013,A([.120,.200,.055])*u(.7,1.25),rn,A([x,0,.3]),A([.4,.4,.4])))
        be(i,R,.5)
    v,n,c=[np.concatenate(q).astype(np.float32) for q in(BV,BN,BC)];q=np.arange(len(v)).reshape(-1,4);xf=lambda v:np.c_[v[:,0],-v[:,2],v[:,1]]
    def kep(sor,ut,szel,mp):
        f.uj(szel,szel//2,mp);ko=P*[.96,.985,.96]+[3.5,1,0];tz=U[T[:,0],0]<0;k=bpy.data.images.load(M+"/rag.png")
        if sor=="c":m=f.anyag(None,.16);f.halo("e",xf(v),q,None,c,m);f.halo("p",xf(ko),T[~tz],U,None,f.anyag(k,.14));f.halo("pt",xf(ko),T[tz],None,np.tile([.17,.14,.105],(len(P),1)),f.anyag(None,.06))
        else: # a felületirány színként
            nk=lambda n:(n+[0,0,.35])/np.linalg.norm(n+[0,0,.35],axis=1)[:,None]*.5+.5;m=f.anyag(None,0.);t=m.node_tree;[t.links.remove(l) for l in list(t.links) if l.to_socket.name=="Scale"];f.halo("e",xf(v),q,None,nk(n),m)
            pm=f.anyag(k,0.);t=pm.node_tree;[t.links.remove(l) for l in list(t.links) if l.to_socket.name=="Scale" or l.from_node.type=="TEX_IMAGE" and l.from_socket.name=="Color"];vc=t.nodes.new("ShaderNodeVertexColor");vc.layer_name="c";t.links.new(vc.outputs[0],[a for a in t.nodes if a.type=="VECT_MATH"][0].inputs[0]);f.halo("p",xf(ko),T[~tz],U,nk(N),pm);f.halo("pt",xf(ko),T[tz],None,nk(N),m)
        f.kam(2,-8,1,(pi/2,0,0),4);f.ment(ut)
    kep("c",M+"/rfa.png",2048,28);kep("n",M+"/rfn.png",1024,24);f.telit(M+"/rfa.png",KI+"/tex/r-fa.webp",86);f.telit(M+"/rfn.png",KI+"/tex/r-fn.webp",84)
if "fa" in _r:fak()
if "tv" in _r:tavoli()
