"""Tour de Tatras, 2. szakasz: tárgyak, nézők, kerítések és korlátok helye -> lib/tatra-targyak.js (ODbL-adatbázis).
Használat: python tatra_targyak.py <csomag/tatra>"""
import json,numpy as np,os,sys
from scipy.spatial import cKDTree
from tatra_terep import ut_,S0,S1,RAJT,CEL,OX,OZ
cs,P,U,SJ,S=ut_();OY=float(U[int(RAJT/8),1]);T=json.load(open(cs+"/palya/targyak.json"));R=np.array(T["sorok"],float);NV=[n.split(".")[-1] for n in T["elemek"]]
i0,i1=int(S0/8),int(S1/8);u=U[i0:i1+1].astype(float);d,i=cKDTree(u[:,[0,2]]).query(R[:,[1,3]])
p=u[::2,:3];h=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];SK=lambda s:float(np.interp(s-S0,np.arange(len(p))*16,h))
a,b=u[np.minimum(i+1,len(u)-1)],u[np.maximum(i-1,0)];old=np.sign((R[:,1]-u[i,0])*-(a-b)[:,2]+(R[:,3]-u[i,2])*(a-b)[:,0])  # +1 = menetirány szerint jobbra
CS={"zdiar_haz_b":"zdiar_haz_a","villa_b":"villa_a","koliba_podhale_b":"koliba_podhale_a","koliba_kis_alkony":"koliba_kis","szenaboglya_b":"szenaboglya_a","szenaboglya_c":"szenaboglya_a","sziklatomb_b":"sziklatomb_a","sziklatomb_d":"sziklatomb_c","tormelek_a":"sziklatomb_a","tormelek_b":"sziklatomb_c","sziklafal_b":"sziklafal_a","sziklafal_d":"sziklafal_c","sziklafal_e":"sziklafal_f","kanyarnyil_sarga_bal":"kanyarnyil_sarga","tehen_c":"tehen_a","solyom":"sas","zaszlo_apex":"zaszlo_tdt","goral_haz_c":"zdiar_haz_c","racshid_b":"racshid","molino_a":"molino_b","molino_d":"molino_b"}
KELL=set("koliba_zdiar koliba_podhale_a koliba_kis zdiar_haz_a zdiar_haz_c ronkhaz_kis villa_a szallo templom kapolna altanka pajta racshid racshid_veg racshid_veg_b hatarkapu hatarjel vizeses kis_vizeses sziklafal_a sziklafal_c sziklafal_f sziklatomb_a sziklatomb_c sziklatomb_e legelokerites fakerites sin felsovezetek pad_asztal napernyo_fa szenaboglya_a tehen_a tehen_b boleny_a boleny_b boleny_c sas farakas viragladak medve_all kanyarnyil_sarga molino_b zaszlo_sk zaszlo_tdt tabla_hod".split())
ki={};nez=[];sat=[];ved=[];hely=[]
for k in range(len(R)):
    if d[k]>450:continue
    n=NV[int(R[k,0])];n=CS.get(n,n);x,y,z=R[k,1]-OX,R[k,2]-OY,R[k,3]-OZ;s=SK(S0+i[k]*8.);rot=-(R[k,4]+90)*np.pi/180
    if n in KELL:ki.setdefault(n,[]).append([round(x*10),round(z*10),round(y*10),round((rot%(2*np.pi))*100),round(R[k,5]*100)])
    elif n.startswith("csoport_allo"):nez.append([round(x*10),round(z*10)])
    elif n=="fudomb_kellek_sator":sat.append([round(x*10),round(z*10),round((rot%(2*np.pi))*100)])
    elif n=="vedokerites_hajlo":ved.append((round(s),int(old[k])))
    elif n.startswith(("tabla_sk_hely_","tabla_pl_hely_")):hely.append([n.split("_")[-1],round(s),int(old[k])])
V=[]
for o in(-1,1):
    q=sorted(a for a,b in ved if b==o);c=None
    for a in q:
        if c and a-c[1]<20:c[1]=a
        else:
            c=[a,a];V.append([c,o])
V=[[a-2,b+2,o] for(a,b),o in V if b-a>6]
HE={"s0":0,"rajt":RAJT,"cel":CEL,"hatar":26965.,"podspady":27540.,"zdiar":33648.,"viaduktA":43284.,"viaduktB":43424.,"vizeses":43424.,"boleny":50600.,"lomnica":52648.,"kotlina":43656.}
HE={k:round(SK(max(v,S0)),1) for k,v in HE.items()};HE["hossz"]=round(h[-1],1)
J=lambda o:json.dumps(o,separators=(",",":"),ensure_ascii=False)
f=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","..","lib","tatra-targyak.js")
open(f,"w").write("""/* Tour de Tatras, 2. szakasz: épületek, kerítések, állatok, nézők helye. Ez a fájl adatbázis, a játék kódjától külön áll.
   © OpenStreetMap contributors, Overture Maps Foundation — Open Database License 1.0 (https://opendatacommons.org/licenses/odbl/1-0/).
   Készíti: scripts/props/tatra_targyak.py. TARGY: név -> [x dm, z dm, magasság dm, elfordulás 1/100 rad, méret %%]; HELY: méter az út elejétől. */
export const HELY=%s;
export const TARGY=%s;
export const NEZO=%s,SATOR=%s,VEDO=%s,NEVTABLA=%s;
"""%(J(HE),J({k:sum(v,[]) for k,v in ki.items()}),J(sum(nez,[])),J(sum(sat,[])),J(V),J(hely)))
print(os.path.getsize(f)//1024,"kB",HE,{k:len(v) for k,v in ki.items()},len(nez),len(sat),V[:4],len(V),hely)
