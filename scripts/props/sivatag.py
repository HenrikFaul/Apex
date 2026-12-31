"""Sivatagi növények és kövek. 0 óriáskaktusz (saguaro), 1 józsuafa, 2 sivatagi bokor, 3 száraz fűcsomó; sziklák és tanúhegyek.
Használat: python sivatag.py <munkamappa> [ko|ag|fa|tv|sz]
  ko  assets/tex/s-ko.webp: rétegzett homokkő (Poly Haven: cliff_side, CC0; a <munkamappa>/cliff_side_diff_1k.jpg és _disp_1k.png fájlból), az átlátszóság helyén a mélység
  ag  assets/tex/s-ag.webp levelek · fa  assets/props/uj/s_fak.bin · tv  assets/tex/s-fa.webp + s-fn.webp távoli képek (lib/lombok.js rakja ki)
  sz  assets/props/uj/s_ko.bin: 0-3 sziklatömb, 4 kőcsoport, 5-7 tanúhegy (lib/sivatag.js); a normál hossza a takartság, uv.x a törmeléklejtő aránya"""
import sys, os, math
ITT=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,ITT)
_s=sys.argv[2:] or ["ko","ag","fa","tv","sz"];M=sys.argv[1];sys.argv=[sys.argv[0],M,"semmi"]
import palma_fak as pf
import numpy as np, bpy, json, gzip
from PIL import Image
from mathutils import Vector
from mathutils.bvhtree import BVHTree
r=pf.r;f=pf.f;KI=f.KI;A=np.array;pi=math.pi
def ko():
    a=Image.open(M+"/cliff_side_diff_1k.jpg").convert("RGB").resize((768,768),Image.LANCZOS);d=Image.open(M+"/cliff_side_disp_1k.png");d=np.asarray(d).astype(float);d=d if d.ndim==2 else d[...,0]
    lo,hi=np.percentile(d,[1,99]);d=np.clip((d-lo)/(hi-lo),0,1)*225+30;a.putalpha(Image.fromarray(d.astype(np.uint8)).resize((768,768),Image.LANCZOS));a.save(KI+"/tex/s-ko.webp",quality=82,alpha_quality=70,method=6,exact=True)
# ---------- levelek: fent négy hajtás (0,25×0,5: kettő kreozotbokor, kettő zsálya), lent balra a józsuafa levélcsillagának fele, jobbra száraz fű ----------
def hajtas(R,x0,y0,rn,k):
    u=rn.uniform;zs=k>1
    def ag(p,a,h,v,m):
        n=max(4,int(h/.011));q=p.copy()
        for j in range(n):
            e=q+A([math.sin(a),math.cos(a),0])*h/n;R.szar(A([q[0],q[1],m*.006]),A([e[0],e[1],m*.006]),v*(1-.6*j/n),(.26,.21,.15) if zs else (.17,.13,.095));t=j/n
            if t>.16 or m:
                for sg in(-1,1):
                    if rn.random()<(.88 if zs else .80):
                        c=(A([.185,.200,.125]) if zs else A([.170,.205,.055]))*u(.68,1.35)*A([u(.9,1.2),1,u(.75,1.15)]);R.level([*q[:2],.01+m*.006],pi/2-a+sg*u(.35,1.15),u(.017,.030)*(1.15 if zs else .9),u(.0030,.0046)*(.9 if zs else 1.25),c,u(0,.02),.45,1.2)
            if m<2 and t>.12 and rn.random()<(.62 if m==0 else .34):ag(e,a+(1 if rn.random()<.5 else -1)*u(.25,.80),h*(.52*(1-t)**.7+.08)*u(.7,1.15),v*.62,m+1)
            q=e;a+=rn.normal(0,.055)
    ag(A([x0+.125,y0-.243,0.]),u(-.06,.06),.445,.0042,0)
def csillag(R,x0,y0,rn):
    u=rn.uniform;o=A([x0+.012,y0,0.])
    for k in range(96):
        a=(k*.61803%1*2-1)*1.50;h=u(.36,.47)*(1-.10*abs(a));h=min(h,.236/max(.05,abs(math.sin(a))));g=u(.75,1.25);kul=k%5==0;c=A([.215,.255,.120])*g if not kul else A([.33,.25,.14])*g;d=A([math.cos(a),math.sin(a),0]);m=A([-d[1],d[0],0]);w=u(.0062,.0088);z=A([0,0,k*.0004])
        for sg,q in((1,1.),(-1,.66)):R.lap([o+z,o+d*h*.35+m*sg*w+z,o+d*h+z],None,[c*q*.55,c*q,c*q*1.35])
