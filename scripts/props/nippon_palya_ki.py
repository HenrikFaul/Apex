"""ut.npy -> lib/nippon-palya.js (tömörített pontok, helyek, a tó és a Tokiói-öböl partvonala) és tavak.json a domborzathoz. Használat: python nippon_palya_ki.py <munkamappa>"""
import numpy as np, json, sys, os
ITT=os.path.dirname(os.path.abspath(__file__));m=sys.argv[1];u=np.load(m+"/ut.npy");J=json.load(open(m+"/ut.json"));h=J["hely"];L=J["L"];F=.8
K="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_";p=np.round(u[::4,:3]*10).astype(int);s=""
for a,b in zip(p,p[1:]):
    d=b-a
    for v in d[:2]:q=int(v)+2048;s+=K[q//64]+K[q%64]
    s+=K[int(d[2])+32]
cp=u[np.linspace(0,len(u)-1,130).astype(int),:2];c=(cp.min(0)+cp.max(0))/2;r=(cp.max(0)-cp.min(0)).max()*1.08;cp=(cp-c)/r+.5
def part(s0,s1,o,lep=32):
    """az úttal párhuzamos partvonal: o méterre jobbra (+) vagy balra (-); o lehet függvény is"""
    n=max(2,int(abs(s1-s0)/lep));ki=[]
    for q in np.linspace(s0,s1,n):
        i=min(len(u)-4,max(3,int(round(q/2))));a,b=u[i+3,:2],u[i-3,:2];t=(a-b)/np.linalg.norm(a-b);w=o(q) if callable(o) else o;e=u[i,:2]+np.array([-t[1],t[0]])*w;ki.append((float(e[0]),float(e[1])))
    return ki
X=lambda *l:[(x*F,z*F) for x,z in l]
def ip(*k):xs,ys=zip(*k);return lambda s:float(np.interp(s,xs,ys))
A,SZ,PA,B1,B2,W,R1,R2=[h[k] for k in("ashi","szamuraj","part","baybridge","baybridgevege","wangan","rainbow","rainbowvege")]
TO=dict(
 ashi=dict(y=209.6,p=part(A-260,SZ+30,ip((A-260,-60),(A,-19),(A+700,-17),(SZ-700,-26),(SZ-520,-17),(SZ-60,-17),(SZ+30,-34)))+X((-2860,1120),(-3000,960),(-3220,860),(-3450,830))),
 obol=dict(y=209.6,p=part(SZ-450,SZ-150,ip((SZ-450,30),(SZ-400,17),(SZ-200,17),(SZ-150,30)))+X((-2430,1350),(-2330,1250),(-2160,1230),(-2050,1390),(-2110,1600),(-2230,1700))),
 tenger=dict(y=-2.4,p=X((-700,6600),(300,3900),(1150,3380),(1650,3180))+part(PA,B1-60,ip((PA,60),(PA+300,34),(B1-60,26)))+part(B1-70,PA+140,ip((PA+140,-60),(PA+400,-40),(B1-70,-28)))+X((2080,2740),(1800,2480),(1680,2080),(1800,1760),(2040,1640))
   +part(B2-30,R1-90,ip((B2-30,34),(B2+300,60),(W+300,85),(R1-600,85),(R1-90,34)))+part(R1-90,W+900,ip((R1-90,-34),(R1-500,-60),(W+900,-95)))+X((2760,500),(2850,60),(3050,-330),(3500,-560),(4000,-650),(4330,-620),(4760,-640),(5300,-900),(6500,-1200),(9500,-1200),(9500,6600))))
json.dump(TO,open(m+"/tavak.json","w"))
sz=dict(h);sz.pop("eleje");sz.update(rajt=300,hossz=round(L))
szek=[["Fujiyoshida – a Fudzsi lába",0],["Hakone Turnpike – cseresznyefa-alagút",h["turnpike"]-420],["Asi-tó – az álló szamuráj",A-260],["Hakone-szentély hágója",SZ+260],["Hakone Turnpike – őszi szerpentin",h["szerpentin"]-140],["Turnpike-lejtő",h["szerpentinvege"]+90],["Yokohama Bay Bridge",PA+300],["Wangan-autópálya",W-60],["Rainbow Bridge – hanabi",R1-320],["Sindzsuku – Sibuja neon",h["neon"]-330],["Aszakusza – sárkányünnep",h["asakusa"]-260],["Tokió – célegyenes",h["celegyenes"]-160]]
o='''/* GRAND PRIX NIPPON — Fujiyoshida (Fudzsi, Chureito-pagoda) – Hakone Turnpike – Asi-tó – Hakone-szentély – Yokohama Bay Bridge – Wangan – Rainbow Bridge –
   Sindzsuku/Sibuja – Aszakusza – tokiói célkapu: a valódi 224 km-es út kb. %.1f km-re sűrítve, nyílt pálya rajttól célig.
   x kelet, z dél, y a Tokiói-öböl fölött, méterben. Készíti: scripts/props/nippon_utvonal.py, nippon_palya_ki.py */
const K="%s",P="%s";
const fejt=(P,x,z,y)=>{const o=[[x/10,y/10,z/10]],j=i=>K.indexOf(P[i]);for(let i=0;i<P.length;i+=5){x+=j(i)*64+j(i+1)-2048;z+=j(i+2)*64+j(i+3)-2048;y+=j(i+4)-32;o.push([x/10,y/10,z/10]);}return o;};
export const NPONTOK=fejt(P,%d,%d,%d);
/* nevezetes helyek a pálya elejétől mért méterben */
export const NS=%s;
export const NSZEKTOR=%s;
/* vizek: vízszint és partvonal */
export const NTAVAK=%s;
/* a Fudzsi közepe és csúcsa */
export const FUDZSI=[%d,%d];
/* valódi tengerszint a játékbeli magasságból (865 m Fujiyoshida, 995 m a hágó) */
export const tengerszint=y=>Math.max(2,y*3.472);
export const NIPPON={id:"nippon",name:"Grand Prix Nippon — Fuji – Hakone – Tokió",country:"Japán",city:"Tokió",length_km:%.1f,corners:%d,type:"országút",
  environment:"vulkán, cseresznyefák, hegyi út, öbölhidak, éjszakai Tokió",time_of_day:"reggeltől éjszakáig",priority:1,series:`${MARKA.nev} Nippon`,landmarks:["Fudzsi","Szamuráj-kolosszusok","Rainbow Bridge","Tokyo Tower"],track_width_m:12,elevation:"meredek",
  dolomiti:true,nippon:true,nyilt:true,vizszintes:true,rajt:NS.rajt,cel:NS.cel,mintak:5600,pontok:NPONTOK,control_points:%s};
'''%(L/1000,K,s,p[0,0],p[0,1],p[0,2],json.dumps(sz,separators=(",",":")).replace('"',''),json.dumps(szek,ensure_ascii=False,separators=(",",":")),"{"+",".join(k+":{y:%.1f,p:%s}"%(v["y"],json.dumps([[round(a),round(b)] for a,b in v["p"]],separators=(",",":"))) for k,v in TO.items())+"}",-7700*F,300*F,(h["cel"]-300)/1000,64,"["+",".join("{x:%.3f,y:%.3f}"%tuple(q) for q in cp)+"]")
open(os.path.join(ITT,"..","..","lib","nippon-palya.js"),"w").write(o);print(sz)
