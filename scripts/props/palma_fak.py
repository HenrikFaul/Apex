"""Déli fák minden pályához: 0 datolyapálma, 1 kanári pálma, 2 legyezőpálma (washingtonia), 3 kókuszpálma, 4 ciprus.
Használat: python palma_fak.py <munkamappa> [ag|fa|tv]  ->  assets/tex/p-ag.webp (levelek), p-fa.webp + p-fn.webp (a négy pálma, alattuk az első három másik egyede és a ciprus távoli képe: szín, felületirány), assets/props/uj/p_fak.bin (5 háló)
A levél valódi levélkékből fényképezett csík; a modell levelei két, V alakban álló, ívelt félből állnak. A játékban a lib/lombok.js rakja ki.
uv: x<0 törzs (-1 rombuszos, -.5 gyűrűs, -.75 termés, -.25 a ciprus sötét belseje; y a körbejárás), y<0 száraz levél (y+1,05 a valódi hely); a normál hossza a takartság."""
import sys, os, math
ITT=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,ITT)
_r=sys.argv[2:] or ["ag","fa","tv"];M=sys.argv[1];sys.argv=[sys.argv[0],M,"semmi"]
import rio_fak as r
import numpy as np, bpy, json, gzip
from PIL import Image
f=r.f;KI=f.KI;A=np.array;pi=math.pi
# ---------- levelek: 1×1-es lap; felül két szárnyas levél (1×0,25), alul balra legyező, jobbra két ciprushajtás ----------
def szarnyas(R,y0,rn,koko):
    u=rn.uniform;n=104 if not koko else 92;L=.985
    for k in range(n):
        t=(k+.5)/n;x=t*L;R.szar(A([x-L/n*.7,y0,.01]),A([x+L/n*.7,y0,.01]),.0062*(1-t*.86),(.36,.40,.17) if not koko else (.40,.42,.15))
        if t<.07:continue
        h=(.150*math.sin(pi*min(1,t*.80+.16))**.62+.012) if not koko else (.165*math.sin(pi*min(1,t*.82+.15))**.55+.010)
        for sg in(-1,1):
            for m in range(2 if not koko else 1): # a datolyalevél levélkéi több síkban állnak
                if rn.random()<.03:continue
                a=sg*((.88-.50*t) if not koko else (1.02-.62*t))+rn.normal(0,.07 if not koko else .045)+sg*m*.16;c=(A([.165,.225,.105]) if not koko else A([.170,.255,.070]))*u(.62,1.30)*A([u(.88,1.18),1,u(.8,1.15)])*(1-.22*m)
                R.level([x+u(-.002,.002),y0,.0],a,h*u(.84,1.06),.0034 if not koko else .0042,c,u(0,.02)-.012*m,.32,1.35,-sg*(u(0,.10) if not koko else u(.05,.32)))
def legyezo(R,x0,y0,rn,szaraz=False):
    u=rn.uniform;o=A([x0+.165,y0,0.]);cz=A([.150,.235,.070]) if not szaraz else A([.36,.27,.155]);n=54
    R.szar(A([x0+.002,y0,.0]),o,.0065,(.30,.34,.12) if not szaraz else (.33,.25,.15))
    for k in range(n):
        e=(k+.5)/n*2-1;a=e*2.25;h=(.305-.075*abs(e)**1.6)*u(.93,1.03);h=min(h,.232/max(.05,abs(math.sin(a)))) ;d=A([math.cos(a),math.sin(a),0]);m=A([-d[1],d[0],0]);w=h*.60*math.tan(2.25/n)*1.06;c=cz*u(.70,1.25)*A([u(.9,1.12),1,u(.85,1.12)])
        if szaraz and rn.random()<.16:continue
        p1=o+d*h*.60
        for sg,q in((1,1.),(-1,.70)):R.lap([o,p1,p1+m*sg*w],None,[c*q*.72,c*q,c*q*1.05]) # a redő két oldala
        lo=u(-.12,.12) if not szaraz else u(-.6,.6);hegy=o+d*h+m*h*lo*.35
        for sg,q in((1,1.05),(-1,.74)):R.lap([p1,hegy,p1+m*sg*w],None,[c*q,c*q*1.12,c*q])