def fu(R,x0,y0,rn):
    u=rn.uniform
    for k in range(190):
        p=A([x0+.25+rn.normal(0,.040),y0-.246,k*.0003]);a=pi/2+rn.normal(0,.42);h=u(.20,.47);h=min(h,.236/max(.03,abs(math.cos(a))));c=A([.50,.40,.215])*u(.55,1.25)*A([1,u(.92,1.06),u(.7,1.1)]);R.level(p,a,h,u(.0018,.0032),c,k*.0003,.35,1.1,rn.normal(0,.35))
def agak():
    f.uj(1024,1024,48);m=f.anyag(None,.03)
    def be(fv,x0,y0,sz,ma,mag,*e):
        rn=np.random.default_rng(mag);R=r.Rajz(rn);fv(R,x0,y0,rn,*e);V=A(R.V,float);V[:,0]=np.clip(V[:,0],x0+.003,x0+sz-.003);V[:,1]=np.clip(V[:,1],y0-ma/2+.003,y0+ma/2-.003);f.halo("a",V,A(R.F),None,A(R.C,float),m)
    for k in range(4):be(hajtas,.25*k,.75,.25,.5,41+k,k)
    be(csillag,0.,.25,.5,.5,51);be(fu,.5,.25,.5,.5,52)
    f.kam(.5,.5,5,(0,0,0),1);f.ment(M+"/sag.png");f.telit(M+"/sag.png",KI+"/tex/s-ag.webp",88)
# ---------- növénymodellek: magasság 1, tő az origóban ----------
def kaktusz(mag):
    rn=np.random.default_rng(700+mag);u=rn.uniform;H=r.Halo(rn)
    def rud(K,g):
        n0=len(H.U);H.cso(K,g)
        for z in range(n0,len(H.U)):H.U[z]=[-.12,H.U[z][1]/.12]
    kup=lambda c,v,R:[(c+v*R*q,R*w) for q,w in((.0,1.),(.50,.90),(.86,.58),(1.02,.03))] # gömbölyű csúcs
    R0=.052;d=A([rn.normal(0,.012),0,rn.normal(0,.012)]);fo=[(A([0,-.03,0]),R0*.78),(A([0,.10,0]),R0*.86),(d*.3+[0,.35,0],R0*1.02),(d*.7+[0,.65,0],R0),(d+[0,.88,0],R0*.93)];rud(fo+kup(d+A([0,.945,0]),A([0,1.,0]),R0*.90)[0:],12)
    for a,y,ki,te,R1 in(((.4,.40,.135,.80,.037),(3.3,.50,.120,.93,.035),(1.9,.56,.105,.76,.030),(5.0,.34,.150,.60,.032)) if mag==0 else ((1.0,.46,.130,.86,.036),(4.4,.58,.100,.74,.028))):
        q=A([math.cos(a),0,math.sin(a)]);b=d*y+A([0,y,0]);rud([(b+q*R0*.5-[0,.012,0],R1*.62),(b+q*ki*.62,R1*.86),(b+q*ki*.93+[0,.030,0],R1*.98),(b+q*ki*1.03+[0,.085,0],R1),(b+q*ki*1.04+[0,te-y-.05,0],R1*.96)]+kup(b+q*ki*1.04+A([0,te-y-.02,0]),A([0,1.,0]),R1*.90),9)
    return H
def lapok(H,p,h,o,L,W,uv,n,ao,szaraz=0,hajl=0.):
    """egy lap: p tő, h irány, o oldal; uv=(u0,v0,du_hossz,dv_hossz,du_szél,dv_szél)"""
    pp=[];nn=[];uu=[]
    for s in(0,.5,1.):
        for g in(-1,1):pp.append(p+h*L*s+o*g*W*.5-A([0,1,0])*hajl*L*s*s);v=n+o*g*.3+h*.2;nn.append(v/np.linalg.norm(v)*min(1,ao*(.55+.45*s)));uu.append([uv[0]+uv[2]*s+uv[4]*g*.5,uv[1]+uv[3]*s+uv[5]*g*.5-(1.05 if szaraz else 0)])
    H.negy(pp,nn,uu,[[0,1,2],[1,3,2],[2,3,4],[3,5,4]])
