/* Pályánkénti arculat. Minden pályának saját sora van: ég, fény, talaj, fák, hegyek, rázókő, lelátó, box, házak, hangulat.
   Magyarázat a mezőkhöz: docs/KARMENTES_5_TERV.md. Az itt nem megadott mező az alapértéket kapja. */

/* Égboltok: fájl, a nap vízszintes helye a képen, színszorzó, napmagasság, nap színe/ereje, köd színe/sűrűsége, égfény ereje */
import {MARKA} from "./marka.js";
export const SKIES={
  derus:{file:"sky-day",sunU:.605,tint:[1.18,1.18,1.2],elev:.52,sun:0xffe6c6,sunI:3.5,fog:0xb9cbd9,dens:.00055,hemi:.52},
  tiszta:{file:"sky-clear",sunU:.597,tint:[1.12,1.14,1.16],elev:.62,sun:0xfff1dc,sunI:3.9,fog:0xc2d2de,dens:.0004,hemi:.5},
  felhos:{file:"sky-cloud",sunU:.638,tint:[1.05,1.05,1.05],elev:.4,sun:0xfff0dc,sunI:3.1,fog:0xb2c4d4,dens:.0006,hemi:.6},
  paras:{file:"sky-mist",sunU:.468,tint:[1.15,1.17,1.2],elev:.45,sun:0xf4ece0,sunI:1.7,fog:0xb4bcc4,dens:.0015,hemi:1.0},
  delutan:{file:"sky-late",sunU:.599,tint:[1.1,1.06,1.0],elev:.32,sun:0xffd29a,sunI:3.7,fog:0xd0c8b8,dens:.0006,hemi:.48},
  este:{file:"sky-eve",sunU:.534,tint:[1.05,1.0,.98],elev:.24,sun:0xffbd80,sunI:3.4,fog:0xb9b4b2,dens:.0006,hemi:.5},
  lombard:{file:"sky-eve",sunU:.534,tint:[1.17,.97,.92],elev:.22,sun:0xffb070,sunI:3.5,fog:0xc4afa2,dens:.0006,hemi:.52},
  naplemente:{file:"sky-red",sunU:.642,tint:[1.05,.96,.96],elev:.17,sun:0xffa566,sunI:3.2,fog:0xb8a5a4,dens:.0007,hemi:.52},
  rozsa:{file:"sky-red",sunU:.642,tint:[2.15,1.38,1.06],elev:.15,sun:0xff9450,sunI:3.7,fog:0xe0ab9c,dens:.0007,hemi:.6},
  garda:{file:"sky-to",sunU:.580,tint:[1.16,1.14,1.16],elev:.33,sun:0xffd6a2,sunI:4.9,fog:0xb9cddb,dens:.000115,hemi:.62},
  riviera:{file:"sky-to",sunU:.580,tint:[1.34,1.18,1.04],elev:.36,sun:0xffd7a0,sunI:4.3,fog:0xcfc9bd,dens:.00034,hemi:.56},
  dolomiti:{file:"sky-day",sunU:.605,tint:[1.10,1.14,1.20],elev:.40,sun:0xffe0b4,sunI:4.7,fog:0xb7cadb,dens:.000085,hemi:.62},
  fudzsi:{file:"sky-late",sunU:.599,tint:[1.36,1.30,1.26],elev:.34,sun:0xffd49c,sunI:4.9,fog:0xdcd2c2,dens:.000085,hemi:.62},
  rioi:{file:"sky-day",sunU:.605,tint:[1.24,1.20,1.16],elev:.46,sun:0xffdfb0,sunI:5.1,fog:0xd3d8d6,dens:.00015,hemi:.56},
  barack:{file:"sky-eve",sunU:.534,tint:[1.34,.92,.78],elev:.15,sun:0xff9a62,sunI:3.5,fog:0xd9b3a6,dens:.0007,hemi:.62},
  attoro:{file:"sky-attor",sunU:.596,tint:[1.12,.96,.94],elev:.23,sun:0xffbf7c,sunI:4.0,fog:0xb7a491,dens:.00036,hemi:.56},
  arany:{file:"sky-arany",sunU:.611,tint:[1.12,1.00,.88],elev:.27,sun:0xffc27a,sunI:4.2,fog:0xd8b996,dens:.00046,hemi:.50},
  sugar:{file:"sky-sugar",sunU:.600,tint:[1.06,.92,.80],elev:.26,sun:0xffbb70,sunI:4.1,fog:0xd6b492,dens:.00050,hemi:.52},
  tort:{file:"sky-tort",sunU:.705,tint:[1.10,.98,.88],elev:.26,sun:0xffc488,sunI:4.0,fog:0xc0ab9c,dens:.00046,hemi:.54},
  florida:{file:"sky-tort",sunU:.705,tint:[1.16,.89,.86],elev:.24,sun:0xffb272,sunI:3.9,fog:0xc4a89c,dens:.00046,hemi:.54},
  homok:{file:"sky-homok",sunU:.615,tint:[1.04,.89,.84],elev:.21,sun:0xffb468,sunI:4.2,fog:0xe0bd92,dens:.00044,hemi:.50},
  sivatagi:{file:"sky-stars",sunU:.618,tint:[.17,.20,.33]},
  vadnyugat:{file:"sky-day",sunU:.605,tint:[1.40,1.34,1.28],elev:.36,sun:0xffd29a,sunI:5.0,fog:0xdcc4ac,dens:.00021,hemi:.52},
  havas:{file:"sky-cloud",sunU:.638,tint:[.93,.98,1.06]},
  borus:{file:"sky-rain",sunU:.457,tint:[.42,.52,.64]},
  csillagos:{file:"sky-stars",sunU:.618,tint:[.10,.13,.19]},
  varosi:{file:"sky-rain",sunU:.457,tint:[.050,.092,.215]},
  viharkek:{file:"sky-rain",sunU:.457,tint:[.062,.112,.27]},
  kekora:{file:"sky-red",sunU:.642,tint:[.17,.15,.34]},
  tokioi:{file:"sky-dusk",sunU:.577,tint:[.07,.088,.135]},
  alkony:{file:"sky-dusk",sunU:.577,tint:[.30,.24,.42]}};

