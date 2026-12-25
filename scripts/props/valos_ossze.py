"""A valos_palyak.py eredményeiből: lib/valos-adat.js, és ugyanez a vonal méterben más motoroknak (Unreal): tracks/valodi-vonalak.json. Használat: python valos_ossze.py <gyorsítótár>"""
import json,sys,glob,os
D={os.path.basename(f)[:-5]:json.load(open(f)) for f in sorted(glob.glob(sys.argv[1]+'/*.json'))}
K="/* Valódi versenypályák mért nyomvonala és magassága. Generált fájl: scripts/props/valos_palyak.py, valos_ossze.py\n   p: Float32 x,y,z (m; x kelet, z dél) 8 méterenként, base64; t: térképkép; x0,z0,W,H: a környék rácsa (20 m) az assets/tex/valos/<id>.bin fájlban\n   Nyomvonal: Melbourne, Mexikóváros, Las Vegas, Szingapúr, Baku: bacinger/f1-circuits, MIT, © 2019-2025 Tomislav Bacinger; a többi © OpenStreetMap contributors (ODbL 1.0); a nyers vonal: scripts/props/valos_vonal.json. Domborzat: Terrain Tiles (Mapzen, AWS). Borítás: © ESA WorldCover 2021, CC BY 4.0. */\n"
open(os.path.dirname(os.path.abspath(__file__))+'/../../lib/valos-adat.js','w').write(K+"export const VALOS={\n"+",\n".join(f' "{k}":'+json.dumps(v,separators=(',',':')) for k,v in D.items())+"};\n")
import base64,struct
M=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/valos_vonal.json'));o={}
for k,v in D.items():
    if k not in M:continue
    b=base64.b64decode(v['p']);f=struct.unpack(f'<{len(b)//4}f',b);o[k]=dict(hossz_m=v['L'],hivatalos_m=M[k]['hossz'],kozep=M[k]['kozep'],forras={'osm':'OpenStreetMap, ODbL 1.0'}.get(M[k]['forras'],'bacinger/f1-circuits, MIT'),pontok=[[round(f[i],2),round(f[i+2],2),round(f[i+1],2)] for i in range(0,len(f),3)])
L="A valódi versenypályák középvonala méterben, 8 méterenként, zárt kör, menetirányban, az első pont a rajtvonal. pontok: [x kelet, y dél, z fel]; Unrealben 100-zal szorozva, tengelycsere nélkül helyes (X=x, Y=y, Z=z), így nem tükröződik. Kézzel nem szerkeszthető, a scripts/props/valos_ossze.py írja."
open(os.path.dirname(os.path.abspath(__file__))+'/../../tracks/valodi-vonalak.json','w').write('{"leiras":'+json.dumps(L,ensure_ascii=False)+',"palyak":{\n'+',\n'.join(f'"{k}":'+json.dumps(v,ensure_ascii=False,separators=(',',':')) for k,v in o.items())+'}}\n')
print(len(D),'pálya')
