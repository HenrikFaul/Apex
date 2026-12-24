"""Grand Prix Helvetia — lombos fák: bükk (kerek, tömött korona) és nyír/kőris (karcsúbb, világosabb).
Használat: python helvetia_fak.py <munkamappa> [ag|fa]  ->  assets/tex/h-lomb-ag.webp, h-lomb-fa.webp, assets/props/uj/h_lomb.bin
1. ág: valódi levélgeometria felülnézetből fényképezve (4 mező: bükk a/b, nyír a/b)
2. fa: törzs, vázágak, gömbös lombcsomókra ültetett levélkártyák (magasság = 1); 3. távoli kép: ugyanez a modell oldalról, fánként egy nézet"""
import sys, os, math
ITT=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,ITT)
_r=sys.argv[2:] or ["ag","fa"];sys.argv=[sys.argv[0],sys.argv[1],"semmi"]
import dolomiti_fak as f
import numpy as np, bpy, json, gzip
M,KI=f.M,f.KI
def ag(rn,nyir): # leveles gally az 1x1-es mezőben, a tő balról
    V,F,C=[],[],[]
    def lap(p,c):
        i=len(V);V.extend(p);F.append([i,i+1,i+2,i+3]);C.extend([c]*4)
    def szar(a,b,w):
        d=b-a;n=np.array([-d[1],d[0],0]);n/=np.linalg.norm(n)+1e-9;lap([a-n*w,a+n*w,b+n*w*.7,b-n*w*.7],np.array([.20,.15,.10]) if not nyir else np.array([.34,.27,.22]))
    def level(o,a,h):
        d=np.array([math.cos(a),math.sin(a),0]);n=np.array([-d[1],d[0],0]);z=rn.uniform(0,.05);c=(np.array([.50,.74,.27]) if not nyir else np.array([.64,.80,.34]))*rn.uniform(.62,1.2)*np.array([rn.uniform(.88,1.14),1,rn.uniform(.8,1.2)]);w=h*(.31 if not nyir else .27);dz=rn.uniform(-.010,.010)
        k=lambda t,s,e=0:o+d*h*t+n*w*s+np.array([0,0,z+e]);lap([k(0,0),k(.32,1,dz),k(.70,.72,dz),k(1,0)],c);lap([k(0,0),k(1,0),k(.70,-.72,-dz),k(.32,-1,-dz)],c*.88)
    def hajt(p,ir,L,sz):
        n=max(3,int(L/.06));q=p.copy()
        for i in range(n):
            ir2=ir+rn.normal(0,.16);b=q+np.array([math.cos(ir2),math.sin(ir2),0])*L/n;szar(q,b,(.0075 if sz==0 else .0035)*(1-.7*i/n))
            for _ in range(3 if sz else 1):
                o=q+(b-q)*rn.random();level(o,ir2+rn.choice([-1,1])*rn.uniform(.35,1.35),rn.uniform(.050,.082)*(1 if not nyir else .82))
            if sz<2 and i>0-sz:
                for sg in(-1,1):
                    if rn.random()<.70:hajt(b,ir2+sg*rn.uniform(.5,1.05),L*(.62 if sz==0 else .50)*(1-.55*i/n)*rn.uniform(.75,1.15),sz+1)
            q=b
        level(q,ir,.08)
    hajt(np.array([0.,.5,0]),0,.80,0);return np.array(V),np.array(F),np.array(C)
