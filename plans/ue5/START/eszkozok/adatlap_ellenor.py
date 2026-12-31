#!/usr/bin/env python3
"""python3 ellenor.py adat/N13.json …  – formai ellenőrzés"""
import json,sys,re
CAT=['Autó','Forgalom és egyéb jármű','Karakter','Nézőtér és tömeg','Pálya és útfelület','Pályaszegély és berendezés','Box és műhely','Épület és építmény','Látványosság','Növényzet','Terep és víz','Égbolt és időjárás','Fény','Effekt','Kis tárgy']
bad=0
for p in sys.argv[1:]:
    E=[]
    try: d=json.load(open(p,encoding='utf-8'))
    except Exception as e: print(p,'NEM OLVASHATÓ',e); bad+=1; continue
    for k in ['id','csoport','nev_munka','orszag','hely','adatok','karakter','kornyezet','szinek','kanyarok','tetelek','bizonytalan']:
        if k not in d: E.append('hiányzik: '+k)
    if E: print(p,E); bad+=1; continue
    own=d['id'][0]=='L'; mn=70 if own else 40; a=d['adatok']
    for k in ['hossz_m','kanyarok','irany','szintkulonbseg_m','szelesseg_m','tipus']:
        if k not in a: E.append('adatok.'+k+' hiányzik')
    if len(d['tetelek'])<mn: E.append(f"csak {len(d['tetelek'])} tétel, legalább {mn} kell")
    for i,t in enumerate(d['tetelek']):
        if t.get('kat') not in CAT: E.append(f'{i}. tétel: ismeretlen kategória {t.get("kat")}')
        if t.get('sav') not in ('közeli','közép','távoli','égbolt'): E.append(f'{i}. tétel: sáv {t.get("sav")}')
        if len(t.get('reszlet',''))<25 or not t.get('nev') or not t.get('hol'): E.append(f'{i}. tétel hiányos: {t.get("nev")}')
    n=[t['nev'].strip().lower() for t in d['tetelek'] if t.get('nev')]
    if len(set(n))<len(n): E.append('ismétlődő tételnevek: '+str({x for x in n if n.count(x)>1}))
    for k in ['rabokovek','kifutok','falak','szekek','hangsuly']:
        v=d['szinek'].get(k)
        if not v or not all(re.fullmatch(r'#[0-9A-Fa-f]{6}',c) for c in v): E.append('szinek.'+k+' hibás: '+str(v))
    if abs(len(d['kanyarok'])-(a.get('kanyarok') or 0))>2 and (a.get('kanyarok') or 0)<40: E.append(f"kanyarlista {len(d['kanyarok'])}, adat {a.get('kanyarok')}")
    if not own and not d.get('forrasok'): E.append('nincs forrás')
    if own and len(d.get('latvanypillanatok',[]))<6: E.append('legalább 6 látványpillanat kell')
    print(p,'RENDBEN' if not E else E[:12],len(d['tetelek']),'tétel',len(d['kanyarok']),'kanyar'); bad+=bool(E)
sys.exit(bad)
