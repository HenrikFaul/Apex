#!/usr/bin/env python3
"""Pályaépítő és ellenőrző saját tervezésű pályákhoz.
Használat: python3 epito.py L01.json   → nyomvonal, ellenőrzés, L01_terkep.png
A JSON "nyomvonal" mezője:
  "elemek": [{"t":"S","len":320,"nev":"célegyenes"}, {"t":"C","deg":95,"R":45,"lc":25,"nev":"..."} ...]   (deg: + jobb, - bal; lc: átmeneti ív hossza)
     Pontosan KÉT egyenesnél "zaro": true – ezek hosszát a program számolja ki, hogy a kör bezáródjon (ne legyenek párhuzamosak).
     A kanyarszögek összege +360, -360 (vagy 0 nyolcas alaknál).
  "szintek": [[0,0],[0.12,18],...,[1,0]]   ([a kör hányada, magasság m]; az első és az utolsó azonos)
  "szelesseg": 14            "keresztezes": [{"alul_nev":"...","felul_nev":"..."}]   (csak ha a pálya keresztezi önmagát)
"""
import json,sys,math
import numpy as np
def path(el,ds=2.0):
    x=z=0.0; h=0.0; P=[(0.,0.,0.,0.)]; S=[0.0]; tag=[]; s=0.0
    for i,e in enumerate(el):
        if e['t']=='S': L=e['len']; k=lambda u:0.0
        else:
            a=math.radians(e['deg']); R=e['R']; lc=min(e.get('lc',20),abs(a)*R*.95); arc=abs(a)*R-lc; L=arc+2*lc; km=math.copysign(1/R,a)
            k=lambda u,L=L,lc=lc,km=km: km*min(1,u/lc if lc else 1,(L-u)/lc if lc else 1)
        n=max(1,int(math.ceil(L/ds))) if L>0 else 0
        for j in range(n):
            d=L/n; kk=k((j+.5)*d); hm=h+kk*d/2; x+=math.sin(hm)*d; z-=math.cos(hm)*d; h+=kk*d; s+=d; P.append((x,z,h,kk)); S.append(s); tag.append(i)
    return np.array(P),np.array(S),tag
def solve(el):
    zi=[i for i,e in enumerate(el) if e['t']=='S' and e.get('zaro')]
    if len(zi)!=2: return None,'pontosan két "zaro" egyenes kell'
    tot=sum(e['deg'] for e in el if e['t']=='C')
    if abs(abs(tot)-360)>.01 and abs(tot)>.01: return None,f'a kanyarszögek összege {tot}, de +360, -360 vagy 0 kell'
    b=[dict(e) for e in el]
    for i in zi: b[i]['len']=0
    P,_,_=path(b); end=P[-1,:2]; h=0; H={}
    for i,e in enumerate(b):
        if i in zi: H[i]=h
        if e['t']=='C': h+=math.radians(e['deg'])
    A=np.array([[math.sin(H[zi[0]]),math.sin(H[zi[1]])],[-math.cos(H[zi[0]]),-math.cos(H[zi[1]])]])
    if abs(np.linalg.det(A))<.15: return None,'a két záró egyenes közel párhuzamos, válassz mást'
    L=np.linalg.solve(A,-end)
    if L.min()<20: return None,f'a záró egyenesek számolt hossza {L.round(1).tolist()} m, legalább 20 m kell: módosíts szöget, sugarat vagy hosszt'
    for i,l in zip(zi,L): b[i]['len']=float(round(l,3))
    return b,None