def ciprus(R,x0,y0,rn,_):
    """két fölfelé álló, pikkelyleveles hajtás (0,25×0,5)"""
    u=rn.uniform
    def hajt(p,a,h,v,sz,m):
        d=A([math.sin(a),math.cos(a),0]);n=max(3,int(h/.0125))
        for j in range(n):
            q=p+d*h*j/n;e=p+d*h*(j+1.25)/n;R.szar(A([q[0],q[1],m*.01]),A([e[0],e[1],m*.01]),v*(1-.55*j/n),tuple(c*u(.75,1.3)*(1+.55*j/n*(m>0)) for c in sz))
            if m<2:
                for sg in(-1,1):
                    if rn.random()<.92:hajt(q,a+sg*u(.30,.62)*(1 if m else .85),h*(.40*(1-j/n)**.75+.05 if m==0 else .42*(1-j/n)+.10)*u(.75,1.2),v*.74,A([.082,.150,.052])*u(.75,1.35)*A([u(.85,1.25),1,u(.8,1.2)]),m+1)
    for k in(0,1):hajt(A([x0+.125+.25*k,y0-.243,0.]),0.,.455,.0062,A([.075,.125,.045]),0)
def agak():
    f.uj(1024,1024,48);m=f.anyag(None,.03)
    for k,(fv,arg) in enumerate(((szarnyas,(.875,False)),(szarnyas,(.625,True)),(legyezo,(0.,.25,False)),(ciprus,(.5,.25,True)))):
        rn=np.random.default_rng(640+k);R=r.Rajz(rn)
        if fv is szarnyas:fv(R,arg[0],rn,arg[1]);V=A(R.V,float);V[:,1]=np.clip(V[:,1],arg[0]-.122,arg[0]+.122);V[:,0]=np.clip(V[:,0],0,.996)
        else:fv(R,arg[0],arg[1],rn,arg[2]);V=A(R.V,float);V[:,0]=np.clip(V[:,0],arg[0],arg[0]+.496);V[:,1]=np.clip(V[:,1],.004,.496)
        f.halo("a",V,A(R.F),None,A(R.C,float),m)
    f.kam(.5,.5,5,(0,0,0),1);f.ment(M+"/pag.png");f.telit(M+"/pag.png",KI+"/tex/p-ag.webp",88)
# ---------- modell: magasság 1, tő az origóban ----------
#     törzs teteje, sugár lent/fent, levélszám, levélhossz, állásszög fent/lent (rad), lehajlás, V-szög, a félcsík szélessége, törzsminta
FAJ={0:(.745,.0235,.0190,44,.360,1.42,-.62,.30,.42,.150,-1.),1:(.565,.0400,.0360,64,.445,1.46,-.80,.46,.30,.150,-1.),2:(.865,.0190,.0098,30,.150,1.35,-.70,.10,0,0,-.5),3:(.800,.0190,.0118,25,.335,1.20,-.62,.42,-.42,.185,-.5)}
def cipr(mag):
    """lángformájú ciprus: sötét belső test, körülötte fölfelé simuló hajtáslapok"""
    rn=np.random.default_rng(930+mag);u=rn.uniform;H=r.Halo(rn);R_=lambda y:.108*max(0,min(1,(y-.02)/.20))**.55*max(0,1-((y-.20)/.80)**2.1 if y>.2 else 1)**.80
    H.cso([(A([0,-.03,0]),.017),(A([0,.05,0]),.012)],6);H.U=[[-.5,q[1]] for q in H.U];n0=len(H.U)
    H.cso([(A([0,y,0]),max(.002,R_(y)*.74)) for y in(.035,.10,.22,.38,.54,.70,.84,.94)],8)
    for z in range(n0,len(H.U)):H.U[z]=[-.25,H.U[z][1]]
    N=170
    for k in range(N):
        e=(k+.5)/N;y=.035+.85*e**1.08;a=k*2.39996+rn.normal(0,.2);q=A([math.cos(a),0,math.sin(a)]);h=(.215-.075*e)*u(.85,1.15);W=h*.50;yo=u(-.75,.75);o=A([-math.sin(a+yo),0,math.cos(a+yo)])
        b=A([0,y,0])+q*R_(y)*.62;c=A([0,y+h,0])+q*(R_(min(.97,y+h))*.80+.016+.012*rn.random());m=(b+c)/2+q*.012;c0=.5+.25*(k%2)+.004;pp=[];nn=[];uu=[]
        if k>=N-5:b,m,c=A([0,.80+.012*(N-k),0]),A([0,.89+.010*(N-k),0]),A([0,.99-.008*(N-k),0])+q*.004;W=.062 # csúcs
        for s,p in((0,b),(.5,m),(1,c)):
            for g in(-1,1):pp.append(p+o*g*W*.5);v=q+A([0,.35,0])+o*g*.35;nn.append(v/np.linalg.norm(v)*(.46+.54*s*u(.85,1)));uu.append([c0+.121+g*.120,.006+.488*s])
        H.negy(pp,nn,uu,[[0,1,2],[1,3,2],[2,3,4],[3,5,4]])
    P,N_,U,T=A(H.P,float),A(H.N,float),A(H.U,float),A(H.T,int);P/=P[:,1].max();return P,N_,U,T
