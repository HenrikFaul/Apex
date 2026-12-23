/* Pályánkénti arculat. Minden pályának saját sora van: ég, fény, talaj, fák, hegyek, rázókő, lelátó, box, házak, hangulat.
   Magyarázat a mezőkhöz: docs/KARMENTES_5_TERV.md. Az itt nem megadott mező az alapértéket kapja. */

/* Égboltok: fájl, a nap vízszintes helye a képen, színszorzó, napmagasság, nap színe/ereje, köd színe/sűrűsége, égfény ereje */
export const SKIES={
  derus:{file:"sky-day",sunU:.605,tint:[1.18,1.18,1.2],elev:.52,sun:0xffe6c6,sunI:3.5,fog:0xb9cbd9,dens:.00055,hemi:.52},
  tiszta:{file:"sky-clear",sunU:.597,tint:[1.12,1.14,1.16],elev:.62,sun:0xfff1dc,sunI:3.9,fog:0xc2d2de,dens:.0004,hemi:.5},
  felhos:{file:"sky-cloud",sunU:.638,tint:[1.05,1.05,1.05],elev:.4,sun:0xfff0dc,sunI:3.1,fog:0xb2c4d4,dens:.0006,hemi:.6},
  paras:{file:"sky-mist",sunU:.468,tint:[1.15,1.17,1.2],elev:.45,sun:0xf4ece0,sunI:1.7,fog:0xb4bcc4,dens:.0015,hemi:1.0},
  delutan:{file:"sky-late",sunU:.599,tint:[1.1,1.06,1.0],elev:.32,sun:0xffd29a,sunI:3.7,fog:0xd0c8b8,dens:.0006,hemi:.48},
  este:{file:"sky-eve",sunU:.534,tint:[1.05,1.0,.98],elev:.24,sun:0xffbd80,sunI:3.4,fog:0xb9b4b2,dens:.0006,hemi:.5},
  naplemente:{file:"sky-red",sunU:.642,tint:[1.05,.96,.96],elev:.17,sun:0xffa566,sunI:3.2,fog:0xb8a5a4,dens:.0007,hemi:.52},
  barack:{file:"sky-eve",sunU:.534,tint:[1.34,.92,.78],elev:.15,sun:0xff9a62,sunI:3.5,fog:0xd9b3a6,dens:.0007,hemi:.62},
  havas:{file:"sky-cloud",sunU:.638,tint:[.93,.98,1.06]},
  borus:{file:"sky-rain",sunU:.457,tint:[.42,.52,.64]},
  csillagos:{file:"sky-stars",sunU:.618,tint:[.10,.13,.19]},
  varosi:{file:"sky-red",sunU:.642,tint:[.075,.08,.13]},
  alkony:{file:"sky-dusk",sunU:.577,tint:[.30,.24,.42]}};

/* Fafajták: 0-2 fenyő, 3-6 lombos, 7 bokor, 8 datolyapálma, 9 legyezőpálma, 10 kókuszpálma, 11 ciprus, 12 mandulafenyő, 13 tölgy,
   14 nyír, 15 eukaliptusz, 16 cseresznye, 17 platán, 18 akácia, 19 sövény, 20 dűnefű, 21 trópusi lombos, 22 bambusz, 23 sivatagi bokor */
const D={env:null,sky:"derus",night:"varosi",ground:"grass",tint:[1,1,1],trees:[[4,3],[5,3],[13,4],[0,2]],td:1,bushes:[7],hedge:false,palm:[8,9,10],tufts:1,
  hill:1,ridge:["ridge-hills","ridge-hills",.15,0xfff0d8,0xfff0d8],kerb:[0xc8102e,0xe8ecee],stand:"lelato_a",main:74,stands:4,fill:.8,trim:[0xc8102e,0x23436f],
  pit:"box_a",tower:"torony_a",houses:[["haz_falu",1]],hn:12,camp:12,cars:5,flood:0,coast:null,town:null,boats:0,screens:2,bridge:0,extra:[],fac:[2,4,5],pave:0xffffff,crowd:1,neon:0};
const HILLS="ridge-hills",ROCK="ridge-rock",ALPS="ridge-alps",DES="ridge-desert";