def check(d):
    N=d['nyomvonal']; el,err=solve(N['elemek'])
    if err: return None,[err],{}
    P,S,tag=path(el); L=S[-1]; w=N.get('szelesseg',14); E=[]
    gap=math.hypot(*P[-1,:2]); 
    if gap>.5: E.append(f'nem záródik: {gap:.2f} m')
    lv=np.array(N['szintek'],float); f=S/L
    if abs(lv[0,0])>1e-9 or abs(lv[-1,0]-1)>1e-9 or abs(lv[0,1]-lv[-1,1])>.01: E.append('a szintek első eleme 0, az utolsó 1 legyen, azonos magassággal')
    m=(np.roll(lv[:,1],0)); x=lv[:,0]; t=np.gradient(m,x) if len(x)>2 else np.zeros(len(x)); t[0]=t[-1]=(t[0]+t[-1])/2
    j=np.clip(np.searchsorted(x,f,side='right')-1,0,len(x)-2); dx=x[j+1]-x[j]; u=(f-x[j])/dx; y=(2*u**3-3*u**2+1)*m[j]+(u**3-2*u**2+u)*dx*t[j]+(-2*u**3+3*u**2)*m[j+1]+(u**3-u**2)*dx*t[j+1]
    gr=np.abs(np.gradient(y,S))*100
    if gr.max()>14: E.append(f'túl meredek: {gr.max():.1f}% (legfeljebb 14%) a kör {f[int(gr.argmax())]:.2f} részén')
    Rmin=1/max(1e-9,np.abs(P[:,3]).max())
    if Rmin<11: E.append(f'túl szűk ív: {Rmin:.1f} m')
    q=P[::3,:2]; ys=y[::3]; Q=S[::3]; cr=[]
    for a in range(0,len(q)):
        dd=np.hypot(q[:,0]-q[a,0],q[:,1]-q[a,1]); sd=np.abs(Q-Q[a]); sd=np.minimum(sd,L-sd); bad=np.where((dd<w+9)&(sd>w*4+60))[0]
        for b in bad:
            if b>a: cr.append((Q[a],Q[b],dd[b],abs(ys[a]-ys[b])))
    ok=bool(N.get('keresztezes'))
    c2=[c for c in cr if not(ok and c[3]>=6.5)]
    if c2: c=min(c2,key=lambda c:c[2]); E.append(f'a pálya {len(c2)} mintán túl közel megy önmagához, pl. s={c[0]:.0f} és s={c[1]:.0f} m között {c[2]:.0f} m, szintkülönbség {c[3]:.1f} m (párhuzamos szakasznál legalább {w+9} m, hídnál legalább 6,5 m szintkülönbség kell)')
    st=max((e['len'] for e in el if e['t']=='S'),default=0); M=dict(hossz_m=round(L,1),kanyar=sum(e['t']=='C' for e in el),legnagyobb_egyenes_m=round(st),legkisebb_iv_m=round(Rmin,1),szintkulonbseg_m=round(float(y.max()-y.min()),1),legnagyobb_lejtes_szazalek=round(float(gr.max()),1),keresztezes=len(cr)>0)
    if not 3000<=L<=9000: E.append(f'a hossz {L:.0f} m; 3000 és 9000 m között legyen')
    return dict(P=P,S=S,y=y,tag=tag,el=el,w=w),E,M
def draw(r,fn,title=''):
    from PIL import Image,ImageDraw
    P=r['P'][:,:2]; mn,mx=P.min(0),P.max(0); W=1100; k=(W-120)/max(mx-mn); im=Image.new('RGB',(W,int((mx-mn)[1]*k)+150),(16,20,28)); d=ImageDraw.Draw(im); T=lambda p:((p[0]-mn[0])*k+60,(p[1]-mn[1])*k+80); y=r['y']; a,b=y.min(),max(y.max(),y.min()+1)
    for i in range(len(P)-1): c=(y[i]-a)/(b-a); d.line([T(P[i]),T(P[i+1])],fill=(int(70+185*c),int(170-60*c),int(235-170*c)),width=max(3,int(r['w']*k)))
    p=T(P[0]); d.ellipse([p[0]-7,p[1]-7,p[0]+7,p[1]+7],fill=(255,255,255)); s=0; n=0
    for i,e in enumerate(r['el']):
        if e['t']=='C':
            n+=1; j=[q for q,t in enumerate(r['tag']) if t==i]
            if j: q=T(P[j[len(j)//2]]); d.text((q[0]+8,q[1]-6),str(n),fill=(255,255,255))
    d.text((20,20),title+'   (kék: alacsony, narancs: magas; fehér pont: rajt)',fill=(230,235,240)); im.save(fn)
if __name__=='__main__':
    p=sys.argv[1]; d=json.load(open(p,encoding='utf-8')); r,E,M=check(d); print('ADATOK',json.dumps(M,ensure_ascii=False)); print('HIBÁK',E if E else 'nincs')
    if r: draw(r,p.replace('.json','_terkep.png'),d.get('nev_munka','')); print('térkép:',p.replace('.json','_terkep.png'))