/* Fafajták: 0-2 fenyő, 3-6 lombos, 7 bokor, 8 datolyapálma, 9 legyezőpálma, 10 kókuszpálma, 11 ciprus, 12 mandulafenyő, 13 tölgy,
   14 nyír, 15 eukaliptusz, 16 cseresznye, 17 platán, 18 akácia, 19 sövény, 20 dűnefű, 21 trópusi lombos, 22 bambusz, 23 sivatagi bokor */
const D={env:null,sky:"derus",night:"varosi",ground:"grass",tint:[1,1,1],trees:[[4,3],[5,3],[13,4],[0,2]],td:1,bushes:[7],hedge:false,palm:[8,9,10],tufts:1,
  hill:1,ridge:["ridge-hills","ridge-hills",.15,0xfff0d8,0xfff0d8],kerb:[0xc8102e,0xe8ecee],stand:"lelato_a",main:74,stands:4,fill:.8,trim:[0xc8102e,0x23436f],
  pit:"box_a",tower:"torony_a",houses:[["haz_falu",1]],hn:12,camp:12,cars:5,flood:0,coast:null,town:null,boats:0,screens:2,bridge:0,extra:[],fac:[2,4,5],pave:0xffffff,crowd:1,neon:0,nyirkos:0};
const HILLS="ridge-hills",ROCK="ridge-rock",ALPS="ridge-alps",DES="ridge-desert";