def palma(i,mag=0):
    if i==4:return cipr(mag)
    tm,r0,r1,n,LH,e0,e1,lo0,vs,sz,mi=FAJ[i];rn=np.random.default_rng(860+i*10+mag);u=rn.uniform;H=r.Halo(rn);d0=(.035,.012,.020,.080)[i]*(1 if mag==0 else -.75)
    t=lambda y:A([d0*max(0,y/tm)**2.4,y,.010*math.sin(y*4+i+mag)]);R_=lambda y:r0+(r1-r0)*min(1,max(0,y/tm))**.7
    ys=[-.03,.0,.035,.12,.30,.50,.72,.90,1.];cs=[(t(y*tm),R_(y*tm)*(1.45 if y<=0 else 1.16 if y<.05 else 1)) for y in ys]
    if i==1:cs=cs[:-2]+[(t(.86*tm),r1*1.05),(t(.93*tm),r1*1.45),(t(1.0*tm),r1*1.35),(t(1.06*tm),r1*.55)] # a kanári pálma ananász alakú feje
    if i==0:cs=cs[:-1]+[(t(.955*tm),r1*1.42),(t(1.02*tm),r1*.8)]
    if i==3:cs=cs[:-1]+[(t(.965*tm),r1*1.0),(t(1.0*tm),r1*1.35),(t(1.03*tm),r1*.7)]
    H.cso(cs,9 if i==1 else 8);H.U=[[mi,q[1]] for q in H.U];te=t(tm);kk=te+A([0,.02,0])
    def levl(b,h,o,L,lo,W,yc,fel_,dry,ao,ns=5):
        """egy szárnyas levél: két fél, V alakban"""
        for sg in(-1,1):
            pp=[];nn=[];uu=[]
            for j in range(ns):
                s=j/(ns-1);c=b+h*L*s-A([0,1,0])*lo*L*s*s;q=o*sg*math.cos(fel_)+A([0,1,0])*math.sin(fel_)
                for m_ in(0,1):
                    pp.append(c+q*m_*W*L);v=A([h[0]*.5,.75,h[2]*.5])+o*sg*.45;w=(c-kk);w=w/(np.linalg.norm(w)+1e-6);v=v/np.linalg.norm(v)*.6+w*.55;nn.append(v/np.linalg.norm(v)*min(1,ao*(.62+.45*s)+.06*m_));uu.append([.004+.990*s,yc+sg*.121*m_-(1.05 if dry else 0)])
            H.negy(pp,nn,uu,[x for j in range(ns-1) for x in([2*j,2*j+1,2*j+2],[2*j+1,2*j+3,2*j+2])])
    if i==2:
        N=n+24 # 30 zöld legyező, alattuk leszáradt szoknya
        for k in range(N):
            dry=k>=n;e=(k+.5)/n if not dry else (k-n+.5)/24;a=k*2.39996+rn.normal(0,.12);el=(e0+(e1-e0)*e**.85 if not dry else -1.12-.30*e)+rn.normal(0,.06);h=A([math.cos(a)*math.cos(el),math.sin(el),math.sin(a)*math.cos(el)]);o=A([-math.sin(a),0,math.cos(a)]);fel=np.cross(o,h);fel=fel if fel[1]>0 else -fel
            b=te-A([0,.0 if not dry else .008+.105*e,0])+h*.004;L=LH*u(.90,1.08)*(1 if not dry else .80);W=L*.98;pp=[];nn=[];uu=[]
            for j in range(3):
                s=j/2
                for m_ in(-1,0,1):q=b+h*L*s*(1-.10*abs(m_)*(s>0))+o*m_*W*.5-fel*(abs(m_)*.16*W*(s>.2))-A([0,1,0])*(lo0+.10*(not dry))*L*s*s;pp.append(q);w=(q-kk)/(np.linalg.norm(q-kk)+1e-6);v=fel*.55+w*.55+o*m_*.25;nn.append(v/np.linalg.norm(v)*(min(1,.52+.50*s) if not dry else .50+.25*s));uu.append([.003+.494*s,.25+m_*.246-(1.05 if dry else 0)])
            H.negy(pp,nn,uu,[x for j in range(2) for g in range(2) for x in([3*j+g,3*j+g+1,3*j+g+3],[3*j+g+1,3*j+g+4,3*j+g+3])])
    else:
        yc=.875 if i<2 else .625
        for k in range(n):
            e=(k+.5)/n;a=k*2.39996+rn.normal(0,.10);el=e0+(e1-e0)*e**(.80 if i<2 else .9)+rn.normal(0,.05);h=A([math.cos(a)*math.cos(el),math.sin(el),math.sin(a)*math.cos(el)]);o=A([-math.sin(a),0,math.cos(a)])
            dry=k>=n-{0:3,1:4,3:1}[i];ao=.55+.45*(1-e)**.6 if i<2 else .60+.40*(1-e)**.6;levl(te+A([math.cos(a),0,math.sin(a)])*r1*.5+A([0,.012*(1-e),0]),h,o,LH*u(.90,1.08)*(1-.20*(e<.12)),lo0*(.55+.65*(1-abs(el)/1.5)),sz*(1-.25*(e<.12)),yc,vs*(1 if i!=3 else (.6+.7*e)),dry,ao)
        if i in(0,3): # datolyafürtök / kókuszok
            for k in range(6 if i==0 else 7):
                a=k*2*pi/6+.4;q=A([math.cos(a),0,math.sin(a)]);n0=len(H.U)
                if i==0:p=te+q*.050-A([0,.020,0]);H.cso([(te+q*.012,.0025),(p+[0,.012,0],.0035)],4);H.cso([(p+[0,.012,0],.004),(p,.0135),(p-[0,.030,0],.0165),(p-[0,.062,0],.004)],5)
                else:p=te+q*.0215-A([0,.012+.008*(k%2),0]);H.cso([(p+[0,.012,0],.002),(p+[0,.004,0],.0110),(p-[0,.007,0],.0105),(p-[0,.014,0],.002)],5)
                for z in range(n0,len(H.U)):H.U[z]=[-.75,H.U[z][1]]
    P,N,U,T=A(H.P,float),A(H.N,float),A(H.U,float),A(H.T,int);P/=max(1.,P[:,1].max());return P,N,U,T
