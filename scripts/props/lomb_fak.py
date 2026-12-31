"""Európai fakészlet a valódi versenypályákhoz: tölgy, bükk, hárs, nyár, erdeifenyő, luc (két alak), bokor.
Használat: python lomb_fak.py <munkamappa> [ag|fa|tv]  ->  assets/tex/l-ag.webp (4 levélcsomó), l-fa.webp + l-fn.webp (8 távoli kép: szín, felületirány), assets/props/uj/l_fak.bin (8 háló)
A rio_fak.py eljárása: valódi levélgeometriából fényképezett levélcsomó, ebből álló közeli modell, és ugyanarról a fáról távoli kép. A luc a dolomiti_fak.py tűs ágkártyáiból áll."""
import sys, os, math
ITT=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,ITT)
_r=sys.argv[2:] or ["ag","fa","tv"];M=sys.argv[1];sys.argv=[sys.argv[0],M,"semmi"]
import rio_fak as r
import numpy as np, bpy, json, gzip
from PIL import Image
f=r.f;KI=f.KI;A=np.array;pi=math.pi
# ---------- levélcsomók: 0 tölgy, 1 bükk, 2 apró levél (nyár, hárs), 3 fenyőtű ----------
def ag(i,rn):
    R=r.Rajz(rn);u=rn.uniform;f1,f2,f3=u(0,6.28,3);hat=lambda a:.355+(.022 if i<3 else .055)*np.sin(3*a+f1)+(.022 if i<3 else .055)*np.sin(5*a+f2)+.030*np.sin(11*a+f3)+.030*np.sin(17*a+f1*2)
    for k in range(20):a=u(0,6.28);R.szar(A([.5,.5,0]),A([.5+hat(a)*.75*math.cos(a),.5+hat(a)*.75*math.sin(a),0]),.0035,(.105,.090,.062))
    if i==3: # hosszú tűk pamacsokban
        for k in range(120):
            a=u(0,6.28);qm=hat(a);q=qm*rn.random()**.60;z=.5*(1-(q/qm)**2)*u(.2,1);o=A([.5+q*math.cos(a),.5+q*math.sin(a),z]);f0=.42+.95*z/.5+.22*q/qm*math.sin(a);ir=math.atan2(math.sin(a)*(.35+q/qm)+.35,math.cos(a)*(.35+q/qm));c=A([.120,.180,.085])*f0*u(.75,1.25)
            R.szar(o-A([math.cos(ir),math.sin(ir),0])*.05,o,.0042,(.21,.14,.085))
            for j in range(30):b=ir+rn.normal(0,.85);h=u(.045,.082);R.szar(o+[0,0,.004*j/30],o+A([math.cos(b)*h,math.sin(b)*h,u(0,.03)]),.0021,c*u(.72,1.28)*A([u(.9,1.15),1,u(.8,1.2)]))
    else:
        for k in range((1750,1950,2700)[i]):
            a=u(0,6.28);qm=hat(a);q=qm*rn.random()**.60*u(.86,1.14);z=.55*(1-(q/qm)**2)*u(.2,1)+u(0,.22)
            if np.sin(q*21+a*3+f1)*np.sin(q*17-a*4+f2)<-.48 and q>qm*.30:continue  # rések a hajtások között
            o=A([.5+q*math.cos(a),.5+q*math.sin(a),z]);f0=.74+.42*z/.71+.10*q/qm*math.sin(a)
            h=(u(.027,.043),u(.026,.040),u(.020,.032))[i];c=A(((.128,.190,.056),(.142,.215,.058),(.158,.218,.072))[i])*f0*u(.60,1.30)*A([u(.84,1.24),1,u(.72,1.2)])
            if rn.random()<.012:c=A([.36,.30,.08])*u(.7,1.1)
            ir=A([math.cos(a)*(.35+q/qm),math.sin(a)*(.35+q/qm)-.45]);ir=math.atan2(ir[1],ir[0])+rn.normal(0,.85)
            R.level(o,ir,h,h*(.33,.31,.36)[i],c,None,(.78,.42,.30)[i])
    V=A(R.V,float);V[:,:2]=np.clip(V[:,:2],.012,.988);return V,A(R.F),A(R.C,float)