def jozsua(mag):
    rn=np.random.default_rng(720+mag);u=rn.uniform;H=r.Halo(rn);veg=[]
    def tor(p,d,L,R,m):
        K=[(p,R)];q=p.copy();v=d.copy()
        for j in range(3):v=v+A([rn.normal(0,.16),.10,rn.normal(0,.16)]);v/=np.linalg.norm(v);q=q+v*L/3;K.append((q.copy(),R*(1-.09*(j+1))))
        n0=len(H.U);H.cso(K,7 if m==0 else 5)
        for z in range(n0,len(H.U)):H.U[z][0]=-.5
        if m==2 or(m==1 and rn.random()<.25):veg.append((q,v));return
        a0=u(0,6.28);n=3 if m==0 else 2
        for k in range(n):a=a0+k*2*pi/n+rn.normal(0,.25);e=u(.55,.95);tor(q-v*.01,A([math.cos(a)*math.cos(e),math.sin(e),math.sin(a)*math.cos(e)]),L*u(.62,.82),R*.74,m+1)
    tor(A([0,-.03,0]),A([rn.normal(0,.08),1,rn.normal(0,.08)]),.40,.052,0)
    for q,v in veg:
        S=u(.115,.145);x=np.cross(v,[.3,.1,1.]);x/=np.linalg.norm(x);y=np.cross(v,x)
        for k in range(11):
            e=(k+.5)/11;ph=k*2.39996;el=1.35-2.15*e;h=(x*math.cos(ph)+y*math.sin(ph))*math.cos(el)+v*math.sin(el);o=np.cross(h,v);o/=np.linalg.norm(o)+1e-6;n=h*.75+A([0,.6,0]);lapok(H,q-v*.012,h,o,S*(1 if e<.75 else .85),S*1.02,(.004,.25,.49,0,0,.49),n,.95 if e<.5 else .66,e>.78)
    return H
def bokor(mag):
    rn=np.random.default_rng(740+mag);u=rn.uniform;H=r.Halo(rn)
    for k in range(5):
        a=k*1.257+u(-.3,.3);e=u(.75,1.2);d=A([math.cos(a)*math.cos(e),math.sin(e),math.sin(a)*math.cos(e)]);n0=len(H.U);H.cso([(d*-.03,.016),(d*.34,.009),(d*.58+[0,.03,0],.003)],3)
        for z in range(n0,len(H.U)):H.U[z][0]=-.5
    N=42
    for k in range(N):
        e=(k+.5)/N;a=k*2.39996+rn.normal(0,.2);el=1.45-1.18*e**.75+rn.normal(0,.08);h=A([math.cos(a)*math.cos(el),math.sin(el),math.sin(a)*math.cos(el)]);b=h*u(.05,.40)*(.6+.6*e);o=np.cross(h,A([math.cos(a+1.3),.2,math.sin(a+1.3)]));o/=np.linalg.norm(o);L=u(.50,.66)*(1-.12*e);c=(k%2)+(2*(rn.random()<(.25 if mag==0 else .8)))
        lapok(H,b,h,o,L,L*.52,(.125+.25*c,.507,0,.486,.244,0),h*.8+A([0,.5,0]),.62+.38*(1-e)+.1,0,.10)
    return H
def csomo(mag):
    rn=np.random.default_rng(760+mag);u=rn.uniform;H=r.Halo(rn)
    for k in range(8):
        a=k*pi/8*2.1+u(-.2,.2);q=A([math.cos(a),0,math.sin(a)]);h=A([q[0]*.32,1,q[2]*.32]);h/=np.linalg.norm(h);o=A([-q[2],0,q[0]]);lapok(H,q*.05-A([0,.02,0]),h,o,u(.85,1.02),u(.9,1.1),(.75,.006,0,.488,.488,0),q*.5+A([0,1.,0]),.95)
    return H