def agak():
    f.uj(1024,1024,40);m=f.anyag(None,.05)
    for i in range(4):
        v,t,c=ag(np.random.default_rng(90+i),i>1);v[:,1]=np.clip(v[:,1],.012,.988);v[:,0]=np.clip(v[:,0],0,.988);f.halo("a",v+[i%2,1-i//2,0],t,None,c,m)
    f.kam(1,1,5,(0,0,0),2);f.ment(M+"/lag.png");f.telit(M+"/lag.png",KI+"/tex/h-lomb-ag.webp",88)
def fa(fj,rn):
    nyir=fj>1;P,N,U,T=[],[],[],[]
    def negy(p,n,u,t):
        i=len(P);P.extend(p);N.extend(n);U.extend(u);T.extend([[a+i for a in q] for q in t])
    def rud(a,b,r0,r1,g=6):
        a,b=np.array(a,float),np.array(b,float);d=(b-a)/np.linalg.norm(b-a);x=np.cross(d,[0,0,1.]) if abs(d[2])<.9 else np.cross(d,[1.,0,0]);x/=np.linalg.norm(x);y=np.cross(d,x);p=[];n=[];u=[]
        for o,r in((a,r0),(b,r1)):
            for k in range(g+1):
                q=2*math.pi*k/g;w=x*math.cos(q)+y*math.sin(q);p.append(o+w*r);n.append(w);u.append([-1,k/g*.12])
        negy(p,n,u,[[k,g+1+k,k+1] for k in range(g)]+[[k+1,g+1+k,g+2+k] for k in range(g)])
    tz=.30 if not nyir else .26;cs=np.array([0,.60 if not nyir else .59,0]);RR=np.array([.335,.385,.335]) if not nyir else np.array([.225,.405,.225]);r0=.021 if not nyir else .014
    rud([0,-.03,0],[.004,tz,.0],r0*1.25,r0*.8,7);rud([.004,tz,0],[.0,.80,.01],r0*.8,r0*.2,6)
    # lombcsomók a korona felületén és belsejében
    cso=[];k=0
    for i in range(21 if not nyir else 24):
        y=1-2*(i+.5)/(21 if not nyir else 24);a=i*2.39996+rn.normal(0,.25);q=math.sqrt(max(0,1-y*y));s=rn.uniform(.60,.80);p=cs+RR*np.array([math.cos(a)*q,y,math.sin(a)*q])*s;cso.append((p,rn.uniform(.115,.165) if not nyir else rn.uniform(.080,.120)))
    cso.append((cs+[0,.05,0],.17 if not nyir else .12))
    for p,r in cso[::2]:rud([0,min(p[1]-.10,.62) if p[1]>tz+.1 else tz*.92,0],p,r0*.36,r0*.12,4)
    for p,r in cso:
        db=(24 if not nyir else 19)
        for j in range(db):
            y=1-2*(j+.5)/db;a=j*2.39996+rn.uniform(0,6);q=math.sqrt(max(0,1-y*y));d=np.array([math.cos(a)*q,y*.9,math.sin(a)*q]);ki=p+d*r-cs
            if np.dot(ki/RR,ki/RR)<.18:continue
            # kártya: a csomó felületén, kifelé és lefelé hajló gally
            e=np.cross(d,[0,1,0]);e/=np.linalg.norm(e)+1e-6;fel=np.cross(e,d);w=rn.uniform(-1.,1.);h=(fel*rn.uniform(-.9,.35)+d*rn.uniform(.05,.50)+e*w);h/=np.linalg.norm(h);o=np.cross(h,d);o/=np.linalg.norm(o)+1e-6;L=r*rn.uniform(1.05,1.50);W=L*1.05;b=p+d*r*rn.uniform(.45,.95)-h*L*.45;c=(2 if nyir else 0)+rn.integers(0,2);cx,cy=c%2*.5,(1-c//2)*.5;pp=[];nn=[];uu=[]
            for s in(0,.5,1):
                for t in(-1,0,1):
                    q3=b+h*L*s+o*t*W*.5+d*(.10*L*(1-abs(t))-.10*L*s*s);pp.append(q3);v=(q3-cs)/RR;v=v/np.linalg.norm(v)*.75+d*.55+np.array([0,.22,0]);nn.append(v/np.linalg.norm(v));uu.append([cx+.006+.488*s,cy+.006+.488*(.5+t*.5)])
            negy(pp,nn,uu,[a for i in(0,3) for j2 in(0,1) for a in([i+j2,i+j2+1,i+j2+3],[i+j2+1,i+j2+4,i+j2+3])])
    P=np.array(P,float);P[:,1]=np.where(P[:,1]>0,P[:,1]/P[:,1].max(),P[:,1]);return P,np.array(N,float),np.array(U,float),np.array(T,int)
def fak():
    L=[fa(i,np.random.default_rng(31+i)) for i in range(4)];fej=[];b=b""
    for p,n,u,t in L:
        n=n/np.linalg.norm(n,axis=1)[:,None];fej.append([len(p),t.size]);b+=np.round(p*30000).astype("<i2").tobytes()+np.round(n*127).astype(np.int8).tobytes()+np.round(u*30000).astype("<i2").tobytes()+t.astype("<u2").tobytes()
    j=json.dumps(fej).encode();j+=b" "*(-len(j)%4);open(KI+"/props/uj/h_lomb.bin","wb").write(gzip.compress(len(j).to_bytes(4,"little")+j+b,9,mtime=0));print([(len(p),len(t),np.abs(p[:,0]).max().round(2)) for p,_,_,t in L])
    f.uj(2048,512,40);k=bpy.data.images.load(M+"/lag.png");m=f.anyag(k,.16);tm=f.anyag(None,.06)
    for i,(p,n,u,t) in enumerate(L):
        v=np.c_[p[:,0]+i+.5,p[:,2],p[:,1]];tz=u[t[:,0],0]<0;f.halo("k",v,t[~tz],u,None,m);f.halo("t",v,t[tz],None,np.tile([.20,.17,.14] if i<2 else [.55,.53,.48],(len(v),1)),tm)
    f.kam(2,-6,.5,(math.pi/2,0,0),4);f.ment(M+"/lfa.png");f.telit(M+"/lfa.png",KI+"/tex/h-lomb-fa.webp",88)
if "ag" in _r:agak()
if "fa" in _r:fak()
