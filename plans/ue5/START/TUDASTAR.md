# TUDÁSTÁR – versenyjáték Unreal Engine 5.9-ben

**Források:** (tananyag p:mp) = az egyórás UE 5.6-os tanfolyam jegyzete, `TANANYAG.md`; (tananyag, APEX-terv) = annak záró fejezete; (kézikönyv n.) = `APEX-Motorsport-UE5-Kezikonyv.md`; (kiegészítés n.) = `APEX-Tananyag-kiegeszites.md`; (régi: fájl) = `hypex-car-simulator`, UE 5.6. „→ projekt” = saját szabály a tulajdonos kéréséből.
**Rangsor:** kézikönyv és kiegészítés > tananyag, mert mérésre és csomagolt játékra épülnek. Menü-, node- és API-név: az 5.9-ben ellenőrizendő.
**ELTÉRÉS** = a tananyag így csinálja, ez a projekt másképp.

## 0. Alapszabály: beállítás soha ne legyen kódban
- Pálya, autó, időjárás, fény, kamera, bemenet, AI és HUD értéke adatfájlban vagy adat-assetben éljen; a kód csak olvassa. → projekt
- Feloldási sorrend: platform → grafikai profil → pálya időjárásprofilja → járműosztály → autó → bemeneti eszköz → felhasználói opció. Betöltés után naplózd a ténylegesen feloldott értéket. (kézikönyv 2.)
- Ismeretlen pályaazonosítóra adj látható hibát, ne tölts be csendben másik pályát. (kézikönyv 2.)
- Írd a mértékegységet a mezőnévbe (`SpeedMps`): az Unreal cm-ben, a számítás SI-ben megy. (kézikönyv 2.)

## 1. Projektindítás
- Sorrend: vezethető autó → zárt spline → sorrendhelyes kapuk → olvasható kamera → látvány. (kiegészítés, videók 1.)
- Indulj a Games → Vehicle sablon Time Trial változatából; ha az alap Play hibás, ne építs rá. (tananyag 00:30, 01:07)
- **ELTÉRÉS:** a tananyag tisztán Blueprint. Itt a versenyszabály, a konfigurációellenőrző, a kormányzás és a telemetria tesztelhető C++, a Blueprint a szerelés. (kézikönyv 2.)
- GPU nélküli Linuxon csak kódot, adatot, szkriptet írj; a képet és az FPS-t a Windows-gépen igazold. (tananyag, APEX-terv)

## 2. Első vezethető autó
- A közös logika a szülőosztályban legyen, a játékos- és az AI-autó (`BP_CarAI`) ennek gyereke; előbb állandó gázzal (0.5) és kormánnyal (1) bizonyítsd, hogy vezérelhető. (tananyag 01:48, 03:00)
- **ELTÉRÉS:** a Max Torque 500 / Max RPM 3500 csak a sablonautó fékezése (tananyag 18:01). Itt osztályonkénti adat a motorgörbe, váltó, fék, tapadás, aero. (tananyag, APEX-terv)
- A látható kerékközép egyezzen a fizikai pivottal és sugárral; az ütközőtest egyszerű legyen. (kiegészítés, videók 2.; kézikönyv 4.1)
- Hangolás előtt nézd a futóművet: `ShowCOM`, `ShowSuspensionRaycasts`, `ShowRaycastMaterial`, `ShowWheelForces` (az 5.9-ben ellenőrizendő). (kiegészítés 1.)

## 3. Bemenet és irányíthatóság
- Naplózd külön: eszköz → nyers jel → vezetői parancs → Chaos → mért mozgás; a játékos és az AI ugyanabba a parancsszerkezetbe írjon. (kézikönyv 2.)
- Három profil kell: billentyű (fel- és leépülő jel), gamepad (mért holtzóna), kormány (saját kalibráció, csillapítás nélkül). (kiegészítés 1.)
- Gamepad: |x| ≤ d esetén 0, kívül sign(x)·clamp((|x|−d)/(1−d),0,1)^p. A d és p adat legyen. (kézikönyv 3.2)
- Ne szűrj kétszer: a saját rámpa és a Chaos `RiseRate`/`FallRate` késleltetése összeadódik. A rámpa rate × dt, ne képkockánkénti lépés. (kézikönyv 3.1)
- Billentyűs fékfelfutás kiindulása: kb. 0,20 s száraz, 0,27 s nedves; W+S együtt fékez. (kézikönyv 3.1)
- Fókuszvesztéskor és lecsatlakozáskor minden parancs menjen nullára; a próbasor (80 ms impulzus, szlalom, fék, vizes ív, rázókő, kézi kör) 30/60/120 fps-en is fusson. (kiegészítés 1.; kézikönyv 5.)

