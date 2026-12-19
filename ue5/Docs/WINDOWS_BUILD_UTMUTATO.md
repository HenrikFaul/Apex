# APEX Motorsport UE5 — Windows build útmutató

Lépésről lépésre, László gépére szabva: **Windows 11, 64 GB RAM,
RTX 5060 Ti 16 GB**, projektcél: **`F:\ApexMotorsport_UE5\`**, motor:
**Unreal Engine 5.6 vagy újabb stabil**.

Alap tananyag: https://www.youtube.com/watch?v=eYM0x9OwVlg (59:23),
magyar feldolgozás: `workspace/apex-assets/ue5-course/TANANYAG.md`.
A haladást az [ELLENORZO_LISTA.md](ELLENORZO_LISTA.md) fájlban pipáld.

> Őszintén az elején: ez a csomag váz + forrás + terv. Az editort a Linux
> VM-ben nem futtattuk, ezért az első megnyitáskor előfordulhat fordítási
> vagy asset-hivatkozási hiba — a 12. fejezet (gyakori hibák) és a
> screenshot-visszaküldés (14. fejezet) pont erre van.

---

## 1. Epic Games Launcher és Unreal Engine 5.6 telepítése

1. Töltsd le az **Epic Games Launchert** az epicgames.com oldalról, telepítsd,
   jelentkezz be (vagy regisztrálj Epic-fiókot — ingyenes).
2. Launcher → bal oldalt **Unreal Engine** → **Library** fül →
   **Engine Versions** mellett **+** → válaszd az **5.6.x** legfrissebb
   stabilt (ha van újabb stabil, pl. 5.7, az is jó, de a tananyag 5.6-ra
   készült; első körben maradj 5.6-nál, hogy a menük egyezzenek).
3. **Install** — a telepítés helye legyen gyors SSD, legalább 60 GB szabad
   hellyel (a motor + sablonok + DerivedDataCache). A telepítés közben a
   Launcher felkínálja a komponenseket: hagyd bepipálva a
   **Core Components**, **Starter Content** és a **Templates** elemeket,
   mert a Vehicle template kelleni fog. A platformok közül elég a
   **Windows** (a többi csak helyet foglal).
4. Frissítsd a **NVIDIA drivert** a legfrissebb Game Ready / Studio verzióra
   (RTX 5060 Ti, DLSS-hez és Lumenhez fontos), majd indítsd újra a gépet.
5. Ellenőrzés: Launcher → Unreal Engine → **Launch** — az editor elindul,
   megjelenik a projektválasztó. Zárd be egyelőre.

## 2. Visual Studio 2022 és workloadok

C++ fordításhoz (és a projekt esetleges C++ moduljaihoz) kell. Blueprint-only
projektnél is érdemes fent lennie, mert a csomagolás (cook) és a pluginok
gyakran igénylik.

1. Töltsd le a **Visual Studio 2022 Community**-t (ingyenes) a
   visualstudio.microsoft.com oldalról.
2. A telepítőben pipáld be a **„Game development with C++"** workloadot.
   Ez hozza az MSVC fordítót, a Windows SDK-t és az Unreal integrációt.
3. A jobb oldali részletezőben ellenőrizd, hogy be van pipálva:
   - MSVC v143 build tools (x64/x86)
   - Windows 11 SDK (vagy Windows 10 SDK 10.0.19041+)
   - C++ profiling tools / C++ AddressSanitizer (opcionális, de hasznos)
   - **Unreal Engine installer** komponens (ha felkínálja)
4. Telepítés után indítsd el egyszer a Visual Studiót, jelentkezz be, hogy
   az első indítási varázsló lefusson.
5. Opcionális, de ajánlott: **.NET SDK** (az UnrealBuildTool használja) —
   a VS workload általában hozza; ha a fordítás .NET-hiányra panaszkodik,
   telepítsd a .NET 8 SDK-t külön.

## 3. Projekt kicsomagolása

1. Hozd létre a mappát: `F:\ApexMotorsport_UE5\`
   (rövid, szóköz- és ékezetmentes útvonal — hosszú/ékezetes útvonalon a
   fordító és a cook is el szokott hasalni).
2. Csomagold ki ide a kapott csomagot úgy, hogy a `README.md`, `Docs\`,
   `Content\`, `Config\`, `Tracks\`, `AssetPipeline\` (és ha van,
   `Source\`, `*.uproject`) közvetlenül ebben a mappában legyen, ne egy
   plusz almappában.
3. Ellenőrizd a szabad helyet az `F:`-en: a projekt a cache-sel és a
   builddel együtt 100 GB fölé nőhet. Ha kevés a hely, a
   `DerivedDataCache` később áthelyezhető, de jobb előre számolni vele.

## 4. A `.uproject` megnyitása (és ha nincs)

**Ha van `.uproject` a csomagban:**

1. Dupla kattintás a `.uproject` fájlra. Ha a Windows nem tudja, mivel
   nyissa: jobb klikk → Társítás → az UE 5.6 `UnrealEditor.exe`-je
   (jellemzően `C:\Program Files\Epic Games\UE_5.6\Engine\Binaries\Win64\`).
2. Ha a projekt C++ modulokat tartalmaz és nincs lefordított bináris, az
   editor megkérdezi: „Missing modules… Would you like to rebuild them now?"
   → **Yes**. Ez az első alkalommal 5–20 perc is lehet. Ha hibát dob,
   lásd a 12. fejezetet.
3. Első megnyitáskor a shader-fordítás (shader compiling) a jobb alsó
   sarokban fut — várd meg, amíg kész, különben minden anyag szürke/
   kockás lesz, és a Play is akadozik.

**Ha nincs `.uproject` a csomagban** (csak váz/terv érkezett):

1. Indítsd el az UE 5.6 editort → **Games** kategória → **Vehicle** template.
2. Projekt típusa: **Blueprint** (C++ csak akkor, ha a csomag `Source\`
   mappát is tartalmaz és kifejezetten C++-ra van tervezve).
3. Variáns: **Time Trial** (ebben van pálya, időmérő és checkpoint-rendszer).
4. Hely: `F:\`, név: `ApexMotorsport_UE5` → **Create**.
5. Zárd be az editort, majd másold át a csomagból a `Content\` (Apex mappa),
   `Config\`, `Tracks\`, `AssetPipeline\`, `Docs\` mappákat a projektbe,
   felülírva, amit kell. Ezután nyisd meg újra a `.uproject`-et.

**Alapellenőrzés (tananyag 01:07):** Play gomb — vezethető autó az alap
pályán; a Content Browserből nyisd meg a Time Trial pályát, ott is Play.
Ha már a sablon sem működik, ne menj tovább: motorverzió/driver a gyanús.

## 5. C++ fordítás (ha a projekt tartalmaz C++-t)

1. Jobb klikk a `.uproject` fájlon → **Generate Visual Studio project files**.
2. Nyisd meg a keletkezett `.sln`-t Visual Studio 2022-ben.
3. Konfiguráció: **Development Editor**, platform: **Win64**.
4. Jobb klikk a projektmodulon → **Build**. Első fordítás hosszú; a
   továbbiak inkrementálisak.
5. Ha az editor nyitva van, a C++ változtatásokhoz használd a
   **Live Coding**-ot (Ctrl+Alt+F11), de szerkezeti változtatásnál
   (új osztály/property) zárd be az editort és fordíts VS-ből.
6. Tipikus fordítási hibák és javításuk a 12. fejezetben.

## 6. Vehicle template assetek átvétele

A tananyag rendszere a sablonra épül, nem nulláról írunk járműfizikát:

1. Ha a projekt nem a Vehicle template-ből készült: Content Browser →
   **Add** → **Add Feature or Content Pack** → **Blueprint** fül →
   **Vehicle** (Time Trial variáns, ha választható) → Add to Project.
2. Így kerül be többek között:
   - **Vehicle Pawn Base** (szülőosztály: gáz/fék/kormány inputlogika),
   - a **Sports Car** gyerekosztály (a játékosautó; „Advanced Sports Car"),
   - **Track Gate** checkpoint-kapu és célvonal-logika,
   - start widget visszaszámlálással, HUD/időmérő,
   - Time Trial pálya (munkapályának jó).
3. A sablon assetjeit **ne módosítsd közvetlenül** ott, ahol az APEX-logika
   eltér: duplikálj, és a másolatot nevezd át APEX-névre
   (`BP_PlayerCar`, `BP_CarAI` stb.), a `Docs/BLUEPRINT_TERV.md` szerint.
   Így a sablon frissítése nem írja felül a munkádat.

## 7. Blueprint létrehozás a BLUEPRINT_TERV.md alapján

Nyisd meg a `Docs/BLUEPRINT_TERV.md` fájlt, és osztályonként haladj.
A tananyagból átvett mag (időbélyegekkel az ellenőrző listában):

1. **`BP_CarAI`** — a Sports Car gyerekosztály duplikátuma (01:48).
   A játékos-input eseményeket **nem kell törölni**: AI-nál nem sülnek el.
   - Teszt (03:00): Event BeginPlay → Vehicle Movement Component →
     **Set Throttle Input 0.5**, **Set Steering Input 1** → Play: az AI
     köröz. Ha ez megy, a vezérlés kódból működik.
2. **`BP_TrackSpline`** — Blueprint Class, szülő: **Actor**, benne
   **Spline Component** (05:08). Compile + Save. Logika nem kell bele.
3. **`FollowTrackSpline` függvény** a `BP_CarAI`-ban (08:17–13:37):
   bemenet `BP_TrackSpline` Object Reference, kimenet Steering (Float).
   Lánc: Find Tangent Closest to World Location (**Coordinate Space:
   World**) → Normalize → ×500 (lookahead, 5 m) → + Get Actor Location →
   Find Location Closest to World Location (World) → Find Look At Rotation
   → **Delta Rotator** (A: kívánt irány, B: Get Actor Rotation) → Z (Yaw)
   → Map Range Clamped (−90…90 → −1…1).
   - Bekötés: BeginPlay-ben **Get Actor Of Class** (`BP_TrackSpline`) →
     Promote to Variable; gáz 0.5 egyszer BeginPlay-ben;
     **Event Tick** → FollowTrackSpline → **Set Steering Input**.
   - A Delta Rotator kihagyása a tananyag bemutatott hibája (15:21–15:45):
     abszolút szöggel az AI rossz irányba kormányoz.
4. **Sebességhangolás** (18:01): AI- és játékosautón egyformán
   Vehicle Movement Component → Engine Setup → **Max Torque 500**,
   **Max RPM 3500** (kiindulás; APEX-osztályonként később eltér).
5. **Rajt-visszaszámlálás 5 mp** (20:01): start widget, 5→4→3→2→1→GO,
   minden lépéshez Play Animation.
6. **Autószínek** (22:22): Material Instance-ok duplikálással, Construction
   Scriptben Set Material — **Element Index ellenőrzése** (a sablon
   karosszériája az 1-es index; rossz index = üveg/más felület színeződik).
   Véletlen színhez Colors tömb + Random Array Item; egyedi mezőnyhöz kézi
   kiosztás példányonként (25:48).
7. **Checkpointok** (44:07): Track Gate kapuk a pálya teljes szélességében,
   haladásra merőlegesen, `Next Marker` lánccal; utolsó kapu célvonalnak
   jelölve, annak nincs következő markere. Játékban rejtés:
   **Hidden in Game** (57:54) — vagy látható LED-kapu APEX-módra.
8. **Kamera** (47:41): játékosautó Spring Arm → Target Arm Length **450**,
   Socket Offset Z **100** kiindulásnak.
9. APEX-bővítések a terv szerint: magyar HUD, pozíció spline-távolságból,
   szektoridők, sebességfüggő lookahead és görbület-alapú fék/gáz,
   osztály-setupok (F1/GT3/Hypercar/NASCAR/utcai), DRS/ERS/nitro.

Minden Blueprint után: **Compile** (zöld pipa), **Save**, és egy gyors
Play-teszt, mielőtt továbbmennél.

## 8. Pálya-spline import a Tracks/*.json alapján

A `Tracks\` mappa JSON-fájljai a pályák középvonalát/racing line-ját
tartalmazzák pontsorozatként (koordináták méterben vagy cm-ben — a fájl
fejlécében/`units` mezőjében ellenőrizd; az UE belső egysége a **cm**,
tehát méter esetén ×100 kell).

1. Nyisd meg a cél levelt (első körben a Time Trial pálya vagy egy új
   **Open World** level, tananyag 28:07).
2. Húzd be a `BP_TrackSpline`-t a levelbe.
3. A JSON pontjait vidd át spline-pontokká, sorrendben:
   - Kézi módszer (tananyag 06:16 / 40:51): pont kijelölése, **Alt+húzás**
     új pont, minden pontnál **End** (talajra snap). Felülnézetből dolgozz,
     kanyarokban sűrűbb pontokkal.
   - Adatvezérelt módszer (ajánlott APEX-ben): Editor Utility / Python
     script olvassa a JSON-t, és a Spline Component pontjait
     (`AddSplinePoint` / `SetLocationAtSplinePoint`) állítja be, majd
     **Set Closed Loop** bekapcsolása. Ha a csomag tartalmaz ilyen scriptet
     a `Tracks\` vagy `AssetPipeline\` alatt, azt futtasd az editor
     Python konzoljából (Window → Developer Tools → Output Log, alul
     Python mód); ha nem, a kézi módszerrel is célba érsz, és a scriptet
     külön iterációban pótoljuk.
4. **Zárt hurok:** a spline legyen zárt (Closed Loop), különben az AI a
   spline végén kisodródik/falnak megy (tananyag 16:37, 43:02). Ellenőrizd,
   hogy az utolsó és első pont közötti szakasz is a pályán fut, nem vág át.
5. Minden pont magassága a talajon legyen (End), ne a föld alatt/lebegve —
   rossz magasság = pontatlan kormányzás.
6. Landscape-út esetén (28:07–31:17): Landscape Mode, **külön spline
   layer**, Landscape Spline a JSON vonalán, spline mesh útanyaggal,
   GameMode Override = Time Trial, PlayerStart a haladási irányba.
   Open World levelnél a **World Partition streaming** kikapcsolása
   (38:05) segít, ha Play-kor fekete képernyőt vagy hiányzó távoli terepet
   látsz; mentés után töltsd újra a levelt.
7. Teszt: egy `BP_CarAI` a rajt mögé, Play — követi a spline-t egy teljes
   körön át, nem akad el, nem vág át.

## 9. Autó import az AssetPipeline alapján

1. Nézd át az `AssetPipeline\cars_manifest.json`-t: 78 egyedi GLB autó
   kategóriánként (F1, Formula, GT3, Hypercar, NASCAR, utcai),
   háromszögszámokkal. Válassz első körben **egy** autót (pl. egy GT3-at),
   ne importáld mindet egyszerre.
2. A GLB fájlt húzd be a Content Browser `Content/Vehicles/<Kategoria>/`
   mappájába (F1/GT3/Hypercar/NASCAR/Street), vagy **Import** gombbal
   válaszd ki. Az `AssetPipeline/ASSET_PIPELINE.md` és
   `import_checklist.md` részletezi a folyamatot; import-beállítások:
   - **Nanite:** kapcsold be a static mesh-eken (Build Settings →
     Nanite → Enabled), így a high-poly geometria olcsón renderelődik.
   - **Collision:** egyszerű ütközési mesh (Complex as Simple helyett
     külön egyszerű doboz/konvex), különben a Chaos fizika drága és
     bizonytalan lesz.
   - **Materialok:** a GLB PBR anyagait az UE importálja; a karosszérián
     clearcoat festéshez később Material Instance készül. Ellenőrizd az
     anyaghelyek (Element Index) sorrendjét — a színváltás ezen múlik.
   - **Pivot/scale:** az autó hossza ~4,5–5,6 m legyen (UE cm: 450–560).
     Ha az importált autó óriási/parányi, a forrás egysége rossz
     (m vs cm) — import scale-lel javítsd, ne actor-scale-lel.
   - **Kerekek:** a Chaos Vehicles külön kerék-mesh/pivotot igényel.
     Ha a GLB egyben hozza a kerekeket, Blenderben kell szétválasztani
     őket (külön objektum, pivot a kerékközépen) — ez külön pipeline-lépés,
     az első teszthez a sablon Sports Car kerekei/fizikája is megteszi,
     csak a karosszéria-mesh cseréjével.
3. Kösd be az autót a `BP_PlayerCar` / `BP_CarAI` gyerekosztályba
   (mesh csere a komponensen), állítsd be az osztály-setupot
   (Max Torque/RPM, váltó, kormányzási szög) a BLUEPRINT_TERV szerint.
4. Licenc: csak olyan asset kerüljön a projektbe, amelynek licencét
   rögzítettük. A manifest forrása/licence oszlopát tartsd karban.

## 10. Play teszt

1. Nyisd meg a pálya-levelt, ellenőrizd: GameMode Override, PlayerStart
   irány, AI-autók a rajtrácson (térközzel, nem egymáson — spawn-ütközés
   kipörgést okoz), spline zárt, kapuk láncolva.
2. **Play** (PIE). Ellenőrzés sorban:
   - visszaszámlálás 5→GO, játékosautó vezethető, kamera jó (450/100);
   - AI-mezőny elindul, követi a spline-t, kanyarban nem sodródik ki
     rendszeresen;
   - checkpointok aktiválódnak sorrendben, kör/cél működik, nincs
     „missing finish line" figyelmeztetés;
   - színek elkülönülnek, kapuk játékban rejtettek (Hidden in Game);
   - konzolban (Window → Developer Tools → Output Log) nincs piros hiba.
3. Teljesítmény: konzolba `stat fps` és `stat unit` — jegyezd fel az
   FPS-t és a frame time-okat (Game/Draw/GPU) chase nézetben, mezőnnyel.
4. Ha valami rossz: 12. fejezet hibakereső táblája, majd screenshot +
   leírás vissza (14. fejezet).

## 11. Windows csomagolás (Shipping, pak)

Csak akkor csomagolj, ha a Play teszt rendben van — a cook hosszú, és
PIE-ben nem látszó hibák (hiányzó asset-hivatkozás, rosszul beállított
GameMode) itt jönnek elő.

1. **Project Settings → Maps & Modes:** Game Default Map = a főmenü/pálya
   level, Global Default GameMode = az APEX GameMode.
2. **Project Settings → Packaging:**
   - Build Configuration: **Shipping**
   - **Use Pak File:** bekapcsolva (egy .pak fájlba csomagolja az
     asseteket; gyorsabb betöltés, egyben tartható build)
   - **Full Rebuild:** első csomagolásnál igen, később nem muszáj
   - Cook only maps / List of maps to include: vedd fel az összes
     pálya-levelt, különben kimaradhatnak a buildből
3. **Platforms → Windows → Package Project**, célmappa pl.
   `F:\ApexMotorsport_UE5_Build\` (ne a projektmappán belülre).
4. A cook + stage + pak + archive folyamat első alkalommal 20–60+ perc is
   lehet assetmennyiségtől függően. A naplót az Output Log mutatja;
   hibánál a `Saved\Logs\` alatti logfájl a mérvadó.
5. Kész build indítása: `<Célmappa>\Windows\ApexMotorsport_UE5.exe`.
   Teszteld a csomagolt verziót is (nem csak PIE-t): indulás, pálya,
   AI, kör, kilépés.
6. Shipping buildben nincs konzol és nincs editor-hibaüzenet — ha valami
   nem működik, csomagolj egy **Development** konfigurációt is
   hibakeresésre, és azzal reprodukáld.

## 12. Gyakori hibák és javításuk

| Jelenség | Ok | Javítás |
|---|---|---|
| AI körbe-körbe megy / rossz irányba kormányoz | Abszolút Look At szög relatív helyett (tananyag 15:21) | **Delta Rotator**: A = Find Look At Rotation, B = Get Actor Rotation, Z kimenet a Map Range Clamped-be |
| AI a spline végén falnak megy, kisodródik | Spline nem zárt hurok / befejezetlen | Spline Component → **Closed Loop** be; utolsó–első szakasz ellenőrzése; pontok végig a pályán |
| Autó színe nem változik, vagy az üveg színeződik | Rossz **Material Element Index** a Set Material node-ban | Mesh anyaghelyei közül a karosszéria indexét használd (sablonban 1); próbáld ki példányonként, melyik slot a karosszéria |
| Kormányzás pontatlan, célpont „lebeg" | Spline-pontok nem a talajon vannak | Minden pontnál **End** (snap to ground); felülnézet + oldalnézet ellenőrzés |
| Spline-lekérdezés furcsa értéket ad | Coordinate Space Local maradt | Find Tangent/Location Closest node-okon **World** mód |
| Get Actor Of Class nem találja a spline-t | Nincs `BP_TrackSpline` példány a levelben, vagy rossz osztály | Tedd le a spline-t a levelbe; osztály = `BP_TrackSpline`; egy levelben egy track spline |
| AI-autók spawnkor összeütköznek, kipörögnek | Túl közeli rajthelyek | Rajtrács térköz (autónként legalább egy autóhossz oldalirányban/hosszban), End-del talajra igazítás |
| Play után fekete képernyő / hiányzó távoli terep | World Partition streaming (Open World level) | World Settings → **Enable Streaming** ki, mentés, level újratöltése (tananyag 38:05) |
| Figyelmeztetés: hiányzó célvonal | Nincs finish gate vagy megszakadt a lánc | Utolsó kapu célvonalnak jelölve; minden kapu `Next Marker`-e a következőre mutat, a célnak nincs következője |
| Checkpoint nem aktiválódik | Túl keskeny/rosszul forgatott kapu | Kapu a pálya teljes szélességében, haladásra merőlegesen |
| Foliage után FPS-zuhanás | Túl nagy density/példányszám, nem Nanite mesh | Density csökkentése (tananyag ~10), Nanite be a foliage mesh-eken, HLOD, cull distance; mérés `stat unit`-tal |
| Fák túl erősen lengenek | Nagy sway/intensity az anyagban | Törzs sway ~0,1; levél Intensity/Speed ~0,1 (tananyag 53:31) |
| „Missing modules, rebuild?" hiba / fordítás elhasal | Hiányzó VS workload, SDK vagy .NET | 2. fejezet workloadjai; jobb klikk .uproject → Generate VS project files; VS-ből Development Editor build, hibaüzenet első sora a mérvadó |
| Editor megnyitáskor minden szürke/kockás | Shader-fordítás még fut | Várd meg a jobb alsó „Compiling Shaders" befejezését |
| Csomagolt buildben hiányzik pálya/asset | Nincs felvéve a cook listába, vagy csak editorban hivatkozott | Packaging → List of maps to include; Development builddel reprodukálni, logot nézni |
| Importált autó óriási/parányi | Forrás egység m vs cm | Import scale javítása (UE egység = cm), célhossz 450–560 cm |

## 13. Teljesítmény-hangolás RTX 5060 Ti-re

Cél: stabil 60+ FPS 1440p-ben (vagy 4K DLSS-szel), cinematic látvány
mellett. A 16 GB VRAM bőven elég, a szűk keresztmetszet a GPU frame time.

1. **Project Settings → Rendering:**
   - **Lumen** GI és Reflections: be (Dynamic Global Illumination Method =
     Lumen, Reflection Method = Lumen). Lumen Scene Detail / Quality
     közép-magas; ha GPU-bound vagy, először a Lumen qualityt vedd le.
   - **Nanite:** be (alapértelmezett UE5-ben); minden high-poly static
     mesh-en engedélyezd. Nanite mellett a háromszögszám kevésbé fáj,
     a draw call és az anyagkomplexitás annál inkább.
   - **Virtual Shadow Maps (VSM):** be — Nanite + Lumen mellett ez az
     ajánlott árnyékrendszer. Ha árnyék-acne/peter-panning van, a
     Directional Light bias értékein finomíts, ne kapcsold ki egyből.
   - **Anti-aliasing:** TSR (Temporal Super Resolution) alap; DLSS-szel
     kombinálva lásd lent.
   - **Ray tracing:** hardveres RT csak ott, ahol tényleg látszik
     (nedves aszfalt tükröződés Singapore-ban); alapból Lumen szoftveres
     módban is szép és olcsóbb.
2. **DLSS:** az NVIDIA DLSS plugin telepítése a Launcherből
   (Unreal Engine → Library → Plugins, vagy a Marketplace/Fab oldalról),
   majd Project Settings → Plugins → DLSS engedélyezése, editor újraindítás.
   Játékban DLSS Quality/Balanced 1440p/4K mellett; Frame Generation
   (DLSS 4 / Multi Frame Gen az 50-es szérián) csak akkor, ha az alap
   FPS már stabil 60 körül van — alacsony alap-FPS-nél a késleltetés
   vezetésnél zavaró.
3. **Scalability preset** (Settings → Engine Scalability Settings):
   Epic/Cinematic kiindulás; ha kevés az FPS, sorban vedd le: Shadow,
   Global Illumination, Reflections, majd View Distance. A foliage
   density-t és a cull distance-t pályánként hangold (12. fejezet).
4. **Mérés minden iterációban:** `stat fps`, `stat unit`, `stat gpu`.
   Jelentésben külön: forrás-asset háromszög vs renderelt háromszög,
   FPS és GPU frame time valódi hardveren (a te RTX-ed), felbontás,
   DLSS-mód. VM-ben mért szám nem számít.
5. **VRAM:** 16 GB mellett 4K PBR textúrák férnek; ha mégis elfogy
   (stutter, textúra-pop-in), a texture streaming pool méretét és a
   textúrafelbontást nézd meg először.

## 14. Screenshot készítés és visszaküldés ellenőrzésre

Minden iteráció vizuális kapuval zárul: screenshot előtte/utána,
összevetés a látványtervvel.

1. Play módban állj be **chase** nézetbe (alap kamera), majd **cockpit**
   nézetbe (ha már van belső kamera), magyar HUD-dal a képen.
2. Screenshot lehetőségek:
   - **F9** az editorban (viewport screenshot), vagy
   - konzol: `HighResShot 3840x2160` (4K állóképet renderel), vagy
   - Windows **Win+Shift+S** gyors képernyőkép (gyors, de alacsonyabb minőség).
   A HighResShot fájlok helye: `F:\ApexMotorsport_UE5\Saved\Screenshots\`.
3. Küldj vissza ellenőrzésre:
   - chase + cockpit screenshot (PNG, lehetőleg 4K vagy natív felbontás),
   - FPS és frame time (`stat unit` értékei), felbontás, DLSS-mód,
   - pálya/autó neve, hány AI futott,
   - ha hiba van: az Output Log piros sorai vagy a `Saved\Logs\` legfrissebb
     logfájlja, plusz egy mondat, mit csináltál, amikor előjött.
4. Ez alapján pontozzuk a vizuális kaput (világítás, anyagok, környezet,
   HUD, kamera) és döntjük el a következő iterációt — placeholdert nem
   jelentünk késznek.
