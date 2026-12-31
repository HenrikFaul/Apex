"""ut.npy -> lib/dolomiti-palya.js (a pontok ~8 m-enként, különbségként tömörítve, mint a Garda-pályánál)"""
import numpy as np, json, sys, os
ITT=os.path.dirname(os.path.abspath(__file__));m=sys.argv[1];u=np.load(m+"/ut.npy");J=json.load(open(m+"/ut.json"));h=J["hely"];L=J["L"]
K="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_";p=np.round(u[::4,:3]*10).astype(int);s=""
for a,b in zip(p,p[1:]):
    d=b-a
    for v in d[:2]:q=int(v)+2048;s+=K[q//64]+K[q%64]
    s+=K[int(d[2])+32]
cp=u[np.linspace(0,len(u),110,endpoint=False).astype(int),:2];c=(cp.min(0)+cp.max(0))/2;r=(cp.max(0)-cp.min(0)).max()*1.08;cp=(cp-c)/r+.5
D=lambda n:h[n]
sz=dict(varosveg=D("varosveg"),torri=D("torri"),falzarego=D("falzarego"),valparola=D("valparola"),badia=D("badia"),corvara=D("corvara"),gardena=D("gardena"),sella=D("sella"),pordoi=D("pordoi"),arabba=D("arabba"),colle=D("colle"),giau=D("giau"),pocol=D("pocol"),cel=round(L-560),hossz=round(L))
szek=[("Cortina & Falzarego",0),("Valparola & Val Badia",sz["valparola"]-120),("Passo Gardena",sz["corvara"]),("Passo Sella",sz["gardena"]+260),("Passo Pordoi",round((sz["sella"]+sz["pordoi"])/2)),("Arabba – Colle Santa Lucia",sz["arabba"]-250),("Passo Giau",sz["colle"]+500),("Pocol – Cortina",sz["giau"]+420)]
o='''/* GRAN PREMIO DELLE DOLOMITI — a hathágós kör (Cortina – Falzarego – Valparola – Val Badia – Gardena – Sella – Pordoi – Arabba – Colle Santa Lucia – Giau – Cortina)
   egyetlen, kb. %.1f km-es körbe sűrítve. x kelet, z dél, y a cortinai rajt fölött, méterben. Készíti: scripts/props/dolomiti_utvonal.py, dolomiti_palya_ki.py */
const K="%s",P="%s";
const fejt=(P,x,z,y)=>{const o=[[x/10,y/10,z/10]],j=i=>K.indexOf(P[i]);for(let i=0;i<P.length;i+=5){x+=j(i)*64+j(i+1)-2048;z+=j(i+2)*64+j(i+3)-2048;y+=j(i+4)-32;o.push([x/10,y/10,z/10]);}return o;};
export const DPONTOK=fejt(P,%d,%d,%d);
/* nevezetes helyek a rajttól mért méterben */
export const DS=%s;
export const DSZEKTOR=%s;
/* valódi tengerszint a játékbeli magasságból (1224 m a rajt, 2240 m a Sella) */
export const tengerszint=y=>1224+y*%.4f;
export const DOLOMITI={id:"dolomiti",name:"Gran Premio delle Dolomiti — La Corona dei Sei Passi",country:"Olaszország",city:"Cortina d'Ampezzo",length_km:%.1f,corners:%d,type:"országút",
  environment:"hegyi út, hat hágó",time_of_day:"reggeltől alkonyig",priority:1,series:`${MARKA.nev} Dolomiti`,landmarks:["Cinque Torri","Sassolungo","Marmolada","Ra Gusela"],track_width_m:11.5,elevation:"meredek",
  dolomiti:true,vizszintes:true,mintak:4600,pontok:DPONTOK,control_points:%s};
'''%(L/1000,K,s,p[0,0],p[0,1],p[0,2],json.dumps(sz,separators=(",",":")).replace('"',''),json.dumps(szek,ensure_ascii=False,separators=(",",":")),1016/u[:,2].max(),L/1000,78,"["+",".join("{x:%.3f,y:%.3f}"%tuple(q) for q in cp)+"]")
open(os.path.join(ITT,"..","..","lib","dolomiti-palya.js"),"w").write(o);print(sz)
