/* A valódi vonalon futó városi pályák és a Hungaroring díszletei a valódi helyükön (x kelet, z dél, méter a pálya közepétől; a helyek az OpenStreetMap / Overture alaprajzaiból valók).
   HELYEK[pálya]["név" vagy "név|a régi hely a kör arányában"]:
     {p:[x,z], r: szabadon hagyott kör sugara, s: méretarány (szám vagy [x,y,z]), ry: elforgatás, v: magasság a víz fölött}   pontos hely a térképen
     {f, o, w: hossz}   a kör arányában megadott hely, o méterre a tengelytől (jobbra pozitív)
     0   nem kell, mert a valódi épület, víz vagy hegyoldal áll a helyén
   A nyomvonal és ezek a helyek a valóságot követik: ránézésre nem mozdíthatók el (docs/VALODI_PALYAK.md). */
const H=(x,z,r,o={})=>({p:[x,z],r,...o}),F=(f,o,w=26)=>({f,o,w});
export const VAROS={ /* utca: ilyen közel kell valódi háznak állnia, hogy az út mellé házsor kerüljön */
  monaco:{utca:15},"las-vegas":{utca:42},singapore:{utca:26},baku:{utca:20}};
export const HELYEK={
  monaco:{rockCliff:0,monacoChapel:H(-353,-41,24),monacoBalconyRow:F(.03,-27,150),monacoCasinoSquare:H(250,-213,50),monacoHarborV2:F(.785,-66,0),poolDeck:F(.789,29,66),monacoRascasse:F(.875,33,40),
    "bigScreen|0.14":F(.105,34),"bigScreen|0.46":F(.690,30),"bigScreen|0.82":F(.955,-34),"stand:lelato_a|0.24":F(.728,31,96),"stand:lelato_a|0.68":F(.838,-30,82)},
  "las-vegas":{"curved:VELTRA RESORT":H(18,-1136,125,{s:1.75}),"curved:MIRAGE RESORT":H(86,-1440,110,{s:2}),"hotel:NORDWALD|0.112":H(-186,-835,95,{s:2.2}),"hotel:NORDWALD|0.47":H(-296,-565,95,{s:1.4}),
    "hotel:MIRAGE BAY":H(-500,-215,95),"hotel:LAGUNA|0.184":H(-981,368,120,{s:1.6}),"hotel:LAGUNA|0.775":H(-1101,765,70,{s:1.45}),"hotel:PALAZZO":H(-905,-14,110),"hotel:ALPENRING|0.258":H(-573,8,92,{s:1.35}),
    "hotel:ALPENRING|0.955":H(-14,130,75,{s:.8}),"hotel:VELTRA|0.205":H(-427,441,70,{s:1.8}),"hotel:VELTRA|0.845":H(-501,705,85,{s:1.6}),"hotel:ROSSA TOWER":H(-762,694,62,{s:2}),"hotel:ROSSA CASINO":H(-492,-338,75,{s:1.5}),
    fountain:H(-782,425,105,{s:1.35}),eiffel:H(-578,440,46,{s:1.58}),ledSphere:H(328,-534,95),ferrisWheel:H(-215,-130,60,{s:1.6}),
    "bigScreen|0.1":F(.545,36),"bigScreen|0.235":F(.685,-36),"bigScreen|0.315":F(.262,-36),"bigScreen|0.372":F(.395,38),"bigScreen|0.745":F(.90,36),
    "stand:lelato_c|0.332":F(.292,40,122),"stand:lelato_c|0.615":F(.455,38,98),"stand:lelato_c|0.905":F(.986,40,110)},
  "abu-dhabi":{redRoofArena:H(143,-1600,240,{s:[3.4,1.25,3.4]}),"curved:ROSSA MARINA":0,"curved:MIRAGE BAY":0,fountain:0,ferrisWheel:0,"bigScreen|0.16":F(.2,-36),"bigScreen|0.62":F(.40,40),"bigScreen|0.86":F(.70,36)},
  singapore:{esplanadeDomes:H(-295,98,85,{s:1.35}),lotusMuseum:H(144,485,48),sgBayWater:0,sgBayLion:H(-391,429,24),sgHelixBridge:H(262,350,20,{s:[1.75,1,1],ry:1.15,v:3}),ferrisWheel:H(569,141,66),fountain:0,
    "wonder-szuperfa|0.135":H(640,968,1),"wonder-szuperfa|0.142":H(668,985,1,{s:1.15}),"wonder-szuperfa|0.128":H(690,962,1),"wonder-szuperfa|0.15":H(655,1010,1),"wonder-szuperfa|0.02":H(700,1000,1),"wonder-szuperfa|0.03":H(622,1000,1),"wonder-szuperfa|0.52":H(676,1032,1),"wonder-szuperfa|0.53":H(610,960,1),"wonder-szuperfa|0.9":H(715,970,1),
    "hotel:ROSSA TOWER":H(34,3,62),"hotel:NORDWALD":H(200,50,46,{s:.85}),"hotel:VELTRA":H(86,-302,60),"hotel:LAGUNA":H(77,-168,58),"hotel:ALPENRING":H(-135,-99,74),"curved:MIRAGE BAY":H(-502,-289,60,{s:1.5}),
    "stand:lelato_b|0.065":F(.985,34,106),"stand:lelato_b|0.5":F(.478,-34,92),"stand:lelato_b|0.88":F(.80,36,102),
    "bigScreen|0.12":F(.045,34),"bigScreen|0.44":F(.30,34),"bigScreen|0.76":F(.762,-34),"bigScreen|0.92":F(.888,34)},
  baku:{flameTowers:H(-1231,1008,115),maidenTower:H(-311,315,22),carpetMuseum:H(-454,1015,50),twistTower:H(1445,-499,34,{s:1.7}),flagSquare:H(332,2050,10),ferrisWheel:H(-400,1330,40,{s:.62}),fountain:0,
    "hotel:VELTRA":H(738,-349,50),"hotel:LAGUNA":H(1327,-608,50),"hotel:ALPENRING":H(1489,-313,62,{s:1.5}),"hotel:ROSSA TOWER":H(-500,606,56,{s:.75}),"hotel:NORDWALD":H(1625,-771,90),"curved:MIRAGE BAY":H(1940,-833,50,{s:1.2}),
    "stand:lelato_a|0.02":F(.012,34,108),"stand:lelato_a|0.52":F(.82,34,98),"stand:lelato_a|0.9":F(.925,34,98),
    "bigScreen|0.1":F(.075,36),"bigScreen|0.38":F(.30,34),"bigScreen|0.64":F(.70,36),"bigScreen|0.84":F(.875,36)},
  hungaroring:{frHouse:0,church:0,"bigScreen|0.2":F(.17,-34),"bigScreen|0.5":F(.595,34),"bigScreen|0.78":F(.985,-36)}};