def fak():
    L=[palma(i) for i in range(5)];fej=[];b=b""
    for p,n,u,t in L:n=n/np.maximum(1,np.linalg.norm(n,axis=1))[:,None];fej.append([len(p),t.size]);b+=np.round(p*30000).astype("<i2").tobytes()+np.round(n*127).astype(np.int8).tobytes()+np.round(u*30000).astype("<i2").tobytes()+t.astype("<u2").tobytes()
    j=json.dumps(fej).encode();j+=b" "*(-len(j)%4);open(KI+"/props/uj/p_fak.bin","wb").write(gzip.compress(len(j).to_bytes(4,"little")+j+b,9,mtime=0));print("háromszög",[len(t) for _,_,_,t in L],"félszélesség",[round(np.abs(p[:,[0,2]]).max(),2) for p,_,_,_ in L])
TORZS={-1.:(.215,.165,.115),-.5:(.235,.205,.165),-.75:(.36,.17,.04),-.25:(.020,.034,.013)}
def tavoli(egyed=None,nev="p"):
    """0-3 a négy pálma, 4-6 az első három másik egyede, 7 a ciprus; a sivatag.py a saját nyolc egyedét adja át"""
    xf=lambda v:np.c_[v[:,0],-v[:,2],v[:,1]];nk=lambda n:(n+[0,0,.35])/np.linalg.norm(n+[0,0,.35],axis=1)[:,None]*.5+.5;L=[]
    for i in range(8):
        p,n,u,t=(egyed or (lambda i:palma(*((4,0) if i==7 else (i%4,i//4)))))(i);s=min(.985,.487/np.abs(p[:,0]).max());print(i,"méret",round(s,3));u=u.copy();dry=(u[:,1]<-.01)&(u[:,0]>=0);u[dry,1]+=1.05;l=np.linalg.norm(n,axis=1);L.append((p*s*[1,1,1]+[i%4+.5,1-i//4+.002,0],n/l[:,None],np.clip(l,.4,1),u,t,dry))
    a=np.asarray(Image.open(KI+"/tex/"+nev+"-ag.webp").convert("RGBA")).astype(float);l=(a[...,:3]*[.25,.65,.1]).sum(-1,keepdims=True);q=a.copy();q[...,:3]=np.clip(l*A([1.02,.80,.54]),0,255);Image.fromarray(a.astype(np.uint8)).save(M+"/pz.png");Image.fromarray(q.astype(np.uint8)).save(M+"/psz.png")
    def kep(szin,ut,szel,mp):
        f.uj(szel,szel//2,mp);kz=[f.anyag(bpy.data.images.load(M+n),.05 if szin else 0.) for n in("/pz.png","/psz.png")];tor=f.anyag(None,.05 if szin else 0.)
        if not szin:
            for m in kz+[tor]:
                t=m.node_tree;[t.links.remove(l) for l in list(t.links) if l.to_socket.name=="Scale" or m is not tor and l.from_node.type=="TEX_IMAGE" and l.from_socket.name=="Color"]
                if m is not tor:vc=t.nodes.new("ShaderNodeVertexColor");vc.layer_name="c";t.links.new(vc.outputs[0],[a for a in t.nodes if a.type=="VECT_MATH"][0].inputs[0])
        for v,n,l,u,t,dry in L:
            tz=u[t[:,0],0]<0;sz=dry[t[:,0]]
            for m,k in((kz[0],~tz&~sz),(kz[1],~tz&sz)):
                if k.any():f.halo("l",xf(v),t[k],u,None if szin else nk(n),m)
            f.halo("t",xf(v),t[tz],None,A([TORZS.get(round(float(x),2),(.2,.16,.12)) for x in u[:,0]])*np.where((np.abs(u[:,0]+.12)<.01)[:,None],np.where(np.round(u[:,1]*12)[:,None]%2,.62,1.12),.55+.6*np.random.default_rng(2).random((len(v),1))) if szin else nk(n),tor)
        f.kam(2,-8,1,(pi/2,0,0),4);f.ment(ut)
    kep(True,M+"/pfa.png",2048,40);kep(False,M+"/pfn.png",1024,16);f.telit(M+"/pfa.png",KI+"/tex/"+nev+"-fa.webp",86);f.telit(M+"/pfn.png",KI+"/tex/"+nev+"-fn.webp",84)
if "ag" in _r:agak()
if "fa" in _r:fak()
if "tv" in _r:tavoli()
