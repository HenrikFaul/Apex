"""Grand Prix Helvetia — a hegytömbök (Eiger, Wetterhorn, Jungfrau, a lauterbrunneni falak, Pilatus …) a dolomiti_hegyek.py faragójával.
Használat: python helvetia_hegyek.py <munkamappa> [név ...]  (előtte helvetia_utvonal, helvetia_palya_ki, helvetia_terep) -> assets/props/uj/d_h_hv_*.bin"""
import sys, os
ITT=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,ITT)
import dolomiti_terep, helvetia_terep
dolomiti_terep.HEGY.clear();dolomiti_terep.HEGY.update(helvetia_terep.HEGY)
import dolomiti_hegyek as d
for t in(d.CEL,d.SZEL,d.MER,d.CSU,d.CSM,d.MER2,d.VAG,d.KEM):t.clear()
d.CEL.update(hv_eiger=64000,hv_wetter=44000,hv_jungfrau=46000,hv_falj=46000,hv_falb=46000,hv_faulhorn=30000,hv_rothorn=36000,hv_schwarz=26000,hv_wiler=30000,hv_titlis=28000,hv_stanser=30000,hv_burgen=34000,hv_uri=24000,hv_lopper=42000,hv_pilatus=56000,hv_rigi=18000)
CS="hv_eiger hv_wetter hv_jungfrau hv_faulhorn hv_rothorn hv_schwarz hv_wiler hv_titlis hv_stanser hv_uri hv_pilatus hv_rigi".split();d.CSM.update({n:1.42 for n in CS});d.CSU.update({n:1.9 for n in CS}) # havasi csúcsok: a perem nem fal, hanem lejtő
d.MER2.update(hv_falj=1.6,hv_falb=1.6,hv_lopper=1.2,hv_burgen=1.2,hv_eiger=.50,hv_wetter=.42,hv_jungfrau=.42,hv_pilatus=.40,hv_titlis=.40,hv_faulhorn=.32,hv_rothorn=.34,hv_stanser=.33,hv_rigi=.28,hv_schwarz=.38,hv_wiler=.38,hv_uri=.40)
d.KEM.update(hv_falj=.5,hv_falb=.5,hv_burgen=.6,hv_lopper=.7);d.SZEL.update({n:1.5 for n in CS[2:]},hv_eiger=1.2,hv_wetter=1.2,hv_pilatus=1.15)
if __name__=="__main__":
    for n in sys.argv[2:] or helvetia_terep.HEGY:d.gen(n)
