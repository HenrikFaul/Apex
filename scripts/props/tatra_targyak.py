"""Tour de Tatras: tárgyak, nézők, kerítések és korlátok helye -> lib/tatra-targyak*.js (ODbL-adatbázis).
Használat: python tatra_targyak.py <csomag/tatra> - <szakasz: 1, 2, 3 vagy 4>"""
import json,numpy as np,os,sys
from scipy.spatial import cKDTree
from tatra_terep import ut_,S0,S1,RAJT,CEL,OX,OZ,SZ,VEG
cs,P,U,SJ,S=ut_();OY=float(U[int(RAJT/8),1]);T=json.load(open(cs+"/palya/targyak.json"));R=np.array(T["sorok"],float);NV=[n.split(".")[-1] for n in T["elemek"]]
i0,i1=int(S0/8),int(S1/8);u=U[i0:i1+1].astype(float);d,i=cKDTree(u[:,[0,2]]).query(R[:,[1,3]])
p=u[::2,:3];h=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];SK=lambda s:float(np.interp(s-S0,np.arange(len(p))*16,h))
a,b=u[np.minimum(i+1,len(u)-1)],u[np.maximum(i-1,0)];old=np.sign((R[:,1]-u[i,0])*-(a-b)[:,2]+(R[:,3]-u[i,2])*(a-b)[:,0])  # +1 = menetirány szerint jobbra
CS={"zdiar_haz_b":"zdiar_haz_a","villa_b":"villa_a","koliba_podhale_b":"koliba_podhale_a","koliba_kis_alkony":"koliba_kis","szenaboglya_b":"szenaboglya_a","szenaboglya_c":"szenaboglya_a","sziklatomb_b":"sziklatomb_a","sziklatomb_d":"sziklatomb_c","tormelek_a":"sziklatomb_a","tormelek_b":"sziklatomb_c","sziklafal_b":"sziklafal_a","sziklafal_d":"sziklafal_c","sziklafal_e":"sziklafal_f","kanyarnyil_sarga_bal":"kanyarnyil_sarga","tehen_c":"tehen_a","solyom":"sas","zaszlo_apex":"zaszlo_tdt","goral_haz_c":"zdiar_haz_c","racshid_b":"racshid","molino_a":"molino_b","molino_d":"molino_b","erdei_kocsi_b":"erdei_kocsi"}
if SZ=="1":
    del CS["goral_haz_c"];CS.update({"kanyarnyil_piros":"kanyarnyil_sarga","kanyarnyil_piros_bal":"kanyarnyil_sarga","zaszlo_pl":"zaszlo_tdt","zaszlo_sk":"zaszlo_tdt"})  # lengyel oldal