def agak():
    f.uj(2048,512,36);m=f.anyag(None,.05)
    for i in range(4):v,t,c=ag(i,np.random.default_rng(510+i));f.halo("a",v+[i,0,0],t,None,c,m)
    f.kam(2,.5,5,(0,0,0),4);f.ment(M+"/lag.png");f.telit(M+"/lag.png",KI+"/tex/l-ag.webp",88)
# ---------- koronatervek: magasság 1, tő az origóban ----------
#      korona közepe, sugarai, gomolyszám, gomolysugár (min, max), lapultság, törzs vége, törzsvastagság, ágmező
FAJ={0:(.560,(.42,.385,.42),66,(.044,.122),.86,.62,.024,0),1:(.550,(.335,.365,.335),92,(.050,.110),.95,.76,.0185,1),2:(.580,(.250,.385,.250),78,(.046,.094),1.05,.80,.0165,2),3:(.525,(.105,.465,.105),34,(.040,.068),1.5,.90,.0135,2),4:(.790,(.270,.185,.270),17,(.085,.145),.55,.86,.0145,3),7:(.44,(.52,.50,.52),13,(.20,.29),.9,0,0,2)}
SZIN={0:(.112,.170,.050),1:(.122,.192,.052),2:(.138,.200,.064),3:(.120,.178,.058),4:(.086,.136,.058),7:(.122,.176,.056)}
def terv(i,rn):
    cy,kr,n,(g0,g1),lap,tv,vs,_=FAJ[i];u=rn.uniform;agas=[];ko=A([0,cy,0]);kr=A(kr);G=[];B=[];haj=u(.008,.022,2);t=lambda y:A([haj[0]*math.sin(y*6+i),y,haj[1]*math.sin(y*5+1+i)])
    if vs:
        ys=[-.03,.015,.07,.22,tv*.72,tv];rs=[2.1,1.35,1.05,.88,.60,.22] if i else [2.2,1.4,1.1,.95,.66,.34]
        for k in range(5):B.append((t(ys[k]),t(ys[k+1]),vs*rs[k],vs*rs[k+1]))
    VA=[]  # vázágak: a törzsből különböző magasságban, fölfelé hajolva; a gallyak ezekről nyílnak
    if i in(0,1,2):
        for k in range(7 if i==0 else 8):
            q=k/7;h=.24+(tv-.26)*q;a=k*2.39996+rn.normal(0,.25);ki=(.66-.34*q)*kr[0];p0=t(h);p2=A([math.cos(a)*ki,h+u(.10,.17)+.10*(1-q),math.sin(a)*ki]);p1=p0*.5+p2*.5+[0,-.012,0];w=vs*(.60-.24*q);B.append((p0,p1,w,w*.66));B.append((p1,p2,w*.66,w*.30));VA+=[(p0*(1-e)+p1*e,w*(1-.34*e)) for e in(.5,1.)]+[(p1*(1-e)+p2*e,w*(.66-.36*e)) for e in(.35,.7,1.)]
    ly=rn.normal(size=(5,3));ly[:,1]*=.6;ly/=np.linalg.norm(ly,axis=1)[:,None]  # a korona rései: itt ritkul a lomb, átlátszik az ég és az ág
    for k in range(n):
        y=1-1.72*(k+.5)/n;a=k*2.39996+rn.normal(0,.5);q=math.sqrt(max(0,1-y*y));
        if i in(0,1,2) and (ly@A([math.cos(a)*q,y,math.sin(a)*q])).max()>(.90 if i==0 else .965):continue
        e=1-(.10 if i==1 else .38)*max(0,y) if i in(1,2,3) else 1;p=ko+kr*A([math.cos(a)*q*e,y,math.sin(a)*q*e])*(u(.45,1.03) if i not in(0,1,2) else (1.+.13*math.sin(a*2+y*3+i)+.10*math.sin(a*3-y*5))*u(.40,1.)**.55);g=(g0+(g1-g0)*u(0,1)**1.35 if i in(0,1,2) else u(g0,g1))*(1-.25*max(0,y) if i in(1,2,3) else 1);G.append((p,A([g,g*lap*u(.85,1.1),g])))
        if VA:
            if k%2==0:v,w=min(VA,key=lambda v:np.linalg.norm(v[0]-p)+.5*max(0,v[0][1]-p[1]));m=v*.45+p*.55-[0,.008,0];B.append((v,m,w*.42,vs*.13));B.append((m,p,vs*.13,vs*.05));agas.append(len(G)-1)
        elif vs and k%(2 if i==4 else 5)==0:
            h=min(tv,max(.22,p[1]-u(.08,.17)*(.6 if i==3 else 1)));s=t(h);m=s*.45+p*.55-[0,.014,0];B.append((s,m,vs*(.62 if i==0 else .42),vs*.27));B.append((m,p,vs*.27,vs*.09));agas.append(len(G)-1)
    for j,(p,R1) in enumerate(G): # magában álló lombcsomóhoz is vezet ág, semmi nem lebeg
        if VA and j not in agas and min((np.linalg.norm((p-p2)/(R1+R2)) for l,(p2,R2) in enumerate(G) if l!=j),default=9)>.80:v,w=min(VA,key=lambda v:np.linalg.norm(v[0]-p));B.append((v,p,w*.36,vs*.06))
        elif vs and not VA and j not in agas and min((np.linalg.norm((p-p2)/(R1+R2)) for l,(p2,R2) in enumerate(G) if l!=j),default=9)>.80:
            h=min(tv,max(.22,p[1]-.09));s=t(h);m=s*.45+p*.55-[0,.012,0];B.append((s,m,vs*.36,vs*.22));B.append((m,p,vs*.22,vs*.08))
    if i in(2,3):G.append((A([0,cy+kr[1]*.93,0]),A([g0,g0*1.2,g0])*.8))
    if i==1: # széles, gömbölyű tető
        for x,y,z,g in((.03,.875,.02,.105),(-.11,.845,.06,.100),(.12,.835,-.05,.098),(.02,.850,-.12,.095),(.05,.840,.13,.095)):G.append((A([x,y,z])+rn.normal(0,.015,3),A([g,g*.9,g])))
    if i==0: # a tölgy koronája kupolás, nem lapos
        for x,y,z,g in((.02,.90,0,.155),(-.17,.83,.10,.145),(.18,.82,-.08,.140),(.05,.84,.17,.135),(-.05,.83,-.18,.135)):G.append((A([x,y,z])+rn.normal(0,.02,3),A([g,g*.8,g])*u(.62,.95)))
    return G,B,ko,kr
