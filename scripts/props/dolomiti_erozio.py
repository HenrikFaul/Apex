"""Dolomitok: hegyformálás erózióval. Vízgyűjtő szerinti mederbevágás (implicit), rétegenként eltérő falmeredekség, törmelékkúpok a vízmosások torkában."""
import heapq
import numpy as np
from numba import njit
DX=np.array([1,1,0,-1,-1,-1,0,1]);DY=np.array([0,1,1,1,0,-1,-1,-1]);DL=np.array([1,2**.5]*4)
@njit(cache=True)
def folyas(h,fix,c):
    """gödörmentes lefolyás: vevő cella és feldolgozási sorrend (elárasztás a rögzített cellák felől, kupacos)"""
    H,W=h.shape;n=H*W;rec=np.arange(n);sor=np.empty(n,np.int64);k=0;kesz=np.zeros(n,np.uint8);hp=[(0.,0)];hp.pop()
    for i in range(n):
        if fix[i//W,i%W]:heapq.heappush(hp,(h[i//W,i%W],i));kesz[i]=1
    while hp:
        v,i=heapq.heappop(hp);sor[k]=i;k+=1;y=i//W;x=i%W
        for q in range(8):
            a=y+DY[q];b=x+DX[q]
            if a<0 or b<0 or a>=H or b>=W:continue
            j=a*W+b
            if kesz[j]:continue
            kesz[j]=1;rec[j]=i;heapq.heappush(hp,(max(v+1e-4,h[a,b]),j))
    # a legmeredekebb szomszéd, ha a már feldolgozottak között van (természetesebb vízhálózat)
    hely=np.empty(n,np.int64)
    for q in range(k):hely[sor[q]]=q
    for q in range(k):
        i=sor[q];y=i//W;x=i%W
        if fix[y,x]:continue
        bs=0.
        for e in range(8):
            a=y+DY[e];b=x+DX[e]
            if a<0 or b<0 or a>=H or b>=W:continue
            j=a*W+b;s=(h[y,x]-h[a,b])/(DL[e]*c)
            if s>bs and hely[j]<q:bs=s;rec[i]=j
    return rec,sor[:k]
@njit(cache=True)
def bevag(h,fix,K,c,dt,m,rec,sor):
    H,W=h.shape;A=np.full(H*W,c*c)
    for q in range(len(sor)-1,-1,-1):
        i=sor[q];j=rec[i]
        if j!=i:A[j]+=A[i]
    for q in range(len(sor)):
        i=sor[q];j=rec[i];y=i//W;x=i%W
        if j==i or fix[y,x]:continue
        d=c*(1. if (abs(j-i)==1 or abs(j-i)==W) else 2**.5);f=K[y,x]*dt*A[i]**m/d;hj=h[j//W,j%W]
        if h[y,x]>hj:h[y,x]=(h[y,x]+f*hj)/(1+f)
    return A
@njit(cache=True)
def omlas(h,fix,tab,y0,dy,elt,c,n):
    """a fal nem lehet meredekebb a rétege szilárdságánál: tab a megengedett lejtés magasság szerint"""
    H,W=h.shape;nt=len(tab)
    for it in range(n):
        for y in range(H) if it%2==0 else range(H-1,-1,-1):
            for x in range(W) if it%4<2 else range(W-1,-1,-1):
                if fix[y,x]:continue
                v=h[y,x];mi=v
                for e in range(8):
                    a=y+DY[e];b=x+DX[e]
                    if a<0 or b<0 or a>=H or b>=W:continue
                    g=h[a,b]
                    if g>=v:continue
                    k=int((g+elt[y,x]-y0)/dy);k=0 if k<0 else nt-1 if k>=nt else k;t=g+tab[k]*DL[e]*c
                    if t<mi:mi=t
                h[y,x]=mi
@njit(cache=True)
def kupok(S,t0,c,n):
    """törmelékkúp: a magvak magasságából a szög szerint kifutó felület (nagyobb távolságban laposabb)"""
    H,W=S.shape
    for it in range(n):
        for y in range(H) if it%2==0 else range(H-1,-1,-1):
            for x in range(W) if it%4<2 else range(W-1,-1,-1):
                v=S[y,x]
                for e in range(8):
                    a=y+DY[e];b=x+DX[e]
                    if a<0 or b<0 or a>=H or b>=W:continue
                    t=S[a,b]-t0[y,x]*DL[e]*c
                    if t>v:v=t
                S[y,x]=v
