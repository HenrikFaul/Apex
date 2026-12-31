"""ut.npy -> lib/helvetia-palya.js (tömörített pontok, helyek, tavak partvonala) és tavak.json a domborzathoz. Használat: python helvetia_palya_ki.py <munkamappa>"""
import numpy as np, json, sys, os
ITT=os.path.dirname(os.path.abspath(__file__));m=sys.argv[1];u=np.load(m+"/ut.npy");J=json.load(open(m+"/ut.json"));h=J["hely"];L=J["L"];F=.9
K="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_";p=np.round(u[::4,:3]*10).astype(int);s=""
for a,b in zip(p,p[1:]):
    d=b-a
    for v in d[:2]:q=int(v)+2048;s+=K[q//64]+K[q%64]
    s+=K[int(d[2])+32]
cp=u[np.linspace(0,len(u),120,endpoint=False).astype(int),:2];c=(cp.min(0)+cp.max(0))/2;r=(cp.max(0)-cp.min(0)).max()*1.08;cp=(cp-c)/r+.5
def part(s0,s1,o,lep=36):
    """az úttal párhuzamos partvonal: o méterre jobbra (+) vagy balra (-); o lehet függvény is"""
    n=max(2,int(abs(s1-s0)/lep));ki=[]
    for q in np.linspace(s0,s1,n):
        i=int(round((q%L)/2))%len(u);a,b=u[(i+3)%len(u),:2],u[i-3,:2];t=(a-b)/np.linalg.norm(a-b);w=o(q) if callable(o) else o;e=u[i,:2]+np.array([-t[1],t[0]])*w;ki.append((float(e[0]),float(e[1])))
    return ki
X=lambda *l:[(x*F,z*F) for x,z in l]
def ip(*k):xs,ys=zip(*k);return lambda s:float(np.interp(s,xs,ys))
B,HE,SB=h["burgenstock"],h["hergiswil"],h["seebrucke"]
TO=dict(
 luzern=dict(y=-2.2,p=X((900,-2300),(1300,-2215),(1650,-2120),(1900,-2085))+part(B-230,B+430,ip((B-230,95),(B-60,66),(B+260,66),(B+430,90)))+X((3150,-1960),(3480,-1890),(3690,-1750))+part(HE-60,h["galeria"]+900,ip((HE-60,34),(HE+60,15),(HE+330,15),(HE+360,13),(h["galeria"]+500,14),(h["galeria"]+900,20)))+X((3660,205),(3300,215),(3000,235),(2600,235),(2230,280),(2090,390),(2120,500),(2250,575),(2600,598),(2850,602),(3000,598),(3240,625),(3340,720),(3250,830),(3060,862),(2925,840))+part(h["kapell"]-150,L+215,9.4,24)+X((1030,850),(850,790),(560,650),(330,420),(230,60),(140,-600),(200,-1300),(480,-1900))),
 brienz=dict(y=26.6,p=X((-3560,1750))+part(h["interlaken"]+70,h["brienz"]+30,ip((h["interlaken"]+70,40),(h["interlaken"]+200,15),(h["brienz"]-60,15),(h["brienz"]+30,45)))+X((-3250,-790),(-2950,-740),(-2700,-420),(-2560,100),(-2540,700),(-2680,1300),(-2950,1720),(-3300,1840))),
 lungern=dict(y=54.0,p=part(h["lungern"]-330,h["lungern"]+230,-46)+X((-870,-2850),(-960,-3180),(-1250,-3420),(-1620,-3440),(-1900,-3230),(-1960,-2960))),
 sarnen=dict(y=7.4,p=part(h["sarnen"]-60,h["sarnen"]+560,ip((h["sarnen"]-60,30),(h["sarnen"]+80,17),(h["sarnen"]+420,17),(h["sarnen"]+560,40)))+X((520,-2330),(480,-2050),(240,-1850),(-120,-1830),(-330,-2010),(-340,-2260))))
json.dump(TO,open(m+"/tavak.json","w"))
sz={k:h[k] for k in h if k!="cel0"};sz.update(rajt=h["grindelwald"]+110,cel=round(L-560),hossz=round(L))
szek=[["Pilatus-szurdok",0],["Grindelwald – az Eiger lába",h["grindelwald"]-140],["Lauterbrunnen – Staubbach",h["staubbach"]-760],["Iseltwald – Brienzi-tó",h["interlaken"]-120],["Brünig-hágó",h["brienz"]+160],["Lungern & Sarnen",h["brunig"]+330],["Bürgenstock",h["stansstad"]+60],["Hergiswil – Pilatus-part",h["hergiswil"]-420],["Luzern – óváros",h["musegg"]-160],["Luzern – Kapellbrücke",h["seebrucke"]-40]]
o='''/* GRAND PRIX HELVETIA — Grindelwald – Lauterbrunnen – Brienzi-tó – Brünig – Lungern – Bürgenstock – Hergiswil – Luzern, kb. %.1f km-es körbe sűrítve.
   A futam a grindelwaldi rajtnál (DS.rajt) indul és a luzerni kapunál (0 m) ér célba; további körökre alagút és erdei emelkedő vezet vissza.
   x kelet, z dél, y a Vierwaldstätti-tó partja fölött, méterben. Készíti: scripts/props/helvetia_utvonal.py, helvetia_palya_ki.py */
const K="%s",P="%s";
const fejt=(P,x,z,y)=>{const o=[[x/10,y/10,z/10]],j=i=>K.indexOf(P[i]);for(let i=0;i<P.length;i+=5){x+=j(i)*64+j(i+1)-2048;z+=j(i+2)*64+j(i+3)-2048;y+=j(i+4)-32;o.push([x/10,y/10,z/10]);}return o;};
export const HPONTOK=fejt(P,%d,%d,%d);
/* nevezetes helyek a célvonaltól mért méterben */
export const HS=%s;
export const HSZEKTOR=%s;
/* tavak: vízszint és partvonal */
export const TAVAK=%s;
/* valódi tengerszint a játékbeli magasságból (436 m a tópart, 1034 m Grindelwald) */
export const tengerszint=y=>436+y*%.4f;
export const HELVETIA={id:"helvetia",name:"Grand Prix Helvetia — Grindelwald – Luzern",country:"Svájc",city:"Luzern",length_km:%.1f,corners:74,type:"országút",
  environment:"hegyi út, tópart, óváros",time_of_day:"reggeltől alkonyig",priority:1,series:`${MARKA.nev} Helvetia`,landmarks:["Eiger","Staubbach-vízesés","Bürgenstock","Kapellbrücke"],track_width_m:11.5,elevation:"meredek",
  dolomiti:true,helvetia:true,vizszintes:true,rajt:HS.rajt,mintak:5000,pontok:HPONTOK,control_points:%s};
'''%(L/1000,K,s,p[0,0],p[0,1],p[0,2],json.dumps(sz,separators=(",",":")).replace('"',''),json.dumps(szek,ensure_ascii=False,separators=(",",":")),"{"+",".join(k+":{y:%.1f,p:%s}"%(v["y"],json.dumps([[round(a),round(b)] for a,b in v["p"]],separators=(",",":"))) for k,v in TO.items())+"}",598/u[:,2].max(),L/1000,"["+",".join("{x:%.3f,y:%.3f}"%tuple(q) for q in cp)+"]")
open(os.path.join(ITT,"..","..","lib","helvetia-palya.js"),"w").write(o);print(sz)