const L={
 "garda":{env:"garda",garda:1,sky:"garda",night:"kekora",napAz:-.3,ground:"dry",tint:[.92,1,.74],palm:[8,9],ridge:[ALPS,ROCK,.2,0xffffff,0xffffff],kerb:[0xc8202c,0xf0ece2],trim:[0xb01c28,0x1f7a46],pave:0xd8c8ac},
 "monaco":{street:{gap:.35,floors:[0,3],block:"pal",glow:.22,people:.7},wall:{bg:[0x8c1420,0xb01c28],ink:[0xe8e2d4,0xd8a840,0xf4f0ea],text:["MONTE CARLO","KAVOS","PORT HERCULE","VELTRA"]},sky:"riviera",fac:[3,2,3,8],trees:[[12,3],[11,2]],palm:[8,9],ridge:[HILLS,ROCK,.3,0xffffff,0xffffff],stand:"lelato_a",trim:[0xc8102e,0xf0f0f0],pit:"box_b",tower:"torony_b",houses:[["haz_med",1]],pave:0xd8cdb8},
 "las-vegas":{fairy:1,wall:{bg:[0x120a18,0x2a0d2c],ink:[0xff2f8f,0xffc23c,0x35d0ff],text:["LAS VEGAS","VELTRA","STRIP CIRCUIT","KAVOS"],led:true},show:{fw:5,lz:4},neon:.55,street:{gap:.3,floors:[0,4]},night:"viharkek",fac:[1,9,11,7],palm:[9],stand:"lelato_c",trim:[0xb01c5a,0x202028],kerb:[0xd0206a,0xf0e6ea],ridge:[DES,ROCK,.16,0xffffff,0xffffff],pave:0x9a948c},
 "abu-dhabi":{fairy:1,wall:{bg:[0x0c2c4a,0x0f4a6a],ink:[0x18b8c8,0xe8f2f4,0x1478b4],text:["ABU DHABI","KAVOS","YAS MARINA","VELTRA"]},show:{fw:4,lz:2},nincsIpar:1,env:"desert",ground:"sand",tint:[1.08,1.0,.88],trees:[[8,5],[23,3]],td:.12,bushes:[23],tufts:0,main:120,stands:6,fill:.8,pit:"box_a",tower:"torony_a",houses:[["haz_arab",2],["uzem",1]],hn:6,camp:2,cars:6,flood:44,hill:.15,palms:1,boats:16,night:"kekora",palm:[8],stand:"lelato_c",trim:[0x0f98a6,0xe8f2f4],kerb:[0x1478b4,0xe8ecee],ridge:[DES,DES,.05,0xffffff,0xffffff],pave:0xd6c8ac},
 "singapore":{wall:{bg:[0x1b1450,0x3a1a78],ink:[0xff3b5c,0x7b4bff,0x2fb8ff],text:["SINGAPORE","VELTRA","MARINA BAY","OKTAN+"],led:true},show:{fw:6,lz:5},neon:.4,wonder:1,street:{gap:.42,floors:[1,5],jp:.3},fac:[1,9,0,6],palm:[10,21],trees:[[21,4],[10,2]],stand:"lelato_b",trim:[0x1b8f86,0xe04838],kerb:[0xd8262c,0xe8ecee],pave:0x9aa09c},
 "baku":{wall:{bg:[0x123a62,0x1c5a8a],ink:[0x18a0d8,0xe04848,0x2fae6a],text:["BAKU","TURAN","CITY CIRCUIT","OKTAN+"]},street:{gap:.3,floors:[0,3],block:"pal",glow:.4,people:.6},sky:"este",fac:[8,2,8,4],palm:[11,9],trees:[[11,3],[12,2]],stand:"lelato_a",trim:[0x1c7fb4,0xe0c890],kerb:[0x1c7fb4,0xe8ecee],ridge:[DES,HILLS,.12,0xf0e6d6,0xf0e6d6],pave:0xd2bd98,tower:"torony_b"},
 "jeddah":{fairy:1,laza:1,wall:{bg:[0x0a3a2a,0x0d5a3c],ink:[0x18c27a,0xe8d08a,0x0e8d5e],text:["JEDDAH","OKTAN+","CORNICHE","TURAN"]},show:{fw:3,lz:0},street:{gap:.72,floors:[0,1]},fac:[8,0,1,8],palm:[8],stand:"lelato_c",trim:[0x0e8d5e,0xf0ece0],kerb:[0x0e8d5e,0xe8ecee],night:"viharkek",ridge:[DES,DES,.05,0xffffff,0xffffff],pave:0xd8c49c},
 "miami":{fairy:1,wall:{art:"miami",bg:[0x3a2c3c,0x2a2431],ink:[0x19c2c0,0xf0509a],text:["MIAMI","OCEAN DRIVE","MIAMI GT","VELTRA"]},neon:.4,street:{gap:.1,floors:[0,3],block:"deco",glow:.3,people:.9},sky:"rozsa",fac:[10,7,10,0],palm:[10,9],trees:[[10,3],[21,2]],stand:"lelato_a",trim:[0x14a9ae,0xe0568f],kerb:[0xe0568f,0xeaf4f4],ridge:[HILLS,HILLS,.03,0xffffff,0xffffff],pave:0xdcd4c4},
 "neon-city":{wall:{bg:[0x0a1030,0x1c0c3a],ink:[0xff2ea6,0x22d8ff,0x8a4bff],text:["NEON CITY","KAVOS","ネオン","TURAN"],led:true},show:{fw:0,lz:3},neon:1,petals:260,wonder:1,street:{gap:.12,floors:[2,7],jp:.8},fac:[6,9,6,1],palm:[16,22],trees:[[16,1]],stand:"lelato_b",trim:[0x1ab0a8,0xd0308a],kerb:[0x1f6fd0,0xd8e8f0],ridge:[ROCK,HILLS,.12,0x8898b8,0x8898b8],pave:0x70788a},
 "qiddiya":{fairy:1,wall:{bg:[0x1a0f52,0x0c2a6a],ink:[0x19d8ff,0xb64bff,0x3c6bff,0xff4fd0],text:["SPEED PARK",MARKA.nev,"QIDDIYA","VELTRA"],led:true},show:{fw:7,lz:6},neon:.5,wonder:1,street:{gap:.55,floors:[0,2]},sky:"delutan",night:"viharkek",ground:"sand",tint:[1.1,.92,.76],fac:[8,9,11,7],palm:[8],stand:"lelato_c",trim:[0x6b4bb0,0x2fb3c0],kerb:[0x6b4bb0,0xf0ecf4],ridge:[DES,ROCK,.3,0xffe2c4,0xffe2c4],pave:0xd8b888},

 "budapest":{duna:1,wall:{bg:[0x16100e,0x34100c],ink:[0xff2a1c,0xffa040,0xff5a2a],text:["BUDAPEST","HENRISLABS","DUNA RING","TURAN"],led:true},show:{fw:3,lz:0},street:{gap:.04,floors:[0,3],block:"pal",glow:.4,people:.8},night:"kekora",ground:"park",fac:[2,3,2,8],trees:[[17,5],[13,2]],palm:[17],autumn:1,platan:1,stand:"lelato_a",main:0,stands:0,fill:.9,trim:[0xb01820,0xe8dcc0],kerb:[0xc8202c,0xe8ecee],pit:"box_b",tower:"torony_b",ridge:[HILLS,HILLS,.1,0x6a6078,0x6a6078],pave:0xc8b8a0},
 "hungaroring":{kerti:1,sky:"arany",ground:"dry",tint:[.86,.95,.72],trees:[[13,4],[18,3],[17,2],[3,2]],td:.8,ridge:[HILLS,HILLS,.13,0xf4e2b8,0xf0e6c8],kerb:[0xb8202c,0x2f7a4a],stand:"lelato_a",main:88,stands:5,trim:[0xb8202c,0x2f7a4a],pit:"box_b",tower:"torony_b",houses:[["haz_falu",3],["pajta",1]],hn:16,camp:14,hill:1.3,extra:["szalma"]},
 "spa":{hegyPara:1,nyirkos:1,sky:"attoro",tint:[.72,.86,.74],trees:[[0,4],[1,4],[2,3]],td:2.6,ridge:[ROCK,ROCK,.22,0x76847f,0x7f8d87],kerb:[0xc8102e,0xe8c020],stand:"lelato_b",stands:4,trim:[0xd8b010,0x1c1c20],pit:"box_b",tower:"torony_b",houses:[["haz_favazas",3],["haz_alpesi",1]],hn:12,camp:16,hill:1.9},
 "silverstone":{hegyPara:1,nyirkos:1,kerti:1,sky:"attoro",tint:[.92,1.08,.8],trees:[[13,4],[7,2]],td:.3,hedge:true,hill:.15,ridge:[HILLS,HILLS,.045,0x8a968c,0x8a968c],kerb:[0xc8202c,0xe8ecee],stand:"lelato_b",main:110,stands:8,trim:[0x18387a,0xc8202c],pit:"box_a",tower:"torony_a",houses:[["haz_angol",3],["hangar",2]],hn:14,camp:16,cars:8,extra:["repter"]},
 "monza":{hegyPara:0.8,varos:[5,13],kerti:1,sky:"lombard",ground:"park",tint:[1.05,1.0,.72],trees:[[17,6],[13,3],[3,2]],td:1.8,hill:.2,ridge:[ALPS,HILLS,.09,0xdce4f0,0xe8e0d0],kerb:[0x1f8a46,0xc8202c],stand:"lelato_b",main:120,stands:5,trim:[0xb01820,0x1f7a40],pit:"box_b",tower:"torony_b",houses:[["haz_med",2],["haz_falu",1]],hn:6,camp:9,bridge:1},
 "suzuka":{hegyPara:1,varos:[4,11],kerti:1,petals:420,env:"park",sky:"barack",tint:[.95,1.02,.8],trees:[[16,6],[1,2],[2,2],[22,2],[5,2]],td:1.15,ridge:[ROCK,HILLS,.2,0xc4d8cc,0xd4e0d0],kerb:[0xc8202c,0xe8ecee],stand:"lelato_b",main:96,stands:5,trim:[0x2a5aa8,0xd8dce0],pit:"box_a",tower:"torony_b",houses:[["haz_japan",1]],hn:20,camp:4,hill:1.4},
 "interlagos":{tomb:1,varos:[6,42],kerti:1,env:"park",sky:"tort",tint:[.82,1.12,.7],trees:[[21,5],[15,2],[10,1]],td:.62,bushes:[21,7],ridge:[HILLS,HILLS,.16,0xb8d0b0,0xb8d0b0],kerb:[0x1f8a46,0xe8c820],stand:"lelato_b",main:110,stands:6,fill:.95,trim:[0xe8c020,0x1f7a40],pit:"box_b",tower:"torony_b",houses:[["haz_varos",2],["uzem",1]],hn:12,camp:2,cars:4,hill:1.2},
 "cota":{sky:"arany",ground:"dry",tint:[1.08,1.0,.74],trees:[[13,3],[18,4]],td:.6,bushes:[23,7],ridge:[HILLS,HILLS,.06,0xf4e6c4,0xf4e6c4],kerb:[0xc8202c,0x24509c],stand:"lelato_a",main:104,stands:6,trim:[0xc8202c,0x24407c],pit:"box_a",tower:"torony_a",houses:[["pajta",2],["uzem",1]],hn:8,camp:8,cars:9,hill:1.2,bridge:1,extra:["szalma"]},
 "zandvoort":{sky:"derus",ground:"sand",tint:[1.0,1.0,.9],trees:[[2,1],[7,2]],td:.12,bushes:[20,20,7],tufts:1.2,ridge:[HILLS,HILLS,.04,0xe8e0c0,0xe8e0c0],kerb:[0xe87818,0xe8ecee],stand:"lelato_a",main:96,stands:8,fill:.97,trim:[0xe87818,0x1c4a90],pit:"box_a",tower:"torony_a",houses:[["haz_angol",3]],hn:8,camp:5,hill:1.1,coast:[200,230],boats:10,dunes:9,extra:["vilagito"]},
 "red-bull-ring":{sky:"derus",tint:[.88,1.16,.74],trees:[[0,5],[1,4],[14,2]],td:1.0,ridge:[ALPS,ROCK,.36,0xffffff,0xf0f4ec],kerb:[0xc8202c,0xe8ecee],stand:"lelato_c",main:96,stands:4,trim:[0x18305c,0xd0a020],pit:"box_a",tower:"torony_a",houses:[["haz_alpesi",4],["pajta",1]],hn:18,camp:10,hill:2.2},
 "bahrain":{nincsIpar:1,env:"desert",sky:"homok",night:"sivatagi",show:{fw:3,lz:2},neon:.2,ground:"sand",tint:[1.02,.92,.78],trees:[[8,3],[23,5]],td:.10,bushes:[23],tufts:0,ridge:[DES,DES,.05,0xffffff,0xffffff],kerb:[0xc8202c,0xe8ecee],stand:"lelato_c",main:108,stands:4,fill:.7,trim:[0xb01c28,0xe8e2d4],pit:"box_a",tower:"torony_a",houses:[["haz_arab",3],["hangar",1]],hn:10,camp:3,cars:6,flood:34,hill:.5,palms:1},
 "qatar":{nincsIpar:1,env:"desert",sky:"arany",night:"sivatagi",show:{fw:4,lz:4},neon:.3,ground:"sand",tint:[1.12,1.0,.86],trees:[[23,4],[9,1]],td:.05,bushes:[23],tufts:0,ridge:[DES,HILLS,.03,0xffffff,0xe8d8c0],kerb:[0x7a1c3c,0xe8ecee],stand:"lelato_b",main:96,stands:3,fill:.75,trim:[0x7a1c3c,0xe8e2d4],pit:"box_b",tower:"torony_a",houses:[["uzem",1],["haz_arab",2]],hn:7,camp:2,cars:5,flood:40,hill:.2},
 "melbourne":{varos:[5,16],kerti:1,env:"park",sky:"derus",ground:"park",tint:[.95,1.06,.8],trees:[[15,6],[17,3],[3,2]],td:.75,hill:.1,ridge:[HILLS,HILLS,.03,0xe0e8e8,0xe0e8e8],kerb:[0x2450a0,0xe8c820],stand:"lelato_a",main:84,stands:7,trim:[0x1c4a9c,0xe8c020],pit:"box_a",tower:"torony_b",houses:[["haz_angol",1],["vendeghaz",1]],hn:6,camp:3,cars:4,coast:[60,110],boats:16},
 "shanghai":{tomb:1,varos:[7,30],kerti:1,env:"park",sky:"sugar",tint:[.9,1.0,.78],trees:[[22,4],[16,2],[14,2],[13,2],[17,1]],td:.45,hill:.1,ridge:[HILLS,HILLS,.02,0xd0d4d4,0xd0d4d4],kerb:[0xc8202c,0xe8c820],stand:"lelato_c",main:132,stands:4,trim:[0xc02020,0xe0b030],pit:"box_a",tower:"torony_a",houses:[["uzem",2],["haz_varos",1]],hn:10,camp:0,cars:7,bridge:1},
 "imola":{hegyPara:0.8,varos:[5,13],kerti:1,sky:"lombard",ground:"park",tint:[1.02,1.04,.72],trees:[[11,5],[12,3],[17,3],[13,2]],td:1.25,hedge:true,ridge:[HILLS,HILLS,.17,0xf0dcb0,0xf0e0c0],kerb:[0xc8202c,0xe8ecee],stand:"lelato_b",main:74,stands:4,trim:[0xb81c24,0xe8dcc0],pit:"box_b",tower:"torony_b",houses:[["haz_med",1]],hn:22,camp:5,hill:1.4},
 "barcelona":{varos:[6,18],sky:"homok",ground:"dry",tint:[1.0,.86,.62],trees:[[12,6],[11,2]],td:.5,bushes:[7,23],ridge:[ROCK,HILLS,.1,0xe8d8c4,0xf0dcc0],kerb:[0xc8202c,0xe8b820],stand:"lelato_b",main:110,stands:5,trim:[0xc8202c,0xe8b020],pit:"box_a",tower:"torony_a",houses:[["haz_med",2],["uzem",2]],hn:14,camp:5,cars:8},
 "montreal":{varos:[7,30],kerti:1,env:"park",sky:"arany",tint:[.84,1.06,.86],trees:[[17,4],[14,3],[13,2],[2,2]],td:.8,hill:.08,ridge:[HILLS,HILLS,.05,0xc8d8e4,0xc8d8e4],kerb:[0xc8202c,0xe8ecee],stand:"lelato_a",main:84,stands:6,trim:[0xc02028,0xe8ecee],pit:"box_a",tower:"torony_a",houses:[["vendeghaz",1]],hn:4,camp:1,cars:3,coast:[320,100],boats:14},
 "mexico-city":{tomb:1,varos:[6,26],kerti:1,env:"park",sky:"sugar",ground:"dry",tint:[.92,1.0,.72],trees:[[17,3],[15,3],[11,1]],td:.5,hill:.08,ridge:[ROCK,HILLS,.18,0xc8c4d4,0xc8c4d4],kerb:[0x1f8a46,0xc8202c],stand:"lelato_c",main:120,stands:8,fill:.97,trim:[0x1f7a46,0xc8202c,0xd83a8a],pit:"box_b",tower:"torony_b",houses:[["haz_varos",2],["uzem",1]],hn:8,camp:0,cars:5},
 "le-mans":{hegyPara:0.8,varos:[4,9],kerti:1,sky:"naplemente",ground:"park",tint:[.95,.98,.7],trees:[[12,2],[13,4],[1,3],[14,2]],td:1.2,hedge:true,hill:.6,ridge:[HILLS,HILLS,.06,0xd8c8b8,0xd8c8b8],kerb:[0x2450a0,0xe8c820],stand:"lelato_b",main:140,stands:3,trim:[0x20489c,0xe8ecee],pit:"box_b",tower:"torony_a",houses:[["haz_favazas",2],["pajta",2]],hn:18,camp:20,cars:8,bridge:1,flood:10},
 "daytona":{hegyPara:0.8,varos:[5,12],env:"park",sky:"florida",ground:"grass",tint:[.9,1.1,.72],trees:[[9,3],[12,2],[21,1]],td:.35,palm:[9],hill:.05,ridge:[HILLS,HILLS,.02,0xe0e8f0,0xe0e8f0],stand:"lelato_c",main:180,stands:3,trim:[0x2b58ad,0xe8ecee],pit:"box_a",tower:"torony_a",fac:[0,7],camp:12,cars:8,flood:20,houses:[["hangar",1]],hn:4,pave:0xffffff},
 "nurburgring-gt":{hegyPara:1,nyirkos:1,sky:"attoro",tint:[.66,.82,.66],trees:[[0,5],[2,3],[14,2],[13,2]],td:1.9,ridge:[ROCK,HILLS,.17,0x76847f,0x7f8d87],kerb:[0xc8202c,0xe8ecee],stand:"lelato_a",main:80,stands:2,trim:[0x1c1c20,0xc8202c],pit:"box_b",tower:"torony_b",houses:[["haz_favazas",1]],hn:9,camp:20,hill:1.9},
 "apex-alpen":{sky:"derus",tint:[1,1,1],trees:[[0,5],[1,5],[2,3]],td:1,ridge:[ALPS,ROCK,.34,0xfff6ea,0xffffff],stand:"lelato_a",main:74,stands:3,trim:[0xc8202c,0xe8ecee],pit:"box_b",tower:"torony_b",houses:[["haz_alpesi",1]],hn:20,camp:4,cars:4,hill:1.8},
 "desert-highway":{nincsIpar:1,sky:"vadnyugat",ground:"sand",palm:[9],trees:[[23,1]],stand:"lelato_a",trim:[0xb8702c,0xe8e2d4],pit:"box_b",tower:"torony_b",ridge:[DES,DES,.24,0xf0c8b0,0xffb890]}};
