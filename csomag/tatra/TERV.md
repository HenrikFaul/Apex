# Tour de Tatras – webes átadócsomag

Valódi országúti verseny a Magas-Tátra körül: Zakopane → Bukowina → Jurgów → Ždiar → Tatranská Lomnica → Starý Smokovec → Mengusovce → Važec → Pribylina. **116,8 km, rajttól célig, nem kör.** A rajt reggel 7:45, a cél bíbor alkony.

## A tulaj elvárása (ez dönt vita esetén)
- „Totálisan hűnek kell lennünk az eredeti nyomvonalhoz." A vonalat ne zsugorítsd, ne zárd körbe, ne rajzold át.
- Naplemente, valósághű hegyek, hófedte csúcsok, vízesés a hangjával, bölények, szarvasok, kilátás, ég, felhők; filmszerű látvány.
- Kevés idő és token egy pályára: kész elemekből és szkripttel, a minőség rovására nem.

## Javasolt szakaszolás
A négy szakasz a `palya/palya.json` → `verseny.stages` mezőjében áll. Webre önállóan választható futamnak:
| Futam | km | Miért ez |
|---|---|---|
| 1. Podhale | 0–26,3 | falvak, bölények, a tátrai panoráma |
| 2. Bélai-Tátra | 26,3–54,5 | **ezzel érdemes kezdeni:** határhíd, Ždiar, vízesés és viadukt, naplementés Lomnica |
| 3. Szabadság útja | 54,5–75,6 | villamos, Gerlach, zápor |
| 4. Liptó és a finálé | 75,6–116,9 | rétek, Kriváň, alkonyi cél a gőzössel |

Az egész, 116,8 km-es menet ugyanebből áll össze, ha a szakaszok menet közben töltődnek (2 km-es szeletek: `targyak.json` → `szeletek`).

## Ami a mostani webes motorban változik
1. **Nyílt vonal:** rajt `startSM`, cél `finishSM`; ne legyen körszámlálás, a vonal végét ne kösd az elejéhez (minitérkép, kapuk, ellenfelek célpontja, íves vonal, sebességterv, visszaszámlálás).
2. **Saját keresztezés:** a vonal 6910 m-nél átmegy a 7454 m-nél futó önmaga fölött (8 m-rel). A legközelebbi pont keresése mindig az előző helyről induljon.
3. **Koordináták:** a pálya 43 km széles. A kamera közeléhez toldd a kezdőpontot, különben a 32 bites számok remegnek.
4. **Út:** a szélesség 6–7 m körüli, valódi. A fal helye `ut.f32` 6–7. oszlopa.

## Fájlok
| Hely | Mi |
|---|---|
| `palya/ut.f32`, `palya.json` | valódi középvonal 8 m-enként, szélesség, falak, dőlés; hidak, alagutak, nedves szakaszok, rázókövek, kanyarok |
| `palya/savdomborzat.i16`, `.json` | valódi domborzat az út két oldalán 190 m-ig, 16 m-enként |
| `palya/targyak.json` | 16 994 elhelyezett tárgy (ház, kerítés, szikla, állat, tábla, néző…) névvel, hellyel, iránnyal |
| `palya/fak.bin`, `fak.json` | 331 575 fa helye, fajtája, mérete; az első ritkítási lépés a `kozeli = 0` sorok elhagyása |
| `palya/kulcshelyek.json` | a 15 kulcshely kamerája, napállása, a látszó csúcsok, és ami 150 m-en belül áll |
| `hegyek/` | a valódi Tátra három hálója (190 ezer háromszög) és műholdképből készült színe. Helye 0,0,0; az út 285 m-es sávjában 9 m-rel süllyesztve, ott a sávdomborzat kerül fölé |
| `modulok/` | 16 berendezett helyszín út menti koordinátákban; `kiosztas.json`: hol állnak |
| `feny/fenyterv.json` | napállás, óra, hangulat, köd, felhők az úthossz szerint |
| `modellek/` | könnyített GLB-k (meshopt), mindenből `_lod1` távoli változat; `modellek/fak/`: 350–480 háromszöges fák közös képpel |
| `autok/` | négy új, saját autó közeli és `_lod1` változatban: `gt3` (ALPENRING GT-R3), `proto` (VELTRA LM-1), `hiper` (HENRIS ARIES), `forma` (APEX F-1000); a csomópontok neve a korábbi autókéval egyezik: body, glass, interior, SteeringWheel, Wheel_FL/FR/RL/RR, Caliper_*, Cam_Cockpit |
| `viz/`, `logo/`, `hang/` | vízfüggöny-képek (a tárgyon lefelé görgetve), pályalogók, 65 hang |