RN=lambda i:np.random.default_rng(700+i)
def fa(i):
    """közeli háló; a levélcsomók lapjai a csomó közepén állnak, a játékban fordulnak a kamera felé; a normál hossza a takartság"""
    if i in(5,6):return f.fa(i-5,np.random.default_rng(7+i-5))
    H=r.Halo(RN(40+i));u=H.rn.uniform;G,B,ko,kr=terv(i,RN(i));m0=FAJ[i][7]
    for a,b,r0,r1 in B:H.cso([(a,r0),(b,r1)],7 if r0>.012 else 4,.08)
    for j,(p,RR) in enumerate(G):
        m={4:11,7:9,1:5,2:5}.get(i,6)
        for k in range(m):
            y=1-1.75*(k+.5)/m;a=k*2.39996+j;q=math.sqrt(1-y*y);d=A([math.cos(a)*q,y,math.sin(a)*q]);c=p+d*RR*u(.45,.98)+H.rn.normal(0,.010,3);be=min((np.linalg.norm((c-p2)/R2) for l,(p2,R2) in enumerate(G) if l!=j),default=2.);ki=(c-ko)/kr
            if be<.50 or c[1]<.02:continue
            n=d/RR;n/=np.linalg.norm(n);l=ki/(np.linalg.norm(ki)+1e-6);n=n*.32+l*.72+[0,.16,0];n/=np.linalg.norm(n);ao=min(1,max(.42,.42+.30*min(1.2,np.linalg.norm(ki))+.17*d[1]+.16*min(1,be-.5)))
            H.negy([c]*4,[n*ao]*4,[[m0*.25+.003+.244*x,.006+.988*z] for x,z in((0,0),(1,0),(1,1),(0,1))],[[0,1,2],[0,2,3]])
    P,N,U,T=A(H.P,float),A(H.N,float),A(H.U,float),A(H.T,int);return P*.955,N,U,T