def egyed(i):
    H=(kaktusz,jozsua,bokor,csomo)[i%4](i//4);P,N,U,T=A(H.P,float),A(H.N,float),A(H.U,float),A(H.T,int);P/=max(P[:,1].max(),np.abs(P[:,[0,2]]).max()/1.05);return P,N,U,T
def csomag(L,nev):
    fej=[];b=b""
    for p,n,u,t in L:n=n/np.maximum(1,np.linalg.norm(n,axis=1))[:,None];fej.append([len(p),t.size]);b+=np.round(p*30000).astype("<i2").tobytes()+np.round(n*127).astype(np.int8).tobytes()+np.round(u*30000).astype("<i2").tobytes()+t.astype("<u2").tobytes()
    j=json.dumps(fej).encode();j+=b" "*(-len(j)%4);open(KI+"/props/uj/"+nev,"wb").write(gzip.compress(len(j).to_bytes(4,"little")+j+b,9,mtime=0));print(nev,"háromszög",[len(t) for _,_,_,t in L])
# ---------- kövek ----------
def zaj(p,mag,fr):
    """sima térbeli zaj, -1..1"""
    from mathutils import noise
    return A([noise.noise(Vector(q*fr)+Vector((mag*7.1,mag*3.3,mag*5.7))) for q in p])
def haloba(v,t):me=bpy.data.meshes.new("k");me.from_pydata(v.tolist(),[],t.tolist());me.update();o=bpy.data.objects.new("k",me);bpy.context.collection.objects.link(o);return o
def ritkit(v,t,db):
    """részletes test -> kevés háromszög, a felületirány és a takartság a részletesből"""
    bvh=BVHTree.FromPolygons([Vector(q) for q in v],[list(map(int,q)) for q in t]);o=haloba(v,t);m=o.modifiers.new("d","DECIMATE");m.ratio=db/len(t);dg=bpy.context.evaluated_depsgraph_get();me=o.evaluated_get(dg).to_mesh();me.calc_loop_triangles()
    P=A([q.co[:] for q in me.vertices]);T=A([q.vertices[:] for q in me.loop_triangles]);VN=A([q.normal[:] for q in me.vertices]);rn=np.random.default_rng(5);D=rn.normal(size=(40,3));D/=np.linalg.norm(D,axis=1)[:,None];N=[]
    for p,n0 in zip(P,VN):
        s=[];n=A(n0)
        for c,nn,_,_ in bvh.find_nearest_range(Vector(p),.10*max(.4,np.ptp(v[:,1]))):s.append(A(nn))
        if s:q=np.sum(s,axis=0);n=q/(np.linalg.norm(q)+1e-6)*.7+n*.3;n/=np.linalg.norm(n)
        o_=Vector(p)+Vector(n)*.03;d=[Vector(q if np.dot(q,n)>0 else -q) for q in D];sz=sum(1 for q in d if q.y>-.05 and bvh.ray_cast(o_,q,1.2)[0] is None or q.y<=-.05 and False);ossz=len(d);N.append(n*np.clip(.30+.95*sz/ossz,.35,1))
    bpy.data.objects.remove(o);return P,A(N),T
def tomb(i):
    """rétegek mentén hasadt homokkőtömb"""
    rn=np.random.default_rng(800+i);bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5,radius=1);o=bpy.context.object;v=A([q.co[:] for q in o.data.vertices])[:,[0,2,1]];t=A([q.vertices[:] for q in o.data.polygons])[:,::-1];bpy.data.objects.remove(o)
    for k in range(11):
        n=rn.normal(size=3);n[1]*=.45 if k>2 else 2.2;n/=np.linalg.norm(n);d=rn.uniform(.52,.80);q=v@n;v=v-np.outer(np.maximum(0,q-d),n)*.93 # sík hasadási lapok
    v*=A([[1.15,.72,.95],[.90,1.05,.82],[1.35,.50,1.05],[1.0,.85,1.15]][i]);y=v[:,1]*9+zaj(v,i,1.1)*1.2;ret=(np.abs((y%1)-.5)*2)**5;hz=v*[1,0,1];v=v-hz*(ret*.075)[:,None];v+=v/np.linalg.norm(v,axis=1)[:,None]*(zaj(v,i+9,2.3)*.075+zaj(v,i+3,6.5)*.022)[:,None]
    v[:,1]-=np.percentile(v[:,1],14);v/=np.abs(v[:,[0,2]]).max();P,N,T=ritkit(v,t,(150,150,130,170)[i]);return P,N,np.zeros((len(P),2)),T