const cache={};
L["garda-rovid"]=L.garda;
L.dolomiti={env:"dolomiti",sky:"dolomiti",night:"kekora",napAz:2.35,ground:"dry",tint:[.92,1,.74],ridge:[ALPS,ROCK,.2,0xffffff,0xffffff],kerb:[0xc8202c,0xf0ece2],trim:[0xb01c28,0xc8a040],pave:0xd8c8ac};
L.helvetia={...L.dolomiti,trim:[0xb01c28,0xf0ece2]};
L.nippon={...L.dolomiti,sky:"fudzsi",night:"tokioi",napAz:.25,trim:[0xb5101c,0xf0ece2]};
L.rio={...L.dolomiti,pave:0x8f8c88,sky:"rioi",night:"tokioi",napAz:.6,trim:[0x0a8a3c,0xffd21c]};
L.tatra={...L.dolomiti,napAz:2.62,trim:[0x7a1420,0xd8a840]};
L.tatra1={...L.tatra,napAz:.62};L.tatrak=L.tatra1;
L.tatra3={...L.tatra,napAz:3.0};
L.tatra4={...L.tatra,napAz:2.95};
export function trackLook(def){const id=def&&def.id;return cache[id]||(cache[id]=Object.assign({},D,L[id]||{}));}
export const trackLooks=L;