## 4. Ellenfelek és pályaspline
- Zárt `BP_TrackSpline`; pontjai a talajon (`End`), kanyarban sűrűbben, felülnézetből és oldalról is ellenőrizve. (tananyag 06:16, 40:51)
- Relatív szöggel kormányozz: `Find Look At Rotation` → `Delta Rotator` (B = `Get Actor Rotation`) → Yaw → `Map Range Clamped` (−90…90 → −1…1). A lekérdezés tere World. (tananyag 15:45)
- **ELTÉRÉS:** nem fix 500 cm-es, érintő menti előretekintés kell, hanem ívhossz a zárt spline-on: `look_m = clamp(speed_mps * preview_s, min_m, max_m)`, `target_s = positive_mod(s + look_m, lap_length_m)`. (kézikönyv 6.1)
- Az input key nem centiméter: a tananyag APEX-tervének `dist = FindInputKeyClosest…` sora hibás; előbb váltsd távolsággá. (kézikönyv 6.1)
- **ELTÉRÉS:** állandó 0.5 gáz helyett célsebességprofil kell, visszafelé számolt fékezéssel: v = √(v_kanyar² + 2·a·táv). (kézikönyv 6.1)
- A haladást az előző szakasz környékén keresd, ne globális legközelebbi ponttal; Suzuka felüljárójánál különben átugrik. (kézikönyv 6.1)
- Kerüléshez három ívet vizsgálj (ideális, bal, jobb), külön be- és kilépési küszöbbel; ha nincs hely, lassíts. (kézikönyv 6.2)
- A nehézség előrelátást és célsebességet változtasson, ne titkos tapadást. (kézikönyv 6.2)
- **ELTÉRÉS:** a Tick helyett induláskor kösd be a spline-t, és a hiányát hibaként jelezd; a `Get Actor Of Class` (tananyag 13:37) csak egyetlen spline-nál egyértelmű. (kézikönyv 2.)

## 5. Versenyszabály, rajt, kapuk
- Állapotgép: Betöltés → Rács → Visszaszámlálás → Verseny → Célba érés → Eredmény; újraindításkor töröld a régi időzítőket. (kézikönyv 6.3)
- **ELTÉRÉS:** a rajtot a versenybíró engedi, a widget csak megjelenít. A tananyag 3→5 mp-es visszaszámlálása (20:01) a lassú AI-t leplezi; itt öt lámpa van, az AI-t adatban javítsd. (kézikönyv 1.1, 10.2; tananyag, APEX-terv)
- Kapuadat: `SessionId`, `TrackVersion`, `GateId`, sorszám, irány. Csak a soron következő, jó irányú, még el nem fogadott áthaladás érvényes; gyors autónál a két helyzet közti szakaszt vizsgáld. (kézikönyv 6.3)
- **ELTÉRÉS:** a sablon kézzel láncolt `Next Marker` mezője (tananyag 44:07) helyett a kapusor pályaadatból jöjjön, a célvonal után az első kapuval folytatódva. → projekt
- Rangsor: teljes körök + érvényes szektorhoz kötött haladás, célba éréskor befagyasztva. A puszta „kör × hossz + táv” képlet kevés. (kézikönyv 6.3)
- Három kötelező próba: tiszta kör, kihagyott kapu, fordított célátlépés; csak az első érvényes. (kézikönyv 1.1)

## 6. Kamera
- Chase kiindulás: `Target Arm Length` 450, `Socket Offset` Z 100; adat legyen, autónként felülírható. (tananyag 47:41)
- Külön vezetői nézet és rögzített mérőkamera kell. (kézikönyv 9.4)

## 7. Pályaépítés és terep
- Három külön vonal: fizikai úttest, versenyhaladás, ideális ív. A Landscape Spline csak az úté lehet. (kézikönyv 1.1, 7.1)
- Sorrend: alaprajz → magasság → autóval bejárt greybox → korlát, rázókő, box → épület → anyag → költség. (kézikönyv 7.1)
- **ELTÉRÉS:** az Enable Streaming kikapcsolása (tananyag 38:05) csak kis bemutatóra jó. Itt marad; 250 km/h-nál 2 s alatt kb. 139 m fogy, ehhez méretezd az előtöltést. Kapu és ütköző sosem tűnhet el. (kézikönyv 7.3)
- Pilótaszemből tervezz; a féktáv támpontja előbbre való a dísznél. Az ihletett pályát ne nevezd valódinak, a valódinál írd fel az évet. (kézikönyv 7.1, 7.2)
- **ELTÉRÉS:** a kézzel festett növényzet (Density kb. 10, fa Scale 1,5–1,8; tananyag 51:21) itt adatból és seedből szülessen; a kanyar ritka növényzettel is legyen felismerhető. (kézikönyv 1.1; → projekt)