/* A körhöz kötött többi elem valódi helye: alagút, hidak, várfal, útfeletti táblák */
export const SZAKASZ={monaco:{alagut:[.452,.548]},"abu-dhabi":{hotel:.835,hid:[.185,.375]},baku:{varfal:[[.432,.598,-1,3.4,8.6]],torony:.487,hid:[.17,.66]},"las-vegas":{hid:[.16,.62,.745]},singapore:{hid:[.27,.66]},
  hungaroring:{hid:[.225,.69]}};
/* 0: nem kell · {p}|{f,o}: a valódi hely · undefined: nincs bejegyzés */
export function varosHely(id,nev,f){const T=HELYEK[id];if(!T)return;nev=nev.replace(/ROSSA|APEX/,"ROSSA");const a=T[nev+"|"+f];return a!==undefined?a:T[nev];}
export const szakasz=(id,k,alap)=>{const s=SZAKASZ[id];return s&&s[k]!==undefined?s[k]:alap;};
/* a saját modellek alatti épületdobozok kimaradnak: {x,z,r} */
export const VAROS_KIHAGY=Object.fromEntries(Object.keys(HELYEK).map(id=>[id,Object.values(HELYEK[id]).filter(h=>h&&h.p&&h.r>12).map(h=>({x:h.p[0],z:h.p[1],r:h.r*.92}))]));
VAROS_KIHAGY.singapore.push({x:242,z:886,r:52},{x:298,z:785,r:50},{x:330,z:687,r:44});
/* szabadon hagyott körök a házsorok és a szórt házak elől */
export function varosHorgony(id,C){const l=[];for(const h of Object.values(HELYEK[id]||{})){if(!h)continue;
    if(h.p)l.push({x:h.p[0],z:h.p[1],r:h.r});else for(let u=-h.w/2+Math.min(10,h.w/2);h.w>0&&u<h.w/2;u+=20){const m=C.sampleAt(C.trackLen*h.f+u);l.push({x:m.pos.x+m.side.x*h.o,z:m.pos.z+m.side.z*h.o,r:26,ut:1});}}
  for(const[a,b,o]of szakasz(id,"varfal",[]))for(let s=a*C.trackLen;s<b*C.trackLen;s+=14){const m=C.sampleAt(s);l.push({x:m.pos.x+m.side.x*o*13,z:m.pos.z+m.side.z*o*13,r:22,ut:1});}
  const al=szakasz(id,"alagut",null);if(al)for(let s=al[0]*C.trackLen;s<al[1]*C.trackLen;s+=16){const m=C.sampleAt(s);l.push({x:m.pos.x,z:m.pos.z,r:30,ut:1});}
  return l;}