def fak():
    fej=[];b=b"";L=[fa(i) for i in range(8)]
    for p,n,u,t in L:n=n/np.maximum(1,np.linalg.norm(n,axis=1))[:,None];fej.append([len(p),t.size]);b+=np.round(p*30000).astype("<i2").tobytes()+np.round(n*127).astype(np.int8).tobytes()+np.round(u*30000).astype("<i2").tobytes()+t.astype("<u2").tobytes()
    j=json.dumps(fej).encode();j+=b" "*(-len(j)%4);open(KI+"/props/uj/l_fak.bin","wb").write(gzip.compress(len(j).to_bytes(4,"little")+j+b,9,mtime=0));print("háromszög",[len(t) for _,_,_,t in L])
# ---------- távoli képek: ugyanaz a korona sok ezer valódi levélből ----------
def level(i,p,RR,ko,kr,rn):
    db=int((4500 if i<3 else 5200 if i!=3 else 6000)*(RR[0]/.13)**2*(1. if i!=4 else 1.5));d=rn.normal(size=(db,3));d/=np.linalg.norm(d,axis=1)[:,None];d=d[d[:,1]>-.6];m=len(d);s0=p*40
    bu=1+.24*np.sin(d[:,0]*7+s0[0])*np.sin(d[:,1]*6+s0[2])+.17*np.sin(d[:,2]*13+s0[1]);q=p+d*RR*(bu*rn.uniform(.66,1.08,m))[:,None];n=d/RR;n/=np.linalg.norm(n,axis=1)[:,None];k=(q-ko)/kr;k/=np.linalg.norm(k,axis=1)[:,None]+1e-6;n=n*.5+k*.55+rn.normal(0,.24,(m,3))+[0,.12,0];n/=np.linalg.norm(n,axis=1)[:,None]
    c=A(SZIN[i])*rn.uniform(.82,1.2)*(rn.uniform(.62,1.32,m)*(.80+.34*np.clip(d[:,1],-1,1)))[:,None]*np.c_[rn.uniform(.84,1.22,m),np.ones(m),rn.uniform(.7,1.2,m)]
    k0=(q-ko)/kr;c*=np.clip(.30+.62*np.linalg.norm(k0,axis=1)+.26*k0[:,1],.26,1.18)[:,None]  # a korona belseje és alja árnyékban
    h=(.0125,.0130,.0105,.0095,.0230,0,0,.026)[i]*rn.uniform(.7,1.3,m)[:,None];w=.30 if i!=4 else .055;e=rn.normal(size=(m,3));e-=n*(e*n).sum(1)[:,None]*.75;e/=np.linalg.norm(e,axis=1)[:,None];o=np.cross(n,e);o/=np.linalg.norm(o,axis=1)[:,None]+1e-6
    return np.stack([q-e*h*.5,q+o*h*w,q+e*h*.5,q-o*h*w],1).reshape(-1,3),np.repeat(n,4,0),np.repeat(c,4,0)