## 8. Anyagok, színek, nedves út
- **ELTÉRÉS:** a tananyag színenként duplikál anyagot (22:22). Itt egy mesteranyag és Material Instance kell; a szín és a rajtszám autónkénti adat. → projekt
- Az anyaghelyet név szerint keresd; a tananyag Element Index = 1 értéke csak a sablonautóra igaz. (tananyag 22:22; → projekt)
- Véletlen festéshez rögzített seed kell. (kézikönyv 1.1)
- Rétegek: aszfalt, folt, gumicsík, festés, javítás, nedvesség. Az aszfalt sosem fém; a maszk és a normál nem sRGB. (kézikönyv 8.1; régi: bootstrap_ue.py)
- Nedves úton három zóna legyen: száraz, átitatott, tócsa; ne homogén tükör. (kézikönyv 8.2)
- Az időjárás egy közös adat, két kimenettel: renderelt maszk és fizikai tapadás. (kézikönyv 8.2; kiegészítés 2.)

## 9. Éjszakai fény
- Az emisszió és az út megvilágítása két külön beállítás; ne a globális expozícióval javíts. (kiegészítés 2.)
- Előbb köd és bloom nélkül, fix expozícióval állítsd a kulcsfényeket. (kézikönyv 9.2)
- Árnyékot a kulcsfény kapjon; Lumen- és VSM-változást egyenként, mozgó klipen bírálj el. (kiegészítés 2.; kézikönyv 9.2)
- Marina Bay köde és színezése ne menjen át más pályára; pályánként legyen látványprofil. (kézikönyv 14.)

## 10. Effektek
- A permet a kerék érintkezési pontjáról induljon; ereje a vízborítás, a keréksebesség és a slip függvénye, álló keréknél nulla. (kiegészítés 2.)

## 11. Asset és import
- Rögzítsd: egység, origó, előre tengely, LOD, színtér, ütköző, licenc, forrás. Rippelt modell és jóvá nem hagyott logó tilos. (kézikönyv 10.1)
- Nanite előtt ellenőrizd az asset és az RHI támogatását, széllel mozgó (`World Position Offset`) lombnál külön is. (kiegészítés 2.; tananyag 55:01)
- **ELTÉRÉS:** a „nincs méretkorlát” nem mindenhol 4K: a nagy textúra a közeli felületé. (kézikönyv 12.1)

## 12. Kijelző és hang
- A HUD a versenybíró idejét olvassa, sajátot ne számoljon; DRS, ERS, gumihő csak valós adat mögött jelenjen meg. (kézikönyv 2., 10.3)
- A motorhang fordulat, terhelés és nézet szerint rétegzett; a gumi, szél, eső külön réteg. (kézikönyv 10.3)

## 13. Mérés, csomagolás, kiadás
- Azt mérd, amit a játékos kap: csomagolt .exe, ugyanaz az indító, alapbeállítás; a régi jó buildet őrizd meg. (kiegészítés 3.)
- Adj p50/p95/p99 képkockaidőt, CPU/GPU-t, VRAM-ot; 60 fps = 16,67 ms. (kiegészítés 3.)
- Hiányzó assetnél a cooklistát javítsd, ne tegyél mindent AlwaysCookká. (kézikönyv 12.2)
- Állapot: PASS / HOLD / FAIL / NOT RUN, pályánként. A fordítás nem csomag, egy pálya PASS-ja nem az összesé. (kézikönyv 14.)

## 14. Gyakori hibák