const L={
 "monaco":{sky:"tiszta",fac:[3,3,2,7],trees:[[12,3],[11,2]],palm:[8,9],ridge:[HILLS,ROCK,.3,0xffffff,0xffffff],stand:"lelato_a",trim:[0xc8102e,0xf0f0f0],pit:"box_b",tower:"torony_b",houses:[["haz_med",1]],pave:0xd8cdb8},
 "las-vegas":{neon:.55,street:{gap:.3,floors:[0,4]},night:"csillagos",fac:[1,9,11,7],palm:[9],stand:"lelato_c",trim:[0xb01c5a,0x202028],kerb:[0xd0206a,0xf0e6ea],ridge:[DES,ROCK,.16,0xffffff,0xffffff],pave:0x9a948c},
 "abu-dhabi":{street:{gap:.6,floors:[0,2]},night:"alkony",fac:[1,0,7,9],palm:[8],stand:"lelato_c",trim:[0x0f98a6,0xe8f2f4],kerb:[0x1478b4,0xe8ecee],ridge:[DES,DES,.05,0xffffff,0xffffff],pave:0xd6c8ac},
 "singapore":{neon:.4,wonder:1,street:{gap:.42,floors:[1,5],jp:.3},fac:[1,9,0,6],palm:[10,21],trees:[[21,4],[10,2]],stand:"lelato_b",trim:[0x1b8f86,0xe04838],kerb:[0xd8262c,0xe8ecee],pave:0x9aa09c},
 "baku":{sky:"este",fac:[8,2,8,4],palm:[11,9],trees:[[11,3],[12,2]],stand:"lelato_a",trim:[0x1c7fb4,0xe0c890],kerb:[0x1c7fb4,0xe8ecee],ridge:[DES,HILLS,.12,0xf0e6d6,0xf0e6d6],pave:0xd2bd98,tower:"torony_b"},
 "jeddah":{street:{gap:.5,floors:[0,3]},fac:[8,0,1,8],palm:[8],stand:"lelato_c",trim:[0x0e8d5e,0xf0ece0],kerb:[0x0e8d5e,0xe8ecee],night:"csillagos",ridge:[DES,DES,.05,0xffffff,0xffffff],pave:0xd8c49c},
 "miami":{neon:.4,street:{gap:.4,floors:[0,3]},sky:"tiszta",fac:[10,7,10,0],palm:[10,9],trees:[[10,3],[21,2]],stand:"lelato_a",trim:[0x14a9ae,0xe0568f],kerb:[0xe0568f,0xeaf4f4],ridge:[HILLS,HILLS,.03,0xffffff,0xffffff],pave:0xdcd4c4},
 "neon-city":{neon:1,petals:260,wonder:1,street:{gap:.12,floors:[2,7],jp:.8},fac:[6,9,6,1],palm:[16,22],trees:[[16,1]],stand:"lelato_b",trim:[0x1ab0a8,0xd0308a],kerb:[0x1f6fd0,0xd8e8f0],ridge:[ROCK,HILLS,.12,0x8898b8,0x8898b8],pave:0x70788a},
 "qiddiya":{neon:.5,wonder:1,street:{gap:.55,floors:[0,2]},sky:"delutan",night:"csillagos",ground:"sand",tint:[1.1,.92,.76],fac:[8,9,11,7],palm:[8],stand:"lelato_c",trim:[0x6b4bb0,0x2fb3c0],kerb:[0x6b4bb0,0xf0ecf4],ridge:[DES,ROCK,.3,0xffe2c4,0xffe2c4],pave:0xd8b888},

 "hungaroring":{sky:"delutan",ground:"dry",tint:[.86,.95,.72],trees:[[13,4],[18,3],[17,2],[3,2]],td:.8,ridge:[HILLS,HILLS,.13,0xf4e2b8,0xf0e6c8],kerb:[0xb8202c,0x2f7a4a],stand:"lelato_a",main:88,stands:5,trim:[0xb8202c,0x2f7a4a],pit:"box_b",tower:"torony_b",houses:[["haz_falu",3],["pajta",1]],hn:16,camp:14,hill:1.3,extra:["szalma"]},
 "spa":{sky:"paras",tint:[.72,.86,.74],trees:[[0,4],[1,4],[2,3]],td:1.7,ridge:[ROCK,ROCK,.22,0xc8d4cc,0xc8d4cc],kerb:[0xc8102e,0xe8c020],stand:"lelato_b",stands:4,trim:[0xd8b010,0x1c1c20],pit:"box_b",tower:"torony_b",houses:[["haz_favazas",3],["haz_alpesi",1]],hn:12,camp:16,hill:1.9},
 "silverstone":{sky:"felhos",tint:[.92,1.08,.8],trees:[[13,4],[7,2]],td:.3,hedge:true,hill:.15,ridge:[HILLS,HILLS,.045,0xd8e4d0,0xd8e4d0],kerb:[0xc8202c,0xe8ecee],stand:"lelato_b",main:110,stands:8,trim:[0x18387a,0xc8202c],pit:"box_a",tower:"torony_a",houses:[["haz_angol",3],["hangar",2]],hn:14,camp:16,cars:8,extra:["repter"]},
 "monza":{sky:"este",ground:"park",tint:[1.05,1.0,.72],trees:[[17,6],[13,3],[3,2]],td:1.8,hill:.2,ridge:[ALPS,HILLS,.09,0xdce4f0,0xe8e0d0],kerb:[0x1f8a46,0xc8202c],stand:"lelato_b",main:120,stands:5,trim:[0xb01820,0x1f7a40],pit:"box_b",tower:"torony_b",houses:[["haz_med",2],["haz_falu",1]],hn:6,camp:9,bridge:1},
 "suzuka":{petals:420,env:"park",sky:"barack",tint:[.95,1.02,.8],trees:[[16,6],[1,2],[2,2],[22,2],[5,2]],td:1.15,ridge:[ROCK,HILLS,.2,0xc4d8cc,0xd4e0d0],kerb:[0xc8202c,0xe8ecee],stand:"lelato_b",main:96,stands:5,trim:[0x2a5aa8,0xd8dce0],pit:"box_a",tower:"torony_b",houses:[["haz_japan",1]],hn:20,camp:4,hill:1.4},
 "interlagos":{env:"park",sky:"felhos",tint:[.82,1.12,.7],trees:[[21,5],[15,2],[10,1]],td:.7,bushes:[21,7],ridge:[HILLS,HILLS,.16,0xb8d0b0,0xb8d0b0],kerb:[0x1f8a46,0xe8c820],stand:"lelato_b",main:110,stands:6,fill:.95,trim:[0xe8c020,0x1f7a40],pit:"box_b",tower:"torony_b",houses:[["haz_varos",2],["uzem",1]],hn:12,camp:2,cars:4,town:{n:150,h:[14,66],r:[190,520],fac:[5,4,5,10]},hill:1.2},
 "cota":{sky:"tiszta",ground:"dry",tint:[1.08,1.0,.74],trees:[[13,3],[18,4]],td:.45,bushes:[23,7],ridge:[HILLS,HILLS,.06,0xf4e6c4,0xf4e6c4],kerb:[0xc8202c,0x24509c],stand:"lelato_a",main:104,stands:6,trim:[0xc8202c,0x24407c],pit:"box_a",tower:"torony_a",houses:[["pajta",2],["uzem",1]],hn:8,camp:8,cars:9,hill:1.2,bridge:1,extra:["szalma"]},
 "zandvoort":{sky:"derus",ground:"sand",tint:[1.0,1.0,.9],trees:[[2,1],[7,2]],td:.12,bushes:[20,20,7],tufts:1.2,ridge:[HILLS,HILLS,.04,0xe8e0c0,0xe8e0c0],kerb:[0xe87818,0xe8ecee],stand:"lelato_a",main:96,stands:8,fill:.97,trim:[0xe87818,0x1c4a90],pit:"box_a",tower:"torony_a",houses:[["haz_angol",3]],hn:8,camp:5,hill:1.1,coast:[200,230],boats:10,dunes:9,extra:["vilagito"]},
 "red-bull-ring":{sky:"derus",tint:[.88,1.16,.74],trees:[[0,5],[1,4],[14,2]],td:1.0,ridge:[ALPS,ROCK,.36,0xffffff,0xf0f4ec],kerb:[0xc8202c,0xe8ecee],stand:"lelato_c",main:96,stands:4,trim:[0x18305c,0xd0a020],pit:"box_a",tower:"torony_a",houses:[["haz_alpesi",4],["pajta",1]],hn:18,camp:10,hill:2.2},
 "bahrain":{env:"desert",sky:"delutan",night:"csillagos",ground:"sand",tint:[1.02,.92,.78],trees:[[8,3],[23,5]],td:.10,bushes:[23],tufts:0,ridge:[DES,DES,.05,0xffffff,0xffffff],kerb:[0xc8202c,0xe8ecee],stand:"lelato_c",main:108,stands:4,fill:.7,trim:[0xb01c28,0xe8e2d4],pit:"box_a",tower:"torony_a",houses:[["haz_arab",3],["hangar",1]],hn:10,camp:3,cars:6,flood:34,hill:.5,palms:1},
 "qatar":{env:"desert",sky:"este",night:"csillagos",ground:"sand",tint:[1.12,1.0,.86],trees:[[23,4],[9,1]],td:.05,bushes:[23],tufts:0,ridge:[DES,HILLS,.03,0xffffff,0xe8d8c0],kerb:[0x7a1c3c,0xe8ecee],stand:"lelato_b",main:96,stands:3,fill:.75,trim:[0x7a1c3c,0xe8e2d4],pit:"box_b",tower:"torony_a",houses:[["uzem",1],["haz_arab",2]],hn:7,camp:2,cars:5,flood:40,hill:.2,town:{n:70,h:[30,170],r:[620,900],arc:[40,70],fac:[1,9,0,11]}},
 "melbourne":{env:"park",sky:"derus",ground:"park",tint:[.95,1.06,.8],trees:[[15,6],[9,2],[17,2]],td:.75,hill:.1,ridge:[HILLS,HILLS,.03,0xe0e8e8,0xe0e8e8],kerb:[0x2450a0,0xe8c820],stand:"lelato_a",main:84,stands:7,trim:[0x1c4a9c,0xe8c020],pit:"box_a",tower:"torony_b",houses:[["haz_angol",1],["vendeghaz",1]],hn:6,camp:3,cars:4,coast:[60,110],boats:16,town:{n:110,h:[30,190],r:[560,860],arc:[60,80],fac:[1,0,9,2]}},
 "shanghai":{env:"park",sky:"paras",tint:[.9,1.0,.78],trees:[[22,2],[17,3],[4,2]],td:.45,hill:.1,ridge:[HILLS,HILLS,.02,0xd0d4d4,0xd0d4d4],kerb:[0xc8202c,0xe8c820],stand:"lelato_c",main:132,stands:4,trim:[0xc02020,0xe0b030],pit:"box_a",tower:"torony_a",houses:[["uzem",2],["haz_varos",1]],hn:10,camp:0,cars:7,bridge:1,town:{n:150,h:[45,200],r:[420,860],fac:[6,1,5,0]}},
 "imola":{sky:"este",ground:"park",tint:[1.02,1.04,.72],trees:[[11,5],[12,3],[17,3],[13,2]],td:1.25,hedge:true,ridge:[HILLS,HILLS,.17,0xf0dcb0,0xf0e0c0],kerb:[0xc8202c,0xe8ecee],stand:"lelato_b",main:74,stands:4,trim:[0xb81c24,0xe8dcc0],pit:"box_b",tower:"torony_b",houses:[["haz_med",1]],hn:22,camp:5,hill:1.4},
 "barcelona":{sky:"tiszta",ground:"dry",tint:[1.0,.86,.62],trees:[[12,6],[11,2],[9,1]],td:.5,bushes:[7,23],ridge:[ROCK,HILLS,.2,0xe8d8c4,0xf0dcc0],kerb:[0xc8202c,0xe8b820],stand:"lelato_b",main:110,stands:5,trim:[0xc8202c,0xe8b020],pit:"box_a",tower:"torony_a",houses:[["haz_med",2],["uzem",2]],hn:14,camp:5,cars:8,town:{n:50,h:[14,34],r:[360,620],arc:[200,50],fac:[3,5]}},
 "montreal":{env:"park",sky:"felhos",tint:[.84,1.06,.86],trees:[[17,4],[14,3],[2,2]],td:.8,hill:.08,ridge:[HILLS,HILLS,.05,0xc8d8e4,0xc8d8e4],kerb:[0xc8202c,0xe8ecee],stand:"lelato_a",main:84,stands:6,trim:[0xc02028,0xe8ecee],pit:"box_a",tower:"torony_a",houses:[["vendeghaz",1]],hn:4,camp:1,cars:3,coast:[320,100],boats:14,town:{n:90,h:[30,150],r:[520,820],arc:[320,85],fac:[4,2,1,0]}},
 "mexico-city":{env:"park",sky:"delutan",ground:"dry",tint:[.92,1.0,.72],trees:[[17,3],[15,3],[11,1]],td:.5,hill:.08,ridge:[ROCK,HILLS,.18,0xc8c4d4,0xc8c4d4],kerb:[0x1f8a46,0xc8202c],stand:"lelato_c",main:120,stands:8,fill:.97,trim:[0x1f7a46,0xc8202c,0xd83a8a],pit:"box_b",tower:"torony_b",houses:[["haz_varos",2],["uzem",1]],hn:8,camp:0,cars:5,town:{n:190,h:[12,52],r:[170,560],fac:[10,5,4,3]}},
 "le-mans":{sky:"naplemente",ground:"park",tint:[.95,.98,.7],trees:[[12,2],[13,4],[1,3],[14,2]],td:1.2,hedge:true,hill:.6,ridge:[HILLS,HILLS,.06,0xd8c8b8,0xd8c8b8],kerb:[0x2450a0,0xe8c820],stand:"lelato_b",main:140,stands:3,trim:[0x20489c,0xe8ecee],pit:"box_b",tower:"torony_a",houses:[["haz_favazas",2],["pajta",2]],hn:18,camp:20,cars:8,bridge:1,flood:10},
 "daytona":{sky:"tiszta",ground:"grass",tint:[.9,1.1,.72],trees:[[9,3],[12,2],[21,1]],td:.35,palm:[9],hill:.05,ridge:[HILLS,HILLS,.02,0xe0e8f0,0xe0e8f0],stand:"lelato_c",main:180,stands:3,trim:[0x2b58ad,0xe8ecee],pit:"box_a",tower:"torony_a",fac:[0,7],camp:12,cars:8,flood:20,houses:[["hangar",1]],hn:4,pave:0xffffff},
 "nurburgring-gt":{sky:"felhos",tint:[.66,.82,.66],trees:[[0,5],[2,3],[14,2],[13,2]],td:1.9,ridge:[ROCK,HILLS,.17,0xa8b8b4,0xb0c0b4],kerb:[0xc8202c,0xe8ecee],stand:"lelato_a",main:80,stands:2,trim:[0x1c1c20,0xc8202c],pit:"box_b",tower:"torony_b",houses:[["haz_favazas",1]],hn:9,camp:20,hill:1.9},
 "apex-alpen":{sky:"derus",tint:[1,1,1],trees:[[0,5],[1,5],[2,3]],td:1,ridge:[ALPS,ROCK,.34,0xfff6ea,0xffffff],stand:"lelato_a",main:74,stands:3,trim:[0xc8202c,0xe8ecee],pit:"box_b",tower:"torony_b",houses:[["haz_alpesi",1]],hn:20,camp:4,cars:4,hill:1.8},
 "desert-highway":{sky:"delutan",ground:"sand",palm:[9],trees:[[23,1]],stand:"lelato_a",trim:[0xb8702c,0xe8e2d4],pit:"box_b",tower:"torony_b",ridge:[DES,ROCK,.3,0xffffff,0xffe8d0]}};
const cache={};
export function trackLook(def){const id=def&&def.id;return cache[id]||(cache[id]=Object.assign({},D,L[id]||{}));}
export const trackLooks=L;