**Tengelyek:** x kelet, y fel (tengerszint feletti magasság), z dél, méter. A `yaw` fok, 0 = kelet, 90 = dél, felülről nézve az óramutató járása szerint; A `modellek/` GLB-i a játék meglévő készletének tengelyét követik: **az út felé néző oldaluk +X, a hosszuk Z**. Ezért three.js-ben `rotation.y = -(yaw + 90)·π/180`. A fák (`modellek/fak/`) forgása közömbös.

**Modulok:** `ds` = m a modul elejétől, `r` = b (bal fal), j (jobb fal) vagy k (középvonal), `o` = m a faltól kifelé, `z` = f (talajhoz) vagy u (úthoz), `dz` = magassági eltolás, `yaw` az út irányához képest.

**Aminek nincs GLB-je:** a `modellek/potlo.json` adja meg, melyik kész modell álljon a helyén; ahol üres (`null`), ott a játék meglévő eleme kell (nézők, pályabírók, kerítések, betonhidak).

**Mintabetöltő:** a `minta.html` a csomagból felépít egy kulcshelyet (`minta.html#5`, `#13`…). Nyers fénnyel és egyszínű talajjal készült: a betöltés és a tengelyek helyes módját mutatja, a látványt a játék adja hozzá.

## A 15 kulcshely
| # | Hely | km | óra | idő | ami ott áll |
|---|---|---|---|---|---|
| 1 | Rajt, Zakopane, koliba | 0.2 | 7:45 | tiszta, völgyi köd | goral_haz_c ×20, goral_haz_b ×14, fakerites ×10, pajta ×9, ronkhaz_kis ×8, goral_haz_a ×6, viragladak ×5, pad_asztal ×3, rendezvenysator_b ×2, zaszlo_tdt ×2, koliba_podhale_a, medve_all, tabla_30, zaszlo_pl, zaszlo_apex, tabla_pl_ |
| 2 | Poronin, hódos tábla | 7.7 | 10:15 | tiszta délelőtt | goral_haz_b ×9, pajta ×8, ronkhaz_kis ×7, goral_haz_c ×7, kanyarnyil_piros ×3, goral_haz_d ×2, tabla_hod, sziklatomb_b, sziklatomb_d, sziklatomb_e, tormelek_b, tabla_50, kapolna |
| 3 | Bukowina, panoráma bölényekkel | 14.2 | 12:40 | felhőrésből sugárzó nap | legelokerites ×115, boleny_a ×4, boleny_b ×4, boleny_c ×4, sas |
| 4 | Jurgów, medvepár | 25.7 | 13:30 | tiszta kora délután | sziklafal_b ×2, medve_all, medve_kotalpon, koliba_podhale_b, sziklatomb_a, sziklatomb_d, sziklatomb_c, tormelek_a |
| 5 | Ždiar, KOLIBA TATRANSKÁ | 33.6 | 14:20 | tiszta délután | pad_asztal ×9, napernyo_fa ×4, kanyarnyil_sarga ×2, koliba_zdiar, solyom, zaszlo_sk, zaszlo_tdt, farakas, ronkhaz_kis, szenaboglya_a, szenaboglya_b, szenaboglya_c |
| 6 | Tatranská Kotlina, vízesés és viadukt | 43.4 | 15:10 | borult, vizes út | viadukt_iv ×16, viadukt_piller_4 ×15, viadukt_hidfo ×2, vizeses, sziklafal_f, sziklafal_c, sziklafal_b, sziklafal_d, sziklafal_e, sziklafal_a, sziklatomb_a, sziklatomb_b, tormelek_b |
| 7 | Tatranská Lomnica, naplemente, 537-es tábla | 52.6 | 19:35 | naplemente | zaszlo_sk ×3, sziklatomb_a, sziklatomb_e, ronkhaz_kis |
| 8 | Starý Smokovec, Gerlach, zápor | 59.3 | 16:15 | felvonuló zápor | sin ×105, felsovezetek ×21, kanyarnyil_sarga ×6, hollo ×2, altanka, medve_all, sziklatomb_c, sziklatomb_a, sziklatomb_d, pad_asztal, tormelek_a, sziklatomb_e, szallo |
| 9 | Važec–Východná, tehenek, Kriváň | 90.5 | 17:40 | arany délután | legelokerites ×74, szenaboglya_a ×5, tehen_a ×4, molino_d ×4, molino_b ×4, szenaboglya_c ×3, szenaboglya_b ×2, tehen_b ×2, tehen_c ×2, pajta |
| 10 | Cél, Pribylina | 116.9 | 20:15 | bíbor alkony | zaszlo_sk ×11, zaszlo_tdt ×10, zaszlo_apex ×5, sin ×5, ronkhaz_kis ×4, zdiar_haz_a, celkapu_11, biroi_allvany, sin_utkozobak, gozmozdony, erdei_kocsi, allomas |
| 11 | Olcza, köd, sajtosbódé | 4.6 | 7:55 | hajnali pára, nedves út | leckerites_ko ×10, ronkhaz_kis ×8, vasut_toltes ×6, goral_haz_b ×5, pajta ×4, kanyarnyil_piros ×3, goral_haz_c ×2, goral_haz_d, sajtosbode, medve_all, hollo, farakas, sziklatomb_c, tabla_pl_hely_poronin, tabla_pl_irany_a, goral_ha |
| 12 | A bukowinai emelkedő | 13.6 | 9:30 | tiszta délelőtt | legelokerites ×60, boleny_c ×4, boleny_a ×4, zaszlo_tdt ×4, boleny_b ×3, sas, tabla_pl_hely_bukowina |
| 13 | Határhíd, Jurgów–Podspády | 26.9 | 13:00 | tiszta dél | csokorlat_kettos ×20, racshid_alj ×13, patak_a ×6, racshid_b ×6, racshid ×6, sziklatomb_d ×6, racshid_veg_b ×4, racshid_veg ×4, kopiller ×4, sziklafal_f ×3, sziklatomb_e ×3, sziklatomb_c ×3, sziklatomb_b ×3, sziklatomb_a ×2, szikl |
| 14 | Lejtmenet Mengusovce felé | 71.1 | 16:50 | késő délutáni nap | legelokerites ×40, molino_a ×3, molino_b ×3, zaszlo_sk ×2, tehen_c ×2, tehen_a ×2, tehen_b ×2, solyom ×2, koliba_kis |
| 15 | Utolsó szektor | 114.7 | 19:55 | mély alkony | fakerites ×10, koliba_kis_alkony, medve_all, vezetooszlop_sk, madarraj |

## Takarékos sorrend
1. A 2. szakasz (26,3–54,5 km) nyers vonala, útsávja és a hegyek: guruljon végig az autó.
2. Fák és tárgyak példányosítva a listákból, közeli és távoli modellel.
3. Fény és köd a fénytervből; naplemente 52,6 km-nél.
4. Vízesés: `vizeses` modell, előtte a `viz/` képei áttetsző lapokon, permet, `hang/vizeses_*`.
5. A többi szakasz ugyanazzal a kóddal, csak más `s` tartománnyal.

## Megkötések
- A modellek feliratain HENRIS LABS, VELTRA, APEX, ALPENRING és TOUR DE TATRAS áll: mind saját, kitalált név. Valódi márka nem kerülhet bele. Ha a webes játékban a csapatnév írásmódja más, a webes szabály az erősebb: takard el vagy cseréld a felirat képét.
- A `FORRASOK.md` sorait a játék stáblistájában fel kell tüntetni.
