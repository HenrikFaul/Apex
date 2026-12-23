#!/usr/bin/env python3
"""Valódi domborzat egy pálya köré, Unreal Landscape-hez.
Használat:  python domborzat.py ../nyomvonal/N11.json --meret 8064 --pont 2017 --ki N11_kozel.png
            python domborzat.py ../nyomvonal/N11.json --meret 48000 --pont 1009 --ki N11_tavol.png   (távoli hegyek)
Kell hozzá: pip install rasterio numpy pillow
Forrás: Copernicus DEM GLO-30/90, szabadon használható, ezzel a felirattal a stáblistában:
  „© DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA; all rights reserved”
A magasság felszínmodell (házak, fák teteje is benne van): közelre csak alapnak jó, az út mentén a nyomvonal magassága az irányadó.
"""
import argparse,json,math,os
import numpy as np
os.environ.setdefault('GDAL_DISABLE_READDIR_ON_OPEN','EMPTY_DIR'); os.environ.setdefault('AWS_NO_SIGN_REQUEST','YES')
import rasterio
from PIL import Image
def nyit(la,lo):
    for b,c in (('30m','10'),('90m','30')):
        a=f"{'N' if la>=0 else 'S'}{abs(la):02d}_00_{'E' if lo>=0 else 'W'}{abs(lo):03d}_00"; n=f'Copernicus_DSM_COG_{c}_{a}_DEM'
        try: return rasterio.open(f'/vsicurl/https://copernicus-dem-{b}.s3.amazonaws.com/{n}/{n}.tif')
        except rasterio.errors.RasterioIOError: pass
    return None   # tenger: nincs csempe, a magasság 0
def main():
    p=argparse.ArgumentParser(); p.add_argument('palya'); p.add_argument('--meret',type=float,default=8064); p.add_argument('--pont',type=int,default=2017); p.add_argument('--ki',default='domborzat.png'); a=p.parse_args()
    d=json.load(open(a.palya,encoding='utf-8')); la0,lo0=d['origo_szelesseg_hosszusag']; q=np.array(d['pontok']); cx,cz=(q[:,0].min()+q[:,0].max())/2,(q[:,1].min()+q[:,1].max())/2
    kx=math.cos(math.radians(la0))*111320; ky=111132-559.8*math.cos(2*math.radians(la0)); g=np.linspace(-a.meret/2,a.meret/2,a.pont); X,Z=np.meshgrid(cx+g,cz+g); lon=lo0+X/kx; lat=la0-Z/ky; H=np.zeros(X.shape)
    for la in range(math.floor(lat.min()),math.floor(lat.max())+1):
        for lo in range(math.floor(lon.min()),math.floor(lon.max())+1):
            s=(np.floor(lat)==la)&(np.floor(lon)==lo)
            if not s.any(): continue
            r=nyit(la,lo)
            if r is None: continue
            with r:
                m=.01; w=rasterio.windows.from_bounds(lon[s].min()-m,lat[s].min()-m,lon[s].max()+m,lat[s].max()+m,r.transform).round_offsets().round_lengths(); A=r.read(1,window=w,boundless=True,fill_value=0).astype(float); T=r.window_transform(w)
                c=(lon[s]-T.c)/T.a-.5; v=(lat[s]-T.f)/T.e-.5; c0=np.clip(np.floor(c).astype(int),0,A.shape[1]-2); v0=np.clip(np.floor(v).astype(int),0,A.shape[0]-2); fc,fv=np.clip(c-c0,0,1),np.clip(v-v0,0,1)
                H[s]=A[v0,c0]*(1-fc)*(1-fv)+A[v0,c0+1]*fc*(1-fv)+A[v0+1,c0]*(1-fc)*fv+A[v0+1,c0+1]*fc*fv
    lo_,hi=H.min(),H.max(); R=max(hi-lo_,1); Image.fromarray(np.round((H-lo_)/R*65535).astype(np.uint16)).save(a.ki)
    print(json.dumps(dict(fajl=a.ki,pont=a.pont,meret_m=a.meret,legalacsonyabb_m=round(lo_,1),legmagasabb_m=round(hi,1),unreal_landscape=dict(xy_meretezes=round(a.meret*100/(a.pont-1),4),z_meretezes=round(R/512*100,4),kozep_x_m=round(float(cx),1),kozep_z_m=round(float(cz),1),z_eltolas_m=round((lo_+hi)/2,2),megjegyzes='a kép felső széle észak; a z_eltolas a Landscape magassági helye')),ensure_ascii=False,indent=1))
main()
