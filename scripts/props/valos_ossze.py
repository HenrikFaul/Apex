"""A valos_palyak.py eredményeiből: lib/valos-adat.js. Használat: python valos_ossze.py <gyorsítótár>"""
import json,sys,glob,os
D={os.path.basename(f)[:-5]:json.load(open(f)) for f in sorted(glob.glob(sys.argv[1]+'/*.json'))}
K="/* Valódi versenypályák mért nyomvonala és magassága. Generált fájl: scripts/props/valos_palyak.py, valos_ossze.py\n   p: Float32 x,y,z (m; x kelet, z dél) 8 méterenként, base64; t: térképkép; x0,z0,W,H: a környék rácsa (20 m) az assets/tex/valos/<id>.bin fájlban\n   Nyomvonal: Melbourne, Mexikóváros, Las Vegas, Szingapúr, Baku: bacinger/f1-circuits, MIT, © 2019-2025 Tomislav Bacinger; a többi © OpenStreetMap contributors (ODbL 1.0); a nyers vonal: scripts/props/valos_vonal.json. Domborzat: Terrain Tiles (Mapzen, AWS). Borítás: © ESA WorldCover 2021, CC BY 4.0. */\n"
open(os.path.dirname(os.path.abspath(__file__))+'/../../lib/valos-adat.js','w').write(K+"export const VALOS={\n"+",\n".join(f' "{k}":'+json.dumps(v,separators=(',',':')) for k,v in D.items())+"};\n")
print(len(D),'pálya')