def kocsoport():
    rn=np.random.default_rng(830);PP=[];NN=[];TT=[]
    for k in range(5):
        a=k*2.4;R=(.40,.24,.30,.17,.21)[k];bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3,radius=1);o=bpy.context.object;v=A([q.co[:] for q in o.data.vertices])[:,[0,2,1]];t=A([q.vertices[:] for q in o.data.polygons])[:,::-1];bpy.data.objects.remove(o)
        for _ in range(8):n=rn.normal(size=3);n/=np.linalg.norm(n);v=v-np.outer(np.maximum(0,v@n-rn.uniform(.5,.78)),n)
        v=v*[1,.68,.85]+[0,.28,0];P,N,T=ritkit(v,t,26);PP.append(P*R+[math.cos(a)*.62*(k>0),0,math.sin(a)*.62*(k>0)]);TT.append(T+sum(map(len,NN)));NN.append(N)
    P=np.concatenate(PP);return P/max(1,np.abs(P).max()),np.concatenate(NN),np.zeros((len(P),2)),np.concatenate(TT)
def tanuhegy(i):
    """törmeléklejtő, fölötte bordázott függőleges fal, párkány, sapka (1 a talp sugara)"""
    rn=np.random.default_rng(850+i);na,Rf,ma,ny=((150,.50,.62,1.),(170,.70,.40,1.7),(120,.27,1.02,1.))[i];ff=rn.uniform(0,6.28,8);a=np.arange(na)/na*2*pi
    hul=lambda a,k,fz:np.interp((a*k/2/pi+fz)%k,np.arange(k+1),np.r_[(q:=np.random.default_rng(int(fz*1e4)+k).uniform(-1,1,k)),q[0]])
    bord=lambda y:.17*(1-np.abs(hul(a,9 if i!=2 else 5,ff[0])))**3+.070*(1-np.abs(hul(a+.10*math.sin(y*6),26 if i!=2 else 14,ff[1])))**2;alap=1+.16*hul(a,5,ff[2])+.10*hul(a,8,ff[3])
    S=[(0,1.0,1),(.10,.86,1),(.22,.735,1),(.34,.635,.9),(.40,.585,.15),(.52,.565,0),(.66,.555,0),(.78,.54,0),(.80,.50,0),(.90,.49,0),(.975,.478,0),(1.,.44,0),(1.0,.22,0)];V=[];U=[]
    for y,q,tm in S:
        k=(q-.44)/(.56);R=(Rf*(.88+.24*(q-.44)/.15) if q<=.59 else Rf*1.12+(1-Rf*1.12)*((q-.585)/.415));R=R*(1+(alap-1)*(1.-.4*tm))*(1-bord(y)*(1-.60*tm)*(q>.3));yy=ma*(y+(.05*hul(a,6,ff[4]) if .5<y<.99 else 0)+(.03*hul(a,4,ff[5]) if y>=.97 else 0)-.02*(y==0))
        V+=np.c_[R*np.cos(a),np.broadcast_to(yy,na),R*np.sin(a)*(1/ny if ny!=1 else .86)].tolist();U+=[[tm,0]]*na
    V.append([0,ma*1.0,0]);U.append([0,0]);T=[]
    for j in range(len(S)-1):
        for k in range(na):p,q=j*na+k,j*na+(k+1)%na;T+=[[p,p+na,q],[q,p+na,q+na]]
    for k in range(na):T.append([(len(S)-1)*na+k,len(V)-1,(len(S)-1)*na+(k+1)%na])
    V,T,U=A(V),A(T),A(U);P,N,T=ritkit(V,T,(620,680,460)[i]);y=P[:,1]/ma;R=np.hypot(P[:,0],P[:,2]*(ny if ny!=1 else 1/.86));return P,N,np.c_[np.clip((.42-y)/.07,0,1),0*y],T
if "ko" in _s:ko()
if "ag" in _s:agak()
if "fa" in _s:csomag([egyed(i) for i in range(4)],"s_fak.bin")
if "tv" in _s:pf.TORZS[-.12]=(.165,.225,.085);pf.TORZS[-.5]=(.225,.185,.135);pf.tavoli(egyed,"s")
if "sz" in _s:csomag([tomb(i) for i in range(4)]+[kocsoport()]+[tanuhegy(i) for i in range(3)],"s_ko.bin")