if SZ=="4":CS["zaszlo_pl"]="zaszlo_tdt"
KELL=set("koliba_zdiar koliba_podhale_a koliba_kis zdiar_haz_a zdiar_haz_c ronkhaz_kis villa_a szallo templom kapolna altanka pajta racshid racshid_veg racshid_veg_b hatarkapu hatarjel vizeses kis_vizeses sziklafal_a sziklafal_c sziklafal_f sziklatomb_a sziklatomb_c sziklatomb_e legelokerites fakerites sin felsovezetek pad_asztal napernyo_fa szenaboglya_a tehen_a tehen_b boleny_a boleny_b boleny_c sas farakas viragladak medve_all kanyarnyil_sarga molino_b zaszlo_sk zaszlo_tdt tabla_hod bacowka megallo_villamos".split())-(set("sin felsovezetek hatarkapu".split()) if SZ!="2" else set())-(set("racshid racshid_veg racshid_veg_b kis_vizeses sziklafal_c sziklafal_f zdiar_haz_a hatarjel".split()) if SZ=="1" else set())|(set("goral_haz_a goral_haz_b goral_haz_c goral_haz_d sajtosbode medve_kotalpon".split()) if SZ=="1" else set())|(set("sin medve_kotalpon alagut_portal gozmozdony erdei_kocsi allomas viztorony".split()) if SZ=="4" else set())
ki={};sin=[];nez=[];sat=[];ved=[];hely=[]
for k in range(len(R)):
    if d[k]>(300 if SZ=="1" and k%2 and NV[int(R[k,0])] in("pajta","ronkhaz_kis") else 450):continue
    n=NV[int(R[k,0])];n=CS.get(n,n);x,y,z=R[k,1]-OX,R[k,2]-OY,R[k,3]-OZ;s=SK(S0+i[k]*8.);rot=-(R[k,4]+90)*np.pi/180
    if n=="sin" and SZ=="3":sin.append((i[k]*8.,x,z,y))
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
HE={"s0":0,"rajt":RAJT,"cel":CEL,"olcza":4576.,"gyalog":4684.,"poronin":7800.,"hidA":6822.,"hidB":6938.,"alul":7454.,"hidC":9700.,"hidD":9768.,"kapolna":12024.,"bukowina":13560.,"boleny":13780.,"hidE":19284.,"hidF":19395.,"medve":19456.,"boleny2":20580.,"jurgow":20880.,"ret":23800.,"medve2":25715.} if SZ=="1" else {"s0":0,"rajt":RAJT,"cel":CEL,"gyalog":75962.,"csorba":77689.,"alagutA":78680.47,"alagutB":78934.62,"liptov":81320.,"boleny":86050.,"boleny2":87790.,"koliba":89230.,"vazec":90600.,"vychodna":92395.,"hybe":98459.,"hradok":104001.,"peter":107098.,"pribylina":111322.,"zarandok":113810.,"utolso":114740.,"gozos":117002.} if SZ=="4" else {"s0":0,"rajt":RAJT,"cel":CEL,"smokovec":58300.,"zapor":59500.,"hagy":63050.,"hidA":64503.,"hidB":64637.,"szivarvany":66000.,"hidC":68330.,"hidD":68460.,"gyalog":68602.,"erdo":70400.,"mengusovce":71800.,"legelo":72900.,"boleny":75050.} if SZ=="3" else {"s0":0,"rajt":RAJT,"cel":CEL,"hatar":26965.,"podspady":27540.,"zdiar":33648.,"viaduktA":43284.,"viaduktB":43424.,"vizeses":43424.,"boleny":50600.,"lomnica":52648.,"kotlina":43656.}
HE={k:round(SK(max(v,S0)),1) for k,v in HE.items()};HE["hossz"]=round(h[-1],1)
if SZ=="4":
    # hidak: eleje, vége, a völgy legnagyobb mélysége az út alatt; felüljárók: hely, szög az úthoz (fok)
    HE["hidak"]=[]
    for g in P["hidak"]:
        a,b=g["sStartM"],g["sEndM"]
        if S0<a<S1 and b-a>24:
            y=S[int(a//16):int(b//16)+2,8:12].astype(float);y[y==-32768]=np.nan;HE["hidak"].append([round(SK(a),1),round(SK(b),1),round(float(-np.nanmin(y)/100),1)])
    HE["felul"]=[]
    for k in range(len(R)):
        if NV[int(R[k,0])] in("feluljaro","feluljaro_b","feluljaro_ferde") and d[k]<9 and S0<S0+i[k]*8<S1:
            t=a_=np.degrees(np.arctan2(u[min(i[k]+1,len(u)-1),2]-u[i[k]-1,2],u[min(i[k]+1,len(u)-1),0]-u[i[k]-1,0]));w=(R[k,4]-t+90)%180-90;HE["felul"].append([round(SK(S0+i[k]*8.),1),round(float(w))])
# a villamosvágány: a 6 m-es síndarabokból összefűzött vonalak, 12 m-enként egy pont [x dm, z dm, magasság dm]
VG=[]
if sin:
    A=np.array(sin);q=A[:,1:3];ma=np.ones(len(A),bool);kd=cKDTree(q)
    while ma.any():
        k=np.where(ma)[0][np.argmin(A[ma,0])];agak=[]
        for _ in(0,1):
            l=[k];ma[k]=False
            while 1:
                D_,I_=kd.query(q[l[-1]],k=8,distance_upper_bound=9.5);c=[j for j,e in zip(I_,D_) if e<9.5 and ma[j]]
                if not c:break
                l.append(c[0]);ma[c[0]]=False
            agak.append(l)
        l=agak[1][:0:-1]+agak[0]
        if len(l)>12:VG.append(np.round(A[l][::2][:,1:]*10).astype(int).ravel().tolist())
    print("vágány",[len(v)//3 for v in VG])
J=lambda o:json.dumps(o,separators=(",",":"),ensure_ascii=False)
f=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","..","lib","tatra-targyak"+VEG+".js")
open(f,"w").write("""/* Tour de Tatras, %s. szakasz: épületek, kerítések, állatok, nézők helye. Ez a fájl adatbázis, a játék kódjától külön áll.
   © OpenStreetMap contributors, Overture Maps Foundation — Open Database License 1.0 (https://opendatacommons.org/licenses/odbl/1-0/).
   Készíti: scripts/props/tatra_targyak.py. TARGY: név -> [x dm, z dm, magasság dm, elfordulás 1/100 rad, méret %%]; HELY: méter az út elejétől. */
export const HELY=%s;
export const TARGY=%s;
export const NEZO=%s,SATOR=%s,VEDO=%s,NEVTABLA=%s,VAGANY=%s;
"""%(SZ,J(HE),J({k:sum(v,[]) for k,v in ki.items()}),J(sum(nez,[])),J(sum(sat,[])),J(V),J(hely),J(VG)))
print(os.path.getsize(f)//1024,"kB",HE,{k:len(v) for k,v in ki.items()},len(nez),len(sat),V[:4],len(V),hely)
