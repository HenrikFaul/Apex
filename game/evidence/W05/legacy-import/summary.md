# W05 legacy-import jelentes (karanten, W05 4.3)

Forras: `tracks/tracks.json` (csak olvasva), **27 palya** (a specifikacio 31-et emlit; a forras es a tracks/TRACKS.md 27-et tartalmaz — hianyzo palyat nem talalunk ki).

**Eredmeny: 19 PASS jelolt, 8 FAIL.** Automatikus javitas nem tortent.
A PASS jeloltek `data/tracks/_candidates/` alatt vannak fiktiv nevvel; meg nem kiadhato palyak (W16 dont).
Minden palyanal figyelmeztetes: magassagprofil es doles a forrasban nincs (lapos/0 fok helykitolto),
a kepaarany a normalizalt forrasbol nem ellenorizheto, a kontrollpont ritka (12-17 db).

| Legacy id | Allapot | Nevleges (m) | Mert (m) | Elteres % | Rmin (m) | Gorbulet-ugras | Onmetszes | Parhuzamos tav. (m) | Ok / jelolt |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| monaco | FAIL | 3337 | 3337 | 0 | 3.2 | 0.1103 | 0 | 20.25 | minimalis sugar 3.2 m < 12 m; gorbulet-ugras 0.1103 /m (2 m-es mintan) > 0.02 /m kuszob; parhuzamos szakaszok tavolsaga 20.25 m <= 26 m (szelessegosszeg+4) s=830.2/890.3 |
| las-vegas | PASS | 6201 | 6201 | 0 | 76.54 | 0.0013 | 0 | 58.78 | Sólyomvölgyi Pálya (cand-solyomvolgyi-palya) |
| abu-dhabi | PASS | 5281 | 5281 | 0 | 127.3 | 0.0012 | 0 | 59.61 | Ezüstéjszakai Utcai Kör (cand-ezustejszakai-utcai-kor) |
| singapore | PASS | 4940 | 4940 | 0 | 82.27 | 0.0015 | 0 | 59.02 | Öbölparti Nagydíj Pálya (cand-obolparti-nagydij-palya) |
| baku | PASS | 6003 | 6003 | 0 | 26.75 | 0.0034 | 0 | 59.01 | Szélkapu Utcai Kör (cand-szelkapu-utcai-kor) |
| hungaroring | PASS | 4381 | 4381 | 0 | 19.43 | 0.0052 | 0 | 58.49 | Dombháti Ring (cand-dombhati-ring) |
| spa | PASS | 7004 | 7004 | 0 | 45.93 | 0.0021 | 0 | 58.71 | Fenyőfás Hegyi Pálya (cand-fenyofas-hegyi-palya) |
| silverstone | PASS | 5891 | 5891 | 0 | 24.7 | 0.0035 | 0 | 59.08 | Repülőtér-széli Kör (cand-repuloter-szeli-kor) |
| monza | PASS | 5793 | 5793 | 0 | 73.62 | 0.0011 | 0 | 58.77 | Királyi Park Pálya (cand-kiralyi-park-palya) |
| suzuka | FAIL | 5807 | 5807 | 0 | 73.17 | 0.0014 | 1 | 15.15 | be nem jelentett onmetszes 1 helyen (s=1370.2/4610.8); koruljaras nem egyszeres (winding=0); parhuzamos szakaszok tavolsaga 15.15 m <= 30 m (szelessegosszeg+4) s=1360.2/4600.8 |
| interlagos | PASS | 4309 | 4309 | 0 | 15.17 | 0.0089 | 0 | 45 | Tóparti Dombkör (cand-toparti-dombkor) |
| cota | PASS | 5513 | 5513 | 0 | 21.06 | 0.0041 | 0 | 59.06 | Csillagvölgyi Pálya (cand-csillagvolgyi-palya) |
| zandvoort | PASS | 4259 | 4259 | 0 | 23.19 | 0.0041 | 0 | 59 | Homokdűnés Parti Kör (cand-homokdunes-parti-kor) |
| red-bull-ring | PASS | 4318 | 4318 | 0 | 18.93 | 0.0058 | 0 | 59.21 | Bikaszarv Ring (cand-bikaszarv-ring) |
| bahrain | PASS | 5412 | 5412 | 0 | 18.22 | 0.0061 | 0 | 59.21 | Sivatagi Éjszakai Kör (cand-sivatagi-ejszakai-kor) |
| jeddah | PASS | 6174 | 6174 | 0 | 26.28 | 0.0033 | 0 | 59.21 | Tengerparti Gyorskör (cand-tengerparti-gyorskor) |
| melbourne | FAIL | 5278 | 5278 | 0 | 10.76 | 0.0156 | 0 | 59.27 | minimalis sugar 10.76 m < 12 m |
| shanghai | FAIL | 5451 | 5451 | 0 | 8.43 | 0.0234 | 0 | 51.01 | minimalis sugar 8.43 m < 12 m; gorbulet-ugras 0.0234 /m (2 m-es mintan) > 0.02 /m kuszob |
| miami | PASS | 5412 | 5412 | 0 | 20.42 | 0.0048 | 0 | 59.1 | Öbölhíd Pálya (cand-obolhid-palya) |
| imola | PASS | 4909 | 4909 | 0 | 12.66 | 0.0116 | 0 | 59.35 | Erdei Sikán Kör (cand-erdei-sikan-kor) |
| barcelona | FAIL | 4657 | 4657 | 0 | 7.63 | 0.0281 | 0 | 43.39 | minimalis sugar 7.63 m < 12 m; gorbulet-ugras 0.0281 /m (2 m-es mintan) > 0.02 /m kuszob |
| montreal | FAIL | 4361 | 4361 | 0.0001 | 5.84 | 0.045 | 0 | 31.18 | minimalis sugar 5.84 m < 12 m; gorbulet-ugras 0.045 /m (2 m-es mintan) > 0.02 /m kuszob |
| mexico-city | FAIL | 4304 | 4304 | 0 | 8.93 | 0.0209 | 0 | 54.03 | minimalis sugar 8.93 m < 12 m; gorbulet-ugras 0.0209 /m (2 m-es mintan) > 0.02 /m kuszob |
| qatar | FAIL | 5419 | 5419 | 0 | 9.77 | 0.018 | 0 | 59.48 | minimalis sugar 9.77 m < 12 m |
| le-mans | PASS | 13626 | 13626 | 0 | 14.85 | 0.0074 | 0 | 59.04 | Hosszúegyenes Endurance Kör (cand-hosszuegyenes-endurance-kor) |
| daytona | PASS | 4023 | 4023 | 0 | 371.39 | 0.0002 | 0 | 59.96 | Háromívű Parti Ring (cand-haromivu-parti-ring) |
| nurburgring-gt | PASS | 20832 | 20832 | 0 | 16.45 | 0.0064 | 0 | 59.02 | Sötét Erdei Kör (cand-sotet-erdei-kor) |

Kuszobok: hossz-elteres <=2%, Rmin >=12 m, szelesseg 8-20 m, emelkedo <=12% (nem ellenorizheto),
gorbulet-ugras <=0,02 /m 2 m-es mintan, nincs be nem jelentett onmetszes, egyszeres koruljaras,
parhuzamos szakaszok tavolsaga > szelessegosszeg + 4 m (iv-tavolsag >60 m, |cos(irany)|>0,7, 10 m mintazas).
Meresi modszer: centripetal Catmull-Rom,
2 m-es ivhossz-mintak, irany +-4 m hurbol.