| Jelenség | Ok | Javítás |
|---|---|---|
| AI rossz irányba kormányoz | abszolút világszög | `Delta Rotator` (tananyag 15:45) |
| AI a pálya végén falnak megy | nyitott spline | zárt kör (tananyag 16:37) |
| Autók a rajtnál összeakadnak | szűk rács, rossz irány | ütköző, irány, spawnmagasság sorban (kézikönyv 6.2) |
| Az üveg kap karosszériaszínt | rossz anyaghely | név szerinti anyaghely (tananyag 22:22) |
| Fekete kép Play után | GameMode, Pawn, kamera, spawn, be nem töltött cella | ebben a sorrendben nézd (kézikönyv 1.1) |
| Rossz helyen indul a játékos | sablonból maradt PlayerStart | töröld a feleslegest (tananyag 31:17) |
| Távoli hegy anyag nélkül | cella nincs betöltve | hatótáv, HLOD; ne kapcsold ki a streaminget (kézikönyv 7.3) |
| Apró, vibráló fűminta | túl nagy tiling | paraméter; a videóban 0.1 × 0.1 (tananyag 35:43) |
| Kapu nem érzékel | keskeny, ferde vagy megszakadt lánc | teljes szélesség, merőleges, ellenőrzött sorrend (tananyag 44:07) |
| Kapu látszik játékban | nincs elrejtve | `Hidden in Game`; az overlapet külön teszteld (tananyag 57:54) |
| Fák túlzottan lengenek | erős szélparaméter | sway 0,5 → 0,1; Intensity és Speed 0,1 (tananyag 53:31) |
| Beragadt gáz | fókuszvesztés | parancsok nullázása (kiegészítés 1.) |
| Rázókőn megpördül | varrat, ütköző, felületváltás | érintkezési napló, nem a szín (kézikönyv 13.) |
| Sötét éjszakai út | csak emisszív fény van | valódi útfény; Surface Cache nézet (kézikönyv 9.2) |
| Editorban jó, csomagban hiányzik | kimaradt a cookból | hivatkozáslánc, cooklista (kézikönyv 12.2) |

## 15. Átvehető részek a korábbi Unreal-projektből
`hypex-car-simulator`, 0.1.0. A magtesztje Linuxon hibátlan (64 célba ért autó), Unrealben mért eredménye nincs. Csak másolj belőle, a régit ne módosítsd.

| Rész | Döntés | Mire figyelj |
|---|---|---|
| `ApexSim.h` `Session::gate`, `position`, `progress` | **átvenni** | Sorrend, irány, szélesség jó. `Gates=12`, `Count=8` és a büntetések adatba kerüljenek. |
| `ApexSim.h` `Track::at`, `wrap`, `signedDiff`, `marks` | **átvenni** | Jó ívhossz-tábla méterben; a pontok adatfájlból jöjjenek. |
| `Track::near` | **átírni** | Globális, 2D-s keresés; a régi Suzuka nem keresztezi önmagát, a teszt ezért nem jelez. |
| `Session::bot` | **elvként** | Előretekintés `clip(v*.63+7,8,36)` m, fékezési profil kb. 100 m-ig; gyors autóhoz rövid. |
| `Session::move`, `Spec` | **nem** | Egyszerű saját fizika; helyette Chaos, tesztben maradhat pótautó. |
| `Track` beégetett pontjai, `height` | **nem** | 1,7–2,0 km-es ihletett pályák; a `clamp(scene,0,3)` csendben másikat ad. |
| `Tests/sim.cpp`, `Tools/test-core.sh` | **átvenni** | Bővítsd keresztező pályával és fordított céllal. |
| `Tools/bootstrap_ue.py` | **mintát** | Jó az import és az `APEX_BOOTSTRAP_OK` jel; a színek konstansok, és minden futás törli a kézi anyaggráfot. Python API az 5.9-ben ellenőrizendő. |
| `Tools/Start-Apex.ps1` | **átvenni** | Kilépési kód és naplójel együtt dönt. Az `UE_5.6` út legyen paraméter. |
| `Tools/Package-Apex.ps1` | **átvenni** | BuildCookRun-váz; csak Development, manifest és hash nélkül. |
| `Tools/make_pbr.py` | **ideiglenesen** | Saját, ismétlődő 4K aszfalt; a végleges anyagot cseréld. |
| `Config/*.ini` | **részben** | Lumen, VSM, DX12/SM6 kapcsolók az 5.9-ben ellenőrizendők; az AlwaysCook-mappák nem kellenek. |
| `ApexRaceMode.cpp` | **nem** | Minden egy osztályban, kockákból épít, hiányzó anyagot csendben `DefaultMaterial`-ra cserél. A HUD magyar feliratai átvehetők. |

## 16. Ha több kell
- Kattintásonkénti lépés: `TANANYAG.md`, időbélyeg szerint (youtube.com/watch?v=eYM0x9OwVlg). Telemetria: kézikönyv 5.; pályák célképe: 11.; Epic-linkek: a végén.
- A másik három videónak csak a leírása feldolgozott; ne hivatkozz rájuk megnézettként. (kiegészítés, lefedettség)