def tavoli():
    xf=lambda v:np.c_[v[:,0],-v[:,2],v[:,1]];nk=lambda n:(n+[0,0,.35])/np.linalg.norm(n+[0,0,.35],axis=1)[:,None]*.5+.5;L=[]
    for i in range(8):
        eltol=A([i%4+.5,1-i//4,0])
        if i in(5,6):p,n,u,t=fa(i);n=n/np.linalg.norm(n,axis=1)[:,None];L.append((i,p*.985+eltol+[0,.004,0],n,u,t,None));continue
        G,B,ko,kr=terv(i,RN(i));rn=RN(80+i);V,N,C=[A(q) for q in zip(*[level(i,p,RR,ko,kr,rn) for p,RR in G])] if 0 else [np.concatenate(q) for q in zip(*[level(i,p,RR,ko,kr,rn) for p,RR in G])]
        H=r.Halo(rn);[H.cso([(a,r0),(b,r1)],8 if r0>.012 else 5,.06) for a,b,r0,r1 in B];s=.985/V[:,1].max();s=min(s,.487/np.abs(V[:,0]).max());print(i,len(V)//4,"méret",round(s,3))
        o=V[:,1].reshape(-1,4).min(1)>.0;o=o.repeat(4);L.append((i,V[o]*s+eltol,N[o],C[o],np.arange(o.sum()).reshape(-1,4),(np.maximum(A(H.P,float).reshape(-1,3)*s,[-9,.002,-9])+eltol,A(H.N,float).reshape(-1,3),A(H.T,int).reshape(-1,3))))
    def kep(sor,ut,szel,mp):
        f.uj(szel,szel//2,mp);k=bpy.data.images.load(M+"/luc.png");szin=sor=="c";lev=f.anyag(None,.10 if szin else 0.);tor=f.anyag(None,.05 if szin else 0.);tu=f.anyag(k,.10 if szin else 0.)
        if not szin:
            for m in(lev,tor,tu):t=m.node_tree;[t.links.remove(l) for l in list(t.links) if l.to_socket.name=="Scale" or m is tu and l.from_node.type=="TEX_IMAGE" and l.from_socket.name=="Color"]
            t=tu.node_tree;vc=t.nodes.new("ShaderNodeVertexColor");vc.layer_name="c";t.links.new(vc.outputs[0],[a for a in t.nodes if a.type=="VECT_MATH"][0].inputs[0])
        for i,v,n,c,t,fa_ in L:
            if fa_ is None:
                tz=c[t[:,0],0]<0;f.halo("k",xf(v),t[~tz],c,nk(n),tu);f.halo("t",xf(v),t[tz],None,np.tile([.17,.12,.085],(len(v),1)) if szin else nk(n),tor)
            else:
                f.halo("l",xf(v),t,None,c if szin else nk(n),lev);p,q,h=fa_
                if len(h):f.halo("t",xf(p),h,None,np.tile([.098,.079,.061] if i!=4 else [.21,.118,.070],(len(p),1))*(.75+.5*np.random.default_rng(3).random((len(p),1))) if szin else nk(q),tor)
        f.kam(2,-8,1,(pi/2,0,0),4);f.ment(ut)
    a=np.asarray(Image.open(KI+"/tex/d-ag.webp").convert("RGBA")).astype(float);a[...,:3]*=[.50,.60,.42];Image.fromarray(a.astype(np.uint8)).save(M+"/luc.png") # a luc ága a játékban kap színt, itt a képre
    kep("c",M+"/lfa.png",2048,28);kep("n",M+"/lfn.png",1024,16);f.telit(M+"/lfa.png",KI+"/tex/l-fa.webp",86);f.telit(M+"/lfn.png",KI+"/tex/l-fn.webp",84)
if "ag" in _r:agak()
if "fa" in _r:fak()
if "tv" in _r:tavoli()
